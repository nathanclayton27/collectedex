// Profile: what someone has, what it's worth and how far each binder is, plus the settings, a copy to keep and a link to share.
import { lazy } from './get.js';
import { shortMoney } from './calc.js';
import { daysOf, getJson, have, lost, putSince, read, SESSION, since as days, store, wish } from './pages.js';
import { forgets, keep } from './keep.js';
import { address, marked } from './pictures.js';
import { matchList, readList, textOf } from './importer.js';
import { packed, pathOf } from './share.js';
import { collect, totalsOf, since } from './tally.js';
import { numbers } from './numbers.js';
import { badge } from './app/symbols.js';
import { begin, coming, part } from './bento.js';
import { addMade, made } from './made.js';
import { besides, copies, copiesOf, forget, putCopies, remember, spares, watch as watchCopies, worthOf as valueOf, tidy } from './copies.js';
import { badge as waits } from './pending.js';
import { bar, tile as toTick } from './buy.js';

// The page is one screen of tiles (bento.js), and it's told here what's in them: part('value', …).
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], count = n => n.toLocaleString('en-US'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 100 ? 2 : 0 }), some = (n, one, more = one + 's') => `${count(n)} ${n === 1 ? one : more}`;
const write = (k, v) => store.set('binder-' + k, JSON.stringify(v));
const files = new Map(), file = url => { if (!files.has(url)) files.set(url, getJson(url).catch(e => { files.delete(url); throw e; })); return files.get(url); };
const show = (id, on) => { document.getElementById(id).hidden = !on; };
waits($('#spare .big')); // how many trades are pending

