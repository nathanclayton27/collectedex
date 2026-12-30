// Scan cards: the camera across the whole screen, opened from Add cards (numbers.js). Hold up a card, then the next one: what's recognized (scan/) goes on a list, and only the list's button puts them into the collection.
// The picture never leaves the device. Without a camera, or without https, where a browser gives no live picture, each card is a photo.
// In the browser's history the camera is { scan: 1 }, the list { scan: 2 } and the question about cards that aren't added yet { scan: 3 }, so Back closes one after the other.
import { ownSwipe } from './app/base.js';
import { copies, copiesOf, MANY } from './copies.js';
import { printsOf } from './numbers-any.js';
import { addedFrom } from './numbers-find.js';
import { enter, label, rank, takeBack } from './numbers.js';
import { lost, store } from './pages.js';
import { address } from './pictures.js';
import { load } from './scan/engine.js';
import { rect } from './scan/geom.js';
import { watcher } from './scan/rules.js';

const svg = (d, n = 24, w = 1.9) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const X = svg('M5 5l14 14M19 5L5 19', 24), LESS = svg('M6 12h12', 20, 2.2), MORE = svg('M6 12h12M12 6v12', 20, 2.2), BIN = svg('M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.5 10.500v5.500M13.5 10.500v5.5', 20, 1.7);
const HTML = `<div class="sc-cam"><div class="sc-view"><video playsinline muted autoplay disablepictureinpicture disableremoteplayback></video><canvas></canvas><svg class="sc-mark" aria-hidden="true"><path/><path/><path/></svg></div><i class="sc-frame" aria-hidden="true"></i></div>
<p class="sc-why" hidden></p>
<button type="button" class="sc-white" data-do="start" hidden>Start the camera</button><div class="sc-foot"><button type="button" class="sc-white" data-do="shoot" hidden></button><div class="sc-panel" hidden></div></div>
<button type="button" class="sc-pill" data-do="list" hidden></button>
<section class="sc-list" hidden><div class="sc-head"><h2></h2><span></span></div><ul></ul><p class="sc-bad" role="alert" hidden></p><button type="button" class="sc-white" data-do="save"></button></section>
<section class="sc-leave" hidden></section>
<button type="button" class="sc-x" data-do="back" aria-label="Back">${X}</button>
<input type="file" accept="image/*" hidden><p class="sc-sr" role="status"></p>`;
const WHY = { NotAllowedError: 'The camera is blocked', SecurityError: 'The camera is blocked', NotReadableError: 'Another app is using the camera', NotFoundError: 'No camera here' };
const KEPT = 'binder-scanned', VW = 720, VH = 1008, PAD = .13, ZOOMS = [1, 1.4, 1, .78]; // what's looked at: the card and a little around it; and larger or smaller, as long as there's nothing
const calm = matchMedia('(prefers-reduced-motion:reduce)'), touch = matchMedia('(pointer:coarse)'), play = (el, frames, o) => { if (!calm.matches) el.animate(frames, { easing: 'cubic-bezier(.16,.9,.24,1)', ...o }); };

let box = null, $, api, view = null, engine = null, rules = null, coming = null, part = 0, failed = false; // view: camera, list, leave, or null when it's closed
let rows = [], last = null, asking = null, told = null, hint = '', undone = null;
const some = n => api.some(n, 'card'), count = () => rows.reduce((a, r) => a + r.n, 0);

