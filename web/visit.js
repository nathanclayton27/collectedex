// A link to someone's cards comes alive: they fly in and make a wall, lie in a row by year, gather around the Pokémon there's most of, and at the end the visitor marks the ones they have too and sends them back.
// Everything is in the link (#cards=…, visitplan.js). Nothing is asked for before the cards are there, and nothing leaves this browser but the message the visitor sends.
// The X goes to the same cards as a binder: the front page with &binder in the address (index.html brings everybody else here).
import { lazy } from './get.js';
import { getJson, have, lost, SESSION, store as raw, wish } from './pages.js';
import { $, $$, calm, clamp, copyText, count, esc, ownSwipe, picture, play, signs, store, unsplit } from './app/base.js';
import { fewCards } from './app/data.js';
import { forget, remember } from './copies.js';
import { alongFan, between, cell, fan, fanned, FEW, fit, fromLink, grid, isNew, isOwn, linkOf, MOST, nameIn, RATIO, SIZE, story, viewOf, wall, whose, zones } from './visitplan.js';

const root = $('.visit'), field = $('.field', root), flock = $('.flock', root), words = $('.words', root), go = $('.go', root), back = $('.back', root), more = $('.more', root), run = $('.run', root), shine = $('.shine', root), bg = $('.bg', root), labs = $('.labs', root), segs = $('.segs', root), out = $('.out', root), shot = $('.shot', root), who = $('#who'), hand = $('.hand', root), ends = $('.ends', root), from = $('.from', root), close = $('.x', root);
const TICK = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7"/></svg>';
const hash = location.hash, link = fromLink(hash), N = link.ids.length, NAME = link.name, SHORT = [...NAME].length > 14 ? NAME.split(' ')[0] : NAME, some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`, binder = `./${hash.replace(/&.*/, '')}&binder=1`;
wish.list(); const called = nameIn(store.get('who', '')), KIND = isOwn(link.ids, NAME, have.list(), called) ? 'own' : isNew(link.ids, have.list()) ? 'new' : 'has';
const mine = () => { const l = new Set(link.ids); return KIND === 'new' ? have.list().filter(id => l.has(id)) : have.list(); };

let cards = [], tale = null, near = null, flow = ['wall'], now = 'wall', look = null, v = viewOf(innerWidth, innerHeight), W = 0, H = 0, slots = [], active = 0, page = 0, turns = 8, yaw = 0, aim = 0, drag = null, foil = null, hero = null, landed = 0, mx = .5, my = .35, done = '', few = [], f = null, broken = false;
const els = new Map(); // card → its element. It stays the same one from the wall to the message.

// ── the cards ──
function made() { const el = document.createElement('button'); el.type = 'button'; el.className = 'card'; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); el.innerHTML = `<img alt="" draggable="false"><em>${TICK}</em>`; flock.append(el); return el; }
const spoken = c => [c.name, c.set, c.year].filter(Boolean).join(', ');
let due = 0;
// Its picture comes when it comes; until then its place on the wall is a dark card. The first time it flies in, one after the other.
async function dress(el, c) {
  el.card = c; els.set(c, el); el.setAttribute('aria-label', spoken(c)); const img = $('img', el), p = c.img && await picture(c.img);
  if (!p) { el.classList.add('bare', 'there'); el.insertAdjacentHTML('afterbegin', `<b>${signs(c.name)}</b>${esc(c.set)}`); return; }
  img.crossOrigin = 'anonymous'; img.src = p.src; await img.decode?.().catch(() => {}); if (!bg.now) art(c); el.classList.add('there');
  if (calm.matches || document.hidden || now !== 'wall' || !slots.includes(el)) { play(img, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); return; }
  const t = performance.now(), delay = Math.min(1100, Math.max(0, due - t)); due = Math.max(due, t) + 26;
  play(img, [{ opacity: 0, transform: `translate(${Math.round(Math.sin(due) * 90)}px,46vh) rotate(${Math.round(Math.sin(due * 3) * 26)}deg) scale(1.7)` }, { opacity: 1, offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 950, delay, easing: 'cubic-bezier(.16,.9,.24,1)' });
}
const elOf = c => { let el = els.get(c); if (!el) { el = made(); put([[el, away(els.size)]], 0); dress(el, c); } return el; };
const away = i => ({ x: Math.sin(i * 7.3) * W * .5, y: H * .75, s: .5, r: Math.sin(i * 3.1) * 40, o: 0 });

// Puts cards where they belong. First everything is read, then everything is written: 60 cards one by one would make the browser work out the page 60 times.
function put(list, ms, wait = () => 0, ease = 'cubic-bezier(.3,.9,.25,1)') {
  const go = []; list.forEach(([el, a], i) => {
    const to = { transform: `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,${(a.z ?? 0).toFixed(1)}px) rotateY(${(a.ry ?? 0).toFixed(2)}deg) rotateZ(${(a.r ?? 0).toFixed(2)}deg) scale(${a.s.toFixed(4)})`, opacity: a.o ?? 1 }, key = to.transform + to.opacity; el.style.zIndex = a.top ?? 0; if (el.at === key) return; el.at = key;
    const s = ms && !calm.matches && getComputedStyle(el); go.push([el, to, s && { transform: s.transform === 'none' ? to.transform : s.transform, opacity: s.opacity }, wait(i, a)]);
  });
  for (const [el, to, start, delay] of go) { el.fly?.cancel(); el.fly = null; el.style.transform = to.transform; el.style.opacity = to.opacity; el.classList.toggle('gone', to.opacity === 0); if (start) el.fly = el.animate([start, to], { duration: ms, delay, easing: ease, fill: 'backwards' }); }
}

// ── where they lie in each part ──
const beside = () => !look && (v.low ? now !== 'wall' : v.wide && now === 'family');
const room = () => { const foot = H - (v.low ? 70 : v.wide ? 92 : 84); if (look && v.low) return { top: 12, foot: H - 62, left: 0 }; return beside() || v.wide && now === 'years' && !look ? { top: v.low ? 14 : 78, foot, left: v.low || now === 'family' ? W * .31 : 0 } : { top: words.offsetTop + words.offsetHeight + 14, foot, left: 0 }; };
const boxIn = (r, side = 18) => ({ w: W - r.left - side * 2, h: r.foot - r.top, x: r.left / 2, y: (r.top + r.foot) / 2 - H / 2 });
const inShot = l => { const a = shot.getBoundingClientRect(), b = root.getBoundingClientRect(), pad = 10, box = { w: a.width - pad * 2, h: a.height - pad * 2, x: a.left - b.left + a.width / 2 - W / 2, y: a.top - b.top + a.height / 2 - H / 2 }; return grid(l.length, box, .06, 400); };
const asked = () => tale.easy.slice(page * FEW, page * FEW + FEW), sent = () => { const l = mine(), at = new Map(cards.map(c => [c.id, c])); const known = l.map(id => at.get(id)).filter(c => c && els.has(c)), all = known.length ? known : l.map(id => at.get(id)).filter(Boolean); return (all.length ? all : few).slice(0, 12); };
const LAY = {
  wall() { const w = wall(slots.length, v, words.offsetTop + words.firstElementChild.offsetTop); turns = w.turn; field.style.perspective = `${w.R}px`; flock.style.transformOrigin = `50% 50% ${w.R}px`; return slots.map((el, i) => [el, w.list[i]]); },
  years() { const r = room(), l = tale.show; f = fan(l.length, v, r.top, r.foot); hero = { ...f.hero, h: f.hero.w * RATIO }; run.style.top = `${H / 2 + f.y - f.w * RATIO / 2 - 16}px`; run.style.bottom = `${H - r.foot - 4}px`; return l.map((c, i) => [elOf(c), i === active ? { x: hero.x, y: hero.y, s: hero.w / SIZE, top: 90 } : fanned(f, i, l.length, active)]); },
  family() { const l = tale.family.cards, g = grid(l.length, boxIn(room()), .07, 230); return l.map((c, i) => [elOf(c), g[i]]); },
  ask() { const l = asked(), b = boxIn(room(), v.wide ? 24 : 22), g = v.wide && l.length > 5 && !v.low ? (g => ({ ...g, c: 5, rows: 2 }))((w => ({ w, gap: 14 }))(Math.min(170, (b.h - 34) / 2.95, (b.w - 60) / 5))) : (g => g.w > 230 ? { ...g, w: 230, gap: 20 } : g)(fit(l.length, b.w, b.h - 10, .1)); return l.map((c, i) => [elOf(c), { ...cell(i, l.length, g, b.x, b.y + 5), s: g.w / SIZE * (have.has(c) ? 1.04 : 1), top: 5 }]); },
  both() {
    const r = room(), at = zones(['a', 'b', 'c'].filter(k => near[k].n).map(k => [k]), v, r.top, r.foot, r.left), said = { a: n => `You both have ${count(n)}`, b: n => `${count(n)} ${n === 1 ? 'is' : 'are'} on your wish list`, c: n => `${count(n)} you don’t have` };
    const all = Object.entries(at).map(([k, z]) => { const l = near[k].cards, g = grid(l.length, z, .07, 170), high = g.at(-1).y - g[0].y + g[0].s * SIZE * RATIO; return { k, z, l, g, high }; }), most = Math.max(...all.map(x => x.high));
    // Side by side they begin at the same height; the words stand right above the cards.
    for (const x of all) { const up = v.wide ? (most - x.high) / 2 : 0; for (const p of x.g) p.y -= up; x.top = x.z.y - x.high / 2 - up; }
    labs.innerHTML = all.map(({ k, z, top }) => `<b style="max-width:${z.max.toFixed()}px;transform:translate(-50%,-100%) translate(${(z.x + W / 2).toFixed(1)}px,${(top + H / 2 - 8).toFixed(1)}px)">${said[k](near[k].n)}</b>`).join(''); return all.flatMap(({ l, g }) => l.map((c, i) => [elOf(c), g[i]]));
  },
  send() { const l = sent(), g = inShot(l); return l.map((c, i) => [elOf(c), g[i]]); },
};
function lay(ms, wave) {
  if (!W) return; hero = null; const l = broken ? [] : LAY[now](), at = new Set(l.map(x => x[0]));
  // One of them large in the middle: the others step back.
  if (look) { const r = room(), w = Math.min(W - (v.low ? W * .5 : 56), (r.foot + (v.low ? 50 : 60) - r.top) / RATIO, 400), el = elOf(look), low = v.low; hero = { x: low ? W * .12 : 0, y: low ? 0 : (r.top + r.foot + 60) / 2 - H / 2, w, h: w * RATIO }; for (const x of l) x[1] = { ...x[1], z: (x[1].z ?? 0) - 260, o: .13, top: 0 }; const x = l.find(x => x[0] === el), spot = { x: hero.x, y: hero.y, s: w / SIZE, top: 99 }; if (x) x[1] = spot; else l.push([el, spot]); at.add(el); }
  let i = 0; for (const el of new Set([...slots, ...els.values()])) { if (!at.has(el)) l.push([el, away(i)]); i++; } put(l, ms, wave);
  if (hero) { const { x, y, w, h } = hero; shine.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(W / 2 + x - w / 2).toFixed(1)}px,${(H / 2 + y - h / 2).toFixed(1)}px)`; }
}

