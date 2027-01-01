// A checklist to print (sheet.html): the sheet itself is in the page already (build/checklists.js). Here are the button that prints it and the one that ticks the cards someone has.
// Those come from this browser's own list and are only drawn: nothing about them is sent anywhere, and the page's own files know nothing of them.
import { printable } from './inside.js';
import { have } from './pages.js';

const $ = q => document.querySelector(q), mine = $('.mine'), boxes = [...document.querySelectorAll('.sheet [data-i]')], calm = matchMedia('(prefers-reduced-motion:reduce)');
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14q4 2.400 5.500 7.500Q13 9 22 3"/></svg>';
let on = location.hash === '#mine'; const got = () => { have.list(); return boxes.filter(b => have.has({ id: b.dataset.i, pid: parseInt(b.dataset.i) })); };
function draw(fresh) {
  const l = got(), all = new Set(l); mine.hidden = !l.length; if (!l.length) on = false; mine.setAttribute('aria-pressed', on); mine.textContent = `Tick my ${l.length === 1 ? 'card' : `${l.length.toLocaleString('en-US')} cards`}`;
  let i = 0; for (const b of boxes) { const t = on && all.has(b); if (t === !!b.firstChild) continue; b.innerHTML = t ? TICK : ''; b.classList.toggle('drawn', t && fresh && !calm.matches); if (t) b.style.setProperty('--i', i++); }
}
mine.addEventListener('click', () => { on = !on; draw(true); });
$('.print').addEventListener('click', async () => { if (await printable(() => print())) print(); });
have.watch(() => draw()); draw();
