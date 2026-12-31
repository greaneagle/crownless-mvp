// P17-24: the player's own keys (js/keys.js), a press in place of a hold in the words, the sides' shapes and colours.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (x) => JSON.parse(JSON.stringify(x));

test('to begin with every action has a key, and no key does two things on one screen', () => {
  const { CL } = loadGame();
  const K = CL.keys;
  for (const mode of ['battle', 'town', 'map', 'settlement']) {
    const place = mode === 'settlement' ? 'menu' : mode;
    const codes = Object.keys(K.ACTIONS).filter((id) => K.ACTIONS[id].where.includes(place)).flatMap((id) => K.keysOf(id).filter(Boolean));
    assert.equal(new Set(codes).size, codes.length, place);
    for (const id of Object.keys(K.ACTIONS)) if (K.ACTIONS[id].where.includes(place)) assert.equal(K.actionFor(K.keysOf(id)[0], mode), id);
  }
  assert.deepEqual([K.actionFor('KeyC', 'battle'), K.actionFor('KeyC', 'map'), K.actionFor('KeyC', 'town')], ['charge', 'centre', null]);
});

test('every action can be given another key, and the game reads the one it always has', () => {
  const { CL } = loadGame();
  const K = CL.keys;
  for (const id of Object.keys(K.ACTIONS)) {
    const mode = { menu: 'settlement' }[K.ACTIONS[id].where[0]] || K.ACTIONS[id].where[0];
    const old = K.keysOf(id)[0];
    assert.deepEqual(plain(K.assign(id, 0, 'KeyP')), [], id);
    assert.equal(K.actionFor('KeyP', mode), id);
    assert.notEqual(K.actionFor(old, mode), id);
    assert.equal(K.canon(id, 'KeyP'), K.ACTIONS[id].keys[0]);
    K.reset();
    assert.deepEqual(plain(CL.settings.get('keys')), {});
  }
  K.assign('up', 1, 'KeyI');
  assert.equal(K.canon('up', 'KeyI'), 'ArrowUp');
});

test('a key taken from another action leaves it, only on a screen both share', () => {
  const { CL } = loadGame();
  const K = CL.keys;
  assert.deepEqual(plain(K.assign('charge', 0, 'KeyH')), ['hold']); // Hide, on the map, keeps its H
  assert.equal(K.actionFor('KeyH', 'battle'), 'charge');
  assert.equal(K.actionFor('KeyH', 'map'), 'hide');
  assert.equal(K.of('hold'), 'no key');
  assert.equal(K.of('charge'), 'H');
  assert.equal(K.assign('charge', 0, 'Escape'), null);
  assert.equal(K.assign('wait', 0, 'Tab'), null); // Tab goes from button to button there
  assert.deepEqual(plain(K.assign('charge', 0, null)), []);
  assert.equal(K.actionFor('KeyH', 'battle'), null);
});

test('stored keys: what is broken, refused or claimed twice is dropped, and they are kept', () => {
  const { CL, storage } = loadGame();
  const S = (keys) => plain(CL.settings.sanitize({ keys }).keys);
  assert.deepEqual(S(null), {});
  assert.deepEqual(S([1]), {});
  assert.deepEqual(S({ charge: 'KeyG', nothing: ['KeyG', null], hold: ['Escape', '<b>'] }), { hold: [null, null] });
  assert.deepEqual(S({ charge: ['KeyC', null] }), {});
  assert.deepEqual(S({ charge: ['KeyG', 'KeyG'], follow: ['KeyG', null] }), { follow: ['KeyG', null], charge: [null, null] });
  assert.deepEqual(S({ charge: ['KeyF', null] }), { follow: [null, null], charge: ['KeyF', null] });
  CL.keys.assign('rally', 1, 'KeyT');
  const kept = JSON.parse((storage?.data || CL.storage?.data || {}).crownless_settings || JSON.stringify(CL.settings.all()));
  assert.deepEqual(kept.keys, { rally: ['KeyR', 'KeyT'] });
});

test('the texts name the player’s own keys, and say press where a press is chosen', () => {
  const { CL } = loadGame();
  const { keys: K, tips } = CL;
  const { fight, orders, draw } = CL.content.table('tips');
  CL.input = { lastUsed: () => 'keys' };
  assert.equal(tips.textFor(fight), 'W A S D walks, Space strikes, and Shift raises your guard.');
  assert.equal(tips.textFor(tips.STEP_TEXT.move), 'Walk toward them: W A S D or the arrow keys.');
  assert.equal(tips.textFor(draw), 'Hold Space or the left button to draw, let go to loose.');
  K.assign('charge', 0, 'KeyG');
  K.assign('up', 0, 'KeyI');
  assert.equal(tips.textFor(orders), 'Your men: H to hold, G to charge, F to follow.');
  assert.match(tips.textFor(fight), /^I A S D walks/);
  CL.settings.set('blockPress', true);
  CL.settings.set('drawPress', true);
  assert.match(tips.textFor(tips.STEP_TEXT.block), /: press Shift or the right mouse button to block/);
  assert.equal(tips.textFor(draw), 'Press Space or the left button to draw, press again to loose.');
  CL.input = { lastUsed: () => 'touch' };
  assert.match(tips.textFor(tips.STEP_TEXT.block), /: press BLOCK to raise/);
});

test('no text is left with an open token', () => {
  const { CL } = loadGame();
  const texts = [];
  const walk = (x) => (typeof x === 'string' ? texts.push(x) : x && typeof x === 'object' && Object.values(x).forEach(walk));
  walk([CL.content.table('tips'), CL.content.table('help_topics'), CL.tips.STEP_TEXT, CL.tips.DRILL_TEXT]);
  assert.ok(texts.some((t) => t.includes('{k:')));
  for (const t of texts) assert.doesNotMatch(CL.keys.fill(t), /[{}]|no key/, t);
});

test('a fighter’s side: yours, one who came to help, a foe, you; each with a shape of its own', () => {
  const { CL } = loadGame();
  const S = CL.gfx.sides;
  assert.deepEqual([{ team: 'ally' }, { team: 'ally', outside: true }, { team: 'enemy' }, { team: 'ally', role: 'hero' }].map(S.of), ['friend', 'ally', 'foe', 'hero']);
  const drawn = (who) => {
    const calls = [];
    S.path(new Proxy({}, { get: (_, k) => (...a) => calls.push([k, ...a]) }), who, 0, 0, 4);
    return JSON.stringify(calls);
  };
  assert.equal(new Set(['friend', 'ally', 'foe', 'hero'].map(drawn)).size, 4);
  assert.deepEqual(Object.keys(S.SETS.blueorange), Object.keys(S.SETS.classic));
  CL.settings.set('colours', 'blueorange');
  assert.equal(S.colours(), S.SETS.blueorange);
});

test('slower fights only stretch a battle’s time', () => {
  const { CL } = loadGame();
  assert.equal(CL.settings.battlePace(), 1);
  assert.equal(CL.settings.set('battleSpeed', 'slow'), true);
  assert.equal(CL.settings.battlePace(), 0.75);
  assert.equal(CL.settings.set('battleSpeed', 'fast'), false);
});
