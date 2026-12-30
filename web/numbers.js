// Add cards, on Profile and above the bar (dock-add.js), in two ways: from any set by all that's printed in the corner (numbers-any.js), or from one set: pick it, type the numbers on the cards, and each one lights up among the set's cards.
// Everything up to `numbers` works without a page, for the tests.
import { copies, copiesOf, MANY, putCopies } from './copies.js';
import { lazy, style } from './get.js';
import { addedFrom } from './numbers-find.js';
import { lost, read as setting } from './pages.js';
import { address } from './pictures.js';
import { pathOf } from './share.js';

const bare = s => String(s ?? '').split('/')[0].replace(/\s+/g, '').toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
const end = c => c.id.split('-')[1] ?? '';
// The ordinary version first: the one a number means when nothing else is said.
const ORDER = ['n', 'u', 'h', 'uh', '1', '1h', 'r', ''], plain = c => /^(normal|holo|unlimited|)$/i.test(c.variant ?? '');
export const rank = c => (plain(c) ? 0 : 10) + (!plain(c) && /pattern/i.test(c.variant) ? 9 : ORDER.indexOf(end(c))) + (c.tags?.includes('prize') ? 40 : 0); // patterns after the reverse holo, as in the binder
export const label = c => c.variant || (end(c) === 'r' ? 'Reverse Holo' : /h$/.test(end(c)) ? 'Holo' : 'Normal');
// The letters behind a number, for the versions packs are full of.
const LETTERS = { R: c => end(c) === 'r' && !/pattern/i.test(c.variant ?? ''), P: c => /pok[eé] ball/i.test(c.variant ?? ''), M: c => /master ball/i.test(c.variant ?? ''), H: c => /h$/.test(end(c)) && !/pattern/i.test(c.variant ?? '') };
export const LETTER = { R: 'reverse holo', P: 'Poké Ball pattern', M: 'Master Ball pattern', H: 'holo' };

