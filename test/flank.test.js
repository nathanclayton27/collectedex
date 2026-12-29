// The cards beside an opened one on phones (web/app/flank.js): when a finger moves them, and which one they stop at.
import assert from 'node:assert/strict';
import { test } from 'node:test';
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : el(), set: () => true, apply: () => el(), construct: () => el() });
globalThis.document ??= { querySelector: el, querySelectorAll: () => [], documentElement: { dataset: {} }, createElement: el, baseURI: 'http://localhost/' }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { held, landing, loose, pulled, speedOf, strideOf } = await import('../web/app/flank.js');

test('the first pixels belong to the light, and there is no jump', () => {
  assert.ok(pulled(8) < 1); assert.ok(pulled(16) < 5); assert.ok(pulled(60) > 43); assert.equal(pulled(-60), -pulled(60)); let was = 0;
  for (let x = 1; x < 300; x++) { const p = pulled(x); assert.ok(p >= was && p - was <= 1, `at ${x}`); was = p; }
});
test('at the ends it gives way and doesn’t go on', () => {
  assert.equal(held(.4, -3, 5), .4); assert.ok(held(-3.5, -3, 5) > -3.2 && held(-3.5, -3, 5) < -3); assert.ok(held(6, -3, 5) < 5.4); assert.ok(Math.abs(held(1, 0, 0)) < .35, 'the only card'); for (const p of [-3.4, -1, 0, 4.9, 5.3]) assert.ok(Math.abs(held(loose(p, -3, 5), -3, 5) - p) < 1e-9, 'a finger that takes hold out there doesn’t move it');
});
test('where the row stops', () => {
  const at = o => landing({ shown: 0, from: 0, dx: 0, far: Math.abs(o.dx ?? 0), speed: 0, first: -4, last: 4, ...o });
  assert.equal(at({ dx: -100 }), 0, 'a slow finger that didn’t get far'); assert.equal(at({ dx: -190, shown: 1 }), 1, 'far enough'); assert.equal(at({ dx: 330, shown: -1 }), -1);
  assert.equal(at({ dx: -60, speed: -.8 }), 1, 'thrown to the left: the next one'); assert.equal(at({ dx: 60, speed: .8 }), -1, 'to the right: the one before'); assert.equal(at({ dx: -20, speed: -.8 }), 0, 'a twitch'); assert.equal(at({ dx: -100, speed: .8 }), 0, 'on its way back'); assert.equal(at({ dx: -60, speed: -.8, far: 120 }), 0, 'to and fro plays with the light');
  assert.equal(at({ dx: -70, swiped: true }), 1, 'a swipe as everywhere on the site'); assert.equal(at({ dx: -60, speed: -.8, from: 1, shown: 0 }), 2, 'thrown again while the first is still on its way: two cards'); assert.equal(at({ dx: -320, speed: -.8, shown: 1 }), 1, 'far and thrown is one, not two');
  assert.equal(at({ from: 1, shown: 0, dx: 3 }), 1, 'only touched on its way: it goes on'); assert.equal(at({ dx: -60, speed: -.8, last: 0 }), 0, 'the last card'); assert.equal(at({ dx: 60, speed: .8, first: 0 }), 0, 'the first'); assert.equal(at({ dx: 60, swiped: true, first: 0, last: 0 }), 0, 'the only one');
});
test('a finger that rests throws nothing', () => {
  const moves = [[0, 300], [16, 280], [32, 255], [48, 230]]; assert.ok(speedOf(moves, 56) < -1.2); assert.equal(speedOf(moves, 200), 0); assert.equal(speedOf([[0, 300]], 5), 0); assert.ok(Math.abs(speedOf([...moves, [140, 230]], 145)) < .3);
});
test('on every phone the neighbors look in, and never lie on the card', () => {
  for (const [w, wide] of [[192, 320], [232, 360], [257, 360], [262, 390], [312, 390], [286, 412], [330, 430], [400, 600]]) { const s = strideOf(w, wide), edge = s * 1100 / 1160 - w / 2 * (1100 / 1160) * Math.cos(24 * Math.PI / 180); assert.ok(s >= w + 4 && s <= w + 16, `${w}: ${s}`); assert.ok(wide / 2 - edge > 24, `${w} on ${wide}: only ${(wide / 2 - edge).toFixed(1)} px of the neighbor`); }
});
