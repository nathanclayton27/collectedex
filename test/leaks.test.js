// The bar (places.js) is on every page and opens the search, Add cards and the hand of cards over it. So their styles, their ids and what they keep in the browser meet those of every page there is.
// Each of them once broke something: a page's ".x" put the search's X in a corner of the window, its "#seek" left the search invisible while the page waited for it, and its "#set" the cards of Add cards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WEB = path.join(import.meta.dirname, '../web'), read = f => fs.readFileSync(path.join(WEB, f), 'utf8');
const BAR = ['places.js', 'seek.js', 'dock.js', 'dock-add.js', 'numbers.js', 'numbers-any.js'], OWN = ['places.css', 'seekwide.css', 'dock.css', 'dock-add.css', 'numbers.css', 'numbers-any.css'];
const all = end => [...fs.readdirSync(WEB), ...fs.readdirSync(path.join(WEB, 'app')).map(f => 'app/' + f), ...fs.readdirSync(path.join(WEB, 'games')).map(f => 'games/' + f)].filter(f => f.endsWith(end));

// [selector, is it in the page's own part]: every selector of a stylesheet that stands by itself, nested ones with what they're in.
const parts = (s, by) => { const l = []; let d = 0, c = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (by.includes(ch) && !d) { l.push(c); c = ''; } else c += ch; } l.push(c); return l.map(x => x.trim()).filter(Boolean); };
function selectors(css) {
  css = css.replace(/\/\*[^]*?\*\//g, '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, 'url()').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "''"); const out = [], open = []; let pre = '';
  for (const ch of css) {
    if (ch === '{') { const p = pre.trim(); pre = ''; if (p.startsWith('@')) { open.push(/^@(media|supports|layer|container)/.test(p) ? null : false); continue; } const up = open.findLast(x => x); if (open.includes(false)) { open.push(false); continue; } const l = parts(p, ',').flatMap(s => up ? up.map(u => s.includes('&') ? s.replaceAll('&', u) : `${u} ${s}`) : [s]); out.push(...l); open.push(l); }
    else if (ch === '}') { open.pop(); pre = ''; } else if (ch === ';') pre = ''; else pre += ch;
  }
  return out;
}
const names = [...new Set(BAR.flatMap(f => [...read(f).matchAll(/class(?:Name)?(?:="| = ')([\w -]+)/g)].flatMap(m => m[1].split(' '))).filter(x => x && x !== 'sr' && x !== 'sub'))], ids = [...new Set(BAR.flatMap(f => [...read(f).matchAll(/\bid(?:="| = ')([a-z][\w-]*)/g)].map(m => m[1])))];

test('the names are found', () => { for (const n of ['x', 'fld', 'hits', 'cd', 'tx', 'one', 'sp', 'seg', 'big', 'soft', 'search']) assert.ok(names.includes(n), n); for (const n of ['seek', 'q', 'quick', 'set', 'nos', 'add', 'from'].filter(n => n !== 'q')) assert.ok(ids.includes(n), n); });
test('a page’s styles for a name the bar’s windows use as well say where they’re for', () => {
  // The binder's own (app.css, phone.css): its names meet the bar's too, but there the bar's styles set all they set. deskqa's bar.mjs compares the look on every page.
  const bad = []; for (const f of all('.css').filter(f => !OWN.includes(f) && !f.startsWith('app/') && f !== 'phone.css')) for (const s of selectors(read(f))) {
    if (/:where\(|\b(main|header)\b/.test(s)) continue; const l = parts(s.replace(/:(?!is\()[a-z-]+(\([^()]*(\([^()]*\))?[^()]*\))?/g, '').replace(/:+/g, ':').replace(/\[[^\]]*\]/g, ''), ' >+~'); if (!l.length) continue;
    // It can only hit one of theirs when all it names is theirs.
    const said = l.flatMap(x => x.match(/[.#][\w-]+/g) ?? []); if (said.length && said.every(x => x[0] === '.' ? names.includes(x.slice(1)) : ids.includes(x.slice(1)))) bad.push(`${f}: ${s}`);
  }
  assert.deepEqual(bad.filter(x => !KNOWN.some(k => k.test(x))), []);
});
// These lay out the page's own "Add cards by number", which goes into the bar's window as it is, or say what "#quick" says again.
const KNOWN = [/^(bento|collection)\.css: /, /^visit\.css: /]; // visit.html has no bar
test('the bar’s styles stay in the bar’s windows', () => {
  for (const [f, of] of [['seekwide.css', /#seek\b/], ['dock.css', /^\.hand\b/], ['dock-add.css', /#quick\b/], ['numbers.css', /^(#|:is\(#|\.pickset)/], ['numbers-any.css', /^(html\[data-room=numbers\] )?(main[ .\w]*)?(#|:is\(#|:has)/]]) assert.deepEqual(selectors(read(f)).filter(s => !of.test(s)), [], f);
  assert.deepEqual(selectors(read('places.css')).filter(s => !/\.places|\.hand|\.goback|\.darken|#seek|#quick|#app|\.home|\bmain\b|^:root$|^html|^body|\.me-(s|o|in)\b/.test(s)), [], 'places.css'); // .me-…: the circle and the button of whoever is signed in or could be (web/me.js), which Profile and the front page have too
  for (const f of all('.css').filter(f => f !== 'places.css')) for (const s of selectors(read(f))) if (/\.me-(s|o|in)\b/.test(s)) assert.match(s, /#person|\.home|header|\.hero|^html/, `${f}: only where it stands`);
});
test('no page has an id of the bar’s windows, except Profile, whose own part goes into one', () => {
  for (const f of [...all('.html'), ...all('.js')].filter(f => !BAR.includes(f))) { const own = [...read(f).matchAll(/\bid(?:="| = '|: ')([a-z][\w-]*)["']/g)].map(m => m[1]).filter(x => ids.includes(x)); if (f === 'collection.html') { const t = read(f), part = t.slice(t.indexOf('<section id="numbers"')); assert.ok(own.every(x => part.slice(0, part.indexOf('</section>')).includes(` id="${x}"`)), own.join()); } else assert.deepEqual(own, [], f); }
});
test('two stylesheets never give an animation the same name', () => {
  const by = new Map(); for (const f of all('.css')) for (const n of new Set([...read(f).matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]))) by.set(n, [...by.get(n) ?? [], f]); assert.deepEqual([...by].filter(([, l]) => l.length > 1), []);
});
test('what the hand keeps in the browser is only its own', () => {
  const key = read('dock-told.js').match(/const KEY = 'binder-([\w-]+)'/)[1]; assert.equal((read('dock-told.js').match(/read\('([\w-]+)', null\)/) ?? [])[1], key);
  for (const f of all('.js').filter(f => f !== 'dock-told.js')) assert.doesNotMatch(read(f), new RegExp(`(?:read|write|get|set)\\('(?:binder-)?${key}'|binder-${key}'`), f);
});
