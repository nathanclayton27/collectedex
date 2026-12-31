// How each kind of foil looks: a small piece of shader for every pattern, and nothing else. Which card has which pattern is in foilfx.js (patternOf), and what that's based on in site/foils.json.
//
// draw gets u, a point of the card in card widths from its top left, and H, from there to the light (flattened far away). It sets F, the light the foil sends back (rgb), and tone, how
// bright the print is where nothing shines (1: as printed). fxa has up to four numbers of the card's own (foilFx). The tools (fxDots, fxSign, fxNoise, fxBeams …) are in foilfx.js.
// Real foil doesn't move: shapes stand still on the card, and only which of them light up, and in which color, may depend on H.
//
// Settings, all optional:
//   grit     fine sparkle on top of it, 0 to 1, or a piece of shader     tint   how much color white paper takes on (.50), or a piece of shader
//   words    1: letters stay dark everywhere, not only where the text is     over   how far it runs over what's flat, as a piece of shader
//   rest     the average of tone over a card, so the foil ends up as bright as the print (.85); a number or a piece of shader. GL=1 node bright.mjs measures it
//   loose    true: the foil was cut from its roll anywhere, so every card has another piece of it (u starts somewhere else)
//   through  how solid the flat part is: 1.04, or more if some of the foil shows through     last   a piece of shader just before the foil (lit) goes onto the card (c) where there is some (m)
//
// Only the piece a card needs is compiled, so they can't get in each other's way: change one, and no other card changes. A new one goes at the end.
export const ART = {
  // The foil of Base Set, Jungle, Fossil and Legendary Collection: one piece, printed again and again (cosmos.js, starsOf). Three stars with eight points, a larger one, a dot and a star with four points and a hole always lie the same way;
  // between them soft streaks of fine lines, one set level and one upright, each lit from its own side. fxa.y: how the piece is turned on this card, lay and fxa.w: where it lies. Traced from 76 scans. 9: Evolutions, stars wherever they fall
  starlight: { name: 'Starlight', rest: 0.94, draw: `
      if (fxa.y < 8.5) {
        vec4 k = vec4(u, H); float turns = mod(fxa.y, 4.), px = 1. / fxW; if (turns > 1.5) k = vec4(-k.y, k.x, -k.w, k.z); if (mod(turns, 2.) > .5) k = -k; if (fxa.y > 3.5) k = -k.yxwz;
        vec2 at = vec2(lay.x * k.x + fxa.w * k.y, lay.y * k.y - fxa.w * k.x) / vec2(.4235, .4175) + lay.zw, q = at * vec2(.4235, .4175), L = k.zw, from = abs(L) / max(.12, length(L)); vec2 s = texture2D(signs, vec2(at.x, -at.y)).rg * 1.5;
        float a = fxNoise(q * vec2(34., 90.)), b = fxNoise(q.yx * vec2(34., 90.) + 40.), fine = clamp(2.2 - fxW * .0036, 0., 1.), l1 = fxLit(a * 1.6 + dot(L, vec2(.45, 1.5)), .75), l2 = fxLit(b * 1.6 + dot(L, vec2(1.5, .45)) + .2, .75);
        F += s.r * mix(.62 + .38 * sin(q.y * 2100. + a * 6.), .62, fine) * (.10 + 1.10 * l1) * mix(.34, 1., from.y) * mix(vec3(1.), fxSpec(a * .8 + dot(H, vec2(.6, .5))), .38);
        F += s.g * mix(.62 + .38 * sin(q.x * 2100. + b * 6.), .62, fine) * (.10 + 1.10 * l2) * mix(.34, 1., from.x) * mix(vec3(1.), fxSpec(b * .8 + dot(H, vec2(.6, .5)) + .3), .38);
        for (int i = 0; i < 6; i++) { // where each star is, and how far its points reach
          float n = float(i); vec3 z = n < .5 ? vec3(.3361, .2872, .042) : n < 1.5 ? vec3(.2060, .2496, .028) : n < 2.5 ? vec3(.1743, .0089, .035) : n < 3.5 ? vec3(.3472, .1012, .028) : n < 4.5 ? vec3(.0420, .2495, .037) : vec3(.0108, .3907, .027);
          vec2 d = abs(fract(at - z.xy / vec2(.4235, .4175) + .5) - .5) * vec2(.4235, .4175) / z.z, o = abs(vec2(d.x + d.y, d.x - d.y)) * .7071; float r = length(d), hole = step(4.5, n), dot1 = step(abs(n - 4.), .5), e = 1.2 * px / z.z, c = fxH(vec2(n, 3.)), h = fxH(vec2(n, 8.));
          float t = min(min(d.x, d.y) - .15 * pow(max(0., 1. - max(d.x, d.y)), 1.5), min(o.x, o.y) - .14 * pow(max(0., 1. - max(o.x, o.y) * 1.9), 1.3) + hole);
          float star = mix(max(fxDown(e, -e, t) * step(r, 1.), fxDown(.23 + e, .23 - e, r)), fxDown(.23 + e, .23 - e, r), dot1) * (1. - hole * fxDown(.14 + e, .14 - e, r)) * min(1., .14 / e + .3), l = fxLit(c * 3. + dot(H, vec2(c, h) * 2.2 - 1.1), .85);
          F = mix(F, mix(vec3(1.), fxSpec(h + dot(H, vec2(.5, .4))), .62) * (.16 + 1.05 * l), star) + .22 * l * exp(-r * r * 4.) * (1. - star);
        }
      } else {
        float px = 1. / fxW, side = step(.5, fract(fxa.w * 7.3)); vec2 w = u + vec2(fxa.w * 5.3, fxa.w * 2.7);
        for (int i = 0; i < 3; i++) { // the streaks
          float n = float(i), lie = abs(side - step(1.5, n)); vec2 k = lie > .5 ? w : w.yx, K = lie > .5 ? H : H.yx, size = n < .5 ? vec2(.068, .0150) : n < 1.5 ? vec2(.044, .0105) : vec2(.050, .0085), g = k / size + n * 4.3; float row = floor(g.y); g.x += fxH(vec2(row, n + 2.)) * 7.; vec2 id = floor(g), f = fract(g) - .5; float a = fxH(id + 3. + n), b = fxH(id + 8. + n);
          float soft = exp(-f.x * f.x * 13.) * fxDown(.5, .05, abs(f.y)), line = mix(.62 + .38 * sin(k.y * 2100. + b * 6.), .62, clamp(2.2 - fxW * .0030 * 1.2, 0., 1.)), l = fxLit(b * 3. + a + dot(K, vec2(.55, 1.5)), .75);
          F += soft * line * step(.50, a) * (.10 + 1.10 * l) * (n < 1.5 ? .78 : .42) * mix(vec3(1.), fxSpec(b * .5 + dot(H, vec2(.6, .5))), .38);
        }
        for (int i = 0; i < 2; i++) { // the stars
          float n = float(i), pitch = n < .5 ? .150 : .205; vec2 g = w / pitch + n * 3.37, id = floor(g); float a = fxH(id + 11.), b = fxH(id + 5.), c = fxH(id + 2.), s = (.66 + .34 * b) * (n < .5 ? .036 : .030);
          vec2 d = abs(fract(g) - .5 - (vec2(b, c) - .5) * .50) * pitch / s, o = abs(vec2(d.x + d.y, d.x - d.y)) * .7071; float r = length(d), hole = step(.66, a), e = 1.2 * px / s;
          float long4 = min(d.x, d.y) - .15 * pow(max(0., 1. - max(d.x, d.y)), 1.5), short4 = min(o.x, o.y) - .14 * pow(max(0., 1. - max(o.x, o.y) * 1.9), 1.3), t = min(long4, short4 + hole);
          float star = max(fxDown(e, -e, t) * step(r, 1.), fxDown(.23 + e, .23 - e, r)) * (1. - hole * fxDown(.15 + e, .15 - e, r)) * step(a, .86) * min(1., .14 / e + .3), l = fxLit(c * 3. + dot(H, vec2(a, b) * 2.2 - 1.1), .85);
          F = mix(F, vec3(1.02) * mix(vec3(1.), fxSpec(b * .5 + dot(H, vec2(.5, .4))), .40) * (.16 + 1.1 * l), star) + .22 * l * step(a, .86) * exp(-r * r * 4.) * (1. - star);
        }
      }
      F += .08 * fxSpec(dot(H, vec2(.7, .5)) + .1); tone = .94;
    `, last: ` lit += F * .38 * (1. - lit) * fxDown(.80, .70, u.y); // stars are the brightest where the print is dark
    ` },

  // specks, diamonds, discs, stars, chains, planets and spiral galaxies: the foil itself, shape by shape (cosmos.js). fxa.y 0: the old one, until 2009 (2 and 3: on cards for the e-Reader), 4: the finer
  // one until 2013, -1: the same since 2023, on a border that stays dark away from the light. In between (1) it's another foil: discs with clean edges, some of them large, no stars, and galaxies drawn as a line.
  // From an Ancient Mew without its white layer (elitefourum.com, topic 48804), 791 of our scans and photos of cards from 2023 with both kinds (topics 43848 and 44165)
  cosmos: { name: 'Cosmos', tint: .80, rest: 'fxa.y < -.5 ? .65 : .94', draw: `
      float px = .75 / fxW, base = dot(H, vec2(.62, .50)) + .08, now = step(fxa.y, -.5), smooth1 = step(abs(fxa.y - 1.), .5); vec2 flip = vec2(1., 1. - 2. * step(1., fxa.w)), q = u * flip, r = normalize(lay.xy), L = vec2(dot(r, H * flip), r.x * H.y * flip.y - r.y * H.x), at = vec2(dot(lay.xy, q) / 1.0019 + lay.z, -(lay.x * q.y - lay.y * q.x) * 1.0019 - lay.w); // lay: how the piece lies on this card; fxa.w from 1 on: mirrored
      vec4 s = texture2D(signs, at); vec2 k = s.gr / max(.02, s.a); // each shape shines most when the light comes from its own side, and in the color that belongs to that angle
      float own = s.b / max(.02, s.a), d = dot(L, k / max(.05, length(k))), l = fxLit(own * .85 + d * 1.25 + .1, .85), toward = mix(.62, 1., min(1., abs(d) / max(.15, length(L))));
      F = s.a * (.25 + .20 * smooth1 + (.75 - .20 * smooth1) * max(k.x, k.y)) * (.15 + .10 * now + .12 * smooth1 + 1.05 * l * toward) * mix(vec3(1.), fxSpec(.08 + d * .95 + own * .17), .80 - .10 * now - .14 * l); tone = .93 - .30 * now;
      if (smooth1 > .5) { // the smooth one: on top of what repeats lie large discs, medium ones and galaxies, wherever they fell
        vec2 w = at * .802 + vec2(fxa.w * 3.1, fract(fxa.w * 17.3) * 2.3);
        for (int i = 0; i < 2; i++) {
          float n = float(i), pitch = .222 + .028 * n; mat2 T = fxTurn(.5 + n * 1.3); vec2 g = T * w / pitch + n * 7.7, id = floor(g); float a = fxH(id + 1.3 + n * 13.), b = fxH(id + 4.7 + n), c = fxH(id + 8.1 + n), R = mix(.0245 + .0080 * min(1., b * 1.8), .0145 + .0035 * b, n);
          vec2 e = (fract(g) - .5 - (vec2(c, fract(c * 7.3 + a * 3.1)) - .5) * max(0., 1. - 2. * R / pitch)) * T * pitch; float two = step(fract(a * 13.7), .35) * e.x / R, light = fxLit(b * 5. + a * 3. + .16 * two + dot(H, vec2(c, b) * 2.4 - 1.2), .85);
          F = mix(F, (.14 + .72 * light) * mix(vec3(1.), fxSpec(base + b * .45 + .16 * two), .74), step(a, .8) * fxDown(R + px, R - px, length(e)));
        }
        vec2 g = w / .95, id = floor(g); float a = fxH(id + 31.), b = fxH(id + 37.), c = fxH(id + 41.); vec2 e = (fract(g) - .5 - (vec2(b, c) - .5) * .82) * .95; float R = length(e);
        if (a < .75 && R < .085) { // a galaxy: two arms that wind outward and end in a broad tail, with dust in between
          float turn = atan(e.y, e.x) + log(max(R, .001) / .0187) / .335, off = abs(fract(turn / 3.1416) - .5) * 3.1416, arm = fxDown(px, -px, abs(1.5708 - off) * R * .318 - .0005 - .0034 * smoothstep(.030, .066, R)) * step(R, .069) * step(.004, R);
          vec2 v = fxTurn(.6) * w / .0084, j = floor(v); float h = fxH(j + 5.3), k = fxH(j + 1.9); vec2 f = v - j - .5 - (vec2(h, fract(h * 9.7 + k)) - .5) * .64; float grain = fxDown(.0015 + px, max(0., .0015 - px), length(f) * .0084) * min(1., .0015 / px) * step(.35, k) * smoothstep(.085, .060, R);
          F = max(F, max(arm * .75, grain) * (.16 + .90 * fxLit(b * 3. + h * .2 * (1. - arm) + dot(H, vec2(.8, 1.1)), 1.)) * mix(vec3(1.), fxSpec(base + b + h * .15), .55));
        }
      }
      F = F * 1.1 + (.09 - .05 * now) * fxSpec(base + .07);
    `, last: ` if (abs(fxa.y - 1.) > .5) { float rim = fxDown(.041, .036, min(min(u.x, 1. - u.x), min(u.y, 1.3968 - u.y))) * fxDown(.42, .24, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))), dots = max(F.r, max(F.g, F.b)); lit = mix(lit, c * vec3(.54, .56, .59) * (1. - .4 * dots) + max(F - .03, 0.) * 1.15, rim * .88);
        lit = mix(lit * mix(vec3(1.), vec3(.74, .69, .70) + F * .4, fxHalf), c, fxHalf * (1. - rim) * smoothstep(.72, .92, min(c.r, min(c.g, c.b)))); // bare foil is darker than paper, but the letters keep their white edge
      } // slate, with bright dots: every silver border of bare foil, as on the real cards (chosen on December 29, 2026). A yellow one stays yellow. The round one (1) is never in a border
      lit += F * .42 * (1. - lit) * fxDown(.80, .70, u.y); // the dots are bright where the print is dark, too
      if (fxa.x > .1) m *= smoothstep(-.004, .004, length(u - vec2(.5, .744 + .4545 * fxa.x)) - fxa.x); // the flat ball on Energy
      m *= mix(fxa.z, 1., smoothstep(.105, .125, u.y) * fxDown(.675, .645, u.y) * max(step(1.5, fxa.y), smoothstep(.070, .076, u.x) * fxDown(.930, .924, u.x))); // weaker under the text of Gold Stars and crystal cards
      if (fxa.y > 1.5 && fxa.y < 3.5) { // cards for the e-Reader: the lines in the yellow border are bare foil
        vec3 bare = fxCode(c, u, step(fxa.y, 2.5)); bare.x = max(bare.x, bare.y * step(fxa.y, 2.5));
        if (fxa.z < 1. && (u.x < .16 || u.y < .20 || u.y > .655)) m *= 1. - smoothstep(.22, .42, min(c.r, c.g) - c.b); // the yellow frame on crystal cards stays flat
        lit = mix(lit, min(vec3(1.), c * .8 + F * .8 / bare.z + .05), bare.x); m = max(m, bare.x); }
    ` },

  // fireworks: bursts .4 of a card apart in straight rows that meet each other, made of short bright dashes that point outward, close together, each with a brighter tip; on silver, with strong colors that change down the card. The whole
  // reverse holo of Legendary Collection is silver, also the border. Measured on a slab of Dratini, seen on Dark Dragonair, Omastar and others (elitefourum.com, topic 55186)
  firework: { name: 'Fireworks', rest: 0.77, tint: .95, draw: `
      vec2 w = u + vec2(fxa.w * 4.1, fxa.w * 1.7), size = vec2(.400, .410), g = w / size - .5, id = floor(g), d = vec2(9.), k = vec2(0.); float px = .7 / fxW, near1 = 99.;
      for (int i = 0; i < 4; i++) { vec2 c = id + vec2(mod(float(i), 2.), step(1.5, float(i))), e = (g - c - (vec2(fxH(c + 3.), fxH(c + 9.)) - .5) * .16) * size; float far = dot(e, e) * (1. + .55 * (fxH(vec2(floor(atan(e.y, e.x) * 9.), c.x + c.y * 7.3)) - .5)); if (far < near1) { near1 = far; d = e; k = c; } } // the burst it's in; where two meet, some rays reach further than others
      float r = length(d) + .0005, a = fxH(k + 1.7), b = fxH(k + 6.1), turn = 6.2832 * (b + .40 * dot(H + d, vec2(-.8, .6))), at = atan(d.y, d.x) / 6.2832 + .5, melt = clamp(2.2 - fxW * .0060, 0., 1.), dash = 0., tip = 0.; vec2 C = H + d; // C: from its middle to the light, so that it lights up as one
      float lit = smoothstep(.02, .60, .5 + .5 * sin(6.2832 * (a * .6 + dot(C, vec2(.60, .95))))), half1 = smoothstep(-.60, .50, dot(d / r, vec2(cos(turn), sin(turn))) + 1.2 * step(.55, fract(a * 7.7 + b))), on = mix(.10, 1., lit) * mix(.38, 1., half1);
      for (int i = 0; i < 2; i++) { // rings of dashes, every other one shifted by half its depth
        float n = float(i), ring = floor(r / .031 + .5 * n), mid = (ring + .5 - .5 * n) * .031, many = max(6., floor(6.2832 * mid / .0138)), t = at * many + n * .5, j = floor(t); j = mod(j, many); vec2 q = k * 3. + vec2(j, ring * 2. + n); float h = fxH(q + 5.), m = fxH(q + 11.);
        float across = (fract(t) - .5 - (h - .5) * .50) * 6.2832 / many * r, along = r - mid - (m - .5) * .020, half2 = .0085 + .0080 * fract(h * 7.3), thick = .0017 + .0014 * m, own = step(.20, fract(h * 3.9 + m)) * step(.5, mid / .018);
        float one = fxDown(thick + px, max(0., thick - px), abs(across)) * min(1., thick / px) * fxDown(half2 + px, half2 - .004, abs(along)) * own * (.35 + .65 * fxLit(h * 3. + m * 2. + dot(H, vec2(.9, 1.3)), 1.1));
        dash = max(dash, one); tip = max(tip, one * smoothstep(-.2, .8, along / half2));
      }
      float edge = fxDown(.285, .215, r); dash = mix(dash, .34, melt) * edge; tip = mix(tip, .12, melt) * edge;
      vec3 hue = fxSpec(dot(H, vec2(.24, .72)) + .45 + (a - .5) * .08 + r * .30);
      F = mix(vec3(1.), hue, .98) * dash * (.30 + 1.45 * on) + mix(vec3(1.), hue, .55) * tip * (.05 + .45 * on) + mix(vec3(1.), hue, .7) * .16 * exp(-r * r * 3000.) * on;
      F = F * (1.20 + .60 * smoothstep(.62, .72, u.y)) + .05 * hue; tone = mix(.66, .98, min(1., dash * 1.3));
    `, last: ` vec2 b = min(u, vec2(1., 1.3968) - u); float rim = 1. - smoothstep(.036, .040, min(b.x, b.y)); // silver, where the usual cards are yellow
      lit = mix(lit, min(vec3(1.), vec3(.55) / max(vec3(.07), 1. - F * .85)), rim); m = max(m, rim);
      if (fxa.y > .5) { vec2 q = max(vec2(.084, .134) - u, u - vec2(.920, .744)), t = max(vec2(.135, .744) - u, u - vec2(.865, .802)); m *= 1. - .85 * max(1. - smoothstep(-.003, .003, max(q.x, q.y)), 1. - smoothstep(-.003, .003, max(t.x, t.y))); } // the picture's frame and the bar under it are printed on white
    ` },

  // plain foil: broad soft fields of all colors, strong, finely brushed across. fxa.z: how strong it is under the text
  // From photos of Slaking, Arcanine, Squirtle, Raichu, Ludicolo and others of 2003 to 2007 (elitefourum.com, topic 58382)
  rainbow: { name: 'Plain rainbow foil', rest: 0.86, grit: .30, tint: .72, draw: `
      float n = fxNoise(u * vec2(2.2, 2.9) + fxa.w * 9.), b = mix(fxNoise(vec2(u.x * 22., u.y * 210.)), .5, clamp(210. / fxW * 1.1 - .3, 0., 1.)), x = dot(H, vec2(.46, .92)) + .34 * n + .035 * (b - .5) + .06 * sin(u.x * 5. + u.y * 3.);
      F = fxSpec(x * 1.12 + .05) * (.42 + .34 * fxLit(x * .9 + .25 + .3 * n, 1.)) * (.84 + .32 * b); tone = .86;
      if (fxa.y > .5 && fxa.y < 1.5) { // Neo Destiny's Shining Pokémon: tiny sparks in it (scan of Charizard)
        vec2 g = u / .0105, id = floor(g); float a = fxH(id + 1.), c = fxH(id + 6.), px = .8 / fxW, R = .0010 + .0014 * c * c, m = step(a, .72) * fxDown(R + px, max(0., R - px), length(fract(g) - .5 - (vec2(c, fract(c * 9.1 + a)) - .5) * .7) * .0105) * min(1., R / px * 1.4);
        F = F * .80 + m * (.12 + 1.1 * fxLit(c * 5. + a * 3. + dot(H, vec2(1.4, -1.1)), .6)) * mix(vec3(1.), fxSpec(x + c * .3), .4); }
    `, last: ` m *= mix(fxa.z, 1., smoothstep(.105, .125, u.y) * fxDown(.675, .645, u.y) * max(step(1.5, fxa.y), smoothstep(.070, .076, u.x) * fxDown(.930, .924, u.x))); lit += F * .16 * (1. - lit) * fxDown(.80, .70, u.y);
      if (fxa.x > .1) m *= smoothstep(-.004, .004, length(u - vec2(.5, .744 + .4545 * fxa.x)) - fxa.x); // the flat ball on Energy
      if (fxa.y > 1.5) { // cards for the e-Reader: the lines in the yellow border are bare foil
        vec3 bare = fxCode(c, u, 1.), G = F / bare.z; // as bright as the panel next to them, in the same color
        lit = mix(mix(lit, min(vec3(1.), vec3(.40) + G * 1.05), bare.x), max(c, vec3(.13, .25, .55) * (.80 + .5 * dot(G, vec3(.33)))) + G * .26, bare.y); m = max(m, max(bare.x, bare.y)); }
    ` },

  // energy symbols, bright and full of color on dark silver. Hidden Legends (fxa.y 1): nine in a row, always in the same order and with the same gaps between them, again every .8 card widths; every other row starts .425 further on.
  // All symbols of one type light up together, in a color of their own (Claydol, Sealeo, Medicham and Shiftry). FireRed & LeafGreen and Team Rocket Returns: upright, of many sizes up to .07, with specks in between
  // (a scan of Togetic, Team Rocket Returns: 60 large ones, 76 medium and 130 small ones to a square of one card width). From photos of 12 cards (elitefourum.com, topics 58382 and 50653)
  energies: { name: 'Energy symbols', draw: `
      float rows = fxa.y, base = dot(H, vec2(.60, .45)), all = 0.; F = vec3(0.);
      if (rows > .5) {
        float y = u.y / .099 + fract(fxa.w * 7.3) * 2., x = mod(u.x + fxa.w * .8 + .425 * mod(floor(y), 2.), .8); // the middles of the nine and which one is closest
        vec2 at = x < .040 ? vec2(0., 2.) : x < .1175 ? vec2(.080, 8.) : x < .196 ? vec2(.155, 3.) : x < .282 ? vec2(.237, 4.) : x < .3745 ? vec2(.327, 5.) : x < .470 ? vec2(.422, 7.) : x < .5655 ? vec2(.518, 6.) : x < .6595 ? vec2(.613, 0.) : x < .753 ? vec2(.706, 1.) : vec2(.800, 2.);
        float b = fxH(vec2(at.y, 3.7)), c = fxH(vec2(at.y, 8.2)), d = dot(H, vec2(b, c) * 2.4 - 1.2), l = fxLit(b * 3. + d, .85); all = fxSign(vec2(x - at.x, (fract(y) - .5) * .099) / .098, at.y, .098 * fxW);
        F = all * (.24 + .85 * l) * mix(vec3(1.), fxSpec(base + d * .45 + c * .12), .93);
      } else {
        const float P = .0775; vec2 w = u + vec2(fxa.w * 3.1, fract(fxa.w * 17.3) * 2.3); mat2 T = fxTurn(.31); vec2 g = T * w / P, id = floor(g); // each square of the grid holds a large one, or two smaller ones in opposite corners
        float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), large = step(a, .36), medium = step(a, .82) - large; vec2 side = vec2(step(.5, fract(b * 7.7)) * 2. - 1., step(.5, fract(c * 5.3)) * 2. - 1.);
        for (int i = 0; i < 2; i++) {
          float n = float(i), h = fract(b * 3.7 + c * 9.1 + n * .37), first = 1. - n, s = large > .5 ? .064 + .032 * b : medium * first > .5 ? .044 + .016 * h : .024 + .013 * h, kind = floor(fract(c * 13.7 + n * .43 + a * 3.) * 8.99); if (large * n > .5) break;
          vec2 o = large > .5 ? (vec2(b, c) - .5) * .04 : side * (first > .5 ? .22 : -.27) + (vec2(h, fract(h * 9.3)) - .5) * .08, q = ((fract(g) - .5 - o) * P) * T / s; float m = fxSign(q, kind, s * fxW), l = fxLit(a * 3. + n * .4 + dot(H, vec2(b, c) * 2.2 - 1.1), .80);
          F = max(F, m * (.22 + .85 * l) * mix(vec3(1.), fxSpec(base + (h - .5) * .14), .93)); all = max(all, m);
        }
        vec2 e = w / .0215; id = floor(e); a = fxH(id + 1.); b = fxH(id + 4.); float px = .75 / fxW, R = .0014 + .0010 * b * b; vec2 d = (fract(e) - .5 - (vec2(b, fract(b * 7.3 + a)) - .5) * .7) * .0215; float m = step(a, .38) * fxDown(R + px, max(0., R - px), length(d) * .9) * min(1., R / px); F = max(F, m * (.12 + .75 * fxLit(b * 5. + a * 3. + dot(H, vec2(1.2, -.8)), .7)) * mix(vec3(1.), fxSpec(base + b * .2), .5));
      }
      F = F * 1.2 + .08 * fxSpec(base); tone = mix(.58, 1., all);
    `, last: ` lit += F * .30 * (1. - lit) * fxDown(.80, .70, u.y);
    ` },

  // pinwheels, 16 to a card's width: five bright blades around each middle, always the same five (up, up right, left, down and a long leaf down right), the rest dark; wide fields light up together, in one color that goes over into
  // the next. Traced from photos of Xatu and Makuhita, seen on Plusle and Camerupt too, all of Deoxys (elitefourum.com, topics 58382 and 50653)
  pinwheel: { name: 'Pinwheels', rest: 0.71, draw: `
      vec2 g = u / .0625, f = fract(g) - .5, k = f + vec2(1., 0.), v = f + vec2(0., 1.); float px = 1. / (.0625 * fxW);
      vec2 p = f - vec2(.34, .26), q = k - vec2(.34, .26); p = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6); q = vec2(q.x * .8 + q.y * .6, q.y * .8 - q.x * .6); // the leaf, here and from the pinwheel on the left
      float e = max(max(fxTri(f, vec2(-.02, -.04), vec2(-.27, -.44), vec2(-.02, -.44)), fxTri(f, vec2(-.10, 0.), vec2(-.50, .12), vec2(-.50, -.12))), max(fxTri(f, vec2(-.02, .07), vec2(-.02, .57), vec2(-.29, .56)), fxTri(v, vec2(-.02, .07), vec2(-.02, .57), vec2(-.29, .56))));
      e = max(e, fxTri(f, vec2(.02, -.02), vec2(.26, -.42), vec2(.50, -.09))); e = max(e, max(.115 - .30 * p.x * p.x - .045 * step(p.x, 0.) * p.x * -4. - abs(p.y) - 4. * max(0., abs(p.x) - .33), .115 - .30 * q.x * q.x - .045 * step(q.x, 0.) * q.x * -4. - abs(q.y) - 4. * max(0., abs(q.x) - .33)));
      float blade = mix(fxDown(px * .8, -px * .8, -e), .42, clamp(px * 4.5 - .8, 0., 1.)), field = fxNoise(u * 3. + H * 1.2 + 7.), l = fxLit(dot(H, vec2(.75, .60)) + .35 * field + .20, 1.);
      F = blade * (.16 + 1.05 * l) * mix(vec3(1.), fxSpec(dot(H, vec2(.50, .42)) + field * .30 + .1), .90) + (1. - blade) * .05; tone = mix(.44, 1., blade * (.45 + .55 * l)) * .92;
    `, last: ` lit += F * .22 * (1. - lit);
    ` },

  // Poké Balls, none over another. Emerald: seen from the front, .04 to .11 card widths; rim, belt and button light up at another angle than the two halves; every fourth is a burst of some 15 thin rays.
  // Unseen Forces (fxa.y 1): round balls turned a little every way, .035 to .12, the lid in another color than the paler lower half, with tiny plus signs between them.
  // Counted and measured on photos of Pikachu, Swablu, Groudon, Mareep, Porygon2, Hitmonlee and Darkness Energy (elitefourum.com, topics 58382 and 50653)
  balls: { name: 'Poké Balls and stars', draw: `
      float round3 = fxa.y, base = dot(H, vec2(.60, .45)) + .05, all = 0., solid = 1., P = .125 + .010 * round3; mat2 T = fxTurn(.35); vec2 w = u + vec2(fxa.w * 3.1, fract(fxa.w * 17.3) * 2.3), g = T * w / P, id = floor(g); float a = fxH(id + 7.), b = fxH(id + 2.), c = fxH(id + 5.), pair = step(a, .26); vec2 side = vec2(1., step(.5, fract(c * 5.3)) * 2. - 1.);
      for (int i = 0; i < 2; i++) { // each square of the grid holds one, or two small ones in opposite corners, or none
        float n = float(i), h = fract(b * 3.7 + c * 9.1 + n * .37), h2 = fract(h * 7.9 + a), s = pair > .5 ? .036 + .018 * h : b < .42 ? .088 + (.018 + .012 * round3) * h : .050 + .030 * h; if (pair < .5 && (n > .5 || a > .90 - .10 * round3)) break;
        vec2 o = pair > .5 ? side * (n < .5 ? .24 : -.24) : (vec2(h, c) - .5) * max(0., 1. - s / P) * .9, q = ((fract(g) - .5 - o) * P) * T / s; float r = length(q), px = 1. / (s * fxW), l = fxLit(a * 3. + n * .4 + dot(H, vec2(b, c) * 2.2 - 1.1), 1.), disc = fxDown(.5 + px, .5 - px, r);
        if (round3 > .5) {
          vec3 N = vec3(q * 2., sqrt(max(0., 1. - 4. * r * r))), M = N; M.xy = fxTurn((h - .5) * 1.2) * M.xy; M.yz = fxTurn((c - .5) * .9) * M.yz; M.xz = fxTurn((h2 - .5) * 1.5) * M.xz; float e = 2. * px, top = fxDown(e, -e, M.y), knob = length(M.xy) + 9. * step(M.z, 0.);
          float line = max(fxDown(.075 + e, .075 - e, abs(M.y)) * smoothstep(.27 - e, .27 + e, knob), fxDown(.045 + e, .045 - e, abs(knob - .24))), shade = .34 + .66 * max(0., dot(N, vec3(-.38, -.42, .82))); top *= smoothstep(.21, .22, knob);
          F = max(F, disc * shade * (1. - .78 * line) * (.34 + .72 * l) * (1. + .15 * (1. - top)) * mix(vec3(1.), fxSpec(base + a * .10 + .16 + .24 * top), .50 + .42 * top)); all = max(all, disc); solid = mix(solid, shade * (1. - .55 * line), disc);
        } else if (fract(a * 7.7) > .74) {
          float t = atan(q.y, q.x) / 6.2832 * 15. + h * 9., k = fxH(id + floor(t) + 3.), thin = .024 - .034 * r, m = max(fxDown(thin + px, max(0., thin - px), abs(fract(t) - .5) * .4189 * r) * min(1., thin / px + .2) * fxDown(.5, .44, r / (.70 + .30 * k)), fxDown(.10, .04, r)); m = mix(m, .35 * disc, clamp(px * 5. - .6, 0., 1.));
          F = max(F, m * (.25 + .95 * l) * mix(vec3(1.), fxSpec(base + a * .2 + .10 * q.x), .72)); all = max(all, m);
        } else {
          float e = px, line = max(max(fxDown(.052 + e, .052 - e, abs(r - .448)), fxDown(.026 + e, .026, abs(q.y)) * step(.15, r)), max(fxDown(.028 + e, .028 - e, abs(r - .155)), fxDown(.060 + e, .060 - e, r))), turn = atan(q.y, q.x) + a * 20.;
          F = max(F, disc * mix((.13 + .80 * fxLit(a * 3. + n * .4 + .42 + dot(H, vec2(b, c) * 2.2 - 1.1), .9)) * mix(vec3(1.), fxSpec(base + a * .16 + .10 * step(0., sin(turn * 2.))), .84), (.22 + .88 * l) * mix(vec3(1.), fxSpec(base + a * .16 + .08), .80), line)); all = max(all, disc);
        }
      }
      if (round3 > .5) { vec2 g = u / .060, id = floor(g); float a = fxH(id + 1.), b = fxH(id + 4.), px = .8 / fxW; vec2 d = abs(fract(g) - .5 - (vec2(b, fract(b * 7.3 + a)) - .5) * .8) * .060; float p = max(fxDown(.0013 + px, max(0., .0013 - px), min(d.x, d.y)) * fxDown(.0056, .0036, max(d.x, d.y)), fxDown(.0028 + px, max(0., .0028 - px), length(d))) * min(1., .0022 / px); F = max(F, p * step(a, .45) * (.18 + .90 * fxLit(b * 5. + a * 2. + dot(H, vec2(1.3, -.9)), .7)) * (1. - all) * mix(vec3(1.), fxSpec(base + b * .2), .35)); }
      F = F * 1.08 + (.13 + .17 * round3) * fxSpec(base + .08 * fxNoise(u * 6.)); tone = mix(.64, .60 + .35 * solid, all);
    `, last: ` lit += F * .24 * (1. - lit);
    ` },

  // mirror foil: soft upright bands of silver and shadow, and near the light narrow streaks through all colors (photos of reverse holos of 2007 to 2010: Piplup and Scyther of Majestic Dawn, Munchlax, Duskull SH2)
  // a[1]: 1 basic Energy; 2, since 2015: three to five narrow streaks from top to bottom, white with one color on each side, and the print between them dark and deep (photos of five Evolutions cards, scans of Ace Trainer 69, Marowak 78 and Double Crisis); 3 the same on Evolutions, where the golden bar under the picture is flat; 4 to 8 Trainers and special Energy of 2007 to 2011 (fxHead); 9 the same on Evolutions' Double Colorless Energy: the front ball is flat, the one behind it lets a little through, and the signs in the flat bar are foil
  mirror: { name: 'Mirror', rest: 0.82, last: `
      if (fxa.y > 8.5) { float k = max(c.r, max(c.g, c.b)), L = dot(c, vec3(.3, .59, .11)), o = .55 + .45 * smoothstep(.16, .50, k), w = smoothstep(.62, .72, u.y); vec3 G = F * o / mix(o, .12 + .72 * smoothstep(.32, .80, k), w), q = min(vec3(1.), lit * max(vec3(.07), 1. - F * (1. - .42 * L)) / max(vec3(.07), 1. - G * (1. - .42 * L))); q += G * .17 * w * (1. - q) * (1. - .6 * L); lit = mix(lit, q, smoothstep(.20, .36, k)); } // behind the text the gray ground is foil like above, only the letters aren't
      lit *= fxDeep(c, .26); lit = mix(lit, max(lit, F), (abs(fxa.y - 2.5) < 1. || fxa.y > 8.5 ? .85 : .45) * smoothstep(.45, .90, max(F.r, max(F.g, F.b)))); m *= (1. - (abs(fxa.y - 1.) < .5 ? fxBall(c, u) : .85 * fxFlat(c, u))) * (1. - fxHead(c, u));
      if (abs(fxa.y - 3.) < .5) m *= smoothstep(-.002, .002, max(abs(u.x - .5) - .357, abs(u.y - .799) - .0235));
      if (fxa.y > 8.5) { m *= (1. - fxDown(.239, .235, length(u - vec2(.506, .905)))) * (1. - .7 * fxDown(.157, .152, length(u - vec2(.592, .640)))); m = max(m, fxDown(.042, .038, min(length(u - vec2(.135, .125)), length(u - vec2(.238, .125))))); }
    `, draw: `
      float x = H.x + .014 * sin(u.y * 4.3 + 1.) - .05 * H.y, n = fxNoise(vec2(x * 7.5 + 31., 2.)), b = smoothstep(.28, .92, n + .22 * fxNoise(vec2(x * 23. + 9., 5.)) - .06);
      F = vec3(.10 + .50 * b) * (.72 + .28 * fxLit(H.y * .3 + .5, 1.)) * mix(vec3(1.), fxSpec(x * 1.9 + H.y * .12 + .52), .40) + fxSoft(x * 2.9 + 40.45, .27) * .95 * exp(-H.y * H.y * .8) * (.75 + .40 * fxNoise(u * vec2(26., 9.))); tone = mix(.64, 1., b);
      if (abs(fxa.y - 2.5) < 1. || fxa.y > 8.5) { float hair = .86 + .14 * fxNoise(vec2(u.x * 260., u.y * 3.)); vec3 s = fxBeams(x * 4.3 + 12.3 + fxa.w * 9., .34); F = vec3(.07 + .30 * b) * mix(vec3(1.), fxSpec(x * 1.4 + H.y * .1 + fxa.w), .55) + (mix(s, vec3(1.), .32) * smoothstep(.02, .30, s.r + s.g) * 1.28 + fxSoft(x * 2.3 + 5.7, .12) * .8) * exp(-H.y * H.y * .3) * (.45 + .55 * exp(-H.x * H.x * 2.5)) * hair; tone = mix(.66, 1., b); }
    ` },

  // Reverse holos of 2011 to 2016: the card's type in all sizes, like stickers on each other, each with an outline. signs is the sheet of the type here (typesheet.js): red the lines and what's solid in a sign, green the
  // darker half of a ball, or the glow at the edge of a Darkness sign. Upright bands of light; where one crosses a line, its color comes a little later there (photo of Articuno, Roaring Skies 16, and scans of all types)
  symbols: { name: 'Type symbols', rest: 0.71, tint: 1., last: `
      lit *= fxDeep(c, .28); { float k = smoothstep(.34, .85, max(F.r, max(F.g, F.b))); lit = mix(lit, mix(max(lit, F), F * mix(vec3(1.), c / max(max(c.r, max(c.g, c.b)), .01), .3) * 1.08, .55), .60 * k * (abs(abs(fxa.x - 7.5) - 1.5) < .5 ? .60 - .30 * smoothstep(1.08, 1.12, u.y) : 1.)); } if (abs(fxa.x - 7.5) > 1. && fxa.x > 5.5 && fxa.x < 9.5) lit += F / (.12 + .72 * smoothstep(.32, .80, max(c.r, max(c.g, c.b)))) * .52 * (1. - lit) * smoothstep(.62, .22, dot(c, vec3(.3, .59, .11))) * (fxa.x > 8. ? smoothstep(.04, .14, dot(c, vec3(.3, .59, .11))) * (1. - .35 * smoothstep(1.08, 1.12, u.y)) : 1. - .40 * smoothstep(1.08, 1.12, u.y)); // on Darkness and Dragon cards the light comes through the dark print, most of all on the lines
      if (abs(abs(fxa.x - 7.5) - 1.5) < .5) lit = mix(lit, min(vec3(1.), c / (1. - F * .22)), fxInk(c)); // the white letters and the energy symbols of Darkness and Dragon cards (6 and 9) are opaque ink
      m *= 1. - .85 * fxFlat(c, u) * step(.5, abs(fxa.x - 7.)) * step(fxa.x, 10.5); // on Metal cards and Trainers what is pale is foil, too
      if (fxa.y > .5) { float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)), sign = fxDown(.034, .031, length(u - vec2(.904, .088))) + step(1.5, fxa.y) * fxDown(.034, .031, length(u - vec2(.830, .088))), word = step(u.x, .45) * max(fxDown(.62, .45, lo), smoothstep(.12, .25, hi - lo)); // special Energy: the silver bar above the picture is flat, but not the word and the signs in it, nor the little bar below (scans of Double Colorless and Mystery Energy)
        m *= u.y < .137 ? max(sign, word) : 1.; m = max(m, .9 * fxDown(.0215, .0195, length(vec2(max(0., abs(u.x - .253) - .163), u.y - .1645)))); }
    `, draw: `
      float w = clamp(210. / fxW, .08, .5), x = H.x + .006 * sin(u.y * 4.3 + 1.) + .02 * H.y, n = .48 + .27 * sin(x * 11.8 + 1.5 * sin(x * 4.3 + 1.2)) + .60 * (fxNoise(vec2(x * 15. + 9., 5.)) - .5) + .22 * (fxNoise(vec2(x * 41. + 2., 8.)) - .5), dark = 1. - smoothstep(.28, .66, n), edge = 4. * dark * (1. - dark), fine = fxNoise(vec2(x * 62. + 4., u.y * 1.2)), near = 1.15 * exp(-H.y * H.y * 1.2) * (.80 + .35 * fxNoise(u * vec2(90., 40.)));
      vec2 T = texture2D(signs, vec2(u.x, 1. - u.y * .7159)).rg; float line = smoothstep(.5 - w, .5 + w, T.r), dim = T.g * (1. - line), black = step(abs(abs(fxa.x - 7.5) - 1.5), .5), seen = mix(.22, 1., dark) * (1. - .35 * step(u.y, .15));
      // upright bands: cream where it's bright, blue gray where it's dark, stripes of every color where one goes over into the other. The signs are seen in the dark ones
      vec3 hue = fxSpec(x * 7.5 + .16 * n + .02), light = mix(vec3(1., .78, .50), hue, .24) * (1. - dark) * (.31 + .16 * fine) + hue * edge * (.40 + .30 * fine) + mix(vec3(.40, .60, 1.), fxSpec(x * 9. + .55), .45) * dark * (.14 + .26 * smoothstep(.45, .85, fine));
      F = light * near * mix(1. - .30 * dim * seen, mix(.97, .55, dark), line) + .02; if (black > .5) F += (line * .42 + dim * .12) * (.30 + .70 * (1. - dark) + .5 * edge) * mix(vec3(1., .86, .62), hue, .45) * near;
      tone = mix(.90, .66, dark) * (1. - (.52 - .20 * step(abs(fxa.x - 7.5), 1.) * smoothstep(1.08, 1.12, u.y)) * line * seen) * (1. - .16 * dim * seen * (1. - black)); // the small print at the bottom of Metal and Colorless cards stays easy to read
    ` },

  // tiles that point up, each with the type
  // On Trainers and Special Energy the sign is a disc: the ball, turned on some tiles, or the star of Colorless is left light in it (photo of Professor Laventon 162, scan of Aurora Energy 186). There the tiles begin lower or higher, and the bars with the rules are flat.
  chevron: { name: 'Chevron tiles', rest: 0.79, last: `
      if (fxa.y < .75) {
        float s = .8 / fxW; vec2 b = abs(vec2(u.x + .35 * (u.y - 1.287), u.y) - vec2(.652, 1.287)) - vec2(.2785, .0155); m *= smoothstep(-s, s, length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .045);
        b = abs(vec2(u.x + .35 * (u.y - .773), u.y) - vec2(.502, .7715)) - vec2(.415, .0150); if (fxa.y > .25) m *= smoothstep(-s, s, length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .035);
      }
    `, draw: `
      // measured on scans of two Litwick (Rebel Clash and Lost Origin, the same to the tile): columns .1243 wide from .065 on, a roof every .1625, every other column .067 lower
      float x = (u.x - .065) / .1243, col = floor(x), dx = (fract(x) - .5) * .1243, y = u.y - .103 - (fxa.y < .75 ? .027 : fxa.y > 1.5 ? -.051 : 0.) - .067 * mod(col, 2.) - abs(dx) * .60, row = floor(y / .1625), t = fxH(vec2(col, row) + 4.), t2 = fxH(vec2(row, col) + 9.), roof = fract(y / .1625) * .1625, px = 1. / fxW;
      float side = .06215 - abs(dx), line = max(fxDown(.0035 + px, max(.0015, .0035 - px), side), fxDown(.0050 + px, max(.002, .0050 - px), min(roof, .1625 - roof))) * clamp(1.5 - 2.6 * px / .005 * .25, .35, 1.), m; vec2 q = vec2(dx, roof + abs(dx) * .60 - .095);
      if (fxa.y > .75 && fxa.y < 1.5) m = fxSign(q / .080, fxa.x, .080 * fxW);
      else { float d = length(q), light; if (fxa.y > 1.5) light = fxSign(q / .066, fxa.x, .066 * fxW); else { q = fxTurn(t2 < .45 ? 0. : t < .5 ? .75 : -.75) * q; light = max(max(fxDown(.0022 + px, .0022 - px, abs(q.y)) * step(.0095, d), fxDown(.0021 + px, .0021 - px, abs(d - .0097))), fxDown(.0044 + px, .0044 - px, d)) * clamp(1.4 - 60. * px, .3, 1.); } m = fxDown(.0392 + px, .0392 - px, d) * (1. - .92 * light); }
      float l = fxLit(t + H.x * (.5 + .5 * t2) + H.y * (.8 - .5 * t2), 1.), s = mix(t2, l, .6), grain = .90 + .20 * fxNoise(vec2(u.x * 320., u.y * 130.)); // every tile leans its own way
      F = (.05 + .30 * s) * grain * mix(vec3(1.), fxSpec(H.x * .75 + H.y * .95 + t * .22 + .1), .50) * (1. - .55 * m) * (1. - .45 * line); tone = mix(.70, 1.04, s) * mix(1., abs(fxa.y - 1.) < .1 ? .72 : .80, m) * mix(1., .80, line);
      float bars = step(abs(fxa.y - 1.), .1) * max(step(.055, u.x) * step(u.x, .945) * step(abs(u.y - .688), .020), step(.028, u.x) * step(u.x, .958) * step(abs(u.y - 1.222), .021)); F *= 1. - .9 * bars; tone = mix(tone, 1., bars);
    ` },

  // The mosaic of Scarlet & Violet's reverse holos: signs is the sheet of the card's type here (mosaic.js). Under a scanner the joints are darker than the stones; where a lamp shines on it they get as bright and it dissolves.
  tiles: { name: 'Pebble tiles', rest: 0.82, tint: .55, last: `
      if (fxa.z > 2.5) lit = fxLetters(c, lit, u);
      { // what isn't foil, as in the masks: outside of the frame with its round corners, and the picture with its frame. On a Pokémon the silver bars, the type at the top, weakness and retreat, what's white. Trainers and special Energy: fxPlate.
        float s = .8 / fxW, lo = min(c.r, min(c.g, c.b)), one = step(1.5, fxa.z), gray = 1. - step(.75, abs(fxa.x - 7.5)); vec2 q = vec2(u.x - .7375, u.y - 1.2224), b = abs(u - vec2(.4986, .4161)) - vec2(.427, .2851), o = max(abs(u - vec2(.4988, .6987)) - vec2(.4433, .6425), 0.);
        m *= fxDown(.018 + s, .018 - s, length(o)) * (1. - one * fxDown(s, -s, max(b.x, b.y)));
        if (one > .5) {
          float n = clamp(floor(q.x / .0395 + .5), 0., 3.), flat1 = max(fxDown(.0041 + s, .0041 - s, abs(abs(q.y) - .0259)), fxDown(s, -s, abs(q.y) - .026) * max(fxDown(.021 + s, .021 - s, abs(u.x + 1.3 * q.y - .580)), fxDown(.003 + s, .003 - s, abs(u.x - .287))));
          flat1 = max(flat1, fxDown(.0353 + s, .0353 - s, length(u - vec2(.9134, .0845))));
          // the circles of retreat and resistance, as many as the picture has: a circle is there where its sign is dark next to its light ground
          flat1 = max(flat1, fxDown(.0165 + s, .0165 - s, length(q - vec2(n * .0395, 0.))) * fxDark(vec2(.7265 + n * .0395, 1.2169), vec2(.7375 + n * .0395, 1.2224))); flat1 = max(flat1, fxDown(.0165 + s, .0165 - s, length(q + vec2(.3005, 0.))) * fxDark(vec2(.4245, 1.2184), vec2(.4445, 1.2284)));
          if (fxa.x < 8.5) flat1 = max(flat1, fxDown(.0165 + s, .0165 - s, length(q + vec2(.5648, 0.)))); m *= (1. - fxBar(u)) * (1. - flat1) * (1. - fxFlat(c, u) * (1. - gray));
        }
      }
    `, draw: `
      vec2 T = texture2D(signs, vec2(u.x, 1. - (u.y - .0955 * fxa.y) * .7159)).rg; float w = clamp(210. / fxW, .08, .5), stone = smoothstep(.5 - w, .5 + w, T.r), box = max(fxa.y, step(.057, u.x) * step(.70, u.y) * step(u.y, fxa.z < 1.5 ? 1.255 : 1.203));
      float top = (1. - step(1.5, fxa.z)) * step(u.y, .1), bare = top > .5 ? .74 : mix(.78, T.g, stone) * mix(1.09, 1., box), x = dot(H, vec2(.55, .80)); // how much of the foil the ink leaves: it's a little thicker behind the text
      F = (fxBeams(x * 1.9 + 40.55, .80) * .55 + .16 * fxLit(x * .8 + .2, 1.)) * bare * 1.08 * (1. - .5 * top) + .02; F = mix(F, vec3(max(F.r, max(F.g, F.b))), .3); tone = 1.11 - 1.72 * (bare - .3) * (bare - .3);
    ` },

  // like brushed metal: fine level scratches as wide as the picture, some of them bright for a while; the rainbow runs across it (photos of Snivy, Dratini, Dragonair and Salamence of Dragon Vault)
  tinsel: { name: 'Tinsel', loose: true, rest: 0.9, last: `
      { float k = max(F.r, max(F.g, F.b)); lit = mix(lit, c * (.90 * (1. - k) + F * 1.40) + F * F * .55 * (1. - c), .75); } // ink on metal: the streaks are bright on light colors too
    `, draw: `
      float h = H.x * .95 + H.y * .42 + .10 * fxNoise(u * vec2(2.1, 5.) + 3.), zone = .42 + .58 * fxLit(H.x * .42 + H.y * .22 + .12 * fxNoise(u * 2.3 + 7.) + .02, 1.);
      for (int k = 0; k < 3; k++) { float f = float(k), n = k == 0 ? 74. : k == 1 ? 131. : 236., y = u.y * n + f * .37, j = floor(y), a = fxH(vec2(j, 1.7 + f)), v = u.x * mix(.9, 4.2, a * a) + fxH(vec2(j, 9.3 + f)) * 7., e = fract(v), s = fxH(vec2(floor(v) + 3., j + f * 31.)), far = clamp(n / fxW * 1.7 - .35, 0., 1.);
        float thin = mix(fxDown(.5, .06, abs(fract(y) - .5) * (1.25 - .5 * s)), .42, far), run = smoothstep(0., .22, e) * fxDown(1., .45, e), l = step(.45, s) * run * mix(.18, 1., max(0., s * 1.82 - .82)) * (.30 + .70 * fxLit(s * 5. + H.y * 1.5 + H.x * .4, .9)); l = mix(l, .16, far * .45);
        F += mix(fxSpec(h + (s - .5) * .14), vec3(1.), .16 + .52 * l * step(.74, s)) * thin * l * (k == 0 ? 2.1 : k == 1 ? 1.5 : .80); }
      F = F * zone + fxSpec(h) * (.12 + .20 * zone); tone = .86;
    ` },

  // thin upright lines, one color after the other (fxUpright)
  line: { name: 'Vertical lines', rest: .83, tint: 1, draw: `
      F = fxUpright(u, H); float n = 118., f = fract(u.x * n), k = clamp(n / fxW * 1.8 - .5, 0., 1.); tone = mix(.66 + .24 * smoothstep(0., .14, f) * fxDown(.84, .66, f), .815, k); // a little darker between the lines
    ` },

  // sheen. On holos of XY a broad band that falls to the right, brushed (photos of Jirachi and Swellow, Roaring Skies; Bulbapedia: "from bottom right to top left"). 1: on Pokémon-EX many narrow upright beams, and the
  // field with the text and the name are printed flat (photos of Leafeon-EX, Pikachu-EX XY84 and XY174). 2: rising, on Pokémon-V; 3: the same twice as broad and soft.
  sheen: { name: 'Sheen', rest: 0.92, grit: 'fxa.y > 1.5 ? 0. : .5', tint: .80, last: `
      if (fxa.y > .5 && fxa.y < 1.5) m *= 1. - .93 * fxPanel(u) * step(1.5, fxa.z);
    `, draw: `
      if (fxa.y > .5 && fxa.y < 1.5) { float x = H.x + .012 * sin(u.y * 4. + 1.) + .03 * H.y, g = fxH(vec2(floor(u.x * 150.), 3.)), zone = .40 + .60 * fxLit(H.x * .85 + .16 * fxNoise(vec2(u.y * 3., x * 5.)) + .06, .9);
        float n = fxNoise(vec2(x * 31. + 9., 2.)), n2 = fxNoise(vec2(x * 11. + 4., 7.));
        F = fxSpec(x * 1.55 + .30 + .30 * n2 + .10 * H.y + .05 * sin(u.y * 9.)) * smoothstep(.34, .92, n * .62 + n2 * .50) * zone * (.84 + .16 * g) * 1.10 + .10 * n * zone + .03; tone = .82; }
      else if (fxa.y > 1.5) { F = fxa.y > 2.5 ? fxRise(u, H * .52) * .66 + .03 : fxRise(u, H) * .92 + .03; tone = .90; } // on Pokémon-V; twice as broad and soft on the Trainer Gallery's cards without texture (photo of Jolteon TG4)
      else { vec2 v = vec2(.707, -.707); float a = dot(u, v), x = dot(H, v), b = fxH(vec2(floor(a * 99.), 2.)), e = fxNoise(vec2(a * 46., dot(u, v.yx) * 4.)) - .5;
        F = fxBeams((x + .035 * e) * 3.3 + 40.4, .46) * (.80 + .5 * e) * (.76 + .22 * b) + .07 * fxSpec(x) + .035; tone = .90; }
    ` },

  // like sheen, but level: soft bands that move up and down
  // level bands of light at odd distances, a broad one or two and some narrow, clear between them. Each goes through a part of the rainbow, which one shifts from left to right, and its edge is frayed by fine upright brushing
  // (photos of eight holos of Paldean Fates and Temporal Forces, of Pikachu 62, Paldea Evolved, and Sylveon 40, Prismatic Evolutions)
  mirage: { name: 'Mirage', rest: 0.795, grit: .15, tint: .80, draw: `
      float hair = mix(fxNoise(vec2(u.x * 170., u.y * 7.)), .5, clamp(170. / fxW * 1.6 - .3, 0., 1.)), y = .020 * sin(u.x * 5. + 1.) - H.y + .020 * (hair - .5);
      for (int j = 0; j < 2; j++) { float k = float(j), g = y * (k < .5 ? 1.05 : 2.6) + 40.68 + k * 7.45, i = floor(g), r = fxH(vec2(i, 3.1 + k)), q = fxH(vec2(i, 7.7 + k)), w = k < .5 ? mix(.13, .20, r) : mix(.09, .15, r), c = (fract(g) - .30 - .40 * q) / w;
        F = max(F, mix(fxSpec(.10 + (r - .5) * .7 + .20 * c * (q > .5 ? 1. : -1.) - .30 * H.x), vec3(1.), .10) * fxDown(1.05, .55, abs(c)) * (k < .5 ? .72 + .28 * q : .70 * smoothstep(.35, .70, q))); }
      F = F * (.74 + .52 * hair) * .95 + .03; tone = .80 - .16 * fxEdge(u);
    ` },

  // water web: bands like light on the ground of a pool, rising steeply to the right, in loops and with ragged edges, a whole rainbow across each. Between them the print is plain and a little darker
  // (photos of Uxie, Unified Minds; Espeon-GX, Sun & Moon; Solgaleo & Lunala-GX, Cosmic Eclipse; scan of Popplio, Sun & Moon 39)
  web: { name: 'Water web', loose: true, rest: 0.91, grit: .4, tint: .80, last: `
      if (fxa.y > 1.5) lit = mix(lit, c * .8, (1. - smoothstep(.40, .84, max(c.r, max(c.g, c.b)))) * step(.605, u.y) * step(u.y, .71)); // the rule of a Prism Star card is black ink, like all text (photo of Celebi 19)
    `, draw: `
      F = fxPool(u, H) * (abs(fxa.y - 1.) < .5 ? .60 : .98) + .045; tone = .88; // 1: Cosmic Eclipse's Pokémon with their Trainers, quieter. 2: Prism Star
    ` },

  // cracked ice: splinters with sharp corners, from small ones to a tenth of the card, each brushed its own way. A few flash white and yellow, most stay dim (photos of Cobalion BW72, Emboar 19, Frost Rotom RT2, Ninetales 7)
  ice: { name: 'Cracked ice', loose: true, rest: 0.75, through: 1.22, last: `
      { float k = max(F.r, max(F.g, F.b)); lit = mix(lit, c * (.90 * (1. - k) + F * 1.45) + F * .30 * (1. - c), .80); } // the print is thin ink on metal: on white the splinters show their own color
    `, draw: `
      vec2 v = u + .0056 * sin(u.yx * 34.2 + vec2(0., 2.)); float edge; vec3 i = fxSplinter(v, edge); edge *= fxW;
      float r = fxH(i.xy + i.z * 7.3), s = fxH(i.yz + i.x * 3.1), t = fxH(i.zx + i.y * 5.7), g = fract(dot(v, fxTurn(r * 6.28) * vec2(5.6, 0.)) + t), sweep = .55 + .45 * abs(g * 2. - 1.), l = fxLit(r * 3. + dot(H, vec2(s, t) * 2.6 - 1.3), .52) * sweep; l *= .25 + 1.05 * t;
      vec3 hue = fxSpec(dot(H, vec2(.62, .46)) + (s - .5) * .46 + .12 * g + .1); F = mix(hue, vec3(1.), .08 + .58 * smoothstep(.55, 1.05, l)) * (.07 + .13 * s * sweep + 1.55 * l); F *= mix(1., .62 + .38 * smoothstep(0., 1.6, edge), clamp(fxW / 420., 0., 1.)); tone = .60 + .30 * s;
    ` },

  // crosshatch: a square grid of tiny dots, standing on its corner. Single rows of dots light up, falling ones in some patches and rising ones in others, in one color after the other, and it's dark between them (photos of Scyther, Leafeon, Jolteon and the league's Energy cards)
  crosshatch: { name: 'Crosshatch', loose: true, rest: 0.85, last: `
      { float k = max(F.r, max(F.g, F.b)); lit = mix(lit * fxDeep(c, .25), c * (.92 * (1. - k) + F * 1.45) + F * .30 * (1. - c), .55); } m *= (1. - (abs(fxa.y - 1.) < .5 ? fxBall(c, u) : .85 * fxFlat(c, u))) * (1. - fxHead(c, u)); // a[1]: basic Energy, Trainers
    `, draw: `
      vec2 w = vec2(u.x + u.y, u.x - u.y) * .7071, h = vec2(H.x + H.y, H.x - H.y) * .7071; float n1 = fxNoise(w * vec2(4.2, 5.4) + 3.), n2 = fxNoise(w.yx * vec2(4.2, 5.4) + 17.), tiny = 1. / (.0050 * fxW), fine = 1. - smoothstep(.45, .90, tiny); float hue = h.y * 1.15 + h.x * .50 + .75 * n1; F = vec3(0.);
      vec2 lit2 = vec2(fxLit(h.x * .62 + n1 * .95 + .02, 1.), fxLit(h.y * .62 + n2 * .95 + .36, 1.));
      for (int k = 0; k < 2; k++) { float pitch = k == 0 ? .0050 : .0104, px = 1. / (pitch * fxW); vec2 g = w / pitch, i = floor(g), f = abs(fract(g) - .5), a = vec2(fxH(vec2(i.y, 1.3)), fxH(vec2(i.x, 5.1))), b = vec2(fxH(vec2(i.y, 7.9)), fxH(vec2(i.x, 3.7)));
        vec2 l = (.08 + 1.25 * a * a) * smoothstep(.46, 1.02, lit2 + (b - .5) * .40 + (vec2(fxNoise(vec2(w.x * 11., i.y * 1.7)), fxNoise(vec2(w.y * 11., i.x * 1.7 + 40.))) - .5) * 1.05), row = mix(vec2(fxDown(.54, .14, f.y), fxDown(.54, .14, f.x)), vec2(.62), clamp(px * 1.3 - .25, 0., 1.)); float dots = mix(.30 + 1.20 * fxDown(.60, .10, length(fract(g) - .5)), 1., clamp(px * 2.2 - .5, 0., 1.));
        F += (k == 0 ? fine : 1. - .86 * fine) * dots * (l.x * row.x * mix(fxSpec(hue + b.x * .09), vec3(1.), .04 + .26 * l.x) + l.y * row.y * mix(fxSpec(hue + .10 + b.y * .09), vec3(1.), .04 + .26 * l.y)); }
      F = F * 1.65 + .03; tone = .68 + .20 * max(lit2.x, lit2.y);
    ` },

  // confetti: blocky flakes edge to edge like a mosaic, .015 to .025 wide. Most are dull and only a little brighter or darker than each other; every fourth lights up, whole areas in related colors, and the print shows through it (photo of Pikachu, McDonald's 2018; those of 2023 to 2026 look the same in a binder). 1: Trading Card Game Classic, finer and loose
  confetti: { name: 'Confetti', loose: true, rest: 'fxa.y > .5 ? .98 : .88', through: 1.04, last: `
      if (fxa.y < .5) { float k = max(F.r, max(F.g, F.b)); lit = mix(lit, c * (1. - .75 * k + F * 1.55) + F * .26 * (1. - c), smoothstep(.04, .30, k)); }
    `, draw: `
      if (fxa.y < .5) {
        vec2 v = u + .0016 * (vec2(fxNoise(u * 900.), fxNoise(u * 900. + 9.)) - .5) * smoothstep(500., 1000., fxW), g = v / .0180, i = floor(g), f = fract(g), id = i; float far = 9.;
        for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), h = vec2(fxH(i + o + 3.), fxH(i + o + 8.)), d = abs(o + .5 + (h - .5) * .86 - f); float w = max(d.x * (.75 + .5 * h.y), d.y); if (w < far) { far = w; id = i + o; } }
        float a = fxH(id + 1.7), b = fxH(id + 4.1), s = fxH(id + 9.3), l = fxLit(a * 5. + dot(H, (vec2(b, s) - .5) * 4.6), .42) * (.30 + .70 * exp(-1.4 * dot(H, H))), h = dot(H, vec2(.50, .60)) + .30 * fxNoise(u * 3.1 + 5.);
        F = mix(fxSpec(h + (b - .5) * .46), vec3(1.), .12 + .26 * s) * 1.05 * l + .02; tone = .79 + .18 * s;
      } else {
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = (.0300 - k * .0065) * (1. - .45 * step(.5, fxa.y)), px = 1. / (pitch * fxW); vec2 g = fxTurn(k * .7 + .15) * u / pitch + k * 7.5, id = floor(g); float a = fxH(id + 3.), b = fxH(id + 8.), c = fxH(id + 1.);
        vec2 q = fxTurn((a - .5) * 2.4) * (fract(g) - .5 - (vec2(b, c) - .5) * .26); q.x += q.y * (c - .5) * .9; float s = .30 + .15 * b, m2 = 1. - smoothstep(s - px * .5, s + px * .5, max(abs(q.x), abs(q.y) * (1. + .7 * a))), l = fxLit(a * 5. + dot(H, vec2(b, c) * 3.4 - 1.7), .46);
        F = mix(F, (.03 + .12 * c + .97 * l * (.60 + .40 * b)) * mix(vec3(1.), fxSpec(b * 1.3 + a + dot(H, vec2(.4, .3))), .45 + .52 * l), m2 * (1. - .25 * k)); }
      F += .03; tone = .92; }
    ` },

  // Balls or symbols. fxa.y 0: rows of balls in two sizes, bright lines pressed on top of the ink over the whole card (Black Bolt, White Flare). 1: one disc of thicker ink behind the text, with the sign left open; Team Rocket's R is that ink itself (Ascended Heroes). 2: one smooth ball there, and around it facets of fine grooves (Prismatic Evolutions). Their sheets: balls.js
  parallel: { name: 'Ball and symbol pattern', rest: 'fxa.y > 1.5 ? .765 : fxa.y > .5 ? .725 : .81', over: 'fxa.y < .5 ? .38 : 0.', last: 'if (fxa.z > 2.5) lit = fxLetters(c, lit, u); if (fxa.y > .5) m *= 1. - fxBar(u); else if (m < .39) m *= min(1., 9. * max(fxTop.r, fxTop.g));', draw: `
      if (fxa.y < .5) {
        float y = (u.y - .803) / .1967 + .5, row = floor(y), x = (u.x - .204) / .1985 + .5, col = floor(x), s = mod(col + row, 2.) > .5 ? .1938 : .1143, w = clamp(105. / (s * fxW), .08, .5); // the small ones are .59 as large
        vec2 q = vec2(fract(x) - .5, .5 - fract(y)) * vec2(.1985, .1967) / s, T = texture2D(signs, .5 + clamp(q, -.5, .5)).rg * step(max(abs(q.x), abs(q.y)), .47); float line = smoothstep(.5 - w, .5 + w, T.r), top = smoothstep(.5 - w, .5 + w, T.g) * (1. - line) * mix(.30 + .60 * fxNoise(u * 420.), .60, clamp(330. / fxW * 1.6 - .4, 0., 1.));
        float l = .34 + .66 * exp(-2.6 * dot(H, H)) * (.72 + .28 * fxLit(col * .37 + row * .21 + H.x * .6, 1.)), k = line + .55 * top * (1. - .75 * fxSay); vec3 hu = mix(vec3(1.), fxSpec(H.y * 1.1 + H.x * .7 + .06 * col), .42);
        F = vec3(.07) + (.10 + .16 * fxLit(H.y * .5 + H.x * .4 + .1, 1.)) * mix(vec3(1.), fxSpec(H.y * .8 + H.x * .5), .5) * (1. - k) + k * l * .95 * hu; fxTop = k * l * .34 * hu; tone = mix(.82, 1.12, k);
      } else if (fxa.y < 1.5) {
        vec2 q = (u - vec2(.5, .949)) / .5043; float w = clamp(105. / (.5043 * fxW), .08, .5), sign = smoothstep(.5 - w, .5 + w, texture2D(signs, .5 + clamp(vec2(q.x, -q.y), -.5, .5)).r), ink = abs(fxa.x - 13.) < .5 ? sign : fxDown(.2203 + .7 / fxW, .2203 - .7 / fxW, .5043 * length(q)) * (1. - sign), l = fxLit(H.x * .4 + H.y * .4 + .1, 1.);
        F = (vec3(.03) + (.06 + .30 * l) * mix(vec3(1.), fxSpec(H.y * .8 + H.x * .5), .4) + fxLevels(u, H, .62) * .36) * (1. - .92 * ink) * (1. - .6 * fxSay); tone = mix(.65 - .28 * fxSay, 1.16, ink); fxSilver = ink; // the disc: dull in the light, and lighter than the mirror around it where there is none
      } else {
        vec2 at = vec2(u.x, 1. - u.y * .7159); vec3 T = texture2D(signs, at).rgb; vec2 d = T.gb * 2. - 1.; float w = clamp(210. / fxW, .08, .5), ball = smoothstep(.5 - w, .5 + w, T.r), box = step(.058, u.x) * step(u.x, .937) * step(.70, u.y) * step(u.y, 1.1975);
        float turn = .4 + 2.4 * H.x + 1.9 * H.y, l = .5 + .5 * dot(d, vec2(cos(turn), sin(turn))), way = .5 * atan(d.y, d.x), hair = mix(.5 + .5 * cos(6.2832 * dot(u, vec2(cos(way), sin(way))) * 165.), .5, clamp(165. / fxW * 2.6 - .35, 0., 1.)), s = fxLit(H.y * .5 + H.x * .35 + .1, 1.); // which way a facet's grooves run says when it lights up
        F = (.05 + (.06 + .50 * l * (.35 + .65 * s)) * (.80 + .40 * hair) * (1. - .45 * box) * mix(vec3(1.), fxSpec(H.y * .9 + H.x * .6 + .35 * l), .62)) * (1. - ball) + ball * (.08 + .34 * fxLit(H.x * .5 + H.y * .6 + .35, 1.)) * mix(vec3(1.), fxSpec(H.y * .7), .3);
        tone = mix(.74 + .12 * l - .34 * fxSay, .95, ball) + .17 * texture2D(signs, at, 2.5).r; fxSilver = ball; } // the picture of these cards has the ball in it already, darker and blurred: that's made up for
    ` },

  // etched, with the stripes of its time on top
  etched: { name: 'Etched', rest: 'fxa.y > 1.5 ? .86 : .96', grit: 'fxa.y > 1.5 ? 0. : .75', tint: 'fxa.y > 1.5 ? .70 : .50', draw: `
      if (fxa.y > 1.5) { float vmax = step(2.5, fxa.y) * step(fxa.y, 3.5), star = step(3.5, fxa.y) * step(fxa.y, 4.5), soft = step(4.5, fxa.y), g = mix(fxRidges(u, mix(150., 178., max(vmax, soft)), mix(.24, .10, vmax)), mix(fxNoise(u * vec2(120., 96.)), .5, clamp(120. / fxW * 2.6 - .3, 0., 1.)), star), deep = mix(1., .4, soft);
        F = fxRise(u, H * mix(1., .62, soft) + vec2(.035, .035) * deep * (g - .5)) * (1.08 + .62 * deep * (g - .5)) + .03 * g * deep; tone = .84 + .06 * deep * (g - .5); } // 2020 to 2023: the bands of Pokémon-V over fine ridges
      else { vec4 e = fxGrain(u, H); vec3 B = fxa.y > .5 ? fxColumns(u, H, 330.) * .85 : fxBeams(dot(H, vec2(.6, -.8)) * 2.6 + 40.4, .6) * .34; F = e.rgb + B * (.55 + .45 * e.w); tone = .90 + .10 * e.w; }
    ` },

  // etched gold: grooves full of fine glitter. 2: 2017 to 2019, deep amber, sandy glitter that flares up near the light (photos of Full Face Guard and Crystal Cave, Evolving Skies, which are made alike). 1: the ones from before 2017, a gold frame with slanting grooves, over the whole card narrow upright beams, and a large pale ball behind the text (photo of VS Seeker, Roaring Skies)
  gold: { name: 'Etched gold', rest: 'fxa.y > 1.5 ? .81 : fxa.y > .5 ? .85 : .93', grit: .75, words: 1, draw: `
      if (fxa.y > .5 && fxa.y < 1.5) {
        float px = clamp(105. / fxW * 2.6 - .35, 0., 1.), rim = step(min(min(u.x, 1. - u.x), min(u.y, 1.397 - u.y)), .045), k = rim > .5 ? (u.x * .62 + u.y * .78) * 105. : u.y * 78. + .4 * fxH(vec2(floor(u.y * 78.), 3.)), line = mix(.5 + .5 * cos(6.2832 * k), .5, px), white = 1. - smoothstep(.70, .74, abs(u.y - 1.02) / .44) ;
        float r = length(u - vec2(.5, 1.02)), ball = u.y > .74 ? (fxDown(.255, .250, r) - fxDown(.105, .100, r) + fxDown(.060, .056, r)) * step(.02, abs(u.y - 1.02) + step(r, .10)) : 0., x = H.x + .006 * sin(u.y * 5.);
        F = ((fxRays(x * 3.3 + 40.4, .14) + .25 * fxRays(x * 7.9 + 3.3, .12)) * .95 + .06 * exp(-H.x * H.x * 5.)) * (.60 + .40 * line) + vec3(1., .82, .46) * (rim > .5 ? .20 : .04) * (.45 + .55 * line) + .13 * ball * fxLit(H.x * .6 + H.y * .5 + .1, 1.); tone = mix(.76, .90, line);
      } else if (fxa.y < .5) {
      vec4 e = fxGrain(u, H); float dust = fxDust(u, 330.);
      float l = max(e.r, max(e.g, e.b)); F = vec3(1., .80, .42) * (l * .80 + .10 + .26 * fxLit(dot(H, vec2(.5, .6)) + .1, .9) + .42 * dust) + .10 * e.rgb; tone = .86 + .10 * e.w;
      } else {
      vec4 e = fxGrain(u, H); float dust = fxDust(u, 330.); dust = mix(.16, dust, smoothstep(170., 460., fxW));
      float l = max(e.r, max(e.g, e.b)), near = fxLit(dot(H, vec2(.5, .6)) + .1, .9), n = fxNoise(u * 7. + 3.); F = vec3(1., .76, .36) * (l * .34 + .03 + .12 * near + dust * (.34 + .62 * near) * (.6 + .8 * n)) + .10 * e.rgb; tone = .70 + .12 * e.w + .06 * near; }
    ` },

  // rainbow rare: the colors are printed on silver foil, and deep fine grooves run over all of it, in bows and zigzags. What moves is a silver light on the grooves, coarse sparkle, and a pale rainbow (photo of Charizard-GX, Burning Shadows 150)
  prism: { name: 'Rainbow rare', rest: 0.85, grit: .75, words: 1, tint: .35, draw: `
      vec2 e = fxCarve(u, 1.); float dust = fxDust(u, 440.); dust = mix(.16, dust, smoothstep(170., 460., fxW)); float lie = fxLit(e.y * 1.3 + dot(H, vec2(.62, .55)), .75), x = dot(H, vec2(.45, .62)) + e.y * .25;
      F = (.09 + .42 * lie * (.45 + .55 * e.x) + .08 * e.x) * mix(vec3(1.), fxSpec(x), .42) + dust * (.22 + .60 * fxLit(x * 1.2 + .1, .8)) * mix(vec3(1.), fxSpec(x + .2), .4); tone = mix(.79, .91, e.x);
    ` },

  // beams that rise to the right, and small stars that flash only where the light is close: in the light of a room there are none to be seen (photos of Absol ex 135 and Voltorb ex under a lamp, of Iron Boulder ex 99 and Squawkabilly ex 75 in a room)
  stars: { name: 'Beams and small stars', rest: 'fxa.y < .5 ? .77 : .60', tint: .80, last: 'lit = fxLetters(c, lit, u); fxTop *= .35 + .65 * smoothstep(.05, .30, max(c.r, max(c.g, c.b)));', draw: `
      float x = dot(H, vec2(.66, .75)), zone = .22 + .78 * fxLit(fxNoise(u * 2.3 + fxa.w * 7.) * 1.7 + dot(H, vec2(.45, .55)), 1.);
      F = fxStreaks(u, H) * mix(1.22, .95, fxa.y) + .05 * fxSpec(x * .8 + .2) + .02; tone = .76 - .16 * fxEdge(u);
      for (int i = 0; i < 4; i++) { if (i > 2 && fxa.y < .5) break; float k = float(i), big = k > 1.5 && fxa.y < .5 ? 1. : 0., pitch = big > .5 ? .150 : k < .5 ? .072 : k < 1.5 ? .043 : .056; vec2 g = u / pitch + k * 4.3, id = floor(g); float a = fxH(id + 11.), r = fxH(id + 5.), c = fxH(id + 2.), kind = fxH(id + 17.) * (1. - .7 * big), R = .30 + .17 * a, px = 1. / (R * pitch * fxW);
        vec2 d = (fract(g) - .5 - (vec2(r, c) - .5) * (1. - 2. * R)) / R, e = abs(d), o = abs(vec2(d.x + d.y, d.x - d.y)) * .707; float s = kind < .36 ? .26 - .26 * max(e.x, e.y) - .966 * min(e.x, e.y) : kind < .92 ? max(.283 - .283 * max(e.x, e.y) - .959 * min(e.x, e.y), .235 - .283 * max(o.x, o.y) - .959 * min(o.x, o.y)) : min(.070 - min(min(e.x, e.y), min(o.x, o.y)), 1. - length(d)); // four points, solid bursts of eight, a few thin asterisks
        float star = mix(smoothstep(-.4 * px, .8 * px, s), .20 * step(length(d), 1.), smoothstep(.35, .75, px));
        fxTop += star * step(fxH(id + 23.), .80 + .2 * fxa.y - .42 * big) * fxLit(kind * 9. + dot(H, vec2(a, r) * 3. - 1.5), .72 + .73 * fxa.y) * mix((zone * .10 + 1.75 * exp(-dot(H, H) * 6.5)), 1., fxa.y) * pow(fxSpec(fxa.y > .5 ? c * 1.4 + dot(H, vec2(.5, .4)) : fxHue(H) + (c - .5) * .16), vec3(1.35)); }
      if (fxa.y > .5) { F = min(mix(fxTop, vec3(dot(fxTop, vec3(.40))), .50) * .95, vec3(.9)) + fxDots(u, H, .022, 1., .8, .10, .26, .1) * .5 + .04; fxTop = vec3(0.); tone = .42; }
    ` },

  // rows of small pyramids, ten across the card. Two opposite sides of each light up together, like a bow tie, with fine rays through all colors. What's printed in gold is flat, and so is the white field with the rule (photo of Raichu BREAK)
  squares: { name: 'Square prisms', last: `
      m *= 1. - max(smoothstep(.20, .42, min(c.r, c.g) - c.b), step(u.x, .262) * step(.125, u.x) * step(u.y, .585) * smoothstep(.78, .92, min(c.r, min(c.g, c.b))));
    `, draw: `
      vec2 g = u / .0998, id = floor(g), f = fract(g) - .5, e = abs(f); float up = step(e.x, e.y), r = fxH(id + 3.), px = 1. / (.0998 * fxW), big = max(e.x, e.y), t = (up > .5 ? f.x : f.y) / max(big, .02), far = clamp(px * 6. - .3, 0., 1.);
      float side = up > .5 ? sign(f.y) : sign(f.x), a = up > .5 ? H.y : H.x, l = fxLit(a * .95 + (r - .5) * .42 + up * .5 + t * .10 + side * .03, .52), ray = mix(.62 + .38 * fxH(vec2(floor(t * 9.), r * 9. + up)), .81, far), edge = smoothstep(0., px * 1.4 + .012, min(.5 - big, abs(e.x - e.y) * .707));
      F = (.05 + .07 * up + .80 * l * ray) * mix(vec3(1.), fxSpec(t * .42 + a * .8 + r * .25), .22 + .42 * l) * (.55 + .45 * edge); tone = mix(.80, .97, max(l, .35 * up)) * (.90 + .10 * edge);
    ` },

  // Poké Balls in six-cornered links, every other one in a row with dark lines, the ones between with light ones. Measured on eight scans of basic Energy laid on each other and on a photo of Absol: the same places on both. fxa.y 1: basic Energy, where only the colored field is foil, not the ball in it and little of the white rays, and the letters on top
  chains: { name: 'Poké Balls in chains', rest: 'fxa.y > .5 ? .82 : .79', tint: .55, last: `if (fxa.z > 2.5) lit = fxLetters(c, lit, u); m *= 1. - fxBar(u);
      if (fxa.y > .5) { float lo = min(c.r, min(c.g, c.b)), s = .8 / fxW; vec2 b = abs(u - vec2(.4988, .7421)) - vec2(.4597, .5512); m *= max(fxDown(s, -s, max(b.x, b.y)) * smoothstep(.2400 - s, .2400 + s, length(u - vec2(.4988, .7394))) * (1. - .55 * smoothstep(.62, .92, lo)), fxDown(.42, .22, lo) * step(abs(u.y - .066), .030)); }`, draw: `
      vec2 g = (u - vec2(.2113, .2859)) / .1914, s = vec2(1., 1.732), a = mod(g + s * .5, s) - s * .5, b = mod(g, s) - s * .5, h = dot(a, a) < dot(b, b) ? a : b, o = g - h, k = abs(h); float px = .5 / (.1914 * fxW), row = floor(o.y / .866 + .5), dark = 1. - mod(floor(o.x - row * .5 + .5), 2.), d = max(k.x, dot(k, vec2(.5, .866))), r = length(h), w = .0085 + px * .6;
      float line = fxDown(w + .006 + px, w + .006 - px, abs(d - .462)) + fxDown(w + px, w - px, abs(d - .382)) + fxDown(w + px, w - px, abs(r - .0900)) + (fxDown(w + px, w - px, abs(r - .2884)) + fxDown(w + px, w - px, abs(r - .1546))) * smoothstep(.0355 - w - px, .0355 - w + px, k.y) + fxDown(w + px, w - px, abs(k.y - .0355)) * step(.1546, r) * step(r, .2884); line = min(line, 1.);
      float up = clamp(1. - dark + (dark - .5) * .22 * (1. - cos(2.6 * dot(H, vec2(.5, .6)))), 0., 1.), x = dot(H, vec2(.35, .85)); // light lines and dark ones: they change a little with the light
      F = (.05 + fxBeams(x * 2.2 + 40.5, .75) * .42 + .16 * fxLit(x * .8 + .1, 1.)) * (1. - .70 * line * (1. - up)) + line * up * (.08 + .20 * fxLit(x * .8 + .1, 1.)); tone = mix(.86, .84, dark) + line * mix(-.36, .30, up);
    ` },

  // confetti: small flakes close together, each area in a color of its own that moves with the light, and a few stars among them. The gold between them is dark.
  glitter: { name: 'Confetti and gold', rest: 'fxa.y > 2.5 ? .50 : .80', last: `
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

  // rough as fine sandpaper, a spark here and there: the secret rares and shiny Pokémon-V of Sword & Shield, whose sparks have their own colors (1), and rainbow and Amazing Rares with silver ones. Dark print glitters too, black does not
  dust: { name: 'Fine glitter', rest: 0.85, tint: .85, words: 1, last: '{ float k = max(c.r, max(c.g, c.b)); lit += F * 2.6 * smoothstep(.12, .24, k) * fxDown(.62, .30, k) * (1. - lit); }', draw: `
      vec2 s = fxRough(u, 330.); float wide = fxNoise(u * 2.2 + H * 1.1 + 4.), near = exp(-dot(H, H) * 1.5), l = fxLit(s.y * 1.5 + dot(H, vec2(1.5, 1.2)) + .3 * s.x, .50) * smoothstep(-.10, .45, s.x + .12);
      vec3 hu = fxSpec(dot(H, vec2(.42, .62)) + .30 * wide + (s.y - .5) * (.4 + .9 * fxa.y) + .58);
      F = mix(vec3(1.), hu, .16 + .54 * fxa.y) * (.06 + .16 * near + (.40 + .75 * near) * l); tone = .84 + .30 * s.x;
    ` },


  // the same in gold, over fine ridges: the gold cards of Sword & Shield, and the black ones with gold lines
  golddust: { name: 'Gold glitter', rest: 0.84, words: 1, draw: `
      vec2 s = fxRough(u, 330.); float g = fxRidges(u, 200., .24), near = exp(-dot(H, H) * 1.5), l = fxLit(s.y * 1.5 + dot(H, vec2(1.5, 1.2)) + .3 * s.x, .50) * smoothstep(-.10, .45, s.x + .12);
      F = mix(vec3(1., .80, .38), fxSpec(s.y * .5 + dot(H, vec2(.4, .6))), .10 + .10 * l) * (.06 + .20 * near + .10 * g + (.32 + .66 * near) * l); tone = .84 + .34 * s.x + .05 * (g - .5);
    ` },


  // bright silver, cut into many narrow rays: upright strokes in one, falling ones in the next, so the lines run in zigzag. The small shiny Pokémon of Shining Fates (photo of Galarian Ponyta SV47)
  rays: { name: 'Silver rays', grit: .2, rest: .93, draw: `
      vec2 d = u - vec2(.5, .40); float an = atan(d.y, d.x), ray = floor(an * 3.82 + .5), s = mod(floor(an * 15.28), 2.), t = fxH(vec2(ray, 5.)), k = (s > .5 ? u.x * .99 + u.y * .10 : u.x * .55 - u.y * .84) * 138., far = clamp(138. / fxW * 1.9 - .3, 0., 1.);
      float cut = mix(smoothstep(-.55, .35, sin(6.2832 * k)), .6, far), l = fxLit(t * .7 + s * .22 + dot(H, vec2(.55, .40)) + .08 * length(d), 1.), x = dot(H, vec2(.6, .5)) + t * .25;
      F = mix(vec3(1.), fxSpec(x + .15 * cut), .18 + .26 * l) * (.14 + .60 * l * cut + .20 * cut); tone = mix(.68, .96, cut) + .08 * l;
    ` },


  // crossed bands of fine grain that make large diamonds, and on the Pokémon itself ridges that bend this way and that, 150 to a card's width: Radiant Pokémon (photos of Eevee and Gardevoir)
  radiant: { name: 'Radiant', rest: .81, words: 0, draw: `
      vec2 q = vec2(u.x + u.y, u.x - u.y) * .707, g = q / .118 + vec2(.35, .15), i = floor(g); float a = fxH(vec2(i.x, 2.)), b = fxH(vec2(i.y, 7.)), x = dot(H, vec2(.707, .707)), y = dot(H, vec2(.707, -.707)), la = fxLit(a * .55 + x * .9 + .15, 1.), lb = fxLit(b * .55 + y * .9 + .1, 1.), l = la * .55 + lb * .55; l *= .45 + .75 * l;
      vec2 r = fxRough(u, 300.); float e = r.y, grain = clamp(.5 + 1.5 * r.x, 0., 1.) * (.55 + .9 * fxLit(e * 1.5 + dot(H, vec2(1.5, 1.2)), .6)), in1 = step(.082, u.x) * step(u.x, .919) * step(.141, u.y) * step(u.y, .659); // in the picture
      float k = (u.y + .26 * fxNoise(u * 3.1 + fxa.w * 9.) + .02 * fxNoise(u * 9.)) * 150., far = clamp(150. / fxW * 1.9 - .3, 0., 1.), ridge = mix(smoothstep(-.95, .2, cos(6.2832 * k)), .62, far), h = x * .55 - y * .45 + (a - b) * .24 + .52;
      F = in1 > .5 ? mix(vec3(1.), fxSpec(h + .12 * ridge), .62) * (.10 + .75 * l) * (.40 + .75 * ridge) : mix(vec3(1.), fxSpec(h + (e - .5) * .20), .56) * (.05 + .66 * l) * (.45 + .85 * grain); tone = in1 > .5 ? .84 + .16 * ridge : mix(.62, .96, l) * (.97 + .32 * r.x);
    ` },

  // round flakes that lie over one another and cover everything; a few of them flash at a time: the Classic Collection of Celebrations
  beads: { name: 'Round confetti', loose: true, rest: 0.87, words: 1, draw: `
      vec2 g = u / .0148, i = floor(g), f = fract(g); float best = -1., r = 0.; vec2 who = i; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)); float a = fxH(i + o + 3.), b = fxH(i + o + 7.), d = length(f - o - .5 - (vec2(a, b) - .5) * .7); if (d < .62 && a > best) { best = a; who = i + o; r = d; } }
      float b = fxH(who + 11.), c = fxH(who + 5.), l = fxLit(best * 4. + dot(H, vec2(b, c) * 5. - 2.5), .50), far = clamp(68. / fxW * 1.4 - .3, 0., 1.), rim = fxDown(.62, .50, r); l = mix(l * (.80 + .20 * rim), .30, far);
      F = mix(vec3(1.), fxSpec(dot(H, vec2(.45, .55)) + .25 * fxNoise(u * 3. + 2.) + (c - .5) * .30 + .1), .62) * (.09 + .86 * l); tone = mix(.80, 1., l);
    ` },

  // speckles: fine square glitter all over, in broad fields of color. The first Ancient Mew of 1999, from photos (elitefourum.com, topic 40111)
  speckle: { name: 'Speckles', rest: 0.88, draw: `
      vec2 g = u / .0048, id = floor(g + vec2(floor(fxH(vec2(floor(g.y), 3.)) * 3.) * .33, 0.)); float a = fxH(id + 1.), b = fxH(id + 5.), far = fxDown(2.6, 1.2, .0048 * fxW), l = mix(fxLit(a * 3. + dot(H, vec2(b, a) * 2.4 - 1.2), .75), .5, far), n = fxNoise(u * 3.1);
      F = (.22 + .72 * l * mix(step(.18, b), .82, far)) * mix(vec3(1.), fxSpec(dot(H, vec2(.55, .6)) + n * .4 + (b - .5) * .10), .72); tone = mix(.74 + .26 * l, .86, far);
    `, last: ` lit += F * .30 * (1. - lit);
    ` },

  // fine glitter over the whole card in broad fields of light, silver with a little color. 0: short strokes that flow, Tera Pokémon ex; 1: woven like cloth, Mega Evolution Pokémon ex
  tera: { name: 'Fine glitter', rest: 'fxa.y < .5 ? .80 : .86', tint: .55, last: 'lit = fxLetters(c, lit, u);', draw: `
      vec3 v = fxLevels(u, H, .66), w = fxLevels(u.yx, H.yx + .2, .80); float l = max(v.r, max(v.g, v.b)), k = max(w.r, max(w.g, w.b)); v = mix(vec3(1.), v / max(l, .01), .46); w = mix(vec3(1.), w / max(k, .01), .46); l = .16 + .84 * l; k = .14 + .60 * k;
      if (fxa.y < .5) { float s = fxStrokes(u, H, min(1., l + .4 * k)); F = v * v * .32 * l + v * .74 * s * (.40 + .60 * l); fxTop = v * s * l * .24; tone = .76 + .24 * s; }
      else if (fxa.y > 1.5) { float near = clamp(fxW / 460. * .8 - .6, 0., 1.), n = mix(.42, smoothstep(.32, .84, fxNoise(fxTurn(.35) * u * 470.)), near), b = mix(.5, smoothstep(.20, .80, fxNoise(fxTurn(-.4) * u * 470. + 7.)), near); F = v * n * (.10 + .66 * l) + w * b * (1. - n) * .30 * k; tone = mix(.70, 1.03, b); }
      else { vec2 s = fxCloth(u, H, vec2(l, k)); F = v * v * .20 * l + v * .86 * s.x * (.22 + .78 * l) + w * s.y * (.08 + .60 * k); fxTop = v * s.x * s.x * (.10 + .30 * l) * mix(.5, 1., step(.62, u.y)); tone = .80 + .18 * max(s.x * l, s.y * k); }
    ` },

  // sheen in bands that rise to the right: Illustration Rares and Shiny Rares
  slant: { name: 'Sheen, rising', rest: 'fxa.y > .5 ? .86 : .60', tint: .70, last: 'lit = fxLetters(c, lit, u);', draw: `
      F = fxStreaks(u, H) * (fxa.y > .5 ? .92 : .76) + .05 * fxSpec(dot(H, vec2(.58, .55)) + .2) + .02; tone = fxa.y > .5 ? .87 : .60;
    ` },

  // full art since 2023. 0: grooves like a fingerprint under bands of sheen that rise to the right, on Ultra Rares; what's printed over white ink stays flat. 1: short strokes that flow, silver with some color, on Special Illustration Rares and Tera Pokémon. 2: woven glitter, on Ultra Rares since Mega Evolution. 1.25: Black White Rares, 1 with a border of bright metal
  grooves: { name: 'Grooves', rest: 'fxa.y < .5 ? .86 : fxa.y < 1.5 ? .80 : .85', tint: .55, last: `lit = fxLetters(c, lit, u); if (fxa.y < .5) m *= 1. - .8 * smoothstep(.80, .95, min(c.r, min(c.g, c.b))); else if (fxa.y > 1.1 && fxa.y < 1.4) lit += (1. - lit) * fxEdge(u) * c / max(.08, max(c.r, max(c.g, c.b))) * (.17 + .75 * F);`, draw: `
      float rim = fxEdge(u);
      if (fxa.y < .5) { vec2 e = fxPrint(u); float x = dot(H, vec2(.755, .656)) + .016 * e.y; F = fxGleam(x * 2.3 + 40.43, .34) * (.34 + .86 * e.x) + .05 * e.x + .02; tone = .77 + .12 * e.x; }
      else { vec3 v = fxLevels(u, H, .66), w = fxLevels(u.yx, H.yx + .2, .80); float l = max(v.r, max(v.g, v.b)), k = max(w.r, max(w.g, w.b)); v = mix(vec3(1.), v / max(l, .01), .50 + .2 * rim); w = mix(vec3(1.), w / max(k, .01), .50 + .2 * rim); l = .14 + .86 * l; k = .12 + .60 * k;
        if (fxa.y < 1.5) { float s = fxStrokes(u, H, min(1., l + .4 * k)); F = (v * v * .32 * l + v * .72 * s * (.40 + .60 * l)) * (1. + .5 * rim); fxTop = v * s * l * .20; tone = .76 + .24 * s; }
        else { vec2 s = fxCloth(u, H, vec2(l, k)); F = v * v * .20 * l + v * .80 * s.x * (.18 + .82 * l) + w * s.y * (.06 + .56 * k); F *= 1. + .35 * rim; fxTop = v * s.x * s.x * (.08 + .20 * l); tone = .80 + .16 * max(s.x * l, s.y * k); }
    } ` },

  // gold ink over rough foil: grain with a light and a dark side, fine wavy ridges (Mega Hyper Rares have theirs in the picture), a white spark here and there, and the level sheen in yellow, orange and green (photos of Charizard ex 228, Japanese, and of Pikachu ex 247 and 179)
  gilt: { name: 'Gold with glitter', rest: 0.89, tint: .50, draw: `
      float mega = step(.5, fxa.y); vec2 s = fxRough(u, 290.) * mix(1., .50, mega); float e = mix(fxRidges(u, 210., .26), .5, mega), l = fxLit(s.y * 1.5 + dot(H, vec2(1.5, 1.2)) + .3 * s.x, .42) * smoothstep(-.10, .45, s.x + .12); vec2 g = u * 95., i = floor(g); float a = fxSand(i), b = fxSand(i + 7.3), far = clamp(95. / fxW * 2.2 - .3, 0., 1.);
      float spark = mix(fxDown(.12 + .24 * b * b, .03, length(fract(g) - .5 - (vec2(b, fxSand(i + 3.1)) - .5) * .8)) * step(.45, a) * (.25 + .75 * fxLit(a * 7. + dot(H, vec2(b, a) * 4. - 2.), .5)), .03, far);
      F = (fxLevels(u, H, .66) * (.72 + .24 * e) * (fxa.y > .5 ? .34 : .74) + .07 + .08 * e + (.16 + .26 * exp(-dot(H, H) * 1.5)) * l) * vec3(1., .84, .40); fxTop = spark * vec3(1., .97, .86) * .95; tone = .88 + .26 * s.x + .07 * (e - .5);
    ` },


  // bands that cross each other and leave diamonds between them, made of fine level lines, 143 to a card's width, each stretch in one strong color; hardly anything in the text box, where the ink is thick. ACE SPEC cards (photo of Maximum Belt 154)
  lattice: { name: 'Lattice', rest: 0.92, tint: .82, last: 'm *= 1. - .74 * fxDown(.462, .448, abs(u.x - .490)) * fxDown(.262, .252, abs(u.y - 1.018)); lit = mix(lit, max(lit, c), smoothstep(.86, .96, min(c.r, min(c.g, c.b))));', draw: `
      float v = mix(smoothstep(-.55, .60, cos(u.y * 6.2832 * 143.)) * 1.35, .72, clamp(143. / fxW * 1.8 - .4, 0., 1.)), L = 0., n = fxNoise(u * 2.1 + 3.), hue = .30 + u.x * .52 + n * .30 + u.y * .16 + H.x * .75 + H.y * .35;
      for (int i = 0; i < 2; i++) { float k = float(i), t = (k < .5 ? u.x + u.y * .96 : u.x - u.y * .96) / .147 + k * .37, j = floor(t), r = fxH(vec2(j, k + 4.)), d = abs(fract(t) - .5 - (r - .5) * .22), w = .10 + .09 * fxH(vec2(j, k + 9.)); L = max(L, fxDown(w + .03, w - .03, d) * (.24 + .76 * fxLit(r * 3. + H.x * .9 + (k - .5) * H.y * 1.1 + .35 * n, 1.))); hue += .10 * r * L; }
      F = L * v * mix(fxSpec(hue), vec3(.80, .92, 1.), .42) * .50 + fxSpec(hue + .1) * (.05 + .09 * fxLit(H.x * .8 + H.y * .3 + n * .5, 1.)); tone = .90;
    ` },

  // engraved all over: small patches of fine lines, level, upright or slanting, 190 to a card's width, under a pale rainbow and fine sparks. Futuristic Rares and the red, green and blue Mew (photo of Mew ex 158, 2,000 pixels to its width; there, too, are rings around each symbol and a fine mesh on Mew, which we leave out)
  future: { name: 'Engraved lines', rest: 0.82, tint: .60, draw: `
      vec2 g = u / .058 + vec2(.3, .1), id = floor(g), s = fxRough(u, 330.); float a = floor(fxH(id + 2.) * 4.) * .7854, far = max(.7 * fxa.y, clamp(190. / fxW * 1.8 - .4, 0., 1.)); vec2 v = vec2(cos(a), sin(a)); float line = mix(smoothstep(-.7, .7, cos(6.2832 * 190. * dot(u, v))), .5, far), l = fxLit(a * .32 + dot(H, v) * .8, 1.);
      F = mix(vec3(1.), fxSpec(H.y * -.75 + H.x * .2 + .06 * l), .36) * (.08 + .16 * l) * (.25 + 1.25 * line) + fxLevels(u, H, .62) * .17 * (.5 + line) + .34 * fxLit(s.y * 1.5 + dot(H, vec2(1.5, 1.2)), .45) * smoothstep(.02, .45, s.x); tone = .76 + .12 * line;
    ` },


  // plain mirror in the color of the print: bright and dark in broad level bands, and where it is brightest a soft pool of blue and violet, a little matte like fine leather. Reverse holos since Mega Evolution (photos of Tyrogue 71, Absol 63 and Ralts 58)
  plain: { name: 'Plain mirror', rest: 0.7, tint: .55, last: 'if (fxa.z > 2.5) lit = fxLetters(c, lit, u); m *= 1. - fxBar(u);', draw: `
      float x = H.y * .85 + H.x * .22, y = H.x * .90 - H.y * .20, l = .5 + .5 * sin(x * 7.4 + .6), p = l * l * (.5 + .5 * cos(y * 5.2 - .5)), grain = mix(.66 + .68 * fxNoise(mat2(.94, .34, -.34, .94) * u * 430.), 1., clamp(430. / fxW * 1.9 - .5, 0., 1.));
      F = (.06 + .32 * l * l * mix(1., grain, .5)) * mix(vec3(1.), fxSpec(x * .9 + .2), .24) + .30 * p * grain * mix(vec3(1.), fxSpec(.56 + .34 * (1. - p)), .74); tone = .70;
    ` },

  // glitter in the foil, and pressed over all of the card fireworks: rings of short rays. The 30 Pikachu of the 30th Celebration; the head behind their text is foil too
  fest: { name: 'Fireworks over glitter', through: 1.10, rest: 0.84, tint: .78, last: `
      vec2 q = vec2(abs(u.x - .504), u.y - 1.018), v = q - vec2(.080, -.067), w = vec2(.112, -.118); float head = max(fxDown(1.02, .98, length(q / vec2(.178, .141))), fxDown(.052, .046, length(v - w * clamp(dot(v, w) / dot(w, w), 0., 1.)))) * fxDown(.62, .48, c.b); m = max(m, head * .95);
    `, draw: `
      float zone = .30 + .70 * fxLit(fxNoise(u * 2.6 + fxa.w * 5.) * 1.3 + dot(H, vec2(.55, .60)), 1.); tone = .78;
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = k < .5 ? .0125 : .0185, px = 1. / (pitch * fxW), far = smoothstep(.45, 1., px); vec2 g = fxTurn(.5 + k) * u / pitch, id = floor(g); float a = fxH(id + 3.), b = fxH(id + 8.), c = fxH(id + 13.); vec2 q = abs(fxTurn(a * 6.3) * (fract(g) - .5 - (vec2(b, c) - .5) * .3)); float s = .22 + .16 * c;
        F += mix(fxDown(s + px * .6, s - px * .6, max(q.x, q.y * 1.3)) * fxLit(b * 5. + dot(H, vec2(a, c) * 3. - 1.5), .75), .20, far) * zone * mix(fxSpec(fxHue(H) + (a - .5) * .55), vec3(1.), .12) * 1.55; }
      F += .06;
      for (int i = 0; i < 2; i++) { float k = float(i); vec2 g = u / vec2(.44, .42) + k * vec2(.5, .47) + .13 + fxa.w * 3., id = floor(g), d = (fract(g) - .5 - (vec2(fxH(id + 3.1), fxH(id + 7.7)) - .5) * .10) * vec2(.44, .42); float r = length(d) / .200, t = atan(d.y, d.x) / 6.2832, row = floor((r - .12) / .135), n = row < 1. ? 40. : 62., f = fract((r - .12) / .135), far = clamp(1.6 - .02 * fxW * .5, 0., 1.);
        float ray = fxDown(.36, .22, abs(fract(t * n + .5 * mod(row, 2.)) - .5)) * step(0., row) * step(row, 6.) * smoothstep(.06, .18, f) * fxDown(.88, .76, f), l = 1.25 * exp(-dot(H, H) * 3.0) + .55 * fxLit(fxH(id) + dot(H, vec2(.6, .5)), .7);
        fxTop += mix(ray, .22 * step(r, 1.06) * step(.12, r), far) * l * .56 * (.30 + .95 * fxSand(vec2(floor(t * n + .5 * mod(row, 2.)), row) + id * 7.)) * mix(fxSpec(fxHue(H) + .22 * r - .10), vec3(1.), .18); }
    ` },

  // small round flakes close together, all over the card: the Radiant Collection of Legendary Treasures (photos of Growlithe RC4, Pikachu RC7, Mew EX RC24)
  flakes: { name: 'Confetti', loose: true, rest: 0.95, draw: `
      float h = dot(H, vec2(.55, .70)) + .30 * fxNoise(u * 2.6 + 5.), zone = .25 + .75 * fxLit(H.x * .30 + H.y * .75 + .22 * fxNoise(u * 3.1 + 9.) + .05, 1.);
      for (int k = 0; k < 2; k++) { float f = float(k), pitch = k == 0 ? .0165 : .0215, px = 1. / (pitch * fxW), seen = 1. - .8 * smoothstep(.40, 1., px); vec2 g = fxTurn(f * .7 + .3) * u / pitch + f * 7.3, i = floor(g); float a = fxH(i + 1.7 + f), b = fxH(i + 4.1), s = fxH(i + 9.3); vec2 q = fract(g) - .5 - (vec2(b, s) - .5) * .30;
        float r = .30 + .12 * s, disc = 1. - smoothstep(r - px * .6, r + px * .6, length(q)), l = fxLit(a * 5. + dot(H, (vec2(b, s) - .5) * 5.), .75); F += seen * disc * mix(fxSpec(h + (b - .5) * .34), vec3(1.), .18 + .45 * l * l * step(.7, s)) * (.10 + .90 * l * zone) * (k == 0 ? .80 : .60); }
      F += fxSpec(h) * .05; tone = .93;
    ` },

  // small square flakes at all angles, almost edge to edge, each with its own shade: McDonald's cards of 2011 and 2012 (scans of Maractus 2 and Scraggy 10)
  mosaic: { name: 'Confetti', loose: true, through: 1.12, last: `
      { float k = max(F.r, max(F.g, F.b)); lit = mix(lit, c * (.74 * (1. - k) + F * 1.35) + F * .30 * (1. - c), .75); } // ink on metal
    `, draw: `
      float h = dot(H, vec2(.50, .60)) + .25 * fxNoise(u * 3.1 + 5.); F = vec3(0.); float top = 0.;
      for (int k = 0; k < 3; k++) { float f = float(k), pitch = .0250 + .0025 * f, px = 1. / (pitch * fxW); vec2 g = fxTurn(f * .9 + .2) * u / pitch + f * 7.3, i = floor(g); float a = fxH(i + 1.7 + f), b = fxH(i + 4.1), s = fxH(i + 9.3); vec2 q = abs(fxTurn(a * 6.3) * (fract(g) - .5 - (vec2(b, s) - .5) * .30));
        float r = .30 + .06 * s, here = (1. - smoothstep(r - px * .6, r + px * .6, max(q.x, q.y * (1. + .35 * b)))) * (1. - top), l = fxLit(a * 5. + dot(H, (vec2(b, s) - .5) * 4.6), .66); top += here;
        F += here * mix(fxSpec(h + (b - .5) * .55), vec3(1.), .30 + .30 * step(.6, s)) * (.10 + .70 * l * (.35 + .65 * s)); }
      F += .05; tone = .80 + .12 * top;
    ` },

  // smooth foil: one broad upright column of light, white and gold in the middle, orange and violet at its sides (Zekrom 114 in English, elitefourum.com 57483; the blister cards of Dragon Vault)
  column: { name: 'Plain foil', rest: 0.94, last: `
      { float k = max(F.r, max(F.g, F.b)); lit = mix(lit, c * (.93 * (1. - k) + F * 1.45) + F * .26 * (1. - c), .80); } // ink on metal
    `, draw: `
      float x = H.x + .010 * sin(u.y * 4.7) - .03 * H.y; for (int k = 0; k < 3; k++) { float a = abs(k == 0 ? x : k == 1 ? (x - .47) * 1.7 : (x + .53) * 1.5) / .19; F += mix(vec3(1., .94, .78), fxSpec(.15 - .36 * min(a, 1.4)), smoothstep(.25, .85, a)) * exp(-a * a * 1.5) * (k == 0 ? .86 : .34); }
      F = F * (.90 + .10 * fxNoise(u * 270.)) + .03; tone = .93;
    ` },

  // Reverse holos of 2017 to 2019: one very large sign of the type as an outline, a little left of the middle, and around it, never inside, slanting rows of small solid ones. signs is the sheet of the type (typesheet.js).
  // A narrow streak of light rises to the right, through all colors along its length, with fainter ones beside it; the signs are darker than the ground, or light up when it doesn't. The bars with number, weakness and
  // retreat are printed flat (photos of Articuno, Team Up 32, and of Pikachu, Burning Shadows 40, Shining Legends 28 and Unbroken Bonds 54; scans of all types from Cosmic Eclipse)
  bigsign: { name: 'Type symbols', rest: 0.72, tint: .85, last: `
      { float k = smoothstep(.34, .85, max(F.r, max(F.g, F.b))); lit = mix(lit, mix(max(lit, F), F * mix(vec3(1.), c / max(max(c.r, max(c.g, c.b)), .01), .3) * 1.08, .62), .72 * k * (abs(abs(fxa.x - 7.5) - 1.5) < .5 ? .45 - .25 * smoothstep(1.24, 1.26, u.y) : 1.)); } if (abs(fxa.x - 6.) < .5) lit += F / (.12 + .72 * smoothstep(.32, .80, max(c.r, max(c.g, c.b)))) * .40 * (1. - lit) * (1. - .40 * smoothstep(1.24, 1.26, u.y)) * smoothstep(.45, .15, dot(c, vec3(.3, .59, .11))); // where it is brightest the light has its own color, whatever is printed there; on Darkness cards it comes through the dark print
      if (abs(abs(fxa.x - 7.5) - 1.5) < .5) lit = mix(lit, min(vec3(1.), c / (1. - F * .22)), fxInk(c)); if (fxa.y < .5 && fxa.x < 10.5) m *= 1. - .93 * step(1.198, u.y) * step(u.y, 1.244) * step(.022, abs(u.x - .612)) * step(.045, u.x) * step(u.x, .955); if (fxa.y < .5 && fxa.x < 10.5) m *= 1. - .93 * step(.666, u.y) * step(u.y, .702) * step(abs(u.x - .5), .405); // the bars with number and weight, and with weakness and retreat, are flat, with all that's printed in them
      float bars = fxa.y > .5 ? 0. : max(step(1.180, u.y) * step(u.y, 1.262), max(step(.648, u.y) * step(u.y, .716) * step(abs(u.x - .5), .420), step(u.y, .118) * step(u.x, .185))); m *= 1. - .93 * bars * step(fxa.x, 10.5) * smoothstep(.62, .80, min(c.r, min(c.g, c.b)));
      if (fxa.y > .5) { vec2 v = (u - vec2(.5, .6984)) * vec2(fxa.z, .37 + .63 * fxa.z) + vec2(.5, .6984); m *= max(step(.112, v.y) * step(v.y, 1.284), fxDown(.028, .025, length(v - vec2(.926, .062)))); } else if (fxa.x > 10.5) m *= step(.190, u.y); // special Energy: only the bar with the name, the box and the sign at the top right (scan of Draw Energy); Trainers: nothing above the picture
    `, draw: `
      float w = clamp(210. / fxW, .08, .5), along = dot(H, vec2(-.45, .893)), y = dot(H, vec2(.893, .45)) + .012 * sin(along * 5.), top = step(u.y, .15); vec2 T = texture2D(signs, vec2(u.x, 1. - u.y * .7159)).rg; float mark = smoothstep(.5 - w, .5 + w, T.r) * (1. - fxa.y * step(u.y, .2)), dim = T.g * (1. - mark) * (1. - fxa.y * step(u.y, .2));
      // light on the ground and on the signs: the same narrow streaks, but never in the same place
      vec2 l = vec2(0.); for (int k = 0; k < 2; k++) { float v = k == 0 ? y : y + .19, n = .62 * fxNoise(vec2(v * 9. + 5., along * .7 + float(k) * 7.)) + .38 * fxNoise(vec2(v * 27. + 3., along * 1.1 + 2.)), s = v - .03, r = exp(-s * s * 700.) + .85 * smoothstep(.52, .74, n) * exp(-v * v * .9); if (k == 0) l.x = r; else l.y = r; }
      float hair = fxNoise(vec2(y * 120. + 9., along * 3.)), wide = fxLit(y * .8 + .05, 1.), seen = smoothstep(.22, .70, fxNoise(vec2(y * 2.6 + 11., along * 1.7 + 4.))) * (1. - .55 * top); seen = max(seen, .85 * T.g);
      vec3 hue = fxSpec(y * 3.1 + along * .35 + .10), warm = mix(mix(hue, vec3(1., .62, .30), .30), vec3(1., .95, .86), .08 + .66 * min(l.x, 1.) * min(l.x, 1.)), cool = mix(mix(fxSpec(y * 2.2 + along * .4 + .52), vec3(.55, .80, 1.), .26), vec3(.72, .80, .88), .40); // more silver than on a scan: photo of Lugia, Team Up 131
      F = mix((warm * l.x * (.72 + .45 * hair) + .02 + .05 * wide) * (1. - .30 * dim), cool * l.y * (.40 + .28 * hair) * (1. - .55 * T.g) + cool * .10 * seen + .02, mark); if (abs(fxa.x - 6.) < .5) F += mark * .20 * fxNoise(u * 4. + H * 2. + 3.) * mix(vec3(1.), hue, .8);
      tone = (.74 + .10 * wide + .14 * min(l.x, 1.)) * mix(1. - .22 * dim, mix(.97, .64 - .20 * T.g, seen) + .04 * min(l.y, 1.), mark);
    ` },

  // Upright bands through all colors, brushed, over the whole picture: Generations' stamped cards and the full art promos of 2015 and 2016 (photo of the Toys R Us Pikachu, scans of Mew XY110, Dialga XY77 and
  // Jirachi XY67a). 1: Generations' Radiant Collection, smooth, only a soft glow (photo of Sylveon-EX RC32, scan of Flareon-EX RC6)
  upright: { name: 'Upright sheen', rest: 0.96, grit: .5, tint: .80, last: `
      if (fxa.y > 2.5) m *= u.y < .72 ? .75 : .70 - .70 * smoothstep(.22, .42, c.r - c.b); // the coin behind Meowth's text is ink
      else if (fxa.y > 1.5) { lit += fxTop * smoothstep(.56, .94, m) * (1. - lit); fxTop = vec3(0.); m = max(m, smoothstep(.2, .45, m)); } // no ridges on the Pokémon
    `, draw: `
      // the shiny Pokémon of 2012: thin ridges .018 apart, in bows like the staves of a barrel. They're a little brighter than the print, and in the light like strings of white beads (scan and photos of Emboar 100)
      if (fxa.y > 1.5 && fxa.y < 2.5) { float y = u.y - .42, k = (u.x - .5) / (1. - 2.6 * y * y) / .018, w = .075 + .5 / (.018 * fxW), g = H.y + .10 * H.x + .02 * fxNoise(vec2(k * .5, 3.));
        fxTop = (1. - smoothstep(w * .5, w, abs(fract(k) - .5))) * min(1., .15 / w) * (.09 + .62 * exp(-g * g * 130.) * (.55 + .45 * fxNoise(vec2(floor(k), u.y * 55.)))) * vec3(.94, .97, 1.); }
      if (fxa.y > .5 && fxa.y < 1.5) { float n = fxNoise(u * vec2(2.6, 1.6) + H * .9); F = mix(vec3(1.), fxSpec(H.x * .9 + H.y * .3 + n * .4), .45) * (.05 + .42 * fxLit(H.x * .6 + H.y * .35 + n * .35 + .05, .9)); tone = .94; }
      else { float x = H.x + .010 * sin(u.y * 4. + 2.), g = fxH(vec2(floor(u.x * 120.), 3.)), n = fxNoise(vec2(x * 15. + 5., 2.)), n2 = fxNoise(vec2(x * 5.2 + 7., 7.)), zone = .34 + .66 * fxLit(H.x * .62 + .12 * fxNoise(vec2(u.y * 3., x * 5.)) + .04, .95);
        F = fxSpec(x * 1.7 + .25 + .22 * n2 + .12 * u.y) * smoothstep(.22, .82, n * .45 + n2 * .60) * zone * (.84 + .16 * g) + .035; tone = .88; }
    ` },

  // Badges with eight corners and a square in them, bars, little rings, and many small scraps between them, pale pink, lilac and white on darker foil: the General Mills promos of 2021 (scan of Pikachu SWSH39)
  badges: { name: 'Confetti badges', loose: true, rest: 0.92, through: 1.04, draw: `
      float px = .7 / fxW, near = clamp(fxW / 260. - .55, 0., 1.); F = vec3(.05);
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = .0480 - k * .0050; vec2 g = fxTurn(.15 + k * .8) * u / pitch + k * 4.7, id = floor(g); float a = fxH(id + 2.), b = fxH(id + 6.), c = fxH(id + 9.), l = fxLit(a * 4. + dot(H, vec2(b, c) * 2.6 - 1.3), .8), m;
        vec2 q = (fract(g) - .5 - (vec2(b, a) - .5) * .18) * pitch; float w = .0013 + px;
        if (c < .60) { q = fxTurn(a * 1.6) * q; vec2 e = abs(q); float s = max(e.x, e.y), d = max(s, (e.x + e.y) * .72), R = c < .16 ? .0075 : .0135 + .0045 * b; m = fxDown(R + w, R - px, d) * .34; m = max(m, fxDown(w, w - px, abs(d - R + .0012))); if (c > .16) m = max(m, max(fxDown(w, w - px, abs(d - R * .72)) * .55, fxDown(w * 1.2, w * 1.2 - px, abs(s - R * .36)))); }
        else if (c < .86) { q = fxTurn(a * 6.3) * q; float d = length(vec2(max(abs(q.x) - .0125, 0.), q.y)), R = .0045 + .002 * b; m = max(fxDown(R + px, R - px, d) * .45, fxDown(w, w - px, abs(d - R + .001))) * (b < .4 ? .55 + .45 * step(.5, fract(q.x * 190.)) : 1.); }
        else m = 0.;
        F += m * mix(.55, 1., near) * (.20 + .72 * l) * mix(vec3(1., .90, .97), fxSpec(b * .5 + .62 + dot(H, vec2(.30, .24))), .34) * (1. - k * step(.3, F.g)); }
      { vec2 g = fxTurn(.5) * u / .0165, id = floor(g); float a = fxH(id + 1.), b = fxH(id + 4.), l = fxLit(b * 5. + dot(H, vec2(a, b) * 3. - 1.5), .7); vec2 q = abs(fxTurn(b * 1.6) * (fract(g) - .5 - (vec2(b, a) - .5) * .5)) * .0165; F += step(a, .62) * fxDown(.0016 + .0030 * b * b + px, .0016 + .0030 * b * b - px, max(q.x, q.y)) * (.22 + .62 * l) * (1. - step(.22, F.g)) * vec3(1., .94, 1.); }
      tone = .78 + .22 * min(1., F.g * 1.8);
    ` },

  // Sequins: little rings with eight corners, some leaves and bars between them, white, green and red (photo of the General Mills Pikachu SM86)
  sequin: { name: 'Sequins', loose: true, through: 1.22, draw: `
      for (int i = 0; i < 2; i++) { float k = float(i), pitch = .0405 - k * .006, px = 1. / (pitch * fxW); vec2 g = fxTurn(k * .9 + .2) * u / pitch + k * 5.3, id = floor(g); float a = fxH(id + 3.), b = fxH(id + 8.), c = fxH(id + 1.), l = fxLit(a * 4. + dot(H, vec2(b, c) * 3. - 1.5), .70), w = .085 + px * .5;
        vec2 q = fxTurn(a * 3.) * (fract(g) - .5 - (vec2(b, c) - .5) * .22), e = abs(q); float d = max(max(e.x, e.y), (e.x + e.y) * .707), R = .25 + .06 * b, ring = 1. - smoothstep(w - px * .5, w + px * .5, abs(d - R + .05)), leaf = 1. - smoothstep(-px * .5, px * .5, e.x + e.y * e.y * 1.3 - .10), m2 = (c < .66 ? ring : c < .88 ? leaf : 0.) * mix(1., .5, clamp(px * 3. - .5, 0., 1.));
        F = max(F, m2 * (.16 + .84 * l) * mix(vec3(1.), fxSpec(b * 1.2 + dot(H, vec2(.4, .3))), .50)); }
      F += .045; tone = .90;
    ` },

  // Full art of 2014 to 2019: fine grooves over the whole card in bows, gentle ones, slanting on the frame (measured on scans of eleven cards: .0055 to .008 apart, a tenth brighter and darker). 0, Pokémon-GX and Supporters since 2017: the light of water web on it. 1, Pokémon-EX and Supporters before: narrow upright beams
  // from top to bottom. 2, shiny Pokémon on silver: soft and pale (photos of Gengar & Mimikyu 164, Vileplume 211, Guzma 143; Shaymin 106, Umbreon 119, Winona 108; Charizard SV49 and Eevee SV41)
  // 3: Shining Pokémon of 2017, straight grooves that fall to the right (photo of Shining Mew). 4, Mew EX XY126 and Mewtwo EX XY125 from the same box: the ground behind the Pokémon is cut into splinters, each with straight grooves in a direction and a brightness of its own (scan)
  // On 0 and 1 the light lies in broad fields of color (scans of Articuno 132, Professor Juniper 116, Steven 95, Lopunny & Jigglypuff 226, Mewtwo & Mew SM191), and in the hand with narrow beams in them (photos of Winona and Shaymin)
  carved: { name: 'Full art texture', rest: 0.93, grit: .6, tint: .62, words: 1, last: `
      float top = max(F.r, max(F.g, F.b)), low = min(c.r, min(c.g, c.b)), L = dot(c, vec3(.3, .59, .11));
      if (fxa.y < 1.5 || fxa.y > 3.5) {
        if (fxa.y < 1.5) { vec3 v = c / (1. - F * (1. - .42 * L)); lit = mix(lit, v / max(1., max(v.r, max(v.g, v.b))), .75); } // the light goes through the ink: yellow turns orange or green in it, not milky
        lit = mix(lit, c, (fxa.y > 3.5 ? .50 * smoothstep(.55, .90, low) : .60 * smoothstep(.35, .80, low)) * (1. - fxEdge(u))); // skin and other pale parts are printed on white: the light only tints them
        if (fxa.y > 3.5) { float on = clamp(m * 2. - 1., 0., 1.), e = fxCarve(u, 0.).x; vec3 P = fxTop; fxTop = vec3(0.); // behind the Pokémon the splinters, on it grooves that follow its body
          lit += F * .80 * (1. - lit) * (1. - .7 * L); lit = mix(min(vec3(1.), c / (1. - P * (1. - .5 * L))) * (1. - (max(P.r, max(P.g, P.b)) - P) * low * .45) * mix(.90, 1.02, e), lit, on); m = 1.; }
        float rim = fxEdge(u); lit += F * .60 * rim * (1. - lit); // the frame is bare foil under gray
        if (fxa.y < 1.5) { // where it's gray, and on the gray bar with the name, the colors are deepest
          float hi = max(c.r, max(c.g, c.b)), bar = max(rim, fxDown(.158, .146, u.y) * smoothstep(.30, .42, L)) * fxDown(.22, .10, (hi - low) / max(hi, .01)) * fxDown(.93, .84, L);
          lit = mix(lit, min(vec3(1.), F / max(top, .01) * (.30 + 1.05 * max(L, .32)) + .10), bar * (fxa.y < .5 ? .5 : 1.) * (.12 + .45 * smoothstep(.05, .50, top))); lit *= mix(.915, 1.075, fxCarve(u, fxa.y > .5 ? -1. : 0.).x); }
      }
      lit += F * 2.2 * (1. - smoothstep(.10, .45, max(c.r, max(c.g, c.b)))) * (1. - lit) * step(fxa.y, 1.5) * fxDown(.80, .68, u.y); // above the text dark print shines too (scan of Gengar & Mimikyu 165)
    `, draw: `
      vec2 e = fxCarve(u, fxa.y > .5 && fxa.y < 1.5 ? -1. : 0.); if (fxa.y > 2.5 && fxa.y < 3.5) { float g = (u.x * .77 - u.y * .64) * 182., far = clamp(182. / fxW * 2.6 - .35, 0., 1.); e = vec2(mix(.5 + .5 * cos(6.2832 * g), .5, far), .3 + fxNoise(u * 4.)); } float lie = fxLit(e.y * 1.2 + dot(H, vec2(.60, .55)), .55), x = H.x + .008 * sin(u.y * 5.);
      vec3 B = fxa.y < .5 ? fxFields(u, H, vec2(.78, .60)) * .54 + fxPool(u, H) * .22 : fxa.y < 1.5 || fxa.y > 3.5 ? fxFields(u, H, vec2(1., .16)) * .54 + (fxRays(x * 3.7 + 40.4, .13) + .5 * fxRays(x * 8.7 + 3.2, .17)) * .22 : fxa.y < 2.5 ? fxPool(u, H) * .20 + .26 * fxSpec(dot(H, vec2(.7, .45)) * 1.1 + .5 * fxNoise(u * 1.7 + 4.)) : fxPool(u, H) * .62;
      F = B * (.76 + .24 * e.x) + (.03 + .10 * lie) * (.35 + .65 * e.x) * mix(vec3(1.), fxSpec(e.y * .4 + dot(H, vec2(.6, .5))), .35) + .02; tone = mix(.915, 1., e.x);
      if (fxa.y < 1.5) F = max(vec3(0.), F + (F - dot(F, vec3(.3333))) * .55); // full colors, no milky ones
      if (fxa.y > 3.5) { float edge; vec3 i = fxSplinter(u, edge); float r = fxH(i.xy + i.z * 7.3), s = fxH(i.yz + i.x * 3.1), t = fxH(i.zx + i.y * 5.7), far = clamp(128. / fxW * 2.6 - .35, 0., 1.), g = mix(.5 + .5 * cos(6.2832 * 128. * dot(u, vec2(cos(r * 6.28), sin(r * 6.28)))), .5, far), l = smoothstep(.10, .90, fxLit(s * 3. + dot(H, vec2(t, r) * 2. - 1.), 1.)), rim = fxEdge(u);
        fxTop = F * .62; F = mix(fxSpec(dot(H, vec2(.62, .50)) * 1.05 + (t - .5) * .14 + fxa.w) * (.10 + .70 * l) * (.68 + .32 * g) + .02, F, rim); tone = mix(mix(.86, 1., g) + .08 * (l - .5), tone, rim); }
    ` },

  // a card of gilded metal: ridges that run outward from the middle and split as they get further apart, and a polished border that mirrors in broad bands. The metal Charizard and Pikachu of Celebrations (photo of Charizard)
  metal: { name: 'Engraved metal', rest: 0.80, tint: .40, words: 1, draw: `
      vec2 d = u - vec2(.50, .42); float r = length(d) + .001, n = 110. * exp2(floor(log2(r / .055))), k = atan(d.y, d.x) / 6.2832 * n + 1.6 * fxNoise(u * 14.) + .5 * sin(r * 46.), far = clamp(160. / fxW * 2.2 - .35, 0., 1.), line = mix(smoothstep(-.8, .6, cos(6.2832 * k)), .55, far);
      float rim = step(min(min(u.x, 1. - u.x), min(u.y, 1.3968 - u.y)), .046), x = dot(H, vec2(.62, .50)), l = fxLit(atan(d.y, d.x) * .48 + x * .9, 1.), band = .5 + .5 * sin(x * 9. + 1.2 * sin(u.y * 3.)); band *= band;
      F = mix(vec3(1., .80, .42) * (.05 + .66 * l * line + .10 * line), vec3(1., .86, .52) * (.08 + .70 * band), rim); tone = mix(.70 + .22 * line, .66 + .32 * band, rim);
    ` },

  // patches: small upright squares side by side, thirteen to a centimeter, light up together in large blots with stepped edges, alike to the left and right of an axis, each blot in colors that run into each other; dark in between, and a small dark point where four squares meet.
  // Only on the League's Energy of 2006 to 2007 (photos of all six, poke-collect.com). The bars at the top and at the foot are flat, the letters at the top aren't.
  patches: { name: 'Blots of small squares', rest: 0.80, last: `
      { float k = max(F.r, max(F.g, F.b)); vec3 ink = c / max(.02, max(c.r, max(c.g, c.b))); ink *= mix(vec3(1.), ink, .5) * smoothstep(-.10, .75, max(c.r, max(c.g, c.b))); lit = c * mix(vec3(1.), ink, .35) * (.92 - .75 * k) + mix(F, vec3(k), .46) * (ink * 1.30 + .04); } m *= (1. - step(u.y, .134) * smoothstep(.42, .66, min(c.r, min(c.g, c.b)))) * step(max(abs(u.x - .5) + .822, u.y), 1.292) * step(.034, u.y);
    `, draw: `
      float pitch = .0124, px = 1. / (pitch * fxW), e; vec2 g = u / pitch, i = floor(g), p = (i + .5) * pitch, q = vec2(abs(p.x - .30 - .40 * fract(fxa.w * 5.7)), p.y) + fxa.w * vec2(7., 11.); e = fxH(i + 2.);
      float big = fxNoise(q * vec2(4.6, 3.6)), n = big * .66 + fxNoise(q * vec2(11., 9.) + 9.) * .30 + e * .04, x = n * 1.9 + dot(H, vec2(.50, .80)), l = fxLit(x, 1.), on = smoothstep(.42, .60, l); vec2 f = abs(fract(g) - .5);
      float joint = 1. - .62 * smoothstep(.62, .92, f.x + f.y) * (1. - smoothstep(.30, .60, px));
      F = fxSpec(big * .75 + dot(H, vec2(.35, .75)) + .10) * mix(.05, .80 + .30 * l, on) * mix(1., joint, on) * (.90 + .20 * e); tone = .66 + .20 * on;
    ` },

  // grains as fine as sugar, each turned its own way, so bright ones lie next to dark ones; over them broad fields of light in blue, green and gold that move when it's tilted. Alternate art VMAX of Sword & Shield. Black print stays black
  flitter: { name: 'Colored glitter', rest: 0.78, tint: .85, words: 1, last: '{ float k = max(c.r, max(c.g, c.b)); lit += F * mix(vec3(1.), c / max(k, .06), .22) * 2.05 * smoothstep(.07, .19, k) * fxDown(.62, .30, k) * (1. - lit); }', draw: `
      float pitch = .0036, px = .6 / (pitch * fxW), seen = 1. - smoothstep(.48, .90, px), wide = fxNoise(u * vec2(1.9, 2.5) + H * 1.5 + 4.), far = fxNoise(u * vec2(3.4, 4.6) - H * 2.2 + 11.);
      float base = dot(H, vec2(.62, .84)) + .62 * wide + .20 * far + .34, field = .09 + .91 * smoothstep(.26, .96, fxLit(dot(H, vec2(.66, .92)) + .55 * wide + .34 * far + .12, 1.));
      vec2 g = fxTurn(.42) * u / pitch, id = floor(g); float a = fxH(id + 1.7), b = fxH(id + 4.1), e = fxH(id + 9.3), d = length(fract(g) - .5 - (vec2(b, e) - .5) * .44);
      float m = fxDown(.52 + px, max(0., .40 - px), d), up = fxLit(a * 5.3 + b * 3.1 + dot(H, (vec2(b, e) - .5) * 7.), .80); up *= up; float grain = mix(.26, m * up, seen), star = step(.90, e) * m * up * seen;
      vec3 hu = fxSpec(base + (b - .5) * .46 * seen);
      F = mix(vec3(1.), hu, .88) * field * (.10 + 1.34 * grain) + vec3(.72) * star * (.25 + .75 * field); tone = .72 + .10 * field + .40 * (grain - .26);
    ` },
};
