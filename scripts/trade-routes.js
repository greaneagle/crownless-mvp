// P12-18: what a trade route earns after the road. For every pair of markets and every good: buy at A
// a unit at a time while the sale at B still pays (prices move with each unit, js/trade.js), carry it
// (the company's wagons), ride there (the company's speed and the ground), and sell. Net = sale − cost
// − the food and wages of the days on the road. Also the round trips (A→B and back with the best good
// each way: "an endless route"), and same-market flipping.
//   node scripts/trade-routes.js [soldiers=10] [--top 12] [--rank 0,5,10,20]
const { loadGame } = require('../tests/helpers/load');

const args = process.argv.slice(2);
const flag = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const soldiers = Number(args.find((a) => /^\d+$/.test(a)) || 10);
const top = Number(flag('--top', 12));
const ranks = String(flag('--rank', '0,5,10,20')).split(',').map(Number);

function setup(rank) {
  const { CL } = loadGame({ mapSpeed: null });
  const c = CL.campaign;
  c.roster.length = 0;
  for (let i = 0; i < soldiers; i++) CL.save.addSoldier(c, 'levy');
  c.gold = 1e6;
  c.character.skills.trade = rank;
  if (flag('--sell')) CL.tuning.set('trade.sell', Number(flag('--sell')));
  return { CL, c };
}

const markets = (CL) => Object.values(CL.content.table('settlements')).filter((s) => CL.trade.hasMarket(s.id));

/** Ride days between two places for this company (its speed on the ground it starts on). */
function rideDays(CL, c, a, b) {
  Object.assign(c.world, { x: a.mapX, y: a.mapY });
  return CL.world.mapDist(a.mapX, a.mapY, b.mapX, b.mapY) / (CL.world.speedOf(null, c) * 24);
}

/** The best load of one good from A to B: units bought while each still sells at a profit at B. */
function leg(CL, c, a, b, good, room) {
  const T = CL.trade;
  const w = CL.content.get('markets', good).weight;
  let sa = T.scarcity(c, a.id, good);
  let sb = T.scarcity(c, b.id, good);
  let cost = 0;
  let sale = 0;
  let n = 0;
  while ((n + 1) * w <= room) {
    const buy = T.unitBuyPrice(c, a.id, good, sa);
    const sell = T.unitSellPrice(c, b.id, good, sb);
    if (sell <= buy) break;
    cost += buy;
    sale += sell;
    n++;
    sa = Math.min(T.SCARCITY.max, sa + 0.003);
    sb = Math.max(T.SCARCITY.min, sb - 0.003);
  }
  return { good, n, cost, gross: sale - cost };
}

function run(rank) {
  const { CL, c } = setup(rank);
  const M = markets(CL);
  const room = CL.trade.capacity(c);
  const perDay = CL.upkeep.dailyRations(c) * CL.upkeep.rationPrice(c) + CL.upkeep.weeklyWages(c) / 7;
  const routes = [];
  for (const a of M) {
    for (const b of M) {
      if (a === b) continue;
      const days = rideDays(CL, c, a, b);
      let best = null;
      for (const g of CL.trade.goods()) {
        const l = leg(CL, c, a, b, g.id, room);
        if (l.n && (!best || l.gross > best.gross)) best = l;
      }
      const upkeep = perDay * days;
      routes.push({ a: a.id, b: b.id, days, best, net: (best?.gross || 0) - upkeep, upkeep });
    }
  }
  const byNet = routes.filter((r) => r.best).sort((x, y) => y.net / Math.max(0.25, y.days) - x.net / Math.max(0.25, x.days));
  // Round trips: A→B→A with the best good each way, per day.
  const key = (r) => `${r.a}>${r.b}`;
  const idx = Object.fromEntries(routes.map((r) => [key(r), r]));
  const loops = [];
  for (const r of routes) {
    const back = idx[`${r.b}>${r.a}`];
    if (r.a < r.b && back) loops.push({ a: r.a, b: r.b, days: r.days + back.days, net: r.net + back.net, goods: `${r.best?.good || '-'}/${back.best?.good || '-'}` });
  }
  loops.sort((x, y) => y.net / y.days - x.net / x.days);
  // Same-market flip: buy n then sell n in one place.
  let flip = -Infinity;
  for (const a of M) for (const g of CL.trade.goods()) {
    const q = CL.trade.quote(c, a.id, g.id, 10, 'buy');
    const s0 = c.markets[a.id][g.id];
    c.markets[a.id][g.id] = q.scarcity;
    const back = CL.trade.quote(c, a.id, g.id, 10, 'sell');
    c.markets[a.id][g.id] = s0;
    flip = Math.max(flip, back.total - q.total);
  }
  return { rank, share: CL.character.effect('trade', c), room, perDay, byNet, loops, flip, profitable: byNet.filter((r) => r.net > 0).length, all: routes.length };
}

