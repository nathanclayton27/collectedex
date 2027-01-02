// Goes together: a page of nine around one card, with eight others that fit its colors. A tap on one of them makes the next page around that one. A page can be kept as a binder.
// matchcolor.js knows what fits; the colors of all cards are one file (build/match.js) that only comes with this page. crossover.js opens it over a card or on a page of its own.
import { getFile } from './get.js';
import { have } from './pages.js';
import { $, $$, calm, clamp, esc, limit, picture, play, S, signs, usd } from './app/base.js';
import { byId, factsOf, fetchIds, owned, toCard } from './app/data.js';
import { placeOf } from './crossline.js';
import { best } from './crossover.js';
import { keepAs } from './crosskeep.js';
import { EDGE, instead, LOOKS, measure as colorsOf, open as opened, POINTS, shelf, SIZE, together, unpack } from './matchcolor.js';

const HIGH = 88 / 63, NAMES = { one: 'One color', fade: 'Fading', wheel: 'Color wheel' }, PAGES = 4, OUT = 'cubic-bezier(.16,.9,.24,1)';
const SWAP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h13.5l-4-4M19 15H5.5l4 4"/></svg>';
// The same number for the same card every time, 0 to 1: how a card turns while it flies.
const chance = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };

// Every card's colors, once for as long as the site is open. A slow phone does it in small parts, so nothing that moves has to wait.
let all = null; const colors = () => all ??= getFile('data/match.bin', r => r.arrayBuffer()).then(async b => {
  const o = opened(new Uint8Array(b)), K = shelf(o.pids.length); for (let i = 0, t0 = performance.now(); i < o.pids.length; i++) { K.add(o.pids[i], unpack(o.bytes, o.at + i * SIZE)); if (i % 200 === 199 && performance.now() - t0 > 9) { await new Promise(r => setTimeout(r)); t0 = performance.now(); } }
  K.at = pid => o.of.get(+pid) ?? o.of.get(o.same.get(+pid)) ?? K.late.get(+pid) ?? null; K.late = new Map(); return K;
}).catch(e => { all = null; throw e; });
// A card the build hasn't read yet: here, from its picture.
async function readHere(K, c) {
  const i = c.img && await picture(c.img); if (!i || K.n >= K.pid.length) return null; const [W, H] = POINTS, half = document.createElement('canvas'), cv = document.createElement('canvas'), [l, t, r, b] = EDGE, w = i.naturalWidth, h = i.naturalHeight; half.width = W * 4; half.height = H * 4; cv.width = W; cv.height = H;
  const g = half.getContext('2d'), s = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = s.imageSmoothingQuality = 'high'; g.drawImage(i, l * w, t * h, (r - l) * w, (b - t) * h, 0, 0, W * 4, H * 4); s.drawImage(half, 0, 0, W, H);
  let d; try { d = s.getImageData(0, 0, W, H).data; } catch { return null; } const px = []; for (let q = 0; q < d.length; q += 4) px.push(d[q], d[q + 1], d[q + 2]);
  const n = K.add(+c.pid, { ...colorsOf(px), who: c.sp?.length === 1 && c.sp[0] < 1500 ? c.sp[0] : 1500, prize: 0, open: c.grade === 2 }); K.late.set(+c.pid, n); return n;
}

