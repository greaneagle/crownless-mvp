// P17-01: the words the player reads: plurals, singulars, and phrases that were wrong.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');

const ROOT = path.join(__dirname, '..');

test('every troop has a right plural', () => {
  const { CL } = loadGame();
  const names = Object.values(CL.content.table('troops')).map((t) => t.name);
  assert.ok(names.length > 15);
  for (const name of names) {
    assert.equal(CL.plural(name, 1), name);
    const many = CL.plural(name, 7);
    assert.doesNotMatch(many, /mans$|[^aeiou]ys$|sss$|militias$/i, many);
    assert.match(many, /s$|men$|militia$/i, many);
    assert.equal(CL.count(7, name), `7 ${many}`);
  }
  assert.deepEqual(['Clansman', 'Levy', 'Militia', 'Shieldmaiden', 'man'].map((n) => CL.plural(n, 2)), ['Clansmen', 'Levies', 'Militia', 'Shieldmaidens', 'men']);
  assert.deepEqual([0, 1, 2].map((n) => CL.count(n, 'more day')), ['0 more days', '1 more day', '2 more days']);
});

test('the auto-battle explains itself with right plurals', () => {
  const { CL } = loadGame({ content: false });
  const c = CL.campaign;
  c.character = c.character || CL.character.create?.({}) || c.character;
  const words = CL.autoresolve.explain(c, { clansman: 7 }).join(' ');
  assert.match(words, /7 Clansmen/);
});

test('phrases that were wrong are gone from the game', () => {
  const files = ['index.html', ...['js', 'data'].flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`))];
  for (const f of files) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const bad of ['Return to the March', "title: 'Beyond the March'", 'the story decides it', 'AUTO-SAVES IN THIS BROWSER', "'Traveller'"]) assert.ok(!text.includes(bad), `${f}: "${bad}"`);
  }
});

test('nobody in a town is called by half a name', () => {
  const { CL } = loadGame();
  for (const hub of Object.values(CL.content.table('town_hubs'))) for (const n of hub.npcs) if (/ of the /i.test(n.name)) assert.ok(n.short, `${n.name} needs a short name`);
});

test('the band you were hired to find knows why you came, and sells no passage', () => {
  const { CL } = loadGame({ worldParties: true });
  const c = CL.campaign;
  const p = c.parties.find((x) => x.template === 'bandits');
  assert.ok(p);
  p.troops = { looter: 5, reaver: 6 };
  CL.game.partyId = p.id;
  assert.equal(CL.parties.negotiation(c, CL.parties.current()).kind, 'toll');
  p.contractId = 'k1';
  const e = CL.parties.current();
  assert.equal(CL.parties.negotiation(c, e), null);
  assert.match(e.text, /hired to find/);
  assert.doesNotMatch(e.text, /blocks the way/);
});

test('"Captured" is for a real capture: not a lost bout, a lost lesson or a lost assault', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  CL.game.mode = 'result';
  const tip = () => CL.tips.check('result')?.id ?? null;
  for (const r of [{ win: false, duel: {} }, { win: false, training: {} }, { win: false, captured: false, thrownBack: true }]) {
    CL.game.result = r;
    assert.notEqual(tip(), 'captured');
  }
  CL.game.result = { win: false, captured: true };
  assert.equal(tip(), 'captured');
  assert.ok(c);
});

test('the opening’s people are tagged by what they are, or not at all', () => {
  const { CL } = loadGame();
  for (const f of Object.values(CL.content.table('factions')).filter((x) => x.story?.opening)) {
    CL.campaign.story.cast = { ...CL.campaign.story.cast, crown: f.id };
    const tag = (role) => CL.story.lookOf(CL.content.get('dialogue', `opening_${role}`)).tag;
    assert.deepEqual([tag('giver'), tag('witness'), tag('driver')], ['Village elder', null, 'Carter'], f.id);
  }
});
