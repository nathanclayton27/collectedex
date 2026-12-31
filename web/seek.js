// The search (places.js opens it, on any page). On a phone it's the whole screen: what's found is a list that grows up from the field, the best match nearest to it. On a computer it's a row of large cards over the whole window (seekwide.css), the best match first. Before anything is typed there's what was opened from here last, popular binders, and a way to all of them.
import { lazy, style, uncover } from './get.js';
import { address, large } from './pictures.js';
import { kind as toKind, KINDS } from './places.js';
import { pathOf } from './share.js';
import { have } from './pages.js';
import { copies, copiesOf } from './copies.js';
import { binderOf, cardIn, index, load, loadTitles, needIndex, search, setPrizes, titleList, titlesReady, worth } from './app/data.js';
import { $, $$, app, calm, esc, ownSwipe, S, signs, store, total, usd } from './app/base.js';

const FEW = 12, KEPT = 3, NEAR = 5, wide = matchMedia('(min-width:560px) and (min-height:521px)'), nf = new Intl.NumberFormat('en-US').format; // toLocaleString makes a new one of these for every number, and there are many in a list
const DOORS = [['p', 'Pokémon'], ['set', 'Sets'], ['t', 'Trainers'], ['artist', 'Artists'], ['kind', 'Kinds of card'], ['c', 'Collections']]; // the tabs of the front page (browse.js)
let box, field, hits, before, line, say, phone, asked = 0, going = false; // say: for screen readers, going: a binder from here is about to open, line: what stands over the field for someone who has cards

// Large cards: a screen with finer dots gets the larger picture. The first NEAR come at once, the others when they come near.
const sharp = src => { const big = wide.matches && large(src); return big && big !== src ? ` srcset="${esc(src)} 245w, ${esc(big)} 600w" sizes="230px"` : ''; };
const img = (src, i = 0) => src ? `<img crossorigin="anonymous"${wide.matches && i >= NEAR ? ' loading="lazy"' : ''} src="${esc(src)}"${sharp(src)} alt="" decoding="async" draggable="false">` : '<span class="noimg"></span>';
const counted = list => { const c = list.filter(x => x.card).length, b = list.length - c, s = (n, w) => n ? `${n} ${w}${n > 1 ? 's' : ''}` : ''; return [s(b, 'binder'), s(c, 'card')].filter(Boolean).join(' and '); };
// What's in a binder: "Pokémon · 160 versions".
const size = (b, n) => { const w = worth({ ...b, now: null }), k = n ?? w.n; if (!Number.isFinite(k)) return esc(b.type); return `${esc(b.type)} · ${nf(k)} ${k === 1 ? w.what.replace(/s$/, '') : w.what}`; };
const price = b => { const w = worth({ ...b, now: null }); return `<em>${total(w.total)}<span>${w.part ?? ''}</span></em>`; };
const row = (x, i) => { const { b, kind, name, n, card, set, own } = x, r = tally(x); return own ? `<button type="button" class="own${lacks(r)}" data-open="${esc(b.key)}">${img()}<b>${esc(b.name)}</b><small>${esc(b.type)} · ${nf(own)} card${own === 1 ? '' : 's'}</small>${b.slots ? yours(x, r) : ''}</button>`
  : card ? `<button type="button" class="one" data-open="${esc(b.key)}" data-in="${esc(set.slug)}" data-no="${esc(card.no)}">${img()}<b>${signs(name)}</b><small>${esc(set.name)}${card.no ? ` <span>· ${esc(card.no)}</span>` : ''}</small>${yours(x)}</button>`
  : `<button type="button" class="${lacks(r)}" data-open="${esc(b.key)}"${kind ? ` data-kind="${esc(kind.slug)}"` : ''}>${img(b.src && address(b.src), i)}<b>${signs(name ?? b.name)}</b><small>${n && !r ? `${esc(b.type)} · ${nf(n)} card${n === 1 ? '' : 's'}` : size(b, r?.[1])}</small>${n ? '' : price(b)}${yours(x, r)}</button>`; };

