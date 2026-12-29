// What the trades write into a chat: which cards somebody would like, or a trade, and the link that shows exactly those cards. Nothing here needs a page (test/swapwords.test.js).
// Two cards often have the same name. The link has each one's own number in it, and where a name could mean another card, the words say the number, the set and the version too.
import { cardOf, exact, keyOf, listed, MOST, nameOf, RICH } from './swaps.js';

// ── cards as a link ── #show=<how many they'd get>.<how many they'd give>.<money on top>.<check>~<name>~<the cards>. Behind #, where no server sees it. As whoever sends it sees the trade, like #swap=.
// The cards are written like in a trade's link (swaps.js), first the ones to get, then the ones to give. They come last: when a chat cuts off the end, only cards are missing, and the numbers in front tell.
// The check notices a sign that changed on its way: then nothing is shown, because it could be other cards.
const sum = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 46656).toString(36).padStart(3, '0'); };
export function showLink({ give = [], get = [], money = 0, name = '' }) {
  const out = [], put = n => { while (n > 127) { out.push(n % 128 + 128); n = Math.floor(n / 128); } out.push(n); }, side = l => { const keys = l.map(keyOf).filter(k => k !== null).sort((a, b) => a - b).slice(0, MOST); let last = 0; for (const k of keys) { put(k - last); last = k; } return keys.length.toString(36); };
  const head = [side(get), side(give), Math.round(money).toString(36)].join('.'), code = btoa(String.fromCharCode(...out)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `show=${head}.${sum(head + code)}~${encodeURIComponent(nameOf(name)).replace(/'/g, '%27')}~${code}${/[-_]$/.test(code) ? '~1' : ''}`; // the last sign is a letter or a digit: some programs leave out others at the end of a link
}
// { give, get, money, name, cut }, or null when there's nothing in it that could be trusted. cut: its end is missing, and with it some of the cards.
export function fromShow(text) {
  const [, a, b, m, check, said, rest] = /^#?show=([0-9a-z]{1,2})\.([0-9a-z]{1,2})\.(-?[0-9a-z]{1,5})\.([0-9a-z]{3})~([^~]*)~([\w-]+)/.exec(String(text)) ?? []; if (!rest) return null;
  const n = parseInt(a, 36), all = n + parseInt(b, 36), money = parseInt(m, 36); if (!all || n > MOST || all - n > MOST || Math.abs(money) > RICH) return null;
  // How far the cards can be read. null: these are none.
  const read = code => {
    const t = code.replace(/-/g, '+').replace(/_/g, '/'), keys = []; let raw, step = 0, by = 1, key = 0; try { raw = atob(t.length % 4 === 1 ? t.slice(0, -1) : t); } catch { return null; }
    for (const c of raw) { const x = c.charCodeAt(0); step += x % 128 * by; by *= 128; if (x > 127) { if (by > 2 ** 42) return null; continue; } if (keys.length === n) key = 0; key += step; step = 0; by = 1; if (key < 48 || key >= 48e8 || keys.length === all) return null; keys.push(key); }
    return keys.length < all ? { keys, cut: true } : sum(`${a}.${b}.${m}${code}`) === check ? { keys, cut: false } : null;
  };
  const clean = rest.replace(/[-_]+$/, ''), got = [read(rest), read(clean)].filter(Boolean).sort((x, y) => x.cut - y.cut)[0]; if (!got?.keys.length) return null; // a chat's own marks may have stuck to the end
  let name = ''; try { name = nameOf(decodeURIComponent(said)); } catch {} return { get: got.keys.slice(0, n).map(cardOf), give: got.keys.slice(n).map(cardOf), money, name, cut: got.cut };
}

// ── words ──
// among: the cards it could be mixed up with. When nobody knows those, it's always said in full.
export const inFull = c => `${[c.name, c.no].filter(Boolean).join(' ')} from ${c.set}${c.variant ? `, ${c.variant}` : ''}`;
export const callIt = (c, among) => among?.every(x => x.id === c.id || x.name !== c.name) ? c.name : inFull(c);
// Several copies of one card are one entry. most: how many are named; the link has all of them.
function named(cards, among, most) {
  const n = new Map(); for (const c of cards) n.set(c.id, { c, n: (n.get(c.id)?.n ?? 0) + 1 }); const all = [...n.values()], l = all.slice(0, all.length > most + 1 ? most : most + 1), more = all.slice(l.length).reduce((a, x) => a + x.n, 0);
  return { plain: l.length < 2 || l.every(x => callIt(x.c, among) === x.c.name), l: [...l.map(x => `${x.n > 1 ? `${x.n} × ` : ''}${callIt(x.c, among)}`), ...(more ? [`${more} more`] : [])] };
}
const rows = l => l.map(x => `\n- ${x}`).join(''), hi = who => who ? `Hi ${who},` : 'Hi,';
// Chats take 2,000 signs at least, and the link can be 700 long. With many cards fewer of them are named.
const LONG = 1250, within = text => { let t; for (const most of [12, 8, 5, 3, 1]) if ((t = text(most)).length <= LONG) return t; return t; };

// "Hi Robin, I’d like Pikachu VMAX and Mimikyu. What would you want for them?" cards: what somebody picked, among: all the other one has. In two parts, because the page shows the link shorter than it is.
export function asking(cards, { who = '', among } = {}) {
  const one = cards.length === 1, say = most => { const { plain, l } = named(cards, among, most), end = `What would you want for ${one ? 'it' : 'them'}?`; return plain ? `${hi(who)} I’d like ${listed(l, 99)}. ${end}` : `${hi(who)} I’d like these:${rows(l)}\n${end}`; };
  return { text: within(say), before: one ? 'This one: ' : 'These ones: ' };
}
// A trade that's set up. give, get: cards, as whoever sends it sees them. mine, theirs: what they could be mixed up with. anew: it takes the place of one that was sent before.
export function dealt({ give, get, money = 0 }, { who = '', mine, theirs, anew } = {}) {
  const side = (word, cards, cash, among) => most => { const { plain, l } = named(cards, among, most); if (cash > 0) l.push(exact(cash)); return !l.length ? '' : plain ? `\n${word}: ${listed(l, 99)}` : `\n${word}:${rows(l)}`; }, a = side('I get', get, -money, theirs), b = side('You get', give, money, mine);
  return { text: within(most => `${hi(who)} ${anew ? 'I changed our trade. This is it now.' : 'here’s our trade.'}${a(most)}${b(most)}`), before: 'You can add it on your side here: ' };
}
// What lies on the table, before anything is set up. lines(cards): how each card is written there. cost: what a side comes to.
export function sketched({ give, get, money = 0 }, line, cost) {
  const side = (word, l, more, most) => l.length || more ? [`${word}:`, ...l.slice(0, most).map(x => `- ${line(x)}`), ...(l.length > most ? [`- and ${l.length - most} more`] : []), ...(more ? [`- ${exact(more)} on top`] : [])].join('\n') : '';
  return { text: within(most => [side(`I’d give you (${cost.give})`, give, money, most), side(`${give.length || money ? 'For yours' : 'I’d like'} (${cost.get})`, get, 0, most)].filter(Boolean).join('\n\n')), before: 'With pictures: ' };
}
