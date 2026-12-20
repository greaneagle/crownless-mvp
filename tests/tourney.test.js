// P7-09: tournaments. Announced on a schedule, an eight-fighter bracket of three bouts, each a duel on
// the battle engine in loaner gear (the hero's own never moved, even across a reload mid-bracket),
// results to the bracket only; fees, prizes and their bounds; the anti-farm rules; the difficulty curve;
// a named rival; saves.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { preHoldings } = require('./helpers/pre-holdings');

const plain = (v) => JSON.parse(JSON.stringify(v));

/** A company in a host town, with crowns, and a tournament open there. */
function lists(at = 'stonebridge', opts = {}) {
  const env = loadGame({ random: () => 0.5, ...opts });
  const { CL, uiCalls } = env;
  const c = CL.campaign;
  c.gold = 1000;
  go(CL, c, at);
  const T = CL.tourney;
  c.tourney = T.blank(c.day);
  open(CL, c, at);
  const messages = () => uiCalls.filter((u) => u[0] === 'message').map((u) => u[1]);
  return { ...env, c, T, messages };
}
function go(CL, c, sid) {
  const s = CL.content.table('settlements')[sid];
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
}
function open(CL, c, sid, format = 'lists') {
  const h = c.tourney.hosts[sid];
  h.next = c.day;
  CL.tourney.tick(c);
  const o = CL.tourney.openAt(c, sid);
  if (o && format) o.format = format; // test setup: the format under test (P11-19: the tradition rolls one)
}
/** Fight the next bout to an end: won or lost. */
function bout(CL, c, win) {
  assert.equal(CL.tourney.fight(c), true, 'a bout to fight');
  assert.equal(CL.game.mode, 'battle');
  CL.debugTools.endBattleNow(win);
  assert.equal(CL.game.mode, 'result');
  assert.ok(CL.game.result.duel);
  return CL.game.result.duel.text;
}

test('content checks out; each host town holds one every two weeks, staggered, told in the news', () => {
  const { CL, c, T } = lists();
  assert.deepEqual(Array.from(CL.content.validate()), []);
  const R = T.rules();
  const fresh = T.blank(0);
  assert.deepEqual(plain(Object.values(fresh.hosts).map((h) => h.next)), plain(R.hosts.map((_, i) => R.first + R.stagger * i)));
  c.tourney = fresh;
  c.news.events = [];
  CL.party.advanceDays(R.first + 0.01);
  assert.deepEqual(plain(T.state(c).open.map((o) => o.host)), ['stonebridge']);
  assert.equal(T.state(c).open[0].fighters.length, 7);
  assert.match(c.news.events.at(-1).text, /^A tournament at Stonebridge: the (standard|mounted) lists\. Entries close on day \d+\.$/);
  CL.party.advanceDays(R.openDays);
  assert.equal(T.openAt(c, 'stonebridge'), null, 'entries closed');
  assert.equal(T.state(c).hosts.stonebridge.next, R.first + R.every);
  // A long wait never announces what is long over, and never loops.
  CL.party.advanceDays(200);
  assert.ok(T.state(c).open.length <= R.hosts.length);
  for (const h of Object.values(T.state(c).hosts)) assert.ok(h.next > c.day);
});

test('fees rise with renown within their bounds; prizes fall with each win in the same town', () => {
  const { c, T } = lists();
  const R = T.rules();
  c.renown = 0;
  assert.equal(T.fee(c), R.fee.min);
  c.renown = 100;
  assert.equal(T.fee(c), R.fee.base + 50);
  c.renown = 100000;
  assert.equal(T.fee(c), R.fee.max);
  const h = T.state(c).hosts.stonebridge;
  const gold = (w) => {
    h.won = { lists: w }; // P11-19: by town and format
    return T.prizes(c, 'stonebridge').champion.gold;
  };
  assert.deepEqual([0, 1, 2, 3].map(gold), [150, 90, 54, 32]);
  assert.equal(gold(50), Math.round(150 * R.repeat.floor), 'never below the floor');
  assert.equal(T.prizes(c, 'stonebridge', 'mounted').champion.gold, 150, 'a different format is fresh');
  h.won = {};
  assert.ok(T.prizes(c, 'eastwatch').champion.gold === 150, 'each town counts its own');
});

