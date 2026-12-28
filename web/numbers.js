// "Add cards by number" on My collection: pick a set, type the numbers on the cards, and each one lights up among the set's cards.
// Everything up to `numbers` works without a page, for the tests.
import { copies, copiesOf, MANY, putCopies } from './copies.js';
import { address } from './pictures.js';
import { pathOf } from './share.js';

const bare = s => String(s ?? '').split('/')[0].replace(/\s+/g, '').toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
const end = c => c.id.split('-')[1] ?? '';
// The ordinary version first: the one a number means when nothing else is said.
const ORDER = ['n', 'u', 'h', 'uh', '1', '1h', 'r', ''], plain = c => /^(normal|holo|unlimited|)$/i.test(c.variant ?? ''), rank = c => (plain(c) ? 0 : 10) + (!plain(c) && /pattern/i.test(c.variant) ? 9 : ORDER.indexOf(end(c))) + (c.tags?.includes('prize') ? 40 : 0); // patterns after the reverse holo, as in the binder
// The letters behind a number, for the versions packs are full of.
const LETTERS = { R: c => end(c) === 'r' && !/pattern/i.test(c.variant ?? ''), P: c => /pok[eé] ball/i.test(c.variant ?? ''), M: c => /master ball/i.test(c.variant ?? ''), H: c => /h$/.test(end(c)) && !/pattern/i.test(c.variant ?? '') };
export const LETTER = { R: 'reverse holo', P: 'Poké Ball pattern', M: 'Master Ball pattern', H: 'holo' };

