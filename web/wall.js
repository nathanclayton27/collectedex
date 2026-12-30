// All Pokémon on one wall: a card for each, someone's own ones in color, the others in gray. Drawn on one canvas; around the pointer or the finger the cards grow, as under a lens, and the whole wall comes closer with two fingers, the wheel or the buttons.
// Which card is whose and where they hang: walldata.js. Their pictures: wallpics.js. What's chosen is kept as binder-wall: { Pokémon's number: card's id }.
import { getFile, lazy } from './get.js';
import { $, $$, calm, clamp, count, esc, ownSwipe, picture, play, store } from './app/base.js';
import { fewCards, inDex, owned } from './app/data.js';
import { fullOf } from './app/pace.js';
import { REGION } from './names.js';
import { getJson, have, lost, SESSION, store as saved } from './pages.js';
import { address, marked } from './pictures.js';
import { pathOf } from './share.js';
import { bent, BLOCK, blockOf, bySet, CARD, colorsOf, dotsOf, eased, filled, grid, held, hung, lookOf, ownIn, picks, sorted, TALL, toneOf, wanted, zoomed } from './walldata.js';
import { pics, readLook } from './wallpics.js';

const root = document.documentElement, cloud = JSON.parse($('#cloud')?.textContent || 'null'), box = $('#wall'), cv = $('canvas', box), g = cv.getContext('2d'), still = document.createElement('canvas'), s = still.getContext('2d'), tip = $('.tip', box), panel = $('.about', box), range = $('#full'), find = $('#find'), told = $('#told'), title = document.title;
const finger = matchMedia('(pointer:coarse)').matches, looks = store.get('looks', {}), four = n => String(n).padStart(4, '0'), text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
let T = [], order = [], names = new Map(), mine = [], full = new Map(), every = null, key = null, lit = new Set(), ahead = null, by = 'number', open = null; // ahead: how many the slider shows, once someone has moved it
let W = 0, H = 0, r = 1, w = 10, at = new Map(), t0 = -1e5, fresh = false, id = 0, last = 0; // at: "column,row" → card. fresh: the still picture shows how it is
let v = { z: 1, x: 0, y: 0 }, fly = null, glide = null, lens = 0, wants = 0, px = -1e3, py = -1e3, mx = 0, my = 0, D = 0, R = 0, ox = 0, oy = 0, near = null, chosen = null, seen = []; // chosen: where the keys are
const wake = () => { id ||= requestAnimationFrame(step); }, redraw = () => { fresh = false; wake(); }, wide = () => w * v.z, most = () => clamp((finger ? 150 : 180) / w, 3, 18);