test('the bracket: three bouts against the right fighters; the champion is paid once, and makes a rival', () => {
  const { CL, c, T, messages } = lists();
  const r = T.enter(c, 'stonebridge');
  assert.equal(r.ok, true, r.reason);
  assert.equal(c.gold, 1000 - T.rules().fee.min);
  const b = T.state(c).bracket;
  assert.deepEqual(plain(b.rounds), [[0, 1, 2, 3, 4, 5, 6, 7]]);
  assert.equal(T.opponentSlot(b), 1, 'first, the one drawn beside you');
  const first = b.fighters[0].name;
  assert.match(bout(CL, c, true), new RegExp(`^You beat ${first} in the first bout\\. Next, the semi-final: `));
  assert.equal(b.rounds[1].length, 4);
  assert.equal(b.rounds[1][0], 0);
  assert.ok([2, 3].includes(b.rounds[1][1]), 'then the winner of the next pair');
  bout(CL, c, true);
  assert.ok([4, 5, 6, 7].includes(b.rounds[2][1]), 'and in the final, one from the other half');
  const finalist = b.fighters[b.rounds[2][1] - 1].name;
  const [gold, renown, rep] = [c.gold, c.renown, CL.realm.score(c, 'valedorn')];
  assert.match(bout(CL, c, true), /^You beat .* in the final! Champion of Stonebridge! 150 crowns and 5 renown\.$/);
  assert.equal(c.gold, gold + 150);
  assert.equal(c.renown, renown + 5);
  assert.equal(CL.realm.score(c, 'valedorn'), rep + T.rules().prize.rep.champion);
  assert.equal(T.state(c).bracket, null);
  assert.equal(T.state(c).hosts.stonebridge.wins, 1);
  assert.equal(T.state(c).rival.name, finalist, 'the finalist you beat swears to beat you');
  assert.equal(CL.chronicle.text(c.chronicle.at(-1)), `Won the tournament at Stonebridge, beating ${finalist} in the final.`);
  assert.equal(T.fight(c), false, 'nothing more to fight');
  assert.ok(messages().length > 0);
});

test('losing costs the fee and a little renown, never the company; whoever beat you is your rival', () => {
  const { CL, c, T } = lists();
  c.renown = 10;
  const roster = plain(c.roster);
  T.enter(c, 'stonebridge');
  const foe = T.state(c).bracket.fighters[0];
  const text = bout(CL, c, false);
  assert.match(text, new RegExp(`^${foe.name} beats you in the first bout\\. Their style: comes straight at you\\. Out in the first bout: 1 renown lost, and the fee\\. ${foe.name} is your rival now\\.$`));
  assert.equal(c.renown, 9);
  assert.deepEqual(plain(c.roster), roster, 'nobody hurt, nobody lost');
  assert.equal(T.state(c).rival.name, foe.name);
  assert.equal(T.state(c).rival.beatYou, 1);
  assert.equal(CL.chronicle.text(c.chronicle.at(-1)), `Fell in the first bout of the tournament at Stonebridge to ${foe.name}.`);
  // Withdrawing between bouts counts as losing the next.
  const o = lists('eastwatch');
  o.T.enter(o.c, 'eastwatch');
  bout(o.CL, o.c, true);
  assert.equal(o.T.withdraw(o.c).ok, true);
  assert.equal(o.T.state(o.c).bracket, null);
  assert.equal(o.c.chronicle.at(-1).result, 'out');
});

test('anti-farm: a cooldown per town, one bracket at a time, and repeat wins soon pay nothing', () => {
  const { CL, c, T } = lists();
  CL.tuning.set('progression.xp.tourney', 0); // test setup: the crowns alone (P12-23's XP would level the hero, and P12-22's prizes grow with the level)
  T.enter(c, 'stonebridge');
  go(CL, c, 'eastwatch');
  open(CL, c, 'eastwatch');
  assert.equal(T.blocked(c, 'eastwatch'), 'You are already in a tournament');
  go(CL, c, 'stonebridge');
  for (let i = 0; i < 3; i++) bout(CL, c, true);
  open(CL, c, 'stonebridge');
  assert.match(T.blocked(c, 'stonebridge'), /^You fought here lately: again from day \d+$/);
  go(CL, c, 'eastwatch');
  assert.equal(T.blocked(c, 'eastwatch'), '', 'another town is fine');
  // Win at Stonebridge every time it allows, for years: what it pays per tournament falls to nothing.
  go(CL, c, 'stonebridge');
  const R = T.rules();
  const net = [];
  for (let k = 0; k < 30; k++) {
    c.day = T.state(c).hosts.stonebridge.entered + R.cooldown;
    c.gold = 10000;
    open(CL, c, 'stonebridge');
    const before = c.gold;
    assert.equal(T.enter(c, 'stonebridge').ok, true);
    for (let i = 0; i < 3; i++) bout(CL, c, true);
    net.push(c.gold - before);
  }
  assert.ok(net[0] > 0, 'at first it pays');
  assert.ok(net.slice(-10).every((n) => n <= 0), `in the end it costs: ${net.slice(-10)}`);
  assert.ok(net.reduce((a, b) => a + b, 0) < 500, `all told: ${net.reduce((a, b) => a + b, 0)} crowns over 30 wins`);
});

