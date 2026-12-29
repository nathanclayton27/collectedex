// "My collection" on a phone: one screen of tiles, and each of them opens into a page of its own. The pages are made of the sections that are there anyway (collection.html): which of them show is said by data-room on <html> (bento.css).
// Every page has an address (#shelf, #settings …), so Back, a reload and a link work. collection.js tells what's in the tiles: part('value', …).
import { large } from './pictures.js';
import { badge } from './pending.js';
const html = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], phone = matchMedia('(max-width:559px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const NAMES = { worth: 'What they’re worth', numbers: 'Add cards', near: 'Closest to complete', shelf: 'Shelf', wished: 'Wish list', spare: 'Trades', settings: 'Settings', share: 'Share', bring: 'From another app', safe: 'Back up' };
const above = r => ({ bring: 'settings', safe: 'settings' })[r] ?? 'home', roomOf = globalThis.roomOf, board = $('#bento'), bar = $('#inroom'), whole = document.title;
const tile = k => $(`[data-k="${k}"]`, board), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nf = n => n.toLocaleString('en-US'), some = (n, one, more = one + 's') => `${nf(n)} ${n === 1 ? one : more}`;
badge($('b', tile('spare'))); // how many trades are pending

// ── from tile to page and back ──
let now = roomOf(location.hash), aim = now, opened = {}; const from = new Map(); // from: which tile or button a page was opened with
function show(room, { focus = true } = {}) {
  now = aim = html.dataset.room = room; const home = room === 'home'; $('h2', bar).textContent = NAMES[room] ?? ''; document.title = home ? whole : `${NAMES[room]} · ${whole}`; scrollTo(0, 0); opened[room]?.();
  dispatchEvent(new Event('room')); if (focus && !home) $('h2', bar).focus({ preventScroll: true });
}
// The tile grows into the page, and the page goes back into its tile. Browsers that can't do that yet let it fade in.
function swap(room, el, back, seen) {
  if (room === aim) return; aim = room; const change = () => { show(room, { focus: !back }); if (back) el?.focus?.({ preventScroll: true }); };
  if (calm.matches || seen || document.hidden || !phone.matches) return change();
  if (!document.startViewTransition || !el?.isConnected) { change(); $('main').animate([{ opacity: 0, translate: back ? '0 -12px' : '0 22px' }, { opacity: 1, translate: '0 0' }], { duration: 280, easing: 'cubic-bezier(.16,.9,.24,1)' }); return; }
  const page = document.body, name = (e, on) => { e.style.viewTransitionName = on ? 'room' : ''; }; name(back ? page : el, true); html.classList.toggle('closing', back);
  const t = document.startViewTransition(() => { name(back ? page : el, false); change(); name(back ? el : page, true); }); t.finished.catch(() => {}).finally(() => { name(page, false); name(el, false); html.classList.remove('closing'); }); t.ready.catch(() => {});
}
// up: the entry before this one in the browser's history is the page it belongs to, so X can go back there.
export function open(room, el) {
  if (room === now) { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); return; } const up = above(room) === now || room === 'share' && now !== 'home';
  if (el && !el.closest('.places')) from.set(room, el); history.pushState({ room, up, was: now }, '', room === 'home' ? location.pathname + location.search : `#${room}`); swap(room, el?.closest('.places') ? null : el, false);
}
function shut() { if (history.state?.up) { history.back(); return; } const to = above(now), was = now; history.replaceState({ room: to }, '', to === 'home' ? location.pathname + location.search : `#${to}`); swap(to, from.get(was) ?? tile(was), true); }
const follow = e => { const to = roomOf(location.hash); if (to === aim) return; const back = to === 'home' || above(now) === to || now === 'share', was = now; /* Back and a new hash both call this */ swap(to, back ? from.get(was) ?? tile(was) : from.get(to) ?? tile(to), back, e?.hasUAVisualTransition); };
addEventListener('popstate', follow); addEventListener('hashchange', follow);
document.addEventListener('click', e => {
  if (!phone.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return; if (e.target.closest('[data-shut]')) return shut();
  const to = e.target.closest('[data-to]'); if (to) return open(to.dataset.to, to);
  const a = e.target.closest('a[href]'); if (!a || a.target) return; const u = new URL(a.href); if (u.origin !== location.origin || u.pathname.replace(/\.html$/, '') !== location.pathname.replace(/\.html$/, '') || u.search && u.search !== location.search) return;
  e.preventDefault(); open(roomOf(u.hash), a);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && phone.matches && now !== 'home' && !e.defaultPrevented && !$('dialog[open]') && !$('.bk.up')) shut(); });
phone.addEventListener('change', () => { if (phone.matches) show(roomOf(location.hash), { focus: false }); spines(); });

