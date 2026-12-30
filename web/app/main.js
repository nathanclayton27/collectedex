// Starts the app: loads the index, then shows what the address asks for.
import { lazy } from '../get.js';
import { lost, SESSION, store as raw } from '../pages.js';
import { $, app, limit, S, store } from './base.js';
import { loadIndex, loadPins } from './data.js';
import { fromAddress, fromAccount, getReady, openBinder, toCards, useLook } from './engine.js';
import { look } from './look.js';

useLook(look);
// The style files are in the middle of the page (index.html). Browsers let scripts wait for them; this makes sure.
const dressed = () => Promise.all([...document.querySelectorAll('link[rel=stylesheet]')].filter(l => !l.sheet && matchMedia(l.media || 'all').matches).map(l => new Promise(r => { l.onload = l.onerror = r; })));
async function start() {
  try { await loadIndex(); await Promise.race([dressed(), limit(6000)]); } catch (e) {
    console.error(e); $('#load')?.remove(); app.innerHTML = `<p class="failed">${lost('The cards didn’t load. Please reload the page to try again.')}</p>`;
    return;
  }
  // Someone's own binders come first, so the front page waits for them a little.
  const mine = loadPins(), b = await getReady().catch(e => { console.error(e); return false; }); if (!b) await Promise.race([mine, limit(4000)]);
  // It opens complete: the loading screen stays until the first cards have their pictures, but not for long.
  await Promise.race([(async () => look.firstPictures(b))().catch(() => {}), limit(3500)]);
  // The loading screen (index.html) closes to a line of light and opens onto the page.
  await window.curtain?.close();
  try { await fromAddress(); } catch (e) { console.error(e); app.innerHTML = '<p class="failed">Something went wrong. Please reload the page to try again.</p>'; globalThis.loadAgain?.(); } finally { window.curtain?.open(); }
  if (new URLSearchParams(location.search).has('tour')) history.replaceState(history.state, '', location.pathname), lazy(() => import('./tour.js'), true).then(t => t.start(openBinder, toCards)).catch(console.warn); // from the about page
  // Accounts are optional: only when site/cloud.json names a project, and only for someone who has signed in on Profile.
  const cloud = JSON.parse($('#cloud').textContent || 'null');
  if (cloud && raw.get(SESSION)) lazy(() => import('../account.js')).then(m => m.account({ cloud, redraw: fromAccount })).catch(console.warn);
}
// Coming back from Profile with other settings, or from a copy of this page the browser kept.
addEventListener('pageshow', e => { if (e.persisted && (S.prizes !== (store.get('prizes', false) === true) || S.cond !== store.get('cond', 'mp') || S.prints !== (store.get('prints', true) !== false) || !!raw.get(SESSION) !== ('me' in document.documentElement.dataset))) location.reload(); });
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {} // the scripts fit together (index.html)
start();
