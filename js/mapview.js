// @ts-check
/* Crownless world-map camera (W-02): pan and zoom over the strategic map, kept apart from the rules.
 *
 * The map is laid out in "world pixels": CL.world.toPx, the 2.0 projection (1 map unit = 8.8 px
 * across and 4.96 px down, inside a margin of 40 × 22 px). The camera looks at a map point (cx, cy)
 * at a zoom factor:
 *
 *   screen = (worldPx − worldPx(cx, cy)) × zoom + canvas centre        toMap is its exact inverse
 *
 * At 1× on the 100 × 100 Border March the whole map exactly fills the 960 × 540 canvas, so the camera
 * can't move and the projection is 2.0's (the regression baseline). "Fit" is the zoom at which the
 * whole map (with its margin) fits the canvas: 1× today, about 0.5× once W-05 doubles the map. The
 * zoom runs from "fit" to 7× (the approved landscape uses 2× world pixels); along an axis where the map is smaller than the view
 * it is centred, and clamped only along axes where it is larger.
 *
 * P17-03: the HUD's panels lie over the map's edges (`CL.ui.mapPanels`; none in Node). `free` is the largest
 * rectangle clear of them: Centre, the following camera and the edge arrows use it. `frame` shows the company
 * and the story's goal together, each clear of every panel, when the map opens or the goal changes: at the
 * player's own zoom if it can, else at the nearest that does. That zoom is lent, never kept as a setting.
 *
 * Nothing here touches gameplay: distance, speed, contact and every rule use map units (CL.world).
 * The camera is transient (CL.mapView.state); only the zoom level is kept, as a device setting. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const screen = CL.view; // P17-23: the canvas in game pixels, wider on a phone held sideways

  const MAX_ZOOM = 7;
  const STEPS = [1, 1.6, 2.4, 4.2, 7]; // the + and − buttons step through "fit" and these
  const FOLLOW_BOX = 0.2; // the party is kept within ±20% of the canvas around its centre
  const FOLLOW_RATE = 5; // per second: how quickly the camera eases after the party
  const KEY_PAN = 520; // canvas px per second while an arrow key is held
  const LABEL_FADE = 0.75; // below this zoom only towns and capitals keep their names
  const EDGE_INSET = 16; // where edge markers sit, in canvas px from the edge

  const CLEAR = 24; // CSS px kept between a framed point and every panel (P17-03)
  const FRAME_AT = [0.55, 0.75, ...STEPS.slice(0, 3), 3.2, ...STEPS.slice(3)]; // the zooms a goal may be framed at: the farthest is still easy to read
  const ROOM = 150; // canvas px: how far from the middle of the free area a framed pair may sit before a closer zoom is tried
  const GOAL_FINGER = 22; // CSS px around the goal that a tap reaches it from: a finger's half width
  const GOAL_BOX = [19, 21, 19, 17]; // its ring as drawn, in canvas px: left, up, right, down (the pointer above it is inside CLEAR)
  const NO_PANELS = { list: [], k: 1 };

  // `framed`: held still on the 'goal' and the company, or on the 'company' alone; `lent`: at a zoom the framing chose.
  const state = { cx: 50, cy: 50, zoom: 1, following: true, framed: /** @type {string | null} */ (null), lent: false };
  let known = { campaign: null, goal: null }; // the goal this campaign's map last opened for
  let look = 0; // seconds until the goal is looked at again
  let lastMode = null;
  let lastTravel = null;
  let shown = null; // P17-06: a place pointed out on the ride: { x, y, to: { cx, cy } }
  let test = null; // the Debug panel's map drawing test, while it runs

  const view = () => CL.world.VIEW;
  /** The map's size in map units (its world package's `bounds`, W-04). */
  const size = () => CL.world.bounds();
  /** The whole map with its margin, in world pixels. */
  function extent() {
    const v = view();
    const s = size();
    return { w: 2 * v.x0 + s.w * v.sx, h: 2 * v.y0 + s.h * v.sy };
  }
  const round4 = (n) => Math.round(n * 1e4) / 1e4;
  /** The zoom at which the whole map fits the canvas (1 for today's map). */
  const fitZoom = () => Math.min(MAX_ZOOM, round4(Math.min(screen.w / extent().w, screen.h / extent().h)));
  const minZoom = () => fitZoom();
  const maxZoom = () => Math.max(MAX_ZOOM, fitZoom());
  /** "Fit" and the fixed steps above it: what + and − step through. */
  const levels = () => [...new Set([fitZoom(), ...STEPS.filter((z) => z > fitZoom())])];
  const clampZoom = (z) => Math.max(minZoom(), Math.min(maxZoom(), z));

  const toWorld = (mx, my) => CL.world.toPx(mx, my);
  const fromWorld = (px, py) => CL.world.fromPx(px, py);

  /** Map units → canvas pixels through the camera. */
  function toScreen(mx, my) {
    const [px, py] = toWorld(mx, my);
    const [ox, oy] = toWorld(state.cx, state.cy);
    return [(px - ox) * state.zoom + screen.w / 2, (py - oy) * state.zoom + screen.h / 2];
  }

  /** Canvas pixels → map units: the exact inverse of toScreen. */
  function toMap(sx, sy) {
    const [ox, oy] = toWorld(state.cx, state.cy);
    return fromWorld((sx - screen.w / 2) / state.zoom + ox, (sy - screen.h / 2) / state.zoom + oy);
  }

  /** The map area in view, in map units: { x0, y0, x1, y1 }. */
  function visibleRect() {
    const [x0, y0] = toMap(0, 0);
    const [x1, y1] = toMap(screen.w, screen.h);
    return { x0, y0, x1, y1 };
  }

  /** Keep the view on the map: centred along an axis the map doesn't fill, clamped along the others. */
  function clamp() {
    [state.cx, state.cy] = fromWorld(...clamped(...toWorld(state.cx, state.cy), state.zoom));
  }
  /** The nearest view centre to (ox, oy), in world pixels, that keeps the view on the map at `zoom`. */
  function clamped(ox, oy, zoom) {
    const e = extent();
    const half = { w: screen.w / 2 / zoom, h: screen.h / 2 / zoom };
    return [
      2 * half.w >= e.w ? e.w / 2 : Math.max(half.w, Math.min(e.w - half.w, ox)),
      2 * half.h >= e.h ? e.h / 2 : Math.max(half.h, Math.min(e.h - half.h, oy)),
    ];
  }

  // ---- P17-03: the free area, and framing ----

  /** The panels over the map, in canvas px, and canvas px per CSS px: { list: [{ x, y, w, h }], k }. */
  const panels = () => CL.ui?.mapPanels?.() || NO_PANELS;
  /** The space between two boxes (0 when they touch). */
  const gap = (a, b) => Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h));

  /** Is any of this box, in canvas px, under a panel? */
  const covered = (b) => panels().list.some((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h);

  let freeOf = null; // the panels `freeIs` was worked out for
  let freeIs = { x: 0, y: 0, w: screen.w, h: screen.h };
  /** The largest rectangle of the canvas with no panel in it. */
  function free() {
    const p = panels();
    if (p === freeOf) return freeIs;
    freeOf = p;
    const cut = (v, max) => Math.max(0, Math.min(max, v));
    const xs = [...new Set([0, screen.w, ...p.list.flatMap((b) => [cut(b.x, screen.w), cut(b.x + b.w, screen.w)])])].sort((a, b) => a - b);
    const ys = [...new Set([0, screen.h, ...p.list.flatMap((b) => [cut(b.y, screen.h), cut(b.y + b.h, screen.h)])])].sort((a, b) => a - b);
    let best = { x: 0, y: 0, w: 0, h: 0 };
    for (const x of xs) for (const x1 of xs) for (const y of ys) for (const y1 of ys) {
      if (x1 <= x || y1 <= y || (x1 - x) * (y1 - y) <= best.w * best.h) continue;
      if (!p.list.some((b) => b.x < x1 && b.x + b.w > x && b.y < y1 && b.y + b.h > y)) best = { x, y, w: x1 - x, h: y1 - y };
    }
    freeIs = best.w ? best : { x: 0, y: 0, w: screen.w, h: screen.h };
    return freeIs;
  }
  const freeMiddle = () => {
    const f = free();
    return [f.x + f.w / 2, f.y + f.h / 2];
  };

  /** The story's goal on the map: its first mark, or where its road leads; { id, x, y, name }, or null. */
  function goal() {
    const c = CL.campaign;
    if (!c?.story || !CL.story) return null;
    return CL.story.marks(c)[0] || CL.story.route(c)?.to || null;
  }
  const goalKey = (g) => (g ? `${g.quest || ''}:${g.id}` : null);
  /** Is this canvas point on the goal's mark, by a finger's width at least? The goal, or null. */
  function goalAt(px, py) {
    const g = goal();
    if (!g) return null;
    const [x, y] = toScreen(g.x, g.y);
    return Math.hypot(px - x, py - y) <= Math.max(28, GOAL_FINGER * panels().k) ? g : null;
  }

  /** The company's figures at `zoom`: { x, y } on the map, and the room they take around that point, in canvas px. */
  function companyPoint(zoom) {
    const w = party();
    const m = CL.gfx?.worldmap?.scaleOf('company', zoom) ?? 1;
    const was = state.zoom;
    state.zoom = zoom;
    const at = CL.world.companyDrawPos(); // beside a settlement when at one
    const [x, y] = toScreen(w.x, w.y);
    state.zoom = was;
    const [dx, dy] = [at.x - x, at.y - y];
    return { x: w.x, y: w.y, room: [16 * m - dx, 32 * m - dy, 16 * m + dx, 6 * m + dy] };
  }
  const goalPoint = (g) => ({ x: g.x, y: g.y, room: GOAL_BOX });
  /** Is a point's box (its room: left, up, right, down), with its spot at (sx, sy), on the canvas and clear of every panel? */
  function clearAt(sx, sy, /** @type {number[]} */ [l, u, r, d], p) {
    const b = { x: sx - l, y: sy - u, w: l + r, h: u + d };
    const edge = (CLEAR / 2) * p.k;
    if (b.x < edge || b.y < edge || b.x + b.w > screen.w - edge || b.y + b.h > screen.h - edge) return false;
    return p.list.every((q) => gap(b, q) >= CLEAR * p.k);
  }
  const isClear = (pt) => {
    const [sx, sy] = toScreen(pt.x, pt.y);
    return clearAt(sx, sy, pt.room, panels());
  };

  let placed = { key: '', of: null, at: null }; // the last answer: the loading screen and the idle painting ask again and again
  /**
   * Where to look so that every point is clear, with their middle as near to (nx, ny) on the canvas as can be:
   * the first of `zooms` that brings it within ROOM, or else the one that brings it nearest (at the map's edge). `pointsAt(zoom)` gives the points. { cx, cy, zoom }, or null.
   */
  function place(pointsAt, zooms, nx, ny) {
    const p = panels();
    const key = JSON.stringify([zooms, pointsAt(zooms[0]), nx, ny]);
    if (placed.key === key && placed.of === p) return placed.at;
    placed = { key, of: p, at: null };
    const STEP = 8;
    let nearest = null;
    for (const zoom of zooms) {
      const pts = pointsAt(zoom).map((q) => ({ at: toWorld(q.x, q.y), room: q.room }));
      const mean = (i) => (Math.min(...pts.map((q) => q.at[i])) + Math.max(...pts.map((q) => q.at[i]))) / 2;
      const [mx, my] = [mean(0), mean(1)];
      let best = null;
      for (let ty = 0; ty <= screen.h; ty += STEP) {
        for (let tx = 0; tx <= screen.w; tx += STEP) {
          const d = Math.hypot(tx - nx, ty - ny);
          if (best && d >= best.d) continue;
          const [ox, oy] = clamped(mx - (tx - screen.w / 2) / zoom, my - (ty - screen.h / 2) / zoom, zoom);
          if (pts.every((q) => clearAt((q.at[0] - ox) * zoom + screen.w / 2, (q.at[1] - oy) * zoom + screen.h / 2, q.room, p))) best = { d, ox, oy };
        }
      }
      if (best && (!nearest || best.d < nearest.d)) nearest = { ...best, zoom };
      if (nearest && nearest.d <= ROOM) break;
    }
    if (!nearest) return null;
    const [cx, cy] = fromWorld(nearest.ox, nearest.oy);
    placed.at = { cx, cy, zoom: nearest.zoom };
    return placed.at;
  }

  /** The zooms a goal may be framed at, the player's own first, then the nearest to it. */
  function frameZooms(own) {
    const all = FRAME_AT.filter((z) => z > fitZoom() && z !== own);
    return [own, ...all.sort((a, b) => Math.abs(Math.log(a / own)) - Math.abs(Math.log(b / own)))];
  }

  /** Show the company and the goal, both clear of every panel, at the first of `zooms` that can. False if none does. */
  function frame(g, zooms) {
    const at = place((z) => [companyPoint(z), goalPoint(g)], zooms, ...freeMiddle());
    if (!at) return false;
    Object.assign(state, at, { following: true, framed: 'goal', lent: state.lent || at.zoom !== state.zoom });
    return true;
  }

  /** Move the view by a drag of (dx, dy) canvas px: the map moves with the finger. */
  function panBy(dx, dy) {
    const [ox, oy] = toWorld(state.cx, state.cy);
    [state.cx, state.cy] = fromWorld(ox - dx / state.zoom, oy - dy / state.zoom);
    clamp();
  }

  /** Zoom by `factor` around canvas point (sx, sy), which stays still under the fingers or cursor. */
  function zoomAt(factor, sx = screen.w / 2, sy = screen.h / 2) {
    Object.assign(state, { framed: null, lent: false }); // the player's own zoom from here
    const [mx, my] = toMap(sx, sy);
    state.zoom = clampZoom(state.zoom * factor);
    const [px, py] = toWorld(mx, my);
    [state.cx, state.cy] = fromWorld(px - (sx - screen.w / 2) / state.zoom, py - (sy - screen.h / 2) / state.zoom);
    clamp();
  }

  /** Set a zoom level (around the canvas centre, or the party while following). */
  function setZoom(z) {
    if (state.following) {
      const was = state.framed === 'goal' ? goal() : null;
      Object.assign(state, { zoom: clampZoom(z), lent: false });
      if (!was || !frame(was, [state.zoom])) centre(true); // a framed goal stays in view if it can
    } else zoomAt(clampZoom(z) / state.zoom);
  }

  /** The next level up or down from the current zoom (+ and − buttons, keys). */
  function step(dir) {
    const ls = levels();
    const z = state.zoom;
    const next = dir > 0 ? ls.find((l) => l > z + 1e-3) : [...ls].reverse().find((l) => l < z - 1e-3);
    if (next == null) return false;
    setZoom(next);
    remember();
    return true;
  }

  /** The party's map position. */
  const party = () => CL.campaign?.world || { x: 50, y: 50 };

  /** Back to the party, at the player's own zoom, and follow it again. `borrow`: another zoom if a panel must cover it at theirs. */
  function centre(snap = true, borrow = false) {
    if (!snap) {
      if (!state.following) Object.assign(state, { following: true, framed: null });
      return clamp();
    }
    if (state.lent) restore();
    Object.assign(state, { following: true, framed: null });
    const [fx, fy] = freeMiddle();
    if (fx === screen.w / 2 && fy === screen.h / 2) [state.cx, state.cy] = [party().x, party().y];
    else {
      const [px, py] = toWorld(party().x, party().y);
      [state.cx, state.cy] = fromWorld(px - (fx - screen.w / 2) / state.zoom, py - (fy - screen.h / 2) / state.zoom);
    }
    clamp();
    // At the map's edge the view stops, and the middle may lie under a panel: then beside it.
    if (!panels().list.length || isClear(companyPoint(state.zoom))) return;
    const at = place((z) => [companyPoint(z)], borrow ? frameZooms(state.zoom) : [state.zoom], fx, fy);
    if (at) Object.assign(state, at, { framed: 'company', lent: at.zoom !== state.zoom });
  }

  /** The Centre button and C: the party; pressed again there, the party and the goal together. */
  function home() {
    const g = goal();
    if (g && state.following && state.framed !== 'goal' && frame(g, frameZooms(state.zoom))) return;
    centre(true, true);
  }

  /** Keep the party inside a central box, easing after it (a no-op while the whole map fits). */
  function follow(p, dt) {
    if (!state.following) return;
    const hasPanels = panels().list.length > 0;
    if (state.framed) {
      if (isClear(companyPoint(state.zoom))) return; // held still while the company is in the open
      state.framed = null;
    }
    const f = free();
    const [mx, my] = freeMiddle();
    const [sx, sy] = toScreen(p.x, p.y);
    const bx = Math.min(screen.w * FOLLOW_BOX, f.w * 0.35);
    const by = Math.min(screen.h * FOLLOW_BOX, f.h * 0.35);
    const over = (v, c, b) => (v > c + b ? v - (c + b) : v < c - b ? v - (c - b) : 0);
    const dx = over(sx, mx, bx);
    const dy = over(sy, my, by);
    const k = 1 - Math.exp(-FOLLOW_RATE * Math.max(0, dt));
    const [ox, oy] = toWorld(state.cx, state.cy);
    if (hasPanels) {
      // The map's edge can stop the view with the company under a panel: ease to the nearest view that clears it.
      const me = companyPoint(state.zoom);
      const [px, py] = toWorld(p.x, p.y);
      const [tx, ty] = clamped(ox + dx / state.zoom, oy + dy / state.zoom, state.zoom);
      const [ax, ay] = [(px - tx) * state.zoom + screen.w / 2, (py - ty) * state.zoom + screen.h / 2];
      const at = clearAt(ax, ay, me.room, panels()) ? null : place((z) => [companyPoint(z)], [state.zoom], Math.round(ax), Math.round(ay));
      if (at) {
        const [gx, gy] = toWorld(at.cx, at.cy);
        if (Math.hypot(gx - ox, gy - oy) * state.zoom < 1) Object.assign(state, { cx: at.cx, cy: at.cy, framed: 'company' });
        else [state.cx, state.cy] = fromWorld(ox + (gx - ox) * k, oy + (gy - oy) * k);
        return;
      }
    }
    if (!dx && !dy) return;
    [state.cx, state.cy] = fromWorld(ox + (dx * k) / state.zoom, oy + (dy * k) / state.zoom);
    clamp();
  }

  /** A manual pan or zoom: stop following until the next journey or Centre. */
  function release() {
    Object.assign(state, { following: false, framed: null });
  }

  /**
   * Where to point at a map point off the screen or under a panel: { x, y, angle } on the free area's edge,
   * or null when it is in view. For the contract target, quest bands and the party itself when panned away.
   */
  function edgeMarker(mx, my) {
    const [sx, sy] = toScreen(mx, my);
    if (sx >= 0 && sx <= screen.w && sy >= 0 && sy <= screen.h && !panels().list.some((b) => sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h)) return null;
    const f = free();
    const [fx, fy] = freeMiddle();
    const [dx, dy] = [sx - fx, sy - fy];
    const t = Math.min((f.w / 2 - EDGE_INSET) / Math.abs(dx || 1e-9), (f.h / 2 - EDGE_INSET) / Math.abs(dy || 1e-9));
    return { x: fx + dx * t, y: fy + dy * t, angle: Math.atan2(dy, dx) };
  }

  /** Whether a map point (within `margin` canvas px) is in view: the renderer's culling test. */
  function inView(mx, my, margin = 40) {
    const [sx, sy] = toScreen(mx, my);
    return sx >= -margin && sx <= screen.w + margin && sy >= -margin && sy <= screen.h + margin;
  }

  /** Names of minor places fade out when zoomed far out (towns and capitals keep theirs). */
  const showMinorLabels = () => state.zoom >= LABEL_FADE;

  /** The device's remembered zoom (W-02: a setting), within this map's range. */
  function restore() {
    // The player's own zoom, or the world's opening one (W-04 `view.zoom`) until they pick one.
    state.zoom = clampZoom(Number(CL.settings?.get('mapZoom')) || CL.world.map().view?.zoom || 1);
    state.lent = false;
  }

  /** Keep the current zoom as the device setting (after a gesture, not on every frame of it). */
  function remember() {
    if (state.lent) return; // P17-03: a zoom the framing chose is not the player's
    const z = Math.round(state.zoom * 100) / 100;
    if (CL.settings && CL.settings.get('mapZoom') !== z) CL.settings.set('mapZoom', z);
  }

  /** Arrow keys pan on desktop (WASD stays for battle). */
  function keyPan(dt) {
    const h = CL.game.hold || {};
    const dx = (h.ArrowRight ? 1 : 0) - (h.ArrowLeft ? 1 : 0);
    const dy = (h.ArrowDown ? 1 : 0) - (h.ArrowUp ? 1 : 0);
    if (!dx && !dy) return;
    release();
    panBy(-dx * KEY_PAN * dt, -dy * KEY_PAN * dt);
  }

  /**
   * P17-03: look at the party, or at it and the goal. A new goal may change the zoom; one the map has opened on
   * before keeps the player's. A campaign just loaded has no new goal for a player who has a zoom of their own.
   */
  function openOn() {
    restore();
    const g = goal();
    if (known.campaign !== CL.campaign) known = { campaign: CL.campaign, goal: CL.settings?.get('mapZoom') ? goalKey(g) : null };
    if (!g || !frame(g, goalKey(g) !== known.goal ? frameZooms(state.zoom) : [state.zoom])) centre(true, true);
  }

  /** On the map: a quest's step that names another goal shows it, and a panel that has grown toward it or the company moves the view at once. */
  let framedFor = null; // the panels the goal was last framed clear of
  function watchGoal(dt) {
    if (panels() !== framedFor) {
      framedFor = panels();
      const g = state.framed === 'goal' ? goal() : null;
      if (g && !(isClear(goalPoint(g)) && isClear(companyPoint(state.zoom)))) frame(g, frameZooms(state.zoom));
    }
    look -= dt;
    if (look > 0) return;
    look = 0.25;
    const g = goal();
    const key = goalKey(g);
    if (key !== known.goal) {
      known.goal = key;
      if (g) frame(g, frameZooms(state.zoom));
    }
  }

  /** P17-06: the company and a place asked about, both in view if they can be; else the place. */
  function lookAt(spot) {
    if (frame(spot, frameZooms(state.zoom))) return;
    release();
    Object.assign(state, { cx: spot.x, cy: spot.y });
    clamp();
  }

  /** P17-06: turn the view to a place for a while, clear of the panels; null: back to where it was looking. */
  function show(at) {
    if (!at) {
      if (shown) openOn();
      shown = null;
      return;
    }
    const to = place(() => [{ x: at.x, y: at.y, room: GOAL_BOX }], [state.zoom], ...freeMiddle());
    shown = { x: at.x, y: at.y, to: to || { cx: at.x, cy: at.y } };
    if (CL.settings?.get('reducedEffects')) Object.assign(state, { cx: shown.to.cx, cy: shown.to.cy });
  }
  /** The view eases to the place shown. */
  function turn(dt) {
    const k = 1 - Math.exp(-FOLLOW_RATE * Math.max(0, dt));
    const [ox, oy] = toWorld(state.cx, state.cy);
    const [tx, ty] = toWorld(shown.to.cx, shown.to.cy);
    [state.cx, state.cy] = fromWorld(ox + (tx - ox) * k, oy + (ty - oy) * k);
    clamp();
  }

  /** P16-06: what the map will show when it opens (`update` below), without moving the camera: { zoom, rect }. */
  function openingView() {
    const was = { ...state };
    openOn();
    const out = { zoom: state.zoom, rect: visibleRect() };
    Object.assign(state, was);
    return out;
  }

  /** P16-09: draw with the camera where the map will open, then put it back. */
  function atOpening(fn) {
    const was = { ...state };
    openOn();
    try {
      fn();
    } finally {
      Object.assign(state, was);
    }
  }

  /** Once per frame: on entering the map look at the party; resume following when a journey starts. */
  function update(dt) {
    const g = CL.game;
    if (g.mode !== lastMode) {
      if (g.mode === 'map' && lastMode !== 'map') {
        shown = null;
        CL.ui?.readyMapHud?.(); // P17-05: the panels as they will stand, or the first frame is framed clear of the last screen's
        openOn();
        known.goal = goalKey(goal());
        framedFor = panels();
      }
      lastMode = g.mode;
    }
    if (g.mode !== 'map') return;
    if (g.travel && g.travel !== lastTravel) centre(false); // a new journey: follow again
    lastTravel = g.travel;
    if (test) return runTest(dt);
    if (shown) return turn(dt);
    keyPan(dt);
    watchGoal(dt);
    follow(party(), dt);
  }

  /** Forget the camera (a new or loaded game): the next map visit starts on the party. */
  function reset() {
    lastMode = null;
    lastTravel = null;
    shown = null;
    known = { campaign: null, goal: null };
    Object.assign(state, { cx: 50, cy: 50, following: true, framed: null });
    restore();
  }

  // ---- The Debug panel's map drawing test (W-02): fps and drawing time at "fit" and the maximum zoom ----

  const TEST_SECONDS = 4;

  /** Start it: the whole map at "fit", then the maximum zoom while panning around. `done(result)` at the end. */
  function startTest(done) {
    test = { phase: 0, t: 0, saved: { ...state }, done, runs: [] };
    beginPhase();
  }

  function beginPhase() {
    const zoom = test.phase === 0 ? fitZoom() : maxZoom();
    test.run = { zoom, frames: 0, draw: 0, sim: 0, worst: 0, seconds: 0 };
    test.t = 0;
    state.zoom = zoom;
    state.following = false;
  }

  /** The camera circles the map so the cache, culling and drawing are all exercised. */
  function runTest(dt) {
    test.t += dt;
    const s = size();
    const a = (test.t / TEST_SECONDS) * Math.PI * 2;
    state.cx = s.w / 2 + Math.cos(a) * s.w * 0.35;
    state.cy = s.h / 2 + Math.sin(a) * s.h * 0.35;
    clamp();
  }

  /** The main loop reports each frame's cost while the test runs. */
  function testFrame(simMs, drawMs, dt) {
    if (!test) return;
    const r = test.run;
    r.frames++;
    r.sim += simMs;
    r.draw += drawMs;
    r.worst = Math.max(r.worst, dt * 1000);
    r.seconds += dt;
    if (test.t < TEST_SECONDS) return;
    test.runs.push({ zoom: r.zoom, fps: Math.round(r.frames / Math.max(0.001, r.seconds)), drawMs: Number((r.draw / Math.max(1, r.frames)).toFixed(2)), simMs: Number((r.sim / Math.max(1, r.frames)).toFixed(2)), worstFrameMs: Math.round(r.worst) });
    if (++test.phase < 2) return beginPhase();
    const { saved, done, runs } = test;
    test = null;
    Object.assign(state, saved);
    clamp();
    done?.({ runs, canvas: CL.render?.backingScale?.() ?? 1, textSize: CL.settings?.get('textSize') ?? 'normal' });
  }

  const testing = () => Boolean(test);

  CL.mapView = {
    MAX_ZOOM,
    STEPS,
    LABEL_FADE,
    state,
    extent,
    fitZoom,
    minZoom,
    maxZoom,
    levels,
    toScreen,
    toMap,
    visibleRect, openingView, atOpening,
    clamp,
    panBy,
    zoomAt,
    setZoom,
    step,
    centre,
    home,
    free,
    covered,
    goal,
    goalAt,
    frame,
    frameZooms,
    follow,
    release,
    edgeMarker,
    inView,
    showMinorLabels,
    restore,
    remember,
    update,
    reset,
    lookAt,
    show,
    shown: () => shown,
    startTest,
    testFrame,
    testing,
  };
})(typeof window !== 'undefined' ? window : globalThis);
