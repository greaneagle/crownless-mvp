// P13-01: the guidance a story stage gives (docs/PHASE-13-PLAN.md): the guide's card and its pulse on
// what to tap, a refused Leave, volunteers, and a place marked on the map, at desktop and phone size.
// The quest is a test fixture in Valedorn's opening (Oakford, the old mill); P13-04 writes the real one.
const { test, expect, open, waitMode, game, press, pressAt, mapToPage, touch, newGame } = require('./helpers');

/** Add the fixture quest and stand the company in Oakford's menu, the quest begun. */
async function guided(page) {
  await game(page, (CL) => {
    CL.content.table('quests').gq = {
      id: 'gq',
      title: 'Guided',
      giver: 'story_elder',
      stages: [
        { id: 'gather', journal: 'Gather three.', guide: { text: 'Enlist two men with the purse.', point: '#volunteersBtn' }, hold: { place: '@start', until: { soldiers: 3 }, text: 'Not yet: gather three first.' }, volunteers: { troop: '@crown', n: 3, fee: 'giver' } },
        { id: 'ride', journal: 'Ride to {cast:hideout}.', mark: '@hideout', guide: { text: 'Ride to the old mill.', point: '@hideout' }, route: { to: '@hideout', text: 'Wrong road. The mill is {cast:hideout.dir} of Stonebridge.' } },
      ],
    };
    const c = CL.campaign;
    const s = CL.content.table('settlements').oakford;
    c.story.quests = {}; // only the fixture (the plain start has begun Q1's delivery)
    c.roster = [];
    Object.assign(c.world, { location: 'oakford', x: s.mapX, y: s.mapY });
    CL.save.addSoldier(c, 'levy'); // a follower the origin brought
    CL.story.start(c, 'gq');
    CL.town.enterPlace('oakford');
    CL.ui.refreshRoster();
  });
  await waitMode(page, 'settlement');
}

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
  await guided(page);
});

test('the guide card shows with a pulse on what to tap; Leave is refused and the card comes back; volunteers lift the hold', async ({ page }) => {
  const card = page.locator('#tipCard');
  await expect(card).toBeVisible();
  await expect(page.locator('#tipText')).toHaveText('Enlist two men with the purse.');
  await expect(page.locator('#tipTitle')).toHaveText('Guided');
  await expect(page.locator('#tipMore')).toBeHidden();
  const vol = page.locator('#volunteersBtn');
  await expect(vol).toBeVisible();
  await expect(vol).toHaveText(/Enlist an? .+ · paid for you \(2 more\)/);
  await expect(vol).toHaveClass(/guidePulse/);
  await press(page, '#tipOk');
  await expect(card).toBeHidden();
  // Leave is refused, with the hold's words and the card again.
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await expect(page.locator('#message')).toHaveText('Not yet: gather three first.');
  await expect(card).toBeVisible();
  expect(await game(page, (CL) => [CL.game.mode, CL.campaign.world.location])).toEqual(['settlement', 'oakford']);
  await press(page, '#tipOk');
  // Two volunteers, free, and the company is three: the button goes and the hold lifts.
  const gold = await game(page, (CL) => CL.campaign.gold);
  await press(page, vol);
  await press(page, vol);
  await expect(vol).toBeHidden();
  expect(await game(page, (CL) => [CL.campaign.roster.length, CL.campaign.gold])).toEqual([3, gold]);
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
});

test('with reduced effects the guide frames the button instead of pulsing', async ({ page }) => {
  await game(page, (CL) => {
    CL.settings.set('reducedEffects', true);
    CL.ui.pointGuide();
  });
  const vol = page.locator('#volunteersBtn');
  await expect(vol).toHaveClass(/guideFrame/);
  await expect(vol).not.toHaveClass(/guidePulse/);
});

