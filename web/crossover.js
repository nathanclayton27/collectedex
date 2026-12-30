// What lies over an opened card with an address of its own: Crossroads (cross.js) and a page of cards that go together (match.js). This opens and closes them and keeps the browser's history; what they show is theirs.
// From an opened card (app/engine.js) they cover it, and Back or the X uncovers it as it was. A shared link and a reload have a page for them (cross.html, match.html); there the X leads to the card in its binder.
// n in the history's entry: how many steps back the opened card is. 0: there's none, somebody came by the address.
import { lazy, style } from './get.js';
import { have } from './pages.js';
import { $, calm, icon } from './app/base.js';
import { byId, fewCards, index, needIndex } from './app/data.js';
import { placeOf } from './crossline.js';

const PARTS = { cross: { name: 'Crossroads', load: () => lazy(() => import('./cross.js'), true) }, match: { name: 'Goes together', load: () => lazy(() => import('./match.js'), true) } };
const root = () => new URL('.', document.baseURI), dress = {};
let now = null, skip = 0, below = null, coming = false;
export const over = () => now?.what ?? null;

function frame(what) {
  const box = document.createElement('dialog'); box.id = what; box.className = 'over'; box.setAttribute('aria-label', PARTS[what].name);
  box.innerHTML = `<div class="over-back" aria-hidden="true"><canvas width="72" height="48"></canvas><canvas width="72" height="48"></canvas></div><button type="button" class="over-x" aria-label="Close">${icon.close}</button>`;
  // Nothing in here is the binder's business: its page listens to every click and key.
  for (const t of ['click', 'change', 'submit']) box.addEventListener(t, e => e.stopPropagation());
  $('.over-x', box).addEventListener('click', leave); box.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  box.addEventListener('close', () => { if (now?.box === box) leave(); }); // the browser closed it by itself
  document.body.append(box); box.showModal(); return box;
}
// Before anything else sees a key, wherever the focus is.
addEventListener('keydown', e => {
  if (!now || e.altKey || e.ctrlKey || e.metaKey) return; e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); leave(); } else if (now.it?.key?.(e)) e.preventDefault();
}, true);

// state: what the page needs to be the same again. q: what stands in the address. push: a step of its own for Back.
const note = me => (q, state, push) => {
  const n = history.state?.over?.n ?? 0, to = new URL(`${me.what}?${new URLSearchParams(q)}`, root()).href;
  if (now === me) history[push ? 'pushState' : 'replaceState']({ ...history.state, over: { ...state, what: me.what, n: n + (push ? 1 : 0) } }, '', to);
};
const titled = (what, name) => `${PARTS[what].name}${name ? `: ${name}` : ''} · ${document.querySelector('meta[name=site]')?.content ?? 'CollecteDex'}`;

async function begin(what, { card, state = null, from = null, pushed = false, still = () => true }) {
  const { name, load } = PARTS[what]; dress[what] ??= Promise.all(['crossover', what].map(f => document.querySelector(`link[href$="web/${f}.css"]`) ? null : style(new URL(`web/${f}.css`, root())))).catch(e => { dress[what] = null; throw e; });
  const [part] = await Promise.all([load(), dress[what], needIndex()]); if (!still()) return null; have.list();
  const me = now = { what, box: frame(what), title: document.title }; if (pushed) history.pushState({ ...history.state, over: { what, n: 1 } }, '', new URL(`${what}?card=${card.id}`, root()).href);
  try { me.it = await part.start(me.box, { card, state, from, note: note(me), leave, named: t => { if (now === me) document.title = titled(what, t); }, wash: washer(me.box), here: below }); }
  catch (e) { if (now === me) { now = null; document.title = me.title; if (pushed) { skip++; history.back(); } } me.box.remove(); throw e; } // nothing half done stays over the card
  return me;
}
// ── over an opened card ── lent: { card(), rect(), quiet(on) }, what's open and where it is on the screen, and that it may rest while it's covered.
export const lend = l => { below = l; };
export async function openOver(what, { state = null, pushed = true } = {}) {
  const card = below.card(); if (now || coming || !card) return; coming = true;
  try { if (await begin(what, { card, state, from: below.rect(), pushed, still: () => below.card()?.id === card.id })) setTimeout(() => { if (now) below.quiet(true); }, calm.matches ? 0 : 700); } finally { coming = false; }
}
async function shut() {
  const me = now; if (!me) return; now = null; document.title = me.title; below?.quiet(false);
  try { if (!calm.matches) await Promise.race([me.it?.close?.(below?.rect() ?? null), new Promise(r => setTimeout(r, 900))]); } catch (e) { console.warn(e); }
  me.it?.end?.(); if (me.box.open) me.box.close(); me.box.remove();
}
function leave() {
  if (!now) return; const n = history.state?.over?.n ?? 0; if (!n) { location.href = now.it?.place?.() ?? root().href; return; }
  if (below) { skip++; shut(); } history.go(-n);
}
// The browser went somewhere. true: that was about this, and nobody else has to do anything.
export function popped() {
  if (skip) { skip--; return true; } const o = history.state?.over;
  if (now) { if (!o) { shut(); return !!history.state?.card; } if (o.what === now.what && now.it?.show) now.it.show(o); else location.reload(); return true; }
  if (!o) return false; if (below?.card()) openOver(o.what, { state: o, pushed: false }).catch(() => location.reload()); else location.reload(); return true;
}

