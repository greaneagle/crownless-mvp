// Trading (GDD §9; Gate C step 5).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const GOODS = ['grain', 'salt', 'wool', 'iron', 'cloth', 'tools', 'timber', 'wine', 'flour']; // W-05b: timber and wine; P7-10: flour

test('eight trade goods; every trading settlement has a market, forts do not', () => {
  const { CL } = loadGame();
  assert.deepEqual(
    Array.from(CL.trade.goods(), (g) => g.id),
    GOODS,
  );
  for (const id of ['stonebridge', 'eastwatch', 'oakford', 'highmere', 'brackenfield', 'dunmarsh', 'redfield', 'saltmere']) {
    assert.equal(CL.trade.hasMarket(id), true, id);
  }
  assert.equal(CL.trade.hasMarket('greywall_fort'), false);
  assert.equal(CL.trade.hasMarket(null), false);
});

test('GDD price formula with Trade helping both buying and selling', () => {
  const { CL } = loadGame(); // Farmhand: Trade 1 (P12-09: a beginner's 0.8%)
  const c = CL.campaign;
  const T = CL.trade;
  // Stonebridge grain: base 10 × scarcity 0.95
  assert.equal(T.unitBuyPrice(c, 'stonebridge', 'grain'), 9); // round(9.5 × 0.992 = 9.42)
  assert.equal(T.unitSellPrice(c, 'stonebridge', 'grain'), 8); // round(7.6 × 1.008): P12-18 sells at 0.8 (0.75 before)
  c.character.skills.trade = 11; // P12-09: 8.8% by the steady curve
  assert.equal(T.unitBuyPrice(c, 'stonebridge', 'grain'), 9); // round(8.66)
  // round(8.27) = 8; the rounding guard (sell < buy one step earlier = 9) allows it
  assert.equal(T.unitSellPrice(c, 'stonebridge', 'grain'), 8);
  c.character.skills.trade = 20; // 16%: at most 20%, at the ceiling
  assert.deepEqual([T.unitBuyPrice(c, 'stonebridge', 'grain'), T.unitSellPrice(c, 'stonebridge', 'grain')], [8, 7], 'the guard holds the sale below the purchase');
});

test('no buy/sell exploit in the same town — any good, any town, any Trade level', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  for (const trade of [1, 5, 10, 20]) {
    c.character.skills.trade = trade;
    for (const sid of Object.keys(c.markets)) {
      for (const g of GOODS) {
        for (const qty of [1, 5, 20]) {
          c.markets = T.defaultMarkets();
          const spent = T.quote(c, sid, g, qty, 'buy');
          c.markets[sid][g] = spent.scarcity;
          const earned = T.quote(c, sid, g, qty, 'sell');
          assert.ok(earned.total < spent.total, `${sid} ${g} ×${qty} trade ${trade}: ${spent.total} → ${earned.total}`);
        }
      }
    }
  }
});

test('carrying goods between towns can turn a profit', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  // Cloth is cheap at the Eastwatch river port and dear in Brackenfield.
  const buy = T.quote(c, 'eastwatch', 'cloth', 10, 'buy').total;
  const sell = T.quote(c, 'brackenfield', 'cloth', 10, 'sell').total;
  assert.ok(sell > buy, `cloth: buy ${buy}, sell ${sell}`);
});

test('each unit moves the price; scarcity stays within 0.8–1.4; days restock toward baseline', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  c.gold = 99999;
  c.cargo = {};
  assert.equal(T.buy(c, 'oakford', 'grain', 5).ok, true);
  assert.ok(Math.abs(c.markets.oakford.grain - 0.815) < 1e-9, '+0.003 per unit');
  T.drift(c, 1);
  assert.ok(Math.abs(c.markets.oakford.grain - 0.8135) < 1e-3, 'closes 10% of the gap per day');
  T.drift(c, 60);
  assert.ok(Math.abs(c.markets.oakford.grain - 0.8) < 0.001);
  // P7-10: restocking doesn't depend on how finely time passes (on the map, a few minutes a frame).
  c.markets.oakford.grain = 0.9;
  c.markets.highmere.grain = 0.9;
  T.drift(c, 1);
  const once = c.markets.oakford.grain;
  c.markets.oakford.grain = 0.9;
  for (let i = 0; i < 24 * 60; i++) T.drift(c, 1 / (24 * 60));
  assert.ok(Math.abs(c.markets.oakford.grain - once) < 1e-4, `${c.markets.oakford.grain} vs ${once}`);
  c.roster.push(...Array.from({ length: 60 }, (_, i) => ({ id: 100 + i, troop: 'levy', xp: 0, woundedUntil: null })));
  T.buy(c, 'saltmere', 'tools', 100);
  assert.equal(c.markets.saltmere.tools, 1.4, 'clamped at the top');
  c.markets.saltmere.tools = 0.85;
  T.sell(c, 'saltmere', 'tools', 100);
  assert.equal(c.markets.saltmere.tools, 0.8, 'clamped at the bottom');
});

