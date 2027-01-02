/* Crownless: the painted portrait (P14-06, D-P14c/e; docs/PHASE-14-PLAN.md). Ported from the Stonebridge
 * lab's runtime/stonebridge-portrait-rig.js, -beards.js (the portrait half) and -reference-face.js.
 *
 * Any look (the P14-01 appearance contract: G.v02.design) becomes a front-facing painted face: a face
 * study (art/vectors/faces) painted in the look's skin and eyes, fitted to shared bands, warped for the
 * face's shape, eyes, nose, mouth and expression; the beard's studies; the hair's study (or the hair drawn
 * in code, js/art/portrait/hair.js) in the look's colour; the markings; and headwear by a policy.
 *
 * - `paint(ctx, w, h, L, opts)` paints into a w×h box and says 'ready', 'loading' or 'error'.
 * - `draw(ctx, x, y, w, L, opts)` is G.ui.portrait's painted twin: the painted face on the realm's
 *   backdrop when its records are loaded, today's bust otherwise (loading, failed, or no such record).
 * - `canvas(L, size, opts)` and `url(…)` give a finished portrait, cached (FINAL_BYTES), or null while loading.
 * opts: `context` 'menu' (head and shoulders), 'dialogue' (the same, a touch closer) or 'list' (the face
 * close); `headwear` 'worn' (what the look wears: its helmet or hat, from data; the default) or 'bare'
 * (none; a crown stays); `role` one of G.v02.ROLES (which study an older or a hard face takes);
 * `onSettle` called once when the records it waited for are in.
 *
 * What differs from the lab (PHASE-14-PLAN §3): the look's own ids, not a guess from the palette; the role
 * an argument; no automatic covering by role (a covering comes from the look, never from a role or a
 * gender); two markings, not one; every cache bounded. Browser only: it needs Path2D and canvases.
 */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { tone } = G;
  const V = () => G.vectors;
  const H = () => G.portraitHair;

  const PLANE = { width: 712, height: 912 };
  const STUDY = {
    man: { midtone: '#e99b67', width: 552, guideWidth: 538, y: [0, 300, 502, 650, 760], eyes: [[171, 299, 19], [370, 299, 19]] },
    veteran: { midtone: '#e9925b', width: 555, guideWidth: 560, y: [0, 287, 478, 648, 760], eyes: [[183, 287, 16], [381, 286, 16]] },
    roundMan: { midtone: '#e99360', width: 552, guideWidth: 568, y: [0, 294, 483, 638, 760], eyes: [[192, 294, 19], [386, 294, 19]] },
    squareMan: { midtone: '#ea9964', width: 552, guideWidth: 549, y: [0, 279, 484, 637, 760], eyes: [[177, 279, 19], [376, 279, 19]] },
    longMan: { midtone: '#e59561', width: 510, guideWidth: 483, y: [0, 272, 509, 655, 760], eyes: [[163, 272, 19], [346, 272, 19]] },
    taperedMan: { midtone: '#e89460', width: 531, guideWidth: 517, y: [0, 296, 505, 644, 760], eyes: [[169, 294, 19], [359, 297, 19]] },
  };
  // P17-40: the women, painted in the plane itself (tools/stonebridge-art/pipeline/womens_faces.py): one frame and
  // straight bands for all, and their eyes and lips once more by themselves. `like`: whose scalp and beard line.
  // `give`: how much of a shape's width still goes on top, since each face is already painted to its shape.
  const WOMAN = { midtone: '#e19562', width: 534, guideWidth: 484, y: [0, 326.7, 533.4, 671.2, 760], eyes: [[145.5, 318, 22], [338.5, 318, 22]], like: 'woman', give: 0.4, mouthReach: [60, 184, 0.55], calm: 0.55 };
  const SCOUT = { ...WOMAN, midtone: '#e28e58', like: 'scout' };
  const ELDER = { ...WOMAN, midtone: '#ec935e', like: 'elder' };
  Object.assign(STUDY, {
    woman: WOMAN, taperedWoman: WOMAN, longWoman: WOMAN, chiseledWoman: WOMAN,
    roundWoman: SCOUT, squareWoman: SCOUT, scout: SCOUT, elder: ELDER, roundElder: ELDER,
  });
  // P14-09: a head plate (art/vectors/heads) with its eyes, nose and mouth cleared, and the parts that
  // go on it (art/vectors/eyes, nose, mouth: one record per contract id, each blended into the plate's
  // skin at its edge, its placement in the plate's native px). The parts keep the plate's frame.
  // `base` is the painted person a plate shows: its parts are that person's. `own` is the face shape the
  // plate already has: the jaw's warp goes from there to the look's shape.
  const HEADS = {
    oval: { base: 'oval', own: 'oval', midtone: '#cf8556', width: 532, guideWidth: 516, y: [0, 338.6, 553, 683, 760], eyes: [[160.7, 338.6, 18], [354.7, 338.6, 18]], mouthReach: [86, 250, 1.3] },
  };
  /**
   * Another base, traced at the oval's scale, top and middle (modular_face.py, Native): its record is w×h
   * native px, its left edge x0 source px. Its features sit where the oval's do, so only the frame changes.
   */
  function alike(w, h, x0, extra) {
    const o = HEADS.oval;
    const k = 710 / h; // the oval's record height over this one's: the guide's 760 is each record's height
    const dx = (224 - x0) * 0.63003663;
    return { ...o, width: (o.width * w) / 516, guideWidth: w, y: [0, ...o.y.slice(1, 4).map((v) => v * k), 760], eyes: o.eyes.map(([x, y, r]) => [x + dx, y * k, r]), ...extra };
  }
  // The man and the old: only their necks end lower (the man's is thicker), so their bands sit higher.
  HEADS.man = alike(523, 733, 218, { base: 'man', own: 'square', give: 0.85, midtone: '#c78359' });
  HEADS['old-woman'] = alike(519, 715, 221, { base: 'old-woman', midtone: '#ce8b5e' });
  HEADS['old-man'] = alike(536, 737, 208, { base: 'old-man', own: 'square', give: 0.85, midtone: '#c38362' });
  // The review's second shape: the square jaw fitted from the clean plate (modular_face.py, SQUARE). Its
  // eyes, nose and mouth sit where the oval's do, so the parts keep one placement on both.
  HEADS.square = { ...HEADS.oval, own: 'square' };
  /** Whose painted head a look takes: a woman's or a man's, young or old (an elder, or grey hair). */
  function baseOf(L, role) {
    const old = role === 'elder' || Boolean(G.fig.features(L).old);
    const named = L.female ? (old ? 'old-woman' : 'oval') : old ? 'old-man' : 'man';
    return V().has('heads', named) ? named : !L.female && V().has('heads', 'man') ? 'man' : 'oval';
  }
  /** The plate a face shape id takes: the base's own for that shape when there is one, else the base (the warp shapes it). */
  const headOf = (base, shape) => (HEADS[shape]?.base === base && V().has('heads', shape) ? shape : base);
  const PARTS = ['eyes', 'nose', 'mouth'];
  const DRAWN = ['eyes', 'mouth', 'nose']; // a long nose over full lips, never the lips' skin over the nose
  const PART_DEFAULT = { eyes: 'almond', nose: 'straight', mouth: 'natural' }; // each base's donor A
  /** A part's record on a base: the oval's are named by the contract id alone, another base's carry its name. */
  const partOf = (base, id) => (base === 'oval' ? id : `${base}-${id}`);
  const SHARED_Y = [79, 425, 644, 790, 884];
  const MASCULINE = { oval: 'man', round: 'roundMan', tapered: 'taperedMan', square: 'squareMan', long: 'longMan', heart: 'taperedMan', broad: 'squareMan', chiseled: 'man' };
  const FEMININE = { oval: 'woman', round: 'roundWoman', tapered: 'taperedWoman', square: 'squareWoman', long: 'longWoman', heart: 'taperedWoman', broad: 'squareWoman', chiseled: 'chiseledWoman' };
  const FULL_FACED = ['round', 'broad', 'square', 'heart'];
  const ROLE_WIDTH = {
    hero: [1, 1, 1, 1], guard: [0.98, 1.05, 1.07, 1.01], sergeant: [1.012, 0.98, 0.92, 1.015], innkeeper: [1.01, 1.03, 0.96, 1],
    merchant: [0.98, 1.056, 1.02, 0.97], elder: [1, 0.99, 0.97, 1.01], local: [1.018, 0.98, 1.028, 0.99],
  };
  const SHAPE_WIDTH = {
    round: [1.016, 1.061, 1.045, 0.985], oval: [1, 1, 1, 1], tapered: [1.008, 0.995, 0.921, 1.005], square: [1.013, 1.023, 1.078, 1.006],
    long: [0.985, 0.957, 0.961, 1.029], heart: [1.012, 1.073, 0.937, 0.99], broad: [1.015, 1.052, 1.1, 0.988], chiseled: [1.013, 1.014, 0.982, 1.02],
  };
  // P14-09: a face shape on a head plate, as how far the sides move out (plane px) at the cheekbones, the jaw's
  // corner and the chin, and how far the chin drops. The eyes, nose and mouth stay where they are.
  const SHAPE_JAW = {
    oval: [0, 0, 0, 0], round: [15, 17, 15, -13], tapered: [0, -20, -13, 5], square: [5, 22, 20, 0],
    long: [-14, -13, -5, 20], heart: [13, -17, -17, 2], broad: [17, 27, 18, -6], chiseled: [11, -5, 9, 7],
  };
  const EXPRESSION = {
    easy: [0, -3, 0], warm: [-5, -54, 3], gentle: [-3, -29, 1], curious: [-9, -3, -5], thoughtful: [-4, 9, 2],
    focused: [6, 5, 4], grim: [8, 15, 7], wary: [-6, 9, 1], sneer: [8, 7, 4], scowl: [13, 36, 6],
  };
  const LIP_STYLE = { stubble: 'full', moustache: 'standalone', short: 'full', full: 'full', goatee: 'goatee', forked: 'full' };
  const TEXTILE = ['hood', 'coif', 'kerchief', 'cap', 'brim', 'furhat'];

  const canvasOf = (w, h) => Object.assign(root.document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const path = (d) => H().path(d);
  const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const hexOf = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
  const HEX = /^#[0-9a-f]{6}$/i;

  // ---- Colour: the study's paint carried onto the look's skin, eyes, hair and cloth ----

  function complexion(target, midtone) {
    const input = channels(midtone);
    const output = channels(HEX.test(target) ? target : '#e2b48c');
    const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const sourceLight = luma(input);
    const lifts = luma(output) > sourceLight;
    const shadowGain = input.map((v, i) => Math.min(1, output[i] / v));
    const highlightGain = input.map((v, i) => Math.min(1, (255 - output[i]) / (255 - v)));
    return (hex) => {
      const p = channels(hex);
      // The ink and the deepest details stay as lighter skin lifts the paint.
      const level = Math.max(0, Math.min(1, (luma(p) - 27) / (sourceLight * 0.73 - 27)));
      const strength = lifts ? level * level * (3 - 2 * level) : 1;
      return hexOf(
        p.map((v, i) => {
          const delta = v - input[i];
          const adjusted = output[i] + delta * (delta < 0 ? shadowGain[i] : highlightGain[i]);
          return v + (adjusted - v) * strength;
        }),
      );
    };
  }
  /** P14-09: a part's iris: the look's eye colour in the paint's light and dark (a scale per channel turned brown eyes pink). */
  function irisPalette(target) {
    const eye = channels(HEX.test(target) ? target : '#5a6e48');
    return (hex) => {
      const [r, g, b] = channels(hex);
      const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 72; // 1 at the painted irises' middle tone
      return hexOf(eye.map((c) => (light < 1 ? c * light : c + (255 - c) * Math.min(1, (light - 1) * 0.28))));
    };
  }
  function clothPalette(color) {
    if (!color) return (p) => p;
    const target = channels(color);
    const highlight = 0.42 + (0.37 * (target[0] + target[1] + target[2])) / 765;
    return (pigment) => {
      const [r, g, b] = channels(pigment);
      const value = r * 0.22 + g * 0.7 + b * 0.08;
      return hexOf(
        target.map((c) => {
          const mid = c * 0.85 + 14;
          return value < 100 ? mid * (value / 100) ** 0.83 : mid + (255 - mid) * highlight * ((value - 100) / 155) ** 0.92;
        }),
      );
    };
  }

  // ---- Records as compiled paths ----

  /** A record's paths, compiled once while it stays loaded (G.vectors drops them with it). */
  function art(group, id) {
    return V().compiled(group, id, (src) => {
      const list = (l) => l.map(([c, d]) => [c, new root.Path2D(d)]);
      const mask = src.mask ? new root.Path2D(src.mask) : null;
      const own = src.eyes ? { eyes: list(src.eyes), lips: list(src.lips), irises: src.irises } : null;
      return { silhouette: new root.Path2D(src.silhouette), mask, base: list(src.underpaint), detail: list(src.layers), own };
    });
  }
  function layers(ctx, list, shade, width) {
    ctx.lineWidth = width;
    for (const [color, p] of list) {
      ctx.fillStyle = shade(color);
      ctx.fill(p, 'evenodd');
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke(p);
    }
  }

  /** Group nearby values into paint tones while retaining the selected hue. */
  function paintTones(shade, step) {
    return (color) => {
      const rgb = channels(shade(color));
      const value = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      const shift = Math.round(value / step) * step - value;
      return hexOf(rgb.map((channel) => channel + shift));
    };
  }

  function detail(ctx, a, shade, width, opacity) {
    ctx.save();
    ctx.globalAlpha *= opacity;
    layers(ctx, a.detail, shade, width);
    ctx.restore();
  }

  // ---- The face: a study in the look's skin and eyes, fitted to the shared bands (cached, BASE_FACES) ----

  const BASE_FACES = 16;
  const bases = new Map();
  /** The geometry of a plan's face: a whole study's, or the head plate's (its parts keep its frame). */
  const infoOf = (p) => (p.head ? HEADS[p.head] : STUDY[p.study]);
  const sourceOf = (p) => (p.head ? V().get('heads', p.head) : V().get('faces', p.study));
  function irisClip(ctx, list, sx, sy) {
    ctx.beginPath();
    for (const [x, y, r, lid, tall = 0.89] of list) {
      const h = r * tall;
      // P14-09: a part says where its upper lid crosses the iris: the colour stops there.
      const cut = lid == null ? 1 : Math.max(0, Math.min(1, (y - lid) / h));
      const t = Math.asin(cut);
      ctx.moveTo((x + r * Math.cos(t)) * sx, (y - h * cut) * sy);
      ctx.ellipse(x * sx, y * sy, r * sx, h * sy, 0, -t, Math.PI + t);
      ctx.closePath();
    }
    ctx.clip();
  }
  /**
   * P17-40: the eyes and lips traced by themselves, drawn over the face. They keep most of their own light on a
   * dark skin, where the skin's palette put them out; only their few shapes are drawn twice, not the whole face.
   */
  function ownFeatures(ctx, own, shade, eyes) {
    const keep = (share) => (color) => {
      const [a, b] = [channels(shade(color)), channels(color)];
      return hexOf(a.map((v, i) => v + (b[i] - v) * share));
    };
    layers(ctx, own.lips, keep(0.4), 0.8);
    layers(ctx, own.eyes, keep(0.75), 0.8);
    ctx.save();
    irisClip(ctx, own.irises, 1, 1);
    layers(ctx, own.eyes, irisPalette(eyes || '#5a6e48'), 0.8);
    ctx.restore();
  }
  /** A record's paint in one palette (and the irises in the eyes' colour, when it has any). */
  function study(ctx, a, shade, eyes, irisList, sx, sy, whole = false) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.fillStyle = shade('#8d5132');
    ctx.fill(a.silhouette, 'evenodd');
    ctx.clip(a.silhouette, 'evenodd');
    layers(ctx, a.base, whole ? paintTones(shade, 12) : shade, 1.75);
    detail(ctx, a, shade, 1.03, whole ? 0.55 : 1);
    if (a.own) ownFeatures(ctx, a.own, shade, eyes);
    else if (eyes && irisList) {
      ctx.save();
      irisClip(ctx, irisList, sx, sy);
      const iris = irisPalette(eyes);
      layers(ctx, a.base, iris, 1.7);
      layers(ctx, a.detail, iris, 1);
      ctx.restore();
    }
    ctx.restore();
  }
  const FAR = 4096; // the soft mask is drawn as a shadow of a path this far off the canvas
  /** P14-09: a part on the plate, at its placement, its edge softened (the mask's shadow, at native px). */
  function part(ctx, group, id, shade, eyes) {
    const src = V().get(group, id);
    const a = art(group, id);
    const [x, y, w, h] = src.placement;
    const c = canvasOf(src.width, src.height);
    const g = c.getContext('2d');
    study(g, a, shade, eyes, src.irises, 1, 1);
    if (a.mask) {
      // The soft mask on its own canvas (only the blurred shadow lands on it), then kept where it is.
      const m = canvasOf(src.width, src.height);
      const mg = m.getContext('2d');
      mg.shadowColor = '#000';
      mg.shadowBlur = 2 * (src.feather || 4);
      mg.shadowOffsetX = FAR;
      mg.translate(-FAR, 0);
      mg.fillStyle = '#000';
      mg.fill(a.mask, 'evenodd');
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(m, 0, 0);
    }
    ctx.drawImage(c, x, y, w, h);
  }
  function faceStudy(ctx, p, skin, eyes) {
    const src = sourceOf(p);
    const info = infoOf(p);
    const shade = complexion(skin, info.midtone);
    if (p.head) {
      study(ctx, art('heads', p.head), shade, null, null, 1, 1);
      for (const group of DRAWN) part(ctx, group, p.features[group], shade, eyes);
      return;
    }
    study(ctx, art('faces', p.study), shade, eyes, info.eyes, src.width / info.guideWidth, src.height / 760, true);
  }
  function faceBase(p, skin, eyes) {
    const key = `${p.study}|${skin}|${eyes}`;
    let c = bases.get(key);
    if (c) {
      bases.delete(key);
      bases.set(key, c);
      return c;
    }
    const src = sourceOf(p);
    const info = infoOf(p);
    const native = canvasOf(src.width, src.height);
    faceStudy(native.getContext('2d'), p, skin, eyes);
    c = canvasOf(PLANE.width, PLANE.height);
    const ctx = c.getContext('2d');
    for (let i = 1; i < SHARED_Y.length; i++) {
      const sy = (src.height * info.y[i - 1]) / 760;
      const sh = (src.height * (info.y[i] - info.y[i - 1])) / 760;
      const top = SHARED_Y[i - 1];
      ctx.drawImage(native, 0, sy, src.width, sh, (712 - info.width) / 2, top, info.width, SHARED_Y[i] - top + 0.22);
    }
    bases.set(key, c);
    if (bases.size > BASE_FACES) bases.delete(bases.keys().next().value);
    return c;
  }

  // ---- The warp: the shape, the eyes, nose, mouth and the expression ----

  function offsets(D, role, p) {
    const info = infoOf(p);
    // P14-09: a part painted for the chosen id already has its shape: no warp on top of it.
    const exact = p.exact || {};
    const give = (!p.head && info.give) || 1;
    const whole = (SHAPE_WIDTH[D.shape] || SHAPE_WIDTH.oval).map((v) => (give === 1 ? v : 1 + (v - 1) * give));
    // P14-09: on a head plate the jaw's own warp shapes the lower face (none, when the plate has the shape).
    const shape = !p.head ? whole : info.own === D.shape ? SHAPE_WIDTH.oval : [whole[0], 1, 1, whole[3]];
    const from = SHAPE_JAW[info.own];
    const jaw = p.head ? (SHAPE_JAW[D.shape] || SHAPE_JAW.oval).map((v, i) => (v - from[i]) * (info.give || 1)) : null;
    const r = ROLE_WIDTH[role] || ROLE_WIDTH.hero;
    const [brow, mouth, tense] = EXPRESSION[D.expression] || EXPRESSION.easy;
    return {
      width: [0, 1, 2, 3].map((i) => shape[i] * r[i]),
      jaw: jaw?.some((v) => v) ? jaw : null,
      brow,
      mouth,
      tense: tense * (info.calm || 1), // P17-40: a woman's open eyes narrow and widen by less
      eyebrow: D.expression === 'grim' || D.expression === 'scowl',
      eyeShape: exact.eyes ? G.v02.EYES.natural : D.eyeShape,
      noseShape: exact.nose ? G.v02.NOSES.natural : D.noseShape,
      lipShape: exact.mouth ? G.v02.LIPS.natural : D.lipShape,
      eyeCenters: info.eyes.map(([x]) => (712 - info.width) / 2 + (x * info.width) / info.guideWidth),
      sneer: D.expression === 'sneer',
      wary: D.expression === 'wary',
      reach: info.mouthReach || [78, 184, 1],
    };
  }
  /** P14-09: the jaw's warp on a head plate: the sides' move out and the chin's drop at a point. */
  function jawAt(x, y, [cheek, jaw, chin, drop]) {
    const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const along = (from, to, u) => from + (to - from) * ease(u);
    const d = Math.abs(x - 355);
    // Down the face: nothing at the eyes' top, the cheekbones (505), the jaw's corner (690), the chin (765).
    let push = y < 505 ? cheek * ease((y - 345) / 160) : y < 690 ? along(cheek, jaw, (y - 505) / 185) : along(jaw, chin, (y - 690) / 75);
    if (y > 690) {
      // Below the jaw's corner the outline is the neck: it thins with a narrow jaw and stays under a wide one.
      const neck = along(jaw, Math.min(0, jaw) * 0.7, (y - 690) / 75);
      push = along(push * (1 - ease((y - 765) / 110)), neck, (d - 95) / 45);
    }
    // Across it: clear of the eyes and their brows, then of the mouth, then in to the chin's middle.
    const keep = y < 600 ? along(165, 100, (y - 470) / 130) : along(100, 15, (y - 665) / 70);
    const fall = y < 790 ? ease((y - 665) / 125) : 1 - ease((y - 790) / 94);
    return [Math.sign(x - 355) * push * ease((d - keep) / (y < 600 ? 40 : along(60, 120, (y - 665) / 70))), drop * fall];
  }
  function field(x, y, a) {
    const falloff = (p, c, r) => Math.max(0, 1 - Math.abs(p - c) / r);
    const smooth = (z) => z * z * (3 - 2 * z);
    const neck = smooth(falloff(y, 741, 160));
    const cheeks = smooth(falloff(y, 513, 171));
    const skull = smooth(falloff(y, 219, 177));
    const sides = 1 + (a.width[0] - 1) * skull + (a.width[1] - 1) * cheeks + (a.width[2] - 1) * neck;
    const brow = smooth(falloff(y, 386, 48));
    const mouth = smooth(falloff(y, 645, 48));
    const side = x < 355 ? -1 : 1;
    const reach = Math.min(1, Math.abs(x - 355) / 78) * smooth(falloff(x, 355, 184));
    // P14-09: the corners' reach and lift (a head plate's own, for its wider mouth parts).
    const corner = Math.min(1, Math.abs(x - 355) / a.reach[0]) * smooth(falloff(x, 355, a.reach[1])) * a.reach[2];
    const bridge = smooth(falloff(x, 355, 114)) * smooth(falloff(y, 552, 120));
    const noseTip = smooth(falloff(x, 355, 108)) * smooth(falloff(y, 584, 93));
    const eyeCenter = a.eyeCenters[side < 0 ? 0 : 1];
    const eyeCore = smooth(falloff(y, 425, 58)) * smooth(falloff(x, eyeCenter, 82));
    const eyeX = (x - eyeCenter) * (a.eyeShape.width - 1) * eyeCore * 1.65 + side * a.eyeShape.spacing * (15 * eyeCore + 9 * brow * smooth(falloff(x, eyeCenter, 95)));
    const eyeY = ((y - 425) * (a.eyeShape.height - 1) * 1.8 - side * (x - eyeCenter) * a.eyeShape.tilt * 0.22 + (y < 425 ? 1 : -1) * a.tense) * eyeCore;
    const eyebrow = (a.eyebrow ? 5 : 0) + a.brow * (0.72 + (1 - reach) * 0.65) + (a.wary && x > 355 ? -13 : 0);
    const lipsX = (x - 355) * (a.lipShape.width - 1) * mouth * smooth(falloff(x, 355, 152)) * 1.65;
    const lipsY = ((y - 645) * (a.lipShape.fullness - 1) * 1.6 + a.mouth * corner + (a.sneer && x > 355 ? -26 * reach : 0)) * mouth;
    const [jawX, jawY] = a.jaw ? jawAt(x, y, a.jaw) : [0, 0];
    return [355 + (x - 355) * (sides + (a.noseShape.width - 1) * bridge * 1.1) + a.noseShape.curve * 12 * bridge + eyeX + lipsX + jawX, y + jawY + (y - 427) * (a.width[3] - 1) + eyebrow * brow + (a.noseShape.length - 1) * 76 * noseTip + eyeY + lipsY];
  }
  const MESH_X = [0, 95, 162, 207, 242, 263, 285, 311, 333, 355, 378, 401, 425, 447, 468, 503, 548, 620, 712];
  const MESH_Y = [0, 130, 248, 336, 366, 386, 401, 415, 425, 437, 453, 480, 516, 550, 578, 601, 622, 637, 645, 654, 675, 701, 748, 790, 860, 912];
  function warp(ctx, source, a) {
    const m = ctx.getTransform ? ctx.getTransform() : null;
    const overlap = 0.6 / Math.max(0.05, Math.min(1, m ? Math.hypot(m.a, m.b) : 1)); // plane units for ~0.6 device px
    // An underlay of the same warp, row by row (each row scaled as its outline is), so a seam between the
    // triangles above it shows the same skin, never the backdrop.
    for (let r = 1; r < MESH_Y.length; r++) {
      const top = MESH_Y[r - 1];
      const bottom = MESH_Y[r];
      const A = field(0, top, a);
      const B = field(712, bottom, a);
      if (a.jaw) {
        // The jaw's warp moves the sides by a distance, not a scale: measure the row where its outline is.
        const l = field(170, (top + bottom) / 2, a)[0];
        const k = (field(540, (top + bottom) / 2, a)[0] - l) / 370;
        A[0] = l - 170 * k;
        B[0] = A[0] + 712 * k;
      }
      ctx.drawImage(source, 0, top, 712, bottom - top, A[0], A[1], B[0] - A[0], B[1] - A[1] + 0.3);
    }
    // The jaw and neck share one mesh, so their outlines stay joined.
    for (let r = 1; r < MESH_Y.length; r++) {
      const top = MESH_Y[r - 1];
      const bottom = MESH_Y[r];
      if (bottom < 336) {
        const A = field(0, top, a);
        const B = field(712, bottom, a);
        ctx.drawImage(source, 0, top, 712, bottom - top, A[0], A[1], B[0] - A[0], B[1] - A[1] + 0.3);
        continue;
      }
      for (let c = 1; c < MESH_X.length; c++) {
        const p = [MESH_X[c - 1], top];
        const q = [MESH_X[c], top];
        const s = [MESH_X[c - 1], bottom];
        const t = [MESH_X[c], bottom];
        const P = field(...p, a);
        const Q = field(...q, a);
        const S = field(...s, a);
        const T = field(...t, a);
        G.attachments.triangle(ctx, source, p, q, s, P, Q, S, overlap);
        G.attachments.triangle(ctx, source, s, t, q, S, T, Q, overlap);
      }
    }
  }

  // ---- Hair, beard, markings and headwear studies ----

  function hairStudy(ctx, group, id, color, paletteId) {
    const src = V().get(group, id);
    const a = art(group, id);
    const shade = H().palette(color, paletteId);
    const [x, y, width, height] = src.placement;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / src.width, height / src.height);
    ctx.lineJoin = 'round';
    ctx.fillStyle = shade('#542c20');
    ctx.fill(a.silhouette, 'evenodd');
    ctx.clip(a.silhouette, 'evenodd');
    layers(ctx, a.base, paintTones(shade, group === 'beard' ? 12 : 9), 1.65);
    detail(ctx, a, shade, 1, group === 'beard' ? 0.45 : 0.67);
    ctx.restore();
  }

  /** The short cut: the reference hero's painting, its hair clipped out and recoloured. */
  function shortHair(ctx, color) {
    const a = art('reference', 'hero');
    const shade = H().palette(color, 'short');
    ctx.save();
    ctx.clip(path(H().SHORT_HAIR));
    ctx.lineJoin = 'round';
    ctx.fillStyle = shade('#633821');
    ctx.fill(a.silhouette, 'evenodd');
    ctx.clip(a.silhouette, 'evenodd');
    layers(ctx, a.base, shade, 1.9);
    detail(ctx, a, shade, 1.1, 0.72);
    ctx.restore();
  }

  const STUBBLE_JAW = 'M170 500 C182 532 186 566 206 590 Q244 624 267 650 Q274 695 320 708 Q354 728 396 707 Q446 686 451 649 Q485 613 507 590 C529 565 527 531 541 504 C549 592 538 672 515 717 Q475 784 412 799 Q356 824 302 802 Q237 783 198 721 C173 680 161 599 170 500Z';
  const STUBBLE_LIP = 'M237 649 Q263 607 300 594 Q330 585 354 600 Q381 585 416 595 Q448 609 472 649 Q449 644 428 631 Q391 616 354 628 Q317 615 282 631 Q258 644 237 649Z';
  const beardPieces = (style) => (style === 'clean' || style === 'stubble' ? [] : style === 'moustache' ? [`lip-${LIP_STYLE.moustache}`] : [style, `lip-${LIP_STYLE[style]}`]);
  function stubble(ctx, L, F, standalone = false) {
    const random = G.rng((L.seed || 219) + 677);
    const skin = L.skin || '#e2b48c';
    const color = G.fig.beardColor(F, skin);
    const strand = H().ramp(color);
    const shadow = ctx.createLinearGradient(360, 505, 360, 802);
    shadow.addColorStop(0, `${color}00`);
    shadow.addColorStop(0.32, `${color}68`);
    shadow.addColorStop(0.68, `${color}b0`);
    shadow.addColorStop(1, `${color}df`);
    const patch = (commands, [x0, y0, x1, y1], count, underpaint) => {
      const mask = path(commands);
      ctx.save();
      ctx.clip(mask);
      ctx.fillStyle = underpaint;
      ctx.fill(mask);
      const strokes = ['', '', ''];
      for (let i = 0; i < count; i++) {
        const x = x0 + (x1 - x0) * random();
        const y = y0 + (y1 - y0) * random();
        const length = 3 + random() * 5;
        const width = 0.8 + random() * 1.8;
        const slant = (354 - x) * 0.012;
        strokes[i % 3] += `M${x.toFixed(1)} ${y.toFixed(1)}q${slant.toFixed(1)} ${(length * 0.45).toFixed(1)} ${(slant + width).toFixed(1)} ${length.toFixed(1)}l${(-width - 0.5).toFixed(1)} -.8Z`;
      }
      const alpha = ctx.globalAlpha;
      const pigments = [strand(0.52), strand(0.35), strand(0.73)];
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = pigments[i];
        ctx.globalAlpha = alpha * (i === 2 ? 0.32 : 0.68);
        ctx.fill(new root.Path2D(strokes[i])); // seeded per look; not worth keeping
      }
      ctx.restore();
    };
    ctx.save();
    if (!standalone) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha *= G.fig.STUBBLE_OPACITY;
    }
    patch(STUBBLE_JAW, [163, 518, 545, 810], 1820, shadow);
    patch(STUBBLE_LIP, [236, 585, 473, 655], 350, `${color}98`);
    ctx.restore();
  }

  function markings(ctx, L, list) {
    const skin = L.skin || '#e2b48c';
    const shadow = tone(skin, -0.41);
    const light = tone(skin, 0.24);
    const fill = (d, c) => {
      ctx.fillStyle = c;
      ctx.fill(path(d));
    };
    const line = (d, c, w) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke(path(d));
    };
    for (const m of list || []) {
      ctx.save();
      ctx.lineCap = 'round';
      if (m === 'freckles') {
        const random = G.rng((L.seed || 219) + 381);
        for (let i = 0; i < 38; i++) {
          const x = 219 + random() * 265;
          const y = 481 + random() * 44 + 0.16 * Math.abs(x - 355);
          const r = 0.9 + random() * 2;
          ctx.globalAlpha = 0.35 + random() * 0.42;
          ctx.fillStyle = shadow;
          ctx.beginPath();
          ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (m === 'brow-scar') {
        fill('M481 342 Q471 360 461 392 L456 400 Q455 387 460 375 Q467 355 481 342Z', tone(skin, 0.27));
        line('M481 342 Q471 357 467 370 M462 383 L457 398', shadow, 1.9);
      } else if (m === 'cheek-scar') {
        fill('M484 479 Q473 506 452 522 Q437 537 431 561 Q431 542 441 527 Q459 511 468 498Z', tone(skin, 0.28));
        line('M484 479 Q473 506 452 522 Q437 537 431 561', shadow, 1.85);
      } else if (m === 'beauty-mark') fill('M452 481 C452 476 459 475 461 480 C464 488 451 489 452 481Z', shadow);
      else if (m === 'sun-lines') {
        ctx.globalAlpha = 0.64;
        line('M270 310 Q318 301 366 306 M302 328 Q366 320 416 326 M216 434 L198 443 M497 434 L512 441 M242 469 Q268 480 300 472 M415 472 Q446 480 472 467 M287 611 Q270 627 269 647 M420 610 Q437 627 439 647', shadow, 2.1);
        line('M270 312 Q318 303 366 308 M242 471 Q268 482 300 474 M415 474 Q446 482 472 469', light, 1.45);
      }
      ctx.restore();
    }
  }

  // ---- P17-40: earrings, a ribbon, a comb ----

  function earrings(ctx, lobes) {
    for (const [x, y] of lobes) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1.45, 1.45); // seen at the editor's size
      ctx.strokeStyle = '#4b2c18';
      ctx.beginPath();
      ctx.ellipse(0, 9, 7.5, 10, 0, 0, Math.PI * 2);
      ctx.lineWidth = 7.5;
      ctx.stroke();
      ctx.strokeStyle = '#d3a04a';
      ctx.lineWidth = 4.4;
      ctx.stroke();
      ctx.strokeStyle = '#f6dc98';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-1, 7, 7.5, Math.PI * 0.95, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#4b2c18';
      ctx.beginPath();
      ctx.arc(0, 24, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b5483c';
      ctx.beginPath();
      ctx.arc(0, 24, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const RIBBON = 'M108 372 Q112 246 196 160 Q270 96 355 94 Q442 96 516 160 Q600 246 604 372';
  const BOW = ['M164 190 Q118 148 96 168 Q84 196 104 224 Q136 226 164 196Z', 'M166 188 Q176 138 206 130 Q232 142 226 172 Q202 196 168 196Z', 'M158 200 Q140 236 112 262 L128 270 142 290 Q166 246 168 204Z'];
  /** On the hair, in its own outline: a ribbon round the head with its bow, or a comb over the temple. */
  function hairOrnaments(ctx, list, rec, color) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (list.includes('ribbon')) {
      const dye = HEX.test(color) ? color : '#8f3a33';
      ctx.save();
      if (rec) {
        const [x, y, w, h] = rec.placement;
        ctx.translate(x, y);
        ctx.scale(w / rec.width, h / rec.height);
        ctx.clip(path(rec.silhouette), 'evenodd');
        ctx.scale(rec.width / w, rec.height / h);
        ctx.translate(-x, -y);
      } else ctx.clip(path(H().SHORT_HAIR));
      for (const [c, w] of [[tone(dye, -0.62), 25], [dye, 19], [tone(dye, 0.2), 6]]) {
        const tucked = ctx.createLinearGradient(0, 270, 0, 350); // its ends go in under the hair
        tucked.addColorStop(0, c);
        tucked.addColorStop(1, `${c}00`);
        ctx.strokeStyle = tucked;
        ctx.lineWidth = w;
        ctx.stroke(path(RIBBON));
      }
      ctx.restore();
      for (const d of BOW) {
        ctx.fillStyle = dye;
        ctx.fill(path(d));
        ctx.strokeStyle = tone(dye, -0.62);
        ctx.lineWidth = 3.4;
        ctx.stroke(path(d));
      }
      ctx.strokeStyle = tone(dye, 0.24);
      ctx.lineWidth = 3;
      ctx.stroke(path('M150 190 Q122 172 106 182 M176 184 Q186 156 204 146 M152 218 Q142 238 130 252'));
      ctx.fillStyle = tone(dye, -0.18);
      ctx.strokeStyle = tone(dye, -0.62);
      ctx.beginPath();
      ctx.ellipse(165, 194, 11, 13, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (list.includes('comb')) {
      ctx.translate(498, 176);
      ctx.rotate(0.72);
      ctx.scale(1.3, 1.3);
      ctx.fillStyle = '#5b3a20';
      ctx.fill(path('M-48 6 Q-44 -30 0 -36 Q44 -30 48 6 L42 12 H-42Z'));
      ctx.fillStyle = '#f0deb2';
      ctx.fill(path('M-43 5 Q-39 -26 0 -31 Q39 -26 43 5Z'));
      ctx.strokeStyle = '#8d6537';
      ctx.lineWidth = 2.6;
      ctx.stroke(path('M-33 2 Q-28 -17 0 -20 Q28 -17 33 2 M-16 1 Q-14 -9 0 -10 Q14 -9 16 1'));
      ctx.strokeStyle = '#fbeec6';
      ctx.lineWidth = 2;
      ctx.stroke(path('M-37 -6 Q-28 -23 -4 -27'));
      for (const x of [-24, 0, 24]) {
        ctx.fillStyle = '#5b3a20';
        ctx.beginPath();
        ctx.arc(x, x ? -14 : -20, 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9fc0b6';
        ctx.beginPath();
        ctx.arc(x, x ? -14 : -20, 3.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#8d6537';
      ctx.lineWidth = 3.4;
      ctx.stroke(path('M-36 9 v13 M-24 10 v16 M-12 10 v17 M0 10 v18 M12 10 v17 M24 10 v16 M36 9 v13'));
    }
    ctx.restore();
  }

  /** What covers the head under a policy: the look's own helmet or hat ('worn'), none ('bare'); a crown always. */
  function covering(L, headwear = 'worn') {
    const worn = headwear === 'bare' ? null : G.v02.gearOf(L);
    let ring = L.crown ? G.v02.ringOf(L) : null; // a crown, a lord's circlet, a lady's veil and circlet
    if (worn && ring === 'veil-circlet') ring = 'circlet'; // under a helmet or a hat, only the band shows
    const wear = worn || ring;
    if (!wear) return null;
    const color = TEXTILE.includes(wear) ? G.v02.gearColor(L, wear) : null;
    return { wear, color, plume: L.plume || '#9b4635', ring: ring && wear !== ring ? ring : null };
  }
  /** The ears go behind a coif's or a kerchief's side panels, whatever the face; under a veil only their tops (they poked out where the veil is tight). */
  function clipCoveredEars(ctx, cover) {
    if (cover?.wear === 'veil-circlet') {
      ctx.clip(path('M0 0H712V320H566V470H712V920H0V470H144V320H0Z'));
      return;
    }
    if (cover?.wear !== 'coif' && cover?.wear !== 'kerchief') return;
    ctx.clip(path('M0 0H712V344H575 Q568 397 550 446 Q544 508 533 559 Q531 600 549 619 L712 628V920H0V628L161 619 Q181 600 177 559 Q165 508 161 446 Q143 397 137 344H0Z'));
  }
  function headwear(ctx, cover) {
    const { wear, color, plume, ring } = cover;
    const src = V().get('gear', wear);
    const a = art('gear', wear);
    const [x, y, width, height] = src.placement;
    let shade = TEXTILE.includes(wear) ? clothPalette(color) : (p) => p;
    if (wear === 'plumed' || wear === 'crest') {
      const feather = clothPalette(plume);
      shade = (p) => {
        const [r, g, b] = channels(p);
        return r > g * 1.5 && r > g + 24 && g < b * 1.6 ? feather(p) : p;
      };
    }
    const section = (from, to, top, bottom) => {
      const vertical = (bottom - top) / ((to - from) * src.height);
      ctx.save();
      if (src.bands) ctx.clip(path(`M${x - 1} ${top - 0.4}h${width + 2}v${bottom - top + 0.8}h-${width + 2}Z`));
      ctx.translate(x, top - from * src.height * vertical);
      ctx.scale(width / src.width, vertical);
      ctx.lineJoin = 'round';
      ctx.fillStyle = shade(src.baseColor);
      ctx.fill(a.silhouette, 'evenodd');
      ctx.clip(a.silhouette, 'evenodd');
      layers(ctx, a.base, paintTones(shade, TEXTILE.includes(wear) ? 13 : 10), 1.3);
      detail(ctx, a, shade, 0.85, TEXTILE.includes(wear) ? 0.48 : 0.62);
      ctx.restore();
    };
    if (src.bands) {
      for (let i = 1; i < src.bands.length; i++) section(src.bands[i - 1][0], src.bands[i][0], src.bands[i - 1][1], src.bands[i][1]);
    } else section(0, 1, y, y + height);
    if (ring) headwear(ctx, { wear: ring, color: null });
  }

  // ---- A whole portrait ----

  /** Which face study a look takes: by sex, age and role, else by the face's shape. */
  function studyOf(L, D, role) {
    const old = role === 'elder' || Boolean(G.fig.features(L).old);
    if (L.female) {
      if (old) return FULL_FACED.includes(D.shape) ? 'roundElder' : 'elder';
      // P17-40: one in five of the women you meet has the weathered face; a hero has the one her shape names.
      return role !== 'hero' && role !== 'innkeeper' && G.fig.num(`scout|${L.seed ?? 1}`) % 5 === 0 ? 'scout' : FEMININE[D.shape] || 'woman';
    }
    if (role !== 'hero' && (old || role === 'sergeant')) return 'veteran';
    return MASCULINE[D.shape] || 'man';
  }

  /**
   * P14-09: the parts a look's face takes on the head plate, by the contract's ids: the part painted for
   * the id on that base (`exact`), else the base's default part, which the warp then shapes as before.
   */
  function features(L, role) {
    const base = baseOf(L, role);
    const f = G.fig.contractOf(L).face || {};
    const out = { features: {}, exact: {} };
    for (const group of PARTS) {
      const id = f[group];
      out.exact[group] = Boolean(id) && V().has(group, partOf(base, id));
      out.features[group] = partOf(base, out.exact[group] ? id : PART_DEFAULT[group]);
    }
    return out;
  }
  /** Whole studies (the default) or the modular head ('modular', the P14-09 pilot): opts.faces, else G.portrait.faces. */
  const faceMode = (opts) => {
    const mode = opts.faces || G.portrait.faces;
    if (mode === 'drawn') return 'drawn';
    return mode === 'modular' && V().has('heads', 'oval') ? 'modular' : 'studies';
  };

  /** The records a look's portrait needs, and what it will draw. */
  function plan(L, opts = {}) {
    const D = G.v02.design(L);
    const role = G.v02.ROLES.includes(opts.role) ? opts.role : L.lookChosen ? 'hero' : 'local';
    const cover = covering(L, opts.headwear);
    const mode = faceMode(opts);
    const modular = mode === 'modular' ? features(L, role) : null;
    const head = modular ? headOf(baseOf(L, role), D.shape) : null;
    const study = modular ? [head, ...PARTS.map((g) => modular.features[g])].join('+') : studyOf(L, D, role);
    const style = D.hairStyle;
    const hair = style !== 'bald' && cover?.wear !== 'great';
    const beard = D.beardStyle;
    const faceParts = modular ? [['heads', head], ...PARTS.map((g) => [g, modular.features[g]])] : mode === 'drawn' ? [] : [['faces', study]];
    const parts = [...faceParts, ...beardPieces(beard).map((id) => ['beard', id])];
    const record = hair && V().has('hair', style);
    if (record) parts.push(['hair', style]);
    if (hair && style === 'short') parts.push(['reference', 'hero']);
    if (cover) parts.push(['gear', cover.wear]);
    if (cover?.ring) parts.push(['gear', cover.ring]);
    const { markings: markingList = [], ornaments = [] } = G.fig.contractOf(L);
    // P17-40: under a helmet or a hat only the earrings could show, and a wrap hides the ears.
    const ears = ornaments.includes('earrings') && !['hood', 'coif', 'kerchief', 'veil-circlet', 'great', 'bascinet'].includes(cover?.wear);
    const inHair = hair && !cover ? ornaments.filter((o) => o !== 'earrings') : [];
    return { D, role, cover, study, head, mode, features: modular?.features, exact: modular?.exact, style, hair, record, beard, parts, markings: markingList, ears, inHair };
  }

  const paintedBeardTargets = {
    man: [
      [174, 530],
      [537, 530],
      [267, 643],
      [453, 643],
      [355, 786],
    ],
    roundMan: [
      [157, 541],
      [553, 541],
      [272, 648],
      [441, 648],
      [355, 799],
    ],
    taperedMan: [
      [186, 535],
      [524, 535],
      [275, 644],
      [437, 644],
      [355, 787],
    ],
    squareMan: [
      [154, 541],
      [558, 541],
      [262, 648],
      [453, 648],
      [356, 802],
    ],
    longMan: [
      [192, 538],
      [520, 538],
      [268, 647],
      [442, 647],
      [356, 806],
    ],
    woman: [
      [165, 531],
      [545, 531],
      [268, 644],
      [448, 644],
      [355, 787],
    ],
    elder: [
      [162, 532],
      [550, 532],
      [266, 645],
      [446, 645],
      [357, 787],
    ],
    scout: [
      [190, 531],
      [521, 531],
      [269, 645],
      [440, 645],
      [352, 788],
    ],
    veteran: [
      [143, 542],
      [567, 542],
      [266, 645],
      [449, 645],
      [355, 802],
    ],
  };

  function beardTargets(p, layout) {
    if (!layout) return paintedBeardTargets[p.head ? { oval: 'woman', square: 'squareMan', man: 'man', 'old-woman': 'elder', 'old-man': 'veteran' }[p.head] : STUDY[p.study].like || p.study];
    const { cheekWidth, chin, mouthWidth, corner, rightCorner } = layout;
    const cheekRoot = cheekWidth - 19;
    return [
      [355 - cheekRoot, 519],
      [355 + cheekRoot, 519],
      [355 - mouthWidth, corner],
      [355 + mouthWidth, rightCorner],
      [355, chin + 5],
    ];
  }

  function scalpLandmarks(p, layout, adjustment) {
    if (layout) {
      const { temple } = layout;
      return [
        [355, 85],
        [355 - temple * 0.83, 239],
        [355 + temple * 0.85, 239],
        [355 - temple, 380],
        [355 + temple, 380],
      ];
    }
    const [upperLeft, upperRight, left, right] =
      G.attachments.paintedScalps[p.head ? { oval: 'woman', square: 'squareMan', man: 'man', 'old-woman': 'elder', 'old-man': 'veteran' }[p.head] : STUDY[p.study].like || p.study];
    return [
      [355, 97],
      [upperLeft, 235],
      [upperRight, 235],
      [left, 380],
      [right, 380],
    ].map((point) => field(...point, adjustment));
  }

  const accessoryPadding = 120;
  const accessoryResolution = 0.65;
  const accessoryCache = new Map();
  function accessoryLayer(key, paint) {
    let layer = accessoryCache.get(key);
    if (!layer) {
      layer = canvasOf((PLANE.width + 2 * accessoryPadding) * accessoryResolution, (PLANE.height + 2 * accessoryPadding) * accessoryResolution);
      const ink = layer.getContext('2d');
      ink.scale(accessoryResolution, accessoryResolution);
      ink.translate(accessoryPadding, accessoryPadding);
      paint(ink);
      if (accessoryCache.size >= 10) accessoryCache.delete(accessoryCache.keys().next().value);
      accessoryCache.set(key, layer);
    }
    return layer;
  }

  function paintHeadAttachment(ctx, attachment, key, paint) {
    if (!attachment?.transform) {
      paint(ctx);
      return;
    }
    G.attachments.drawAttachmentMesh(
      ctx,
      accessoryLayer(key, paint),
      attachment.from,
      attachment.transform,
      [-105, 355, 817],
      [-95, 325, 530, 735, 990],
      accessoryPadding,
      accessoryResolution,
    );
  }

  // Hair is under the opaque covering. These masks tuck away the volume above
  // the band and keep hair inside the opening of close-fitting wraps.
  const openBands = {
    cap: [408, 356],
    brim: [352, 295],
    furhat: [399, 350],
    kettle: [350, 283],
    nasal: [387, 314],
    spangen: [393, 326],
    sallet: [425, 337],
    plumed: [386, 320],
    crest: [386, 320],
  };
  const wrapOpenings = {
    hood: [
      [174, 419],
      [203, 309],
      [244, 243],
      [355, 216],
      [470, 247],
      [515, 306],
      [539, 425],
      [518, 568],
      [449, 665],
      [355, 717],
      [262, 665],
      [193, 565],
    ],
    coif: [
      [165, 424],
      [196, 335],
      [259, 268],
      [355, 253],
      [454, 273],
      [514, 339],
      [546, 428],
      [525, 565],
      [464, 648],
      [355, 716],
      [253, 648],
      [188, 565],
    ],
    kerchief: [
      [181, 414],
      [208, 341],
      [274, 287],
      [355, 273],
      [451, 287],
      [504, 334],
      [535, 411],
      [519, 545],
      [468, 632],
      [355, 691],
      [251, 639],
      [193, 548],
    ],
    bascinet: [
      [199, 416],
      [232, 347],
      [355, 328],
      [480, 350],
      [515, 414],
      [495, 541],
      [431, 599],
      [355, 624],
      [274, 596],
      [217, 539],
    ],
    'veil-circlet': [
      [167, 420],
      [192, 321],
      [250, 270],
      [355, 244],
      [458, 272],
      [514, 324],
      [544, 420],
      [505, 565],
      [355, 699],
      [211, 565],
    ],
    great: [
      [227, 409],
      [483, 409],
      [483, 450],
      [227, 450],
    ],
  };

  function clipUnderCover(ctx, wear, attachment) {
    if (!wear || wear === 'crown' || wear === 'circlet') return;
    const band = openBands[wear];
    const border = band
      ? [
          [-105, band[0]],
          [137, band[0]],
          [240, band[1] + 10],
          [355, band[1]],
          [472, band[1] + 10],
          [579, band[0]],
          [817, band[0]],
          [817, 990],
          [-105, 990],
        ]
      : wrapOpenings[wear];
    if (!border) return;
    ctx.beginPath();
    border.forEach(([x, y], i) => {
      // The visible ends below an open band follow the hair, rather than the helmet.
      const point = attachment?.transform && y < 900 ? attachment.transform(x, y) : [x, y];
      if (i === 0) ctx.moveTo(...point);
      else ctx.lineTo(...point);
    });
    ctx.closePath();
    ctx.clip();
  }

  function showAttachmentAnchors(ctx, from, to, adjustment, fitted) {
    const locate = (point) => (adjustment ? field(...point, adjustment) : point);
    ctx.save();
    for (let i = 0; i < to.length; i++) {
      const [x, y] = locate(to[i]);
      ctx.beginPath();
      if (!fitted) {
        const [u, v] = locate(from[i]);
        ctx.moveTo(u, v);
        ctx.lineTo(x, y);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#e2d5a4';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(u, v, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#73bdd2';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffdb75';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#352920';
      ctx.stroke();
    }
    ctx.restore();
  }

  const scalpEnvelopes = new Map();
  function clipScalpUnderCover(ctx, cover, attachment) {
    const wear = cover?.wear;
    if (!wear || wear === 'crown' || wear === 'circlet') return;
    let envelope = scalpEnvelopes.get(wear);
    if (!envelope) {
      const layer = accessoryLayer(`envelope|${wear}`, (ink) => headwear(ink, { wear, color: null, plume: '#9b4635' }));
      const ink = layer.getContext('2d');
      if (!ink.getImageData) return;
      const { width, height } = layer;
      const { data } = ink.getImageData(0, 0, width, height);
      const left = [],
        right = [];
      const limit = openBands[wear]?.[0] || 412;
      for (let row = 0; row < height; row += 3) {
        const y = row / accessoryResolution - accessoryPadding;
        if (y >= limit) break;
        let l = 0,
          r = width - 1;
        while (l <= r && data[(row * width + l) * 4 + 3] < 160) l++;
        if (l > r) continue;
        while (r > l && data[(row * width + r) * 4 + 3] < 160) r--;
        left.push([l / accessoryResolution - accessoryPadding, y]);
        right.push([r / accessoryResolution - accessoryPadding, y]);
      }
      if (!left.length) return;
      const hem = left.at(-1)[1];
      envelope = [...left, [-110, hem], [-110, 946], [822, 946], [822, hem], ...right.reverse()];
      scalpEnvelopes.set(wear, envelope);
    }
    ctx.beginPath();
    for (const [i, point] of envelope.entries()) {
      const p = attachment?.transform && point[1] < 900 ? attachment.transform(...point) : point;
      if (i === 0) ctx.moveTo(...p);
      else ctx.lineTo(...p);
    }
    ctx.closePath();
    ctx.clip();
  }

  function beardLayer(ctx, L, F, style, standalone = false) {
    if (style === 'stubble') stubble(ctx, L, F, standalone);
    else for (const id of beardPieces(style)) hairStudy(ctx, 'beard', id, G.fig.beardColor(F), `beard:${id}`);
  }

  function fitPortraitBeard(ctx, L, F, style, from, to) {
    const layer = canvasOf(712, 912);
    const fitted = canvasOf(712, 912);
    beardLayer(layer.getContext('2d'), L, F, style, true);
    G.attachments.drawAttachmentMesh(fitted.getContext('2d'), layer, from, G.attachments.attachmentWarp(from, to), [112, 219, 355, 491, 600], [460, 560, 610, 690, 744, 838, 912]);
    ctx.save();
    if (style === 'stubble') {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha *= G.fig.STUBBLE_OPACITY;
    }
    ctx.drawImage(fitted, 0, 0);
    ctx.restore();
  }

  const FRAME = { menu: [0.93, 0.94], dialogue: [0.98, 0.98], list: [1.25, 1.25] };

  /** Paint a look's portrait into a w×h box at the origin: 'ready', 'loading' (onSettle later) or 'error'. */
  let lastState = 'ready'; // what the last paint found (draw reports it)
  function paint(ctx, w, h, L, opts = {}) {
    const p = plan(L, opts);
    const state = V().prepare(p.parts, opts.onSettle);
    lastState = state;
    if (state !== 'ready') return state;
    const F = G.fig.features(L);
    const drawn = p.mode === 'drawn';
    const layout = drawn ? G.drawnFace.layout(L, p.D) : null;
    const base = drawn ? null : faceBase(p, L.skin || '#e2b48c', F.eyes);
    const adjust = drawn ? null : offsets(p.D, p.role, p);
    const fit = opts.fit !== false;
    const scalp = scalpLandmarks(p, layout, adjust);
    const A = G.attachments;
    const hairFit = p.hair ? A.headAttachment(A.hairSeating[p.style] || A.hairSeating.short, scalp, fit) : null;
    const gearFit = p.cover ? A.headAttachment(A.coverSeating[p.cover.wear], scalp, fit) : null;
    const beardFrom = A.beardAnchors[p.beard];
    const beardTo = beardFrom ? beardTargets(p, layout) : null;
    const hairRec = p.record ? V().get('hair', p.style) : null;
    const [gx, gy, gw, gh] = p.cover ? V().get('gear', p.cover.wear).placement : [0, 42, 712, 0];
    const hairVolume = p.hair && (!p.cover || ['crown', 'circlet'].includes(p.cover.wear));
    const [hl, ht, hr, hb] = (hairVolume && hairRec?.frame) || [
      0, hairVolume && p.style === 'bun' ? -22 : hairVolume && p.style === 'short' ? -4 : 42,
      712, p.cover && openBands[p.cover.wear] ? Math.max(890, hairRec?.frame?.[3] || 0) : 890,
    ];
    const hanging = hairRec && (hairVolume || openBands[p.cover?.wear]);
    const hairBottom = hanging && hairFit.transform
      ? Math.max(hb, ...[hl, 355, hr].map((x) => hairFit.transform(x, hb)[1]))
      : hb;
    const left = Math.min(gx, hl);
    const top = Math.min(gy, ht);
    const width = Math.max(gx + gw, hr) - left;
    const height = Math.max(gy + gh, hairBottom, p.beard === 'forked' ? 912 : 0) - top;
    const [fw, fh] = FRAME[opts.context] || FRAME.menu;
    const scale = Math.min((w * fw) / width, (h * fh) / height);
    const shift = opts.context === 'list' ? h * 0.08 : 0; // the face close: its middle in the middle
    const color = L.hair || '#a8743e';
    ctx.save();
    ctx.translate((w - width * scale) * 0.5 - left * scale, (h - height * scale) * 0.5 - top * scale + shift);
    ctx.scale(scale, scale);
    if (p.hair && !hairRec && ['long', 'waves', 'bun', 'tied'].includes(p.style)) {
      ctx.save();
      clipUnderCover(ctx, p.cover?.wear, gearFit);
      paintHeadAttachment(ctx, hairFit, `hair-back|${p.style}|${color}`, (ink) => H().behind(ink, p.style, color));
      ctx.restore();
    }
    ctx.save();
    clipScalpUnderCover(ctx, p.cover, gearFit);
    clipCoveredEars(ctx, p.cover);
    if (drawn || beardFrom || p.markings.length || p.ears) {
      const face = canvasOf(PLANE.width, PLANE.height);
      const c = face.getContext('2d');
      if (drawn) G.drawnFace.paint(c, L, F, p.D, p.role === 'elder' || F.old, layout);
      else c.drawImage(base, 0, 0);
      markings(c, L, p.markings);
      if (p.ears) earrings(c, (!p.head && !drawn && sourceOf(p).lobes) || [[161, 578], [549, 578]]);
      if (fit && beardFrom) fitPortraitBeard(c, L, F, p.beard, beardFrom, beardTo);
      else if (beardFrom) beardLayer(c, L, F, p.beard);
      if (drawn) ctx.drawImage(face, 0, 0);
      else warp(ctx, face, adjust);
    } else warp(ctx, base, adjust);
    ctx.restore();
    if (p.hair) {
      ctx.save();
      clipUnderCover(ctx, p.cover?.wear, gearFit);
      const dye = p.inHair.includes('ribbon') ? L.cloak : '';
      paintHeadAttachment(ctx, hairFit, `hair-front|${p.style}|${color}|${p.inHair}|${dye}`, (ink) => {
        if (hairRec) hairStudy(ink, 'hair', p.style, color, p.style);
        else if (p.style === 'short') shortHair(ink, color);
        else H().foreground(ink, p.style, color);
        if (p.inHair.length) hairOrnaments(ink, p.inHair, hairRec, L.cloak);
      });
      ctx.restore();
    }
    if (p.cover) {
      const { wear, color: dye, plume, ring } = p.cover;
      paintHeadAttachment(ctx, gearFit, `cover|${wear}|${dye}|${plume}`, (ink) => headwear(ink, { wear, color: dye, plume }));
      if (ring) {
        const ringFit = A.headAttachment(A.coverSeating[ring], scalp, fit);
        paintHeadAttachment(ctx, ringFit, `cover|${ring}|gold`, (ink) => headwear(ink, { wear: ring, color: null }));
      }
    }
    if (opts.guides === 'beard' && beardFrom) showAttachmentAnchors(ctx, beardFrom, beardTo, adjust, fit);
    const guide = opts.guides === 'hair' ? hairFit : opts.guides === 'headwear' ? gearFit : null;
    if (guide) showAttachmentAnchors(ctx, guide.from, guide.to, null, fit);
    ctx.restore();
    return 'ready';
  }

  // ---- Finished portraits, cached (FINAL_BYTES of pixels), and the bust as the fallback ----

  const FINAL_BYTES = 24 * 1024 * 1024;
  const finals = new Map(); // key → { canvas, bytes, url }
  let finalBytes = 0;
  const DPR = () => Math.min(3, Math.max(1, Math.ceil(root.devicePixelRatio || 1)));
  const lookKey = (L) => JSON.stringify(L, (k, v) => (k === 'realm' && v && typeof v === 'object' ? v.color : v));
  const keyOf = (L, size, opts, k) => `${lookKey(L)}|${opts.context || 'menu'}|${opts.headwear || 'worn'}|${opts.role || ''}|${faceMode(opts)}|${opts.fit !== false}|${opts.guides || ''}|${size}|${k}`;

  const keyFor = (L, size = 96, opts = {}) => keyOf(L, size, opts, DPR());
  /** P16-09: is it finished already? (Asks for nothing.) */
  const ready = (L, size = 96, opts = {}) => finals.has(keyFor(L, size, opts));

  // P16-09: a face on its way shows an empty frame; the bust only when it fails or takes longer than SLOW ms.
  const SLOW = 1500;
  const asked = new Map(); // key → when it was first found loading
  const clockNow = () => (root.performance ? root.performance.now() : Date.now());
  function slow(L, size, opts) {
    const key = keyFor(L, size, opts);
    if (!asked.has(key)) {
      if (asked.size > 400) asked.clear();
      asked.set(key, clockNow());
    }
    return clockNow() - asked.get(key) >= SLOW;
  }
  /** The empty frame: the realm's backdrop alone. */
  function frame(ctx, x, y, w, L) {
    ctx.save();
    ctx.translate(x, y);
    backdrop(ctx, w, L);
    ctx.restore();
  }

  /** A finished portrait (`size` CSS px square at the screen's scale, on the realm's backdrop), or null while loading or failed. */
  function canvas(L, size = 96, opts = {}) {
    const k = DPR();
    const key = keyOf(L, size, opts, k);
    const hit = finals.get(key);
    if (hit) {
      finals.delete(key);
      finals.set(key, hit);
      return hit.canvas;
    }
    const px = Math.round(size * k);
    const face = canvasOf(px, px);
    const ctx = face.getContext('2d');
    ctx.scale(k, k);
    backdrop(ctx, size, L);
    if (paint(ctx, size, size, L, opts) !== 'ready') return null;
    const entry = { canvas: face, bytes: px * px * 4, url: null };
    finals.set(key, entry);
    asked.delete(key);
    finalBytes += entry.bytes;
    while (finalBytes > FINAL_BYTES && finals.size > 1) {
      const [oldest, e] = finals.entries().next().value;
      finals.delete(oldest);
      finalBytes -= e.bytes;
    }
    face.style.width = `${size}px`;
    face.style.height = `${size}px`;
    return face;
  }
  /** The same as an image URL (made once per finished portrait), or null while loading or failed. */
  function url(L, size = 96, opts = {}) {
    const c = canvas(L, size, opts);
    if (!c) return null;
    const e = finals.get(keyOf(L, size, opts, DPR()));
    e.url ||= c.toDataURL();
    return e.url;
  }
  function backdrop(ctx, size, L) {
    const R = G.realm(L.realm || 'neutral');
    ctx.fillStyle = tone(R.color, -0.62);
    ctx.fillRect(0, 0, size, size);
    G.ellipse(ctx, size * 0.47, size * 0.44, size * 0.4, size * 0.4);
    ctx.fillStyle = tone(R.color, -0.45);
    ctx.fill();
  }
  /**
   * G.ui.portrait's painted twin, at (x, y), w wide: the finished painted portrait when its records are in,
   * an empty frame while they load (P16-09), the bust when they fail or are slow to come, with `onSettle` to redraw when they come.
   */
  function draw(ctx, x, y, w, L, opts = {}) {
    const c = canvas(L, w, opts);
    if (c) {
      ctx.drawImage(c, x, y, w, w);
      return 'ready';
    }
    const loading = lastState === 'loading';
    if (loading && !slow(L, w, opts)) frame(ctx, x, y, w, L);
    else G.ui.portrait(ctx, x, y, w, L, { helm: opts.headwear !== 'bare' });
    // P14-08: what the loader said: 'loading' only when a request is in flight (onSettle will come);
    // 'error' after a recent failure or for a missing record (a later open asks again).
    return loading ? 'loading' : 'error';
  }

  /** P14-10: what the last paint found ('ready', 'loading' or 'error'), for a caller of `url` or `canvas` that got null. */
  const last = () => lastState;

  /** Cache sizes (for the tests, the benchmark and Debug). */
  function status() {
    return { finals: finals.size, finalBytes, bases: bases.size, paths: H().pathCount() };
  }
  function clear() {
    finals.clear();
    finalBytes = 0;
    bases.clear();
    accessoryCache.clear();
    scalpEnvelopes.clear();
  }

  G.portrait = { PLANE, STUDIES: Object.keys(STUDY), HEADS: Object.keys(HEADS), BASES: ['oval', 'man', 'old-woman', 'old-man'], PARTS, FINAL_BYTES, BASE_FACES, faces: 'studies', plan, features, covering, paint, canvas, url, keyFor, ready, SLOW, slow, frame, draw, last, status, clear };
})(typeof window !== 'undefined' ? window : globalThis);
