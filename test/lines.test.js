import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('a select box has room for the tails of g, y and p: it clips its text to the line', () => {
  const web = new URL('../web/', import.meta.url), low = []; let seen = 0;
  for (const f of fs.readdirSync(web, { recursive: true })) if (f.endsWith('.css')) for (const [, rule] of fs.readFileSync(new URL(f, web), 'utf8').matchAll(/select\{([^{}]*)/g)) { const line = rule.match(/font:[^;]*?\/([\d.]+)/)?.[1] ?? rule.match(/line-height:([\d.]+)/)?.[1]; if (line) { seen++; if (line < 1.3) low.push(`${f}: ${line}`); } }
  assert.deepEqual(low, []); assert.ok(seen >= 5, `only ${seen} found`);
});
