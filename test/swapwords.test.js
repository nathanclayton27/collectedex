import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { asking, callIt, dealt, fromShow, inFull, showLink, sketched } = await import('../web/swapwords.js');

const card = (id, name, no, set, variant = '', price = 1) => ({ id, name, no, set, variant, price });
const FIRST = card('45120-1', 'Eevee', '51/64', 'Jungle', '1st Edition'), SECOND = card('45120-u', 'Eevee', '51/64', 'Jungle', 'Unlimited'), LATER = card('272434-n', 'Eevee', '125/203', 'Evolving Skies', 'Normal'), PIKA = card('283000-h', 'Pikachu VMAX', 'TG17/TG30', 'Lost Origin Trainer Gallery'), MIMI = card('200001-r', 'Mimikyu', '97/236', 'Cosmic Eclipse', 'Reverse holo');
const x = (...l) => l.map(id => ({ id, wear: '' }));

test('a link to cards has exactly those in it: version, condition, how many of each, both sides, money and a name', () => {
  const o = { get: [{ id: '45120-1', wear: 'LP' }, { id: '45120-u', wear: '' }, { id: '45120-u', wear: '' }], give: [{ id: '272434-n', wear: '' }], money: 450, name: 'Zoë' }, t = fromShow(`#${showLink(o)}`);
  assert.deepEqual(t, { ...o, get: [o.get[1], o.get[1], o.get[0]].sort((a, b) => o.get.findIndex(y => y.id === a.id) - o.get.findIndex(y => y.id === b.id)), cut: false });
  assert.deepEqual(fromShow(showLink({ get: x('1-n') })), { get: x('1-n'), give: [], money: 0, name: '', cut: false }); assert.deepEqual(fromShow(showLink({ give: x('1-n'), money: -500 })), { get: [], give: x('1-n'), money: -500, name: '', cut: false });
});
test('cut off anywhere, only cards are missing, it says so, and none of them is another one', () => {
  const ids = Array.from({ length: 23 }, (_, i) => `${1000 + i * 7919}-${['n', 'r', 'h', '1', 'u'][i % 5]}`), o = { get: x(...ids.slice(0, 15)), give: x(...ids.slice(15)), money: 1200, name: 'Sam' }, link = showLink(o), start = link.lastIndexOf('~') === link.length - 2 ? link.lastIndexOf('~') : link.length; let seen = 0;
  for (let n = 0; n < link.length; n++) { const t = fromShow(link.slice(0, n)); if (!t) continue; seen++; if (n >= start) continue; assert.equal(t.cut, true, n); assert.deepEqual(t.get, o.get.slice(0, t.get.length)); assert.deepEqual(t.give, o.give.slice(0, t.give.length)); assert.ok(t.get.length + t.give.length < 23); assert.ok(!t.give.length || t.get.length === 15); assert.equal(t.name, 'Sam'); }
  assert.ok(seen > 60, 'most of it can be read'); assert.equal(fromShow(link).cut, false);
});
test('one sign that changed on its way: nothing is shown', () => { const link = showLink({ get: x('45120-1', '272434-n', '283000-h'), name: 'Sam' }), at = link.lastIndexOf('~', link.length - 3) + 1; let n = 0; for (let i = at; i < link.length && link[i] !== '~'; i++) for (const c of 'Ab0_') if (link[i] !== c) { const t = fromShow(link.slice(0, i) + c + link.slice(i + 1)); if (t && !t.cut) assert.deepEqual(t, fromShow(link)); if (t?.cut) n++; } assert.ok(n < 6, `${n} could pass for a link that was cut`); });
test('marks from a chat at its end don’t matter, and it always ends in a letter or a digit', () => { for (let i = 1; i < 400; i++) { const link = showLink({ get: x(`${i * 131}-n`, `${i * 977 + 5}-r`), name: 'Sam' }), t = fromShow(link); assert.match(link, /[A-Za-z0-9]$/); assert.equal(t.cut, false); for (const m of ['.', ')', '*', '_', '__', '-', '"']) assert.deepEqual(fromShow(link + m), t, link + m); } });
test('broken and hostile ones are nothing', () => { for (const l of ['', 'show=', 'show=1.0.0.aaa~~', 'show=0.0.0.aaa~~AAAA', 'show=zz.zz.0.aaa~~AAAA', 'show=1.0.zzzzz.aaa~~AAAA', '#show=<b>', 'show=1.0.0.aaa~%~____', `show=1.0.0.aaa~~${'_'.repeat(3000)}`]) assert.equal(fromShow(l), null, l); assert.equal(fromShow(showLink({ get: x('45120-1'), name: '<img src=x>' })).name, 'img srcx'); assert.equal(fromShow(showLink({ get: x('45120-1'), name: 'D’Arcy O\'Neil & Co.' })).name, 'D’Arcy O\'Neil & Co.'); assert.doesNotMatch(showLink({ get: x('45120-1'), name: 'O\'Neil' }), /'/); });
test('sixty for sixty still fits into a message', () => { const ids = n => Array.from({ length: 60 }, (_, i) => `${n + i * 9973}-r`), link = showLink({ get: x(...ids(1000)), give: x(...ids(1500)), money: 99900, name: 'Maximiliana Featherstone' }); assert.ok(link.length < 700, link.length); assert.equal(fromShow(link).get.length, 60); });

test('a name alone when there’s only one of it, otherwise which one', () => {
  assert.equal(callIt(PIKA, [PIKA, MIMI, FIRST]), 'Pikachu VMAX'); assert.equal(callIt(FIRST, [PIKA, FIRST, LATER]), 'Eevee 51/64 from Jungle, 1st Edition'); assert.equal(callIt(FIRST, [FIRST, SECOND]), 'Eevee 51/64 from Jungle, 1st Edition', 'the same card in another version'); assert.equal(callIt(PIKA), 'Pikachu VMAX TG17/TG30 from Lost Origin Trainer Gallery', 'nobody knows what else there is'); assert.equal(inFull(card('1-n', 'Pikachu', '', 'Promos')), 'Pikachu from Promos');
});
test('asking for cards', () => {
  assert.deepEqual(asking([PIKA, MIMI], { who: 'Robin', among: [PIKA, MIMI, FIRST] }), { text: 'Hi Robin, I’d like Pikachu VMAX and Mimikyu. What would you want for them?', before: 'These ones: ' }); assert.deepEqual(asking([FIRST], { among: [FIRST, LATER] }), { text: 'Hi, I’d like Eevee 51/64 from Jungle, 1st Edition. What would you want for it?', before: 'This one: ' });
  assert.equal(asking([PIKA, FIRST, LATER], { who: 'Robin', among: [PIKA, FIRST, LATER] }).text, 'Hi Robin, I’d like these:\n- Pikachu VMAX\n- Eevee 51/64 from Jungle, 1st Edition\n- Eevee 125/203 from Evolving Skies, Normal\nWhat would you want for them?');
});
test('a trade that’s set up, from the side of whoever sends it', () => {
  assert.equal(dealt({ get: [PIKA, MIMI], give: [], money: 8500 }, { who: 'Robin', mine: [], theirs: [PIKA, MIMI] }).text, 'Hi Robin, here’s our trade.\nI get: Pikachu VMAX and Mimikyu\nYou get: $85'); assert.equal(dealt({ get: [PIKA], give: [FIRST, FIRST, MIMI], money: -500 }, { mine: [FIRST, LATER, MIMI], theirs: [PIKA], anew: true }).text, 'Hi, I changed our trade. This is it now.\nI get: Pikachu VMAX and $5\nYou get:\n- 2 × Eevee 51/64 from Jungle, 1st Edition\n- Mimikyu');
});
test('no message is longer than a chat takes, and what isn’t named is counted', () => {
  const many = Array.from({ length: 60 }, (_, i) => card(`${i + 1}-r`, 'Professor’s Research (Professor Magnolia)', `${i + 100}/202`, 'Sword & Shield Base Set', 'Regional Championships · Staff · Reverse holo')), line = c => `${c.name} ${c.no}, ${c.set}, ${c.variant}, $1.00`;
  for (const t of [asking(many, { who: 'Robin', among: many }), dealt({ get: many, give: many, money: 5 }, { mine: many, theirs: many }), sketched({ get: many, give: many, money: 500 }, line, { give: '$65', get: '$60' })]) { assert.ok(t.text.length + 1 + t.before.length + 700 <= 2000, t.text.length); const named = t.text.match(/^- (?!and )(?!\d+ more)(?!\$)/gm).length, more = [...t.text.matchAll(/(\d+) more/g)].reduce((a, m) => a + +m[1], 0); assert.ok((named + more) % 60 === 0, `${named} and ${more}`); }
});
test('what lies on the table, with prices', () => { const line = c => c.name; assert.equal(sketched({ give: [PIKA], get: [MIMI], money: 500 }, line, { give: '$6', get: '$1' }).text, 'I’d give you ($6):\n- Pikachu VMAX\n- $5 on top\n\nFor yours ($1):\n- Mimikyu'); assert.equal(sketched({ give: [], get: [MIMI], money: 0 }, line, { give: '$0', get: '$1' }).text, 'I’d like ($1):\n- Mimikyu'); });
