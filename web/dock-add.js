// Add cards above the bar (places.js opens it): the part of Profile for it (numbers.js), on whatever page one is. That page stays, and learns of the new cards at once.
// On Profile it's the page's own section that comes up here and goes back when it's closed.
import { lazy, style } from './get.js';
import { badge } from './app/symbols.js';
import { numbers } from './numbers.js';
import { getJson, have, read, store, wish } from './pages.js';

const HTML = `<section id="numbers" class="card" data-how="any">
 <div class="n-top"><h2>Add cards</h2><div id="how" class="seg" role="group" aria-label="Add cards"><button type="button" data-from="any" aria-pressed="true">Any set</button><button type="button" data-from="set" aria-pressed="false">One set</button><button type="button" data-scan aria-label="Scan with the camera"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.500A2.5 2.5 0 0 1 6.5 6H8l1.3-2h5.400L16 6h1.500A2.5 2.5 0 0 1 20 8.500v8a2.5 2.5 0 0 1-2.5 2.500h-11A2.5 2.5 0 0 1 4 16.500z"/><circle cx="12" cy="12.5" r="3.6"/></svg></button></div></div>
 <div id="any"></div>
 <form><label class="pickset"><span class="sr">Set</span><select disabled><option>Loading…</option></select></label>
  <input id="nos" placeholder="25 173 25r 175 to 178" aria-label="Card numbers" aria-describedby="lit" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">
  <button class="big" id="add" disabled>Add cards</button></form>
 <p id="litrow"><span id="lit" role="status"></span> <button type="button" class="soft" id="unadd" hidden>Undo</button></p>
 <div id="had" class="choice" role="group" aria-label="Cards you typed that you have already" hidden><span></span><button type="button" data-more="1">Add as more copies</button><button type="button" data-more="0">I typed all I have</button></div>
 <div id="from" role="group" aria-label="Cards of other sets with these numbers" hidden></div>
 <div id="versions" role="group" hidden></div>
 <div id="each" class="seg" role="group" aria-label="Which cards" hidden><button type="button" data-each="1">Every version</button><button type="button" data-each="0">One per card</button></div>
 <div id="set" role="group" aria-label="The cards of this set" hidden></div>
 <a id="inbinder" hidden>Open this set’s binder</a>
</section>`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), usd = v => v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: v < 100 ? 2 : 0 }), some = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;
const files = new Map(), file = url => { if (!files.has(url)) files.set(url, getJson(url).catch(e => { files.delete(url); throw e; })); return files.get(url); };
// Whatever else is on the page hears of it the way it hears of another tab (watch in pages.js).
const tell = () => { for (const key of ['binder-have', 'binder-wish', 'binder-copies']) dispatchEvent(new StorageEvent('storage', { key })); };
let box, own, sheet, spot = null, styles;

// The set whose binder is open is the one someone adds to there, and nowhere else.
const setHere = () => /\/set\/([^/]+?)(?:\.html)?$/.exec(location.pathname)?.[1];
export async function open(dialog) {
  if (!box) {
    box = dialog; styles = Promise.all(['numbers.css', 'dock-add.css'].map(f => document.querySelector(`link[href*="web/${f}"]`) || style(new URL(`./${f}`, import.meta.url))));
    box.innerHTML = '<a class="whole" href="collection#numbers">See the whole set</a>'; own = document.querySelector('main #numbers'); box.addEventListener('close', () => { if (spot) { spot.replaceWith(sheet); spot = null; } });
    // Typing is for this and not for the page under it: there the arrow keys turn pages.
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('click', e => { const a = e.target.closest('.whole'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); const set = box.querySelector('select').value, to = own ? 'collection#numbers' : `collection?set=${encodeURIComponent(set)}#numbers`; if (!own) { location.replace(to); return; } addEventListener('popstate', () => setTimeout(() => { location.hash = '#numbers'; }, 0), { once: true }); history.back(); });
  }
  await styles; if (history.state?.add !== true || box.open) return;
  const slug = setHere(); if (own) { sheet = own; spot = document.createComment('numbers'); own.replaceWith(spot); box.prepend(own); }
  else if (!sheet) {
    box.insertAdjacentHTML('afterbegin', HTML); sheet = box.querySelector('#numbers');
    numbers(sheet, { file, some, usd, esc, have, wish, store, changed: tell, badge, prints: on => { if (on != null) { store.set('binder-prints', JSON.stringify(on)); if (document.getElementById('app')) lazy(() => import('./app/engine.js')).then(e => e.fromAccount(['settings'])).catch(console.warn); } return read('prints', true) !== false; } });
  } else { have.list(); sheet.adds.draw(); }
  sheet.adds.from(slug); box.fit?.(); box.show(); sheet.adds.open(); sheet.adds.focus();
}
