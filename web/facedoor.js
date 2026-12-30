// The way to a face on Profile: for the Pokémon in it that someone has the most cards of, from five on. It shows their own cards one after the other, small, with the eyes in the same place, and leads to the film of just those.
import { address, large, marked } from './pictures.js';
import { $, $$, calm, esc, rest } from './app/base.js';
import { getJson } from './pages.js';
import { HIGH, pinned } from './faceplan.js';

export const FEW = 5; let was = '', clock = 0;
// rows: data/face.json, [slug, name, first year, products as steps in base 36 (share.js)]. → the best one: { slug, name, n }
export function bestOf(rows, ids) {
  const own = new Set(ids.map(id => parseInt(id))); let best = null;
  for (const [slug, name, , steps] of rows) { let at = 0, n = 0; for (const s of steps.split(' ')) if (own.has(at += parseInt(s, 36))) n++; if (n >= FEW && n > (best?.n ?? 0)) best = { slug, name, n }; }
  return best;
}
export async function door(els, ids) {
  const key = ids.join(); if (key === was) return; was = key; const b = ids.length < FEW ? null : bestOf(await getJson('data/face.json'), ids), f = b && await getJson(`data/face/${b.slug}.json`); if (key !== was) return; clearInterval(clock);
  document.getElementById('bento').classList.toggle('faced', !!b); if (!b) { for (const el of els) el.hidden = true; return; }
  const own = new Set(ids.map(id => parseInt(id))), mine = f.cards.filter(c => [parseInt(c.id), ...(c.also ?? [])].some(p => own.has(p))), some = mine.length > 8 ? Array.from({ length: 8 }, (_, i) => mine[Math.round(i * (mine.length - 1) / 7)]) : mine;
  for (const el of els) {
    const view = $('.f-own', el); el.href = `face/${b.slug}#mine`; $('b', el).textContent = `${b.name}${/s$/i.test(b.name) ? '’' : '’s'} face`; el.style.setProperty('--all', $('b', el).textContent.length); el.style.setProperty('--long', Math.max(...$('b', el).textContent.split(' ').map(x => x.length))); const small = $('small', el); if (small) small.textContent = `On ${mine.length} of your cards`;
    const picture = el.matches('.door') ? large : address, face = c => { const p = pinned(c.e, 0, 0, 36), n = x => x.toFixed(2); return `<img crossorigin="anonymous" loading="lazy" decoding="async" src="${esc(marked(picture(c.img), c.st).split('#')[0])}" alt="" style="width:${n(p.w)}cqmin;left:calc(50% + ${n(p.x)}cqmin);top:calc(45% + ${n(p.y)}cqmin);rotate:${n(p.turn)}rad">`; }; view.innerHTML = some.map(face).join(''); $('img', view).classList.add('on'); const row = $('.f-row', el); if (row) row.innerHTML = some.map(c => `<span class="f-own">${face(c).replace('<img', '<img class="on"')}</span>`).join(''); el.hidden = false;
  }
  let i = 0; if (!calm.matches) clock = setInterval(() => { if (rest.on || document.hidden) return; i = (i + 1) % some.length; for (const el of els) { const l = $$('img', $('.f-own', el)); if (!l[i]?.complete || !l[i].naturalWidth) continue; for (const [j, x] of l.entries()) x.classList.toggle('on', j <= i); } }, 1100);
}
