// P17-22: Hero, Company and a place on a wide screen: everything at once, by mouse and by keys, at the
// four text sizes; the middle arrangement; and a phone, which keeps its own.
const { test, expect, open, newGame, game, press, waitMode } = require('./helpers');

test.beforeEach(async ({ page }) => {
  test.skip(page.crownlessTouch, 'a wide screen');
});

/** Test setup: twenty soldiers, one ready to rise and one wounded, and a pack with something to compare. */
const company = (page) =>
  game(page, (CL) => {
    const c = CL.campaign;
    c.roster = [];
    for (let i = 0; i < 20; i++) CL.save.addSoldier(c, ['footman', 'hunter', 'guard', 'longbowman', 'footman'][i % 5]);
    c.roster[4].xp = 100;
    c.roster[7].woundedUntil = c.day + 3;
    Object.assign(c.equipment, { weapon: 'arming_sword', offhand: 'oak_shield', head: null, body: 'clothing' });
    c.inventory = { worn_sword: 1, leather_cap: 1, war_mace: 1 };
    Object.assign(c, { gold: 900, food: 200 });
    CL.ui.refreshRoster();
  });

/** What is cut off or lies outside the panel (words for a screen reader aside). */
const cutOff = (page) =>
  page.evaluate(() => {
    const modal = document.querySelector('#overlay .modal');
    const m = modal.getBoundingClientRect();
    const out = [];
    for (const e of modal.querySelectorAll('*')) {
      if (!e.getClientRects().length || e.closest('.visuallyHidden, svg')) continue;
      const r = e.getBoundingClientRect();
      const name = e.id || e.className || e.tagName;
      if (r.left < m.left - 1 || r.right > m.right + 1) out.push(`${name} is outside`);
      if (getComputedStyle(e).overflowX !== 'visible' && e.clientWidth && e.scrollWidth > e.clientWidth + 2) out.push(`${name} is cut by ${e.scrollWidth - e.clientWidth}`);
    }
    return [...new Set(out)];
  });
const scrolls = (page, sel) => page.locator(sel).evaluate((e) => e.scrollHeight - e.clientHeight);

test('the arrangement goes by the room there is, and an open screen follows it', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await press(page, '#campaignDock [data-dock="hero"]');
  await waitMode(page, 'hero');
  const stage = page.locator('#stage');
  await expect(stage).toHaveAttribute('data-layout', 'wide');
  await expect(page.locator('#sheet')).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(stage).toHaveAttribute('data-layout', 'middle');
  await expect(page.locator('#heroScreen')).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
  await page.setViewportSize({ width: 812, height: 375 });
  await expect(stage).toHaveAttribute('data-layout', 'phone');
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#heroScreen')).toBeHidden();
});

test('Hero: gear, pack and comparison at once; pointing compares, choosing keeps, Equip swaps', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await press(page, '#campaignDock [data-dock="hero"]');
  await expect(page.locator('.wornHero')).toBeVisible();
  expect(await scrolls(page, '.sheetCore'), 'nothing of the hero is further down').toBeLessThanOrEqual(1);
  const pick = page.locator('#sheetPick');
  await press(page, '#sheetPack li[data-item="leather_cap"] button');
  await expect(pick.locator('h3')).toHaveText('Leather Cap');
  await page.locator('#sheetPack li[data-item="war_mace"]').hover();
  await expect(pick.locator('h3')).toHaveText('War Mace');
  await expect(pick.locator('.compare').first()).toContainText('Against your Arming Sword');
  await page.locator('#wideBar').hover();
  await expect(pick.locator('h3'), 'back to the chosen one').toHaveText('Leather Cap');
  await press(page, pick.locator('.pickEquip'));
  expect(await game(page, (CL) => CL.campaign.equipment.head)).toBe('leather_cap');
  await expect(page.locator('.worn-head')).toContainText('Leather Cap');
  await press(page, page.locator('.worn-head button'));
  expect(await game(page, (CL) => CL.campaign.equipment.head)).toBeNull();
  for (const [tab, sel] of [['skills', '.statHelp li'], ['realms', '.sheetRealms'], ['look', '#sheetLookEditor'], ['gear', '#sheetPack']]) {
    await press(page, `#wideBar [data-sheet-tab="${tab}"]`);
    await expect(page.locator(sel).first()).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await waitMode(page, 'settlement');
});

test('Company: twenty on one screen; a soldier by mouse or by arrow keys shows their card beside', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await press(page, '#campaignDock [data-dock="company"]');
  await waitMode(page, 'company');
  const rows = page.locator('.companyList .soldierRow');
  await expect(rows).toHaveCount(20);
  expect(await scrolls(page, '.companyList'), 'twenty without scrolling').toBeLessThanOrEqual(1);
  const name = (i) => rows.nth(i).locator('b').textContent();
  await press(page, rows.nth(6));
  await expect(page.locator('.companyCard h3')).toHaveText(await name(6));
  await page.keyboard.press('ArrowRight');
  await expect(rows.nth(7)).toBeFocused();
  await expect(page.locator('.companyCard h3')).toHaveText(await name(7));
  await expect(rows.nth(7)).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.nth(7)).toContainText('Wounded until day');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.companyCard h3')).toHaveText(await name(3));
  await press(page, '[data-filter="ready"]');
  await expect(rows).toHaveCount(1);
  await expect(page.locator('[data-filter="ready"]'), 'the focus stays where it was').toBeFocused();
  await press(page, rows.first());
  await press(page, page.locator('.companyCard .soldierUpgrades button').first());
  await expect(rows).toHaveCount(0);
  await page.keyboard.press('Escape');
  await waitMode(page, 'settlement');
});

