// Buying several cards at once: tiles to tick, and a bar at the bottom with how many they are, what they cost today and the way to TCGplayer's list page (bulk.js). For the wish list (collection.js) and what's missing in a binder (app/buyrest.js).
import { bulk } from './bulk.js';

export const CART = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.500h2.500l2.200 10.500h10.300l2-7.500H6.600"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16.500" cy="19" r="1.300"/></svg>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), count = n => n.toLocaleString('en-US'), usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: v < 10 ? 2 : 0, maximumFractionDigits: v < 10 ? 2 : 0 });
const price = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 100 ? 2 : 0 });
// "Charizard 4" is Charizard: its number is in the line below.
const named = c => (c.no && c.name.endsWith(` ${c.no.split('/')[0]}`) ? c.name.slice(0, -c.no.split('/')[0].length - 1) : c.name).replace(/ Prism Star$/, ' ◇').replace(/ Star(?= δ$|$)/, ' ★');
export const tile = (c, src, on = false) => `<button type="button" class="buy-tile" data-id="${esc(c.id)}" aria-pressed="${on}">${src ? `<img crossorigin="anonymous" loading="lazy" src="${esc(src)}" alt="">` : '<i class="no"></i>'}<i class="tick" aria-hidden="true"></i><b>${esc(named(c))}</b><span>${esc(c.set)}${c.no || c.variant ? `<br>${esc([c.pn ?? c.no, (c.variant ?? '').replace('Reverse Holo', 'Reverse holo')].filter(Boolean).join(' · '))}` : ''}<br>${c.price ? price(c.price) : 'No price'}</span></button>`;

// Several lists: one for each printing (bulk.js), and one more where a link would get too long. The bar goes through them, and says what to tick at TCGplayer for each.
// Whoever shows it says that the links are paid, if they are (ids.tcgplayer). place: what the bar goes into. ids: the partner numbers (site/settings.json). from: the binder (cameFrom in shops.js). change(there): the bar has come or gone.
export function bar(place, { ids = {}, from = '', change = () => {} } = {}) {
  const el = document.createElement('div'); el.className = 'buybar'; el.hidden = true; el.innerHTML = `<p role="status"><b></b><small></small></p><a class="go" target="_blank">${CART}<span></span></a>`; place.append(el);
  const [b, small, go, word] = ['b', 'small', '.go', '.go span'].map(q => el.querySelector(q)); let lists = [], at = 0, bare = 0;
  const lead = () => { const l = lists[at]; if (!l) return; small.textContent = [l.printing && `Printing: ${l.printing}`, bare && `${count(bare)} without a price`].filter(Boolean).join(' · '); small.hidden = !small.textContent; go.href = l.url; go.rel = l.rel; word.textContent = lists.length > 1 ? `Buy ${at + 1} of ${lists.length}` : 'Buy'; go.setAttribute('aria-label', `${lists.length > 1 ? `Buy, list ${at + 1} of ${lists.length}` : 'Buy'} at TCGplayer, opens in a new tab${l.printing ? `. There, printing: ${l.printing}` : ''}`); };
  go.addEventListener('click', () => { if (lists.length > 1) setTimeout(() => { at = (at + 1) % lists.length; lead(); }, 400); }); // the next one
  return { el, set(cards, known) {
    const was = !el.hidden; lists = bulk(cards, { ids, known, from }); at = 0; el.hidden = !lists.length; if (was === el.hidden) change(!el.hidden); if (el.hidden) return;
    const sum = lists.reduce((a, l) => a + l.sum, 0); bare = lists.reduce((a, l) => a + l.without, 0); b.textContent = `${count(cards.length)} card${cards.length === 1 ? '' : 's'}${sum ? `, ${usd(sum)}` : ''}`; lead();
  } };
}