test('a marked place: the gold ring on the map, and the same words in the Journal', async ({ page }) => {
  await game(page, (CL) => {
    for (let i = 0; i < 2; i++) CL.story.enlist(CL.campaign);
    CL.story.setStage(CL.campaign, 'gq', 'ride');
    CL.ui.refreshRoster();
  });
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
  await expect(page.locator('#tipText')).toHaveText('Ride to the old mill.');
  await press(page, '#tipOk');
  // The ring: gold pixels round the hideout's point on the canvas.
  const gold = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    CL.mapView.release(); // look at the mill, not the company
    Object.assign(CL.mapView.state, { cx: h.x, cy: h.y });
    return new Promise((done) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const cv = document.querySelector('#game');
          const k = cv.width / 960;
          const [x, y] = CL.mapView.toScreen(h.x, h.y);
          const img = cv.getContext('2d').getImageData(Math.round((x - 26) * k), Math.round((y - 28) * k), Math.round(52 * k), Math.round(52 * k));
          let n = 0;
          for (let i = 0; i < img.data.length; i += 4) if (img.data[i] > 225 && img.data[i + 1] > 185 && img.data[i + 2] < 120) n++;
          done({ n, inView: CL.mapView.inView(h.x, h.y, 0) });
        }),
      ),
    );
  });
  expect(gold.inView).toBe(true);
  expect(gold.n).toBeGreaterThan(20);
  await press(page, '#journalBtn');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen .questMark')).toHaveText('Marked on the map: The old mill.');
  await expect(page.locator('#journalScreen .glanceCard')).toContainText('Guided: Ride to the old mill. Marked on the map: The old mill.');
});

test('P13-02: a wrong road stops the ride once, with the guide\'s line; the next tap rides on, and the right road arrives', async ({ page }) => {
  await game(page, (CL) => {
    for (let i = 0; i < 2; i++) CL.story.enlist(CL.campaign);
    CL.story.setStage(CL.campaign, 'gq', 'ride');
    CL.ui.refreshRoster();
  });
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
  await expect(page.locator('#tipText')).toHaveText('Ride to the old mill.');
  await press(page, '#tipOk');
  const { away, mill, start } = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    const o = CL.content.table('settlements').oakford;
    // A bare spot the wrong way, in view and clear of any place (a tap there rides to the spot itself).
    let away = null;
    for (const k of [2.5, 2, 3, 1.6, 3.5]) {
      const p = [o.mapX - (h.x - o.mapX) * k, o.mapY - (h.y - o.mapY) * k];
      const [sx, sy] = CL.world.toScreen(...p);
      if (CL.mapView.inView(p[0], p[1], -40) && CL.world.targetAt(sx, sy).type === 'point') {
        away = p;
        break;
      }
    }
    return { away, mill: [h.x, h.y], start: [o.mapX, o.mapY] };
  });
  // The wrong way: stopped soon, with the line and the card again.
  let at = await mapToPage(page, ...away);
  await pressAt(page, at.x, at.y);
  await expect(page.locator('#message')).toHaveText(/^Wrong road\. The mill is [a-z-]+ of Stonebridge\.$/);
  await expect.poll(() => game(page, (CL) => CL.game.travel)).toBe(null);
  await expect(page.locator('#tipText')).toHaveText('Ride to the old mill.');
  const stopped = await game(page, (CL) => [CL.campaign.world.x, CL.campaign.world.y]);
  expect(Math.hypot(stopped[0] - start[0], stopped[1] - start[1])).toBeLessThan(Math.hypot(mill[0] - start[0], mill[1] - start[1]));
  await press(page, '#tipOk');
  // The next tap rides on the same wrong way: not stopped again.
  at = await mapToPage(page, ...away);
  await pressAt(page, at.x, at.y);
  await expect.poll(() => game(page, (CL) => Boolean(CL.game.travel))).toBe(true);
  await expect.poll(() => game(page, (CL) => CL.game.travel), { timeout: 15000 }).toBe(null);
  const there = await game(page, (CL) => [CL.campaign.world.x, CL.campaign.world.y]);
  expect(Math.hypot(there[0] - away[0], there[1] - away[1])).toBeLessThan(0.6);
  // Then the right road: a tap on the mill rides there.
  at = await mapToPage(page, ...mill);
  await pressAt(page, at.x, at.y);
  await expect.poll(() => game(page, (CL, [x, y]) => CL.game.travel === null && Math.hypot(CL.campaign.world.x - x, CL.campaign.world.y - y) < 0.3, mill), { timeout: 20000 }).toBe(true);
  expect(await game(page, (CL) => CL.story.route(CL.campaign).r.strayed)).toBeUndefined(); // back on the way
});

