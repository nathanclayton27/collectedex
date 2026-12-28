// "Add cards by number" on My collection: pick a set, type the numbers on the cards, and each one lights up among the set's cards.
// Everything up to `numbers` works without a page, for the tests.
import { addCopies, MANY, setCopies } from './copies.js';
import { address } from './pictures.js';

const bare = s => String(s ?? '').split('/')[0].trim().toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
const end = c => c.id.split('-')[1] ?? '';
// The ordinary version first: the one a number means when nothing else is said.
const ORDER = ['n', 'u', 'h', 'uh', '1', '1h', 'r', ''], plain = c => /^(normal|holo|unlimited|)$/i.test(c.variant ?? ''), rank = c => (plain(c) ? 0 : 10) + ORDER.indexOf(end(c)) + (c.tags?.includes('prize') ? 40 : 0);
// The letters behind a number, for the versions packs are full of.
const LETTERS = { R: c => end(c) === 'r' && !/pattern/i.test(c.variant ?? ''), P: c => /pok[eé] ball/i.test(c.variant ?? ''), M: c => /master ball/i.test(c.variant ?? ''), H: c => /h$/.test(end(c)) && !/pattern/i.test(c.variant ?? '') };
export const LETTER = { R: 'reverse holo', P: 'Poké Ball pattern', M: 'Master Ball pattern', H: 'holo' };

// A set's cards by their number: Map of number → its versions, the ordinary one first.
export function byNumber(cards) {
  const out = new Map(); for (const c of cards) { const n = bare(c.no); if (n) out.has(n) ? out.get(n).push(c) : out.set(n, [c]); }
  for (const l of out.values()) l.sort((a, b) => rank(a) - rank(b)); return out;
}
// "173, 25r tg5 175 to 178 30 30 31x3" → { cards, times: how often each was typed (Map), last: the number typed last, unknown: ['999'], none: [['25', 'R']] }. A number at the very end may not be finished: it isn't called unknown yet.
export function readNumbers(text, numbers) {
  const times = new Map(), unknown = [], none = []; let last = null;
  const flat = ` ${text.toUpperCase()} `.replace(/\/\s*[A-Z]*\d+/g, ' ').replace(/([A-Z]*)(\d+)\s*(?:-|–|—|\bTO\b)\s*\1(\d+)([RPMH]?)(?![\dA-Z])/g, (all, pre, a, b, v) => +b >= +a && b - a < 500 ? ` ${Array.from({ length: b - a + 1 }, (_, i) => `~${pre}${+a + i}${v}`).join(' ')} ` : all)
    .replace(/([A-Z]*\d+[RPMH]?)\s*[X×*]\s*(\d{1,2})(?![\dA-Z])/g, (_, w, n) => ` ${Array(Math.max(1, +n)).fill(w).join(' ')} `);
  const words = flat.split(/[^A-Z\d~!?]+/).filter(Boolean), open = /[A-Z\d]\s$/.test(flat) && !/\s$/.test(text);
  words.forEach((w, i) => {
    const ranged = w[0] === '~', n = bare(w.replace('~', '')), v = !numbers.has(n) && LETTERS[n.at(-1)] && numbers.has(n.slice(0, -1)) ? n.at(-1) : '', at = v ? n.slice(0, -1) : n, list = numbers.get(at);
    if (!list) { if (!ranged && !(open && i === words.length - 1)) unknown.push(w); return; }
    const hit = v ? list.find(LETTERS[v]) : list[0]; if (hit) { times.set(hit, Math.min(MANY, (times.get(hit) ?? 0) + 1)); last = at; } else if (!ranged) none.push([at, v]);
  });
  return { cards: [...times.keys()], times, last, unknown: [...new Set(unknown)], none };
}

