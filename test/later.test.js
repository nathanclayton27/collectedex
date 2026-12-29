// What the front page fetches before it opens: every script it starts with, and none of those that draw foils and the pages in 3D.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ahead, scriptsOf } from '../build/build.js';
const entries = [...readFileSync(new URL('../web/index.html', import.meta.url), 'utf8').matchAll(/<script type="module" src="([^"]+)"/g)].map(m => m[1]), first = new Set(entries.flatMap(f => [f, ...scriptsOf(f)]));

test('every script the app starts with is fetched early, and nothing else', () => { const l = [...ahead([]).matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]); assert.deepEqual([...l].sort(), [...first].sort()); assert.ok(l.length > 25); });
test('foils and 3D come later, all their files at once', () => {
  const later = ['web/app/glass.js', 'web/app/foilfx.js'], all = [...new Set(later.flatMap(f => [f, ...scriptsOf(f)]))].filter(f => !first.has(f)).map(f => f.replace('web/app/', '')).sort(), text = readFileSync(new URL('../web/app/later.js', import.meta.url), 'utf8'), list = [...text.match(/FILES = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual([...list].sort(), all); for (const f of later) assert.ok(!first.has(f), f);
});
