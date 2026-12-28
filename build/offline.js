// The files a page needs, found by following its links and imports, each with its fingerprint. For web/sw.js, which keeps them on someone's device.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const LINKS = {
  '.html': [/<link rel="(?:stylesheet|preload|modulepreload|icon|manifest)"[^>]*? href="([^"]+)"/g, /<(?:script|img)[^>]*? src="([^"]+)"/g],
  '.js': [/\bfrom '(\.[^']+)'/g, /\bimport '(\.[^']+)'/g, /\bimport\('(\.[^']+)'\)/g, /new URL\('(\.[^']+)', import\.meta\.url\)/g],
  '.css': [/url\(["']?(?!data:|#)([^"')]+)["']?\)/g],
};
// { "want.html": "sha256-…", … }: addresses from the folder of the site. Throws when one isn't there.
export function needed(out, page) {
  const files = {}, todo = [page];
  for (const f of todo) {
    if (files[f]) continue; const name = f.split('?')[0], data = fs.readFileSync(path.join(out, name)), kind = path.extname(name); files[f] = `sha256-${createHash('sha256').update(data).digest('base64')}`;
    const from = kind === '.html' ? '' : path.posix.dirname(name); for (const link of LINKS[kind] ?? []) for (const [, to] of data.toString().matchAll(link)) if (!/^(\w+:|\/\/)/.test(to)) todo.push(path.posix.join(from, to));
  }
  return files;
}
export function worker(template, files) {
  const list = JSON.stringify(files, null, 1), version = createHash('sha256').update(template + list).digest('hex').slice(0, 12);
  return template.replace('{{{files}}}', () => list).replace('{{version}}', version);
}
