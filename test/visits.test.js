// The visit counter: what it sends, and when it doesn't.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { pages } from '../build/build.js';

const all = pages({ popular: [] }), code = f => /<script>(window\.visit = [\s\S]*?)<\/script>/.exec(all[f])?.[1];
function open(f, { host = 'collectedex.com', referrer = '', agent = 'Mozilla/5.0 (iPhone) Safari', webdriver = false, search = '?cards=abc', down = 0 } = {}) {
  const sent = [], waits = [], moved = [], window = {}; vm.runInNewContext(code(f), { window, get visit() { return window.visit; }, document: { referrer, title: 'A page' }, location: { hostname: host, origin: `https://${host}`, pathname: '/somewhere', search, hash: '#from=xyz' }, history: { state: null, replaceState: (s, t, to) => moved.push(to) }, fetch: (url, o) => { sent.push(new URL(url)); assert.equal(o.mode, 'no-cors'); assert.equal(o.keepalive, true); return { catch: f => { if (down-- > 0) f(); } }; }, setTimeout: (f, ms, ...a) => { waits.push(ms); f(...a); }, navigator: { userAgent: agent, webdriver }, screen: { width: 390 }, URL, URLSearchParams, Math, addEventListener() {} });
  return { sent, waits, moved, visit: window.visit };
}
test('every page counts itself once, by its address and nothing after it', () => {
  for (const f of Object.keys(all).filter(f => !/^(index|404)\.html$/.test(f) && code(f))) { const { sent } = open(f); assert.equal(sent.length, 1, f); assert.equal(sent[0].searchParams.get('p'), '/' + f.replace('.html', '')); assert.ok(!/abc|xyz/.test(sent[0].href), 'what a link carries stays here'); }
  for (const f of ['collection.html', 'about.html', 'privacy.html', 'want.html', 'trade.html', 'plan.html', 'most-expensive-master-sets.html']) assert.ok(code(f), f);
});
test('the front page waits for engine.js, which knows the binder', () => { const { sent, visit } = open('index.html'); assert.equal(sent.length, 0); visit('/set/151'); visit('/collection-as-binder'); assert.deepEqual(sent.map(u => [u.searchParams.get('p'), u.searchParams.get('t')]), [['/set/151', 'A page'], ['/collection-as-binder', 'A collection as a binder']]); });
test('nothing is sent from home or by a test', () => { for (const o of [{ host: '127.0.0.1' }, { host: '10.0.0.5' }, { host: 'localhost' }, { webdriver: true }, { agent: 'Mozilla/5.0 HeadlessChrome/142' }]) assert.equal(open('about.html', o).sent.length, 0); });
test('where someone comes from is sent only for other sites, and the page may talk to the counter', () => {
  assert.equal(open('about.html', { referrer: 'https://www.google.com/' }).sent[0].searchParams.get('r'), 'https://www.google.com/'); assert.equal(open('about.html', { referrer: 'https://collectedex.com/set/151' }).sent[0].searchParams.get('r'), '');
  const host = open('about.html').sent[0].origin; for (const f of Object.keys(all).filter(code)) { const policy = /Content-Security-Policy" content="([^"]*)"/.exec(all[f])[1]; assert.ok(policy.split(';').find(x => x.trim().startsWith('connect-src')).includes(host), f); }
});
test('it asks again when the counter doesn’t answer, slower each time, and gives up after ten', () => { const a = open('about.html', { down: 3 }); assert.equal(a.sent.length, 4); assert.deepEqual(a.waits, [1500, 3000, 4500]); assert.equal(new Set(a.sent.map(String)).size, 1, 'the same visit'); assert.equal(open('about.html', { down: 99 }).sent.length, 10); });
test('a link in one of our posts says which post it was, and that leaves the address', () => {
  const r = search => { const o = open('about.html', { search, referrer: 'https://www.reddit.com/' }); return [o.sent[0].searchParams.get('r'), ...o.moved]; };
  assert.deepEqual(r('?from=pin'), ['pin', '/somewhere#from=xyz']); assert.deepEqual(r('?from=pin&card=1-n'), ['pin', '/somewhere?card=1-n#from=xyz']); assert.deepEqual(r('?card=1-n&from=pin'), ['pin', '/somewhere?card=1-n#from=xyz']);
  for (const s of ['', '?card=1-n', '?from=', '?from=Not%20ours', '?xfrom=pin', '?from=' + 'a'.repeat(21)]) assert.deepEqual(r(s), ['https://www.reddit.com/'], s);
});
