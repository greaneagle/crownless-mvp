// Hero levels, troop upgrades and the party cap (GDD §5, §7; Gate C step 8).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (v) => JSON.parse(JSON.stringify(v));

test('XP to the next level is round(100 × L^1.35)', () => {
  const { CL } = loadGame();
  const f = CL.character.xpToNext;
  assert.equal(f(1), 100);
  assert.equal(f(2), 255);
  assert.equal(f(9), Math.round(100 * 9 ** 1.35));
});

test('levelling: +1 skill point per level, +1 attribute point every 2nd level', () => {
  const { CL } = loadGame(); // Farmhand, INT 1 (P12-08: a beginner's), the five creation points kept
  const ch = CL.campaign.character;
  CL.tuning.set('ranks.learning', 0); // the curve alone: Intelligence's share has its own test
  assert.equal(CL.character.gainXp(100), 1);
  assert.deepEqual([ch.level, ch.xp, ch.skillPoints, ch.attributePoints], [2, 0, 1, 6]);
  assert.equal(CL.character.gainXp(254), 0);
  assert.equal(CL.character.gainXp(1), 1);
  assert.deepEqual([ch.level, ch.skillPoints, ch.attributePoints], [3, 2, 6]);
  // From level 3: 441 + 650 + 879 + 1124 + 1383 = 4477 ≤ 5000 < 4477 + 1659
  assert.equal(CL.character.gainXp(5000), 5, 'several levels at once');
  assert.equal(ch.level, 8);
});

test('Intelligence adds XP by its curve, at most 20% (P12-09); level 99 is the cap (P12-08)', () => {
  const { CL } = loadGame();
  const ch = CL.campaign.character;
  const C = CL.character;
  assert.deepEqual([1, 6, 20, 25].map((r) => Math.round(C.effect('learning', null, { rank: r }) * 1000) / 1000), [0.02, 0.106, 0.191, 0.2]);
  ch.attributes.int = 6;
  CL.character.gainXp(50);
  assert.equal(ch.xp, Math.round(50 * 1.106), '+10.6% at 6');
  CL.character.gainXp(1e9);
  assert.equal(ch.level, 99);
  assert.equal(ch.xp, 0);
  assert.equal(CL.character.gainXp(500), 0);
});

test('spending points: skills and attributes cap at 20 (P12-08), and STR raises HP', () => {
  const { CL } = loadGame();
  const ch = CL.campaign.character;
  assert.equal(CL.character.spendSkill('leadership'), false, 'no points');
  ch.skillPoints = 2;
  ch.attributePoints = 1;
  assert.equal(CL.character.spendSkill('leadership'), true);
  assert.equal(ch.skills.leadership, 2, 'from a beginner’s 1');
  assert.equal(CL.character.spendSkill('juggling'), false);
  ch.skills.tactics = CL.character.MAX_SKILL;
  assert.equal(CL.character.spendSkill('tactics'), false, 'capped');
  const hp = CL.character.heroCombat().hp;
  assert.equal(CL.character.spendAttribute('str'), true);
  assert.equal(CL.character.heroCombat().hp, hp + 3, 'Strength 2 → 3: 81 → 84 health (P12-09)');
  assert.equal(ch.attributePoints, 0);
});

