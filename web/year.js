// "Your year in cards": a story out of someone's own cards. It plays by itself, screen after screen, and ends in a picture to post (yearpost.js). What it says is worked out in yearplan.js.
// Everything comes from the marks in this browser; nothing is sent anywhere. It lies over Profile at #year, with an entry in the history, so Back closes it. yeardoor.js opens it.
import { getFile, lazy, style } from './get.js';
import { $, $$, calm, clamp, count, esc, limit, ownSwipe, picture } from './app/base.js';
import { byId, fewCards } from './app/data.js';
import { getJson, have, since as sinceOf } from './pages.js';
import { heft } from './late.js';
import { dated, dateOf, dayOf, filled, story, tint } from './yearplan.js';
import { counted, spread } from './yearwhen.js';
import { TALL } from './walldata.js';

const OUT = 'cubic-bezier(.16,.9,.24,1)', BACK = 'cubic-bezier(.2,1.35,.4,1)', MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const play = (el, frames, o) => el.animate(frames, { fill: 'both', easing: OUT, ...o, duration: calm.matches ? 0 : o.duration, delay: calm.matches ? 0 : o.delay ?? 0 }), rest = ms => limit(calm.matches ? 0 : ms), some = (n, one, more = one + 's') => `${count(n)} ${n === 1 ? one : more}`;
const css = () => sheet ??= style(new URL('./year.css', import.meta.url)).catch(e => { sheet = null; throw e; }); let sheet;

// ── the cards ──
async function gather(year) {
  const ids = counted(have.list(), sinceOf(), year), own = sinceOf(), order = new Map(ids.map((id, i) => [id, i])), at = c => order.get(c.id) ?? order.get(c.pid) ?? 0;
  const [cards, { pokemon }] = await Promise.all([fewCards(ids), getJson('data/pokemon.json')]), groups = [...new Set(cards.map(c => c.gid))], facts = new Map(); let next = 0;
  // Who drew them. If those lists are late, the story goes on without that screen.
  await Promise.race([limit(6000), Promise.all(Array.from({ length: 12 }, async () => { while (next < groups.length) { const g = groups[next++]; await getFile(`data/facts/${g}.json`, r => r.json(), 6000).then(f => facts.set(g, f)).catch(() => {}); } }))]);
  const l = cards.map(c => ({ id: c.id, name: c.name, set: c.set, year: c.year, d: c.d, gid: c.gid, sp: c.sp, tags: c.tags, price: c.price, img: c.img, big: c.page, artist: facts.get(c.gid)?.[c.pid]?.artist, since: own[c.id] ?? own[c.pid], at: at(c) }));
  return story({ cards: l, year, names: new Map(pokemon.map(p => [p.id, p.name])), pages: dated(year) ? await pagesFilled(l, year).catch(e => { console.warn(e); return []; }) : [] });
}
// The pages of their sets' binders, as those show them.
async function pagesFilled(cards, year) {
  const n = new Map(), fresh = new Set(), first = Date.UTC(year, 0, 1) / 864e5; for (const c of cards) { n.set(c.gid, (n.get(c.gid) ?? 0) + 1); if (c.since >= first) fresh.add(c.gid); } if (!fresh.size) return [];
  const [{ binderOf, index, load, needIndex }, { layout }] = await Promise.all([lazy(() => import('./app/data.js')), lazy(() => import('./calc.js'))]); await needIndex(); const pages = [], since = {}, own = new Set(cards.map(c => c.id)); for (const c of cards) if (c.since) since[c.id] = c.since;
  const sets = index.sets.filter(s => !s.mixed && s.groups.some(g => fresh.has(g)) && s.groups.reduce((a, g) => a + (n.get(g) ?? 0), 0) > 8); let at = 0;
  await Promise.all(Array.from({ length: 8 }, async () => { while (at < sets.length) { const s = sets[at++], b = binderOf(`set=${s.slug}`); await load(b); layout(b.cards, 3, 3).forEach((l, i) => pages.push({ name: s.name, no: i + 1, cards: l })); } }));
  return filled({ pages, have: id => own.has(id), since, year });
}

