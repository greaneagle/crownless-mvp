// P16-09: the loading screen's work: its order, its time limit, faces that fail, none painted twice, and the
// finished faces' budget. The screen itself and the real painter are tests/browser/loading.spec.js's.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** The game with a painter and a loader that only keep books, and a clock moved by hand. */
function setup({ cost = 100, budget = 1e9, state = () => 'ready', groups = [], mapSteps = 3 } = {}) {
  const { CL, sandbox } = loadGame();
  const t = { now: 0, log: [], asked: [], finals: new Map() };
  const key = (L, size) => `${L.id}@${size}`;
  const bytes = () => t.finals.size * 100;
  const make = (L, size) => {
    t.now += cost;
    t.log.push(key(L, size));
    t.finals.set(key(L, size), true);
    return 'data:';
  };
  CL.gfx.portrait = {
    FINAL_BYTES: budget,
    keyFor: key,
    ready: (L, size) => t.finals.has(key(L, size)),
    plan: (L) => ({ study: L.study || 'man', style: 'short', beard: 'clean', parts: [['faces', L.study || 'man']] }),
    status: () => ({ finalBytes: bytes() }),
    url: make,
    canvas: make,
  };
  CL.gfx.vectors = { prepare(parts) {
    t.asked.push(parts[0][1]);
    return state(parts[0][1]);
  } };
  CL.gfx.fig.features = () => ({ eyes: 'brown' });
  CL.gfx.art = { style: () => ({ figures: 'painted' }) };
  CL.gfx.worldmap.variantOf = () => 'weathered';
  let steps = 0;
  CL.gfx.mapLandscape.prepare = () => {
    t.now += 10;
    t.log.push('map');
    return Math.min(1, ++steps / mapSteps);
  };
  CL.render = { backingScale: () => 1, warm: (n) => t.log.push(`warm${n}`), cover: () => t.log.push('cover') };
  const bar = { value: 0, textContent: '', dataset: {}, classList: { add() {}, remove() {} } };
  sandbox.document = { getElementById: () => bar };
  CL.campaign = { character: { name: 'A' } };
  CL.ui = { facesNeeded: () => groups, facesSig: () => 'x' };
  CL.game.mode = 'settlement';
  CL.loading.reset({ clock: () => t.now });
  return { CL, t, bar, play(max = 500) {
    const bars = [];
    while (CL.loading.active() && bars.length < max) {
      CL.loading.frame();
      t.now += 1;
      bars.push(bar.value);
    }
    return bars;
  } };
}
const face = (id, study, size = 64) => ({ L: { id, study, skin: 'a' }, size, opts: {} });
const many = (n, name = 'p') => Array.from({ length: n }, (_, i) => face(`${name}${i}`));

test('the map first, then the faces group by group, those that share parts together; the bar only moves forward', () => {
  const g = setup({ groups: [
    { id: 'hero', need: true, faces: [face('hero')] },
    { id: 'town', need: true, faces: [face('a', 'woman'), face('b', 'elder'), face('c', 'woman')] },
    { id: 'others', faces: [face('lord')] },
  ] });
  assert.equal(g.CL.loading.open(), true);
  const bars = g.play();
  assert.deepEqual(g.t.log, ['cover', 'map', 'map', 'map', 'warm0', 'cover', 'warm1', 'cover', 'hero@64', 'b@64', 'a@64', 'c@64', 'lord@64']);
  assert.ok(bars.every((v, i) => !i || v >= bars[i - 1]), bars.join());
  assert.equal(bars.at(-1), 100);
  assert.equal(g.CL.loading.status().last.why, 'done');
});

test('no face is painted twice: not one asked for twice, nor one ready already; with nothing to do there is no screen', () => {
  const g = setup({ groups: [{ id: 'hero', need: true, faces: [face('a'), face('a'), face('a', 'man', 96), face('b')] }] });
  g.t.finals.set('b@64', true);
  g.CL.loading.open();
  g.play();
  assert.deepEqual(g.t.log.filter((x) => x.includes('@')), ['a@64', 'a@96']);
  assert.equal(g.CL.loading.open(), false, 'the map and the faces are ready');
  assert.equal(g.CL.loading.active(), false);
});

