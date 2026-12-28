// The shelf on My collection: how large the spines are, which part of a card's art they show, and what's kept of someone's choice.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { boards, busiest, framed, PART, shade, strip, upright } from '../web/shelf.js';

const spine = (pages, cols = 3, rows = 3) => ({ pages, cols, rows }), HIGH = 1.3968;

test('a strip of the art is filled, wherever the picture is moved to', () => {
  for (const c of [{ tags: ['full-art'] }, { area: { kind: 'box', box: [.09, .12, .91, .48] } }, {}]) for (const [wide, high] of [[330, 60], [880, 396], [264, 104], [300, 330]]) for (const y of [undefined, 0, .5, 1, 7]) {
    const f = framed(c), a = strip(f, wide, high, y), h = a.w * HIGH, near = 1e-6;
    assert.ok(-a.x >= f.l * a.w - near && -a.x + wide <= f.r * a.w + near, 'the card’s edge would show at a side');
    assert.ok(-a.y >= f.t * h - near && -a.y + high <= f.b * h + near, 'the card’s frame or text would show above or below');
  }
});
test('the slider goes from the top of the art to its end', () => { const f = framed({ tags: ['full-art'] }), a = strip(f, 880, 396, 0), z = strip(f, 880, 396, 1); assert.ok(Math.abs(-a.y - f.t * a.w * HIGH) < 1e-6); assert.ok(Math.abs(-z.y + 396 - f.b * z.w * HIGH) < 1e-6); });
test('where all of the art shows from top to bottom, the slider goes from left to right', () => { const f = framed({ tags: ['full-art'] }), a = strip(f, 200, 300, 0), z = strip(f, 200, 300, 1), m = strip(f, 200, 300); assert.ok(Math.abs(-a.x - f.l * a.w) < 1e-6); assert.ok(Math.abs(-z.x + 200 - f.r * z.w) < 1e-6); assert.ok(Math.abs(m.x - (a.x + z.x) / 2) < 1e-6 && m.at === .5 && a.y === z.y); });
test('a full art gives its picture, not its attacks', () => { assert.ok(framed({ tags: ['alt-art'] }).b < .7); assert.deepEqual(framed({ area: { box: [.1, .1, .9, .5] } }), { l: .1, t: .1, r: .9, b: .5, at: .4 }); });

test('upright on a spine: the art from its top down to where the name begins, and never past the card’s sides', () => {
  for (const c of [{ tags: ['full-art'] }, { area: { kind: 'box', box: [.09, .12, .91, .48] } }]) for (const [wide, high] of [[46, 232], [60, 290], [104, 244], [156, 293], [156, 195]]) for (const mid of [0, .2, .5, .97, 1]) {
    const f = framed(c), a = upright(c, wide, high, mid), h = a.w * HIGH, near = 1e-6; assert.ok(Math.abs(-a.y - f.t * h) < near); assert.ok(-a.y + high * PART <= f.b * h + near, 'text below the art would show');
    assert.ok(-a.x >= f.l * a.w - near && -a.x + wide <= f.r * a.w + near, 'the card’s edge would show'); if (mid === .5) assert.ok(Math.abs(-a.x + wide / 2 - (f.l + f.r) / 2 * a.w) < 1e-6);
  }
});
test('for a card nobody has looked at, the part with the most going on', () => {
  const w = 48, h = 40, px = new Uint8ClampedArray(w * h * 4).fill(120), put = (from, to, top, end) => { for (let y = top; y < end; y++) for (let x = from; x < to; x++) px.fill((x + y) % 2 ? 255 : 0, (y * w + x) * 4, (y * w + x) * 4 + 3); };
  assert.ok(Math.abs(busiest(px, w, h, .25) - .5) < .06, 'the middle when there’s nothing'); put(30, 38, 12, 20); assert.ok(Math.abs(busiest(px, w, h, .25) - 34 / 48) < .1); put(4, 12, 34, 40); assert.ok(Math.abs(busiest(px, w, h, .25) - 34 / 48) < .1, 'what’s at the foot of the picture counts for little');
});

