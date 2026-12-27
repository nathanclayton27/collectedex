// Asking other sites for something: one request at a time per site (three for quick looks at pictures) with a pause in between, a few tries, and no more of them once a site has stopped answering.
import fs from 'node:fs';
import path from 'node:path';

export const AGENT = 'binder-site/1.0 (Pokemon card binder planner; one refresh a day)';
export const DAY = 24 * 3_600_000;
const GIVE_UP = 5; // requests in a row that got no answer, each tried a few times
const PATIENCE = 7 * 60_000; // spent waiting for one site in a build. The build has 30 minutes; what's missing then is asked for the next time.
// Tests set this to 0.
export const pace = { times: 1 };
const sleep = ms => new Promise(done => setTimeout(done, ms * pace.times));

const sites = new Map(); // host → { lines: [{ turn, last, waiting }], failed }
const site = url => { const { host } = new URL(url); if (!sites.has(host)) sites.set(host, { host, lines: [], failed: 0, spent: 0 }); return sites.get(host); };
export const isDown = url => { const { failed, spent } = site(url); return failed >= GIVE_UP || spent > PATIENCE; };
// A new build starts with a clean slate.
export const forgetSites = () => sites.clear();

// The answer (a Response), whatever its status, except the ones that mean "not now". Those and no answer at all are errors after `tries`.
export function ask(url, { method = 'GET', pause = 100, tries = 3, timeout = 20_000, wait = 20 * pause, atOnce = 1 } = {}) {
  const s = site(url);
  if (s.lines.length < atOnce) s.lines.push({ turn: Promise.resolve(), last: 0, waiting: 0 });
  // The shortest of the lines it may stand in.
  const line = s.lines.slice(0, atOnce).reduce((a, b) => b.waiting < a.waiting ? b : a), turn = line.turn.then(async () => {
    for (let attempt = 1; ; attempt++) {
      if (isDown(url)) throw new Error(`${s.host} has stopped answering`);
      const rest = pace.times && line.last + pause - Date.now();
      if (rest > 0) await sleep(rest);
      let after = attempt * wait; const began = Date.now();
      try {
        const res = await fetch(url, { method, headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(timeout) });
        // 403 is how some of them say "too many requests".
        if (res.status >= 500 || [403, 408, 429].includes(res.status)) {
          after = Math.max(after, Math.min(+res.headers.get('retry-after') || 0, 90) * 1000);
          throw new Error(`HTTP ${res.status}`);
        }
        // Read here, so a connection that breaks halfway is tried again.
        const body = method === 'HEAD' ? null : await res.text();
        s.failed = 0;
        return { ok: res.ok, status: res.status, headers: res.headers, body };
      } catch (e) {
        if (attempt >= tries) { s.failed++; throw e; }
      } finally { line.last = Date.now(); s.spent += (line.last - began) / s.lines.length; }
      await sleep(after);
    }
  });
  line.waiting++;
  line.turn = turn.catch(() => {}).then(() => { line.waiting--; });
  return turn;
}

export async function askJson(url, options) {
  const { ok, status, body } = await ask(url, options);
  if (!ok) throw new Error(`HTTP ${status}`);
  try { return JSON.parse(body); } catch { throw new Error(/^\s*</.test(body) ? 'a web page instead of data' : 'the answer isn’t complete'); }
}

// ---------- What's kept on disk ----------

export const load = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
export const save = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', typeof data === 'string' ? data : JSON.stringify(data));
  fs.renameSync(file + '.tmp', file);
};
