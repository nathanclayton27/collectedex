// Crossroads and Goes together on a page of their own: for a link somebody sent, and after a reload. Over an opened card the app shows the very same thing (crossover.js).
import { startHere } from './crossover.js';
import { lost } from './pages.js';

globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {} // the scripts fit together (build/again.js)
startHere(document.body.dataset.what).catch(e => { console.error(e); const p = document.querySelector('#wait'); p.textContent = lost('The cards didn’t load. Please reload the page.'); p.hidden = false; });