/** P13-03: the opening's first fight at the hideout, its encounter opened as the map would (the hero alone, one foe). */
async function firstFight(page) {
  await game(page, (CL) => {
    CL.content.table('quests').ff = {
      id: 'ff',
      title: 'First fight',
      giver: 'story_elder',
      stages: [
        {
          id: 'fight',
          journal: 'Free the driver.',
          band: { template: 'bandits', tag: 'ff_band', troops: { looter: 1 }, camp: true, near: '@start', tutorial: { field: 'tourney_lists', steps: ['move', 'attack', 'block', 'order'] } },
          on: [{ event: 'battle', match: { win: true, tag: 'ff_band' }, do: [{ stage: 'free' }] }],
        },
        { id: 'free', journal: 'Free {cast:driver}.' },
      ],
    };
    const c = CL.campaign;
    CL.world.leaveSettlement();
    CL.story.start(c, 'ff');
    const p = c.parties.find((x) => x.questTag === 'ff_band');
    Object.assign(c.world, { x: p.x + 0.2, y: p.y });
    CL.parties.open(p.id);
  });
  await waitMode(page, 'encounter');
}

test('P13-03: the first fight offers only Attack and one plan, teaches its steps, and is won by real input', async ({ page }) => {
  await firstFight(page);
  const options = page.locator('#encounterOptions button');
  await expect(options).toHaveCount(1);
  await expect(options.first()).toContainText('Attack');
  await press(page, options.first());
  await waitMode(page, 'prepare');
  await expect(page.locator('#prepPanel button', { hasText: 'Simulate' })).toHaveCount(0);
  await expect(page.locator('#prepPanel .prepPresets')).toHaveCount(0);
  await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  await waitMode(page, 'battle');
  // The first step pauses the fight, naming this device's control.
  const touchy = Boolean(page.crownlessTouch);
  await expect(page.locator('#tipText')).toHaveText(touchy ? 'Walk toward them with the stick on the left.' : 'Walk toward them: W A S D or the arrow keys.');
  expect(await game(page, (CL) => CL.game.paused)).toBe(true);
  await press(page, '#tipOk');
  expect(await game(page, (CL) => CL.game.paused)).toBe(false);
  // Walk to the looter and strike until it falls.
  const joy = touchy ? await page.locator('#joystick').boundingBox() : null;
  const atk = touchy ? await page.locator('#attackBtn').boundingBox() : null; // tapped at its place: the fight may end between a look and a tap
  const t = touchy ? await touch(page) : null;
  for (let i = 0; i < 80; i++) {
    const s = await game(page, (CL) => {
      const g = CL.game;
      const f = g.enemies.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - g.hero.x, a.y - g.hero.y) - Math.hypot(b.x - g.hero.x, b.y - g.hero.y))[0];
      return { mode: g.mode, dx: f ? f.x - g.hero.x : 0, dy: f ? f.y - g.hero.y : 0, reach: g.hero.reach || 40 };
    });
    if (s.mode !== 'battle') break;
    const d = Math.hypot(s.dx, s.dy);
    if (d > s.reach * 0.8) {
      if (touchy) {
        const [cx, cy] = [joy.x + joy.width / 2, joy.y + joy.height / 2];
        await t.down([{ id: 1, x: cx, y: cy }]);
        await t.move([{ id: 1, x: cx + (s.dx / d) * joy.width * 0.4, y: cy + (s.dy / d) * joy.height * 0.4 }]);
        await page.waitForTimeout(250);
        await t.up();
      } else {
        const keys = [s.dx > 8 ? 'KeyD' : s.dx < -8 ? 'KeyA' : null, s.dy > 8 ? 'KeyS' : s.dy < -8 ? 'KeyW' : null].filter(Boolean);
        for (const k of keys) await page.keyboard.down(k);
        await page.waitForTimeout(250);
        for (const k of keys) await page.keyboard.up(k);
      }
    } else if (touchy) await pressAt(page, atk.x + atk.width / 2, atk.y + atk.height / 2);
    else await page.keyboard.press('Space');
  }
  await waitMode(page, 'result', 30_000);
  const end = await game(page, (CL) => ({ win: CL.game.result.win, stage: CL.campaign.story.quests.ff.stage, steps: CL.diag.events.filter((e) => e.msg === 'Fight step shown').map((e) => e.data?.step ?? e.step) }));
  expect(end.win).toBe(true);
  expect(end.stage).toBe('free');
  expect(end.steps[0]).toBe('move');
});

