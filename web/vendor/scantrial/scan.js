// Trial: cards by camera. Nothing leaves the phone; only the pictures of likely cards are fetched, from the same places as on the site.
import { load } from './engine.js';
import { rect, straighten } from './geom.js';
const $ = s => document.querySelector(s), cam = $('#cam'), video = $('#video'), still = $('#still'), frame = $('#frame'), mark = $('#mark'), edge = $('#edge'), found = $('#found'), list = $('#list');
const say = t => { if ($('#say').textContent !== t) $('#say').textContent = t; }, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const VW = 720, VH = 1008, pad = .13; // what's looked at: the frame and a little around it
let engine, stream, busy = false, stopped = false, now = null, times = 0, gone = 9, photo = false; const scanned = [];
// Without https a browser gives no live picture. Then each card is photographed with the phone's camera app.
const LIVE = !!navigator.mediaDevices?.getUserMedia; if (!LIVE) { $('#start').textContent = 'Take a photo'; $('#again').textContent = 'Next card'; }
const shoot = () => { const f = $('#file'); f.setAttribute('capture', 'environment'); f.click(); };
export const state = { ms: [], last: null };

// ---- the camera
function lay() { // sizes of the frame and of the picture under it
  const w = cam.clientWidth, h = cam.clientHeight, fh = Math.min(h - 78, (w - 56) * 88 / 63), fw = fh * 63 / 88; frame.style.width = fw + 'px'; frame.style.height = fh + 'px'; mark.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null;
  // Phones can't focus on what's very near, so the middle is shown larger and the card is held 20 cm or more away
  const near = vh > vw ? 1.6 : 1.15, k = Math.max(w / vw, h / vh) * near; video.style.width = vw * k + 'px'; video.style.height = vh * k + 'px';
  const x = w / 2 - fw / 2, y = h / 2 - 14 - fh / 2, X = x - fw * pad, Y = y - fh * pad, W = fw * (1 + 2 * pad), H = fh * (1 + 2 * pad);
  return { sx: (X - w / 2) / k + vw / 2, sy: (Y - h / 2) / k + vh / 2, sw: W / k, sh: H / k, X, Y, W, H };
}
let turn = 0;
async function start() {
  $('#start').hidden = true; $('#again').hidden = true; still.hidden = true; video.hidden = false; photo = false; cam.classList.remove('photo', 'off', 'seen', 'sure');
  if (!LIVE) { off(''); return; }
  const me = ++turn, late = setTimeout(() => { if (me === turn && !stream && !photo) off('Waiting for the camera'); }, 2500); let got;
  try { got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); }
  catch (e) { if (me === turn && !photo) off(e.name === 'NotAllowedError' ? 'The camera is blocked' : 'No camera here'); return; } finally { clearTimeout(late); }
  if (stream || photo) { got.getTracks().forEach(t => t.stop()); return; } /* both questions were answered, or a photo came first */ stream = got; $('#start').hidden = true; cam.classList.remove('off'); say(engine ? 'Hold a card in the frame' : 'Loading');
  const t = stream.getVideoTracks()[0]; try { if (t.getCapabilities?.().focusMode?.includes('continuous')) await t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch {}
  video.srcObject = stream; await video.play().catch(() => {}); lay(); stopped = false; next();
}
function off(text) { stopped = true; cam.classList.add('off'); say(text); $('#start').hidden = false; }
function stop() { stopped = true; stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; }
const board = new OffscreenCanvas(VW, VH), pen = board.getContext('2d', { willReadFrequently: true });
const bytes = (c, w, h) => { const d = c.getImageData(0, 0, w, h).data, o = new Uint8ClampedArray(w * h * 3); for (let i = 0, j = 0; j < o.length; i += 4, j += 3) { o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; } return { data: o, w, h }; };
const next = () => { if (stopped) return; const f = () => look().catch(e => { console.error(e); }).finally(() => setTimeout(next, 30)); video.requestVideoFrameCallback ? video.requestVideoFrameCallback(f) : requestAnimationFrame(f); };

