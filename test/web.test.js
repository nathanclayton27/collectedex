// The browser's files have no build step that would find a slip, so this does: every file can be read, and everything imported exists.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WEB = path.join(import.meta.dirname, '../web'), files = ['', 'app', 'games'].flatMap(d => fs.readdirSync(path.join(WEB, d)).filter(f => f.endsWith('.js')).map(f => path.join(WEB, d, f)));
const read = f => fs.readFileSync(f, 'utf8');

test('every file is valid', () => {
  for (const f of files) { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); }
});
test('everything imported is exported', () => {
  const names = f => { const t = read(f), out = new Set([...t.matchAll(/^export (?:async )?(?:function\*?|class|const|let) ([\w$]+)/gm)].map(m => m[1])); for (const m of t.matchAll(/^export (?:const|let) ([^\n]*)/gm)) for (const x of m[1].matchAll(/(?:^|, )([\w$]+) =/g)) out.add(x[1]); for (const m of t.matchAll(/^export \{([^}]*)\}/gm)) for (const x of m[1].split(',')) out.add(x.trim().split(/ as /).pop()); return out; };
  for (const f of files) for (const [, list, from] of read(f).matchAll(/^import \{([^}]*)\} from '(\.[^']*)';/gm)) {
    const to = path.join(path.dirname(f), from); assert.ok(fs.existsSync(to), `${path.basename(f)} imports ${from}`);
    const there = names(to); for (const x of list.split(',').map(s => s.trim().split(' as ')[0]).filter(Boolean)) assert.ok(there.has(x), `${path.basename(f)}: ${x} from ${from}`);
  }
});
test('the pages name only files that exist', () => {
  for (const page of fs.readdirSync(WEB).filter(f => f.endsWith('.html'))) for (const [, u] of read(path.join(WEB, page)).matchAll(/(?:href|src)="web\/([^"]+)"/g)) assert.ok(fs.existsSync(path.join(WEB, u.split('?')[0])), `${page}: ${u}`);
});
