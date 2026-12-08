// P8-06b · The assault battle: the walled map (wall, gate, ladders, walkway, courtyard; mirrored to
// defend), the way through the wall, the ram, the setups on the walls, holding the courtyard, and the
// result feeding the siege both ways (taken, thrown back without capture, held, fallen).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { headlessUi } = require('./helpers/campaign-bot');

const plain = (v) => JSON.parse(JSON.stringify(v));

test('the walled map: a wall across the field with a gate and one to three ladders; mirrored to defend', () => {
  const { CL } = loadGame();
  for (const n of [1, 2, 3]) {
    const m = CL.arena.assault({ ladders: n });
    const gaps = m.wall.gaps;
    assert.equal(gaps.filter((g) => g.kind === 'ladder').length, n);
    assert.equal(gaps.filter((g) => g.kind === 'gate').length, 1);
    assert.ok(m.obstacles.some((o) => o.gate), 'the gate is shut');
    const walls = m.obstacles.filter((o) => o.look === 'wall');
    assert.equal(walls.length, gaps.length + 1, 'the wall between the gaps');
    for (const g of gaps) for (const w of walls) assert.ok(g.y + g.h / 2 <= w.y || g.y - g.h / 2 >= w.y + w.h, 'no wall in a gap');
    assert.ok(m.spawn.hero.x < m.wall.x, 'attacking: you start outside');
    assert.ok(m.spawn.enemies.x0 > m.wall.x + m.wall.w, 'the defenders behind the wall');
    CL.game.battleMap = m;
    assert.equal(CL.formations.highAt(m.high[0].x, m.high[0].y), true, 'the walkway is high ground');
  }
  const d = CL.arena.assault({ ladders: 2, defend: true });
  assert.ok(d.spawn.hero.x < d.wall.x && d.wall.outside === 1, 'defending: you start in the courtyard, the attackers come from the far side');
  assert.ok(d.spawn.enemies.x0 > d.wall.x + d.wall.w);
  assert.equal(CL.arena.assault({ gateOpen: true }).obstacles.some((o) => o.gate), false, 'a broken gate');
});

test('the way through: a ladder or the broken gate, never the wall; nobody stands in it', () => {
  const { CL } = loadGame();
  const m = CL.arena.assault({ ladders: 1 });
  const w = m.wall;
  const ladder = w.gaps.find((g) => g.kind === 'ladder');
  // From outside to the courtyard: first to the ladder's foot, then through it.
  const a = CL.arena.wayThrough(m, w.x - 300, ladder.y + 200, w.x + 300, ladder.y + 150);
  assert.ok(a.x < w.x && Math.abs(a.y - ladder.y) < 1, 'to the foot of the ladder');
  const b = CL.arena.wayThrough(m, w.centre - 30, ladder.y, w.x + 300, ladder.y + 150);
  assert.ok(b.x > w.x + w.w, 'then over');
  assert.equal(CL.arena.wayThrough(m, w.x - 300, 100, w.x - 100, 900), null, 'no wall between: none');
  // The gate is a way only once broken.
  const gate = w.gaps.find((g) => g.kind === 'gate');
  const shut = CL.arena.wayThrough(m, w.x - 200, gate.y, w.x + 200, gate.y);
  assert.notEqual(shut.y, gate.y);
  const open = CL.arena.wayThrough({ ...m, gateOpen: true }, w.x - 200, gate.y, w.x + 200, gate.y);
  assert.equal(open.y, gate.y);
  // A unit walking it gets through, and is never inside the wall.
  CL.game.battleMap = m;
  const u = CL.units.makeUnit(w.x - 300, ladder.y + 260, 'ally', 'levy');
  const goal = { x: w.x + 300, y: ladder.y + 200 };
  for (let i = 0; i < 2000 && u.x < w.x + w.w + 40; i++) {
    const via = CL.arena.wayThrough(m, u.x, u.y, goal.x, goal.y) || goal;
    CL.units.move(u, via.x - u.x, via.y - u.y, 0.02);
    assert.equal(m.obstacles.some((o) => o.look === 'wall' && CL.units.inside(o, u.x, u.y)), false, 'not in the wall');
  }
  assert.ok(u.x > w.x + w.w, 'over the wall by the ladder');
});

