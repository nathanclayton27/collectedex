// The table of foils (web/app/foilkinds.js), what's known about each kind (site/foils.json), and real cards of every kind (foils.sample.json).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { foilOf } from '../web/foil.js';
import { ART } from '../web/app/foilart.js';
import { KINDS, kindOf } from '../web/app/foilkinds.js';

const json = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), SAMPLE = json('foils.sample.json'), { kinds, rarities } = json('../site/foils.json'), names = [...new Set(KINDS.map(k => k[0]))];
const whole = x => ({ ...x, area: foilOf(x), rarity: x.type });

test('real cards still have the foil they had', () => { for (const [kind, cards] of Object.entries(SAMPLE)) for (const x of cards) { const c = whole(x); assert.equal(kindOf(c)?.[0], kind, `${x.set}: ${x.name} ${x.no} (${x.id})`); assert.equal([c.area.kind, c.area.subject].filter(Boolean).join(' '), x.where, `where the foil is on ${x.set}: ${x.name} ${x.no} (${x.id})`); } });
test('every kind has a pattern that can be drawn, and a card to check it with', () => { for (const [name, pattern] of KINDS) assert.ok(ART[pattern], `${name}: ${pattern}`); for (const n of names) assert.ok(SAMPLE[n], `${n} has no card in foils.sample.json`); });
test('every kind says what it looks like, where it is and how we know', () => {
  assert.deepEqual(Object.keys(kinds).sort(), [...names].sort(), 'site/foils.json and web/app/foilkinds.js name the same kinds');
  for (const [n, list] of Object.entries(kinds)) for (const k of list) { for (const w of ['title', 'look', 'where', 'sure']) assert.ok(k[w], `${n}: ${w}`); assert.match(k.sure, /^(photo|scan|label|text|none)$/, n); if (k.sure !== 'none') assert.ok(k.sources?.length && k.sources.every(s => s.shows || s.url), `${n}, ${k.title}: how do we know?`); }
});
test('the rarities the rules were made for', () => { assert.ok(rarities.length > 25); for (const l of Object.values(SAMPLE)) for (const x of l) if (x.type) assert.ok(rarities.includes(x.type), x.type); });