// ── the figures ──
let someone; // who's signed in
const warn = keep($('#keep'), { read, write, account: !!$('#in'), signIn: () => $('#in').click(), save: () => $('#save').click() });
let near = read('near', 'set'), long = false, now = null;
async function draw() {
  const ids = have.list(), wants = wish.list(); part('count', { cards: ids.length, wishes: wants.length }); $('.hero').classList.toggle('full', ids.length > 0);
  copies(); for (const id of ['showing', 'worth', 'near', 'series', 'acts', 'spare']) show(id, ids.length); show('share', ids.length || wants.length); show('wished', wants.length); show('none', !ids.length && !wants.length); show('which', ids.length && wants.length); for (const id of ['sheet', 'clear']) document.getElementById(id).disabled = !ids.length; $('#save').disabled = !ids.length && !wants.length && !made().length;
  lazy(() => import('./facedoor.js')).then(m => m.door([$('[data-k=face]'), $('#toface')], ids)).catch(e => console.warn(e));
  if (wants.length) wishes(wants).catch(() => {}); if (ids.length) extra().catch(e => console.warn(e));
  const chosen = made().length > 0 || read('pins', []).length > 0; if (chosen || !ids.length) stand(); // otherwise it shows the sets with the most cards, which come with the figures
  warn(ids.length, someone ?? store.get(SESSION));
  if (!ids.length) { doors([], null, null); $('#sum').textContent = 'The cards you have, all in one place.'; $('#fan').innerHTML = ''; fanned = ''; now = null; return; }
  let all, shelves, dex; try { [all, shelves, dex] = await Promise.all(['data/all.json', 'data/shelves.json', 'data/pokemon.json'].map(file)); } catch { const why = lost('The prices didn’t load. Your cards are still saved here. Please reload the page.'); $('#sum').textContent = why; part('failed', why); return; }
  now = collect({ all, sets: shelves.sets, eras: shelves.eras, pokemon: dex.pokemon, ids, prizes: read('prizes', false) === true });
  // The total and the line below are for one of each. What's there more than once is said next to it.
  const cost = new Map(now.best.flatMap(b => [[b.id.split('-')[0], b.price], [b.id, b.price]])), more = besides(valueOf(spares(), id => cost.get(id)), usd);
  const t = totalsOf(now), day = new Date(all.asOf).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  $('#sum').innerHTML = `<b>${usd(t.value)}</b>for ${some(t.versions, 'card')}${t.versions > t.cards ? `, ${count(t.cards)} of them different` : ''}${more ? `<small class="more">${more}</small>` : ''}<small>TCGplayer market prices as of ${day}${t.unpriced ? `, ${some(t.unpriced, 'card')} without a price` : ''}</small>`;
  const then = since(read('past', []), all.asOf.slice(0, 10), now.best); write('past', then.past);
  if (then.from && Math.abs(then.change) >= .01) $('#sum').insertAdjacentHTML('beforeend', `<small>${then.change > 0 ? 'Up' : 'Down'} ${usd(Math.abs(then.change))} since ${new Date(`${then.from}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small>`);
  doors(now.best.slice(0, 5).map(b => b.id), now.dex[0], now.pokemon.map(p => p.key.slice(2)));
  const up = then.from && Math.abs(then.change) >= .01; part('value', worthOf = { usd: usd(t.value), cards: t.versions, more, change: up ? `${then.change > 0 ? 'up' : 'down'} ${usd(Math.abs(then.change))}` : '', near: nearest() });
  tiles(); eras(); fan(); if (!chosen) stand(); earlier(all.asOf.slice(0, 10), shelves.sets); nearCards().catch(e => console.warn(e));
}
let worthOf = null;
// The ways to the display case and the wall: as tiles, and large on the page "Show them off".
function doors(best, dex, own) {
  lazy(() => import('./casedoor.js')).then(m => Promise.all([$('[data-k=case]'), $('#todisplay')].map(el => m.door(el, best)))).catch(e => console.warn(e));
  lazy(() => import('./walldoor.js')).then(m => Promise.all([$('[data-k=wall]'), $('#towall')].map(el => m.door(el, dex, own)))).catch(e => console.warn(e));
}
// The pinned binders on their shelf (shelf.js), or the sets with the most of someone's cards while nothing is pinned.
let standing;
function stand() {
  const box = $('#shelf'), pins = () => { const l = read('pins', []); return Array.isArray(l) ? l.filter(p => typeof p?.key === 'string') : []; };
  if (standing) { standing.then(s => s?.draw()).catch(e => console.warn(e)); return; }
  // Its place is kept free until it's there, so nothing below it jumps.
  const n = Math.min(40, made().filter(m => m.slots.some(Boolean)).length + pins().filter(p => !p.key.startsWith('made=')).length || Math.min(10, now?.sets.length ?? 0)); if (n) { const b = $('.boards', box), wide = b.clientWidth; b.style.minHeight = `${Math.ceil(n * 68 / wide) * (wide < 560 ? 300 : 440)}px`; }
  standing = lazy(() => import('./shelf.js')).then(m => m.shelf(box, { read, write, esc, pins, prints: () => read('prints', true) !== false, spare: () => (now?.sets ?? []).toSorted((a, b) => b.have - a.have).slice(0, 10).map(s => s.key) })).catch(e => { standing = null; box.hidden = true; console.warn(e); });
}
// The same cards on earlier days (past.js). It loads their prices when its place on the page is near.
let line;
function earlier(day, sets) {
  const list = now.best, groups = list.every(b => b.set) ? [...new Set(sets.filter(s => now.in.includes(s.slug)).flatMap(s => s.groups))] : null;
  line ??= lazy(() => import('./past.js')).then(m => m.allPast($('#worth .past'))); line.then(l => { if (now?.best === list) l.set(list, groups, day); }).catch(e => { line = null; console.warn(e); });
}
// What there's more than one of, the dearest first.
async function extra() {
  const l = spares(), n = l.reduce((a, x) => a + x[1], 0); part('spares', { n, imgs: n ? null : [] }); $('#sparing').textContent = n ? `${some(n, 'card')} you have more than you need.` : 'Have a card more than once? Open it and set how many you have. Then a link shows a friend what you could swap.'; if (!n) { $('#extra').innerHTML = ''; return; }
  const { cardsWith } = await lazy(() => import('./findcards.js')), by = new Map((await cardsWith(l.map(x => x[0]))).map(c => [c.id, c])), all = l.filter(x => by.has(x[0])).sort((x, y) => (by.get(y[0]).price ?? 0) - (by.get(x[0]).price ?? 0)), worth = valueOf(all, id => by.get(id).price).value;
  $('#sparing').textContent = `${some(n, 'card')} you have more than you need, ${usd(worth)} at today’s market prices.`;
  part('spares', { n, imgs: all.slice(0, 3).map(([id]) => by.get(id).img).filter(Boolean) });
  $('#extra').innerHTML = all.slice(0, 12).map(([id, k]) => { const c = by.get(id); return `<a href="trade">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img)}" alt="">` : '<i class="no"></i>'}<b>${esc(c.name)}</b><span>${esc([c.set, c.no].filter(Boolean).join(' '))}<br>${k} spare${c.price == null ? '' : `, ${usd(c.price)}${k > 1 ? ' each' : ''}`}</span></a>`; }).join('');
}
// The wishes, the dearest first, to tick and buy at once (buy.js). A dozen at a time: the next ones when the end of them comes near.
const ticked = new Set(), STEP = 24; let cart, asked = 0, more;
async function wishes(ids) {
  const mine = ++asked, [all, shelves] = await Promise.all(['data/all.json', 'data/shelves.json'].map(file)), w = collect({ all, sets: shelves.sets, eras: shelves.eras, pokemon: [], ids, prizes: true }); if (mine !== asked) return;
  const bare = totalsOf(w).unpriced; $('#wishes').textContent = `${some(ids.length, 'card')}, ${usd(w.value)} at today’s market prices.${bare ? ` ${count(bare)} ${bare > 1 ? 'have no price and aren’t' : 'has no price and isn’t'} counted.` : ''}`;
  const got = new Map(), get = async l => { for (const c of (await Promise.all([...new Set(l.map(b => b.set))].filter(Boolean).map(async set => (await file(`data/sets/${set}.json`)).cards))).flat()) got.set(c.id, c); return l.map(b => got.get(b.id)).filter(Boolean); };
  for (const id of ticked) if (!ids.includes(id)) ticked.delete(id);
  const first = await get(w.best.slice(0, 12)); if (mine !== asked) return; part('wishes', { n: ids.length, usd: usd(w.value), imgs: first.slice(0, 12).map(c => c.img).filter(Boolean).map(address) });
  const box = $('#want'), put = l => box.insertAdjacentHTML('beforeend', l.map(c => toTick(c, c.img && marked(address(c.img), c.st), ticked.has(c.id))).join('')); box.innerHTML = ''; put(first);
  const cost = new Map(w.best.map(b => [b.id, b])), draw = () => { cart ??= bar(document.body, { ids: JSON.parse($('#own').textContent || '{}') }); cart.set([...ticked].map(id => ({ id, d: got.get(id)?.d, price: got.get(id)?.price ?? cost.get(id)?.price ?? null })), [...got.keys()]); }; if (ticked.size || cart) draw();
  box.onclick = e => { const t = e.target.closest('.buy-tile'); if (!t) return; const id = t.dataset.id; if (!ticked.delete(id)) ticked.add(id); t.setAttribute('aria-pressed', ticked.has(id)); draw(); };
  more?.disconnect(); let at = 12, busy = false; const end = $('#wantmore'); if (w.best.length <= at) return;
  more = new IntersectionObserver(async l => { if (busy || !l.some(e => e.isIntersecting)) return; busy = true; const mark = more; try { const next = await get(w.best.slice(at, at + STEP)); if (mine !== asked) return; put(next); at += STEP; } catch (e) { console.warn(e); } busy = false; mark.unobserve(end); if (at < w.best.length) setTimeout(() => mine === asked && mark.observe(end), 50); }, { rootMargin: '900px' }); more.observe(end);
}
const nearest = () => { const l = now[{ p: 'pokemon', dex: 'dex' }[near] ?? 'sets'], x = l.find(x => x.have < x.cards) ?? l[0]; return x && { key: x.key, name: x.name, have: x.have, cards: x.cards, dex: near === 'dex' }; };
// Its tile shows three of the cards that are still missing. Only where the tile has room for them.
const roomy = matchMedia('(min-width:560px)'); roomy.addEventListener('change', () => nearCards());
async function nearCards() {
  const x = now && nearest(); if (!x || !roomy.matches) return; const { ids, missing } = now.few(x.key, 6), { cardsWith } = await lazy(() => import('./findcards.js')), by = new Map((await cardsWith(ids)).map(c => [c.id, c]));
  if (now && nearest().key === x.key) part('nearly', { imgs: ids.map(id => by.get(id)?.img).filter(Boolean).slice(0, 3), missing });
}
function tiles() {
  const list = now[{ p: 'pokemon', dex: 'dex' }[near] ?? 'sets'], few = innerWidth < 760 ? 6 : 12, shown = long ? list : list.slice(0, few);
  for (const b of $$('[data-near]')) b.setAttribute('aria-pressed', b.dataset.near === near);
  $('#rule').textContent = near === 'dex' ? 'One card of each Pokémon, whichever you have. “Missing” counts the cheapest card of each one you don’t.' : 'A card counts as soon as you have any version of it.';
  $('#tiles').innerHTML = shown.map((x, i) => { const p = Math.floor(x.have / x.cards * 100), done = x.have === x.cards; return `<a class="tile${done ? ' done' : ''}" href="${pathOf(x.key)}"><span class="ring" style="--p:${x.have ? Math.max(p, 2) : 0}"><svg viewBox="0 0 78 78" aria-hidden="true"><circle cx="39" cy="39" r="35" pathLength="100"/><circle cx="39" cy="39" r="35" pathLength="100" style="animation-delay:${Math.min(i, 12) * 50}ms"/></svg>${p < 1 && x.have ? '<1' : p}%</span><b>${esc(x.name)}</b><small>${done ? `All ${count(x.cards)} ${near === 'dex' ? 'Pokémon' : 'cards'}` : `${count(x.have)} of ${count(x.cards)}${near === 'dex' ? ' Pokémon' : ''}${x.missing ? `<br>Missing: ${x.missing < 1000 ? usd(x.missing) : shortMoney(x.missing)}` : ''}`}</small></a>`; }).join('');
  const more = $('#all'); more.hidden = list.length <= few; more.textContent = long ? 'Show fewer' : `Show all ${count(list.length)}`;
}
function eras() {
  const list = now.eras.filter(e => e.versions), top = Math.max(...list.map(e => e.value)) || 1;
  $('#eras').innerHTML = list.map(e => `<div class="era"><span>${esc(e.name)}</span><div><i style="--w:${(e.value / top).toFixed(4)}"></i><em>${!e.value ? 'No price' : e.value < 1000 ? usd(e.value) : shortMoney(e.value)} · ${some(e.versions, 'card')}</em></div></div>`).join('');
}
// The five dearest, from the files of the sets they're in.
document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.src.includes('#v=')) lazy(() => import('./stamps.js')).then(m => m.dress(i)).catch(() => {}); }, true);
let fanned = '';
async function fan() {
  const box = $('#fan'), best = now.best.slice(0, 14), key = best.map(b => b.id).join(); if (key === fanned) return; fanned = key;
  const cards = (await Promise.all([...new Set(best.map(b => b.set))].map(async set => { try { return (await file(`data/sets/${set}.json`)).cards.map(c => ({ ...c, home: set })); } catch { return []; } }))).flat(), seen = new Set();
  const five = best.map(b => cards.find(c => c.id === b.id)).filter(c => c?.img && !seen.has(c.img) && seen.add(c.img)).slice(0, 5);
  if (key !== fanned || !five.length) return; part('best', five.map(c => c.img));
  // The dearest in the middle, on top.
  const order = [3, 1, 0, 2, 4].map(i => five[i]).filter(Boolean), mid = order.indexOf(five[0]);
  box.innerHTML = order.map((c, i) => `<a href="${esc(pathOf(`set=${c.home}`))}" tabindex="-1" style="--i:${i - mid};--d:${Math.abs(i - mid)};--n:${Math.abs(i - mid)};z-index:${9 - Math.abs(i - mid)}" title="${esc(`${c.name}, ${c.set}`)}"><img crossorigin="anonymous" src="${esc(marked(address(c.img), c.st))}" alt=""></a>`).join('');
  for (const img of $$('img', box)) img.onerror = () => img.closest('a').remove();
  const room = $('#room'), i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { room.style.backgroundImage = `url("${i.src}")`; room.classList.add('on'); }; i.src = address(five[0].img);
}
if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) addEventListener('pointermove', e => { const f = $('#fan').style; f.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3)); f.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3)); }, { passive: true });

