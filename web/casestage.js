// The stage of the display case: one card in the light, the others in the dark beside it. Swipe, arrows, dots or keys go on to the next, and its foil follows the mouse, the finger or the tilted phone.
import { $, calm, clamp, mix, ownSwipe, play, rest, signs } from './app/base.js';
import { lean, listen } from './app/lean.js';
import { pacer } from './app/pace.js';
import { hold, isThere, mirror, paint, sharpen } from './casefoil.js';

export const spoken = c => [c.name, c.set, c.year].filter(Boolean).join(', ');
// A light over el, as parts of its width and height. It drifts by itself until somebody moves it, and again some time after they've left.
function light(el) {
  const REST = [.5, .3], DRIFT = [.16, .12], l = { x: REST[0], y: REST[1] }; let tx = l.x, ty = l.y, free = 0;
  const to = e => { const r = el.getBoundingClientRect(); tx = clamp((e.clientX - r.left) / r.width); ty = clamp((e.clientY - r.top) / r.height); free = performance.now() + 2600; };
  el.addEventListener('pointermove', to, { passive: true }); el.addEventListener('pointerdown', to, { passive: true });
  l.step = (now, dt, still) => {
    if (lean.live()) { tx = lean.x; ty = lean.y; free = now + 1200; } else if (!calm.matches && !still && now > free) { const t = now / 1000; tx = REST[0] + Math.sin(t * .55) * DRIFT[0]; ty = REST[1] + Math.cos(t * .41) * DRIFT[1]; }
    const k = calm.matches ? 1 : 1 - Math.exp(-dt * (now > free ? 2.2 : 11)); l.x = mix(l.x, tx, k); l.y = mix(l.y, ty, k);
  };
  return l;
}
// The name fills the width: narrower letters first, then smaller ones.
function fit(el) {
  const s = el.firstElementChild, w = el.clientWidth; if (!s || !w) return; const fits = x => { s.style.fontStretch = `${x}%`; return s.offsetWidth <= w; }; s.style.fontSize = ''; let a = 60, b = 150;
  if (!fits(b)) { while (b - a > 4) { const m = (a + b) / 2; if (fits(m)) a = m; else b = m; } if (!fits(a)) s.style.fontSize = `${Math.max(.3, w / s.offsetWidth * .99)}em`; }
}

