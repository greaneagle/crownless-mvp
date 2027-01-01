// P17-08: the drill on the green, by real input on a desktop and a phone: the witness asks, each task waits
// for its action and its card names this device's control, and it ends back on the green with nothing spent.
// Then the first fight's second step. The rules without a browser: tests/drill.test.js.
const { test, expect, open, waitMode, inVillage, game, press, hold, touch, newGame, say, pressAt } = require('./helpers');

/** On the green with three at your back (test setup: opening-play.spec.js plays the way there). */
async function onGreen(page) {
  await open(page);
  await newGame(page, { opening: true });
  await game(page, (CL) => {
    const c = CL.campaign;
    c.story.quests = {};
    c.story.guide.level = 'full'; // P17-09: the plain start has none
    c.roster = [];
    CL.story.start(c, 'q0');
    CL.story.lessonDone(c, 'ask');
    const w = CL.content.table('dialogue').opening_witness.nodes.meet.options[0];
    CL.story.setStage(c, 'q0', 'q0_witness');
    CL.story.apply(w.do, c, { quest: 'q0' });
    CL.town.enterPlace(c.story.cast.start);
    while (CL.story.enlist(c));
  });
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('I will show you how a fight goes.');
}
const task = (page) => game(page, (CL) => CL.drill.task());
const until = (page, k) => page.waitForFunction((k) => window.Crownless.tips.prompted() === k, k, { timeout: 20_000 });

/** Walk for `ms` toward (dx, dy): a key held, or a finger on the stick. */
async function walk(page, dx, dy, ms) {
  const d = Math.hypot(dx, dy) || 1;
  if (page.crownlessTouch) {
    const joy = await page.locator('#joystick').boundingBox();
    const [cx, cy] = [joy.x + joy.width / 2, joy.y + joy.height / 2];
    const t = await touch(page);
    await t.down([{ id: 1, x: cx, y: cy }]);
    await t.move([{ id: 1, x: cx + (dx / d) * joy.width * 0.4, y: cy + (dy / d) * joy.height * 0.4 }]);
    await page.waitForTimeout(ms);
    await t.up();
    return;
  }
  const keys = [dx > 8 ? 'KeyD' : dx < -8 ? 'KeyA' : null, dy > 8 ? 'KeyS' : dy < -8 ? 'KeyW' : null].filter(Boolean);
  for (const k of keys) await page.keyboard.down(k);
  await page.waitForTimeout(ms);
  for (const k of keys) await page.keyboard.up(k);
}
/** Up to the post, by steps. */
async function toPost(page) {
  for (let i = 0; i < 40; i++) {
    const [dx, dy, on] = await game(page, (CL) => {
      const { hero, drill } = CL.game;
      return drill ? [drill.post.x - hero.x, drill.post.y - hero.y, CL.drill.task()] : [0, 0, null];
    });
    if (on !== 'walk') return;
    await walk(page, dx, dy, 160);
  }
  throw new Error('the post was not reached');
}

