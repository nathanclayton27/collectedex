// A checklist to print for every set (web/sheet.html → checklist/evolving-skies.html), and the page that lists them all (web/checklist.html).
// The sheet is in the page's own HTML, laid out here in millimeters: which row goes into which column, and how small its words have to be. So it's there without scripts, it prints the same from every browser, and what's on the screen is what comes out of the printer.
// One size fits both Letter and A4, also in a browser that keeps half an inch around it: 196 mm wide and 253 mm high (web/sheet.css). No prices: those are old by tomorrow.
import { address } from '../web/pictures.js';
import { pathOf } from '../web/share.js';
import { drawn } from '../web/swapcode.js';
import { editionOf, kindOfVersion, linesOf, tally } from './master.js';
import { open } from './shelves.js';
import { across, ON_RESULTS, withSite } from './width.js';
import { nameOf } from './written.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], num = n => n.toLocaleString('en-US'), many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
const text = s => String(s ?? '').replaceAll("'", '’').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), when = d => d % 100 ? `${MONTHS[d % 100 - 1]} ${Math.floor(d / 100)}` : String(Math.floor(d / 100)), n2 = x => +x.toFixed(2);

// How wide the letters of Hanken Grotesk are, in hundredths of its size. Measured once in a browser (weight 500; 650 is a hundredth wider). Letters that aren't here count as wide ones.
const WIDE = Object.entries({ 24: '!(),.:;', 23: "'ijì", 25: 'I{}', 26: ' |', 27: '[]l’‘', 33: '-·', 34: 'f', 35: '"t', 40: '*', 41: 'r', 42: '/–', 45: '“”', 47: 'sz', 50: 'L', 52: '?cg', 53: 'vxy', 54: 'aeké', 55: 'Jhnuñ', 56: '$+0123456789=FP', 57: 'S', 58: 'Ebdopq', 59: 'TZ', 60: 'BR★δ◇☆', 61: 'Y', 64: 'K', 65: 'AX', 66: 'UV', 68: 'DHN…', 69: '&', 71: 'C', 73: 'G', 75: 'Ow', 78: 'Q', 83: 'm', 85: 'M', 96: 'W' }).reduce((m, [w, l]) => { for (const c of l) m[c] = w / 100; return m; }, {});
export const wide = t => [...t].reduce((a, c) => a + (WIDE[c] ?? .66), 0);

// Each version has a sign of its own: a square for the card, a circle for its reverse holo, a Poké Ball, and a letter in the circle for the others.
const SIGNS = { r: ['o', '', 'Reverse holo'], 'Poké Ball': ['o ball', '', 'Poké Ball'], 'Master Ball': ['o', 'M', 'Master Ball'], 'Energy Symbol': ['o', 'E', 'Energy symbol'], peel: ['o', 'D', 'Ditto to peel'], '1st Edition': ['o', '1', '1st Edition'], Shadowless: ['', 'S', 'Shadowless'], Unlimited: ['', '', 'Unlimited'], card: ['', '', 'Card'] };
const signOf = k => SIGNS[k] ?? ['o', k[0], k];
const box = (k, at, id) => { const [cls, letter] = signOf(k), c = [['a', 'b', 'c', 'd'][at], cls].filter(Boolean).join(' '); return `<i class="${c}"${letter ? ` data-l="${letter}"` : ''}${id ? ` data-i="${id}"` : ''}></i>`; };

