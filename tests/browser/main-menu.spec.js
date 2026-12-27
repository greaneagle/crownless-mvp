// P16-08: one clean main menu, with a picture of its own and nothing dead before it.
const { test, expect, prepare, open, waitMode, game, press, newGame, fixtureCampaign, expectLayoutSound } = require('./helpers');

const SAVE = () => ({ storage: { crownless_save: fixtureCampaign('saves-4.2', 'campaign-day20.json') } });
const REST = ['#titleSavesBtn', '#titleSettingsBtn', '#titleHelpBtn'];
const shown = (page) => page.locator('#titleExtras button:visible').allTextContents();
/** Everything of the HUD that shows beside the menu and the version. */
const behind = (page) => page.locator('#topLeft:visible, #campaignDock:visible, #mapZoom:visible, #touch:visible').count();

test('until the scripts are ready there is only the name and "Loading", with nothing to press', async ({ page }) => {
  await prepare(page);
  let release;
  const held = new Promise((r) => (release = r));
  await page.route('**/js/main.js*', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/index.html', { waitUntil: 'commit' });
  await expect(page.locator('#overlayText')).toHaveText('Loading…');
  await expect(page.locator('#overlayTitle')).toBeVisible();
  // Nothing is painted before the stylesheet is in, but the page can be asked: then every button counts as visible.
  await page.waitForFunction(() => [...document.styleSheets].some((s) => s.href?.includes('style.css')));
  expect(await page.locator('button:visible').count()).toBe(0);
  await expect(page.locator('body')).not.toContainText(/Prepare Party|Captain|Hero HP/, { useInnerText: true });
  const before = await page.locator('#overlayTitle').boundingBox();
  release();
  await expect(page.locator('#primaryBtn')).toBeVisible();
  await expect(page.locator('#overlayText')).not.toHaveText('Loading…');
  const after = await page.locator('#overlayTitle').boundingBox();
  expect(Math.round(after.x)).toBe(Math.round(before.x)); // the menu opens in the same place
});

test('without a save: New game first, and each button opens its screen and comes back', async ({ page }) => {
  await open(page);
  expect(await shown(page)).toEqual(['New game', 'Load game', 'Settings', 'How to play']);
  await expect(page.locator('#titleSave')).toBeHidden();
  expect(await behind(page)).toBe(0);
  await expectLayoutSound(page, ['#primaryBtn', ...REST], { info: ['#overlayTitle', '#version'] });

  await press(page, '#titleSavesBtn');
  await waitMode(page, 'saves');
  await expect(page.locator('#overlayTitle')).toHaveText('LOAD GAME');
  expect(await behind(page)).toBe(0);
  await press(page, '#primaryBtn'); // Back
  await waitMode(page, 'title');
  await press(page, '#titleSettingsBtn');
  await expect(page.locator('#settingsPanel')).toBeVisible();
  await expect(page.locator('#mainMenuBtn')).toBeHidden(); // already there
  await press(page, '#closeSettings');
  await press(page, '#titleHelpBtn');
  await expect(page.locator('#helpPanel')).toBeVisible();
  await press(page, '#closeHelp');
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  expect(await behind(page)).toBe(0);
  await press(page, '#createMenuBtn'); // P17-04: Main menu, on the creator's first screen
  await waitMode(page, 'title');
  expect(await shown(page)).toEqual(['New game', 'Load game', 'Settings', 'How to play']);
});

test('with a save: Continue says whose game it is; New game asks first, anew each time', async ({ page }) => {
  await open(page, SAVE());
  expect(await shown(page)).toEqual(['Continue', 'New game', 'Load game', 'Settings', 'How to play']);
  const line = await game(page, (CL) => {
    const at = CL.party.currentSettlement();
    return `${CL.campaign.character.name} · Day ${CL.party.dayNumber(CL.campaign.day)} · ${at ? at.name : 'On the road'}`;
  });
  await expect(page.locator('#titleSave')).toHaveText(line);
  await expectLayoutSound(page, ['#primaryBtn', '#secondaryBtn', ...REST], { info: ['#titleSave', '#overlayTitle', '#version'] });
  // The keyboard reads the menu in the order it is seen.
  await page.locator('#primaryBtn').focus();
  const order = [];
  for (let i = 0; i < 5; i++) {
    order.push(await page.evaluate(() => document.activeElement.id));
    await page.keyboard.press('Tab');
  }
  expect(order).toEqual(['primaryBtn', 'secondaryBtn', 'titleSavesBtn', 'titleSettingsBtn', 'titleHelpBtn']);
  // The question, dropped when another screen is opened.
  await press(page, '#secondaryBtn');
  await expect(page.locator('#secondaryBtn')).toHaveText('Erase save and start over?');
  await press(page, '#titleSavesBtn');
  await waitMode(page, 'saves');
  await press(page, '#primaryBtn');
  await waitMode(page, 'title');
  await expect(page.locator('#secondaryBtn')).toHaveText('New game');
  // Asked and answered: the creator, and Back still has the save.
  await press(page, '#secondaryBtn');
  await press(page, '#secondaryBtn');
  await waitMode(page, 'create');
  await press(page, '#createMenuBtn');
  await waitMode(page, 'title');
  await expect(page.locator('#titleSave')).toHaveText(line);
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => !['title', 'create'].includes(window.Crownless.game.mode));
});

