// P15-02: fields from the land play in the browser, at desktop and phone size. A band met at a forest's
// edge and one met across a river: Attack → Prepare → Fight is fought on the field built from the land
// there (the wood on one side, the river between), the battle plays, the hero moves by real input, and it
// ends on its result screen. Debug → Battlefields shows a field from above and fights on it.
const { test, expect, open, waitMode, game, press, touch, isTouch, newGame, toMap, debug, expectLayoutSound } = require('./helpers');

/** Meet a band at a spot on the map (test setup): you at (x, y), the band a step off along `facing`. */
async function meetAt(page, x, y, facing) {
  await open(page);
  await newGame(page);
  await debug(page, '[data-cheat="soldier"][data-n="5"]');
  await debug(page, '[data-cheat="clearParties"]');
  await toMap(page);
  await game(
    page,
    (CL, [x, y, facing]) => {
      const c = CL.campaign;
      Object.assign(c.world, { x, y, location: null });
      const p = CL.parties.spawn(c, 'bandits');
      Object.assign(p, { troops: { looter: 4 }, x: x + Math.cos(facing) * 0.5, y: y + (Math.sin(facing) * 0.5) / CL.world.aspect() });
      CL.parties.open(p.id);
    },
    [x, y, facing],
  );
  await waitMode(page, 'encounter');
}

/** Attack → Prepare → Fight. */
async function fight(page) {
  await press(page, page.locator('#encounterOptions button', { hasText: 'Attack' }).first());
  const mode = await game(page, (CL) => CL.game.mode);
  if (mode === 'prepare') await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  await waitMode(page, 'battle');
}

/** Move the hero east for a while by real input (WASD on desktop, the joystick on the phone). */
async function walkEast(page, ms) {
  if (isTouch(page)) {
    const joy = await page.locator('#joystick').boundingBox();
    const t = await touch(page);
    const [x, y] = [joy.x + joy.width / 2, joy.y + joy.height / 2];
    await t.down([{ id: 3, x, y }]);
    await t.move([{ id: 3, x: x + joy.width * 0.45, y }]);
    await page.waitForTimeout(ms);
    await t.up();
  } else {
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(ms);
    await page.keyboard.up('KeyD');
  }
}

test("a band at a forest's edge: the battle is on the field from the land, the wood on one side", async ({ page }) => {
  test.setTimeout(90_000);
  await meetAt(page, 88.6, 76, 0);
  await fight(page);
  const m = await game(page, (CL) => {
    const b = CL.game.battleMap;
    const trees = b.obstacles.filter((o) => ['tree', 'pine', 'birch'].includes(o.look));
    return { id: b.id, seed: b.land?.seed, fieldSeed: CL.game.field?.seed, behind: trees.filter((o) => o.x < b.width / 3).length, ahead: trees.filter((o) => o.x > (2 * b.width) / 3).length, field: document.querySelector('#stage').dataset.field };
  });
  expect(m.id).toMatch(/^land_/);
  expect(m.seed).toBe(m.fieldSeed);
  expect(m.behind).toBeGreaterThan(m.ahead * 3);
  expect(m.field).toBe('large');
  await expectLayoutSound(page, ['#joystick', '#zoomBtn', '#mapBtn', '#ordersBtn', '#blockBtn', '#attackBtn', '#pauseBtn', '#settingsBtn'], { info: ['#topLeft'] });
  const x0 = await game(page, (CL) => CL.game.hero.x);
  await walkEast(page, 700);
  expect(await game(page, (CL) => CL.game.hero.x)).toBeGreaterThan(x0 + 20);
  await debug(page, '[data-cheat="win"]');
  await waitMode(page, 'result');
  await expect(page.locator('#overlayTitle')).toHaveText('VICTORY');
});

test('a band across a river: the river runs between the armies, slows the wading, and is drawn', async ({ page }) => {
  test.setTimeout(90_000);
  await meetAt(page, 110.5, 95, 0);
  // P15-05: the encounter card says where the fight would be; Prepare and the report say it too.
  await expect(page.locator('#overlayText')).toContainText('The Ashwater runs between you.');
  await press(page, page.locator('#encounterOptions button', { hasText: 'Attack' }).first());
  if ((await game(page, (CL) => CL.game.mode)) === 'prepare') {
    await expect(page.locator('#prepField')).toContainText('The Ashwater runs between you.');
    await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  }
  await waitMode(page, 'battle');
  const r = await game(page, (CL) => {
    const b = CL.game.battleMap;
    const river = (b.slow || []).find((z) => z.kind === 'river');
    const mid = river.line.find((p) => p[1] > b.height * 0.35 && p[1] < b.height * 0.65);
    return { id: b.id, name: b.name, mid, width: b.width, dry: CL.units.groundFactor(CL.game.hero.x, CL.game.hero.y), wet: CL.units.groundFactor(mid[0], mid[1]), onStrip: river.clear.some((c) => CL.arena.segDist(mid[0], mid[1], c.x1, c.y1, c.x2, c.y2) <= c.r) };
  });
  expect(r.id).toBe('land_river');
  expect(r.name).toBe('River crossing');
  expect(Math.abs(r.mid[0] - r.width / 2)).toBeLessThan(r.width * 0.2);
  expect(r.dry).toBe(1);
  if (!r.onStrip) expect(r.wet).toBe(0.5);
  // Drawn: with the hero on the bank (test setup), the canvas shows water where the river is.
  await game(page, (CL, mid) => Object.assign(CL.game.hero, { x: mid[0] - 260, y: mid[1] }), r.mid);
  await page.waitForTimeout(300);
  const at = await game(page, (CL, mid) => CL.camera.toScreen(CL.game, mid[0], mid[1]), r.mid);
  if (at.x > 0 && at.x < (await game(page, (CL) => CL.view.w)) && at.y > 0 && at.y < 540) {
    await page.waitForFunction(({ x, y }) => {
      const c = document.querySelector('#game');
      const k = c.width / window.Crownless.view.w;
      const [red, , blue] = c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
      return blue > red && blue > 100;
    }, at);
  }
  const x0 = await game(page, (CL) => CL.game.hero.x);
  await walkEast(page, 600);
  expect(await game(page, (CL) => CL.game.hero.x)).toBeGreaterThan(x0 + 10);
  await debug(page, '[data-cheat="win"]');
  await waitMode(page, 'result');
  await expect(page.locator('#result .reportPlace')).toHaveText('The Ashwater runs between you.');
});

test('Debug → Battlefields: a field from above, turned, re-rolled, and fought', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await newGame(page);
  await toMap(page);
  await debug(page, '[data-cheat="fieldRandom"]');
  await expect(page.locator('#fieldInfo')).toContainText('seed');
  const drawn = await page.evaluate(() => {
    const c = document.querySelector('#fieldPreview');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let painted = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) painted++;
    return painted / (c.width * c.height);
  });
  expect(drawn).toBeGreaterThan(0.9);
  const before = await page.locator('#fieldInfo').textContent();
  await debug(page, '[data-cheat="fieldReroll"]');
  await expect(page.locator('#fieldInfo')).not.toHaveText(before);
  await debug(page, '[data-cheat="fieldTurn"]');
  await debug(page, '[data-cheat="fieldFight"]');
  await waitMode(page, 'battle');
  expect(await game(page, (CL) => CL.game.battleMap.id)).toMatch(/^land_/);
  await debug(page, '[data-cheat="win"]');
  await waitMode(page, 'result');
});
