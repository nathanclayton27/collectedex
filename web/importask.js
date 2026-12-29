// The questions "My collection" asks about a list from another app, when lines of it don't fit: "Is that 151?", "Only a typo?", "Which Umbreon is it?". What to ask comes from importguess.js; here it's put on the page, and the numbers beside it go up with each answer.
// Nothing leaves the device, and nothing is added before someone presses "Add them". Every answer can be taken back.
import { getJson } from './pages.js';
import { style } from './get.js';
import { address, marked } from './pictures.js';
import { matchList, saidOf } from './importer.js';
import { byNumber, catalogOf, groupsOf, nameOf, severalOf, typoOf } from './importguess.js';

let css; const styled = () => css ??= style(new URL('./importask.css', import.meta.url)).catch(e => { css = null; throw e; });
const calm = matchMedia('(prefers-reduced-motion:reduce)'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nf = new Intl.NumberFormat('en-US').format, some = (n, one) => `${nf(n)} ${one}${n === 1 ? '' : 's'}`;
const BACK = 'cubic-bezier(.2,.9,.3,1.25)', play = (el, frames, o) => el?.animate(frames, { fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)', ...o, ...(calm.matches && { duration: 0, delay: 0 }) });
const ON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const FEW = 8, SETS_AHEAD = 12; // FEW: so many questions about single cards at most, SETS_AHEAD: so many sets are looked up before the first question
const pictureOf = c => c.img ? marked(address(c.img), c.st) : '', shown = (src, alt = '') => src ? `<img crossorigin="anonymous" src="${esc(src)}" alt="${esc(alt)}" decoding="async">` : '<i class="ak-none"></i>';
const bracketed = s => (String(s ?? '').match(/[([][^)\]]*[)\]]/g) ?? []).join(' '), wordsIn = r => [r.name, r.no, r.set || r.code].filter(Boolean).join(', ');
const yesTo = n => n === 1 ? 'Yes' : n === 2 ? 'Yes, both' : `Yes, all ${nf(n)}`, out = n => n === 1 ? 'Leave it out' : 'Leave them out';

