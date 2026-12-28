// Finds Pokémon, sets, trainers, artists, kinds of card and card titles from a few typed words, also in pairs ("gold charizard") and with small mistakes ("delta rain").
// Most names have no accents; and while the index is made each one is asked for several times.
const once = f => { const m = new Map(); return s => { let r = m.get(s); if (r === undefined) { if (m.size > 6000) m.clear(); m.set(s, r = f(s)); } return r; }; };
export const plain = once(s => (/^[\x20-\x7e]*$/.test(s) ? s : s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).toLowerCase().replace(/[’'.:]/g, '').replace(/♀/g, ' female').replace(/♂/g, ' male'));
const IGNORE = new Set(['and', 'the', 'of', 'a', 'all', 'every', 'card', 'cards', 'with', 'from', 'set', 'binder', 'pokemon', 'tcg', 'complete']);
const split = once(s => plain(s).split(/[^a-z0-9δ]+/).filter(Boolean));
// "stars" and "star" are the same word; short ones such as "gs" stay.
const single = w => w.length > 3 && !w.endsWith('ss') ? w.replace(/s$/, '') : w;
const words = s => split(s).map(single);
// Words people write apart, together or short, as they're written here.
const SAY = [[/\be[ -]?(read|reader|card)s?\b/g, 'ereader'], [/\bv[ -](max|star|union)\b/g, 'v$1'], [/\bg[ -]?max\b/g, 'gigantamax'], [/\bl(?:vl|evel)[ -]?x\b/g, 'lv x'], [/\b(1st|first)[ -]?ed\b/g, 'first edition'], [/\b1st\b/g, 'first'], [/\b(sv|swsh|sm|me)[ -]?(151|promos?)\b/g, '$1 $2']];
const said = once(text => SAY.reduce((t, [from, to]) => t.replace(from, to), plain(text)));
// Left out when nothing has every word: "neo era", "water type".
const SPARE = new Set(['era', 'series', 'collection', 'list', 'type', 'edition', 'generation', 'gen'].map(single));

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}

// Single cards by title and set or number: "umbreon evolving skies", "charizard 4/102". The words that aren't in the title have to be in the card's set or number.
// titles: [{ key, name }], cards: for each title "set.number,set.number…", sets: [{ name, code, d }]
const VERSION = new Set(['first', '1st', 'edition', 'shadowless', 'unlimited', 'reverse', 'holo', 'holofoil', 'normal', 'stamped']);
export function makeCardSearch({ titles, cards, sets }) {
  const about = sets.map(s => new Set([...words(s.name), ...words(s.code ?? ''), ...words((s.code ?? '').replace(/([A-Z])0+(\d)/g, '$1$2')), ...(s.parts ?? []).flatMap(words), String(Math.floor(s.d / 100))]));
  const list = titles.map((t, i) => ({ ...t, words: new Set(words(t.name)), i })), starts = (set, w) => { if (/^\d+$/.test(w)) return set.has(w); for (const x of set) if (x.startsWith(w)) return true; return false; };
  const typed = (text, most) => {
    if (/^gen(eration)?s?[ -]?\d$/i.test(text.trim())) return []; // a generation, not a Genesect with that number
    // The versions of a card are one click away once it's found, so the words for them don't count here.
    const wanted = split(said(text)).filter(w => !IGNORE.has(w) && !VERSION.has(w)).map(single), out = [], number = text.trim().match(/^([a-z]{0,4}\d{1,3})\/([a-z]{0,4}\d{1,3})$/i), code = text.trim().match(/^([a-z]{1,5})[ -]?0*(\d{1,3}[a-z]?)$/i);
    // "SWSH061", "TG05" or "SVP 85" alone, the way promos and gallery cards are numbered.
    if (code) {
      const letters = code[1].toUpperCase(), digits = code[2].toUpperCase();
      for (const t of list) for (const c of cards[t.i].split(',')) {
        const dot = c.indexOf('.'), set = sets[+c.slice(0, dot)], no = c.slice(dot + 1).split('/')[0].toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
        if (dot && (no === letters + digits || no === digits && / Promos$/.test(set?.name) && (set.code ?? '').split(' ').includes(letters))) out.push({ key: t.key, name: t.name, set: +c.slice(0, dot), no: c.slice(dot + 1), order: 0 });
      }
      if (out.length) return out.slice(0, most);
    }
    // "58/102" alone: every card with that number.
    if (number) { const no = `${number[1].replace(/^([a-z]*)0+(?=\d)/i, '$1')}/${number[2]}`.toUpperCase(); for (const t of list) for (const c of cards[t.i].split(',')) { const dot = c.indexOf('.'); if (c.slice(dot + 1).toUpperCase() === no && dot) out.push({ key: t.key, name: t.name, set: +c.slice(0, dot), no: c.slice(dot + 1), order: 0 }); } return out.slice(0, most); }
    if (wanted.length < 2) return out;
    for (const t of list) {
      const named = wanted.filter(w => !/^\d+$/.test(w) && starts(t.words, w)), left = wanted.filter(w => !named.includes(w));
      if (!named.length || !left.length) continue;
      for (const c of cards[t.i].split(',')) {
        const dot = c.indexOf('.'), set = +c.slice(0, dot), no = c.slice(dot + 1), numbers = split(no), first = numbers[0]?.replace(/^([a-z]*)0+(?=\d)/, '$1');
        if (c[0] === '.' || !left.every(w => numbers.includes(w) || first === w || starts(about[set], w))) continue;
        // A number at the front of "4/102" says more than one that's also a year; short titles first: Charizard before Dark Charizard.
        out.push({ key: t.key, name: t.name, set, no, order: t.words.size - named.length + (left.some(w => first === w || numbers[0] === w) ? -3 : 0) });
      }
    }
    return out.sort((a, b) => a.order - b.order).slice(0, most);
  };
  // What a phone's text scan makes of a card's corner: "MEW EN 199/165", "O25/198 C", "SVP EN 085 ★", with whatever else stood around it. The number counts, then the set's letters and the title.
  const bare = no => no.toUpperCase().replace(/(^|\/)([A-Z]*)0+(?=\d)/g, '$1$2'), digits = s => s.replace(/O/g, '0').replace(/[IL]/g, '1');
  let known; // every word a card's title has
  const scanned = (text, most) => {
    const t = text.toUpperCase().replace(/EN\b(?=\s*[A-Z]{0,2}[\dO])/g, ' ').replace(/\b[OIL\d]{2,3}(?=\s*\/)/g, digits).replace(/(\/\s*)([OIL\d]{2,3})\b/g, (_, slash, n) => slash + digits(n)), of = t.match(/(?<![A-Z\d])([A-Z]{0,2}\d{1,3})\s*\/\s*([A-Z]{0,2}\d{1,3})(?!\d)/);
    if (!of) { for (const [, letters, no] of t.matchAll(/(?<![A-Z\d])([A-Z]{2,5})\s*(\d{1,3})(?![\d/])/g)) { const l = `${letters} ${no}` === text.trim().toUpperCase() ? [] : typed(`${letters} ${no}`, most).filter(c => bare(c.no).split('/')[0] === letters + +no || / Promos$/.test(sets[c.set]?.name) && (sets[c.set].code ?? '').split(' ').includes(letters)); if (l.length) return l; } return []; }
    const no = bare(`${of[1]}/${of[2]}`), around = split(t.replace(of[0], ' ')), out = [];
    for (const x of list) for (const c of cards[x.i].split(',')) {
      const dot = c.indexOf('.'), set = +c.slice(0, dot); if (!dot || bare(c.slice(dot + 1)) !== no) continue;
      const code = split(sets[set]?.code ?? ''); out.push({ key: x.key, name: x.name, set, no: c.slice(dot + 1), order: 0, title: split(x.name).filter(w => around.includes(w)).length / split(x.name).length, set1: code.length && around.includes(code.at(-1)) ? 1 : 0 });
    }
    // "Lugia 10/111", when that number is another card: not what was meant.
    known ??= new Set(titles.flatMap(x => split(x.name))); const names = around.filter(w => w.length > 2 && known.has(w) && !out.some(c => c.set1 && split(sets[c.set].code).includes(w)));
    if (names.length && names.length === around.filter(w => w.length > 2 && !out.some(c => c.set1 && split(sets[c.set].code).includes(w))).length && !out.some(c => c.title)) return [];
    const best = Math.max(...out.map(c => c.set1 + c.title));
    return out.filter(c => c.set1 + c.title === best).slice(0, most).map(({ title, set1, ...c }) => ({ ...c, read: true }));
  };
  return (text, most = 16) => { const l = typed(text, most); return l.length || !/\d/.test(text) ? l : scanned(text, most); };
}

// What a binder's address starts with
export const KEY = { pokemon: 'p', sets: 'set', kinds: 'kind', artists: 'artist', trainers: 't', collections: 'c', titles: 'n' };
// Which of several equally good answers comes first.
const ORDER = ['pokemon', 'collections', 'sets', 'trainers', 'kinds', 'titles', 'artists'], MOST = { pokemon: 24, titles: 24, trainers: 16, sets: 24, kinds: 12, artists: 24, collections: 12 };

// index: data/shelves.json, pokemon: the list in data/pokemon.json. nicknames: b/words.json, a binder's address → what else people call it, with commas between.
export function makeSearch({ pokemon, sets, kinds, eras, artists = [], trainers = [], titles = [], collections = [], nicknames = {} }) {
  const era = new Map(eras.map(e => [e.slug, e]));
  // A name without "Pokémon", "cards" and the like: "Crystal Pokémon" is what "crystal" means.
  const core = name => { const all = words(said(name)), l = all.filter(w => !IGNORE.has(w)); return l.length ? l : all; };
  const entry = (what, item, name, extra = []) => {
    const nick = (nicknames[`${KEY[what]}=${item.slug}`] ?? '').split(',').map(s => s.trim()).filter(Boolean);
    return { what, item, name: core(name), nick: nick.map(core), full: plain(name), words: new Set([name, ...extra, ...nick].flatMap(s => [...words(s), ...words(said(s))])) };
  };
  const all = {
    kinds: kinds.map(k => entry('kinds', k, k.name, [k.words, k.slug])),
    sets: sets.map(s => entry('sets', s, s.name, [s.code, s.code.replace(/([A-Z])0+(\d)/g, '$1$2'), era.get(s.era).name, era.get(s.era).words, String(Math.floor(s.d / 100)), ...(s.parts ?? [])])),
    pokemon: pokemon.map(p => entry('pokemon', p, p.name, [String(p.id), ...p.forms])),
    artists: artists.map(a => entry('artists', a, a.name)),
    trainers: trainers.map(t => entry('trainers', t, t.name, ['trainer'])),
    titles: [...titles].sort((a, b) => b.cards - a.cards).map(t => entry('titles', t, t.name.replace(/ Star$/, ' Star ★'), [/ Energy$/.test(t.name) ? 'basic' : /^_+'s /.test(t.name) ? 'birthday' : ''])),
    collections: collections.map(c => entry('collections', c, c.name, [c.words])),
  };
  const everything = Object.values(all).flat();
  // Nicknames of a pair, such as "moonbreon": "p=umbreon&kind=alt-art".
  const bySlug = (what, slug) => all[what].find(e => e.item.slug === slug)?.item, nickPairs = Object.entries(nicknames).filter(([k]) => k.includes('&')).flatMap(([k, names]) => {
    const q = Object.fromEntries(k.split('&').map(x => x.split('='))), kind = bySlug('kinds', q.kind), other = q.p ? { pokemon: bySlug('pokemon', q.p) } : { set: bySlug('sets', q.set) }, n = Object.values(other)[0]?.tags?.[q.kind];
    return kind && n ? names.split(',').map(s => ({ name: core(s), pair: { kind, ...other, cards: n } })) : [];
  });
  // A word may be the start of a longer one while it's being typed, so only the last one. If that finds nothing, any of them.
  let open = null;
  const hit = (e, w) => { if (e.words.has(w)) return true; if (/^\d+$/.test(w) || (open && !open.has(w))) return false; for (const x of e.words) if (x.startsWith(w)) return true; return false; };
  // The closest name first: "mew" gives Mew before Mewtwo, "gold" gives gold cards before Gold Stars.
  const rank = (e, wanted) => {
    const typed = wanted.join(' '), named = wanted.filter(w => e.name.some(x => x.startsWith(w))).length, name = e.name.join(' ');
    const level = name === typed ? 0 : e.nick.some(n => n.join(' ') === typed) ? .3 : name.startsWith(`${typed} `) ? .6 : name.startsWith(typed) ? 1 : 2;
    // Whole words before beginnings of words: "sv3" is Obsidian Flames, not SV3.5.
    return level * 100 + (wanted.length - named) * 10 + Math.max(0, e.name.length - named) + wanted.filter(w => !e.words.has(w)).length * 3;
  };
  const best = (list, wanted) => list.filter(e => wanted.every(w => hit(e, w))).map(e => [rank(e, wanted), e]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

  // One kind of card together with a Pokémon or a set: some of the words name the kind, the others the rest.
  function pairs(wanted) {
    const out = [];
    for (const k of all.kinds) {
      const own = wanted.filter(w => hit(k, w)), rest = wanted.filter(w => !own.includes(w));
      if (!own.length || !rest.length) continue;
      for (const what of ['pokemon', 'sets', 'collections']) for (const e of best(all[what], rest).slice(0, 4)) {
        const n = e.item.tags?.[k.item.slug];
        if (n) out.push({ kind: k.item, [{ pokemon: 'pokemon', sets: 'set', collections: 'collection' }[what]]: e.item, cards: n, order: rank(k, own) + rank(e, rest) });
      }
    }
    return out.sort((a, b) => a.order - b.order || b.cards - a.cards).slice(0, 8);
  }

  const look = (wanted, loose) => {
    open = loose ? null : new Set([wanted.at(-1)]);
    const found = Object.fromEntries(Object.keys(all).map(k => [k, best(all[k], wanted)])), typed = wanted.join(' ');
    const nick = nickPairs.filter(x => x.name.join(' ') === typed).map(x => x.pair);
    return { found, pairs: nick.length ? nick : wanted.length > 1 ? pairs(wanted) : [], nick: nick.length > 0 };
  };
  const some = r => r.pairs.length > 0 || Object.values(r.found).some(l => l.length);
  // Every binder whose whole name is among the words: "surging sparks pikachu" gives the set and the Pokémon.
  const within = wanted => { const has = new Set(wanted); return everything.map(e => [Math.max(0, ...[e.name, ...e.nick].filter(n => n.every(w => has.has(w))).map(n => n.length)), e]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(x => x[1]); };

  return text => {
    const typed = split(said(text)), wanted = typed.filter(w => !IGNORE.has(w)).map(single);
    let every = false; if (!wanted.length) { if (!typed.some(w => /^(pokemon|all)$/.test(w)) || typed.join('').length < 3) return null; wanted.push('pokedex'); every = true; } // only "pokemon" or "all cards": the binders with every one of them
    const least = wanted.filter(w => !SPARE.has(w)), tries = [[wanted, false], [wanted, true], ...(least.length && least.length < wanted.length ? [[least, false], [least, true]] : [])];
    let used = wanted, seen; for (const [w, loose] of tries) { seen = look(w, loose); used = w; if (some(seen)) break; }
    const { found } = seen; if (every) { for (const k in found) if (k !== 'collections') found[k] = []; seen.pairs = []; } const result = { pairs: seen.pairs, close: false }; let near = [];
    if (!some(seen)) {
      open = null; used = wanted;
      near = within(wanted); result.close = true;
      if (!near.length) {
        // Nothing has every word: take what comes closest, letter by letter.
        const likeness = (e, w) => hit(e, w) ? 1 : Math.max(0, ...[...e.words].map(x => 1 - distance(w, x) / Math.max(w.length, x.length)));
        const scored = everything.map(e => [wanted.reduce((a, w) => { const l = likeness(e, w); return a + (l >= .5 ? l : 0); }, 0) / wanted.length, e])
          .filter(([s]) => s >= .6).sort((a, b) => b[0] - a[0] || (a[1].what === 'titles') - (b[1].what === 'titles') || a[1].full.length - b[1].full.length).slice(0, 8);
        const top = scored[0]?.[0] ?? 0;
        near = scored.filter(([s]) => s > top - .15).map(x => x[1]);
      }
      for (const k in found) found[k] = near.filter(e => e.what === k);
    }
    // All of it in one list, best first: what's called just that, then pairs, then the rest.
    const level = e => result.close ? 2 : Math.min(2, Math.floor(rank(e, used) / 10) / 10);
    result.top = [...result.pairs.map(pair => [seen.nick ? 0 : 1.5, -1, { pair }]), ...Object.keys(found).flatMap(k => found[k].slice(0, MOST[k]).map(e => [level(e), result.close ? near.indexOf(e) : ORDER.indexOf(k), { what: k, item: e.item }]))]
      .map((x, i) => [...x, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3]).map(x => x[2]);
    for (const k in found) result[k] = found[k].map(e => e.item);
    return result;
  };
}
