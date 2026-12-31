// Tells Bing about pages the site didn't have before, through indexnow.org, which passes it on to the other search engines that take part. Google isn't one of them.
// Only their addresses go out. Changed pages and old ones don't: the sitemap says those, and nothing depends on this.
// The build compares the sitemap with the one that's online (newPages) and leaves the list in cache/new-pages.json. Once the site is out, `node build/newpages.js` sends it.
// The key in site/settings.json is no secret: the site has it as a file, which proves that whoever sends the list may speak for the site. Without a key nothing is sent.
import path from 'node:path';
import { AGENT, load } from './net.js';

const TO = 'https://api.indexnow.org/indexnow', MOST = 1000; // more than that aren't new pages, then the addresses have changed
export const listFile = dir => path.join(dir, 'new-pages.json');
const pagesOf = sitemap => [...(sitemap ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
// before, now: two sitemaps. Without the one from before nobody knows what's new.
export function newPages({ before, now }) {
  const had = new Set(pagesOf(before)), out = had.size ? pagesOf(now).filter(u => !had.has(u)) : [];
  return out.length > MOST ? [] : out;
}
// → what came of it, in words, and ok: false when somebody should look at it
export async function send({ domain, key, pages, get = fetch, sleep = ms => new Promise(done => setTimeout(done, ms)) }) {
  if (!key || !pages?.length) return { ok: true, said: 'no new pages' };
  const at = (url, more) => get(url, { ...more, headers: { 'user-agent': AGENT, ...more?.headers }, signal: AbortSignal.timeout(20_000) }), there = async () => { try { const [file, page] = await Promise.all([at(`https://${domain}/${key}.txt`), at(pages.at(-1))]); return page.ok && file.ok && (await file.text()).trim() === key; } catch { return false; } };
  // An upload takes a moment to reach every server.
  for (let i = 0; !await there(); i++) { if (i === 11) return { ok: false, said: `the new pages aren’t online: ${pages.at(-1)}` }; await sleep(15_000); }
  for (let last = false; ; last = true) {
    let status = 0, wait = 60; try { const r = await at(TO, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: domain, key, urlList: pages }) }); status = r.status; wait = Math.min(+r.headers.get('retry-after') || wait, 240); } catch { /* no answer */ }
    if (status === 200 || status === 202) return { ok: true, said: `${pages.length} new page${pages.length === 1 ? '' : 's'} told to Bing` };
    if (last || status && status < 429) return { ok: false, said: `IndexNow answers ${status || 'nothing'}` };
    await sleep(wait * 1000);
  }
}

if (process.argv[1] === import.meta.filename) {
  const root = path.resolve(import.meta.dirname, '..'), { address: domain, indexnow: key } = load(path.join(root, 'site/settings.json')), list = load(listFile(path.join(root, 'cache')));
  const mine = list?.run === (process.env.GITHUB_RUN_ID ?? '') && URL.parse(process.env.SITE_URL ?? '')?.host === domain; // the list of this very run, and the site itself, not a copy
  const { ok, said } = await send({ domain, key, pages: mine ? list.pages : [] }); console.log(ok ? said : `::warning title=Bing::${said}`); if (mine) for (const u of list.pages.slice(0, 40)) console.log(' ', u);
}
