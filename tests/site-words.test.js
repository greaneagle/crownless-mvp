// P15-05: the field in words. One plain line for where a fight is (CL.arena.describe): each layer and each
// kind of settlement has its line, never an empty one; the encounter card, Prepare and the battle report
// say it. Spots on the real map, as tests/arena-site.test.js's.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { headlessUi } = require('./helpers/campaign-bot');

const EAST = 0;
const NORTH = -Math.PI / 2;
const SOUTH = Math.PI / 2;
const line = (CL, x, y, f = EAST, seed = 3) => CL.arena.describe(null, CL.arena.fromSite(CL.site.at(x, y, f), seed, 40));

test('a line for each layer: forest, its edge, a river between and beside, its ford and bridge, hills, mountains, marsh, the sea, open grass', () => {
  const { CL } = loadGame({ seed: 1 });
  assert.equal(line(CL, 70, 80), 'Deep in the Ashwood.');
  assert.equal(line(CL, 88.6, 76), 'At the edge of the Ashwood.');
  assert.equal(line(CL, 110.5, 95), 'The Ashwater runs between you.');
  assert.match(line(CL, 110.5, 95, SOUTH), /^The Ashwater runs beside you\./);
  assert.equal(line(CL, 106.5, 164), 'The Vess runs between you. A ford crosses it.');
  assert.equal(line(CL, 273.6, 141, NORTH), 'The Greyrun runs between you. A bridge crosses it.');
  assert.equal(line(CL, 25, 15), 'On the hills.');
  assert.equal(line(CL, 100, 42), 'On the mountain slopes.');
  assert.equal(line(CL, 20, 158), 'In the marshes.');
  assert.match(line(CL, 349, 100), /^By the sea\./);
  assert.match(line(CL, 160, 20), /^Open grass\./);
});

test('a line for each kind of settlement, and below the walls in a siege', () => {
  const { CL } = loadGame({ seed: 1 });
  assert.match(line(CL, 90, 80, NORTH), /^Below the walls of Greywall\./);
  assert.match(line(CL, 98, 105, NORTH), /^At the edge of Stonebridge\./);
  assert.match(line(CL, 105, 72.5, SOUTH), /^Beside the houses of Highmere\./);
  assert.equal(CL.arena.describe(CL.assault.encounter(CL.campaign, 'greywall_fort', 'attack')), 'Below the walls of Greywall.');
});

test('a rare find is told after the place', () => {
  const { CL } = loadGame({ seed: 1 });
  let seen = 0;
  for (let seed = 0; seed < 60; seed++) {
    const m = CL.arena.fromSite(CL.site.at(160, 20, EAST), seed, 40);
    const words = CL.arena.describe(null, m);
    const placed = m.obstacles.filter((o) => o.find).map((o) => o.find);
    if (!placed.length) continue;
    seen++;
    assert.ok(words.includes(CL.arena.FIND_WORDS[m.land.finds[0]]), `${words} names ${m.land.finds[0]}`);
  }
  assert.ok(seen > 3);
  for (const [k, w] of Object.entries(CL.arena.FIND_WORDS)) assert.match(w, /^[A-Z].*\.$/, k);
});

test('never an empty line: 400 random fields, the named fields, no field at all', () => {
  const { CL } = loadGame({ seed: 1 });
  const b = CL.world.map().bounds;
  const rand = CL.arena.mulberry(5);
  for (let i = 0; i < 400; i++) {
    const w = line(CL, rand() * b.w, rand() * b.h, rand() * 6.28, Math.floor(rand() * 1e9));
    assert.match(w, /^[A-Z].*\.$/, w);
    assert.ok(w.split('. ').length <= 3, `one plain line: ${w}`);
  }
  for (const id of ['forest_wilds', 'open_country', 'river_ford', 'hill_slopes', 'grass_field', 'greywall_courtyard']) assert.match(CL.arena.describe(null, CL.arena.mapFor(id)), /\.$/);
  assert.equal(CL.arena.describe(null, null), 'On open ground.');
});

test('the encounter card, Prepare and the battle report say where', () => {
  const { CL } = loadGame({ seed: 4 });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  Object.assign(c.world, { x: 106.5, y: 164, location: null });
  CL.game.mode = 'map';
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { troops: { looter: 2 }, x: 107, y: 164 });
  CL.parties.open(p.id);
  const e = CL.parties.current();
  const words = CL.arena.describe(e.def);
  assert.match(words, /^The Vess runs/);
  assert.equal(CL.arena.describe(e.def), words, 'the same each time asked');
  CL.parties.attack(CL.prep.plan('balanced', CL.arena.forEncounter(e.def)));
  assert.equal(CL.game.place, words, 'the battle keeps it');
  CL.game.report = CL.game.report || { divs: { ally: {}, enemy: {} }, hero: null };
  const r = CL.report.read(CL.game, { win: true, fallen: 0, wounded: 0 });
  assert.equal(r.place, words, 'the report names the place');
});
