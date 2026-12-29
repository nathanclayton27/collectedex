// The cards beside an opened one, on phones: the one before it and the one after it look in from the sides, and all of them follow the finger. Loaded with the first card that's opened there.
// engine.js says which cards they are, writes the words and puts foil on the one in the middle; how they stand and move is here. The ones at the sides are plain pictures.
import { $, $$, calm, clamp, dlg, esc, flicked, gotten, limit, mix, picture, play, S } from './base.js';

// ── how it moves, in numbers ── 0 is the opened card, -1 the one before it, 1 the one after it.
const GAP = 16, LEAN = 24, SLACK = 16, SWITCH = .54;
// The first pixels of a finger only move the light, as they always have; from there on the cards come along. A soft start, so there's no point at which they jump.
export const pulled = dx => dx - SLACK * Math.tanh(dx / SLACK);
// Where the row ends it gives way a little.
export const held = (pos, first, last) => pos < first ? first + (pos - first) * .3 : pos > last ? last + (pos - last) * .3 : pos;
// The way back: where the finger would have to be for that. For one that takes hold of the row while it's still out there.
export const loose = (pos, first, last) => pos < first ? first + (pos - first) / .3 : pos > last ? last + (pos - last) / .3 : pos;
// Which card it comes to rest at. swiped: that was a swipe, as everywhere on the site (flicked() in base.js); shown: the one whose name is on the screen; from: the one the row stood at, or was on its way to, when the finger took hold; dx, far: how far it is from there, and the farthest it was; speed: in pixels a millisecond, both to the right.
// A finger that only touched the cards on their way doesn't change it. A throw counts if it goes a little way and didn't turn round: a finger that goes to and fro plays with the light.
export function landing({ shown, from, dx, far, speed, swiped = false, first, last }) {
  const thrown = swiped || Math.abs(speed) > .3 && speed * dx > 0 && Math.abs(dx) > 36 && far - Math.abs(dx) < 20, to = far < 8 ? from : !thrown ? shown : dx < 0 ? Math.max(shown, from + 1) : Math.min(shown, from - 1);
  return clamp(to, first, last);
}
// How fast the finger was in its last moments: [time, x] of its moves, and when it let go. One that rests first throws nothing.
export function speedOf(moves, now) { const l = moves.filter(m => now - m[0] < 90), [a, z] = [l[0], l.at(-1)]; return l.length > 1 && z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : 0; }
// From one card to the next, for a card w wide on a screen wide pixels wide: a small gap, and at least 30 pixels of the neighbor in sight.
export const strideOf = (w, wide) => clamp((wide / 2 - 30 + .433 * w) / .948, w + 4, w + GAP);

// ── the row ──
let row = null, api = null, turn = 0;
export const lend = lent => { api = lent; };
const at = k => k ? row.at < 0 ? null : row.list[row.at + k] ?? null : row.card, first = () => row.at < 0 ? 0 : -row.at, last = () => row.at < 0 ? 0 : row.list.length - 1 - row.at;
const copy = i => { const n = i.cloneNode(); n.alt = ''; n.decoding = 'sync'; n.draggable = false; return n; };
export const on = layout => !!row && row.layout === layout;
// The light while a finger moves the cards: where it is over the place in the middle. A card that follows the finger would have it at the same spot all the time.
export const light = big => row?.big === big && row.held?.moves && row.light || null;
// How much a card leans with the light, 0 to 1: the one in the middle does, one on its way to the side turns with the row instead.
export const upright = big => big.flat ? 0 : row?.big !== big ? 1 : clamp(1 - Math.abs(row.pos) * 1.8) * clamp((performance.now() - row.since) / 700);