test('the ram: attackers at the gate break it after 50 seconds (P12-14; 25 before); the setups make sense on the walls', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const g = CL.game;
  CL.combat.startBattle(CL.assault.practice(20, 'attack'));
  assert.equal(g.siege.gateOpen, false);
  const at = CL.assault.gatePoint(g);
  Object.assign(g.hero, { x: at.x, y: at.y });
  for (let t = 0; t < 51 / 0.05; t++) {
    Object.assign(g.hero, { x: at.x, y: at.y, alive: true, hp: g.hero.maxhp });
    CL.assault.update(g, 0.05);
  }
  assert.equal(g.siege.gateOpen, true);
  assert.equal(g.battleMap.obstacles.some((o) => o.gate), false, 'gone from this battle’s map');
  assert.equal(CL.arena.assault({ ladders: 2 }).obstacles.some((o) => o.gate), true, 'the shared map untouched');
  // Setups: Balanced at the ladders (attacking), Defensive on the walkway and at the gate (defending).
  const atk = CL.arena.assault({ ladders: 2 });
  const p = CL.prep.plan('balanced', atk);
  const ladder = atk.wall.gaps.find((x) => x.kind === 'ladder');
  assert.ok(Math.abs(p.anchors.infantry.y - ladder.y) < 40 && p.anchors.infantry.x < atk.wall.x, 'infantry at the ladder');
  assert.ok(p.anchors.archer.x < p.anchors.infantry.x, 'archers behind');
  assert.equal(p.orders.infantry, 'charge');
  const def = CL.arena.assault({ ladders: 2, defend: true });
  const q = CL.prep.plan('defensive', def);
  g.battleMap = def;
  assert.equal(CL.formations.highAt(q.anchors.archer.x, q.anchors.archer.y), true, 'archers on the walkway');
  const gate = def.wall.gaps.find((x) => x.kind === 'gate');
  assert.ok(Math.abs(q.anchors.infantry.y - gate.y) < 40, 'infantry at the gate');
  const roles = (o) => ({ infantry: o.infantry, archer: o.archer, cavalry: o.cavalry }); // P9-B4: the second divisions follow their first
  assert.deepEqual(plain(roles(q.orders)), { infantry: 'hold', archer: 'hold', cavalry: 'hold' });
});

/** You three days into a siege of Castra Nova for Valedorn, with `company`. */
function siege(company) {
  const { CL } = loadGame({ seed: 4242 });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  c.roster = [];
  for (const t of company) CL.save.addSoldier(c, t);
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: 0, window: { start: 0, days: 10 } });
  CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
  const f = CL.content.get('settlements', 'castra_nova');
  Object.assign(c.world, { x: f.mapX, y: f.mapY, location: 'castra_nova' });
  const s = CL.sieges.begin(c, 'castra_nova');
  Object.assign(s, { began: c.day - 3.5, lastDay: Math.floor(c.day) });
  return { CL, c, s };
}

test('storming the walls: won, the fort is yours; lost, thrown back with your money, not captured', () => {
  // Won: the courtyard held (the hold decides it).
  const won = siege(['footman', 'footman', 'guard', 'guard', 'hunter', 'hunter']);
  won.CL.sieges.storm(won.c);
  const g = won.CL.game;
  assert.equal(g.mode, 'battle');
  assert.equal(g.siege.side, 'attack');
  assert.equal(g.siege.ladders, 3);
  assert.equal(g.siege.ram, true);
  g.siege.holdT = won.CL.assault.RULES.hold.seconds; // they hold the courtyard, two defenders left in it
  g.enemyReserve = []; // test setup: none of the garrison left to come (P9-B5: one army, with reserves)
  g.enemies.forEach((e, i) => {
    Object.assign(e, i < 2 ? { x: g.battleMap.wall.courtyard.x1 - 60 } : { alive: false });
  });
  for (const a of [g.hero, ...g.allies]) Object.assign(a, { x: g.battleMap.wall.courtyard.x0 + 80 });
  won.CL.combat.update(0.02);
  assert.equal(g.result.win, true);
  won.CL.world.returnToMap();
  assert.equal(won.CL.realm.owner('castra_nova', won.c), 'valedorn', 'taken');
  // Lost: thrown back.
  const lost = siege(['levy']);
  const gold = lost.c.gold;
  lost.CL.sieges.storm(lost.c);
  lost.CL.debugTools.endBattleNow(false);
  assert.equal(lost.CL.game.result.thrownBack, true);
  assert.equal(lost.c.gold, gold, 'nothing seized');
  lost.CL.world.returnToMap();
  assert.equal(lost.CL.game.releasedAt ?? null, null, 'not taken captive');
  assert.equal(lost.c.sieges.length, 0, 'the siege lifted');
  assert.equal(lost.CL.realm.owner('castra_nova', lost.c), 'aurelian');
});

