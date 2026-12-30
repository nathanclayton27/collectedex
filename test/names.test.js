// Every id a style speaks of is somewhere in the pages or scripts. (A rename once turned #whose into #personse, and a question nobody could see kept a new sign-in from saving anything.)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.join(import.meta.dirname, '..'), files = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(path.join(d, f.name)) : [path.join(d, f.name)]);
test('no style is for an id that isn’t there', () => {
  const all = [...files('web'), ...files('build')], text = all.filter(f => /\.(html|js)$/.test(f)).map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n'), known = new Set(text.match(/[\w-]+/g)), odd = [];
  for (const f of all.filter(f => f.endsWith('.css'))) { const css = fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, ''); for (const [, id] of css.matchAll(/#([a-zA-Z][\w-]*)/g)) if (!/^([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(id) && !known.has(id)) odd.push(`${f}: #${id}`); }
  assert.deepEqual([...new Set(odd)], []);
});
