// A trade as a link, and what taking it over does to someone's cards: nothing lost, nothing doubled, never twice, and all of it can be taken back.
import assert from 'node:assert/strict'; import { beforeEach, test } from 'node:test';
const box = new Map(); let full = () => false; globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { if (full(k, String(v))) throw new Error('QuotaExceededError'); box.set(k, String(v)); } };
const { have, putSince, since, store, wish } = await import('../web/pages.js'), { copies, putCopies, spares } = await import('../web/copies.js'), S = await import('../web/swaps.js'), { code } = await import('../web/swapcode.js');
const { carry, daysDone, doneAs, inSet, kept, listed, MOST, nameOf, note, pack, recordOf, RICH, seal, setWear, Table, today, tookFrom, turned, undo, unpack, wears } = S;
const A = '100-n', B = '200-r', C = '300-h', D = '400', E = '500-1h', F = '600-u', x = (...ids) => ids.map(id => ({ id })), look = () => JSON.stringify([have.list().sort(), Object.entries(copies()).sort(), Object.entries(since()).sort(), wish.list().sort()]);
beforeEach(() => { full = () => false; box.clear(); have.replace([]); wish.replace([]); putCopies({}); });
const start = () => { have.replace([A, B, C]); putCopies({ [A]: 3, [B]: 2 }); putSince({ [A]: 20500, [C]: 20600 }, true); wish.replace([E]); return look(); };

