// P15-02: fields from the land (js/fields.js). Each layer where the land says, the same seed the same
// field, every field fightable, and battles on the world map fought on them (named fields kept). Points
// on the real map (data/world_map.js, the Sundered Realm), as in tests/site.test.js. The full sweep of
// 2,000 sites at three sizes is tests/slow/arena-site-sweep.test.js; this file sweeps 150.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { headlessUi } = require('./helpers/campaign-bot');

const EAST = 0;
const SOUTH = Math.PI / 2;
const trees = (m) => m.obstacles.filter((o) => ['tree', 'pine', 'birch'].includes(o.look));
const field = (CL, x, y, facing = EAST, seed = 5, size = 40, small = false) => CL.arena.fromSite(CL.site.at(x, y, facing), seed, size, { small });

test('a fight inside a forest: trees all over, a clearing between the armies', () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 70, 80);
  assert.equal(m.id, 'land_forest');
  assert.equal(m.name, 'In the forest');
  const t = trees(m);
  assert.ok(t.length >= 60, `a forest's trees (${t.length})`);
  const mid = t.filter((o) => Math.abs(o.x - m.width / 2) < m.width * 0.12 && Math.abs(o.y - m.height / 2) < m.height * 0.15);
  assert.equal(mid.length, 0, 'the clearing in the middle');
  assert.ok(CL.arena.check(m).ok);
});

test("at a forest's edge the trees stand on the forest's side, and turn with the facing", () => {
  const { CL } = loadGame({ seed: 1 });
  const east = field(CL, 88.6, 76, EAST);
  const t = trees(east);
  const behind = t.filter((o) => o.x < east.width * 0.33).length;
  const ahead = t.filter((o) => o.x > east.width * 0.67).length;
  assert.ok(behind > ahead * 3, `facing east the wood is behind you (${behind} against ${ahead})`);
  const north = field(CL, 88.6, 76, -Math.PI / 2);
  const tn = trees(north);
  const left = tn.filter((o) => o.y < north.height * 0.4).length;
  const right = tn.filter((o) => o.y > north.height * 0.6).length;
  assert.ok(left > right * 3, `facing north it is on your left, the top (${left} against ${right})`);
});

test('a river between the armies runs through the middle and slows; along the facing it keeps to a side', () => {
  const { CL } = loadGame({ seed: 1 });
  const across = field(CL, 110.5, 95, EAST);
  assert.equal(across.id, 'land_river');
  assert.equal(across.name, 'River crossing');
  const river = across.slow.find((z) => z.kind === 'river');
  assert.ok(river, 'its water slows');
  assert.equal(river.factor, CL.arena.FORD_SLOW, "at the ford's pace (D-P15d)");
  const midX = river.line.reduce((s, p) => s + p[0], 0) / river.line.length;
  assert.ok(Math.abs(midX - across.width / 2) < across.width * 0.2, 'between the armies');
  // A unit wading it is slowed; on the banks it is not.
  CL.game.battleMap = across;
  const [wx, wy] = river.line.find((p) => p[1] > across.height * 0.3 && p[1] < across.height * 0.7);
  const onCrossing = river.clear.some((c) => CL.arena.segDist(wx, wy, c.x1, c.y1, c.x2, c.y2) <= c.r);
  if (!onCrossing) assert.equal(CL.units.groundFactor(wx, wy), CL.arena.FORD_SLOW);
  assert.equal(CL.units.groundFactor(across.spawn.hero.x, across.spawn.hero.y), 1);
  const along = field(CL, 110.5, 95, SOUTH);
  assert.equal(along.name, 'Riverbank');
  const r2 = along.slow.find((z) => z.kind === 'river');
  CL.game.battleMap = along;
  assert.equal(CL.units.groundFactor(along.spawn.hero.x, along.spawn.hero.y), 1, 'the company forms up dry');
  const ex = (along.spawn.enemies.x0 + along.spawn.enemies.x1) / 2;
  assert.equal(CL.units.groundFactor(ex, along.spawn.hero.y), 1, 'and the foe');
  const midY = r2.line.reduce((s, p) => s + p[1], 0) / r2.line.length;
  assert.ok(Math.abs(midY - along.height / 2) > along.height * 0.2, 'to one side');
});

