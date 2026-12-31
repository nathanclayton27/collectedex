// Ultra Prism's scans at TCGdex have the wrong colors, so the site shows Scrydex's (build/sources.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { goodColors, homeOf } from '../build/sources.js';
import { logosOf } from '../build/stamps.js';
import { pictured } from '../build/step.js';
import { address, large, other } from '../web/pictures.js';

const DEX = 'https://assets.tcgdex.net/en/', SCRY = 'https://images.scrydex.com/pokemon/', site = f => fs.readFileSync(path.join(import.meta.dirname, '../site', f), 'utf8');

test('a set with the wrong colors gets its pictures elsewhere, no other set does', () => {
  assert.equal(goodColors(`${DEX}sm/sm5/172`), `${SCRY}sm5-172/small`);
  for (const src of [`${DEX}sm/sm4/28`, `${DEX}swsh/swsh5/12`, `${SCRY}sm5-1/small`, 'https://images.pokemontcg.io/sm5/1.png', undefined, null, '']) assert.equal(goodColors(src), src);
});
test('its set is still known, for its logo, its stamps and the card of the day', () => {
  assert.equal(homeOf(`${DEX}sm/sm5/172`), 'sm/sm5'); assert.equal(homeOf(`${SCRY}sm5-172/small`), 'sm/sm5');
  assert.equal(homeOf(`${SCRY}me7-1/small`), null, 'only for sets that were changed'); assert.equal(homeOf('https://assets.tcgdex.net/ja/SV/SV2a/166'), null); assert.equal(homeOf(undefined), null);
  assert.deepEqual([...logosOf([{ set: 'Ultra Prism', img: `${SCRY}sm5-1/small` }, { set: 'Crimson Invasion', img: `${DEX}sm/sm4/1` }])], [['Ultra Prism', 'sm/sm5'], ['Crimson Invasion', 'sm/sm4']]);
  assert.ok(pictured({ img: `${SCRY}sm5-1/small` })); assert.ok(pictured({ img: `${DEX}sm/sm4/1` })); assert.ok(!pictured({ img: `${SCRY}me7-1/small` })); assert.ok(!pictured({ img: `${DEX}sm/sm4/1`, st: 'x' }));
});
test('when Scrydex is slow or away, the same picture comes from pokemontcg.io', () => {
  const small = address(`${SCRY}sm5-172/small`), big = large(`${SCRY}sm5-172/small`); assert.equal(small, `${SCRY}sm5-172/small`); assert.equal(big, `${SCRY}sm5-172/large`);
  assert.equal(other(small), 'https://images.pokemontcg.io/sm5/172.png'); assert.equal(other(big), 'https://images.pokemontcg.io/sm5/172_hires.png'); assert.equal(other(other(big)), big);
  assert.equal(other(address(`${SCRY}none7-1/small`)), null); assert.equal(other(address(`${SCRY}base1-58usr/small`)), null, 'a scan of one printing');
  assert.equal(other(address(`${SCRY}me2-130/small`)), `${DEX}me/me02/130/low.webp`); assert.equal(other(large(`${SCRY}me2-7/small`)), `${DEX}me/me02/007/high.webp`); assert.equal(other(address(`${SCRY}xy1-7/small`)), `${DEX}xy/xy1/7/low.webp`);
});
test('the golden Mega Hyper Rares have the pictures with the engraved lines', () => { const p = JSON.parse(site('pictures.json')).products; for (const [pid, code] of [[654526, 'me1-187'], [654527, 'me1-188'], [662185, 'me2-130'], [676106, 'me2pt5-294'], [676107, 'me2pt5-295'], [684339, 'me3-124'], [693518, 'me4-122'], [704877, 'me5-120'], [728062, 'me6-141']]) assert.equal(p[pid], `${SCRY}${code}/small`); });
test('the camera knows the new pictures', () => { const text = site('scan/prints.txt'); assert.equal(text.match(/^2sm5-\w+\/small /gm).length, 173); assert.ok(!/^0sm\/sm5\//m.test(text)); });