const add = (map, key, x) => { map.has(key) ? map.get(key).push(x) : map.set(key, [x]); return map; }, name = c => { const n = [bare(c.no), String(c.no ?? '').split('/')[0].trim()].find(n => n && c.name?.endsWith(` ${n}`)); return n ? c.name.slice(0, -n.length - 1) : c.name; }, total = c => String(c.no ?? '').split('/')[1]?.trim().toUpperCase() ?? '';
export const titleOf = name;
// A set's cards by their number: Map of number → its versions, the ordinary one first.
// In a few sets two cards have the same number (30th Celebration: Illumise 4/128 and Charizard 4/102). The one counted like most of the set keeps it, another one is under all that's printed on it, 4/102, or under its number and name.
export function byNumber(cards) {
  const same = new Map(), totals = new Map(), out = new Map(); for (const c of cards) if (bare(c.no)) { add(same, bare(c.no), c); totals.set(total(c), (totals.get(total(c)) ?? 0) + 1); }
  const usual = [...totals].reduce((a, x) => x[1] > a[1] ? x : a, ['', 0])[0];
  for (const [n, l] of same) {
    const each = [...l.sort((a, b) => rank(a) - rank(b)).reduce((m, c) => add(m, name(c), c), new Map()).values()].sort((a, b) => (total(b[0]) === usual) - (total(a[0]) === usual));
    each.forEach((g, i) => { const all = `${n}/${total(g[0])}`; out.set(!i ? n : total(g[0]) && total(g[0]) !== total(each[0][0]) && !out.has(all) ? all : `${n}|${name(g[0])}`, g); });
  }
  return Object.assign(out, { usual: norm(usual) }); // usual: what's behind the slash of most of its numbers, '' in a set of promos
}
// What's behind a slash, to compare: "094" is 94, "S-P" is SP.
const norm = s => String(s ?? '').toUpperCase().replace(/[^A-Z\d]/g, '').replace(/^([A-Z]*)0+(?=\d)/, '$1');
// Whether cards with this number can have that behind the slash. Those of a gallery or a vault have a count of their own, often typed without its letters: TG05/TG30, TG05/30.
const counted = (l, n, of, usual) => l.some(c => { const t = norm(total(c)); return t && (t === of || t.replace(/^[A-Z]+(?=\d)/, '') === of); }) || !!of && of === usual && /^[A-Z]+\d/.test(n);
const short = key => key.split('|')[0]; // as it's printed
// What someone could type for this set, with numbers it has: "5 12r 25 31 to 34".
export function example(numbers) {
  const all = [...numbers.keys()].filter(k => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b); if (all.length < 10) return [...numbers.keys()].slice(0, 3).map(short).join(' '); const at = p => all[Math.floor((all.length - 1) * p)];
  const r = all.filter(n => numbers.get(String(n)).some(LETTERS.R)), last = all.findLast(n => n <= at(.7) && [1, 2, 3].every(k => numbers.has(String(n + k)))); return [at(.1), r.length ? `${r[Math.floor(r.length * .3)]}r` : at(.3), at(.45), last ? `${last} to ${last + 3}` : at(.7)].join(' ');
}
export const alike = (n, numbers) => [...numbers].filter(([k]) => k.startsWith(`${n}/`) || k.startsWith(`${n}|`)); // the other cards with this number
// Whether a set can be entered by number: most cards have one, and it nearly always means one card. Not so in a trainer kit, where both half decks start at 1.
export function countable(cards) { const keys = [...byNumber(cards).keys()], n = keys.filter(k => !/[/|]/.test(k)).length; return n >= 10 && keys.length - n <= n / 2 && cards.filter(c => !bare(c.no)).length <= cards.length / 4; }
// "173, 25r tg5 175 to 178 30 30 31x3" → { cards, times: how often each was typed (Map), last: the number typed last, unknown: ['999'], none: [['25', 'R']], at: the card typed last, other: numbers of another set, [{ n: '52', of: '102', as: '52/102', v: 'R', times: 1, open: it may not be finished }] }. A number at the very end may not be finished: it isn't called unknown yet.
// also: numbers that are right although the list doesn't say what's behind their slash ("58/102" in a set of reprints).
export function readNumbers(text, numbers, also) {
  const times = new Map(), unknown = [], none = [], other = new Map(), { usual } = numbers; let last = null, at = null;
  // A number with its letter off: 25R → 25.
  const cardsAt = n => numbers.get(n) ?? (LETTERS[n.at(-1)] && numbers.get(n.slice(0, -1))) ?? null, fits = (n, of) => { const l = cardsAt(n); return !of || !!l && (counted(l, n, norm(of), usual) || !!also?.has(`${n}/${norm(of)}`)); };
  // What's behind the slash says which set a card is from, so 52/102 isn't this set's 52 of 103. It also tells two cards with the same number apart.
  // Before a number there can be letters and a space (Trading Card Game Classic: CLB 1).
  const flat = ` ${text.toUpperCase().replace(/\b([A-Z]{2,})\s+(\d+)/g, (all, l, n) => numbers.has(bare(l + n)) ? l + n : all)} `.replace(/\/\s*S-P(?![A-WYZ\d])/g, '/SP').replace(/(?<![A-Z\d])([A-Z!?])\s*\/\s*(?=\d)/g, '$1/').replace(/(?<![A-Z\d/])([A-Z]*)(\d+)\s*(?:-|–|—|\bTO\b)\s*(?:\1)?(\d+)\s*\/\s*([A-Z]*\d+)([RPMH]?)(?![\dA-Z])/g, (all, pre, a, b, of, v) => fits(bare(pre + b), of) || +b < +a || b - a > 999 ? all : ` ${Array.from({ length: b - a + 1 }, (_, i) => `${pre}${+a + i}/${of}${v}`).join(' ')} `)
    .replace(/([A-Z]*\d+[A-Z]?)\s*\/\s*([A-Z]*\d+)([RPMH]?)(?![\dA-WYZ])/g, (_, n, of, v) => ` ${numbers.has(`${bare(n)}/${of}`) ? `${bare(n)}/${of}` : fits(bare(n), of) ? n : `${n}/${of}`}${v} `).replace(/(\d)\s+([RPMH])(?![\dA-Z])/g, (all, n, v) => numbers.has(v) ? all : n + v).replace(/(?<![A-Z\d/])([A-Z]*)(\d+)\s*(?:-|–|—|\bTO\b)\s*(?:\1)?(\d+)([RPMH]?)(?:\s*[X×*]\s*(\d{1,2}))?(?![\dA-Z/])/g, (all, pre, a, b, v, times) => +b >= +a && b - a < 1000 ? ` ${Array.from({ length: b - a + 1 }, (_, i) => Array(Math.max(1, +(times ?? 1))).fill(`~${pre}${+a + i}${v}`).join(' ')).join(' ')} ` : all)
    .replace(/((?:(?:[A-Z]*\d+[A-Z]?|(?<![A-Z\d])[A-Z!?])\/)?[A-Z]*\d+[A-WYZ]?(?:\/SP)?|[BGR]\/RGB)\s*[X×*]\s*(\d{1,2})(?![\dA-Z])/g, (_, w, n) => ` ${Array(Math.max(1, +n)).fill(w).join(' ')} `);
  const words = flat.split(/[^A-Z\d~!?/]+/).filter(w => w && w !== '/'), open = /[A-Z\d]\s+$/.test(flat) && !/\s$/.test(text);
  words.forEach((w, i) => {
    const slash = w.indexOf('/'), end = open && i === words.length - 1;
    if (slash > 0 && !numbers.has(w) && !numbers.has(w.replace(/[RPMH]$/, ''))) {
      const v = /\d[RPMH]$/.test(w) ? w.at(-1) : '', as = v ? w.slice(0, -1) : w, n = bare(as), of = norm(as.slice(slash + 1)), l = cardsAt(n);
      if (!fits(n, of) && !(end && l?.some(c => { const t = norm(total(c)); return t.startsWith(of) || t.replace(/^[A-Z]+(?=\d)/, '').startsWith(of); }))) {
        if (!l && of === usual) { if (!end) unknown.push(n); return; } // this set's, only there's no such card
        const o = other.get(as + v) ?? { n: l && !numbers.has(n) ? n.slice(0, -1) : n, of, as, v: v || (l && !numbers.has(n) ? n.at(-1) : ''), times: 0, open: end }; o.times = Math.min(MANY, o.times + 1); other.set(as + v, o); return;
      }
      w = as.slice(0, slash) + v;
    }
    if (w === 'TO' && other.size && !numbers.has(w)) return; // between two of another set
    const ranged = w[0] === '~', n = w.includes('/') && (numbers.has(w) || numbers.has(w.replace(/[RPMH]$/, ''))) ? w : bare(w.replace('~', '')), v = !numbers.has(n) && LETTERS[n.at(-1)] && numbers.has(n.slice(0, -1)) ? n.at(-1) : '', no = v ? n.slice(0, -1) : n, list = numbers.get(no);
    if (!list) { if (!ranged && !end) unknown.push(w); return; }
    const hit = v ? list.find(LETTERS[v]) : list[0]; if (hit) { times.set(hit, Math.min(MANY, (times.get(hit) ?? 0) + 1)); last = no; at = hit; } else if (!ranged) none.push([no, v]);
  });
  return { cards: [...times.keys()], times, last, at, unknown: [...new Set(unknown)], none, other: [...other.values()] };
}
// The other sets with this number in them: 52 of 102. all: data/numbers.json, every set's numbers by the card's title. offered: the sets to choose from.
export function elsewhere({ n, of }, { sets, cards }, offered) {
  const out = new Set(); for (const row of cards) for (const x of row.split(',')) { const dot = x.indexOf('.'), slash = x.indexOf('/', dot), set = sets[+x.slice(0, dot)]; if (dot > 0 && slash > 0 && bare(x.slice(dot + 1)) === n && offered.has(set)) { const t = norm(x.slice(slash + 1)); if (t === of || t.replace(/^[A-Z]+(?=\d)/, '') === of) out.add(set); } }
  return [...out];
}
// "3 cards added: Steelix, Machop ×2." l: [[name, how many, how many of them are new]]
export function addedWords(l, some) {
  const all = l.reduce((a, x) => a + x[1], 0), old = all - l.reduce((a, x) => a + x[2], 0), names = l.slice(0, l.length > 4 ? 3 : 4).map(([t, n]) => t + (n > 1 ? ` ×${n}` : '')), rest = all - l.slice(0, names.length).reduce((a, x) => a + x[1], 0);
  const list = rest ? `${names.join(', ')} and ${rest.toLocaleString('en-US')} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  if (all === 1) return `${list} added${old ? ' as a spare' : ''}.`;
  return old === all ? `${some(all, 'spare')} added: ${list}.` : `${some(all, 'card')} added: ${list}.${old ? ` ${old === 1 ? 'One of them is a spare' : `${old.toLocaleString('en-US')} of them are spares`}.` : ''}`;
}

// Into the collection. list: [{ c, by: how many come in, was: how many are here }] → what takeBack needs
export function enter(list, { have, wish }) {
  const fresh = list.filter(x => !x.was).map(x => x.c), wished = fresh.filter(wish.has), o = { ...copies() }; for (const { c, by, was } of list) if (was + by > 1) o[c.id] = was + by;
  if (fresh.length) have.markAll(fresh, true); if (wished.length) wish.markAll(wished, false); putCopies(o); return { list, fresh, wished };
}
export function takeBack({ list, fresh, wished }, { have, wish }) { const o = { ...copies() }; for (const { c, was } of list) if (was > 1) o[c.id] = was; else delete o[c.id]; putCopies(o); if (fresh.length) have.markAll(fresh, false); if (wished.length) wish.markAll(wished, true); }

// The button for the camera is always there on a phone. On a computer only if it has a camera, or if the browser doesn't say: then it's for a photo.
async function camera(b) { let there = !navigator.mediaDevices?.enumerateDevices; if (!there) try { there = (await navigator.mediaDevices.enumerateDevices()).some(d => d.kind === 'videoinput'); } catch {} b.classList.toggle('there', there); }

// api: file(address), some(n, one), usd, esc, have, wish, store, changed(), badge(card): a version's symbols, prints(on?): every version, or one picture per card; with on, that's what it is from now on
export function numbers(box, { file, some, usd, esc, have, wish, store, changed, badge, prints }) {
  const $ = q => box.querySelector(q), pick = $('select'), field = $('#nos'), grid = $('#set'), say = $('#lit'), add = $('#add'), undo = $('#unadd'), had = $('#had'), from = $('#from'), sub = $('#versions'), each = $('#each'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let more = true, tiles = [], every = true, map = new Map(), chosen = new Set(), typed = new Map(), shown = null, undone = null, asks = 0, told = {}; // told: what the line under the field is about: { lead: what was just added, unknown, none, last, other }
  const found = new Map(), also = new Set(); // where else a number is, { many, hits: [{ set, list }] }, null while it's looked up. also: see readNumbers
  const n = c => typed.get(c) ?? 1, sumOf = l => l.reduce((a, c) => a + n(c), 0); // a card that was tapped is one
  // What to type for a card: 25, 25r.
  const code = (n, c) => { const l = map.get(n), k = c === l[0] ? '' : Object.keys(LETTERS).find(k => l.find(LETTERS[k]) === c) ?? ''; return short(n) + k.toLowerCase(); };

  // Which of the two ways: the one used last on this device. For someone new it's any set, since there no number is taken for a card before they've seen its picture.
  // page: the set this page is about, by its address or because its binder is open. It comes first here and isn't remembered, and nor is what's chosen meanwhile: everywhere else it's as it was.
  const HOW = 'adding', asked = new URLSearchParams(location.search).get('set'), usual = () => setting(HOW, 'any') === 'set' ? 'set' : 'any', keep = (key, value) => { if (!page) store.set(key, value); }; let page = asked || null, place = page, settle = () => {}, way = page ? 'set' : usual(), any = null;
  const other = () => any ??= Promise.all([lazy(() => import('./numbers-any.js')), document.querySelector('link[href*="web/numbers-any.css"]') || style(new URL('./numbers-any.css', import.meta.url))]).then(([m]) => m.any(box, { file, usd, esc, have, wish, changed })).catch(e => { any = null; console.warn(e); $('#any').innerHTML = `<p>${esc(lost('This didn’t load. Please reload the page.'))}</p>`; });
  function turn(to) { way = box.dataset.how = to; for (const b of box.querySelectorAll('[data-from]')) b.setAttribute('aria-pressed', b.dataset.from === way); }
  const show = () => way === 'any' ? other().then(a => a?.open()) : load(), focus = () => way === 'any' ? other().then(a => { if (way === 'any') a?.focus(); }) : field.focus({ preventScroll: true });
  camera($('#how [data-scan]')); $('#how').addEventListener('click', e => { if (e.target.closest('[data-scan]')) { scan(); return; } const to = e.target.closest('[data-from]')?.dataset.from; if (!to || to === way) return; keep(`binder-${HOW}`, JSON.stringify(to)); turn(to); show(); if (matchMedia('(pointer:fine)').matches) focus(); }); turn(way);

  // The camera (scan.js), as a screen of its own over this. What it leaves in the browser's history goes when the page was loaded again.
  if (history.state?.scan) history.go(history.state.scan === 2 ? -2 : -1);
  async function scan() {
    const b = $('#how [data-scan]'); if (b.getAttribute('aria-busy')) return; b.setAttribute('aria-busy', true); box.querySelector('.n-lost')?.remove();
    try { const [m] = await Promise.all([lazy(() => import('./scan.js'), true), document.querySelector('link[href*="web/scan.css"]') || style(new URL('./scan.css', import.meta.url))]); m.open({ file, some, usd, esc, have, wish, changed() { changed(); redraw(); } }); }
    catch (e) { console.warn(e); $('.n-top').insertAdjacentHTML('afterend', `<p class="n-lost" role="alert">${esc(lost('The camera part didn’t load. Please try again.'))}</p>`); } finally { b.removeAttribute('aria-busy'); }
  }

  // The sets, newest first, by era.
  const sets = file('data/shelves.json').then(({ sets, eras }) => {
    const list = sets.filter(s => !s.mixed).sort((a, b) => b.d - a.d), names = new Map(eras.map(e => [e.slug ?? e.id, e.name])), by = new Map(), offered = new Map(list.map(s => [s.slug, s.name]));
    for (const s of list) (by.get(s.era) ?? by.set(s.era, []).get(s.era)).push(s);
    pick.innerHTML = [...by].map(([e, l]) => `<optgroup label="${esc(names.get(e) ?? e)}">${l.map(s => `<option value="${esc(s.slug)}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
    const able = new Set(list.filter(s => s.nums).map(s => s.slug));
    settle = () => { if (page && !(page === asked ? offered : able).has(page)) { page = null; turn(usual()); show(); if (document.activeElement === field) focus(); } const want = page ?? store.get('binder-numbers'); pick.value = offered.has(want) ? want : list[0].slug; };
    settle(); pick.disabled = false; if (page && page === asked) load(); return offered;
  }).catch(() => { say.textContent = lost('The sets didn’t load. Please reload the page.'); });

  async function load() {
    await sets; const slug = pick.value; if (shown === slug || way === 'any') return; const me = ++asks; shown = slug; keep('binder-numbers', slug); chosen.clear(); typed.clear(); also.clear(); found.clear(); told = {}; sub.hidden = true; $('#inbinder').href = pathOf(`set=${slug}`); $('#inbinder').hidden = false; grid.hidden = false; grid.setAttribute('aria-busy', true);
    try { const { cards } = await file(`data/sets/${slug}.json`); if (me !== asks) return; map = byNumber(cards); } catch { if (me === asks) { shown = null; say.textContent = 'That set didn’t load. Please try again.'; } return; } finally { if (me === asks) grid.removeAttribute('aria-busy'); }
    grid.scrollTop = 0; field.placeholder = example(map); lay(); read();
  }
  // The pictures: one for each version, or one for all of a card's. What's chosen stays chosen, and the same cards stay in sight.
  function lay() {
    const seen = tiles.find(x => x.t.isConnected && x.t.offsetTop + x.t.offsetHeight / 2 > grid.scrollTop)?.l[0], off = seen && grid.scrollTop ? tileOf(seen).offsetTop - grid.scrollTop : null; every = prints(); versions(null);
    tiles = [...map].flatMap(([n, l]) => every ? l.map(c => ({ n, l: [c], many: l.length > 1 })) : [{ n, l }]); each.hidden = [...map.values()].every(l => l.length < 2); for (const b of each.children) b.setAttribute('aria-pressed', (b.dataset.each === '1') === every);
    grid.innerHTML = tiles.map(({ n, l: [c], many }, i) => `<button type="button" data-n="${esc(n)}" data-i="${i}">${many ? badge(c) : ''}${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(address(c.img))}" alt="" draggable="false">` : `<b>${esc(name(c))}</b>`}<span></span></button>`).join(''); tiles.forEach((x, i) => { x.t = grid.children[i]; });
    for (const i of grid.querySelectorAll('img')) i.onerror = () => { i.replaceWith(Object.assign(document.createElement('b'), { textContent: name(map.get(i.closest('button').dataset.n)[0]) })); };
    if (off !== null && tileOf(seen)) grid.scrollTop = tileOf(seen).offsetTop - off;
  }
  const tileOf = c => tiles.find(x => x.l.includes(c))?.t;
  function draw() {
    for (const { t, n: no, l } of tiles) {
      const on = l.filter(c => chosen.has(c)), got = l.some(have.has); t.classList.toggle('on', on.length > 0); t.classList.toggle('got', got); t.setAttribute('aria-pressed', on.length > 0);
      const all = sumOf(on), one = every ? l[0] : on.length === 1 ? on[0] : null; t.lastElementChild.textContent = (one ? code(no, one) : short(no)) + (all > 1 ? ` ×${all}` : !every && one && one !== l[0] && code(no, one) === short(no) ? ' •' : '');
      t.setAttribute('aria-label', `${name(l[0])}, ${short(no)}${every ? `, ${label(l[0])}${all > 1 ? `, ${all} times` : ''}` : on.length ? `, ${on.map(c => (n(c) > 1 ? `${n(c)} times ` : '') + label(c)).join(' and ')}` : ''}${got ? ', you have it' : ''}`);
    }
    copies(); const l = [...chosen], fresh = l.filter(c => !have.has(c)), old = l.length - fresh.length, all = l.reduce((a, c) => a + gain(c), 0), sum = l.reduce((a, c) => a + (c.price ?? 0) * gain(c), 0);
    add.disabled = !all; add.textContent = all ? `Add ${some(all, 'card')}` : 'Add cards';
    had.hidden = !old; if (old) { $('#had span').textContent = old === l.length ? `${old === 1 ? 'It’s' : 'They’re all'} in your collection already.` : `${old === 1 ? 'One of them is' : `${old.toLocaleString('en-US')} of them are`} in your collection already.`; for (const b of had.querySelectorAll('button')) b.setAttribute('aria-pressed', (b.dataset.more === '1') === more); }
    return { fresh, sum, all, old };
  }
  // How many come in for a card: all that were typed. Or, if someone typed all there are of those that are here already, only what's missing.
  function gain(c) { return !have.has(c) || more ? n(c) : Math.max(0, n(c) - copiesOf(c)); }
  const spares = (all, fresh) => [fresh ? some(fresh, 'new card') : '', all > fresh ? some(all - fresh, 'spare') : ''].filter(Boolean).join(' and ');
  function tellAll(r = {}) {
    told = r; const { lead, unknown = [], none = [], last, other = [] } = r, { fresh, sum, all, old } = draw(), parts = []; if (lead) parts.push(lead); else if (all) parts.push(`${spares(all, fresh.length)}${sum ? `, ${usd(sum)}` : ''}.`); else if (old) parts.push('Nothing to add.');
    if (unknown.length) parts.push(`No ${unknown.slice(0, 5).join(', ')}${unknown.length > 5 ? ' and more' : ''} in this set.`); for (const [n, v] of none.slice(0, 3)) parts.push(`${short(n)} has no ${LETTER[v]}.`);
    const more = last ? alike(last, map) : [], typed = more.find(([k]) => k.includes('/'))?.[0]; if (more.length) parts.push(`${last} is also ${more.length > 2 ? `on ${more.length} other cards` : more.map(([, [c]]) => name(c)).join(' and ')}: ${typed ? `type ${typed}${more.length > 1 ? ' and so on' : ''} or ` : ''}tap the picture.`);
    parts.push(...others(other)); say.textContent = parts.join(' '); if (parts.length && !lead) undone = null; undo.hidden = !undone;
  }
  // Numbers of another set: which card that is, with a button that adds it. Of three or more it's the set that's wrong.
  function others(l) {
    const parts = [], buttons = [], here = map.usual ? `: its cards are numbered /${map.usual}` : '';
    if (l.length > 2) parts.push(`${l.slice(0, 2).map(o => o.as).join(', ')} and ${l.length - 2} more aren’t from this set${here}. Choose their set above to add them.`);
    else for (const [i, o] of l.entries()) {
      look(o); const f = found.get(`${o.n}/${o.of}`), hits = f?.hits ?? []; if (!f) continue; if (!f.many) { if (!o.open) parts.push(`No ${o.as} in this set${here}.`); continue; }
      if (!hits.length) { parts.push(`${o.as} is in ${f.many} other sets. Choose yours above.`); continue; }
      const said = hits.map(h => `${name(h.list[0])} from ${h.set}`); parts.push(`${o.as} is ${said.length > 1 ? `${said.slice(0, -1).join(', ')} or ${said.at(-1)}` : said[0]}.`);
      hits.forEach((h, k) => buttons.push(`<button type="button" data-o="${i}" data-h="${k}">${esc(`Add ${hits.length > 1 || l.length > 1 ? said[k] : name(h.list[0])}`)}</button>`));
    }
    from.innerHTML = buttons.join(''); from.hidden = !buttons.length; return parts;
  }
  async function look(o) {
    const k = `${o.n}/${o.of}`, slug = shown; if (found.has(k)) return; found.set(k, null); let f = { many: 0, hits: [] };
    try {
      const [all, names] = await Promise.all([file('data/numbers.json'), sets]), at = elsewhere(o, all, names).filter(s => s !== slug), lists = at.length > 6 ? [] : await Promise.all(at.map(async s => { const m = byNumber((await file(`data/sets/${s}.json`)).cards); return { set: names.get(s), list: m.get(k) ?? (counted(m.get(o.n) ?? [], o.n, o.of) ? m.get(o.n) : [...m].find(([n, l]) => n.startsWith(`${o.n}/`) && counted(l, o.n, o.of))?.[1]) }; }));
      const hits = lists.filter(h => h.list), own = map.get(o.n); f = { many: at.length > 6 ? at.length : hits.length, hits: hits.length > 3 ? [] : hits };
      // Sets of reprints: the list has only 58, on the card it says 58/102. It's the same card in another set, so it's right here too.
      if (shown === slug && own && !own.some(total) && hits.some(h => name(h.list[0]) === name(own[0]))) { also.add(k); f = { many: 1, hits: [{ set: names.get(slug), list: own }] }; }
    } catch (e) { console.warn(e); setTimeout(() => found.get(k) === f && found.delete(k), 4000); }
    if (shown !== slug) return; found.set(k, f); if (told.other?.some(x => x.n === o.n && x.of === o.of)) told.lead || !also.has(k) ? tellAll(told) : read();
  }
  had.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (!b) return; more = b.dataset.more === '1'; tellAll(readNumbers(field.value, map, also)); });
  const tapped = () => tellAll({ other: told.lead ? [] : told.other });
  // What changed in the text changes what's chosen. Cards someone tapped stay as they are.
  // done: nothing more comes behind what's there.
  function read(done) {
    const r = readNumbers(field.value + (done === true ? ' ' : ''), map, also); sync(r); tellAll(r);
    const t = r.at && tileOf(r.at); if (t && document.activeElement === field) grid.scrollTo({ top: t.offsetTop - grid.clientHeight / 2 + t.offsetHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  function sync({ times: now }) { for (const c of typed.keys()) if (!now.has(c)) chosen.delete(c); for (const c of now.keys()) if (!typed.has(c)) chosen.add(c); typed = now; }
  let open = null; // the number whose versions are shown
  function versions(n) {
    open = n; const l = n ? map.get(n) : []; sub.hidden = l.length < 2; if (l.length < 2) return;
    sub.innerHTML = `<span>${esc(`${name(l[0])} ${short(n)}`)}</span>${l.map((c, i) => `<button type="button" aria-pressed="${chosen.has(c)}" data-v="${i}">${esc(label(c))}</button>`).join('')}`; sub.setAttribute('aria-label', `Versions of ${name(l[0])} ${short(n)}`);
  }
  field.addEventListener('focus', load); pick.addEventListener('change', () => { field.value = (told.other ?? []).map(o => o.as + o.v.toLowerCase() + (o.times > 1 ? `x${o.times}` : '')).join(' '); load().then(() => field.focus({ preventScroll: true })); });
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && add.disabled && shown && map.size) { e.preventDefault(); read(true); } }); // a form isn't sent while its button is off, and then nothing would say why
  field.addEventListener('input', () => { versions(null); shown ? read() : load(); });
  grid.addEventListener('click', e => { const t = e.target.closest('[data-n]'); if (!t) return; if (every) { const [c] = tiles[t.dataset.i].l; chosen.has(c) ? chosen.delete(c) : chosen.add(c); tapped(); return; } const l = map.get(t.dataset.n), on = l.filter(c => chosen.has(c)); if (!on.length) chosen.add(l[0]); else if (l.length < 2 || open === t.dataset.n) for (const c of on) chosen.delete(c); tapped(); versions(l.some(c => chosen.has(c)) ? t.dataset.n : null); });
  each.addEventListener('click', e => { const b = e.target.closest('[data-each]'); if (b && (b.dataset.each === '1') !== every) { prints(b.dataset.each === '1'); redraw(); } });
  sub.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const c = map.get(open)[b.dataset.v]; chosen.has(c) ? chosen.delete(c) : chosen.add(c); b.setAttribute('aria-pressed', chosen.has(c)); tapped(); });
  $('form').addEventListener('submit', e => {
    e.preventDefault(); if (/\S$/.test(field.value)) read(true); copies(); const list = [...chosen].map(c => ({ c, by: gain(c), was: copiesOf(c) })).filter(x => x.by); if (!list.length) return;
    const { unknown, other = [] } = told, text = field.value; field.value = ''; chosen.clear(); typed.clear(); versions(null); put(list, { text, unknown, other: other.map(o => ({ ...o, open: false })) }); field.focus({ preventScroll: true });
  });
  // Into the collection. set: where they're from, if that isn't the chosen set. text: what stood in the field, for Undo.
  function put(list, { set, text, ...more }) {
    const into = enter(list, { have, wish });
    if (!set) addedFrom(shown); const lit = new Set(list.map(x => x.c)); for (const { t, l } of tiles) if (l.some(c => lit.has(c))) t.classList.add('new'); setTimeout(() => { for (const t of grid.querySelectorAll('.new')) t.classList.remove('new'); }, 1500);
    draw(); changed(); undone = { ...into, text, set };
    const words = list.map(({ c, by, was }) => { const l = set ? [] : [...map.values()].find(l => l.includes(c)) ?? []; return [name(c) + (l.length && c !== l[0] ? ` (${label(c)})` : '') + (set ? ` from ${set}` : ''), by, was ? 0 : 1]; });
    tellAll({ ...more, lead: have.kept() ? addedWords(words, some) : 'This browser isn’t saving your cards. They’ll be gone when you close this page.' });
  }
  from.addEventListener('click', e => {
    const b = e.target.closest('[data-o]'); if (!b) return; const o = told.other[b.dataset.o], h = found.get(`${o.n}/${o.of}`).hits[b.dataset.h], c = (o.v && h.list.find(LETTERS[o.v])) || h.list[0], text = field.value, same = w => { const [n, of] = w.split('/'); return bare(n).replace(/[RPMH]$/, '') === o.n.replace(/[RPMH]$/, '') && norm(of) === o.of; }; have.list(); copies();
    // Out of the field with it; what else is typed there stays, and isn't added yet.
    field.value = text.replace(/([a-z]*\d+[a-z]?)\s*\/\s*([a-z]*\d+)(\s?[rpmh](?![a-z\d]))?(\s*[x×*]\s*\d{1,2})?/gi, (all, n, of) => same(`${n}/${of}`) ? '' : all).trim();
    const r = readNumbers(field.value, map, also); sync(r); put([{ c, by: o.times, was: copiesOf(c) }], { set: h.set, text, unknown: r.unknown, other: told.other.filter(x => x !== o) }); field.focus({ preventScroll: true });
  });
  undo.addEventListener('click', () => { if (!undone) return; const { list, text, set } = undone; takeBack(undone, { have, wish }); if (!set) for (const { c } of list) chosen.add(c); field.value = text; undone = null; changed(); read(); field.focus({ preventScroll: true }); });
  // The setting can also be changed further down the page.
  function redraw() { any?.then(a => a?.draw()); if (!shown || !map.size) return; if (prints() !== every) lay(); draw(); }
  // open: what this way needs comes now. focus: where the next number goes. from: the set whose binder is open now, or none. Somewhere else than the last time it starts empty.
  return box.adds = { draw: redraw, open: show, focus, from(set = null) {
    const moved = set !== place; place = page = set; turn(page ? 'set' : usual()); settle(); // the list of sets may still be on its way: then it settles when it's there
    if (moved || shown && shown !== pick.value) { shown = undone = null; asks++; map = new Map(); tiles = []; chosen.clear(); typed.clear(); told = {}; field.value = grid.innerHTML = say.textContent = ''; for (const x of [undo, had, from, sub, each]) x.hidden = true; draw(); }
    if (moved) any?.then(a => a?.clear());
  } };
}
