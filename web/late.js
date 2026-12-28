// When a picture counts as late. Its host can be slow, and then the same picture at another host is worth asking for. Or the line is, and then a second copy only makes everything slower.
// So a picture gets a moment (LATE), and the time this line needs for all that's on its way. Every false alarm, a picture that did come after its copy was asked for, makes the moment longer.
export const LATE = 900, MOST = 6000;
// Roughly how many KB a picture has, by its address.
export const heft = url => /^(data|blob|paper):/.test(url) ? 0 : /_hires\.|\/large(#|$)/.test(url) ? 400 : /\/high\./.test(url) ? 110 : /\/low\./.test(url) ? 22 : /\.png(#|$)/.test(url) ? 190 : 50;
// KB per ms, from how the page's own files came: only the time in which something was arriving counts. 0: too little has come to say, or it was all in the cache.
export function lineSpeed(files) {
  const l = files.filter(f => f.transferSize > 300 && f.responseEnd > f.responseStart).sort((a, b) => a.responseStart - b.responseStart), kb = l.reduce((a, f) => a + f.transferSize / 1024, 0); if (kb < 60) return 0;
  let time = 0, to = 0; for (const f of l) { time += Math.max(0, f.responseEnd - Math.max(to, f.responseStart)); to = Math.max(to, f.responseEnd); }
  return kb / Math.max(time, 1);
}
export const patience = ({ kb, speed, alarms = 0 }) => Math.min(MOST, LATE * (1 + Math.min(alarms, 4)) + (speed ? 1.5 * kb / speed : 0));
// The pictures that scripts asked for and that are on their way, and how often the other address was asked for nothing.
export const coming = new Set(); let alarms = 0, speed = 0;
export const alarm = () => { alarms++; };
const line = () => speed ||= lineSpeed(performance.getEntriesByType('resource').filter(e => e.name.startsWith(location.origin))) || (navigator.connection?.downlink ?? 0) / 8;
// How long a picture may take right now, in ms.
export function lateAfter() { const l = new Set(coming); for (const i of document.images) if (!i.complete && i.loading !== 'lazy' && i.src) l.add(i.src); let kb = 0; for (const u of l) kb += heft(u); return patience({ kb, speed: line(), alarms }); }
