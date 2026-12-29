// The order of pinned binders: where a dragged one lands (web/app/pinrow.js), and that it goes to every device of an account (web/sync.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const { mergePins, differs } = await import('../web/sync.js'), code = fs.readFileSync(new URL('../web/app/pinrow.js', import.meta.url), 'utf8'), { moved, place } = await import(`data:text/javascript,${encodeURIComponent(code.replace(/^import .*$/gm, ''))}`);
const p = s => [...s].map(k => ({ key: `p=${k}`, filter: {} })), k = l => l.map(x => x.key.slice(2)).join('');

test('a dragged name lands where its middle has passed the others', () => {
  const mid = [50, 150, 260, 390]; assert.equal(place(mid, 0, 50), 0); assert.equal(place(mid, 0, 151), 1); assert.equal(place(mid, 0, 149), 0); assert.equal(place(mid, 0, 900), 3); assert.equal(place(mid, 3, 100), 1); assert.equal(place(mid, 3, -20), 0); assert.equal(place(mid, 2, 260), 2);
  assert.deepEqual(moved(5, 0, 2), [1, 2, 0, 3, 4]); assert.deepEqual(moved(5, 3, 0), [3, 0, 1, 2, 4]); assert.deepEqual(moved(3, 1, 1), [0, 1, 2]);
});
test('another order goes to the account, and from there to the other devices', () => {
  assert.equal(k(mergePins(p('abc'), p('cab'), p('abc'))), 'cab', 'moved here'); assert.equal(k(mergePins(p('abc'), p('abc'), p('bca'))), 'bca', 'moved elsewhere'); assert.equal(k(mergePins(p('abc'), p('cab'), p('bca'))), 'cab', 'moved in both places: the last one to save');
  assert.equal(k(mergePins(p('abc'), p('cab'), p('dabc'))), 'dcab', 'a new pin of the other device stays in front'); assert.equal(k(mergePins(p('abc'), p('nabc'), p('bca'))), 'nbca', 'and one of this device'); assert.equal(k(mergePins(p('abc'), p('ca'), p('abc'))), 'ca', 'moved and one taken off'); assert.equal(k(mergePins(p('abc'), p('abc'), p('ca'))), 'ca');
  assert.equal(k(mergePins(null, p('ab'), p('cb'))), 'acb', 'the first time the account’s order counts');
});
test('only another order is a difference too, so it’s saved', () => { const s = pins => ({ cards: [], wishes: [], pins, settings: {}, own: [], copies: {}, since: {} }); assert.deepEqual(differs(s(p('ab')), s(p('ba'))), ['pins']); assert.deepEqual(differs(s(p('ab')), s(p('ab'))), []); });
