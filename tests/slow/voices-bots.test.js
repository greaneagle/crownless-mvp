// P13-V · The voices in every career style (scripts/voices.js): the bot plays with all four companions,
// saved and reloaded halfway. Nobody says two things on a day, no line comes back within a week, every
// word is filled in, and the voices stay a small part of the save. Twenty days each here; the 180-day
// runs are in docs/PHASE-13-VALIDATION.md (node scripts/voices.js).   npm run test:slow
const test = require('node:test');
const assert = require('node:assert/strict');
const { measure, STYLES } = require('../../scripts/voices');

for (const style of STYLES) {
  test(`P13-V: the voices of a ${style} career, 20 days`, () => {
    const v = measure(style, 20);
    console.log(JSON.stringify(v));
    assert.ok(v.day >= 20 - 0.01 && v.stuck === 0 && v.invariants === 0 && v.resumed, 'the campaign ran');
    assert.ok(v.remarks >= 3, `somebody speaks (${v.remarks})`);
    assert.equal(v.twiceADay, 0, 'one remark a day for each speaker');
    assert.equal(v.twiceAWeek, 0, 'no line twice in a week');
    assert.equal(v.unfilled, 0, 'every word filled in');
    assert.equal(v.lordsTwiceADay, 0, 'one lord a day');
    assert.ok(v.voicesKB < 20, `${v.voicesKB} KB of the save`);
  });
}
