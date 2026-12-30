// "From card to card": the way from the first card to the last. Four or five of the twelve cards on the table lie in between. Two neighbors share the artist, the set or the Pokémon.
// puzzle: { k: what each two neighbors share (a the artist, s the set, p the Pokémon, x the artist or the set), cards: [fourteen ids, the first and the last card outside], by, set, p: [artist, set and Pokémon of each], way: [which cards lead there] }. How a day is made: build/games-hop-make.js.
import { $, $$, calm, clamp, esc, play, signs, store, wait } from '../app/base.js';
import { SIGN } from './hopsigns.js';
import { RATIO, table } from './table.js';

const TRIES = 4, WIDE = 900, FIELD = { a: 'by', s: 'set', p: 'p' }, LEGEND = { a: 'Same Artist', s: 'Same Set', p: 'Same Pokémon', x: 'Artist or Set' }, FEW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const tried = n => `${n} ${n === 1 ? 'try' : 'tries'}`;
export const score = p => p ? tried(TRIES + 1 - p) : '–';
export const how = `<p>The first and the last card are given. You pick the ones in between from the twelve on the table. Exactly one way works.</p>
  <ul class="hop-signs"><li>${SIGN.a}<span>Both cards were drawn by the same artist.</span></li><li>${SIGN.s}<span>Both are from the same set.</span></li><li>${SIGN.p}<span>Both show the same Pokémon. Mr. Mime ex counts as Mr. Mime, and an Alolan Marowak as a Marowak.</span></li><li>${SIGN.x}<span>Same artist or same set. It doesn’t say which.</span></li></ul>
  <p>The bottom of each card is covered, because the artist and the set are printed there. A check uncovers the cards you’ve laid down. You have four checks.</p>
  <p>Tap a link to read what two cards have in common, or why it’s wrong.</p>
  <p>Tap a card to lay it down and tap it again to take it back, or drag it. Hold it, or rest the mouse on it, to see it large. With the keyboard: arrows, Enter, and L for large.</p>
  <p>Monday’s is the easiest, Sunday’s the hardest.</p>`;

export const share = (d, i, j, k) => k === 'x' ? d.by[i] === d.by[j] || d.set[i] === d.set[j] : d[FIELD[k]][i] === d[FIELD[k]][j];
// Which links of a try were right.
export const linksOf = (laid, d) => { const w = [0, ...laid, d.cards.length - 1]; return [...d.k].map((k, i) => share(d, w[i], w[i + 1], k)); };
// What was saved, or a new game. Only what can be true: cards of the table, each once, and no try after the right one.
export function stateOf(kept, d) {
  const n = d.k.length - 1, last = d.cards.length - 1, fits = i => Number.isInteger(i) && i > 0 && i < last, tries = []; let done = '';
  for (const t of Array.isArray(kept?.t) ? kept.t : []) { if (done || !Array.isArray(t) || t.length !== n || !t.every(fits) || new Set(t).size < n) break; tries.push([...t]); done = linksOf(t, d).every(Boolean) ? 'won' : tries.length === TRIES ? 'lost' : ''; }
  const seen = new Set(), l = Array.isArray(kept?.l) ? kept.l : [], laid = done ? [...d.way] : Array.from({ length: n }, (_, i) => { if (!fits(l[i]) || seen.has(l[i])) return null; seen.add(l[i]); return l[i]; }); return { laid, tries, done };
}
// How it went, for the record and for a chat.
export function resultOf({ tries, done }, d) {
  const won = done === 'won', n = tries.length; return { points: won ? TRIES + 1 - n : 0, tries: n, won, title: won ? tried(n) : 'Not Found', line: won ? `Found in ${tried(n)}` : `${linksOf(tries.at(-1), d).filter(Boolean).length} of ${d.k.length} right after ${tried(n)}`, row: tries.map(t => linksOf(t, d).map(x => x ? '🟩' : '🟥').join('')).join('\n') };
}

