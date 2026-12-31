// The foil room (/foils): one foil at a time on a real card, in one's own light, and all of them by year in a row. The words, years and numbers come from data/foils.json (build/foilrooms.js, site/foilrooms.json).
// The address says which one: /foils#cosmos. What's on the page without this script is the same foils as text.
import { $, $$, calm, clamp, esc, mix, ownSwipe, play, rest } from './app/base.js';
import { foilOf } from './foil.js';
import { andYears, cardsText } from './foilrooms.js';
import { address, inked, large, marked } from './pictures.js';
import { getJson, lost } from './pages.js';
import { foils, lacks, news, paint, sharpen } from './foils-draw.js';

window.fits = true;
const room = $('#one'), show = $('.show', room), canvas = $('.held canvas', room), told = $('.told', room), name = $('.name', room), reel = $('.reel', room), START = 'cosmos';
// A card of the lists as the drawing needs it.
const ready = p => { const area = foilOf(p); return { ...p, pid: String(p.pid), area, rarity: p.type ?? '', img: marked(address(p.img), p.st), big: marked(large(p.img), inked(p.st, area)) }; };
let list = [], at = -1, near = 0, zoom = 0, light = { x: .4, y: .4, to: [.4, .4], free: 0 };

// As wide as its place: narrower letters first, then smaller ones.
function fit() { const s = name.firstElementChild, w = name.clientWidth; if (!s || !w) return; s.style.fontSize = ''; let x = 150, z = 1; const set = () => { s.style.fontStretch = x + '%'; }; set(); while (s.offsetWidth > w && x > 60) { x -= 4; set(); } while (s.offsetWidth > w && z > .3) { z -= .04; s.style.fontSize = z + 'em'; } }

// Brings foil i. dir: from which side its card turns in, 0 when the page starts with it.
function bring(i, dir, write = true) {
  if (i === at) return; at = i; const f = list[i], c = f.c;
  name.innerHTML = `<span>${esc(f.name)}</span>`; fit(); $('.text', told).textContent = f.tell; $('.n', told).textContent = cardsText(f.cards) + andYears(f.years);
  $('.of', told).textContent = `${f.also ? `Also called ${f.also.join(' or ')}. ` : ''}Here on ${c.called}, ${c.set}${/^(|Holo|Unlimited)$/.test(c.variant ?? '') ? '' : ` (${c.variant.replace('Reverse Holo', 'Reverse holo')})`}`;
  const all = $('.all', told); all.href = `./?foil=${f.key}`; all.textContent = f.cards === 1 ? 'See the card' : `See ${cardsText(f.cards)} with it`;
  canvas.setAttribute('aria-label', `${c.called}, ${c.set}, with its foil moving in the light`);
  const tiles = reel.children; for (const b of tiles) { const on = +b.dataset.i === i; b.setAttribute('aria-current', on); b.tabIndex = on ? 0 : -1; } const b = tiles[i]; reel.scrollTo({ left: b.offsetLeft - (reel.clientWidth - b.clientWidth) / 2, behavior: !dir || calm.matches ? 'auto' : 'smooth' });
  if (write) history.replaceState(history.state, '', `#${f.key}`); if (location.hash) document.title = document.title.replace(/^.*?(?= · )/, `${f.name}: a foil of Pokémon cards`);
  if (dir) { play($('.held', room), [{ transform: `perspective(1200px) translateX(${dir * 60}px) rotateY(${dir * 70}deg)`, opacity: 0 }, { transform: 'perspective(1200px)', opacity: 1 }], { duration: 520, fill: 'none' }); play(told, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: 60, fill: 'backwards' }); }
  sharpen(c); wake();
}
const step = d => bring((at + d + list.length) % list.length, d);

