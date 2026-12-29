// The moment a page is full: the card that was missing drops into its pocket, foil light runs over the whole page, and it says what's complete. Loaded when it happens for the first time.
import { $, app, calm } from './app/base.js';

let css; const ready = () => css ??= new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./cheer.css', import.meta.url).href; l.onload = ok; l.onerror = () => { css = null; l.remove(); ok(); }; document.body.append(l); });
const make = (cls, r, host) => { const e = document.createElement('div'); e.className = cls; Object.assign(e.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); host.append(e); return e; };
// The page still moves a little when a card goes back into it: waits until everything stands.
async function still(els) { let last = '', n = 0; for (let i = 0; i < 80 && n < 3; i++) { const now = els.map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(x => x.toFixed(1)); }).join(); n = now === last ? n + 1 : 0; last = now; await new Promise(requestAnimationFrame); } }
const wait = ms => new Promise(ok => setTimeout(ok, ms));

// pages: the elements of the pages that are full now. pockets: the ones that were filled last (at most a few drop). words: what it says. all: the whole binder.
export async function cheer({ pages, pockets, words, all, light }) {
  await ready(); $('.cheer', document.body)?.remove();
  const layer = document.createElement('div'); layer.className = `cheer${all ? ' all' : ''}`; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer); // it's said in #say, for everybody
  await still([...pages, ...pockets.slice(0, 6)]); if (!layer.isConnected) return;
  const rects = pages.map(p => p.getBoundingClientRect()).filter(r => r.width && r.bottom > 0 && r.top < innerHeight); if (!rects.length) { layer.remove(); return; }
  const said = make('words', { left: Math.min(...rects.map(r => r.left)), top: Math.min(...rects.map(r => r.top)), width: Math.max(...rects.map(r => r.right)) - Math.min(...rects.map(r => r.left)), height: rects[0].height }, layer), b = document.createElement('b'); b.textContent = words; said.append(b);
  if (!calm.matches) {
    for (const p of pockets.slice(0, 6)) {
      const img = $('img', p), r = (img ?? p).getBoundingClientRect(); if (!img?.naturalWidth || !r.width) continue;
      const c = make('falls', r, layer), copy = new Image(); copy.src = img.currentSrc || img.src; copy.alt = ''; c.append(copy);
      await copy.decode().catch(() => {}); c.classList.add('go'); c.addEventListener('animationend', () => c.remove()); // the real one lies there
    }
    if ($('.falls', layer)) await wait(330); if (!layer.isConnected) return;
    light?.(all ? 1.6 : 1);
    rects.forEach((r, i) => { const s = make('foil', r, layer); s.style.setProperty('--late', `${i * 110}ms`); });
  }
  layer.classList.add('say'); await wait(all ? 3600 : 2300); layer.classList.add('gone'); await wait(450); layer.remove();
}
// Nothing stays over a page that's turned or closed.
export const hush = () => $('.cheer', document.body)?.remove();
