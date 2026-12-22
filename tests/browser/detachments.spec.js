// P7-05: sending a patrol from the Detachments screen and calling it back, by real input, at desktop
// and phone size. (The rules are checked in tests/detachments.test.js.)
const { test, expect, open, waitMode, game, press, newGame, debug, pressTown } = require('./helpers');

test('Detachments: choose a captain and soldiers, send them, send a courier after them', async ({ page }) => {
  await open(page);
  await newGame(page);
  await debug(page, '[data-cheat="gold"][data-n="1000"]');
  await debug(page, '[data-cheat="food"][data-n="10"]');
  // Test setup: a veteran guard (tier 3, 12 battles) and five others.
  const vet = await game(page, (CL) => {
    const c = CL.campaign;
    for (const t of ['guard', 'footman', 'footman', 'hunter', 'hunter', 'levy']) CL.save.addSoldier(c, t);
    const g = c.roster.find((s) => s.troop === 'guard');
    g.record.battles = 12;
    CL.ui.refreshRoster();
    return g.name;
  });
  await pressTown(page, '#detachBtn');
  await waitMode(page, 'detachments');
  const screen = page.locator('#detachScreen');
  // P12-20: the captain's standing on the choice.
  await expect(screen.locator('button', { hasText: vet }).first()).toHaveText(`${vet} · Guard · 12 battles`);
  await press(page, screen.locator('button', { hasText: vet }).first());
  await press(page, screen.locator('button', { hasText: 'Half the company' }));
  await expect(screen).toContainText('Soldiers going (3)');
  await press(page, screen.locator('button', { hasText: 'Send them' }));
  const sent = await game(page, (CL) => ({ out: CL.detachments.active(CL.campaign).length, roster: CL.campaign.roster.length }));
  expect(sent).toEqual({ out: 1, roster: 3 });
  await expect(screen).toContainText(`${vet}’s patrol · out`);
  await expect(screen.locator('.patrolCaptain')).toHaveText(`Led by ${vet}, Guard, a veteran of 12 battles.`); // P12-20
  await press(page, screen.locator('button', { hasText: 'Send a courier' }));
  await expect(screen.locator('button', { hasText: 'Courier on the way' })).toBeDisabled();
  for (const b of await screen.locator('button').all()) {
    await b.scrollIntoViewIfNeeded();
    const box = await b.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(page.crownlessTouch ? 44 : 20);
  }
  await press(page, '#primaryBtn'); // Back
  await waitMode(page, 'settlement');
});

test('P12-20: with nobody fit to captain, the screen names who is closest and what they lack', async ({ page }) => {
  await open(page);
  await newGame(page);
  const name = await game(page, (CL) => {
    const c = CL.campaign;
    c.roster = [];
    for (const t of ['footman', 'guard', 'levy']) CL.save.addSoldier(c, t);
    const g = c.roster.find((s) => s.troop === 'guard');
    g.record.battles = 7;
    CL.ui.refreshRoster();
    return g.name;
  });
  await pressTown(page, '#detachBtn');
  await waitMode(page, 'detachments');
  await expect(page.locator('#detachScreen .nearestCaptain')).toHaveText(`Closest: ${name}, Guard, 7 battles. Can captain a patrol after 3 more battles.`);
});
