// The pages next to the binders: what's asked for ahead is what their scripts really need, no more and no less.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test'; import { early, pages, scriptsOf } from '../build/build.js';
const root = path.join(import.meta.dirname, '..'), all = pages({ cloud: {} });
test('every script of a page is asked for at once, each one once, and the page’s own isn’t', () => {
  for (const f of ['collection.html', 'most-expensive-master-sets.html', 'plan.html', 'trade.html', 'want.html', 'case.html', 'wall.html', 'foils.html', 'visit.html']) {
    const entry = all[f].match(/<script type="module" src="([^"]+)"/)[1], l = [...all[f].matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]); assert.ok(l.length > 2, `${f}: ${l.length}`); assert.equal(new Set(l).size, l.length); assert.ok(!l.includes(entry)); assert.deepEqual(l, scriptsOf(entry));
    for (const s of l) { assert.ok(fs.existsSync(path.join(root, s)), `${f} asks for ${s}`); const name = path.posix.basename(s); assert.ok([entry, ...l].some(x => x !== s && new RegExp(`(from|import) '[^']*/${name.replace('.', '\\.')}'`).test(fs.readFileSync(path.join(root, x), 'utf8'))), `${s} isn’t needed by any of them`); }
    assert.ok(all[f].indexOf('modulepreload') < all[f].indexOf('</head>'));
  }
});
test('the data a page starts with: what’s asked for ahead is what its script asks for', () => {
  for (const f of ['collection', 'foils']) { const l = [...all[`${f}.html`].match(/\[("data[^\]]+)\]|href="(data\/[^"]+)"/)[0].matchAll(/data\/[\w-]+\.json/g)].map(m => m[0]), code = fs.readFileSync(path.join(root, `web/${f}.js`), 'utf8'); assert.ok(l.length); for (const u of l) { assert.ok(code.includes(`'${u}'`), u); } }
  assert.match(all['collection.html'], /if\(\(localStorage\.getItem\('binder-have'\)\|\|'\[\]'\)!=='\[\]'\)/, 'nothing for someone without cards');
});
test('pages without a script, and the front page with a list of its own, stay as they are', () => { for (const f of ['about.html', 'privacy.html', '404.html']) assert.deepEqual([...all[f].matchAll(/modulepreload" href="([^"]+)"/g)].map(m => m[1]).filter(u => !['web/get.js', 'web/keepplace.js'].includes(u)), [], f); assert.equal(early(all['index.html'], 'index.html'), all['index.html']); });
