// "Show me around": five stops on a real binder page, with a light on what's being explained. It starts from a link, never by itself, and can be left at any stop.
import { $, $$, app, calm, esc, limit, phone, S, store } from './base.js';

const touch = () => matchMedia('(hover:none)').matches;
const seen = q => $$(q, app).find(e => e.offsetWidth); // a phone has some of them twice, one of them hidden
// Each stop: where it is, its title, and what to know. One whose place isn't on the page is left out.
const STOPS = [
  [() => $$('.book .spread .page', app).findLast(p => !p.classList.contains('title')), 'This is a page of a binder', () => `Every pocket holds one card. ${touch() ? 'Tap' : 'Click'} one to see it up close, with its price and what’s special about it.`],
  [() => seen('[data-marking]'), 'Mark what you have', () => `Turn this on, then ${touch() ? 'tap' : 'click'} the cards you own.${phone.matches ? ' For a single card, just hold it for a moment.' : ''} From then on the ones you’re missing get a dashed line.`],
  [() => seen('[data-options]') ?? seen('[data-sizes]'), 'Make it your binder', () => `Set how many pockets a page has, so the pages here match the ones in your binder at home.${phone.matches ? ' Printing, the list and everything else for this binder are in here too.' : ''}`],
  [() => $('.thread', app), 'Turn the pages', () => `${touch() ? 'Swipe to turn a page' : 'Use the arrows, or the arrow keys'}. To jump further, drag this bar.`],
  [() => $('.back', app), 'Everything else is out here', () => matchMedia('(max-width:559px)').matches ? 'Go back and there are five places at the bottom: Binders, Search, Add for the numbers when you’ve opened packs, Games, and Profile with your cards.' : 'Search for any Pokémon, set, trainer or artist. With “Add” you type in the numbers when you’ve opened packs, and in “Profile” you’ll find your cards.'],
];
let box = null, at = 0, stops = [];

function place() {
  if (!box) return; const el = stops[at][0](); if (!el?.isConnected) return stop();
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, gap = 14, room = 8, light = $('.light', box), say = $('.say', box);
  const x = Math.max(6, r.left - room), y = Math.max(6, r.top - room), w = Math.min(W - 6, r.right + room) - x, h = Math.min(H - 6, r.bottom + room) - y;
  Object.assign(light.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const sw = say.offsetWidth, sh = say.offsetHeight, fit = (v, size, all) => Math.min(Math.max(12, v), all - size - 12), mx = fit(x + w / 2 - sw / 2, sw, W), my = fit(y + h / 2 - sh / 2, sh, H);
  // Below it, above it, beside it, or on top of it when it fills the screen.
  const spot = y + h + gap + sh < H - 8 ? [mx, y + h + gap] : y - gap - sh > 8 ? [mx, y - gap - sh] : x - gap - sw > 8 ? [x - gap - sw, my] : x + w + gap + sw < W - 8 ? [x + w + gap, my] : [mx, fit(y + h - sh - 18, sh, H)];
  say.style.translate = `${Math.round(spot[0])}px ${Math.round(spot[1])}px`;
}
function show(n) {
  at = n; const [, title, text] = stops[n], last = n === stops.length - 1, say = $('.say', box);
  say.innerHTML = `<h2 id="tour-t">${esc(title)}</h2><p id="tour-d">${esc(text())}</p><div><span>${n + 1} of ${stops.length}</span>${last ? '' : '<button type="button" data-stop>Stop</button>'}<button type="button" class="next" ${last ? 'data-stop' : 'data-next'}>${last ? 'Done' : 'Next'}</button></div>`;
  $('.next', say).focus({ preventScroll: true }); place();
  if (!calm.matches) say.animate([{ opacity: 0, scale: '.96' }, { opacity: 1, scale: '1' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
}
export function stop() { if (!box) return; const b = box; box = null; removeEventListener('resize', place); removeEventListener('popstate', stop); b.close(); b.remove(); $('.bar h1', app)?.focus({ preventScroll: true }); }

// open: how to get to a binder. Someone who's in one already is shown around right there.
export async function start(open, toCards) {
  if (box) return; store.set('toured', true); for (const x of $$('.tourist', app)) x.hidden = true;
  const there = () => S.view === 'binder' && S.mode !== 'list' && $('.book .spread .page', app) && !S.busy; // on a phone it opens on its first page, which has no pockets to show
  if (!there()) { store.set('mode', 'pages'); S.mode = 'pages'; await open('set=151'); for (let i = 0; i < 60 && !there(); i++) await limit(100); await limit(calm.matches ? 0 : 500); }
  if (there()) await toCards();
  stops = STOPS.filter(s => { const r = s[0]()?.getBoundingClientRect(); return r?.width && r.bottom > 0 && r.top < innerHeight; }); if (!there() || !stops.length || box) return;
  box = document.createElement('dialog'); box.id = 'tour'; box.setAttribute('aria-labelledby', 'tour-t'); box.setAttribute('aria-describedby', 'tour-d'); box.innerHTML = '<i class="light"></i><section class="say"></section>'; document.body.append(box);
  box.addEventListener('close', stop); addEventListener('resize', place); addEventListener('popstate', stop);
  box.addEventListener('click', e => { if (e.target.closest('[data-next]')) show(at + 1); else if (e.target.closest('[data-stop]')) stop(); });
  box.addEventListener('keydown', e => { const to = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; e.stopPropagation(); if (to && stops[at + to]) { e.preventDefault(); show(at + to); } });
  box.showModal(); show(0);
}
