// @ts-check
/* Crownless small fights (P17-07): a fight of a few men a side is a string of exchanges, not one rush.
 *
 * In a big battle the crowd sets the pace: men wait their turn because there is no room. With five a side
 * nobody waits, and it was over in ten seconds. So in a small fight, and only there:
 *
 *   closer     the enemy starts nearer, so the walk is short
 *   breath     after a blow a man on foot steps out of reach for a moment, then comes in again
 *   wary       a man who faces you and isn't striking turns many blows aside; one who is winding up,
 *              recovering, staggered or struck from the side doesn't. That is the hero's moment too
 *   turns      no more than a few press one man at once; the rest wait close by
 *   hurt       an enemy badly hurt for the first time falls back behind the others for a moment
 *   aim        an archer takes longer between shots, unless on high ground
 *   wind-up    an enemy's blow at the hero takes longer to come, so it can be seen and blocked
 *
 * Both sides breathe, are wary and take turns alike. How much of it applies is `share(g)`: all of it up to
 * SIZE.full a side, nothing from SIZE.none, where every battle is exactly as it was (no draw from the
 * battle's stream). Parties riding in count, so a fight that grows loses it. Duels, contests, practice,
 * an escort's wagon and a siege's walls never have it. Nothing here is saved. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  /** A side's number (both sides together, halved) up to which it all applies, and from which nothing does. */
  const SIZE = { full: 10, none: 20 };
  const NUM = {
    gap: 460, // px between the front men as it starts
    breath: 2.4, // s out of reach after a blow, on average (from 0.6 to 1.4 times this)
    press: 0, // an enemy who has just struck at the hero, or been struck by them, rests this share of it
    wary: 0.2, // a wary man is struck at this share of the usual chance
    reel: 2, // s a man struck gives ground (once in REEL.every)
    aim: 2, // s more between an archer's shots…
    rise: 0, // …and this share of it from high ground, where he sees over the fight
    turns: 2, // how many press one man at once
    turnsHero: 5, // and how many the hero
    hurtAt: 0.6, // the share of health at which an enemy first falls back
    hurtFor: 7, // s
    back: 0.9, // of his speed: a man stepping out of reach
    held: 0.4, // the share of the enemy its leader holds back at first
    windup: 1.6, // an enemy's wind-up against the hero is this many times longer
  };
  const OUT = { room: 16, back: 60 }; // px outside both reaches while waiting; further for one who is hurt
  const HELD = { behind: 120, wake: 130, most: 14 }; // px further back; a foe this close (px), a wound, or this long (s) brings them in
  const ALONE = 0.2; // against a hero alone the hurt stay back this share of the time (one man fewer counts for more)
  const REEL = { every: 3 }; // s: a man gives ground to blows at most this often, so he can't be driven for ever
  {
    const reg = (id, label, unit, help, min, max, step) => CL.tuning?.register(`clash.${id}`, { group: 'Small fights', label, unit, help, default: NUM[id], min, max, step, kind: 'number' });
    reg('gap', 'Distance at the start', 'px', 'Between the front men of the two sides as a small fight starts (never further than the field has it).', 100, 1000, 10);
    reg('breath', 'Breath between blows', 's', 'How long a man on foot steps out of reach after a blow, on average (0: not at all).', 0, 6, 0.1);
    reg('press', 'Rest near the hero ×', 'share', 'An enemy fighting the hero rests this share of the usual.', 0, 1, 0.1);
    reg('wary', 'Wary men are struck ×', 'chance', "The chance to strike a man who faces you and isn't striking, as a share of the usual (1: as usual).", 0.1, 1, 0.05);
    reg('reel', 'Struck men give ground', 's', 'How long a man on foot steps back after a blow lands on him (0: not at all).', 0, 4, 0.1);
    reg('aim', 'Archers take longer by', 's', 'More time between the shots of an archer or crossbowman.', 0, 6, 0.1);
    reg('rise', 'Archers on high ground wait ×', 'share', 'The share of that extra time an archer on a rise takes (0: he shoots at his usual pace).', 0, 1, 0.1);
    reg('turns', 'Men pressing one man', 'men', 'How many press one man at once; the rest wait close by.', 1, 10, 1);
    reg('turnsHero', 'Enemies pressing the hero', 'men', 'How many enemies press the hero at once.', 1, 10, 1);
    reg('hurtAt', 'The hurt fall back at', 'health', 'The share of health at which an enemy first steps behind the others (0: never).', 0, 0.9, 0.05);
    reg('hurtFor', 'The hurt stay back', 's', 'For how long.', 0, 10, 0.5);
    reg('back', 'Stepping back at', 'speed', 'The share of his speed at which a man steps out of reach (the hurt go at full speed).', 0.4, 1.2, 0.05);
    reg('held', 'Enemies held back', 'share', 'The share of the enemy its leader keeps behind until the fight is on.', 0, 0.6, 0.05);
    reg('windup', "Enemy wind-ups at the hero ×", 'times', "How much longer an enemy's blow at the hero takes to come (1: as usual).", 1, 4, 0.1);
  }
  CL.tuning?.register('clash.on', { group: 'Small fights', label: 'Small fights have their own pace', help: 'Off: a small fight is fought as a big one, as before P17-07 (to measure or test the other rules alone).', default: true, kind: 'switch' });
  const num = (id) => CL.tuning?.get(`clash.${id}`) ?? NUM[id];

  /** Is this a fight that can have it at all? @param {any} g */
  const fits = (g) => Boolean(CL.tuning?.get('clash.on') !== false && !g.duel && !g.practice && !g.contest && !g.encounterDef?.drill && !g.wagon && !g.siege);

  /** The most fighters so far, the fallen and those waiting included. @param {any} g */
  const total = (g) => 1 + g.allies.length + g.enemies.length + (g.allyReserve?.length || 0) + (g.enemyReserve?.length || 0);

  /** How much of it applies, 0 to 1. Kept while the number of fighters stays the same. @param {any} g */
  function share(g) {
    const c = g.clash;
    if (!c) return 0;
    const n = total(g);
    if (n > c.most) {
      c.most = n; // it only ever grows: a side that shrinks doesn't change the fight's pace
      c.share = Math.max(0, Math.min(1, (SIZE.none - n / 2) / (SIZE.none - SIZE.full)));
    }
    return c.share;
  }

  /** Move a man, to the clear spot nearest across the field from there (never in a tree or a wall). @param {any} e @param {number} dx */
  function shift(e, dx) {
    const [x, y] = [e.x + dx, e.y];
    const b = CL.game.battleMap.bounds || CL.units.BOUNDS;
    for (let i = 0; i < 40; i++) {
      const yy = Math.max(b.minY, Math.min(b.maxY, y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 12));
      if (CL.units.blocked(x, yy)) continue;
      [e.x, e.y] = [x, yy];
      return;
    }
  }

  /** At the start, with both sides placed: work out the share, and bring the enemy nearer. @param {any} g */
  function begin(g) {
    g.clash = fits(g) ? { most: 0, share: 0 } : null;
    const k = share(g);
    if (!k || !g.enemies.length) return;
    const front = Math.max(g.hero.x, ...g.allies.map((a) => a.x));
    const near = Math.min(...g.enemies.map((e) => e.x));
    const step = (near - front - num('gap')) * k;
    if (step > 0) for (const e of g.enemies) shift(e, -step);
    hold(g, k);
  }

  /** The leader keeps the rearmost of his foot back until called in. @param {any} g @param {number} k */
  function hold(g, k) {
    if (!g.allies.some((a) => a.alive)) return; // nobody is held back from a hero alone
    const men = g.enemies.filter((e) => foot(e) && !e.raider).sort((a, b) => b.x - a.x);
    const n = Math.floor(men.length * num('held') * k + 1e-9);
    for (const e of men.slice(0, n)) {
      shift(e, HELD.behind);
      Object.assign(e, { heldBack: true, holdX: e.x, holdY: e.y });
    }
    g.clash.held = n;
  }

  /** Is this enemy still kept behind? All are called in once one of them is reached, a time has passed or enough have fallen. @param {any} g @param {any} u @param {number} gap */
  function kept(g, u, gap) {
    if (!u.heldBack || !g.clash) return false;
    const c = g.clash;
    if (c.held && (gap < HELD.wake || u.hp < u.maxhp || g.t > HELD.most || g.enemies.filter((e) => !e.heldBack && e.alive && !e.routing).length <= c.held / 2)) {
      c.held = 0;
      CL.ui.message('The rest of them come on!');
    }
    if (!c.held) u.heldBack = false;
    return u.heldBack;
  }

  const foot = (u) => u.role !== 'hero' && !u.ranged && !CL.units.mounted(u);

  /** An enemy facing the hero gives them less rest than men give each other. @param {any} g @param {any} u @param {any} t */
  const eager = (g, u, t) => (u.team === 'enemy' && t === g.hero ? num('press') : 1);

  /** As a blow begins: when the striker is ready to come in again, and a slower wind-up at the hero. @param {any} g @param {any} u */
  function onSwing(g, u) {
    const k = share(g);
    if (!k || !foot(u) || !u.swing) return;
    u.restUntil = g.t + CL.profile.timingOf(u).total + num('breath') * k * eager(g, u, u.target) * (0.6 + 0.8 * Math.random());
    if (u.team === 'enemy' && u.target === g.hero) u.swing.slow = 1 + (num('windup') - 1) * k;
  }

  /** As a shot is loosed: a slower next one. @param {any} g @param {any} u */
  function onShot(g, u) {
    const k = share(g);
    if (k && u.role !== 'hero') u.attackCooldown += num('aim') * (CL.formations.onRise(u) ? num('rise') : 1) * k * (0.6 + 0.8 * Math.random());
  }

  /** A blow landed on a man on foot: he gives ground for a moment. @param {any} g @param {any} v @param {any} source */
  function onStruck(g, v, source) {
    const k = share(g);
    if (!k || !v.alive || !foot(v) || g.t - (v.reeledAt ?? -99) < REEL.every) return;
    v.reeledAt = g.t;
    v.restUntil = Math.max(v.restUntil ?? -1, g.t + num('reel') * k * eager(g, v, source));
  }

  /** Out of the exchange: catching breath, or hurt. @param {any} g @param {any} u */
  const resting = (g, u) => (u.restUntil ?? -1) > g.t || (u.backUntil ?? -1) > g.t;

  /** Are `most` others of its side already on this man, nearer than it or mid-blow? */
  function crowded(g, u, t, d, most) {
    let n = 0;
    for (const o of u.team === 'enemy' ? g.enemies : g.allies) {
      if (o === u || !o.alive || o.routing || o.target !== t || !foot(o) || resting(g, o)) continue;
      const od = Math.hypot(o.x - t.x, o.y - t.y);
      if (od < (o.reach || 40) + OUT.room && (o.swing || od < d) && ++n >= most) return true;
    }
    return false;
  }

  /**
   * How a man on foot stands to the one he fights this frame: null to fight on as he would, else the
   * distance to keep (js/combat.js ai, as js/styles.js melee).
   * One in a formation keeps his place in it and only holds his blow.
   * @param {any} g @param {any} u @param {any} t @param {boolean} [formed]
   */
  function stand(g, u, t, formed = false) {
    const k = share(g);
    if (!k || u.swing || !foot(u) || !t.alive || t.ranged || t.routing || CL.units.mounted(t)) return null;
    const out = Math.max(u.reach, t.reach || 30) + OUT.room;
    if (formed) return (u.restUntil ?? -1) > g.t ? { goal: Math.hypot(u.x - t.x, u.y - t.y), strike: false, keep: false } : null;
    if (u.team === 'enemy' && !u.wasHurt && u.hp < u.maxhp * num('hurtAt') * k) {
      u.wasHurt = true; // once: then he fights on
      if (g.enemies.some((o) => o !== u && o.alive && !o.routing)) u.backUntil = g.t + num('hurtFor') * (g.allies.some((a) => a.alive && !a.routing) ? 1 : ALONE);
    }
    if ((u.backUntil ?? -1) > g.t) return { goal: out + OUT.back, strike: false, keep: true, back: 1 };
    if ((u.restUntil ?? -1) > g.t) return { goal: out, strike: false, keep: true, back: num('back') };
    const d = Math.hypot(u.x - t.x, u.y - t.y);
    if (d < out + 40 && crowded(g, u, t, d, Math.round(num(t.role === 'hero' ? 'turnsHero' : 'turns') / k))) return { goal: out, strike: false, keep: true, back: num('back') };
    return null;
  }

  /** The share of the usual chance at which this blow lands: less on a wary man. @param {any} g @param {any} u @param {any} v */
  function chance(g, u, v) {
    const k = share(g);
    if (!k || !foot(v) || v.swing || v.routing || (v.staggerUntil ?? -1) > g.t || (v.guardBrokenUntil ?? -1) > g.t) return 1;
    if (!CL.units.inArc(v, u, CL.units.ARC.block)) return 1;
    return 1 - (1 - num('wary')) * k;
  }

  CL.clash = { SIZE, NUM, OUT, HELD, REEL, fits, share, begin, kept, onSwing, onShot, onStruck, resting, stand, chance };
})(typeof window !== 'undefined' ? window : globalThis);
