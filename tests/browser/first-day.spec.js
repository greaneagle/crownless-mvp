// P17-09: the first day in town by real input: the road's cards, the letter, and "Before you ride on", each
// step by Show me and without it, in any order. The rules behind it are in tests/first-day.test.js.
const { test, expect, open, newGame, game, press, pressTown, waitMode, expectLayoutSound } = require('./helpers');

/** The rescue behind you and the guide still on, `at` a place or beside Stonebridge on the road. */
async function begin(page, { at = 'stonebridge', delivered = true, gold = 200, settings = {} } = {}) {
  await open(page, { settings });
  await newGame(page);
  await game(page, (CL, [sid, done, crowns]) => {
    const c = CL.campaign;
    c.story.guide = { level: 'full', done: [] };
    if (done) CL.story.finish(c, 'q1', 'done');
    c.gold = crowns;
    const s = CL.content.table('settlements').stonebridge;
    Object.assign(c.world, { location: sid, x: s.mapX, y: s.mapY });
    if (sid) CL.town.enterPlace(sid);
  }, [at, delivered, gold]);
}

const ticked = (page) => game(page, (CL) => CL.campaign.story.guide.done.filter((x) => CL.firstDay.TOWN.includes(x)));
const row = (page, id) => page.locator(`#firstDayDialog li[data-step="${id}"]`);

/** Show me: the card stands clear of what it names, and that can be pressed. */
async function showMe(page, id) {
  await press(page, '#townStepsBtn');
  await press(page, row(page, id).getByRole('button', { name: /^Show me/ }));
  await expect(page.locator('#tipCard')).toBeVisible();
  const control = page.locator(await game(page, (CL) => CL.tips.showing().control)).first();
  await expect(control).toBeVisible();
  await expect.poll(async () => {
    const [a, b] = [await page.locator('#tipCard').boundingBox(), await control.boundingBox()];
    return a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  }, { message: `${id}: the card is beside it` }).toBe(true);
  return control;
}
const home = async (page) => {
  await press(page, '#campaignDock [data-dock="town"]');
  await waitMode(page, 'settlement');
};

test('the letter: its person first, the small map, the next name, then the list opens once', async ({ page }) => {
  await begin(page, { delivered: false });
  await expect(page.locator('#townStepsBtn')).toHaveText('▸ Before you ride on: 0 of 5 done');
  const first = page.locator('#townMainPeople button').first();
  await expect(first).toHaveAttribute('data-quest', 'q1');
  await press(page, first);
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'What does it mean?' }));
  await expect(page.locator('#talkMoment')).toHaveAttribute('aria-label', /lands of Valedorn and of Aurelian, and Greywall/);
  await expectLayoutSound(page, ['#talkOptions button:first-child', '#talkOptions button:last-child']);
  await press(page, page.locator('#talkOptions button', { hasText: 'Where is it now?' }));
  await expect(page.locator('#overlayText')).toContainText('Caravan Master Oswin, in Eastwatch');
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll keep it safe.' }));
  await expect(page.locator('#firstDayDialog')).toBeVisible();
  await expect(row(page, 'letter')).toHaveClass('done');
  await press(page, '#firstDayClose');
  await expect(page.locator('#townPriority')).toContainText('Still to do: buy food for 5 days');
  await press(page, page.locator('#townMainPeople button[data-contact-name="Talk to Elder Maren"]'));
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'settlement');
  await expect(page.locator('#firstDayDialog')).toHaveCount(0);
});

test('each step by Show me: the right page, a card beside the button, and nothing done until it is pressed', async ({ page }) => {
  await begin(page);
  for (const id of ['job', 'hire', 'food']) {
    const before = await ticked(page);
    const control = await showMe(page, id);
    expect(await ticked(page), `${id}: only shown`).toEqual(before);
    await press(page, control);
    await expect.poll(() => ticked(page)).toContain(id);
    await expect(page.locator('#tipCard')).toBeHidden();
    await home(page);
  }
  // Bought in the market, then put on from the pack: two pages, one step.
  await press(page, await showMe(page, 'wear'));
  await expect(page.locator('#tipCard')).toBeHidden();
  expect(await ticked(page)).not.toContain('wear');
  await home(page);
  await press(page, await showMe(page, 'wear'));
  await expect.poll(() => ticked(page)).toContain('wear');
  await home(page);
  await expect(page.locator('#townStepsBtn')).toHaveText('▸ Your first week: 0 of 4 done'); // all done: the next list (P17-10)
});

test('without Show me, in another order; then you may just leave, and the Journal keeps the list', async ({ page }) => {
  await begin(page);
  await pressTown(page, '#buyFoodB');
  await expect.poll(() => ticked(page)).toEqual(['food']);
  await home(page);
  await pressTown(page, '#recruitA');
  await expect.poll(() => ticked(page)).toEqual(['food', 'hire']);
  await home(page);
  await expect(page.locator('#townStepsBtn')).toHaveText('▸ Before you ride on: 3 of 5 done');
  await press(page, '#primaryBtn'); // Leave town
  await waitMode(page, 'map');
  await expect(page.locator('#hudStepsBtn')).toHaveCount(0);
  await press(page, '#campaignDock [data-dock="journal"]');
  await waitMode(page, 'journal');
  const card = page.locator('#journalDay');
  await expect(card.locator('h3')).toHaveText('Before you ride on · 3 of 5 done');
  await expect(card.locator('li[data-step="job"]')).toContainText('Towns post jobs. Stonebridge does.');
});

