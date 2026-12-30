import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs';
import { USED, using } from '../web/used.js'; import { pages } from '../build/build.js';
const at = new URL('../web/', import.meta.url), texts = [...readdirSync(at), ...readdirSync(new URL('app/', at)).map(f => 'app/' + f)].filter(f => /\.(js|html)$/.test(f) && f !== 'used.js').map(f => readFileSync(new URL(f, at), 'utf8')).join('\n') + readFileSync(new URL('../build/bar.js', import.meta.url), 'utf8');
test('every feature that is counted is still there', () => {
  for (const [name, where] of USED) for (const one of where.split(',')) for (const [, id, cls, attr] of one.replace(/\[href[^\]]*\]|\[type=[^\]]*\]/g, '').matchAll(/#([\w-]+)|\.([\w-]+)|\[(data-[\w-]+)/g)) {
    const there = id ? new RegExp(`id="${id}"|id: '${id}'|\\.id = '${id}'`) : cls ? new RegExp(`class="[^"]*\\b${cls}\\b|'${cls}'|\\b${cls} `) : new RegExp(attr.replace('data-', '').includes('-') ? attr : `${attr}|dataset\\.${attr.slice(5)}\\b`); assert.match(texts, there, `${name}: ${one}`);
  }
  assert.equal(new Set(USED.map(u => u[0])).size, USED.length, 'every name once');
});
test('only a name from the list goes out, once per visit', () => {
  const kept = new Map(), sent = []; globalThis.sessionStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; globalThis.visit = (...a) => sent.push(a);
  using('Search'); using('Search'); using('Open a card'); assert.deepEqual(sent, [['Search', true], ['Open a card', true]]); kept.set('binder-used', '{"x":1}'); using('Pin a binder'); assert.equal(sent.length, 2, 'damaged: nothing rather than again and again');
  for (const [name] of USED) assert.match(name, /^[A-Z][\w :’-]+$/, 'names look like words, not like addresses'); delete globalThis.visit; delete globalThis.sessionStorage;
});
test('no count with the switch off or when a browser asks not to be tracked', () => {
  const code = pages({})['about.html'].match(/<script>(window\.visit = [\s\S]*?)visit\('\/about'\);/)?.[1]; assert.ok(code);
  const run = ({ off, gpc, dnt } = {}, ...a) => { const sent = [], window = {}; new Function('window', 'navigator', 'localStorage', 'location', 'document', 'screen', 'fetch', code)(window, { userAgent: 'Firefox', globalPrivacyControl: gpc, doNotTrack: dnt }, { getItem: k => k === 'binder-count' && off ? 'false' : null }, { hostname: 'example.com', origin: 'https://example.com' }, { referrer: '', title: 'T' }, { width: 412 }, async u => { sent.push(new URL(u)); }); window.visit(...a); return sent; };
  const [u] = run({}, 'Search', true); assert.deepEqual([...u.searchParams.keys()].sort(), ['e', 'p', 'rnd', 's', 't']); assert.equal(u.searchParams.get('p'), 'Search'); assert.equal(u.searchParams.get('e'), 'true');
  const [v] = run({}, '/about'); assert.equal(v.searchParams.get('e'), null); assert.equal(v.searchParams.get('p'), '/about');
  for (const no of [{ off: true }, { gpc: true }, { dnt: '1' }]) for (const a of [['Search', true], ['/about']]) assert.equal(run(no, ...a).length, 0);
});
