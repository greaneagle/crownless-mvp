// P17-24: your own keys, a press in place of a hold, the sides told apart by shape, and slower fights.
const { test, expect, open, newGame, game, press, toMap, waitMode, isTouch } = require('./helpers');

const shot = (page, name) => page.screenshot({ path: test.info().outputPath(`${name}.png`), scale: 'css' });

/** The names printed on the keys, as on a board from the United States, whatever board this computer has. */
const board = (page) => page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'keyboard', { get: () => undefined, configurable: true }));

/** Four of yours against three who stand far off, on a field three screens across. */
async function battle(page) {
  await game(page, (CL) => {
    const c = CL.campaign;
    for (let i = 0; i < 3; i++) CL.save.addSoldier(c, 'levy');
    CL.combat.startBattle({ id: 't', name: 'T', mapDef: CL.arena.forest(3), waves: [{ looter: 3 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    CL.game.godMode = true;
    for (const e of CL.game.enemies) Object.assign(e, { speed: 0, reach: 0, aiTimer: 999, attackCooldown: 999, x: e.x + 1500 });
  });
  await waitMode(page, 'battle');
}

async function setKey(page, slot, code) {
  await press(page, `#keysList [data-slot="${slot}"]`);
  await expect(page.locator(`#keysList [data-slot="${slot}"]`)).toHaveText('Press a key');
  await page.keyboard.press(code);
}

test('keys are changed in Settings, a clash is said, and they are the ones that work and the ones named', async ({ page }) => {
  await board(page);
  await open(page);
  await newGame(page);
  await battle(page);
  await press(page, '#settingsBtn');
  await press(page, '#keysBox summary');
  await setKey(page, 'charge.0', 'KeyG');
  await expect(page.locator('#keysSaid')).toHaveText('“Charge” is G now.');
  await setKey(page, 'follow.0', 'KeyH');
  await expect(page.locator('#keysSaid')).toContainText('It was the key for “Hold”, which has none now.');
  await expect(page.locator('.keyRow.none')).toHaveText(/^Hold \(no key\)/);
  await expect(page.locator('#keysSaid')).toBeInViewport({ ratio: 0.9 });
  await shot(page, 'keys');
  await setKey(page, 'up.0', 'KeyI');
  await setKey(page, 'orders.0', 'KeyU');
  await setKey(page, 'attack.0', 'Escape'); // keeps the old one, and Settings stays open
  await expect(page.locator('#keysList [data-slot="attack.0"]')).toHaveText('Space');
  await expect(page.locator('#settingsPanel')).toBeVisible();
  await press(page, '#closeSettings');

  const order = () => game(page, (CL) => CL.game.orders[CL.game.group]);
  await page.keyboard.press('KeyG');
  expect(await order()).toBe('charge');
  await page.keyboard.press('KeyC');
  expect(await order()).toBe('charge');
  await page.keyboard.press('KeyH');
  expect(await order()).toBe('follow');
  const y = () => game(page, (CL) => CL.game.hero.y);
  const from = await y();
  await page.keyboard.down('KeyW');
  expect(await game(page, (CL) => Object.values(CL.game.hold).some(Boolean))).toBe(false);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyI');
  await expect.poll(y).toBeLessThan(from - 5);
  await page.keyboard.up('KeyI');
  expect(await game(page, (CL) => Object.values(CL.game.hold).some(Boolean))).toBe(false);
  await expect(page.locator('#ordersBtn')).toHaveAttribute('data-key', 'U');
  await page.keyboard.press('KeyU');
  await expect(page.locator('#ordersPanel')).toBeVisible();
  expect(await game(page, (CL) => CL.tips.say('{k:charge} {k:hold} {walkKeys}'))).toBe('G no key I A S D');

  // Kept on the device, and Reset puts all of them back.
  await page.reload();
  await page.waitForFunction(() => window.Crownless?.game?.mode === 'title');
  expect(await game(page, (CL) => CL.keys.of('charge'))).toBe('G');
  await press(page, '#titleSettingsBtn');
  await press(page, '#keysBox summary');
  await press(page, '#keysReset');
  expect(await game(page, (CL) => [CL.keys.of('charge'), CL.keys.of('hold'), CL.settings.get('keys')])).toEqual(['C', 'H', {}]);
});

test('every key can be moved, and does its work from its new place', async ({ page }) => {
  test.skip(isTouch(page), 'the same code on both; a keyboard is the desktop’s');
  await board(page);
  await open(page);
  await newGame(page);
  const move = (id) => game(page, (CL, id) => {
    CL.keys.reset();
    CL.keys.assign(id, 0, 'KeyP');
  }, id);
  const key = async (id) => {
    await move(id);
    await page.keyboard.press('KeyP');
  };
  const mode = () => game(page, (CL) => CL.game.mode);
  for (const [id, m] of [['company', 'company'], ['hero', 'hero'], ['journal', 'journal'], ['town', 'settlement'], ['road', 'map']]) {
    await key(id);
    await expect.poll(mode, { message: id }).toBe(m);
  }
  const zoom = () => game(page, (CL) => CL.mapView.state.zoom);
  for (const id of ['zoomIn', 'zoomOut']) {
    const z = await zoom();
    await key(id);
    await expect.poll(zoom, { message: id })[id === 'zoomIn' ? 'toBeGreaterThan' : 'toBeLessThan'](z);
  }
  for (const [id, code] of [['panUp', 'ArrowUp'], ['panLeft', 'ArrowLeft'], ['panDown', 'ArrowDown'], ['panRight', 'ArrowRight']]) {
    await move(id);
    await page.keyboard.down('KeyP');
    expect(await game(page, (CL, code) => CL.game.hold[code], code), id).toBe(true);
    await page.keyboard.up('KeyP');
    expect(await game(page, (CL, code) => CL.game.hold[code], code), id).toBe(false);
  }
  await game(page, (CL) => CL.mapView.release());
  await key('centre');
  expect(await game(page, (CL) => CL.mapView.state.following)).toBe(true);
  await key('wait');
  await expect.poll(mode).toBe('wait');
  await press(page, '#secondaryBtn');
  await waitMode(page, 'map');
  // What it calls, where the call itself has its own specs.
  await game(page, (CL) => {
    window.did = [];
    for (const [o, f] of [[CL.world, 'toggleHide'], [CL.morale, 'rally'], [CL.gear, 'switchWeapon'], [CL.combat, 'dismount'], [CL.camera, 'toggleZoom'], [CL.town, 'interact']]) o[f] = () => window.did.push(f);
  });
  const did = () => page.evaluate(() => window.did.splice(0));
  await key('hide');
  expect(await did()).toEqual(['toggleHide']);
  await battle(page);
  for (const [id, f] of [['rally', 'rally'], ['switch', 'switchWeapon'], ['dismount', 'dismount'], ['battleZoom', 'toggleZoom']]) {
    await key(id);
    expect(await did(), id).toEqual([f]);
  }
  for (const id of ['archer', 'cavalry', 'infantry2', 'archer2', 'cavalry2', 'infantry']) {
    await key(id);
    expect(await game(page, (CL) => CL.game.group), id).toBe(id);
  }
  for (const id of ['charge', 'hold', 'follow']) {
    await key(id);
    expect(await game(page, (CL) => CL.game.orders.infantry), id).toBe(id);
  }
  for (const [id, code] of [['up', 'KeyW'], ['left', 'KeyA'], ['down', 'KeyS'], ['right', 'KeyD'], ['attack', 'Space'], ['block', 'ShiftLeft']]) {
    await move(id);
    await page.keyboard.down('KeyP');
    expect(await game(page, (CL, code) => CL.game.hold[code], code), id).toBe(true);
    await page.keyboard.up('KeyP');
  }
  await key('orders');
  await expect(page.locator('#ordersPanel')).toBeVisible();
  const whole = () => game(page, (CL) => CL.game.overview);
  await key('overview');
  expect(await whole()).toBe(true);
  await page.keyboard.press('KeyP');
  expect(await whole()).toBe(false);
  await move('look');
  await page.keyboard.down('KeyP');
  expect(await whole()).toBe(true);
  await page.keyboard.up('KeyP');
  expect(await whole()).toBe(false);
  await game(page, (CL) => CL.party.endBattle(false));
  await game(page, (CL) => CL.town.enter(CL.campaign.world.location || Object.keys(CL.content.table('town_hubs'))[0]));
  await waitMode(page, 'town');
  await key('talk');
  expect(await did()).toEqual(['interact']);
});

test('Block with a press: up until the next press, or until you strike; a pause lets go', async ({ page }) => {
  await open(page, { settings: { blockPress: true } });
  await newGame(page);
  await battle(page);
  const guard = () => game(page, (CL) => Boolean(CL.game.blockHeld));
  const block = page.locator('#blockBtn');
  await game(page, (CL) => (CL.game.hero.canBlock = true));
  await press(page, block);
  expect(await guard()).toBe(true);
  await expect(block).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(200);
  expect(await guard()).toBe(true);
  await shot(page, 'guard-up');
  await press(page, block);
  expect(await guard()).toBe(false);
  await press(page, block);
  await press(page, '#attackBtn');
  expect(await guard()).toBe(false);
  await expect.poll(() => game(page, (CL) => Boolean(CL.game.hero.swing) || CL.game.hero.attackCooldown > 0)).toBe(true);
  if (!isTouch(page)) {
    await page.keyboard.press('ShiftLeft');
    expect(await guard()).toBe(true);
    await page.locator('#game').click({ button: 'right', position: { x: 500, y: 300 } });
    expect(await guard()).toBe(false);
  }
  await press(page, block);
  await press(page, '#pauseBtn');
  expect(await guard()).toBe(false);
  await expect(block).toHaveAttribute('aria-pressed', 'false');
});

test('a bow drawn with a press: it stays drawn, and the next press looses', async ({ page }) => {
  await open(page, { settings: { drawPress: true } });
  await newGame(page);
  const bow = await game(page, (CL) => Object.values(CL.content.table('items')).find((i) => i.slot === 'weapon' && /bow/.test(i.id) && !/cross|arbalest/.test(i.id)).id);
  await game(page, (CL, bow) => (CL.campaign.equipment.weapon = bow), bow);
  await battle(page);
  expect(await game(page, (CL) => Boolean(CL.game.hero.ranged))).toBe(true);
  const now = () => game(page, (CL) => ({ held: CL.game.attackHeld, full: CL.game.hero.drawT >= CL.game.hero.ranged.draw - 1e-6, flew: CL.game.arrows.some((a) => a.source === CL.game.hero) || (CL.game.shots || 0) > 0 }));
  await press(page, '#attackBtn');
  await expect.poll(async () => (await now()).full).toBe(true);
  expect(await now()).toMatchObject({ held: true, flew: false });
  await press(page, '#attackBtn');
  await expect.poll(async () => (await now()).flew).toBe(true);
  expect((await now()).held).toBe(false);
});

test('slower fights: three quarters of the time, and nothing where it is off', async ({ page }) => {
  await open(page);
  await newGame(page);
  await battle(page);
  // The clock is the test's own: the same frames each time.
  const took = async () => {
    await game(page, (CL) => {
      const { update } = CL.combat;
      window.asked = [];
      CL.combat.update = (dt) => {
        window.asked.push(dt);
        update(dt);
      };
      const { pace } = CL.tips;
      window.back = () => Object.assign(CL.combat, { update }) && Object.assign(CL.tips, { pace });
      window.given = [];
      CL.tips.pace = (dt, g) => {
        const t = pace(dt, g);
        window.given.push(t);
        return t;
      };
    });
    await page.waitForFunction(() => window.asked.length > 10);
    return page.evaluate(() => {
      window.back();
      return window.asked.slice(0, 10).map((x, i) => Math.round((x / window.given[i]) * 1000) / 1000);
    });
  };
  expect(new Set(await took())).toEqual(new Set([1]));
  await press(page, '#settingsBtn');
  await page.locator('#setBattleSpeed').selectOption('slow');
  await press(page, '#closeSettings');
  expect(new Set(await took())).toEqual(new Set([0.75]));
});

test('the sides differ without their colours: the small map, the whole field, under the feet', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  for (const colours of ['classic', 'blueorange']) {
    await game(page, (CL, colours) => CL.settings.set('colours', colours), colours);
    await battle(page);
    await game(page, (CL) => {
      const g = CL.game;
      for (const [i, e] of g.enemies.entries()) Object.assign(e, { x: g.hero.x + 90, y: g.hero.y - 60 + i * 60, seen: true });
      Object.assign(g.allies[0], { outside: true, x: g.hero.x - 60, y: g.hero.y - 40 });
    });
    await page.waitForTimeout(400);
    await game(page, (CL) => (CL.game.messageUntil = 0));
    for (const grey of [false, true]) {
      await page.addStyleTag({ content: `#stage{filter:${grey ? 'grayscale(1)' : 'none'}!important}` });
      await shot(page, `${colours}-${grey ? 'grey' : 'colour'}`);
      await game(page, (CL) => CL.tactics.overview(CL.game, true));
      await page.waitForTimeout(150);
      await shot(page, `${colours}-${grey ? 'grey' : 'colour'}-field`);
      await game(page, (CL) => CL.tactics.overview(CL.game, false));
    }
    await game(page, (CL) => {
      CL.party.endBattle(false);
      CL.ui.changeMode('map');
    });
  }
  const shapes = await game(page, (CL) => ['friend', 'ally', 'foe', 'hero'].map((who) => {
    const c = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d');
    CL.gfx.sides.path(c, who, 12, 12, 6);
    c.fill();
    return [...c.getImageData(0, 0, 24, 24).data].filter((_, i) => i % 4 === 3);
  }));
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) expect(shapes[a].filter((v, i) => Math.abs(v - shapes[b][i]) > 128).length, `${a} and ${b}`).toBeGreaterThan(12);
});
