// Binders change places on the shelf (shelf.js): dragged with a mouse, held and then dragged with a finger, or with Shift and an arrow key. The others make room while one is on its way, also from board to board.
import { moved, place } from './changeplaces.js';

const LINE = 1e5; // the boards one after the other as one long line, this much for each
// board: all the boards. fixed(): how many at the beginning stay where they are, Infinity if nothing can be moved. spots(order): where each spine stands in that order, as [x, y] of its lower left corner. put(order): makes it so. ready(): puts a binder that's out back first.
export function start(board, { fixed, spots, put, ready, name, calm }) {
  const els = () => [...board.querySelectorAll('.bk')], can = el => { const l = els(); return el && !el.classList.contains('out') && l.length - fixed() > 1 && l.indexOf(el) >= fixed(); }; let on = null;
  // For screen readers.
  const heard = Object.assign(document.createElement('p'), { className: 'sr' }); heard.setAttribute('role', 'status'); board.after(heard); const tell = text => { heard.textContent = ''; setTimeout(() => { heard.textContent = text; }, 90); };
  const say = to => { const l = els(), n = l.length - fixed(); tell(`${name(fixed() + to)} is number ${to + 1} of your ${n} pinned binders now.`); };
  function lift() {
    ready(); const l = els(), f = fixed(), at = spots(moved(l.length, 0, 0)), feet = [...new Set(at.map(p => p[1]))].sort((a, b) => a - b), i = l.indexOf(on.el); Object.assign(on, { up: true, l, f, at, feet, i, to: i - f, w: l.map(e => e.offsetWidth), s: scrollY }); on.mid = l.slice(f).map((_, k) => feet.indexOf(at[f + k][1]) * LINE + at[f + k][0] + on.w[f + k] / 2);
    board.classList.add('moving'); on.el.classList.add('lift'); if (on.touch) navigator.vibrate?.(8); move(on.x, on.y); edge();
  }
  function move(x, y) {
    if (!on?.up) return; Object.assign(on, { x, y }); const { l, f, i, at, feet } = on, dx = x - on.x0, dy = y - on.y0 + scrollY - on.s, foot = at[i][1] + dy, row = feet.reduce((a, v, k) => Math.abs(v - foot) < Math.abs(feet[a] - foot) ? k : a, 0), to = place(on.mid, i - f, row * LINE + Math.min(LINE / 2, Math.max(0, at[i][0] + on.w[i] / 2 + dx)));
    on.el.style.setProperty('--mx', `${dx.toFixed(1)}px`); on.el.style.setProperty('--my', `${dy.toFixed(1)}px`); if (to === on.to) return; on.to = to; const next = spots(moved(l.length, i, f + to));
    l.forEach((e, k) => { if (k === i) return; e.style.setProperty('--mx', `${(next[k][0] - at[k][0]).toFixed(1)}px`); e.style.setProperty('--my', `${(next[k][1] - at[k][1]).toFixed(1)}px`); });
  }
  // Near the upper or lower edge of the window the page moves along.
  function edge() { if (!on?.up) return; const by = on.y > innerHeight - 110 ? 9 : on.y < 80 ? -9 : 0; if (by) { const was = scrollY; scrollBy({ top: by, behavior: 'instant' }); if (scrollY !== was) move(on.x, on.y); } requestAnimationFrame(edge); }
  function end(keep = true) {
    if (!on) return; clearTimeout(on.wait); const o = on; on = null; if (!o.up) return; const far = Math.hypot(o.x - o.x0, o.y - o.y0) > 6, now = o.el.getBoundingClientRect(), to = keep ? o.to : o.i - o.f, clean = () => { for (const e of o.l) { e.style.removeProperty('--mx'); e.style.removeProperty('--my'); } board.classList.remove('moving'); o.el.classList.remove('lift'); };
    // The click that ends it pulls nothing out. A finger that only stayed a little longer is still a press.
    if (far) addEventListener('click', e => { if (board.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, once: true, signal: AbortSignal.timeout(350) });
    if (o.i - o.f === to) { board.classList.add('settling'); clean(); setTimeout(() => board.classList.remove('settling'), 300); return; }
    clean(); put(moved(o.l.length, o.i, o.f + to)); const r = o.el.getBoundingClientRect(); if (!calm.matches) o.el.animate([{ translate: `${now.left + now.width / 2 - r.left - r.width / 2}px ${now.top + now.height / 2 - r.top - r.height / 2}px`, scale: 1.05, zIndex: 9 }, { translate: '0 0', scale: 1, zIndex: 9 }], { duration: 230, easing: 'cubic-bezier(.2,.9,.3,1)' }); say(to);
  }
  board.addEventListener('pointerdown', e => { const el = e.target.closest?.('.bk'); if (e.button || !e.isPrimary || !can(el)) return; const touch = e.pointerType !== 'mouse'; on = { el, touch, id: e.pointerId, x0: e.clientX, x: e.clientX, y0: e.clientY, y: e.clientY }; if (touch) on.wait = setTimeout(() => { if (on && !on.up) lift(); }, 300); });
  addEventListener('pointermove', e => { if (!on || e.pointerId !== on.id) return; if (!on.el.isConnected) { clearTimeout(on.wait); on = null; board.classList.remove('moving'); return; } if (!on.up) { const far = Math.hypot(e.clientX - on.x0, e.clientY - on.y0); if (on.touch) { if (far > 9) { clearTimeout(on.wait); on = null; } return; } if (far < 6) return; on.x = e.clientX; on.y = e.clientY; lift(); } move(e.clientX, e.clientY); });
  addEventListener('pointerup', e => { if (on && e.pointerId === on.id) end(); }); addEventListener('pointercancel', e => { if (on && e.pointerId === on.id) end(false); });
  // While a finger holds one, the page doesn't scroll under it, and no menu comes up.
  board.addEventListener('touchmove', e => { if (on?.up) e.preventDefault(); }, { passive: false }); board.addEventListener('contextmenu', e => { if (on?.touch) e.preventDefault(); }); board.addEventListener('dragstart', e => { if (on) e.preventDefault(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && on?.up) { e.stopPropagation(); end(false); } }, { capture: true });
  board.addEventListener('keydown', e => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], sp = e.target.closest?.('.sp'); if (!by || !sp || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); ready(); const l = els(), i = l.indexOf(sp.parentNode), to = i + by; if (l.length - fixed() < 2 || i < fixed() || to < fixed() || to >= l.length) return;
    put(moved(l.length, i, to)); sp.focus({ preventScroll: true }); sp.scrollIntoView({ block: 'nearest', inline: 'nearest' }); say(to - fixed());
  });
}
