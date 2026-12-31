// One binder that several people fill (web/ours*.js), and the script for its database (supabase/shared.sql), with a stand-in for that database (ours.db.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { alike, asked, BINDERS, canShare, cellOf, COLORS, countOf, dayOf, fit, leaf, letters, listed, nameFrom, ownIn, pagesOf, PEOPLE, pocketsOf, says, seenIn, shown, stale, titleFrom, whose } from '../web/ours-plan.js';
import { shared } from '../web/ours-store.js';
import { database, RULES, SQL } from './ours.db.js';

const c = (id, grp, o = {}) => ({ id, grp, vo: 0, tags: [], sp: [6], variant: 'Holo', ...o }), CARDS = [c('1-h', 'a', { variant: 'Unlimited' }), c('2-1h', 'a', { vo: 5, variant: '1st Edition' }), c('3-n', 'b'), c('4-n', 'c', { tags: ['prize'] })], M = (id, name, seat, cards = [], looks = []) => ({ id, name, seat, cards, looks, seen: '2026-12-29' });

test('one pocket for each card, whichever version somebody has', () => {
  const p = pocketsOf(CARDS); assert.deepEqual(p.map(x => [x.id, x.all.length, x.prize]), [['1-h', 2, false], ['3-n', 1, false], ['4-n', 1, true]]); assert.deepEqual(pocketsOf([CARDS[1], CARDS[0]]).map(x => x.id), ['1-h'], 'the first version stands for it, in whatever order they come');
  const who = whose(p, [M('p', 'Papa', 1, ['2-1h']), M('m', 'Mia', 2, ['1-h', '3-n'])]); assert.deepEqual(who.map(w => w.has.map(m => m.id)), [['p', 'm'], ['m'], []]);
});
test('a Pokémon’s file holds its family; only its own cards count', () => { const l = [c('1-n', 'a', { sp: [4] }), c('2-n', 'b', { sp: [6] }), c('3-n', 'c', { sp: [4, 6] })], members = [{ id: 4, slug: 'charmander' }, { id: 6, slug: 'charizard' }]; assert.deepEqual(pocketsOf(l, { members, slug: 'charizard' }).map(p => p.id), ['2-n', '3-n']); });
test('prize cards have a pocket only where somebody has one, or there’s nothing else', () => { const p = pocketsOf(CARDS); assert.equal(shown(p, [M('p', 'Papa', 1, ['1-h'])]).length, 2); assert.equal(shown(p, [M('p', 'Papa', 1), M('m', 'Mia', 2, ['4-n'])]).length, 3); assert.equal(shown(p.slice(2), [M('p', 'Papa', 1)]).length, 1); });
test('only this binder’s cards leave the collection', () => { const mine = new Set(['2-1h', '3-n', '999-h']); assert.deepEqual(ownIn(pocketsOf(CARDS), x => mine.has(x.id)), ['2-1h', '3-n']); assert.ok(alike(['b', 'a'], ['a', 'b'])); assert.ok(!alike(['a'], ['a', 'b'])); });
test('who looks for a card counts as long as nobody has it', () => {
  const p = pocketsOf(CARDS), look = l => whose(p, l)[0].looks?.id; assert.equal(look([M('p', 'Papa', 1, [], ['1-h'])]), 'p'); assert.equal(look([M('p', 'Papa', 1, [], ['1-h']), M('m', 'Mia', 2, ['2-1h'])]), undefined); assert.equal(look([M('p', 'Papa', 1, [], ['2-1h'])]), 'p', 'also if another version was the first one then');
});
test('the views: all, nobody has, one for each', () => { const p = pocketsOf(CARDS), w = whose(p, [M('p', 'Papa', 1, ['1-h']), M('m', 'Mia', 2, ['1-h', '3-n'])]); assert.deepEqual(['all', 'none', 'p', 'm'].map(v => seenIn(v, w)), [[0, 1, 2], [2], [0], [0, 1]]); assert.equal(countOf(null, w), 2); assert.equal(countOf('m', w), 2); });
test('what it says about a card', () => {
  const p = pocketsOf(CARDS)[0], a = M('p', 'Papa', 1, ['1-h']), b = M('m', 'Mia', 2, ['2-1h']), d = M('b', 'Ben', 3), s = (l, me) => says(whose([p], l)[0], me, p);
  assert.equal(s([a], 'p'), 'You have it.'); assert.equal(s([a], 'm'), 'Papa has it.'); assert.equal(s([a, b], 'm'), 'You (1st Edition) and Papa have it.'); assert.equal(s([d], 'b'), 'Nobody has it.'); assert.equal(s([M('p', 'Papa', 1, [], ['1-h'])], 'p'), 'You’re looking for it.'); assert.equal(s([M('p', 'Papa', 1, [], ['1-h'])], 'm'), 'Papa is looking for it.');
  assert.equal(listed(['You', 'Mia', 'Ben']), 'You, Mia and Ben');
});
test('letters: one each, two where they’d be the same', () => { assert.deepEqual(letters([M('1', 'Papa', 1), M('2', 'Mia', 2), M('3', 'Max', 3), M('4', 'élodie', 4)]), { 1: 'P', 2: 'Mi', 3: 'Ma', 4: 'É' }); assert.equal(new Set(COLORS).size, PEOPLE); });
test('days', () => { const t = '2027-01-10'; assert.deepEqual(['2027-01-10', '2027-01-11', '2027-01-09', '2027-01-02', '2026-11-28', '', null].map(d => dayOf(d, t)), ['today', 'today', 'yesterday', 'Jan 2', 'Nov 28, 2026', '', '']); assert.ok(stale('2026-12-28', t) && !stale('2027-01-05', t)); });
test('names: what the page lets through, the database takes too', () => {
  for (const [said, is] of [[' Mia ', 'Mia'], ['O\'Brien', 'O’Brien'], ['Anna-Lena', 'Anna-Lena'], ['Zoë', 'Zoë'], ['José María', 'José María'], ['ミク', 'ミク'], ['mia@web.de', 'miawebde'], ['call 555-0100', 'call -'], ['www.x.com', 'wwwxcom'], ['<b>', 'b'], ['', ''], ['123', ''], ['a\u202eb\u200b', 'ab'], ['x'.repeat(40), 'x'.repeat(20)], [null, '']]) { const n = nameFrom(said); assert.equal(n, is); if (n) { assert.ok(!RULES.name.test(n), n); assert.ok([...n].length <= RULES.nameLong); assert.equal(n, n.trim()); } }
  for (const bad of ['a1', 'a@b', 'a.b', 'a/b', 'a:b', '<i>', 'a\nb', 'a\u202eb', 'a\u200bb', 'a_b', '“a”', 'a,b']) assert.ok(RULES.name.test(bad), bad);
  // Every sign there is, one by one: what's left of it, the database takes. And no letter it takes is lost here (dressed-up ones become ordinary).
  const lost = [], refused = []; for (let i = 32; i < 0x110000; i++) { if (i >= 0xd800 && i < 0xe000) continue; const c = String.fromCodePoint(i), n = nameFrom(`a${c}b`); if (RULES.name.test(n) || [...n].length > RULES.nameLong) refused.push(i.toString(16)); if (/\p{L}/u.test(c) && !RULES.name.test(c) && nameFrom(`a${c}b`) === 'ab') lost.push(i.toString(16)); const t = titleFrom(`a${c}b`); if (RULES.title.test(t)) refused.push('title ' + i.toString(16)); } assert.deepEqual(refused, []); assert.deepEqual(lost, []);
  for (const [said, is] of [['奈々', '奈々'], ['𝓜𝓲𝓪', 'Mia'], ['ＭＩＡ', 'MIA'], ['５５５０１００', ''], ['٥٥٥٠١٠٠', ''], ['\u3164\u3164', ''], ['Mia 😀', 'Mia'], ['e\u0301lodie', 'élodie']]) assert.equal(nameFrom(said), is, said); assert.equal(titleFrom('\u3164\u2800'), '');
  assert.equal(titleFrom('  Base\n Set\u200b '), 'Base Set'); for (const t of ['Base Set', '151', 'Nidoran ♀', 'Lt. Surge’s Pikachu ★']) assert.ok(!RULES.title.test(titleFrom(t)) && titleFrom(t) === t, t);
});
test('which binders can be shared, and their addresses', () => {
  for (const key of ['set=base-set', 'p=charizard', 't=misty', 'artist=yuka-morii', 'kind=gold-star', 'c=ex-series']) { assert.ok(canShare({ key }), key); assert.ok(RULES.address.test(key)); assert.deepEqual(asked(`#start=${key}`), { start: key }); } for (const b of [null, { key: 'mine=all' }, { key: 'made=x' }, { key: 'cards=AAA' }, { key: 'kind=common', large: true }, { key: 'c=first-cards', dex: true }, { key: 'set=x', ids: () => [] }]) assert.ok(!canShare(b));
  const id = '5382734d-9701-4784-ab3a-106b37a3cf16', code = 'ab'.repeat(16); assert.deepEqual(asked('#' + id), { id }); assert.deepEqual(asked(`#join=${code}.`), { join: code }); assert.deepEqual(asked('#join=ab'), { join: '' }); assert.deepEqual(asked('#start=mine=all'), {}); assert.deepEqual(asked('#<b>'), {}); assert.deepEqual(asked(''), {});
});
test('where they lie: all on the screen, or as narrow as they may be and then it scrolls', () => {
  for (const [n, w, h] of [[102, 358, 370], [102, 1040, 700], [18, 358, 400], [1, 358, 400], [64, 500, 900]]) { const f = fit(n, w, h), rows = Math.ceil(n / f.cols); assert.ok(!f.scrolls && f.cols * f.w + (f.cols - 1) * f.g <= w + .01 && rows * f.w * 1.397 + (rows - 1) * f.g <= h + .5, JSON.stringify([n, w, h, f])); }
  const f = fit(1800, 358, 370); assert.ok(f.scrolls && f.w >= 26 && f.cols * f.w + (f.cols - 1) * f.g <= 358); assert.ok(fit(0, 300, 300).w > 0); const l = leaf(1040, 700, true); assert.ok(6 * l.w + 6 * l.g + l.mid <= 1040 && 3 * l.w * 1.397 + 2 * l.g <= 700);
  assert.deepEqual([0, 8, 9, 17].map(i => cellOf(i, true)), [[1, 1], [3, 3], [1, 5], [3, 7]]); assert.deepEqual([9, 17].map(i => cellOf(i, false)), [[1, 1], [3, 3]]); assert.equal(pagesOf(102), 12); assert.equal(pagesOf(0), 1);
});

