// P12-15: the archery lab. Seeded statistics of the hero's shot from the game's own spread (js/profile.js
// aimSpread and aimDeviation, the functions the shot and its area use): for each case, `shots` deviations
// and whether each line passes a target's half-width (js/combat.js ARROW.hitRadius) at the distance.
//   node scripts/archery-lab.js [shots=2000] [--json]
// Cases: Archery 1, 5, 10, 15, 20 and 25 (effective, past 20); standing, walking, and in the saddle at a trot
// and a gallop with Riding 4, 10 and 20; each family; short (half the effective range), effective, and long
// (nine tenths of the far end); a standing foe, one crossing at a walk (60 px/s, the shot led as assisted
// aim leads it), and a group (five abreast, 30 px apart).
const path = require('node:path');
const { loadGame } = require(path.join(__dirname, '..', 'tests', 'helpers', 'load'));

const args = process.argv.slice(2);
const shots = Number(args.find((a) => /^\d+$/.test(a)) || 2000);
const json = args.includes('--json');

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const { CL } = loadGame({ seed: 1 });
const P = CL.profile;
const c = CL.campaign;
const HALF = 19; // js/combat.js ARROW.hitRadius
const BOWS = { shortbow: 'short_bow', longbow: 'hunting_longbow', crossbow: 'light_crossbow' };
const MOTIONS = [
  { id: 'standing', m: {} },
  { id: 'walking', m: { walk: 1 } },
  { id: 'trot R4', m: { momentum: 0.5 }, riding: 4 },
  { id: 'gallop R4', m: { momentum: 1 }, riding: 4 },
  { id: 'gallop R10', m: { momentum: 1 }, riding: 10 },
  { id: 'gallop R20', m: { momentum: 1 }, riding: 20 },
];
const RANKS = [1, 5, 10, 15, 20, 25];
Object.assign(c.character.attributes, { str: 10 });

/** Hit rates for one case: a standing foe, a crossing one, a group. */
function rates(ranged, m, d, random) {
  const sigma = P.aimSpread(ranged, { c, ...m, d });
  const flight = d / ranged.projectileSpeed;
  // A crosser at 60 px/s: assisted aim leads it by the flight from where it is (js/combat.js lead), so the
  // line's error at arrival is its own drift over the extra flight to the led point.
  const led = Math.hypot(d, 60 * flight);
  const drift = 60 * (led / ranged.projectileSpeed - flight);
  let [one, cross, group] = [0, 0, 0];
  for (let i = 0; i < shots; i++) {
    const x = Math.tan(P.aimDeviation(sigma, random)) * d; // across the line, at the target
    if (Math.abs(x) < HALF) one++;
    if (Math.abs(x - drift) < HALF) cross++;
    if ([-60, -30, 0, 30, 60].some((k) => Math.abs(x - k) < HALF)) group++;
  }
  const pc = (n) => Math.round((n / shots) * 100);
  return { sigma: Number(sigma.toFixed(4)), standing: pc(one), crossing: pc(cross), group: pc(group) };
}

const rows = [];
for (const [family, weapon] of Object.entries(BOWS)) {
  c.character.skills.archery = 1;
  const ranged = P.resolve({ hero: c, equipment: { ...c.equipment, offhand: null, weapon } }).ranged;
  const ranges = { short: ranged.range / 2, effective: ranged.range, long: ranged.maxRange * 0.9 };
  for (const mo of MOTIONS) {
    if (mo.riding && family !== 'shortbow') continue; // only the shortbow (and composite) from the saddle
    c.character.skills.riding = mo.riding ?? 1;
    for (const [rid, d] of Object.entries(ranges)) {
      for (const rank of RANKS) {
        c.character.skills.archery = rank;
        const random = mulberry(rank * 1009 + Math.round(d));
        rows.push({ family, motion: mo.id, range: rid, d: Math.round(d), archery: rank, ...rates(ranged, mo.m, d, random) });
      }
    }
  }
}

if (json) console.log(JSON.stringify(rows, null, 1));
else {
  console.log(`${shots} shots a case; standing / crossing / group hit %, by Archery ${RANKS.join(', ')}`);
  let last = '';
  for (const r of rows) {
    const key = `${r.family} ${r.motion} ${r.range}`;
    if (key === last) continue;
    last = key;
    const cells = rows.filter((x) => `${x.family} ${x.motion} ${x.range}` === key).map((x) => `${x.standing}/${x.crossing}/${x.group}`);
    console.log(`${key.padEnd(34)} d ${String(r.d).padStart(3)}  ${cells.map((x) => x.padEnd(11)).join(' ')}`);
  }
}
