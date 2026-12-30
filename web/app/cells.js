// One hidden WebGL surface for several cards at once: each canvas has a place of its own on it, and everything is copied when all of them are drawn.
// Why: browsers may copy from such a surface later than they're told. Firefox on Android does (seen in a video of the display case, December 29, 2026): by then the next card was drawn over the last one, and for a moment a piece of a neighbor stood on the card. In a place of its own only the same card can follow, so whatever comes late is right, too.
// It also costs one copy of the surface for each picture on the screen instead of one for each card.
const GONE = 1500, WIDE = 2200, HIGH = 4096, EDGE = 2; // GONE: ms after which a place nobody uses is free again, counted from its last copy: the first card with a foil can take a slow device seconds. EDGE: pixels between two of them

// The surface's context has to be made with preserveDrawingBuffer. Its size is decided here.
export function cells(surface, wide = WIDE) {
  let places = [], jobs = null; surface.width = wide; surface.height = 1;
  // What's drawn goes to the canvases now.
  const run = () => { const l = jobs; jobs = null; if (l) for (const f of l) f(); };
  const later = f => { if (!jobs) { jobs = []; queueMicrotask(run); } jobs.push(f); };
  // A free piece of w by h: between two rows, in a row that's about as high, or in a new one.
  function room(w, h) {
    const rows = new Map(); for (const p of places) rows.set(p.y, [...rows.get(p.y) ?? [], p]); let end = 0;
    for (const [y, l] of [...rows].sort((a, b) => a[0] - b[0])) {
      if (y - end >= h + EDGE) break; const high = Math.max(...l.map(p => p.row)); end = y + high + EDGE; if (h > high || h < high * .4) continue;
      let x = 0; for (const p of l.sort((a, b) => a.x - b.x)) { if (p.x - x >= w + EDGE) break; x = p.x + p.w + EDGE; } if (x + w <= wide) return { x, y, row: high };
    }
    return { x: 0, y: end, row: h };
  }
  return {
    // Where canvas to, now w by h pixels, is drawn: x and y from the lower left, as WebGL counts. A canvas that changes its size gets another place, since its old picture may not have been copied yet.
    at(to, w, h) {
      const now = performance.now(); let p = places.find(p => p.to === to && p.w === w && p.h === h); if (p) { p.t = now; return p; }
      places = places.filter(p => p.due || now - p.t < GONE); let r = room(w, h);
      if (r.y + h > HIGH) { run(); places = []; r = room(w, h); }
      if (r.y + h > surface.height) { run(); surface.height = Math.min(HIGH, Math.max(r.y + h, Math.ceil((r.y + h) / 128) * 128)); } // a larger surface starts empty
      places.push(p = { to, w, h, t: now, ...r }); return p;
    },
    // Copies its place to the canvas, once everything is drawn. The canvas gets its size then, too: changing it empties it.
    copy(p) { p.due = true; later(() => { p.due = false; p.t = performance.now(); const { to, x, y, w, h } = p; if (to.width !== w || to.height !== h) { to.width = w; to.height = h; } const g = to.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(surface, x, surface.height - y - h, w, h, 0, 0, w, h); }); },
    later, // for whatever needs the copies
    run,
  };
}
