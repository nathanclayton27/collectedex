// The display case: up to seven of someone's own cards, one after the other on a stage (casestage.js), with a name and a link that holds all of it (caselink.js).
// #case=… is somebody's link and shows only the stage. #friend shows one's own case the same way, #choose has the cards to choose from open.
import { lazy } from './get.js';
import { have, lost, SESSION, store } from './pages.js';
import { $, $$, clamp, copyText, esc, ownSwipe, picture, unsplit } from './app/base.js';
import { fewCards } from './app/data.js';
import { fromLink, keep, kept, linkOf, MOST, moved, tame } from './caselink.js';
import { spoken, stage } from './casestage.js';

const cloud = JSON.parse($('#cloud')?.textContent || 'null'), root = document.documentElement, site = document.title.split(' · ').pop(), tray = $('#tray'), named = $('#name'), empty = $('#empty'), known = new Map();
let mode = 'own', c = { name: '', cards: [] }, list = [], turn = 0, at = 0, y = 0, pick = null;
function whole() { const h = $('.title'); if (!h.hidden) unsplit(h); } // the name of somebody's case, no word in two parts
const show = stage($('#podium'), i => { at = i; mark(); try { history.replaceState({ ...history.state, at: i }, ''); } catch {} }); // a reload stays with the same card

// ── what's in it ──
const find = async ids => { const need = ids.filter(id => !known.has(id)), asked = new Set(need); for (const x of await fewCards(need)) { known.set(x.id, x); if (asked.has(String(x.pid))) known.set(String(x.pid), x); } return ids.map(id => known.get(id)).filter(Boolean); };
async function start({ first } = {}) {
  const me = ++turn, hash = location.hash, was = mode; mode = /^#case=/.test(hash) ? 'guest' : hash === '#friend' ? 'friend' : 'own'; const link = mode === 'guest' ? fromLink(hash) : null; c = mode === 'guest' ? link ?? { name: '', cards: [] } : kept();
  if (mode === 'friend' && !c.cards.length) { history.replaceState(null, '', location.pathname + location.search); mode = 'own'; }
  if (was === 'own' && mode !== 'own') y = scrollY; root.classList.toggle('guest', mode !== 'own'); $('#leave').hidden = mode !== 'friend'; if (was !== 'own' && mode === 'own') scrollTo({ top: y, behavior: 'instant' });
  document.title = `${mode === 'own' ? 'Display case' : c.name || 'A display case'} · ${site}`; const h = $('.title'); h.textContent = c.name || 'A display case'; h.classList.toggle('sr', !c.name); h.hidden = mode === 'own'; whole(); if (document.activeElement !== named) named.value = c.name;
  try { const l = await find(c.cards); if (me !== turn) return; list = l; } catch (e) { console.error(e); if (me === turn) { show.set([]); $('#choose').hidden = $('#send').hidden = true; say('The cards didn’t load', lost('Please reload the page.')); } return; }
  show.set(list, first === null ? Math.floor(list.length / 2) : first); draw(link);
  if (hash === '#choose') choose(); else pick?.shut();
}
function say(title, text, ...buttons) { empty.hidden = !title; $('h2', empty).textContent = title ?? ''; $('p', empty).textContent = text ?? ''; $('p', empty).hidden = !text; $('div', empty).replaceChildren(...buttons); }
const way = (text, href, plain) => Object.assign(document.createElement('a'), { className: plain ? 'big plain' : 'big', href, textContent: text });
function draw(link) {
  if (mode !== 'own') { if (!list.length) say('This link is broken', 'Part of it is missing. Ask for it again.'); else say(); $('.told').textContent = link?.cut ? 'The end of this link is missing, so some cards aren’t here.' : ''; $('#podium').classList.toggle('cut', !!link?.cut); return; }
  $('#podium').classList.remove('cut'); const any = have.list().length, n = list.length; root.classList.toggle('filled', n > 0); $('#choose').hidden = !n && !any; $('#send').hidden = !n; $('#many').innerHTML = `In the case: <b>${n} of ${MOST}</b>`; $('#acts').hidden = !n;
  if (n) say(); else if (any) say('An empty stage', '', Object.assign(document.createElement('button'), { type: 'button', className: 'big', textContent: 'Choose cards', onclick: () => ask('#choose') })); else say('An empty stage', 'The case shows cards you have. Mark a few as yours first.', way('Add cards by number', 'collection#numbers'), way('Find your first binder', './', true));
  tray.innerHTML = Array.from({ length: MOST }, (_, i) => { const x = list[i]; return x ? `<button type="button" class="slot" data-slot="${i}" aria-label="${esc(`${i + 1}: ${spoken(x)}`)}">${x.img ? `<img crossorigin="anonymous" src="${esc(x.img.split('#')[0])}"${x.img.includes('#') ? ` data-v="${esc(x.img)}"` : ''} alt="" draggable="false">` : `<b>${esc(x.name)}</b>`}</button>` : `<button type="button" class="slot free" data-free aria-label="Choose card ${i + 1}"></button>`; }).join('');
  for (const i of $$('img[data-v]', tray)) picture(i.dataset.v).then(p => { if (p && i.isConnected) i.src = p.src; });
  $('#url').value = address(); mark();
}
const address = () => `${cloud?.home ?? new URL('./', document.baseURI).href}case#${linkOf({ name: c.name, cards: list.map(x => x.id) })}`;
function mark() {
  if (mode !== 'own') return; $$('.slot', tray).forEach((b, i) => { if (list[i] && i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); const x = list[at]; if (!x) return;
  for (const [what, text, off] of [['left', `Move ${x.name} to the left`, !at], ['right', `Move ${x.name} to the right`, at === list.length - 1], ['out', `Take out ${x.name}`]]) { const b = $(`[data-do=${what}]`); b.setAttribute('aria-label', text); b.title = text; b.setAttribute('aria-disabled', String(!!off)); }
}
// Every change goes through here: it's kept, and the page follows.
function change(cards, first) {
  c = { ...c, cards: cards.map(x => x.id) }; for (const x of cards) known.set(x.id, x); list = cards; $('#said').textContent = keep(c) === false ? 'This browser isn’t saving your case. It’ll be gone when you close this page.' : ''; show.set(list, first); at = show.at(); draw();
}

// ── putting it together ──
$('#acts').addEventListener('click', e => {
  const b = e.target.closest('[data-do]'), i = show.at(); if (!b || b.getAttribute('aria-disabled') === 'true') return; const what = b.dataset.do;
  if (what === 'out') { change(list.filter((_, n) => n !== i)); if (!list.length) $('button', empty)?.focus({ preventScroll: true }); } else change(moved(list, i, i + (what === 'left' ? -1 : 1)));
});
let drag = null, dragged = false;
tray.addEventListener('click', e => { if (dragged) { dragged = false; return; } const b = e.target.closest('.slot'); if (!b) return; if (b.dataset.slot) show.go(+b.dataset.slot); else ask('#choose'); });
// A small card pulled sideways goes to another place.
ownSwipe(tray); tray.addEventListener('pointerdown', e => { const b = e.target.closest('[data-slot]'); dragged = false; if (!b || e.button || drag || list.length < 2) return; const s = $$('.slot', tray), step = s[1].getBoundingClientRect().left - s[0].getBoundingClientRect().left; drag = { b, id: e.pointerId, x: e.clientX, from: +b.dataset.slot, to: +b.dataset.slot, step, on: false }; });
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const d = e.clientX - drag.x; if (!drag.on) { if (Math.abs(d) < 7) return; drag.on = true; tray.classList.add('sorting'); drag.b.classList.add('up'); }
  const { b, from, step } = drag, far = clamp(d, -from * step - 12, (list.length - 1 - from) * step + 12); drag.to = clamp(from + Math.round(far / step), 0, list.length - 1); b.style.translate = `${far}px -8px`;
  $$('[data-slot]', tray).forEach((s, i) => { if (s !== b) s.style.translate = i > from && i <= drag.to ? `${-step}px 0` : i < from && i >= drag.to ? `${step}px 0` : ''; });
}, { passive: true });
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const { from, to, on } = drag; drag = null; tray.classList.remove('sorting'); if (!on) return; dragged = true; setTimeout(() => { dragged = false; }, 60); if (e.type === 'pointerup' && to !== from) { change(moved(list, from, to), to); $(`[data-slot="${to}"]`, tray)?.focus({ preventScroll: true }); } else draw(); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); tray.addEventListener('dragstart', e => e.preventDefault());
named.addEventListener('input', () => { c.name = tame(named.value); keep(c); $('#url').value = address(); }); named.addEventListener('change', () => { named.value = c.name; }); named.addEventListener('keydown', e => { if (e.key === 'Enter') named.blur(); });
async function choose() {
  try { pick ??= await lazy(() => import('./casepick.js'), true).then(m => m.picker({ cards: () => list, change, leave })); if (location.hash === '#choose') pick.open(); } catch (e) { console.error(e); pick = null; leave(); $('#said').textContent = lost('Your cards didn’t load. Please try again.'); }
}

