// The pictures of the wall. A thousand at once would be a lot to ask of the sites they come from, and of a phone. So every card is drawn in five colors first (walldata.js), and its small picture is only fetched
// when it's worth it: a few at a time, for the cards someone looks at closely, and for some of their own on the whole wall. The browser keeps them, so the next visit starts with more.
// What has come is kept here on sheets of 64 cards: at the size it's seen most, at half of it, and in gray once that's needed.
import { find } from './app/base.js';
import { heft } from './late.js';
import { DIM, TALL } from './walldata.js';

const SIDE = 8, GAP = 1, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// size: how wide a card is on the sheets. lanes: how many are fetched at a time. free: how many KB the whole wall may take before anybody looks closer. came(url): one has arrived.
export function pics({ size, lanes, free, came }) {
  const at = new Map(), large = new Map(), asked = new Set(), none = new Set(), sheets = [], w = size, h = Math.round(size * TALL), W = w + GAP * 2, H = h + GAP * 2; let list = [], busy = 0, spent = 0, full = 0;
  const pen = c => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
  function box(g, x, y, w, h) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, w * .046); else g.rect(x, y, w, h); }
  function hang(url, img) {
    if (at.has(url)) return; const n = full++, sheet = sheets[n >> 6] ??= { all: canvas(W * SIDE, H * SIDE), half: canvas(W * SIDE / 2, H * SIDE / 2), gray: null, dull: new Set() }, x = n % SIDE * W + GAP, y = (n >> 3) % SIDE * H + GAP;
    const g = sheet.pen ??= pen(sheet.all), s = sheet.small ??= pen(sheet.half); g.save(); box(g, x, y, w, h); g.clip(); g.drawImage(img, x, y, w, h); g.restore(); s.drawImage(img, x / 2, y / 2, w / 2, h / 2); at.set(url, { sheet, n, x, y });
  }
  // In gray: the color taken out, and darker.
  function dull(g, from, x, y, w, h) { g.save(); box(g, x, y, w, h); g.clip(); g.drawImage(from, x, y, w, h, x, y, w, h); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'multiply'; const v = Math.round(DIM * 255); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); g.restore(); }
  // Decoded once and kept as a canvas: drawn from the picture itself, some browsers decode it again for every frame.
  function sharp(url, img) { const k = Math.min(1, 260 / img.naturalWidth || 1), c = canvas(Math.round(img.naturalWidth * k) || 1, Math.round(img.naturalHeight * k) || 1), g = pen(c); box(g, 0, 0, c.width, c.height); g.clip(); g.drawImage(img, 0, 0, c.width, c.height); large.delete(url); large.set(url, { lit: c, gray: null }); if (large.size > 64) large.delete(large.keys().next().value); }
  function pump() {
    while (busy < lanes && list.length) {
      const { url, close, big, seen } = list.shift(); if (asked.has(url) || none.has(url) || (big ? large.has(url) : at.has(url))) continue; if (!close && spent >= free) continue;
      busy++; asked.add(url); const t0 = performance.now(), known = at.has(url);
      find(url).then(img => { if (!known && !(seen && performance.now() - t0 < 80)) spent += heft(url); /* at once: the browser still had it */ if (!img) none.add(url); else { hang(url, img); if (big) sharp(url, img); came(url, img); } }).catch(() => none.add(url)).finally(() => { busy--; asked.delete(url); pump(); });
    }
  }
  return {
    // What's wanted now, the most important first; what was wanted before and hasn't been asked for is forgotten. close: someone looks at it. seen: it was here on an earlier visit. big: larger than on the sheets.
    want(l) { list = l; pump(); },
    // Where a picture is, for a card this many pixels wide. null: not here.
    of(url, px, lit) {
      const p = at.get(url); if (!p) return null; const s = p.sheet;
      if (px > w * 1.15) { const l = large.get(url), c = l?.lit; if (c && !lit && !l.gray) { l.gray = canvas(c.width, c.height); dull(pen(l.gray), c, 0, 0, c.width, c.height); } if (c) return { from: lit ? c : l.gray, x: 0, y: 0, w: c.width, h: c.height }; }
      if (!lit) { if (!s.dull.has(p.n)) { s.gray ??= canvas(s.all.width, s.all.height); dull(s.ink ??= pen(s.gray), s.all, p.x, p.y, w, h); s.dull.add(p.n); } return { from: s.gray, x: p.x, y: p.y, w, h }; }
      return px <= w * .55 ? { from: s.half, x: p.x / 2, y: p.y / 2, w: w / 2, h: h / 2 } : { from: s.all, x: p.x, y: p.y, w, h };
    },
    has: (url, big) => none.has(url) || (big ? large.has(url) : at.has(url)), get spent() { return spent; }, free,
  };
}
// The five colors of a picture, for a card that isn't in the list the site has (build: colors.mjs did the same with the first card of each).
let small;
export function readLook(img) {
  try {
    small ??= canvas(63, 88).getContext('2d', { willReadFrequently: true }); small.imageSmoothingQuality = 'high'; small.drawImage(img, 0, 0, 63, 88);
    return [[[0, 20, 2, 50], [61, 20, 2, 50]], [[5, 4, 53, 5]], [[7, 11, 49, 14]], [[7, 26, 49, 15]], [[6, 48, 51, 32]]].map(boxes => { let R = 0, G = 0, B = 0, W = 0; for (const b of boxes) { const d = small.getImageData(...b).data; for (let k = 0; k < d.length; k += 4) { const q = 1 + (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2])) / 64; R += d[k] * q; G += d[k + 1] * q; B += d[k + 2] * q; W += q; } } return [R, G, B].map(v => Math.min(15, Math.round(v / W / 17)).toString(16)).join(''); }).join('');
  } catch { return null; }
}
