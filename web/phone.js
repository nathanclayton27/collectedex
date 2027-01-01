// What only a phone has: the sheet of options under a binder's page, and sheets that follow the finger. Loaded when a card or the options are opened there.
// engine.js opens and closes them and keeps the browser's history in step; their buttons are the ones a computer has in its bars, with the same names.
import { lazy } from './get.js';
import { $, $$, app, calm, count, esc, lead, offerTour, S, total } from './app/base.js';
import { amongAll, byId, owned, pinned, shelved, sparesOf, worth } from './app/data.js';
import { ownForm, sketch } from './app/sizes.js';
import { drawing, symbolsOf, wordsFor } from './app/symbols.js';
import { have } from './pages.js';

const line = (d, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  far: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  face: 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 0 0 0-17zM8.800 9v2M15.200 9v2M8 14.500q4 3.500 8 0',
  wall: 'M3.500 5h4.500v5.500H3.500zM9.750 5h4.500v5.500h-4.500zM16 5h4.500v5.500H16zM3.500 13.500h4.500V19H3.500zM9.750 13.500h4.500V19h-4.500zM16 13.500h4.500V19H16z',
  x: 'M6 6l12 12M18 6L6 18', list: 'M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5', pages: 'M5 3.500h14v17H5zM5 9.200h14M5 14.800h14M9.700 3.500v17M14.300 3.500v17', print: 'M7 8.500v-5h10v5M7 17H4.500a1 1 0 0 1-1-1v-6.500a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1H17M7 14h10v6.500H7z',
  cam: 'M8 6.500L9.500 4h5L16 6.500h3.500a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7.500a1 1 0 0 1 1-1zM12 16.100a3.600 3.600 0 1 0 0-7.200a3.600 3.600 0 0 0 0 7.200', pin: 'M9 3.500h6l-.8 6.200 3.300 3.300v1.500h-11v-1.500l3.300-3.300zM12 14.500V21', share: 'M12 15V4m-4.500 4L12 3.500 16.500 8M6 12.500H4.500V20h15v-7.500H18',
  folk: 'M9 11.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400zM2.500 19.500c.4-3.600 2.900-5.500 6.500-5.500s6.100 1.900 6.500 5.500M15.500 4.400a3.700 3.700 0 0 1 0 6.800M17.800 14.400c2.200.7 3.500 2.500 3.800 5.100',
  heart: 'M12 20S4 15.200 4 9.400A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20z', mark: 'M3 12.500l4.200 4.200L15 8M12.500 16.200l.6.6L21 8', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6', pen: 'M4 20l1-4.500L16.500 4a1.800 1.800 0 0 1 2.600 0l.9.9a1.800 1.800 0 0 1 0 2.600L8.500 19z', keep: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', shelf: 'M4.500 4.500h4v15h-4zM8.500 4.500h4v15h-4zM13.700 5.700l3.700-1 3.900 14.400-3.700 1z', tour: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM15.500 8.500l-2 5-5 2 2-5z',
};

