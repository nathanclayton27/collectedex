// The ways from the front page to the prices.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LISTS, nth, pageOf } from '../web/dear.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('a place in words', () => { assert.deepEqual([1, 2, 3, 4, 10, 11, 12, 13, 21, 22, 101, 111, 112, 1022, 1013].map(nth), ['1st', '2nd', '3rd', '4th', '10th', '11th', '12th', '13th', '21st', '22nd', '101st', '111th', '112th', '1,022nd', '1,013th']); });
test('every tab of the front page has its list, collections the charts', () => {
  const tabs = [...read('web/app/browse.js').match(/const TABS = (\[.*\]);/)[1].matchAll(/\['(\w+)', /g)].map(m => m[1]); assert.ok(tabs.length >= 6);
  for (const t of tabs) assert.match(pageOf(t), t === 'c' ? /\?of=c$/ : /^most-expensive-[a-z-]+$/, t); assert.deepEqual(LISTS.map(l => l.what).sort(), tabs.filter(t => t !== 'c').sort());
});
