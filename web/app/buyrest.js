// What's missing in a binder, in a window over it, to buy at once: everything that has a price is ticked, and a tap takes a card out or in again.
// engine.js opens and closes it, and keeps the browser's history in step.
import { style } from '../get.js';
import { bar, tile } from '../buy.js';
import { cameFrom } from '../shops.js';
import { $, $$, calm, count, esc, total } from './base.js';
import { owned } from './data.js';

let box = null, from = null, css, more = null;
export const buyOpen = () => !!box?.open;
export const isBuy = el => el === box;
export const missingIn = b => b.cards.filter(c => !owned(c));
const STEP = 60;

export async function openBuy(b, source, ids, still = () => true) {
  await (css ??= style(new URL('../buy.css', import.meta.url)).catch(e => { css = null; throw e; })); if (!still()) return;
  if (!box) { box = document.createElement('dialog'); box.id = 'buying'; box.setAttribute('aria-labelledby', 'buying-name'); document.body.append(box); }
  const cards = missingIn(b).sort((x, y) => (y.price ?? 0) - (x.price ?? 0)), on = new Set(cards.filter(c => c.price != null).map(c => c.id)), whole = cards.length === b.cards.length, n = cards.length; from = source;
  box.innerHTML = `<header><button type="button" class="shut" data-unbuy aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><h2 id="buying-name">Buy ${whole ? n === 1 ? 'it' : 'them all' : 'the rest'}</h2></header>
    <p><span>${count(n)} card${n === 1 ? '' : 's'}, ${total(cards.reduce((a, c) => a + (c.price ?? 0), 0))} at today’s market prices.${ids.tcgplayer ? ' We may earn a commission when you buy through our links.' : ''}</span>${n > 1 ? '<button type="button" class="none"></button>' : ''}</p><div class="buy-tiles"></div><i class="end"></i>`;
  const grid = $('.buy-tiles', box), none = $('.none', box), line = bar(box, { ids, from: cameFrom(b.key) }), known = (b.whole ?? b.cards).map(c => c.id), draw = () => { line.set(cards.filter(c => on.has(c.id)), known); if (none) none.textContent = on.size ? 'Untick all' : 'Tick all'; };
  let drawn = 0; const next = () => { grid.insertAdjacentHTML('beforeend', cards.slice(drawn, drawn += STEP).map(c => tile(c, c.img, on.has(c.id))).join('')); if (drawn >= n) more?.disconnect(); };
  grid.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.outerHTML = '<i class="no"></i>'; }, true);
  grid.addEventListener('click', e => { const t = e.target.closest('.buy-tile'); if (!t) return; const id = t.dataset.id; if (!on.delete(id)) on.add(id); t.setAttribute('aria-pressed', on.has(id)); draw(); });
  none?.addEventListener('click', () => { if (on.size) on.clear(); else for (const c of cards) on.add(c.id); for (const t of $$('.buy-tile', grid)) t.setAttribute('aria-pressed', on.has(t.dataset.id)); draw(); });
  next(); draw(); box.showModal(); $('.shut', box).focus({ preventScroll: true }); box.scrollTop = 0;
  more?.disconnect(); more = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting) && drawn < n) { next(); more.unobserve($('.end', box)); if (drawn < n) more.observe($('.end', box)); } }, { root: box, rootMargin: '900px' }); if (drawn < n) more.observe($('.end', box));
  if (!calm.matches) box.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' });
}
export function shutBuy() { if (!buyOpen()) return; more?.disconnect(); box.close(); box.innerHTML = ''; if (from?.isConnected) from.focus({ preventScroll: true }); from = null; }
