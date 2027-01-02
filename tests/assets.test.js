// The asset guard (P10-G6, D-P10k): everything the game shows is drawn in code by the art kit (js/art/).
// It ships no raster art but the home-screen icons (made by scripts/make-icons.js), no code or data names
// an image file, and the page pulls nothing from other sites. The browser half (tests/browser/art.spec.js)
// checks that no screen requests an image.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const IMAGE = /\.(png|jpe?g|gif|webp|bmp|avif|ico)$/i;
const ICONS = ['icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
// Never shipped: dependencies, test output, and the owner's local, git-ignored art folders.
const LOCAL = /^(node_modules|test-results|playwright-report|blob-report|_site|art-reference|art-work|docs\/graphics-demo|\.git)(\/|$)/;

/** Every file the site would publish (scripts/make-site.js picks from these): git's list, or a walk without it. */
function shippedFiles() {
  try {
    return execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return fs
      .readdirSync(ROOT, { recursive: true })
      .map((f) => String(f).replaceAll('\\', '/'))
      .filter((f) => !LOCAL.test(f) && fs.statSync(path.join(ROOT, f)).isFile());
  }
}

const sources = () => [
  path.join(ROOT, 'index.html'),
  path.join(ROOT, 'style.css'),
  ...['js', 'data', 'packs'].flatMap((d) =>
    fs.existsSync(path.join(ROOT, d))
      ? fs
          .readdirSync(path.join(ROOT, d), { recursive: true })
          .map((f) => path.join(ROOT, d, String(f)))
          .filter((f) => /\.(js|css|json|html)$/.test(f))
      : [],
  ),
];

test('the game ships no raster art except the home-screen icons', () => {
  const images = shippedFiles().filter((f) => IMAGE.test(f) && !LOCAL.test(f));
  assert.deepEqual(images.sort(), ICONS, 'only icons/ holds images; everything else is drawn by js/art/');
  assert.equal(fs.existsSync(path.join(ROOT, 'assets')), false, 'assets/ is gone (P10-G6)');
  for (const f of ['js/assets.js', 'scripts/asset-manifest.js']) assert.equal(fs.existsSync(path.join(ROOT, f)), false, `${f} is gone`);
});

test('no code or data names an image file, a sprite tile or sprite frames', () => {
  for (const file of sources()) {
    const rel = path.relative(ROOT, file).replaceAll('\\', '/');
    const text = fs.readFileSync(file, 'utf8');
    // The home-screen icons are named only by the page's head and the web manifest.
    const named = [...text.matchAll(/["'`(]([^"'`()\s]*\.(?:png|jpe?g|gif|webp|avif))["'`)]/gi)].map((m) => m[1]).filter((u) => !(rel === 'index.html' && u.startsWith('icons/')));
    assert.deepEqual(named, [], `${rel} names an image`);
    assert.doesNotMatch(text, /\b[uw]0\d{3}\b/, `${rel}: a sprite id`);
    assert.doesNotMatch(text, /new Image\(|\btile:\s*['"]/, `${rel}: an image or sprite tile`);
  }
  const webManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const i of webManifest.icons || []) assert.ok(ICONS.includes(i.src.replace(/^\.?\//, '')), `manifest icon ${i.src}`);
});

// D-P14a (P14-00): painted studies traced offline into vector records. Each is JSON: SVG-style path
// strings and #rrggbb colours in painting order, drawn on Canvas. Never an embedded image or a URL. The
// budget keeps growth a deliberate choice (D-P14d ships them at full detail, loaded lazily).
const VECTOR_DIRS = ['art/vectors']; // P14-06: the records moved here from tools/stonebridge-art/artwork/
const VECTOR_BUDGET = { file: 2 ** 20, total: 22 * 2 ** 20 }; // bytes; 96 records are 21.7 MiB since P17-40 (women's faces and hair), 86 were 19 MiB after P17-31 (scripts/lighten-vectors.js), 43.7 before
const PATH = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]*$/;
const HEX = /^#[0-9a-f]{6}$/i;

test('vector records (D-P14a): JSON paths and colours only, inside the budget', () => {
  const files = shippedFiles().filter((f) => VECTOR_DIRS.some((d) => f.startsWith(`${d}/`)));
  for (const f of files) assert.match(f, /\.(json|md)$/, `${f}: only JSON records (and their catalogue) in a vector folder`);
  const records = files.filter((f) => f.endsWith('.json'));
  assert.ok(records.length >= 43, `the handoff's records are tracked (${records.length})`);
  let total = 0;
  for (const rel of records) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const bytes = Buffer.byteLength(text);
    total += bytes;
    assert.ok(bytes <= VECTOR_BUDGET.file, `${rel}: ${bytes} bytes, over the per-record budget`);
    assert.doesNotMatch(text, /data:|base64|<image|https?:\/\//i, `${rel}: an embedded image or a link`);
    const r = JSON.parse(text);
    assert.ok(Number.isFinite(r.width) && Number.isFinite(r.height), `${rel}: width and height`);
    assert.ok(typeof r.silhouette === 'string' && PATH.test(r.silhouette), `${rel}: a path silhouette`);
    if (r.spriteSilhouette !== undefined) assert.ok(typeof r.spriteSilhouette === 'string' && PATH.test(r.spriteSilhouette), `${rel}: a path sprite silhouette`);
    for (const k of ['underpaint', 'layers', ...['eyes', 'lips'].filter((l) => r[l] !== undefined)]) {
      assert.ok(Array.isArray(r[k]) && r[k].length, `${rel}: ${k}`);
      for (const e of r[k]) {
        assert.ok(Array.isArray(e) && e.length === 2 && HEX.test(e[0]) && typeof e[1] === 'string' && PATH.test(e[1]), `${rel}: ${k} holds [colour, path] only`);
        // P14-09: steps, not absolute points (a third off the size): pipeline/compact_paths.py writes them.
        assert.doesNotMatch(e[1], /[LQCHVSTA]/, `${rel}: ${k} in the short form`);
      }
    }
  }
  assert.ok(total <= VECTOR_BUDGET.total, `vector records ${total} bytes, over the total budget`);
});

test('no runtime dependencies: the page loads only its own files', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    assert.ok(!/^(https?:)?\/\//.test(m[1]) || m[1].startsWith('data:'), `external resource ${m[1]}`);
  }
  for (const file of sources().filter((f) => !f.endsWith('index.html'))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)/, `${path.basename(file)} reaches another site`);
    assert.doesNotMatch(text, /@import|fonts\.googleapis/, `${path.basename(file)} loads web fonts`);
  }
});

// P17-14: two faces, three files, each with its licence; the page and the canvas name the same ones.
test('the lettering: only the faces in use, with their licences, light enough, one list for page and canvas', () => {
  const files = fs.readdirSync(path.join(ROOT, 'fonts')).sort();
  assert.deepEqual(files, ['alegreya-700.woff2', 'alegreya-OFL.txt', 'alegreya-sans-400.woff2', 'alegreya-sans-700.woff2', 'alegreya-sans-OFL.txt']);
  const bytes = files.filter((f) => f.endsWith('.woff2')).reduce((n, f) => n + fs.statSync(path.join(ROOT, 'fonts', f)).size, 0);
  assert.ok(bytes <= 66 * 1024, `the fonts weigh ${bytes} bytes`);
  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const f of files.filter((n) => n.endsWith('.woff2'))) {
    assert.ok(css.includes(`url("fonts/${f}")`), `${f} is used`);
    assert.ok(html.includes(`href="fonts/${f}" as="font"`), `${f} is asked for early`);
  }
  const { FACES } = require('./helpers/load').loadGame().CL.settings;
  assert.equal(css.match(/--ui-display:([^;]+);/)[1], FACES.title);
  assert.equal(css.match(/--ui-reading:([^;]+);/)[1], FACES.reading);
  assert.doesNotMatch(css.replace(/--ui-(display|reading):[^;]+;/g, ''), /Georgia|system-ui|Pixelify/, 'no other face is named');
});
