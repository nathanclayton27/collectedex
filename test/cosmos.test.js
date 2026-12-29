// The cosmos foil: the traced pieces and how they lie on each card (web/app/cosmos.js). The canvas is a stand-in that keeps what's put on it.
import test from 'node:test';
import assert from 'node:assert/strict';
let put = null, at = [0, 0], shape = null, shapes = [], discs = []; const tones = []; // what is filled: its kind, where, how large, its color
globalThis.document = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData(p) { put = p.data; }, drawImage() {}, createLinearGradient: () => ({ addColorStop(_, c) { tones.push(c); } }), createRadialGradient: () => ({ hollow: true, addColorStop() {} }),
  setTransform(a, b, c, d, x, y) { at = [x, y]; }, beginPath() { shape = null; }, fill() { if (shape) shapes.push({ ...shape, at, tone: this.fillStyle }); }, lineTo(x, y) { shape ??= { kind: 'corners', l: [] }; shape.l.push([x, y]); }, ellipse(x, y, p, q, a) { shape = { kind: 'oval', p, q, a }; }, arc(x, y, r) { shape = { kind: 'disc', r }; discs.push([x, y, r]); } }) }) };
const { cosmosSheet, layOf, starSheet, starsOf } = await import('../web/app/cosmos.js'), { foilFx } = await import('../web/app/foilfx.js'), N = 200;

test('both pieces are whole: as much shines as on the scans and photos, fine specks and shapes of all sizes', () => {
  for (const [piece, low, high, large, specks] of [['old', .11, .18, 250, 1300], ['fine', .08, .15, 120, 2000]]) {
    shapes = []; const c = cosmosSheet(piece), W = 1024, area = s => s.kind === 'oval' ? Math.PI * s.p * s.q : s.kind === 'disc' ? Math.PI * s.r ** 2 : Math.abs(s.l.reduce((n, [x, y], i) => { const [a, b] = s.l[(i + 1) % s.l.length]; return n + x * b - a * y; }, 0)) / 2; assert.ok(c.repeats && c.width === W && c.height === W, 'a power of two, so old graphics chips can repeat it'); assert.equal(cosmosSheet(piece), c, 'drawn once');
    const own = shapes.filter(s => s.at[0] >= 0 && s.at[0] < W && s.at[1] >= 0 && s.at[1] < W), ovals = own.filter(s => s.kind === 'oval'), rest = own.filter(s => s.kind !== 'oval'), lit = own.reduce((n, s) => n + area(s), 0) / W / W; assert.ok(rest.length > large && rest.length < 2 * large, `${piece}: ${rest.length} large ones`); assert.ok(ovals.length > specks && ovals.length < 1.4 * specks, `${piece}: ${ovals.length} specks`); assert.ok(lit > low && lit < high, `${piece}: ${lit} shines`);
    for (const s of own) if (typeof s.tone === 'string') { const [r, g, b] = s.tone.match(/\d+/g).map(Number); assert.ok(r || g, 'each shines from some side'); assert.ok(b > 0 && b < 256, 'and has a number of its own'); }
    assert.ok(ovals.every(s => s.p > s.q && s.p < 9), 'specks are small and longer than wide'); assert.ok(rest.every(s => Math.sqrt(area(s) / Math.PI) < W * .046)); assert.ok(rest.some(s => s.kind === 'corners' && s.l.length === 4), 'diamonds'); assert.ok(rest.some(s => s.kind === 'corners' && s.l.length > 20), 'bursts'); assert.equal(own.filter(s => s.tone.hollow).length, piece === 'old' ? 1 : 0, 'one planet');
  }
});

test('a card whose scan shows its foil has it in the same place, others the way their set has it', () => {
  const lugia = layOf({ pid: 86903, set: 'Neo Genesis' }, .3), again = layOf({ pid: '86903', set: 'Neo Genesis' }, .9); assert.deepEqual(lugia, again); const turn = ({ lay: [a, b] }) => Math.round(((Math.atan2(b, a) * 180 / Math.PI) + 360) % 360 / 90) % 4, wide = ({ lay: [a, b] }) => 1 / Math.hypot(a, b);
  assert.equal(turn(lugia), 3); assert.ok(Math.abs(wide(lugia) - .834) < .012); for (const s of [.01, .37, .62, .99]) { const x = layOf({ pid: 1, set: 'Skyridge' }, s); assert.equal(turn(x), 0); assert.ok(!x.mirrored); assert.ok(x.lay[2] >= 0 && x.lay[2] < 1); assert.ok(layOf({ pid: 1, set: 'Neo Destiny' }, s).mirrored); assert.equal(turn(layOf({ pid: 1, set: 'Aquapolis' }, s)), 3); }
  const seen = new Set([...Array(60)].map((_, i) => turn(layOf({ pid: 1, set: 'Gym Heroes' }, i / 60)))); assert.deepEqual([...seen].sort(), [1, 3]); assert.ok(Math.abs(wide(layOf({ pid: 86903 }, .3, 'fine')) - .7085) < 1e-6, 'the finer piece is smaller'); assert.ok(Math.abs(wide(layOf({ pid: 86903 }, .3, 'round')) - .802) < 1e-6);
});