async function look() {
  if (!engine || busy || document.hidden || stopped) return; const p = lay(); if (!p) return; busy = true; const t0 = performance.now();
  try {
    pen.drawImage(video, p.sx, p.sy, p.sw, p.sh, 0, 0, VW, VH); const pic = bytes(pen, VW, VH), r = await engine.look(pic, rect(VW, VH)); state.ms.push(Math.round(performance.now() - t0)); state.last = r; if (stopped) return;
    show(r.q, p); react(r);
  } finally { busy = false; }
}
function show(q, p) { cam.classList.toggle('seen', !!q); if (q) edge.setAttribute('points', q.map(([x, y]) => `${(p.X + x / VW * p.W).toFixed(1)},${(p.Y + y / VH * p.H).toFixed(1)}`).join(' ')); }

// ---- what to do with an answer: the same one twice in a row counts, one alone doesn't
let wait = null, doubt = 0;
function react(r) {
  cam.classList.toggle('sure', r.state === 'sure');
  if (r.state === 'none') { gone++; wait = null; doubt = 0; if (gone > 2) { now = null; say('Hold a card in the frame'); } return; }
  if (r.state === 'unsure') { wait = null; doubt++; say(doubt > 6 ? 'Try less glare, or closer' : 'Hold still'); if (doubt >= 8 && r.list.length && !(now && gone < 3)) { doubt = 0; ask(r, 'Is it one of these?'); } return; }
  const id = r.list[0].i; doubt = 0; if (now && gone < 3 && (engine.equal(now.i, id) || now.asked?.includes(id)) && !(now.asked && !now.picked && r.state === 'sure')) { gone = 0; say(engine.name(id)); return; }
  if (wait?.key !== r.key) { wait = { key: r.key }; say('Hold still'); return; }
  wait = null; gone = 0; if (r.state === 'which') { now = { i: id, asked: r.list.map(x => x.i) }; ask(r, 'Which one is it?'); say(engine.name(id)); return; }
  now = { i: id }; add(id, r); say(engine.name(id)); navigator.vibrate?.(30);
}
const line = i => { const c = engine.card(i); return `${c.set} · ${c.no || 'no number'}`; };
const pictureOf = i => { const m = new Image(); m.alt = ''; m.src = engine.small(i); m.decoding = 'async'; return m; };
function fresh() { found.hidden = false; found.replaceChildren(); found.classList.remove('new'); void found.offsetWidth; found.classList.add('new'); }
function ask(r, text) {
  const l = r.list.filter((x, n, a) => a.findIndex(y => engine.equal(x.i, y.i)) === n).slice(0, 4), alike = l.length > 1 && l.every(x => engine.name(x.i) === engine.name(l[0].i)); fresh(); found.append(el('p', 'ask', alike ? `Which ${engine.name(l[0].i)}?` : text)); const row = el('div', 'pick'); for (const x of l) { const b = el('button'); b.type = 'button'; b.append(pictureOf(x.i)); if (alike) b.append(el('b', '', engine.card(x.i).set), el('span', '', engine.card(x.i).no)); else b.append(el('b', '', engine.name(x.i)), el('span', '', line(x.i))); b.onclick = () => { /* somebody chose: the camera doesn't argue as long as this card lies there */ now = { i: x.i, picked: true, asked: [...l.map(y => y.i), ...(now ? [now.i, ...(now.asked ?? [])] : [])] }; gone = 0; add(x.i, r); }; row.append(b); } found.append(row);
  const n = el('button', 'none', 'None of these'); n.type = 'button'; n.onclick = () => { found.hidden = true; }; found.append(n);
}
function add(i, r) { let s = scanned.find(x => engine.equal(x.i, i)); if (s) { s.n++; scanned.splice(scanned.indexOf(s), 1); } else s = { i, n: 1, way: null, others: r.list.filter(x => !engine.equal(x.i, i) && (x.score ?? 1) > .2).slice(0, 3) }; scanned.unshift(s); card(s); draw(); }
function card(s) {
  fresh(); const one = el('div', 'one'), t = el('div'), c = engine.card(s.i); t.append(el('b', '', engine.name(s.i)), el('span', '', line(s.i))); if (c.v.length > 1) { const w = el('div', 'ways'); for (const v of c.v) { const b = el('button', '', v); b.type = 'button'; b.setAttribute('aria-pressed', v === s.way); b.onclick = () => { s.way = v; w.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; w.append(b); } t.append(w); }
  one.append(pictureOf(s.i), t); found.append(one); if (s.others?.length) { const o = el('button', 'other', 'Not this one'); o.type = 'button'; o.onclick = () => { drop(s); ask({ list: s.others }, 'Which one is it?'); }; found.append(o); }
}
function drop(s) { s.n > 1 ? s.n-- : scanned.splice(scanned.indexOf(s), 1); draw(); }
function draw() {
  list.hidden = !scanned.length; $('#count').textContent = scanned.reduce((a, s) => a + s.n, 0); list.querySelector('ul').replaceChildren(...scanned.map(s => { const l = el('li'), t = el('div'), x = el('button', '', '×'); t.append(el('b', '', engine.name(s.i) + (s.n > 1 ? ` × ${s.n}` : '')), el('span', '', line(s.i) + (s.way ? ` · ${s.way}` : ''))); x.type = 'button'; x.setAttribute('aria-label', `Remove ${engine.name(s.i)}`); x.onclick = () => { drop(s); found.hidden = true; }; l.append(pictureOf(s.i), t, x); return l; }));
}

// ---- a photo instead
$('#photo').onclick = () => { $('#file').removeAttribute('capture'); $('#file').click(); };
$('#file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await fromPhoto(f); };
export async function fromPhoto(blob) {
  stop(); photo = true; cam.classList.remove('off', 'seen', 'sure'); cam.classList.add('photo'); $('#start').hidden = true; $('#again').hidden = false; video.hidden = true; found.hidden = true; say('Looking'); let b; try { b = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch { say('This file is no picture'); return null; }
  const k = Math.min(1, 1100 / Math.max(b.width, b.height)), w = Math.round(b.width * k), h = Math.round(b.height * k); still.width = w; still.height = h; still.hidden = false; const c = still.getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0, w, h); await new Promise(r => setTimeout(r, 30));
  while (!engine) await new Promise(r => setTimeout(r, 100)); const t0 = performance.now(), r = await engine.photo(bytes(c, w, h)); state.ms.push(Math.round(performance.now() - t0)); state.last = r;
  const W = cam.clientWidth, H = cam.clientHeight, z = Math.min(W / w, H / h), X = (W - w * z) / 2, Y = (H - h * z) / 2; mark.setAttribute('viewBox', `0 0 ${W} ${H}`); cam.classList.toggle('seen', !!r.q); cam.classList.toggle('sure', r.state === 'sure'); if (r.q) edge.setAttribute('points', r.q.map(([x, y]) => `${(X + x * z).toFixed(1)},${(Y + y * z).toFixed(1)}`).join(' '));
  if (r.state === 'sure') { say(engine.name(r.list[0].i)); add(r.list[0].i, r); } else if (r.state === 'which') { say(engine.name(r.list[0].i)); ask(r, 'Which one is it?'); } else if (r.list.length) { say('Not sure'); ask(r, 'Is it one of these?'); } else say('No card found'); return r;
}
$('#start').onclick = $('#again').onclick = LIVE ? start : shoot; addEventListener('resize', lay); document.addEventListener('visibilitychange', () => { if (!document.hidden && !stopped && stream) video.play().catch(() => {}); });
say('Loading'); lay(); const ready = load(p => { if (p < 1 && !photo && (!stopped || !LIVE)) say(`Loading ${Math.round(p * 100)} %`); }).then(e => { engine = e; if (!photo && stream) say('Hold a card in the frame'); else if (!photo && $('#start').hidden && LIVE) say('Waiting for the camera'); if (!LIVE && !photo) say(''); return e; }).catch(e => { console.error(e); stopped = true; say('This browser can’t do it'); throw e; });
export { ready, scanned }; start(); globalThis.scan = { state, scanned, fromPhoto, ready, lay };
