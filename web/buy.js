// Buying several cards at once: tiles to tick, and a bar at the bottom with how many they are, what they cost today and the way to TCGplayer's list page (bulk.js). For the wish list (collection.js) and what's missing in a binder (app/buyrest.js).
import { bulk } from './bulk.js';

export const CART = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.500h2.500l2.200 10.500h10.300l2-7.500H6.600"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16.500" cy="19" r="1.300"/></svg>';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), count = n => n.toLocaleString('en-US'), usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: v < 10 ? 2 : 0, maximumFractionDigits: v < 10 ? 2 : 0 });
const price = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 100 ? 2 : 0 });
// "Charizard 4" is Charizard: its number is in the line below.
const named = c => (c.no && c.name.endsWith(` ${c.no.split('/')[0]}`) ? c.name.slice(0, -c.no.split('/')[0].length - 1) : c.name).replace(/ Prism Star$/, ' ◇').replace(/ Star(?= δ$|$)/, ' ★');
export const tile = (c, src, on = false) => `<button type="button" class="buy-tile" data-id="${esc(c.id)}" aria-pressed="${on}">${src ? `<img crossorigin="anonymous" loading="lazy" src="${esc(src)}" alt="">` : '<i class="no"></i>'}<i class="tick" aria-hidden="true"></i><b>${esc(named(c))}</b><span>${esc(c.set)}${c.no || c.variant ? `<br>${esc([c.pn ?? c.no, (c.variant ?? '').replace('Reverse Holo', 'Reverse holo')].filter(Boolean).join(' · '))}` : ''}<br>${c.price ? price(c.price) : 'No price'}</span></button>`;

// A product at TCGplayer can be there in several printings, and its list page can't be told which: whoever wants another one than the plain one has to choose it there.
const PRINTED = /-(r|1h?)$/;
// place: what the bar goes into. ids: the partner numbers (site/settings.json). change(there): the bar has come or gone.
export function bar(place, { ids = {}, change = () => {} } = {}) {
  const el = document.createElement('div'); el.className = 'buybar'; el.hidden = true; el.innerHTML = `<p role="status"><b></b><small></small></p><a class="go" target="_blank">${CART}<span></span></a>`; place.append(el);
  const [b, small, go, word] = ['b', 'small', '.go', '.go span'].map(q => el.querySelector(q)); let lists = [], at = 0;
  const lead = () => { const l = lists[at]; if (!l) return; go.href = l.url; go.rel = l.rel; word.textContent = lists.length > 1 ? `Buy ${at + 1} of ${lists.length}` : 'Buy'; go.setAttribute('aria-label', `${lists.length > 1 ? `Buy, list ${at + 1} of ${lists.length}` : 'Buy'} at TCGplayer, opens in a new tab`); };
  go.addEventListener('click', () => { if (lists.length > 1) setTimeout(() => { at = (at + 1) % lists.length; lead(); }, 400); }); // a list too long for one link: the next part
  return { el, set(cards) {
    const was = !el.hidden; lists = bulk(cards, { ids }); at = 0; el.hidden = !lists.length; if (was === el.hidden) change(!el.hidden); if (el.hidden) return;
    const sum = lists.reduce((a, l) => a + l.sum, 0), without = lists.reduce((a, l) => a + l.without, 0); b.textContent = `${count(cards.length)} card${cards.length === 1 ? '' : 's'}${sum ? `, ${usd(sum)}` : ''}`;
    small.textContent = [cards.some(c => PRINTED.test(c.id)) && 'Choose the printing there', without && `${count(without)} without a price`, lists[0].paid && 'Paid link'].filter(Boolean).join(' · '); small.hidden = !small.textContent; lead();
  } };
}
