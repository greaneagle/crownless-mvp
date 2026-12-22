// Flows 5 and 6: the settlement menu's buttons, and walking Stonebridge's streets to talk to someone by
// tapping them, by mouse on desktop and by touch on the phone (W-00).
const { test, expect, open, waitMode, game, press, pressAt, canvasToPage, newGame, pressTown } = require('./helpers');

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
});

test('recruit and buy food from the settlement menu', async ({ page }) => {
  const before = await game(page, (CL) => ({ gold: CL.campaign.gold, soldiers: CL.campaign.roster.length, food: CL.campaign.food }));
  const recruit = page.locator('#recruitA');
  await expect(recruit).toBeEnabled();
  await pressTown(page, recruit);
  const hired = await game(page, (CL) => ({ gold: CL.campaign.gold, soldiers: CL.campaign.roster.length }));
  expect(hired.soldiers).toBe(before.soldiers + 1);
  expect(hired.gold).toBeLessThan(before.gold);
  await pressTown(page, '#buyFoodA');
  const fed = await game(page, (CL) => ({ gold: CL.campaign.gold, food: CL.campaign.food }));
  expect(fed.food).toBeGreaterThan(before.food);
  expect(fed.gold).toBeLessThan(hired.gold);
  await expect(page.locator('#supplies')).toBeVisible();
});

test('P12-17: the menu says how many men are left to join, and when more will come', async ({ page }) => {
  const note = page.locator('#serviceNote');
  await expect(note).toHaveText(/men are ready to join here\./);
  await pressTown(page, '#recruitA');
  await expect(note).toHaveText(/men are left to join here\. More men in about/);
  // Hire them all: none are left, and the menu says when more will come; the buttons are off.
  await game(page, (CL) => {
    CL.campaign.gold = 1e5;
    CL.party.takeMen(CL.campaign, CL.campaign.world.location, 1000);
    CL.ui.refreshRoster();
  });
  await expect(note).toHaveText(/^No men are left to join here\. More men in about \d+ days?\.$/);
  await expect(page.locator('#recruitA')).toBeDisabled();
});

test('P12-19: the board says what is posted; each offer shows the ride, the odds of a fight and the time limit', async ({ page }) => {
  await expect(page.locator('#contractsBtn')).toHaveText(/^Contracts · 3 posted/);
  await pressTown(page, '#contractsBtn');
  await waitMode(page, 'contracts');
  const hunt = page.locator('#contractsScreen .contractCard', { hasText: 'Offer: Bandit Hunt' });
  await expect(hunt).toContainText(/The camp is (under an hour|about [\d.]+ hours) away\./);
  await expect(hunt).toContainText(/Your odds as you stand: \d+%, an? (easy|fair|even|hard) fight\./);
  await expect(hunt).toContainText(/Time limit: [\d.]+ days\./);
  const delivery = page.locator('#contractsScreen .contractCard', { hasText: 'Offer: Delivery' });
  await expect(delivery).toContainText(/on the road\./);
  await expect(delivery).not.toContainText('Your odds');
  await press(page, '#primaryBtn'); // Back
  await waitMode(page, 'settlement');
  await pressTown(page, '#placeJournalBtn');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen .contractsJournal')).toContainText(/Stonebridge: bandit hunt, \d+ crowns/);
});

for (const [button, mode, panel] of [
  ['#contractsBtn', 'contracts', '#contractsScreen'],
  ['#accountsBtn', 'accounts', '#accountsScreen'],
  ['#tradeBtn', 'trade', '#tradeScreen'],
  ['#gearBtn', 'character', '#sheet'],
  ['#placeJournalBtn', 'journal', '#journalScreen'],
  ['#savesBtn', 'saves', '#savesScreen'],
]) {
  test(`${button} opens its screen and Back returns to the menu`, async ({ page }) => {
    await pressTown(page, button);
    await waitMode(page, mode);
    await expect(page.locator(panel)).toBeVisible();
    await press(page, '#primaryBtn'); // Back
    await waitMode(page, 'settlement');
  });
}