// rows: the list's lines, result: what matchList made of them. world: { all, sets, groups, cardsOf }. box: where to put it. left(missing): shows the lines that are left. add(found, missing), cancel(): what the two buttons do.
// → false when there's nothing to ask.
export async function questions({ rows, result, world, box, left, add, cancel }) {
  const [titles, numbers] = await Promise.all([getJson('data/titles.json'), getJson('data/numbers.json'), styled()]), catalog = catalogOf({ rows: titles.rows, numbers, sets: world.sets }), about = new Map(world.sets.map(s => [s.slug, s]));
  const price = new Map(world.all.sets.flatMap(([, row]) => row ? row.split(';').map(x => { const [id, , p] = x.split('|'); return [id, +p || 0]; }) : [])), files = new Map(), cardsIn = async slug => { if (!files.has(slug)) files.set(slug, await world.cardsOf(slug)); return files.get(slug); };
  const g = groupsOf(result.missing, catalog), match = (list, known) => matchList(list, { ...world, cardsOf: cardsIn, known });
  // One line, read as if it said this card: the rules for its printing stay the importer's.
  const as = async (row, card, slug) => { const r = await match([{ ...row, pid: '', name: `${nameOf(card)} ${bracketed(row.name)}`, no: card.no ?? '', set: slug, code: '' }], new Map([[slug.replace(/-/g, ' '), slug]])); return r.found[0] ? { ...r.found[0], row } : { row, id: card.id, open: false }; };

  // ── the questions ── { rows, ready(): gets what's to be seen, title, html, options }, answers: { hits: the lines it found, slug }
  const looks = new Map(), look = (g, slug) => { const k = `${g.key}|${slug}`; if (!looks.has(k)) looks.set(k, match(g.rows, new Map([[g.key, slug]])).then(async r => { const by = new Map((await cardsIn(slug)).map(c => [c.id, c])), seen = new Set(); return { hits: r.found, missing: r.missing, cards: r.found.map(f => by.get(f.id)).filter(c => c?.img).sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).filter(c => !seen.has(nameOf(c)) && seen.add(nameOf(c))) }; }).catch(e => { looks.delete(k); throw e; })); return looks.get(k); };
  const answers = []; let at = 0, busy = false; const setQs = g.sets.map(s => ({ kind: s.guess ? 'set' : 'which', ...s }));
  // What's found and what's left with these answers.
  function state(list = answers) { const found = [...result.found, ...list.flatMap(a => a.hits ?? [])], done = new Set(found.map(f => f.row)), missing = [...result.missing.filter(m => !list.some(a => a.missing?.some(x => x.row === m.row))), ...list.flatMap(a => a.missing ?? [])].filter(m => !done.has(m.row)); return { found, missing }; }
  // The questions after those about sets: names a letter off, all in one, and lines that could be one of a few cards.
  async function after({ missing }) {
    const typos = [], picks = new Map(), tried = new Set(), at = new Map(); // a list can have the same line hundreds of times
    for (const m of missing) { if (!m.set) continue; const cards = await cardsIn(m.set); if (!at.has(m.set)) at.set(m.set, byNumber(cards)); const t = m.why === 'card' && typoOf(m.row, at.get(m.set), catalog); if (t) { typos.push({ ...t, row: m.row, set: m.set }); continue; } if (m.why !== 'several' && m.row.no) continue; const k = `${saidOf(m.row)}|${m.row.name}|${m.row.print}`; if (picks.has(k)) { picks.get(k).rows.push(m.row); continue; } if (tried.has(k)) continue; tried.add(k); const l = severalOf(m.row, cards), one = [...Map.groupBy(l, c => c.grp ?? c.id).values()].map(v => v[0]); if (one.length && one.length <= 6 && !(m.why === 'card' && /#|\b\d/.test(m.row.name))) picks.set(k, { rows: [m.row], cards: one.map(card => ({ card, slug: m.set })) }); }
    const alone = []; for (const a of g.alone) { const cards = []; for (const h of a.hits) { const c = (await cardsIn(h.set.slug)).find(c => c.no === h.no && nameOf(c).replace(/[★◇]/g, '').trim() === nameOf({ name: h.name, no: h.no }).replace(/[★◇]/g, '').trim()) ?? (await cardsIn(h.set.slug)).find(c => c.no === h.no); if (c) cards.push({ card: c, slug: h.set.slug }); } if (cards.length) alone.push({ rows: a.rows, cards }); }
    const left = new Set(missing.map(m => m.row));
    return [...(typos.length ? [{ kind: 'typo', rows: typos.map(t => t.row), typos }] : []), ...[...picks.values(), ...alone].filter(p => p.rows.every(r => left.has(r))).sort((a, b) => b.rows.length - a.rows.length).slice(0, FEW).map(p => ({ kind: 'pick', ...p }))];
  }
  // How many there will be is worked out as if the next guesses were right. Once the sets are done it's certain.
  let later = []; async function plan() { if (at <= setQs.length) later = await after(state([...answers, ...await Promise.all(setQs.slice(at, at + SETS_AHEAD).filter(q => q.guess).map(q => look(q, q.guess)))])); }
  await plan(); if (!setQs.length && !later.length) return false;
  const list = () => [...setQs, ...later];

  // ── the page ──
  box.innerHTML = '<div class="ak-found"><p class="ak-much"><b></b><span></span></p><div class="ak-track" aria-hidden="true"><i></i></div><p class="ak-cash"><b></b> for <span></span></p><p class="ak-acts"><button type="button" class="ak-main" data-do="add">Add them</button><button type="button" class="ak-quiet" data-do="cancel">Cancel</button></p></div><div class="ak-stack"></div><p class="sr" role="status"></p>';
  const $ = q => box.querySelector(q), $$ = q => [...box.querySelectorAll(q)], now = {};
  function run(q, to, say) { const el = $(q), from = now[q]; now[q] = to; if (from === undefined || calm.matches || from === to) { el.textContent = say(to); return; } const t0 = performance.now(), step = t => { if (now[q] !== to || !el.isConnected) return; const k = Math.min(1, (t - t0) / 700); el.textContent = say(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  function sums(first) {
    const { found, missing } = state(), ids = new Set(found.map(f => f.id)), usd = [...ids].reduce((a, id) => a + (price.get(id) ?? 0), 0); run('.ak-much b', found.length, nf); $('.ak-much span').textContent = `of ${some(rows.length, 'line')} found`; run('.ak-cash b', Math.round(usd), n => `$${nf(n)}`); run('.ak-cash span', ids.size, n => `${nf(n)} different card${ids.size === 1 ? '' : 's'}`); $('.ak-track i').style.transform = `scaleX(${found.length / rows.length})`; $('.ak-main').disabled = !found.length;
    if (!first) $('[role=status]').textContent = `${nf(found.length)} of ${some(rows.length, 'line')} found`; left(missing);
  }
  const fan = cards => `<div class="ak-row5">${cards.slice(0, 5).map(c => `<figure>${shown(pictureOf(c))}<figcaption><b>${esc(nameOf(c))}</b> ${esc(c.pn ?? c.no)}</figcaption></figure>`).join('')}</div>`, logo = s => s.logo ? `<img class="ak-emb" crossorigin="anonymous" src="${esc(address(s.logo))}" alt="${esc(s.name)}">` : `<b class="ak-emb">${esc(s.name)}</b>`, said = (text, n) => `<p class="ak-said"><small>Your sheet says</small><b>${esc(text)}</b>${n > 1 ? `<small>${some(n, 'line')}</small>` : ''}</p>`;
  async function face(q) {
    if (q.kind === 'set') { const s = about.get(q.guess), r = await look(q, q.guess), n = r.hits.length; return { title: `Is that ${s.name}?`, yes: yesTo(n), html: `<div class="ak-guess">${said(q.said, q.rows.length)}<span class="ak-arrow">${ON}</span><p class="ak-being">${logo(s)}<small>${Math.floor(s.d / 100)}, ${some(s.cards, 'card')}</small></p></div>${fan(r.cards)}${n < q.rows.length ? `<p class="ak-fact">${nf(n)} of ${nf(q.rows.length)} fit</p>` : ''}`, take: async () => ({ hits: r.hits, missing: r.missing }) }; }
    if (q.kind === 'which') { const l = (await Promise.all(q.near.map(async n => ({ s: about.get(n.slug), r: await look(q, n.slug) })))).filter(x => x.r.hits.length).sort((a, b) => b.r.hits.length - a.r.hits.length); return { title: 'Which set is it?', html: `<div class="ak-guess">${said(q.said, q.rows.length)}</div><div class="ak-picks ak-sets">${l.map(({ s, r }, i) => `<button type="button" data-i="${i}">${logo(s)}<b>${esc(s.name)}</b><small>${nf(r.hits.length)} of ${nf(q.rows.length)} fit</small></button>`).join('')}</div>`, take: async i => ({ hits: l[i].r.hits, missing: l[i].r.missing }) }; }
    if (q.kind === 'typo') { const many = q.typos.length, few = q.typos.slice(0, many > 10 ? 9 : 10); return { title: many === 1 ? `Is that ${q.typos[0].name}?` : 'Only typos?', yes: yesTo(many), html: `<div class="ak-slips">${few.map(t => `<figure>${shown(pictureOf(t.cards.find(c => c.img) ?? t.cards[0]))}<figcaption><s>${esc(t.row.name)}</s><b>${esc(t.name)}</b></figcaption></figure>`).join('')}${many > few.length ? `<p class="ak-fact">and ${nf(many - few.length)} more</p>` : ''}</div>`, take: async () => ({ hits: await Promise.all(q.typos.map(t => as(t.row, t.cards[0], t.set))) }) }; }
    const names = q.cards.map(x => nameOf(x.card).split(' ')); let k = 0; while (k < names[0].length && names.every(n => n[k] === names[0][k])) k++; const who = names[0].slice(0, k).join(' ') || 'card', one = q.cards.length === 1;
    return { title: one ? `Is it this ${who}?` : `Which ${who} is it?`, yes: one ? 'Yes' : '', html: `<div class="ak-guess">${said(wordsIn(q.rows[0]), q.rows.length)}</div><div class="ak-picks">${q.cards.map(({ card, slug }, i) => `<${one ? 'div' : `button type="button" data-i="${i}"`}>${shown(pictureOf(card))}<b>${esc(nameOf(card))}</b><small>${esc([about.get(slug).name, card.pn ?? card.no].filter(Boolean).join(' · '))}</small></${one ? 'div' : 'button'}>`).join('')}</div>`, take: async (i = 0) => ({ hits: await Promise.all(q.rows.map(r => as(r, q.cards[i].card, q.cards[i].slug))) }) };
  }
  let open = null; // what's asked now
  async function show(moves = true) {
    const all = list(), q = all[at], deck = $('.ak-stack'), more = all.length - at; let f;
    if (q) { try { f = await face(q); } catch (e) { console.warn(e); deck.innerHTML = '<div class="ak-quest"><h3>That didn’t load.</h3><p class="ak-ends"><button type="button" class="ak-main" data-do="retry">Try again</button></p></div>'; return; } }
    if (!q) {
      const { missing } = state(), n = missing.length, pics = [...new Set(answers.flatMap(a => a.pics ?? []))]; open = null;
      deck.innerHTML = `<div class="ak-quest ak-over"><div class="ak-flood" aria-hidden="true">${pics.slice(0, 27).map(p => shown(p)).join('')}</div><h3>${!n ? 'All in.' : n === 1 ? 'All in, but one.' : `${nf(n)} lines are left.`}</h3><p class="ak-ends"><button type="button" class="ak-quiet" data-do="again">Start over</button><button type="button" class="ak-quiet" data-do="back">Undo</button></p></div>`;
      $$('.ak-flood img').forEach((i, k) => play(i, [{ opacity: 0, transform: 'translateY(-60px) rotate(8deg)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: k * 26, easing: BACK })); return;
    }
    open = { q, ...f }; deck.innerHTML = `${more > 2 ? '<i class="ak-sheet ak-last"></i>' : ''}${more > 1 ? '<i class="ak-sheet"></i>' : ''}<div class="ak-quest" role="group" aria-labelledby="ask-t"><p class="ak-step">Question ${at + 1} of ${all.length}</p><h3 id="ask-t">${esc(f.title)}</h3>${f.html}<p class="ak-ends">${f.yes ? `<button type="button" class="ak-main" data-do="yes" aria-describedby="ask-t">${f.yes}</button>` : ''}<button type="button" class="ak-quiet" data-do="no">${out(q.rows.length)}</button>${at ? '<button type="button" class="ak-quiet" data-do="back">Undo</button>' : ''}</p></div>`;
    if (moves) { play($('.ak-quest'), [{ transform: 'translateY(16px) scale(.965)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 380 }); $$('.ak-row5 figure,.ak-slips figure,.ak-picks>*').forEach((el, i) => play(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 90 + i * 40 })); }
    const next = all[at + 1]; if (next) face(next).catch(() => {}); // its cards come while this one is read
  }
  async function answer(yes, i) {
    if (busy || !open) return; busy = true; const { q, take } = open, card = $('.ak-quest'), side = innerWidth < 700, gone = calm.matches ? null : card.animate([{ transform: 'none', opacity: 1 }, { transform: side ? `translateY(${yes ? -70 : 60}px) scale(.8)` : `translateX(${yes ? -150 : 130}px) rotate(${yes ? -4 : 3}deg) scale(.86)`, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
    try { const a = yes ? await take(i) : {}; answers[at] = { ...a, pics: yes ? [...new Set($$('.ak-row5 img,.ak-slips img,.ak-picks:not(.ak-sets) img').filter((x, k) => i === undefined || q.kind !== 'pick' || k === i).map(x => x.src))] : [] }; await gone?.finished.catch(() => {}); at++; await plan(); sums(); await show(); } catch (e) { console.warn(e); await show(false); }
    busy = false; focus();
  }
  const focus = () => ($('.ak-ends .ak-main') ?? $('.ak-picks button') ?? (open ? $('.ak-ends button') : $('.ak-found .ak-main')))?.focus({ preventScroll: true });
  async function back(n) { if (busy) return; busy = true; at = n; answers.length = n; await plan(); sums(); await show(); busy = false; focus(); }
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.do; if (b.dataset.i) answer(true, +b.dataset.i); else if (k === 'yes') answer(true); else if (k === 'no') answer(false); else if (k === 'back') back(at - 1); else if (k === 'again') back(0); else if (k === 'retry') show(); else if (k === 'add') { const s = state(); if (!busy) add(s.found, s.missing); } else if (k === 'cancel') cancel(); };
  box.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.replaceWith(e.target.className === 'ak-emb' ? Object.assign(document.createElement('b'), { className: 'ak-emb', textContent: e.target.alt }) : Object.assign(document.createElement('i'), { className: 'ak-none' })); }, true);
  sums(true); await show(false); return true;
}
