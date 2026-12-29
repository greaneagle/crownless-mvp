// P13-11: the Journal's Lore page by real input at desktop and phone size, and a town's regional greeting.
// (The entries, what opens them, the news and the checks are in tests/lore.test.js.)
const { test, expect, open, waitMode, game, press, newGame, toMap, dock } = require('./helpers');

test('Lore: the Journal’s page shows the lands you have been to, names the rest, and Back returns to the Journal', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await game(page, (CL) => CL.story.emit('enter', { settlement: 'hrothgard' })); // test setup: you have been north
  await dock(page, 'journal');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalLoreBtn')).toHaveText('Lore: the lands you have seen (2 of 8)');
  await press(page, '#journalLoreBtn');
  await expect(page.locator('#overlayTitle')).toHaveText('LORE');
  const cards = page.locator('#journalScreen .loreCard');
  await expect(cards).toHaveCount(2);
  const north = page.locator('#journalScreen [data-lore="hrothmark"]');
  await expect(north.locator('h3')).toHaveText('Kingdom of Hrothmark');
  await expect(north).toContainText('no door in the Mark may be barred');
  await expect(north.locator('.loreSaying')).toHaveText('They say: “One fire is warmer than two.”');
  await expect(page.locator('#journalScreen .loreUnseen')).toContainText('Free City of Merrow');
  const vp = page.viewportSize();
  const box = await north.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 1);
  await press(page, '#primaryBtn');
  await waitMode(page, 'journal'); // still the Journal, on its first page
  await expect(page.locator('#overlayTitle')).toHaveText('JOURNAL');
  await expect(page.locator('#journalScreen .glanceCard')).toBeVisible();
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
});

test('Lore: in the streets a townsperson greets you in their land’s way, the first time', async ({ page }) => {
  await open(page);
  await newGame(page);
  const said = await game(page, (CL) => {
    CL.campaign.world.location = 'hrothgard';
    CL.town.enter();
    CL.town.open(CL.game.town.npcs.find((n) => n.action === 'trade'));
    return CL.game.talk.line;
  });
  await waitMode(page, 'talk');
  expect(said).toMatch(/^(Warm hands to you\.|Come in from the wind\.)/);
  await expect(page.locator('#overlayText')).toContainText(said);
});
