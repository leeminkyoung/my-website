// Local preview server: serves private-src/*.html (unencrypted originals) in place of
// the encrypted root pages, and everything else from the repo root.
// Bound to 127.0.0.1 only — never expose this server; it serves plaintext private pages.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRIVATE = path.join(ROOT, 'private-src');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PREVIEW_PORT) || 3001;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

// Never serve secrets or tooling internals, even locally.
const BLOCKED = /(^|\/)(\.env|\.git|\.claude|node_modules)(\/|$)/;

function resolveFile(urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '');
  // PREVIEW_HOME을 주면 주소창의 / (루트)에서 그 파일을 보여준다. 예: PREVIEW_HOME=some-draft.html
  if (rel === '' && process.env.PREVIEW_HOME) rel = process.env.PREVIEW_HOME;
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  if (BLOCKED.test(rel)) return null;

  const fromRoot = path.resolve(ROOT, rel);
  if (!fromRoot.startsWith(ROOT + path.sep)) return null; // path traversal guard

  // Top-level html with a private original → serve the original.
  if (!rel.includes('/') && rel.endsWith('.html')) {
    const priv = path.join(PRIVATE, rel);
    if (fs.existsSync(priv)) return { file: priv, isPrivate: true };
  }
  if (fs.existsSync(fromRoot) && fs.statSync(fromRoot).isFile()) return { file: fromRoot, isPrivate: false };
  return null;
}

http.createServer((req, res) => {
  let hit;
  try { hit = resolveFile(req.url); } catch { hit = null; }
  if (!hit) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(hit.file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(hit.file).pipe(res);
  if (hit.isPrivate) console.log(`[private-src] ${req.url}`);
}).listen(PORT, HOST, () => {
  console.log(`Preview (unencrypted private pages): http://localhost:${PORT}`);
  console.log('Edit files in private-src/ and refresh. Run `npm run encrypt` before committing.');
});
