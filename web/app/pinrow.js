// Pinned binders change places in the row of names at the bottom of the front page: dragged with a mouse, held and then dragged with a finger, or with Shift and an arrow key.
import { calm } from './base.js';
import { say } from './engine.js';

// The order after one of n goes from place `from` to place `to`, as a list of the old places, for all of them.
export const moved = (all, from, to) => { const l = Array.from({ length: all }, (_, i) => i); l.splice(to, 0, ...l.splice(from, 1)); return l; };
// Where it lands: as many places over as names whose middle it has passed. mid: the middles of all pinned names, at: the middle of the one on its way, now.
export const place = (mid, from, at) => { let to = from; while (to < mid.length - 1 && at > mid[to + 1]) to++; while (to > 0 && at < mid[to - 1]) to--; return to; };

// row: the names, n of them pinned, in front. put(order): makes it so.
export function start(row, n, put) {
  const names = () => [...row.querySelectorAll('[data-go]')], mine = () => names().slice(0, n), all = names().length, word = b => b.lastChild.textContent.trim(), off = new AbortController(), live = { signal: off.signal }; let on = null;
  for (const b of mine()) { b.classList.add('pin'); b.title = 'Drag to move it, or press Shift and an arrow key'; b.setAttribute('aria-keyshortcuts', 'Shift+ArrowLeft Shift+ArrowRight'); }
  const go = (from, to) => { if (from === to) return; const b = mine()[from]; put(moved(all, from, to)); say(`${word(b)} is number ${to + 1} of your ${n} pinned binders now.`, 2600); };
  const lift = () => { const l = mine(), i = l.indexOf(on.b), box = l.map(b => b.getBoundingClientRect()), s = row.scrollLeft; Object.assign(on, { up: true, l, from: i, to: i, s, mid: box.map(r => r.left + r.width / 2), step: box[i].width + (l.length > 1 ? Math.abs(box[1].left - box[0].right) : 0) }); on.b.classList.add('lift'); row.classList.add('moving'); if (on.touch) navigator.vibrate?.(8); move(on.x); edge(); };
  const move = x => {
    if (!on?.up) return; on.x = x; const by = x - on.x0 + row.scrollLeft - on.s, first = on.mid[0] - on.mid[on.from], last = on.mid.at(-1) - on.mid[on.from], d = Math.min(last + 14, Math.max(first - 14, by)); on.b.style.transform = `translateX(${d.toFixed(1)}px)`; on.to = place(on.mid, on.from, on.mid[on.from] + d);
    on.l.forEach((b, i) => { if (b !== on.b) b.style.transform = i > on.from && i <= on.to ? `translateX(${-on.step}px)` : i < on.from && i >= on.to ? `translateX(${on.step}px)` : ''; });
  };
  // At the end of a row that's longer than the screen it moves along.
  const edge = () => { if (!on?.up) return; const r = row.getBoundingClientRect(), by = on.x > r.right - 48 ? 7 : on.x < r.left + 48 ? -7 : 0; if (by) { const was = row.scrollLeft; row.scrollLeft += by; if (row.scrollLeft !== was) move(on.x); } requestAnimationFrame(edge); };
  const end = (keep = true) => {
    if (!on) return; clearTimeout(on.wait); const o = on; on = null; if (!o.up) return; for (const b of o.l) b.style.transform = ''; row.classList.remove('moving'); o.b.classList.remove('lift');
    // The click that ends it opens nothing.
    addEventListener('click', e => { if (row.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, once: true, signal: AbortSignal.timeout(350) });
    const at = o.b.getBoundingClientRect().left; if (keep) go(o.from, o.to); if (!calm.matches && keep) { const d = o.x - o.x0 + at - o.b.getBoundingClientRect().left; if (Math.abs(d) > 1 && Math.abs(d) < 600) o.b.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
  };
  row.addEventListener('pointerdown', e => { const b = e.target.closest('.pin'); if (!b || e.button || !e.isPrimary) return; const touch = e.pointerType !== 'mouse'; on = { b, touch, id: e.pointerId, x0: e.clientX, x: e.clientX, y0: e.clientY }; if (touch) on.wait = setTimeout(() => on && !on.up && lift(), 300); });
  addEventListener('pointermove', e => { if (!on || e.pointerId !== on.id) return; if (!row.isConnected) { on = null; return; } const far = Math.hypot(e.clientX - on.x0, e.clientY - on.y0); if (!on.up) { on.x = e.clientX; if (on.touch) { if (far > 9) { clearTimeout(on.wait); on = null; } return; } if (Math.abs(e.clientX - on.x0) < 6) return; lift(); } move(e.clientX); }, live);
  addEventListener('pointerup', e => { if (on && e.pointerId === on.id) end(); }, live); addEventListener('pointercancel', e => { if (on && e.pointerId === on.id) end(false); }, live);
  // While a finger holds one, the row doesn't scroll away under it, and no menu comes up.
  row.addEventListener('touchmove', e => { if (on?.up) e.preventDefault(); }, { passive: false }); row.addEventListener('contextmenu', e => { if (on) e.preventDefault(); }); row.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.key === 'Escape' && on?.up) { e.stopPropagation(); end(false); } }, { capture: true, ...live });
  row.addEventListener('keydown', e => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], b = e.target.closest?.('.pin'); if (!by || !b || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); const i = mine().indexOf(b), to = i + by; if (to < 0 || to >= n) return; go(i, to); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  return () => { end(false); off.abort(); };
}
