// Every Pokémon that has a face (face.html). A mouse on a tile, or the focus, and some of its cards go by, with the eyes where they are. Without that each tile is one card, and it's there without scripts.
import { address, large, marked } from './pictures.js';
import { $, $$, calm, find, play } from './app/base.js';
import { getJson } from './pages.js';
import { HIGH, pinned } from './faceplan.js';

globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
const EYES = { x: .5, y: .44, apart: .3 }, TALL = 1.12, MOST = 9; // as in build/face.js
let now = null, n = 0; const files = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
async function run(a) {
  if (calm.matches || now === a) return; now = a; const my = ++n, on = () => n === my, tile = $('.f-tile', a), slug = a.getAttribute('href').split('/').pop(); await wait(160); if (!on()) return;
  if (!files.has(slug)) files.set(slug, getJson(`data/face/${slug}.json`).catch(() => { files.delete(slug); return null; })); const f = await files.get(slug); if (!f || !on()) return;
  const all = f.cards, l = Array.from({ length: Math.min(MOST, all.length) }, (_, i) => all[Math.round(i * (all.length - 1) / (MOST - 1))]).filter(Boolean), wide = tile.clientWidth, ask = c => { const w = pinned(c.e, 0, 0, EYES.apart).w * wide * Math.min(devicePixelRatio || 1, 2); return find(marked((w > 420 ? large : address)(c.img), c.st)).then(async i => { await i?.decode?.().catch(() => {}); return i; }); };
  let next = ask(l[0]); for (let i = 0; on(); i = (i + 1) % l.length) { const image = await next, c = l[i]; next = ask(l[(i + 1) % l.length]); if (!on()) return; if (!image) continue; put(tile, image, c); await wait(460); }
}
function put(tile, image, c) {
  const p = pinned(c.e, EYES.x, EYES.y * TALL, EYES.apart), el = document.createElement('canvas'), w = image.naturalWidth || image.width; el.width = w; el.height = Math.round(w * HIGH); el.getContext('2d').drawImage(image, 0, 0, el.width, el.height); el.className = 'f-by';
  Object.assign(el.style, { width: `${p.w * 100}%`, left: `${p.x * 100}%`, top: `${p.y / TALL * 100}%`, rotate: `${p.turn}rad` }); tile.append(el); play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 110 }).finished.then(() => { const by = $$('.f-by', tile); for (const x of by.slice(0, -3)) x.remove(); }, () => {});
}
function end(a) { if (now !== a) return; now = null; n++; for (const x of $$('.f-by', a)) play(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).finished.then(() => x.remove(), () => {}); }
for (const a of $$('.f-all a')) { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') run(a); }); a.addEventListener('pointerleave', () => { if (document.activeElement !== a || !a.matches(':focus-visible')) end(a); }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) run(a); }); a.addEventListener('blur', () => end(a)); }
addEventListener('pageshow', e => { if (e.persisted) { const a = now; if (a) end(a); } });
