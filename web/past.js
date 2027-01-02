// Prices over time: the line in a card's details and the one for a whole collection. Loaded only when one of them is about to show.
// The figures at the top also run in Node, for the build and the tests. How the files are made: build/past.js.
import { getFile, lazy, style } from './get.js';

const DAY = 864e5, at = day => Date.parse(`${day}T12:00Z`), between = (a, b) => Math.round((at(b) - at(a)) / DAY);

// ── reading ── A row has the first price in cents and then the changes. Nothing: the same as before. x: no price that day.
export const valuesOf = row => { let v = 0; return row.split(',').map(d => d === 'x' ? null : v += +d); };
// The rows of a file for the ids asked for. file: { days, of: "id row\nid row…" }
export function rowsOf(file, ids) {
  const out = new Map(); if (!file.of) return out;
  for (const line of file.of.split('\n')) { const i = line.indexOf(' '), id = line.slice(0, i); if (ids.has(id)) out.set(id, valuesOf(line.slice(i + 1))); }
  return out;
}

// ── figures ── A point is { day, v }, v in cents, or null for a day without a price.
// As the app shows a card's price: whole dollars from $1,000 on.
export const WHOLE = 100_000, cents = dollars => dollars * 100 < WHOLE ? Math.round(dollars * 100) : Math.round(dollars) * 100;
// A card's whole line. Today's price is its end; a card without one ends where its last price was.
export function lineOf({ days, values, today, price }) {
  const points = days.map((day, i) => ({ day, v: values?.[i] ?? null })).filter(p => p.day < today);
  if (price > 0) points.push({ day: today, v: cents(price) });
  while (points.length && points[0].v === null) points.shift();
  while (points.length && points.at(-1).v === null) points.pop();
  return points;
}
// [key, on the button, days, in words]
export const SPANS = [['week', '1W', 7, 'One week'], ['month', '1M', 30, 'One month'], ['quarter', '3M', 91, 'Three months'], ['half', '6M', 182, 'Six months'], ['year', '1Y', 365, 'One year'], ['all', 'All', Infinity, 'Everything']];
// Each one is offered once there are prices from that far back, so a new card starts with a week. Everything: when that's more than the longest of them.
export function spansFor(days) { const l = SPANS.filter(([, , n]) => n <= days), longest = l.at(-1)?.[2] ?? 0; return !l.length || days > longest + 10 ? [...l, SPANS.at(-1)] : l; }
// From the day closest to the start of the span on.
export function cut(points, days) {
  if (!points.length || days === Infinity) return points;
  const start = at(points.at(-1).day) - days * DAY; let from = 0;
  points.forEach((p, i) => { if (p.v !== null && Math.abs(at(p.day) - start) < Math.abs(at(points[from].day) - start)) from = i; });
  return points.slice(from);
}
export function figures(points) {
  const real = points.filter(p => p.v !== null), first = real[0], last = real.at(-1), high = real.reduce((a, p) => p.v > a.v ? p : a, last), low = real.reduce((a, p) => p.v < a.v ? p : a, last);
  return { first, last, high, low, change: last.v - first.v, share: (last.v - first.v) / first.v };
}
// What a list of cards would have been worth. list: [{ id, price }]. files: from data/past/, in any order.
// Only the cards that had a price on the first day count, all the way: a card that came out later isn't a rise. In between, a week without a price has the last one before it.
export function worthOf({ list, files, days: span, today }) {
  const priced = list.filter(c => c.price > 0), ids = new Set(priced.map(c => c.id)), days = [...new Set(files.flatMap(f => f.days))].filter(d => d < today).sort(), column = new Map(days.map((d, i) => [d, i]));
  const rows = new Map(); for (const f of files) for (const [id, values] of rowsOf(f, ids)) { const row = rows.get(id) ?? rows.set(id, Array(days.length).fill(null)).get(id); values.forEach((v, i) => { const k = column.get(f.days[i]); if (v !== null && k !== undefined) row[k] = v; }); }
  const start = at(today) - span * DAY; let from = 0; if (span !== Infinity) days.forEach((d, i) => { if (Math.abs(at(d) - start) < Math.abs(at(days[from]) - start)) from = i; });
  const sums = Array(Math.max(0, days.length - from)).fill(0); let end = 0, counted = 0;
  for (const { id, price } of priced) {
    const row = rows.get(id); if (!row) continue;
    let last = null; for (let i = 0; i <= from && i < row.length; i++) last = row[i] ?? last;
    if (last === null) continue;
    for (let i = from; i < row.length; i++) { last = row[i] ?? last; sums[i - from] += last; }
    end += price * 100; counted++;
  }
  return { counted, of: list.length, points: counted ? [...sums.map((v, i) => ({ day: days[from + i], v })), { day: today, v: Math.round(end) }] : [] };
}

