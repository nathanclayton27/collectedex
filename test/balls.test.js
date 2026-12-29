// The ball and symbol patterns (web/app/balls.js) and which card gets which. The canvas is a stand-in that writes down what's drawn.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const drawn = [];
class Shape { constructor(d) { this.d = d; } }
Object.assign(globalThis, { Path2D: Shape, document: { createElement: () => { const c = {}; let at = []; const own = { canvas: c, beginPath: () => { at = []; }, lineTo: (x, y) => at.push([x, y]), fill: p => drawn.push([p?.d ?? at, own.fillStyle]) }, g = new Proxy(own, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; } } });
const { ballSheet } = await import('../web/app/balls.js'), { foilFx, signSheet } = await import('../web/app/foilfx.js');
const card = (set, d, variant, tags = ['fire-type'], more) => ({ id: '1-r', pid: 1, name: 'Eevee 74', no: '74', set, d, type: 'Common', rarity: 'Common', variant, sp: [133], tags, area: { kind: 'frame', subject: 'plain', box: [.08, .1, .92, .5] }, ...more });

test('Prismatic Evolutions: the facets fill the card and the text box without a gap', () => {
  drawn.length = 0; const c = ballSheet(2, 'Poké Ball', () => {}, 1024); assert.equal(c.width, 1024); assert.equal(ballSheet(2, 'Poké Ball', () => {}, 1024), c); // drawn once
  const cells = drawn.filter(([p]) => Array.isArray(p)).map(([p]) => p); assert.equal(cells.length, 236);
  const size = l => l.reduce((sum, p) => sum + Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2, 0), box = cells.filter(p => p.every(([x, y]) => x > .057 && x < .938 && y > .699 && y < 1.198)).slice(-87);
  assert.ok(Math.abs(size(cells) - 1.4 - .879 * .4975) < .001, String(size(cells))); assert.ok(Math.abs(size(box) - .879 * .4975) < .001, String(size(box)));
});
test('each ball pattern has the sheet of its set', () => {
  const at = (...a) => { const f = foilFx(card(...a)); return [f.key, f.a[1]]; };
  for (const [set, d, kind, names] of [['Black Bolt', 202507, 0, ['Poké Ball', 'Master Ball']], ['Ascended Heroes', 202601, 1, ['Energy Symbol', 'Love Ball', 'Team Rocket']], ['Prismatic Evolutions', 202501, 2, ['Poké Ball', 'Master Ball']]]) {
    for (const n of names) assert.deepEqual(at(set, d, n + ' pattern'), ['parallel', kind], `${set}: ${n}`); const sheets = names.map(n => signSheet(card(set, d, n + ' pattern'))); assert.equal(new Set(sheets).size, names.length, set + ': each its own'); }
});
test('Shrouded Fable: basic Energy has the hexagons of the reverse holos, only on its colored field', () => {
  const energy = foilFx(card('Scarlet & Violet Energies', 202408, 'Shrouded Fable · Reverse Holo', ['basic-energy', 'energy'], { name: 'Basic Fire Energy 2', no: '2', sp: [] })), common = foilFx(card('Shrouded Fable', 202408, 'Reverse Holo'));
  assert.deepEqual([energy.key, energy.a[1]], ['chains', 1]); assert.deepEqual([common.key, common.a[1]], ['chains', 0]);
});
test('every program with the foils has the card’s picture before them: the mosaic looks there for the circles of retreat and resistance', () => {
  for (const f of ['app/foilfx.js', 'app/glass.js', 'casefoil.js', 'foils-draw.js']) { const t = fs.readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'), at = t.search(/\$\{FOILFX\}|\+ FOILFX/); assert.ok(at > 0, f); const map = t.lastIndexOf('uniform sampler2D map;', at); assert.ok(map > 0 && at - map < 80, f); }
});