// ── pictures ── At first every card is its small preview (dots), all of them from one file. Then someone's own cards get their pictures: up to 9 MB of them on a computer and 2.5 MB on a tablet or phone, and none for someone who saves data. On a phone, where a card is smaller than a letter, the previews are enough: only cards without one (another card than the Pokémon’s first) get a picture. What's closer comes on top of that, and so do all the others on a computer with a sharp screen, where the previews would be blown up. The ones from an earlier visit that the browser still has don't count, so with every visit there are more.
// Their files are only asked for with the pictures: full has the cards that came with them.
const before = new Set(Object.keys(looks)); // whose pictures were here on an earlier visit
const P = pics({ size: finger ? 64 : 90, lanes: finger ? 6 : 12, free: navigator.connection?.saveData ? 0 : finger ? 2500 : 9000, came(url, img) {
  for (const t of T) if (t.src === url && t.card && !looks[t.card.id]) { const l = readLook(img); if (l) { looks[t.card.id] = l; paintIn(t); keepLooks(); } } due ||= setTimeout(() => { due = 0; redraw(); }, 90);
} });
let due = 0; // several that come together are drawn together
let saving = 0; const keepLooks = () => { saving ||= setTimeout(() => { saving = 0; const now = {}; for (const t of T) if (t.card && looks[t.card.id]) now[t.card.id] = looks[t.card.id]; try { localStorage.setItem('binder-looks', JSON.stringify(now)); } catch {} }, 3000); };
// Asked for once it's quiet, so what flies past isn't.
let idle = 0; const soon = () => { clearTimeout(idle); idle = setTimeout(look, 160); };
function look() {
  if (document.hidden || !T.length) return; const a = wide() * CARD, big = px => px * r > (finger ? 64 : 90) * 1.15, l = [], lack = [], ask = (t, o) => { if (t.src) l.push({ url: t.src, seen: t.card && before.has(t.card.id), ...o }); else if (t.card && !full.has(t.card.id) && lack.length < 160) lack.push(t.card.id); };
  if (lens > .5) for (const [t, k] of [...seen].sort((x, y) => y[1] - x[1]).slice(0, 18)) if (a * k >= 34) ask(t, { close: true, big: big(a * k) });
  if (v.z > 1.01) { const mid = t => Math.hypot(v.x + t.x * v.z - W / 2, v.y + t.y * v.z - H / 2), here = T.filter(inside).sort((x, y) => mid(x) - mid(y)), few = here.length <= (finger ? 56 : 130); for (const t of few ? here : a > 18 ? here.filter(t => lit.has(t)).slice(0, finger ? 56 : 160) : []) ask(t, { close: true, big: big(a) }); } // those in gray only once few are left
  let few = 60; for (const t of order) if ((a >= 13 || !t.first1) && (t.src || P.spent < P.free) && (!t.first1 || !lack.length || few-- > 0)) ask(t); // on a phone only the ones without a preview; and while their data is still on its way, only a few of the others
  if (!finger && a * r >= 27 && !navigator.connection?.saveData && !/[23]g/.test(navigator.connection?.effectiveType)) for (const t of T) if (!t.card) ask(t, { close: true }); // the previews are 22 dots wide
  P.want(l); if (lack.length) details(lack);
}
const inside = t => { const x = v.x + t.x * v.z, y = v.y + t.y * v.z, a = wide(); return x > -a && x < W + a && y > -a && y < H + a; };

// ── whose ──
const asking = new Set(); async function details(ids) {
  const l = ids.filter(id => !full.has(id) && !asking.has(id)); if (!l.length) return; for (const id of l) asking.add(id);
  try { for (const c of await fewCards(l)) full.set(c.id, c); for (const id of l) if (!full.has(id)) full.set(id, null); for (const t of T) if (t.card && l.includes(t.card.id)) put(t, t.card); if (open && mine.some(c => l.includes(c.id) && c.sp.includes(open.n))) tell(open); redraw(); soon(); } catch (e) { console.warn(e); const p = $('.wait', panel); if (p) p.textContent = 'Your cards didn’t load. Please try again.'; } finally { for (const id of l) asking.delete(id); }
}
const [BW, BH] = BLOCK, ROW = 40, blocks = document.createElement('canvas'), dabs = blocks.getContext('2d', { willReadFrequently: true }); // each card small, out of its preview or its five colors, in color on the left and in gray on the right
let dots = null;
function paintIn(t) { const l = t.first1 ? t.look0 : looks[t.card.id] ?? t.look0, small = !!dots && t.first1; if (t.look === l && t.small === small) return; t.look = l; t.small = small; t.colors = colorsOf(l); t.tone = toneOf(l); for (const gray of [0, 1]) dabs.putImageData(new ImageData(small && dotsOf(dots, t.i, !!gray) || blockOf(l, !!gray), BW, BH), (t.i % ROW + gray * ROW) * BW, Math.floor(t.i / ROW) * BH); }
function put(t, c) { t.card = c; t.own = !!c; t.first1 = !c || c.id === t.first.id; const f = c && full.get(c.id); t.src = f ? f.img ?? null : t.first1 ? address(t.first.img) ?? null : null; paintIn(t); } // what a first card has on it (stamps.js) is only drawn where it's shown large
function assign() {
  const l = hung({ stock: T.map(t => t.first), mine, chosen: picks(store.get('wall', {})), has: owned, byDex: inDex }), now = performance.now(), known = key !== null;
  T.forEach((t, i) => { const was = t.own; put(t, l[i]); if (known && t.own && !was) t.pop = now; }); order = bySet(T.filter(t => t.card), t => !t.first1); /* the ones without a preview come first */ fill(); if (by === 'mine') sort(by); if (open) tell(open);
}
async function whose() {
  const ids = have.list(), k = ids.join(); if (k === key) return; root.classList.toggle('bare', !ids.length); text($('#lead'), ids.length ? 'One card for every Pokémon, with yours in color.' : 'Mark the cards you have in any binder, and they hang here in color.');
  if (key === null) { assign(); key = ''; } // the first card of each is known at once, the others with the list of all cards
  try { const all = ids.length ? await (every ??= getJson('data/all.json')) : null, l = all ? ownIn(all, id => have.has({ id, pid: parseInt(id) })) : []; if (have.list().join() !== k) return whose(); mine = l; key = k; assign(); } catch (e) { console.warn(e); every = null; text($('#lead'), lost('Some of your cards didn’t load. Please reload the page.')); root.classList.add('bare'); }
}
function fill() {
  const own = T.filter(t => t.own).length, n = Math.max(own, ahead ?? 0), was = lit, now = performance.now(); lit = filled(T, n); if (was.size) for (const t of lit) if (!was.has(t) && !t.own) t.pop = now;
  range.min = own; range.max = T.length; range.value = n; range.disabled = own === T.length; range.closest('.fill').classList.toggle('whole', own === T.length); range.setAttribute('aria-valuetext', `${count(n)} in color`); text($('#said'), `${count(n)} of ${count(T.length)}`); redraw(); soon();
}
range.addEventListener('input', () => { ahead = +range.value > +range.min ? +range.value : null; fill(); });

