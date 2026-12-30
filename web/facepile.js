// The cards of a flipbook on top of each other. Each one lies in an element of its own and is drawn into it once, corners and shadow too; after that the graphics chip only moves it. There are never more than MOST of them, so a hundred cards take as much memory as thirty.
// Cards are counted on without end while it plays: after the last one the first lies on top of it. So j here is a place in the pile, and whoever uses this knows which card that is.
import { between, grown, HIGH, pinned, upright } from './faceplan.js';

const MOST = 15, DEEP = 7, PAD = .06, WIDEST = 734, DIM = .8, NIGHT = '#06080d'; // DEEP: so many below the uppermost can be seen; PAD: room for the shadow, in card widths; DIM: how much of its light a card keeps for each one on top of it
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function round(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } }

// A soft shadow around a card, drawn once and used for all of them.
let shadow; const S = 300, P = Math.round(S * PAD);
function shade() {
  if (shadow) return shadow; shadow = document.createElement('canvas'); shadow.width = S + 2 * P; shadow.height = Math.round(S * HIGH) + 2 * P; const g = shadow.getContext('2d');
  g.shadowColor = '#000'; g.shadowBlur = P * .8; g.shadowOffsetY = P * .14; g.globalAlpha = .8; g.fillStyle = '#000'; round(g, P, P, S, S * HIGH, S * .046); g.fill(); return shadow;
}
// A card, w wide, with its corners and its shadow, at (x, y) of whatever g draws on.
export function drawCard(g, image, x, y, w) {
  const h = w * HIGH, p = w * PAD; g.drawImage(shade(), x - p, y - p, w + 2 * p, h + 2 * p); g.save(); round(g, x, y, w, h, w * .046); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#1a1e29'; g.fillRect(x, y, w, h); g.drawImage(image, x, y, w, h); g.restore();
}
const widthOf = i => i.naturalWidth || i.width;

