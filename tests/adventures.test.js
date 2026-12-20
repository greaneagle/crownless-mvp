// P13-12: the six short adventures, one in each kingdom (data/quests.js sq_cups … sq_letter; their people
// are the dialogues `adv_…`). Each is walked through the real systems by a small bot, every choice taken.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, loadContent } = require('./helpers/load');

/** quest → its kingdom, its giver's village, and the capital whose innkeeper speaks of it. */
const ADVENTURES = {
  sq_cups: { realm: 'valedorn', at: 'oakford', capital: 'stonebridge', word: /Osric in Oakford/ },
  sq_pollo: { realm: 'aurelian', at: 'redfield', capital: 'eastwatch', word: /farmer in Redfield/ },
  sq_store: { realm: 'hrothmark', at: 'eldmoor', capital: 'hrothgard', word: /Eldmoor/ },
  sq_wind: { realm: 'vessaro', at: 'marenna', capital: 'vessara', word: /Marenna/ },
  sq_answer: { realm: 'ostrand', at: 'thornby', capital: 'harrowgate', word: /Thornby/ },
  sq_letter: { realm: 'saltreach', at: 'marlow', capital: 'calder', word: /Marlow/ },
};
const IDS = Object.keys(ADVENTURES);

function camp() {
  const env = loadGame({ random: () => 0.5 });
  const c = env.CL.campaign;
  c.gold = 500;
  c.food = 50;
  c.roster = [];
  for (const t of ['footman', 'footman', 'footman', 'hunter', 'hunter']) env.CL.save.addSoldier(c, t);
  return { ...env, c };
}
const go = (CL, c, sid) => {
  const s = CL.content.get('settlements', sid);
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
  CL.story.emit('enter', { settlement: sid });
};
const status = (CL, c, id) => CL.story.questStatus(c, id);
const stageOf = (CL, c, id) => CL.content.get('quests', id).stages.find((s) => s.id === CL.story.state(c).quests[id]?.stage);
const option = (v, re) => v.options.find((o) => re.test(o.text));