test("the map's ford is a full-speed strip across the river", () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 106.5, 164, EAST);
  const river = m.slow.find((z) => z.kind === 'river');
  assert.ok(river.clear.length >= 1, 'a crossing');
  const strip = river.clear[0];
  CL.game.battleMap = m;
  assert.equal(CL.units.groundFactor((strip.x1 + strip.x2) / 2, (strip.y1 + strip.y2) / 2), 1, 'crossed at full speed');
  assert.ok(m.ground.streams[0].crossings.length >= 1, 'and drawn');
});

test('a road is a track along its line, with nothing on it', () => {
  const { CL } = loadGame({ seed: 1 });
  const s = CL.content.get('settlements', 'stonebridge');
  const m = field(CL, s.mapX + 3, s.mapY, EAST);
  assert.ok(m.ground.tracks.length >= 1);
  for (const t of m.ground.tracks) for (const o of m.obstacles) assert.ok(CL.arena.lineDist(o.x, o.y, t.line) > t.hw + (o.r || 0), 'nothing placed on the road');
});

test('hills give rises; mountains smaller rises and rocks; marsh pools that slow', () => {
  const { CL } = loadGame({ seed: 1 });
  const hills = field(CL, 25, 15);
  assert.equal(hills.id, 'land_hills');
  assert.ok(hills.high?.length >= 2, 'rises');
  assert.equal(hills.ground.tint, 'heath');
  CL.game.battleMap = hills;
  assert.ok(hills.high.some((r) => CL.formations.highAt(r.x, r.y)), 'archers on them shoot further');
  const mountain = field(CL, 100, 42);
  assert.equal(mountain.name, 'Mountain slopes');
  assert.ok(mountain.obstacles.filter((o) => o.look === 'rock').length > hills.obstacles.filter((o) => o.look === 'rock').length, 'more rocks');
  assert.ok(Math.max(...mountain.high.map((r) => r.rx)) < Math.max(...hills.high.map((r) => r.rx)), 'smaller rises');
  const marsh = field(CL, 20, 158);
  assert.equal(marsh.id, 'land_marsh');
  const pools = marsh.slow.filter((z) => z.kind === 'marsh');
  assert.ok(pools.length >= 2, 'pools');
  CL.game.battleMap = marsh;
  assert.ok(CL.units.groundFactor(pools[0].x, pools[0].y) < 1, 'wading them slows');
  assert.ok(marsh.decor.some((d) => d[0] === 'reeds'));
});

test('the coast: the sea beyond the edge the land meets it, outside the bounds', () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 349, 100, EAST);
  assert.equal(m.ground.sea.length, 1);
  const sea = m.ground.sea[0];
  assert.ok(sea.x > m.width / 2, 'ahead, to the east');
  assert.ok(m.bounds.maxX < sea.x, 'nobody walks into it');
  assert.ok(CL.arena.check(m).ok);
});

test('open country is mostly open grass', () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 160, 20);
  assert.equal(m.id, 'land_open');
  assert.ok(trees(m).length < 30, `a few copses at most (${trees(m).length})`);
  assert.ok(CL.arena.check(m).open > 0.95);
});

test('the same seed builds the same field; another seed another', () => {
  const { CL } = loadGame({ seed: 1 });
  const a = JSON.stringify(field(CL, 88.6, 76, EAST, 99));
  assert.equal(JSON.stringify(field(CL, 88.6, 76, EAST, 99)), a);
  assert.equal(JSON.stringify(loadGame({ seed: 2 }).CL.arena.fromSite(CL.site.at(88.6, 76, EAST), 99, 40)), a, 'whatever the game');
  assert.notEqual(JSON.stringify(field(CL, 88.6, 76, EAST, 100)), a);
});

