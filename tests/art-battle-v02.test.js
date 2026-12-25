// P14-03 (D-P14b): the painted figure in battle. Every unit is drawn painted by Settings → Art (the hero,
// soldiers on foot and mounted, archers, lords, tournament fighters, the fallen), in its painted role; the
// style is in every baked frame's key, and the battle's frames keep their own cache pool. The render-only
// proof: the same seeded battle (a field fight, a siege, a tournament bout) ends the same, unit by unit,
// undrawn, drawn painted and drawn original.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function fakeCtx(calls = { fill: 0, drawImage: 0 }) {
  const grad = { addColorStop() {} };
  const target = { calls, canvas: { width: 960, height: 540 }, fill: () => calls.fill++, drawImage: () => calls.drawImage++, createRadialGradient: () => grad, createLinearGradient: () => grad, measureText: (t) => ({ width: String(t).length * 6 }) };
  return new Proxy(target, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: (o, k, v) => {
      o[k] = v;
      return true;
    },
  });
}

/** A seeded game whose art can bake, and whose renderer's two helpers the battle art reads are there. */
function game(seed, figures) {
  const loaded = loadGame({ seed });
  const { CL, sandbox } = loaded;
  const baked = [];
  sandbox.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }) };
  CL.render = { ...(CL.render || {}), busyBattle: () => (CL.combat.BATTLE.activeCap ?? 0) > 80, bodyAlpha: () => 0.6, BUSY: { hurt: 0.5 } };
  CL.settings.set('artFigures', figures || 'painted'); // every run sets it (setting it applies the device's settings)
  const cached = CL.gfx.cached;
  CL.gfx.cached = (key, ...rest) => {
    baked.push(key);
    return cached(key, ...rest);
  };
  return { CL, baked };
}

