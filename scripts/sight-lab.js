// P12-00: the current sight equations, sampled without changing world rules.
// node scripts/sight-lab.js [--json]
const { loadGame } = require('../tests/helpers/load');
const { newCampaign } = require('./simulate-campaign');
const { makeBot } = require('../tests/helpers/campaign-bot');

const GRASS = [125, 70];
const FOREST = [70, 80];
const HILLS = [190, 50];

function sample({ night = false, from = GRASS, to = GRASS, pathfinding = 0, mara = false, scout = false, horse = false } = {}) {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.roster = [];
  c.character.skills.pathfinding = pathfinding + 1; // P12-08: `pathfinding` ranks above a beginner's 1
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
    ...[0, 5, 10].map((pathfinding) => ({ pathfinding })),
    { mara: true }, { scout: true }, { horse: true },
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
    rows.push({ seed, firstSeen: distances.length, averageDistance: +(distances.reduce((a, b) => a + b, 0) / (distances.length || 1)).toFixed(3), tuning: CL.tuning.summary() });
  }
  return rows;
}

if (require.main === module) {
  const rows = run();
  const sights = process.argv.includes('--traffic') ? traffic() : null;
  if (process.argv.includes('--json')) console.log(JSON.stringify(sights ? { conditions: rows, traffic: sights } : rows, null, 2));
  else console.table(rows);
  if (sights) console.table(sights);
}

module.exports = { GRASS, FOREST, HILLS, sample, run, traffic };
