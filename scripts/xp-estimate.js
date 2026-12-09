// P12-23: how long to 99? The campaign bots stop growing long before the late game, so this estimates a
// committed player's career from the game's own award rules (js/party.js `battleXp`, data/character.js
// `experience`) and a stated path: the company's size and quality, how often it fights and how big its
// battles are, the land it holds, the realm it rules and the trade it does, stage by stage. It walks the
// days, adds the XP each day's deeds give, and reports the day each level comes for a curve scale S.
//
//   node scripts/xp-estimate.js [S=current] [--path committed|steady] [--json]
//
// The path is an assumption, not a measurement: the numbers below say what is assumed. The early stages
// are checked against the bots (scripts/progression.js); the late ones are the design's intent.
const path = require('node:path');
const ROOT = process.env.CL_ROOT || path.join(__dirname, '..');
const { loadGame } = require(path.join(ROOT, 'tests/helpers/load'));

// Each stage: from `day`, a company of `men` at an average troop power `tier` (1 a levy, 3 a footman,
// 6–7 elite), `battles` a day against foes `odds` times your side's strength (a lord leading them in
// `lords` of them), `fiefs` held by kind, a realm of `realm` holdings if you rule, `trade` crowns of
// profit a day in `sales` sales, `conquests` holdings taken a month, `contracts` a day at `contractXp`.
const PATHS = {
  committed: [
    { day: 0, men: 5, tier: 1.2, battles: 0.9, odds: 0.6, lords: 0, contracts: 0.3, contractXp: 40 },
    { day: 45, men: 18, tier: 2.2, battles: 0.8, odds: 0.65, lords: 0, contracts: 0.3, contractXp: 60, trade: 40, sales: 2 },
    { day: 120, men: 45, tier: 3.2, battles: 0.7, odds: 0.7, lords: 0.1, contracts: 0.25, contractXp: 90, trade: 80, sales: 3 },
    { day: 240, men: 80, tier: 4.2, battles: 0.6, odds: 0.75, lords: 0.25, fiefs: { fort: 1, village: 1 }, conquests: 0.5, trade: 120, sales: 3 },
    { day: 420, men: 130, tier: 5.2, battles: 0.5, odds: 0.8, lords: 0.4, fiefs: { fort: 2, village: 2, town: 1 }, conquests: 1, trade: 200, sales: 4 },
    { day: 650, men: 200, tier: 6, battles: 0.45, odds: 0.85, lords: 0.5, armies: 2, fiefs: { town: 2, fort: 3, village: 4 }, realm: 18, conquests: 1.5, trade: 300, sales: 4 },
    { day: 850, men: 220, tier: 6.5, battles: 0.4, odds: 0.9, lords: 0.6, armies: 3, fiefs: { capital: 1, town: 2, fort: 4, village: 5 }, realm: 30, conquests: 2, trade: 300, sales: 4 },
  ],
};
// `armies`: from the late stages your realm's armies fight beside you, so the battles you lead are
// that many times larger (both sides).

function estimate({ S, pathName = 'committed', days = 2500 } = {}) {
  const { CL } = loadGame({ party: false });
  if (S) CL.tuning.set('progression.curveScale', S);
  const C = CL.character;
  const X = C.XP_RULES();
  const c = { day: 0, character: { level: 1 } }; // a stand-in for the award rules' reads
  const battle = (st) => {
    const own = 5.5 + st.men * st.tier * CL.autoresolve.COMPANY_FACTOR;
    const scale = st.armies || 1;
    const enemy = own * st.odds * scale;
    const f = { enemyPower: enemy, ownPower: own * scale, heroFelled: 3 * st.tier, lord: false, siteId: null };
    const win = CL.party.battleXp(c, { win: true, xpBattle: f });
    const lord = CL.party.battleXp(c, { win: true, xpBattle: { ...f, lord: true } });
    return (1 - (st.lords || 0)) * win.victory + (st.lords || 0) * lord.victory + win.personal;
  };
  const path = PATHS[pathName];
  let level = 1;
  let into = 0;
  const dayOf = { 1: 0 };
  const bySource = {};
  const add = (src, n) => {
    bySource[src] = (bySource[src] || 0) + n;
    into += n;
    while (level < C.MAX_LEVEL && into >= C.xpToNext(level)) {
      into -= C.xpToNext(level);
      level++;
      dayOf[level] = day;
    }
  };
  let day = 0;
  for (; day < days && level < C.MAX_LEVEL; day++) {
    const st = [...path].reverse().find((s) => day >= s.day);
    c.character.level = level;
    // A day's cap on the farmable sources, as the game applies it.
    const capped = (src, n) => Math.min(n, (X.dailyCap?.[src] || Infinity) * C.xpToNext(level));
    add('battle', capped('battle', st.battles * battle(st)));
    if (st.trade) add('trade', capped('trade', (st.sales || 1) * X.trade.perRoot * Math.sqrt(st.trade / (st.sales || 1))));
    if (st.contracts) add('contract', st.contracts * st.contractXp);
    if (st.conquests) add('conquest', (st.conquests / 30) * (X.conquest.fort * 0.6 + X.conquest.town * 0.3 + X.conquest.village * 0.1));
    if (day % 7 === 6) {
      const land = Object.entries(st.fiefs || {}).reduce((n, [k, m]) => n + m * (X.holdings[k] || 0), 0);
      if (land) add('holdings', land);
      if (st.realm) add('ruling', X.ruling.base + X.ruling.perHolding * st.realm + (X.ruling.squared || 0) * st.realm * st.realm);
    }
  }
  const total = Object.values(bySource).reduce((a, b) => a + b, 0);
  return { S: S || C.CURVE_S, dayOf, level, days: day, share: Object.fromEntries(Object.entries(bySource).map(([k, v]) => [k, Math.round((100 * v) / total)])) };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const S = Number(args.find((a) => /^[\d.]+$/.test(a))) || null;
  const i = args.indexOf('--path');
  const r = estimate({ S, pathName: i >= 0 ? args[i + 1] : 'committed' });
  if (args.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`A committed career's estimate (scripts/xp-estimate.js), S ${r.S}: the day each level comes (– not within ${r.days} days)`);
    console.log([10, 25, 40, 60, 80, 99].map((L) => `L${L} ${r.dayOf[L] ?? '–'}`).join('  '));
    console.log(`XP by source: ${Object.entries(r.share).map(([k, v]) => `${k} ${v}%`).join(', ')}`);
  }
}

module.exports = { PATHS, estimate };
