// What "All pages" (allpages.js) has to work out: how large the small pages are, which of them are near the screen, how a name fits its pocket, what a search finds and where that is. Nothing in here needs a page, so test/allpages.test.js can check it.

// ── sizes ── The small pages have the shape of the binder's own. On a phone they're as wide as the screen, with pockets just tall enough for their words.
const EDGE = 6, SEAM = 4; // around the pockets of a page, and between them
// width: what there is. sub: a pocket also says which set its card is from. → across: how many pages side by side; page, tall: one page; pitch: from one row to the next; pocket: [width, height]; head: the line with its number.
export function shape({ width, cols, rows, narrow = false, sub = false }) {
  const gap = narrow ? 14 : 16, below = narrow ? 20 : 18, head = 24, seams = n => EDGE * 2 + (n - 1) * SEAM, least = Math.max(narrow ? 0 : 96, cols * (narrow ? 96 : 70) + seams(cols));
  const across = Math.max(1, Math.floor((width + gap) / (least + gap))), page = (width - (across - 1) * gap) / across, wide = (page - seams(cols)) / cols, need = sub ? 98 : 84;
  const high = narrow ? need : Math.max(need, (page / (.75 * cols / rows) - seams(rows)) / rows), tall = high * rows + seams(rows);
  return { across, page, gap, head, tall, pitch: head + tall + below, pocket: [wide, high] };
}
export const rowsOf = (pages, s) => Math.ceil(pages / s.across);
// The first and last page to draw when the screen shows what lies from top on. more: how far beyond the screen.
export function near(top, height, more, pages, s) {
  const last = rowsOf(pages, s) - 1, row = y => Math.min(last, Math.max(0, Math.floor(y / s.pitch))); return [row(top - more) * s.across, Math.min(pages, (row(top + height + more) + 1) * s.across) - 1];
}
export const placeOf = (p, s) => [p % s.across * (s.page + s.gap), Math.floor(p / s.across) * s.pitch];

// ── words on a pocket ──
// How wide the letters of the display face are, in thousandths of their height: at its narrowest (50%) and at 100%. It has a width axis, and in between they grow evenly. Written down once, so nothing has to be measured in the page.
const WIDE = new Map([...'A281716B277669C278668D274659E191570F191532G279688H277673I142300J277652K287621L193514M451887N356766O275695P277630Q281698R280648S280664T232631U280692V287677W461996X301677Y293691Z195583a289650b280653c284621d282652e284652f219495g281657h279641i147282j152294k293619l143275m420949n279639o280655p280653q281652r279629s287640t209522u283639v292622w479917x297636y302609z1965370276585124355022755963271604429759452715906271596724153982705899271594 086255-189451.154229,165292:154234!174246?298588/219443’111189\'112167“213325”213325"190266&356791(174348)175349+220293é284652É191570®353645'.matchAll(/(.)(\d{3})(\d{3})/gu)].map(([, x, a, b]) => [x, [a / 1000, b / 1000]])), OTHER = [.6, .6];
export const em = (word, stretch) => { let w = 0; for (const x of word) { const [a, b] = WIDE.get(x) ?? OTHER; w += a + (b - a) * (stretch - 50) / 50; } return w * 1.06; }; // 6% to spare: some screens round every letter to whole pixels
// The clearest letters whose longest word and whose lines have room: somewhat smaller ones before squeezed ones.
const STRETCH = [80, 72, 64, 56, 50], looks = new Map(); export const LINE = 1.1, LEAST = 10, AIR = .09; // AIR: a little more between two words than the face has, which almost joins them when it's narrow
const clearest = most => looks.get(most) ?? looks.set(most, Array.from({ length: (most - LEAST) * 2 + 1 }, (_, i) => STRETCH.map(stretch => ({ size: most - i / 2, stretch }))).flat().sort((a, b) => b.size * b.stretch ** .7 - a.size * a.stretch ** .7)).get(most);
export function fit(name, [width, height], most) {
  const words = name.split(' ').map(x => STRETCH.map(s => em(x, s))), spaces = STRETCH.map(s => em(' ', s) + AIR);
  for (const { size, stretch } of clearest(most)) {
    const k = STRETCH.indexOf(stretch), w = words.map(x => x[k] * size); if (Math.max(...w) > width) continue;
    let lines = 1, x = 0; for (const n of w) { if (x && x + spaces[k] * size + n > width) { lines++; x = n; } else x += (x ? spaces[k] * size : 0) + n; }
    if (lines * size * LINE <= height) return { size, stretch, lines };
  }
  return { size: LEAST + 1, stretch: 56, lines: Math.max(1, Math.floor(height / ((LEAST + 1) * LINE))) }; // it ends in dots
}
// A number stays on its line, however long it is: how wide its letters may be.
export const slim = (no, width, px = 14) => [86, 78, 70, 62, 50].find(s => em(no, s) * px <= width) ?? 50;
// The number as it's said: "4" for 004/165, "TG12" for TG12/TG30.
export const numberOf = no => String(no ?? '').split('/')[0].trim().replace(/^0+(?=\d)/, '');
// Its color comes from its type, so the pages show where Fire ends and Water begins.
const TYPES = ['grass', 'fire', 'water', 'lightning', 'psychic', 'fighting', 'darkness', 'metal', 'dragon', 'fairy', 'colorless'];
export function kindOf(c) { const t = c.tags ?? []; return TYPES.find(x => t.includes(`${x}-type`)) ?? (t.includes('gold') ? 'gold' : /energy/i.test(c.name) && !t.includes('trainer') ? 'energy' : 'trainer'); }

