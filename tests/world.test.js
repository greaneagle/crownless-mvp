// World map (Gate C step 1): terrain, travel time, settlements, sites, capture release.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** Run world updates (as the main loop would) until the journey ends or `maxSeconds` pass. */
function travel(CL, maxSeconds = 120, dt = 0.05) {
  for (let t = 0; t < maxSeconds && CL.game.travel; t += dt) CL.world.update(dt);
}

function onMap(env) {
  env.CL.world.leaveSettlement();
  return env;
}

test('a new campaign starts inside Stonebridge', () => {
  const { CL } = loadGame();
  const w = CL.campaign.world;
  assert.equal(w.location, 'stonebridge');
  assert.deepEqual([w.x, w.y], [100, 105]);
  assert.equal(CL.party.currentSettlement().name, 'Stonebridge');
});

test('terrain: roads, forests and open grass with GDD speed factors', () => {
  const { CL } = loadGame();
  const { terrainAt, speedAt } = CL.world;
  assert.equal(terrainAt(106, 97.5), 'road', 'midway Stonebridge → Eastwatch');
  assert.equal(terrainAt(70, 80), 'forest');
  assert.equal(terrainAt(125, 70), 'grass');
  assert.equal(speedAt(106, 97.5), 4 * 1.2);
  assert.equal(speedAt(70, 80), 4 * 0.75);
  assert.equal(speedAt(125, 70), 4);
});

test('forest travel takes longer than the same distance on grass', () => {
  const { CL } = loadGame();
  const w = CL.campaign.world;
  Object.assign(w, { x: 62, y: 80 });
  const forest = CL.world.estimateHours(78, 80);
  Object.assign(w, { x: 120, y: 70 });
  const grass = CL.world.estimateHours(136, 70);
  assert.ok(forest > grass * 1.25, `forest ${forest.toFixed(2)}h vs grass ${grass.toFixed(2)}h`);
});

test('travelling to Eastwatch takes road time, advances the clock and autosaves on arrival', () => {
  const env = onMap(loadGame());
  const { CL, storage, uiCalls } = env;
  const expected = CL.world.estimateHours(112, 90);
  const [px, py] = CL.world.toScreen(112, 90);
  CL.world.click(px, py);
  assert.equal(CL.game.travel.type, 'settlement');
  travel(CL);
  const hours = CL.campaign.day * 24;
  assert.ok(Math.abs(hours - expected) < 0.2, `took ${hours.toFixed(2)}h, expected ~${expected.toFixed(2)}h`);
  assert.ok(hours > 2 && hours < 5, 'a few hours on the road');
  assert.equal(CL.campaign.world.location, 'eastwatch');
  assert.equal(CL.game.mode, 'settlement');
  assert.equal(JSON.parse(storage.data.crownless_save).world.location, 'eastwatch');
  assert.ok(uiCalls.some((c) => c[0] === 'changeMode' && c[1] === 'settlement'));
});

test('recruits depend on the settlement owner and its services', () => {
  const { CL } = loadGame();
  assert.deepEqual(Array.from(CL.party.recruitsHere()), ['levy', 'hunter', 'mercenary'], 'towns also hire sell-swords');
  CL.campaign.world.location = 'eastwatch';
  assert.deepEqual(Array.from(CL.party.recruitsHere()), ['recruit', 'skirmisher', 'mercenary']);
  assert.equal(CL.party.recruit('levy'), false, 'Aurelian town does not train Valedorn levies');
  assert.equal(CL.party.recruit('recruit'), true);
  CL.campaign.world.location = 'oakford'; // village: trade + rest only
  assert.deepEqual(Array.from(CL.party.recruitsHere()), []);
  assert.equal(CL.party.canRest(), true);
  CL.campaign.world.location = null; // open map
  assert.equal(CL.party.canRest(), false);
  assert.equal(CL.party.rest().length, 0);
});

test('travel heals wounded soldiers as days pass', () => {
  const env = onMap(loadGame());
  const { CL } = env;
  CL.campaign.roster[0].woundedUntil = 0.1; // ~2.4 hours
  const [px, py] = CL.world.toScreen(128, 102); // Redfield, most of a day away
  CL.world.click(px, py);
  travel(CL);
  assert.equal(CL.campaign.roster[0].woundedUntil, null);
});

