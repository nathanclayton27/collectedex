// The site's own foil on a card in a game: a canvas over el, drawn like the cards in the display case (casefoil.js). The light wanders by itself, slowly, and follows a mouse over the card. Only what's in the window is drawn, and nothing while nobody has touched the page for a while. Until its foil is ready, or without WebGL, there's only what's in el.
import { calm, rest } from '../app/base.js';
import { isThere, paint, sharpen } from '../casefoil.js';

const all = new Set(), eye = new IntersectionObserver(l => { for (const e of l) for (const f of all) if (f.el === e.target) f.seen = e.isIntersecting; }, { rootMargin: '40px' }); let running = false, last = 0;
function step(now) {
  if (!all.size) { running = false; return; } requestAnimationFrame(step); if (now - last < 30 || document.hidden) return; last = now;
  for (const f of all) {
    if (!f.seen || !isThere(f.card)) continue; const w = f.el.clientWidth, h = f.el.clientHeight; if (!w || rest.on && f.done && !f.at) continue;
    const t = calm.matches ? 0 : now / 1000 + f.off, [x, y] = f.at ?? [.5 + .42 * Math.sin(t * .55), .38 + .3 * Math.sin(t * .37 + 1)]; f.x += (x - f.x) * (calm.matches ? 1 : .16); f.y += (y - f.y) * (calm.matches ? 1 : .16); f.done = paint(f.cv, f.card, w, h, f.x * w, f.y * h, Math.min(devicePixelRatio || 1, 2)); if (f.done) f.cv.style.visibility = ''; if (w > 240) sharpen(f.card);
  }
}
let n = 0;
export function foil(el, card) {
  const cv = document.createElement('canvas'), f = { el, card, cv, at: null, x: .5, y: .4, off: n++ * 1.7, seen: true, done: false }; cv.className = 'g-foil'; cv.style.visibility = 'hidden'; cv.setAttribute('aria-hidden', 'true'); el.append(cv); all.add(f); eye.observe(el);
  const move = e => { if (e.pointerType !== 'mouse') return; const r = el.getBoundingClientRect(); f.at = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, out = () => { f.at = null; }; el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out);
  if (!running) { running = true; requestAnimationFrame(step); }
  return { get on() { return !!f.done; }, stop() { all.delete(f); eye.unobserve(el); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); cv.remove(); }, light(x, y) { f.at = x == null ? null : [x, y]; } };
}