export const HIGH = 253, TOP = 6, HEAD = 29, ROOM = 211, WIDTH = 196, GAP = 4, MOST = 61; // mm: the sheet's upper part, the rows below it, its width, between two columns; and how many rows a column can have before they're too small to read
// Everything on the sheets: { rows: [{ head } | { no, name, boxes: [[kind, id]], strong }], used: [[kind, how many]], columns: Map(kind → which box) }
export function rowsOf(set) {
  const t = tally(set), cards = open(set.cards), printed = t.editions.length > 0, lines = linesOf(cards), used = new Map(), rows = [], other = [], loose = [], id = c => c.mark ?? c.id;
  const lasts = [...Map.groupBy(lines.map(l => (l[0].no ?? '').match(/^\d+[a-z]?\/(\d+)$/i)?.[1]).filter(Boolean), x => x)].sort((a, b) => b[1].length - a[1].length)[0], of = lasts?.[1].length > lines.length / 2 ? +lasts[0] : 0; let run = '';
  const runs = new Map(); for (const l of lines) { const p = (l[0].no ?? '').match(/^([A-Z]+)-?\d/)?.[1]; if (p) runs.set(p, [...runs.get(p) ?? [], (l[0].no).split('/')[0]]); }
  for (const l of lines) {
    const c = l[0], no = (c.no ?? '').split('/')[0], name = nameOf(c).replace(/\(Professor (\w+)\)$/, '($1)'), /* Professor’s Research (Sada) */ boxes = [], count = k => used.set(k, (used.get(k) ?? 0) + 1);
    for (const [i, v] of l.entries()) {
      const say = printed ? editionOf(v) : v.variant ?? '', k = printed ? SIGNS[say] && say : i ? t.master ? kindOfVersion(say) : null : 'card';
      if (k && !boxes.some(b => b[0] === k)) { boxes.push([k, id(v)]); if (no || !t.master) count(k); } else other.push({ no, name: `${name}, ${say.replace('Reverse Holo', 'reverse holo').replace(/ exclusive$/, '') || 'another version'}`, boxes: [['card', id(v)]] });
    }
    const strong = !c.tags.some(x => x === 'common' || x === 'uncommon'), row = { no, name, boxes, strong }; if (!boxes.length) continue; if (!no && lines.some(x => x[0].no)) { loose.push(row); continue; }
    const p = no.match(/^([A-Z]+)-?\d/)?.[1] ?? (of && +no > of ? 'above' : ''); if (p !== run) { run = p; if (rows.length) rows.push({ head: p === 'above' ? `Above ${of}` : p ? `${runs.get(p)[0]}${runs.get(p).length > 1 ? ` to ${runs.get(p).at(-1)}` : ''}` : 'More cards' }); }
    rows.push(row);
  }
  if (loose.length) rows.push({ head: 'Without a number' }, ...loose); if (other.length) rows.push({ head: 'Other versions' }, ...other);
  // Two versions share a column of boxes when no card has both: Ascended Heroes' five kinds of ball.
  const columns = new Map(), order = printed ? ['Unlimited', 'Shadowless', '1st Edition'].filter(k => used.has(k)) : [...used.keys()].sort((a, b) => (b === 'card') - (a === 'card') || (b === 'r') - (a === 'r') || used.get(b) - used.get(a)), both = (a, b) => rows.some(r => r.boxes?.some(x => x[0] === a) && r.boxes.some(x => x[0] === b));
  for (const k of order) { let i = 0; while (order.some(o => columns.get(o) === i && both(o, k))) i++; columns.set(k, i); } if (!columns.has('card')) columns.set('card', 0);
  return { rows, used: order.map(k => [k, used.get(k)]), columns, t };
}

// → { html, sheets }: the sheets of a set, each with its columns.
export function sheetsOf(set, { domain = '' } = {}) {
  const { rows, used, columns, t } = rowsOf(set), k = Math.max(...columns.values()) + 1, sheets = Math.ceil(rows.length / (4 * MOST)), cols = rows.length <= 3 * MOST * sheets ? 3 : 4, /* three columns where they fit: fewer names have to shrink */ each = Math.max(18, Math.ceil(rows.length / sheets / cols)), high = Math.min(5.6, ROOM / each), size = Math.min(3.1, high * .71), square = Math.min(3.6, high * .7), across = (WIDTH - GAP * (cols - 1)) / cols, digits = Math.max(...rows.map(r => wide(r.no ?? '')), .5);
  const room = across - k * square * 1.4 - (digits + .75) * size - .6, slim = r => { const f = room / (wide(r.name) * size * (r.strong ? 1.012 : 1)); return f >= 1 ? '' : ` style="font-size:${n2(Math.max(.6, f - .015))}em"`; };
  const row = r => r.head ? `<li class="h">${text(r.head)}</li>` : `<li${r.strong ? ' class="x"' : ''}>${r.boxes.map(([kind, id]) => box(kind, columns.get(kind), id)).join('')}<b>${text(r.no)}</b><span${slim(r)}>${text(r.name)}</span></li>`;
  const facts = t.master ? `Master set: ${num(t.master)} cards. ${when(set.d)}.` : t.editions.length ? `${many(t.cards, 'card')}, ${num(t.versions)} in every printing. ${when(set.d)}.` : `${many(t.cards, 'card')}${t.versions > t.cards ? `, ${num(t.versions)} with every version` : ''}. ${when(set.d)}.`;
  const called = Math.min(11, n2(158 / (.77 * (set.name.length + 5.5)))), qr = domain ? drawn(`https://${domain}/${pathOf(`set=${set.slug}`)}`, 'M').replace(/<path fill="#fff"[^>]*>/, '').replace(' role="img" aria-label="QR code"', ' aria-hidden="true"') : '', out = [];
  for (let s = 0; s < sheets; s++) {
    const mine = rows.slice(s * each * cols, (s + 1) * each * cols), lists = Array.from({ length: cols }, (_, i) => mine.slice(i * each, i * each + each)).filter(l => l.length), head = `${text(set.name)} <small>checklist</small>`;
    out.push(`<section class="sheet" style="--k:${k};--c:${cols};--high:${n2(high)};--size:${n2(size)};--box:${n2(square)};--no:${n2(digits + .15)}"><header><${s ? 'p class="h1"' : 'h1'} style="--big:${called}">${head}</${s ? 'p' : 'h1'}><p>${text(facts)}</p><ul>${used.map(([kind, n]) => `<li>${box(kind, 0)}${text(signOf(kind)[2])}${t.editions.length ? '' : ` ${num(n)}`}</li>`).join('')}</ul>${qr}</header><div>${lists.map(l => `<ol>${l.map(row).join('')}</ol>`).join('')}</div><footer>${domain ? `<b><img class="crest" src="web/icons/icon.svg?2" alt="" width="24" height="24">${text(domain)}</b>` : ''}${sheets > 1 ? `<span>${s + 1} of ${sheets}</span>` : ''}</footer></section>`);
  }
  return { html: out.join('\n'), sheets };
}

