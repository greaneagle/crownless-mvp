// Fought versus auto-resolved (H-01; the V2-T2 measurement, design SC-37): the same encounters, each
// fought in person by the campaign bot's hero and, from the same seeded game, auto-resolved through
// the game's own Simulate path. Reports the stated odds, each way's win rate and soldiers lost, and
// the gap. B-01's target is fought battles 5–15 points over the stated odds.
//   node scripts/parity.js [seeds=40] [--preset balanced|defensive|aggressive] [--pilot masher|timer] [--big] [--map <id>] [--json]
//   P15-00: `--map <id>` fights every scenario on that battle map (forest_wilds, river_ford, …) instead of the ground's.
//   P15-02: `--land` fights each seed at a different spot on the map, on the field built from the land there,
//   the spots taken in turn from open country, forest, river, hills and marsh (the sample of generated fields).
//   P15-T: `--small` fights on the one-screen fields ("Battlefield: Small").
//
// Seeds are spread with a hash: consecutive seeds fed straight to mulberry32 correlate their first
// draws, which skewed the V2-T2 scratch runs. Each run is its own game (tests/helpers/load.js gives
// every game its own seeded Math), so results don't depend on what ran before.
const path = require('node:path');
const ROOT = process.env.CL_ROOT || path.join(__dirname, '..');
const { loadGame } = require(path.join(ROOT, 'tests/helpers/load'));
const { headlessUi } = require(path.join(ROOT, 'tests/helpers/campaign-bot'));
const { fly } = require(path.join(ROOT, 'tests/helpers/pilots'));
const SIEGE_DEFENDER_SCREEN = 1.2; // The company fights behind the garrison; calibrated only for the defence lab.

/** The encounters: a company (the hero is always there) against a band's actual troops. */
const SCENARIOS = [
  { id: 'lone-hero', company: [], enemy: { looter: 3 } },
  { id: 'small', company: ['levy', 'levy', 'levy', 'hunter', 'hunter'], enemy: { looter: 6 } },
  { id: 'close', company: ['footman', 'footman', 'levy', 'levy', 'hunter', 'hunter'], enemy: { looter: 4, reaver: 4 } },
  { id: 'veterans', company: ['footman', 'footman', 'footman', 'spearman', 'spearman', 'longbowman', 'hunter', 'hunter', 'rider'], enemy: { reaver: 6, mercenary: 4 } },
  { id: 'outnumbered', company: ['footman', 'levy', 'levy', 'hunter', 'hunter'], enemy: { looter: 6, reaver: 5 } },
];

/**
 * P9-B2: big battles, in which the two armies share the field by their numbers and both feed in
 * reserves: the close fights eight and six times over, at a battle size of 40 and of 100.
 */
const times = (list, n) => list.flatMap((t) => Array(n).fill(t));
const timesTroops = (o, n) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v * n]));
const byId = (id) => SCENARIOS.find((s) => s.id === id);
const BIG = [40, 100].flatMap((size) => [
  { id: `close×8@${size}`, size, company: times(byId('close').company, 8), enemy: timesTroops(byId('close').enemy, 8) },
  { id: `veterans×6@${size}`, size, company: times(byId('veterans').company, 6), enemy: timesTroops(byId('veterans').enemy, 6) },
]);

/** Murmur3's finaliser: spreads consecutive integers across the 32-bit range. */
function spread(n) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** P15-02: the field kinds `--land` takes its spots from, in turn. */
const LAND_KINDS = ['open', 'forest', 'river', 'hills', 'marsh'];

/**
 * P15-02: a spot on the map whose field is of the kind `LAND_KINDS[i % 5]`, and a facing, found from the
 * seed alone (so the fought and the simulated runs of a seed share it). @param {any} CL @param {number} seed @param {number} i
 */
