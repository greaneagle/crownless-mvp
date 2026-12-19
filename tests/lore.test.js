// P13-11 · Regional lore and town voices: an entry for every land, the Lore page's lands (once you have
// been there), the towns' greetings, the news's local turns of phrase, the save and the content checks.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (v) => JSON.parse(JSON.stringify(v));
const game = () => {
  const { CL } = loadGame({ party: true });
  return { CL, c: CL.campaign, L: CL.content.table('lore') };
};

test('every kingdom and free city of the world has its lore, each in its own words', () => {
  const { CL, L } = game();
  assert.deepEqual(Object.keys(L).sort(), [...CL.world.map().factions].sort());
  const all = Object.values(L).flatMap((l) => [l.history, l.saying, ...l.customs, ...l.greet, l.turns.loss, l.turns.cheer]);
  assert.equal(new Set(all).size, all.length);
  for (const s of Object.values(CL.content.table('settlements'))) assert.ok(CL.journal.loreAt(s.id), `${s.id} lies in a land with lore`);
});

test('the Lore page: a land opens once you have been to any place in it, and a conquest does not change it', () => {
  const { CL, c } = game();
  c.world.location = null;
  CL.story.state(c).words.visited = [];
  assert.deepEqual(plain(CL.journal.lore(c).known.map((l) => l.id)), ['valedorn'], 'the land you began in');
  assert.equal(CL.journal.lore(c).unseen.length, 7);
  CL.story.emit('enter', { settlement: 'birkholm' }); // a village of Hrothmark
  const known = () => plain(CL.journal.lore(c).known.map((l) => l.id));
  assert.deepEqual(known(), ['valedorn', 'hrothmark']);
  assert.equal(CL.journal.lore(c).known[1].name, 'Kingdom of Hrothmark');
  assert.ok(!CL.journal.lore(c).unseen.includes('Kingdom of Hrothmark'));
  c.world.location = 'merrow';
  assert.deepEqual(known(), ['valedorn', 'hrothmark', 'merrow'], 'where you stand counts');
  CL.realm.transfer(c, 'birkholm', { holder: 'player', willing: true, reason: 'test' });
  assert.deepEqual(known(), ['valedorn', 'hrothmark', 'merrow']);
});

test('the towns: each person greets you in their land’s way, once a visit; neighbours differ', () => {
  const { CL, c, L } = game();
  for (const hub of Object.values(CL.content.table('town_hubs'))) {
    c.world.location = hub.settlement;
    CL.town.enter();
    const land = L[CL.content.get('settlements', hub.settlement).ownerFaction];
    const said = new Set();
    for (const n of CL.game.town.npcs.filter((x) => x.action !== 'leave' && !x.dialogue)) {
      CL.town.open(n);
      const first = CL.game.talk.line;
      const g = land.greet.find((x) => first.startsWith(`${x} `));
      assert.ok(g, `${hub.id} ${n.id}: ${first}`);
      said.add(g);
      CL.town.open(n);
      assert.ok(!land.greet.some((x) => CL.game.talk.line.startsWith(x)), 'not twice');
    }
    assert.equal(said.size, 2, `${hub.id} uses both greetings`);
  }
});

test('the news takes a local turn where one fits, and not again while it is still on the page', () => {
  const { CL, c, L } = game();
  const N = CL.news;
  c.news = N.blank(c.day);
  const tell = (kind, data) => {
    c.news.events = [];
    N.record(c, kind, data);
    return N.bulletin(c).text;
  };
  assert.ok(tell('caravan_lost', { place: 'birkholm', dest: 'hrothgard', good: 'salt', faction: 'hrothmark' }).endsWith(L.hrothmark.turns.loss));
  assert.ok(!tell('patrol_beaten', { place: 'eldmoor', faction: 'hrothmark' }).includes(L.hrothmark.turns.loss), 'said lately');
  assert.ok(tell('player_deed', { place: 'calder' }).endsWith(L.saltreach.turns.cheer));
  const war = tell('war_declared', { faction: 'valedorn', other: 'aurelian', place: 'oakford' });
  assert.ok(!war.includes(L.valedorn.turns.loss) && !war.includes(L.valedorn.turns.cheer), 'no turn where none fits');
  // A world event says how each result is taken (data/world_events.js), and it is kept in the save.
  c.news.events = [];
  N.record(c, 'happening_end', { place: 'merrow', text: 'Bread is back.', turn: 'cheer' });
  N.record(c, 'happening', { place: 'merrow', text: 'A thing.', turn: 'nonsense' });
  const back = CL.save.sanitize(plain(c));
  assert.deepEqual(plain(back.news.events.map((e) => e.turn ?? null)), ['cheer', null]);
  back.news.events.pop();
  assert.equal(N.bulletin(back).text, `Bread is back. ${L.merrow.turns.cheer}`);
  // Every line with its turn fits, and a full one goes without.
  assert.equal(tell('happening_end', { place: 'gullhaven', text: 'x'.repeat(290), turn: 'loss' }).length, 290);
});

test('content checks: a missing custom, a placeholder, a long turn, and an unknown turn in the news and world events', () => {
  const { CL, L } = game();
  const errors = () => plain(CL.content.validate());
  assert.deepEqual(errors(), []);
  L.merrow.customs.pop();
  L.ostrand.saying = 'Hold, {name}.';
  L.vessaro.turns.loss = 'y'.repeat(101);
  CL.content.table('news').truce.turn = 'shrug';
  CL.content.table('world_events').refugees.turns.fed = 'shrug';
  CL.content.table('world_events').refugees.turns.eaten = 'loss';
  assert.deepEqual(errors().sort(), [
    'lore merrow: needs two customs, without placeholders',
    'lore ostrand: needs saying, without placeholders',
    'lore vessaro: needs a turn of phrase for a loss, at most 100 letters',
    'news truce: turn is loss or cheer',
    'world event refugees: turn eaten has no news',
    'world event refugees: turn fed is loss or cheer',
  ]);
});
