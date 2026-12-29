// A binder with one page to see at a time, and pages that turn (swap.js). It only knows how many pages there are and what's on each: html(i).
import { $, $$, calm, clamp, ownSwipe } from './app/base.js';

export const Book = class {
  // turned(book): the page has changed, or how many there are. drawn(element): new pockets are in it. ahead(i): page i may be next, so its pictures can come already.
  constructor(el, { n = 1, html, turned = () => {}, drawn = () => {}, ahead = () => {} }) { Object.assign(this, { el, n, html, turned, drawn, ahead, at: 0, want: null, busy: null, cut: 0 }); el.classList.add('bk'); el.innerHTML = '<div class="pg"></div>'; this.pg = $('.pg', el); this.draw(); }
  inside(i) { return i < 0 || i >= this.n ? '' : this.html(i); }
  // What's on the pages is another now: also in the middle of a turn.
  draw() { this.cut++; if (this.busy) { for (const x of $$('.leaf', this.el)) x.remove(); this.el.classList.remove('moving'); this.want = null; } this.at = clamp(this.at, 0, this.n - 1); this.pg.innerHTML = this.inside(this.at); this.drawn(this.pg); this.after(); }
  after() { this.turned(this); this.ahead(this.at + 1); this.ahead(this.at - 1); }
  get canBack() { return (this.want ?? this.at) > 0; } get canOn() { return (this.want ?? this.at) < this.n - 1; }
  // Several taps in a row are one way to go: what's missing at the end of a turn rushes by in the next one.
  step(by) { return this.go(clamp((this.want ?? this.at) + by, 0, this.n - 1)); }
  go(i, { ms = 560 } = {}) { this.want = clamp(i, 0, this.n - 1); this.turned(this); return this.busy ??= this.run(ms).finally(() => { this.busy = this.want = null; this.after(); }); }
  async run(ms) {
    const cut = this.cut; while (this.want !== null && this.want !== this.at) {
      const to = this.want, far = to - this.at, dir = Math.sign(far), k = Math.min(Math.abs(far), 5), stops = Array.from({ length: k }, (_, i) => i === k - 1 ? to : this.at + dir * Math.max(i + 1, Math.round((i + 1) * Math.abs(far) / k)));
      if (calm.matches) { this.at = to; this.pg.innerHTML = this.inside(to); this.drawn(this.pg); continue; }
      this.el.classList.add('moving'); let from = this.at; const leaves = stops.map((p, i) => { const x = this.leaf(from, p, dir, i, k > 1 ? ms * .82 : ms, i * 70); from = p; return x; }); await Promise.all(leaves.map(l => l.done)); if (cut !== this.cut) return;
      // The page that came down stays as it is, with its pictures: drawn again, it would blink.
      if (dir < 0) { this.pg.replaceChildren(...leaves.at(-1).face.childNodes); this.drawn(this.pg); } for (const l of leaves) l.el.remove(); this.el.classList.remove('moving'); this.at = to;
    }
  }
  // Forward: the old page lifts off the new one. Back: the new one comes down on the old.
  leaf(from, to, dir, k, ms, delay) {
    const el = document.createElement('div'); el.className = 'leaf'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="pg"></div><u></u>'; const face = el.firstChild;
    if (dir > 0 && !k) face.append(...this.pg.childNodes); else face.innerHTML = this.inside(dir > 0 ? from : to); this.drawn(face); for (const b of face.querySelectorAll('button')) b.tabIndex = -1;
    const cut = this.cut, show = () => { if (dir > 0 && cut === this.cut) { this.pg.innerHTML = this.inside(to); this.drawn(this.pg); } }; if (k) setTimeout(show, delay); else show();
    el.style.zIndex = dir > 0 ? 20 - k : 5 + k; this.el.append(el); const t = { duration: ms, delay, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }, frames = [{ transform: 'rotateY(0deg)', opacity: 1 }, { opacity: 1, offset: .72 }, { transform: 'rotateY(-128deg)', opacity: 0 }];
    if (dir < 0) { frames.reverse(); frames[1].offset = .28; } el.lastChild.animate([{ opacity: dir > 0 ? 0 : .5 }, { opacity: .5, offset: .5 }, { opacity: dir > 0 ? .5 : 0 }], t); return { el, face, done: el.animate(frames, t).finished.then(() => { if (dir < 0) for (const b of face.querySelectorAll('button')) b.removeAttribute('tabindex'); if (dir > 0) el.style.visibility = 'hidden'; }) };
  }
};

// A finger or a mouse that goes sideways over the book turns a page. The tap that ends it is none.
export function swipes(el, turn) {
  ownSwipe(el); let from = null, last = 0; el.addEventListener('pointerdown', e => { last = 0; from = e.button ? null : [e.clientX, e.clientY, e.pointerId]; });
  el.addEventListener('pointermove', e => { if (!from || e.pointerId !== from[2]) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.4) { from = null; last = performance.now(); turn(dx < 0 ? 1 : -1); } });
  for (const on of ['pointerup', 'pointercancel']) addEventListener(on, () => { from = null; if (last) last = performance.now(); });
  el.addEventListener('click', e => { if (last && performance.now() - last < 400) { last = 0; e.stopPropagation(); e.preventDefault(); } }, true); el.addEventListener('dragstart', e => e.preventDefault());
}
