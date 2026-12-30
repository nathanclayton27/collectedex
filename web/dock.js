// The hand of cards behind the bar (places.js): point at Binders or My cards, hold it with a finger and slide to a card, or press arrow up, and its pages rise as six small cards. A plain press still goes straight to the place.
// Loaded when the pointer comes near or a finger comes down. What's on the cards comes from dock-told.js and the index of the binders (app/data.js).
import { lazy, style } from './get.js';
import { here, words, worth } from './dock-told.js';

let css; const styled = () => css ??= style(new URL('./dock.css', import.meta.url)).then(() => true, () => { css = null; return false; }); // without it there's no hand
const calm = matchMedia('(prefers-reduced-motion:reduce)'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nf = n => n.toLocaleString('en-US'), $ = (q, e) => e.querySelector(q), $$ = (q, e) => [...e.querySelectorAll(q)];
const pic = (src, cls = '') => src ? `<img crossorigin="anonymous" src="${esc(src)}" alt="" draggable="false" decoding="async"${cls && ` class="${cls}"`}>` : '';
// name, where it leads, what stands under the name, its key
const HANDS = {
  binders: [['pokemon', 'Pokémon', './#pokemon'], ['sets', 'Sets', './#sets'], ['trainers', 'Trainers', './#trainers'], ['artists', 'Artists', './#artists'], ['kinds', 'Kinds', './#kinds'], ['collections', 'Collections', './#collections']],
  mine: [['cards', 'Cards', 'collection#worth'], ['shelf', 'Shelf', 'collection#shelf'], ['wish', 'Wish list', 'collection#wished'], ['trades', 'Trades', 'trade'], ['show', 'Show off', 'collection#show'], ['settings', 'Settings', 'collection#settings']],
};
const ROOM = { worth: 'cards', shelf: 'shelf', wished: 'wish', spare: 'trades', show: 'show', settings: 'settings', safe: 'settings', bring: 'settings', share: 'show' }, PAGE = { trade: 'trades', want: 'wish', case: 'show', wall: 'show', plan: 'shelf', sets: 'sets', trainers: 'trainers', artists: 'artists', symbols: 'sets', kinds: 'kinds', foils: 'kinds' };
let api, bar, hand = null, up = null, timer, rest = null, hold = null, quiet = false, skip = false, leaving = false, how = '';

// ── what's on the cards ──
const LAMP = '<i class="lamp"></i>', SWAP = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>';
function draw(k) {
  if (k === 'binders') { kinds(); return; } let h = here(); fill(h);
  if ((h.cards || h.wishes) && !h.whole) worth().then(w => { h = { ...h, ...w, whole: true }; if (up === 'mine') { fill(h); spines(h); } }).catch(e => console.warn(e)); spines(h);
}
const put = (k, html) => { const e = $(`[data-c="${k}"] .pc`, hand); if (e && e.innerHTML !== html) { e.innerHTML = html; } }, say = (k, [small, big]) => { const c = $(`[data-c="${k}"]`, hand); if (!c) return; $('small', c).textContent = small ?? ''; const b = $('em', c); if (b) b.textContent = big || ''; };
function fill(h) {
  const w = words(h), [a, b] = h.best ?? [], [x, y] = h.wants ?? []; for (const k in w) say(k, w[k]);
  put('cards', h.cards ? `${pic(b, 'two')}${pic(a, 'one')}<em>${esc(h.usd ?? '')}</em>` : '<i class="blank"></i><i class="blank"></i><i class="blank"></i>'); put('wish', x ? `${pic(y, 'two')}${pic(x, 'one')}` : '<i class="blank"></i><i class="blank heart"></i>');
  put('trades', `${a ? pic(a) : '<i class="blank"></i>'}${SWAP}${x ? pic(x) : '<i class="blank"></i>'}`); put('show', `${LAMP}${b ? pic(b, 'two') : ''}${a ? pic(a, 'one') : '<i class="blank one"></i>'}`);
  put('settings', h.set.map(on => `<i class="sw${on ? ' on' : ''}"></i>`).join(''));
}
// The first binders of the shelf with their names, two of them with a picture. Their names come from the index of the binders.
async function spines(h) {
  const l = (h.shelf.length ? h.shelf : h.sets ?? []).slice(0, 5), html = l => l.map(b => `<span class="sp"${b.src ? ` style="background-image:url('${esc(b.src)}')"` : ''}><b>${esc(b.name || 'My binder')}</b></span>`).join('');
  if (!l.length) { put('shelf', '<span class="sp"></span><span class="sp"></span><span class="sp"></span>'); return; } if (l.every(b => b.name)) put('shelf', html(l));
  try { const { binderOf, needIndex } = await lazy(() => import('./app/data.js')); await needIndex(); const { address } = await lazy(() => import('./pictures.js')); let n = 0; const full = l.map(b => { const x = b.key.startsWith('made=') ? null : binderOf(b.key), src = x?.src && n < 2 ? (n++, address(x.src)) : ''; return { name: b.name ?? x?.name, src }; }).filter(b => b.name); if (up === 'mine') put('shelf', html(full)); } catch (e) { console.warn(e); }
}
// How many there are of each, and one well-known binder of each as its picture: the same ones the search shows.
async function kinds() {
  try {
    const { index, needIndex } = await lazy(() => import('./app/data.js')), { address } = await lazy(() => import('./pictures.js')); await needIndex(); if (up !== 'binders') return;
    const by = { pokemon: ['p', index.pokemon], sets: ['set', index.sets], trainers: ['t', index.trainers], artists: ['artist', index.artists], kinds: ['kind', index.kinds], collections: ['c', index.collections] };
    for (const [k, [key, l]] of Object.entries(by)) { say(k, [nf(l.length)]); const x = index.popular.find(b => b.key.startsWith(key + '=')); put(k, pic(x && (x.fan?.[x.fan.length >> 1]?.img ?? address(x.src)), 'whole')); }
  } catch (e) { console.warn(e); }
}

// ── up and down ──
function build() {
  hand = document.createElement('nav'); hand.className = 'hand'; hand.hidden = true; document.body.append(hand);
  hand.addEventListener('pointerenter', () => clearTimeout(timer)); hand.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && how === 'mouse') away(280); });
  hand.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; go(a, e); });
  hand.addEventListener('keydown', e => { const l = $$('a', hand), i = l.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: api.phone.matches ? -3 : 0, ArrowDown: api.phone.matches ? 3 : 0 }[e.key]; if (d === undefined) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'ArrowDown' && (!d || i + d >= l.length)) return down(true); if (d) l[(i + d + l.length) % l.length].focus({ preventScroll: true }); });
  hand.addEventListener('focusout', e => { if (e.relatedTarget && !hand.contains(e.relatedTarget) && !bar.contains(e.relatedTarget)) shut(); });
}
const button = k => $(`[data-place="${k}"]`, bar);
async function deal(k, by) {
  if (api.busy() || document.querySelector('dialog:modal') || !bar.getClientRects().length) return; clearTimeout(timer); how = by; if (up === k) return; up = k; if (!await styled()) { if (up === k) up = null; return; } if (up !== k) return; if (!hand) build();
  const l = HANDS[k], page = location.pathname.split('/').pop().replace(/\.html$/, ''), room = document.documentElement.dataset.room, now = !api.app && (page === 'collection' ? ROOM[room] : PAGE[page]), n = l.length;
  hand.getAnimations().forEach(a => a.cancel()); hand.hidden = false; hand.dataset.of = k; hand.setAttribute('aria-label', k === 'mine' ? 'My cards' : 'Binders');
  hand.innerHTML = l.map(([c, name, to], i) => `<a href="${to}" data-c="${c}" draggable="false" style="--n:${i - (n - 1) / 2}"${c === now ? ' aria-current="page"' : ''}><span class="cd"><span class="tx"><b>${name}</b><small></small></span><span class="pc" aria-hidden="true"></span></span></a>`).join(''); place(k); draw(k);
  if (k === 'mine') lazy(() => import('./pending.js')).then(m => { const e = $('[data-c=trades] b', hand); if (e) m.badge(e); }).catch(() => {}); // how many are pending
  api.shade(true, by !== 'mouse').shut = () => down(false);
  if (!calm.matches) $$('.cd', hand).forEach((c, i) => { const m = Math.abs(i - (n - 1) / 2); c.animate([{ transform: `translate(calc(var(--from) - var(--dx,0px)),70%) scale(.3) rotate(${(n / 2 - i) * 6}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360 + m * 24, delay: m * 16, easing: 'cubic-bezier(.2,1.12,.35,1)', fill: 'backwards' }); });
  if (by === 'keys') $('a[aria-current],a', hand).focus({ preventScroll: true });
}
// Over the middle of the bar, or as near to it as the window allows.
function place(k) { if (api.phone.matches) return; const b = bar.getBoundingClientRect(), c = button(k).getBoundingClientRect(), W = document.documentElement.clientWidth, l = $$('a', hand);
  // How far the cards reach to both sides, as they lean. Wider than the window: they lean less.
  l.forEach(a => { a.style.transition = 'none'; }); hand.style.left = `${W / 2}px`; let half; for (let tilt = 3.2; tilt >= 0; tilt -= .4) { hand.style.setProperty('--tilt', `${tilt}deg`); half = Math.max(...l.flatMap(a => { const r = a.getBoundingClientRect(); return [W / 2 - r.left, r.right - W / 2]; })); if (half <= W / 2 - 20) break; }
  const x = Math.max(half + 14, Math.min(W - half - 14, b.left + b.width / 2)); hand.style.left = `${x}px`; hand.style.setProperty('--half', `${half}px`); hand.style.bottom = `${innerHeight - b.top + 18}px`; hand.style.setProperty('--from', `${c.left + c.width / 2 - x}px`); void hand.offsetWidth; l.forEach(a => { a.style.transition = ''; }); }
export function shut() {
  clearTimeout(timer); if (!up) return; up = null; how = ''; if (!api.busy()) api.shade(false); const h = hand; if (!h) return; if (calm.matches) { h.hidden = true; return; }
  h.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 20px' }], { duration: 170, easing: 'ease-in' }).finished.then(() => { if (!up) h.hidden = true; }, () => {});
}
// Put away by someone: the entry it has in the browser's history (only after a finger, below) goes too.
function down(focus) { const k = up; if (history.state?.hand) history.back(); else shut(); if (focus && k) button(k).focus({ preventScroll: true }); }
// While the cards rise they pass under a pointer that rests on the button. That isn't leaving, so what's under it is looked at once more.
const away = ms => { clearTimeout(timer); timer = setTimeout(() => { leaving = false; if (!up || !hand?.matches(':hover') && !button(up)?.matches(':hover')) shut(); }, ms); };
// To a page. If the hand has an entry in the history, the page takes its place there, so Back doesn't stop at a hand that's gone.
function go(a, e) {
  const c = a.dataset.c, kind = api.app && up === 'binders', same = kind || new URL(a.href).pathname.replace(/\.html$/, '') === location.pathname.replace(/\.html$/, '');
  if (history.state?.hand) { e?.preventDefault(); e?.stopPropagation(); if (!same) { location.replace(a.href); return; } const href = a.getAttribute('href'); addEventListener('popstate', () => setTimeout(() => visit(href, kind && c), 0), { once: true }); history.back(); return; }
  if (kind) { e?.preventDefault(); e?.stopPropagation(); shut(); api.kind(c); return; } if (!e) { const href = a.getAttribute('href'); shut(); visit(href); } else if (same) shut();
}
// A link that's pressed for someone: on My collection its own script takes it (bento.js).
function visit(href, kind) { if (kind) return api.kind(kind); const a = Object.assign(document.createElement('a'), { href, hidden: true }); document.body.append(a); a.click(); a.remove(); }

// ── the mouse, a finger, the keys ──
const has = e => { const k = e.target.closest?.('[data-place]')?.dataset.place; return HANDS[k] ? k : null; };
// Pointing isn't passing by: the pointer has to stay at about the same place for a moment.
function over(e) {
  if (e.pointerType !== 'mouse' || quiet) return; const k = has(e); if (!k) { rest = null; if (!up) clearTimeout(timer); else if (how === 'mouse' && !leaving) { leaving = true; away(260); } return; } leaving = false;
  if (up === k) { clearTimeout(timer); return; } if (rest?.k === k && Math.hypot(e.clientX - rest.x, e.clientY - rest.y) < 14) return; rest = { k, x: e.clientX, y: e.clientY }; clearTimeout(timer); timer = setTimeout(() => deal(k, 'mouse'), up ? 80 : 120);
}
const aim = e => { const a = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.('.hand a')).find(Boolean); if (hand) for (const x of $$('a', hand)) x.classList.toggle('aim', x === a); return a; };
function press(e) {
  if (e.pointerType === 'mouse') { quiet = true; clearTimeout(timer); return; } const k = has(e); if (!k) return; const b = button(k); try { b.setPointerCapture(e.pointerId); } catch {}
  hold = { k, id: e.pointerId, x: e.clientX, y: e.clientY, open: false, timer: setTimeout(() => open(), 230) };
}
const open = () => { if (!hold || hold.open) return; hold.open = true; if (up === hold.k) return; navigator.vibrate?.(8); deal(hold.k, 'finger'); };
function slide(e) { if (!hold || e.pointerId !== hold.id) return; if (hold.open) { aim(e); return; } if (hold.y - e.clientY > 16) { clearTimeout(hold.timer); open(); } else if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 24) { clearTimeout(hold.timer); hold = null; } }
function drop(e) {
  if (!hold || e.pointerId !== hold.id) return; clearTimeout(hold.timer); const was = hold; hold = null; if (!was.open) return; skip = true; setTimeout(() => { skip = false; }, 350); if (e.type === 'pointercancel') return shut(); const a = aim(e);
  if (a) go(a); else if (up && !history.state?.hand) history.pushState({ ...history.state, hand: true }, ''); // it stays, so there's time to choose. Back puts it away.
}
export function begin(a) {
  api = a; bar = a.bar; styled();
  bar.addEventListener('pointermove', over); bar.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; quiet = false; rest = null; if (up && how === 'mouse') away(280); else if (!up) clearTimeout(timer); });
  bar.addEventListener('pointerdown', press); for (const on of ['pointermove', 'pointerup', 'pointercancel']) addEventListener(on, e => on === 'pointermove' ? slide(e) : drop(e), { passive: true });
  bar.addEventListener('click', e => { if (skip) { e.preventDefault(); e.stopPropagation(); skip = false; return; } if (up && e.target.closest('[data-place]') && !e.ctrlKey && !e.metaKey && !e.shiftKey) { if (history.state?.hand) { const b = e.target.closest('[data-place]'); e.preventDefault(); e.stopPropagation(); addEventListener('popstate', () => setTimeout(() => b.click(), 0), { once: true }); history.back(); } else shut(); } }, true);
  bar.addEventListener('keydown', keys); addEventListener('keydown', e => { if (up && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); down(true); } }, true);
  addEventListener('pointerdown', e => { if (up && !hold && !hand?.contains(e.target) && !bar.contains(e.target) && !e.target.closest?.('.darken')) shut(); }, true);
  addEventListener('popstate', () => { if (up && how !== 'mouse' && !history.state?.hand) shut(); }); addEventListener('resize', () => { if (up && !hold) down(false); }); addEventListener('pagehide', shut); addEventListener('room', shut);
}
const keys = e => { const k = has(e); if (e.key !== 'ArrowUp' || !k) return; e.preventDefault(); e.stopPropagation(); deal(k, 'keys'); };
// What made this file load happened before it was here.
export function first(e) { if (e.type === 'keydown') keys(e); else if (e.pointerType === 'mouse') { if (bar.contains(e.target)) over(e); } else if (e.type === 'pointerdown' && bar.contains(e.target)) press(e); }
