import test from 'node:test'; import assert from 'node:assert/strict'; import { fullOf, pacer } from '../web/app/pace.js';
// A made-up device: base seconds for each picture plus some for every pixel, never faster than its screen.
const run = (p, { base = .004, pixel = 0, screen = 1 / 60, moving = true, hiccup = () => 0 }, n) => { for (let i = 0; i < n; i++) p.saw(Math.max(screen, base + pixel * p.ratio(moving) ** 2) + hiccup(i), moving); return p; };
test('what lies still gets the screen’s own pixels', () => {
  assert.equal(fullOf(2.625, 412, 780), 2.625); assert.equal(fullOf(3, 390, 760), 3); assert.equal(fullOf(4, 390, 760), 3); assert.equal(fullOf(1, 1440, 900), 1); assert.equal(fullOf(2, 2560, 1300), 2); assert.equal(fullOf(3, 1440, 900), 2); assert.equal(fullOf(undefined, 0, 0), 1);
  for (const o of [{}, { pixel: .02 }, { base: .05 }, { screen: 1 / 30 }]) assert.equal(run(pacer(2.625), o, 900).ratio(false), 2.625);
});
test('a fast device keeps all pixels, whatever stutters now and then', () => {
  const p = run(pacer(2.625), { hiccup: i => i % 60 < 9 ? .1 : 0 }, 1200); assert.equal(p.ratio(true), 2); assert.equal(p.weak, false); assert.equal(p.hopeless, false);
});
test('fewer pixels while it moves when that helps', () => {
  const half = run(pacer(2.625), { pixel: .008 }, 600); assert.equal(half.ratio(true), 1.5); assert.equal(half.weak, true); assert.equal(half.hopeless, false);
  const low = run(pacer(2.625), { pixel: .02 }, 600); assert.equal(low.ratio(true), 1); assert.equal(low.hopeless, false);
});
test('when it isn’t the pixels, it stays sharp', () => {
  const saving = run(pacer(2.625), { screen: 1 / 30 }, 2000); assert.equal(saving.ratio(true), 2); assert.equal(saving.hopeless, false);
  const busy = run(pacer(2.625), { base: .05 }, 400); assert.equal(busy.ratio(true), 2); assert.equal(busy.hopeless, true);
});
test('too slow even with the fewest pixels: then the switch is offered', () => assert.equal(run(pacer(2), { pixel: .05 }, 400).hopeless, true));
test('the wandering light stops when it costs too much, and nothing gets blurry for it', () => { const p = run(pacer(2.625), { pixel: .008, moving: false }, 100); assert.equal(p.weak, true); assert.equal(p.ratio(true), 2); });
test('a screen with one pixel per point has nothing to give away', () => { const p = run(pacer(1), { pixel: .05 }, 400); assert.equal(p.ratio(true), 1); assert.equal(p.hopeless, true); });
