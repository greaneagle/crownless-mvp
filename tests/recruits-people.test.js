// P17-13: who to hire (a line, a role, the way up, what the company lacks, why nobody can join), and the
// one order of people: a quest, a payment, news, services, others, with the same words everywhere.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (x) => JSON.parse(JSON.stringify(x));
const game = () => loadGame({ random: () => 0.5 }).CL;
const soldiers = (CL, c, ...troops) => {
  c.roster = [];
  for (const t of troops) CL.save.addSoldier(c, t);
};

test('every troop has a role in a word and a short line on what they are good and bad at', () => {
  const CL = game();
  for (const t of Object.values(CL.content.table('troops'))) {
    if (t.id === 'hero') continue;
    const h = CL.troopTree.hireCard(t.id);
    assert.ok(Object.values(CL.troopTree.ROLE_WORDS).includes(h.role), `${t.id}: role ${h.role}`);
    assert.match(h.line, /^[A-Z].+\. ?.*\.$/, `${t.id}: a line`);
    assert.ok(h.line.length <= 80, `${t.id}: ${h.line.length} letters`);
    assert.ok(h.gear, `${t.id}: gear`);
  }
});

test('the card tells the wage, what they become and the whole way up, and teaches the troop tree nothing', () => {
  const CL = game();
  const known = plain(CL.campaign.troopKnowledge || {});
  const h = CL.troopTree.hireCard('levy');
  assert.equal(h.wage, '3 crowns a week');
  assert.equal(h.becomes, 'Becomes Footman or Hunter.');
  assert.deepEqual(plain(h.ways), ['Footman (40 XP, 25 crowns), then Guard (100 XP, 60 crowns)', 'Footman (40 XP, 25 crowns), then Rider (100 XP, 90 crowns)', 'Hunter (40 XP, 25 crowns), then Longbowman (100 XP, 60 crowns)']);
  assert.equal(CL.troopTree.hireCard('guard').becomes, 'Already at the top of their line.');
  assert.deepEqual(plain(CL.campaign.troopKnowledge || {}), known);
});

test('the company’s hint is there only when it is true', () => {
  const CL = game();
  const c = CL.campaign;
  const hint = (...offers) => CL.troopTree.gapHint(c, offers);
  soldiers(CL, c, 'levy');
  assert.equal(hint('levy', 'hunter'), 'You have no archers. The Hunter here would be your first.');
  assert.equal(hint('levy'), 'You have no archers. None are for hire here.');
  soldiers(CL, c, 'levy', 'hunter');
  assert.equal(hint('levy', 'hunter'), '');
  soldiers(CL, c, 'hunter');
  assert.match(hint('levy'), /^You have no infantry\. The Levy here/);
  soldiers(CL, c);
  assert.equal(hint('levy'), '', 'an empty company needs anyone');
});

test('why nobody can join: no men, a full company, not enough money', () => {
  const CL = game();
  const c = CL.campaign;
  const sid = c.world.location;
  const stop = (...offers) => CL.troopTree.hireStop(c, sid, offers);
  soldiers(CL, c, 'levy');
  c.gold = 500;
  assert.equal(stop('levy', 'hunter'), null);
  c.gold = 4;
  assert.equal(stop('hunter', 'levy').kind, 'poor');
  assert.match(stop('hunter', 'levy').text, /^The cheapest here, a Levy, costs \d+ crowns\. You have 4\./);
  c.gold = 500;
  while (CL.party.headcount(c) < CL.party.partyCap(c)) CL.save.addSoldier(c, 'levy');
  assert.equal(stop('levy').kind, 'full');
  soldiers(CL, c, 'levy');
  CL.party.takeMen(c, sid, 1000);
  assert.equal(stop('levy').title, 'No men today');
  assert.match(CL.party.offerWords(c, sid), /More men in about/, 'and when more come');
});

test('one order of people: quest, payment, news, services, others; as they came within each', () => {
  const S = game().story;
  const p = (id, kind, service = false) => ({ id, matter: kind && { kind }, service });
  const list = [p('other'), p('inn', null, true), p('news', 'news'), p('market', null, true), p('pay', 'payment', true), p('quest', 'quest'), p('other2')];
  assert.deepEqual(plain(S.byMatter(list, (x) => x).map((x) => x.id)), ['quest', 'pay', 'news', 'inn', 'market', 'other', 'other2']);
});

test('Oswin has a quest at Eastwatch while he offers it, none while you look for the packet, and again when you have it', () => {
  const CL = game();
  const c = CL.campaign;
  const oswin = () => plain(CL.story.matter(c, 'eastwatch', { dialogue: 'caravan_master' }));
  const quest = (stage, status = 'active') => (CL.story.state(c).quests.q2 = { status, stage, notes: [], startedDay: 0, stageDay: 0 });
  assert.deepEqual(oswin(), { kind: 'quest', words: 'Quest: The Broken Seal', quest: 'q2' });
  assert.deepEqual(plain(CL.town.waiting(c, 'eastwatch'))[0], { name: 'Caravan Master Oswin', words: 'Quest: The Broken Seal' });
  quest('q2_recover');
  assert.notEqual(oswin()?.kind, 'quest');
  quest('q2_choose');
  c.inventory.courier_packet = 1;
  assert.equal(oswin().kind, 'quest');
  quest(null, 'done');
  assert.notEqual(oswin()?.quest, 'q2');
});

test('the innkeeper pays a finished contract where it was given, in the Journal’s words', () => {
  const CL = game();
  const c = CL.campaign;
  const inn = { id: 'innkeeper', action: 'tavern' };
  assert.equal(CL.story.matter(c, 'stonebridge', inn), null);
  assert.equal(CL.contracts.accept(c, 'stonebridge').ok, true);
  c.contract.status = 'done';
  assert.equal(CL.story.matter(c, 'stonebridge', inn).words, 'Collect your pay');
  assert.equal(CL.story.matter(c, 'eastwatch', inn), null);
  const rows = CL.journal.glance(c);
  assert.match(rows.find((r) => r.key === 'people').text, /\(Collect your pay\)/);
  assert.match(rows.find((r) => r.key === 'contract').text, /collect your pay/);
});

test('in the streets everyone carries the same mark as on the page', () => {
  const CL = game();
  const c = CL.campaign;
  c.world.location = 'eastwatch';
  assert.equal(CL.town.enter('eastwatch'), true);
  const marked = () => CL.game.town.npcs.filter((n) => n.matter).map((n) => ({ name: n.name, words: n.matter.words }));
  assert.deepEqual(plain(marked()), plain(CL.town.waiting(c, 'eastwatch')));
  CL.story.state(c).quests.q2 = { status: 'active', stage: 'q2_recover', notes: [], startedDay: 0, stageDay: 0 };
  CL.town.refresh();
  assert.ok(!marked().some((m) => /Broken Seal/.test(m.words)), 'the mark goes when the step is taken');
});
