// P13-T, P17-06: the first quest from a real new game, by real input, at desktop and landscape phone size:
// the giver comes to you, a question asked, the witness, two volunteers, the ride with its three places, a
// loss and the retry, the first fight won by hand, the driver, the gift, the letter, and only then the
// result. The page is closed and opened again at every step. A scout in Valedorn: Oakford, Goodwife Edda,
// Tam, the old mill, Hob. Then the Farmhand, whose two neighbours stand beside them.
const { test, expect, open, waitMode, inVillage, game, press, pressAt, canvasToPage, mapToPage, fightByHand, say, lookAround, hearDriver, knowDrill, dock } = require('./helpers');

async function begin(page, origin, realm = 'valedorn') {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL, [origin, realm]) => CL.ui.setCreator({ name: 'Ada', origin, realm, begin: 'full' }), [origin, realm]);
  await press(page, '#primaryBtn');
  await inVillage(page);
}

const stage = (page) => game(page, (CL) => CL.story.state(CL.campaign).quests.q0.stage);
const company = (page) => game(page, (CL) => CL.campaign.roster.map((s) => s.name));
const closeCard = async (page) => {
  if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
};

/** Close the page and come back: Continue from the title screen; the same stage and company. */
async function reload(page, mode) {
  const before = [await stage(page), await company(page)];
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn'); // Continue
  if (mode === 'town') await inVillage(page);
  else await waitMode(page, mode);
  expect([await stage(page), await company(page)]).toEqual(before);
}

/** Walk to someone on the green by a tap on them, and speak. */
async function talkTo(page, id) {
  const at = await game(page, (CL, id) => {
    const n = CL.game.town.npcs.find((x) => x.id === id || x.name === id);
    return [n.x, n.y - 16];
  }, id);
  const p = await canvasToPage(page, ...at);
  await pressAt(page, p.x, p.y);
  await waitMode(page, 'talk');
}

/** Tap the hideout on the map, the camera held still on it first (it eases after the company otherwise). */
async function rideToMill(page) {
  const mill = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    CL.mapView.release();
    Object.assign(CL.mapView.state, { cx: h.x, cy: h.y });
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done([h.x, h.y]))));
  });
  const at = await mapToPage(page, ...mill);
  await pressAt(page, at.x, at.y);
}

/** Go in: no screen to prepare on (P17-08). */
async function toBattle(page) {
  await waitMode(page, 'encounter', 30_000);
  await press(page, page.locator('#encounterOptions button', { hasText: 'Go in' }));
  await waitMode(page, 'battle');
}

/** The fight by hand, tried again should a hand on the stick lose; it ends in the driver's scene. */
async function win(page) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) {
      await rideToMill(page);
      await toBattle(page);
    }
    await fightByHand(page);
    await page.waitForFunction(() => window.Crownless.game.mode !== 'battle', null, { timeout: 30_000 });
    if (await game(page, (CL) => CL.game.mode === 'talk')) return;
    await press(page, '#primaryBtn');
    await waitMode(page, 'map');
    await closeCard(page);
  }
  throw new Error('the first fight was lost three times');
}