console.log(`A company of ${soldiers} levies (wagons ${setup(0).CL.trade.capacity(setup(0).c)} weight)`);
for (const rank of ranks) {
  const r = run(rank);
  console.log(`\nTrade rank ${rank} (prices ${Math.round(r.share * 100)}% better); upkeep ${r.perDay.toFixed(1)} crowns a day; ${r.profitable} of ${r.all} one-way routes pay after the road; best same-market flip ${r.flip}`);
  for (const x of r.byNet.slice(0, top)) console.log(`  ${x.a} → ${x.b}: ${x.best.n} ${x.best.good}, ${x.best.gross} gross, ${x.days.toFixed(2)} days, net ${Math.round(x.net)} (${Math.round(x.net / Math.max(0.25, x.days))}/day)`);
  console.log('  round trips (best goods each way):');
  for (const l of r.loops.slice(0, 5)) console.log(`    ${l.a} ⇄ ${l.b} (${l.goods}): ${l.days.toFixed(2)} days, net ${Math.round(l.net)} (${Math.round(l.net / l.days)}/day)`);
}

// A loop kept up for `--loop-days` (default 30): A→B→A again and again, real buys and sells, the markets
// recovering by day (js/trade.js drift). What a merchant who found one good loop earns, sustained.
function sustain(rank, aId, bId, days) {
  const { CL, c } = setup(rank);
  const A = CL.content.get('settlements', aId);
  const B = CL.content.get('settlements', bId);
  const perDay = CL.upkeep.dailyRations(c) * CL.upkeep.rationPrice(c) + CL.upkeep.weeklyWages(c) / 7;
  const start = c.gold;
  let at = A;
  let to = B;
  let t = 0;
  const legs = [];
  while (t < days) {
    const room = CL.trade.capacity(c) - CL.trade.cargoWeight(c);
    let best = null;
    for (const g of CL.trade.goods()) {
      const l = leg(CL, c, at, to, g.id, room);
      if (l.n && (!best || l.gross > best.gross)) best = l;
    }
    if (best) CL.trade.buy(c, at.id, best.good, best.n);
    const d = rideDays(CL, c, at, to);
    t += d;
    CL.trade.drift(c, d);
    c.gold -= perDay * d;
    for (const [g, n] of Object.entries({ ...c.cargo })) CL.trade.sell(c, to.id, g, n);
    legs.push(best ? best.gross : 0);
    [at, to] = [to, at];
  }
  return { perDay: (c.gold - start) / t, first: legs.slice(0, 2), last: legs.slice(-2) };
}
const loopDays = Number(flag('--loop-days', 30));
console.log(`\nLoops kept up for ${loopDays} days (crowns a day after food and wages; gross of the first and last legs):`);
for (const rank of ranks) {
  const pairs = [['ashby', 'lucco'], ['vessara', 'eldmoor'], ['eastwatch', 'highmere'], ['stonebridge', 'eastwatch']];
  console.log(`  rank ${rank}: ${pairs.map(([a, b]) => { const s = sustain(rank, a, b, loopDays); return `${a}⇄${b} ${Math.round(s.perDay)}/day (${s.first.join(',')} → ${s.last.join(',')})`; }).join('; ')}`);
}

