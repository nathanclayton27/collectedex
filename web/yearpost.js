// The picture at the end of "Your year in cards" (year.js): 1080 pixels wide, drawn in the browser out of the cards' own pictures. The hosts allow a page to read them (crossorigin); one that doesn't come is replaced by the next card.
import { limit, picture } from './app/base.js';
import { heft } from './late.js';
import { TALL } from './walldata.js';
import { tint } from './yearplan.js';
import { spread } from './yearwhen.js';

export const SIZES = { story: [1080, 1920], post: [1080, 1350] };
const FACE = "Anybody,'Arial Black',sans-serif", TEXT = "'Hanken Grotesk',Arial,sans-serif", FOIL = [[0, '#ffb3cf'], [.24, '#ffdfb0'], [.46, '#fff'], [.78, '#8fe8ff'], [1, '#b9a8ff']], SIGN = ['#7ff0c8', '#ffd98a', '#ff9d6b', '#8fd8ff', '#5b5f6b', '#ffb36b', '#c9b2ff', '#ff9ed0', '#ff8f8f'];
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), fine = c => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
const rounded = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
// Where a font is measured and made as large as the room allows.
const inRoom = (g, text, font, size, room) => { g.font = font(size); const w = g.measureText(text).width; if (w > room) g.font = font(size * room / w); };