test('the company limit (P9-B3): 8 + Leadership’s places + Renown/20 + 10 an officer + land, at most 200', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  assert.equal(CL.party.partyCap(), 11, 'P12-09: Leadership 1 brings 3 places');
  // P12-09 (Q-9): the places by the steady curve, whole: 3 at 1, 12 at 4, 31 at 10, 63 at 20, 80 at the ceiling.
  assert.deepEqual([1, 4, 10, 20, 25, 40].map((r) => CL.character.effect('leadership', c, { rank: r })), [3, 12, 31, 63, 80, 80]);
  c.character.skills.leadership = 4;
  assert.equal(CL.party.partyCap(), 20);
  c.renown = 85;
  assert.equal(CL.party.partyCap(), 24, 'renown 85: +4');
  CL.companion.join(c, 'mara');
  assert.equal(CL.party.partyCap(), 34, 'an officer: +10');
  CL.realm.transfer(c, 'oakford', { holder: 'player', reason: 'test' });
  assert.equal(CL.party.partyCap(), 39, 'a village: +5');
  CL.realm.transfer(c, 'westholt_castle', { holder: 'player', reason: 'test' });
  assert.equal(CL.party.partyCap(), 54, 'a fort: +15');
  const parts = CL.party.limitParts(c).parts;
  assert.equal(JSON.stringify(parts), JSON.stringify({ base: 8, leadership: 12, renown: 4, officers: 10, land: 20, friendly: 0 }));
  c.renown = 4000;
  c.character.skills.leadership = 11;
  assert.equal(CL.party.partyCap(), 200, 'the ceiling');
  CL.companion.part?.(c);
  c.companion = null;
  for (const sid of ['oakford', 'westholt_castle']) CL.realm.transfer(c, sid, { holder: CL.realm.rulerOf(CL.realm.owner(sid, c), c), reason: 'test' });
  c.character.skills.leadership = 1;
  c.renown = 0;
  c.gold = 999;
  while (c.roster.length < 11) CL.save.addSoldier(c, 'levy');
  assert.equal(CL.party.recruit('levy'), false, 'full at 11');
});

test('upgrade trees follow the GDD, including the cavalry branches', () => {
  const { CL } = loadGame();
  const opts = (id) => Array.from(CL.party.upgradeOptions(id), (o) => `${o.to}:${o.cost}:${o.xp}:${o.locked ? 'locked' : 'ok'}`);
  assert.deepEqual(opts('levy'), ['footman:25:40:ok', 'hunter:25:40:ok']);
  assert.deepEqual(opts('footman'), ['guard:60:100:ok', 'rider:90:100:ok']);
  assert.deepEqual(opts('spearman'), ['legionary:60:100:ok', 'horse_scout:90:100:ok']);
  assert.deepEqual(opts('recruit'), ['spearman:25:40:ok', 'skirmisher:25:40:ok']);
  assert.deepEqual(opts('hunter'), ['longbowman:60:100:ok']);
  assert.deepEqual(opts('guard'), []);
});

test('upgrading spends XP and gold, skips the wounded and the unready, stops when gold runs out', () => {
  const { CL } = loadGame(); // fixture soldiers 1–3 levies, 4–5 hunters
  const c = CL.campaign;
  const [a, b, d] = c.roster;
  a.xp = 50;
  b.xp = 45;
  b.woundedUntil = 3;
  d.xp = 10;
  c.gold = 40; // enough for one
  assert.equal(CL.party.upgrade('levy', 'footman'), 1);
  assert.deepEqual([a.troop, a.xp, c.gold], ['footman', 10, 15]);
  assert.equal(b.troop, 'levy', 'wounded');
  assert.equal(d.troop, 'levy', 'not enough XP');
  b.woundedUntil = null;
  assert.equal(CL.party.upgrade('levy', 'hunter'), 0, 'not enough gold');
  c.gold = 100;
  assert.equal(CL.party.upgrade('levy', 'hunter'), 1);
  assert.equal(b.troop, 'hunter');
  assert.equal(CL.party.upgrade('footman', 'rider'), 0, 'not enough XP yet');
});

