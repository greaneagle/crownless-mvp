const { test, expect, open, newGame, game, press, waitMode, debug, expectLayoutSound } = require('./helpers');

const dock = (page, tab) => page.locator(`#campaignDock [data-dock="${tab}"]`);

test('on a phone, town and its directory fit above the dock, with the hero in Company and portraits in Soldiers', async ({ page }) => {
  test.skip(!page.crownlessTouch, 'a wide screen has its own arrangement (desktop-layout.spec.js)');
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 667, height: 375 });
  await open(page, { settings: { textSize: 'larger' } });
  await newGame(page);
  await debug(page, '[data-cheat="soldier"][data-n="5"]');
  const fitTown = async () => {
    const rects = await page.evaluate(() => {
      const area = document.querySelector('#overlay .modal');
      const current = document.querySelector('[data-town-panel]:not(.hidden)');
      return {
        scroll: [area.scrollHeight, area.clientHeight],
        bottom: Math.max(...[...current.querySelectorAll('button:not(.hidden)')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().bottom)),
        dockTop: document.querySelector('#campaignDock').getBoundingClientRect().top,
      };
    });
    expect(rects.scroll[0]).toBe(rects.scroll[1]);
    expect(rects.bottom).toBeLessThan(rects.dockTop);
  };
  await expect(page.locator('#townIllustration')).toHaveAttribute('data-place', /stonebridge/);
  await expect(page.locator('#townHeroHeader h1')).toHaveText('STONEBRIDGE');
  await expect(page.locator('#townMainPeople .contactPortrait')).toHaveCount(4);
  await expectLayoutSound(page, ['#townExit #primaryBtn', '#townMoreBtn', '#townHeroHeader #secondaryBtn', '#campaignDock [data-dock="company"]']);
  await fitTown();
  await press(page, '#townMoreBtn');
  await fitTown();
  for (const section of ['provisions', 'recruit', 'people', 'business']) {
    await press(page, `[data-town-open="${section}"]`);
    await fitTown();
    await press(page, '#townPageBack');
  }
  await press(page, dock(page, 'company'));
  await waitMode(page, 'company');
  await expect(page.locator('#companyScreen .overviewPortrait')).toBeVisible();
  expect(await page.locator('#companyScreen .soldierRow').count()).toBe(0);
  await press(page, page.getByRole('button', { name: 'View soldiers', exact: true }));
  await waitMode(page, 'roster');
  await expect(page.locator('#sheetTroops .soldierRow img.portrait')).toHaveCount(5);
  await press(page, page.locator('.soldierRow').first());
  await expect(page.locator('.soldierCard img.portrait')).toBeVisible();
  await press(page, '#primaryBtn');
  await waitMode(page, 'company');
  await press(page, dock(page, 'hero'));
  await waitMode(page, 'hero');
  await expect(page.locator('#heroScreen .overviewPortrait')).toBeVisible();
  await press(page, dock(page, 'journal'));
  await waitMode(page, 'journal');
  await press(page, dock(page, 'town'));
  await waitMode(page, 'settlement');
  await fitTown();
  await press(page, dock(page, 'road'));
  await waitMode(page, 'map');
  await expect(dock(page, 'road')).toHaveAttribute('aria-current', 'page');
  await expect(dock(page, 'town')).toBeDisabled();
  await game(page, (CL) => CL.ui.showTip({ title: 'The road', text: 'Choose your destination to travel.', story: true }));
  await expectLayoutSound(page, ['#tipOk', '#campaignDock [data-dock="journal"]']);
  await press(page, '#tipOk');
  await expect(page.locator('#tipCard')).toBeHidden();
});

test('the campaign dock opens on pause and returning keeps the battle paused at the same moment', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await newGame(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await expect(page.locator('#campaignDock')).toBeHidden();
  await press(page, '#pauseBtn');
  const before = await game(page, (CL) => [CL.game.t, CL.game.hero.x, CL.game.hero.y]);
  await press(page, dock(page, 'company'));
  await waitMode(page, 'company');
  await expect(page.getByRole('button', { name: 'View soldiers', exact: true })).toBeHidden();
  await expect(dock(page, 'road')).toBeHidden();
  await press(page, dock(page, 'journal'));
  await waitMode(page, 'journal');
  await expect(page.locator('#journalRealmBtn')).toHaveCount(0);
  await press(page, dock(page, 'battle'));
  await waitMode(page, 'battle');
  await expect(page.locator('#pauseBtn')).toHaveText('Resume');
  expect(await game(page, (CL) => [CL.game.t, CL.game.hero.x, CL.game.hero.y])).toEqual(before);
  await press(page, '#pauseBtn');
  await expect(page.locator('#campaignDock')).toBeHidden();
});