// ── what's in the tiles ──
const text = (k, big, small) => { const t = tile(k); if (big !== undefined) $('b', t).innerHTML = big; if (small !== undefined) $('small', t).innerHTML = small; };
const pics = (k, list) => { $('.pics', tile(k)).innerHTML = list.slice(0, 3).reverse().map((src, i, l) => `<img crossorigin="anonymous" src="${esc(src)}" alt="" style="--i:${i};--r:${(i - (l.length - 1) / 2) * 7}deg">`).join(''); };
let art = '', empty = null;
function paint(src) { if (!src || src === art) return; art = src; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => { if (art !== src) return; const old = $('.best', tile('worth')); i.className = 'best'; old ? old.replaceWith(i) : tile('worth').prepend(i); if (!calm.matches) i.animate([{ opacity: 0, scale: '1.08' }, { opacity: 1, scale: '1' }], { duration: 700, easing: 'cubic-bezier(.16,.9,.24,1)' }); }; i.src = src; }
const TOLD = { getting: 'Getting your cards…', waiting: 'One question first', saving: 'Saving…', saved: 'Saved to your account', failed: 'Can’t reach your account' };
const PARTS = {
  // How many there are, before the prices have loaded.
  count({ cards, wishes }) {
    if (empty !== !cards) { empty = !cards; board.classList.toggle('empty', empty); art = ''; $('.best', board)?.remove(); if (empty) import('./app/data.js').then(async d => { await d.needIndex(); if (empty) { const f = d.index.popular[0]?.fan ?? []; paint((f[f.length >> 1] ?? f[0])?.big); } }).catch(() => {}); }
    if (empty) text('worth', 'My collection', 'The cards you have, all in one place'); else if (!$('.num', board)) text('worth', '<span class="num wait">$</span>', some(cards, 'card'));
    $('b', tile('numbers')).textContent = empty ? 'Add your first cards' : 'Add cards'; $('small', tile('numbers')).textContent = empty ? 'Tap them, or type their numbers' : '';
    tile('near').href = empty ? './' : '#near'; if (empty) { $('.ring', tile('near'))?.remove(); text('near', 'All binders', 'Find your first one'); }
    if (!wishes) { text('wished', undefined, 'Cards you want'); pics('wished', []); } if (empty) text('spare', undefined, 'Swap cards with friends');
  },
  value({ usd, cards, change, near }) {
    text('worth', `<span class="sr">Your cards are worth </span><span class="num">${usd}</span>`, `${some(cards, 'card')}${change ? ` <span>· ${change}</span>` : ''}`);
    const t = tile('near'), n = near && near.cards - near.have; $('.ring', t)?.remove(); if (!near) return text('near', 'Closest', 'No binder yet');
    const p = Math.floor(near.have / near.cards * 100); t.insertAdjacentHTML('afterbegin', `<span class="ring" style="--p:${p}"><svg viewBox="0 0 78 78" aria-hidden="true"><circle cx="39" cy="39" r="35" pathLength="100"/><circle cx="39" cy="39" r="35" pathLength="100"/></svg>${p}%</span>`);
    text('near', `<span class="sr">Closest to complete: </span>${esc(near.name)}`, n ? `${nf(n)} to go` : 'Complete'); $('b', t).parentNode.classList.toggle('long', /\S{8}/.test(near.name) || near.name.length > 15); // letters get narrower before a word breaks
  },
  failed(why) { text('worth', '<span class="num">–</span>', esc(why)); },
  best: img => paint(large(img)),
  wishes({ n, usd, imgs }) { text('wished', undefined, `${some(n, 'card')}, ${usd}`); pics('wished', imgs); },
  spares(n) { text('spare', undefined, n ? some(n, 'spare') : 'Your doubles'); },
  account({ user, state, crowded, problem }) { text('settings', undefined, user ? crowded?.length ? 'Not everything is saved' : TOLD[state] ?? '' : problem && problem !== 'cancelled' ? 'Signing in didn’t work' : 'Account, backup'); tile('settings').classList.toggle('alert', !!user && (state === 'failed' || state === 'waiting' || !!crowded?.length)); },
};
export const part = (k, x) => PARTS[k](x);

// The shelf's own spines, small: the first few of them once more, so they look the way they do on the shelf (shelf.js, shelf.css). The last one may stand half outside.
const boards = $('#shelf .boards'), place = $('.spines', tile('shelf')); let again;
function spines() {
  clearTimeout(again); again = setTimeout(() => {
    if (!phone.matches) return; const all = $$('.bk', boards), first = $('.board', boards), high = place.clientHeight; text('shelf', undefined, all.length ? some(all.length, 'binder') : 'No binders yet'); place.innerHTML = ''; if (!all.length || !high) return;
    const some8 = all.slice(0, 8), tall = Math.max(...some8.map(b => b.offsetHeight)); if (!tall) return; const k = Math.min(1, high / tall), box = document.createElement('div'), row = first.cloneNode(false); let used = 0;
    for (const b of some8) { if (used > place.clientWidth) break; const c = b.cloneNode(true); c.classList.remove('up'); $('.cv', c)?.remove(); for (const x of $$('[id]', c)) x.removeAttribute('id'); row.append(c); used += (b.offsetWidth + 3) * k; }
    box.className = boards.className; box.append(row); box.style.setProperty('--k', k.toFixed(4)); box.inert = true; place.append(box);
  }, 120);
}
new MutationObserver(spines).observe(boards, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); new ResizeObserver(spines).observe(place);

// api.numbers(): the pictures of the set come at once on the page for them.
export function begin(api) { opened = { numbers: api.numbers }; if (phone.matches) show(now, { focus: false }); }