test('every spine stands on a board, in order, and none is wider than its board', () => {
  for (const width of [320, 378, 700, 1247]) for (const n of [1, 2, 5, 10, 23, 40]) {
    const all = Array.from({ length: n }, (_, i) => ({ ...spine(5 + i * 13 % 90, ...[[2, 2], [3, 3], [4, 3]][i % 3]), i })), rows = boards(all, width, 330);
    assert.deepEqual(rows.flat().map(s => s.i), all.map(s => s.i)); for (const r of rows) assert.ok(r.length && r.reduce((a, s) => a + s.w + 4, -4) <= width, `${n} on ${width}`);
    if (rows.length > 1) assert.ok(rows.at(-1).length > 1 || rows.at(-2).length <= 2, `one alone: ${n} on ${width}`);
  }
});
test('as tall as their pages, as thick as they have many', () => {
  const [[a, b, c, d]] = boards([spine(20, 2, 2), spine(20, 3, 3), spine(20, 4, 3), spine(80, 3, 3)], 1200, 330); assert.ok(a.h < b.h && b.h < c.h && b.h === d.h); assert.ok(b.w < d.w);
});
test('few spines are larger, but not without end', () => { const w = (n, width) => boards(Array.from({ length: n }, () => spine(30)), width, 330)[0][0]; assert.ok(w(4, 1200).w > w(18, 1200).w); assert.ok(w(1, 1200).w <= 156); assert.ok(w(1, 1200).h <= 396); });

test('a cover takes the color of its art', () => {
  const px = (...l) => Uint8ClampedArray.from(l.flatMap(([n, r, g, b]) => Array.from({ length: n }, () => [r, g, b, 255]).flat())), hue = c => +/hsl\((\d+)/.exec(c[0])[1];
  assert.ok(hue(shade(px([150, 128, 128, 128], [40, 220, 60, 30]))) < 20, 'gray counts for nothing'); assert.ok(Math.abs(hue(shade(px([90, 40, 90, 220], [20, 200, 180, 170]))) - 223) < 12); assert.match(shade(px([192, 90, 90, 90]))[0], /^hsl\(220 12%/);
  const red = hue(shade(px([50, 220, 30, 60], [50, 220, 60, 30]))); assert.ok(red < 12 || red > 348, 'two reds on both sides of 0 stay red');
});

test('an account keeps the choice, and nothing else under that name', () => {
  const [, re] = /shelf: v => typeof v === 'string' && (\/.+?\/)\.test\(v\)/.exec(fs.readFileSync(new URL('../web/account.js', import.meta.url), 'utf8')), fits = new RegExp(re.slice(1, -1));
  for (const v of ['own', 'one:543954-r@temporal-forces:30', 'one:543954-1h@151:', 'own:42-n@base-set:100', 'one::']) assert.ok(fits.test(v), v);
  for (const v of ['', 'two', 'one:<b>:1', 'one:a:1000', 'own"', `one:${'a'.repeat(200)}:1`]) assert.ok(!fits.test(v), v);
});
test('no line of text over the art shows at the top of a spine', () => {
  const box = { kind: 'window', box: [.069, .094, .932, .501] }, top = (tags, d, area) => framed({ tags, d, area }).t; assert.equal(top([], 200101, box), .094); assert.equal(top([], 200912, box), .124, '“Evolves from”'); assert.equal(top(['lv-x'], 200905, box), .15);
  assert.ok(top(['full-art', 'ex'], 202405) >= .165, 'the rule of a Tera Pokémon'); assert.ok(top(['full-art', 'tool'], 202011) >= .2); assert.ok(top(['full-art', 'supporter', 'trainer'], 201502) > top(['full-art', 'supporter', 'trainer'], 201902)); assert.ok(top(['full-art', 'supporter', 'trainer', 'tag-team'], 201911) >= .17);
});
