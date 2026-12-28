// P17-12: the Wait screen says what a wait eats and costs and what one could wait for; the wait stops
// before the company starves; the odds are said in words; in the first week a lost fight is asked twice.
const { test, expect, open, waitMode, game, press, newGame, toMap, debug, expectLayoutSound } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
  await debug(page, '[data-cheat="clearParties"]');
  await toMap(page);
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.parties.tick = () => {}; // an empty road
    c.roster = [];
    for (let i = 0; i < 9; i++) CL.save.addSoldier(c, 'levy');
    Object.assign(c, { gold: 500, food: CL.upkeep.dailyRations(c) * 3 });
  });
});

const wait = async (page) => {
  await press(page, '#waitBtn');
  await waitMode(page, 'wait');
};

test('the Wait screen warns, the wait stops, and going on is on purpose', async ({ page }) => {
  await wait(page);
  const bill = page.locator('#waitBill');
  await press(page, '#waitScreen [data-wait="24"]');
  await expect(bill).toHaveText('Food: your company eats 2 rations of 6.');
  await press(page, '#waitScreen [data-wait="168"]');
  await expect(bill.locator('.waitWarn')).toHaveText('Food: only a day’s worth is left after 2 days. The wait stops there.');
  await expect(page.locator('#primaryBtn')).toHaveText('Wait 7 days');
  // Seen without scrolling, above the buttons that stay at the panel's foot.
  expect(await page.evaluate(() => document.querySelector('#waitBill').getBoundingClientRect().bottom <= document.querySelector('#overlayActions').getBoundingClientRect().top + 1)).toBe(true);
  await expectLayoutSound(page, ['#waitDaysUp', '#waitHoursUp', '#primaryBtn', '#secondaryBtn'], { info: ['#waitBill'], scrolled: true });
  const day = await game(page, (CL) => CL.campaign.day);
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => window.Crownless.game.mode === 'map' && !window.Crownless.game.waitPlan, null, { timeout: 15_000 });
  await expect(page.locator('#message')).toContainText('only a day of food is left');
  expect(await game(page, (CL) => CL.campaign.day) - day).toBeLessThan(2.1);
  await wait(page);
  await press(page, '#waitScreen [data-wait="72"]');
  await expect(bill.locator('.waitWarn').first()).toContainText('Then your company goes hungry');
  await expect(page.locator('#primaryBtn')).toHaveText('Wait anyway');
  // Food enough, but not the wages: the wait stops before payday, and says so; of two stops, the first.
  await press(page, '#secondaryBtn');
  const feed = (rations) => game(page, (CL, n) => Object.assign(CL.campaign, { gold: 0, food: n * CL.upkeep.dailyRations(CL.campaign) }), rations);
  await feed(60);
  await wait(page);
  await press(page, '#waitScreen [data-wait="168"]');
  await expect(bill.locator('p')).toHaveText([/^Food: your company eats 14 rations of 120\.$/, /^Wages: \d+ crowns due on day \d+, and you will be short\. The wait stops before then\.$/]);
  await press(page, '#secondaryBtn');
  await feed(2);
  await wait(page);
  await press(page, '#waitScreen [data-wait="168"]');
  await expect(bill.locator('p')).toHaveText([/^Food: only a day’s worth is left/]);
});

test('one can wait for the wounded and for more men', async ({ page }) => {
  const home = await game(page, (CL) => {
    const c = CL.campaign;
    c.food = 200;
    c.roster[0].woundedUntil = c.day + 1;
    const s = Object.values(CL.content.table('settlements')).filter((x) => x.services.includes('recruit')).sort((a, b) => CL.world.mapDist(c.world.x, c.world.y, a.mapX, a.mapY) - CL.world.mapDist(c.world.x, c.world.y, b.mapX, b.mapY))[0];
    Object.assign(c.world, { x: s.mapX, y: s.mapY });
    CL.party.takeMen(c, s.id, 99);
    return s.name;
  });
  await wait(page);
  await expect(page.locator('#waitFor button')).toHaveText(['Until a wounded soldier is fit: 1 day', new RegExp(`^Until more men come to ${home}: `)]);
  await press(page, '#waitFor [data-goal="wounded"]');
  await expect(page.locator('#waitFor [data-goal="wounded"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#primaryBtn')).toHaveText('Wait 1 day');
  await press(page, '#waitHoursUp');
  await expect(page.locator('#waitFor [data-goal="wounded"]')).toHaveAttribute('aria-pressed', 'false');
  await press(page, '#waitFor [data-goal="wounded"]');
  await press(page, '#primaryBtn');
  await expect(page.locator('#message')).toContainText('A wounded soldier is fit again.', { timeout: 15_000 });
});

test('odds in words; a fight you will probably lose is asked once more in the first week', async ({ page }) => {
  const meet = (troops, day) => game(page, (CL, { troops, day }) => {
    const c = CL.campaign;
    if (day) c.day = day;
    c.parties = [];
    const p = CL.parties.spawn(c, 'bandits');
    Object.assign(p, { x: c.world.x, y: c.world.y, troops });
    CL.parties.open(p.id);
  }, { troops, day });
  const buttons = page.locator('#encounterOptions button');
  await meet({ looter: 1 });
  await expect(buttons.filter({ hasText: 'Auto-resolve' })).toContainText(/(Safe|Likely): about \d+% to win/);
  await meet({ reaver: 40 });
  await expect(buttons.filter({ hasText: 'Auto-resolve' })).toContainText('You will probably lose: about 10% to win');
  await expect(buttons.filter({ hasText: 'Retreat' })).toContainText(/about \d+% to get away/);
  await press(page, buttons.filter({ hasText: 'Attack' }).first());
  await expect(buttons).toHaveText([/^Think again/, /^Fight anywayYou will probably lose/]);
  await press(page, buttons.first());
  await expect(buttons.first()).toContainText('Attack');
  await press(page, buttons.first());
  await press(page, buttons.filter({ hasText: 'Fight anyway' }));
  await waitMode(page, 'prepare');
  await expect(page.locator('#prepPanel button', { hasText: 'Simulate' })).toHaveText('Simulate · 10%, you will probably lose');
  await expectLayoutSound(page, ['#prepPanel .prepActions button:nth-child(1)', '#prepPanel .prepActions button:nth-child(2)'], { scrolled: true });
  await meet({ reaver: 40 }, 8);
  await press(page, buttons.first());
  await waitMode(page, 'prepare');
});