const add = (map, key, x) => { map.has(key) ? map.get(key).push(x) : map.set(key, [x]); return map; }, name = c => { const n = [bare(c.no), String(c.no ?? '').split('/')[0].trim()].find(n => n && c.name?.endsWith(` ${n}`)); return n ? c.name.slice(0, -n.length - 1) : c.name; }, total = c => String(c.no ?? '').split('/')[1]?.trim().toUpperCase() ?? '';
// A set's cards by their number: Map of number → its versions, the ordinary one first.
// In a few sets two cards have the same number (30th Celebration: Illumise 4/128 and Charizard 4/102). The one counted like most of the set keeps it, another one is under all that's printed on it, 4/102, or under its number and name.
export function byNumber(cards) {
  const same = new Map(), totals = new Map(), out = new Map(); for (const c of cards) if (bare(c.no)) { add(same, bare(c.no), c); totals.set(total(c), (totals.get(total(c)) ?? 0) + 1); }
  const usual = [...totals].reduce((a, x) => x[1] > a[1] ? x : a, ['', 0])[0];
  for (const [n, l] of same) {
    const each = [...l.sort((a, b) => rank(a) - rank(b)).reduce((m, c) => add(m, name(c), c), new Map()).values()].sort((a, b) => (total(b[0]) === usual) - (total(a[0]) === usual));
    each.forEach((g, i) => { const all = `${n}/${total(g[0])}`; out.set(!i ? n : total(g[0]) && total(g[0]) !== total(each[0][0]) && !out.has(all) ? all : `${n}|${name(g[0])}`, g); });
  }
  return out;
}
const short = key => key.split('|')[0]; // as it's printed
// What someone could type for this set, with numbers it has: "5 12r 25 31 to 34".
export function example(numbers) {
  const all = [...numbers.keys()].filter(k => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b); if (all.length < 10) return [...numbers.keys()].slice(0, 3).map(short).join(' '); const at = p => all[Math.floor((all.length - 1) * p)];
  const r = all.filter(n => numbers.get(String(n)).some(LETTERS.R)), last = all.findLast(n => n <= at(.7) && [1, 2, 3].every(k => numbers.has(String(n + k)))); return [at(.1), r.length ? `${r[Math.floor(r.length * .3)]}r` : at(.3), at(.45), last ? `${last} to ${last + 3}` : at(.7)].join(' ');
}
export const alike = (n, numbers) => [...numbers].filter(([k]) => k.startsWith(`${n}/`) || k.startsWith(`${n}|`)); // the other cards with this number
// Whether a set can be entered by number: most cards have one, and it nearly always means one card. Not so in a trainer kit, where both half decks start at 1.
export function countable(cards) { const keys = [...byNumber(cards).keys()], n = keys.filter(k => !/[/|]/.test(k)).length; return n >= 10 && keys.length - n <= n / 2 && cards.filter(c => !bare(c.no)).length <= cards.length / 4; }
// "173, 25r tg5 175 to 178 30 30 31x3" → { cards, times: how often each was typed (Map), last: the number typed last, unknown: ['999'], none: [['25', 'R']], at: the card typed last }. A number at the very end may not be finished: it isn't called unknown yet.
export function readNumbers(text, numbers) {
  const times = new Map(), unknown = [], none = []; let last = null, at = null;
  // What's behind the slash only matters for a number that isn't the only one of its kind. Before one there can be letters and a space (Trading Card Game Classic: CLB 1).
  const flat = ` ${text.toUpperCase().replace(/\b([A-Z]{2,})\s+(\d+)/g, (all, l, n) => numbers.has(bare(l + n)) ? l + n : all)} `.replace(/([A-Z]*\d+[A-Z]?)\s*\/\s*([A-Z]*\d+)([RPMH]?)(?![\dA-WYZ])/g, (_, n, of, v) => ` ${numbers.has(`${bare(n)}/${of}`) ? `${bare(n)}/${of}` : n}${v} `).replace(/(\d)\s+([RPMH])(?![\dA-Z])/g, (all, n, v) => numbers.has(v) ? all : n + v).replace(/(?<![A-Z\d])([A-Z]*)(\d+)\s*(?:-|–|—|\bTO\b)\s*(?:\1)?(\d+)([RPMH]?)(?:\s*[X×*]\s*(\d{1,2}))?(?![\dA-Z])/g, (all, pre, a, b, v, times) => +b >= +a && b - a < 1000 ? ` ${Array.from({ length: b - a + 1 }, (_, i) => Array(Math.max(1, +(times ?? 1))).fill(`~${pre}${+a + i}${v}`).join(' ')).join(' ')} ` : all)
    .replace(/((?:[A-Z]*\d+\/)?[A-Z]*\d+[RPMH]?)\s*[X×*]\s*(\d{1,2})(?![\dA-Z])/g, (_, w, n) => ` ${Array(Math.max(1, +n)).fill(w).join(' ')} `);
  const words = flat.split(/[^A-Z\d~!?/]+/).filter(w => w && w !== '/'), open = /[A-Z\d]\s$/.test(flat) && !/\s$/.test(text);
  words.forEach((w, i) => {
    const ranged = w[0] === '~', n = w.includes('/') && (numbers.has(w) || numbers.has(w.replace(/[RPMH]$/, ''))) ? w : bare(w.replace('~', '')), v = !numbers.has(n) && LETTERS[n.at(-1)] && numbers.has(n.slice(0, -1)) ? n.at(-1) : '', no = v ? n.slice(0, -1) : n, list = numbers.get(no);
    if (!list) { if (!ranged && !(open && i === words.length - 1)) unknown.push(w); return; }
    const hit = v ? list.find(LETTERS[v]) : list[0]; if (hit) { times.set(hit, Math.min(MANY, (times.get(hit) ?? 0) + 1)); last = no; at = hit; } else if (!ranged) none.push([no, v]);
  });
  return { cards: [...times.keys()], times, last, at, unknown: [...new Set(unknown)], none };
}