test('a bout is a duel: the hero alone in loaner gear against one fighter; nothing else changes', () => {
  const { CL, c, T } = lists();
  c.equipment.weapon = 'worn_sword';
  const own = plain({ equipment: c.equipment, inventory: c.inventory });
  const [day, battles, roster, food] = [c.day, c.battles, plain(c.roster), c.food];
  T.enter(c, 'stonebridge');
  T.fight(c);
  const g = CL.game;
  assert.ok(g.duel);
  assert.equal(g.allies.length, 0, 'no soldiers, though the company has five');
  assert.equal(g.allyReserve.length + g.enemyReserve.length, 0, 'no reserves');
  assert.equal(g.joining.length, 0, 'no help riding in');
  assert.equal(g.enemies.length, 1);
  const o = T.boutFighter(c, T.state(c).bracket);
  assert.equal(g.enemies[0].maxhp, o.hp);
  assert.equal(g.enemies[0].duelist, o.name);
  assert.equal(g.hero.armor, 6, 'the loaner kit: helm, gambeson, boots and kite shield');
  assert.ok(g.hero.damage >= 21, 'and an arming sword, not the worn one');
  assert.deepEqual(plain({ equipment: c.equipment, inventory: c.inventory }), own, 'the hero’s own gear is untouched');
  // Nobody routs, and keeping away never wins it.
  g.enemies[0].hp = 1;
  for (let t = 0; t < 40 && g.mode === 'battle'; t += 0.1) {
    Object.assign(g.hero, { x: 170, y: 130 }); // pinned in a corner, never striking
    g.enemies[0].hp = Math.max(1, g.enemies[0].hp);
    CL.combat.update(0.1);
  }
  assert.equal(g.enemies[0].routing ?? false, false);
  CL.debugTools.endBattleNow(true);
  assert.equal(c.day, day, 'no time passes');
  assert.equal(c.battles, battles, 'not a battle of the company');
  assert.deepEqual(plain(c.roster), roster);
  assert.equal(c.food, food);
  assert.deepEqual(plain({ equipment: c.equipment, inventory: c.inventory }), own);
});

test('the hero’s own gear is the same after every bout, and after a reload mid-bout (which forfeits it)', () => {
  const { CL, c, T, messages } = lists();
  c.equipment.weapon = 'knights_sword';
  c.inventory.mail_hauberk = 1;
  const own = () => plain({ equipment: c.equipment, inventory: c.inventory });
  const before = own();
  T.enter(c, 'stonebridge');
  bout(CL, c, true);
  assert.deepEqual(own(), before);
  T.fight(c); // mid-bout…
  const saved = plain(c);
  assert.ok(saved.tourney.bracket.bout, 'the bout is in the save');
  const back = CL.save.fromRaw(saved).campaign; // …the page reloads
  assert.deepEqual(plain({ equipment: back.equipment, inventory: back.inventory }), before, 'after the reload too');
  CL.campaign = back;
  CL.game.mode = 'settlement';
  const text = T.settle(back);
  assert.match(text, /^Your bout was left unfinished: it counts as lost\./);
  assert.equal(back.tourney.bracket, null);
  assert.equal(back.chronicle.at(-1).result, 'out');
  assert.equal(T.settle(back), null, 'once');
  assert.ok(messages().some((m) => /left unfinished/.test(m)));
});

test('the difficulty curve: each round’s fighter is stronger, and fells a standing hero sooner', () => {
  const { CL, c, T } = lists();
  T.enter(c, 'stonebridge');
  const b = T.state(c).bracket;
  for (const f of b.fighters) f.skill = 1; // the rounds alone
  const power = [0, 1, 2].map((r) => {
    const o = T.boutFighter(c, b, r, 1);
    return o.hp * o.damage * (1 + o.armor / 10);
  });
  assert.ok(power[0] < power[1] && power[1] < power[2], `power ${power.map((p) => p.toFixed(0))}`);
  // A hero who only stands there: how long each round's fighter takes.
  const fell = (r) => {
    b.round = r;
    b.rounds = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 2, 4, 6], [0, 4]].slice(0, r + 1);
    CL.game.mode = 'settlement';
    T.fight(c);
    const g = CL.game;
    let t = 0;
    for (; t < 300 && g.mode === 'battle'; t += 0.05) CL.combat.update(0.05);
    b.bout = null;
    return t;
  };
  const times = [0, 1, 2].map(fell);
  assert.ok(times[0] > times[2], `seconds to fall: ${times.map((x) => x.toFixed(1))}`);
  // And each win in a town makes its next fighters harder.
  const h = T.state(c).hosts.stonebridge;
  const hp0 = T.boutFighter(c, b, 0, 1).hp;
  h.wins = 3;
  assert.ok(T.boutFighter(c, b, 0, 1).hp > hp0);
});

