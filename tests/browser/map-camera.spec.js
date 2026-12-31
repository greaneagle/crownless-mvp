// W-02: the world-map camera and its gestures, by real input. A drag pans and a pinch zooms without
// ever starting travel; a tap still travels at any zoom; the wheel zooms at the cursor; + − and Centre
// work; the zoom is kept on the device. (Battle and town taps are covered by their own specs.)
const { test, expect, open, waitMode, game, press, pressAt, drag, touch, isTouch, settlementOnPage, newGame, toMap, debug, expectLayoutSound } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
  await debug(page, '[data-cheat="clearParties"]'); // an empty road: nothing comes for the party meanwhile
  await toMap(page);
});

const view = (page) => game(page, (CL) => ({ ...CL.mapView.state }));
const still = (page) => game(page, (CL) => ({ mode: CL.game.mode, travel: CL.game.travel, location: CL.campaign.world.location }));

/** The middle of the canvas, in page coordinates. */
async function middle(page) {
  const b = await page.locator('#game').boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

async function zoomRightIn(page) {
  while ((await view(page)).zoom < 2.4) await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(2.4);
}

test('the map buttons: the map opens at 1×, − steps out to "fit" and is then off, + steps to 2.4×, then the two detail steps, and they sit clear of everything', async ({ page }) => {
  // W-05b: the bigger world opens at 1× (the March at 2.0's scale); "fit" shows all of it, below 1×.
  expect((await view(page)).zoom).toBe(1);
  await expectLayoutSound(page, ['#speedBtn', '#zoomOutBtn', '#zoomInBtn', '#centreBtn', '#waitBtn', '#settingsBtn', '#campaignDock [data-dock="journal"]'], { info: ['#topLeft'] });
  await press(page, '#zoomOutBtn');
  const fit = await game(page, (CL) => CL.mapView.fitZoom());
  expect(fit).toBeLessThan(1);
  expect((await view(page)).zoom).toBe(fit);
  await expect(page.locator('#zoomOutBtn')).toBeDisabled();
  await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(1);
  await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(1.6);
  await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(2.4);
  await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(4.2);
  await press(page, '#zoomInBtn');
  expect((await view(page)).zoom).toBe(7);
  await expect(page.locator('#zoomInBtn')).toBeDisabled();
  await press(page, '#zoomOutBtn');
  expect((await view(page)).zoom).toBe(4.2);
});

test('a drag pans the map and never travels, even when it ends on a settlement', async ({ page }) => {
  await zoomRightIn(page);
  const before = await view(page);
  // Press on Oakford and drag: the map moves with the finger, so the finger lifts still over Oakford.
  const oakford = await settlementOnPage(page, 'oakford');
  await drag(page, oakford, { x: oakford.x + 160, y: oakford.y + 50 });
  const after = await view(page);
  expect(after.cx).toBeLessThan(before.cx - 1); // the map moved east, so the view looks further west
  expect(after.following).toBe(false);
  const moved = await settlementOnPage(page, 'oakford');
  expect(Math.abs(moved.x - (oakford.x + 160))).toBeLessThan(3); // under the finger where it lifted
  expect(await still(page)).toEqual({ mode: 'map', travel: null, location: null });
  await expect(page.locator('#centreBtn')).toHaveClass(/away/);
  // A drag that starts beside a village and ends on its icon.
  const village = await settlementOnPage(page, 'brackenfield');
  await drag(page, { x: village.x + 70, y: village.y + 30 }, village);
  expect(await still(page)).toEqual({ mode: 'map', travel: null, location: null });
  expect((await view(page)).cx).not.toBe(after.cx);
});

test('a tap still travels at 2.4×, and following resumes with the journey', async ({ page }) => {
  await zoomRightIn(page);
  const m = await middle(page);
  await drag(page, m, { x: m.x + 40, y: m.y });
  expect((await view(page)).following).toBe(false);
  const oakford = await settlementOnPage(page, 'oakford');
  await pressAt(page, oakford.x, oakford.y);
  expect(await game(page, (CL) => CL.game.travel && { type: CL.game.travel.type, id: CL.game.travel.id })).toEqual({ type: 'settlement', id: 'oakford' });
  expect((await view(page)).following).toBe(true);
  await waitMode(page, 'settlement', 30_000);
  expect(await game(page, (CL) => CL.campaign.world.location)).toBe('oakford');
});

test('Centre brings the view back to the party, at the first press after a drag', async ({ page }) => {
  await zoomRightIn(page);
  const m = await middle(page);
  await drag(page, m, { x: m.x - 250, y: m.y - 120 });
  // P17-03: the middle of the area the panels leave free, not of the whole canvas.
  const party = () => game(page, (CL) => {
    const f = CL.mapView.free();
    const [x, y] = CL.mapView.toScreen(CL.campaign.world.x, CL.campaign.world.y);
    return Math.hypot(x - f.x - f.w / 2, y - f.y - f.h / 2);
  });
  expect(await party()).toBeGreaterThan(50);
  await press(page, '#centreBtn');
  expect((await view(page)).following).toBe(true);
  expect(await party()).toBeLessThan(1);
  await expect(page.locator('#centreBtn')).not.toHaveClass(/away/);
});

test('a two-finger pinch zooms without travel, and lifting one finger first never taps', async ({ page }) => {
  test.skip(!isTouch(page), 'touch pinch');
  // Pinch right over Oakford: a stray tap there would set off for it.
  const o = await settlementOnPage(page, 'oakford');
  const t = await touch(page);
  await t.down([
    { id: 1, x: o.x - 30, y: o.y },
    { id: 2, x: o.x + 30, y: o.y },
  ]);
  for (let i = 1; i <= 6; i++) {
    await t.move([
      { id: 1, x: o.x - 30 - i * 12, y: o.y },
      { id: 2, x: o.x + 30 + i * 12, y: o.y },
    ]);
  }
  await t.lift([{ id: 1, x: o.x - 102, y: o.y }]); // one finger up …
  await t.move([{ id: 1, x: o.x - 100, y: o.y }]);
  await t.up(); // … then the other
  const v = await view(page);
  expect(v.zoom).toBeGreaterThan(1.8);
  expect(await still(page)).toEqual({ mode: 'map', travel: null, location: null });
  // The pinch zoomed around the fingers: Oakford stayed close to where they were.
  const after = await settlementOnPage(page, 'oakford');
  expect(Math.abs(after.x - o.x)).toBeLessThan(40);
  // And the zoom is kept on the device.
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('crownless_settings'))).mapZoom).toBeCloseTo(v.zoom, 1);
});

