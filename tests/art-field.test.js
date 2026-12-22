// P15-04 (D-P15g): the field in the town look. With Places → Weathered a field from the land is drawn by
// js/art/field.js (baked ground tiles and pieces in their own pools); with Original, by the battle kit.
// The render-only proof: a forest-edge, a river and a fort-side fight end the same, unit by unit,
// undrawn, drawn Weathered and drawn Original.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function fakeCtx(calls = { fill: 0, drawImage: 0, stroke: 0 }) {
  const grad = { addColorStop() {} };
  const target = { calls, canvas: { width: 960, height: 540 }, fill: () => calls.fill++, stroke: () => calls.stroke++, drawImage: () => calls.drawImage++, createRadialGradient: () => grad, createLinearGradient: () => grad, measureText: (t) => ({ width: String(t).length * 6 }), getTransform: () => ({ a: 1.5, b: 0 }) };
  return new Proxy(target, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: (o, k, v) => {
      o[k] = v;
      return true;
    },
  });
}

/** A seeded game whose art can bake; `setting` the Places choice (null: never drawn). */
function game(seed, setting) {
  const { CL, sandbox } = loadGame({ seed });
  const baked = [];
  sandbox.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }) };
  CL.render = { ...(CL.render || {}), busyBattle: () => false, bodyAlpha: () => 0.6, BUSY: { hurt: 0.5 } };
  CL.settings.set('artSetting', setting || 'weathered');
  const cached = CL.gfx.cached;
  CL.gfx.cached = (key, ...rest) => {
    baked.push(key);
    return cached(key, ...rest);
  };
  return { CL, baked };
}

const SPOTS = { edge: [88.6, 76, 0], river: [110.5, 95, 0], fort: [90, 80, -Math.PI / 2] };

/** Play a fight on a field from the land to its end (or 90 s), drawing each frame when `setting` is set. */
function fight(spot, setting) {
  const { CL, baked } = game(21, setting);
  CL.combat.setActiveCap(40);
  const c = CL.campaign;
  c.roster = [];
  for (const id of ['footman', 'hunter', 'rider', 'guard', 'longbowman', 'spearman']) CL.save.addSoldier(c, id);
  const [x, y, f] = SPOTS[spot];
  const map = CL.arena.fromSite(CL.site.at(x, y, f), 9, 40);
  CL.combat.startBattle({ id: 'band', name: 'Band', mapDef: map, waves: [{ reaver: 8 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
  const g = CL.game;
  Object.assign(g, { hold: {}, joystick: { x: 0, y: 0 } });
  for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = 'charge';
  const ctx = fakeCtx();
  let t = 0;
  while (g.mode === 'battle' && t < 90) {
    g.hold = { Space: t % 1 < 0.5 };
    CL.combat.update(0.05);
    if (setting && g.mode === 'battle') CL.gfx.battle.draw(ctx, g, CL.camera.view(g), 1.5);
    t += 0.05;
  }
  const units = [g.hero, ...g.allies, ...g.enemies].filter(Boolean).map((u) => [u.id, u.troop || u.role, u.alive, Math.round(u.hp * 100), Math.round(u.x * 100), Math.round(u.y * 100)]);
  return { outcome: { mode: g.mode, win: g.result?.win ?? null, t: Math.round(t * 20), units }, baked, ctx, map };
}

for (const spot of Object.keys(SPOTS)) {
  test(`render-only: a ${spot} fight ends the same undrawn, drawn Weathered and drawn Original`, () => {
    const none = fight(spot, null);
    const weathered = fight(spot, 'weathered');
    const original = fight(spot, 'original');
    assert.ok(none.outcome.units.length > 1);
    assert.deepEqual(weathered.outcome, none.outcome, 'the town look changes nothing');
    assert.deepEqual(original.outcome, none.outcome, 'the kit changes nothing');
    assert.ok(weathered.baked.some((k) => k.startsWith('fp:')), 'Weathered: its pieces baked in the town look');
    assert.ok(!original.baked.some((k) => k.startsWith('fp:')), 'Original: the kit, nothing of the town look');
  });
}

test('the town look draws only fields from the land, and only with Weathered', () => {
  const { CL } = game(3, 'weathered');
  const land = CL.arena.fromSite(CL.site.at(88.6, 76, 0), 4, 40);
  assert.equal(CL.gfx.field.ours(land), true);
  assert.equal(CL.gfx.field.ours(CL.arena.mapFor('open_country')), false, 'the named fields keep the kit');
  CL.settings.set('artSetting', 'original');
  assert.equal(CL.gfx.field.ours(land), false);
});

test('every piece of a field from the land has a painter: trees, built pieces, the finds', () => {
  const { CL } = game(3, 'weathered');
  const looks = ['tree', 'pine', 'birch', 'bush', 'rock', 'curtain', 'townwall', 'gatehouse', 'tower', 'house', 'well', 'haystack', 'fence', 'cart', 'broken_cart', 'statue', 'shrine', 'standing_stone', 'cairn', 'ruin', 'parapet'];
  for (const look of looks) {
    const rect = ['curtain', 'townwall', 'gatehouse', 'house', 'fence', 'cart', 'broken_cart', 'shrine', 'ruin'].includes(look);
    const o = rect ? { shape: 'rect', x: 100, y: 100, w: 90, h: 40, look, culture: 'hrothmark', seed: 2 } : { shape: 'circle', x: 100, y: 100, r: 18, look, culture: 'vessaro', realm: 'valedorn', seed: 3 };
    const calls = { fill: 0, drawImage: 0, stroke: 0 };
    assert.equal(CL.gfx.field.paintPiece(fakeCtx(calls), o, 0), true, look);
    assert.ok(calls.fill + calls.stroke > 0, `${look} draws something`);
  }
  for (const f of Object.values(CL.arena.FIND_KINDS)) assert.ok(looks.includes(f.look), `the find ${f.look} has a painter`);
});

test('the ground: painted in view by default; with Debug → Tuning, baked in tiles once and drawn as seen', () => {
  const { CL } = game(5, 'weathered');
  const map = CL.arena.fromSite(CL.site.at(110.5, 95, 0), 6, 40);
  const before = JSON.stringify(map);
  const view = { x: 0, y: 0, w: 960, h: 540 };
  const painted = { fill: 0, drawImage: 0, stroke: 0 };
  CL.gfx.field.ground(fakeCtx(painted), map, view, 0, 1.5);
  assert.equal(CL.gfx.field.tilesBaked(), 0, 'nothing baked by default');
  assert.ok(painted.fill > 50, 'the ground painted');
  CL.tuning.set('field.bakeGround', true);
  const drawn = { fill: 0, drawImage: 0, stroke: 0 };
  CL.gfx.field.ground(fakeCtx(drawn), map, view, 0, 1.5);
  const first = CL.gfx.field.tilesBaked();
  assert.ok(first >= 4 && first <= 9, `the tiles in view (${first})`);
  assert.equal(drawn.drawImage, first, 'each drawn from its tile');
  CL.gfx.field.ground(fakeCtx(), map, view, 1, 1.5);
  assert.equal(CL.gfx.field.tilesBaked(), first, 'asked again: baked once');
  assert.equal(JSON.stringify(map), before, 'drawing changes no shape, place or rule');
});
