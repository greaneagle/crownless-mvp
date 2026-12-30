// @ts-check
/* Crownless assault battle (P8-06b, decision D-P8a): a siege's assault fought on a fort's wall
 * (js/arena.js `assault`), attacking your own siege's fort or defending a fort you are in.
 *
 * - **The map:** the wall across the field, a gate (shut unless the ram broke it), one to three ladder
 *   points (more with longer preparation: a ladder a day, three at most), the walkway behind it (high
 *   ground: archers there shoot 25% further) and the courtyard. Defending, it is mirrored.
 * - **The ram** (after three days of preparation): a crew works it under its roof and breaks the gate after 50
 *   seconds (P12-14; 25 before); then the gate is open to everyone. P17-18: meanwhile the archers cover and the
 *   rest wait out of bowshot, then go in together. An order to a division (Charge) sends it up the ladders
 *   before that. Besiegers against you do the same, but for a few who try the ladders at once.
 * - **Who goes where (P17-18, `share`):** twice a second the foot outside are shared out between the ways up, and
 *   only the next few at each ladder are called; the others stand back with their shields up. The first over
 *   hold the ladder's head for the rest. On Follow they go up the ladder nearest the hero, once the hero is
 *   near the wall; on Hold they stay. The defenders keep a few men at each head and a line behind it, and
 *   never come out. No blow passes through the wall (`walled`); the parapet stops many arrows (`parapet`).
 * - **Ways up:** only the ladders and a broken gate. A soldier whose way is across the wall goes to the
 *   nearest gap first (`arena.wayThrough`); without one open, they wait at the wall. P9-B5: a ladder
 *   takes two climbers at a time, slowly (slow ground, so ranks break as in a ford), and a climber
 *   cannot strike; the others wait at its foot.
 * - **The armies (P9-B5):** one army a side sharing the field, with reserves (P9-B2), no longer waves
 *   of 8. Storming, you meet the part of the garrison on the stretch of wall you strike (70%; P11-18); the rest
 *   hold the other walls. Defending, the garrison runs to where the enemy climbs (85% of it beside you; the 5.18.0 night run),
 *   counted on your side of the field, the rest waiting in reserve.
 * - **Winning:** the attackers win by routing the defenders, or by holding the courtyard: three or more
 *   of them in it, outnumbering the defenders still standing there 1.5 to one, for 12 seconds. The
 *   defenders win by routing the attackers, or breaking their morale. The result feeds the siege
 *   (js/sieges.js): taken, thrown back, or held.
 * - **Setups on the walls:** Balanced puts the infantry before the ladders and the archers behind them, covering;
 *   Defensive (defending) puts the archers on the walkway and the infantry at the gate.
 * - **A lost assault isn't a capture:** you are thrown back with your losses, and keep your money. A
 *   lost defence is: the fort falls with you in it. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  // P12-14: the ram 25 → 50 s (soldiers' health and time between blows ×1.5): at 25 a fought defence lost every time
  // (the gate fell while the attackers still stood in the courtyard), at 37 won 15% and at 50 35% at 20 seeds (6.13.0: 80%); open.
  const RULES = { ramSeconds: 50, ramReach: 70, hold: { seconds: 12, min: 3, ratio: 1.5 }, garrisonShare: { attack: 0.7, defend: 0.85 }, ladder: { at: 2, foot: 20, wait: 30 }, parapet: 0.6 };

  /**
   * The battle definition for an assault on (or defence of) a fort. `side`: 'attack' or 'defend'.
   * @param {any} c @param {string} sid @param {string} side @param {{ ladders?: number, ram?: boolean, enemyTroops?: Record<string, number> }} [opts]
   */
  function encounter(c, sid, side, { ladders = 1, ram = false, enemyTroops = undefined } = {}) {
    const h = CL.realm.holding(sid, c);
    const troops = enemyTroops || h.garrison || {};
    const all = CL.autoresolve.expand(troops);
    const list = enemyTroops ? all : onThisWall(all, 'attack'); // storming: the part of the garrison on this stretch of wall
    const waves = [list.length ? CL.autoresolve.collapse(list) : { levy: 1 }];
    const name = CL.content.get('settlements', sid).name;
    return {
      id: `assault_${sid}`,
      name: side === 'attack' ? `The walls of ${name}` : `The defence of ${name}`,
      map: 'assault',
      mapDef: CL.arena.assault({ ladders, gateOpen: false, defend: side === 'defend' }),
      waves,
      reward: { goldBase: 60, goldPerKill: 4, renown: 15 },
      loot: 'high',
      siege: { sid, side, ladders, ram },
      field: CL.site?.forSiege(sid, side) ?? null, // P15-01: one seed per settlement (D-P15b); the land at its walls
      share: true,
    };
  }

  /**
   * The part of a garrison on the stretch of wall under assault; the rest hold the other walls. Storming,
   * you choose where to strike (70%; P11-18: at 58% a fought storming came out 39 over the odds, at 70%
   * 6 under at 20 seeds and 1 under at 30, at 80% 36 under); defending, the garrison runs to where the
   * enemy climbs (85%; the night run of 5.18.0, 30 seeds: at 95% a fought defence came out 31 over the
   * odds, at 90% 35 over, at 85% 21 over; P10-T had 90% 12 under and 100% 21 over).
   * @param {string[]} list @param {'attack' | 'defend'} side
   */
  const onThisWall = (list, side) => {
    const n = RULES.garrisonShare[side];
    return list.filter((_, i) => Math.ceil((i + 1) * n - 1e-9) > Math.ceil(i * n - 1e-9)); // P17-18: a part of every kind (the first of the list before: hardly an archer)
  };

  /**
   * P17-18: the storming itself. `stand`: where those who wait for a ladder stand (px outside the wall's middle, out
   * of a spear's reach); `next`: how many are called up beside those on it; `crew`: one in so many works the
   * ram, `crewMost` at most, under a roof that stops `roof` of the arrows; `back`: where the rest wait for the gate,
   * out of bowshot; `near`: on Follow, how near the wall the hero sends their men up; `top`: the
   * first men over hold this near the ladder's head until `hold` of them stand there; `engage`: how near a
   * foe must come for a man holding there to go for them; `every`: s between sharing out the ladders.
   * The defenders: `edge` of them at each ladder's head, the rest in a line this far (`line`) inside the wall.
   */
  const STORM = { stand: 135, back: 340, roof: 0.75, next: 1, crew: 3, crewMost: 8, near: 260, top: 60, hold: 5, engage: 85, every: 0.5, edge: 4, line: 115, early: 0.2 };
  CL.tuning?.register('siege.climb', { group: 'Siege', label: 'Climbing pace', unit: 'x', help: 'P17-18: how fast an attacker climbs a ladder, of their own pace. Set before the battle begins.', default: () => CL.arena.WALL.climb, min: 0.05, max: 1, step: 0.05, kind: 'number' });
  CL.tuning?.register('siege.at', { group: 'Siege', label: 'Climbers on a ladder', unit: 'at once', help: 'P17-18: how many climb one ladder at a time.', default: () => RULES.ladder.at, min: 1, max: 6, step: 1, kind: 'number' });
  CL.tuning?.register('siege.exposed', { group: 'Siege', label: 'Climbers are hurt', unit: 'x', help: 'P17-18: how much harder a blow or an arrow lands on a climber.', default: () => CL.combat.CLIMB.exposed, min: 1, max: 5, step: 0.1, kind: 'number' });
  CL.tuning?.register('siege.ram', { group: 'Siege', label: 'The ram takes', unit: 's', help: 'P17-18: how long the ram must be worked before the gate breaks.', default: () => RULES.ramSeconds, min: 5, max: 120, step: 5, kind: 'number' });
  CL.tuning?.register('siege.parapet', { group: 'Siege', label: 'The parapet stops', unit: 'share', help: 'P17-18: the share of arrows from below that the parapet stops for a defender on the walkway.', default: () => RULES.parapet, min: 0, max: 0.9, step: 0.05, kind: 'number' });
  CL.tuning?.register('siege.early', { group: 'Siege', label: 'Besiegers on the ladders at once', unit: 'share', help: 'P17-18: the share of the besiegers’ foot that tries the ladders at once when they storm your fort; the rest wait for the gate.', default: () => STORM.early, min: 0, max: 1, step: 0.05, kind: 'number' });
  const tun = (id, fallback) => CL.tuning?.get(id) ?? fallback;

  /**
   * P17-18: soldiers in an order that keeps the arms mixed, so that when only some fit on the field there are
   * archers among them (the list as it stood put all the foot first). Each arm keeps its own order.
   * @template T @param {T[]} list @param {(x: T) => string} troopOf @param {boolean} [byTroop] @returns {T[]}
   */
  function mixed(list, troopOf, byTroop = false) {
    const n = {};
    const role = (x) => (byTroop ? troopOf(x) : CL.content.troop(troopOf(x))?.role || 'infantry'); // P17-19: in the field, every kind of troop
    for (const x of list) n[role(x)] = (n[role(x)] || 0) + 1;
    const seen = {};
    const place = (x, i) => {
      const r = role(x);
      seen[r] = (seen[r] || 0) + 1;
      return { x, i, at: (seen[r] - 0.5) / n[r] };
    };
    return list.map(place).sort((a, b) => a.at - b.at || a.i - b.i).map((k) => k.x);
  }

  /**
   * P17-18: how many of yours stand on the field when you defend a wall. By the armies' numbers alone, a small
   * field always had more besiegers on it than defenders, and their reserves came on through the broken gate
   * unhurt. A wall lets only so many come on at once: the more of both armies must wait in reserve, the
   * nearer the field comes to even. @param {number} size @param {number} mine @param {number} theirs @param {number} allies by the numbers
   */
  function wallShare(size, mine, theirs, allies) {
    const waiting = Math.max(0, 1 - size / (mine + theirs));
    return Math.min(mine, Math.max(allies, Math.round(allies + (size / 2 - allies) * waiting ** 2)));
  }

  /** At the start of an assault battle: the gate, the ram, the hold timer. Called by combat.startBattle. @param {any} g @param {any} enc */
  function begin(g, enc) {
    g.siege = null;
    if (!enc?.siege) return;
    g.siege = { ...enc.siege, ramT: 0, holdT: 0, gateOpen: Boolean(g.battleMap.gateOpen), noted: false };
    // This battle's own copy of the map: the gate comes down in this one only.
    g.battleMap = { ...g.battleMap, obstacles: [...g.battleMap.obstacles] };
    if (g.battleMap.wall) g.battleMap.slow = (g.battleMap.slow || []).map((z) => ({ ...z, factor: tun('siege.climb', CL.arena.WALL.climb) }));
  }

  /** The assault's first words, once the defenders stand on the wall (after the first wave's line). @param {any} g */
  function announce(g) {
    const s = g.siege;
    if (s) CL.ui.message(s.side === 'attack' ? `To the walls! ${s.ladders} ladder${s.ladders > 1 ? 's' : ''} up${s.ram ? ', and the ram for the gate. Your foot wait for it to fall: Charge sends them up now, at a heavy cost' : ''}.` : 'They are coming over the walls!');
  }

  /** The attackers' units in this battle. @param {any} g */
  const attackers = (g) => (g.siege.side === 'attack' ? [g.hero, ...g.allies] : g.enemies);
  const defenders = (g) => (g.siege.side === 'attack' ? g.enemies : [g.hero, ...g.allies]);

  /** Where the gate is. @param {any} g */
  function gatePoint(g) {
    const w = g.battleMap.wall;
    const gate = w.gaps.find((x) => x.kind === 'gate');
    return { x: w.centre + w.outside * 20, y: gate.y };
  }

  /** Is a point in the courtyard? @param {any} g */
  const inCourtyard = (g, u) => u.x >= g.battleMap.wall.courtyard.x0 && u.x <= g.battleMap.wall.courtyard.x1;

  /** Each step: the ram at the gate, and the attackers holding the courtyard. Returns 'attackers' or 'defenders' when that decides it, else null. @param {any} g @param {number} dt */
  function update(g, dt) {
    const s = g.siege;
    if (!s) return null;
    share(g);
    if (s.ram && !s.gateOpen) {
      const at = gatePoint(g);
      const there = attackers(g).some((u) => u?.alive && !u.routing && Math.hypot(u.x - at.x, u.y - at.y) < RULES.ramReach);
      if (there) {
        s.ramT += dt;
        g.lastBlowAt = g.t; // P17-18: the ram's blows are blows: the assault isn't stuck (js/combat.js stallGuard)
        if (!s.noted) {
          s.noted = true;
          CL.ui.message('The ram is at the gate!');
        }
      }
      if (!s.half && s.ramT >= tun('siege.ram', RULES.ramSeconds) / 2) {
        s.half = true;
        CL.ui.message('The gate is splintering: half way through.');
      }
      if (s.ramT >= tun('siege.ram', RULES.ramSeconds)) breakGate(g);
    }
    const mine = attackers(g).filter((u) => u?.alive && !u.routing && inCourtyard(g, u)).length;
    const theirs = defenders(g).filter((u) => u?.alive && !u.routing && inCourtyard(g, u)).length;
    s.over ||= mine > 0;
    if (!s.headSaid && [...(s.heads?.values() || [])].some((n) => n >= STORM.hold)) {
      s.headSaid = true;
      CL.ui.message(s.side === 'attack' ? 'Your men have a foothold inside. More are coming!' : 'They have a foothold inside. Throw them back!');
    }
    if (mine >= RULES.hold.min && mine >= RULES.hold.ratio * theirs) {
      if (!s.holdSaid) {
        s.holdSaid = true;
        CL.ui.message(s.side === 'attack' ? `You have the courtyard: hold it for ${RULES.hold.seconds} seconds.` : `They have the courtyard: push them out within ${RULES.hold.seconds} seconds!`);
      }
      s.holdT += dt;
    } else s.holdT = Math.max(0, s.holdT - dt);
    if (s.holdT >= RULES.hold.seconds) return 'attackers';
    return null;
  }

  /** P17-18: the battle's line at the top: the gate while the ram works, or the courtyard while it is held. @param {any} g */
  function status(g) {
    const s = g.siege;
    if (!s) return '';
    if (s.holdT > 0) return ` · Courtyard ${Math.min(RULES.hold.seconds, Math.floor(s.holdT))}/${RULES.hold.seconds} s`;
    return s.ram && !s.gateOpen && s.ramT > 0 ? ` · Gate ${Math.max(0, 100 - Math.round((100 * s.ramT) / tun('siege.ram', RULES.ramSeconds)))}%` : '';
  }

  /** P17-18: one line on what decided it, for the result. @param {any} g @param {boolean} win */
  function decided(g, win) {
    const s = g.siege;
    if (!s) return null;
    const court = s.holdT >= RULES.hold.seconds;
    if (s.side === 'attack') {
      if (win) return court ? 'Decided in the courtyard: you held it.' : `The garrison broke${s.gateOpen ? ' once the gate was down' : s.over ? ' with your men over the wall' : ' under your archers'}.`;
      if (s.calledOff) return 'Nobody went for the wall, and the assault was called off.';
      const why = s.gateOpen ? 'The gate fell, but the garrison held the courtyard.' : s.over ? 'Too few got over the wall to stay there.' : 'Nobody got over the wall.';
      return s.ram ? why : `${why} ${CL.sieges.RULES.ram} days of siege would have brought a ram for the gate.`;
    }
    if (win) return s.over ? 'They got in, and were thrown out again.' : 'Nobody got over your wall.';
    return court ? 'Lost in the courtyard: they held it.' : `Your side broke${s.gateOpen ? ' once the gate was down' : ''}.`;
  }

  /** Is a unit on the attackers' side of this assault? @param {any} g @param {any} u */
  const attacking = (g, u) => (g.siege.side === 'attack' ? u.team === 'ally' : u.team === 'enemy');

  /** The ladder a unit is on, if any (in the wall's gap or at its very foot). @param {any} g @param {any} u */
  function ladderAt(g, u) {
    const w = g.battleMap?.wall;
    if (!w || Math.abs(u.x - w.centre) > w.w / 2 + RULES.ladder.foot) return null;
    return w.gaps.find((x) => x.kind === 'ladder' && Math.abs(u.y - x.y) < x.h / 2) || null;
  }

  /** P9-B5: an attacker on a ladder is climbing: slow (the ground's), and unable to strike. @param {any} g @param {any} u */
  const climbing = (g, u) => Boolean(g.siege && attacking(g, u) && ladderAt(g, u));

  /** The top of the ladder a climber is on: inside the wall, where they step off. Null if not climbing. @param {any} g @param {any} u */
  function ladderTop(g, u) {
    if (!climbing(g, u)) return null;
    const w = g.battleMap.wall;
    return { x: w.centre - w.outside * (w.w / 2 + RULES.ladder.foot + 16), y: ladderAt(g, u).y };
  }

  /**
   * P9-B5: a ladder takes two climbers at a time. An attacker at its foot while two are on it waits
   * their turn. @param {any} g @param {any} u @param {{ x: number, y: number }} via where they are heading
   */
  function waitAtLadder(g, u, via) {
    const w = g.battleMap?.wall;
    if (!g.siege || !w || !attacking(g, u) || ladderAt(g, u)) return false;
    if (Math.hypot(u.x - via.x, u.y - via.y) > RULES.ladder.wait) return false;
    const gap = w.gaps.find((x) => x.kind === 'ladder' && Math.abs(via.y - x.y) < 2);
    if (!gap) return false;
    return [g.hero, ...g.allies, ...g.enemies].filter((v) => v?.alive && !v.routing && attacking(g, v) && ladderAt(g, v) === gap).length >= tun('siege.at', RULES.ladder.at);
  }

  // ---- P17-18: who goes where ----

  /** How far outside the wall's middle a point is (negative: inside). @param {any} w @param {{ x: number }} u */
  const outBy = (w, u) => (u.x - w.centre) * w.outside;

  /**
   * P17-18: does the wall stand between these two? A blow passes only where its line crosses the wall in a
   * gap: a ladder, or the gate once it is broken. (Arrows fly over: the parapet is chest-high.)
   * @param {any} g @param {{ x: number, y: number }} a @param {{ x: number, y: number }} b
   */
  function walled(g, a, b) {
    const w = g.battleMap?.wall;
    if (!w) return false;
    const [da, db] = [a.x - w.centre, b.x - w.centre];
    if (da * db >= 0) return false; // on the same side of its middle
    const y = a.y + ((b.y - a.y) * da) / (da - db);
    return !w.gaps.some((x) => (x.kind !== 'gate' || g.battleMap.gateOpen) && Math.abs(y - x.y) <= x.h / 2);
  }

  /**
   * P17-18: the chance the parapet stops an arrow from the other side of the wall: for a defender on the
   * walkway behind it. @param {any} g @param {any} u @param {any} source
   */
  function parapet(g, u, source) {
    const w = g.battleMap?.wall;
    if (!g.siege || !w || !source) return 0;
    if (u.crew && !g.siege.gateOpen && outBy(w, source) < 0 && outBy(w, u) < 80) return STORM.roof; // under the ram's roof
    if (attacking(g, u) || outBy(w, source) <= 0) return 0;
    const d = -outBy(w, u);
    return d > 0 && d < w.w / 2 + CL.arena.WALL.walkway ? tun('siege.parapet', RULES.parapet) : 0;
  }

  /** A foot soldier with a hand weapon: the ladders are theirs; archers cover them. @param {any} u */
  const climbs = (u) => u.alive && !u.routing && !u.ranged && u.role !== 'hero' && u.morale !== 'fallback';

  /** What an attacker has been told: 'charge' (the enemy's always), 'follow' or 'hold'. @param {any} g @param {any} u */
  const told = (g, u) => (u.team === 'enemy' || u.outside ? 'charge' : u.companion ? 'follow' : CL.divisions.orderOf(g, u));

  /**
   * P17-18: with a ram at work the foot wait for the gate, out of bowshot, and go together when it falls; an
   * order to their division before that sends them (or keeps them) as told. @param {any} g @param {any} u
   */
  function forGate(g, u) {
    const s = g.siege;
    if (!s.ram || s.gateOpen || u.companion) return false;
    if (u.team !== 'enemy') return !s.told?.[u.div];
    // Besiegers against you try the ladders with a share of theirs at once.
    u.stormNo ??= s.stormers = (s.stormers || 0) + 1;
    const n = tun('siege.early', STORM.early);
    return Math.floor(u.stormNo * n) === Math.floor((u.stormNo - 1) * n);
  }

  /** An order given in the assault (js/combat.js order): that division no longer waits for the gate. @param {any} g @param {string} div */
  function ordered(g, div) {
    if (!g.siege) return;
    g.siege.told ||= {};
    g.siege.told[div] = true;
  }

  /** Does this attacker, still outside, go for the wall now? On Follow, once the hero is near it. @param {any} g @param {any} u */
  function sent(g, u) {
    const order = told(g, u);
    if (order === 'hold' || g.falling?.[u.div]) return false;
    return order !== 'follow' || !g.hero.alive || outBy(g.battleMap.wall, g.hero) < STORM.near;
  }

  /**
   * Twice a second: the attackers still outside are shared out between the ways up (on Follow, the one
   * nearest the hero), a crew goes to the ram, and the next few at each ladder are called. The rest wait
   * out of reach. @param {any} g
   */
  function share(g) {
    const s = g.siege;
    const w = g.battleMap.wall;
    if (!w || g.t < (s.shareAt ?? 0)) return;
    s.shareAt = g.t + STORM.every;
    garrison(g, w);
    const at = tun('siege.at', RULES.ladder.at);
    const ways = w.gaps.filter((x) => x.kind !== 'gate' || g.battleMap.gateOpen);
    const on = new Map(ways.map((x) => [x, 0]));
    const held = new Map(w.gaps.map((x) => [x, 0]));
    const wait = [];
    for (const u of attackers(g)) {
      if (!u?.alive || u.routing) continue;
      const lad = ladderAt(g, u);
      if (lad) {
        on.set(lad, (on.get(lad) || 0) + 1);
        if (u.role !== 'hero') u.way = lad;
      } else if (outBy(w, u) < 0) {
        for (const x of w.gaps) if (Math.hypot(u.x - headOf(w, x).x, u.y - x.y) < STORM.top * 1.6) held.set(x, held.get(x) + 1);
      } else if (climbs(u) && sent(g, u)) wait.push(u);
      else u.way = null;
      u.called = false;
    }
    s.heads = held;
    const early = wait.filter((u) => !forGate(g, u));
    // The ram's crew first, while the gate stands: those nearest it.
    const gate = w.gaps.find((x) => x.kind === 'gate');
    const byGate = s.ram && !s.gateOpen ? [...wait].sort((a, b) => Number(b.crew === true) - Number(a.crew === true) || Math.abs(a.y - gate.y) - Math.abs(b.y - gate.y)) : [];
    const crew = new Set(byGate.slice(0, Math.min(STORM.crewMost, Math.floor(wait.length / STORM.crew))));
    const queue = new Map(ways.map((x) => [x, []]));
    let k = 0;
    let back = 0;
    for (const u of wait) {
      u.crew = crew.has(u);
      if (u.crew) {
        u.post = k++;
        u.way = gate;
        continue;
      }
      if (!ways.length || !early.includes(u)) {
        u.way = null;
        u.post = back++;
        continue;
      }
      const from = told(g, u) === 'follow' && g.hero.alive ? g.hero : u;
      let [best, cost] = [null, Number.POSITIVE_INFINITY];
      for (const x of ways) {
        const n = queue.get(x).length;
        const c = Math.abs(from.y - x.y) + (from === g.hero ? 0 : (n * 40) / (x.kind === 'gate' ? 3 : 1)) - (u.way === x ? 60 : 0);
        if (c < cost) [best, cost] = [x, c];
      }
      u.way = best;
      queue.get(best).push(u);
    }
    for (const [x, q] of queue) {
      q.sort((a, b) => Math.hypot(outBy(w, a), a.y - x.y) - Math.hypot(outBy(w, b), b.y - x.y));
      const next = x.kind === 'gate' ? q.length : Math.max(0, at + STORM.next - (on.get(x) || 0));
      q.forEach((u, i) => {
        u.called = i < next;
        u.post = i - next;
      });
    }
  }

  /**
   * P17-18: the defenders' places while their foes are outside: a few at each ladder's head, the rest in a line
   * inside, spread along the ways in (a broken gate is met from that line, not in it). @param {any} g @param {any} w
   */
  function garrison(g, w) {
    const foot = defenders(g).filter((u) => u?.alive && !u.routing && !u.ranged && (g.siege.side === 'attack' || u.outside));
    const free = new Set(foot);
    const nearest = (y, n) => {
      const list = [...free].sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y)).slice(0, n);
      for (const u of list) free.delete(u);
      return list;
    };
    for (const x of w.gaps) if (x.kind === 'ladder') nearest(x.y, STORM.edge).forEach((u, i, l) => {
      u.wallPost = { x: w.centre - w.outside * 34, y: x.y + (i - (l.length - 1) / 2) * 16 };
    });
    const each = Math.ceil(free.size / w.gaps.length);
    for (const x of w.gaps) nearest(x.y, each).forEach((u, i) => {
      u.wallPost = { x: w.centre - w.outside * (STORM.line + 26 * Math.floor(i / 6)), y: x.y + ((i % 6) - 2.5) * 26 };
    });
  }

  /** The head of a way up: just inside the wall. @param {any} w @param {any} x */
  const headOf = (w, x) => ({ x: w.centre - w.outside * 50, y: x.y });

  /**
   * P17-18: where an attacker on foot goes, when it isn't straight at their foe: to the ram, to wait their
   * turn out of reach with the shield up, or, first over, to hold the ladder's head until enough stand
   * there. `go`: up their own ladder now. Null when it doesn't apply.
   * @param {any} g @param {any} u @param {any} target
   * @returns {{ x: number, y: number, goal: number, shield: boolean, go?: boolean } | null}
   */
  function stormPost(g, u, target) {
    const w = g.battleMap?.wall;
    if (!g.siege || !w || !attacking(g, u) || !climbs(u)) return null;
    const side = outBy(w, u);
    if (side > 0 && !u.crew && !ladderAt(g, u) && forGate(g, u) && sent(g, u)) {
      const gate = w.gaps.find((x) => x.kind === 'gate');
      const n = u.post || 0;
      return { x: w.centre + w.outside * (STORM.back + 26 * Math.floor(n / 12)), y: gate.y + ((n % 12) - 5.5) * 30, goal: 8, shield: true };
    }
    if (!u.way) return null;
    if (side > 0) {
      if (ladderAt(g, u)) return null; // climbing: up and off it (ladderTop)
      if (u.crew && !g.battleMap.gateOpen) {
        const at = gatePoint(g);
        return { x: at.x + w.outside * (18 + 20 * (u.post % 2)), y: at.y + ((u.post >> 1) - 1.5) * 22, goal: 6, shield: true };
      }
      if (!sent(g, u)) return null;
      if (u.called) return { x: target.x, y: target.y, goal: 0, shield: false, go: true };
      const row = u.post % 6;
      return { x: w.centre + w.outside * (STORM.stand + 24 * Math.floor(u.post / 6)), y: u.way.y + (row - 2.5) * 26, goal: 8, shield: true };
    }
    if (told(g, u) === 'hold') return null;
    const head = headOf(w, u.way);
    if (Math.hypot(u.x - head.x, u.y - head.y) > STORM.top * 1.6 || (g.siege.heads?.get(u.way) || 0) >= STORM.hold) return null;
    if (inCourtyard(g, target) && Math.hypot(target.x - u.x, target.y - u.y) < STORM.engage) return null;
    return { x: head.x, y: head.y, goal: STORM.top * 0.6, shield: true };
  }

  /** P17-18: shaken attackers outside don't stop under the wall: they go back out of bowshot. Null when it doesn't apply. @param {any} g @param {any} u */
  function fallBack(g, u) {
    const w = g.battleMap?.wall;
    if (!g.siege || !w || !attacking(g, u) || outBy(w, u) < 0 || outBy(w, u) >= STORM.back) return null;
    return { x: w.centre + w.outside * (STORM.back + 40), y: u.y };
  }

  /** The way across the wall for this fighter: an attacker by the one they were given, others the nearest. @param {any} g @param {any} u @param {number} x @param {number} y */
  function way(g, u, x, y) {
    const map = g.battleMap;
    const mine = g.siege && u.way && attacking(g, u) && (u.way.kind !== 'gate' || map.gateOpen);
    const via = CL.arena.wayThrough(mine ? { wall: { ...map.wall, gaps: [u.way] }, gateOpen: map.gateOpen } : map, u.x, u.y, x, y);
    // A broken gate is wide: abreast, not in single file.
    const gate = via && map.gateOpen ? map.wall.gaps.find((k) => k.kind === 'gate') : null;
    if (gate && Math.abs(via.y - gate.y) < 1) via.y = Math.max(gate.y - gate.h / 2 + 16, Math.min(gate.y + gate.h / 2 - 16, u.y));
    return via;
  }

  // ---- P11-18: weapons on a ladder ----

  /** A weapon's use on a ladder (its family's `ladder`; 'no' for a pike: slung to climb). @param {string | null} id */
  const ladderUse = (id) => CL.profile.weaponOf(id || null).family.ladder || 'yes';
  /** The weapon a loadout holds. @param {any} kit @param {string} which */
  const weaponOf = (kit, which) => (which === 'secondary' ? kit?.weapon2 : kit?.weapon) || null;
  const nameOf = (id) => (id ? CL.content.item(id)?.name : null) || 'fists';
  const otherOf = (which) => (which === 'primary' ? 'secondary' : 'primary');

  /**
   * What a hero storming the walls does with a weapon too long for a ladder: climb with the other one
   * in hand (when it can climb and be used), else with it slung and fists ready. Null when it climbs
   * (or nobody climbs: a defence). @param {any} c @param {any} kit @param {string} which @param {any} map
   * @returns {{ code: 'ladder_other' | 'ladder_fists', text: string, other: string | null } | null}
   */
  function ladderPlan(c, kit, which, map) {
    if (!map?.wall || map.wall.outside !== -1) return null; // only the attackers climb
    const held = weaponOf(kit, which);
    if (ladderUse(held) !== 'no') return null;
    const to = otherOf(which);
    const other = weaponOf(kit, to);
    const ok = other && ladderUse(other) !== 'no' && CL.gear.usable(c, kit, to, { loaner: kit !== c?.equipment });
    const code = ok ? 'ladder_other' : 'ladder_fists';
    return { code, text: CL.gear.words(code, { item: nameOf(held), other: nameOf(other) }), other: ok ? to : null };
  }

  /**
   * Each frame of the hero's (js/combat.js), storming: stepping onto a ladder with a pike, they bring
   * the other weapon to hand, or sling the pike and climb with fists ready; off the ladder, a slung pike
   * is taken up again. Said each time. @param {any} g
   */
  function heroHands(g) {
    const L = g.loadout;
    const h = g.hero;
    if (!g.siege || !L || !h?.alive) return;
    const on = climbing(g, h);
    if (L.slung) {
      if (on || L.switching) return;
      const to = L.slung;
      L.slung = null;
      const p = CL.profile.weaponOf(weaponOf(L.kit, to));
      L.switching = { to, at: g.t + (p.item?.combat?.switch ?? p.family.switch ?? 0.4) };
      CL.ui.message(`Off the ladder: taking up your ${nameOf(weaponOf(L.kit, to))}…`);
      return;
    }
    if (!on || L.switching || h.swing || ladderUse(weaponOf(L.kit, L.which)) !== 'no') return;
    const plan = ladderPlan(CL.campaign, L.kit, L.which, g.battleMap);
    if (!plan) return;
    if (plan.other && L.can) {
      CL.gear.switchWeapon(g);
      CL.ui.message(plan.text);
      return;
    }
    // Slung: fists until the top (the body, HP and armour stay as they are).
    L.slung = L.which;
    const c = CL.campaign;
    const kit = { ...CL.gear.kitFor(c, L.kit, L.which), weapon: null };
    const p = CL.profile.resolve({ hero: c, equipment: kit, carried: L.kit });
    CL.profile.apply(h, p, ['damage', 'armor', 'reach', 'speed', 'ranged']);
    h.canBlock = p.canBlock;
    h.guardKind = p.guardKind;
    h.guard = false;
    CL.ui.message(plan.text);
    CL.ui.gearButtons?.();
  }

  /** Can the hero bring this loadout to hand now? Not a pike while on a ladder. @param {any} g @param {string} to */
  const canDraw = (g, to) => !(g.siege && g.loadout && climbing(g, g.hero) && ladderUse(weaponOf(g.loadout.kit, to)) === 'no');

  /**
   * P11-18: the walls' field line, said before the battle (an assault has no Prepare: the siege's card
   * says it): no horses, the hero's own left below, and a pike on the ladders. @param {any} c @param {'attack' | 'defend'} side
   */
  function fieldLine(c, side) {
    const map = CL.arena.assault({ ladders: 1, defend: side === 'defend' });
    const out = ['On the walls: no horses, riders fight on foot.'];
    const kit = c.equipment;
    if (kit?.horse && CL.gear.mountOf(kit.horse)?.battle !== 'no') out.push(`Your ${nameOf(kit.horse)} stays below.`);
    const lo = CL.gear.battleLoadout(c, kit);
    const climb = ladderPlan(c, kit, lo.which, map);
    if (climb) out.push(climb.text);
    return out.join(' ');
  }

  /** The gate breaks: open to everyone from now on. @param {any} g */
  function breakGate(g) {
    const s = g.siege;
    s.gateOpen = true;
    g.battleMap.gateOpen = true;
    g.battleMap.obstacles = g.battleMap.obstacles.filter((o) => !o.gate);
    g.effects.push({ ...gatePoint(g), t: 0.8, color: '#f7c86a', kind: 'hit' });
    CL.ui.message('The gate gives way!');
  }

  /**
   * Defenders hold the wall (P8-06b): one whose foe is outside doesn't sally out after them but stands at the
   * inner head of the nearest ladder or gate, and fights whoever comes up; an archer keeps to the walkway.
   * P17-18: also one the crowd has pushed into a gap or over: they come back in. (Before, those chased on,
   * and most of a garrison died in the field below its own wall.) Null when it doesn't apply (not a
   * defender, or the foe is inside already). @param {any} g @param {any} u @param {any} target
   */
  function holdWall(g, u, target) {
    const s = g.siege;
    const w = g.battleMap?.wall;
    if (!s || !w || !target) return null;
    const defender = s.side === 'attack' ? u.team === 'enemy' : u.team === 'ally' && (u.outside || told(g, u) === 'charge'); // P17-18: nor does your Charge send anyone out over the wall
    if (!defender || inCourtyard(g, target)) return null;
    if (u.ranged) return { x: w.centre - w.outside * 48, y: u.y };
    if (u.wallPost) return u.wallPost;
    const gap = w.gaps.reduce((a, b) => (Math.abs(target.y - b.y) < Math.abs(target.y - a.y) ? b : a));
    return { x: w.centre - w.outside * 34, y: gap.y };
  }

  /**
   * The setup on the walls (P8-06b): Balanced with the infantry at the ladders and archers behind them
   * (attacking), Defensive with the archers on the walkway and the infantry at the gate (defending).
   * Null for any other battle. @param {string} preset @param {any} map
   */
  function anchors(preset, map) {
    const w = map?.wall;
    if (!w || preset === 'custom') return null;
    const out = w.outside;
    const gate = w.gaps.find((g) => g.kind === 'gate');
    const ladder = w.gaps.filter((g) => g.kind === 'ladder').sort((a, b) => Math.abs(a.y - gate.y) - Math.abs(b.y - gate.y))[0] || w.gaps[0];
    const defending = !(map.spawn.hero.x * out > w.centre * out);
    if (!defending) {
      // Attacking: from outside (out = -1, the west): infantry at the ladder by the gate, archers behind and
      // P17-18: near enough to clear the ladders' heads (they stood out of range before).
      return { infantry: { x: w.centre + out * 150, y: ladder.y }, archer: { x: w.centre + out * 200, y: ladder.y }, cavalry: { x: w.centre + out * 260, y: gate.y } };
    }
    // Defending, inside: archers on the walkway, infantry at the gate.
    return { archer: { x: w.centre - out * 48, y: gate.y }, infantry: { x: w.centre - out * 90, y: gate.y }, cavalry: { x: w.centre - out * 260, y: gate.y } };
  }

  /**
   * The assault's result for the siege (js/encounter.js, after the battle commits): attacking, won →
   * the fort is taken, lost → thrown back (the siege lifted); defending, won → the siege lifted, lost →
   * the fort falls. `fallen`: the enemy troops that fell. @param {any} c @param {any} siege @param {boolean} win @param {string[]} fallen
   */
  function resolve(c, siege, win, fallen = []) {
    const S = CL.sieges;
    const s = S.at(c, siege.sid);
    const h = CL.realm.holding(siege.sid, c);
    if (siege.side === 'attack') {
      if (s?.by !== 'player') return null;
      if (!win) CL.autoresolve.removeTroops(h.garrison || {}, fallen);
      return win ? S.take(c, s, 'stormed') : S.end(c, s, 'lifted');
    }
    // A defence: fallen attackers come off the besiegers' parties.
    if (s) {
      for (const pid of s.lords) {
        const q = CL.lords.partyOf(c, pid);
        if (q) CL.autoresolve.removeTroops(q.troops, fallen.splice(0, CL.parties.troopCount(q)));
      }
      return win ? S.end(c, s, 'lifted') : S.take(c, s, 'stormed');
    }
    return null;
  }

  /** A practice assault (Debug: Siege assault 30, attack or defence), changing nothing in the campaign. */
  function practice(n = 30, side = 'attack') {
    const per = Math.floor(n / 2);
    const company = Array.from({ length: per }, (_, i) => (i % 3 === 2 ? 'hunter' : 'footman'));
    const enemy = {};
    for (let i = 0; i < n - per; i++) {
      const t = i % 3 === 2 ? 'skirmisher' : 'spearman';
      enemy[t] = (enemy[t] || 0) + 1;
    }
    const waves = [enemy]; // P9-B5: one army, as the campaign's assaults
    return {
      id: `practice_assault_${side}`,
      name: side === 'attack' ? 'Siege assault (practice)' : 'Siege defence (practice)',
      mapDef: CL.arena.assault({ ladders: 2, defend: side === 'defend' }),
      waves,
      practice: company,
      reward: { goldBase: 0, goldPerKill: 0, renown: 0 },
      siege: { sid: null, side, ladders: 2, ram: true },
    };
  }

  CL.assault = { RULES, STORM, onThisWall, mixed, wallShare, ordered, walled, parapet, share, stormPost, fallBack, way, climbing, ladderUse, ladderPlan, heroHands, canDraw, fieldLine, ladderTop, waitAtLadder, encounter, begin, announce, update, breakGate, gatePoint, inCourtyard, decided, status, holdWall, anchors, resolve, practice };
})(typeof window !== 'undefined' ? window : globalThis);