test('Main menu in Settings saves the game and Continue goes back to it; not in a battle or a waiting choice', async ({ page }) => {
  await open(page);
  await newGame(page, { name: 'Ada' });
  await game(page, (CL) => {
    CL.campaign.gold = 4321;
    CL.ui.openSettings();
  });
  await press(page, '#mainMenuBtn');
  await waitMode(page, 'title');
  await expect(page.locator('#settingsPanel')).toBeHidden();
  expect(await behind(page)).toBe(0);
  await expect(page.locator('#titleSave')).toContainText('Ada · Day 1');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('crownless_save')).gold)).toBe(4321);
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  expect(await game(page, (CL) => CL.campaign.gold)).toBe(4321);
  await expect(page.locator('#campaignDock')).toBeVisible();
  // Where leaving would be a way out, it is not offered and does nothing.
  const refused = await game(page, (CL) => {
    const was = CL.game.mode;
    const r = ['battle', 'prepare', 'result', 'encounter', 'ransom'].map((m) => {
      CL.game.mode = m;
      return CL.ui.toMainMenu();
    });
    CL.game.mode = was;
    return r;
  });
  expect(refused).toEqual([false, false, false, false, false]);
});

test('a save that cannot be stored keeps you in the game', async ({ page }) => {
  await open(page);
  await newGame(page, { name: 'Ada' });
  page.allowedErrors.push(/Save failed/); // the failure this test makes
  await game(page, (CL) => {
    CL.storage.set = () => false;
    CL.ui.openSettings();
  });
  await press(page, '#mainMenuBtn');
  expect(await game(page, (CL) => CL.game.mode)).toBe('settlement');
});

test('a problem with the save is told on the menu', async ({ page }) => {
  await open(page, { storage: { crownless_save: '{"broken', crownless_save_backup: SAVE().storage.crownless_save }, settings: { textSize: 'larger' } });
  const notice = await game(page, (CL) => CL.save.notice);
  expect(notice).toBeTruthy();
  await expect(page.locator('#overlayText')).toHaveText(notice);
  await expectLayoutSound(page, ['#primaryBtn', '#secondaryBtn', ...REST], { scrolled: true });
});

test('the menu has its own picture: painted once, no map behind it, still with Reduced effects', async ({ page }) => {
  await open(page, { settings: { reducedEffects: true } });
  const r = await game(page, (CL) => {
    let maps = 0;
    const was = CL.gfx.worldmap.draw;
    if (was) CL.gfx.worldmap.draw = (...a) => {
      maps++;
      return was(...a);
    };
    const c = document.querySelector('#game');
    const px = () => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    CL.render.draw();
    const a = px();
    CL.gfx.cacheStats(true);
    const misses = CL.gfx.cacheStats().misses;
    CL.render.draw();
    const b = px();
    if (was) CL.gfx.worldmap.draw = was;
    let differ = 0;
    const seen = new Set();
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) differ++;
      seen.add((a[i] >> 4 << 8) | (a[i + 1] >> 4 << 4) | (a[i + 2] >> 4));
    }
    return { maps, differ, colours: seen.size, misses: CL.gfx.cacheStats().misses - misses };
  });
  expect(r).toMatchObject({ maps: 0, differ: 0, misses: 0 });
  expect(r.colours).toBeGreaterThan(40);
});
