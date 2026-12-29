// The shelf on "My collection": pinned binders as spines, as tall as their pages and as thick as they have many. The card art on a spine is tinted in one color and gets its own back from below, card by card.
// Two designs: each binder with its own art, or one picture across all of them, a card someone picks. What was chosen is kept as "own", or "one:<card>:<up or down, 0 to 100>".
import { lazy } from './get.js';
import { pathOf } from './share.js';
import { made } from './made.js';
import { getJson } from './pages.js';

const count = n => n.toLocaleString('en-US');
const TALL = { 1: .62, 2: .74, 3: .88, 4: 1 }, GAP = 4;
// How much of its spine's art a card gives: left, top, right, bottom of its picture, and where on it to look (faces are above the middle). A full art begins under its name and ends where its attacks begin.
export function framed(c) {
  const is = t => c.tags?.includes(t), full = is('full-art') || is('alt-art') || c.area?.kind === 'full' || !c.area?.box, [l, t, r, b] = full ? [.045, .125, .955, .57] : c.area.box;
  return { l, t: Math.max(t, under(is, full, c.d)), r, b, at: .4 };
}
// Where the lines of text over the art end: "Evolves from" since Diamond & Pearl, and on full arts the rule of a LV.X, a Tera Pokémon, a Pokémon Tool, a Mega or two people at once, "Dynamax", "Ancient", and a trainer's name, which stood lower until 2016.
const under = (is, full, d) => is('lv-x') ? .15 : !full ? d >= 200705 ? .124 : 0 : is('tool') ? .2 : is('ex-old') ? .178 : is('tag-team') && is('trainer') || is('ex') && d >= 202303 ? .17 : d >= 201103 && d < 201702 || is('trainer') && is('alt-art') ? .16 : is('vmax') ? .155 : is('gx') || d >= 202303 ? .146 : .13;
// The picture's size and place so that a strip of it, wide × high, is filled. y: 0 shows the top of the art, 1 the bottom. Where the strip is so high that it shows all of the art from top to bottom, y goes from left to right. Without y it's where faces are.
export function strip({ l, t, r, b, at }, wide, high, y = null) {
  const w = Math.max(wide / (r - l), high / ((b - t) * 1.3968)), h = w * 1.3968, side = (r - l) * w - wide, down = (b - t) * h - high, go = (room, at) => room * Math.min(1, Math.max(0, y ?? at));
  return { w, x: -(l * w + go(side, .5)), y: -(t * h + go(down, at)), at: down > side ? at : .5 };
}
// Upright on a spine of its own: the art as high as the spine's upper part, with what's at `mid` (0 left, 1 right) in the middle.
export const PART = .73;
export function upright(c, wide, high, mid = .5) {
  const f = framed(c), w = Math.max(high * PART / ((f.b - f.t) * 1.3968), wide / (f.r - f.l)), left = Math.min(f.r * w - wide, Math.max(f.l * w, (f.l + (f.r - f.l) * mid) * w - wide / 2));
  return { w, x: -left, y: -f.t * w * 1.3968 };
}
// Where to look in a picture so small that only the big things are left: the part of that width with the most going on, rather high up and rather in the middle, which is where faces are.
export function busiest(px, w, h, share) {
  const col = new Float64Array(w), at = (x, y, i) => px[(y * w + x) * 4 + i];
  for (let y = 1; y < h - 1; y++) { const weight = Math.exp(-(((y / h - .4) / .32) ** 2)); for (let x = 1; x < w - 1; x++) { let d = 0; for (let i = 0; i < 3; i++) d += Math.abs(at(x + 1, y, i) - at(x - 1, y, i)) + Math.abs(at(x, y + 1, i) - at(x, y - 1, i)); col[x] += Math.min(d, 420) * weight; } }
  const n = Math.max(1, Math.min(w, Math.round(share * w))); let sum = 0, best = -1, mid = .5; for (let x = 0; x < w; x++) { sum += col[x] - (x >= n ? col[x - n] : 0); if (x < n - 1) continue; const m = (x + 1 - n / 2) / w, s = (sum + 1) * (1 - .5 * Math.abs(m - .5)); if (s > best) { best = s; mid = m; } }
  return mid;
}
// The middle of what's to be seen in a loaded picture, for a spine that shows this share of the art's width. Only for cards that aren't in site/faces.json, where someone has looked.
const mids = new Map();
export function middle(img, c, share) {
  const k = `${c.img} ${share.toFixed(1)}`; if (mids.has(k)) return mids.get(k); let m = .5;
  try { const { l, r, b, t } = framed(c), w = 48, h = Math.max(8, Math.round(48 * (b - t) * 1.3968 / (r - l))), cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, l * img.naturalWidth, t * img.naturalHeight, (r - l) * img.naturalWidth, (b - t) * img.naturalHeight, 0, 0, w, h); m = busiest(x.getImageData(0, 0, w, h).data, w, h, share); } catch {}
  mids.set(k, m); return m;
}
// Which spines stand on which board, so that they're as large as they can be: { rows: [[spine]], k } for a board of that width.
export function boards(spines, width, tall) {
  const plain = s => Math.min(104, Math.max(46, 38 + s.pages * .72)), all = spines.reduce((a, s) => a + plain(s), 0), k = Math.min(1.5, Math.max(1, (width - spines.length * GAP) / all)), thick = s => plain(s) * k, up = Math.min(1.2, k); let rows = [[]], used = 0;
  for (const s of spines) { const w = Math.round(thick(s)); if (used && used + GAP + w > width) { rows.push([]); used = 0; } used += (used ? GAP : 0) + w; rows.at(-1).push({ ...s, w, h: Math.round(tall * up * TALL[Math.min(4, s.cols * s.rows >= 12 ? 4 : s.rows)]) }); }
  // Not one alone on the last board.
  if (rows.length > 1 && rows.at(-1).length < rows.at(-2).length - 1) { const both = rows.at(-2).concat(rows.at(-1)), half = Math.ceil(both.length / 2), sum = l => l.reduce((a, s) => a + s.w + GAP, 0); if (sum(both.slice(0, half)) <= width && sum(both.slice(half)) <= width) rows.splice(-2, 2, both.slice(0, half), both.slice(half)); }
  return rows;
}

