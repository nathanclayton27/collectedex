// The light on the covers: one hidden WebGL surface for the whole shelf. What it draws is copied to the cover's own canvas. begin() makes it when a binder is pulled out, end() gives it back when the last one stands on the shelf again.
// Without WebGL, or once it's lost, begin() and paint() are false, and the covers show a still picture.
const SIDE = 1280, DONE = 0x91B1, VERTEX = 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
let gl = null, surface = null, quick = null, off = false; const programs = new Map();
export const live = () => !!gl && !gl.isContextLost();
export function begin(lost) {
  if (live()) return true; if (off) return false; surface = document.createElement('canvas'); surface.width = surface.height = SIDE; try { gl = surface.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true }); } catch {} if (!gl) { off = true; surface = null; return false; }
  const own = gl; surface.addEventListener('webglcontextlost', () => { if (gl !== own) return; gl = null; off = true; programs.clear(); lost(); }, { once: true }); // lost by itself: still pictures for the rest of the visit
  quick = gl.getExtension('KHR_parallel_shader_compile'); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); return true;
}
export function end() { if (!gl) return; const g = gl; gl = null; programs.clear(); g.getExtension('WEBGL_lose_context')?.loseContext(); surface.width = surface.height = 0; surface = null; }
export function texture(source, { tile = false, mips = true } = {}, old = null) {
  if (!live()) return null; const t = old ?? gl.createTexture(), wrap = tile ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [['MIN_FILTER', mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', wrap], ['WRAP_T', wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], v); return t;
}
export const drop = (...l) => { if (live()) for (const t of l) if (t) gl.deleteTexture(t); };
// A program, built beside the page. ready() says when it can draw: null while it's being built, false if it can't.
export function material(fragment, names) {
  if (!live()) return null; let p = programs.get(fragment); if (p) return p; const own = gl, prog = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, 'precision highp float; varying vec2 vUv;\n' + fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); p = { prog, at: new Map(), ok: null, asked: performance.now() }; programs.set(fragment, p);
  p.ready = () => { if (p.ok !== null || gl !== own || !live()) return p.ok; if (quick ? !gl.getProgramParameter(prog, DONE) : performance.now() - p.asked < 50) return null; p.ok = !!gl.getProgramParameter(prog, gl.LINK_STATUS); if (!p.ok) { if (live()) console.warn('covers:', gl.getProgramInfoLog(prog)); return false; } gl.useProgram(prog); names.forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i)); return true; };
  return p;
}
// Draws p over a canvas of w by h CSS pixels at density d. textures in the order of names. Gives true once it's there.
export function paint(canvas, p, w, h, d, textures, uniforms) {
  if (!live() || !p?.ready()) return false; const k = Math.min(d, SIDE / w, SIDE / h), W = Math.round(w * k), H = Math.round(h * k); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  gl.useProgram(p.prog); textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  for (const [n, v] of Object.entries(uniforms)) { if (!p.at.has(n)) p.at.set(n, gl.getUniformLocation(p.prog, n)); const at = p.at.get(n); if (at) Array.isArray(v) ? gl[`uniform${v.length}fv`](at, v) : gl.uniform1f(at, v); }
  gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const g = canvas.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(surface, 0, SIDE - H, W, H, 0, 0, W, H); return true;
}
// Light and noise that both of them use.
export const LIGHT = `
  float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 hue(float t){ vec3 k = clamp(abs(fract(t + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); return k * k * (3. - 2. * k); }`;