test('the mouse wheel zooms at the cursor; arrow keys pan; − and C on the keyboard', async ({ page }) => {
  test.skip(isTouch(page), 'mouse and keyboard');
  const o = await settlementOnPage(page, 'oakford');
  await page.mouse.move(o.x, o.y);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -200);
  await page.waitForFunction(() => window.Crownless.mapView.state.zoom > 1.5);
  const after = await settlementOnPage(page, 'oakford');
  expect(Math.abs(after.x - o.x) + Math.abs(after.y - o.y)).toBeLessThan(6); // Oakford stayed under the cursor
  expect(await still(page)).toEqual({ mode: 'map', travel: null, location: null });
  const before = await view(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction((cx) => window.Crownless.mapView.state.cx > cx + 2, before.cx);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyC');
  expect((await view(page)).following).toBe(true);
  while ((await view(page)).zoom > 1) await page.keyboard.press('Minus');
  expect((await view(page)).zoom).toBe(1);
  expect(await still(page)).toEqual({ mode: 'map', travel: null, location: null });
});

test('the zoom is kept on the device: the map opens at it after a reload', async ({ page }) => {
  while (!(await page.locator('#zoomInBtn').isDisabled())) await press(page, '#zoomInBtn');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('crownless_settings'))).mapZoom).toBe(7);
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn'); // Continue
  await page.waitForFunction(() => ['map', 'settlement'].includes(window.Crownless.game.mode));
  if ((await game(page, (CL) => CL.game.mode)) === 'settlement') await toMap(page);
  expect((await view(page)).zoom).toBe(7);
});

