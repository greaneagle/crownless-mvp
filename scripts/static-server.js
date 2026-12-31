// A tiny static file server for the browser tests (W-00): serves the repository root with no caching,
// like `npm run serve` (http-server), but with no download and no dependency, so Playwright's
// webServer starts the same way on every machine and in CI.
//   node scripts/static-server.js [port] [folder]     (default 8131, or $PORT; the repository)
// `serve(root, port)` is for a test with a site of its own; `root` may be a function, to change the site while it runs.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/plain; charset=utf-8',
};

const serve = (root, port) => http.createServer((req, res) => {
  const ROOT = path.resolve(typeof root === 'function' ? root() : root);
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, rel);
  // Never serve outside the repository, nor dependencies or test output.
  if (!file.startsWith(ROOT + path.sep) || /[\\/](node_modules|\.git)[\\/]/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '127.0.0.1');

module.exports = { serve };

if (require.main === module) {
  const root = path.resolve(process.argv[3] || path.join(__dirname, '..'));
  const port = Number(process.argv[2] || process.env.PORT || 8131);
  serve(root, port).on('listening', () => console.log(`Serving ${root} at http://127.0.0.1:${port}`));
}
