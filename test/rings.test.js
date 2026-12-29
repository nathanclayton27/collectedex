// The binder's rings (rings.js): a page's holes stay on them all the way around, and CSS, the 3D view and the picture agree on where and how large everything is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AT, behind, COS, cutAt, EYE, onRing, shape, sheet, SIN, slide, SPINE } from '../web/app/rings.js';
import { bendAt } from '../web/app/bend.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), css = read('web/app/app.css'), glass = read('web/app/glass.js'), SIZES = [[455, 620, true], [500, 680, true], [700, 640, true], [382, 509, false], [352, 470, false], [150, 210, false], [620, 830, false]];

// Is a point of the ring's own surface, in parts of its size, on the ring? The nearest place of its curve, tried in fine steps.
const curve = Array.from({ length: 2001 }, (_, i) => cutAt(i / 2000 * Math.PI)), away = (x, h) => Math.min(...curve.map(p => Math.hypot(p.x - x, p.h - h)));

test('the holes of a bending page stay on the rings all the way around', () => {
  for (const [w, h, two] of SIZES) { const s = shape(w, h, two), long = w + s.gap;
    for (let i = 0; i <= 200; i++) { const [a, z] = bendAt(i / 200), k = z - a, th = a + k * s.R / long, { by } = onRing(s, a, z, long), x = Math.abs(k) < .002 ? s.R * Math.cos(a) : long / k * (Math.sin(th) - Math.sin(a)), up = Math.abs(k) < .002 ? s.R * Math.sin(a) : long / k * (Math.cos(a) - Math.cos(th));
      const X = x + by[0], Y = by[1], Z = up + by[2]; assert.ok(Math.abs(Y * COS - Z * SIN) < .3, `on the surface the ring lies on, ${w} wide at ${i / 200}: ${Y}, ${Z}`); assert.ok(away(X / s.R, (Y * SIN + Z * COS) / s.R) * s.R < .3, `on the ring, ${w} wide at ${i / 200}`); } }
});
test('the stiff page without 3D shows its holes at the same places of the screen as the ring is drawn', () => {
  for (const [w, h, two] of SIZES) { const s = shape(w, h, two); for (let i = 1; i < 100; i++) { const a = i / 100 * Math.PI, by = slide(s, a, [s.R * Math.cos(a), s.R * Math.sin(a)], true), p = cutAt(a);
    for (const q of AT) { const z = s.R * Math.sin(a) + by[2], k = EYE / (EYE - z), x = (s.R * Math.cos(a) + by[0]) * k, y = (q * h + by[1]) * k, K = EYE / (EYE - p.h * s.R * COS), X = (p.x * s.R + s.off) * K - s.off, Y = (q * h + p.h * s.R * SIN) * K; assert.ok(Math.hypot(x - X, y - Y) < .05, `${w} wide at ${i / 100}: ${x - X}, ${y - Y}`); } } }
});
test('a page that lies hasn’t moved, and none jumps on its way', () => {
  for (const [w, h, two] of SIZES) { const s = shape(w, h, two), long = w + s.gap; let last = null; for (const flat of [true, false]) { last = null; for (let i = 0; i <= 2000; i++) { const u = i / 2000, a = u * Math.PI, by = flat ? slide(s, a, [s.R * Math.cos(a), s.R * Math.sin(a)], true) : onRing(s, ...bendAt(u), long).by; if (i === 0 || i === 2000) assert.ok(Math.hypot(...by) < .1, `${w}: ${by}`); if (last) assert.ok(Math.hypot(...by.map((v, k) => v - last[k])) < .6, `${w} at ${u}`); last = by; } } }
});
test('the parts before and behind the page: always a clean outline, on the side of the hole', () => {
  for (const [w, h, two] of SIZES) { const s = shape(w, h, two); for (let i = 1; i < 60; i++) { const d = behind(s, i / 60 * Math.PI); assert.ok(d.startsWith('M') && !/NaN|undefined|Infinity/.test(d)); assert.equal(d.split('Z').length - 1, 3); } }
});
test('the picture is complete, small, and needs no other file', () => {
  for (const [w, h, two] of SIZES) { const d = sheet(shape(w, h, two), 2, 300, 1400, [.25, .5]); assert.ok(!/NaN|undefined|Infinity|url\((?!#)|href/.test(d), 'no broken numbers, no files'); assert.ok(d.length < 60000, `${d.length}`); assert.equal(d.split('<svg').length - 1, 5); assert.equal(d.split('</svg>').length - 1, 5); }
});
test('CSS, the 3D view and the picture have the same measures', () => {
  assert.ok(css.includes(`--spine:${SPINE}px`)); assert.match(css, /--r:min\(10px,1\.6cqw\);--at:min\(34px,5\.2%\)/); assert.match(css, /0 50%\/100% 36%/); for (const s of [[455, 1, true], [900, 1, true], [382, 1, false]].map(x => shape(...x))) { assert.ok(Math.abs(s.hole / 2 - Math.min(10, .016 * s.w)) < 1e-9); assert.ok(Math.abs(s.m - Math.min(34, .052 * s.w)) < 1e-9); assert.equal(s.R, s.gap + s.m); }
  // Tiles of 36%, centred: the holes at 14, 50 and 86%, as in AT.
  assert.deepEqual(AT.map(q => +(.5 - q).toFixed(2)), [.14, .5, .86]); assert.ok(glass.includes('gap: s.gap') && glass.includes('hole: s.hole, holeAt: s.m')); assert.ok(css.includes('7%,#fff0 calc(7% + 1px)') && glass.includes('size.x * .07'));
});
test('no card lies under a hole: the pockets begin past it, on computers and on phones', () => {
  const wide = +css.match(/\.page \.grid\{inset:3\.2% 3% 3\.2% ([\d.]+)%/)[1], phone = +read('web/phone.css').match(/\.page \.grid\{inset:2\.6% 2% 2\.6% ([\d.]+)%/)[1];
  for (const w of [150, 320, 382, 455, 560, 800]) { const s = shape(w, 1, true), edge = (s.m + s.hole / 2) / w * 100; assert.ok(edge < phone && edge < wide, `${w}: ${edge}`); }
  assert.ok((100 - 2 - phone) / (100 - 2 - 6.6) > .99, 'cards on phones at most 1% narrower');
});