// ── the light ── It follows the pointer or the finger, and drifts by itself while nobody moves it.
function shine(e) { const r = show.getBoundingClientRect(); light.to = [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]; light.free = performance.now() + 2600; wake(); }
let running = false, seen = true, last = 0; const drifts = () => !calm.matches && !rest.on;
function wake() { if (!running && seen && list.length) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(t) {
  if (!seen) { running = false; return; } const dt = Math.min(50, t - last) / 1000; last = t; const free = t > light.free;
  if (free && drifts()) { const s = t / 1000; light.to = [.4 + Math.sin(s * .55) * .24, .4 + Math.cos(s * .41) * .26]; }
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * (free ? 2.2 : 11)); light.x = mix(light.x, light.to[0], k); light.y = mix(light.y, light.to[1], k);
  zoom = calm.matches ? near : zoom + (near - zoom) * (1 - Math.exp(-dt * 8)); if (Math.abs(zoom - near) < .004) zoom = near;
  const f = list[at], w = canvas.clientWidth, h = canvas.clientHeight, X = light.x * show.clientWidth, Y = light.y * show.clientHeight, x = X - canvas.parentNode.offsetLeft, y = Y - canvas.parentNode.offsetTop;
  show.style.setProperty('--x', `${X}px`); show.style.setProperty('--y', `${Y}px`); if (!calm.matches) canvas.style.transform = `perspective(1200px) rotateY(${(clamp(x / w, -1, 2.4) - .5) * 9}deg) rotateX(${(.5 - clamp(y / h, -.4, 1.4)) * 7}deg)`;
  const full = w * (1 + zoom * 1.5), look = [.5 + ((f.x ?? .5) - .5) * zoom, .5 + (f.y - .5) * zoom], done = paint(canvas, f.c, { w, h, full, look, x: x - (w / 2 - look[0] * full), y: y - (h / 2 - look[1] * full * 88 / 63), first: true });
  if (done) tile();
  const still = Math.abs(light.to[0] - light.x) + Math.abs(light.to[1] - light.y) < .0008 && zoom === near;
  if (still && !drifts() && canvas.key && (done ? !waiting.size : !foils())) { running = false; return; } requestAnimationFrame(frame);
}

// ── the row ── Each piece is the plain picture first. Its foil is drawn over it once, when it's in view and the card above has its own.
const waiting = new Set(), eye = new IntersectionObserver(l => { for (const e of l) e.isIntersecting ? waiting.add(e.target) : waiting.delete(e.target); wake(); }, { root: null, rootMargin: '0px 200px' });
function tile() {
  for (const b of waiting) { const c = list[b.dataset.i], cv = $('canvas', b), w = cv.clientWidth, full = w, tall = full * 88 / 63, top = clamp(c.y * tall - w / 2, 0, tall - w); if (lacks(c.c)) { waiting.delete(b); eye.unobserve(b); return; }
    if (paint(cv, c.c, { w, h: w, full, look: [.5, (top + w / 2) / tall], x: w * .42, y: top + w * .38 })) { b.classList.add('lit'); if (cv.n >= 5) { waiting.delete(b); eye.unobserve(b); } } return; } // one with each frame at the most
}

function start({ rooms }) {
  list = rooms.map(r => ({ ...r, c: ready(r.card) }));
  // A piece shows the card as wide as itself, around y.
  reel.innerHTML = list.map((f, i) => { const tall = 88 / 63, top = clamp(f.y * tall - .5, 0, tall - 1); return `<button type="button" data-i="${i}"><span class="pic"><img crossorigin="anonymous" src="${esc(f.c.img)}" alt="" loading="lazy" decoding="async" style="object-position:50% ${(top / (tall - 1) * 100).toFixed(1)}%"><canvas aria-hidden="true"></canvas></span><b>${f.first}</b><span>${esc(f.name)}</span></button>`; }).join('');
  room.hidden = false; delete document.documentElement.dataset.waits; const wanted = () => { let key = ''; try { key = decodeURIComponent(location.hash.slice(1)); } catch {} /* half an address */ return list.findIndex(f => f.key === key); };
  bring(wanted() >= 0 ? wanted() : Math.max(0, list.findIndex(f => f.key === START)), 0, false);
  reel.addEventListener('click', e => { const b = e.target.closest('button'), i = b && +b.dataset.i; if (b && i !== at) bring(i, Math.sign(i - at)); });
  $('.before', room).addEventListener('click', () => step(-1)); $('.after', room).addEventListener('click', () => step(1));
  room.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], i = clamp(at + d, 0, list.length - 1); if (!d || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (i === at) return; const inRow = reel.contains(document.activeElement); bring(i, d); if (inRow) reel.children[i].focus({ preventScroll: true }); });
  $('.seg', room).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; near = +b.dataset.near; for (const x of $$('.seg button', room)) x.setAttribute('aria-pressed', x === b); wake(); });
  // From the list below, from a link and with Back.
  addEventListener('hashchange', () => { const i = wanted(); if (i < 0) return; bring(i, Math.sign(i - at), false); show.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); });
  $('.every').addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a?.hash === location.hash) { e.preventDefault(); show.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); } }); // already the one that's shown
  ownSwipe(show); for (const ev of ['pointermove', 'pointerdown']) show.addEventListener(ev, shine, { passive: true });
  new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; wake(); }, { rootMargin: '80px' }).observe(room); for (const b of reel.children) eye.observe(b);
  news.with = wake; let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; fit(); } wake(); }); document.fonts?.ready.then(fit); rest.with(() => wake()); calm.addEventListener?.('change', wake);
}
getJson('data/foils.json').then(start).catch(e => { console.error(e); const p = $('#lost'); p.textContent = lost('The foils didn’t load. Please try again. Their names and years are below.'); p.hidden = false; delete document.documentElement.dataset.waits; });