// ── a sheet that follows the finger ── up: what it can be pulled up by. open(): whether it is. set(on): opens or closes it. Inside, its head pulls it down, and so does its text once that's at the top.
export function follow(sheet, { up = [], open, set }) {
  const body = $('.rest', sheet); let g = null;
  const begin = (e, from) => { g = { y: e.clientY, x: e.clientX, t: e.timeStamp, last: e.clientY, v: 0, from, on: false }; };
  const move = (x, y, t) => {
    if (!g) return false; const dy = y - g.y;
    if (!g.on) { if (Math.abs(dy) < 8 && Math.abs(x - g.x) < 8) return false; if (Math.abs(x - g.x) > Math.abs(dy) || (g.from === 'up') !== (dy < 0)) { g = null; return false; } g.on = true; g.tall = sheet.offsetHeight; sheet.classList.add('by-hand'); }
    g.v = g.v * .5 + (y - g.last) / Math.max(1, t - (g.at ?? g.t)) * .5; g.last = y; g.at = t; sheet.style.setProperty('--y', Math.max(0, g.from === 'up' ? g.tall + dy : dy) + 'px'); return true;
  };
  const end = cancelled => {
    if (!g) return; const { on, from, v, y, last, tall } = g; g = null; if (!on) return; const far = last - y, go = !cancelled && (from === 'up' ? v < -.3 || v < .3 && -far > Math.min(150, tall * .3) : v > .3 || v > -.3 && far > Math.min(150, tall * .3));
    void sheet.offsetHeight; sheet.classList.remove('by-hand'); if (go) set(from === 'up'); requestAnimationFrame(() => sheet.style.removeProperty('--y')); hush();
  };
  // Letting go of it is no tap.
  const hush = () => { const stop = e => { e.stopPropagation(); e.preventDefault(); }; document.addEventListener('click', stop, true); setTimeout(() => document.removeEventListener('click', stop, true), 60); };
  const hand = (el, from) => {
    el.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || open() !== (from === 'down') || from === 'up' && sheet.closest('.low')) return; begin(e, from); });
    el.addEventListener('pointermove', e => { if (g?.from === from && move(e.clientX, e.clientY, e.timeStamp) && !el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener('pointerup', () => end()); el.addEventListener('pointercancel', () => end(true));
  };
  for (const el of up) if (el) hand(el, 'up'); for (const el of $$(':scope > :is(header,.grab)', sheet)) hand(el, 'down');
  // The text scrolls by itself. Only when it can't go further up, pulling moves the sheet: that has to be said while the finger moves, which pointer events can't.
  if (!body) return; let touch = null;
  body.addEventListener('touchstart', e => { const t = e.touches[0]; touch = e.touches.length === 1 && body.scrollTop <= 0 && !e.target.closest('.chips,.plot') ? t.identifier : null; if (touch !== null) begin({ clientX: t.clientX, clientY: t.clientY, timeStamp: e.timeStamp }, 'down'); }, { passive: true });
  body.addEventListener('touchmove', e => { const t = [...e.touches].find(t => t.identifier === touch); if (t && move(t.clientX, t.clientY, e.timeStamp)) e.preventDefault(); }, { passive: false });
  for (const ev of ['touchend', 'touchcancel']) body.addEventListener(ev, () => { if (touch === null) return; touch = null; end(ev === 'touchcancel'); });
}

// ── the options of a binder ──
const SHOW = [['', 'All'], ['no', 'Missing'], ['yes', 'Have']], TILES = [[2, 2], [3, 3], [3, 4], [4, 3]], REST = [[1, 1], [1, 2], [2, 3], [3, 2], [4, 2], [4, 4], [5, 4]], NAMES = { by: 'Order', form: 'Form', era: 'Era' };
const same = ([c, r]) => c === S.cols && r === S.rows, tile = ([c, r]) => `<button type="button" data-fit="${c}x${r}" aria-pressed="${same([c, r])}" aria-label="${c}×${r}, ${c * r} pocket${c * r > 1 ? 's' : ''}">${sketch(c, r)}${c}×${r}</button>`;
const seg = (name, list, now, attr) => `<div class="views" role="group" aria-label="${name}">${list.map(([v, t]) => `<button type="button" ${attr(v)} aria-pressed="${v === now}">${esc(t)}</button>`).join('')}</div>`;
// They press the button of the same name in the binder's bar, which is there on a phone too, only not shown. The sheet goes first.
const act = (icon, name, press) => `<button type="button" data-press="${esc(press)}">${line(ICON[icon], 25)}${name}</button>`;
let sheet = null, shade = null, api = null, all = false, drawn = '';
export const optionsOpen = () => !!sheet;

function html() {
  const b = S.b, c = { ...b.choices }, f = b.filter, w = worth(b), list = S.mode === 'list', n = b.cards.length, mine = have.any() ? b.cards.filter(owned).length : 0, own = b.key.startsWith('made=') ? `<a class="row" href="plan?b=${esc(b.slug)}">${line(ICON.pen)}<span>Edit this binder</span></a>` : b.key.startsWith('plan=') ? `<button type="button" class="row" data-press="[data-keep]">${line(ICON.keep)}<span>Keep a copy as my own binder</span></button>` : '';
  if (!all) all = !TILES.some(same); const some = !b.ids && n && !b.cards.every(owned), marks = !(b.ids && !b.slots) && n, picks = Object.keys(NAMES).filter(k => c[k]);
  return `<p class="sum">${count(w.n)} ${w.n === 1 ? w.what.replace(/s$/, '') : w.what} · ${total(w.total)}${w.part ? ` ${w.part}` : ''}${sparesOf(b) ? ` ${sparesOf(b)}` : mine ? ` · you have ${count(mine)}` : ''}</p>
    ${have.any() && !b.ids ? seg('Have or missing', SHOW, f.own || '', v => `data-filter="own" data-value="${v}"`) : ''}
    ${c.line ? seg('Which Pokémon', c.line, f.line ? '1' : '', v => `data-filter="line" data-value="${v}"`) : ''}
    ${c.kind ? `<div class="chips" role="group" aria-label="Kind of card">${c.kind.map(([v, t]) => `<button type="button" data-filter="kind" data-value="${esc(v)}" aria-pressed="${(f.kind || '') === v}">${esc(v ? t : 'Every kind')}</button>`).join('')}</div>` : ''}
    ${list ? '' : `<div class="fits" role="group" aria-label="Pockets on a page">${TILES.map(tile).join('')}</div>`}
    ${api.prints ? seg('Which cards', [['1', 'Every version'], ['0', 'One per card']], String(+S.prints), v => `data-prints="${v}"`) : ''}
    <div class="does5">${list ? act('pages', 'Pages', 'button[data-mode=pages]') : act('list', 'List', 'button[data-mode=list]')}${list || !n ? '' : act('far', 'All pages', 'button[data-far]')}${list ? n ? act('print', 'Print', '[data-print]') : '' : act('print', 'Print', 'button[data-paper]:not(.pocket)') + act('cam', 'Picture', 'button[data-poster]')}<button type="button" data-press="[data-pin]" class="${pinned(b) ? 'full' : ''}">${line(ICON.pin, 25)}${pinned(b) ? 'Unpin' : 'Pin'}</button>${api.send ? `<button type="button" data-send-binder>${line(ICON.share, 25)}Share</button>` : ''}</div>
    ${picks.length ? `<div class="picks">${picks.map(k => `<label class="pick"><span class="sr">${NAMES[k]}</span><select data-filter="${k}">${c[k].map(([v, t]) => `<option value="${esc(v)}"${(f[k] || '') === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div>` : ''}
    ${c.frame ? `<button type="button" role="switch" class="row sw" data-frame aria-checked="${!!f.frame}"><span>${esc(c.frame[0][1])}</span><i aria-hidden="true"></i></button>` : ''}
    <div class="lines">${some ? `<button type="button" class="row" data-wish-all>${line(ICON.heart)}<span></span></button>` : ''}
    ${marks ? `<button type="button" class="row" data-mark-all>${line(ICON.mark)}<span>${b.cards.every(owned) ? `Take the marks off all ${count(n)}` : `I have all ${count(n)}: mark them`}</span></button>` : ''}
    ${b.key.startsWith('plan=') ? '' : `<button type="button" class="row" data-press="[data-shelf]">${line(ICON.shelf)}<span>${shelved(b) ? 'Remove from shelf' : 'Put on shelf'}</span></button>`}
    ${b.dex ? `<a class="row" href="wall">${line(ICON.wall)}<span>All of them on one wall</span></a>` : ''}
    ${b.ids ? '' : amongAll(b).map(([to, t]) => `<a class="row" href="${esc(to)}">${line(to.startsWith('face/') ? ICON.face : ICON.wall)}<span>${esc(t)}</span></a>`).join('')}
    ${api.others ? `<a class="row" href="${api.others}">${line(ICON.folk)}<span>Fill it together</span></a>` : ''}
    ${b.hidden?.length ? `<button type="button" class="row" data-press="[data-hidden]">${line(ICON.eye)}<span>${count(b.hidden.length)} prize and staff card${b.hidden.length > 1 ? 's' : ''} hidden</span></button>` : ''}${own}
    ${offerTour(have.any()) ? `<button type="button" class="row" data-press="[data-tour]">${line(ICON.tour)}<span>New here? Show me around</span></button>` : ''}
    ${list ? '' : `<button type="button" class="row" data-all-fits aria-expanded="${all}">${line(ICON.pages)}<span>${all ? 'Fewer page sizes' : 'More page sizes'}</span></button>`}</div>
    ${all && !list ? `<div class="fits more-fits" role="group" aria-label="More page sizes">${REST.map(tile).join('')}</div>${ownForm([...TILES, ...REST].some(same))}` : ''}
    ${legend()}`;
}
// The symbols on the open page, with what they mean.
function legend() { const keys = !S.prints || S.mode === 'list' ? [] : [...new Set($$('.book .spread .pocket[data-card]:not(.paper)', app).flatMap(p => symbolsOf(byId.get(p.dataset.card)?.variant)))]; return keys.length ? `<h4>Symbols on this page</h4><ul class="signs">${wordsFor(keys).map(([k, name, means]) => `<li><i class="s-${k}">${drawing(k)}</i><span><b>${esc(name)}</b> ${esc(means)}</span></li>`).join('')}</ul>` : ''; }

// Drawn again after every change, but only if something is different; what has the focus and how far it's scrolled stay.
export function refreshOptions() {
  if (!sheet) return; const now = html(), body = $('.rest', sheet); if (now === drawn) return; drawn = now;
  const a = document.activeElement, was = body.contains(a) && a.dataset ? [...Object.entries(a.dataset)].filter(([k]) => /^(filter|value|fit|prints|press|allFits|wishAll|markAll|frame)$/.test(k)).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, x => '-' + x.toLowerCase())}="${CSS.escape(v)}"]`).join('') : '', field = a?.matches?.('form.own input') ? $$('form.own input', body).indexOf(a) : -1, top = body.scrollTop, row = $('.chips', body)?.scrollLeft;
  body.innerHTML = now; api.words(); body.scrollTop = top; const chips = $('.chips', body); if (chips && row !== undefined) chips.scrollLeft = row;
  if (field > -1) $$('form.own input', body)[field]?.focus({ preventScroll: true }); else if (was) $(was, body)?.focus({ preventScroll: true });
}
export function openOptions(lent) {
  api = lent; all = false; drawn = ''; shade = document.createElement('i'); shade.className = 'shade'; sheet = document.createElement('section'); sheet.id = 'options'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'options-name');
  sheet.innerHTML = `<i class="grab" aria-hidden="true"></i><header><button type="button" class="shut" data-shut aria-label="Close">${line(ICON.x)}</button><h3 id="options-name">Options</h3></header><div class="rest"></div>`; document.body.append(shade, sheet); app.inert = true; refreshOptions();
  const me = sheet, shut = () => me === sheet && api.close(); shade.addEventListener('click', shut); follow(sheet, { open: () => me === sheet, set: shut });
  sheet.addEventListener('click', e => {
    const at = q => e.target.closest(q); let el;
    if (at('[data-shut]')) shut();
    else if (el = at('[data-fit]')) { const [c, r] = el.dataset.fit.split('x').map(Number); api.setSize(c, r); }
    else if (at('[data-all-fits]')) { all = !all; refreshOptions(); $(all ? '.more-fits' : '.fits', sheet).scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); }
    else if (el = at('[data-press]')) { const q = el.dataset.press; api.close().then(() => $(q, app)?.click()); }
    else if (at('[data-send-binder]')) { const go = api.send; api.close().then(go); }
    else if (at('[data-mark-all]')) { const go = api.markAll; api.close().then(go); }
  });
  sheet.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); shut(); } e.stopPropagation(); }); // the arrows would turn the pages behind it
  if (S.mode !== 'list') lazy(() => import('./allpages.js')).then(m => m.ready()).catch(() => {}); // one tap away: it's there when it's asked for
  $('[data-options]', app)?.setAttribute('aria-expanded', true); void sheet.offsetHeight; for (const x of [sheet, shade]) x.classList.add('in'); $('.shut', sheet).focus({ preventScroll: true }); lead($('.chips [aria-pressed=true]', sheet), false);
}
// Says whether it was open. The page behind can be used at once, while it's still on its way down.
export function closeOptions() {
  if (!sheet) return false; const gone = [sheet, shade]; sheet = shade = null; app.inert = false; for (const x of gone) x.classList.remove('in'); gone[0].inert = true; setTimeout(() => gone.forEach(x => x.remove()), calm.matches ? 0 : 420);
  const b = $('[data-options]', app); b?.setAttribute('aria-expanded', false); b?.focus({ preventScroll: true }); return true;
}
