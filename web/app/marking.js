// Marking many cards at once: tap them, drag across them, or take the open pages or the whole binder. Every step can be undone.
import { $, app, calm, clamp, count, phone, S } from './base.js';
import { byId, owned } from './data.js';

let steps = [], stroke = null, last = null, api = {}; // api: what engine.js lends: mark(cards, on), refresh(), open()
export const useMarking = x => { api = x; };
export const startMarking = () => { steps = []; last = null; };

function change(list, on, into) {
  const todo = list.filter(c => owned(c) !== on); if (!todo.length) return 0;
  const wished = new Set(on ? todo.filter(c => api.wished(c)) : []); // marking takes them off the wish list; Undo puts them back
  api.mark(todo, on); (into ?? steps[steps.push([]) - 1]).push(...todo.map(c => [c, on, wished.has(c)])); return todo.length;
}
const icon = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const markSwitch = () => `<button class="pin" data-marking aria-pressed="${!!S.marking}" title="Mark many cards as owned">${icon('M3 12.5l4.200 4.200L15 8M12.500 16.200l.6.6L21 8')}<span>${S.marking ? 'Done' : 'Mark owned'}</span></button>`;
export const markBar = () => '<div class="marker" role="group" aria-label="Mark many cards"><p role="status"></p><button data-mark="pages"></button><button data-mark="all"></button><button data-mark="undo" aria-label="Undo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2.300 6.300M4 5v6h6"/></svg><span>Undo</span></button>' + (S.b?.nums ? `<a href="collection?${S.b.key}#numbers">By number</a>` : '') + '<button class="done" data-marking>Done</button></div>';
// What the buttons do depends on what's marked already.
export function drawMarker() {
  const bar = $('.marker', app); if (!bar) return;
  const here = S.mode === 'list' ? [] : api.open(), all = S.b.cards, some = l => l.length && l.every(owned), n = all.filter(owned).length, pages = $('[data-mark=pages]', bar), whole = $('[data-mark=all]', bar);
  // On a phone the bar at the bottom has room for the short form; how many it is stands at the top.
  if (phone.matches) { $('p', bar).innerHTML = `Tap your cards<span class="sr">, ${count(n)} of ${count(all.length)}</span>`; pages.hidden = !here.length; pages.textContent = some(here) ? 'Clear page' : 'Whole page'; whole.hidden = !!here.length; whole.textContent = some(all) ? 'Clear all' : `All ${count(all.length)}`; $('[data-mark=undo]', bar).setAttribute('aria-disabled', !steps.length); return; }
  $('p', bar).innerHTML = `<b>${count(n)} of ${count(all.length)}</b> <span>${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'}${S.mode === 'list' ? '' : ' or drag across'} ${app.clientWidth < 380 ? '' : app.clientWidth < 480 ? 'your ' : 'the '}cards${app.clientWidth < 480 ? '' : ' you own'}</span>`;
  pages.hidden = !here.length; const one = app.clientWidth < 860; pages.textContent = some(here) ? (one ? 'Clear this page' : 'Clear these pages') : one ? 'This page' : 'These pages'; whole.textContent = some(all) ? 'Clear all' : `All ${count(all.length)}`;
  $('[data-mark=undo]', bar).setAttribute('aria-disabled', !steps.length); // not disabled, so it keeps the focus
}
export function markMany(what) {
  if (what === 'undo') { const s = steps.pop(); if (s) for (const on of [true, false]) { const l = s.filter(x => x[1] === on).map(x => x[0]); if (l.length) api.mark(l, !on); } const back = (s ?? []).filter(x => x[2]).map(x => x[0]); if (back.length) api.wish(back); }
  else { const list = what === 'pages' ? api.open() : S.b.cards; change(list, !list.every(owned)); }
  api.refresh();
}
// A row or a card chosen with the keyboard; with Shift everything since the last one.
export function markOne(c, shift) {
  const l = api.list(), at = c => l.findIndex(x => x.id === c.id), a = last && at(last), b = at(c); change(shift && a > -1 && b > -1 ? l.slice(Math.min(a, b), Math.max(a, b) + 1) : [c], shift && last ? owned(last) : !owned(c)); last = c; api.refresh();
}

