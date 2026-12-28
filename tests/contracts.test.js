// Contracts (GDD §4 repeatable work; Gate C step 9): the bandit-hunt lifecycle.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** Fixture campaign standing in Stonebridge with an accepted bandit hunt. */
function withContract(opts) {
  const env = loadGame(opts);
  const { CL } = env;
  const c = CL.campaign;
  c.food = 999;
  assert.equal(CL.contracts.accept(c, 'stonebridge').ok, true);
  const p = CL.parties.find(c, c.contract.partyId);
  return { ...env, c, p };
}

test('only settlements with a contracts board post offers; offers refresh every 3 days', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  assert.ok(CL.contracts.offerAt(c, 'stonebridge'));
  assert.ok(CL.contracts.offerAt(c, 'eastwatch'));
  assert.equal(CL.contracts.offerAt(c, 'oakford'), null);
  assert.equal(CL.contracts.offerAt(c, null), null);
  const o = CL.contracts.offerAt(c, 'stonebridge');
  assert.equal(CL.contracts.offerAt(c, 'stonebridge'), o, 'stable');
  c.day = 3.1;
  assert.notEqual(CL.contracts.offerAt(c, 'stonebridge').id, o.id, 'refreshed');
});

test('the target band is sized to the player and the reward scales with it', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const t = CL.content.get('contracts', 'bandit_hunt');
  for (let i = 0; i < 30; i++) {
    const troops = CL.contracts.rollTroops(c, t);
    const size = Object.values(troops).reduce((a, b) => a + b, 0);
    const A = CL.autoresolve;
    assert.ok(size >= 2 && size <= t.maxTroops, 'P12-27: a band of two at least');
    assert.ok(A.counted(A.troopsPower(troops), size) >= 0.7 * t.strength[0] * A.counted(A.oddsStrength(c), A.playerBodies(c)) || size === t.maxTroops, 'P12-27: at 0.7 of the strength, fighters counted');
  }
  const o = CL.contracts.offerAt(c, 'stonebridge');
  const size = Object.values(o.troops).reduce((a, b) => a + b, 0);
  assert.deepEqual({ ...o.reward }, { gold: 40 + 8 * size, renown: 5, xp: 40 + 5 * size });
});

test('accepting spawns the marked band at the offered camp; one contract at a time', () => {
  const { CL, c, p } = withContract();
  assert.equal(c.contract.status, 'active');
  assert.equal(c.contract.deadline, c.day + c.contract.days);
  assert.ok(c.contract.days >= 2 && c.contract.days <= 4, `${c.contract.days} days`);
  assert.equal(p.contractId, c.contract.id);
  assert.deepEqual({ ...p.troops }, { ...c.contract.troops });
  assert.deepEqual([p.x, p.y], [c.contract.x, c.contract.y]);
  assert.equal(CL.contracts.offerAt(c, 'stonebridge'), null, 'the hunt is taken off the board');
  assert.ok(CL.contracts.offerAt(c, 'stonebridge', 'escort'), 'the other work stays posted');
  assert.match(CL.contracts.accept(c, 'eastwatch').reason, /current contract/);
});

test('contract bands do not take a regular bandit slot', () => {
  const { CL } = loadGame({ worldParties: true });
  const c = CL.campaign;
  CL.contracts.accept(c, 'stonebridge');
  CL.parties.ensure(c);
  const bands = c.parties.filter((p) => p.template === 'bandits');
  assert.equal(bands.filter((p) => !p.contractId).length, 3);
  assert.equal(bands.filter((p) => p.contractId).length, 1);
});

test('the marked band keeps near its camp', () => {
  const { CL, c, p } = withContract();
  CL.world.leaveSettlement();
  c.world.location = 'stonebridge'; // keep the player out of reach
  for (let i = 0; i < 40; i++) CL.parties.tick(c, 1);
  assert.ok(CL.world.mapDist(p.x, p.y, c.contract.x, c.contract.y) <= 6);
});

test('beating the band in battle completes the contract; pay is collected at the giver', () => {
  const { CL, c, p } = withContract({ random: () => 0.99 });
  CL.game.partyId = p.id;
  CL.game.siteId = null;
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  assert.equal(c.contract.status, 'done');
  assert.equal(c.parties.includes(p), false);

  c.world.location = 'eastwatch';
  assert.equal(CL.contracts.collect(c), null, 'only at the giver');
  c.world.location = 'stonebridge';
  const gold = c.gold;
  const renown = c.renown;
  const reward = { ...c.contract.reward };
  const r = CL.contracts.collect(c);
  assert.equal(r.gold, reward.gold);
  assert.equal(c.gold, gold + reward.gold);
  assert.equal(c.renown, renown + reward.renown);
  assert.equal(c.contract, null);
  assert.equal(c.contractsDone, 1);
});