test('your rival enters later tournaments, seeded to meet you only in the final', () => {
  const { CL, c, T } = lists();
  T.state(c).rival = { name: 'Odo the Grim', culture: T.state(c).open[0].fighters[0].culture, skill: 1.2, from: 'stonebridge', beatYou: 1, beaten: 0 };
  let seen = 0;
  for (let k = 0; k < 10; k++) {
    c.day += 14;
    open(CL, c, 'stonebridge');
    const fs = T.openAt(c, 'stonebridge').fighters;
    if (fs.at(-1).name === 'Odo the Grim') seen++;
    assert.ok(fs.slice(0, -1).every((f) => f.name !== 'Odo the Grim'));
  }
  assert.ok(seen >= 3 && seen <= 9, `the rival entered ${seen} of 10`);
});

test('saves: kept; junk repaired; a v16 save migrates to v17', () => {
  const { CL, c, T } = lists();
  T.enter(c, 'stonebridge');
  bout(CL, c, true);
  const back = CL.save.fromRaw(plain(c)).campaign;
  assert.deepEqual(plain(back.tourney.bracket), plain(T.state(c).bracket));
  assert.deepEqual(plain(back.tourney.open), plain(T.state(c).open));
  const junk = plain(c);
  junk.tourney.bracket.rounds = [[0, 1, 2]];
  junk.tourney.open.push({ host: 'nowhere', start: 0, until: 5, fighters: [] });
  junk.tourney.hosts.stonebridge.wins = -4;
  junk.tourney.rival = { name: '', from: 'stonebridge' };
  const s = CL.save.fromRaw(junk).campaign.tourney;
  assert.equal(s.bracket, null, 'a broken bracket is dropped');
  assert.deepEqual(plain(s.open.map((o) => o.host)), ['stonebridge']);
  assert.equal(s.hosts.stonebridge.wins, 0);
  assert.equal(s.rival, null);
  const v16 = plain(c);
  v16.version = 16;
  preHoldings(v16);
  delete v16.tourney;
  const m = CL.save.fromRaw(v16).campaign;
  assert.equal(m.version, CL.save.VERSION); // on through v18 (businesses, P7-10)
  assert.equal(m.tourney.bracket, null);
  for (const h of Object.values(m.tourney.hosts)) assert.ok(h.next >= c.day);
});

// ---- P11-19: formats, traditions, the announcement, own arms, the archery contest ----

test('P11-19: formats as data, each host a tradition (D-P11h); the schedule rolls one from it, seeded', () => {
  const { CL, c, T } = lists();
  const R = T.rules();
  assert.deepEqual(Object.keys(R.formats).sort(), ['archery', 'heavy', 'lists', 'mounted', 'own_arms']);
  for (const sid of R.hosts) assert.ok(R.traditions[sid], `${sid} has a tradition`);
  // Each host holds only its tradition's formats, and over a year more than one of them.
  for (const sid of R.hosts) {
    const seen = new Set(Array.from({ length: 30 }, (_, k) => T.pickFormat(c, sid, k * R.every)));
    for (const f of seen) assert.ok(R.traditions[sid][f] > 0, `${sid}: ${f}`);
    assert.ok(seen.size >= 2, `${sid}: ${[...seen]}`);
  }
  assert.equal(T.pickFormat(c, 'hrothgard', 40), T.pickFormat(c, 'hrothgard', 40), 'the same roll every time');
  // Announced with its format, in the news and on the host.
  c.news.events = [];
  open(CL, c, 'hrothgard', null);
  const o = T.openAt(c, 'hrothgard');
  assert.equal(T.state(c).hosts.hrothgard.format, o.format);
  assert.ok(c.news.events.at(-1).text.includes(T.formatOf(o.format).name.toLowerCase()));
  // Data errors: a mounted format where the lists are on foot only; an unknown format; a broken format.
  const C = plain({ ...Object.fromEntries(CL.content.TABLES.map((t) => [t, CL.content.table(t)])), forge: CL.content.table('forge'), gear_text: CL.content.table('gear_text') });
  const L = C.tournaments.lists;
  L.traditions.merrow.mounted = 1;
  L.traditions.calder.jousting = 1;
  L.formats.archery.rounds[1].score = 0;
  L.formats.heavy.loan.weapon = 'kite_shield';
  const e = plain(CL.content.validate(C));
  assert.ok(e.includes("tournaments: merrow's lists are on foot only: no mounted"), e.join('\n'));
  assert.ok(e.includes("tournaments: calder's tradition names an unknown format jousting"));
  assert.ok(e.includes('tournaments: format archery: each round needs a score to beat'));
  assert.ok(e.includes('tournaments: format heavy: loan weapon is not a weapon item: kite_shield'));
});