test('P13-03: a lost first fight sets the company back at Oakford with nothing taken', async ({ page }) => {
  await firstFight(page);
  const before = await game(page, (CL) => ({ gold: CL.campaign.gold, roster: CL.campaign.roster.length }));
  await press(page, page.locator('#encounterOptions button', { hasText: 'Attack' }));
  await waitMode(page, 'prepare');
  await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  await waitMode(page, 'battle');
  await press(page, '#tipOk');
  await game(page, (CL) => {
    CL.game.hero.hp = 0; // test setup: the hero falls at once (the loss is what is under test)
    CL.game.hero.alive = false;
    CL.party.endBattle(false);
  });
  await waitMode(page, 'result');
  await expect(page.locator('#result')).toContainText('Beaten back. Nothing is lost, and your men will mend.');
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
  await expect(page.locator('#message')).toHaveText(/^You fall back to Oakford\. Your wounded mend; the old mill waits\.$/);
  const after = await game(page, (CL) => {
    const o = CL.content.table('settlements').oakford;
    return { gold: CL.campaign.gold, roster: CL.campaign.roster.length, atOakford: CL.campaign.world.x === o.mapX && CL.campaign.world.y === o.mapY, stage: CL.campaign.story.quests.ff.stage };
  });
  expect(after).toEqual({ gold: before.gold, roster: before.roster, atOakford: true, stage: 'fight' });
});

/** Hit the nearest foe until the battle ends, by real input: W A S D and Space, or the stick and ATTACK. */
async function fightByHand(page, tries = 160) {
  const touchy = Boolean(page.crownlessTouch);
  const joy = touchy ? await page.locator('#joystick').boundingBox() : null;
  const atk = touchy ? await page.locator('#attackBtn').boundingBox() : null;
  const t = touchy ? await touch(page) : null;
  for (let i = 0; i < tries; i++) {
    const s = await game(page, (CL) => {
      const g = CL.game;
      const f = g.enemies.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - g.hero.x, a.y - g.hero.y) - Math.hypot(b.x - g.hero.x, b.y - g.hero.y))[0];
      return { mode: g.mode, paused: g.paused, dx: f ? f.x - g.hero.x : 0, dy: f ? f.y - g.hero.y : 0, reach: g.hero.reach || 40 };
    });
    if (s.mode !== 'battle') break;
    if (s.paused) {
      await press(page, '#tipOk'); // a step's card that pauses
      continue;
    }
    const d = Math.hypot(s.dx, s.dy);
    if (d > s.reach * 0.8) {
      if (touchy) {
        const [cx, cy] = [joy.x + joy.width / 2, joy.y + joy.height / 2];
        await t.down([{ id: 1, x: cx, y: cy }]);
        await t.move([{ id: 1, x: cx + (s.dx / d) * joy.width * 0.4, y: cy + (s.dy / d) * joy.height * 0.4 }]);
        await page.waitForTimeout(250);
        await t.up();
      } else {
        const keys = [s.dx > 8 ? 'KeyD' : s.dx < -8 ? 'KeyA' : null, s.dy > 8 ? 'KeyS' : s.dy < -8 ? 'KeyW' : null].filter(Boolean);
        for (const k of keys) await page.keyboard.down(k);
        await page.waitForTimeout(250);
        for (const k of keys) await page.keyboard.up(k);
      }
    } else if (touchy) await pressAt(page, atk.x + atk.width / 2, atk.y + atk.height / 2);
    else await page.keyboard.press('Space');
  }
}

