// P17-04: three ways into the game: the quick start, the creator's four steps, how to begin; and the
// opening's window (Leave the guide, Skip the opening) from the village, the map, the Journal and the giver.
const { test, expect, open, waitMode, inVillage, game, press, newGame, takeTask, expectLayoutSound } = require('./helpers');

const state = (page) => game(page, (CL) => {
  const c = CL.campaign;
  return { q0: CL.story.questStatus(c, 'q0'), now: CL.story.currentQuest()?.objective, letter: c.inventory.sealed_letter || 0, men: c.roster.length, tam: c.roster.filter((x) => x.name === 'Tam the cowherd').length, gold: c.gold, level: CL.story.guideLevel(c) };
});
const SKIPPED = { q0: 'done', now: 'Take the sealed letter to Elder Maren in Stonebridge.', letter: 1, men: 3, tam: 1, gold: 60, level: 'off' };
const create = async (page) => {
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
};

test('P17-04: three taps to the village with the recommended captain, or New game and Start', async ({ page }) => {
  await open(page);
  await create(page); // 1
  await expect(page.locator('#overlayTitle')).toHaveText('A NEW GAME');
  await expect(page.locator('#quickNote')).toContainText('a Farmhand of Valedorn');
  await expect(page.locator('[data-begin="full"]')).toHaveAttribute('aria-checked', 'true'); // a new device
  await expectLayoutSound(page, ['#primaryBtn', '#secondaryBtn', '#createMenuBtn', '[data-begin="full"]', '[data-begin="story"]']);
  await press(page, '#primaryBtn'); // 2
  await inVillage(page); // P17-05: on the green
  const s = await game(page, (CL) => [CL.campaign.character.origin, CL.campaign.startRealm, CL.campaign.world.location, CL.campaign.character.attributePoints, CL.story.guideLevel()]);
  expect(s).toEqual(['farmhand', 'valedorn', 'oakford', 0, 'full']);
  await waitMode(page, 'talk'); // P17-06: Edda comes over
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'town');
  await expect(page.locator('#hudStepsBtn')).toHaveText('▸ First steps 1 of 8: Talk to Edda');
});

test('P17-04: a device that has played the opening begins on Just the story: no list, no cards, the marks kept', async ({ page }) => {
  await open(page, { storage: { crownless_opening_done: '1' } });
  await create(page);
  await expect(page.locator('[data-begin="story"]')).toHaveAttribute('aria-checked', 'true');
  await press(page, '#primaryBtn');
  await waitMode(page, 'talk'); // P17-06: the giver comes over all the same
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'town');
  await page.waitForTimeout(2500); // the guide's own look
  await expect(page.locator('#tipCard')).toBeHidden();
  await expect(page.locator('#hudStepsBtn')).toHaveText('▸ Skip the opening');
  expect(await game(page, (CL) => [CL.story.questStatus(CL.campaign, 'q0'), CL.story.marks().length > 0])).toEqual(['active', true]);
});

test('P17-04: Skip the opening at creation, for everyone: after the rescue, the letter in hand', async ({ page }) => {
  await open(page);
  await create(page);
  await press(page, '[data-begin="skip"]');
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  expect(await state(page)).toEqual(SKIPPED);
  await expect(page.locator('#townSteps button')).toHaveCount(0);
});

test('P17-04: Make my own: four short steps, Back keeps every choice, Begin only on the last', async ({ page }) => {
  await open(page, { settings: { textSize: 'larger' } });
  await create(page);
  await press(page, '#secondaryBtn');
  const title = page.locator('#overlayTitle');
  const next = page.locator('#primaryBtn');
  const pages = () => page.evaluate(() => {
    const m = document.querySelector('#overlay .modal');
    return m.scrollHeight / m.clientHeight;
  });
  await expect(title).toHaveText('YOUR KINGDOM AND PAST · 1 of 4');
  await expect(next).toHaveText('Next');
  await press(page, page.locator('#realmChoices button', { hasText: 'Vessaro' }));
  await press(page, page.locator('#bgChoices button', { hasText: 'Peddler' }));
  await expect(page.locator('#createNote')).toContainText('Fair first days.');
  await expect(page.locator('#createWho')).toHaveText('Wanderer, Peddler');
  expect(await pages()).toBeLessThan(2.2);
  await press(page, next);
  await expect(title).toHaveText('YOUR NAME AND LOOK · 2 of 4');
  await page.locator('#heroName').fill('Ines');
  await press(page, page.locator('#cloakChoices button').nth(2));
  const cloak = await page.locator('#cloakChoices [aria-checked="true"]').getAttribute('aria-label');
  expect(await pages()).toBeLessThan(3);
  await press(page, next);
  await expect(title).toHaveText('YOUR STRENGTHS · 3 of 4');
  await expect(page.locator('#strengthsLeft')).toHaveText('All five points placed.'); // the Peddler's own
  await press(page, page.getByRole('button', { name: 'Take a point from Charisma' }));
  expect(await pages()).toBeLessThan(2.2);
  await press(page, next);
  await expect(title).toHaveText('HOW TO BEGIN · 4 of 4');
  await expect(next).toHaveText('Begin');
  await press(page, '[data-begin="story"]');
  expect(await pages()).toBeLessThan(1.3);
  // Back to the first screen and forward again: all of it kept.
  for (let i = 0; i < 4; i++) await press(page, '#secondaryBtn');
  await expect(title).toHaveText('A NEW GAME');
  await press(page, '#secondaryBtn');
  await expect(page.locator('#realmChoices [aria-checked="true"]')).toContainText('Vessaro');
  await expect(page.locator('#bgChoices [aria-checked="true"]')).toContainText('Peddler');
  await press(page, next);
  await expect(page.locator('#heroName')).toHaveValue('Ines');
  await expect(page.locator('#cloakChoices [aria-checked="true"]')).toHaveAttribute('aria-label', cloak);
  await press(page, next);
  await expect(page.locator('#strengthsLeft')).toContainText('1 point to place');
  await press(page, next);
  await expect(page.locator('[data-begin="story"]')).toHaveAttribute('aria-checked', 'true');
  await press(page, next);
  await inVillage(page);
  expect(await game(page, (CL) => [CL.campaign.character.name, CL.campaign.character.origin, CL.campaign.startRealm, CL.campaign.character.attributePoints, CL.story.guideLevel()])).toEqual(['Ines', 'peddler', 'vessaro', 1, 'story']);
});