// ── settings ── The same ones the binders use.
const SWITCH = { prizes: false, prints: true, '3d': true, count: true };
function settings() {
  for (const b of $$('[data-switch]')) b.setAttribute('aria-checked', read(b.dataset.switch, SWITCH[b.dataset.switch]) === true);
  for (const b of $$('[data-cond]')) b.setAttribute('aria-pressed', b.dataset.cond === read('cond', 'mp'));
}

// ── a link to share ──
let sharing = 'have';
const which = () => { const h = have.list().length, w = wish.list().length; if (!h && w) sharing = 'wish'; if (h && !w) sharing = 'have'; for (const b of $$('#which [data-list]')) b.setAttribute('aria-pressed', b.dataset.list === sharing); };
$('#link').addEventListener('submit', e => {
  e.preventDefault(); which(); const code = packed((sharing === 'wish' ? wish : have).list()), who = $('#who').value.replace(/[^\p{L}\p{N} &.'’-]/gu, '').replace(/ +/g, ' ').trim(), url = new URL(`./#cards=${code}${who || sharing === 'wish' ? '~' + encodeURIComponent(who) : ''}${sharing === 'wish' ? '~w' : ''}`, location.href).href;
  // Longer addresses don't get through everywhere. What's behind # stays in the browser: no server is told which cards these are.
  if (url.length > 30000) { show('made', false); $('#said').textContent = 'That’s too many cards for a link. Save a copy below and send the file instead: it opens on this page.'; return; }
  $('#url').value = url; show('made', true); $('#said').textContent = url.length > 1900 ? 'The link is long because it holds every card. Some chat apps cut off long links, so check it after you send it.' : ''; $('#url').select();
});
$('#copy').addEventListener('click', async () => {
  const box = $('#url'); let ok = false; try { await navigator.clipboard.writeText(box.value); ok = true; } catch { box.select(); try { ok = document.execCommand('copy'); } catch {} }
  $('#said').textContent = ok ? 'Copied.' : 'Copying didn’t work here. Select the link and copy it by hand.';
});

if (navigator.share) { const b = $('#send'); b.hidden = false; b.addEventListener('click', () => navigator.share({ title: sharing === 'wish' ? 'My Pokémon card wish list' : 'My Pokémon cards', url: $('#url').value }).catch(() => {})); }
// The wish list in plain words, for a message to someone.
async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok; } }
$('#text').addEventListener('click', async e => {
  const b = e.currentTarget, want = new Set(wish.list()); b.disabled = true;
  try {
    const { sets } = await file('data/all.json'), has = id => want.has(id) || want.has(id.split('-')[0]), inside = sets.filter(([, row]) => row.split(';').some(x => has(x.slice(0, x.indexOf('|'))))).map(s => s[0]), seen = new Set(), lines = [];
    for (const set of inside) for (const c of (await file(`data/sets/${set}.json`)).cards) if ((want.has(c.id) || want.has(String(c.pid))) && !seen.has(c.id) && seen.add(c.id)) lines.push([c.no && c.name.endsWith(` ${c.no.split('/')[0]}`) ? `${c.name.slice(0, -c.no.split('/')[0].length - 1)} ${c.pn ?? c.no}` : c.name, c.set, c.variant].filter(Boolean).join(', '));
    b.textContent = await copyText(lines.join('\n')) ? `Copied ${some(lines.length, 'card')}` : 'Copying didn’t work';
  } catch { b.textContent = 'That didn’t work'; }
  b.disabled = false; setTimeout(() => { b.textContent = 'Copy as text'; }, 3000);
});

