// P17-32: the published site holds the game and nothing else, and everything the page asks for is in it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { list, make } = require('../scripts/make-site');
const { loadGame } = require('./helpers/load');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

/** A site in a folder of its own, deleted afterwards. */
function site(t, options) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'crownless-site-')), 'site');
  t.after(() => fs.rmSync(path.dirname(out), { recursive: true, force: true }));
  return { out, ...make(out, options) };
}

test('every file the page, its styles, its manifest and its faces ask for is on the list', () => {
  const have = new Set(list());
  const html = read('index.html');
  const asked = [
    ...[...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]),
    ...[...read('style.css').matchAll(/url\(["']?([^"')]+)/g)].map((m) => m[1]),
    ...JSON.parse(read('manifest.webmanifest')).icons.map((i) => i.src),
  ].filter((u) => !u.startsWith('data:'));
  assert.ok(asked.length > 100);
  // What a script loads by name (the graphics viewer, js/main.js).
  const scripts = [...have].filter((f) => f.endsWith('.js'));
  asked.push(...scripts.flatMap((f) => [...read(f).matchAll(/['"`]((?:js|data|art|fonts|icons)\/[\w./-]+\.\w+)['"`]/g)].map((m) => m[1])));
  assert.ok(asked.includes('js/gfx/viewer.css'));
  assert.deepEqual(asked.filter((u) => !have.has(u)), []);
  const { CL } = loadGame();
  const index = CL.gfx?.vectorIndex || {};
  const faces = Object.entries(index).flatMap(([g, ids]) => Object.keys(ids).map((id) => `art/vectors/${g}/${id}.json`));
  assert.ok(faces.length > 60);
  assert.deepEqual(faces.filter((f) => !have.has(f)), []);
  // The other way: a script that no page loads has no business there.
  assert.deepEqual(scripts.filter((f) => !asked.includes(f) && !f.startsWith('js/gfx/')), []); // js/gfx: the art gallery, loaded by js/debug.js
});

test('no plan, note, test or tool is in the site', (t) => {
  const { out } = site(t);
  const files = fs.readdirSync(out, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => fs.statSync(path.join(out, f)).isFile());
  assert.deepEqual(files.filter((f) => !/^(index\.html|style\.css|manifest\.webmanifest|sw\.js|(js|data)\/.+\.js|js\/gfx\/viewer\.css|art\/vectors\/.+\.json|fonts\/.+\.(woff2|txt)|icons\/.+\.png)$/.test(f)), []);
  assert.equal(files.length, list().length + 1);
});

test('the worker knows each file by its content, and any change makes another version', (t) => {
  const a = site(t);
  const b = site(t, { edit: (f, bytes) => (f === 'js/party.js' ? Buffer.concat([bytes, Buffer.from('\n')]) : bytes) });
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.core['js/party.js'], b.core['js/party.js']);
  assert.equal(a.core['js/ui.js'], b.core['js/ui.js']);
  assert.deepEqual(a.faces, b.faces);
  const page = fs.readFileSync(path.join(a.out, 'index.html'));
  assert.equal(createHash('sha256').update(page).digest('hex'), a.core['index.html']);
  assert.match(String(page), new RegExp(`<meta name="crownless-site" content="${a.id}">`));
  assert.doesNotMatch(fs.readFileSync(path.join(a.out, 'sw.js'), 'utf8'), /__SITE__/);
  // The repository's own page has no mark, so a local server never keeps old files.
  assert.doesNotMatch(read('index.html'), /crownless-site/);
});

test('a shared link has a description, and a picture once the address is known', (t) => {
  assert.match(read('index.html'), /<meta name="description" content="[^"]{50,200}">/);
  const { out } = site(t, { url: 'https://example.test/game' });
  const page = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.match(page, /og:image" content="https:\/\/example\.test\/game\/icons\/icon-512\.png"/);
});

test('a folder that is not a made site is never emptied', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crownless-site-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'mine.txt'), 'mine');
  assert.throws(() => make(dir), /left alone/);
  assert.ok(fs.existsSync(path.join(dir, 'mine.txt')));
});

test('the worker touches its own cache only', () => {
  const sw = read('scripts/site/sw.js');
  assert.doesNotMatch(sw, /caches\.(delete|keys)|indexedDB\.|localStorage\./);
});

test('the workflow publishes the made folder', () => {
  const yml = read('.github/workflows/deploy.yml');
  assert.match(yml, /node scripts\/make-site\.js _site/);
  assert.match(yml, /path: _site\n/);
  assert.doesNotMatch(yml, /path: \.\n/);
});