// ── the link ──
test('a link brings back the trade: cards, how many, conditions, money and name', () => {
  const t = seal({ give: [{ id: C, wear: 'LP' }, { id: A }, { id: A, wear: 'NM' }, { id: A }], get: [{ id: '610656-h', wear: 'DM' }, { id: D }], money: 450, name: '  Zoë  &   Sam ' }), back = unpack(`#swap=${t.code}`), of = l => l.map(c => c.id + c.wear).sort();
  assert.deepEqual(of(back.give), [A, A, `${A}NM`, `${C}LP`].sort()); assert.deepEqual(of(back.get), [D, '610656-hDM'].sort()); assert.equal(back.money, 450); assert.equal(back.name, 'Zoë & Sam'); assert.equal(back.id, t.id); assert.match(t.code, /^[\w-]+[A-Za-z0-9]$/); assert.deepEqual(turned(turned(back)), back); assert.equal(turned(back).money, -450);
  for (const f of ['', 'n', 'r', 'h', '1', 'u', '1h', 'uh']) { const id = f ? `98765432-${f}` : '98765432'; assert.equal(unpack(`swap=${seal({ give: [{ id }], get: [] }).code}`).give[0].id, id); }
});
test('it stays short enough for a code: one card each, and thirty on either side', () => {
  const link = (n, name) => `https://collectedex.com/trade#swap=${seal({ give: x(...Array.from({ length: n }, (_, i) => `${42000 + i * 9173}-h`)), get: x(...Array.from({ length: n }, (_, i) => `${91000 + i * 17011}-r`)), money: 1234567, name }).code}`;
  const one = link(1, 'Maximilian-Alexander-Jos'), thirty = link(30, 'Maximilian-Alexander-Jos'), most = link(MOST, 'Maximilian-Alexander-Jos'); assert.ok(one.length < 110, one.length); assert.ok(thirty.length <= 330, thirty.length); assert.ok(most.length < 580, most.length);
  assert.ok(code(link(2, 'Sam')).version <= 6); assert.ok(code(thirty).version <= 12, code(thirty).version); assert.ok(code(most).version <= 16, code(most).version);
});
test('a link that lost something, or was changed, is no trade at all', () => {
  const { code: t } = seal({ give: x(A, B, C), get: x(D, E), money: 100, name: 'Sam' }); for (let i = 0; i < t.length; i++) assert.equal(unpack(`swap=${t.slice(0, i)}`), null, `cut after ${i}`); let wrong = 0; for (let i = 0; i < t.length; i++) for (const c of 'Aa0_') if (c !== t[i]) { const r = unpack(`swap=${t.slice(0, i)}${c}${t.slice(i + 1)}`); if (r && !(i === t.length - 1)) wrong++; } assert.equal(wrong, 0);
  for (const s of ['', 'swap=', '#swap=!!!', '#swap=AAAA', '#trade=abc', null, undefined, 'swap=' + 'A'.repeat(5000), `swap=${'_'.repeat(60)}`]) assert.equal(unpack(s), null, String(s).slice(0, 20));
  for (const end of ['.', ')', '!', '*', '_', '__', '-', ' and so on', '&x=1', '~a']) assert.equal(unpack(`#swap=${t}${end}`)?.code, t, `with ${end} at the end`);
});
// Someone who knows how the check sum works can write any link they like.
const forge = (bytes, form = 1) => { const all = [form, ...bytes]; let h = 2166136261; for (const b of all) h = Math.imul(h ^ b, 16777619); h ^= h >>> 15; return 'swap=' + btoa(String.fromCharCode(form, h >>> 16 & 255, h >>> 8 & 255, h & 255, ...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const num = n => { const out = []; while (n > 127) { out.push(n % 128 + 128); n = Math.floor(n / 128); } out.push(n); return out; }, ID = [1, 2, 3, 4, 5, 6], key = num((100 * 8 + 1) * 6), said = s => { const b = [...new TextEncoder().encode(s)]; return [...num(b.length), ...b]; };
test('a link made to do harm: numbers are limited, names are plain text', () => {
  assert.equal(unpack(forge([0, 1, ...key, 0, 0, ...ID])).give[0].id, A); // the forger's tool works
  const bad = { 'too much money': [...num(RICH + 1), 1, ...key, 0, 0, ...ID], 'too many cards': [0, ...num(MOST + 1), ...Array.from({ length: MOST + 1 }, (_, i) => i ? [0] : key).flat(), 0, 0, ...ID], 'a card with number 0': [0, 1, 0, 0, 0, ...ID], 'a card with a number of many digits': [0, 1, ...num(48e8), 0, 0, ...ID], 'no end to a number': [0, 1, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, ...ID], 'nothing in it': [0, 0, 0, 0, ...ID], 'more after the end': [0, 1, ...key, 0, 0, ...ID, 7], 'letters that aren’t any': [0, 1, ...key, 0, 2, 255, 254, ...ID], 'a name longer than the link': [0, 1, ...key, 0, 90, 65, ...ID] };
  for (const [what, b] of Object.entries(bad)) assert.equal(unpack(forge(b)), null, what);
  const named = s => unpack(forge([0, 1, ...key, 0, ...said(s), ...ID])).name; assert.equal(named('<img src=x onerror=alert(1)>'), 'img srcx onerroralert1'); assert.equal(named('\u202Emas\u0000\n\tx'), 'mas x'); assert.equal(named('z\u0310\u0310\u0310\u0310\u0310\u0310'), 'z\u0310'); assert.equal([...named('W'.repeat(80))].length, 24); assert.equal(named(' .’- '), ''); assert.equal(nameOf(null), '');
  assert.deepEqual(unpack(forge([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], 2)), { newer: true }); assert.equal(unpack('swap=' + btoa(String.fromCharCode(2, 9, 9, 9, ...Array(20).fill(7))).replace(/=+$/, '')), null);
});
test('a card without a number of its own can’t be in a link', () => { assert.equal(S.canSend('x-1'), false); assert.equal(S.canSend('5-zz'), false); assert.equal(S.canSend(A), true); assert.throws(() => pack({ id: 'AAAAAAAA', give: x('5-zz'), get: [] })); });

// ── the table ──
test('sums in cents, and how far apart they are', () => {
  const t = new Table(), usd = n => '$' + n.toFixed(2), c = (id, price) => ({ id, price }); assert.equal(t.apart(usd), ''); assert.equal(t.bare, true); const a = t.put('me', c(A, .1), 'LP'); t.put('me', c(A, .2)); t.put('sam', c(B, .3)); assert.equal(t.sum('me'), 30); assert.equal(t.apart(usd), 'The same on both sides'); t.money = 400; assert.equal(t.apart(usd), 'You give $4.00 more than you get'); t.money = -500; assert.equal(t.sum('sam'), 530); assert.equal(t.apart(usd), 'You give $5.00 less than you get');
  assert.equal(t.count('me', A), 2); assert.equal(t.take(a), true); assert.equal(t.take(a), false); assert.equal(t.count('me', A), 1); t.put('me', c(D, null)); t.money = 0; assert.equal(t.sum('me'), 20); t.clear(); assert.ok(t.bare);
});
test('names in a row, and how far a set is', () => {
  assert.equal(listed(['Mew']), 'Mew'); assert.equal(listed(['Mew', 'Gengar']), 'Mew and Gengar'); assert.equal(listed(['a', 'b', 'c', 'd']), 'a, b, c and d'); assert.equal(listed(['a', 'b', 'c', 'd', 'e', 'f']), 'a, b, c and 3 more'); const all = [{ id: '1', grp: 'x' }, { id: '2', grp: 'x' }, { id: '3', grp: 'y' }, { id: '4', grp: 'z', tags: ['prize'] }]; assert.deepEqual(inSet(all, c => c.id === '2'), { have: 1, of: 2 }); assert.deepEqual(inSet(all, c => c.id === '4'), { have: 1, of: 3 });
});

test('money on top is written to the cent', () => { assert.deepEqual([0, 400, 450, 123450, RICH].map(S.exact), ['$0', '$4', '$4.50', '$1,234.50', '$99,999']); });
test('a pile stays in its box, with something to hit of every card', () => {
  for (const [w, h, least] of [[161, 60, 44], [174, 76, 44], [174, 120, 44], [330, 190, 44], [286, 190, 18], [350, 190, 18], [350, 90, 18]]) for (let n = 1; n <= MOST; n++) {
    const o = S.arrange(n, w, h, least), at = `${n} cards in ${w} by ${h}`; assert.ok(o.rows * o.per >= n && (o.rows - 1) * o.per < n, at); assert.ok(o.rows * o.ch + (o.rows - 1) * o.gap <= h + .01, at); if (!o.long) assert.ok((o.per - 1) * o.step + o.cw <= w + .01, at); if (o.per > 1) assert.ok(o.step >= Math.min(least, o.cw + o.gap) - .01, at); assert.ok(o.ch >= Math.min(h, 49) && o.cw >= Math.min(least, h * 63 / 88) - .01, at);
  }
});

// ── into the collection ──
test('a trade at one’s own table: copies go down, new cards come in with today’s date and leave the wish list', async () => {
  start(); const t = seal({ give: x(A, A, B), get: x(E, D, D, C) }), r = await carry(t, { side: 'made', who: 'Sam' }); assert.ok(r.ok);
  assert.deepEqual(have.list().sort(), [A, B, C, D, E].sort()); assert.deepEqual(copies(), { [C]: 2, [D]: 2 }); assert.deepEqual(since(), { [A]: 20500, [C]: 20600, [E]: today(), [D]: today() }); assert.deepEqual(wish.list(), []); assert.equal(doneAs(t.id), 'made'); assert.equal(recordOf(t.id).who, 'Sam'); assert.deepEqual(spares().sort(), [[C, 1], [D, 1]]);
});
test('from someone’s link: also a card there’s just one of, or none', async () => {
  start(); const t = seal({ give: x(C, F, A), get: x(D) }); const r = await carry(t, { side: 'took' }); assert.ok(r.ok); assert.deepEqual(have.list().sort(), [A, B, D].sort()); assert.deepEqual(copies(), { [A]: 2, [B]: 2 }); assert.deepEqual(since(), { [A]: 20500, [D]: today() }); assert.equal(doneAs(t.id), 'took'); await undo(t.id); assert.deepEqual(have.list().sort(), [A, B, C]); assert.deepEqual(since(), { [A]: 20500, [C]: 20600 });
});
test('never twice', async () => { start(); const t = seal({ give: x(A), get: x(D) }); await carry(t, { side: 'took' }); const once = look(); for (let i = 0; i < 3; i++) assert.deepEqual(await carry(unpack(`swap=${t.code}`), { side: 'took' }), { no: 'done' }); assert.equal(look(), once); assert.deepEqual((await Promise.all([1, 2, 3].map(() => carry(seal({ ...t, give: x(B) }), { side: 'took' })))).filter(r => r.ok).length, 3); });
test('the same trade at the same moment, from three places: once', async () => { start(); const t = seal({ give: x(A), get: x(A, D) }), all = await Promise.all([1, 2, 3].map(() => carry(t, { side: 'took' }))); assert.equal(all.filter(r => r.ok).length, 1); assert.deepEqual(copies(), { [A]: 3, [B]: 2 }); assert.equal(kept().length, 1); });
test('Undo: everything as it was, to the day', async () => {
  const before = start(); for (const [give, get] of [[[A, A], [D, E]], [[A, B], [E, C, C]], [[A], [A]], [[], [D]], [[A], []]]) { const t = seal({ give: x(...give), get: x(...get) }); assert.ok((await carry(t, { side: 'made' })).ok); assert.equal(await undo(t.id), true); assert.equal(look(), before, `${give} for ${get}`); assert.equal(doneAs(t.id), null); assert.equal(S.tookBack(t.id), true); assert.equal(await undo(t.id), false); assert.equal(look(), before); assert.ok((await carry(t, { side: 'made' })).ok); await undo(t.id); }
});
test('Undo later: what was marked since then stays', async () => {
  start(); const t = seal({ give: x(A), get: x(D, E) }); await carry(t, { side: 'made' }); have.mark({ id: F, pid: '600' }, true); putCopies({ ...copies(), [D]: 3 }); have.mark({ id: E, pid: '500' }, false); await undo(t.id); assert.deepEqual(have.list().sort(), [A, B, C, D, F].sort()); assert.deepEqual(copies(), { [A]: 3, [B]: 2, [D]: 2 }); assert.deepEqual(wish.list(), [E]);
});
test('Undo works after the page was closed, and in another tab', async () => { const before = start(), t = seal({ give: x(A, B), get: x(E) }); await carry(t, { side: 'made' }); const other = await import('../web/swaps.js?again'); assert.equal(other.doneAs(t.id), 'made'); assert.equal(await other.undo(t.id), true); assert.equal(look(), before); });
test('another tab was faster: nothing happens', async () => {
  start(); const two = { [A]: 3 }; putCopies(two); assert.deepEqual(await carry(seal({ give: x(A, A, A), get: [] }), { side: 'made' }), { no: 'gone' }); assert.deepEqual(await carry(seal({ give: x(C), get: [] }), { side: 'made' }), { no: 'gone' }, 'one of each stays'); assert.ok((await carry(seal({ give: [{ id: C, only: true }], get: [] }), { side: 'made' })).ok, 'unless it was meant');
  const stock = new Map([[D, 2]]), get = () => carry(seal({ give: [], get: x(D) }), { side: 'made', list: 'theirs', stock }); assert.ok((await get()).ok); assert.ok((await get()).ok); assert.deepEqual(await get(), { no: 'gone' }); assert.deepEqual([...tookFrom('theirs')], [[D, 2]]); assert.equal(tookFrom('').size, 0); assert.equal(tookFrom('other').size, 0); assert.deepEqual(copies(), { [A]: 3, [D]: 2 });
});
test('no more than 99 of a card, and Undo counts right then too', async () => { start(); putCopies({ [A]: 98, [B]: 2 }); const before = look(), t = seal({ give: [], get: x(A, A, A, A) }); await carry(t, { side: 'made' }); assert.equal(copies()[A], 99); await undo(t.id); assert.equal(look(), before); });
test('a browser without room: all or nothing, whichever list it is that doesn’t fit', async () => {
  for (const k of ['binder-swaps', 'binder-swapped', 'binder-have', 'binder-copies', 'binder-since', 'binder-wish']) { box.clear(); have.replace([]); wish.replace([]); putCopies({}); const before = start(), t = seal({ give: x(A), get: x(E, D, D) }); let n = 0; full = (at, v) => at === k && v.length > (box.get(k)?.length ?? 0) || at === k && k === 'binder-wish' && !n++; assert.deepEqual(await carry(t, { side: 'took' }), { no: 'full' }, k); assert.equal(look(), before, k); full = () => false; assert.equal(doneAs(t.id), null, k); assert.ok(![...box.keys()].some(at => store.held(at)), k); assert.ok((await carry(t, { side: 'took' })).ok, k); await undo(t.id); assert.equal(look(), before, k); }
});
test('damaged notes about earlier trades harm nothing', async () => { start(); box.set('binder-swaps', '{oops'); box.set('binder-swapped', '[1]'); const t = seal({ give: x(A), get: x(D) }); assert.equal(doneAs(t.id), null); assert.ok((await carry(t, { side: 'took' })).ok); box.set('binder-swaps', JSON.stringify([{ id: t.id, code: t.code, side: 'took', change: [['<b>', 1, 0, 0], [A, 'x', 0, 0], null, [A, -1, 20500, 0]] }, 5, null, { id: 'x' }])); assert.equal(kept().length, 1); assert.equal(await undo(t.id), true); assert.equal(copies()[A], 3); assert.deepEqual(daysDone({ aaaaaaaa: 5, b: 1, cccccccc: 'x' }), { aaaaaaaa: 5 }); });
test('the last trades keep their Undo, many more are remembered', async () => { have.replace([A]); let first; for (let i = 0; i < 230; i++) { const t = seal({ give: [], get: x(D) }); first ??= t; await carry(t, { side: 'took' }); } assert.equal(kept().filter(r => !r.old).length, 24); const known = box.get('binder-swapped'); assert.equal(Object.keys(JSON.parse(known)).length, 80); assert.ok(known.length < 1500, 'fits into the account'); assert.deepEqual(await carry(first, { side: 'took' }), { no: 'done' }); assert.equal(await undo(first.id), false); assert.ok(box.get('binder-swaps').length < 20_000, box.get('binder-swaps').length); assert.equal(tookFrom('x').size, 0); note(kept()[0].id, { grew: [1] }); assert.deepEqual(kept()[0].grew, [1]); });
test('the condition of a card is kept', () => { setWear(A, 'LP'); setWear(B, 'NM'); assert.deepEqual(wears(), { [A]: 'LP', [B]: 'NM' }); setWear(A, ''); assert.deepEqual(wears(), { [B]: 'NM' }); box.set('binder-wear', '{"1-n":"<b>","x":"LP"}'); assert.deepEqual(wears(), {}); });
