// What only phones have (web/phone.js, web/phone.css): figures that stand in two places, and buttons that press others.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), asked = [];
let small = true; const media = q => { const m = { media: q, get matches() { return small; } }; asked.push(q); return m; };
Object.assign(globalThis, { document: { querySelector: () => null, querySelectorAll: () => [] }, matchMedia: media, localStorage: { getItem: () => null, setItem() {} } });
const { flicked, inPocket } = await import('../web/app/base.js'), { wordsFor } = await import('../web/app/symbols.js');

test('a swipe brings the next card, a finger that plays with the light doesn’t', () => {
  assert.ok(flicked(-160, 8, 120), 'a flick'); assert.ok(flicked(70, 10, 200, 70), 'to the other side as well'); assert.ok(!flicked(-160, 8, 420), 'a slower one on a computer’s screen isn’t');
  assert.ok(flicked(-160, 8, 420, 160), 'on a phone it is'); assert.ok(!flicked(-70, 8, 420, 70), 'if it goes a good way'); assert.ok(!flicked(-120, 8, 420, 190), 'and doesn’t come back'); assert.ok(!flicked(-160, 8, 600, 160), 'and isn’t slow: that moves the light');
  assert.ok(!flicked(-90, 60, 120, 90), 'up or down is something else'); assert.ok(!flicked(2, 1, 80, 2), 'a tap is none');
});

test('a card has the same size in its pocket everywhere: in the stylesheets, flat and in 3D', () => {
  const css = read('web/phone.css'), app = read('web/app/app.css'); small = true;
  assert.deepEqual(inPocket().map(x => +(x * 100).toFixed(1)), css.match(/\.pocket img,[^{]*\{width:([\d.]+)%;max-height:([\d.]+)%\}/).slice(1).map(Number)); small = false;
  assert.deepEqual(inPocket().map(x => Math.round(x * 100)), app.match(/\.pocket\.lack::after\{[^}]*width:(\d+)%;max-height:(\d+)%/).slice(1).map(Number));
});

test('the stylesheet for phones is read by narrow windows only, with the widths the scripts use', () => {
  const link = read('web/index.html').match(/<link[^>]*phone\.css[^>]*>/)?.[0]; assert.match(link, /media="\(max-width:619px\)"/); assert.ok(read('web/index.html').indexOf('phone.css') > read('web/index.html').indexOf('app/app.css'), 'after the one it changes');
  assert.ok(asked.includes('(max-width: 559px)') && asked.includes('(max-width: 619px)')); const css = read('web/phone.css'), wide = [...css.matchAll(/@media[^{]*max-width:(\d+)px/g)].map(m => +m[1]); assert.deepEqual([...new Set(wide)].filter(x => x > 400).sort(), [559, 619]);
});

test('every button in the options that presses another one finds it in the binder’s bars', () => {
  const js = read('web/phone.js'), rest = read('web/app/engine.js') + read('web/app/look.js') + read('web/app/base.js') + read('web/app/hidden.js'), all = [...new Set([...js.matchAll(/data-press="([^"$]+)"/g), ...js.matchAll(/act\('\w+', '[^']+', '([^']+)'\)/g)].map(m => m[1]))];
  assert.ok(all.length >= 7, all.join(' ')); for (const q of all) { const name = q.match(/\[(data-\w+)/)[1]; assert.ok(new RegExp(`<button[^>]*${name}[ ="]`).test(rest) || rest.includes(`${name}=`) || rest.includes(`${name} `) || rest.includes(`${name}>`), `${q} is somewhere`); }
});

test('the symbols come with their meaning, in the legend’s order', () => {
  const l = wordsFor(['reverse', 'first']); assert.ok(l.every(x => x.length === 3 && x[1] && x[2])); assert.deepEqual(wordsFor([]), []);
});
