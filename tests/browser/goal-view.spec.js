// P17-03: the goal always in view (docs/PHASE-17-PLAN.md): in all six kingdoms, on three screens and at two
// text sizes, the map opens with the company and the goal clear of every panel by 24 CSS px, or, when the
// goal is too far to show, with the company clear and a named arrow in the open. The player's zoom is theirs.
const { test, expect, open, waitMode, game, press, drag, newGame } = require('./helpers');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];

/** Test setup: a new campaign in a kingdom, on the map at the opening's hideout step, or with the letter in hand. */
const start = (page, realm, letter = false) => game(page, async (CL, [realm, letter]) => {
  CL.game.newGame = true;
  CL.character.begin({ name: 'Goal', origin: 'traveller', realm, plain: false });
  const at = CL.story.castOf(CL.campaign).hideout;
  if (letter) {
    CL.game.newGame = true;
    CL.character.begin({ name: 'Goal', origin: 'traveller', realm, plain: true });
    CL.world.leaveSettlement();
    CL.ui.changeMode('journal');
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    Object.assign(CL.campaign.world, { x: at.x, y: at.y, location: null }); // where the rescue ends
    CL.ui.changeMode('map');
  } else {
    CL.story.setStage(CL.campaign, 'q0', 'q0_mill');
    CL.story.lessonDone(CL.campaign, 'look'); // P17-06: the witness's three places are opening-play.spec.js's
    CL.world.leaveSettlement();
  }
  await new Promise((done) => setTimeout(done, 400));
}, [realm, letter]);

/** What the player sees: the least space, in CSS px, from the goal's ring and from the company to a panel, and the arrow. */
const seen = (page) => page.evaluate(() => {
  const CL = window.Crownless;
  const V = CL.mapView;
  const c = document.querySelector('#game').getBoundingClientRect();
  const k = c.width / CL.view.w;
  const box = (x, y, l, u, r, d) => ({ left: c.x + (x - l) * k, top: c.y + (y - u) * k, right: c.x + (x + r) * k, bottom: c.y + (y + d) * k });
  const least = (b) => {
    if (b.left < c.left || b.top < c.top || b.right > c.right || b.bottom > c.bottom) return -1;
    return Math.min(...['#topLeft', '#topRight', '#campaignDock', '#mapZoom'].map((s) => document.querySelector(s).getBoundingClientRect()).filter((r) => r.width)
      .map((r) => Math.hypot(Math.max(0, r.left - b.right, b.left - r.right), Math.max(0, r.top - b.bottom, b.top - r.bottom))));
  };
  const g = V.goal();
  const [gx, gy] = V.toScreen(g.x, g.y);
  const me = CL.world.companyDrawPos();
  const m = CL.gfx.worldmap.scaleOf('company', V.state.zoom);
  const e = V.edgeMarker(g.x, g.y);
  return { name: g.name, zoom: V.state.zoom, kept: CL.settings.get('mapZoom'), goal: Math.round(least(box(gx, gy, 19, 21, 19, 17))), company: Math.round(least(box(me.x, me.y, 16 * m, 32 * m, 16 * m, 4 * m))), arrow: e ? Math.round(least(box(e.x, e.y, 9, 9, 9, 9))) : null };
});

for (const text of ['normal', 'larger']) {
  test(`P17-03: six kingdoms at ${text} text: the map opens with you and the goal clear of every panel`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, { settings: { textSize: text } });
    await newGame(page);
    const out = [];
    for (const size of page.crownlessTouch ? [{ width: 812, height: 375 }, { width: 667, height: 375 }] : [{ width: 1280, height: 720 }]) {
      await page.setViewportSize(size);
      for (const realm of REALMS) {
        for (const letter of [false, true]) {
          await start(page, realm, letter);
          const s = await seen(page);
          out.push({ at: `${size.width} ${realm}${letter ? ' letter' : ''}`, ...s });
        }
      }
    }
    if (process.env.GOAL_VIEW) console.log(out.map((s) => JSON.stringify(s)).join('\n'));
    for (const s of out) {
      expect(s.kept, `${s.at}: the zoom setting is untouched`).toBe(null);
      expect(s.company, `${s.at}: the company`).toBeGreaterThanOrEqual(24);
      if (s.arrow == null) expect(s.goal, `${s.at}: ${s.name}`).toBeGreaterThanOrEqual(24);
      else {
        expect(s.at, 'only a far town is pointed to').toContain('letter');
        expect(s.arrow, `${s.at}: the arrow`).toBeGreaterThan(0);
      }
    }
  });
}

