// `zoom` has no effect in Firefox on sizes that come from a container (cqw, cqh): a name on the first page came out a third too large there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const WEB = path.join(import.meta.dirname, '..', 'web'), ALLOWED = { 'cover.css': 1 }; // the spine on the shelf: its sizes are in pixels

test('nothing gets its size from zoom', () => {
  for (const f of fs.readdirSync(WEB, { recursive: true }).filter(x => x.endsWith('.css'))) assert.equal(fs.readFileSync(path.join(WEB, f), 'utf8').match(/[{;\s]zoom\s*:/g)?.length ?? 0, ALLOWED[f] ?? 0, `${f}: use a factor in the size itself, like --k for .plate h2`);
});