test('battle XP: hero by the strength beaten (P12-23); soldiers who fought, half if wounded, plus their kills', () => {
  const { CL } = loadGame({ random: () => 0.99 });
  const c = CL.campaign;
  CL.tuning.set('ranks.learning', 0); // the rules alone
  const B = CL.character.XP_RULES().battle;
  const own = CL.autoresolve.playerPower(c);
  const r = CL.party.applyBattleResult(c, {
    battleId: 1,
    encounterId: 'looter_band',
    win: true,
    kills: 7,
    killed: [],
    wounded: [2],
    participants: [1, 2, 3],
    soldierKills: { 1: 2 },
    xpBattle: { enemyPower: 7, ownPower: own, heroFelled: 2, lord: false, siteId: null },
  });
  const hard = Math.min(B.ceiling, Math.max(B.floor, Math.sqrt(7 / own)));
  assert.equal(r.xp.victoryXp, Math.round(B.victory * 7 * hard));
  assert.equal(r.xp.personalXp, B.personal * 2);
  assert.equal(r.xp.heroXp, r.xp.victoryXp + r.xp.personalXp);
  const xp = Object.fromEntries(c.roster.map((s) => [s.id, s.xp]));
  assert.deepEqual(xp, { 1: 20 + 10, 2: 10, 3: 20, 4: 0, 5: 0 });
  assert.equal(r.xp.troopXp, 60);

  const r2 = CL.party.applyBattleResult(c, {
    battleId: 2,
    encounterId: 'looter_band',
    win: false,
    kills: 2,
    killed: [],
    wounded: [],
    participants: [4],
    xpBattle: { enemyPower: 2, ownPower: own, heroFelled: 0, lord: false, siteId: null },
  });
  assert.equal(r2.xp.heroXp, Math.round(B.victory * 2 * Math.min(B.ceiling, Math.max(B.floor, Math.sqrt(2 / own))) * B.loss), 'a loss: a small share for those felled');
  assert.equal(c.roster.find((s) => s.id === 4).xp, 8);
});

test('a real battle credits deployed soldiers and their own kills', () => {
  const { CL } = loadGame({ random: () => 0.99 });
  CL.combat.startBattle('looter_band');
  const ally = CL.game.allies[0];
  const foe = CL.game.enemies[0];
  CL.combat.hit(foe, 999, ally);
  assert.equal(ally.kills, 1);
  CL.debugTools.endBattleNow(true);
  const s = CL.campaign.roster.find((x) => x.id === ally.soldierId);
  assert.equal(s.xp, 20 + 5);
  assert.match(CL.game.result.html, /\+\d+ XP/);
});

test('auto-resolve gives XP to the soldiers who took part', () => {
  const { CL } = loadGame();
  CL.game.siteId = 'looter_camp';
  CL.game.partyId = null;
  CL.parties.autoResolve();
  assert.ok(CL.campaign.roster.some((s) => s.xp > 0));
  assert.ok(CL.campaign.character.xp > 0 || CL.campaign.character.level > 1);
});

test('saved level and points are validated', () => {
  const { CL } = loadGame();
  const ch = CL.character.sanitize({ origin: 'scout', level: 120, xp: 30, skillPoints: 3, attributePoints: -1 });
  assert.equal(ch.level, 1, 'out of range → 1');
  assert.equal(ch.xp, 30);
  assert.equal(ch.skillPoints, 3);
  assert.equal(ch.attributePoints, 5, 'a bad number: the creation five (the default)');
  assert.equal(CL.character.sanitize({ origin: 'scout', level: 50 }).level, 50, 'P12-08: 50 is a level now');
  // P12-08: never more points than level 99 brings: 98 skill points; 49 attribute points and the five.
  const many = CL.character.sanitize({ origin: 'scout', skillPoints: 500, attributePoints: 500 });
  assert.deepEqual([many.skillPoints, many.attributePoints], [98, 54]);
});

// ---- P11-03: the budget (D-P11b) ----