// ── where ──
function lay() {
  W = box.clientWidth; H = box.clientHeight; r = fullOf(devicePixelRatio, W, H); for (const c of [cv, still]) { c.width = Math.round(W * r); c.height = Math.round(H * r); } const l = grid(T.length, W, H); w = l.w; places = l.places; v = held(v, W, H, most()); sort(by, true);
}
let places = [];
function sort(how, now) {
  by = how; t0 = performance.now(); at.clear(); for (const [t, p] of sorted(T, places, how)) { t.fx = t.x ?? p.x; t.fy = t.y ?? p.y; t.tx = p.x; t.ty = p.y; t.p = p; at.set(`${p.c},${p.r}`, t); t.late = Math.min(420, (Math.abs(p.x - W / 2) / W + Math.abs(p.y - H / 2) / H) * 420); if (now || calm.matches) { t.x = t.fx = p.x; t.y = t.fy = p.y; } } if (now || calm.matches) t0 = -1e5; redraw(); soon();
}
$('.seg').addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (!b) return; for (const x of $$('[data-by]')) x.setAttribute('aria-pressed', x === b); wants = 0; if (v.z > 1.01) go(1); sort(b.dataset.by); });

// ── drawing ──
function card(c, t, x, y, a) {
  const b = a * TALL, l = x - a / 2, u = y - b / 2, on = lit.has(t), p = t.src && P.of(t.src, a * r, on);
  if (p) c.drawImage(p.from, p.x, p.y, p.w, p.h, l, u, a, b); else c.drawImage(blocks, (t.i % ROW + (on ? 0 : ROW)) * BW + 1, Math.floor(t.i / ROW) * BH + 1, BW - 2, BH - 2, l, u, a, b);
  if (t === open || t === near && D < .3 && !finger && wants) { c.strokeStyle = t === open ? '#ffd34d' : '#fff'; c.lineWidth = 2.5; c.strokeRect(l - 1.25, u - 1.25, a + 2.5, b + 2.5); }
}
const pop = (t, now) => { const k = (now - t.pop) / 600; return k < 1 && k >= 0 && !calm.matches ? 1 + Math.sin(k * Math.PI) * 1.3 : 1; };
function step(now) {
  id = 0; const dt = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden || !T.length || !box.clientWidth || !box.clientHeight) return; if (box.clientWidth !== W || box.clientHeight !== H) lay();
  let more = false, moved = false; // more: another frame is needed
  if (fly) { const k = clamp((now - fly.t0) / fly.ms), e = eased(k); v = fly.to ? held({ z: v.z, x: fly.from.x + (fly.to.x - fly.from.x) * e, y: fly.from.y + (fly.to.y - fly.from.y) * e }, W, H, most()) : zoomed(fly.from, fly.from.z * (fly.z / fly.from.z) ** e, fly.px, fly.py, W, H, most()); moved = more = true; if (k >= 1) { fly = null; settle(); } }
  if (glide) { const k = Math.exp(-dt * 4.2); v = held({ z: v.z, x: v.x + glide.x * dt, y: v.y + glide.y * dt }, W, H, most()); glide.x *= k; glide.y *= k; moved = more = true; if (Math.hypot(glide.x, glide.y) < 12) { glide = null; settle(); } }
  const quick = calm.matches ? 1 : 1 - Math.exp(-dt * 25); lens = calm.matches ? wants : lens + (wants - lens) * (1 - Math.exp(-dt * 11)); if (Math.abs(wants - lens) < .004) lens = wants; px += (mx - px) * quick; py += (my - py) * quick; if (lens !== wants || Math.abs(mx - px) + Math.abs(my - py) > .3) more = true; else { px = mx; py = my; }
  const a = wide(), sorting = now - t0 < 1500; R = Math.min(190, W * .36); D = Math.max(0, Math.max(w * 3, w + 52) / a - 1) * lens; if (sorting) more = true;
  { const x = a * CARD * (D + 1) / 2 + 3, y = x * TALL, push = (at, half, all) => half * 2 > all ? 0 : Math.max(0, half - at) - Math.max(0, at + half - all); ox = D > .05 ? push(px, x, W) : 0; oy = D > .05 ? push(py, y, H) : 0; }
  for (const t of T) { if (!sorting) { t.x = t.tx; t.y = t.ty; } else { const e = eased(clamp((now - t0 - t.late) / 850)); t.x = t.fx + (t.tx - t.fx) * e; t.y = t.fy + (t.ty - t.fy) * e; } }
  const pops = T.filter(t => now - t.pop < 600 && now >= t.pop); if (pops.length && !calm.matches) more = true;
  // The wall as it hangs is drawn once and kept; the lens only draws the cards it moves. While the wall itself moves everything is drawn anew.
  near = null; seen = []; let far = 1e9; const lensed = [], ring = D > .05, C = a * CARD, X = t => v.x + t.x * v.z, Y = t => v.y + t.y * v.z;
  if (wants || ring) for (const t of T) { const x = X(t), y = Y(t), q = ring && bent(x, y, px, py, R, D, ox, oy); if (q) { lensed.push([t, q.x, q.y, q.s, x, y]); seen.push([t, q.s]); } const d = q ? q.d : Math.hypot(x - px, (y - py) / TALL); if (d < far && (q || d < a * .62)) { far = d; near = t; } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const all = c => { c.setTransform(r, 0, 0, r, 0, 0); c.imageSmoothingQuality = sorting || moved ? 'medium' : 'high'; for (const t of T) if (t !== open && inside(t)) card(c, t, X(t), Y(t), C); if (open && inside(open)) card(c, open, X(open), Y(open), C); };
  if (sorting || moved) { all(g); fresh = false; } else { const line = D < .3 && !finger && wants ? near : null; if (!fresh || line !== edge) { s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, still.width, still.height); all(s); fresh = true; edge = line; } g.drawImage(still, 0, 0); g.setTransform(r, 0, 0, r, 0, 0); }
  g.imageSmoothingQuality = 'medium'; const h = a * TALL; if (!sorting) for (const [, , , , x, y] of lensed) g.clearRect(x - a / 2, y - h / 2, a, h);
  const up = new Set(pops); for (const [t, x, y, k] of lensed.sort((p, q) => p[3] - q[3])) { card(g, t, x, y, C * k * pop(t, now)); up.delete(t); } if (!calm.matches) for (const t of up) card(g, t, X(t), Y(t), C * pop(t, now));
  const on = near && wants && (lens > .3 || D < .3); tip.hidden = !on; if (on) { if (tip.dataset.n !== String(near.n)) { tip.dataset.n = near.n; tip.innerHTML = `<small>${four(near.n)}</small>${esc(near.name)}`; tip.half = tip.offsetWidth / 2 + 6; } const [tx, my, up] = D > .3 ? [px + ox, py + oy, (D + 1) * a * .8] : [X(near), Y(near), h / 2], ty = my - up - 36; tip.style.transform = `translate(${clamp(tx, tip.half, Math.max(tip.half, W - tip.half)).toFixed(1)}px,${(ty < 2 ? my + up - (D > .3 ? 8 : -4) : ty).toFixed(1)}px) translateX(-50%)`; } // above the card, or below it at the top of the wall
  if (more) wake(); else soon();
}
let edge = null; // which card has the thin line around it in the still picture