// Round numbers for the scale, in cents, with room above and below. It starts at zero when the line gets near it. A price that hardly moves stays a calm line.
export function scaleOf(low, high) {
  const range = Math.max(high - low, high * .1, 3), spare = range - (high - low); let bottom = low - spare / 2 - range * .2, top = high + spare / 2 + range * .06;
  if (bottom < high * .25) bottom = 0;
  const rough = (top - bottom) / 4, ten = 10 ** Math.floor(Math.log10(rough)), step = Math.max(top >= 10_000 ? 100 : 1, [1, 2, 2.5, 5, 10].map(n => n * ten).find(n => n >= rough && Number.isInteger(n)) ?? Math.ceil(rough));
  const min = Math.max(0, Math.floor(bottom / step) * step), ticks = []; for (let v = min; v <= top; v += step) ticks.push(v);
  return { min, max: top, step, ticks };
}
// How far down the scale's lowest line is: at the bottom, or as much higher as the word under the lowest price needs. share: how far down the scale that price is, 0 to 1.
export const footOf = (share, top, bottom, room = 22) => Math.min(bottom, top + (bottom - room - top) / (share || 1));
const say = (d, o) => new Date(at(d)).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
export const dated = (day, today) => say(day, { month: 'short', day: 'numeric', ...(day.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) });
export const money = (c, whole = c >= WHOLE) => (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
const short = (c, { max, step }) => max < 1e6 ? (c / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: step % 100 ? 2 : 0, maximumFractionDigits: step % 100 ? 2 : 0 }) : `$${+(c / 1e5).toFixed(step % 1e5 ? step % 1e4 ? 2 : 1 : 0)}K`;
// Plain change, without a word on whether that's good.
export function changed({ first, last, change, share }, today, from = WHOLE) {
  const since = `since ${dated(first.day, today)}`, part = Math.abs(share) * 100;
  return change === 0 ? `The same as on ${dated(first.day, today)}` : `${change > 0 ? 'Up' : 'Down'} ${money(Math.abs(change), Math.min(first.v, last.v) >= from)} (${part < .1 ? 'under 0.1' : part < 10 ? +part.toFixed(1) : Math.round(part).toLocaleString('en-US')}%) ${since}`;
}
// Dates under the line, not closer together than there's room for: its own days if they're few, else months. all: the line's days. x: day → pixels
export function datesFor(all, x, room = 58, end = room) { // end: as much is left free before the last day, which has its own words
  const first = all[0], last = all.at(-1), days = between(first, last), out = [], few = days <= 50;
  if (few) out.push(...all.map(d => [d, say(d, { month: 'short', day: 'numeric' })]));
  else { const months = [1, 2, 3, 6, 12].find(m => (x(last) - x(first)) / (days / 30.4) * m >= room) ?? 12; for (let [y, m] = first.split('-').map(Number); ;) { m++; if (m > 12) { m = 1; y++; } const d = `${y}-${String(m).padStart(2, '0')}-01`; if (d > last) break; if ((m - 1) % months === 0) out.push([d, m === 1 ? String(y) : say(d, { month: 'short' })]); } }
  const kept = []; for (const o of out) if (x(o[0]) <= x(last) - end && (few || x(o[0]) >= x(first) + 14) && (!kept.length || x(o[0]) - x(kept.at(-1)[0]) >= room)) kept.push(o);
  return kept;
}

