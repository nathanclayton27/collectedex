// "My collection": one screen of tiles, and each of them opens into a page of its own. The pages are made of the sections that are there anyway (collection.html): which of them show is said by data-room on <html> (bento.css).
// Every page has an address (#shelf, #settings …), so Back, a reload and a link work. collection.js tells what's in the tiles: part('value', …).
import { lazy } from './get.js';
import { large } from './pictures.js';
import { badge } from './pending.js';
import { bring } from './keepplace.js';
const html = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], phone = matchMedia('(max-width:559px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const NAMES = { worth: 'What they’re worth', numbers: 'Add cards', near: 'Closest to complete', shelf: 'Shelf', wished: 'Wish list', spare: 'Trades', show: 'Show them off', settings: 'Settings', share: 'Share', bring: 'From another app', safe: 'Back up' };
import { address } from './pictures.js';
const above = r => ({ bring: 'settings', safe: 'settings', share: 'show' })[r] ?? 'home', roomOf = globalThis.roomOf, board = $('#bento'), bar = $('#inroom'), whole = document.title;
const tile = k => $(`[data-k="${k}"]`, board), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nf = n => n.toLocaleString('en-US'), some = (n, one, more = one + 's') => `${nf(n)} ${n === 1 ? one : more}`;
badge($('b', tile('spare'))); // how many trades are pending

// ── from tile to page and back ──
let now = roomOf(location.hash), aim = now, opened = {}; const from = new Map(); // from: which tile or button a page was opened with
const ys = new Map(); // how far down each page was
function show(room, { focus = true, stay } = {}) {
  now = aim = html.dataset.room = room; const home = room === 'home'; $('h2', bar).textContent = NAMES[room] ?? ''; document.title = home ? whole : `${NAMES[room]} · ${whole}`; opened[room]?.(); if (!stay) { const y = ys.get(room) ?? 0; scrollTo({ top: y, behavior: 'instant' }); if (y) bring(y, 500); }
  dispatchEvent(new Event('room')); if (focus && !home) $('h2', bar).focus({ preventScroll: true });
}
// The tile grows into the page, and the page goes back into its tile. Browsers that can't do that yet let it fade in.
function swap(room, el, back, seen) {
  if (room === aim) return; ys.set(aim, Math.round(scrollY)); aim = room; const change = () => { show(room, { focus: !back }); if (back) el?.focus?.({ preventScroll: true }); };
  if (calm.matches || seen || document.hidden) return change();
  if (!document.startViewTransition || !el?.isConnected) { change(); $('main').animate([{ opacity: 0, translate: back ? '0 -12px' : '0 22px' }, { opacity: 1, translate: '0 0' }], { duration: 280, easing: 'cubic-bezier(.16,.9,.24,1)' }); return; }
  const page = document.body, name = (e, on) => { e.style.viewTransitionName = on ? 'room' : ''; }; name(back ? page : el, true); html.classList.toggle('closing', back);
  const t = document.startViewTransition(() => { name(back ? page : el, false); change(); name(back ? el : page, true); }); t.finished.catch(() => {}).finally(() => { name(page, false); name(el, false); html.classList.remove('closing'); }); t.ready.catch(() => {});
}
// up: the entry before this one in the browser's history is the page it belongs to, so X can go back there.
export function open(room, el) {
  // The search or Add cards over the page closes first, with its entry in the history. Then it goes on from the page under it.
  const { seek, add } = history.state ?? {}; if (typeof seek === 'string' || add === true) { addEventListener('popstate', () => setTimeout(open, 0, room, el), { once: true }); history.back(); return; }
  if (room === now) { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); return; } const up = above(room) === now || room === 'share' && now !== 'home';
  ys.delete(room); const own = el && !el.closest('.places,.hand') && el; if (own) from.set(room, own); else from.delete(room); history.pushState({ room, up, was: now }, '', room === 'home' ? location.pathname + location.search : `#${room}`); swap(room, own, false);
}
function shut() { const { up, seek, add, hand } = history.state ?? {}; if (up || typeof seek === 'string' || add === true || hand) { history.back(); return; } /* what the bar has opened closes first */ const to = above(now), was = now; history.replaceState({ room: to }, '', to === 'home' ? location.pathname + location.search : `#${to}`); swap(to, from.get(was) ?? tile(was), true); }
const follow = e => { const to = roomOf(location.hash); if (to === aim) return; const back = to === 'home' || above(now) === to || now === 'share', was = now; /* Back and a new hash both call this */ swap(to, back ? from.get(was) ?? tile(was) : from.get(to) ?? tile(to), back, e?.hasUAVisualTransition); };
addEventListener('popstate', follow); addEventListener('hashchange', follow);
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; if (e.target.closest('[data-shut]')) { e.preventDefault(); return shut(); }
  if (!phone.matches && e.target.closest('[data-place=add]')) return; // that opens above the bar (places.js)
  const to = e.target.closest('[data-to]'); if (to) return open(to.dataset.to, to);
  const a = e.target.closest('a[href]'); if (!a || a.target) return; const u = new URL(a.href); if (u.origin !== location.origin || u.pathname.replace(/\.html$/, '') !== location.pathname.replace(/\.html$/, '') || u.search && u.search !== location.search) return;
  e.preventDefault(); open(roomOf(u.hash), a);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && now !== 'home' && !e.defaultPrevented && !e.target.closest?.('input,select,textarea') && !$('dialog[open]') && !$('.bk.up')) shut(); });