// ── closer and further away ──
function settle() { box.classList.toggle('near', v.z > 1.01); for (const [n, off] of [[-1, v.z < 1.01], [1, v.z > most() - .01]]) $(`[data-zoom="${n}"]`).setAttribute('aria-disabled', String(off)); soon(); }
function go(z, x = W / 2, y = H / 2) { glide = null; fly = { from: v, z: clamp(z, 1, most()), px: x, py: y, t0: performance.now(), ms: calm.matches ? 0 : 380 }; wake(); }
const zoom = n => { const t = chosen && wants ? chosen : null; go(n > 0 ? v.z * (finger ? 2.2 : 1.8) : v.z / (finger ? 2.2 : 1.8) < 1.3 ? 1 : v.z / (finger ? 2.2 : 1.8), t ? v.x + t.x * v.z : W / 2, t ? v.y + t.y * v.z : H / 2); };
$('.zoom').addEventListener('click', e => { const b = e.target.closest('[data-zoom]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; if (finger) wants = 0; zoom(+b.dataset.zoom); });
const spot = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = spot(e), d = e.deltaMode ? e.deltaY * 30 : e.deltaY; if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey) { v = held({ ...v, x: v.x - e.deltaX }, W, H, most()); } else v = zoomed(v, v.z * Math.exp(-clamp(d, -120, 120) * (e.ctrlKey ? .012 : .0035)), x, y, W, H, most()); fly = glide = null; settle(); redraw(); }, { passive: false });
// Two fingers on the trackpad of a Mac, in Safari.
let pinch = 1; for (const ev of ['gesturestart', 'gesturechange']) cv.addEventListener(ev, e => { e.preventDefault(); if (hands.size) return; if (ev === 'gesturestart') { pinch = v.z; return; } const [x, y] = spot(e); v = zoomed(v, pinch * e.scale, x, y, W, H, most()); settle(); redraw(); });

