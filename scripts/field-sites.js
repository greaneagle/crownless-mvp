// P15-00: where fights happen. Campaign bots play, and every fight they start (fought in person or
// auto-resolved) is recorded with the land there: the ground under it, today's battle map, the kinds of
// ground within reach (a ring sampled around it), and the nearest fort, town and village. Phase 15 builds
// each field from that land, so this says how often each kind of field will be met.
//   node scripts/field-sites.js [days=360] [seeds=2] [style…]   (styles: presets expert fighter hands-off; default all four)
//        [--reach 1.5]  (map units: the ring the land is read in)  [--json]
const path = require('node:path');
const ROOT = process.env.CL_ROOT || path.join(__dirname, '..');
const { loadGame } = require(path.join(ROOT, 'tests/helpers/load'));
const { makeBot, headlessUi } = require(path.join(ROOT, 'tests/helpers/campaign-bot'));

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

/** The land at a fight: the ground, the map, the kinds within `reach`, the nearest of each settlement kind. */
function siteOf(CL, x, y, reach) {
  const W = CL.world;
  const k = W.map().aspect ?? 1;
  const ring = new Set();
  for (const r of [reach / 2, reach]) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ring.add(W.terrainAt(x + Math.cos(a) * r, y + (Math.sin(a) * r) / k));
    }
  }
  const near = {};
  for (const s of Object.values(CL.content.table('settlements'))) {
    const d = Math.hypot(s.mapX - x, (s.mapY - y) * k);
    if (near[s.type] == null || d < near[s.type]) near[s.type] = d;
  }
  return { ground: W.terrainAt(x, y), map: W.battleMapAt(x, y), ring: [...ring].sort(), near };
}

function play(style, seed, days, reach) {
  const { CL } = loadGame({ party: false, worldEvents: true, random: mulberry(seed * 7919), seed });
  CL.ui = headlessUi(CL, []);
  CL.game.newGame = true;
  CL.character.begin({ name: `F${seed}`, origin: 'farmhand', plain: true });
  const c = CL.campaign;
  c.rngSeed = seed;
  c.rng = CL.autoresolve.streamSeeds(seed);
  c.parties = [];
  c.partySpawns = {};
  c.nextPartyId = 1;
  CL.parties.ensure(c, true);
  const fights = [];
  const note = (how) => {
    const e = CL.parties.current();
    if (!e) return;
    const w = CL.campaign.world;
    fights.push({ how, kind: e.kind, named: e.def?.map !== CL.world.battleMapAt(w.x, w.y) ? e.def?.map : null, day: Math.floor(CL.campaign.day), ...siteOf(CL, w.x, w.y, reach) });
  };
  const { attack, autoResolve } = CL.parties;
  CL.parties.attack = (...a) => {
    note('fought');
    return attack(...a);
  };
  CL.parties.autoResolve = (...a) => {
    note('auto');
    return autoResolve(...a);
  };
  makeBot(CL, { style }).play(days);
  return fights;
}

function summarise(fights) {
  const n = fights.length || 1;
  const pct = (m) => Math.round((1000 * m) / n) / 10;
  const count = (f) => {
    const out = {};
    for (const x of fights) for (const key of [].concat(f(x))) out[key] = (out[key] || 0) + 1;
    return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]).map(([key, m]) => [key, `${m} (${pct(m)}%)`]));
  };
  const within = (type, d) => fights.filter((x) => x.near[type] != null && x.near[type] <= d).length;
  return {
    fights: fights.length,
    fought: fights.filter((x) => x.how === 'fought').length,
    auto: fights.filter((x) => x.how === 'auto').length,
    byGround: count((x) => x.ground),
    byMap: count((x) => x.named || x.map),
    landWithinReach: count((x) => x.ring),
    openAllRound: `${fights.filter((x) => x.ring.every((r) => r === 'grass' || r === 'road')).length} (${pct(fights.filter((x) => x.ring.every((r) => r === 'grass' || r === 'road')).length)}%)`,
    nearSettlement: Object.fromEntries(['fort', 'town', 'village'].flatMap((t) => [3, 6].map((d) => [`${t} ≤ ${d}`, `${within(t, d)} (${pct(within(t, d))}%)`]))),
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const nums = args.filter((a, i) => /^\d+$/.test(a) && !String(args[i - 1]).startsWith('--'));
  const days = Number(nums[0] ?? 360);
  const seeds = Number(nums[1] ?? 2);
  const reach = Number(opt('--reach') ?? 1.5);
  const styles = args.filter((a, i) => /^[a-z-]+$/.test(a) && !String(args[i - 1]).startsWith('--') && !a.startsWith('--'));
  const list = styles.length ? styles : ['presets', 'expert', 'fighter', 'hands-off'];
  const all = [];
  const perStyle = {};
  for (const style of list) {
    const t0 = Date.now();
    const mine = [];
    for (let s = 1; s <= seeds; s++) mine.push(...play(style, s, days, reach));
    perStyle[style] = { fights: mine.length, seconds: Math.round((Date.now() - t0) / 1000) };
    all.push(...mine.map((f) => ({ style, ...f })));
  }
  const out = { days, seeds, reach, styles: perStyle, ...summarise(all) };
  if (args.includes('--json')) console.log(JSON.stringify({ ...out, list: all }, null, 2));
  else console.log(JSON.stringify(out, null, 2));
}

module.exports = { siteOf, play, summarise };
