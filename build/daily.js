// The build as GitHub runs it: node build/daily.js
// SITE_URL: where the site is. BASE_PATH: its path there. ACCEPT=true: publish it even if there's less on it than yesterday.
// Builds next to dist/ and swaps at the end. If it fails, the reason is left in cache/why.json for the issue (report.js), and nothing is published.
import fs from 'node:fs';
import path from 'node:path';
import { build } from './build.js';
import { due, learned } from './keep.js';
import { ask, load, save } from './net.js';
import { listFile, newPages } from './newpages.js';

const ROOT = path.resolve(import.meta.dirname, '..'), out = path.join(ROOT, 'dist'), fresh = `${out}.new`, dir = path.join(ROOT, 'cache'), why = path.join(dir, 'why.json');
const tell = (file, text) => process.env[file] && fs.appendFileSync(process.env[file], `${text}\n`);

try {
  await build({ out: fresh, dir, base: `${process.env.BASE_PATH ?? ''}/`, online: process.env.SITE_URL?.replace(/\/*$/, '/') || null, accept: process.env.ACCEPT === 'true' });
  // Which pages the site hasn't had so far, for Bing (newpages.js).
  const sitemap = path.join(fresh, 'sitemap.xml'), before = fs.existsSync(sitemap) && process.env.SITE_URL ? await ask(`${process.env.SITE_URL.replace(/\/*$/, '')}/sitemap.xml`).then(r => r.ok ? r.body : '', () => '') : '';
  save(listFile(dir), { run: process.env.GITHUB_RUN_ID ?? '', pages: before ? newPages({ before, now: fs.readFileSync(sitemap, 'utf8') }) : [] });
  fs.rmSync(out, { recursive: true, force: true });
  fs.renameSync(fresh, out);
  fs.rmSync(why, { force: true });
  // The first good build of a month also puts together what should stay (keep.js).
  const keep = due({ root: ROOT }), { notes, sizes, high, hosts, ...measures } = load(path.join(dir, 'health.json')) ?? { notes: [] };
  if (keep) save(path.join(dir, 'learned.json'), learned({ root: ROOT, dir, dist: out })); else fs.rmSync(path.join(dir, 'learned.json'), { force: true });
  tell('GITHUB_OUTPUT', `built=true\nkeep=${keep}`);
  tell('GITHUB_STEP_SUMMARY', ['Published:', ...Object.entries(measures).map(([k, v]) => `- ${k}: ${typeof v === 'number' ? v.toLocaleString('en-US') : v}`), ...notes.map(n => `- **${n}**`)].join('\n'));
  console.log(`built ${out}`);
} catch (e) {
  save(why, { at: new Date().toISOString(), error: e.message, worse: !!e.problems });
  tell('GITHUB_STEP_SUMMARY', `Not published. The site of the last good day stays up.\n\n\`\`\`\n${e.message}\n\`\`\``);
  console.error(e.problems ? e.message : e);
  // GitHub mails about every failed run. By the timer that's no news yet: report.js says when it is.
  process.exitCode = process.env.GITHUB_EVENT_NAME === 'schedule' ? 0 : 1;
}
// Pauses and connections that are still open don't hold it up.
process.exit();
