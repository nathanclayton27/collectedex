// Cards from another app's list (CSV) for "My collection". Everything happens in the browser: the file isn't sent anywhere.
// TCGplayer's own lists say the product number, which is ours too. The others say set, number and name, in columns with all kinds of names.
//   textOf(bytes)               → the file's text, however the program that wrote it saves letters
//   readList(text)              → { columns, rows: [{ pid, name, set, no, print, count }], skipped: { empty, games, languages } }, or null when it isn't a list of cards
//   matchList(rows, { all, sets, cardsOf, known }) → { found: [{ row, id, open }], missing: [{ row, why, set }] }     known: Map of a set's name as the file has it (saidOf) → slug, from someone's answers (importask.js). set: the set a line belongs to, where only its card isn't there. open: the file didn't say which printing. all: data/all.json, sets: [{ slug, name, code }], groups: [[TCGplayer's name of a set, slug]] (data/groups.json), cardsOf: slug → that set's cards
export const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

// Excel saves a CSV in the letters of Windows (é is one byte) or, as "Unicode Text", with two bytes for each; Excel for Mac has letters and line ends of its own.
export function textOf(bytes) {
  const b = new Uint8Array(bytes), as = (kind, o) => new TextDecoder(kind, o).decode(b); if (b[0] === 0xff && b[1] === 0xfe || b.length > 3 && b[0] && !b[1] && b[2] && !b[3]) return as('utf-16le'); if (b[0] === 0xfe && b[1] === 0xff || b.length > 3 && !b[0] && b[1] && !b[2] && b[3]) return as('utf-16be');
  try { return as('utf-8', { fatal: true }); } catch { return as(b.includes(13) && !b.includes(10) ? 'macintosh' : 'windows-1252'); }
}
// Commas, semicolons or tabs, with quotes around cells that need them.
export function cellsOf(text) {
  text = text.replace(/^\ufeff/, '').replace(/\r(?!\n)/g, '\n'); const said = /^sep=(.)\r?\n/i.exec(text); if (said) text = text.slice(said[0].length);
  const top = text.slice(0, 4000).split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, ''), by = said?.[1] ?? [',', ';', '\t'].map(c => [c, top.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [], whole = s => s.trim().replace(/^="?(.*?)"?$/, '$1'); let row = [], cell = '', quoted = false; // ="058" keeps the 0 in Excel
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === by) { row.push(whole(cell)); cell = ''; }
    else if (c === '\n') { row.push(whole(cell)); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(whole(cell)); rows.push(row); }
  return rows.filter(r => r.some(Boolean));
}

