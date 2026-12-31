// P17-29: the story's end (js/ending.js): every ending, from every kingdom, for a small and a large company,
// with and without companions: whole pages, no empty names, no open placeholders, and it survives a save.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const KEYS = ['crown', 'rival', 'compromise'];
const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];

function campaign(realm, { soldiers = 3, mates = [], fallen = 0, origin = 'farmhand' } = {}) {
  const { CL } = loadGame({ party: false });
  CL.game.newGame = true;
  CL.character.begin({ name: 'Tester', origin, realm, plain: true });
  const c = CL.campaign;
  assert.equal(c.startRealm, realm);
  for (const id of mates) assert.ok(id === 'mara' ? CL.companion.join(c, id) : CL.retinue.join(c, id), id);
  for (let i = 0; i < soldiers + fallen; i++) CL.save.addSoldier(c, i % 2 ? 'hunter' : 'footman');
  for (let i = 0; i < fallen; i++) CL.events.emit(c, 'SoldierKilled', { soldier: c.roster.pop(), encounterName: 'The Cart Robbers', win: true, kills: 0 });
  return { CL, c };
}
function finish(CL, c, key) {
  CL.story.state(c).quests.q4 = { status: 'active', stage: 'q4_terms', notes: [], startedDay: 0, stageDay: 0 };
  CL.story.apply([{ complete: 'q4' }, { ending: key, quest: 'q4' }], c, { quest: 'q4' });
  return CL.ending.of(c);
}
/** Every word a player reads. */
const words = (t) => [t.title, t.hero, t.who, ...t.pages.map((p) => p.text), ...t.became.flatMap((b) => [b.name, b.text]), ...t.served, ...t.fell.map((f) => f.name)];

test('P17-29: the six kingdoms are the ones a story can begin in', () => {
  const { CL } = campaign('valedorn');
  assert.deepEqual([...CL.story.startRealms()], REALMS);
});

for (const realm of REALMS) {
  test(`P17-29: all three endings read whole from ${realm}`, () => {
    for (const key of KEYS) {
      for (const o of [{ soldiers: 0 }, { soldiers: 3, fallen: 1 }, { soldiers: 40, fallen: 70, mates: ['mara', 'sigrun', 'livia'] }]) {
        const { CL, c } = campaign(realm, o);
        const before = JSON.stringify(c.rng);
        const t = finish(CL, c, key).tale;
        const at = `${realm} ${key} ${JSON.stringify(o)}`;
        assert.equal(JSON.stringify(c.rng), before, `${at}: it rolls nothing`);
        assert.ok(t.pages.length >= 3 && t.pages.length <= 4, at);
        for (const w of words(t)) {
          assert.ok(w?.trim(), `${at}: an empty name or line`);
          assert.doesNotMatch(w, /[{}]|undefined|null|NaN/, at);
        }
        assert.deepEqual(['giver', 'witness', 'driver'].filter((k) => !t.became.some((b) => b.who === k)), [], at);
        assert.deepEqual(Array.from(t.became, (b) => b.who).filter((k) => CL.content.table('companions')[k]), o.mates || [], at);
        assert.equal(t.served.length, c.roster.length, at);
        assert.equal(t.lost, o.fallen || 0, at);
        assert.ok(t.fell.length <= 60, at);
        assert.ok(t.joined >= t.served.length + t.lost - 1, `${at}: ${t.joined}`);
        assert.ok(t.days >= 1 && t.places >= 1, at);
        assert.doesNotMatch(CL.ending.text(t), /[{}]|undefined|null|NaN/, at);
      }
    }
  });
}

test('P17-29: what became of them depends on what you did', () => {
  const { CL, c } = campaign('valedorn', { soldiers: 1 });
  const F = CL.story.state(c).flags;
  const line = (who) => CL.ending.facts(c, 'q4', 'crown').became.find((b) => b.who === who)?.text;
  assert.match(line('witness'), /still watches the road/); // never joined
  CL.story.apply([{ recruit: '@crown', name: '@witness' }], c, {});
  const s = c.roster.find((x) => x.id === F.witness_id);
  assert.ok(s, 'the witness is known by number, not by name');
  s.name = 'Longshanks';
  assert.match(line('witness'), /still rides with you/);
  F.witness_word = 'stay';
  assert.match(line('witness'), /stayed, as you asked/);
  c.roster.splice(c.roster.indexOf(s), 1);
  CL.events.emit(c, 'SoldierKilled', { soldier: s, encounterName: 'The Cart Robbers', win: true, kills: 0 });
  assert.match(line('witness'), /did not come home/);
  const seen = new Set();
  for (const w of [null, 'axle', 'road', 'home']) {
    F.driver_word = w;
    seen.add(line('driver'));
  }
  assert.equal(seen.size, 4);
  F.giver_word = 'promised';
  assert.match(line('giver'), /as you promised/);
  F.mara_gone = 'fell';
  F.mara_joined = true;
  assert.match(line('mara'), /help came too late/);
});