test('P12-08: the curve is unchanged to level 10, then RuneScape’s shape scaled by S (P12-23: never below the GDD’s own cost); the grants to 99', () => {
  const { CL } = loadGame();
  const C = CL.character;
  for (let L = 1; L < 10; L++) assert.equal(C.xpToNext(L), Math.round(100 * L ** 1.35));
  for (let L = 10; L < C.MAX_LEVEL; L++) assert.equal(C.xpToNext(L), Math.max(Math.round(100 * L ** 1.35), Math.round((C.CURVE_S * (L + 300 * 2 ** (L / 7))) / 4)), `level ${L}`);
  // Each level costs more than the one before (no dip at 10), and the total doubles about every 7 levels.
  for (let L = 2; L < C.MAX_LEVEL; L++) assert.ok(C.xpToNext(L) > C.xpToNext(L - 1), `level ${L} costs more`);
  assert.ok(Math.abs(C.xpToNext(10) - 2239) < 20, '10 → 11 about what 6.7.0 asked');
  assert.equal(C.xpTotal(10), 8428, 'level 10 as before');
  for (const L of [50, 60, 80]) assert.ok(Math.abs(C.xpTotal(L + 7) / C.xpTotal(L) - 2) < 0.15, `doubles from ${L} to ${L + 7}`); // P12-23: from 50 (the GDD costs to about 36 weigh on the totals below)
  assert.deepEqual([C.xpTotal(25), C.xpTotal(40), C.xpTotal(60), C.xpTotal(99)], [78225, 249075, 1431675, 65235135]); // P12-23: S 5
  const ch = CL.campaign.character;
  const pts = [ch.skillPoints, ch.attributePoints];
  CL.character.gainXp(C.xpTotal(99), CL.campaign, { raw: true });
  assert.equal(ch.level, 99);
  assert.deepEqual([ch.skillPoints - pts[0], ch.attributePoints - pts[1]], [98, 49], 'a skill point a level, an attribute point each even one');
  assert.deepEqual([ch.xp, CL.character.gainXp(1e6)], [0, 0], 'nothing past the cap');
});

test('P12-23: no growth by level (P12-08’s is gone); the debug grant, the multiplier, a source’s weight and the scale', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const ch = CL.campaign.character;
  assert.equal(C.xpGrowth, undefined);
  CL.tuning.set('ranks.learning', 0); // the rules alone
  C.setLevel(17);
  C.gainXp(100);
  assert.equal(ch.xp, 100, 'level 17: the same as level 1');
  C.gainXp(100, CL.campaign, { raw: true });
  assert.equal(ch.xp, 200, 'the debug grant: exactly');
  CL.tuning.set('progression.xpReward', 3);
  C.gainXp(100);
  assert.equal(ch.xp, 500, 'the debug multiplier');
  CL.tuning.set('progression.xp.quest', 2);
  assert.equal(C.award('quest', 10).xp, 60, 'a source’s weight, with the multiplier');
  CL.tuning.set('progression.curveScale', 22);
  assert.equal(C.xpToNext(20), Math.round((22 * (20 + 300 * 2 ** (20 / 7))) / 4), 'the debug scale');
  assert.equal(C.xpToNext(5), Math.round(100 * 5 ** 1.35), 'levels to 10 unchanged by it');
  CL.tuning.reset();
});

test('P12-08: set level (debug) gives that level’s points, less those spent', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const ch = CL.campaign.character;
  ch.skillPoints = 1;
  C.spendSkill('trade');
  C.spendAttribute('str');
  assert.equal(C.setLevel(25), true);
  assert.deepEqual([ch.level, ch.xp, ch.skillPoints, ch.attributePoints], [25, 0, 24 - 1, 5 + 12 - 1]);
  assert.equal(C.setLevel(100), false);
  assert.equal(C.setLevel(1), true);
  assert.deepEqual([ch.skillPoints, ch.attributePoints], [0, 4], 'down again: only the unspent go');
});

test('P11-03: a character at the old cap starts gaining again', () => {
  const { CL } = loadGame();
  const ch = CL.campaign.character;
  CL.character.gainXp(CL.character.xpTotal(10));
  Object.assign(ch, { level: 10, xp: 0 }); // as 5.2.0 left one at its cap
  assert.equal(CL.character.gainXp(CL.character.xpToNext(10)), 1);
  assert.equal(ch.level, 11);
});