// api: file(address), some(n, one), usd, esc, have, wish, store, changed(), badge(card): a version's symbols, prints(on?): every version, or one picture per card; with on, that's what it is from now on
export function numbers(box, { file, some, usd, esc, have, wish, store, changed, badge, prints }) {
  const $ = q => box.querySelector(q), pick = $('select'), field = $('#nos'), grid = $('#set'), say = $('#lit'), add = $('#add'), undo = $('#unadd'), had = $('#had'), sub = $('#versions'), each = $('#each'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let more = true, tiles = [], every = true, map = new Map(), chosen = new Set(), typed = new Map(), shown = null, undone = null, asked = 0;
  const n = c => typed.get(c) ?? 1, sumOf = l => l.reduce((a, c) => a + n(c), 0); // a card that was tapped is one
  // What to type for a card: 25, 25r.
  const code = (n, c) => { const l = map.get(n), k = c === l[0] ? '' : Object.keys(LETTERS).find(k => l.find(LETTERS[k]) === c) ?? ''; return short(n) + k.toLowerCase(); };
  const label = c => c.variant || (end(c) === 'r' ? 'Reverse Holo' : /h$/.test(end(c)) ? 'Holo' : 'Normal');

  // The sets, newest first, by era.
  const sets = file('data/shelves.json').then(({ sets, eras }) => {
    const list = sets.filter(s => !s.mixed).sort((a, b) => b.d - a.d), want = new URLSearchParams(location.search).get('set') ?? store.get('binder-numbers') ?? '', names = new Map(eras.map(e => [e.slug ?? e.id, e.name])), by = new Map();
    for (const s of list) (by.get(s.era) ?? by.set(s.era, []).get(s.era)).push(s);
    pick.innerHTML = [...by].map(([e, l]) => `<optgroup label="${esc(names.get(e) ?? e)}">${l.map(s => `<option value="${esc(s.slug)}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
    pick.value = list.some(s => s.slug === want) ? want : list[0].slug; pick.disabled = false; if (new URLSearchParams(location.search).get('set')) load();
  }).catch(() => { say.textContent = 'The sets didn’t load. Please reload the page.'; });

  async function load() {
    await sets; const slug = pick.value; if (shown === slug) return; const me = ++asked; shown = slug; store.set('binder-numbers', slug); chosen.clear(); typed.clear(); sub.hidden = true; $('#inbinder').href = pathOf(`set=${slug}`); $('#inbinder').hidden = false; grid.hidden = false; grid.setAttribute('aria-busy', true);
    try { const { cards } = await file(`data/sets/${slug}.json`); if (me !== asked) return; map = byNumber(cards); } catch { if (me === asked) { shown = null; say.textContent = 'That set didn’t load. Please try again.'; } return; } finally { if (me === asked) grid.removeAttribute('aria-busy'); }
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
  function tellAll({ unknown = [], none = [], last } = {}) {
    const { fresh, sum, all, old } = draw(), parts = []; if (all) parts.push(`${spares(all, fresh.length)}${sum ? `, ${usd(sum)}` : ''}.`); else if (old) parts.push('Nothing to add.');
    if (unknown.length) parts.push(`No ${unknown.slice(0, 5).join(', ')}${unknown.length > 5 ? ' and more' : ''} in this set.`); for (const [n, v] of none.slice(0, 3)) parts.push(`${short(n)} has no ${LETTER[v]}.`);
    const more = last ? alike(last, map) : [], typed = more.find(([k]) => k.includes('/'))?.[0]; if (more.length) parts.push(`${last} is also ${more.length > 2 ? `on ${more.length} other cards` : more.map(([, [c]]) => name(c)).join(' and ')}: ${typed ? `type ${typed}${more.length > 1 ? ' and so on' : ''} or ` : ''}tap the picture.`);
    say.textContent = parts.join(' '); undo.hidden = !undone; if (parts.length) { undone = null; undo.hidden = true; }
  }
  had.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (!b) return; more = b.dataset.more === '1'; tellAll(readNumbers(field.value, map)); });
  // What changed in the text changes what's chosen. Cards someone tapped stay as they are.
  function read() {
    const r = readNumbers(field.value, map), now = r.times; for (const c of typed.keys()) if (!now.has(c)) chosen.delete(c); for (const c of now.keys()) if (!typed.has(c)) chosen.add(c); typed = now; tellAll(r);
    const t = r.at && tileOf(r.at); if (t && document.activeElement === field) grid.scrollTo({ top: t.offsetTop - grid.clientHeight / 2 + t.offsetHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  let open = null; // the number whose versions are shown
  function versions(n) {
    open = n; const l = n ? map.get(n) : []; sub.hidden = l.length < 2; if (l.length < 2) return;
    sub.innerHTML = `<span>${esc(`${name(l[0])} ${short(n)}`)}</span>${l.map((c, i) => `<button type="button" aria-pressed="${chosen.has(c)}" data-v="${i}">${esc(label(c))}</button>`).join('')}`; sub.setAttribute('aria-label', `Versions of ${name(l[0])} ${short(n)}`);
  }
  field.addEventListener('focus', load); pick.addEventListener('change', () => { field.value = ''; load().then(() => field.focus({ preventScroll: true })); }); field.addEventListener('input', () => { versions(null); shown ? read() : load(); });
  grid.addEventListener('click', e => { const t = e.target.closest('[data-n]'); if (!t) return; if (every) { const [c] = tiles[t.dataset.i].l; chosen.has(c) ? chosen.delete(c) : chosen.add(c); tellAll(); return; } const l = map.get(t.dataset.n), on = l.filter(c => chosen.has(c)); if (!on.length) chosen.add(l[0]); else if (l.length < 2 || open === t.dataset.n) for (const c of on) chosen.delete(c); tellAll(); versions(l.some(c => chosen.has(c)) ? t.dataset.n : null); });
  each.addEventListener('click', e => { const b = e.target.closest('[data-each]'); if (b && (b.dataset.each === '1') !== every) { prints(b.dataset.each === '1'); redraw(); } });
  sub.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const c = map.get(open)[b.dataset.v]; chosen.has(c) ? chosen.delete(c) : chosen.add(c); b.setAttribute('aria-pressed', chosen.has(c)); tellAll(); });
  $('form').addEventListener('submit', e => {
    e.preventDefault(); copies(); const list = [...chosen].map(c => ({ c, by: gain(c), was: copiesOf(c) })).filter(x => x.by), fresh = list.filter(x => !x.was).map(x => x.c), all = list.reduce((a, x) => a + x.by, 0); if (!all) return;
    const wished = fresh.filter(wish.has), text = field.value, o = { ...copies() }; for (const { c, by, was } of list) if (was + by > 1) o[c.id] = was + by;
    if (fresh.length) have.markAll(fresh, true); if (wished.length) wish.markAll(wished, false); putCopies(o);
    const lit = new Set(list.map(x => x.c)); for (const { t, l } of tiles) if (l.some(c => lit.has(c))) t.classList.add('new'); setTimeout(() => { for (const t of grid.querySelectorAll('.new')) t.classList.remove('new'); }, 1500);
    field.value = ''; chosen.clear(); typed.clear(); versions(null); draw(); changed(); undone = { list, fresh, wished, text }; undo.hidden = false; field.focus({ preventScroll: true });
    say.textContent = have.kept() ? `${some(all, 'card')} added${all > fresh.length ? `: ${spares(all, fresh.length)}` : ''}.` : 'This browser isn’t saving your cards. They’ll be gone when you close this page.';
  });
  undo.addEventListener('click', () => { if (!undone) return; const { list, fresh, wished, text } = undone, o = { ...copies() }; for (const { c, was } of list) if (was > 1) o[c.id] = was; else delete o[c.id]; putCopies(o); if (fresh.length) have.markAll(fresh, false); if (wished.length) wish.markAll(wished, true); for (const { c } of list) chosen.add(c); field.value = text; undone = null; changed(); read(); field.focus({ preventScroll: true }); });
  // The setting can also be changed further down the page.
  function redraw() { if (!shown || !map.size) return; if (prints() !== every) lay(); draw(); }
  return { draw: redraw, open: load };
}
