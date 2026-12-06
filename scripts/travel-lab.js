// P12-00: deterministic journeys through the live world movement code.
// node scripts/travel-lab.js [--json] [--world]
// P12-05: every journey at Relaxed, Normal and Fast; --world adds the moving world (its parties) on seeds
// 1–3, to show the speed changes no campaign outcome.
const { loadGame } = require('../tests/helpers/load');

const PAIRS = [['stonebridge', 'eastwatch'], ['eastwatch', 'hrothgard'], ['hrothgard', 'stonebridge']];

function journey(from, to, mapSpeed = 'normal', { seed = 12345, worldParties = false } = {}) {
  const { CL } = loadGame({ mapSpeed, seed, worldParties });
  const c = CL.campaign;
  const a = CL.content.get('settlements', from);
  const b = CL.content.get('settlements', to);
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: a.mapX, y: a.mapY, location: null });
  c.day = 1.5;
  const before = { day: c.day, food: c.food, gold: c.gold };
  CL.world.travelTo({ type: 'settlement', id: to, x: b.mapX, y: b.mapY });
  let seconds = 0;
  let contacts = 0;
  for (; seconds < 3600 && CL.game.travel && CL.game.mode === 'map'; seconds += 0.05) {
    CL.world.update(0.05);
    if (CL.game.mode === 'encounter') contacts++;
  }
  return {
    from, to, speed: mapSpeed, ...(worldParties ? { seed } : {}), gameHours: +((c.day - before.day) * 24).toFixed(2),
    realSeconds: +seconds.toFixed(2), foodSpent: +(before.food - c.food).toFixed(2),
    wagesSpent: +(before.gold - c.gold).toFixed(2), contacts, arrived: !CL.game.travel && c.world.location === to,
    tuning: CL.tuning.summary(),
  };
}

function partySpeeds() {
  const { CL } = loadGame();
  const terrain = CL.world.map().terrain;
  return Object.values(CL.content.table('party_templates')).map((t) => ({
    kind: t.id, base: t.speed,
    grass: +(t.speed * terrain.grass).toFixed(3),
    forest: +(t.speed * terrain.forest).toFixed(3),
    hills: +(t.speed * terrain.hills).toFixed(3),
    tuning: CL.tuning.summary(),
  }));
}

const SPEEDS = ['relaxed', 'normal', 'fast'];

function run({ world = false } = {}) {
  const journeys = PAIRS.flatMap(([a, b]) => SPEEDS.map((speed) => journey(a, b, speed)));
  const worlds = world ? [1, 2, 3].flatMap((seed) => PAIRS.flatMap(([a, b]) => SPEEDS.map((speed) => journey(a, b, speed, { seed, worldParties: true })))) : [];
  return { journeys, worlds, partySpeeds: partySpeeds() };
}

if (require.main === module) {
  const report = run({ world: process.argv.includes('--world') });
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.table(report.journeys);
    if (report.worlds.length) console.table(report.worlds);
    console.table(report.partySpeeds);
  }
}

module.exports = { PAIRS, SPEEDS, journey, partySpeeds, run };