// ── drawing ──
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const draw = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let css; const styled = () => css ??= style(new URL('./past.css', import.meta.url)).catch(e => { css = null; throw e; });
const files = new Map(), load = url => { if (!files.has(url)) files.set(url, getFile(url, r => r.json()).catch(e => { files.delete(url); throw e; })); return files.get(url); };
let span = 'half', count = 0; // the span someone chose stays for the next card

// box: where it goes. what: its name for a screen reader. title: a heading, if it needs one. today: the prices' day. length: how many days there are.
// from: the amount from which on cents don't matter. get(days) → { points, note }, or a promise of it. Returns { again() }, for when the figures have changed.
function chart(box, { title, what, today, length, from = WHOLE, get }) {
  const say = make('p', 'say'), plot = make('div', 'plot'), note = make('p', 'note'), back = draw('svg', { class: 'grid', 'aria-hidden': 'true' }), front = draw('svg', { class: 'line', 'aria-hidden': 'true' }), end = make('i', 'end'), tip = make('div', 'tip'), hair = make('i', 'hair'), spot = make('i', 'spot'), id = `past-${++count}`;
  const spans = spansFor(length), pick = make('div', 'spans'), head = make('div', 'head'); head.append(title ? make('h3', '', title) : say, ...(spans[0][2] < Infinity ? [pick] : []));
  pick.style.setProperty('--n', spans.length); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'How far back');
  for (const [key, word, , long] of spans) { const b = make('button', '', word); b.type = 'button'; b.dataset.span = key; b.title = long; b.setAttribute('aria-label', long); pick.append(b); }
  for (const x of [hair, spot, tip]) x.hidden = true;
  plot.append(back, front, end, hair, spot, tip); plot.tabIndex = 0; for (const [k, v] of Object.entries({ role: 'slider', 'aria-label': what, 'aria-valuemin': 0 })) plot.setAttribute(k, v);
  box.replaceChildren(head, ...(title ? [say] : []), plot, note);

  let points = [], real = [], spots = [], on = -1, width = 0, ask = 0;
  const chosen = () => spans.find(s => s[0] === span) ?? spans.at(-1);
  // The day under the finger, the mouse or the keys.
  const cash = v => money(v, v >= from), words = i => `${cash(real[i].v)}, ${real[i].day === today ? 'today' : dated(real[i].day, today)}`;
  function point(i) {
    on = i; for (const x of [hair, spot, tip]) x.hidden = i < 0; const n = i < 0 ? real.length - 1 : i; if (n < 0) return;
    plot.setAttribute('aria-valuenow', n); plot.setAttribute('aria-valuetext', words(n)); if (i < 0) return;
    const [x, y] = spots[i]; tip.replaceChildren(make('b', '', cash(real[i].v)), make('span', '', real[i].day === today ? 'Today' : dated(real[i].day, today)));
    hair.style.transform = `translateX(${x}px)`; spot.style.transform = `translate(${x}px,${y}px)`; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = `translate(${Math.max(0, Math.min(width - w, x - w / 2))}px,${y > h + 7 ? 0 : Math.min(y + 22, plot.clientHeight - 26 - h)}px)`; /* above the point where there's room, or else under it, but never over the months */
  }
  const near = e => { const x = e.clientX - plot.getBoundingClientRect().left; let best = 0; spots.forEach((s, i) => { if (Math.abs(s[0] - x) < Math.abs(spots[best][0] - x)) best = i; }); return best; };
  let later; const hide = () => { clearTimeout(later); if (plot.matches(':focus-visible')) return; point(-1); };
  plot.addEventListener('pointermove', e => { clearTimeout(later); if (real.length) point(near(e)); });
  lazy(() => import('./app/base.js')).then(m => m.ownSwipe(plot)).catch(() => {}); plot.addEventListener('pointerdown', e => { clearTimeout(later); if (real.length) point(near(e)); });
  plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); else { clearTimeout(later); later = setTimeout(hide, 1800); } });
  plot.addEventListener('pointercancel', hide);
  plot.addEventListener('focus', () => { if (plot.matches(':focus-visible') && real.length) point(on < 0 ? real.length - 1 : on); }); plot.addEventListener('blur', () => point(-1));
  plot.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; const i = on < 0 ? real.length - 1 : on, to = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, PageDown: i - 4, PageUp: i + 4, Home: 0, End: real.length - 1 }[e.key];
    if (to === undefined || !real.length) return; e.preventDefault(); e.stopPropagation(); /* the arrows turn to the next card otherwise */ point(Math.max(0, Math.min(real.length - 1, to)));
  });

  function lay(ms = 0, delay = 0) {
    width = plot.clientWidth; if (!width || !real.length) return;
    const H = plot.clientHeight - 26, all = figures(points), { first, last, high, low } = all, scale = scaleOf(low.v, high.v), labels = scale.ticks.map(v => short(v, scale)), left = Math.max(...labels.map(l => l.length)) * 7.4 + 12, right = 9, top = 20, foot = high.v > low.v ? footOf((scale.max - low.v) / (scale.max - scale.min), top, H) : H;
    const t0 = at(first.day), t1 = at(last.day), X = day => left + (at(day) - t0) / (t1 - t0 || 1) * (width - left - right), Y = v => top + (scale.max - v) / (scale.max - scale.min) * (foot - top), px = n => n.toFixed(1);
    for (const s of [back, front]) { s.setAttribute('viewBox', `0 0 ${width} ${H + 26}`); s.replaceChildren(); }
    scale.ticks.forEach((v, i) => back.append(draw('path', { d: `M${px(left)} ${px(Y(v))}H${width}` }), draw('text', { x: px(left - 10), y: px(Y(v) + 4.5), 'text-anchor': 'end' }, labels[i])));
    const close = last.day === today ? 'Today' : dated(last.day, today);
    for (const [d, word] of datesFor(real.map(p => p.day), X, 58, Math.max(58, close.length * 7.2 + 20))) back.append(draw('text', { x: px(X(d)), y: H + 21, 'text-anchor': 'middle' }, word));
    back.append(draw('text', { x: width, y: H + 21, 'text-anchor': 'end' }, close));

    // A week without a price leaves a gap in the line.
    const runs = [[]]; for (const p of points) if (p.v === null) runs.push([]); else runs.at(-1).push([X(p.day), Y(p.v)]);
    const parts = runs.filter(r => r.length), path = parts.map(r => r.length === 1 ? `M${px(r[0][0])} ${px(r[0][1])}h.01` : 'M' + r.map(p => p.map(px).join(' ')).join('L')).join('');
    const foil = draw('linearGradient', { id: id + 'f', gradientUnits: 'userSpaceOnUse', x1: left, x2: width - right }), wash = draw('linearGradient', { id: id + 'w', x1: 0, x2: 0, y1: 0, y2: 1 });
    [['0', '#ff9ecf'], ['.3', '#ffe08a'], ['.55', '#9dffc4'], ['.78', '#8fd3ff'], ['1', '#d5b3ff']].forEach(([offset, color]) => foil.append(draw('stop', { offset, 'stop-color': color })));
    [['0', .17], ['1', 0]].forEach(([offset, o]) => wash.append(draw('stop', { offset, 'stop-color': '#fff', 'stop-opacity': o })));
    const defs = draw('defs', {}); defs.append(foil, wash);
    front.append(defs, draw('path', { class: 'wash', fill: `url(#${id}w)`, d: parts.filter(r => r.length > 1).map(r => `M${px(r[0][0])} ${px(foot)}L${r.map(p => p.map(px).join(' ')).join('L')}L${px(r.at(-1)[0])} ${px(foot)}Z`).join('') }), draw('path', { class: 'glow', stroke: `url(#${id}f)`, d: path }), draw('path', { class: 'ink', stroke: `url(#${id}f)`, d: path }));
    if (real.length < 9) for (const [x, y] of spots = real.map(p => [X(p.day), Y(p.v)])) front.append(draw('circle', { class: 'dot', cx: px(x), cy: px(y), r: 3 }));
    // The highest and the lowest, unless it never moved.
    if (high.v > low.v) for (const [p, word, up] of [[high, 'High', true], [low, 'Low', false]]) {
      const x = X(p.day), y = Y(p.v), text = `${word} ${cash(p.v)}`, half = text.length * 3.7;
      if (p !== last) front.append(draw('circle', { class: 'mark', cx: px(x), cy: px(y), r: 4 }));
      back.append(draw('text', { class: 'peak', x: px(Math.max(left + half, Math.min(width - half - 2, x))), y: px(up ? Math.max(13, y - 11) : y + 21), 'text-anchor': 'middle' }, text));
    }
    spots = real.map(p => [X(p.day), Y(p.v)]); const [ex, ey] = spots.at(-1); end.style.transform = `translate(${px(ex)}px,${px(ey)}px)`;
    point(on >= real.length ? -1 : on);
    // The end of the line draws the line.
    if (ms && !calm()) {
      const o = { duration: ms, delay, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'backwards' }, w = width;
      front.animate([{ clipPath: `inset(-20px ${w - spots[0][0]}px -20px 0)` }, { clipPath: 'inset(-20px 0px -20px 0)' }], o);
      end.animate(spots.map(([x, y], i) => ({ offset: i === spots.length - 1 ? 1 : (x - spots[0][0]) / (ex - spots[0][0] || 1), transform: `translate(${px(x)}px,${px(y)}px)` })), o);
      for (const x of back.querySelectorAll('.peak')) x.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: ms + 250, delay, fill: 'backwards' });
    }
    say.textContent = changed(all, today, from); say.classList.add('sum'); plot.setAttribute('aria-valuemax', real.length - 1);
    note.dataset.low = scale.min ? `The scale starts at ${short(scale.min, scale)}, not at zero.` : ''; note.textContent = [note.dataset.more, note.dataset.low].filter(Boolean).join(' ');
  }
  async function show(ms, delay) {
    const me = ++ask, [key, , days] = chosen(); for (const b of pick.children) b.setAttribute('aria-pressed', b.dataset.span === key);
    const wait = setTimeout(() => box.classList.add('waiting'), 250);
    try {
      const r = await get(days); if (me !== ask) return; points = r.points; real = points.filter(p => p.v !== null); on = -1; note.dataset.more = r.note ?? ''; plot.hidden = !real.length; if (!real.length) { say.textContent = ''; pick.hidden = true; note.textContent = r.note ?? ''; } else lay(ms, delay);
    } catch (e) { console.warn(e); if (me === ask) note.textContent = 'The past prices didn’t load. Please try again.'; } finally { clearTimeout(wait); if (me === ask) box.classList.remove('waiting'); }
  }
  pick.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; span = b.dataset.span; say.setAttribute('role', 'status'); show(620); });
  new ResizeObserver(() => { if (!box.isConnected || plot.clientWidth === width) return; lay(); }).observe(plot);
  // ready: its words and its room are there, the line itself comes with first.
  return { again: () => show(0), ready: () => { plot.style.visibility = 'hidden'; return show(0); }, first: delay => { plot.style.visibility = ''; return show(1300, delay); } };
}
// It draws itself when it can be seen.
const whenSeen = (box, run, margin = '0px') => { const o = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { o.disconnect(); run(); } }, { rootMargin: margin, threshold: 0 }); o.observe(box); };