test('P11-19: the announcement before the fee: rules, kit, who may enter, prizes; a format you can’t enter takes nothing', () => {
  const { CL, c, T } = lists('hrothgard');
  T.openAt(c, 'hrothgard').format = 'heavy';
  const v = T.view(c, 'hrothgard');
  assert.equal(v.format, 'heavy');
  assert.match(v.title, /^Heavy weapons at Hrothgard · entries close day \d+$/);
  assert.equal(v.lines[0], T.formats().heavy.words);
  assert.equal(v.lines[1], 'The loaner kit is provided (Greatsword); your own stays in your pack.');
  assert.match(v.reason, /^Heavy weapons: The Greatsword needs Strength 6/, 'said by the board (and the gear check’s rows for the lent kit)');
  assert.ok(v.lines.some((l) => l.startsWith('Champion: 150 crowns')));
  const gold = c.gold;
  const r = T.enter(c, 'hrothgard');
  assert.equal(r.ok, false);
  assert.equal(c.gold, gold, 'no fee taken');
  assert.equal(T.state(c).bracket, null);
  // Met (Strength 6, Two-Handed 6; P12-09's catalogue): in, and the bout is fought in the loaned greatsword.
  Object.assign(c.character.attributes, { str: 6 });
  c.character.skills.two_handed = 6;
  assert.equal(T.view(c, 'hrothgard').reason, '');
  assert.equal(T.enter(c, 'hrothgard').ok, true);
  assert.equal(c.gold, gold - T.state(c).bracket.fee);
  T.fight(c);
  assert.equal(CL.game.duel.kit.weapon, 'great_sword');
  assert.equal(CL.game.enemies[0].troop, 'lists_champion', 'the fighters in the format’s kit');
  assert.equal(CL.game.enemies[0].styleId, 'rusher');
  // The mounted lists: a loaned horse and lance, Riding 7 to enter (P12-09); ridden on lists that take horses.
  const m = lists('stonebridge');
  m.T.openAt(m.c, 'stonebridge').format = 'mounted';
  assert.match(m.T.blocked(m.c, 'stonebridge'), /^The mounted lists: The War Lance needs Riding 7/);
  m.c.character.skills.riding = 7;
  assert.equal(m.T.enter(m.c, 'stonebridge').ok, true);
  m.T.fight(m.c);
  assert.deepEqual([m.CL.game.hero.mounted, m.CL.game.enemies[0].mounted, m.CL.game.battleMap.mounts], [true, true, true]);
});

test('P11-19: own-arms duels in your own kit through the gear check; your gear never moves; no bow, no archery', () => {
  const { CL, c, T } = lists('eastwatch');
  T.openAt(c, 'eastwatch').format = 'own_arms';
  Object.assign(c.equipment, { weapon: 'short_bow', weapon2: 'worn_sword' });
  c.inventory.mail_hauberk = 1;
  const own = () => plain({ equipment: c.equipment, inventory: c.inventory });
  const before = own();
  assert.equal(T.kitFor(c, T.formats().own_arms).weapon, 'worn_sword', 'the weapon that fits the format');
  assert.match(T.view(c, 'eastwatch').lines[1], /^You fight in your own arms: Worn Sword/);
  assert.equal(T.enter(c, 'eastwatch').ok, true);
  T.fight(c);
  assert.equal(CL.game.duel.kit.weapon, 'worn_sword');
  CL.debugTools.endBattleNow(true);
  assert.deepEqual(own(), before, 'nothing moved, nothing loaned kept');
  // No bow or crossbow: the archery contest is refused before the fee.
  const a = lists('harrowgate');
  a.T.openAt(a.c, 'harrowgate').format = 'archery';
  Object.assign(a.c.equipment, { weapon: 'arming_sword', weapon2: null });
  assert.equal(a.T.blocked(a.c, 'harrowgate'), 'The archery contest needs a bow or crossbow you can use.');
  const gold = a.c.gold;
  assert.equal(a.T.enter(a.c, 'harrowgate').ok, false);
  assert.equal(a.c.gold, gold);
});

