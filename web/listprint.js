// A binder's list on paper: sheets of their own in the look of the checklists (sheet.css), with the rows of the list as it's sorted and filtered right now. Sets as they are have a checklist, and Print leads there.
// They're put behind the page before every print, the browser's own command too, and only paper shows them. The list itself doesn't print well: Firefox lays the binder's name over its rows and cuts them in two at the end of a page.
import { style } from './get.js';
import { count, esc, S, signs, total, usd } from './app/base.js';
import { owned, titleOf } from './app/data.js';
import { only } from './app/look.js';

export const ready = () => style(new URL('./listprint.css', import.meta.url));
// Millimeters. The sheet is 196 × 253: Letter and A4, also in a browser that keeps half an inch around it.
const ROOM = 218, COLUMN = 95, TEXT = "'Hanken Grotesk',Arial,sans-serif", ruler = document.createElement('canvas').getContext('2d');
const wide = (t, size, weight) => { ruler.font = `${weight} 100px ${TEXT}`; return ruler.measureText(t).width * size / 100; };
// Smaller letters where a line is too long, down to seven tenths. What's longer still ends in dots.
const fit = (w, size, room) => w <= room ? '' : ` style="font-size:${(size * Math.max(.7, room / w * .98)).toFixed(2)}mm"`;
const box = c => `<i>${owned(c) ? '<svg viewBox="0 0 24 24"><path d="M4 14q4 2.400 5.500 7.500Q13 9 22 3"/></svg>' : ''}</i>`, price = c => `<em>${c.price == null ? '–' : usd(c.price)}</em>`;
// In a set one line is enough: number, name, version. Anywhere else a second one says which set.
const short = (c, no) => `<li>${box(c)}<b>${esc((c.nr ?? c.no ?? '').split('/')[0])}</b><span${fit(wide(c.name, 3.1, 650) + wide(` ${c.variant ?? ''}`, 3.1, 450), 3.1, COLUMN - 21.5 - no)}><strong>${signs(c.name)}</strong> ${esc(c.variant ?? '')}</span>${price(c)}</li>`;
const long = c => { const where = [c.set, c.nr ?? c.no].filter(Boolean).join(' '), what = [where, c.variant].filter(Boolean).join(', '); return `<li>${box(c)}<span><strong${fit(wide(c.name, 3.4, 650), 3.4, COLUMN - 22)}>${signs(c.name)}</strong><small${fit(wide(what, 2.9, 450), 2.9, COLUMN - 22)}>${esc(what)}</small></span>${price(c)}</li>`; };

export function clear() { document.querySelector('#onpaper')?.remove(); document.querySelector('#onpaper-size')?.remove(); document.body.classList.remove('listing'); }
export function put(list) {
  clear(); if (!list.length) return; const b = S.b, every = b.whole ?? b.cards, mine = every.filter(owned), sum = l => l.reduce((a, c) => a + (c.price ?? 0), 0), cash = n => n < .005 ? '$0' : total(n), left = every.length - mine.length;
  const high = b.byNumber ? 5.3 : 9.1, each = Math.floor(ROOM / high), pages = Math.ceil(list.length / each / 2), no = b.byNumber ? Math.max(...list.map(c => wide((c.nr ?? c.no ?? '').split('/')[0], 3.1, 500)), 3) : 0, name = titleOf(b), kind = only(b) || 'list', size = Math.min(10, 176 / (.72 * (name.length + kind.length * .55 + 1)));
  const facts = mine.length && list.length === every.length ? `${count(mine.length)} of ${count(every.length)} cards in your collection, ${cash(sum(mine))}.${left ? ` Missing: ${cash(sum(every) - sum(mine))}.` : ''}` : `${count(list.length)} card${list.length === 1 ? '' : 's'}, ${cash(sum(list))} in all.`, domain = location.hostname.replace(/^www\./, ''), day = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const el = document.createElement('div'); el.id = 'onpaper'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = `--high:${high}mm;--no:${(no + 1.6).toFixed(1)}mm`;
  el.innerHTML = Array.from({ length: pages }, (_, p) => { const l = list.slice(p * each * 2, (p + 1) * each * 2); return `<section><header><h1 style="font-size:${size.toFixed(1)}mm">${esc(name)} <small>${esc(kind.toLowerCase())}</small></h1><p>${facts}</p></header><div>${[l.slice(0, each), l.slice(each)].map(x => `<ol>${x.map(b.byNumber ? c => short(c, no) : long).join('')}</ol>`).join('')}</div><footer><b><img class="crest" src="web/icons/icon.svg?2" alt="" width="24" height="24">${esc(domain)}</b><span>Prices of ${day}</span><span>${pages > 1 ? `${p + 1} of ${pages}` : ''}</span></footer></section>`; }).join('');
  const page = document.createElement('style'); page.id = 'onpaper-size'; page.textContent = '@page{margin:0}'; document.body.append(page, el); document.body.classList.add('listing');
}