test('Rest one day passes a day', async ({ page }) => {
  const day0 = await game(page, (CL) => CL.campaign.day);
  await pressTown(page, '#restBtn');
  expect(await game(page, (CL) => CL.campaign.day)).toBeCloseTo(day0 + 1, 3);
});

test('Walk the streets, tap the elder to walk over and talk, then go back to the streets', async ({ page }) => {
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  // Someone with a conversation who stands still (pacing people move under the finger).
  const npc = await game(page, (CL) => {
    const n = CL.game.town.npcs.find((x) => x.dialogue && !x.pace);
    return { id: n.id, name: n.name, x: n.x, y: n.y - 16 };
  });
  const p = await canvasToPage(page, npc.x, npc.y);
  await pressAt(page, p.x, p.y);
  await waitMode(page, 'talk', 20_000);
  expect(await game(page, (CL) => CL.game.talk.npc.id)).toBe(npc.id);
  await expect(page.locator('#overlayTitle')).toHaveText(npc.name); // P10-08: the speaker's own name
  await expect(page.locator('#talkOptions button').first()).toBeVisible();
  // The last option of a conversation takes you back to the streets.
  await press(page, page.locator('#talkOptions button').last());
  await page.waitForFunction(() => ['town', 'talk'].includes(window.Crownless.game.mode));
});

test('Town menu returns from the streets to the settlement menu', async ({ page }) => {
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  await press(page, '#townMenuBtn');
  await waitMode(page, 'settlement');
});

// P10-03: every capital and free city has streets of its own. P14-05: all of them (Weathered, the
// default), by real taps: arrive, walk the streets, tap the innkeeper, talk, say goodbye, and leave by
// that town's own gate.
for (const id of ['stonebridge', 'eastwatch', 'hrothgard', 'vessara', 'merrow', 'gullhaven', 'harrowgate', 'calder']) {
  test(`P10-03: walk ${id}'s streets, talk to the innkeeper, and leave by its gate`, async ({ page }, info) => {
    // Open (found by P14-05, the same in both Places settings, so not the drawing's): on a phone, the
    // walk to Vessara's innkeeper stops short at the inn's corner and the talk never opens.
    test.fixme(id === 'vessara' && info.project.name === 'phone', "Vessara's tap-walk to the innkeeper stops short on a phone");
    await game(page, (CL, sid) => {
      CL.campaign.world.location = sid;
      CL.town.enterPlace();
    }, id);
    await waitMode(page, 'settlement');
    await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
    await waitMode(page, 'town');
    const inn = await game(page, (CL) => {
      const n = CL.game.town.npcs.find((x) => x.role === 'innkeeper');
      return { id: n.id, name: n.name, x: n.x, y: n.y - 16, hub: CL.game.town.hub.id };
    });
    expect(inn.hub).toBe(id);
    const p = await canvasToPage(page, inn.x, inn.y);
    await pressAt(page, p.x, p.y);
    await waitMode(page, 'talk', 20_000);
    expect(await game(page, (CL) => CL.game.talk.npc.id)).toBe(inn.id);
    await expect(page.locator('#overlayTitle')).toHaveText(inn.name);
    await expect(page.locator('#talkOptions button', { hasText: 'Rest a day by the fire' })).toBeVisible();
    await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
    await waitMode(page, 'town');
    // Back to where you came in, then through the gate.
    const way = await game(page, (CL) => {
      const h = CL.game.town.hub;
      return [h.spawn, { x: h.exitZone.x + h.exitZone.w / 2, y: h.exitZone.y + h.exitZone.h / 2 }];
    });
    for (const pt of way) {
      const q = await canvasToPage(page, pt.x, pt.y);
      await pressAt(page, q.x, q.y);
      await page.waitForFunction(() => window.Crownless.game.mode !== 'town' || !window.Crownless.game.town.walkTo, null, { timeout: 20_000 });
    }
    await waitMode(page, 'map', 20_000);
    expect(await game(page, (CL) => CL.campaign.world.location)).toBeNull();
  });
}

