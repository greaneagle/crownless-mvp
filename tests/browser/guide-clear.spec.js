// P17-02: the guide never gets in the way (docs/PHASE-17-PLAN.md): every step of the opening on its real
// screen, its thing pressable, its card over nothing that matters; it waits, comes back after a reload,
// and passes with Not now; the list of first steps; a battle's prompts and hints on one line, clear of
// every fighter. All six kingdoms and both origins are played by scripts/first-hour.js.
const { test, expect, open, waitMode, game, press, newGame } = require('./helpers');

/** What the tip card covers of what it must not: controls, the goal, the company, living fighters. */
const covered = (page) => page.evaluate(() => {
  const CL = window.Crownless;
  const card = document.querySelector('#tipCard');
  if (!card.checkVisibility({ visibilityProperty: true })) return ['no card'];
  const c = card.getBoundingClientRect();
  const hit = (b) => Math.min(c.right, b.right) - Math.max(c.left, b.left) > 1 && Math.min(c.bottom, b.bottom) - Math.max(c.top, b.top) > 1;
  const out = [];
  if (c.left < 0 || c.top < 0 || c.right > innerWidth || c.bottom > innerHeight) out.push('off the screen');
  for (const e of document.querySelectorAll('#stage button, #joystick, #topLeft')) {
    if (e.closest('#tipCard') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (e.id === 'topLeft' && CL.game.mode === 'settlement') continue; // behind the menu
    if (e.getBoundingClientRect().width && hit(e.getBoundingClientRect())) out.push(e.id || e.textContent.trim());
  }
  const g = document.querySelector('#game').getBoundingClientRect();
  const k = g.width / CL.W;
  const spot = (x, y, w, h) => ({ left: g.x + x * k, top: g.y + y * k, right: g.x + (x + w) * k, bottom: g.y + (y + h) * k });
  if (CL.game.mode === 'map') {
    for (const m of [...CL.story.marks(CL.campaign), CL.campaign.world]) {
      const [x, y] = CL.mapView.toScreen(m.x, m.y);
      if (hit(spot(x - 19, y - 21, 38, 38))) out.push(m.name || 'the company');
    }
  }
  if (CL.game.mode === 'battle') {
    const z = CL.camera.zoomOf(CL.game);
    for (const u of [CL.game.hero, ...CL.game.allies, ...CL.game.enemies]) {
      const s = CL.camera.toScreen(CL.game, u.x, u.y);
      if (u.alive && hit(spot(s.x - 14 * z, s.y - 44 * z, 28 * z, 50 * z))) out.push('a fighter');
    }
  }
  return out;
});
const clear = (page, what) => expect.poll(() => covered(page), what).toEqual([]);
const say = (page, text) => (page.crownlessTouch ? text : text.replace('tap', 'click'));

test('P17-02: each step of the opening on its real screen: its thing pressable, its card clear, waiting until it is done', async ({ page }) => {
  await open(page);
  await newGame(page, { origin: 'Scout', opening: true });
  const text = page.locator('#tipText');
  const steps = page.locator('#townStepsBtn');
  // 1. The one who asks.
  await expect(text).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await expect(page.locator('#tipOk')).toHaveText('Not now');
  await clear(page, 'the giver');
  expect(await game(page, (CL) => CL.ui.canPoint('@giver'))).toBe(true);
  await expect(steps).toHaveText('▸ First steps 1 of 4: Talk to Goodwife Edda');
  // It waits: another screen, a reload, and it is back.
  await press(page, '#campaignDock [data-dock="journal"]');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalSteps li')).toHaveCount(4);
  await expect(page.locator('#journalSteps li.now')).toHaveText('▸ Talk to Goodwife Edda');
  await press(page, '#campaignDock [data-dock="town"]');
  await waitMode(page, 'settlement');
  await expect(text).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn');
  await waitMode(page, 'town'); // P17-05: on the green, its menu a tap away
  await press(page, '#townMenuBtn');
  await waitMode(page, 'settlement');
  await expect(text).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await clear(page, 'after a reload');
  // 2. The volunteers: by the pulsing button, under More in town, and on their own page.
  await press(page, page.locator('#peopleHere button[data-cast="giver"]'));
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll bring Hob back.' }));
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll see to it.' }));
  await waitMode(page, 'settlement');
  const enlist = 'Enlist men until there are three. Edda’s purse pays their fee.';
  await expect(text).toHaveText(enlist);
  await clear(page, 'at home');
  await expect(page.locator('#townPriority button')).toHaveClass(/guidePulse/);
  await press(page, '#townMoreBtn');
  await clear(page, 'More in town');
  await expect(page.locator('[data-town-open="recruit"]').first()).toHaveClass(/guidePulse/);
  await press(page, '[data-town-panel="more"] [data-town-open="recruit"]');
  await clear(page, 'the volunteers');
  await expect(page.locator('#volunteersBtn')).toHaveClass(/guidePulse/);
  // At every text size, and in a smaller window.
  for (const size of ['larger', 'small', 'normal']) {
    await game(page, (CL, s) => {
      CL.settings.set('textSize', s);
    }, size);
    await clear(page, `the volunteers, ${size} text`);
  }
  const vp = page.viewportSize();
  await page.setViewportSize({ width: vp.width - 100, height: vp.height - 30 });
  await clear(page, 'a smaller window');
  await page.setViewportSize(vp);
  await press(page, '#volunteersBtn');
  await press(page, '#volunteersBtn');
  await expect(page.locator('#tipCard')).toBeHidden(); // done: the card goes by itself
  // 3. The ride.
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
  await expect(text).toHaveText(say(page, 'Ride to the old mill: tap it on the map.'));
  await clear(page, 'the map');
  const line = page.locator('#hudStepsBtn');
  await expect(line).toHaveText('▸ First steps 3 of 4: Ride to the old mill and beat the robbers');
  await press(page, line); // P17-04: the line opens the opening's window
  await expect(page.locator('#openingDialog li')).toHaveText(['✓ Talk to Goodwife Edda', '✓ Gather a company of three', '▸ Ride to the old mill and beat the robbers', 'Hear Hob out']);
  await press(page, '#openingBack');
  await expect(page.locator('#openingDialog')).toHaveCount(0);
  await clear(page, 'the list closed');
  // Not now passes it: it stays away.
  await press(page, '#tipOk');
  await page.waitForTimeout(2500); // two of the guide's own looks
  expect(await game(page, (CL) => Boolean(CL.tips.showing()?.story))).toBe(false);
});

test('P17-02: the first fight’s prompts: one line at the top, clear of every fighter, the fight held until you act', async ({ page }) => {
  await open(page);
  await newGame(page, { opening: true });
  await game(page, (CL) => {
    // Test setup: the company gathered and at the mill (the way there is the test above).
    const c = CL.campaign;
    CL.story.setStage(c, 'q0', 'q0_gather');
    while (CL.story.enlist(c));
    if (CL.story.state(c).quests.q0.stage !== 'q0_mill') CL.story.setStage(c, 'q0', 'q0_mill');
    CL.world.leaveSettlement();
    const at = CL.story.castOf(c).hideout;
    Object.assign(c.world, { x: at.x, y: at.y, location: null });
    CL.parties.open(c.parties.find((x) => x.questTag === 'q0_robbers').id);
  });
  await waitMode(page, 'encounter');
  await press(page, '#encounterOptions button');
  await waitMode(page, 'prepare');
  await page.waitForTimeout(700); // a tip is due 0.4 s after its screen: none names what is not here
  await expect(page.locator('#tipCard')).toBeHidden();
  await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  await waitMode(page, 'battle');
  await expect(page.locator('#tipCard')).toHaveClass(/tipLine/);
  await clear(page, 'the first prompt');
  const box = await page.locator('#tipCard').boundingBox();
  expect(box.y).toBeLessThan(page.viewportSize().height * 0.15);
  if (page.crownlessTouch) await expect(page.locator('#joystick')).toHaveClass(/guidePulse/);
  // Half a second of yours is a moment of the fight's.
  const t0 = await game(page, (CL) => CL.game.t);
  await page.waitForTimeout(500);
  expect(await game(page, (CL) => CL.game.t) - t0).toBeLessThan(0.25);
});

test('P17-02: a hint in any battle is one line, clear of every fighter, and moves when they come under it', async ({ page }) => {
  await open(page, { settings: { tips: true } });
  await newGame(page);
  await game(page, (CL) => {
    CL.combat.startBattle({ id: 't', name: 'T', map: 'grass_field', waves: [{ looter: 6 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    CL.game.whiffed = true;
  });
  await expect(page.locator('#tipText')).toHaveText('A miss costs time: step in close before you swing.');
  await expect(page.locator('#tipOk')).toHaveText('Got it');
  await clear(page, 'the hint');
  // Test setup: the hero stands where the line is.
  await game(page, (CL) => {
    CL.game.paused = true;
    const b = document.querySelector('#tipCard').getBoundingClientRect();
    const c = document.querySelector('#game').getBoundingClientRect();
    const at = CL.camera.toWorld ? CL.camera.toWorld(CL.game, ((b.x + b.width / 2 - c.x) * CL.W) / c.width, ((b.y + b.height - c.y) * CL.H) / c.height) : null;
    if (at) Object.assign(CL.game.enemies[0], { x: at.x, y: at.y });
  });
  await clear(page, 'a foe has come under it');
});
