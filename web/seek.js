// The search (places.js opens it, on any page: on a phone it's the whole screen, elsewhere it stands above the bar): what's found is a list that grows up from the field, the best match nearest to it. Before anything is typed there's what was opened from here last, popular binders, and a way to all of them.
import { lazy } from './get.js';
import { address } from './pictures.js';
import { kind as toKind, KINDS } from './places.js';
import { pathOf } from './share.js';
import { binderOf, cardIn, index, load, loadTitles, needIndex, search, titlesReady, worth } from './app/data.js';
import { $, $$, app, esc, ownSwipe, S, signs, store, total, usd } from './app/base.js';

const FEW = 12, KEPT = 3, nf = n => n.toLocaleString('en-US');
const DOORS = [['p', 'Pokémon'], ['set', 'Sets'], ['t', 'Trainers'], ['artist', 'Artists'], ['kind', 'Kinds of card'], ['c', 'Collections']]; // the tabs of the front page (browse.js)
let box, field, hits, before, say, phone, asked = 0, going = false; // say: for screen readers, going: a binder from here is about to open

const img = src => src ? `<img crossorigin="anonymous" src="${esc(src)}" alt="" decoding="async">` : '<span class="noimg"></span>';
const counted = list => { const c = list.filter(x => x.card).length, b = list.length - c, s = (n, w) => n ? `${n} ${w}${n > 1 ? 's' : ''}` : ''; return [s(b, 'binder'), s(c, 'card')].filter(Boolean).join(' and '); };
// What's in a binder: "Pokémon · 160 versions".
const size = b => { const w = worth({ ...b, now: null }); return `${esc(b.type)} · ${nf(w.n)} ${w.n === 1 ? w.what.replace(/s$/, '') : w.what}`; };
const row = ({ b, kind, name, n, card, set, own }) => own ? `<button type="button" class="own" data-open="${esc(b.key)}">${img()}<b>${esc(b.name)}</b><small>${esc(b.type)} · ${nf(own)} card${own === 1 ? '' : 's'}</small></button>`
  : card ? `<button type="button" class="one" data-open="${esc(b.key)}" data-in="${esc(set.slug)}" data-no="${esc(card.no)}">${img()}<b>${signs(name)}</b><small>${esc(set.name)}${card.no ? ` <span>· ${esc(card.no)}</span>` : ''}</small></button>`
  : `<button type="button" data-open="${esc(b.key)}"${kind ? ` data-kind="${esc(kind.slug)}"` : ''}>${img(b.src && address(b.src))}<b>${signs(name ?? b.name)}</b><small>${n ? `${esc(b.type)} · ${nf(n)} card${n === 1 ? '' : 's'}` : size(b)}</small>${n ? '' : `<em>${total(worth({ ...b, now: null }).total)}<span>${worth({ ...b, now: null }).part ?? ''}</span></em>`}</button>`;

function draw() {
  const typed = field.value, foreign = /\b(japan|jpn|jap\b|korea|chinese|german|french|ital|span)/i.test(typed) || /[\u0400-\u04ff\u3040-\u9fff\uac00-\ud7af]/.test(typed), r = search(typed) ?? (foreign ? { list: [] } : null);
  clearTimeout(hits.later); hits.rest = null; box.classList.toggle('some', !!r?.list.length); if (!r) { hits.hidden = true; hits.innerHTML = ''; before.hidden = false; return; }
  const n = r.list.length; before.hidden = n > 0;
  const head = `<p>${foreign ? 'Only English cards are here. ' : ''}${!n ? `${foreign ? '' : 'Nothing found. '}Try a Pokémon, a set, an artist, or a card such as Rare Candy.` : r.close ? 'Did you mean one of these?' : counted(r.list)}</p>`;
  // The first ones at once; the others once the typing stops, or when someone scrolls. Sixty of them for every letter are too much for a phone.
  hits.innerHTML = head + r.list.slice(0, FEW).map(row).join(''); hits.hidden = false; hits.scrollTop = 0;
  if (n > FEW) { hits.rest = () => { clearTimeout(hits.later); hits.rest = null; hits.insertAdjacentHTML('beforeend', r.list.slice(FEW, 60).map(row).join('')); fill(); }; hits.later = setTimeout(() => hits.rest?.(), 260); }
  fill(); clearTimeout(say.t); say.t = setTimeout(() => { say.textContent = $('p', hits)?.textContent ?? ''; }, 900);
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
  picture(el, c.img); if (c.price != null) el.insertAdjacentHTML('beforeend', `<em>${usd(c.price)}</em>`);
}
function picture(el, src) { if (!src || !el.isConnected) return; const i = new Image(); i.crossOrigin = 'anonymous'; i.alt = ''; i.onload = () => $('.noimg', el)?.replaceWith(i); i.src = src; }

