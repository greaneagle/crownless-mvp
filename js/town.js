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
   * P17-05: the opening's people on its village's green: who saw it, by the cart, until they ride with you;
   * then the volunteers, while the giver's purse has places. Those who joined are not there again.
   */
  function openingPeople(sid, hub, c) {
    if (!hub.places || !openingHere(sid, c)) return [];
    const out = [];
    const w = CL.story.state(c).flags.q0_witness ? null : CL.story.person('witness', c);
    if (w) out.push({ id: 'opening_witness', name: w.name, tag: 'Saw it happen', gender: w.he === 'she' ? 'female' : undefined, role: w.he === 'she' ? 'townswoman' : 'townsman', ...hub.places.witness, action: 'talk', cast: 'witness', lines: [CL.story.format('I saw them take {cast:driver.short}. {Cast:giver.short} is looking for someone with a sword. Talk to {cast:giver.him}.', c)] });
    const left = CL.story.volunteers(c, sid)?.left || 0;
    const joined = new Set(c.roster.map((s) => s.name));
    for (const v of (hub.volunteers || []).filter((x) => !joined.has(x.name)).slice(0, left)) out.push({ ...v, action: 'volunteer' });
    return out;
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
      return { id: t.id, name: CL.story.speakerOf(t), tag: (hub.places?.[t.cast] && CL.story.person(t.cast)?.short) || look.tag, role: look.role, companion: look.companion, gender: look.gender, x: at.x, y: at.y, action: 'talk', dialogue: t.id, visible: t.visible, lines: ['…'] };
    });
    const masters = CL.campaign ? CL.training.here(CL.campaign, sid).map((m, i) => ({
      ...CL.training.npc(m),
      x: hub.spawn.x + 65 + 42 * i, y: hub.spawn.y - 24
    })) : [];
    return [...own, ...story, ...(CL.campaign ? openingPeople(sid, hub, CL.campaign) : []), ...masters];
  }

  /** Who is in the streets now, as the scene keeps them. */
  const present = (sid) => peopleOf(sid).filter((n) => CL.story.test(n.visible)).map((n) => ({ ...n, home: { x: n.x, y: n.y }, face: 'down', anim: 0, leg: 0, wait: 0, lineIndex: 0 }));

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
    };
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

  /** Tap/click in the scene: walk to that spot, or up to that person and talk. */
  function tap(px, py) {
    const t = g().town;
    if (!t || g().mode !== 'town') return;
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
    return t.hero.x >= z.x && t.hero.x <= z.x + z.w && t.hero.y >= z.y && t.hero.y <= z.y + z.h;
  }

  function paceNpc(n, dt) {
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
      const d = Math.hypot(w.x - t.hero.x, w.y - t.hero.y);
      const before = [t.hero.x, t.hero.y];
      if (d > ARRIVE) {
        // Tap-to-walk steers round the well and buildings as soldiers do, instead of grinding along them.
        const [vx, vy] = CL.units.steer(t.hero, (w.x - t.hero.x) / d, (w.y - t.hero.y) / d);
        CL.units.move(t.hero, vx, vy, dt);
      }
      const stuck = Math.hypot(t.hero.x - before[0], t.hero.y - before[1]) < 0.2;
      const npc = w.npc && t.npcs.find((n) => n.id === w.npc);
      if (npc && Math.hypot(npc.x - t.hero.x, npc.y - t.hero.y) <= TALK_RANGE) {
        t.walkTo = null;
        open(npc);
        return;
      }
      if (d <= ARRIVE || stuck) t.walkTo = null;
    }
    CL.perf?.begin('town.sim'); // P16-00: Debug → Performance (nothing while no test runs)
    for (const n of t.npcs) paceNpc(n, dt);
    CL.perf?.end('town.sim');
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
    if (!CL.campaign.world.location) return CL.ui.changeMode('map'); // P13-04: a scene held on the map
    if (g().placeMode === 'town' && g().town) {
      refresh();
      CL.ui.changeMode('town');
    }
    else if (g().placeMode === 'town') enter();
    else CL.ui.changeMode('settlement');
  }

  CL.town = { TALK_RANGE, ROLES, hubFor, streetsOf, refresh, pointAt, peopleOf, cast, enter, enterPlace, streetPeople, tap, npcAt, update, interact, open, leave, backToPlace };
})(typeof window !== 'undefined' ? window : globalThis);
