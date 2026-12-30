// The part below the first screen: every binder there is, sorted by what it's about. Each tile shows the binder's most expensive card.
import { address } from '../pictures.js';
import { $, $$, app, count, esc, lead, store, total } from './base.js';
import { binderOf, emblem, index, worth } from './data.js';
import { REGION } from '../names.js';
import { pathOf } from '../share.js';
import { openBinder } from './engine.js';

const TABS = [['p', 'Pokémon'], ['set', 'Sets'], ['t', 'Trainers'], ['artist', 'Artists'], ['kind', 'Kinds of card'], ['c', 'Collections']];
const GROUPS = { rare: 'Rare and special cards', rules: 'Pokémon ex, V, GX and more', print: 'Versions and stamps', type: 'Types', trainer: 'Trainers and Energies', plain: 'Basic rarities' };
const SMALL = /McDonald|Trainer Kit|POP Series|Burger King|Promo|Energies|Rumble|Sample|Battle Stadium|First Battle|Starter Set/i;
const PEOPLE = [['character', 'Characters'], ['supporter', 'Supporters'], ['item', 'Items'], ['stadium', 'Stadiums'], ['tool', 'Tools'], ['other', 'Older cards']], ROOM = { supporter: '#supporters', stadium: '#stadiums', item: '#items', tool: '#items', other: '#items' }; // of trainers.html
const state = { gen: 1, era: '', people: 'character', sort: '', ...store.get('browse', {}) };
if (!TABS.some(t => t[0] === state.tab)) state.tab = 'p';

export const browseHTML = () => `<section class="browse" aria-label="All binders"><div class="tabs" role="tablist" aria-label="Sort by">${TABS.map(([k, t]) => `<button role="tab" id="tab-${k}" aria-controls="tiles" data-tab="${k}">${t}</button>`).join('')}</div><div class="narrow"></div><div class="tiles" id="tiles" role="tabpanel"></div>
  <button class="up" data-up><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V5m-6 6l6-6 6 6"/></svg>Back to top</button>
  <footer class="fine"><p>TCGplayer market prices as of ${index.day}${index.stale ? '. No newer prices yet from' : ', updated daily through'} <a href="https://tcgcsv.com" rel="noopener">tcgcsv.com</a>. Pictures and card texts come from <a href="https://tcgdex.dev" rel="noopener">TCGdex</a>, <a href="https://pokemontcg.io" rel="noopener">pokemontcg.io</a> and <a href="https://scrydex.com" rel="noopener">Scrydex</a>.</p><p class="ways"><a href="collection">My collection and settings</a><a href="compare">Compare binders side by side</a><button type="button" data-tour>Show me around</button><a href="about">About</a><a href="privacy">Privacy</a></p><p>A fan site, not affiliated with Nintendo, The Pokémon Company or TCGplayer.</p></footer></section>`;

