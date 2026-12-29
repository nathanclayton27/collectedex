// Trades: one's own spares in one binder, somebody else's in another, and the table between them (swap.js). Nothing is sent anywhere: the other list is in the link (copies.js), and so is a finished trade for the other phone (swaps.js).
// #trade=… somebody's spares and wishes. #swap=… a trade somebody has made, to take over. After a swap history.state.done is the trade's number, so a reload still shows the end and Back is the table again.
import { have, lost, SESSION, store, wish } from './pages.js';
import { $, $$, copyText, count, esc, usd } from './app/base.js';
import { binderOf, byId, fewCards, index, load, needIndex } from './app/data.js';
import { copies, copiesOf, fromTrade, MANY, setCopies, spares, tradeLink } from './copies.js';
import { canSend, carry, doneAs, exact, inSet, nameOf, note, recordOf, seal, setWear, tookBack, tookFrom, turned, undo, unpack, wears } from './swaps.js';
import { about, pictures, table, titled } from './swap.js';

const cloud = JSON.parse($('#cloud')?.textContent || 'null'), site = document.title.split(' · ').pop(), stage = $('#table'), link = $('#link'), some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`;
const home = () => cloud?.home ?? new URL('./', document.baseURI).href, plain = id => ({ id, pid: id.split('-')[0] }), dear = (a, b) => (b.c.price ?? 0) - (a.c.price ?? 0) || (a.c.id < b.c.id ? -1 : 1);
const called = () => { try { return nameOf(JSON.parse(store.get('binder-who'))); } catch { return ''; } };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };

// ── what's in the address ──
let their = null, offer = null, list = '', stock = null, turn = 0, key = null, keep = null;
const where = () => `${location.hash}|${history.state?.done ?? ''}`;
const known = new Map(), find = async ids => { const need = ids.filter(id => !known.has(id)); for (const c of await fewCards(need)) { known.set(c.id, c); if (need.includes(String(c.pid))) known.set(String(c.pid), c); } return id => known.get(id); };
const same = (a, b) => a.length === b.length && new Set([...a, ...b]).size === new Set(a).size;
// One's own link, opened in one's own browser: nobody trades with themselves.
const isMine = t => (t.spares.length || t.wishes.length) && same(t.spares.map(x => x[0]), spares().map(x => x[0])) && same(t.wishes, wish.list()) && (nameOf(t.name) === called() || t.spares.length + t.wishes.length > 3);

// again: only the cards may have changed. Then everybody stays on their page, and what's still there stays on the table.
async function start({ again = false } = {}) {
  const me = ++turn; if (!again) hush(); have.list(); copies(); const h = location.hash; let notice = '', mode = 'alone', record = null, side; their = offer = stock = null; list = '';
  if (/^#swap=/.test(h)) {
    const t = unpack(h); if (!t || t.newer) notice = t ? 'This link needs the newest version of this page. Please reload it.' : 'Part of this link is missing, so the trade isn’t in it anymore. Ask for it again.';
    else if (doneAs(t.id)) { const r = recordOf(t.id); mode = 'done'; record = r && !r.old ? r : { id: t.id, code: t.code, side: doneAs(t.id), change: [], grew: [], again: true }; } else if (tookBack(t.id)) notice = 'That’s your own trade, and you took it back.'; else { mode = 'offer'; offer = turned(t); }
  } else if (/^#trade=/.test(h)) {
    const text = new URLSearchParams(h.slice(1)).get('trade'), t = fromTrade(text); if (!t) notice = 'That link is incomplete. Ask for it again.'; else if (isMine(t)) notice = 'That’s your own link. Send it to the one you’d like to trade with.';
    else { their = { ...t, name: nameOf(t.name) }; mode = 'both'; list = hash(text); stock = new Map(t.spares); if (t.cut) notice = 'The end of this link is missing, so this isn’t the whole list. Ask for it again.'; }
  }
  const was = history.state?.done && recordOf(history.state.done); if (was && !was.old) { mode = 'done'; record = was; }
  const trade = mode === 'done' ? record.side === 'made' ? unpack(`swap=${record.code}`) : turned(unpack(`swap=${record.code}`)) : offer, who = mode === 'done' ? record.who || (record.side === 'took' ? turned(trade).name : '') : mode === 'offer' ? offer.name : their?.name ?? '';
  words(mode, who); key = where();
  // The frame is there at once, the cards follow.
  if (!again) { $('#ask').hidden = mode !== 'alone'; ui.view({ mode: mode === 'done' ? 'alone' : mode, who, me: [], sam: [], on: { me: [], sam: [] }, loading: true, side: mode === 'both' || mode === 'alone' ? 'sam' : 'me' }); stage.dataset.mode = mode; }
  let got; try { got = await lists(trade); } catch (e) { console.error(e); if (me === turn) { tell(lost('The cards didn’t load. Please reload the page.'), true); } return; } if (me !== turn) return;
  if (trade && got.missing) { if (mode === 'offer') { mode = 'alone'; notice = 'There’s a card in this trade that isn’t on this site, so it can’t be taken over. Ask for the link again.'; offer = null; words(mode, ''); got = await lists(null); if (me !== turn) return; } }
  const on = { me: [], sam: [], money: 0 }; if (mode === 'offer' || mode === 'done') { on.me = got.trade.give; on.sam = got.trade.get; on.money = trade.money; }
  // What was on the table before a reload, or before someone went on and came back: what's still free of it.
  else { const t = keep ?? (again ? now() : history.state?.table); keep = null; if (t && typeof t === 'object') { const left = { me: 0, sam: 0 }; for (const s of ['me', 'sam']) for (const id of Array.isArray(t[s]) ? t[s] : []) { const x = got[s].find(x => x.c.id === id); if (x && on[s].filter(y => y.c === x.c).length < x.n) on[s].push(x); else left[s]++; } on.money = Number.isInteger(t.money) && t.money > 0 ? Math.min(t.money, 9_999_900) : 0; if (again && left.me + left.sam) notice = 'Your cards have changed in the meantime, so some are off the table again.'; } }
  if (mode === 'both' && !got.sam.length && got.me.length || mode === 'alone' && !got.me.length) side = 'me';
  tell(sum(mode, who, got, on)); if (notice) say(notice, 0); $('#ask').hidden = mode !== 'alone'; ui.view({ mode, who, me: got.me, sam: got.sam, on, record, side }, again); if (mode !== 'offer' && mode !== 'done') changed();
  const mineArt = [...got.me, ...on.me].map(x => x.c), theirs = [...got.sam, ...on.sam].map(x => x.c); ui.paint('me', mineArt.length ? mineArt : theirs); ui.paint('sam', theirs.length ? theirs : mineArt.length > 9 ? mineArt.slice(9) : mineArt); mine(mode, who); own(mode);
}
const now = () => ({ me: ui.T.on.me.map(it => it.c.id), sam: ui.T.on.sam.map(it => it.c.id), money: ui.T.money });
// Everybody's cards as the table needs them: { side, c, n, only, wear, wished, had }.
async function lists(trade) {
  have.list(); copies(); const wear = wears(), mine = spares(), free = new Set(mine.map(x => x[0])), wanted = new Set(their?.wishes ?? []), wishes = new Set(wish.list()), took = tookFrom(list), only = their ? their.wishes.filter(id => have.list().includes(id) && !free.has(id)) : [], ids = trade ? [...trade.give, ...trade.get].map(x => x.id) : [];
  const card = await find([...mine.map(x => x[0]), ...only, ...(their?.spares ?? []).map(x => x[0]), ...ids]), there = l => l.filter(x => x.c && canSend(x.c.id)), of = l => l.map(x => ({ c: card(x.id), wear: x.wear }));
  return {
    me: [...there(mine.map(([id, n]) => ({ side: 'me', c: card(id), n, wear: wear[id] ?? '', wished: wanted.has(id) }))).sort(dear), ...there(only.map(id => ({ side: 'me', c: card(id), n: 1, only: true, wear: wear[id] ?? '', wished: true }))).sort(dear)],
    sam: there((their?.spares ?? []).map(([id, n]) => ({ side: 'sam', c: card(id), n: n - (took.get(id) ?? 0), wear: their.wear?.[id] ?? '', wished: wishes.has(id), had: have.has(plain(id)) }))).filter(x => x.n > 0).sort(dear),
    missing: ids.some(id => !card(id)), trade: trade && { give: of(trade.give).filter(x => x.c), get: of(trade.get).filter(x => x.c) },
  };
}

// ── words above and around it ──
function words(mode, who) { $('h1').textContent = mode === 'offer' ? who ? `A trade from ${who}` : 'A trade for you' : mode === 'both' || mode === 'done' && who ? who ? `You and ${who}` : 'What you could swap' : 'Trades'; document.title = `${$('h1').textContent} · ${site}`; }
const sum = (mode, who, got, on) => mode === 'offer' ? `You get ${some(on.sam.length, 'card')} and give ${count(on.me.length)}. Nothing changes until you take the trade over.` : mode === 'done' ? 'This trade is in your collection.' : mode === 'both' ? (n => n[0] || n[1] ? `${some(n[0], 'card')} for ${who || 'them'}, ${some(n[1], 'card')} for you.` : 'Nothing fits right away. Have a look through both binders.')([got.me.filter(x => x.wished && !x.only).length, got.sam.filter(x => x.wished).length]) : got.me.length ? 'Your spares and your wish list, in one link.' : 'Cards you have more than once are your spares. Share them, and find out who has what you’re missing.';
function tell(text, bad) { const el = $('#lead'); el.textContent = text; el.classList.toggle('sr', !bad); stage.classList.toggle('lost', !!bad); }
// A short message over the table, also read out loud. ms 0: until it's closed.
let hushing; const hush = () => { clearTimeout(hushing); $('#said').hidden = true; };
function say(text, ms = 5200) { clearTimeout(hushing); const el = $('#said'); el.hidden = false; $('p', el).textContent = $('#lead').textContent = text; if (ms) hushing = setTimeout(hush, Math.max(ms, text.length * 75)); }
$('#said .x').addEventListener('click', hush);
let telling; const whisper = text => { clearTimeout(telling); telling = setTimeout(() => { $('#lead').textContent = text; }, 700); };

// ── windows over the page ── Each has an entry in the browser's history, so Back closes it.
const dialogs = $$('dialog'); let leaving = null;
function enter(d) { history.pushState({ ...history.state, over: true }, ''); d.showModal(); }
const settled = () => leaving ?? Promise.resolve();
for (const d of dialogs) { d.addEventListener('cancel', e => { e.preventDefault(); d.close(); }); d.addEventListener('close', () => { if (history.state?.over && !dialogs.some(x => x.open)) { leaving = new Promise(ok => { addEventListener('popstate', ok, { once: true }); setTimeout(ok, 600); }).then(() => { leaving = null; if (ui.mode === 'both' || ui.mode === 'alone') changed(); }); history.back(); } }); }
addEventListener('popstate', () => { if (!history.state?.over) for (const d of dialogs) if (d.open) d.close(); if (where() !== key) start(); });
addEventListener('hashchange', () => { if (where() !== key) start(); });

// ── what the table asks for ──
function changed() { try { history.replaceState({ ...history.state, table: now() }, ''); } catch {} } // Safari takes only so many in half a minute
const unsaved = 'This browser isn’t saving anything right now, so your collection stays as it is. Is its storage full, or is this a private window?';
const ui = table(stage, {
  say, tell: whisper, changed, enter, wear: setWear, wishes: () => wish.list().length, name: id => byId.get(id)?.name ?? known.get(id)?.name,
  first() { const any = have.list().length; return ['No spares yet', any ? 'Cards you have more than once are your spares. Open a card you own and set how many you have, or add them by number.' : 'Cards you have more than once are your spares. Mark the cards you own first.', `<div class="acts"><a class="white" href="collection#numbers">Add cards by number</a><a class="soft" href="${any ? './?mine=all' : './'}">${any ? 'Open my cards' : 'Find a binder'}</a></div>`]; },
  // The swap itself. Returns { no } when nothing was changed, or the record and everybody's cards afterwards.
  async trade(T) {
    await settled(); const made = ui.mode !== 'offer', of = l => l.map(it => ({ id: it.c.id, wear: it.wear, only: it.only })), t = made ? seal({ give: of(T.on.me), get: of(T.on.sam), money: T.money, name: called() }) : offer, who = made ? their?.name ?? '' : offer.name, was = now();
    const r = await carry(t, { side: made ? 'made' : 'took', list, stock, who }); if (r.no === 'full') { say(unsaved, 12000); return r; } if (r.no) { say(r.no === 'done' ? 'This trade is in your collection already.' : 'One of these cards was traded somewhere else in the meantime. Have a look at what’s left.', 9000); await start({ again: r.no !== 'done' }); return r; }
    // From here on the cards have changed hands, so whatever goes wrong now may only cost the show: then the end is drawn from what's noted.
    try {
      hush(); if (made) { try { history.replaceState({ ...history.state, table: undefined }, ''); history.pushState({ done: t.id, was, on: true }, ''); } catch {} } key = where(); words('done', who); mine('done', who); own('done'); tell('This trade is in your collection.'); return { ok: r.ok, lists: await lists(null) };
    } catch (e) { console.error(e); await start(); return { no: 'shown' }; }
  },
  async undo() {
    await settled(); const r = history.state?.done ?? unpack(location.hash)?.id, record = recordOf(r), ok = await undo(r); if (record?.side === 'made') { const t = unpack(`swap=${record.code}`); keep = history.state?.was ?? { me: t.give.map(x => x.id), sam: t.get.map(x => x.id), money: t.money }; }
    if (ok) setTimeout(() => say('Undone. Your cards are as they were before.'), 60); if (history.state?.on) history.back(); else { if (record?.side === 'made') history.replaceState(null, '', location.pathname + location.search + (/^#trade=/.test(location.hash) ? location.hash : '')); await start(); }
  },
  async fresh() { await settled(); if (history.state?.on) return history.back(); history.pushState(null, '', location.pathname + location.search); start(); },
  // Which sets have more different cards now: [{ set, was, now, of }], the most first.
  async grew(r) {
    const fresh = new Set(r.change.filter(x => x[1] > 0 && x[4] === x[1]).map(x => x[0])), gone = new Set(r.change.filter(x => x[1] < 0 && !x[4]).map(x => x[0])); if (!fresh.size) return []; await needIndex(); const sets = new Map();
    for (const id of fresh) { const c = known.get(id), s = c && (index.sets.find(s => !s.mixed && s.groups.includes(c.gid)) ?? index.sets.find(s => s.groups?.includes(c.gid)) ?? index.sets.find(s => s.name === c.set)); if (s) sets.set(s, (sets.get(s) ?? 0) + 1); }
    const list = await Promise.all([...sets].sort((a, b) => b[1] - a[1]).slice(0, 6).map(async ([s]) => { const b = await load(binderOf(`set=${s.slug}`)), after = inSet(b.all, c => have.has(c)), before = inSet(b.all, c => have.has(c) ? !fresh.has(c.id) : gone.has(c.id)); return { set: s.name, was: before.have, now: after.have, of: after.of }; }));
    const grew = list.filter(x => x.now > x.was); note(r.id, { grew }); return grew;
  },
  link: r => `${home()}trade#swap=${r.code}`, copy,
  async message(T, b) {
    const side = s => T.on[s], lines = l => l.map(it => `- ${titled(it.c)}, ${about(it.c)}${it.wear ? `, ${it.wear}` : ''}${it.c.price == null ? '' : `, ${usd(it.c.price)}`}`), g = side('me'), t = side('sam'), cost = s => usd(T.sum(s) / 100);
    const text = [g.length || T.money ? `I’d give you (${cost('me')}):` : '', ...lines(g), T.money ? `- ${exact(T.money)} on top` : '', t.length ? `${g.length || T.money ? '\n' : ''}For yours (${cost('sam')}):` : '', ...lines(t)].filter(Boolean).join('\n');
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text }); return; } catch (x) { if (x.name === 'AbortError') return; } } say(await copyText(text) ? 'The trade is copied as a message. Paste it wherever you two talk.' : 'Copying didn’t work in this browser.');
  },
});
async function copy(b, text) { const was = b.dataset.was ??= b.textContent, ok = await copyText(text, b.closest('dialog') ?? document.body); b.textContent = ok ? 'Copied' : 'Copying didn’t work'; clearTimeout(b.wait); b.wait = setTimeout(() => { b.textContent = was; }, 2500); return ok; }