test('P11-03: retraining gives back every point spent, and only those; never in battle', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const ch = c.character;
  const start = JSON.parse(JSON.stringify({ a: ch.attributes, s: ch.skills }));
  ch.skillPoints = 4;
  ch.attributePoints = 2;
  for (const k of ['one_handed', 'one_handed', 'polearm', 'leadership']) assert.ok(CL.character.spendSkill(k));
  for (const a of ['str', 'agi']) assert.ok(CL.character.spendAttribute(a));
  ch.attributes.cha += 1; // a story's grant (js/story.js): stays
  CL.game.mode = 'battle';
  assert.equal(CL.character.retrain(c), null, 'not in battle');
  CL.game.mode = 'map';
  assert.deepEqual(JSON.parse(JSON.stringify(CL.character.retrain(c))), { attributes: 2, skills: 4 });
  assert.deepEqual([ch.skillPoints, ch.attributePoints], [4, 2]);
  assert.deepEqual(JSON.parse(JSON.stringify(ch.skills)), start.s, 'the origin’s +1 stays');
  assert.deepEqual(JSON.parse(JSON.stringify(ch.attributes)), { ...start.a, cha: start.a.cha + 1 }, 'the story’s grant stays');
  assert.deepEqual(JSON.parse(JSON.stringify(CL.character.retrain(c))), { attributes: 0, skills: 0 }, 'nothing twice');
});

test('P11-03: the save: the two new skills at 0, spent and training repaired, no migration', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const ch = CL.campaign.character;
  ch.skillPoints = 2;
  C.spendSkill('two_handed');
  ch.training.sword_school = true;
  const back = C.sanitize(JSON.parse(JSON.stringify(ch)));
  assert.equal(back.skills.two_handed, 2);
  assert.deepEqual(JSON.parse(JSON.stringify([back.spent, back.training])), [{ attributes: {}, skills: { two_handed: 1 } }, { sword_school: true }]);
  // An older character: no new skills, no spent, no training; and junk.
  const old = JSON.parse(JSON.stringify(ch));
  delete old.skills.two_handed;
  delete old.skills.polearm;
  delete old.spent;
  delete old.training;
  const o = C.sanitize(old);
  assert.deepEqual([o.skills.two_handed, o.skills.polearm], [1, 1], 'P12-08: a beginner’s 1');
  assert.deepEqual(JSON.parse(JSON.stringify([o.spent, o.training])), [{ attributes: {}, skills: {} }, {}]);
  const junk = C.sanitize({ ...old, level: 20, spent: { attributes: { str: 99 }, skills: { trade: -1, polearm: 'x' } }, training: { '<b>': true, ok_one: 'yes', fine: true } });
  assert.equal(junk.level, 20);
  assert.deepEqual(JSON.parse(JSON.stringify([junk.spent, junk.training])), [{ attributes: {}, skills: {} }, { fine: true }]);
});

// ---- P12-23: XP that grows with your deeds (D-P12t) ----

/** A game whose XP awards are recorded by source; Intelligence's share off (the rules alone). */
function tagged(opts = {}) {
  const env = loadGame({ random: () => 0.5, ...opts });
  const { CL } = env;
  CL.tuning.set('ranks.learning', 0);
  const got = [];
  CL.character.onXp((source, xp) => got.push([source, xp]));
  const by = (src) => got.filter((g) => g[0] === src).reduce((n, g) => n + g[1], 0);
  return { ...env, c: CL.campaign, X: CL.character.XP_RULES(), got, by };
}

test('P12-23: one award per source, tagged; nothing at level 99; Intelligence once', () => {
  const { CL, c, got } = tagged();
  CL.character.award('contract', 40, c);
  CL.character.award('nonsense', 10, c);
  assert.deepEqual(got, [['contract', 40], ['other', 10]]);
  CL.tuning.set('ranks.learning', 1);
  c.character.attributes.int = 20;
  const x = CL.character.award('quest', 100, c).xp;
  assert.equal(x, Math.round(100 * (1 + CL.character.effect('learning', c))), 'Intelligence, once');
  CL.character.setLevel(99, c);
  assert.deepEqual(plain(CL.character.award('battle', 1e6, c)), { xp: 0, levels: 0 }, 'nothing past 99');
  assert.equal(c.character.xp, 0);
});

