// Trades: one's own spares in one binder, somebody else's in another, and the table between them (swap.js). Nothing is sent anywhere: the other list is in the link (copies.js), and so is a finished trade for the other phone (swaps.js).
// Setting one up changes nothing: it's pending, and it happens in real life. Only when somebody says “We traded” does their collection change.
// #trade=… somebody's spares and wishes. #swap=… a trade somebody has set up, for one's own pending ones. #show=… only cards, large, for a message about them (swapwords.js). history.state: deal says that somebody has gone on from the other one's cards to the table (on a phone), set is the number of the pending trade that's on show, done of one that has happened, so a reload still shows it and Back is the table again.
import { lazy } from './get.js';
import { have, keepRows, lost, rowsBefore, SESSION, store, wish } from './pages.js';
import { $, $$, copyText, count, esc, usd } from './app/base.js';
import { binderOf, byId, fewCards, index, load, needIndex } from './app/data.js';
import { copies, copiesOf, fromTrade, MANY, setCopies, spares, tradeLink } from './copies.js';
import { canSend, coming, confirm, doneAs, drop, exact, inSet, listed, nameOf, note, pendingOf, pendings, promised, recordOf, seal, sent, setUp, setWear, tookBack, tookFrom, turned, undo, undrop, unpack, wears, whose } from './swaps.js';
import { about, pictures, table, titled } from './swap.js';
import { deals } from './swaplist.js';
import { asking, dealt, fromShow, showLink, sketched } from './swapwords.js';

