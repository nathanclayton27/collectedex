// The outlines of what isn't foil in a foil picture (or the only thing that is): their short texts, and the files made from site/masks.json.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { encode, maskFiles, pack, SIZE, unpack, withTwins } from '../build/masks.js';
import { AREA, maskedAs, maskOf, ODDS } from '../web/app/foilfx.js';

const disc = (w, h) => Uint8Array.from({ length: w * h }, (_, i) => Math.hypot(i % w - w / 2, Math.floor(i / w) - h / 2) < h / 3 ? 1 : 0), all = JSON.parse(fs.readFileSync(new URL('../site/masks.json', import.meta.url), 'utf8'));

test('an outline survives its text', () => {
  const odd = (w, h) => Uint8Array.from({ length: w * h }, (_, i) => (i * 7919 % 13 < 4 ? 1 : 0)), one = v => (w, h) => new Uint8Array(w * h).fill(v);
  for (const [shape, [w, h]] of Object.entries(SIZE)) for (const make of [disc, odd, one(0), one(1)]) assert.deepEqual(unpack(pack(make(w, h), shape)), make(w, h));
  assert.ok(encode(disc(96, 64), 96, 64).length < 90, 'a simple one is short'); assert.equal(ODDS.length, 1024);
});
test('site/masks.json: every text gives an outline that can be right', () => {
  const list = Object.entries(all); assert.ok(list.length > 1000);
  for (const [pid, t] of list) {
    if (t === '') continue; // none, on purpose: all of it shines
    assert.match(pid, /^\d+$/); if (t[0] === '=') { assert.match(all[t.slice(1)] ?? '', /^[wt]/i, pid); continue; }
    assert.match(t, /^[wt][\w+/]+$/i, pid); const a = unpack(t), part = a.reduce((x, y) => x + y) / a.length; assert.ok(part > 0.005 && part < 0.97, `${pid}: ${part}`);
  }
  assert.ok(JSON.stringify(all).length < 1_300_000, 'all of them stay well under 1.5 MB');
});
test('one file for each group with such cards', () => {
  const card = (pid, gid, o) => ({ id: `${pid}-h`, pid, gid, name: 'Mew', set: 'Jungle', d: 199906, type: 'Holo Rare', variant: '', sp: [151], ...o });
  assert.deepEqual(maskFiles({ pockets: [card(1, 7), card(2, 7), card(3, 7), card(4, 8), card(5, 9, { id: '5-n', type: 'Common' })], masks: { 1: 'wAB', 2: '=1', 5: 'wXY' } }), { 7: { 1: 'wAB', 2: 'wAB' }, 8: {} });
});
test('a version with the picture of a card that has an outline gets it too', () => {
  const card = (pid, o) => ({ id: `${pid}-h`, pid, gid: 7, name: 'Mew', set: 'Jungle', d: 199906, type: 'Holo Rare', variant: '', sp: [151], img: 'a', ...o }), masks = { 1: 'wAB', 4: '=1', 6: '' };
  const pockets = [card(1), card(2, { variant: 'Prerelease' }), card(3, { img: 'b' }), card(4, { img: 'c' }), card(5, { img: 'c' }), card(6), card(7, { type: 'Illustration Rare', d: 202401, set: 'Paldean Fates' }), card(8, { img: null })];
  assert.deepEqual(withTwins({ pockets, masks }), { ...masks, 2: '=1', 5: '=1' }, 'not one whose foil is elsewhere, nor one that has none on purpose'); assert.deepEqual(masks, { 1: 'wAB', 4: '=1', 6: '' });
});
test('a card reads its outline once, and lives without one', async () => {
  const [w, h] = SIZE.w, asked = []; globalThis.fetch = async u => { asked.push(u); return { ok: u !== 'data/masks/9.json', status: 404, json: async () => ({ 1: pack(disc(w, h), 'w') }) }; };
  const area = { subject: 'plain', kind: 'window', at: [.1, .1, .9, .5], box: [.1, .1, .9, .5] }, c = { pid: '1', gid: 7, area, set: 'Jungle', d: 199906, tags: [] };
  const m = await maskOf(c); assert.deepEqual([m.w, m.h, m.data.length, Math.max(...m.data)], [w, h, w * h, 255]); assert.equal(await maskOf(c), m); assert.equal(await maskOf({ ...c, pid: '2' }), null); assert.deepEqual(asked, ['data/masks/7.json']);
  assert.equal(await maskOf({ ...c, pid: '3', gid: 9 }), null); assert.equal(await maskOf({ ...c, pid: '4', area: { ...area, subject: undefined } }), null); assert.equal(asked.length, 2);
  assert.equal(maskedAs({ ...c, area: { ...area, subject: 'foil' } }), 2); assert.ok(maskedAs(c) >= 1 && maskedAs(c) < 1.5); assert.ok(AREA.includes('masked'));
});
