// The window with someone's own cards, to choose the ones for the display case. Loaded when it's opened.
import { $, $$, calm, count, esc, picture } from './app/base.js';
import { fewCards } from './app/data.js';
import { have } from './pages.js';
import { MOST, sift } from './caselink.js';
import { spoken } from './casestage.js';

const SHOWN = 60;
// cards(): the ones in the case. change(cards): they're these now. leave(): someone wants to close it.
export function picker({ cards, change, leave }) {
  const box = document.createElement('dialog'); box.id = 'pick'; box.setAttribute('aria-labelledby', 'pick-name');
  box.innerHTML = '<header><button type="button" class="x" aria-label="Close"></button><h2 id="pick-name">Choose cards</h2><b class="n" role="status"></b><input type="search" aria-label="Search your cards" placeholder="Search your cards" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></header><p class="note" role="status"></p><div class="all" role="group" aria-label="Your cards"></div><i class="more" aria-hidden="true"></i>';
  document.body.append(box); const all = $('.all', box), note = $('.note', box), field = $('input', box); let mine = [], list = [], shown = 0;
  const say = (text, loud) => { note.textContent = text; note.classList.toggle('loud', !!loud); if (loud && !calm.matches) note.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 260 }); };
  const tile = c => `<button type="button" data-id="${esc(c.id)}" aria-label="${esc([spoken(c), c.no, c.variant].filter(Boolean).join(', '))}">${c.img ? `<img crossorigin="anonymous" loading="lazy" src="${esc(c.img.split('#')[0])}"${c.img.includes('#') ? ` data-v="${esc(c.img)}"` : ''} alt="" draggable="false">` : `<span><b>${esc(c.name)}</b>${esc(c.set)}</span>`}<i aria-hidden="true"></i></button>`;
  function mark() { const now = cards(), at = new Map(now.map((c, i) => [c.id, i + 1])); for (const b of $$('[data-id]', all)) { const n = at.get(b.dataset.id); b.setAttribute('aria-pressed', String(!!n)); b.lastElementChild.textContent = n ?? ''; } $('.n', box).textContent = `${now.length} of ${MOST}`; }
  function more() { const next = list.slice(shown, shown + SHOWN); if (!next.length) return; shown += next.length; all.insertAdjacentHTML('beforeend', next.map(tile).join('')); for (const i of $$('img[data-v]', all)) { const src = i.dataset.v; delete i.dataset.v; picture(src).then(p => { if (p && i.isConnected) i.src = p.src; }); } mark(); }
  function draw() { const text = field.value.trim(); list = sift(mine, text); shown = 0; all.innerHTML = ''; more(); say(list.length ? text ? `${count(list.length)} ${list.length === 1 ? 'card fits' : 'cards fit'}` : '' : mine.length ? `None of your cards fit “${text}”.` : 'You haven’t marked any cards as yours yet.'); box.scrollTop = 0; }
  field.addEventListener('input', draw); $('.x', box).addEventListener('click', leave); box.addEventListener('cancel', e => { e.preventDefault(); leave(); }); box.addEventListener('click', e => { if (e.target === box) { const r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) leave(); } });
  all.addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return; const now = cards(), id = b.dataset.id, i = now.findIndex(c => c.id === id);
    if (i >= 0) { change(now.filter(c => c.id !== id)); say(''); } else if (now.length >= MOST) { say('The case is full. Tap one with a number to take it out.', true); return; } else { change([...now, mine.find(c => c.id === id)], now.length); say(''); }
    mark();
  });
  new IntersectionObserver(l => { if (l.at(-1).isIntersecting && box.open) more(); }, { root: box, rootMargin: '600px' }).observe($('.more', box));
  return {
    async open() {
      if (box.open) return; field.value = ''; all.innerHTML = ''; say('Loading your cards…'); mark(); box.showModal(); if (matchMedia('(pointer:fine)').matches) field.focus({ preventScroll: true }); else $('.x', box).focus({ preventScroll: true });
      if (!calm.matches) box.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' });
      try { mine = (await fewCards(have.list())).sort((x, y) => (y.price ?? 0) - (x.price ?? 0)); } catch (e) { if (box.open) box.close(); throw e; } if (box.open) draw();
    },
    shut() { if (box.open) box.close(); },
  };
}
