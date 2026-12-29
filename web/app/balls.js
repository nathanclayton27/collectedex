// The Poké Ball, Master Ball and symbol patterns on the reverse holos of special sets, drawn as sheets for the shader (foilfx.js, signSheet; what they look like in the light: foilart.js, parallel).
// Shapes, places and facets are traced from the publisher's own layers for these cards (in Pokémon TCG Live) and laid over scans of real ones; which cards those are: ../../site/foils.json, label-symbols.
//
//   ballSheet(kind, name, sign, W) → a canvas. kind 0, Black Bolt and White Flare: one ball. Red: its lines, green: the speckled top half.
//     1, Ascended Heroes: the disc behind the text. Red: where the foil is open in it. sign(g) draws that around 0, 0, in units of an eleventh of the disc's radius.
//     2, Prismatic Evolutions: a whole card, squeezed into a square of W by W. Red: the smooth ball. Green and blue: which way the grooves of each facet run, as cosine and sine of twice the angle.
//   Red is blurred a little, so the shader finds a sharp edge at any size. A name that starts with M is the Master Ball, all others the Poké Ball.
import { reader } from './mosaic.js';

// In a box of 24, the middle at 12, 12.7, 11 to the edge.
const BODY = 'M1 12.07H8.56A3.5 3.5 0 0 1 15.44 12.07H23V13.38H15.44A3.5 3.5 0 0 1 8.56 13.38H1zM9.85 12.7a2.15 2.15 0 1 0 4.3 0a2.15 2.15 0 1 0-4.3 0zM1.17 14.63H7.6A4.8 4.8 0 0 0 16.4 14.63H22.83A11 11 0 0 1 1.17 14.63zM2.52 15.8H6.96A5.93 5.93 0 0 0 17.04 15.8H21.48A9.97 9.97 0 0 1 2.52 15.8z';
const TOP = 'H16.35A4.75 4.75 0 0 0 7.65 10.8z', HEAD = 'M1.17 10.8A11 11 0 0 1 22.83 10.8' + TOP, MASTER = 'M1.17 10.8A11 11 0 0 1 1.85 8.2C1.4 5.3 3.6 1.7 8 2.45A11 11 0 0 1 16 2.45C20.4 1.7 22.6 5.3 22.15 8.2A11 11 0 0 1 22.83 10.8' + TOP;
const EARS = 'M7.2 3.1C8 3.3 7.6 4.6 7 5.6C6.2 7 4.6 7.9 3.3 8C2.5 8 2.5 7.2 2.8 6.3C3.5 4.6 5.4 3.2 7.2 3.1zM16.8 3.1C16 3.3 16.4 4.6 17 5.6C17.8 7 19.4 7.9 20.7 8C21.5 8 21.5 7.2 21.2 6.3C20.5 4.6 18.6 3.2 16.8 3.1z', M = 'M9.95 6L10.85 3.5L12 5L13.15 3.5L14.05 6L13.4 6.2L13 5.15L12 6L11 5.15L10.6 6.2z';
// The facets: the middle of each in thousandths of the card's width and the angle, four digits to one. Each point belongs to the nearest middle, those of the text box apart from the rest.
const CELLS = 'BZ|[A,uzC&8qCh}{CN;qB`9#A37{CScbAZ/JDO,MDB@tDN)XDW-UE*=*EGL0Eal>E1-CFASWG?LHGXsYGH[:G)C;GoZ-G`@=H509Ho:yHU})HZB8HQNRIk%WI9D*IEB:J1d,J.xFJ{SKK9d]K4fbK?@:KVFOJHB_KYV9K]g,LO7lNZk-MUDnMYa-Lkb&Lzm9Mk4.NQFFN[*XNP/_NeKzNd=8Nq-#O?B+OY[&N]fJOFKbOy4)O}xnPxa#R&NUPcU-QyMzQqTtRKUqRn_IQjCbS,G{T%_vSLeWT(0wSnG_Tx7)SoQ;UQPYTj!HU)UjU,+jUT*RTZGWUM(,V=ayUY@9VQwhPRwC%-WZ&)(h%P@0%.-F$aXi${ot%dgK%:AF$j9#$OG=$yQb&EQ=&-I#&cmO&67U%o1W%ef6&_F:&tfg&!z8&o(.(DUH&f!b(bOb&^E,(aZK(PC,&~*I(e/9)@z;(T}0(t`I):Qt)N8))*@-)GV>*3G.*xG{-Yi9-Z36.s~30,ky0b{x3-)>2`g&4RH-6gGW8X_e8/BX:87=9}[W=T6_=9a6?NcWAnHHB|P]DHh#DvVxFtBqH-,[HnHtJ`gIK1SeMFVbNrO_O0kbQd&>Q*qvR}7ITPtbTz!ZW#5>W2a>Wm-+W3izW0gUWn4,WOe;V~KhV~myW5anWPi[VatkWQ-CWYsqW`/]Wj?LX;NYXUajX9c,Y,9IY;xUY)j.XakkY;RUYT$nYA`CYX*eYB13Ya$qXf%@Xy_wYDs>XoutY`wSYFMvY3/]Y:stYYACY_IWZ#(@[,=.Zi{:ZlU3Zlz3Zy+zZr]zZo8LZvy:ZT~)Zp!Z[Jfi[bA#[;l+ZzRX[}MyZ}L4[@3,[/*H[eBW[xq,]3:i]@~Y]oSI],8X]0[v]ZTY]:7^]:r&]i}l]J!,^*+,]Qgb]!!{]U:8%4,O&(RZVyxg]XlW', IN_BOX = 87;
const made = new Map(), pen = W => { const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); return g; };