test('P11-19: the archery contest: standing targets on the battle engine, scored by hits and range in the time', () => {
  const { CL, c, T } = lists('harrowgate');
  T.openAt(c, 'harrowgate').format = 'archery';
  Object.assign(c.equipment, { weapon: 'short_bow', weapon2: null, offhand: null });
  assert.equal(T.enter(c, 'harrowgate').ok, true);
  const F = T.formats().archery;
  assert.equal(T.fight(c), true);
  const g = CL.game;
  assert.equal(g.enemies.length, F.targets.length);
  for (const t of g.enemies) assert.deepEqual([t.contestTarget, t.speed, t.damage], [true, 0, 0]);
  assert.ok(g.hero.x <= F.mark);
  const against = g.contest.against;
  assert.equal(against, T.boutFighter(c, T.state(c).bracket).score, 'the entrant’s score, rolled from their skill');
  // A hit scores by distance and hurts nothing; a stray blow from anyone else doesn't count.
  const t = g.enemies[0];
  const hp = t.hp;
  CL.combat.hit(t, 10, g.hero, true);
  assert.equal(t.hp, hp);
  assert.equal(g.contest.score, T.pointsAt(Math.hypot(t.x - g.hero.x, t.y - g.hero.y)));
  CL.combat.hit(t, 10, g.enemies[1], true);
  assert.equal(g.contest.hits, 1);
  // The hero can't walk past the mark; the time decides the round.
  g.hero.x = F.mark + 200;
  CL.combat.update(0.02);
  assert.ok(g.hero.x <= F.mark + 1);
  g.contest.score = against + 1;
  g.contest.until = 0.01;
  CL.combat.update(0.02);
  assert.equal(g.mode, 'result');
  assert.equal(g.result.win, true);
  assert.match(g.result.duel.text, new RegExp(`^You scored ${against + 1} \\(1 hits\\); .+ scored ${against}\\. You beat .+ in the first round\\.`));
  assert.equal(T.state(c).bracket.round, 1);
});

test('P11-19: styles by round and format; a rival keeps theirs in every format; the bracket keeps its format through a save', () => {
  const { CL, c, T } = lists('eastwatch');
  T.openAt(c, 'eastwatch').format = 'own_arms';
  T.enter(c, 'eastwatch');
  const b = T.state(c).bracket;
  const styles = [0, 1, 2].map((r) => T.boutFighter(c, b, r, b.rounds[0][1]).style);
  assert.deepEqual(plain(styles), plain(T.formats().own_arms.rounds.map((r) => r.style)));
  b.fighters[0] = { ...b.fighters[0], rival: true };
  const rival = T.boutFighter(c, b, 2, 1).style;
  b.format = 'heavy';
  assert.equal(T.boutFighter(c, b, 0, 1).style, rival, 'the rival’s own style, whatever the format');
  b.format = 'own_arms';
  const back = CL.save.fromRaw(plain(c)).campaign.tourney;
  assert.equal(back.bracket.format, 'own_arms');
  const junk = plain(c);
  junk.tourney.bracket.format = 'jousting';
  junk.tourney.open[0].format = 42;
  junk.tourney.hosts.eastwatch.won = { lists: 2, nope: 3, heavy: -1 };
  const s = CL.save.fromRaw(junk).campaign.tourney;
  assert.equal(s.bracket.format, 'lists', 'an unknown format is read as the standard lists');
  assert.equal(s.open[0].format, 'lists');
  assert.deepEqual(plain(s.hosts.eastwatch.won), { lists: 2 });
});

test('P11-19: prizes fall by town and format; one commit for results and rewards', () => {
  const { CL, c, T } = lists();
  CL.tuning.set('progression.xp.tourney', 0); // test setup: the crowns alone (P12-23's XP would level the hero, and P12-22's prizes grow with the level)
  T.enter(c, 'stonebridge');
  const gold = c.gold;
  for (let i = 0; i < 3; i++) bout(CL, c, true);
  assert.equal(c.gold, gold + 150, 'paid once');
  assert.deepEqual(plain(T.state(c).hosts.stonebridge.won), { lists: 1 });
  assert.equal(T.decide(c, true), 'The bout is over.', 'nothing more to commit');
  assert.equal(c.gold, gold + 150);
  assert.equal(T.prizes(c, 'stonebridge', 'lists').champion.gold, 90);
  assert.equal(T.prizes(c, 'stonebridge', 'mounted').champion.gold, 150);
});