// ── hands ── One finger on the whole wall moves the lens, which stays when it's lifted, so a tap can open what's under it. Closer up it moves the wall. A mouse has the lens all the time and pulls the wall when it's pressed.
const hands = new Map(), lift = e => e.pointerType === 'mouse' ? 0 : 34; let grip = null, down = null, trail = [];
function lensTo(x, y, now) { mx = x; my = y; if (lens < .05 || now) { px = x; py = y; } wants = 1; chosen = null; wake(); }
ownSwipe(cv); cv.addEventListener('pointerdown', e => {
  if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch {} const [x, y] = spot(e); hands.set(e.pointerId, [x, y]); fly = glide = null; trail = [];
  if (hands.size === 2) { const [a, b] = [...hands.values()]; grip = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: v.z }; down = null; wants = 0; wake(); return; }
  // Under the lens a tap means the card that's seen there, not the one that hangs there.
  down = { x, y, v, far: 0, t: hit(x, y) };
});
cv.addEventListener('pointermove', e => {
  const [x, y] = spot(e), was = hands.get(e.pointerId); if (!was) { if (e.pointerType === 'mouse') lensTo(x, y); return; } hands.set(e.pointerId, [x, y]);
  if (hands.size === 2) { const [a, b] = [...hands.values()], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; if (grip.cx !== undefined) v = held({ ...v, x: v.x + cx - grip.cx, y: v.y + cy - grip.cy }, W, H, most()); v = zoomed(v, grip.z * d / grip.d, cx, cy, W, H, most()); grip.cx = cx; grip.cy = cy; settle(); redraw(); return; }
  if (!down) return; down.far = Math.max(down.far, Math.hypot(x - down.x, y - down.y)); if (down.far < 8) return;
  if (v.z > 1.01) { box.classList.add('held'); wants = 0; v = held({ z: v.z, x: v.x + x - was[0], y: v.y + y - was[1] }, W, H, most()); trail.push([performance.now(), x, y]); if (trail.length > 6) trail.shift(); redraw(); } else lensTo(x, y - lift(e));
});
function up(e) {
  if (!hands.delete(e.pointerId)) return; box.classList.remove('held'); const [x, y] = spot(e); if (hands.size) { grip = null; down = null; const [p] = hands.values(); if (p) down = { x: p[0], y: p[1], v, far: 9, t: null }; return; }
  const d = down; down = grip = null; if (!d || e.type !== 'pointerup') return;
  if (d.far < 8) { if (d.t) { ask(d.t); if (e.pointerType !== 'mouse') wants = 0; wake(); } else if (e.pointerType !== 'mouse') { wants = 0; wake(); } return; }
  if (v.z > 1.01 && trail.length > 1 && !calm.matches) { const [a, b] = [trail[0], trail.at(-1)], ms = performance.now() - a[0]; if (performance.now() - b[0] < 60 && ms > 0) { glide = { x: (b[1] - a[1]) / ms * 1000, y: (b[2] - a[2]) / ms * 1000 }; wake(); } }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !hands.size) { wants = 0; wake(); } });
