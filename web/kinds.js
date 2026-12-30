// Kinds of card (kinds.html). Names, marks, numbers and links are in the page (build/kinds.js). This fetches the cards, each cut to the spot that tells, and shows the whole card around that spot: kinds#gold. Where the foil is what tells, it's drawn.
import { $, $$, calm, esc, play } from './app/base.js';
import { lay, put, sharpen, slowLine, watch } from './crop.js';
import { lazy } from './get.js';
import { byKeys, upClose } from './one.js';

const page = $('#page'), tiles = $$('.kd', page), OUT = 'cubic-bezier(.16,.9,.24,1)', CARD = 600 / 825, foils = JSON.parse($('#foils').textContent || '{}');
const seeOf = a => { if (!a.see) { const [src, x, y, w, side] = (a.dataset.p ?? '').split(','); a.see = { src, at: [+x, +y, +w, +side || 0], v: a.dataset.v }; } return a.see; };
watch(tiles, (a, on) => { const i = $('i', a), s = seeOf(a); if (on && s.src && !i.put) put(i, s); }, l => { for (const a of tiles) $('i', a).seen = false; for (const a of l) $('i', a).seen = true; sharpen(l.filter(a => !foils[a.id] || !kit).map(a => $('i', a)), true); shine(); });

// ── foil ── The site's own, as in the display case (casefoil.js), over the pictures in sight. The light wanders, 24 times a second; with less motion it stays where it is, and also where drawing takes long, one card after the other. Not on a slow line.
let kit = null, going = false, turn = 0, took = 0; const T0 = performance.now(), glossy = tiles.filter(a => foils[a.id]), still = () => calm.matches || took > 90;
function foilOn(box, slug) {
  const f = box.foil = { c: document.createElement('canvas'), card: null }, p = foils[slug]; f.c.setAttribute('aria-hidden', 'true'); box.append(f.c);
  Promise.all([lazy(() => import('./foil.js')), lazy(() => import('./pictures.js'))]).then(([{ foilOf }, { address, inked, large, marked }]) => { const area = foilOf(p); f.card = { ...p, pid: String(p.pid), area, rarity: p.type ?? '', img: marked(address(p.img), p.st), big: marked(large(p.img), inked(p.st, area)) }; }).catch(() => {});
}
// The whole card is drawn, and the window shows its part of it. The canvas lies on it as the picture does. 700 dots across are what the pictures have, and that many cards fit on the one surface they're all drawn on.
function draw(m, { foil: { c, card }, put: { at: [x, y, w] }, clientWidth }) {
  if (!card || !clientWidth) return; const W = clientWidth * 1000 / w, H = W * 88 / 63, s = (performance.now() - T0) / 1000, rest = still(), dense = devicePixelRatio || 1; m.sharpen(card); c.style.cssText = `width:${W}px;height:${W / CARD}px;transform:translate(${-x / 10}%,${-y / 10}%)`;
  if (m.paint(c, card, W, H, W * (rest ? .6 : .5 + Math.sin(s * .8) * .5), H * (.4 + (rest ? 0 : Math.cos(s * .6) * .3)), Math.min(dense, w < 1000 ? Math.max(1, 700 / W) : 2))) c.classList.add('in');
}
async function light() {
  const l = one.now ? foils[one.now] ? [[$('.card', one.box), one.now]] : [] : glossy.map(a => [$('i', a), a.id]).filter(([i]) => i.seen && i.put); if (!l.length || document.hidden) { going = false; return; }
  const m = await (kit ??= lazy(() => import('./casefoil.js')).catch(e => { console.warn(e); return null; })); if (!m) { going = false; return; }
  for (const [i, [box, slug]] of l.entries()) if (box.isConnected && box.put) { if (!box.foil) foilOn(box, slug); if (!still() || i === turn % l.length) draw(m, box); } turn++; const t = performance.now(); setTimeout(() => requestAnimationFrame(() => { took = took * .7 + (performance.now() - t - 36) * .3; light(); }), 36);
}
function shine() { if (going || slowLine()) return; going = true; light(); }
addEventListener('visibilitychange', () => { if (!document.hidden) shine(); });

