// "Make a video" for a flipbook: seven seconds, or faster or slower, upright, made in the browser from the cards' own pictures while one watches. Nothing leaves the device. face.js shows the button only where a browser can do this.
import { $, calm, esc } from './app/base.js';
import { at, film, flips, grown, long, paced, pinned, smooth, SPEEDS } from './faceplan.js';
import { drawCard } from './facepile.js';
import { drawSign, loadSign } from './sign.js';

const W = 720, H = 1280, EYES = { cx: 360, cy: 520, apart: 96 }, TYPES = ['video/mp4;codecs=avc1.64001F', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
let speed = 1; // stays for the next video
const taped = (cv, type) => new MediaRecorder(cv.captureStream(30), { ...(type && { mimeType: type }), videoBitsPerSecond: 9e6 });

// A browser's first recording can take four seconds to begin, and what's drawn before that is lost. One that's thrown away gets it over with while the pictures come.
let warm; const warmed = (cv, g, type) => warm ??= new Promise(done => { const tape = taped(cv, type), beat = setInterval(() => g.fillRect(0, 0, 1, 1), 33), end = () => { clearInterval(beat); clearTimeout(late); if (tape.state !== 'inactive') tape.stop(); done(); }, late = setTimeout(end, 9000); tape.addEventListener('start', end); tape.addEventListener('error', end); tape.start(); }).catch(() => {});

const NIGHT = '#080a10', sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };

// The film on a canvas of its own size. frame(p): card p, with parts for the way to the next. It only goes forward, so what lies below stays as it was drawn, a little darker with each card.
export function painter(g, cards, sign) {
  const under = sheet(), u = under.getContext('2d'), night = g.createLinearGradient(0, H * .66, 0, H); night.addColorStop(0, '#080a1000'); night.addColorStop(1, '#080a10f5'); let done = -1; const foot = sheet(); drawSign(foot.getContext('2d'), sign, W / 2, 1218, 34, 'center');
  const lay = (x, c, k = 1) => { const p = grown(c.e, pinned(c.e, EYES.cx, EYES.cy, EYES.apart), k); x.save(); x.translate(p.x, p.y); x.rotate(p.turn); drawCard(x, c.image, 0, 0, p.w); x.restore(); };
  const color = c => { const i = c.image, w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, t = document.createElement('canvas'); t.width = 9; t.height = 16; const s = t.getContext('2d'); s.imageSmoothingQuality = u.imageSmoothingQuality = 'high'; s.drawImage(i, w * .1, h * .12, w * .8, h * .36, 0, 0, 9, 16); u.drawImage(t, 0, 0, W, H); u.fillStyle = '#080a10a8'; u.fillRect(0, 0, W, H); };
  return p => {
    const k = Math.floor(p + 1e-6), next = smooth((p - k - .2) / .6); while (done < k) { done++; if (!done) color(cards[0]); else { u.fillStyle = '#06080d33'; u.fillRect(0, 0, W, H); } lay(u, cards[done]); }
    g.globalAlpha = 1; g.drawImage(under, 0, 0); if (next > 0 && cards[k + 1]) { g.fillStyle = `rgba(6,8,13,${.2 * next})`; g.fillRect(0, 0, W, H); g.globalAlpha = next; lay(g, cards[k + 1], 1 + .05 * (1 - next)); g.globalAlpha = 1; }
    g.fillStyle = night; g.fillRect(0, H * .66, W, H * .34); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = "800 124px Anybody,'Arial Black',sans-serif"; g.fillText(String(cards[Math.min(cards.length - 1, Math.round(k + next))].y), W / 2, 1150); g.drawImage(foot, 0, 1160, W, 120, 0, 1160, W, 120);
  };
}

// How light the parts of the picture are with each card: 4 across, 6 down, above the year.
function lightsOf(cards) {
  const c = document.createElement('canvas'), w = c.width = 36, h = c.height = 48, g = c.getContext('2d', { willReadFrequently: true }), k = w / W, bright = Array.from({ length: 256 }, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); g.imageSmoothingQuality = 'high';
  return cards.map(card => { const p = pinned(card.e, EYES.cx * k, EYES.cy * k, EYES.apart * k); g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); g.save(); g.translate(p.x, p.y); g.rotate(p.turn); drawCard(g, card.image, 0, 0, p.w); g.restore(); const d = g.getImageData(0, 0, w, h).data, out = Array(24).fill(0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; out[Math.floor(y / 8) * 4 + Math.floor(x / 9)] += (.2126 * bright[d[i]] + .7152 * bright[d[i + 1]] + .0722 * bright[d[i + 2]]) / 72; } return out; });
}