test('P12-23: battle XP grows with the strength beaten; a crushing win gives little; a lord counts more; a lair cleared again soon gives less', () => {
  const { CL, c, X } = tagged();
  const B = X.battle;
  const xpFor = (f, win = true) => CL.party.battleXp(c, { win, xpBattle: { heroFelled: 0, lord: false, siteId: null, ...f } }).victory;
  const looters = xpFor({ enemyPower: 3, ownPower: 13 });
  const army = xpFor({ enemyPower: 600, ownPower: 700 });
  assert.ok(army > looters * 100, `an army is worth far more: ${looters} → ${army}`);
  assert.ok(xpFor({ enemyPower: 3, ownPower: 400 }) < xpFor({ enemyPower: 3, ownPower: 3 }), 'crushing a band with 150 men gives less');
  assert.equal(xpFor({ enemyPower: 3, ownPower: 1e6 }), Math.round(B.victory * 3 * B.floor), 'never below the floor');
  assert.equal(xpFor({ enemyPower: 100, ownPower: 10 }), Math.round(B.victory * 100 * B.ceiling), 'nor above the ceiling');
  assert.equal(xpFor({ enemyPower: 50, ownPower: 50, lord: true }), Math.round(B.victory * 50 * B.lord));
  assert.equal(xpFor({ enemyPower: 50, ownPower: 50 }, false), Math.round(B.victory * 50 * B.loss), 'a loss: a small share');
  // The same lair again within the window: half, then a quarter; another lair is fresh.
  const lair = [1, 2, 3].map(() => xpFor({ enemyPower: 20, ownPower: 20, siteId: 'burnt_mill' }));
  assert.deepEqual(lair, [400, 200, 100].map((n) => Math.round((n * B.victory) / 20)));
  assert.equal(xpFor({ enemyPower: 20, ownPower: 20, siteId: 'looter_camp' }), 20 * B.victory);
  c.day += CL.world.map().sites.burnt_mill.respawnDays * X.repeat.respawns;
  assert.equal(xpFor({ enemyPower: 20, ownPower: 20, siteId: 'burnt_mill' }), 20 * B.victory, 'after two of its respawns, fresh again');
});

test('P12-23: a fought battle counts the foes the hero felled; an auto-resolved one has no personal part', () => {
  const { CL, c, by } = tagged();
  c.food = 99;
  CL.encounter.begin(c);
  CL.combat.startBattle(CL.content.table('encounters').looter_band);
  const g = CL.game;
  g.godMode = true;
  const foe = g.enemies[0];
  Object.assign(foe, { hp: 1, x: g.hero.x + 30, y: g.hero.y });
  CL.combat.hit(foe, 999, g.hero);
  assert.equal(g.heroFelled, CL.autoresolve.troopPower(foe.troop));
  CL.debugTools.endBattleNow(true);
  assert.equal(by('personal'), Math.round(CL.character.XP_RULES().battle.personal * CL.autoresolve.troopPower(foe.troop)));
  assert.ok(by('battle') > 0);
});