// ── one's own link ── It stands where it's needed: on the empty page of the other binder, or under the table once somebody's cards are there.
const address = (more = {}) => `${home()}trade#${tradeLink({ spares: spares(), wishes: wish.list(), name: $('#who').value, wear: wears(), ...more })}`;
function mine(mode, who) {
  const alone = mode === 'alone', l = spares(), w = wish.list(), any = l.length + w.length > 0; const at = alone ? $('#slot') : $('#home'); if (link.parentNode !== at) at.append(link); $('#mine').hidden = alone || mode === 'offer'; $('#t-mine').textContent = `Send ${who || 'them'} your list`; if (document.activeElement !== $('#who')) $('#who').value = called();
  $('.sub', link).textContent = any ? `Your link has ${[l.length && some(l.length, 'spare'), w.length && `${count(w.length)} ${w.length === 1 ? 'wish' : 'wishes'}`].filter(Boolean).join(' and ')} in it. Whoever opens it can trade with you.` : 'There’s nothing in your link yet: no spares, and no cards on your wish list.'; link.classList.toggle('bare', !any); $('#copy').textContent = navigator.share && matchMedia('(pointer:coarse)').matches ? 'Send your link' : 'Copy your link'; $('#url').hidden = true; $('#url').value = any ? address() : ''; $('#sent').textContent = '';
}
$('#who').addEventListener('input', () => { store.set('binder-who', JSON.stringify(nameOf($('#who').value))); $('#url').value = address(); });
link.addEventListener('submit', async e => {
  e.preventDefault(); have.list(); const url = $('#url').value = address(); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'My spare Pokémon cards', url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  if (await copy($('#copy'), url)) $('#sent').textContent = ''; else { $('#url').hidden = false; $('#url').select(); $('#sent').textContent = 'Copying didn’t work here. Press Ctrl+C now.'; }
});
// A code for the other one's camera. A long list would make it too fine to be read from a screen: then without the wishes, or not at all.
const FINE = 858; $('#code').addEventListener('click', () => { have.list(); const all = address(), part = address({ wishes: [] }), w = wish.list().length; if (all.length <= FINE) ui.large(all, 'Hold this in front of the other phone’s camera, and your binder opens there.'); else if (spares().length && part.length <= FINE) ui.large(part, `Your spares are in this code. Your ${w === 1 ? 'wish' : `${count(w)} wishes`} only fit into the link.`); else $('#sent').textContent = `${some(spares().length, 'spare')} are too many for a code. Send the link instead.`; });
// Theirs: only what's behind the # counts, wherever the link says it leads.
const linkIn = text => { let t = String(text).trim(); if (/%23(trade|swap)/i.test(t)) t = t.replace(/^.*?%23/i, '#').replace(/%3D/i, '='); return t.match(/(trade|swap)=[^\s"'<>]+/)?.[0]; };
function open(text) { const m = linkIn(text); if (!m) return false; if (location.hash === `#${m}`) start(); else location.hash = m; return true; }
$('#open').addEventListener('submit', e => { e.preventDefault(); const v = $('#theirs').value; if (!v.trim()) return $('#theirs').focus(); if (open(v)) { $('#theirs').value = ''; $('#wrong').textContent = ''; } else $('#wrong').textContent = 'That’s not a trade link. Copy all of it, from https to the end.'; }); $('#theirs').addEventListener('input', () => { $('#wrong').textContent = ''; });
$('#theirs').addEventListener('paste', () => setTimeout(() => { if (/#(trade|swap)=/.test($('#theirs').value)) $('#open').requestSubmit(); }));
$('#scan').hidden = !navigator.mediaDevices?.getUserMedia; $('#scan').addEventListener('click', () => import('./swapscan.js').then(m => m.scan({ box: $('#shown'), enter, good: linkIn, found: async text => { await settled(); open(text); } })).catch(e => { console.error(e); $('#wrong').textContent = 'The camera didn’t load. Please try again.'; }));

// ── how many of each ──
function own(mode) {
  const l = spares().map(([id, n]) => ({ c: known.get(id), n })).filter(x => x.c).sort(dear), box = $('#spares'), n = l.reduce((a, x) => a + x.n, 0); box.hidden = mode !== 'alone' || !l.length; if (box.hidden) { $('#own').innerHTML = ''; return; } $('.sub', box).textContent = `${some(n, 'card')} you can give away, ${usd(l.reduce((a, x) => a + (x.c.price ?? 0) * x.n, 0))} at today’s market prices. One of each stays with you.`;
  $('#own').innerHTML = l.map(({ c, n }) => `<div class="it" data-own="${esc(c.id)}">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="">` : '<i class="no"></i>'}<span><b>${esc(titled(c))}</b><em>${esc(about(c))}</em><em>${c.price == null ? '' : usd(c.price)}</em><span class="step" role="group" aria-label="Copies of ${esc(titled(c))}"><button type="button" data-by="-1" aria-label="One less">−</button><b>${n + 1}</b><button type="button" data-by="1" aria-label="One more"${n + 1 >= MANY ? ' disabled' : ''}>+</button></span></span></div>`).join(''); pictures($('#own'));
}
$('#own').addEventListener('click', async e => { const b = e.target.closest('[data-by]'); if (!b) return; const id = b.closest('[data-own]').dataset.own, by = b.dataset.by; have.list(); copies(); setCopies(id, copiesOf(known.get(id)) + +by); await start({ again: true }); ($(`[data-own="${CSS.escape(id)}"] [data-by="${by}"]:not(:disabled)`) ?? $('#own button'))?.focus({ preventScroll: true }); });

// Another tab, the account or a page from before changed something. Not in the middle of a swap: that ends with everything read again.
let later; const refresh = () => { clearTimeout(later); later = setTimeout(() => { if (ui.busy) refresh(); else start({ again: true }); }, 60); };
addEventListener('pageshow', e => { if (e.persisted) refresh(); }); addEventListener('storage', e => { if (e.key === null || /^binder-(have|wish|copies|swaps|swapped|wear)$/.test(e.key)) refresh(); });
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
if (history.state?.over) history.replaceState({ ...history.state, over: undefined }, '');
await start();
if (cloud && store.get(SESSION)) import('./account.js').then(m => m.account({ cloud, redraw: refresh })).catch(console.warn);