test('defending the walls: in your fort when they storm it, you fight with its garrison; held, the siege lifts', () => {
  const { CL } = loadGame({ seed: 77 });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'aurelian', since: 0, window: { start: 0, days: 10 } });
  CL.realm.transfer(c, 'castra_nova', { holder: 'player', willing: true });
  CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
  const f = CL.content.get('settlements', 'castra_nova');
  Object.assign(c.world, { x: f.mapX, y: f.mapY, location: 'castra_nova' });
  for (const t of Object.values(CL.content.table('party_templates'))) c.partySpawns[t.id] = t.kind === 'lord' ? 0 : 1e9;
  CL.lords.ensure(c, c.day, true);
  const lords = c.parties.filter((p) => p.lordId && c.people[p.lordId].realm === 'valedorn').slice(0, 2);
  for (const q of lords) Object.assign(q, { x: f.mapX + 2, y: f.mapY + 2, troops: { levy: 4 } });
  const s = { id: 1, sid: 'castra_nova', realm: 'valedorn', by: 'ai', lords: lords.map((q) => q.lordId), relief: [], phase: 'encircled', began: c.day - 2, gatherBy: null, lastDay: Math.floor(c.day), steppedTo: c.day, log: [] };
  c.sieges.push(s);
  const enc = CL.sieges.defend(c, s);
  const g = CL.game;
  assert.equal(g.siege.side, 'defend');
  assert.ok(g.allies.filter((a) => a.outside).length >= 10, 'the garrison beside you');
  assert.equal(enc.mapDef.wall.outside, 1);
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
  assert.equal(c.sieges.includes(s), false, 'held: the siege lifted');
  assert.equal(CL.realm.holderOf('castra_nova', c), 'player');
});

test('Simulate uses the same walls; practice assaults both ways end and change nothing', () => {
  const { CL, c, s } = siege(['footman', 'footman', 'hunter']);
  const d = CL.sieges.defence(c, s);
  assert.ok(d.wall > 1, 'the walls count in Simulate as in the fight’s preview');
  for (const side of ['attack', 'defend']) {
    const env = loadGame({ seed: 5 });
    env.CL.ui = headlessUi(env.CL);
    const before = JSON.stringify(env.CL.campaign);
    env.CL.combat.startBattle(env.CL.assault.practice(20, side));
    env.CL.debugTools.endBattleNow(true);
    assert.equal(JSON.stringify(env.CL.campaign), before, `${side}: a practice changes nothing`);
  }
});

// ---- P9-B5: the walls at the world's scale ----

test('storming: the garrison on the stretch of wall under assault, as one army sharing the field', () => {
  const { CL, c } = siege(['footman', 'footman', 'guard', 'hunter']);
  const garrison = CL.fiefs.count(CL.realm.holding('castra_nova', c).garrison);
  const enc = CL.assault.encounter(c, 'castra_nova', 'attack', { ladders: 2 });
  assert.equal(enc.share, true, 'one army a side (P9-B2), no longer waves of 8');
  assert.equal(enc.waves.length, 1);
  const n = Object.values(enc.waves[0]).reduce((a, b) => a + b, 0);
  assert.equal(n, Math.ceil(garrison * CL.assault.RULES.garrisonShare.attack), 'the rest hold the other walls');
  assert.ok(n < garrison && n > garrison / 2);
  // Defending, the besiegers come on whole.
  const d = CL.assault.encounter(c, 'castra_nova', 'defend', { enemyTroops: { footman: 30, hunter: 10 } });
  assert.equal(Object.values(d.waves[0]).reduce((a, b) => a + b, 0), 40);
  assert.deepEqual(CL.assault.onThisWall(Array(20).fill('levy'), 'defend').length, 17); // 85% from 5.18.1 (the 5.18.0 night run; 95% from P10-T)
});

