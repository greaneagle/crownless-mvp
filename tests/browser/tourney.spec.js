// P7-09: a tournament bout, by real input at desktop and phone size (a touch tap on the phone): enter
// the lists at Stonebridge, fight the first bout with the ATTACK button (no orders in a duel), and come
// back to the town with the bracket moved on. (The rules, anti-farm and gear safety are in
// tests/tourney.test.js.)
const { test, expect, open, waitMode, game, press, newGame, isTouch, hold, pressTown, openTownPanel } = require('./helpers');

test('Tournament: enter the lists, win a bout with ATTACK, and the bracket moves on', async ({ page }) => {
  await open(page);
  await newGame(page);
  // Test setup: the company in Stonebridge with crowns, and a tournament called there today.
  await game(page, (CL) => {
    const c = CL.campaign;
    const s = CL.content.get('settlements', 'stonebridge');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'stonebridge' });
    c.gold = 300;
    c.tourney.hosts.stonebridge.next = c.day;
    CL.tourney.tick(c);
    CL.tourney.openAt(c, 'stonebridge').format = 'lists'; // P11-19: the standard lists (the tradition rolls one)
    CL.ui.refreshRoster();
  });
  const card = page.locator('#tourneyHere .tourney');
  await openTownPanel(page, 'events');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toContainText(/^The standard lists at Stonebridge · entries close day \d+/);
  await expect(card).toContainText('Champion: 150 crowns and 5 renown');
  const box = await card.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  await pressTown(page, '#tourneyEnter');
  await expect(card).toHaveAttribute('data-tourney', 'bracket');
  await expect(card).toContainText('The loaner kit is provided (Arming Sword, Kite Shield); your own stays in your pack.');
  const own = await game(page, (CL) => JSON.stringify(CL.campaign.equipment));
  await pressTown(page, '#tourneyFight');
  await waitMode(page, 'battle');
  await expect(page.locator('#attackBtn')).toBeVisible();
  await expect(page.locator('#ordersBtn')).toBeHidden();
  // Test setup: a weary first opponent, brought close, so a few blows decide it. P10-00: too weary to
  // raise a shield (a guarded blow does nothing, and the bout was sometimes lost: "BOUT LOST").
  await game(page, (CL) => {
    CL.groups.shouldGuard = () => false;
    const [e] = CL.game.enemies;
    const h = CL.game.hero;
    Object.assign(e, { hp: 1, x: h.x + 34, y: h.y });
    h.face = 'right';
  });
  for (let i = 0; i < 30 && (await game(page, (CL) => CL.game.mode)) === 'battle'; i++) {
    await game(page, (CL) => Object.assign(CL.game.enemies[0], { x: CL.game.hero.x + 34, y: CL.game.hero.y }));
    // P10-00: the bout can end between the check above and this blow; the result screen then covers
    // ATTACK, so a blow that cannot land is skipped instead of waiting out the test.
    const attack = page.locator('#attackBtn');
    await (isTouch(page) ? attack.tap({ timeout: 2000 }) : attack.click({ timeout: 2000 })).catch(() => {});
    await page.waitForTimeout(250);
  }
  await waitMode(page, 'result');
  await expect(page.locator('#overlayTitle')).toHaveText('BOUT WON');
  await expect(page.locator('#result')).toContainText(/^You beat .+ in the first bout\. Next, the semi-final: /);
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await expect(card).toContainText(/the semi-final/);
  expect(await game(page, (CL) => ({ round: CL.campaign.tourney.bracket.round, gear: JSON.stringify(CL.campaign.equipment) }))).toEqual({ round: 1, gear: own });
});

/** P11-19: a tournament of this format open at this town, the company there with crowns. */
async function openFormat(page, sid, format) {
  await open(page, { settings: { tips: 'off' } });
  await newGame(page);
  await game(page, (CL, [sid, format]) => {
    const c = CL.campaign;
    const s = CL.content.get('settlements', sid);
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
    c.gold = 300;
    c.tourney.hosts[sid].next = c.day;
    CL.tourney.tick(c);
    CL.tourney.openAt(c, sid).format = format; // test setup: the format under test
    CL.town.enterPlace();
  }, [sid, format]);
  await waitMode(page, 'settlement');
  const card = page.locator('#tourneyHere .tourney');
  await openTownPanel(page, 'events');
  await card.scrollIntoViewIfNeeded();
  return card;
}