// ── searching ── Every word that's typed has to begin a word of the name (or of the set, where that stands on the pocket too) or the number.
const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '').toLowerCase();
const parts = s => { const l = plain(s).split(/[\s()/,:&]+/).filter(Boolean); return [...l, ...l.filter(x => x.includes('-')).flatMap(x => x.split('-')).filter(Boolean)]; };
// list: [{ name, no, set }], with null for an empty pocket. → find(text): { hits: where they are in the list, first: the best of them }
export function finder(list) {
  const all = list.map(c => { if (!c) return null; const no = plain(numberOf(c.no)); return { words: [...parts(c.name), ...parts(c.set)], no, digits: no.replace(/^\D+/, ''), of: plain(String(c.no ?? '').split('/')[1]).replace(/^0+(?=\d)/, '') }; });
  return text => {
    const asked = plain(text).replace(/#/g, '').split(/\s+/).filter(Boolean).map(w => { const [a, b] = w.split('/'); return { w, a: a.replace(/^0+(?=\d)/, ''), b: b?.replace(/^0+(?=\d)/, ''), slash: w.includes('/') }; }); if (!asked.length) return { hits: [], first: -1 };
    const fits = (x, { w, a, b, slash }) => slash ? x.no === a && x.of.startsWith(b ?? '') : /\d/.test(a) && (x.no.startsWith(a) || x.digits.startsWith(a)) || x.words.some(y => y.startsWith(w));
    const hits = []; let first = -1; for (let i = 0; i < all.length; i++) { const x = all[i]; if (!x || !asked.every(t => fits(x, t))) continue; hits.push(i); if (first < 0 && asked.some(t => x.no === t.a)) first = i; }
    return { hits, first: first < 0 ? hits[0] ?? -1 : first };
  };
}
// Where on its page the pocket is, in words: "top left", "row 4, left", "pocket 2".
export function spotOf(i, cols, rows) {
  const r = Math.floor(i / cols), c = i % cols, down = rows === 1 ? '' : rows === 2 ? ['top', 'bottom'][r] : rows === 3 ? ['top', 'middle', 'bottom'][r] : `row ${r + 1}`, over = cols === 1 ? '' : cols === 2 ? ['left', 'right'][c] : cols === 3 ? ['left', 'middle', 'right'][c] : `pocket ${c + 1}`;
  if (down === 'middle' && over === 'middle') return 'in the middle'; return down && over ? /\d/.test(down + over) ? `${down}${/\d/.test(down) ? '' : ' row'}, ${over}` : `${down} ${over}` : down || over;
}