// ── one up close ──
const by = id => { const a = id ? document.getElementById(id) : null; return a?.matches('.kd') ? a : null; }, tall = (w, side) => w / 1.5 * (side ? 1 / CARD : CARD);
const one = upClose({ over: true, find: by, home: by, mark: (id, on, first) => { const a = by(id); a.classList.toggle('on', on); if (on && first) a.scrollIntoView({ block: 'center', behavior: 'instant' }); },
  fill: a => { const { src, at: [x, y, w, side], v } = seeOf(a), [card, set] = (a.dataset.c ?? '').split('|'), name = $('b', a).textContent; return { src, v, side, html: `<div class="room"><i class="card${side ? ' side' : ''}">${card ? `<u style="left:${x / 10}%;top:${y / 10}%;width:${w / 10}%;height:${tall(w, side) / 10}%"></u>` : ''}</i><div class="told"><h2 id="who-name">${esc(name)}</h2>${$('.mk', a)?.outerHTML ?? ''}<p><b>${esc($('small', a).textContent)}</b>${esc(a.dataset.y)}</p>${card ? `<p>${esc(card)}<br>${esc(set)}</p>` : ''}<a class="go" href="${esc(a.getAttribute('href'))}">Open the binder</a></div></div>` }; },
  came: (box, id) => {
    const a = by(id), from = $('i', a), c = $('.card', box), { src, at: [x, y, w, side], v } = seeOf(a), had = $('img.sharp.in', from) ?? $('img.in', from); if (had) { const i = had.cloneNode(); lay(i, [0, 0, 1000, side]); i.style.transition = 'none'; c.put = { src, at: [0, 0, 1000, side], v }; c.classList.add('part'); c.append(i); } if (foils[id]) shine();
    // The window opens to the whole card.
    if (calm.matches) return; const r = from.getBoundingClientRect(), q = c.getBoundingClientRect(), k = r.width / (q.width * w / 1000), h = tall(w, side), cut = `${y / 10}% ${100 - (x + w) / 10}% ${100 - (y + h) / 10}% ${x / 10}%`; if (r.bottom < 0 || r.top > innerHeight) return;
    play(c, [{ transformOrigin: '0 0', transform: `translate(${r.left - q.left - q.width * x / 1000 * k}px,${r.top - q.top - q.height * y / 1000 * k}px) scale(${k})`, clipPath: `inset(${cut} round 3%)` }, { transformOrigin: '0 0', transform: 'none', clipPath: 'inset(0% 0% 0% 0% round 4.6%)' }], { duration: 560, fill: 'none', easing: OUT }); const u = $('u', c); if (u) play(u, [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 700, fill: 'none' }); play($('.told', box), [{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 0, transform: 'translateX(20px)', offset: .3 }, { opacity: 1, transform: 'none' }], { duration: 560, fill: 'none', easing: OUT });
  } });
page.addEventListener('click', e => { const a = e.target.closest('.kd'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); one.open(a.id, byKeys(e)); });

// ── the parts of the page ── Going to one isn't a step back in the history.
const parts = $$('.jump a').map(a => [a, $(a.hash)]); $('.jump').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $(a.hash).scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' }); });
const where = () => { let on = parts[0]; for (const p of parts) if (p[1].getBoundingClientRect().top < innerHeight * .4) on = p; if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) on = parts.at(-1); for (const [a] of parts) { a.classList.toggle('on', a === on[0]); if (a === on[0]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); } }; let soon = 0; addEventListener('scroll', () => { soon ||= requestAnimationFrame(() => { soon = 0; where(); }); }, { passive: true }); where();
one.box.addEventListener('close', shine); one.read(!history.state?.here); window.fits = true;