// ── words ──
const big = () => look ?? (now === 'years' ? tale.show[active] : null), theirs = NAME ? whose(NAME) : KIND === 'own' ? 'Your' : 'A friend’s', of = NAME ? whose(SHORT) : 'the', title = `${theirs} ${N === 1 && !link.cut ? 'card' : 'cards'}`;
const SAY = {
  wall: () => [esc(title), !tale ? '' : tale.n === 1 ? `${signs(cards[0].name)}, ${esc(cards[0].set)}, ${cards[0].year}` : link.cut ? `${count(N)} of ${count(link.of)} cards. The end of the link is missing.` : `${some(tale.n, 'Pokémon card')}, ${tale.first === tale.last ? tale.first : `${tale.first} to ${tale.last}`}`],
  years: () => { const c = tale.show[active]; return [String(c.year), active ? `${signs(c.name)}, ${esc(c.set)}` : `${signs(c.name)}, ${esc(of)} oldest card`]; },
  family: () => [`${esc(tale.family.name)}${tale.family.kin ? ' &amp; family' : ''}`, `${count(tale.family.n)} of ${esc(of)} ${count(tale.n)} cards`],
  ask: () => [tale.easy.length === 1 ? 'Do you have it too?' : 'Do you have any of these?', unsaved()],
  both: () => [NAME ? `You and ${esc(SHORT)}` : 'You two', ''],
  send: () => { const to = NAME ? ` to ${esc(SHORT)}` : ' back'; return done === 'sent' ? ['Sent', unsaved()] : done === 'copied' ? ['Copied', NAME ? `Paste it in your chat with ${esc(SHORT)}.` : 'Paste it in your chat.'] : done === 'hand' ? ['Copy the link by hand', ''] : done === 'long' ? ['Too many cards for a link', ''] : [`This goes${to}`, unsaved()]; },
};
const unsaved = () => have.kept() ? '' : 'This browser isn’t saving your cards. They’ll be gone when you close this page.';
function tell(moves = true) {
  const [title, line] = look ? [signs(look.name), `${esc([look.set, look.no].filter(Boolean).join(' '))}, ${look.year}`] : SAY[now](), key = `${title}|${line}`; if (words.now === key) return; words.now = key;
  $('h1', words).innerHTML = `<span>${title}</span>`; unsplit($('h1', words)); $('p', words).innerHTML = line; if (moves) [...words.children].forEach((x, i) => play(x, [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 520, delay: 160 + i * 90 }));
}
const share = !!navigator.share && matchMedia('(pointer:coarse)').matches;
function label() {
  const n = mine().length, last = now === flow.at(-1), to = NAME ? `Send ${SHORT}` : 'Send back'; go.disabled = !tale || now === 'ask' && !n || done === 'long';
  go.textContent = now === 'ask' ? n ? `${to} my ${n === 1 ? 'card' : some(n, 'card')}` : tale.easy.length === 1 ? 'Tap it if you do' : 'Tap the ones you have' : now === 'both' ? `${to} my ${n === 1 ? 'card' : some(n, 'card')}` : now === 'send' ? share ? done ? 'Send again' : 'Send' : done === 'copied' ? 'Copy again' : 'Copy the link' : last && tale ? 'Open as a binder' : 'Go on';
  more.hidden = now !== 'ask' || tale.easy.length <= FEW; back.hidden = now === 'wall'; close.setAttribute('aria-label', close.title = look ? 'Close' : `To the binder with ${N === 1 ? 'this card' : `all ${count(tale?.n ?? N)} cards`}`);
}
// The colors of a card behind everything: drawn very small, so it's soft without a filter.
async function art(c) {
  if (!c?.img || bg.now === c) return; bg.now = c; const p = await picture(c.img); if (!p || bg.now !== c) return; const d = document.createElement('canvas'), g = d.getContext('2d'); d.width = 14; d.height = 20; g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, 14, 20); bg.append(d);
  await play(d, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease' }).finished.catch(() => {}); while (d.isConnected && d.previousSibling) d.previousSibling.remove();
}

