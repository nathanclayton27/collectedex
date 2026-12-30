// The files that are kept for the want list without internet (build/offline.js, build/sw.js).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { pages } from '../build/build.js';
import { needed, worker } from '../build/offline.js';

const ROOT = path.join(import.meta.dirname, '..'), TEMPLATE = fs.readFileSync(path.join(ROOT, 'build/sw.js'), 'utf8');
const site = t => { const out = fs.mkdtempSync(path.join(os.tmpdir(), 'want-')); t.after(() => fs.rmSync(out, { recursive: true, force: true })); fs.cpSync(path.join(ROOT, 'web'), path.join(out, 'web'), { recursive: true }); fs.writeFileSync(path.join(out, 'site.webmanifest'), '{}'); for (const [f, html] of Object.entries(pages())) { fs.mkdirSync(path.join(out, f, '..'), { recursive: true }); fs.writeFileSync(path.join(out, f), html); } return out; };

test('everything the want list needs is kept, and nothing heavy that it doesn’t', t => {
  const out = site(t), files = needed(out, 'want.html'), names = Object.keys(files);
  for (const f of ['want.html', 'web/want.js', 'web/want.css', 'web/pages.js', 'web/app/base.js', 'web/app/data.js', 'web/findcards.js', 'web/stamps.js', 'web/stampart.js', 'web/account.js', 'web/vendor/supabase-2.121.0.min.js', 'web/fonts/anybody-latin.woff2', 'web/icons/icon.svg?2']) assert.ok(names.includes(f), f);
  for (const f of names) assert.ok(!/three|engine|\.html$/.test(f) || f === 'want.html', f);
  assert.equal(files['web/want.css'], `sha256-${createHash('sha256').update(fs.readFileSync(path.join(out, 'web/want.css'))).digest('base64')}`);
});

// The worker with a pretend browser around it.
function run(code, { online = true, want = true } = {}) {
  const on = {}, stores = new Map(), asked = [], scope = 'https://site.test/x/';
  const open = async name => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name); return { put: async (k, v) => { m.set(k, v); }, match: async k => m.get(k), addAll: async l => { for (const r of l) m.set(r.url, { kept: r.url, integrity: r.integrity }); } }; };
  const box = { addEventListener: (n, f) => { on[n] = f; }, registration: { scope }, URL, Set, Object, Promise, encodeURIComponent, Request: class { constructor(url, o) { Object.assign(this, { url }, o); } }, Response: { redirect: to => ({ to }) }, skipWaiting() {}, clients: { claim: async () => {}, get: async () => ({ url: scope + (want ? 'want' : 'collection') }) },
    caches: { open, keys: async () => [...stores.keys()], delete: async k => stores.delete(k) }, fetch: async r => { asked.push(r.url ?? r); if (!online) throw new TypeError('no internet'); return { ok: true, net: r.url ?? r }; } };
  vm.runInNewContext(code, box);
  const event = async (name, e = {}) => { const waits = []; let answer; on[name]({ waitUntil: p => waits.push(p), respondWith: p => { answer = p; }, clientId: 'a', ...e }); await Promise.all(waits); return answer; };
  return { event, stores, asked, scope, get: (url, o = {}) => event('fetch', { request: { method: 'GET', url: scope + url, mode: 'cors', destination: '', ...o } }) };
}
const CODE = worker(TEMPLATE, { 'want.html': 'sha256-a', 'web/pages.js': 'sha256-b' });

test('a new version of the page replaces the old one, the pictures stay', async () => {
  const w = run(CODE); w.stores.set('want-page-old', new Map()); w.stores.set('want-pictures', new Map()); w.stores.set('something-else', new Map());
  await w.event('install'); await w.event('activate'); const names = [...w.stores.keys()]; assert.equal(names.length, 3); assert.ok(!names.includes('want-page-old') && names.includes('want-pictures') && names.includes('something-else'));
  assert.equal(w.stores.get(names.find(n => n.startsWith('want-page-'))).get(`${w.scope}web/pages.js`).integrity, 'sha256-b');
  assert.notEqual(worker(TEMPLATE, { 'want.html': 'sha256-c' }).match(/want-page-\w+/)[0], CODE.match(/want-page-\w+/)[0]);
});
test('without internet: the want list opens, also in the place of another page', async () => {
  const w = run(CODE, { online: false }); await w.event('install'); const nav = { mode: 'navigate', destination: 'document' };
  for (const u of ['want', 'want.html', 'want#from=x', 'want?a=1']) assert.equal((await w.get(u, nav)).kept, `${w.scope}want.html`, u);
  assert.equal((await w.get('set/151?card=1', nav)).to, `${w.scope}want#from=set%2F151%3Fcard%3D1`); assert.equal((await w.get('web/pages.js')).kept, `${w.scope}web/pages.js`);
});
test('other pages never get a kept file, and what isn’t kept is left alone', async () => {
  const w = run(CODE, { want: false }); await w.event('install'); assert.equal((await w.get('web/pages.js')).net, `${w.scope}web/pages.js`); assert.equal((await w.get('wanted', { mode: 'navigate' })).net, `${w.scope}wanted`);
  assert.equal(await w.get('data/all.json'), undefined); assert.equal(await w.get('want', { method: 'POST' }), undefined);
});
test('a picture is saved under its own address, from the other host if need be', async () => {
  const w = run(CODE); let said; const port = { postMessage: x => { said = x; } }; await w.event('message', { data: { save: 'https://a/1.webp', or: 'https://b/1' }, ports: [port] }); assert.equal(said, true); assert.deepEqual(w.asked, ['https://a/1.webp']); assert.ok(w.stores.get('want-pictures').has('https://a/1.webp'));
  const off = run(CODE, { online: false }); await off.event('message', { data: { save: 'https://a/1.webp', or: 'https://b/1' }, ports: [port] }); assert.equal(said, false); assert.deepEqual(off.asked, ['https://a/1.webp', 'https://b/1']);
});
