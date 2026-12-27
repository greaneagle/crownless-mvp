// P13-T: the guided opening from a real new game, by real input, at desktop and landscape phone size
// (docs/PHASE-13-PLAN.md, P13-T): an attempted early departure, a reload in the middle, a wrong road and
// the corrected tap, a loss and the retry, the first fight won by hand, the handoff, and a reload after
// it. A new game with an origin (the scout) in Valedorn: Oakford, Goodwife Edda, Tam, the old mill, Hob.
const { test, expect, open, waitMode, game, press, pressAt, mapToPage, newGame, fightByHand } = require('./helpers');

/** Close the page and come back: Continue from the title screen. */
async function reload(page) {
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn'); // Continue
  await page.waitForFunction(() => ['map', 'town', 'settlement'].includes(window.Crownless.game.mode));
  if (await game(page, (CL) => CL.game.mode === 'town')) await press(page, '#townMenuBtn'); // P17-05: the menu's way (village.spec.js walks)
}

/** Hold the camera still on a map point (it eases after the company otherwise), then its page spot. */
async function pinned(page, x, y) {
  await game(page, (CL, [px, py]) => {
    CL.mapView.release();
    Object.assign(CL.mapView.state, { cx: px, cy: py });
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, [x, y]);
  return mapToPage(page, x, y);
}

/** From the encounter at the mill to the battle, the move step's card closed. */
async function toBattle(page) {
  const options = page.locator('#encounterOptions button');
  await expect(options).toHaveCount(1);
  await press(page, options.first());
  await waitMode(page, 'prepare');
  await press(page, page.locator('#prepPanel button', { hasText: 'Fight' }));
  await waitMode(page, 'battle');
}

test('P13-T: a new game’s opening by real input: held in the village, a reload, a wrong road, a loss and the retry, the handoff', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page);
  await newGame(page, { origin: 'Scout', opening: true });
  expect(await game(page, (CL) => [CL.campaign.world.location, CL.story.state(CL.campaign).quests.q0?.stage])).toEqual(['oakford', 'q0_ask']);
  // An attempted early departure: refused, with the giver's words and the card again.
  await expect(page.locator('#tipText')).toHaveText('Goodwife Edda is asking for help. Talk to her.');
  await press(page, '#tipOk');
  await press(page, '#campaignDock [data-dock=road]');
  await expect(page.locator('#message')).toHaveText('“Wait,” calls Edda. “Hear me first. Someone is missing.”');
  await press(page, '#tipOk');
  expect(await game(page, (CL) => CL.game.mode)).toBe('settlement');
  // Edda: Tam joins, the purse pays.
  await press(page, page.locator('#peopleHere button[data-cast="giver"]'));
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('You have a scout’s eyes.');
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll bring Hob back.' }));
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll see to it.' }));
  await waitMode(page, 'settlement');
  await press(page, '#tipOk');
  const vol = page.locator('#volunteersBtn');
  await press(page, '#townPriority button');
  await press(page, vol);
  // A reload in the middle: the same stage, the same company, one volunteer left.
  await reload(page);
  expect(await game(page, (CL) => [CL.game.mode, CL.campaign.world.location, CL.campaign.roster.length, CL.story.state(CL.campaign).quests.q0.stage])).toEqual(['settlement', 'oakford', 2, 'q0_gather']);
  await expect(vol).toHaveText(/\(1 more\)/);
  await press(page, '#townPriority button');
  await press(page, vol);
  await expect(vol).toBeHidden();
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
  await expect(page.locator('#tipText')).toHaveText(page.crownlessTouch ? 'Ride to the old mill: tap it on the map.' : 'Ride to the old mill: click it on the map.');
  await press(page, '#tipOk');
  const { mill, away } = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    const o = CL.content.table('settlements').oakford;
    // A bare spot the wrong way, clear of any place, with the camera on Oakford.
    CL.mapView.release();
    Object.assign(CL.mapView.state, { cx: o.mapX, cy: o.mapY });
    let away = null;
    for (const k of [2.5, 2, 3, 1.6, 3.5]) {
      const p = [o.mapX - (h.x - o.mapX) * k, o.mapY - (h.y - o.mapY) * k];
      const [sx, sy] = CL.world.toScreen(...p);
      if (CL.mapView.inView(p[0], p[1], -40) && CL.world.targetAt(sx, sy).type === 'point') {
        away = p;
        break;
      }
    }
    return { mill: [h.x, h.y], away };
  });
  // A wrong road: stopped once, with Tam's words and the card.
  let at = await pinned(page, ...away);
  await pressAt(page, at.x, at.y);
  await expect(page.locator('#message')).toHaveText(/^“Not this way,” says Tam\. “The old mill lies [a-z-]+\.”$/);
  await expect.poll(() => game(page, (CL) => CL.game.travel)).toBe(null);
  await press(page, '#tipOk');
  // The corrected tap: on the mill, to the robbers.
  at = await pinned(page, ...mill);
  await pressAt(page, at.x, at.y);
  await waitMode(page, 'encounter', 30_000);
  await toBattle(page);
  // A loss (test setup: the hero falls at once): nothing taken, set back at Oakford, the robbers wait.
  const before = await game(page, (CL) => ({ gold: CL.campaign.gold, men: CL.campaign.roster.length }));
  await game(page, (CL) => {
    CL.game.hero.hp = 0;
    CL.game.hero.alive = false;
    CL.party.endBattle(false);
  });
  await waitMode(page, 'result');
  await expect(page.locator('#result')).toContainText('Beaten back. Nothing is lost, and your men will mend.');
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
  await expect(page.locator('#message')).toHaveText('You fall back to Oakford. Your wounded mend; the old mill waits.');
  expect(await game(page, (CL) => ({ gold: CL.campaign.gold, men: CL.campaign.roster.length }))).toEqual(before);
  if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
  // The retry, fought by hand (tried again should a hand on the stick lose).
  let won = false;
  for (let attempt = 0; attempt < 3 && !won; attempt++) {
    at = await pinned(page, ...mill);
    await pressAt(page, at.x, at.y);
    await waitMode(page, 'encounter', 30_000);
    await toBattle(page);
    await fightByHand(page);
    await page.waitForFunction(() => window.Crownless.game.mode !== 'battle', null, { timeout: 30_000 });
    if (await game(page, (CL) => CL.game.mode === 'result')) await press(page, '#primaryBtn');
    won = await game(page, (CL) => CL.campaign.story.quests.q0.stage === 'q0_free');
    if (!won) {
      await waitMode(page, 'map');
      if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
    }
  }
  expect(won).toBe(true);
  // The handoff: Hob's letter, the scout's Agility, and the delivery marked.
  await waitMode(page, 'talk', 10_000);
  await expect(page.locator('#overlayTitle')).toHaveText('Hob Carter');
  const agi = await game(page, (CL) => CL.campaign.character.attributes.agi);
  await press(page, page.locator('#talkOptions button', { hasText: 'I’ll take it to Stonebridge.' }));
  await waitMode(page, 'map');
  // A reload after the rescue: the story carries on from the Journal.
  await reload(page);
  const after = await game(page, (CL) => ({ q0: CL.story.questStatus(CL.campaign, 'q0'), q1: CL.story.currentQuest()?.objective, letter: CL.campaign.inventory.sealed_letter, agi: CL.campaign.character.attributes.agi, marks: CL.story.marks().map((m) => m.id), route: CL.story.route() }));
  expect(after).toEqual({ q0: 'done', q1: 'Take the sealed letter to Elder Maren in Stonebridge.', letter: 1, agi: agi + 1, marks: ['stonebridge'], route: null });
  await press(page, '#journalBtn');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen .glanceCard')).toContainText('Take the sealed letter to Elder Maren in Stonebridge. Marked on the map: Stonebridge.');
});
