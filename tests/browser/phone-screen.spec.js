// P17-23: a phone held sideways: the game fills it without stretching, inside its notches; taps land where things are
// drawn; and the menus leave two thirds of the height for what they say, more once you scroll.
const { test, expect, open, newGame, game, press, waitMode, toMap, dock } = require('./helpers');

test.beforeEach(async ({ page }) => {
  test.skip(!page.crownlessTouch, 'a phone');
});

const company = (page) =>
  game(page, (CL) => {
    CL.campaign.roster = [];
    for (let i = 0; i < 18; i++) CL.save.addSoldier(CL.campaign, ['footman', 'hunter', 'guard'][i % 3]);
    CL.ui.refreshRoster();
  });
const picture = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('#game').getBoundingClientRect();
    const v = window.Crownless.view;
    return { w: c.width, h: c.height, left: c.left, right: innerWidth - c.right, stretch: c.width / v.w / (c.height / v.h), view: v.w };
  });

test('the picture fills phones of every width, unstretched, and a tablet keeps one screen', async ({ page }) => {
  await open(page);
  await newGame(page);
  for (const [width, height] of [[667, 375], [812, 375], [844, 390], [915, 412], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await picture(page)).w, { message: `${width}×${height}` }).toBeGreaterThan(width * 0.98);
    const p = await picture(page);
    expect(Math.abs(p.stretch - 1)).toBeLessThan(0.006);
    if (height < 500) expect(p.h).toBeGreaterThan(height * 0.97);
    else expect(p.view).toBe(960);
  }
  // Test setup: a notch at the left and the home bar below, as the phone's safe areas give them.
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    document.querySelector('#shell').style.padding = '0 47px 21px';
    dispatchEvent(new Event('resize'));
  });
  const p = await picture(page);
  expect(p.left).toBeGreaterThanOrEqual(47);
  expect(p.right).toBeGreaterThanOrEqual(47);
  expect(Math.abs(p.stretch - 1)).toBeLessThan(0.006);
});

test('taps land where things are drawn: in the streets, on the map', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => CL.town.enter(CL.campaign.world.location));
  await waitMode(page, 'town');
  const c = await page.locator('#game').boundingBox();
  const at = await game(page, (CL) => {
    const v = CL.town.view();
    return { x: 480 * v.k, y: (270 - v.y) * v.k, w: CL.view.w, h: CL.view.h };
  });
  await page.touchscreen.tap(c.x + (at.x * c.width) / at.w, c.y + (at.y * c.height) / at.h);
  const to = await game(page, (CL) => CL.game.town.walkTo);
  expect(Math.hypot(to.x - 480, to.y - 270)).toBeLessThan(3);
  await dock(page, 'town');
  await toMap(page);
  const spot = await game(page, (CL) => {
    CL.campaign.parties = [];
    const w = CL.campaign.world;
    const [x, y] = CL.mapView.toScreen(w.x + 6, w.y + 6);
    return { x, y, to: [w.x + 6, w.y + 6], w: CL.view.w, h: CL.view.h };
  });
  await page.touchscreen.tap(c.x + (spot.x * c.width) / spot.w, c.y + (spot.y * c.height) / spot.h);
  const travel = await game(page, (CL) => CL.game.travel && [CL.game.travel.x, CL.game.travel.y]);
  expect(Math.hypot(travel[0] - spot.to[0], travel[1] - spot.to[1])).toBeLessThan(1);
});

test('the battle: its buttons keep to the sides, each within a thumb of a lower corner', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await game(page, (CL) => CL.combat.startBattle('captains_trial'));
  await waitMode(page, 'battle');
  const vp = page.viewportSize();
  for (const id of ['#attackBtn', '#blockBtn', '#ordersBtn', '#joystick']) {
    const b = await page.locator(id).boundingBox();
    const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
    expect(Math.min(Math.hypot(x, vp.height - y), Math.hypot(vp.width - x, vp.height - y)), id).toBeLessThan(300);
    expect(b.x > vp.width * 0.62 || b.x + b.width < vp.width * 0.3, `${id} is clear of the middle`).toBe(true);
  }
});

