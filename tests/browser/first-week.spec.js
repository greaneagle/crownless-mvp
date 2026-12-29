// P17-10: the first week by real input: a job that suits, the choice explained, one order from the overview,
// the pay, the list, what you could become and the four roads. The rules are in tests/first-week.test.js.
const { test, expect, open, newGame, game, press, pressTown, pressAt, canvasToPage, waitMode, expectLayoutSound } = require('./helpers');

/** The letter delivered, the first day's list done, and the guide still on, in Stonebridge. */
async function begin(page, { paid = false, at = 'stonebridge', settings = {}, soldiers = 0 } = {}) {
  await open(page, { settings });
  await newGame(page);
  await game(page, (CL, [sid, done, men]) => {
    const c = CL.campaign;
    c.story.guide = { level: 'full', done: ['friend', 'foe', 'pace', 'food', 'wear', 'hire', 'job', 'list'] };
    CL.story.finish(c, 'q1', 'done');
    c.gold = 200;
    c.food = 20;
    if (done) c.contractsDone = 1;
    for (let i = 0; i < men; i++) CL.save.addSoldier(c, 'levy');
    const s = CL.content.table('settlements').stonebridge;
    Object.assign(c.world, { location: sid, x: s.mapX, y: s.mapY });
    if (sid) CL.town.enterPlace(sid);
    else CL.ui.changeMode('map');
  }, [at, paid, soldiers]);
}

