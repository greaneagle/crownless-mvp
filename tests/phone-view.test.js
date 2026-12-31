// P17-23: a phone held sideways shows more of the world. How wide, that taps and drawing agree there, and that no
// battle goes another way for it: the rules keep their own one-screen view.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { loadGame, mulberry } = require('./helpers/load');

const WIDTHS = [960, 1176, 1260];

test('P17-23: a wide phone shows more to the sides, up to 21:9; everything else one screen', () => {
  const root = { Crownless: { W: 960, H: 540, view: { w: 960, h: 540 } } };
  new Function('window', 'document', readFileSync(join(__dirname, '..', 'js', 'wide.js'), 'utf8'))(root, {});
  const { viewFor } = root.Crownless.wide;
  assert.equal(viewFor(663, 371), 960, '667×375');
  assert.equal(viewFor(808, 371), 1176, '812×375');
  assert.equal(viewFor(911, 408), 1206, '915×412');
  assert.equal(viewFor(1200, 400), 1260, 'no wider than 21:9');
  for (const [w, h] of [[1020, 764], [1276, 716], [1916, 900], [371, 808]]) assert.equal(viewFor(w, h), 960, `${w}×${h}`);
});

/** A battle by seed, the hero walking about; everything that matters of it after `seconds`. */
function fight(width, map, seconds) {
  const { CL } = loadGame({ random: mulberry(7), smallFights: map === 'forest_clearing' });
  CL.view.w = width;
  const c = CL.campaign;
  c.roster = [];
  for (const t of ['footman', 'footman', 'hunter', 'hunter', 'rider']) CL.save.addSoldier(c, t);
  CL.combat.startBattle({ id: 't', name: 't', map, waves: [{ looter: 5, reaver: 3 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  const g = CL.game;
  const seen = [];
  const shown = [];
  for (let i = 0; i < seconds * 30 && g.mode === 'battle'; i++) {
    g.joystick = { x: Math.cos(i / 40), y: Math.sin(i / 55) };
    if (i % 45 === 0) CL.combat.queueAttack();
    CL.combat.update(1 / 30);
    const v = CL.camera.view(g);
    shown.push(v);
    const { w, h } = CL.camera.worldSize(g.battleMap);
    assert.ok(v.x >= -1e-6 && v.y >= -1e-6 && v.x + v.w <= w + 1e-6 && v.y + v.h <= h + 1e-6, 'the view stays on the field');
    if (i % 30 === 0) seen.push([...g.enemies, ...g.allies, g.hero].map((u) => [u.x, u.y, u.hp, Boolean(u.seen), u.alive]), [g.camera.x, g.camera.y]);
  }
  return { CL, g, trace: JSON.stringify([g.t, g.mode, seen]), v: shown[0] };
}

for (const map of ['open_country', 'forest_clearing']) {
  test(`P17-23: the same battle on ${map}, blow for blow, at every width`, () => {
    const [one, ...wide] = WIDTHS.map((w) => fight(w, map, 40));
    assert.ok(one.trace.length > 1000);
    for (const f of wide) assert.equal(f.trace, one.trace);
    assert.ok(map === 'open_country' ? wide[0].v.w > one.v.w + 1 : Math.abs(wide[0].v.w - one.v.w) < 1e-6, 'a large field shows more; a small one is drawn closer');
    assert.equal(one.v.w, 960);
  });
}

test('P17-23: a tap is where it is drawn, at every width and zoom', () => {
  for (const map of ['open_country', 'forest_clearing']) for (const width of WIDTHS) {
    const { CL, g } = fight(width, map, 1);
    for (const z of [0.75, 1, 1.5]) {
      CL.camera.setZoom(g, z);
      const v = CL.camera.view(g);
      const end = CL.camera.toWorld(g, CL.view.w, CL.view.h);
      assert.ok(Math.abs(end.x - v.x - v.w) < 1e-6 && Math.abs(end.y - v.y - v.h) < 1e-6);
      const s = CL.camera.toScreen(g, 700, 300);
      const w = CL.camera.toWorld(g, s.x, s.y);
      assert.ok(Math.abs(w.x - 700) < 1e-6 && Math.abs(w.y - 300) < 1e-6);
    }
  }
});
