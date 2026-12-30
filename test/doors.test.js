// The pages that show a card in a message.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cardTitle, door, doors, plainPicture } from '../build/doors.js';

const c = { id: '88625-r', name: 'Rayquaza 22', no: '22/107', variant: 'Reverse Holo', price: 1196.5, img: 'https://assets.tcgdex.net/en/ex/ex8/22' }, set = { slug: 'deoxys', name: 'Deoxys', cards: [c] }, site = { domain: 'example.com', name: 'A & B', day: 'Dec 26' };
test('a card’s page says which card it is, with a picture messengers can show', () => {
  const h = door(c, set, site); assert.match(h, /og:title" content="Rayquaza 22\/107 · Deoxys"/); assert.match(h, /og:description" content="Reverse holo · \$1,197 market price, Dec 26"/); assert.match(h, /og:image" content="https:\/\/assets\.tcgdex\.net\/en\/ex\/ex8\/22\/high\.jpg"/);
  assert.match(h, /refresh" content="0;url=https:\/\/example\.com\/set\/deoxys\?card=88625-r"/); assert.match(h, /content="A &#38; B"/); assert.match(h, /noindex/);
});
test('nothing from a card’s name gets into the page as code', () => { const h = door({ ...c, name: '"><script>x</script>', no: '' }, set, site); assert.ok(!h.includes('<script>x')); });
test('only cards of ten dollars and more, only with a picture and a domain', () => {
  const s = { ...set, cards: [c, { ...c, id: '1-n', price: 9.99 }, { ...c, id: '2-n', img: null }, { ...c, id: '../x' }] }; assert.deepEqual([...doors({ sets: [s], ...site })].map(x => x[0]), ['c/deoxys/88625-r.html']); assert.equal([...doors({ sets: [s], domain: '' })].length, 0);
});
test('names and pictures', () => {
  assert.equal(cardTitle({ name: 'Charizard Star δ 100', no: '100/101' }), 'Charizard ★ δ 100/101'); assert.equal(cardTitle({ name: 'Potion', no: '' }), 'Potion');
  assert.equal(plainPicture('https://images.scrydex.com/pokemon/base1-4s/small'), 'https://images.scrydex.com/pokemon/base1-4s/medium'); assert.equal(plainPicture('https://images.pokemontcg.io/base1/4.png'), 'https://images.pokemontcg.io/base1/4.png');
  assert.doesNotMatch(door({ ...c, odd: 'low' }, set, site), /market price/);
});

// ── every binder has a page ──
import { pages } from '../build/build.js'; import { roomsOf } from '../build/doors.js'; import { keyIn, pathOf, PLACES } from '../web/share.js'; import fs from 'node:fs';
const lists = { pokemon: [{ slug: 'mew', name: 'Mew', line: 151, cards: 1, pockets: 2, img: 'https://assets.tcgdex.net/en/base/basep/9' }, { slug: 'gone', name: 'Gone', pockets: 0 }], sets: [{ slug: 'aquapolis', name: 'Aquapolis', cards: 186, pockets: 1337, cover: [] }], trainers: [{ slug: 'n', name: 'N', cards: 2, pockets: 2 }], artists: [{ slug: 'x', name: '<b>"$&', cards: 3, pockets: 3, cover: ['https://images.pokemontcg.io/a/1.png'] }], kinds: [{ slug: 'reverse', name: 'Reverse holos', cards: 9, pockets: 9, big: true }], collections: [{ slug: 'gold', name: 'Gold', about: 'All that glitters', cards: 1, pockets: 1 }] };
test('a binder’s address and its key belong together, both ways', () => {
  for (const what of Object.keys(PLACES)) assert.equal(keyIn(pathOf(`${what}=some-slug-2`)), `${what}=some-slug-2`);
  assert.deepEqual(PLACES, { p: 'pokemon', set: 'set', t: 'trainer', artist: 'artist', kind: 'kind', c: 'theme' }, 'these addresses are out in the world and must not change');
  assert.equal(pathOf('n=lugia'), '?n=lugia'); assert.equal(pathOf('foil=cosmos'), '?foil=cosmos'); assert.equal(pathOf('mine=all'), '?mine=all'); for (const x of ['', 'about', 'set/', 'set/a/b', 'constructor/x', 'c/deoxys/88625-r', '../set/x']) assert.equal(keyIn(x), null, x);
});
test('every binder gets a page with its own title, text and picture, and the app inside', () => {
  const all = pages({ binders: roomsOf(lists) }), at = all['set/aquapolis.html'], x = all['artist/x.html'];
  assert.deepEqual(Object.keys(all).filter(f => f.includes('/') && !f.startsWith('games/')), ['pokemon/mew.html', 'set/aquapolis.html', 'trainer/n.html', 'artist/x.html', 'kind/reverse.html', 'theme/gold.html']);
  assert.match(at, /<base href="\.\.\/">/); assert.match(at, /<title>Aquapolis card list · /); assert.match(at, /og:description" content="186 Pokémon cards in 1,337 versions/); assert.match(at, /rel="preload"[^>]*href="data\/sets\/aquapolis\.json"/); assert.match(at, /main\.js"/); assert.match(at, /og:image" content="https:\/\/[^/]+\/web\/icons\/preview\.jpg"/); // without a cover: the site's own picture
  assert.match(all['pokemon/mew.html'], /og:image" content="https:\/\/assets\.tcgdex\.net\/en\/base\/basep\/9\/high\.jpg"/); assert.match(all['pokemon/mew.html'], /data\/lines\/151\.json/); assert.match(all['theme/gold.html'], /content="All that glitters\. 1 Pokémon card in 1 version /); assert.doesNotMatch(all['kind/reverse.html'], /data\/kinds/);
  assert.match(x, /og:title" content="All 3 Pokémon cards by &#60;b&#62;&#34;\$&#38;"/); assert.ok(!x.includes('<b>"')); for (const html of Object.values(all)) assert.doesNotMatch(html, /\{\{|<!--(title|about|address|preview|data)-->/);
  assert.match(all['index.html'], /<base href="\.\/">/); assert.match(all['404.html'], /"pokemon":"p"/);
  assert.equal(all['index.html'].match(/<link rel="canonical" href="https:\/\/[^/"]+\/">/g)?.length, 1, 'the front page says where it is, once'); for (const [f, html] of Object.entries(all)) assert.ok((html.match(/rel="canonical"/g) ?? []).length <= 1, f);
});
test('a page that isn’t there sends people on within the site, never to another one', () => {
  const [, code] = pages()['404.html'].match(/<script>([\s\S]*?)<\/script>/), go = at => { let to = null; const u = new URL(at, 'https://site.test'); new Function('location', code)({ pathname: u.pathname, search: u.search, hash: u.hash, replace: x => { to = x; } }); return to === null ? null : new URL(to, u).href; };
  for (const x of ['//example.com/About', '//example.com/set/x', '//example.com/c/a/b', '///example.com/About', '/%2F/example.com/About', '/.//example.com/set/x']) { const to = go('https://site.test' + x); assert.ok(to === null || to.startsWith('https://site.test/'), `${x} → ${to}`); }
  assert.equal(go('/About'), 'https://site.test/about'); assert.equal(go('/SET/Jungle'), 'https://site.test/?set=jungle'); assert.equal(go('/c/jungle/42382-h'), 'https://site.test/?set=jungle&card=42382-h'); assert.equal(go('/nothing'), null);
  for (const [x, to] of [['/pokemon/umbreon/', '/pokemon/umbreon'], ['/set/jungle//?by=dear#x', '/set/jungle?by=dear#x'], ['/nothing/', '/nothing'], ['//example.com/', '/example.com']]) assert.equal(go('https://site.test' + x), 'https://site.test' + to, 'without the slash at its end');
});
test('the other pages say what they are when their link is posted', () => {
  const all = pages(); for (const f of ['about', 'case', 'wall', 'foils', 'compare', 'trade', 'plan', 'want', 'privacy', 'collection']) { assert.match(all[`${f}.html`], /og:title" content="[^"]{4,}"/, f); assert.match(all[`${f}.html`], /og:description" content="[^"{]{20,}"/, f); assert.match(all[`${f}.html`], /og:image" content="https:/, f); assert.equal(all[`${f}.html`].match(/og:title/g).length, 1, f); }
  assert.match(all['trade.html'], /og:title" content="Pokémon cards to trade"/); assert.match(all['case.html'], /og:title" content="Pokémon cards on stage"/);
});
test('no folder of binders has the name of a page or a folder of the site', () => { const taken = [...fs.readdirSync(new URL('../web/', import.meta.url)).map(f => f.replace(/\.html$/, '')), 'c', 'web', 'data', 'api']; for (const w of Object.values(PLACES)) assert.ok(!taken.includes(w), w); });