// ── with the stand-in ──
const start = async (o = {}) => { const db = database(o), as = who => shared(db.as(who)), id = await as('papa').start('set=base-set', 'Base Set', 'Papa'), into = async (who, name) => as(who).join(await as('papa').invite(id), name); return { db, as, id, into }; }, why = async p => { try { await p; return 'fine'; } catch (e) { return e.why; } };
test('starting one, letting somebody in, and what each sees', async () => {
  const { as, id, into, db } = await start(); assert.equal(await into('mia', 'Mia'), id); await as('mia').save(id, ['1-h', '3-n']); const b = await as('papa').open(id);
  assert.deepEqual(b.members.map(m => [m.name, m.seat, m.cards]), [['Papa', 1, []], ['Mia', 2, ['1-h', '3-n']]]); assert.equal(b.members[0].id, b.me); assert.equal(await as('papa').open(id, b.changes), null, 'nothing new: next to nothing is sent'); assert.ok(!JSON.stringify(b).includes('mia'), 'no account’s number'); assert.deepEqual((await as('mia').list()).map(x => [x.title, x.cards, x.members.length]), [['Base Set', ['1-h', '3-n'], 2]]);
  for (const who of ['stranger', null]) for (const f of [x => x.open(id), x => x.save(id, []), x => x.look(id, '1-h', true), x => x.invite(id), x => x.leave(id), x => x.end(id)]) assert.equal(await why(f(as(who))), who ? 'gone' : 'out'); assert.equal(await why(as('stranger').open('5382734d-9701-4784-ab3a-106b37a3cf16')), 'gone', 'the same as for one that isn’t there'); assert.equal(db.rows().binders, 1);
});
test('a code: once, for a day, and nothing tells whether there ever was one', async () => {
  const clock = { t: Date.UTC(2026, 11, 29) }, { as, id, into, db } = await start({ now: () => clock.t }), code = await as('papa').invite(id); assert.match(code, /^[0-9a-f]{32}$/); await as('mia').join(code, 'Mia'); assert.equal(await why(as('ben').join(code, 'Ben')), 'code'); assert.equal(await why(as('ben').join('f'.repeat(32), 'Ben')), 'code');
  const old = await as('papa').invite(id); clock.t += 864e5 + 1; assert.equal(await why(as('ben').join(old, 'Ben')), 'code'); const good = await as('papa').invite(id); assert.equal(await as('mia').join(good, 'Mia'), id, 'who’s in it already just comes in'); assert.equal(await why(as('ben').join(good, 'b3n')), 'name'); assert.equal(await as('ben').join(good, 'Ben'), id, 'and the code was still good');
  const l = []; for (let i = 0; i < 6; i++) { l.push(await as('ben').invite(id)); clock.t += 1000; } assert.equal(db.rows().codes, RULES.codes); assert.equal(await why(as('zoe').join(l[0], 'Zoë')), 'code', 'a sixth takes the place of the oldest'); assert.equal(await as('zoe').join(l[1], 'Zoë'), id);
});
test('guessing gets slow', async () => { const clock = { t: 1e12 }, { as, id } = await start({ now: () => clock.t }), good = await as('papa').invite(id); for (let i = 0; i < RULES.tries; i++) assert.equal(await why(as('ben').join('0'.repeat(32), 'Ben')), 'code'); assert.equal(await why(as('ben').join(good, 'Ben')), 'slow'); assert.equal(await as('mia').join(good, 'Mia'), id, 'only for the one who guesses'); clock.t += 36e5 + 1; assert.equal(await why(as('ben').join(good, 'Ben')), 'code'); });
test('six people, ten binders', async () => {
  const { as, id, into } = await start(), spare = await as('papa').invite(id); for (const n of ['b', 'c', 'd', 'e', 'f']) await into(n, n.toUpperCase()); assert.equal(await why(as('papa').invite(id)), 'full'); assert.equal(await why(as('g').join(spare, 'G')), 'full'); await as('c').leave(id); assert.equal(await as('g').join(spare, 'G'), id); assert.deepEqual((await as('g').open(id)).members.map(m => m.seat).sort(), [1, 2, 3, 4, 5, 6]);
  for (let i = 0; i < 9; i++) await as('papa').start('p=mew', 'Mew', 'Papa'); assert.equal(await why(as('papa').start('p=mew', 'Mew', 'Papa')), 'ten'); assert.equal(PEOPLE, RULES.people); assert.equal(BINDERS, RULES.binders);
});
test('leaving, removing, ending, and who’s in charge then', async () => {
  const { as, id, into, db } = await start(); await into('mia', 'Mia'); await into('ben', 'Ben'); const b = await as('mia').open(id), ben = b.members[2].id; await as('ben').save(id, ['1-h']); const kept = await as('ben').invite(id);
  assert.equal(await why(as('mia').leave(id, ben)), 'first'); assert.equal(await why(as('mia').end(id)), 'first'); await as('papa').leave(id, ben); assert.equal(await why(as('ben').open(id)), 'gone'); assert.equal(await why(as('ben').join(kept, 'Ben')), 'code', 'a code kept in the pocket doesn’t help'); assert.ok(!JSON.stringify(await as('mia').open(id)).includes('1-h'), 'the cards went along');
  await into('zoe', 'Zoë'); await as('papa').leave(id); assert.equal((await as('zoe').open(id)).members[0].name, 'Mia'); await as('mia').end(id); assert.equal(await why(as('zoe').open(id)), 'gone'); assert.deepEqual(db.rows().members, 0);
  const x = await start(); await x.into('mia', 'Mia'); x.db.gone('papa'); assert.equal((await x.as('mia').open(x.id)).members[0].name, 'Mia', 'a deleted account: the next one takes over'); x.db.gone('mia'); assert.deepEqual(x.db.rows(), { binders: 0, members: 0, codes: 0, tries: 0 }, 'and with the last one nothing is left');
});
test('two people at once: nobody’s marks get lost', async () => {
  const { as, id, into } = await start(); await into('mia', 'Mia'); await Promise.all([as('papa').save(id, ['1-h']), as('mia').save(id, ['3-n']), as('papa').look(id, '4-n', true)]); let b = await as('papa').open(id); assert.deepEqual(b.members.map(m => m.cards), [['1-h'], ['3-n']]); assert.deepEqual(b.members[0].looks, ['4-n']);
  assert.equal(await why(as('mia').look(id, '4-n', true)), 'taken'); await as('papa').look(id, '4-n', false); await as('mia').look(id, '4-n', true); b = await as('papa').open(id); assert.deepEqual(b.members.map(m => m.looks), [[], ['4-n']]);
});
test('no more than fits, and only card ids', async () => { const { as, id } = await start(); assert.equal(await why(as('papa').save(id, ['1 h'])), 'again'); assert.equal(await why(as('papa').save(id, Array.from({ length: 5000 }, (_, i) => `${100000 + i}-1h`))), 'again'); assert.equal(await why(as('papa').save(id, Array.from({ length: 3447 }, (_, i) => `${100000 + i}-n`))), 'fine'); assert.equal(await why(as('papa').start('mine=all', 'x', 'Papa')), 'again'); });
test('a no says what it’s about', async () => {
  const { as, id } = await start(), said = async e => why(shared(async () => { throw Object.assign(new Error(e.message ?? 'x'), e); }).list()); assert.equal(await why(as('papa').start('set=x', 'A\u3164', 'Papa')), 'title'); assert.equal(await why(as('papa').start('set=x', 'A', 'a1')), 'name'); assert.equal(await said({ code: 'PGRST303', message: 'JWT expired' }), 'out'); assert.equal(await said({ code: 'PGRST301' }), 'out'); assert.equal(await said({ code: 'PT429', message: 'later' }), 'later');
  const words = fs.readFileSync(new URL('../web/ours.js', import.meta.url), 'utf8').match(/^const NO = \{(.*?)\}, no = /m)[1]; for (const k of ['code', 'full', 'ten', 'slow', 'name', 'title', 'gone', 'out', 'first', 'line', 'again', 'later']) assert.match(words, new RegExp(`\\b${k}: '`), `the page has words for "${k}"`);
});
test('taking invites back: none that’s open works any more, and nobody is taken out', async () => {
  const { as, id } = await start(), a = await as('papa').invite(id), b = await as('papa').invite(id); await as('mia').join(a, 'Mia'); const c = await as('mia').invite(id); assert.equal(await why(as('mia').recall(id)), 'first', 'only the one in charge can'); await as('papa').recall(id); for (const x of [b, c]) assert.equal(await why(as('ben').join(x, 'Ben')), 'code'); assert.equal((await as('papa').open(id)).members.length, 2); await as('ben').join(await as('papa').invite(id), 'Ben'); assert.equal((await as('papa').open(id)).members.length, 3, 'a new one works');
});
test('no answer at all is something else than a no', async () => { const down = shared(async () => { throw new TypeError('Failed to fetch'); }); assert.equal(await why(down.list()), 'line'); assert.equal(await why(shared(async () => { throw Object.assign(new Error('x'), { code: '57014' }); }).list()), 'again'); });