const did = (page, id) => game(page, (CL, x) => CL.campaign.story.guide.done.includes(x), id);
const card = (page) => page.locator('#tipCard');
/** The card stands clear of these. */
async function clearOf(page, selector) {
  const a = await card(page).boundingBox();
  for (const b of await page.locator(selector).evaluateAll((l) => l.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect().toJSON()))) {
    expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${selector}: ${JSON.stringify([a, b])}`).toBe(true);
  }
}
const shot = (page, name) => page.screenshot({ path: test.info().outputPath(`${name}.png`), scale: 'css' });

test('a job that suits, the choice, one order from the overview, the pay, then the list opens by itself', async ({ page }) => {
  test.setTimeout(180_000);
  await begin(page, { soldiers: 5 });
  await pressTown(page, page.locator('#prep button', { hasText: 'Contracts' }).first());
  await waitMode(page, 'contracts');
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#tipText')).toHaveText(/^The camp is .* away; you have .*\. It pays \d+ crowns\. Your chances: (safe|likely), about \d+%\. One job at a time\.$/);
  await clearOf(page, '.contractCard.suits button');
  await shot(page, 'board');
  await expect.poll(() => did(page, 'board')).toBe(true);
  await press(page, page.locator('.contractCard.suits button'));
  await game(page, (CL) => { // beside the camp
    const c = CL.campaign;
    CL.world.leaveSettlement();
    c.parties = c.parties.filter((p) => p.contractId);
    Object.assign(c.world, { x: c.contract.x, y: c.contract.y });
    CL.parties.open(c.contract.partyId);
  });
  await waitMode(page, 'encounter');
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#tipText')).toHaveText(/^You should win this.*Attack: you fight it yourself\. Auto-resolve: your captain-at-arms does\.$/);
  await clearOf(page, '#encounterOptions button');
  await shot(page, 'choice');
  await expect.poll(() => did(page, 'choice')).toBe(true);
  await press(page, page.locator('#encounterOptions button', { hasText: 'Attack' }));
  await waitMode(page, 'prepare');
  await press(page, page.locator('#prepPanel button', { hasText: /^Fight$/ }));
  await waitMode(page, 'battle');
  // The lines meet: the overview is offered.
  await game(page, (CL) => {
    for (const s of CL.game.allies) s.hp = s.maxHp = 5000;
    CL.game.hero.hp = CL.game.hero.maxHp = 5000;
    CL.combat.order('all', 'charge');
  });
  await expect.poll(() => game(page, (CL) => CL.tips.showing()?.id), { timeout: 60_000 }).toBe('step:overview');
  await shot(page, 'overview-offered');
  const map = () => (page.crownlessTouch ? press(page, '#mapBtn') : page.keyboard.press('KeyM'));
  await map();
  await expect(page.locator('#tipText')).toHaveText(/where your men should go/);
  const t = await game(page, (CL) => CL.game.t);
  await shot(page, 'overview');
  expect(await game(page, (CL) => CL.game.t), 'held still').toBe(t);
  await map(); // closed without an order: it is asked again
  await expect.poll(() => game(page, (CL) => CL.tips.showing()?.id), { timeout: 20_000 }).toBe('step:overview');
  await map();
  const r = await game(page, (CL) => CL.tactics.overviewRect(CL.game));
  const at = await canvasToPage(page, r.x + r.w * 0.5, r.y + r.h * 0.62);
  await pressAt(page, at.x, at.y);
  await expect(page.locator('#tipText')).toHaveText(/^Order given/);
  expect(await did(page, 'command')).toBe(true);
  await shot(page, 'order-given');
  await map();
  await expect(card(page)).toBeHidden();
  await game(page, (CL) => {
    for (const e of CL.game.enemies) e.hp = 1;
    CL.combat.order('all', 'charge');
  });
  await waitMode(page, 'result', 90_000);
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
  await game(page, (CL) => {
    const s = CL.content.table('settlements').stonebridge;
    Object.assign(CL.campaign.world, { location: 'stonebridge', x: s.mapX, y: s.mapY });
    CL.town.enterPlace('stonebridge');
    CL.ui.changeMode('contracts');
  });
  await press(page, page.locator('.contractCard button', { hasText: 'Collect payment' }));
  await press(page, '#campaignDock [data-dock="town"]');
  const list = page.locator('#firstDayDialog');
  await expect(list).toBeVisible({ timeout: 10_000 });
  await expect(list.locator('h2')).toHaveText('Your first week');
  await expect(list.locator('li.done')).toHaveCount(2);
  await shot(page, 'list');
});

test('what you could become, then a road: the mark is on the map and the guide ends', async ({ page }) => {
  await begin(page, { paid: true });
  const list = page.locator('#firstDayDialog');
  await expect(list).toBeVisible({ timeout: 10_000 });
  await press(page, list.locator('li[data-step="become"] button'));
  const page1 = page.locator('#becomeDialog');
  await expect(page1.locator('li.now')).toHaveAttribute('data-rung', 'captain');
  await expect(page1.locator('li.next')).toContainText('of 150');
  await expectLayoutSound(page, ['#becomeDialog [data-close]']);
  await shot(page, 'become');
  await press(page, page1.locator('[data-close]'));
  await expect(page.locator('#townStepsBtn')).toHaveText('▸ Your first week: 2 of 4 done');
  await press(page, '#townStepsBtn');
  await press(page, list.locator('li[data-step="road"] button'));
  const roads = page.locator('#roadsDialog');
  await expect(roads.locator('li[data-road]')).toHaveCount(4);
  await expectLayoutSound(page, ['#roadsDialog li:first-child button', '#roadsDialog li:last-child button']);
  await shot(page, 'roads');
  await press(page, roads.locator('li[data-road="work"] button'));
  await expect(page.locator('#message')).toHaveText(/^Marked on the map: .*\. The guide ends here\. How to Play is in Settings\.$/);
  await expect(page.locator('#townStepsBtn')).toHaveCount(0);
  const spot = await game(page, (CL) => CL.firstWeek.road().spot);
  expect(await game(page, (CL) => CL.story.marks()[0].id)).toBe(spot.id);
  // Changed in the Journal, then taken off: it closes nothing.
  await press(page, '#campaignDock [data-dock="journal"]');
  await expect(page.locator('#journalRoads')).toContainText(`Work for hire: ${spot.name}, marked on the map.`);
  await expect(page.locator('#journalWeek')).toHaveCount(0);
  await press(page, '#journalRoadsBtn');
  await press(page, roads.locator('li[data-road="work"] button'));
  await expect(roads.locator('li.now')).toHaveCount(0);
  await press(page, roads.locator('li[data-road="lists"] button'));
  await expect(page.locator('#journalRoads')).toContainText('Fight in a tournament:');
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
  await page.waitForTimeout(600);
  await shot(page, 'marked');
});

test('Show on the map turns the view to the place, and Go on gives it back', async ({ page }) => {
  await begin(page, { at: null });
  await press(page, '#campaignDock [data-dock="journal"]');
  await press(page, '#journalBecomeBtn');
  await press(page, page.locator('#becomeDialog li.next button'));
  await waitMode(page, 'map');
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#tipTitle')).toHaveText('Stonebridge');
  await shot(page, 'where');
  await press(page, '#tipOk');
  await expect(card(page)).toBeHidden();
});

test('the bill: the first wound, wages and low food, one card at a time, each once', async ({ page }) => {
  await begin(page, { at: null, soldiers: 3 });
  await game(page, (CL) => {
    const c = CL.campaign;
    c.parties = [];
    c.roster[0].woundedUntil = c.day + 2;
    c.food = 1;
    CL.upkeep.payWages(c);
  });
  for (const words of [/^One of your soldiers is hurt/, /^You paid your soldiers \d+ crowns/, /^Less than two days of food/]) {
    await expect(page.locator('#tipText')).toHaveText(words, { timeout: 10_000 });
    await expect(card(page)).toBeVisible();
    await clearOf(page, '#campaignDock button');
    await shot(page, `bill-${words.source.slice(1, 9)}`);
    await press(page, '#tipOk');
  }
  await page.waitForTimeout(1500);
  expect(await game(page, (CL) => CL.tips.showing()?.id || null)).not.toBe('look');
  expect(await game(page, (CL) => ['wound', 'wages', 'hunger'].every((x) => CL.campaign.story.guide.done.includes(x)))).toBe(true);
});

test('the pages fit a small phone with larger text, nothing cut off', async ({ page }) => {
  const sizes = page.crownlessTouch ? [[667, 375], [812, 375]] : [[1280, 720]];
  await begin(page, { paid: true, settings: { textSize: 'larger' } });
  await press(page, '#firstDayClose');
  await page.evaluate(() => document.documentElement.style.setProperty('--ui-reading', '"DejaVu Sans", Verdana, sans-serif')); // GitHub's letters are as wide
  await press(page, '#campaignDock [data-dock="journal"]');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const [button, id] of [['#journalBecomeBtn', '#becomeDialog'], ['#journalRoadsBtn', '#roadsDialog']]) {
      await press(page, button);
      await shot(page, `${id.slice(1)}-${width}`);
      const [over, cut] = await page.evaluate((s) => {
        const d = document.querySelector(s);
        return [d.scrollWidth - d.clientWidth, [...d.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).length];
      }, id);
      expect([over, cut], `${id} ${width}`).toEqual([0, 0]);
      await press(page, page.locator(`${id} [data-close]`)); // a longer page scrolls to it
    }
  }
});