function hit(x, y) {
  let best = null, k = 0; if (lens > .5 && D > .3) for (const t of T) { const q = bent(v.x + t.x * v.z, v.y + t.y * v.z, px, py, R, D, ox, oy), a = wide() * CARD / 2; if (q && Math.abs(q.x - x) < a * q.s && Math.abs(q.y - y) < a * q.s * TALL && q.s > k) { k = q.s; best = t; } } if (best) return best;
  let far = Math.max(wide() * .8, finger ? 16 : 0); for (const t of T) { const d = Math.hypot(v.x + t.x * v.z - x, (v.y + t.y * v.z - y) / TALL); if (d < far) { far = d; best = t; } } return best;
}
// ── keys ──
function point(t, say = true) { // the lens goes to this one, and the wall too when it's close
  if (v.z > 1.01) { const x = v.x + t.tx * v.z, y = v.y + t.ty * v.z, a = wide() * .75; if (x < a || x > W - a || y < a * TALL || y > H - a * TALL) { glide = null; fly = { from: v, to: { x: W / 2 - t.tx * v.z, y: H / 2 - t.ty * v.z }, t0: performance.now(), ms: calm.matches ? 0 : 300 }; const to = held({ z: v.z, ...fly.to }, W, H, most()); lensTo(to.x + t.tx * v.z, to.y + t.ty * v.z, true); } else lensTo(x, y); } else lensTo(t.tx, t.ty); chosen = t; if (say) text(told, `${t.name}, number ${t.n}. ${t.card ? 'You have one.' : 'You don’t have one yet.'}`);
}
cv.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === '+' || e.key === '=') { zoom(1); return; } if (e.key === '-') { zoom(-1); return; } const t = chosen ?? near ?? open ?? at.get('0,0'); if (!t) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ask(t); return; } const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault();
  const to = by ? at.get(`${t.p.c + by[0]},${t.p.r + by[1]}`) : [...at.values()].reduce((a, x) => (e.key === 'Home' ? x.p.r * 1e3 + x.p.c < a.p.r * 1e3 + a.p.c : x.p.r * 1e3 + x.p.c > a.p.r * 1e3 + a.p.c) ? x : a); if (to || !chosen) point(to ?? t);
});
cv.addEventListener('focus', () => { if (!('hand' in root.dataset) && T.length) point(chosen ?? open ?? at.get('0,0')); }); cv.addEventListener('blur', () => { if (!('hand' in root.dataset)) { wants = 0; wake(); } });
// ── finding one ──
const seek = go => { const t = wanted(T, find.value); if (!t) { if (go) text(told, 'There’s no Pokémon with that name.'); return; } if (go || wanted(T, find.value, true) && !/^\d/.test(find.value.trim())) { find.blur(); shut(); point(t, false); ask(t); } else point(t, false); };
find.addEventListener('input', () => seek(false)); $('#mon-seek').addEventListener('submit', e => { e.preventDefault(); seek(true); });
const shut = () => { if (root.classList.contains('seeking')) { root.classList.remove('seeking'); $('#search').setAttribute('aria-expanded', 'false'); } };
$('#search').addEventListener('click', () => { const on = root.classList.toggle('seeking'); $('#search').setAttribute('aria-expanded', String(on)); if (on) { find.value = ''; find.focus(); } }); find.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); seek(true); } else if (e.key === 'Escape') { shut(); $('#search').focus(); } }); // Safari's own list of names would keep the Enter for itself

