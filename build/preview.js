// Serves dist/ the way GitHub Pages does, for looking at a build before it's published.
// Run: node build/preview.js [folder]          (PORT, default 8090; BASE_PATH=/repo-name to try it under a project address)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream';

const DIST = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../dist'));
const PORT = +(process.env.PORT || 8090), BASE = process.env.BASE_PATH ?? '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

http.createServer((req, res) => {
  const send = (status, file) => {
    res.writeHead(status, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    pipeline(fs.createReadStream(file), res, () => res.end()); // closes the file too when somebody goes away in the middle, or when it's gone because a new build came
  };
  let name;
  try { name = decodeURIComponent(new URL('http://site' + req.url).pathname); } catch { return res.writeHead(400).end(); }
  if (name === BASE) return res.writeHead(301, { location: `${BASE}/` }).end();
  const file = name.startsWith(`${BASE}/`) ? path.join(DIST, name.slice(BASE.length)) : '';
  const hit = file.startsWith(DIST) && [file, `${file}.html`, path.join(file, 'index.html')].find(f => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
  if (hit) send(200, hit); else send(404, path.join(DIST, '404.html'));
}).listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}/`));
