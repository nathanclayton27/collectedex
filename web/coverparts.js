// What both kinds of covers (coverstamp.js, covertiles.js) are made of: canvases, names as a block of letters, and letters that shine.
export const DENSE = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
export const div = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
export const sheet = (w, h, d = DENSE) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(d, d); return [c, g]; };
export const free = (...l) => { for (const c of l) if (c) c.width = c.height = 0; };
export const clear = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Any color CSS knows, as three numbers from 0 to 1.
let pot;
export function rgb(color) { pot ??= document.createElement('canvas').getContext('2d'); pot.fillStyle = '#334'; pot.fillStyle = color; const c = pot.fillStyle, n = c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number); return n.map(v => v / 255); }

// ── a name ── On as many lines as make it largest, every line stretched to the block's width. White on nothing, to be filled with foil.
const WIDTHS = [[50, 'ultra-condensed'], [62.5, 'extra-condensed'], [75, 'condensed'], [87.5, 'semi-condensed'], [100, 'normal'], [112.5, 'semi-expanded'], [125, 'expanded'], [150, 'extra-expanded']];
function broken(words, n) { if (n === 1) return [words.join(' ')]; let win = null, least = Infinity; for (let i = 1; i <= words.length - n + 1; i++) { const l = [words.slice(0, i).join(' '), ...broken(words.slice(i), n - 1)], long = Math.max(...l.map(x => x.length)); if (long < least) { least = long; win = l; } } return win; }
// Where each line stands: further down after one whose letters go below the line.
const down = (l, lead) => l.reduce((a, t, i) => [...a, i ? a.at(-1) + lead - .06 + (/[gjpqy,]/.test(l[i - 1]) ? .17 : 0) : 0], []);
let ruler; const FACE = "Anybody,'Arial Black',system-ui,sans-serif";
export const lettersReady = () => Promise.race([document.fonts?.load(`750 40px Anybody`) ?? 0, new Promise(r => setTimeout(r, 1500))]).catch(() => {});
export function letters(name, W, H, { weight = 750, narrow = 62.5, lead = .98, most = 4 } = {}) {
  ruler ??= document.createElement('canvas').getContext('2d'); const words = name.split(' ').slice(0, 14), long = (t, w) => { ruler.font = `${weight} ${w[1]} 100px ${FACE}`; return ruler.measureText(t).width / 100; }, steps = WIDTHS.filter(w => w[0] >= narrow); let win = null;
  for (let n = 1; n <= Math.min(most, words.length); n++) { const l = broken(words, n), px = Math.min(H / (down(l, lead).at(-1) + .74), ...l.map(t => W / long(t, steps[0]))); if (!win || px > win.px * 1.08) win = { l, px }; }
  const { l, px } = win, up = px * .74, rows = down(l, lead), high = px * rows.at(-1) + up, [cv, g] = sheet(W, high + px * .3); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  l.forEach((t, i) => { let w = steps[0]; for (const s of steps) if (long(t, s) * px <= W * 1.005) w = s; const real = long(t, w) * px, k = Math.min(1.14, W / real); g.save(); g.font = `${weight} ${w[1]} ${px}px ${FACE}`; g.translate((W - real * k) / 2, up + rows[i] * px); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); });
  return { canvas: cv, w: W, h: high, full: high + px * .3, hang: /[gjpqy,]/.test(l.at(-1)) ? px * .17 : 0 };
}
export const tinted = (mask, color) => { const [c, g] = sheet(mask.width, mask.height, 1); g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; };
// The same as foil: a band of light behind their shape that light(0 to 1) moves, and an edge that catches it.
export function shiny(L, x, y) {
  const el = div('shiny'), pad = 14, [sh, g] = sheet(L.w + pad * 2, L.full + pad * 2), dark = tinted(L.canvas, '#000'); el.style.cssText = `left:${x}px;top:${y}px;width:${L.w}px;height:${L.full}px`;
  g.shadowColor = '#000c'; for (const [blur, low] of [[11, 3], [2, 1.4]]) { g.shadowBlur = blur * DENSE; g.shadowOffsetY = low * DENSE; g.drawImage(dark, pad, pad, L.w, L.full); } sh.style.cssText = `left:-${pad}px;top:-${pad}px;width:${L.w + pad * 2}px;height:${L.full + pad * 2}px`;
  const edge = (color, dx, dy, o) => { const [c, e] = sheet(L.w, L.full); e.drawImage(tinted(L.canvas, color), 0, 0, L.w, L.full); e.globalCompositeOperation = 'destination-out'; e.drawImage(L.canvas, dx, dy, L.w, L.full); c.style.cssText = `inset:0;width:${L.w}px;height:${L.full}px;opacity:${o}`; return c; };
  const sheen = div('sheen', '<i></i><i></i>'), [a, b] = sheen.children; sheen.style.webkitMaskImage = sheen.style.maskImage = `url(${L.canvas.toDataURL()})`; el.append(sh, sheen, edge('#1a0d2a', -.4, -1.1, .5), edge('#fff', .5, 1.1, .95));
  el.light = p => { a.style.transform = `translateX(${(-64 + p * 52).toFixed(2)}%)`; b.style.transform = `translateX(${(p * 160 - 70).toFixed(2)}%)`; }; return el;
}