test('P17-05: a panel that grows toward the company as the map opens moves the view at once', async ({ page }) => {
  await open(page);
  await newGame(page);
  await start(page, 'valedorn');
  // Test setup: the panel grows until it is 10 px from the company, the goal still clear of it.
  const room = await game(page, (CL) => {
    const V = CL.mapView;
    const c = document.querySelector('#game').getBoundingClientRect();
    const k = c.width / CL.view.w;
    const me = CL.world.companyDrawPos();
    const m = CL.gfx.worldmap.scaleOf('company', V.state.zoom);
    const panel = document.querySelector('#topLeft');
    const b = panel.getBoundingClientRect();
    const was = [V.state.cx, V.state.cy];
    panel.style.maxWidth = 'none';
    panel.style.boxSizing = 'border-box';
    panel.style.width = `${Math.max(b.width, c.x + (me.x + 16 * m) * k - b.left)}px`;
    panel.style.height = `${c.y + (me.y - 32 * m) * k - b.top - 10}px`;
    CL.ui.message('A panel grows'); // measured again, as any new line does
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done({ was, now: [V.state.cx, V.state.cy], framed: V.state.framed }))));
  });
  expect(room.now).not.toEqual(room.was);
  expect(room.framed).toBe('goal');
  const s = await seen(page);
  expect(s.company).toBeGreaterThanOrEqual(24);
  expect(s.goal).toBeGreaterThanOrEqual(24);
});

test('P17-03: the zoom is yours: a framed zoom is never kept; Centre is you, again is you and the goal; a pan ends it', async ({ page }) => {
  await open(page);
  await newGame(page);
  // A kingdom where you and the town fit together, but not at 4.2×, with wide letters too (GitHub's Linux has no Georgia).
  await start(page, page.crownlessTouch ? 'ostrand' : 'hrothmark', true);
  const view = () => game(page, (CL) => ({ ...CL.mapView.state, kept: CL.settings.get('mapZoom') }));
  // Your own zoom, 4.2×, does not show the letter's town.
  if ((await view()).zoom >= 4.2) await press(page, '#zoomOutBtn'); // the map opened close: that zoom was lent, not yours
  while ((await view()).zoom < 4.2) await press(page, '#zoomInBtn');
  expect((await view()).kept).toBe(4.2);
  await press(page, '#centreBtn'); // already on you: the second press
  const framed = await view();
  expect([framed.framed, framed.lent, framed.kept]).toEqual(['goal', true, 4.2]);
  expect(framed.zoom).toBeLessThan(4.2);
  const s = await seen(page);
  expect(Math.min(s.goal, s.company)).toBeGreaterThanOrEqual(24);
  // Moving the map with a finger ends the framing and keeps your zoom as it was.
  const b = await page.locator('#game').boundingBox();
  const m = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await drag(page, m, { x: m.x - 60, y: m.y + 20 });
  expect(await view()).toMatchObject({ framed: null, following: false, kept: 4.2 });
  await press(page, '#centreBtn');
  expect(await view()).toMatchObject({ following: true, zoom: 4.2, lent: false });
  // The map opened again on the same goal: your zoom stays, and an arrow in the open says where and how far.
  await press(page, '#campaignDock [data-dock="journal"]');
  await waitMode(page, 'journal');
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
  expect((await view()).zoom).toBe(4.2);
  expect((await seen(page)).arrow).toBeGreaterThan(0);
});

test('P17-03: a tap a finger’s width from the goal rides to it, not to the ground beside it', async ({ page }) => {
  await open(page);
  await newGame(page);
  await start(page, 'hrothmark');
  const at = await page.evaluate(() => {
    const { mapView: V, view: { w: W } } = window.Crownless;
    const c = document.querySelector('#game').getBoundingClientRect();
    const g = V.goal();
    const [x, y] = V.toScreen(g.x, g.y);
    return { x: c.x + (x * c.width) / W + 14, y: c.y + (y * c.width) / W - 14 }; // 20 CSS px off, away from the village
  });
  await (page.crownlessTouch ? page.touchscreen.tap(at.x, at.y) : page.mouse.click(at.x, at.y));
  await page.waitForFunction(() => window.Crownless.game.travel || window.Crownless.game.mode === 'encounter');
  expect(await game(page, (CL) => CL.game.travel?.type || CL.game.mode)).toMatch(/party|encounter/);
});

test('P17-03: what the loading screen makes ready is what the map opens on', async ({ page }) => {
  await open(page);
  await newGame(page, { origin: 'Scout', opening: true });
  await game(page, (CL) => {
    CL.story.setStage(CL.campaign, 'q0', 'q0_mill');
    CL.story.lessonDone(CL.campaign, 'drill'); // P17-08: or the witness asks first
  });
  await page.waitForTimeout(300);
  const before = await game(page, (CL) => CL.mapView.openingView());
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
  await page.waitForTimeout(300);
  const after = await game(page, (CL) => ({ zoom: CL.mapView.state.zoom, rect: CL.mapView.visibleRect(), at: CL.campaign.world.location }));
  expect(after.zoom).toBe(before.zoom);
  for (const k of ['x0', 'y0', 'x1', 'y1']) expect(Math.abs(after.rect[k] - before.rect[k]), k).toBeLessThan(3);
});
