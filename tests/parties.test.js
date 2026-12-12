// World parties, auto-resolve and encounter choices (GDD §7–8; Gate C step 6).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const kinds = (CL) => CL.campaign.parties.map((p) => CL.content.get('party_templates', p.template).kind);
const count = (list, k) => list.filter((x) => x === k).length;

/** Put a band right next to the player on open ground and make it notice them. */
function ambushSetup(opts = {}) {
  const env = loadGame(opts);
  const { CL } = env;
  const c = CL.campaign;
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: 75, y: 20 }); // open grass, north-east
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { x: 76, y: 20, troops: { looter: 5, reaver: 2 }, tx: null, ty: null });
  CL.game.partyId = p.id;
  CL.game.siteId = null;
  return { ...env, p };
}

test('a new world has its bands, patrols by holdings and caravans (W-05b)', () => {
  const { CL } = loadGame({ worldParties: true });
  const k = kinds(CL);
  const want = (kind) => Object.values(CL.content.table('party_templates')).filter((t) => t.kind === kind).reduce((n, t) => n + t.count, 0);
  assert.equal(count(k, 'bandit'), want('bandit'));
  assert.equal(count(k, 'patrol'), want('patrol'));
  assert.equal(count(k, 'caravan'), want('caravan'));
  assert.deepEqual([want('bandit'), want('patrol'), want('caravan')], [18, 18, 8]); // P10-02: the coast's and the fells'
  for (const p of CL.campaign.parties) {
    const t = CL.content.get('party_templates', p.template);
    if (t.kind === 'lord') continue; // sized by what the lord holds (P8-01, tests/lords.test.js)
    // P9-B3: beyond the story's own land the template's numbers are this many times bigger.
    const k = CL.world.regionAt(p.x, p.y)?.home ? 1 : CL.world.armies().beyondHome;
    for (const [id, n] of Object.entries(p.troops)) {
      const [lo, hi] = t.troops[id];
      assert.ok(n >= Math.max(1, Math.round(lo * k)) && n <= Math.round(hi * k), `${t.id} ${id}=${n} (×${k})`);
    }
  }
});

test('the seeded RNG makes worlds reproducible', () => {
  const a = loadGame({ worldParties: true, seed: 777 }).CL.campaign.parties;
  const b = loadGame({ worldParties: true, seed: 777 }).CL.campaign.parties;
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const c = loadGame({ worldParties: true, seed: 778 }).CL.campaign.parties;
  assert.notEqual(JSON.stringify(a), JSON.stringify(c));
});

test('GDD §7 power: profile powers, the hero (from real stats), and Tactics', () => {
  const { CL } = loadGame(); // fixture: Farmhand + 3 levies + 2 hunters
  const A = CL.autoresolve;
  CL.tuning.set('melee.accuracy', false); // P12-14: the formula alone (a blow's chance to land: tests/battle-tuning.test.js)
  assert.equal(A.troopsPower({ looter: 3, reaver: 2 }), 3 * A.troopPower('looter') + 2 * A.troopPower('reaver'));
  const p = CL.profile.resolve({ hero: CL.campaign, equipment: CL.gear.kitFor(CL.campaign, CL.campaign.equipment, CL.gear.bestLoadout(CL.campaign)), carried: CL.campaign.equipment });
  const hero = (p.hp * (p.damage / p.cooldown.hero) * (1 + A.ARMOUR_FACTOR * p.armor)) / (45 * (7 / 0.74) * 1.08) * 0.6 * 1.5; // P12-14: the hero counts 0.6 (1.05 before); P12-27: in the world's judgements (the odds: odds.hero, 1)
  assert.ok(Math.abs(A.heroPower(CL.campaign, A.WORLD_HERO) - hero) < 1e-9);
  assert.ok(Math.abs(A.heroPower() - hero / 0.6) < 1e-9, 'P12-27: Simulate weighs the whole hero');
  const k = A.COMPANY_FACTOR; // the company's soldiers fight in ranks (V2-T2)
  assert.equal(k, 1.2); // P12-24: 1.5 before
  const soldiers = 3 * A.troopPower('levy') + 2 * A.troopPower('hunter');
  const tactics = 1 + CL.character.effect('tactics'); // P12-09: Tactics 1, a beginner's 3%
  assert.ok(Math.abs(A.playerPower() - (hero + soldiers * k) * tactics) < 1e-9);
  CL.campaign.roster[0].woundedUntil = 5;
  assert.ok(Math.abs(A.playerPower() - (hero + (soldiers - A.troopPower('levy')) * k) * tactics) < 1e-9, 'wounded do not fight');
  CL.character.unequip('offhand');
  assert.ok(Math.abs(A.heroPower(CL.campaign, A.WORLD_HERO) - hero / 1.5) < 1e-9, 'no shield, less power');
  CL.character.equip('oak_shield');
  CL.campaign.character.skills.tactics = 20;
  const at20 = 1 + CL.character.effect('tactics', null, { rank: 20 });
  assert.ok(Math.abs(A.playerPower() - (hero + (soldiers - A.troopPower('levy')) * k) * at20) < 1e-9);
  assert.ok(at20 > 1.28 && at20 < 1.3, 'P12-09: about +29% at 20');
  assert.ok(Math.abs(CL.character.effect('tactics', null, { rank: 25 }) - 0.3) < 1e-12, 'at most +30%, at the ceiling');
  assert.equal(A.winChance(1, 100), 0.1);
  assert.equal(A.winChance(100, 1), 0.9);
  assert.equal(A.winChance(5, 5), 0.5);
});

