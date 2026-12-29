// What only phones show is hidden everywhere else by its name. So nothing else in the app may have that name: a row of a card someone owns was called "got" like the counter in the phone's bar, and was gone from every list.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
const app = new URL('../web/app/', import.meta.url), read = f => readFileSync(new URL(f, app), 'utf8');

test('names that are hidden outside phones belong to one thing only', () => {
  const css = read('app.css'), l = css.match(/#app\[data-look=art\] :is\(([^)]*)\),#app\[data-look=art\] \.marker/)[1].split(','), code = readdirSync(app).filter(f => f.endsWith('.js')).map(read).join('\n'); assert.ok(l.length >= 4);
  for (const s of l) if (s.startsWith('.')) { const n = s.slice(1); assert.doesNotMatch(code, new RegExp(`classList\\.(add|toggle)\\([^)]*'${n}'`), `${s} is given to something later on`); assert.ok(code.split(new RegExp(`class="(?:[^"]* )?${n}[" $]`)).length - 1 >= 1, s); }
  assert.ok(!l.includes('.got'));
});