// ── one of them ── Its name is in the address, so Back closes it and a reload stays there.
function ask(t) { if (open === t) return; if (open) history.replaceState(history.state, '', `#${t.slug}`); else history.pushState({ wall: true }, '', `#${t.slug}`); tell(t, true); }
function leave() { if (history.state?.wall) history.back(); else { history.replaceState(null, '', location.pathname + location.search); close(); } }
function close() { if (!open) return; const t = open, inside = panel.contains(document.activeElement); open = null; panel.hidden = true; document.title = title; wants = 0; redraw(); if (inside) { cv.focus({ preventScroll: true }); if (!('hand' in root.dataset)) point(t, false); } }
const sync = () => { const t = names.get(location.hash.slice(1)); if (t) { if (t !== open) tell(t, true); } else close(); };
addEventListener('popstate', sync); addEventListener('hashchange', sync); addEventListener('keydown', e => { if (e.key === 'Escape' && open && !root.classList.contains('seeking')) leave(); });
function tell(t, anew) {
  open = t; const yours = mine.filter(c => c.sp?.includes(t.n)).sort((a, b) => (b === t.card) - (a === t.card) || (b.price ?? 0) - (a.price ?? 0)), place = t.card ? null : yours.length && T.find(x => x.card && yours.some(c => c.id === x.card.id)), old = $('.hang', panel)?.scrollTop ?? 0, what = c => [c.name, c.no, c.set].filter(Boolean).join(', '), known = yours.every(c => full.has(c.id)), hangs = t.card && (full.get(t.card.id) ?? (t.first1 ? t.first : null)); if (!known) details(yours.map(c => c.id));
  if (finger) wants = 0; document.title = `${t.name} · ${title}`; panel.classList.toggle('left', v.x + t.x * v.z > W / 2);
  const words = `<p>No. ${four(t.n)}${REGION[t.gen] ? `, ${REGION[t.gen]}` : ''}. ${t.cards === 1 ? 'One card' : `${count(t.cards)} different cards`}.</p>${!yours.length && !t.card ? '<p>You don’t have one yet.</p>' : yours.length < 2 && t.card ? `<p>${hangs ? `Yours: ${esc([hangs.set, Math.floor(hangs.d / 100)].join(', '))}.` : 'You have one card of it.'}</p>` : !known ? '<p class="wait">Looking for yours…</p>' : `<p>${place && yours.length < 2 ? `Your card hangs at ${esc(place.name)}. Should it hang here instead?` : 'Which of yours should hang here?'}</p><div class="hang" role="group" aria-label="Your cards">${yours.map(c => full.get(c.id) ?? c).map(c => `<button type="button" data-id="${esc(c.id)}" aria-pressed="${c.id === t.card?.id}" aria-label="${esc(what(c))}" title="${esc(what(c))}">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.replace(/#.*/, ''))}" alt="">` : esc(c.set ?? t.name)}</button>`).join('')}</div>`}<a class="big" href="${esc(pathOf(`p=${t.slug}`))}">Open the binder</a>`;
  if (anew || panel.hidden) { panel.innerHTML = `<header><button type="button" class="x" aria-label="Close"></button><h2 id="its" tabindex="-1">${esc(t.name)}</h2></header><div class="pic"></div><div class="say">${words}</div>`; panel.hidden = false; panel.scrollTop = 0; play(panel, [{ opacity: 0, translate: '0 20px' }, { opacity: 1, translate: '0 0' }], { duration: 300 }); $('#its').focus({ preventScroll: true }); $('.x', panel).addEventListener('click', leave); } else { const b = document.activeElement?.dataset?.id; $('.say', panel).innerHTML = words; if ($('.hang', panel)) $('.hang', panel).scrollTop = old; if (b) $(`[data-id="${CSS.escape(b)}"]`, panel)?.focus({ preventScroll: true }); }
  const p = $('.pic', panel), c = hangs, src = c && c !== t.first ? c.img : t.card && !hangs ? null : marked(address(t.first.img), t.first.st); p.style.background = `linear-gradient(${t.colors[1]} 11%,${t.colors[2]} 12% 32%,${t.colors[3]} 33% 53%,${t.colors[4]} 55%)`; if (p.dataset.src !== src) { p.dataset.src = src ?? ''; p.replaceChildren(); if (src) picture(src).then(i => { if (!i || p.dataset.src !== src) return; const m = new Image(); m.crossOrigin = 'anonymous'; m.src = i.src; m.alt = c?.name ? what(c) : `${t.name}, ${t.first.set}`; p.replaceChildren(m); }); }
  redraw();
}
panel.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b || !open) return; const t = open; store.set('wall', { ...picks(store.get('wall', {})), [t.n]: b.dataset.id }); t.pop = performance.now(); assign(); play($('.pic', panel), [{ transform: 'perspective(600px) rotateY(-90deg)' }, { transform: 'perspective(600px)' }], { duration: 420 }); text(told, `${b.getAttribute('aria-label')} hangs there now.`); });

// ── start ──
have.watch(whose); addEventListener('storage', e => { if (e.key === 'binder-wall' && T.length) assign(); }); document.addEventListener('visibilitychange', wake); addEventListener('resize', wake); new ResizeObserver(wake).observe(box);
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
try {
  const { of } = await getJson('data/wall.json'); blocks.width = ROW * 2 * BW; blocks.height = Math.ceil(of.length / ROW) * BH; T = of.map((t, i) => ({ ...t, i, look: null, look0: lookOf(t), x: 0, y: 0, pop: -1e5, late: 0 })); names = new Map(T.map(t => [t.slug, t])); for (const t of T) put(t, null); text($('#all'), count(T.length)); $('#mons').innerHTML = T.map(t => `<option value="${esc(t.name)}">`).join(''); text($('#load'), '');
  have.list(); lay(); whose(); if (!calm.matches) { for (const t of T) { t.fx = W / 2 + (t.tx - W / 2) * .1; t.fy = H / 2 + (t.ty - H / 2) * .1; } t0 = performance.now(); fresh = false; } settle(); wake(); sync();
  if (!navigator.connection?.saveData) getFile('data/wall-dots.bin', r => r.arrayBuffer()).then(b => { dots = new Uint8Array(b); for (const t of T) paintIn(t); redraw(); }).catch(() => {}); // without them the five colors stay
} catch (e) { console.warn(e); text($('#load'), lost('The wall didn’t load. Please reload the page.')); }
if (cloud && saved.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: () => { whose(); if (T.length) assign(); } })).catch(console.warn);
// For the tests: how it's seen right now, and where one of them is.
cv.look = slug => { const t = names.get(slug), a = wide() * CARD; return { ...v, wide: a, most: most(), lens, D, near: near?.slug ?? null, open: open?.slug ?? null, lit: lit.size, own: T.filter(t => t.own).length, moving: !!(id || fly || glide), by, ...(t && { at: [v.x + t.x * v.z, v.y + t.y * v.z], on: lit.has(t), card: t.card?.id ?? null, src: t.src, here: P.has(t.src), i: [t.p.c, t.p.r] }) }; };