test('off-screen fights: the loser is destroyed and the winner always takes losses', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  for (let i = 0; i < 20; i++) {
    const a = { troops: { footman: 4, hunter: 3 } };
    const b = { troops: { looter: 3 } };
    const r = CL.autoresolve.resolveParties(c, a, b);
    assert.ok(r.winnerLosses >= 1);
  }
});

test('a winner left with no troops is removed too (no empty parties on the map)', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const caravan = CL.parties.spawn(c, 'valedorn_caravan');
  const band = CL.parties.spawn(c, 'bandits');
  Object.assign(caravan, { x: 30, y: 30, troops: { levy: 1 } });
  Object.assign(band, { x: 30, y: 30, troops: { looter: 1 } });
  c.world.location = 'stonebridge';
  CL.parties.tick(c, 0.25);
  assert.ok(c.parties.every((p) => CL.parties.troopCount(p) > 0), 'no empty party left behind');
  assert.ok(!c.parties.includes(caravan) || !c.parties.includes(band), 'one side lost');
});

test('caravans deliver goods (cheaper at the destination); robbed caravans make them scarcer', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.food = 999;
  const car = CL.parties.spawn(c, 'valedorn_caravan');
  const t = CL.content.get('party_templates', 'valedorn_caravan');
  const dest = t.route[(car.routeIndex + 1) % t.route.length];
  const good = car.good;
  const before = c.markets[dest][good];
  for (let i = 0; i < 200 && car.routeIndex !== t.route.indexOf(dest); i++) CL.parties.tick(c, 0.5);
  assert.ok(c.markets[dest][good] < before, `${dest} ${good}: ${before} → ${c.markets[dest][good]}`);

  // Now a band intercepts the next leg.
  const next = t.route[(car.routeIndex + 1) % t.route.length];
  const g2 = car.good;
  c.markets[next][g2] = 1.0;
  const band = CL.parties.spawn(c, 'bandits');
  Object.assign(band, { x: car.x, y: car.y, troops: { reaver: 9 * 3 } }); // P9-B3: a caravan beyond the March has more guards
  CL.parties.tick(c, 0.25);
  assert.equal(c.parties.includes(car), false, 'caravan robbed');
  assert.ok(c.markets[next][g2] > 1.0);
});

test('bands hunt a weak player on the open map and catch them', () => {
  const { CL, p } = ambushSetup();
  CL.campaign.roster = []; // a lone hero is easy prey
  p.troops = { looter: 8, reaver: 4 }; // a band hunts only a company it outmatches 3 to 1 (P12-12, P12-14)
  CL.game.mode = 'map';
  assert.equal(CL.parties.wantsPlayer(CL.campaign, p), true);
  const id = CL.parties.tick(CL.campaign, 0.5);
  assert.equal(id, p.id);
  assert.equal(CL.game.contactParty, p.id);
});

test('bands leave strong parties, players inside settlements, and recently escaped players alone', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  CL.game.mode = 'map';
  for (let i = 0; i < 20; i++) CL.save.addSoldier(c, 'guard');
  assert.equal(CL.parties.wantsPlayer(c, p), false, 'too strong');
  c.roster = [];
  c.world.location = 'stonebridge';
  assert.equal(CL.parties.wantsPlayer(c, p), false, 'safe in town');
  c.world.location = null;
  p.ignoreUntil = c.day + 1;
  assert.equal(CL.parties.wantsPlayer(c, p), false, 'cooldown');
});

