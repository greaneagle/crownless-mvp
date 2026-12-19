// P13-08: the companions' voices in a long campaign. The campaign bot plays 90 days with all four
// companions (Mara, Sigrun, Iacopo, Livia): remarks come, from each of them, never the same line twice
// in a row, at most one a day for each speaker, and each line after its rest.   npm run test:slow
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeBot } = require('../helpers/campaign-bot');
const { newCampaign } = require('../../scripts/simulate-campaign');

test('P13-08: a 90-day bot campaign with every companion: remarks come, none twice in a row, one a day each', () => {
  const { CL } = newCampaign(13);
  const c = CL.campaign;
  c.gold += 3000; // wages for four companions as well as the company
  assert.equal(CL.companion.join(c, 'mara'), true);
  for (const id of ['sigrun', 'iacopo', 'livia']) assert.equal(CL.retinue.join(c, id), true, `${id} joins`);
  const said = [];
  const log = CL.diag.log;
  CL.diag.log = (lvl, msg, d) => {
    if (msg === 'Remark') said.push({ ...d, day: CL.campaign.day });
    return log.call(CL.diag, lvl, msg, d);
  };
  const s = makeBot(CL, { roam: true }).play(90);
  CL.diag.log = log;
  assert.equal(s.stuck, 0, 'the bot never stalled');
  assert.ok(CL.campaign.day >= 90, `reached day 90 (day ${CL.campaign.day.toFixed(1)})`);
  const R = CL.content.table('remarks');
  const by = {};
  for (const r of said) by[r.who] = (by[r.who] || 0) + 1;
  const events = {};
  for (const r of said) events[r.on] = (events[r.on] || 0) + 1;
  console.log(`${said.length} remarks in 90 days; by speaker ${JSON.stringify(by)}; by event ${JSON.stringify(events)}; ${new Set(said.map((r) => r.id)).size} different lines`);
  assert.ok(said.length >= 20, `remarks come (${said.length})`);
  for (const who of ['mara', 'sigrun', 'iacopo', 'livia']) {
    const still = who === 'mara' ? CL.companion.has(c, 'mara') : Boolean(CL.retinue.find(c, who));
    if (still) assert.ok(by[who] >= 1, `${who} speaks`);
  }
  for (let i = 1; i < said.length; i++) assert.notEqual(said[i].id, said[i - 1].id, `the same line twice in a row: ${said[i].id} on day ${said[i].day.toFixed(2)}`);
  const days = new Set();
  for (const r of said) {
    const k = `${r.who}:${Math.floor(r.day)}`;
    assert.ok(!days.has(k), `${r.who} spoke twice on day ${Math.floor(r.day)}`);
    days.add(k);
  }
  const last = {};
  for (const r of said) {
    if (last[r.id] != null) assert.ok(r.day - last[r.id] >= (R[r.id].cooldown ?? 7) - 1e-9, `${r.id} said again after ${(r.day - last[r.id]).toFixed(2)} days`);
    last[r.id] = r.day;
  }
  // Every line's words come out whole: no placeholder left unfilled.
  for (const r of said) assert.doesNotMatch(r.text, /\{\w+\}/, r.text);
});
