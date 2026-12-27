// The pages that show a card in a message.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cardTitle, door, doors, plainPicture } from '../build/doors.js';

const c = { id: '88625-r', name: 'Rayquaza 22', no: '22/107', variant: 'Reverse Holo', price: 1196.5, img: 'https://assets.tcgdex.net/en/ex/ex8/22' }, set = { slug: 'deoxys', name: 'Deoxys', cards: [c] }, site = { domain: 'example.com', name: 'A & B', day: 'Dec 26' };
test('a card’s page says which card it is, with a picture messengers can show', () => {
  const h = door(c, set, site); assert.match(h, /og:title" content="Rayquaza 22\/107 · Deoxys"/); assert.match(h, /og:description" content="Reverse holo · \$1,197 market price, Dec 26"/); assert.match(h, /og:image" content="https:\/\/assets\.tcgdex\.net\/en\/ex\/ex8\/22\/high\.jpg"/);
  assert.match(h, /refresh" content="0;url=https:\/\/example\.com\/\?set=deoxys&#38;card=88625-r"/); assert.match(h, /content="A &#38; B"/); assert.match(h, /noindex/);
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