for (const size of ['normal', 'larger']) {
  test(`menus leave two thirds of the height for what they say, with ${size} text`, async ({ page }) => {
    await open(page, { settings: { textSize: size } });
    await newGame(page);
    await company(page);
    for (const [width, height] of [[667, 375], [812, 375], [915, 412]]) {
      await page.setViewportSize({ width, height });
      for (const mode of ['hero', 'character', 'company', 'roster', 'trade', 'contracts', 'accounts', 'journal', 'realm']) {
        const share = await game(page, (CL, m) => {
          if (m === 'realm') CL.ui.openRealm();
          else if (m === 'journal') CL.ui.openJournal();
          else CL.ui.changeMode(m);
          const box = (s) => document.querySelector(s).getBoundingClientRect();
          return (box('#overlay .modal').bottom - box('#overlayTitle').bottom) / box('#stage').height;
        }, mode);
        expect(share, `${mode} at ${width}×${height}`).toBeGreaterThan(0.66);
        const over = await page.locator('#overlay .modal').evaluate((m) => m.scrollWidth - m.clientWidth);
        expect(over, `${mode} at ${width}×${height} is not cut at the side`).toBeLessThanOrEqual(1);
      }
    }
  });
}

test('the bars fold away down a page and come back a little up; Back and the bar work after', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await game(page, (CL) => CL.ui.changeMode('roster'));
  const stage = page.locator('#stage');
  const modal = page.locator('#overlay .modal');
  const by = async (dy) => {
    for (let i = 0; i < 4; i++) {
      await modal.evaluate((m, d) => (m.scrollTop += d), dy / 4);
      await page.waitForTimeout(40);
    }
  };
  const before = (await modal.boundingBox()).height;
  await by(120);
  await expect(stage).toHaveAttribute('data-folded', '1');
  await expect(page.locator('#campaignDock')).toBeHidden();
  expect((await modal.boundingBox()).height).toBeGreaterThan(before + 40);
  await page.waitForTimeout(300);
  await by(-40);
  await expect(page.locator('#campaignDock')).toBeVisible();
  await page.waitForTimeout(300);
  await by(4000);
  await page.waitForTimeout(400);
  await expect(stage, 'it rests at the end').toHaveAttribute('data-folded', '1');
  await by(-40);
  await press(page, '#primaryBtn');
  await expect(stage).not.toHaveAttribute('data-folded', '1');
});

test('with Larger text a row of tabs is a menu', async ({ page }) => {
  await open(page, { settings: { textSize: 'larger' } });
  await newGame(page);
  await company(page);
  await game(page, (CL) => CL.ui.changeMode('roster'));
  await page.locator('#sheetTroops .tabMenu').selectOption({ label: 'Troop tree' });
  expect(await game(page, (CL) => CL.game.troopView)).toBe('tree');
  await expect(page.locator('#sheetTroops .tabMenu option:checked')).toHaveText('Troop tree');
  await game(page, (CL) => CL.ui.openRealm());
  await page.locator('#wideBar .tabMenu').selectOption({ label: 'All details' });
  await page.locator('#realmScreen .tabMenu').selectOption({ label: 'Lords' });
  await expect(page.locator('#realmScreen .lordPics img').first()).toBeVisible();
});

test('a folded page drawn again too short to scroll brings its bars back', async ({ page }) => {
  await open(page);
  await newGame(page);
  await company(page);
  await game(page, (CL) => CL.ui.changeMode('roster'));
  await page.locator('#overlay .modal').evaluate((m) => (m.scrollTop = 200));
  await expect(page.locator('#stage')).toHaveAttribute('data-folded', '1');
  await page.locator('#sheetTroops').evaluate((e) => e.replaceChildren()); // test setup: the short page
  await expect(page.locator('#campaignDock')).toBeVisible();
});