// ── the cards on the list ── [{ id: the version, base: the ordinary one, by which it's found, file: where that is, n: copies, name, set, no, src, c, own, more: the version and all there are, once they're loaded }], the last one first
// They stay in the browser until they're added or taken out, whatever happens to the page.
const keep = () => { store.set(KEPT, JSON.stringify(rows.map(({ id, base, file, n, name, set, no, src }) => ({ id, base, file, n, name, set, no, src })))); };
function kept() { try { const l = JSON.parse(store.get(KEPT)); return Array.isArray(l) ? l.filter(r => /^[\w-]+$/.test(r?.id) && /^[\w-]+$/.test(r.base) && /^[\w-]+$/.test(r.file) && Number.isInteger(r.n) && r.n > 0 && ['name', 'set', 'no', 'src'].every(k => typeof r[k] === 'string') && /^https:/.test(r.src)) : []; } catch { return []; } }
// Its versions and today's price, from its set's file. A card that isn't in there any more goes.
const fill = async r => r.c ? r : r.coming ??= (async () => {
  try {
    const { cards } = await api.file(`data/sets/${r.file}.json`), base = cards.find(c => c.id === r.base); if (!base) { rows = rows.filter(x => x !== r); keep(); return r; }
    r.own = cards.filter(c => c.grp === base.grp).sort((a, b) => rank(a) - rank(b)); r.c = r.own.find(c => c.id === r.id); if (!r.c) { await prints(r); r.c = r.more.find(c => c.id === r.id) ?? base; r.id = r.c.id; }
  } catch (e) { console.warn(e); } finally { r.coming = null; draw(); } return r;
})();
const prints = async r => { r.more ??= await printsOf(api.file, r.file, r.own).catch(e => { console.warn(e); return null; }) ?? undefined; };
const pictureOf = r => address(r.c?.img ?? r.own?.find(c => c.img)?.img ?? r.src), money = r => r.c?.price == null ? '' : api.usd(r.c.price);
function add(i) {
  const k = engine.card(i); let r = rows.find(r => r.id === k.id); if (r) { r.n = Math.min(MANY, r.n + 1); rows.splice(rows.indexOf(r), 1); } else r = { id: k.id, base: k.id, file: k.file, n: 1, name: k.name, set: k.set, no: k.no, src: k.src };
  rows.unshift(r); keep(); last = r; asking = told = undone = null; hint = ''; fill(r); draw(); navigator.vibrate?.(30); say(`${r.name}, ${r.set}${r.n > 1 ? `, ${r.n} copies` : ''}`);
  play($('.sc-panel').firstChild, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 340 }); play($('.sc-pill'), [{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.3,.4,1)' });
}
// By hand, for a stack of the same card: the camera can't tell a second copy from the first one that still lies there
function more() { if (!last || last.n >= MANY) return; last.n++; keep(); draw(); navigator.vibrate?.(15); $('.sc-more')?.focus({ preventScroll: true }); say(`${last.name}, ${last.n} copies`); play($('.sc-one b i'), [{ opacity: .3, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220 }); play($('.sc-pill'), [{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 320 }); }
function take(r, n) { if (n > 0) r.n = Math.min(MANY, n); else { rows = rows.filter(x => x !== r); if (last === r) { last = null; rules?.forget(); } } keep(); draw(); }
function version(r, c) { r.c = c; r.id = c.id; const same = rows.find(x => x !== r && x.id === c.id); if (same) { r.n = Math.min(MANY, r.n + same.n); rows = rows.filter(x => x !== same); if (last === same) last = r; } keep(); draw(); }
// Into the collection, the way cards come in by their number.
async function save() {
  await Promise.all(rows.map(fill)); if (!rows.length || rows.some(r => !r.c)) return false; api.have.list(); api.wish.list(); copies();
  const list = rows.map(({ c, n }) => { const was = copiesOf(c); return { c, was, by: Math.min(n, MANY - was) }; }).filter(x => x.by), n = count(); undone = { ...enter(list, api), rows }; for (const s of new Set(rows.map(r => r.file).reverse())) addedFrom(s);
  rows = []; last = null; keep(); told = api.have.kept() ? `${some(n)} added` : 'This browser isn’t saving your cards. They’ll be gone when you close this page.'; say(told); api.changed(); return true;
}
function undo() { if (!undone) return; api.have.list(); takeBack(undone, api); rows = [...rows, ...undone.rows]; undone = told = null; last = rows[0]; keep(); api.changed(); draw(); say(`${some(count())} taken out again`); }

// ── what's on the screen ──
const say = t => { $('.sc-sr').textContent = t; }, put = (el, html) => { if (el.html !== html) { el.innerHTML = el.html = html; return true; } };
const img = src => `<img crossorigin="anonymous" src="${api.esc(src)}" alt="" draggable="false">`, where = r => `${api.esc(r.set)}${r.no ? ` · ${api.esc(r.no)}` : ''}`;
function draw() {
  const n = count(), pill = $('.sc-pill'), panel = $('.sc-panel'), live = mode === 'live', { esc } = api; pill.hidden = !n || view !== 'camera'; if (pill.textContent !== some(n)) pill.textContent = some(n); box.classList.toggle('asks', !!asking);
  const words = t => `<p class="sc-words">${esc(t)}</p>`, html = asking ? question() : told ? `<p class="sc-words">${esc(told)}${undone ? ' <button type="button" class="sc-link" data-do="undo">Undo</button>' : ''}</p>`
    : failed ? `<p class="sc-words">${esc(lost('This didn’t load.'))} <button type="button" class="sc-link" data-do="again">Try again</button></p>` : /wait|late/.test(mode) && !last ? '' : !engine ? words(`Loading ${Math.round(part * 100)} %`) : hint ? words(hint)
    : last ? `<button type="button" class="sc-one" data-do="list">${img(pictureOf(last))}<b><span>${esc(last.name)}</span>${last.n > 1 ? `<i> ×${last.n}</i>` : ''}</b><small><span>${esc(last.set)}</span>${last.no ? `<i> · ${esc(last.no)}</i>` : ''}</small><em>${money(last)}</em></button><button type="button" class="sc-more" data-do="more" aria-label="One more ${esc(last.name)}">+1</button>` : live ? words('Hold up a card') : '';
  panel.hidden = !html; put(panel, html); if (view === 'list') drawList(); if (view === 'leave') drawLeave(); if (box.open && !box.contains(document.activeElement)) box.focus({ preventScroll: true }); // what had it is gone; keys must not get to the page under this
}
// Which one? Cards of one name are told apart by their sets.
function question() {
  const l = asking.list.map(engine.card), one = l.every(c => c.name === l[0].name), { esc } = api;
  return `<h2>${asking.sure ? one ? `Which ${esc(l[0].name)}?` : 'Which one is it?' : l.length > 1 ? 'Is it one of these?' : 'Is it this one?'}</h2><div class="sc-choice">${l.map((c, n) => `<button type="button" data-pick="${n}" aria-label="${esc([c.name, c.set, c.no].filter(Boolean).join(', '))}">${img(address(c.src))}${one && asking.sure ? '' : `<b>${esc(c.name)}</b>`}<small>${esc(c.set)}</small><small>${esc(c.no)}</small></button>`).join('')}</div><button type="button" class="sc-link" data-do="none">None of these</button>`;
}
function ask(a) { asking = a; told = undone = null; hint = ''; hide(); draw(); $('.sc-choice').scrollLeft = 0; play($('.sc-panel'), [{ opacity: .3, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); say($('.sc-panel h2').textContent); navigator.vibrate?.([20, 60, 20]); }
function chose(n) { const { list } = asking, i = n === null ? null : list[n]; asking = null; rules.chose(i, list); if (i === null) draw(); else add(i); }

function drawList() {
  const n = count(), sum = rows.reduce((a, r) => a + (r.c?.price ?? 0) * r.n, 0), ul = $('.sc-list ul'); $('.sc-list h2').textContent = some(n); $('.sc-head span').textContent = sum ? api.usd(sum) : ''; const b = $('[data-do=save]'); b.hidden = !n; b.textContent = `Add ${some(n)}`;
  for (const li of [...ul.children]) if (!rows.some(r => r.el === li)) li.remove(); rows.forEach((r, i) => { drawRow(r); if (ul.children[i] !== r.el) ul.insertBefore(r.el, ul.children[i] ?? null); });
}
function drawRow(r) {
  const li = r.el ??= Object.assign(document.createElement('li'), { innerHTML: '<span class="sc-pic"></span><div class="sc-tx"></div><div class="sc-vers" role="group"></div><div class="sc-n" role="group"></div>' }), [pic, text, vers, num] = li.children, { esc } = api, all = [...r.own ?? [], ...r.more ?? []]; li.row = r;
  put(pic, img(pictureOf(r))); put(text, `<b>${esc(r.name)}</b><em>${money(r)}</em><small>${where(r)}</small>`);
  vers.hidden = all.length < 2; vers.classList.toggle('many', all.length > 4); vers.setAttribute('aria-label', `Version of ${r.name}`); if (put(vers, all.length > 1 ? all.map((c, i) => `<button type="button" data-v="${i}">${esc(label(c))}</button>`).join('') : '')) vers.scrollLeft = 0; [...vers.children].forEach((b, i) => b.setAttribute('aria-pressed', all[i] === r.c));
  num.setAttribute('aria-label', `Copies of ${r.name}`); if (!num.firstChild) num.innerHTML = `<button type="button" data-n="-1"></button><b></b><button type="button" data-n="1" aria-label="One more">${MORE}</button>`; put(num.firstChild, r.n > 1 ? LESS : BIN); num.firstChild.setAttribute('aria-label', r.n > 1 ? 'One less' : `Take ${r.name} out`); num.children[1].textContent = r.n;
}
function drawLeave() {
  const n = count(); put($('.sc-leave'), n ? `<h2>${n === 1 ? '1 card isn’t' : `${some(n)} aren’t`} added yet</h2><p class="sc-bad" role="alert" hidden></p><button type="button" class="sc-white" data-do="save">Add ${some(n)}</button><button type="button" class="sc-link" data-do="drop">Don’t add ${n === 1 ? 'it' : 'them'}</button>` : `<h2>${api.esc(told ?? '')}</h2>${undone ? '<button type="button" class="sc-link" data-do="undo">Undo</button>' : ''}`);
}
function to(v) {
  const was = view; view = v; box.dataset.view = v; $('.sc-list').hidden = v !== 'list'; $('.sc-leave').hidden = v !== 'leave'; $('.sc-cam').hidden = $('.sc-foot').hidden = v === 'leave'; $('.sc-x').hidden = v === 'leave'; for (const q of ['.sc-cam', '.sc-foot', '.sc-pill', '.sc-why', '[data-do=start]']) $(q).inert = v !== 'camera'; for (const t of stream?.getTracks() ?? []) t.enabled = v === 'camera'; $('.sc-bad').hidden = true; draw(); lay();
  if (v === 'list') { $('.sc-list ul').scrollTop = 0; play($('.sc-list'), [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 }); for (const r of [...rows]) fill(r).then(async () => { if (r.own && !r.more && rows.includes(r)) { await prints(r); if (view === 'list') draw(); } }); }
  (v === 'leave' && $('.sc-leave .sc-white') || box).focus({ preventScroll: true }); if (was === 'list' && v === 'camera') { empty = 0; if (mode === 'live') next(); }
}

// ── the camera ──
const live = () => !!navigator.mediaDevices?.getUserMedia, as = m => { mode = box.dataset.mode = m; }; let mode = 'wait', stream = null, turn = 0, frame = null, busy = false, quad = null, empty = 0, zoom = 0, awake = null, asked = 0, shown = false, trying = false; // mode: wait for the camera, late when it takes long, live, off, or photo. quad: the card's corners on the screen. asked: questions the browser hasn't answered yet. shown: the first picture is there. trying: one gave no picture, others are asked
// again: pressed while the browser hasn't answered yet. Some never show their question the first time (Firefox, opened from another app), so whichever is answered first counts, and what comes after it is switched off.
async function start(again) {
  const dark = again && (stream || trying); if (!again || dark) { turn++; stop(); as('wait'); quiet(); draw(); if (!live()) return off(''); } const me = turn, late = setTimeout(() => { if (me === turn && !stream && mode === 'wait') tell('Waiting for the camera'); }, 2500);
  let s; asked++; try { s = await navigator.mediaDevices.getUserMedia(dark ? WANT(1280, 720) : WANT(1920, 1080)); } catch (e) { console.warn(e); if (me === turn && view && !stream) off(WHY[e.name] ?? 'No camera here'); return; } finally { asked--; clearTimeout(late); }
  if (stream || !view || view === 'leave' || mode === 'photo' || !here()) { for (const t of s.getTracks()) t.stop(); if (!stream && !here() && mode === 'wait') tell('Waiting for the camera'); return; } // closed while the browser was still asking, or a photo came first
  stream = s; as('wait'); quiet(); wire(s); if (!await picture(s, 3500)) { if (stream !== s) return; s = await another(s, me); if (!s) return; }
  if (stream !== s) return; quiet(); as('live'); for (const t of s.getTracks()) t.enabled = view === 'camera'; rules?.forget(); empty = 0; draw(); lay(); next();
  try { awake = await navigator.wakeLock?.request('screen'); if (stream !== s) sleep(); } catch {}
}
const WANT = (w, h) => ({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: w }, height: { ideal: h } } });
function wire(s) {
  const video = $('video'), [t] = s.getVideoTracks(), began = Date.now(), set = t.getSettings?.() ?? {}; shown = false; t.addEventListener('ended', () => { if (stream !== s || trying) return; if (Date.now() - began > 3000) start(); else off('Another app is using the camera'); });
  try { if (t.getCapabilities?.().focusMode?.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); } catch {}
  $('.sc-view').classList.toggle('turned', !touch.matches && set.facingMode !== 'environment'); // as in a mirror, where the camera is above the screen
  video.muted = true; video.srcObject = s; video.play().catch(e => { console.warn(e); }); video.requestVideoFrameCallback?.(() => { if (stream === s) shown = true; });
}
// The picture itself says when it's there. play() isn't waited for: on some phones it never answers.
async function picture(s, ms) {
  const video = $('video'), began = Date.now(); let again = false;
  for (;; await rest(50)) { if (stream !== s) return false; if (!video.paused && video.videoWidth && (shown || video.readyState > 1)) return true; const at = Date.now() - began; if (at > ms || trying && s.getVideoTracks()[0].readyState === 'ended') return false; if (at > 1200 && !again) { again = true; video.srcObject = null; video.srcObject = s; video.play().catch(() => {}); } if (at > 2500 && mode === 'wait') tell('Waiting for the camera'); }
}
// Firefox on Android can hold on to a camera that was switched off under another tab or app. It says yes and stays black until the browser is restarted, but the phone's other cameras still work.
async function another(s, me) {
  const on = () => me === turn && view && view !== 'leave' && mode !== 'photo' && here(), used = s.getVideoTracks()[0].getSettings?.().deviceId, drop = s => { for (const t of s.getTracks()) t.stop(); }; trying = true; asked++; tell('Waiting for the camera');
  try {
    let ids = []; try { ids = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId && d.deviceId !== used && /back|rear|environment/i.test(d.label)).map(d => d.deviceId).slice(0, 3); } catch (e) { console.warn(e); }
    for (const id of ['', ...ids]) {
      if (me !== turn) return null; drop(s); $('video').srcObject = null; stream = null; await rest(500); if (!on()) return null; const want = WANT(1280, 720); if (id) { delete want.video.facingMode; want.video.deviceId = { exact: id }; }
      let n; try { n = await navigator.mediaDevices.getUserMedia(want); } catch (e) { console.warn(e); continue; } if (!on()) { drop(n); return null; }
      stream = s = n; wire(s); if (await picture(s, 2000)) return s; if (stream !== s) return null;
    }
    if (me === turn) { stop(); tell('No picture. Please restart your browser.'); } return null;
  } finally { asked--; if (me === turn) trying = false; else if (!stream && !asked && view === 'camera' && mode === 'wait' && here()) start(); } // hidden and back again meanwhile
}
const tell = why => { as('late'); $('[data-do=start]').hidden = false; words(why); }, here = () => !document.hidden || document.hasFocus();
const sleep = () => { awake?.release().catch(() => {}); awake = null; };
function stop() { trying = false; for (const t of stream?.getTracks() ?? []) t.stop(); stream = null; shown = false; const v = $('video'); if (v.srcObject) v.srcObject = null; sleep(); hide(); }
// No live picture: a photo for each card, with the phone's own camera or from the computer.
function off(why) { stop(); as('off'); quiet(); words(why); }
function words(why) { const b = $('[data-do=shoot]'); b.hidden = false; b.textContent = touch.matches ? 'Take a photo' : 'Choose a photo'; $('.sc-why').hidden = !why; $('.sc-why').textContent = why; draw(); if (why) say(why); }
function quiet() { for (const q of ['.sc-why', '[data-do=shoot]', '[data-do=start]']) $(q).hidden = true; }

// Where the card is held: in the middle of what's free, on a phone's width nearly all of it. In a low window the panel is beside it.
function lay() {
  const w = box.clientWidth, h = box.clientHeight, side = w > h && h < 521, left = side ? w - 332 : w, top = side ? 14 : 66, room = h - top - (side ? 14 : 108), fh = Math.min(room - 8, left * .78 * 88 / 63), fw = fh * 63 / 88, x = left / 2, y = top + room * (side ? .5 : .47); frame = { x, y, w: fw, h: fh, W: w, H: h };
  const f = $('.sc-frame').style; f.width = `${fw}px`; f.height = `${fh}px`; f.left = `${x - fw / 2}px`; f.top = `${y - fh / 2}px`; $('.sc-mark').setAttribute('viewBox', `0 0 ${w} ${h}`);
  const v = $('video'), vw = v.videoWidth, vh = v.videoHeight; if (!vw) return null; // Phones can't focus on what's very near, so the middle is shown larger and the card is held 20 cm or more away
  const k = Math.max(w / vw, h / vh) * (vh > vw ? 1.6 : 1.15); v.style.width = `${vw * k}px`; v.style.height = `${vh * k}px`; v.style.left = `${x - vw * k / 2}px`; v.style.top = `${y - vh * k / 2}px`; const X = Math.min(0, Math.max(w - vw * k, x - vw * k / 2)), Y = Math.min(0, Math.max(h - vh * k, y - vh * k / 2)); v.style.left = `${X}px`; v.style.top = `${Y}px`; return { k, X, Y };
}
const board = document.createElement('canvas'); board.width = VW; board.height = VH; const pen = board.getContext('2d', { willReadFrequently: true });
const rest = ms => new Promise(r => setTimeout(r, ms));
let going = 0; // one round at a time, whatever starts it
async function next() {
  const me = ++going, video = $('video'); while (me === going && mode === 'live' && view === 'camera') {
    let ms = 30; if (engine && here() && !asking?.sure && (shown || video.readyState > 1)) try { ms = await look(video); } catch (e) { console.warn(e); ms = 400; } else ms = 120; await rest(ms);
  }
}
async function look(video) {
  const p = lay(); if (!p || busy) return 60; busy = true;
  try {
    // Where the card was a moment ago, or else in the frame
    const q = quad, mid = q && [0, 1].map(j => q.reduce((a, c) => a + c[j] / 4, 0)), high = q ? Math.max(Math.hypot(q[0][0] - q[3][0], q[0][1] - q[3][1]), Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) * 88 / 63) : frame.h * ZOOMS[zoom % ZOOMS.length], H = high * (1 + 2 * PAD), W = H * VW / VH, x = (mid?.[0] ?? frame.x) - W / 2, y = (mid?.[1] ?? frame.y) - H / 2;
    pen.fillStyle = '#222'; pen.fillRect(0, 0, VW, VH); pen.drawImage(video, (x - p.X) / p.k, (y - p.Y) / p.k, W / p.k, H / p.k, 0, 0, VW, VH); const r = await engine.look({ data: pen.getImageData(0, 0, VW, VH).data, w: VW, h: VH }, rect(VW, VH)); if (mode !== 'live' || view !== 'camera' || asking?.sure) return 60;
    const at = r.q?.map(([a, b]) => [x + a / VW * W, y + b / VH * H]), [cx, cy] = at ? [0, 1].map(j => at.reduce((a, c) => a + c[j] / 4, 0)) : []; const seen = at && cx > 0 && cy > 0 && cx < frame.W && cy < frame.H; // what isn't on the screen isn't meant
    if (!seen) { zoom++; quad = null; if (++empty > 1) hide(); } else { empty = 0; show(at); if (r.state === 'unsure') { zoom++; quad = null; } else quad = at; } // an outline that led to nothing may be a wrong one
    react(seen ? r : { state: 'none', list: [] }); return seen ? rules.lying ? 220 : 20 : 60;
  } finally { busy = false; }
}
function react(r) {
  const did = rules.see(r, performance.now()); if (r.state !== 'none') box.classList.toggle('sure', r.state === 'sure' && !engine.energy(r.list[0].i) || !!rules.lying && r.state !== 'unsure');
  if (did?.add !== undefined) return add(did.add); if (did?.ask && (did.sure || !asking)) return ask({ list: did.ask, sure: did.sure }); const h = did?.hint && !asking ? 'Hold it still' : ''; if (h !== hint) { hint = h; draw(); } if (r.state !== 'none' && told && !rules.lying) { told = undone = null; draw(); }
}
// The outline: a little outside of the card, with round corners. It glides from one look to the next.
let line = null, goal = null, moving = 0;
function path(q) {
  const m = [0, 1].map(j => q.reduce((a, c) => a + c[j] / 4, 0)), out = Math.max(9, Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) * .035), o = q.map(([x, y]) => { const d = Math.hypot(x - m[0], y - m[1]) || 1, k = 1 + out / d; return [m[0] + (x - m[0]) * k, m[1] + (y - m[1]) * k]; }), f = n => n.toFixed(1), near = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(.4, out * 1.8 / d); return `${f(a[0] + (b[0] - a[0]) * k)} ${f(a[1] + (b[1] - a[1]) * k)}`; };
  return o.map((p, i) => `${i ? 'L' : 'M'}${near(p, o[(i + 3) % 4])}Q${f(p[0])} ${f(p[1])} ${near(p, o[(i + 1) % 4])}`).join('') + 'Z';
}
function trace() { const d = path(line); for (const p of $('.sc-mark').children) p.setAttribute('d', d); }
function show(q) {
  goal = q; if (!line || calm.matches) { line = q; trace(); } box.classList.add('seen'); if (moving) return;
  const step = () => { if (!line || !goal) { moving = 0; return; } let far = 0; line = line.map((p, i) => p.map((v, j) => { const d = goal[i][j] - v; far = Math.max(far, Math.abs(d)); return v + d * .3; })); trace(); moving = far > .3 ? requestAnimationFrame(step) : 0; }; moving = requestAnimationFrame(step);
}
function hide() { quad = line = goal = null; box.classList.remove('seen', 'sure'); }

