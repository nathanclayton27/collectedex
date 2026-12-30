// One Pokémon by everyone who drew it (by.html, artists/pikachu and so on). Names, years and links are in the page (build/by.js); this fetches the pictures, walks along the wall, and shows who's behind a picture.
import { $, $$, calm, count, esc } from './app/base.js';
import { put, sharpen, watch } from './crop.js';
import { byKeys, upClose } from './one.js';

const hall = $('#hall'), pics = $$('.pic'), of = hall.dataset.of, side = matchMedia('(min-width:700px) and (min-height:614px)'), some = (n, one) => `${count(n)} ${n === 1 ? one : one + 's'}`;
for (const a of pics) { const [src, ...at] = (a.dataset.p ?? '').split(','); a.src = src; a.at = at.map(Number); if (a.dataset.c) { a.style.setProperty('--a', '#' + a.dataset.c.slice(0, 3)); a.style.setProperty('--b', '#' + a.dataset.c.slice(3)); } }
watch(pics, (a, on) => { if (on && a.src) put($('i', a), a); }, l => { const now = new Set(l); for (const a of pics) $('i', a).seen = now.has(a); sharpen(l.map(a => $('i', a))); }, () => side.matches ? hall : null, side);

// ── along the wall ── The wheel goes sideways where the wall does. Where one stood is kept with the entry in the history, since the browser only does that for the page itself.
const arrows = [-1, 1].map(d => { const b = document.createElement('button'); b.type = 'button'; b.className = `on-to${d < 0 ? ' left' : ''}`; b.setAttribute('aria-label', d < 0 ? 'Back along the wall' : 'On along the wall'); b.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'; b.addEventListener('click', () => hall.scrollBy({ left: d * hall.clientWidth * .8, behavior: calm.matches ? 'instant' : 'smooth' })); document.body.append(b); return b; });
const ends = () => { arrows[0].classList.toggle('off', hall.scrollLeft < 8); arrows[1].classList.toggle('off', hall.scrollLeft > hall.scrollWidth - hall.clientWidth - 8); }; let t; const stood = () => { clearTimeout(t); if (Math.round(hall.scrollLeft) !== (history.state?.x ?? 0)) history.replaceState({ ...history.state, here: 1, x: Math.round(hall.scrollLeft) }, ''); }; hall.addEventListener('scroll', () => { ends(); clearTimeout(t); t = setTimeout(stood, 200); }, { passive: true }); addEventListener('pagehide', stood); new ResizeObserver(ends).observe(hall);
hall.addEventListener('wheel', e => { if (!side.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const x = hall.scrollLeft; hall.scrollLeft += e.deltaY * (e.deltaMode ? 40 : 1); if (hall.scrollLeft !== x) e.preventDefault(); }, { passive: false });

// The browser leaves a picture that's half in the window where it is when Tab gets to it.
hall.addEventListener('focusin', e => { const a = e.target.closest('.pic'); if (!a || !side.matches || !a.matches(':focus-visible')) return; const r = a.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }); });

// ── who's behind it ──
const by = id => { const a = id ? document.getElementById(id) : null; return a?.matches('.pic') ? a : null; }, one = upClose({ find: by, home: by, mark: (id, on, first) => { const a = by(id); a.classList.toggle('on', on); if (!on) return; if (first) a.scrollIntoView({ block: 'start', inline: 'center', behavior: 'instant' });
    // The panel on the other half of the window than the picture.
    const r = a.getBoundingClientRect(), right = side.matches && r.left + r.width / 2 < innerWidth / 2; $('#who').style.cssText = right ? 'left:auto;right:var(--side)' : ''; },
  fill: a => { const d = a.dataset, [card, set, no] = d.t.split('|'); return { src: a.src, tones: d.c, html: `${a.src ? '<i class="card"></i>' : ''}<div><h2 id="who-name">${esc($('b', a).textContent)}</h2><p><b>${count(+d.n)} ${esc(of)} ${d.n === '1' ? 'card' : 'cards'}</b>${some(+d.all, 'card')} in all, ${d.s}</p><p>${esc(card)}<br>${esc(set)}${no ? ` ${esc(no)}` : ''}, ${$('small', a).textContent}</p><a class="go" href="${esc(a.getAttribute('href'))}">Open the binder</a></div>` }; } });
hall.addEventListener('click', e => { const a = e.target.closest('.pic'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); one.open(a.id, byKeys(e)); });
if (history.state?.x) hall.scrollLeft = history.state.x; ends(); one.read(!history.state?.here); window.fits = true;