// arrived(i): another card is in the middle now, for whoever shows the small ones beside it.
export function stage(el, arrived = () => {}) {
  const ring = $('.ring', el), l = light(el), title = $('.who', el), sub = $('.where', el), back = $('.wash', el), dots = $('.dots', el), told = $('.told', el), arrows = [$('.go.back', el), $('.go.on', el)], pace = pacer(Math.min(devicePixelRatio || 1, 2));
  let list = [], pos = 0, to = 0, v = 0, w = 0, h = 0, cw = 0, ch = 0, top = 0, ratio = 0, shown = '', drag = null, seen = false, going = 0, last = 0;
  const words = () => { fit(title); const one = parseFloat(getComputedStyle(sub).lineHeight) || 24; el.style.setProperty('--up', `${Math.max(0, Math.round(sub.offsetHeight - one))}px`); }; // a set's name on two lines grows up, so the name of the card makes room
  const at = () => clamp(Math.round(to), 0, Math.max(0, list.length - 1)), go = i => { to = clamp(i, 0, list.length - 1); wake(); };
  function wake() { if (!going && seen && !document.hidden && list.length) { last = performance.now(); going = requestAnimationFrame(step); } }
  function measure() {
    w = ring.clientWidth; h = el.clientHeight; const s = getComputedStyle(el), head = parseFloat(s.getPropertyValue('--head')) || 0, foot = parseFloat(s.getPropertyValue('--foot')) || 0; // what the name of the case takes at the top, and the words at the bottom
    ch = Math.max(80, Math.min((h - head) * .62, w * 1.1, h - head - foot + 24)); cw = ch / 1.397; top = head + Math.max(0, (h - head - foot - ch) * .45); el.style.setProperty('--w', `${cw.toFixed(1)}px`); el.style.setProperty('--h', `${ch.toFixed(1)}px`); el.style.setProperty('--top', `${top.toFixed(0)}px`); if (shown) words();
  }
  // The cards, in their order. first: which one is in the middle, unless the one that was there is still one of them.
  function set(cards, first) {
    const mid = at(), was = list[mid]?.c.id, old = new Map(list.map(s => [s.c.id, s])), before = list.length; list = cards.map(c => { const s = old.get(c.id); if (s) { old.delete(c.id); s.c = c; return s; } const d = document.createElement('div'); d.className = 'one'; d.innerHTML = '<canvas></canvas><canvas class="under"></canvas>'; hold(c); return { el: d, cv: d.children[0], un: d.children[1], c, q: null }; });
    for (const s of old.values()) s.el.remove(); for (const s of list) if (!s.el.parentNode) ring.append(s.el);
    const i = first ?? cards.findIndex(c => c.id === was); to = Math.max(0, Math.min(i >= 0 ? i : mid, list.length - 1)); const by = before && first === undefined && i >= 0 ? to - mid : 0; if (!before) pos = to; pos += by; // the one in the middle stays there, and the others go to their new places
    list.forEach((s, n) => { s.q = s.q === null || calm.matches ? n : s.q + by; }); shown = ''; drag = null;
    dots.innerHTML = list.map((s, i) => `<button type="button" aria-label="Card ${i + 1}: ${spoken(s.c).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}"></button>`).join(''); el.classList.toggle('none', !list.length); if (!list.length) { title.innerHTML = sub.textContent = ''; back.style.backgroundImage = ''; } measure(); wake();
  }
  function tell(s) {
    const first = !shown; shown = s.c.id; const i = list.indexOf(s); title.innerHTML = `<span>${signs(s.c.name)}</span>`; sub.textContent = [s.c.set, s.c.year].filter(Boolean).join(', '); words(); play(title, [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 420 }); play(sub, [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 80 });
    [...dots.children].forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); arrows[0].setAttribute('aria-disabled', String(!i)); arrows[1].setAttribute('aria-disabled', String(i === list.length - 1)); if (!first) told.textContent = `${spoken(s.c)}. Card ${i + 1} of ${list.length}.`; arrived(i); lit = '';
  }
  let lit = ''; // whose colors are on the wall behind it
  function step(now) {
    going = 0; const took = (now - last) / 1000, dt = Math.min(.14, took); last = now; if (!seen || document.hidden || !list.length) return; if (ring.clientWidth !== w || el.clientHeight !== h) measure();
    const slow = pace.weak || pace.hopeless; l.step(now, dt, slow); const was = pos; if (calm.matches) pos = to; else { const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) { v += ((to - pos) * 150 - v * 21) * dt / n; pos += v * dt / n; } if (Math.abs(to - pos) < .0004 && Math.abs(v) < .004) { pos = to; v = 0; } }
    let moving = pos !== was; list.forEach((s, i) => { if (s.q === i) return; moving = true; s.q = calm.matches || Math.abs(i - s.q) < .002 ? i : mix(s.q, i, 1 - Math.exp(-dt * 11)); });
    const lx = l.x - .5, ly = l.y - .4; ratio = pace.ratio(true); let drew = false;
    list.forEach(s => {
      const d = s.q - pos, a = Math.abs(d); if (s.el.hidden !== a > 3.2) s.el.hidden = a > 3.2; if (a > 3.2) return; const near = Math.max(0, 1 - a), turn = clamp(-d, -1, 1) * 52, x = Math.sign(d) * (Math.min(1, a) * cw * .74 + Math.max(0, a - 1) * cw * .36), dark = clamp(a * .42, 0, .78);
      s.el.style.zIndex = 20 - Math.round(a * 4); s.el.style.transform = `translate(-50%,0) translate3d(${x.toFixed(1)}px,0,${(-a * 130).toFixed(1)}px) rotateY(${(turn + near * lx * 30).toFixed(2)}deg) rotateX(${(near * ly * -16).toFixed(2)}deg)`; s.el.style.setProperty('--dark', dark.toFixed(3));
      // At most three get new foil with every picture: the one in the middle and its neighbors. The ones further back stay as they are, in the dark. On a slow device the neighbors do too, unless the cards move.
      if (!isThere(s.c) || s.cv.key && (a >= 1.5 || slow && a > .5 && !moving)) return; const k = s.cv.key; paint(s.cv, s.c, cw, ch, cw / 2 + (lx - d * .55) * cw * 1.3, ch * (.38 + ly * 1.1), a < .8 ? ratio : ratio * .6); if (s.cv.key !== k || !s.cv.key) { drew = true; s.el.classList.add('there'); } if (a < 1.4) mirror(s.un, s.cv);
    });
    if (drew) pace.saw(took, true); const s = list[clamp(Math.round(pos), 0, list.length - 1)]; if (s.c.id !== shown) tell(s);
    if (lit !== s.c.id && hold(s.c).image) { lit = s.c.id; const src = hold(s.c).image.src; if (src) { back.style.backgroundImage = `url("${src}")`; play(back, [{ opacity: .15 }, { opacity: 1 }], { duration: 700 }); } }
    if (!moving && Math.abs(to - pos) < .01) { sharpen(s.c); if (isThere(s.c)) for (const n of [list[at() + 1], list[at() - 1]]) if (n && hold(s.c).image) sharpen(n.c); }
    if (!(rest.on && !moving)) going = requestAnimationFrame(step); // nobody has touched it for a while: it stands still
  }

  // ── hands ──
  arrows[0].addEventListener('click', () => go(at() - 1)); arrows[1].addEventListener('click', () => go(at() + 1)); dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target.closest('button')); if (i >= 0) go(i); });
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, dialog, [data-keys]') || document.querySelector('dialog[open]') || !list.length) return; const i = { ArrowLeft: at() - 1, ArrowRight: at() + 1, Home: 0, End: list.length - 1 }[e.key]; if (i === undefined) return; e.preventDefault(); go(i); });
  ownSwipe(ring); ring.addEventListener('pointerdown', e => { if (e.button || drag || !list.length) return; drag = { x: e.clientX, from: pos, id: e.pointerId, far: 0 }; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.abs(d)); if (drag.far < 8) return; el.classList.add('held'); to = clamp(drag.from - d / (w * .3), -.35, list.length - .65); wake(); }, { passive: true });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return; const { x, from, far } = drag, start = Math.round(from), d = e.clientX - x; drag = null; el.classList.remove('held');
    if (far >= 8) { go(e.type === 'pointerup' && Math.round(to) === start && Math.abs(d) > 40 ? start - Math.sign(d) : Math.round(to)); return; } if (e.type !== 'pointerup') return;
    const r = ring.getBoundingClientRect(), side = (e.clientX - r.left - w / 2) / cw; if (Math.abs(side) > .5) go(at() + Math.sign(side) * Math.max(1, Math.round((Math.abs(side) - .74) / .36 + 1))); // a tap on a card beside it
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  // Two fingers sideways on a trackpad. One push, one card.
  let push = 0, pushed = 0; el.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey || !list.length) return; e.preventDefault(); const now = performance.now(); if (now - pushed < 420) { pushed = Math.max(pushed, now - 260); return; } push += e.deltaX; if (Math.abs(push) > 30) { go(at() + Math.sign(push)); push = 0; pushed = now; } }, { passive: false });
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; listen(seen); wake(); }, { rootMargin: '40px' }).observe(el); document.addEventListener('visibilitychange', wake); rest.with(on => { if (!on) wake(); }); addEventListener('resize', wake); document.fonts?.ready.then(() => { if (shown) words(); });
  return { set, go, at, card: () => list[at()]?.c ?? null, again() { measure(); wake(); } };
}
