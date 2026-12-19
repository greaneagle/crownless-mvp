// P13-07: a remark in the game, at desktop and phone size: a companion with the company speaks when
// something happens (the message line, with their name), and the Journal's chronicle keeps the words.
// (Choosing, cooldowns, the daily limit and the checks are in tests/story.test.js.)
const { test, expect, open, waitMode, game, press, newGame } = require('./helpers');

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
  await press(page, '#placeJournalBtn');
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
