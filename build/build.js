// Builds the whole site into dist/: the app, the comparison page, card lists and today's prices, all plain files.
// Run: node build/build.js            (LIVE_PRICES=off writes only the hand-checked binders, with the reference prices. The regression check reads that; the app needs all lists.)
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { priceState, sortCards, summarize, withPrices } from '../web/calc.js';
import { foilOf } from '../web/foil.js';
import { buildCatalog, CODE, noteShared } from './catalog.js';
import { buildCollections } from './collections.js';
import { addStamps, checkLogos, logosOf } from './stamps.js';
import { needed, worker } from './offline.js';
import { isNew, keepAddresses, keepPrintings, rememberPrintings, renamer } from './addresses.js';
import { addEras } from './eras.js';
import { factFiles, loadFacts } from './facts.js';
import { AGAIN } from './again.js';
import { bar } from './bar.js';
import { me } from '../web/me.js';
import { SESSION } from '../web/pages.js';
import { FIRST } from '../web/yearwhen.js';
import { foilFiles, foilIndex, foilRooms, foilText } from './foilrooms.js';
import { idsOnline, judge, lastGood, measure, raritiesOf, remarks } from './health.js';
import { finderFiles } from './finder.js';
import { drawings, fillPictures, loadOpenList } from './newsets.js';
import { joinPictures } from './joined.js';
import { doors, room, ROOM, roomsOf } from './doors.js';
import { faceCards, faceFile, faceIndex, facePages, facesOf, faceTiles } from './face.js';
import { pairRooms, pairsOf } from './pairs.js';
import { checklistIndex, checklists, listed } from './checklists.js';
import { pinFeed } from './pins.js';
import { DEAREST, dearestSlots, outside, ranked, rowsOf } from './dearest.js';
import { maskFiles, withTwins } from './masks.js';
import { addToday, loadPast, pastFiles, write as pastText } from './past.js';
import { findOutlines } from './outlines.js';
import { early as firstCard, stepFiles } from './step.js';
import { address } from '../web/pictures.js';
import { FRONT_ABOUT, frontTitle, pathOf, PLACES } from '../web/share.js';
import { Prices } from './prices.js';
import { dotsFile, wallOf } from './wall.js';
import { insideFiles } from './inside.js';
import { BIG, buildArtists, withRims, buildKinds, buildSets, buildTitles, buildTrainers, compareRows, everyCard, open, popularLists, productSets, shelfIndex, size, tagCounts } from './shelves.js';
import { goodColors, loadPictures, loadProducts, pictureCheck } from './sources.js';
import { loadSpecies } from './species.js';
import { addRarities, ERAS } from './tags.js';
import { addTwins, codesOf, readTwins, secondJs } from './twins.js';
import { writer } from './written.js';
import { findCovers, tilesFile, tilesOf } from './covers.js';
import { findColors, yearsPage } from './years.js';
import { findPrints, knownPrints, learnedFrom, scanFiles } from './scan.js';
import { findColors as findMatches, known as matched, matchFile, once as reader } from './match.js';
import { lastChanged, mark } from './changed.js';
import { addresses as gameAddresses, beta, gameFiles, gameOf, gamePages, listOf as gameList, saidOf as gameWords } from './games.js';
import { wallPages } from './by.js';
import { FILES as OVERVIEWS, slotsOf, withWays } from './lists.js';
import { overviewsOf } from './overviews.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = p => JSON.parse(read(p));
const escape = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Oldest first. Cards of one set go from the first stage of the line to the last, then by number.
function sortLine(cards, members) {
  const stage = new Map(members.map((s, i) => [s.id, i])), of = c => Math.min(...c.sp.map(id => stage.get(id) ?? Infinity));
  return sortCards(cards).sort((a, b) => a.d - b.d || parseInt(a.grp) - parseInt(b.grp) || of(a) - of(b));
}

// Pictures from the dearest card down. A price far over what the copies on sale cost doesn't count.
const dearestFirst = cards => cards.filter(c => c.img && c.odd !== 'high').sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).map(c => c.img);

// For the page's head: the app's files, the index, and the pictures of the first list on the front page, so nothing waits for a script to ask for it.
// Those pictures only if the front page is what's opened, and no binder of someone's own stands first.
// days: data/step.json, the cards of the day (step.js). Someone who's here for the first time starts with one of them.
export function ahead(popular, days) {
  // The page's own scripts too: they stand behind the style files, which hold up what comes after them.
  const scripts = new Set([...read('web/index.html').matchAll(/<script type="module" src="([^"]+)"/g)].flatMap(([, f]) => [f, ...scriptsOf(f)]));
  const pictures = popular?.[0]?.fan.map(c => address(c.img)) ?? [];
  return [...[...scripts].map(f => `<link rel="modulepreload" href="${f}">`), ...[...(read('web/app/data.js').match(/function loadIndex\(\)[\s\S]*?\]\.map/)?.[0] ?? '').matchAll(/'((?:data|api)\/[\w-]+\.json)'/g)].map(m => m[1]).map(f => `<link rel="preload" as="fetch" crossorigin href="${f}">`),
    ...(days?.of.length ? [`<script>${firstCard({ from: days.from, pictures: days.of.slice(0, 5).map(c => address(c.img)), scripts: ['web/step.js', ...scriptsOf('web/step.js')].filter(f => !scripts.has(f)), others: pictures })}</script>`] : [`<script>try{if(!location.search&&!location.hash&&(localStorage.getItem('binder-pins')||'[]')==='[]')for(const u of ${JSON.stringify(pictures).replace(/</g, '\\u003c')}){const l=document.createElement('link');l.rel='preload';l.as='image';l.crossOrigin='anonymous';l.fetchPriority='high';l.href=u;document.head.append(l)}}catch{}</script>`])].join('\n');
}