function landSpot(CL, seed, i) {
  const want = LAND_KINDS[i % LAND_KINDS.length];
  const rand = CL.arena.mulberry(seed ^ 0x51ed);
  const b = CL.world.map().bounds;
  let spot = null;
  for (let t = 0; t < 400; t++) {
    const [x, y, facing] = [10 + rand() * (b.w - 20), 10 + rand() * (b.h - 20), rand() * Math.PI * 2];
    const kind = CL.arena.fromSite(CL.site.at(x, y, facing), 1, 40).land.kind;
    spot = { x, y, facing, kind };
    if (kind === want) break;
  }
  return spot;
}

/** A seeded game with the scenario's company and the band open as an encounter. `land`: the seed's own spot (P15-02). */
function setup(scenario, seed, tweak = null, { land = false, index = 0, small = false } = {}) {
  const env = loadGame({ seed });
  const { CL } = env;
  tweak?.(CL); // B-01: a change to try, before the battle (for measuring one thing at a time)
  if (scenario.size) CL.combat.setActiveCap(scenario.size); // P9-B2's big battles
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  c.roster = [];
  for (const t of scenario.company) CL.save.addSoldier(c, t);
  c.world.location = null;
  CL.game.mode = 'map';
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { troops: { ...scenario.enemy }, x: c.world.x, y: c.world.y });
  if (small) CL.settings.set('battlefield', 'small'); // P15-T: the one-screen fields
  CL.arena.fixed.on = !land; // P15-02: measured on the named fields unless `--land` (D-P15h)
  if (land) {
    const spot = landSpot(CL, seed, index);
    const k = CL.world.aspect();
    Object.assign(c.world, { x: spot.x, y: spot.y });
    Object.assign(p, { x: spot.x + Math.cos(spot.facing) * 0.4, y: spot.y + (Math.sin(spot.facing) * 0.4) / k });
  }
  CL.parties.open(p.id);
  return CL;
}

const fallen = (CL, before) => {
  const c = CL.campaign;
  const dead = before - c.roster.length;
  return dead + c.roster.filter((s) => s.woundedUntil !== null).length;
};

/** Fight the encounter through the same visible-input pilots used by the duel and tactics labs. */
function fight(CL, preset, pilot = 'masher', map = null) {
  const before = CL.campaign.roster.length;
  if (map) {
    CL.world.battleMapAt = () => map; // P15-00: one field for every scenario (the encounter reads it there)
  }
  CL.parties.attack(CL.prep.plan(preset, CL.arena.forEncounter(CL.parties.current().def)));
  const result = fly(CL, pilot);
  return { win: result.win, fallen: fallen(CL, before), seconds: result.seconds, ended: result.ended, timing: CL.report.timing(CL.game, true) };
}

function simulate(CL) {
  const c = CL.campaign;
  const e = CL.parties.current();
  const odds = CL.parties.autoEstimate(c, e).odds;
  const before = c.roster.length;
  const r = CL.parties.autoResolve();
  return { win: Boolean(r?.win), fallen: fallen(CL, before), odds };
}

function run({ seeds = 40, preset = 'balanced', pilot = 'masher', tweak = null, only = null, big = false, map = null, land = false, small = false } = {}) {
  return (big ? BIG : SCENARIOS).filter((s) => !only || only.includes(s.id)).map((s) => {
    const rows = [];
    const fields = {};
    for (let i = 1; i <= seeds; i++) {
      const seed = spread(i);
      const CL = setup(s, seed, tweak, { land, index: i - 1, small });
      if (land) {
        const id = CL.arena.forEncounter(CL.parties.current().def).id;
        fields[id] = (fields[id] || 0) + 1;
      }
      rows.push({ fought: fight(CL, preset, pilot, map), auto: simulate(setup(s, seed, tweak, { land, index: i - 1, small })) });
    }
    const pct = (k) => (100 * rows.filter((r) => r[k].win).length) / seeds;
    const avg = (f) => rows.reduce((n, r) => n + f(r), 0) / seeds;
    const odds = 100 * rows[0].auto.odds;
    return {
      scenario: s.id,
      company: s.company.length,
      enemies: Object.values(s.enemy).reduce((a, b) => a + b, 0),
      odds,
      autoWin: pct('auto'),
      foughtWin: pct('fought'),
      overOdds: pct('fought') - odds,
      gap: pct('fought') - pct('auto'),
      autoLost: avg((r) => r.auto.fallen),
      foughtLost: avg((r) => r.fought.fallen),
      foughtSeconds: avg((r) => r.fought.seconds),
      timing: {
        contact: avg((r) => r.fought.timing.firstContact ?? 0),
        casualty: avg((r) => r.fought.timing.firstCasualty ?? 0),
        decisive: avg((r) => r.fought.timing.decisive ?? 0),
        attacks: avg((r) => r.fought.timing.attacks.ally.attempted + r.fought.timing.attacks.enemy.attempted),
      },
      unfinished: rows.filter((r) => !r.fought.ended).length,
      fields,
    };
  });
}