test('P17-08: the drill by real input: every task waits, is done, and nothing is spent', async ({ page }) => {
  test.setTimeout(90_000);
  const touchy = page.crownlessTouch;
  await onGreen(page);
  const spent = () => game(page, (CL) => JSON.stringify([CL.campaign.gold, CL.campaign.day, CL.campaign.character, CL.campaign.roster, CL.campaign.rng ?? null]));
  const before = await spent();
  await say(page, 'Show me.');
  await waitMode(page, 'battle');
  // Its card stays until it is done, clear of the way out.
  await expect(page.locator('#tipText')).toHaveText(touchy ? 'Walk to the post: tap it, or use the stick on the left.' : 'Walk to the post: click it, or use W A S D or the arrow keys.');
  await expect(page.locator('#leavePracticeBtn')).toHaveText('I know this');
  await page.waitForTimeout(2500);
  expect(await task(page)).toBe('walk');
  await toPost(page);
  await until(page, 'strike');
  for (let i = 0; i < 30 && (await task(page)) === 'strike'; i++) {
    // Past it (a key held a little long)? Turn to it by a step, as a player would.
    const [dx, dy, faces] = await game(page, (CL) => {
      const { hero, drill } = CL.game;
      return drill ? [drill.post.x - hero.x, drill.post.y - hero.y, CL.units.inArc(hero, drill.post, CL.units.ARC.attack)] : [0, 0, true];
    });
    if (!faces) await walk(page, Math.abs(dx) > Math.abs(dy) ? dx * 10 : 0, Math.abs(dx) > Math.abs(dy) ? 0 : dy * 10, 60);
    if (touchy) await press(page, '#attackBtn');
    else await page.keyboard.press('Space');
    await page.waitForTimeout(350);
  }
  // The guard: held while the witness swings slowly.
  await until(page, 'guard');
  const raise = async (during) => {
    if (touchy) return hold(page, '#blockBtn', during);
    await page.keyboard.down('ShiftLeft');
    await during();
    await page.keyboard.up('ShiftLeft');
  };
  await raise(() => page.waitForFunction(() => window.Crownless.drill.task() !== 'guard', null, { timeout: 20_000 }));
  // The parry: down, and up again just as the blow comes.
  await until(page, 'parry');
  await page.waitForTimeout(500);
  const block = await page.locator('#blockBtn').boundingBox();
  const t = touchy ? await touch(page) : null;
  while ((await task(page)) === 'parry') {
    await page.waitForFunction(() => {
      const m = window.Crownless.game.drill?.master;
      if (window.Crownless.drill.task() !== 'parry') return true;
      return m?.swing && (window.Crownless.profile.timingOf(m).windup - m.swing.t) * m.swing.slow < 0.11 && m.swing.t < window.Crownless.profile.timingOf(m).windup;
    }, null, { timeout: 20_000 });
    if (touchy) await t.down([{ id: 1, x: block.x + block.width / 2, y: block.y + block.height / 2 }]);
    else await page.keyboard.down('ShiftLeft');
    await page.waitForTimeout(300);
    if (touchy) await t.up();
    else await page.keyboard.up('ShiftLeft');
  }
  // The orders.
  for (const [k, key, cmd] of [['call', 'KeyF', 'follow'], ['send', 'KeyC', 'charge']]) {
    await until(page, k);
    if (touchy) {
      if (await page.locator('#ordersPanel').isHidden()) await press(page, '#ordersBtn');
      await press(page, `#ordersPanel [data-order="${cmd}"]`);
      if (await page.locator('#closeOrders').isVisible()) await press(page, '#closeOrders');
    } else await page.keyboard.press(key);
  }
  await inVillage(page);
  await expect(page.locator('#message')).toContainText('The road to the old mill is waiting.');
  expect(await spent()).toBe(before);
  const done = await game(page, (CL) => CL.story.state(CL.campaign).guide.done);
  for (const k of ['move', 'attack', 'block', 'parry', 'order', 'drill']) expect(done).toContain(k);
  await expect(page.locator('#hudStepsBtn')).toContainText('Take the road out of Oakford');
});

/** The page's place for a spot on the field. */
const onPage = (page, dx, dy) => game(page, (CL, [dx, dy]) => {
  const { post } = CL.game.drill;
  const p = CL.camera.toScreen(CL.game, post.x + dx, post.y + dy);
  const r = document.querySelector('#game').getBoundingClientRect();
  return [r.left + (p.x * r.width) / CL.view.w, r.top + (p.y * r.height) / CL.view.h];
}, [dx, dy]);

