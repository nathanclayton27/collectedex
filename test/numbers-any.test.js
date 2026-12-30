// Add cards from any set (web/numbers-any.js): all that's printed in the corner finds every card that has it, and never more than was typed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { addedFrom, find, lately, order, parts, shelve } from '../web/numbers-find.js';
import { cardsAt, printedIn } from '../web/numbers-any.js';
const WEB = path.join(import.meta.dirname, '../web'), read = f => fs.readFileSync(path.join(WEB, f), 'utf8');

const SETS = ['base-set', 'triumphant', 'lost-origin', 'silver-tempest', 'swsh-promos', 'sv-promos', 'aquapolis', 'unseen-forces', 'classic', 'kit', 'sm-promos', 'celebration'];
const ALL = { sets: SETS, cards: ['0.52/102,0.4/102', '1.52/102', '2.TG05/TG30,3.TG05/TG30', '4.SWSH123,4.226/S-P,10.SM46', '5.46,5.123', '6.50A/147,6.50B/147,6.H1/H32,6.50/147', '7.A/28,7.!/28,7.?/28,7.28/115', '8.CLB 1/34,8.CLV 1/34', '9.5/30,9.1/34', '1.ONE,.7/17', '11.B/RGB', '9.3/17,9.3/172'] };
const by = shelve(ALL), CODES = new Map([['SVP', new Set(['sv-promos'])], ['BS', new Set(['base-set'])]]), hits = t => find(t, by, CODES).hits.map(e => `${e.set} ${e.no}`), bare = t => find(t, by, CODES).bare.map(e => `${e.set} ${e.no}`), more = t => find(t, by, CODES).more;