// ── from one part to the next ── Each has its own step in the browser's history, so Back goes back one, and a reload stays there.
function show(s, ms = 1000) {
  const was = now, had = look; now = flow.includes(s?.scene) ? s.scene : 'wall'; look = s?.look && cards.find(c => c.id === s.look) || null; if (now !== 'send') done = '';
  root.dataset.scene = now; words.setAttribute('aria-live', now === 'years' && !look ? 'off' : 'polite'); root.classList.toggle('looking', !!look); root.classList.toggle('beside', beside()); root.classList.toggle('far', now === 'years' && !look && farther()); out.hidden = now !== 'send' || !!look; run.hidden = now !== 'years' || !!look; if (now !== 'both') labs.textContent = ''; if (now !== 'wall') aim = 0;
  if (now === 'send') message(); tell(was !== now || had !== look); label(); art(big() ?? { wall: tale?.show[0], family: tale?.family?.cards.at(-1), ask: tale?.easy[0], both: near && (near.b.cards[0] ?? near.a.cards[0] ?? near.c.cards[0]), send: tale && sent()[0] }[now]);
  lay(ms, look || had || was === now ? undefined : now === 'years' ? i => i * 9 : now === 'send' ? i => i * 12 : (i, a) => Math.hypot(a.x, a.y) * .32); landed = performance.now() + (calm.matches ? 0 : ms + (look || had || was === now ? 60 : 450));
  const shown = new Set(look ? [look] : now === 'family' ? tale.family.cards : now === 'ask' ? asked() : []), live = new Set(look ? [look] : now === 'wall' ? tale?.show : now === 'years' ? [tale.show[active]] : now === 'both' ? ['a', 'b', 'c'].flatMap(k => near[k].cards) : shown);
  for (const [c, el] of els) { const on = shown.has(c); el.tabIndex = on ? 0 : -1; on ? el.removeAttribute('aria-hidden') : el.setAttribute('aria-hidden', 'true'); el.classList.toggle('live', live.has(c)); now === 'ask' ? el.setAttribute('aria-pressed', have.has(c)) : el.removeAttribute('aria-pressed'); }
  if (now === 'years') slider(); const l = flow.filter(x => x !== 'send'), at = l.indexOf(now); segs.hidden = !tale || l.length < 2 || now === 'send';
  if (!segs.hidden) { if (segs.children.length !== l.length) segs.innerHTML = l.map((_, i) => `<button type="button" aria-label="Part ${i + 1} of ${l.length}"><i></i></button>`).join(''); [...segs.children].forEach((b, i) => { b.classList.toggle('on', i <= at); b.setAttribute('aria-current', i === at ? 'step' : 'false'); }); }
  if (labs.children.length && was !== now) [...labs.children].forEach((x, i) => play(x, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 500 + i * 120 })); if (hero) shining(); wake();
}
const deep = () => history.state?.deep ?? 0;
function to(s) { history.pushState({ ...s, deep: deep() + 1 }, ''); show(s); }
function step(d) { const i = flow.indexOf(now) + d; if (d < 0 && deep()) { history.back(); return; } if (i >= flow.length || !tale) { if (tale) location.href = binder; return; } const s = { scene: flow[Math.max(0, i)] }; if (d > 0) to(s); else { history.replaceState({ ...s, deep: 0 }, ''); show(s); } }
const shut = () => { if (deep()) history.back(); else { const s = { scene: now }; history.replaceState({ ...s, deep: 0 }, ''); show(s, 600); } };
addEventListener('popstate', e => { if (location.hash !== hash) { location.reload(); return; } if (tale) show(e.state ?? { scene: 'wall' }, 750); });
go.addEventListener('click', () => { if (broken) broken(); else if (now === 'send') give(); else step(1); }); back.addEventListener('click', () => step(-1)); close.addEventListener('click', () => { if (look) shut(); else location.href = broken ? './' : binder; });
segs.addEventListener('click', e => { const b = e.target.closest('button'), s = b && flow[[...segs.children].indexOf(b)]; if (s && s !== now) to({ scene: s }); });
more.addEventListener('click', () => { page = (page + 1) % Math.ceil(tale.easy.length / FEW); show({ scene: 'ask' }, 800); });
addEventListener('keydown', e => { if (e.key === 'Escape' && look) { shut(); return; } if (!tale || look || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('.run,input')) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !(d < 0 && now === 'wall') && !(d > 0 && (now === flow.at(-1) || go.disabled))) { e.preventDefault(); step(d); } });