phone.addEventListener('change', () => spines());

// ── what's in the tiles ──
const text = (k, big, small) => { const t = tile(k); if (big !== undefined) $('b', t).innerHTML = big; if (small !== undefined) $('small', t).innerHTML = small; };
const html3 = new Map(), pics = (k, list) => { const key = list.join(); if (html3.get(k) === key) return; html3.set(k, key); $('.pics', tile(k)).innerHTML = list.slice(0, 3).reverse().map((src, i, l) => `<img crossorigin="anonymous" src="${esc(src)}" alt="" style="--i:${i};--r:${(i - (l.length - 1) / 2) * 7}deg">`).join(''); };
let art = '', empty = null;
function paint(src) { if (!src || src === art) return; art = src; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => { if (art !== src) return; const old = $('.best', tile('worth')); i.className = 'best'; old ? old.replaceWith(i) : tile('worth').prepend(i); if (!calm.matches) i.animate([{ opacity: 0, scale: '1.08' }, { opacity: 1, scale: '1' }], { duration: 700, easing: 'cubic-bezier(.16,.9,.24,1)' }); }; i.src = src; }
// The five best ones fanned out on the wide tile, the dearest in the middle. On a phone there's only its picture (paint).
let held = ''; function deck(list) { const l = list.filter(Boolean), key = l.join(); if (key === held && $('.deck', board).firstChild) return; held = key; const order = [3, 1, 0, 2, 4].map(i => l[i]).filter(Boolean), mid = order.indexOf(l[0]); $('.deck', board).innerHTML = order.map((src, i) => `<img crossorigin="anonymous" loading="lazy" src="${esc(src)}" alt="" style="--i:${i - mid};--d:${Math.abs(i - mid)};z-index:${9 - Math.abs(i - mid)}">`).join(''); }
const TOLD = { getting: 'Getting your cards…', waiting: 'One question first', saving: 'Saving…', saved: 'Saved to your account', failed: 'Can’t reach your account' };
const PARTS = {
  // How many there are, before the prices have loaded.
  count({ cards, wishes }) {
    if (empty !== !cards) { empty = !cards; board.classList.toggle('empty', empty); art = ''; $('.best', board)?.remove(); $('.deck', board).innerHTML = ''; if (empty) lazy(() => import('./app/data.js')).then(async d => { await d.needIndex(); if (empty) { const f = d.index.popular[0]?.fan ?? [], m = f.length >> 1; paint((f[m] ?? f[0])?.big); deck([f[m], ...f.filter((x, i) => i !== m)].slice(0, 5).map(x => x?.img)); pics('near', d.index.popular.slice(1, 4).map(b => b.fan?.[b.fan.length >> 1]?.img).filter(Boolean)); } }).catch(() => {}); }
    if (empty) text('worth', '<span class="small-only">My collection</span><span class="wide-only">All your cards in one place</span>', '<span class="small-only">The cards you have, all in one place</span><span class="wide-only">What you have, what it’s worth and what’s missing</span>'); else if (!$('.num', board)) text('worth', '<span class="num wait">$</span>', some(cards, 'card'));
    $('b', tile('numbers')).textContent = empty ? 'Add your first cards' : 'Add cards'; $('small', tile('numbers')).textContent = empty ? 'Tap them, or type their numbers' : '';
    tile('near').href = empty ? './' : '#near'; if (!empty) pics('near', []); if (empty) { $('.ring', tile('near'))?.remove(); text('near', 'All binders', 'Find your first one'); }
    if (!wishes) { text('wished', undefined, 'Cards you want'); pics('wished', []); } if (empty) { text('spare', undefined, 'Swap cards with friends'); pics('spare', []); }
  },
  value({ usd, cards, change, near, more }) {
    text('worth', `<span class="sr">Your cards are worth </span><span class="num">${usd}</span>`, `${some(cards, 'card')}${change ? ` <span>· ${change}</span>` : ''}${more ? `<span class="more">${more}</span>` : ''}`);
    const t = tile('near'), n = near && near.cards - near.have; $('.ring', t)?.remove(); if (!near) return text('near', 'Closest', 'No binder yet');
    const p = Math.floor(near.have / near.cards * 100); t.insertAdjacentHTML('afterbegin', `<span class="ring" style="--p:${p}"><svg viewBox="0 0 78 78" aria-hidden="true"><circle cx="39" cy="39" r="35" pathLength="100"/><circle cx="39" cy="39" r="35" pathLength="100"/></svg>${p}%</span>`);
    text('near', `<span class="sr">Closest to complete: </span>${esc(near.name)}`, n ? `${nf(n)} to go` : 'Complete'); $('b', t).parentNode.classList.toggle('long', /\S{8}/.test(near.name) || near.name.length > 15); // letters get narrower before a word breaks
  },
  failed(why) { text('worth', '<span class="num">–</span>', esc(why)); },
  best(imgs) { paint(large(imgs[0])); deck(imgs.map(address)); },
  wishes({ n, usd, imgs }) { text('wished', undefined, `${some(n, 'card')}, ${usd}`); pics('wished', imgs); },
  spares({ n, imgs }) { text('spare', undefined, n ? some(n, 'spare') : 'Swap cards with friends'); if (imgs) pics('spare', imgs); },
  account({ user, state, crowded, problem }) { text('settings', undefined, user ? crowded?.length ? 'Not everything is saved' : TOLD[state] ?? '' : problem && problem !== 'cancelled' ? 'Signing in didn’t work' : 'Account, backup'); tile('settings').classList.toggle('alert', !!user && (state === 'failed' || state === 'waiting' || !!crowded?.length)); },
};
export const part = (k, x) => PARTS[k](x);

