// How each kind of foil looks: a small piece of shader for every pattern, and nothing else. Which card has which pattern is in foilfx.js (patternOf), and what that's based on in site/foils.json.
//
// draw gets u, a point of the card in card widths from its top left, and H, from there to the light (flattened far away). It sets F, the light the foil sends back (rgb), and tone, how
// bright the print is where nothing shines (1: as printed). fxa has up to four numbers of the card's own (foilFx). The tools (fxDots, fxSign, fxNoise, fxBeams …) are in foilfx.js.
// Real foil doesn't move: shapes stand still on the card, and only which of them light up, and in which color, may depend on H.
//
// Settings, all optional:
//   grit     fine sparkle on top of it, 0 to 1                 tint   how much color white paper takes on (.50)
//   words    1: letters stay dark everywhere, not only where the text is     over   how far it runs over what's flat, as a piece of shader
//   through  how solid the flat part is: 1.04, or more if some of the foil shows through     last   a piece of shader just before the foil (lit) goes onto the card (c) where there is some (m)
//
// Only the piece a card needs is compiled, so they can't get in each other's way: change one, and no other card changes. A new one goes at the end.
export const ART = {
  // soft stars of different sizes
  starlight: { name: 'Starlight', draw: `
      for (int i = 0; i < 2; i++) {
        float k = float(i), pitch = k < .5 ? .150 : .070; vec2 g = u / pitch + k * 3.3, id = floor(g); float a = fxH(id + 11.), b = fxH(id + 5.), c = fxH(id + 2.); vec2 d = fxTurn(b - .5) * (fract(g) - .5 - (vec2(b, c) - .5) * .34) / (.55 + .45 * a), e = abs(d), o = abs(vec2(d.x + d.y, d.x - d.y)) * .707;
        float r = length(d), star = exp(-e.x * 26. - e.y * 5.) + exp(-e.y * 26. - e.x * 5.) + .7 * (exp(-o.x * 30. - o.y * 9.) + exp(-o.y * 30. - o.x * 9.)) + .9 * exp(-r * r * 90.);
        F += star * step(a, .82) * fxDown(.5, .36, r) * (.15 + 1.1 * fxLit(c * 4. + dot(H, vec2(a, b) * 2.4 - 1.2), .8)) * mix(vec3(1.), fxSpec(b + dot(H, vec2(.5, .4))), .75);
      }
      F = F * .9 + (fxWeave(u, H, 3.) + fxWeave(u.yx, H.yx, 8.)) * .55 + .08 * fxSpec(dot(H, vec2(.7, .5)) + .1); // and between them short glints, level and upright, like woven cloth
    ` },

  // specks, dots and a few large discs
  cosmos: { name: 'Cosmos', draw: `
      F = fxDots(u, H, .036, 1., .62, .10, .30, .2) + fxDots(u + .017, H, .085, 21., .55, .08, .30, .15) + .62 * fxDots(u + .05, H, .21, 43., .5, .10, .36, .3) + .11 * fxSpec(dot(H, vec2(.62, .5)) + .15);
    ` },

  // fireworks: bursts of short fibers
  firework: { name: 'Fireworks', draw: `
      for (int i = 0; i < 2; i++) {
        float k = float(i); vec2 g = fxTurn(k * .6) * u / .19 + k * .5, id = floor(g), d = fract(g) - .5 - (vec2(fxH(id + 3.), fxH(id + 9.)) - .5) * .3; float r = length(d) + .001, n = 34. + 30. * step(.22, r), a = atan(d.y, d.x) / 6.2832 * n, j = floor(a), b = fxH(id + vec2(j, step(.22, r) * 9. + k * 31.));
        float w = 6.2832 * r / n, line = fxDown(.5, .12, abs(fract(a) - .5)) * fxDown(.72, .5, r) * smoothstep(b * .22, b * .22 + .05, r);
        F += line * (.14 + fxLit(b * 1.3 + dot(H, d / r) * .55, .8)) * mix(vec3(1.), fxSpec(dot(H, vec2(.8, 1.2)) + fxH(id) * .35 + b * .10 + .5), .70) * .8;
      }
      F *= 1.15; tone = .80;
    ` },

  // plain foil: one soft rainbow, finely brushed
  rainbow: { name: 'Plain rainbow foil', grit: .5, draw: `
      float x = dot(H, vec2(.38, .72)) + .05 * sin(u.x * 8. + u.y * 5.), b = fxH(vec2(floor(u.x * 90. + u.y * 26.), 3.));
      F = fxSpec(x * 1.15 + .02 * b) * (.34 + .24 * fxLit(x * 1.3 + .08 * b, 1.)) * (.86 + .14 * b);
    ` },

  // energy symbols between specks
  energies: { name: 'Energy symbols', draw: `
      float rows = fxa.y, pitch = rows > .5 ? .100 : .086; vec2 g = u / pitch + vec2(rows * .5 * mod(floor(u.y / pitch), 2.), 0.), id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), s = rows > .5 ? .66 : .48 + .40 * b;
      vec2 q = fxTurn(rows > .5 ? 0. : (a - .5) * 1.1) * (fract(g) - .5 - (vec2(b, c) - .5) * (1. - s) * (1. - rows)) / s; float m = fxSign(q, floor(c * 8.99), s * pitch * fxW), l = fxLit(a * 3. + dot(H, vec2(b, c) * 2.4 - 1.2), .85);
      F = m * (.42 + .58 * l) * mix(vec3(1.), fxSpec(dot(H, vec2(.6, .5)) + a * (.16 + .24 * rows)), .60) + (1. - rows) * (1. - m) * .8 * fxDots(u, H, .034, 1., .5, .08, .24, .2) + .09 * fxSpec(dot(H, vec2(.6, .5)));
      tone = mix(.96, 1.05, m);
    ` },

  // pinwheels: squares of eight blades
  pinwheel: { name: 'Pinwheels', draw: `
      vec2 g = u / .0625, id = floor(g), f = fract(g) - .5, e = abs(f); float s = f.x > 0. ? (f.y > 0. ? (e.x > e.y ? 0. : 1.) : (e.x > e.y ? 7. : 6.)) : (f.y > 0. ? (e.x > e.y ? 3. : 2.) : (e.x > e.y ? 4. : 5.));
      float ang = (s + .5) * .7854, edge = min(min(e.x, e.y), abs(e.x - e.y) * .707), px = 1. / (.0625 * fxW), blade = smoothstep(.022, .040 + px, edge), a = dot(H, vec2(cos(ang), sin(ang))), alt = mod(s, 2.);
      float l = fxLit(a * .55 + alt * .5 + .10 * fxH(id), .9);
      F = blade * (.06 + .58 * l) * (.55 + .45 * smoothstep(.02, .42, max(e.x, e.y))) * mix(vec3(1.), fxSpec(dot(H, vec2(.55, .55)) + a * .22 + s * .03), .5); tone = mix(.80, .86 + .16 * l, blade);
    ` },

  // balls and stars
  balls: { name: 'Poké Balls and stars', draw: `
      float round3 = fxa.y, pitch = .158; vec2 g = u / pitch; g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), s = .50 + .28 * b; vec2 q = fract(g) - .5 - (vec2(b, c) - .5) * (1. - s) * .9;
      float star = step(.62, a) * (1. - round3), i = mix(11., 14., star); s = mix(s, .9, star); q = fxTurn(star > .5 ? a * 6. : (round3 > .5 ? (a - .5) * 5. : (a - .5) * .5)) * q / s; float m = fxSign(q, i, s * pitch * fxW), r = length(q), disc = fxDown(.42, .40, r) * (1. - star), l = fxLit(a * 2. + dot(H, vec2(b, c) * 2. - 1.), 1.);
      vec3 hu = fxSpec(dot(H, vec2(.6, .5)) + a * .2 + round3 * (q.x - q.y) * .5); float shade = round3 > .5 ? .35 + .65 * fxDown(.62, .05, length(q - vec2(-.12, -.14))) : .30 + .25 * step(q.y, 0.);
      F = (m * .75 + disc * shade * .75) * (.38 + .62 * l) * mix(vec3(1.), hu, .6 + .25 * round3) + (1. - disc) * .7 * fxDots(u, H, .031, 1., .30, .05, .17, .1) + .17 * fxSpec(dot(H, vec2(.6, .5)));
      tone = 1. + .06 * disc;
    ` },

  // dark, with streaks of rainbow
  mirror: { name: 'Mirror', draw: `
      F = fxBeams(H.x * 5.6 + 40.2, .27) * .95 + .07 + .16 * exp(-H.x * H.x * 9.); tone = .74;
    ` },

  // the card's type, in many sizes, or in rows beside a large one
  symbols: { name: 'Type symbols', draw: `
      float m, big = 0.; vec3 B = fxBeams(H.x * 5.2 + 40.2, .34);
      if (fxa.y > .5) { vec2 g = vec2(u.x / .100, u.y / .094); g.x += .5 * mod(floor(g.y), 2.); m = fxSign((fract(g) - .5) / .92, fxa.x, .092 * fxW); big = fxSign((u - vec2(.66, 1.02)) / .74, fxa.x, .74 * fxW); m = mix(m, 1. - m, big); }
      else { vec2 g = fxTurn(.35) * u / .19, id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), s = .46 + .54 * b * b; m = fxSign(fxTurn(a * 6.) * (fract(g) - .5 - (vec2(a, b) - .5) * (1. - s)) / s, fxa.x, s * .19 * fxW); }
      F = B * (.45 + .5 * m) + .07 + .26 * m * (.35 + .65 * fxLit(H.x * .9 + H.y * .4 + .1, 1.)) + .12 * exp(-H.x * H.x * 9.); tone = mix(.76, 1., m);
    ` },

  // tiles that point up, each with the type
  chevron: { name: 'Chevron tiles', draw: `
      float n = 8.2, x = u.x * n + .1, col = floor(x), fxx = fract(x) - .5, y = u.y * n * .80 + .5 * mod(col, 2.) - (.5 - abs(fxx)) * .62 + .3, row = floor(y), t = fxH(vec2(col, row) + 4.), px = n / fxW; float e = min(min(.5 - abs(fxx), fract(y)), 1. - fract(y));
      float m = fxSign(vec2(fxx, (fract(y) + (.5 - abs(fxx)) * .62 - .80) / .80) / .52, fxa.x, .52 / n * fxW), l = fxLit(t * 1.5 + H.x * .35 + H.y * .55, 1.);
      l = mix(l, t, .35); F = vec3(.02 + .27 * l) * mix(vec3(1.), fxSpec(H.x * .8 + H.y * .5 + t * .1), .18) * (1. - .80 * m) + .06 * m * (1. - l); F *= smoothstep(0., px * 1.6, e) * .4 + .6; tone = mix(.62, 1., l) * mix(1., .80, m);
    ` },

  // pebbles with the type here and there, and a large one in a ring
  tiles: { name: 'Pebble tiles', draw: `
      vec2 v = u + .010 * vec2(sin(u.y * 31. + 2. * sin(u.x * 17.)), sin(u.x * 29. + 1.7)); vec2 g = v / .092, s = vec2(1., 1.732), a = mod(g, s) - s * .5, b = mod(g + s * .5, s) - s * .5, h = dot(a, a) < dot(b, b) ? a : b, id = floor((g - h) * 2. + .5), k = abs(h);
      float px = 1. / (.092 * fxW), d = .5 - max(k.x, dot(k, s * .5)), r = fxH(id + 3.), peb = smoothstep(.035, .035 + px * 1.5 + .02, d), c = length(u - vec2(.76, 1.04)), ring = fxDown(.206, .203, c), core = fxDown(.128, .125, c), an = atan(u.y - 1.04, u.x - .76) * 2.865, m = fxSign(fxTurn((r - .5) * 1.4) * h / .62, fxa.x, .057 * fxW) * step(.55, r) * (1. - ring);
      float seg = smoothstep(.04, .10, .5 - abs(fract(an) - .5)) * smoothstep(.134, .140, c); peb = mix(peb, seg, ring * (1. - core)); peb = mix(peb, 1., core); r = mix(r, fxH(vec2(floor(an), 2.)), ring * (1. - core)); m = max(m, core * fxSign((u - vec2(.76, 1.04)) / .20, fxa.x, .20 * fxW)); r = mix(r, .2, core);
      float l = fxLit(r * .9 + H.x * .45 + H.y * .6, 1.); F = (peb * (.10 + .42 * l) * (1. - .75 * m)) * mix(vec3(1.), fxSpec(H.y * .75 + H.x * .25 + r * .08), .45) + .06; tone = mix(.76, 1., peb) * mix(1., .72, m);
    ` },

  // short bright scratches lying across the card (fxTinsel)
  tinsel: { name: 'Tinsel', draw: `
      F = fxTinsel(u, H) * 1.3; tone = .84;
    ` },

  // thin upright lines, one color after the other (fxUpright)
  line: { name: 'Vertical lines', tint: .80, draw: `
      F = fxUpright(u, H) * 1.1; tone = .86;
    ` },

  // sheen, along the diagonal: falling, or rising on Pokémon-V
  sheen: { name: 'Sheen', grit: .5, tint: .80, draw: `
      if (fxa.y > .5 && fxa.y < 1.5) F = fxColumns(u, H, 95.) + .07 + .12 * exp(-H.x * H.x * 6.); // on Pokémon-EX upright, through all colors from top to bottom
      else { vec2 v = vec2(.707, fxa.y > 1.5 ? .707 : -.707); float x = dot(H, v), b = fxH(vec2(floor(dot(u, v) * 99.), 2.)); F = (fxa.y > 1.5 ? fxBeams(x * 4.6 + 40.4, .36) : fxBeams(x * 3.3 + 40.4, .52)) * (.70 + .22 * b) + .10 * fxSpec(x) + .05; }
    ` },

  // like sheen, but level: soft bands that move up and down
  mirage: { name: 'Mirage', grit: .5, draw: `
      float x = H.y + .03 * sin(u.x * 6.), b = fxH(vec2(floor(u.y * 80.), 2.)); F = fxBeams(x * 2.9 + 40.7, .62) * (.62 + .16 * b) + .12 * fxSpec(x * .9 + .3) + .04;
    ` },

  // water web: long loops like the grain of wood, rising to the right, a rainbow across each
  web: { name: 'Water web', grit: .5, tint: .80, draw: `
      float a = u.x * .87 + u.y * .50, b = u.x * .50 - u.y * .87, n = fxNoise(vec2(a * 4.6, b * 1.7) + 3.) + .22 * fxNoise(vec2(a * 13., b * 3.6) + 9.), x = n * 1.7 + dot(H, vec2(.87, .50)) * .9, l = fxLit(x * 1.15 + .15, 1.);
      F = mix(vec3(1.), fxSpec(x * 1.7 + n * .5 + .1), .94 - .30 * l * l * l * l) * (.09 + .78 * l * (.55 + .45 * fxLit(x * 2.9 + n, .9))) * (.86 + .14 * fxH(floor(u * 170.))); tone = .86;
    ` },

  // cracked ice
  ice: { name: 'Cracked ice', through: 1.22, draw: `
      vec2 v = u + .02 * sin(u.yx * 17. + vec2(0., 2.)); vec3 a = vec3(dot(v, vec2(.94, .34)) * 7.5, dot(v, vec2(-.30, .95)) * 6.6, dot(v, vec2(.72, -.69)) * 5.7); a += .32 * sin(a * 2.3 + vec3(1., 3., 5.)); vec3 i = floor(a), f = abs(fract(a) - .5); float e = .5 - max(f.x, max(f.y, f.z));
      float r = fxH(i.xy + i.z * 7.3), s = fxH(i.yz + i.x * 3.1), t = fxH(i.zx + 9.), l = fxLit(r * 3. + dot(H, vec2(s, t) * 2.8 - 1.4), .62);
      F = (.10 + .10 * s + l * (.45 + .5 * t)) * mix(vec3(1.), fxSpec(s * .5 + dot(H, vec2(.6, .5))), .55); F *= .75 + .25 * smoothstep(0., 7. / fxW, e); tone = .9 + .1 * s;
    ` },

  // crosshatch
  crosshatch: { name: 'Crosshatch', draw: `
      vec2 g = vec2(u.x + u.y, u.x - u.y) * .707 / .0165, i = floor(g), f = abs(fract(g) - .5); float px = 1. / (.0165 * fxW), a = fxH(vec2(i.x, floor(g.y / 9. + fxH(vec2(i.x, 1.)) * 5.))), b = fxH(vec2(floor(g.x / 9. + fxH(vec2(i.y, 2.)) * 5.), i.y) + 7.), soft = clamp(px * 1.4, 0., .8);
      vec2 l = mix(vec2(fxDown(.46, .12, f.x), fxDown(.46, .12, f.y)), vec2(.55), soft); float x = dot(H, vec2(.707, .707)), y = dot(H, vec2(.707, -.707));
      F = l.x * fxLit(a * .6 + x * .8 + .1, .9) * a * mix(vec3(1.), fxSpec(x * 1.1 + a * .2), .55) + l.y * fxLit(b * .6 + y * .8 + .1, .9) * b * mix(vec3(1.), fxSpec(y * 1.1 + b * .2 + .3), .55); F = F * .95 + .08; tone = .93;
    ` },

  // little squares
  confetti: { name: 'Confetti', through: 1.22, draw: `
      for (int i = 0; i < 2; i++) { float k = float(i); vec2 g = fxTurn(k * .5 + .1) * u / ((.034 + k * .012) * (1. - .55 * fxa.y)) + k * 7.5, id = floor(g); float a = fxH(id + 3.), b = fxH(id + 8.), c = fxH(id + 1.); vec2 q = abs(fxTurn(a * 3.) * (fract(g) - .5 - (vec2(b, c) - .5) * .3)); float px = 26. / fxW, m = step(c, .8) * fxDown(.24 + .08 * b + px * .5, .24 + .08 * b - px * .5, max(q.x, q.y));
        F = max(F, m * (.12 + .88 * fxLit(a * 4. + dot(H, vec2(b, c) * 3. - 1.5), .62)) * mix(vec3(1.), fxSpec(b + dot(H, vec2(.4, .3))), .78)); } F += .05;
    ` },

  // balls or symbols: in rows, or one large one
  parallel: { name: 'Ball and symbol pattern', over: 'fxa.y < .5 ? .38 : 0.', draw: `
      float m, top = 0., l; vec3 hu = fxSpec(H.y * .8 + H.x * .5);
      if (fxa.y < .5) { float y = (u.y - .803) / .1967 + .5, row = floor(y), x = (u.x - .204) / .1985 + .5, col = floor(x), s = mod(col + row, 2.) > .5 ? 1. : .59; vec2 q = (vec2(fract(x), fract(y)) - .5) * vec2(.1985, .1967) / (.185 * s); m = fxSign(q, fxa.x, .185 * s * fxW); float r = length(q); top = fxDown(.45, .43, r) * step(q.y, -.09) * step(.24, r); l = fxLit(col * .13 + H.x * .5 + H.y * .4, 1.);
        F = m * (.30 + .65 * l) * mix(vec3(1.), hu, .5) + top * (fxDots(u, H, .012, 1., .8, .2, .5, .1) * .9 + .15) + .07; tone = mix(.80, 1., max(m, top)); }
      else { // exactly over the one that's printed there
        float big = fxa.x < 9.5 ? .421 : fxa.y > 1.5 ? .470 : .484; vec2 q = (u - vec2(.5, fxa.y > 1.5 ? .945 : .949)) / big; m = fxSign(q, fxa.x, big * fxW) * (fxa.y > 1.5 ? .55 : .8); l = fxLit(H.x * .4 + H.y * .4 + .1, 1.); F = vec3(.09) + m * (.24 + .34 * l) * mix(vec3(1.), hu, .4) + fxBeams(H.y * 2.4 + 40.3, .6) * .30; tone = mix(.80, 1., m);
        if (fxa.y > 1.5) { vec2 v = u + .012 * sin(u.yx * 21.); vec3 a = vec3(dot(v, vec2(.9, .3)), dot(v, vec2(-.25, .95)), dot(v, vec2(.7, -.6))) * vec3(8., 8.6, 5.); vec3 i = floor(a); float r = fxH(i.xy + i.z * 5.); F += (.05 + .32 * fxLit(r * 2. + H.x * .7 + H.y * .5, .9)) * mix(vec3(1.), fxSpec(r * .4 + H.y), .5); } }
    ` },

  // etched, with the stripes of its time on top
  etched: { name: 'Etched', grit: .75, draw: `
      vec4 e = fxGrain(u, H); vec3 B = fxa.y > 1.5 ? fxBeams(dot(H, vec2(.707, .707)) * 4.6 + 40.4, .36) * .95 : fxa.y > .5 ? fxColumns(u, H, 330.) * .85 : fxBeams(dot(H, vec2(.6, -.8)) * 2.6 + 40.4, .6) * .34; F = e.rgb + B * (.55 + .45 * e.w); tone = .90 + .10 * e.w;
    ` },

  // etched gold: grooves full of fine glitter
  gold: { name: 'Etched gold', grit: .75, words: 1, draw: `
      vec4 e = fxGrain(u, H); float dust = fxH(floor(u * min(300., fxW * .55)) + 5.); dust *= dust; dust *= dust;
      float l = max(e.r, max(e.g, e.b)); F = vec3(1., .80, .42) * (l * .80 + .10 + .26 * fxLit(dot(H, vec2(.5, .6)) + .1, .9) + .42 * dust) + .10 * e.rgb; tone = .86 + .10 * e.w;
    ` },

  // rainbow rare: the same grooves, through all colors
  prism: { name: 'Rainbow rare', grit: .75, words: 1, draw: `
      vec4 e = fxGrain(u, H); float dust = fxH(floor(u * min(300., fxW * .55)) + 5.); dust *= dust; dust *= dust;
      float x = dot(H, vec2(.35, .5)) + u.x * .30 + u.y * .34; F = fxSpec(x) * (.14 + .20 * e.w + .45 * dust) + e.rgb * .5; tone = .95;
    ` },

  // beams that rise to the right, and small stars that flash where the light is close
  stars: { name: 'Beams and small stars', tint: .80, draw: `
      float x = dot(H, vec2(.80, .60)), b = fxH(vec2(floor((u.x * .8 + u.y * .6) * 80.), 2.)); F = fxBeams(x * 6.6 + 40.4, .39) * (.80 + .22 * b) + .10 * fxSpec(x * .8 + .2) + .05;
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = k < .5 ? .105 : .062; vec2 g = u / pitch + k * 4.3, id = floor(g); float a = fxH(id + 11.), r = fxH(id + 5.), c = fxH(id + 2.); vec2 d = fract(g) - .5 - (vec2(r, c) - .5) * .5, e = abs(d) / (.55 + .45 * a); float px = 1. / (pitch * fxW), star = max(fxDown(.30, .10, e.x + e.y * 5.) , fxDown(.30, .10, e.y + e.x * 5.)) + fxDown(.10 + px, .04, length(e));
        F += min(star, 1.) * step(a, .62) * fxLit(c * 5. + dot(H, vec2(a, r) * 3.4 - 1.7), .42) * mix(vec3(1.), fxSpec(r + dot(H, vec2(.4, .3))), .8) * .95; }
      tone = .97;
    ` },

  // rows of small pyramids
  squares: { name: 'Square prisms', draw: `
      vec2 g = u / .066, id = floor(g), f = fract(g) - .5, e = abs(f); vec2 n = e.x > e.y ? vec2(sign(f.x), 0.) : vec2(0., sign(f.y)); float r = fxH(id + 3.), px = 1. / (.066 * fxW), edge = min(.5 - max(e.x, e.y), abs(e.x - e.y) * .707), a = dot(H, n), l = fxLit(a * .75 + r * .22 + (n.x + n.y) * .13 + .1, .85);
      l = mix(l, r, .35); F = (.05 + .46 * l) * mix(vec3(1.), fxSpec(dot(H, vec2(.5, .4)) + a * .22 + r * .15), .55) * (.80 + .20 * smoothstep(0., px * 1.5 + .02, edge)); tone = mix(.90, 1., l);
    ` },

  // Poké Balls in rings with six corners
  chains: { name: 'Poké Balls in chains', draw: `
      float c = floor(u.x / .257 + .72); vec2 q = vec2(u.x / .257 + .22 - c, fract(u.y / .222 + .5 * mod(c, 2.) + .35) - .5) * vec2(.257, .222) / .108, a = abs(q); float w = .018 + .7 / (.108 * fxW), h = max(a.y, a.x * .866 + a.y * .5) / .866, r = length(q);
      float line = fxDown(.045 + w, .045 - w * .5, abs(h - .97)) + fxDown(.030 + w, .030 - w * .5, abs(h - .78)) + fxDown(.035 + w, .035 - w * .5, abs(r - .50)) + fxDown(.030 + w, .030 - w * .5, abs(r - .18)) + fxDown(.030 + w, .030 - w * .5, a.y) * step(r, .5) * step(.18, r) + fxDown(.05 + w, .05 - w * .5, a.y) * step(1., h) * step(a.x, 1.3);
      line = min(line, 1.); F = (fxBeams(H.x * 3.1 + 40.4, .50) * .42 + .10 + .22 * fxLit(H.x * .5 + H.y * .5 + .1, 1.)) * (1. - .72 * line); tone = mix(.96, .60, line);
    ` },

  // confetti: small flakes close together, each area in a color of its own that moves with the light, and a few stars among them. The gold between them is dark.
  glitter: { name: 'Confetti and gold', last: `
      if (fxa.y > 1.5 && fxa.y < 2.5) m *= 1. - smoothstep(.42, .62, min(c.r, c.g) - c.b) * (1. - fxRim(u)); // the flat yellow frame of a TAG TEAM card
      lit += F * mix(.26, .58, fxRim(u)) * (1. - lit); // the flakes keep their own color, on the gold too
    `, draw: `
      float rim = fxRim(u), h = dot(H, vec2(.50, .72)) + .42 * fxNoise(u * 3.3 + 5.) + .12 * fxNoise(u * 11.), far = 1.; F = vec3(0.); tone = mix(.84, .50, rim);
      for (int i = 0; i < 3; i++) { float k = float(i), pitch = k < .5 ? .0096 : k < 1.5 ? .0138 : .0200, px = 1. / (pitch * fxW), seen = 1. - smoothstep(.45, 1.05, px); vec2 g = fxTurn(k * .8 + .35) * u / pitch + k * 7.3, id = floor(g); float a = fxH(id + 1.7), b = fxH(id + 4.1), c = fxH(id + 9.3);
        vec2 q = abs(fxTurn(a * 6.3) * (fract(g) - .5 - (vec2(b, c) - .5) * .34)); float s = .20 + .20 * c, flake = 1. - smoothstep(s - px * .6, s + px * .6, max(q.x, q.y * (1. + .6 * b))), l = fxLit(a * 3.7 + dot(H, (vec2(b, c) - .5) * 6.5), .80); far = min(far, seen);
        F += seen * flake * mix(fxSpec(h + (b - .5) * .40), vec3(1.), .12 + .55 * l * l * l * step(.72, c)) * (.16 + .92 * l) * (k < 1.5 ? 1. : .8); }
      vec2 g = u / .150 + 2.6, id = floor(g); float a = fxH(id + 3.3), b = fxH(id + 8.1), c = fxH(id + 5.9); vec2 q = fxTurn(a * 6.3) * (fract(g) - .5 - (vec2(b, c) - .5) * .62) * .150 / (.014 + .009 * c); float w = abs(fract(atan(q.y, q.x) * .7958) - .5) * 2., star = (1. - smoothstep(.86, 1.10, length(q) / mix(.46, 1., w * w))) * step(a, .74);
      F = mix(F, mix(fxSpec(h * .6 + b), vec3(1.), .12) * (.40 + .60 * fxLit(c * 3. + h, 1.)), star); F += fxSpec(h) * (.05 + .22 * (1. - far)); F *= mix(.92, 1.12, rim);
    ` },
};
