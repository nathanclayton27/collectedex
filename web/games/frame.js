// What stands around a game: the bar with X, its name and two buttons, today's puzzle or one of an earlier day, the result with Share and a small record. The game itself is a module of its own (list.js says which), loaded with its puzzle.
// Its promises to a game are written down in docs/GAMES.md.
import { $, calm, copyText, esc, picture as load, play } from '../app/base.js';
import { asCards, fewCards } from '../app/data.js';
import { lazy, style } from '../get.js';
import { getJson, have, lost, SESSION, store } from '../pages.js';
import { GAMES } from './list.js';
import { dateOf, dayOf, KEY, OLD, placeOf, read, record, today, withRead, withResult, withSent, withState, withTime } from './record.js';
import { clock, howTo, scoreOf, spoken } from './score.js';

const main = $('#game'), game = GAMES.find(g => g.slug === main.dataset.game), WEEK = 7, head = $('body > header'), bNow = $('#now'), bDays = $('#days'), bHow = $('#howto'), toast = $('.g-toast'), told = $('#told'), title = document.title;
addEventListener('scroll', () => document.body.classList.toggle('under', scrollY > 3), { passive: true });
const saved = () => read(store.get(KEY)), change = f => store.set(KEY, JSON.stringify(f(saved()))), mine = () => saved()[game.slug];
const nf = n => n.toLocaleString('en-US'), BEFORE = 35, MORE = game.before ?? 0, hashOf = n => n > OLD ? `#before-${n - OLD}` : `#${n + 1}`, numberIn = hash => { const [, old, d] = hash.match(/^#(no-|before-)?(\d{1,5})$/) ?? []; if (old === 'before-') return +d >= 1 && +d <= MORE ? OLD + +d : null; const n = +(d ?? NaN) + (old ? BEFORE : 0); return n >= 1 && n - 1 <= today() ? n - 1 : null; }; // #no-1: from the first evening, when December 29 was number 1. A day that isn't there yet, by this clock: today's
let kit = null, count = 0, day = -1, run = null, turn = 0, end = null, shown = 'null'; // shown: the round as the game has it
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}

// ── the timer ── From when the cards can be seen until the round is over. It stands still while the page is hidden, and while "How It Works" or the calendar is open. Whoever comes back later goes on from where it stood.
const face = $('#clock'); let secs = 0, ticking = false, beat = 0, since = 0;
const resting = () => document.hidden || dlg.open && /^(how|days)$/.test(dlg.dataset.what), ready = () => performance.now() - since > 5000 || !main.querySelector('.g-pic:not(.there,.words)') && !main.querySelector('.l-board canvas:not(.l-lit)'); // slow lines: five seconds at most
const shows = () => { const t = clock(secs); if (face.textContent !== t) { face.textContent = t; face.setAttribute('aria-label', spoken(secs)); } face.hidden = false; };
// Between the moves it's written down here alone: the account hears of it with the next move.
const holdTime = () => { if (!ticking || !secs || store.held(KEY)) return; try { localStorage.setItem(KEY, JSON.stringify(withTime(saved(), game.slug, day, secs))); } catch { /* no room: the clock goes on all the same */ } };
function timer(n) { const g = mine(), over = n in (g?.r ?? {}); ticking = !over; secs = g?.s?.[n] ?? (over ? null : 0); since = beat = performance.now(); face.hidden = secs === null; face.closest('.name').classList.toggle('bare', secs === null); if (secs !== null) shows(); }
setInterval(() => { const t = performance.now(), by = Math.min(1500, t - beat); beat = t; if (!ticking || resting() || !ready()) return; const was = Math.floor(secs / 15); secs += by / 1000; shows(); if (Math.floor(secs / 15) !== was) holdTime(); }, 200);
for (const [on, type] of [[document, 'visibilitychange'], [globalThis, 'pagehide']]) on.addEventListener(type, () => { if (type === 'pagehide' || document.hidden) holdTime(); });

// ── what the database hears of it ── Somebody who's signed in tells it as themselves, once their account is there.
const cloud = JSON.parse($('#cloud')?.textContent || 'null'); let call = null; const send = () => { if (cloud?.results && (call || !store.get(SESSION))) lazy(() => import('./results.js')).then(m => m.tell({ cloud, read: saved, change, call })).catch(console.warn); };

// ── a day ──
const loadAll = () => kit ??= Promise.all([lazy(() => import(`./${game.file}.js`)), style(new URL(`./${game.file}.css`, import.meta.url)).catch(() => {}), getJson('data/games/days.json')]).then(([m, , days]) => { count = days[game.slug]; return m; }).catch(e => { kit = null; throw e; });
const week = (n, now = n > OLD ? game.ends + placeOf(n) : n % count) => getJson(`data/games/${game.slug}/${Math.floor(now / WEEK)}.json`).then(f => ({ puzzle: f.days[now % WEEK], cards: f.cards }));
async function open(to) {
  holdTime(); ticking = false; const id = ++turn, late = setTimeout(() => main.classList.add('waits'), 250); day = to; clearEnd(); run?.stop?.(); run = null; main.className = ''; main.replaceChildren(); bNow.hidden = to === today(); head.classList.toggle('early', to !== today());
  try {
    const m = await loadAll(), { puzzle, cards } = await week(to); if (id !== turn) return; const by = new Map(asCards(Object.values(cards)).map(c => [c.id, c])), stage = document.createElement('div'); stage.className = `stage g-${game.file}`; main.replaceChildren(stage);
    timer(to); run = m.start(stage, envOf(m, to, puzzle, by)) ?? {}; main.dataset.day = to; if (!mine()?.h) panel('how');
  } catch (e) { if (id !== turn) return; console.error(e); main.innerHTML = `<p class="failed">${esc(lost('The game didn’t load. Please try again.'))}</p>`; } finally { clearTimeout(late); if (id === turn) main.classList.remove('waits'); }
}
function envOf(m, n, puzzle, by) {
  const now = turn, on = () => turn === now, foils = []; let fresh = false, kept = saved()[game.slug]?.k[n] ?? null; shown = JSON.stringify(kept);
  const env = {
    day: n, today: n === today(), puzzle, mine: new Set(have.list()), calm: calm.matches, kept,
    card: id => by.get(id) ?? null, cards: async ids => { const need = ids.filter(id => !by.has(id)); for (const c of await fewCards(need)) by.set(c.id, c); return ids.map(id => by.get(id) ?? null); },
    picture, image: (c, size) => { const src = c && (size === 'large' ? c.big : c.img); return src ? load(src) : Promise.resolve(null); }, foil: (el, c) => { const f = lazyFoil(el, c); foils.push(f); return f; }, backdrop, file: name => getJson(`data/games/${game.slug}/${name}.json`),
    keep(state, result) { if (!on()) return; shown = JSON.stringify(state ?? null); change(all => withState(ticking ? withTime(all, game.slug, n, secs) : all, game.slug, n, state)); if (result) enter(result); }, // result: with the last move, so it counts whatever happens to the page before done()
    async done(result) { if (!on()) return; enter(result); const first = fresh; fresh = false; await show(m, n, result, first); },
    say, tell, over: what => panel(what), // a window of the game's own over it: over(what) of what start() gives back says what's in it
  };
  const enter = result => { if (n in (mine()?.r ?? {})) return; fresh = true; if (ticking) secs = Math.round(secs); change(all => withResult(ticking ? withTime(all, game.slug, n, secs) : all, game.slug, n, result, today())); ticking = false; shows(); send(); };
  run = null; const stop = () => foils.forEach(f => f.stop()); (envOf.last?.()); envOf.last = stop; return env;
}

// ── cards ── An element with a card's picture in it, which can stand on the page at once.
function picture(c, size = 'small') {
  const el = document.createElement('span'); el.className = 'g-pic'; if (!c) return el; const src = size === 'large' ? c.big ?? c.img : c.img, words = () => { el.classList.add('words'); el.innerHTML = `<b>${esc(c.name)}</b><small>${esc(c.set)} ${esc(c.no)}</small>`; };
  if (!src) { words(); return el; }
  load(src).then(i => { if (!i) return words(); const img = new Image(); img.alt = ''; img.draggable = false; img.crossOrigin = 'anonymous'; img.src = i.src; el.append(img); img.decode?.().catch(() => {}).then(() => el.classList.add('there')); }); return el;
}
let foilKit = null; // foil.js, and with it WebGL, only for a game that shows foils
function lazyFoil(el, c) { let f = null, over = false, at = null; (foilKit ??= lazy(() => import('./foil.js'))).then(m => { if (over) return; f = m.foil(el, c); if (at) f.light(...at); }).catch(e => { foilKit = null; console.warn(e); }); return { stop() { over = true; f?.stop(); }, light(x, y) { at = [x, y]; f?.light(x, y); } }; }
// The art of a card behind everything, so small that it's soft by itself.
const behind = $('#behind'); let art = 0;
async function backdrop(c) {
  const n = ++art, i = c?.img && await load(c.img); if (!i || n !== art) return; const cv = document.createElement('canvas'), W = i.naturalWidth || i.width, H = i.naturalHeight || i.height; cv.width = 24; cv.height = 16; try { cv.getContext('2d').drawImage(i, W * .08, H * .12, W * .84, H * .4, 0, 0, 24, 16); } catch { return; }
  const was = [...behind.children]; behind.append(cv); play(cv, [{ opacity: 0 }, { opacity: .78 }], { duration: 700 }).finished.then(() => was.forEach(x => x.remove()), () => {});
}

// ── words ──
let quiet = 0; const tell = text => { told.textContent = ''; setTimeout(() => { told.textContent = text; }, 60); };
function say(text) { clearTimeout(quiet); toast.textContent = text; toast.hidden = false; play(toast, [{ opacity: 0, transform: 'translate(-50%,12px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 220 }); quiet = setTimeout(() => { toast.hidden = true; }, 2200 + text.length * 45); }

// ── the result ── In the game itself, if it has a place for it, or on a sheet from below.
function clearEnd() { end?.remove(); end = null; }
const nextOne = () => { const all = saved(), now = today(); return GAMES.find(g => g !== game && !(now in (all[g.slug]?.r ?? {})) && there.includes(g.slug)); }; let there = [];
// The newest round before this one that hasn't been played, else the newest of all: there are five weeks of them from the start, and more in a game with some from before.
const earlier = n => { const r = mine()?.r ?? {}; for (const from of [Math.min(placeOf(n), today()), today()]) for (let p = from - 1; p >= -MORE; p--) { const d = dayOf(p); if (!(d in r) && d !== n) return d; } return null; };
async function show(m, n, r, first) {
  clearEnd(); const g = mine(), { played, best, row } = record(g, today(), (v, d) => scoreOf(game.slug, v, g?.s?.[d])), took = g?.s?.[n], score = scoreOf(game.slug, g?.r[n], took), id = turn, sheet = !r.into; if (!there.length) there = Object.keys(await getJson('data/games/days.json').catch(() => ({}))); if (id !== turn) return; const game2 = nextOne(), old = earlier(n), next = n === today() || old === null ? game2 : null, before = old === null ? '' : `<button type="button" class="soft" data-do="earlier" data-to="${old}">An Earlier One</button>`;
  const el = end = document.createElement('section'); el.className = sheet ? 'g-end g-sheet' : 'g-end'; el.setAttribute('aria-label', 'Result');
  el.innerHTML = `${sheet ? `<button type="button" class="x" data-do="shut" aria-label="Close"></button><h2 tabindex="-1">${esc(r.title)}</h2>${r.text ? `<p>${esc(r.text)}</p>` : ''}` : ''}
    <dl class="g-score"><div><dt>Score</dt><dd>${nf(score)}</dd></div>${took === undefined ? '' : `<div><dt>Time</dt><dd>${clock(took)}</dd></div>`}</dl>
    <div class="acts"><button type="button" class="big" data-do="share">Share</button>${next ? `<a class="soft" href="games/${next.slug}">Next: ${esc(next.name)}</a>` : ''}${next ? '' : before}</div>
    <div class="tally"><dl><div><dt>Played</dt><dd>${nf(played)}</dd></div><div><dt>Best</dt><dd>${nf(best ?? score)}</dd></div><div><dt>Streak</dt><dd>${nf(row)}</dd></div></dl>${next ? before : ''}</div>`;
  el.words = wordsOf(n, r, score, took); el.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'share') share(b, el.words); else if (b.dataset.do === 'earlier') go(+b.dataset.to); else { el.classList.toggle('down'); b.setAttribute('aria-label', el.classList.contains('down') ? 'Show the result' : 'Close'); } });
  (r.into ?? document.body).append(el); if (sheet) { play(el, [{ transform: 'translate(-50%,110%)' }, { transform: 'translate(-50%,0)' }], { duration: first ? 460 : 0, delay: first ? 500 : 0 }); if (first) $('h2', el).focus({ preventScroll: true }); }
}
// What goes into a chat: the game with the number of its puzzle, the signs, how it went, and the way to the same puzzle.
const wordsOf = (n, r, score, took) => [`${game.sign} ${game.name}${n > OLD ? `, ${dateOf(n).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' })}` : ` #${n + 1}`}`, r.row, r.line, `Score ${nf(score)}${took === undefined ? '' : `, ${clock(took)}`}`, `${new URL(`games/${game.slug}`, document.baseURI).href}${hashOf(n)}`].filter(Boolean).join('\n');
async function share(b, text) {
  const ok = await copyText(text); b.textContent = ok ? 'Copied' : 'It didn’t work'; tell(b.textContent); setTimeout(() => { b.textContent = 'Share'; }, 2000);
}

// ── what opens over the game: how it works, earlier days, and what a game has to say itself ── Each with an entry in the browser's history, so Back closes it.
const dlg = document.createElement('dialog'); dlg.className = 'g-panel'; dlg.setAttribute('aria-labelledby', 'over-name'); document.body.append(dlg); let from = null, month = null;
async function panel(what, back) {
  const m = await loadAll(); if (dlg.open) return; const at = turn, own = /^(how|days)$/.test(what) ? null : run?.over?.(what); if (own === undefined) return; if (!back) history.pushState({ ...history.state, over: what }, ''); dlg.dataset.what = what; from = { how: bHow, days: bDays }[what] ?? null; from?.setAttribute('aria-expanded', true);
  if (what === 'how') dlg.innerHTML = `<button type="button" class="x" data-shut aria-label="Close"></button><h2 id="over-name">How It Works</h2><div class="rules">${m.how}${howTo(game.slug)}${game.beta ? '<p>This game is a beta, so it can still change.</p>' : ''}</div><button type="button" class="big" data-shut>Play</button>`;
  else if (what === 'days') { month = null; dlg.innerHTML = '<button type="button" class="x" data-shut aria-label="Close"></button><h2 id="over-name">Earlier Days</h2><div class="cal"></div>'; calendar(); }
  else { dlg.innerHTML = `<button type="button" class="x" data-shut aria-label="Close"></button><h2 id="over-name">${esc(own.name)}</h2>`; dlg.append(own.body); }
  if (at !== turn) return; dlg.showModal(); play(dlg, [{ opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 240 }); (what === 'how' ? $('.big', dlg) : $('[aria-current]', dlg) ?? $('.x', dlg)).focus({ preventScroll: true });
}
const shut = () => { if (history.state?.over) history.back(); else dlg.close(); };
dlg.addEventListener('close', () => { from?.setAttribute('aria-expanded', false); run?.shut?.(); if (dlg.dataset.what === 'how' && !mine()?.h) change(all => withRead(all, game.slug)); if (history.state?.over) history.back(); });
dlg.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === dlg || b?.matches('[data-shut]')) return shut(); if (b?.dataset.go) { month = +b.dataset.go; calendar(); $(`[data-go="${b.dataset.go}"]`, dlg)?.focus(); } else if (b?.dataset.day) go(+b.dataset.day); });
dlg.addEventListener('keydown', e => { const b = e.target.closest('[data-day]'), by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !by) return; e.preventDefault(); const p = placeOf(+b.dataset.day) + by, n = dayOf(p); if (p < -MORE || p > today()) return; const d = dateOf(n), k = d.getUTCFullYear() * 12 + d.getUTCMonth(); if (k !== month) { month = k; calendar(); } $(`[data-day="${n}"]`, dlg).focus(); });
// A month at a time. The only place with dates.
function calendar() {
  const now = today(), of = n => { const d = dateOf(n); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }, first = of(dayOf(-MORE)), last = of(now); month ??= of(day); const y = Math.floor(month / 12), mo = month % 12, start = Date.UTC(y, mo, 1) / 864e5, days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(), zero = dateOf(0) / 864e5, { r = {}, k = {} } = mine() ?? {}, name = new Date(Date.UTC(y, mo, 1)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }), lead = new Date(Date.UTC(y, mo, 1)).getUTCDay();
  const cell = i => { const p = start + i - zero, n = dayOf(p); if (p < -MORE || p > now) return `<span>${i + 1}</span>`; const how = n in r ? r[n][2] & 2 ? 'won' : 'lost' : n in k ? 'open' : '', words = dateOf(n).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }) + (n === now ? ', today' : '') + { won: ', solved', lost: ', not solved', open: ', started', '': '' }[how]; return `<button type="button" data-day="${n}" class="${how}${n === now ? ' now' : ''}"${n === day ? ' aria-current="true"' : ''} aria-label="${words}">${i + 1}</button>`; };
  const turnTo = (k, words, on) => `<button type="button" class="soft ${k < month ? 'to' : 'on'}" data-go="${k}" aria-label="${words}"${on ? '' : ' disabled'}></button>`;
  $('.cal', dlg).innerHTML = `<div class="turn">${turnTo(month - 1, 'Month before', month > first)}<h3 aria-live="polite">${name}</h3>${turnTo(month + 1, 'Next month', month < last)}</div><div class="month" role="group" aria-label="${name}">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<i aria-hidden="true">${d}</i>`).join('')}${'<span></span>'.repeat(lead)}${Array.from({ length: days }, (_, i) => cell(i)).join('')}</div>`;
}
// To another day: the panel's entry in the history becomes that day's, so Back leads to the one before.
function go(n) { const now = today(), own = !!history.state?.over, state = { deep: (history.state?.deep ?? 0) + (own ? 0 : 1) }; if (n === day) { shut(); return; } history[own ? 'replaceState' : 'pushState']({ deep: own ? state.deep + 1 : state.deep }, '', location.pathname + location.search + (n === now ? '' : hashOf(n))); if (dlg.open) dlg.close(); open(n); }
bHow.addEventListener('click', () => panel('how')); bDays.addEventListener('click', () => panel('days')); bNow.addEventListener('click', () => go(today()));
const follow = () => { const s = history.state?.over; if (!s && dlg.open) dlg.close(); const n = numberIn(location.hash) ?? today(); if (n !== day) open(n); if (s && !dlg.open) panel(s, true); };
addEventListener('popstate', follow); addEventListener('hashchange', follow);
// X: back to the list someone came from, over all the days they opened in between. Or there by its address.
$('body > header .x').addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; const list = new URL('games', document.baseURI).href; if (document.referrer.replace(/\.html$/, '') !== list || history.length < 2) return; e.preventDefault(); history.go(-1 - (history.state?.deep ?? 0)); });
// A tab from yesterday: today's puzzle, unless someone is in the middle of it.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && main.dataset.asof !== String(today())) { const was = +main.dataset.asof; main.dataset.asof = today(); if (day === was && !(day in (mine()?.k ?? {}) && !(day in (mine()?.r ?? {}))) && !location.hash) open(today()); else bNow.hidden = day === today(); } }); main.dataset.asof = today();

{ const n = numberIn(location.hash); if (location.hash && (n === null || n === today())) history.replaceState(history.state, '', location.pathname + location.search); open(n ?? today()).then(() => { const s = history.state?.over; if (s) panel(s, true); }); }
// Signed in: what was played on another device. If this round went further there, it's shown as it stands now.
if (cloud && store.get(SESSION)) lazy(() => import('../account.js')).then(m => m.account({ cloud, redraw(changed) { if (changed.includes('games') && run && JSON.stringify(mine()?.k[day] ?? null) !== shown) open(day); } })).then(s => { call = s.call; send(); }).catch(console.warn); else addEventListener('load', () => setTimeout(send, 5000));
const FRESH = '../fresh.js'; if (document.querySelector('meta[name=version]')) addEventListener('load', () => setTimeout(() => import(FRESH).catch(() => {}), 4000)); // a tab that stays open over an update of the site