// ── a copy to keep ──
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30_000); }
// Rows as a spreadsheet. A cell that starts with = or the like would be run as a formula by some programs.
const cell = v => { const s = String(v ?? ''), safe = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }, sheetOf = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
const kept = text => { $('#kept').textContent = text; }, done = text => kept(have.kept() && wish.kept() ? text : 'This browser isn’t saving your cards. They’ll be gone when you close this page.');
$('#safari').hidden = !forgets(navigator);
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
$('#save').addEventListener('click', () => { const cards = have.list(); download(`my-binders-${today()}.json`, JSON.stringify({ kind: 'binder-collection', version: 1, saved: new Date().toISOString(), cards, wishes: wish.list(), pins: read('pins', []), made: made(), since: days(), copies: copies(), case: read('case') ?? undefined, wall: read('wall') ?? undefined, pending: read('pending') ?? undefined, wear: read('wear') ?? undefined }), 'application/json'); kept(`Saved ${some(cards.length, 'card')}${wish.list().length ? ` and a wish list of ${count(wish.list().length)}` : ''} to your downloads.`); });
$('#sheet').addEventListener('click', async e => {
  const b = e.currentTarget; b.disabled = true; kept('Making the spreadsheet…');
  try {
    const want = new Set(have.list()), rows = [], seen = new Set(); for (const set of now.in) for (const c of (await file(`data/sets/${set}.json`)).cards) if ((want.has(c.id) || want.has(String(c.pid))) && !seen.has(c.id) && seen.add(c.id)) rows.push([c.no && c.name.endsWith(` ${c.no.split('/')[0]}`) ? c.name.slice(0, -c.no.split('/')[0].length - 1) : c.name, c.pn ?? c.no, c.set, c.variant || '', c.type, c.price ?? '', `https://www.tcgplayer.com/product/${c.pid}`, Math.max(1, copiesOf(c))]);
    download(`my-cards-${today()}.csv`, sheetOf([['Name', 'Number', 'Set', 'Version', 'Rarity', 'Market price (USD)', 'TCGplayer', 'Quantity'], ...rows]), 'text/csv'); kept(`Saved ${some(rows.length, 'card')} to your downloads.`);
  } catch { kept('That didn’t work. Please try again.'); }
  b.disabled = false;
});
// A question under the buttons, with its answers.
function ask(text, answers, box = $('#ask'), field = $('#file')) {
   if (box.hidden) ask.back = document.activeElement; box.setAttribute('role', 'group'); box.setAttribute('aria-label', text); box.innerHTML = `<p>${esc(text)}</p>`; for (const [label, run, plain] of answers) { const b = Object.assign(document.createElement('button'), { type: 'button', className: plain ? 'big plain' : 'big', textContent: label }); b.onclick = () => { const from = ask.back; box.hidden = true; run?.(); if (box.hidden) [from, field].find(x => x?.isConnected && !x.disabled)?.focus(); else ask.back = from; }; box.append(b); }
  box.hidden = false; box.querySelector('button').focus();
}
// The display case and the wall from a file. What's here already stays: a case with cards in it, and a place on the wall someone has chosen a card for.
async function addShown(data) {
  if (data?.case?.cards?.length) { const c = await lazy(() => import('./caselink.js')); if (!c.kept().cards.length) c.keep(data.case); }
  if (data?.wall) { const { picks } = await lazy(() => import('./walldata.js')), more = { ...picks(data.wall), ...picks(read('wall', {})) }; if (Object.keys(more).length) write('wall', more); }
}
// Trades that are agreed but haven't happened yet, and the condition of the spares.
async function addTrades(data) { if (!data?.pending && !data?.wear) return; const { bring } = await lazy(() => import('./swaps.js')), left = await bring(data); if (left) $('#kept').append(` There’s no room for ${some(left, 'pending trade')} of it.`); }
$('#file').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; kept(''); let data; try { if (f.size > 5e6) throw 0; data = JSON.parse(await f.text()); } catch { kept('That file isn’t a copy from this site.'); return; }
  const ids = list => [...new Set((Array.isArray(list) ? list : []).filter(x => typeof x === 'string' && /^\d+(-\w{1,3})?$/.test(x)))], cards = ids(Array.isArray(data) ? data : data?.cards), wants = ids(data?.wishes), mine = have.list();
  const own = addMade(data?.made, true), addPins = () => { if (own) addMade(data.made); if (data?.copies) { const was = copies(), more = { ...was }; for (const [id, n] of Object.entries(tidy(data.copies))) if (n > (was[id] ?? 1)) more[id] = n; putCopies(more); } addShown(data).catch(console.warn); addTrades(data).catch(console.warn); if (!Array.isArray(data?.pins)) return; const l = read('pins', []), here = Array.isArray(l) ? l.filter(p => typeof p?.key === 'string') : []; write('pins', [...here, ...data.pins.filter(p => typeof p?.key === 'string' && !here.some(x => x.key === p.key)).map(p => ({ key: p.key, filter: p.filter && typeof p.filter === 'object' ? p.filter : {} }))]); };
  if (!cards.length && wants.length) { const here = wish.list(), more = wants.filter(id => !mine.includes(id) && !here.includes(id)); wish.replace([...here, ...more]); addPins(); done(more.length ? `Done. ${some(more.length, 'card')} from the file added to your wish list.` : 'Everything in that file is on your wish list or in your collection already.'); draw(); return; } // a card someone has isn’t wished for
  if (!cards.length && own) { addPins(); kept(`Done. ${some(own, 'binder')} of your own from the file added.`); draw(); return; }
  if (!cards.length) { kept('There are no cards in that file.'); return; }
  const put = (list, only) => { have.replace(list); if (only) { const own = new Set([...list, ...have.list()]); putCopies(Object.fromEntries(Object.entries(data?.copies ?? copies()).filter(([id]) => own.has(id)))); } /* how many there were of the others goes with them */ if (data?.since) putSince(daysOf(data.since)); if (wants.length) wish.replace([...new Set([...wish.list(), ...wants])].filter(id => !list.includes(id))); addPins(); done(`Done. You have ${some(list.length, 'card')} here now${wish.list().length ? ` and ${count(wish.list().length)} on your wish list` : ''}.`); draw(); };
  const fresh = cards.filter(id => !mine.includes(id)).length;
  if (!mine.length) put(cards); else ask(`The file has ${some(cards.length, 'card')}, ${count(fresh)} of them new. You have ${count(mine.length)} here.`, [['Add the new ones', () => put([...new Set([...mine, ...cards])])], ['Use only the file', () => put(cards, true), true], ['Cancel', null, true]]);
});
// ── cards from another app ──
let asking = null; // takes the questions about a list away again
$('#csv').addEventListener('change', async e => {
  const f = e.target.files[0], say = t => { $('#brought').textContent = t; }, box = $('#asked'), left = $('#left'); e.target.value = ''; if (!f) return; asking?.(); box.hidden = left.hidden = true; say('Reading the file…');
  let list = null; try { if (f.size < 2e7) list = readList(textOf(await f.arrayBuffer())); } catch {}
  if (!list) { say('That file isn’t a list of cards. It has to be a CSV file with a column for the product ID, or for the name and the set.'); return; }
  const other = list.skipped.games + list.skipped.languages, none = list.skipped.empty, also = (other ? ` ${some(other, 'line')} for other games or languages left out.` : '') + (none ? ` ${some(none, 'line')} with a quantity of 0 left out.` : ''); if (!list.rows.length) { say(`There are no English Pokémon cards in that file.${also}`); return; }
  let r, world; try { const [all, { sets }, groups] = await Promise.all([file('data/all.json'), file('data/shelves.json'), file('data/groups.json').catch(() => [])]); world = { all, sets, groups, cardsOf: async s => (await file(`data/sets/${s}.json`)).cards }; r = await matchList(list.rows, world); } catch (x) { console.error(x); say('The card lists didn’t load. Please try again.'); return; }
  // What doesn't fit becomes a few questions (importask.js). Without any, or when they don't load, it's as before: a list of the lines that are left.
  if (r.missing.length) {
    const area = document.createElement('div'), section = $('#bring'); area.className = 'askbox'; asking = () => { asking = null; section.classList.remove('asks'); area.remove(); };
    try { const { questions } = await lazy(() => import('./importask.js')); box.before(area); if (await questions({ rows: list.rows, result: r, world, box: area, left: leave, cancel() { asking?.(); say(''); left.hidden = true; $('#csv').focus(); }, add(found, missing) { asking?.(); leave(missing); offer(found, true); scrollTo({ top: 0, behavior: 'instant' }); } })) { say(''); section.classList.add('asks'); scrollTo({ top: 0, behavior: 'instant' }); area.querySelector('.ak-ends button, .ak-picks button')?.focus({ preventScroll: true }); return; } } catch (x) { console.warn(x); }
    asking?.();
  }
  leave(r.missing); offer(r.found);
  // The lines that are left, each with its reason.
  function leave(missing) {
    left.hidden = !missing.length; if (!missing.length) return;
    const WHY = { set: 'unknown set', card: 'no such card in that set', several: 'more than one card fits', number: 'unknown product', empty: 'no name' };
    $('summary', left).textContent = `${some(missing.length, 'line')} not recognized`;
    // The first 200, and the others when someone wants to see them, a thousand at a time so a very long list doesn't stop the page.
    const list = $('ul', left), rest = $('[data-rest]', left), show = n => list.insertAdjacentHTML('beforeend', missing.slice(list.children.length, n).map(({ row, why }) => `<li>${esc([row.name || row.pid, row.no, row.set].filter(Boolean).join(', '))} <small>${WHY[why]}</small></li>`).join('')); list.innerHTML = ''; show(200);
    rest.hidden = missing.length <= 200; rest.textContent = `Show all ${count(missing.length)}`; rest.onclick = () => { rest.hidden = true; const first = list.children.length, on = () => { if (left.missing !== missing) return; show(list.children.length + 1000); if (list.children.length < missing.length) setTimeout(on); }; on(); list.children[first].tabIndex = -1; list.children[first].focus(); }; left.missing = missing;
    $('[data-lines]', left).onclick = () => download(`not-recognized-${today()}.csv`, sheetOf([['Name', 'Set', 'Number', 'Printing', 'Quantity', 'Product ID', 'Why'], ...missing.map(({ row, why }) => [row.name, row.set || row.code, row.no, row.print, row.count, row.pid, WHY[why]])]), 'text/csv');
  }
  // What was found, to be added: after a question, or at once when someone pressed the button beside the questions.
  function offer(found, now = false) {
  const mine = have.list(), ids = [...new Set(found.map(x => x.id))], fresh = ids.filter(id => !mine.includes(id)), open = new Set(found.filter(x => x.open).map(x => x.id)).size, unsaid = open ? ` For ${count(open)} the file doesn’t say which version, so the ordinary one is taken.` : '';
  if (!ids.length) { say(`${list.rows.length === 1 ? 'The one line in it doesn’t fit' : `None of the ${count(list.rows.length)} lines fit`} a card here.${also}`); return; }
  say(`Found ${some(ids.length, 'different card')} in ${some(list.rows.length, 'line')}${fresh.length < ids.length ? `, ${count(fresh.length)} of them new here` : ''}.${unsaid}${also}`);
  // How many the file says of each, where that's more than what's here.
  const many = {}; for (const { row, id } of found) many[id] = (many[id] ?? 0) + Math.max(1, Math.floor(row.count)); const was = copies(), more = Object.entries(many).filter(([id, n]) => n > 1 && n > (was[id] ?? 1)), take = () => { if (more.length) putCopies({ ...copies(), ...Object.fromEntries(more) }); }, doubles = more.length === 1 ? 'One card is in the file more than once' : `${count(more.length)} cards are in the file more than once`, extras = more.length ? ` ${doubles}: the extra ones become spares.` : '';
  if (!fresh.length) { if (more.length && now) { take(); draw(); say('Done. The extra ones are your spares.'); } else if (more.length) ask(`Take over how many you have? ${doubles}.`, [['Yes', () => { take(); draw(); say('Done. The extra ones are your spares.'); }], ['No', () => say(''), true]], box, $('#csv')); return; }
  const put = () => { const wished = wish.list(); take(); have.replace([...new Set([...have.list(), ...fresh])], true); wish.replace(wish.list().filter(id => !fresh.includes(id))); draw(); say(have.kept() ? `Added. You have ${some(have.list().length, 'card')} now.${now ? unsaid + also : ''}` : 'This browser isn’t saving your cards. They’ll be gone when you close this page.'); ask('Added by mistake?', [['Undo', () => { putCopies(was); have.replace(have.list().filter(id => !fresh.includes(id))); wish.replace([...new Set([...wish.list(), ...wished])]); draw(); say('Undone.'); }, true], ['Done', null, true]], box, $('#csv')); };
  if (now) put(); else ask(`Add ${some(fresh.length, 'card')} to your collection?${extras}`, [['Add them', put], ['Cancel', () => say(''), true]], box, $('#csv'));
  }
});
$('#clear').addEventListener('click', () => { const was = have.list(), past = read('past', []); ask(`Remove all ${some(was.length, 'card')} from this browser${someone ? ' and your account' : ''}?`, [['Remove them', () => { forget(was); have.replace([]); write('past', []); draw(); kept(''); ask('Removed.', [['Undo', () => { have.replace(was); remember(was); write('past', past); draw(); }], ['Done', null, true]]); }], ['Keep them', null, true]]); });

