// Crossroads: a card lies where two lines cross. Sideways is everything its artist drew, up and down is every card of its Pokémon, both by date. A swipe goes along one of them, and wherever it ends the other line opens.
// The way somebody took stays at the bottom, and can be kept as a binder. crossover.js opens this over a card or on a page of its own; crossline.js has the lines.
import { have } from './pages.js';
import { $, $$, calm, clamp, count, esc, mix, ownSwipe, picture, play, signs, usd } from './app/base.js';
import { byId, factsOf, fewCards, index, owned, toCard } from './app/data.js';
import { artistOf, firstOf, hop, lineOf, perYear, placeOf, pokemonOf } from './crossline.js';
import { keepAs } from './crosskeep.js';

const HIGH = 88 / 63, MOST = 60, BACK = 'cubic-bezier(.2,1.35,.4,1)', FAR = 8; // so many places at once are flown through; more are skipped
const line = d => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ARROWS = { a: line('M20 12H4m6-6.5L3.5 12l6.5 6.5') + line('M4 12h16m-6-6.5l6.5 6.5-6.5 6.5'), p: line('M12 20V4m-6.5 6L12 3.5l6.5 6.5') + line('M12 4v16m-6.5-6l6.5 6.5 6.5-6.5') };

export async function start(box, { card: begun, state, from, note, leave, named, wash, here }) {
  const FROM = Math.min(...index.sets.map(s => Math.floor(s.d / 100))), TO = Math.max(...index.sets.map(s => Math.floor((s.last ?? s.d) / 100))), other = { a: 'p', p: 'a' };
  const side = k => `<section class="cross-line cross-${k}"><p class="cross-of"><i>${ARROWS[k]}</i>${k === 'a' ? 'Drawn by' : 'Every'}</p><h2></h2><p class="cross-nth"></p><div class="cross-years" role="slider" tabindex="0" aria-label="${k === 'a' ? 'Year, this artist' : 'Year, this Pokémon'}" aria-valuemin="${FROM}" aria-valuemax="${TO}">${'<b></b>'.repeat(TO - FROM + 1)}</div><p class="cross-ends" aria-hidden="true"><span>${FROM}</span><span class="cross-on"></span><span>${TO}</span></p></section>`;
  box.insertAdjacentHTML('beforeend', `<div class="cross-wires" aria-hidden="true"><i></i><i></i></div><div class="cross-field"></div>
    <section class="cross-now" aria-live="polite"><h2></h2><p class="cross-set"></p><p class="cross-price"></p><p class="cross-flavor"></p></section>${side('a')}${side('p')}
    <footer class="cross-way"><p><b>Your way</b><span></span></p><div class="cross-steps" role="group" aria-label="Your way"></div><button type="button" class="soft cross-keep">Keep as a binder</button></footer>`);
  const field = $('.cross-field', box), els = { a: new Map(), p: new Map() }, lines = { a: undefined, p: undefined }, sides = { a: $('.cross-a', box), p: $('.cross-p', box) }; // a line: undefined while it's on its way, null where there's none
  const fold = { a: 0, p: 0 }, runs = {}; // how far each line has come out from behind the card in the middle
  let G = null, now = begun, axis = 'a', t = 0, way = [], turn = 0, path = null, flying = null, gone = false; const keep = keepAs($('.cross-keep', box), () => ({ name: wayName(), ids: way.map(c => c.id) }));

  // ── where everything stands ──
  function measure() {
    const W = box.clientWidth, H = box.clientHeight, low = H < 520 && W >= 560, slim = low || W < 760, tall = !slim && H > W * 1.1; for (const [k, on] of Object.entries({ slim, low, tall })) box.classList.toggle(k, on); if (!W || !H) return; // low: a phone on its side, everything that's written stands on the right
    const foot = H - $(slim && !low ? '.cross-now' : '.cross-way', box).offsetTop + (slim && !low ? 6 : 0), right = low ? W * .64 : W;
    const small = slim ? .45 : .5, gap = slim ? 8 : 12, room = H - foot - 14, w = Math.max(70, Math.min(slim ? 200 : 340, (room - gap * 2 - 6) / (HIGH * (1 + small * 2)), slim ? (right - 30) / 1.9 : W * (tall ? .34 : .24))), high = w * HIGH;
    G = { right, H, w, small, floor: H - foot, cx: right / 2, cy: 7 + room / 2, x1: w * (1 + small) / 2 + (slim ? 8 : 20), y1: high * (1 + small) / 2 + gap, dx: w * small + (slim ? 8 : 16), dy: high * small + 12 };
    G.reach = { a: Math.min(FAR, Math.ceil((right / 2 - G.x1) / G.dx) + 2), p: Math.min(FAR, Math.ceil((H / 2 - G.y1) / G.dy) + 2) };
    for (const [k, v] of [['--w', w], ['--cx', G.cx], ['--cy', G.cy], ['--floor', G.floor]]) box.style.setProperty(k, v.toFixed(1) + 'px'); draw();
  }
  const cardOf = p => p.grp === begun.grp ? begun : byId.get(p.id) ?? toCard(p); // the version somebody came with stays that one
  function element(k, p) {
    let e = els[k].get(p.grp); if (e) return e; const c = p.grp === now.grp ? now : cardOf(p); e = document.createElement('button'); e.type = 'button'; e.className = `cross-card${have.any() && !owned(c) ? ' lack' : ''}`; e.card = c; mark(e); e.innerHTML = '<i></i>';
    els[k].set(p.grp, e); field.append(e); if (!c.img) e.insertAdjacentHTML('afterbegin', `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}</span>`); else picture(c.img).then(i => { if (i) put_(e, i); else if (!e.querySelector('img')) e.insertAdjacentHTML('afterbegin', `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}</span>`); }); return e;
  }
  // Only the card in the middle is a stop for the Tab key; the arrow keys lead to the others.
  const mark = e => { const c = e.card, on = c === now; e.tabIndex = on ? 0 : -1; e.setAttribute('aria-label', [c.name, c.set, c.year, on && 'Open this card'].filter(Boolean).join(', ')); };
  const put_ = (e, i) => { const n = i.cloneNode(); n.alt = ''; n.draggable = false; n.decoding = 'sync'; e.lastChild.before(n); return n; };
  // The large picture, once a card lies still in the middle.
  async function sharp(e) { if (!e || e.sharp || !e.card.big) return; e.sharp = true; const i = await picture(e.card.big); if (!i) return; await i.decode?.().catch(() => {}); if (e.isConnected) play(put_(e, i), [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); }
  // A card that's r places from the middle. out: how much of its way from behind the middle card it has come.
  function put(k, p, r, out) {
    const a = Math.abs(r), s = mix(1, G.small, Math.min(1, a)), far = a <= 1 ? a * (k === 'a' ? G.x1 : G.y1) : (k === 'a' ? G.x1 + (a - 1) * G.dx : G.y1 + (a - 1) * G.dy), at = Math.sign(r) * far * out, x = G.cx + (k === 'a' ? at : 0), y = G.cy + (k === 'a' ? 0 : at), high = G.w * HIGH;
    // Only whole cards: what doesn't fit fades before it gets to the edge.
    const room = k === 'a' ? Math.min(x, G.right - x) - G.w * s / 2 : Math.min(y, G.floor - y) - high * s / 2, o = out * Math.max(clamp((room - 2) / 8), clamp(2 - a) * (a < 1 ? 1 : 0)), e = element(k, p);
    e.style.transform = `translate(${(x - G.w / 2).toFixed(1)}px,${(y - high / 2).toFixed(1)}px) scale(${(s * mix(.8, 1, out)).toFixed(4)})`; e.style.opacity = o.toFixed(3); e.style.zIndex = 50 - Math.round(a * 10); e.lastChild.style.opacity = (Math.min(1, a) * .34).toFixed(2); e.style.visibility = o > .01 ? '' : 'hidden'; e.used = true;
  }
  // The card r places from the one in the middle. On a far jump the places in between are left out (hop).
  const spot = k => lines[k] ? Math.max(0, lines[k].spot(now)) : 0, list = k => lines[k]?.list ?? [now];
  function at(k, r) { const l = list(k), i = spot(k); if (!path || k !== axis) return l[i + r]; const way = Math.sign(path.at(-1) - path[0]), n = r * way, m = path.length - 1; return n < 0 ? l[i + r] : n <= m ? l[path[n]] : l[path[m] + way * (n - m)]; }
  function draw() {
    if (!G || gone) return; for (const k of ['a', 'p']) for (const e of els[k].values()) e.used = false; const o = other[axis], out = Math.max(0, 1 - Math.abs(t) * 2.6) * fold[o];
    if (lines[o] && out > .001) for (let r = -G.reach[o]; r <= G.reach[o]; r++) { const p = r && at(o, r); if (p) put(o, p, r, out); }
    for (let r = Math.round(t) - G.reach[axis]; r <= Math.round(t) + G.reach[axis]; r++) { const p = at(axis, r); if (p) put(axis, p, r - t, r ? fold[axis] : 1); }
    for (const k of ['a', 'p']) for (const e of els[k].values()) if (!e.used) e.style.visibility = 'hidden';
  }
  // The one in the middle belongs to both lines: it changes over with the direction.
  function take(k) { if (k === axis) return; const e = els[axis].get(now.grp), was = els[k].get(now.grp); if (e) { els[axis].delete(now.grp); if (was && was !== e) was.remove(); els[k].set(now.grp, e); } axis = k; t = 0; path = null; }
  // What hasn't been in sight for a while goes.
  function tidy() { for (const k of ['a', 'p']) if (els[k].size > 60) for (const [g, e] of els[k]) if (!e.used && els[k].size > 40) { e.remove(); els[k].delete(g); } }

  // ── moving ── A spring from here to there; the next finger can stop it.
  function spring(what, a, b, set, done, v = 0) { const id = runs[what] = (runs[what] ?? 0) + 1; if (calm.matches) { set(b); done?.(); return; } let x = a, last = performance.now(); const step = q => { if (id !== runs[what] || gone) return; const dt = Math.min(.2, (q - last) / 1000), n = Math.max(1, Math.ceil(dt / .008)); last = q; for (let i = 0; i < n; i++) { v += ((b - x) * 190 - v * 25) * dt / n; x += v * dt / n; } if (Math.abs(b - x) < .002 && Math.abs(v) < .02) { set(b); done?.(); return; } set(x); requestAnimationFrame(step); }; requestAnimationFrame(step); }
  const halt = () => { runs.move = (runs.move ?? 0) + 1; }, unfold = k => { if (fold[k] < 1 && lines[k]) spring(k, fold[k], 1, x => { fold[k] = x; draw(); }); };
  // Along the line k to its place n.
  function go(k, n, v = 0) {
    const far = Math.abs(n - spot(k)) > FAR; if (flying?.k === k && !path && !far) { halt(); flying = null; } else settle(); // it changes its mind on the way
    take(k); const l = list(k), i = spot(k), end = clamp(n, 0, l.length - 1), c = l[end]; path = far ? hop(i, end) : null; const to = path ? Math.sign(end - i) * (path.length - 1) : end - i;
    if (c && end !== i) { flying = { k, c: c === now ? now : cardOf(c) }; prepare(flying.c, k); } spring('move', t, to, x => { t = x; draw(); }, () => { flying = null; land(k, c); }, v);
  }
  function land(k, p) { const c = p.grp === now.grp ? now : els[k].get(p.grp)?.card ?? cardOf(p); path = null; t = 0; if (c === now) { draw(); sharp(els[axis].get(now.grp)); return; } arrive(c); }
  // Someone goes on before it has arrived: then it's there now.
  function settle() { if (!flying) return; const { c } = flying; flying = null; halt(); path = null; t = 0; if (c !== now) arrive(c); }

  // ── at a card ──
  let soon = null;
  // Its lines, asked for while it's still on its way. The one someone goes along stays.
  function prepare(c, along) {
    if (soon?.c === c) return soon; const keepA = along === 'a' ? lines.a : null, p = pokemonOf(c, lines.p?.key), stay = lines.a?.key;
    const a = keepA ? Promise.resolve(keepA) : factsOf(c).then(f => { const key = f && artistOf(f.artist, stay); return key ? key === stay && lines.a?.spot(c) >= 0 ? lines.a : lineOf('a', key, c.grp) : null; });
    return soon = { c, a, p: p === null ? Promise.resolve(null) : p === lines.p?.key && lines.p.spot(c) >= 0 ? Promise.resolve(lines.p) : lineOf('p', p, c.grp) };
  }
  // quiet: one step of the way was chosen, or the page begins.
  function arrive(c, quiet) {
    const was = now, me = ++turn, s = prepare(c, quiet ? null : axis), o = other[axis]; now = c; for (const k of quiet ? ['a', 'p'] : [o]) { lines[k] = undefined; fold[k] = 0; runs[k] = (runs[k] ?? 0) + 1; }
    if (!quiet) { if (way.at(-2)?.grp === c.grp) way.pop(); else way.push(c); if (way.length > MOST) way.shift(); keep.changed(); } words(was); trail(); save(); draw(); sharp(els[axis].get(c.grp)); tidy();
    for (const k of ['a', 'p']) s[k].then(l => { if (me !== turn || gone) return; lines[k] = l && l.spot(c) >= 0 ? l : null; side_(k); draw(); unfold(k); }, e => { if (me !== turn || gone) return; console.warn(e); lines[k] = null; side_(k, true); if (soon?.c === c) soon = null; });
    factsOf(c).then(f => { if (me === turn && !gone) $('.cross-flavor', box).textContent = f?.flavor ? `“${f.flavor}”` : ''; });
  }
  function words(was) {
    named(now.name); $('.cross-now h2', box).innerHTML = signs(now.name); $('.cross-set', box).textContent = [[now.set, now.nr ?? now.no].filter(Boolean).join(' '), now.year].join(', '); $('.cross-price', box).textContent = now.price == null ? 'No price' : usd(now.price); snug($('.cross-now h2', box)); if (was !== now) $('.cross-flavor', box).textContent = now.facts?.flavor ? `“${now.facts.flavor}”` : '';
    for (const k of ['a', 'p']) side_(k); const me = turn; if (now.img) picture(now.img).then(i => { if (i && me === turn && !gone) wash((g, w, h) => g.drawImage(i, i.width * .08, i.height * .1, i.width * .84, i.height * .5, 0, 0, w, h)); });
    for (const k of ['a', 'p']) for (const e of els[k].values()) mark(e);
  }
  // A name that has one line and doesn't fit gets narrower letters, as far as they can be read.
  const span = document.createRange(), snug = h => { h.style.fontStretch = h.style.fontSize = ''; span.selectNodeContents(h); const w = h.getBoundingClientRect().width - .2, long = () => span.getBoundingClientRect().width; /* in fractions: Firefox’s scrollWidth is rounded */ if (w < 1 || long() <= w) return; let s = parseFloat(getComputedStyle(h).fontStretch) * w / long() + 8; do { s = Math.max(56, s - 4); h.style.fontStretch = `${s.toFixed(0)}%`; } while (s > 56 && long() > w); for (let p = parseFloat(getComputedStyle(h).fontSize); long() > w && p > 10; ) h.style.fontSize = `${p = Math.max(10, Math.min(p - .5, p * w / long()))}px`; }, allSnug = () => { if (!gone) $$('h2', box).forEach(snug); };
  // What's said about a line. A card without an artist or without a Pokémon has only one, and says why.
  function side_(k, lost) {
    const b = sides[k], l = lines[k], n = l && perYear(l.list, FROM, TO), most = n && Math.max(...n), none = l === null; b.classList.toggle('none', none); b.classList.toggle('due', l === undefined); box.classList.toggle(`no-${k}`, none);
    if (l !== undefined) $('h2', b).classList.toggle('long', l?.name.length > 14), $('h2', b).innerHTML = signs(l?.name ?? (lost ? 'Didn’t load' : k === 'a' ? 'Artist unknown' : kindOf(now))), snug($('h2', b)); $('.cross-nth', b).textContent = l ? `Card ${count(l.spot(now) + 1)} of ${count(l.list.length)}` : '\u00a0';
    $$('.cross-years b', b).forEach((e, i) => { e.style.transform = `scaleY(${n?.[i] ? Math.max(.09, n[i] / most).toFixed(3) : .03})`; e.className = n && FROM + i === now.year ? 'now' : n?.[i] ? 'some' : ''; });
    const bar = $('.cross-years', b); bar.tabIndex = l ? 0 : -1; bar.setAttribute('aria-valuenow', now.year); bar.setAttribute('aria-valuetext', n ? `${now.year}, ${count(n[now.year - FROM] ?? 0)} ${n[now.year - FROM] === 1 ? 'card' : 'cards'}` : `${now.year}`); $('.cross-on', b).textContent = '';
  }
  const kindOf = c => c.tags.some(x => /energy$/.test(x)) || / Energy$/.test(c.name) ? 'Energy card' : 'Trainer card';

  // ── the way ──
  function wayName() { const a = way[0]?.name, z = way.at(-1)?.name; return a === z ? `${a}, ${new Set(way.map(c => c.id)).size} cards` : `${a} to ${z}`; }
  function trail() {
    const row = $('.cross-steps', box), ys = way.map(c => c.year), had = row.childElementCount;
    row.innerHTML = way.map((c, i) => `<button type="button" data-n="${i}" aria-label="${esc(`Back to ${c.name}, ${c.year}`)}"${i === way.length - 1 ? ' aria-current="true"' : ''}></button>`).join('');
    [...row.children].forEach((b, i) => { const c = way[i]; if (c.img) picture(c.img).then(x => { if (x && b.isConnected) { const n = x.cloneNode(); n.alt = ''; n.draggable = false; b.replaceChildren(n); } }); }); row.scrollLeft = row.scrollWidth;
    $('.cross-way span', box).textContent = `${count(way.length)} ${way.length === 1 ? 'card' : 'cards'}, ${Math.min(...ys)} to ${Math.max(...ys)}`.replace(/(\d{4}) to \1/, '$1'); if (way.length > had && had) play(row.lastElementChild, [{ scale: .4, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 360, easing: BACK });
  }
  const save = () => note({ card: now.id }, { card: now.id, way: way.map(c => c.id), kept: keep.id, same: keep.done }); keep.kept = save;
  // One step of the way, without going back over all the others.
  function jump(n) { settle(); const c = way[n]; if (!c || c === now) return; way.length = n + 1; keep.changed(); halt(); path = null; soon = null; for (const k of ['a', 'p']) { for (const e of els[k].values()) e.remove(); els[k].clear(); } axis = 'a'; t = 0; arrive(c, true); play(els.a.get(c.grp) ?? field, [{ opacity: .2 }, { opacity: 1 }], { duration: 260 }).finished.then(a => a.cancel()).catch(() => {}); }

  // ── finger and mouse ── The first few pixels decide which line it is, and it stays that one until the finger is gone.
  let hold = null, moved = false; ownSwipe(field);
  field.addEventListener('pointerdown', e => { if (e.button || hold || !e.isPrimary) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, k: null, t0: t, v: 0, last: performance.now(), out: 0 }; moved = false; });
  field.addEventListener('pointermove', e => {
    if (!hold || e.pointerId !== hold.id) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (!hold.k) { if (Math.hypot(dx, dy) < 7) return; const k = Math.abs(dx) > Math.abs(dy) ? 'a' : 'p'; if (flying && (flying.k !== k || path)) settle(); else { halt(); flying = null; } moved = true; try { field.setPointerCapture(hold.id); } catch {} take(k); hold.t0 = t; hold.k = k; hold.x = e.clientX; hold.y = e.clientY; box.classList.add('moving'); return; }
    const i = spot(axis), size = axis === 'a' ? G.x1 : G.y1, lo = -i, hi = list(axis).length - 1 - i; let x = hold.t0 - (axis === 'a' ? dx : dy) / size; if (x < lo) x = lo + (x - lo) * .3; if (x > hi) x = hi + (x - hi) * .3;
    const q = performance.now(), dt = Math.max(1, q - hold.last); hold.v = mix(hold.v, (x - t) / dt * 1000, .5); hold.last = q; t = x; draw();
  }, { passive: true });
  const up = e => { if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; box.classList.remove('moving'); if (!h.k) return; const v = performance.now() - h.last > 90 ? 0 : h.v, came = t - h.t0, to = Math.round(t + clamp(v * .16, -4.4, 4.4)); go(axis, spot(axis) + (!to && Math.abs(came) > .2 && Math.abs(t) > .2 ? Math.sign(t) : to), v); };
  field.addEventListener('pointerup', up); field.addEventListener('pointercancel', up);
  field.addEventListener('wheel', e => { e.preventDefault(); const q = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? ['a', e.deltaX] : ['p', e.deltaY]; if (hold || Math.abs(d[1]) < 8 || q - (field.wheeled ?? 0) < 240) return; field.wheeled = q; step(e.shiftKey ? 'a' : d[0], Math.sign(d[1])); }, { passive: false });
  // One further, also when it's still on its way to the last one. Where a line ends, or where there's none, the card only gives way a little.
  function step(k, by) {
    if (lines[k] === undefined) return; if (flying && (flying.k !== k || path)) settle(); if (lines[k] === undefined) return; const n = (flying ? lines[k].spot(flying.c) : spot(k)) + by;
    if (lines[k]?.list[n]) go(k, n); else if (!flying) { take(k); spring('move', 0, 0, x => { t = x; draw(); }, null, by * 2.4); }
  }
  // The years under a name: along them to any year, and there where the finger lifts.
  for (const k of ['a', 'p']) {
    const bar = $('.cross-years', sides[k]), year = e => { const r = bar.getBoundingClientRect(); return FROM + clamp(Math.floor((e.clientX - r.left) / r.width * (TO - FROM + 1)), 0, TO - FROM); }; let id = null; ownSwipe(bar);
    const aim = y => { const n = lines[k] ? perYear(lines[k].list, y, y)[0] : 0; $('.cross-on', sides[k]).textContent = y == null ? '' : `${y}: ${count(n)}`; $$('b', bar).forEach((b, i) => b.classList.toggle('aim', FROM + i === y)); };
    bar.addEventListener('pointerdown', e => { if (e.button || !lines[k]) return; id = e.pointerId; try { bar.setPointerCapture(id); } catch {} aim(year(e)); }); bar.addEventListener('pointermove', e => { if (lines[k] && (id === e.pointerId || e.pointerType === 'mouse')) aim(year(e)); });
    bar.addEventListener('pointerup', e => { if (id !== e.pointerId) return; id = null; const y = year(e); aim(null); toYear(k, y); }); for (const x of ['pointercancel', 'pointerleave']) bar.addEventListener(x, e => { if (id === e.pointerId && x === 'pointerleave') return; id = null; aim(null); });
  }
  function toYear(k, y) { settle(); if (!lines[k]) return; const n = firstOf(lines[k].list, y); if (n >= 0 && n !== spot(k)) go(k, n); }
  const place = () => placeOf(now), openIt = () => { if (here && now.id === begun.id) leave(); else location.href = place(); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('cross-card')) { if (moved) return; if (b.card === now) openIt(); else { const k = els.a.get(b.card.grp) === b ? 'a' : 'p'; go(k, lines[k]?.spot(b.card) ?? 0); } } else if (b.dataset.n) jump(+b.dataset.n); });
  function key(e) {
    const m = { ArrowLeft: ['a', -1], ArrowRight: ['a', 1], ArrowUp: ['p', -1], ArrowDown: ['p', 1] }[e.key]; if (!m) return false; const bar = e.target.closest?.('.cross-years');
    if (bar) { const k = bar.closest('.cross-a') ? 'a' : 'p', by = m[1] * (m[0] === 'a' ? 1 : -1), n = lines[k] && perYear(lines[k].list, FROM, TO); if (n) for (let i = now.year - FROM + by; i >= 0 && i < n.length; i += by) if (n[i]) { toYear(k, FROM + i); break; } return true; }
    step(...m); return true;
  }

  // ── it begins ── The opened card flies to the crossing, and the others come out from behind it.
  if (state?.card && state.card !== now.id) now = (await fewCards([state.card]))[0] ?? now; way = [now]; measure();
  const old = [state?.way].flat().filter(x => typeof x === 'string' && /^\d+(-\w+)?$/.test(x)).slice(-MOST); keep.id = typeof state?.kept === 'string' ? state.kept : null;
  arrive(now, true); const mid = els.a.get(now.grp); if (from && mid && !calm.matches) { mid.animate([{ transform: `translate(${from.left}px,${from.top}px) scale(${from.width / G.w})` }, { transform: mid.style.transform }], { duration: 560, easing: 'cubic-bezier(.3,.1,.1,1)' }); play($('.over-back', box), [{ opacity: 0 }, { opacity: 1 }], { duration: 420 }); for (const x of $$('.cross-now,.cross-line,.cross-way,.cross-wires', box)) play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 200 }).finished.then(a => a.cancel()).catch(() => {}); }
  mid?.focus({ preventScroll: true });
  if (old.length > 1) fewCards(old).then(l => { const by = new Map(l.map(c => [c.id, c])), was = old.map(id => by.get(id)).filter(Boolean); if (gone || way.length > 1 || was.at(-1)?.grp !== now.grp) return; way = [...was.slice(0, -1), now]; trail(); save(); keep.changed(state.same === true); }).catch(e => console.warn(e));
  document.fonts?.addEventListener?.('loadingdone', allSnug); const eye = new ResizeObserver(() => { measure(); allSnug(); $('.cross-steps', box).scrollLeft = 1e5; }); eye.observe(box);
  return {
    key, place, show() {}, end() { gone = true; eye.disconnect(); document.fonts?.removeEventListener?.('loadingdone', allSnug); },
    // Back or X: the lines fold in, and if it's still the card that was open it flies back to its place there.
    async close(rect) {
      settle(); halt(); const e = els[axis].get(now.grp), home = rect && now.id === begun.id, o = { duration: 330, easing: 'cubic-bezier(.4,0,.2,1)' }; for (const k of ['a', 'p']) spring(k, fold[k], 0, x => { fold[k] = x; draw(); });
      for (const x of $$('.over-back,.over-x,.cross-now,.cross-line,.cross-way,.cross-wires', box)) play(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', delay: x.matches('.over-back') ? 70 : 0 });
      if (e) await play(e, home ? [{ transform: e.style.transform }, { transform: `translate(${rect.left}px,${rect.top}px) scale(${rect.width / G.w})` }] : [{ transform: e.style.transform, opacity: 1 }, { transform: `${e.style.transform} scale(.7)`, opacity: 0 }], o).finished;
    },
  };
}