test('an ambush interrupts travel and opens the encounter', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  c.roster = [];
  p.troops = { looter: 8, reaver: 4 }; // a band hunts only a company it outmatches 3 to 1 (P12-12, P12-14)
  CL.game.partyId = null;
  CL.game.mode = 'map';
  CL.world.click(...CL.world.toPx(90, 20));
  for (let t = 0; t < 30 && CL.game.mode === 'map'; t += 0.05) CL.world.update(0.05);
  assert.equal(CL.game.mode, 'encounter');
  assert.equal(CL.game.partyId, p.id);
  assert.equal(CL.game.travel, null);
});

test('negotiate: pay the toll, or intimidate a much weaker band', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  const e = CL.parties.current();
  const n = CL.parties.negotiation(c, e);
  assert.equal(n.kind, 'toll');
  assert.equal(n.cost, Math.round((20 + 4 * 7) * (1 - CL.character.effect('bargaining', c))), 'P12-09: Charisma bargains it down');
  assert.equal(n.cost, 47);
  const gold = c.gold;
  assert.equal(CL.parties.negotiate(), true);
  assert.equal(c.gold, gold - 47);
  assert.ok(p.ignoreUntil > c.day);
  assert.equal(CL.game.mode, 'map');

  p.troops = { looter: 1 };
  CL.game.partyId = p.id;
  assert.equal(CL.parties.negotiation(c, CL.parties.current()).kind, 'intimidate');
  const g2 = c.gold;
  CL.parties.negotiate();
  assert.equal(c.gold, g2, 'free');
});

test('retreat odds follow the GDD speed formula', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  const e = CL.parties.current();
  // P12-11: by the ratio of the two effective speeds; P12-12: 2.5 a unit of ratio, within 0.15–0.85.
  const W = CL.world;
  const odds = () => Math.min(0.85, Math.max(0.15, 0.5 + 2.5 * (W.speedOf(null, c) / W.speedOf(p, c) - 1)));
  assert.ok(Math.abs(CL.parties.retreatChance(c, e) - odds()) < 1e-9);
  assert.ok(CL.parties.retreatChance(c, e) > 0.5, 'an unladen player outruns an ordinary band on the same ground');
  c.cargo = { tools: 23 }; // 69/70 weight: heavily laden
  assert.ok(CL.parties.retreatChance(c, e) < 0.45);
  Object.assign(p, { x: 70, y: 80 }); // band in the forest (slow)
  c.cargo = {};
  assert.ok(Math.abs(CL.parties.retreatChance(c, CL.parties.current()) - odds()) < 1e-9);
  assert.ok(CL.parties.retreatChance(c, CL.parties.current()) > 0.6, 'the band slowed by the forest');
  // Slowing everyone alike changes nothing by itself.
  const before = CL.parties.retreatChance(c, CL.parties.current());
  CL.tuning.set('move.player', 1.6);
  CL.tuning.set('move.npcScale', 0.5);
  assert.ok(Math.abs(CL.parties.retreatChance(c, CL.parties.current()) - before) < 1e-9);
  CL.tuning.reset();
});

test('a failed retreat forces the battle against exactly that band', () => {
  const { CL, p } = ambushSetup();
  CL.campaign.rngSeed = 1;
  // Find a seed whose first roll fails the retreat.
  const chance = CL.parties.retreatChance(CL.campaign, CL.parties.current());
  let seed = 1;
  for (; seed < 500; seed++) {
    CL.campaign.rngSeed = seed;
    if (CL.autoresolve.next(CL.campaign) >= chance) break;
  }
  CL.campaign.rngSeed = seed;
  assert.equal(CL.parties.retreat(), false);
  assert.equal(CL.game.mode, 'battle');
  const looters = CL.game.enemies.filter((x) => x.troop === 'looter').length;
  const reavers = CL.game.enemies.filter((x) => x.troop === 'reaver').length;
  assert.deepEqual([looters, reavers], [p.troops.looter, p.troops.reaver]);
});

