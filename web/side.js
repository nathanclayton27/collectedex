// Binders side by side, on "The most expensive …" (dearest.js opens it): two to six in columns, and any of them, or all, in four charts. Every chart shows its ten longest bars; the rest is drawn only when asked for.
import { signs, unsplit } from './app/base.js';
import { shortMoney } from './calc.js';
import { cardOf, columnOf, priceOf } from './columns.js';
import { aim, cover, put, sharpen } from './crop.js';
import { getJson, read, store } from './pages.js';
import { keyNow } from './moved.js';
import { pathOf } from './share.js';

const count = n => n.toLocaleString('en-US'), sum = l => l.reduce((a, n) => a + n, 0), starred = (tag, t) => { const e = document.createElement(tag); e.innerHTML = signs(t); return e; }; // ★ as a drawing, since not every font has it
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const TOP = 10, STEP = 100, MOST = 6;
const TYPES = { all: 'All', p: 'Pokémon', set: 'Sets', t: 'Trainers', artist: 'Artists', kind: 'Kinds of card', c: 'Collections', mine: 'My pins' }, ONE = { p: 'Pokémon', set: 'Set', t: 'Trainer', artist: 'Artist', kind: 'Kind of card', c: 'Collection' };
const PAGE = `<div class="wrap"><h1 tabindex="-1"></h1>
 <div class="pick"><label class="sr" for="pick-one">Pick your own</label><input id="pick-one" type="search" autocomplete="off" placeholder="Add Charizard, Jungle, Misty…"><div id="found" hidden></div><p class="sr" id="found-say" role="status"></p></div><div id="picked"></div>
 <div class="two"></div><p class="two-go"><button type="button" class="go" data-back>Back to the list</button></p>
 <section class="choose" aria-label="What to compare"><div class="kinds of" role="group" aria-label="Which binders">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-of="${k}">${t}</button>`).join('')}</div><div class="what" role="group" aria-label="Which cards"><button type="button" data-side="0">Every version</button><button type="button" data-side="1">One of each card</button></div></section>
 <p id="takeaway"></p><p id="empty" hidden>No binders here yet.</p>
 <div id="charts">
  <section><h2>What they’re worth</h2><ul class="key"><li><i class="s1"></i>Everything else</li><li><i class="s4"></i>Most expensive card</li></ul><div class="chart" id="cost" role="group" aria-label="Bar chart: value of each binder"></div></section>
  <section><h2>How many cards</h2><ul class="key"><li><i class="s4"></i>Different cards</li><li><i class="s1"></i>Extra versions</li></ul><div class="chart" id="size" role="group" aria-label="Bar chart: number of cards in each binder"></div></section>
  <section><h2>Average price of a card</h2><div class="chart" id="avg" role="group" aria-label="Bar chart: average price of a card in each binder"></div></section>
  <section><h2>Cheap and expensive cards</h2><ul class="key"><li><i class="s1"></i>Under $1</li><li><i class="s2"></i>$1–10</li><li><i class="s3"></i>$10–100</li><li><i class="s4"></i>$100–1,000</li><li><i class="s5"></i>$1,000 and more</li></ul><div class="chart full" id="mix" role="group" aria-label="Stacked bar chart: share of cards in five price ranges"></div></section>
 </div><p class="foot" id="asof"></p></div>`;

// box: where it goes. what: the sort of binder the page is about. back(): to the list. picked(keys): which ones are chosen now, for the ticks in the list.
export async function sideBySide({ box, what, back, picked }) {
  const { asOf, rows: plainly, with: also = [] } = await getJson('data/compare.json'), other = new Map(read('prizes', false) === true ? also.map(r => [r[0], r]) : []);
  const rows = plainly.map(r => other.get(r[0]) ?? r).map(([key, name, cards, versions, one, all, from, to, bands, top, topPrice]) => ({ key, type: key.split('=')[0], name, cards, versions, one, all, from, to, bands, top, topPrice })), byKey = new Map(rows.map(r => [r.key, r]));
  box.innerHTML = PAGE; const $ = q => box.querySelector(q), $$ = q => [...box.querySelectorAll(q)], site = document.title.split(' · ').pop();

  // ── what's compared ── in the address, so it can be shared: ?of=set, ?pick=p=charizard,set=151, &one
  const state = { of: what, pick: [], one: false }; let sides = null, told = false;
  const pins = () => { const l = read('pins', []); return (Array.isArray(l) ? l : []).map(p => p?.key).filter(k => byKey.has(k)); };
  function fromAddress() {
    const q = new URLSearchParams(location.search), of = q.get('of'); state.of = Object.hasOwn(TYPES, of ?? '') ? of : what; state.pick = [...new Set((q.get('pick') ?? '').split(',').map(keyNow))].filter(k => byKey.has(k)); state.one = q.has('one') || read('prints', true) === false;
  }
  const toAddress = () => history.replaceState(history.state, '', `?${state.pick.length ? 'pick=' + state.pick.map(encodeURI).join(',') : 'of=' + state.of}${state.one ? '&one' : ''}`);
  const chosen = () => state.pick.length ? state.pick.map(k => byKey.get(k)) : state.of === 'mine' ? pins().map(k => byKey.get(k)) : state.of === 'all' ? rows : rows.filter(r => r.type === state.of);
  const cost = r => state.one ? r.one : r.all, beside = () => state.pick.length > 1 && state.pick.length <= MOST;

  // ── the columns ──
  let shown = ''; async function columns() {
    const two = $('.two'), keys = state.pick.join(); if (!beside()) { two.replaceChildren(); shown = ''; return; } if (shown === keys) return; const fresh = !shown; shown = keys;
    sides ??= getJson('data/sides.json').catch(e => { sides = null; console.warn(e); return {}; }); const have = await sides; if (shown !== keys) return;
    const l = state.pick.map(k => columnOf(byKey.get(k), have[k])), most = i => Math.max(...l.map(c => c.lines[i][1])), dear = Math.max(...l.map(c => c.price)), length = (v, m) => { const i = el('i'); i.style.setProperty('--w', m ? v / m : 0); return i; }; two.style.setProperty('--n', l.length);
    two.replaceChildren(...l.map(c => {
      const art = el('i', { className: 'art' }), name = el('a', { href: pathOf(c.key), textContent: c.name }), off = el('button', { type: 'button', className: 'off' }), card = el('dd', {}, priceOf(c.price), length(c.price, dear), starred('small', c.card), ...(c.from ? [el('small', { textContent: c.from })] : [])); off.dataset.out = c.key; off.setAttribute('aria-label', `Take ${c.name} out`);
      const col = el('section', {}, art, off, el('h2', {}, name), el('dl', {}, ...c.lines.map(([t, v, say], i) => el('div', {}, el('dt', { textContent: t }), el('dd', {}, say(v), length(v, most(i))))), el('div', {}, el('dt', { textContent: 'Most expensive card' }), card))); col.style.setProperty('--c', c.a); col.style.setProperty('--d', c.b); art.src = c.pic; return col;
    }));
    $$('.two h2').forEach(unsplit); const arts = $$('.two .art'); for (const a of arts) if (a.src) { const p = a.src.split(','); a.seen = true; put(a, { src: p[0], at: cover(p.slice(1).map(Number), a.clientWidth / a.clientHeight || 1.7) }); } sharpen(arts);
    if (fresh && !matchMedia('(prefers-reduced-motion: reduce)').matches) for (const [i, c] of [...two.children].entries()) c.animate([{ opacity: 0, translate: '0 26px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: i * 80, fill: 'backwards', easing: 'cubic-bezier(.16,.9,.24,1)' });
  }

  // ── charts ── One bar per binder. parts: [[class, value]], left to right; tip: lines for the pointer and for screen readers.
  function ticks(max, want, whole) { if (!max) return [0]; const raw = Math.max(max / want, whole ? 1 : 0), power = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(n => n * power).find(s => s >= raw); return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => +(i * step).toPrecision(9)); } // 3 × 0.2 is 0.6000000000000001
  function chart(box, list, { sort, parts, value, tick, tip, max }) {
    const all = [...list].sort(sort); let shown = Math.min(TOP, all.length);
    const most = max ?? Math.max(0, ...all.slice(0, 1).map(r => parts(r).reduce((a, p) => a + p[1], 0))), marks = ticks(most, box.clientWidth < 520 ? 3 : 6, tick === count), end = marks.at(-1) || 1, at = v => `${v / end * 100}%`;
    const note = el('div', { className: 'note', hidden: true }), body = el('div', { className: 'rows' }), foot = el('div', { className: 'more' });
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
    const list = chosen(), all = state.one ? 'one of each card' : 'all versions', two = beside(), h = two ? 'Side by side' : 'Compare binders'; if ($('h1').textContent !== h) $('h1').textContent = h; document.title = `${h} · ${site}`; box.classList.toggle('beside', two); columns();
    for (const b of $$('[data-of]')) { const on = !state.pick.length && b.dataset.of === state.of, row = b.parentElement; b.setAttribute('aria-pressed', on); if (on && row.scrollWidth > row.clientWidth + 1) row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; }
    for (const b of $$('[data-side]')) b.setAttribute('aria-pressed', (b.dataset.side === '1') === state.one);
    $('#picked').replaceChildren(...(two ? [] : state.pick.map(k => { const b = el('button', { type: 'button', textContent: byKey.get(k).name, title: 'Remove' }); b.dataset.out = k; return b; })), ...(state.pick.length && !two ? [el('button', { type: 'button', id: 'clear', className: 'clear', textContent: 'Clear' })] : []));
    $('#empty').hidden = list.length > 0; $('#charts').hidden = !list.length; toAddress(); if (state.pick.length) picked(state.pick); if (!list.length) { $('#takeaway').textContent = ''; return; }
    const dear = list.reduce((a, r) => cost(r) > cost(a) ? r : a), big = list.reduce((a, r) => r.versions > a.versions ? r : a), top = list.reduce((a, r) => r.topPrice > a.topPrice ? r : a), b = t => el('b', { textContent: t }), [card, set] = cardOf(top.top);
    $('#takeaway').replaceChildren(...(cost(dear) ? ['Worth the most: ', b(dear.name), ` with ${shortMoney(cost(dear))} for ${all}. `] : []), 'Most versions: ', b(big.name), ` with ${count(big.versions)}.`, ...(top.topPrice ? [' Most expensive card: ', starred('b', `${card} from ${set}`), `, ${shortMoney(top.topPrice)}.`] : []));
    chart($('#cost'), list, { sort: (x, y) => cost(y) - cost(x), parts: r => { const t = Math.min(r.topPrice, cost(r)); return [['s1', cost(r) - t], ['s4', t]]; }, value: r => priceOf(cost(r)), tick: v => v >= 1e6 ? `$${v / 1e6}M` : v >= 1000 ? `$${v / 1000}K` : `$${v}`,
      tip: r => [`${shortMoney(r.all)} for all ${count(r.versions)} versions`, `${shortMoney(r.one)} for one of each of the ${count(r.cards)} cards`, `Most expensive: ${r.top}, ${shortMoney(r.topPrice)}`] });
    chart($('#size'), list, { sort: (x, y) => y.versions - x.versions, parts: r => [['s4', r.cards], ['s1', r.versions - r.cards]], value: r => count(r.versions), tick: count, tip: r => [`${count(r.cards)} cards in ${count(r.versions)} versions`, `From ${r.from} to ${r.to}`] });
    const priced = r => sum(r.bands) || 1, dearShare = r => (r.bands[3] + r.bands[4]) / priced(r), some = list.filter(r => r.versions >= 5 || state.pick.length);
    const each = r => r.all / priced(r); // cards without a price don't count
    chart($('#avg'), some, { sort: (x, y) => each(y) - each(x), parts: r => [['s3', each(r)]], value: r => priceOf(each(r)), tick: v => shortMoney(v).replace('.00', ''), tip: r => [`${shortMoney(r.all)} for ${count(r.versions)} versions`, `Most expensive: ${r.top}, ${shortMoney(r.topPrice)}`] });
    chart($('#mix'), some, { sort: (x, y) => dearShare(y) - dearShare(x) || y.versions - x.versions, max: 1, parts: r => r.bands.map((n, i) => [`s${i + 1}`, n / priced(r)]), tick: v => `${Math.round(v * 100)}%`, tip: r => [`Under $1: ${count(r.bands[0])} · $1–10: ${count(r.bands[1])}`, `$10–100: ${count(r.bands[2])} · $100–1,000: ${count(r.bands[3])} · more: ${count(r.bands[4])}`] });
  }

  // ── choosing ──
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'.]/g, ''), field = $('#pick-one'), found = $('#found');
  function suggest() {
    const q = plain(field.value.trim()), say = $('#found-say'); if (!q) { found.hidden = true; say.textContent = ''; return; }
    const hit = rows.filter(r => !state.pick.includes(r.key)).map(r => [plain(r.name), r]).filter(([n]) => n.includes(q)).sort((a, b) => (b[0] === q) - (a[0] === q) || b[0].startsWith(q) - a[0].startsWith(q) || b[1].all - a[1].all).slice(0, 8);
    found.replaceChildren(...(hit.length ? hit.map(([, r]) => { const b = el('button', { type: 'button' }, el('b', { textContent: r.name }), el('span', { textContent: `${ONE[r.type]} · ${count(r.cards)} card${r.cards === 1 ? '' : 's'}` })); b.dataset.add = r.key; return b; }) : [el('p', { textContent: 'Nothing found' })])); found.hidden = false; const many = hit.length ? `${hit.length} suggestion${hit.length > 1 ? 's' : ''}` : 'Nothing found'; if (say.textContent !== many) say.textContent = many;
  }
  box.addEventListener('click', e => {
    const at = q => e.target.closest(q); let b;
    if (at('[data-back]')) return back();
    if (b = at('[data-of]')) { state.of = b.dataset.of; state.pick = []; picked([]); draw(); }
    else if (b = at('[data-side]')) { state.one = b.dataset.side === '1'; store.set('binder-prints', String(!state.one)); draw(); }
    else if (b = at('[data-add]')) { state.pick.push(b.dataset.add); field.value = ''; draw(); found.hidden = true; field.focus({ preventScroll: true }); }
    else if (b = at('[data-out]')) { const i = state.pick.indexOf(b.dataset.out); state.pick.splice(i, 1); picked(state.pick); draw(); ($$('#picked [data-out]')[i] ?? field).focus({ preventScroll: true }); }
    else if (at('#clear')) { state.pick = []; picked([]); draw(); field.focus({ preventScroll: true }); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('#side .pick')) found.hidden = true; });
  field.addEventListener('input', suggest);
  field.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); found.querySelector('button')?.click(); } if (e.key === 'Escape') found.hidden = true; if (e.key === 'ArrowDown') { e.preventDefault(); found.querySelector('button')?.focus(); } });
  found.addEventListener('keydown', e => { const n = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (n) { e.preventDefault(); (document.activeElement[n] ?? field).focus(); } if (e.key === 'Escape') { found.hidden = true; field.focus(); } });

  for (const b of $$('[data-of]')) b.hidden = b.dataset.of === 'mine' ? !pins().length : b.dataset.of !== 'all' && !rows.some(r => r.type === b.dataset.of);
  $('#asof').textContent = `Market prices from TCGplayer, ${new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}.`;
  let width = innerWidth; addEventListener('resize', () => { if (innerWidth !== width && !box.hidden) { width = innerWidth; draw(); $$('.two h2').forEach(unsplit); for (const a of $$('.two .art')) if (a.put) aim(a, cover(a.src.split(',').slice(1).map(Number), a.clientWidth / a.clientHeight)); } });
  return { show(moved) { fromAddress(); draw(); if (moved) $('h1').focus({ preventScroll: true }); if (!told) { told = true; window.visit?.('/compare'); } } };
}