const cloud = JSON.parse($('#cloud')?.textContent || 'null'), site = document.title.split(' · ').pop(), stage = $('#table'), link = $('#link'), some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`;
const home = () => cloud?.home ?? new URL('./', document.baseURI).href, plain = id => ({ id, pid: id.split('-')[0] }), dear = (a, b) => (b.c.price ?? 0) - (a.c.price ?? 0) || (a.c.id < b.c.id ? -1 : 1);
const called = () => { try { return nameOf(JSON.parse(store.get('binder-who'))); } catch { return ''; } };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

// ── what's in the address ── instead: the number of an agreed trade that's being changed. It stays until its new version is set up. news: what's to be said once the page stands again.
let their = null, offer = null, shows = null, picks = false, list = '', stock = null, turn = 0, key = null, instead = '', news = null;
const where = () => `${location.hash}|${history.state?.done ?? ''}|${history.state?.set ?? ''}`;
// Somebody's list as it was in their link, for as long as a trade from it is pending: changing the trade opens their binder again. In this browser only.
const LISTS = 'binder-theirs', listsKept = () => { try { const o = JSON.parse(store.get(LISTS)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
function keepList(id, text) { const o = { ...listsKept(), [id]: text }, used = new Set(pendings().map(p => p.list)); store.set(LISTS, JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => used.has(k)))), false); }
const known = new Map(), find = async ids => { const need = ids.filter(id => !known.has(id)), asked = new Set(need); for (const c of await fewCards(need)) { known.set(c.id, c); if (asked.has(String(c.pid))) known.set(String(c.pid), c); } return id => known.get(id); };
const same = (a, b) => a.length === b.length && new Set([...a, ...b]).size === new Set(a).size;
// What one can still give away: a card that's promised isn't offered to anybody else.
const offered = () => { const p = promised(instead); return spares().map(([id, n]) => [id, n - (p.get(id)?.n ?? 0)]).filter(x => x[1] > 0); };
// One's own link, opened in one's own browser: nobody trades with themselves.
const isMine = t => (t.spares.length || t.wishes.length) && [spares(), offered()].some(l => same(t.spares.map(x => x[0]), l.map(x => x[0]))) && same(t.wishes, wish.list()) && (nameOf(t.name) === called() || t.spares.length + t.wishes.length > 3);

// again: only the cards may have changed. Then everybody stays on their page, and what's still there stays on the table.
async function start({ again = false } = {}) {
  const me = ++turn; if (!again) hush(); have.list(); copies(); const h = location.hash; let notice = '', mode = 'alone', record = null, pending = null, side; their = offer = shows = stock = null; list = ''; const table = again && (ui.mode === 'both' || ui.mode === 'alone') ? now() : history.state?.table; /* what lies there in the other modes is the trade itself */ instead = pendingOf(table?.instead)?.id ?? '';
  if (/^#swap=/.test(h)) {
    const t = unpack(h); if (!t || t.newer) notice = t ? 'This link needs the newest version of this page. Please reload it.' : 'Part of this link is missing, so the trade isn’t in it anymore. Ask for it again.';
    else if (doneAs(t.id)) { const r = recordOf(t.id); mode = 'done'; record = r && !r.old ? r : { id: t.id, code: t.code, side: doneAs(t.id), change: [], grew: [], again: true }; } else if (pendingOf(t.id)) { mode = 'set'; pending = pendingOf(t.id); } else if (tookBack(t.id)) notice = 'That’s your own trade, and you called it off.'; else { mode = 'offer'; offer = turned(t); }
  } else if (/^#trade=/.test(h)) {
    const text = new URLSearchParams(h.slice(1)).get('trade'), t = fromTrade(text); if (!t) notice = 'That link is incomplete. Ask for it again.'; else if (isMine(t)) notice = 'That’s your own link. Send it to the one you’d like to trade with.';
    else { their = { ...t, name: nameOf(t.name) }; mode = 'both'; list = hash(text); stock = new Map(t.spares); if (t.cut) notice = 'The end of this link is missing, so this isn’t the whole list. Ask for it again.'; }
  }
  else if (/^#show=/.test(h)) {
    const t = fromShow(h); if (!t) notice = 'That link is incomplete. Ask for it again.'; else { mode = 'look'; shows = turned(t); if (t.cut) notice = 'The end of this link is missing, and with it some of the cards. Ask for it again.'; }
  }
  // Where somebody is in it goes before what the link says. A trade that was confirmed in another tab is done here too.
  const { done, set } = history.state ?? {}, was = recordOf(done ?? set), open = pendingOf(set ?? done); if (was && !was.old && !was.off) { mode = 'done'; record = was; notice = ''; } else if (open) { mode = 'set'; pending = open; notice = ''; } else if (set && mode !== 'done') notice ||= doneAs(set) ? 'That trade is done: it’s in your collection.' : 'That trade isn’t pending anymore. Nothing has changed.';
  const trade = mode === 'done' ? record.side === 'made' ? unpack(`swap=${record.code}`) : turned(unpack(`swap=${record.code}`)) : mode === 'set' ? pending.trade : offer ?? shows, who = mode === 'done' ? record.who || (record.side === 'took' ? turned(trade).name : '') : mode === 'set' ? pending.who : mode === 'offer' ? offer.name : mode === 'look' ? shows.name : their?.name ?? '', front = mode === 'both' && !!their.spares.length && !instead && !history.state?.deal;
  words(mode, who); key = where(); due(mode);
  // The frame is there at once, the cards follow.
  if (!again) { $('#ask').hidden = mode !== 'alone'; ui.view({ mode: mode === 'done' || mode === 'set' ? 'alone' : mode, who, me: [], sam: [], on: { me: [], sam: [] }, loading: true, front, side: mode === 'both' || mode === 'alone' ? 'sam' : 'me' }); stage.dataset.mode = mode; }
  let got; try { got = await lists(trade); } catch (e) { console.error(e); if (me === turn) { tell(lost('The cards didn’t load. Please reload the page.'), true); } return; } if (me !== turn) return;
  if (trade && got.missing) { if (mode === 'offer') { mode = 'alone'; notice = 'There’s a card in this trade that isn’t on this site, so it can’t be set up here. Ask for the link again.'; offer = null; words(mode, ''); got = await lists(null); if (me !== turn) return; } }
  if (mode === 'look' && got.missing) { if (!got.trade.give.length && !got.trade.get.length) { mode = 'alone'; shows = null; words(mode, ''); got = await lists(null); if (me !== turn) return; } notice = mode === 'alone' ? 'The cards of this link aren’t on this site anymore.' : `${got.missing === 1 ? 'One of the cards isn’t' : `${count(got.missing)} of the cards aren’t`} on this site anymore, so you can’t see ${got.missing === 1 ? 'it' : 'them'} here.`; }
  if (mode === 'set' && got.missing) notice ||= `${got.missing === 1 ? 'One card of this trade isn’t on this site anymore, so you can’t see it here. It still counts' : `${count(got.missing)} cards of this trade aren’t on this site anymore, so you can’t see them here. They still count`} when you say that you’ve traded.`; // the list of cards can lose one while a trade waits
  const on = { me: [], sam: [], money: 0 }; if (trade && mode !== 'alone') { on.me = got.trade.give; on.sam = got.trade.get; on.money = trade.money; }
  // What was on the table before a reload, or before someone went on and came back: what's still free of it.
  else { const t = table; if (t && typeof t === 'object') { const left = { me: 0, sam: 0 }; for (const s of ['me', 'sam']) for (const id of Array.isArray(t[s]) ? t[s] : []) { const x = got[s].find(x => x.c.id === id); if (x && on[s].filter(y => y.c === x.c).length < x.n) on[s].push(x); else left[s]++; } on.money = Number.isInteger(t.money) && t.money > 0 ? Math.min(t.money, 9_999_900) : 0; if ((again || instead) && left.me + left.sam) notice = again ? 'Your cards have changed in the meantime, so some are off the table again.' : 'Some cards of this trade aren’t free anymore, so they’re off the table.'; } }
  if (mode === 'offer') { const p = promised(), l = [...new Set(on.me.map(x => x.c.id))].filter(id => p.has(id) && copiesOf(known.get(id)) - p.get(id).n < on.me.filter(x => x.c.id === id).length); if (l.length) notice = `${listed(l.map(id => known.get(id).name))} ${l.length === 1 ? 'is' : 'are'} promised to ${[...new Set(l.map(id => p.get(id).who || 'someone else'))].join(' and ')} already.`; }
  if (mode === 'both' && !got.sam.length && got.me.length || mode === 'alone' && !got.me.length) side = 'me';
  picks = mode === 'both' && !instead && got.sam.length > 0; tell(sum(mode, who, got, on)); if (notice) say(notice, 0); else if (news) say(...news); news = null; $('#ask').hidden = mode !== 'alone'; ui.view({ mode, who, me: got.me, sam: got.sam, on, record, pending, side, again: !!instead, front: front && picks }, again && ui.mode === mode); if (mode === 'set') prepare(pending); if (mode === 'both' || mode === 'alone') changed();
  const mineArt = [...got.me, ...on.me].map(x => x.c), theirs = [...got.sam, ...on.sam].map(x => x.c); ui.paint('me', mineArt.length ? mineArt : theirs); ui.paint('sam', theirs.length ? theirs : mineArt.length > 9 ? mineArt.slice(9) : mineArt); mine(mode, who); own(mode);
}
const now = () => ({ me: ui.T.on.me.map(it => it.c.id), sam: ui.T.on.sam.map(it => it.c.id), money: ui.T.money, ...(instead && { instead }) });
// Everybody's cards as the table needs them: { side, c, n, only, wear, wished, had, held, to }. n: how many are free. held: how many more are in a pending trade, and with whom.
async function lists(trade) {
  have.list(); copies(); const wear = wears(), mine = spares(), free = new Set(mine.map(x => x[0])), wanted = new Set(their?.wishes ?? []), wishes = new Set(wish.list()), took = tookFrom(list), gone = promised(instead), way = coming(list, instead), held = (m, id) => ({ held: m.get(id)?.n ?? 0, to: m.get(id)?.who ?? '' }), only = [...new Set([...(their?.wishes ?? []), ...(instead ? pendingOf(instead)?.trade.give.map(x => x.id) ?? [] : [])])].filter(id => have.list().includes(id) && !free.has(id)), ids = trade ? [...trade.give, ...trade.get].map(x => x.id) : [];
  const card = await find([...mine.map(x => x[0]), ...only, ...(their?.spares ?? []).map(x => x[0]), ...ids]), there = l => l.filter(x => x.c && canSend(x.c.id)), of = l => l.map(x => ({ c: card(x.id), wear: x.wear }));
  return {
    me: [...there(mine.map(([id, n]) => ({ side: 'me', c: card(id), n: Math.max(0, n - (gone.get(id)?.n ?? 0)), ...held(gone, id), wear: wear[id] ?? '', wished: wanted.has(id) }))).sort(dear), ...there(only.map(id => ({ side: 'me', c: card(id), n: gone.has(id) ? 0 : 1, ...held(gone, id), only: true, wear: wear[id] ?? '', wished: wanted.has(id) }))).sort(dear)],
    sam: there((their?.spares ?? []).map(([id, n]) => ({ side: 'sam', c: card(id), n: n - (took.get(id) ?? 0) - (way.get(id)?.n ?? 0), ...held(way, id), wear: their.wear?.[id] ?? '', wished: wishes.has(id), had: have.has(plain(id)) }))).filter(x => x.n > 0 || x.held).sort(dear),
    missing: ids.filter(id => !card(id)).length, trade: trade && { n: [trade.get.length, trade.give.length], give: of(trade.give).filter(x => x.c), get: of(trade.get).filter(x => x.c) },
  };
}

// ── words above and around it ──
const showing = (n, k, who) => n && k ? who ? `${who}’s idea for a trade` : 'An idea for a trade' : k ? who ? `${who} would like ${k === 1 ? 'this card' : 'these cards'}` : k === 1 ? 'This is the card' : 'These are the cards' : who ? `From ${who}` : 'For you';
function words(mode, who) { $('h1').textContent = mode === 'look' ? showing(shows.get.length || +(shows.money < 0), shows.give.length, who) : mode === 'offer' ? who ? `A trade from ${who}` : 'A trade for you' : mode === 'set' ? who ? `Trade with ${who}` : 'Your trade' : mode === 'both' || mode === 'done' && who ? who ? `You and ${who}` : 'What you could swap' : 'Trades'; document.title = `${$('h1').textContent} · ${site}`; $('h1').style.setProperty('--n', $('h1').textContent.length); }
const sum = (mode, who, got, on) => mode === 'look' ? `${$('h1').textContent}: ${listed([...on.me, ...on.sam].map(x => `${titled(x.c)}, ${about(x.c)}`), 9)}.` : mode === 'offer' ? `You get ${some(on.sam.length, 'card')} and give ${count(on.me.length)}. Nothing changes until you’ve traded in person.` : mode === 'set' ? `This trade is pending: you get ${some(got.trade?.n[0] ?? on.sam.length, 'card')} and give ${count(got.trade?.n[1] ?? on.me.length)}. Your collection changes when you say that you’ve traded.` : mode === 'done' ? 'This trade is in your collection.' : mode === 'both' ? (n => n[0] || n[1] ? `${some(n[0], 'card')} for ${who || 'them'}, ${some(n[1], 'card')} for you.` : 'Nothing fits right away. Have a look through both binders.')([got.me.filter(x => x.wished && !x.only && x.n > 0).length, got.sam.filter(x => x.wished && x.n > 0).length]) : got.me.length ? 'Your spares and your wish list, in one link.' : 'Cards you have more than once are your spares. Share them, and find out who has what you’re missing.';
function tell(text, bad) { const el = $('#lead'); el.textContent = text; el.classList.toggle('sr', !bad); stage.classList.toggle('lost', !!bad); }
// A short message over the page, also read out loud. ms 0: until it's closed. more: [what a button in it says, what it does].
let hushing; const hush = () => { clearTimeout(hushing); $('#said').hidden = true; };
function say(text, ms = 5200, more) { clearTimeout(hushing); const el = $('#said'), b = $('.act', el); el.hidden = false; b.hidden = !more; b.textContent = more?.[0] ?? ''; b.onclick = more ? () => { hush(); more[1](); } : null; $('p', el).textContent = $('#lead').textContent = text; if (ms) hushing = setTimeout(hush, Math.max(ms, text.length * 75)); }
$('#said .x').addEventListener('click', hush);
let telling; const whisper = text => { clearTimeout(telling); telling = setTimeout(() => { $('#lead').textContent = text; }, 700); };

// ── windows over the page ── Each has an entry in the browser's history, so Back closes it.
const dialogs = $$('dialog'); let leaving = null;
function enter(d) { history.pushState({ ...history.state, over: true }, ''); d.showModal(); }
const settled = () => leaving ?? Promise.resolve();
for (const d of dialogs) { d.addEventListener('cancel', e => { e.preventDefault(); d.close(); }); d.addEventListener('close', () => { if (history.state?.over && !dialogs.some(x => x.open)) { leaving = new Promise(ok => { addEventListener('popstate', ok, { once: true }); setTimeout(ok, 600); }).then(() => { leaving = null; if (ui.mode === 'both' || ui.mode === 'alone') changed(); }); history.back(); } }); }
addEventListener('popstate', () => { if (!history.state?.over) for (const d of dialogs) if (d.open) d.close(); if (where() !== key) return void start(); const front = picks && !history.state?.deal; if (ui.mode === 'both' && !history.state?.over && front !== ui.front) { ui.first(front, front ? 'sam' : 'me'); changed(); } });
addEventListener('hashchange', () => { if (where() !== key) start(); });

// ── what the table asks for ──
function changed() { try { history.replaceState({ ...history.state, table: now() }, ''); } catch {} } // Safari takes only so many in half a minute
const unsaved = what => `This browser isn’t saving anything right now, so ${what}. Is its storage full, or is this a private window?`, plainly = () => location.pathname + location.search, named = who => `The trade${who ? ` with ${who}` : ''}`;
const ui = table(stage, {
  say, tell: whisper, changed, enter, wear: setWear, wishes: () => wish.list().length, name: id => byId.get(id)?.name ?? known.get(id)?.name,
  first() { const any = have.list().length; return ['No spares yet', any ? 'Cards you have more than once are your spares. Open a card you own and set how many you have, or add them by number.' : 'Cards you have more than once are your spares. Mark the cards you own first.', `<div class="acts"><a class="white" href="collection#numbers">Add cards by number</a><a class="soft" href="${any ? './?mine=all' : './'}">${any ? 'Open my cards' : 'Find a binder'}</a></div>`]; },
  // Setting it up, or taking it over from a link. Returns { no } when that didn't work, or the pending trade and everybody's cards as they are now: the promised ones are promised, and nothing else has changed.
  async setUp(T) {
    await settled(); const made = ui.mode !== 'offer', of = l => l.map(it => ({ id: it.c.id, wear: it.wear, only: it.only })), t = made ? seal({ give: of(T.on.me), get: of(T.on.sam), money: T.money, name: called() }) : offer, who = made ? their?.name ?? '' : offer.name, text = location.hash.slice(1);
    const r = await setUp(t, { side: made ? 'made' : 'took', list, stock, who, instead }); if (r.no === 'full') { say(unsaved('the trade can’t be set up'), 12000); return r; } if (r.no === 'many') { say('There’s no room for another pending trade. Finish one of the others first, or call one off.', 12000); return r; }
    if (r.no) { news = [r.no === 'done' ? 'This trade is in your collection already.' : 'One of these cards isn’t free anymore. Have a look at what’s left.', 9000]; await start({ again: r.no !== 'done' }); return r; }
    // From here on it's noted, so whatever goes wrong now may only cost the show: then the page is drawn from what's noted.
    try {
      hush(); instead = ''; if (made) { if (list) keepList(list, text); try { history.replaceState({ ...history.state, table: undefined }, ''); history.pushState({ set: t.id, on: true }, ''); } catch {} } key = where(); words('set', who); mine('set', who); own('set'); due('set'); tell('The trade is set up. Nothing in your collection has changed.'); const cards = await lists(null); prepare(r.ok); return { ok: r.ok, lists: cards };
    } catch (e) { console.error(e); await start(); return { no: 'shown' }; }
  },
  // “We traded”: the one moment that changes the collection. { no: 'missing', gone } asks first.
  async confirm(id, anyway) {
    await settled(); const p = pendingOf(id), r = await confirm(id, { anyway }); if (r.no === 'missing') return { ...r, few: r.gone.some(id => have.has(plain(id))) }; if (r.no === 'full') { say(unsaved('your collection stays as it is'), 12000); return r; } if (r.no) { news = [r.no === 'done' ? 'This trade is in your collection already.' : `${named(p?.who)} was called off in the meantime.`, 9000]; await start(); return r; }
    try { hush(); const { set, ...rest } = history.state ?? {}; try { history.replaceState({ ...rest, done: id }, ''); } catch {} key = where(); words('done', p.who); due('done'); tell('You’ve traded. Your collection is up to date.'); return { ok: r.ok, lists: await lists(null) }; } catch (e) { console.error(e); await start(); return { no: 'shown' }; }
  },
  async undo() {
    await settled(); const id = history.state?.done ?? unpack(location.hash)?.id, ok = await undo(id), { done, ...rest } = history.state ?? {}; history.replaceState({ ...rest, set: id }, ''); if (ok) news = ['Undone. Your cards are as they were before, and the trade is pending again.', 7000]; await start();
  },
  drop: off, change,
  // Not taken over: the link stays as it is, and so does everything else.
  no() { news = ['Fine. Nothing has changed, and the link still works.']; history.pushState(null, '', plainly()); start(); },
  // Set up on one device, traded with another in the pocket: the same trade, from one's own side.
  async own() { const r = await setUp(unpack(location.hash), { side: 'made', known: false }); if (r.no) say(r.no === 'full' ? unsaved('the trade can’t be kept here') : 'There’s no room for another pending trade. Finish one of the others first, or call one off.', 12000); else await start(); },
  async fresh() { await settled(); if (history.state?.on) return history.back(); history.pushState(null, '', plainly()); start(); },
  // Which sets have more different cards now: [{ set, was, now, of }], the most first.
  async grew(r) {
    const fresh = new Set(r.change.filter(x => x[1] > 0 && x[4] === x[1]).map(x => x[0])), gone = new Set(r.change.filter(x => x[1] < 0 && !x[4]).map(x => x[0])); if (!fresh.size) return []; await needIndex(); const sets = new Map();
    for (const id of fresh) { const c = known.get(id), s = c && (index.sets.find(s => !s.mixed && s.groups.includes(c.gid)) ?? index.sets.find(s => s.groups?.includes(c.gid)) ?? index.sets.find(s => s.name === c.set)); if (s) sets.set(s, (sets.get(s) ?? 0) + 1); }
    const list = await Promise.all([...sets].sort((a, b) => b[1] - a[1]).slice(0, 6).map(async ([s]) => { const b = await load(binderOf(`set=${s.slug}`)), after = inSet(b.all, c => have.has(c)), before = inSet(b.all, c => have.has(c) ? !fresh.has(c.id) : gone.has(c.id)); return { set: s.name, was: before.have, now: after.have, of: after.of }; }));
    const grew = list.filter(x => x.now > x.was); note(r.id, { grew }); return grew;
  },
  link: r => `${home()}trade#swap=${r.code}`, copy,
  // The message about what's on the table. What each side comes to is in it, and a link to the same cards.
  async message(T) {
    const cards = s => T.on[s].map(it => ({ ...it.c, wear: it.wear })), ids = s => T.on[s].map(it => ({ id: it.c.id, wear: it.wear })), line = c => `${titled(c)}, ${about(c)}${c.wear ? `, ${c.wear}` : ''}${c.price == null ? '' : `, ${usd(c.price)}`}`, cost = s => usd(T.sum(s) / 100);
    if (await pass(sketched({ give: cards('me'), get: cards('sam'), money: T.money }, line, { give: cost('me'), get: cost('sam') }), linkTo({ give: ids('me'), get: ids('sam'), money: T.money }), their?.name) === 'sent') say('Sent.');
  },
  // “Just ask”: which cards somebody would like. cards: those, among: all in the same list. Returns the message, and where its link leads; ask() sends it.
  asking(cards, among) { const link = linkTo({ get: cards.map(c => ({ id: c.id })) }); return { ...asking(cards, { who: their.name, among }), url: link, link: `${link.replace(/^https?:\/\//, '').split('#')[0]}…` }; },
  async ask(m, host) { const r = await pass(m, m.url, their.name, host); if (r === 'sent') say('Sent.'); return r; },
  // On from their cards to the table, with one's own binder on top.
  async deal(s) { await settled(); try { history.pushState({ ...history.state, deal: true, table: now() }, ''); } catch {} ui.first(false, s); scrollTo(0, 0); },
  send, sent,
});
// ── into a chat ──
const linkTo = o => `${home()}trade#${showLink({ ...o, name: called() })}`;
// Through the phone's own window for sharing, or as a copy to paste. The link is in the text, because some programs only take one of the two. 'sent', 'copied', or '' when nobody got anything.
async function pass({ text, before }, url, who, host) {
  const all = `${text}\n${before}${url}`; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: all }); return 'sent'; } catch (x) { if (x.name === 'AbortError') return ''; } }
  const ok = await copyText(all, host); say(ok ? `Copied. Paste it ${who ? `in your chat with ${who}` : 'where you two talk'}.` : 'Copying didn’t work in this browser.', 7000); return ok ? 'copied' : '';
}
// The names of everything in their list and in one's own spares are needed to know which names could be mixed up. They're looked up before somebody presses the button: a phone only opens its window right after that.
const listOf = p => { const text = listsKept()[p.list]; return text ? fromTrade(String(text).replace(/^trade=/, ''))?.spares.map(x => x[0]) : null; };
const prepare = p => { if (p?.side === 'made') find([...listOf(p) ?? [], ...[...p.trade.give, ...p.trade.get].map(x => x.id)]).catch(() => {}); };
async function send(p) {
  const cards = l => l.map(id => known.get(id)), of = l => cards(l.map(x => x.id)).filter(Boolean), sure = l => { const c = l && cards(l); return c?.every(Boolean) ? c : undefined; }, { give, get, money } = p.trade;
  const how = await pass(dealt({ give: of(give), get: of(get), money }, { who: p.who, mine: sure([...new Set([...spares().map(x => x[0]), ...give.map(x => x.id)])]), theirs: sure(listOf(p)), anew: p.anew }), `${home()}trade#swap=${p.code}`, p.who); if (how) await sent(p.id); if (how === 'sent') whisper('Sent.'); return how; /* the tick says so to everybody who sees it */
}
// ── the pending ones ──
// It's off: from the list, or from the trade itself. Nothing has changed, and it can be brought back for as long as the message stands.
async function off(id) {
  await settled(); const p = pendingOf(id), was = await drop(id); news = [`${named(p?.who)} is off. Nothing has changed.`, 9000, ...(was ? [['Undo', async () => { await undrop(was); start({ again: ui.mode === 'both' || ui.mode === 'alone' }); }]] : [])];
  if (ui.mode === 'alone') return start({ again: true }); if (history.state?.on) return history.back(); history.replaceState(null, '', plainly()); start();
}
// Back onto the table. Until it's set up again the old one stays, so nothing is lost if somebody thinks better of it.
async function change(id) {
  await settled(); const p = pendingOf(id); if (!p) return start(); const { give, get, money } = p.trade, ids = l => l.map(x => x.id), n = new Map(), text = p.side === 'made' && listsKept()[p.list]; for (const x of get) n.set(x.id, (n.get(x.id) ?? 0) + 1);
  const at = text ? `#${text}` : get.length ? `#${tradeLink({ spares: [...n], wishes: [], name: p.who, wear: Object.fromEntries(get.filter(x => x.wear).map(x => [x.id, x.wear])) })}` : plainly(), them = p.who ? whose(p.who) : 'Their';
  news = [['Change what you like. Until you set it up again, the old one stays.', !text && get.length && `${them} binder only has the cards of this trade in it here.`, money < 0 && `The ${exact(-money)} from ${p.who || 'them'} can only be put on top at ${p.who ? whose(p.who) : 'their'} table.`].filter(Boolean).join(' '), 9000]; history.pushState({ table: { me: ids(give), sam: ids(get), money: Math.max(0, money), instead: id } }, '', at); scrollTo(0, 0); await start();
}
const stack = deals($('#pending'), { find, async act(what, id) { if (what === 'off') return off(id); if (what === 'send') { if (await send(pendingOf(id))) due(ui.mode); return; } if (what === 'change') return change(id); history.pushState({ set: id, on: true }, ''); scrollTo(0, 0); await start(); if (what === 'traded') ui.traded(); } });
// The list stands on the plain trade page. Everywhere else a button at the top leads there.
function due(mode) { const l = pendings(), b = $('#due'); stack(mode === 'alone' ? l : []).catch(console.error); if (mode === 'alone') for (const p of l) if (p.sent === false) prepare(p); b.hidden = mode === 'alone' || !l.length; b.classList.toggle('only', mode === 'set' && l.length === 1); /* that one is on show */ $('b', b).textContent = count(l.length); $('span', b).textContent = l.length === 1 ? 'pending trade' : 'pending trades'; }
$('#due').addEventListener('click', async () => { await settled(); history.pushState(null, '', plainly()); scrollTo(0, 0); start(); });
async function copy(b, text) { const was = b.dataset.was ??= b.textContent, ok = await copyText(text, b.closest('dialog') ?? document.body); b.textContent = ok ? 'Copied' : 'Copying didn’t work'; clearTimeout(b.wait); b.wait = setTimeout(() => { b.textContent = was; }, 2500); return ok; }

