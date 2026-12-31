// The published site (P17-32): copies the game, and only the game, into a folder, and adds the service worker
// that lets it open without a connection (scripts/site/sw.js). .github/workflows/deploy.yml uploads the result.
//   node scripts/make-site.js [folder] [--url https://…/]     (default _site; --url: the address, for shared links)
// To try it: node scripts/make-site.js && node scripts/static-server.js 8123 _site
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.join(__dirname, '..');
/** Everything the site holds. A new kind of file has to be added here (tests/site-files.test.js finds what is missing). */
const FILES = ['index.html', 'style.css', 'manifest.webmanifest'];
const DIRS = { js: ['.js', '.css'], data: ['.js'], 'art/vectors': ['.json'], fonts: ['.woff2', '.txt'], icons: ['.png'] };
const FACES = 'art/vectors/';

const sha = (b) => createHash('sha256').update(b).digest('hex');

/** The site's files, as paths from the root with forward slashes. */
function list(root = ROOT) {
  const inDirs = Object.entries(DIRS).flatMap(([d, kinds]) =>
    fs
      .readdirSync(path.join(root, d), { recursive: true })
      .map((f) => `${d}/${String(f).replaceAll('\\', '/')}`)
      .filter((f) => kinds.includes(path.extname(f))),
  );
  return [...FILES, ...inDirs].sort();
}

/** Write the site to `out`, which is emptied first. `edit(rel, bytes)` lets a test make another version. */
function make(out, { url = '', edit = (_rel, b) => b } = {}) {
  const old = path.join(out, 'sw.js');
  if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(old)) throw new Error(`${out} is not a site made by this script; it is left alone`);
  fs.rmSync(out, { recursive: true, force: true });
  const bytes = new Map(list().map((f) => [f, edit(f, fs.readFileSync(path.join(ROOT, f)))]));
  const build = /CL\.BUILD = '([^']+)'/.exec(String(bytes.get('js/core.js')))[1];
  const id = sha([...bytes].map(([f, b]) => `${f} ${sha(b)}`).join('\n') + url).slice(0, 12);
  const head = [`<meta name="crownless-site" content="${id}">`];
  if (url) {
    const at = url.replace(/\/*$/, '/');
    head.push(`<meta property="og:url" content="${at}">`, `<meta property="og:image" content="${at}icons/icon-512.png">`);
  }
  bytes.set('index.html', Buffer.from(String(bytes.get('index.html')).replace('</head>', () => `${head.join('')}</head>`)));
  const hashes = (faces) => Object.fromEntries([...bytes].filter(([f]) => f.startsWith(FACES) === faces).map(([f, b]) => [f, sha(b)]));
  const site = { build, id, core: hashes(false), faces: hashes(true) };
  const worker = fs.readFileSync(path.join(__dirname, 'site', 'sw.js'), 'utf8').replace('__SITE__', () => JSON.stringify(site));
  bytes.set('sw.js', Buffer.from(worker));
  for (const [f, b] of bytes) {
    const to = path.join(out, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, b);
  }
  const size = (faces) => [...bytes].reduce((n, [f, b]) => n + (f.startsWith(FACES) === faces ? b.length : 0), 0);
  return { ...site, files: bytes.size, coreBytes: size(false), faceBytes: size(true) };
}

module.exports = { FILES, DIRS, list, make };

if (require.main === module) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--url');
  const url = at < 0 ? '' : args.splice(at, 2)[1] || '';
  const out = path.resolve(args[0] || path.join(ROOT, '_site'));
  const s = make(out, { url });
  const mb = (n) => `${(n / 2 ** 20).toFixed(1)} MB`;
  console.log(`${out}: Crownless ${s.build} (${s.id}), ${s.files} files: the game ${mb(s.coreBytes)}, faces ${mb(s.faceBytes)}`);
}