test('P17-29: the end survives a save, a long chronicle and a broken file', () => {
  const { CL, c } = campaign('hrothmark', { soldiers: 5, fallen: 2, mates: ['mara'] });
  const e = finish(CL, c, 'compromise');
  for (let i = 0; i < 400; i++) CL.chronicle.add(c, { day: c.day, kind: 'holding', place: 'greywall', to: i % 2 ? 'valedorn' : 'aurelian' });
  assert.equal(CL.ending.of(c), e, 'never folded away');
  const s = { chronicle: null, honour: null };
  CL.chronicle.sanitize(s, JSON.parse(JSON.stringify({ chronicle: c.chronicle, honour: c.honour })));
  const back = s.chronicle.find((x) => x.kind === 'ending');
  assert.deepEqual(JSON.parse(JSON.stringify(back.tale)), JSON.parse(JSON.stringify(e.tale)));
  assert.equal(back.ending, 'compromise');
  assert.match(CL.chronicle.text(back), /The story ended: The Road Peace\./);
  for (const bad of [null, {}, { quest: 'q4', ending: 'nope', tale: e.tale }, { quest: 'q4', ending: 'crown', tale: {} }, { quest: 'q4', ending: 'constructor', tale: e.tale }]) assert.equal(CL.ending.sanitize(bad), null);
  const odd = CL.ending.sanitize({ quest: 'q4', ending: 'crown', tale: { pages: [{ scene: 'fort', text: 'x' }, { scene: 'moon', text: 'y' }], became: [{ who: 'toString', name: 'a', text: 'b' }], served: [1, 'Ann'], days: -4, lost: 'x' } });
  assert.deepEqual([odd.tale.pages.length, odd.tale.became, [...odd.tale.served], odd.tale.days, odd.tale.lost].map((x) => JSON.stringify(x)), ['1', '[]', '["Ann"]', '0', '0']);
});

test('P17-29: battles, victories and soldiers are counted for the whole campaign', () => {
  const { CL, c } = campaign('valedorn', { soldiers: 0 });
  const was = { ...c.honour.tally };
  CL.events.emit(c, 'BattleResolved', { win: true, killed: [], kills: 0 });
  CL.events.emit(c, 'BattleResolved', { win: false, killed: [], kills: 0 });
  assert.deepEqual([c.honour.tally.battles - was.battles, c.honour.tally.won - was.won], [2, 1]);
  const s = { chronicle: null, honour: null };
  CL.chronicle.sanitize(s, {}); // a save from before the count
  assert.deepEqual({ ...s.honour.tally }, { battles: 0, won: 0, joined: 0 });
});

test('P17-29: the three of the opening meet you once each, at their own step', () => {
  const { CL, c } = campaign('valedorn', { soldiers: 1 });
  const S = CL.story;
  const step = (q, stage) => (S.state(c).quests = { [q]: { status: 'active', stage, notes: [], startedDay: 0, stageDay: 0 } });
  assert.equal(S.meeting(c), null);
  for (const [q, stage, who] of [['q2', 'q2_choose', 'road_driver'], ['q4', 'q4_declare', 'road_witness'], ['q4', 'q4_terms', 'road_giver']]) {
    step(q, stage);
    assert.equal(S.meeting(c), who);
    S.met(c, who);
    assert.equal(S.meeting(c), null, 'only once');
  }
  delete S.state(c).flags.met_road_witness;
  S.state(c).flags.witness_id = 999;
  c.honour.list.push({ id: 999, name: 'Tam', troop: 'levy', joined: 0, left: 1, how: 'fell', foe: null, battles: 1, kills: 0 });
  step('q4', 'q4_declare');
  assert.equal(S.meeting(c), null, 'the dead do not come');
});