// ---- Sieges (P8-06b): the same assault fought on the walls and simulated with the walls' bonus ----

/** P9-B5: sieges are measured at the default battle size (js/settings.js), where everyone fits on the field. */
const SIEGE_SIZE = 150;

const SIEGE_COMPANY = ['footman', 'footman', 'footman', 'footman', 'guard', 'guard', 'levy', 'levy', 'hunter', 'hunter', 'longbowman', 'longbowman', 'footman', 'footman', 'hunter', 'hunter'];

/** A seeded game: you, a vassal of Valedorn at war with Aurelia, three days into a siege of Castra Nova ('attack'), or holding it for Aurelia against Valedorn's lords ('defend'). */
function siegeSetup(side, seed, size = SIEGE_SIZE) {
  const { CL } = loadGame({ seed });
  CL.combat.BATTLE.activeCap = size; // P9-B5: the game's default battle size (everyone on the field)
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  c.roster = [];
  // P9-B5: the company and the lords at the world's scale (P9-B3's garrisons three times bigger), so Phase 8's ratios hold.
  const k = CL.world.armies().garrisons;
  for (const t of SIEGE_COMPANY) for (let i = 0; i < k; i++) CL.save.addSoldier(c, t);
  CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'parity');
  const f = CL.content.get('settlements', 'castra_nova');
  if (side === 'attack') {
    Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: 0, window: { start: 0, days: 10 } });
    Object.assign(c.world, { x: f.mapX, y: f.mapY, location: 'castra_nova' });
    const s = CL.sieges.begin(c, 'castra_nova');
    Object.assign(s, { began: c.day - 3.5, lastDay: Math.floor(c.day) });
    return { CL, s };
  }
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'aurelian', since: 0, window: { start: 0, days: 10 } });
  CL.realm.transfer(c, 'castra_nova', { holder: 'player', willing: true });
  Object.assign(c.world, { x: f.mapX, y: f.mapY, location: 'castra_nova' });
  for (const t of Object.values(CL.content.table('party_templates'))) c.partySpawns[t.id] = t.kind === 'lord' ? 0 : 1e9;
  CL.lords.ensure(c, c.day, true);
  const lords = c.parties.filter((p) => p.lordId && c.people[p.lordId].realm === 'valedorn').slice(0, 3);
  for (const q of lords) Object.assign(q, { x: f.mapX + 2, y: f.mapY + 2, troops: timesTroops({ footman: 8, guard: 3, hunter: 4, longbowman: 2 }, k) });
  const s = { id: 99, sid: 'castra_nova', realm: 'valedorn', by: 'ai', lords: lords.map((q) => q.lordId), relief: [], phase: 'encircled', began: c.day - 3.5, gatherBy: null, lastDay: Math.floor(c.day), steppedTo: c.day, log: [] };
  c.sieges.push(s);
  return { CL, s };
}

const BOT_REACH = 110;
const BOT_BACK = 200;
const BOT_BEHIND = 80;