test('P12-22: the field and the stakes follow your level (to 50 and to 99); the mounted lists grow less; the board says so', () => {
  const { CL, c, T } = lists();
  const R = T.rules();
  const b0 = () => {
    c.tourney.bracket = { host: 'stonebridge', start: c.day, fee: 0, fighters: T.openAt(c, 'stonebridge').fighters.map((f) => ({ ...f })), rounds: [[0, 1, 2, 3, 4, 5, 6, 7]], round: 0, bout: null, format: 'lists' };
    const o = T.boutFighter(c, c.tourney.bracket, 0, 1);
    c.tourney.bracket = null;
    return o;
  };
  CL.character.setLevel(1, c);
  assert.deepEqual(plain(T.field(c)), { hp: 1, damage: 1, score: 1 });
  assert.deepEqual(plain(T.stakes(c)), { gold: 1, renown: 1 });
  const low = b0();
  assert.equal(T.prizes(c, 'stonebridge', 'lists').champion.gold, R.prize.champion, 'a beginner’s prize as before');
  assert.ok(T.view(c, 'stonebridge').lines.includes('The field is drawn to your level.'));
  CL.character.setLevel(R.field.full, c);
  const f = T.field(c);
  assert.ok(Math.abs(f.hp - (1 + R.field.hp)) < 1e-9 && Math.abs(f.damage - (1 + R.field.damage)) < 1e-9 && Math.abs(f.score - (1 + R.field.score)) < 1e-9, 'full at level 50');
  const high = b0();
  assert.ok(high.hp > low.hp * 1.5 && high.damage > low.damage * 1.25, 'stronger fighters');
  const m = T.field(c, T.formats().mounted);
  assert.ok(m.hp < f.hp && m.damage < f.damage, 'the riders grow less');
  CL.character.setLevel(99, c);
  assert.deepEqual(plain(T.field(c)), plain(f), 'no more past level 50');
  const p = T.prizes(c, 'stonebridge', 'lists');
  assert.equal(p.champion.gold, R.prize.champion * (1 + R.stakes.gold));
  assert.equal(p.finalist.gold, R.prize.finalist * (1 + R.stakes.gold));
  assert.equal(p.champion.renown, R.prize.renown.champion * (1 + R.stakes.renown));
  assert.ok(p.champion.gold > R.fee.max * 3, 'a win pays well above the highest fee');
  // Each earlier win in a town still takes its share off.
  c.tourney.hosts.stonebridge.won = { lists: 1 };
  assert.equal(T.prizes(c, 'stonebridge', 'lists').champion.gold, Math.round(R.prize.champion * R.repeat.factor * (1 + R.stakes.gold)));
});

test('P12-22: the archery contest’s score to beat grows with your level', () => {
  const { CL, c, T } = lists('harrowgate');
  open(CL, c, 'harrowgate', 'archery');
  const b = { host: 'harrowgate', start: c.day, fee: 0, fighters: T.openAt(c, 'harrowgate').fighters.map((f) => ({ ...f })), rounds: [[0, 1, 2, 3, 4, 5, 6, 7]], round: 0, bout: null, format: 'archery' };
  CL.character.setLevel(1, c);
  const low = T.boutFighter(c, b, 2, 1).score;
  CL.character.setLevel(50, c);
  const high = T.boutFighter(c, b, 2, 1).score;
  assert.ok(high > low && high <= Math.round(low * (1 + T.rules().field.score)) + 1, `${low} → ${high}`);
});

// ---- P13-13: the people of the lists ----

/** The words shown on the result screen of the last bout, as "Name: text". */
const said = (CL) => CL.game.result.duel.words.map((w) => `${w.name}: ${w.text}`);

test('P13-13: a tournament won: your rival’s word before and after, a lord in the stands, a companion; each once', () => {
  const { CL, c, T } = lists();
  const S = T.rules().scenes;
  assert.equal(CL.retinue.join(c, 'livia'), true);
  c.tourney.rival = { name: 'Osbert Pike', culture: 'valedorn', skill: 1.5, from: 'stonebridge', beatYou: 1, beaten: 0 };
  c.tourney.open[0].fighters[6] = { name: 'Osbert Pike', culture: 'valedorn', skill: 1.5, rival: true };
  for (let i = 3; i < 6; i++) c.tourney.open[0].fighters[i].skill = 1e-9; // test setup: he reaches the final
  T.enter(c, 'stonebridge');
  bout(CL, c, true);
  assert.deepEqual(plain(said(CL)), [], 'a stranger beaten early says nothing, and nobody else does yet');
  assert.equal(T.view(c, 'stonebridge').lines.some((l) => l.includes('“')), false);
  bout(CL, c, true);
  const before = T.view(c, 'stonebridge').lines.filter((l) => l.includes('“'));
  assert.deepEqual(plain(before), [`Osbert Pike: “${S.rival.ahead[1]}”`], 'on the board, before the bout: he is ahead');
  assert.deepEqual(plain(T.view(c, 'stonebridge').lines.filter((l) => l.includes('“'))), plain(before), 'the same however often the board is drawn');
  bout(CL, c, true);
  const words = CL.game.result.duel.words;
  assert.equal(words.length, 3, said(CL).join(' | '));
  assert.deepEqual(plain(words[0]), { name: 'Osbert Pike', text: S.rival.bested[1] });
  assert.match(words[1].name, /^(King|Lady|Lord) .+, from the stands$/);
  assert.ok(Object.values(S.stands).some((m) => m.champion === words[1].text));
  assert.equal(words[2].text, CL.content.table('remarks').livia_tourney.text);
  for (const w of words) assert.equal(CL.game.result.html.split(w.text.slice(0, 20)).length, 2, 'once on the result screen');
  // Words only: the prize and the record are as they were.
  assert.equal(c.tourney.rival.beaten, 1);
  assert.equal(c.chronicle.filter((e) => e.kind === 'remark').length, 1, 'the companion’s word is in the chronicle, as any remark');
});