test('P17-06: the first quest by real input, closed and opened again at every step, with a loss and the retry', async ({ page }) => {
  test.setTimeout(240_000);
  await begin(page, 'scout');
  // 1. Edda walks up and speaks. Closed there, she comes again.
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Goodwife Edda');
  await expect(page.locator('#overlayText')).toContainText('You know the roads. That is Hob’s cart. The horse knows the way home. It came without him.');
  await reload(page, 'town');
  await waitMode(page, 'talk');
  await say(page, 'What happened to him?');
  await expect(page.locator('#overlayText')).toContainText('Robbers have him at the old mill.');
  await say(page, 'What can I do?');
  await say(page, 'I have a question first.');
  await say(page, 'Who rules here?');
  await expect(page.locator('#overlayText')).toContainText('King Godric Ardane');
  await say(page, 'I’ll bring Hob back.');
  await waitMode(page, 'town');
  await expect(page.locator('#hudStepsBtn')).toContainText('First steps 2 of 8: Meet Tam by the cart');
  // 2. Tam, by the cart, joins you in front of your eyes.
  await reload(page, 'town');
  await expect(page.locator('#tipText')).toContainText('Tam saw the robbers.');
  await closeCard(page);
  await talkTo(page, 'opening_witness');
  await expect(page.locator('#overlayText')).toContainText('They dragged Hob to the old mill, two of them');
  await say(page, 'Show me the way, Tam.');
  await waitMode(page, 'town');
  await expect(page.locator('#message')).toHaveText('Tam joins you. Your company: 1.');
  expect(await game(page, (CL) => [CL.game.town.company.map((n) => n.name), CL.game.town.npcs.some((n) => n.id === 'opening_witness')])).toEqual([['Tam the cowherd'], false]);
  // 3. Two volunteers: a weapon, the fee paid, the wage said.
  await reload(page, 'town');
  await closeCard(page);
  const gold = await game(page, (CL) => CL.campaign.gold);
  await talkTo(page, 'Rafe');
  await expect(page.locator('#talkOptions button').first()).toContainText(/Levy with a .+Edda pays the fee · you pay 3 crowns a week/);
  await say(page, 'Enlist Rafe');
  await waitMode(page, 'town');
  await expect(page.locator('#message')).toHaveText('Rafe joins you. Edda pays the fee. Your company: 2.');
  await reload(page, 'town');
  await closeCard(page);
  await talkTo(page, 'Osbert');
  await say(page, 'Enlist Osbert');
  await expect(page.locator('#message')).toHaveText('Three at your back. Tam knows the way to the old mill.');
  await knowDrill(page);
  expect(await game(page, (CL) => [CL.campaign.gold, CL.game.town.company.length])).toEqual([gold, 3]);
  // The list: eight steps; a tap on one says where it is.
  await press(page, '#hudStepsBtn');
  await expect(page.locator('#openingDialog li')).toHaveCount(8);
  await press(page, page.locator('#openingDialog .stepWhere', { hasText: 'Reach the old mill' }));
  await expect(page.locator('#openingDialog')).toHaveCount(0);
  await expect(page.locator('#message')).toHaveText('The old mill has a gold ring on the map.');
  // 4. Out by the gate, and the ride: three places pointed out, one at a time.
  await reload(page, 'town');
  await closeCard(page);
  const gate = await game(page, (CL) => {
    const z = CL.game.town.hub.exitZone;
    return [z.x + z.w / 2, z.y + z.h / 2];
  });
  const out = await canvasToPage(page, ...gate);
  await pressAt(page, out.x, out.y);
  await waitMode(page, 'map', 20_000);
  await reload(page, 'map');
  await expect(page.locator('#tipText')).toHaveText(page.crownlessTouch ? 'Ride to the old mill: tap it on the map.' : 'Ride to the old mill: click it on the map.');
  await closeCard(page);
  await rideToMill(page);
  await expect(page.locator('#tipText')).toHaveText('There: Stonebridge, our town. King Godric Ardane rules from it.', { timeout: 20_000 });
  await expect(page.locator('#tipTitle')).toHaveText('Tam');
  expect(await game(page, (CL) => CL.game.travel)).toBe(null); // the company waits
  await lookAround(page);
  // 5. A loss (test setup: the hero falls at once): nothing taken, the robbers wait.
  await toBattle(page);
  await game(page, (CL) => {
    CL.game.hero.hp = 0;
    CL.game.hero.alive = false;
    CL.party.endBattle(false);
  });
  await waitMode(page, 'result');
  await expect(page.locator('#result')).toContainText('Beaten back. Nothing is lost, and your men will mend.');
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
  await expect(page.locator('#message')).toContainText('You fall back to Oakford. Your wounded mend; the old mill waits.');
  await reload(page, 'map');
  await closeCard(page);
  // The retry, by hand. The places are not pointed out again.
  await rideToMill(page);
  await waitMode(page, 'encounter', 30_000);
  await expect(page.locator('#encounterOptions button')).toHaveText([/^Go in/, /^Leave it to your men/]);
  await toBattle(page);
  await win(page);
  // 6. Hob, before the result: bound, then up, the gift, the letter. Closed after the gift, he is at the letter.
  // P17-17: first the last robber gives up; Tam, or you alone if Tam is down, decide what becomes of him.
  const moment = page.locator('#talkMoment');
  await expect(page.locator('#overlayTitle')).toHaveText('The last robber');
  await expect(moment).toHaveAttribute('aria-label', /The last robber on his knees/);
  if (await page.locator('#talkOptions button', { hasText: 'Stay down.' }).isVisible()) {
    await say(page, 'Stay down.');
    await expect(page.locator('#overlayTitle')).toHaveText('Tam the cowherd');
    await say(page, 'No. He goes to the King’s law.');
    await reload(page, 'talk'); // the choice is kept: Hob next
  } else await say(page, 'You go to the King’s law.');
  await expect(page.locator('#overlayTitle')).toHaveText('Hob Carter');
  await expect(moment).toHaveAttribute('aria-label', /Hob on his knees, tied to a post/);
  await say(page, 'Up you get, Hob.');
  await expect(moment).toHaveAttribute('aria-label', /Hob on his feet again/);
  const armour = page.locator('#talkOptions button', { hasText: 'Put it on.' });
  await expect(armour).toContainText(/(Leather Cap|Gloves|Boots).*armour/i);
  await press(page, armour);
  const worn = await game(page, (CL) => ['head', 'hands', 'feet'].filter((k) => CL.campaign.equipment[k]).length);
  expect(worn).toBe(1);
  await reload(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('Both crowns would kill for this seal.');
  await expect(moment).toHaveAttribute('aria-label', /holds out a sealed letter/);
  const agi = await game(page, (CL) => CL.campaign.character.attributes.agi);
  await say(page, 'I’ll take it to Stonebridge.');
  await waitMode(page, 'map'); // the result was closed with the page
  const after = () => game(page, (CL) => ({ q0: CL.story.questStatus(CL.campaign, 'q0'), q1: CL.story.currentQuest()?.objective, letter: CL.campaign.inventory.sealed_letter, agi: CL.campaign.character.attributes.agi, marks: CL.story.marks().map((m) => m.id), route: CL.story.route(), worn: ['head', 'hands', 'feet'].filter((k) => CL.campaign.equipment[k]).length }));
  const want = { q0: 'done', q1: 'Take the sealed letter to Elder Maren in Stonebridge.', letter: 1, agi: agi + 1, marks: ['stonebridge'], route: null, worn: 1 };
  expect(await after()).toEqual(want);
  await page.reload();
  await waitMode(page, 'title');
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
  expect(await after()).toEqual(want);
  await closeCard(page);
  await dock(page, 'journal');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen .glanceCard')).toContainText('Take the sealed letter to Elder Maren in Stonebridge. Marked on the map: Stonebridge.');
});

test('P17-06: the Farmhand: two neighbours beside you, thanked by name, nobody to hire; the result after the driver', async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, 'farmhand', 'vessaro');
  const names = await company(page);
  expect(names).toHaveLength(2);
  expect(await game(page, (CL) => CL.game.town.company.map((n) => n.name))).toEqual(names);
  await waitMode(page, 'talk');
  await say(page, 'What happened to him?');
  await say(page, 'What can I do?');
  await expect(page.locator('#overlayText')).toContainText(`${names[0]} and ${names[1]}, thank you for standing up.`);
  await say(page, 'I’ll bring Matteo back.');
  await waitMode(page, 'town');
  await closeCard(page);
  await talkTo(page, 'opening_witness');
  await say(page, 'Show me the way, Nico.');
  await expect(page.locator('#message')).toHaveText('Nico joins you. Three at your back: ride for the drowned chapel.');
  await knowDrill(page);
  await waitMode(page, 'town');
  await expect(page.locator('#hudStepsBtn')).toContainText('First steps 5 of 8');
  expect(await game(page, (CL) => CL.game.town.npcs.some((n) => n.action === 'volunteer'))).toBe(false);
  // Test setup: the ride and the fight (the test above plays them); then the driver and the result.
  await game(page, (CL) => {
    CL.world.leaveSettlement();
    const at = CL.story.castOf(CL.campaign).hideout;
    Object.assign(CL.campaign.world, { x: at.x, y: at.y, location: null });
    CL.parties.open(CL.campaign.parties.find((p) => p.questTag === 'q0_robbers').id);
    CL.parties.attack();
  });
  await waitMode(page, 'battle');
  await game(page, (CL) => CL.debugTools.endBattleNow(true));
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Matteo the carter');
  await hearDriver(page, 'Vessara');
  await expect(page.locator('#overlayTitle')).toHaveText('VICTORY');
  await press(page, '#primaryBtn');
  await waitMode(page, 'map');
});
