// Flows 1 and 2: the page starts cleanly, and a new character can be made (W-00).
const { test, expect, open, waitMode, game, press, newGame, fixtureCampaign, expectLayoutSound } = require('./helpers');

test('the page loads without errors and the title screen shows the version', async ({ page }) => {
  await open(page);
  const build = await game(page, (CL) => CL.BUILD);
  await expect(page.locator('#overlayTitle')).toHaveText('CROWNLESS');
  await expect(page.locator('#version')).toContainText(`v${build}`);
  // No save yet: New game is offered, not Continue.
  await expect(page.locator('#primaryBtn')).toHaveText('New game');
  await expect(page.locator('#secondaryBtn')).toBeHidden();
  await expect(page.locator('#titleExtras')).toBeVisible();
});

test('with a save in the browser, the title offers Continue (and New game behind a confirmation)', async ({ page }) => {
  await open(page, { storage: { crownless_save: fixtureCampaign('saves-4.2', 'campaign-day20.json') } });
  await expect(page.locator('#primaryBtn')).toHaveText('Continue');
  await expect(page.locator('#secondaryBtn')).toHaveText('New game');
  await press(page, '#secondaryBtn');
  await expect(page.locator('#secondaryBtn')).toHaveText('Erase save and start over?');
  expect(await game(page, (CL) => CL.game.mode)).toBe('title');
});

test('character creation: name, presentation, origin and cloak, then the first settlement opens', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await expect(page.locator('#overlayTitle')).toHaveText('A NEW WANDERER');
  await page.locator('#heroName').fill('Ada Tester');
  await page.locator('#heroGender').selectOption('woman');
  const origins = page.locator('#bgChoices button');
  await expect(origins).toHaveCount(5); // P10-05: the traveller, the noble, the farmhand, the scout, the peddler
  await press(page, origins.nth(3)); // Scout
  await expect(page.locator('#skipOpeningRow')).toBeHidden(); // P13-05: a device that has not played the opening
  const cloaks = page.locator('#cloakChoices button');
  expect(await cloaks.count()).toBeGreaterThan(1);
  await press(page, cloaks.nth(2));
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  const ch = await game(page, (CL) => ({ ...CL.campaign.character, place: CL.campaign.world.location, saved: Boolean(localStorage.getItem('crownless_save')) }));
  expect(ch.name).toBe('Ada Tester');
  expect(ch.gender).toBe('woman');
  expect(ch.origin).toBe('scout');
  expect(ch.place).toBe('oakford'); // P13-05: every origin begins in the village, with the rescue
  expect(ch.saved).toBe(true);
  await expect(page.locator('#overlayTitle')).toHaveText('OAKFORD');
});

