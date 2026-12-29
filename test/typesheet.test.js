// The signs in the reverse holos of 2011 to 2019 (web/app/typesheet.js): every type has its sheet. The canvas is a stand-in that writes down what's drawn.
import assert from 'node:assert/strict';
import test from 'node:test';

const drawn = [];
class Shape { constructor(d = '') { this.d = d; } addPath(p, m) { this.d = p.d; this.m = m; } }
class Matrix { constructor(v) { this.v = v; } translate() { return this; } }
Object.assign(globalThis, { Path2D: Shape, DOMMatrix: Matrix, document: { createElement: () => { const c = {}, g = new Proxy({ canvas: c }, { get: (o, k) => k in o ? o[k] : k === 'fill' || k === 'stroke' ? p => drawn.push([k, p, o.fillStyle]) : () => {}, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; } } });
const { TYPES, typeSheet } = await import('../web/app/typesheet.js'), { foilFx } = await import('../web/app/foilfx.js');

test('each type, the ball of Trainers and the coin of special Energy have both sheets', () => {
  assert.equal(TYPES.length, 13);
  for (const type of TYPES) for (const look of ['stickers', 'large']) {
    drawn.length = 0; const c = typeSheet(look, type, 'M12 1L23 23L1 23z'), signs = drawn.filter(([, p]) => p.m); assert.equal(c.width, 1024); assert.ok(signs.length > 20, `${look} ${type}: ${signs.length}`);
    for (const [, p] of drawn) assert.ok(!/NaN|undefined/.test(p.d), `${look} ${type}`); for (const [, p] of signs) assert.ok(p.m.v.every(Number.isFinite) && p.m.v[4] > -.15 && p.m.v[4] < 1.15 && p.m.v[0] > .004 && p.m.v[0] < .04, `${look} ${type}: ${p.m.v}`);
    assert.equal(typeSheet(look, type, ''), c); // drawn once
  }
});

test('which sheet a card has: its type, a ball or a coin', () => {
  const card = (d, tags, name = 'Card', sp = []) => { const x = foilFx({ id: 'x', set: 'Some Set', d, rarity: 'Common', type: 'Common', variant: 'Reverse Holo', name, sp, tags, area: { kind: 'reverse' } }); return [x.key, ...x.a.slice(0, 2)]; };
  assert.deepEqual(card(201505, ['fairy-type'], 'Marill', [183]), ['symbols', 10, 0]); assert.deepEqual(card(201808, ['fairy-type'], 'Marill', [183]), ['bigsign', 10, 0]);
  for (const [d, key] of [[201411, 'symbols'], [201911, 'bigsign']]) { assert.deepEqual(card(d, ['trainer']), [key, 11, 0]); assert.deepEqual(card(d, ['special-energy'], 'Strong Energy'), [key, 8, 1]); }
  assert.deepEqual(card(201411, ['special-energy'], 'Double Colorless Energy'), ['symbols', 8, 2]); // two signs at the top right
});
