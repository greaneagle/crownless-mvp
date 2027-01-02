#!/usr/bin/env node
// P17-31: the painted studies (art/vectors/) at the detail a portrait can show. The largest portrait is 120 px
// at three device pixels each: about half a study's own size. Each shape keeps its colour, its place and its
// order; its outline is written with the fewest straight steps that stay within TOLERANCE of the traced one, on a
// grid of GRID, and a speck smaller than SPECK across is left out. Outlines used as clips and masks (`silhouette`,
// `mask`, `spriteSilhouette`) are not touched, nor is any number the painter reads.
// reference/hero is drawn for its short hair only, through a clip (js/art/portrait/hair.js, SHORT_HAIR): its shapes
// wholly outside that clip never showed, and go.
//
// It always starts from the full studies in git (SOURCE), never from its own result, so it can run again:
//   node scripts/lighten-vectors.js            (writes art/vectors; then node scripts/make-vector-index.js)
//   node scripts/lighten-vectors.js --check    (fails if a record is not what this makes)
//   node scripts/lighten-vectors.js --out DIR [--tolerance n --grid n --speck n]   (to compare settings)
// A new study: commit its full trace first, add it to FROM with that commit, then run this.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SOURCE = 'f15fb59'; // 9.26.0: the last commit with every study at full detail
// 'group/id' → the commit with its full trace, for studies added later.
const FROM = Object.fromEntries([
  ...['woman', 'roundWoman', 'taperedWoman', 'squareWoman', 'longWoman', 'chiseledWoman', 'scout', 'elder', 'roundElder'].map((id) => [`faces/${id}`, 'd64427a']), // P17-40
  ...['bob', 'over-shoulder', 'low-knot', 'wrapped-braid'].map((id) => [`hair/${id}`, 'd64427a']),
]);
const DEFAULTS = { tolerance: 0.35, grid: 0.5, speck: 1.5 }; // native px of a study

const COUNT = { m: 2, l: 2, h: 1, v: 1, q: 4, c: 6, s: 4, t: 2, z: 0 };
const TOKEN = /[a-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi;

/** A path's shapes, each a list of points close enough together to stand for its curves. */
function shapes(d) {
  const tokens = d.match(TOKEN) || [];
  const out = [];
  let pts = null;
  let [x, y, sx, sy] = [0, 0, 0, 0];
  let cmd = '';
  let ctrl = null; // the last curve's second handle, for s and t
  const curve = (p) => {
    // Steps of about a pixel along the handles' length.
    let len = 0;
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const n = Math.max(2, Math.min(48, Math.ceil(len)));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      const w = p.length === 3 ? [u * u, 2 * u * t, t * t] : [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
      pts.push([0, 1].map((a) => p.reduce((s, q, i) => s + w[i] * q[a], 0)));
    }
  };
  for (let i = 0; i < tokens.length; ) {
    if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
    const low = cmd.toLowerCase();
    if (!(low in COUNT)) throw new Error(`a path command this tool does not know: ${cmd}`);
    if (low === 'z') {
      [x, y, ctrl] = [sx, sy, null];
      pts = null;
      continue;
    }
    const v = tokens.slice(i, i + COUNT[low]).map(Number);
    i += COUNT[low];
    if (v.length < COUNT[low] || v.some(Number.isNaN)) throw new Error('a path cut short');
    const rel = cmd === low;
    if (low === 'h') v.push(rel ? 0 : y);
    if (low === 'v') v.unshift(rel ? 0 : x);
    const p = [];
    for (let k = 0; k < v.length; k += 2) p.push(rel ? [x + v[k], y + v[k + 1]] : [v[k], v[k + 1]]);
    if (low === 'm') {
      pts = [p[0]];
      out.push(pts);
      [sx, sy] = p[0];
      cmd = rel ? 'l' : 'L';
    } else {
      if (!pts) {
        pts = [[x, y]]; // drawing on after a z starts where the shape closed
        out.push(pts);
      }
      if (low === 's') p.unshift(ctrl ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y]);
      if (low === 't') p.unshift(ctrl ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y]);
      if (p.length === 1) pts.push(p[0]);
      else curve([[x, y], ...p]);
      ctrl = p.length > 1 ? p.at(-2) : null;
    }
    [x, y] = p.at(-1);
  }
  return out;
}

/** The fewest of `pts` whose straight lines pass within `tol` of all the others (Douglas–Peucker), the ends kept. */
function fewest(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const [ax, ay] = pts[a];
    const [dx, dy] = [pts[b][0] - ax, pts[b][1] - ay];
    const len = dx * dx + dy * dy;
    let far = tol * tol;
    let at = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = [pts[i][0] - ax, pts[i][1] - ay];
      const t = len ? Math.max(0, Math.min(1, (px * dx + py * dy) / len)) : 0;
      const e = (px - t * dx) ** 2 + (py - t * dy) ** 2;
      if (e > far) [far, at] = [e, i];
    }
    if (at) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

const boxOf = (pts) => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const text = (n) => String(Math.round(n * 100) / 100).replace(/^(-?)0\./, '$1.');

