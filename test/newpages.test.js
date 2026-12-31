// Which pages are new, and how Bing hears of them (build/newpages.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newPages, send } from '../build/newpages.js';

const map = l => `<urlset>${l.map(u => `<url><loc>https://x.org/${u}</loc><lastmod>2026-12-31</lastmod></url>`).join('')}</urlset>`, U = 'https://x.org/';
test('new is what the sitemap didn’t have before, and nothing when nobody knows', () => {
  assert.deepEqual(newPages({ before: map(['', 'a', 'b']), now: map(['', 'a', 'c', 'd']) }), [U + 'c', U + 'd']);
  for (const before of ['', null, undefined, '<html>an error</html>']) assert.deepEqual(newPages({ before, now: map(['', 'a']) }), []);
  assert.deepEqual(newPages({ before: map(['']), now: map(Array.from({ length: 1001 }, (_, i) => `p${i}`)) }), [], 'the addresses have changed, those aren’t new pages');
});
const world = ({ online = 1, answers = [200], key = 'abc12345' }) => { const sent = [], slept = []; let looks = 0; return { sent, slept, o: { domain: 'x.org', key: 'abc12345', pages: [U + 'c', U + 'd'], sleep: async ms => { slept.push(ms); }, get: async (url, o = {}) => {
  if (url.startsWith('https://api.indexnow.org')) { sent.push(o); const s = answers.shift(); if (!s) throw new Error('no answer'); return new Response(null, { status: s, headers: { 'retry-after': '7' } }); }
  if (url.endsWith('.txt')) looks++; return looks >= online ? new Response(url.endsWith('.txt') ? key : 'page') : new Response('', { status: 404 }); } } }; };
test('the list goes out once the pages are online, with nothing but the addresses', async () => {
  const w = world({ online: 3 }); assert.deepEqual(await send(w.o), { ok: true, said: '2 new pages told to Bing' }); assert.equal(w.slept.length, 2);
  assert.equal(w.sent.length, 1); assert.equal(w.sent[0].method, 'POST'); assert.deepEqual(JSON.parse(w.sent[0].body), { host: 'x.org', key: 'abc12345', urlList: [U + 'c', U + 'd'] }); assert.deepEqual(Object.keys(w.sent[0].headers).sort(), ['content-type', 'user-agent']);
  assert.equal((await send(world({ answers: [202] }).o)).ok, true);
});
test('nothing new, no key, or not online: nothing is sent', async () => {
  for (const more of [{ pages: [] }, { pages: undefined }, { key: undefined }]) { const w = world({}); assert.equal((await send({ ...w.o, ...more })).ok, true); assert.equal(w.sent.length, 0); }
  for (const how of [{ online: 99 }, { key: 'another' }]) { const w = world(how); assert.equal((await send(w.o)).ok, false); assert.equal(w.sent.length, 0); }
});
test('once more when it’s too much right now, and no more after that', async () => {
  let w = world({ answers: [429, 200] }); assert.equal((await send(w.o)).ok, true); assert.deepEqual(w.slept, [7000]);
  w = world({ answers: [0, 503] }); assert.deepEqual(await send(w.o), { ok: false, said: 'IndexNow answers 503' }); assert.equal(w.sent.length, 2);
  w = world({ answers: [403] }); assert.deepEqual(await send(w.o), { ok: false, said: 'IndexNow answers 403' }); assert.equal(w.sent.length, 1);
});
test('the key fits the rules, and the workflow only tells after an upload', () => {
  assert.match(JSON.parse(readFileSync(new URL('../site/settings.json', import.meta.url), 'utf8')).indexnow ?? 'none-here', /^[a-zA-Z0-9-]{8,128}$/);
  const yml = readFileSync(new URL('../.github/workflows/site.yml', import.meta.url), 'utf8'); assert.match(yml, /\n {2}tell:\n {4}needs: \[due, build, deploy\]\n {4}if: github\.ref == 'refs\/heads\/main'\n/);
});
