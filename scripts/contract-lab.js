// P12-19: what each contract kind is worth after the road and the battle. For three companies (a
// beginner's, a middling and a veteran one) and every board, many offers of each kind are rolled as the
// board rolls them (js/contracts.js makeOffer). Each is valued as a player who takes it would meet it:
//   days     the ride: a hunt to the camp and back to the giver; an escort at the caravan's pace; a
//            delivery or envoy at the company's own speed (the next work is found where it ends);
//   odds     the auto-resolve odds against the band or ambush (js/autoresolve.js winChance);
//   losses   the soldiers expected to die (fall chance × the share the surgeon cannot save, 0.3), each
//            valued at what it costs to hire and train again (T1 15, T2 40, T3 100);
//   net      odds × pay − losses − food and wages for the days; a lost fight pays nothing and costs
//            more men (the loser's fall chance).
// Reported per kind: the share of offers a careful player would take (odds ≥ 50%), the mean odds of
// those, pay, days, net and net a day, the deadline used (days / limit), XP a day and renown.
//   node scripts/contract-lab.js [offers=12] [--json]
const { loadGame } = require('../tests/helpers/load');

const args = process.argv.slice(2);
const OFFERS = Number(args.find((a) => /^\d+$/.test(a)) || 12);
const KILLED = 0.3;
const COST = { T1: 15, T2: 40, T3: 100 };

const COMPANIES = {
  beginner: { levy: 6 },
  middling: { levy: 8, footman: 8, hunter: 4 },
  veteran: { footman: 15, hunter: 5, guard: 12, longbowman: 8 },
};

