// Flow 9: responsive layout at desktop size and on a landscape phone (812×375). On each key screen the
// controls are inside the viewport, don't overlap, and on touch are at least 44×44 CSS px
// (expectLayoutSound, which W-01 reuses at every text size) (W-00).
const { test, expect, open, waitMode, press, newGame, toMap, debug, expectLayoutSound, game, holdMessage } = require('./helpers');

const TOP_RIGHT_MAP = ['#waitBtn', '#partyBtn', '#journalBtn', '#settingsBtn'];
const BATTLE_CONTROLS = ['#joystick', '#mapBtn', '#ordersBtn', '#blockBtn', '#attackBtn', '#pauseBtn', '#settingsBtn'];

test('title screen', async ({ page }) => {
  await open(page);
  await expectLayoutSound(page, ['#primaryBtn', '#titleSavesBtn', '#titleHelpBtn', '#titleSettingsBtn']);
});

test('settlement menu', async ({ page }) => {
  await open(page);
  await newGame(page);
  // The menu scrolls inside itself on a phone: every button can be scrolled to and fits; the bottom row
  // (Leave, Walk the streets), shown together, doesn't overlap.
  await expectLayoutSound(page, ['#primaryBtn', '#secondaryBtn']);
  await expectLayoutSound(page, ['#recruitA', '#recruitB', '#buyFoodA', '#contractsBtn', '#accountsBtn', '#tradeBtn', '#restBtn', '#gearBtn', '#placeJournalBtn', '#savesBtn'], { scrolled: true });
});

test('world map, with the message line showing', async ({ page }) => {
  await open(page);
  await newGame(page);
  // An empty road: waiting passes real frame time, and a band that comes for the party meanwhile would
  // open an encounter over the map (it did, now and then).
  await debug(page, '[data-cheat="clearParties"]');
  await toMap(page);
  await press(page, '#speedBtn'); // "Map speed: …" on the message line (P10-01)
  await holdMessage(page);
  await expectLayoutSound(page, [...TOP_RIGHT_MAP, '#speedBtn', '#zoomOutBtn', '#zoomInBtn', '#centreBtn'], { info: ['#topLeft', '#message'] });
});

test('P12-22: the Journal opens with where you stand; a line that needs you is marked; the milestones fold', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    CL.campaign.food = 1; // test setup: a short larder
  });
  await press(page, '#placeJournalBtn');
  await waitMode(page, 'journal');
  const card = page.locator('#journalScreen > .glanceCard');
  await expect(page.locator('#journalScreen > :first-child')).toHaveClass(/glanceCard/);
  await expect(card.locator('h3')).toHaveText('Where you stand');
  await expect(card.locator('li[data-glance="hero"]')).toContainText(/^Day 1\. At [A-Z]/);
  await expect(card.locator('li[data-glance="money"]')).toContainText('crowns in your purse');
  await expect(card.locator('li[data-glance="food"]')).toHaveClass(/warn/);
  const box = await card.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  const marks = page.locator('#journalScreen .chronicleCard .milestones');
  await expect(marks.locator('summary')).toHaveText('Milestones (1)');
  await press(page, marks.locator('summary'));
  await expect(marks.locator('li')).toContainText('You took to the road');
});

test('Debug tuning fits and resets on the phone panel', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    document.querySelector('#stage').dataset.dev = 'on';
  });
  await press(page, '#cheatBtn');
  await expectLayoutSound(page, ['#tuningResetGroup', '#tuningResetAll'], { scrolled: true });
  const value = page.locator('#tuningValues input[type="number"]');
  await value.fill('14');
  await value.blur();
  await expect(value).toHaveValue('14');
  await press(page, '#tuningResetAll');
  await expect(value).toHaveValue('10');
});

test('battle on a large field', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await expectLayoutSound(page, BATTLE_CONTROLS, { info: ['#topLeft'] });
});

test('battle with the Orders panel open: its buttons, the close button and the controls stay clear', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await press(page, '#ordersBtn');
  await expectLayoutSound(page, [
    '#joystick',
    '#blockBtn',
    '#attackBtn',
    '#pauseBtn',
    '#settingsBtn',
    '#closeOrders',
    '#ordersPanel [data-group="infantry"]',
    '#ordersPanel [data-order="hold"]',
  ]);
});
