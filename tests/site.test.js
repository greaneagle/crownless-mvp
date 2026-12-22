// P15-01: the land around a fight (js/site.js), read over a battlefield's footprint and turned to the
// fight's facing, and the field's seed kept on the encounter (D-P15b, D-P15c). Points on the real map
// (data/world_map.js, the Sundered Realm).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { headlessUi } = require('./helpers/campaign-bot');

const EAST = 0;
const NORTH = -Math.PI / 2;
const SOUTH = Math.PI / 2;
/** A grid as letters, a row a string (row 0 the field's left edge, column 0 your side). */
const rows = (site) => site.grid.map((r) => r.map((k) => k[0]).join(''));
const column = (site, col) => site.grid.map((r) => r[col]);

test('a fight in the middle of a forest reads forest all round', () => {
  const { CL } = loadGame({ seed: 1 });
  const site = CL.world.siteAt(70, 80, EAST);
  assert.equal(site.ground, 'forest');
  assert.equal(site.counts.forest, CL.site.GRID.rows * CL.site.GRID.cols);
  assert.deepEqual(Object.keys(site.counts), ['forest']);
  assert.equal(site.grid.length, CL.site.GRID.rows);
  assert.equal(site.grid[0].length, CL.site.GRID.cols);
});

test("at a forest's edge the forest turns with the facing", () => {
  const { CL } = loadGame({ seed: 1 });
  // Just east of the March's western wood (its edge runs north–south near x 88 at y 76).
  const east = CL.world.siteAt(88.6, 76, EAST);
  assert.equal(east.ground, 'grass');
  assert.ok(column(east, 0).includes('forest'), 'facing east, the wood is behind you (your side, column 0)');
  assert.ok(column(east, CL.site.GRID.cols - 1).every((k) => k !== 'forest'), "and not on the foe's side");
  const north = CL.world.siteAt(88.6, 76, NORTH);
  assert.ok(north.grid[0].includes('forest'), 'facing north, the wood is on your left (row 0)');
  assert.ok(north.grid[CL.site.GRID.rows - 1].every((k) => k !== 'forest'), 'and not on your right');
  assert.notDeepEqual(rows(east), rows(north));
});

test('a river between the armies runs through the middle; along the facing it runs lengthwise', () => {
  const { CL } = loadGame({ seed: 1 });
  // The March's river (drawn on the map) runs north–south near x 110.5 at y 95.
  const across = CL.world.siteAt(110.5, 95, EAST);
  assert.equal(across.rivers.length, 1);
  const r = across.rivers[0];
  assert.ok(r.drawn, "the March's river is the drawn one");
  assert.ok(r.width > 0);
  for (const [u] of r.line) assert.ok(Math.abs(u) < 0.5, 'between the armies: near u = 0 all along');
  assert.ok(Math.min(...r.line.map((p) => p[1])) < -1 && Math.max(...r.line.map((p) => p[1])) > 1, 'from edge to edge across the field');
  const along = CL.world.siteAt(110.5, 95, SOUTH);
  for (const [, v] of along.rivers[0].line) assert.ok(Math.abs(v) < 0.75, 'facing down the river, it runs along the middle');
  // A travel river (the Vess) with its ford: the crossing is read in field units.
  const vess = CL.world.siteAt(106.5, 164, EAST);
  const water = vess.rivers.find((w) => !w.drawn);
  assert.ok(water, 'the Vess is read');
  assert.ok(water.crossings.some((c) => c.kind === 'ford'), 'with its ford');
});

test('roads are read as lines through the field', () => {
  const { CL } = loadGame({ seed: 1 });
  const s = CL.content.get('settlements', 'stonebridge');
  const site = CL.world.siteAt(s.mapX + 3, s.mapY, EAST);
  assert.ok(site.roads.length >= 1);
  for (const road of site.roads) {
    assert.ok(road.line.length >= 2);
    assert.ok(road.width > 0);
  }
});

test('a settlement nearby stands on the side it lies, and a fight far from any has none', () => {
  const { CL } = loadGame({ seed: 1 });
  const f = CL.content.get('settlements', 'greywall_fort');
  const below = CL.world.siteAt(f.mapX, f.mapY + 2.5, NORTH);
  assert.equal(below.settlement?.id, 'greywall_fort');
  assert.equal(below.settlement.type, 'fort');
  assert.equal(below.settlement.side, 'ahead', 'facing north from below it, the fort is ahead');
  assert.equal(below.settlement.culture, 'valedorn');
  const beside = CL.world.siteAt(f.mapX - 2, f.mapY, NORTH);
  assert.equal(beside.settlement.side, 'right', 'facing north from its west, the fort is on your right');
  const open = CL.world.siteAt(160, 20, EAST);
  assert.equal(open.settlement, null);
});

test('off the map: the sea on a coast side', () => {
  const { CL } = loadGame({ seed: 1 });
  const site = CL.world.siteAt(349, 100, EAST);
  assert.ok(site.counts.sea > 0, 'the east coast meets the sea');
  assert.ok(column(site, CL.site.GRID.cols - 1).every((k) => k === 'sea'));
  assert.ok(column(site, 0).every((k) => k !== 'sea'));
});

