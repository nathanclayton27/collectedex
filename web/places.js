// The bar with the four places: Binders, Search, Add cards, My cards. It's in the HTML of every page (build/bar.js); this makes it work. On a phone it isn't on a binder's page, which has a bar of its own.
// Search and Add cards open above it, and the page stays. On a phone the search is the whole screen and Add cards a page. Binders and My cards have a hand of cards behind them: dock.js, loaded when the pointer comes near or a finger holds.
import { lazy } from './get.js';
import { keepPlace } from './keepplace.js';
const phone = matchMedia('(max-width:559px)'), wide = matchMedia('(min-width:560px) and (min-height:521px)'), app = document.getElementById('app'), html = document.documentElement, bar = document.querySelector('.places'), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const X = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const page = location.pathname.split('/').pop().replace(/\.html$/, ''), home = bar?.dataset.at; // the place this page belongs to; About and Privacy belong to none
const here = () => page === 'collection' && !app && html.dataset.room === 'numbers' ? 'add' : home;
if (!app) keepPlace();
let box = null, field, came = null, quick = null, dim = null; const view = document.querySelector('meta[name=viewport]'), plain = view?.content;

// Which of the four is white: what's open above the bar, or else where one is.
export const mark = (now = box?.open ? 'search' : quick?.open ? 'add' : here()) => {
  for (const b of bar?.children ?? []) b.dataset.place === now ? b.setAttribute('aria-current', /search|add/.test(now) && now !== here() ? 'true' : 'page') : b.removeAttribute('aria-current');
  if (now) bar.dataset.at = now; else bar?.removeAttribute('data-at');
};
// The bar may go down to the edge of an iPhone's screen, so it has to know where that edge is (env() is 0 without this).
const fits = () => { if (view) view.content = phone.matches ? `${plain}, viewport-fit=cover` : plain; };
// A phone that's turned keeps the search with its words: it's a window of its own upright and one above the bar on its side.
const anew = () => { if (box?.open) { const at = document.activeElement === field ? field : box; box.close(); show(at); } }; wide.addEventListener('change', anew); phone.addEventListener('change', () => { fits(); anew(); shutQuick(); mark(); }); addEventListener('room', () => mark()); // bento.js: My collection shows another of its pages
// What's open dims the page under it. shuts: a press there closes it.
export function shade(on, shuts = on) { if (!dim) { if (!on) return; dim = document.createElement('div'); dim.className = 'darken'; document.body.append(dim); dim.addEventListener('click', () => { if (up()) history.back(); else dim.shut?.(); }); dim.offsetWidth; } if (on) dim.classList.remove('far'); dim.classList.toggle('on', on); dim.classList.toggle('shuts', on && shuts); bar.classList.toggle('up', on); return dim; }
const up = () => typeof history.state?.seek === 'string' || history.state?.add === true; // an entry of the search or of Add cards in the browser's history

document.addEventListener('keydown', e => { if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.matches?.('[data-find]')) { e.preventDefault(); e.stopPropagation(); find(e.key); } }, true);
document.addEventListener('click', e => {
  if (e.target.closest?.('[data-find]')) { find(); return; } // the field on the front page: the search's own comes to the same place
  const b = e.target.closest?.('.places [data-place]'); if (!b || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return; const k = b.dataset.place;
  if (k === 'search') { box?.open ? history.back() : find(); return; }
  if (k === 'add') { if (phone.matches) return; e.preventDefault(); if (html.dataset.room === 'numbers') { document.getElementById('nos')?.focus(); return; } quick?.open ? history.back() : put(); return; }
  if (k !== 'binders' || !app) return; e.preventDefault(); if (up()) { history.back(); return; }
  // On the front page already: back up, or to the first binder of the fan. From a binder to the front page, as its own arrow does.
  if (app.dataset.view === 'binder') document.querySelector('[data-home]')?.click(); else if (app.scrollTop > 4) app.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); else document.querySelector('.index [data-go]')?.click();
});
// The way back at the top left: where someone came from within the site, or else what its address says. On My collection it's bento.js that knows.
const goback = document.querySelector('.goback'); if (goback) addEventListener('scroll', e => { const s = e.target === document ? document.scrollingElement : e.target; if (s.clientHeight > innerHeight * .6) goback.classList.toggle('over', s.scrollTop > 8); }, { capture: true, passive: true });
document.querySelector('.goback:not([data-shut])')?.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2 || !document.referrer.startsWith(location.origin + '/')) return; e.preventDefault(); history.back(); });
// While someone types on a phone, the bar is out of the way: on some phones it would stand on top of the keyboard.
const types = e => e?.matches?.('input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=button],[type=submit]),textarea');
addEventListener('focusin', e => bar?.classList.toggle('away', phone.matches && !!types(e.target))); addEventListener('focusout', () => bar?.classList.remove('away'));

