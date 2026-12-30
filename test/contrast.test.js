// Windows' own colors (higher contrast) leave out backgrounds and shadows. A sign drawn as one, like an X or a plus, is gone then, unless it's said again in a system color.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WEB = path.join(import.meta.dirname, '../web');
test('a sign drawn as a background is there with higher contrast, too', () => {
  let found = 0; for (const f of [...fs.readdirSync(WEB), ...fs.readdirSync(path.join(WEB, 'games')).map(f => 'games/' + f)].filter(f => f.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(WEB, f), 'utf8').replace(/\/\*[^]*?\*\//g, ''), again = css.split('@media(forced-colors:active){').slice(1).join('');
    for (const [, who, how] of css.matchAll(/([^{}]*::(?:before|after)[^{}]*)\{(content:''[^}]*)\}/g)) if (/(^|;)height:2px/.test(how) && /background:(#fff|currentColor)(;|$)/.test(how)) for (const s of who.split(/,(?![^(]*\))/).map(s => s.trim())) { found++; const at = again.indexOf(s); assert.ok(at >= 0 && /^[^{}]*\{background:ButtonText\}/.test(again.slice(at)), `${f}: ${s}`); }
  }
  assert.ok(found > 8, `${found} signs`);
});
test('the pockets of someone’s own binder have an edge with higher contrast', () => assert.match(fs.readFileSync(path.join(WEB, 'plan.css'), 'utf8').split('forced-colors:active').at(-1), /\.spot\{border:1px solid ButtonText\}/));
