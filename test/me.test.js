// Who's signed in (web/me.js): the letter in the circle, the name on Profile, and the button for everybody else. And what "Your year in cards" doesn't say before its first December.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test'; import vm from 'node:vm';
import { pages } from '../build/build.js'; import { me } from '../web/me.js'; import { SESSION } from '../web/pages.js';
const root = path.join(import.meta.dirname, '..'), file = f => fs.readFileSync(path.join(root, f), 'utf8'), cloud = { url: 'https://example.supabase.co', key: 'k', google: 'g' }, on = pages({ cloud }), off = pages({ cloud: {} }), barred = Object.keys(on).filter(f => on[f].includes('<nav class="places'));

// A page with nothing but what me() touches. saved: what the browser has kept.
const run = (saved, user, before = {}) => {
  const dataset = { ...before }, style = {}, html = { dataset, style: { setProperty: (k, v) => { style[k] = v; }, removeProperty: k => { delete style[k]; } } };
  const got = vm.runInNewContext(`(${me})(key, user)`, { document: { documentElement: html }, localStorage: { getItem: () => saved }, key: SESSION, user }); return { got: got && { ...got }, me: dataset.me, letter: style['--me'] };
};
const kept = (email, user_metadata) => JSON.stringify({ access_token: 'x', user: { email, user_metadata } });

test('the letter and the first name of whoever is signed in', () => {
  assert.deepEqual(run(kept('kim@example.com', { given_name: 'Kim', full_name: 'Kim Example' })), { got: { first: 'Kim', letter: 'K' }, me: 'Kim', letter: '"K"' });
  assert.equal(run(kept('a@example.com', { full_name: 'zoë van Dijk' })).letter, '"Z"'); assert.equal(run(kept('a@example.com', { name: ' Ömer  A ' })).me, 'Ömer'); assert.equal(run(kept('a@example.com', { name: '"Ed" X' })).letter, '"E"', 'never a sign that ends the text in the stylesheet');
});
test('without a name there’s a letter, but never the address', () => {
  for (const more of [undefined, {}, { name: '' }, { name: null }]) assert.deepEqual(run(kept('kim@example.com', more)), { got: { first: '', letter: 'K' }, me: '', letter: '"K"' });
  assert.equal(run(kept('_7up@example.com', {})).letter, '"7"'); assert.deepEqual(run(kept(undefined, {})), { got: { first: '', letter: '' }, me: '', letter: '""' });
});
test('nobody signed in, or something broken in the browser: nothing at all', () => {
  for (const s of [null, '', '{', '[]', '7', 'null', '{"user":null}']) assert.deepEqual(run(s, undefined, { me: 'Old' }), { got: null, me: undefined, letter: undefined }, s);
  assert.equal(run(null, { email: 'b@example.com' }).letter, '"B"', 'the account knows it before the browser has it');
});
test('every page with the bar knows it before anything is drawn, and only on a site with accounts', () => {
  assert.ok(barred.length > 15); for (const f of barred) { const at = on[f].indexOf(`)('${SESSION}')`); assert.ok(at > 0 && at < on[f].indexOf('</head>') && at < on[f].indexOf('<link rel="stylesheet"'), f); assert.ok(!off[f].includes(`)('${SESSION}')`), f); }
  for (const f in on) if (!barred.includes(f)) assert.ok(!on[f].includes(`)('${SESSION}')`), `${f}: no bar, no circle`);
});
test('the buttons to sign in are there only with accounts, and load nothing by themselves', () => {
  for (const f of ['index.html', 'collection.html']) { assert.equal(on[f].split('class="me-in"').length, 2, f); assert.ok(!off[f].includes('me-in"'), f); assert.match(on[f], /class="me-in"[^>]*>(?:(?!<\/button>)[\s\S])*Sign in/, f); }
  assert.match(on['index.html'], /<template id="way-in">/, 'the front page puts it in with its first drawing (look.js)'); for (const f in on) if (!/^(index|collection)/.test(f)) assert.ok(!on[f].includes('me-in"'), f);
  assert.doesNotMatch(file('web/app/look.js'), /account\.js|supabase/); for (const f of barred) assert.doesNotMatch(on[f], /(?:src|href)="web\/(account|google)\.js"/, f);
});
test('the email stands only in Settings', () => { for (const f of ['web/bento.js', 'web/me.js', 'web/app/look.js', 'web/places.js']) assert.doesNotMatch(file(f), /textContent = [^;]*email|innerHTML = [^;]*email/, f); });
test('the page is called Profile everywhere, the cards still “My collection”', () => {
  assert.match(on['collection.html'], /<title>Profile · /); assert.match(on['collection.html'], /<h1>Profile<\/h1>/);
  for (const f in on) assert.doesNotMatch(on[f].replace(/<b>My collection<\/b>/g, ''), /href="collection(?:#[a-z]*)?"[^>]*>(?:<[^>]+>)*My (cards|collection)/, f);
});
test('nothing of the year in cards before its first December', () => {
  for (const f in on) if (f !== 'collection.html') assert.doesNotMatch(on[f], /year in cards/i, f); for (const f of ['web/app/tour.js', 'web/dock.js', 'web/dock-told.js']) assert.doesNotMatch(file(f), /year in cards.*['`]/i, f);
  const said = on['collection.html'].replace(/<!--[\s\S]*?-->|^\s*\/\/.*$/gm, ''); assert.doesNotMatch(said, /year in cards/i); assert.doesNotMatch(said, /\{\{/);
});