export function pile(box) {
  const free = [], on = new Map(); let place = null, ratio = 1, open = 0; // on: j → what lies there
  const fresh = () => { const el = document.createElement('div'), cv = document.createElement('canvas'), dim = document.createElement('i'); el.className = 'f-card'; el.append(cv, dim); box.append(el); return { el, cv, dim, was: '' }; };
  const drop = j => { const l = on.get(j); on.delete(j); hide(l); free.push(l); }, hide = l => { if (l.shown !== false) { l.shown = false; l.el.style.visibility = 'hidden'; } };
  // As sharp as it's going to be shown, and no sharper than the picture is.
  const sharp = (e, i) => Math.round(clamp(Math.max(pinned(e, 0, 0, place.apart).w, place.w) * ratio, 200, Math.min(WIDEST, widthOf(i))));
  function paint(l, image) {
    const w = sharp(l.e, image), p = Math.round(w * PAD), W = w + 2 * p, H = Math.round(w * HIGH) + 2 * p; l.cv.width = W; l.cv.height = H; drawCard(l.cv.getContext('2d'), image, p, p, w);
    l.px = w; l.w = w / ratio; l.p = p / ratio; for (const [k, v] of [['width', W / ratio], ['height', H / ratio]]) l.el.style[k] = `${v}px`; l.dim.style.inset = `${l.p - .8}px`; l.dim.style.borderRadius = `${l.w * .046 + .8}px`; /* a hair larger, or the card's edge stays bright */ l.was = '';
  }
  function put(l, p, a, dim, z) {
    const s = p.w / l.w, c = Math.cos(p.turn) * s, n = Math.sin(p.turn) * s, x = p.x - (c - n) * l.p, y = p.y - (n + c) * l.p, now = `matrix(${c.toFixed(5)},${n.toFixed(5)},${(-n).toFixed(5)},${c.toFixed(5)},${x.toFixed(2)},${y.toFixed(2)})`;
    if (l.was !== now) l.el.style.transform = l.was = now; const o = a.toFixed(3), d = dim.toFixed(3); if (l.o !== o) l.el.style.opacity = l.o = o; if (l.d !== d) { l.d = d; l.dim.style.opacity = d; l.dim.style.visibility = dim < .002 ? 'hidden' : ''; } if (l.z !== z) l.el.style.zIndex = l.z = z; if (l.shown !== true) { l.shown = true; l.el.style.visibility = ''; }
  }
  return {
    // Where the eyes go: { cx, cy, apart }, and the whole card: { x, y, w }.
    lay(p, dpr) { place = p; ratio = dpr; },
    has: (j, large = false) => on.has(j) && (!large || on.get(j).large), size: () => on.size,
    // Card e with this picture comes to place j, or gets its better picture there. The one farthest from where we are makes room.
    put(j, e, image, large, near = j) {
      let l = on.get(j); if (!l) { if (on.size >= MOST) drop([...on.keys()].reduce((a, b) => Math.abs(b - near) > Math.abs(a - near) ? b : a)); l = free.pop() ?? fresh(); Object.assign(l, { a: 0, o: '', d: '', open: 0, e }); on.set(j, l); hide(l); }
      l.e = e; l.large = large; paint(l, image);
    },
    clear() { for (const j of [...on.keys()]) drop(j); }, drop: j => { if (on.has(j)) drop(j); },
    // All places n less: the pile stays as it lies.
    shift(n) { const l = [...on]; on.clear(); for (const [j, x] of l) on.set(j - n, x); },
    // The window has another size: only what isn't sharp enough any more, or needlessly large, is drawn again.
    again(image) { for (const [j, l] of on) { const i = image(j); l.was = ''; if (i && sharp(l.e, i) !== l.px) paint(l, i); } },
    // k: the uppermost card, next: how far the one after it has come (0 to 1), whole: the uppermost lies there whole. dt: seconds since the last picture; 0: everything at once.
    // → { top: the place one sees, or null when nothing's there, moving: whether it still changes }
    show({ k, next, whole, dt }) {
      const js = [...on.keys()].sort((a, b) => a - b); if (!js.length) return { top: null, moving: false };
      // One that isn't there yet: the nearest one below it, or else above it, until it is.
      const at = on.has(k) ? k : js.findLast(j => j < k) ?? js.find(j => j > k); if (at !== k) next = 0; if (dt === 0) next = next > .5 ? 1 : 0;
      const way = dt ? dt * 9 : 1, soft = dt ? 1 - Math.exp(-dt * 10) : 1; let moving = false; const top = next > .5 && on.has(at + 1) ? at + 1 : at, to = whole ? 1 : 0; if (open !== to) { open += (to - open) * soft; if (Math.abs(to - open) < .003) open = to; moving = true; }
      let above = 0, seen = 0;
      for (const j of js.reverse()) {
        const l = on.get(j), aim = j <= at ? 1 : j === at + 1 ? next : 0; if (l.a !== aim) { l.a = j <= at ? Math.min(1, l.a + way) : Math.max(aim, j === at + 1 && l.a <= aim ? 0 : l.a - way); if (l.a !== aim) moving = true; }
        const goal = whole && j === top ? 1 : 0; if (l.open !== goal) { l.open += (goal - l.open) * soft; if (Math.abs(goal - l.open) < .003) l.open = goal; else moving = true; }
        if (l.a < .004 || seen > DEEP) { hide(l); if (l.a < .004) l.open = goal; continue; }
        const lies = pinned(l.e, place.cx, place.cy, place.apart), p = l.open ? between(l.e, lies, upright(l.e, place.x, place.y, place.w), l.open) : lies;
        put(l, l.a < 1 && j > at && dt ? grown(l.e, p, 1 + .05 * (1 - l.a)) : p, l.a, 1 - DIM ** above * (1 - .74 * open * (1 - l.open)), j + 1000); above += l.a; if (j <= at) seen += l.a >= 1 ? 1 : 0;
      }
      return { top, moving };
    },
    get open() { return open; }, night: NIGHT, cards: () => [...on.keys()],
  };
}