test('which piece: old until August 2009, finer from Arceus to 2013 and since fall 2023, round ones in between', () => {
  const kind = (pid, set, d, more = {}) => { const x = foilFx({ pid, set, d, name: 'Lugia', rarity: 'Holo Rare', variant: 'Holo', sp: [249], area: { kind: 'window' }, ...more }); assert.equal(x.key, 'cosmos'); assert.equal(x.lay.length, 4); return x.a[1]; };
  assert.equal(kind(1, 'Neo Genesis', 200012), 0); assert.equal(kind(1, 'Skyridge', 200305), 2); assert.equal(kind(1, 'Supreme Victors', 200908), 0); assert.equal(kind(1, 'Arceus', 200911), 4); assert.equal(kind(1, 'Undaunted', 201008), 4);
  assert.equal(kind(166411, 'SM Promos', 201802, { rarity: 'Promo', variant: '', name: 'Pikachu SM98', no: 'SM98', sp: [25] }), 1); assert.equal(kind(552783, 'Paradox Rift', 202311, { variant: 'Cosmos holo' }), -1); assert.equal(kind(491184, 'Scarlet & Violet Promos', 202303, { rarity: 'Promo', variant: 'Cosmos holo' }), -1); for (const pid of [491185, '497061', 512049]) assert.equal(kind(pid, 'Scarlet & Violet Promos', 202304, { rarity: 'Promo', variant: 'Cosmos holo' }), 1, 'these three only came with the round one');
  // a high product number says when a card was listed, not when it was printed: only Prize Packs with older cards came later than the date of the set
  assert.equal(kind(691978, 'POP Series 1', 200409, { name: 'Rayquaza 3', no: '3', sp: [384], variant: 'Blister exclusive · 2006 · Cosmos holo' }), 0); assert.equal(kind(695469, 'Team Up', 201902, { variant: 'Library exclusive · Cosmos holo' }), 1); assert.equal(kind(703805, 'Silver Tempest', 202211, { variant: 'Play! Pokémon stamp · Cosmos holo' }), -1);
});

test('the smooth piece: only discs, most of them dust, none as large as the ones that lie on top', () => {
  discs = []; const c = cosmosSheet('round'), wide = discs.map(([, , r]) => r * 2 / 1024 * .802), count = (a, b) => wide.filter(d => d >= a && d < b).length; assert.ok(c.repeats && c.width === 1024); assert.equal(cosmosSheet('round'), c);
  assert.ok(count(0, .0045) > 1800); assert.ok(count(.0045, .012) > 150 && count(.0045, .012) < 320); assert.ok(count(.012, .035) > 25 && count(.012, .035) < 90); assert.equal(count(.035, 1), 0); assert.ok(discs.every(([x, y, r]) => x > -r && y > -r && x < 1024 + r && y < 1024 + r));
});

test('starlight: one piece on every card, where the scan shows it and the way its set has it', () => {
  const same = starsOf({ pid: 42382, set: 'Base Set', variant: 'Unlimited' }, .3); assert.deepEqual(same, starsOf({ pid: '42382', set: 'Base Set', variant: 'Unlimited' }, .8)); assert.equal(same.way, 2);
  const star = (x, y, { lay: [p, q, a, b], way, skew }) => { let u = [x, y]; if (way % 4 > 1) u = [-u[1], u[0]]; if (way % 2) u = u.map(v => -v); if (way > 3) u = [-u[1], -u[0]]; const at = [(p * u[0] + skew * u[1]) / .4235 + a, (q * u[1] - skew * u[0]) / .4175 + b]; return [(at[0] - Math.floor(at[0])) * .4235, (at[1] - Math.floor(at[1])) * .4175]; };
  const [x, y] = star(.8495, .4843, same); assert.ok(Math.hypot(x - .3361, y - .2872) < .006, `the large star right of Charizard is the large one of the piece: ${x} ${y}`);
  const one = starsOf({ pid: 107001, set: 'Base Set', variant: '1st Edition' }, .3), two = starsOf({ pid: 107001, set: 'Base Set', variant: 'Shadowless' }, .3); assert.notEqual(one.way, two.way, 'each has a scan of its own'); assert.deepEqual(starsOf({ pid: 45130, set: 'Jungle', variant: '1st Edition' }, .1), starsOf({ pid: 45130, set: 'Jungle', variant: 'Unlimited' }, .7), 'these share one');
  for (const s of [.02, .5, .97]) { const { lay, way } = starsOf({ pid: 1, set: 'Fossil', variant: '' }, s); assert.ok(way < 2); assert.equal(lay[0], 1.01); assert.ok(lay[2] >= 0 && lay[2] < 1 && lay[3] >= 0 && lay[3] < 1); }
  const c = starSheet(256), d = put; assert.ok(c.repeats); assert.equal(starSheet(256), c); let level = 0, up = 0; for (let k = 0; k < d.length; k += 4) { level += d[k] > 60; up += d[k + 1] > 60; } for (const n of [level, up]) assert.ok(n / 256 / 256 > .08 && n / 256 / 256 < .35, `${n / 65536}`);
  const fx = (set, d) => foilFx({ pid: 1, set, d, name: 'Lapras', rarity: 'Holo Rare', variant: 'Holo', sp: [131], area: { kind: 'window' } }); assert.equal(fx('Fossil', 199910).key, 'starlight'); assert.equal(fx('Fossil', 199910).lay.length, 4); assert.equal(fx('Evolutions', 201611).a[1], 9); assert.equal(fx('Evolutions', 201611).lay, undefined);
});