// ── a card pressed ── large in the middle; the ones somebody is asked about get a tick, and count as theirs from then on, like everywhere else on the site.
flock.addEventListener('click', e => {
  const el = e.target.closest('.card'), c = el?.card; if (!c || dragged) return; if (look) { shut(); return; } if (now !== 'ask') { to({ scene: now, look: c.id }); return; }
  const on = !have.has(c); have.mark(c, on); on ? remember([c.id]) : forget([c.id]); if (on && wish.has(c)) wish.mark(c, false); el.setAttribute('aria-pressed', on); tell(false); label(); put(LAY.ask().filter(x => x[0] === el), 300, undefined, 'cubic-bezier(.2,1.6,.4,1)');
});
field.addEventListener('click', e => { if (look && e.target === field) shut(); });

// ── along the years ── the card under the finger comes out of the fan.
// Some names need two lines. Then there's room for two under every year, so the large card stays where it is.
const farther = () => !v.wide && tale.show.some((c, i) => (i ? c.name.length + c.set.length + 2 : c.name.length + of.length + 13) > W / 8.4);
function slider() { const c = tale.show[active]; run.setAttribute('aria-valuemax', tale.show.length); run.setAttribute('aria-valuenow', active + 1); run.setAttribute('aria-valuetext', `${c.year}, ${c.name}`); }
function pull(i) { i = clamp(i, 0, tale.show.length - 1); if (i === active || now !== 'years' || look) return; els.get(tale.show[active])?.classList.remove('live'); active = i; els.get(tale.show[i])?.classList.add('live'); tell(false); art(tale.show[i]); slider(); lay(420); landed = performance.now() + (calm.matches ? 0 : 430); shining(); wake(); }
const under = e => alongFan(f, e.clientX - W / 2, e.clientY - H / 2, tale.show.length); let held = null;
run.addEventListener('pointerdown', e => { held = e.pointerId; try { run.setPointerCapture(held); } catch {} pull(under(e)); }); run.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || held === e.pointerId) pull(under(e)); }); for (const t of ['pointerup', 'pointercancel']) run.addEventListener(t, () => { held = null; }); ownSwipe(run);
run.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6, Home: -99, End: 99 }[e.key]; if (d) { e.preventDefault(); pull(active + d); } });

