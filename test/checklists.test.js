// The checklists to print (build/checklists.js, web/sheet.html, web/checklist.html).
import assert from 'node:assert/strict'; import fs from 'node:fs'; import test from 'node:test'; import { checklistIndex, HEAD, HIGH, listed, MOST, ROOM, rowsOf, sheetsOf, TOP, wide, WIDTH } from '../build/checklists.js'; import { pages } from '../build/build.js';
const of = (n, total, variants = ['Normal'], o = {}) => variants.map((variant, vo) => ({ id: `${o.pid ?? n}-${'nrhu'[vo]}`, pid: o.pid ?? n, grp: `g${o.pid ?? n}`, vo, name: `Card ${n}`, no: `${n}/${total}`, d: 202106, variant, type: 'Common', tags: ['common'], price: 12.34, img: `https://assets.tcgdex.net/en/a/b/${n}`, ...o })), row = (a, b, total, v, o) => Array.from({ length: b - a + 1 }, (_, i) => of(a + i, total, v, o)).flat();
const set = (cards, o) => ({ slug: 'test-set', name: 'Test Set', d: 202106, era: 'one', cards, ...o }), boxes = h => [...h.matchAll(/<i class="([^"]*)"(?: data-l="(.)")?(?: data-i="([^"]+)")?><\/i>/g)].map(m => ({ is: m[1], letter: m[2], id: m[3] })), ids = h => boxes(h).map(b => b.id).filter(Boolean);
test('a box for every version, each once, with a sign for its kind; no price anywhere', () => {
  const s = set([...row(1, 6, 8, ['Normal', 'Reverse Holo', 'Poké Ball pattern']), ...row(7, 8, 8, ['Holofoil']), ...of(9, 8, ['Holofoil'], { type: 'Secret Rare', tags: [] }), ...of(20, 0, ['Normal', 'Holofoil'], { no: '', name: 'Basic Grass Energy', tags: ['basic-energy'] })]), { html, sheets } = sheetsOf(s, { domain: 'example.com' });
  assert.equal(sheets, 1); assert.deepEqual([...ids(html)].sort(), s.cards.map(c => c.id).sort()); assert.ok(!/\$|12\.34/.test(html)); assert.match(html, /Master set: 21 cards\. June 2021\./); assert.match(html, /<li><i class="a"><\/i>Card 9<\/li><li><i class="a o"><\/i>Reverse holo 6<\/li><li><i class="a o ball"><\/i>Poké Ball 6<\/li>/, 'the energies aren’t in the numbers'); assert.match(html, /<li class="h">Above 8<\/li>/); assert.match(html, /<li class="h">Without a number<\/li>/);
  const one = html.match(/<li>(?:(?!<\/li>).)*<b>1<\/b><span>Card<\/span><\/li>/)[0]; assert.deepEqual(boxes(one).map(b => b.is), ['a', 'b o', 'c o ball']); assert.match(html, /<li class="x">(?:(?!<\/li>).)*<b>9<\/b><span>Card</, 'what isn’t common is bold');
});
test('the first years: a box for each printing', () => {
  const h = sheetsOf(set(row(1, 10, 10, ['1st Edition', 'Unlimited']))).html; assert.match(h, /10 cards, 20 in every printing/); assert.match(h, /Unlimited<\/li><li><i class="a o" data-l="1"><\/i>1st Edition<\/li>/); assert.equal(ids(h).length, 20);
});
test('versions of no common kind get lines of their own at the end', () => { const h = sheetsOf(set([...row(1, 20, 20, ['Normal', 'Reverse Holo']), ...of(21, 20, ['Holofoil', 'Cosmos Holofoil'], { name: 'Snivy 21' })])).html; assert.match(h, /<li class="h">Other versions<\/li>.*Snivy, Cosmos Holofoil</); assert.equal(ids(h).length, 42); });
test('everything has room: no row under 3.4 millimeters, no name wider than its column', () => {
  for (const [n, long] of [[12, 'Pikachu'], [150, 'Professor’s Research (Professor Willow)'], [260, 'Team Rocket’s Articuno'], [420, 'Pokémon Center Lady']]) {
    const s = set(row(1, n, n, ['Normal', 'Reverse Holo'], {}).map(c => ({ ...c, name: `${long} ${parseInt(c.no)}` }))), { html, sheets } = sheetsOf(s, { domain: 'example.com' }); assert.equal(sheets, Math.ceil(n / (4 * MOST)));
    for (const h of html.split('<section ').slice(1)) {
      const v = k => +h.match(new RegExp(`--${k}:([\\d.]+)`))[1], cols = v('c'), high = v('high'), size = v('size'); for (const ol of h.match(/<ol>.*?<\/ol>/g)) assert.ok((ol.match(/<li/g).length * high) <= ROOM + .3, `${n}: a column is higher than the sheet`); assert.ok(high >= 3.45 && TOP + HEAD + ROOM + 2.1 + 4.2 <= HIGH, 'the line under the head and the last line fit too');
      const room = (WIDTH - 4 * (cols - 1)) / cols - v('k') * v('box') * 1.4 - v('no') * size - .38 * size; for (const [, em, name] of h.matchAll(/<span(?: style="font-size:([\d.]+)em")?>([^<]+)<\/span><\/li>/g)) if (+(em ?? 1) > .6) assert.ok(wide(name) * size * (em ?? 1) <= room + .05, `${name} is wider than its column`);
    }
  }
});
test('which sets have one, and the page that lists them', () => {
  const l = [set(row(1, 10, 10)), set(row(1, 10, 10), { slug: 'newer', name: 'Newer <b>', d: 202201, era: 'two' }), set(row(1, 10, 10), { slug: 'mixed', mixed: true }), set(row(1, 10, 10), { slug: 'soon', soon: '2027-01-01' })]; assert.deepEqual(listed(l).map(s => s.slug), ['test-set', 'newer']);
  const { html, count } = checklistIndex({ sets: l, eras: [{ slug: 'one', name: 'One' }, { slug: 'two', name: 'Two' }] }); assert.equal(count, 2); assert.match(html, /<h2>Two<\/h2>.*Newer &#60;b&#62;.*<h2>One<\/h2>/s); assert.equal(html.match(/<a href="checklist\//g).length, 2);
});
test('the pages: a title that fits, where the set is, both ways to print, nothing left to fill in', () => {
  const s = set([...row(1, 10, 10, ['Normal', 'Reverse Holo'])]), all = pages({ lists: { sets: [s], eras: [{ slug: 'one', name: 'One' }] } }), at = all['checklist/test-set.html'], list = all['checklist.html']; assert.match(at, /<title>Test Set checklist to print · /); assert.match(at, /canonical" href="https:\/\/[^/]+\/checklist\/test-set"/); assert.match(at, /description" content="A checklist of the Test Set master set: 10 cards and 10 reverse holos, on one sheet of paper\. Or print paper cards for the empty pockets of your binder\."/);
  assert.match(at, /<h1 [^>]*>Test Set <small>checklist<\/small><\/h1>/); assert.match(at, /href="set\/test-set\?print=1"/); assert.match(at, /class="goback" href="set\/test-set"/); assert.match(at, /<base href="\.\.\/">/); assert.match(list, /<a href="checklist\/test-set"/); assert.match(list, /<p>1 sets?<\/p>/); assert.match(list, /og:description" content="Checklists of 1 /);
  for (const h of [at, list]) assert.doesNotMatch(h, /\{\{|<!--\w/); assert.ok(!Object.keys(all).some(f => f === 'sheet.html'), 'the empty sheet isn’t a page');
});
test('ticks from a collection stay on the device: the page reads the list and sends nothing', () => { const js = fs.readFileSync(new URL('../web/sheet.js', import.meta.url), 'utf8'); assert.doesNotMatch(js, /fetch|sendBeacon|XMLHttp|location|localStorage|https?:/); });
test('a set’s page and its print panel lead to it', () => { assert.match(fs.readFileSync(new URL('../web/paper.js', import.meta.url), 'utf8'), /checklist\//); });