// ── one's own link ── It stands where it's needed: on the empty page of the other binder, or under the table once somebody's cards are there.
const address = (more = {}) => `${home()}trade#${tradeLink({ spares: offered(), wishes: wish.list(), name: $('#who').value, wear: wears(), ...more })}`;
function mine(mode, who) {
  const alone = mode === 'alone', l = offered(), w = wish.list(), any = l.length + w.length > 0; const at = alone ? $('#slot') : $('#home'); if (link.parentNode !== at) at.append(link); $('#mine').hidden = alone || mode === 'offer' || mode === 'look'; $('#t-mine').textContent = `Send ${who || 'them'} your list`; if (document.activeElement !== $('#who')) $('#who').value = called();
  $('.sub', link).textContent = any ? `Your link has ${[l.length && some(l.length, 'spare'), w.length && `${count(w.length)} ${w.length === 1 ? 'wish' : 'wishes'}`].filter(Boolean).join(' and ')} in it. Whoever opens it can trade with you.` : 'There’s nothing in your link yet: no spares, and no cards on your wish list.'; link.classList.toggle('bare', !any); $('#copy').textContent = navigator.share && matchMedia('(pointer:coarse)').matches ? 'Send your link' : 'Copy your link'; $('#url').hidden = true; $('#url').value = any ? address() : ''; $('#sent').textContent = '';
}
$('#who').addEventListener('input', () => { store.set('binder-who', JSON.stringify(nameOf($('#who').value))); $('#url').value = address(); });
link.addEventListener('submit', async e => {
  e.preventDefault(); have.list(); const url = $('#url').value = address(); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'My spare Pokémon cards', url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  if (await copy($('#copy'), url)) $('#sent').textContent = ''; else { $('#url').hidden = false; $('#url').select(); $('#sent').textContent = 'Copying didn’t work here. Press Ctrl+C now.'; }
});
// A code for the other one's camera. A long list would make it too fine to be read from a screen: then without the wishes, or not at all.
const FINE = 858; $('#code').addEventListener('click', () => { have.list(); const all = address(), part = address({ wishes: [] }), w = wish.list().length; if (all.length <= FINE) ui.large(all, 'Hold this in front of the other phone’s camera, and your binder opens there.'); else if (offered().length && part.length <= FINE) ui.large(part, `Your spares are in this code. Your ${w === 1 ? 'wish' : `${count(w)} wishes`} only fit into the link.`); else $('#sent').textContent = `${some(offered().length, 'spare')} are too many for a code. Send the link instead.`; });
// Theirs: only what's behind the # counts, wherever the link says it leads.
const linkIn = text => { let t = String(text).trim(); if (/%23(trade|swap|show)/i.test(t)) t = t.replace(/^.*?%23/i, '#').replace(/%3D/i, '='); return t.match(/(trade|swap|show)=[^\s"'<>]+/)?.[0]; };
function open(text) { const m = linkIn(text); if (!m) return false; if (location.hash === `#${m}`) start(); else location.hash = m; return true; }
$('#open').addEventListener('submit', e => { e.preventDefault(); const v = $('#theirs').value; if (!v.trim()) return $('#theirs').focus(); if (open(v)) { $('#theirs').value = ''; $('#wrong').textContent = ''; } else $('#wrong').textContent = 'That’s not a trade link. Copy all of it, from https to the end.'; }); $('#theirs').addEventListener('input', () => { $('#wrong').textContent = ''; });
$('#theirs').addEventListener('paste', () => setTimeout(() => { if (/#(trade|swap|show)=/.test($('#theirs').value)) $('#open').requestSubmit(); }));
$('#scan').hidden = !navigator.mediaDevices?.getUserMedia; $('#scan').addEventListener('click', () => lazy(() => import('./swapscan.js'), true).then(m => m.scan({ box: $('#shown'), enter, good: linkIn, found: async text => { await settled(); open(text); } })).catch(e => { console.error(e); $('#wrong').textContent = 'The camera didn’t load. Please try again.'; }));

// ── how many of each ──
// The rows come in parts, so thousands of spares are no more work than a few. After a change as many are there as before.
const PART = 120; let rows = [], drawn = rowsBefore(); const end = new IntersectionObserver(l => { if (l.at(-1).isIntersecting) further(); }, { rootMargin: '1500px' });
function further(least = 0) {
  const box = $('#own'), next = rows.slice(drawn, Math.max(least, drawn + PART)); if (next.length) { drawn += next.length; box.insertAdjacentHTML('beforeend', next.map(x => x()).join('')); pictures(box); if (drawn > PART) keepRows(drawn); }
  end.disconnect(); if (drawn < rows.length) end.observe(box.lastElementChild);
}
function own(mode) {
  const p = promised(), l = spares().map(([id, n]) => ({ c: known.get(id), n })).filter(x => x.c).sort(dear), box = $('#spares'), n = l.reduce((a, x) => a + x.n, 0); box.hidden = mode !== 'alone' || !l.length; const before = drawn; rows = []; drawn = 0; if (box.hidden) { $('#own').innerHTML = ''; end.disconnect(); return; } $('.sub', box).textContent = `${some(n, 'card')} you can give away${(v => v ? `, ${usd(v)} at today’s market prices` : '')(l.reduce((a, x) => a + (x.c.price ?? 0) * x.n, 0))}. One of each stays with you.`;
  rows = l.map(({ c, n }) => () => `<div class="it" data-own="${esc(c.id)}">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="">` : '<i class="no"></i>'}<span><b>${esc(titled(c))}</b><em>${esc(about(c))}</em><em>${c.price == null ? '' : `${usd(c.price)}${n > 1 ? ' each' : ''}`}</em>${p.has(c.id) ? `<em>${count(p.get(c.id).n)} promised to ${esc(p.get(c.id).who || 'someone')}</em>` : ''}<span class="step" role="group" aria-label="Copies of ${esc(titled(c))}"><button type="button" data-by="-1" aria-label="One less">−</button><b>${n + 1}</b><button type="button" data-by="1" aria-label="One more"${n + 1 >= MANY ? ' disabled' : ''}>+</button></span></span></div>`); $('#own').innerHTML = ''; further(before);
}
$('#own').addEventListener('click', async e => { const b = e.target.closest('[data-by]'); if (!b) return; const id = b.closest('[data-own]').dataset.own, by = b.dataset.by; have.list(); copies(); setCopies(id, copiesOf(known.get(id)) + +by); await start({ again: true }); ($(`[data-own="${CSS.escape(id)}"] [data-by="${by}"]:not(:disabled)`) ?? $('#own button'))?.focus({ preventScroll: true }); });

// Another tab, the account or a page from before changed something. Not in the middle of a swap: that ends with everything read again.
let later; const refresh = () => { clearTimeout(later); later = setTimeout(() => { if (ui.busy) refresh(); else start({ again: true }); }, 60); };
addEventListener('pageshow', e => { if (e.persisted) refresh(); }); addEventListener('storage', e => { if (e.key === null || /^binder-(have|wish|copies|swaps|swapped|pending|wear)$/.test(e.key)) refresh(); });
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
if (history.state?.over) history.replaceState({ ...history.state, over: undefined }, '');
await start();
if (cloud && store.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: refresh })).catch(console.warn);