function put(el, d) {
  const far = Math.abs(d), { s, y } = row.fit, step = strideOf(row.w * s, row.wide) / s; el.style.visibility = far > 1.9 ? 'hidden' : '';
  el.style.transform = !d && s === 1 && !y ? '' : `translateY(${y.toFixed(2)}px) scale(${s.toFixed(4)}) perspective(1100px) translate3d(${(d * step).toFixed(2)}px,${(far * 7).toFixed(2)}px,${(-far * 60).toFixed(2)}px) rotateY(${clamp(-d * LEAN, -LEAN, LEAN).toFixed(2)}deg)`;
  el.style.opacity = far > 1.4 ? clamp((1.9 - far) * 2).toFixed(3) : '';
}
function place() {
  if (!row.w) return; const { pos } = row; let near = row.shown; if (Math.abs(pos - near) > SWITCH) near = clamp(Math.round(pos), first(), last()); if (near !== row.shown) pass(near);
  // A card with fewer lines under it is larger and stands lower. That happens on the way from the middle between two cards to the new one, not at once when the words change.
  const o = row.off, t = !o ? 1 : (pos - row.shown) * o.side > 0 ? clamp(1 - Math.abs(pos - row.shown) / SWITCH) : 1, u = t * t * (3 - 2 * t); row.fit = o ? { s: mix(o.s, 1, u), y: mix(o.y, 0, u) } : { s: 1, y: 0 };
  put(row.big, -pos); for (const [k, f] of row.beside) put(f.el, k - pos); for (const g of row.gone) put(g.el, g.k - pos);
  const words = clamp(1.25 - Math.abs(pos - row.shown) * 2.6); row.pane.style.opacity = words < 1 ? words.toFixed(3) : '';
}
const measure = () => { row.w = row.big.offsetWidth; row.wide = dlg.clientWidth; row.mid = row.frame.offsetTop + row.frame.offsetHeight / 2; };
// The words change to those of another card, which can change the room that's left for the cards.
function pass(k) {
  const w = row.w * row.fit.s, mid = row.mid + row.fit.y, side = Math.sign(row.pos - k) || 1; api.pass(at(k)); row.shown = k; row.passed = true; measure();
  row.off = Math.abs(w - row.w) < .5 && Math.abs(mid - row.mid) < .5 ? null : { s: w / row.w, y: mid - row.mid, side };
}