// ── a photo ──
function shoot() { const f = $('input'); touch.matches ? f.setAttribute('capture', 'environment') : f.removeAttribute('capture'); f.click(); }
async function photo(blob) {
  const me = ++turn; stop(); as('photo'); quiet(); asking = told = undone = null; hint = ''; last = null; const b = $('[data-do=shoot]'); draw(); let p = null; try { p = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { console.warn(e); } if (me !== turn) return;
  const done = t => { b.hidden = false; b.textContent = t ? touch.matches ? 'Take a photo' : 'Choose a photo' : 'Next card'; if (t) { hint = t; draw(); say(t); } }; if (!p) return done('That’s not a picture');
  const k = Math.min(1, 1100 / Math.max(p.width, p.height)), c = $('canvas'), w = c.width = Math.round(p.width * k), h = c.height = Math.round(p.height * k), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(p, 0, 0, w, h); p.close(); hint = 'One moment…'; draw();
  await ready(); if (me !== turn || !engine) return b.hidden = me !== turn; const r = await engine.photo({ data: g.getImageData(0, 0, w, h).data, w, h }).catch(e => { console.warn(e); return { state: 'none', list: [] }; }); if (me !== turn) return; hint = '';
  const { offsetLeft: X, offsetTop: Y, offsetWidth: W, offsetHeight: H } = c, z = Math.min(W / w, H / h); if (r.q) { box.classList.toggle('sure', r.state === 'sure'); show(r.q.map(([x, y]) => [X + (W - w * z) / 2 + x * z, Y + (H - h * z) / 2 + y * z])); }
  rules.forget(); done(''); const l = r.list.map(x => x.i); if (!l.length) return done('No card found'); if (r.state === 'sure' && !engine.energy(l[0])) return add(l[0]);
  const q = goal; ask({ list: [...new Map([...l, ...engine.energy(l[0]) ? engine.twins(l[0]) : []].map(i => [engine.card(i).id, i])).values()].slice(0, 12), sure: r.state !== 'unsure' }); if (q) show(q);
}

// ── open and close ──
const ready = () => coming ??= load(p => { part = p; if (!engine && view) draw(); }).then(e => { engine = e; rules = watcher(e); }).catch(e => { console.warn(e); coming = null; failed = true; }).finally(() => { if (view) draw(); });
let mine = false, pressed = 0; const back = () => { if (performance.now() - pressed < 500) return; pressed = performance.now(); history.back(); }; // once for a press, whatever the browser makes of it
function build() {
  box = document.createElement('dialog'); box.id = 'scanner'; box.tabIndex = -1; box.setAttribute('aria-label', 'Scan cards'); box.innerHTML = HTML; document.body.append(box); $ = q => box.querySelector(q); ownSwipe($('.sc-cam'));
  box.addEventListener('click', e => {
    if (e.target === box && view === 'leave') return history.back(); const b = e.target.closest('button'); if (!b) return; const r = b.closest('li')?.row, d = b.dataset;
    if (d.pick) chose(+d.pick); else if (d.v) version(r, [...r.own, ...r.more ?? []][d.v]); else if (d.n) { const i = rows.indexOf(r); take(r, r.n + +d.n); if (!rows.includes(r)) rows.length ? (rows[i] ?? rows.at(-1)).el.querySelector('[data-n]').focus({ preventScroll: true }) : history.back(); }
    else if (d.do) ({ back, list: () => { if (!rows.length) return; history.pushState({ ...history.state, scan: 2 }, ''); to('list'); }, none: () => chose(null), start: () => start(true), more, shoot, undo, again: () => { failed = false; draw(); ready(); }, drop: () => { rows = []; keep(); history.back(); }, save: () => done(b) })[d.do]();
  });
  // Escape is Back, too. The browser may close the dialog on its own, too (Android's Back, pressed twice without a touch between): then the history follows.
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); back(); } }); box.addEventListener('cancel', e => { if (e.target !== box || !e.cancelable) return; e.preventDefault(); back(); }); box.addEventListener('close', () => { if (mine || !view) return; if (view === 'list') box.showModal(); back(); });
  $('input').addEventListener('change', e => { const [f] = e.target.files; e.target.value = ''; if (f) photo(f); });
  addEventListener('resize', () => { if (view === 'camera') { if (mode === 'live') hide(); lay(); } });
  document.addEventListener('visibilitychange', () => { if (view !== 'camera' && view !== 'list' || !['live', 'wait', 'late'].includes(mode)) return; if (document.hidden) { if (stream) { turn++; stop(); as('wait'); quiet(); } } else if (!stream && !asked) start(); }); // the browser's own question can hide the page, and its answer still counts
  addEventListener('popstate', () => { pressed = 0; const at = history.state?.scan ?? 0; if (!view) { if (at) history.go(at === 2 ? -2 : -1); return; } if (!at) view === 'leave' ? shut() : leave(); else if (at === 1 && view === 'list') to('camera'); else if (at === 2 && view === 'camera' && rows.length) to('list'); });
  navigator.permissions?.query({ name: 'camera' }).then(p => p.addEventListener('change', () => { if (view === 'camera' && mode === 'off' && p.state === 'granted') start(); })).catch(() => {}); // allowed after all
}
async function done(b) {
  b.disabled = true; const at = view, ok = await save(); b.disabled = false; if (!view) return; if (!ok) { const p = $(`.sc-${at} .sc-bad`); p.textContent = lost('The cards didn’t load. Please try again.'); p.hidden = false; return; }
  if (view === 'list') history.back(); else { draw(); const said = told; setTimeout(() => { if (view === 'leave' && told === said && !rows.length) history.back(); }, 5000); }
}
// Whoever leaves with cards on the list is asked. If that's closed too, they're still there the next time.
function leave() { turn++; stop(); as('wait'); quiet(); asking = null; if (!rows.length) return shut(); told = undone = null; if (!box.open) box.showModal(); history.pushState({ ...history.state, scan: 3 }, ''); to('leave'); }
function shut() { turn++; stop(); view = null; mine = true; if (box.open) box.close(); setTimeout(() => { mine = false; }); }

// api: file(address), some(n, one), usd, esc, have, wish, changed(), as in numbers.js
export function open(a) {
  api = a; if (!box) build(); if (view) return; rows = kept(); last = rows[0] ?? null; asking = told = undone = null; hint = ''; failed = false; rules?.forget(); if (last) fill(last);
  history.pushState({ ...history.state, scan: 1 }, ''); box.showModal(); as('wait'); to('camera'); play(box, [{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], { duration: 260 }); start(); ready();
}
