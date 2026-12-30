// P17-18 · Storming a fort: no blow through a wall, the garrison keeps to its wall, the foot wait for the ram or
// climb in turn as they are told, the parapet and the ram's roof, both arms on a small field, the assault called
// off when nobody goes, and the words that say what is happening and what decided it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { headlessUi } = require('./helpers/campaign-bot');

/** A practice assault, stepped by hand. @param {'attack' | 'defend'} side */
function begin(side = 'attack', { n = 40, ram = true, seed = 5 } = {}) {
  const { CL } = loadGame({ seed });
  CL.ui = headlessUi(CL);
  const said = [];
  const message = CL.ui.message;
  CL.ui.message = (t) => {
    said.push(t);
    message?.(t);
  };
  const enc = CL.assault.practice(n, side);
  enc.siege.ram = ram;
  CL.combat.startBattle(enc, { plan: CL.prep.plan(side === 'attack' ? 'balanced' : 'defensive', enc.mapDef) });
  const g = CL.game;
  const w = g.battleMap.wall;
  const out = (u) => (u.x - w.centre) * w.outside;
  const run = (seconds, each = () => {}) => {
    for (let t = 0; t < seconds && g.mode === 'battle'; t += 0.02) {
      CL.combat.update(0.02);
      each();
    }
  };
  return { CL, g, w, out, run, said, ladder: w.gaps.find((x) => x.kind === 'ladder'), gate: w.gaps.find((x) => x.kind === 'gate') };
}

test('a wall stands between two fighters unless the line between them runs through a ladder or a broken gate', () => {
  const { CL, g, w, ladder, gate } = begin();
  const at = (d, y) => ({ x: w.centre + w.outside * d, y });
  const solid = (ladder.y + gate.y) / 2;
  assert.equal(CL.assault.walled(g, at(30, solid), at(-30, solid)), true, 'through stone');
  assert.equal(CL.assault.walled(g, at(30, ladder.y), at(-30, ladder.y)), false, 'at a ladder');
  assert.equal(CL.assault.walled(g, at(30, gate.y), at(-30, gate.y)), true, 'the shut gate');
  assert.equal(CL.assault.walled(g, at(30, solid), at(80, solid)), false, 'the same side');
  CL.assault.breakGate(g);
  assert.equal(CL.assault.walled(g, at(30, gate.y), at(-30, gate.y)), false, 'the broken gate');
});

test('no blow lands through the wall', () => {
  const { CL, g, w, ladder, gate } = begin();
  const y = (ladder.y + gate.y) / 2;
  const spear = g.enemies.find((e) => e.troop === 'spearman');
  const mine = g.allies.find((a) => !a.ranged);
  g.allies = [mine];
  g.enemies = [spear];
  const swing = () => {
    Object.assign(mine, { x: w.centre + w.outside * 25, y, hp: mine.maxhp, alive: true, holdX: mine.x, holdY: y, guard: false });
    Object.assign(spear, { x: w.centre - w.outside * 25, y, target: mine, attackCooldown: 0, swing: { t: 0, hit: [], dir: [w.outside, 0] } });
  };
  for (let i = 0; i < 20; i++) {
    swing();
    for (let k = 0; k < 40; k++) {
      CL.combat.update(0.02);
      Object.assign(mine, { x: w.centre + w.outside * 25, y });
      Object.assign(spear, { x: w.centre - w.outside * 25, y });
    }
  }
  assert.equal(mine.hp, mine.maxhp);
});

test('with a ram the foot wait out of bowshot while a crew works it, then all go in when the gate falls', () => {
  const { CL, g, w, out, run, said } = begin();
  assert.match(said.join(' '), /Your foot wait for it to fall: Charge sends them up now/);
  run(20);
  const foot = g.allies.filter((a) => a.alive && !a.ranged);
  const crew = foot.filter((a) => a.crew);
  const rest = foot.filter((a) => !a.crew);
  assert.ok(crew.length >= 2 && crew.length <= CL.assault.STORM.crewMost, `a crew: ${crew.length}`);
  assert.ok(g.siege.ramT > 5, 'the ram is at work');
  assert.ok(rest.length > 0 && rest.every((a) => out(a) > 300), 'the rest far from the wall');
  assert.match(CL.assault.status(g), /Gate \d+%/);
  CL.assault.breakGate(g);
  let inside = 0;
  run(12, () => {
    inside = Math.max(inside, g.allies.filter((a) => a.alive && out(a) < 0).length);
  });
  assert.ok(inside >= 3, `in through the gate: ${inside}`);
  assert.ok(w);
});