// ── the pictures ── What the page behind has loaded is used at once; the large ones come when the opened card has everything. Until then there's an empty card, so nothing gets another place.
function make(k) {
  const c = at(k), el = document.createElement('div'), face = document.createElement('div'); el.className = 'flank'; el.dataset.step = Math.sign(k); el.setAttribute('aria-hidden', 'true'); face.className = 'face'; el.append(face); const f = { c, el, face, k };
  if (!c.img) nothing(f); else { const small = gotten(c.img), big = c.big && gotten(c.big); if (small) face.append(f.small = copy(small)); if (big && big !== small) face.append(f.big = copy(big)); }
  row.frame.append(el); row.beside.set(k, f); return f;
}
const nothing = f => { f.face.innerHTML = `<span class="nopic"><b>${esc(f.c.name)}</b>${esc(f.c.set)}<br>No picture of this one yet</span>`; };
async function large(f) {
  if (f.big || !f.c.img) return; const i = await picture(f.c.big || f.c.img), has = f.face.firstChild; if (!i) { if (!has) nothing(f); return; }
  const n = copy(i); await n.decode?.().catch(() => {}); if (f.big || !f.el.isConnected) return; f.big = n; f.face.append(n); play(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' }).finished.then(a => a.cancel()).catch(() => {});
}
// One after the other, and never while something moves.
async function fetchAll() {
  const me = ++turn, mine = row, free = async () => { while (S.busy) await limit(90); return me === turn && row === mine && dlg.open; }; if (row.card.img) await picture(row.card.big || row.card.img); await limit(60);
  for (const k of [1, -1]) { if (!await free()) return; const f = row.beside.get(k); if (f) { await large(f); if (await free()) api.ahead(f.c); } }
}

// After the card has been drawn anew. list, at: the cards it's one of and its place there, -1 if it has none; card: itself, which can be a version that's not in the list.
export function set({ card, list, at: i }) {
  const layout = $('.layout', dlg), frame = $('.frame', dlg), big = $('.big:not(.ghost)', dlg); if (!frame || !big) { clear(); return; } const old = row, fresh = !old || !dlg.open;
  old?.eye.disconnect(); row = { list, at: i, card, layout, frame, big, pane: $('.pane', dlg), beside: new Map(), gone: [], pos: 0, goal: 0, v: 0, shown: 0, since: -1e9, fit: { s: 1, y: 0 }, off: null, w: 0 };
  for (const k of [-1, 1]) {
    const c = at(k), was = old?.beside.get(k); if (was && was.c === c && !fresh) { frame.append(was.el); row.beside.set(k, was); continue; }
    if (was && !fresh) leave(was.el, k); if (!c) continue; const { el } = make(k);
    play(el, fresh ? [{ opacity: 0, translate: `${k * 90}px 0` }, { opacity: 1, translate: '0 0' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: fresh ? 620 : 300, delay: fresh && S.busy ? 420 : fresh ? 0 : 120, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.then(a => a.cancel()).catch(() => {});
  }
  row.eye = new ResizeObserver(() => { if (row?.frame !== frame || row.moving) return; measure(); place(); }); row.eye.observe(frame); if (dlg.open) { measure(); place(); }
  listen(layout); fetchAll();
}
export function clear() { if (!row) return; cancelAnimationFrame(row.raf); row.eye?.disconnect(); turn++; const { done, moving, big, pane, beside } = row; row = null; if (moving) { S.busy = false; big.style.transform = big.style.visibility = pane.style.opacity = ''; for (const f of beside.values()) f.el.remove(); } done?.(); }
dlg.addEventListener('close', clear);
// Something that stood there fades and is gone.
function leave(el, k, ms = 260) { if (!el.isConnected) row.frame.append(el); el.style.pointerEvents = 'none'; const g = { el, k }; row.gone.push(g); play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in' }).finished.catch(() => {}).then(() => { el.remove(); if (row) row.gone = row.gone.filter(x => x !== g); }); }

// ── moving ──
function begin() {
  if (row.moving) return; row.moving = true; S.busy = true; row.big.slides = true; turn++; measure(); row.last = performance.now(); wake();
}
const wake = () => { row.raf ||= requestAnimationFrame(now => safely(step, now)); };
// A slip here must not lock the page: the row is given up, and the card that's there can still be used and closed.
function safely(f, x) { try { f(x); } catch (e) { console.error(e); clear(); } }
function step(now) {
  if (!row) return; row.raf = 0; if (!dlg.open || !row.layout.isConnected) { clear(); return; }
  if (!row.held) {
    const dt = Math.min(.12, (now - row.last) / 1000), n = Math.max(1, Math.ceil(dt / .006)); if (calm.matches) { row.pos = row.goal; row.v = 0; }
    for (let i = 0; i < n; i++) { row.v += ((row.goal - row.pos) * 190 - row.v * 25) * dt / n; row.pos += row.v * dt / n; }
    if (Math.abs(row.goal - row.pos) < .0015 && Math.abs(row.v) < .03) { rest(); return; }
  }
  row.last = now; for (let k = Math.floor(row.pos) - 1; k <= Math.ceil(row.pos) + 1; k++) if (k && at(k) && !row.beside.has(k)) make(k);
  place(); wake();
}
// It stands still: the card in the middle is the opened one now, with everything that belongs to it.
function rest() {
  cancelAnimationFrame(row.raf); row.raf = 0; row.pos = row.goal; row.v = 0; place(); const k = row.goal, { done, passed, big: old } = row;
  if (k) {
    const c = at(k), f = row.beside.get(k), left = row.card, exact = row.at + k, big = api.arrive(c, big => {
      // It keeps the pictures it came with: a new one would have to be drawn first, and be gone for a moment.
      const [small, large] = $$('img', big), mine = [f?.small, f?.big].filter(Boolean); if (!mine.length) { if (small) $('.face', big).style.background = 'rgb(255 255 255/.08)'; return; } // no picture yet: the empty card stays until it comes
      mine[0].alt = c.name; if (f.small) { small?.replaceWith(f.small); if (f.big) large?.replaceWith(f.big); } else { small?.replaceWith(f.big); large?.remove(); }
    });
    f?.el.remove(); const all = row.beside; row.beside = new Map(); for (const [i, x] of all) if (i !== k) { if (Math.abs(i - k) > 1 || i === k) x.el.remove(); else { x.k = i - k; x.el.dataset.step = Math.sign(x.k); row.beside.set(x.k, x); } }
    Object.assign(row, { at: exact, card: c, big, pos: 0, goal: 0, shown: 0, since: performance.now(), off: null, fit: { s: 1, y: 0 } }); for (const i of [-1, 1]) if (at(i) && !row.beside.has(i)) make(i);
    // The one that was open is a plain picture now, too. Its foil fades.
    old.flat = true; if (Math.abs(k) === 1 && at(-k)?.id === left.id) { Object.assign(old.style, { inset: 0, margin: 'auto', width: row.w + 'px', height: row.w * 88 / 63 + 'px' }); leave(old, -k, 420); } else old.remove();
  } else if (passed) api.back(row.card);
  Object.assign(row, { moving: false, passed: false, off: null, done: null }); row.big.slides = false; S.busy = false; measure(); place(); fetchAll(); done?.();
}
// What's asked for in the middle of it, by Back or Close: the card whose name is on the screen is there at once.
export function land() { if (!row?.moving) return; row.held = null; row.goal = row.shown; safely(rest); }
// Where a card stands beside the open one: -1, 1, or 0 if it doesn't.
export const sideOf = c => !row || row.moving || !row.w ? 0 : [1, -1].find(k => at(k)?.id === c.id) ?? 0;
export function go(k) { begin(); row.goal = k; return new Promise(done => { row.done = done; }); }

// ── the finger ── Up and down belong to the sheet (follow() in phone.js), which decides at the same eight pixels.
function listen(layout) {
  if (layout.flanked) return; layout.flanked = true; const here = () => row?.layout === layout;
  const drop = () => { if (!here() || !row.held) return; const { how } = row.held; row.held = null; if (how === 'row') { row.goal = row.from; row.last = performance.now(); wake(); } };
  layout.addEventListener('pointerdown', e => {
    if (!here()) return; if (!e.isPrimary) { drop(); return; } if (e.pointerType === 'mouse' || e.button || S.busy && !row.moving || !row.w) return; const strip = e.target.closest('.others'); if (strip && strip.scrollWidth > strip.clientWidth + 1) return; // that one slides itself
    const r = row.frame.getBoundingClientRect(), w = row.w, h = w * 88 / 63; row.from = row.moving ? row.goal : 0; row.held = { id: e.pointerId, x: e.clientX, y: e.clientY, pos: loose(row.pos, first(), last()), step: strideOf(w, row.wide), far: 0, t: e.timeStamp, how: row.moving ? 'row' : '', box: [r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h], moves: null, all: [[e.timeStamp, e.clientX]] };
    if (row.moving) row.v = 0;
  });
  layout.addEventListener('pointermove', e => {
    const h = here() && row.held; if (!h || h.id !== e.pointerId) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; h.all.push([e.timeStamp, e.clientX]); if (h.all.length > 40) h.all.shift();
    if (!h.how) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; h.how = Math.abs(dx) > Math.abs(dy) ? 'row' : 'other'; if (h.how === 'row') { if (S.busy && !row.moving) { row.held = null; return; } begin(); } }
    if (h.how !== 'row') return; if (!layout.hasPointerCapture(h.id)) try { layout.setPointerCapture(h.id); } catch {}
    h.far = Math.max(h.far, Math.abs(dx)); h.moves = true; row.light = { x: clamp((e.clientX - h.box[0]) / h.box[2]), y: clamp((e.clientY - h.box[1]) / h.box[3]) }; row.pos = held(h.pos - pulled(dx) / h.step, first(), last());
  });
  layout.addEventListener('pointerup', e => {
    const h = here() && row.held; if (!h || h.id !== e.pointerId) return; row.held = null; if (h.how !== 'row') return; const dx = e.clientX - h.x, speed = speedOf(h.all, e.timeStamp);
    row.goal = landing({ shown: row.shown, from: row.from, dx, far: h.far, speed, swiped: e.timeStamp - h.all.at(-1)[0] < 120 && flicked(dx, e.clientY - h.y, e.timeStamp - h.t, h.far), first: first(), last: last() }); row.v = clamp(-speed * 1000 / h.step, -7, 7); row.last = performance.now(); wake(); if (h.far > 14) hush();
  });
  layout.addEventListener('pointercancel', e => { if (here() && row.held?.id === e.pointerId) drop(); });
}
// Letting go of the row is no tap.
const hush = () => { const stop = e => { e.stopPropagation(); e.preventDefault(); }; document.addEventListener('click', stop, true); setTimeout(() => document.removeEventListener('click', stop, true), 50); };
