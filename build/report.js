// Tells the owner when the site needs them, through one GitHub issue (GitHub sends the mail): opened when the site has stood still for a day and a half or a source has been
// silent for days, kept up to date, and closed when all is well again. Quiet otherwise. Run by the workflow after every build: node build/report.js
// GITHUB_TOKEN with issues: write; SITE_URL: where the site is; WENT: the results of the jobs before it, as JSON.
import path from 'node:path';
import { load } from './net.js';

const MARK = '<!-- site-watch -->', HOURS = 3_600_000;
const day = date => new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// failed: whether this run was meant to publish and didn't. online: api/health.json of the site, or null. why: cache/why.json. notes: from health.js.
// → null if all is well or it's too early to say, else { title, body }. fine: whether an open issue can be closed.
export function verdict({ failed, online, why, notes = [], run, now = Date.now() }) {
  const age = online?.built ? (now - Date.parse(online.built)) / HOURS : Infinity;
  if (failed) {
    if (age < 36) return { fine: false, issue: null };
    const since = online?.built ? `The site has stood still since ${day(online.built)}` : 'The site has not been published yet';
    return { fine: false, issue: { title: online?.built ? 'The site isn’t being updated' : 'The site couldn’t be published', body: [
      `${since}, because the build keeps failing. ${online?.built ? 'Visitors don’t notice anything except that prices and new cards are missing: the site of that day is still up.' : ''}`,
      why ? `**What it says**\n\`\`\`\n${why.error.slice(0, 3000)}\n\`\`\`` : 'The build stopped before it could say why. The page of the run has the details.',
      why?.worse ? '**What to do**\nLook at the numbers above. If there really is less than before (TCGplayer has removed something), go to Actions → site → Run workflow and tick “Publish even if there is less than yesterday”. If not, a source has a bad day: nothing to do, it’s tried again three times a day.'
        : '**What to do**\nMostly nothing: it’s tried again three times a day, and this issue closes itself when it works. If it’s still open after a week, the format of a source has probably changed. docs/UPDATES.md says where to look.',
      `Last try: ${run}`,
    ].join('\n\n') } };
  }
  if (notes.length) return { fine: false, issue: { title: 'A source of the site has gone quiet', body: [
    'The site is up and is still being built every day, but something it needs has been missing for days:', notes.map(n => `- ${n}`).join('\n'), 'Mostly there’s nothing to do, and this issue closes itself when it’s back. docs/UPDATES.md says what the site does without each of its sources.', `Last build: ${run}`,
  ].join('\n\n') } };
  return { fine: true, issue: null };
}

// github(method, path, body) → the answer. Opens, updates or closes the one issue.
export async function report({ github, repo, owner, result, now = Date.now() }) {
  // Only its own: anyone can write an issue with that mark in it.
  const open = (await github('GET', `/repos/${repo}/issues?state=open&per_page=100`)).find(i => i.body?.includes(MARK) && i.user?.login === 'github-actions[bot]' && !i.pull_request);
  if (result.issue) {
    const { title } = result.issue, body = `${result.issue.body}\n\n${MARK}`;
    if (!open) {
      // Assigned to the owner, so the mail comes even if they don't watch the project. An organization can't be assigned.
      const make = more => github('POST', `/repos/${repo}/issues`, { title, body, ...more });
      await make({ assignees: [owner] }).catch(() => make({}));
      return 'opened';
    }
    // The link to the last run changes every time; that alone isn't worth an edit.
    const text = s => s.replace(/^Last (try|build): .*$/m, '').trim();
    if (open.title === title && text(open.body) === text(body)) return 'unchanged';
    await github('PATCH', `/repos/${repo}/issues/${open.number}`, { title, body });
    return 'updated';
  }
  if (!result.fine || !open) return 'nothing to say';
  await github('POST', `/repos/${repo}/issues/${open.number}/comments`, { body: `All is well again since ${day(now)}.` });
  await github('PATCH', `/repos/${repo}/issues/${open.number}`, { state: 'closed', state_reason: 'completed' });
  return 'closed';
}

if (process.argv[1] === import.meta.filename) {
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER, GITHUB_API_URL = 'https://api.github.com', GITHUB_SERVER_URL, GITHUB_RUN_ID, SITE_URL, WENT = '{}' } = process.env;
  const github = async (method, url, body) => {
    const res = await fetch(GITHUB_API_URL + url, { method, headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'binder-site' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`${method} ${url}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.json();
  };
  const cache = f => load(path.join(import.meta.dirname, '../cache', f)), went = JSON.parse(WENT), results = Object.values(went).map(j => j.result);
  let online = null;
  // Asked in a way that no cache in between answers with an older one.
  try { online = await (await fetch(`${SITE_URL?.replace(/\/*$/, '')}/api/health.json?${Date.now()}`, { signal: AbortSignal.timeout(20_000) })).json(); } catch { /* not published yet, or away */ }
  // Without an answer, or without the address because the first job failed: when the last good build was.
  const last = cache('health.json')?.built; if (!online?.built && last) online = { built: last };
  const failed = [went.due, went.build, went.deploy].some(j => ['failure', 'cancelled'].includes(j?.result)) || (went.build?.result === 'success' && went.build.outputs?.built !== 'true'), notes = cache('health.json')?.notes ?? [];
  if (went.keep?.result === 'failure') notes.push('What the builds have learned this month couldn’t be saved to the project. If that goes on for two months, GitHub switches off the daily build.');
  console.log(results.join(', '), online?.built ?? 'nothing online');
  const result = verdict({ failed, online, why: cache('why.json'), notes, run: `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` });
  console.log(await report({ github, repo: GITHUB_REPOSITORY, owner: GITHUB_REPOSITORY_OWNER, result }));
}
