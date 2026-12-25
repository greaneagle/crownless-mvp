// P16-00: the exact battle references for Phase 16 (D-P16c). Seeded battles fought with a fixed dt and no
// input, every frame's state (each fighter's position, HP, morale, target, threat clock, guard, swing and
// its hits, cooldown, AI timer, hold point; each arrow; the kills) and the count of Math.random calls hashed
// into a running SHA-256. A checkpoint every 60 frames, so a later task (P16-04's spatial queries above
// all) finds the first window where its battle differs. Kept apart from the golden fixtures, which stay
// unchanged (tests/fixtures/golden/); this one is tests/fixtures/p16/trace.json.
//   node scripts/p16-trace.js            compare with the recorded trace (prints the first difference)
//   node scripts/p16-trace.js --write    record it (only on purpose, from unchanged gameplay code)
//   node scripts/p16-trace.js --write-more   the same, for P16-04's six (combat-trace.json)
//   node scripts/p16-trace.js --frames <scenario> <from> <to>   print those frames' fighters, to diagnose
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, mulberry } = require('../tests/helpers/load');

const FILE = path.join(__dirname, '..', 'tests', 'fixtures', 'p16', 'trace.json');
const DT = 1 / 60;
const EVERY = 60;
/** The scenarios: Debug → Performance's battles as Node can fight them (the benchmark's grown open field). */
const SCENARIOS = {
  'mixed-40': { size: 40, frames: 1800, seed: 1640 },
  'mixed-200': { size: 200, frames: 2400, seed: 16200 },
  'archers-100': { size: 100, frames: 1800, seed: 16100, scenario: 'archers' },
  'siege-60': { size: 60, frames: 1800, seed: 1660, siege: true },
};
/**
 * P16-04: six more battles for the searches the four above reach less: horse against squares, the wagon's
 * escort, changing formations and orders, a land's Small field, uneven frames, and a hero who moves,
 * strikes, guards and can fall. Recorded from 9.5.0's code before P16-04 (combat-trace.json).
 */
const MORE_FILE = path.join(__dirname, '..', 'tests', 'fixtures', 'p16', 'combat-trace.json');
const MORE = {
  'cavalry-100': { size: 100, frames: 900, seed: 16401, scenario: 'cavalry', orders: 'charge' },
  'squares-80': { size: 80, frames: 1500, seed: 16402, scenario: 'cavalry', orders: 'charge', drill: ['square', 'wall', 'wedge', 'line'] },
  'escort-60': { size: 60, frames: 1200, seed: 16403, wagon: true },
  'small-land-40': { size: 40, frames: 1200, seed: 16404, land: [110.5, 95, 0], small: true, uneven: true },
  'hero-60': { size: 60, frames: 1200, seed: 16405, orders: 'charge', play: true },
  'siege-play-40': { size: 40, frames: 1200, seed: 16406, siege: true, play: true, uneven: true },
};
const DTS = [1 / 60, 1 / 30, 1 / 144, 1 / 50, 0.05];
const FACE = { up: 1, down: 2, left: 3, right: 4 };

/** One scenario's game, set up as Debug → Performance does (God mode, the company following). */
function setup(name) {
  const sc = SCENARIOS[name] || MORE[name] || JSON.parse(name);
  const base = mulberry(sc.seed);
  const rng = { calls: 0 };
  const random = () => {
    rng.calls++;
    return base();
  };
  const { CL } = loadGame({ seed: sc.seed, random });
  CL.combat.setActiveCap(sc.size);
  const def = CL.debugTools.benchDef(sc.size, sc.siege ? { scenario: 'siege' } : { scenario: sc.scenario || 'mixed' });
  if (sc.wagon) def.objective = 'wagon';
  if (sc.land) def.mapDef = CL.arena.fromSite(CL.site.at(...sc.land), 5, sc.size, { small: Boolean(sc.small) });
  CL.combat.startBattle(def);
  const g = CL.game;
  g.godMode = !sc.play;
  g.hold = {};
  g.joystick = { x: 0, y: 0 };
  // The company follows the hero (Debug → Performance); in the siege it charges, so the walls are fought over.
  for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = sc.orders || (sc.siege ? 'charge' : 'follow');
  return { CL, g, rng, sc };
}

/** P16-04: the scripted player: orders and formations that change, and a hero who moves, strikes and guards. */
function act(CL, g, sc, frame) {
  if (sc.drill && frame % 200 === 20) {
    const k = Math.floor(frame / 200);
    CL.formations.set(g, sc.drill[k % sc.drill.length], true, 'infantry');
    for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = ['hold', 'charge', 'follow'][k % 3];
  }
  if (sc.play) {
    const a = Math.floor(frame / 45) * 1.7;
    g.joystick = { x: 0.6 + 0.4 * Math.cos(a), y: Math.sin(a) };
    if (frame % 25 === 0) CL.combat.queueAttack();
    g.blockHeld = frame % 200 > 150;
  }
}

