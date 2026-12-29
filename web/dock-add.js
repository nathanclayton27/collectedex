// Add cards above the bar (places.js opens it): "Add cards by number" (numbers.js) as it is on My collection, on whatever page one is. That page stays, and learns of the new cards at once.
// On My collection it's the page's own section that comes up here and goes back when it's closed.
import { badge } from './app/symbols.js';
import { numbers } from './numbers.js';
import { getJson, have, store, wish } from './pages.js';

const HTML = `<section id="numbers" class="card">
 <h2>Add cards by number</h2>
 <p class="sub">Pick the set, then type the numbers on your cards or tap them. For a reverse holo, put an r after the number.</p>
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
const read = (k, d) => { try { return JSON.parse(store.get('binder-' + k)) ?? d; } catch { return d; } };
// Whatever else is on the page hears of it the way it hears of another tab (watch in pages.js).
const tell = () => { for (const key of ['binder-have', 'binder-wish', 'binder-copies']) dispatchEvent(new StorageEvent('storage', { key })); };
let box, own, sheet, spot = null, styles;

// The set whose binder is open is most likely the one someone wants to add to.
const setHere = () => /\/set\/([^/]+?)(?:\.html)?$/.exec(location.pathname)?.[1];
export async function open(dialog) {
  if (!box) {
    box = dialog; styles = Promise.all(['numbers.css', 'dock-add.css'].map(f => new Promise(ok => { if (document.querySelector(`link[href*="web/${f}"]`)) return ok(); document.body.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`./${f}`, import.meta.url).href, onload: ok, onerror: ok })); })));
    box.innerHTML = '<a class="whole" href="collection#numbers">See the whole set</a>'; own = document.querySelector('main #numbers'); box.addEventListener('close', () => { if (spot) { spot.replaceWith(sheet); spot = null; } });
    // Typing is for this and not for the page under it: there the arrow keys turn pages.
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    box.addEventListener('click', e => { const a = e.target.closest('.whole'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); const set = box.querySelector('select').value, to = own ? 'collection#numbers' : `collection?set=${encodeURIComponent(set)}#numbers`; if (!own) { location.replace(to); return; } addEventListener('popstate', () => setTimeout(() => { location.hash = '#numbers'; }, 0), { once: true }); history.back(); });
  }
  await styles; if (history.state?.add !== true || box.open) return;
  if (own) { sheet = own; spot = document.createComment('numbers'); own.replaceWith(spot); box.prepend(own); }
  else if (!sheet) {
    const slug = setHere(); if (slug) store.set('binder-numbers', slug); box.insertAdjacentHTML('afterbegin', HTML); sheet = box.querySelector('#numbers');
    const by = numbers(sheet, { file, some, usd, esc, have, wish, store, changed: tell, badge, prints: on => { if (on != null) { store.set('binder-prints', JSON.stringify(on)); if (document.getElementById('app')) import('./app/engine.js').then(e => e.fromAccount(['settings'])).catch(console.warn); } return read('prints', true) !== false; } }); sheet.redraw = by.draw;
  } else { const slug = setHere(), pick = sheet.querySelector('select'); have.list(); if (slug && pick.value !== slug && [...pick.options].some(o => o.value === slug)) { pick.value = slug; pick.dispatchEvent(new Event('change', { bubbles: true })); } else sheet.redraw(); }
  box.fit?.(); box.show(); sheet.querySelector('#nos').focus({ preventScroll: true });
}
