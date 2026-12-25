/* Crownless performance diagnostics (P16-00, D-P16g): Debug → Performance.
 *
 * A stage profiler (begin/end marks around the big parts of a frame, active only while a test runs),
 * counters, and short fixed scenes (Quick and Full suites, or one scene) whose report the owner copies
 * on the phone and pastes back. Nothing here changes gameplay, timing or what is drawn: the marks only
 * read the clock, and a scene puts the campaign, the game state, the battle size and the camera back
 * exactly afterwards. Nothing is saved but the last five reports, on the device (never in the save).
 * P16-00b: while a test runs no save is written, taps and keys on the game are ignored, a scene the phone
 * interrupted is marked and played once more, and a suite ends with its first scene again (had the phone settled?).
 * The same suite runs headless from scripts/phone-suite.js. Loads right after core.js. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const now = () => root.performance.now();

  // ---- The profiler ----

  /**
   * `on` is true only while a Performance test measures a frame. Off, begin/end/count return at once:
   * no clock read, no allocation, nothing kept (tests/perf-suite.test.js).
   */
  const prof = { on: false, unbalanced: 0 };
  const stack = []; // [name, start, childMs] triples, innermost last
  let frameStages = new Map(); // this frame's self time by stage
  let counts = new Map(); // this scene's counters
  let gauges = new Map(); // this frame's gauges (last value)

  function begin(name) {
    if (!prof.on) return;
    stack.push(name, now(), 0);
  }

  function end(name) {
    if (!prof.on) return;
    let n = stack.length;
    if (n < 3 || stack[n - 3] !== name) {
      // A mark left open (an early return or an exception inside): close back to `name`, or drop this end.
      prof.unbalanced++;
      let i = n - 3;
      while (i >= 0 && stack[i] !== name) i -= 3;
      if (i < 0) return;
      while (stack.length > i + 3) closeTop();
      n = stack.length;
    }
    closeTop();
  }

  /** Close the innermost mark: its self time (minus its children's) to its stage, its whole time to the parent's children. */
  function closeTop() {
    const child = stack.pop();
    const start = stack.pop();
    const name = stack.pop();
    const ms = now() - start;
    frameStages.set(name, (frameStages.get(name) || 0) + ms - child);
    if (stack.length) stack[stack.length - 1] += ms;
  }

  function count(name, n = 1) {
    if (!prof.on) return;
    counts.set(name, (counts.get(name) || 0) + n);
  }

  function gauge(name, v) {
    if (!prof.on) return;
    gauges.set(name, v);
  }

  // ---- The scenes ----

  // P15-02's spots on the built-in map whose land makes each field (scripts/bench-browser.js LAND).
  const LAND = { open: [160, 20, 0], forest: [70, 80, 0], river: [110.5, 95, 0], village: [105, 72.5, Math.PI / 2] };
  const TOWN_WALK = [
    [300, 390],
    [660, 390],
    [480, 330],
    [380, 420],
    [600, 330],
  ];

  /**
   * Every scene: `id`, a short `label`, `kind` (battle, map, town), `quick` (in the Quick test), and what it
   * sets up. Battles: `size`, `land` (a generated field from the land at that spot) or `fixed` (the
   * benchmark's grown open field), `small` (the one-screen field), `scenario` (debug.js benchDef's),
   * `siege`, `zoom` (battle zoom). Map: `zoom` ('fit' or a number), `pan`, `parties`, `armies`, `cold`,
   * `path` (zooming in and out by ZOOM_PATH over Stonebridge),
   * `travel` (the parties at the Fast map speed; without it, `parties` runs a day a second: a stress).
   * New scenes go at the end: a scene's place gives its seed.
   */
  const SCENES = [
    { id: 'battle-open-40', label: 'Battle 40 mixed, open field (Large)', kind: 'battle', quick: true, size: 40, land: 'open' },
    { id: 'battle-small-40', label: 'Battle 40 mixed, Small field', kind: 'battle', quick: true, size: 40, land: 'open', small: true },
    { id: 'battle-mounted-40', label: 'Battle 40, the hero mounted', kind: 'battle', quick: true, size: 40, land: 'open', scenario: 'mounted' },
    { id: 'battle-open-200', label: 'Battle 200 mixed, open field', kind: 'battle', quick: true, size: 200, land: 'open' },
    { id: 'siege-60', label: 'Siege assault 60', kind: 'battle', quick: true, size: 60, siege: true },
    { id: 'map-fit', label: 'Map at fit', kind: 'map', quick: true, zoom: 'fit' },
    { id: 'map-2.4', label: 'Map 2.4×, panning', kind: 'map', quick: true, zoom: 2.4, pan: true },
    { id: 'map-7', label: 'Map 7×, panning', kind: 'map', quick: true, zoom: 7, pan: true },
    { id: 'map-cold', label: 'First map open (cold)', kind: 'map', quick: true, zoom: 'player', cold: true },
    { id: 'town-walk', label: 'Town street walk (Stonebridge)', kind: 'town', quick: true, town: 'stonebridge' },
    { id: 'battle-forest-40', label: 'Battle 40, forest field', kind: 'battle', size: 40, land: 'forest' },
    { id: 'battle-river-40', label: 'Battle 40, river field', kind: 'battle', size: 40, land: 'river' },
    { id: 'battle-village-40', label: 'Battle 40, village field', kind: 'battle', size: 40, land: 'village' },
    { id: 'battle-archers-100', label: 'Battle 100, archers', kind: 'battle', size: 100, land: 'open', scenario: 'archers' },
    { id: 'battle-fixed-40', label: 'Battle 40, fixed open field (control)', kind: 'battle', size: 40, fixed: true },
    { id: 'battle-zoom-0.75', label: 'Battle 40, zoom 0.75×', kind: 'battle', size: 40, land: 'open', zoom: 0.75 },
    { id: 'battle-zoom-1.5', label: 'Battle 40, zoom 1.5×', kind: 'battle', size: 40, land: 'open', zoom: 1.5 },
    { id: 'map-4.2', label: 'Map 4.2×, still', kind: 'map', zoom: 4.2 },
    { id: 'map-4.2-pan', label: 'Map 4.2×, panning', kind: 'map', zoom: 4.2, pan: true },
    { id: 'map-parties-80', label: 'Map 2.4×, 80 parties (stress: a day a second)', kind: 'map', zoom: 2.4, pan: true, parties: 80 },
    { id: 'map-parties-200', label: 'Map 2.4×, 200 parties (stress: a day a second)', kind: 'map', zoom: 2.4, pan: true, parties: 200 },
    { id: 'map-armies', label: 'Map 2.4×, the four armies (stress: a day a second)', kind: 'map', zoom: 2.4, pan: true, parties: 40, armies: true },
    { id: 'trip-battle-cold', label: 'Round trip 1: battle 40 (art caches cold)', kind: 'battle', size: 40, land: 'open', trip: true, dropCaches: true },
    { id: 'trip-map', label: 'Round trip 2: map 2.4×', kind: 'map', zoom: 2.4, pan: true, trip: true },
    { id: 'trip-town', label: 'Round trip 3: town walk', kind: 'town', town: 'stonebridge', trip: true },
    { id: 'trip-battle-warm', label: 'Round trip 4: battle 40 again (warm)', kind: 'battle', size: 40, land: 'open', trip: true },
    { id: 'map-travel-80', label: 'Map 2.4×, 80 parties at Fast speed', kind: 'map', quick: true, zoom: 2.4, pan: true, parties: 80, travel: true },
    { id: 'map-travel-200', label: 'Map 2.4×, 200 parties at Fast speed', kind: 'map', zoom: 2.4, pan: true, parties: 200, travel: true },
    { id: 'map-zoom-cold', label: 'Map zooming in and out (nothing painted yet)', kind: 'map', quick: true, zoom: 'fit', path: true, cold: true },
    { id: 'map-zoom', label: 'Map zooming in and out (again)', kind: 'map', quick: true, zoom: 'fit', path: true },
  ];
  const TIMES = { quick: { warm: 3, seconds: 10 }, full: { warm: 3, seconds: 12 } };
  const SEED = 16000; // each scene's Math.random seed: SEED + its index in SCENES
  const SETTLED = 0.2; // the first scene's work a frame, played again at the end, may differ by this much
  const PAN_PERIOD = 12; // seconds for the map camera's circle (about a screen a second at 7×)

  // P16-07: a hand's zooming, in seconds: fit, in to 2.4×, a rest, in to 7×, a rest, all the way out, a rest.
  const ZOOM_PATH = [[0, 0], [1.2, 2.4], [2.4, 2.4], [3.6, 7], [4.8, 7], [6.6, 0], [8, 0]];
  /** The zoom `t` seconds into that path (0 in the path means `fit`), even in steps of times, as a pinch is. */
  function zoomAlong(t, fit) {
    const at = t % ZOOM_PATH[ZOOM_PATH.length - 1][0];
    const i = Math.max(1, ZOOM_PATH.findIndex(([s]) => s > at));
    const [[t0, a], [t1, b]] = [ZOOM_PATH[i - 1], ZOOM_PATH[i]];
    const [from, to] = [Math.max(fit, a), Math.max(fit, b)];
    return from * (to / from) ** ((at - t0) / (t1 - t0));
  }

  const sceneById = (id) => SCENES.find((s) => s.id === id) || null;
  const suiteScenes = (suite) => (suite === 'quick' ? SCENES.filter((s) => s.quick) : SCENES.slice());
  /** The estimated time of a suite, in seconds (setup included), for the buttons. */
  const estimate = (suite) => {
    const t = TIMES[suite === 'full' ? 'full' : 'quick'];
    return (suiteScenes(suite).length + 1) * (t.warm + t.seconds + 1.5);
  };

  /** Mulberry32 (as the tests' loader): each scene's fixed seed. */
  function mulberry(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- The run ----

  let run = null; // the suite while it runs
  let lastReport = null; // the newest report (also in the device's last five)
  let pendingCamera = null; // the map camera to put back after the map view's own return

  const running = () => Boolean(run);

  /**
   * Everything a scene may touch, kept to put back: the campaign (as JSON), the game state's own fields
   * (shallowly), the battle size, Math.random and the map camera. Settings are never changed.
   */
  function snapshot() {
    const g = CL.game;
    return {
      campaign: JSON.stringify(CL.campaign),
      game: { ...g },
      cap: CL.combat.BATTLE.activeCap,
      random: Math.random,
      camera: { ...CL.mapView.state },
      mode: g.mode,
    };
  }

  /** Put the campaign back in place (the same object, as the map stress test does). */
  function restoreCampaign(json) {
    const c = CL.campaign;
    const back = JSON.parse(json);
    for (const k of Object.keys(c)) delete c[k];
    Object.assign(c, back);
  }

  /** Put everything back as `was` kept it. */
  function restore(was) {
    Math.random = was.random;
    CL.combat.setActiveCap(was.cap);
    restoreCampaign(was.campaign);
    const g = CL.game;
    for (const k of Object.keys(g)) if (!(k in was.game)) delete g[k];
    Object.assign(g, was.game);
    g.mode = null; // so changeMode below redraws its screen
    CL.ui.changeMode(was.mode);
    Object.assign(CL.mapView.state, was.camera);
    pendingCamera = was.mode === 'map' ? { ...was.camera } : null; // the map view re-centres on its return: after that
  }

  /**
   * Start a suite: 'quick', 'full' or one scene's id. `opts.seconds` / `opts.warm` shorten it (the
   * headless runner and the tests); `opts.scenes` picks scenes by id. From the map, a town or its menu.
   * @param {string} suite @param {{ seconds?: number, warm?: number, scenes?: string[], done?: (report: any) => void, fromUi?: boolean }} [opts]
   */
  function start(suite = 'quick', opts = {}) {
    if (run) return false;
    const mode = CL.game.mode;
    if (!['map', 'settlement', 'town'].includes(mode)) {
      CL.ui.message('Open the world map or a town first');
      return false;
    }
    const one = sceneById(suite);
    const list = opts.scenes ? opts.scenes.map(sceneById).filter(Boolean) : one ? [one] : suiteScenes(suite);
    if (!list.length) return false;
    const t = TIMES[suite === 'full' ? 'full' : 'quick'];
    if (CL.campaign?.character) CL.save.write(); // P16-00b: the campaign as it stands; nothing is saved until the test is over
    const queue = list.map((def) => ({ def }));
    const settle = !one && !opts.scenes;
    if (settle) queue.push({ def: list[0], again: true });
    run = {
      suite: one ? `one:${one.id}` : opts.scenes ? 'custom' : suite,
      queue,
      total: queue.length,
      held: false,
      wake: null,
      rows: [],
      warm: opts.warm ?? t.warm,
      seconds: opts.seconds ?? t.seconds,
      was: snapshot(),
      began: now(),
      scene: null,
      next: true,
      done: opts.done || null,
      fromUi: Boolean(opts.fromUi),
    };
    CL.diag.log('info', 'Performance test started', { suite: run.suite, scenes: list.map((s) => s.id) });
    keepAwake();
    return true;
  }

  /** Keep the screen on while a test runs, where the browser can (asked again when the page comes back). */
  function keepAwake() {
    const r = run;
    const ask = root.navigator?.wakeLock?.request?.('screen');
    ask?.then?.(
      (lock) => {
        if (run === r) r.wake = lock;
        else lock.release?.();
      },
      () => {}, // refused (a low battery): the test runs anyway
    );
  }

  /** From js/input.js: the phone broke into the scene (the page hidden). It is marked, and played once more. */
  function interrupt(why) {
    if (run?.scene && !run.scene.interrupted) run.scene.interrupted = why;
  }

  /** From js/input.js: held upright, a test waits; the scene it broke into is played again. @param {boolean} on */
  function hold(on) {
    if (!run) return;
    run.held = on;
    if (on) interrupt('the phone was turned upright');
  }

  // While a test runs, the player's own taps and keys never reach the game (they would walk the map or start
  // the clock). The Debug button and its panel still work, for Stop; so does Escape. Script events pass.
  const BLOCKED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown'];
  function blockInput(e) {
    if (!run || !e.isTrusted) return;
    if (e.type === 'keydown' && e.key === 'Escape') stop('stopped');
    else if (e.target?.closest?.('#cheatPanel, #cheatBtn')) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  }

  /** Stop: put everything back; with `why`, the rows so far still make a report (marked stopped). */
  function stop(why = 'stopped') {
    if (!run) return null;
    return finish(why);
  }

  /** From the main loop, before the simulation: start a scene, script its camera, end it on time. @param {number} dt */
  function frameStart(dt) {
    if (stack.length) {
      prof.unbalanced++;
      stack.length = 0;
    }
    if (!run || run.held) return;
    if (run.scene?.interrupted) run.next = true;
    if (run.next) {
      run.next = false;
      if (run.scene) endScene();
      if (!run.queue.length) return finish(null);
      return beginScene(run.queue.shift());
    }
    const s = run.scene;
    const g = CL.game;
    // A paused battle (the player's pause) holds the scene's clock: nothing is measured while it waits.
    if (s.def.kind === 'battle' && (g.paused || g.overview)) {
      s.began += dt * 1000;
      if (s.measureBegan != null) s.measureBegan += dt * 1000; // or the wait would count against the fps
      prof.on = false;
      return;
    }
    if (g.mode !== s.def.kind) {
      // The scene's screen was left (the battle ended, an encounter on the map, the town's gate): end it here.
      s.endedEarly = s.endedEarly || `left the ${s.def.kind} (now ${g.mode})`;
      run.next = true;
      prof.on = false;
      return;
    }
    const t = (now() - s.began) / 1000;
    if (s.phase === 'warm' && t >= s.warm) {
      s.phase = 'measure';
      s.measureBegan = now();
      s.cacheAt = cacheNow();
      counts = new Map(); // the warm-up's counts stay out of the measured part's
    }
    if (s.phase === 'measure' && t >= s.warm + s.seconds) {
      if (s.def.kind === 'battle' && g.mode === 'battle') CL.party.endBattle(true); // a practice battle: the hook below takes it
      run.next = true;
      prof.on = false;
      return;
    }
    script(s, t);
    frameStages = new Map();
    gauges = new Map();
    prof.on = true;
    begin('frame');
  }

  /** From the main loop, after drawing: the frame's numbers into the scene. */
  function frameEnd(dt, simMs, drawMs) {
    if (pendingCamera && !run && CL.game.mode === 'map') {
      Object.assign(CL.mapView.state, pendingCamera);
      CL.mapView.clamp();
      pendingCamera = null;
    }
    if (!run || !prof.on) return;
    end('frame');
    prof.on = false;
    const s = run.scene;
    if (!s) return;
    const acc = s.phase === 'measure' ? s.acc : s.warmAcc;
    const ms = dt * 1000;
    if (s.firstFrame == null) {
      // The scene's first measured frame: for the cold map, the first open itself (its own work, not dt).
      s.firstFrame = { simMs: Number(simMs.toFixed(2)), drawMs: Number(drawMs.toFixed(2)), stages: top(frameStages, 4, 1) };
      if (s.def.cold) {
        s.began = now(); // the warm-up starts after the cold open, so its long frame stays out of the measured part
        s.prevWorst = null;
        return;
      }
    }
    acc.frames.push(ms);
    acc.sim.push(simMs);
    acc.draw.push(drawMs);
    let worstStage = null;
    let worstMs = -1;
    for (const [name, v] of frameStages) {
      acc.stages.set(name, (acc.stages.get(name) || 0) + v);
      if (name !== 'frame' && v > worstMs) [worstStage, worstMs] = [name, v];
    }
    // dt is the time since the last frame began: the last frame's work, so its stage is the last frame's.
    const prev = s.prevWorst;
    if (prev && ms > acc.slowest.ms) acc.slowest = { ms, stage: prev.stage, stageMs: prev.ms };
    s.prevWorst = { stage: worstStage, ms: worstMs };
    for (const [name, v] of gauges) {
      const g = acc.gauges.get(name) || { sum: 0, n: 0, max: 0 };
      g.sum += v;
      g.n++;
      g.max = Math.max(g.max, v);
      acc.gauges.set(name, g);
    }
  }

  const blankAcc = () => ({ frames: [], sim: [], draw: [], stages: new Map(), gauges: new Map(), slowest: { ms: 0, stage: null, stageMs: 0 } });

  function beginScene({ def, retry = false, again = false }) {
    const was = run.was;
    const g = CL.game;
    Math.random = was.random; // set up with the real one restored first, then the scene's seed
    restoreCampaign(was.campaign); // every scene starts from the same campaign
    CL.combat.setActiveCap(was.cap);
    g.mapStress = null;
    g.contactParty = null;
    Object.assign(g, { travel: null, waiting: false, waitPlan: null, paused: false, overview: false, joystick: { x: 0, y: 0 }, attackHeld: false });
    Math.random = mulberry(SEED + SCENES.indexOf(def));
    counts = new Map();
    const s = { def, retry, again, interrupted: null, began: now(), phase: run.warm > 0 ? 'warm' : 'measure', warm: run.warm, seconds: run.seconds, acc: blankAcc(), warmAcc: blankAcc(), firstFrame: null, prevWorst: null, endedEarly: null, cacheAt: null, measureBegan: null, info: {} };
    if (s.phase === 'measure') {
      s.measureBegan = now();
      s.cacheAt = cacheNow();
    }
    run.scene = s;
    try {
      if (def.kind === 'battle') setupBattle(def);
      else if (def.kind === 'map') setupMap(def, s);
      else setupTown(def, s);
    } catch (e) {
      CL.diag.log('error', 'Performance scene failed to start', { scene: def.id, error: String(e), stack: e?.stack });
      s.endedEarly = `failed: ${String(e).slice(0, 80)}`;
      run.next = true;
    }
    const n = run.total - run.queue.length;
    CL.ui.message(`Performance test: ${n} of ${run.total}, ${def.label}… Leave the phone be; Debug → Stop test ends it.`);
    g.messageUntil = now() + (s.warm + s.seconds + 2) * 1000;
  }

  function setupBattle(def) {
    const g = CL.game;
    const c = CL.campaign;
    if (def.dropCaches) CL.gfx?.dropCaches?.();
    if (def.scenario === 'mounted') {
      c.equipment.horse = 'rouncey';
      c.character.skills.riding = Math.max(4, c.character.skills.riding || 0); // the Rouncey's (P12-09)
    }
    g.siteId = null;
    g.partyId = null;
    CL.combat.setActiveCap(def.size);
    const dt = CL.debugTools;
    let enc;
    if (def.siege) enc = dt.benchDef(def.size, { scenario: 'siege' });
    else {
      enc = dt.benchDef(def.size, { scenario: def.scenario === 'archers' ? 'archers' : 'mixed' });
      if (!def.fixed) {
        const [x, y, f] = LAND[def.land || 'open'];
        enc = { ...enc, mapDef: CL.arena.fromSite(CL.site.at(x, y, f), 5, def.size, { small: Boolean(def.small) }) };
      }
    }
    CL.combat.startBattle(enc);
    g.godMode = true; // the hero can't fall
    g.hold = {};
    for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = 'follow'; // the fight comes to the hero, in view
    if (def.zoom && g.camera) CL.camera.setZoom(g, def.zoom);
  }

  function setupMap(def, s) {
    const g = CL.game;
    const c = CL.campaign;
    const V = CL.mapView;
    if (def.parties) {
      if (def.armies) CL.armies.testArmies(c, c.world);
      const ids = Object.values(CL.content.table('party_templates')).filter((t) => t.count > 0).map((t) => t.id);
      const b = CL.world.bounds();
      for (let k = 0; c.parties.filter((p) => !p.lordId).length < def.parties; k++) {
        const p = CL.parties.spawn(c, ids[k % ids.length]);
        [p.x, p.y] = CL.world.clampToMap(Math.random() * b.w, Math.random() * b.h, 2);
      }
      g.mapStress = { parties: def.parties, days: 0, ...(def.travel ? { rate: CL.settings.MAP_SPEEDS.fast } : {}) }; // else a day a second (debug.js stressFrame)
    }
    if (g.mode !== 'map') CL.ui.changeMode('map');
    const zoom = def.zoom === 'fit' ? V.fitZoom() : def.zoom === 'player' ? run.was.camera.zoom : def.zoom;
    s.info.zoom = Number(zoom.toFixed(3));
    s.mapZoom = zoom;
    V.state.following = false;
    V.state.zoom = zoom;
    if (!def.pan) {
      const b = CL.world.bounds();
      V.state.cx = b.w / 2;
      V.state.cy = b.h / 2;
      if (def.zoom === 'player') [V.state.cx, V.state.cy] = [run.was.camera.cx, run.was.camera.cy];
      V.clamp();
    }
  }

  function setupTown(def, s) {
    const c = CL.campaign;
    c.day = Math.floor(c.day) + 13 / 24; // by day
    c.world.location = def.town;
    CL.town.enter(def.town);
    s.walk = 0;
  }

  /** The scene's scripted camera or walk, each frame. */
  function script(s, t) {
    const def = s.def;
    const g = CL.game;
    if (def.kind === 'map' && g.mode === 'map') {
      const V = CL.mapView;
      // The cold open: the landscape forgotten here, in the scene's first measured frame, so that frame builds it.
      if (def.cold && !s.coldDone) {
        s.coldDone = true;
        CL.gfx?.mapLandscape?.reset?.();
      }
      V.state.following = false;
      V.state.zoom = def.path ? zoomAlong(t, V.fitZoom()) : s.mapZoom;
      if (def.path) {
        const town = CL.content.get('settlements', 'stonebridge'); // towns and roads in the middle of the view
        [V.state.cx, V.state.cy] = [town.mapX, town.mapY];
        V.clamp();
      }
      if (def.pan) {
        const b = CL.world.bounds();
        const a = (t / PAN_PERIOD) * Math.PI * 2;
        V.state.cx = b.w / 2 + Math.cos(a) * b.w * 0.3;
        V.state.cy = b.h / 2 + Math.sin(a) * b.h * 0.3;
        V.clamp();
      }
      // The campaign's own clock stands still in every map scene; only `parties` scenes move time (stressFrame).
      Object.assign(g, { travel: null, waiting: false, waitPlan: null });
      for (const p of CL.campaign.parties) p.ignoreUntil = 1e9; // nobody comes for the player while it runs
      g.contactParty = null;
    } else if (def.kind === 'town' && g.mode === 'town' && g.town && !g.town.walkTo) {
      const [x, y] = TOWN_WALK[s.walk++ % TOWN_WALK.length];
      g.town.walkTo = { x, y };
    } else if (def.kind === 'battle') {
      g.joystick = { x: 0, y: 0 };
      g.attackHeld = false;
    }
  }

  /**
   * From party.js endPractice: a practice battle of a Performance scene ended (its time, or one side ran
   * out). Returns true to take it (no result screen). @param {any} stats
   */
  function battleDone(stats) {
    if (run?.scene?.def.kind !== 'battle') return false;
    const s = run.scene;
    if (s.phase !== 'measure' || (now() - s.began) / 1000 < s.warm + s.seconds - 0.05) s.endedEarly = s.endedEarly || 'the battle ended';
    s.info.peak = stats?.peak ?? null;
    run.next = true;
    return true;
  }

  // ---- Measures ----

  /** The art caches now: entries, estimated bytes, hits, misses and evictions per pool; the landscape's tiles. */
  function cacheNow() {
    const k = CL.gfx?.cacheStats?.() || null;
    const l = CL.gfx?.mapLandscape?.stats?.() || null;
    return {
      pools: k?.byPool ? JSON.parse(JSON.stringify(k.byPool)) : null,
      entries: k?.entries ?? null,
      hits: k?.hits ?? 0,
      misses: k?.misses ?? 0,
      landscapeTiles: l?.tiles ?? null,
      poolBytes: k?.bytes ?? null, // P16-01: all the pools together, and the most they held
      poolPeakBytes: k?.peakBytes ?? null,
      landscapePixels: l?.cachedPixels ?? null,
      landscapeFixedPixels: CL.gfx?.mapLandscape?.fixedPixels?.() ?? null,
      fieldTiles: CL.gfx?.field?.tilesBaked?.() ?? null,
    };
  }

  const r1 = (x) => Math.round(x * 10) / 10;
  const r2 = (x) => Math.round(x * 100) / 100;
  const pct = (list, q) => {
    if (!list.length) return 0;
    const s = [...list].sort((a, b) => a - b);
    return r1(s[Math.min(s.length - 1, Math.floor(s.length * q))]);
  };
  const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  /** The `n` stages with the most time a frame (`frames` frames), the frame's own unmarked time apart. */
  function top(stages, n, frames) {
    return [...stages]
      .filter(([name]) => name !== 'frame')
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([name, ms]) => ({ stage: name, ms: r2(ms / Math.max(1, frames)) }));
  }
  const MB = (bytes) => (bytes == null ? null : r1(bytes / 1048576));

  /** A scene's row of the report. */
  function rowOf(s) {
    const a = s.acc;
    const f = a.frames;
    const elapsed = s.measureBegan == null ? 0 : (now() - s.measureBegan) / 1000;
    const stages = Object.fromEntries([...a.stages].map(([k, v]) => [k, r2(v / Math.max(1, f.length))]));
    const g = Object.fromEntries([...a.gauges].map(([k, v]) => [k, { mean: r1(v.sum / Math.max(1, v.n)), max: v.max }]));
    const cAt = s.cacheAt;
    const cEnd = cacheNow();
    const pools = {};
    for (const [name, p] of Object.entries(cEnd.pools || {})) {
      const was = cAt?.pools?.[name] || { hits: 0, misses: 0, evictions: 0 };
      pools[name] = { entries: p.entries, MB: MB(p.bytes), peakMB: MB(p.peakBytes), hits: p.hits - was.hits, misses: p.misses - was.misses, evictions: p.evictions - was.evictions };
    }
    const heap = /** @type {any} */ (root.performance)?.memory?.usedJSHeapSize;
    const cnt = Object.fromEntries([...counts].map(([k, v]) => [k, r2(v / Math.max(1, f.length))]).filter(([, v]) => v > 0));
    const wf = s.warmAcc.frames;
    return {
      id: s.def.id,
      label: s.def.label,
      kind: s.def.kind,
      again: s.again,
      interrupted: s.interrupted,
      seconds: r1(elapsed),
      frames: f.length,
      fps: elapsed > 0 ? r1(f.length / elapsed) : 0,
      displayHz: f.length ? Math.round(1000 / Math.max(1, pct(f, 0.05))) : null, // the display's own beat: its shortest frames
      frameP50: pct(f, 0.5),
      frameP95: pct(f, 0.95),
      frameP99: pct(f, 0.99),
      over16: f.filter((x) => x > 17.7).length, // 1 ms allowed for the display timer's jitter (party.js frameDetail)
      over33: f.filter((x) => x > 34.3).length,
      over100: f.filter((x) => x > 100).length,
      slowest: { ms: r1(a.slowest.ms), stage: a.slowest.stage, stageMs: r1(a.slowest.stageMs) },
      simMs: r2(mean(a.sim)),
      drawMs: r2(mean(a.draw)),
      simP95: pct(a.sim, 0.95),
      drawP95: pct(a.draw, 0.95),
      top: top(a.stages, 3, f.length),
      stages,
      counts: cnt,
      gauges: g,
      cache: { MB: MB(cEnd.poolBytes), peakMB: MB(cEnd.poolPeakBytes), evictions: Object.values(pools).reduce((n, p) => n + p.evictions, 0), landscapeFixedMB: cEnd.landscapeFixedPixels == null ? null : MB(cEnd.landscapeFixedPixels * 4), entries: cEnd.entries, entriesAtStart: cAt?.entries ?? null, pools, landscapeTiles: cEnd.landscapeTiles, landscapeMB: cEnd.landscapePixels == null ? null : MB(cEnd.landscapePixels * 4), fieldTiles: cEnd.fieldTiles },
      heapMB: Number.isFinite(heap) ? r1(heap / 1048576) : null,
      warm: { frames: wf.length, seconds: s.warm, frameP95: pct(wf, 0.95), worstMs: r1(wf.length ? Math.max(...wf) : 0), top: top(s.warmAcc.stages, 3, wf.length) },
      first: s.firstFrame,
      cap: CL.combat.BATTLE.activeCap,
      info: s.info,
      endedEarly: s.endedEarly,
    };
  }

  function endScene() {
    const s = run.scene;
    if (!s) return;
    const g = CL.game;
    if (s.def.kind === 'battle') {
      s.info.live = g.mode === 'battle' || g.mode === 'result' ? [g.hero, ...(g.allies || []), ...(g.enemies || [])].filter((u) => u?.alive).length : null;
      s.info.zoom = CL.camera.zoomOf(g);
    }
    run.rows.push(rowOf(s));
    if (s.interrupted && !s.retry) {
      run.queue.unshift({ def: s.def, again: s.again, retry: true });
      run.total++;
      keepAwake(); // a hidden page loses its lock
    }
    run.scene = null;
    if (g.mode === 'battle') {
      g.practice = null; // leave the battle without a result screen
      g.mode = 'result';
    }
    g.mapStress = null;
  }

  // ---- The report ----

  /** The device and every setting that matters, at the top of every report. */
  function header() {
    const S = (k) => CL.settings?.get?.(k);
    const canvas = root.document?.querySelector?.('#game');
    const nav = root.navigator || {};
    const scr = root.screen || {};
    return {
      build: CL.BUILD,
      date: new Date().toISOString(),
      device: {
        userAgent: nav.userAgent || 'unknown',
        screen: scr.width ? `${scr.width}×${scr.height}` : 'unknown',
        dpr: root.devicePixelRatio || 1,
        backing: CL.render?.backingScale?.() ?? null,
        canvas: canvas ? `${canvas.width}×${canvas.height}` : 'unknown',
        cores: nav.hardwareConcurrency ?? null,
        memoryGB: nav.deviceMemory ?? null,
      },
      settings: {
        sharpness: S('sharpness') ?? null,
        figures: S('artFigures') ?? null,
        places: S('artSetting') ?? null,
        battleSize: S('battleSize') ?? null,
        battlefield: S('battlefield') ?? null,
        textSize: S('textSize') ?? null,
        reducedEffects: S('reducedEffects') ?? null,
        mapSpeed: S('mapSpeed') ?? null,
        battleZoom: S('battleZoom') ?? null,
      },
      switches: Object.fromEntries(SWITCHES.map((w) => [w.id, w.get()])),
    };
  }

  /** Had the phone settled? The first scene's work a frame against the same scene at the end. */
  function settling(rows) {
    const good = rows.filter((r) => !r.interrupted && !r.endedEarly);
    const last = good.find((r) => r.again);
    const first = last && good.find((r) => r.id === last.id && !r.again);
    if (!first) return null;
    const [a, b] = [r2(first.simMs + first.drawMs), r2(last.simMs + last.drawMs)];
    const change = r2(Math.abs(a - b) / Math.max(0.01, Math.min(a, b)));
    return { id: first.id, firstMs: a, lastMs: b, firstFps: first.fps, lastFps: last.fps, change, steady: change <= SETTLED };
  }
  const settleText = (t) => `${t.steady ? 'Steady' : 'NOT STEADY: run it again when the phone is idle'}: ${t.id} took ${t.firstMs} ms a frame first, ${t.lastMs} at the end (${t.firstFps} and ${t.lastFps} fps)`;

  function finish(why) {
    const r = run;
    if (r.scene) endScene();
    prof.on = false;
    stack.length = 0;
    restore(r.was);
    run = null; // only now may the game save again: the real campaign is back
    r.wake?.release?.()?.catch?.(() => {});
    const report = { kind: 'crownless-perf', format: 2, suite: r.suite, stopped: why, minutes: r1((now() - r.began) / 60000), unbalanced: prof.unbalanced, ...header(), settle: settling(r.rows), rows: r.rows };
    lastReport = report;
    remember(report);
    CL.diag.log('info', 'Performance test', { suite: r.suite, stopped: why, rows: r.rows.map((x) => `${x.id} ${x.fps} fps p95 ${x.frameP95}`) });
    CL.ui.message(why ? `Performance test stopped (${why}): ${r.rows.length} scenes measured. Debug → Performance has the report.` : 'Performance test done. Debug → Performance: Copy results, then paste them in chat.');
    CL.game.messageUntil = now() + 15000;
    r.done?.(report);
    renderUi();
    if (r.fromUi) {
      // Started from Debug → Performance: open it again on the report, ready to copy.
      CL.debugTools?.toggle?.(true);
      root.document?.querySelector?.('#perfSection')?.scrollIntoView?.({ block: 'start' });
    }
    return report;
  }

  /** The report as compact text, one line a scene, to paste into chat. @param {any} rep */
  function text(rep = lastReport) {
    if (!rep) return '';
    const d = rep.device;
    const s = rep.settings;
    const sw = Object.entries(rep.switches || {}).map(([k, v]) => `${k} ${v ? 'on' : 'off'}`).join(', ') || 'none';
    const lines = [
      `Crownless performance · ${rep.suite} · ${rep.build} · ${rep.date.slice(0, 16).replace('T', ' ')} UTC · ${rep.minutes} min${rep.stopped ? ` · STOPPED (${rep.stopped})` : ''}`,
      `Device: ${d.userAgent}`,
      `Screen ${d.screen} @${d.dpr} · canvas ${d.canvas} (backing ${d.backing}) · cores ${d.cores ?? '?'} · memory ${d.memoryGB ?? '?'} GB`,
      `Settings: sharpness ${s.sharpness} · figures ${s.figures} · places ${s.places} · battle size ${s.battleSize} · battlefield ${s.battlefield} · text ${s.textSize} · reduced effects ${s.reducedEffects ? 'on' : 'off'} · map speed ${s.mapSpeed} · battle zoom ${s.battleZoom}`,
      `Switches: ${sw}`,
      'scene | fps | frame p50/p95/p99 ms | over 16.7/33/100 | sim/draw ms | top stages ms a frame | slowest | counts | cache | heap',
    ];
    if (rep.settle) lines.splice(1, 0, settleText(rep.settle));
    for (const r of rep.rows) {
      const cnt = Object.entries(r.counts).map(([k, v]) => `${k} ${v}`).join(' ');
      const gg = Object.entries(r.gauges).map(([k, v]) => `${k} ${v.mean}`).join(' ');
      const cache = `${r.cache.entries ?? '–'} entries (${r.cache.MB ?? '–'} MB, peak ${r.cache.peakMB ?? '–'}${r.cache.evictions ? `, ${r.cache.evictions} let go` : ''})${r.cache.landscapeTiles != null ? `, map tiles ${r.cache.landscapeTiles} (${r.cache.landscapeMB} MB)` : ''}`;
      const first = r.first && r.id === 'map-cold' ? ` | first open: draw ${r.first.drawMs} ms (${r.first.stages.map((x) => `${x.stage} ${x.ms}`).join(', ')})` : '';
      lines.push(
        `${r.id}${r.again ? ' (again)' : ''} | ${r.fps}${r.displayHz ? ` of ${r.displayHz}` : ''} | ${r.frameP50}/${r.frameP95}/${r.frameP99} | ${r.over16}/${r.over33}/${r.over100} | ${r.simMs}/${r.drawMs} | ${r.top.map((x) => `${x.stage} ${x.ms}`).join(', ') || '–'} | ${r.slowest.ms} ms in ${r.slowest.stage || '–'} | ${[gg, cnt].filter(Boolean).join(' ') || '–'} | ${cache} | ${r.heapMB ?? '–'} MB${r.warm.frames ? ` | warm-up worst ${r.warm.worstMs} ms` : ''}${first}${r.endedEarly ? ` | ENDED EARLY: ${r.endedEarly}` : ''}${r.interrupted ? ` | INTERRUPTED (${r.interrupted}): do not compare` : ''}`,
      );
    }
    return lines.join('\n');
  }

  // The last five reports, on this device only (never in the save, never sent anywhere).
  const STORE = 'crownless_perf_reports';
  const KEEP = 5;
  function stored() {
    try {
      const list = JSON.parse(CL.storage.get(STORE) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }
  function remember(rep) {
    const list = [rep, ...stored()].slice(0, KEEP);
    CL.storage.set(STORE, JSON.stringify(list));
  }

  // ---- A/B switches (D-P16g): session-only, never saved; each later task adds its own ----

  const SWITCHES = [
    {
      id: 'field.bakeGround',
      label: 'Battle ground from baked tiles (P15-04)',
      get: () => Boolean(CL.tuning?.get?.('field.bakeGround')),
      set: (v) => CL.tuning?.set?.('field.bakeGround', Boolean(v)),
    },
    {
      id: 'map.ahead',
      label: 'Map land painted before it is needed (P16-06)',
      get: () => Boolean(CL.gfx?.mapLandscape?.options.ahead),
      set: (v) => Object.assign(CL.gfx.mapLandscape.options, { ahead: Boolean(v) }),
    },
    {
      id: 'map.smallTiles',
      label: 'Smaller map tiles when zoomed far in (P16-06)',
      get: () => Boolean(CL.gfx?.mapLandscape?.options.small),
      set: (v) => Object.assign(CL.gfx.mapLandscape.options, { small: Boolean(v) }),
    },
    {
      id: 'map.softZoom',
      label: 'Map zoom from the pictures kept, sharpened after (P16-07)',
      get: () => Boolean(CL.gfx?.mapLandscape?.options.soft),
      set: (v) => Object.assign(CL.gfx.mapLandscape.options, { soft: Boolean(v) }),
    },
    {
      id: 'figures.keptHeads',
      label: 'Painted heads kept as images (P16-02)',
      get: () => Boolean(CL.gfx?.v02?.headCache.on),
      set: (v) => Object.assign(CL.gfx.v02.headCache, { on: Boolean(v) }),
    },
  ];

  // ---- Debug → Performance ----

  function copy() {
    const t = text();
    if (!t) return Promise.resolve(false);
    const fallback = () => {
      const area = root.document.createElement('textarea');
      area.value = t;
      root.document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = root.document.execCommand('copy');
      } catch {}
      area.remove();
      return ok;
    };
    const done = (ok) => {
      CL.ui.message(ok ? 'Results copied: paste them in chat.' : 'Could not copy: use Download results instead.');
      return ok;
    };
    if (root.navigator?.clipboard?.writeText) return root.navigator.clipboard.writeText(t).then(() => done(true), () => done(fallback()));
    return Promise.resolve(done(fallback()));
  }

  function download() {
    if (!lastReport) return false;
    const blob = new Blob([JSON.stringify(lastReport, null, 2)], { type: 'application/json' });
    const a = root.document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `crownless-perf-${lastReport.build}-${lastReport.date.slice(0, 16).replace(/[:T]/g, '-')}.json`;
    root.document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }

  const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

  function renderUi() {
    const doc = root.document;
    const box = doc?.querySelector?.('#perfResults');
    if (!box) return;
    const rep = lastReport;
    box.innerHTML = rep
      ? `<p class="cheatNote">${esc(rep.suite)} · ${esc(rep.build)} · ${esc(rep.date.slice(0, 16).replace('T', ' '))}${rep.stopped ? ` · stopped (${esc(rep.stopped)})` : ''}</p>${rep.settle ? `<p class="cheatNote">${esc(settleText(rep.settle))}</p>` : ''}<ul class="perfRows">${rep.rows
          .map((r) => `<li><b>${esc(r.label)}${r.again ? ' (again)' : ''}</b>: ${r.fps} fps · p50/p95/p99 ${r.frameP50}/${r.frameP95}/${r.frameP99} ms · ${r.over33} over 33 ms · ${r.top.map((x) => `${esc(x.stage)} ${x.ms}`).join(', ') || '–'}${r.endedEarly ? ` · <i>${esc(r.endedEarly)}</i>` : ''}${r.interrupted ? ` · <i>interrupted: ${esc(r.interrupted)}</i>` : ''}</li>`)
          .join('')}</ul>`
      : '<p class="cheatNote">No results yet.</p>';
    for (const b of doc.querySelectorAll('[data-perf="copy"], [data-perf="download"]')) b.disabled = !rep;
    const stopBtn = doc.querySelector('[data-perf="stop"]');
    if (stopBtn) stopBtn.disabled = !run;
    const past = doc.querySelector('#perfPast');
    if (past) {
      const list = stored();
      past.innerHTML = list.length ? list.map((r, i) => `<option value="${i}">${esc(r.date.slice(0, 16).replace('T', ' '))} · ${esc(r.suite)} · ${esc(r.build)}</option>`).join('') : '<option value="">None kept yet</option>';
    }
    const sw = doc.querySelector('#perfSwitches');
    if (sw) {
      sw.innerHTML = SWITCHES.map((w) => `<label class="perfSwitch"><input type="checkbox" data-perf-switch="${esc(w.id)}"${w.get() ? ' checked' : ''}> ${esc(w.label)}</label>`).join('');
      for (const input of sw.querySelectorAll('[data-perf-switch]')) {
        input.onchange = () => {
          const w = SWITCHES.find((x) => x.id === input.dataset.perfSwitch);
          w?.set(input.checked);
          CL.diag.log('warn', 'Debug: performance switch', { id: w?.id, on: input.checked });
        };
      }
    }
  }

  /** Debug → Performance's buttons (from debug.js bind). */
  function bindUi() {
    const doc = root.document;
    const sel = doc.querySelector('#perfScene');
    if (!sel) return;
    for (const type of BLOCKED) root.addEventListener(type, blockInput, { capture: true, passive: false });
    sel.innerHTML = SCENES.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join('');
    const quick = doc.querySelector('[data-perf="quick"]');
    const full = doc.querySelector('[data-perf="full"]');
    if (quick) quick.textContent = `Quick test (about ${Math.round(estimate('quick') / 60)} min)`;
    if (full) full.textContent = `Full test (about ${Math.round(estimate('full') / 60)} min)`;
    const go = (suite) => {
      if (start(suite, { fromUi: true })) CL.debugTools.toggle(false);
    };
    for (const b of doc.querySelectorAll('[data-perf]')) {
      b.onclick = () => {
        const act = b.dataset.perf;
        if (act === 'quick' || act === 'full') go(act);
        else if (act === 'one') go(sel.value);
        else if (act === 'stop') stop('stopped');
        else if (act === 'copy') copy();
        else if (act === 'download') download();
        else if (act === 'past') {
          const pick = stored()[Number(doc.querySelector('#perfPast')?.value)];
          if (pick) {
            lastReport = pick;
            renderUi();
          }
        }
      };
    }
    renderUi();
  }

  CL.perf = {
    prof,
    begin,
    end,
    count,
    gauge,
    get on() {
      return prof.on;
    },
    SCENES,
    TIMES,
    SWITCHES,
    LAND,
    estimate,
    suiteScenes,
    start,
    stop,
    running,
    interrupt,
    hold,
    frameStart,
    frameEnd,
    battleDone,
    text,
    stored,
    copy,
    download,
    header,
    bindUi,
    renderUi,
    last: () => lastReport,
    STORE,
    KEEP,
  };
})(typeof window !== 'undefined' ? window : globalThis);