// ── wiring ──
document.addEventListener('click', e => {
  const at = q => e.target.closest(q); let el;
  if (el = at('[data-near]')) { near = el.dataset.near; long = false; write('near', near); if (now) { tiles(); part('value', worthOf = { ...worthOf, near: nearest() }); nearCards().catch(e => console.warn(e)); } }
  else if (at('#all')) { long = !long; tiles(); }
  else if (el = at('[data-switch]')) { const k = el.dataset.switch; write(k, read(k, SWITCH[k]) !== true); settings(); if (k === 'prizes') draw(); if (k === 'prints') byNumber.draw(); }
  else if (el = at('[data-cond]')) { write('cond', el.dataset.cond); settings(); }
  else if (el = at('#which [data-list]')) { sharing = el.dataset.list; which(); show('made', false); }
  else if (el = at('[data-to]')) { sharing = el.dataset.list ?? 'have'; which(); show('made', false); } // bento.js opens the page
});
const byNumber = numbers($('#numbers'), { file, some, usd, esc, have, wish, store, changed: draw, badge, prints: on => { if (on != null) { write('prints', on); settings(); } return read('prints', true) !== false; } });
have.watch(() => { settings(); draw(); byNumber.draw(); }); wish.watch(draw); watchCopies(() => { draw(); byNumber.draw(); });
// The set in the address is only for the page it opened.
addEventListener('room', () => { if (document.documentElement.dataset.room !== 'numbers') byNumber.from(); });
begin({ numbers: () => byNumber.open() }); settings(); which(); draw();

