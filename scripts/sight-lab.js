// P12-00: the current sight equations, sampled without changing world rules.
// node scripts/sight-lab.js [--traffic] [--json]
// P12-10: Pathfinding by rank (1, 10, 20); the floor case (night, into a forest, low ground, nothing
// helping) and the ceiling case (everything, noon, from a hill); with --traffic, the first sightings of
// parties by the company and of the company by parties over 30 days of the bot's travel.
const { loadGame } = require('../tests/helpers/load');
const { newCampaign } = require('./simulate-campaign');
const { makeBot } = require('../tests/helpers/campaign-bot');

const GRASS = [125, 70];
const FOREST = [70, 80];
const HILLS = [190, 50];

function sample({ night = false, from = GRASS, to = GRASS, pathfinding = 1, mara = false, scout = false, horse = false } = {}) {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.roster = [];
  c.character.skills.pathfinding = pathfinding; // P12-10: the rank itself
  Object.assign(c.world, { x: from[0], y: from[1], location: null });
  if (horse) c.equipment.horse = 'rouncey';
  if (mara) c.companion = { id: 'mara' };
  if (scout) c.followers.scout = { name: 'Lab scout', unpaid: 0, log: [] };
  const party = CL.parties.spawn(c, 'bandits');
  Object.assign(party, { x: to[0], y: to[1] });
  const day = night ? 1 : 1.5;
  return { night, ground: `${CL.world.terrainAt(from[0], from[1])}→${CL.world.terrainAt(to[0], to[1])}`, pathfinding, mara, scout, horse, radius: +CL.sight.playerRange(c, party, day).toFixed(3), tuning: CL.tuning.summary() };
}

function run() {
  const conditions = [
    {}, { night: true }, { to: FOREST }, { from: HILLS },
    ...[1, 10, 20].map((pathfinding) => ({ pathfinding })),
    { mara: true }, { scout: true }, { horse: true },
    { night: true, to: FOREST }, // the floor case
    { night: true, to: FOREST, pathfinding: 10, scout: true }, // a careful company at night
    { from: HILLS, pathfinding: 20, mara: true, scout: true, horse: true }, // the ceiling case
  ];
  return conditions.map(sample);
}

/** First live sightings during ordinary seeded travel, before the bot acts on them. */
function traffic({ seeds = 3, days = 30 } = {}) {
  const rows = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const { CL } = newCampaign(seed);
    const first = new Set();
    const distances = [];
    const spotted = new Set(); // P12-10: the parties that saw the company, and from how far
    const spottedAt = [];
    const sees = CL.sight.partySees;
    CL.sight.partySees = (c, p, day) => {
      const yes = sees(c, p, day);
      if (yes && !spotted.has(p.id)) {
        spotted.add(p.id);
        spottedAt.push(CL.world.mapDist(p.x, p.y, c.world.x, c.world.y));
      }
      return yes;
    };
    const look = CL.sight.look;
    CL.sight.look = (c, day) => {
      look(c, day);
      for (const p of c.parties) {
        if (!p.seenAt || first.has(p.id)) continue;
        first.add(p.id);
        distances.push(CL.world.mapDist(c.world.x, c.world.y, p.x, p.y));
      }
    };
    makeBot(CL).play(days);
    const mean = (a) => +(a.reduce((x, y) => x + y, 0) / (a.length || 1)).toFixed(3);
    rows.push({ seed, firstSeen: distances.length, averageDistance: mean(distances), seenBy: spottedAt.length, seenFrom: mean(spottedAt), tuning: CL.tuning.summary() });
  }
  return rows;
}

if (require.main === module) {
  const rows = run();
  const sights = process.argv.includes('--traffic') ? traffic() : null;
  if (process.argv.includes('--json')) console.log(JSON.stringify(sights ? { conditions: rows, traffic: sights } : rows, null, 2));
  else {
    console.table(rows);
    if (sights) console.table(sights);
  }
}

module.exports = { GRASS, FOREST, HILLS, sample, run, traffic };