// Its own figures, also while it's open with a filter.
const own = b => worth({ ...b, now: null });
// In "Find by symbol" a set is its symbol, large. The very first set has none, which is how to know its cards.
const sign = b => `<a class="by-sign" href="${esc(pathOf(b.key))}" data-open="${esc(b.key)}">${emblem(b.symbol, ' large') || '<i class="emblem large">none</i>'}<b>${esc(b.name)}</b><small>${b.first}</small></a>`;
const tile = (b, extra = '') => b ? `<a class="tile" href="${esc(pathOf(b.key))}" data-open="${esc(b.key)}">${b.src ? `<img crossorigin="anonymous" src="${esc(address(b.src))}" alt="" loading="lazy" decoding="async">` : `<span class="noimg">${esc(b.name)}</span>`}<b>${emblem(b.symbol)}${esc(b.name)}</b><small>${extra}${count(own(b).n)} ${own(b).n === 1 ? own(b).what.replace(/s$/, '') : own(b).what}</small><em>${total(own(b).total)}${own(b).part ? ` <span>${own(b).part}</span>` : ''}</em></a>` : '';
const pick = (name, list, now) => `<label class="pick"><span class="sr">${name}</span><select data-pick="${name}">${list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(now) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const ORDER = { value: (a, b) => (own(b).total ?? 0) - (own(a).total ?? 0), size: (a, b) => own(b).n - own(a).n, name: (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }) };
const order = (list, own) => { const f = Object.hasOwn(ORDER, state.sort) && ORDER[state.sort]; return f ? [...list].sort(f) : own ? [...list].sort(own) : list; };
const sorting = first => pick('sort', [['', first], ['value', 'Most valuable first'], ['size', 'Most cards first'], ['name', 'A to Z']].filter((x, i) => !i || x[1] !== first), state.sort);

// What each tab shows: its own choices, then [heading, binders].
const VIEW = {
  p() {
    const gens = [...new Set(index.pokemon.map(p => p.gen))].sort((a, b) => a - b);
    return { bar: `<div class="chips" role="group" aria-label="Generation">${gens.map(g => `<button data-gen="${g}" aria-pressed="${state.gen === g}">Gen ${g}<small>${REGION[g] ?? ''}</small></button>`).join('')}<button data-gen="0" aria-pressed="${state.gen === 0}">All</button></div>${sorting('Pokédex order')}<a class="versus" href="most-cards">Most cards by year</a>`,
      parts: [['', order(index.pokemon.filter(p => !state.gen || p.gen === state.gen).map(p => binderOf(`p=${p.slug}`)))]] };
  },
  set() {
    const has = s => !state.era || s.era === state.era, list = f => index.sets.filter(s => has(s) && f(s)).reverse().map(s => binderOf(`set=${s.slug}`)), small = s => !s.mixed && SMALL.test(s.name), eras = [...index.eras].reverse().filter(e => index.sets.some(s => s.era === e.slug));
    const by = `<button type="button" class="versus" data-signs aria-pressed="${!!state.signs}">Find by symbol</button>${state.signs ? '<a class="versus" href="symbols">By number</a>' : '<a class="versus" href="sets">By year</a>'}`;
    if (state.signs) return { signs: true, bar: `${pick('era', [['', 'Every era'], ...eras.map(e => [e.slug, e.name])], state.era)}${by}`, parts: eras.map(e => [e.name, list(s => s.era === e.slug && !s.mixed && (s.symbol || s.slug === 'base-set'))]) };
    return { bar: `${pick('era', [['', 'Every era'], ...eras.map(e => [e.slug, e.name])], state.era)}${sorting('Newest first')}${by}`,
      parts: state.sort ? [['', order(list(() => true))]] : [...eras.map(e => [e.name, list(s => s.era === e.slug && !s.mixed && !small(s))]), ['Promos and small sets', list(small)], ['Stamped, prize and deck versions', list(s => s.mixed)]] };
  },
  // Characters with everything that has their name on it; the rest by the card's title, after one binder with all of them.
  t: () => ({ bar: `<div class="chips" role="group" aria-label="Which Trainer cards">${PEOPLE.map(([k, t]) => `<button data-people="${k}" aria-pressed="${state.people === k}">${t}</button>`).join('')}</div>${sorting('Most cards first')}<a class="versus" href="trainers${ROOM[state.people] ?? ''}">Photo strips</a>`,
    parts: [['', [binderOf(`kind=${{ character: 'trainer', other: 'trainer' }[state.people] ?? state.people}`), ...order(index.trainers.filter(t => t.kind === state.people).map(t => binderOf(`t=${t.slug}`)), ORDER.size)].filter(Boolean)]] }),
  artist: () => ({ bar: `${sorting('Most cards first')}<a class="versus" href="artists">By size</a>`, parts: [['', order(index.artists.map(a => binderOf(`artist=${a.slug}`)), ORDER.size)]] }),
  c: () => ({ bar: sorting('Grouped'), parts: state.sort ? [['', order(index.collections.map(c => binderOf(`c=${c.slug}`)))]] : [...new Set(index.collections.map(c => c.group))].map(g => [g, index.collections.filter(c => c.group === g).map(c => binderOf(`c=${c.slug}`))]) }),
  kind: () => ({ bar: `${sorting('Grouped')}<a class="versus" href="foils">The foil room</a><a class="versus" href="kinds">Up close</a>`, parts: state.sort ? [['', order(index.kinds.map(k => binderOf(`kind=${k.slug}`)))]] : Object.entries(GROUPS).map(([g, name]) => [name, index.kinds.filter(k => k.group === g).map(k => binderOf(`kind=${k.slug}`))]) }),
};

// first: a promise to wait for before the tiles are drawn (the pictures of the first screen). Scrolling or choosing something ends the wait.
let listening = null;
export function browseReady(view, first) {
  const box = $('.browse', view), bar = $('.narrow', box), tiles = $('.tiles', box);
  const STEP = Math.max(2, Math.round(app.clientWidth / 190)) * 14; let later = 0, drawn = 0, rest = [], end, held = !!first, v = {};
  // A few screens of tiles at a time; the rest follows while scrolling.
  const more = quiet => {
    if (held) return; let n = 0;
    while (rest.length && (!end || quiet && drawn < 120 || end.getBoundingClientRect().top < innerHeight * (quiet ? 6 : 2.5))) { n++;
      const [name, list, at = 0] = rest[0], part = list.slice(at, at + STEP); drawn += part.length;
      if (!at) { tiles.insertAdjacentHTML('beforeend', `${name ? `<h3>${esc(name)}</h3>` : ''}<div class="grid-${v.signs ? 'signs' : 'tiles'}"></div>`); }
      tiles.lastElementChild.insertAdjacentHTML('beforeend', part.map(b => v.signs ? sign(b) : tile(b, b.key.startsWith('set=') && b.first ? `${b.byNumber || b.first === b.last ? b.first : `${b.first}–${b.last}`} · ` : '')).join(''));
      end = tiles.lastElementChild.lastElementChild ?? tiles.lastElementChild;
      if (at + STEP < list.length) rest[0] = [name, list, at + STEP]; else rest.shift();
      if (quiet) break;
    }
    // Then more than a hundred, a few screens ahead, one piece at a time while nothing else happens.
    if (rest.length && !later && (n || !quiet)) later = (window.requestIdleCallback ?? setTimeout)(() => { later = 0; if (box.isConnected) more(true); }, { timeout: 700 });
  };
  box.more = () => { held = false; const had = tiles.childElementCount + (tiles.lastElementChild?.childElementCount ?? 0); more(); return tiles.childElementCount + (tiles.lastElementChild?.childElementCount ?? 0) > had; };
  const draw = () => {
    for (const t of $$('[data-tab]', box)) { const on = t.dataset.tab === state.tab; t.setAttribute('aria-selected', on); } tiles.setAttribute('aria-labelledby', `tab-${state.tab}`);
    v = VIEW[state.tab](); const of = `compare?of=${state.tab}`, slid = $('.chips', bar)?.scrollLeft ?? 0; bar.innerHTML = `${v.bar}<span class="ends"><button type="button" class="versus" data-random>Surprise me</button><a class="versus" href="${of}">Compare binders</a></span>`;
    // The row is new, so it starts where the old one stood and slides on from there.
    const place = () => { if (!box.isConnected) return; lead($('[aria-selected=true]', box)); const chips = $('.chips', bar); if (chips) { chips.scrollLeft = slid; lead($('[aria-pressed=true]', chips)); } };
    if (held) (window.requestIdleCallback ?? setTimeout)(place, { timeout: 2500 }); else place(); // nobody sees it yet
    tiles.innerHTML = ''; end = null; drawn = 0; rest = v.parts.filter(p => p[1].length); more();
    store.set('browse', state);
  };
  box.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]'), gen = e.target.closest('[data-gen]'), who = e.target.closest('[data-people]'), signs = e.target.closest('[data-signs]');
    if (tab || gen || who || signs) held = false;
    if (signs) { state.signs = !state.signs; draw(); $('[data-signs]', bar)?.focus({ preventScroll: true }); }
    if (e.target.closest('[data-random]')) { const all = VIEW[state.tab]().parts.flatMap(p => p[1]).filter(b => b?.count > 8); openBinder(all[Math.floor(Math.random() * all.length)].key); }
    if (tab) { state.tab = tab.dataset.tab; state.sort = ''; draw(); }
    if (who) { state.people = who.dataset.people; draw(); $(`[data-people="${state.people}"]`, bar)?.focus({ preventScroll: true }); }
    if (gen) { state.gen = +gen.dataset.gen; draw(); $(`[data-gen="${state.gen}"]`, bar)?.focus({ preventScroll: true }); }
  });
  box.addEventListener('change', e => { const k = e.target.dataset.pick; if (k) { state[k] = e.target.value; draw(); $(`[data-pick="${k}"]`, bar)?.focus({ preventScroll: true }); } });
  $('.tabs', box).addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const i = TABS.findIndex(t => t[0] === state.tab), n = (i + d + TABS.length) % TABS.length; state.tab = TABS[n][0]; state.sort = ''; draw(); $(`[data-tab="${state.tab}"]`, box).focus(); });
  const scroll = () => { if (!box.isConnected) app.removeEventListener('scroll', scroll); else { if (app.scrollTop > 40) held = false; more(); } };
  // Only the page on show listens. Before, every front page that was left stayed in memory until someone scrolled.
  if (listening) app.removeEventListener('scroll', listening); listening = scroll; app.addEventListener('scroll', scroll, { passive: true });
  draw(); first?.then(() => { held = false; if (box.isConnected) more(); });
}
