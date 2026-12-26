// P17-00: the first-hour script's own sums (scripts/first-hour.js). The play itself needs a browser: run the script.
const test = require('node:test');
const assert = require('node:assert/strict');
const { wordsIn, fightRow, weakFight, summary } = require('../scripts/first-hour');

test('P17-00: words are counted as a reader would', () => {
  assert.equal(wordsIn('“Not this way,” says Tam. “The old mill lies north-east.”'), 10);
  assert.equal(wordsIn('I’ll see to it · 3 soldiers'), 6);
  assert.equal(wordsIn('▶ − +'), 0);
  assert.equal(wordsIn(null), 0);
});

/** A fight as the page's reader leaves it. */
const fight = (more = {}) => ({
  win: true, end: 8, contact: 2, taken: 1,
  moment: { move: 0.1, attack: 2.5, block: 3 },
  shown: { move: 0, attack: 2, block: 3.5, hold: 1 },
  orders: [{ t: 2, order: 'hold' }],
  tally: { swings: 4, landed: 2, blocks: 0 },
  covered: { hero: 1, foe: 2, either: 2.5 }, card: 5,
  ...more,
});

test('P17-00: a fight’s walk, contact, lessons, and each prompt against its moment', () => {
  const r = fightRow(fight());
  assert.deepEqual([r.walk, r.contact, r.blows, r.landed, r.blocked, r.taken, r.orders], [2, 6, 4, 2, 0, 1, 1]);
  assert.deepEqual(r.lessons, { move: true, strike: true, block: false, order: true });
  assert.equal(r.prompts.attack.beforeItsMoment, true);
  assert.equal(r.prompts.block.beforeItsMoment, false, 'shown after the first blow had landed');
  assert.equal(r.prompts.charge, null, 'never shown');
  assert.equal(fightRow(fight({ contact: null })).contact, 0, 'a fight without a blow has no contact');
});

test('P17-00: a kingdom counts once, and once any of its origins shows the fault', () => {
  const goal = (over) => ({ underCard: over, tappable: !over, under: [], clear: !over });
  const row = (realm, origin, over) => ({
    realm, origin, screen: 'phone', taps: { village: 4 }, fight: fightRow(fight()),
    beats: [{ beat: 'map opens', goal: goal(over), covers: over ? ['goal'] : [], missing: [], cards: 1, card: { title: 'T', words: 9 } }],
  });
  const s = summary([row('hrothmark', 'traveller', true), row('hrothmark', 'farmhand', false), row('vessaro', 'farmhand', false)]);
  assert.equal(s['phone: goal covered as the map opens, card or panel'], '1 of 2');
  assert.equal(s['Longest card, words'], '9 (T, map opens)');
});

test('P17-00: the weak pilot’s fight ends, and is the same again with the same seed', () => {
  assert.deepEqual(weakFight(7), weakFight(7));
});