test('the campaign clock restocks markets', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.food = 100;
  c.markets.oakford.grain = 1.0;
  CL.party.advanceDays(3);
  assert.ok(c.markets.oakford.grain < 1.0 && c.markets.oakford.grain > 0.8);
});

test('transactions are all-or-nothing', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  const snapshot = () => JSON.stringify([c.gold, c.cargo, c.markets]);
  c.gold = 5;
  let before = snapshot();
  assert.equal(T.buy(c, 'stonebridge', 'tools', 1).reason, 'Not enough crowns');
  assert.equal(snapshot(), before);

  c.gold = 99999;
  before = snapshot();
  assert.match(T.buy(c, 'stonebridge', 'tools', 30).reason, /cannot carry/);
  assert.equal(snapshot(), before);

  assert.equal(T.sell(c, 'stonebridge', 'salt', 1).reason, 'You have none to sell');
  assert.equal(T.buy(c, 'greywall_fort', 'salt', 1).reason, 'No market here');
  assert.equal(snapshot(), before);
});

test('cargo capacity grows with soldiers and a horse; a full load slows travel to 70%', () => {
  const { CL } = loadGame({ party: false });
  const c = CL.campaign;
  const T = CL.trade;
  assert.equal(T.capacity(c), 20, 'hero alone');
  for (let i = 0; i < 5; i++) CL.save.addSoldier(c, 'levy');
  assert.equal(T.capacity(c), 70);
  c.equipment.horse = 'nag';
  assert.equal(T.capacity(c), 100);
  c.equipment.horse = null;
  assert.equal(T.loadFactor(c), 1);
  c.cargo = { tools: 10, iron: 20 }; // 30 + 40 = 70
  assert.equal(T.cargoWeight(c), 70);
  assert.ok(Math.abs(T.loadFactor(c) - 0.7) < 1e-9);
  c.cargo = {};
  const free = CL.world.speedAt(75, 20);
  c.cargo = { tools: 10, iron: 20 };
  assert.ok(Math.abs(CL.world.speedAt(75, 20) - free * 0.7) < 1e-9, 'world travel uses the load factor');
});

test('selling gear: half value, quest items protected, equipped gear not in the pack', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  c.inventory = { worn_sword: 2, courier_packet: 1 };
  assert.equal(T.gearPrice(c, 'worn_sword'), 6);
  assert.equal(T.gearPrice(c, 'courier_packet'), 0);
  const gold = c.gold;
  assert.equal(T.sellGear(c, 'stonebridge', 'worn_sword').ok, true);
  assert.equal(c.gold, gold + 6);
  assert.equal(c.inventory.worn_sword, 1);
  assert.equal(T.sellGear(c, 'stonebridge', 'courier_packet').ok, false);
  assert.equal(T.sellGear(c, 'stonebridge', 'oak_shield').ok, false, 'equipped, so not in the pack');
  assert.equal(T.sellGear(c, 'greywall_fort', 'worn_sword').ok, false, 'no market at a fort');
});