test('P13-04: the whole opening in Valedorn: Edda, three gathered, the ride to the old mill, the fight, Hob’s letter, and the delivery to Elder Maren', async ({ page }) => {
  test.setTimeout(120_000);
  // The rescue begun in Oakford, as a new game will begin it (P13-05 brings the origins here).
  await game(page, (CL) => {
    const c = CL.campaign;
    c.story.quests = {};
    delete c.inventory.sealed_letter;
    c.roster = [];
    CL.story.start(c, 'q0');
    CL.town.enterPlace('oakford');
    CL.ui.refreshRoster();
  });
  await waitMode(page, 'settlement');
  // 1. The card names the giver and points at her on the Talk to list; Leave is refused.
  await expect(page.locator('#tipText')).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await expect(page.locator('#tipTitle')).toHaveText('The Missing Driver');
  const edda = page.locator('#peopleHere button[data-cast="giver"]');
  await expect(edda).toHaveClass(/guidePulse/);
  await press(page, '#tipOk');
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await expect(page.locator('#message')).toHaveText('“Wait,” calls Edda. “Hear me first. Someone is missing.”');
  await press(page, '#tipOk');
  // 2. Edda: Tam goes with you, the purse pays for two more.
  await press(page, edda);
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Goodwife Edda');
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll bring Hob back.' }));
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll see to it.' }));
  await waitMode(page, 'settlement');
  await expect(page.locator('#tipText')).toHaveText('Enlist men until there are three. Edda’s purse pays their fee.');
  await press(page, '#tipOk');
  const gold = await game(page, (CL) => CL.campaign.gold);
  const vol = page.locator('#volunteersBtn');
  await press(page, vol);
  await press(page, vol);
  await expect(vol).toBeHidden();
  expect(await game(page, (CL) => [CL.campaign.roster.length, CL.campaign.roster[0].name, CL.campaign.gold])).toEqual([3, 'Tam the cowherd', gold]);
  // 3. The ride: the mill is marked; a tap on it rides there, and the robbers wait.
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
  await expect(page.locator('#tipText')).toHaveText('Ride to the old mill: tap it on the map.');
  await press(page, '#tipOk');
  const mill = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    return [h.x, h.y];
  });
  // 4. The first fight: Attack alone, one plan, fought by hand. A loss sets the company back whole at
  // Oakford, and the ride and the fight are tried again (a few tries: a hand on a phone's stick can lose).
  let won = false;
  for (let attempt = 0; attempt < 3 && !won; attempt++) {
    // The camera held still on the mill (it eases after the company otherwise), then a tap on its mark.
    await game(page, (CL, [x, y]) => {
      CL.mapView.release();
      Object.assign(CL.mapView.state, { cx: x, cy: y });
      return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, mill);
    const at = await mapToPage(page, ...mill);
    await pressAt(page, at.x, at.y);
    await waitMode(page, 'encounter', 30_000);
    const options = page.locator('#encounterOptions button');
    await expect(options).toHaveCount(1);
    await expect(page.locator('#overlayText')).toContainText('Hob Carter tied to a post');
    await press(page, options.first());
    await waitMode(page, 'prepare');
    await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
    await waitMode(page, 'battle');
    await fightByHand(page);
    // The result, unless a last tap already closed it.
    await page.waitForFunction(() => window.Crownless.game.mode !== 'battle', null, { timeout: 30_000 });
    if (await game(page, (CL) => CL.game.mode === 'result')) await press(page, '#primaryBtn');
    won = await game(page, (CL) => CL.campaign.story.quests.q0.stage === 'q0_free');
    if (!won) {
      await waitMode(page, 'map');
      expect(await game(page, (CL) => [CL.campaign.roster.length, CL.campaign.story.quests.q0.stage])).toEqual([3, 'q0_mill']);
      if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
    }
  }
  expect(won).toBe(true);
  // 5. Back on the map, Hob speaks: the sealed letter, for Elder Maren in Stonebridge.
  await waitMode(page, 'talk', 10_000);
  await expect(page.locator('#overlayTitle')).toHaveText('Hob Carter');
  await expect(page.locator('#overlayText')).toContainText('Elder Maren in Stonebridge');
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll take it to Stonebridge.' }));
  await waitMode(page, 'map');
  const handed = await game(page, (CL) => ({ q0: CL.story.questStatus(CL.campaign, 'q0'), q1: CL.story.currentQuest()?.objective, letter: CL.campaign.inventory.sealed_letter, marks: CL.story.marks().map((m) => m.id), route: CL.story.route() }));
  expect(handed).toEqual({ q0: 'done', q1: 'Take the sealed letter to Elder Maren in Stonebridge.', letter: 1, marks: ['stonebridge'], route: null });
  // The handoff: ride to Stonebridge and give the letter to the Elder.
  const sb = await game(page, (CL) => {
    const s = CL.content.table('settlements').stonebridge;
    CL.mapView.release();
    Object.assign(CL.mapView.state, { cx: s.mapX, cy: s.mapY });
    return [s.mapX, s.mapY];
  });
  const to = await mapToPage(page, ...sb);
  await pressAt(page, to.x, to.y);
  await waitMode(page, 'settlement', 40_000);
  await press(page, page.locator('#peopleHere button', { hasText: 'Elder Maren' }));
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'What does it mean?' }));
  await expect(page.locator('#talkOptions button', { hasText: 'I’ll keep it safe.' })).toBeVisible();
  expect(await game(page, (CL) => [CL.story.questStatus(CL.campaign, 'q1'), CL.story.questStatus(CL.campaign, 'q2')])).toEqual(['done', 'unstarted']);
});