test('P17-37: one tap or click walks to the post; a pinch or a drag does not; then a click strikes and a tap still walks', async ({ page }) => {
  await onGreen(page);
  await say(page, 'Show me.');
  await waitMode(page, 'battle');
  await until(page, 'walk');
  const where = () => game(page, (CL) => [CL.game.hero.x, CL.game.hero.y]);
  const from = await where();
  if (page.crownlessTouch) {
    const t = await touch(page);
    const [x, y] = await onPage(page, -60, 0);
    await t.down([{ id: 1, x, y }, { id: 2, x: x + 60, y }]);
    await t.move([{ id: 1, x: x - 15, y }, { id: 2, x: x + 75, y }]);
    await t.up();
    await t.down([{ id: 1, x, y }]);
    await t.move([{ id: 1, x: x + 40, y }]);
    await t.up();
    await page.waitForTimeout(300);
    expect(await where()).toEqual(from);
  }
  const at = await onPage(page, 0, -15);
  await pressAt(page, ...at);
  await page.waitForFunction(() => window.Crownless.game.drill.walkTo);
  await until(page, 'strike');
  const [x, y] = await onPage(page, -110, 30);
  await pressAt(page, x, y);
  if (page.crownlessTouch) {
    await page.waitForFunction(() => window.Crownless.game.hero.x < window.Crownless.game.drill.post.x - 90);
    await pressAt(page, ...at);
    await page.waitForFunction(() => !window.Crownless.game.drill.walkTo);
  } else expect(await game(page, (CL) => CL.game.drill.walkTo || null)).toBeNull();
  for (let i = 0; i < 12 && (await task(page)) === 'strike'; i++) {
    if (page.crownlessTouch) await press(page, '#attackBtn');
    else await pressAt(page, ...at);
    await page.waitForTimeout(500);
  }
  expect(await task(page)).not.toBe('strike');
  await press(page, '#leavePracticeBtn');
  await inVillage(page);
});

test('P17-08: Not now passes one task, I know this ends the drill; the first steps have it until then', async ({ page }) => {
  await onGreen(page);
  await game(page, (CL) => CL.town.backToPlace()); // test setup: the offer put off, as by a reload
  await waitMode(page, 'town');
  if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
  await press(page, '#hudStepsBtn');
  await press(page, page.locator('#openingDialog .stepWhere', { hasText: 'Learn to fight' }));
  await say(page, 'Show me.');
  await waitMode(page, 'battle');
  await press(page, '#tipOk'); // Not now
  await until(page, 'strike');
  await press(page, '#leavePracticeBtn');
  await inVillage(page);
  expect(await game(page, (CL) => [CL.drill.open(), CL.campaign.story.guide.done.includes('move')])).toEqual([false, false]);
});

test('P17-08: the first fight in two steps: your men wait at the second, and the order sends them', async ({ page }) => {
  await onGreen(page);
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.town.backToPlace();
    CL.world.leaveSettlement();
    const at = CL.story.castOf(c).hideout;
    Object.assign(c.world, { x: at.x, y: at.y, location: null });
    CL.parties.open(c.parties.find((x) => x.questTag === 'q0_robbers').id);
  });
  await waitMode(page, 'encounter');
  await press(page, page.locator('#encounterOptions button', { hasText: 'Go in' }));
  await waitMode(page, 'battle');
  expect(await game(page, (CL) => [CL.game.battleMap.id, CL.game.enemies.length])).toEqual(['yard_valedorn', 1]);
  await press(page, '#tipOk');
  await game(page, (CL) => CL.combat.hit(CL.game.enemies[0], 500, CL.game.hero)); // test setup: the first is beaten
  await page.waitForFunction(() => window.Crownless.game.waiting, null, { timeout: 15_000 });
  await expect(page.locator('#message')).toContainText('Your men wait for your order');
  if (page.crownlessTouch) {
    await press(page, '#ordersBtn');
    await press(page, '#ordersPanel [data-order="charge"]');
  } else await page.keyboard.press('KeyC');
  expect(await game(page, (CL) => [CL.game.waiting, Object.values(CL.game.orders).includes('charge')])).toEqual([null, true]);
});