// ── pictures ── Every card is an <img> with its address in data-v until it has come; one without a picture shows its name.
const large = c => c.big && heft(c.big) <= 110 && !navigator.connection?.saveData ? c.big : c.img, noPic = c => `<span class="yr-c yr-no" style="--t:${tint(c)[0]}deg ${tint(c)[1]}%"><b>${esc(c.name)}</b><small>${esc(c.set)}</small></span>`;
const card = (c, big, more = '') => c.img ? `<img class="yr-c" alt="" draggable="false" data-v="${esc(big ? large(c) : c.img)}" data-id="${esc(c.id)}"${more}>` : noPic(c);
const hang = i => { const v = i.dataset.v; if (!v) return i.come; i.removeAttribute('data-v'); return i.come = picture(v).then(p => p ?? (v === byId.get(i.dataset.id)?.img ? null : picture(byId.get(i.dataset.id)?.img))).then(p => { if (p) { i.src = p.src; return i.decode?.().catch(() => {}); } const c = byId.get(i.dataset.id); i.outerHTML = c ? noPic(c) : ''; }).catch(() => {}); };
const need = (el, ms = 2500) => Promise.race([limit(ms), Promise.all($$('[data-v]', el).map(hang))]);
const ahead = l => { for (const c of l) if (c?.img) picture(large(c)); };

// The largest that n cards can be in this room, and how many go beside each other.
export function fit(n, W, H, gap, most) { let best = { w: 0, cols: 1 }; for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), w = Math.min(most, (W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows / TALL); if (w > best.w + .01) best = { w, cols }; } return best; }