function beat(CL, c, tag) {
  const band = c.parties.find((p) => p.questTag === tag);
  assert.ok(band, `${tag} on the map`);
  Object.assign(c.world, { x: band.x, y: band.y, location: null });
  CL.parties.open(band.id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
}

/** Talk to the end, `pick` choosing among the options; every line shown is kept in `said`. */
function converse(CL, id, pick, said) {
  let v = CL.story.talk(id);
  for (let i = 0; v && i < 10; i++) {
    assert.ok(v.text, `${id}.${v.node}: something is said`);
    assert.doesNotMatch(v.text, /[{}]|undefined/, `${id}.${v.node}`);
    assert.ok(v.options.length, `${id}.${v.node}: a way on`);
    said.add(`${id}.${v.node}`);
    v = CL.story.choose(v, pick(v.options.filter((o) => !/can’t see this through|Go on without me/.test(o.text))).index);
  }
  assert.equal(v, null, `${id}: the talk ends`);
}

/** Take the adventure from its giver and follow the Journal to its end. */
function walk(CL, c, id, pick, said = new Set()) {
  const a = ADVENTURES[id];
  const giver = CL.content.get('quests', id).giver;
  go(CL, c, a.at);
  const offer = CL.story.talk(giver);
  said.add(`${giver}.${offer.node}`);
  CL.story.choose(offer, offer.options[0].index);
  assert.equal(status(CL, c, id), 'active', `${id} taken`);
  for (let i = 0; i < 12 && status(CL, c, id) === 'active'; i++) {
    const st = stageOf(CL, c, id);
    if (st.scene) {
      assert.equal(CL.story.scene(c), st.scene);
      converse(CL, st.scene, pick, said);
    } else if (st.band) beat(CL, c, st.band.tag);
    else {
      const mark = CL.story.marks(c).find((m) => m.quest === id);
      assert.ok(mark, `${st.id} is marked on the map`);
      Object.assign(c.world, { location: null });
      go(CL, c, mark.id);
      if (status(CL, c, id) !== 'active') break;
      if (stageOf(CL, c, id) !== st) continue; // arriving was enough
      // Whoever moves it on: the giver or one who waits here for this stage.
      const here = CL.story.peopleAt(mark.id, c).filter((t) => t.id.startsWith('adv_'));
      const who = here.find((t) => t.id !== giver) || here[0];
      assert.ok(who, `${st.id}: someone to talk to in ${mark.name}`);
      converse(CL, who.id, pick, said);
    }
    assert.ok(status(CL, c, id) !== 'active' || stageOf(CL, c, id) !== st, `${st.id}: the stage moves on`);
  }
  assert.equal(status(CL, c, id), 'done', id);
  return said;
}

test('one adventure in each kingdom, three or four stages, small pay, and none needed by the story', () => {
  const C = loadContent();
  const { CL } = loadGame();
  for (const [id, a] of Object.entries(ADVENTURES)) {
    const q = C.quests[id];
    assert.equal(q.side, true);
    assert.ok(q.stages.length >= 3 && q.stages.length <= 4, `${id}: ${q.stages.length} stages`);
    const t = C.dialogue[q.giver];
    assert.equal(t.place, a.at);
    assert.equal(C.settlements[a.at].ownerFaction, a.realm);
    assert.deepEqual(Object.keys(q.rewards.rep), [a.realm]);
    assert.ok((q.rewards.gold || 0) <= 40 && q.rewards.renown <= 6 && q.rewards.xp <= 40, `${id}: no more than a contract`);
  }
  assert.equal(new Set(Object.values(ADVENTURES).map((a) => a.realm)).size, 6);
  for (const q of Object.values(C.quests).filter((x) => !x.side)) for (const id of IDS) assert.equal(JSON.stringify(q).includes(id), false);
  // Nobody speaks of them while the opening runs.
  const c = CL.campaign;
  CL.story.state(c).quests.q0 = { status: 'active', stage: 'q0_ask', startedDay: 0, notes: [] };
  for (const a of Object.values(ADVENTURES)) assert.equal(CL.story.peopleAt(a.at, c).some((t) => t.id.startsWith('adv_')), false);
});

test('each is walked through to its end by many ways, paid once, and every line comes up', () => {
  const said = new Set();
  for (const id of IDS) {
    for (const way of [0, 1, 2]) {
      const { CL, c } = camp();
      const q = CL.content.get('quests', id);
      const [realm] = Object.keys(q.rewards.rep);
      const rep = c.reputation[realm];
      const xp = c.character.xp;
      // The first talk's choice by `way`; the last option of the rest, then the first.
      walk(CL, c, id, (o) => o[Math.min(way, o.length - 1)], said);
      assert.equal(c.reputation[realm], rep + q.rewards.rep[realm], `${id}: standing`);
      assert.ok(c.character.xp > xp || c.character.level > 1);
      assert.equal(c.parties.some((p) => String(p.questTag || '').startsWith(id)), false, 'its band is gone');
      // Afterwards the giver has a word, and no second pay.
      go(CL, c, ADVENTURES[id].at);
      const after = CL.story.talk(q.giver);
      assert.equal(after.node, 'after');
      assert.ok(after.text);
      said.add(`${q.giver}.after`);
      const gold = c.gold;
      CL.story.choose(after, 0);
      assert.equal(c.gold, gold);
      assert.equal(CL.story.journal(c).find((r) => r.id === id).side, true);
    }
  }
  const C = loadContent();
  const all = Object.values(C.dialogue).filter((t) => t.id.startsWith('adv_')).flatMap((t) => Object.keys(t.nodes).map((n) => `${t.id}.${n}`));
  // What is only said when a talk is cut short or given up, checked below.
  assert.deepEqual(all.filter((n) => !said.has(n) && !/\.(waiting|left|hat)$/.test(n)), []);
});

test('each can be refused and asked for again, or given up, and then it is over', () => {
  for (const id of IDS) {
    const { CL, c } = camp();
    const giver = CL.content.get('quests', id).giver;
    go(CL, c, ADVENTURES[id].at);
    let v = CL.story.talk(giver);
    assert.equal(CL.story.choose(v, v.options.at(-1).index), null);
    assert.equal(status(CL, c, id), 'unstarted', `${id} refused`);
    v = CL.story.talk(giver);
    CL.story.choose(v, v.options[0].index);
    assert.equal(status(CL, c, id), 'active');
    v = CL.story.talk(giver);
    assert.equal(v.node, 'waiting');
    const rep = JSON.stringify(c.reputation);
    v = CL.story.choose(v, option(v, /can’t see this through/).index);
    assert.equal(v.node, 'left');
    assert.equal(status(CL, c, id), 'failed');
    assert.equal(JSON.stringify(c.reputation), rep, 'nobody holds it against you');
    assert.equal(CL.story.talk(giver).node, 'left');
    assert.equal(c.parties.some((p) => String(p.questTag || '').startsWith(id)), false);
  }
});

test('The Winter Store: what you decide about the grain is what Yrsa speaks of', () => {
  for (const [pick, word] of [[/goes back. All/, /Thirty sacks/], [/Keep ten/, /Twenty sacks/], [/Load up/, /eleven strange children/]]) {
    const { CL, c } = camp();
    go(CL, c, 'eldmoor');
    CL.story.choose(CL.story.talk('adv_yrsa'), 0);
    beat(CL, c, 'sq_store_raiders');
    assert.equal(CL.story.scene(c), 'adv_asgeir');
    let v = CL.story.talk('adv_asgeir');
    v = CL.story.choose(v, option(v, pick).index);
    CL.story.choose(v, v.options[0].index);
    go(CL, c, 'eldmoor');
    assert.match(CL.story.talk('adv_yrsa').text, word);
  }
});

test('A Jar of Fair Wind: Fabrizio may be sent on alone, and dinner waits for nobody else', () => {
  const { CL, c } = camp();
  go(CL, c, 'marenna');
  CL.story.choose(CL.story.talk('adv_fabrizio'), 0);
  CL.story.setStage(c, 'sq_wind', 'sq_wind_dinner');
  const v = CL.story.talk('adv_fabrizio');
  assert.equal(v.node, 'hat');
  assert.equal(CL.story.choose(v, option(v, /without me/).index).node, 'left');
  assert.equal(status(CL, c, 'sq_wind'), 'failed');
});

test('each capital’s innkeeper speaks of it first, until it is taken', () => {
  for (const [id, a] of Object.entries(ADVENTURES)) {
    const { CL, c } = camp();
    const line = () => {
      go(CL, c, a.capital);
      CL.town.enter(a.capital);
      CL.town.open(CL.game.town.npcs.find((n) => n.role === 'innkeeper'));
      return CL.game.talk.line;
    };
    assert.match(line(), a.word, id);
    CL.town.open(CL.game.town.npcs.find((n) => n.role === 'innkeeper'));
    assert.doesNotMatch(CL.game.talk.line, a.word, 'once a visit');
    CL.story.apply([{ start: id }], c);
    assert.equal(status(CL, c, id), 'active');
    assert.doesNotMatch(line(), a.word, `${id}: taken`);
  }
});

test('a node that tells as well as speaks marks its own speech, every quote closed', () => {
  // The panel puts the words in quotes unless they hold their own (js/ui.js): so no telling may go unmarked.
  for (const t of Object.values(loadContent().dialogue)) {
    for (const [id, n] of Object.entries(t.nodes)) {
      const words = [n.text].flat().map((e) => e.text || e).join(' ');
      let open = 0;
      for (const ch of words) {
        if (ch === '“') open++;
        if (ch === '”') open--;
        assert.ok(open === 0 || open === 1, `${t.id}.${id}: quotes`);
      }
      assert.equal(open, 0, `${t.id}.${id}: every quote closed`);
      if (t.id.startsWith('adv_') && !words.includes('“')) assert.doesNotMatch(words, /, (he|she) says\b|says [A-Z][a-z]+\.|^(He|She) (nods|looks|laughs|puts)\b/, `${t.id}.${id}: telling without quotes`);
    }
  }
});

test('content checks: a townsperson’s lines and a stage’s mark name what exists', () => {
  const problems = (edit) => {
    const C = JSON.parse(JSON.stringify(loadContent()));
    edit(C);
    const out = [];
    loadGame().CL.story.validate(C, (e) => out.push(e));
    return out.join('\n');
  };
  const inn = (C) => C.town_hubs.stonebridge.npcs.find((n) => n.role === 'innkeeper');
  assert.equal(problems(() => {}), '');
  assert.match(problems((C) => { inn(C).lines = [{ if: { quest: 'sq_cups', is: 'unstarted' }, text: 'x' }]; }), /needs a plain line/);
  assert.match(problems((C) => { inn(C).lines[0] = { text: 'x' }; }), /a line is words, or \{ if, text \}/);
  assert.match(problems((C) => { inn(C).lines[0] = { if: { quest: 'nope', is: 'done' }, text: 'x' }; }), /nope/);
  assert.match(problems((C) => { C.quests.sq_cups.stages[0].mark = 'atlantis'; }), /mark needs a known place, not atlantis/);
});
