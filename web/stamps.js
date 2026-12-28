// What a version has on it and our scan doesn't: stamps, drawn after photos of real ones, and the 1st Edition stamp taken off a scan of an Unlimited card's twin.
// build/stamps.js says which card gets what, and where. It travels behind the picture's address, so whoever loads the picture (base.js) gets it with the stamp:
//   …/low.webp#v=play,r,.972,.477,.207;gold,l,.11,.456,.13,STAFF     name, side (l, r), that edge, the lower edge, width: parts of the card, then words if it has any
const SANS = "'Helvetica Neue',Helvetica,Arial,Roboto,sans-serif", SERIF = "Georgia,'Times New Roman',serif";
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// Words as wide as they should be, whatever font a device has. o: more attributes
const word = (t, x, y, size, w, fill, o = '') => `<text x="${x}" y="${y}" font-size="${size}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${fill}" ${/font-family/.test(o) ? '' : `font-family="${SANS}" `}${/font-weight/.test(o) ? '' : 'font-weight="700" '}${o}>${esc(t)}</text>`;
// In the middle at x, not wider than w and not stretched either.
const mid = (t, x, y, size, w, fill, o = '') => { const W = Math.min(w, t.length * size * .74); return word(t, x - W / 2, y, size, W, fill, `font-weight="900" ${o}`); };
const light = c => { const [r, g, b] = c.length < 5 ? [...c.slice(1)].map(x => parseInt(x + x, 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 175; };
const lined = (c, w) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" paint-order="stroke"`;
const GOLD = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0b0"/><stop offset=".5" stop-color="#d9aa38"/><stop offset="1" stop-color="#ffe48c"/></linearGradient>';
const ball = (x, y, r, top = '#e5262b', dark = '#17181c', low = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${low}" stroke="${dark}" stroke-width="${r * .14}"/><path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z" fill="${top}" stroke="${dark}" stroke-width="${r * .14}"/><path d="M${x - r} ${y}h${2 * r}" stroke="${dark}" stroke-width="${r * .22}"/><circle cx="${x}" cy="${y}" r="${r * .32}" fill="${low}" stroke="${dark}" stroke-width="${r * .16}"/>`;
// Two pointed ears and a round face, seen from the front.
const mouse = (fill = '#fcd817', tip = '#17181c') => `<path d="M24 44L4 8q-3-7 5-4l33 26zM76 44L96 8q3-7-5-4L58 30z" fill="${fill}"/><path d="M4 8q-3-7 5-4l14 11-9 11zM96 8q3-7-5-4L77 15l9 11z" fill="${tip}"/><ellipse cx="50" cy="60" rx="34" ry="30" fill="${fill}"/>`;
const cheeks = s => s ? `<text x="25" y="70" font-family="${SANS}" font-weight="900" font-size="20" fill="#d8232a">${s[0]}</text><text x="63" y="70" font-family="${SANS}" font-weight="900" font-size="20" fill="#d8232a">${s[1]}</text>` : '<circle cx="28" cy="66" r="6" fill="#d8232a"/><circle cx="72" cy="66" r="6" fill="#d8232a"/>', eyes = '<circle cx="37" cy="53" r="4.500" fill="#17181c"/><circle cx="63" cy="53" r="4.500" fill="#17181c"/>';
const flame = c => `<path d="M50 8c6 18 26 26 26 50a26 26 0 0 1-52 0c0-13 8-20 12-29 4 5 6 9 7 14 6-10 9-22 7-35z" fill="${c}"/>`;
const DECK = { pikachu: mouse() + eyes + cheeks(), eevee: `<path d="M50 6l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 37l30-3z" fill="#d79a55"/>`, mewtwo: '<circle cx="50" cy="50" r="38" fill="#b566d6"/><path d="M16 50q34-34 68 0-34 34-68 0z" fill="#fff"/><circle cx="50" cy="50" r="12" fill="#5b1f7c"/>', darkrai: '<path d="M66 10a42 42 0 1 0 22 58A36 36 0 0 1 66 10z" fill="#4b5a86"/>', charizard: flame('#f2732c'), cinderace: flame('#ee4b3a'), armarouge: flame('#e8912f') };
// The championships' shield, from 2011 on.
const SHIELD = { regional: '#ee8a2e', city: '#f0bf2c', state: '#4aa35a', national: '#4a7fc6', arena: '#7d5cba', international: '#1f8f9b' }, BALLS = { great: '#2f6fd0', ultra: '#2b2c33', master: '#7a3fb0' };
const CREST = { regional: '#d9552f', state: '#2f7ab8', city: '#e58a2b', national: '#2d5fa8', league: '#7a3f9d', professor: '#2f8a57', gym: '#8a3f97', world: '#b38a2b', international: '#1f6f8b', arena: '#7a4aa8' };
// name → [width, height, drawing(words)]
export const ART = {
  play: [166, 124, () => `<clipPath id="k"><rect x="10" y="10" width="146" height="104" rx="7"/></clipPath><rect x="1" y="1" width="164" height="122" rx="15" fill="#fff"/><rect x="5" y="5" width="156" height="114" rx="12" fill="#121316"/><g clip-path="url(#k)"><path d="M62 0h110v130H62z" fill="#e3262d"/><path d="M52 34l30-14q12 14 24 32l8-4a19 19 0 0 1 2-20q16-14 32 2l12 5-8 6q-2 14-12 18 12 6 13 22l8 2v32H66q14-18 17-30Q68 70 54 62z" fill="#fff"/>${ball(40, 47, 17)}</g>`],
  center: [192, 40, () => `${ball(20, 20, 17, '#d8232a', '#8f1218')}<circle cx="20" cy="20" r="18.500" fill="none" stroke="#fff" stroke-width="2"/>${word('Pokémon Center', 41, 27, 20, 149, '#fff', lined('#1b1c22', 4))}`],
  // gold letters: STAFF, FINALIST, TOP 16
  gold: [134, 32, (s = 'STAFF') => `<defs>${GOLD}</defs>${word(s, 3, 28, 33, 128, 'url(#g)', `font-family="${SERIF}" ${lined('#2a1d02', 5)}`)}`],
  prerelease: [200, 42, () => `<defs>${GOLD}</defs>${ball(21, 21, 17, '#c79a34', '#6d4f10', '#f0d68a')}${word('PRERELEASE', 45, 30, 25, 152, 'url(#g)', lined('#4b370b', 2))}`],
  winner: [180, 42, () => `${ball(21, 21, 17, '#b9bcc4', '#34363d', '#f3f4f7')}${word('WINNER', 46, 31, 28, 130, '#f3f4f7', lined('#2a2c33', 3))}`],
  snow: [110, 110, () => `<defs>${GOLD}</defs><g stroke="url(#g)" stroke-width="7.500" stroke-linecap="round" fill="none">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M55 41V7M44 13l11 11 11-11" transform="rotate(${a} 55 55)"/>`).join('')}</g><circle cx="55" cy="55" r="12" fill="none" stroke="#caa03c" stroke-width="6"/>`],
  // POKÉMON|LEAGUE, LEAGUE|CUP, LEAGUE|CHALLENGE, GREAT BALL|LEAGUE
  league: [124, 140, (s = '') => { const [a, b] = (s || 'POKÉMON|LEAGUE').split('|'); return `<rect x="1" y="1" width="122" height="138" rx="13" fill="#fff"/><rect x="5" y="5" width="114" height="130" rx="10" fill="#17181c"/><path d="M11 72V18q0-7 7-7h88q7 0 7 7v54z" fill="${BALLS[a.split(' ')[0].toLowerCase()] ?? '#e3262d'}"/><path d="M11 66h102v56q0 7-7 7H18q-7 0-7-7z" fill="#fff"/><path d="M11 60h102v9H11z" fill="#17181c"/><circle cx="62" cy="62" r="29" fill="#fff" stroke="#17181c" stroke-width="8"/><circle cx="62" cy="62" r="17" fill="#fff" stroke="#c9ccd3" stroke-width="2"/>${word(a, 18, 108, 15, 88, '#17181c', 'font-weight="900"')}${word(b, b === 'CUP' ? 38 : 18, 124, 15, b === 'CUP' ? 48 : 88, '#17181c', 'font-weight="900"')}`; }],
  // Pokémon, CHAMPIONSHIPS across a shield, which ones on a plate
  champ: [200, 214, s => { const c = SHIELD[s.split(' ')[0].toLowerCase()] ?? '#d8282e', body = 'M100 5l15 12h40l14 12v38l12 14-3 28-12 8q-6 30-26 50H60q-20-20-26-50l-12-8-3-28 12-14V29l14-12h40z'; return `<path d="${body}" fill="#17181c" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="${body}" fill="${c}" stroke="#17181c" stroke-width="5" stroke-linejoin="round"/><path d="M100 142L44 118M100 142L58 158M100 142L142 158M100 142l56-24M100 142l-30-26M100 142l30-26" stroke="#ffffff59" stroke-width="5"/><circle cx="100" cy="142" r="25" fill="${c}" stroke="#ffffffb0" stroke-width="4"/><path d="M75 142h50" stroke="#ffffffb0" stroke-width="4"/><circle cx="100" cy="142" r="8" fill="${c}" stroke="#ffffffb0" stroke-width="4"/>${word('Pokémon', 33, 56, 40, 134, '#f8c630', `font-weight="900" ${lined('#26438f', 8)}`)}${word('TRADING CARD GAME', 40, 76, 13, 120, '#17181c', 'font-weight="900"')}${word('CHAMPIONSHIPS', 5, 111, 32, 190, '#fff', `font-weight="900" ${lined('#17181c', 9)}`)}<path d="M84 194h32l-16 16z" fill="${c}" stroke="#17181c" stroke-width="4" stroke-linejoin="round"/><rect x="20" y="165" width="160" height="31" rx="6" fill="#17181c" stroke="#fff" stroke-width="2.500"/><rect x="26" y="170" width="148" height="21" rx="2" fill="#f4f5f8"/>${mid(s, 100, 187, 18, 138, '#17181c')}`; }],
  // two lines, the second on a ribbon
  crest: [156, 140, s => { const [a, b = 'CHAMPIONSHIPS'] = s.split('|'), c = CREST[a.split(' ')[0].toLowerCase()] ?? '#c8432f'; return `<path d="M30 8h96l16 26-6 54q-22 34-58 48-36-14-58-48l-6-54z" fill="#fff" stroke="#20222a" stroke-width="4" stroke-linejoin="round"/><path d="M37 15h82l13 21H24z" fill="${c}"/>${ball(78, 26, 9)}${mid(a, 78, 62, 22, 92, '#17181c')}<path d="M2 69h152l-9 14 9 14H2l9-14z" fill="${c}" stroke="#20222a" stroke-width="3" stroke-linejoin="round"/>${mid(b, 78, 90, 18, 122, '#fff')}${ball(78, 115, 13)}`; }],
  bear: [184, 62, () => `<rect width="184" height="62" rx="8" fill="#fff"/>${word('BUILD-A-BEAR', 24, 23, 18, 136, '#23252d')}${[...'WORKSHOP'].map((c, i) => word(c, 9 + i * 21, 53, 30, 19, ['#d8452f', '#e8a02c', '#3f9a54', '#2f77bd', '#8c4a9c', '#d8452f', '#3f9a54', '#2f77bd'][i], 'font-weight="900"')).join('')}`],
  // words in a color of their own: "GameStop~#e2231a"
  word: [180, 44, s => { const [t, c = '#fff'] = s.split('~'), W = Math.min(170, t.length * 25); return word(t, 175 - W, 34, 36, W, c, `font-weight="900" ${lined(light(c) ? '#1b1c22' : '#ffffffe6', 6)}`); }],
  pumpkin: [100, 96, () => `<g transform="translate(0 -2)">${mouse('#f08a1d', '#1c1a16')}<path d="M50 32v56M33 36q-12 24 0 48M67 36q12 24 0 48" stroke="#c9620c" stroke-width="2.500" fill="none"/><path d="M45 32q2-9 9-11l3 4q-4 2-4 7z" fill="#4d7a34"/><path d="M30 52l12 5-10 6zM70 52l-12 5 10 6zM32 70q18 14 36 0l-7 9-6-4-5 5-5-5-6 4z" fill="#1c1a16"/></g>`],
  deck: [84, 104, s => { const [d, n] = s.split(' '); return `<circle cx="42" cy="42" r="39" fill="#fff" stroke="#17181c" stroke-width="4"/><g transform="translate(13 12) scale(.58)">${DECK[d] ?? DECK.pikachu}</g>${n ? word(n, 42 - n.length * 9, 102, 32, n.length * 18, '#fff', `font-weight="900" ${lined('#17181c', 6)}`) : ''}`; }],
  thirty: [100, 92, () => `<g stroke="#fff" stroke-width="9" stroke-linejoin="round">${mouse()}</g>${mouse()}${eyes}${cheeks('30')}`],
  favorite: [110, 156, () => `<rect x="4" y="0" width="102" height="70" rx="14" fill="#fff"/><g transform="translate(5 62)"><g stroke="#fff" stroke-width="12" stroke-linejoin="round">${mouse()}</g>${mouse()}${cheeks('30')}</g>${word('WHAT’S', 22, 22, 20, 66, '#17181c', 'font-weight="900"')}${word('YOUR', 29, 41, 20, 52, '#17181c', 'font-weight="900"')}${word('FAVORITE?', 8, 60, 20, 94, '#17181c', 'font-weight="900"')}`],
  day: [120, 128, s => `<circle cx="60" cy="58" r="54" fill="#ffffffe6" stroke="#17181c" stroke-width="2"/>${word(s || 'DAY', 38, 26, 18, 44, '#17181c', 'font-weight="900"')}<g transform="translate(20 22) scale(.8)">${mouse()}${s === '2026' ? '' : eyes}${cheeks(s === '2026' ? '30' : '')}</g>${word('POKÉMON DAY', 4, 124, 18, 112, '#17181c', `font-weight="900" ${lined('#fff', 5)}`)}`],
  gym: [110, 96, () => `<rect x="1" y="1" width="108" height="94" rx="16" fill="#fff"/><rect x="5" y="5" width="100" height="86" rx="13" fill="#1d3f8f"/>${ball(55, 34, 20)}${word('GYM', 22, 84, 27, 66, '#fff', 'font-weight="900"')}`],
  // 1ST, 2ND, 3RD, 4TH or TOP 8 on a rosette
  place: [96, 130, s => { const c = { 1: '#d9ab2b', 2: '#aab1bd', 3: '#b9743a' }[s[0]] ?? '#3b6fb5'; return `<path d="M28 72l-8 54 28-16 28 16-8-54z" fill="${c}" stroke="#20222a" stroke-width="3" stroke-linejoin="round"/><circle cx="48" cy="46" r="43" fill="${c}" stroke="#20222a" stroke-width="3"/><circle cx="48" cy="46" r="33" fill="#fff"/>${word(s.replace(/ PLACE$/, ''), 21, 55, 25, 54, '#17181c', 'font-weight="900"')}`; }],
  w: [70, 56, () => `<defs>${GOLD}</defs>${word('W', 4, 49, 58, 62, 'url(#g)', `font-family="${SERIF}" ${lined('#3f2e08', 4)}`)}`],
  first: [70, 58, () => `<circle cx="35" cy="38" r="17" fill="#121316"/><text x="35" y="49" font-family="${SERIF}" font-weight="700" font-size="30" fill="#fff" text-anchor="middle">1</text>${[...'EDITION'].map((c, i) => `<text x="35" y="13" font-family="${SANS}" font-weight="900" font-size="14" fill="#121316" text-anchor="middle" transform="rotate(${(i - 3) * 27} 35 38)">${c}</text>`).join('')}`],
  // Ours, not a stamp: which version this is, where nobody has shown what's different about it.
  tag: [s => s.length * 11.5 + 30, 40, s => `<rect x="1.500" y="1.500" width="${s.length * 11.5 + 27}" height="37" rx="18.500" fill="#0b0d12e0" stroke="#fff" stroke-width="2"/>${word(s, 15, 27, 20, s.length * 11.5, '#fff', 'font-weight="600"')}`],
};
// How much of the card's width a label takes: the letters of all of them are the same size, unless there are too many.
export const tagWidth = s => Math.min(.78, (s.length * 11.5 + 30) * .0021);
export const svgOf = (name, words = '') => { const [wide, h, draw] = ART[name], w = typeof wide === 'function' ? wide(words) : wide; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}">${draw(words)}</svg>`; };
// "play,r,.972,.477,.207" and so on, read
export const layersOf = key => key.split(';').map(l => { const [name, side, x, y, w, words = ''] = l.split(','); return { name, side, x: +x, y: +y, w: +w, words: decodeURIComponent(words) }; });

// Where the 1st Edition stamp is on a Pokémon, a Trainer and an Energy card, with a little room around it: left, top, right, bottom as parts of the card. The same to a pixel or two in every scan.
const FIRST = { p: [.0335, .520, .128, .583], t: [.159, .879, .250, .9345], e: [.795, .048, .925, .116] };
// Takes it off: every row goes from the color left of it to the color right of it, with the grain of the paper beside it. On a Trainer card the rows aren't softened: a bar runs across right below the stamp.
function heal(x, w, h, kind) {
  const [l, t, r, b] = FIRST[kind].map((v, i) => Math.round(v * (i % 2 ? h : w))), W = r - l, H = b - t, d = x.getImageData(l, t, W, H), p = d.data, n = Math.max(2, Math.round(w / 160)), soft = kind === 't' ? 0 : Math.round(H / 7);
  const at = (q, y, c) => p[(y * W + q) * 4 + c], mean = (from, y, c) => { let s = 0, m = 0; for (let k = -soft; k <= soft; k++) if (y + k >= 0 && y + k < H) for (let i = 0; i < n; i++) { s += at(from + i, y + k, c); m++; } return s / m; };
  const L = [], R = [], grain = []; for (let y = 0; y < H; y++) { L.push([0, 1, 2].map(c => mean(0, y, c))); R.push([0, 1, 2].map(c => mean(W - n, y, c))); for (const [from, m] of [[0, L[y]], [W - n, R[y]]]) for (let i = 0; i < n; i++) grain.push([0, 1, 2].map(c => at(from + i, y, c) - m[c])); }
  for (let y = 0, k = 0; y < H; y++) for (let q = n; q < W - n; q++) { const f = q / (W - 1), g = grain[(k = (k * 16807 + 11 + q) % 2147483647) % grain.length]; for (const c of [0, 1, 2]) p[(y * W + q) * 4 + c] = L[y][c] * (1 - f) + R[y][c] * f + g[c] * .7; }
  x.putImageData(d, l, t);
}
// Paints the layers of `key` over a picture that's already on the canvas. find(address): a picture, or null.
export async function stampOn(canvas, key, find) {
  const x = canvas.getContext('2d'), w = canvas.width, h = canvas.height; let all = true;
  for (const { name, side, x: at, y, w: wide, words } of layersOf(key)) {
    if (name === 'heal') { heal(x, w, h, side); continue; }
    const pic = await find(name === 'logo' ? (/^https:/.test(words) ? words : `https://assets.tcgdex.net/en/${words}/logo.webp`) : 'data:image/svg+xml,' + encodeURIComponent(svgOf(name, words))); if (!pic) { all = false; continue; }
    const W = wide * w, H = W * pic.naturalHeight / pic.naturalWidth; x.imageSmoothingQuality = 'high'; x.drawImage(pic, side === 'r' ? at * w - W : at * w, y * h - H, W, H);
  }
  return all;
}

// The same as a picture of its own, kept as long as the page is open. i: the scan
export async function withStamp(i, key, find) {
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0);
  if (!await stampOn(c, key, find)) return i; // not half of it
  const blob = await new Promise(done => c.toBlob(done, 'image/webp', .93)); if (!blob) return i;
  const out = new Image(); out.src = URL.createObjectURL(blob); await out.decode(); return out;
}
// For pages without the app: an <img> whose address has the stamps behind it.
const load = src => new Promise(done => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
export async function dress(img) { const src = img.src, at = src.indexOf('#v='); if (at < 0) return; const i = await load(src.slice(0, at)), x = i && await withStamp(i, src.slice(at + 3), load); if (x && x !== i && img.src === src) img.src = x.src; }