// ── the screens ── Each: ms (how long it stays; 0: until someone goes on), html, and go(el), which starts what moves. What go gives back stops it.
const words = (s, h = esc(s.h)) => `<div class="yr-say"><h2>${h}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ''}</div>`;
// A grid of cards over the words.
const crowd = (s, list, ms, most) => ({ ms, html: `<div class="yr-many">${list.map(c => card(c, list.length < 13)).join('')}</div>${words(s)}`,
  size(el) { const g = $('.yr-many', el), box = el.getBoundingClientRect(), say = $('.yr-say', el).getBoundingClientRect(), slim = box.width < 700, pad = slim ? 14 : clamp(box.width * .044, 26, 62), top = slim ? 82 : 86, gap = slim ? 5 : 9, beside = say.width < box.width * .6 && (list.length > 40 || box.height < 520), left = beside ? say.right - box.left + 34 : pad, W = box.width - left - pad, H = (beside ? box.height - 40 : say.top - box.top - 22) - top, { w, cols } = fit(list.length, W, H, gap, most(slim)); g.style.cssText = `left:${left}px;top:${top}px;width:${W}px;height:${H}px;gap:${gap}px;grid-template-columns:repeat(${cols},${w}px)`; },
  go(el) { const l = $$('.yr-many>*', el), each = Math.min(55, 1700 / l.length); l.forEach((c, i) => play(c, [{ transform: `translateY(60px) rotate(${i % 2 ? 9 : -9}deg) scale(.7)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 150 + i * each, easing: BACK })); } });

const SCREENS = {
  cover: s => ({ ms: 0, html: `<div class="yr-flood"></div><div class="yr-front"><h2><span class="yr-foil">${s.h}</span>${esc(s.p)}</h2><button type="button" class="yr-white yr-play">Play</button></div>` }),
  stack: s => ({ ms: 6500, html: `<div class="yr-tower"><canvas></canvas></div><div class="yr-one">${card(s.card, true)}<span>One card</span></div>${words(s, `<span class="yr-run">${count(s.n)}</span> cards`)}`,
    // True to scale: a card is 88 mm long and .3 mm thick. Only where the stack would be thinner than a finger is it drawn wider, and then the single card isn't shown.
    size(el) { const box = el.getBoundingClientRect(), say = $('.yr-say', el).getBoundingClientRect(), over = say.width > box.width * .6, foot = over ? box.bottom - say.top + 26 : 0, H = over ? box.height - foot - 92 : box.height * .86, room = over ? box.width - 50 : box.width - (say.right - box.left) - 90, tall = s.n * .0305, k = Math.min(H / tall, (room - 30) / 1.72 / 8.8, H * .62 / 8.8), w = Math.max(k * 8.8, 34), thin = k * 8.8 < 34, t = $('.yr-tower', el), o = $('.yr-one', el), high = Math.min(H, tall * k); el.style.setProperty('--w', `${w}px`); t.style.cssText = `width:${w}px;height:${high}px;bottom:${foot}px`; o.style.cssText = `width:${w / TALL}px;bottom:${foot}px`; o.hidden = thin; const all = thin ? w : w * (1 + 1 / TALL) + 26, x = over ? (box.width - all) / 2 : say.right - box.left + 40 + (room - all) / 2; o.style.left = `${x}px`; t.style.left = `${x + all - w}px`; draw($('canvas', t), s.cards, w, high); s.zoom = thin ? 1 : Math.min(3.4, Math.max(1, 120 / w)); },
    go(el) { const t = $('.yr-tower', el), c = $('canvas', t), o = $('.yr-one', el), far = s.zoom; play(c, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 2600, delay: 250, easing: 'cubic-bezier(.3,0,.1,1)' }); if (far > 1.05) for (const x of [t, o]) play(x, [{ transform: `scale(${far})` }, { transform: `scale(${far})`, offset: .45 }, { transform: 'none' }], { duration: 3600, easing: 'cubic-bezier(.5,0,.2,1)' }); return runs($('.yr-run', el), s.n); } }),
  all: s => crowd(s, s.cards, 6500, slim => slim ? 132 : 190),
  many: s => crowd(s, spread(s.cards, 36), 6500, slim => slim ? 132 : 190),
  fan: s => ({ ms: 6500, html: `<div class="yr-fan" style="--n:${s.cards.length}">${s.cards.map((c, i, l) => { const k = i - (l.length - 1) / 2; return `<i style="--k:${k};z-index:${20 - Math.round(Math.abs(k) * 2)}">${card(c, true)}</i>`; }).join('')}</div>${words(s)}`,
    go(el) { const l = $$('.yr-fan i', el), m = (l.length - 1) / 2; l.forEach((c, i) => play(c, [{ transform: 'translateY(90%) rotate(0)', opacity: 0 }, { transform: getComputedStyle(c).transform, opacity: 1 }], { duration: 780, delay: 120 + Math.abs(i - m) * 80 })); setTimeout(() => { for (const c of l) for (const a of c.getAnimations()) a.cancel(); }, calm.matches ? 0 : 1700); } }),
  years, days,
  ends: s => ({ ms: 6500, html: `<div class="yr-duo">${s.cards.map((c, k) => `<figure>${card(c, true)}<figcaption>${k ? 'The last one' : 'The first one'}<b>${esc(c.name)}</b>${dateOf(c.since)}</figcaption></figure>`).join('')}</div>${words(s)}`, go(el) { $$('.yr-duo figure', el).forEach((c, k) => play(c, [{ transform: `translateX(${k ? 60 : -60}px) rotate(${k ? 8 : -8}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 200 + k * 700, easing: BACK })); } }),
  // Full pages: the last card falls into its pocket.
  pages: s => ({ ms: 7000, html: `<div class="yr-pages">${s.list.map(p => `<figure><div class="yr-pg" role="img" aria-label="${esc(p.cards.map(c => c.name).join(', '))}">${p.cards.map(c => `<i class="${c.id === p.last ? 'yr-hole' : ''}">${card(c)}</i>`).join('')}<s></s></div><figcaption><b>${esc(p.name)}, page ${p.no}</b>${dateOf(p.day)}</figcaption></figure>`).join('')}</div>${words(s)}`,
    go(el) { let on = true; $$('.yr-pages figure', el).forEach(async (f, k) => { const h = $('.yr-hole', f), c = h.firstChild; play(f, [{ transform: 'translateY(50px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: 100 + k * 90 }); await rest(1100 + k * 900); if (!on) return; h.classList.add('in'); play(c, [{ transform: 'translateY(-46px) scale(1.4) rotate(-5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.5,0,.7,1)' }); await rest(420); if (!on) return; $('.yr-pg', f).classList.add('full'); play($('s', f), [{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(230%) skewX(-18deg)' }], { duration: 900 }); }); return () => { on = false; }; } }),
  post,
};
// A stack of cards seen from the side: a line for each, in the color of its kind. Real colors would need all the pictures.
function draw(cv, l, w, h) {
  const px = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.round(w * px), H = cv.height = Math.round(h * px), g = cv.getContext('2d'), rows = Math.max(1, Math.min(l.length, Math.floor(H / 2))); // lines of two pixels at least: where there's no room, several cards share one
  for (let r = 0; r < rows; r++) { const [hu, s, li] = tint(l[Math.floor(r / rows * l.length)]), top = Math.round(H - (r + 1) * H / rows), next = Math.round(H - r * H / rows), off = ((r * 7919) % 13 - 6) / 6 * W * .006, e = g.createLinearGradient(0, 0, W, 0), k = `${hu} ${s}% `; for (const [p, x] of [[0, .55], [.18, 1.12], [.7, 1], [1, .42]]) e.addColorStop(p, `hsl(${k}${Math.min(88, li * x)}%)`); g.fillStyle = e; g.fillRect(W * .02 + off, top, W * .96, next - top - (next - top > 2 ? 1 : 0)); if (next - top <= 2) { g.fillStyle = '#0003'; g.fillRect(0, top, W, 1); } }
}
// A number that runs up to where it stands.
function runs(el, n) { if (calm.matches) return; const t0 = performance.now() + 250; let on = true; el.style.minWidth = `${el.offsetWidth}px`; const f = t => { if (!on) return; const k = clamp((t - t0) / 2400); el.textContent = count(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(f); }; f(t0); return () => { on = false; }; }

// Something one can pull along with a finger, the mouse or the arrow keys. While someone does, the story waits.
function pulled(el, hold, { at, by }) {
  const pull = e => { hold(true); at(e); };
  el.addEventListener('pointerdown', e => { e.stopPropagation(); try { el.setPointerCapture?.(e.pointerId); } catch {} pull(e); }); el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) pull(e); }); el.addEventListener('pointerleave', () => hold(false)); for (const k of ['pointerup', 'pointercancel', 'click']) el.addEventListener(k, e => { e.stopPropagation(); if (e.pointerType !== 'mouse') hold(false); });
  el.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); hold(true); by(k); }); el.addEventListener('blur', () => hold(false));
}
// Which years the cards are from: a bar for each, and one of the cards of the year under the finger.
function years(s) {
  const l = s.list, top = Math.max(...l.map(x => x.n)), step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000].find(k => k * 4 >= top) ?? 20000, max = Math.max(1, Math.ceil(top / step)) * step, full = l.map((x, i) => i).filter(i => l[i].n), said = x => `${some(x.n, 'card')} from ${x.year}`;
  return { ms: 9000, html: `<div class="yr-years"><figure class="yr-of"><div>${l.map(x => x.card ? card(x.card) : '<i></i>').join('')}</div><figcaption></figcaption></figure><div class="yr-plot" tabindex="0" role="slider" aria-label="Cards by the year they came out" aria-valuemin="${l[0].year}" aria-valuemax="${l.at(-1).year}">${Array.from({ length: max / step }, (_, k) => (k + 1) * step).map(v => `<s style="bottom:${v / max * 100}%"><em>${count(v)}</em></s>`).join('')}<div>${l.map(x => `<i><b style="height:${x.n / max * 100}%"${x.n ? '' : ' class="none"'}></b></i>`).join('')}</div><p></p></div></div>${words(s)}`,
    // The largest ones have their number on them, and as many years are written as there's room for.
    size(el) { const p = $('.yr-plot', el), W = $('div', p).clientWidth, one = W / l.length, b = $$('i b', p), put = []; for (const x of b) x.innerHTML = ''; for (const i of [...full].sort((x, y) => l[y].n - l[x].n).slice(0, 3)) if (put.every(k => Math.abs(k - i) * one > 10 + 9 * count(top).length)) { put.push(i); b[i].innerHTML = `<em>${count(l[i].n)}</em>`; }
      const gap = Math.ceil(50 / one), n = l.length, at = new Set([0, n - 1]); for (let i = 0; i < n; i++) if (l[i].year % (gap <= 1 ? 1 : gap <= 5 ? 5 : 10) === 0 && i >= gap && n - 1 - i >= gap) at.add(i); if (n * one < 70) at.delete(0); $('p', p).innerHTML = [...at].map(i => `<span style="left:${(i + .5) / n * 100}%">${l[i].year}</span>`).join(''); },
    go(el, hold, held) {
      const plot = $('.yr-plot', el), b = $$('.yr-plot i', el), pics = $('.yr-of div', el).children, cap = $('figcaption', el); let now = -1, own = false, on = true;
      const to = i => { if (i === now) return; b[now]?.classList.remove('on'); pics[now]?.classList.remove('on'); now = i; b[i].classList.add('on'); pics[i].classList.add('on'); const x = l[i]; cap.innerHTML = `<b>${said(x)}</b>${esc(x.card.name)}, ${esc(x.card.set)}`; plot.setAttribute('aria-valuenow', x.year); plot.setAttribute('aria-valuetext', `${said(x)}. ${x.card.name}, ${x.card.set}`); }, near = i => full.reduce((a, k) => Math.abs(k - i) < Math.abs(a - i) ? k : a);
      b.forEach((x, i) => play(x.firstChild, [{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 520, delay: 100 + i * Math.min(45, 1300 / l.length) }));
      pulled(plot, hold, { at(e) { const r = $('div', plot).getBoundingClientRect(); own = true; to(near(clamp(Math.floor((e.clientX - r.left) / r.width * l.length), 0, l.length - 1))); }, by(k) { own = true; to(full[clamp(full.indexOf(now) + k, 0, full.length - 1)]); } });
      if (calm.matches) to(full.at(-1)); else { to(full[0]); (async () => { const slow = Math.max(120, 2600 / full.length); for (const i of full.slice(1)) { await limit(i > full.at(-3) ? Math.max(330, slow) : slow); while (held() && on && !own) await limit(80); if (!on || own) return; to(i); } })(); } return () => { on = false; };
    } };
}
// The days of the year as dots: the more cards, the larger the dot.
function days(s) {
  const first = Date.UTC(s.year, 0, 1) / 864e5, all = Date.UTC(s.year + 1, 0, 1) / 864e5 - first, wd = new Date(first * 864e5).getUTCDay(), of = new Map(s.list), half = (x, late = x > 26) => `--r:${late ? 1 : 0};--x2:${x - (late ? 26 : 0)}`, most = s.list.findIndex(x => x[1] === s.top);
  return { ms: 8500, html: `<div class="yr-cal" tabindex="0" role="slider" aria-label="The days you added cards" aria-valuemin="0" aria-valuemax="${s.list.length - 1}">${MONTHS.map((m, i) => { const x = Math.floor((Date.UTC(s.year, i, 1) / 864e5 - first + wd) / 7); return `<span style="--x:${x};${half(x, i > 5)}">${m}</span>`; }).join('')}${Array.from({ length: all }, (_, i) => { const n = of.get(first + i) ?? 0, k = i + wd, x = Math.floor(k / 7); return `<i style="--x:${x};--y:${k % 7};${half(x)}"${n ? ` class="has" data-d="${i}"` : ''}><b style="--s:${n ? (.42 + .98 * Math.sqrt(n / s.top)).toFixed(2) : .2}"></b></i>`; }).join('')}<p></p></div>${words(s, `<span class="yr-run">${count(s.n)}</span> new ${s.n === 1 ? 'card' : 'cards'}`)}`,
    go(el, hold) {
      const cal = $('.yr-cal', el), tip = $('p', cal), has = $$('.has', cal); let now = -1; has.forEach(x => play(x.firstChild, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 420, delay: 250 + x.dataset.d * 8, easing: BACK }));
      const to = i => { has[now]?.classList.remove('on'); now = i; const x = has[i], [n, c] = s.list[i]; x.classList.add('on'); tip.innerHTML = `<b>${some(c, 'card')}</b>${dayOf(n)}`; const r = x.getBoundingClientRect(), o = cal.getBoundingClientRect(), w = tip.offsetWidth; tip.style.transform = `translate(${clamp(r.left - o.left + r.width / 2 - w / 2, 0, o.width - w)}px,${r.top - o.top - tip.offsetHeight - 12}px)`; tip.classList.add('on'); cal.setAttribute('aria-valuenow', i); cal.setAttribute('aria-valuetext', `${dayOf(n)}: ${some(c, 'card')}`); };
      pulled(cal, hold, { at(e) { let k = 0, f = 1e9; has.forEach((x, i) => { const r = x.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY); if (d < f) { f = d; k = i; } }); to(k); }, by(k) { to(clamp(now + k, 0, has.length - 1)); } });
      const t = setTimeout(() => { if (now < 0) to(most); }, calm.matches ? 0 : 3700), stop = runs($('.yr-run', el), s.n); return () => { clearTimeout(t); stop?.(); };
    } };
}
// The picture to post. It's made while the screen before it is on, so it's there at once.
const can = (() => { try { return !!navigator.canShare?.({ files: [new File([new Uint8Array(1)], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } })();
function post(s, tale) {
  const made = tale.made ??= new Map(), make = k => { if (!made.has(k)) made.set(k, lazy(() => import('./yearpost.js')).then(m => m.poster(tale, k)).catch(e => { console.warn(e); made.delete(k); return null; })); return made.get(k); };
  return { ms: 0, ahead: () => make('story'), html: `<div class="yr-post"><img alt="${esc(`${tale.year} in my cards: ${tale.facts.map(f => f.join(' ')).join(', ')}`)}"><p hidden>The picture didn’t work out. Try again.</p></div><div class="yr-say yr-save"><h2>${esc(s.h)}</h2><p>${esc(s.p)}</p><div><div class="yr-size" role="group" aria-label="Shape"><button type="button" data-k="story" aria-pressed="true">Story</button><button type="button" data-k="post" aria-pressed="false">Post</button></div>${can ? '<button type="button" class="yr-soft yr-share">Share</button>' : ''}</div><div><a class="yr-white" aria-disabled="true">Save the picture</a><button type="button" class="yr-soft yr-again">Watch again</button></div></div>`,
    // Over the words it gets all the room they leave.
    size(el) { const box = el.getBoundingClientRect(), say = $('.yr-say', el).getBoundingClientRect(), pic = $('.yr-post', el), over = say.width > box.width * .6; pic.style.cssText = over ? `bottom:${box.bottom - say.top + 18}px` : ''; pic.style.setProperty('--high', `${over ? say.top - 18 - pic.getBoundingClientRect().top : box.height * (box.height < 521 ? .94 : .86)}px`); },
    go(el) {
      const box = $('.yr-post', el), out = $('img', box), a = $('a', el), bad = $('p', box); let url, file, on = true, now;
      const show = async k => { now = k; box.dataset.k = k; for (const b of $$('.yr-size button', el)) b.setAttribute('aria-pressed', b.dataset.k === k); const b = await make(k); if (!on || now !== k) return; bad.hidden = !!b; if (!b) { box.classList.add('on'); out.removeAttribute('src'); a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); return; } const name = `${tale.year}-in-my-cards${k === 'story' ? '' : '-post'}.jpg`; file = new File([b], name, { type: b.type }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); out.src = url; out.width = b.w; out.height = b.h; box.classList.add('on'); a.href = url; a.download = name; a.removeAttribute('aria-disabled'); await out.decode().catch(() => {}); play(out, [{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480 }); };
      $('.yr-size', el).addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k) show(k); }); $('.yr-share', el)?.addEventListener('click', () => { if (file) navigator.share({ files: [file] }).catch(() => {}); });
      show('story'); return () => { on = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 60000); };
    } };
}

