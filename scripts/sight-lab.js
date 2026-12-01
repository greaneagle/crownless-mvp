// P12-00: the current sight equations, sampled without changing world rules.
// node scripts/sight-lab.js [--json]
const { loadGame } = require('../tests/helpers/load');

const GRASS = [125, 70];
const FOREST = [70, 80];
const HILLS = [190, 50];

function sample({ night = false, from = GRASS, to = GRASS, pathfinding = 0, mara = false, scout = false, horse = false } = {}) {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.roster = [];
  c.character.skills.pathfinding = pathfinding;
  Object.assign(c.world, { x: from[0], y: from[1], location: null });
  if (horse) c.equipment.horse = 'rouncey';
  if (mara) c.companion = { id: 'mara' };
  if (scout) c.followers.scout = { name: 'Lab scout', unpaid: 0, log: [] };
  const party = CL.parties.spawn(c, 'bandits');
  Object.assign(party, { x: to[0], y: to[1] });
  const day = night ? 1 : 1.5;
  return { night, ground: `${CL.world.terrainAt(from[0], from[1])}→${CL.world.terrainAt(to[0], to[1])}`, pathfinding, mara, scout, horse, radius: +CL.sight.playerRange(c, party, day).toFixed(3) };
}

function run() {
  const conditions = [
    {}, { night: true }, { to: FOREST }, { from: HILLS },
    ...[0, 5, 10].map((pathfinding) => ({ pathfinding })),
    { mara: true }, { scout: true }, { horse: true },
  ];
  return conditions.map(sample);
}

if (require.main === module) {
  const rows = run();
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
  else console.table(rows);
}

module.exports = { GRASS, FOREST, HILLS, sample, run };