// The shelf's own spines, small: the first of them once more, so they look the way they do on the shelf (shelf.js, shelf.css). The last one may stand half outside.
const boards = $('#shelf .boards'), place = $('.spines', tile('shelf')); let again;
function spines() {
  clearTimeout(again); again = setTimeout(() => {
    const all = $$('.bk', boards), first = $('.board', boards), high = place.clientHeight; if (!all.length && !boards.classList.contains('drawn')) return; /* shelf.js is still on its way */ text('shelf', undefined, all.length ? some(all.length, 'binder') : 'No binders yet'); place.innerHTML = ''; if (!all.length || !high) return;
    const some8 = all.slice(0, phone.matches ? 8 : 24), tall = Math.max(...some8.map(b => b.offsetHeight)); if (!tall) return; const k = Math.min(1, high / tall), box = document.createElement('div'), row = first.cloneNode(false); let used = 0;
    for (const b of some8) { if (used > place.clientWidth) break; const c = b.cloneNode(true); c.classList.remove('up'); $('.cv', c)?.remove(); for (const x of $$('[id]', c)) x.removeAttribute('id'); row.append(c); used += (b.offsetWidth + 3) * k; }
    box.className = boards.className; box.append(row); box.style.setProperty('--k', k.toFixed(4)); box.inert = true; place.append(box);
  }, 120);
}
new MutationObserver(spines).observe(boards, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); new ResizeObserver(spines).observe(place);

// api.numbers(): the pictures of the set come at once on the page for them.
export function begin(api) { opened = { numbers: api.numbers }; show(now, { focus: false, stay: true }); }
