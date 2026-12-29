// The outlines for cards of new sets: reading a PNG, cutting along the colors, and that nothing depends on it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import zlib from 'node:zlib';
import { unpack } from '../build/masks.js';
import { findOutlines, outline, part, png } from '../build/outlines.js';

const chunk = (kind, data) => { const n = Buffer.alloc(4); n.writeUInt32BE(data.length); return Buffer.concat([n, Buffer.from(kind, 'latin1'), data, Buffer.alloc(4)]); };
const file = (w, h, type, slow, raw, palette) => { const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, type, 0, 0, slow], 8); return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), ...(palette ? [chunk('PLTE', Buffer.from(palette))] : []), chunk('IDAT', zlib.deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]); };
// A red disc on blue.
const W = 240, H = 330, inside = (x, y) => Math.hypot(x - 120, y - 95) < 45, picture = () => { const raw = []; for (let y = 0; y < H; y++) { raw.push(0); for (let x = 0; x < W; x++) raw.push(...(inside(x, y) ? [220, 40 + (x + y) % 9, 30] : [30, 60 + (x * 7 + y) % 9, 200])); } return file(W, H, 2, 0, raw); };
// Stands in for the model: it knows red when it sees it, but only roughly where.
const model = (x, h, w) => { const n = h * w, y = new Float32Array(n); for (let i = 0; i < n; i++) { const v = Math.floor(i / w), u = i % w, near = (a, b) => x[(Math.min(h - 1, Math.max(0, a)) * w) + Math.min(w - 1, Math.max(0, b))] > 0; y[i] = near(v, u) && near(v - 9, u) && near(v + 9, u) ? .98 : .01; } return y; };

test('a PNG gives its colors, in one go or from coarse to fine', () => {
  assert.deepEqual([...png(file(2, 2, 2, 0, [0, 1, 2, 3, 4, 5, 6, 2, 1, 1, 1, 1, 1, 1])).rgb], [1, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([...png(file(2, 2, 3, 1, [0, 0, 0, 1, 0, 2, 0], [9, 9, 9, 7, 7, 7, 5, 5, 5])).rgb], [9, 9, 9, 7, 7, 7, 5, 5, 5, 9, 9, 9]);
  assert.throws(() => png(Buffer.from('<html>'.repeat(20)))); assert.deepEqual([...part({ w: 2, h: 1, rgb: Uint8Array.of(0, 0, 0, 100, 100, 100) }, [0, 0, 1, 1], 1, 1)], [50, 50, 50]);
});
test('the outline follows the colors', () => {
  const box = [.1, .1, .9, .5], { text, area } = outline(model, png(picture()), box); assert.ok(Math.abs(area - Math.PI * 45 ** 2 / (W * .8 * H * .4)) < .02, `${area}`); assert.match(text, /^W/);
  const a = unpack(text); let wrong = 0; for (let y = 0; y < 128; y++) for (let x = 0; x < 192; x++) wrong += a[y * 192 + x] !== +inside((.1 + .8 * (x + .5) / 192) * W, (.1 + .4 * (y + .5) / 128) * H); assert.ok(wrong < 180, `${wrong} of 24576`);
});
test('only new cards without an outline are looked at, once', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outlines-')), now = new Date('2027-02-10'), asked = [], card = (pid, o) => ({ id: `${pid}-h`, pid, gid: 1, name: 'Mew', set: 'Some New Set', d: 202701, type: 'Holo Rare', variant: '', sp: [151], img: `https://assets.tcgdex.net/en/me/me09/${pid}`, ...o });
  const pockets = [card(1), card(2), card(3, { d: 202001 }), card(4, { img: null }), card(5, { id: '5-n', type: 'Common' })], go = o => findOutlines({ pockets, masks: { 2: 'wAB' }, dir, now, pause: 0, log: () => {}, model: async () => model, picture: async u => { asked.push(u); return picture(); }, ...o });
  const found = await go(); assert.deepEqual(Object.keys(found), ['1']); assert.match(found[1], /^W/); assert.deepEqual(asked, ['https://assets.tcgdex.net/en/me/me09/1/high.png']);
  assert.deepEqual(await go(), found); assert.equal(asked.length, 1); assert.deepEqual(await go({ masks: { 1: 'wCD', 2: 'wAB' } }), {}, 'site/masks.json comes first');
  fs.rmSync(dir, { recursive: true });
});
test('without the model or the pictures the build goes on', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outlines-')), said = [], pockets = [{ id: '1-h', pid: 1, gid: 1, name: 'Mew', set: 'Some New Set', d: 202701, type: 'Holo Rare', variant: '', sp: [151], img: 'https://assets.tcgdex.net/en/me/me09/1' }], o = { pockets, masks: {}, dir, now: new Date('2027-02-10'), pause: 0, log: x => said.push(x) };
  assert.deepEqual(await findOutlines({ ...o, model: async () => { throw new Error('HTTP 404'); } }), {}); assert.deepEqual(await findOutlines({ ...o, model: async () => model, picture: async () => { throw new Error('HTTP 503'); } }), {});
  assert.match(said.join(), /HTTP 404.*HTTP 503/s); assert.ok(!fs.existsSync(path.join(dir, 'outlines.json')), 'it tries again the next day'); fs.rmSync(dir, { recursive: true });
});

test('an empty entry in masks.json keeps an outline away for good', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'outlines-')); fs.writeFileSync(path.join(dir, 'outlines.json'), JSON.stringify({ 7: ['a.webp', 'wAB'], 8: ['b.webp', 'wCD'] }));
  assert.deepEqual(await findOutlines({ pockets: [], masks: { 7: '' }, dir, log: () => {} }), { 8: 'wCD' }); fs.rmSync(dir, { recursive: true });
});
