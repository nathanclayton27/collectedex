// The loading screen is on the screen as soon as the page's own text is there: nothing before it makes the browser wait.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8'), links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)];

test('style files come after the loading screen and its script, and are fetched early', () => {
  const load = html.indexOf('<div id="load"'), drawn = html.indexOf('window.curtain ='), first = html.indexOf('<script>', load);
  assert.ok(load > 0 && drawn > load && links.length > 3); for (const l of links) { assert.ok(l.index > html.indexOf('</script>', drawn), l[1]); assert.ok(html.slice(0, load).includes(`<link rel="preload" as="style" href="${l[1]}"${l[0].includes('media=') ? ' media=' : '>'}`), `${l[1]} is fetched from the start`); }
  assert.ok(!/<script(?![^>]*(type="application|type="module))[^>]*src=/.test(html.slice(0, first)), 'no script file in front of it');
});
test('nothing starts before the style files are there', () => { assert.match(readFileSync(new URL('../web/app/main.js', import.meta.url), 'utf8'), /await loadIndex\(\); await Promise\.race\(\[dressed\(\)/); });
test('styles that come later win: they stand at the end of the page, after the main ones', () => {
  const web = new URL('../web/', import.meta.url), files = readdirSync(web, { recursive: true }).filter(f => f.endsWith('.js') && !f.includes('three'));
  for (const f of files) for (const [line] of readFileSync(new URL(f.replaceAll('\\', '/'), web), 'utf8').matchAll(/^.*document\.head\.(?:append|insert|prepend).*$/gm)) assert.match(line, /l\.rel = 'canonical'|s\.src = THREE_URL/, `${f}: document.body.append(…) for styles`);
});
test('everything has its place before the style files are there, so nothing jumps when they come', () => {
  const own = html.slice(html.indexOf('<style>'), html.indexOf('</style>')), read = f => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), bar = read('places.css').match(/^\.places\{--pad.*$/m)[0];
  for (const rule of ['html,body{height:100%}', 'body{margin:0']) { assert.ok(own.includes(rule), rule); assert.ok(read('app/app.css').includes(rule), `${rule} in app.css`); }
  const [, side, low, high] = own.match(/\.places\{position:fixed;left:(\d+px);right:\1;bottom:(\d+px);height:(\d+px);margin:0\}/) ?? []; assert.ok(side, 'the bar'); for (const x of ['position:fixed', `left:max(${side},`, `right:max(${side},`, `bottom:max(${low},`, `height:${high}`, 'margin:0']) assert.ok(bar.includes(x), `${x} in places.css`);
});
