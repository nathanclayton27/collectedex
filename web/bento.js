// Profile: one screen of tiles, and each of them opens into a page of its own. The pages are made of the sections that are there anyway (collection.html): which of them show is said by data-room on <html> (bento.css).
// Every page has an address (#shelf, #settings …), so Back, a reload and a link work. collection.js tells what's in the tiles: part('value', …).
import { lazy } from './get.js';
import { dress, large } from './pictures.js';
import { badge } from './pending.js';
import { bring } from './keepplace.js';
const html = document.documentElement, $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], phone = matchMedia('(max-width:559px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const NAMES = { worth: 'What they’re worth', numbers: 'Add cards', near: 'Closest to complete', shelf: 'Shelf', wished: 'Wish list', spare: 'Trades', show: 'Show them off', settings: 'Settings', share: 'Share', bring: 'From another app', safe: 'Back up' };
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
const html3 = new Map(), pics = (k, list) => { const key = list.join(); if (html3.get(k) === key) return; html3.set(k, key); const l = list.slice(0, 3), order = l.length > 2 ? [l[1], l[0], l[2]] : l.reverse(), mid = (order.length - 1) / 2; $('.pics', tile(k)).innerHTML = order.map((src, i) => `<img crossorigin="anonymous" src="${esc(sharp(src))}" alt="" style="--m:${i - mid};--r:${(i - mid) * 7}deg;z-index:${src === list[0] ? 3 : 1}">`).join(''); }; // the first one in the middle and on top
const sharp = src => !phone.matches && devicePixelRatio > 1.2 ? large(src) : src; // a screen with finer dots gets the larger picture
let art = '', empty = null;
function paint(src) { if (!src || src === art) return; art = src; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => { if (art !== src) return; const old = $('.best', tile('worth')); i.className = 'best'; old ? old.replaceWith(i) : tile('worth').prepend(i); dress(i); if (!calm.matches) i.animate([{ opacity: 0, scale: '1.08' }, { opacity: 1, scale: '1' }], { duration: 700, easing: 'cubic-bezier(.16,.9,.24,1)' }); }; i.src = src; }
// The five best ones fanned out on the wide tile, the dearest in the middle. On a phone there's only its picture (paint).
let held = ''; function deck(list) { const l = list.filter(Boolean), key = l.join(); if (key === held && $('.deck', board).firstChild) return; held = key; const order = [3, 1, 0, 2, 4].map(i => l[i]).filter(Boolean), mid = order.indexOf(l[0]); $('.deck', board).innerHTML = order.map((src, i) => `<img crossorigin="anonymous" loading="lazy" src="${esc(src)}" alt="" style="--i:${i - mid};--d:${Math.abs(i - mid)};z-index:${9 - Math.abs(i - mid)}">`).join(''); }
// Its name never ends in dots: narrower letters, then smaller ones, until its lines are enough and every word is whole.
function fitNear() {
  const b = $('b', tile('near')), s = b.style; s.fontStretch = s.fontSize = s.webkitLineClamp = ''; if (!b.clientWidth) return; s.overflowWrap = 'normal'; const look = getComputedStyle(b), own = parseFloat(look.fontStretch), size = parseFloat(look.fontSize), cut = () => b.scrollHeight > b.clientHeight + 2 || b.scrollWidth > b.clientWidth + 1;
  for (const [wide, k, rows] of [[72, 1], [66, 1], [60, 1], [56, .94], [54, .88], [58, .86, 3], [52, .8, 3], [50, .74, 3]]) { if (!cut()) break; if (wide < own) s.fontStretch = `${wide}%`; if (k < 1) s.fontSize = `${(size * k).toFixed(1)}px`; if (rows) s.webkitLineClamp = rows; } s.overflowWrap = '';
}
new ResizeObserver(fitNear).observe(tile('near')); document.fonts?.ready.then(fitNear);
const TOLD = { getting: 'Getting your cards…', waiting: 'One question first', saving: 'Saving…', later: 'In your account later', saved: 'Saved to your account', failed: 'Can’t reach your account' };
const PARTS = {
  // How many there are, before the prices have loaded.
  count({ cards, wishes }) {
    if (empty !== !cards) { empty = !cards; pics('near', []); tile('near').classList.remove('missing'); board.classList.toggle('empty', empty); art = ''; $('.best', board)?.remove(); $('.deck', board).innerHTML = ''; if (empty) lazy(() => import('./app/data.js')).then(async d => { await d.needIndex(); if (empty) { const f = d.index.popular[0]?.fan ?? [], m = f.length >> 1; paint((f[m] ?? f[0])?.big); deck([f[m], ...f.filter((x, i) => i !== m)].slice(0, 5).map(x => x?.img)); pics('near', d.index.popular.slice(1, 4).map(b => b.fan?.[b.fan.length >> 1]?.img).filter(Boolean)); } }).catch(() => {}); }
    if (empty) text('worth', '<span class="small-only">My collection</span><span class="wide-only">All your cards in one place</span>', '<span class="small-only">The cards you have, all in one place</span><span class="wide-only">What you have, what it’s worth and what’s missing</span>'); else if (!$('.num', board)) text('worth', '<span class="num wait">$</span>', some(cards, 'card'));
    $('b', tile('numbers')).textContent = empty ? 'Add your first cards' : 'Add cards'; $('small', tile('numbers')).textContent = empty ? 'Tap them, or type their numbers' : '';
    tile('near').href = empty ? './' : '#near'; if (empty) { $('.ring', tile('near'))?.remove(); text('near', 'All binders', 'Find your first one'); }
    if (!wishes) { text('wished', undefined, 'Cards you want'); pics('wished', []); } if (empty) { text('spare', undefined, 'Swap cards with friends'); pics('spare', []); }
  },
  value({ usd, cards, change, near, more }) {
    text('worth', `${/^\$/.test(usd) ? '<span class="sr">Your cards are worth </span>' : ''}<span class="num">${usd}</span>`, `${some(cards, 'card')}${change ? ` <span>· ${change}</span>` : ''}${more ? `<span class="more">${more}</span>` : ''}`);
    const t = tile('near'), n = near && near.cards - near.have; $('.ring', t)?.remove(); if (!near) return text('near', 'Closest', 'No binder yet');
    const p = Math.floor(near.have / near.cards * 100); t.insertAdjacentHTML('afterbegin', `<span class="ring" style="--p:${near.have ? Math.max(p, 2) : 0}"><svg viewBox="0 0 78 78" aria-hidden="true"><circle cx="39" cy="39" r="35" pathLength="100"/><circle cx="39" cy="39" r="35" pathLength="100"/></svg>${p || !near.have ? p : '&lt;1'}%</span>`);
    text('near', `<span class="sr">Closest to complete: </span>${esc(near.name)}`, n ? `${nf(n)} to go` : 'Complete'); $('b', t).parentNode.classList.toggle('long', /\S{8}/.test(near.name) || near.name.length > 15); fitNear(); // letters get narrower before a word breaks
  },
  nearly({ imgs, missing }) { if (empty) return; tile('near').classList.toggle('missing', missing); pics('near', imgs); },
  failed(why) { text('worth', '<span class="num">–</span>', esc(why)); },
  best(imgs) { paint(large(imgs[0])); deck(imgs); },
  wishes({ n, usd, imgs }) { text('wished', undefined, `${some(n, 'card')}${usd ? `, ${usd}` : ''}`); pics('wished', imgs); },
  spares({ n, imgs }) { text('spare', undefined, n ? some(n, 'spare') : 'Swap cards with friends'); if (imgs) pics('spare', imgs); },
  // Only for whoever's in a binder that several people fill. What it said last time is there at once, and ours-send.js asks again.
  ours(o) {
    let t = tile('ours'); if (!o?.n) { t?.remove(); return; } if (!t) { t = document.createElement('a'); t.className = 'bt'; t.dataset.k = 'ours'; tile('shelf').after(t); }
    const one = o.n === 1; t.href = one ? `ours#${o.id}` : 'ours'; t.innerHTML = `${o.img ? `<img crossorigin="anonymous" src="${esc(o.img)}" alt="">` : ''}<span><b>Shared binders</b><small>${one ? `${esc(o.title)} · ${nf(+o.got)} of ${nf(+o.of)}` : some(+o.n, 'binder')}</small></span><span class="with" aria-hidden="true">${o.who.slice(0, 6).map(([l, seat]) => `<em${l.length > 1 ? ' class="long"' : ''} style="--c:var(--seat${+seat})">${esc(l)}</em>`).join('')}</span>`;
  },
  // Over the tiles stands who's signed in (web/me.js), and on a phone how it's going. What the browser still remembers of somebody while the account can't be reached counts too.
  account({ user, state, crowded, problem }) {
    delete html.dataset.back; const known = 'me' in html.dataset; $('#person h1').textContent = html.dataset.me || 'Profile'; $('#person small').textContent = user ? crowded?.length ? 'Not everything is saved' : state === 'saved' ? 'Signed in' : TOLD[state] ?? '' : known ? TOLD.failed : problem && problem !== 'cancelled' ? 'That didn’t work' : '';
    text('settings', undefined, user ? crowded?.length ? 'Not everything is saved' : TOLD[state] ?? '' : problem && problem !== 'cancelled' ? 'Signing in didn’t work' : 'Account, backup'); tile('settings').classList.toggle('alert', !!user && (state === 'failed' || state === 'waiting' || !!crowded?.length));
  },
};
export const part = (k, x) => PARTS[k](x);
// While the account is on its way: somebody comes back from Google, or is signed in already.
export const coming = back => { if (back) html.dataset.back = ''; $('#person small').textContent = back ? 'Signing in…' : TOLD.getting; };

// ── the cards come out of their tile ── With the mouse over it, or the keyboard on it: first they slide together, so far that the edge doesn't cut any of them, then they fan out past it. The same way back.
const FANS = '.bt:is([data-k=near],[data-k=wished],[data-k=spare],[data-k=case])', wide = matchMedia('(min-width:560px)'), turns = new WeakMap(); let soon;
async function fan(t, out) {
  const box = $('.pics,.few', t), l = box ? $$('img', box) : [], was = turns.get(t); if (!l.length || calm.matches || !wide.matches || (was?.out ?? false) === out) return;
  const me = { out }; turns.set(t, me); const T = t.offsetWidth, w = l[0].offsetWidth, side = i => +getComputedStyle(i).getPropertyValue(box.className === 'few' ? '--i' : '--m'), most = Math.max(...l.map(i => Math.abs(side(i)))) || 1;
  const together = (T / 2 - w / 2 - 9) / most, apart = w * (most > 1 ? .5 : .66), reach = most * apart + w * .72, r = t.getBoundingClientRect(), x = r.left + T / 2, by = Math.max(0, reach + 8 - x) - Math.max(0, x + reach + 8 - document.documentElement.clientWidth); // by: as far as it takes to keep all of them on the screen
  // How large they can be out there and stay under the words of the tile, and how far down they go for it.
  const turned = (most > 1 ? 7 : 10) * most * Math.PI / 180, H = l[0].offsetHeight, foot = parseFloat(getComputedStyle(l[0]).transformOrigin.split(' ')[1]), high = foot * Math.cos(turned) + w / 2 * Math.sin(turned), room = box.getBoundingClientRect().top + l[0].offsetTop + foot - (t.querySelector('small')?.getBoundingClientRect().bottom ?? r.top) - 1, down = Math.min(.11 * H, Math.max(.04 * H, 1.1 * high - room)), size = Math.max(.9, Math.min(1.1, (room + down) / high));
  const go = (at, ms, easing) => Promise.all(l.map(i => { const from = getComputedStyle(i).transform; i.getAnimations().forEach(a => a.cancel()); return i.animate([{ transform: from }, { transform: at(side(i)) ?? getComputedStyle(i).transform }], { duration: ms, easing, fill: 'forwards' }).finished.catch(() => {}); })), mine = () => turns.get(t) === me;
  await go(m => `translateX(calc(-50% + ${m * Math.min(together, apart)}px)) rotate(${m * 1.5}deg)`, 180, 'cubic-bezier(.45,0,.7,.6)'); if (!mine()) return; t.classList.toggle('out', out);
  await go(m => out ? `translate(calc(-50% + ${m * apart + by}px),${down}px) rotate(${m * (most > 1 ? 7 : 10)}deg) scale(${size})` : undefined, out ? 460 : 380, 'cubic-bezier(.2,1.1,.3,1)'); if (mine() && !out) { l.forEach(i => i.getAnimations().forEach(a => a.cancel())); turns.delete(t); }
}
for (const t of $$(FANS, board)) {
  t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(soon); soon = setTimeout(fan, 60, t, true); } }); t.addEventListener('pointerleave', () => { clearTimeout(soon); fan(t, false); });
  t.addEventListener('focus', () => { if (t.matches(':focus-visible')) fan(t, true); }); t.addEventListener('blur', () => { if (!t.matches(':hover')) fan(t, false); });
}
// Nothing stays out behind a page that's been opened.
addEventListener('room', () => { clearTimeout(soon); for (const t of $$(FANS, board)) if (turns.has(t)) { turns.delete(t); t.classList.remove('out'); $$('.pics img,.few img', t).forEach(i => i.getAnimations().forEach(a => a.cancel())); } });