// ── how much of it is someone's own ── A ring and "6 of 80" for a binder, words for a single card, as the binder itself says it. Counted from the files in data/in (seekown.js), which come after the results; their place is kept from the start. Someone without cards sees nothing of it.
let own = null, only = false, lists = null, shown = []; // only: the switch "Only what I have", shown: the results on show, in the order of their rows
const sorts = () => { if (!lists || !lists.n.length && titlesReady()) lists = { t: index.trainers, artist: index.artists, kind: index.kinds, c: index.collections, n: titleList() }; return lists; };
const counts = x => !x.card && !x.b.ids; // one's own binders and lists are counted here
// [how many are someone's own, of how many], or null while that isn't known. A binder of one's own: its pockets.
function tally(x) { if (!have.any() || x.card) return null; if (x.b.slots) { const l = x.b.slots.filter(Boolean); return [l.filter(id => have.has({ id, pid: id.split('-')[0] })).length, l.length]; } return counts(x) && own ? own.count(x.b.key, { lists: sorts(), id: x.b.key.startsWith('p=') ? (x.b.dexNo ??= index.pokemon.find(p => p.slug === x.b.slug)?.id) : undefined, kind: x.kind?.slug, frame: !x.kind && !!x.b.filter.frame, prints: S.prints, prizes: S.prizes }) : null; }
const lacks = r => r && !r[0] ? ' lack' : '';
// The same for a single card, once its binder is there: its pocket, or undefined.
const pocket = x => x.b.all && cardIn(x.b, x.set.slug, x.card.no, field.value);
function said(x, r) { if (!x.card) return !r ? '' : r[0] ? `${nf(r[0])} of ${nf(r[1])}` : 'None yet'; const c = pocket(x), k = c && copiesOf(c); return !c ? '' : k > 1 ? `You have ${nf(k)}` : k ? 'You have it' : 'Not yours yet'; }
// It's as wide as it can get from the start (min-width), so a number that comes later moves nothing. The ring, or the tick of a single card, is in the CSS: this list is drawn again for every letter.
function yours(x, r, late = '') {
  if (!have.any()) return ''; const text = said(x, r), yes = x.card ? /^You/.test(text) : r?.[0] > 0, most = x.card ? 0 : nf(r?.[1] ?? x.n ?? worth({ ...x.b, now: null }).n).length;
  return `<span class="yours${late}${!text ? '' : yes ? x.card ? ' yes tick' : ' yes' : ' no'}" style="${yes && !x.card ? `--v:${Math.max(6, r[0] / r[1] * 100).toFixed(1)};` : ''}min-width:${x.card ? 8.2 : Math.max(6.2, most * 1.2 + 3.3).toFixed(1)}em">${text}</span>`;
}
const rows = () => $$('button[data-open]', hits);
// The list, from its row number `from` on. A row that says the same as before stays as it is, picture and all: with every letter most of them do. Not those of single cards: what they say comes later, and hangs on what's typed.
const sheet = document.createElement('template');
function lay(list, from = 0, head = '') {
  if (!from) $('p', hits)?.remove(); const all = list.map((x, i) => row(x, i + from)), was = new Map(from ? [] : rows().filter(el => el.html).map(el => [el.html, el])), fresh = all.filter(h => !was.has(h)); sheet.innerHTML = fresh.join(''); const made = [...sheet.content.children]; let at = from ? null : hits.firstElementChild;
  for (const h of all) { let el = was.get(h); if (!el) { el = made.shift(); if (!el.matches('.one')) el.html = h; } if (el === at) at = at.nextElementSibling; else hits.insertBefore(el, at); }
  while (at) { const next = at.nextElementSibling; at.remove(); at = next; } if (head) hits.insertAdjacentHTML('afterbegin', head);
}
// The numbers have come: into the rows that are there.
function told() { const l = rows(); shown.slice(0, l.length).forEach((x, i) => { const r = tally(x), el = $('.yours', l[i]); if (!r || !el || el.textContent) return; l[i].html = null; l[i].classList.toggle('lack', !r[0]); el.outerHTML = yours(x, r, ' late'); if (!x.own) $('small', l[i]).innerHTML = size(x.b, r[1]); }); }
// Gets the files these results need. Says whether they came.
let kit = null;
async function ask(list) {
  try { const m = await (kit ??= lazy(() => import('./seekown.js'))); if (!own) { own = m.owner(); own.mine(have.list()); } await own.need(list.filter(counts).map(x => ({ key: x.b.key, kind: x.kind?.slug }))); return true; } catch (e) { if (!own) kit = null; console.warn(e); return false; }
}
// What of these is someone's own, as far as that's known: true, false or undefined.
const has = x => { if (x.b.ids && !x.b.slots) return true; if (x.card) { const c = x.b.all ? pocket(x) : undefined; return c === undefined ? x.b.all ? false : undefined : have.has(c); } const r = tally(x); return r ? r[0] > 0 : undefined; };
function count(r, list, more) { $('p', line).textContent = more ? 'Checking your cards…' : only && !list.length ? 'None of these are yours yet' : (r.foreign ? 'Only English cards are here. ' : '') + (r.close && !only ? 'Did you mean one of these?' : counted(list)); }
const refresh = () => { copies(); const mine = have.list(); own?.mine(mine); }; // some pages haven’t read the list before


