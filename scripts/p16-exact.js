// P16-T: this checkout's game against an older one's, exactly (D-P16c): random battles and weeks on the map
// that no recorded reference holds, each played once by each build from the same seeds, every frame hashed
// (scripts/p16-trace.js and p16-map-trace.js do the playing, always this checkout's; only the game differs).
//   node scripts/p16-exact.js <older checkout> [--battles 96] [--maps 12] [--workers 4]
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const { execFile } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const pick = (list, k) => list[k % list.length];
const LANDS = [null, null, [160, 20, 0], [70, 80, 0], [110.5, 95, 0], [105, 72.5, Math.PI / 2]];

/** Battle `k`: size, arms, orders, formations, land, wagon, siege, uneven frames and a fighting hero, all in turn. */
function battle(k) {
  const siege = k % 9 === 4;
  return {
    size: pick([20, 40, 60, 100, 150, 200], k),
    frames: 700,
    seed: 160000 + k * 41,
    scenario: pick(['mixed', 'archers', 'cavalry'], Math.floor(k / 2)),
    siege,
    orders: pick(['charge', 'follow', 'hold'], Math.floor(k / 3)),
    drill: k % 2 && !siege ? ['wall', 'wedge', 'square', 'column', 'line'] : undefined,
    wagon: k % 5 === 3 && !siege,
    land: (!siege && pick(LANDS, k * 5 + 1)) || undefined,
    small: k % 4 === 1,
    play: k % 3 === 1,
    uneven: k % 2 === 0,
  };
}
const map = (k) => ({ parties: pick([10, 40, 80, 140], k), seed: 52000 + k * 97, armies: k % 2 === 1 });

/** This checkout's `script`, playing the game in `root`. */
function playing(script, root) {
  const file = path.join(__dirname, script);
  const m = new Module(file, null);
  m.filename = file;
  const load = m.require.bind(m);
  m.require = (id) => (id.includes('helpers/load') ? require(path.join(root, 'tests/helpers/load.js')) : load(id));
  m._compile(fs.readFileSync(file, 'utf8'), file);
  return m.exports;
}

function child(root, kind, from, step, to) {
  const T = playing(kind === 'battle' ? 'p16-trace.js' : 'p16-map-trace.js', root);
  for (let k = from; k < to; k += step) {
    let r;
    if (kind === 'battle') r = T.trace(JSON.stringify(battle(k)));
    else {
      T.SCENARIOS[`week-${k}`] = map(k);
      r = T.trace(`week-${k}`, 7);
    }
    console.log(JSON.stringify({ k, digest: r.digest, frames: r.frames, summary: r.summary }));
  }
}

async function main() {
  const args = process.argv.slice(2);
  const num = (name, or) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : or);
  const old = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : null;
  if (!old) throw new Error('Give the older checkout: node scripts/p16-exact.js <folder>');
  const workers = num('--workers', 4);
  const play = (root, kind, count) =>
    Promise.all(
      Array.from({ length: workers }, (_, i) =>
        new Promise((ok, no) => execFile(process.execPath, [__filename, '--child', root, kind, i, workers, count], { maxBuffer: 1e8 }, (e, out) => (e ? no(e) : ok(out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)))))),
      ),
    ).then((parts) => parts.flat().sort((a, b) => a.k - b.k));
  for (const [kind, count] of [['battle', num('--battles', 96)], ['map', num('--maps', 12)]]) {
    const [a, b] = await Promise.all([play(old, kind, count), play(ROOT, kind, count)]);
    const differ = a.filter((r, i) => r.digest !== b[i]?.digest);
    for (const r of differ) console.log(`DIFFERS ${kind} ${r.k}: ${JSON.stringify(kind === 'battle' ? battle(r.k) : map(r.k))}`);
    if (differ.length || a.length !== count || b.length !== count) process.exitCode = 1;
    const sum = (f) => a.reduce((n, r) => n + (f(r) || 0), 0);
    console.log(`${kind}: ${count - differ.length} of ${count} the same; ${kind === 'battle' ? `${sum((r) => r.frames)} frames, ${sum((r) => r.summary.fallen)} fallen` : `${sum((r) => r.summary.contacts)} contacts, ${sum((r) => r.summary.chases)} chases`}`);
  }
}

if (process.argv[2] === '--child') {
  const [root, kind, from, step, to] = process.argv.slice(3);
  child(root, kind, Number(from), Number(step), Number(to));
} else
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