test('saved markets and cargo are validated; older saves get default markets', () => {
  const { CL } = loadGame();
  const s = CL.save.sanitize({
    version: 2,
    roster: [],
    markets: { oakford: { grain: 5, salt: 1.1 }, atlantis: { grain: 1 } },
    cargo: { grain: 4, silk: 3, iron: -2, salt: 1.5 },
  });
  assert.equal(s.markets.oakford.grain, 1.4, 'clamped');
  assert.equal(s.markets.oakford.salt, 1.1);
  assert.equal(s.markets.oakford.wool, 0.9, 'baseline for missing values');
  assert.equal('atlantis' in s.markets, false);
  assert.deepEqual({ ...s.cargo }, { grain: 4 });
  const old = CL.save.sanitize({ version: 2, roster: [] });
  assert.equal(old.markets.saltmere.salt, 0.8);
  assert.deepEqual({ ...old.cargo }, {});
});

// ---- P12-18: the spread, where goods sell well, and no endless route ----

test('P12-18: a market pays 0.8 of what it asks (before Trade), set in Debug; flipping in one town still loses', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  c.character.skills.trade = 0;
  assert.equal(CL.tuning.get('trade.sell'), 0.8);
  // Vessara's wine: a dear sale is base × scarcity × 0.8.
  const s = T.scarcity(c, 'vessara', 'wine');
  assert.equal(T.unitSellPrice(c, 'vessara', 'wine'), Math.min(Math.round(36 * s * 0.8), T.unitBuyPrice(c, 'vessara', 'wine', s - 0.003) - 1));
  assert.equal(CL.tuning.set('trade.sell', 0.75), true);
  assert.ok(T.unitSellPrice(c, 'vessara', 'wine') <= Math.round(36 * s * 0.75));
  CL.tuning.reset('trade.sell');
  for (const sid of Object.keys(c.markets)) {
    for (const g of GOODS) {
      const q = T.quote(c, sid, g, 10, 'buy');
      const before = c.markets[sid][g];
      c.markets[sid][g] = q.scarcity;
      assert.ok(T.quote(c, sid, g, 10, 'sell').total < q.total, `${sid} ${g}`);
      c.markets[sid][g] = before;
    }
  }
});

test('P12-18: where a good is usually dear: nearer first, dearer than here, within two days; in words', () => {
  const { CL } = loadGame({ mapSpeed: null });
  const c = CL.campaign;
  const T = CL.trade;
  const list = T.usuallyDear(c, 'stonebridge', 'salt');
  assert.ok(list.length >= 1 && list.length <= 2, JSON.stringify(list));
  for (const x of list) {
    assert.ok(CL.content.get('settlements', x.sid).market.salt >= 1.15, x.sid);
    assert.ok(CL.content.get('settlements', x.sid).market.salt > CL.content.get('settlements', 'stonebridge').market.salt + 0.1, x.sid);
    assert.ok(x.days > 0 && x.days <= 2);
  }
  assert.ok(list.every((x, i) => i === 0 || list[i - 1].days <= x.days), 'nearest first');
  assert.match(T.dearWords(c, 'stonebridge', 'salt'), /^Usually dear in [A-Z][a-z]+ \((\d+ hours|a day|\d+ days)\)( and [A-Z][a-z]+ \((\d+ hours|a day|\d+ days)\))?$/);
  // Nowhere near is dearer for a good this place already sells dear: no words.
  const dearest = GOODS.find((g) => !T.usuallyDear(c, 'vessara', g).length);
  assert.ok(dearest, 'some good has no dearer market near Vessara');
  assert.equal(T.dearWords(c, 'vessara', dearest), '');
});

test('P12-18: one route worked again and again tires both markets: the tenth round trip earns far less than the first', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const T = CL.trade;
  c.gold = 1e6;
  c.character.skills.trade = 0;
  for (let i = 0; i < 20; i++) CL.save.addSoldier(c, 'levy');
  const trip = () => {
    const before = c.gold;
    T.buy(c, 'vessara', 'wine', 40);
    T.drift(c, 0.5); // half a day's ride
    T.sell(c, 'brackenfield', 'wine', c.cargo.wine);
    T.drift(c, 0.5); // and back
    return c.gold - before;
  };
  const first = trip();
  let last = first;
  for (let i = 0; i < 9; i++) last = trip();
  assert.ok(first > 0, `the first trip pays: ${first}`);
  assert.ok(last < first / 3, `the tenth earns far less: ${last} against ${first}`);
});