/** A shape as one closed run of steps on the grid, or '' when nothing of it is left. */
function write(pts, o) {
  const box = boxOf(pts);
  if (Math.max(box[2] - box[0], box[3] - box[1]) < o.speck) return '';
  // Split the ring at its first point and the one farthest from it, so both halves have ends to keep.
  const ring = [...pts];
  if (Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) > 1e-6) ring.push(ring[0]);
  let half = 0;
  let far = -1;
  ring.forEach(([x, y], i) => {
    const e = (x - ring[0][0]) ** 2 + (y - ring[0][1]) ** 2;
    if (e > far) [far, half] = [e, i];
  });
  const line = [...fewest(ring.slice(0, half + 1), o.tolerance), ...fewest(ring.slice(half), o.tolerance).slice(1, -1)];
  const grid = [];
  for (const p of line) {
    const q = p.map((v) => Math.round(v / o.grid));
    if (!grid.length || q[0] !== grid.at(-1)[0] || q[1] !== grid.at(-1)[1]) grid.push(q);
  }
  while (grid.length > 1 && grid[0][0] === grid.at(-1)[0] && grid[0][1] === grid.at(-1)[1]) grid.pop();
  if (grid.length < 2) return '';
  let out = '';
  let tail = '';
  const put = (n) => {
    const s = text(n * o.grid);
    // A minus, or a point after a number that has one, parts two numbers by itself.
    out += tail && !(s[0] === '-' || (s[0] === '.' && tail.includes('.'))) ? ` ${s}` : s;
    tail = s;
  };
  out += 'M';
  put(grid[0][0]);
  put(grid[0][1]);
  out += 'l';
  tail = '';
  for (let i = 1; i < grid.length; i++) {
    put(grid[i][0] - grid[i - 1][0]);
    put(grid[i][1] - grid[i - 1][1]);
  }
  return `${out}z`;
}

/** A record, lightened: `seen(box)` says whether a shape there can show at all. */
function lighten(record, o = DEFAULTS, seen = () => true) {
  const list = (l) => l.map(([color, d]) => [color, shapes(d).filter((s) => s.length > 1 && seen(boxOf(s))).map((s) => write(s, o)).join('')]).filter(([, d]) => d);
  const out = { ...record };
  for (const k of ['eyes', 'lips', 'underpaint', 'layers']) if (record[k]) out[k] = list(record[k]);
  return out;
}

/** What the short hair's clip lets through (js/art/portrait/hair.js), as a test of a shape's box. */
function shortHair() {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'art', 'portrait', 'hair.js'), 'utf8');
  const clip = shapes(/SHORT_HAIR = '([^']+)'/.exec(src)[1])[0];
  const inside = (x, y) => {
    let n = false;
    for (let i = 0, j = clip.length - 1; i < clip.length; j = i++) {
      const [[ax, ay], [bx, by]] = [clip[i], clip[j]];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) n = !n;
    }
    return n;
  };
  const MARGIN = 3; // more than half the widest stroke (1.9)
  return ([x0, y0, x1, y1]) => {
    const b = [x0 - MARGIN, y0 - MARGIN, x1 + MARGIN, y1 + MARGIN];
    if (clip.some(([x, y]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])) return true;
    // No point of the clip's edge in the box (its points are a pixel apart, but for its few straight sides): walk those too.
    for (let i = 0, j = clip.length - 1; i < clip.length; j = i++) {
      const n = Math.ceil(Math.hypot(clip[i][0] - clip[j][0], clip[i][1] - clip[j][1]));
      for (let k = 1; k < n; k++) {
        const x = clip[j][0] + ((clip[i][0] - clip[j][0]) * k) / n;
        const y = clip[j][1] + ((clip[i][1] - clip[j][1]) * k) / n;
        if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return true;
      }
    }
    return inside((x0 + x1) / 2, (y0 + y1) / 2);
  };
}

function original(file) {
  const id = file.replace(/^art\/vectors\/|\.json$/g, '');
  return JSON.parse(execFileSync('git', ['show', `${FROM[id] || SOURCE}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 }));
}
function files() {
  const base = path.join(ROOT, 'art', 'vectors');
  return fs.readdirSync(base).sort().flatMap((g) => (fs.statSync(path.join(base, g)).isDirectory() ? fs.readdirSync(path.join(base, g)).filter((f) => f.endsWith('.json')).sort().map((f) => `art/vectors/${g}/${f}`) : []));
}

function main(argv) {
  const value = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : undefined);
  const o = { ...DEFAULTS };
  for (const k of Object.keys(o)) if (value(`--${k}`) !== undefined) o[k] = Number(value(`--${k}`));
  const out = value('--out');
  const hair = shortHair();
  let [before, after, stale] = [0, 0, 0];
  for (const f of files()) {
    const full = original(f);
    const now = `${JSON.stringify(lighten(full, o, f.endsWith('reference/hero.json') ? hair : undefined))}\n`;
    before += JSON.stringify(full).length;
    after += now.length;
    if (argv.includes('--check')) {
      if (fs.readFileSync(path.join(ROOT, f), 'utf8') !== now) {
        console.error(`${f} is not what scripts/lighten-vectors.js makes`);
        stale++;
      }
      continue;
    }
    const to = path.join(out ? path.resolve(out) : ROOT, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, now);
  }
  console.log(`${(before / 1e6).toFixed(1)} MB of full studies → ${(after / 1e6).toFixed(1)} MB`);
  if (stale) process.exit(1);
}

module.exports = { shapes, fewest, lighten, DEFAULTS };
if (require.main === module) main(process.argv.slice(2));