test('P12-23: trade XP from a sale’s realised profit, by its square root; nothing for selling back; the merchant’s at a share', () => {
  const { CL, c, by, X } = tagged();
  c.gold = 10000;
  const sid = c.world.location;
  assert.equal(CL.trade.buy(c, sid, 'grain', 10).ok, true);
  assert.equal(CL.trade.sell(c, sid, 'grain', 10).ok, true);
  assert.equal(by('trade'), 0, 'selling back what was just bought: a loss, no XP');
  // Bought cheap, sold dear: XP by the square root of the profit.
  assert.equal(CL.trade.buy(c, sid, 'grain', 4).ok, true);
  const each = c.cargoPaid.grain;
  c.markets[sid].grain = 1.9; // test setup: grain is dear here now
  const r = CL.trade.sell(c, sid, 'grain', 4);
  assert.equal(by('trade'), Math.round(X.trade.perRoot * Math.sqrt(r.total - each * 4)));
  assert.equal(c.cargoPaid.grain, undefined, 'nothing left, no cost kept');
  // Goods that came another way cost nothing: all of the sale is profit.
  c.cargo.salt = 2;
  const before = by('trade');
  const s = CL.trade.sell(c, sid, 'salt', 2);
  assert.equal(by('trade') - before, Math.round(X.trade.perRoot * Math.sqrt(s.total)));
  // A save keeps what the cargo cost; junk is dropped.
  CL.trade.buy(c, sid, 'grain', 3);
  const back = CL.save.fromRaw({ ...plain(c), cargoPaid: { ...plain(c.cargoPaid), salt: 5, grain: plain(c.cargoPaid).grain } }).campaign;
  assert.deepEqual(plain(back.cargoPaid), { grain: c.cargoPaid.grain });
});

test('P12-23: the daily cap of a farmable source: at most so many times the next level’s cost in a day', () => {
  const { CL, c, X } = tagged();
  const cap = Math.round(X.dailyCap.trade * CL.character.xpToNext(c.character.level));
  let total = 0;
  for (let i = 0; i < 20; i++) total += CL.character.award('trade', 50, c).xp;
  assert.ok(total <= cap + CL.character.xpToNext(c.character.level) * X.dailyCap.trade, `${total} within the day's cap`);
  assert.equal(CL.character.award('trade', 50, c).xp, 0, 'spent for today');
  c.day += 1;
  assert.ok(CL.character.award('trade', 50, c).xp > 0, 'a new day');
  assert.ok(CL.character.award('quest', 1e5, c).xp > 0, 'quests have no cap');
});

test('P12-23: holdings each week by kind, ruling by the realm’s size; a holding lost is remembered', () => {
  const { CL, c, by, X } = tagged({ party: true });
  CL.realm.transfer(c, 'highmere', { holder: 'player', willing: true, reason: 'test' });
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: c.day, window: { start: c.day, days: 10 } });
  CL.fiefs.weeklyXp(c, ['highmere']);
  assert.equal(by('holdings'), X.holdings[CL.realm.holding('highmere', c).kind]);
  assert.equal(by('ruling'), 0, 'not a monarch');
  // Losing a holding is recorded (taking it back within the days gives nothing: tests/sieges.test.js).
  assert.equal(CL.realm.transfer(c, 'highmere', { holder: CL.realm.rulerOf('valedorn', c), reason: 'test' }), true);
  assert.equal(c.xpLog.lost.highmere, c.day);
  const back = CL.save.fromRaw(plain(c)).campaign;
  assert.equal(back.xpLog.lost.highmere, c.day, 'kept in the save');
  // A monarch: the realm's size counts.
  const realm = 'valedorn';
  c.rulers[realm] = 'player';
  CL.fiefs.weeklyXp(c, []);
  const size = Object.values(c.holdings).filter((h) => h.sovereign === realm).length;
  assert.equal(by('ruling'), X.ruling.base + X.ruling.perHolding * size + X.ruling.squared * size * size);
});

test('P12-23: contracts, quests, the mill and tournaments award through their own source', () => {
  const { CL, c, by } = tagged();
  CL.story.apply([{ xp: 40 }], c);
  assert.equal(by('quest'), 40);
  const B = CL.business;
  c.gold = 5000;
  const s = CL.content.table('settlements').oakford;
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'oakford' });
  assert.ok(B.buy(c, 'oakford'));
  assert.equal(B.fund(c, 300), true);
  for (let w = 0; w < 4; w++) B.payday(c, c.day + 7 * (w + 1));
  const b = B.get(c);
  assert.ok(b.profit <= 0 || by('business') > 0, 'a profitable week gives XP');
});

