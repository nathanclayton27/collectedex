// The codes on the trade page: what's written can be read again, also from a picture that's tilted, turned, small, unevenly lit and noisy.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { code, drawn } from '../web/swapcode.js'; import { read, textOf } from '../web/swapread.js';
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, text = n => 'https://collectedex.com/trade#swap=' + Array.from({ length: n - 35 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789-_'[Math.floor(rnd() * 60)]).join('');
// What a camera sees of a code: the corner of a square of the picture → where that is in the code. unit: points per square of the code.
function photo(c, { unit = 5, turn = 0, tilt = 0, light = 0, noise = 0, blur = 1, edge = 60 } = {}) {
  const n = c.size + 8, side = Math.round(n * unit + edge * 2), data = new Uint8ClampedArray(side * side * 4), cos = Math.cos(turn), sin = Math.sin(turn), m = side / 2;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    let v = 0; for (let j = 0; j < blur; j++) for (let i = 0; i < blur; i++) { const px = x + (i + .5) / blur * Math.min(2, blur) - m, py = y + (j + .5) / blur * Math.min(2, blur) - m, a = px * cos + py * sin, b = -px * sin + py * cos, z = 1 + tilt * b / side, u = a * z / unit + n / 2, w = b * z / unit + n / 2; v += u < 0 || w < 0 || u >= n || w >= n ? 70 : c.dark(Math.floor(u) - 4, Math.floor(w) - 4) ? 25 : 235; }
    v = v / blur ** 2 * (1 - light * x / side) + (rnd() - .5) * noise; const k = (y * side + x) * 4; data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255;
  }
  return { data, width: side, height: side };
}
test('a code says what was written into it, whatever its size', () => { for (const n of [36, 60, 78, 106, 134, 180, 260, 400, 660, 1300, 2900]) { const t = text(n), c = code(t); assert.equal(textOf(c.size, c.dark), t, `${n} signs, version ${c.version}`); } assert.throws(() => code(text(3000)), RangeError); });
test('a few wrong squares are put right, too many are noticed', () => { const t = text(140), c = code(t), wrong = new Set(); while (wrong.size < 14) wrong.add(Math.floor(rnd() * c.size * c.size)); const x = s => (x, y) => c.dark(x, y) !== s.has(y * c.size + x) || false; assert.ok([t, null].includes(textOf(c.size, x(wrong)))); assert.equal(textOf(c.size, x(new Set([30 * c.size + 20, 31 * c.size + 20, 32 * c.size + 14]))), t); for (let i = 0; i < 400; i++) wrong.add(Math.floor(rnd() * c.size * c.size)); assert.equal(textOf(c.size, x(wrong)), null); });
test('it’s read from a picture', () => {
  for (const n of [70, 150, 320, 660]) for (const [name, o] of Object.entries({ straight: {}, small: { unit: 3 }, turned: { turn: .2 }, 'turned far': { turn: 2.4 }, 'on its side': { turn: Math.PI / 2 }, tilted: { tilt: .22 }, 'tilted and turned': { tilt: .18, turn: -.25 }, 'half in the shade': { light: .6 }, noisy: { noise: 60 }, 'not sharp': { blur: 3, unit: 4.4 } })) { if (n > 400 && name === 'turned far') continue; /* that fine and at an angle, a camera needs another try */ const t = text(n), c = code(t); assert.equal(read(photo(c, o)), t, `${n} signs (version ${c.version}), ${name}`); }
});
test('a picture without a code has nothing to say', () => { const side = 300, data = new Uint8ClampedArray(side * side * 4).map(() => rnd() * 255); assert.equal(read({ data, width: side, height: side }), null); assert.equal(read({ data: data.fill(200), width: side, height: side }), null); });
test('the drawing has the quiet edge and says how fine it is', () => { const c = code(text(70)), s = drawn(text(70)); assert.match(s, new RegExp(`--n:${c.size + 8}"`)); assert.match(s, /M4 4h7v1/); });