// ── playing ──
const X = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>', GO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>', arrow = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
let box = null; // the open story
export const isOpen = () => !!box;
// leave(): someone wants to close it. from: where on the window it was opened. done(): it has closed.
export async function open(year, { leave, from, done }) {
  if (box) return; const d = box = document.createElement('dialog'); d.id = 'year'; d.setAttribute('aria-label', `Your ${year} in cards`);
  d.innerHTML = `<div class="yr-in" tabindex="0" role="group" aria-label="Right arrow: next. Left arrow: back. Space: pause."><div class="yr-room" aria-hidden="true"><img alt=""><img alt=""></div><div class="yr-show"></div><div class="yr-bars" aria-hidden="true" hidden></div><button type="button" class="yr-x" aria-label="Close">${X}</button><button type="button" class="yr-stop" hidden></button><button type="button" class="yr-turn yr-prev" aria-label="Back" hidden>${arrow('M14.500 5.500L8 12l6.500 6.500')}</button><button type="button" class="yr-turn yr-next" aria-label="Next" hidden>${arrow('M9.500 5.500L16 12l-6.500 6.500')}</button><div class="yr-sr" aria-live="polite"></div></div>`;
  try { await css(); } catch (e) { box = null; throw e; } document.body.append(d); d.showModal(); if (from && !calm.matches) d.animate([{ clipPath: edges(from) }, { clipPath: 'inset(0px round 0px)' }], { duration: 460, easing: OUT }); d.from = from;
  const inn = $('.yr-in', d), show = $('.yr-show', d), bars = $('.yr-bars', d), stop = $('.yr-stop', d), said = $('.yr-sr', d), rooms = $$('.yr-room img', d);
  let list = [], tale = null, at = 0, aim = 0, left = 0, going = false, held = false, waits = false, cur = null, token = 0, turn = 0, alive = true, last = performance.now();

  const back = c => { const src = c?.img; if (!src || src === back.was) return; back.was = src; const next = rooms[turn = 1 - turn], old = rooms[1 - turn]; picture(src).then(async p => { if (!p || back.was !== src) return; next.src = p.src; await next.decode?.().catch(() => {}); if (back.was !== src) return; next.classList.add('on'); old.classList.remove('on'); }); };
  const fill = k => { const b = bars.children[at]?.firstChild; if (b) b.style.transform = `scaleX(${k})`; }, hold = on => { if (held === on) return; held = on; inn.classList.toggle('held', on); };
  function sign() { const s = list[at]; stop.hidden = !s?.ms || calm.matches; stop.innerHTML = going ? '<i></i><i></i>' : GO; stop.setAttribute('aria-label', going ? 'Pause' : 'Go on'); inn.classList.toggle('calm', calm.matches); for (const b of $$('.yr-turn', d)) b.hidden = at === 0 || b.matches('.yr-next') && at === list.length - 1; }
  async function go(i, first) {
    if (i < 0 || i >= list.length) return; const me = ++token, s = list[aim = i], old = [...show.children], el = document.createElement('section'); waits = true; el.className = `yr-scene yr-is-${s.k}`; el.innerHTML = s.html; el.style.opacity = 0; el.inert = true; show.append(el); s.size?.(el); await need(el, s.k === 'cover' ? 10 : 2500); if (me !== token || !alive) { el.remove(); return; }
    if (!first && show.contains(document.activeElement)) inn.focus({ preventScroll: true }); cur?.(); cur = null; at = i; left = s.ms; waits = false; going = !!s.ms && !calm.matches; hold(false); el.inert = false; s.size?.(el); back(s.card);
    bars.innerHTML = list.map((_, k) => `<i><b style="transform:scaleX(${k < i ? 1 : 0})"></b></i>`).join(''); bars.hidden = i === 0; sign();
    for (const o of old) { o.inert = true; play(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 }).finished.then(() => o.remove(), () => {}); } play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: first ? 10 : 320 }); const t = $('.yr-say', el); if (t) play(t, [{ transform: 'translateY(16px)' }, { transform: 'none' }], { duration: 520 });
    const f = s.go?.(el, hold, () => held || !going); cur = typeof f === 'function' ? f : null; if (!first) said.textContent = [s.h, s.p].filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 '); const n = list[i + 1]; if (n) { n.ahead?.(); ahead(n.soon); } list[i + 2]?.ahead?.();
  }
  const tick = now => { if (!alive) return; requestAnimationFrame(tick); const dt = Math.min(100, now - last); last = now; const s = list[at]; if (!going || held || waits || !s?.ms) return; left -= dt; fill(clamp(1 - left / s.ms)); if (left <= 0) go(aim + 1); }; requestAnimationFrame(tick);
  const pause = () => { if (!list[at]?.ms || calm.matches) return; going = !going; sign(); };

  const start = () => { if (!tale) return; inn.focus({ preventScroll: true }); go(1); };
  // The first screen is there at once; the cards come to it as soon as they've loaded.
  async function begin() {
    list = [{ ...SCREENS.cover({ h: `${year}`, p: 'Your year in cards' }), k: 'cover' }]; await go(0, true); const b = $('.yr-play', d); b.focus({ preventScroll: true }); let pressed = false; const press = () => { pressed = true; b.classList.add('waits'); b.setAttribute('aria-label', 'Loading'); }; b.addEventListener('click', press);
    try { tale = await gather(year); } catch (e) { console.warn(e); } if (!alive) return; b.removeEventListener('click', press); b.classList.remove('waits'); b.removeAttribute('aria-label');
    if (!tale) { b.textContent = 'Try again'; $('.yr-front', d).insertAdjacentHTML('beforeend', `<p role="status">${navigator.onLine === false ? 'There’s no internet right now.' : 'Your cards didn’t load.'}</p>`); b.addEventListener('click', () => { show.innerHTML = ''; begin(); }, { once: true }); return; }
    list = tale.screens.map(s => ({ ...SCREENS[s.k](s, tale), k: s.k, h: s.h, p: s.p, card: s.card ?? s.cards?.[0], soon: s.k === 'fan' || s.k === 'ends' ? s.cards : [] })); flood($('.yr-flood', d), tale.screens[0].cards, tale.all); back(tale.screens[0].card); list[0].html = $('.yr-scene', d).innerHTML; list[0].go = el => flood($('.yr-flood', el), tale.screens[0].cards, tale.all); sign(); if (pressed) start();
  }
  // Rows of cards that drift past each other. With few cards the rows are fewer and the cards larger.
  function flood(host, cards, all) {
    const l = cards.length ? cards : all.slice(0, 24), rows = l.length < 12 ? 2 : l.length < 24 ? 3 : 4, each = Math.ceil(56 / rows); host.innerHTML = `<div style="--rows:${rows}">${Array.from({ length: rows }, (_, r) => `<p>${Array.from({ length: each }, (_, k) => card(l[(r * Math.max(3, Math.floor(l.length / rows)) + k) % l.length])).join('')}</p>`).join('')}</div>`;
    need(host, 1500).then(() => host.classList.add('on'));
  }

  // ── fingers, mouse and keys ── The left third goes back, the rest goes on; holding a finger on it stops it; a swipe turns too.
  let long = false, timer, x0 = 0, y0 = 0; ownSwipe(show); stop.addEventListener('click', pause); $('.yr-x', d).addEventListener('click', () => leave()); $('.yr-prev', d).addEventListener('click', () => go(aim - 1)); $('.yr-next', d).addEventListener('click', () => go(aim + 1));
  show.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; long = false; x0 = e.clientX; y0 = e.clientY; clearTimeout(timer); timer = setTimeout(() => { long = true; hold(true); }, 260); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) show.addEventListener(k, e => { if (!timer) return; clearTimeout(timer); timer = 0; hold(false); const dx = e.clientX - x0; if (k === 'pointerup' && at && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - y0)) { long = true; setTimeout(() => { long = false; }, 60); go(aim + (dx < 0 ? 1 : -1)); } else if (k !== 'pointerup') long = false; });
  show.addEventListener('click', e => { if (e.target.closest('.yr-play')) return start(); if (e.target.closest('.yr-again')) return go(0); if (e.target.closest('a,button,.yr-plot,.yr-cal')) return; if (long) { long = false; return; } const r = inn.getBoundingClientRect(); if (!tale) return; if (at && e.clientX - r.left < r.width * .3) go(aim - 1); else if (at) go(aim + 1); else start(); });
  d.addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; if (e.key === ' ' && e.target !== inn) return; if (e.key === 'ArrowRight') at ? go(aim + 1) : start(); else if (e.key === 'ArrowLeft') go(aim - 1); else if (e.key === ' ') pause(); else return; e.preventDefault(); });
  d.addEventListener('contextmenu', e => { if (e.target.closest('.yr-post')) return; e.preventDefault(); });
  const resized = () => { const el = show.lastElementChild; if (el) list[at]?.size?.(el); }; addEventListener('resize', resized); document.fonts?.ready.then(resized);
  d.addEventListener('cancel', e => { e.preventDefault(); leave(); });
  d.addEventListener('close', () => { if (!alive) return; alive = false; token++; cur?.(); removeEventListener('resize', resized); box = null; d.remove(); done?.(); }); // some browsers close it without asking
  begin();
}
// It goes back to where it came from.
const edges = r => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 21px)`;
export function close() { const d = box; if (!d) return; if (calm.matches || document.hidden) { d.close(); return; } if (d.leaving) return; d.leaving = true; const f = d.from && d.from.bottom > 0 && d.from.top < innerHeight; const a = d.animate(f ? [{ clipPath: 'inset(0px round 0px)' }, { clipPath: edges(d.from), offset: .85 }, { clipPath: edges(d.from), opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: f ? 340 : 200, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); a.finished.catch(() => {}).then(() => d.close()); }
