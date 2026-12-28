// The shelf on "My collection": pinned binders as spines, as tall as their pages and as thick as they have many. The card art on a spine is gray and fills with color, card by card.
// Two designs: each binder with its own art, or one picture across all of them, a card someone picks. What was chosen is kept as "own", or "one:<card>:<up or down, 0 to 100>".
import { pathOf } from './share.js';
import { made } from './made.js';

const count = n => n.toLocaleString('en-US');
const TALL = { 1: .62, 2: .74, 3: .88, 4: 1 }, GAP = 3;
// How much of its spine's art a card gives: left, top, right, bottom of its picture, and where on it to look (faces are above the middle). A full art ends where its attacks begin.
export function framed(c) {
  const full = c.tags?.includes('full-art') || c.tags?.includes('alt-art') || c.area?.kind === 'full' || !c.area?.box, [l, t, r, b] = full ? [.045, .035, .955, .58] : c.area.box;
  return { l, t, r, b, at: .4 };
}
// The picture's size and place so that a strip of it, wide × high, is filled. at: 0 shows the top of the art, 1 the bottom.
export function strip({ l, t, r, b, at }, wide, high, y = at) {
  const w = Math.max(wide / (r - l), high / ((b - t) * 1.3968)), h = w * 1.3968, room = (b - t) * h - high;
  return { w, x: -(l * w + ((r - l) * w - wide) / 2), y: -(t * h + room * Math.min(1, Math.max(0, y))) };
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
  if (!n) return ['hsl(220 12% 34%)', 'hsl(220 14% 14%)']; const h = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360), s = Math.round(Math.min(62, 18 + sat / n * 60)); return [`hsl(${h} ${s}% 36%)`, `hsl(${h} ${s}% 15%)`];
}

