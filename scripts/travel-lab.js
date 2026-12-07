// P12-00: deterministic journeys through the live world movement code.
// node scripts/travel-lab.js [--json] [--world]
// P12-11: five journeys alone and with 20, 50 and 100 soldiers (game hours, real seconds at Relaxed),
// and every party's effective speed on open ground at a few sizes (js/world.js speedOf).
// P12-12: --deadlines: each contract kind's longest journey from a board (alone and with 100 soldiers,
// game days) against its time limit; the envoy's between the two farthest capitals.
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

/**
 * P12-12: the longest journey each contract kind can ask for, against its time limit. Deliveries and
 * escorts: the farthest destination in the template's range from any board (an escort's caravan sets
 * the pace, so its time is the caravan's); hunts: the far end of the hunt's range in the worst of
 * eight directions from each board; the envoy: the two farthest capitals.
 */
function deadlines() {
  const { CL } = loadGame();
  const W = CL.world;
  const S = Object.values(CL.content.table('settlements'));
  const boards = S.filter((s) => s.services?.includes('contracts'));
  const d = (a, b) => W.mapDist(a.mapX, a.mapY, b.mapX, b.mapY);
  const caravan = Object.values(CL.content.table('party_templates')).find((t) => t.kind === 'caravan');
  const caravanPace = W.baseOf(caravan) * W.sizeFactor(8); // an escorted wagon and its drivers
  const rows = [];
  for (const t of Object.values(CL.content.table('contracts'))) {
    let worst = null;
    if (t.kind === 'hunt') {
      for (const s of boards) for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const [x, y] = W.clampToMap(s.mapX + Math.cos(a) * t.distance[1], s.mapY + Math.sin(a) * t.distance[1], 4);
        const len = W.mapDist(s.mapX, s.mapY, x, y);
        if (!worst || len > worst.len) worst = { from: s.id, to: `${t.distance[1]} away`, len, x, y };
      }
    } else {
      const caps = t.board === false ? CL.realm.realms().map((f) => CL.realm.capitalOf(f.id)).filter(Boolean).map((id) => CL.content.get('settlements', id)) : null;
      const from = caps || boards;
      for (const a of from) for (const b of caps || S) {
        if (a === b || (!caps && (d(a, b) < t.distance[0] || d(a, b) > t.distance[1]))) continue;
        if (!worst || d(a, b) > worst.len) worst = { from: a.id, to: b.id, len: d(a, b) };
      }
    }
    if (!worst) continue;
    const timed = (soldiers) => {
      if (worst.x == null) return journey(worst.from, worst.to, 'normal', { soldiers }).gameHours / 24;
      const j = pointJourney(worst.from, worst.x, worst.y, soldiers);
      return j / 24;
    };
    const alone = timed(0);
    const big = timed(100);
    const hours = t.kind === 'escort' ? (journey(worst.from, worst.to, 'normal', { soldiers: 0 }).gameHours * W.paceOf(null, loadGame({ party: false }).CL.campaign)) / caravanPace / 24 : null;
    rows.push({
      contract: t.id, from: worst.from, to: worst.to, units: +worst.len.toFixed(1), limitDays: t.timeLimitDays,
      aloneDays: +alone.toFixed(2), with100Days: +big.toFixed(2), ...(hours != null ? { caravanDays: +hours.toFixed(2) } : {}),
      share100: +((hours != null ? Math.max(big, hours) : big) / t.timeLimitDays).toFixed(2),
    });
  }
  return rows;
}

/** Game hours from a settlement to a point (a hunt's camp), with `soldiers`. */
function pointJourney(from, x, y, soldiers) {
  const { CL } = loadGame({ party: false });
  const c = CL.campaign;
  for (let i = 0; i < soldiers; i++) CL.save.addSoldier(c, 'levy');
  const a = CL.content.get('settlements', from);
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: a.mapX, y: a.mapY, location: null });
  c.day = 1.5;
  const day = c.day;
  CL.world.travelTo({ type: 'point', id: null, x, y });
  for (let s = 0; s < 3600 && CL.game.travel && CL.game.mode === 'map'; s += 0.05) CL.world.update(0.05);
  return (c.day - day) * 24;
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

if (require.main === module && process.argv.includes('--deadlines')) console.table(deadlines());
else if (require.main === module) {
  const report = run({ world: process.argv.includes('--world') });
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.table(report.journeys);
    console.table(report.sizes);
    if (report.worlds.length) console.table(report.worlds);
    console.table(report.partySpeeds);
  }
}

module.exports = { PAIRS, SPEEDS, COMPANIES, journey, partySpeeds, companies, deadlines, run };
