// @ts-check
/* Crownless strategic world map: travel, terrain, campaign time, settlements and sites.
 * State lives in CL.campaign.world (saved); the current journey is CL.game.travel (transient).
 * Pure logic — DOM only through CL.ui hooks. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const { clamp } = CL.util;

  // Map units → world pixels: the 2.0 projection, which the map camera (js/mapview.js, W-02) pans
  // and zooms. 1 map unit = 8.8 px across and 4.96 px down, inside a margin of 40 × 22 px.
  const VIEW = { x0: 40, y0: 22, sx: 8.8, sy: 4.96 };
  // P10-01: the Wait screen. The map fades out over `fade` real seconds, the world runs on in steps of
  // `step` game hours (the calls travel makes, so nothing is skipped), and it fades back in. At most
  // `budgetMs` of real time a frame, so the page never stalls; at most 30 days at once.
  const WAIT = { maxHours: 30 * 24, step: 0.5, fade: 0.6, budgetMs: 12, beside: 1 }; // beside (P17-12): map units from a place to wait for its men
  const HIT_RADIUS_PX = 28; // ≈ 38 CSS px wide on a small landscape phone
  const ARRIVE_EPSILON = 0.05;

  /**
   * The world being played (W-04): the campaign's own (its saved worldId) when this build has it,
   * otherwise the first world in the content, which a new game starts in.
   */
  const defaultId = () => Object.keys(CL.content.table('world_map'))[0];
  function id() {
    const w = CL.campaign?.worldId;
    return w && CL.content.table('world_map')[w] ? w : defaultId();
  }
  const map = () => CL.content.get('world_map', id());
  // P12-05: Relaxed's rate, provisional (D-P12g, Q-1): Debug → Tuning to try 0.33 or 0.5.
  CL.tuning?.register('map.relaxedRate', { group: 'Map', label: 'Relaxed map speed', unit: 'hours a second', help: 'Game hours a real second at the Relaxed map speed. Only how fast the world plays out: every journey, meal and meeting takes the same game time.', default: 0.25, min: 0.1, max: 1, step: 0.01, kind: 'number' });
  /** P10-01: game hours a real second on the map: the device's map speed (P12-05: Relaxed 0.25, Normal 1, Fast 4). */
  function rate() {
    const S = CL.settings;
    const speed = S?.get('mapSpeed');
    if (speed === 'relaxed') return CL.tuning?.get('map.relaxedRate') ?? S.MAP_SPEEDS.relaxed;
    return S?.MAP_SPEEDS[speed] || 1;
  }
  /** P9-B3: the world's army sizes (data/world_map.js `armies`), each 1 where the world doesn't say. */
  const armies = () => ({ households: 1, garrisons: 1, beyondHome: 1, ...(map().armies || {}) });
  /** The map's size in map units: { w, h } (100 × 100 for the Border March). */
  const bounds = () => map().bounds || { w: 100, h: 100 };
  /** A map point kept inside the map, `margin` units from its edges. @returns {[number, number]} */
  function clampToMap(x, y, margin = 0) {
    const b = bounds();
    return [clamp(x, margin, b.w - margin), clamp(y, margin, b.h - margin)];
  }
  /** Is a map point inside the map? */
  const inBounds = (x, y) => x >= 0 && y >= 0 && x <= bounds().w && y <= bounds().h;
  /** The world's start settlement (a new game begins there; fallbacks point at it). */
  const start = () => settlement(map().start);
  /** The id of the named area holding a map point (data `regions`), or null. */
  function regionIdAt(x, y) {
    for (const [rid, r] of Object.entries(map().regions || {})) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return rid;
    return null;
  }
  /**
   * The named area holding a map point, or null. `home`: the story is told there (P10-04: the
   * regions of its cast places, for the kingdom you began in; a world's `home` regions otherwise).
   */
  function regionAt(x, y, c = CL.campaign) {
    const rid = regionIdAt(x, y);
    if (!rid) return null;
    const r = map().regions[rid];
    return { id: rid, name: r.name, home: CL.story?.homeLand(rid, c) ?? Boolean(r.home) };
  }
  const world = () => CL.campaign.world;
  const settlement = (id) => CL.content.get('settlements', id);
  const site = (id) => map().sites[id];
  const settlements = () => Object.values(CL.content.table('settlements'));

  /** Map units → world pixels (the whole map at 1×; on today's map, the canvas itself). */
  const toPx = (x, y) => [VIEW.x0 + x * VIEW.sx, VIEW.y0 + y * VIEW.sy];
  const fromPx = (px, py) => [(px - VIEW.x0) / VIEW.sx, (py - VIEW.y0) / VIEW.sy];
  /** Map units → canvas pixels through the map camera (2.0's toPx until the player pans or zooms). */
  const toScreen = (x, y) => (CL.mapView ? CL.mapView.toScreen(x, y) : toPx(x, y));
  const fromScreen = (px, py) => (CL.mapView ? CL.mapView.toMap(px, py) : fromPx(px, py));
  /**
   * Gameplay distance (W-02: separate from the view). A unit north–south counts MAP_ASPECT of one
   * east–west, as 2.0's drawing had it (4.96 / 8.8), but it comes with the map's data, so no zoom,
   * pan or drawing change can alter a journey, a contact or any rule.
   */
  const MAP_ASPECT_DEFAULT = 4.96 / 8.8;
  const aspect = () => map().aspect ?? MAP_ASPECT_DEFAULT;
  const mapDist = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * aspect());

  function defaultState() {
    const m = map();
    const s = settlement(m.start);
    const sites = {};
    for (const id of Object.keys(m.sites)) sites[id] = { clearedUntil: 0 };
    return { x: s.mapX, y: s.mapY, location: s.id, sites };
  }

  // ---- Terrain ----

  function distToSegment(px, py, ax, ay, bx, by, k = aspect()) {
    const dx = bx - ax;
    const dy = (by - ay) * k;
    const qx = px - ax;
    const qy = (py - ay) * k;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.min(1, Math.max(0, (qx * dx + qy * dy) / len2));
    return Math.hypot(qx - t * dx, qy - t * dy);
  }

  // P10-00: terrain is read for every party at every step, and rebuilding the roads each time cost the
  // bigger world (4.2.0) more than twice the time. Kept until the map's roads or the places change.
  let roadCache = { roads: null, places: null, segs: [] };
  function roadSegments(m = map(), places = CL.content.table('settlements')) {
    const roads = m.roads || [];
    if (roadCache.roads === roads && roadCache.places === places) return roadCache.segs;
    const segs = [];
    roadCache = { roads, places, segs };
    for (const road of roads) {
      for (let i = 1; i < road.length; i++) {
        const a = places[road[i - 1]];
        const b = places[road[i]];
        if (!a || !b) continue;
        // With its bounding box, so a point far from the road is passed over at once.
        segs.push([a.mapX, a.mapY, b.mapX, b.mapY, Math.min(a.mapX, b.mapX), Math.max(a.mapX, b.mapX), Math.min(a.mapY, b.mapY), Math.max(a.mapY, b.mapY)]);
      }
    }
    return segs;
  }

  function inPolygon(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /** Is (x, y) within `width` map units of a polyline? */
  function nearLine(x, y, line, width, k = aspect()) {
    for (let i = 1; i < line.length; i++) if (distToSegment(x, y, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], k) <= width) return true;
    return false;
  }

  /**
   * The kind of ground at a map point (W-05a; every kind has a speed factor in the world's `terrain`):
   * a ford or bridge first (they are where rivers are crossed, roads too); then a road (it runs
   * through forests and is the pass through mountains); a river; an area of hills, mountain or marsh;
   * a forest; otherwise grass. The Border March has roads, forests and grass only.
   */
  function terrainAt(x, y) {
    return terrainOn(map(), CL.content.table('settlements'), x, y);
  }

  /** P13-00: the ground at a point of any map's data `m` with its places `places` (content checks read a pack's). */
  function terrainOn(m, places, x, y) {
    const waters = m.waters || [];
    const k = m.aspect ?? MAP_ASPECT_DEFAULT;
    for (const w of waters) for (const c of w.crossings || []) if (Math.hypot(c.x - x, (c.y - y) * k) <= c.r) return c.kind;
    const rw = m.roadWidth;
    for (const s of roadSegments(m, places)) {
      if (x < s[4] - rw || x > s[5] + rw || y < s[6] - rw / k || y > s[7] + rw / k) continue; // too far for this road
      if (distToSegment(x, y, s[0], s[1], s[2], s[3], k) <= rw) return 'road';
    }
    for (const w of waters) if (nearLine(x, y, w.line, w.width, k)) return 'river';
    for (const a of m.areas || []) if (inPolygon(x, y, a.poly)) return a.kind;
    if ((m.forests || []).some((poly) => inPolygon(x, y, poly))) return 'forest';
    return 'grass';
  }

  // ---- P12-11 (D-P12i): movement, one effective speed ----
  // Base speeds are map units a game hour: the player's the world's `baseSpeed` (3.2), an NPC's its
  // template's `speed` (packs keep the field) × a shared NPC scale. A party's marching strength slows it
  // by one size curve for all (`sizeFactor`): 1 at 1, about 0.87 at 50, 0.76 at 100, 0.57 at 400, never
  // below `floor`. A horse's travel bonus fades as the company grows (gone at `horseGone`); Pathfinding
  // adds by the rank contract (data/character.js rankEffects.travel). An army moves once, at its slowest
  // member's base × the size of the whole (`armyPace`), never a member's size and the army's on top.
  // Every number provisional (Q-4, Q-5): Debug → Tuning → Movement.
  const MOVE = { floor: 0.5, half: 100, steep: 1.4, horseGone: 50, mounted: 0.5, npcScale: 1 };
  /** Each kind's base speed in Debug: `fast` is a template marked `fast` (Q-4: the Highland Raiders). */
  const MOVE_KINDS = { bandit: 'bands', fast: 'fast bands', lord: 'lords', patrol: 'kingdom patrols', caravan: 'caravans', detachment: 'your patrols' };
  const kindOf = (t) => (t?.fast ? 'fast' : t?.kind);
  const template = (id) => CL.content.get('party_templates', id);
  function kindSpeed(kind) {
    const t = Object.values(CL.content?.table('party_templates') || {}).find((x) => kindOf(x) === kind);
    return t?.speed > 0 ? t.speed : 3;
  }
  {
    const T = CL.tuning;
    const group = 'Movement';
    T?.register('move.player', { group, label: 'Your base speed', unit: 'units an hour', help: "P12-11: the player's speed alone on open grass, before horse, Pathfinding and load. The world's baseSpeed until changed here.", default: () => map().baseSpeed, min: 1, max: 8, step: 0.1, kind: 'number' });
    for (const [k, words] of Object.entries(MOVE_KINDS)) T?.register(`move.${k}`, { group, label: `Base speed: ${words}`, unit: 'units an hour', help: `P12-11: every ${words} template's speed (data/world_parties.js) until changed here.`, default: () => kindSpeed(k), min: 1, max: 8, step: 0.1, kind: 'number' });
    T?.register('move.npcScale', { group, label: 'All other parties', unit: '×', help: "P12-11: one scale on every other party's base speed.", default: MOVE.npcScale, min: 0.5, max: 2, step: 0.05, kind: 'number' });
    T?.register('move.floor', { group, label: 'Size: the slowest', unit: '×', help: 'P12-11: the size curve never slows a party below this share of its base speed.', default: MOVE.floor, min: 0.2, max: 1, step: 0.01, kind: 'number' });
    T?.register('move.half', { group, label: 'Size: half-way', unit: 'fighters', help: "P12-11: the marching strength at which a party has lost half of the size curve's slowing.", default: MOVE.half, min: 10, max: 400, step: 5, kind: 'number' });
    T?.register('move.steep', { group, label: 'Size: steepness', unit: '', help: 'P12-11: how sharply the size curve turns (higher: small parties hardly slowed, large ones more).', default: MOVE.steep, min: 0.5, max: 3, step: 0.05, kind: 'number' });
    T?.register('move.horseGone', { group, label: 'Horse fades out at', unit: 'fighters', help: "P12-11 (Q-5): a horse's travel bonus fades from full alone to none at this company size.", default: MOVE.horseGone, min: 2, max: 200, step: 1, kind: 'number' });
  }
  const tun = (id, fallback) => CL.tuning?.get(id) ?? fallback;

  /**
   * P12-11: the size factor: 1 for one fighter, falling smoothly as the marching strength `n` grows,
   * never below the floor. Continuous, monotonic and bounded; the same for the player and every party.
   * @param {number} n
   */
  function sizeFactor(n) {
    const floor = tun('move.floor', MOVE.floor);
    const x = Math.max(0, (Number(n) || 0) - 1);
    return floor + (1 - floor) / (1 + (x / tun('move.half', MOVE.half)) ** tun('move.steep', MOVE.steep));
  }
  /** P12-11 (Q-5): how much of a horse's travel bonus is left at company size `n` (1 alone, 0 at `horseGone`). @param {number} n */
  function horseFade(n) {
    const gone = tun('move.horseGone', MOVE.horseGone);
    return clamp(1 - (Math.max(1, n) - 1) / Math.max(1, gone - 1), 0, 1);
  }
  /** Marching strength of a troop list: a fighter 1, a mounted one half (they keep up), plus `extra`. */
  function strengthOf(troops, extra = 0) {
    let n = extra;
    for (const [id, k] of Object.entries(troops || {})) n += (Number(k) || 0) * (CL.content.troop(id)?.role === 'cavalry' ? MOVE.mounted : 1);
    return n;
  }
  /** Your marching strength: you, your companion and retinue, and the soldiers with you (not those away). */
  function playerStrength(c = CL.campaign) {
    let n = 1 + (CL.companion?.slots(c) || 0) + (CL.retinue?.slots(c) || 0);
    for (const s of c?.roster || []) n += CL.content.troop(s?.troop)?.role === 'cavalry' ? MOVE.mounted : 1;
    return n;
  }
  /** An NPC template's base speed: its own (or Debug's for its kind) × the shared scale. */
  function baseOf(t) {
    const k = `move.${kindOf(t)}`;
    const own = CL.tuning?.get(k) !== undefined && !CL.tuning.isDefault(k) ? CL.tuning.get(k) : t?.speed || 0;
    return own * tun('move.npcScale', 1);
  }
  /** Your speed before your size and the ground: base × cargo × Pathfinding and the horse at size `n`. */
  function playerRaw(c, n) {
    return tun('move.player', map().baseSpeed) * CL.trade.loadFactor(c) * CL.character.travelFactor(c, n);
  }
  /** A party's marching strength (a lord counts as one more). */
  const partyStrength = (p) => strengthOf(p.troops, p.lordId ? 1 : 0);

  /**
   * P12-11: an army's pace on open ground: the slowest member's base (yours too when it is your army)
   * × the size factor of everyone in it, once. Live, so joining, leaving and casualties count at once.
   */
  function armyPace(c, a) {
    const qs = CL.armies?.parties(c, a) || [];
    let n = qs.reduce((s, q) => s + partyStrength(q), 0);
    const raws = qs.map((q) => baseOf(template(q.template)));
    if (a.commander === 'player') {
      n += playerStrength(c);
      raws.push(playerRaw(c, n));
    }
    const slow = Math.min(...raws);
    return Number.isFinite(slow) ? slow * sizeFactor(n) : 0;
  }
  /** The army a party (or you, `p` null) leads on the march, if any. */
  function ledArmy(c, p) {
    if (!CL.armies || !c?.armies) return null;
    if (!p) {
      const a = CL.armies.mine(c);
      return a && a.phase !== 'rally' && CL.armies.parties(c, a).length ? a : null;
    }
    if (p.armyId == null) return null;
    const a = CL.armies.byId(c, p.armyId);
    return a && a.phase !== 'rally' && a.commander !== 'player' && CL.armies.lead(c, a) === p ? a : null;
  }
  /** P12-11: a speed on open ground, before the terrain: you (`p` null) or a party. */
  function paceOf(p = null, c = CL.campaign) {
    const a = ledArmy(c, p);
    if (a) return armyPace(c, a);
    if (!p) {
      const n = playerStrength(c);
      return playerRaw(c, n) * sizeFactor(n);
    }
    return baseOf(template(p.template)) * sizeFactor(partyStrength(p));
  }
  /**
   * P12-11: the one effective speed (map units a game hour) every travel rule uses: movement, pursuit,
   * retreat, route estimates, reinforcements. `p` null for you; `x`, `y` the ground (default: where it is).
   */
  function speedOf(p = null, c = CL.campaign, x = undefined, y = undefined) {
    const at = p || c.world;
    return paceOf(p, c) * map().terrain[terrainAt(x ?? at.x, y ?? at.y)];
  }

  /** GDD §3: your speed at a map point (P12-11: `speedOf` for you, on that ground). */
  function speedAt(x, y) {
    return speedOf(null, CL.campaign, x, y);
  }

  /**
   * Which battle map a fight at (x, y) uses (W-05a: the world's `battleMaps`): the one for the ground
   * there (forest, a river or ford, hills, marsh, mountain), otherwise the fort approach near a fort,
   * otherwise open country. On the Border March: the forest wilds in woodland, the courtyard near
   * Greywall or Ashgate, the open country elsewhere.
   */
  const FORT_RADIUS = 6;
  function battleMapAt(x, y) {
    // Large battlefields (V2-05); js/arena.js swaps in the one-screen maps with Battlefield: Small.
    const maps = map().battleMaps;
    const kind = maps[terrainAt(x, y)];
    if (kind) return kind;
    const nearFort = settlements().some((s) => s.type === 'fort' && mapDist(x, y, s.mapX, s.mapY) <= FORT_RADIUS);
    return nearFort ? maps.fort : maps.open;
  }

  // ---- Sites ----

  function siteActive(id) {
    return CL.campaign.day >= (world().sites[id]?.clearedUntil ?? 0);
  }

  // ---- Travel ----

  /** True when a map point sits on a settlement or site (whose label would collide). */
  function onLandmark(mx, my) {
    const near = (x, y) => mapDist(mx, my, x, y) < 3;
    return settlements().some((s) => near(s.mapX, s.mapY)) || Object.values(map().sites).some((s) => near(s.mapX, s.mapY));
  }

  /** Where a party is drawn on the canvas: beside a landmark it stands on, otherwise at its position. */
  function partyDrawPos(p) {
    const [x, y] = toScreen(p.x, p.y);
    if (!onLandmark(p.x, p.y)) return { x, y, crowded: false };
    // P12-04: the offset is in world scale, beside the landmark's miniature as it grows and shrinks.
    const m = CL.gfx?.worldmap && CL.mapView ? CL.gfx.worldmap.scaleOf('party', CL.mapView.state.zoom) : 1;
    // At detail zoom the settlement can grow much larger than the capped figure.
    const z = CL.mapView?.state.zoom || 1;
    const town = z > 2.4 && settlements().find((s) => mapDist(p.x, p.y, s.mapX, s.mapY) < 3);
    if (town) {
      const landmark = CL.gfx.worldmap.scaleOf(town.type, z);
      return { x: x + 40 * landmark + 10 * m, y: y + 9 * landmark, crowded: true };
    }
    return { x: x + 20 * m, y: y - 14 * m, crowded: true };
  }

  /** P17-26: half the width of a place's miniature, at scale 1 (js/art/map-landscape.js `settlement`). */
  const BESIDE = { town: 36, fort: 25, village: 27 };

  /**
   * P12-04: where your company is drawn: on its spot, or beside the settlement it is at (a world offset
   * that scales with the settlement's miniature). A tap there is a tap on that settlement, at any zoom.
   */
  function companyDrawPos() {
    const w = world();
    const [x, y] = toScreen(w.x, w.y);
    const s = w.location ? CL.content.get('settlements', w.location) : null;
    const scale = (kind) => (CL.gfx?.worldmap && CL.mapView ? CL.gfx.worldmap.scaleOf(kind, CL.mapView.state.zoom) : 1);
    const body = 16 * scale('company'); // the figures' middle, above their feet
    // A stopped company outside a gate may have no location, but should not stand inside a roof.
    // This is a draw offset only; the campaign coordinate and the original tap meaning stay intact.
    const z = CL.mapView?.state.zoom || 1;
    const place = s || (!CL.game?.travel && settlements().find((t) => mapDist(w.x, w.y, t.mapX, t.mapY) < ARRIVE_EPSILON));
    if (!place) return { x, y, at: null, body };
    const m = scale(place.type);
    // P17-26: clear of the houses at every zoom: half the place's width, then half your own.
    const half = BESIDE[place.type] ?? BESIDE.village;
    return { x: x - half * m - 10 * scale('company'), y: y + 8 * m, at: s, body };
  }

  /**
   * What is under canvas pixel (px, py), through the map camera: icons are drawn at a fixed size, so
   * the hit radius is the same 28 px at every zoom.
   */
  function targetAt(px, py) {
    // P17-03: the story's goal first, from a finger's width around it, unless another place is nearer to the tap.
    const goal = CL.mapView?.goalAt(px, py);
    if (goal) {
      const off = (x, y) => {
        const [sx, sy] = toScreen(x, y);
        return Math.hypot(px - sx, py - sy);
      };
      const mine = off(goal.x, goal.y);
      const others = [...settlements(), ...Object.values(map().sites)].filter((s) => s.id !== goal.id);
      if (!others.some((s) => off(s.mapX, s.mapY) < mine)) {
        const band = (CL.campaign.parties || []).find((p) => p.questTag && Math.hypot(p.x - goal.x, p.y - goal.y) < 0.5 && CL.sight.playerSees(CL.campaign, p));
        if (band) return { type: 'party', id: band.id, x: band.x, y: band.y };
        const type = CL.content.table('settlements')[goal.id] ? 'settlement' : map().sites[goal.id] ? 'site' : null;
        if (type) return { type, id: goal.id, x: goal.x, y: goal.y };
      }
    }
    // Moving parties first: they can stand on top of places. P13-T: a story band first among them (the
    // rescue's robbers win a tap on their marked hideout over a patrol passing through).
    const parties = [...(CL.campaign.parties || [])].sort((a, b) => Number(Boolean(b.questTag)) - Number(Boolean(a.questTag)));
    const view = CL.sight.view(CL.campaign); // P16-03: one sight for them all
    for (const p of parties) {
      if (!view.sees(p)) continue; // only parties the company can see (P7-04)
      const { x: sx, y: sy } = partyDrawPos(p);
      if (Math.hypot(px - sx, py - sy) <= HIT_RADIUS_PX * 0.8) return { type: 'party', id: p.id, x: p.x, y: p.y };
      // P13-04: a story band also answers on its own point, where its gold ring and the place it holds are
      // marked (the rescue's robbers on the hideout): a tap on the mark rides to them, not to the ground.
      const [tx, ty] = p.questTag ? toScreen(p.x, p.y) : [Infinity, Infinity];
      if (Math.hypot(px - tx, py - ty) <= HIT_RADIUS_PX * 0.8) return { type: 'party', id: p.id, x: p.x, y: p.y };
    }
    for (const s of settlements()) {
      const [sx, sy] = toScreen(s.mapX, s.mapY);
      if (Math.hypot(px - sx, py - sy) <= HIT_RADIUS_PX) return { type: 'settlement', id: s.id, x: s.mapX, y: s.mapY };
    }
    for (const st of Object.values(map().sites)) {
      const [sx, sy] = toScreen(st.mapX, st.mapY);
      if (Math.hypot(px - sx, py - sy) <= HIT_RADIUS_PX) return { type: 'site', id: st.id, x: st.mapX, y: st.mapY };
    }
    // P12-04: your company beside a settlement stands for it (it drew within reach of the settlement before).
    const me = companyDrawPos();
    if (me.at && Math.hypot(px - me.x, py - (me.y - me.body)) <= HIT_RADIUS_PX) return { type: 'settlement', id: me.at.id, x: me.at.mapX, y: me.at.mapY };
    const [x, y] = fromScreen(px, py);
    const [cx, cy] = clampToMap(x, y);
    return { type: 'point', id: null, x: cx, y: cy };
  }

  /** Start travelling toward a target. Clicking where you already stand arrives at once. */
  function travelTo(target) {
    const w = world();
    w.location = null;
    delete w.hidden; // setting off breaks the Hide stance (P7-04)
    CL.game.waiting = false;
    CL.game.travel = target;
    if (mapDist(w.x, w.y, target.x, target.y) <= ARRIVE_EPSILON) arrive(target);
    else {
      const e = CL.scout?.onSetOff(CL.campaign, target); // how long, and what is known on the way (P7-02)
      // A settlement's holder, and who has its gates (P8-02); a lord, and what they're doing (P8-01).
      const lp = target.type === 'party' ? CL.parties.find(CL.campaign, target.id) : null;
      const lord = lp?.lordId ? CL.lords.describe(CL.campaign, lp) : null;
      // P8-07: and the lord's top need ("Lord Hamon …: riding the bounds of their lands. He is short of men.").
      const need = lord?.need && lord.need !== 'content' ? ` ${CL.realm.person(lp.lordId, CL.campaign)?.gender === 'female' ? 'She' : 'He'} ${lord.need}.` : '';
      const size = lp ? CL.parties.sizeUp(CL.campaign, lp) : null; // P17-12: how many, and the odds in words
      const line = target.type === 'settlement' ? CL.realm.tapLine(target.id, CL.campaign) : lord ? `${lord.who}: ${lord.doing}.${need}${size ? ` ${size}` : ''}` : size;
      if (line) CL.ui.message(e ? `${e.text} ${line}` : line);
    }
  }

  function click(px, py) {
    if (CL.game.mode !== 'map' || CL.game.waitPlan) return;
    if (CL.tips?.looking?.()) return CL.ui.hideTip(true); // P17-06: a tap goes on
    travelTo(targetAt(px, py));
  }

  function stop() {
    if (CL.game.travel) {
      CL.game.travel = null;
      CL.ui.message('Halted');
    }
  }

  /** Advance travel by dt real seconds. Returns game hours spent. */
  /** A band caught the player during the last stretch of time: stop and face them. */
  function checkContact() {
    const g = CL.game;
    if (g.contactParty == null) return false;
    const id = g.contactParty;
    g.contactParty = null;
    g.waiting = false;
    CL.parties.open(id, { caught: true }); // they came at you: an ambush (V2-07)
    return true;
  }

  function update(dt) {
    const g = CL.game;
    if (g.waitPlan) return waitUpdate(dt);
    if (g.mode !== 'map') return 0;
    if (!g.travel) {
      if (!g.waiting) return 0;
      const hours = Math.min(dt, 0.1) * rate();
      CL.clock.advance(CL.campaign, hours, 'wait');
      CL.save.autosave(); // once per game day on the map
      checkContact();
      return hours;
    }
    const w = world();
    const t = g.travel;
    if (t.type === 'army') {
      // P9-05: ride with an army's banner: keep beside its commander, wherever it goes, until you ride elsewhere.
      const a = CL.armies?.byId(CL.campaign, t.id);
      const q = a && CL.armies.lead(CL.campaign, a);
      if (!q?.id) {
        g.travel = null;
        CL.ui.message('The army has broken up.');
        return 0;
      }
      [t.x, t.y] = CL.world.clampToMap(q.x + 1.2, q.y + 1.2, 2);
      if (mapDist(w.x, w.y, t.x, t.y) <= 0.3) {
        const hours = Math.min(dt, 0.1) * rate();
        CL.clock.advance(CL.campaign, hours, 'travel');
        CL.save.autosave();
        checkContact();
        return hours;
      }
    }
    if (t.type === 'party') {
      // Chase a moving party: aim at where it is now.
      const p = CL.parties.find(CL.campaign, t.id);
      if (!p) {
        g.travel = null;
        CL.ui.message('They have moved on.');
        return 0;
      }
      [t.x, t.y] = [p.x, p.y];
      if (mapDist(w.x, w.y, p.x, p.y) <= CL.parties.CONTACT) {
        arrive(t);
        return 0;
      }
    }
    const remaining = mapDist(w.x, w.y, t.x, t.y);
    const [px, py] = [w.x, w.y]; // where this stretch began (P13-02: the leash stops where the way was left)
    const speed = speedAt(w.x, w.y);
    let hours = Math.min(dt, 0.1) * rate();
    const step = speed * hours;
    if (step >= remaining) {
      hours = remaining / speed;
      w.x = t.x;
      w.y = t.y;
    } else {
      const k = step / remaining;
      w.x += (t.x - w.x) * k;
      w.y += (t.y - w.y) * k;
    }
    g.travelFace = Math.abs(t.x - w.x) > Math.abs((t.y - w.y) * aspect()) ? (t.x < w.x ? 'left' : 'right') : t.y < w.y ? 'up' : 'down';
    CL.clock.advance(CL.campaign, hours, 'travel');
    CL.save.autosave(); // once per game day on the map
    if (checkContact()) return hours;
    const off = CL.story.leash(CL.campaign, w.x, w.y, px, py);
    if (off) {
      [w.x, w.y] = [off.x, off.y]; // P13-02: off the opening's way: stopped once, where it left it; the next tap rides on
      g.travel = null;
      return hours;
    }
    if (w.x === t.x && w.y === t.y && t.type !== 'army') arrive(t);
    return hours;
  }

  /** Hours a journey would take from the current position (for UI hints and tests). */
  function estimateHours(x, y, samples = 40) {
    const w = world();
    let hours = 0;
    for (let i = 0; i < samples; i++) {
      const a = i / samples;
      const b = (i + 1) / samples;
      const [ax, ay] = [w.x + (x - w.x) * a, w.y + (y - w.y) * a];
      const [bx, by] = [w.x + (x - w.x) * b, w.y + (y - w.y) * b];
      hours += mapDist(ax, ay, bx, by) / speedAt((ax + bx) / 2, (ay + by) / 2);
    }
    return hours;
  }

  function arrive(t) {
    const g = CL.game;
    g.travel = null;
    if (t.type === 'settlement') {
      world().location = t.id;
      CL.save.write(); // GDD §13: autosave when entering a settlement
      const nudge = CL.portable.reminder();
      if (nudge) {
        const remind = () => CL.ui.message(nudge);
        if (root.setTimeout) root.setTimeout(remind, 1500); // after the arrival news has been read
        else remind(); // no timers (Node tests)
      }
      CL.diag.log('info', 'Entered settlement', { id: t.id, day: CL.campaign.day });
      CL.story.emit('enter', { settlement: t.id });
      CL.contracts.onArrive(CL.campaign, t.id); // deliveries and escorts are paid on arrival
      CL.happenings?.onArrive(CL.campaign, t.id); // what is going on here; a carried letter handed over (P7-08)
      CL.quartermaster?.act(CL.campaign); // wages set aside and food bought from the chest (V2-11)
      CL.merchant?.visit(CL.campaign); // the merchant trades its budget here (V2-12)
      CL.town.enterPlace(); // the settlement menu; walkable places offer "Walk the streets" from it
    } else if (t.type === 'party' && CL.parties.find(CL.campaign, t.id)?.detachment != null) {
      // One of your own detachments (P7-05): meeting it brings it back into the company.
      const d = CL.detachments.find(CL.campaign, CL.parties.find(CL.campaign, t.id).detachment);
      CL.game.mode = 'map';
      if (d) CL.detachments.merge(CL.campaign, d);
      CL.save.write();
    } else if (t.type === 'party') {
      // Riding up to the caravan you escort just puts you at its side.
      if (CL.parties.find(CL.campaign, t.id)?.escortTo) CL.ui.message('You ride beside the caravan.');
      else CL.parties.open(t.id);
    } else if (t.type === 'site') {
      if (siteActive(t.id)) {
        g.field = CL.site?.forSite(CL.campaign, t.id, t) ?? null; // P15-01: the land around the camp, and the field's seed
        g.siteId = t.id;
        g.partyId = null;
        g.caught = false;
        CL.encounter.begin(); // whatever the player chooses commits under this result ID
        CL.ui.changeMode('encounter');
      } else {
        const back = CL.party.dayNumber(world().sites[t.id].clearedUntil);
        CL.ui.message(`${site(t.id).name} lies empty. The reavers may return by day ${back}.`);
      }
    }
  }

  function leaveSettlement() {
    if (CL.story?.refuseLeave(CL.campaign)) return false; // P13-01: a story stage holds you here
    if (CL.drill?.open(CL.campaign)) CL.drill.skip(CL.campaign); // P17-08: off without the drill
    world().location = null;
    Object.assign(CL.game, { town: null, talk: null });
    CL.ui.changeMode('map');
  }

  function attackSite() {
    CL.parties.attack(); // shared encounter flow for sites and bands
  }

  /** P7-04: take or break the Hide stance (in a forest, standing still). */
  function toggleHide() {
    if (CL.game.waitPlan) return CL.sight.hidden(CL.campaign);
    const c = CL.campaign;
    const on = CL.sight.setHidden(c, !CL.sight.hidden(c));
    CL.ui.message(on ? 'Your company hides among the trees: much harder to spot until you set off.' : CL.sight.canHide(c) ? 'You come out of hiding.' : 'Hide in a forest, standing still.');
    return on;
  }

  /**
   * Open-ended waiting, until toggled off: the bots' way to watch for a party (players use the Wait
   * screen, P10-01).
   */
  function toggleWait() {
    const g = CL.game;
    if (g.mode !== 'map' || g.waitPlan) return;
    g.travel = null;
    g.waiting = !g.waiting;
    CL.ui.message(g.waiting ? 'Waiting… time passes.' : 'You break camp.');
  }

  // ---- P10-01: the Wait screen's wait ----

  /** "1 hour", "3 days and 5 hours", "less than an hour". */
  function span(hours) {
    const h = Math.round(hours);
    if (h < 1) return 'less than an hour';
    const d = Math.floor(h / 24);
    const r = h % 24;
    const part = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    return [d ? part(d, 'day') : '', r ? part(r, 'hour') : ''].filter(Boolean).join(' and ');
  }

  // ---- P17-12: a wait that never starves the company unasked, and one that ends when what it is for comes ----

  /** Everyone of the company's who is down wounded: soldiers and companions. @param {Campaign} c */
  const woundedOf = (c) => [...c.roster, ...(c.companion ? [c.companion] : []), ...(CL.retinue?.list(c) || [])].filter((s) => s.woundedUntil != null);

  /**
   * What the company could wait for here: the next of the wounded to be fit, and more men in the place it
   * stands beside. Each with the whole hours it takes. @param {Campaign} [c]
   */
  function waitGoals(c = CL.campaign) {
    const out = [];
    const whole = (days) => clamp(Math.ceil(days * 24 - 1e-6), 1, WAIT.maxHours);
    const hurt = woundedOf(c);
    if (hurt.length) out.push({ kind: 'wounded', hours: whole(Math.min(...hurt.map((s) => s.woundedUntil)) - c.day), text: 'Until a wounded soldier is fit' });
    const s = nearestSettlement(c.world.x, c.world.y, (x) => x.services.includes('recruit'));
    if (s && mapDist(c.world.x, c.world.y, s.mapX, s.mapY) <= WAIT.beside && CL.rights.may(c, 'player', 'recruit', s.id).ok) {
      const want = Math.min(CL.party.offerFull(s.id), CL.party.menHere(c, s.id) + CL.party.MORE_MEN);
      const days = CL.party.daysUntil(c, s.id, want);
      if (days) out.push({ kind: 'men', sid: s.id, want, hours: whole(days), text: `Until more men come to ${s.name}` });
    }
    return out;
  }

  /** A day of food or less. @param {Campaign} c */
  const lowFood = (c) => CL.upkeep.foodDays(c) < CL.upkeep.LOW_FOOD_DAYS + 1e-6;

  /** What a careful wait stops for before its next `h` hours: a payday you cannot meet. */
  function stopBefore(c, p, h) {
    if (!p.careful || CL.story?.openingOn(c) || p.payday === c.nextWagesDay || c.day + h / 24 + 1e-9 < c.nextWagesDay) return null;
    const o = CL.upkeep.outlook(c, h);
    return o.shortDay == null ? null : `wages of ${CL.count(o.wage, 'crown')} are due, and you have ${o.have}`;
  }

  /** And after them: food for less than a day, or what the wait was for. */
  function stopAfter(c, p) {
    const g = p.goal;
    if (g?.kind === 'wounded' && woundedOf(c).length < p.hurt) return { met: 'A wounded soldier is fit again.' };
    if (g?.kind === 'men' && CL.party.menHere(c, g.sid) >= g.want) return { met: `More men are ready to join in ${CL.content.get('settlements', g.sid).name}.` };
    if (!p.careful || CL.story?.openingOn(c)) return null;
    const low = lowFood(c);
    if (low && p.fed) return { why: 'only a day of food is left' };
    p.fed = !low; // it was low when you chose to wait on: that was on purpose
    return null;
  }

  /**
   * Begin a wait of `hours` (whole hours, 1 to 30 days) on the map. Returns false if it can't.
   * P17-12: `careful` (the Wait screen's) stops when food falls under a day and before wages you cannot
   * pay, unless that was so when it began; `goal` (from waitGoals) ends it when that has come.
   * @param {number} hours @param {{ careful?: boolean, goal?: any }} [opts]
   */
  function beginWait(hours, { careful = false, goal = null } = {}) {
    const g = CL.game;
    if (g.mode !== 'map' || g.waitPlan || !Number.isFinite(hours)) return false;
    g.travel = null;
    g.waiting = false;
    g.waitCut = null;
    g.waitPlan = { hours: clamp(Math.round(hours), 1, WAIT.maxHours), done: 0, phase: 'dusk', t: 0, cut: false };
    const c = CL.campaign;
    Object.assign(g.waitPlan, {
      careful,
      goal,
      hurt: woundedOf(c).length,
      fed: !lowFood(c),
      payday: (c.nextWagesDay - c.day) * 24 <= WAIT.step + 1e-6 ? c.nextWagesDay : null, // stopped here before, and going on
      stop: null,
    });
    CL.diag.log('info', 'Wait begun', { hours: g.waitPlan.hours, day: CL.campaign.day });
    return true;
  }

  /**
   * Run a wait on, a step at a time, for at most `budgetMs` of real time. Returns 'cut' when a party
   * reached you (CL.game.contactParty), 'done' when the time is up (or p.stop says why it ended sooner),
   * 'more' when the budget ran out.
   */
  function runWait(p, budgetMs = Number.POSITIVE_INFINITY) {
    const now = () => root.performance?.now?.() ?? Date.now();
    const t0 = now();
    while (p.done < p.hours - 1e-9) {
      const h = Math.min(WAIT.step, p.hours - p.done);
      const why = stopBefore(CL.campaign, p, h);
      if (why) p.stop = { why };
      if (p.stop) return 'done';
      CL.clock.advance(CL.campaign, h, 'wait');
      p.done += h;
      CL.save.autosave(); // once per game day, as on the road
      if (CL.game.contactParty != null) return 'cut';
      if (CL.game.mode !== 'map') return 'cut'; // something called you away (a ransom, a siege)
      p.stop = stopAfter(CL.campaign, p);
      if (p.stop) return 'done';
      if (now() - t0 >= budgetMs) return 'more';
    }
    return 'done';
  }

  /** How dark the screen is: fading out, dark while the time passes, fading back. */
  function fadeOf(p) {
    if (p.phase === 'dusk') return Math.min(1, p.t / WAIT.fade);
    if (p.phase === 'run') return 1;
    return Math.max(0, 1 - p.t / WAIT.fade);
  }

  /** The end of a wait: the time passed, or the party that cut it short. */
  function finishWait() {
    const g = CL.game;
    const p = g.waitPlan;
    if (!p) return null;
    g.waitPlan = null;
    CL.ui.setFade?.(0);
    const passed = span(p.done);
    CL.diag.log('info', 'Wait ended', { hours: p.done, of: p.hours, cut: p.cut });
    if (p.cut && g.contactParty != null) {
      g.waitCut = `Your wait is cut short after ${passed}.`;
      checkContact(); // the encounter opens for you to act
    } else if (p.cut) CL.ui.message(`Your wait is broken off after ${passed}.`);
    else if (p.stop?.why) CL.ui.message(p.done ? `You stop waiting after ${passed}: ${p.stop.why}.` : `You do not wait: ${p.stop.why}.`);
    else CL.ui.message(`${passed.charAt(0).toUpperCase()}${passed.slice(1)} ${Math.round(p.done) === 1 ? 'has' : 'have'} passed.${p.stop ? ` ${p.stop.met}` : ''}`);
    return p;
  }

  /** From update(): the wait's phases, a frame at a time. Returns the game hours spent. */
  function waitUpdate(dt) {
    const p = CL.game.waitPlan;
    const before = p.done;
    if (p.phase === 'run') {
      const r = runWait(p, WAIT.budgetMs);
      if (r !== 'more') Object.assign(p, { phase: 'dawn', t: 0, cut: r === 'cut' });
    } else {
      p.t += Math.min(dt, 0.1);
      if (p.phase === 'dusk' && p.t >= WAIT.fade) Object.assign(p, { phase: 'run', t: 0 });
      else if (p.phase === 'dawn' && p.t >= WAIT.fade) {
        finishWait();
        return p.done - before;
      }
    }
    CL.ui.setFade?.(fadeOf(p), clockLabel(undefined, { exact: true })); // the Wait screen keeps hours
    return p.done - before;
  }

  /** A whole wait at once, without the fades (tests and bots). Returns the finished plan. */
  function waitNow(hours, opts) {
    if (!beginWait(hours, opts)) return null;
    const p = CL.game.waitPlan;
    p.cut = runWait(p) === 'cut';
    return finishWait();
  }

  function nearestSettlement(x, y, predicate = () => true) {
    let best = null;
    for (const s of settlements().filter(predicate)) {
      const d = mapDist(x, y, s.mapX, s.mapY);
      if (!best || d < best.d) best = { s, d };
    }
    return best?.s || null;
  }

  /**
   * Called by party.endBattle inside the result transaction (before the save).
   * Victory clears the site for a while; defeat means capture and release near a settlement.
   */
  function onBattleResolved(win, siteId) {
    const w = world();
    if (win && siteId && w.sites[siteId]) {
      w.sites[siteId].clearedUntil = CL.campaign.day + site(siteId).respawnDays;
    }
    if (!win && CL.game.encounterDef?.siege?.side === 'attack') return; // P8-06b: thrown back from the walls, not captured
    if (!win && CL.game.encounterDef?.tutorial) {
      // P13-03 (D-P13g): the first fight lost: back at the start, the hideout waiting; no capture.
      const s = CL.content.table('settlements')[CL.story.resolve('@start')] || start();
      Object.assign(w, { x: s.mapX, y: s.mapY, location: null });
      CL.game.setBackAt = s.id;
      return;
    }
    if (!win) {
      CL.clock.pass(CL.campaign, 'capture'); // held captive, then released (data/world_map.js time.capture)
      const c = CL.campaign;
      // P8-01: a lord's captive is ransomed and let go at that lord's home.
      const lord = CL.lords?.captorOf(c);
      const s =
        (lord && settlement(CL.lords.homeOf(c, lord))) ||
        nearestSettlement(w.x, w.y, (x) => CL.realm.isKingdom(CL.realm.owner(x.id, c)) && CL.rights.may(c, 'player', 'shelter', x.id).ok) ||
        nearestSettlement(w.x, w.y, (x) => CL.realm.isKingdom(CL.realm.owner(x.id, c))) ||
        start();
      w.x = s.mapX;
      w.y = s.mapY;
      w.location = null;
      CL.game.releasedAt = s.id;
      CL.game.ransomedBy = lord;
    }
  }

  /** After the result screen: back to the map (and its release message after a capture). */
  function returnToMap() {
    const g = CL.game;
    g.siteId = null;
    g.partyId = null;
    CL.ui.changeMode('map');
    CL.ui.openRansom?.(); // a ransom offer waiting (P8-01)
    CL.ui.openGrant?.(); // a grant of land waiting (P8-05)
    if (g.setBackAt) {
      // P13-03: set back after the first fight, with the reminder and the guide's card.
      CL.ui.message(`You fall back to ${settlement(g.setBackAt).name}. Your wounded mend; ${CL.story.format('{cast:hideout}')} waits.`);
      g.setBackAt = null;
      CL.story.remind(CL.campaign);
    }
    if (g.releasedAt) {
      CL.ui.message(g.ransomedBy ? `${CL.realm.titled(g.ransomedBy, CL.campaign)} takes your ransom and lets you go outside ${settlement(g.releasedAt).name}.` : `Your captors release you outside ${settlement(g.releasedAt).name}.`);
      g.ransomedBy = null;
      g.releasedAt = null;
    }
  }

  /** Validate a saved world block; returns a clean copy or defaults. */
  function sanitize(d) {
    const s = defaultState();
    if (!d || typeof d !== 'object') return s;
    const num = (n) => typeof n === 'number' && Number.isFinite(n);
    if (num(d.x) && num(d.y)) {
      [s.x, s.y] = clampToMap(d.x, d.y);
    }
    s.location = d.location && CL.content.table('settlements')[d.location] ? d.location : null;
    if (d.hidden === true && !s.location) s.hidden = true; // the Hide stance (P7-04)
    for (const id of Object.keys(s.sites)) {
      const c = d.sites?.[id]?.clearedUntil;
      if (num(c) && c >= 0) s.sites[id].clearedUntil = c;
    }
    return s;
  }

  /** P12-06: the times of day when a world gives none (data/world_map.js `time.periods`). */
  const PERIODS = [
    { from: 0, name: 'Night' },
    { from: 4, name: 'Dawn' },
    { from: 8, name: 'Morning' },
    { from: 12, name: 'Afternoon' },
    { from: 16, name: 'Evening' },
    { from: 20, name: 'Late evening' },
  ];
  /** The world's times of day, or the defaults. */
  const periods = () => {
    const p = map().time?.periods;
    return Array.isArray(p) && p.length ? p : PERIODS;
  };
  /** The whole hours since the start, rounded a hair up (so 12.9999999 hours, a float's 13:00, is 13). */
  const hoursOf = (day) => Math.floor(day * 24 + 1e-7);
  /** The whole hour of the day, 0–23, as the clock shows it. */
  const hourOf = (day) => ((hoursOf(day) % 24) + 24) % 24;
  /** P12-06 (D-P12h): the time of day's name at `day`: "Afternoon". Words only, no rule reads it. */
  function periodOf(day = CL.campaign.day) {
    const h = (((day * 24 + 1e-7) % 24) + 24) % 24; // the hour with its minutes: a period may start at 6.5
    const list = periods();
    let name = list[0].name;
    for (const p of list) if (p.from <= h) name = p.name;
    return name;
  }
  /**
   * The clock in words: "Day 14, Afternoon" for the HUD; with `exact`, "Day 14, 13:00" (the time on
   * request, a courier's hour, the Wait screen).
   */
  function clockLabel(day = CL.campaign.day, { exact = false } = {}) {
    const when = exact ? `${String(hourOf(day)).padStart(2, '0')}:00` : periodOf(day);
    return `Day ${CL.party.dayNumber(hoursOf(day) / 24)}, ${when}`; // the day of that same hour
  }

  CL.world = {
    id,
    defaultId,
    bounds,
    clampToMap,
    inBounds,
    start,
    regionAt,
    regionIdAt,
    armies,
    VIEW,
    HIT_RADIUS_PX,
    rate,
    WAIT,
    map,
    toPx,
    fromPx,
    toScreen,
    fromScreen,
    aspect,
    partyDrawPos,
    companyDrawPos,
    mapDist,
    defaultState,
    sanitize,
    terrainAt,
    terrainOn,
    MAP_ASPECT_DEFAULT,
    speedAt,
    speedOf,
    paceOf,
    armyPace,
    sizeFactor,
    horseFade,
    strengthOf,
    playerStrength,
    baseOf,
    MOVE,
    battleMapAt,
    inPolygon, // P15-05: which forest a point lies in (js/site.js)
    siteActive,
    targetAt,
    travelTo,
    click,
    stop,
    update,
    estimateHours,
    leaveSettlement,
    attackSite,
    toggleWait,
    WAIT_STEP: WAIT.step,
    waitGoals,
    beginWait,
    waitNow,
    span,
    toggleHide,
    checkContact,
    nearestSettlement,
    onBattleResolved,
    returnToMap,
    clockLabel,
    periodOf,
    PERIODS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