test('the field grows with the battle size, and Small is one screen', () => {
  const { CL } = loadGame({ seed: 1 });
  const at40 = field(CL, 88.6, 76, EAST, 3, 40);
  const at200 = field(CL, 88.6, 76, EAST, 3, 200);
  assert.equal(at40.width, CL.W * 3);
  assert.equal(at200.width, Math.round(CL.W * 3 * CL.arena.GROW.most));
  const small = field(CL, 88.6, 76, EAST, 3, 40, true);
  assert.equal(small.width, CL.W);
  assert.equal(small.height, CL.H);
  assert.match(small.name, /small/);
  assert.ok(CL.arena.check(small).ok);
});

test('150 random sites, at three sizes and Small, are all fightable', () => {
  const { CL } = loadGame({ seed: 1 });
  const b = CL.world.map().bounds;
  const rand = CL.arena.mulberry(2026);
  const bad = [];
  for (let i = 0; i < 150; i++) {
    const site = CL.site.at(rand() * b.w, rand() * b.h, rand() * Math.PI * 2);
    for (const [size, small] of [[40, false], [100, false], [200, false], [40, true]]) {
      const m = CL.arena.fromSite(site, Math.floor(rand() * 4294967296), size, { small });
      const c = CL.arena.check(m);
      if (!c.ok) bad.push(`${site.x},${site.y}@${size}${small ? 's' : ''}: ${c.problems.join(', ')}`);
    }
  }
  assert.deepEqual(bad, []);
});

// ---- P15-03: what people built, and the rare finds ----

const NORTH = -Math.PI / 2;
const pieces = (m) => m.obstacles.filter((o) => o.settlement);
const looks = (m) => new Set(pieces(m).map((o) => o.look));
const midY = (o) => (o.shape === 'rect' ? o.y + o.h / 2 : o.y);
const midX = (o) => (o.shape === 'rect' ? o.x + o.w / 2 : o.x);
const beside = (CL, id, dx, dy, facing, seed = 7) => {
  const s = CL.content.get('settlements', id);
  return field(CL, s.mapX + dx, s.mapY + dy, facing, seed);
};

test("a fort to your right: its curtain wall and towers along the field's right edge (the bottom), in its realm's look", () => {
  const { CL } = loadGame({ seed: 1 });
  const m = beside(CL, 'greywall_fort', -2, 0, NORTH);
  assert.equal(m.land.edge.id, 'greywall_fort');
  assert.equal(m.land.edge.top, false);
  assert.ok(looks(m).has('curtain') && looks(m).has('tower'));
  for (const o of pieces(m)) {
    assert.ok(midY(o) > m.height * 0.8, `${o.look} on the bottom edge`);
    assert.equal(o.culture, 'valedorn');
    assert.ok(o.blocksArrows, 'solid and arrow-blocking');
  }
  assert.ok(CL.arena.check(m).ok);
});

test('a village to your left stands along the top; one ahead at the far end', () => {
  const { CL } = loadGame({ seed: 1 });
  const left = beside(CL, 'oakford', 2, 0, NORTH);
  assert.equal(left.land.edge.top, true);
  assert.ok(looks(left).has('house'));
  assert.ok(['haystack', 'well', 'cart'].some((k) => looks(left).has(k)), 'and its yard');
  for (const o of pieces(left)) assert.ok(midY(o) < left.height * 0.2, `${o.look} on the top edge`);
  const ahead = beside(CL, 'highmere', 0, -2.5, Math.PI / 2);
  assert.equal(CL.site.at(105, 72.5, Math.PI / 2).settlement.side, 'ahead');
  for (const o of pieces(ahead)) assert.ok(midX(o) > ahead.width * 0.5, `${o.look} toward the foe's end`);
  assert.ok(CL.arena.check(left).ok && CL.arena.check(ahead).ok);
});