test('the ladders: two climb at a time, slowly, and a climber cannot strike; the rest wait at the foot', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const g = CL.game;
  CL.combat.startBattle(CL.assault.practice(20, 'attack'));
  const w = g.battleMap.wall;
  const ladder = w.gaps.find((x) => x.kind === 'ladder');
  assert.ok(CL.units.groundFactor(w.centre, ladder.y) < 0.5, 'climbing is slow');
  assert.equal(CL.units.groundFactor(w.centre - 200, ladder.y), 1, 'not at the ladder');
  const [a, b, c] = g.allies;
  Object.assign(a, { x: w.centre, y: ladder.y });
  Object.assign(b, { x: w.centre - 5, y: ladder.y + 8 });
  assert.equal(CL.assault.climbing(g, a), true);
  assert.ok(CL.assault.ladderTop(g, a).x > w.centre + w.w / 2, 'the top is inside the wall');
  assert.equal(CL.assault.climbing(g, g.enemies[0]), false, 'a defender never climbs');
  // A third at the foot waits while two are on it.
  const foot = CL.arena.wayThrough(g.battleMap, w.centre - 300, ladder.y, w.centre + 300, ladder.y);
  Object.assign(c, { x: foot.x - 5, y: foot.y });
  assert.equal(CL.assault.waitAtLadder(g, c, foot), true);
  Object.assign(b, { x: w.centre - 300 });
  assert.equal(CL.assault.waitAtLadder(g, c, foot), false, 'one on it: their turn');
  // A climber with a defender in reach does not swing.
  const e = g.enemies[0];
  Object.assign(e, { x: w.centre + 30, y: ladder.y });
  a.attackCooldown = 0;
  for (let i = 0; i < 10; i++) CL.combat.update(0.02);
  assert.ok(!a.attacking || !CL.assault.climbing(g, a), 'no blow from the ladder');
});

test('defending: the garrison counts on your side of the field; what does not fit comes in from reserve', () => {
  const { CL } = loadGame({ seed: 77 });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'aurelian', since: 0, window: { start: 0, days: 10 } });
  CL.realm.transfer(c, 'castra_nova', { holder: 'player', willing: true });
  CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
  const f = CL.content.get('settlements', 'castra_nova');
  Object.assign(c.world, { x: f.mapX, y: f.mapY, location: 'castra_nova' });
  for (const t of Object.values(CL.content.table('party_templates'))) c.partySpawns[t.id] = t.kind === 'lord' ? 0 : 1e9;
  CL.lords.ensure(c, c.day, true);
  const lords = c.parties.filter((p) => p.lordId && c.people[p.lordId].realm === 'valedorn').slice(0, 2);
  for (const q of lords) Object.assign(q, { x: f.mapX + 2, y: f.mapY + 2, troops: { footman: 40 } });
  const s = { id: 1, sid: 'castra_nova', realm: 'valedorn', by: 'ai', lords: lords.map((q) => q.lordId), relief: [], phase: 'encircled', began: c.day - 2, gatherBy: null, lastDay: Math.floor(c.day), steppedTo: c.day, log: [] };
  c.sieges.push(s);
  CL.combat.setActiveCap(40);
  CL.sieges.defend(c, s);
  const g = CL.game;
  const garrison = CL.assault.onThisWall(CL.autoresolve.expand(CL.realm.holding('castra_nova', c).garrison), 'defend').length;
  const onField = g.allies.filter((a) => a.outside).length;
  const waiting = g.allyReserve.filter((r) => r.garrison).length;
  assert.equal(onField + waiting, garrison, 'all of it, on the field or waiting');
  assert.ok(waiting > 0, 'a battle size of 40: some wait');
  assert.ok(1 + g.allies.length <= g.allyCap, 'your side keeps its share');
  // Room on the field: the garrison waiting comes in, fighting for itself.
  for (const a of g.allies.filter((x) => !x.outside).slice(0, 6)) a.alive = false; // test setup: six of yours fall
  for (let i = 0; i < 3; i++) CL.combat.update(0.02);
  assert.ok(g.allyReserve.filter((r) => r.garrison).length < waiting, 'the garrison comes in from reserve');
  assert.ok(g.allies.filter((a) => a.alive && a.outside).length > onField);
});

