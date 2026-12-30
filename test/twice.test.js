// No page has the same id twice: a button would find the wrong one ("Make a link" on Profile once took the name from the person at the top instead of the field).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const web = path.join(import.meta.dirname, '..', 'web'), pages = fs.readdirSync(web, { recursive: true }).filter(f => f.endsWith('.html'));
const twice = html => { const seen = new Set(), out = new Set(); for (const [, id] of html.replace(/<(script|style|template)\b[^>]*>.*?<\/\1>/gs, '').matchAll(/<[a-z][^>]*?\sid="([^"$]+)"/g)) seen.has(id) ? out.add(id) : seen.add(id); return [...out]; };
test('every id stands once on its page', () => { assert.ok(pages.length > 20); for (const f of pages) assert.deepEqual(twice(fs.readFileSync(path.join(web, f), 'utf8')), [], f); });
test('the check finds one that stands twice', () => { assert.deepEqual(twice('<p id="a"></p><b class="x" id="b"></b><i id="a"></i><script>"<p id=\\"b\\">"</script>'), ['a']); });