// A cover's color: what the art has most of, the lively parts counting more. null: a picture that can't be read.
export function shade(px) {
  let x = 0, y = 0, sat = 0, n = 0;
  for (let i = 0; i < px.length; i += 4) { const [r, g, b] = [px[i], px[i + 1], px[i + 2]].map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; if (d < .06) continue; const h = (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * Math.PI / 3, w = d * d; x += Math.cos(h) * w; y += Math.sin(h) * w; sat += d * w; n += w; }
  if (!n) return ['hsl(220 12% 40%)', 'hsl(220 14% 14%)']; const h = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360), s = Math.round(Math.min(78, 26 + sat / n * 74)); return [`hsl(${h} ${s}% 43%)`, `hsl(${h} ${Math.min(66, s)}% 15%)`];
}

// Which art looks best over a whole shelf: an alternate art or a special illustration, then another full art.
const wide = c => ['alt-art', 'special-illustration-rare'].some(t => c.tags?.includes(t)) ? 2 : c.tags?.includes('full-art') ? 1 : 0;
export async function shelf(box, { read, write, esc, pins, spare, prints }) {
  const [data, base, sizes] = await Promise.all([lazy(() => import('./app/data.js')), lazy(() => import('./app/base.js')), lazy(() => import('./app/sizes.js'))]), { S } = base;
  const board = box.querySelector('.boards'), $ = q => box.querySelector(q), saved = () => { const [kind, id = '', y = ''] = String(read('shelf', 'own')).split(':'); return { one: kind === 'one', id, y: /^\d+$/.test(y) ? Math.min(100, +y) / 100 : null }; };
  let list = [], drawn = 0, rowsNow = [], fixed = Infinity; // fixed: how many of them, from the left, aren't pins and stay where they are
  await data.needIndex();
  const faces = await getJson('data/faces.json').catch(() => ({})), best = b => { const any = (b.whole ?? b.cards).filter(c => c.img), up = any.filter(c => !/break|legend|v-union/.test(c.tags)), all = up.length ? up : any, alone = b.key.startsWith('p=') ? all.filter(c => c.sp?.length === 1) : [], rich = (alone.length ? alone : [...all]).sort((x, y) => (y.price ?? 0) - (x.price ?? 0)); return rich.slice(0, 8).find(c => faces[c.pid]) ?? rich[0]; };

  async function gather() {
    const own = made().filter(m => m.slots.some(Boolean)).map(m => ({ key: `made=${m.id}` })), mine = [...own, ...pins().filter(p => !/^(made|plan)=/.test(p.key))], keys = mine.length ? mine : spare().map(key => ({ key })); S.prints = prints();
    const found = await Promise.allSettled(keys.slice(0, 40).map(async p => { const b = await data.findBinder(p.key); if (!b) return null; const { by, own, size, ...rest } = p.filter ?? {}; Object.assign(b.filter, { line: false, form: '', kind: '', by: '', own: '' }, rest); await data.load(b); return { b, size }; }));
    list = found.map(f => f.value).filter(x => x?.b.cards?.length).map(({ b, size }) => {
      const all = b.whole ?? b.cards, got = all.filter(data.owned).length, [cols, rows] = sizes.sizeFrom(b.size ?? size ?? read('size', 3)), c = best(b); return c && { key: b.key, name: data.titleOf(b), got, all: all.length, p: got / all.length, cols, rows, pages: Math.ceil(all.length / cols / rows), card: c, hero: b.hero, dark: b.heroDark, logo: b.logo, of: all, two: [b.hero, b.heroDark] };
    }).filter(Boolean);
    fixed = mine.length > own.length ? list.filter(s => s.key.startsWith('made=')).length : Infinity; return mine.length > 0;
  }
  let kit = null; // cover.js, once someone has reached for a binder
  const picOf = c => c.big ?? c.img, shades = new Map();
  function colorOf(i, c) { if (!shades.has(c.img)) { let two = null; try { const { l, t, r, b } = framed(c), k = Object.assign(document.createElement('canvas'), { width: 16, height: 12 }), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(i, l * i.naturalWidth, t * i.naturalHeight, (r - l) * i.naturalWidth, (b - t) * i.naturalHeight, 0, 0, 16, 12); two = shade(x.getImageData(0, 0, 16, 12).data); } catch {} shades.set(c.img, two); } return shades.get(c.img); }

  async function draw() {
    const turn = ++drawn, own = await gather(); if (turn !== drawn) return; board.classList.add('drawn'); $('.seg').hidden = !list.length; if (!list.length) { board.style.minHeight = ''; board.innerHTML = ''; $('#pick').hidden = true; $('.note').textContent = 'Pin a binder and it stands here. Or put one together yourself, with any cards in any order.'; return; }
    $('.note').textContent = own ? '' : 'These are the sets you have the most cards from. Pin a binder or make your own to choose what stands here.'; lay();
  }
  function lay() {
    const { one, id, y } = saved(), W = board.clientWidth; if (!W || !list.length) return;
    for (const b of box.querySelectorAll('[data-spine]')) b.setAttribute('aria-pressed', (b.dataset.spine === 'one') === one); $('#pick').hidden = !one;
    board.style.minHeight = ''; const tall = W < 560 ? 264 : 330, rows = boards(list, W - 12, tall); board.className = `boards ${one ? 'one' : 'own'}`;
    board.innerHTML = rows.map((r, n) => `<div class="board">${r.map(s => `<div class="bk${s.p === 1 ? ' full' : s.p ? '' : ' none'}" data-key="${esc(s.key)}" style="--w:${s.w}px;--h:${s.h}px;--c:${s.hero};--d:${s.dark}"><button type="button" class="sp" aria-expanded="false"${s.key.startsWith('made=') || list.length - fixed < 2 ? '' : ' title="Drag to move it, or press Shift and an arrow key" aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"'} aria-label="${esc(`${s.name}, ${count(s.got)} of ${count(s.all)}`)}"><span class="duo"><span class="art"></span></span><span class="real"><span class="art"></span></span><span class="veil"></span><span class="t"><span>${esc(s.name)}</span></span><span class="tk"></span><span class="n">${Math.floor(s.p * 100)}%</span></button></div>`).join('')}</div>`).join('');
    rowsNow = rows; const spines = rows.flat(), els = [...board.querySelectorAll('.bk')]; requestAnimationFrame(() => els.forEach((e, i) => e.style.setProperty('--p', spines[i].p)));
    if (one) picture(rows, id, y); else spines.forEach(async (s, i) => { const pic = await base.picture(picOf(s.card)), src = pic?.src; if (!src || !els[i].isConnected) return; const plain = upright(s.card, s.w, s.h), { l, r } = framed(s.card), a = upright(s.card, s.w, s.h, faces[s.card.pid]?.[0] / 100 || middle(pic, s.card, s.w / plain.w / (r - l))); for (const x of els[i].querySelectorAll('.art')) Object.assign(x.style, { backgroundImage: `url("${src}")`, backgroundSize: `${a.w}px`, backgroundPosition: `${a.x}px ${a.y}px` }); els[i].classList.add('on'); s.right = r * a.w; kit?.art(els[i]); });
    spines.forEach(async (s, i) => { const pic = await base.picture(s.card.img); if (!pic || !els[i].isConnected) return; const two = colorOf(pic, s.card); if (two) { s.two = two; els[i].style.setProperty('--c', two[0]); els[i].style.setProperty('--d', two[1]); } });
    fit(els); kit?.laid(); document.fonts?.ready.then(() => fit(els));
  }
  // The same spines in another order: they only move, nothing is drawn again. order: the old places.
  const shelves = order => { const all = rowsNow.flat(), W = board.clientWidth; return boards(order.map(i => ({ ...all[i], i })), W - 12, W < 560 ? 264 : 330).map(r => r.map(s => s.i)); };
  function put(order) {
    const all = rowsNow.flat(), els = [...board.querySelectorAll('.bk')], rows = shelves(order); data.orderPins(order.map(i => all[i].key)); list = order.map(i => list[i]); rowsNow = rows.map(r => r.map(i => all[i]));
    while (board.children.length < rows.length) board.append(Object.assign(document.createElement('div'), { className: 'board' })); while (board.children.length > rows.length) board.lastChild.remove(); rows.forEach((r, n) => board.children[n].replaceChildren(...r.map(i => els[i]))); const { one, id, y } = saved(); if (one) picture(rowsNow, id, y);
  }
  // Where each of them would stand, for the one that's on its way (shelfmove.js): on the boards there are, or on one more below.
  function spots(order) {
    const all = rowsNow.flat(), top = board.getBoundingClientRect().top, lines = [...board.children].map(e => Math.round(e.getBoundingClientRect().bottom - top)), step = lines.length > 1 ? lines.at(-1) - lines.at(-2) : lines[0], out = []; shelves(order).forEach((r, n) => { let x = (board.clientWidth - r.reduce((a, i) => a + all[i].w + GAP, -GAP)) / 2; for (const i of r) { out[i] = [x, lines[n] ?? lines.at(-1) + step * (n - lines.length + 1)]; x += all[i].w + GAP; } }); return out;
  }
  // One picture: every board shows it whole, each spine its own part.
  async function picture(rows, id, y) {
    const c = data.byId.get(id) ?? (await kept(id)) ?? list.map(s => s.card).sort((a, b) => wide(b) - wide(a) || (b.price ?? 0) - (a.price ?? 0))[0], pic = c && await base.picture(picOf(c)), src = pic?.src; if (!src) return; const two = colorOf(pic, c); if (two) { board.style.setProperty('--c1', two[0]); board.style.setProperty('--d1', two[1]); }
    const lines = [...board.querySelectorAll('.board')], view = framed(c); peek(src, view, rows[0], y);
    rows.forEach((r, n) => {
      const wide = r.reduce((a, s) => a + s.w + GAP, -GAP), tall = Math.max(...r.map(s => s.h)), a = strip(view, wide, tall, y); let x = 0;
      r.forEach((s, i) => { const e = lines[n]?.children[i]; if (!e) return; for (const q of e.querySelectorAll('.art')) Object.assign(q.style, { backgroundImage: `url("${src}")`, backgroundSize: `${a.w}px`, backgroundPosition: `${a.x - x}px ${a.y - (tall - s.h)}px` }); e.classList.add('on'); s.right = view.r * a.w; kit?.art(e); x += s.w + GAP; });
    });
  }
  // The same small, in full color, over the cards to choose from.
  function peek(src, view, row, y) {
    const e = document.querySelector('#pickart .peek'), W = e.clientWidth || 600, wide = row.reduce((a, s) => a + s.w + GAP, -GAP), tall = Math.max(...row.map(s => s.h)), k = Math.min(W / wide, 150 / tall), a = strip(view, wide * k, tall * k, y); let x = 0; slide.value = (y ?? a.at) * 100;
    e.innerHTML = row.map(s => { const w = s.w * k, h = s.h * k, o = `<i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background:url(&quot;${esc(src)}&quot;) ${(a.x - x).toFixed(1)}px ${(a.y - (tall * k - h)).toFixed(1)}px/${a.w.toFixed(1)}px"></i>`; x += w + GAP * k; return o; }).join(''); e.style.gap = `${GAP * k}px`;
  }
  // A card chosen on another day: its set's file has it. The choice says which one: "543954-r@temporal-forces".
  async function kept(id) { const [cid, set] = id.split('@'); if (!set) return null; if (data.byId.has(cid)) return data.byId.get(cid); try { const b = await data.findBinder(`set=${set}`); if (b) await data.load(b); } catch {} return data.byId.get(cid) ?? null; }
  // Names: as large as the spine is thick, with narrower letters until they fit below the art, then on two or three lines if that makes them larger, then smaller ones, then further up over it. Short ones get wide letters.
  const STEPS = [50, 75, 100, 125];
  // How long each name is per point of its size, at four widths. All of them at once: the page is laid out four times, not four times each.
  function measure(all) { for (const a of all) { a.long = []; a.s.style.fontSize = '20px'; } for (const x of STEPS) { for (const a of all) a.s.style.fontStretch = `${x}%`; for (const a of all) a.long.push(a.s.offsetHeight / 20); } }
  // A name on n lines, as even as its words allow.
  function lines(words, n) { if (n === 1) return [words.join(' ')]; let best = null, least = Infinity; for (let i = 1; i <= words.length - n + 1; i++) { const l = [words.slice(0, i).join(' '), ...lines(words.slice(i), n - 1)], long = Math.max(...l.map(x => x.length)); if (long < least) { least = long; best = l; } } return best; }
  function fit(els) {
    const names = rowsNow.flat(), all = els.map((e, i) => ({ e, s: e.querySelector('.t span'), name: names[i].name, w: e.offsetWidth, h: e.offsetHeight, n: 1 })), foot = 46, room = a => a.h * (1 - PART + .19) - foot, big = a => Math.min(a.w * [.56, .37, .27][a.n - 1], 46), size = a => Math.min(big(a), room(a) / a.long[0]);
    for (const a of all) a.s.textContent = a.name; measure(all);
    const put = a => { a.s.innerHTML = lines(a.name.split(' '), a.n).map(esc).join('<br>'); };
    for (const n of [2, 3]) { const more = all.filter(a => a.n === n - 1 && size(a) < big(a) * .8 && a.name.split(' ').length >= n); if (!more.length) break; for (const a of more) { a.was = [a.long, size(a)]; a.n = n; put(a); } measure(more); for (const a of more) if (size(a) < a.was[1] * 1.12) { a.n = n - 1; a.long = a.was[0]; put(a); } }
    for (const a of all) {
      const long = x => { const i = Math.min(2, Math.floor((x - 50) / 25)); return a.long[i] + (a.long[i + 1] - a.long[i]) * (x - STEPS[i]) / 25; }; let px = size(a), up = room(a), x = 75;
      const least = Math.min(big(a), 17); if (px < least) { up = Math.min(a.h - foot - 14, long(50) * least); px = Math.min(least, up / long(50)); }
      while (x > 50 && long(x) * px > up) x -= 2.5; while (x < 125 && long(x + 2.5) * px <= up) x += 2.5;
      a.s.style.fontSize = `${px.toFixed(1)}px`; a.s.style.fontStretch = `${x}%`; a.e.style.setProperty('--top', `${Math.round(a.h - foot - up)}px`);
    }
  }

  // A touch pulls a binder out and turns its cover to the front (cover.js). It's asked for when a hand or the focus comes near a spine.
  let asking; const need = () => asking ??= lazy(() => import('./cover.js')).then(async m => { await m.loaded(); kit = m.covers(box, { board, spines: () => rowsNow.flat(), base, data, faces, pathOf }); kit.ahead = m.ahead; return kit; }).catch(e => { asking = null; throw e; }), near = e => { const el = e.target.closest?.('.bk'), i = el ? [...board.querySelectorAll('.bk')].indexOf(el) : -1; if (i >= 0) need().then(k => { const s = rowsNow.flat()[i]; if (s) k.ahead(s); }, () => {}); };
  for (const ev of ['pointerover', 'pointerdown', 'focusin']) board.addEventListener(ev, near, { passive: true });
  board.addEventListener('click', e => { const sp = e.target.closest('.sp'); if (sp) need().then(k => k.press(sp.parentNode, e.detail === 0), () => { location.href = pathOf(sp.parentNode.dataset.key); }); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && kit?.close(true)) e.stopPropagation(); });
  box.addEventListener('click', e => { const b = e.target.closest('[data-spine]'); if (b) { const { id, y } = saved(); write('shelf', b.dataset.spine === 'one' ? `one:${id}:${y === null ? '' : Math.round(y * 100)}` : id ? `own:${id}:${y === null ? '' : Math.round(y * 100)}` : 'own'); lay(); } });
  addEventListener('click', e => { if (kit && !e.target.closest?.('#shelf .bk, #shelf .seg, #pickart') && !kit.inside(e.target)) kit.close(); });

  // ── choosing the picture ──
  const dlg = document.getElementById('pickart'), grid = dlg.querySelector('.arts'), field = dlg.querySelector('input[type=search]'), slide = dlg.querySelector('input[type=range]'); let asked = 0, cards = [];
  const setOf = c => data.index.sets.find(s => !s.mixed && s.groups.includes(c.gid))?.slug ?? data.index.sets.find(s => s.groups.includes(c.gid))?.slug;
  const keep = (c, y) => { write('shelf', `one:${c ? `${c.id}@${setOf(c) ?? ''}` : saved().id}:${y === null ? '' : Math.round(y * 100)}`); lay(); };
  function offer(l, words) {
    const seen = new Set(); const plain = c => c.img.split('#')[0]; cards = l.filter(c => c?.img && !seen.has(plain(c)) && seen.add(plain(c))).slice(0, 72); const now = saved().id.split('@')[0];
    dlg.querySelector('.found').textContent = words ?? (cards.length ? '' : 'No cards with a picture found.'); grid.innerHTML = cards.map((c, i) => `<button type="button" data-art="${i}" aria-pressed="${c.id === now}" aria-label="${esc([c.name, c.no, c.set].filter(Boolean).join(', '))}"><img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}" alt=""></button>`).join('');
  }
  const first = () => offer(list.flatMap(s => { const b = data.binderOf(s.key); return [...(b.whole ?? b.cards)].filter(c => c.img && c.price).sort((x, y) => y.price - x.price).slice(0, 8); }).sort((x, y) => data.owned(y) - data.owned(x) || y.price - x.price));
  async function look() {
    const text = field.value.trim(), turn = ++asked; if (!text) return first(); let l; try { l = await (await lazy(() => import('./findcards.js'))).findCards(text); } catch { return offer([], 'The search didn’t load. Please try again.'); }
    if (turn === asked) offer([...l.slice(0, l.exact), ...l.slice(l.exact).sort((x, y) => wide(y) - wide(x))]);
  }
  let later; field.addEventListener('input', () => { clearTimeout(later); later = setTimeout(look, 220); }); dlg.querySelector('form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(later); look(); });
  grid.addEventListener('click', e => { const b = e.target.closest('[data-art]'); if (!b) return; for (const x of grid.children) x.setAttribute('aria-pressed', x === b); keep(cards[b.dataset.art], null); });
  slide.addEventListener('input', () => keep(null, slide.value / 100));
  $('#pick').addEventListener('click', () => { field.value = ''; dlg.showModal(); first(); lay(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.close')) dlg.close(); });

  let last = 0; new ResizeObserver(() => { const w = board.clientWidth; if (Math.abs(w - last) > 12) { last = w; lay(); } }).observe(board);
  lazy(() => import('./shelfmove.js')).then(m => m.start(board, { fixed: () => fixed, spots, put, ready: () => kit?.close(), name: i => rowsNow.flat()[i].name, calm: base.calm }), () => {});
  await draw(); if (history.state?.out) need().then(k => k.laid(), () => {}); return { draw };
}
