/* Crownless device settings (GDD §11 "Separate Music/SFX volumes; toggle screen shake/reduced
 * particles", "ally/enemy HP bars optional for low-clutter mode"; §6 battle size). They belong to the
 * device, not the campaign: kept in their own storage key, never in the save, so exporting a save to
 * another phone doesn't carry one phone's volume or battle size with it. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const KEY = 'crownless_settings';
  // P9-B1 (D-P9a): 20 to 200 fighters at once, in steps of 10 (20 / 30 / 40 before 3.1.0; 150 at most in 3.1.0).
  const BATTLE_SIZES = Array.from({ length: 19 }, (_, i) => 20 + i * 10);
  /**
   * The battle size a device starts at, until its player chooses one: the largest the owner's phone
   * held at 30 fps or better in Debug → Battle benchmark (P9-B1): 150, at 60 fps (2.4 ms of simulation
   * and 2.6 of drawing a frame, the owner's phone, 3.1.1). `old` is the default before 3.1.0: a device
   * still on it never chose, so it moves to the new default too.
   */
  const BATTLE_DEFAULT = { touch: 150, desktop: 150, old: { touch: 30, desktop: 40 } };
  const SLOW = { fps: 30, seconds: 10 }; // a battle slower than this, for at least this long, offers a smaller size
  const BATTLEFIELDS = ['large', 'small']; // V2-05: large maps with a following camera, or one screen
  /** P11-09: the switch control on the phone: a badge on ATTACK's edge, or a swipe across ATTACK. */
  const SWITCH_CONTROLS = ['edge', 'swipe'];
  const PREP_PRESETS = ['auto', 'balanced', 'defensive', 'aggressive', 'custom']; // V2-07; P9-B4: Auto (the plan chosen for you)
  const PREP_ORDERS = ['follow', 'hold', 'charge'];
  // W-01: text size, the substitute for the browser's pinch-zoom (the page blocks it, because pinch
  // belongs to the map and battle gestures). It scales the game's HTML text and controls and the text
  // drawn on the canvas, not the canvas art.
  const TEXT_SIZES = { small: 0.9, normal: 1, large: 1.15, larger: 1.3 };
  // W-02: the world map's zoom is remembered on the device; the map camera keeps it within the
  // current map's own range ("fit" to 7×).
  const MAP_ZOOM = { min: 0.25, max: 7 };
  const BATTLE_ZOOM = { min: 0.75, max: 1.5 }; // W-03
  // P10-01: the map's speed, in game hours a real second. P12-05 (D-P12g): Relaxed, an hour in four
  // seconds, for a device that never chose (a new player can follow the world); Normal; Fast. Read by
  // CL.world.rate() (Relaxed's rate is the Debug tuning value `map.relaxedRate`, 0.25 by default).
  const MAP_SPEEDS = { relaxed: 0.25, normal: 1, fast: 4 };
  /** The ▶ button's cycle: Relaxed → Normal → Fast → Relaxed. */
  const MAP_SPEED_ORDER = ['relaxed', 'normal', 'fast'];
  // P10-G1: the canvas's resolution. Sharp: the screen's own pixels (up to 3 a CSS pixel); Balanced: at
  // most 2 a CSS pixel (the default, the phones' sweet spot); Fast: the classic 960×540, scaled up.
  const SHARPNESS = { sharp: 3, balanced: 2, fast: 0 };
  // P14-01 (D-P14b): the art, on this device only (never in a save). While Phase 14 runs the painted
  // figures and the weathered places are the default wherever they are built; Original keeps today's.
  const ART_FIGURES = ['painted', 'original'];
  const ART_SETTINGS = ['weathered', 'original'];
  const battleZoom = (v, d) => (Number.isFinite(v) ? Math.max(BATTLE_ZOOM.min, Math.min(BATTLE_ZOOM.max, Math.round(v * 100) / 100)) : d);
  const mapZoom = (v, d) => (Number.isFinite(v) ? Math.max(MAP_ZOOM.min, Math.min(MAP_ZOOM.max, Math.round(v * 100) / 100)) : d);

  /** A remembered Custom setup: each group's offset from the hero's start and its order, or null. */
  function customSetup(v) {
    if (!v || typeof v !== 'object') return null;
    const out = {};
    for (const grp of ['infantry', 'archer', 'cavalry']) {
      const c = v[grp];
      if (!c || !Number.isFinite(c.dx) || !Number.isFinite(c.dy) || !PREP_ORDERS.includes(c.order)) return null;
      out[grp] = { dx: Math.max(-800, Math.min(800, Math.round(c.dx))), dy: Math.max(-800, Math.min(800, Math.round(c.dy))), order: c.order };
    }
    return out;
  }

  function isTouch() {
    try {
      return Boolean(root.matchMedia?.('(pointer: coarse)').matches);
    } catch {
      return false;
    }
  }

  /**
   * P9-B4: plans of your own (layer 3), at most three: each division's offset from the hero's start,
   * order, formation and facing. Anything malformed is dropped (an empty slot stays null).
   */
  function savedPlans(v) {
    if (!Array.isArray(v)) return [];
    const DIVS = ['infantry', 'archer', 'cavalry', 'infantry2', 'archer2', 'cavalry2'];
    const KINDS = ['loose', 'wall', 'wedge', 'line', 'column', 'square'];
    const FACE = ['right', 'up', 'down', 'left'];
    const pick = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, x]) => DIVS.includes(k) && ok(x)));
    return v.slice(0, 3).map((p) => {
      if (!p || typeof p !== 'object') return null;
      const anchors = pick(p.anchors, (a) => a && Number.isFinite(a.dx) && Number.isFinite(a.dy));
      for (const k of Object.keys(anchors)) anchors[k] = { dx: Math.max(-800, Math.min(800, Math.round(anchors[k].dx))), dy: Math.max(-800, Math.min(800, Math.round(anchors[k].dy))) };
      if (!Object.keys(anchors).length) return null;
      return { name: typeof p.name === 'string' ? p.name.slice(0, 20) : 'Plan', anchors, orders: pick(p.orders, (x) => PREP_ORDERS.includes(x)), formations: pick(p.formations, (x) => KINDS.includes(x)), facings: pick(p.facings, (x) => FACE.includes(x)) };
    });
  }

  const TIPS = ['all', 'few', 'off'];
  const COLOURS = ['classic', 'blueorange']; // P17-24: red and green, or blue and orange (js/art/sides.js)
  /** P17-24: a battle's time against the clock's: for those who need more of it. The rules never see it. */
  const BATTLE_SPEEDS = { normal: 1, slow: 0.75 };

  /** Touch phones and desktops start at their own battle size (BATTLE_DEFAULT). */
  function defaults() {
    const touch = isTouch();
    // Full screen is on by default on phones, where the address bar costs the most room.
    return { music: 50, sfx: 70, battleSize: touch ? BATTLE_DEFAULT.touch : BATTLE_DEFAULT.desktop, battleSizeChosen: false, slowOffered: false, battlefield: 'large', prepPreset: 'auto', prepSkip: false, prepCustom: null, prepPlans: [], reducedEffects: false, timedParry: true, aimAssist: true, aimMouse: true, aimTouch: false, glint: true, switchControl: 'edge', healthBars: true, tips: 'all', keyStrip: true, fullscreen: touch, textSize: 'normal', mapZoom: null, battleZoom: 1, mapSpeed: 'relaxed', mapSpeedChosen: false, sharpness: 'balanced', artFigures: 'painted', artSetting: 'weathered', keys: {}, blockPress: false, drawPress: false, colours: 'classic', battleSpeed: 'normal' };
  }

  let current = defaults();

  const volume = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : d);

  /** Keep only known settings with valid values; anything else falls back to the default. */
  function sanitize(raw) {
    const d = defaults();
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      music: volume(r.music, d.music),
      sfx: volume(r.sfx, d.sfx),
      ...battleSize(r, d),
      slowOffered: typeof r.slowOffered === 'boolean' ? r.slowOffered : d.slowOffered,
      battlefield: BATTLEFIELDS.includes(r.battlefield) ? r.battlefield : d.battlefield,
      prepPreset: PREP_PRESETS.includes(r.prepPreset) ? r.prepPreset : d.prepPreset,
      prepSkip: typeof r.prepSkip === 'boolean' ? r.prepSkip : d.prepSkip,
      prepCustom: customSetup(r.prepCustom),
      prepPlans: savedPlans(r.prepPlans),
      reducedEffects: typeof r.reducedEffects === 'boolean' ? r.reducedEffects : d.reducedEffects,
      timedParry: typeof r.timedParry === 'boolean' ? r.timedParry : d.timedParry, // P17-08: a new name, so the experiment's stored "off" (`parry`) is not read
      aimAssist: typeof r.aimAssist === 'boolean' ? r.aimAssist : d.aimAssist, // P11-09: the game picks a bow's target (the ring); off, it shoots where you face
      glint: typeof r.glint === 'boolean' ? r.glint : d.glint, // P11-09: a glint on a weapon wound up at you
      switchControl: SWITCH_CONTROLS.includes(r.switchControl) ? r.switchControl : d.switchControl, // P11-09: the switch on ATTACK's edge, or a swipe across it
      aimMouse: typeof r.aimMouse === 'boolean' ? r.aimMouse : d.aimMouse, // P11-07: a bow aims at the mouse pointer (desktop)
      aimTouch: typeof r.aimTouch === 'boolean' ? r.aimTouch : d.aimTouch, // P11-07: a finger on the field aims (phones), off by default
      healthBars: typeof r.healthBars === 'boolean' ? r.healthBars : d.healthBars,
      tips: r.tips === false ? 'off' : TIPS.includes(r.tips) ? r.tips : d.tips, // P17-11: how much the guide and the hints say (a stored false: off)
      keyStrip: typeof r.keyStrip === 'boolean' ? r.keyStrip : d.keyStrip, // P17-15: the keys along the bottom of a fight
      fullscreen: typeof r.fullscreen === 'boolean' ? r.fullscreen : d.fullscreen,
      textSize: Object.hasOwn(TEXT_SIZES, r.textSize) ? r.textSize : d.textSize,
      mapZoom: mapZoom(r.mapZoom, d.mapZoom), // null: the world's own opening zoom
      battleZoom: battleZoom(r.battleZoom, d.battleZoom),
      ...mapSpeed(r, d),
      sharpness: Object.hasOwn(SHARPNESS, r.sharpness) ? r.sharpness : d.sharpness,
      artFigures: ART_FIGURES.includes(r.artFigures) ? r.artFigures : d.artFigures,
      artSetting: ART_SETTINGS.includes(r.artSetting) ? r.artSetting : d.artSetting,
      // P17-24: the player's own keys (js/keys.js), a press in place of a hold, the sides' colours, slower fights.
      keys: CL.keys?.sanitize(r.keys) ?? d.keys,
      blockPress: typeof r.blockPress === 'boolean' ? r.blockPress : d.blockPress,
      drawPress: typeof r.drawPress === 'boolean' ? r.drawPress : d.drawPress,
      colours: COLOURS.includes(r.colours) ? r.colours : d.colours,
      battleSpeed: Object.hasOwn(BATTLE_SPEEDS, r.battleSpeed) ? r.battleSpeed : d.battleSpeed,
    };
  }

  /**
   * The battle size and whether the player chose it. Not chosen, it follows the device's default (so a
   * later default reaches it). Settings from before 3.1.0 have no flag: a size other than that build's
   * default was chosen; the old default was not. @param {any} r @param {any} d
   */
  function battleSize(r, d) {
    if (!BATTLE_SIZES.includes(r.battleSize)) return { battleSize: d.battleSize, battleSizeChosen: false };
    const old = isTouch() ? BATTLE_DEFAULT.old.touch : BATTLE_DEFAULT.old.desktop;
    const chosen = typeof r.battleSizeChosen === 'boolean' ? r.battleSizeChosen : r.battleSize !== old;
    return chosen ? { battleSize: r.battleSize, battleSizeChosen: true } : { battleSize: d.battleSize, battleSizeChosen: false };
  }

  /**
   * P12-05: the map speed and whether the player chose it. Not chosen, it follows the default (so
   * Relaxed reaches a device that never chose). Settings from before 6.5.0 have no flag: Fast was
   * chosen; Normal, the old default, was not. @param {any} r @param {any} d
   */
  function mapSpeed(r, d) {
    if (!Object.hasOwn(MAP_SPEEDS, r.mapSpeed)) return { mapSpeed: d.mapSpeed, mapSpeedChosen: false };
    const chosen = typeof r.mapSpeedChosen === 'boolean' ? r.mapSpeedChosen : r.mapSpeed !== 'normal';
    return chosen ? { mapSpeed: r.mapSpeed, mapSpeedChosen: true } : { mapSpeed: d.mapSpeed, mapSpeedChosen: false };
  }

  /**
   * P9-B1: after a battle that ran slowly (under SLOW.fps for at least SLOW.seconds), a smaller battle
   * size to offer, once per device and only while the player hasn't chosen one; null otherwise. Never
   * applied by itself. @param {number} fps @param {number} seconds
   */
  function slowerOffer(fps, seconds) {
    if (current.battleSizeChosen || current.slowOffered || seconds < SLOW.seconds || !(fps < SLOW.fps)) return null;
    const size = Math.max(BATTLE_SIZES[0], Math.floor((current.battleSize * Math.max(fps, 1)) / SLOW.fps / 10) * 10);
    if (size >= current.battleSize) return null;
    current = { ...current, slowOffered: true };
    persist();
    return size;
  }

  function load() {
    let raw = null;
    try {
      raw = JSON.parse(root.localStorage.getItem(KEY) || 'null');
    } catch {
      raw = null;
    }
    current = sanitize(raw);
    apply();
    return current;
  }

  function persist() {
    try {
      root.localStorage.setItem(KEY, JSON.stringify(current));
    } catch (e) {
      CL.diag.log('warn', 'Settings not saved', { error: String(e) });
    }
  }

  /** Push the settings into the systems that use them. */
  function apply() {
    CL.combat?.setActiveCap(current.battleSize);
    CL.audio?.setVolumes(current.music, current.sfx);
    CL.ui?.applyTextScale?.(textScale());
    CL.render?.fit?.();
    CL.ui?.keyStrip?.(current.keyStrip);
  }

  /** The text-size factor: 0.9, 1, 1.15 or 1.3. */
  const textScale = () => TEXT_SIZES[current.textSize] ?? 1;

  /** P17-24: how much of a frame's time a battle gets. */
  const battlePace = () => BATTLE_SPEEDS[current.battleSpeed] ?? 1;

  /** P17-14: the game's two faces for the canvas, as style.css sets them for the page (--ui-display, --ui-reading). */
  const FACES = { title: 'Alegreya,Georgia,serif', reading: '"Alegreya Sans",system-ui,sans-serif' };

  /**
   * A canvas font at the player's text size (W-01): `font(14)` is "bold 14px" of the title face at Normal
   * and "bold 18px" at Larger. Every font the renderer draws with comes from here (CL.ui.font).
   */
  function font(px, { weight = 'bold', family = FACES.title } = {}) {
    return `${weight} ${Math.round(px * textScale())}px ${family}`;
  }

  const get = (key) => current[key];
  const all = () => ({ ...current });

  /** Change one setting (validated), save it and apply it. Returns false for an invalid value. */
  function set(key, value) {
    if (!(key in current)) return false;
    // Choosing a battle size (P9-B1) or a map speed (P12-05) keeps it, whatever later builds' defaults are.
    const next = sanitize({ ...current, [key]: value, ...(key === 'battleSize' ? { battleSizeChosen: true } : {}), ...(key === 'mapSpeed' ? { mapSpeedChosen: true } : {}) });
    if (JSON.stringify(next[key]) !== JSON.stringify(value)) return false; // objects compare by content
    current = next;
    persist();
    apply();
    CL.diag.log('info', 'Setting changed', { [key]: value });
    return true;
  }

  CL.settings = { KEY, BATTLE_SIZES, BATTLE_DEFAULT, SLOW, slowerOffer, BATTLEFIELDS, PREP_PRESETS, TEXT_SIZES, MAP_ZOOM, BATTLE_ZOOM, MAP_SPEEDS, MAP_SPEED_ORDER, SHARPNESS, ART_FIGURES, ART_SETTINGS, COLOURS, BATTLE_SPEEDS, battlePace, FACES, defaults, sanitize, load, get, all, set, apply, textScale, font };
})(typeof window !== 'undefined' ? window : globalThis);