test('a town: hire, eat, buy and take work without losing the list of who and what is here', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    CL.campaign.gold = 900;
    CL.ui.refreshRoster();
  });
  const rail = page.locator('#townContactsSection');
  const men = await game(page, (CL) => CL.campaign.roster.length);
  expect(await page.locator('#townServices > :first-child').textContent()).toBe('Services');
  await press(page, '#townServices [data-town-open="recruit"]');
  await expect(page.locator('#townServices [data-town-open="recruit"]')).toHaveAttribute('aria-current', 'true');
  await press(page, '#recruitA');
  expect(await game(page, (CL) => CL.campaign.roster.length)).toBe(men + 1);
  await expect(rail).toBeVisible();
  await press(page, '#tradeBtn');
  await waitMode(page, 'trade');
  await expect(rail).toBeVisible();
  const purse = await page.locator('#townStatus').textContent();
  await press(page, page.locator('#tradeGoods button', { hasText: 'Buy 1' }).first());
  await expect(page.locator('#townStatus')).not.toHaveText(purse);
  await press(page, '#tradeTabs [data-trade-tab="gear"]');
  const cap = page.locator('#tradeArmoury li[data-item="leather_cap"]');
  await cap.hover();
  await expect(page.locator('#tradePick h3')).toHaveText('Leather Cap');
  await page.locator('#tradeArmoury li[data-item="hand_axe"] button').focus();
  await expect(page.locator('#tradePick h3')).toHaveText('Hand Axe');
  await expect(page.locator('#tradePick .compare').first()).toContainText('Against your');
  await press(page, '#contractsBtn');
  await waitMode(page, 'contracts');
  await expect(page.locator('#contractsScreen .contractCard').first()).toBeVisible();
  await press(page, '#townServices [data-town-open="provisions"]');
  await waitMode(page, 'settlement');
  await expect(page.locator('#buyFoodA')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#townIllustration')).toBeVisible();
  await waitMode(page, 'settlement');
  // Whoever keeps a service is met there.
  await press(page, '#townServices [data-town-open="provisions"]');
  await press(page, page.locator('#townKeeper button'));
  await waitMode(page, 'talk');
});

test('a big company keeps its groups closed until you open one; a paused battle keeps the short pages', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    CL.campaign.roster = [];
    for (let i = 0; i < 150; i++) CL.save.addSoldier(CL.campaign, ['footman', 'hunter', 'guard'][i % 3]);
    CL.ui.refreshRoster();
  });
  await press(page, '#campaignDock [data-dock="company"]');
  const group = page.locator('.companyList details.soldierGroup').first();
  await expect(group.locator('.soldierRow').first()).toBeHidden();
  await press(page, group.locator('summary'));
  await expect(group.locator('.soldierRow').first()).toBeVisible();
  await press(page, group.locator('.soldierRow').nth(2));
  await expect(page.locator('.companyCard h3')).toHaveText(await group.locator('.soldierRow b').nth(2).textContent());
  await game(page, (CL) => CL.combat.startBattle('captains_trial'));
  await waitMode(page, 'battle');
  await press(page, '#pauseBtn');
  await press(page, '#campaignDock [data-dock="hero"]');
  await expect(page.locator('#heroScreen')).toBeVisible();
  await expect(page.locator('#sheet')).toBeHidden();
  await press(page, '#campaignDock [data-dock="company"]');
  await expect(page.locator('#companyScreen')).toBeVisible();
  await press(page, '#campaignDock [data-dock="battle"]');
  await waitMode(page, 'battle');
});

for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
  test(`nothing is cut off at ${width}×${height}, at the four text sizes`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await open(page);
    await newGame(page);
    await company(page);
    for (const text of ['small', 'normal', 'large', 'larger']) {
      await game(page, (CL, size) => CL.settings.set('textSize', size), text);
      await expect(page.locator('#stage')).toHaveAttribute('data-layout', 'wide');
      for (const [mode, more] of [['hero'], ['company'], ['settlement', 'home'], ['settlement', 'recruit'], ['trade', 'goods'], ['trade', 'gear'], ['contracts']]) {
        await game(page, (CL, [m, part]) => {
          CL.game.sheetTab = 'gear';
          if (m === 'trade') CL.game.tradeTab = part;
          CL.ui.changeMode(m);
          if (m === 'settlement') CL.ui.openTownPage(part, 'home');
        }, [mode, more]);
        expect(await cutOff(page), `${mode} ${more || ''} with ${text} text`).toEqual([]);
        if (mode !== 'settlement' || more !== 'home') await expect(page.locator('#overlay .modal')).toBeInViewport({ ratio: 1 });
      }
    }
  });
}