test('a stalled shared battle: the whole army withdraws, its reserves with it', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const g = CL.game;
  CL.combat.startBattle({ id: 'stall', name: 'Stall', map: 'open_country', waves: [{ looter: 60 }], share: true, reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  assert.ok(g.enemyReserve.length > 0);
  g.lastBlowAt = g.t - CL.combat.BATTLE.stall - 1; // test setup: nobody has struck for the stall's time
  CL.combat.update(0.02);
  assert.equal(g.enemyReserve.length, 0, 'the reserve goes too');
  assert.equal(g.enemies.some((e) => e.alive), false);
});

test('P11-09: a climber is off balance: no guard on the ladder, and a blow lands harder than on the ground', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const g = CL.game;
  CL.combat.startBattle(CL.assault.practice(20, 'attack'));
  const w = g.battleMap.wall;
  const ladder = w.gaps.find((x) => x.kind === 'ladder');
  const e = g.enemies[0];
  const taken = (x) => {
    const a = g.allies[0];
    Object.assign(a, { x, y: ladder.y, hp: a.maxhp, guard: true, alive: true });
    CL.combat.hit(a, 10, e);
    return a.maxhp - a.hp;
  };
  const ground = taken(w.centre - 300);
  const up = taken(w.centre);
  assert.ok(up >= ground * 2, `${up} on the ladder against ${ground} on the ground`);
  assert.equal(CL.combat.CLIMB.exposed > 1, true);
});

// ---- P11-18: the walls under the new rules ----

/** A practice assault with these troops a side (storming unless `side`). */
function walls(CL, { side = 'attack', mine = ['footman', 'footman', 'hunter'], theirs = { spearman: 3 }, ladders = 2 } = {}) {
  CL.combat.startBattle({ id: 'p11_18', name: 'walls', mapDef: CL.arena.assault({ ladders, defend: side === 'defend' }), waves: [theirs], practice: mine, reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, siege: { sid: null, side, ladders, ram: false } });
  const g = CL.game;
  const w = g.battleMap.wall;
  return { g, w, ladder: w.gaps.find((x) => x.kind === 'ladder'), gate: w.gaps.find((x) => x.kind === 'gate') };
}

