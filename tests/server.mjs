// Serves dist/ the way Vercel does, for tests: the headers and cleanUrls settings from vercel.json, and real 404s.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = normalize('dist');
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};
const isFile = (f) => f.startsWith(ROOT + sep) && existsSync(f) && statSync(f).isFile();

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  for (const { source, headers } of config.headers ?? []) {
    if (new RegExp(`^${source}$`).test(path)) headers.forEach(({ key, value }) => res.setHeader(key, value));
  }

  if (config.cleanUrls) {
    const page = path.match(/^\/(?:(.+)\/)?index(?:\.html)?\/?$/) ?? path.match(/^\/(.*)\.html\/?$/);
    if (page) return res.writeHead(308, { Location: `/${page[1] ?? ''}` }).end();
  }

  let file = join(ROOT, path === '/' ? 'index.html' : path);
  if (config.cleanUrls && !extname(file) && !isFile(file)) file += '.html';
  if (!isFile(file)) return res.writeHead(404).end('Not found');
  res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
  createReadStream(file).pipe(res);
}).listen(Number(process.argv[2]), '127.0.0.1');