// api: file(address), some(n, one), usd, esc, have, wish, store, changed()
export function numbers(box, { file, some, usd, esc, have, wish, store, changed }) {
  const $ = q => box.querySelector(q), pick = $('select'), field = $('#nos'), grid = $('#set'), say = $('#lit'), add = $('#add'), undo = $('#unadd'), again = $('#again'), sub = $('#versions'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let twice = [], map = new Map(), chosen = new Set(), typed = new Map(), shown = null, undone = null, asked = 0;
  const n = c => typed.get(c) ?? 1, sumOf = l => l.reduce((a, c) => a + n(c), 0); // a card that was tapped is one
  const label = c => c.variant || (end(c) === 'r' ? 'Reverse Holo' : /h$/.test(end(c)) ? 'Holo' : 'Normal'), name = c => c.no && c.name.endsWith(` ${bare(c.no)}`) ? c.name.slice(0, -bare(c.no).length - 1) : c.name;

  // The sets, newest first, by era.
  const sets = file('data/shelves.json').then(({ sets, eras }) => {
    const list = sets.filter(s => !s.mixed).sort((a, b) => b.d - a.d), want = new URLSearchParams(location.search).get('set') ?? store.get('binder-numbers') ?? '', names = new Map(eras.map(e => [e.slug ?? e.id, e.name])), by = new Map();
    for (const s of list) (by.get(s.era) ?? by.set(s.era, []).get(s.era)).push(s);
    pick.innerHTML = [...by].map(([e, l]) => `<optgroup label="${esc(names.get(e) ?? e)}">${l.map(s => `<option value="${esc(s.slug)}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
    pick.value = list.some(s => s.slug === want) ? want : list[0].slug; pick.disabled = false; if (new URLSearchParams(location.search).get('set')) load();
  }).catch(() => { say.textContent = 'The sets didn’t load. Please reload the page.'; });

  async function load() {
    await sets; const slug = pick.value, me = ++asked; if (shown === slug) return; shown = slug; store.set('binder-numbers', slug); chosen.clear(); typed.clear(); sub.hidden = true; grid.hidden = false; grid.setAttribute('aria-busy', true);
    try { const { cards } = await file(`data/sets/${slug}.json`); if (me !== asked) return; map = byNumber(cards); } catch { if (me === asked) { shown = null; say.textContent = 'That set didn’t load. Please try again.'; } return; } finally { if (me === asked) grid.removeAttribute('aria-busy'); }
    grid.scrollTop = 0; grid.innerHTML = [...map].map(([n, [c]]) => `<button type="button" data-n="${esc(n)}">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(address(c.img))}" alt="" draggable="false">` : `<b>${esc(name(c))}</b>`}<span>${esc(n)}</span></button>`).join('');
    for (const i of grid.querySelectorAll('img')) i.onerror = () => { i.replaceWith(Object.assign(document.createElement('b'), { textContent: name(map.get(i.closest('button').dataset.n)[0]) })); };
    read();
  }
  const tile = n => grid.querySelector(`[data-n="${CSS.escape(n)}"]`);
  function draw() {
    for (const t of grid.children) {
      const l = map.get(t.dataset.n), on = l.filter(c => chosen.has(c)), got = l.some(have.has); t.classList.toggle('on', on.length > 0); t.classList.toggle('got', got); t.setAttribute('aria-pressed', on.length > 0);
      const v = on.filter(c => c !== l[0]), all = sumOf(on); t.lastElementChild.textContent = t.dataset.n + (v.length || all > 1 ? ` ${all > 1 ? `×${all}` : Object.keys(LETTERS).find(k => LETTERS[k](v[0]))?.toLowerCase() ?? '•'}` : '');
      t.setAttribute('aria-label', `${name(l[0])}, ${t.dataset.n}${on.length ? `, ${on.map(c => (n(c) > 1 ? `${n(c)} times ` : '') + label(c)).join(' and ')}` : ''}${got ? ', you have it' : ''}`);
    }
    const fresh = [...chosen].filter(c => !have.has(c)), sum = fresh.reduce((a, c) => a + (c.price ?? 0) * n(c), 0), old = chosen.size - fresh.length;
    add.disabled = !fresh.length; add.textContent = fresh.length ? `Add ${some(sumOf(fresh), 'card')}` : 'Add cards';
    return { fresh, sum, old };
  }
  function tellAll({ unknown = [], none = [] } = {}) {
    const { fresh, sum, old } = draw(), parts = []; if (fresh.length) parts.push(`${some(fresh.length, 'new card')}${spare(fresh)}${sum ? `, ${usd(sum)}` : ''}.`); if (old) parts.push(`You already have ${old === 1 && !fresh.length ? 'that one' : some(old, 'other')}.`);
    if (unknown.length) parts.push(`No ${unknown.slice(0, 5).join(', ')}${unknown.length > 5 ? ' and more' : ''} in this set.`); for (const [n, v] of none.slice(0, 3)) parts.push(`${n} has no ${LETTER[v]}.`);
    offer([...chosen].filter(have.has));
    say.textContent = parts.join(' '); undo.hidden = !undone; if (parts.length) { undone = null; undo.hidden = true; }
  }
  const spare = l => { const k = sumOf(l) - l.length; return k ? ` and ${some(k, 'spare')}` : ''; };
  // Those there already: pulled once more, they're spares.
  function offer(l, all = sumOf(l)) { twice = l.map(c => [c, n(c)]); again.hidden = !l.length; again.textContent = all === 1 ? 'Count it as a spare' : l.length === 1 ? `Count ${all} spares of it` : `Count those ${all} as spares`; }
  again.addEventListener('click', () => { const l = twice; addCopies(l.flatMap(([c, k]) => Array(k).fill(c.id))); for (const [c] of l) { chosen.delete(c); typed.delete(c); } if (!chosen.size) field.value = ''; draw(); changed(); offer([]); say.textContent = `${some(l.reduce((a, x) => a + x[1], 0), 'spare')} added.`; field.focus({ preventScroll: true }); });
  // What changed in the text changes what's chosen. Cards someone tapped stay as they are.
  function read() {
    const r = readNumbers(field.value, map), now = r.times; for (const c of typed.keys()) if (!now.has(c)) chosen.delete(c); for (const c of now.keys()) if (!typed.has(c)) chosen.add(c); typed = now; tellAll(r);
    const t = r.last && tile(r.last); if (t && document.activeElement === field) grid.scrollTo({ top: t.offsetTop - grid.clientHeight / 2 + t.offsetHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  let open = null; // the number whose versions are shown
  function versions(n) {
    open = n; const l = n ? map.get(n) : []; sub.hidden = l.length < 2; if (l.length < 2) return;
    sub.innerHTML = `<span>${esc(`${name(l[0])} ${n}`)}</span>${l.map((c, i) => `<button type="button" aria-pressed="${chosen.has(c)}" data-v="${i}">${esc(label(c))}</button>`).join('')}`; sub.setAttribute('aria-label', `Versions of ${name(l[0])} ${n}`);
  }
  field.addEventListener('focus', load); pick.addEventListener('change', () => { field.value = ''; load().then(() => field.focus({ preventScroll: true })); }); field.addEventListener('input', () => { versions(null); shown ? read() : load(); });
  grid.addEventListener('click', e => { const t = e.target.closest('[data-n]'); if (!t) return; const l = map.get(t.dataset.n), on = l.filter(c => chosen.has(c)); if (!on.length) chosen.add(l[0]); else if (l.length < 2 || open === t.dataset.n) for (const c of on) chosen.delete(c); tellAll(); versions(l.some(c => chosen.has(c)) ? t.dataset.n : null); });
  sub.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const c = map.get(open)[b.dataset.v]; chosen.has(c) ? chosen.delete(c) : chosen.add(c); b.setAttribute('aria-pressed', chosen.has(c)); tellAll(); });
  $('form').addEventListener('submit', e => {
    e.preventDefault(); const fresh = [...chosen].filter(c => !have.has(c)), had = [...chosen].filter(have.has); if (!fresh.length) return; const wished = fresh.filter(wish.has); have.markAll(fresh, true); if (wished.length) wish.markAll(wished, false);
    const was = field.value, text = some(fresh.length, 'card') + spare(fresh); for (const c of fresh) if (n(c) > 1) setCopies(c.id, n(c));
    offer(had);
    for (const c of fresh) tile(bare(c.no))?.classList.add('new'); setTimeout(() => { for (const t of grid.querySelectorAll('.new')) t.classList.remove('new'); }, 1500);
    field.value = ''; chosen.clear(); typed.clear(); versions(null); draw(); changed(); undone = { fresh, wished, was }; undo.hidden = false; field.focus({ preventScroll: true });
    say.textContent = have.kept() ? `${text} added.${had.length ? ` You had ${had.length === 1 ? 'the other one' : `the other ${had.length}`} already.` : ''}` : 'This browser isn’t saving your cards. They’ll be gone when you close this page.';
  });
  undo.addEventListener('click', () => { if (!undone) return; have.markAll(undone.fresh, false); for (const c of undone.fresh) setCopies(c.id, 1); if (undone.wished.length) wish.markAll(undone.wished, true); for (const c of undone.fresh) chosen.add(c); field.value = undone.was; undone = null; changed(); read(); field.focus({ preventScroll: true }); });
  return { draw: () => shown && draw(), open: load };
}