const band = (n, troop) => ({ id: 'band', name: 'Band', map: 'open_country', waves: [{ [troop]: n }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });

/** Play a battle to its end (or 120 s), drawing each frame when `figures` is set; its outcome, unit by unit. */
function fight(kind, figures) {
  const { CL, baked } = game(11, figures);
  CL.combat.setActiveCap(kind === 'field' ? 150 : 40);
  const c = CL.campaign;
  c.roster = [];
  for (const id of ['footman', 'hunter', 'rider', 'guard', 'longbowman', 'spearman', 'footman', 'rider']) CL.save.addSoldier(c, id);
  if (kind === 'field') CL.combat.startBattle({ ...band(9, 'reaver'), mapDef: CL.arena.build(CL.content.get('battle_maps', 'open_country'), 40) });
  else if (kind === 'siege') CL.combat.startBattle(CL.assault.practice(30, 'attack'));
  else CL.combat.startBattle({ id: 'bout', name: 'Bout', map: 'tourney_lists', waves: [{ mercenary: 1 }], practice: [], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
  const g = CL.game;
  Object.assign(g, { hold: {}, joystick: { x: 0, y: 0 } });
  for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = 'charge';
  const ctx = fakeCtx();
  const view = { x: 0, y: 0, w: g.battleMap?.width || 960, h: g.battleMap?.height || 540 };
  let t = 0;
  while (g.mode === 'battle' && t < 120) {
    // The hero presses the attack, so they fight and fall like anyone else.
    g.hold = { Space: t % 1 < 0.5 };
    CL.combat.update(0.05);
    if (figures && g.mode === 'battle') CL.gfx.battle.draw(ctx, g, view, 1.5);
    t += 0.05;
  }
  const units = [g.hero, ...g.allies, ...g.enemies].filter(Boolean).map((u) => [u.id, u.troop || u.role, u.alive, Math.round(u.hp * 100), Math.round(u.x * 100), Math.round(u.y * 100)]);
  return { outcome: { mode: g.mode, win: g.result?.win ?? null, t: Math.round(t * 20), units, timing: JSON.stringify(CL.report?.timing?.(g, true) ?? null) }, baked, ctx };
}

for (const kind of ['field', 'siege', 'bout']) {
  test(`render-only: a ${kind} ends the same undrawn, drawn painted and drawn original`, () => {
    const none = fight(kind, null);
    const painted = fight(kind, 'painted');
    const original = fight(kind, 'original');
    assert.ok(none.outcome.units.length > 1, `${kind}: units fought`);
    assert.deepEqual(painted.outcome, none.outcome, `${kind}: painted drawing changes nothing`);
    assert.deepEqual(original.outcome, none.outcome, `${kind}: original drawing changes nothing`);
    // Each style bakes under its own key; the battle's frames in their own pool.
    const frames = (r) => r.baked.filter((k) => k.startsWith('u:') || k.startsWith('f:'));
    assert.ok(frames(painted).length > 0 && frames(painted).every((k) => /^[uf]:v02\|/.test(k)), `${kind}: painted frames keyed v02`);
    assert.ok(frames(original).length > 0 && frames(original).every((k) => /^[uf]:o\|/.test(k)), `${kind}: original frames keyed o`);
  });
}

test('every unit is drawn painted, in its painted role: the hero, soldiers, riders, archers, lords, fighters', () => {
  const { CL } = game(3, 'painted');
  const c = CL.campaign;
  c.roster = [];
  for (const id of ['footman', 'hunter', 'rider', 'levy']) CL.save.addSoldier(c, id);
  CL.combat.startBattle(band(4, 'looter'));
  const g = CL.game;
  g.enemies[0].named = true; // a lord in person
  const seen = new Map();
  const figure = CL.gfx.fig.figure;
  CL.gfx.fig.figure = (ctx, x, y, L, P) => {
    seen.set(L, P);
    return figure(ctx, x, y, L, P);
  };
  CL.gfx.battle.draw(fakeCtx(), g, { x: 0, y: 0, w: 4000, h: 3000 }, 1.5);
  CL.gfx.fig.figure = figure;
  const poses = [...seen.values()];
  assert.ok(poses.length >= 9 && poses.every((P) => P.art === 'v02'), `every figure painted (D-P14b): ${JSON.stringify(poses.map((P) => [P.art, P.role, P.mounted]))}`);
  const roles = new Set(poses.map((P) => P.role));
  for (const r of ['hero', 'guard', 'sergeant', 'local']) assert.ok(roles.has(r), `a ${r}`);
  assert.ok(poses.some((P) => P.mounted && P.art === 'v02'), 'a rider, painted');
  // Original when chosen: no figure painted.
  CL.settings.set('artFigures', 'original');
  seen.clear();
  CL.gfx.fig.figure = (ctx, x, y, L, P) => {
    seen.set(L, P);
    return figure(ctx, x, y, L, P);
  };
  CL.gfx.battle.draw(fakeCtx(), g, { x: 0, y: 0, w: 4000, h: 3000 }, 1.5);
  CL.gfx.fig.figure = figure;
  assert.ok(seen.size >= 9 && [...seen.values()].every((P) => !P.art), 'original when chosen');
});

test('the battle keeps its own cache pool: a town draw never trims its frames', () => {
  const { CL, sandbox } = loadGame();
  sandbox.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }) };
  const G = CL.gfx;
  for (let i = 0; i < 1200; i++) G.cached(`u:test${i}`, 1, 4, 4, 0, 0, () => {}, 3000, 'battle');
  for (let i = 0; i < 500; i++) G.cached(`tree:${i}`, 1, 4, 4, 0, 0, () => {}, 400);
  const s = G.cacheStats();
  assert.equal(s.pools.battle, 1200, 'the battle keeps its 1,200 frames');
  assert.equal(s.pools.shared, 400, 'the shared pool keeps its own limit');
  assert.equal(s.entries, 1600);
  G.dropCaches();
  assert.equal(G.cacheStats().entries, 0, 'dropping clears every pool');
});
