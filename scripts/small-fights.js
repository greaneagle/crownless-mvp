// P17-07: small fights, measured. Each fight is fought by a visible-input pilot (tests/helpers/pilots.js)
// and, from the same seeded game, simulated, as scripts/parity.js does. It reports what a player feels in a
// fight of a few men a side: the walk before the first blow, how long the sides are in contact, how many
// fall, what the hero did, and how far a fought fight is over the stated odds (B-01 aims for 5 to 15).
//   node scripts/small-fights.js [seeds=40] [--pilot masher|timer|turtle|passive] [--only 5v5,8v8] [--preset balanced|defensive|aggressive] [--land]
//                                [--small] [--set id=value ...] [--workers 5] [--json]
//   --set    a Debug tuning entry for this run (js/tuning.js), to try one number at a time
//   --land   each seed on the field of another spot on the map; --small: the one-screen fields
//   CL_ROOT  another checkout's game (its own rules), measured by this script
const path = require('node:path');
const { fork } = require('node:child_process');
const parity = require('./parity');
const { fly } = require(path.join(process.env.CL_ROOT || path.join(__dirname, '..'), 'tests/helpers/pilots'));

/** Even fights by size (the hero counts), then the shapes that could go wrong. */
const FIGHTS = [
  { id: '3v3', company: ['levy', 'hunter'], enemy: { looter: 3 } },
  { id: '5v5', company: ['levy', 'levy', 'footman', 'hunter'], enemy: { looter: 3, reaver: 2 } },
  { id: '8v8', company: ['footman', 'footman', 'levy', 'levy', 'levy', 'hunter', 'hunter'], enemy: { looter: 4, reaver: 4 } },
  { id: '12v12', company: ['footman', 'footman', 'footman', 'spearman', 'spearman', 'levy', 'levy', 'levy', 'hunter', 'hunter', 'hunter'], enemy: { looter: 5, reaver: 5, mercenary: 2 } },
  { id: '20v20', company: [...Array(6).fill('footman'), ...Array(8).fill('levy'), ...Array(5).fill('hunter')], enemy: { looter: 10, reaver: 10 } },
  { id: '5v7', company: ['levy', 'levy', 'levy', 'hunter'], enemy: { looter: 4, reaver: 3 } }, // hard: the odds about even
  { id: '8v12', company: ['footman', 'footman', 'levy', 'levy', 'levy', 'hunter', 'hunter'], enemy: { looter: 6, reaver: 6 } },
  { id: '7v4', company: ['levy', 'levy', 'levy', 'footman', 'hunter', 'hunter'], enemy: { looter: 4 } }, // the review's (PT-10)
  { id: 'alone', company: [], enemy: { looter: 2 } },
  { id: 'archers', company: ['hunter', 'hunter', 'hunter', 'hunter'], enemy: { looter: 3, reaver: 2 } },
  { id: 'riders', company: ['rider', 'rider', 'levy'], enemy: { reaver: 5 } },
];

/** One seed of one fight, fought and simulated. */
function one(fight, i, o) {
  const seed = parity.spread(i);
  const tweak = (CL) => {
    for (const [id, v] of o.set) if (!CL.tuning.set(id, v)) throw new Error(`No such tuning value: ${id}=${v}`);
  };
  const how = { land: o.land, index: i - 1, small: o.small };
  const CL = parity.setup(fight, seed, tweak, how);
  const before = CL.campaign.roster.length;
  CL.parties.attack(CL.prep.plan(o.preset, CL.arena.forEncounter(CL.parties.current().def)));
  const g = CL.game;
  const foes = g.enemies.length + g.enemyReserve.length;
  const r = fly(CL, o.pilot);
  const t = CL.report.timing(g, true);
  const rep = g.report?.hero || {};
  const sim = parity.simulate(parity.setup(fight, seed, tweak, how));
  const c = CL.campaign;
  return {
    win: Boolean(r.win), ended: Boolean(r.ended), seconds: r.seconds, walk: t.firstContact ?? r.seconds,
    contact: r.seconds - (t.firstContact ?? r.seconds), decisive: t.decisive ?? r.seconds,
    lost: before - c.roster.length + c.roster.filter((s) => s.woundedUntil !== null).length,
    heroDown: !g.hero.alive, felled: rep.felled || 0, foes, swings: rep.swings || 0, blocks: rep.blocks || 0,
    odds: sim.odds, simWin: sim.win, simLost: sim.fallen,
  };
}

