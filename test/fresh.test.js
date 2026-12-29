// A tab that was open before an update of the site finds out and opens again (web/fresh.js). For that every page says which version it is, and data/version.json which one is the newest.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test'; import vm from 'node:vm';
import { pages, VERSION } from '../build/build.js';
const code = fs.readFileSync(new URL('../web/fresh.js', import.meta.url), 'utf8');

test('every page says its version, but not the want list, which keeps its own files', () => {
  assert.match(VERSION, /^[0-9a-f]{12}$/);
  for (const [f, html] of Object.entries(pages({ binders: [] }))) assert.equal(html.match(/<meta name="version" content="([^"]+)">/)?.[1], ['404.html', 'want.html'].includes(f) ? undefined : VERSION, f);
  assert.match(fs.readFileSync(new URL('../build/build.js', import.meta.url), 'utf8'), /write\('data\/version\.json', \{ v: VERSION \}\)/);
});
// The script with a page made up around it: see(…) hides or shows the tab, later(…) moves the clock.
function tab({ site = 'new', open = false, words = '', noted = null } = {}) {
  const on = {}, listen = (k, f) => (on[k] ??= []).push(f), saved = new Map(noted ? [['binder-fresh', noted]] : []), s = { asked: 0, loads: 0, files: [] }; let now = 1e12, seen = 'visible';
  const page = { document: { querySelector: q => q === 'meta[name=version]' ? { content: 'old' } : q === 'dialog[open]' && s.open ? {} : null, querySelectorAll: () => [{ href: 'https://x.org/web/app/main.js' }], addEventListener: listen, get visibilityState() { return seen; }, activeElement: null, fullscreenElement: null }, history: { state: null }, location: { reload() { s.loads++; }, origin: 'https://x.org', pathname: '/', search: '' }, performance: { getEntriesByType: () => [{ name: 'https://x.org/web/cover.css' }, { name: 'https://pictures.net/a.js' }, { name: 'https://x.org/data/all.json' }] },
    sessionStorage: { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) }, fetch: async u => { if (/version\.json$/.test(u)) { s.asked++; return { json: async () => ({ v: s.site }) }; } s.files.push(u); return { ok: true, arrayBuffer: async () => 0 }; }, Date: { now: () => now }, URL, addEventListener: listen };
  Object.assign(s, { site, open }); vm.runInNewContext(code.replaceAll('import.meta.url', '"https://x.org/web/fresh.js"'), page); if (words) for (const f of on.input) f({ target: { matches: () => true, isConnected: true, value: words } });
  const call = async (k, e = {}) => { for (const f of on[k] ?? []) f(e); await new Promise(r => setTimeout(r, 5)); }; return Object.assign(s, { later: m => { now += m * 60000; }, see: async x => { seen = x; await call('visibilitychange'); }, call });
}
test('it asks after five minutes, gets its own files anew and opens again once', async () => {
  const t = tab(); await t.see('hidden'); await t.see('visible'); assert.equal(t.asked, 0); t.later(6); await t.see('hidden'); await t.see('visible'); assert.equal(t.asked, 1); assert.equal(t.loads, 1); assert.deepEqual([...t.files].sort(), ['https://x.org/web/app/main.js', 'https://x.org/web/cover.css']);
  const same = tab({ site: 'old' }); same.later(6); await same.see('visible'); assert.deepEqual([same.asked, same.loads, same.files.length], [1, 0, 0]);
  const tried = tab({ noted: 'new' }); tried.later(6); await tried.see('visible'); assert.deepEqual([tried.asked, tried.loads], [1, 0], 'not again and again when the old page still comes');
});
test('nobody is interrupted', async () => {
  const card = tab({ open: true }); card.later(6); await card.see('visible'); assert.equal(card.loads, 0); card.open = false; await card.see('hidden'); assert.equal(card.loads, 1, 'later, when the tab is left');
  const words = tab({ words: 'pika' }); words.later(6); await words.see('visible'); await words.see('hidden'); assert.equal(words.loads, 0);
  const busy = tab(); busy.later(6); await busy.call('pointerdown'); assert.deepEqual([busy.asked, busy.loads], [1, 0]); let stopped = 0; const link = (href, more) => busy.call('click', { button: 0, target: { closest: () => ({ href, target: '', hasAttribute: () => false }) }, stopImmediatePropagation: () => { stopped++; }, ...more });
  await link('https://x.org/#all'); await link('https://tcgplayer.com/x'); await link('https://x.org/sets', { ctrlKey: true }); assert.equal(stopped, 0); await link('https://x.org/sets'); assert.equal(stopped, 1, 'the browser follows the link itself');
});