// ── an account ── Only when site/cloud.json names a project. Nothing of it is loaded for someone who never signs in.
const cloud = JSON.parse($('#cloud')?.textContent || 'null');
if (cloud) {
  const me = $('#me'), out = $('#out'), enter = $('#in'); let sync, answer;
  const only = $('#only').textContent, safari = $('#safari').hidden;
  const tell = ({ user, state, problem, crowded }) => {
    someone = user?.email; enter.hidden = !!user; out.hidden = !user; show('leave', user); $('#safari').hidden = safari || !!user; warn(have.list().length, user ?? store.get(SESSION));
    $('#only').textContent = user ? 'Your cards are also saved in your account. A copy of your own is still good to have.' : only;
    if (!user) { $('#whose').hidden = true; answer?.(); }
    me.textContent = user ? `${user.email}: ${{ getting: 'getting your cards…', waiting: 'one question first.', saving: 'saving…', later: 'your newest cards are saved in this browser. Your account gets them later.', saved: crowded?.length ? `everything but your ${crowded.map(k => ({ own: 'own binders', copies: 'spares', games: 'games', since: 'dates' })[k] ?? 'pins').join(' and ')} is saved to your account. There are too many of them.` : 'everything is saved to your account.', failed: 'your account can’t be reached right now. Your cards are still saved in this browser.' }[state]}`
      : problem ? problem === 'cancelled' ? 'You’re not signed in.' : 'Signing in didn’t work. Please try again.' : 'Have the same cards, wish list and binders on all your devices. The site works without an account too.';
    part('account', { user: !!user, state, problem, crowded });
  };
  // Cards of another account, or of someone else, are in this browser.
  const whose = ({ cards, pins, own }, email) => new Promise(ok => { const one = cards + pins + own === 1; answer = ok; ask(`${[cards && some(cards, 'card'), pins && some(pins, 'pin'), own && some(own, 'binder')].filter(Boolean).join(' and ').replace(' and ', cards && pins && own ? ', ' : ' and ')} in this browser ${one ? 'isn’t' : 'aren’t'} in the account ${email}. ${one ? 'Is it' : 'Are they'} yours? If not, ${one ? 'it comes' : 'they come'} back when you sign out.`, [['Yes, add to my account', () => ok(true)], ['No, show only my account', () => ok(false), true]], $('#whose'), out); });
  const start = () => sync ??= lazy(() => import('./account.js')).then(m => m.account({ cloud, ask: whose, tell, redraw() { settings(); draw(); byNumber.draw(); } })).catch(e => { console.warn(e); sync = null; tell({ state: 'out', problem: 'failed' }); });
  const busy = async (b, f) => { b.disabled = true; try { return await f(await start()); } catch (e) { return e.message; } finally { b.disabled = false; } };
  tell({ state: 'out' });
  const back = /[#&](id_token|error)=/.test(location.hash); if (back || store.get(SESSION)) { enter.hidden = true; me.textContent = 'Opening your account…'; coming(back); start(); }
  // The button in the settings, and the one beside the title.
  for (const b of [enter, $('[data-in]')]) b.addEventListener('click', async () => { const why = await busy(b, s => s?.signIn()); if (why) { console.warn(why); tell({ state: 'out', problem: 'failed' }); } });
  out.addEventListener('click', () => busy(out, s => s.signOut()));
  $('#drop').addEventListener('click', e => ask(`Delete the account ${someone} and everything saved in it?`, [['Delete it', async () => { const why = await busy(e.target, s => s.remove()); $('#gone').textContent = why ? `That didn’t work: ${why}` : ''; if (!why) me.textContent = 'Your account is deleted.'; }], ['Keep it', null, true]], $('#sure'), e.target));
}
