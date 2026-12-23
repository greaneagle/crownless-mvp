// P16-00 (D-P16g): Debug → Performance (js/perf.js). The profiler costs nothing and keeps nothing when
// off; its marks balance; a whole suite run in Node (the main loop's calls, on a fake clock) puts the
// campaign, the game state, the battle size, Math.random, the settings and the map camera back exactly;
// the report has every field and its text one line a scene; five reports are kept, never in the save.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadGame } = require('./helpers/load');

/** A game on the map with a fake clock the frames advance (js/main.js's calls, without drawing). */
function setup(seed = 31) {
  const game = loadGame({ seed });
  const { CL, sandbox } = game;
  let clock = 1000;
  sandbox.performance = { now: () => clock };
  CL.ui.changeMode('map');
  /** One frame of js/main.js's loop. @param {number} dt */
  const frame = (dt = 1 / 30) => {
    clock += dt * 1000;
    const P = CL.perf;
    P.frameStart(dt);
    const t0 = clock;
    P.begin('sim');
    CL.combat.update(dt);
    CL.world.update(dt);
    CL.mapView.update(dt);
    CL.debugTools.stressFrame(dt);
    CL.town.update(dt);
    P.end('sim');
    clock += 2; // the simulation's time
    const t1 = clock;
    P.begin('draw');
    clock += 3; // the drawing's
    P.end('draw');
    P.frameEnd(dt, t1 - t0, clock - t1);
  };
  return { ...game, frame, tick: (ms) => (clock += ms) };
}

/** Run frames until the suite is over (or a frame limit). */
function finish(g, limit = 200000) {
  let n = 0;
  while (g.CL.perf.running() && n++ < limit) g.frame();
  assert.ok(!g.CL.perf.running(), 'the suite ended');
}

test('off, the profiler reads no clock and keeps nothing', () => {
  const { CL, sandbox } = loadGame({ seed: 1 });
  let reads = 0;
  sandbox.performance = { now: () => ++reads };
  const P = CL.perf;
  assert.equal(P.on, false);
  for (let i = 0; i < 1000; i++) {
    P.begin('battle.ai');
    P.count('heads');
    P.gauge('visible', 40);
    P.end('battle.ai');
    P.end('never opened');
  }
  assert.equal(reads, 0, 'no clock read while off');
  assert.equal(P.prof.unbalanced, 0, 'nothing counted while off');
  assert.equal(P.running(), false);
  // A frame of the main loop with no test running costs the same: no clock, no report.
  P.frameStart(1 / 60);
  P.frameEnd(1 / 60, 1, 1);
  assert.equal(reads, 0);
  assert.equal(P.last(), null);
});

test('a scene measures its stages, and the marks balance', () => {
  const g = setup(3);
  const { CL } = g;
  assert.equal(CL.perf.start('battle-open-40', { warm: 0.5, seconds: 1.5 }), true);
  finish(g);
  const rep = CL.perf.last();
  assert.equal(rep.unbalanced, 0, 'every begin has its end');
  assert.equal(rep.rows.length, 1);
  const r = rep.rows[0];
  assert.equal(r.id, 'battle-open-40');
  assert.equal(r.endedEarly, null);
  assert.ok(r.frames > 30, `frames measured: ${r.frames}`);
  // js/combat.js's marks, and the main loop's own: the simulation's unmarked rest is 'sim'.
  for (const k of ['battle.ai', 'battle.separate', 'battle.arrows', 'battle.morale', 'battle.hero', 'battle.groups', 'sim', 'draw']) assert.ok(k in r.stages, k);
  assert.ok(Math.abs(r.drawMs - 3) < 1e-9 && r.stages.draw === 3, 'draw time as the loop measured it');
  assert.equal(r.cap, 40);
  assert.equal(r.info.live > 0, true);
  assert.ok(r.top.length > 0 && r.top.every((x) => x.stage !== 'frame'));
});