test('a band on the map fights as one army sharing the field (P9-B2); a story band keeps its waves of up to 8', () => {
  const { CL } = loadGame();
  const t = CL.content.get('party_templates', 'bandits');
  const size = (w) => Object.values(w).reduce((a, b) => a + b, 0);
  const army = CL.parties.battleDef(t, { looter: 7, reaver: 4 });
  assert.equal(army.share, true);
  assert.deepEqual(Array.from(army.waves, size), [11]);
  const story = CL.parties.battleDef(t, { looter: 7, reaver: 4 }, 'open_country', { share: false });
  assert.equal(story.share, undefined);
  assert.deepEqual(Array.from(story.waves, size), [8, 3]);
});

test('auto-resolve win: band destroyed, reward paid, someone always falls, exactly once', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  for (let i = 0; i < 6; i++) CL.save.addSoldier(c, 'footman');
  // Find a seed that wins.
  let seed = 1;
  for (; seed < 500; seed++) {
    c.rngSeed = seed;
    const pp = CL.autoresolve.playerPower(c);
    const pe = CL.autoresolve.troopsPower(p.troops);
    if (CL.autoresolve.next(c) < CL.autoresolve.winChance(pp, pe)) break;
  }
  c.rngSeed = seed;
  const soldiers = c.roster.length;
  const wounded = CL.party.woundedSoldiers().length;
  const r = CL.parties.autoResolve();
  assert.equal(r.win, true);
  assert.equal(c.parties.includes(p), false);
  assert.equal(c.victories, 1);
  assert.ok(r.gold >= 15);
  const lost = soldiers - c.roster.length + (CL.party.woundedSoldiers().length - wounded);
  assert.ok(lost >= 1, 'never a zero-casualty victory');
  assert.equal(CL.game.mode, 'result');
  assert.match(r.html, /Auto-resolved/);
  assert.equal(CL.party.applyBattleResult(c, { battleId: CL.game.battleId, encounter: CL.parties.battleDef(CL.content.get('party_templates', 'bandits'), { looter: 1 }), win: true, kills: 0, killed: [], wounded: [] }), null);
});

test('auto-resolve loss: captured and released; the band survives, weakened', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  c.roster = [];
  p.troops = { reaver: 20 };
  let seed = 1;
  for (; seed < 500; seed++) {
    c.rngSeed = seed;
    if (CL.autoresolve.next(c) >= 0.1) break; // lone hero vs 20 reavers: 10% to win
  }
  c.rngSeed = seed;
  const r = CL.parties.autoResolve();
  assert.equal(r.win, false);
  assert.ok(c.parties.includes(p));
  assert.ok(CL.parties.troopCount(p) < 20);
  assert.ok(p.ignoreUntil > c.day - 1);
  assert.ok(CL.game.releasedAt);
});

test('lair sites offer auto-resolve too', () => {
  const { CL } = loadGame();
  CL.game.siteId = 'looter_camp';
  CL.game.partyId = null;
  const e = CL.parties.current();
  assert.equal(e.kind, 'site');
  assert.deepEqual({ ...e.troops }, { looter: 7 });
  assert.equal(CL.parties.retreatChance(CL.campaign, e), null);
  const r = CL.parties.autoResolve();
  assert.equal(typeof r.win, 'boolean');
  if (r.win) assert.ok(CL.campaign.world.sites.looter_camp.clearedUntil > CL.campaign.day);
});

test('winning a real battle against a band removes it', () => {
  const { CL, p } = ambushSetup();
  CL.parties.attack();
  assert.equal(CL.game.mode, 'battle');
  CL.debugTools.endBattleNow(true);
  assert.equal(CL.campaign.parties.includes(p), false);
});

test('saved parties are validated; older saves get a populated world', () => {
  const { CL } = loadGame();
  const s = CL.save.sanitize({
    version: 2,
    roster: [],
    rngSeed: 42,
    parties: [
      { id: 3, template: 'bandits', x: 50, y: 60, troops: { looter: 4, dragon: 2 }, lair: 'nowhere' },
      { id: 4, template: 'ghosts', x: 1, y: 1, troops: { looter: 1 } },
      { id: 5, template: 'valedorn_caravan', x: 400, y: 10, troops: { levy: 0 } },
      { id: 6, template: 'aurelian_caravan', x: 400, y: -10, troops: { recruit: 2 }, routeIndex: 9, good: 'gold' },
    ],
  });
  assert.equal(s.rngSeed, 42);
  // The lords ride out from their homes on load (P8-01), after the saved parties, with the next ids.
  const regular = s.parties.filter((p) => !p.lordId);
  const lords = s.parties.filter((p) => p.lordId);
  assert.deepEqual(
    Array.from(regular, (p) => p.id),
    [3, 6],
  );
  assert.deepEqual({ ...regular[0].troops }, { looter: 4 });
  assert.equal(regular[0].lair, 'looter_camp');
  assert.deepEqual([regular[1].x, regular[1].y, regular[1].routeIndex, regular[1].good], [350, 0, 3, 'salt']);
  assert.equal(lords.length, 32); // P10-02: the coast's ten lords too
  assert.equal(lords[0].id, 7);
  assert.equal(s.nextPartyId, 7 + lords.length);
  const old = CL.save.sanitize({ version: 2, roster: [] });
  assert.equal(old.parties.filter((p) => !p.lordId).length, 44); // 18 bands, 18 patrols, 8 caravans (P10-02)
  assert.equal(old.parties.filter((p) => p.lordId).length, 32); // P8-01: every lord but the rulers
});

