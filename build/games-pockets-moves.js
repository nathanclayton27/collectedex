// Nine pockets asks for attacks ("Knows Surf") and what they do. The site has no attacks, so they're kept in site/games/pockets-moves.json, taken once from the open list of cards at
// github.com/PokemonTCG/pokemon-tcg-data. After new sets: get that list again and run  node build/games-pockets-moves.js <folder of the list> <folder of a build>
// Until then the game says "can't be checked" for a card it knows no attacks of, and the card isn't used up.
import fs from 'node:fs';
import path from 'node:path';

const flat = s => (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/δ|delta species/g, '').replace(/[☆★]/g, 'star').replace(/[^a-z0-9]/g, '');
const number = s => (s ?? '').toUpperCase().split('/')[0].replace(/\s/g, '').replace(/(^|[^0-9])0+(?=\d)/g, '$1');
export const plainMove = s => s.toLowerCase().replace(/[^a-z0-9]/g, ''); // "Solarbeam" and "Solar Beam"

// What the attacks do, one letter each. A big letter: they speak of it, but not in the usual words, so it isn't known.
const NOW = w => new RegExp(`now (?:[A-Z]\\w+(?:, and |, or |, | and | or ))*${w}`), STATES = { s: 'Asleep', p: 'Poisoned', b: 'Burned', z: 'Paralyzed', q: 'Confused' };
const SELF = /(?:This Pokémon|^\w[\w’'. -]{2,24}|(?<=[.] )[\w’'. -]{2,24}) is (?:also )?now /; // "This Pokémon is now Asleep"
export function deeds(c) {
  const texts = (c.attacks ?? []).map(a => a.text ?? ''), out = [], damage = (c.attacks ?? []).map(a => a.damage ?? '');
  for (const [k, w] of Object.entries(STATES)) {
    const now = texts.filter(t => NOW(w).test(t)), others = now.filter(t => t.split(/(?<=[.])\s+/).some(line => NOW(w).test(line) && /Defending|opponent|Active Pokémon|Both|Each|each|that Pokémon/.test(line)));
    if (others.length || (k === 's' && now.length)) out.push(k); else if (texts.some(t => t.includes(w))) out.push(k.toUpperCase());
  }
  if (texts.some(t => /flip (?:a|\w+) coins?/i.test(t))) out.push('c'); else if (texts.some(t => /coin/i.test(t))) out.push('C');
  if (texts.some(t => /damage to itself/i.test(t))) out.push('h'); else if (texts.some(t => /itself/i.test(t) && /damage/i.test(t))) out.push('H');
  if (damage.length && damage.every(d => (parseInt(d) || 0) <= 10) && damage.some(d => parseInt(d) === 10)) out.push(damage.some(d => /[+×x*]/.test(d)) || texts.some(t => /\d+ (?:more )?damage/.test(t)) ? 'T' : 't');
  for (const a of c.abilities ?? []) { const k = { 'pokémon power': 'w', 'poké-power': 'o', 'poké-body': 'y', ability: 'a' }[a.type?.toLowerCase()]; if (k && !out.includes(k)) out.push(k); }
  return out.join('');
}

// ours: every card once, [{ pid, name, no, set, hp, artist, d }]. theirs: their cards, each with s, the id of its set. → pid → their card, only where it's sure to be the same one.
export function matched(ours, theirs) {
  const by = Map.groupBy(theirs, c => `${number(c.number)}|${flat(c.name)}`), of = c => by.get(`${number(c.no)}|${flat(c.name)}`) ?? [], link = new Map(), out = new Map();
  for (const c of ours) for (const o of of(c)) { const m = link.get(c.set) ?? link.set(c.set, {}).get(c.set); m[o.s] = (m[o.s] ?? 0) + 1; }
  for (const c of ours) {
    // The set they share the most cards with first. HP and artist have to be the same too, or one of them unknown and the set the right one.
    const m = link.get(c.set) ?? {}, top = Math.max(0, ...Object.values(m)), l = of(c).filter(o => !c.hp || !o.hp || +o.hp === c.hp).sort((a, b) => m[b.s] - m[a.s]), hit = l.find(o => c.artist && o.artist && flat(o.artist) === flat(c.artist)) ?? l.find(o => m[o.s] === top && top > 4);
    if (hit) out.set(c.pid, hit);
  }
  return out;
}

if (process.argv[1] === import.meta.filename) {
  const [list, built] = process.argv.slice(2), read = f => JSON.parse(fs.readFileSync(f, 'utf8')), facts = Object.assign({}, ...fs.readdirSync(path.join(built, 'data/facts')).map(f => read(path.join(built, 'data/facts', f)))), cards = new Map();
  for (const f of fs.readdirSync(path.join(built, 'data/sets'))) for (const c of read(path.join(built, 'data/sets', f)).cards) { const x = cards.get(c.grp); if (!x || c.vo < x.vo) cards.set(c.grp, c); }
  const ours = [...cards.values()].filter(c => c.sp.length).map(c => { const no = c.no.split('/')[0], f = facts[c.pid] ?? {}; return { pid: +c.grp.split('-').at(-1), name: no && c.name.endsWith(` ${no}`) ? c.name.slice(0, -no.length - 1) : c.name, no: c.no, set: c.set, hp: f.hp, artist: f.artist, d: c.d }; });
  const theirs = fs.readdirSync(path.join(list, 'cards/en')).flatMap(f => read(path.join(list, 'cards/en', f)).filter(c => c.supertype === 'Pokémon').map(c => ({ ...c, s: f.slice(0, -5) }))), hit = matched(ours, theirs);
  const names = new Map(), spelled = new Map(); for (const o of hit.values()) for (const a of o.attacks ?? []) { const k = plainMove(a.name), m = spelled.get(k) ?? spelled.set(k, {}).get(k); m[a.name] = (m[a.name] ?? 0) + 1; }
  const index = k => names.get(k) ?? names.set(k, names.size).get(k), rows = [...hit].sort((a, b) => a[0] - b[0]).map(([pid, o]) => `${pid.toString(36)} ${deeds(o)} ${[...new Set((o.attacks ?? []).map(a => index(plainMove(a.name))))].map(i => i.toString(36)).join('.')}`);
  fs.writeFileSync(path.join(import.meta.dirname, '../site/games/pockets-moves.json'), `{"names":${JSON.stringify([...names.keys()].map(k => Object.entries(spelled.get(k)).sort((a, b) => b[1] - a[1])[0][0]))},\n"cards":${JSON.stringify(rows.join('\n')).replaceAll('\\n', '\\n')}}\n`);
  console.log(`${hit.size} of ${ours.length} Pokémon cards have their attacks, ${names.size} attacks`); const none = {}; for (const c of ours) if (!hit.has(c.pid)) none[c.set] = (none[c.set] ?? 0) + 1; console.log('without:', Object.entries(none).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', '));
}
