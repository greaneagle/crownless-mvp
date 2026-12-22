// P8-06b: the assault on the walls by real input at desktop and phone size: from your siege's card,
// Storm the walls starts the battle on the fort's wall (gate, ladders, courtyard), and its result feeds
// the siege. (The map, the way through, the ram and the result are in tests/assault.test.js.)
const { test, expect, open, waitMode, game, press, newGame, debug, revealTown } = require('./helpers');

test('Assault: Storm the walls from your siege starts the battle on the wall; won, the fort is yours', async ({ page }) => {
  await open(page);
  await newGame(page);
  // Test setup: a vassal of Valedorn, at war, three days into a siege of Castra Nova.
  await game(page, (CL) => {
    const c = CL.campaign;
    Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: c.day, window: { start: c.day, days: 10 } });
    CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
    const s = CL.content.get('settlements', 'castra_nova');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'castra_nova' });
    const siege = CL.sieges.begin(c, 'castra_nova');
    Object.assign(siege, { began: c.day - 3.5, lastDay: Math.floor(c.day) });
    CL.town.enterPlace();
  });
  await waitMode(page, 'settlement');
  const storm = page.locator('#siegeStorm');
  await revealTown(page, storm); // UX-DOCK: the siege card is on the town's events page
  await expect(storm).toBeEnabled();
  await expect(page.locator('#siegeAssault')).toHaveText('Simulate');
  await expect(page.locator('#siegeField')).toHaveText('On the walls: no horses, riders fight on foot.'); // P11-18: said before the battle
  await press(page, storm);
  await waitMode(page, 'battle');
  const field = await game(page, (CL) => ({ wall: Boolean(CL.game.battleMap.wall), ladders: CL.game.siege.ladders, ram: CL.game.siege.ram, side: CL.game.siege.side, gaps: CL.game.battleMap.wall.gaps.length }));
  expect(field).toEqual({ wall: true, ladders: 3, ram: true, side: 'attack', gaps: 4 });
  // P9-B5: one army a side (no waves of 8), the garrison on this stretch of wall.
  const army = await game(page, (CL) => {
    const g = CL.game;
    const all = CL.fiefs.count(CL.realm.holding('castra_nova', CL.campaign).garrison);
    return { share: g.share, waves: g.totalWaves, theirs: g.enemies.length + g.enemyReserve.length, part: Math.ceil(all * CL.assault.RULES.garrisonShare.attack) };
  });
  expect(army).toEqual({ share: true, waves: 1, theirs: army.part, part: army.part });
  await expect(page.locator('#message')).toContainText('To the walls! 3 ladders up, and the ram for the gate.');
  // Test setup: the battle's end (the fight itself is the bots' and the parity script's).
  await game(page, (CL) => CL.debugTools.endBattleNow(true));
  await waitMode(page, 'result');
  await press(page, '#primaryBtn');
  expect(await game(page, (CL) => CL.realm.owner('castra_nova', CL.campaign))).toBe('valedorn');
});

test('Debug: Siege assault 100, by real taps, puts 50 a side at the wall as one army', async ({ page }) => {
  await open(page, { settings: { battleSize: 150, battleSizeChosen: true } });
  await newGame(page);
  await debug(page, '[data-cheat="assault"][data-n="100"]');
  await waitMode(page, 'battle');
  const now = await game(page, (CL) => ({ wall: Boolean(CL.game.battleMap.wall), allies: CL.game.allies.length, enemies: CL.game.enemies.length, waves: CL.game.totalWaves }));
  expect(now).toEqual({ wall: true, allies: 50, enemies: 50, waves: 1 });
});

test('P11-18: a pike on the walls: said on the siege card, slung on the ladder, taken up at the top', async ({ page }) => {
  await open(page, { settings: { tips: false } });
  await newGame(page);
  // Test setup: a pike (its requirement waived) and no second weapon, three days into a siege of Castra Nova.
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.content.table('items').flats_pike.req = {};
    Object.assign(c.equipment, { weapon: 'flats_pike', weapon2: null, offhand: null });
    Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: c.day, window: { start: c.day, days: 10 } });
    CL.realm.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
    const s = CL.content.get('settlements', 'castra_nova');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'castra_nova' });
    const siege = CL.sieges.begin(c, 'castra_nova');
    Object.assign(siege, { began: c.day - 3.5, lastDay: Math.floor(c.day) });
    CL.town.enterPlace();
  });
  await waitMode(page, 'settlement');
  await expect(page.locator('#siegeField')).toContainText('No room on a ladder for the Flats Pike: slung to climb, fists ready.');
  const storm = page.locator('#siegeStorm');
  await revealTown(page, storm); // UX-DOCK: the siege card is on the town's events page
  await press(page, storm);
  await waitMode(page, 'battle');
  // Test setup: the hero at a ladder, the defenders kept off (the climb itself is the rule under test).
  const reach = await game(page, (CL) => {
    const g = CL.game;
    const w = g.battleMap.wall;
    const ladder = w.gaps.find((x) => x.kind === 'ladder');
    for (const e of g.enemies) Object.assign(e, { x: w.centre + 900, y: ladder.y, speed: 0 });
    Object.assign(g.hero, { x: w.centre, y: ladder.y });
    return g.hero.reach;
  });
  await expect(page.locator('#message')).toContainText('slung to climb, fists ready', { timeout: 5000 });
  expect(await game(page, (CL) => CL.game.loadout.slung)).toBe('primary');
  await game(page, (CL) => Object.assign(CL.game.hero, { x: CL.game.battleMap.wall.centre + 90 }));
  await expect(page.locator('#message')).toContainText('Off the ladder', { timeout: 5000 });
  await expect.poll(() => game(page, (CL) => CL.game.hero.reach), { timeout: 5000 }).toBe(reach);
});