// The other pages: every script theirs needs, all the way down, so the browser asks for them at once instead of finding out level by level (each level is a trip there and back).
export function scriptsOf(entry) {
  const l = new Set([entry]); for (const f of l) for (const [, to] of read(f).matchAll(/\b(?:from|import) '(\.[^']+\.js)'/g)) l.add(path.posix.join(path.posix.dirname(f), to));
  l.delete(entry); return [...l];
}
// And the data it starts with. Profile only asks for it if there's a collection.
const STARTS = { 'wall.html': ['data/wall.json'], 'foils.html': ['data/foils.json'], 'visit.html': ['data/where.json', 'data/pokemon.json'], 'collection.html': ['data/all.json', 'data/shelves.json', 'data/pokemon.json'] };
export function early(html, f) {
  const entry = html.match(/<script type="module" src="([^"]+)"/)?.[1]; if (!entry || html.includes('rel="modulepreload"')) return html; const data = STARTS[f] ?? [];
  const ask = f === 'collection.html' ? `<script>try{if((localStorage.getItem('binder-have')||'[]')!=='[]')for(const u of ${JSON.stringify(data)}){const l=document.createElement('link');l.rel='preload';l.as='fetch';l.crossOrigin='anonymous';l.href=u;document.head.append(l)}}catch{}</script>` : data.map(u => `<link rel="preload" as="fetch" crossorigin href="${u}">`).join('\n');
  return html.replace('</head>', () => [...scriptsOf(entry).map(u => `<link rel="modulepreload" href="${u}">`), ask, '</head>'].filter(Boolean).join('\n'));
}

// Scripts go out without the lines that are nothing but a comment: a sixth less to load. The comments in the pieces of shader go the same way.
// Which scripts, styles and pages these are, and what made the data they read: tells a tab that was open before an update that it's an older one (web/fresh.js).
export const VERSION = (() => { const h = createHash('sha256'); for (const d of ['web', 'web/app', 'web/games', 'web/scan', 'build']) for (const f of fs.readdirSync(path.join(ROOT, d)).sort()) if (/\.(js|css|html)$/.test(f)) h.update(`${d}/${f}\n`).update(read(`${d}/${f}`)); return h.digest('hex').slice(0, 12); })();
export const light = (file, text) => file.endsWith('.js') ? text.replace(/^[ \t]*\/\/.*\n/gm, '') : text;

async function firstThatLoads(list, loads) {
  for (const src of list) if (await loads(src)) return src;
  return null;
}

// What the page draws over the picture itself (web/app/foilfx.js), so there's nothing to say about it: foils, and the logo and golden name of the EX series.
const DRAWN = /^(no foil|foil (with|that looks|like) [^,]*(, like stars and planets)?|energy symbols in the foil[^,]*(, and a [^,]* behind the text)?|the [^,]* logo at the lower right of the artwork(, and the name and HP in gold)?)$/;

// One card list per evolution line, and the index the landing page searches.
async function allPokemon({ pockets, species: everyone, asOf, loads }) {
  const mine = new Map(everyone.map(s => [s.id, []]));
  for (const c of pockets) for (const id of c.sp) mine.get(id)?.push(c);
  // New Pokémon are known all at once, but get their cards one by one. Until then they aren't shown.
  const species = everyone.filter(s => mine.get(s.id).length);
  const kin = Map.groupBy(species, s => s.line), byId = new Map(everyone.map(s => [s.id, s]));
  const depth = s => s.from ? 1 + depth(byId.get(s.from)) : 0;
  const lines = new Map([...kin].map(([line, members]) => [line, members.sort((a, b) => depth(a) - depth(b) || a.id - b.id)]));

  const files = {};
  for (const [line, members] of lines) {
    const cards = sortLine([...new Set(members.flatMap(s => mine.get(s.id)))], members);
    files[line] = { asOf, line: members.map(({ id, slug, name }) => ({ id, slug, name })), cards };
  }

  await loads.all(species.flatMap(s => dearestFirst(open(mine.get(s.id))).slice(0, 1)));
  const index = [];
  for (const s of species) {
    const cards = sortCards(mine.get(s.id));
    index.push({
      id: s.id, slug: s.slug, name: s.name, gen: s.gen, line: s.line, forms: [...new Set(cards.map(c => c.forms[c.sp.indexOf(s.id)]).filter(Boolean))],
      ...size(cards), ...(cards.length && { first: Math.min(...cards.map(c => c.d)), last: Math.max(...cards.map(c => c.d)) }), tags: tagCounts(cards),
      img: await firstThatLoads(dearestFirst(open(cards)), loads),
    });
  }
  return { files, index: { asOf, pokemon: index } };
}

