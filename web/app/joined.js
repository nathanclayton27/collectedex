// The whole picture: cards with connecting art fly in, lie down next to each other, and their frames fade away until only the picture is left.
// Where the picture goes across the whole card (LEGEND, V-UNION, the Arceus rings) there's no frame to take away: the cards lie as measured. The switch is only there where the picture is a part of the card: on full-art cards it would only take the border away.
import { getJson } from '../pages.js';
import { $, $$, calm, dlg, esc, picture, S } from './base.js';
import { address, large } from '../pictures.js';

let groups, open = null;
const load = () => groups ??= getJson('data/joined.json').catch(e => { groups = null; throw e; });
export const joinedOpen = () => !!open;
export const joinedButton = c => c.join === undefined ? '' : `<button class="whole" data-joined="${c.join}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3.500 5h7v3.200a1.800 1.800 0 1 1 0 3.600V19h-7zM13.500 5h7v14h-7v-7.200M13.500 8.200V5"/></svg>See the whole picture</button>`;

const RATIO = 88 / 63;
// Where a card is, in card widths: whole and in its row, upright or on its head, or only its part of the picture.
function whole(g, p) { return { W: g.cols, H: g.rows * RATIO, x: p.x + .5, y: (p.y + .5) * RATIO, w: 1, h: RATIO, turn: Math.abs((p.now.turn % 360 + 360) % 360 - 180) < 45 ? 180 : 0, crop: [0, 0, 1, 1] }; }
function part(g, p) { const [l, t, r, b] = p.now.crop, [x, y, w, turn] = p.now.at; return { W: g.art[0], H: g.art[1], x, y, w, h: w * (b - t) * RATIO / (r - l), turn, crop: p.now.crop }; }

const covers = (g, much) => g.places.every(p => { const [l, t, r, b] = p.now.crop; return (r - l) * (b - t) > much; });

function place(el, at, U, ox, oy, over) {
  const [l, t, r, b] = at.crop, w = at.w * U, h = at.h * U, img = $('img', el), W = w / (r - l), H = h / (b - t);
  el.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(ox + at.x * U - w / 2).toFixed(1)}px,${(oy + at.y * U - h / 2).toFixed(1)}px) rotate(${at.turn}deg) scale(${(1 + over / Math.min(w, h)).toFixed(5)})`;
  img.style.cssText = `width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;transform:translate(${(-l * W).toFixed(1)}px,${(-t * H).toFixed(1)}px)`;
}
function arrange() {
  if (!open) return; const { g, box, one } = open, frames = open.frames && !one, view = $('.canvas', box), how = frames ? whole : part, { W, H } = how(g, g.places[0]), w = view.clientWidth, h = view.clientHeight, gap = frames ? .035 : 0;
  const U = Math.min(w / (W + gap * (g.cols - 1)), h / (H + gap * (g.rows - 1)), 520), ox = (w - W * U) / 2, oy = (h - H * U) / 2;
  $$('.piece', box).forEach((el, i) => { const p = g.places[i], at = how(g, p); if (frames) { at.x += (p.x - (g.cols - 1) / 2) * gap; at.y += (p.y - (g.rows - 1) / 2) * gap; } place(el, at, U, ox, oy, frames || one ? 0 : 1); });
  box.classList.toggle('bare', !frames && !one); $$('[data-frames]', box).forEach(b => b.setAttribute('aria-pressed', (b.dataset.frames === '1') === frames));
}
const nap = ms => new Promise(r => setTimeout(r, ms));

export async function openJoined(c, button, opened) {
  if (open) return; button?.classList.add('waiting');
  let g; try { g = (await load())[c.join]; } catch { button?.classList.remove('waiting'); return; }
  if (!g || !dlg.open) return;
  // Each place shows the opened card, else its neighbor from the same set, else the first one.
  for (const p of g.places) p.now = p.all.find(x => String(x.pid) === c.pid) ?? p.all.find(x => x.set === c.set) ?? p.all[0];
  const src = await Promise.all(g.places.map(async p => (await picture(large(p.now.img)))?.src ?? address(p.now.img)));
  button?.classList.remove('waiting'); if (!dlg.open || open || S.card !== c.id) return; // another card is open by now
  const one = covers(g, .97), box = document.createElement('div'); box.className = 'joined'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', g.name);
  box.innerHTML = `<div class="canvas">${g.places.map((p, i) => `<div class="piece"><img crossorigin="anonymous" src="${esc(src[i])}" alt="${esc(`${p.now.name}, ${p.now.set}`)}"></div>`).join('')}</div>
    <div class="under-art"><h2>${esc(g.name)}</h2>${covers(g, .6) ? '' : '<div class="views" role="group" aria-label="How to show it"><button data-frames="0">Picture</button><button data-frames="1">Cards</button></div>'}
    <p>${g.places.map(p => p.now.in ? `<button data-open="set=${esc(p.now.in)}" data-in="${esc(p.now.in)}" data-no="${esc(p.now.no)}">${esc(p.now.name)} <span>${esc([p.now.set, p.now.no].filter(Boolean).join(' '))}</span></button>` : `<span>${esc(p.now.name)}, ${esc(p.now.set)}</span>`).join('')}</p></div>
    <button class="close shut" aria-label="Back to the card" data-unjoin><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`;
  open = { g, box, one, frames: true, back: button }; opened?.(); dlg.append(box); dlg.classList.add('with-joined'); dlg.scrollTop = 0;
  const pieces = $$('.piece', box); pieces.forEach(p => p.classList.add('still')); arrange();
  $('.shut', box).focus({ preventScroll: true });
  if (calm.matches) { open.frames = false; arrange(); return; }
  // From the edges of the screen to their places, one after the other, then the frames go.
  const mid = (g.cols - 1) / 2, row = (g.rows - 1) / 2;
  await Promise.all(pieces.map((el, i) => { const p = g.places[i], a = Math.atan2(p.y - row || .2, p.x - mid || (i % 2 ? .4 : -.4)), to = el.style.transform; return el.animate([{ transform: `translate(${Math.cos(a) * 60}vw,${Math.sin(a) * 60}vh) ${to} rotate(${(i % 2 ? 1 : -1) * 24}deg) scale(.7)`, opacity: 0 }, { transform: to, opacity: 1 }], { duration: 760, delay: i * 55, easing: 'cubic-bezier(.16,.9,.25,1)', fill: 'backwards' }).finished.catch(() => {}); }));
  if (!open || open.box !== box) return;
  await nap(260); if (!open || open.box !== box) return;
  pieces.forEach(p => p.classList.remove('still')); open.frames = false; arrange(); box.classList.add('lit-up');
}
export function closeJoined() {
  if (!open) return; const { box, back } = open; open = null; dlg.classList.remove('with-joined');
  if (calm.matches) box.remove(); else box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.finally(() => box.remove());
  back?.focus({ preventScroll: true });
}
export function showFrames(on) { if (!open) return; $$('.piece', open.box).forEach(p => p.classList.remove('still')); open.frames = on; arrange(); }
addEventListener('resize', arrange);
