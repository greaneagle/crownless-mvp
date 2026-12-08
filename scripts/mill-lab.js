// P12-18: what a mill earns, and how soon it pays for itself. For every place that sells one: buy it,
// put `--fund` crowns in (default 200), and run `--weeks` (default 26) paydays with the market recovering
// between them (js/trade.js drift). Its money's gain a week, and the weeks to earn back its price.
//   node scripts/mill-lab.js [--weeks 26] [--fund 200] [--master] [--sell 0.8]
const { loadGame } = require('../tests/helpers/load');

const args = process.argv.slice(2);
const flag = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const weeks = Number(flag('--weeks', 26));
const fund = Number(flag('--fund', 200));

function one(sid) {
  const { CL } = loadGame();
  const c = CL.campaign;
  CL.ui.message = () => {};
  if (flag('--sell')) CL.tuning.set('trade.sell', Number(flag('--sell')));
  const s = CL.content.get('settlements', sid);
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
  c.gold = 1e5;
  if (CL.business.blocked(c, sid)) return null;
  const price = CL.business.priceAt(sid);
  CL.business.buy(c, sid);
  if (args.includes('--master')) CL.business.setManager(c, 'master');
  CL.business.fund(c, fund);
  const start = CL.business.cash(c);
  const bad = [];
  let sent = 0;
  for (let w = 0; w < weeks; w++) {
    c.day += 7;
    CL.trade.drift(c, 7);
    const r = CL.business.payday(c, c.day);
    if (r?.cause) bad.push(r.cause.split(':')[0]);
    sent += r?.sent || 0;
  }
  const perWeek = (CL.business.cash(c) + sent - start) / weeks; // what it made, sent home or kept
  return { sid, type: s.type, price, perWeek, payback: perWeek > 0 ? price / perWeek : Infinity, bad: bad.length };
}

const { CL } = loadGame();
const places = Object.values(CL.content.table('settlements')).filter((s) => CL.business.priceAt?.(s.id));
const rows = places.map((s) => one(s.id)).filter(Boolean).sort((a, b) => b.perWeek - a.perWeek);
console.log(`${rows.length} mills, ${weeks} weeks, ${args.includes('--master') ? 'a master miller' : 'the village miller'}${flag('--sell') ? `, selling at ${flag('--sell')}` : ''}:`);
for (const r of rows) console.log(`  ${r.sid} (${r.type}, ${r.price}): ${r.perWeek.toFixed(1)} a week, pays back in ${Number.isFinite(r.payback) ? `${r.payback.toFixed(0)} weeks` : 'never'}; bad weeks ${r.bad}`);
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log(`median ${med(rows.map((r) => r.perWeek)).toFixed(1)} a week; payback median ${med(rows.map((r) => r.payback)).toFixed(0)} weeks`);
