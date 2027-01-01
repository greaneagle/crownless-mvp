/* Crownless walkable towns (GDD §8; P10-03: every capital and free city, data/town_hubs.js). Walk the hero around with the battle controls
 * (or tap a spot / a person to walk there); talk to people to open their menus; leave by the gate.
 * Time does not pass in town. Buildings are battle-map obstacles, so collision is shared with battle.
 * State: CL.game.town (transient; you always re-enter at the gate). */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const TALK_RANGE = 46; // px from the hero to an NPC
  const TAP_RADIUS = 28; // px around an NPC that counts as tapping them
  const NPC_SPEED = 40;
  const NPC_PAUSE = 1.5; // seconds at each end of a pacing loop
  const ARRIVE = 6;
  const CELL = 8; // px: the squares a way round is looked for on
  const REACH = TALK_RANGE - 8; // px: a way to a person ends this near, well in range to talk
  const GIVE_UP = 0.5; // s without getting on before a tap's walk ends

  const g = () => CL.game;
  // Who a town's people are (data/town_hubs.js `role`); each hub has the first three and an elder or official.
  const ROLES = ['innkeeper', 'merchant', 'recruiter', 'elder', 'official', 'guard'];
  const hubFor = (sid) => (sid ? Object.values(CL.content.table('town_hubs')).find((h) => h.settlement === sid) || null : null);

  /**
   * P17-05: the streets of `sid` as they can be walked now, or null: a village raided lately has only its
   * menu. A village lost or taken keeps its green; what it offers there is its menu's to say.
   */
  function streetsOf(sid, c = CL.campaign) {
    const hub = hubFor(sid);
    const raided = hub?.village ? c?.holdings?.[sid]?.raided : null;
    return raided != null && raided > c.day - (CL.armies?.RULES.raid.days ?? 30) ? null : hub;
  }

  /** Is the opening being played from here? */
  const openingHere = (sid, c = CL.campaign) => Boolean(c?.story && CL.story.openingOn(c) && CL.story.castOf(c)?.start === sid);

  /**
   * P17-05: on its village's green, the opening's volunteers, while the giver's purse has places. Those who
   * joined are not there again. (P17-06: who saw it stands by the cart as a story person, below.)
   */
  function openingPeople(sid, hub, c) {
    if (!hub.places || !openingHere(sid, c)) return [];
    const left = CL.story.volunteers(c, sid)?.left || 0;
    const joined = new Set(c.roster.map((s) => s.name));
    return (hub.volunteers || []).filter((x) => !joined.has(x.name)).slice(0, left).map((v) => ({ ...v, action: 'volunteer' }));
  }

  // P17-06: where your people walk, beside and behind you.
  const BESIDE = [[-34, 8], [-20, -26], [-54, -14]];
  const FOLLOW_SPEED = 118; // px/s, a little under yours: they catch up when you stop
  const COME_SPEED = 96; // px/s: the giver, walking up to you
  const COME_NEAR = 46; // px: near enough to speak
  const COME_FOR = 8; // s she tries before she waits to be asked

  /** P17-06: while the opening is played here, your company as it stands with you: the neighbours and the witness as they looked before they joined. */
  function besideYou(sid, hub, c, hero) {
    if (!hub.places || !openingHere(sid, c)) return [];
    const w = CL.story.person('witness', c);
    const known = [...(hub.volunteers || []), ...(w ? [{ id: 'opening_witness', name: w.name, gender: w.he === 'she' ? 'female' : undefined, role: w.he === 'she' ? 'townswoman' : 'townsman', figure: w.look, ...hub.places.witness }] : [])];
    return c.roster.map((s) => known.find((k) => k.name === s.name)).filter(Boolean).slice(0, BESIDE.length)
      .map((k, i) => ({ ...k, x: hero.x + BESIDE[i][0], y: hero.y + BESIDE[i][1], face: hero.face, anim: 0 }));
  }

  /** One step of `n` toward (x, y); true once there (within `near`). */
  function stepTo(n, x, y, speed, dt, near = ARRIVE) {
    const d = Math.hypot(x - n.x, y - n.y);
    if (d <= near) return true;
    const step = Math.min(d, speed * dt);
    n.x += ((x - n.x) / d) * step;
    n.y += ((y - n.y) / d) * step;
    n.face = Math.abs(x - n.x) > Math.abs(y - n.y) ? (x < n.x ? 'left' : 'right') : y < n.y ? 'up' : 'down';
    return false;
  }

  /** P17-06: the giver walks up to you and speaks; true when the talk has opened. */
  function comeOver(t, dt) {
    if (!t.comer || CL.loading?.active?.()) return false;
    const n = t.npcs.find((x) => x.dialogue && CL.content.table('dialogue')[x.dialogue]?.cast === t.comer.role);
    t.comer.left -= dt;
    if (!n || t.comer.left <= 0) {
      t.comer = null;
      if (n) n.back = true;
      return false;
    }
    if (!stepTo(n, t.hero.x, t.hero.y, COME_SPEED, dt, COME_NEAR)) return false;
    t.hero.face = n.x < t.hero.x ? 'left' : 'right';
    open(n);
    return true;
  }

  /**
   * A town's people as the story casts them (P10-04): its own, with your start town's elder and
   * recruiter speaking the story, and the story's people placed here (a dialogue whose `place` is a
   * role: your realm's envoy and Mara at home, the rival's envoy and caravan master in its town) at
   * the hub's `spots`, while there are spots.
   */
  function peopleOf(sid) {
    const hub = hubFor(sid);
    if (!hub) return [];
    const own = hub.npcs.map((n) => {
      const d = n.dialogue || CL.story.streetDialogue(sid, n.id);
      return d ? { ...n, dialogue: d } : n;
    });
    const placed = CL.story.peopleAt(sid).filter((t) => typeof t.place === 'string' && t.place[0] === '@');
    const spots = hub.spots || [];
    const free = spots.slice();
    const story = placed.map((t) => ({ t, at: hub.places?.[t.cast] || free.shift() })).filter((p) => p.at).map(({ t, at }) => {
      const look = CL.story.lookOf(t);
      return { id: t.id, name: CL.story.speakerOf(t), tag: (hub.places?.[t.cast] && CL.story.person(t.cast)?.short) || look.tag, role: look.role, companion: look.companion, gender: look.gender, figure: look.figure, x: at.x, y: at.y, action: 'talk', dialogue: t.id, visible: t.visible, lines: ['…'] };
    });
    const masters = CL.campaign ? CL.training.here(CL.campaign, sid).map((m, i) => ({
      ...CL.training.npc(m),
      x: hub.spawn.x + 65 + 42 * i, y: hub.spawn.y - 24
    })) : [];
    return [...own, ...story, ...(CL.campaign ? openingPeople(sid, hub, CL.campaign) : []), ...masters];
  }

  /** P17-13: what a person of the streets has for you (CL.story.matter), or null. */
  const matterOf = (sid, n) => (CL.campaign?.story ? CL.story.matter(CL.campaign, sid, n) : null);

  /** P17-13: everyone in a place with something for you, first things first: [{ name, words }]. */
  function waiting(c, sid) {
    const people = [...peopleOf(sid).filter((n) => CL.story.test(n.visible)), ...CL.story.peopleAt(sid, c).map((t) => ({ id: t.id, dialogue: t.id, name: CL.story.speakerOf(t, c) }))];
    const one = people.filter((n, i) => people.findIndex((q) => (q.dialogue || q.id) === (n.dialogue || n.id)) === i);
    const marked = one.map((n) => ({ name: n.name, matter: CL.story.matter(c, sid, n) })).filter((n) => n.matter);
    return CL.story.byMatter(marked, (n) => n).map((n) => ({ name: n.name, words: n.matter.words }));
  }

  /** Who is in the streets now, as the scene keeps them. */
  const present = (sid) => peopleOf(sid).filter((n) => CL.story.test(n.visible)).map((n) => ({ ...n, home: { x: n.x, y: n.y }, face: 'down', anim: 0, leg: 0, wait: 0, lineIndex: 0, matter: matterOf(sid, n) }));

  /** Enter a settlement's town scene (if it has one). Returns false for menu-only settlements. */
  function enter(sid = CL.campaign.world.location) {
    const hub = streetsOf(sid);
    if (!hub) return false;
    const at = hub.begin && CL.story.holdAt(CL.campaign, sid) ? hub.begin : hub.spawn; // P17-05: the game begins on the green
    const hero = CL.units.makeUnit(at.x, at.y, 'ally', 'hero');
    hero.face = 'right';
    g().town = {
      hub,
      hero,
      // People with a `visible` condition only appear when the story allows (e.g. Mara after Q2).
      npcs: present(sid),
      near: null,
      walkTo: null,
      company: besideYou(sid, hub, CL.campaign, hero), // P17-06
      comer: null,
    };
    const role = CL.story.comes(CL.campaign, sid);
    if (role) g().town.comer = { role, left: COME_FOR };
    g().battleMap = hub; // buildings collide like battle obstacles
    g().placeMode = 'town';
    CL.ui.changeMode('town');
    return true;
  }

  /** Go to a settlement: its town scene if it has one, otherwise its menu. */
  /**
   * Go to a settlement: its menu by default (owner playtest finding F-3), with "Walk the streets" one
   * tap away. A walkable place whose hub says `entry: 'streets'` (content, so mods can choose) opens
   * on its streets instead; one that says 'opening' does while the opening is played from it (P17-05).
   */
  function enterPlace(sid = CL.campaign.world.location) {
    CL.troopTree.seeOffers(CL.campaign); // the troops for hire here are on the hiring buttons: now seen
    const entry = hubFor(sid)?.entry;
    if ((entry === 'streets' || (entry === 'opening' && openingHere(sid))) && enter(sid)) return;
    g().placeMode = 'settlement';
    g().townPage = 'home';
    CL.ui.changeMode('settlement');
  }

  /**
   * A town's person by role, for the story to cast (P10-04): the innkeeper, merchant, recruiter,
   * elder or official, or guard of settlement sid. 'elder' falls back to the official and back.
   * Returns the hub's NPC data, or null for a menu-only place.
   */
  function cast(sid, role) {
    const people = hubFor(sid)?.npcs.filter((n) => !n.visible) || [];
    const pick = (r) => people.find((n) => n.role === r);
    return pick(role) || (role === 'elder' ? pick('official') : role === 'official' ? pick('elder') : null) || null;
  }

  /** People in a walkable place's streets who have a conversation, for its menu ("Talk to …"). */
  function streetPeople(sid = CL.campaign.world.location) {
    return peopleOf(sid).filter((n) => n.dialogue && CL.story.test(n.visible)).map((n) => ({ id: n.dialogue, name: n.name, npc: n.id }));
  }

  function npcAt(px, py) {
    const t = g().town;
    return t?.npcs.find((n) => Math.hypot(n.x - px, n.y - 16 - py) <= TAP_RADIUS) || null;
  }

  const inZone = (z, x, y, pad = 0) => x >= z.x - pad && x <= z.x + z.w + pad && y >= z.y - pad && y <= z.y + z.h + pad;

  /** Nothing in the way of a straight walk from a to b? (`open(x, y)`: may the hero stand there?) */
  function straight(open, ax, ay, bx, by) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let i = 1; i <= n; i++) if (!open(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
    return true;
  }

  /**
   * The way a tap's walk takes: the points to walk to in turn, straight from each to the next. Straight there
   * when nothing is in the way; else the shortest way round the walls, to within talking range of a person, or
   * as near as one can come to a spot. Never through the gate, unless the gate is what was tapped.
   * P17-37: the drill's field too (js/drill.js): its own `bounds`, and `solid(x, y)` for the post and the people.
   * @param {any} t the town scene @param {{x: number, y: number, npc: string | null}} to
   */
  function wayTo(t, to) {
    const { x: hx, y: hy } = t.hero;
    const b = t.bounds || CL.units.BOUNDS;
    const z = t.hub.exitZone;
    const out = inZone(z, to.x, to.y) && !to.npc;
    const shut = (x, y) => CL.units.blocked(x, y) || Boolean(t.solid?.(x, y));
    const open = (x, y) => x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY && !shut(x, y) && (out || !inZone(z, x, y, 2));
    if (straight(open, hx, hy, to.x, to.y)) return [[to.x, to.y]];
    // Every square the hero can come to, the nearest first, and the square it was come to from.
    const cols = Math.ceil((b.maxX - b.minX) / CELL) + 3; // a square over on every side
    const rows = Math.ceil((b.maxY - b.minY) / CELL) + 3;
    const at = (k) => [b.minX + ((k % cols) - 1) * CELL, b.minY + (Math.floor(k / cols) - 1) * CELL];
    // Which squares are free, found once: walls don't move (0 not looked at yet, 1 free, 2 not).
    t.ground ||= new Uint8Array(cols * rows);
    const free = (k) => {
      const [x, y] = at(k);
      if (!t.ground[k]) t.ground[k] = x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY && !shut(x, y) ? 1 : 2;
      return t.ground[k] === 1 && (out || !inZone(z, x, y, 2));
    };
    const from = new Int32Array(cols * rows).fill(-2); // -2 not come to, -1 a beginning
    // Begin at the free squares around the hero, nearest first (hard by a wall, their own may not be free).
    const near = [];
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) near.push((Math.round((hy - b.minY) / CELL) + 1 + j) * cols + Math.round((hx - b.minX) / CELL) + 1 + i);
    const away = (k) => Math.hypot(at(k)[0] - hx, at(k)[1] - hy);
    const start = near.filter((k) => k >= 0 && k < from.length && free(k)).sort((p, q) => away(p) - away(q))[0];
    if (start === undefined) return [[to.x, to.y]];
    from[start] = -1;
    const queue = [start];
    const person = to.npc && t.npcs.find((n) => n.id === to.npc);
    let goal = start;
    let best = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const k = queue[i];
      const [x, y] = at(k);
      const d = person ? Math.hypot(person.x - x, person.y - y) : Math.hypot(to.x - x, to.y - y);
      if (d < best) [goal, best] = [k, d];
      if (person && d <= REACH) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const next = k + dy * cols + dx;
        if (from[next] !== -2 || !free(next)) continue;
        if (dx && dy && !(free(k + dx) && free(k + dy * cols))) continue; // not across a corner
        from[next] = k;
        queue.push(next);
      }
    }
    const path = [];
    for (let k = goal; k !== -1; k = from[k]) path.push(at(k));
    path.reverse();
    if (!person && open(to.x, to.y) && straight(open, ...path.at(-1), to.x, to.y)) path.push([to.x, to.y]);
    // Cut the squares' corners: from each point on, the furthest that can be walked to straight.
    const way = [];
    let p = [hx, hy];
    for (let i = 0; i < path.length; ) {
      let j = path.length - 1;
      while (j > i && !straight(open, ...p, ...path[j])) j--;
      p = path[j];
      way.push(p);
      i = j + 1;
    }
    return way;
  }

  /** One step of a tap's walk. True when it has arrived, or can come no further. */
  function walkOn(t, w, dt) {
    if (!w.way || Math.hypot(w.x - w.for[0], w.y - w.for[1]) > 2 * ARRIVE) Object.assign(w, { way: wayTo(t, w), for: [w.x, w.y] }); // again when a pacing person has moved on
    const hero = t.hero;
    const [x, y] = w.way[0];
    const d = Math.hypot(x - hero.x, y - hero.y);
    if (d <= (w.way.length > 1 ? 3 : ARRIVE)) {
      w.way.shift();
      if (!w.way.length && !w.npc) return true;
      if (!w.way.length) w.way = null; // here, but they have stepped away: look again
    } else CL.units.move(hero, (x - hero.x) / d, (y - hero.y) / d, Math.min(dt, d / hero.speed)); // never past the corner
    // Stopped is half a second without getting on. One short frame is not: it moves the hero less than a pixel.
    if (!w.seen || Math.hypot(hero.x - w.seen[0], hero.y - w.seen[1]) > ARRIVE) Object.assign(w, { seen: [hero.x, hero.y], still: 0 });
    else w.still += dt;
    return w.still > GIVE_UP;
  }

  /** P17-23: how the streets are drawn: `k` times their size, from `y` down. On a wide phone they fill it and follow you up and down. */
  function view() {
    const k = CL.view.w / CL.W;
    const y = g().town?.hero?.y ?? CL.H / 2;
    return { k, y: Math.max(0, Math.min(CL.H - CL.H / k, y - (CL.H / k) * 0.64)) }; // the hero below the middle: the panel is at the top
  }

  /** Tap/click in the scene: walk to that spot, or up to that person and talk. */
  function tap(sx, sy) {
    const t = g().town;
    if (!t || g().mode !== 'town') return;
    const v = view();
    const [px, py] = [sx / v.k, sy / v.k + v.y];
    const n = npcAt(px, py);
    t.walkTo = n ? { x: n.x, y: n.y + 24, npc: n.id } : { x: px, y: py, npc: null };
  }

  function nearest(t) {
    let best = null;
    for (const n of t.npcs) {
      const d = Math.hypot(n.x - t.hero.x, n.y - t.hero.y);
      if (d <= TALK_RANGE && (!best || d < best.d)) best = { n, d };
    }
    return best?.n || null;
  }

  function inExit(t) {
    const z = t.hub.exitZone;
    return inZone(z, t.hero.x, t.hero.y);
  }

  function paceNpc(n, dt) {
    if (n.back) { // P17-06: the giver, gone back to her place
      if (stepTo(n, n.home.x, n.home.y, NPC_SPEED, dt)) Object.assign(n, { back: false, face: 'down' });
      return;
    }
    if (!n.pace) return;
    if (n.wait > 0) {
      n.wait -= dt;
      return;
    }
    const [tx, ty] = n.leg ? [n.home.x, n.home.y] : n.pace;
    const d = Math.hypot(tx - n.x, ty - n.y);
    if (d <= ARRIVE) {
      n.leg = 1 - n.leg;
      n.wait = NPC_PAUSE;
      n.face = 'down';
      return;
    }
    const step = Math.min(d, NPC_SPEED * dt);
    n.x += ((tx - n.x) / d) * step;
    n.y += ((ty - n.y) / d) * step;
    n.face = Math.abs(tx - n.x) > Math.abs(ty - n.y) ? (tx < n.x ? 'left' : 'right') : ty < n.y ? 'up' : 'down';
    n.anim += dt * 6;
  }

  function update(dt) {
    const t = g().town;
    if (!t || g().mode !== 'town') return;
    dt = Math.min(dt, 0.05);
    const k = g().hold;
    const jx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + g().joystick.x;
    const jy = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + g().joystick.y;
    if (jx || jy) {
      t.walkTo = null; // manual control cancels tap-to-walk
      CL.units.move(t.hero, jx, jy, dt);
    } else if (t.walkTo) {
      const w = t.walkTo;
      const target = w.npc && t.npcs.find((n) => n.id === w.npc);
      if (target) [w.x, w.y] = [target.x, target.y + 24]; // follow a pacing person
      const done = walkOn(t, w, dt);
      const npc = w.npc && t.npcs.find((n) => n.id === w.npc);
      if (npc && Math.hypot(npc.x - t.hero.x, npc.y - t.hero.y) <= TALK_RANGE) {
        t.walkTo = null;
        open(npc);
        return;
      }
      if (done) t.walkTo = null;
    }
    CL.perf?.begin('town.sim'); // P16-00: Debug → Performance (nothing while no test runs)
    for (const n of t.npcs) paceNpc(n, dt);
    for (const [i, n] of t.company.entries()) stepTo(n, t.hero.x + BESIDE[i][0], t.hero.y + BESIDE[i][1], FOLLOW_SPEED, dt); // P17-06
    CL.perf?.end('town.sim');
    if (comeOver(t, dt)) return;
    t.near = nearest(t);
    if (inExit(t)) leave();
  }

  /** Talk to whoever is in range (Space / E / Enter / the TALK button). */
  function interact() {
    const t = g().town;
    if (g().mode !== 'town' || !t?.near) return false;
    open(t.near);
    return true;
  }

  /** P13-11: how this land's people greet you (data/lore.js): neighbours use the two greetings in turn. */
  function greeting(n) {
    const greet = CL.journal?.loreAt(CL.campaign.world.location)?.greet || [];
    const i = g().town ? g().town.npcs.findIndex((x) => x.id === n.id) : 0;
    return greet.length ? greet[Math.max(0, i) % greet.length] : '';
  }

  function open(n) {
    if (n.action === 'leave') return leave();
    if (g().town?.comer) g().town.comer = null; // P17-06: whoever spoke first
    if (n.dialogue) {
      // A dialogue tree, run by the story interpreter.
      const conv = CL.story.talk(n.dialogue);
      g().talk = { npc: n, conv, line: conv.text };
    } else {
      // P13-12: a word of an adventure ({ if, text }) comes first on a visit, while there is one to take.
      const lead = n.lineIndex ? null : n.lines.find((l) => typeof l === 'object' && CL.story.test(l.if));
      const rumour = !lead && n.action === 'tavern' ? CL.training.townRumour(CL.campaign, CL.campaign.world.location) : '';
      const plain = n.lines.filter((l) => typeof l === 'string');
      const said = CL.story.format(lead?.text || rumour || plain[(n.lineIndex || 0) % plain.length]); // P17-05: a neighbour may name the {lord}
      const line = n.lineIndex || n.cast || n.action === 'volunteer' ? said : `${greeting(n)} ${said}`.trim(); // P13-11: a greeting first, once a visit
      n.lineIndex = (n.lineIndex || 0) + 1;
      g().talk = { npc: n, line };
    }
    CL.diag.log('info', 'Talk', { npc: n.id });
    CL.ui.changeMode('talk');
  }

  function leave() {
    // P13-01: a story stage holds you in this place: back from the gate, with its words and the guide's card.
    const hold = CL.story.holdAt(CL.campaign, CL.campaign.world.location);
    if (hold) {
      const t = g().town;
      if (t) {
        [t.hero.x, t.hero.y] = [t.hub.spawn.x, t.hub.spawn.y];
        t.walkTo = null;
      }
      CL.story.refuseLeave(CL.campaign);
      if (t?.hub.village) CL.ui.openOpening?.(hold.text); // P17-05: why, in the giver's words, and the ways out
      return false;
    }
    g().town = null;
    g().talk = null;
    g().battleMap = null;
    CL.world.leaveSettlement();
  }

  /** Who has come or gone since you entered (Mara, once she has joined; the volunteers, once asked for): the rest stay where they are. */
  function refresh() {
    const t = g().town;
    if (!t) return;
    const here = new Map(t.npcs.map((n) => [n.id, n]));
    t.npcs = present(t.hub.settlement).map((n) => (here.get(n.id)?.dialogue === n.dialogue ? here.get(n.id) || n : n));
    // P17-06: who joined walks with you from where they stood; the giver goes back to her place.
    const beside = new Map(t.company.map((n) => [n.id, n]));
    t.company = besideYou(t.hub.settlement, t.hub, CL.campaign, t.hero).map((n) => beside.get(n.id) || (here.has(n.id) ? { ...n, x: here.get(n.id).x, y: here.get(n.id).y } : n));
    for (const n of t.npcs) if (!n.pace && !n.back && Math.hypot(n.x - n.home.x, n.y - n.home.y) > ARRIVE) n.back = true;
    for (const n of t.npcs) n.matter = matterOf(t.hub.settlement, n); // P17-13
    t.near = null;
  }

  /**
   * P17-05: what a story guide's point is in the streets: { x, y, npc? }, or null. A cast person; the next
   * volunteer, for the button of theirs; the gate, for a place on the map.
   */
  function pointAt(point) {
    const t = g().town;
    if (!point || !t) return null;
    const of = (npc) => (npc ? { x: npc.x, y: npc.y, npc } : null);
    if (point === '#volunteersBtn') return of(t.npcs.find((n) => n.action === 'volunteer'));
    if (point[0] !== '@') return null;
    const role = point.slice(1);
    const own = CL.story.person(role, CL.campaign)?.npc; // a town's own person (the recipient: its elder)
    const n = t.npcs.find((x) => (own && x.id === own) || (x.dialogue && CL.content.table('dialogue')[x.dialogue]?.cast === role));
    if (n) return of(n);
    const z = t.hub.exitZone;
    return t.hub.village && CL.story.spotOf(point, CL.campaign) ? { x: z.x + z.w / 2, y: z.y + z.h / 2 } : null;
  }

  /** Back to the place you were in: the town streets or the settlement menu. */
  function backToPlace() {
    if (g().resultNext) { // P17-06: the scene on the field is over: the fight's result
      g().resultNext = false;
      return CL.ui.changeMode('result');
    }
    if (!CL.campaign.world.location) return CL.ui.changeMode('map'); // P13-04: a scene held on the map
    if (g().placeMode === 'town' && g().town) {
      refresh();
      CL.ui.changeMode('town');
    }
    else if (g().placeMode === 'town') enter();
    else CL.ui.changeMode('settlement');
  }

  CL.town = { TALK_RANGE, ROLES, hubFor, streetsOf, refresh, pointAt, peopleOf, waiting, cast, enter, enterPlace, streetPeople, view, tap, walkOn, npcAt, update, interact, open, leave, backToPlace };
})(typeof window !== 'undefined' ? window : globalThis);
