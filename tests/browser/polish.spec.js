// P17-26: what is said in a battle keeps clear of the small map, the division buttons and Orders; a division's
// whole name is read in Orders; your company stands beside a place, not on it.
const { test, expect, open, newGame, game, waitMode } = require('./helpers');

const boxes = (page) =>
  page.evaluate(() => {
    const CL = window.Crownless;
    const g = CL.game;
    const c = document.querySelector('#game').getBoundingClientRect();
    const k = c.height / CL.H;
    const of = (s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null;
    };
    const m = CL.tactics.minimapRect(g);
    const map = g.overview ? null : { l: c.left + m.x * k, t: c.top + m.y * k, r: c.left + (m.x + m.w) * k, b: c.top + (m.y + m.h) * k };
    return { said: of('#message'), map, orders: of('#ordersPanel'), hud: of('#topLeft'), buttons: of('#topRight'), stage: of('#stage') };
  });
const apart = (a, b) => !b || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1;

test('P17-26: a battle message is never over the small map, Orders or the panels; the names in Orders are whole', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    for (let i = 0; i < 15; i++) CL.save.addSoldier(CL.campaign, i % 3 ? 'footman' : 'hunter');
    CL.combat.startBattle({ name: 'Test', mapDef: CL.arena.forest(3), waves: [{ looter: 6 }], allies: 0 });
    for (const e of CL.game.enemies) Object.assign(e, { hp: 1e6, damage: 0 });
    CL.game.allies.forEach((a, i) => {
      a.div = ['infantry', 'archer', 'infantry2', 'archer2'][i % 4];
    });
  });
  await waitMode(page, 'battle');
  const clear = async (what) => {
    for (const text of ['Interrupted!', 'Short: they were at the edge of your reach']) {
      await game(page, (CL, t) => CL.ui.message(t), text);
      const b = await boxes(page);
      for (const k of ['map', 'orders', 'hud', 'buttons']) expect(apart(b.said, b[k]), `${what}: "${text}" and the ${k}: ${JSON.stringify(b)}`).toBe(true);
      expect(b.said.l >= b.stage.l && b.said.r <= b.stage.r, what).toBe(true);
    }
  };
  await clear('the field');
  await page.locator('#ordersBtn').click();
  await expect(page.locator('#groupRow button')).toHaveCount(5);
  await clear('Orders open');
  const cut = () => page.evaluate(() => [...document.querySelectorAll('#groupRow button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
  await expect(page.locator('#groupRow button').last()).toHaveText('5 Second archers');
  expect(await cut()).toEqual([]);
  await game(page, (CL) => CL.tactics.overview(CL.game, true));
  await clear('the overview');
  expect(await cut()).toEqual([]);
});

test('P17-26: at every zoom your company stands clear of the place it is at', async ({ page }) => {
  await open(page);
  await newGame(page);
  const at = await game(page, (CL) => {
    const V = CL.mapView;
    const out = [];
    for (const id of ['stonebridge', 'oakford', 'greywall_fort']) {
      const s = CL.content.get('settlements', id);
      if (!s) continue;
      Object.assign(CL.campaign.world, { x: s.mapX, y: s.mapY, location: id });
      for (const zoom of [V.fitZoom(), 1, 1.6, 2.4, 4]) {
        Object.assign(V.state, { zoom, cx: s.mapX, cy: s.mapY });
        const me = CL.world.companyDrawPos();
        const body = { town: 36, fort: 24, village: 18 }[s.type] * CL.gfx.worldmap.scaleOf(s.type, zoom);
        out.push({ id, zoom, gap: V.toScreen(s.mapX, s.mapY)[0] - body - (me.x + 8 * CL.gfx.worldmap.scaleOf('company', zoom)) });
      }
    }
    return out;
  });
  expect(at.length).toBeGreaterThan(9);
  for (const a of at) expect(a.gap, `${a.id} at ${a.zoom}`).toBeGreaterThanOrEqual(0);
});
