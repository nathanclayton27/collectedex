// The camera, for the code on the other one's screen. Loaded when someone presses "Scan their code" (trade.js). The picture stays on the phone: the code is read right here.
import { lazy } from './get.js';
import { $ } from './app/base.js';
import { another, drop, here, picture, want } from './camera.js';

const WHY = { NotAllowedError: 'This page isn’t allowed to use the camera. You can change that in your browser’s settings, or ask for the link instead.', NotFoundError: 'There’s no camera here. Ask for the link instead.', NotReadableError: 'Another app is using the camera. Close it and try again, or ask for the link instead.' };
// What the browser can do itself is faster. Those that can't, Safari among them, get our own reader.
async function reader() {
  try { if ('BarcodeDetector' in globalThis && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); return async canvas => (await d.detect(canvas))[0]?.rawValue ?? null; } } catch {}
  const { read } = await lazy(() => import('./swapread.js')); return async (canvas, g) => read(g.getImageData(0, 0, canvas.width, canvas.height));
}

// box: the dialog. enter(box) opens it. good(text): whether that's a trade. found(text): it was, and the camera is off again.
export async function scan({ box, enter, good, found }) {
  box.innerHTML = '<button type="button" class="x" aria-label="Close"></button><div class="sheet"><div class="lens"><video playsinline muted autoplay></video></div><p role="status">Hold the code on the other screen in front of the camera.</p></div>';
  const video = $('video', box), say = t => { const p = $('p', box); if (p && p.textContent !== t) p.textContent = t; }; let on = true, stream = null, turn = 0, asked = 0; const off = () => { turn++; drop(stream); stream = null; if (video.isConnected) video.srcObject = null; }, stop = () => { on = false; off(); document.removeEventListener('visibilitychange', seen); }, fail = t => { off(); $('.lens', box).hidden = true; say(t); };
  // Off while the page is hidden. The browser's own question can hide it, too, and its answer still counts.
  const seen = () => { if (document.hidden) { if (stream) off(); } else if (!stream && !asked && !$('.lens', box).hidden) begin(); };
  async function begin() {
    const me = ++turn, still = () => on && me === turn && here(); let s; asked++;
    try {
      try { s = await navigator.mediaDevices.getUserMedia(want(1280, 1280)); } catch (e) { console.warn(e); if (on) fail(WHY[e.name] ?? 'The camera doesn’t work here. Ask for the link instead.'); return; }
      if (!on || !here()) return drop(s); stream = s; // closed or hidden while the browser was still asking
      if (await picture(video, s, 3500, () => stream === s) || stream !== s || await another(video, s, still, n => { stream = n; }) || !still()) return; fail('No picture from the camera. Restart your browser, or ask for the link instead.');
    } finally { asked--; if (on && !stream && !asked && here() && !$('.lens', box).hidden && me !== turn) begin(); }
  }
  box.addEventListener('close', stop, { once: true }); box.onclick = e => { if (e.target.closest('.x')) box.close(); }; enter(box); document.addEventListener('visibilitychange', seen); begin();
  let look; try { look = await reader(); } catch (e) { console.warn(e); stop(); return fail('Reading codes didn’t load. Ask for the link instead.'); }
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d', { willReadFrequently: true });
  while (on) {
    const w = video.videoWidth, h = video.videoHeight, a = stream && video.readyState > 1 ? Math.min(w, h) : 0; let text = null;
    if (a) { canvas.width = canvas.height = Math.min(a, 720); g.drawImage(video, (w - a) / 2, (h - a) / 2, a, a, 0, 0, canvas.width, canvas.height); text = await look(canvas, g).catch(() => null); }
    if (!on) return; if (text && good(text)) { stop(); box.addEventListener('close', () => found(text), { once: true }); return box.close(); } if (text) say('That’s a code for something else. Look for the one on the trade page.');
    await new Promise(r => setTimeout(r, 120));
  }
}