/** Fight it on the walls with the campaign bot's hero (through the gaps in the wall). */
function siegeFight(CL, side, s) {
  const g = CL.game;
  const c = CL.campaign;
  const before = c.roster.length;
  if (side === 'attack') CL.sieges.storm(c);
  else CL.sieges.defend(c, s);
  const w = g.battleMap.wall;
  let t = 0;
  for (; t < 40000 && g.mode === 'battle'; t++) {
    const h = g.hero;
    const near = g.enemies.filter((x) => x.alive && !x.routing).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    // P9-B5: on the walls the hero is a careful captain, as a player would be: they fight what comes
    // within reach, and otherwise keep behind their soldiers (storming) or back in the courtyard
    // (defending), never first up a ladder or out over the wall.
    const reach = (x) => Math.hypot(x.x - h.x, x.y - h.y) < BOT_REACH;
    const foe = near.find(reach) || (side === 'attack' ? null : near.find((x) => CL.assault.inCourtyard(g, x) && Math.abs(x.x - w.centre) > BOT_BACK));
    if (!foe && h.alive) {
      const mine = g.allies.filter((a) => a.alive && !a.routing && !a.outside);
      const mean = (k) => (mine.length ? mine.reduce((n, a) => n + a[k], 0) / mine.length : h[k]);
      const post = { x: side === 'attack' ? mean('x') + w.outside * BOT_BEHIND : w.centre - w.outside * BOT_BACK, y: mean('y') };
      const d = Math.hypot(post.x - h.x, post.y - h.y);
      const via = CL.arena.wayThrough(g.battleMap, h.x, h.y, post.x, post.y) || post;
      const dv = Math.hypot(via.x - h.x, via.y - h.y) || 1;
      g.joystick = d > 20 ? { x: (via.x - h.x) / dv, y: (via.y - h.y) / dv } : { x: 0, y: 0 };
      g.attackHeld = false;
    } else if (foe && h.alive) {
      const way = CL.arena.wayThrough(g.battleMap, h.x, h.y, foe.x, foe.y) || foe;
      const [dx, dy] = [way.x - h.x, way.y - h.y];
      const L = Math.hypot(dx, dy) || 1;
      const close = Math.hypot(foe.x - h.x, foe.y - h.y);
      g.joystick = close > 45 || way !== foe ? { x: dx / L, y: dy / L } : { x: 0, y: 0 };
      g.attackHeld = close < 70;
    }
    CL.combat.update(0.02);
  }
  return { win: Boolean(g.result?.win), fallen: fallen(CL, before), seconds: t * 0.02, ended: g.mode !== 'battle' };
}

/**
 * The defending battle has no player-facing Simulate action. Keep its old square-law proxy beside the
 * walls-law estimate so P11-20 never silently compares a new measurement with an old threshold.
 */
function siegeDefenceEstimate(CL, s) {
  const c = CL.campaign;
  const A = CL.autoresolve;
  const d = CL.sieges.defence(c, s);
  const attackers = CL.sieges.attack(c, s);
  const defenders = d.power + A.playerPower(c) * d.wall * SIEGE_DEFENDER_SCREEN;
  return {
    priorProxy: 1 - A.winChance(attackers, defenders),
    wallsLaw: 1 - A.winChance(attackers, defenders, true),
  };
}

/** Simulate the player's assault, or measure the defending battle through its declared estimate. */
function siegeSimulate(CL, side, s) {
  const c = CL.campaign;
  const before = c.roster.length;
  if (side === 'attack') {
    const odds = CL.sieges.odds(c, s);
    const r = CL.sieges.playerAssault(c);
    return { win: Boolean(r?.win), fallen: fallen(CL, before), odds };
  }
  const estimate = siegeDefenceEstimate(CL, s);
  return { win: CL.autoresolve.next(c) < estimate.wallsLaw, fallen: 0, odds: estimate.wallsLaw, priorProxy: estimate.priorProxy };
}

function runSiege({ seeds = 30, size = SIEGE_SIZE } = {}) {
  return ['attack', 'defend'].map((side) => {
    const rows = [];
    for (let i = 1; i <= seeds; i++) {
      const seed = spread(1000 + i);
      const a = siegeSetup(side, seed, size);
      const b = siegeSetup(side, seed, size);
      rows.push({ fought: siegeFight(a.CL, side, a.s), auto: siegeSimulate(b.CL, side, b.s) });
    }
    const pct = (k) => (100 * rows.filter((r) => r[k].win).length) / seeds;
    const odds = (100 * rows.reduce((n, r) => n + r.auto.odds, 0)) / seeds;
    const priorProxy = side === 'defend' ? (100 * rows.reduce((n, r) => n + (r.auto.priorProxy || 0), 0)) / seeds : null;
    return { scenario: `siege-${side}`, size, odds, priorProxy, autoWin: pct('auto'), foughtWin: pct('fought'), overOdds: pct('fought') - odds, gap: pct('fought') - pct('auto'), foughtSeconds: rows.reduce((n, r) => n + r.fought.seconds, 0) / seeds, unfinished: rows.filter((r) => !r.fought.ended).length };
  });
}

