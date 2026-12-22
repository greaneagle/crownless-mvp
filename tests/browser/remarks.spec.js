// P13-07: a remark in the game, at desktop and phone size: a companion with the company speaks when
// something happens (the message line, with their name), and the Journal's chronicle keeps the words.
// (Choosing, cooldowns, the daily limit and the checks are in tests/story.test.js.)
const { test, expect, open, waitMode, game, pressTown, newGame } = require('./helpers');

test('Remarks: Sigrun speaks when bandits are beaten, and the chronicle keeps it', async ({ page }) => {
  await open(page);
  await newGame(page);
  // Test setup: the company in Oakford with Sigrun; then a band of raiders is beaten.
  await game(page, (CL) => {
    const c = CL.campaign;
    const s = CL.content.get('settlements', 'oakford');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'oakford' });
    CL.retinue.join(c, 'sigrun');
    CL.retinue.afterBattle(c, { win: true, down: [], foe: 'bandit' });
    CL.ui.refreshRoster();
  });
  await expect(page.locator('#message')).toHaveText('Sigrun Ashfoot: “One band fewer on the roads. Good. There are always more.”');
  await pressTown(page, '#placeJournalBtn');
  await waitMode(page, 'journal');
  const card = page.locator('.chronicleCard');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toContainText('Sigrun Ashfoot: “One band fewer on the roads.');
  const box = await card.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
});

test('Remarks: a message said just after a remark (the toll paid) shows with it, not over it', async ({ page }) => {
  await open(page);
  await newGame(page);
  // Test setup: Sigrun with the company; a toll is paid (her remark), then its own message follows at once.
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.retinue.join(c, 'sigrun');
    c.day += 1;
    CL.retinue.onEvent(c, 'toll_paid');
    CL.ui.message('You pay 20 crowns. The Road Reavers let you pass.');
  });
  await expect(page.locator('#message')).toHaveText('You pay 20 crowns. The Road Reavers let you pass. Sigrun Ashfoot: “You paid them. Now they will buy more spears and do it to the next carter.”');
});

test('Remarks: a word on a good sale shows in the market, where the message line is covered (P13-14)', async ({ page }) => {
  await open(page);
  await newGame(page);
  // Test setup: Iacopo with the company in Stonebridge, with a load bought cheaply elsewhere.
  await game(page, (CL) => {
    const c = CL.campaign;
    const s = CL.content.get('settlements', 'stonebridge');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'stonebridge' });
    CL.retinue.join(c, 'iacopo');
    c.roster.length = 0;
    const good = CL.trade.goods()[0].id;
    c.cargo = { [good]: 4 };
    c.cargoPaid = { [good]: 1 };
    CL.ui.changeMode('trade');
  });
  await page.locator('#tradeGoods button:enabled', { hasText: 'Sell 1' }).first().click();
  const talk = page.locator('#tradeTalk');
  await expect(talk).toContainText('Iacopo Lanza: “Bought low, sold high.');
  await talk.scrollIntoViewIfNeeded();
  const box = await talk.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  await page.screenshot({ path: `test-results/sale-${page.viewportSize().width}.png` });
});
