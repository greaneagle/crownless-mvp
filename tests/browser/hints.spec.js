// P17-11: hints after the guide, by real input: All, Few or Off in Settings; First steps read again in the
// Journal, with Show me; the drill again in a town's practice yard. The rules: tests/guide.test.js, tests/drill.test.js.
const { test, expect, open, newGame, game, press, waitMode, expectLayoutSound } = require('./helpers');

const card = (page) => page.locator('#tipCard');
const shot = (page, name) => page.screenshot({ path: test.info().outputPath(`${name}.png`), scale: 'css' });

/** Past the opening without the guide, in Stonebridge or on the road beside it. */
async function begin(page, { settings = { tips: 'all' }, at = 'stonebridge', men = 3 } = {}) {
  await open(page, { settings });
  await newGame(page);
  await game(page, (CL, [sid, n]) => {
    const c = CL.campaign;
    c.story.guide = { level: 'off', done: [] };
    Object.assign(c, { gold: 300, food: 60, parties: [], roster: [], day: 0.5, nextWagesDay: 7.5 });
    Object.assign(c.character, { skillPoints: 0, attributePoints: 0 });
    for (let i = 0; i < n; i++) CL.save.addSoldier(c, 'levy');
    const s = CL.content.table('settlements').stonebridge;
    Object.assign(c.world, { location: sid, x: s.mapX, y: s.mapY });
    if (sid) CL.town.enterPlace(sid);
    else CL.ui.changeMode('map');
  }, [at, men]);
}

async function choose(page, value) {
  await press(page, '#settingsBtn');
  await page.locator('#setTips').scrollIntoViewIfNeeded();
  await page.locator('#setTips').selectOption(value);
  await shot(page, `settings-${value}`);
  await press(page, '#closeSettings');
}

test('Settings: Few keeps food, money and danger; Off is quiet; All brings the rest', async ({ page }) => {
  await begin(page, { at: null });
  await page.evaluate(() => localStorage.removeItem('crownless_tips_seen'));
  await choose(page, 'few');
  await game(page, (CL) => {
    CL.tips.putAway();
    CL.ui.hideTip();
    CL.tips.reset();
    CL.campaign.character.skillPoints = 1;
  });
  await page.waitForTimeout(1500);
  await expect(card(page)).toBeHidden(); // points to spend can wait
  await game(page, (CL) => {
    CL.campaign.food = 0.2;
  });
  await expect(page.locator('#tipText')).toHaveText(/^Less than two days of food is left\./);
  await shot(page, 'few-food');
  await choose(page, 'off');
  await expect(card(page)).toBeHidden();
  await game(page, (CL) => CL.tips.reset());
  await page.waitForTimeout(1500);
  await expect(card(page)).toBeHidden();
  await choose(page, 'all');
  await expect(page.locator('#tipTitle')).toHaveText('Food');
  await press(page, '#tipOk');
  await expect(page.locator('#tipTitle')).toHaveText(/Points to spend|Map speed/);
  await page.reload();
  expect(await game(page, (CL) => CL.settings.get('tips'))).toBe('all');
});

test('First steps in the Journal: read again, with Show me where it can be done', async ({ page }) => {
  await begin(page, { settings: {} });
  await press(page, '#campaignDock [data-dock="journal"]');
  await press(page, '#journalBasicsBtn');
  const page1 = page.locator('#basicsDialog');
  await expect(page1.locator('li[data-basic]')).toHaveCount(9);
  await expect(page1.locator('li[data-basic="overview"] button')).toHaveCount(0);
  await expectLayoutSound(page, ['#basicsDialog li[data-basic="drill"] button']);
  await shot(page, 'first-steps');
  await press(page, page1.locator('li[data-basic="food"] button'));
  await expect(page.locator('#tipText')).toHaveText(/^You have food for/);
  await shot(page, 'show-food');
  // On the road: the speed button; what needs a town says so.
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
  await press(page, '#campaignDock [data-dock="journal"]');
  await press(page, '#journalBasicsBtn');
  await expect(page1.locator('li[data-basic="hire"] small')).toHaveText(/hire/);
  await press(page, page1.locator('li[data-basic="pace"] button'));
  await waitMode(page, 'map');
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#speedBtn')).toBeVisible();
  await shot(page, 'show-speed');
});

test('the drill again, in the practice yard, played through; then back in town as you were', async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, { settings: {} });
  await press(page, '#campaignDock [data-dock="journal"]');
  await press(page, '#journalBasicsBtn');
  await press(page, page.locator('#basicsDialog li[data-basic="drill"] button'));
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'Learn to fight, step by step' }));
  await waitMode(page, 'battle');
  await expect(page.locator('#tipTitle')).toHaveText('The drillmaster');
  await page.waitForTimeout(400);
  await shot(page, 'yard');
  const task = () => game(page, (CL) => CL.drill.task());
  // Walk to the post and strike it, by key or finger (Test setup: the walk itself is drill.spec.js's).
  await game(page, (CL) => Object.assign(CL.game.hero, { x: CL.game.drill.post.x - 34, y: CL.game.drill.post.y, face: 'right' }));
  await expect.poll(task).toBe('strike');
  for (let i = 0; i < 12 && (await task()) === 'strike'; i++) {
    if (page.crownlessTouch) await press(page, '#attackBtn');
    else await page.keyboard.press('Space');
    await page.waitForTimeout(700);
  }
  expect(await task()).not.toBe('strike');
  await page.waitForTimeout(1600);
  await shot(page, 'yard-guard');
  for (let i = 0; i < 6 && (await task()) !== 'order'; i++) {
    if (await card(page).isVisible()) await press(page, '#tipOk'); // Not now
    await page.waitForTimeout(300);
  }
  expect(await task()).toBe('order');
  await expect(card(page)).toBeVisible();
  await shot(page, 'yard-order');
  for (const [key, cmd] of [['KeyF', 'follow'], ['KeyC', 'charge']]) {
    if (page.crownlessTouch) {
      if (await page.locator('#ordersPanel').isHidden()) await press(page, '#ordersBtn');
      await press(page, `#ordersPanel [data-order="${cmd}"]`);
    } else await page.keyboard.press(key);
  }
  await page.waitForFunction(() => ['settlement', 'town'].includes(window.Crownless.game.mode), null, { timeout: 15_000 });
  expect(await game(page, (CL) => [CL.campaign.gold, CL.campaign.roster.length, CL.campaign.roster.every((s) => s.woundedUntil === null)])).toEqual([300, 3, true]);
});

test('without the guide, the first fight says how to fight, on one line', async ({ page }) => {
  await begin(page, { at: null });
  await game(page, (CL) => {
    CL.combat.startBattle({ id: 't', name: 'T', map: 'grass_field', waves: [{ looter: 3 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    CL.game.enemies[0].x = CL.game.hero.x + 220;
  });
  await expect(page.locator('#tipText')).toHaveText(page.crownlessTouch ? 'Walk with the stick. ATTACK strikes, and BLOCK raises your guard.' : 'W A S D walks, Space strikes, and Shift raises your guard.');
  await shot(page, 'fight');
  await press(page, '#tipOk');
  await expect(page.locator('#tipText')).toHaveText(page.crownlessTouch ? /^ORDERS tells/ : /^Your men: H/);
});