// ── a page of its own ──
export async function startHere(what) {
  addEventListener('popstate', () => { const o = history.state?.over; if (o?.what === what && now?.it?.show) now.it.show(o); else location.reload(); }); // before a reload it lay over a binder: that's another page
  have.list(); await needIndex(); const q = new URLSearchParams(location.search), id = q.get('card'), state = history.state?.over ?? null; let card = /^\d+(-\w+)?$/.test(id ?? '') ? await oneOf(id) : null;
  if (!card) { const all = index.popular.flatMap(b => b.fan ?? []).filter(c => c.img && c.sp?.length); card = all[Math.floor(Math.random() * all.length)]; }
  await begin(what, { card, state: state ?? Object.fromEntries(q), pushed: false }); addEventListener('pageshow', e => { if (e.persisted) have.list(); });
}
// A card by its id, or by its number alone: then a version someone has, else the first.
export const oneOf = async id => { if (byId.has(id)) return byId.get(id); const l = await fewCards([id]); return l.find(c => c.id === id) ?? best(l); };
export const best = l => l.length ? l.reduce((a, b) => have.has(b) !== have.has(a) ? have.has(b) ? b : a : !!b.img !== !!a.img ? b.img ? b : a : b.vo < a.vo ? b : a) : null;
export { placeOf };

// White words stand on it: what's bright gets darker, what's dark stays as it is, and all of it a little more colorful, since mixing makes gray.
function tone(g, w, h) {
  let d; try { d = g.getImageData(0, 0, w, h); } catch { return; } const p = d.data, lin = v => (v / 255) ** 2.2;
  for (let i = 0; i < p.length; i += 4) { const y = lin(p[i]) * .21 + lin(p[i + 1]) * .72 + lin(p[i + 2]) * .07; const k = y > .11 ? ((.11 + .1 * (1 - Math.exp((.11 - y) / .1))) / y) ** (1 / 2.2) : 1, m = (p[i] + p[i + 1] * 2 + p[i + 2]) / 4; for (let c = 0; c < 3; c++) p[i + c] = (m + (p[i + c] - m) * 1.35) * k; } g.putImageData(d, 0, 0);
}
// ── behind it all ── A few soft patches of color, painted small and stretched. Two sheets, so one can fade into the next.
function washer(box) {
  const sheets = [...box.querySelectorAll('.over-back canvas')]; let front = 0, any = false;
  // draw(g, w, h) paints something sharp; it's made soft here by laying it over itself a few times (Safari has no blur for a canvas).
  return draw => {
    front ^= 1; const c = sheets[front], g = c.getContext('2d'), w = c.width, h = c.height, t = document.createElement('canvas'), s = t.getContext('2d'); t.width = w; t.height = h; s.imageSmoothingQuality = g.imageSmoothingQuality = 'high'; g.globalAlpha = 1; draw(g, w, h);
    for (const r of [6, 4, 2.5, 1.5]) { s.globalAlpha = 1; s.drawImage(c, 0, 0); for (let i = 0; i < 8; i++) { s.globalAlpha = 1 / (i + 2); const a = i * Math.PI / 4; s.drawImage(c, Math.cos(a) * r - r, Math.sin(a) * r - r, w + 2 * r, h + 2 * r); } g.drawImage(t, 0, 0); }
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; g.drawImage(t, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; tone(g, w, h);
    c.style.opacity = 1; sheets[front ^ 1].style.opacity = 0; if (!any) { any = true; c.style.transition = 'none'; c.offsetWidth; c.style.transition = ''; }
  };
}