// → resolves when the window is closed. list: the cards of the film; picture(card) → its large picture.
export async function start({ host, name, slug, list, picture }) {
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)), box = document.createElement('dialog'); box.className = 'f-video'; box.setAttribute('aria-label', `A video of ${name}`);
  box.innerHTML = `<button type="button" class="f-x" aria-label="Close"></button><div class="f-screen"></div><div class="f-made"><p role="status">Getting the cards</p><label class="f-speed"><span>Speed</span><input type="range" min="0" max="${SPEEDS.length - 1}" step="1" value="${SPEEDS.indexOf(speed)}"><output></output></label><div class="f-do"><i><b></b></i></div></div>`; host.append(box); box.showModal();
  // It has a step of its own in the browser's history, so the phone's Back closes it.
  let added = false; try { history.pushState({ ...history.state, film: true }, ''); added = true; } catch {} const popped = () => { if (!history.state?.film) { added = false; box.close(); } }; addEventListener('popstate', popped);
  let over = false, url = null, rec = null, count = film(list.length).list.length, turns = []; const shut = new Promise(done => box.addEventListener('close', done, { once: true })), say = $('.f-made p', box), acts = $('.f-do', box), far = x => { const b = $('b', acts); if (b) b.style.transform = `scaleX(${x})`; }, set = $('.f-speed input', box), said = () => { const v = SPEEDS[+set.value], { holds, step } = paced(film(count).holds, v, turns), s = Math.round(long(holds, step) / 500) / 2; $('.f-speed output', box).textContent = `${s} s`; set.setAttribute('aria-valuetext', `${s} seconds`); set.style.setProperty('--at', `${set.value / (SPEEDS.length - 1) * 100}%`); return v; }; said(); let again = null, soon;
  // A new speed is a new video: it's recorded again, and what one sees meanwhile is the film at that speed.
  set.addEventListener('input', () => { said(); clearTimeout(soon); soon = setTimeout(() => { const v = said(); if (v === speed) return; speed = v; again?.(); }, 350); });
  $('.f-x', box).addEventListener('click', () => box.close()); shut.then(() => { removeEventListener('popstate', popped); if (added && history.state?.film) history.back(); over = true; clearTimeout(soon); if (rec && rec.state !== 'inactive') rec.stop(); if (url) URL.revokeObjectURL(url); box.remove(); });
  const failed = e => { if (over) return; console.error(e); say.textContent = 'That didn’t work. Please try again.'; acts.textContent = ''; }; make().catch(failed); await shut;

  async function make() {
    // The cards it takes, with their pictures. One that doesn't come is left out.
    const cv = sheet(), g = cv.getContext('2d', { alpha: false }); g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); $('.f-screen', box).append(cv); const ready = warmed(cv, g, type); let n = 0, sign; const some = film(list.length, list.map(c => c.y)).list.map(i => list[i]), queue = [...some.entries()], got = [];
    await Promise.all([document.fonts?.load("800 124px Anybody", '1999').catch(() => {}), loadSign().then(s => { sign = s; }), ...Array.from({ length: 4 }, async () => { while (queue.length && !over) { const [i, c] = queue.shift(), image = await picture(c); if (image) got[i] = { ...c, image }; far(++n / some.length); } })]); if (over) return;
    const cards = got.filter(Boolean); if (cards.length < 2) throw new Error('no pictures'); count = cards.length; try { turns = flips(lightsOf(cards)); } catch (e) { console.warn(e); turns = cards.map(() => Array(24).fill(true)); } said(); let run = 0; again = () => record(++run).catch(failed); await ready; if (over || run) return; await record(0);

    async function record(mine) {
      const old = () => over || mine !== run; while (document.hidden) { await new Promise(r => document.addEventListener('visibilitychange', r, { once: true })); if (old()) return; } if (rec && rec.state !== 'inactive') rec.stop(); if (url) { URL.revokeObjectURL(url); url = null; } const shown = $('.f-screen', box).firstElementChild; if (shown !== cv) shown.replaceWith(cv); if (!$('b', acts)) acts.innerHTML = '<i><b></b></i>'; far(0);
      const { holds, step } = paced(film(cards.length).holds, speed, turns), total = long(holds, step), frame = painter(g, cards, sign), parts = []; frame(0);
      const tape = rec = taped(cv, type); let rolls = false, broken = false; tape.onstart = () => { rolls = true; }; tape.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; const ended = new Promise((ok, no) => { tape.onstop = ok; tape.onerror = e => { broken = true; no(e.error ?? new Error('recording')); }; });
      say.textContent = `Recording ${cards.length} cards`; tape.start();
      // By the clock, not by the frame. The first card stays until the recording really runs. In a tab nobody sees, both stop until it's seen again.
      await new Promise(done => { let t = 0, last = 0, idle = 0; const next = now => { if (old() || broken) return done(); const d = last ? now - last : 0; last = now; if (d < 400) { t += d; if (!rolls && (idle += d) < 9000) t = Math.min(t, holds[0]); } if (t >= total) return done(); far(t / total); frame(at(holds, t, step)); requestAnimationFrame(next); }; const hide = () => { if (old() || tape.state === 'inactive') { document.removeEventListener('visibilitychange', hide); return; } if (document.hidden) tape.pause(); else tape.resume(); }; document.addEventListener('visibilitychange', hide); requestAnimationFrame(next); });
      if (tape.state !== 'inactive') tape.stop(); await ended; if (old()) return; const kind = (tape.mimeType || type || 'video/webm').split(';')[0], file = new File(parts, `${slug}-${cards[0].y}-${cards.at(-1).y}.${kind.includes('mp4') ? 'mp4' : 'webm'}`, { type: kind }); if (!file.size) throw new Error('an empty video'); url = URL.createObjectURL(file);
      const v = document.createElement('video'); Object.assign(v, { src: url, muted: true, loop: true, playsInline: true, controls: true, autoplay: !calm.matches }); v.addEventListener('loadedmetadata', () => { if (!old() && isFinite(v.duration) && SPEEDS[+set.value] === speed) $('.f-speed output', box).textContent = `${Math.round(v.duration * 2) / 2} s`; }); // what it really is: too slow a machine takes longer than planned
      v.setAttribute('aria-label', `${name}, ${cards[0].y} to ${cards.at(-1).y}`); cv.replaceWith(v);
      const send = navigator.canShare?.({ files: [file] }); say.textContent = `${name}, ${cards[0].y} to ${cards.at(-1).y}`; acts.innerHTML = `${send ? '<button type="button" class="f-soft f-white f-send">Share</button>' : ''}<a class="f-soft${send ? '' : ' f-white'} f-save" download="${esc(file.name)}" href="${url}">Save it</a>`;
      $('.f-send', box)?.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => {})); if (document.activeElement !== set) $('.f-white', acts).focus({ preventScroll: true });
    }
  }
}