// ── before anything is typed ──
const finds = () => { const l = store.get('finds', []); return Array.isArray(l) ? l.filter(x => typeof x?.key === 'string' && typeof x.name === 'string') : []; };
function remember(el) { const { open: key, kind, in: set, no, id } = el.dataset, t = q => $(q, el)?.textContent.replace(/\s+/g, ' ').trim(), it = { key, ...(kind && { kind }), ...(set && { set, no, ...(id && { id }) }), name: t('b'), about: t('small'), img: $('img', el)?.src }, same = x => x.key === key && x.kind === kind && x.set === set && x.no === no; store.set('finds', [it, ...finds().filter(x => !same(x))].slice(0, KEPT)); }
function suggest() {
  const last = finds(), was = store.get('last', null), b = !last.length && was?.key && binderOf(was.key), pop = index.popular ?? [];
  const again = last.length ? last.map(x => `<button type="button" data-open="${esc(x.key)}"${x.kind ? ` data-kind="${esc(x.kind)}"` : ''}${x.set ? ` data-in="${esc(x.set)}" data-no="${esc(x.no ?? '')}"` : ''}${x.id ? ` data-id="${esc(x.id)}"` : ''}>${img(/^https:/.test(x.img ?? '') && x.img)}<b>${esc(x.name)}</b><small>${esc(x.about ?? '')}</small></button>`).join('') : b ? `<button type="button" data-open="${esc(b.key)}">${img(b.src && address(b.src))}<b>${esc(was.name ?? b.name)}</b><small>${size(b)}</small></button>` : '';
  // The field is at the bottom, so what's first here is nearest to it.
  before.innerHTML = `${again ? `<section class="recent" aria-labelledby="seek-last"><h2 id="seek-last">${last.length ? 'Last searches' : 'Last time'}</h2><div>${again}</div>${last.length ? '<button type="button" class="soft" data-forget>Clear</button>' : ''}</section>` : ''}
    <section aria-labelledby="seek-pop"><h2 id="seek-pop">Popular</h2><div class="chips">${pop.map(x => `<button type="button" data-open="${esc(x.key)}">${img(address(x.src))}<b>${esc(x.name)}</b></button>`).join('')}</div></section>
    <section aria-labelledby="seek-all"><h2 id="seek-all">All binders</h2><div class="doors">${DOORS.map(([k, t]) => { const x = pop.find(x => x.key.startsWith(k + '=')); return `<button type="button" data-door="${k}">${x ? img(x.fan?.[x.fan.length >> 1]?.img ?? address(x.src)) : ''}<span>${t}</span></button>`; }).join('')}</div></section>`;
}

// ── opening ──
async function open(el) {
  const { open: key, kind, in: set, no, id } = el.dataset, typed = field.value; if (el.closest('.hits')) remember(el); field.blur(); history.replaceState({ ...history.state, seek: typed }, '');
  if (app && S.view === 'binder' && S.b.key === key) { await new Promise(r => { addEventListener('popstate', r, { once: true }); history.back(); }); } // it's the one under the search: that closes first
  if (app) { going = true; el.classList.add('waiting'); const { openBinder } = await lazy(() => import('./app/engine.js')); return openBinder(key, el.isConnected && box.open ? el : null, kind ? { kind, line: false, form: '' } : undefined, set && [set, no, typed || $('small', el)?.textContent]).finally(() => { going = false; }); }
  const at = new URL(pathOf(key), document.baseURI); if (kind) at.searchParams.set('kind', kind);
  if (set && !id) { el.classList.add('waiting'); await one(el); } const card = el.dataset.id; if (set && card) at.searchParams.set('card', card); location.href = at.href;
}
function door(k) { const name = Object.keys(KINDS).find(x => KINDS[x] === k); if (!app) { location.href = `./#${name}`; return; } addEventListener('popstate', () => setTimeout(() => toKind(name), 60), { once: true }); history.back(); }

export function start(b, small) {
  box = b; ownSwipe(box); phone = small; field = $('input', box); hits = $('.hits', box); before = $('.before', box); say = $('[role=status]', box);
  hits.addEventListener('scroll', () => hits.rest?.(), { passive: true });
  box.addEventListener('click', e => {
    const at = q => e.target.closest(q), el = at('[data-open]'), d = at('[data-door]'); if (el) { e.stopPropagation(); open(el); } else if (d) { e.stopPropagation(); door(d.dataset.door); }
    else if (at('[data-forget]')) { store.set('finds', []); suggest(); field.focus({ preventScroll: true }); }
  });
  // The arrow keys go through what's there: the field is at the bottom, so up is on. Nothing of it reaches the page under it.
  box.addEventListener('keydown', e => { if (/^(Arrow(Left|Right)|Page)/.test(e.key)) e.stopPropagation(); const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return; const l = [field, ...$$('button[data-open]', hits.hidden ? $('.recent', before) ?? before : hits)], i = l.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); e.stopPropagation(); l[Math.max(0, Math.min(l.length - 1, i + d))].focus(); });
  $('form', box).addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); $('button[data-open]', hits)?.click(); });
  // A picture that isn't there: an empty place for it.
  box.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'noimg' })); }, true);
  // Open while the binder from here gets ready, so its cards can fly out of the list. Then it goes.
  if (app) new MutationObserver(() => { if (going && app.dataset.view === 'binder' && box.open) box.close(); }).observe(app, { attributeFilter: ['data-view'] });
}
let later; const keep = () => { clearTimeout(later); later = setTimeout(() => { if (box.open && typeof history.state?.seek === 'string') history.replaceState({ ...history.state, seek: field.value }, ''); }, 300); }; // for a reload, and for Back
export async function typed() { const me = ++asked; keep(); try { await needIndex(); } catch { return sorry(); } if (me !== asked) return; if (field.value.trim() || !hits.hidden) draw(); titles(); }
export async function opened() { try { await needIndex(); } catch { return sorry(); } suggest(); draw(); titles(); }
export { opened as open };
const sorry = () => { before.innerHTML = `<p>${navigator.onLine === false ? 'There’s no internet right now, and the search needs it.' : 'The search didn’t load. Please try again.'}</p>`; before.hidden = false; };
// The index of card titles comes when the search is first used, and adds to what's shown.
function titles() { if (!titlesReady()) loadTitles().then(() => { if (box.open && field.value) draw(); }).catch(console.warn); }