// ── drawing across the pockets ── The first card decides whether the stroke marks or clears. With a finger, a stroke from a card that's marked already turns the page instead: that's a swipe, and it must not clear anything.
// On a phone a quick flick turns the page wherever it starts, as it brings the next card when one is open; a slower finger marks. So what it passes in the first moment is only marked once it's clear which of the two it is.
const FLICK = { ms: 260, px: 56 }, MOMENT = 150;
const under = (x, y) => byId.get(document.elementFromPoint(x, y)?.closest?.('.book .pocket[data-card]')?.dataset.card);
function touch(c) { if (!c || stroke.seen.has(c)) return; stroke.seen.add(c); if (stroke.later) { stroke.later.push(c); return; } if (change([c], stroke.on, stroke.done)) { navigator.vibrate?.(6); api.refresh(); } }
const settle = s => { clearTimeout(s.t); const l = s.later; s.later = null; if (!l?.length) return; if (change(l, s.on, s.done)) { navigator.vibrate?.(6); api.refresh(); } };
app.addEventListener('pointerdown', e => {
  if (!S.marking || e.button || S.busy || S.mode === 'list') return; const c = under(e.clientX, e.clientY), quick = phone.matches && e.pointerType === 'touch' && !!e.target.closest?.('.book'); if (!c && !quick) return;
  if (stroke?.later) settle(stroke); if (stroke?.done.length) steps.push(stroke.done); // a second finger: what the first one marked can still be undone
  e.preventDefault(); stroke = { id: e.pointerId, on: !c || !owned(c), seen: new Set(), done: [], x: e.clientX, y: e.clientY }; if (c) last = c;
  if (quick) { const s = stroke; s.quick = [e.clientX, e.clientY, e.timeStamp]; s.later = []; s.t = setTimeout(() => settle(s), MOMENT); }
  if (e.pointerType === 'touch' && (!c || owned(c))) stroke.swipe = { c, x: e.clientX, y: e.clientY }; else touch(c);
});
app.addEventListener('pointermove', e => {
  if (stroke?.id !== e.pointerId) return;
  if (stroke.swipe) { const far = e.clientX - stroke.swipe.x; if (Math.abs(far) > 40) { stroke = null; api.turn(far < 0 ? 1 : -1); } return; }
  const dx = e.clientX - stroke.x, dy = e.clientY - stroke.y, n = Math.ceil(Math.hypot(dx, dy) / 10); // no card is skipped when it's fast
  for (let i = 1; i <= n; i++) touch(under(stroke.x + dx * i / n, stroke.y + dy * i / n)); stroke.x = e.clientX; stroke.y = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (stroke?.id !== e.pointerId) return; if (stroke.swipe && ev === 'pointerup' && Math.hypot(e.clientX - stroke.swipe.x, e.clientY - stroke.swipe.y) < 14) touch(stroke.swipe.c);
  const q = ev === 'pointerup' && stroke.quick, dx = q ? e.clientX - q[0] : 0, turn = q && !stroke.swipe && e.timeStamp - q[2] < FLICK.ms && Math.abs(dx) > FLICK.px && Math.abs(dx) > Math.abs(e.clientY - q[1]) * 2.2;
  if (turn) { clearTimeout(stroke.t); if (stroke.done.length) { api.mark(stroke.done.map(x => x[0]), !stroke.on); const back = stroke.done.filter(x => x[2]).map(x => x[0]); if (back.length) api.wish(back); api.refresh(); } stroke = null; api.turn(dx < 0 ? 1 : -1); return; }
  if (stroke.later) settle(stroke); if (stroke.done.length) steps.push(stroke.done); stroke = null; drawMarker(); });

// ── holding a card ── On a phone that ticks it, or takes the tick away again, without turning anything on first: a ring fills around the finger, then it's done.
// Returns what ends it early. done(): it's ticked, so the same finger doesn't turn the page as well.
export function holdCard(e, done) {
  const at = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.book .spread .pocket[data-card]'), c = byId.get(at?.dataset.card); if (!c) return () => {};
  let ring = null, id; const t0 = performance.now(), stop = () => { cancelAnimationFrame(id); ring?.remove(); ring = null; };
  const step = () => {
    const t = (performance.now() - t0 - 130) / 330; id = requestAnimationFrame(step); if (t < 0) return; if (!at.isConnected || S.busy) return stop();
    if (!ring) { ring = document.createElement('i'); ring.className = 'ring-of'; at.append(ring); } ring.style.setProperty('--h', clamp(t) * 100 + '%'); if (t < 1) return;
    stop(); done(); const on = !owned(c), r = at.getBoundingClientRect(); navigator.vibrate?.(12); api.hold(c, on); if (on) sparks(r.left + r.width / 2, r.top + r.height / 2);
    // The finger is still down. Letting go is no tap that opens the card.
    const hush = ev => { ev.stopPropagation(); ev.preventDefault(); }; app.addEventListener('click', hush, true); const up = () => { removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); setTimeout(() => app.removeEventListener('click', hush, true), 400); }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  };
  id = requestAnimationFrame(step); return stop;
}
function sparks(x, y, n = 14) {
  if (calm.matches) return; const box = document.createElement('div'); box.className = 'sparks'; box.setAttribute('aria-hidden', 'true'); box.style.translate = `${x}px ${y}px`; document.body.append(box);
  Promise.all(Array.from({ length: n }, (_, i) => { const s = document.createElement('i'), a = i * 360 / n + Math.random() * 14; box.append(s); return s.animate([{ transform: `rotate(${a}deg) translateX(14px) scaleX(.3)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(${74 * (.6 + Math.random() * .6)}px)`, opacity: 0 }], { duration: 480 + Math.random() * 220, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }).finished; })).catch(() => {}).then(() => box.remove());
}
// Android's menu for a picture that's held.
app.addEventListener('contextmenu', e => { if (phone.matches && e.pointerType !== 'mouse' && e.target.closest?.('.book')) e.preventDefault(); });
