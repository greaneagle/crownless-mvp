// P17-13: each kingdom's first recruits on their cards, the company's hint and the two empty states; and
// the person you came for first on the town page, by real input at desktop and phone size.
const { test, expect, open, game, newGame, press, pressTown, openTownPanel, waitMode } = require('./helpers');

const goTo = (page, sid) => game(page, (CL, id) => {
  const c = CL.campaign;
  const s = CL.content.table('settlements')[id];
  Object.assign(c.world, { location: id, x: s.mapX, y: s.mapY });
  CL.town.enterPlace(id);
}, sid);

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
});

test('each kingdom’s recruits say who they are, what they cost to keep and what they become', async ({ page }) => {
  for (const [sid, first] of [['stonebridge', 'Levy'], ['eastwatch', 'Recruit'], ['hrothgard', 'Clansman'], ['vessara', 'Militia']]) {
    await goTo(page, sid);
    await openTownPanel(page, 'recruit');
    const card = page.locator('.hireCard', { has: page.locator('#recruitA') });
    await expect(card.locator('.hireWho b'), sid).toHaveText(first);
    await expect(card.locator('.hireRole')).toHaveText('Infantry');
    await expect(card.locator('.hireWage')).toHaveText('3 crowns a week');
    await expect(card.locator('.hireLine')).toHaveText(/^Cheap/);
    await expect(card.locator('.hireNext')).toHaveText(/^Becomes .+ or .+\.$/);
    await expect(card.locator('.hireFace')).toBeVisible();
    await expect(page.locator('#recruitA'), `${sid}: seen without scrolling`).toBeInViewport({ ratio: 0.9 });
  }
});

test('More opens the longer look, one at a time', async ({ page }) => {
  await openTownPanel(page, 'recruit');
  const more = page.locator('.hireLook');
  await press(page, more.nth(0));
  await expect(page.locator('#recruitAMore')).toContainText('Health 45 · damage 7');
  await expect(page.locator('#recruitAMore')).toContainText('Way up: Footman (40 XP, 25 crowns), then Guard');
  await press(page, more.nth(1));
  await expect(page.locator('#recruitAMore')).toBeHidden();
  await expect(page.locator('#recruitBMore')).toBeVisible();
  await expect(more.nth(1)).toHaveAttribute('aria-expanded', 'true');
});

test('on a small phone with larger text the page fits in wide lettering too, with nothing cut off', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s page');
  await page.setViewportSize({ width: 667, height: 375 });
  await game(page, (CL) => {
    CL.settings.set('textSize', 'larger');
    CL.save.addSoldier(CL.campaign, 'levy'); // the hint takes its room as well
    document.documentElement.style.setProperty('--ui-reading', '"DejaVu Sans", Verdana, sans-serif'); // as wide as a phone's own letters may be
  });
  for (const sid of ['stonebridge', 'eastwatch', 'hrothgard', 'vessara']) {
    await goTo(page, sid);
    await openTownPanel(page, 'recruit');
    await expect(page.locator('#recruitHint'), sid).toContainText('You have no archers.');
    const [tall, room, cut] = await page.evaluate(() => {
      const area = document.querySelector('#overlay .modal');
      return [area.scrollHeight, area.clientHeight, [...document.querySelectorAll('.hireCard:not(.hidden) button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent)];
    });
    expect(tall, `${sid}: no scrolling`).toBeLessThanOrEqual(room);
    expect(cut, `${sid}: whole words`).toEqual([]);
  }
});

test('the hint and the two empty states', async ({ page }) => {
  await openTownPanel(page, 'recruit');
  const hint = page.locator('#recruitHint');
  const stop = page.locator('#recruitStop');
  await pressTown(page, '#recruitA');
  await expect(hint).toHaveText('You have no archers. Try the Hunter.');
  await game(page, (CL) => {
    CL.campaign.gold = 3;
    CL.ui.refreshRoster();
  });
  await expect(stop).toHaveText('Not enough money');
  await expect(hint).toHaveText(/^The cheapest here, a Levy, costs \d+ crowns\. You have 3\. Contracts pay\.$/);
  await game(page, (CL) => {
    CL.campaign.gold = 500;
    CL.party.takeMen(CL.campaign, CL.campaign.world.location, 1000);
    CL.ui.refreshRoster();
  });
  await expect(stop).toHaveText('No men today');
  await expect(page.locator('#serviceNote')).toContainText('More men in about');
  await expect(page.locator('#recruitA')).toBeDisabled();
});

test('Oswin is first at Eastwatch during his step, with the mark, and the Journal says the same', async ({ page }) => {
  await game(page, (CL) => {
    for (const q of Object.values(CL.campaign.story.quests)) Object.assign(q, { status: 'done', stage: null });
  });
  await goTo(page, 'eastwatch');
  const first = page.locator('#townMainPeople button').first();
  await expect(first).toHaveAttribute('data-contact-name', 'Talk to Caravan Master Oswin');
  await expect(first).toHaveAttribute('aria-description', 'Quest: The Broken Seal');
  await expect(first.locator('.contactMark')).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator('#townPriorityTitle')).toHaveText('The Broken Seal');
  await pressTown(page, '#placeJournalBtn');
  await waitMode(page, 'journal');
  await expect(page.locator('li[data-glance="people"]')).toHaveText('Waiting for you here: Caravan Master Oswin (Quest: The Broken Seal).');
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await openTownPanel(page, 'home');
  await press(page, page.locator('#townPriority button'));
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toContainText('Oswin');
});