test('P12-07: your look in the creator: a face, hair, beard, a custom skin; Randomise and Reset; kept in the game', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await page.locator('#heroGender').selectOption('man');
  const ed = page.locator('#lookEditor');
  const choose = (name) => press(page, ed.getByRole('radio', { name, exact: true }));
  await choose('Weathered');
  await choose('Hair: Red');
  await choose('Long');
  await choose('Full beard');
  await choose('Eyes: Blue');
  await choose('Cloak: Black');
  await ed.locator('.lookCustom').first().fill('#4a2f22'); // Custom skin
  await expect(ed.getByRole('radio', { name: 'Full beard' })).toHaveAttribute('aria-checked', 'true');
  // Randomise then Reset change only the look; then choose again and begin.
  await page.locator('#heroName').fill('Bran Look');
  await press(page, '#lookRandom');
  await press(page, '#lookReset');
  await expect(ed.getByRole('radio', { name: 'Steady' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#heroName')).toHaveValue('Bran Look');
  await choose('Weathered');
  await choose('Full beard');
  await ed.locator('.lookCustom').first().fill('#4a2f22');
  await press(page, '#lookGear'); // the preview in the origin's kit
  await game(page, (CL) => {
    CL.game.plainStart = true;
  });
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  const look = await game(page, (CL) => JSON.parse(JSON.stringify(CL.campaign.character.look)));
  expect(look).toMatchObject({ skin: '#4a2f22', beardStyle: 'full', face: { shape: 'broad', nose: 'long', mouth: 'narrow', expression: 'grim' } }); // P14-01: the Weathered face, in ids
});

test('P12-08: your strengths in the creator: five points placed with + and −, Suggested and Clear, one kept for later', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  const ed = page.locator('#strengthsEditor');
  const row = (a) => ed.locator(`[data-strength="${a}"]`);
  await expect(page.locator('#strengthsLeft')).toContainText('5 points to place');
  await expect(row('str').locator('.strValue')).toHaveText('2'); // a Farmhand: 1 and the origin's 1
  await expect(row('str')).toContainText('+1 from your origin');
  await expect(row('int').locator('.strEffect')).toContainText('experience');
  await press(page, ed.getByRole('button', { name: 'Suggested for the Farmhand' }));
  await expect(page.locator('#strengthsLeft')).toHaveText('All five points placed.');
  await expect(row('str').getByRole('button', { name: 'Put a point in Strength' })).toBeDisabled();
  await press(page, ed.getByRole('button', { name: 'Take back every point placed' }));
  await expect(page.locator('#strengthsLeft')).toContainText('5 points to place');
  await expect(row('cha').getByRole('button', { name: 'Take a point from Charisma' })).toBeDisabled();
  for (let i = 0; i < 3; i++) await press(page, row('str').getByRole('button', { name: 'Put a point in Strength' }));
  await press(page, row('agi').getByRole('button', { name: 'Put a point in Agility' }));
  await press(page, row('agi').getByRole('button', { name: 'Put a point in Agility' }));
  await press(page, row('agi').getByRole('button', { name: 'Take a point from Agility' }));
  await expect(row('str').locator('.strValue')).toHaveText('5');
  await expect(page.locator('#strengthsLeft')).toContainText('1 point to place');
  await row('str').scrollIntoViewIfNeeded();
  await expectLayoutSound(page, ['[data-strength="str"] .strBtn >> nth=1', '[data-strength="cha"] .strBtn >> nth=0'], { info: ['[data-strength="str"] .strEffect'] });
  // Another origin keeps what was placed (its own +1 elsewhere).
  await press(page, page.locator('#bgChoices button', { hasText: 'Scout' }));
  await expect(row('str').locator('.strValue')).toHaveText('4');
  await expect(row('agi').locator('.strValue')).toHaveText('3');
  await game(page, (CL) => {
    CL.game.plainStart = true;
  });
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  const ch = await game(page, (CL) => JSON.parse(JSON.stringify(CL.campaign.character)));
  expect([ch.attributes, ch.attributePoints, ch.level, ch.spent.attributes]).toEqual([{ str: 4, agi: 3, int: 1, cha: 1 }, 1, 1, { str: 3, agi: 1 }]);
});

test('Back from character creation returns to the title without starting a game', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await press(page, '#secondaryBtn'); // Back
  await waitMode(page, 'title');
  expect(await game(page, () => localStorage.getItem('crownless_save'))).toBeNull();
});

test('the new-game helper reaches Stonebridge with the default Farmhand', async ({ page }) => {
  await open(page);
  await newGame(page);
  expect(await game(page, (CL) => [CL.campaign.character.origin, CL.campaign.world.location])).toEqual(['farmhand', 'stonebridge']);
});

test('P10-02: one world: a new game asks no world, and the coast is on the map', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await expect(page.locator('#worldPick')).toHaveCount(0); // P11-02: the retired chooser is gone
  expect(await game(page, (CL) => CL.worlds.installed().map((w) => w.id))).toEqual(['sundered_realm']);
  expect(await game(page, (CL) => ['gullhaven', 'harrowgate', 'calder'].map((id) => CL.content.get('settlements', id)?.name))).toEqual(['Gullhaven', 'Harrowgate', 'Calder']);
});