test('the Reaver hideout opens an encounter, and victory clears it for 3 days', () => {
  const env = onMap(loadGame({ random: () => 0.5 }));
  const { CL } = env;
  const site = CL.world.map().sites.reaver_hideout;
  CL.world.click(...CL.world.toScreen(site.mapX, site.mapY));
  travel(CL);
  assert.equal(CL.game.mode, 'encounter');
  assert.equal(CL.game.siteId, 'reaver_hideout');

  CL.world.attackSite();
  assert.equal(CL.game.mode, 'battle');
  assert.equal(CL.game.encounter, 'captains_trial');
  const dayBefore = CL.campaign.day;
  CL.party.endBattle(true);
  const cleared = CL.campaign.world.sites.reaver_hideout.clearedUntil;
  assert.ok(Math.abs(cleared - (dayBefore + CL.clock.hours('battle') / 24 + 3)) < 1e-9);
  CL.world.returnToMap();
  assert.equal(CL.game.mode, 'map');
  assert.deepEqual([CL.campaign.world.x, CL.campaign.world.y], [site.mapX, site.mapY], 'back where the battle was');

  // Revisit while cleared: no encounter.
  CL.world.travelTo({ type: 'site', id: 'reaver_hideout', x: site.mapX, y: site.mapY });
  assert.equal(CL.game.mode, 'map');
  assert.equal(CL.world.siteActive('reaver_hideout'), false);
  CL.party.advanceDays(3);
  assert.equal(CL.world.siteActive('reaver_hideout'), true);
});

test('defeat: half a day in captivity, then released at the nearest kingdom settlement', () => {
  const env = onMap(loadGame({ random: () => 0.5 }));
  const { CL, uiCalls } = env;
  const site = CL.world.map().sites.reaver_hideout;
  Object.assign(CL.campaign.world, { x: site.mapX, y: site.mapY });
  CL.game.siteId = 'reaver_hideout';
  CL.combat.startBattle('captains_trial');
  CL.party.endBattle(false);
  assert.equal(CL.campaign.day, (CL.clock.hours('battle') + CL.clock.hours('capture')) / 24);
  const nearest = CL.world.nearestSettlement(site.mapX, site.mapY, (s) => s.ownerFaction !== 'neutral');
  assert.deepEqual([CL.campaign.world.x, CL.campaign.world.y], [nearest.mapX, nearest.mapY]);
  assert.equal(CL.campaign.world.sites.reaver_hideout.clearedUntil, 0, 'hideout still active');
  CL.world.returnToMap();
  assert.ok(uiCalls.some((c) => c[0] === 'message' && c[1].includes(nearest.name)));
});

test('clicking hit-tests settlements and sites before open ground', () => {
  const { CL } = loadGame();
  const [sx, sy] = CL.world.toScreen(100, 105);
  assert.equal(CL.world.targetAt(sx + 10, sy - 8).id, 'stonebridge');
  const open = CL.world.targetAt(...CL.world.toScreen(130, 60));
  assert.equal(open.type, 'point');
  assert.ok(Math.abs(open.x - 130) < 1e-9 && Math.abs(open.y - 60) < 1e-9);
});

test('saved world state is sanitized', () => {
  const { CL } = loadGame();
  const w = CL.world.sanitize({ x: 390, y: -5, location: 'atlantis', sites: { reaver_hideout: { clearedUntil: 7 }, nowhere: {} } });
  assert.deepEqual([w.x, w.y], [350, 0]);
  assert.equal(w.location, null);
  assert.equal(w.sites.reaver_hideout.clearedUntil, 7);
  assert.equal('nowhere' in w.sites, false);
  const d = CL.world.sanitize(undefined);
  assert.equal(d.location, 'stonebridge', 'old saves without a world start at Stonebridge');
});

test('clock label shows the day and the time of day; exact, the hour', () => {
  const { CL } = loadGame();
  CL.campaign.day = 2.5;
  assert.equal(CL.world.clockLabel(), 'Day 3, Afternoon');
  assert.equal(CL.world.clockLabel(undefined, { exact: true }), 'Day 3, 12:00');
  assert.equal(CL.world.clockLabel(2.5 + 1 / 24, { exact: true }), 'Day 3, 13:00');
});