export async function start(box, { card: begun, state, from, note, leave, named, wash, here }) {
  const own = have.any();
  box.insertAdjacentHTML('beforeend', `<div class="match-page"><div class="match-sheet"><b class="match-holes" aria-hidden="true"></b>${'<i class="match-pocket"></i>'.repeat(9)}<div class="match-cards" role="group" aria-label="The page"></div></div></div>
    <div class="match-side"><h2>Goes together</h2>
      <div class="match-info" aria-live="polite"><p class="match-who"></p><p class="match-what"></p></div>
      <div class="match-look" role="group" aria-label="How the colors go">${LOOKS.map(k => `<button type="button" data-look="${k}">${NAMES[k]}</button>`).join('')}</div>
      <div class="match-row"><button type="button" class="soft" data-next>Another page</button><button type="button" class="soft match-switch" role="switch" data-swap aria-checked="false"><u></u><span class="wide">Tap to swap</span><span class="tight">Swap</span></button>${own ? '<button type="button" class="soft match-switch" role="switch" data-own aria-checked="false"><u></u><span class="wide">Only cards I have</span><span class="tight">Only mine</span></button>' : ''}</div>
      <div class="match-kept"><button type="button" class="match-keep">Keep this page</button><div class="match-pages" role="group" aria-label="Pages you kept"></div></div>
    </div>`);
  const page = $('.match-page', box), sheet = $('.match-sheet', box), hold = $('.match-cards', box), side = $('.match-side', box), els = new Map(), cards = new Map(), kept = [], seen = new Set();
  let K = null, first = null, measured = 0, look = 'one', round = 0, only = false, swap = false, now = Array(9).fill(null), size = { w: 90, g: 6 }, gone = false, turn = 0, mine = null, flew = false;

  // ── where everything stands ──
  const spot = i => [size.g + i % 3 * (size.w + size.g), size.g + Math.floor(i / 3) * (size.w * HIGH + size.g)], move = (x, y, r = 0, s = 1) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s})`;
  function measure() {
    const W = box.clientWidth, H = box.clientHeight, slim = H > W * 1.1 || W < 760 && H > W * .75; if (box.classList.contains('slim') !== slim || W !== measured) { measured = W; box.classList.toggle('slim', slim); snug(); } if (!W || !H) return; let w, at;
    // On a phone the X stands beside the page or above it, whichever leaves the larger cards.
    if (slim) { const free = H - side.offsetHeight, beside = Math.min((W - 54 - 8 - 20) / 3.18, (free - 18) / (3 * HIGH + .2)), above = Math.min((W - 20 - 20) / 3.18, (free - 72) / (3 * HIGH + .2)); w = Math.max(beside, above); at = beside >= above ? [54, 8, 8, free - 8] : [10, 58, 10, free - 8]; }
    else { const half = W * (W < 1000 ? .52 : .57); w = Math.min((half - 90 - 27) / 3.18, (H - 48) / (3 * HIGH + .2), 330); at = [70, 0, W - half, H]; }
    w = Math.max(44, Math.floor(w)); size = { w, g: Math.max(5, Math.round(w * .045)) }; Object.assign(page.style, { left: at[0] + 'px', top: at[1] + 'px', right: at[2] + 'px', height: at[3] - at[1] + 'px' });
    box.style.setProperty('--w', w + 'px'); box.style.setProperty('--g', size.g + 'px'); sheet.style.width = 3 * w + 4 * size.g + 'px'; sheet.style.height = Math.round(3 * w * HIGH + 4 * size.g) + 'px';
    $$('.match-pocket', sheet).forEach((e, i) => { const [x, y] = spot(i); e.style.transform = `translate(${x}px,${y}px)`; }); now.forEach((k, i) => { const e = els.get(k); if (e) { for (const a of e.getAnimations()) a.cancel(); e.style.transform = move(...spot(i)); } });
  }

  // ── the cards ── Known by their place in K; the rest of what's known about them comes from their sets.
  async function fetchCards(list) {
    const need = list.filter(k => k != null && !cards.has(k)), ask = need.map(k => mine?.get(k) ?? String(K.pid[k])); if (!need.length) return; const rows = await fetchIds(ask);
    need.forEach((k, i) => { const l = rows.filter(p => p.id === ask[i] || String(p.pid) === ask[i]).map(p => byId.get(p.id) ?? toCard(p)), c = l.find(c => c.id === ask[i]) ?? best(l); if (c) cards.set(k, c); });
  }
  function make(k) { const e = document.createElement('button'); e.type = 'button'; e.className = 'match-card'; e.dataset.k = k; e.innerHTML = `<i aria-hidden="true">${SWAP}</i>`; hold.append(e); els.set(k, e); return e; }
  // Its picture and name. Resolves when there's something to see.
  async function dress(e, c) {
    if (e.card === c) return e.there; e.card = c; e.classList.toggle('lack', own && !owned(c)); label(e); const none = () => { if (!$('img', e)) e.insertAdjacentHTML('afterbegin', `<span class="nopic"><b>${esc(c.name)}</b>${esc(c.set)}</span>`); };
    return e.there = (async () => { if (!c.img) return none(); const i = await Promise.race([picture(c.img), limit(6000)]); if (!i) return none(); const n = i.cloneNode(); n.alt = ''; n.draggable = false; n.decoding = 'sync'; e.prepend(n); if (size.w * devicePixelRatio > 260 && c.big) picture(c.big).then(async b => { if (!b || !e.isConnected) return; const m = b.cloneNode(); m.alt = ''; m.draggable = false; await m.decode?.().catch(() => {}); n.after(m); }); })();
  }
  const label = e => { const c = e.card, mid = +e.dataset.k === now[4]; e.setAttribute('aria-label', [c.name, c.set, own && (owned(c) ? 'you have it' : 'you don’t have it'), mid ? 'Open this card' : swap ? 'Swap it for another' : 'Make a page around it'].filter(Boolean).join(', ')); };
  // The next page. Cards that stay go to their new pocket, the others leave upward, and the new ones come from below as soon as they're there.
  function lay(next) {
    const me = ++turn, old = new Map(now.map((k, i) => [k, i])), H = sheet.clientHeight; now = next; if (hot != null && !next.includes(hot)) hot = null;
    for (const [k, i] of old) if (k != null && !next.includes(k)) { const e = els.get(k), [x, y] = spot(i), r = (chance(k) - .5) * 26; els.delete(k); e.disabled = true; play(e, [{ transform: move(x, y), opacity: 1 }, { transform: move(x + (x - H * .35) * .5, y - H * .34, r, 1.1), opacity: 0 }], { duration: 420, delay: i * 22, easing: 'cubic-bezier(.5,0,.8,.4)' }).finished.catch(() => {}).then(() => e.remove()); }
    const come = []; next.forEach((k, i) => {
      if (k == null) return; const [x, y] = spot(i), had = els.get(k), was = old.get(k), e = had ?? make(k); e.style.transform = move(x, y);
      if (had && was !== i && was != null) { const [a, b] = spot(was); e.style.zIndex = 3; const go = play(e, [{ transform: move(a, b) }, { transform: move((a + x) / 2, (b + y) / 2 - size.w * .2, 0, 1.16), offset: .45 }, { transform: move(x, y) }], { duration: 640, easing: 'cubic-bezier(.4,0,.2,1)' }); go.finished.then(() => { go.cancel(); e.style.zIndex = ''; }, () => {}); }
      if (!had) { e.style.visibility = 'hidden'; come.push([e, k, i]); }
    });
    const focus = document.activeElement; for (const k of next) if (k != null) hold.append(els.get(k)); if (hold.contains(focus)) focus.focus({ preventScroll: true }); // in the order of the pockets, for the keyboard
    const t0 = performance.now(); fetchCards(next).then(() => { if (gone) return; info(); keepSay();
      for (const [e, k, i] of come) { const c = cards.get(k); if (!c) { e.remove(); els.delete(k); continue; } dress(e, c).then(() => {
        if (!e.isConnected || gone) return; e.style.visibility = ''; const [x, y] = spot(i), r = (chance(k + 'r') - .5) * 22, d = Math.abs(i % 3 - 1) + Math.abs(Math.floor(i / 3) - 1); if (i === 4 && from && !flew) return fly(e);
        play(e, [{ transform: move(x + (x - size.w) * .4, y + H * .4, r, 1.2), opacity: 0 }, { opacity: 1, offset: .35 }, { transform: move(x, y), opacity: 1 }], { duration: 680, delay: Math.max(0, 110 + d * 70 - (performance.now() - t0)) + (i % 3) * 18, easing: OUT }).finished.then(a => a.cancel()).catch(() => {}); }); }
      for (const [k, e] of els) if (e.card) label(e); if (me === turn) paint(); save();
    }).catch(e => { console.warn(e); if (me === turn && !gone) { for (const [x, k] of come) { x.remove(); els.delete(k); } $('.match-what', box).textContent = 'The cards didn’t load.'; } });
    for (const [k, e] of els) e.classList.toggle('mid', k === next[4]); info(); buttons();
  }
  // The card that was open comes from where it was.
  function fly(e) { flew = true; if (calm.matches) return; const r = hold.getBoundingClientRect(), [x, y] = spot(4); e.style.zIndex = 5; const a = e.animate([{ transform: `translate(${from.left - r.left}px,${from.top - r.top}px) scale(${from.width / size.w})` }, { transform: move(x, y) }], { duration: 600, easing: 'cubic-bezier(.3,.1,.1,1)' }); a.finished.then(() => { e.style.zIndex = ''; }, () => {}); }
  const paint = () => { const l = now.map(k => k == null ? null : [...K.rgb.subarray(k * 36, k * 36 + 36)]); wash((g, w, h) => { g.fillStyle = '#10131b'; g.fillRect(0, 0, w, h); l.forEach((c, i) => { if (c) for (let f = 0; f < 12; f++) { g.fillStyle = `rgb(${c.slice(f * 3, f * 3 + 3)})`; g.fillRect((i % 3 * 3 + f % 3) * w / 9, (Math.floor(i / 3) * 4 + Math.floor(f / 3)) * h / 12, w / 9 + 1, h / 12 + 1); } }); }); };

  // ── what stands beside it ──
  let hot = null;
  // A long name gets narrower letters, then smaller ones: always one line, so nothing under it moves.
  function snug() {
    const h = $('.match-who', box); h.style.fontStretch = h.style.fontSize = ''; const size = parseFloat(getComputedStyle(h).fontSize), line = document.createRange(); line.selectNodeContents(h);
    for (const [wide, k] of [[92], [80], [68], [58], [54, .92], [52, .84], [50, .76], [50, .66]]) { if (line.getBoundingClientRect().width <= h.getBoundingClientRect().width - .2) return; h.style.fontStretch = `${wide}%`; if (k) h.style.fontSize = `${(size * k).toFixed(1)}px`; }
  }
  function info() {
    const c = cards.get(hot ?? now[4]) ?? begun; $('.match-who', box).innerHTML = signs(c.name); snug(); named((cards.get(now[4]) ?? begun).name);
    const say = () => { $('.match-what', box).innerHTML = `<i>${esc([c.set, c.nr ?? c.no].filter(Boolean).join(' '))}, ${c.year}</i>${`<i class="match-artist">${esc(c.facts?.artist ?? '') || '&nbsp;'}</i>`}<b>${c.price == null ? 'No price' : usd(c.price)}</b>${own ? `<span> · ${owned(c) ? 'in your collection' : 'not in your collection'}</span>` : ''}`; }; say();
    if (!c.facts) factsOf(c).then(f => { if (f?.artist && !gone && c === (cards.get(hot ?? now[4]) ?? begun)) $('.match-artist', box).textContent = f.artist; });
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  function buttons() {
    for (const b of $$('[data-look]', box)) b.setAttribute('aria-pressed', b.dataset.look === look); $('[data-swap]', box).setAttribute('aria-checked', swap); $('[data-own]', box)?.setAttribute('aria-checked', only); box.classList.toggle('swapping', swap);
  }
  const keep = keepAs($('.match-keep', box), () => ({ name: `Goes with ${(cards.get(now[4]) ?? begun).name}`, ids: now.map(k => cards.get(k)?.id ?? '') }));
  keep.kept = id => { kept.unshift({ id, now: [...now], first, look, round, only }); kept.length = Math.min(3, kept.length); keepSay(); play($('.match-pages button', box), [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.35,.4,1)' }); now.forEach((k, i) => { const e = els.get(k); if (e) for (const x of $$('img', e)) play(x, [{ scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 420, delay: (i % 3 + Math.floor(i / 3)) * 45 }); }); };
  // Whether this very page was kept, and the ones that were.
  function keepSay() {
    const at = kept.findIndex(k => same(k.now, now)); keep.id = kept[at]?.id ?? null; keep.changed(at >= 0);
    $('.match-pages', box).innerHTML = Array.from({ length: 3 }, (_, n) => { const k = kept[n]; return k ? `<button type="button" data-kept="${n}" aria-label="${esc(`Page around ${cards.get(k.first)?.name ?? ''}`)}"${n === at ? ' aria-current="true"' : ''}>${k.now.map(x => `<i${x == null ? '' : ` style="background:rgb(${[0, 1, 2].map(j => { let s = 0; for (let f = 0; f < 12; f++) s += K.rgb[x * 36 + f * 3 + j]; return Math.round(s / 12); })})"`}></i>`).join('')}</button>` : '<s></s>'; }).join('');
  }
  // What's in the address makes the same page again; what's in the history makes exactly this one, also after a swap.
  const save = () => { const c = cards.get(now[4]) ?? begun; note({ card: c.id, ...(look !== 'one' && { look }), ...(round && { page: round + 1 }), ...(only && { own: 1 }) }, { card: c.id, look, round, only, ids: now.map(k => cards.get(k)?.id ?? '') }); };

  // ── making pages ──
  const bar = i => (K.bits[i] & 1) && !S.prizes && !mine?.has(i) || only && !mine?.has(i);
  function whose() { mine = new Map(); if (own) for (const id of have.list()) { const k = K.at(parseInt(id)); if (k != null && !mine.has(k)) mine.set(k, id); } }
  function build() {
    let next = together(K, first, look, { page: round, bar }); if (!next && round) { round = 0; next = together(K, first, look, { bar }); } seen.clear(); lay(next ?? now.map((_, i) => i === 4 ? first : null));
  }
  function around(k) { const c = cards.get(k); if (!c) return; note({ card: c.id }, { card: c.id }, true); first = k; round = 0; hot = null; build(); }
  function change(k) { const i = now.indexOf(k); seen.add(k); const x = instead(K, first, now, i, look, n => seen.has(n) || bar(n)); if (x == null) return; lay(now.map((y, j) => j === i ? x : y)); }
  // A page from the history: exactly the one it was.
  async function again(o) {
    look = LOOKS.includes(o.look) ? o.look : 'one'; round = clamp(Math.floor(+o.round) || 0, 0, PAGES - 1); only = own && !!o.only; const ids = Array.isArray(o.ids) && o.ids.length === 9 ? o.ids.map(x => typeof x === 'string' && /^\d+(-\w+)?$/.test(x) ? x : '') : null, id = ids?.[4] || o.card;
    const c = byId.get(id) ?? (id && !ids ? await one(id) : null); if (ids) { const need = ids.filter(x => x && !byId.has(x)); if (need.length) for (const p of await fetchIds(need)) toCard(p); } const mid = c ?? byId.get(id) ?? begun, k = await indexOf(mid); if (gone) return; if (k == null) return; cards.set(k, mid); first = k; hot = null;
    if (!ids) return build(); const list = ids.map(x => { const b = x && byId.get(x), n = b ? K.at(b.pid) : null; if (n != null && !cards.has(n)) cards.set(n, b); return n; }); list[4] = k; lay(list);
  }
  const one = async id => best((await fetchIds([id])).map(p => byId.get(p.id) ?? toCard(p)).filter(c => c.id === id || String(c.pid) === id));
  const indexOf = async c => K.at(c.pid) ?? await readHere(K, c);

  const openIt = () => { const c = cards.get(now[4]) ?? begun; if (here && c.id === begun.id) leave(); else location.href = placeOf(c); };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !K || b.classList.contains('over-x')) return; const k = b.dataset.k == null ? null : +b.dataset.k;
    if (k != null) { if (k === now[4]) openIt(); else if (swap) change(k); else around(k); }
    else if (b.dataset.look) { if (b.dataset.look === look) return; look = b.dataset.look; round = 0; build(); }
    else if (b.hasAttribute('data-next')) { round = (round + 1) % PAGES; build(); }
    else if (b.hasAttribute('data-swap')) { swap = !swap; buttons(); for (const x of els.values()) if (x.card) label(x); }
    else if (b.hasAttribute('data-own')) { only = !only; round = 0; build(); }
    else if (b.dataset.kept) { const p = kept[+b.dataset.kept]; if (same(p.now, now)) return; ({ first, look, round, only } = p); seen.clear(); hot = null; lay([...p.now]); }
  });
  // A mouse over a card, or the keyboard's focus on it, says what it is. A finger has no such thing: there the card in the middle is the one that's described.
  for (const [on, off] of [['pointerover', 'pointerleave'], ['focusin', 'focusout']]) { hold.addEventListener(on, e => { if (e.pointerType && e.pointerType !== 'mouse' || on === 'focusin' && document.documentElement.dataset.hand !== undefined) return; const k = e.target.closest('.match-card')?.dataset.k; if (k != null && +k !== hot && cards.has(+k)) { hot = +k; info(); } }); hold.addEventListener(off, () => { if (hot != null) { hot = null; if (!gone) info(); } }); }
  // The page leans a little toward the mouse.
  if (!calm.matches) box.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = page.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width, -.2, 1.4) - .5, y = clamp((e.clientY - r.top) / r.height) - .5; sheet.style.transform = `rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`; }, { passive: true });
  function key(e) {
    const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key], b = e.target.closest?.('.match-card'); if (!m) return false; const i = b ? now.indexOf(+b.dataset.k) : 4 - m, n = i + m;
    if (n >= 0 && n < 9 && !(Math.abs(m) === 1 && b && Math.floor(n / 3) !== Math.floor(i / 3))) els.get(now[n])?.focus({ preventScroll: true }); return true;
  }

  // ── it begins ── The page is there at once, with the card in the middle; the others follow when their colors are known.
  measure(); const eye = new ResizeObserver(measure); eye.observe(box); eye.observe(side); $('.match-pages', box).innerHTML = '<s></s>'.repeat(3); info(); buttons();
  const lone = begun.img && !state?.ids ? make(-1) : null; if (lone) { lone.style.transform = move(...spot(4)); lone.disabled = true; dress(lone, begun).then(() => { if (lone.isConnected && from) fly(lone); }); lone.classList.add('mid'); now[4] = -1; cards.set(-1, begun); }
  if (!calm.matches) { play($('.over-back', box), [{ opacity: 0 }, { opacity: 1 }], { duration: 420 }); play(sheet, [{ opacity: 0, scale: .94 }, { opacity: 1, scale: 1 }], { duration: 460 }).finished.then(a => a.cancel()).catch(() => {}); [...side.children].forEach((x, i) => play(x, [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: 160 + i * 50 }).finished.then(a => a.cancel()).catch(() => {})); if (begun.img) picture(begun.img).then(i => { if (i && !K) wash((g, w, h) => g.drawImage(i, i.width * .08, i.height * .1, i.width * .84, i.height * .5, 0, 0, w, h)); }); }
  (async () => {
    try { [K] = await Promise.all([colors(), limit(calm.matches ? 0 : 340)]); } catch (e) { console.warn(e); if (!gone) $('.match-what', box).textContent = 'The colors didn’t load.'; return; } if (gone) return; whose();
    if (state?.ids || state?.look || state?.page || state?.own) { await again({ ...state, round: state.round ?? (+state.page || 1) - 1, only: state.only ?? state.own === '1' }); return; }
    const k = await indexOf(begun); if (gone) return; if (k == null) { $('.match-what', box).textContent = 'There’s no picture of this card yet.'; return; } cards.set(k, begun); first = k;
    if (lone) { els.delete(-1); cards.delete(-1); els.set(k, lone); lone.dataset.k = k; lone.disabled = false; now[4] = k; if (!hold.contains(document.activeElement)) lone.focus({ preventScroll: true }); } build();
  })();
  return {
    key, place: () => placeOf(cards.get(now[4]) ?? begun), show: o => { if (K) again(o); }, end() { gone = true; eye.disconnect(); },
    async close(rect) {
      const e = els.get(now[4]), home = rect && (cards.get(now[4]) ?? begun).id === begun.id, r = hold.getBoundingClientRect(), [x, y] = spot(4); sheet.style.transform = '';
      for (const q of $$('.over-back,.over-x,.match-holes,.match-pocket,.match-side', box)) play(q, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', delay: q.matches('.over-back') ? 80 : 0 }); sheet.classList.add('bare');
      for (const [k, q] of els) if (q !== e || !home) { const [a, b] = spot(now.indexOf(k)); play(q, [{ transform: move(a, b), opacity: 1 }, { transform: move(a + (a - x) * .25, b + (b - y) * .25, 0, .9), opacity: 0 }], { duration: 260, easing: 'ease-in' }); }
      if (e && home) { e.style.zIndex = 5; await play(e, [{ transform: move(x, y) }, { transform: `translate(${rect.left - r.left}px,${rect.top - r.top}px) scale(${rect.width / size.w})` }], { duration: 350, easing: 'cubic-bezier(.4,0,.2,1)' }).finished; } else await limit(300);
    },
  };
}
