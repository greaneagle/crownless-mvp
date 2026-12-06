// P12-00: deterministic journeys through the live world movement code.
// node scripts/travel-lab.js [--json] [--world]
// P12-11: five journeys alone and with 20, 50 and 100 soldiers (game hours, real seconds at Relaxed),
// and every party's effective speed on open ground at a few sizes (js/world.js speedOf).
// P12-05: every journey at Relaxed, Normal and Fast; --world adds the moving world (its parties) on seeds
// 1–3, to show the speed changes no campaign outcome.
const { loadGame } = require('../tests/helpers/load');

const PAIRS = [['stonebridge', 'eastwatch'], ['eastwatch', 'hrothgard'], ['hrothgard', 'stonebridge'], ['stonebridge', 'castra_nova'], ['eastwatch', 'merrow']];
const COMPANIES = [0, 20, 50, 100];

function journey(from, to, mapSpeed = 'normal', { seed = 12345, worldParties = false, soldiers = null } = {}) {
  const { CL } = loadGame({ mapSpeed, seed, worldParties, party: soldiers === null });
  const c = CL.campaign;
  if (soldiers !== null) for (let i = 0; i < soldiers; i++) CL.save.addSoldier(c, 'levy');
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
    from, to, speed: mapSpeed, ...(worldParties ? { seed } : {}), ...(soldiers !== null ? { company: CL.world.playerStrength(c) } : {}), gameHours: +((c.day - before.day) * 24).toFixed(2),
    realSeconds: +seconds.toFixed(2), foodSpent: +(before.food - c.food).toFixed(2),
    wagesSpent: +(before.gold - c.gold).toFixed(2), contacts, arrived: !CL.game.travel && c.world.location === to,
    tuning: CL.tuning.summary(),
  };
}

function partySpeeds() {
  const { CL } = loadGame();
  const W = CL.world;
  const terrain = W.map().terrain;
  return Object.values(CL.content.table('party_templates')).map((t) => {
    const base = W.baseOf(t);
    return {
      kind: t.id, base, at10: +(base * W.sizeFactor(10)).toFixed(3), at50: +(base * W.sizeFactor(50)).toFixed(3), at100: +(base * W.sizeFactor(100)).toFixed(3),
      forest10: +(base * W.sizeFactor(10) * terrain.forest).toFixed(3),
      tuning: CL.tuning.summary(),
    };
  });
}

/** P12-11: each journey at Relaxed, alone (the hero) and with 20, 50 and 100 soldiers. */
function companies() {
  return PAIRS.flatMap(([a, b]) => COMPANIES.map((n) => journey(a, b, 'relaxed', { soldiers: n })));
}

const SPEEDS = ['relaxed', 'normal', 'fast'];

function run({ world = false } = {}) {
  const journeys = PAIRS.flatMap(([a, b]) => SPEEDS.map((speed) => journey(a, b, speed)));
  const sizes = companies();
  const worlds = world ? [1, 2, 3].flatMap((seed) => PAIRS.flatMap(([a, b]) => SPEEDS.map((speed) => journey(a, b, speed, { seed, worldParties: true })))) : [];
  return { journeys, sizes, worlds, partySpeeds: partySpeeds() };
}

if (require.main === module) {
  const report = run({ world: process.argv.includes('--world') });
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.table(report.journeys);
    console.table(report.sizes);
    if (report.worlds.length) console.table(report.worlds);
    console.table(report.partySpeeds);
  }
}

module.exports = { PAIRS, SPEEDS, COMPANIES, journey, partySpeeds, companies, run };