// Up to five pictures, the first ones of the list that come.
async function pictures(list) {
  const small = navigator.connection?.saveData, one = async c => { const big = !small && c.big && heft(c.big) <= 400 ? await Promise.race([picture(c.big), limit(7000)]) : null; return big ?? await Promise.race([picture(c.img), limit(5000)]) ?? null; }, out = [];
  for (let i = 0; i < list.length && out.length < 5;) { const n = 5 - out.length, got = await Promise.all(list.slice(i, i + n).map(one)); i += n; out.push(...got.filter(Boolean)); if (i > 14) break; }
  return out;
}
// A card nobody has a picture of: its name, on the color of its kind.
function named(c) {
  const e = canvas(400, Math.round(400 * TALL)), g = fine(e), [h, s] = tint(c), v = g.createLinearGradient(0, 0, 160, e.height); v.addColorStop(0, `hsl(${h} ${s}% 38%)`); v.addColorStop(1, `hsl(${h} ${s}% 20%)`); g.fillStyle = v; g.fillRect(0, 0, 400, e.height); g.strokeStyle = '#fff6'; g.lineWidth = 6; rounded(g, 3, 3, 394, e.height - 6, 17); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#fff'; let y = 200; for (const [t, size, weight] of [[c.name, 44, 600], [c.set, 32, 500]]) { g.font = `${weight} ${size}px ${TEXT}`; let line = ''; for (const w of [...t.split(' '), null]) { if (w !== null && g.measureText(`${line} ${w}`).width < 340) { line = `${line} ${w}`.trim(); continue; } if (line) { g.fillText(line, 200, y, 350); y += size * 1.25; } line = w ?? ''; } y += 14; } return e;
}
// The first card's art, out of focus: made tiny and then larger again in steps, which every browser can do.
function backdrop(g, W, H, img) {
  const u = g.createLinearGradient(0, 0, W * .6, H); for (const [p, c] of [[0, '#3b1b5c'], [.5, '#1b3a63'], [1, '#0d3b42']]) u.addColorStop(p, c); g.fillStyle = u; g.fillRect(0, 0, W, H);
  if (img) { let c = canvas(7, 12); const s = canvas(56, 96); fine(s).drawImage(img, img.width * .08, img.height * .1, img.width * .84, img.height * .5, 0, 0, 56, 96); fine(c).drawImage(s, 0, 0, 7, 12); while (c.width < W / 2) { const n = canvas(c.width * 2, c.height * 2), p = fine(n); p.drawImage(c, 0, 0, n.width, n.height); c = n; } g.drawImage(c, c.width * .06, c.height * .06, c.width * .88, c.height * .88, 0, 0, W, H); g.globalCompositeOperation = 'saturation'; g.globalAlpha = .35; g.fillStyle = '#f04'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const v = g.createLinearGradient(0, 0, 0, H); for (const [p, c] of [[0, '#0a0c128c'], [.5, '#0a0c1259'], [1, '#0a0c12eb']]) v.addColorStop(p, c); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
// tale: what story() gave (yearplan.js). → a JPEG, with its size in w and h
export async function poster({ year, facts, five, all }, kind) {
  const [W, H] = SIZES[kind], tall = kind === 'story', c = canvas(W, H), g = fine(c), here = document.querySelector('link[rel=canonical]')?.href, site = new URL(here || location.href).hostname; // where it comes from, as people type it
  const [got] = await Promise.all([pictures(five), Promise.race([limit(4000), Promise.all([`800 expanded 300px ${FACE}`, `750 expanded 60px ${FACE}`, `500 40px ${TEXT}`, `600 40px ${TEXT}`].map(f => document.fonts.load(f, '2026 aé'))).catch(() => {})])]);
  const pics = got.length ? got : spread(all, 5).map(named); backdrop(g, W, H, got[0]); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  // The year as wide as the picture, in foil.
  const digits = `${year}`, big = s => `800 expanded ${s}px ${FACE}`; g.font = big(100); const m0 = g.measureText(digits), size = 920 / ((m0.actualBoundingBoxRight + m0.actualBoundingBoxLeft) / 100); g.font = big(size); const m = g.measureText(digits), y0 = (tall ? 150 : 72) + m.actualBoundingBoxAscent, foil = g.createLinearGradient(80, 0, W - 80, 0); for (const [p, k] of FOIL) foil.addColorStop(p, k); g.fillStyle = foil; g.fillText(digits, 80 + m.actualBoundingBoxLeft, y0);
  g.fillStyle = '#fff'; g.font = `750 expanded 62px ${FACE}`; g.fillText('in my cards', 80, y0 + 96);
  // The cards, fanned out: the first one in front in the middle.
  const n = pics.length, cw = tall ? 448 : 330, ch = cw * TALL, cy = tall ? 985 : 742, far = tall ? 194 : 226, from = -(n - 1) / 2, slots = Array.from({ length: n }, (_, i) => from + i).sort((a, b) => Math.abs(b) - Math.abs(a));
  slots.forEach((k, i) => { const p = pics[n - 1 - i], d = Math.abs(k); g.save(); g.translate(W / 2 + k * far * (d > 1 ? .8 : .92), cy + d ** 1.7 * (tall ? 30 : 16)); g.rotate(k * 6.5 * Math.PI / 180); const s = d ? .9 - d * .05 : 1; g.scale(s, s); g.shadowColor = '#000c'; g.shadowBlur = 46; g.shadowOffsetY = 20; rounded(g, -cw / 2, -ch / 2, cw, ch, cw * .047); g.fillStyle = '#111'; g.fill(); g.shadowColor = '#0000'; g.clip(); g.drawImage(p, -cw / 2, -ch / 2, cw, ch); g.restore(); });
  // The facts, and where it comes from.
  const fy = H - (tall ? 330 : 146), wide = 920 / 3; const face = s => `780 semi-expanded ${s}px ${FACE}`; g.font = face(88); const same = Math.min(88, 88 * (wide - 66) / Math.max(...facts.map(f => g.measureText(f[0]).width))); facts.forEach(([b, t], i) => { const x = 80 + i * wide; g.fillStyle = '#fff'; g.font = face(same); g.fillText(b, x, fy); inRoom(g, t, s => `500 ${s}px ${TEXT}`, 40, wide - 40); g.fillStyle = '#e8ebf2'; g.fillText(t, x + 2, fy + 58); });
  if (tall) { SIGN.forEach((k, i) => { g.fillStyle = k; rounded(g, 82 + i % 3 * 17, H - 178 + Math.floor(i / 3) * 17, 15.5, 15.5, 3); g.fill(); }); g.fillStyle = '#fff'; g.font = `700 38px ${FACE}`; g.fillText(site, 150, H - 140); }
  else { g.font = `600 30px ${TEXT}`; g.textAlign = 'right'; g.fillStyle = '#e8ebf2'; g.fillText(site, W - 80, y0 + 92); }
  const b = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/jpeg', .93)); return Object.assign(b, { w: W, h: H, cards: got.length });
}