function draw() {
  const typed = field.value, foreign = /\b(japan|jpn|jap\b|korea|chinese|german|french|ital|span)/i.test(typed) || /[\u0400-\u04ff\u3040-\u9fff\uac00-\ud7af]/.test(typed), r = search(typed) ?? (foreign ? { list: [] } : null);
  clearTimeout(hits.later); hits.rest = null; box.classList.toggle('some', !!r?.list.length); const any = have.any(); line.hidden = !any || !r?.list.length; box.classList.toggle('own-cards', any); if (!r) { hits.hidden = true; hits.innerHTML = ''; before.hidden = false; return; }
  let list = r.list, more = false; before.hidden = list.length > 0;
  if (any && list.length) {
    const me = draw.me = {}, late = () => { if (draw.me === me && box.open) draw(); };
    if (list.some(x => counts(x) && !own?.ready(x.b.key, x.kind?.slug))) ask(list).then(came => { if (draw.me !== me) return; if (!only) told(); else if (came) late(); else $('p', line).textContent = 'Your cards didn’t load. Please try again.'; });
    // Only what's someone's own: a single card tells that when its binder has come.
    if (only) { const lost = b => performance.now() - (b.lost ?? -1e5) < 1e4, wait = [...new Set(list.filter(x => x.card && !x.b.all && !lost(x.b)).map(x => x.b))]; more = list.some(x => has(x) === undefined && !lost(x.b)); if (wait.length) Promise.all(wait.map(b => load(b).catch(() => { b.lost = performance.now(); }))).then(late); list = list.filter(x => has(x)); }
    count({ ...r, foreign }, list, more && !list.length);
  }
  const n = r.list.length; shown = list;
  const head = any && n ? '' : `<p>${foreign ? 'Only English cards are here. ' : ''}${!n ? `${foreign ? '' : 'Nothing found. '}Try a Pokémon, a set, an artist, or a card such as Rare Candy.` : r.close ? 'Did you mean one of these?' : counted(r.list)}</p>`;
  // The first ones at once; the others once the typing stops, or when someone scrolls. Sixty of them for every letter are too much for a phone.
  lay(list.slice(0, FEW), 0, head); hits.hidden = false; if (!wide.matches) hits.scrollTop = 0; else if (hits.moved) { hits.scrollLeft = 0; hits.moved = false; } ends();
  if (list.length > FEW) { hits.rest = () => { clearTimeout(hits.later); hits.rest = null; lay(list.slice(FEW, 60), FEW); fill(); }; hits.later = setTimeout(() => hits.rest?.(), 260); }
  fill(); clearTimeout(say.t); say.t = setTimeout(() => { say.textContent = $('p', line.hidden ? hits : line)?.textContent ?? ''; }, 900);
}
// The search index has no pictures or prices of single cards: they come from the cards' own binder, once the typing stops. One's own lists show their dearest card.
function fill() {
  clearTimeout(fill.t); fill.t = setTimeout(() => {
    for (const el of $$('.own:not(.told)', hits)) { el.classList.add('told'); const b = binderOf(el.dataset.open); load(b).then(() => picture(el, b.all.filter(c => c.img).sort((x, y) => (y.price ?? 0) - (x.price ?? 0))[0]?.img)).catch(console.warn); }
    for (const el of $$('.one:not(.told)', hits)) one(el);
  }, 220);
}
async function one(el) {
  const b = binderOf(el.dataset.open); try { await load(b); } catch { return; }
  const c = cardIn(b, el.dataset.in, el.dataset.no, field.value); if (!c || !el.isConnected || el.classList.contains('told')) return; el.classList.add('told'); el.dataset.id = c.id;
  const s = c.nr && $('small span', el); if (s) s.textContent = `· ${c.nr}`; if (c.variant) $('small', el).insertAdjacentHTML('beforeend', ` <span>· ${esc(c.variant)}</span>`);
  if (have.any()) { const x = shown[rows().indexOf(el)], y = x?.card && $('.yours', el); if (y) { y.outerHTML = yours(x, null, ' late'); el.classList.toggle('lack', !have.has(c)); } }
  picture(el, c.img); if (c.price != null) el.insertAdjacentHTML('beforeend', `<em>${usd(c.price)}</em>`);
}
function picture(el, src) { if (!src || !el.isConnected) return; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => $('.noimg', el)?.replaceWith(i); const big = sharp(src); if (big) { i.srcset = `${src} 245w, ${large(src)} 600w`; i.sizes = '230px'; i.onerror = () => { i.onerror = null; i.removeAttribute('srcset'); }; } i.draggable = false; i.src = src; }

