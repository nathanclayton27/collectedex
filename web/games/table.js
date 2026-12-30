// Cards that lie at a place on a table and fly to another: a tap chooses one, a drag puts it somewhere, a finger that rests or a mouse that stays shows it large. Keyboard: arrows, Enter, L for large.
// Each card is as wide as --w on the root, and gets moved and scaled from the upper left corner.
import { $, calm, ownSwipe, play } from '../app/base.js';

export const RATIO = 88 / 63;
// make(card, i): what's on the button. big(i): the large view. tap(i), drop: { can(i), at(i, x, y) }. grid(): how many beside each other, for the arrow keys.
export function table(root, { make, tap, drop, big, grid = () => 4 }) {
  let els = [], hold = null, timer = 0, moved = false, quiet = 0; const off = new AbortController(), on = (el, name, f, o) => el.addEventListener(name, f, { signal: off.signal, ...o }), large = document.createElement('div'); large.className = 't-big'; large.hidden = true; large.setAttribute('aria-hidden', 'true'); root.append(large); ownSwipe(root);
  const cardAt = e => e.target.closest?.('.t-card'), at = (e, x, y, s = 1, z = 1) => { e.pos = { x, y, s, z }; if (hold?.e === e && hold.drag) return; e.style.zIndex = z; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(4)})`; };
  const unlook = () => { clearTimeout(timer); large.hidden = true; };
  // It opens beside the card, wherever there's more room, and never outside the window.
  const look = e => {
    const el = big(e.i); if (!el || !e.isConnected) return; large.replaceChildren(el); large.hidden = false; const R = root.getBoundingClientRect(), r = e.getBoundingClientRect(), w = large.offsetWidth, h = large.offsetHeight, room = [r.left - R.left, R.right - r.right], mid = (r.left + r.right) / 2 - R.left; let x = Math.max(...room) > w + 24 ? (room[0] > room[1] ? r.left - R.left - w - 14 : r.right - R.left + 14) : (mid < R.width / 2 ? R.width - w - 10 : 10); if (Math.max(...room) <= w + 24 && R.width < 700) x = (R.width - w) / 2;
    const top = Math.max(0, -R.top) + 10, y = Math.max(top, Math.min(Math.min(R.height, innerHeight - R.top) - h - 10, (r.top + r.bottom) / 2 - R.top - h / 2)); large.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; play(el, [{ opacity: 0, scale: '.92' }, { opacity: 1, scale: '1' }], { duration: 180, fill: 'backwards' });
  };
  on(root, 'pointerover', e => { if (e.pointerType !== 'mouse' || hold) return; const c = cardAt(e); if (!c || c.contains(e.relatedTarget)) return; clearTimeout(timer); timer = setTimeout(() => look(c), large.hidden ? 420 : 60); });
  on(root, 'pointerout', e => { if (e.pointerType !== 'mouse') return; const c = cardAt(e); if (c && !c.contains(e.relatedTarget)) { clearTimeout(timer); timer = setTimeout(unlook, 60); } });
  on(root, 'pointerdown', e => { const c = cardAt(e); if (!c || e.button || hold) return; hold = { id: e.pointerId, e: c, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', drag: false, large: false }; moved = false; clearTimeout(timer); if (hold.touch) timer = setTimeout(() => { if (hold && !hold.drag) { hold.large = true; look(c); } }, 380); else unlook(); });
  on(window, 'pointermove', e => {
    if (!hold || hold.id !== e.pointerId) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.drag) { if (hold.large || Math.hypot(dx, dy) < 8) return; if (!drop.can(hold.e.i)) { if (hold.touch) { clearTimeout(timer); moved = true; } return; } clearTimeout(timer); hold.drag = moved = true; hold.e.classList.add('held'); try { hold.e.setPointerCapture(hold.id); } catch {} }
    const p = hold.e.pos; hold.e.style.zIndex = 30; hold.e.style.transform = `translate(${p.x + dx}px,${p.y + dy}px) scale(${(p.s * 1.05).toFixed(4)})`;
  }, { passive: true });
  const up = e => {
    if (!hold || hold.id !== e.pointerId) return; const h = hold, p = h.e.pos; hold = null; clearTimeout(timer); quiet = performance.now(); if (h.large) { large.hidden = true; return; } if (!h.drag) { if (e.type === 'pointerup' && !moved) { unlook(); tap(h.e.i); } return; }
    h.e.classList.remove('held'); const w = h.e.offsetWidth * p.s; if (e.type === 'pointercancel') at(h.e, p.x, p.y, p.s, p.z); else drop.at(h.e.i, p.x + e.clientX - h.x + w / 2, p.y + e.clientY - h.y + w * RATIO / 2);
  };
  on(window, 'pointerup', up); on(window, 'pointercancel', up); on(root, 'contextmenu', e => { if (cardAt(e)) e.preventDefault(); });
  // A tap counts when the finger leaves. The click after it, or after a drag or a long look, isn't meant; one from the keyboard or a screen reader is.
  on(root, 'click', e => { const c = cardAt(e); if (!c || performance.now() - quiet < 450 && e.detail) return; unlook(); tap(c.i); });
  on(root, 'keydown', e => {
    const c = cardAt(e); if (e.key === 'Escape' && !large.hidden) { e.preventDefault(); unlook(); return; } if (!c || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'l' || e.key === 'L') { e.preventDefault(); large.hidden ? look(c) : unlook(); return; }
    const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -grid(), ArrowDown: grid() }[e.key]; if (!k) return; e.preventDefault(); unlook(); els[(c.i + k + els.length) % els.length].focus({ preventScroll: true });
  });
  on(root, 'focusout', () => { if (!hold) unlook(); });
  return {
    at, get els() { return els; }, unlook, stop() { clearTimeout(timer); off.abort(); },
    deal(list) { els.forEach(e => e.remove()); els = list.map((c, i) => { const e = document.createElement('button'); e.type = 'button'; e.className = 't-card'; e.i = i; e.append(...make(c, i)); root.append(e); return e; }); },
    enter() { if (!calm.matches) els.forEach((e, i) => e.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: i * 26, easing: 'cubic-bezier(.16,.9,.24,1)', fill: 'backwards' })); },
  };
}
