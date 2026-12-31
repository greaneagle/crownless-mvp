// P17-28: what the Realms screen says at a glance (js/realm-view.js): how two realms stand, what needs you, a
// house as a tree, a colour and a pattern for each power, whose land is whose, and the ring's symbols kept apart.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function game() {
  const { CL } = loadGame({ party: true });
  const c = CL.campaign;
  CL.lords.ensure(c, c.day, true);
  return { CL, c, V: CL.realmView, by: (key) => Object.keys(c.people).find((p) => c.people[p].key === key) };
}

test('one symbol for a pair: war before a truce, a truce before an alliance, and peace with none', () => {
  const { CL, c, V } = game();
  const kind = (a, b) => V.between(c, a, b).kind;
  CL.realm.setRelation(c, 'valedorn', 'hrothmark', 'peace', 'test');
  assert.equal(kind('valedorn', 'hrothmark'), 'peace');
  CL.diplomacy.sign(c, 'trade', 'valedorn', 'hrothmark');
  assert.equal(kind('valedorn', 'hrothmark'), 'pact');
  CL.realm.setRelation(c, 'valedorn', 'hrothmark', 'tension', 'test');
  assert.equal(kind('hrothmark', 'valedorn'), 'tense', 'either way round');
  CL.diplomacy.sign(c, 'alliance', 'valedorn', 'hrothmark', { against: 'aurelian' });
  assert.equal(kind('valedorn', 'hrothmark'), 'ally');
  CL.diplomacy.sign(c, 'truce', 'valedorn', 'hrothmark');
  assert.equal(kind('valedorn', 'hrothmark'), 'truce');
  assert.equal(kind('ostrand', 'saltreach'), 'war');
  assert.equal(V.pairs(c).length, 15);
  assert.ok(V.between(c, 'valedorn', 'hrothmark').treaties.some((t) => /^Truce, until day \d+$/.test(t.text)));
});

test('what needs you: nothing at first, then the most pressing on top, each with where it is dealt with', () => {
  const { CL, c, V, by } = game();
  assert.equal(V.needs(c).length, 0, 'all quiet');
  for (const sid of ['greywall_fort', 'brackenfield']) {
    CL.realm.transfer(c, sid, { holder: 'player', willing: true, reason: 'test' });
    CL.fiefs.ensure(c, sid);
  }
  c.holdings.brackenfield.unrest = CL.fiefs.RULES.unrest.warn + 5;
  CL.nobles.state(c).petitions.push({ id: 1, lord: by('avice_westmere'), kind: 'loan', amount: 120, day: c.day, until: c.day + 7, accepted: false });
  CL.nobles.state(c).summons = { realm: 'valedorn', sid: 'ashgate_fort', siegeId: 9, day: c.day, answered: false };
  c.sieges = [{ id: 90, sid: 'greywall_fort', realm: 'aurelian', by: 'ai', lords: [], relief: [], phase: 'encircled', began: c.day, log: [] }];
  const list = V.needs(c);
  assert.deepEqual(Array.from(list, (n) => n.kind), ['siege', 'summons', 'petition', 'fief']);
  assert.equal(list[0].title, 'Greywall Fort is under siege');
  assert.equal(list[0].go.map.x, CL.content.get('settlements', 'greywall_fort').mapX);
  assert.equal(list[2].go.person, by('avice_westmere'));
  assert.equal(list[3].go.page, 'fief');
  assert.match(list[3].title, /^Brackenfield is uneasy$/);
  // Answered, a summons needs nothing more; a siege of your own is no trouble of yours.
  CL.nobles.state(c).summons.answered = true;
  c.sieges[0].by = 'player';
  assert.deepEqual(Array.from(V.needs(c), (n) => n.kind), ['petition', 'fief']);
  CL.nobles.state(c).petitions[0].accepted = true;
  assert.match(V.needs(c)[0].title, /^Your promise to Avice Westmere$/);
  for (const n of V.needs(c)) assert.ok(V.ICONS[n.icon] && n.button && n.line);
});