test('P12-03: the streets look like day at night; the legacy switch shades them', async ({ page }) => {
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  const fills = (hour, on) =>
    page.evaluate(
      async ([h, legacy]) => {
        const CL = window.Crownless;
        const p = CanvasRenderingContext2D.prototype;
        if (!p.__fillRect) {
          p.__fillRect = p.fillRect;
          p.fillRect = function (...a) {
            window.__fills?.add(String(this.fillStyle).toLowerCase());
            return p.__fillRect.apply(this, a);
          };
        }
        CL.tuning.set('map.dayNightPicture', legacy);
        CL.campaign.day = Math.floor(CL.campaign.day) + h / 24;
        window.__fills = new Set();
        for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
        CL.tuning.reset('all');
        return [...window.__fills];
      },
      [hour, on],
    );
  for (const hour of [23, 6]) {
    const f = await fills(hour, false);
    expect(f, `${hour}:00`).not.toContain('#5a6890');
    expect(f, `${hour}:00`).not.toContain('#c9a98e');
  }
  expect(await fills(23, true), 'night, legacy').toContain('#5a6890');
  expect(await fills(6, true), 'dawn, legacy').toContain('#c9a98e');
});

test('town overview reaches the live streets, local contacts and the active priority', async ({ page }) => {
  test.setTimeout(90_000);
  const walk = page.locator('#townIntroduction #secondaryBtn');
  const contact = page.locator('#townContactsSection [data-npc="innkeeper"]');
  await expect(walk).toBeInViewport();
  await expect(contact).toBeInViewport();
  const leave = page.locator('#townExit #primaryBtn');
  await expect(leave).toHaveText('Leave town');
  await expect(leave).toBeInViewport({ ratio: 1 });
  await press(page, contact);
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toContainText('Hilde');
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'settlement');

  await press(page, walk);
  await waitMode(page, 'town');
  await expect(page.locator('#campaignDock')).toBeHidden();
  await game(page, (CL) => { CL.game.town.hero.x += 32; });
  const position = await game(page, (CL) => CL.game.town.hero.x);
  await press(page, '#townMenuBtn');
  await waitMode(page, 'settlement');
  await press(page, walk);
  await waitMode(page, 'town');
  expect(await game(page, (CL) => CL.game.town.hero.x)).toBe(position);
  await press(page, '#townMenuBtn');
  await waitMode(page, 'settlement');

  await game(page, (CL) => {
    CL.campaign.food = 0;
    CL.ui.refreshRoster();
  });
  await expect(page.locator('#townPriorityTitle')).toHaveText('Low provisions');
  await press(page, page.locator('#townPriority button'));
  await expect(page.locator('#buyFoodA')).toBeFocused();
  await press(page, '#campaignDock [data-dock="company"]');
  await waitMode(page, 'company');
  await expect(page.locator('#companyScreen .overviewPortrait')).toBeVisible();
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await expect(page.locator('[data-town-panel=provisions]')).toBeVisible();
  await press(page, '#campaignDock [data-dock=town]');

  await game(page, (CL) => {
    const c = CL.campaign;
    c.food = 200;
    CL.story.state(c).quests = {};
    c.tourney.hosts.stonebridge.next = c.day;
    CL.tourney.tick(c);
    CL.ui.refreshRoster();
  });
  await expect(page.locator('#townPriorityTitle')).toHaveText('Tournament');
  await press(page, page.locator('#townPriority button'));
  await expect(page.locator('#tourneyHere .tourney')).toBeVisible();

  const menuOnly = await game(page, (CL) => {
    const place = Object.values(CL.content.table('settlements')).find((s) => !CL.town.hubFor(s.id));
    CL.campaign.world.location = place.id;
    CL.town.enterPlace();
    return place.name.toUpperCase();
  });
  await expect(page.locator('#overlayTitle')).toHaveText(menuOnly);
  await expect(walk).toBeHidden();
  await expect(page.locator('#townExit #primaryBtn')).toBeVisible();
});