// The shelf's own spines, small: the first of them once more, so they look the way they do on the shelf (shelf.js, shelf.css). The last one may stand half outside.
const boards = $('#shelf .boards'), place = $('.spines', tile('shelf')); let again;
function spines() {
  clearTimeout(again); again = setTimeout(() => {
    const all = $$('.bk', boards), first = $('.board', boards), high = place.clientHeight; if (!all.length && !boards.classList.contains('drawn')) return; /* shelf.js is still on its way */ text('shelf', undefined, all.length ? some(+boards.dataset.n || all.length, 'binder') : 'No binders yet'); place.innerHTML = ''; if (!all.length || !high) return;
    const some8 = all.slice(0, phone.matches ? 8 : 24), tall = Math.max(...some8.map(b => b.offsetHeight)); if (!tall) return; const k = Math.min(1, high / tall), box = document.createElement('div'), row = first.cloneNode(false); let used = 0;
    for (const b of some8) { if (used > place.clientWidth) break; const c = b.cloneNode(true); c.classList.remove('up'); $('.cv', c)?.remove(); for (const x of $$('[id]', c)) x.removeAttribute('id'); row.append(c); used += (b.offsetWidth + 3) * k; }
    box.className = boards.className; box.append(row); box.style.setProperty('--k', k.toFixed(4)); box.inert = true; place.append(box);
  }, 120);
}
new MutationObserver(spines).observe(boards, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] }); new ResizeObserver(spines).observe(place);

// api.numbers(): the pictures of the set come at once on the page for them.
export function begin(api) { opened = { numbers: api.numbers }; show(now, { focus: false, stay: true }); }