const YET = 'No price history for this card yet. It gets a new price every day, and the line starts with the third.';
// In a card's details. c: the card. today: the day its price is from.
export async function cardPast(box, c, today) {
  if (!c.gid) return; let file; const from = performance.now(), high = box.offsetHeight, late = () => { if (performance.now() - from > 700 && high) box.style.minHeight = `${high}px`; }; // what comes late and is lower than the line leaves its place free, so nothing under it moves
  try { [file] = await Promise.all([load(`data/past/${c.gid}.json`), styled()]); }
  catch (e) { console.warn(e); await styled().catch(() => {}); if (!box.isConnected) return; late(); const b = make('button', '', 'Try again'), p = make('p', 'say', 'The past prices didn’t load. '); b.type = 'button'; b.addEventListener('click', () => { box.replaceChildren(make('p', 'say', 'Loading…')); cardPast(box, c, today); }); p.append(b); box.replaceChildren(p); return; }
  if (!box.isConnected) return;
  const points = lineOf({ days: file.days, values: rowsOf(file, new Set([c.id])).get(c.id), today, price: c.kept ? null : c.price }), real = points.filter(p => p.v !== null);
  // Two prices don't make a line yet.
  if (real.length < 3) { late(); box.replaceChildren(make('h3', '', 'Price over time'), make('p', 'say', c.kept ? 'This card’s price is from PriceCharting. There’s no price history for it.' : c.price == null && !real.length ? 'There are no past prices for this card.' : YET)); return; }
  late(); const ch = chart(box, { title: 'Price over time', what: 'Price over time', today, length: between(points[0].day, points.at(-1).day), get: days => ({ points: cut(points, days) }) });
  ch.ready(); whenSeen(box, () => ch.first(320));
}