const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];

function summary(fight, rows) {
  const of = (k) => rows.map((r) => r[k]);
  const pct = (k) => 100 * mean(rows.map((r) => (r[k] ? 1 : 0)));
  return {
    fight: fight.id, walk: at(of('walk'), 0.5), contact: at(of('contact'), 0.5), p10: at(of('contact'), 0.1), p90: at(of('contact'), 0.9),
    odds: 100 * rows[0].odds, won: pct('win'), over: pct('win') - 100 * rows[0].odds, lost: mean(of('lost')), simLost: mean(of('simLost')),
    felled: (100 * rows.reduce((n, r) => n + r.felled, 0)) / rows.reduce((n, r) => n + r.foes, 0), heroDown: pct('heroDown'), swings: mean(of('swings')), blocks: mean(of('blocks')),
    unfinished: rows.filter((r) => !r.ended).length,
  };
}

function options(argv) {
  const opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);
  const set = argv.flatMap((a, i) => (a === '--set' ? [argv[i + 1]] : [])).map((s) => {
    const [id, v] = s.split('=');
    return [id, v === 'true' ? true : v === 'false' ? false : Number(v)];
  });
  const only = opt('--only')?.split(',') ?? null;
  return { seeds: Number(argv.find((a, i) => /^\d+$/.test(a) && !argv[i - 1]?.startsWith('--')) ?? 40), pilot: opt('--pilot') ?? 'masher', preset: opt('--preset') ?? 'balanced', only, land: argv.includes('--land'), small: argv.includes('--small'), set, workers: Number(opt('--workers') ?? 5), json: argv.includes('--json') };
}

/** All the fights, each seed a job of its own, shared among the workers. */
async function run(o) {
  const fights = FIGHTS.filter((f) => !o.only || o.only.includes(f.id));
  const jobs = fights.flatMap((f) => Array.from({ length: o.seeds }, (_, i) => [f.id, i + 1])).reverse();
  const got = Object.fromEntries(fights.map((f) => [f.id, []]));
  await Promise.all(Array.from({ length: o.workers }, () => new Promise((done, fail) => {
    const w = fork(__filename, ['--worker', JSON.stringify(o)]);
    const next = () => (jobs.length ? w.send(jobs.pop()) : w.disconnect());
    w.on('message', ([id, i, row]) => {
      got[id][i - 1] = row;
      next();
    });
    w.on('exit', (code) => (code ? fail(new Error(`A worker stopped: ${code}`)) : done(null)));
    next();
  })));
  return fights.map((f) => summary(f, got[f.id]));
}

function print(o, rows) {
  console.log(`Small fights, ${o.pilot}, ${o.preset}, ${o.seeds} seeds each${o.land ? ', on the land' : ''}${o.small ? ', Small fields' : ''}${o.set.length ? `, ${o.set.map((s) => s.join('=')).join(' ')}` : ''}`);
  console.log('fight     walk  contact (p10–p90)   odds  won  over   lost  sim   hero: felled%  down%  swings  blocks');
  for (const r of rows) {
    const f = (n, w, d = 0) => n.toFixed(d).padStart(w);
    const time = `${r.fight.padEnd(8)}${f(r.walk, 6, 1)}${f(r.contact, 9, 1)} (${f(r.p10, 0, 0)}–${f(r.p90, 0, 0)})`;
    console.log(`${time.padEnd(38)}${f(r.odds, 4)}${f(r.won, 5)}${f(r.over, 6)}${f(r.lost, 7, 1)}${f(r.simLost, 5, 1)}${f(r.felled, 16)}${f(r.heroDown, 7)}${f(r.swings, 8)}${f(r.blocks, 8, 1)}${r.unfinished ? `  ${r.unfinished} UNFINISHED` : ''}`);
  }
}

if (process.argv[2] === '--worker') {
  const o = JSON.parse(process.argv[3]);
  process.on('message', ([id, i]) => process.send([id, i, one(FIGHTS.find((f) => f.id === id), i, o)]));
} else if (require.main === module) {
  const o = options(process.argv.slice(2));
  run(o).then((rows) => (o.json ? console.log(JSON.stringify({ options: o, rows }, null, 2)) : print(o, rows)));
}

module.exports = { FIGHTS, run, one, summary, options };
