// The comparison page: any binders side by side. It starts with all of them. Every chart shows its ten longest bars; the rest is drawn only when asked for.
import { shortMoney } from './calc.js';
import { getJson, lost, store } from './pages.js';
import { pathOf } from './share.js';
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {} // the scripts fit together (compare.html)

const $ = id => document.getElementById(id), count = n => n.toLocaleString('en-US');
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const TOP = 10, STEP = 100;
const TYPES = { all: 'All binders', p: 'Pokémon', set: 'Sets', t: 'Trainers', artist: 'Artists', kind: 'Kinds of card', c: 'Collections', mine: 'My pins' }, ONE = { p: 'Pokémon', set: 'Set', t: 'Trainer', artist: 'Artist', kind: 'Kind of card', c: 'Collection' };
const read = (k, d) => { try { return JSON.parse(store.get('binder-' + k)) ?? d; } catch { return d; } };

// ── what's compared ── in the address, so it can be shared: ?of=set, ?pick=p=charizard,set=151, &one
const state = { of: 'all', pick: [], one: read('prints', true) === false };
let rows = [], byKey = new Map();
const pins = () => { const l = read('pins', []); return (Array.isArray(l) ? l : []).map(p => p?.key).filter(k => byKey.has(k)); };
function fromAddress() {
  const q = new URLSearchParams(location.search); state.of = TYPES[q.get('of')] ? q.get('of') : 'all'; state.pick = [...new Set((q.get('pick') ?? '').split(','))].filter(k => byKey.has(k)); if (q.has('one')) state.one = true;
}
function toAddress() {
  const q = [state.pick.length ? 'pick=' + state.pick.map(encodeURI).join(',') : state.of !== 'all' && 'of=' + state.of, state.one && 'one'].filter(Boolean).join('&');
  history.replaceState(null, '', q ? '?' + q : location.pathname);
}
const chosen = () => state.pick.length ? state.pick.map(k => byKey.get(k)) : state.of === 'mine' ? pins().map(k => byKey.get(k)) : state.of === 'all' ? rows : rows.filter(r => r.type === state.of);
const cost = r => state.one ? r.one : r.all;

// ── charts ── One bar per binder. parts: [[class, value]], left to right; tip: lines for the pointer and for screen readers.
function ticks(max, want) { const raw = (max || 1) / want, power = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(n => n * power).find(s => s >= raw); return Array.from({ length: Math.ceil((max || 1) / step) + 1 }, (_, i) => i * step); }
function chart(box, list, { sort, parts, value, tick, tip, max }) {
  const all = [...list].sort(sort); let shown = Math.min(TOP, all.length);
  const most = max ?? Math.max(0, ...all.slice(0, 1).map(r => parts(r).reduce((a, p) => a + p[1], 0))), marks = ticks(most, box.clientWidth < 520 ? 3 : 6), end = marks.at(-1), at = v => `${v / end * 100}%`;
  const note = el('div', { className: 'tip', hidden: true }), body = el('div', { className: 'rows' }), foot = el('div', { className: 'more' });
  const line = v => { const i = el('i'); i.style.left = at(v); return i; };
  const show = (row, r, x) => {
    note.replaceChildren(el('b', { textContent: r.name }), ...tip(r).map(textContent => el('div', { textContent }))); note.hidden = false; note.style.left = `${Math.max(0, Math.min(box.clientWidth - note.offsetWidth, x + 14))}px`;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top, above = top - note.offsetHeight - 6; note.style.top = `${above > -60 ? above : top + row.offsetHeight + 6}px`;
  };
  const bar = r => {
    const segs = el('div', { className: 'segs' }); let total = 0;
    for (const [className, v] of parts(r)) { if (!v) continue; const i = el('i', { className }); i.style.width = at(v); segs.append(i); total += v; }
    const plot = el('div', { className: 'plot' }, segs); if (value) { const v = el('span', { className: 'val', textContent: value(r) }); v.style.left = at(total); plot.append(v); }
    const row = el('a', { className: 'bar', href: pathOf(r.key) }, el('span', { className: 'lab', textContent: r.name }), plot); row.setAttribute('aria-label', `${r.name}: ${tip(r).join('. ')}`);
    row.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') show(row, r, e.clientX - box.getBoundingClientRect().left); }); row.addEventListener('focus', () => { if (row.matches(':focus-visible')) show(row, r, plot.offsetLeft); });
    for (const ev of ['pointerleave', 'blur']) row.addEventListener(ev, () => { note.hidden = true; });
    return row;
  };
  const buttons = () => {
    if (all.length <= TOP) return []; const left = all.length - shown, out = [];
    if (left > 0) { const n = shown === TOP && all.length <= STEP ? left : Math.min(STEP, left), more = el('button', { type: 'button', textContent: n === left ? `Show all ${count(all.length)}` : `Show ${n} more of ${count(all.length)}` }); more.onclick = () => { const was = shown; shown += n; draw(was, shown); body.children[was]?.focus({ preventScroll: true }); }; out.push(more); }
    if (shown > TOP) { const less = el('button', { type: 'button', textContent: 'Only the top 10' }); less.onclick = () => { shown = TOP; [...body.children].slice(TOP).forEach(x => x.remove()); foot.replaceChildren(...buttons()); box.scrollIntoView({ block: 'nearest' }); }; out.push(less); }
    return out;
  };
  const draw = (from, to) => { body.append(...all.slice(from, to).map(bar)); foot.replaceChildren(...buttons()); };
  const labels = marks.map(v => { const s = el('span', { textContent: tick(v) }); s.style.left = at(v); return s; });
  box.replaceChildren(el('div', { className: 'axis', ariaHidden: 'true' }, ...labels), el('div', { className: 'plotbox' }, el('div', { className: 'grid' }, ...marks.map(line)), body), foot, note); draw(0, shown);
}