test('P10-04: choose your kingdom: six realms on the new-game screen; Ostrand begins in Harrowgate, its story cast from there', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  const realms = page.locator('#realmChoices button');
  await expect(realms).toHaveCount(6);
  await expect(realms.nth(0)).toHaveAttribute('aria-checked', 'true'); // Valedorn, as before
  await press(page, realms.nth(4));
  await expect(realms.nth(4)).toHaveAttribute('aria-checked', 'true');
  await expect(realms.nth(4)).toContainText('from Harrowgate');
  await expect(page.locator('#realmNote')).toContainText('Kingdom of Ostrand');
  await game(page, (CL) => (CL.game.plainStart = true)); // right after the rescue (P13-04; the origins have their own tests)
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  await expect(page.locator('#overlayTitle')).toHaveText('HARROWGATE');
  const s = await game(page, (CL) => ({ realm: CL.campaign.startRealm, at: CL.campaign.world.location, quest: CL.story.currentQuest()?.objective }));
  expect(s).toEqual({ realm: 'ostrand', at: 'harrowgate', quest: 'Take the sealed letter to Steward Liv in Harrowgate.' }); // P13-04: the plain start is the state after the rescue
  await expect(page.locator('#townMainPeople').getByRole('button', { name: 'Talk to Steward Liv', exact: true })).toBeVisible();
  await expect(page.locator('#townMainPeople, #townOtherPeople').getByRole('button', { name: 'Talk to Marshal Hakon', exact: true, includeHidden: true })).toHaveCount(1); // UX-DOCK: four main contacts, the rest in More people
});

test('P13-05: a new game opens on the rescue’s card, not the old guide steps; tips off still shows the story’s card', async ({ page }) => {
  await open(page, { settings: { tips: true } });
  await newGame(page, { opening: true });
  await expect(page.locator('#tipCard')).toBeVisible();
  await expect(page.locator('#tipTitle')).toHaveText('The Missing Driver');
  await expect(page.locator('#tipText')).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await expect(page.locator('#tipSkip')).toBeHidden();
  await press(page, '#tipOk');
  // No guide step anywhere the rescue teaches; on the map only the hint for the five creation points, kept.
  const due = (page) => game(page, (CL) => ['settlement', 'town', 'map', 'encounter', 'battle'].map((m) => CL.tips.due(m)?.id || null));
  expect(await due(page)).toEqual([null, null, null, null, null]); // P17-02: its Party button is not on this screen
  await game(page, (CL) => (CL.ui.onScreen = () => true)); // Test setup: as if each screen's buttons were there
  expect(await due(page)).toEqual([null, null, 'points', null, null]);
});

test('P13-05: Skip the opening is offered once this device has played it, and begins after the rescue', async ({ page }) => {
  await open(page);
  await page.evaluate(() => localStorage.setItem('crownless_opening_done', '1'));
  await press(page, '#primaryBtn'); // New game
  await waitMode(page, 'create');
  await page.locator('#heroName').fill('Returner');
  await press(page, page.locator('#bgChoices button', { hasText: 'Peddler' }));
  await expect(page.locator('#skipOpeningRow')).toBeVisible();
  await page.locator('#skipOpening').check();
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  const s = await game(page, (CL) => {
    const c = CL.campaign;
    return { q0: CL.story.questStatus(c, 'q0'), q1: CL.story.currentQuest()?.objective, letter: c.inventory.sealed_letter, men: c.roster.length, tam: c.roster.some((x) => x.name === 'Tam the cowherd'), gold: c.gold, saved: JSON.parse(localStorage.getItem('crownless_save')).story ? 'ok' : 'none' };
  });
  expect(s).toEqual({ q0: 'done', q1: 'Take the sealed letter to Elder Maren in Stonebridge.', letter: 1, men: 3, tam: true, gold: 105, saved: 'ok' });
  await expect(page.locator('#tipTitle')).not.toHaveText('The Missing Driver');
});
