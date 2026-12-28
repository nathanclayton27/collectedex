// Four places at the bottom of a phone: Binders, Search, Add cards, My cards. On every page except a binder's and under an opened card.
// A page gets it with <script type="module" src="web/places.js">; places.css says how much room it takes (--places). On a computer nothing happens here.
const phone = matchMedia('(max-width:559px)'), app = document.getElementById('app'), html = document.documentElement;
const svg = d => `<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  binders: 'M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z', search: 'M10.500 17a6.500 6.500 0 1 0 0-13a6.500 6.500 0 0 0 0 13zM15.500 15.500L20.500 20.500', add: 'M12 5v14M5 12h14',
  mine: 'M7 5.500h8.500a1.500 1.500 0 0 1 1.500 1.500v12.500H7a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 7 5.500zM9 3h9.500A1.500 1.500 0 0 1 20 4.500V16M8.500 12.500l2 2 3.500-4', x: 'M6 6l12 12M18 6L6 18',
};
// Which place a page belongs to. The others (About, a comparison …) belong to none.
const page = location.pathname.split('/').pop().replace(/\.html$/, ''), OF = { collection: 'mine', trade: 'mine', want: 'mine', case: 'mine', wall: 'mine' };
const here = () => app ? 'binders' : page === 'collection' && html.dataset.room === 'numbers' ? 'add' : OF[page];

let bar = null, box = null, field, came = null; const view = document.querySelector('meta[name=viewport]'), plain = view?.content;
const style = new Promise(ok => { if (document.querySelector('link[href*="web/places.css"]')) return ok(); const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('./places.css', import.meta.url).href, media: phone.media, onload: ok, onerror: ok }); document.head.append(l); });
const mark = (now = box?.open ? 'search' : here()) => { for (const b of bar?.children ?? []) b.dataset.place === now ? b.setAttribute('aria-current', b.dataset.place === 'search' ? 'true' : 'page') : b.removeAttribute('aria-current'); };
async function show() {
  // The bar may go down to the edge of an iPhone's screen, so it has to know where that edge is (env() is 0 without this).
  if (view) view.content = phone.matches ? `${plain}, viewport-fit=cover` : plain;
  if (!phone.matches) { if (bar) bar.hidden = true; box?.close(); return; }
  if (!bar) {
    bar = document.createElement('nav'); bar.className = 'places'; bar.setAttribute('aria-label', 'Main places');
    bar.innerHTML = [['binders', 'Binders', './'], ['search', 'Search'], ['add', 'Add cards', 'collection#numbers'], ['mine', 'My cards', 'collection']].map(([k, t, to]) => `<${to ? `a href="${to}"` : 'button type="button" aria-haspopup="dialog"'} data-place="${k}">${svg(ICON[k])}<span>${t}</span></${to ? 'a' : 'button'}>`).join('');
    await style; document.body.append(bar);
  }
  bar.hidden = false; mark();
}
phone.addEventListener('change', show); addEventListener('room', () => mark()); // bento.js: My collection shows another of its pages
document.addEventListener('click', e => {
  const b = e.target.closest?.('.places [data-place]'); if (!b || e.ctrlKey || e.metaKey || e.shiftKey) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (b.dataset.place === 'search') find();
  // On the front page already: back up, or to the first binder of the fan.
  else if (b.dataset.place === 'binders' && app) { e.preventDefault(); if (app.scrollTop > 4) app.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); else document.querySelector('.index [data-go]')?.click(); }
});
// While someone types, the bar is out of the way: on some phones it would stand on top of the keyboard.
const types = e => e?.matches?.('input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=button],[type=submit]),textarea');
addEventListener('focusin', e => bar?.classList.toggle('away', !!types(e.target))); addEventListener('focusout', () => bar?.classList.remove('away'));

// ── the search ── Only the empty window and its field are here, so the keyboard opens with the tap: iPhones allow that only right then, not after something has loaded. The rest is in seek.js.
// It has an entry in the browser's history ({ seek: what's typed }), so Back closes it, and Back from what was opened there finds it again.
function build() {
  box = document.createElement('dialog'); box.id = 'seek'; box.tabIndex = -1; box.setAttribute('aria-label', 'Search'); const id = document.getElementById('q') ? 'q-all' : 'q';
  box.innerHTML = `<form class="search" role="search"><div class="fld"><input id="${id}" type="search" aria-label="Search Pokémon, sets, trainers, artists and kinds of card" placeholder="Pokémon, set, artist, 199/165" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="x" aria-label="Close">${svg(ICON.x)}</button></div><div class="hits" hidden></div><div class="before"></div><p class="sr" role="status"></p></form>`;
  document.body.append(box); field = box.querySelector('input');
  box.addEventListener('close', () => { bar?.classList.remove('away'); mark(); if (box.open) return; if (typeof history.state?.seek === 'string') history.back(); /* Escape can close it without asking first */ const h = box.querySelector('.hits'); field.value = h.innerHTML = ''; h.hidden = true; }); // next time it starts empty; Back brings the words along box.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
  box.querySelector('.x').addEventListener('click', () => { if (field.value) { field.value = ''; field.dispatchEvent(new Event('input', { bubbles: true })); field.focus(); } else history.back(); });
  // The part of the screen the keyboard leaves.
  const v = visualViewport, fit = () => { if (v && v.scale > 1.01) return; box.style.setProperty('--h', `${v?.height ?? innerHeight}px`); box.style.setProperty('--y', `${Math.max(0, v?.offsetTop ?? 0)}px`); box.classList.toggle('keys', !!v && innerHeight - v.height > 120); }; for (const on of ['resize', 'scroll']) v?.addEventListener(on, fit); addEventListener('resize', fit); fit(); box.fit = fit;
  field.addEventListener('input', () => { came?.then(m => m.typed()); if (!box.open) find(field.value); }); // also when something else has put the words there
}
const load = () => came ??= import(SEEK).then(m => { m.start(box, phone); return m; }).catch(e => { came = null; console.warn(e); box.querySelector('.before').innerHTML = `<p>${navigator.onLine === false ? 'There’s no internet right now, and the search needs it.' : 'The search didn’t load. Please try again.'}</p>`; return { typed() {}, open() {} }; });
const SEEK = './seek.js'; // not written into the import: the want list keeps all files it names for offline (build/offline.js), and the search is of no use there
export function find(words, back) {
  if (!phone.matches) return; if (!box) build(); if (box.open) return;
  if (!back) history.pushState({ ...history.state, seek: words ?? '' }, ''); if (words !== undefined) field.value = words;
  box.fit(); box.showModal(); (back ? box : field).focus({ preventScroll: true }); mark('search'); load().then(m => m.open(!!back));
}
export const leave = () => { if (box?.open) box.close(); };
addEventListener('popstate', () => { const s = history.state?.seek; if (typeof s !== 'string') return leave(); if (phone.matches) { if (box?.open) return; find(s, true); } });
// The front page has its field from the start, as before.
await style; await show(); if (phone.matches) { if (app) build(); if (typeof history.state?.seek === 'string') find(history.state.seek, true); }
// From another page to all binders of one kind (seek.js).
if (app && location.hash === '#all') { history.replaceState(history.state, '', location.pathname + location.search); (function wait(n) { const m = document.querySelector('.view.home [data-more]'); if (m && !document.getElementById('load')) m.click(); else if (n) setTimeout(wait, 120, n - 1); })(100); }