// ── before anything is typed ──
const finds = () => { const l = store.get('finds', []); return Array.isArray(l) ? l.filter(x => typeof x?.key === 'string' && typeof x.name === 'string') : []; };
function remember(el) { const { open: key, kind, in: set, no, id } = el.dataset, t = q => $(q, el)?.textContent.replace(/\s+/g, ' ').trim(), it = { key, ...(kind && { kind }), ...(set && { set, no, ...(id && { id }) }), name: t('b'), about: t('small'), img: $('img', el)?.src }, same = x => x.key === key && x.kind === kind && x.set === set && x.no === no; store.set('finds', [it, ...finds().filter(x => !same(x))].slice(0, KEPT)); }
function suggest() {
  const last = finds(), was = store.get('last', null), b = !last.length && was?.key && binderOf(was.key), pop = index.popular ?? [];
  const again = last.length ? last.map(x => `<button type="button" data-open="${esc(x.key)}"${x.kind ? ` data-kind="${esc(x.kind)}"` : ''}${x.set ? ` data-in="${esc(x.set)}" data-no="${esc(x.no ?? '')}"` : ''}${x.id ? ` data-id="${esc(x.id)}"` : ''}>${img(/^https:/.test(x.img ?? '') && x.img)}<b>${esc(x.name)}</b><small>${esc(x.about ?? '')}</small></button>`).join('') : b ? `<button type="button" data-open="${esc(b.key)}">${img(b.src && address(b.src))}<b>${esc(was.name ?? b.name)}</b><small>${size(b)}</small></button>` : '';
  // The field is at the bottom, so what's first here is nearest to it.
  before.innerHTML = `${again ? `<section class="recent" aria-labelledby="seek-last"><h2 id="seek-last">${last.length ? 'Last searches' : 'Last time'}</h2><div>${again}</div>${last.length ? '<button type="button" class="soft" data-forget>Clear</button>' : ''}</section>` : ''}
    <section aria-labelledby="seek-pop"><h2 id="seek-pop">Popular</h2><div class="chips">${pop.map((x, i) => `<button type="button" data-open="${esc(x.key)}">${img(address(x.src), i + last.length)}<b>${esc(x.name)}</b>${wide.matches ? `<small>${size(binderOf(x.key))}</small>` : ''}</button>`).join('')}</div></section>
    <section aria-labelledby="seek-all"><h2 id="seek-all">All binders</h2><div class="doors">${DOORS.map(([k, t]) => { const x = pop.find(x => x.key.startsWith(k + '=')); return `<button type="button" data-door="${k}">${x ? img(x.fan?.[x.fan.length >> 1]?.img ?? address(x.src)) : ''}<span>${t}</span></button>`; }).join('')}</div></section>`;
}