const FEW = 20; // groups whose own files are less to load than the one with every card
// For a whole collection. Nothing is loaded before the section is near. list: [{ id, price }]. groups: TCGplayer's numbers for the sets they're in, or null if some aren't known.
export function allPast(box) {
  let now = null, ch = null, seen = false, from = null, open = 0;
  const parts = days => now.groups && now.groups.length <= FEW ? now.groups.map(g => `data/past/${g}.json`) : (days <= 30 ? [0] : [1, 2, 3].slice(0, days <= 182 ? 1 : days <= 365 ? 2 : 3)).map(i => `data/past/all-${i}.json`);
  const get = async days => {
    const files = await Promise.all(parts(days).map(load)), r = worthOf({ ...now, files, days }), left = r.of - r.counted, many = n => n.toLocaleString('en-US');
    return { points: r.points.length > 2 ? r.points : [], note: r.points.length < 3 ? 'There’s no price history for these cards yet. It gets a new price every day.' : left ? `Counts ${many(r.counted)} of your ${many(r.of)} cards. The ${left === 1 ? 'other one has' : 'others have'} no price from that far back.` : '' };
  };
  async function start() {
    const me = ++open;
    try { const [, ...all] = await Promise.all([styled(), ...parts(182).map(load)]); from = all.map(f => f.from ?? f.days[0]).filter(Boolean).sort()[0]; } catch (e) { console.warn(e); return; }
    if (me !== open) return;
    const fresh = !ch; ch = chart(box, { what: 'Worth over time', today: now.today, length: from ? between(from, now.today) : 0, from: 10_000, get }); if (fresh) { ch.ready(); whenSeen(box, () => ch.first(150)); } else ch.again();
  }
  return { set(list, groups, today) { now = { list, groups, today }; if (seen) start(); else if (seen === false) { seen = null; whenSeen(box, () => { seen = true; start(); }, '200px'); } } };
}