// What a column holds, by its name. The first that fits wins, in this order: "Product Name" before "Simple Name", "Set" before "Set Code".
const COLUMNS = {
  pid: [/^(tcg ?player )?product id$/, /^tcg ?player( product)? id$/, /^tcg ?player$/], name: [/^(product|card) name$/, /^name$/, /^(simple name|title|card|product)$/], set: [/^(set|expansion)( name)?$/, /^(series|console name|group( name)?|edition name)$/], code: [/^(set|expansion) (code|id|abbreviation)$/],
  no: [/^(card|collector|set)? ?(number|no|num)$/, /^#$/, /^collector s number$/], print: [/^(printing|variance|variant|finish|foil|version|print|treatment)$/, /^(foil|holo) ?(type|status)?$/, /^edition$/], count: [/^(total )?(quantity|qty|count|amount|owned|copies)( owned)?$/, /^(have|total)$/],
  game: [/^(game|category|product line|tcg)$/], language: [/^lang(uage)?$/], wish: [/^(watchlist|wish ?list)$/],
};
const columnsOf = head => { const names = head.map(h => h === '#' ? '#' : plain(h)), out = {}; for (const [k, list] of Object.entries(COLUMNS)) for (const re of list) { const i = names.findIndex((n, j) => re.test(n) && !Object.values(out).includes(j)); if (i >= 0) { out[k] = i; break; } } return out; };

export function readList(text) {
  const cells = cellsOf(text); let at = -1, columns;
  for (let i = 0; i < Math.min(6, cells.length); i++) { const c = columnsOf(cells[i]); if (c.pid !== undefined || (c.name !== undefined && (c.set !== undefined || c.code !== undefined))) { at = i; columns = c; break; } }
  if (at < 0) return null;
  const skipped = { empty: 0, games: 0, languages: 0 }, rows = [];
  for (const r of cells.slice(at + 1)) {
    const of = k => columns[k] === undefined ? '' : r[columns[k]] ?? '', count = parseFloat(/\d+([.,]\d+)?/.exec(of('count'))?.[0].replace(',', '.') ?? 1);
    if (!(count > 0) || /^(true|yes|1)$/i.test(of('wish')) && columns.count === undefined) { skipped.empty++; continue; }
    if (of('game') && !/pok/i.test(plain(of('game')))) { skipped.games++; continue; }
    if (of('language') && !/^(en|eng|english)\b/i.test(of('language')) || /\b(japan(ese)?|chinese|korean)\b/i.test(`${of('game')} ${of('set')}`)) { skipped.languages++; continue; }
    rows.push({ pid: /product\/(\d+)|^(\d+)(?:\.0)?$/.exec(of('pid'))?.slice(1).find(Boolean) ?? '', name: of('name'), set: of('set'), code: of('code'), no: of('no').replace(/^#\s*/, ''), print: of('print'), count });
  }
  return { columns, rows, skipped };
}

// The end of our ids: n normal, h holo, r reverse holo, 1 and 1h 1st Edition, u and uh Unlimited. '' when the file doesn't say.
export function printOf(...words) {
  const s = plain(words.join(' ')); if (/\brev(erse)?\b/.test(s)) return 'r';
  const holo = !/\bnon ?(holo|foil)/.test(s) && /\b(holo(foil)?|foil|etched)\b/.test(s), first = /\b(1st|first)( edition| ed)?\b/.test(s);
  return first ? holo ? '1h' : '1' : /\bunlimited\b/.test(s) ? holo ? 'uh' : 'u' : holo ? 'h' : /\b(normal|regular|non ?(holo|foil)|standard|false|no)\b/.test(s) ? 'n' : /^(true|yes)$/.test(s) ? 'h' : '';
}
// The pocket that fits best among a card's printings; the second part says that the file didn't settle it.
const LIKE = { '1h': ['1h', '1'], 1: ['1', '1h'], uh: ['uh', 'h', 'u', 'n'], u: ['u', 'n', 'uh', 'h'], h: ['h', 'uh', '1h'], n: ['n', 'u'], r: ['r'] };
function among(ids, print) {
  const end = id => id.split('-')[1] ?? '', hit = (LIKE[print] ?? []).map(p => ids.find(id => end(id) === p)).find(Boolean); if (hit) return [hit, false];
  return [['n', 'u', 'h', 'uh', '1', '1h', 'r', ''].map(p => ids.find(id => end(id) === p)).find(Boolean) ?? ids[0], ids.length > 1];
}

// "SV03: Obsidian Flames", "XY - Flashfire", "EX Deoxys" and "Sword & Shield—Evolving Skies" are the sets' names here too, without what's in front.
export const bareSet = s => plain(String(s ?? '').replace(/^[A-Z]{1,5}[\d.]*[a-z]?\s*[:\-–—]\s+/, '').replace(/^(pok[eé]mon|sword & shield|scarlet & violet|sun & moon|black & white|mega evolution|xy|ex|diamond & pearl|heartgold & soulsilver)\s*[:\-–—]\s*/i, '')).replace(/^(pokemon|ex|hs|hgss) /, '').replace(/ (set|expansion)$/, '');
export const bareNo = s => String(s ?? '').split('/')[0].trim().toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
export const words = s => new Set(plain(String(s ?? '').replace(/#\s?[A-Z]{0,4}\d+[a-z]?\b/g, ' ').replace(/[([].*?[)\]]/g, ' ').replace(/\s-\s*[A-Z]*\d+[a-z]?\s*(\/\s*[A-Z]*\d+)?/g, ' ')).split(' ').filter(w => w && !/^\d+$/.test(w)));

// Several cards can share a set, a number and a name: league promos, staff cards. What stands in brackets behind the name, or in the printing, tells them apart.
const EDITIONS = /^(holo|holofoil|foil|reverse|normal|regular|promo|card|version|edition|1st|first|unlimited|full|art|secret|rare|alternate|pokemon|the|and|of)$/;
const marksOf = s => new Set(plain(s).split(' ').filter(w => w && !/^\d{1,3}$/.test(w) && !EDITIONS.test(w)).map(w => w.replace(/s$/, '')));
const inBrackets = s => [...String(s ?? '').matchAll(/[([]([^)\]]*)[)\]]/g)].map(m => m[1]).join(' ');
const staffed = s => /\bstaff\b/i.test(s);
function closest(hits, r) {
  const said = `${inBrackets(r.name)} ${inBrackets(r.set)} ${r.print}`, likes = LIKE[printOf(r.print)], mine = marksOf(said), fit = c => { const w = marksOf(`${c.variant ?? ''} ${inBrackets(c.name)}`); let n = 0; for (const x of mine) n += w.has(x) ? 2 : -1; for (const x of w) if (!mine.has(x)) n--; return likes?.includes(c.id.split('-')[1]) ? n + 2 : n; };
  const list = hits.filter(c => staffed(`${c.variant ?? ''} ${c.name}`) === staffed(said)).map(c => [c, fit(c)]), best = Math.max(...list.map(x => x[1])); return list.filter(x => x[1] === best).map(x => x[0]);
}

// The number a line says, also where it stands in the name: "Clefable #17", "Pikachu 58/102". Without what's behind the slash.
export const numberIn = r => bareNo(r.no || /(?:^|[\s(#-])([A-Z]{0,4}\d+[a-z]?)\s*\/\s*[A-Z]*\d+/.exec(r.name)?.[1] || /#\s?([A-Z]{0,4}\d+[a-z]?)\b/.exec(r.name)?.[1]);
// How much of two names is the same, from 0 to 1. It takes more than what many cards have: "Ceruledge ex" isn't "Gardevoir ex" with a wrong number, and neither are "Fire Energy" and "Water Energy" or two of Misty's Pokémon alike.
const MANY = new Set('ex gx v vmax vstar vunion star lv x m e4 gl fb g c mega dark light shining radiant break prime legend delta species alolan galarian hisuian paldean energy basic team rocket magma aqua s lt the of and pokemon'.split(' '));
export function alike(mine, w) { let n = 0, own = 0; for (const x of mine) if (w.has(x)) { n++; if (!MANY.has(x)) own++; } if (!n) return 0; const all = Math.max(mine.size, w.size); if (n < all && own) { let last; for (const x of w) { if (x === 's' && last && mine.has(last) && !MANY.has(last)) own--; last = x; } } return n === all || own > 0 ? n / all : 0; }
// A line's set as the file writes it, for asking about it once.
export const saidOf = r => plain(r.set) || plain(r.code);
// The short ways sets are written: "OBF" and "SV03" from the catalog, "sv03.5", "sv3pt5" and "swsh35" as other catalogs number them (their address is in a set's logo). Only those that one set has.
const shortId = s => String(s ?? '').trim().toLowerCase().replace(/(\d)pt(\d)/, '$1.$2').replace(/^([a-z]+)0+(?=\d)/, '$1');
export function codesOf(sets) {
  const out = new Map(), add = (k, s) => { if (k) out.set(k, out.has(k) && out.get(k) !== s.slug ? null : s.slug); };
  for (const s of sets) { for (const c of (s.code ?? '').split(' ')) add(shortId(c), s); const id = shortId(/\/en\/[^/]+\/([^/]+)\/logo/.exec(s.logo)?.[1]); if (/\d/.test(id)) { add(id, s); if (id.includes('.')) add(id.replace('.', ''), s); } } return out;
}

export async function matchList(rows, { all, sets, groups = [], cardsOf, known }) {
  let found = []; const byPid = new Map(), missing = [];
  for (const [, row] of all.sets) for (const x of row.split(';')) { const id = x.slice(0, x.indexOf('|')), pid = id.split('-')[0]; if (!byPid.has(pid)) byPid.set(pid, new Set()); byPid.get(pid).add(id); }
  const names = new Map(); for (const s of sets) for (const n of [plain(s.name), bareSet(s.name)]) if (n && !names.has(n)) names.set(n, s.slug);
  for (const bare of [plain, bareSet]) for (const [name, slug] of groups) { const n = bare(name); if (n && !names.has(n)) names.set(n, slug); }
  const take = (list, r) => { const [id, open] = among(list, printOf(r.print) || printOf(r.name.match(/[([].*?[)\]]/g)?.join(' ') ?? '')); found.push({ row: r, id, open }); };
  const perSet = new Map(), codes = codesOf(sets), byCode = new Map(); // byCode: sets that were only recognized by such a code, with their lines
  for (const r of rows) {
    if (r.pid && byPid.has(r.pid)) { take([...byPid.get(r.pid)], r); continue; }
    if (!r.name && !r.no) { missing.push({ row: r, why: r.pid ? 'number' : 'empty' }); continue; }
    const sure = known?.get(saidOf(r)) ?? names.get(plain(r.set)) ?? names.get(bareSet(r.set)), slug = sure ?? codes.get(shortId(r.code)) ?? codes.get(shortId(r.set)); if (slug && !sure) { const k = `${slug}|${saidOf(r)}`; byCode.has(k) ? byCode.get(k).push(r) : byCode.set(k, [r]); }
    if (!slug) { missing.push({ row: r, why: 'set' }); continue; } if (!perSet.has(slug)) perSet.set(slug, []); perSet.get(slug).push(r);
  }
  for (const [slug, list] of perSet) {
    const cards = (await cardsOf(slug)).map(c => ({ c, w: words(c.name), no: [bareNo(c.pn ?? c.no), bareNo(c.no)] })); // once, not for every line of a long file
    for (const r of list) {
      const no = numberIn(r), mine = words(r.name), like = w => alike(mine, w);
      // The number has to fit and the name has to be alike. Without a number the name has to be the same, and only one card may have it.
      const near = cards.filter(x => no ? x.no.includes(no) : true).map(x => [x.c, like(x.w)]).filter(([, l]) => no ? l >= .34 || !mine.size : l === 1), best = Math.max(0, ...near.map(x => x[1])), hits = closest(near.filter(x => x[1] === best).map(x => x[0]), r);
      if (!hits.length || (!no && new Set(hits.map(c => c.pid)).size > 1)) { missing.push({ row: r, why: no || hits.length < 2 ? 'card' : 'several', set: slug }); continue; }
      take([...new Set(hits.map(c => c.id))], r);
    }
  }
  // A code is short, and somebody may mean something else by it: if most of its cards aren't in that set, it's a set we don't know.
  for (const [k, l] of byCode) { const mine = new Set(l), bad = missing.filter(m => mine.has(m.row)); if (bad.length * 2 <= l.length) continue; for (const m of bad) { m.why = 'set'; delete m.set; } for (const x of found) if (mine.has(x.row)) missing.push({ row: x.row, why: 'set' }); found = found.filter(x => !mine.has(x.row)); }
  return { found, missing };
}