test('waiting on the map passes time', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.food = 100;
  CL.world.leaveSettlement();
  CL.world.toggleWait();
  for (let i = 0; i < 60; i++) CL.world.update(0.05);
  assert.ok(Math.abs(c.day * 24 - 60 * 0.05 * CL.world.rate()) < 1e-6);
  CL.world.toggleWait();
  CL.world.update(0.05);
  assert.ok(Math.abs(c.day * 24 - 12) < 1e-6, 'stopped');
});

test('P12-11: one effective speed: a party moves at CL.world.speedOf, the size and the ground in it', () => {
  const { CL } = loadGame({ party: false });
  const c = CL.campaign;
  const W = CL.world;
  for (const [x, y] of [[125, 70], [70, 80]]) {
    for (const troops of [{ looter: 3 }, { looter: 80 }]) {
      const p = Object.assign(CL.parties.spawn(c, 'bandits'), { x, y, tx: x + 3, ty: y, troops });
      const v = W.speedOf(p, c);
      CL.parties.move(p, 0.1);
      assert.ok(Math.abs(p.x - x - v * 0.1) < 1e-9, `${JSON.stringify(troops)} at ${x},${y}`);
    }
  }
  const small = Object.assign(CL.parties.spawn(c, 'bandits'), { x: 125, y: 70, troops: { looter: 3 } });
  const large = Object.assign(CL.parties.spawn(c, 'bandits'), { x: 125, y: 70, troops: { looter: 80 } });
  assert.ok(W.speedOf(large, c) < W.speedOf(small, c));
  assert.ok(Math.abs(W.speedOf(small, c, 70, 80) / W.speedOf(small, c) - 0.75) < 1e-9, 'the forest, as before');
});

test('the safe opening: bands chase only a company they outmatch, and lose your trail for a day (P12-12)', () => {
  const { CL, p } = ambushSetup();
  const c = CL.campaign;
  c.roster = []; // a lone starting hero
  CL.game.mode = 'map';
  const A = CL.autoresolve;
  const ratio = () => A.troopsPower(p.troops) / A.playerPower(c);
  // P12-14: the line is 3× (1.3 before the hero counted less).
  p.troops = { looter: 6 };
  assert.ok(ratio() > 1 && ratio() < 3, `a stronger band, but not clearly (${ratio().toFixed(2)})`);
  assert.equal(CL.parties.wantsPlayer(c, p), false, 'it does not come looking');
  p.troops = { looter: 8, reaver: 4 };
  assert.ok(ratio() >= 3 && ratio() < 4, `clearly stronger (${ratio().toFixed(2)})`);
  assert.equal(CL.parties.wantsPlayer(c, p), true, 'a band that clearly outmatches you does');
  // Debug moves the line.
  CL.tuning.set('pursuit.ratio', 4);
  assert.equal(CL.parties.wantsPlayer(c, p), false);
  CL.tuning.reset();
  // A lone rider slips an ordinary band on open ground about four times in five.
  CL.game.partyId = p.id;
  const chance = CL.parties.retreatChance(c, CL.parties.current());
  assert.ok(chance > 0.7 && chance <= 0.85, `lone rider's odds ${chance.toFixed(2)}`);
  // Slipped away: the band leaves you alone for a day.
  let seed = 1;
  for (; seed < 500; seed++) {
    c.rngSeed = seed;
    if (A.next(c) < chance) break;
  }
  c.rngSeed = seed;
  CL.game.mode = 'encounter';
  assert.equal(CL.parties.retreat(), true);
  assert.ok(Math.abs(p.ignoreUntil - (c.day + 1)) < 1e-9);
});