test('Charge sends them up the ladders at once, a few at a time; the others stand back; Hold keeps them', () => {
  const { CL, g, w, out, run } = begin();
  CL.combat.order('infantry', 'charge');
  const at = CL.tuning.get('siege.at');
  let most = 0;
  let near = 0;
  run(12, () => {
    for (const x of w.gaps) if (x.kind === 'ladder') most = Math.max(most, g.allies.filter((a) => a.alive && CL.assault.climbing(g, a) && Math.abs(a.y - x.y) < x.h / 2).length);
    near = Math.max(near, g.allies.filter((a) => a.alive && !a.ranged && out(a) < 120).length);
  });
  assert.ok(most >= 1 && most <= at + 1, `on one ladder: ${most}`);
  assert.ok(near > 0, 'some have gone');
  const held = begin();
  held.CL.combat.order('infantry', 'hold');
  held.run(12);
  assert.ok(held.g.allies.filter((a) => a.alive && !a.ranged).every((a) => held.out(a) > 60), 'on Hold nobody goes to the wall');
});

test('on Follow they go up the ladder nearest the hero, once the hero is near the wall', () => {
  const { CL, g, w, out, run } = begin();
  CL.combat.order('infantry', 'follow');
  g.godMode = true;
  run(4);
  assert.ok(g.allies.filter((a) => a.alive && !a.ranged).every((a) => !a.called), 'the hero is far off: nobody is sent');
  const low = w.gaps.filter((x) => x.kind === 'ladder').at(-1);
  run(3, () => Object.assign(g.hero, { x: w.centre + w.outside * 200, y: low.y }));
  const sent = g.allies.filter((a) => a.alive && !a.ranged && !a.crew && a.way && out(a) > 0);
  assert.ok(sent.length > 0 && sent.every((a) => a.way === low), 'the ladder nearest the hero');
});

test('the garrison keeps to its wall: nobody comes out, though the foe stands in the field', () => {
  const { g, out, run } = begin('attack', { seed: 9 });
  let furthest = -999;
  run(20, () => {
    for (const e of g.enemies) if (e.alive && !e.routing) furthest = Math.max(furthest, out(e));
  });
  assert.ok(furthest < 40, `furthest out: ${Math.round(furthest)} px`);
  const d = begin('defend', { seed: 9 });
  d.CL.combat.order('infantry', 'charge');
  let mine = -999;
  d.run(12, () => {
    for (const a of d.g.allies) if (a.alive && !a.routing && !a.ranged && !d.g.enemies.some((e) => e.alive && d.out(e) < 0)) mine = Math.max(mine, d.out(a));
  });
  assert.ok(mine < 40, `your own on Charge: ${Math.round(mine)} px`);
});

test('the parapet covers defenders on the walkway from below, and the ram its crew; nobody else', () => {
  const { CL, g, w, gate } = begin();
  const [e, a] = [g.enemies[0], g.allies.find((u) => !u.ranged)];
  const below = { x: w.centre + w.outside * 200, y: 300 };
  Object.assign(e, { x: w.centre - w.outside * 40, y: 300 });
  assert.equal(CL.assault.parapet(g, e, below), CL.assault.RULES.parapet);
  Object.assign(e, { x: w.centre - w.outside * 200 });
  assert.equal(CL.assault.parapet(g, e, below), 0, 'in the courtyard: none');
  const above = { x: w.centre - w.outside * 40, y: 300 };
  Object.assign(a, { x: w.centre + w.outside * 40, y: gate.y, crew: false });
  assert.equal(CL.assault.parapet(g, a, above), 0, 'at the foot of the wall: none');
  a.crew = true;
  assert.equal(CL.assault.parapet(g, a, above), CL.assault.STORM.roof);
});

