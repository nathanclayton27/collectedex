// What "Step back" (step.js) needs from its second step on: pockets in the colors All pages has, until their picture is there, the small pictures of a binder, and the wall of all Pokémon.
import { kindOf, numberOf } from './allpagesplan.js';
import { getFile } from './get.js';
import { getJson } from './pages.js';
import { address } from './pictures.js';
import { BLOCK, blockOf, CARD, dotsOf, lookOf, TALL } from './walldata.js';
import { pics } from './wallpics.js';

// As in allpages.css: hue, strength, brightness.
const COLORS = { grass: [128, 46, 32], fire: [14, 62, 38], water: [208, 58, 35], lightning: [45, 66, 26], psychic: [286, 40, 40], fighting: [26, 46, 34], darkness: [236, 16, 32], metal: [205, 12, 40], dragon: [172, 40, 31], fairy: [328, 48, 42], colorless: [34, 14, 39], energy: [60, 8, 38], trainer: [218, 34, 40], gold: [41, 70, 26] };
const colors = new Map(), colorOf = c => { let s = colors.get(c.id); if (!s) { const [h, k, l] = COLORS[kindOf(c)]; let n = 0; for (const x of String(c.grp)) n = (n * 31 + x.charCodeAt(0)) % 997; colors.set(c.id, s = `hsl(${h + n % 25 - 12} ${k}% ${l}%)`); } return s; };
// As many KB of small pictures as the wall takes, and none for someone who saves data.
const finger = matchMedia('(pointer:coarse)').matches; let news = () => {}, due = 0; export const onNews = f => { news = f; };
const P = pics({ size: finger ? 64 : 90, lanes: finger ? 6 : 12, free: navigator.connection?.saveData ? 0 : finger ? 2500 : 9000, came() { due ||= setTimeout(() => { due = 0; news(); }, 60); } });
// The pictures of a binder, the ones near its open page first. Pockets smaller than a letter don't need any.
export const want = (cards, at, wide) => P.want(wide < 11 ? [] : [...new Map(cards.map((c, i) => [c.img, Math.abs(i - at)]).filter(x => x[0]).reverse())].sort((a, b) => a[1] - b[1]).map(([url]) => ({ url })));
// One pocket's card, w by h from x, y. ratio: pixels of the canvas for one of the page.
export function pocket(g, c, x, y, w, h, ratio) {
  const p = c.img && P.of(c.img, w * ratio, true); if (p) { g.drawImage(p.from, p.x, p.y, p.w, p.h, x, y, w, h); return; }
  g.fillStyle = colorOf(c); g.beginPath(); if (g.roundRect && w > 8) g.roundRect(x, y, w, h, w * .046); else g.rect(x, y, w, h); g.fill();
  if (w > 34) { g.fillStyle = '#ffffffe6'; g.font = `700 ${Math.min(w * .22, 22)}px Anybody,system-ui,sans-serif`; g.textBaseline = 'top'; g.fillText(numberOf(c.no), x + w * .09, y + w * .09, w * .82); }
}

// ── the wall ── The same small pictures as on /wall, all from one file. Until it's there, or without it, every card is drawn in five colors.
const [BW, BH] = BLOCK, ROW = 40; let coming = null; export let wall = null;
export const loadWall = () => coming ??= (async () => {
  const [{ of }, best] = await Promise.all([getJson('data/wall.json'), getJson('data/step-best.json').catch(() => ({ of: {} }))]), sheet = document.createElement('canvas'), g = sheet.getContext('2d'); sheet.width = ROW * BW; sheet.height = Math.ceil(of.length / ROW) * BH;
  const put = (i, d) => g.putImageData(new ImageData(d, BW, BH), i % ROW * BW, Math.floor(i / ROW) * BH); of.forEach((t, i) => put(i, blockOf(lookOf(t)))); wall = { of, best: best.of, sheet, since: performance.now() }; news();
  if (!navigator.connection?.saveData) getFile('data/wall-dots.bin', r => r.arrayBuffer()).then(b => { const dots = new Uint8Array(b); of.forEach((t, i) => { const d = dotsOf(dots, i); if (d) put(i, d); }); news(); }).catch(() => {});
  return wall;
})().catch(e => { coming = null; throw e; });
// The previews are 22 dots wide. Where a card is wider than that (a computer with a sharp screen), the cards get their pictures once someone rests here, from card no outward. px: how wide a place is on the screen; 0: nobody is here any more.
let real = null; const REAL = 27;
export function nearer(px, places, no) {
  const line = navigator.connection; if (!px || !wall) { real?.want([]); return; } if (finger || px * CARD < REAL || line?.saveData || /[23]g/.test(line?.effectiveType)) return;
  real ??= pics({ size: 90, lanes: 12, free: Infinity, came() { due ||= setTimeout(() => { due = 0; news(); }, 120); } }); const o = places[no];
  real.want(wall.of.map((t, i) => [address(t.first?.img), places[i] ? Math.hypot(places[i].x - o.x, places[i].y - o.y) : 1e9]).filter(x => x[0]).sort((a, b) => a[1] - b[1]).map(([url]) => ({ url })));
}
// The i-th card of it, w wide, with x, y in its middle. ratio as in pocket.
export const tile = (g, i, x, y, w, ratio) => { const a = w * CARD, b = a * TALL, p = real && a * ratio > REAL * .8 && real.of(address(wall.of[i].first?.img), a * ratio, true); if (p) { g.drawImage(p.from, p.x, p.y, p.w, p.h, x - a / 2, y - b / 2, a, b); return; } g.drawImage(wall.sheet, i % ROW * BW + 1, Math.floor(i / ROW) * BH + 1, BW - 2, BH - 2, x - a / 2, y - b / 2, a, b); };
export const label = t => `${t.name}, ${t.cards === 1 ? '1 card' : `${t.cards.toLocaleString('en-US')} cards`}`;