test('P12-04: at "fit", 1× and 2.4× the miniatures scale, and a tap lands on a village, a band and your company', async ({ page }) => {
  await debug(page, '[data-cheat="bandits"]');
  // Relaxed map time: at the tests' Fast speed a busy machine let the company reach Oakford before the journey was checked.
  await game(page, (CL) => CL.settings.set('mapSpeed', 'relaxed'));
  const box = await page.locator('#game').boundingBox();
  const wide = await game(page, (CL) => CL.view.w);
  const tap = (x, y) => pressAt(page, box.x + (x * box.width) / wide, box.y + (y * box.height) / 540);
  /** The view between Stonebridge and Oakford at a zoom, a frame drawn, and where things are on the canvas now. */
  const look = async (z) => {
    await game(page, (CL, z) => {
      const V = CL.mapView;
      const sb = CL.content.get('settlements', 'stonebridge');
      Object.assign(V.state, { zoom: z === 'fit' ? V.fitZoom() : z, cx: sb.mapX - 7.5, cy: sb.mapY + 3.5, following: false });
    }, z);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    return game(page, (CL) => {
      const V = CL.mapView;
      const o = CL.content.get('settlements', 'oakford');
      const band = CL.campaign.parties[0];
      const d = CL.world.partyDrawPos(band);
      const me = CL.world.companyDrawPos();
      return { oakford: V.toScreen(o.mapX, o.mapY), band: [d.x, d.y], seen: CL.sight.playerSees(CL.campaign, band), aimed: CL.world.targetAt(d.x, d.y).type, me: [me.x, me.y - me.body], town: CL.gfx.worldmap.scaleOf('town', V.state.zoom) };
    });
  };
  const sizes = [];
  for (const z of ['fit', 1, 2.4]) {
    // At Stonebridge at noon; the band far off for now.
    await game(page, (CL) => {
      const sb = CL.content.get('settlements', 'stonebridge');
      Object.assign(CL.campaign.world, { x: sb.mapX, y: sb.mapY, location: 'stonebridge' });
      CL.campaign.day = Math.floor(CL.campaign.day) + 0.5;
      CL.game.travel = null;
      const band = CL.campaign.parties.find((q) => CL.content.get('party_templates', q.template)?.kind === 'bandit');
      Object.assign(band, { x: sb.mapX + 80, y: sb.mapY, tx: null, ty: null, chasing: null });
      CL.campaign.parties = [band];
    });
    let at = await look(z);
    sizes.push(at.town);
    // Your company, beside Stonebridge: the town's menu.
    await tap(...at.me);
    await waitMode(page, 'settlement');
    await expect(page.locator('#overlayTitle')).toHaveText('STONEBRIDGE');
    await toMap(page);
    // The village: a journey to Oakford.
    at = await look(z);
    await tap(...at.oakford);
    expect(await game(page, (CL) => CL.game.travel && { type: CL.game.travel.type, id: CL.game.travel.id })).toEqual({ type: 'settlement', id: 'oakford' });
    // The band, halted on the road toward Oakford, in sight: a journey to it.
    await game(page, (CL) => {
      CL.game.travel = null;
      const sb = CL.content.get('settlements', 'stonebridge');
      // Back at Stonebridge: on a busy machine the journey to Oakford can carry the company far, even into the band.
      Object.assign(CL.campaign.world, { x: sb.mapX, y: sb.mapY, location: 'stonebridge' });
      Object.assign(CL.campaign.parties[0], { x: sb.mapX - 7.5, y: sb.mapY - 6, tx: null, ty: null });
    });
    at = await look(z);
    expect({ z, seen: at.seen, aimed: at.aimed }).toEqual({ z, seen: true, aimed: 'party' });
    await tap(...at.band);
    expect(await game(page, (CL) => CL.game.travel?.type), `the band at ${z}`).toBe('party');
    await game(page, (CL) => {
      CL.game.travel = null;
    });
  }
  // Smaller at "fit" and larger at 2.4× than at 1×, in proportion to the zoom.
  expect(sizes[0]).toBeLessThan(0.5);
  expect(sizes[2] / sizes[1]).toBeCloseTo(2.4, 5);
});