test('the time limit opens the game with what is missing; past SOFT it does not wait for the faces less wanted', () => {
  const slow = setup({ cost: 700, groups: [{ id: 'hero', need: true, faces: many(40) }] });
  slow.CL.loading.open();
  slow.play();
  const s = slow.CL.loading.status();
  assert.equal(s.last.why, 'limit');
  assert.ok(s.last.ms >= slow.CL.loading.LIMIT && s.last.ms < slow.CL.loading.LIMIT + 800);
  assert.ok(s.left > 20);
  const soft = setup({ cost: 200, groups: [{ id: 'hero', need: true, faces: many(3) }, { id: 'others', faces: many(60, 'q') }] });
  soft.CL.loading.open();
  soft.play();
  assert.equal(soft.CL.loading.status().last.why, 'soft');
  assert.ok(soft.CL.loading.status().last.ms < soft.CL.loading.SOFT + 300);
});

test('records that never come hold nothing back; one that fails is passed over', () => {
  const never = setup({ state: () => 'loading', groups: [{ id: 'hero', need: true, faces: many(5) }] });
  never.CL.loading.open();
  never.play(10000);
  assert.equal(never.CL.loading.status().last.why, 'limit');
  assert.equal(never.CL.loading.status().painted, 0);
  const some = setup({ state: (id) => (id === 'bad' ? 'error' : 'ready'), groups: [{ id: 'hero', need: true, faces: [face('a', 'bad'), face('b')] }] });
  some.CL.loading.open();
  some.play();
  assert.deepEqual([some.CL.loading.status().painted, some.CL.loading.status().failed, some.CL.loading.status().last.why], [1, 1, 'done']);
  const late = setup({ state: (id) => (id === 'slow' ? 'loading' : 'ready'), groups: [{ id: 'hero', need: true, faces: [face('a', 'slow'), face('z', 'zz')] }] });
  late.CL.loading.open();
  late.play();
  assert.deepEqual(late.t.log.filter((x) => x.includes('@')), ['z@64'], 'one behind it is not kept waiting');
});

test('what is left goes on in the menus with long rests, never on the map, in a street or a battle, and starts again after', () => {
  const g = setup({ groups: [{ id: 'others', faces: many(10) }] });
  const L = g.CL.loading;
  const done = () => g.t.finals.size;
  const turn = (mode) => {
    L.idle(mode);
    g.t.now += 16;
  };
  for (const mode of ['map', 'town', 'battle', 'prepare', 'result', 'create']) {
    for (let i = 0; i < 50; i++) turn(mode);
    assert.equal(done(), 0, mode);
  }
  L.idle('roster');
  assert.equal(done(), 1, 'one face a turn');
  for (let i = 0; i < 30; i++) turn('roster');
  assert.equal(done(), 1, 'then a rest of six times its cost');
  for (let i = 0; i < 100; i++) turn('battle');
  assert.equal(done(), 1);
  for (let i = 0; i < 600; i++) turn('journal');
  assert.equal(done(), 10);
  g.CL.save.existed = false;
  g.t.finals.clear();
  L.reset();
  for (let i = 0; i < 100; i++) turn('title');
  assert.equal(done(), 0, 'no save, nobody to paint');
});

test('the finished faces stay within their budget with a large company, those needed always painted', () => {
  const g = setup({ cost: 1, budget: 10000, groups: [{ id: 'hero', need: true, faces: many(5) }, { id: 'others', faces: many(300, 'q') }] });
  g.CL.loading.open();
  g.play();
  assert.ok(g.t.finals.size >= 85 && g.t.finals.size <= 87, `${g.t.finals.size}`);
  assert.equal(g.CL.loading.status().last.why, 'done');
});

test('a script or a Debug test that goes on to another screen ends the loading', () => {
  const g = setup({ groups: [{ id: 'hero', need: true, faces: many(5) }] });
  g.CL.loading.open();
  g.CL.loading.frame();
  g.CL.game.mode = 'battle';
  g.CL.loading.frame();
  assert.equal(g.CL.loading.active(), false);
  assert.equal(g.CL.loading.open(), false, 'never over a battle');
});

test('with Original art no face is prepared; with the Original map no weathered land', () => {
  const g = setup({ groups: [{ id: 'hero', need: true, faces: many(5) }] });
  g.CL.gfx.art = { style: () => ({ figures: 'original' }) };
  g.CL.gfx.worldmap.variantOf = () => 'original';
  assert.equal(g.CL.loading.open(), false);
  assert.deepEqual([g.t.log, g.t.asked], [[], []]);
});
