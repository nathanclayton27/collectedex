// collectedex.com//foils: an address with two slashes finds the page, but the browser doesn't let the app change such an address. So every page goes to the proper one before anything else runs.
import assert from 'node:assert/strict'; import test from 'node:test'; import vm from 'node:vm';
import { pages } from '../build/build.js';

test('an address with two slashes leads to the proper one, on every page', () => {
  for (const [f, html] of Object.entries(pages({ binders: [] }))) { if (f === '404.html') continue; // puts it right by itself (doors.test.js)
    const first = html.match(/<script>([\s\S]*?)<\/script>/)[1]; assert.match(first, /location\.pathname/, f); const loads = html.search(/<script[^>]*(src=|type="module")|<link rel="(stylesheet|modulepreload)"/); assert.ok(html.indexOf(first) < loads || loads < 0 && f === 'compare.html', `${f}: before anything is loaded`); // compare.html only sends on (dearest.test.js)
    const go = pathname => { let to = null; vm.runInNewContext(first, { location: { pathname, search: '?foil=mirage', hash: '#x', replace: u => { to = u; } } }); return to; };
    assert.equal(go('//foils'), '/foils?foil=mirage#x', f); assert.equal(go('///'), '/?foil=mirage#x'); assert.equal(go('/foils'), null); assert.equal(go('/set/base-set'), null);
  }
});
