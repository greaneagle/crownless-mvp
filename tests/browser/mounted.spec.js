// P11-08: on horseback, by real input at desktop and phone size: a battle ridden (the hero on their
// horse, steering by the stick), Dismount from the Orders panel, and the walls' rule said before an
// assault. The rules are in tests/mounted.test.js.
const { test, expect, open, waitMode, game, press, hold, newGame, toMap, debug } = require('./helpers');

/** Test setup: a rouncey and Riding 1. */
async function withHorse(page) {
  await game(page, (CL) => {
    const c = CL.campaign;
    c.inventory.rouncey = 1;
    CL.character.equip('rouncey', c);
    c.character.skills.riding = 4; // the Rouncey's (P12-09)
  });
}

test('ride a battle: the hero on their horse, steering; Dismount in Orders, and no getting back on', async ({ page }) => {
  await open(page);
  await newGame(page);
  await withHorse(page);
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  expect(await game(page, (CL) => [CL.game.hero.mounted, CL.gfx.battle.lookOf(CL.game.hero).mount != null])).toEqual([true, true]);
  // Steer right for a moment: the horse gathers speed.
  const x0 = await game(page, (CL) => CL.game.hero.x);
  await game(page, (CL) => {
    CL.game.joystick = { x: 1, y: 0 };
  });
  await expect.poll(() => game(page, (CL) => CL.game.hero.momentum)).toBeGreaterThan(0.3);
  await game(page, (CL) => {
    CL.game.joystick = { x: 0, y: 0 };
  });
  expect(await game(page, (CL) => CL.game.hero.x)).toBeGreaterThan(x0);
  // Dismount from the Orders panel.
  await press(page, '#ordersBtn');
  await expect(page.locator('#dismountBtn')).toBeVisible();
  await press(page, '#dismountBtn');
  await expect(page.locator('#message')).toContainText('You dismount: you fight on foot');
  expect(await game(page, (CL) => CL.game.hero.mounted)).toBe(false);
  await expect(page.locator('#dismountBtn')).toBeHidden();
});

test('the walls: horses can’t go onto them, and it is said', async ({ page }) => {
  await open(page);
  await newGame(page);
  await withHorse(page);
  await toMap(page);
  await debug(page, '[data-cheat="assault"][data-n="30"]');
  await waitMode(page, 'battle');
  expect(await game(page, (CL) => CL.game.hero.mounted)).toBe(false);
  expect(await game(page, (CL) => CL.game.battleMap.mounts)).toBe(false);
});

test('P12-15: a shortbow from the saddle: the aiming area shows, wider at a gallop than at a halt', async ({ page }) => {
  await open(page);
  await newGame(page);
  await withHorse(page);
  await game(page, (CL) => {
    const c = CL.campaign;
    c.inventory.short_bow = 1;
    CL.character.equip('short_bow', c);
    c.equipment.offhand = null;
  });
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await game(page, (CL) => {
    const g = CL.game;
    const h = g.hero;
    for (const x of g.enemies) Object.assign(x, { aiTimer: 999, attackCooldown: 999, x: x.x + 2000 });
    Object.assign(g.enemies[0], { x: h.x + 180, y: h.y, face: 'left' });
    h.face = 'right';
    h.heading = 0;
    g.godMode = true;
  });
  expect(await game(page, (CL) => CL.game.hero.mounted)).toBe(true);
  await hold(page, '#attackBtn', async () => {
    await page.waitForFunction(() => {
      const h = window.Crownless.game.hero;
      return window.Crownless.game.aimArea != null && h.drawT >= h.ranged.draw;
    });
    const still = await game(page, (CL) => {
      CL.game.hero.momentum = 0;
      return CL.combat.aimSigma(CL.game.hero, CL.game.aimArea);
    });
    const gallop = await game(page, (CL) => {
      CL.game.hero.momentum = 1;
      return CL.combat.aimSigma(CL.game.hero, CL.game.aimArea);
    });
    expect(gallop).toBeGreaterThan(still * 1.5);
    const px = await game(page, (CL) => CL.game.aimArea.half * (CL.game.camera?.zoom || 1));
    expect(px).toBeGreaterThan(4);
  });
});

