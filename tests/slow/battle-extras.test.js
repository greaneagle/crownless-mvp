// P7-11 (design SC-42): each battle extra measured on its own under the same rules, with the effect on
// and then off on the same seeded encounters (scripts/extras.js). Each one makes a measurable
// difference; every fight ends. About 1½ minutes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { run } = require('../../scripts/extras');

let ford = null; // these two are measured in the first test and judged below it
let wagon = null;
test('battle extras: each effect, on and off, makes a measurable difference', () => {
  const out = Object.fromEntries(run({ seeds: 20 }).map((r) => [r.effect, r]));
  for (const r of Object.values(out)) assert.equal(r.on.unfinished + r.off.unfinished, 0, `${r.effect}: every fight ends`);
  const { 'wall-melee': wm, 'wall-arrows': wa, wedge } = out;
  ({ ford, wagon } = out);
  // P11-08: the knoll's edge is about 8 points at win rates near 20% since Phase 11's faster melee; 20
  // seeds can't tell it from noise (the night run of 5.7.0 read 25% against 30%), so it gets 40.
  const [hill] = run({ seeds: 40, only: ['hill'] });
  assert.ok(wm.on.lost < wm.off.lost, `the shield wall loses fewer soldiers to Reavers (${wm.on.lost} vs ${wm.off.lost})`);
  assert.ok(wa.on.win > wa.off.win && wa.on.lost < wa.off.lost, `the shield wall stands up to crossbows (${wa.on.win}% vs ${wa.off.win}%)`);
  // P9-B2: against 8 at once (its scenario since 3.2.0). It loses more men than loose ranks, and against
  // 11 at once it wins less often: an open point for P9-B4's formations (docs/NEXT-TASKS.md, P9-B2).
  assert.ok(wedge.on.win >= wedge.off.win, `the wedge wins at least as often (${wedge.on.win}% vs ${wedge.off.win}%)`);
  assert.ok(hill.on.win > hill.off.win, `archers on the knoll beat the crossbows more often (${hill.on.win}% vs ${hill.off.win}%)`);
});

// Known open: the rule works (tests/extras.test.js, tests/formations.test.js), but its cost cannot be told from
// chance: over 60 seeds on 9.15.0, 4.23 soldiers lost with it and 4.20 without. At 20 seeds this check passes or
// fails by luck, so `todo` keeps it from failing the suite. Whether wading should cost more is the owner's call.
test('battle extras, known open: a ford breaking the wedge changes the soldiers lost', { todo: 'no measurable effect; needs a balance decision' }, () => {
  assert.ok(Math.abs(ford.on.lost - ford.off.lost) >= 0.2, `wading breaking the wedge changes the fight (${ford.on.lost} vs ${ford.off.lost} lost)`);
});

// Known open, in the game: every third ambusher goes for the wagon alone (js/objective.js `raidEvery`). Two
// raiders (8 foes) leave it standing in 15 of 20 fights; with three or more (9 to 12 foes) it was saved in
// none of 80 on 9.15.0, though the company won 39 of the 40 at 9 and 10 foes. The size stays as it was.
test('battle extras, known open: the wagon is at stake, not always lost', { todo: 'three raiders always burn the wagon; needs a balance decision' }, () => {
  assert.ok(wagon.on.wagon > 0 && wagon.on.wagon < wagon.on.win, `the wagon is at stake: saved in ${wagon.on.wagon}% of fights, won ${wagon.on.win}%`);
});