test('a small field has archers on both sides; the part of a garrison on this wall has some of every kind', () => {
  const { CL } = loadGame({ seed: 5 });
  const list = [...Array(30).fill('spearman'), ...Array(10).fill('skirmisher')];
  assert.equal(CL.assault.mixed(list, (x) => x).slice(0, 12).filter((t) => t === 'skirmisher').length, 3);
  assert.equal(CL.assault.mixed(list, (x) => x).length, 40);
  const part = CL.assault.onThisWall(list, 'attack');
  assert.equal(part.length, Math.ceil(40 * CL.assault.RULES.garrisonShare.attack));
  assert.ok(part.filter((t) => t === 'skirmisher').length >= 6);
});

test('nobody goes for the wall: the assault is called off, and the fort is not won by waiting; the ram counts as work', () => {
  const idle = begin('attack', { ram: false });
  for (const div of ['infantry', 'archer']) idle.CL.combat.order(div, 'hold');
  for (const a of idle.g.allies) Object.assign(a, { x: 120, holdX: 120, holdY: a.y });
  Object.assign(idle.g.hero, { x: 80 });
  idle.run(60);
  assert.equal(idle.g.mode, 'result');
  assert.equal(idle.g.result.win, false);
  assert.match(idle.said.join(' '), /called off/);
  const ram = begin('attack');
  for (const e of ram.g.enemies) if (e.ranged) e.ranged = { ...e.ranged, range: 1, maxRange: 1 };
  ram.CL.combat.order('archer', 'hold');
  for (const a of ram.g.allies) if (a.ranged) Object.assign(a, { x: 120, holdX: 120, holdY: a.y });
  Object.assign(ram.g.hero, { x: 80 });
  ram.run(75);
  assert.equal(ram.g.siege.gateOpen, true, 'the gate falls before anyone calls it off');
});

test('one line says what decided it', () => {
  const { CL, g } = begin();
  assert.match(CL.assault.decided(g, false), /Nobody got over the wall/);
  g.siege.over = true;
  assert.match(CL.assault.decided(g, false), /Too few got over/);
  g.siege.gateOpen = true;
  assert.match(CL.assault.decided(g, false), /The gate fell, but/);
  assert.match(CL.assault.decided(g, true), /once the gate was down/);
  g.siege.holdT = CL.assault.RULES.hold.seconds;
  assert.match(CL.assault.decided(g, true), /in the courtyard: you held it/);
  g.siege.ram = false;
  assert.match(CL.assault.decided(g, false), /3 days of siege would have brought a ram/);
  g.siege.side = 'defend';
  assert.match(CL.assault.decided(g, true), /thrown out again/);
  g.siege = null;
  assert.equal(CL.assault.decided(g, true), null);
});

test('defending on a small field, the more must wait in reserve the nearer the two sides come to even', () => {
  const { CL } = loadGame({ seed: 5 });
  const share = (size) => {
    const byNumbers = Math.round((size * 76) / 186);
    return CL.assault.wallShare(size, 76, 110, byNumbers) - byNumbers;
  };
  assert.ok(share(40) >= 2 && share(60) >= 2, 'a small field: more of yours');
  assert.ok(share(150) <= 1, 'where nearly everyone fits: by the numbers');
  assert.equal(CL.assault.wallShare(200, 76, 110, 76), 76, 'everyone fits');
  assert.equal(CL.assault.wallShare(40, 10, 110, 10), 10, 'never more than there are');
});

test('shaken attackers go back out of bowshot, not to the foot of the wall', () => {
  const { CL, g, w } = begin('defend');
  const e = g.enemies.find((u) => !u.ranged);
  Object.assign(e, { x: w.centre + w.outside * 60 });
  const to = CL.assault.fallBack(g, e);
  assert.ok((to.x - w.centre) * w.outside > CL.assault.STORM.back);
  Object.assign(e, { x: w.centre - w.outside * 60 });
  assert.equal(CL.assault.fallBack(g, e), null, 'inside: as in any battle');
  assert.equal(CL.assault.fallBack(g, g.allies[0]), null, 'nor a defender');
});