// ── looking around ── the mouse, or a finger that drags.
let dragged = false; ownSwipe(field);
field.addEventListener('pointerdown', e => { dragged = false; if (now === 'wall' && !look) { drag = { id: e.pointerId, x: e.clientX, aim, touch: e.pointerType !== 'mouse' }; if (!drag.touch) field.classList.add('held'); } });
addEventListener('pointermove', e => {
  mx = e.clientX / (W || 1); my = e.clientY / (H || 1); wake(); if (now !== 'wall' || look) return; if (drag && drag.id === e.pointerId) { const d = e.clientX - drag.x; if (Math.abs(d) > 8) dragged = true; aim = clamp(drag.aim + d * (v.wide ? .07 : .13), -turns, turns); } else if (!drag && e.pointerType === 'mouse') aim = (mx - .5) * 2 * turns;
}, { passive: true });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { drag = null; field.classList.remove('held'); });

// ── what goes back ──
const url = () => new URL(`./${linkOf(mine(), who.value)}`, document.baseURI).href;
function message() {
  const n = mine().length, first = KIND === 'new'; $('.msg span', root).textContent = first ? n === 1 ? 'I have this one too!' : `I have ${count(n)} of these too!` : 'And here are mine!'; $('.msg b', root).textContent = first ? n === 1 ? 'My first card' : `My first ${some(n, 'card')}` : `My ${n === 1 ? 'card' : some(n, 'card')}`; $('.msg small', root).textContent = location.host;
  if (url().length > 30000) done = 'long'; from.hidden = !!done; ends.hidden = !/sent|copied/.test(done); hand.hidden = done !== 'hand'; const [own, all] = ends.children; own.textContent = `My ${n === 1 ? 'card' : some(n, 'card')}`; all.textContent = `${theirs} ${N === 1 ? 'card' : some(tale.n, 'card')}`; all.href = binder;
}
async function give() {
  const text = `${$('.msg span', root).textContent}\n${url()}`; let how = '';
  if (share) { try { await navigator.share({ text }); how = 'sent'; } catch (e) { if (e.name === 'AbortError') return; } }
  if (!how) how = await copyText(text) ? 'copied' : 'hand'; done = how; show({ scene: 'send' }, 0); if (how === 'hand') { hand.value = url(); hand.focus({ preventScroll: true }); hand.select(); }
}
who.value = called; who.addEventListener('input', () => store.set('who', nameIn(who.value))); for (const on of ['focus', 'blur']) who.addEventListener(on, () => setTimeout(() => root.classList.toggle('typing', document.activeElement === who && H < 480 && !v.low), 60)); who.addEventListener('change', () => { who.value = nameIn(who.value); }); out.addEventListener('submit', e => { e.preventDefault(); who.blur(); }); hand.addEventListener('focus', () => hand.select());