test('a house as a tree: the head and a sister side by side, the son and heir below; the dead are not shown', () => {
  const { CL, c, V, by } = game();
  const h = CL.houses.houseOf(c, by('hamon_greymantle'));
  const rows = V.tree(c, h).map((r) => r.map((x) => `${c.people[x.pid].name.split(' ')[0]}: ${x.role}`));
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [['Hamon: head', 'Hawise: sister'], ['Tancred: son, heir']]);
  CL.houses.die(c, by('hamon_greymantle'));
  const after = V.tree(c, h).flat().map((x) => x.pid);
  assert.ok(!after.includes(by('hamon_greymantle')) && after.length === 2);
  // Every living person of a realm is on its page once, in a house or of none.
  for (const f of V.standing(c)) {
    const shown = [...V.housesOf(c, f.id).flatMap((x) => V.tree(c, x).flat().map((y) => y.pid)), ...V.unhoused(c, f.id)];
    for (const p of Object.values(c.people)) if (p.realm === f.id && p.status !== 'dead') assert.ok(shown.includes(p.id), p.name);
  }
});

test('what a lord remembers of you: the latest of each kind, for and against', () => {
  const { CL, c, by } = game();
  const pid = by('hamon_greymantle');
  CL.nobles.note(c, pid, 'player', 'took_fief');
  CL.nobles.note(c, pid, 'player', 'fought_beside');
  CL.nobles.note(c, pid, 'player', 'fought_beside');
  const list = CL.nobles.memories(c, pid);
  assert.deepEqual(Array.from(list, (m) => m.good), [true, false]);
  assert.match(list[1].text, /^you took his fief on day \d+$/);
  assert.match(CL.nobles.memories(c, by('tancred_greymantle'))[0].text, /kin on day/, 'his son remembers it as done to his kin');
});

test('each power has a pattern of its own, a founded realm and your banner among them', () => {
  const { CL, c, V } = game();
  CL.realm.transfer(c, 'westholt_castle', { holder: 'player', willing: true, reason: 'test' });
  CL.story.state(c).flags.ending = 'valedorn';
  const id = CL.founding.declare(c, 'player', 'westholt_castle', { free: true });
  const t = V.tones(c);
  assert.ok(t[id] && t.player);
  assert.equal(new Set(Object.values(t).map((x) => x.pattern)).size, Object.keys(t).length);
  assert.equal(new Set(Object.values(t).map((x) => x.color)).size, Object.keys(t).length);
  assert.equal(V.yours(c), id);
  assert.equal(V.youTo(c, id), 'Your own realm');
});

test('the map: every place stands on its own land, and a point tells whose it is', () => {
  const { CL, c, V } = game();
  const g = V.ground(c, 600, 380, { right: 100, bottom: 30 }, 3);
  assert.equal(g.all.length, Object.values(CL.content.table('settlements')).length);
  for (const p of g.all) {
    const at = V.atPoint(g, g.X(p.x), g.Y(p.y));
    assert.equal(at.sid, p.sid);
    assert.equal(at.who, p.who);
    const n = g.near[Math.floor(g.Y(p.y) / 3) * g.cols + Math.floor(g.X(p.x) / 3)];
    assert.equal(g.all[n]?.who, p.who, `${p.sid} on its realm's land`);
  }
  assert.equal(V.atPoint(g, 595, 5).who, null, 'the sea is nobody’s');
  assert.match(V.mapWords(c), /Ostrand and Saltreach are at war/);
});

test('the ring: no two symbols on top of one another, with every pair at odds', () => {
  const { c, V } = game();
  const ids = V.standing(c).map((f) => f.id);
  const list = V.pairs(c).map((p) => ({ ...p, kind: 'war' }));
  for (const [W, H, box, r] of [[800, 520, { w: 135, h: 58 }, 17], [500, 235, { w: 104, h: 36 }, 13]]) {
    const { nodes, lines } = V.ring(ids, list, W, H, box, r);
    assert.equal(nodes.length, 6);
    assert.equal(lines.length, 15);
    for (const n of nodes) assert.ok(n.x - box.w / 2 >= 0 && n.x + box.w / 2 <= W && n.y - box.h / 2 >= 0 && n.y + box.h / 2 <= H);
    let least = Infinity;
    for (const [i, a] of lines.entries()) for (const b of lines.slice(i + 1)) least = Math.min(least, Math.hypot(a.mark.x - b.mark.x, a.mark.y - b.mark.y));
    assert.ok(least >= r, `${W}×${H}: the closest two are ${least.toFixed(0)} apart`);
  }
});
