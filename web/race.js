// The most cards (most-cards.html): the race. The list with everyone is in the page (build/race.js); this runs the bars from year to year, and they change places on the way. most-cards#pikachu leads to its place in the list.
import { $, $$, calm, count, esc } from './app/base.js';
import { put } from './crop.js';

const COLOR = { fire: '#ff8a4c', water: '#5cb8ff', grass: '#6fd07a', lightning: '#ffd63d', psychic: '#c58bff', fighting: '#e39a66', darkness: '#97a3c9', metal: '#aebccb', fairy: '#ff9fd0', dragon: '#d9b13b', colorless: '#d8d3c8' }, clamp = (v, a = 0, z = 1) => Math.max(a, Math.min(z, v));
const field = $('#field'), range = $('.years input'), go = $('.years .go'), year = $('.year', field), lead = $('#lead'), FIRST = 1999, LAST = +$('#race').dataset.last, LONG = LAST - FIRST, answer = lead.innerHTML;
const run = JSON.parse($('#run').textContent || '[]').map(([name, slug, type, y, src, at], i) => {
  const el = document.createElement('a'); el.className = 'run'; el.href = `pokemon/${slug}`; el.draggable = false; el.style.setProperty('--c', COLOR[type] ?? '#ccc'); el.innerHTML = `<i class="bar"></i><i class="face"></i><b>${esc(name)}</b><span></span>`; field.append(el); const [bar, face, word, num] = el.children; return { name, y, i, src, crop: at, el, bar, face, word, num, at: 99 };
});
let t = history.state?.t ?? (calm.matches || location.hash ? LAST : FIRST), playing = false, hold = 0, W = 0, H = 0, ROWS = 12, asked = 0, last = 0, was = '', idle = 0;
const at = (r, t) => { const x = clamp(t - FIRST, 0, LONG), a = Math.floor(x), b = Math.min(LONG, a + 1); return r.y[a] + (r.y[b] - r.y[a]) * (x - a); };
function size() { W = field.clientWidth; H = field.clientHeight; ROWS = clamp(Math.floor(H / 34), 5, 12); const h = Math.min(56, H / ROWS - 6), room = W - h - 74; for (const r of run) { r.el.style.height = `${h}px`; r.bar.style.width = `${room}px`; r.wide = r.word.offsetWidth; } wake(); }
// One picture: everyone moves toward the place their number gives them.
function draw(dt) {
  const v = run.map(r => ({ r, n: at(r, t) })).sort((a, b) => b.n - a.n || a.r.i - b.r.i), row = H / ROWS, h = Math.min(56, row - 6), most = Math.max(4, v[0]?.n ?? 4), room = W - h - 74; let moving = false; if (!v.length || room < 40) return false;
  v.forEach(({ r, n }, i) => {
    const to = Math.min(i, ROWS + .4), before = r.at; r.at = dt && r.at < 90 ? r.at + (to - r.at) * (1 - Math.exp(-dt * 9)) : to; if (Math.abs(to - r.at) < .004) r.at = to; if (r.at !== before) moving = true; const hide = r.at > ROWS - .3; r.el.style.visibility = hide ? 'hidden' : ''; if (hide) return; if (r.src && !r.face.put) put(r.face, { src: r.src, at: r.crop });
    const w = Math.max(6, n / most * room), inside = w > r.wide + 30; r.el.style.transform = `translateY(${r.at * row}px)`; r.el.style.opacity = clamp((ROWS - .3 - r.at) * 2.5); r.bar.style.transform = `scaleX(${w / room})`; r.face.style.transform = `translateX(${w}px)`; r.num.style.transform = `translateX(${w + h + 10}px)`; r.num.textContent = count(Math.round(n)); r.word.style.transform = `translateX(${inside ? 14 : w + h + 56}px)`; r.word.classList.toggle('out', !inside);
  });
  const key = Math.min(LAST, Math.ceil(t - .02)), top = t >= LAST ? answer : `<b class="foil">${esc(v[0].r.name)}</b> leads with ${count(Math.round(v[0].n))} cards`; if (was !== top) lead.innerHTML = was = top; if (year.textContent !== String(key)) { year.textContent = key; range.setAttribute('aria-valuetext', key); } range.style.setProperty('--at', `${(t - FIRST) / LONG * 100}%`); return moving;
}
function step(now) {
  asked = 0; const dt = clamp((now - last) / 1000, 0, .05); last = now; if (playing) { if (hold > 0) hold -= dt; else t = Math.min(LAST, t + dt * 2.1); range.value = t; if (t >= LAST) sign(false); } idle = draw(dt) || playing ? 0 : idle + 1; if (idle < 3) wake();
}
function wake() { idle = 0; if (!asked) { asked = requestAnimationFrame(step); } }
function sign(on) { playing = on; go.textContent = on ? 'Stop' : 'Run'; if (!on) keep(); }
// The year stays with the entry in the history, for Back and for a reload. Firefox doesn't take it while the page is going, so it's written down when the race stops, too.
let kept = 0; const keep = () => { clearTimeout(kept); kept = setTimeout(() => { if (history.state?.t !== t) history.replaceState({ ...history.state, t }, ''); }, 250); };
function begin() { if (t >= LAST) { t = FIRST; if (calm.matches) t = LAST; } hold = .5; sign(t < LAST); wake(); }
go.addEventListener('click', () => { if (playing) sign(false); else begin(); });
range.addEventListener('input', () => { sign(false); t = +range.value; wake(); });
// With the arrow keys it's whole years.
range.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key]; if (!d) return; e.preventDefault(); sign(false); t = clamp(d > 0 ? Math.floor(t + .001) + d : Math.ceil(t - .001) + d, FIRST, LAST); range.value = t; wake(); keep(); });
// Tab only gets to those one can see.
field.addEventListener('focusin', () => sign(false));
new ResizeObserver(size).observe(field); document.fonts?.load('680 20px Anybody').then(size); range.value = t;
addEventListener('pagehide', () => history.replaceState({ ...history.state, t }, ''));

// ── the list ── most-cards#pikachu: its place, marked
const parts = $$('.jump a').map(a => [a, $(a.hash)]); $('.jump').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); if (a.hash === '#all') sign(false); $(a.hash).scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' }); });
const where = () => { const on = parts[1][1].getBoundingClientRect().top < innerHeight * .5 ? 1 : 0; parts.forEach(([a], i) => { a.classList.toggle('on', i === on); if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }; let soon = 0; addEventListener('scroll', () => { soon ||= requestAnimationFrame(() => { soon = 0; where(); }); }, { passive: true }); where();
function read(first) { let e = null; try { e = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {} for (const l of $$('#all .here')) l.classList.remove('here'); if (!e?.matches('#all li')) return; e.classList.add('here'); if (first) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }
addEventListener('hashchange', () => read(true)); read(!history.state?.t);
if (!calm.matches && !location.hash && history.state?.t == null) begin(); else { size(); draw(0); keep(); } window.fits = true;