test('the facing: toward the foe, else your heading, else east', () => {
  const { CL } = loadGame({ seed: 1 });
  const c = CL.campaign;
  const { x, y } = c.world;
  assert.equal(CL.site.facing(c, { x: x + 1, y }), 0);
  assert.ok(Math.abs(CL.site.facing(c, { x, y: y - 1 }) - NORTH) < 1e-9);
  assert.ok(Math.abs(CL.site.facing(c, { x, y }, { x: x - 5, y }) - Math.PI) < 1e-9, 'a band on top of you: the way you were heading');
  assert.equal(CL.site.facing(c, { x, y }, null), 0);
});

test('the seed: the same encounter the same field, another hour or place another; a siege one per settlement', () => {
  const { CL } = loadGame({ seed: 1 });
  const S = CL.site;
  const a = S.seed({ x: 100.25, y: 90.5, day: 12.4, foe: 'party:7' });
  assert.equal(S.seed({ x: 100.25, y: 90.5, day: 12.4, foe: 'party:7' }), a);
  assert.notEqual(S.seed({ x: 100.25, y: 90.5, day: 13.4, foe: 'party:7' }), a, 'a day later');
  assert.notEqual(S.seed({ x: 100.25, y: 90.5, day: 12.5, foe: 'party:7' }), a, 'two hours later');
  assert.notEqual(S.seed({ x: 100.3, y: 90.5, day: 12.4, foe: 'party:7' }), a, 'a step away');
  assert.notEqual(S.seed({ x: 100.25, y: 90.5, day: 12.4, foe: 'party:8' }), a, 'another band');
  assert.equal(S.seed({ siege: 'greywall_fort', day: 3 }), S.seed({ siege: 'greywall_fort', day: 90 }));
  assert.notEqual(S.seed({ siege: 'greywall_fort' }), S.seed({ siege: 'ashgate_fort' }));
  assert.equal(S.forSiege('greywall_fort').seed, S.forSiege('greywall_fort', 'defend').seed);
  assert.equal(S.forSiege('greywall_fort').site.siege, 'greywall_fort');
  assert.equal(S.forSiege('greywall_fort').site.settlement.id, 'greywall_fort');
});

/** A seeded game with a band beside you. */
function withBand(seed, dx = 1) {
  const { CL } = loadGame({ seed });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  c.world.location = null;
  CL.game.mode = 'map';
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { troops: { looter: 3 }, x: c.world.x + dx, y: c.world.y });
  return { CL, c, p };
}

test('an encounter keeps its land and seed (P15-02 builds its field from them; its named map the fallback)', () => {
  const { CL, c, p } = withBand(5);
  const map = CL.world.battleMapAt(c.world.x, c.world.y);
  CL.parties.open(p.id);
  const e = CL.parties.current();
  assert.equal(e.def.field?.foe, `party:${p.id}`);
  assert.equal(e.def.field.site.facing, 0, 'facing the band, to your east');
  assert.equal(typeof e.def.field.seed, 'number');
  assert.equal(e.def.map, map, 'the named map kept as the fallback');
  assert.match(CL.arena.forEncounter(e.def).id, /^land_/, 'the battle is on the field from the land');
  assert.equal(CL.parties.current().def.field.seed, e.def.field.seed, 'read again, the same field');
  // The same band met in the same place an hour on: another field.
  const again = withBand(5);
  again.c.day += 1 / 24;
  again.CL.parties.open(again.p.id);
  assert.notEqual(again.CL.parties.current().def.field.seed, e.def.field.seed);
});

test("a field from another encounter is never carried into this one", () => {
  const { CL, c, p } = withBand(6);
  CL.parties.open(p.id);
  const q = CL.parties.spawn(c, 'bandits');
  Object.assign(q, { troops: { looter: 2 }, x: c.world.x, y: c.world.y + 1 });
  CL.game.partyId = q.id; // opened without open(), as some debug paths do
  assert.equal(CL.parties.current().def.field, undefined);
});

test('a camp or lair: its field read as the encounter opens', () => {
  const { CL } = loadGame({ seed: 7 });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  const st = CL.world.map().sites.looter_camp;
  Object.assign(c.world, { x: st.mapX - 1, y: st.mapY, location: null });
  CL.game.mode = 'map';
  CL.world.travelTo({ type: 'site', id: 'looter_camp', x: st.mapX, y: st.mapY });
  for (let i = 0; i < 400 && CL.game.mode === 'map'; i++) CL.world.update(0.1);
  assert.equal(CL.game.mode, 'encounter');
  const e = CL.parties.current();
  assert.equal(e.kind, 'site');
  assert.equal(e.def.field?.foe, 'site:looter_camp');
  assert.ok(e.def.field.site.grid.length > 0);
});

test('a siege carries its settlement’s seed', () => {
  const { CL } = loadGame({ seed: 8 });
  const enc = CL.assault.encounter(CL.campaign, 'greywall_fort', 'attack');
  assert.equal(enc.field.seed, CL.site.seed({ siege: 'greywall_fort' }));
  assert.equal(enc.map, 'assault', 'the assault keeps its own field');
});