const wide = c => c.tags?.includes('full-art') || c.tags?.includes('alt-art') ? 1 : 0;
export async function shelf(box, { read, write, esc, pins, spare, prints }) {
  const [data, base, sizes] = await Promise.all([import('./app/data.js'), import('./app/base.js'), import('./app/sizes.js')]), { S } = base;
  const board = box.querySelector('.boards'), $ = q => box.querySelector(q), saved = () => { const [kind, id = '', y = ''] = String(read('shelf', 'own')).split(':'); return { one: kind === 'one', id, y: /^\d+$/.test(y) ? Math.min(100, +y) / 100 : null }; };
  let list = [], drawn = 0;
  await data.needIndex();
  const best = b => { const all = (b.whole ?? b.cards).filter(c => c.img), rich = [...all].sort((x, y) => (y.price ?? 0) - (x.price ?? 0)); return rich.find(c => c.area) ?? rich[0]; };

  async function gather() {
    const own = made().filter(m => m.slots.some(Boolean)).map(m => ({ key: `made=${m.id}` })), mine = [...own, ...pins().filter(p => !/^(made|plan)=/.test(p.key))], keys = mine.length ? mine : spare().map(key => ({ key })); S.prints = prints();
    const found = await Promise.allSettled(keys.slice(0, 40).map(async p => { const b = await data.findBinder(p.key); if (!b) return null; const { by, own, size, ...rest } = p.filter ?? {}; Object.assign(b.filter, { line: false, form: '', kind: '', by: '', own: '' }, rest); await data.load(b); return { b, size }; }));
    list = found.map(f => f.value).filter(x => x?.b.cards?.length).map(({ b, size }) => {
      const all = b.whole ?? b.cards, got = all.filter(data.owned).length, [cols, rows] = sizes.sizeFrom(b.size ?? size ?? read('size', 3)), c = best(b); return c && { key: b.key, name: data.titleOf(b), got, all: all.length, p: got / all.length, cols, rows, pages: Math.ceil(all.length / cols / rows), card: c, hero: b.hero, dark: b.heroDark };
    }).filter(Boolean);
    return mine.length > 0;
  }
  const picOf = c => c.big ?? c.img, find = async src => (await base.picture(src))?.src, shades = new Map();
  function colorOf(i, c) { if (!shades.has(c.img)) { let two = null; try { const { l, t, r, b } = framed(c), k = Object.assign(document.createElement('canvas'), { width: 16, height: 12 }), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(i, l * i.naturalWidth, t * i.naturalHeight, (r - l) * i.naturalWidth, (b - t) * i.naturalHeight, 0, 0, 16, 12); two = shade(x.getImageData(0, 0, 16, 12).data); } catch {} shades.set(c.img, two); } return shades.get(c.img); }

  async function draw() {
    const turn = ++drawn, own = await gather(); if (turn !== drawn) return; $('.seg').hidden = !list.length; if (!list.length) { board.style.minHeight = ''; board.innerHTML = ''; $('#pick').hidden = true; $('.note').textContent = 'Pin a binder and it stands here. Or put one together yourself, with any cards in any order.'; return; }
    $('.note').textContent = own ? '' : 'These are the sets you have the most cards from. Pin a binder or make your own to choose what stands here.'; lay();
  }
  function lay() {
    const { one, id, y } = saved(), W = board.clientWidth; if (!W || !list.length) return;
    for (const b of box.querySelectorAll('[data-spine]')) b.setAttribute('aria-pressed', (b.dataset.spine === 'one') === one); $('#pick').hidden = !one;
    board.style.minHeight = ''; const tall = W < 560 ? 264 : 330, rows = boards(list, W - 12, tall); board.className = `boards ${one ? 'one' : 'own'}`;
    board.innerHTML = rows.map((r, n) => `<div class="board">${r.map(s => `<div class="bk${s.p === 1 ? ' full' : ''}" data-key="${esc(s.key)}" style="--w:${s.w}px;--h:${s.h}px;--cw:${Math.round(s.h * Math.min(1.05, s.cols / s.rows * .8))}px;--c:${s.hero};--d:${s.dark}"><button type="button" class="sp" aria-expanded="false" aria-label="${esc(`${s.name}, ${count(s.got)} of ${count(s.all)}`)}"><span class="art gray"></span><span class="tint"><span class="art"></span></span><span class="edge"></span><span class="t">${esc(s.name)}</span><span class="n"${s.p * s.h > 1 && s.p * s.h < 29 ? ` style="bottom:${Math.round(s.p * s.h + 7)}px"` : ''}>${Math.floor(s.p * 100)}%</span></button><a class="cv" href="${esc(pathOf(s.key))}" tabindex="-1"><i></i><strong>${esc(s.name)}</strong><span>${count(s.got)} of ${count(s.all)}, ${s.cols}×${s.rows} pages</span><b>Open</b></a></div>`).join('')}</div>`).join('');
    const spines = rows.flat(), els = [...board.querySelectorAll('.bk')]; requestAnimationFrame(() => els.forEach((e, i) => e.style.setProperty('--p', spines[i].p)));
    if (one) picture(rows, id, y); else spines.forEach(async (s, i) => { const src = await find(picOf(s.card)); if (!src || !els[i].isConnected) return; const a = strip(framed(s.card), s.h, s.w); for (const x of els[i].querySelectorAll('.art')) Object.assign(x.style, { backgroundImage: `url("${src}")`, backgroundSize: `${a.w}px`, backgroundPosition: `${a.x}px ${a.y}px` }); els[i].classList.add('on'); });
    spines.forEach(async (s, i) => { const pic = await base.picture(s.card.img); if (!pic || !els[i].isConnected) return; els[i].querySelector('.cv i').style.backgroundImage = `url("${pic.src}")`; const two = colorOf(pic, s.card); if (two) { els[i].style.setProperty('--c', two[0]); els[i].style.setProperty('--d', two[1]); } });
    fit(els); document.fonts?.ready.then(() => fit(els));
  }
  // One picture: every board shows it whole, each spine its own part.
  async function picture(rows, id, y) {
    const c = data.byId.get(id) ?? (await kept(id)) ?? list.map(s => s.card).sort((a, b) => wide(b) - wide(a) || (b.price ?? 0) - (a.price ?? 0))[0], src = c && await find(picOf(c)); if (!src) return;
    const lines = [...board.querySelectorAll('.board')], view = framed(c); shown = c; peek(src, view, rows[0], y);
    rows.forEach((r, n) => {
      const wide = r.reduce((a, s) => a + s.w + GAP, -GAP), tall = Math.max(...r.map(s => s.h)), a = strip(view, wide, tall, y ?? view.at); let x = 0;
      r.forEach((s, i) => { const e = lines[n]?.children[i]; if (!e) return; for (const q of e.querySelectorAll('.art')) Object.assign(q.style, { backgroundImage: `url("${src}")`, backgroundSize: `${a.w}px`, backgroundPosition: `${a.x - x}px ${a.y - (tall - s.h)}px` }); e.classList.add('on'); x += s.w + GAP; });
    });
  }
  let shown = null;
  // The same small, in full color, over the cards to choose from.
  function peek(src, view, row, y) {
    const e = document.querySelector('#pickart .peek'), W = e.clientWidth || 600, wide = row.reduce((a, s) => a + s.w + GAP, -GAP), tall = Math.max(...row.map(s => s.h)), k = Math.min(W / wide, 150 / tall), a = strip(view, wide * k, tall * k, y ?? view.at); let x = 0;
    e.innerHTML = row.map(s => { const w = s.w * k, h = s.h * k, o = `<i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background:url(&quot;${esc(src)}&quot;) ${(a.x - x).toFixed(1)}px ${(a.y - (tall * k - h)).toFixed(1)}px/${a.w.toFixed(1)}px"></i>`; x += w + GAP * k; return o; }).join(''); e.style.gap = `${GAP * k}px`;
  }
  // A card chosen on another day: its set's file has it. The choice says which one: "543954-r@temporal-forces".
  async function kept(id) { const [cid, set] = id.split('@'); if (!set) return null; if (data.byId.has(cid)) return data.byId.get(cid); try { const b = await data.findBinder(`set=${set}`); if (b) await data.load(b); } catch {} return data.byId.get(cid) ?? null; }
  // Names get narrower letters first, then smaller ones, until they fit.
  function fit(els) { for (const e of els) { const t = e.querySelector('.t'), room = e.offsetHeight - 46 - Math.max(0, (parseFloat(e.querySelector('.n')?.style.bottom) || 9) - 9); let s = Math.min(26, e.offsetWidth * .44), x = 106; const set = () => { t.style.fontSize = `${s}px`; t.style.fontStretch = `${x}%`; }; set(); while (t.offsetHeight > room && x > 52) { x -= 6; set(); } while (t.offsetHeight > room && s > 12) { s -= .5; set(); } } }

  // A touch pulls a binder out and turns its cover to the front; the cover opens it.
  const down = but => { for (const e of board.querySelectorAll('.up')) if (e !== but) { e.classList.remove('up'); e.querySelector('.sp').setAttribute('aria-expanded', false); e.querySelector('.cv').tabIndex = -1; } };
  board.addEventListener('click', e => {
    const sp = e.target.closest('.sp'); if (!sp) return; const bk = sp.parentNode, on = !bk.classList.contains('up'); down(bk);
    if (on) { const r = bk.getBoundingClientRect(), W = board.getBoundingClientRect(), cw = parseFloat(bk.style.getPropertyValue('--cw')), left = r.left - W.left, past = left + r.width * .8 + cw * .95 - W.width; bk.style.setProperty('--dx', `${Math.round(past > 0 ? -Math.min(past, left) : 0)}px`); }
    bk.classList.toggle('up', on); sp.setAttribute('aria-expanded', on); const cv = bk.querySelector('.cv'); cv.tabIndex = on ? 0 : -1; if (on && e.detail === 0) cv.focus({ preventScroll: true });
  });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { const u = board.querySelector('.up .sp'); down(null); u?.focus({ preventScroll: true }); } });
  box.addEventListener('click', e => { const b = e.target.closest('[data-spine]'); if (b) { const { id, y } = saved(); write('shelf', b.dataset.spine === 'one' ? `one:${id}:${y === null ? '' : Math.round(y * 100)}` : id ? `own:${id}:${y === null ? '' : Math.round(y * 100)}` : 'own'); lay(); } else if (!e.target.closest('.bk')) down(null); });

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
    const text = field.value.trim(), turn = ++asked; if (!text) return first(); let l; try { l = await (await import('./findcards.js')).findCards(text); } catch { return offer([], 'The search didn’t load. Please try again.'); }
    if (turn === asked) offer([...l.slice(0, l.exact), ...l.slice(l.exact).sort((x, y) => wide(y) - wide(x))]);
  }
  let later; field.addEventListener('input', () => { clearTimeout(later); later = setTimeout(look, 220); }); dlg.querySelector('form').addEventListener('submit', e => { e.preventDefault(); clearTimeout(later); look(); });
  grid.addEventListener('click', e => { const b = e.target.closest('[data-art]'); if (!b) return; for (const x of grid.children) x.setAttribute('aria-pressed', x === b); slide.value = framed(cards[b.dataset.art]).at * 100; keep(cards[b.dataset.art], null); });
  slide.addEventListener('input', () => keep(null, slide.value / 100));
  $('#pick').addEventListener('click', () => { slide.value = (saved().y ?? (shown ? framed(shown).at : .4)) * 100; field.value = ''; dlg.showModal(); first(); lay(); });
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.close')) dlg.close(); });

  let last = 0; new ResizeObserver(() => { const w = board.clientWidth; if (Math.abs(w - last) > 12) { last = w; lay(); } }).observe(board);
  await draw(); return { draw };
}
