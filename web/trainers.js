// Trainer cards (trainers.html): everyone and everything with a Trainer binder, as strips from a photo booth on strings. The names, numbers and links are in the page already (build/strips.js); this fetches the photos and takes a strip down when it's pressed.
// The address says where one is: trainers#items is another kind, trainers#cynthia her strip, marked. A strip that's taken down has the same address and an entry of its own in the history ({ strip: 1 }), so Back hangs it up again.
import { $, $$, calm, esc, play } from './app/base.js';
import { enlarge, isCoarse, put, sharpen, watch } from './crop.js';

const booth = $('#booth'), rooms = [...booth.children].filter(e => e.matches('section')), sets = JSON.parse($('#sets').textContent || '[]'), OUT = 'cubic-bezier(.16,.9,.24,1)';
const photos = a => (a.dataset.p ?? '').split(' ').filter(Boolean).map(x => { const [src, l, t, w, s] = x.split(','); return { src, at: [+l, +t, +w], set: sets[s] }; });

// ── the kinds ──
const open = () => rooms.find(r => !r.hidden) ?? rooms[0], near = 'onbeforematch' in document.body ? 'until-found' : ''; // until-found: the browser's own "find in page" gets there too
function show(room) {
  for (const r of rooms) if (r === room) r.removeAttribute('hidden'); else r.setAttribute('hidden', near);
  for (const b of $$('.tabs button')) b.setAttribute('aria-pressed', b.dataset.kind === room.id); $('#many').innerHTML = $('h2', room).textContent.replace(/ .*/, '<span>$&</span>');
}
$('.tabs').addEventListener('click', e => { const b = e.target.closest('button'), room = b && document.getElementById(b.dataset.kind); if (!room || room === open()) return; show(room); mark(null); history.replaceState({ ...history.state, strip: undefined }, '', `#${room.id}`); scrollTo({ top: 0, behavior: 'instant' }); });
booth.addEventListener('beforematch', e => { const r = e.target.closest('section'); if (r) show(r); });

// ── the photos ──
watch($$('.strip', booth), (li, on) => { li.classList.toggle('near', on); if (on && !li.done) { li.done = true; const a = $('a', li), boxes = $$('i', a); photos(a).forEach((p, i) => put(boxes[i], p)); } }, l => { const all = l.flatMap(li => $$('i', li)); for (const i of all) i.seen = true; for (const li of $$('.strip', open())) if (!li.seen) for (const i of $$('i', li)) i.seen = false; if (!box.open) sharpen(all); });

// ── the one in the address ──
const mark = li => { for (const e of $$('.strip.here', booth)) if (e !== li) e.classList.remove('here'); li?.classList.add('here'); };

// ── one taken down ──
const box = Object.assign(document.createElement('dialog'), { id: 'taken', className: 'over' }); box.setAttribute('aria-labelledby', 'taken-name'); document.body.append(box); let last = null, going = null, leaving = false;
function take(li, quiet) {
  if (box.open) return; last = li; leaving = false; const a = $('a', li), l = photos(a), name = esc($('b', a).textContent), cards = esc($('small', a).textContent);
  if (!quiet) { history.replaceState({ ...history.state, here: 1 }, ''); history.pushState({ here: 1, strip: 1 }, '', `#${li.id}`); }
  box.innerHTML = `<div class="room"><div class="two"><div class="paper of${l.length}">${l.map(p => `<i class="part"><small>${esc(p.set).replace(/^(.*, )(?=\d{4}$)/, '<span>$1</span>')}</small></i>`).join('')}<b>${name}</b><small>${cards}</small></div><div class="told"><h2 id="taken-name">${name}</h2><p><b>${cards}</b>${esc(a.dataset.y)}</p><a class="go" href="${esc(a.getAttribute('href'))}">Open the binder</a></div></div></div><button type="button" class="x" aria-label="Close"></button>`;
  $$('.paper>i', box).forEach((i, k) => { const was = $('img.in', $$('i', a)[k]); if (was) { const c = was.cloneNode(); c.className = 'in now'; i.put = l[k]; i.append(c); } else put(i, l[k]); });
  box.showModal(); $('.go', box).focus({ preventScroll: true }); li.classList.add('gone');
  // Large and sharp where it's shown large. The small one stays under it until then.
  for (const i of $$('.paper>i', box)) if (isCoarse(i)) enlarge(i);
  if (calm.matches) return; play($('.paper', box), flight(li), { duration: 480, fill: 'none', easing: OUT }); play($('.told', box), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 0, transform: 'translateY(16px)', offset: .25 }, { opacity: 1, transform: 'none' }], { duration: 480, fill: 'none', easing: OUT });
}
// From where it hangs to where it's held.
function flight(li) { const a = $('a', li).getBoundingClientRect(), p = $('.paper', box).getBoundingClientRect(); return [{ transformOrigin: '0 0', transform: `translate(${a.left - p.left}px,${a.top - p.top}px) scale(${a.width / p.width}) rotate(${getComputedStyle(li).getPropertyValue('--r')})` }, { transformOrigin: '0 0', transform: 'none' }]; }
function hang() {
  if (!box.open || going) return; const li = last, done = () => { going = null; li.classList.remove('gone'); box.close(); li.querySelector('a').focus({ preventScroll: true }); }; const r = $('a', li).getBoundingClientRect();
  if (calm.matches || r.bottom < 0 || r.top > innerHeight) return done(); play($('.told', box), [{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); play(box, [{ backgroundColor: '#150a0ce6' }, { backgroundColor: '#150a0c00' }], { duration: 240, fill: 'none' }); going = play($('.paper', box), flight(li).reverse(), { duration: 260, easing: 'cubic-bezier(.4,0,.3,1)' }); going.onfinish = done; going.oncancel = done;
}
// Closed by hand: its entry in the history goes with it.
const off = () => { if (history.state?.strip && !leaving) { leaving = true; history.back(); } else hang(); };
box.addEventListener('click', e => { if (e.target.closest('.x') || !e.target.closest('.paper,.told')) off(); }); box.addEventListener('cancel', e => { e.preventDefault(); off(); }); // A second Escape closes it whatever we say, and stops the browser on its way back: then once more.
box.addEventListener('close', () => { last?.classList.remove('gone'); setTimeout(() => { if (!box.open && history.state?.strip) history.back(); }, 150); });
booth.addEventListener('click', e => { const a = e.target.closest('.strip>a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); take(a.parentNode); });

// ── what the address says ── first: the page has just opened. An unknown name leaves the page as it is.
function read(first) {
  let e = null; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {} const li = e?.closest('.strip'), room = e?.closest('#booth>section');
  if (room) show(room); else if (first) show(open()); if (box.open && (!history.state?.strip || last !== li)) hang();
  if (li && history.state?.strip) take(li, true); else if (li) { mark(li); if (first !== 'back') li.scrollIntoView({ behavior: 'instant' }); }
}
// An entry without a state is a new address, typed or followed: that's for hashchange.
addEventListener('popstate', () => { if (!location.hash.slice(1) || history.state) read('back'); }); addEventListener('hashchange', () => { if (!history.state) read(); });
read(!performance.getEntriesByType('navigation')[0]?.type?.match(/reload|back/) || 'back'); window.fits = true;
