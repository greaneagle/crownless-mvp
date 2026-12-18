// P10-05: every origin, from every kingdom, played by the story bot through its opening; each ends
// within the band set in data (data/origins.js `origin_rules.band`). P13-05: the opening is the rescue
// (q0) for every origin, ending with the sealed letter and the delivery (Q1). One table of the end state
// with each origin's edge and its worth (gold + 15 a soldier + worn gear), printed for the balance check.
// P13-06: and no world encounter before the handoff, in all the starts.
//   npm run test:slow
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign, mulberry } = require('../../scripts/simulate-campaign');
const { makeStoryBot } = require('../helpers/story-bot');
const { endState } = require('../helpers/origins');

const { CL: CL0 } = require('../helpers/load').loadGame();
const REALMS = Array.from(CL0.story.startRealms());
const ORIGINS = Object.keys(CL0.content.table('origins'));
const BAND = CL0.content.get('origin_rules', 'band');

test(`every origin, from every kingdom, through the rescue to the delivery within the band (${ORIGINS.length} × ${REALMS.length})`, () => {
  const out = [];
  let seed = 1;
  for (const origin of ORIGINS) {
    for (const realm of REALMS) {
      const { CL } = newCampaign(seed, origin, { realm, plain: false });
      // P13-06: no world encounter before the handoff: only the story's own bands may catch the company.
      const caught = [];
      const open = CL.parties.open;
      CL.parties.open = (id, o) => {
        const p = CL.campaign.parties.find((x) => x.id === id);
        if (o?.caught && p && !p.questTag && CL.story.openingOn(CL.campaign)) caught.push(p.template);
        return open(id, o);
      };
      // A new player's way through it: the rescue's steps and nothing else (the bot saves and reloads too).
      // Its fights are won: the band measures the origins, not the luck of a lost fight.
      const r = makeStoryBot(CL, mulberry(seed * 29 + 3), { until: (x) => CL.story.questStatus(x, 'q0') === 'done', focus: 'q0', winChance: 1 }).play(300);
      const c = CL.campaign;
      assert.ok(r.finished, `${origin} in ${realm}: the rescue never ended\n${r.trace.slice(-10).join('\n')}`);
      assert.deepEqual(caught, [], `${origin} in ${realm}: a world encounter before the handoff`);
      assert.equal(CL.story.questStatus(c, 'q1'), 'active', `${origin} in ${realm}: the rescue leads into the delivery`);
      assert.equal(c.inventory.sealed_letter, 1, `${origin} in ${realm}: one sealed letter`);
      assert.equal(CL.story.state(c).flags.origin_done, true);
      const s = endState(CL, c);
      out.push({ origin, realm, ...s, worth: s.gold + 15 * s.soldiers + s.gear, edge: CL.content.get('origins', origin).edge.split(':')[0] });
      for (const k of Object.keys(BAND).filter((x) => x !== 'id')) {
        assert.ok(s[k] >= BAND[k][0] && s[k] <= BAND[k][1], `${origin} in ${realm}: ${k} ${s[k]} outside ${BAND[k].join('–')}`);
      }
      seed++;
    }
  }
  console.table(out);
});
