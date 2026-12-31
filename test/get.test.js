// How the site gets its own files (web/get.js): again when the line lost one, and not when that can't help. And the first script of every page (build/again.js).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import { AGAIN } from '../build/again.js';
import { pages } from '../build/build.js';
import { getFile, lazy } from '../web/get.js';

const web = new URL('../web/', import.meta.url), gone = () => { throw new TypeError('Failed to fetch'); }, good = () => ({ ok: true, json: async () => 7 }), is = status => () => ({ ok: false, status });
// The clock runs by itself, so nobody waits for the pauses.
async function hurry(p) { let over = false; const end = p.then(v => { over = true; return v; }, e => { over = true; throw e; }); end.catch(() => {}); while (!over) { mock.timers.runAll(); await new Promise(r => setImmediate(r)); } return end; }
async function asks(answers) { const was = globalThis.fetch; let n = 0; globalThis.fetch = async () => answers[Math.min(n++, answers.length - 1)](); mock.timers.enable({ apis: ['setTimeout'] }); try { return [await hurry(getFile('x.json', r => r.json())).catch(e => e.message), n]; } finally { mock.timers.reset(); globalThis.fetch = was; } }

test('a file the line lost is asked for again, twice at most', async () => {
  assert.deepEqual(await asks([good]), [7, 1]); assert.deepEqual(await asks([gone, good]), [7, 2]); assert.deepEqual(await asks([gone, is(503), good]), [7, 3]);
  assert.deepEqual(await asks([gone]), ['Failed to fetch', 3]); assert.deepEqual(await asks([() => ({ ok: true, json: async () => gone() }), good]), [7, 2], 'lost halfway');
});
test('not one that isn’t there, that isn’t what it should be, or that took too long', async () => {
  assert.deepEqual(await asks([is(404), good]), ['x.json: HTTP 404', 1]); assert.equal((await asks([() => ({ ok: true, json: async () => JSON.parse('<html>') }), good]))[1], 1);
  assert.equal((await asks([() => { throw new DOMException('late', 'TimeoutError'); }, good]))[1], 1);
});
test('a part is asked for twice; the second press that finds nothing loads the page again', async () => {
  let n = 0, loads = 0; globalThis.location = { reload() { loads++; } }; mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const some = () => { if (++n < 2) gone(); return 'here'; }, never = async () => gone(), other = async () => { gone(); };
    assert.equal(await hurry(lazy(some)), 'here'); assert.equal(n, 2);
    await assert.rejects(hurry(lazy(never, true))); assert.equal(loads, 0); await assert.rejects(hurry(lazy(never, true))); assert.equal(loads, 1);
    await assert.rejects(hurry(lazy(other))); await assert.rejects(hurry(lazy(other))); assert.equal(loads, 1, 'nobody pressed anything');
  } finally { mock.timers.reset(); delete globalThis.location; }
});
test('nothing of the site is asked for only once', () => {
  for (const d of ['', 'app/', 'games/']) for (const f of readdirSync(new URL(d, web))) if (f.endsWith('.js') && !['get.js', 'fresh.js', 'sync.js', 'results.js' /* it tries again the next time a game is open */].includes(f)) {
    const t = readFileSync(new URL(d + f, web), 'utf8').replace(/^\s*\/\/.*$/gm, ''); assert.deepEqual([...t.matchAll(/(?<!lazy\(\(\) => )(?<![.\w])(?:fetch|import)\((?!FRESH|new URL\('\.\/icons).{0,40}/g)].map(m => m[0]), [], `${d}${f}`);
    assert.doesNotMatch(t, /createElement\('link'\)(?!.*(canonical|modulepreload))/, `${d}${f}: style() in get.js`);
  }
});
test('every page with scripts has the first script, before them', () => {
  const all = pages(); let n = 0; for (const [f, html] of Object.entries(all)) { const first = html.search(/<script type="module"/); if (first < 0 || /about|privacy|404/.test(f)) { assert.ok(!html.includes('binder-again'), f); continue; } n++; assert.equal(html.split(AGAIN).length, 2, f); assert.ok(html.indexOf(AGAIN) < first, f); }
  assert.ok(n >= 10, String(n)); assert.doesNotThrow(() => new Function(AGAIN.replace(/<\/?script>/g, ''))); assert.doesNotMatch(AGAIN, /=>|\b(const|let)\b|`/, 'old browsers read it too');
});
