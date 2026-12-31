// Areas that answer swipes themselves. Refused by CSS alone, a fast swipe makes Chrome swallow the next tap: ownSwipe() in base.js has to take it over. A new area with a touch-action belongs in this list, together with who takes its swipes.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const web = new URL('../web/', import.meta.url), read = f => fs.readFileSync(new URL(f, web), 'utf8');
const WHO = { 'case.css': ['casestage.js', 'case.js'], 'cover.css': ['cover.js'], 'past.css': ['past.js'], 'plan.css': ['plan.js'], 'trade.css': ['swapbook.js'], 'ours.css': ['swapbook.js'], 'wall.css': ['wall.js'], 'years.css': ['years.js'], 'years-rail.css': ['years.js'], 'cross.css': ['cross.js'], 'face.css': ['face.js'], 'scan.css': ['scan.js'], 'allpages.css': ['allpages.js'], 'places.css': ['seek.js'], 'seekwide.css': ['seek.js'], 'app/app.css': ['app/engine.js'],
  'phone.css': ['app/engine.js'], // the pane of a card is the details window; the panel from below stops its swipes itself (phone.js)
  'year.css': ['year.js'],
  'foils.css': ['foils.js'], 'visit.css': ['visit.js'], 'games/cent.css': ['games/table.js'], 'games/hop.css': ['games/table.js'], 'games/foils.css': ['games/foils.js'] };
test('every area with its own swipes takes them over', () => {
  const css = [...fs.readdirSync(web), ...fs.readdirSync(new URL('app/', web)).map(f => 'app/' + f), ...fs.readdirSync(new URL('games/', web)).map(f => 'games/' + f)].filter(f => f.endsWith('.css') && /touch-action:\s*(none|pan-|pinch)/.test(read(f)));
  assert.deepEqual(css.filter(f => !WHO[f]), [], 'a stylesheet with a touch-action nobody takes care of');
  for (const f of css) for (const js of WHO[f]) assert.match(read(js), /ownSwipe\(/, `${f}: ${js}`);
});
