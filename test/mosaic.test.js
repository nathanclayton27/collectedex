// The mosaic of Scarlet & Violet's reverse holos (web/app/mosaic.js): every type is whole. The canvas is a stand-in that writes down what's drawn.
import assert from 'node:assert/strict';
import test from 'node:test';

const drawn = [];
class Shape { constructor(d) { this.d = d; this.at = []; } lineTo(x, y) { this.at.push([x, y]); } moveTo(x, y) { this.at.push([x, y]); } quadraticCurveTo(a, b, x, y) { this.at.push([a, b], [x, y]); } arc() {} closePath() { this.closed = true; } roundRect(...a) { this.rule = a; } addPath(p, m) { this.sign = p.d; this.m = m; } }
class Matrix { constructor(v) { this.v = v; } multiply(m) { return new Matrix(this.v.length && [...this.v.slice(0, 4), this.v[4] + m.v[4] * this.v[0], this.v[5] + m.v[5] * this.v[3]]); } translate() { return this; } }
Object.assign(globalThis, { Path2D: Shape, DOMMatrix: Matrix, document: { createElement: () => { const c = {}, g = new Proxy({ canvas: c }, { get: (o, k) => k in o ? o[k] : k === 'fill' ? p => drawn.push([p, o.fillStyle]) : () => {}, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; } } });
const { MOSAICS, mosaicSheet } = await import('../web/app/mosaic.js');

test('each type has its stones, 22 signs and ten more in the wheel, all on the card', () => {
  assert.equal(MOSAICS.length, 11);
  for (const type of MOSAICS) {
    drawn.length = 0; const c = mosaicSheet(type, 'M12 1L23 23L1 23z'); assert.equal(c.width, 1024); assert.equal(c.height, 1024);
    const once = drawn.filter(([, s]) => s === '#f00').map(([p]) => p), stones = once.filter(p => p.closed), signs = once.filter(p => p.sign); assert.ok(stones.length > 70 && stones.length < 160, `${type}: ${stones.length} stones`); assert.equal(signs.length, 32, type); assert.equal(once.some(p => p.rule), type === 'ball');
    for (const p of stones) for (const [x, y] of p.at) assert.ok(x > .01 && x < .99 && y > .02 && y < 1.39, `${type}: ${x}, ${y}`);
    for (const p of signs) assert.ok(p.m.v.every(Number.isFinite) && p.m.v[4] > -.05 && p.m.v[4] < 1.05 && p.m.v[5] > 0 && p.m.v[5] < 1.4, type);
  }
  assert.equal(mosaicSheet('fire', 'M0 0'), mosaicSheet('fire', 'M0 0')); // drawn once
});