// ── the pages ──
export const SHEET = { file: 'sheet', title: '<!--title-->', about: '<!--about-->', address: '<!--address-->', body: '<!--sheets-->', slug: '<!--slug-->', art: '<!--art-->' };
// The sets that have one: not the lists that grew over years, whose numbers come from everywhere, and not a set that isn't out.
export const listed = sets => sets.filter(s => !s.mixed && !s.soon && s.cards.length > 1);
export function* checklists({ sets, page, domain, name }) {
  for (const set of listed(sets)) {
    const { html, sheets } = sheetsOf(set, { domain }), t = tally(set), long = `${set.name} checklist to print`, title = across(long) > ON_RESULTS ? `${set.name} checklist` : long, parts = t.parts.reduce((a, p) => a + p[1], 0), here = domain && `https://${domain}/checklist/${set.slug}`, cover = set.cards.find(c => c.img)?.img;
    const said = `A checklist of ${t.cards === t.versions ? `all ${many(t.cards, 'card')}` : t.master ? `the ${set.name} master set: ${many(t.base, 'card')} and ${many(parts, 'reverse holo')}` : `${many(t.cards, 'card')} in ${many(t.versions, 'version')}`}${t.master ? '' : ` of ${set.name}`}, on ${sheets === 1 ? 'one sheet' : `${sheets} sheets`} of paper.`, about = [' Or print paper cards for the empty pockets of your binder.', ' Or print paper cards for your binder.', ''].map(x => said + x).find(x => x.length <= 165) ?? said;
    const slots = { [SHEET.title]: text(withSite(title, name)), [SHEET.about]: text(about), [SHEET.address]: here ? `<link rel="canonical" href="${here}">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="${text(name)}">\n<meta property="og:title" content="${text(title)}">\n<meta property="og:description" content="${text(about)}">\n<meta property="og:url" content="${here}">\n<meta property="og:image" content="https://${domain}/web/icons/preview.jpg">\n<meta name="twitter:card" content="summary_large_image">` : '', [SHEET.body]: html, [SHEET.slug]: set.slug, [SHEET.art]: cover ? `<img class="art" crossorigin="anonymous" src="${text(address(cover))}" alt="" aria-hidden="true">` : '' };
    yield [`checklist/${set.slug}.html`, Object.entries(slots).reduce((p, [slot, value]) => p.replaceAll(slot, () => value), page).replace('class="goback" href="./"', `class="goback" href="set/${set.slug}"`)];
  }
}
// All of them, by era, the newest first. → the HTML inside the page's <main>
export function checklistIndex({ sets, eras = [] }) {
  const all = listed(sets).sort((a, b) => b.d - a.d), by = Map.groupBy(all, s => s.era), called = new Map(eras.map(e => [e.slug, e.name]));
  const tile = s => { const t = tally(s); return `<li><a href="checklist/${s.slug}"${s.logo ? '' : ' class="bare"'}>${s.logo ? `<span class="lo"><img crossorigin="anonymous" loading="lazy" decoding="async" src="${text(s.logo)}" alt=""></span>` : ''}<b>${text(s.name)}</b><em>${t.master ? `Master set: ${num(t.master)}` : t.editions.length ? `Every printing: ${num(t.versions)}` : many(t.cards, 'card')}</em></a></li>`; };
  return { count: all.length, html: [...by].map(([era, l]) => `<section><h2>${text(called.get(era) ?? 'More')}</h2><ul>${l.map(tile).join('')}</ul></section>`).join('\n') };
}