test('P11-18: no horses on the walls: riders fight on foot at a foot pace, the hero too, and Prepare says so', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  for (const side of ['attack', 'defend']) {
    const { g } = walls(CL, { side, mine: ['rider', 'footman'], theirs: { rider: 2, footman: 2 } });
    const riders = [...g.allies, ...g.enemies].filter((u) => u.troop === 'rider');
    assert.equal(riders.length, 3, side);
    for (const u of riders) assert.deepEqual([u.mounted, u.mount, u.afoot, u.speed <= CL.units.AFOOT.speed], [false, null, true, true], `${side}: a rider on foot`);
  }
  // Elsewhere they ride as before.
  CL.combat.startBattle({ id: 'field', name: 'field', map: 'grass_field', waves: [{ rider: 1 }], practice: ['rider'], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  assert.equal(CL.game.enemies.every((u) => u.mounted), true);
  // The hero's horse stays below, said at Prepare (the gear line, P11-08's rule) and in the field's notes.
  const c = CL.campaign;
  Object.assign(c.equipment, { horse: 'rouncey' });
  c.character.skills.riding = 4;
  for (const defend of [false, true]) {
    const map = CL.arena.assault({ ladders: 2, defend });
    const st = CL.gear.rideState(c, c.equipment, 'primary', map);
    assert.deepEqual([st.ride, st.reason], [false, 'Horses can’t go onto the walls: you fight on foot.']);
    assert.ok(CL.prep.terrainNotes(map).some((t) => t.includes('riders fight on foot')));
  }
  const { g } = walls(CL, { side: 'defend' });
  assert.equal(g.hero.mounted, false, 'a mounted hero in a defence fights on foot');
});

test('P11-18: a pike is slung to climb: the hero draws the other weapon, or climbs with fists and takes it up at the top', () => {
  for (const second of ['arming_sword', null]) {
    const { CL } = loadGame({ content: (C) => { C.items.flats_pike.req = {}; } });
    const said = [];
    CL.ui = { ...headlessUi(CL), message: (t) => said.push(t) };
    const c = CL.campaign;
    Object.assign(c.equipment, { weapon: 'flats_pike', weapon2: second });
    const plan = CL.assault.ladderPlan(c, c.equipment, 'primary', CL.arena.assault({ ladders: 2 }));
    assert.equal(plan.code, second ? 'ladder_other' : 'ladder_fists', 'said at Prepare');
    assert.equal(CL.assault.ladderPlan(c, c.equipment, 'primary', CL.arena.assault({ ladders: 2, defend: true })), null, 'defending, nobody climbs');
    const { g, w, ladder } = walls(CL, { theirs: { spearman: 1 } });
    for (const e of g.enemies) Object.assign(e, { x: w.centre + 600, aiTimer: 99 }); // test setup: nobody near
    const pikeReach = g.hero.reach;
    Object.assign(g.hero, { x: w.centre, y: ladder.y });
    CL.combat.update(0.02);
    assert.ok(said.includes(plan.text), plan.text);
    if (second) {
      assert.equal(g.loadout.switching?.to, 'secondary', 'the sword comes to hand');
      for (let i = 0; i < 60; i++) {
        Object.assign(g.hero, { x: w.centre, y: ladder.y });
        CL.combat.update(0.02);
      }
      assert.equal(g.loadout.which, 'secondary');
      assert.equal(CL.gear.switchWeapon(g), false, 'no pike on the ladder');
      assert.ok(said.includes('No room on a ladder for the Flats Pike'));
    } else {
      assert.equal(g.loadout.slung, 'primary');
      assert.equal(g.hero.reach, CL.profile.weaponOf(null).family.reach, 'fists');
      Object.assign(g.hero, { x: w.centre + 90 }); // up and off the ladder
      for (let i = 0; i < 60; i++) CL.combat.update(0.02);
      assert.equal(g.loadout.slung, null);
      assert.equal(g.hero.reach, pikeReach, 'the pike in hand again');
      assert.ok(said.some((t) => t.startsWith('Off the ladder')));
    }
  }
});

test('P11-18: long weapons reach climbers from the wall head; two-handers on the walkway; formations break on a ladder, hold on the walkway and at the gate', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const { g, w, ladder, gate } = walls(CL, { side: 'defend', mine: Array(8).fill('footman'), theirs: { footman: 2 } });
  // The defenders' post at the head of a ladder (holdWall) to a climber on its outer half: a spear reaches, a sword doesn't.
  const post = { x: w.centre - w.outside * 34, y: ladder.y };
  const climber = { x: w.centre + w.outside * 22, y: ladder.y };
  const far = Math.hypot(post.x - climber.x, post.y - climber.y);
  const reach = (fam) => CL.profile.weaponOf(fam).family.reach;
  assert.ok(reach('spear') >= far && reach('pike') >= far, `spears and pikes over the parapet (${far} px)`);
  assert.ok(reach('sword') < far, 'a sword waits for them to come up');
  // Two-handers are allowed on the walkway: the gear check finds nothing on the walls for a greatsword.
  const c = CL.campaign;
  c.character.attributes.str = 4;
  assert.equal(CL.gear.check(c, { ...c.equipment, weapon: 'great_sword', offhand: null }, { which: 'primary' }).filter((f) => f.kind === 'incompatible').length, 0);
  // Formations: the company's infantry in a shield wall on Hold.
  g.formations.infantry = 'wall';
  g.orders.infantry = 'hold';
  const [a, b, d] = g.allies.filter((u) => u.role === 'infantry');
  Object.assign(a, { x: w.centre, y: ladder.y });
  assert.equal(CL.formations.of(g, a), 'loose', 'none on a ladder');
  Object.assign(a, { x: post.x, y: gate.y });
  assert.equal(CL.formations.of(g, a), 'wall', 'a wall on the walkway');
  g.formations.infantry = 'line';
  assert.equal(CL.formations.of(g, a), 'line', 'a line on the walkway');
  g.formations.infantry = 'wall';
  // At the gate the wall shares a blocked blow's pressure with the shields beside.
  Object.assign(a, { x: w.centre - w.outside * 60, y: gate.y });
  Object.assign(b, { x: a.x, y: gate.y - 22 });
  Object.assign(d, { x: a.x, y: gate.y + 22 });
  assert.ok(CL.formations.sharePressure(g, a, 1, 4) < 1, 'shield pressure shared at the gate');
});

