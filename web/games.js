// The list of the games: which of today's are done, and a moving picture for each (games/doors.js, once its card is in the window).
import { lazy } from './get.js';
import { SESSION, store } from './pages.js';
import { KEY, read, today } from './games/record.js';
const links = [...document.querySelectorAll('#games a')], TICK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function draw() { const all = read(store.get(KEY)), now = today(); for (const a of links) { const g = all[a.dataset.game], done = now in (g?.r ?? {}), open = !done && now in (g?.k ?? {}), i = a.querySelector('.done'); i.hidden = !done && !open; i.classList.toggle('open', open); i.innerHTML = done ? `${TICK}Done Today` : open ? 'Go On' : ''; } }
draw(); addEventListener('pageshow', draw); addEventListener('storage', e => { if (e.key === KEY) draw(); }); document.addEventListener('visibilitychange', draw);
const cloud = JSON.parse(document.querySelector('#cloud')?.textContent || 'null'); if (cloud && store.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: draw })).catch(console.warn); // what was played on another device
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
const eye = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { eye.unobserve(e.target); lazy(() => import('./games/doors.js')).then(m => m.door(e.target)).catch(console.warn); } }, { rootMargin: '200px' }); for (const a of links) eye.observe(a);