// ── the page ──
function draw() {
  const list = chosen(), what = state.one ? 'one of each card' : 'all versions';
  for (const b of document.querySelectorAll('[data-of]')) { const on = !state.pick.length && b.dataset.of === state.of, row = b.parentElement; b.setAttribute('aria-pressed', on); if (on && row.scrollWidth > row.clientWidth + 1) row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; }
  for (const b of document.querySelectorAll('[data-one]')) b.setAttribute('aria-pressed', (b.dataset.one === '1') === state.one);
  $('picked').replaceChildren(...state.pick.map(k => { const b = el('button', { type: 'button', textContent: byKey.get(k).name, title: 'Remove' }); b.dataset.out = k; return b; }), ...(state.pick.length ? [el('button', { type: 'button', id: 'clear', className: 'clear', textContent: 'Clear' })] : []));
  document.querySelector('[data-of][aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('empty').hidden = list.length > 0; $('charts').hidden = !list.length; toAddress(); if (!list.length) { $('takeaway').textContent = ''; return; }
  const dear = list.reduce((a, r) => cost(r) > cost(a) ? r : a), big = list.reduce((a, r) => r.versions > a.versions ? r : a), top = list.reduce((a, r) => r.topPrice > a.topPrice ? r : a), b = t => el('b', { textContent: t });
  $('takeaway').replaceChildren('Worth the most: ', b(dear.name), ` with ${shortMoney(cost(dear))} for ${what}. Most versions: `, b(big.name), ` with ${count(big.versions)}. Most expensive card: `, b(top.top.replace(/ Star(?= |$)/, ' ★').replace(/ [A-Z]{0,5}\d+[a-z]?(?= \(|$)/, '').replace(/ \(([^()]+)\)$/, ' from $1')), `, ${shortMoney(top.topPrice)}.`);
  $('n').textContent = what;
  chart($('cost'), list, { sort: (x, y) => cost(y) - cost(x), parts: r => { const t = Math.min(r.topPrice, cost(r)); return [['s1', cost(r) - t], ['s4', t]]; }, value: r => shortMoney(cost(r)), tick: v => v >= 1e6 ? `$${v / 1e6}M` : v >= 1000 ? `$${v / 1000}K` : `$${v}`,
    tip: r => [`${shortMoney(r.all)} for all ${count(r.versions)} versions`, `${shortMoney(r.one)} for one of each of the ${count(r.cards)} cards`, `Most expensive: ${r.top}, ${shortMoney(r.topPrice)}`] });
  chart($('size'), list, { sort: (x, y) => y.versions - x.versions, parts: r => [['s4', r.cards], ['s1', r.versions - r.cards]], value: r => count(r.versions), tick: count, tip: r => [`${count(r.cards)} cards in ${count(r.versions)} versions`, `From ${r.from} to ${r.to}`] });
  const all = r => r.bands.reduce((a, n) => a + n, 0) || 1, dearShare = r => (r.bands[3] + r.bands[4]) / all(r), some = list.filter(r => r.versions >= 5 || state.pick.length);
  const each = r => r.all / all(r); // cards without a price don't count
  chart($('avg'), some, { sort: (x, y) => each(y) - each(x), parts: r => [['s3', each(r)]], value: r => shortMoney(each(r)), tick: v => shortMoney(v).replace('.00', ''), tip: r => [`${shortMoney(r.all)} for ${count(r.versions)} versions`, `Most expensive: ${r.top}, ${shortMoney(r.topPrice)}`] });
  chart($('mix'), some, { sort: (x, y) => dearShare(y) - dearShare(x) || y.versions - x.versions, max: 1, parts: r => r.bands.map((n, i) => [`s${i + 1}`, n / all(r)]), tick: v => `${Math.round(v * 100)}%`, tip: r => [`Under $1: ${count(r.bands[0])} · $1–10: ${count(r.bands[1])}`, `$10–100: ${count(r.bands[2])} · $100–1,000: ${count(r.bands[3])} · more: ${count(r.bands[4])}`] });
}

// ── choosing ──
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'.]/g, '');
function suggest() {
  const q = plain($('pick-one').value.trim()), box = $('found'); if (!q) { box.hidden = true; $('many').textContent = ''; return; }
  const hit = rows.filter(r => !state.pick.includes(r.key)).map(r => [plain(r.name), r]).filter(([n]) => n.includes(q)).sort((a, b) => (b[0] === q) - (a[0] === q) || b[0].startsWith(q) - a[0].startsWith(q) || b[1].all - a[1].all).slice(0, 8);
  box.replaceChildren(...(hit.length ? hit.map(([, r]) => { const b = el('button', { type: 'button' }, el('b', { textContent: r.name }), el('span', { textContent: `${ONE[r.type]} · ${count(r.cards)} card${r.cards === 1 ? '' : 's'}` })); b.dataset.add = r.key; return b; }) : [el('p', { textContent: 'Nothing found' })])); box.hidden = false; const many = hit.length ? `${hit.length} suggestion${hit.length > 1 ? 's' : ''}` : 'Nothing found'; if ($('many').textContent !== many) $('many').textContent = many;
}
document.addEventListener('click', e => {
  const at = q => e.target.closest(q); let b;
  if (b = at('[data-of]')) { state.of = b.dataset.of; state.pick = []; draw(); }
  else if (b = at('[data-one]')) { state.one = b.dataset.one === '1'; store.set('binder-prints', String(!state.one)); draw(); }
  else if (b = at('[data-add]')) { state.pick.push(b.dataset.add); $('pick-one').value = ''; draw(); $('found').hidden = true; $('pick-one').focus(); return; }
  else if (b = at('[data-out]')) { const at = [...$('picked').children].indexOf(b); state.pick = state.pick.filter(k => k !== b.dataset.out); draw(); ($('picked').children[at] ?? $('pick-one')).focus(); }
  else if (at('#clear')) { state.pick = []; draw(); $('pick-one').focus(); }
  if (!at('.pick')) $('found').hidden = true;
});
$('pick-one').addEventListener('input', suggest);
$('pick-one').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('found').querySelector('button')?.click(); } if (e.key === 'Escape') $('found').hidden = true; if (e.key === 'ArrowDown') { e.preventDefault(); $('found').querySelector('button')?.focus(); } });
$('found').addEventListener('keydown', e => { const n = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (n) { e.preventDefault(); (document.activeElement[n] ?? $('pick-one')).focus(); } if (e.key === 'Escape') { $('found').hidden = true; $('pick-one').focus(); } });

try {
  const { asOf, rows: plainly, with: also = [] } = await getJson('data/compare.json'), other = new Map(read('prizes', false) === true ? also.map(r => [r[0], r]) : []);
  rows = plainly.map(r => other.get(r[0]) ?? r).map(([key, name, cards, versions, one, all, from, to, bands, top, topPrice]) => ({ key, type: key.split('=')[0], name, cards, versions, one, all, from, to, bands, top, topPrice })); byKey = new Map(rows.map(r => [r.key, r]));
  for (const b of document.querySelectorAll('[data-of]')) b.hidden = b.dataset.of === 'mine' ? !pins().length : b.dataset.of !== 'all' && !rows.some(r => r.type === b.dataset.of);
  $('asof').textContent = `TCGplayer market prices as of ${new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.`;
  fromAddress(); draw(); addEventListener('popstate', () => { fromAddress(); draw(); });
  let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; draw(); } });
} catch (e) { console.error(e); $('asof').textContent = lost('The comparison didn’t load. Please reload the page to try again.'); }