test('a number is taken apart', () => {
  assert.deepEqual(parts('052/102'), { pre: '', n: '52', suf: '', of: { pre: '', n: '102', suf: '' } }); assert.deepEqual(parts('TG05/TG30'), { pre: 'TG', n: '5', suf: '', of: { pre: 'TG', n: '30', suf: '' } }); assert.deepEqual(parts('CLB 1/34'), { pre: 'CLB', n: '1', suf: '', of: { pre: '', n: '34', suf: '' } });
  assert.deepEqual(parts('50a/147').suf, 'A'); assert.deepEqual(parts('SWSH123'), { pre: 'SWSH', n: '123', suf: '', of: null }); assert.deepEqual(parts('226/S-P').of, { pre: 'SP', n: '', suf: '' }); assert.deepEqual(parts('000'), { pre: '', n: '0', suf: '', of: null });
});
test('every card with the number, however many sets have it, and zeros in front don’t matter', () => {
  for (const t of ['52/102', '052/102', ' 52 / 102 ']) assert.deepEqual(hits(t), ['base-set 52/102', 'triumphant 52/102'], t); assert.deepEqual(hits('4/102'), ['base-set 4/102']); assert.deepEqual(hits('52/10'), []); assert.deepEqual(hits('5/102'), []); assert.deepEqual(hits('003/017'), ['kit 3/17']);
});
test('letters may be left out, but those that are typed count', () => {
  assert.deepEqual(hits('TG05/TG30'), ['lost-origin TG05/TG30', 'silver-tempest TG05/TG30']); assert.deepEqual(hits('tg5/30'), hits('TG05/TG30')); assert.deepEqual(hits('5/30'), ['lost-origin TG05/TG30', 'silver-tempest TG05/TG30', 'kit 5/30']); assert.deepEqual(hits('GG5/30'), []);
  assert.deepEqual(hits('50/147'), ['aquapolis 50A/147', 'aquapolis 50B/147', 'aquapolis 50/147']); assert.deepEqual(hits('50b/147'), ['aquapolis 50B/147']); assert.deepEqual(hits('1/34'), ['classic CLB 1/34', 'classic CLV 1/34', 'kit 1/34']); assert.deepEqual(hits('clv 001/034'), ['classic CLV 1/34']);
});
test('promos: with their letters, with their set’s letters, or as a number without a slash', () => {
  assert.deepEqual(hits('swsh123'), ['swsh-promos SWSH123']); assert.deepEqual(hits('SVP 046'), ['sv-promos 46']); assert.deepEqual(hits('SVPEN046'), ['sv-promos 46']); assert.deepEqual(hits('BS 52/102'), ['base-set 52/102']);
  assert.deepEqual(hits('46'), [], 'it could go on with a slash'); assert.deepEqual(bare('46'), ['sm-promos SM46', 'sv-promos 46']); assert.deepEqual(bare('123'), ['swsh-promos SWSH123', 'sv-promos 123']); assert.deepEqual(bare('226'), ['swsh-promos 226/S-P']); assert.deepEqual(bare('52'), []); assert.deepEqual(hits('226/S-P'), ['swsh-promos 226/S-P']);
});
test('letters alone', () => { assert.deepEqual(hits('a/28'), ['unseen-forces A/28']); assert.deepEqual(hits('!/28'), ['unseen-forces !/28']); assert.deepEqual(hits('?/28'), ['unseen-forces ?/28']); assert.deepEqual(hits('one'), ['triumphant ONE']); assert.deepEqual(hits('B/RGB'), ['celebration B/RGB']); assert.deepEqual(hits('h1'), ['aquapolis H1/H32']); });
test('it says when nothing can come of it, and not before', () => {
  for (const t of ['', '5', '52', '52/', '52/1', '52/10', 'T', 'TG', 'TG0', '0', '00', '52/0', 'SW', 'SWSH1', 'SV', 'SVP', 'SVPE', 'SVPEN', 'SVPEN04', '3/17']) assert.equal(more(t), true, t); for (const t of ['52/2', '52/1021', '52/10X', '99', '52/199', 'QQ', '3/172']) assert.equal(more(t), false, t); for (const t of ['/', '1/2/3']) assert.deepEqual(find(t, by), { hits: [], bare: [], more: false });
});
test('sets of the last minutes first, then the newest', () => {
  const d = { 'base-set': 199901, triumphant: 201011, kit: 201505 }, l = ['base-set', 'triumphant', 'kit'].map(set => ({ set, no: '1/2' })), of = r => order(l, s => d[s], r).map(e => e.set).join(); assert.equal(of({}), 'kit,triumphant,base-set'); assert.equal(of({ 'base-set': 5 }), 'base-set,kit,triumphant'); assert.equal(of({ 'base-set': 5, triumphant: 9 }), 'triumphant,base-set,kit');
  const kept = new Map(); globalThis.sessionStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; addedFrom('base-set', 1000); addedFrom('kit', 6e5); assert.deepEqual(lately(6e5), { 'base-set': 1000, kit: 6e5 }); assert.deepEqual(lately(1.5e6), { kit: 6e5 }, 'forgotten after twenty minutes'); kept.set('binder-lately', 'nonsense'); assert.deepEqual(lately(), {}); delete globalThis.sessionStorage; assert.deepEqual(lately(), {}); addedFrom('kit');
});
test('a set’s versions stand with their card, the ordinary one first', () => {
  const c = (id, no, grp, variant, more) => ({ id, no, grp, variant, ...more }), l = cardsAt([c('1-1', '52/102', 'a', '1st Edition'), c('1-u', '52/102', 'a', 'Unlimited'), c('2-r', '52/102', 'b', 'Reverse Holo'), c('2-n', '52/102', 'b', 'Normal'), c('2-h', '52/102', 'b', 'Staff', { tags: ['prize'] }), c('3-n', '53/102', 'c', 'Normal')], new Set(['52/102'])); assert.deepEqual(l.map(g => g.map(x => x.id)), [['1-u', '1-1'], ['2-n', '2-r', '2-h']]);
});
test('where a card’s special prints are', () => {
  const every = { sets: [['base-set', '10-n|7|1.5|25;11-n|45|3|'], ['decks', '20-n|7|45|25;21-h|8||'], ['prize-pack', '30-n|45|7|25;31-n|7||25!'], ['promos', '40-n|77|7|']] };
  assert.deepEqual(printedIn(every, 'base-set', '10-n'), ['decks', 'prize-pack']); assert.deepEqual(printedIn(every, 'base-set', '11-n'), ['prize-pack'], 'a price isn’t a card'); assert.deepEqual(printedIn(every, 'decks', '21-h'), []); assert.deepEqual(printedIn(every, 'base-set', '99-n'), []); assert.deepEqual(printedIn(every, 'elsewhere', '10-n'), ['base-set', 'decks', 'prize-pack']);
});
test('the switch is the same on Profile and above the bar, and someone new gets any set', () => {
  const part = f => read(f).match(/<div class="n-top">[^\n]+/)[0]; assert.equal(part('collection.html'), part('dock-add.js')); for (const f of ['collection.html', 'dock-add.js']) assert.match(read(f), /<section id="numbers" class="card" data-how="any">/); assert.match(part('dock-add.js'), /data-from="any" aria-pressed="true"/);
  assert.doesNotMatch(read('dock-add.js').slice(0, 3000), /class="sub"/, 'no explaining lines');
});
test('its files come only with this way', () => { for (const f of fs.readdirSync(WEB).filter(f => /\.(html|js)$/.test(f) && !['numbers.js', 'numbers-any.js', 'scan.js'].includes(f))) assert.doesNotMatch(read(f), /numbers-any\.js'\)|from '\.\/numbers-any\.js'/, f); assert.doesNotMatch(read('numbers.js'), /^import [^\n]*numbers-any/m); });
