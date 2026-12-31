// P17-15: one bar with one name for each screen, by hand and by keys 1 to 5; the stick and round buttons
// after a touch, the key strip after a key or a mouse; Logs and Debug under Report a problem.
const { test, expect, open, newGame, game, press, dock, toMap, waitMode, expectLayoutSound, sheetOpen, isWide, openTownPanel } = require('./helpers');

const shot = (page, name) => page.screenshot({ path: test.info().outputPath(`${name}.png`), scale: 'css' });
const input = (page) => page.locator('#stage').getAttribute('data-input');
const mode = (page) => game(page, (CL) => CL.game.mode);

/** Every button in sight outside the bar that has the name of one of its screens, and what the top bar holds. */
const doubles = (page) => page.evaluate(() => {
  const seen = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const word = (e) => (e.getAttribute('aria-label') || e.textContent).trim();
  return {
    twice: [...document.querySelectorAll('#stage button')].filter((b) => seen(b) && !b.closest('#campaignDock') && /^(Town|Town menu|Village menu|Road|Company|Party|Hero|Hero & gear|Journal|View (hero|company))$/.test(word(b))).map(word),
    top: [...document.querySelectorAll('#topRight button')].filter(seen).map(word),
  };
});

async function battle(page) {
  await game(page, (CL) => {
    for (let i = 0; i < 3; i++) CL.save.addSoldier(CL.campaign, 'levy');
    CL.combat.startBattle({ id: 't', name: 'T', map: 'grass_field', waves: [{ looter: 3 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    for (const e of CL.game.enemies) Object.assign(e, { speed: 0, reach: 0 });
  });
  await waitMode(page, 'battle');
}

test('each screen has one way in, with one name: the menu, the streets, the road, riding and waiting', async ({ page }) => {
  await open(page);
  await newGame(page);
  expect(await doubles(page)).toEqual({ twice: [], top: expect.any(Array) });
  await openTownPanel(page, 'business');
  expect((await doubles(page)).twice).toEqual([]);
  for (const [tab, m] of [['company', 'company'], ['hero', 'hero'], ['journal', 'journal'], ['town', 'settlement']]) {
    await dock(page, tab);
    await waitMode(page, m);
    expect((await doubles(page)).twice, tab).toEqual([]);
  }
  await game(page, (CL) => CL.town.enter(CL.campaign.world.location));
  await waitMode(page, 'town');
  // The streets keep their gates and people clear: Town, alone, leads back to the bar; its keys work.
  expect((await doubles(page)).top).toEqual(['Town', 'Settings']);
  await expect(page.locator('#campaignDock')).toBeHidden();
  await expectLayoutSound(page, ['#townMenuBtn', '#settingsBtn', '#attackBtn', '#joystick']);
  await shot(page, 'streets');
  await page.keyboard.press('Digit5');
  await waitMode(page, 'journal');
  await dock(page, 'town');
  await waitMode(page, 'settlement');
  await toMap(page);
  expect(await doubles(page)).toEqual({ twice: [], top: ['Wait', 'Settings'] });
  // As you ride: the Journal, and back to the ride.
  await game(page, (CL) => {
    CL.campaign.parties = [];
    CL.game.travel = { type: 'point', x: CL.campaign.world.x + 200, y: CL.campaign.world.y };
  });
  await expect(page.locator('#campaignDock')).toBeVisible();
  await dock(page, 'journal');
  await waitMode(page, 'journal');
  await dock(page, 'road');
  await waitMode(page, 'map');
  expect(await game(page, (CL) => Boolean(CL.game.travel))).toBe(true);
});

test('by keyboard alone: 1 to 5 open the bar’s screens, and Tab with Enter does too', async ({ page }) => {
  await open(page);
  await newGame(page);
  for (const [key, m] of [['3', 'company'], ['4', 'hero'], ['5', 'journal'], ['1', 'settlement'], ['2', 'map'], ['1', 'map'], ['5', 'journal'], ['2', 'map']]) {
    await page.keyboard.press(`Digit${key}`);
    await expect.poll(() => mode(page), { message: key }).toBe(m); // on the road there is no town to open
  }
  await page.locator('#campaignDock [data-dock="hero"]').focus();
  await page.keyboard.press('Enter');
  await waitMode(page, 'hero');
  if (!(await isWide(page))) {
    await page.getByRole('button', { name: 'Character & gear', exact: true }).focus();
    await page.keyboard.press('Enter');
  }
  await sheetOpen(page);
  // Not from behind Settings.
  await page.locator('#campaignDock [data-dock="road"]').focus();
  await page.keyboard.press('Enter');
  await press(page, '#settingsBtn');
  await page.locator('#settingsPanel h2').click();
  await page.keyboard.press('Digit5');
  expect(await mode(page)).toBe('map');
  await press(page, '#closeSettings');
  // In a fight they pick a division, as before.
  await battle(page);
  await page.keyboard.press('Digit2');
  expect(await game(page, (CL) => [CL.game.mode, CL.game.group])).toEqual(['battle', 'archer']);
});

test('the controls are those of what you play with, and a change lets go of what was held', async ({ page }) => {
  await open(page);
  await newGame(page);
  await battle(page);
  const stick = page.locator('#joystick');
  if (page.crownlessTouch) {
    expect(await input(page)).toBe('touch');
    await expect(stick).toBeVisible();
    // A held BLOCK, then a key: let go, and the stick is gone.
    await game(page, (CL) => (CL.game.blockHeld = true));
    await page.keyboard.down('KeyD');
    expect(await game(page, (CL) => [CL.game.blockHeld, CL.game.hold.KeyD])).toEqual([false, true]);
    await expect(stick).toBeHidden();
    await expect(page.locator('#attackBtn')).toBeVisible(); // in the strip
    await shot(page, 'phone-with-keys');
    await page.keyboard.up('KeyD');
    await page.locator('#game').tap({ position: { x: 300, y: 60 } });
    await expect(stick).toBeVisible();
    await page.mouse.move(200, 100);
    await page.mouse.move(240, 120);
    await expect(stick).toBeHidden();
    await page.locator('#game').tap({ position: { x: 300, y: 60 } });
    await expect(stick).toBeVisible();
  } else {
    expect(await input(page)).toBe('keys');
    await expect(stick).toBeHidden();
    // A laptop's touch screen brings them, a key puts them away.
    await page.locator('#topLeft').dispatchEvent('pointerdown', { pointerId: 9, pointerType: 'touch' });
    await expect(stick).toBeVisible();
    await page.keyboard.press('KeyH');
    await expect(stick).toBeHidden();
  }
});

test('the key strip on a PC: thin, says each key, its buttons work, and Settings turns it off', async ({ page }) => {
  test.skip(page.crownlessTouch, 'for a keyboard and a mouse');
  await open(page);
  await newGame(page);
  await battle(page);
  const strip = page.locator('#rightControls');
  const box = await strip.boundingBox();
  expect(box.height).toBeLessThan(40);
  await expectLayoutSound(page, ['#attackBtn', '#blockBtn', '#ordersBtn', '#pauseBtn', '#settingsBtn']);
  await page.keyboard.press('KeyO');
  await expect(page.locator('#ordersPanel')).toBeVisible();
  await shot(page, 'strip');
  await page.locator('#ordersBtn').click();
  await expect(page.locator('#ordersPanel')).toBeHidden();
  await press(page, '#settingsBtn');
  await page.locator('#setKeyStrip').uncheck();
  await press(page, '#closeSettings');
  await expect(page.locator('#attackBtn')).toBeHidden();
  await page.keyboard.press('KeyO');
  await expect(page.locator('#ordersPanel')).toBeVisible();
});

test('How to Play says click or tap by what you use; Logs and Debug are under Report a problem', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await press(page, '#settingsBtn');
  await press(page, '#settingsHelp');
  const text = await page.locator('#helpTopics').evaluate((e) => [...e.querySelectorAll('p')].map((p) => p.textContent).join(' '));
  if (page.crownlessTouch) expect(text).toMatch(/\btap\b/);
  else expect(text).not.toMatch(/\btaps?\b/i);
  expect(text).not.toMatch(/\bParty\b/);
  await press(page, '#closeHelp');
  await expect(page.locator('#debugBtn')).toBeHidden();
  await expect(page.locator('#cheatBtn')).toBeHidden();
  await press(page, '#settingsBtn');
  await page.locator('#reportLogsBtn').scrollIntoViewIfNeeded();
  await shot(page, 'report');
  await press(page, '#reportLogsBtn');
  await expect(page.locator('#debugPanel')).toBeVisible();
  await press(page, '#closeDebug');
  await press(page, '#settingsBtn');
  await press(page, '#reportDebugBtn');
  await expect(page.locator('#cheatPanel')).toBeVisible();
});