// A touring trader for `--loop-days`: at each market it sells all it carries, then picks the next market
// and good with the best net a day (gross over the ride, after food and wages), and goes. Known prices
// everywhere (an upper bound: the player and the merchant only know markets they have seen).
function tour(rank, days, startId = 'stonebridge') {
  const { CL, c } = setup(rank);
  const M = markets(CL);
  const perDay = CL.upkeep.dailyRations(c) * CL.upkeep.rationPrice(c) + CL.upkeep.weeklyWages(c) / 7;
  let at = CL.content.get('settlements', startId);
  const start = c.gold;
  let t = 0;
  let stops = 0;
  while (t < days) {
    for (const [g, n] of Object.entries({ ...c.cargo })) CL.trade.sell(c, at.id, g, n);
    const room = CL.trade.capacity(c);
    let best = null;
    for (const b of M) {
      if (b === at) continue;
      const d = Math.max(0.1, rideDays(CL, c, at, b));
      for (const g of CL.trade.goods()) {
        const l = leg(CL, c, at, b, g.id, room);
        const rate = (l.gross - perDay * d) / d;
        if (!best || rate > best.rate) best = { b, l, d, rate };
      }
    }
    if (best.l.n) CL.trade.buy(c, at.id, best.l.good, best.l.n);
    t += best.d;
    CL.trade.drift(c, best.d);
    c.gold -= perDay * best.d;
    at = best.b;
    stops++;
  }
  return { perDay: (c.gold - start) / t, stops };
}
console.log(`\nA touring trader for ${loopDays} days, knowing every price (crowns a day after food and wages):`);
for (const rank of ranks) {
  const s = tour(rank, loopDays);
  console.log(`  rank ${rank}: ${Math.round(s.perDay)}/day over ${s.stops} stops`);
}

// Basic: the merchant follower with a budget, the company riding a circuit of markets (each visited
// in turn, the same circuit again and again), the hero trading nothing. Budget growth a day, less the wage.
function follower(rank, days, circuit, preset = 'cautious', budget = 1000) {
  const { CL, c } = setup(rank);
  CL.ui.message = () => {};
  const places = circuit.map((id) => CL.content.get('settlements', id));
  Object.assign(c.world, { x: places[0].mapX, y: places[0].mapY, location: places[0].id });
  CL.merchant.hire(c);
  CL.merchant.setPreset(c, preset);
  CL.merchant.fund(c, budget);
  const worth = () => CL.accounts.balance(c, 'budget:merchant') + Object.values(c.followers.merchant.paid).reduce((a, b) => a + b, 0);
  let t = 0;
  let i = 0;
  while (t < days) {
    const at = places[i % places.length];
    const to = places[(i + 1) % places.length];
    Object.assign(c.world, { x: at.mapX, y: at.mapY, location: at.id });
    CL.merchant.visit(c);
    const d = rideDays(CL, c, at, to);
    t += d;
    c.day += d;
    CL.trade.drift(c, d);
    i++;
  }
  return { perDay: (worth() - budget) / t - CL.merchant.WAGE / 7 };
}
const circuits = {
  march: ['stonebridge', 'oakford', 'brackenfield', 'highmere', 'eastwatch', 'redfield', 'dunmarsh', 'saltmere'],
  west: ['ashby', 'lucco', 'fernley', 'marenna', 'vessara', 'oakford', 'stonebridge'],
};
console.log(`\nThe merchant follower (Basic) with 1,000 crowns, riding a circuit for ${loopDays} days (crowns a day, less the wage):`);
for (const rank of ranks) {
  console.log(`  rank ${rank}: ${Object.entries(circuits).map(([k, v]) => ['cautious', 'bold'].map((p) => `${k} ${p} ${Math.round(follower(rank, loopDays, v, p).perDay)}`).join(', ')).join('; ')}`);
}
