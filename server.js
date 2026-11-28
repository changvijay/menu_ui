// Production static server for Cloud Run (Buildpacks runs `npm start`).
// Serves dist/ on $PORT with SPA fallback; no dependencies.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { createGzip } from 'node:zlib';

const ROOT = join(import.meta.dirname, 'dist');
const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt']);

function fileAt(urlPath) {
  let p;
  try { p = normalize(join(ROOT, decodeURIComponent(urlPath))); } catch { return null; }
  if (p !== ROOT && !p.startsWith(ROOT + sep)) return null; // path traversal
  try { return statSync(p).isFile() ? p : null; } catch { return null; }
}

createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  const urlPath = (req.url || '/').split('?')[0];
  let file = fileAt(urlPath);
  if (!file) {
    // Missing hashed asset → 404; any other route → index.html (React Router).
    if (urlPath.startsWith('/assets/')) { res.writeHead(404).end(); return; }
    file = join(ROOT, 'index.html');
  }
  const ext = extname(file);
  const headers = {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': urlPath.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  };
  const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (gzip) { headers['Content-Encoding'] = 'gzip'; headers.Vary = 'Accept-Encoding'; }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  const stream = createReadStream(file);
  stream.on('error', () => res.destroy());
  (gzip ? stream.pipe(createGzip()) : stream).pipe(res);
}).listen(PORT, '0.0.0.0', () => console.log(`Serving dist on :${PORT}`));