// What a page may load and run: its own files and inline scripts (by their fingerprint), pictures from the three hosts, and nothing else. A face plays the video it has made itself (web/facefilm.js).
const HOSTS = 'https://assets.tcgdex.net https://images.pokemontcg.io https://images.scrydex.com';
function policy(html, { visits, cloud }) {
  const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' '), count = visits ? ` https://${visits}.goatcounter.com` : '';
  return `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' ${own}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${HOSTS}${count};${html.includes('data-face=') ? " media-src 'self' blob:;" : ''} connect-src 'self'${count}${cloud.url ? ` ${cloud.url}` : ''}; object-src 'none'; base-uri 'self'; form-action 'self'">`;
}
// Google's own sign, as their rules want it on a button that signs in with them.
const GOOGLE = '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.640 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.140 4.140 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.430 0 4.467-.806 5.956-2.180l-2.908-2.259c-.806.540-1.837.859-3.048.859-2.344 0-4.328-1.583-5.036-3.710H.957v2.332A8.997 8.997 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.964 10.710A5.410 5.410 0 0 1 3.682 9c0-.593.102-1.170.282-1.710V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.580c1.321 0 2.508.454 3.440 1.345l2.582-2.580C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.290C4.672 5.163 6.656 3.580 9 3.580z"/></svg>';
// The HTML pages, with what site/settings.json says. Nothing shows for a setting that's empty.
// With binders: for each of them the front page once more, with an address, a title, a description and a picture of its own (doors.js).
// words: from written.js, what's in each of them as text. years: from years.js, every set by year.
// lists: { sets, eras }, for the checklists to print (checklists.js). overviews: the pages with lists (lists.js). seen: { faces, facts, sets, artists }, for the faces (face.js).
export function pages({ cloud = json('site/cloud.json'), base = '/', popular, binders = [], words, foils = [], years, lists, overviews = {}, seen, days } = {}) {
  const { name, address: domain, repo, email, visits, tcgplayer, ebay } = json('site/settings.json');
  const own = { repo: repo || undefined, email: email || undefined, ...(tcgplayer.impact && tcgplayer.ad && { tcgplayer }), ...(ebay.campaign && { ebay }) }, script = data => JSON.stringify(data).replace(/</g, '\\u003c');
  // A link to one of the other pages in a chat. Whoever opens a trade link is somebody else than who made it.
  const SAID = { 'trade.html': ['Pokémon cards to trade', 'Open it to see the cards.'], 'case.html': ['Pokémon cards on stage', 'Up to seven favorite cards, one after the other in the spotlight, each with its own foil.'], 'ours.html': ['A shared Pokémon binder', 'Open it to see who has which card.'], ...gameWords() };
  const source = f => f === ROOM.file ? 'index.html' : gameOf(f) ? 'games/page.html' : DEAREST.includes(f) ? 'dearest.html' : f; // the file of web/ a page is made from
  const pictureOf = f => { const own = `games/${f === 'games.html' ? 'all' : gameOf(f)?.slug}.jpg`; const p = path.join(ROOT, 'web/icons', own); return fs.existsSync(p) ? `${own}?${createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 6)}` : 'preview.jpg'; }; // a game's own picture for links to it. Chat apps keep a picture as long as its address stays the same
  const posted = f => { const h = read(`web/${source(f)}`).replaceAll('{{site}}', escape(name)).replaceAll('{{lists}}', String(listing?.count ?? 'all')), one = r => h.match(r)?.[1] ?? '', [title, about] = SAID[f] ?? [one(/<title>([^<]*?)(?: · [^<]*)?<\/title>/), one(/name="description" content="([^"]*)/)]; return ['<meta property="og:type" content="website">', `<meta property="og:site_name" content="${escape(name)}">`, `<meta property="og:title" content="${title}">`, about && `<meta property="og:description" content="${about}">`, `<meta property="og:image" content="https://${domain}/web/icons/${pictureOf(f)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">'].filter(Boolean).join('\n'); };
  const listing = lists && checklistIndex(lists), slots = {
    '{{{checklists}}}': () => listing?.html ?? '', '{{{faces}}}': () => faceTiles(seen?.faces ?? []), '{{lists}}': () => String(listing?.count ?? 'all'),
    '{{title}}': f => f === ROOM.file ? ROOM.title : escape(frontTitle(name)), '{{about}}': f => f === ROOM.file ? ROOM.about : FRONT_ABOUT, '{{{written}}}': f => f === ROOM.file ? ROOM.body : words?.front().html ?? '',
    // Everything on the page is addressed from the folder of the site. So the front page's own address has to end in a slash, and a binder's page says that the folder is one up.
    '{{{folder}}}': f => f === ROOM.file ? '<base href="../">' : `<script>if (!/\\/$|\\.html$/.test(location.pathname)) location.replace(location.pathname + '/' + location.search + location.hash);</script>\n<base href="./">`,
    '{{{places}}}': () => JSON.stringify(Object.fromEntries(Object.entries(PLACES).map(([key, word]) => [word, key]))),
    '{{{again}}}': () => AGAIN,
    '{{{google}}}': () => GOOGLE, '{{firstyear}}': () => String(FIRST), '{{{bar}}}': f => bar(f === ROOM.file ? 'index.html' : f), '{{site}}': () => escape(name), '{{base}}': () => base, '{{{settings}}}': () => script(own), '{{{cloud}}}': () => script(cloud.url ? { home: `https://${domain}/`, ...cloud } : null), '{{{ahead}}}': f => ahead(f === ROOM.file ? null : popular, f === ROOM.file ? null : days) + (f === ROOM.file ? ROOM.data : ''),
    // The app sets it too, for each binder that's opened (engine.js).
    '{{{address}}}': f => f === ROOM.file ? ROOM.address : !domain ? '' : f === 'index.html' ? `<link rel="canonical" href="https://${domain}/">` : f === 'compare.html' ? `<link rel="canonical" href="https://${domain}/${DEAREST[0].replace('.html', '')}">\n${posted(f)}` : `<link rel="canonical" href="https://${domain}/${f.replace('.html', '')}">\n${posted(f)}`,
    '{{{icons}}}': () => '<link rel="icon" href="web/icons/icon.svg?2" type="image/svg+xml">\n<link rel="icon" href="web/icons/icon-192.png?2" sizes="192x192">\n<link rel="apple-touch-icon" href="web/icons/apple.png?2">\n<link rel="manifest" href="site.webmanifest">',
    // What a link to the site looks like in a chat. The picture needs a full address.
    '{{{preview}}}': f => f === ROOM.file ? ROOM.preview : (f === 'index.html' && words?.front().ld ? `${words.front().ld}\n` : '') + `<meta property="og:type" content="website">\n<meta property="og:site_name" content="${escape(name)}">\n<meta property="og:title" content="${escape(name)}">\n<meta property="og:description" content="Flip through every English Pokémon card, sorted into binders with today’s prices.">${domain ? `\n<meta property="og:url" content="https://${domain}/">\n<meta property="og:image" content="https://${domain}/web/icons/preview.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="domain" content="${domain}">` : ''}`,
    // The foil room as text (foilrooms.js). The page draws the foils above it.
    '{{{foils}}}': () => foilText(foils), '{{foils}}': () => String(foils.length),
    '{{repo}}': () => escape(repo), '{{email}}': () => escape(email),
    // games.html, and the page of each game
    '{{{games}}}': gameList, '{{game}}': f => escape(gameOf(f)?.name), '{{{beta}}}': f => beta(gameOf(f)), '{{gameabout}}': f => escape(gameOf(f)?.about), '{{slug}}': f => gameOf(f)?.slug ?? '',
    // sets.html
    '{{{years}}}': () => years?.html ?? '', '{{sets}}': () => years?.count.toLocaleString('en-US') ?? 'All', '{{from}}': () => String(years?.from ?? 1999), '{{rail}}': () => String(years?.rail ?? 1039), '{{strips}}': () => String(years?.strips ?? 29),
    ...slotsOf(overviews), ...dearestSlots(overviews),
    // Counts visits without cookies and without knowing who. Only with an account of its own in the settings.
    // Not at home, and not the site's own tests. The front page counts by itself, since its binders open without loading a page (engine.js).
    // Not with GoatCounter's own script: it sends the whole address along, and with it the cards of a shared collection and the name on it.
    '{{{visits}}}': f => visits ? `<script>window.visit = function (path, used) { var post = window.post; try { if (localStorage.getItem('binder-count') === 'false') return; } catch (e) {} if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || typeof fetch !== 'function' || navigator.webdriver || /Headless/.test(navigator.userAgent) || /^(localhost$|127\\.|10\\.|192\\.168\\.)/.test(location.hostname)) return; var from = document.referrer, what = new URLSearchParams(used ? { p: path, t: path, e: 'true', s: screen.width, rnd: Math.random().toString(36).slice(2, 7) } : { p: path, t: path === '/collection-as-binder' ? 'A collection as a binder' : document.title, r: post || (from && new URL(from).origin !== location.origin ? from : ''), s: screen.width, rnd: Math.random().toString(36).slice(2, 7) }); (function tell(n) { fetch('https://${visits}.goatcounter.com/count?' + what, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(function () { if (n < 9) setTimeout(tell, 1500 * (n + 1), n + 1); }); })(0); };(function () { var m = /[?&]from=([a-z0-9-]{2,20})(?=&|$)/.exec(location.search); if (!m) return; window.post = m[1]; history.replaceState(history.state, '', location.pathname + location.search.replace(m[0], '').replace(/^&/, '?') + location.hash); })();${f === 'index.html' || f === ROOM.file ? '' : /^(sheet|faceone)\.html$/.test(f) ? "visit(location.pathname.replace(/\\.html$/, ''));" : `visit('/${f.replace('.html', '')}');`}addEventListener('load', function () { var s = document.createElement('script'); s.type = 'module'; s.src = 'web/used.js'; document.body.appendChild(s); });</script>` : '',
  };
  // <!--if x-->…<!--end--> stays only when x is there; the inner ones first.
  const is = { visits, repo, email, both: repo && email, contact: repo || email, paid: own.tcgplayer || own.ebay, cloud: cloud.url, results: cloud.url && cloud.results, unsaid: !cloud.results }, IF = /<!--if (\w+)-->((?:(?!<!--if |<!--end-->)[\s\S])*)<!--end-->/g;
  const chosen = html => { for (let was = ''; was !== html;) { was = html; html = html.replace(IF, (_, x, inner) => is[x] ? inner : ''); } return html; };
  const fill = f => Object.entries(slots).reduce((html, [slot, value]) => html.includes(slot) ? html.replaceAll(slot, () => value(f)) : html, chosen(read(`web/${source(f)}`)));
  // An address that begins with two slashes (somebody typed it) finds the page too, but all its links would keep them, and the browser doesn't let the app change such an address. So first of all: to the proper one. (404.html does it by itself.)
  const SLASHES = "<script>if (/^\\/\\//.test(location.pathname)) location.replace(location.pathname.replace(/^\\/+/, '/') + location.search + location.hash);</script>";
  // Whoever is signed in has their circle in the bar from the first paint on (web/me.js).
  // The same words as in index.html, which puts them in the place of everything else. For browsers that don't know the CSS of the site (before about 2023). In the window on top, if there is one; a tap takes it away.
  const OLD = "\n<script>if (!window.CSS || !CSS.supports || !CSS.supports('selector(&)') || !('groupBy' in Object || 'findLast' in Array.prototype)) document.addEventListener('DOMContentLoaded', function () { var p = document.createElement('p'), put = function () { var d = document.querySelectorAll('dialog[open]'), to = d[d.length - 1] || document.body; if (p.parentNode !== to) to.appendChild(p); }, again = setInterval(put, 400); p.id = 'too-old'; p.textContent = 'This browser is too old for this site. Please update it or try a different one.'; p.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;margin:0;padding:14px 18px;background:#fff;color:#0a0c11;font:600 16px/1.4 system-ui,sans-serif;text-align:center'; p.onclick = function () { clearInterval(again); p.parentNode.removeChild(p); }; put(); });</script>";
  const ME = `\n<script>(${me})('${SESSION}')</script>`;
  const whole = f => { const html = early(fill(f), f).replace('{{{policy}}}', (_, at, all) => f === '404.html' ? '{{{policy}}}' : `{{{policy}}}\n${SLASHES}${all.includes('too old for this site') ? '' : OLD}${cloud.url && all.includes('class="places') ? ME : ''}${f === 'want.html' ? '' : `\n<meta name="version" content="${VERSION}">`}`); return html.replace('{{{policy}}}', () => policy(html, { visits, cloud })); }, empty = binders.length ? whole(ROOM.file) : '';
  return Object.fromEntries([...['index.html', 'compare.html', 'collection.html', 'plan.html', 'trade.html', 'want.html', 'case.html', 'wall.html', 'sets.html', ...OVERVIEWS, ...DEAREST, 'foils.html', 'visit.html', 'checklist.html', 'face.html', 'cross.html', 'match.html', 'games.html', ...gamePages(), 'about.html', 'privacy.html', '404.html', ...(cloud.shared ? ['ours.html'] : [])].map(f => [f, whole(f)]), ...wallPages(overviews.walls ? whole('by.html') : '', overviews.walls?.list ?? [], { domain, name, ...overviews.walls }), ...binders.map(b => [`${pathOf(b.key)}.html`, room(empty, b, { domain, name, words: words?.of(b) })]), ...(lists ? checklists({ sets: lists.sets, page: whole('sheet.html'), domain, name }) : []), ...(seen ? facePages({ ...seen, page: whole('faceone.html'), domain, name }) : [])]);
}

