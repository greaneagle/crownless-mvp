/* Crownless art: battles (P10-G2, D-P10k). What js/render.js calls to draw a battle in the art kit:
 * the ground, the obstacles, every unit, the fallen, arrows and effects, and the small painted map the
 * minimap, the tactical overview and the Prepare screen show.
 *
 * The drawing only reads the battle (js/combat.js, js/units.js). It never changes a unit:
 *   u.face            front, back or side view (horses always in profile, P.hface)
 *   u.swing           windup raises the blade, active sweeps it, recovery returns it; a spear thrusts
 *   u.guard           the shield across the body
 *   u.ranged          a bow drawn (a crossbow loaded) over the reload, released on the shot (u.shot)
 *   u.flash           a pale flash and a small recoil when struck
 *   u.ground, downAt  the fallen, faded as the game fades them (CL.render.bodyAlpha)
 *   u.routing, morale a pale pennant over the running, an amber mark on the shaken
 * Movement (the walk cycle, dust) comes from each unit's change of position between frames, kept here.
 *
 * Speed (P10-G2): a soldier standing or walking is a baked frame, drawn once per look, facing, step and
 * scale and then stamped; one striking, blocking, struck, shooting or running is drawn live. In a big
 * battle (CL.render.busyBattle) there is no dust or blade trail.
 *
 * P14-03 (D-P14b): with Settings → Art → Figures on Painted (the default) every unit is the painted figure
 * (js/art/figures-v02.js): foot, riders, the fallen; the hero, companions, lords and tournament fighters
 * too. Its role comes from the unit (`paintedRole`). The style is in every baked frame's key, and the
 * battle's frames have their own cache pool ('battle'), apart from the towns' and the map's. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { PAL, STYLE, ellipse, fill } = G;

  const FIG = 1.12; // soldiers a touch larger than townsfolk, for the field at phone size
  const WALK_FRAMES = 6;
  const BAKE_MAX = 3000;
  const ACT_FRAMES = 3; // in a big battle, a swing's phase, a draw and a guard are baked too, in this many steps

  // ---- Per battle ----

  let battle = null; // { g, looks, track, dust, over, allySide, enemySide, last }

  /** The sides' colours: yours (your realm when sworn or serving, else your own banner) and the foe's. */
  function sides(g) {
    const c = CL.campaign;
    const mine = (c && (CL.allegiance?.sworn?.(c) || CL.allegiance?.serves?.(c))) || 'player';
    let foe = g.encounterDef?.faction || null;
    const p = g.partyId != null ? c?.parties?.find?.((x) => x.id === g.partyId) : null;
    if (p) foe = CL.content.table('party_templates')[p.template]?.faction || foe;
    if (!foe) {
      const e = g.enemies?.[0];
      foe = e ? CL.content.table('troops')[e.troop]?.faction : 'neutral';
    }
    return { allySide: mine === 'player' ? 'player' : mine, enemySide: foe === 'neutral' ? 'reavers' : foe };
  }

  function state(g) {
    if (!battle || battle.g !== g || battle.id !== g.battleId || battle.map !== g.battleMap) {
      const roster = new Map((CL.campaign?.roster || []).map((s) => [s.id, s]));
      battle = { g, id: g.battleId, map: g.battleMap, looks: new WeakMap(), roster, track: new WeakMap(), dust: [], over: new Map(), last: performance.now(), ...sides(g) };
    }
    return battle;
  }

  /** The tournament's colours: each fighter their own, from their name. */
  const TOURNEY = ['#8a3b5a', '#2d6a6a', '#7a5a2a', '#4a4a8a', '#6a7a3a', '#8a4a2a'];

  /** P11-04: is a unit on a horse (a state, js/units.js)? */
  const mounted = (u) => CL.units.mounted(u);

  /** A companion's gear (yours, or one of the retinue's), for their look. */
  function companionGear(u) {
    const c = CL.campaign;
    if (!c) return null;
    if (c.companion?.id === u.companion) return c.companion.equipment || null;
    return CL.retinue?.find?.(c, u.companion)?.equipment || null;
  }

  /**
   * What a unit's look depends on that can change in a battle (P11-04): the hero's loadout in hand (a
   * switch rebuilds the look the next frame). Everyone else's gear is fixed for the battle (a soldier's
   * look is their troop's), so theirs is ''.
   */
  const sigOf = (B, u, soldier) => (u.role === 'hero'
    ? `${B.g.loadout?.which || 'primary'}|${CL.character?.lookSig?.(CL.campaign?.character?.look) ?? ''}`
    : soldier ? 'roster' : u.shielded ? 'shielded' : ''); // P12-07: and the look

  /**
   * P14-03: who a unit is to the painted figure (G.v02.ROLES): the hero; a lord in person as a sergeant
   * (a captain's collar and a longer coat); a soldier in their side's tabard as a guard (gorget and steel);
   * anyone else (levies, looters, archers in their own clothes) local. From the unit and its look, never
   * from a colour.
   */
  function paintedRole(u, L) {
    if (u.role === 'hero') return 'hero';
    if (L.lord) return 'sergeant';
    return L.tabard ? 'guard' : 'local';
  }

  /** A unit's look: the hero, a companion, a lord in person, a tournament fighter, or a soldier of a side. */
  function lookOf(B, u) {
    const member = u.team === 'ally' ? B.roster.get(u.soldierId) : null;
    const soldier = member?.portrait && G.art.style().figures === 'painted' ? member : null;
    const sig = sigOf(B, u, soldier);
    let L = B.looks.get(u);
    if (L && L.sigKey === sig) return L;
    const side = u.team === 'ally' ? B.allySide : B.enemySide;
    const c = CL.campaign;
    // P11-04: the hero in the kit they fight in (a tournament's loaner kit in a bout), the weapon in hand.
    if (u.role === 'hero') L = G.fig.heroFrom(c?.character, B.g.loadout?.kit || c?.equipment || {}, { which: B.g.loadout?.which || 'primary', campaign: c || null });
    else if (u.companion && CL.content.table('companions')[u.companion]) L = G.fig.companionLook(u.companion, side, companionGear(u));
    else {
      L = soldier ? G.ui.soldierLook(soldier, side) : G.fig.troopLook(u.troop, side, ((u.soldierId ?? u.id) % 4) + 1);
      if (u.shielded) L.shield = 'wood'; // P17-08: the robbers' leader, a round of planks
      if (u.named) Object.assign(L, { helmet: L.helmet === 'great' ? 'great' : 'plumed', plume: PAL.gold, cloak: G.realm(side).color, cloakTrim: PAL.gold, lord: true });
      if (u.duelist) {
        // P11-04: a tournament fighter in the format's kit (the loaner kit), in colours of their own.
        if (B.g.duel?.kit) G.fig.dress(L, CL.gear.kitFor(null, B.g.duel.kit, 'primary'), null);
        const n = [...String(u.duelist)].reduce((a, ch) => a + ch.charCodeAt(0), 0);
        const colour = TOURNEY[n % TOURNEY.length];
        Object.assign(L, { realm: { color: colour, trim: '#efe4c4', device: ['chevron', 'bar', 'lozenge', 'cross'][n % 4], shield: 'heater' }, tabard: { color: colour, trim: '#efe4c4', device: 'bar' }, plume: '#efe4c4' });
        if (!L.helmet || L.helmet === 'nasal') L.helmet = 'plumed';
      }
    }
    // P11-04: the key carries the kit's signature, so a look in other gear is baked apart.
    L.key = `${u.role === 'hero' ? 'hero' : u.companion || u.troop}|${typeof L.realm === 'object' ? L.realm.color : L.realm}|${L.seed}${soldier ? '|roster' : ''}${u.shielded ? '|shielded' : ''}${L.lord ? `|lord${u.house || ''}` : ''}${L.sig ? `|${L.sig}` : ''}`;
    L.sigKey = sig;
    L.paintedRole = paintedRole(u, L);
    B.looks.set(u, L);
    B.lookCount = (B.lookCount || 0) + 1; // P11-00: looks built this battle (Debug → Battle benchmark)
    return L;
  }

  /** How each unit moved since the last frame (the walk cycle and dust only). */
  function track(B, units, reduced, busy) {
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - B.last) / 1000));
    B.last = now;
    for (const u of units) {
      let tr = B.track.get(u);
      if (!tr) {
        tr = { x: u.x, y: u.y, walk: G.hash(u.id, 3) * 6, move: 0, dustAt: 0, hface: u.team === 'ally' ? 'right' : 'left' };
        B.track.set(u, tr);
      }
      const d = Math.hypot(u.x - tr.x, u.y - tr.y);
      const speed = dt > 0 ? d / dt : 0;
      tr.move += (Math.min(1, speed / 55) - tr.move) * Math.min(1, dt * 12);
      tr.walk += dt * (mounted(u) ? 11 : 10) * Math.min(1.4, speed / 70);
      tr.x = u.x;
      tr.y = u.y;
      if (u.face === 'left' || u.face === 'right') tr.hface = u.face;
      if (u.alive && speed > 80 && !reduced && !busy && now > tr.dustAt && B.dust.length < 40) {
        tr.dustAt = now + (mounted(u) ? 120 : 300);
        B.dust.push({ x: u.x + (G.hash(u.id, now) - 0.5) * 8, y: u.y + 4, t: 0 });
      }
    }
    for (const p of B.dust) p.t += dt;
    B.dust = B.dust.filter((p) => p.t < 0.7);
  }

  // ---- Poses ----

  function poseOf(u, tr, t, reduced) {
    const P = { face: u.face, walk: tr?.walk || 0, move: tr?.move || 0, t: t + (u.id % 7), reduced, scale: FIG, hface: tr?.hface || 'right', aim: u.face };
    const atk = CL.profile.attackProgress(u); // the unit's own timing (P11-01): nothing else in the art reads it
    if (atk) P.atk = atk;
    P.guard = Boolean(u.guard);
    if (u.ranged && u.role === 'hero') {
      // P11-07: the hero's own draw (held at full until loosed) and a crossbow wound back once loaded.
      const r = u.ranged;
      P.draw = r.crossbow && u.loaded ? 1 : Math.min(1, (u.drawT || 0) / (r.draw || 1));
      P.shot = Math.min(1, (u.shot || 0) / 0.2);
      if (P.shot > 0.2) P.draw = 0;
    } else if (u.ranged) {
      const cd = u.ranged.cooldown || 1.6;
      const aiming = u.target?.alive || u.role === 'hero';
      P.draw = aiming ? Math.max(0, Math.min(1, 1 - u.attackCooldown / cd)) : 0;
      P.shot = Math.min(1, (u.shot || 0) / 0.2);
      if (P.shot > 0.2) P.draw = 0;
    }
    P.hit = u.flash > 0 ? Math.min(1, u.flash / 0.14) : 0;
    // P11-05: a shield under pressure, a broken guard, a stagger.
    const g = CL.game;
    if (u.press) P.press = Math.min(1, u.press / ((CL.combat?.SHIELD?.capacity || 4) * (1 + (CL.combat?.SHIELD?.skill || 0) * (u.profile?.shieldSkill || 0))));
    if ((u.guardBrokenUntil ?? -1) > g.t) P.broken = true;
    if (u.staggeredAt != null && g.t - u.staggeredAt < 0.35) P.stagger = 1 - (g.t - u.staggeredAt) / 0.35;
    return P;
  }

  /** Can this pose be a baked frame (nothing in it but standing or walking)? */
  const still = (P) => !P.atk && !P.guard && !P.hit && !(P.draw > 0.05) && !(P.shot > 0) && !P.broken && !P.stagger;

  /** What a unit rides, if anything; and the pose of the rider on it (always in profile, as the horse). */
  const horseOf = (u, L) => mounted(u) && (u.mount || L.mount);
  const riderPose = (u, P) => ({ ...P, face: u.face === 'left' || u.face === 'right' ? u.face : P.hface, mounted: true });

  /** Draw a unit's body (figure, or horse and rider) at 0,0 in the current transform. */
  function body(ctx, u, L, P) {
    const horse = horseOf(u, L);
    if (horse) G.fig.horse(ctx, 0, 0, { ...horse, cloth: L.realm }, P, () => G.fig.figure(ctx, 0, 0, L, riderPose(u, P)));
    else G.fig.figure(ctx, 0, 0, L, P);
  }

  /** The ring under the feet: round for yours, a diamond for theirs, a square for those who help, two for the hero (P17-24, js/art/sides.js). */
  function ring(ctx, u) {
    const cav = mounted(u);
    G.sides.ring(ctx, u, cav ? 17 : 11, cav ? 6 : 4.2);
  }

  // The box a unit is baked in, from its feet, in figure units: [left, up, right, down].
  const BOX = { foot: [20, 50, 20, 8], horse: [26, 62, 26, 8], fallen: [30, 18, 30, 12] };
  const MUZZLE = 33; // how far a horse's head reaches, before it
  const PLUME = 65; // and a rider's crest or plume, above it
  const FALLEN_HEAD = 42; // how far a fallen fighter's head, or its plume, lies from the middle of the box
  const WIDE = { crossbow: 22, arbalest: 22, longaxe: 22, spear: 22, lance: 22, pike: 22 }; // a held crossbow's arms, a long shaft's butt: to either side
  const SPARE = { greataxe: 12, longaxe: 13 }; // round a weapon's tip: a broad axe head's, or 6
  /**
   * How much more than its BOX a pose needs on each side, so nothing is cut off: the horse's muzzle, a rider's
   * crest, and a lance, spear, pike or long blade wherever this pose holds it. Only what is needed: a box for
   * the longest thrust round every soldier would hold several times the pixels.
   */
  function reachOver(u, L, P, box) {
    const horse = horseOf(u, L);
    const Q = horse ? riderPose(u, P) : P;
    const wide = WIDE[L.weapon] || 0;
    const need = [wide, horse ? PLUME : 0, wide, 0];
    if (horse) need[Q.face === 'left' ? 0 : 2] = MUZZLE;
    const tip = G.fig.weaponTip(L, Q);
    if (tip) {
      const s = L.scale || 1;
      const spare = SPARE[L.weapon] || 6;
      [-tip.x, -tip.y, tip.x, tip.y].forEach((v, i) => {
        need[i] = Math.max(need[i], v * s + spare);
      });
    }
    return need.map((v, i) => Math.max(0, v - box[i]));
  }

  /**
   * Draw a fighter's image with its feet at 0,0, baked on first use: `box` around the feet times `f`, and
   * `over()` more on each side (both [left, up, right, down]). The extra is whole pixels of the image, so
   * everything inside the box stays exactly where it was; worked out once for each image, not each frame.
   */
  function stamp(ctx, key, kq, box, f, over, paint) {
    let extra = battle.over.get(key);
    if (!extra) {
      extra = over().map((v) => Math.ceil(v * f * kq));
      battle.over.set(key, extra);
    }
    const [l, up, r, down] = extra;
    const [w, h] = [(box[0] + box[2]) * f, (box[1] + box[3]) * f];
    const [pw, ph] = [Math.ceil(w * kq), Math.ceil(h * kq)];
    const [nw, nh] = [pw + l + r, ph + up + down];
    const img = G.cached(key, kq, (nw - 0.01) / kq, (nh - 0.01) / kq, box[0] * f + l / kq, box[1] * f + up / kq, paint, BAKE_MAX, 'battle');
    const [sx, sy] = [w / pw, h / ph];
    ctx.drawImage(img, -box[0] * f - l * sx, -box[1] * f - up * sy, nw * sx, nh * sy);
  }

  /**
   * A unit as an image, baked once per look, facing, step and scale (a standing or walking soldier). In a
   * big battle (`act`), a blow, a draw and a raised shield are baked too, a few steps to each phase; the
   * real phase still decides which step is shown, so a blow is never drawn late or early by more than a
   * step. A struck soldier's flash is laid over the image.
   */
  function baked(ctx, u, L, P, k, act = false) {
    const cav = mounted(u);
    const step = P.move > 0.35 && !P.atk ? Math.floor((((P.walk % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / ((Math.PI * 2) / WALK_FRAMES)) : -1;
    const face = cav && (u.face === 'up' || u.face === 'down') ? `${u.face}${P.hface}` : u.face;
    const kq = Math.round(k * 10) / 10;
    const q = (v) => Math.min(ACT_FRAMES - 1, Math.floor(v * ACT_FRAMES));
    const pose = act ? `${P.atk ? `${P.atk.phase}${q(P.atk.k)}` : ''}${P.guard ? 'g' : ''}${P.draw > 0.05 ? `d${q(P.draw)}` : ''}${P.shot > 0 ? 's' : ''}${P.broken ? 'b' : ''}` : '';
    const key = `u:${battle.art || 'o'}|${L.key}|${face}|${step}|${G.sides.of(u)}${G.sides.set()}|${pose}|${kq}`; // P14-03: the style first
    const Qa = act ? { atk: P.atk ? { phase: P.atk.phase, k: (q(P.atk.k) + 0.5) / ACT_FRAMES } : null, guard: P.guard, draw: P.draw > 0.05 ? (q(P.draw) + 0.5) / ACT_FRAMES : 0, shot: P.shot > 0 ? 0.6 : 0, broken: P.broken, press: 0, stagger: 0 } : {};
    const posed = () => ({ ...P, ...Qa, hit: 0, reduced: true, t: 0, move: step >= 0 ? 1 : 0, walk: step >= 0 ? ((step + 0.5) * Math.PI * 2) / WALK_FRAMES : 0, scale: FIG });
    const box = cav ? BOX.horse : BOX.foot;
    stamp(ctx, key, kq, box, FIG, () => reachOver(u, L, posed(), box), (c) => {
      ring(c, u);
      body(c, u, L, posed());
    });
    if (P.hit > 0 && !P.reduced) {
      ctx.globalAlpha = 0.45 * P.hit;
      ctx.fillStyle = '#fff6e6';
      ellipse(ctx, 0, (cav ? -30 : -17) * FIG, 8 * FIG, 13 * FIG);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  /** Draw one living unit at its place (feet at u.y + 5, as the soldiers have always stood). */
  function unit(ctx, u, t, k, reduced) {
    const B = battle;
    const L = lookOf(B, u);
    const tr = B.track.get(u);
    const P = poseOf(u, tr, t, reduced);
    if (B.art) Object.assign(P, { art: B.art, role: L.paintedRole }); // P14-03: the painted figure
    // P11-09: the glint is a setting (on); with Reduced effects it stays, as a still mark on the windup's
    // weapon (part of the pose), not one that grows to the strike.
    P.glint = Boolean(B.g.drill) || CL.settings?.get?.('glint') !== false; // P17-08: the drill teaches by it
    P.reducedGlint = reduced;
    const busy = CL.render?.busyBattle?.();
    if (busy) P.reduced = true; // no blade trail in a big battle
    const y = u.y + 5;
    ctx.save();
    ctx.translate(u.x, y);
    const pf = CL.perf; // P16-00: baked poses apart from live paints (the live ones paint their heads)
    if (u.role !== 'hero' && !u.routing && (still(P) || busy)) {
      pf?.begin('figures.baked');
      pf?.count('bakedFigures');
      baked(ctx, u, L, P, k, busy);
      pf?.end('figures.baked');
    } else {
      pf?.begin('figures.live');
      pf?.count('liveFigures');
      ring(ctx, u);
      P.keep = true; // P16-02: its head from the kept image
      body(ctx, u, L, P);
      if (L.lord) pennant(ctx, u, t);
      pf?.end('figures.live');
    }
    if (P.atk?.phase === 'windup' && P.glint && glints(B, u)) glint(ctx, L, P, P.reducedGlint ? 0.6 : P.atk.k);
    ctx.restore();
    marks(ctx, u, y);
  }

  /** P11-05: does this fighter's windup get the glint: aimed at the hero, or the hero's opponent? */
  function glints(B, u) {
    const h = B.g.hero;
    if (!h?.alive || u.team === h.team) return false;
    return u.target === h || B.heroFoe === u;
  }

  /** A small four-pointed glint at the weapon's tip: a shape, not a colour (it grows to the strike). */
  function glint(ctx, L, P, k) {
    const tip = G.fig.weaponTip(L, P);
    if (!tip) return;
    const s = FIG * (L.scale || 1);
    const r = 2 + 2.5 * k;
    ctx.save();
    ctx.translate(tip.x * s, tip.y * s);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d = i % 2 ? r * 0.3 : r;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = '#fffbe8';
    ctx.strokeStyle = 'rgba(40,30,20,0.7)';
    ctx.lineWidth = 0.8;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** A lord's pennant on a staff behind them (P8-01's lords in person). */
  function pennant(ctx, u, t) {
    // Their house's arms when they have a house (P10-G5), else their realm's colours with a gold device.
    const H = u.house && CL.gfx.ui?.houseArms(CL.campaign, u.house);
    const R = H || G.realm(lookOf(battle, u).realm);
    G.banner(ctx, -10, -2, 0.85, H ? { ...H, edge: PAL.gold } : { color: R.color, trim: PAL.gold, device: R.device }, t, mounted(u) ? 70 : 56);
  }

  /**
   * P11-13: a division's flag (the field, the minimap, the overview): a small pennant on a staff in the
   * division's colour, its order's state as a mark on the cloth, frayed when its ranks are broken. Drawn at
   * (x, y), the staff's foot; `s` its scale. Reads only the order state (js/formations.js orderStates).
   * @param {CanvasRenderingContext2D} ctx @param {{ state: string, cohesion: number | null }} st
   */
  function flag(ctx, x, y, s, color, st) {
    const frayed = st.state === 'cant' || (st.cohesion != null && st.cohesion < (CL.formations?.COHESION.formed ?? 0.5));
    const [w, h, staff] = [16 * s, 11 * s, 26 * s];
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PAL.ink || '#3b2a1c';
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -staff);
    ctx.stroke();
    // The cloth: a swallow-tail edge, ragged when frayed.
    ctx.beginPath();
    ctx.moveTo(0, -staff);
    ctx.lineTo(w, -staff + h * 0.08);
    if (frayed) for (let i = 1; i <= 4; i++) ctx.lineTo(w - (i % 2 ? 4 : 0.5) * s, -staff + (h * i) / 4);
    else {
      ctx.lineTo(w - 4 * s, -staff + h / 2);
      ctx.lineTo(w, -staff + h);
    }
    ctx.lineTo(0, -staff + h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = frayed ? 0.75 : 1;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
    // The state's mark, in ink, on the cloth.
    const [cx, cy] = [w * 0.42, -staff + h / 2];
    const r = 2.6 * s;
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath();
    const line = (...segs) => {
      for (const seg of segs) {
        ctx.moveTo(seg[0][0], seg[0][1]);
        for (const [px, py] of seg.slice(1)) ctx.lineTo(px, py);
      }
    };
    const mark = {
      holding: () => ctx.rect(cx - r, cy - r, r * 2, r * 2),
      following: () => ctx.arc(cx, cy, r, 0, Math.PI * 2),
      moving: () => line([[cx - r, cy - r], [cx + r, cy], [cx - r, cy + r]]),
      charging: () => line([[cx - r * 1.4, cy - r], [cx, cy], [cx - r * 1.4, cy + r]], [[cx, cy - r], [cx + r * 1.4, cy], [cx, cy + r]]),
      engaged: () => line([[cx - r, cy - r], [cx + r, cy + r]], [[cx + r, cy - r], [cx - r, cy + r]]),
      waiting: () => line([[cx - r, cy - r], [cx + r, cy - r], [cx - r, cy + r], [cx + r, cy + r], [cx - r, cy - r]]),
      done: () => line([[cx - r, cy], [cx - r * 0.2, cy + r * 0.8], [cx + r * 1.2, cy - r]]),
      cant: () => line([[cx, cy - r * 1.2], [cx, cy + r * 0.3]], [[cx, cy + r * 0.9], [cx, cy + r]]),
    }[st.state];
    if (mark) mark();
    ctx.stroke();
    ctx.restore();
  }

  /** P11-13: each of the company's divisions' flags above it on the field. */
  function flags(ctx, g, seen) {
    for (const [div, st] of Object.entries(g.orderState || {})) {
      if (!Number.isFinite(st.top) || !seen(st.cx, st.top, 80)) continue;
      flag(ctx, st.cx, st.top - 50, 1, CL.divisions.color(div), st);
    }
  }

  /** Health, morale and a lord's name over the head. */
  function marks(ctx, u, y) {
    const hero = u.role === 'hero';
    const top = y - (mounted(u) ? 58 : 46);
    const busy = CL.render?.busyBattle?.();
    const hurt = u.hp < u.maxhp && (hero || (CL.settings?.get('healthBars') !== false && (!busy || u.hp < u.maxhp * (CL.render?.BUSY?.hurt ?? 0.5) || u.companion)));
    if (hurt) {
      ctx.fillStyle = 'rgba(39,25,26,0.75)';
      G.rrect(ctx, u.x - 11, top - 4, 22, 3.6, 1.8);
      ctx.fill();
      ctx.fillStyle = G.sides.colours().bar[u.team === 'ally' ? 'friend' : 'foe'];
      G.rrect(ctx, u.x - 11, top - 4, (22 * Math.max(0, u.hp)) / u.maxhp, 3.6, 1.8);
      ctx.fill();
    }
    if (u.routing) {
      ctx.strokeStyle = STYLE.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(u.x, top - 6);
      ctx.lineTo(u.x, top - 20);
      ctx.stroke();
      G.poly(ctx, [u.x, top - 20, u.x + 9, top - 16, u.x, top - 13]);
      G.fillLine(ctx, '#f4efe2', 1);
    } else if (u.morale === 'fallback' || u.morale === 'waver') {
      ctx.fillStyle = u.morale === 'fallback' ? '#f0b65a' : '#d9c58c';
      ellipse(ctx, u.x, top - 9, 2.4, 2.4);
      ctx.fill();
    }
    const name = u.named || u.duelist;
    if (name) {
      ctx.font = CL.settings?.font?.(10) ?? 'bold 10px serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe2a8';
      ctx.fillText(name, u.x, top - (u.routing ? 24 : 12));
      ctx.textAlign = 'left';
    }
  }

  /** `reachOver` for the fallen, lying to `dir` (js/art/figures.js `fallen`): the head, and the weapon beside it. */
  function fallenOver(L, dir) {
    const s = L.scale || 1;
    const wide = WIDE[L.weapon] || 0;
    const need = [0, 0, 0, 0];
    const [ahead, beside] = dir < 0 ? [0, 1] : [2, 3];
    need[ahead] = FALLEN_HEAD;
    need[beside] = wide - 2 * dir;
    const tip = G.fig.weaponTip(L, { face: 'right' });
    if (tip) {
      const spare = SPARE[L.weapon] || 6;
      need[ahead] = Math.max(need[ahead], -tip.y * s - 6 + spare);
      need[beside] = Math.max(need[beside], tip.x * s - 2 * dir + spare);
    }
    return need.map((v, i) => Math.max(0, v - BOX.fallen[i]));
  }

  /** A fallen unit: lying still and faded (no blood), baked once per look and side it fell to. */
  function fallen(ctx, u, alpha, k) {
    const L = lookOf(battle, u);
    const dir = u.face === 'left' ? -1 : 1;
    const kq = Math.round(k * 10) / 10;
    const art = battle.art ? { art: battle.art, role: L.paintedRole } : null;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(u.x, u.y + 4);
    stamp(ctx, `f:${battle.art || 'o'}|${L.key}|${dir}|${kq}`, kq, BOX.fallen, 1, () => fallenOver(L, dir), (c) => G.fig.fallen(c, 0, 0, L, 1, dir, art));
    ctx.restore();
  }

  // ---- The ground ----

  /** An obstacle's look by name (P10-G6: there are no sprite tiles; the content checks refuse anything else). */
  const lookName = (o) => (typeof o.look === 'string' ? o.look : 'rock');

  /** The field under everyone, in view: grass, its soft patches, rises, water, a courtyard, decor. */
  function ground(ctx, m, v, t, k = 1) {
    if (G.field?.ours(m)) return G.field.ground(ctx, m, v, t, k); // P15-04: a field from the land, in the town look
    const gr = m.ground || {};
    const seen = (x, y, r) => x + r > v.x && x - r < v.x + v.w && y + r > v.y && y - r < v.y + v.h;
    ctx.fillStyle = gr.forest ? '#86a466' : PAL.grass;
    if (m.forest || gr.base === '#4f7140') ctx.fillStyle = '#8aa96a';
    ctx.fillRect(v.x, v.y, v.w, v.h);
    if (gr.tint && TINT[gr.tint]) {
      // P15-02: heath, rough mountain grass or marsh under a field from the land.
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = TINT[gr.tint];
      ctx.fillRect(v.x, v.y, v.w, v.h);
    }
    ctx.globalAlpha = 0.22;
    for (const p of gr.patch ? [gr.patch, ...(gr.patches || [])] : gr.patches || []) {
      if (!seen(p.x, p.y, Math.max(p.rx, p.ry))) continue;
      ellipse(ctx, p.x, p.y, p.rx, p.ry);
      fill(ctx, isDirt(p.color) ? PAL.road : PAL.grassLight);
    }
    ctx.globalAlpha = 1;
    for (const r of gr.rises || []) {
      // A rise (the hills map's, the walls' walkway): soft rings of lighter grass, brightest on top.
      if (!seen(r.x, r.y, Math.max(r.rx, r.ry))) continue;
      ctx.fillStyle = STYLE.shadow;
      ellipse(ctx, r.x + 10, r.y + 8, r.rx, r.ry);
      ctx.fill();
      for (const [k, color] of [[1, '#93b271'], [0.7, '#a2bf7e'], [0.4, '#b1cb8b']]) {
        ellipse(ctx, r.x, r.y - (1 - k) * 14, r.rx * k, r.ry * k);
        fill(ctx, color);
      }
    }
    for (const tr of gr.tracks || []) roadTrack(ctx, tr, v);
    if (gr.snow || gr.pans) G.field?.yardGround(ctx, gr); // P17-17: snow, salt pans
    for (const p of gr.pools || []) {
      if (!seen(p.x, p.y, Math.max(p.rx, p.ry) + 10)) continue;
      ellipse(ctx, p.x, p.y, p.rx + 7, p.ry + 6);
      fill(ctx, PAL.bank);
      ellipse(ctx, p.x, p.y, p.rx, p.ry);
      fill(ctx, PAL.water);
      ctx.globalAlpha = 0.5;
      ellipse(ctx, p.x - p.rx * 0.2, p.y - p.ry * 0.25, p.rx * 0.45, p.ry * 0.3);
      fill(ctx, PAL.waterLight);
      ctx.globalAlpha = 1;
    }
    for (const s of gr.streams || []) stream(ctx, s, v, t);
    for (const s of gr.sea || []) {
      if (s.x > v.x + v.w || s.x + s.w < v.x || s.y > v.y + v.h || s.y + s.h < v.y) continue;
      ctx.fillStyle = PAL.bank;
      ctx.fillRect(s.x - 10, s.y - 10, s.w + 20, s.h + 20);
      ctx.fillStyle = PAL.water;
      ctx.fillRect(s.x, s.y, s.w, s.h);
    }
    for (const w of gr.waters || []) water(ctx, w, v, t);
    if (gr.stone) {
      // A courtyard: flagstones, lit and plain.
      const st = gr.stone;
      ctx.fillStyle = PAL.cobble;
      ctx.fillRect(st.x, st.y, st.w, st.h);
      ctx.strokeStyle = PAL.cobbleLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const [x0, x1] = [Math.max(st.x, v.x), Math.min(st.x + st.w, v.x + v.w)];
      for (let y = Math.max(st.y, Math.floor(v.y / 22) * 22); y < Math.min(st.y + st.h, v.y + v.h); y += 22) {
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        for (let x = st.x + ((y / 22) % 2) * 18; x < x1; x += 36) {
          if (x < x0) continue;
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 22);
        }
      }
      ctx.stroke();
    }
    for (const r of gr.roads || []) {
      ctx.fillStyle = PAL.road;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    // Decor: flowers and ferns where the map puts them; tufts of grass everywhere, from fixed spots.
    for (const [kind, x, y, w, h] of m.decor || []) {
      if (!seen(x + w / 2, y + h / 2, 40)) continue;
      const k = kind;
      const cx = x + w / 2;
      const cy = y + h * 0.8;
      if (k === 'ferns') for (let i = 0; i < 3; i++) G.tuft(ctx, cx + (i - 1) * 7, cy + (i % 2) * 3, 1.4, PAL.forestDark);
      else if (k === 'leaves') {
        ctx.fillStyle = '#b08a52';
        for (let i = 0; i < 5; i++) {
          ellipse(ctx, cx + ((i * 37) % 20) - 10, cy + ((i * 23) % 10) - 5, 2.4, 1.4);
          ctx.fill();
        }
      } else if (k === 'garden') {
        // P15-03: a town's garden plot: rows of greens in dark earth.
        ctx.fillStyle = PAL.woodShade;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) G.tuft(ctx, x + 8 + i * ((w - 16) / 4), y + 10 + r * ((h - 16) / 2), 1, PAL.forest);
      } else if (k === 'reeds') {
        // P15-02: reeds round a marsh pool.
        ctx.strokeStyle = PAL.forestDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const rx = cx + (i - 1.5) * 5;
          ctx.moveTo(rx, cy + 4);
          ctx.lineTo(rx + (i % 2 ? 2 : -2), cy - 12 - (i % 3) * 3);
        }
        ctx.stroke();
        ctx.fillStyle = PAL.woodShade;
        for (let i = 0; i < 4; i += 2) {
          ellipse(ctx, cx + (i - 1.5) * 5 + (i % 2 ? 2 : -2), cy - 13 - (i % 3) * 3, 1.6, 3.4);
          ctx.fill();
        }
      } else if (k === 'fence') G.fence(ctx, x + 4, y + h * 0.8, x + w - 4, y + h * 0.8, 1);
      else if (k === 'stones') {
        for (let i = 0; i < 3; i++) {
          ellipse(ctx, cx + (i - 1) * 7, cy + (i % 2) * 2, 3, 2);
          G.fillLine(ctx, PAL.rock, 0.8);
        }
      } else for (let i = 0; i < 4; i++) G.tuft(ctx, cx + (i - 1.5) * 8, cy + (i % 2) * 4, 1.2, PAL.grassDark, ['#f2e2a0', '#e9a6a0', '#ffffff', '#c9c2e8'][(i + x) % 4]);
    }
    const { w: WW, h: WH } = CL.camera.worldSize(m);
    const n = Math.round((70 * WW * WH) / (960 * 540));
    for (let i = 0; i < n; i++) {
      const x = (i * 167 + 53) % WW;
      const y = (i * 113 + 39) % WH;
      if (x > v.x - 6 && x < v.x + v.w + 6 && y > v.y - 6 && y < v.y + v.h + 6 && !inWater(gr, x, y)) G.tuft(ctx, x, y, 1, PAL.grassDark);
    }
    // The field's edge, as before, so the bounds read.
    ctx.strokeStyle = 'rgba(58,72,42,0.55)';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, WW - 24, WH - 24);
  }
  /** Is a patch's colour (the maps' own) dirt or sand rather than grass? Redder than green is. */
  function isDirt(c) {
    const n = Number.parseInt(String(c || '').slice(1, 7), 16);
    return Number.isFinite(n) && ((n >> 16) & 255) > ((n >> 8) & 255);
  }
  const inWater = (gr, x, y) =>
    (gr.waters || []).some((w) => x > w.x - 6 && x < w.x + w.w + 6 && y > w.y && y < w.y + w.h) ||
    (gr.stone && x > gr.stone.x && x < gr.stone.x + gr.stone.w && y > gr.stone.y && y < gr.stone.y + gr.stone.h) ||
    (gr.pools || []).some((p) => ((x - p.x) / (p.rx + 6)) ** 2 + ((y - p.y) / (p.ry + 6)) ** 2 < 1) ||
    (gr.sea || []).some((s) => x > s.x - 10 && x < s.x + s.w + 10 && y > s.y - 10 && y < s.y + s.h + 10) ||
    (gr.streams || []).some((s) => CL.arena.lineDist(x, y, s.line) < s.hw + 8);
  /** P15-02: the ground tints of a field from the land. */
  const TINT = { heath: '#b9a86e', rough: '#a39f88', marsh: '#5f8a70' };

  /** A polyline stroked, for a river or a track. */
  function polyline(ctx, line) {
    ctx.beginPath();
    ctx.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length; i++) ctx.lineTo(line[i][0], line[i][1]);
  }
  /** Does a line's box (grown by pad) meet the view? */
  function lineSeen(line, pad, v) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of line) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    return x1 + pad > v.x && x0 - pad < v.x + v.w && y1 + pad > v.y && y0 - pad < v.y + v.h;
  }

  /** P15-02: a track along a road's line: worn earth with two ruts. */
  function roadTrack(ctx, tr, v) {
    if (!lineSeen(tr.line, tr.hw + 10, v)) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.85;
    polyline(ctx, tr.line);
    ctx.strokeStyle = PAL.road;
    ctx.lineWidth = tr.hw * 2;
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = PAL.grassLight;
    ctx.lineWidth = tr.hw * 0.5;
    ctx.stroke();
    ctx.restore();
  }

  /** P15-02: a river along its line, its banks, ripples, and its fords and bridges. */
  function stream(ctx, s, v, t) {
    if (!lineSeen(s.line, s.hw + 20, v)) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    polyline(ctx, s.line);
    ctx.strokeStyle = PAL.bank;
    ctx.lineWidth = s.hw * 2 + 14;
    ctx.stroke();
    ctx.strokeStyle = PAL.water;
    ctx.lineWidth = s.hw * 2;
    ctx.stroke();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = PAL.waterLight;
    ctx.lineWidth = s.hw * 0.5;
    ctx.setLineDash([60, 90]);
    ctx.lineDashOffset = -t * 20;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    for (const c of s.crossings || []) {
      ctx.beginPath();
      ctx.moveTo(c.x1, c.y1);
      ctx.lineTo(c.x2, c.y2);
      if (c.kind === 'bridge') {
        ctx.lineCap = 'butt';
        // P15-03: the deck between the parapets (they stand r − 8 either side of the strip's line).
        ctx.strokeStyle = PAL.woodShade;
        ctx.lineWidth = (c.r - 8) * 2 + 4;
        ctx.stroke();
        ctx.strokeStyle = PAL.wood;
        ctx.lineWidth = (c.r - 8) * 2 - 4;
        ctx.stroke();
        ctx.lineCap = 'round';
      } else {
        // A ford: paler shallows and a line of stepping stones.
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = PAL.waterLight;
        ctx.lineWidth = c.r * 2;
        ctx.stroke();
        ctx.globalAlpha = 1;
        const n = Math.max(3, Math.round(Math.hypot(c.x2 - c.x1, c.y2 - c.y1) / 34));
        for (let i = 1; i < n; i++) {
          ellipse(ctx, c.x1 + ((c.x2 - c.x1) * i) / n, c.y1 + ((c.y2 - c.y1) * i) / n, 7, 5);
          G.fillLine(ctx, PAL.rock, 0.8);
        }
      }
    }
    ctx.restore();
  }

  /** Water (a ford's shallows, a stream): the game's own rectangle, with soft banks and ripples. */
  function water(ctx, w, v, t) {
    const [y0, y1] = [Math.max(w.y, v.y - 20), Math.min(w.y + w.h, v.y + v.h + 20)];
    if (y1 <= y0 || w.x > v.x + v.w || w.x + w.w < v.x) return;
    const wob = (y, k) => Math.sin(y * 0.012 + k) * 4;
    const band = (pad, colour) => {
      ctx.beginPath();
      ctx.moveTo(w.x - pad + wob(y0, 0), y0);
      for (let y = y0; y <= y1; y += 24) ctx.lineTo(w.x - pad + wob(y, 0), y);
      ctx.lineTo(w.x - pad + wob(y1, 0), y1);
      ctx.lineTo(w.x + w.w + pad + wob(y1, 2), y1);
      for (let y = y1; y >= y0; y -= 24) ctx.lineTo(w.x + w.w + pad + wob(y, 2), y);
      ctx.closePath();
      fill(ctx, colour);
    };
    band(7, PAL.bank);
    band(0, PAL.water);
    ctx.strokeStyle = PAL.waterLight;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let y = Math.floor(y0 / 40) * 40; y < y1; y += 40) {
      for (let x = w.x + 14 + ((y / 40) % 2) * 20; x < w.x + w.w - 14; x += 44) {
        const yy = y + ((t * 16) % 40);
        ctx.moveTo(x, yy);
        ctx.quadraticCurveTo(x + 6, yy - 3, x + 12, yy);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Where an obstacle sits in the depth order (as the game's). */
  const baseOf = (o) => (o.shape === 'circle' ? o.y + o.r * 0.5 : o.y + o.h);

  /** An obstacle in the kit: trees, bushes, rocks, walls, crates, the gate, the wagon. */
  function obstacle(ctx, o, t, g) {
    const k = lookName(o);
    const seed = o.seed ?? Math.abs(Math.round(o.x * 7 + o.y * 13)) % 997;
    if (k === 'tree' || k === 'pine' || k === 'birch') {
      // P11-12e: a tree is still (its sway was a hair's breadth): stamped from the bake cache at the
      // canvas's scale, drawn live only where there is no canvas to bake on (Node's tests).
      const sc = (o.r / 20) * 1.2;
      const kind = k === 'tree' ? 'broad' : k;
      const m = ctx.getTransform?.();
      const px = m?.a ? Math.round(Math.hypot(m.a, m.b) * 10) / 10 : 0;
      if (px && root.document) ctx.drawImage(G.cached(`tree:${kind}:${seed}:${sc.toFixed(2)}`, px, 70 * sc, 72 * sc, 35 * sc, 62 * sc, (c) => G.tree(c, 0, 0, sc, seed, kind, 0), BAKE_MAX, 'battle'), o.x - 35 * sc, o.y + o.r * 0.5 - 62 * sc, 70 * sc, 72 * sc);
      else G.tree(ctx, o.x, o.y + o.r * 0.5, sc, seed, kind, 0);
    }
    else if (k === 'bush') G.bush(ctx, o.x, o.y + o.r * 0.5, (o.r / 14) * 1.15, seed);
    else if (k === 'rock') G.rock(ctx, o.x, o.y + o.r * 0.5, (o.r / 15) * 1.1, seed);
    else if (k === 'wall') wallBlock(ctx, o, seed);
    else if (k === 'fence') {
      if (o.w >= o.h) G.fence(ctx, o.x, o.y + o.h, o.x + o.w, o.y + o.h, 1.2);
      else G.fence(ctx, o.x + o.w / 2, o.y, o.x + o.w / 2, o.y + o.h, 1.2);
    }
    else if (k === 'wagon') wagon(ctx, o, g, t);
    else if (o.gate) gate(ctx, o, g);
    else if (BUILT.has(k)) builtPiece(ctx, o, k, seed, t);
    else crates(ctx, o, seed);
  }

  /** P15-03: what people built at a field's edge, a bridge's parapets and the rare finds (P15-04 paints them). */
  const BUILT = new Set(['curtain', 'townwall', 'gatehouse', 'tower', 'house', 'haystack', 'well', 'cart', 'broken_cart', 'statue', 'shrine', 'standing_stone', 'cairn', 'ruin', 'parapet']);
  /** A culture's first roof (as its own town's), for the plain kit's towers. */
  const roofOf = (o) => G.CULTURES[o.culture]?.roofs?.[0] || 'slate';

  /** P15-03's pieces in the plain kit, from the kit's own painters where it has them. */
  function builtPiece(ctx, o, k, seed, t) {
    const foot = o.shape === 'circle' ? o.y + o.r * 0.5 : o.y + o.h;
    if (k === 'curtain' || k === 'townwall') G.cityWall(ctx, o.x, foot, o.x + o.w, 1, k === 'curtain' ? 36 : 26);
    else if (k === 'gatehouse') {
      G.cityWall(ctx, o.x, foot, o.x + o.w, 1, 46);
      ctx.fillStyle = STYLE.outline;
      G.rrect(ctx, o.x + o.w / 2 - 16, foot - 30, 32, 30, 14);
      ctx.fill();
    } else if (k === 'tower') G.tower(ctx, o.x, foot, o.r / 15, 50, 15, roofOf(o), 'flat', t, o.realm ? G.realm(o.realm) : null);
    else if (k === 'house') {
      const spec = G.town?.specOf ? G.town.specOf({ ...o, look: 'house' }, o.seed || 0, { culture: G.CULTURES[o.culture] ? o.culture : 'border' }) : null;
      if (spec && G.building) G.building(ctx, spec, 0, 0);
      else crates(ctx, o, seed);
    } else if (k === 'well') (G.well || G.story?.well)?.(ctx, o.x, o.y + o.r * 0.6, o.r / 15);
    else if (k === 'haystack') {
      G.shadow(ctx, o.x + 3, foot, o.r * 1.1, o.r * 0.4, o.r);
      ellipse(ctx, o.x, o.y - o.r * 0.2, o.r, o.r * 1.05);
      G.fillLine(ctx, PAL.thatch, 1);
      ctx.strokeStyle = PAL.thatchShade;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(o.x + i * o.r * 0.3, o.y - o.r * 0.9);
        ctx.lineTo(o.x + i * o.r * 0.42, o.y + o.r * 0.6);
      }
      ctx.stroke();
    } else if (k === 'cart') G.wagon(ctx, o.x + o.w / 2, foot, 0.8, seed % 2 ? 1 : -1, 0, PAL.cloth);
    else if (k === 'broken_cart') {
      // A cart left on its side: the bed tipped, a wheel off in the grass.
      ctx.save();
      ctx.translate(o.x + o.w / 2, foot);
      ctx.rotate(seed % 2 ? 0.18 : -0.18);
      G.wagon(ctx, 0, 0, 0.75, seed % 2 ? 1 : -1, 0, PAL.woodShade);
      ctx.restore();
      ellipse(ctx, o.x + (seed % 2 ? -6 : o.w + 6), foot - 4, 9, 4);
      G.fillLine(ctx, PAL.wood, 1);
    } else if (k === 'statue') {
      G.shadow(ctx, o.x + 3, foot, o.r, o.r * 0.4, 30);
      G.rrect(ctx, o.x - o.r * 0.8, foot - 14, o.r * 1.6, 14, 2);
      G.fillLine(ctx, PAL.stoneShade, 1);
      G.rrect(ctx, o.x - 6, foot - 40, 12, 28, 5);
      G.fillLine(ctx, PAL.stone, 1);
      ellipse(ctx, o.x, foot - 44, 5.5, 5.5);
      G.fillLine(ctx, PAL.stone, 1);
    } else if (k === 'shrine') {
      G.shadow(ctx, o.x + o.w / 2 + 3, foot, o.w / 2, 5, 30);
      ctx.fillStyle = PAL.stone;
      ctx.fillRect(o.x + 4, foot - 26, o.w - 8, 26);
      G.poly(ctx, [o.x, foot - 24, o.x + o.w / 2, foot - 40, o.x + o.w, foot - 24]);
      G.fillLine(ctx, PAL.slate, 1);
      ctx.fillStyle = STYLE.outline;
      G.rrect(ctx, o.x + o.w / 2 - 5, foot - 18, 10, 12, 4);
      ctx.fill();
    } else if (k === 'standing_stone') {
      G.shadow(ctx, o.x + 3, foot, o.r, o.r * 0.4, 40);
      G.poly(ctx, [o.x - o.r * 0.8, foot, o.x - o.r * 0.6, foot - 42, o.x + o.r * 0.2, foot - 48, o.x + o.r * 0.8, foot - 36, o.x + o.r * 0.7, foot]);
      G.fillLine(ctx, PAL.rock, 1);
    } else if (k === 'cairn') for (const [dx, dy, sc] of [[-6, 0, 0.7], [6, 0, 0.7], [0, -8, 0.6], [0, -15, 0.45]]) G.rock(ctx, o.x + dx, foot + dy, sc, seed + dx);
    else if (k === 'ruin') {
      G.stoneWall(ctx, o.x, foot, o.x + o.w * 0.62, 1.2, seed);
      G.stoneWall(ctx, o.x + o.w * 0.7, foot, o.x + o.w, 0.8, seed + 1);
    } else if (k === 'parapet') {
      G.rrect(ctx, o.x - o.r, o.y - o.r - 3, o.r * 2, o.r * 1.6, 2);
      G.fillLine(ctx, PAL.stoneShade, 0.8);
    }
  }

  /** A stone wall as a block seen from above: a lit top with coursing, a front face, merlons on a big one. */
  function wallBlock(ctx, o, seed) {
    const face = Math.min(12, Math.max(6, o.h * 0.6));
    ctx.fillStyle = STYLE.shadow;
    ctx.fillRect(o.x + 4, o.y + 4, o.w, o.h + 4);
    // A tall curtain wall casts a band of shadow to the lower right, so its height reads from above.
    if (o.h > o.w * 3 && o.w >= 22) ctx.fillRect(o.x + o.w, o.y + 6, 14, o.h);
    G.rrect(ctx, o.x, o.y - face, o.w, o.h + face, 2);
    G.fillLine(ctx, PAL.stoneShade);
    ctx.fillStyle = PAL.stone;
    ctx.fillRect(o.x + 1, o.y - face + 1, o.w - 2, Math.max(2, o.h - 1));
    const r = G.rng(seed);
    ctx.strokeStyle = G.tone(PAL.stoneShade, -0.15);
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (o.w >= o.h) {
      for (let x = o.x + 8; x < o.x + o.w - 4; x += 10 + r() * 8) {
        ctx.moveTo(x, o.y + o.h - face + 2);
        ctx.lineTo(x, o.y + o.h - 2);
      }
    } else {
      for (let y = o.y - face + 10; y < o.y + o.h - 4; y += 12 + r() * 6) {
        ctx.moveTo(o.x + 2, y);
        ctx.lineTo(o.x + o.w - 2, y);
      }
    }
    ctx.stroke();
    if (o.w >= 22 && o.h >= 22) {
      // A curtain wall (the assault's): merlons along its top.
      for (let y = o.y - face + 3; y < o.y + o.h - 8; y += 16) {
        G.rrect(ctx, o.x + 2, y, 7, 9, 1.5);
        G.fillLine(ctx, PAL.stone, STYLE.line * 0.8);
      }
    }
  }

  /** The assault's gate: heavy planks and iron bands across the gap (shut until the ram breaks it). */
  function gate(ctx, o) {
    const face = 12;
    ctx.fillStyle = STYLE.shadow;
    ctx.fillRect(o.x + 4, o.y + 4, o.w, o.h + 4);
    G.rrect(ctx, o.x, o.y - face, o.w, o.h + face, 2);
    G.fillLine(ctx, PAL.woodShade);
    ctx.strokeStyle = PAL.wood;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = o.y - face + 6; y < o.y + o.h; y += 8) {
      ctx.moveTo(o.x + 3, y);
      ctx.lineTo(o.x + o.w - 3, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#5d636b';
    for (const f of [0.25, 0.75]) ctx.fillRect(o.x + 1, o.y - face + (o.h + face) * f - 2, o.w - 2, 4);
  }

  /** Crates and a barrel or two (the courtyard's cover, the keep line). */
  function crates(ctx, o, seed) {
    const n = Math.max(1, Math.round((o.w * o.h) / 900));
    const r = G.rng(seed);
    const s = Math.min(1.6, Math.max(0.9, o.w / 26));
    for (let i = 0; i < n; i++) {
      const x = o.x + o.w * ((i + 0.5) / n) + (r() - 0.5) * 4;
      const y = o.y + o.h - (i % 2) * Math.min(10, o.h * 0.3);
      if (r() < 0.25) G.barrel(ctx, x, y, s);
      else G.crate(ctx, x, y, s, Math.min(22, o.w / n + 4));
    }
  }

  /** The escort's wagon (P7-11): a covered wagon, charred once it burns, with its health while it stands. */
  function wagon(ctx, o, g, t) {
    const w = g?.wagon;
    const burnt = w && !w.alive;
    G.wagon(ctx, o.x + o.w / 2, o.y + o.h, 1.4, 1, 0, burnt ? '#4a4038' : PAL.cloth);
    if (burnt) {
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.3 + i / 3) % 1;
        ctx.globalAlpha = 0.35 * (1 - k);
        ellipse(ctx, o.x + o.w / 2 + Math.sin(k * 4 + i) * 6, o.y - 30 - k * 50, 6 + k * 10, 5 + k * 8);
        fill(ctx, '#6a6460');
      }
      ctx.globalAlpha = 1;
    } else if (w && w.hp < w.maxhp) {
      ctx.fillStyle = 'rgba(39,25,26,0.75)';
      G.rrect(ctx, o.x + o.w / 2 - 20, o.y - 46, 40, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#e3b062';
      G.rrect(ctx, o.x + o.w / 2 - 20, o.y - 46, (40 * w.hp) / w.maxhp, 5, 2);
      ctx.fill();
    }
  }

  /** The assault's ladders against the wall's gaps, and the ram at the gate while it works (ground level). */
  function siegeworks(ctx, g, seen) {
    const wall = g.battleMap?.wall;
    if (!wall) return;
    for (const gap of wall.gaps) {
      if (gap.kind !== 'ladder' || !seen(wall.centre, gap.y, 80)) continue;
      const x0 = wall.x - 14;
      const x1 = wall.x + wall.w + 14;
      for (const dy of [-gap.h * 0.32, gap.h * 0.32]) {
        ctx.strokeStyle = STYLE.outline;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(x0, gap.y + dy);
        ctx.lineTo(x1, gap.y + dy);
        ctx.stroke();
        ctx.strokeStyle = PAL.wood;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      ctx.strokeStyle = PAL.woodShade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = x0 + 5; x < x1; x += 8) {
        ctx.moveTo(x, gap.y - gap.h * 0.32);
        ctx.lineTo(x, gap.y + gap.h * 0.32);
      }
      ctx.stroke();
    }
    const s = g.siege;
    if (s?.ram && !s.gateOpen && !wall.gateOpen) {
      const gp = wall.gaps.find((x) => x.kind === 'gate');
      const x = wall.outside < 0 ? wall.x - 34 : wall.x + wall.w + 34;
      if (gp && seen(x, gp.y, 60)) ram(ctx, x, gp.y + 18, wall.outside < 0 ? 1 : -1);
    }
  }
  function ram(ctx, x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    G.shadow(ctx, 2, 2, 26, 7, 10);
    for (const wx of [-16, 14]) {
      ellipse(ctx, wx, -4, 6, 6);
      G.fillLine(ctx, PAL.woodShade);
    }
    // The shed: a sloped roof of hides over the beam, the iron head toward the gate.
    G.poly(ctx, [-24, -8, -18, -30, 16, -30, 22, -8]);
    G.fillLine(ctx, '#8a6a48');
    ctx.fillStyle = G.tone('#8a6a48', -0.15);
    ctx.fillRect(4, -29, 16, 20);
    G.rrect(ctx, 18, -18, 14, 7, 2);
    G.fillLine(ctx, '#5d636b');
    ctx.restore();
  }

  // ---- Arrows and effects ----

  function arrows(ctx, list, seen) {
    for (const a of list) {
      if (!seen(a.x, a.y, 30)) continue;
      const bolt = a.speed >= 300; // a crossbow's bolt: short and thick
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(Math.atan2(a.dy, a.dx));
      const L = bolt ? 10 : 15;
      ctx.strokeStyle = STYLE.outline;
      ctx.lineWidth = bolt ? 3.2 : 2.6;
      ctx.beginPath();
      ctx.moveTo(-L, 0);
      ctx.lineTo(1, 0);
      ctx.stroke();
      ctx.strokeStyle = PAL.wood;
      ctx.lineWidth = bolt ? 1.8 : 1.3;
      ctx.stroke();
      G.poly(ctx, [1, -2.2, 6, 0, 1, 2.2]);
      fill(ctx, PAL.steel);
      G.poly(ctx, [-L, 0, -L - 3, -3, -L + 3, 0, -L - 3, 3]);
      fill(ctx, a.team === 'ally' ? '#e9e1cc' : '#b0453a');
      ctx.restore();
    }
  }

  /**
   * The game's effects, restrained: a burst for a hit, a pale arc for a block, a puff for an arrow in the
   * ground, the rally's and a brace's ring. Reduced effects and big battles keep the rally and (P11-09)
   * the hero's own fight's cues: a miss, a block, a broken guard, a stagger, within reach of the hero.
   */
  /** P11-09: the cues the hero always sees, near the hero (px): their own fight's. */
  const ESSENTIAL = new Set(['whiff', 'miss', 'block', 'break', 'stagger']);
  const ESSENTIAL_NEAR = 90;
  function effects(ctx, list, seen, only) {
    for (const e of list) {
      if (!seen(e.x, e.y, 60)) continue;
      if (only && !only(e)) continue;
      const life = e.life || { hit: 0.35, rally: 0.6, whiff: 0.3, miss: 0.35, break: 0.45, stagger: 0.35 }[e.kind] || 0.2;
      const k = 1 - Math.max(0, e.t) / life;
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.kind === 'hit') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          ctx.moveTo(Math.cos(a) * (3 + k * 3), Math.sin(a) * (3 + k * 3));
          ctx.lineTo(Math.cos(a) * (7 + k * 6), Math.sin(a) * (7 + k * 6));
        }
        ctx.stroke();
      } else if (e.kind === 'block') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#e4eef6';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 9 + k * 5, -2.2, -0.9);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ellipse(ctx, 0, -9 - k * 5, 2.2, 2.2);
        ctx.fill();
      } else if (e.kind === 'whiff') {
        // P11-05: a small dust arc where the swing cut empty air.
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.strokeStyle = '#e8dcc0';
        ctx.lineWidth = 2;
        const f = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[e.face] ?? 0;
        ctx.beginPath();
        ctx.arc(0, 0, 14 + k * 6, f - 0.7, f + 0.7);
        ctx.stroke();
      } else if (e.kind === 'miss') {
        // P12-13: a blow that went past its foe: two pale streaks sliding by beside them (not a block's arc).
        ctx.globalAlpha = 0.7 * (1 - k);
        ctx.strokeStyle = '#f2ead6';
        ctx.lineWidth = 1.6;
        const f = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[e.face] ?? 0;
        const [cx, cy] = [Math.cos(f), Math.sin(f)];
        ctx.beginPath();
        for (const side of [-1, 1]) {
          const ox = -cy * side * 7;
          const oy = cx * side * 7;
          ctx.moveTo(ox + cx * (k * 10 - 6), oy + cy * (k * 10 - 6));
          ctx.lineTo(ox + cx * (k * 10 + 4), oy + cy * (k * 10 + 4));
        }
        ctx.stroke();
      } else if (e.kind === 'break') {
        // A broken guard: the shield's arc split, two shards falling.
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#e4eef6';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-2 - k * 4, k * 6, 10, -2.4, -1.65);
        ctx.moveTo(2 + k * 4, k * 6);
        ctx.arc(2 + k * 4, k * 6, 10, -1.45, -0.7);
        ctx.stroke();
      } else if (e.kind === 'stagger') {
        // A stagger: three short marks wheeling over the head.
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = '#efe4c4';
        for (let i = 0; i < 3; i++) {
          const a = k * 4 + (i * Math.PI * 2) / 3;
          ellipse(ctx, Math.cos(a) * 7, Math.sin(a) * 2.5, 1.6, 1.6);
          ctx.fill();
        }
      } else if (e.kind === 'thunk') {
        ctx.globalAlpha = 0.5 * (1 - k);
        ellipse(ctx, 0, 0, 4 + k * 6, 2 + k * 3);
        fill(ctx, '#e8dcc0');
      } else {
        ctx.globalAlpha = 0.65 * (1 - k);
        ctx.strokeStyle = e.kind === 'rally' ? PAL.gold : '#f6daa6';
        ctx.lineWidth = 2.6;
        const r = (e.size || 22) * (0.4 + k * 0.6);
        ellipse(ctx, 0, 20, r, r * 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * P11-07: while the hero draws, a ring round them filling with the draw (gold at full), and a ring
   * of four marks under the target the shot would go to: shapes, not colours.
   */
  function aimRings(ctx, g) {
    const h = g.hero;
    const r = h?.ranged;
    if (!r || !h.alive) return;
    const k = r.crossbow && h.loaded ? 1 : Math.min(1, (h.drawT || 0) / (r.draw || 1));
    if (k > 0) {
      ctx.save();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(30,22,14,0.55)';
      ctx.beginPath();
      ctx.arc(h.x, h.y + 5, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = k >= 1 ? PAL.gold : '#efe4c4';
      ctx.stroke();
      ctx.restore();
    }
    aimArea(ctx, g);
    const v = g.aimTarget;
    if (v?.alive) {
      ctx.save();
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        ctx.beginPath();
        ctx.arc(v.x, v.y + 5, 13, a, a + 0.75);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * P12-15: where the shot may fly, while drawing: a narrow ellipse across the line of the shot at the aim
   * point, as wide as the spread allows either side (js/combat.js aimArea), with a tick at its middle. A
   * dark outline under a pale one and a faint fill: readable on grass, road and snow, never colour alone.
   */
  function aimArea(ctx, g) {
    const a = g.aimArea;
    if (!a) return;
    const ang = Math.atan2(a.y - a.fy, a.x - a.fx);
    const depth = Math.min(a.half, 4 + a.half * 0.25);
    const z = CL.camera.drawnZoom(g);
    ctx.save();
    ctx.translate(a.x, a.y + 5);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, depth, a.half, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,243,214,0.14)';
    ctx.fill();
    ctx.lineWidth = 3 / z;
    ctx.strokeStyle = 'rgba(30,22,14,0.55)';
    ctx.stroke();
    ctx.lineWidth = 1.4 / z;
    ctx.strokeStyle = '#fff3d6';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-depth * 0.6, 0);
    ctx.lineTo(depth * 0.6, 0);
    ctx.stroke();
    ctx.restore();
  }

  /** P17-37: where a tap in the drill sends you, on the ground. */
  function walkRing(ctx, w) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + 5, 11, 4.6, 0, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(30,22,14,0.55)';
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff3d6';
    ctx.stroke();
    ctx.restore();
  }

  /** P11-05: the enemy the hero is facing and close to (for the glint). */
  function heroFoe(g) {
    const h = g.hero;
    if (!h?.alive) return null;
    let best = null;
    let bd = 110;
    for (const e of g.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < bd && CL.units.inArc(h, e, CL.units.ARC.block)) [best, bd] = [e, d];
    }
    return best;
  }

  // ---- The whole field, from js/render.js ----

  /** A straw target on a wooden stand, used by range and course drills. */
  function drillTarget(ctx, u) {
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.lineWidth = 3;
    ctx.strokeStyle = PAL.woodShade;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(0, -27);
    ctx.lineTo(8, 1);
    if (u.drillTarget === 'course') {
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -34);
    }
    ctx.stroke();
    const height = u.drillTarget === 'course' ? -29 : -19;
    for (const [radius, colour] of [[12, '#5e4028'], [10, '#caa66a'], [7, '#9e4e44'], [4, '#e7c785']]) {
      ellipse(ctx, 0, height, radius, radius);
      fill(ctx, colour);
    }
    ctx.restore();
  }

  /**
   * Draw the battle in world pixels (the caller has set the camera transform). `k` is device pixels per
   * world pixel (the canvas's backing scale × zoom), for the baked frames.
   */
  function draw(ctx, g, v, k) {
    const B = state(g);
    B.art = G.art.style().figures === 'painted' ? 'v02' : null; // P14-03 (D-P14b): by the device's Settings → Art
    const t = performance.now() / 1000;
    const reduced = Boolean(CL.settings?.get('reducedEffects'));
    const busy = Boolean(CL.render?.busyBattle?.());
    const seen = (x, y, mg) => x > v.x - mg && x < v.x + v.w + mg && y > v.y - mg && y < v.y + v.h + mg;
    const chars = [...g.allies, ...g.enemies];
    if (g.hero) chars.push(g.hero);
    track(B, chars, reduced, busy);
    B.heroFoe = heroFoe(g);
    const P = CL.perf; // P16-00: stage marks for Debug → Performance (nothing while no test runs)
    P?.begin('ground');
    ground(ctx, g.battleMap, v, t, k);
    P?.end('ground');
    P?.begin('scenery');
    siegeworks(ctx, g, seen);
    for (const p of B.dust) {
      ctx.globalAlpha = 0.35 * (1 - p.t / 0.7);
      ellipse(ctx, p.x - p.t * 6, p.y - p.t * 9, 4 + p.t * 9, 2.5 + p.t * 4);
      fill(ctx, '#e8dcc0');
    }
    ctx.globalAlpha = 1;
    P?.end('scenery');
    if (g.drill?.walkTo) walkRing(ctx, g.drill.walkTo);
    P?.begin('fallen');
    const bodies = chars.filter((u) => !u.alive && !u.drillTarget && u.ground && seen(u.x, u.y, 60)).sort((a, b) => a.y - b.y);
    for (const u of bodies) {
      const a = CL.render.bodyAlpha(u);
      if (a > 0) fallen(ctx, u, a, k);
    }
    P?.end('fallen');
    const scene = [];
    for (const u of chars) if (u.alive && seen(u.x, u.y, 80)) scene.push([u.y, u]);
    for (const o of g.battleMap?.obstacles || []) if (seen(o.x + (o.w || 0) / 2, o.y + (o.h || 0) / 2, 120 + Math.max(o.w || 0, o.h || 0))) scene.push([baseOf(o), o]);
    scene.sort((p, q) => p[0] - q[0]);
    if (P?.on) {
      let n = 0;
      for (const [, x] of scene) if (x.team) n++;
      P.gauge('visible', n);
      P.gauge('live', chars.reduce((m, u) => m + (u.alive ? 1 : 0), 0));
    }
    const townLook = Boolean(G.field?.ours(g.battleMap)); // P15-04: the field's pieces in the town look
    if (g.roof) G.field?.roof(ctx, g, true); // P17-17
    for (const [, x] of scene) {
      if (x.drillTarget) drillTarget(ctx, x);
      else if (x.team) unit(ctx, x, t, k, reduced);
      else {
        P?.begin('scenery');
        if (!(townLook && G.field.obstacle(ctx, x, t, g, k))) obstacle(ctx, x, t, g);
        P?.end('scenery');
      }
    }
    if (g.roof) G.field?.roof(ctx, g, false);
    P?.begin('effects');
    aimRings(ctx, g);
    flags(ctx, g, seen); // P11-13: the divisions' flags: each order's state, frayed when broken
    arrows(ctx, g.arrows, seen);
    const h = g.hero;
    const mine = (e) => e.kind === 'rally' || (ESSENTIAL.has(e.kind) && h && Math.hypot(e.x - h.x, e.y - h.y) < ESSENTIAL_NEAR);
    effects(ctx, g.effects, seen, reduced || busy ? mine : null);
    P?.end('effects');
  }

  /** The small painted field for the minimap, the overview and the Prepare screen (cached per map). */
  /** P15-03: the built pieces that read as stone from above. */
  const STONE = new Set(['curtain', 'townwall', 'gatehouse', 'tower', 'statue', 'shrine', 'standing_stone', 'cairn', 'ruin', 'parapet', 'well']);
  const minis = new WeakMap();
  const townMinis = new WeakMap();
  /** P15-05: the small map's colours for a field in the town look (js/art/field.js's family). */
  function miniPal() {
    const W = G.story?.WEATHERED || {};
    return { ...PAL, grass: W.meadow || PAL.grass, grassLight: W.meadowLight || PAL.grassLight, road: W.road || PAL.road, water: '#5a777b', waterLight: '#86a0a0', rise: '#a3a476', forestDark: '#48522f', forestLight: '#858a55', rock: W.stone || PAL.rock, stoneShade: W.stoneShade || PAL.stoneShade, wood: W.wood || PAL.wood, woodShade: W.woodShade || PAL.woodShade, terracotta: '#955d43', thatch: '#a48a54' };
  }
  function miniature(m) {
    // P15-05: Prepare's small map shows the real field: a field from the land in Weathered in its colours.
    const town = Boolean(G.field?.ours(m));
    const store = town ? townMinis : minis;
    let img = store.get(m);
    if (img) return img;
    const P = town ? miniPal() : { ...PAL, rise: '#b1cb8b' };
    const { w, h } = CL.camera.worldSize(m);
    const k = 0.125;
    img = root.document.createElement('canvas');
    img.width = Math.ceil(w * k);
    img.height = Math.ceil(h * k);
    const c = img.getContext('2d');
    c.scale(k, k);
    const v = { x: 0, y: 0, w, h };
    const gr = m.ground || {};
    c.fillStyle = P.grass;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.45;
    for (const p of gr.patch ? [gr.patch, ...(gr.patches || [])] : gr.patches || []) {
      ellipse(c, p.x, p.y, p.rx, p.ry);
      fill(c, isDirt(p.color) ? P.road : P.grassLight);
    }
    c.globalAlpha = 1;
    for (const r of gr.rises || []) {
      ellipse(c, r.x, r.y, r.rx, r.ry);
      fill(c, P.rise);
    }
    for (const wt of gr.waters || []) {
      c.fillStyle = P.water;
      c.fillRect(wt.x, wt.y, wt.w, wt.h);
    }
    // P15-02: a field from the land's tracks, pools, river and sea.
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const tr of gr.tracks || []) {
      polyline(c, tr.line);
      c.strokeStyle = P.road;
      c.lineWidth = tr.hw * 2;
      c.stroke();
    }
    for (const p of gr.pools || []) {
      ellipse(c, p.x, p.y, p.rx, p.ry);
      fill(c, P.water);
    }
    for (const s of gr.streams || []) {
      polyline(c, s.line);
      c.strokeStyle = P.water;
      c.lineWidth = s.hw * 2;
      c.stroke();
      for (const x of s.crossings || []) {
        c.beginPath();
        c.moveTo(x.x1, x.y1);
        c.lineTo(x.x2, x.y2);
        c.strokeStyle = x.kind === 'bridge' ? P.wood : P.waterLight;
        c.lineWidth = x.r * 1.3;
        c.stroke();
      }
    }
    for (const s of gr.sea || []) {
      c.fillStyle = P.water;
      c.fillRect(s.x, s.y, s.w, s.h);
    }
    if (gr.stone) {
      c.fillStyle = P.cobble;
      c.fillRect(gr.stone.x, gr.stone.y, gr.stone.w, gr.stone.h);
    }
    for (const o of m.obstacles) {
      const kind = lookName(o);
      if (o.shape === 'rect') {
        c.fillStyle = kind === 'wall' || STONE.has(kind) ? P.stoneShade : kind === 'house' ? P.terracotta : P.woodShade;
        c.fillRect(o.x, o.y, o.w, o.h);
      } else {
        c.fillStyle = kind === 'rock' || STONE.has(kind) ? P.rock : kind === 'haystack' ? P.thatch : kind === 'bush' ? P.forestLight : P.forestDark;
        ellipse(c, o.x, o.y, o.r * 1.6, o.r * 1.6);
        c.fill();
      }
    }
    void v;
    store.set(m, img);
    return img;
  }

  G.battle = { flag, flags, poseOf: (u) => poseOf(u, battle?.track.get(u), 0, false), FIG, water, draw, unit, fallen, ground, obstacle, arrows, effects, miniature, lookOf: (u) => lookOf(state(CL.game), u), lookCount: () => (battle && battle.g === CL.game ? battle.lookCount || 0 : 0), sides, baseOf, lookName };
})(typeof window !== 'undefined' ? window : globalThis);