export function ballSheet(kind, name, sign, W = 1024) {
  const id = kind + name + W; if (made.has(id)) return made.get(id);
  const S = kind > 1 ? W : 512, flat = pen(S), g = pen(S), master = /^M/.test(name), head = new Path2D(master ? MASTER : HEAD), body = new Path2D(BODY), ears = new Path2D(EARS), letter = new Path2D(M);
  g.setTransform(S / 25, 0, 0, S / 25, S / 2, S / 2);
  if (!kind) {
    g.translate(-12, -12.7); g.fillStyle = '#0f0'; g.fill(head); g.save(); g.clip(head); g.strokeStyle = '#f00'; g.lineWidth = 2.3; g.stroke(head); g.restore();
    g.fillStyle = '#f00'; g.fill(body, 'evenodd'); if (master) { g.strokeStyle = '#f00'; g.lineWidth = .8; g.stroke(ears); g.fill(letter); }
  } else if (kind < 2) sign(g);
  else {
    g.setTransform(.01987 * S, 0, 0, .01987 * S * 63 / 88, .4995 * S, .9448 * S * 63 / 88); g.translate(-12, -12.7); g.fillStyle = '#f00'; g.fill(body, 'evenodd'); g.fill(head); if (master) { g.fillStyle = '#000'; g.fill(ears); g.fill(letter); }
    const next = reader(CELLS), all = []; while (next.more()) { const v = next(4), xy = Math.floor(v / 30); all.push([xy % 1000 / 1000, Math.floor(xy / 1000) / 1000, v % 30 * Math.PI / 15]); }
    flat.setTransform(S, 0, 0, S * 63 / 88, 0, 0);
    for (const [part, x0, y0, x1, y1] of [[all.slice(IN_BOX), 0, 0, 1, 1.4], [all.slice(0, IN_BOX), .058, .7, .937, 1.1975]]) for (const [x, y, turn] of part) {
      let p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // the rectangle, cut in the middle between this one and every other
      for (const [u, v] of part) { const a = u - x, b = v - y, c = (u * u + v * v - x * x - y * y) / 2, far = ([X, Y]) => X * a + Y * b - c; if (a || b) p = p.flatMap((q, i) => { const r = p[(i + 1) % p.length], s = far(q), t = far(r), k = s / (s - t); return [...(s <= 0 ? [q] : []), ...(s < 0 !== t < 0 && s && t ? [[q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]] : [])]; }); }
      flat.fillStyle = flat.strokeStyle = `rgb(0,${Math.round(127.5 + 127 * Math.cos(turn))},${Math.round(127.5 + 127 * Math.sin(turn))})`; flat.lineWidth = .0008; flat.beginPath(); for (const q of p) flat.lineTo(...q); flat.closePath(); flat.fill(); flat.stroke();
    }
    flat.setTransform(1, 0, 0, 1, 0, 0);
  }
  flat.globalCompositeOperation = 'lighter'; flat.globalAlpha = .125; for (let i = 0; i < 8; i++) flat.drawImage(g.canvas, Math.cos(i * Math.PI / 4) * S / (kind > 1 ? 790 : 300), Math.sin(i * Math.PI / 4) * S / (kind > 1 ? 900 : 300));
  made.set(id, flat.canvas); return flat.canvas;
}
