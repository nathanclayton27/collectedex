// Several cards on one hidden surface (web/app/cells.js): each has a place of its own, so whatever a browser copies late is still the right card.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import { cells } from '../web/app/cells.js';

const surface = () => ({ grown: 0, width: 0, _h: 0, get height() { return this._h; }, set height(h) { this._h = h; this.grown++; } });
const canvas = () => { const c = { width: 0, height: 0, got: [], getContext: () => ({ drawImage: (...a) => c.got.push(a.slice(1)) }) }; return c; };
const apart = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;

test('places never lie over each other, also when sizes change all the time', () => {
  let t = 0; mock.method(performance, 'now', () => t); let seed = 7; const rnd = n => (seed = seed * 16807 % 2147483647) % n;
  const s = surface(), on = cells(s), l = Array.from({ length: 7 }, canvas), last = new Map(); let most = 0;
  for (let i = 0; i < 4000; i++) { t += 5; const c = l[rnd(7)], k = [1, .6, .8][rnd(3)], p = on.at(c, Math.round(560 * k), Math.round(782 * k)); last.set(c, { p, t }); most = Math.max(most, s.height); const live = [...last.values()].filter(x => t - x.t < 1000).map(x => x.p); for (const a of live) { assert.ok(a.x + a.w <= s.width && a.y + a.h <= s.height, 'on the surface'); for (const b of live) assert.ok(a === b || apart(a, b), `${i}: ${JSON.stringify([a, b])}`); } }
  assert.ok(most <= 4096 && s.grown < 14, `${most} high, grown ${s.grown} times`); mock.restoreAll();
});
test('the same canvas keeps its place, another size gets another one, and what nobody uses is free again', () => {
  let t = 0; mock.method(performance, 'now', () => t); const s = surface(), on = cells(s, 1000), a = canvas(), b = canvas(), p = on.at(a, 400, 560); assert.equal(on.at(a, 400, 560), p); const q = on.at(a, 240, 336); assert.ok(apart(p, q)); const r = on.at(b, 400, 560); assert.ok(apart(p, r) && apart(q, r));
  const h = s.height; for (let i = 0; i < 30; i++) { t += 2000; on.at(canvas(), 400, 560); } assert.equal(s.height, h, 'it doesn’t grow for ever'); mock.restoreAll();
});
test('copies come after everything is drawn, each from its own place, and what waits for them comes last', async () => {
  const s = surface(), on = cells(s, 1000), a = canvas(), b = canvas(), said = []; const p = on.at(a, 400, 560), q = on.at(b, 400, 560); on.copy(p); on.later(() => said.push(a.width)); on.copy(q); assert.equal(a.got.length + b.got.length, 0); await null; await null;
  assert.deepEqual([a.width, a.height, b.width], [400, 560, 400]); assert.deepEqual(a.got, [[p.x, s.height - p.y - 560, 400, 560, 0, 0, 400, 560]]); assert.deepEqual(b.got[0].slice(0, 2), [q.x, s.height - q.y - 560]); assert.deepEqual(said, [400]);
});
test('a card keeps its place until it has been copied, however long the next one takes', async () => {
  let t = 0; mock.method(performance, 'now', () => t); const s = surface(), on = cells(s, 1000), a = canvas(), b = canvas(), p = on.at(a, 400, 560); on.copy(p); t = 5000; const q = on.at(b, 400, 560); mock.restoreAll(); assert.ok(q.x >= p.x + p.w || q.y >= p.y + p.h, `${q.x},${q.y} lies over ${p.x},${p.y}`); on.copy(q); await null; await null;
});
test('nobody copies from a surface of its own without places', () => {
  const web = new URL('../web/', import.meta.url); for (const d of ['', 'app/', 'games/']) for (const f of readdirSync(new URL(d, web))) if (f.endsWith('.js')) { const t = readFileSync(new URL(d + f, web), 'utf8'); if (!/getContext\('webgl/.test(t) || f === 'foilfx.js' /* draws on the canvas one sees */) continue; assert.match(t, /cells\(/, d + f); assert.match(t, /preserveDrawingBuffer: true/, d + f); assert.doesNotMatch(t, /drawImage\((surface|canvas),/, d + f); }
});
