// The logo is web/icons/icon.svg and nothing else, and the site's name and address are in the letters of the page's head: 680, 118% wide. Pictures, videos and sheets once had a logo of their own and other letters.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { sheetsOf } from '../build/checklists.js';
import { drawSign, LOOK, siteAddress, wideOf } from '../web/sign.js';

const ROOT = path.join(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), svg = read('web/icons/icon.svg');
const files = ['web', 'build'].flatMap(d => fs.readdirSync(path.join(ROOT, d), { recursive: true }).map(f => `${d}/${f}`)).filter(f => /\.(js|css|html)$/.test(f) && !f.includes('/vendor/')).map(f => [f, read(f)]);
const stops = [...svg.matchAll(/offset="([\d.]+)" stop-color="(#\w{6})"/g)].map(m => [+m[1], m[2]]), rects = [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fill="([^"]+)"/g)].map(m => [...m.slice(1, 6).map(Number), m[6]]);

test('the logo: nine pockets, one gradient over all of them, the middle one and the one right of it empty', () => {
  assert.equal(rects.length, 9); assert.equal(stops.length, 6); const full = rects.filter(r => r[5] === 'url(#p1)'), empty = rects.filter(r => r[5] !== 'url(#p1)'); assert.equal(full.length, 7); assert.match(svg, /gradientUnits="userSpaceOnUse"/);
  assert.deepEqual(empty.map(([x, y, w, h]) => [Math.round((x + w / 2 - 50) / 29), Math.round((y + h / 2 - 50) / 32.5)]), [[0, 0], [1, 0]]); assert.equal(LOOK.edge, Math.min(...rects.map(r => r[0])) / 100);
});
test('nobody draws a logo of their own', () => {
  for (const [f, t] of files) {
    // A list of nine colors, or a grid of three by three filled in one go on a canvas.
    assert.doesNotMatch(t, /\[(\s*['"]#[0-9a-f]{3,8}['"]\s*,?\s*){9}\]/i, `${f}: nine colors, a pocket each?`);
    assert.doesNotMatch(t, /\b(fillRect|rect|roundRect|rounded)\([^)]*\bi % 3 \*[^)]*Math\.floor\(i \/ 3\)/, `${f}: a grid of its own`);
    if (f !== 'web/index.html') assert.ok(stops.filter(([, c]) => t.toLowerCase().includes(c)).length < 3, `${f}: the logo’s colors`);
    // The file is read in one place, and everywhere else it's an <img> with the name or the address beside it.
    if (f !== 'web/sign.js') assert.doesNotMatch(t, /(fetch|URL|getFile|\.src\s*=)\s*\(?\s*['"`][^'"`]*icon\.svg/, `${f} loads the logo`);
  }
});
test('the loading screen has the logo’s own numbers', () => {
  const t = read('web/index.html'), ink = t.match(/vec3 ink\(float t\)\{[^\n]*?\}/)[0], said = [...ink.matchAll(/vec3\(([\d.]+),([\d.]+),([\d.]+)\)/g)].map(m => m.slice(1).map(Number));
  assert.deepEqual(said, stops.map(([, c]) => [1, 3, 5].map(i => +(parseInt(c.slice(i, i + 2), 16) / 255).toFixed(3)))); const at = [0, ...[...ink.matchAll(/clamp\(\(?t(?:-([\d.]+)\))?\/([\d.]+)/g)].map(m => +(+(m[1] ?? 0) + +m[2]).toFixed(2))]; assert.deepEqual(at, stops.map(s => s[0]));
  const [big, small] = [rects.find(r => r[5] === 'url(#p1)'), rects.find(r => r[5] !== 'url(#p1)')]; assert.ok(t.includes('cell=vec2(29.,32.5)') && t.includes('vec2(12.5,14.25)-1.+full,3.5+full')); assert.deepEqual([big[2] / 2, big[3] / 2, big[4]], [12.5, 14.25, 4.5]); assert.deepEqual([small[2] / 2, small[3] / 2, small[4]], [11.5, 13.25, 3.5]);
});
test('the address is drawn in one place', () => {
  for (const [f, t] of files.filter(([f]) => f.startsWith('web/') && f !== 'web/sign.js')) if (/fillText\(/.test(t)) assert.doesNotMatch(t, /hostname|location\.host\b|meta\[name=(domain|site)|name=\$\{|siteName|siteAddress|collectedex/i, `${f} writes the address itself: drawSign (web/sign.js) does that`);
  // Whoever makes a picture or a video to take away puts it there. The others only make pieces of the page.
  const PIECES = ['web/app/look.js', 'web/coverparts.js', 'web/games/doors.js', 'web/paper.js', 'web/stamps.js', 'web/swap.js'], makers = files.filter(([f, t]) => f.startsWith('web/') && f !== 'web/face.js' && /\.toBlob\(|\.toDataURL\(|captureStream\(/.test(t)).map(([f]) => f);
  assert.deepEqual(makers.filter(f => !PIECES.includes(f)).sort(), ['web/facefilm.js', 'web/poster.js', 'web/yearpost.js']); for (const f of makers.filter(f => !PIECES.includes(f))) { const t = read(f); assert.match(t, /import \{[^}]*drawSign[^}]*\} from '\.\/sign\.js'/, f); assert.match(t, /[^.\w]drawSign\(/, f); assert.match(t, /loadSign\(/, f); }
});
test('the name has the same letters and the same logo wherever it stands', () => {
  const rule = (f, r) => { const t = read(f).match(r)?.[0]; assert.ok(t, `${f}: ${r}`); return t; }, letters = t => [+t.match(/font:(\d+)/)[1], +t.match(/font-stretch:(\d+)%/)[1]];
  for (const [f, r] of [['web/app/app.css', /\.back \.brand\{[^}]*\}/], ['web/app/app.css', /& h1\{font:680 20px[^}]*\}/], ['web/compare.css', /\.back b\{[^}]*\}/], ['web/step.css', /& p\{display:flex[^}]*\}/], ['web/sheet.css', /& b\{font:680[^}]*\}/], ['web/listprint.css', /& b\{font:680[^}]*\}/]]) { const t = rule(f, r); assert.deepEqual(letters(t), [LOOK.weight, LOOK.stretch], f); assert.match(t, /var\(--face\)/); }
  for (const f of ['web/app/app.css', 'web/compare.css', 'web/sheet.css', 'web/listprint.css']) { const t = rule(f, /\.crest\{display:inline-block[^}]*\}/); assert.ok(t.includes(`width:${LOOK.logo}em;height:${LOOK.logo}em`) && t.includes(`${LOOK.gap}em`.replace(/^0/, '')) && t.includes(`vertical-align:-${`${LOOK.low}`.slice(1)}em`), t); }
  // Beside the logo there's always the name, and in the head of a page nothing else.
  for (const [f, t] of files.filter(([f]) => f !== 'build/build.js')) for (const m of t.matchAll(/<img[^>]*icon\.svg[^>]*>([^<]{0,20})/g)) assert.match(m[1], /^(\{\{site\}\}|\$\{siteName\(\)\}|\$\{(?:text|esc)\(domain\)\})/, `${f}: ${m[0]}`);
});
test('a sheet to print has it at its foot', () => {
  const cards = [1, 2, 3].map(n => ({ id: `${n}-n`, pid: n, name: `Snivy ${n}`, no: `00${n}/003`, type: 'Common', tags: ['common'], d: 202001, price: 1, variant: 'Normal' })), html = d => sheetsOf({ slug: 'test', name: 'Test', d: 202001, cards }, d).html;
  assert.match(html({ domain: 'example.com' }), /<footer><b><img class="crest" src="web\/icons\/icon\.svg\?2" alt="" width="24" height="24">example\.com<\/b><\/footer>/); assert.match(html({}), /<footer><\/footer>/);
});
test('drawn on a canvas', () => {
  const g = { calls: [], save() {}, restore() {}, measureText: t => ({ width: t.length * parseFloat(g.font.match(/([\d.]+)px/)[1]) / 2 }), drawImage(...a) { this.calls.push(['logo', ...a.slice(1)]); }, fillText(...a) { this.calls.push(['text', ...a, this.font]); } }, s = { logo: {}, site: 'example.com' };
  const wide = drawSign(g, s, 100, 200, 40); assert.deepEqual(g.calls[0], ['logo', 100 - 60 * .085, 200 + 40 * .42 - 60, 60, 60]); const [, t, x, y, font] = g.calls[1]; assert.equal(t, 'example.com'); assert.equal(y, 200); assert.ok(Math.abs(x - (100 + 60 - 60 * .085 + 18)) < .01); assert.match(font, /^680 semi-expanded 40px 'Site address',Anybody,/); assert.ok(Math.abs(wideOf(g, s, 40) - wide) < .01);
  for (const [align, left] of [['center', 100 - wide / 2], ['right', 100 - wide]]) { g.calls = []; drawSign(g, s, 100, 200, 40, align); assert.ok(Math.abs(g.calls[0][1] + 60 * .085 - left) < .01, align); }
  g.calls = []; drawSign(g, { logo: null, site: 'example.com' }, 100, 200, 40); assert.deepEqual(g.calls.map(c => c.slice(0, 4)), [['text', 'example.com', 100, 200]], 'without the logo: the address alone');
});
test('where the site is', () => {
  const page = (domain, link, href) => { globalThis.document = { querySelector: q => q.startsWith('meta') ? domain && { content: domain } : link && { href: link } }; globalThis.location = { href }; try { return siteAddress(); } finally { delete globalThis.document; delete globalThis.location; } };
  assert.equal(page('example.com', null, 'http://localhost:8090/'), 'example.com'); assert.equal(page(null, 'https://example.com/face/umbreon', 'http://localhost:8090/face/umbreon'), 'example.com'); assert.equal(page(null, null, 'https://www.example.com/x'), 'example.com');
});