test('auto-resolving the band completes the contract too', () => {
  const { CL, c, p } = withContract();
  for (let i = 0; i < 10; i++) CL.save.addSoldier(c, 'guard');
  CL.game.partyId = p.id;
  CL.game.siteId = null;
  let seed = 1;
  for (; seed < 200; seed++) {
    c.rngSeed = seed;
    if (CL.autoresolve.next(c) < 0.9) break;
  }
  c.rngSeed = seed;
  const r = CL.parties.autoResolve();
  assert.equal(r.win, true);
  assert.equal(c.contract.status, 'done');
});

test('missing the deadline fails the contract: −2 renown, the band stays as an ordinary band', () => {
  const { CL, c, p } = withContract();
  c.renown = 10;
  CL.party.advanceDays(4.5);
  assert.equal(c.contract, null);
  assert.equal(c.renown, 8);
  assert.equal(c.parties.includes(p), true);
  assert.equal(p.contractId, undefined);
});

test('abandoning costs 2 renown; a finished contract cannot be abandoned', () => {
  const { CL, c } = withContract();
  c.renown = 1;
  assert.equal(CL.contracts.abandon(c), true);
  assert.equal(c.renown, 0);
  assert.equal(c.contract, null);
  assert.equal(CL.contracts.abandon(c), false);
});

test('a pyrrhic loss that wipes out the marked band still completes the contract', () => {
  const { CL, c, p } = withContract();
  p.troops = { looter: 1 };
  CL.game.partyId = p.id;
  CL.parties.onBattleResolved(false, p.id, ['looter']);
  assert.equal(c.parties.includes(p), false);
  assert.equal(c.contract.status, 'done', 'the band is broken');
});

test('GDD edge case: the target is destroyed off-screen — the contract is void, no penalty', () => {
  const { CL, c, p } = withContract();
  c.renown = 10;
  const patrol = CL.parties.spawn(c, 'valedorn_patrol');
  Object.assign(patrol, { x: p.x, y: p.y, troops: { guard: 20 } });
  p.troops = { looter: 1 };
  c.world.location = 'stonebridge';
  CL.parties.tick(c, 0.25);
  assert.equal(c.parties.includes(p), false);
  assert.equal(c.contract, null);
  assert.equal(c.renown, 10);
});

test('saved contracts are validated; a hunt whose band is gone is voided', () => {
  const { CL, c } = withContract();
  CL.save.write();
  const saved = JSON.parse(JSON.stringify(c));
  const s = CL.save.sanitize(saved);
  assert.equal(s.contract.status, 'active');
  assert.equal(s.contract.partyId, c.contract.partyId);

  saved.parties = saved.parties.filter((p) => p.id !== c.contract.partyId);
  assert.equal(CL.save.sanitize(saved).contract, null);

  const junk = CL.save.sanitize({ version: 2, roster: [], contract: { template: 'dragon_slaying', giver: 'stonebridge' }, contractOffers: { oakford: { id: 1 } } });
  assert.equal(junk.contract, null);
  assert.deepEqual({ ...junk.contractOffers }, {});
});

test('every contract can be done in time by a company of 100 at the slower travel (P12-12)', () => {
  // The longest journey each kind can ask for, with 100 soldiers, against its time limit: the envoy's
  // ride between the two farthest capitals is the tightest (about 56% at 6.12.0). A deadline set from
  // the journey would be needed only past three quarters.
  const { deadlines } = require('../scripts/travel-lab');
  const rows = deadlines();
  assert.deepEqual(rows.map((r) => r.contract).sort(), ['bandit_hunt', 'delivery', 'envoy', 'escort']);
  for (const r of rows) assert.ok(r.share100 < 0.75, `${r.contract}: ${r.with100Days} days of ${r.limitDays}`);
});

// ---- P12-19: deadlines from the ride, work shaped by the world, the odds shown ----

