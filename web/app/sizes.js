// The button for the size of a page, and its menu: the common sizes, more of them, and one's own.
import { $, $$, app, esc, S } from './base.js';

const COMMON = [[2, 2], [3, 3], [4, 3]], MORE = [[1, 1], [1, 2], [2, 3], [3, 2], [4, 2], [4, 4], [5, 4]];
// One digit each way, but not more than fits a page: readable cards, and no strips.
export const MOST = 36;
export const fits = (c, r) => c >= 1 && r >= 1 && c <= 9 && r <= 9 && c * r <= MOST && Math.max(c, r) <= 2 * Math.min(c, r);
// What was saved: 2 or 3 from before there was a menu, else "4x3".
export function sizeFrom(saved) { const m = String(saved ?? '').match(/^(\d)(?:x(\d))?$/), c = +m?.[1], r = +(m?.[2] ?? m?.[1]); return m && fits(c, r) ? [c, r] : [3, 3]; }
export const sizeName = (c, r) => c === r ? String(c) : `${c}x${r}`;

const chevron = '<svg class="chev" viewBox="0 0 12 8" width="12" height="8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.500 1.500L6 6l4.500-4.500"/></svg>';
export const sizeSwitch = () => `<div class="sizes"><button data-sizes aria-haspopup="dialog" aria-expanded="${!!menu}" aria-label="${S.cols}×${S.rows} pockets on a page"><span>${S.cols}×${S.rows}</span>${chevron}</button></div>`;

export const sketch = (c, r) => { const w = Math.min(22 / c, 26 / r * .72), h = w / .72, x = (26 - w * c) / 2, y = (28 - h * r) / 2; return `<svg viewBox="0 0 26 28" width="26" height="28" aria-hidden="true">${Array.from({ length: c * r }, (_, i) => `<rect x="${(x + i % c * w + .7).toFixed(1)}" y="${(y + Math.floor(i / c) * h + .7).toFixed(1)}" width="${(w - 1.4).toFixed(1)}" height="${(h - 1.4).toFixed(1)}" rx="1" fill="currentColor"/>`).join('')}</svg>`; };
const option = ([c, r]) => `<button type="button" data-size="${c}x${r}" aria-pressed="${c === S.cols && r === S.rows}">${sketch(c, r)}<b>${c}×${r}</b><span>${c * r} pocket${c * r > 1 ? 's' : ''}</span></button>`;

// known: the open size is one of those listed above it. The sheet on phones (phone.js) has it too.
export const ownForm = known => `<form class="own"><span id="own-size">Custom</span><input inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Pockets across" aria-describedby="own-note" value="${known ? '' : S.cols}" placeholder="${S.cols}"><i>×</i><input inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Pockets down" aria-describedby="own-note" value="${known ? '' : S.rows}" placeholder="${S.rows}"><p id="own-note" role="status"></p></form>`;
let menu = null, all = false, change = () => {};
export const onSize = f => { change = f; };
function draw(focus) {
  const known = [...COMMON, ...MORE].some(([c, r]) => c === S.cols && r === S.rows); if (MORE.some(([c, r]) => c === S.cols && r === S.rows)) all = true;
  menu.innerHTML = `<div class="opts">${COMMON.map(option).join('')}</div>
    <button type="button" class="moresizes" data-allsizes aria-expanded="${all}">${all ? 'Fewer sizes' : 'More sizes'}${chevron}</button>
    ${all ? `<div class="opts">${MORE.map(option).join('')}</div>` : ''}
    ${ownForm(known)}`;
  if (focus) $(focus, menu)?.focus();
}
function place() {
  const b = $('[data-sizes]', app); if (!menu || !b) return close();
  const r = b.getBoundingClientRect(), w = menu.offsetWidth;
  Object.assign(menu.style, { left: Math.max(10, Math.min(innerWidth - w - 10, r.right - w)) + 'px', top: r.bottom + 8 + 'px', maxHeight: innerHeight - r.bottom - 20 + 'px' });
}
export function close(back) { if (!menu) return; menu.remove(); menu = null; const b = $('[data-sizes]', app); b?.setAttribute('aria-expanded', false); if (back) b?.focus({ preventScroll: true }); }
function open() {
  menu = document.createElement('div'); menu.id = 'sizes'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Pockets on a page'); document.body.append(menu); all = false;
  $('[data-sizes]', app).setAttribute('aria-expanded', true); draw(); place(); ($('[aria-pressed=true]', menu) ?? $('.own input', menu)).focus({ preventScroll: true });
}
const pick = (c, r) => { change(c, r); };
// After the page has been drawn in its new size, the menu shows what's chosen.
export function sizeShown() { if (!menu) return; const at = document.activeElement?.closest?.('#sizes [data-size]')?.dataset.size, own = !!document.activeElement?.closest?.('.own'); $('[data-sizes]', app)?.setAttribute('aria-expanded', true); for (const o of $$('[data-size]', menu)) o.setAttribute('aria-pressed', o.dataset.size === `${S.cols}x${S.rows}`); if (at && !own) $(`[data-size="${at}"]`, menu)?.focus({ preventScroll: true }); place(); }

document.addEventListener('click', e => {
  if (e.target.closest?.('[data-sizes]')) { menu ? close() : open(); return; }
  if (!menu) return;
  const o = e.target.closest?.('#sizes [data-size]'); if (o) { const [c, r] = o.dataset.size.split('x').map(Number); pick(c, r); close(true); return; }
  if (e.target.closest?.('[data-allsizes]')) { all = !all; const y = menu.scrollTop; draw('[data-allsizes]'); menu.scrollTop = y; place(); }
});
document.addEventListener('pointerdown', e => { if (menu && !e.target.closest?.('#sizes, [data-sizes]')) close(); });
document.addEventListener('focusin', e => { if (menu && !e.target.closest?.('#sizes, [data-sizes]')) close(); if (e.target.closest?.('.own')) e.target.select?.(); });
// One digit in the first field moves on to the second; the second one applies it.
document.addEventListener('input', e => {
  const f = e.target.closest?.('form.own'); if (!f) return;
  const [a, b] = $$('input', f), note = $('p', f); e.target.value = e.target.value.replace(/[^1-9]/g, '').slice(-1); note.textContent = '';
  if (e.target === a && a.value) { b.focus(); b.select(); }
  if (e.target === b && b.value) use(f);
});
function use(f) {
  const [a, b] = $$('input', f), c = +(a.value || a.placeholder), r = +(b.value || b.placeholder), note = $('p', f);
  if (fits(c, r)) { note.textContent = `${c}×${r}: ${c * r} pocket${c * r > 1 ? 's' : ''} a page`; pick(c, r); return true; }
  note.textContent = c * r > MOST ? `That’s ${c * r}. A page holds up to ${MOST} pockets.` : 'One side can’t be more than twice the other.';
  b.select(); return false;
}
document.addEventListener('submit', e => { const f = e.target.closest?.('.own'); if (f && use(f)) close(true); });
document.addEventListener('keydown', e => {
  if (!menu) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(true); return; }
  if (!menu.contains(e.target)) return;
  const own = e.target.closest('.own'), list = $$('button, input', menu), i = list.indexOf(e.target);
  if (own && e.key === 'Backspace' && !e.target.value && e.target !== $('input', own)) { e.preventDefault(); $('input', own).focus(); }
  if (/^Arrow/.test(e.key)) { e.stopImmediatePropagation(); if (own && /Left|Right/.test(e.key)) return; e.preventDefault(); list[(i + (/Down|Right/.test(e.key) ? 1 : -1) + list.length) % list.length].focus(); }
}, true);
addEventListener('resize', () => menu && place());
