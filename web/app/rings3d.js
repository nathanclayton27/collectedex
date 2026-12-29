// The binder's rings in the 3D scene (glass.js). Their picture is the one the plain page has (rings.js), so nothing changes when one view takes over from the other. But here it lies where the rings really are:
// the rail deep under the pages, each ring on a surface that leans as it does. So when the book leans, the rings lean with it, and the holes of a page that turns stay on them.
import { address, AT, COS, cutAt, EYE, FOOT, sheet, SIN } from './rings.js';

// a: a corner, from -1 to 1. b: which ring (its height on the page), and what of it: 0 the rail, 1 the lower half, 2 the upper one.
const PLACE = `
  attribute vec2 a, b; uniform float R, off, pageH, side, rise; varying vec3 vL, vP; varying vec2 vQ; varying float vC;
  void main(){
    vC = b.y; vQ = vec2(a.x * 1.38, b.y > 1.5 ? .65 + a.y * 1.1 : -.75 + a.y); // with room for the wire's own thickness
    float deep = FOOT * R * COS, k = (EYE - deep) / EYE;
    vL = b.y < .5 ? vec3((a.x * side + off) * k - off, a.y * (pageH * .5 + rise) * k, deep) : vec3(vQ.x * R, b.x * pageH + vQ.y * R * SIN, vQ.y * R * COS);
    vec4 w = modelMatrix * vec4(vL, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// The picture is what the eye sees while the book lies straight: so each point looks up where it is seen then. spot: where the spine's middle is in the picture, and how much of it one unit is.
// cut: the line through the hole of a page that turns, [x, h, direction x, direction h] in parts of R. half: 1 only what lies behind that page, -1 only what's before it, 0 all of it.
const PAINT = `
  precision highp float;
  uniform sampler2D map; uniform vec4 spot, cut; uniform vec3 light; uniform float R, off, half_, hand; varying vec3 vL, vP; varying vec2 vQ; varying float vC;
  void main(){
    float k = EYE / (EYE - vL.z); vec2 at = vec2((vL.x + off) * k - off, -vL.y * k); vec4 c = texture2D(map, spot.xy + at * spot.zw + vec2(floor(vC + .5) * .25, 0.));
    if (abs(half_) > .5) { float there = clamp((half_ > 0. ? 1.7 : .5) - dot(vQ - cut.xy, cut.zw) * R, 0., 1.) * clamp((vQ.x * hand + .3) * R, 0., 1.); c *= half_ > 0. ? there : 1. - there; } // what's behind reaches a little further, so there's no seam
    if (c.a < .004) discard;
    // The lamp over the pages lights what's near it: a band across the brushed rail, a glint on the rings. Only what's light already gets lighter, so black stays black. While it stands over the middle, as it does at first, nothing: that's how the plain page looks.
    float d = vC < .5 ? (light.y - vP.y) / (R * 3.2) : length(light.xy - vP.xy) / (R * 4.5); c.rgb *= 1. + (vC < .5 ? .42 : .7) * exp(-d * d) * smoothstep(20., 160., length(light.xy));
    gl_FragColor = c;
  }`;
const FIXED = Object.entries({ EYE, FOOT, SIN, COS }).map(([k, v]) => `#define ${k} ${v.toFixed(5)}\n`).join('');

// light: the lamp's place, glass.js moves it.
export function rings3d(T, gl, cam, light) {
  const map = Object.assign(new T.Texture(), { generateMipmaps: false, minFilter: T.LinearFilter, flipY: false, premultiplyAlpha: true }), v = n => ({ value: n }), both = { light, map: v(map), spot: v(new T.Vector4()), cut: v(new T.Vector4()), R: v(1), off: v(0), pageH: v(1), side: v(1), rise: v(0), hand: v(1) }, group = new T.Group();
  const mesh = (parts, order, half) => {
    const a = [], b = [], index = []; for (const [q, what] of parts) { const n = a.length / 2; a.push(-1, -1, 1, -1, 1, 1, -1, 1); for (let i = 0; i < 4; i++) b.push(q, what); index.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('a', new T.Float32BufferAttribute(a, 2)); g.setAttribute('b', new T.Float32BufferAttribute(b, 2)); g.setIndex(index);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...both, half_: v(half) }, vertexShader: FIXED + PLACE, fragmentShader: FIXED + PAINT, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; group.add(m); return m;
  };
  // Under all pages; between the lying pages and the one that turns (glass.js draws those at 0 to 3 and 4 to 7); over all of them.
  mesh([[0, 0], ...AT.map(q => [q, 1])], -2, 0); const upper = AT.map(q => [q, 2]), behind = mesh(upper, 3.5, 1), front = mesh(upper, 9, 0); behind.visible = false;
  { const s = new T.Scene(); s.add(group); behind.visible = true; gl.compile(s, cam); behind.visible = false; s.remove(group); }
  const me = {
    group, map, s: null, ready: Promise.resolve(), shade: v(new T.Vector4()), // shade: where on the picture a page finds what the rings throw on it: from its upper left corner, and per unit
    // s: shape() of the rings. ratio: pixels per unit. at: where the picture's upper left corner is on the screen, in pixels: it's drawn exactly on them, so it's as sharp as the plain one.
    fit(s, ratio, at) {
      const part = at.map(x => +(x - Math.floor(x)).toFixed(3)), key = [s.w, s.h, s.two, ratio, ...part].join(); if (me.key === key) return; me.key = key; me.s = s;
      const cw = Math.ceil(s.side * 2 * ratio) + 2, ch = Math.ceil((s.h + s.rise * 2) * ratio) + 2, i = new Image(), k = [ratio / cw / 4, ratio / ch];
      Object.entries({ R: s.R, off: s.off, pageH: s.h, side: s.side, rise: s.rise }).forEach(([n, x]) => { both[n].value = x; }); both.spot.value.set(part[0] / cw / 4 + s.side * k[0], part[1] / ch + (s.h / 2 + s.rise) * k[1], ...k);
      i.src = address(sheet(s, ratio, cw, ch, part));
      me.ready = i.decode().then(() => { if (me.key !== key) return; const c = document.createElement('canvas'); c.width = cw * 4; c.height = ch; c.getContext('2d').drawImage(i, 0, 0); map.dispose(); map.image = c; map.needsUpdate = true; gl.initTexture(map); }).catch(e => console.warn('Rings:', e?.message ?? e));
    },
    // Where a page's upper left corner is in the picture's last column. right: which side it lies on.
    spot(right) { const { s } = me, [x, y, u, v] = both.spot.value.toArray(); return new T.Vector4(.75 + x + (right ? s.gap : -s.gap - s.w) * u, y - s.h / 2 * v, u, v); },
    // A page turns: its angle at the holes. null: it lies again.
    part(angle) { behind.visible = angle !== null; front.material.uniforms.half_.value = angle === null ? 0 : -1; if (angle === null) return; const c = cutAt(angle); both.cut.value.set(c.x, c.h, c.dx, c.dh); both.hand.value = c.side; },
  };
  return me;
}
