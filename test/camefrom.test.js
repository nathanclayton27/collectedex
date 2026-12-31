// Which binder a partner link says someone came from.
import test from 'node:test'; import assert from 'node:assert/strict';
import { cameFrom, partner, shops } from '../web/shops.js'; import { bulk } from '../web/bulk.js';
const kept = {}, id = { impact: '1', ad: '2' }; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => kept[k] ?? null } });
test('binders everybody has are named, someone’s own only by their sort', () => {
  for (const k of ['p=charizard', 'set=base-set', 't=misty', 'artist=ken-sugimori', 'kind=gold/151', 'c=first-cards-kanto', 'n=umbreon-star', 'foil=cosmos']) assert.equal(cameFrom(k), k.replace('=', '-').replace('/', '--'));
  assert.equal(cameFrom('kind=gold/151'), 'kind-gold--151'); assert.match(cameFrom('kind=gold/151') + cameFrom('mine=all'), /^[a-z0-9-]+$/);
  assert.deepEqual(['mine=all', 'wish=all', 'made=x9 Ann’s best', 'plan=abcd~My binder', 'cards=1-h.2-n~Ann', '', undefined, 'p=<b>', 'other=1'].map(cameFrom), ['my-collection', 'wish-list', 'own-binder', 'shared-binder', 'shared-cards', '', '', '', '']);
});
test('nothing with the switch off, or for a browser that asks not to be tracked', () => {
  kept['binder-count'] = 'false'; assert.equal(cameFrom('p=charizard'), ''); delete kept['binder-count']; assert.equal(cameFrom('p=charizard'), 'p-charizard');
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); for (const n of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) { Object.defineProperty(globalThis, 'navigator', { configurable: true, value: n }); assert.equal(cameFrom('p=charizard'), ''); } if (was) Object.defineProperty(globalThis, 'navigator', was); else delete globalThis.navigator;
});
test('it goes into both sorts of links, and the address behind stays the same', () => {
  const c = { id: '88625-r', name: 'Rayquaza', no: '22/107', set: 'Deoxys', price: 80, url: 'https://www.tcgplayer.com/product/88625' }, one = f => new URL(shops(c, { ids: { tcgplayer: id }, from: f })[0].url), list = f => new URL(bulk([{ id: '88625-r', price: 80, d: 200502 }], { ids: { tcgplayer: id }, from: f })[0].url);
  for (const u of [one, list]) { const a = u('kind-gold--151'), b = u(''); assert.equal(a.searchParams.get('subId1'), 'kind-gold--151'); assert.equal(b.searchParams.get('subId1'), null); assert.equal(a.searchParams.get('u'), b.searchParams.get('u')); assert.equal(a.pathname, '/c/1/2/21018'); }
  assert.equal(partner('https://a.example/', undefined, 'p=x'), 'https://a.example/', 'no partner number: nothing is said');
});
