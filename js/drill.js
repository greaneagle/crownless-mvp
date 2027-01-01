/* Crownless: learning to fight (P17-08). Two parts of the opening, both on the battle's own rules.
 *
 * The drill (`offer`, `start`): on the village green, before the ride, the witness has you walk, strike,
 * guard, parry and give an order. Each task waits until it is done; Not now passes one, and I know this
 * ends it all. It is a battle of its own that never reaches the campaign: nobody is hurt, no time passes,
 * nothing is gained and no result is written (`g.drill`; js/party.js endBattle comes here). The save keeps
 * only the lessons done (`c.story.guide.done`).
 *
 * P17-37: a tap on the ground walks you there, as in a village's streets (`tap`, `walk`); a mouse's click does
 * only while the first task is on, and strikes from then on. Real battles have neither.
 *
 * P17-11: the same drill again in any town's practice yard (`practise`), with a drillmaster in the witness's place.
 *
 * The first fight (`begin`, `wave`, `tick`; a story band's `tutorial` in data/quests.js):
 *   field: '@yard' (your realm's hideout, data/factions.js story.opening.yard) or a battle map
 *   first: n        so many stand outside; the rest come from the door once those are beaten
 *   leader: true    the last of them has a shield
 *   wait: true      your men hold until your order; with none, they go in by themselves after a while
 *   retry: troops   who is there after a loss; the fight may then also be left to your men
 *   steps           the prompts (js/tips.js), each only while its lesson is not yet done */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const TASKS = ['walk', 'strike', 'guard', 'parry', 'order'];
  /** Which of a fight's lessons (js/tips.js STEPS) each task teaches. */
  const LESSON = { walk: 'move', strike: 'attack', guard: 'block', parry: 'parry', order: 'order' };
  const NUM = {
    up: 74, // px: the post's place above the green's open spot, clear of a phone's buttons
    post: 44, // px: near enough to the post to hit it
    solid: 24, // px: nobody walks through it
    beside: 34, // px: where a tap on it takes you
    body: 16, // px: a tap's walk goes round the people
    blows: 2, // that land on it
    slow: { guard: 4.5, parry: 3 }, // the witness's wind-up is so many times longer
    rest: 1.3, // s between the witness's blows
    tries: 3, // parries missed before going on
    praise: 1.1, // s after a task before the next
    charge: 2.2, // s your men run in before it is over
  };
  const FIGHT = { alone: 10 }; // s your men wait for an order in the second step
  const DIALOGUE = 'opening_drill';

  const story = () => CL.story;
  const nameOf = () => (CL.game.drill?.yard ? 'The drillmaster' : story().format('{Cast:witness.short}'));

  // ---- The drill ----

  /** Is the drill to be had here and now: the stage that has one, on its green, taught, and not done? */
  function open(c = CL.campaign) {
    if (!c?.character || !['town', 'settlement', 'talk'].includes(CL.game.mode)) return false;
    const st = story().currentStages(c).find((x) => x.st.drill)?.st;
    return Boolean(st && c.world.location === story().castOf(c)?.start && story().guideLevel(c) === 'full' && !story().state(c).guide.done.includes('drill'));
  }

  /** The witness asks, once a visit (js/tips.js tick); the list of first steps asks again. Returns the dialogue to open, or null. */
  function offer(c = CL.campaign) {
    const g = CL.game;
    if (!['town', 'settlement'].includes(g.mode) || !open(c) || g.drillAsked === c) return null;
    g.drillAsked = c;
    return DIALOGUE;
  }

  const spot = (hub) => ({ x: hub.places.drill.x - 8, y: hub.places.drill.y - NUM.up });

  /** The green as a field to fight on: the village's own houses, trees and road (data/town_hubs.js). */
  function green(c) {
    const hub = CL.town.hubFor(c.world.location);
    const at = spot(hub);
    const culture = CL.realm.faction(story().castOf(c).crown, c)?.culture || 'border';
    return {
      id: 'village_drill',
      name: hub.name,
      mounts: false,
      mountsWhere: 'the green',
      tileset: '16x16',
      width: CL.W,
      height: CL.H,
      bounds: CL.units.BOUNDS,
      land: { kind: 'green', seed: hub.weathered?.seed || 1, words: `On the green in ${hub.name}.` },
      ground: { base: hub.ground.base, tracks: hub.ground.roads.map((r) => (r.w > r.h ? { line: [[r.x, r.y + r.h / 2], [r.x + r.w, r.y + r.h / 2]], hw: r.h / 2 } : { line: [[r.x + r.w / 2, r.y], [r.x + r.w / 2, r.y + r.h]], hw: r.w / 2 })), patches: [{ color: '#a28e61', x: at.x, y: at.y, rx: 110, ry: 50 }] },
      decor: hub.decor,
      obstacles: hub.obstacles.map((o, i) => ({ ...o, culture, seed: o.seed ?? i, ...(o.r && !['well', 'statue'].includes(o.look) && !o.look ? { look: 'tree' } : {}) })),
      spawn: { hero: { x: at.x - 130, y: at.y - 5 }, enemies: { x0: at.x, x1: at.x + 1, y0: at.y, y1: at.y + 1 } },
    };
  }

  /** What there is to practise with what you hold. */
  function tasksFor(g, yard = false) {
    const guards = (g.hero.guardKind || 'none') !== 'none';
    const parries = guards && CL.settings.get('timedParry') !== false && CL.tuning?.get('parry.on') !== false;
    return TASKS.filter((k) => (k === 'guard' ? guards : k === 'parry' ? parries : k === 'order' ? yard || g.allies.length > 0 : true));
  }

  const STILL = { reach: 0, damage: 0, armor: 0, ranged: null, canBlock: false, guardKind: 'none', hp: 1e6, maxhp: 1e6 };

  function start(c = CL.campaign) {
    if (!open(c)) return false;
    return run(c, green(c), spot(CL.town.hubFor(c.world.location)));
  }

  const YARD = { post: { x: 598, y: 290 }, men: 4 }; // P17-11: where the post stands in the lists, and how many of yours come

  /** P17-11: the drill again, in a town's practice yard. */
  function practise(c = CL.campaign) {
    if (CL.game.mode === 'battle' || !c?.character || !CL.training.yard(c)) return false;
    return run(c, { ...CL.arena.mapFor(CL.tourney.rules().map), mounts: false }, YARD.post, true);
  }

  /** The post at `at` on this field; `yard`: a drillmaster shows you, not the witness. */
  function run(c, mapDef, at, yard = false) {
    CL.combat.startBattle({ id: 'opening_drill', name: yard ? 'Practice yard' : 'On the green', drill: true, mapDef, waves: [{ looter: 1 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    const g = CL.game;
    const post = g.enemies[0];
    if (yard) {
      g.allies.length = Math.min(g.allies.length, YARD.men);
      Object.assign(g, { allyReserve: [], joining: [] });
      Object.assign(g.hero, { x: at.x - 130, y: at.y - 5 });
    }
    Object.assign(post, STILL, { drillTarget: 'range', speed: 0, x: at.x, y: at.y });
    // The witness steps out of your company to be struck at, and back into it for the last task.
    const who = c.roster.find((s) => s.name === story().person('witness', c)?.name);
    const i = Math.max(0, g.allies.findIndex((a) => a.soldierId === who?.id));
    const master = yard ? CL.units.makeUnit(0, 0, 'enemy', 'footman') : g.allies.splice(i, 1)[0] || null;
    if (master) {
      Object.assign(master, { team: 'enemy', master: true, canBlock: false, x: at.x - 62, y: at.y - 66, face: 'right', target: g.hero });
      g.enemies.push(master);
    }
    for (const [k, a] of g.allies.entries()) {
      const y = at.y - 50 + k * 50;
      Object.assign(a, { x: at.x - 215, y, holdX: at.x - 215, holdY: y, face: 'right' });
    }
    for (const div of Object.keys(g.orders)) g.orders[div] = 'hold';
    lead(g);
    g.drill = { yard, tasks: [], i: 0, master, post, given: {}, misses: 0, struck: 0, wait: 0, was: null, passed: {} };
    g.drill.tasks = tasksFor(g, yard).filter((k) => master || !['guard', 'parry'].includes(k));
    CL.ui.message(`“This way,” says ${yard ? 'the drillmaster' : nameOf()}.`);
    ask(g);
    CL.diag.log('info', 'Drill begun', { tasks: g.drill.tasks, yard });
    return true;
  }

  /** The task now, or null. */
  const task = (g = CL.game) => g.drill?.tasks[g.drill.i] || null;
  /** Its prompt: an order is two of them. */
  const prompt = (g) => (task(g) === 'order' ? (g.drill.given.follow ? 'send' : 'call') : task(g));

  function ask(g) {
    const d = g.drill;
    const h = g.report.hero;
    d.was = { blocks: h.blocks, parries: h.parries || 0 };
    if (task(g) === 'order' && d.master?.team === 'enemy') {
      // Back among your own.
      g.enemies = g.enemies.filter((e) => e !== d.master);
      const [x, y] = [d.post.x - 215, d.post.y + 30];
      Object.assign(d.master, { team: 'ally', master: false, swing: null, holdX: x, holdY: y, target: null, div: g.allies[0]?.div || 'infantry' });
      g.allies.push(d.master);
    }
    CL.tips.prompt(prompt(g), nameOf());
  }

  function done(g, k) {
    const { was, given } = g.drill;
    const h = g.report.hero;
    if (k === 'walk') return Math.hypot(g.hero.x - g.drill.post.x, g.hero.y - g.drill.post.y) < NUM.post;
    if (k === 'strike') return g.drill.struck >= NUM.blows;
    if (k === 'guard') return h.blocks > was.blocks;
    if (k === 'parry') return (h.parries || 0) > was.parries;
    return Boolean(given.charge);
  }

  const WELL = { walk: '“Good.”', strike: '“That is how it goes.”', guard: '“Well held.”', parry: '“There! While he is open, strike.”', order: '“They will do as you say.”' };

  /** On to the next task, or the end; `well`: it was done, not passed. */
  function next(g, well, words = '') {
    const d = g.drill;
    const k = task(g);
    if (well) story().lessonDone(CL.campaign, LESSON[k]);
    if (words) CL.ui.message(words);
    CL.tips.prompt(null);
    if (d.walkTo && k === 'walk') CL.combat.aim(g.hero, d.post); // P17-37: there, and facing it
    d.walkTo = null;
    d.i++;
    d.wait = k === 'order' && well ? NUM.charge : well ? NUM.praise : 0.01;
  }

  /**
   * P17-37: a tap on the field (canvas coordinates): walk there, or to the post's near side. `mouse`: a click,
   * which walks in the first task only. Returns whether the press was used.
   */
  function tap(g, sx, sy, mouse = false) {
    const d = g.drill;
    if (!d || g.mode !== 'battle' || g.paused || !g.hero?.alive || (mouse && task(g) !== 'walk')) return false;
    let { x, y } = CL.camera.toWorld(g, sx, sy);
    const { post, master } = d;
    const h = g.hero;
    const atPost = Math.abs(x - post.x) < NUM.solid && y > post.y - 48 && y < post.y + NUM.solid;
    if (atPost) [x, y] = [post.x + (h.x < post.x ? -1 : 1) * NUM.beside, post.y];
    const people = [master, ...g.allies].filter((u) => u?.alive);
    const far = { x: -1e6, y: -1e6, w: 0, h: 0 }; // no gate here
    d.walkTo = { x, y, npc: null, atPost, field: { hero: h, npcs: [], hub: { exitZone: far }, bounds: g.battleMap?.bounds, solid: (a, b) => Math.hypot(a - post.x, b - post.y) < NUM.solid || people.some((u) => Math.hypot(a - u.x, b - u.y) < NUM.body) } };
    return true;
  }

  /** P17-37: a step of that walk (js/combat.js updateHero). `busy`: the player walks, strikes or blocks, which ends it. */
  function walk(g, dt, busy) {
    const w = g.drill.walkTo;
    if (!w) return;
    if (busy) g.drill.walkTo = null;
    else if (!CL.units.isCommitted(g.hero) && CL.town.walkOn(w.field, w, dt)) {
      if (w.atPost) CL.combat.aim(g.hero, g.drill.post);
      g.drill.walkTo = null;
    }
  }

  /** Each step of the drill's battle, instead of who has won (js/combat.js). */
  function update(g, dt) {
    const d = g.drill;
    for (const u of [g.hero, ...g.allies]) {
      const [x, y] = [u.x - d.post.x, u.y - d.post.y];
      const far = Math.hypot(x, y);
      if (far < NUM.solid) [u.x, u.y] = [d.post.x + (far ? x / far : -1) * NUM.solid, d.post.y + (far ? y / far : 0) * NUM.solid];
    }
    if (d.wait > 0) {
      d.wait -= dt;
      if (d.wait > 0) return;
      if (!task(g)) return end();
      return ask(g);
    }
    const k = task(g);
    if (done(g, k)) return next(g, true, WELL[k]);
    if (k === 'parry' && d.misses >= NUM.tries) return next(g, false, '“It takes practice. Try it when it counts.”');
    if (CL.tips.prompted() !== prompt(g)) CL.tips.prompt(prompt(g), nameOf());
  }

  /** Not now, on a task's card. */
  function pass() {
    const g = CL.game;
    if (g.drill && task(g)) next(g, false);
  }

  /** An order given (js/combat.js order). */
  function ordered(g, cmd) {
    if (g.drill && task(g) === 'order') {
      if (cmd === 'charge' && !g.drill.given.follow) return; // called first, then sent
      g.drill.given[cmd] = true;
    }
  }

  /** The post stands; the witness waits, or comes and swings slowly. True: moved here, not by the battle's AI. */
  function drive(g, u, dt) {
    if (u === g.drill.post) {
      u.flash = Math.max(0, u.flash - dt);
      return true;
    }
    if (!u.master) return false;
    CL.combat.tickTimers(u, dt);
    const k = task(g);
    const slow = NUM.slow[k];
    CL.combat.aim(u, g.hero);
    if (!slow || g.drill.wait > 0 || u.swing) return true;
    // On your side away from the post, so he is never behind it; you turn to him as he strikes.
    const h = g.hero;
    const x = h.x + (h.x < g.drill.post.x ? -1 : 1) * (u.reach - 10);
    const far = Math.hypot(x - u.x, h.y - u.y);
    if (far > 4) CL.units.move(u, x - u.x, h.y - u.y, dt);
    if (far > 14) return true;
    if (u.attackCooldown <= 1e-6 && CL.combat.startAttack(u)) {
      CL.combat.aim(h, u);
      u.swing.slow = slow;
      u.attackCooldown = CL.profile.timingOf(u).total + CL.profile.timingOf(u).windup * (slow - 1) + NUM.rest;
    }
    return true;
  }

  /** A blow in the drill hurts nobody: it is stopped by a guard or it touches (js/combat.js strike). */
  function blow(g, target, source, guarded) {
    if (target === g.drill.post && source === g.hero) g.drill.struck++;
    if (target === g.hero && task(g) === 'parry') g.drill.misses++;
    g.effects.push({ x: target.x, y: target.y - 17, t: 0.2, color: '#f6daa6', kind: 'block' });
    CL.audio?.play(guarded ? 'block' : 'hit', 0.8);
    target.flash = guarded ? 0 : 0.14;
    if (target === g.hero && !guarded) CL.ui.message(task(g) === 'guard' ? '“Too late. Hold it up and wait for me.”' : '“Touched! Again.”');
    else if (target === g.hero && task(g) === 'parry') CL.ui.message(g.parryFrom == null ? '“Blocked. Lower it first, then raise it as I strike.”' : '“Blocked. A little later.”');
    return guarded ? 'blocked' : 'hit';
  }

  /** The drill is over, or not wanted: remembered, and back to the green. */
  function skip(c = CL.campaign) {
    story().lessonDone(c, 'drill');
    return true;
  }
  function end() {
    const g = CL.game;
    if (!g.drill) return null;
    const { yard } = g.drill;
    g.drill = null;
    if (!yard) skip();
    CL.tips.prompt(null);
    Object.assign(g, { mode: 'result', allies: [], enemies: [], arrows: [], effects: [], battleMap: g.town?.hub || null });
    CL.save.write();
    CL.town.backToPlace();
    CL.ui.message(yard ? '“You will do,” says the drillmaster.' : story().format('“You will do,” says {cast:witness.short}. “The road to {cast:hideout} is waiting.”'));
    CL.diag.log('info', 'Drill over');
    return null;
  }

  // ---- The first fight ----

  /** The field a story fight names. @param {any} t its \`tutorial\` */
  function fieldOf(t, c = CL.campaign) {
    if (t.field !== '@yard') return t.field;
    return CL.realm.faction(story().castOf(c)?.crown, c)?.story?.opening?.yard || 'grass_field';
  }

  /** P17-17: a yard with two ways in: what is asked before you go (the witness's words, if they are with you), or null. */
  function ways(c = CL.campaign) {
    const o = CL.realm.faction(story().castOf(c)?.crown, c)?.story?.opening;
    if (!o || !CL.content.table('battle_maps')[`${o.yard}_back`]) return null;
    const there = story().test({ soldier: 'witness', is: 'up' }, c);
    const says = (line) => (there ? `${story().person('witness', c).short}: “${line}”` : '');
    return {
      ask: there ? o.words.ways : 'There is the front, and there is the old gate at the back.',
      options: [['front', 'The front. Let him see us coming.', says('The front, then. Livia would approve.')], ['back', 'The back. Show me.', says('Mind the step. Mind the goat, too.')]]
    };
  }
  /** The way chosen: remembered, as every kingdom's small choice is. */
  function goBy(way, c = CL.campaign) {
    story().apply([{ set: 'q0_choice', to: way }], c);
  }

  // ---- P17-17: what moves in a yard ----

  /** The water that creeps, and who is on the roof. Nothing here draws from the game's chance, or hurts anyone. */
  const ROOF = { first: 3, every: 4.5, flight: 0.9, shields: 4 };
  function setYard(g) {
    // By the back: the fight as it was set up, all of it the other way round, so neither way is easier.
    const back = story().test({ flag: 'q0_choice', is: 'back' }) && CL.content.table('battle_maps')[`${g.battleMap.id}_back`];
    if (back) {
      for (const u of [g.hero, ...g.allies, ...g.enemies]) {
        for (const k of ['x', 'holdX']) if (Number.isFinite(u[k])) u[k] = g.battleMap.width - u[k];
        u.face = { left: 'right', right: 'left' }[u.face] || u.face;
      }
      for (const d of CL.divisions.SLOTS) g.facings[d] = 'left';
      g.battleMap = { ...back, id: back.id };
      g.place = back.land.words;
    }
    const m = g.battleMap;
    if (m?.ground?.tide) g.battleMap = { ...m, slow: m.slow.map((z) => ({ ...z })), ground: { ...m.ground, pools: m.ground.pools.map((p) => ({ ...p })) } };
    g.roof = m?.ground?.roof ? { at: m.ground.roof, thrown: [] } : null;
  }
  function moveYard(g) {
    const gr = g.battleMap?.ground;
    if (gr?.tide) {
      const from = CL.content.table('battle_maps')[g.battleMap.id].ground.pools[0];
      const k = Math.min(1, g.t / gr.tide.seconds);
      for (const e of [gr.pools[0], g.battleMap.slow[0]]) for (const r of ['rx', 'ry']) e[r] = from[r] + (gr.tide[r] - from[r]) * k;
    }
    const roof = g.roof;
    if (roof && roof.thrown.length < ROOF.shields && g.t >= ROOF.first + roof.thrown.length * ROOF.every) {
      const foe = g.enemies.find((e) => e.alive);
      const n = roof.thrown.length;
      if (foe) roof.thrown.push({ t: g.t, x: foe.x + [30, -26, 34, -32][n], y: foe.y + [18, -20, -14, 22][n] });
    }
  }

  /** Its men, in its steps: the first outside, the rest from the door. */
  function wavesOf(t, troops) {
    const list = CL.autoresolve.expand(troops);
    const n = Math.min(t.first || list.length, list.length);
    return [list.slice(0, n), list.slice(n)].filter((w) => w.length).map((w) => CL.autoresolve.collapse(w));
  }

  const stepped = (g) => Boolean(g.encounterDef?.tutorial?.wait);
  /** The orders go to a division that is there. */
  function lead(g) {
    if (g.allies.length && !CL.divisions.members(g, g.group).length) g.group = g.allies[0].div || CL.divisions.SLOTS.find((d) => CL.divisions.members(g, d).length) || g.group;
  }
  /** Hold where you stand. */
  function wait(g) {
    for (const div of Object.keys(g.orders)) g.orders[div] = 'hold';
    for (const a of g.allies) Object.assign(a, { holdX: a.x, holdY: a.y });
  }

  function begin(g) {
    g.waiting = null;
    g.roof = null;
    if (!stepped(g)) return;
    lead(g);
    setYard(g);
    wait(g);
    CL.ui.message(g.totalWaves > 1 ? 'Only one is outside. He is yours.' : 'They have seen you.');
  }

  /** The next of them come out. */
  function wave(g) {
    if (!stepped(g) || g.wave < 2) return false;
    const last = g.enemies.at(-1);
    if (last && g.encounterDef.tutorial.leader) Object.assign(last, { canBlock: true, guardKind: 'shield', shielded: true });
    if (g.hero.alive && g.allies.some((a) => a.alive)) {
      wait(g);
      g.waiting = { since: g.t };
      CL.ui.message(CL.tips.say(CL.tips.touchy() ? 'More of them! Your men wait for your order: ORDERS, then Charge.' : 'More of them! Your men wait for your order: {k:charge} to charge.'));
    } else CL.ui.message('More of them!');
    return true;
  }

  /** Your men wait for your word, but not for ever. */
  function tick(g) {
    if (stepped(g)) moveYard(g);
    if (!g.waiting || g.t - g.waiting.since < FIGHT.alone) return;
    g.waiting = null;
    for (const div of Object.keys(g.orders)) g.orders[div] = 'charge';
    CL.ui.message(story().format('“We are with you!” Your men go in.'));
  }

  /** Has this band beaten you before (it stands as its \`retry\`)? */
  const beaten = (t, troops) => {
    const n = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
    return Boolean(t?.retry) && n(troops) <= n(t.retry);
  };

  CL.drill = { TASKS, NUM, FIGHT, DIALOGUE, open, offer, start, practise, YARD, tap, walk, update, drive, blow, ordered, pass, skip, end, task, green, fieldOf, wavesOf, begin, wave, tick, beaten, ways, goBy, ROOF };
})(typeof window !== 'undefined' ? window : globalThis);
