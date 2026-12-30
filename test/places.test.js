// The phone's bar with the four places, and "My collection" as tiles.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const WEB = path.join(import.meta.dirname, '../web'), read = f => fs.readFileSync(path.join(WEB, f), 'utf8'), page = read('collection.html'), tiles = read('bento.js'), look = read('bento.css');
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>')), ids = new Set([...page.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
// The page's own script says which page an address asks for.
const inline = page.match(/window\.roomOf = [^\n]+/)[0], roomOf = vm.runInNewContext(`const window = {}; ${inline} window.roomOf`);
const NAMES = Object.keys(vm.runInNewContext(`(${tiles.match(/const NAMES = (\{.*?\});/)[1]})`));

test('every page has the bar’s script and styles, except the one for wrong addresses', () => {
  for (const f of fs.readdirSync(WEB).filter(f => f.endsWith('.html'))) {
    const t = read(f), bar = t.includes('<script type="module" src="web/places.js">'); if (['404.html', 'case.html', 'wall.html', 'foils.html', 'visit.html', 'cross.html', 'match.html', 'faceone.html'].includes(f)) continue; // the last three are one window from edge to edge with a way back of their own
    assert.ok(bar, `${f}: web/places.js`); assert.match(t, /<link rel="stylesheet" href="web\/places\.css">/, f); // on every screen since the dock
    // The page's own script is the first: the build fetches what that one needs early (early() in build.js).
    assert.ok(['about.html', 'privacy.html', 'checklist.html'].includes(f) || !/src="web\/places\.js"/.test(t.match(/<script type="module" src="[^"]+">/)[0]), `${f}: places.js comes after the page’s own script`);
  }
});
test('an address opens the right page of My collection, and an unknown one the tiles', () => {
  assert.equal(roomOf(''), 'home'); assert.equal(roomOf('#'), 'home'); assert.equal(roomOf('#toString'), 'home'); assert.equal(roomOf('#<b>'), 'home'); assert.equal(roomOf('#series'), 'worth'); assert.equal(roomOf('#leave'), 'settings');
  for (const r of NAMES) { assert.equal(roomOf(`#${r}`), r); assert.ok(ids.has(r === 'show' ? 'showing' : r), `#${r} is on the page`); } assert.equal(roomOf('#showing'), 'show', 'its address on the long page there was before');
});
test('every link inside the page leads to a page of its own', () => {
  const to = [...page.matchAll(/href="#([^"]+)"|data-to="([^"]+)"/g)].map(m => m[1] ?? m[2]); assert.ok(to.length >= 12); for (const x of to) assert.notEqual(roomOf(`#${x}`), 'home', x);
  // Settings hold two more pages; from the others the tiles are one step away.
  assert.match(main, /class="bt" data-k="spare" href="trade"/); for (const x of ['worth', 'numbers', 'near', 'shelf', 'wished', 'settings']) assert.match(main, new RegExp(`class="bt" data-k="${x}" href="#${x}"`));
});
test('nothing of the page gets lost: each part shows on one of its pages', () => {
  const parts = [...main.matchAll(/^ (?:<!--if cloud-->)?<(?:section|nav|p)(?: class="[^"]*")? (?:id="([^"]+)"|class="(ways)")/gm)].map(m => m[1] ?? m[2]).filter(x => x !== 'bento' && x !== 'keep'); const all = [...new Set([...parts, ...[...main.matchAll(/<section id="([^"]+)"/g)].map(m => m[1])])].filter(x => x !== 'keep');
  assert.ok(all.length >= 14, all.join()); const shows = [...look.matchAll(/html\[data-room=\w+\] main>[^{]*\{display:/g)].map(m => m[0]).join(' ');
  for (const x of all) assert.ok(x === 'none' || shows.includes(`#${x}`) || shows.includes(`.${x}`), `${x} has no place`);
});
test('the want list’s offline copy doesn’t hold the search', () => { assert.doesNotMatch(read('places.js'), /import\('[^']*seek/); assert.match(read('places.js'), /const SEEK = '\.\/seek\.js'/); });