test('P11-19: own-arms duels: announced before the fee, fought in your own kit', async ({ page }) => {
  const card = await openFormat(page, 'eastwatch', 'own_arms');
  await expect(card).toHaveAttribute('data-format', 'own_arms');
  await expect(card).toContainText('Own-arms duels at Eastwatch');
  await expect(card).toContainText('each in their own arms and armour');
  await expect(card).toContainText('You fight in your own arms:');
  await expect(card).toContainText('The field is drawn to your level.'); // P12-22
  const gold = await game(page, (CL) => CL.campaign.gold);
  await pressTown(page, '#tourneyEnter');
  await expect(card).toHaveAttribute('data-tourney', 'bracket');
  expect(await game(page, (CL) => CL.campaign.gold)).toBeLessThan(gold);
  await pressTown(page, '#tourneyFight');
  await waitMode(page, 'battle');
  expect(await game(page, (CL) => CL.game.duel.kit.weapon === CL.campaign.equipment.weapon)).toBe(true);
  // Test setup: a weary first opponent close by, so a few blows decide it.
  await game(page, (CL) => {
    CL.groups.shouldGuard = () => false;
    Object.assign(CL.game.enemies[0], { hp: 1, x: CL.game.hero.x + 34, y: CL.game.hero.y });
    CL.game.hero.face = 'right';
  });
  for (let i = 0; i < 30 && (await game(page, (CL) => CL.game.mode)) === 'battle'; i++) {
    await game(page, (CL) => Object.assign(CL.game.enemies[0], { x: CL.game.hero.x + 34, y: CL.game.hero.y }));
    const attack = page.locator('#attackBtn');
    await (isTouch(page) ? attack.tap({ timeout: 2000 }) : attack.click({ timeout: 2000 })).catch(() => {});
    await page.waitForTimeout(250);
  }
  await waitMode(page, 'result');
  await expect(page.locator('#overlayTitle')).toHaveText('BOUT WON');
});

test('P11-19: the archery contest: no bow, no entry and no fee; with one, shoot the targets with ATTACK', async ({ page }) => {
  let card = await openFormat(page, 'harrowgate', 'archery');
  await expect(card).toContainText('The archery contest at Harrowgate');
  await expect(card).toContainText("You can't enter: The archery contest needs a bow or crossbow you can use.");
  await expect(page.locator('#tourneyEnter')).toBeDisabled();
  // Test setup: a shortbow in hand (the card follows the kit).
  await game(page, (CL) => {
    Object.assign(CL.campaign.equipment, { weapon: 'short_bow', weapon2: 'worn_sword', offhand: null });
    CL.ui.refreshRoster();
  });
  card = page.locator('#tourneyHere .tourney');
  await openTownPanel(page, 'events');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toContainText('A far target scores more.');
  await expect(card).toContainText('You fight in your own arms: Shortbow');
  await pressTown(page, '#tourneyEnter');
  await pressTown(page, '#tourneyFight');
  await waitMode(page, 'battle');
  await expect(page.locator('#message')).toContainText("points. Shoot from behind the mark.");
  // P17-26: the panel says the score, the arrows and the time, not health and a wave.
  await expect(page.locator('#hptext')).toHaveText(/^Your score: 0 · to beat: \d+$/);
  await expect(page.locator('#summaryText')).toHaveText(/^Arrows \d+ · \d+ s left$/);
  // Hold ATTACK to draw and let go (P11-07), a few times; the targets are scored, never felled.
  for (let i = 0; i < 4; i++) {
    await hold(page, '#attackBtn', () => page.waitForTimeout(700));
    await page.waitForTimeout(300);
  }
  await expect.poll(() => game(page, (CL) => CL.game.contest?.hits || 0), { timeout: 8000 }).toBeGreaterThan(0);
  expect(await game(page, (CL) => CL.game.enemies.every((t) => t.alive))).toBe(true);
  // Test setup: the round's time runs out.
  await game(page, (CL) => (CL.game.contest.until = 0.01));
  await waitMode(page, 'result');
  await expect(page.locator('#result')).toContainText(/^You scored \d+ \(\d+ hits?\); .+ scored \d+\./);
});

test('P13-13: the people of the lists: your rival on the board, then rival, lord and companion on the result screen', async ({ page }) => {
  const card = await openFormat(page, 'stonebridge', 'lists');
  // Test setup: Livia with the company, and a final against your rival, who is ahead.
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.retinue.join(c, 'livia');
    const o = CL.tourney.openAt(c, 'stonebridge');
    c.tourney.rival = { name: 'Osbert Pike', culture: 'valedorn', skill: 1, from: 'stonebridge', beatYou: 1, beaten: 0 };
    o.fighters[6] = { name: 'Osbert Pike', culture: 'valedorn', skill: 1.5, rival: true };
    for (let i = 3; i < 6; i++) o.fighters[i].skill = 1e-9;
  });
  await pressTown(page, '#tourneyEnter');
  for (let i = 0; i < 3; i++) {
    if (i === 2) {
      await openTownPanel(page, 'events');
      await card.scrollIntoViewIfNeeded();
      await expect(card).toContainText('Osbert Pike, your rival');
      await expect(card).toContainText('Osbert Pike: “I have beaten you before. I remember it fondly. Do you?”');
    }
    await pressTown(page, '#tourneyFight');
    await waitMode(page, 'battle');
    await game(page, (CL) => CL.debugTools.endBattleNow(true)); // test setup: the bout won
    await waitMode(page, 'result');
    await expect(page.locator('#result .listsWord')).toHaveCount(i === 2 ? 3 : 0);
    if (i === 2) {
      const words = page.locator('#result .listsWord');
      await expect(words.nth(0)).toHaveText('Osbert Pike: “Fine. Take the day. I will take the next one.”');
      await expect(words.nth(1)).toHaveText(/^(King|Lord|Lady) .+, from the stands: “.+”$/);
      await expect(words.nth(2)).toHaveText(/^Livia Corvo: “You won, and you still have all your fingers\..+”$/);
      await expect(page.locator('#message')).toHaveText(''); // said once: not behind the screen too
    }
    await press(page, '#primaryBtn');
    await waitMode(page, 'settlement');
  }
});