test('P11-18: archers on the walkway shoot further and over the parapet; a raised shield there takes arrows from below', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  const { g, w, gate } = walls(CL, { side: 'defend', mine: ['hunter', 'footman'], theirs: { hunter: 1 } });
  const archer = g.allies.find((u) => u.role === 'archer');
  const walkway = g.battleMap.high[0];
  Object.assign(archer, { x: walkway.x, y: gate.y - 150 });
  assert.ok(CL.formations.rangeOf(archer) > archer.ranged.range, 'high ground: further');
  // The wall and the shut gate are a parapet, not a screen: arrows fly over both ways (merlons are cover only for the shield behind them).
  for (const y of [gate.y, gate.y - 150]) assert.equal(CL.units.arrowBlocked(w.centre, y), false);
  const below = g.enemies[0];
  Object.assign(below, { x: w.centre + w.outside * 160, y: gate.y - 150 });
  assert.equal(CL.groups.clearShot(below, archer), true);
  assert.equal(CL.groups.clearShot(archer, below), true);
  // A footman on the walkway with his shield up, facing out, takes the arrow on it.
  const f = g.allies.find((u) => u.troop === 'footman');
  const took = (guard) => {
    Object.assign(f, { x: walkway.x, y: gate.y + 150, face: w.outside > 0 ? 'right' : 'left', hp: f.maxhp, guard, alive: true, press: 0 });
    Object.assign(below, { y: gate.y + 150 });
    CL.combat.hit(f, 12, below, true);
    return f.maxhp - f.hp;
  };
  assert.ok(took(true) < took(false), 'the shield takes it');
});

test('P11-18: the wagon under the new rules: styles leave it to the simple rule, its HP and armour as P11-09 set them', () => {
  const { CL } = loadGame();
  CL.ui = headlessUi(CL);
  CL.combat.startBattle({ id: 'escort', name: 'escort', map: 'grass_field', objective: 'wagon', waves: [{ reaver: 6 }], practice: ['footman', 'footman'], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  const g = CL.game;
  assert.deepEqual([g.wagon.maxhp, g.wagon.armor], [CL.objective.WAGON.hp, CL.objective.WAGON.armor]);
  const raider = g.enemies.find((e) => e.raider);
  assert.ok(raider, 'every third goes for the wagon');
  assert.equal(CL.styles.melee(g, raider, g.wagon, 0.02), null, 'no spacing or patience against a wagon');
  CL.combat.hit(g.wagon, 12, raider);
  assert.equal(g.wagon.hp < g.wagon.maxhp, true);
  assert.equal(g.wagon.guard, false, 'it never blocks');
});

test('P11-18: the field line before an assault: no horses, your own left below, a pike on the ladders', () => {
  const { CL } = loadGame({ content: (C) => { C.items.flats_pike.req = {}; } });
  const c = CL.campaign;
  assert.equal(CL.assault.fieldLine(c, 'attack'), 'On the walls: no horses, riders fight on foot.');
  Object.assign(c.equipment, { horse: 'rouncey', weapon: 'flats_pike', weapon2: null });
  assert.equal(CL.assault.fieldLine(c, 'attack'), 'On the walls: no horses, riders fight on foot. Your Rouncey stays below. No room on a ladder for the Flats Pike: slung to climb, fists ready.');
  assert.equal(CL.assault.fieldLine(c, 'defend'), 'On the walls: no horses, riders fight on foot. Your Rouncey stays below.', 'defending, nobody climbs');
});