test('an empty purse says when to hire; Leave the guide ends the list', async ({ page }) => {
  await begin(page, { gold: 5 });
  await press(page, '#townStepsBtn');
  await expect(row(page, 'hire')).toContainText('Later: with');
  await expect(row(page, 'hire').getByRole('button')).toHaveCount(0);
  await press(page, '#firstDayLeave');
  await expect(page.locator('#townStepsBtn')).toHaveCount(0);
  expect(await game(page, (CL) => CL.story.guideLevel())).toBe('story');
});

test('the list fits the screen with larger text, nothing cut off', async ({ page }, info) => {
  if (info.project.name === 'phone') await page.setViewportSize({ width: 667, height: 375 });
  await begin(page, { settings: { textSize: 'larger' } });
  await page.evaluate(() => document.documentElement.style.setProperty('--ui-reading', '"DejaVu Sans", Verdana, sans-serif')); // GitHub's letters are as wide
  await press(page, '#townPriority button');
  const [tall, room, cut] = await page.evaluate(() => {
    const d = document.querySelector('#firstDayDialog');
    return [d.scrollHeight, d.clientHeight, [...d.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1).length];
  });
  expect(tall).toBeLessThanOrEqual(room);
  expect(cut).toBe(0);
});

test('the town page fits a small phone with larger text, with the letter and with the list', async ({ page }) => {
  const sizes = page.crownlessTouch ? [812, 667] : [1280];
  await begin(page, { delivered: false, settings: { textSize: 'larger' } });
  const button = page.locator('#townPriority button');
  for (const words of ['Talk to Elder Maren', 'See the list']) {
    for (const [width, face] of sizes.flatMap((w) => [[w, ''], [w, '"DejaVu Sans", Verdana, sans-serif']])) {
      await page.setViewportSize({ width, height: page.crownlessTouch ? 375 : 720 });
      await page.evaluate((f) => document.documentElement.style.setProperty('--ui-reading', f), face);
      await expect(button).toHaveText(words);
      const [tall, room] = await page.evaluate(() => [document.querySelector('#prep').scrollHeight, document.querySelector('#prep').clientHeight]);
      expect(tall, `${words} ${width} ${face}`).toBeLessThanOrEqual(room + 8); // 812 wide with larger text ran a few pixels over before (P17-13)
    }
    if (words === 'See the list') break;
    await game(page, (CL) => {
      CL.story.finish(CL.campaign, 'q1', 'done');
      CL.ui.refreshRoster();
    });
  }
  await page.screenshot({ path: test.info().outputPath('town.png'), scale: 'css' });
});

test('on the road the first friend and foe are pointed out, then the speed button; the ride waits, then goes on', async ({ page }) => {
  await begin(page, { at: null, delivered: false });
  await game(page, (CL) => {
    const c = CL.campaign;
    const s = CL.content.table('settlements').stonebridge;
    c.day = 0.5;
    CL.ui.changeMode('map');
    Object.assign(c.world, { location: null, x: s.mapX + 9, y: s.mapY + 5 });
    const kind = (k, h) => c.parties.find((p) => !p.questTag && CL.content.get('party_templates', p.template).kind === k && CL.parties.hostileTo(c, CL.content.get('party_templates', p.template)) === h);
    const [friend, foe] = [kind('patrol', false), kind('bandit', true)];
    c.parties = [Object.assign(friend, { x: c.world.x + 5, y: c.world.y + 3 }), Object.assign(foe, { x: c.world.x - 1, y: c.world.y + 9, ignoreUntil: 99 })];
    CL.world.travelTo({ type: 'settlement', id: 'stonebridge', x: s.mapX, y: s.mapY });
  });
  const speed = await game(page, (CL) => CL.settings.get('mapSpeed'));
  await expect(page.locator('#hudStepsBtn')).toHaveText('▸ Take the letter to Maren');
  for (const words of [/no enemies of yours/, /Enemies, and/, /how fast time runs/]) {
    await expect(page.locator('#tipText')).toHaveText(words, { timeout: 15_000 });
    await expect(page.locator('#tipCard')).toBeVisible();
    expect(await game(page, (CL) => CL.game.travel)).toBe(null);
    if (words.source.includes('time')) await expect(page.locator('#speedBtn')).toBeVisible();
    await press(page, '#tipOk');
  }
  expect(await game(page, (CL) => [Boolean(CL.game.travel) || CL.game.mode === 'settlement', CL.settings.get('mapSpeed')])).toEqual([true, speed]);
});