// ── on and back ── Each has an address, so the browser's Back closes it and a reload stays there.
function ask(hash) { history.pushState({ at, own: true }, '', hash); start(); }
function leave() { if (history.state?.own) history.back(); else { history.replaceState({ at }, '', location.pathname + location.search); start(); } }
$('#friend').addEventListener('click', () => { ask('#friend'); $('#leave').focus({ preventScroll: true }); }); $('#leave').addEventListener('click', leave);
addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'friend') leave(); });
addEventListener('hashchange', () => { const was = mode; start().then(() => { if (was === 'friend' && mode === 'own') $('#friend').focus({ preventScroll: true }); }); });
addEventListener('storage', e => { if (e.key === 'binder-case' && mode !== 'guest') start(); }); addEventListener('pageshow', e => { if (e.persisted) start(); });

// ── the link ──
$('#url').addEventListener('focus', e => e.target.select());
$('#copy').addEventListener('click', async e => { const b = e.currentTarget, ok = await copyText(address()); b.textContent = ok ? 'Copied' : 'Press Ctrl+C'; if (!ok) $('#url').focus(); setTimeout(() => { b.textContent = 'Copy the link'; }, 2500); });
addEventListener('resize', whole); document.fonts?.ready.then(whole);
if (navigator.share) { const b = $('#share'); b.hidden = false; b.addEventListener('click', () => navigator.share({ title: c.name || 'My display case', url: address() }).catch(() => {})); }

globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
const before = history.state?.at; await start({ first: Number.isInteger(before) ? before : null });
if (cloud && mode !== 'guest' && store.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: () => { if (mode !== 'guest') start(); } })).catch(console.warn);
