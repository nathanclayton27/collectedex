// A QR code from a text, after ISO/IEC 18004 (byte mode, error correction L or M): code(text) → { size, version, dark(x, y) }. Loaded only when a code is shown. swapread.js reads them.
export const EC = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28] };
export const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49] };
export const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; }; // modules for data and correction
export const holds = (v, l) => Math.floor(raw(v) / 8) - EC[l][v - 1] * BLOCKS[l][v - 1]; // bytes for data
export const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = r << 1 ^ (r >>> 7) * 0x11D; r ^= (b >>> i & 1) * a; } return r; };
const divisor = n => { const d = Array(n).fill(0); d[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { d[j] = mul(d[j], root); if (j + 1 < n) d[j] ^= d[j + 1]; } root = mul(root, 2); } return d; };
const rest = (data, d) => { const r = d.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); d.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; };
export const alignment = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, out = [6]; for (let p = size - 7; out.length < n; p -= step) out.splice(1, 0, p); return out; };
export const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
export const formatBits = (level, mask) => { const f = { L: 1, M: 0 }[level] << 3 | mask; let r = f; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; return (f << 10 | r) ^ 0x5412; };
// Everything that's the same in every code of a version: where the corners, the lines between them and the small squares are. fixed: not for data.
export function frame(v) {
  const size = v * 4 + 17, grid = () => Array.from({ length: size }, () => Array(size).fill(false)), m = grid(), fixed = grid(), set = (x, y, on) => { m[y][x] = !!on; fixed[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const r = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, r !== 2 && r !== 4); }
  const al = alignment(v), last = al.length - 1; al.forEach((x, i) => al.forEach((y, j) => { if (i === 0 && j === 0 || i === 0 && j === last || i === last && j === 0) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const format = (level, mask) => { const b = formatBits(level, mask), bit = i => b >>> i & 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i)); set(8, size - 8, true); };
  format('L', 0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const on = b >>> i & 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, on); set(c, a, on); } }
  return { size, m, fixed, format };
}
// The order in which the data goes through the code: two columns at a time, up and down.
export function* path(size, fixed) { for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let s = 0; s < size; s++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - s : s; if (!fixed[y][x]) yield [x, y]; } } }

const fits = (n, level) => { let v = 1; while (v <= 40 && 4 + (v < 10 ? 8 : 16) + n * 8 > holds(v, level) * 8) v++; return v; };
export function code(text) {
  // The stronger correction as long as the code stays coarse with it, else the lighter one.
  const bytes = [...new TextEncoder().encode(text)], level = fits(bytes.length, 'M') <= 8 ? 'M' : 'L', v = fits(bytes.length, level); if (v > 40) throw new RangeError('Too long for a QR code');
  const bits = [], put = (n, len) => { for (let i = len - 1; i >= 0; i--) bits.push(n >>> i & 1); }; put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  const cap = holds(v, level) * 8; put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8); for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a << 1 | b, 0));
  // Into blocks, each with its own correction, then one byte of each in turn.
  const n = BLOCKS[level][v - 1], ec = EC[level][v - 1], all = Math.floor(raw(v) / 8), short = n - all % n, len = Math.floor(all / n), d = divisor(ec), blocks = []; let k = 0;
  for (let i = 0; i < n; i++) { const part = data.slice(k, k += len - ec + (i < short ? 0 : 1)), c = rest(part, d); if (i < short) part.push(null); blocks.push([...part, ...c]); }
  const words = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) words.push(b[i]);
  const { size, m, fixed, format } = frame(v); let i = 0; for (const [x, y] of path(size, fixed)) { if (i < words.length * 8) m[y][x] = !!(words[i >>> 3] >>> 7 - (i & 7) & 1); i++; }
  // The mask that reads best: few long runs, few blocks of one kind, half dark.
  const flip = k => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[k](x, y) === 0) m[y][x] = !m[y][x]; };
  const bad = () => { let p = 0, dark = 0; for (const turn of [0, 1]) for (let y = 0; y < size; y++) { let n = 0, was = null; const h = []; for (let x = 0; x < size; x++) { const c = turn ? m[x][y] : m[y][x]; if (c === was) { n++; if (n === 5) p += 3; else if (n > 5) p++; } else { was = c; n = 1; } h.push(c ? 1 : 0); } const s = h.join(''); for (const t of ['10111010000', '00001011101']) for (let at = s.indexOf(t); at >= 0; at = s.indexOf(t, at + 1)) p += 40; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10; };
  let best = 0, least = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(level, k); const p = bad(); if (p < least) { least = p; best = k; } flip(k); } flip(best); format(level, best);
  return { size, version: v, level, mask: best, dark: (x, y) => m[y]?.[x] ?? false };
}
// As one drawing, with the quiet edge a camera needs. --n: how many squares wide it is with that, so the page can make it large enough (trade.css).
export function drawn(text) { const c = code(text); let d = ''; for (let y = 0; y < c.size; y++) for (let x = 0; x < c.size; x++) if (c.dark(x, y)) { let w = 1; while (c.dark(x + w, y)) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } const s = c.size + 8; return `<svg class="qr" style="--n:${s}" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="#0a0c12" d="${d}"/></svg>`; }
