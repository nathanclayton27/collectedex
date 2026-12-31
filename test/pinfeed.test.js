// The feed of pins that Pinterest reads (build/pins.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pinFeed } from '../build/pins.js';

const at = f => new URL(`../${f}`, import.meta.url), pins = JSON.parse(readFileSync(at('site/pins.json'), 'utf8')), feed = o => pinFeed({ domain: 'x.org', name: 'Site', size: () => 9, ...o });
test('a pin joins the feed the day before and stays, the newest first', () => {
  const l = ['2027-01-01', '2027-01-02', '2027-01-03'].map((day, i) => ({ day, to: `p/${i}`, pic: `${i}.jpg`, title: 'A & B', text: 'What’s “this” <b>' }));
  const of = now => [...feed({ pins: l, now }).matchAll(/<link>https:\/\/x\.org\/(p\/\d)\?from=pin<\/link>/g)].map(m => m[1]);
  assert.deepEqual(of('2026-12-30T21:23:00Z'), []); assert.deepEqual(of('2026-12-31T21:23:00Z'), ['p/0']); assert.deepEqual(of('2027-01-01T21:23:00Z'), ['p/1', 'p/0']); assert.deepEqual(of('2028-01-01'), ['p/2', 'p/1', 'p/0']);
  const xml = feed({ pins: l, now: '2026-12-31T21:23:00Z' }); assert.ok(xml.startsWith('<?xml') && xml.includes('<title>A &#38; B</title>') && xml.includes('&#60;b&#62;'));
  assert.ok(xml.includes('<enclosure url="https://x.org/web/icons/pins/0.jpg" length="9" type="image/jpeg"/>') && xml.includes('<pubDate>Thu, 31 Dec 2026 00:00:00 GMT</pubDate>'));
  for (const [, d] of xml.matchAll(/<pubDate>(.*?)<\/pubDate>/g)) assert.ok(new Date(d) <= new Date('2026-12-31T21:23:00Z'), 'never a date to come');
  assert.equal(xml.match(/<item>/g).length, xml.match(/<enclosure/g).length); assert.ok(!/<image>|<media:/.test(xml), 'one picture each, or it makes several pins');
});
test('every pin has its picture, a page of ours and a text that fits', () => {
  assert.ok(pins.length); assert.equal(new Set(pins.map(p => p.to)).size, pins.length);
  for (const p of pins) { assert.match(p.day, /^20\d\d-\d\d-\d\d$/); assert.match(p.to, /^(checklist|pokemon|set)\/[a-z0-9-]+$/); assert.ok(existsSync(at(`web/icons/pins/${p.pic}`)), p.pic); assert.ok(p.title.length <= 100 && p.text.length <= 500, p.title); }
});