// ── the row on a computer ── It slides with the wheel, by dragging, with the arrows at its ends and with a finger. Whichever is on show: what's found, or what's there before.
let back, on, skip = false; const track = () => before.hidden ? hits : before;
function ends() { clearTimeout(ends.t); if (wide.matches) ends.t = setTimeout(() => { const el = track(), at = el.scrollLeft, most = el.scrollWidth - el.clientWidth; back.hidden = at < 2; on.hidden = at > most - 2; }, 60); }
function slide(el, to) { cancelAnimationFrame(slide.f); slide.to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, to)); if (calm.matches) { el.scrollLeft = slide.to; slide.to = null; return; } let at = el.scrollLeft, t = performance.now(); const step = n => { at += (slide.to - at) * (1 - Math.exp((t - n) / 70)); t = n; if (Math.abs(slide.to - at) < .6) { el.scrollLeft = slide.to; slide.to = null; return; } el.scrollLeft = at; slide.f = requestAnimationFrame(step); }; slide.f = requestAnimationFrame(step); }
function slides() {
  const arrow = (d, name) => { const b = document.createElement('button'); b.type = 'button'; b.className = `way ${d < 0 ? 'prev' : 'next'}`; b.hidden = true; b.tabIndex = -1; b.setAttribute('aria-label', name); b.innerHTML = `<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M20 12H4M10 6l-6 6 6 6' : 'M4 12h16M14 6l6 6-6 6'}"/></svg>`; b.addEventListener('click', () => { const el = track(); slide(el, (slide.to ?? el.scrollLeft) + d * el.clientWidth * .8); }); $('form', box).append(b); return b; };
  back = arrow(-1, 'Back along the row'); on = arrow(1, 'On along the row');
  const roll = e => { if (!wide.matches || e.ctrlKey) return; e.preventDefault(); const el = track(), y = Math.abs(e.deltaY) > Math.abs(e.deltaX), by = (y ? e.deltaY : e.deltaX) * (e.deltaMode ? 40 : 1); if (y && Math.abs(by) >= 60) slide(el, (slide.to ?? el.scrollLeft) + by * 1.6); else { cancelAnimationFrame(slide.f); slide.to = null; el.scrollLeft += by; } };
  for (const el of [box, document.querySelector('.darken')]) el?.addEventListener('wheel', roll, { passive: false });
  for (const el of [hits, before]) {
    el.addEventListener('scroll', ends, { passive: true });
    el.addEventListener('pointerdown', e => {
      if (!wide.matches || e.pointerType !== 'mouse' || e.button) return; cancelAnimationFrame(slide.f); slide.to = null; const x = e.clientX, s = el.scrollLeft; let last = [x, e.timeStamp], v = 0, far = false; skip = false;
      const move = m => { if (!far && Math.abs(m.clientX - x) < 6) return; if (!far) { far = skip = true; el.classList.add('held'); } el.scrollLeft = s + x - m.clientX; const dt = m.timeStamp - last[1]; if (dt > 0) v = v * .4 + (last[0] - m.clientX) / dt * .6; last = [m.clientX, m.timeStamp]; }, up = u => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.classList.remove('held'); if (far && u.timeStamp - last[1] < 60 && Math.abs(v) > .15) slide(el, el.scrollLeft + v * 260); };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    // After dragging nothing opens. A press beside the cards closes the search, as beside any window.
    el.addEventListener('click', e => { if (skip) { skip = false; e.preventDefault(); e.stopPropagation(); } else if (wide.matches && !e.target.closest('button')) history.back(); }, true);
  }
  addEventListener('resize', ends, { passive: true }); wide.addEventListener('change', async () => { if (wide.matches) await dress(); if (box.open) { suggest(); draw(); ends(); } });
}
let dressed; const dress = () => dressed ??= style(new URL('./seekwide.css', import.meta.url)).catch(e => { dressed = null; console.warn(e); });

// ── opening ──
async function open(el) {
  const { open: key, kind, in: set, no, id } = el.dataset, typed = field.value; if (el.closest('.hits')) remember(el); field.blur(); history.replaceState({ ...history.state, seek: typed }, '');
  if (app && S.view === 'binder' && S.b.key === key) { await new Promise(r => { addEventListener('popstate', r, { once: true }); history.back(); }); } // it's the one under the search: that closes first
  if (app) { going = true; el.html = null; el.classList.add('waiting'); const { openBinder } = await lazy(() => import('./app/engine.js')); return openBinder(key, el.isConnected && box.open ? el : null, kind ? { kind, line: false, form: '' } : undefined, set && [set, no, typed || $('small', el)?.textContent]).finally(() => { going = false; }); }
  const at = new URL(pathOf(key), document.baseURI); if (kind) at.searchParams.set('kind', kind);
  if (set && !id) { el.html = null; el.classList.add('waiting'); await one(el); } const card = el.dataset.id; if (set && card) at.searchParams.set('card', card); location.href = at.href;
}
function door(k) { const name = Object.keys(KINDS).find(x => KINDS[x] === k); if (!app) { location.href = `./#${name}`; return; } addEventListener('popstate', () => setTimeout(() => toKind(name), uncover() ? 360 : 60), { once: true }); history.back(); }

export function start(b, small) {
  box = b; ownSwipe(box); phone = small; field = $('input', box); hits = $('.hits', box); before = $('.before', box); say = $('[role=status]', box);
  line = document.createElement('div'); line.className = 'line'; line.hidden = true; line.innerHTML = '<p></p><button type="button" class="only" aria-pressed="false">Only what I have</button>'; hits.before(line); $('.only', line).addEventListener('click', e => { only = !only; e.currentTarget.setAttribute('aria-pressed', only); draw(); });
  have.watch(() => { refresh(); if (box.open) draw(); });
  hits.addEventListener('scroll', () => { hits.moved = true; hits.rest?.(); }, { passive: true }); slides();
  box.addEventListener('click', e => {
    const at = q => e.target.closest(q), el = at('[data-open]'), d = at('[data-door]'); if (el) { e.stopPropagation(); open(el); } else if (d) { e.stopPropagation(); door(d.dataset.door); }
    else if (at('[data-forget]')) { store.set('finds', []); suggest(); field.focus({ preventScroll: true }); }
  });
  // The arrow keys go through what's there. On a phone the field is at the bottom, so up is on; on a computer the cards stand side by side over it. Nothing of it reaches the page under it.
  box.addEventListener('keydown', e => { if (/^(Arrow(Left|Right)|Page)/.test(e.key)) e.stopPropagation(); const at = document.activeElement, d = (wide.matches ? at === field ? { ArrowDown: 1, ArrowUp: 1 } : { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } : { ArrowUp: 1, ArrowDown: -1 })[e.key]; if (!d) return; const l = [field, ...$$('button[data-open]', wide.matches ? track() : !hits.hidden ? hits : $('.recent', before) ?? before)], i = l.indexOf(at); if (i < 0) return; e.preventDefault(); e.stopPropagation(); l[Math.max(0, Math.min(l.length - 1, i + d))].focus(); });
  $('form', box).addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); $('button[data-open]', hits)?.click(); });
  // A picture that isn't there: the smaller one, or else an empty place.
  box.addEventListener('error', e => { if (e.target.srcset) e.target.removeAttribute('srcset'); else if (e.target.tagName === 'IMG') e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'noimg' })); }, true);
  // Open while the binder from here gets ready, so its cards can fly out of the list. Then it goes.
  if (app) new MutationObserver(() => { if (going && app.dataset.view === 'binder' && box.open) box.close(); }).observe(app, { attributeFilter: ['data-view'] });
}
let later; const keep = () => { clearTimeout(later); later = setTimeout(() => { if (box.open && typeof history.state?.seek === 'string') history.replaceState({ ...history.state, seek: field.value }, ''); }, 300); }; // for a reload, and for Back
export async function typed() { const me = ++asked; keep(); try { await Promise.all([needIndex(), wide.matches && dress()]); } catch { return sorry(); } if (me !== asked) return; if (field.value.trim() || !hits.hidden) draw(); titles(); }
export async function opened(back) {
  try { await Promise.all([needIndex(), wide.matches && dress()]); } catch { return sorry(); } refresh(); if (!back) { only = false; $('.only', line).setAttribute('aria-pressed', false); }
  if (!app) { S.prints = store.get('prints', true) !== false; if (S.prizes !== (store.get('prizes', false) === true)) setPrizes(!S.prizes); } // the switches on Profile may have moved since
  suggest(); draw(); ends(); titles(); }
export { opened as open };
const sorry = () => { before.innerHTML = `<p>${navigator.onLine === false ? 'There’s no internet right now, and the search needs it.' : 'The search didn’t load. Please try again.'}</p>`; before.hidden = false; };
// The index of card titles comes when the search is first used, and adds to what's shown.
function titles() { const more = () => { if (have.any()) ask([{ b: { key: 'p=' } }, { b: { key: 'n=' } }]).then(() => { if (box.open && field.value) told(); }); }; if (!titlesReady()) loadTitles().then(() => { if (box.open && field.value) draw(); more(); }).catch(console.warn); else more(); }
