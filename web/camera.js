// The camera on the back, for cards (scan.js) and for the codes of a trade (swapscan.js). Whoever uses it lets go of it when the page is hidden: a phone switches it off then, and Firefox would hand on the dead one to the next page that asks.
const rest = ms => new Promise(r => setTimeout(r, ms));
export const want = (w, h) => ({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: w }, height: { ideal: h } } });
export const drop = s => { for (const t of s?.getTracks() ?? []) t.stop(); };
export const here = () => !document.hidden || document.hasFocus(); // some say they're hidden while somebody looks at them

// Shows it, and says whether its picture comes in time. on(): whether it's still wanted. late(): called when it takes long. The picture itself says when it's there; play() isn't waited for, on some phones it never answers.
export async function picture(video, s, ms, on, late) {
  const began = Date.now(), run = () => { video.srcObject = s; video.play().catch(e => { console.warn(e); }); }; let shown = false, again = false; video.muted = true; run(); video.requestVideoFrameCallback?.(() => { if (video.srcObject === s) shown = true; });
  for (;; await rest(50)) { if (!on()) return false; if (!video.paused && video.videoWidth && (shown || video.readyState > 1)) return true; const at = Date.now() - began; if (at > ms) return false; if (at > 1200 && !again) { again = true; video.srcObject = null; run(); } if (at > 2500 && late) { late(); late = null; } }
}

// s gave no picture. Firefox on Android can hold on to a camera that was switched off under another tab or app: it says yes and stays black until the browser is restarted, but the phone's other cameras still work.
// So it's let go and asked again, then the others on the back get their turn. use(stream or null): what's on now. The one with a picture, or null.
export async function another(video, s, on, use) {
  const used = s.getVideoTracks()[0]?.getSettings?.().deviceId; let ids = []; try { ids = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId && d.deviceId !== used && /back|rear|environment/i.test(d.label)).map(d => d.deviceId).slice(0, 3); } catch (e) { console.warn(e); }
  for (const id of ['', ...ids]) {
    if (!on()) return null; drop(s); video.srcObject = null; use(null); await rest(500); if (!on()) return null; const w = want(1280, 720); if (id) { delete w.video.facingMode; w.video.deviceId = { exact: id }; }
    let n; try { n = await navigator.mediaDevices.getUserMedia(w); } catch (e) { console.warn(e); continue; } if (!on()) { drop(n); return null; }
    use(s = n); if (await picture(video, n, 2000, () => on() && n.getVideoTracks()[0]?.readyState !== 'ended')) return n;
  }
  if (on()) { drop(s); video.srcObject = null; use(null); } return null;
}