// ── light ── a card that's large shows its own foil (casefoil.js), and its larger picture.
let sharp = 0; function shining() { shine.classList.remove('on'); clearTimeout(sharp); sharp = setTimeout(async () => { const c = big(); if (!c?.img) return; try { foil ??= await lazy(() => import('./casefoil.js')); if (big() === c) { foil.sharpen(c); wake(); } } catch (e) { console.warn(e); } }, 260); }
let going = 0, before = 0; const wake = () => { going ||= requestAnimationFrame(frame); };
function frame(t) {
  going = 0; const want = now === 'wall' && !look ? aim + (calm.matches || drag ? 0 : Math.sin(t / 2600) * Math.min(3.2, turns * .4)) : 0; yaw = calm.matches ? want : yaw + (want - yaw) * (1 - Math.exp(-Math.min(t - before, 120) / 230)); before = t; const s = `rotateY(${yaw.toFixed(3)}deg)`; if (flock.now !== s) flock.style.transform = flock.now = s;
  const c = big(), fly = c && els.get(c)?.fly, on = !!hero && !!foil && t > landed && fly?.playState !== 'running' && Math.abs(yaw) < .05 && !!c?.img && foil.isThere(c); if (on) { const { w, h } = hero, l = calm.matches ? [.62, .3] : [.5 + Math.sin(t / 1500) * .5 + (mx - .5) * .6, .35 + Math.cos(t / 1900) * .3 + (my - .5) * .3]; foil.paint(shine, c, w, h, l[0] * w, l[1] * h, Math.min(devicePixelRatio || 1, 2)); } shine.classList.toggle('on', on);
  if (!document.hidden && !(calm.matches && !hero && Math.abs(yaw - want) < .01)) wake();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

function size() {
  const w = root.clientWidth, h = root.clientHeight; if (!w || w === W && h === H) return; W = w; H = h; v = viewOf(W, H); root.classList.toggle('wide', v.wide); root.classList.toggle('low', v.low); root.classList.toggle('typing', document.activeElement === who && H < 480 && !v.low);
  root.classList.toggle('far', now === 'years' && farther()); root.classList.toggle('beside', beside()); unsplit($('h1', words)); lay(0); if (hero) landed = 0; wake();
}
function stop(title, line, text, f) { broken = f; $('h1', words).innerHTML = `<span>${esc(title)}</span>`; $('p', words).textContent = words.now = line; go.textContent = text; go.disabled = false; for (const el of slots) el.remove(); slots = []; segs.hidden = back.hidden = more.hidden = run.hidden = out.hidden = true; close.setAttribute('aria-label', 'All binders'); }

async function start() {
  document.title = document.title.replace(/^[^·]*/, `${title} `); root.classList.toggle('long', title.length > 13);
  if (!N) { size(); root.classList.add('set'); stop('This link is broken', 'Part of it is missing. Ask for it again.', 'All binders', () => { location.href = './'; }); return; }
  slots = Array.from({ length: Math.min(N, MOST) }, made); tell(false); label(); size(); new ResizeObserver(size).observe(root);
  // The words wait for their letters, so nothing jumps when those come. Not for long.
  const set = () => { if (root.classList.contains('set')) return; root.classList.add('set'); if (broken) return; lay(0); const was = words.now; words.now = ''; tell(); words.now = was; }; Promise.all(["780 40px Anybody", "500 17px 'Hanken Grotesk'"].map(f => document.fonts.load(f))).then(set, set); setTimeout(set, 1500);
  let species = new Map(); try { const [l, p] = await Promise.all([fewCards(link.ids), getJson('data/pokemon.json').catch(() => null)]); cards = l; for (const x of p?.pokemon ?? []) species.set(x.id, x); } catch (e) { console.error(e); stop('The cards didn’t load', lost('Try again in a moment.'), 'Try again', () => location.reload()); return; }
  tale = story(cards, species); if (!tale) { stop('This link is broken', 'None of its cards are on this site.', 'All binders', () => { location.href = './'; }); return; }
  if (KIND === 'has') { near = between(cards, c => have.has(c), c => wish.has(c), new Set(tale.show)); if (!near.a.n) fewCards(have.list().slice(0, 12)).then(l => { few = l; if (now === 'send') show({ scene: 'send' }); }).catch(() => {}); }
  flow = ['wall', ...(tale.show.length > 2 ? ['years'] : []), ...(tale.family ? ['family'] : []), ...(KIND === 'own' ? [] : [KIND === 'new' ? 'ask' : 'both', 'send'])];
  for (const el of slots.splice(tale.show.length)) el.remove(); tale.show.forEach((c, i) => dress(slots[i], c)); const s = history.state; words.now = ''; show(s?.scene ? s : { scene: 'wall' }, 0);
}
globalThis.fits = true; try { sessionStorage.removeItem('binder-again'); } catch {}
// Another tab, or a page the browser brought back: what's marked may have changed.
addEventListener('pageshow', e => { if (e.persisted && !tale && !broken) location.reload(); }); have.watch(() => { have.list(); if (tale) show(history.state ?? { scene: now }, 0); });
start();
const cloud = JSON.parse($('#cloud')?.textContent || 'null'); if (cloud && raw.get(SESSION)) lazy(() => import('./account.js')).then(m => m.account({ cloud, redraw: () => {} })).catch(console.warn);