// The prices, refreshed if they can be. Otherwise the ones from before: the pages say what day they're from.
async function refreshed(prices, log) {
  try { await prices.refresh(); } catch (e) {
    if (!prices.cache.updated) throw e;
    log(`price refresh failed, using the prices from ${prices.cache.updated}: ${e.message}`);
  }
}

// The 16 lists picked by hand, which the whole project grew from. They aren't part of the site; the regression check compares prices and totals with them.
function checkedLists({ write, prices }) {
  const all = prices.all(), priced = [], binders = json('data/binders.json'), own = json('site/binders.json'), marks = json('site/marks.json');
  for (const b of binders) {
    const { cards } = json(`data/binders/${b.key}.json`);
    for (const c of cards) { c.img = null; if (marks[c.id]) c.mark = marks[c.id]; }
    write(`data/binders/${b.key}.json`, { cards, skip: own[b.key].skip }); write(`api/prices/${b.key}.json`, prices.all(b.key)); priced.push(withPrices(cards, all));
  }
  write('api/summary.json', { state: priceState(priced.flat()), binders: binders.map((b, i) => summarize(b, priced[i])) });
}

export async function build({ out, live = true, cloud = json('site/cloud.json'), dir = path.join(ROOT, 'cache'), base = '/', online = null, accept = false, log = console.log }) {
  const map = json('data/price_map.json');
  const prices = new Prices({ map, dir, live, log });
  const before = live ? await lastGood({ dir, live: online, log }) : null;
  if (live) await refreshed(prices, log);
  const past = live && addToday({ past: await loadPast({ root: ROOT, dir, online, log }), cache: prices.cache, dir });

  fs.rmSync(out, { recursive: true, force: true });
  const write = (file, data) => {
    const to = path.join(out, file);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
  };

  // The pages, once more when the first list on the front page is known.
  const front = (popular, binders, words, foils, years, lists, overviews, seen, days) => { for (const [f, html] of Object.entries(pages({ cloud, base, popular, binders, words, foils, years, lists, overviews, seen, days }))) write(f, html); };
  front();
  const { address: domain, name, repo, indexnow } = json('site/settings.json'); if (domain) write('CNAME', domain); write('data/version.json', { v: VERSION });
  // So phones can put the site on their home screen like an app.
  write('site.webmanifest', { name, short_name: name.length > 14 ? 'Binders' : name, description: 'Flip through every English Pokémon card and mark the ones you have.', start_url: './', scope: './', display: 'standalone', background_color: '#090b0f', theme_color: '#090b0f',
    icons: [['icon-192', 192], ['icon-512', 512], ['icon-512-full', 512, 'maskable']].map(([f, n, purpose]) => ({ src: `web/icons/${f}.png?2`, sizes: `${n}x${n}`, type: 'image/png', ...(purpose && { purpose }) })) });
  for (const d of ['fonts', 'vendor', 'icons']) fs.cpSync(path.join(ROOT, 'web', d), path.join(out, 'web', d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'web/icons/favicon.ico'), path.join(out, 'favicon.ico')); // where chats, search engines and browsers look for it on their own, as with the page of a shared card
  for (const f of fs.readdirSync(path.join(ROOT, 'web/app'))) write(`web/app/${f}`, light(f, read(`web/app/${f}`)));
  for (const f of fs.readdirSync(path.join(ROOT, 'web'))) if (/\.(js|css)$/.test(f)) write(`web/${f}`, light(f, read(`web/${f}`)));
  for (const f of fs.readdirSync(path.join(ROOT, 'web/games'))) if (/\.(js|css)$/.test(f)) write(`web/games/${f}`, light(f, read(`web/games/${f}`)));
  for (const f of fs.readdirSync(path.join(ROOT, 'web/scan'))) write(`web/scan/${f}`, light(f, read(`web/scan/${f}`)));

  // Every English card. foils: the cards whose foil area doesn't follow from set, rarity and printing (see web/foil.js).
  // printings: pockets with a picture of just that printing. likeness: what a picture shows when it isn't quite the card.
  const shots = json('site/pictures.json'), foils = json('site/foil.json'), printings = json('site/printings.json'), likeness = json('site/likeness.json'), differs = json('site/differences.json').pockets;
  let pockets, groups, pictures, species, loads, open, seriesOf;
  if (live) {
    const products = await loadProducts({ feed: prices, dir, log });
    pictures = (await loadPictures({ dir, log })).map(c => c.image || !shots.cards[c.id] ? c : { ...c, image: shots.cards[c.id] });
    const fixed = {
      notPrinted: json('site/not-printed.json'),
      dates: json('site/dates.json'), forms: json('site/forms.json'), pictures: shots.products, finish: json('site/finish.json'), known: keepPrintings({ dir, ids: online && isNew(dir) ? await idsOnline(online, log) : null, known: json('site/known-printings.json') }),
      refs: Map.groupBy(Object.values(map).filter(m => m.pid), m => +m.pid),
    };
    species = await loadSpecies({ species: json('site/species.json'), groups: products, dir, log });
    seriesOf = addEras(products, ERAS);
    addRarities(products);
    groups = products;
    pockets = buildCatalog({ groups: products, prices: prices.products, species, pictures, fixed });
    for (const c of pockets) {
      if (printings[c.id]) c.img = printings[c.id]; else if (likeness[c.pid]) c.like = `${likeness[c.pid].replace(/^Picture: /, 'The picture shows ')}.`; else if (c.img && differs[c.id] && !DRAWN.test(differs[c.id])) c.like = `The picture shows another version. This one has ${differs[c.id]}.`;
      if (foils[c.id] ?? foils[c.pid]) c.foil = foils[c.id] ?? foils[c.pid];
    }
    loads = pictureCheck({ dir, log });
    // The picture sites that have been away for days. site/spare.json: the same picture somewhere else.
    const away = await loads.watch(pockets.map(p => p.img)), spare = away.size ? json('site/spare.json') : {}, gone = src => !!src && away.has(new URL(src).host);
    for (const p of pockets) if (gone(p.img) && spare[p.img] && !gone(spare[p.img])) p.img = spare[p.img];
    open = await loadOpenList({ groups, dir, log });
    await fillPictures({ pockets, groups, index: pictures, open, codes: codesOf(readTwins({ root: ROOT, dir })), settled: json('site/facts/sets.json'), loads, dir, log });
    noteShared(pockets);
    // No two versions of a card may look the same.
    { const logos = await checkLogos(logosOf(pockets), loads.sure); if (!away.has('images.scrydex.com')) for (const p of pockets) p.img = goodColors(p.img); const r = addStamps(pockets, { differs, own: printings, hand: json('site/stamps.json'), logos }); log(`stamps drawn on ${r.count} versions, a label on ${r.labels}; ${r.left.length} still look like another`); }
    // Where visitors find the same scan when TCGdex is slow. Instead of the one in web/, which is for working on the pages.
    write('web/second.js', secondJs(await addTwins({ pockets, cards: open.cards, loads, root: ROOT, dir, log }), pockets.map(p => p.img)));
  }

  write('api/status.json', prices.status());
  if (!live) checkedLists({ write, prices, map });

  if (live) {
    const { files, index } = await allPokemon({ pockets, species, asOf: prices.cache.updated, loads });
    // One face through all its cards, for the Pokémon with enough cards whose eyes are known. Their binders lead there.
    const { faces, odd: blind, left } = facesOf({ eyes: json('site/eyes.json'), pockets, species }); for (const f of faces) index.pokemon.find(p => p.slug === f.slug).face = f.from; for (const x of blind) log(`  site/eyes.json, ${x}`); if (left.length) log(`  not in site/eyes.json yet: ${left.join('; ')}`);
    const asOf = prices.cache.updated, sets = keepAddresses({ sets: buildSets(pockets, groups, seriesOf), dir, online: before?.addresses }), kinds = buildKinds(pockets);
    // Our own lists name sets by their address, which changes when TCGplayer renames one.
    const renamed = renamer(sets);
    write('data/joined.json', joinPictures({ groups: json('site/joined.json'), pockets, sets }));
    // Artist, flavor text and the like, one small file per set, read when a card is opened. Cardmarket is a link only: showing their prices needs their written consent.
    const facts = factFiles({ pockets, products: groups, drawn: json('site/artists.json'), ...await loadFacts({ pockets, index: pictures, products: groups, open: open.cards, dir, root: path.join(ROOT, 'site/facts'), log }) });
    // Evolved Pokémon with the little picture of what they evolve from: no foil there.
    for (const p of pockets) { const stage = facts[p.gid]?.[p.pid]?.sub?.find(x => /^(Stage [12]|Restored)$/.test(x)); if (stage && foilOf({ ...p, stage }).badge) p.stage = stage; const sub = facts[p.gid]?.[p.pid]?.sub ?? []; if (sub.includes('Tera')) p.tera = 1; if (sub.includes('Ancient') || sub.includes('Future')) p.paradox = 1; }
    // The outlines of Pokémon that aren't foil on a foil background (site/masks.json), one small file per set.
    const outlines = withTwins({ pockets, masks: json('site/masks.json') }), found = online ? await findOutlines({ pockets, masks: outlines, dir, log }) : {};
    for (const [gid, all] of Object.entries(maskFiles({ pockets, masks: { ...found, ...outlines } }))) write(`data/masks/${gid}.json`, all);
    // With today's lowest and typical listing for every printing: lm = { n: [low, mid], r: … }, keyed like the end of a pocket's id.
    for (const p of pockets) {
      const list = prices.products.get(p.pid), code = p.id.split('-')[1] ?? '', x = facts[p.gid]?.[p.pid];
      const row = list && x && Object.entries(list).find(([sub]) => (CODE[sub] ?? '') === code)?.[1];
      if (row?.low || row?.mid) (x.lm ??= {})[code] = [row.low ?? null, row.mid ?? null];
    }
    // "Which one is yours?": the questions that tell a card's versions apart, one file per set, and a mark on the cards that have some.
    { const { files, left, here, gone } = finderFiles({ pockets, differs, hand: json('site/stamps.json'), known: { ...json('site/finder.json'), rooms: json('site/foilrooms.json') } }); const asked = new Set(Object.values(files).flatMap(Object.keys));
      for (const [gid, cards] of Object.entries(files)) write(`data/finder/${gid}.json`, cards); for (const p of pockets) if (asked.has(p.grp)) ((facts[p.gid] ??= {})[p.pid] ??= {}).which = p.ask = 1; log(`which one is yours: questions for ${asked.size} cards, none for ${left.length} with three versions or more`);
      for (const [grp, why, l] of left) if (/^(doesn’t fit|two answers)/.test(why)) log(`  ${l[0].name} of ${l[0].set} (${grp}) ${why}`); if (here.length) log(`  in the catalog by now, so they can leave "missing" in site/finder.json: ${here.map(([p, name]) => `${p.name} of ${p.set}, ${name}`).join('; ')}`);
      if (gone.length) log(`  site/finder.json speaks of versions that aren’t in the catalog today: ${gone.join(', ')}`); }
    for (const [gid, cards] of Object.entries(facts)) write(`data/facts/${gid}.json`, cards);
    // What the cards cost on earlier days, one small file per set, and the weeks that aren't in the project yet for a build that has lost them.
    for (const [file, data] of Object.entries(pastFiles({ pockets, past }))) write(file, data);
    for (const f of ['weeks', 'days']) write(`api/${f}.txt`, past[f].days.length ? pastText(past[f]) : '');
    const artists = buildArtists(pockets, facts), trainers = buildTrainers(pockets), collections = buildCollections({ pockets, species, sets, facts });
    const joined = pockets.filter(p => p.join !== undefined).sort((a, b) => a.join - b.join || a.d - b.d || String(a.no).localeCompare(String(b.no), 'en', { numeric: true }) || a.vo - b.vo);
    if (joined.length) collections.push({ slug: 'connecting-art', name: 'Connecting art', group: 'In the picture', words: 'connecting connected connect joined join art puzzle panorama combined illustration stitched', about: 'Cards whose artwork continues onto the next card. Open one to see the whole picture.', cards: joined });
    const shelves = { ...await shelfIndex({ sets, kinds, artists, trainers, collections, asOf, loads, drawings: drawings(open) }), nicknames: Object.fromEntries(Object.entries(json('site/words.json')).map(([key, names]) => [renamed(key), names])) };
    // Every binder's place by price among its own sort (dearest.js).
    const rows = rowsOf({ sets, trainers, artists, kinds, pokemon: index.pokemon, pockets }), ranks = ranked(rows, { set: shelves.sets, p: index.pokemon, t: shelves.trainers, artist: shelves.artists, kind: shelves.kinds });
    // How many cards of each kind every Pokémon and set has is for the search and the largest kinds only, so it has a file of its own.
    const bare = list => list.map(({ tags, ...x }) => x), tagsOf = list => Object.fromEntries(list.map(x => [x.slug, x.tags]));
    write('data/tags.json', { p: tagsOf(index.pokemon), set: tagsOf(shelves.sets), c: Object.fromEntries(collections.map(c => [c.slug, tagCounts(c.cards)])), nicknames: shelves.nicknames });
    write('data/shelves.json', { ...shelves, nicknames: undefined, sets: bare(shelves.sets) });
    // Every set by year, with the colors of what's new.
    const tones = json('site/years.json'), years = yearsPage({ ...shelves, colors: online ? await findColors({ sets: shelves.sets, known: tones, dir, log }) : tones });
    // Stops here if it's clearly worse than what's online.
    const now = measure({ pockets, shelves, index, facts });
    write('api/health.json', judge({ now, dir, before, accept, notes: [...remarks({ prices, dir, now, rarities: raritiesOf(pockets), seen: json('site/foils.json').rarities }), ...past.notes], asOf, log }));
    // Marks from before a card's printing was known (addresses.js).
    const { once, moved } = rememberPrintings({ dir, pockets }), names = 'const NAMED = {};', renames = 'const SETS = {};', list = light('moved.js', read('web/moved.js')); if (!list.includes(names) || !list.includes(renames)) throw new Error('web/moved.js has no place for the cards that have a printing now, or for the sets that have another name');
    write('api/once.json', once); write('web/moved.js', list.replace(names, () => `const NAMED = ${JSON.stringify(moved)};`).replace(renames, () => `const SETS = ${JSON.stringify(Object.fromEntries(sets.flatMap(s => (s.was ?? []).map(old => [old, s.slug]))))};`));
    write('data/compare.json', { asOf, ...compareRows({ pokemon: index.pokemon, pockets, sets, kinds, artists, trainers, collections }) });
    const every = everyCard(sets, pockets); write('data/all.json', { asOf, ...every }); write('data/outside.json', outside({ sets, pockets, every })); write('data/where.json', productSets(sets));
    // What TCGplayer calls its sets, for lists from other apps (web/importer.js).
    write('data/faces.json', json('site/faces.json').cards); // for the shelf's spines
    // The covers of its binders: the leather of each set's, and two colors of every card.
    const first = json('site/covers.json'), given = { leather: first.leather, tiles: tilesOf(Buffer.from(first.tiles, 'base64')) }, picture = reader(), covers = online ? await findCovers({ sets: shelves.sets, pockets, known: given, dir, picture, log }) : given; write('data/covers.json', covers.leather); fs.writeFileSync(path.join(out, 'data/covers.bin'), tilesFile(covers.tiles));
    // The colors of every card's picture, for pages of cards that go together.
    { const mine = matched(json('site/match.json')), colors = online ? await findMatches({ pockets, known: mine, dir, picture, log }) : mine; fs.writeFileSync(path.join(out, 'data/match.bin'), matchFile({ pockets, colors })); }
    // What recognizes a card held up to the camera.
    { const learned = learnedFrom(ROOT), prints = online ? await findPrints({ pockets, root: ROOT, dir, learned, log }) : knownPrints(ROOT); for (const [file, data] of Object.entries(scanFiles({ pockets, prints, learned, sets }))) write(`data/scan/${file}`, data); }
    // The other pages with lists.
    const overviews = overviewsOf({ shelves, sets, trainers, artists, kinds, collections, pokemon: index.pokemon, pockets, facts, tones: covers.tiles, asOf, rows, log }); write('data/sides.json', overviews.sides); for (const p of index.pokemon) if (overviews.by.has(p.slug)) p.by = overviews.by.get(p.slug);
    write('data/groups.json', prices.cache.sets.map(g => [g.name, (sets.find(s => !s.mixed && s.groups.includes(g.groupId)) ?? sets.find(s => s.groups.includes(g.groupId)))?.slug]).filter(g => g[1]));
    for (const f of faces) { write(`data/face/${f.slug}.json`, faceFile(f, facts)); write(`data/face/cards/${f.slug}.json`, faceCards(f)); } write('data/face.json', faceIndex(faces)); log(`flipbooks: ${faces.map(f => `${f.name} ${f.cards.length}`).join(', ')}`);
    // One card for each Pokémon, for the wall.
    const wall = wallOf({ pockets, first: collections.find(c => c.slug === 'first-cards').cards, pokemon: index.pokemon, looks: json('site/wall.json').looks }); write('data/wall.json', { asOf, of: wall }); fs.writeFileSync(path.join(out, 'data/wall-dots.bin'), dotsFile(wall, json('site/wall-dots.json')));
    // The puzzles of the games.
    for (const [file, data] of Object.entries(await gameFiles({ pockets, facts, species, sets, artists, past, dir, online, root: ROOT, log }))) write(file, data);
    // For messengers: a page for each card worth sending to someone.
    for (const [file, html] of doors({ sets, domain, name, day: new Date(asOf).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) })) write(file, html);
    // For search engines: every binder has an address and a page of its own.
    const pairs = pairsOf({ sets, kinds }), binders = [...roomsOf({ pokemon: index.pokemon, ...shelves }), ...pairRooms(pairs)], byKey = new Map([['set', sets], ['t', trainers], ['artist', artists], ['kind', kinds], ['kind', pairs], ['c', collections]].flatMap(([what, l]) => l.map(x => [`${what}=${x.slug}`, x.cards]))), bySlug = new Map(species.map(s => [`p=${s.slug}`, s.id])), inIt = new Map([...bySlug.values()].map(id => [id, []])); for (const c of pockets) for (const id of c.sp) inIt.get(id)?.push(c);
    const changed = await lastChanged({ marks: Object.fromEntries(binders.map(b => [b.key, mark(b, byKey.get(b.key) ?? inIt.get(bySlug.get(b.key)) ?? [])])), dir, online, log }); write('api/changed.json', changed);
    write('robots.txt', `User-agent: *\nAllow: /\n${domain ? `Sitemap: https://${domain}/sitemap.xml\n` : ''}`);
    if (domain) write('pins.xml', pinFeed({ pins: json('site/pins.json'), domain, name, size: f => fs.statSync(path.join(ROOT, 'web/icons/pins', f)).size }));
    if (domain && indexnow) write(`${indexnow}.txt`, indexnow); // newpages.js
    if (domain) write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...['', 'sets', ...[...OVERVIEWS, ...DEAREST].map(f => f.replace('.html', '')), 'checklist', 'wall', 'foils', 'face', ...gameAddresses(), 'about', 'privacy', ...[...overviews.by.keys()].map(s => `artists/${s}`)].map(u => [u]), ...faces.map(f => [`face/${f.slug}`, changed[`p=${f.slug}`]?.[1]]), ...binders.map(b => [pathOf(b.key), changed[b.key]?.[1]]), ...listed(sets).map(s => [`checklist/${s.slug}`, changed[`set=${s.slug}`]?.[1]])].map(([u, day]) => `<url><loc>https://${domain}/${escape(u)}</loc>${day ? `<lastmod>${day}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
    const titles = buildTitles({ pockets, species, trainers, sets });
    write('data/titles.json', { rows: titles.rows }); write('data/numbers.json', { sets: sets.map(s => s.slug), cards: titles.cards });
    titles.shards.forEach((s, i) => write(`data/titles/${i}.json`, s));
    // Which binders each card is in: for the search, which says how many of them someone has.
    for (const [what, data] of Object.entries(insideFiles({ sets, pockets, kinds, titles, at: asOf, lists: { t: trainers, artist: artists, c: collections } }))) write(`data/in/${what}.json`, data);
    const popular = await popularLists({ wanted: json('site/popular.json').lists.map(renamed), pockets, sets, kinds, artists, trainers, collections, species, loads });
    const words = withWays(writer({ pockets, species, sets, kinds, artists, trainers, collections, facts, pairs, domain, name, repo, about: FRONT_ABOUT, day: new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) }), overviews.ways);
    const foils = foilRooms({ pockets, rooms: json('site/foilrooms.json').rooms, kinds: json('site/foils.json').kinds, log }); write('data/foils.json', foilIndex(foils, asOf)); for (const [file, data] of Object.entries(foilFiles(foils, asOf))) write(file, data);
    const steps = await stepFiles({ pockets, rooms: foils, kinds: json('site/foils.json').kinds, lines: Object.values(files), past: past?.all, dir, online, asOf, log }); for (const [file, data] of Object.entries(steps)) write(file, data);
    write('data/home.json', { asOf, ranks, popular }); front(popular, binders, words, foils, years, { sets: sets.map((s, i) => ({ ...s, logo: shelves.sets[i].logo })), eras: shelves.eras }, overviews.pages, { faces, facts, sets, artists }, steps['data/step.json']);
    for (const { slug, name, cards } of artists) write(`data/artists/${slug}.json`, { asOf, name, cards });
    for (const { slug, name, cards } of trainers) write(`data/trainers/${slug}.json`, { asOf, name, strip: overviews.strip(slug), cards });
    for (const { slug, name, about, cards } of collections) write(`data/collections/${slug}.json`, { asOf, name, about, cards });
    for (const { slug, name, cards } of sets) write(`data/sets/${slug}.json`, { asOf, name, cards });
    for (const { slug, name, cards } of kinds) if (cards.length <= BIG) write(`data/kinds/${slug}.json`, { asOf, name, cards: withRims(slug, cards, pockets) });
    loads.save();
    for (const [line, data] of Object.entries(files)) write(`data/lines/${line}.json`, data);
    write('data/pokemon.json', { ...index, pokemon: bare(index.pokemon) });
    log(`past prices: ${past.all.days.length} days${past.all.days.length ? `, ${past.all.days[0]} to ${past.all.days.at(-1)}` : ''}, ${past.weeks.days.length} of them not in the project yet, and ${past.days.days.length} single days`);
    log(`all cards: ${pockets.length} pockets in ${Object.keys(files).length} lines, ${sets.length} sets, ${kinds.length} kinds, ${artists.length} artists and ${trainers.length} trainers`);
  }

  // What a device keeps of the want list, for someone who saves it there. Last, when every file is what it will be.
  write('sw.js', worker(read('build/sw.js'), needed(out, 'want.html')));

  return prices.status();
}

if (process.argv[1] === import.meta.filename) {
  // Built next to the old one and swapped in at the end, so a failed or running build never shows.
  const out = path.join(ROOT, 'dist'), fresh = `${out}.new`;
  const status = await build({ out: fresh, live: !/^(off|0|false|no)$/i.test(process.env.LIVE_PRICES || 'on'), base: `${process.env.BASE_PATH ?? ''}/`, online: process.env.SITE_URL?.replace(/\/*$/, '/') || null, accept: process.env.ACCEPT === 'true' });
  // The old one only changes its name first: deleting it can take a while, or fail when somebody is reading from it.
  const old = `${out}.old-${Date.now()}`; if (fs.existsSync(out)) fs.renameSync(out, old); fs.renameSync(fresh, out);
  for (const d of fs.readdirSync(ROOT).filter(d => d.startsWith('dist.old-'))) await fs.promises.rm(path.join(ROOT, d), { recursive: true, force: true, maxRetries: 2 }).catch(e => console.log(`${d} is still in use: ${e.code}`));
  console.log(`built ${out}`, JSON.stringify(status));
}
