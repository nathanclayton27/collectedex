// The binders several people fill, and how often a browser saves. Both are checked against the database's own scripts (supabase/), which aren't in the public project: these tests run where the scripts are.
import { existsSync } from 'node:fs';
import { test } from 'node:test';
for (const [script, file] of [['shared.sql', './ours.base.js'], ['savelimit.sql', './often.base.js'], ['results.sql', './results.base.js']]) if (existsSync(new URL(`../supabase/${script}`, import.meta.url))) await import(file); else test(`${script} isn't here`, { skip: true }, () => {});