test('P17-04: in the village: two taps leave the guide, two more skip; two quick taps on Skip give it once; a reload keeps it', async ({ page }) => {
  await open(page);
  await newGame(page, { opening: true });
  await expect(page.locator('#tipCard')).toBeVisible();
  await press(page, '#tipOk');
  await press(page, '#townStepsBtn');
  await expect(page.locator('#openingDialog')).toContainText('You keep three soldiers, Tam among them, and the sealed letter for Elder Maren in Stonebridge.');
  await press(page, '#openingBack'); // Go on: nothing has changed
  expect(await game(page, (CL) => CL.story.guideLevel())).toBe('full');
  await press(page, '#townStepsBtn');
  await press(page, '#leaveGuideBtn');
  await expect(page.locator('#townStepsBtn')).toHaveText('▸ Skip the opening');
  expect(await game(page, (CL) => [CL.story.guideLevel(), CL.story.questStatus(CL.campaign, 'q0')])).toEqual(['story', 'active']);
  await press(page, '#townStepsBtn');
  await expect(page.locator('#leaveGuideBtn')).toHaveCount(0);
  await page.locator('#skipOpeningBtn').evaluate((b) => {
    b.click();
    b.click();
  });
  expect(await state(page)).toEqual(SKIPPED);
  await expect(page.locator('#townSteps button')).toHaveCount(0);
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  expect(await state(page)).toEqual(SKIPPED);
});

test('P17-04: skipped from the giver’s conversation, and from the Journal; on the map a ride waits behind the window and goes on', async ({ page }) => {
  await open(page, { settings: { mapSpeed: 'relaxed' } });
  await newGame(page, { opening: true });
  await press(page, '#tipOk');
  await press(page, page.locator('#peopleHere button[data-cast="giver"]'));
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'I have my own road.' }));
  await press(page, '#openingBack');
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'settlement');
  if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
  // Test setup: the drill is offered already (three ride at once here, so it could come before the village is seen: drill.spec.js).
  await game(page, (CL) => {
    CL.game.drillAsked = CL.campaign;
  });
  await takeTask(page);
  // Test setup: the company gathered and on the road.
  await game(page, (CL) => {
    while (CL.story.enlist(CL.campaign));
    CL.story.lessonDone(CL.campaign, 'look'); // the places on the way: opening-play.spec.js
    CL.world.leaveSettlement();
    const at = CL.story.castOf(CL.campaign).hideout;
    CL.game.travel = { type: 'point', x: at.x, y: at.y };
  });
  await waitMode(page, 'map');
  expect(await game(page, (CL) => Boolean(CL.game.travel))).toBe(true);
  await press(page, '#hudStepsBtn');
  await expect(page.locator('#openingDialog li.now')).toContainText('Reach the old mill');
  const where = () => game(page, (CL) => [CL.campaign.world.x, CL.campaign.world.y, Boolean(CL.game.travel)]);
  const held = await where();
  expect(held[2]).toBe(false);
  await page.waitForTimeout(400);
  expect(await where()).toEqual(held);
  await press(page, '#openingBack');
  await expect.poll(async () => (await where())[2]).toBe(true);
  await game(page, (CL) => (CL.game.travel = null));
  await press(page, '#campaignDock [data-dock="journal"]');
  await waitMode(page, 'journal');
  await press(page, '#journalStepsBtn');
  await press(page, '#skipOpeningBtn');
  expect(await state(page)).toEqual(SKIPPED);
  await expect(page.locator('#journalSteps')).toHaveCount(0);
  expect(await game(page, (CL) => CL.campaign.parties.some((p) => p.questTag === 'q0_robbers'))).toBe(false);
});