test('a time limit follows the ride: at least 2.5 times it (a rush, 1.5) plus a margin, within the template', () => {
  const { CL } = loadGame({ party: false, mapSpeed: null });
  const c = CL.campaign;
  for (let i = 0; i < 100; i++) CL.save.addSoldier(c, 'levy');
  const K = CL.contracts;
  const boards = Object.values(CL.content.table('settlements')).filter((s) => K.offersContracts(s.id));
  for (const s of boards) {
    for (const id of ['bandit_hunt', 'escort', 'delivery']) {
      for (let n = 0; n < 5; n++) {
        const o = K.makeOffer(c, s.id, id);
        const t = CL.content.get('contracts', id);
        const to = o.to ? CL.content.get('settlements', o.to) : null;
        const ride = K.rideDays(c, s.id, to ? to.mapX : o.x, to ? to.mapY : o.y, t.kind);
        const rush = o.why === 'rush';
        assert.ok(o.days <= t.timeLimitDays, `${id} from ${s.id}: ${o.days}`);
        assert.ok(o.days >= (rush ? K.DEADLINE.rush.min : K.DEADLINE.min), `${id} from ${s.id}: ${o.days}`);
        assert.ok(ride <= 0.7 * o.days, `${id} from ${s.id}: ${ride.toFixed(2)} days of ${o.days}`);
      }
    }
  }
});

test('a raid near the board makes a hunt better paid; a war puts a bigger ambush on an escort and pays for it', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const K = CL.contracts;
  const plain = K.makeOffer(c, 'stonebridge', 'bandit_hunt');
  assert.equal(plain.why, undefined);
  c.holdings.stonebridge.raided = c.day - 1;
  const hunt = K.makeOffer(c, 'stonebridge', 'bandit_hunt');
  const size = Object.values(hunt.troops).reduce((a, b) => a + b, 0);
  assert.equal(hunt.why, 'raids');
  assert.equal(hunt.reward.gold, Math.round((40 + 8 * size) * K.WORLD.raidPay));
  assert.match(K.whyWords(hunt), /Raiders struck/);
  c.holdings.stonebridge.raided = c.day - 40; // a month ago is past
  assert.equal(K.makeOffer(c, 'stonebridge', 'bandit_hunt').why, undefined);

  const owner = CL.realm.owner('stonebridge', c);
  const foe = CL.realm.realms(c).find((f) => f.id !== owner);
  CL.realm.setRelation(c, owner, foe.id, 'war');
  assert.equal(CL.realm.relation(c, owner, foe.id), 'war');
  const escort = K.makeOffer(c, 'stonebridge', 'escort');
  assert.equal(escort.why, 'war');
  assert.match(K.whyWords(escort), /bigger ambush/);
});

test('a delivery may carry what its destination is short of, and pays more for it', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  for (const sid of Object.keys(c.markets)) for (const g of Object.keys(c.markets[sid])) c.markets[sid][g] = 1.4;
  let o = null;
  for (let i = 0; i < 40 && !o; i++) {
    const x = CL.contracts.makeOffer(c, 'stonebridge', 'delivery');
    if (x.good) o = x;
  }
  assert.ok(o, 'a load of goods');
  assert.equal(o.why, 'short');
  assert.match(CL.contracts.whyWords(o), /is short of/);
  assert.ok(o.reward.gold > o.deposit);
});

test('the odds of a fight are shown before you accept; the reason survives a save', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const K = CL.contracts;
  const o = K.offerAt(c, 'stonebridge');
  const d = K.danger(c, o);
  assert.ok(d.odds > 0 && d.odds < 1);
  assert.equal(d.word, CL.autoresolve.riskWord(d.odds));
  const letter = K.offersAt(c, 'stonebridge').find((x) => x.template === 'delivery');
  assert.equal(K.danger(c, letter), null);
  o.why = 'raids';
  c.contractOffers.stonebridge.escort.why = 'nonsense';
  const s = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(s.contractOffers.stonebridge.bandit_hunt.why, 'raids');
  assert.equal(s.contractOffers.stonebridge.escort.why, undefined);
});

test('the board, the Journal and a scout say what work is posted', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const K = CL.contracts;
  assert.match(K.boardWords(c, 'stonebridge'), /^3 posted/);
  assert.equal(K.boardWords(c, 'oakford'), '');
  c.contractOffers.stonebridge.bandit_hunt.why = 'raids';
  assert.match(K.boardWords(c, 'stonebridge'), /(one pays|\d pay) more than usual/);
  const lines = K.journal(c);
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Stonebridge: /);
  K.accept(c, 'stonebridge', 'delivery');
  assert.match(K.journal(c)[0], /^Your contract: deliver to /);
  K.abandon(c);
  assert.equal(K.scoutWord(c, 'stonebridge'), null, 'no scout, no word');
  c.followers = { ...(c.followers || {}), scout: { name: 'Wren' } };
  assert.match(K.scoutWord(c, 'stonebridge'), /^Scout Wren: the board here has a /);
});
