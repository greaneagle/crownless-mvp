/* Crownless canvas rendering and battle HUD text. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const { H } = CL;
  let { W } = CL; // P17-23: as wide as the screen shows (CL.view), set by fit
  // W-01: every canvas font comes from the player's text size (CL.settings.font); `fixed` is only for
  // letters that are part of an icon's art (the emblem on a flag or a party marker).
  const font = (px, opts) => CL.settings?.font(px, opts) ?? `bold ${px}px serif`;
  const ts = () => CL.settings?.textScale() ?? 1;
  /** The top-left HUD's short form, at the Larger text size. */
  const compactHud = () => ts() >= 1.3;

  let ctx = null;


  let backing = 1; // canvas pixels per game pixel (P10-G1: from the Sharpness setting and the screen)

  function init(canvas) {
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    fit();
    root.addEventListener?.('resize', () => fit());
  }

  /**
   * P10-G1 (D-P10k): the canvas at the screen's real pixels, so the art drawn in code is crisp. The game
   * still works in 960×540 units: every frame starts from this scale, and input maps taps through the
   * canvas's on-screen size, so no rule or coordinate changes. The Sharpness setting caps the pixels per
   * CSS pixel (Sharp 3, Balanced 2); never fewer than the classic 960×540, which Fast keeps, scaled up
   * pixel by pixel as before. Called at start, on a resize and when the setting changes.
   * @returns {number} the backing scale
   */
  function fit() {
    if (!ctx) return backing;
    W = CL.wide.fitStage();
    const cap = CL.settings?.SHARPNESS?.[CL.settings.get('sharpness')] ?? 2;
    const css = ctx.canvas.getBoundingClientRect?.().width || W;
    // P17-23: a wider picture keeps the pixels of a one-screen one, so it is no slower to draw; Sharp gives them all.
    const same = cap < 3 ? Math.sqrt(CL.W / W) : 1;
    const k = cap ? Math.max(1, Math.round(((css * Math.min(root.devicePixelRatio || 1, cap) * same) / W) * 100) / 100) : 1;
    ctx.canvas.style.imageRendering = cap ? 'auto' : 'pixelated';
    if (k !== backing || ctx.canvas.width !== Math.round(W * k)) setBackingScale(k);
    return backing;
  }

  /** Set the backing scale directly (fit() chooses it; tests and the benchmark may set it). */
  function setBackingScale(k) {
    backing = k;
    ctx.canvas.width = Math.round(W * k);
    ctx.canvas.height = Math.round(H * k);
    ctx.imageSmoothingEnabled = false; // a resize resets the context
    return backing;
  }


  /** Battle ground for the current map: base colour, tiled texture, patches, decor (no collision). */
  /**
   * The battle ground, in world pixels (drawn through the camera). A one-screen map draws exactly as
   * before; a larger arena (PROTO-A) draws only the part in view.
   */
  /**
   * P9-B1: in a big battle (more than `from` at once) the drawing is thinned, as the Reduced effects
   * setting does: no hit rings, health bars only on the badly hurt, and the fallen fade from the field
   * after `bodyLasts` seconds (the hero and the companions never fade).
   */
  const BUSY = { from: 80, bodyLasts: 20, bodyFade: 3, hurt: 0.5 };
  const busyBattle = () => (CL.combat?.BATTLE.activeCap ?? 0) > BUSY.from;
  /** How visible a fallen body is now: 0.5 once settled, fading after a while in a big battle. @param {Unit} u */
  function bodyAlpha(u) {
    const age = CL.game.t - u.downAt;
    if (age < 0.25) return 0.9 - age * 1.6;
    if (!busyBattle() || u.role === 'hero' || u.companion) return 0.5;
    return 0.5 * Math.max(0, Math.min(1, (BUSY.bodyLasts + BUSY.bodyFade - age) / BUSY.bodyFade));
  }

  function updateHud() {
    const g = CL.game;
    const $ = CL.ui.$;
    const maxHp = g.hero.maxhp;
    // P11-07: the quiver's count beside the health, while a bow or crossbow is in hand.
    const shots = g.loadout?.ammo?.[g.loadout.which];
    const quiver = shots != null && g.hero.ranged ? ` · ${g.hero.ranged.crossbow ? 'Bolts' : 'Arrows'} ${shots}` : '';
    $('#hptext').textContent = `Hero HP: ${Math.max(0, Math.ceil(g.hero.hp))} / ${maxHp}${quiver}`;
    $('#hpfill').style.width = `${(g.hero.hp / maxHp) * 100}%`;
    const [allies, enemies] = [g.allies.filter((x) => x.alive).length, g.enemies.filter((x) => x.alive).length];
    const reserves = g.allyReserve?.length || g.enemyReserve?.length ? [g.allyReserve?.length || 0, g.enemyReserve?.length || 0] : null;
    // At the largest text size the line is shortened rather than crowding the field (W-01); numbers stay whole.
    $('#hudClock').classList.add('hidden'); // the map's clock (P12-06), not in battle
    $('#summaryText').textContent = compactHud()
      ? `${allies} v ${enemies} · Wave ${g.wave}/${g.totalWaves}${reserves ? ` · Res ${reserves[0]}/${reserves[1]}` : ''}`
      : `Allies ${allies} · Enemies ${enemies} · Wave ${g.wave}/${g.totalWaves}${reserves ? ` · Reserves ${reserves[0]}/${reserves[1]}` : ''}`;
    if (g.drill) $('#summaryText').textContent = `The drill · ${Math.min(g.drill.i + 1, g.drill.tasks.length)} of ${g.drill.tasks.length}`; // P17-08
    contestHud(g, $);
    // P7-11: the escort's wagon, while there is one.
    if (g.wagon) $('#summaryText').textContent += g.wagon.alive ? ` · Wagon ${Math.round((100 * g.wagon.hp) / g.wagon.maxhp)}%` : ' · Wagon lost';
    if (g.siege) $('#summaryText').textContent += CL.assault.status(g); // P17-18: the gate, or the courtyard
    // W-03: the zoom button shows the current zoom.
    const z = `${Math.round(CL.camera.zoomOf(g) * 100) / 100}×`;
    if ($('#zoomBtn').textContent !== z) $('#zoomBtn').textContent = z;
  }

  let timed = false; // the bar shows a contest's time
  /** P17-26: an archery contest says the score, the arrows and the time left; the bar is the time. */
  function contestHud(g, $) {
    const k = g.contest;
    if (timed !== Boolean(k)) {
      timed = Boolean(k);
      $('#hpbar').classList.toggle('time', timed);
    }
    if (!k) return;
    const arrows = g.loadout?.ammo?.[g.loadout.which];
    const left = Math.max(0, Math.ceil(k.until));
    $('#hptext').textContent = `Your score: ${k.score} · to beat: ${k.against}`;
    $('#hpfill').style.width = `${Math.max(0, Math.min(1, k.until / (g.encounterDef?.contest?.seconds || k.until || 1))) * 100}%`;
    $('#summaryText').textContent = `${arrows != null ? `${g.hero.ranged?.crossbow ? 'Bolts' : 'Arrows'} ${arrows} · ` : ''}${left} s left`;
  }

  // ---- Walkable towns (P10-03: every capital and free city) ----

  const TALK_VERB = { trade: 'Trade', recruit: 'Hire troops', tavern: 'Inn', talk: 'Talk', leave: 'Leave town', volunteer: 'Enlist' };

  /**
   * A town's streets (P10-G3), drawn by the art kit (js/art/town.js): its buildings, people and light.
   * The hero's label and the map HUD as before.
   */
  function drawTown() {
    const g = CL.game;
    ctx.imageSmoothingEnabled = true;
    const v = CL.town.view(); // P17-23: the street fills a wide phone, and follows the hero up and down
    ctx.save();
    ctx.scale(v.k, v.k);
    ctx.translate(0, -Math.round(v.y * v.k * backing) / (v.k * backing));
    CL.gfx.town.draw(ctx, g.town, { font, verbs: TALK_VERB, k: backing * v.k, canBlock: CL.character?.heroCombat?.(CL.campaign, CL.campaign?.equipment)?.canBlock ?? true });
    ctx.imageSmoothingEnabled = false;
    // P13-01: the story guide's person in the streets: a gold ring at their feet (P17-05: or at the gate, the way to its place).
    const at = CL.town.pointAt(CL.ui.lookedFor?.() || CL.story.guide(CL.campaign)?.point);
    if (at) guideRing(at.x, at.y + 2, at.npc ? 18 : 26);
    ctx.restore();
    updateMapHud();
  }

  // ---- Strategic map ----



  // On the world map, labels are queued while icons are drawn and placed last, most important first,
  // so names don't pile on top of each other (see placeLabels). Null outside the world map.
  let mapLabels = null;
  const LABEL_PRIORITY = { quest: 0, settlement: 1, company: 1.5, site: 2, hostile: 3, party: 4 };

  /** Draw a label now, or (on the world map) queue it with its icon's position and priority. */
  function label(text, x, y, color = '#f8ecd0', place = null) {
    if (mapLabels && place) {
      mapLabels.push({ text, x, y, color, ...place });
      return;
    }
    drawLabel(text, x, y, color);
  }

  /** P12-04: where a name sits under (and over) a miniature drawn at scale `m`: with it, but never on it. */
  const below = (d, m) => Math.max(16, d * m);
  const above = (m) => Math.max(0, 20 * (m - 1));

  function drawLabel(text, x, y, color) {
    ctx.font = font(14); // stays legible when the canvas is scaled down on phones
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1b2417';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.textAlign = 'left';
  }

  /** P12-04: a kind's miniature scale at the camera's zoom (the art's world scale, js/art/worldmap.js). */
  const mini = (kind) => CL.gfx.worldmap.scaleOf(kind, CL.mapView.state.zoom);

  /** Settlement icon: shape by type, faction colour plus a letter emblem (not colour alone). */
  function drawSettlement(s, here) {
    const m = mini(s.type);
    if (!CL.mapView.inView(s.mapX, s.mapY, 60 * Math.max(1, m))) return; // culled: off the screen (W-02)
    const [x, y] = CL.mapView.toScreen(s.mapX, s.mapY);
    const holder = CL.realm.owner(s.id);
    ctx.save();
    // P8-06a: a fort under siege: the besiegers' camp round it (P10-G4: tents, a ram, ladders), and the words.
    const siege = CL.sieges?.at(CL.campaign, s.id);
    if (siege?.phase === 'encircled') {
      ctx.font = font(10);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb3a1';
      ctx.fillText('under siege', x, y + Math.max(20, 34 * m)); // below the fort: its name is above it
      ctx.textAlign = 'left';
    }
    // P10-G4: the settlement's miniature (by type and culture), its holder's banner, an occupier's pennant.
    // The banner is the realm it belongs to; a pennant beside it shows who holds the gates, when another does.
    const sovereign = CL.realm.sovereignOf?.(s.id, CL.campaign) || holder;
    CL.gfx.worldmap.settlement(ctx, x, y, s, backing, { holder: sovereign, controller: holder, t: performance.now() / 1000, siege: siege?.phase === 'encircled' ? siege.realm || true : null, scale: m });
    if (here) {
      ctx.strokeStyle = '#ffe7a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 19, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // Far out, only towns and capitals keep their names (W-02; from "fit" on today's map, all do).
    const marked = storyMarks.some((k) => k.id === s.id); // P13-01: a story mark: its name first, in gold
    if (marked || s.type === 'town' || s.capital || CL.mapView.showMinorLabels()) label(s.name, x, y + below(24, m), marked ? '#ffd34d' : undefined, { prio: marked ? LABEL_PRIORITY.quest : LABEL_PRIORITY.settlement, iy: y - (marked ? Math.max(18, above(m)) : above(m)), goal: marked });
  }

  /** P13-01: the guide's ring, pulsing (a still ring with reduced effects). */
  function guideRing(x, y, r) {
    const still = CL.settings?.get('reducedEffects');
    ctx.save();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + (still ? 0 : Math.sin(performance.now() / 250) * 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** The story's marks this frame (P13-01): settlements, sites and the hideout, from the current stages. */
  let storyMarks = [];

  /**
   * P13-01, P17-03: a marked place on the map: one mark, one size at every zoom, over the names: the gold ring,
   * a pointer above it, and for a point with no icon (the hideout) a dot. Its name is queued with the others.
   */
  function drawStoryMark(k) {
    if (!CL.mapView.inView(k.x, k.y, 60)) return;
    const [x, y] = CL.mapView.toScreen(k.x, k.y);
    guideRing(x, y - 2, 19);
    ctx.save();
    ctx.fillStyle = '#ffd34d';
    ctx.strokeStyle = '#1b1208';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 38);
    ctx.lineTo(x + 8, y - 38);
    ctx.lineTo(x, y - 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (k.id === 'hideout') {
      ctx.save();
      ctx.fillStyle = '#ffd34d';
      ctx.strokeStyle = '#1b1208';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  /** Where a mark is drawn, for the names to keep off. */
  const markBox = (k) => {
    const [x, y] = CL.mapView.toScreen(k.x, k.y);
    return { x: x - 21, y: y - 38, w: 42, h: 57 };
  };

  function drawSite(st) {
    const m = mini('site');
    if (!CL.mapView.inView(st.mapX, st.mapY, 60 * Math.max(1, m))) return;
    const [x, y] = CL.mapView.toScreen(st.mapX, st.mapY);
    const active = CL.world.siteActive(st.id);
    CL.gfx.worldmap.site(ctx, x, y, active, backing, performance.now() / 1000, m); // P10-G4: a camp, a fire while it is active
    if (CL.mapView.showMinorLabels()) label(active ? st.name : `${st.name} (cleared)`, x, y + below(22, m), active ? '#ffb3a1' : '#c9bda8', { prio: LABEL_PRIORITY.site, iy: y - above(m) });
  }

  /** A world party: banner in its faction colour, a shape by kind, and its size (P9-05: an army's, on its commander's banner). */
  function drawParty(p, army = null) {
    const t = CL.content.get('party_templates', p.template);
    const { x, y, crowded } = CL.world.partyDrawPos(p); // beside a landmark, not on its name
    const m = mini('party');
    const edge = 60 * Math.max(1, m);
    if (x < -edge || x > W + edge || y < -edge || y > H + edge) return; // culled: off the screen (W-02)
    if (((p.contractId && !p.ambush) || p.questTag) && !storyMarks.some((k) => Math.hypot(k.x - p.x, k.y - p.y) < 0.5)) { // P17-03: one mark where the story's own is
      // Contract or quest target (or the caravan you escort): pulsing gold ring.
      const pulse = 17 + Math.sin(performance.now() / 250) * 2;
      ctx.save();
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 2, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const n = army ? CL.armies.soldiers(CL.campaign, army) : CL.parties.troopCount(p);
    const hostile = CL.parties.hostileTo(CL.campaign, t);
    ctx.save();
    // P10-G4: the party as a miniature: its figures and banner by kind, a ring by stance.
    const friendly = !hostile && (t.kind === 'detachment' || CL.realm.faction(t.faction)?.id === (CL.allegiance?.sworn?.(CL.campaign) || CL.allegiance?.serves?.(CL.campaign)));
    const arms = p.lordId ? CL.gfx.ui.houseArms(CL.campaign, CL.houses?.houseOf(CL.campaign, p.lordId)) : null; // P10-G5: a lord's house
    CL.gfx.worldmap.party(ctx, x, y, p, { kind: t.kind, realm: t.kind === 'bandit' ? 'reavers' : t.faction, template: t, hostile, friendly, army: Boolean(army), arms, scale: m }, backing, performance.now() / 1000);
    if (p.chasing === 'player') {
      ctx.fillStyle = '#ffd34d';
      ctx.font = font(16);
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - Math.max(12, 16 * m));
      ctx.textAlign = 'left';
    }
    if (crowded) countBadge(x, y, n, hostile, m);
    ctx.restore();
    if (!crowded && !CL.mapView.showMinorLabels()) countBadge(x, y, n, hostile, m);
    else if (!crowded) {
      const marked = (p.contractId && !p.ambush) || p.questTag || p.escortTo;
      const own = t.kind === 'detachment' ? CL.detachments.find(CL.campaign, p.detachment) : null;
      const name = army ? `${CL.realm.faction(army.realm)?.short || 'An'} army` : own ? `${own.captainName}${own.status === 'returning' ? ' (coming back)' : ''}` : p.lordId ? CL.realm.titled(p.lordId, CL.campaign) : p.escortTo ? 'Escort' : p.contractId && !p.ambush ? 'The band you were hired to find:' : p.questTag ? questName(p, t) : t.kind === 'bandit' ? 'Reavers' : t.kind === 'patrol' ? 'Patrol' : 'Caravan';
      const prio = marked ? LABEL_PRIORITY.quest : hostile ? LABEL_PRIORITY.hostile : LABEL_PRIORITY.party;
      // If there is no room for its name, the party keeps its size as a badge on the icon.
      label(`${name} ${n}`, x, y + below(20, m), marked ? '#ffd34d' : hostile ? '#ffb3a1' : '#e8f0ff', { prio, iy: y - above(m), fallback: () => countBadge(x, y, n, hostile, m) });
    }
  }

  /** A party's troop count on its icon (when it is crowded or its name has no room): screen-sized, on the miniature. */
  function countBadge(x, y, n, hostile, m = 1) {
    const bx = x + Math.max(7, 11 * m);
    const by = y + 4 * m;
    ctx.save();
    const S = CL.gfx.sides; // P17-24: a foe's count on a diamond
    ctx.fillStyle = S.colours().badge[hostile ? 'foe' : 'other'];
    S.path(ctx, hostile ? 'foe' : 'friend', bx, by, 7 * ts());
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = font(9, { family: CL.settings.FACES.reading }); // a count is information: it grows with the text
    ctx.textAlign = 'center';
    ctx.fillText(String(n), bx, by + 3 * ts());
    ctx.restore();
  }

  /**
   * Place the queued map labels, most important first: each tries below its icon, then above, right
   * and left, avoiding labels already placed and `blockers` (the hero). Quest marks, settlements and
   * sites always get their name (in the least crowded spot); ordinary parties without room fall back
   * to a count badge.
   */
  function placeLabels(blockers) {
    const queue = mapLabels;
    mapLabels = null;
    ctx.font = font(14);
    const k = ts();
    const placed = [...blockers];
    const overlap = (b) => placed.reduce((n, o) => n + (b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h ? 1 : 0), 0);
    queue.sort((a, b) => a.prio - b.prio);
    for (const l of queue) {
      const w = ctx.measureText(l.text).width + 6;
      const above = [l.x, l.iy - 20 * k];
      const right = [l.x + w / 2 + 14, l.iy + 5];
      const left = [l.x - w / 2 - 14, l.iy + 5];
      // P17-26: your company's name makes way for a place's: to its left first (the company stands left of a place).
      const spots = (l.aside ? [[l.x, l.y], [left[0], (l.iy + l.y) / 2], above, [l.x, l.y + 17 * k], right] : [[l.x, l.y], above, right, left]).map(([cx, cy]) => ({ cx, cy, box: { x: cx - w / 2, y: cy - 13 * k, w, h: 17 * k } }));
      // P17-03: the goal's own name keeps out from under the HUD's panels too, where it can.
      const hidden = (b) => (l.goal ? CL.mapView.covered(b) : false);
      const inside = spots.filter((s) => !hidden(s.box) && s.box.x >= 0 && s.box.x + s.box.w <= W && s.box.y >= 0 && s.box.y + s.box.h <= H);
      let spot = inside.find((s) => !overlap(s.box));
      if (!spot) {
        if (l.fallback) {
          l.fallback();
          continue;
        }
        spot = (inside.length ? inside : spots).reduce((a, b) => (overlap(b.box) < overlap(a.box) ? b : a));
      }
      placed.push(spot.box);
      drawLabel(l.text, spot.cx, spot.cy, l.color);
    }
  }

  // ---- The terrain layer (W-02): the static ground drawn once per zoom step, then copied each frame ----

  // One per zoom step (a pinch crosses steps back and forth). P16-01: counted with the other pictures (js/art/kit.js).
  const terrainLayers = () => CL.gfx.pool('map-layers');
  let terrainLayersOf = null; // the map they were drawn for
  let terrainLayersIn = null; // and the look (P14-11: 'weathered' or 'original')
  const LAYER_MAX_PX = 4096; // a canvas side limit that phones accept

  /** The terrain in world pixels (map coordinates), in the art kit (P10-G4, js/art/worldmap.js). */
  function drawTerrain(m, e, k, variant) {
    CL.gfx.worldmap.terrain(ctx, m, e, k, variant);
  }

  /**
   * The terrain at a zoom step ("fit", 1×, 1.6× or 2.4×: the smallest at or above the current zoom, so
   * it is only ever scaled down). Each step's layer is kept (about 19 MB for all three today) and they
   * are all redrawn when the map changes; the canvas density makes its own.
   */
  function terrainLayer(zoom) {
    const V = CL.mapView;
    const m = CL.world.map();
    const step = V.levels().find((l) => l >= zoom - 1e-6) ?? V.maxZoom();
    const e = V.extent();
    const k = Math.min(step * backing, LAYER_MAX_PX / e.w, LAYER_MAX_PX / e.h);
    const variant = CL.gfx.worldmap.variantOf();
    if (terrainLayersOf !== m || terrainLayersIn !== variant) {
      terrainLayers().clear(); // one look's layers at a time: they are large
      terrainLayersOf = m;
      terrainLayersIn = variant;
    }
    const kept = terrainLayers().get(k);
    if (kept) return { k, canvas: kept };
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(e.w * k);
    canvas.height = Math.round(e.h * k);
    const layer = canvas.getContext('2d');
    layer.setTransform(k, 0, 0, k, 0, 0);
    const main = ctx;
    ctx = layer;
    try {
      drawTerrain(m, e, k, variant);
    } finally {
      ctx = main;
    }
    terrainLayers().set(k, canvas, 6);
    CL.diag?.log('info', 'Map terrain layer drawn', { step, look: variant, scale: k, size: `${canvas.width}×${canvas.height}` });
    return { k, canvas };
  }

  /**
   * P7-04: where the company last saw a party it can't see now: a faded banner and a question mark
   * (a contract target's stays, however old, so it can always be found again).
   */
  function drawLastSeen(p, at) {
    const [x, y] = CL.world.toScreen(at.x, at.y);
    const t = CL.content.get('party_templates', p.template);
    ctx.save();
    CL.gfx.worldmap.ghost(ctx, x, y, { kind: t.kind, realm: t.faction, scale: mini('party') }); // P10-G4: its banner, faded
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#fff3cf';
    ctx.font = font(13);
    ctx.textAlign = 'center';
    ctx.fillText('?', x, y + 3);
    if (p.contractId && !p.ambush) {
      ctx.strokeStyle = '#ffd34d';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(x, y - 2, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** P17-03: beside a story mark's arrow, the place and how far it is: "Stonebridge, about 5 hours". */
  let farAway = { key: '', text: '' };
  function edgeName(e, k, w) {
    const key = [k.id, k.name, Math.round(w.x), Math.round(w.y)].join();
    if (farAway.key !== key) farAway = { key, text: `${k.name}, ${CL.scout.howLong(CL.world.estimateHours(k.x, k.y))}` };
    ctx.font = font(14);
    const half = ctx.measureText(farAway.text).width / 2 + 4;
    const f = CL.mapView.free();
    const inward = Math.cos(e.angle); // the words on the arrow's inner side, inside the free area
    const x = Math.max(f.x + half, Math.min(f.x + f.w - half, e.x - inward * (half + 14)));
    const y = Math.max(f.y + 16, Math.min(f.y + f.h - 6, e.y + 5 - (Math.abs(inward) < 0.5 ? Math.sign(Math.sin(e.angle)) * 20 : 0)));
    drawLabel(farAway.text, x, y, '#ffd34d');
  }

  /** Arrows on the screen's edge toward what matters off it: contract and quest targets, and you. */
  function drawEdgeMarkers(w, known) {
    const V = CL.mapView;
    const marks = [];
    for (const p of CL.campaign.parties || []) {
      if (!((p.contractId && !p.ambush) || p.questTag)) continue;
      const at = known.get(p); // where you know it is (P7-04)
      if (at) marks.push([at.x, at.y, '#ffd34d']);
    }
    for (const k of storyMarks) marks.push([k.x, k.y, '#ffd34d', k]); // P13-01: the story's marked places
    marks.push([w.x, w.y, '#fff3cf']);
    for (const [mx, my, color, k] of V.shown() ? [] : marks) { // P17-06: none over a place being pointed out
      const e = V.edgeMarker(mx, my);
      if (!e) continue;
      if (k) edgeName(e, k, w);
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#1b1208';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -8);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** P10-08: a story band on the map, by its own name ("Horse Thieves"); a generic mark if it has none. */
  const questName = (p, t = CL.content.get('party_templates', p.template)) => CL.story.bandSpec(p.questTag, CL.campaign)?.name || (t.kind === 'bandit' ? 'Quest: Reavers' : 'Quest: Column');

  // P10-08: the fog of sight. Where none of your eyes reach (js/sight.js `sources`), the map is a
  // little darker; inside, it is as drawn, with a soft edge. Night and high ground scale each circle
  // as they scale sight. Off with reduced effects.
  let fogCanvas = null;
  const FOG = { color: 'rgba(8, 14, 26, 0.32)', edge: 0.75 };
  function drawFog(sight) {
    const V = CL.mapView;
    if (!fogCanvas) fogCanvas = document.createElement('canvas');
    const cw = Math.round(W * backing);
    const ch = Math.round(H * backing);
    if (fogCanvas.width !== cw || fogCanvas.height !== ch) Object.assign(fogCanvas, { width: cw, height: ch });
    const f = fogCanvas.getContext('2d');
    f.setTransform(backing, 0, 0, backing, 0, 0);
    f.globalCompositeOperation = 'source-over';
    f.clearRect(0, 0, W, H);
    f.fillStyle = FOG.color;
    f.fillRect(0, 0, W, H);
    f.globalCompositeOperation = 'destination-out';
    const k = CL.world.aspect();
    for (const s of sight.eyes()) {
      const r = s.own; // P12-10: the same radius the parties shown use
      const [sx, sy] = V.toScreen(s.x, s.y);
      const rx = Math.abs(V.toScreen(s.x + r, s.y)[0] - sx);
      const ry = Math.abs(V.toScreen(s.x, s.y + r / k)[1] - sy); // gameplay distance counts north–south by the aspect
      if (!(rx > 1 && ry > 1) || sx + rx < 0 || sx - rx > W || sy + ry < 0 || sy - ry > H) continue;
      f.save();
      f.translate(sx, sy);
      f.scale(1, ry / rx);
      const grad = f.createRadialGradient(0, 0, rx * FOG.edge, 0, 0, rx);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = grad;
      f.beginPath();
      f.arc(0, 0, rx, 0, Math.PI * 2);
      f.fill();
      f.restore();
    }
    ctx.drawImage(fogCanvas, 0, 0, W, H);
  }

  function drawWorld() {
    const { map } = CL.world;
    const V = CL.mapView;
    const m = map();
    const w = CL.campaign.world;
    const g = CL.game;

    // The approved landscape paints only visible, device-resolution tiles, in the existing camera.
    // The Original places setting still uses the old static terrain layer.
    const z = V.state.zoom;
    const variant = CL.gfx.worldmap.variantOf();
    const P = CL.perf; // P16-00: stage marks for Debug → Performance (nothing while no test runs)
    P.begin('map.land');
    if (variant === 'weathered') {
      ctx.fillStyle = '#46583f';
      ctx.fillRect(0, 0, W, H);
      CL.gfx.mapLandscape.draw(ctx, m, V, backing, CL.settings?.get('reducedEffects') ? 0 : performance.now() / 1000);
    } else {
      const layer = terrainLayer(z);
      const [ox, oy] = V.toScreen(...CL.world.fromPx(0, 0));
      const scale = z / layer.k;
      ctx.fillStyle = CL.gfx.worldmap.palOf(variant).grass;
      ctx.fillRect(0, 0, W, H);
      const exact = Math.abs(scale * backing - 1) < 1e-6;
      ctx.imageSmoothingEnabled = !exact;
      ctx.drawImage(layer.canvas, exact ? Math.round(ox * backing) / backing : ox, exact ? Math.round(oy * backing) / backing : oy, layer.canvas.width * scale, layer.canvas.height * scale);
      ctx.imageSmoothingEnabled = false;
    }
    P.end('map.land');

    const sight = CL.sight.view(CL.campaign); // P16-03: this frame's sight, for the fog, the parties and the edge arrows
    P.begin('map.fog');
    if (!CL.settings?.get('reducedEffects') && CL.sight.options.rules) drawFog(sight); // P10-08: under the places and parties
    P.end('map.fog');

    ctx.imageSmoothingEnabled = variant === 'weathered';
    mapLabels = [];
    if (variant === 'weathered' && z / 2 < .38) for (const r of CL.gfx.mapLandscape.regions(m)) {
      if (!V.inView(r.x, r.y, 0)) continue;
      const [x, y] = V.toScreen(r.x, r.y);
      label(r.name.toUpperCase(), x, y, '#e9dfb9', { prio: 5, iy: y, fallback: () => {} });
    }
    // W-07: only what the camera can see (with room for labels and banners at the edge).
    const seen = (x, y) => V.inView(x, y, 90);
    P.begin('map.places');
    for (const st of Object.values(m.sites)) if (seen(st.mapX, st.mapY)) drawSite(st);
    storyMarks = CL.story.marks(CL.campaign);
    const pointAt = CL.story.guide(CL.campaign)?.point; // P13-01: a guide pointing at a map place pulses it too
    const pointed = pointAt?.[0] === '@' ? CL.story.spotOf(pointAt, CL.campaign) : null;
    if (pointed && !storyMarks.some((k) => k.id === pointed.id)) storyMarks.push({ quest: null, ...pointed });
    const look = V.shown(); // P17-06: a place pointed out on the ride has the ring too
    if (look && !storyMarks.some((k) => k.x === look.x && k.y === look.y)) storyMarks.push({ quest: null, ...CL.tips.looking()?.list.find((l) => l.spot?.x === look.x && l.spot.y === look.y)?.spot });
    const goal = CL.story.route(CL.campaign)?.to; // P13-02: a route's goal pulses too
    if (goal && !storyMarks.some((k) => k.id === goal.id)) storyMarks.push({ quest: null, ...goal });
    for (const s of Object.values(CL.content.table('settlements'))) if (seen(s.mapX, s.mapY)) drawSettlement(s, s.id === w.location);
    for (const k of storyMarks) {
      if (k.id !== 'hideout' || !V.inView(k.x, k.y, 60)) continue;
      const [x, y] = V.toScreen(k.x, k.y);
      label(k.name, x, y + below(24, 1), '#ffd34d', { prio: LABEL_PRIORITY.quest, iy: y - 18, goal: true });
    }
    P.end('map.places');
    P.begin('map.shown');
    const known = new Map();
    for (const p of CL.campaign.parties || []) known.set(p, CL.sight.shown(CL.campaign, p, CL.campaign.day, sight));
    P.end('map.shown');
    P.begin('map.parties');
    // P7-04: the parties the company can see, and a faded mark where it last saw the others.
    for (const [p, at] of known) {
      if (!at || !seen(at.x, at.y)) continue;
      // P9-05: a marching army is one banner, on its commander's party; its lords riding with it are under it.
      const army = p.armyId != null ? CL.armies?.bannerOf(CL.campaign, p) : null;
      if (army === false) continue;
      if (at.live) drawParty(p, army);
      else drawLastSeen(p, at);
    }
    P.end('map.parties');
    if (CL.gfx.lightOf(CL.campaign.day) >= 1) {
      // Night (20:00 to 05:00, as CL.sight.isNight): the map darkens, only with the legacy Day-and-night
      // picture switch on (P12-03, D-P12d). Night sight is shorter either way (P7-04).
      ctx.fillStyle = '#0b1530';
      ctx.globalAlpha = 0.28;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // Journey line.
    const [px, py] = V.toScreen(w.x, w.y);
    if (g.travel) {
      const [tx, ty] = V.toScreen(g.travel.x, g.travel.y);
      ctx.save();
      ctx.strokeStyle = '#fff3cf';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // P17-03: the mouse over the goal shows the way there.
    const hovered = !g.travel && g.mapHover ? V.goalAt(...g.mapHover) : null;
    if (hovered) {
      ctx.save();
      ctx.strokeStyle = '#ffd34d';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(...V.toScreen(hovered.x, hovered.y));
      ctx.stroke();
      ctx.restore();
    }
    // Your company: one recognisable hero, mounted or on foot; walking while travelling; beside a
    // settlement's icon when you are at one.
    const cm = mini('company');
    const { x: mx, y: my } = CL.world.companyDrawPos(); // beside the settlement's miniature, as it scales (P12-04)
    const box = CL.gfx.worldmap.company(ctx, mx, my, Boolean(g.travel), g.travel ? g.travelFace : 'down', backing, performance.now() / 1000, cm);
    label(`Your company · ${CL.campaign.roster.length}`, mx, my + below(14, cm), '#f9d991', { prio: LABEL_PRIORITY.company, iy: my - box.h, aside: true });
    P.begin('map.labels');
    placeLabels([box, ...storyMarks.map(markBox)]);
    for (const k of storyMarks) drawStoryMark(k); // P17-03: over the names
    P.end('map.labels');
    P.begin('map.edges');
    drawEdgeMarkers(w, known);
    P.end('map.edges');

    CL.gfx.mapLandscape.easing.on = false; // P16-07: stand-ins are for the moving map only, never another screen's picture
    ctx.imageSmoothingEnabled = false;
    P.begin('map.hud');
    updateMapHud();
    P.end('map.hud');
  }

  function updateMapHud() {
    const c = CL.campaign;
    const w = c.world;
    const $ = CL.ui.$;
    const here = w.location ? CL.content.get('settlements', w.location).name : null;
    const ground = { road: 'on the road', grass: 'open country', forest: 'in the forest' }[CL.world.terrainAt(w.x, w.y)];
    $('#hptext').textContent = here
      ? `At ${here}`
      : CL.game.travel
        ? `Travelling, ${ground}`
        : CL.game.waiting
          ? `Waiting, ${ground}`
          : `Camped, ${ground}`;
    const wounded = CL.party.woundedSoldiers().length;
    const food = CL.upkeep.foodDays(c);
    const short = compactHud();
    // P12-06: the time of day; the exact time in its title and for screen readers, and on a tap.
    const clock = $('#hudClock');
    const when = CL.world.clockLabel();
    const exact = CL.world.clockLabel(c.day, { exact: true });
    if (clock.textContent !== when) clock.textContent = when;
    if (clock.title !== exact) {
      clock.title = CL.tips.say(`${exact} (tap for the exact time)`);
      clock.setAttribute('aria-label', `Time: ${exact}`);
    }
    if (clock.classList.contains('hidden')) clock.classList.remove('hidden');
    const rest =
      (short
        ? ` · ${c.gold} cr · ${CL.count(c.roster.length, 'soldier')}${wounded ? ` (${wounded} hurt)` : ''}`
        : ` · ${CL.count(c.gold, 'crown')} · ${CL.count(c.roster.length, 'soldier')}${wounded ? ` (${wounded} wounded)` : ''}`) +
      (c.companion ? ` + ${CL.companion.def(c.companion.id).name}${c.companion.away ? ' (scouting ahead)' : CL.companion.fit(c) ? '' : ' (wounded)'}` : '') +
      ` · food ${food >= 10 ? Math.floor(food) : food.toFixed(1)}d · ${short ? 'mor.' : 'morale'} ${Math.round(c.morale)}` +
      (Object.keys(c.cargo).length ? ` · cargo ${CL.trade.cargoWeight(c)}/${CL.trade.capacity(c)}` : '') +
      (c.contract ? ` · ${CL.contracts.summary(c)}` : '') +
      (CL.story.currentQuest(c) ? ` · ▸ ${CL.story.currentQuest(c).title}` : '');
    if ($('#summaryText').textContent !== rest) $('#summaryText').textContent = rest;
    $('#topLeft').classList.toggle('warn', food < 1 || c.morale < CL.upkeep.MORALE.desertBelow);
    $('#waitBtn').textContent = CL.game.waiting ? 'Stop waiting' : 'Wait';
    // P7-04: Hide, only in a forest and standing still.
    const hideBtn = $('#hideBtn');
    const canHide = CL.sight.canHide(c);
    if (hideBtn.classList.contains('hidden') === canHide) hideBtn.classList.toggle('hidden', !canHide);
    const hideText = CL.sight.hidden(c) ? 'Stop hiding' : 'Hide';
    if (hideBtn.textContent !== hideText) hideBtn.textContent = hideText;
    // W-02: − stops at "fit" and + at 2.4×; Centre is lit while the view has wandered off the party.
    const V = CL.mapView;
    const z = V.state.zoom;
    const outOff = z <= V.minZoom() + 1e-3;
    const inOff = z >= V.maxZoom() - 1e-3;
    if ($('#zoomOutBtn').disabled !== outOff) $('#zoomOutBtn').disabled = outOff;
    if ($('#zoomInBtn').disabled !== inOff) $('#zoomInBtn').disabled = inOff;
    $('#centreBtn').classList.toggle('away', !V.state.following);
  }

  // ---- Minimap and tactical overview (V2-06; js/tactics.js) ----

  /** A soldier's division's colour on the small maps (P17-24: a blue of its own, in blue and orange). */
  const divisionColor = (u) => {
    const all = CL.gfx.sides.colours().division || CL.divisions.COLORS;
    return (u.div && all[u.div]) || all[u.role] || '#8fb8ff';
  };

  /** The field's terrain at a small fixed scale, drawn once per map: ground, glades, trees, cover. */
  /** The field as a small painted map, for the minimap, the overview and Prepare (P10-G2: the art kit's). */
  const terrainImage = (m) => CL.gfx.battle.miniature(m);

  /** Draw the field into a screen rectangle r: terrain, view, company, detected enemies. */
  function drawField(g, r, dot) {
    const T = CL.tactics;
    ctx.drawImage(terrainImage(g.battleMap), r.x, r.y, r.w, r.h);
    const cam = CL.camera.view(g); // the view box is what is drawn (W-03, P17-23)
    const v = T.toScreen(r, cam.x, cam.y);
    ctx.strokeStyle = '#f8ecd0cc';
    ctx.lineWidth = 1;
    ctx.strokeRect(v.x, v.y, cam.w * r.scale, cam.h * r.scale);
    const S = CL.gfx.sides; // P17-24: whose it is, by shape and by colour
    const C = S.colours();
    const pip = (who, x, y, color, size, hollow) => {
      const p = T.toScreen(r, x, y);
      if (!hollow) {
        ctx.fillStyle = '#1b1208'; // a dark edge: told from the trees without its colour
        S.path(ctx, who, p.x, p.y, size + 1);
        ctx.fill();
      }
      S.path(ctx, who, p.x, p.y, size);
      ctx[hollow ? 'strokeStyle' : 'fillStyle'] = color;
      ctx[hollow ? 'stroke' : 'fill']();
    };
    for (const k of T.knownEnemies(g)) pip('foe', k.x, k.y, k.live ? C.pip.foe : `${C.pip.foe}99`, dot, !k.live);
    for (const a of g.allies) if (a.alive) pip(S.of(a), a.x, a.y, a.outside ? C.pip.ally : divisionColor(a), dot);
    if (g.hero?.alive) {
      pip('hero', g.hero.x, g.hero.y, C.pip.hero, dot + 0.4);
    }
  }

  /**
   * The preparation screen's preview (V2-07): the field, the deployment zone, the hero's start, a flag
   * per group (drag them in Custom) and the side the enemy comes from.
   */
  function drawPrepare(g) {
    const p = g.prep;
    const map = p.map;
    const r = CL.prep.previewRect(map, p.ambush);
    const box = r.box;
    ctx.fillStyle = CL.gfx.ui.chrome().scrim;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip(); // the preview shows the area around the deployment zone
    const { w: fw, h: fh } = CL.camera.worldSize(map);
    ctx.drawImage(terrainImage(map), r.x, r.y, fw * r.scale, fh * r.scale);
    const T = CL.tactics;
    const z = CL.prep.zone(map, p.ambush);
    const z0 = T.toScreen(r, z.x0, z.y0);
    const z1 = T.toScreen(r, z.x1, z.y1);
    const S = CL.gfx.sides;
    const zoned = S.colours().zone[p.ambush ? 'danger' : 'safe'];
    ctx.fillStyle = `${zoned}${p.ambush ? '33' : '2e'}`;
    ctx.fillRect(z0.x, z0.y, z1.x - z0.x, z1.y - z0.y);
    ctx.strokeStyle = zoned;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(z0.x, z0.y, z1.x - z0.x, z1.y - z0.y);
    ctx.setLineDash([]);
    // The enemy comes from the east.
    const eb = map.spawn.enemies;
    const raw = T.toScreen(r, (eb.x0 + eb.x1) / 2, (eb.y0 + eb.y1) / 2);
    const ec = { x: Math.min(raw.x, box.x + box.w - 44), y: raw.y }; // at the edge when off the preview
    ctx.fillStyle = S.colours().pip.foe;
    ctx.font = font(15);
    ctx.textAlign = 'center';
    ctx.fillText('enemy', ec.x, ec.y - 12);
    ctx.beginPath();
    ctx.moveTo(ec.x - 12, ec.y);
    ctx.lineTo(ec.x + 6, ec.y - 7);
    ctx.lineTo(ec.x + 6, ec.y + 7);
    ctx.closePath();
    ctx.fill();
    // The hero's start.
    const h = T.toScreen(r, CL.prep.anchorOf(map).x, CL.prep.anchorOf(map).y);
    ctx.fillStyle = '#1b1208';
    S.path(ctx, 'hero', h.x, h.y, 6);
    ctx.fill();
    ctx.fillStyle = S.colours().pip.hero;
    S.path(ctx, 'hero', h.x, h.y, 4.5);
    ctx.fill();
    // One flag per division that has soldiers fit to fight (P9-B4: by division, in its colour).
    const fit = Object.fromEntries(CL.divisions.preview(CL.campaign).map((d) => [d.div, d.soldiers.length]));
    const letters = { infantry: 'I', archer: 'A', cavalry: 'C', infantry2: 'I²', archer2: 'A²', cavalry2: 'C²' };
    for (const grp of CL.divisions.SLOTS) {
      if (!fit[grp] || !p.plan.anchors[grp]) continue;
      const a = T.toScreen(r, p.plan.anchors[grp].x, p.plan.anchors[grp].y);
      ctx.strokeStyle = '#1b1208';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + 10);
      ctx.lineTo(a.x, a.y - 16);
      ctx.stroke();
      ctx.fillStyle = CL.divisions.color(grp);
      const [fw, fh] = [22 * ts(), 14 * ts()]; // the flag grows with its label
      ctx.fillRect(a.x, a.y - 2 - fh, fw, fh);
      ctx.strokeRect(a.x, a.y - 2 - fh, fw, fh);
      ctx.fillStyle = '#1b1208';
      ctx.font = font(11);
      ctx.fillText(`${letters[grp]}${fit[grp]}`, a.x + fw / 2, a.y - 2 - 3 * ts());
    }
    ctx.textAlign = 'left';
    ctx.restore();
    CL.gfx.ui.frame(ctx, box.x - 1, box.y - 1, box.w + 2, box.h + 2);
  }

  /** The minimap: always on in a large battle, top centre, tap to look there. */
  function drawMinimap(g) {
    const r = CL.tactics.minimapRect(g);
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = CL.gfx.ui.chrome().plate;
    ctx.fillRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    ctx.globalAlpha = 1;
    drawField(g, r, 2.4);
    drawFlags(g, r, 0.5); // P11-13: each division's order state
    CL.gfx.ui.frame(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    ctx.restore();
  }

  /** P11-13: the divisions' flags (js/art/battle.js flag) on a small map of the field. */
  function drawFlags(g, r, s) {
    for (const [div, st] of Object.entries(g.orderState || {})) {
      if (!Number.isFinite(st.cy)) continue;
      const p = CL.tactics.toScreen(r, st.cx, st.cy);
      CL.gfx.battle.flag(ctx, p.x, p.y, s, CL.divisions.color(div), st);
    }
  }

  /** The tactical overview: the whole field, the battle held, groups sent by tapping. */
  function drawOverview(g) {
    const r = CL.tactics.overviewRect(g);
    ctx.save();
    ctx.fillStyle = CL.gfx.ui.chrome().overview;
    ctx.fillRect(0, 0, W, H);
    drawField(g, r, 4);
    // P11-13: the formed divisions' slots, as small rings where each soldier should stand.
    for (const u of g.allies) {
      if (!u.alive || u.companion || u.outside || CL.formations.of(g, u) === 'loose') continue;
      const s = CL.formations.slotOf(g, u);
      if (!s) continue;
      const p = CL.tactics.toScreen(r, s.x, s.y);
      ctx.strokeStyle = divisionColor(u);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFlags(g, r, 0.8);
    CL.gfx.ui.frame(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2);
    // Where each held group was sent: a flag at the middle of its spots.
    for (const group of CL.divisions.present(g)) {
      if (g.orders[group] !== 'hold') continue;
      const units = CL.divisions.members(g, group);
      if (!units.length) continue;
      const hx = units.reduce((n, u) => n + u.holdX, 0) / units.length;
      const hy = units.reduce((n, u) => n + u.holdY, 0) / units.length;
      const p = CL.tactics.toScreen(r, hx, hy);
      ctx.strokeStyle = CL.divisions.color(group);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y - 14);
      ctx.stroke();
      ctx.fillStyle = CL.divisions.color(group);
      ctx.fillRect(p.x, p.y - 14, 9, 6);
    }
    ctx.restore(); // the instructions are in the message line (CL.tactics.overview), clear of the HUD
  }

  /** Enemies off screen but in sight in a large arena: a red marker on the screen edge, pointing their way. */
  function drawEdgeThreats(g) {
    const cam = CL.camera.view(g);
    const [cx, cy] = [W / 2, H / 2];
    ctx.save();
    ctx.fillStyle = CL.gfx.sides.colours().edge.foe;
    ctx.strokeStyle = '#1b1208';
    ctx.lineWidth = 2;
    for (const e of g.enemies) {
      // Only enemies the company can see right now (V2-06: nothing unseen is given away).
      if (!e.alive || !e.seen || CL.camera.visible(g, e.x, e.y, 0)) continue;
      const z = CL.camera.drawnZoom(g);
      const [dx, dy] = [(e.x - cam.x) * z - cx, (e.y - cam.y) * z - cy];
      const k = Math.min((cx - 18) / Math.abs(dx || 1e-6), (cy - 18) / Math.abs(dy || 1e-6));
      const [x, y] = [cx + dx * k, cy + dy * k];
      const a = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
      ctx.lineTo(x + Math.cos(a + 2.4) * 8, y + Math.sin(a + 2.4) * 8);
      ctx.lineTo(x + Math.cos(a - 2.4) * 8, y + Math.sin(a - 2.4) * 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Approaching parties (V2-09): a banner on the side of the screen they ride in from, with who they
   * are, how many, and about how long until they arrive. Only once they are known (seen, or close).
   */
  function drawApproaching(g) {
    const list = (g.joining || []).filter((j) => j.warned && !j.arrived);
    if (!list.length) return;
    const [cx, cy] = [W / 2, H / 2];
    ctx.save();
    ctx.font = font(13, { family: CL.settings.FACES.reading });
    const k = ts();
    const C = CL.gfx.ui.chrome(); // P14-12
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    list.forEach((j, i) => {
      const text = `${j.side === 'ally' ? 'Aid' : 'Foes'}: ${j.name} (${j.size}) · ${Math.max(1, Math.round(j.arriveAt - g.t))} s`;
      const w = ctx.measureText(text).width + 20;
      const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, cx + j.dir.x * (cx - w / 2 - 8)));
      const y = Math.max(124, Math.min(H - 130, cy + j.dir.y * (cy - 60))) + i * 34 * k; // below the minimap and the HUD
      ctx.fillStyle = C.banner;
      ctx.strokeStyle = CL.gfx.sides.colours().edge[j.side === 'ally' ? 'ally' : 'approach'];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(x - w / 2, y - 14 * k, w, 28 * k);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.bannerText;
      ctx.fillText(text, x, y + 1);
    });
    ctx.restore();
  }

  /** P16-09, behind the loading screen: draw the map as it will open (0), then the screen itself (1), so nothing is left for their first frame. */
  function warm(what) {
    ctx.setTransform(backing, 0, 0, backing, 0, 0);
    if (what === 0) CL.mapView.atOpening(drawWorld);
    else draw();
  }
  /** P16-09: the main menu's picture, behind the loading screen. */
  function cover() {
    ctx.setTransform(backing, 0, 0, backing, 0, 0);
    drawMenu();
  }
  /** P17-23: the menu's picture is one screen wide; on a wide phone it fills the width, and a little sky and ground go. */
  function drawMenu() {
    const k = W / CL.W;
    ctx.save();
    ctx.translate(0, (H - H * k) / 2);
    ctx.scale(k, k);
    CL.gfx.menu.draw(ctx, backing * k, performance.now() / 1000, Boolean(CL.settings?.get('reducedEffects')));
    ctx.restore();
  }
  function draw() {
    const g = CL.game;
    ctx.setTransform(backing, 0, 0, backing, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (CL.ui.front(g)) {
      // P16-08: the main menu has a picture of its own; no map, town or HUD behind it.
      drawMenu();
      if (performance.now() > g.messageUntil) CL.ui.$('#message').textContent = '';
      return;
    }
    if (!g.menuBattle && g.town && ['town', 'talk', 'trade', 'contracts', 'saves', 'character', 'settlement', 'journal', 'ending'].includes(g.mode)) {
      drawTown();
      if (performance.now() > g.messageUntil) CL.ui.$('#message').textContent = '';
      return;
    }
    if (g.mode === 'prepare' && g.prep) {
      drawPrepare(g);
      return;
    }
    if ((!g.menuBattle && g.mode !== 'battle' && g.mode !== 'result' && !g.resultNext) || (g.mode === 'result' && g.result?.auto)) {
      drawWorld();
      if (performance.now() > g.messageUntil) CL.ui.$('#message').textContent = '';
      return;
    }
    // The battlefield is drawn in world pixels through the camera (PROTO-A; a one-screen map keeps it at 0,0),
    // in the art kit (P10-G2, js/art/battle.js): the ground, obstacles, units, the fallen, arrows, effects.
    const cam = CL.camera.view(g);
    const zoom = CL.camera.drawnZoom(g); // W-03: 0.75×–1.5× on a large field
    ctx.save();
    ctx.imageSmoothingEnabled = true; // the baked frames are drawn smooth
    ctx.scale(zoom, zoom);
    ctx.translate(-Math.round(cam.x * zoom) / zoom, -Math.round(cam.y * zoom) / zoom);
    CL.gfx.battle.draw(ctx, g, cam, backing * zoom);
    ctx.imageSmoothingEnabled = false;
    ctx.restore();
    const P = CL.perf; // P16-00: the minimap and overlays, and the HUD, apart
    P.begin('minimap');
    if (CL.camera.scrolls(g) && g.mode === 'battle') {
      drawEdgeThreats(g);
      if (g.overview) drawOverview(g);
      else drawMinimap(g);
    }
    if (g.mode === 'battle' && !g.overview) drawApproaching(g); // over the minimap's corner, never under it
    P.end('minimap');
    const field = CL.camera.scrolls(g) ? 'large' : 'small';
    if (CL.ui.$('#stage').dataset.field !== field) CL.ui.$('#stage').dataset.field = field; // shows the MAP button

    P.begin('hud');
    if (g.mode === 'battle' || ((g.mode === 'result' || g.resultNext) && g.hero)) updateHud(); // the final tally, not the frame before
    P.end('hud');
    if (performance.now() > g.messageUntil) CL.ui.$('#message').textContent = '';

    if (g.paused) {
      ctx.fillStyle = CL.gfx.ui.chrome().veil;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = CL.gfx.ui.chrome().paused;
      ctx.font = font(38);
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, 265);
      ctx.textAlign = 'left';
    }
  }

  CL.render = { mapHud: updateMapHud, BUSY, busyBattle, bodyAlpha, init, fit, draw, warm, cover, setBackingScale, backingScale: () => backing, questName };
})(typeof window !== 'undefined' ? window : globalThis);
