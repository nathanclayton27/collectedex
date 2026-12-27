// Is there anything to build? The site is built once a day. The later runs of a day are for when that didn't work, and stop here if it did.
// Writes go=true or go=false for the workflow. SITE_URL: where the site is. A build someone asked for, by a change or by hand, always goes.
import fs from 'node:fs';
import { ask } from './net.js';

const HOURS = 3_600_000;

// online: api/health.json of the published site, or null. updated: when the prices were last updated, or null if that can't be asked.
export function needed({ online, updated, now = Date.now() }) {
  if (!online?.built) return true;
  if (now - Date.parse(online.built) > 20 * HOURS) return true;
  return !!updated && Date.parse(updated) > Date.parse(online.asOf);
}

// Whether the last try of a day should start from nothing: only if the ones before it failed. When the prices were late, the saved data is fine.
export const broken = ({ online, now = Date.now() }) => !(now - Date.parse(online?.built) < 20 * HOURS);

if (process.argv[1] === import.meta.filename) {
  const get = async url => { try { const { ok, body } = await ask(url, { tries: 2 }); return ok ? body : null; } catch { return null; } };
  const site = await get(`${process.env.SITE_URL?.replace(/\/*$/, '')}/api/health.json`), feed = await get('https://tcgcsv.com/last-updated.txt');
  let online = null, updated = null;
  try { online = JSON.parse(site); } catch { /* not published yet */ }
  if (Number.isFinite(Date.parse(feed?.trim()))) updated = feed.trim();
  const asked = (process.env.GITHUB_EVENT_NAME ?? 'schedule') !== 'schedule', go = asked || needed({ online, updated });
  console.log(`online: built ${online?.built ?? 'never'}, prices of ${online?.asOf ?? '-'}; newest prices: ${updated ?? 'no answer'} → ${go ? 'build' : 'nothing to do'}`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `go=${go}\nnothing=${process.env.LAST_TRY === 'true' && broken({ online })}\n`);
}
