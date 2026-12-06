// Hero levels, troop upgrades and the party cap (GDD §5, §7; Gate C step 8).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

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

test('battle XP: hero by result and kills; soldiers who fought, half if wounded, plus their kills', () => {
  const { CL } = loadGame({ random: () => 0.99 });
  const c = CL.campaign;
  const r = CL.party.applyBattleResult(c, {
    battleId: 1,
    encounterId: 'looter_band',
    win: true,
    kills: 7,
    killed: [],
    wounded: [2],
    participants: [1, 2, 3],
    soldierKills: { 1: 2 },
  });
  assert.equal(r.xp.heroXp, 25 + 8 * 7);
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
  });
  assert.equal(r2.xp.heroXp, 5 + 4 * 2);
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

test('P12-08: the curve is unchanged to level 10, then RuneScape’s shape scaled by S; the grants to 99', () => {
  const { CL } = loadGame();
  const C = CL.character;
  for (let L = 1; L < 10; L++) assert.equal(C.xpToNext(L), Math.round(100 * L ** 1.35));
  for (let L = 10; L < C.MAX_LEVEL; L++) assert.equal(C.xpToNext(L), Math.round((C.CURVE_S * (L + 300 * 2 ** (L / 7))) / 4), `level ${L}`);
  // Each level costs more than the one before (no dip at 10), and the total doubles about every 7 levels.
  for (let L = 2; L < C.MAX_LEVEL; L++) assert.ok(C.xpToNext(L) > C.xpToNext(L - 1), `level ${L} costs more`);
  assert.ok(Math.abs(C.xpToNext(10) - 2239) < 20, '10 → 11 about what 6.7.0 asked');
  assert.equal(C.xpTotal(10), 8428, 'level 10 as before');
  for (const L of [40, 60, 80]) assert.ok(Math.abs(C.xpTotal(L + 7) / C.xpTotal(L) - 2) < 0.15, `doubles from ${L} to ${L + 7}`);
  assert.deepEqual([C.xpTotal(25), C.xpTotal(40), C.xpTotal(60), C.xpTotal(99)], [82017, 405234, 3006952, 143374569]);
  const ch = CL.campaign.character;
  const pts = [ch.skillPoints, ch.attributePoints];
  CL.character.gainXp(C.xpTotal(99), CL.campaign, { raw: true });
  assert.equal(ch.level, 99);
  assert.deepEqual([ch.skillPoints - pts[0], ch.attributePoints - pts[1]], [98, 49], 'a skill point a level, an attribute point each even one');
  assert.deepEqual([ch.xp, CL.character.gainXp(1e6)], [0, 0], 'nothing past the cap');
});

test('P12-08: the provisional growth: awards past 10 grow as the curve does; the debug multiplier and scale', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const ch = CL.campaign.character;
  assert.deepEqual([C.xpGrowth(1), C.xpGrowth(10), C.xpGrowth(17)], [1, 1, 2]);
  CL.tuning.set('ranks.learning', 0); // the growth alone
  C.setLevel(17);
  C.gainXp(100);
  assert.equal(ch.xp, 200, 'level 17: twice');
  C.gainXp(100, CL.campaign, { raw: true });
  assert.equal(ch.xp, 300, 'the debug grant: exactly');
  CL.tuning.set('progression.xpReward', 3);
  C.gainXp(100);
  assert.equal(ch.xp, 900, 'the debug multiplier');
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