test('P12-06: the times of day at every boundary, through midnight, and as world data', () => {
  const { CL } = loadGame();
  const at = (day, h) => day + h / 24;
  const want = [[0, 'Night'], [3, 'Night'], [4, 'Dawn'], [7, 'Dawn'], [8, 'Morning'], [11, 'Morning'], [12, 'Afternoon'], [15, 'Afternoon'], [16, 'Evening'], [19, 'Evening'], [20, 'Late evening'], [23, 'Late evening']];
  for (const [h, name] of want) assert.equal(CL.world.periodOf(at(13, h)), name, `${h}:00`);
  // Just before and after a boundary, and the midnight rollover.
  assert.equal(CL.world.periodOf(at(13, 3.99)), 'Night');
  assert.equal(CL.world.periodOf(at(13, 23 + 59 / 60)), 'Late evening');
  assert.equal(CL.world.clockLabel(at(13, 23 + 59 / 60)), 'Day 14, Late evening');
  assert.equal(CL.world.clockLabel(at(14, 0)), 'Day 15, Night');
  assert.equal(CL.world.clockLabel(at(14, 0), { exact: true }), 'Day 15, 00:00');
  // The names and bounds are the world's data; a world without them has the defaults.
  const m = CL.world.map();
  assert.deepEqual(m.time.periods.map((p) => p.name), CL.world.PERIODS.map((p) => p.name));
  m.time.periods = [{ from: 0, name: 'Dark' }, { from: 6, name: 'Day' }, { from: 18, name: 'Dusk' }];
  assert.equal(CL.world.periodOf(at(2, 10)), 'Day');
  assert.equal(CL.world.periodOf(at(2, 19)), 'Dusk');
  m.time.periods = [{ from: 0, name: 'Dark' }, { from: 6.5, name: 'Day' }];
  assert.deepEqual([CL.world.periodOf(at(2, 6.4)), CL.world.periodOf(at(2, 6.5))], ['Dark', 'Day'], 'a period from half past');
  delete m.time.periods;
  assert.equal(CL.world.periodOf(at(2, 10)), 'Morning', 'no periods: the defaults');
  // Words only: sight's night is its own (20:00 to 05:00), whatever the period is called.
  assert.equal(CL.sight.isNight(at(2, 4.5)), true);
  assert.equal(CL.sight.isNight(at(2, 19.5)), false);
});

test('P12-06: the world data check accepts the periods and refuses malformed ones', () => {
  const { CL, sandbox } = loadGame();
  assert.deepEqual([...CL.content.validate().filter((e) => /periods/.test(e))], []);
  const base = sandbox.CROWNLESS_CONTENT;
  const id = CL.world.id();
  const withPeriods = (periods) => ({ ...base, world_map: { ...base.world_map, [id]: { ...base.world_map[id], time: { ...base.world_map[id].time, periods } } } });
  for (const bad of [[], [{ from: 2, name: 'Late' }], [{ from: 0, name: 'A' }, { from: 0, name: 'B' }], [{ from: 0, name: '' }], [{ from: 0, name: 'A' }, { from: 30, name: 'B' }]]) {
    assert.ok(CL.content.validate(withPeriods(bad)).some((e) => /time\.periods/.test(e)), JSON.stringify(bad));
  }
  assert.deepEqual([...CL.content.validate(withPeriods([{ from: 0, name: 'Dark' }, { from: 6.5, name: 'Day' }])).filter((e) => /periods/.test(e))], [], 'half hours are fine');
});

test('P12-06: a wait across a boundary moves the time of day; the Wait screen keeps the hour', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  CL.world.leaveSettlement();
  c.food = 100;
  c.day = 4 + 10 / 24; // Day 5, 10:00
  assert.equal(CL.world.clockLabel(), 'Day 5, Morning');
  CL.world.waitNow(6);
  assert.equal(CL.world.clockLabel(), 'Day 5, Evening', '16:00 begins the evening');
  assert.equal(CL.world.clockLabel(undefined, { exact: true }), 'Day 5, 16:00');
  CL.world.waitNow(8); // through midnight
  assert.equal(CL.world.clockLabel(), 'Day 6, Night');
  // The fade during a wait shows the exact time.
  const fades = [];
  CL.ui.setFade = (_o, text) => fades.push(text);
  CL.world.beginWait(2);
  for (let i = 0; i < 200 && CL.game.waitPlan; i++) CL.world.update(0.1);
  assert.ok(fades.some((t) => /^Day \d+, \d\d:00$/.test(t || '')), 'the Wait screen keeps hours');
});