function setup(company, seed) {
  const { CL } = loadGame({ seed, party: false, mapSpeed: null });
  const c = CL.campaign;
  c.roster.length = 0;
  for (const [id, n] of Object.entries(company)) for (let i = 0; i < n; i++) CL.save.addSoldier(c, id);
  c.gold = 1e6;
  return { CL, c };
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function value(CL, c, o) {
  const t = CL.content.get('contracts', o.template);
  const A = CL.autoresolve;
  const W = CL.world;
  const giver = CL.content.get('settlements', o.giver);
  const speed = W.speedOf(null, c) * 24; // map units a day
  const caravan = Object.values(CL.content.table('party_templates')).find((x) => x.kind === 'caravan');
  const caravanPace = W.baseOf(caravan) * W.sizeFactor(3) * 24;
  let days;
  if (t.kind === 'hunt') days = (2 * W.mapDist(giver.mapX, giver.mapY, o.x, o.y)) / speed;
  else {
    const to = CL.content.get('settlements', o.to);
    const d = W.mapDist(giver.mapX, giver.mapY, to.mapX, to.mapY);
    days = d / (t.kind === 'escort' ? Math.min(speed, caravanPace) : speed);
  }
  const perDay = CL.upkeep.dailyRations(c) * CL.upkeep.rationPrice(c) + CL.upkeep.weeklyWages(c) / 7;
  const soldiers = c.roster.map((s) => COST[CL.content.troop(s.troop).tier] || 15);
  const lossOf = (chance) => chance * KILLED * soldiers.reduce((a, b) => a + b, 0);
  let odds = 1;
  let loss = 0;
  if (o.troops) {
    const pp = A.playerPower(c);
    const pe = A.troopsPower(o.troops);
    odds = A.winChance(pp, pe);
    loss = odds * lossOf(A.lossChance(A.WINNER_LOSS, pp, pe)) + (1 - odds) * lossOf(A.lossChance(A.LOSER_LOSS, pp, pe));
  }
  const pay = o.reward.gold - (o.deposit || 0);
  const net = odds * pay - loss - perDay * days;
  return { kind: o.template, pay, days, odds, loss, net, upkeep: perDay * days, xp: odds * o.reward.xp, renown: odds * o.reward.renown, used: days / o.days, size: o.troops ? Object.values(o.troops).reduce((a, b) => a + b, 0) : 0 };
}

function run(name) {
  const rows = [];
  for (let seed = 1; seed <= OFFERS; seed++) {
    const { CL, c } = setup(COMPANIES[name], seed);
    const boards = Object.values(CL.content.table('settlements')).filter((s) => CL.contracts.offersContracts(s.id));
    for (const s of boards) for (const id of ['bandit_hunt', 'escort', 'delivery']) rows.push(value(CL, c, CL.contracts.makeOffer(c, s.id, id)));
  }
  const out = {};
  for (const kind of ['bandit_hunt', 'escort', 'delivery']) {
    const all = rows.filter((r) => r.kind === kind);
    const taken = all.filter((r) => r.odds >= 0.5);
    out[kind] = {
      offers: all.length,
      taken: taken.length / all.length,
      odds: mean(taken.map((r) => r.odds)),
      size: mean(taken.map((r) => r.size)),
      pay: mean(taken.map((r) => r.pay)),
      days: mean(taken.map((r) => r.days)),
      loss: mean(taken.map((r) => r.loss)),
      upkeep: mean(taken.map((r) => r.upkeep)),
      net: mean(taken.map((r) => r.net)),
      netDay: mean(taken.map((r) => r.net)) / Math.max(0.05, mean(taken.map((r) => r.days))),
      losing: taken.filter((r) => r.net < 0).length / Math.max(1, taken.length),
      xpDay: mean(taken.map((r) => r.xp)) / Math.max(0.05, mean(taken.map((r) => r.days))),
      used: Math.max(0, ...all.map((r) => r.used)),
    };
  }
  return out;
}

const result = Object.fromEntries(Object.keys(COMPANIES).map((n) => [n, run(n)]));
if (args.includes('--json')) console.log(JSON.stringify(result, null, 1));
else {
  const f = (n, d = 0) => n.toFixed(d);
  console.log('company   kind         taken  odds  band  pay  days  losses  upkeep  net  net/day  losing  xp/day  deadline-used');
  for (const [n, kinds] of Object.entries(result)) {
    for (const [k, r] of Object.entries(kinds)) {
      console.log(`${n.padEnd(9)} ${k.padEnd(12)} ${f(r.taken * 100).padStart(4)}%  ${f(r.odds * 100).padStart(3)}%  ${f(r.size, 1).padStart(4)}  ${f(r.pay).padStart(4)}  ${f(r.days, 2).padStart(4)}  ${f(r.loss).padStart(6)}  ${f(r.upkeep).padStart(6)}  ${f(r.net).padStart(4)}  ${f(r.netDay).padStart(6)}  ${f(r.losing * 100).padStart(5)}%  ${f(r.xpDay).padStart(6)}  ${f(r.used * 100).padStart(4)}%`);
    }
  }
}

// --world: a living world (its parties, armies and events) for 90 days; every 3 days each board's
// offers are rolled afresh: how often the world shapes them (raids, war, short, rush), and how many
// boards have a fight a beginner would take.
if (args.includes('--world')) {
  const { CL } = loadGame({ seed: 3, worldParties: true, worldEvents: true, mapSpeed: null });
  const c = CL.campaign;
  c.food = 1e4;
  c.gold = 1e6;
  const count = { offers: 0, raids: 0, war: 0, short: 0, rush: 0 };
  const boards = Object.values(CL.content.table('settlements')).filter((s) => CL.contracts.offersContracts(s.id));
  for (let day = 0; day < 90; day += 3) {
    for (let i = 0; i < 12; i++) CL.party.advanceDays(0.25);
    for (const s of boards) for (const id of ['bandit_hunt', 'escort', 'delivery']) {
      const o = CL.contracts.makeOffer(c, s.id, id);
      count.offers++;
      if (o.why) count[o.why]++;
    }
  }
  console.log('world, 90 days:', Object.fromEntries(Object.entries(count).map(([k, v]) => [k, k === 'offers' ? v : `${((v / count.offers) * 100).toFixed(1)}%`])));
}