if (require.main === module && process.argv.includes('--siege')) {
  const seeds = Number(process.argv.slice(2).find((a, i, all) => /^\d+$/.test(a) && all[i - 1] !== '--size') ?? 30);
  const size = Number(process.argv[process.argv.indexOf('--size') + 1]) || SIEGE_SIZE;
  console.log(`Sieges, fought on the walls versus simulated, ${seeds} seeds each, at a battle size of ${size}`);
  console.log(`Debug tuning: ${loadGame({ party: false }).CL.tuning.summary()}`);
  for (const r of runSiege({ seeds, size })) console.log(`${r.scenario.padEnd(14)} odds ${r.odds.toFixed(0)}%${r.priorProxy == null ? '' : ` (prior proxy ${r.priorProxy.toFixed(0)}%)`}  simulated ${r.autoWin.toFixed(0)}%  fought ${r.foughtWin.toFixed(0)}%  over-odds ${r.overOdds.toFixed(0)}  fought ${r.foughtSeconds.toFixed(0)} s${r.unfinished ? `  (${r.unfinished} never ended)` : ''}`);
  console.log('B-01 aims for fought battles 5–15 points over the stated odds.');
} else if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const seeds = Number(args.find((a, i) => /^\d+$/.test(a) && args[i - 1] !== '--preset') ?? 40);
  const preset = opt('--preset') ?? 'balanced';
  const pilot = opt('--pilot') ?? 'masher';
  const map = opt('--map') ?? null;
  const land = args.includes('--land');
  const small = args.includes('--small');
  const out = run({ seeds, preset, pilot, big: args.includes('--big'), map, land, small }); // --big: P9-B2's big battles at 40 and 100
  const tuning = loadGame({ party: false }).CL.tuning.summary();
  if (args.includes('--json')) console.log(JSON.stringify({ seeds, preset, pilot, map, land, tuning, scenarios: out }, null, 2));
  else {
    console.log(`Fought (${pilot}, ${preset}) versus auto-resolved, ${seeds} seeds each${map ? `, on ${map}` : ''}${land ? ', each at its own spot on the land' : ''}${small ? ', Small fields' : ''}`);
    if (land) console.log(`Fields: ${JSON.stringify(out[0].fields)}`);
    console.log(`Debug tuning: ${tuning}`);
    const f = (n, d = 0) => n.toFixed(d).padStart(6);
    console.log(`${'scenario'.padEnd(16)}${'size'.padStart(8)}  odds%  auto%  fought%  over-odds  gap  auto-lost  fought-lost  fought-s`);
    for (const r of out) {
      console.log(
        `${r.scenario.padEnd(16)}${`${r.company + 1}v${r.enemies}`.padStart(8)} ${f(r.odds)} ${f(r.autoWin)} ${f(r.foughtWin).padStart(8)} ${f(r.overOdds).padStart(10)} ${f(r.gap).padStart(4)} ${f(r.autoLost, 2).padStart(10)} ${f(r.foughtLost, 2).padStart(12)} ${f(r.foughtSeconds).padStart(9)}${r.unfinished ? `  (${r.unfinished} never ended)` : ''}`,
      );
    }
    console.log('over-odds: fought win% minus the stated odds (B-01 aims for 5–15). gap: fought win% minus auto win%.');
  }
}

module.exports = { run, runSiege, siegeSetup, siegeFight, siegeSimulate, siegeDefenceEstimate, SIEGE_DEFENDER_SCREEN, SCENARIOS, BIG, spread, setup, fight, simulate };