/** One fighter's numbers, in a fixed order (NaN and undefined as -1). */
function unitRow(u) {
  const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : -1);
  return [
    n(u.id),
    n(u.x),
    n(u.y),
    n(u.hp),
    n(u.morale),
    (u.alive ? 1 : 0) + (u.guard ? 2 : 0) + (u.routing ? 4 : 0) + (u.ground ? 8 : 0),
    n(u.target?.id),
    n(u.threatSince),
    n(u.attackCooldown),
    u.swing ? n(u.swing.t) : -2,
    u.swing ? u.swing.hit?.length ?? 0 : -2,
    FACE[u.face] || 0,
    n(u.aiTimer),
    n(u.holdX),
    n(u.holdY),
    n(u.guardBrokenUntil),
  ];
}

/**
 * Fight a scenario; returns its checkpoints, final digest and a summary. `watch(frame, g)` sees every frame;
 * `profile` turns Debug → Performance's stage marks on (they must change nothing).
 */
function trace(name, watch = null, { profile = false } = {}) {
  const { CL, g, rng, sc } = setup(name);
  if (profile) CL.perf.prof.on = true;
  const h = crypto.createHash('sha256');
  const checkpoints = [];
  let frame = 0;
  for (; frame < sc.frames && g.mode === 'battle'; frame++) {
    act(CL, g, sc, frame);
    CL.combat.update(sc.uneven ? DTS[(frame * 7) % DTS.length] : DT);
    const nums = [frame, rng.calls, g.kills || 0, g.arrows.length];
    if (g.wagon) nums.push(g.wagon.hp, g.wagon.x, g.wagon.y);
    for (const u of [g.hero, ...g.allies, ...g.enemies]) if (u) nums.push(...unitRow(u));
    for (const a of g.arrows) nums.push(a.x, a.y);
    h.update(new Uint8Array(Float64Array.from(nums).buffer));
    watch?.(frame, g, rng.calls);
    if ((frame + 1) % EVERY === 0) checkpoints.push(h.copy().digest('hex').slice(0, 16));
  }
  const alive = (l) => l.filter((u) => u.alive).length;
  return { frames: frame, digest: h.digest('hex'), checkpoints, summary: { mode: g.mode, kills: g.kills || 0, allies: alive(g.allies), enemies: alive(g.enemies), fallen: [...g.allies, ...g.enemies].filter((u) => !u.alive).length, arrows: g.arrows.length, rngCalls: rng.calls } };
}

const all = (list = SCENARIOS) => Object.fromEntries(Object.keys(list).map((k) => [k, trace(k)]));
const recorded = (file = FILE) => JSON.parse(fs.readFileSync(file, 'utf8'));

/** The first difference between a fresh trace and the recorded one, or null. */
function compare(name, fresh = trace(name), want = recorded(MORE[name] ? MORE_FILE : FILE).scenarios[name]) {
  if (fresh.digest === want.digest) return null;
  const i = fresh.checkpoints.findIndex((c, k) => c !== want.checkpoints[k]);
  return { scenario: name, window: i < 0 ? 'after the last checkpoint' : `frames ${i * EVERY} to ${i * EVERY + EVERY - 1}`, fresh: fresh.summary, recorded: want.summary };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--frames') {
    const [, name, from, to] = args;
    trace(name, (f, g, calls) => {
      if (f < Number(from) || f > Number(to)) return;
      console.log(`frame ${f} · rng ${calls} · kills ${g.kills || 0}`);
      for (const u of [g.hero, ...g.allies, ...g.enemies]) if (u?.alive) console.log(`  ${unitRow(u).map((x) => (Number.isInteger(x) ? x : x.toFixed(3))).join(' ')}`);
    });
  } else if (args.includes('--write-more')) {
    const scenarios = all(MORE);
    fs.writeFileSync(MORE_FILE, `${JSON.stringify({ recorded: 'P16-04, from the code before it (9.5.0), scripts/p16-trace.js --write-more', dts: DTS, every: EVERY, scenarios }, null, 1)}\n`);
    for (const [k, v] of Object.entries(scenarios)) console.log(k, v.frames, 'frames', v.digest.slice(0, 16), JSON.stringify(v.summary));
  } else if (args.includes('--write')) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    const scenarios = all();
    fs.writeFileSync(FILE, `${JSON.stringify({ recorded: 'P16-00 (9.2.2 gameplay), scripts/p16-trace.js --write', dt: DT, every: EVERY, scenarios }, null, 1)}\n`);
    for (const [k, v] of Object.entries(scenarios)) console.log(k, v.frames, 'frames', v.digest.slice(0, 16), JSON.stringify(v.summary));
  } else {
    let bad = 0;
    for (const k of [...Object.keys(SCENARIOS), ...Object.keys(MORE)]) {
      const d = compare(k);
      if (d) bad++;
      console.log(d ? `DIFFERS ${JSON.stringify(d)}` : `same ${k}`);
    }
    process.exitCode = bad ? 1 : 0;
  }
}

module.exports = { SCENARIOS, MORE, MORE_FILE, setup, act, DT, DTS, unitRow, trace, compare, recorded, FILE };
