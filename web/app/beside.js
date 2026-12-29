// three.js asks how a program came out as soon as it has begun it, and the whole page waits for the answer: a tenth of a second or two for each pattern of foil. Here they're made beside the page instead
// (KHR_parallel_shader_compile). First three.js goes through the motions with nothing behind them, which gives the texts; when a program is done, it goes through them again and gets the finished one.
const DONE = 0x91B1, LINKED = 0x8B82, nothing = () => {}; // COMPLETION_STATUS_KHR, LINK_STATUS
const NONE = { createShader: type => ({ type }), shaderSource: nothing, compileShader: nothing, attachShader: nothing, bindAttribLocation: nothing, linkProgram: nothing, deleteShader: nothing };

export function beside(T, gl, cam) {
  const raw = gl.getContext(), quick = !!raw.getExtension('KHR_parallel_shader_compile'), open = new Map(); if (quick) gl.debug.checkShaderErrors = false; // poll() asks, when it's there
  const acting = (parts, f) => { Object.assign(raw, parts); try { return f(); } finally { for (const k in parts) delete raw[k]; } }, compile = o => { const s = new T.Scene(); s.add(o); gl.compile(s, cam); s.remove(o); };
  const textsOf = o => { const l = []; acting({ ...NONE, createProgram: () => { l.push([]); return {}; }, shaderSource: (s, text) => l.at(-1).push([s.type, text]), getProgramParameter: () => 0, deleteProgram: nothing }, () => { compile(o); o.traverse(m => m.material?.dispose()); }); return l; };
  const start = texts => { const p = raw.createProgram(); for (const [type, text] of texts) { const s = raw.createShader(type); raw.shaderSource(s, text); raw.compileShader(s); raw.attachShader(p, s); raw.deleteShader(s); } raw.linkProgram(p); return p; };
  return {
    get open() { return open.size; }, has: id => open.has(id), forget() { open.clear(); },
    // Everything that o, a mesh or a group that's nowhere yet, needs to be drawn. then(fine) comes with one of the next calls of poll(), or at once in a browser that can't do it beside the page.
    build(id, o, then) { if (open.has(id)) return; if (!quick) { compile(o); then(true); return; } open.set(id, { o, then, made: textsOf(o).map(start), end: performance.now() + 8000 }); },
    // Takes in one that's done, if there is one. Whoever builds has to call this now and then, but not while something moves.
    poll() {
      for (const [id, { o, then, made, end }] of open) {
        if (performance.now() < end && !made.every(p => raw.getProgramParameter(p, DONE))) continue;
        open.delete(id); const bad = made.find(p => !raw.getProgramParameter(p, LINKED)); if (bad) { if (!raw.isContextLost()) console.warn('A pattern without 3D:', raw.getProgramInfoLog(bad)); made.forEach(p => raw.deleteProgram(p)); then(false); return true; }
        const left = [...made]; acting({ ...NONE, createProgram: () => left.shift() }, () => compile(o)); left.forEach(p => raw.deleteProgram(p)); then(true); return true;
      }
      return false;
    },
    async settled() { while (open.size) if (!this.poll()) await new Promise(r => setTimeout(r, 12)); },
  };
}
