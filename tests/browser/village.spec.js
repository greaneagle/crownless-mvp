// P17-05: a village to begin in, by real input: you stand on the green, walk to people by a tap or the
// keys, the gate holds you with the giver's words and the ways out, and the menu is a tap away.
const { test, expect, open, waitMode, inVillage, game, press, pressAt, canvasToPage, expectLayoutSound, say, knowDrill } = require('./helpers');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
async function begin(page, realm = 'valedorn', options = {}) {
  await open(page, options);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL, realm) => CL.ui.setCreator({ name: 'Ada', origin: 'traveller', realm, begin: 'full' }), realm);
  await press(page, '#primaryBtn');
  await inVillage(page);
}
/** Tap a point of the scene; true if the tap reaches the scene and not a control over it. */
async function tapScene(page, x, y) {
  const p = await canvasToPage(page, x, y);
  const top = await page.evaluate(([a, b]) => document.elementFromPoint(a, b)?.id, [p.x, p.y]);
  if (top !== 'game') return false;
  await pressAt(page, p.x, p.y);
  return true;
}
const personAt = (page, id) => game(page, (CL, id) => {
  const n = CL.game.town.npcs.find((x) => x.id === id || x.dialogue === id);
  return n && [n.x, n.y - 16];
}, id);
/** P17-06: the giver walks up and speaks; put off, the green is yours. */
async function putOff(page) {
  await waitMode(page, 'talk');
  await say(page, 'Goodbye');
  await waitMode(page, 'town');
  await expect(page.locator('#tipCard')).toBeVisible();
  await press(page, '#tipOk');
}
async function talkTo(page, id) {
  expect(await tapScene(page, ...(await personAt(page, id))), `${id} can be tapped`).toBe(true);
  await waitMode(page, 'talk');
}

test('P17-05: the opening on the green: the giver comes to you, the gate that holds you, the ask, the witness, two volunteers, and out', async ({ page }) => {
  await begin(page);
  await expect(page.locator('#townMenuBtn')).toHaveText('Village menu');
  await waitMode(page, 'talk'); // P17-06: Edda comes over by herself
  await expect(page.locator('#overlayTitle')).toHaveText('Goodwife Edda');
  await say(page, 'Goodbye');
  await waitMode(page, 'town');
  await expect(page.locator('#tipText')).toContainText('Edda needs help. Talk to her.');
  await expect(page.locator('#tipText')).toContainText(page.crownlessTouch ? 'Tap a person' : 'W A S D');
  // The gate: the giver's words first, then the ways out; Stay keeps everything.
  await press(page, '#tipOk');
  const gate = await game(page, (CL) => {
    const z = CL.game.town.hub.exitZone;
    return [z.x + z.w / 2, z.y + z.h / 2];
  });
  await tapScene(page, ...gate);
  await expect(page.locator('#openingWhy')).toHaveText('“Wait,” calls Edda. “Hear me first. Someone is missing.”');
  await expect(page.locator('#skipOpeningBtn')).toBeVisible();
  await press(page, '#openingBack');
  await expect(page.locator('#openingDialog')).toHaveCount(0);
  await expect(page.locator('#tipCard')).toBeVisible(); // the card again
  await press(page, '#tipOk');
  // The ask.
  await talkTo(page, 'opening_giver');
  for (const words of ['What happened', 'What can I do?', /^I’ll bring .+ back/]) await say(page, words);
  await waitMode(page, 'town');
  await expect(page.locator('#tipText')).toHaveText('Tam saw the robbers. Talk to him by the empty cart.');
  await press(page, '#tipOk');
  await talkTo(page, 'opening_witness');
  await say(page, 'Show me the way');
  await waitMode(page, 'town');
  await expect(page.locator('#tipText')).toHaveText('Enlist until you are three. Edda pays their fee; you pay their weekly wage.');
  for (const name of ['Rafe', 'Osbert']) {
    if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
    await talkTo(page, await game(page, (CL, name) => CL.game.town.npcs.find((n) => n.name === name).id, name));
    await press(page, page.locator('#talkOptions button', { hasText: `Enlist ${name}` }));
    if (name === 'Osbert') await knowDrill(page);
    await waitMode(page, 'town');
  }
  expect(await game(page, (CL) => CL.campaign.roster.map((s) => s.name))).toEqual(['Tam the cowherd', 'Rafe', 'Osbert']);
  await expect(page.locator('#hudStepsBtn')).toContainText('First steps 5 of 8');
  await tapScene(page, ...gate);
  await waitMode(page, 'map');
});

test('P17-05: every person on all six greens can be tapped where the game begins, at Larger text too', async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, 'valedorn', { settings: { textSize: 'larger' } });
  for (const realm of REALMS) {
    // Test setup: another kingdom's start, without the title and the creator again.
    await game(page, (CL, realm) => {
      CL.game.newGame = true;
      CL.character.begin({ name: 'Ada', gender: 'woman', origin: 'traveller', realm, guide: 'full' });
    }, realm);
    await inVillage(page);
    await putOff(page);
    await expect(page.locator('#tipCard')).toBeHidden();
    await expectLayoutSound(page, ['#townMenuBtn', '#partyBtn', '#journalBtn', '#settingsBtn', '#attackBtn'], { info: ['#topLeft'] });
    const people = await game(page, (CL) => {
      const hub = CL.game.town.hub;
      return [...CL.game.town.npcs.map((n) => [n.name, n.home.x, n.home.y]), ...hub.volunteers.map((n) => [n.name, n.x, n.y])];
    });
    expect(people.length).toBe(8);
    for (const [name, x, y] of people) {
      const p = await canvasToPage(page, x, y - 16);
      expect(await page.evaluate(([a, b]) => document.elementFromPoint(a, b)?.id, [p.x, p.y]), `${realm}: ${name}`).toBe('game');
    }
  }
});

test('P17-05: walking by keys or the stick, the menu a tap away, and back to the green', async ({ page }) => {
  await begin(page);
  await putOff(page);
  const at = () => game(page, (CL) => CL.game.town.hero.x);
  const x0 = await at();
  if (page.crownlessTouch) await tapScene(page, x0 - 90, 296);
  else await page.keyboard.down('ArrowLeft');
  await expect.poll(at).toBeLessThan(x0 - 40);
  if (!page.crownlessTouch) await page.keyboard.up('ArrowLeft');
  await press(page, '#townMenuBtn');
  await waitMode(page, 'settlement');
  await expect(page.locator('#overlayTitle')).toHaveText('OAKFORD');
  await expect(page.locator('#peopleHere button[data-cast="giver"]')).toBeVisible();
  await expect(page.locator('#secondaryBtn')).toHaveText('Walk the green');
  await press(page, '#secondaryBtn');
  await waitMode(page, 'town');
});