// ── the search ── Only the empty window and its field are here, so the keyboard opens with the tap: iPhones allow that only right then, not after something has loaded. The rest is in seek.js.
// It has an entry in the browser's history ({ seek: what's typed }), so Back closes it, and Back from what was opened there finds it again.
function build() {
  box = document.createElement('dialog'); box.id = 'seek'; box.tabIndex = -1; box.setAttribute('aria-label', 'Search'); const id = document.getElementById('q') ? 'q-all' : 'q';
  box.innerHTML = `<form class="search" role="search"><div class="fld"><input id="${id}" type="search" aria-label="Search Pokémon, sets, trainers, artists and kinds of card" placeholder="Pokémon, set, artist, 199/165" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="x" aria-label="Close">${X}</button></div><div class="hits" hidden></div><div class="before"></div><p class="sr" role="status"></p></form>`;
  document.body.append(box); field = box.querySelector('input');
  box.addEventListener('close', () => { if (box.open) return; /* it's open again already */ html.classList.remove('finding', 'bare', 'found'); bar?.classList.remove('away'); if (!quick?.open) shade(false); mark(); if (typeof history.state?.seek === 'string') history.back(); /* Escape can close it without asking first */ const h = box.querySelector('.hits'); field.value = h.innerHTML = ''; h.hidden = true; }); // next time it starts empty; Back brings the words along
  box.querySelector('.x').addEventListener('click', () => { if (field.value) { field.value = ''; field.dispatchEvent(new Event('input', { bubbles: true })); field.focus(); } else history.back(); });
  keyboard(box); field.addEventListener('input', () => { came?.then(m => m.typed()); if (!box.open) find(field.value); }); // also when something else has put the words there
}
// The part of the screen a keyboard leaves: --y and --h, and --k is how much it takes.
export function keyboard(box) { const v = visualViewport, fit = () => { if (v && v.scale > 1.01) return; const h = v?.height ?? innerHeight, y = Math.max(0, v?.offsetTop ?? 0); for (const [k, n] of [['--h', h], ['--y', y], ['--k', Math.max(0, innerHeight - h - y)]]) box.style.setProperty(k, `${n}px`); box.classList.toggle('keys', !!v && innerHeight - v.height > 120); }; for (const on of ['resize', 'scroll']) v?.addEventListener(on, fit); addEventListener('resize', fit); fit(); box.fit = fit; }
const load = () => came ??= lazy(() => import(SEEK), true).then(m => { m.start(box, phone); return m; }).catch(e => { came = null; console.warn(e); box.querySelector('.before').innerHTML = `<p>${navigator.onLine === false ? 'There’s no internet right now, and the search needs it.' : 'The search didn’t load. Please try again.'}</p>`; return { typed() {}, open() {} }; });
const SEEK = './seek.js', QUICK = './dock-add.js', HAND = './dock.js', ENGINE = './app/engine.js', FRESH = './fresh.js'; // not written into the import: the want list keeps all files it names for offline (build/offline.js), and these are of no use there
function show(at) {
  box.fit(); const mine = wide.matches && document.querySelector('.home .finds'), top = app?.dataset.view === 'home' && app.scrollTop < 8, r = mine && top && mine.getBoundingClientRect(); html.classList.toggle('finding', wide.matches); html.classList.toggle('bare', !!(wide.matches && top)); // bare: the front page's first screen: its cards go, what's behind them stays
  for (const [k, n] of [['--fr', r && document.documentElement.clientWidth - r.right], ['--ft', r?.top]]) r?.width ? box.style.setProperty(k, `${n}px`) : box.style.removeProperty(k);
  if (phone.matches) box.showModal(); else box.show(); shade(!phone.matches); if (wide.matches && !top) dim.classList.add('far'); at.focus({ preventScroll: true });
}
export function find(words, back) {
  if (!box) build(); if (box.open) return;
  if (!back) { const { add, ...was } = history.state ?? {}; history[add ? 'replaceState' : 'pushState']({ ...was, seek: words ?? '' }, ''); } if (words !== undefined) field.value = words; shutQuick(); hand?.then(m => m.shut());
  show(back && phone.matches ? box : field); mark('search'); load().then(m => m.open(!!back));
}
export const leave = () => { if (box?.open) box.close(); };