test('P13-13: a rival made, and met again: the lines turn; giving up brings no speeches; no lord, no word', () => {
  const { CL, c, T } = lists();
  const S = T.rules().scenes;
  T.enter(c, 'stonebridge');
  const foe = T.state(c).bracket.fighters[0].name;
  bout(CL, c, false);
  assert.deepEqual(plain(CL.game.result.duel.words[0]), { name: foe, text: S.rival.sworn_beats[0] });
  assert.ok(Object.values(S.stands).some((m) => m.out === CL.game.result.duel.words[1].text));
  const kinds = [[1, 0, 'ahead'], [0, 2, 'behind'], [2, 2, 'level']];
  for (const [beatYou, beaten, k] of kinds) {
    Object.assign(c.tourney.rival, { beatYou, beaten });
    assert.ok(S.rival[k].includes(T.rivalBefore(c, foe).text), k);
  }
  const at = (n) => {
    Object.assign(c.tourney.rival, { beatYou: n, beaten: 0 });
    return T.rivalBefore(c, foe).text;
  };
  assert.notEqual(at(1), at(2), 'another line the next time');
  // A finalist beaten, with no rival yet.
  const f = lists();
  f.T.enter(f.c, 'stonebridge');
  for (let i = 0; i < 3; i++) bout(f.CL, f.c, true);
  assert.equal(f.CL.game.result.duel.words[0].text, S.rival.sworn_bested[0]);
  assert.equal(f.CL.game.result.duel.words[0].name, f.c.tourney.rival.name);
  // Giving up: the plain facts.
  const w = lists();
  w.T.enter(w.c, 'stonebridge');
  assert.doesNotMatch(w.T.withdraw(w.c).text, /“/);
  // A free port has no lords; a town whose lords are captive or far away has none watching either.
  const m = lists('merrow');
  assert.equal(m.T.lordInStands(m.c, 'merrow', 4), null);
  for (const p of Object.values(f.c.people)) if (p.realm === 'valedorn') p.status = 'captive';
  assert.equal(f.T.standsSay(f.c, 'stonebridge', 4, 'champion'), null);
});

test('P13-13: the lord watching is there: free, of the town’s realm, the ruler at home or riding close by', () => {
  const { CL, c, T } = lists('stonebridge', { party: true });
  CL.lords.ensure(c, c.day, true);
  const here = new Set();
  for (let d = 0; d < 200; d++) here.add(T.lordInStands(c, 'stonebridge', d));
  const names = [...here].map((p) => c.people[p].name).sort();
  assert.deepEqual(names, ['Alys Ardane', 'Godric Ardane']);
  const s = CL.content.table('settlements').stonebridge;
  const hamon = Object.keys(c.people).find((p) => c.people[p].key === 'hamon_greymantle');
  Object.assign(CL.lords.partyOf(c, hamon), { x: s.mapX + 5, y: s.mapY });
  for (let d = 0; d < 200; d++) here.add(T.lordInStands(c, 'stonebridge', d));
  assert.ok(here.has(hamon), 'riding by, he stops to watch');
  assert.equal(T.lordInStands(c, 'stonebridge', 4), T.lordInStands(c, 'stonebridge', 4), 'the same lord all day');
});

test('P13-13: every line is there and its own; the content checks say what is missing', () => {
  const { CL, c, T } = lists();
  const S = T.rules().scenes;
  const all = [...Object.values(S.rival).flat(), ...Object.values(S.stands).flatMap((m) => Object.values(m)).filter((x) => typeof x === 'string')];
  assert.equal(all.length, 35);
  assert.equal(new Set(all).size, all.length, 'no line twice');
  const R = Object.values(CL.content.table('remarks')).filter((r) => r.on === 'tourney');
  for (const who of ['sigrun', 'iacopo', 'livia', 'mara']) for (const result of T.RESULTS) assert.equal(R.filter((r) => r.who === who && r.match.result === result).length, 1, `${who} ${result}`);
  // A word on reaching the town an hour ago doesn't silence the one about the lists (no time passes in them).
  assert.equal(CL.retinue.join(c, 'livia'), true);
  c.story.remarks.at = c.day;
  assert.equal(CL.story.remark(c, 'battle_won'), null);
  assert.equal(CL.story.remark(c, 'tourney', { place: 'stonebridge', result: 'final' }).id, 'livia_tourney2');
  S.rival.level = [];
  S.rival.gossip = ['Hm.'];
  S.rival.ahead = ['Well, {name}.'];
  delete S.stands.coin.final;
  S.stands.envy = {};
  const errs = Array.from(CL.content.validate()).join('\n');
  for (const re of [/rival: no level line/, /rival: unknown kind gossip/, /rival ahead: no placeholders/, /stands coin final: needs words/, /stands: unknown motive envy/]) assert.match(errs, re);
});