// Two sparkles, filled with the foil's colors while it's on. A line goes through them when it's off.
const SPARK = '<svg viewBox="0 0 24 24" width="27" height="27" aria-hidden="true"><defs><mask id="hop-cut"><path fill="#fff" d="M0 0h24v24H0z"/><path stroke="#000" stroke-width="5.500" d="M3 21 21 3"/></mask><linearGradient id="hop-foil" x2="1" y2="1"><stop stop-color="#ff9fcb"/><stop offset=".4" stop-color="#ffe27a"/><stop offset=".7" stop-color="#8deeff"/><stop offset="1" stop-color="#b79bff"/></linearGradient></defs><path class="star" d="M10 4.500c.9 4.600 2.400 6.100 7 7-4.600.9-6.100 2.400-7 7-.9-4.600-2.400-6.100-7-7 4.600-.9 6.100-2.400 7-7zM18.500 14.500c.4 2 1 2.600 3 3-2 .4-2.600 1-3 3-.4-2-1-2.600-3-3 2-.4 2.600-1 3-3z"/><path class="off" d="M4.500 19.500 19.500 4.500"/></svg>';

export function start(root, env) {
  const D = env.puzzle, K = [...D.k], n = K.length - 1, LAST = D.cards.length - 1, list = D.cards.map((id, i) => ({ ...(env.card(id) ?? { id, name: D.p[i], no: '', d: 0 }), by: D.by[i], set: D.set[i], p: D.p[i] })), name = c => signs(c.name), s = stateOf(env.kept, D);
  const shines = list.filter(c => c.area && c.area.kind !== 'none'), plain = () => store.get('hop-plain', false) === true;
  const open = new Set(s.done ? list.keys() : [0, LAST, ...s.tries.flat()]), kinds = [...new Set(K)].sort((a, b) => 'aspx'.indexOf(a) - 'aspx'.indexOf(b)); let G = null, busy = false, turning = false, gone = false, active = Math.max(0, s.laid.indexOf(null));
  root.innerHTML = `<p class="hop-say" aria-live="polite"></p><div class="hop-legend">${kinds.map(k => `<span>${SIGN[k]}${LEGEND[k]}</span>`).join('')}</div><div class="hop-links">${K.map((k, i) => `<button type="button" class="hop-link" data-l="${i}">${SIGN[k]}</button>`).join('')}</div><div class="hop-slots">${s.laid.map((_, i) => `<button type="button" class="hop-slot" data-s="${i}" aria-label="Place ${i + 1}"></button>`).join('')}</div>
    <div class="hop-go"><p class="hop-left"></p>${shines.length ? `<button type="button" class="soft hop-shine">${SPARK}<span>Holo Effects</span></button>` : ''}<button type="button" class="big hop-check">Check</button></div><section class="hop-end" aria-label="Your result" hidden></section>`;
  const links = $('.hop-links', root), slots = $('.hop-slots', root), check = $('.hop-check', root), end = $('.hop-end', root), says = $('.hop-say', root), free = $('.hop-left', root), legend = $('.hop-legend', root);
  // In a wide window there's a line for words above the table. On a phone there isn't, so what a link says stands beside it for a moment.
  let quiet = 0; const hush = () => { clearTimeout(quiet); says.classList.remove('near'); says.style.cssText = ''; };
  const say = (html, by) => { hush(); if (by !== undefined && !G.wide) { says.innerHTML = html; says.classList.add('near'); const q = G.links[by], b = says.offsetWidth; says.style.cssText = `left:${clamp(q.x - b / 2, 12, root.clientWidth - b - 12).toFixed(0)}px;top:${(q.y + 18).toFixed(0)}px`; play(says, [{ opacity: 0, scale: '.9' }, { opacity: 1, scale: '1' }], { duration: 160, fill: 'none' }); quiet = setTimeout(hush, 1800 + says.textContent.length * 45); return; } if (says.innerHTML === html) return; says.innerHTML = html; play(says, [{ opacity: .25 }, { opacity: 1 }], { duration: 260, fill: 'none' }); }, save = () => env.keep({ l: s.laid.map(i => i ?? 0), t: s.tries }, s.done && resultOf(s, D));
  const place = i => s.laid.indexOf(i), way = () => [0, ...s.laid, LAST]; env.backdrop(list[LAST]);
  // The covered bottom: artist and set are printed there. From mid 2003 to early 2007 the artist stood under the picture, so that spot is blurred.
  const cover = c => { const el = document.createElement('span'); el.className = 'hop-band'; el.innerHTML = `<b>${esc(c.by)}</b><small>${esc(c.set)}</small>`; return el; };
  const picture = (c, size) => { const el = env.picture(c, size); if (c.d >= 200307 && c.d < 200705) { const i = document.createElement('i'); i.className = 'hop-under'; el.append(i); env.image(c, 'small').then(p => { if (!p) return; const same = new Image(); same.alt = ''; same.draggable = false; same.src = p.src; i.append(same); }); } return el; };
  // Its foil lies under both, so nothing that's covered shines through. The frame stops them all when the game goes.
  const lit = new Map(); let large = null; const shine = (el, c) => !plain() && shines.includes(c) ? env.foil(el, c) : null;
  const T = table(root, {
    make: c => { const el = picture(c); lit.set(el, { c, foil: shine(el, c) }); return [el, cover(c)]; },
    big: i => { const el = document.createElement('div'), fine = picture(list[i], 'large'); el.className = `hop-large${open.has(i) ? ' open' : ''}`; fine.classList.add('fine'); large?.stop(); large = shine(fine, list[i]); el.append(picture(list[i]), fine, cover(list[i])); return el; }, // the small picture stands there at once
    tap: i => { if (busy || s.done || i === 0 || i === LAST) return; const at = place(i); if (at >= 0) { s.laid[at] = null; active = at; } else put(i, s.laid[active] === null ? active : s.laid.indexOf(null)); save(); draw(); },
    drop: { can: i => !busy && !s.done && i > 0 && i < LAST, at: (i, x, y) => { y -= (G.w * RATIO - G.h) / 2; let best = -1, near = 1e9; G.slots.forEach((p, k) => { const d = Math.hypot(p.x + G.w / 2 - x, p.y + G.h / 2 - y); if (d < near) { near = d; best = k; } }); const from = place(i); if (near < G.w * .85) { const there = s.laid[best]; if (from >= 0) s.laid[from] = there; s.laid[best] = i; } else if (from >= 0) s.laid[from] = null; next(); save(); draw(); } },
  });
  const next = () => { const e = s.laid.indexOf(null); if (s.laid[active] !== null && e >= 0) active = e; };
  function put(i, at) { if (at < 0) { const full = 'Every place is taken. Tap a card on the way to take it back.'; if (G.wide) say(full); else env.say(full); return; } s.laid[at] = i; next(); }

  // ── where everything lies ── In a wide window the table is at the right, and the way goes right for artist and set and down for the Pokémon, so its lower left corner is free for what the signs mean.
  // On a phone the way is two rows on the columns of the table, the second one from right to left. Its free places show the tries. There all cards are cut off below, where artist and set would be printed. A phone on its side has the two rows beside the table.
  function measure() {
    const W = root.clientWidth, H = root.clientHeight, wide = W >= WIDE && H >= 480 && H < W * .9; if (!W || !H) return; root.classList.toggle('hop-wide', wide); hush(); let w, h, tw, th, tx, ty, tg, right, ways, joints;
    if (wide) {
      root.classList.remove('hop-side');
      let x = 0, y = 0; const grid = [[0, 0]]; for (const k of K) { k === 'p' ? y++ : x++; grid.push([x, y]); } const cols = x + 1, rows = y + 1, grow = Math.max(1, Math.min(W / 1440, H / 800)), gap = 34; tg = 10; tw = Math.min((Math.min(530 * grow, W * .4) - 3 * tg) / 4, (H - 162 - 2 * tg) / 3 / RATIO); th = tw * RATIO; right = tw * 4 + tg * 3; tx = W - 24 - right; ty = 76;
      const bw = tx - 24 - 44; w = Math.min(150 * grow, (bw - (cols - 1) * gap) / cols, (H - 48 - (rows - 1) * gap) / rows / RATIO); h = w * RATIO; const bx = 24 + (bw - cols * w - (cols - 1) * gap) / 2, by = (H - rows * h - (rows - 1) * gap) / 2, last = Math.min(...grid.filter(q => q[1] === rows - 1).map(q => q[0]));
      ways = grid.map(([x, y]) => ({ x: bx + x * (w + gap), y: by + y * (h + gap) })); joints = K.map((k, i) => k === 'p' ? { x: ways[i].x + w / 2, y: ways[i].y + h + gap / 2 } : { x: ways[i].x + w + gap / 2, y: ways[i].y + h / 2 }); legend.style.cssText = `left:${ways[0].x.toFixed(1)}px;top:${ways.at(-1).y.toFixed(1)}px;width:${(last * (w + gap) - gap).toFixed(1)}px;height:${h.toFixed(1)}px`; free.style.cssText = '';
    } else {
      const side = W >= 640 && H < W * .8, down = 28, low = 70; let top = 6, wx; tg = 8;
      if (side) { const mid = 24, room = H - top - low - 2 * tg; tw = Math.min((W - 24 - mid - 6 * tg) / 8, room / 3 / .88); th = Math.min(tw * 1.2, room / 3); right = 4 * tw + 3 * tg; const k = clamp(Math.min((W - 24 - mid - right - 3 * tg) / 4 / tw, (H - 20 - down) / 2 / th), 1, 1.5); w = tw * k; h = th * k; wx = (W - right - mid - 4 * w - 3 * tg) / 2; tx = wx + 4 * w + 3 * tg + mid; ty = top; top = (H - 2 * h - down) / 2; }
      else { const split = 14, room = H - top - down - split - 2 * tg - low; w = tw = Math.min((W - 24 - 3 * tg) / 4, room / 5 / 1.08); h = th = Math.min(w * 1.2, room / 5); const over = (room - 5 * h) / 4; top += over; right = 4 * w + 3 * tg; tx = wx = (W - right) / 2; ty = top + 2 * h + down + split + over * 1.4; }
      ways = [0, ...K].map((_, i) => i < 4 ? { x: wx + i * (w + tg), y: top } : { x: wx + (7 - i) * (w + tg), y: top + h + down }); const high = Math.min(h / 2, h - (clamp(tw * .103, 11, 16) * 3.84 + 10) * w / tw - 13); /* the signs stand above three lines of names */ joints = K.map((_, i) => i === 3 ? { x: ways[3].x + w / 2, y: top + h + down / 2 } : { x: Math.max(ways[i].x, ways[i + 1].x) - tg / 2, y: ways[i].y + high }); legend.style.cssText = ''; root.classList.toggle('hop-side', side); free.style.cssText = `left:${wx.toFixed(1)}px;top:${ways[4].y.toFixed(1)}px;width:${(ways.at(-1).x - wx - tg).toFixed(1)}px;height:${h.toFixed(1)}px`;
    }
    G = { wide, w, h, tw, ways, links: joints, slots: ways.slice(1, -1), table: list.slice(1, -1).map((_, i) => ({ x: tx + i % 4 * (tw + tg), y: ty + Math.floor(i / 4) * (th + tg) })) }; for (const [k, v] of [['--w', tw], ['--h', th], ['--sw', w], ['--sh', h], ['--right', right], ['--tx', tx]]) root.style.setProperty(k, `${v.toFixed(1)}px`);
  }
  // What lies under the result can't be reached with the keyboard either.
  const covered = () => { const r = end.hidden ? null : end.getBoundingClientRect(); for (const e of [...T.els, ...links.children]) { const c = r && e.getBoundingClientRect(), x = c && c.left + c.width / 2, y = c && c.top + c.height / 2; e.inert = !!r && x > r.left && x < r.right && y > r.top && y < r.bottom; } };
  // A name that's too long for its card gets its letters closer together, and where that isn't enough a second line. Never smaller ones: on a phone they'd be too small to read.
  const names = () => { const l = $$('.t-card .hop-band :is(b,small)', root); for (const e of l) { e.style.letterSpacing = e.style.whiteSpace = ''; } const q = document.createRange(), wide = e => { q.selectNodeContents(e); return q.getBoundingClientRect().width / (e.getBoundingClientRect().width / e.offsetWidth || 1); }; l.filter(e => e.clientWidth && wide(e) > e.clientWidth).forEach(e => { let by = 0; while (wide(e) > e.clientWidth && by < .45) e.style.letterSpacing = `${-(by += .15)}px`; if (wide(e) > e.clientWidth) { e.style.letterSpacing = ''; e.style.whiteSpace = 'normal'; } }); };
  const fit = () => { root.classList.add('hop-still'); measure(); draw(); names(); covered(); requestAnimationFrame(() => root.classList.remove('hop-still')); };
  // yes, no, or nothing while nobody can know: two cards of the same Pokémon are plain to see, the rest only once both are uncovered.
  const link = i => { const w = way(), a = w[i], b = w[i + 1]; if (a === null || b === null || K[i] !== 'p' && !(open.has(a) && open.has(b))) return ''; return share(D, a, b, K[i]) ? 'yes' : 'no'; };
  const rightOf = () => { const r = linksOf(s.tries.at(-1), D); return [r.filter(Boolean).length, r.length]; };
  function draw() {
    if (!G) return; const put = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
    T.els.forEach((e, i) => { const c = list[i], p = place(i), end1 = i === 0 || i === LAST, q = i === 0 ? G.ways[0] : end1 ? G.ways.at(-1) : p >= 0 ? G.slots[p] : G.table[i - 1]; T.at(e, q.x, q.y, end1 || p >= 0 ? G.w / G.tw : 1, p >= 0 ? 3 : 2);
      e.classList.toggle('open', open.has(i)); e.classList.toggle('hop-off', !!s.done && !turning && p < 0 && !end1); e.setAttribute('aria-label', `${c.name}${open.has(i) ? `, drawn by ${c.by}, from ${c.set}` : ''}${i === 0 ? ', the first card' : i === LAST ? ', the last card' : p >= 0 ? `, in place ${p + 1}` : ''}`); });
    $$('.hop-slot', slots).forEach((e, i) => { put(e, G.slots[i].x, G.slots[i].y); e.classList.toggle('on', !s.done && active === i && s.laid[i] === null); e.classList.toggle('laid', s.laid[i] !== null); });
    $$('.hop-link', links).forEach((e, i) => { const st = link(i); put(e, G.links[i].x, G.links[i].y); e.classList.toggle('yes', st === 'yes'); e.classList.toggle('no', st === 'no'); e.setAttribute('aria-label', `${LEGEND[K[i]]}${st === 'yes' ? ', right' : st === 'no' ? ', wrong' : ''}`); });
    const left = TRIES - s.tries.length, over = s.done && !turning, lack = s.laid.filter(i => i === null).length; free.innerHTML = over ? `<b>${s.done === 'won' ? `Found in ${tried(s.tries.length)}` : 'This would have been the way.'}</b>` : `${s.tries.length && !turning ? `<b>${rightOf().join(' of ')} right</b>` : ''}<span class="hop-dots" aria-hidden="true">${Array.from({ length: TRIES }, (_, i) => `<i class="${i < s.tries.length ? 'gone' : ''}"></i>`).join('')}</span><span>${tried(left)} left</span>`;
    check.textContent = over ? 'Your result' : lack && !G.wide ? `${lack} missing` : 'Check'; check.disabled = busy || !s.done && !!lack;
  }
  const why = i => { const w = way(), k = K[i], st = link(i), a = list[w[i]], b = list[w[i + 1]]; if (!st) return G.wide ? { a: 'These two have to be by the same artist.', s: 'These two have to be from the same set.', p: 'These two have to be the same Pokémon.', x: 'These two share the artist or the set. It doesn’t say which.' }[k] : LEGEND[k]; const same = st === 'yes', art = a.by === b.by;
    if (k === 'p') return same ? `Both are ${esc(a.p)}.` : `${name(a)} and ${name(b)} aren’t the same Pokémon.`; if (same) return k === 'a' || k === 'x' && art ? `Both were drawn by ${esc(a.by)}.` : `Both are from ${esc(a.set)}.`;
    return k === 'a' ? `${name(a)} is by ${esc(a.by)}, ${name(b)} by ${esc(b.by)}.` : k === 's' ? `${name(a)} is from ${esc(a.set)}, ${name(b)} from ${esc(b.set)}.` : `${name(a)}: ${esc(a.by)}, ${esc(a.set)}. ${name(b)}: ${esc(b.by)}, ${esc(b.set)}.`; };
  const told = () => { const [y, all] = rightOf(); return `${y} of ${all} links ${y === 1 ? 'is' : 'are'} right.`; }, over = () => s.done === 'won' ? `From ${name(list[0])} to ${name(list[LAST])} in ${tried(s.tries.length)}.` : 'This would have been the way.';

  async function test() {
    const w = way(); hush(); busy = turning = true; T.unlook(); s.tries.push([...s.laid]); s.done = linksOf(s.laid, D).every(Boolean) ? 'won' : s.tries.length === TRIES ? 'lost' : ''; save(); // saved at once, whatever happens to the page while the cards turn over
    // One card after the other gets uncovered, and the link before it answers.
    for (let i = 1; i < w.length; i++) { open.add(w[i]); draw(); play(links.children[i - 1], [{ scale: .6 }, { scale: 1.35, offset: .5 }, { scale: 1 }], { duration: 340, fill: 'none' }); await wait(190); if (gone) return; }
    turning = false; draw();
    if (s.done === 'won') { say(over()); await wait(260); for (const i of w) { if (gone) return; T.els[i].animate([{ scale: 1 }, { scale: 1.09 }, { scale: 1 }], { duration: calm.matches ? 0 : 420, easing: 'ease-in-out' }); await wait(90); } await wait(380); }
    else if (s.done) { say(over()); await wait(1100); if (gone) return; s.laid = [...D.way]; list.forEach((_, i) => open.add(i)); draw(); await wait(1500); } else say(told());
    if (gone) return; busy = false; if (s.done) list.forEach((_, i) => open.add(i)); draw(); if (s.done) finish();
  }
  // The cards that were true and still led nowhere: more by the same artists, more from the same sets.
  const also = () => { const w = way(), rest = [...list.keys()].filter(i => !w.includes(i)), out = [], seen = new Set(), names = l => { const n = [...new Set(l.map(i => name(list[i])))]; return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)} are` : `${n[0]} is`; }; K.forEach((_, i) => { for (const [q, word] of [['by', 'by'], ['set', 'from']]) { const x = D[q][w[i]]; if (x !== D[q][w[i + 1]] || seen.has(x)) continue; seen.add(x); const l = rest.filter(c => D[q][c] === x); if (l.length) out.push(`${names(l)} ${word} ${esc(x)} too.`); } }); return out.length ? `<p class="hop-also">${out.slice(0, 2).join(' ')}</p>` : ''; };
  async function finish(quiet) {
    const w = way().map(i => list[i]), r = resultOf(s, D);
    end.innerHTML = `<div class="hop-top"><button type="button" class="x" aria-label="Back to the cards"></button><b class="foil">${r.title}</b></div><ol>${K.map((k, i) => { const a = w[i], b = w[i + 1], q = k === 'x' ? (a.by === b.by ? 'a' : 's') : k; return `<li>${SIGN[q]}<b>${esc(a[FIELD[q]])}</b><small>${q === 'p' ? `${esc(a.set)}, ${esc(b.set)}` : `${name(a)}, ${name(b)}`}</small></li>`; }).join('')}</ol>${also()}<div class="hop-chat"><pre></pre></div><div class="hop-row"></div>`;
    await env.done({ ...r, into: $('.hop-row', end) }); if (gone) return; $('.hop-chat pre', end).textContent = $('.g-end', end)?.words ?? ''; end.hidden = false; covered(); if (quiet) return; play(end, [{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 480, fill: 'backwards' }); $('[data-do=share]', end)?.focus({ preventScroll: true });
  }
  end.addEventListener('click', e => { if (e.target.closest('.x')) { end.hidden = true; covered(); check.focus({ preventScroll: true }); } });
  check.addEventListener('click', () => { if (busy) return; if (s.done) { end.hidden = !end.hidden; covered(); } else test(); });
  const holo = $('.hop-shine', root), switched = () => holo?.setAttribute('aria-pressed', !plain()); switched();
  holo?.addEventListener('click', () => { store.set('hop-plain', !plain()); switched(); T.unlook(); large?.stop(); large = null; for (const [el, l] of lit) { l.foil?.stop(); l.foil = shine(el, l.c); } if (!G.wide) env.say(`Holo effects ${plain() ? 'off' : 'on'}`); });
  links.addEventListener('click', e => { const b = e.target.closest('.hop-link'); if (b && !busy) say(why(+b.dataset.l), +b.dataset.l); });
  slots.addEventListener('click', e => { const b = e.target.closest('.hop-slot'); if (b && !busy && !s.done) { active = +b.dataset.s; draw(); } });
  root.addEventListener('pointerdown', hush); T.deal(list); for (const i of [0, LAST]) T.els[i].classList.add('hop-end1');
  fit(); say(s.done ? over() : s.tries.length ? told() : `Get from ${name(list[0])} to ${name(list[LAST])}. ${FEW[n]} cards are missing.`);
  document.fonts?.ready.then(() => { if (!gone) names(); }); T.enter(); if (s.done) finish(true); const eye = new ResizeObserver(() => fit()); eye.observe(root);
  return { stop() { gone = true; hush(); eye.disconnect(); T.stop(); } };
}