// ── Add cards ── "Add cards by number" (numbers.js) above the bar, with an entry in the history too ({ add: true }).
export function put(back) {
  if (!back) { const { seek, ...was } = history.state ?? {}; history[typeof seek === 'string' ? 'replaceState' : 'pushState']({ ...was, add: true }, ''); } leave(); hand?.then(m => m.shut());
  if (!quick) { quick = document.createElement('dialog'); quick.id = 'quick'; quick.tabIndex = -1; quick.setAttribute('aria-label', 'Add cards'); document.body.append(quick); keyboard(quick); quick.addEventListener('close', () => { if (!box?.open) shade(false); mark(); if (history.state?.add === true) history.back(); }); }
  shade(true); mark('add'); lazy(() => import(QUICK)).then(m => { if (history.state?.add !== true) return; m.open(quick); mark('add'); }).catch(e => { console.warn(e); location.href = 'collection#numbers'; });
}
const shutQuick = () => { if (quick?.open) quick.close(); };
addEventListener('popstate', () => { const s = history.state; if (typeof s?.seek !== 'string') leave(); else if (!box?.open) find(s.seek, true); if (s?.add !== true) { if (quick?.open) shutQuick(); else if (!box?.open && dim?.classList.contains('shuts')) { shade(false); mark(); } } else if (!quick?.open && !phone.matches) put(true); });
// Escape closes them, before the page under them hears of it. And whoever leaves with Tab has left.
addEventListener('keydown', e => { const d = [box, quick].find(x => x?.open); if (!d || phone.matches || e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); const k = d === box ? 'search' : 'add'; d.close(); bar.querySelector(`[data-place=${k}]`).focus({ preventScroll: true }); }, true);
addEventListener('focusin', e => { const d = [box, quick].find(x => x?.open); if (d && !phone.matches && !d.contains(e.target) && !bar.contains(e.target) && e.target !== document.body && e.target.matches?.(':focus-visible')) d.close(); });

// Tab in Firefox: what's partly in sight already stays where it is, and that can be a strip above the bar. It's brought up here, as other browsers do it.
let tab = -1e4; if (/Firefox/.test(navigator.userAgent)) { addEventListener('keydown', e => { if (e.key === 'Tab') tab = performance.now(); }, true); addEventListener('focusin', e => { if (performance.now() - tab < 300 && !e.target.closest?.('dialog,.places,.hand')) e.target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }); }

// ── the hand of cards ──
let hand = null; const wants = () => hand ??= lazy(() => import(HAND)).then(m => { m.begin({ bar, app, phone, shade, busy: () => !!(box?.open || quick?.open), kind }); return m; }).catch(e => { hand = null; console.warn(e); return { shut() {}, first() {} }; });
if (bar) {
  const near = e => { if (e.pointerType !== 'mouse') return; const r = bar.getBoundingClientRect(); if (!r.width || e.clientY < r.top - 90 || e.clientX < r.left - 90 || e.clientX > r.right + 90) return; removeEventListener('pointermove', near); wants().then(m => m.first(e)); };
  addEventListener('pointermove', near, { passive: true }); bar.addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse') e.preventDefault(); });
  bar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || hand) return; let down = true; for (const on of ['pointerup', 'pointercancel']) addEventListener(on, () => { down = false; }, { once: true }); wants().then(m => { if (down) m.first(e); }); });
  bar.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && !hand) { e.preventDefault(); e.stopPropagation(); wants().then(m => m.first(e)); }
    const d = { ArrowLeft: 3, ArrowRight: 1 }[e.key], l = [...bar.children]; if (d) { e.preventDefault(); e.stopPropagation(); l[(l.indexOf(e.target) + d) % 4].focus(); }
  });
}

// ── one kind of binder on the front page ── From another page it's an address: ./#sets.
export const KINDS = { pokemon: 'p', sets: 'set', trainers: 't', artists: 'artist', kinds: 'kind', collections: 'c' };
export async function kind(name) {
  if (app.dataset.view === 'binder') { const { goHome } = await lazy(() => import(ENGINE)); await goHome(); }
  const tab = document.querySelector(`.view.home [data-tab="${KINDS[name]}"]`); tab?.click(); document.querySelector('.view.home .browse')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); tab?.focus({ preventScroll: true });
}

// A tab that stays open over an update of the site: fresh.js. The want list doesn't need it, it keeps its own files (sw.js).
if (document.querySelector('meta[name=version]')) addEventListener('load', () => setTimeout(() => import(FRESH).catch(() => {}), 4000));

fits(); mark(); if (history.state?.hand) history.back(); // loaded again while the hand was up: it isn't any more
// The front page has its field from the start, as before. What was open when the page was left or loaded again opens again.
if (bar) { if (app) build(); if (typeof history.state?.seek === 'string') find(history.state.seek, true); else if (history.state?.add === true && !phone.matches) put(true); }
{ const to = app && location.hash.slice(1); if (to === 'all' || Object.hasOwn(KINDS, to || '-')) { history.replaceState(history.state, '', location.pathname + location.search); (function wait(n) { const m = document.querySelector('.view.home [data-more]'); if (m && !document.getElementById('load')) to === 'all' ? m.click() : kind(to); else if (n) setTimeout(wait, 120, n - 1); })(100); } }