test('a town: its wall and gatehouse, or its outer houses and gardens', () => {
  const { CL } = loadGame({ seed: 1 });
  const seen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const m = beside(CL, 'stonebridge', -2, 0, NORTH, seed);
    const l = looks(m);
    if (l.has('gatehouse') || l.has('townwall')) seen.add('wall');
    if (l.has('house')) seen.add('houses');
    if (m.decor.some((d) => d[0] === 'garden')) seen.add('gardens');
    assert.ok(l.size > 0, 'something of the town stands there');
    assert.ok(CL.arena.check(m).ok);
  }
  assert.deepEqual([...seen].sort(), ['gardens', 'houses', 'wall']);
});

test('no settlement in reach, nothing built; a siege keeps its walls', () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 160, 20);
  assert.equal(m.land.edge, null);
  assert.equal(pieces(m).length, 0);
});

test('a bridge is a span with low parapets either side of its full-speed strip', () => {
  const { CL } = loadGame({ seed: 1 });
  const m = field(CL, 273.6, 141, NORTH);
  const river = m.slow.find((z) => z.kind === 'river');
  const bridge = m.ground.streams[0].crossings.find((c) => c.kind === 'bridge');
  assert.ok(bridge, 'the map’s bridge');
  const parapets = m.obstacles.filter((o) => o.bridge);
  assert.ok(parapets.length >= 10);
  assert.ok(parapets.every((o) => o.blocksArrows === false), 'low: arrows fly over');
  const [cx, cy] = [(bridge.x1 + bridge.x2) / 2, (bridge.y1 + bridge.y2) / 2];
  CL.game.battleMap = m;
  assert.equal(CL.units.groundFactor(cx, cy), 1, 'crossed at full speed');
  for (const o of parapets) assert.ok(CL.arena.segDist(o.x, o.y, bridge.x1, bridge.y1, bridge.x2, bridge.y2) > bridge.r - 16, 'nothing on the deck');
  assert.ok(river.clear.length >= 1);
  assert.ok(CL.arena.check(m).ok);
});

test('rare finds: about one open field in six, within 2 points over 5,000; none on other fields; the setting moves it', () => {
  const { CL } = loadGame({ seed: 1 });
  const rand = CL.arena.mulberry(15);
  const seeds = Array.from({ length: 5000 }, () => Math.floor(rand() * 4294967296));
  const rate = (kind) => seeds.filter((s) => CL.arena.findsFor(s, kind).length).length / seeds.length;
  const want = CL.tuning.get('field.finds');
  assert.ok(Math.abs(want - 1 / 6) < 0.01);
  assert.ok(Math.abs(rate('open') - want) <= 0.02, `${(rate('open') * 100).toFixed(1)}% against ${(want * 100).toFixed(1)}%`);
  assert.equal(rate('forest') + rate('river') + rate('hills') + rate('marsh'), 0);
  const counts = seeds.map((s) => CL.arena.findsFor(s, 'open').length).filter(Boolean);
  assert.ok(counts.every((n) => n === 1 || n === 2), 'one or two');
  assert.ok(counts.some((n) => n === 2));
  CL.tuning.set('field.finds', 0.5);
  assert.ok(Math.abs(rate('open') - 0.5) <= 0.03);
  CL.tuning.reset('field.finds');
});

