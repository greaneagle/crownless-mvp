// P12-01: debug tuning stays bounded, resettable and outside every save.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, memoryStorage } = require('./helpers/load');

test('the test value starts at its production default and accepts only its declared range', () => {
  const { CL } = loadGame();
  assert.equal(CL.tuning.get('debug.testValue'), 10);
  assert.equal(CL.tuning.set('debug.testValue', 14), true);
  assert.equal(CL.tuning.get('debug.testValue'), 14);
  assert.equal(CL.diag.events.at(-1).msg, 'Debug tuning on');
  assert.equal(CL.tuning.set('debug.testValue', 20.5), false, 'off step');
  assert.equal(CL.tuning.set('debug.testValue', 21), false, 'above range');
  assert.equal(CL.tuning.set('debug.testValue', '14'), false, 'wrong kind');
  assert.equal(CL.tuning.get('debug.testValue'), 14, 'refusal changes nothing');
});

test('a reset restores defaults, including reset all', () => {
  const { CL } = loadGame();
  CL.tuning.set('debug.testValue', 14);
  CL.tuning.register('test.switch', { group: 'Test', label: 'Test switch', unit: '', help: 'Test only.', default: false, min: 0, max: 1, step: 1, kind: 'switch' });
  assert.equal(CL.tuning.set('test.switch', true), true);
  CL.tuning.reset('Test');
  assert.equal(CL.tuning.get('debug.testValue'), 10);
  assert.equal(CL.tuning.get('test.switch'), false);
  CL.tuning.set('debug.testValue', 12);
  CL.tuning.reset('all');
  assert.equal(CL.tuning.isDefault(), true);
  assert.equal(CL.tuning.overridden().length, 0);
});

test('a default getter reads the production value when it is used', () => {
  const { CL } = loadGame();
  let production = 3;
  CL.tuning.register('test.production', { group: 'Test', label: 'Production value', unit: '', help: 'Test only.', default: () => production, min: 0, max: 10, step: 1, kind: 'number' });
  production = 4;
  assert.equal(CL.tuning.get('test.production'), 4);
});

test('a saved campaign contains no tuning override', () => {
  const storage = memoryStorage();
  const { CL } = loadGame({ storage });
  CL.tuning.set('debug.testValue', 14);
  CL.save.write();
  const text = storage.getItem(CL.save.KEY);
  assert.ok(text);
  assert.equal(text.includes('debug.testValue'), false);
  assert.equal(text.includes('tuning'), false);
  const again = loadGame({ storage }).CL;
  assert.equal(again.tuning.get('debug.testValue'), 10);
});

test('a debug battle report identifies active tuning', () => {
  const { CL } = loadGame();
  CL.dev = true;
  CL.tuning.set('debug.testValue', 14);
  CL.combat.startBattle();
  const report = CL.report.read(CL.game, { win: true, fallen: 0, wounded: 0 });
  assert.match(report.tuning, /Debug tuning on: Test value: 14 points/);
});