test('a whole suite puts everything back exactly, every scene starting from the same campaign', () => {
  const g = setup(7);
  const { CL, storage } = g;
  CL.combat.setActiveCap(120);
  CL.game.godMode = false;
  const V = CL.mapView;
  Object.assign(V.state, { zoom: 3.1, cx: 140, cy: 90, following: false });
  const before = {
    campaign: JSON.stringify(CL.campaign),
    game: { ...CL.game },
    keys: Object.keys(CL.game).sort(),
    cap: CL.combat.BATTLE.activeCap,
    settings: storage.data.crownless_settings,
    camera: { ...V.state },
    equipment: JSON.stringify(CL.campaign.equipment),
  };
  const random = vm.runInContext('Math.random', g.sandbox);
  assert.equal(CL.perf.start('full', { warm: 0.2, seconds: 0.6 }), true);
  finish(g);
  const rep = CL.perf.last();
  assert.equal(rep.stopped, null);
  assert.equal(rep.rows.length, CL.perf.SCENES.length, 'every scene measured');
  for (const r of rep.rows) assert.ok(!r.endedEarly || r.endedEarly === 'the battle ended', `${r.id}: ${r.endedEarly}`);
  assert.equal(JSON.stringify(CL.campaign), before.campaign, 'the campaign, exactly');
  assert.equal(JSON.stringify(CL.campaign.equipment), before.equipment, 'the equipment (the mounted scene rides a rouncey)');
  assert.deepEqual(Object.keys(CL.game).sort(), before.keys, 'no game field left behind');
  for (const k of before.keys) if (!['mode', 'messageUntil', 'message'].includes(k)) assert.equal(CL.game[k], before.game[k], `game.${k}`); // the message is the suite's own: done
  assert.equal(CL.game.mode, 'map');
  assert.equal(CL.combat.BATTLE.activeCap, before.cap, 'the battle size');
  assert.equal(vm.runInContext('Math.random', g.sandbox), random, 'Math.random');
  assert.equal(storage.data.crownless_settings, before.settings, 'no setting changed');
  // The map camera: put back after the map view's own return to the map (a frame later).
  g.frame();
  assert.deepEqual({ ...V.state }, before.camera, 'the camera and zoom');
  // The map scenes topped the world up to 200 parties; the campaign above has none of them.
  const map200 = rep.rows.find((r) => r.id === 'map-parties-200');
  assert.ok('map.partiesSim' in map200.stages && 'map.sight' in map200.stages, 'the parties moved and were seen (the fake clock gives their marks no time)');
});

test('the report has every field; its text is one line a scene; five are kept, never in the save', () => {
  const g = setup(11);
  const { CL, storage } = g;
  for (let i = 0; i < 6; i++) {
    assert.equal(CL.perf.start('quick', { scenes: ['map-fit', 'town-walk'], warm: 0.1, seconds: 0.3 }), true);
    finish(g);
  }
  const rep = CL.perf.last();
  for (const k of ['kind', 'format', 'suite', 'build', 'date', 'device', 'settings', 'switches', 'rows', 'minutes', 'unbalanced']) assert.ok(k in rep, k);
  for (const k of ['userAgent', 'screen', 'dpr', 'backing', 'canvas']) assert.ok(k in rep.device, `device.${k}`);
  for (const k of ['sharpness', 'figures', 'places', 'battleSize', 'battlefield', 'textSize', 'reducedEffects', 'mapSpeed']) assert.ok(k in rep.settings, `settings.${k}`);
  assert.deepEqual(Object.keys(rep.switches), ['field.bakeGround']);
  const row = rep.rows[0];
  for (const k of ['id', 'fps', 'frameP50', 'frameP95', 'frameP99', 'over16', 'over33', 'over100', 'slowest', 'simMs', 'drawMs', 'simP95', 'drawP95', 'top', 'stages', 'counts', 'gauges', 'cache', 'heapMB', 'warm', 'endedEarly']) assert.ok(k in row, `row.${k}`);
  // Plain JSON: nothing but strings, booleans, null, finite numbers, arrays and objects.
  const plain = (v, at) => {
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return;
    if (typeof v === 'number') return assert.ok(Number.isFinite(v), `${at} is finite`);
    assert.equal(typeof v, 'object', `${at} is plain`);
    for (const [k, x] of Object.entries(v)) plain(x, `${at}.${k}`);
  };
  plain(rep, 'report');
  const text = CL.perf.text();
  const lines = text.split('\n');
  assert.match(lines[0], /^Crownless performance · custom · /);
  assert.equal(lines.length, 6 + rep.rows.length);
  assert.match(lines[6], /^map-fit \| /);
  assert.match(lines[7], /^town-walk \| /);
  // Five kept on the device (newest first), apart from the save.
  const kept = JSON.parse(storage.data[CL.perf.STORE]);
  assert.equal(kept.length, CL.perf.KEEP);
  assert.equal(kept[0].date, rep.date);
  CL.save.save?.();
  const saved = Object.entries(storage.data).filter(([k]) => k !== CL.perf.STORE).map(([, v]) => v).join('');
  assert.ok(!saved.includes('crownless-perf'), 'no report in the save or anywhere else');
  assert.ok(!JSON.stringify(CL.campaign).includes('crownless-perf'));
});

test('a scene can be stopped: everything back, the rows so far reported', () => {
  const g = setup(13);
  const { CL } = g;
  const was = JSON.stringify(CL.campaign);
  const god = CL.game.godMode;
  CL.perf.start('quick', { warm: 0.2, seconds: 1 });
  for (let i = 0; i < 80; i++) g.frame(); // into the second scene
  const rep = CL.perf.stop('stopped');
  assert.equal(rep.stopped, 'stopped');
  assert.ok(rep.rows.length >= 1);
  assert.equal(CL.perf.running(), false);
  assert.equal(JSON.stringify(CL.campaign), was);
  assert.equal(CL.game.mode, 'map');
  assert.equal(CL.game.godMode, god);
});

test('only from the map or a town', () => {
  const g = setup(17);
  const { CL } = g;
  CL.combat.startBattle(CL.debugTools.benchDef(40));
  assert.equal(CL.perf.start('quick'), false);
  assert.equal(CL.perf.running(), false);
});