// ── the script, which only the site's owner runs ──
const FUNCTIONS = [...SQL.matchAll(/^create or replace function public\.(\w+)\(([^)]*)\) returns ([^\n]*?) language (\w+) ([^\n]*)/gm)].map(([, name, args, , , rest]) => ({ name, args: args.split(', ').filter(Boolean).map(a => a.replace(/ default .*/, '').split(' ')), rest })), code = SQL.replace(/^\s*--.*$/gm, '').replace(/ -- .*$/gm, '');
test('the script: all or nothing, and it can run again', () => {
  assert.equal(code.trim().split('\n')[0], 'begin;'); assert.equal(code.match(/^commit;$/gm).length, 1); for (const s of code.matchAll(/^create (?!or replace function)(\w+)[^\n]*/gm)) { if (/^(table|index)/.test(s[1])) assert.match(s[0], /if not exists/); else { const [, kind, name] = s[0].match(/^create (policy|trigger) ("[^"]+"|\w+)/); assert.ok(code.includes(`drop ${kind} if exists ${name}`), s[0]); } }
  assert.equal((code.match(/\$\$/g).length) % 2, 0); let deep = 0; for (const ch of code.replace(/'[^']*'/g, "''")) { deep += ch === '(' ? 1 : ch === ')' ? -1 : 0; assert.ok(deep >= 0); } assert.equal(deep, 0, 'every bracket is closed');
});
test('the script: every function has an empty search_path, a fixed role and is closed to strangers', () => {
  assert.equal(FUNCTIONS.length, 12); const list = verb => code.match(new RegExp(`^${verb} on function ([\\s\\S]*?) (?:from|to) ([a-z, ]+);`, 'm')), names = m => [...m[1].matchAll(/public\.(\w+)\(([^)]*)\)/g)].map(x => `${x[1]}(${x[2]})`).sort(), sign = f => `${f.name}(${f.args.map(a => a[1]).join(', ')})`;
  for (const f of FUNCTIONS) { assert.match(f.rest, /set search_path = ''/, f.name); assert.match(f.rest, /^(list|open)_/.test(f.name) ? /security invoker/ : /security definer/, f.name); }
  assert.deepEqual(names(list('revoke all')), FUNCTIONS.map(sign).sort()); assert.equal(list('revoke all')[2], 'public, anon, authenticated'); assert.deepEqual(names(list('grant execute')), FUNCTIONS.filter(f => !/^(shared_changed|lock_shared)$/.test(f.name)).map(sign).sort()); assert.equal(list('grant execute')[2], 'authenticated'); assert.ok(!/ to (anon|public)\b/.test(code));
  // Whoever writes proves first that they're in it, or that they're signed in.
  for (const f of FUNCTIONS.filter(f => /^(invite|save|look|leave|end)_/.test(f.name))) assert.match(code, new RegExp(`function public\\.${f.name}\\([^\\n]*\\n\\s*declare mine uuid := public\\.lock_shared\\(which\\)`), f.name); for (const n of ['start_shared', 'join_shared']) assert.match(code, new RegExp(`function public\\.${n}\\([\\s\\S]*?begin\\n\\s*if who is null then raise exception 'not signed in'`), n);
});
test('the script: tables with rules on their rows, nobody writes, and secrets stay in', () => {
  const tables = [...code.matchAll(/create table if not exists public\.(\w+)/g)].map(m => m[1]); assert.deepEqual(tables, ['shared_binders', 'shared_members', 'shared_codes', 'shared_tries']); for (const t of tables) { assert.match(code, new RegExp(`alter table public\\.${t}\\s+enable row level security`)); assert.ok(code.match(/revoke all on (public\.[^;]*) from public, anon, authenticated;/)[1].includes(t)); }
  const grants = [...code.matchAll(/^grant (?!execute)([^;]*);/gm)].map(m => m[1]); assert.equal(grants.length, 2); for (const g of grants) { assert.match(g, /^select \(/); assert.match(g, /to authenticated$/); assert.doesNotMatch(g, /user_id|shared_codes|shared_tries/); } assert.equal(code.match(/create policy/g).length, 2); assert.ok(!/force row level security|for (insert|update|delete|all) to/.test(code));
  assert.equal(code.match(/references auth\.users on delete cascade/g).length, 2); assert.equal(code.match(/references public\.\w+ on delete cascade/g).length, 2); assert.doesNotMatch(code, /references [\w.]+(?! on delete cascade)[,\s]*$/m);
});
test('the page calls only what the script has, with its names', async () => {
  const seen = []; const s = shared(async (name, args) => { seen.push([name, Object.keys(args)]); return {}; }); await s.list(); await s.open('x'); await s.start('a', 'b', 'c'); await s.invite('x'); await s.join('a', 'b'); await s.save('x', []); await s.look('x', 'y', true); await s.leave('x'); await s.end('x'); await s.recall('x');
  assert.equal(seen.length, 10); for (const [name, args] of seen) { const f = FUNCTIONS.find(x => x.name === name); assert.ok(f, name); assert.deepEqual(args, f.args.map(a => a[0]), name); }
});
test('switched off, nothing of it is on the site', async () => {
  const { pages } = await import('../build/build.js'), cloud = JSON.parse(fs.readFileSync(new URL('../site/cloud.json', import.meta.url))), off = pages({ cloud: { ...cloud, shared: undefined } }), on = pages({ cloud: { ...cloud, shared: true } }); assert.equal(cloud.shared, true, 'on since December 31, 2026, when shared.sql had run');
  assert.ok(!off['ours.html']); for (const [f, h] of Object.entries(off)) assert.doesNotMatch(h, /ours[-.](?:css|js|html)|href="ours|"shared"/, f); assert.match(on['ours.html'], /<meta name="robots" content="noindex">/); assert.match(on['ours.html'], /"shared":true/);
  const read = f => fs.readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'); for (const f of ['account.js', 'app/engine.js', 'phone.js', 'sync.js']) assert.doesNotMatch(read(f), /^import [^\n]*ours/m, `${f} doesn’t load it`); assert.match(read('account.js'), /o\.cloud\?\.shared && lazy\(\(\) => import\('\.\/ours-send\.js'\)\)/);
  const same = read('app/engine.js').match(/withOthers = b => TOGETHER && (\/.*?\/)\.test\(b\?\.key\)/)[1]; for (const k of ['p', 'set', 'artist', 't', 'c', 'kind', 'mine', 'made', 'n', 'foil', 'cards', 'plan', 'wish']) assert.equal(new RegExp(same.slice(1, -1)).test(k + '=x'), canShare({ key: k + '=x' }), k);
});
