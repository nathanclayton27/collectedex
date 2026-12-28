// When a picture counts as late: a slow host is one thing, a slow line another.
import assert from 'node:assert/strict'; import test from 'node:test'; import { heft, LATE, lineSpeed, MOST, patience } from '../web/late.js';
const file = (from, to, kb) => ({ responseStart: from, responseEnd: to, transferSize: kb * 1024 });
test('how fast the line is, from the page’s own files', () => {
  assert.equal(lineSpeed([file(600, 1600, 200)]), .2); assert.equal(lineSpeed([file(600, 1600, 100), file(600, 1600, 100)]), .2, 'files that came side by side'); assert.equal(lineSpeed([file(0, 500, 100), file(5000, 5500, 100)]), .2, 'the pause between them doesn’t count');
  assert.equal(lineSpeed([]), 0); assert.equal(lineSpeed([file(0, 10, 20)]), 0, 'too little to say'); assert.equal(lineSpeed(Array.from({ length: 30 }, () => ({ responseStart: 0, responseEnd: 1, transferSize: 0 }))), 0, 'all from the cache');
});
test('on a fast line a silent host is late after a moment', () => { assert.ok(patience({ kb: 550, speed: 5 }) < LATE + 200); assert.equal(patience({ kb: 550, speed: 0 }), LATE); });
test('on a slow line pictures get the time they need, and never more than six seconds', () => { assert.ok(patience({ kb: 110, speed: .2 }) > 1600); assert.ok(patience({ kb: 550, speed: .2 }) > 550 / .2); assert.equal(patience({ kb: 5000, speed: .1 }), MOST); assert.equal(patience({ kb: 0, speed: .2 }), LATE); });
test('every false alarm makes the moment longer', () => { assert.equal(patience({ kb: 0, speed: 0, alarms: 1 }), 2 * LATE); assert.equal(patience({ kb: 0, speed: 0, alarms: 50 }), 5 * LATE); });
test('small and large pictures', () => { const h = heft; assert.ok(h('https://assets.tcgdex.net/en/sm/sm12/251/low.webp') < h('https://images.scrydex.com/pokemon/sm12-251/small')); assert.ok(h('https://assets.tcgdex.net/en/sm/sm12/251/high.webp') < h('https://images.scrydex.com/pokemon/sm12-251/large')); assert.ok(h('https://assets.tcgdex.net/en/x/1/high.webp#v=x') > 50); assert.equal(h('data:image/svg+xml,x'), 0); });