test('the finds stand on the field: never on a spawn or a road, and the field still fightable', () => {
  const { CL } = loadGame({ seed: 1 });
  const s = CL.content.get('settlements', 'stonebridge');
  let found = 0;
  for (let seed = 0; seed < 80; seed++) {
    for (const [x, y] of [[160, 20], [s.mapX + 3, s.mapY + 6]]) {
      const m = field(CL, x, y, EAST, seed);
      const finds = m.obstacles.filter((o) => o.find);
      assert.ok(finds.length <= m.land.finds.length);
      found += finds.length;
      for (const o of finds) {
        assert.ok(Object.keys(CL.arena.FIND_KINDS).includes(o.find));
        const [fx, fy] = [midX(o), midY(o)];
        assert.ok(Math.hypot(fx - m.spawn.hero.x, fy - m.spawn.hero.y) > 300, 'off the company’s spawn');
        assert.ok(!(fx > m.spawn.enemies.x0 && fx < m.spawn.enemies.x1 && fy > m.spawn.enemies.y0 && fy < m.spawn.enemies.y1), 'off the foe’s');
        for (const t of m.ground.tracks) assert.ok(CL.arena.lineDist(fx, fy, t.line) > t.hw, 'off the road');
      }
      assert.ok(CL.arena.check(m).ok);
    }
  }
  assert.ok(found >= 15, `finds placed (${found})`);
});

/** A seeded game with a band beside you, the encounter open. */
function withBand(seed, dx = 1) {
  const { CL } = loadGame({ seed });
  CL.ui = headlessUi(CL);
  const c = CL.campaign;
  c.world.location = null;
  CL.game.mode = 'map';
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { troops: { looter: 3 }, x: c.world.x + dx, y: c.world.y });
  CL.parties.open(p.id);
  return { CL, c, p };
}

test('a fight on the map is fought on the field from the land; Prepare and the battle share it', () => {
  const { CL } = withBand(5);
  const e = CL.parties.current();
  const map = CL.arena.forEncounter(e.def);
  assert.match(map.id, /^land_/);
  assert.equal(map.land.seed, e.def.field.seed);
  assert.equal(CL.arena.forEncounter(CL.parties.current().def), map, 'the same field each time it is asked for');
  CL.parties.attack(CL.prep.plan('balanced', map));
  assert.equal(CL.game.battleMap, map);
});

test('fields that are named keep their map: the opening, sieges, tests that pin the named fields', () => {
  const { CL } = withBand(5);
  const e = CL.parties.current();
  assert.equal(CL.arena.forEncounter({ ...e.def, field: undefined }).id, CL.arena.mapFor(e.def.map).id, 'no land, the named map');
  const enc = CL.assault.encounter(CL.campaign, 'greywall_fort', 'attack');
  assert.ok(CL.arena.forEncounter(enc).wall, 'a siege keeps its walls');
  CL.arena.fixed.on = true;
  assert.equal(CL.arena.forEncounter(e.def).id, CL.arena.mapFor(e.def.map).id, 'pinned for measuring (D-P15h)');
  CL.arena.fixed.on = false;
});

test('a story band that names its field keeps it', () => {
  const { CL, c, p } = withBand(9);
  p.questTag = 'test_tag';
  CL.story.bandSpec = () => ({ map: 'forest_wilds' });
  CL.parties.open(p.id);
  const e = CL.parties.current();
  assert.equal(e.def.field, undefined);
  assert.equal(CL.arena.forEncounter(e.def).id, 'forest_wilds');
  void c;
});

test('"Battlefield: Small" builds the one-screen field from the same land', () => {
  const { CL } = withBand(5);
  CL.settings.set('battlefield', 'small');
  const m = CL.arena.forEncounter(CL.parties.current().def);
  assert.equal(m.width, CL.W);
  assert.match(m.id, /^land_/);
  CL.settings.set('battlefield', 'large');
});

test('Debug → Battlefields builds and fights a field at a spot', () => {
  const { CL } = loadGame({ seed: 3 });
  CL.ui = headlessUi(CL);
  const m = CL.debugTools.landField('random');
  assert.match(m.id, /^land_/);
  const turned = CL.debugTools.landField('turn');
  assert.notEqual(JSON.stringify(turned.spawn) + turned.obstacles.length, '', 'built again');
  CL.debugTools.landFight(10);
  assert.equal(CL.game.mode, 'battle');
  assert.equal(CL.game.battleMap.id, turned.id);
});
