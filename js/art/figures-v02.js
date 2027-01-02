/* Crownless: the painted figure, "Classic Tempera V02" (P14-02, D-P14b; docs/PHASE-14-PLAN.md).
 * Ported from the Stonebridge lab (tools/stonebridge-art/runtime/stonebridge-classic-tempera.js,
 * -headgear.js, -beards.js, -face-features.js). The stock body, big head, short neck, facings and poses
 * stay G.fig's; this module paints over them: the head (eight face shapes, the eyes, nose, mouth and
 * expression of the appearance contract), the hair (15 styles), beards (7), headwear (15 pieces), the
 * coat's cut, the role's costume details and the paint (light, mid and shade masses) on cloth, cloak
 * and steel.
 *
 * What differs from the lab, on purpose (PHASE-14-PLAN §3, "No adapter"):
 * - No palette swap and no guessing: the role is an explicit argument (`P.role`, one of ROLES), the
 *   face, hair and beard come from the look's contract (G.fig.contractOf), the colours stay the look's
 *   own (the realm's tabard, the hero's chosen cloak).
 * - No Path2D: paths are drawn through G.fig.trace, like the rest of the people, so Node's counting
 *   contexts see the drawing.
 * - The front hair and the beard masks are silhouettes from the vector records, kept small in
 *   js/art/sprites-v02.js (scripts/make-v02-sprites.js). The street fetches no record.
 * Drawing only: it reads the look and the pose and changes nothing.
 */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { tone } = G;

  /** The roles that dress a figure differently (the lab's casts); everyone else is 'local'. */
  const ROLES = ['hero', 'guard', 'sergeant', 'innkeeper', 'elder', 'merchant', 'local'];
  const INK = '#483228';
  const GOLD = '#c9a16a';
  const BRASS = '#ead098';

  const trace = (ctx, d) => G.fig.trace(ctx, d);
  function shape(ctx, d, color, width = 1.65) {
    trace(ctx, d);
    ctx.fillStyle = color;
    ctx.fill();
    if (width) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function mark(ctx, d, color, width = 1.05) {
    trace(ctx, d);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function stud(ctx, x, y, r, color = GOLD) {
    G.ellipse(ctx, x, y, r, r * 0.86);
    G.fill(ctx, color);
  }
  function linear(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [at, c] of stops) g.addColorStop(at, c);
    return g;
  }

  /** Three clean paint masses (light, mid, shade) over a surface: 'face', 'cloth', 'cloak' or 'steel'. */
  const SURFACE = { face: [-11, -90, 12, -70], cloth: [-15, -61, 14, -20], cloak: [-18, -60, 12, -17], steel: [-13, -99, 12, -82] };
  // P16-02: a paint is the same gradient whoever wears the colour, so it is made once (a gradient is not
  // tied to the canvas that made it).
  const paints = { face: new Map(), cloth: new Map(), cloak: new Map(), steel: new Map() };
  function pigment(ctx, base, surface) {
    const kept = paints[surface];
    let paint = kept.get(base);
    if (!paint) {
      if (kept.size >= 500) kept.clear();
      paint = mixPaint(ctx, base, surface);
      kept.set(base, paint);
    }
    return paint;
  }
  function mixPaint(ctx, base, surface) {
    const [x0, y0, x1, y1] = SURFACE[surface];
    const light = tone(base, surface === 'steel' ? 0.29 : 0.19);
    const shade = tone(base, surface === 'face' ? -0.13 : -0.23);
    return linear(ctx, x0, y0, x1, y1, [[0, light], [0.31, light], [0.42, base], [0.71, base], [0.79, shade], [1, shade]]);
  }

  // ---- The face's parts (the lab's face-features catalogue: the same ids as the contract) ----

  const EYES = {
    natural: { width: 1, height: 1, tilt: 0, spacing: 0, fold: 0 },
    almond: { width: 1.13, height: 0.86, tilt: 1, spacing: 0, fold: 0 },
    round: { width: 0.98, height: 1.29, tilt: 0, spacing: 0, fold: 0 },
    hooded: { width: 1.06, height: 0.73, tilt: -0.42, spacing: 0, fold: 1 },
    wide: { width: 1.01, height: 1.03, tilt: 0, spacing: 1.05, fold: 0 },
    downturned: { width: 1.05, height: 1, tilt: -1.22, spacing: 0, fold: 0 },
  };
  const NOSES = {
    natural: { width: 1, length: 1, curve: 0, profile: 'straight' },
    straight: { width: 0.86, length: 1.08, curve: 0, profile: 'straight' },
    button: { width: 0.86, length: 0.72, curve: -1, profile: 'soft' },
    broad: { width: 1.41, length: 0.99, curve: 0, profile: 'broad' },
    long: { width: 0.95, length: 1.31, curve: 0, profile: 'straight' },
    arched: { width: 1.04, length: 1.16, curve: 1, profile: 'arched' },
  };
  const LIPS = {
    natural: { width: 1, fullness: 1 },
    narrow: { width: 0.77, fullness: 1 },
    wide: { width: 1.22, fullness: 1 },
    thin: { width: 1, fullness: 0.64 },
    full: { width: 1.04, fullness: 1.36 },
  };

  // These faces share a neck and eye plane. Cheek width, brow height and the curve below the ear give
  // each one a different silhouette.
  const HEADS = {
    round: {
      front: 'M-12 -87 C-12 -94 -7 -97 0 -97 C7 -97 12 -93 12.5 -87 C13 -84 13.2 -81 12.3 -78 C11.6 -73 8.6 -69.2 4.8 -66.5 Q0 -64.3 -4.7 -66.4 C-9.3 -69.4 -12 -73.3 -12.8 -79 Q-13.6 -83 -12 -87Z',
      side: 'M-12 -87 C-12 -95 -7 -99 0 -98 C7 -97 10 -92 10.3 -86 Q9.9 -82.8 12.7 -79.5 Q14 -78 11.6 -77.2 L10.2 -76.7 Q10.8 -75.6 9.7 -74.6 C10 -72 8 -68.5 4 -66.5 C-1 -64.6 -7.5 -68 -10 -72.5 C-12.5 -77.6 -13 -83 -12 -87Z',
      eyes: -80.8, spread: 5.13, brow: -84.7, mouth: -72.35,
    },
    oval: {
      front: 'M-11.3 -88 C-11 -95 -6 -98 0 -98 C6 -98 11.2 -94 11.8 -87 C12.8 -82 11.6 -77 10.3 -73.6 C8.3 -69.8 5 -66.4 1 -65 Q-2 -64.3 -5 -66.4 C-9 -69.5 -11.2 -73.5 -11.9 -78.3 Q-12.8 -84 -11.3 -88Z',
      side: 'M-11.5 -87 C-12.5 -94.5 -7 -99.5 .2 -98.8 C6.8 -98.6 10.4 -94 10.5 -87 Q10.1 -83.8 12.4 -80.6 Q14.6 -78.8 12.6 -77.7 L10.6 -77.2 Q11.2 -75.8 10.1 -74.6 C11 -71.6 8.6 -67.7 5 -66 C2 -64 -2.5 -65.2 -6.2 -68.2 Q-12.6 -72.7 -11.5 -87Z',
      eyes: -81.6, spread: 5.14, brow: -85.8, mouth: -72.1,
    },
    tapered: {
      front: 'M-11.9 -87 C-12.3 -95 -7 -99 -.9 -99 C6.1 -99 11.6 -94 12.2 -87 Q13 -82.1 10.8 -77.2 C9.3 -73.4 7.1 -69 3.8 -66.7 Q1 -64.1 -2.3 -65.9 C-7.7 -68.8 -10.2 -73.3 -11.7 -78 Q-13.2 -82.8 -11.9 -87Z',
      side: 'M-11.9 -87 C-13.1 -94.7 -7 -99.7 .6 -99 C7.5 -98.5 10 -93.8 10.1 -87 Q9.2 -83.9 12.3 -80.3 Q14.8 -78.5 12.9 -77.2 L10.3 -76.6 Q11 -75.1 9.9 -74.1 C10 -70.8 7.6 -67.7 4.5 -66 C1 -64.4 -3.2 -66 -6.2 -69 Q-12 -74.1 -11.9 -87Z',
      eyes: -81.4, spread: 5.3, brow: -85.5, mouth: -72,
    },
    square: {
      front: 'M-12.2 -88 Q-12 -95 -5 -97 Q0 -98 5.7 -97 Q12.5 -94 12.5 -87 L12 -78 C11.7 -72.7 9.8 -69.7 6.6 -67.6 Q3 -65 -2.7 -65.4 Q-7.8 -66.5 -10.3 -70.9 Q-12 -74 -12.6 -79Z',
      side: 'M-12.5 -88 Q-11.5 -97.6 -2.8 -99 Q8.1 -99.3 10.6 -92 L10.6 -85.8 Q10.2 -82.4 12.7 -79.9 Q14.6 -78 12.4 -77.3 L10.6 -76.8 Q11.2 -75.3 9.9 -74.3 Q10.4 -69.3 7 -67.2 C4.3 -65.4 -.8 -65.3 -4.1 -66.7 Q-11.8 -69.3 -12.5 -81Z',
      eyes: -81, spread: 5.72, brow: -85.1, mouth: -72,
    },
    long: {
      front: 'M-10.6 -89.4 C-11 -96 -5.9 -99 -.1 -99 C6 -99 10.8 -94.4 11 -89 L10.8 -79 C10.2 -72.6 7.5 -68.9 4.1 -65.9 Q.7 -62.9 -3 -65 C-8.6 -68.2 -10.5 -73.8 -11.2 -79.8Z',
      side: 'M-10.8 -88 C-11.6 -95.3 -6 -100 .3 -99.6 C6.2 -99.4 10.5 -95 10.7 -89 Q9.8 -85.7 11.8 -81.9 Q13 -80.2 14 -78.5 Q14.5 -77.1 11.8 -76.5 L10.2 -76.5 Q10.7 -75.2 9.6 -74 C10.1 -70.2 7.3 -66.2 3.6 -64.6 Q-2.6 -63.8 -7.3 -68.8 C-10.5 -72.1 -11.8 -80 -10.8 -88Z',
      eyes: -82.2, spread: 5.2, brow: -86.3, mouth: -71.45,
    },
    heart: {
      front: 'M-12.5 -87 Q-13 -94.7 -7 -98 Q-1 -100 5.5 -98 Q12.8 -95.9 13 -88 C13.6 -82.4 11.6 -78.2 9.6 -74.6 C7.4 -70.9 5.4 -67.8 2.7 -66.4 Q.3 -64.2 -2.9 -66.4 C-7 -69.5 -9.5 -73.2 -11.5 -77.8 Q-14 -82.1 -12.5 -87Z',
      side: 'M-12.5 -88 Q-11.5 -97.1 -3 -99.5 Q6.5 -100 10.2 -92.5 Q12 -88 10.2 -84 Q11.3 -81.5 13.4 -79.5 Q14.7 -78 12.1 -77.2 L10.5 -76.7 Q11 -75.4 9.7 -74.3 Q9.9 -69.5 6.8 -67.4 Q3.7 -65.3 .4 -65.4 Q-6.5 -66.5 -10 -72.2 C-12.8 -76.1 -13.6 -82.9 -12.5 -88Z',
      eyes: -81.65, spread: 5.37, brow: -85.8, mouth: -72.1,
    },
    broad: {
      front: 'M-12.4 -88 Q-12.6 -96.5 -4 -98 Q1 -99.5 7 -97.3 Q13 -94.8 13 -87 L13.2 -79.2 Q13.6 -73.3 10.1 -69.6 Q7.3 -66.5 3.9 -65 L-3.7 -65 Q-8.6 -66.4 -11 -70.4 Q-14 -74.4 -13.1 -80Z',
      side: 'M-12.4 -87 Q-12.9 -96.6 -4 -98.8 Q5 -100 9.7 -93.8 Q12 -90 10.7 -85.6 Q10.8 -82.8 13.3 -79.9 Q14.9 -78.3 12.5 -77.2 L10.8 -76.7 Q11.7 -75.4 10.2 -74.2 Q11.4 -71.9 9.6 -68 Q8 -64.8 3.8 -64.8 L-3.4 -65.2 Q-12.1 -66.7 -12.8 -78Z',
      eyes: -81, spread: 5.65, brow: -85.3, mouth: -71.85,
    },
    chiseled: {
      front: 'M-11.8 -89 Q-12 -96.7 -4.2 -99 Q2 -100.2 7.7 -97.2 Q12.3 -94.3 12.1 -88 L12.9 -81 Q13.2 -77.8 11.6 -75.3 L10.2 -71.5 Q9.2 -69 6.4 -67 L3.4 -65.2 -3.1 -65.3 Q-7.5 -67 -9.6 -69.4 L-11.8 -75.1 Q-13.2 -78.2 -12.7 -81.8Z',
      side: 'M-11.7 -88 Q-12 -97 -3.6 -99 Q5 -100.8 9.1 -94.5 Q11.8 -90.3 10.4 -85.8 Q10.3 -82.8 12.5 -81 L15 -78.3 Q15.4 -77.1 12.4 -76.5 L10.4 -76 Q11.2 -75 9.9 -74 Q10.8 -70.1 8.5 -67.7 L4.9 -64.8 Q2.1 -64 -1.6 -65.9 L-7.7 -69.2 Q-11.6 -71.8 -12.1 -78.8Z',
      eyes: -82.1, spread: 5.45, brow: -86.2, mouth: -71.9,
    },
  };

  // The profile below the hairline, with the nose in the outline (only when a nose is chosen).
  const PROFILE = {
    oval: { jaw: 7.3, chin: 3.1, jawY: -70.1, chinY: -65.6 },
    round: { jaw: 9.75, chin: 3.0, jawY: -70.1, chinY: -66.3 },
    tapered: { jaw: 6.25, chin: 1.8, jawY: -70.0, chinY: -65.5 },
    square: { jaw: 10.15, chin: 5.0, jawY: -69.85, chinY: -66.0 },
    long: { jaw: 7.15, chin: 3.1, jawY: -69.05, chinY: -64.3 },
    heart: { jaw: 6.9, chin: 1.95, jawY: -71.7, chinY: -65.4 },
    broad: { jaw: 11.0, chin: 5.05, jawY: -70.15, chinY: -65.55 },
    chiseled: { jaw: 7.65, chin: 4.3, jawY: -71.5, chinY: -65.15 },
  };
  const PROFILE_NOSES = {
    straight: 'Q10.4 -83.4 12.35 -80.8 L14.3 -78.3 Q14.6 -77.2 12.2 -77.03',
    soft: 'Q9.85 -83.7 11.6 -81.15 Q14.4 -79.65 13.95 -78.55 Q13.55 -77.15 11.53 -77.25',
    arched: 'Q10.25 -83.25 12.56 -81.05 Q14.7 -79.65 14.85 -78.15 Q14.55 -76.7 12.6 -77.03',
    broad: 'Q10.05 -83.55 12.42 -81.55 Q15.4 -80.26 15.15 -78.41 Q14.76 -77 11.95 -76.91',
  };
  function profileOutline(p, tip) {
    const rearJaw = -5 - p.jaw * 0.34;
    const chinFront = 4.65 + p.chin * 0.44;
    return `M-11.9 -87.9 C-12.65 -95 -7 -99.25 -.75 -99 C5.8 -98.9 10.1 -95 10.63 -88.2 L10.45 -86 ${tip} L10.1 -76.65 Q11 -75.1 9.94 -74.26 Q11.1 -71.24 ${chinFront} ${p.chinY + 0.82} Q2.65 ${p.chinY - 1.08} -1.65 ${p.chinY + 0.93} Q${rearJaw} ${p.jawY + 1.9} ${rearJaw} ${p.jawY} Q-12.05 -77.5 -11.9 -87.9Z`;
  }

  const MOUTHS = {
    curious: 'M-2.8 .15 Q-.8 -.17 .15 .55 Q1.7 .64 2.85 -.05',
    warm: 'M-3.24 -.8 Q-1 .9 1.15 .61 Q2.55 .4 3.36 -1.04',
    gentle: 'M-3.18 -.65 Q-.96 1.03 1.52 .74 Q2.45 .54 3.1 -.81',
    easy: 'M-2.9 .22 Q-1.55 .3 -.45 .36 Q0 .5 .45 .36 Q1.55 .3 2.9 .22',
    focused: 'M-2.55 .03 Q-.78 -.27 .17 -.13 L2.58 -.03',
    thoughtful: 'M-2.75 -.21 Q-.62 .19 .42 -.1 L2.52 .28',
    grim: 'M-3.15 .5 L-1 -.18 Q.8 -.43 3.09 .28',
    wary: 'M-2.3 .25 Q-.49 -.52 1.02 -.14 L2.45 .64',
    sneer: 'M-2.95 .9 Q-.85 .31 .4 -.64 Q1.62 -1.38 3.03 -.8',
    scowl: 'M-3.35 .69 Q-.95 -.59 .37 -.49 Q1.92 -.45 3.42 .65',
  };
  const TENSE = {
    grim: { inner: 0.7, height: 0.81, iris: 0.77 },
    wary: { inner: -0.32, height: 1.04, iris: 0.87, raised: 1.35 },
    sneer: { inner: 1.05, height: 0.86, iris: 0.77, raised: 0.85 },
    scowl: { inner: 1.85, height: 0.65, iris: 0.68 },
  };

  /** A figure's face, hair and beard in the contract's ids (the hero's chosen, anyone else's seeded). */
  const designs = new WeakMap();
  function design(L) {
    let d = designs.get(L);
    if (d) return d;
    const c = G.fig.contractOf(L);
    const f = c.face || {};
    const nose = f.nose && f.nose !== 'natural' && NOSES[f.nose] ? f.nose : null;
    d = {
      shape: HEADS[f.shape] ? f.shape : 'oval',
      expression: MOUTHS[f.expression] ? f.expression : 'easy',
      nose,
      noseShape: NOSES[nose] || NOSES.natural,
      eyeShape: EYES[f.eyes] || EYES.natural,
      lipShape: LIPS[f.mouth] || LIPS.natural,
      hairStyle: c.hairStyle || 'short',
      beardStyle: c.beardStyle || 'clean',
    };
    d.key = [d.shape, d.expression, nose || '', EYES[f.eyes] ? f.eyes : '', LIPS[f.mouth] ? f.mouth : '', d.hairStyle, d.beardStyle, (c.ornaments || []).join('+')].join(','); // P16-02
    if (L && typeof L === 'object') designs.set(L, d);
    return d;
  }

  // Front: the two cheek roots and chin. One profile serves both side views
  // through the existing left-facing mirror transform.
  const spriteJawLandmarks = {
    round: [11.7, -78.2, -65.8, -9.8, -78.3, 4.1, -66.1],
    oval: [10.8, -78.5, -65.4, -9.1, -78.5, 4.9, -65.9],
    tapered: [10.4, -78.0, -65.6, -9.3, -78.5, 4.5, -65.8],
    square: [11.8, -78.2, -65.6, -10.0, -78.5, 5.9, -66.6],
    long: [9.8, -78.7, -64.2, -9.0, -78.7, 3.8, -64.9],
    heart: [10.7, -78.1, -65.9, -9.6, -78.3, 4.2, -66.1],
    broad: [12.0, -78.4, -65.2, -10.2, -78.3, 5.1, -65.2],
    chiseled: [11.2, -78.6, -65.4, -9.7, -78.6, 4.9, -65.4],
  };
  const spriteMouthCorners = new Map();
  function spriteBeardTargets(shape, expression, lip, side, mouth) {
    const [cheek, cheekY, chinY, ear, earY, chinX, profileY] = spriteJawLandmarks[shape];
    if (side)
      return [
        [ear, earY],
        [7.8, mouth],
        [chinX, profileY],
      ];
    let ends = spriteMouthCorners.get(expression);
    if (!ends) {
      const numbers = MOUTHS[expression].match(/-?\d*\.?\d+/g).map(Number);
      ends = [numbers.slice(0, 2), numbers.slice(-2)];
      spriteMouthCorners.set(expression, ends);
    }
    const corners = ends.map(([x, y], i) => [0.12 + x * lip.width + (i === 0 ? -0.67 : 0.67), mouth + y * lip.fullness]);
    return [[-cheek, cheekY], [cheek, cheekY], ...corners, [0, chinY]];
  }

  // Crown, upper sides and temples on the authored head outlines. Front and back
  // use the same skull. The side view is drawn once and mirrored by the figure.
  const SCALP = {
    oval:     [[0, -98, -9.4, 9.5, -12, 12.2], [0, -98.8, -9.8, 8.6, -11.8, 10.4]],
    round:    [[0, -97, -9.6, 9.8, -12.8, 13], [0, -98, -10.2, 8.1, -12.4, 10.2]],
    tapered:  [[-0.8, -99, -10.3, 10.2, -12.2, 12.4], [0.6, -99, -10.6, 8.4, -12, 10]],
    square:   [[0, -97.5, -10, 10.6, -12.5, 12.4], [-1, -99, -10.4, 10.4, -12.6, 10.6]],
    long:     [[0, -99, -9.4, 9.5, -10.9, 10.9], [0, -99.6, -9.4, 9.1, -11, 10.3]],
    heart:    [[0, -99, -10.8, 11.1, -13.1, 13.3], [0, -99.7, -10.5, 9.9, -12.9, 10.5]],
    broad:    [[0.8, -99, -10.7, 11, -13, 13.2], [0, -99.6, -10.8, 9.9, -12.7, 10.7]],
    chiseled: [[0.8, -99.6, -10.3, 10.4, -12.3, 12.5], [0, -99.6, -10.1, 9.5, -11.9, 10.4]],
  };
  const scalpFits = new Map();
  function scalpFit(shape, side) {
    const key = `${shape}|${side}`;
    if (scalpFits.has(key)) return scalpFits.get(key);
    const marks = (id) => {
      const [x, y, left, right, templeL, templeR] = SCALP[id][side ? 1 : 0];
      const templeY = HEADS[id].brow - 0.6;
      return [[x, y], [left, -93], [right, -93], [templeL, templeY], [templeR, templeY]];
    };
    const from = marks('oval');
    const to = marks(shape);
    const warp = G.attachments.attachmentWarp(from, to);
    const point = (x, y) => {
      // Keep plumes and hanging locks from growing with the face. The fit is
      // exact between the crown and temple marks, then eases out below them.
      const seatedY = Math.max(-103, Math.min(-81, y));
      const [u, v] = warp(x, seatedY);
      const weight = Math.max(0, Math.min(1, (-y - 57) / 24));
      const ease = weight * weight * (3 - 2 * weight);
      return [x + (u - x) * ease, y + (v - seatedY) * ease];
    };
    const cache = new Map();
    const fit = {
      from, to, point,
      path(d, source = '', convert = null) {
        if (shape === 'oval' && !convert) return d;
        if (!cache.has(source)) cache.set(source, new Map());
        const paths = cache.get(source);
        if (!paths.has(d)) paths.set(d, G.fig.mapPath(d, convert ? (x, y) => point(...convert(x, y)) : point));
        return paths.get(d);
      },
    };
    scalpFits.set(key, fit);
    return fit;
  }
  // ---- The head ----

  /** The head in a facing, in v0.7 units (the head's centre at (0, -78)); hair, beard and headwear with it. */
  function head(ctx, L, F, face, P) {
    const side = face === 'left' || face === 'right';
    const back = face === 'up';
    const D = design(L);
    const H = HEADS[D.shape];
    const skin = L.skin || G.fig.SKINS[1];
    const outline = side && D.nose ? profileOutline(PROFILE[D.shape], PROFILE_NOSES[D.noseShape.profile]) : side ? H.side : H.front;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const skinPaint = ctx.createRadialGradient(-4, -86, 2, 2, -79, 20);
    skinPaint.addColorStop(0, tone(skin, 0.22));
    skinPaint.addColorStop(0.63, skin);
    skinPaint.addColorStop(1, tone(skin, -0.145));
    shape(ctx, outline, skinPaint, 1.42);
    if (!back) {
      const cheerful = D.expression === 'warm' || D.expression === 'gentle';
      const shade = tone(skin, -0.19);
      ctx.save();
      trace(ctx, outline);
      ctx.clip();
      const under = linear(ctx, -7, -80, 2, -64, [[0, '#00000000'], [1, shade]]);
      shape(ctx, side ? 'M-14 -85 Q-10 -81 -9 -77 C-7 -72 -2 -67 4 -66 L4 -62 -15 -63Z' : 'M-16 -82 Q-11 -78 -10 -74 C-7 -68 0 -66 6 -69 Q11 -72 15 -78 L15 -63 -17 -63Z', under, 0);
      if (cheerful) {
        ctx.globalAlpha *= 0.23;
        if (side) stud(ctx, 3.8, -75.8, 1.9, '#b96454');
        else {
          stud(ctx, -8.5, -76.3, 1.8, '#b96454');
          stud(ctx, 8.7, -76.1, 1.8, '#b96454');
        }
      }
      if (D.shape === 'chiseled') mark(ctx, side ? 'M-6.5 -78 Q-4.1 -75.9 -.4 -75.9 L2.1 -76.7' : 'M-10.7 -78 Q-8.7 -76.9 -6.8 -76.8 L-4.7 -77.3 M5 -77.3 L7.2 -76.8 Q9.1 -77.1 10.7 -78', shade, 1.15);
      ctx.restore();
      eyes(ctx, L, F, D, side, H.brow, H.eyes, H.spread, P);
      if (D.nose) nose(ctx, skin, side, D.nose, D.noseShape);
      else mark(ctx, side ? 'M9.6 -77.1 Q10.5 -77.7 11.1 -77.24' : 'M-.55 -79.6 Q-.06 -78.3 .85 -77.65 Q.15 -76.9 -.8 -77.15', shade, 0.78);
      mark(ctx, side ? 'M10.5 -78.65 l.84 -.22' : 'M-1.1 -78.9 l-.28 .76', tone(skin, 0.17), 0.6);
      if (F.old) mark(ctx, side ? 'M1.9 -79.8 l2 .6 M-.2 -76 l1.6 1' : 'M-10 -78 l2 .85 M7.2 -78 l2 -.75 M-8 -73 l1.5 1', tone(skin, -0.29), 0.8);
      fitBeard(ctx, F, D, side, H.mouth, outline, P, skin);
      mouth(ctx, L, D, side, H.mouth, P, skin);
    }
    const fit = scalpFit(P.spriteScalpFit === false ? 'oval' : D.shape, side);
    const wear = gearOf(L);
    const ring = L.crown ? ringOf(L) : null;
    const cover = wear || (ring === 'veil-circlet' ? ring : null);
    hairUnderCover(ctx, L, D.hairStyle, side, back, cover, fit);
    ornaments(ctx, L, side, back, cover || ring, D.hairStyle !== 'bald', fit);
    if (wear) headgear(ctx, L, side, back, wear, fit);
    if (ring) headgear(ctx, L, side, back, wear && ring === 'veil-circlet' ? 'circlet' : ring, fit);
    if ((P.showHairAnchors && D.hairStyle !== 'bald') || (P.showHeadwearAnchors && (wear || ring))) {
      for (const [x, y] of fit.to) stud(ctx, x, y, 0.65, '#ffdb75');
    }
    ctx.restore();
  }

  // ---- The head, kept (P16-02) ----

  /** The switch (Debug → Performance) and the counts: painted from the kept image, or straight. */
  const headCache = { on: true, fine: 2, hits: 0, direct: 0 };
  // The box round any head with anything on it, in v0.7 units: tests/browser/head-cache.spec.js checks nothing reaches its edge.
  const BOX = { x: -31, y: -121, w: 63, h: 73 };
  const FLAT = 0.875; // the storybook body's height to its width (G.fig.KY / G.fig.K)
  const blinks = (L, P) => !P.reduced && Math.sin((P.t || 0) * 1.3 + (L.seed || 0)) > 0.985;
  const talks = (L, P) => (P.talk || L.talk || 0) > 0.15;
  /** Everything `head` reads that can change a pixel, from the look as it is now, not from who it is. */
  function headKey(L, F, face, P) {
    const view = face === 'up' ? 'b' : face === 'down' ? 'f' : 's';
    const state = view === 'b' ? '' : `${blinks(L, P) ? 'z' : ''}${talks(L, P) ? 't' : ''}`;
    return `${view}${state}|${design(L).key}|${L.skin}|${L.hair}|${F.eyes}|${F.beard}|${F.old ? 1 : 0}|${L.helmet}|${L.hat}|${L.crown}|${L.hoodColor}|${L.cloak}|${L.capColor}|${L.hatColor}|${L.tunic}|${L.plume}`;
  }
  /**
   * The same head from an image kept per appearance, view, blink and talk, painted by `head` itself at twice
   * the screen's pixels, so it stays as sharp wherever it lands. Anything out of the ordinary (turned, see-through,
   * a debugging view, no canvas to keep it in) is painted straight.
   */
  function keptHead(ctx, L, F, face, P) {
    const m = headCache.on && root.document?.createElement && ctx.getTransform?.();
    const plain = m && Math.abs(m.b) + Math.abs(m.c) < 1e-6 && ctx.globalAlpha === 1 && ctx.globalCompositeOperation === 'source-over';
    const sx = plain ? Math.abs(m.a) : 0;
    if (!sx || !(m.d > 0) || Math.abs(m.d / sx - FLAT) > 1e-3 || P.showHairAnchors || P.showHeadwearAnchors || P.showBeardAnchors || P.spriteScalpFit === false || P.spriteBeardFit === false) {
      headCache.direct++;
      CL.perf?.count('heads.direct');
      return head(ctx, L, F, face, P);
    }
    const k = 2 ** (Math.round(Math.log2(sx * headCache.fine) * 8) / 8); // a camera still zooming keeps its images
    const img = G.cached(headKey(L, F, face, P), k, BOX.w, BOX.h * FLAT, -BOX.x, -BOX.y * FLAT, (c) => {
      c.scale(1, FLAT);
      head(c, L, F, face, P);
    }, 3000, 'heads'); // P16-01: its bytes are the limit (js/art/kit.js BUDGET)
    headCache.hits++;
    CL.perf?.count('heads.kept');
    ctx.drawImage(img, BOX.x, BOX.y, img.width / k, img.height / k / FLAT);
  }

  function nose(ctx, skin, side, kind, form) {
    ctx.save();
    ctx.translate(side ? 10.1 : 0, -81.4);
    ctx.scale(form.width, form.length);
    const shadow = tone(skin, -0.34);
    const light = tone(skin, 0.22);
    const bend = form.curve * 0.54;
    if (side) {
      mark(ctx, `M-1.6 .1 Q${bend - 1.9} 1.65 -.6 3 Q.14 3.8 1.03 3.3`, shadow, 0.75);
      mark(ctx, 'M-.24 2.45 Q.35 2.1 .82 2.53', light, 0.6);
    } else {
      mark(ctx, `M-.84 -.48 Q${bend - 1.06} 1.8 -1.32 2.8 Q-1.84 3.44 -.84 3.74 M.77 3.7 Q2.08 3.43 1.5 2.74`, shadow, 0.72);
      mark(ctx, kind === 'button' ? 'M-.48 2.43 Q.12 2.05 .68 2.5' : `M${bend} .31 Q${bend + 0.28} 1.3 .29 2.7`, light, 0.75);
      if (kind === 'broad') mark(ctx, 'M-.76 3.49 Q-.37 3.18 -.02 3.34 M.45 3.32 Q.81 3.16 1.12 3.42', shadow, 0.54);
    }
    ctx.restore();
  }

  // P14-09: the lips' body follows the expression's line: its corners and the point under the nose, so
  // a smile, a scowl and the relaxed mouth each close over the same two lips the portrait paints.
  const LIP_BODY = {};
  function lipBody(expression) {
    if (LIP_BODY[expression]) return LIP_BODY[expression];
    const n = MOUTHS[expression].match(/-?\d*\.?\d+/g).map(Number);
    const pts = [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
    const [lx, ly] = pts[0];
    const [rx, ry] = pts[pts.length - 1];
    const m = pts.reduce((a, b) => (Math.abs(b[0]) < Math.abs(a[0]) ? b : a))[1];
    const f = (v) => +v.toFixed(2);
    LIP_BODY[expression] = {
      upper: `M${lx} ${ly} Q-1.45 ${f(m - 1.08)} -.4 ${f(m - 0.92)} Q0 ${f(m - 0.74)} .4 ${f(m - 0.92)} Q1.45 ${f(m - 1.08)} ${rx} ${ry} Q0 ${f(m + 0.12)} ${lx} ${ly}Z`,
      lower: `M${lx} ${ly} Q0 ${f(m + 0.12)} ${rx} ${ry} Q1.5 ${f(m + 1.62)} 0 ${f(m + 1.68)} Q-1.5 ${f(m + 1.62)} ${lx} ${ly}Z`,
      shine: `M-.8 ${f(m + 1.05)} Q0 ${f(m + 1.2)} .8 ${f(m + 1.05)}`,
    };
    return LIP_BODY[expression];
  }

  function mouth(ctx, L, D, side, y, P, skin) {
    const lip = D.lipShape;
    ctx.save();
    ctx.translate(side ? 7.8 : 0.12, y);
    ctx.scale((side ? 0.77 : 1) * lip.width, lip.fullness);
    const warm = D.expression === 'warm' || D.expression === 'gentle';
    const ink = tone(skin, warm ? -0.67 : -0.53);
    if (talks(L, P)) stud(ctx, 0, 0, 1.47, ink);
    else {
      const body = lipBody(D.expression);
      shape(ctx, body.upper, tone(skin, -0.17), 0);
      shape(ctx, body.lower, tone(skin, -0.05), 0);
      ctx.save();
      ctx.globalAlpha *= 0.34;
      shape(ctx, body.upper, '#b4545a', 0);
      shape(ctx, body.lower, '#c2646a', 0);
      ctx.restore();
      mark(ctx, body.shine, tone(skin, 0.2), 0.5);
      mark(ctx, MOUTHS[D.expression], ink, warm ? 1.06 : D.expression === 'easy' ? 0.72 : 0.91);
      if (warm) mark(ctx, 'M-.8 1.72 Q.7 1.99 1.75 1.4', tone(skin, 0.24), 0.63);
    }
    ctx.restore();
  }

  function eyes(ctx, L, F, D, side, browY, eyeY, spread, P) {
    const shade = tone(L.hair || '#62452e', -0.22);
    const blink = blinks(L, P);
    const ex = D.expression;
    const warm = ex === 'warm' || ex === 'gentle';
    const tension = TENSE[ex];
    const E = D.eyeShape;
    for (const sign of side ? [1] : [-1, 1]) {
      const x = side ? 5.29 : sign * (spread + E.spacing);
      const inner = x + (side ? 1 : -sign) * 1.98;
      const outer = x + (side ? -1 : sign) * 2.38;
      const lift = ex === 'curious' && sign > 0 ? 0.88 : ex === 'thoughtful' && sign < 0 ? 0.67 : 0;
      const innerDrop = tension?.inner ?? (ex === 'focused' ? 0.16 : warm ? -0.15 : 0.02);
      const top = browY - lift - (sign > 0 ? (tension?.raised ?? 0) : 0);
      // P14-09: hooded eyes carry their painted counterpart's soft, straighter brow (lower, less arched).
      const arch = (warm ? 1.31 : tension ? 0.42 : 0.78) * (E.fold ? 0.45 : 1);
      const low = E.fold ? 0.32 : 0;
      mark(ctx, `M${outer} ${top + 0.28 + low} Q${x} ${top - arch + low} ${inner} ${top + innerDrop + low}`, shade, tension ? 1.27 : warm ? 0.88 : 1.05);
      if (blink) {
        mark(ctx, `M${x - 1.73} ${eyeY} Q${x} ${eyeY + 0.92} ${x + 1.78} ${eyeY - 0.18}`, INK, 0.9);
        continue;
      }
      const w = (side ? 2.03 : 2.11) * E.width;
      const h = (tension?.height ?? (warm ? 1.11 : 1.43)) * E.height;
      const near = eyeY + (!side && sign < 0 ? -E.tilt * 0.59 : 0);
      const far = eyeY + (side || sign > 0 ? -E.tilt * 0.59 : 0);
      const gaze = x + (side ? 0.4 : ex === 'wary' ? -0.53 : ex === 'curious' ? 0.29 : 0.08);
      shape(ctx, `M${x - w} ${near + 0.15} Q${x - 0.35} ${eyeY - h - 1.1} ${x + w} ${far - 0.02} Q${x + 0.22} ${eyeY + h + 0.5} ${x - w} ${near + 0.15}Z`, '#e7d0ac', 0);
      mark(ctx, `M${x - w} ${near + 0.05} Q${x - 0.28} ${eyeY - h - 1.03} ${x + w} ${far - 0.12}`, INK, 0.78);
      G.ellipse(ctx, gaze, eyeY + 0.11, warm ? 1.02 : 1.07, (tension?.iris ?? (warm ? 1.02 : 1.23)) * Math.min(1.13, E.height));
      G.fill(ctx, tone(F.eyes || '#594e3c', -0.37));
      stud(ctx, gaze - 0.28, eyeY - 0.31, 0.35, '#f3dbb6');
      if (E.fold) mark(ctx, `M${x - w * 0.88} ${near - 1.45} Q${x} ${eyeY - 2.8} ${x + w * 0.85} ${far - 1.32}`, shade, 0.55);
    }
  }

  // ---- Hair: the record's front silhouette with a few broad strokes; drawn paths in profile and behind ----

  const HAIR = {
    'braided-crown': {
      front: ['M-16 -84 Q-21 -87 -18 -93 Q-19 -100 -11 -102 Q-9 -107 -2 -105 Q3 -108 7 -105 Q15 -105 16 -99 Q22 -96 19 -89 L16 -84 L15 -80 L12 -81 L13 -86 Q9 -95 3 -94 L0 -95 Q-5 -96 -9 -91 L-13 -84 -12 -80 -15 -80Z', 'M-17 -92 Q-12 -90 -6 -96 Q-2 -101 5 -102 M-15 -98 Q-9 -94 -3 -101 Q2 -106 9 -103 M-8 -104 Q-1 -100 4 -104 M2 -96 Q8 -100 15 -94 M9 -103 Q9 -98 17 -96 M14 -91 Q16 -89 18 -89'],
      side: ['M-18 -81 Q-21 -85 -18 -91 Q-20 -99 -13 -101 Q-9 -107 -3 -105 Q3 -109 8 -104 Q15 -104 17 -98 Q21 -94 16 -90 L12 -89 Q8 -95 5 -94 Q-3 -94 -8 -88 L-9 -82 -13 -79 -12 -85Z', 'M-17 -94 Q-11 -92 -5 -99 Q0 -105 8 -104 M-13 -101 Q-7 -98 -2 -104 M-3 -94 Q3 -99 12 -94 M9 -101 Q12 -98 17 -96 M-17 -86 Q-12 -85 -10 -89'],
      back: ['M-17 -80 Q-22 -88 -17 -96 Q-17 -102 -10 -103 Q-6 -107 -1 -105 Q5 -107 10 -103 Q18 -102 18 -96 Q22 -91 18 -85 Q18 -79 12 -76 Q0 -72 -12 -76Z', 'M-15 -96 Q-7 -92 1 -100 Q6 -105 12 -102 M-12 -101 Q-7 -99 -1 -104 M-17 -90 Q-10 -87 -4 -92 M3 -95 Q11 -100 18 -94 M10 -89 Q15 -91 18 -87 M-10 -80 Q0 -76 10 -80'],
    },
    'court-curls': {
      front: ['M-16 -80 Q-21 -81 -18 -87 Q-22 -91 -17 -95 Q-18 -99 -12 -100 Q-12 -106 -5 -103 Q0 -108 5 -104 Q10 -107 13 -102 Q20 -102 17 -96 Q23 -94 18 -89 Q21 -84 17 -80 Q16 -77 13 -78 Q16 -81 13 -84 Q12 -92 7 -94 Q3 -96 -1 -93 Q-5 -96 -10 -92 Q-16 -88 -13 -82 Q-12 -78 -16 -77Z', 'M-17 -91 Q-12 -87 -8 -95 Q-6 -101 0 -99 M-12 -100 Q-6 -96 -2 -103 M0 -101 Q8 -105 12 -100 Q14 -96 10 -95 M13 -93 Q17 -95 18 -91 Q20 -88 17 -85'],
      side: ['M-16 -79 Q-21 -81 -18 -86 Q-23 -89 -18 -94 Q-21 -100 -13 -101 Q-12 -106 -6 -103 Q1 -109 7 -104 Q15 -106 17 -99 Q22 -97 17 -91 Q14 -88 10 -91 Q6 -96 1 -93 Q-5 -91 -8 -86 Q-9 -81 -16 -79Z', 'M-18 -91 Q-11 -86 -7 -96 Q-5 -102 0 -100 M-13 -101 Q-6 -99 -3 -105 M2 -101 Q10 -106 13 -100 Q17 -96 13 -93'],
      back: ['M-17 -78 Q-21 -83 -18 -87 Q-22 -91 -17 -96 Q-20 -100 -12 -102 Q-10 -106 -4 -103 Q1 -108 7 -104 Q15 -107 17 -100 Q22 -98 18 -93 Q22 -88 18 -84 Q21 -79 14 -77 Q8 -72 4 -76 Q-3 -72 -8 -76 Q-14 -73 -17 -78Z', 'M-17 -91 Q-11 -87 -8 -94 Q-7 -101 -1 -100 M2 -103 Q10 -108 14 -100 Q15 -96 11 -95 M7 -95 Q3 -89 7 -85 Q11 -81 16 -85 M-9 -86 Q-13 -78 -6 -77'],
    },
    'half-up': {
      front: ['M-17 -82 Q-19 -101 -2 -105 Q2 -104 5 -105 Q19 -102 18 -84 C15 -75 22 -69 17 -62 Q20 -57 15 -54 L11 -57 Q14 -62 12 -66 Q9 -72 11 -80 Q13 -92 1 -96 Q-11 -94 -12 -82 Q-13 -76 -11 -70 Q-9 -65 -13 -58 Q-12 -54 -18 -54 Q-21 -61 -18 -67 Q-21 -75 -17 -82Z', 'M-1 -102 Q-12 -100 -14 -88 M4 -101 Q15 -98 15 -88 M-16 -88 Q-12 -86 -9 -91 M16 -88 Q11 -86 9 -91 M-15 -78 Q-17 -70 -15 -63 M14 -78 Q17 -69 15 -61'],
      side: ['M-21 -58 Q-23 -66 -18 -76 Q-23 -91 -13 -100 Q-6 -105 1 -105 Q13 -104 16 -94 L12 -90 Q9 -96 4 -95 Q-6 -94 -8 -85 Q-10 -76 -8 -70 Q-11 -62 -7 -57 Q-13 -54 -16 -58 Q-18 -53 -21 -58Z', 'M-5 -101 Q-14 -97 -16 -89 M-18 -89 Q-13 -85 -7 -90 M-16 -80 Q-12 -73 -16 -64 M-20 -72 Q-19 -64 -20 -61'],
      back: ['M-19 -57 Q-23 -65 -18 -78 Q-22 -90 -13 -99 Q-5 -105 1 -104 Q16 -104 19 -91 Q21 -84 18 -79 Q23 -69 19 -62 Q21 -56 15 -55 Q9 -53 5 -57 Q-2 -53 -8 -57 Q-14 -55 -19 -57Z', 'M-17 -89 Q-8 -84 0 -79 Q8 -83 16 -89 M-16 -87 Q-9 -80 0 -77 Q9 -81 17 -87 M-14 -78 Q-10 -71 -14 -63 M-4 -74 Q0 -68 -5 -62 M8 -76 Q14 -68 9 -61'],
    },
    waves: {
      front: ['M-17 -85 Q-19 -99 -5 -103 Q3 -106 12 -101 Q20 -96 17 -85 C15 -78 19 -75 18 -70 Q16 -64 20 -59 Q21 -54 16 -53 L12 -57 Q13 -54 9 -56 Q13 -64 10 -71 Q8 -74 11 -82 Q13 -92 2 -96 Q-6 -94 -9 -85 Q-13 -80 -10 -73 Q-8 -68 -12 -61 L-11 -55 Q-15 -54 -17 -59 Q-18 -54 -21 -55 Q-23 -63 -19 -68 Q-21 -76 -17 -85Z', 'M-1 -101 Q-12 -98 -14 -87 Q-17 -81 -15 -73 Q-12 -67 -16 -61 M5 -101 Q16 -97 14 -86 Q12 -80 15 -73 Q16 -69 14 -64 Q13 -59 17 -57'],
      side: ['M-22 -58 Q-19 -66 -21 -72 Q-23 -79 -19 -88 Q-16 -101 -4 -104 Q9 -106 15 -99 Q18 -95 15 -91 L12 -90 Q8 -96 4 -94 Q-3 -92 -8 -86 Q-12 -81 -8 -74 Q-6 -66 -10 -62 L-8 -55 Q-14 -55 -16 -60 Q-17 -54 -22 -58Z', 'M-2 -101 Q-13 -100 -16 -88 Q-16 -82 -14 -77 Q-11 -73 -16 -65 M-19 -76 Q-16 -70 -19 -62'],
      back: ['M-20 -58 Q-23 -65 -19 -73 Q-23 -80 -18 -89 Q-17 -102 -3 -104 Q7 -107 16 -98 Q21 -91 18 -83 Q21 -77 19 -72 Q16 -68 21 -62 Q23 -56 18 -54 L12 -58 Q8 -54 2 -58 Q-4 -53 -9 -57 Q-15 -53 -20 -58Z', 'M-4 -101 Q-13 -99 -14 -89 Q-16 -81 -12 -78 Q-9 -71 -14 -61 M4 -101 Q11 -94 8 -85 Q5 -78 10 -74 Q14 -70 9 -62 M-2 -95 Q2 -87 -2 -82 Q-6 -76 -1 -69 Q1 -65 -3 -61'],
    },
    'double-braid': {
      front: ['M-14 -85 Q-17 -96 -7 -101 Q0 -106 10 -101 Q18 -98 15 -85 L14 -81 Q17 -78 16 -75 Q19 -73 17 -70 Q20 -67 17 -65 Q20 -62 18 -58 Q17 -54 14 -55 Q11 -56 13 -59 Q10 -62 12 -65 Q10 -68 12 -70 Q10 -74 12 -76 Q10 -79 11 -82 Q12 -94 1 -96 Q-10 -95 -11 -83 Q-10 -79 -12 -76 Q-10 -74 -12 -70 Q-10 -68 -12 -65 Q-10 -62 -13 -59 Q-11 -55 -15 -55 Q-19 -56 -18 -60 Q-20 -63 -17 -65 Q-20 -68 -17 -70 Q-19 -74 -16 -76 Q-17 -79 -14 -82Z', 'M-12 -91 Q-8 -99 -1 -101 M4 -101 Q10 -99 12 -93 M12 -78 L16 -75 M12 -72 L17 -69 M13 -66 L17 -63 M14 -60 L17 -58 M-12 -78 L-16 -75 M-12 -72 L-17 -69 M-13 -66 L-17 -63 M-14 -60 L-17 -58'],
      side: ['M-17 -84 Q-18 -97 -7 -101 Q2 -106 11 -100 Q18 -96 15 -90 L12 -89 Q8 -96 2 -94 Q-4 -92 -8 -86 Q-9 -83 -12 -82 Q-11 -78 -14 -76 Q-12 -73 -15 -70 Q-12 -67 -15 -64 Q-13 -61 -16 -57 Q-21 -54 -20 -60 Q-22 -63 -20 -66 Q-23 -69 -20 -72 Q-22 -75 -19 -77 Q-20 -81 -17 -84Z', 'M-15 -91 Q-11 -100 -2 -102 M-18 -80 L-13 -77 M-20 -74 L-15 -71 M-20 -68 L-15 -65 M-19 -62 L-15 -60'],
      back: ['M-15 -82 Q-18 -93 -11 -100 Q-5 -105 1 -104 Q13 -105 17 -94 Q18 -86 14 -82 Q18 -80 16 -77 Q19 -74 17 -71 Q20 -68 17 -65 Q20 -61 18 -58 Q17 -54 14 -55 Q10 -56 12 -61 Q10 -64 12 -67 Q10 -70 11 -74 L8 -77 Q0 -74 -8 -77 L-11 -74 Q-10 -70 -12 -67 Q-10 -64 -12 -61 Q-10 -56 -14 -55 Q-18 -54 -18 -58 Q-20 -62 -17 -65 Q-20 -68 -17 -71 Q-19 -74 -16 -77 Q-18 -80 -15 -82Z', 'M0 -101 Q-11 -98 -13 -90 M2 -101 Q12 -97 14 -89 M-10 -81 Q0 -78 10 -81 M12 -77 L16 -74 M12 -71 L17 -68 M12 -65 L17 -62 M-12 -77 L-16 -74 M-12 -71 L-17 -68 M-12 -65 L-17 -62'],
    },
    short: {
      front: ['M-15 -78 Q-18 -80 -17 -85 Q-21 -86 -18 -91 L-20 -93 Q-17 -92 -15 -97 Q-18 -99 -13 -100 Q-11 -103 -8 -101 Q-11 -107 -5 -108 Q-3 -104 2 -106 Q8 -110 12 -105 Q16 -105 16 -100 Q21 -99 19 -94 L22 -92 Q18 -92 18 -88 Q21 -85 17 -83 L17 -80 14 -79 Q14 -87 11 -90 Q8 -95 3 -94 Q0 -96 -3 -94 Q-7 -91 -8 -87 Q-9 -84 -7 -83 Q-11 -82 -12 -87 Q-15 -85 -15 -78Z', 'M-16 -92 Q-11 -91 -7 -97 Q-2 -106 6 -105 M-7 -104 Q-5 -100 0 -102 Q7 -107 12 -103 M-4 -93 Q0 -101 7 -99 Q12 -98 15 -94 M13 -91 Q17 -90 18 -94'],
      side: ['M-11 -83 C-15 -88 -13 -96 -7 -99 Q0 -104 8 -100 C13 -98 15 -94 13 -89 Q12 -88 10 -90 Q7 -94 3 -94 Q-1 -94 -4 -90 Q-7 -87 -8 -84 L-9 -80Z', 'M-10 -93 Q-5 -100 2 -100 M-4 -96 Q2 -100 7 -98'],
      back: ['M-13 -82 C-16 -91 -12 -100 -2 -102 Q8 -103 13 -95 C15 -90 15 -84 12 -79 Q8 -74 1 -76 C-6 -74 -11 -77 -13 -82Z', 'M-10 -92 Q-6 -99 0 -99 M4 -98 Q9 -96 11 -92 M-7 -88 l1.2 6'],
    },
    crop: {
      front: ['M-12.5 -85 Q-15 -92 -10 -97 Q-6 -101 1 -101 Q8 -101 12 -96 Q15 -92 12.5 -85 L11 -85 L10.5 -91 Q5 -95 1 -94.5 Q-4 -95 -10.5 -91 L-11 -85Z', 'M-10 -93 Q-8 -96 -4 -97 M-4 -95 Q0 -98 5 -97 M7 -96 L9 -94'],
      side: ['M-12 -83 Q-16 -87 -13 -94 Q-10 -101 0 -101 Q10 -101 13 -94 L11 -91 Q6 -95 1 -94 Q-4 -94 -8 -88 L-9 -83Z', 'M-11 -92 Q-8 -97 -3 -97 M-2 -96 Q2 -98 6 -96'],
      back: ['M-13 -82 Q-16 -90 -12 -96 Q-8 -101 0 -101 Q9 -101 13 -94 Q16 -87 12 -82 Q8 -77 0 -78 Q-7 -77 -13 -82Z', 'M-11 -89 Q-10 -95 -6 -96 M0 -98 L0 -94 M8 -96 Q11 -93 11 -90'],
    },
    'side-part': {
      front: ['M-13 -85 Q-15 -91 -11 -97 Q-5 -103 3 -100 Q6 -101 9 -99 Q14 -96 13 -88 L11.5 -85 Q11 -91 6 -95 C1 -94 -3 -92 -7 -92 Q-10 -92 -11.5 -85Z', 'M4 -98 Q-1 -97 -8 -94 M5 -96 Q-1 -93 -7 -93 M7 -98 Q10 -96 11 -92'],
      side: ['M-12 -83 Q-16 -90 -11 -97 Q-5 -103 3 -101 Q10 -101 14 -95 L12 -92 Q8 -96 5 -96 Q2 -93 -5 -93 Q-9 -91 -9.5 -85Z', 'M-11 -92 Q-6 -98 3 -98 M-8 -92 Q-2 -95 4 -96'],
      back: ['M-13 -83 Q-16 -90 -11 -97 Q-6 -102 2 -101 Q12 -102 14 -92 Q15 -86 11 -81 Q7 -77 0 -78 Q-8 -77 -13 -83Z', 'M3 -99 Q-5 -98 -10 -92 M6 -97 Q10 -95 11 -92 M3 -95 Q-1 -88 -1 -84'],
    },
    fringe: {
      front: ['M-13 -85 Q-16 -91 -11 -97 Q-7 -102 1 -101 Q9 -101 13 -94 Q15 -89 12 -84 L10.7 -88 L8 -89.5 L6 -88.7 L4 -90 L2 -88.9 L-.6 -90.3 L-3 -89 L-5 -90.2 L-8 -89.1 L-10.5 -87Z', 'M-8 -96 Q-8 -93 -7 -91 M-3 -98 Q-4 -94 -3 -91 M2 -98 Q1 -95 2 -91 M7 -97 L8 -91'],
      side: ['M-12 -84 Q-16 -90 -11 -97 Q-6 -102 2 -101 Q10 -101 13 -95 L13.5 -90 L10.5 -90.5 L8.8 -89.3 L6 -90.8 Q2 -91 -3 -91 Q-8 -90 -10 -84Z', 'M-9 -95 Q-5 -93 -4 -91 M-2 -98 Q2 -96 3 -92 M5 -98 L8 -93'],
      back: ['M-13 -83 Q-16 -90 -11 -97 Q-6 -102 2 -101 Q9 -101 13 -95 Q15 -89 12 -83 Q7 -78 0 -78 Q-8 -78 -13 -83Z', 'M-7 -96 Q-10 -91 -8 -87 M0 -99 L0 -93 M6 -95 Q10 -91 8 -87'],
    },
    receding: {
      front: ['M-13 -84 Q-15 -91 -11 -96 Q-7 -100 0 -100 Q9 -101 13 -94 Q15 -89 12 -84 L10.5 -85 Q11 -92 8 -95 Q5 -96 1 -92 Q-3 -95 -6 -94 Q-10 -93 -10.5 -86Z', 'M-11 -91 L-8 -95 M-5 -97 Q0 -99 5 -97 M7 -96 Q10 -95 11 -91'],
      side: ['M-12 -83 Q-16 -89 -12 -95 Q-7 -100 0 -100 Q8 -100 12 -96 L10 -94 Q5 -95 2 -93 L-1 -94 Q-6 -93 -9 -87 L-9 -83Z', 'M-11 -91 Q-9 -95 -5 -96 M-3 -97 Q2 -99 7 -97'],
      back: ['M-13 -82 Q-15 -90 -11 -96 Q-7 -100 1 -100 Q9 -100 13 -94 Q15 -87 11 -82 Q8 -78 0 -78 Q-8 -78 -13 -82Z', 'M-12 -89 Q-10 -94 -7 -96 M-3 -98 L2 -97 M8 -96 Q11 -93 12 -89'],
    },
    long: {
      front: ['M-14 -89 Q-15 -101 -2 -102 C9 -105 17 -96 16 -84 C15 -76 19 -67 17 -57 Q14 -57 12 -62 Q11 -58 8 -59 C12 -68 9 -71 11 -80 Q13 -93 2 -96 Q-8 -93 -10 -83 C-12 -75 -9 -66 -10 -59 Q-14 -59 -15 -63 L-17 -60 Q-20 -66 -16 -77Z', 'M0 -99 Q-11 -95 -12 -85 C-15 -77 -12 -70 -15 -64 M7 -98 Q16 -94 13 -82 C11 -74 15 -69 14 -64'],
      side: ['M-20 -61 Q-18 -69 -18 -82 C-19 -95 -10 -103 1 -103 C9 -103 15 -98 14 -91 Q13 -89 11 -90 Q7 -96 2 -95 Q-4 -91 -8 -90 Q-8 -85 -10 -82 C-7 -76 -11 -68 -8 -60 Q-11 -58 -13 -62 Q-17 -57 -20 -61Z', 'M-16 -66 C-13 -77 -19 -91 -7 -98 M-11 -70 Q-9 -76 -11 -81 M-6 -94 Q0 -100 6 -98'],
      back: ['M-17 -61 Q-20 -67 -16 -80 C-17 -94 -11 -102 -1 -103 C9 -104 16 -96 16 -84 Q15 -75 18 -61 Q15 -57 12 -61 Q9 -56 6 -59 Q0 -56 -4 -59 Q-8 -56 -12 -60Z', 'M-2 -100 C-13 -93 -11 -75 -14 -65 M1 -100 C-4 -88 -3 -72 -5 -63 M5 -98 C10 -87 5 -74 9 -64 M12 -94 Q16 -83 13 -76'],
    },
    bun: {
      front: ['M-14 -84 C-16 -89 -12 -98 -5 -101 C-4 -107 5 -108 8 -102 C13 -99 15 -93 14 -85 Q12 -83 11 -87 Q7 -95 4 -95 Q-3 -94 -9 -87 L-12 -82Z', 'M-12 -89 Q-7 -98 3 -100 Q8 -99 11 -95 M-2 -103 Q1 -106 5 -103'],
      side: ['M-10 -81 Q-13 -82 -14 -86 C-22 -83 -24 -94 -18 -97 Q-14 -100 -10 -96 C-3 -104 9 -104 13 -95 Q16 -92 12 -89 Q8 -95 5 -95 Q-5 -94 -8 -85Z', 'M-15 -90 Q-20 -87 -20 -93 Q-18 -98 -13 -95 M-10 -89 Q-5 -98 4 -99'],
      back: ['M-13 -80 C-17 -89 -13 -99 -5 -102 C-1 -104 5 -103 8 -101 C15 -96 17 -87 12 -79 Q7 -75 0 -77 Q-7 -75 -13 -80Z', 'M-10 -96 Q-9 -93 -7 -93 M7 -96 Q9 -95 11 -91 M-11 -83 Q-8 -81 -5 -81 M7 -81 L10 -84'],
      overlay: ['M-7 -90 C-7 -96 -2 -98 3 -96 Q9 -94 7 -88 C6 -83 -2 -81 -5 -85 Q-8 -87 -7 -90Z', 'M-4 -91 Q-3 -96 2 -94 Q6 -93 4 -89 Q1 -86 -2 -89'],
    },
    braid: {
      front: ['M-13 -83 C-16 -91 -12 -100 -3 -102 Q6 -104 12 -96 Q17 -90 14 -84 Q11 -83 10 -87 Q7 -94 0 -96 Q-4 -93 -9 -89 L-12 -82Z', 'M-10 -92 Q-7 -98 -1 -99 M3 -99 Q8 -97 10 -92'],
      side: ['M-10 -80 C-15 -83 -16 -94 -8 -99 Q2 -105 10 -99 Q16 -96 13 -89 L10 -91 Q7 -95 2 -95 Q-4 -92 -8 -87Z', 'M-12 -88 Q-11 -96 -2 -99 M1 -99 Q7 -100 10 -95'],
      back: ['M-13 -82 C-16 -91 -12 -100 -4 -102 C7 -105 14 -98 15 -89 Q16 -82 9 -77 Q3 -73 0 -77 Q-8 -75 -13 -82Z', 'M-11 -94 Q-11 -87 -3 -80 M11 -93 Q12 -85 3 -80 M-5 -99 Q-6 -92 -2 -85 M5 -99 Q6 -91 2 -85'],
      tails: {
        front: ['M11 -86 Q15 -83 14 -79 Q17 -77 16 -74 Q19 -72 18 -69 Q21 -66 18 -62 Q18 -58 15 -57 Q11 -58 13 -63 Q10 -66 12 -69 Q9 -71 10 -75 Q8 -78 9 -81Z', 'M10 -80 l4 1 M11 -76 l4 2 M13 -71 l4 2 M14 -67 l4 2'],
        side: ['M-13 -87 Q-17 -86 -17 -82 Q-20 -79 -18 -76 Q-21 -73 -19 -70 Q-23 -67 -21 -63 Q-22 -60 -20 -57 Q-16 -57 -16 -62 Q-13 -65 -16 -69 Q-13 -72 -15 -75 Q-12 -80 -13 -87Z', 'M-16 -80 l2 1 M-18 -76 l3 1 M-19 -71 l3 1 M-20 -66 l3 1'],
        back: ['M-5 -79 Q0 -83 5 -79 Q7 -75 4 -72 Q7 -69 4 -66 Q6 -63 3 -60 Q5 -57 1 -54 Q-3 -53 -4 -57 L-3 -60 Q-6 -63 -3 -66 Q-7 -69 -4 -72 Q-7 -75 -5 -79Z', 'M-3 -76 l6 2 M-3 -71 l6 2 M-3 -66 l6 2 M-2 -60 l4 1'],
      },
    },
    tied: {
      front: ['M-13 -82 Q-17 -90 -10 -98 C-5 -104 6 -105 12 -97 Q16 -91 13 -83 L11 -87 Q9 -93 6 -94 Q-1 -94 -8 -89 L-11 -83Z', 'M-10 -92 Q-3 -99 5 -100 M-7 -92 Q1 -96 9 -96'],
      side: ['M-11 -82 Q-16 -84 -15 -90 C-14 -99 -6 -103 3 -103 Q12 -101 14 -94 Q15 -91 12 -90 L9 -94 Q2 -96 -3 -91 L-8 -85Z', 'M-13 -89 Q-7 -97 4 -100 M-11 -90 Q-3 -96 8 -97'],
      back: ['M-14 -83 C-18 -92 -11 -102 -2 -103 C8 -105 16 -96 15 -87 Q14 -81 6 -77 Q0 -74 -6 -78 Q-11 -79 -14 -83Z', 'M-10 -95 Q-12 -87 -3 -81 M-4 -99 Q-6 -89 -1 -82 M9 -95 Q12 -88 3 -81'],
      tails: {
        side: ['M-13 -89 Q-19 -90 -21 -83 C-22 -77 -19 -74 -22 -68 Q-18 -69 -16 -74 Q-14 -79 -16 -82 L-12 -86Z', 'M-19 -83 Q-20 -80 -18 -76 M-15 -88 l1 3'],
        back: ['M-4 -81 Q0 -84 4 -81 C8 -76 3 -71 4 -66 Q5 -63 3 -60 L1 -63 -2 -59 Q-6 -63 -4 -69 Q-3 -73 -5 -76Z', 'M-2 -80 Q2 -77 0 -72 L-2 -65 M-3 -80 l6 0'],
      },
    },
  };
  // P17-40: four more, each the swept cap ('tied') or the long fall with its own ends.
  const { front: CAP, side: CAP_SIDE, back: CAP_BACK } = HAIR.tied;
  Object.assign(HAIR, {
    bob: {
      front: ['M-14 -89 Q-15 -101 -2 -102 C9 -105 17 -96 16 -84 Q18 -74 15 -68 Q12 -66 9 -68 Q12 -74 11 -80 Q13 -93 2 -96 Q-8 -93 -10 -83 Q-11 -74 -8 -68 Q-12 -65 -15 -68 Q-18 -76 -14 -89Z', 'M0 -99 Q-11 -95 -12 -85 Q-14 -76 -12 -70 M7 -98 Q16 -94 13 -82 Q15 -75 13 -70'],
      side: ['M-16 -67 Q-19 -74 -18 -82 C-19 -95 -10 -103 1 -103 C9 -103 15 -98 14 -91 Q13 -89 11 -90 Q7 -96 2 -95 Q-4 -91 -8 -90 Q-7 -83 -7 -78 Q-7 -72 -4 -69 Q-7 -66 -10 -67 Q-13 -64 -16 -67Z', 'M-14 -70 Q-17 -84 -7 -98 M-9 -70 Q-11 -78 -11 -83 M-6 -94 Q0 -100 6 -98'],
      back: ['M-16 -68 Q-19 -76 -16 -84 C-16 -96 -10 -103 0 -103 C10 -103 16 -95 16 -84 Q19 -75 15 -68 Q11 -65 7 -68 Q0 -65 -7 -68 Q-11 -65 -16 -68Z', 'M-2 -100 C-12 -93 -11 -79 -12 -71 M1 -100 Q-3 -84 -3 -71 M5 -98 Q10 -84 8 -71 M12 -94 Q15 -83 13 -73'],
    },
    'over-shoulder': {
      front: CAP,
      side: CAP_SIDE,
      back: CAP_BACK,
      tails: {
        front: ['M10 -86 Q15 -83 16 -77 Q20 -72 17 -66 Q20 -61 16 -55 Q11 -54 10 -58 Q7 -63 10 -69 Q8 -75 10 -79Z', 'M12 -82 Q15 -75 12 -68 Q11 -62 13 -57 M15 -75 Q17 -69 15 -62'],
        side: ['M-12 -88 Q-19 -87 -19 -79 Q-23 -71 -20 -64 Q-21 -57 -16 -54 Q-11 -55 -12 -61 Q-8 -68 -11 -75 Q-8 -81 -9 -86Z', 'M-15 -84 Q-18 -76 -15 -69 Q-17 -62 -15 -57 M-11 -82 Q-13 -75 -12 -68'],
        back: ['M1 -80 Q8 -84 13 -80 Q19 -73 17 -66 Q19 -59 15 -55 Q9 -55 9 -61 Q5 -69 2 -74Z', 'M6 -80 Q12 -73 11 -66 Q12 -60 13 -57 M10 -80 Q16 -73 14 -65'],
      },
    },
    'low-knot': {
      front: CAP,
      side: CAP_SIDE,
      back: CAP_BACK,
      tails: {
        front: ['M10 -79 Q12 -83 16 -81 Q20 -78 18 -73 Q15 -70 11 -72 Q8 -75 10 -79Z', 'M12 -78 Q15 -80 16 -77 Q16 -74 13 -74'],
        side: ['M-11 -84 Q-17 -87 -20 -82 Q-22 -76 -17 -73 Q-11 -73 -10 -79Z', 'M-13 -82 Q-18 -83 -18 -79 Q-17 -76 -14 -77'],
        back: ['M-6 -80 Q-3 -85 3 -84 Q8 -82 7 -76 Q4 -71 -2 -72 Q-7 -74 -6 -80Z', 'M-3 -79 Q-1 -82 3 -81 Q5 -78 2 -75 Q-1 -74 -2 -77'],
      },
    },
    'wrapped-braid': {
      front: CAP,
      side: CAP_SIDE,
      back: CAP_BACK,
      tails: {
        front: ['M-15 -84 Q-19 -88 -15 -92 Q-16 -98 -10 -99 Q-8 -105 -2 -103 Q3 -107 8 -102 Q14 -102 14 -96 Q19 -92 16 -87 L14 -83 Q11 -87 12 -91 Q7 -98 0 -98 Q-8 -97 -11 -90 Q-11 -86 -15 -84Z', 'M-15 -91 L-11 -90 M-11 -98 L-8 -94 M-4 -103 L-2 -98 M4 -103 L4 -98 M11 -100 L8 -96 M16 -94 L12 -91'],
        side: ['M-14 -84 Q-18 -88 -15 -93 Q-15 -99 -9 -100 Q-6 -106 0 -104 Q7 -107 11 -101 L9 -97 Q4 -101 -1 -99 Q-8 -97 -10 -91 Q-9 -87 -14 -84Z', 'M-15 -92 L-10 -91 M-10 -100 L-7 -95 M-2 -104 L-1 -99 M6 -104 L5 -99'],
        back: ['M-15 -86 Q-19 -92 -14 -97 Q-13 -103 -6 -103 Q0 -107 6 -103 Q14 -103 15 -96 Q19 -91 15 -86 Q11 -88 11 -92 Q7 -98 0 -98 Q-7 -98 -11 -92 Q-11 -88 -15 -86Z', 'M-15 -93 L-11 -92 M-10 -102 L-7 -97 M0 -104 L0 -98 M9 -102 L7 -97 M16 -93 L11 -92'],
      },
    },
  });
  /** The hair styles drawn (every contract id; 'bald' draws none). */
  const HAIR_STYLES = [...Object.keys(HAIR), 'bald'];

  // The front view uses the record's silhouette, with a few broad strokes in place of its painted strands.
  const FRONT_MARKS = {
    'court-curls': 'M67 256 Q83 196 139 190 Q200 185 215 137 Q222 91 267 74 Q330 42 367 89 M224 143 Q269 115 320 144 Q382 171 411 116 M365 90 Q408 20 486 62 Q534 82 523 123 Q510 150 550 171 Q587 192 633 172 M93 317 Q117 261 181 267 Q206 270 211 231 M482 129 Q575 139 591 214 Q603 255 645 239 M116 374 Q164 376 153 413 Q136 446 160 476 M558 218 Q536 248 572 280 Q615 316 593 371 Q582 407 609 425',
    'half-up': 'M347 65 Q291 54 238 112 Q194 158 142 175 M363 68 Q422 52 486 108 Q527 152 571 161 M150 161 Q179 199 223 160 Q258 132 301 121 M566 149 Q548 200 496 154 Q455 124 418 114 M235 220 Q167 278 166 383 Q164 449 110 484 Q57 519 79 580 Q99 637 79 692 Q63 739 91 806 M512 223 Q581 293 550 391 Q533 441 594 499 Q635 554 609 605 Q578 660 623 722 Q643 764 621 804',
    braid: 'M148 207 Q195 123 310 107 M366 91 Q490 121 531 210 M552 350 Q583 356 617 391 M553 411 Q577 422 610 455 M557 474 Q582 493 608 519 M563 533 Q580 555 605 565 M565 595 Q583 613 604 625 M565 661 Q586 680 602 689',
    bun: 'M254 78 Q321 30 380 73 Q413 99 459 79 M189 181 Q254 106 354 112 Q453 111 522 187 M150 246 Q195 171 271 150 M434 151 Q496 172 549 240',
    tied: 'M164 208 Q240 120 340 119 M372 99 Q484 117 555 212 M151 296 Q202 209 279 182 M467 178 Q530 213 566 283 M555 430 Q609 492 587 563',
    long: 'M342 117 Q241 125 183 263 Q155 329 116 367 Q77 411 111 476 Q141 539 101 598 Q73 651 105 728 M382 97 Q488 111 537 241 Q573 343 577 392 Q583 434 622 482 Q644 523 605 584 Q578 624 609 700',
    crop: 'M161 232 Q246 107 406 124 M280 144 Q407 105 533 181 M445 169 Q521 182 565 245',
    fringe: 'M162 230 Q210 143 308 107 M282 165 Q335 102 421 115 M410 140 Q478 145 536 214',
    'side-part': 'M163 225 Q225 112 433 130 M238 190 Q322 121 463 147 M464 148 Q535 169 560 229',
    receding: 'M162 230 Q234 108 358 114 M322 147 Q388 106 479 135 M468 144 Q531 165 558 228',
  };
  const CROWN_WEAVE = [
    'M189 88 Q232 33 301 58 Q271 99 189 88Z M313 57 Q359 25 422 60 Q381 90 313 57Z M417 77 Q478 53 531 94 Q474 111 417 77Z',
    'M103 182 Q124 127 203 136 Q181 186 103 182Z M187 129 Q233 100 298 133 Q242 155 187 129Z M279 105 Q331 62 399 94 Q348 132 279 105Z M389 96 Q458 105 482 151 Q423 135 389 96Z M467 135 Q523 109 574 150 Q524 184 467 135Z',
    'M117 227 Q180 207 206 165 Q237 214 169 239Z M194 200 Q223 147 304 156 Q277 202 194 200Z M271 178 Q319 119 387 148 Q347 181 271 178Z M370 156 Q428 158 466 197 Q402 193 370 156Z M454 200 Q510 172 565 211 Q517 240 454 200Z M539 197 Q594 170 625 221 Q580 251 539 197Z',
  ];

  /** The front hair from its record's silhouette (the portrait plane, scaled onto the head). */
  function frontHair(ctx, style, color, fit) {
    const art = G.v02Sprites?.hair?.[style];
    if (!art || (!FRONT_MARKS[style] && style !== 'braided-crown')) return false;
    const [x, y, width, height] = art.at;
    const toHead = (u, v) => [(u - 356) * 0.052, (v - 425) * 0.054 - 81.4];
    const silhouette = fit.path(art.d, `${style}: silhouette`, (u, v) => toHead(x + u * width / art.w, y + v * height / art.h));
    const [x0, y0] = fit.point(...toHead(177, 70));
    const [x1, y1] = fit.point(...toHead(565, 580));
    ctx.save();
    trace(ctx, silhouette);
    ctx.fillStyle = linear(ctx, x0, y0, x1, y1, [[0, tone(color, 0.18)], [0.45, color], [1, tone(color, -0.2)]]);
    ctx.fill('evenodd');
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip('evenodd');
    if (style === 'braided-crown') {
      CROWN_WEAVE.forEach((locks, row) => {
        const path = fit.path(locks, 'hair marks', toHead);
        shape(ctx, path, tone(color, row % 2 ? 0.11 : 0.04), 0);
        mark(ctx, path, tone(color, -0.27), 0.42);
      });
    } else {
      const marks = FRONT_MARKS[style];
      mark(ctx, fit.path(marks, 'hair marks', toHead), tone(color, -0.22), 0.95);
      mark(ctx, fit.path(marks, 'hair highlights', (u, v) => toHead(u - 3, v - 4)), tone(color, 0.26), 0.42);
    }
    ctx.restore();
    return true;
  }

  function hair(ctx, L, style, side, back, fit) {
    const color = L.hair || G.fig.HAIRS[0];
    if (!side && !back && frontHair(ctx, style, color, fit)) return;
    const cut = HAIR[style];
    if (!cut) return; // bald
    const view = side ? 'side' : back ? 'back' : 'front';
    const gleam = tone(color, 0.25);
    const [x0, y0] = fit.point(-8, -101);
    const [x1, y1] = fit.point(9, -62);
    const paint = linear(ctx, x0, y0, x1, y1, [[0, tone(color, 0.16)], [0.38, color], [1, tone(color, -0.18)]]);
    const section = ([outline, strokes], width) => {
      shape(ctx, fit.path(outline), paint, width);
      mark(ctx, fit.path(strokes), gleam, 1.05);
    };
    const tail = cut.tails?.[view];
    if (tail && view === 'side') section(tail, 1.2);
    section(cut[view], 1.34);
    if (tail && view !== 'side') section(tail, 1.2);
    if (back && cut.overlay) section(cut.overlay, 1.2);
  }

  // ---- Beards: the record's masks from the front, drawn shapes in profile ----

  const STUBBLE_JAW = 'M170 500 C182 532 186 566 206 590 Q244 624 267 650 Q274 695 320 708 Q354 728 396 707 Q446 686 451 649 Q485 613 507 590 C529 565 527 531 541 504 C549 592 538 672 515 717 Q475 784 412 799 Q356 824 302 802 Q237 783 198 721 C173 680 161 599 170 500Z';
  const STUBBLE_LIP = 'M237 649 Q263 607 300 594 Q330 585 354 600 Q381 585 416 595 Q448 609 472 649 Q449 644 428 631 Q391 616 354 628 Q317 615 282 631 Q258 644 237 649Z';
  const BEARD_PROFILE = {
    stubble: 'M-10.4 -78 Q-7.5 -77 -4 -74.4 Q.3 -71.5 4.2 -71.8 L10.8 -73.3 L11.6 -68.8 L9 -63 H-7.5Z',
    short: 'M-10.2 -79 Q-7.5 -78 -3.2 -74.5 Q.6 -71 4.9 -71.2 Q8.1 -72 10.1 -73.3 Q12.2 -70 9.8 -66 Q6 -63 1.5 -63.1 Q-5.7 -64.4 -8 -69 Q-10 -72 -10.2 -79Z',
    full: 'M-10.7 -79.4 Q-8 -79 -4 -74.8 Q.4 -71.4 4.7 -71.1 Q8 -71.3 10.4 -74 Q13.2 -70.3 10.8 -64.6 Q8.5 -62.3 6 -59.9 L3 -60.8 1 -59 L-2 -60.4 Q-7.4 -62.7 -9.3 -68 Q-11 -73.1 -10.7 -79.4Z',
    goatee: 'M5 -70.7 Q7.2 -69.2 10.8 -72.1 Q12 -68.6 9.1 -64.3 L7 -62.3 Q4.7 -64.9 5 -70.7Z',
    forked: 'M-10.6 -79.4 Q-7.7 -78.3 -3.7 -74.7 Q.5 -71.2 4.7 -71.1 Q8 -71.2 10.3 -73.6 Q13 -70.3 10.7 -64 Q8.7 -60.8 6 -57.7 L4.6 -61.4 2.5 -58.7 Q-2.9 -61.5 -6.9 -66 Q-10 -69.9 -10.6 -79.4Z',
  };
  const SIDE_LIP = {
    full: 'M-4.9 .28 Q-3.1 -2.05 -.9 -2.62 Q1.28 -3.15 2.74 -1.75 Q3.3 -1.1 2.48 -.81 Q.27 -.95 -1.42 -.61 Q-3.38 .32 -4.9 .28Z',
    standalone: 'M-5.5 -.18 Q-3.18 -2.42 -.78 -2.59 Q1.53 -3.2 3.02 -1.64 Q3.55 -1.19 2.75 -.9 Q.65 -.96 -1.6 -.8 Q-3.81 .23 -5.5 -.18Z',
    goatee: 'M-3.62 -.31 Q-2.6 -2.07 -.83 -2.68 Q1.42 -3.18 2.67 -1.67 Q3.18 -1.13 2.55 -.98 Q.57 -1.13 -.95 -.72 Q-2.46 -.34 -3.62 -.31Z',
  };
  const BEARD_CONTOURS = {
    short: 'M183 553 Q191 661 247 724 M211 601 Q228 693 294 757 M494 602 Q474 694 410 759 M526 548 Q510 671 449 728',
    full: 'M176 552 Q182 685 248 747 M203 593 Q229 704 287 776 M243 659 Q260 745 322 805 M465 652 Q451 750 386 804 M517 557 Q514 684 461 746',
    goatee: 'M302 682 Q302 729 330 768 M351 703 Q345 751 353 784 M407 688 Q400 745 378 773',
    forked: 'M178 537 Q192 685 257 754 M212 609 Q234 716 290 789 M283 736 Q301 808 326 871 M423 731 Q414 811 379 873 M506 586 Q499 695 449 754',
  };
  const LIP_STYLE = { stubble: 'full', moustache: 'standalone', short: 'full', full: 'full', goatee: 'goatee', forked: 'full' };
  /** The beard styles drawn (every contract id; 'clean' draws none). */
  const BEARD_STYLES = ['clean', ...Object.keys(LIP_STYLE)];

  function beardMask(ctx, a) {
    const [x, y, w, h] = a.at;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / a.w, h / a.h);
    trace(ctx, a.d);
    ctx.fill('evenodd');
    ctx.restore();
  }
  function beard(ctx, color, style, side, mouthY, outline, opaque = false) {
    if (!LIP_STYLE[style]) return; // clean
    const stubble = style === 'stubble';
    const masks = G.v02Sprites?.beard || {};
    ctx.save();
    if (stubble && outline) {
      trace(ctx, outline);
      ctx.clip();
    }
    if (!side) {
      ctx.translate(0, mouthY);
      ctx.scale(0.056, 0.048);
      ctx.translate(-354, -644);
    }
    if (stubble && !opaque) ctx.globalAlpha *= G.fig.STUBBLE_OPACITY;
    ctx.fillStyle = side ? linear(ctx, -7, -79, 9, -59, [[0, tone(color, 0.11)], [0.47, color], [1, tone(color, -0.19)]]) : linear(ctx, 238, 569, 456, 837, [[0, tone(color, 0.11)], [0.47, color], [1, tone(color, -0.19)]]);
    if (side) {
      if (BEARD_PROFILE[style]) {
        trace(ctx, BEARD_PROFILE[style]);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(8.25, mouthY);
      trace(ctx, SIDE_LIP[LIP_STYLE[style]]);
      ctx.clip();
      ctx.translate(-8.25, -mouthY);
      ctx.fillRect(-4, mouthY - 4, 19, 6);
      ctx.restore();
    } else if (stubble) {
      trace(ctx, STUBBLE_JAW);
      ctx.fill();
      trace(ctx, STUBBLE_LIP);
      ctx.fill();
    } else {
      const lip = `lip-${LIP_STYLE[style]}`;
      for (const id of style === 'moustache' ? [lip] : [style, lip]) if (masks[id]) beardMask(ctx, masks[id]);
    }
    // A broad contour follows the beard, with no ink seam along the upper lip.
    if (!stubble && BEARD_CONTOURS[style]) {
      ctx.lineWidth = side ? 0.65 : 9;
      ctx.lineCap = 'round';
      ctx.strokeStyle = tone(color, 0.16);
      ctx.globalAlpha *= 0.44;
      if (side) {
        trace(ctx, BEARD_PROFILE[style]);
        ctx.clip();
        trace(ctx, 'M-8 -75 Q-7 -69 -2 -67 M1 -70 Q3 -66 5 -65');
        ctx.stroke();
      } else if (masks[style]) {
        const a = masks[style];
        const [x, y, w, h] = a.at;
        const sx = w / a.w;
        const sy = h / a.h;
        ctx.translate(x, y);
        ctx.scale(sx, sy);
        trace(ctx, a.d);
        ctx.clip('evenodd');
        ctx.scale(1 / sx, 1 / sy);
        ctx.translate(-x, -y);
        trace(ctx, BEARD_CONTOURS[style]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- Headwear (16 pieces), fitted to the front, the profile and the back ----

  const beardBakes = new Map();
  function fitBeard(ctx, F, D, side, mouthY, outline, P, skin) {
    const style = D.beardStyle;
    if (!LIP_STYLE[style]) return;
    const color = G.fig.beardColor(F, style === 'stubble' ? skin : null);
    const fit = P.spriteBeardFit !== false && Boolean(root.document?.createElement);
    let targets;
    if (fit) {
      const key = [style, color, D.shape, D.expression, D.lipShape.width, D.lipShape.fullness, side].join('|');
      let baked = beardBakes.get(key);
      if (!baked) {
        targets = spriteBeardTargets(D.shape, D.expression, D.lipShape, side, mouthY);
        const source = G.attachments.spriteBeardAnchors(style, side, mouthY);
        baked = G.attachments.bakeSpriteAttachment(source, targets, (ink) => beard(ink, color, style, side, mouthY, null, true));
        if (beardBakes.size >= 96) beardBakes.delete(beardBakes.keys().next().value);
        beardBakes.set(key, baked);
      }
      ctx.save();
      if (style === 'stubble') {
        trace(ctx, outline);
        ctx.clip();
        ctx.globalAlpha *= G.fig.STUBBLE_OPACITY;
      }
      ctx.drawImage(baked.image, baked.x, baked.y, baked.width, baked.height);
      ctx.restore();
    } else beard(ctx, color, style, side, mouthY, outline);
    if (!P.showBeardAnchors) return;
    targets ||= spriteBeardTargets(D.shape, D.expression, D.lipShape, side, mouthY);
    for (const [x, y] of targets) {
      G.ellipse(ctx, x, y, 0.44, 0.44);
      G.fill(ctx, '#ffdb75');
    }
  }

  const GEAR = {
    kettle: 'helmet', nasal: 'helmet', spangen: 'helmet', sallet: 'helmet', bascinet: 'helmet', great: 'helmet', plumed: 'helmet', crest: 'helmet',
    cap: 'hat', brim: 'hat', hood: 'helmet', coif: 'hat', kerchief: 'hat', furhat: 'helmet', crown: 'crown', circlet: 'crown', 'veil-circlet': 'crown',
  };
  const DOMES = {
    pointed: ['M-14 -83 Q-14 -94 0 -105 Q13 -94 14 -83 Q0 -86 -14 -83Z', 'M-15 -83 Q-14 -97 -3 -105 Q11 -98 15 -83Z', 'M-15 -81 Q-13 -97 0 -105 Q13 -97 15 -81 Q0 -77 -15 -81Z'],
    rounded: ['M-15 -83 Q-15 -101 0 -103 Q14 -103 15 -83 Q0 -86 -15 -83Z', 'M-16 -84 Q-16 -101 -2 -103 Q11 -103 14 -85Z', 'M-15 -79 Q-17 -101 0 -103 Q16 -101 15 -79 Q0 -75 -15 -79Z'],
    tall: ['M-15 -80 Q-16 -97 0 -108 Q16 -97 15 -80 L12 -76 L10 -84 Q0 -87 -10 -84 L-12 -76Z', 'M-17 -74 Q-16 -98 -5 -108 Q8 -102 15 -88 L12 -83 L5 -85 Q-1 -84 -2 -73Z', 'M-16 -75 Q-15 -98 0 -108 Q15 -98 16 -75 Q0 -71 -16 -75Z'],
    visor: ['M-17 -79 Q-16 -102 0 -103 Q16 -102 17 -79 L14 -72 11 -82 Q0 -89 -11 -82 L-14 -72Z', 'M-23 -75 Q-17 -83 -16 -91 Q-11 -105 1 -103 Q13 -100 16 -89 L16 -84 Q5 -87 1 -83 L-3 -75Z', 'M-17 -74 Q-17 -102 0 -103 Q17 -102 17 -74 Q0 -70 -17 -74Z'],
    bucket: ['M-16 -66 L-16 -94 Q-16 -102 0 -104 Q16 -102 16 -94 L16 -66 Q0 -62 -16 -66Z M-11 -84 H11 V-81 H-11Z', 'M-17 -66 L-17 -97 Q-12 -104 -1 -104 Q12 -104 16 -98 L17 -67 Q0 -62 -17 -66Z M5 -85 H18 V-82 H5Z', 'M-16 -66 L-16 -95 Q-14 -104 0 -103 Q14 -104 16 -95 L16 -66 Q0 -62 -16 -66Z'],
  };
  const BANDS = {
    wide: ['M-22 -87 Q0 -94 22 -87 L19 -82 Q0 -86 -19 -82Z', 'M-24 -87 Q0 -93 23 -86 L21 -83 -23 -82Z', 'M-22 -82 Q0 -88 22 -82 L19 -77 Q0 -74 -19 -77Z'],
    thin: ['M-15 -86 Q0 -90 15 -86 L14 -82 Q0 -86 -14 -82Z', 'M-16 -86 Q-1 -90 16 -85 L15 -82 Q0 -84 -15 -82Z', 'M-15 -82 Q0 -80 15 -82 L14 -77 Q0 -74 -14 -77Z'],
    straw: ['M-24 -86 Q0 -93 24 -86 L21 -82 Q0 -85 -21 -82Z', 'M-24 -86 Q0 -93 24 -85 L21 -82 Q0 -84 -22 -82Z', 'M-23 -81 Q0 -88 23 -81 L21 -77 Q0 -74 -21 -77Z'],
    fur: ['M-16 -90 Q0 -96 16 -90 L17 -82 14 -80 9 -82 5 -80 0 -82 -5 -80 -10 -82 -15 -80 -17 -83Z', 'M-18 -90 Q-3 -94 15 -89 L16 -82 10 -81 5 -83 0 -81 -6 -82 -12 -80 -18 -83Z', 'M-17 -90 Q0 -94 17 -90 L16 -81 10 -79 5 -81 0 -79 -6 -81 -12 -79 -17 -82Z'],
  };
  const HOOD_OPENING = ['M-11 -75 Q-12 -89 0 -94 Q12 -89 11 -75 Q9 -65 0 -62 Q-9 -65 -11 -75Z', 'M-5 -81 Q-1 -93 9 -91 L16 -84 L16 -73 Q7 -65 1 -67 Q-5 -71 -5 -81Z'];
  const COIF_OPENING = ['M-12 -78 Q-12 -91 0 -93 Q12 -91 12 -78 L8 -67 0 -64 -8 -67Z', 'M-6 -82 Q0 -94 9 -91 L15 -86 L15 -75 L5 -66 Q-3 -70 -6 -82Z'];
  const CLOTH = {
    hood: [`M-19 -58 Q-23 -77 -16 -91 Q-11 -102 0 -104 Q17 -100 19 -85 L19 -58 Q0 -48 -19 -58Z ${HOOD_OPENING[0]}`, `M-23 -59 Q-21 -81 -13 -95 Q-2 -107 11 -96 L15 -86 L15 -70 L6 -61 Q-1 -51 -23 -59Z ${HOOD_OPENING[1]}`, 'M-20 -58 Q-22 -80 -14 -93 Q-8 -103 0 -104 Q14 -102 20 -83 L20 -58 Q0 -50 -20 -58Z'],
    coif: [`M-16 -77 Q-17 -97 0 -101 Q17 -97 16 -77 L11 -66 0 -61 -11 -66Z ${COIF_OPENING[0]}`, `M-17 -77 Q-16 -96 -4 -101 Q10 -101 14 -87 L14 -72 L3 -62 -11 -67Z ${COIF_OPENING[1]}`, 'M-17 -76 Q-17 -98 0 -101 Q17 -98 17 -76 L10 -67 0 -62 -10 -67Z'],
    kerchief: ['M-15 -74 Q-20 -95 -3 -102 Q13 -102 17 -90 L17 -76 22 -68 17 -66 12 -72 10 -84 Q0 -89 -11 -84 L-13 -73Z', 'M-19 -73 Q-22 -91 -9 -101 Q6 -103 14 -89 Q7 -86 -1 -85 L-7 -74 -13 -70 -15 -64Z', 'M-16 -76 Q-20 -96 0 -102 Q18 -97 17 -76 L4 -70 9 -61 3 -60 -1 -67 -5 -63 -8 -67 -4 -72Z'],
  };
  const TRIM = {
    nose: ['M-1.6 -85 H2 L1.6 -75 Q0 -73 -1.6 -75Z', 'M12 -86 L16 -85 L16 -74 H13Z'],
    mail: ['M-15 -80 Q-17 -69 -14 -62 L14 -62 Q17 -69 15 -80 H10 L8 -66 H-8 L-10 -80Z', 'M-18 -80 L-17 -66 Q-11 -62 4 -61 L8 -67 -3 -70 -3 -81Z', 'M-16 -82 L-17 -65 Q0 -56 17 -65 L16 -82Z'],
    cheeks: ['M-14 -83 L-9 -83 -10 -73 -15 -74Z M14 -83 L9 -83 10 -73 15 -74Z', 'M-9 -85 L-2 -84 -2 -75 -7 -74Z'],
    plumed: ['M-2 -101 Q1 -115 15 -114 Q21 -113 24 -108 Q12 -110 5 -100Z', 'M-1 -102 Q-10 -119 -24 -110 Q-16 -109 -10 -101Z', 'M1 -102 Q-4 -117 -21 -109 Q-13 -109 -4 -100Z'],
    crest: ['M-3 -102 Q0 -114 3 -102 L2 -97 H-2Z', 'M-15 -100 Q-15 -115 -4 -115 Q9 -114 13 -104 L8 -101 -7 -103Z', 'M-3 -103 Q0 -115 3 -103 L2 -96 H-2Z'],
    crown: ['M-14 -84 L-15 -95 -10 -92 -7 -98 -4 -92 0 -102 4 -92 7 -98 10 -92 15 -95 14 -84 Q0 -81 -14 -84Z', 'M-16 -87 L-16 -97 -12 -92 -7 -100 -4 -94 3 -101 6 -93 13 -95 12 -86Z', 'M-14 -84 L-15 -95 -8 -92 -4 -98 0 -92 5 -98 10 -92 15 -95 14 -84 Q0 -80 -14 -84Z'],
  };
  // P14-09: a lord's circlet, a thin band low on the brow with a green stone.
  const CIRCLET = ['M-14 -90 Q0 -87 14 -90 L14 -88 Q0 -85 -14 -88Z', 'M-15 -88 Q-1 -87 12 -90 L12 -88 Q-1 -85 -15 -86Z', 'M-14 -88 Q0 -85 14 -88 L14 -86 Q0 -83 -14 -86Z'];
  // P14-09: a lady's veil under a plain circlet: linen over the head and ears, falling behind to the shoulders, the face open.
  const VEIL = [
    'M-16 -80 Q-17 -97 0 -101 Q17 -97 16 -80 L19 -57 Q16 -55 13 -57 L12.6 -78 Q12 -89 0 -90 Q-12 -89 -12.6 -78 L-13 -57 Q-16 -55 -19 -57Z',
    'M-17 -77 Q-16 -96 -4 -101 Q10 -101 13 -90 L12 -88 Q0 -89 -4 -82 L-6 -70 Q-8 -62 -4 -57 L-21 -56 Q-20 -66 -17 -77Z',
    'M-17 -76 Q-17 -98 0 -101 Q17 -98 17 -76 L20 -56 Q0 -52 -20 -56Z',
  ];
  // Clip away the hair hidden by a lining before painting the opaque gear.
  // Open brims leave lower locks and braids visible. Cloth wraps expose only
  // the part of the hair that reaches into their front or profile opening.
  const WRAP_HAIR = {
    hood: HOOD_OPENING,
    coif: COIF_OPENING,
    kerchief: ['M-11 -84 Q0 -89 10 -84 L11 -77 H-11Z', 'M-3 -85 Q7 -88 14 -89 L16 -77 H-3Z'],
    'veil-circlet': ['M-12.6 -78 Q-12 -89 0 -90 Q12 -89 12.6 -78 L11 -73 H-11Z', 'M-4 -82 Q0 -89 12 -88 L16 -77 H-5Z'],
    bascinet: ['M-10 -84 Q0 -87 10 -84 L9 -76 H-9Z', 'M-2 -83 Q5 -87 15 -88 L15 -75 H-2Z'],
  };
  const DEEP_BRIM = ['M-28 -81 Q0 -85 28 -81 V-48 H-28Z', 'M-28 -80 Q-5 -84 28 -82 V-48 H-28Z', 'M-28 -80 Q0 -77 28 -80 V-48 H-28Z'];
  const OPEN_BRIM = ['M-28 -84 Q0 -88 28 -84 V-48 H-28Z', 'M-28 -83 Q0 -86 28 -85 V-48 H-28Z', 'M-28 -81 Q0 -78 28 -81 V-48 H-28Z'];
  /** P17-40: earrings, a ribbon and a comb, no larger than the figure can show. */
  function ornaments(ctx, L, side, back, cover, hairy, fit) {
    const list = G.fig.contractOf(L).ornaments;
    if (!list?.length) return;
    if (list.includes('earrings') && !back && !['hood', 'coif', 'kerchief', 'veil-circlet', 'great', 'bascinet'].includes(cover)) {
      for (const [x, y] of side ? [fit.point(-6.4, -75)] : [fit.point(-12, -74), fit.point(12, -74)]) {
        stud(ctx, x, y, 1.15, '#4b2c18');
        stud(ctx, x, y, 0.75, '#e0b25a');
      }
    }
    if (!hairy || cover) return;
    if (list.includes('ribbon')) {
      const dye = HEX.test(L.cloak) ? L.cloak : '#8f3a33';
      const band = fit.path(side ? 'M-6 -86 Q-5 -98 0 -103' : back ? 'M-14 -91 Q-9 -99 0 -100 Q9 -99 14 -91' : 'M-13 -88 Q-9 -99 1 -100 Q10 -99 14 -88');
      mark(ctx, band, tone(dye, -0.55), 2.6);
      mark(ctx, band, dye, 1.6);
    }
    if (list.includes('comb')) {
      const at = fit.path(side ? 'M-9 -97 L-4 -101' : back ? 'M-4 -93 L4 -93' : 'M6 -99 L11 -95');
      mark(ctx, at, '#5b3a20', 3);
      mark(ctx, at, '#d9bd86', 1.7);
    }
  }
  function hairUnderCover(ctx, L, style, side, back, cover, fit) {
    if (style === 'bald' || cover === 'great') return;
    if (!cover) {
      hair(ctx, L, style, side, back, fit);
      return;
    }
    const index = side ? 1 : back ? 2 : 0;
    const wrap = WRAP_HAIR[cover];
    const opening = wrap ? wrap[index] : (['furhat', 'sallet'].includes(cover) ? DEEP_BRIM : OPEN_BRIM)[index];
    if (!opening) return;
    ctx.save();
    trace(ctx, fit.path(opening));
    ctx.clip();
    hair(ctx, L, style, side, back, fit);
    ctx.restore();
  }
  const CLOTH_COLOR = { cap: '#8c573f', brim: '#ab8754', furhat: '#765941', hood: '#76604b', coif: '#d3c4a4', kerchief: '#98714f' };
  const METAL = '#8d9d9b';
  const HEX = /^#[0-9a-f]{6}$/i;

  /** What the head wears, from the look (a helmet over a hat), or null. */
  function gearOf(L) {
    const wear = L.helmet || L.hat;
    return wear && GEAR[wear] && GEAR[wear] !== 'crown' ? wear : null;
  }
  /** The gold a ruler or a lord wears over everything (P14-09): `crown: 'circlet'` the plain band, else the crown. */
  const ringOf = (L) => (L.crown === 'circlet' || L.crown === 'veil-circlet' ? L.crown : 'crown');
  /** A cloth piece in the look's own dye (a hood's colour, a cap's, a hat's), else its own; metal stays metal. */
  function gearColor(L, wear) {
    const base = CLOTH_COLOR[wear];
    if (wear === 'veil-circlet') return '#ba8b43';
    if (!base) return GEAR[wear] === 'crown' ? '#ba8b43' : METAL;
    const dye = wear === 'hood' ? L.hoodColor || L.cloak : wear === 'cap' ? L.capColor : L.hatColor;
    const chosen = dye || (wear !== 'coif' && wear !== 'brim' && wear !== 'furhat' && L.tunic);
    return typeof chosen === 'string' && HEX.test(chosen) ? chosen : base;
  }
  function headgear(ctx, L, side, back, wear, fit) {
    const index = side ? 1 : back ? 2 : 0;
    const color = gearColor(L, wear);
    const pointed = wear === 'nasal' || wear === 'plumed' || wear === 'crest';
    const dome = pointed ? 'pointed' : wear === 'bascinet' ? 'tall' : wear === 'sallet' ? 'visor' : wear === 'great' ? 'bucket' : 'rounded';
    const cloth = Boolean(CLOTH_COLOR[wear]);
    const [x0, y0] = fit.point(-11, -104);
    const [x1, y1] = fit.point(12, -70);
    const paint = (d, tint, width = 1.15) => {
      if (!d) return;
      trace(ctx, fit.path(d));
      ctx.fillStyle = linear(ctx, x0, y0, x1, y1, [[0, tone(tint, 0.34)], [0.42, tint], [1, tone(tint, -0.32)]]);
      ctx.fill('evenodd');
      ctx.strokeStyle = tone(tint, -0.56);
      ctx.lineWidth = width;
      ctx.stroke();
    };
    const seam = (d, tint, width) => mark(ctx, fit.path(d), tint, width);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (wear === 'crown') {
      paint(TRIM.crown[index], color);
      seam('M-10 -86 H10', tone(color, 0.43), 0.85);
    } else if (wear === 'veil-circlet') {
      paint(VEIL[index], '#ddd3bf', 0.9);
      if (!back) seam(side ? 'M-14 -74 Q-15 -88 -7 -94' : 'M-15 -70 Q-15 -86 -9 -94 M15 -70 Q15 -86 9 -94', '#f1ebde', 0.8);
      paint(CIRCLET[index], color, 0.8);
    } else if (wear === 'circlet') {
      paint(CIRCLET[index], color, 0.8);
      if (!back) paint(side ? 'M10 -91 L12.5 -91 12.5 -87 10 -87Z' : 'M0 -90 Q1.8 -90 1.8 -87.4 Q1.8 -84.8 0 -84.8 Q-1.8 -84.8 -1.8 -87.4 Q-1.8 -90 0 -90Z', '#5f7d46', 0.7);
    } else if (CLOTH[wear]) {
      paint(CLOTH[wear][index], color);
      seam(back ? 'M-1 -99 Q-5 -81 -2 -65' : side ? 'M-15 -73 Q-15 -91 -5 -96' : 'M-14 -72 Q-16 -91 -5 -96', tone(color, 0.26), 0.8);
    } else {
      if (wear === 'bascinet') paint(TRIM.mail[index], '#78807c');
      if (wear === 'plumed' || wear === 'crest') paint(TRIM[wear][index], L.plume || '#9b4635');
      paint(DOMES[dome][index], color);
      if (wear === 'spangen') {
        seam(index === 1 ? 'M-3 -102 Q-6 -94 -5 -84' : 'M0 -102 V-85', '#ae9154', 2.2);
        paint(TRIM.cheeks[index], tone(color, -0.13), 0.8);
      }
      if (wear === 'sallet') seam(side ? 'M-14 -88 Q-5 -91 11 -89' : 'M-13 -87 Q0 -93 13 -87', tone(color, -0.36), 0.9);
      else if (wear !== 'great' && wear !== 'bascinet') {
        const band = wear === 'kettle' ? 'wide' : wear === 'brim' ? 'straw' : wear === 'furhat' ? 'fur' : 'thin';
        paint(BANDS[band][index], tone(color, cloth ? -0.12 : 0.12), 0.9);
      }
      if (pointed) paint(TRIM.nose[index], color, 0.9);
      if (wear === 'great' && !back) seam('M2 -76 H4 M6 -76 H8 M2 -73 H4 M6 -73 H8', tone(color, -0.52), 0.92);
      seam(side ? 'M-10 -96 Q-6 -101 -1 -99' : 'M-9 -93 Q-6 -98 -2 -99', tone(color, 0.47), 1);
    }
    ctx.restore();
  }

  // ---- The body: the coat's cut and the role's costume ----

  /** The coat's outline: a longer hem for the guards, longer still for a dress. */
  function coatCut(role, side, top, bottom, dress) {
    const military = role === 'guard' || role === 'sergeant';
    const hem = dress ? (side ? 19 : 21) : military ? 18 : 15;
    return side
      ? `M-8 ${top} L1 ${top + 3} 8 ${top} Q15 -60 15 -52 L10 -40 Q13 -29 ${hem - 3} ${bottom - 1} L5 ${bottom + 2} -3 ${bottom - 1} -${hem} ${bottom} -13 -32 -11 -41 -15 -55Z`
      : `M-8 ${top} L0 ${top + 4} 8 ${top} Q16 -62 19 -55 L15 -46 13 -39 15 -28 ${hem} ${bottom - 1} 9 ${bottom + 1} 2 ${bottom - 1} -6 ${bottom + 2} -${hem} ${bottom} -14 -30 -13 -40 -16 -46 -19 -55 Q-17 -61 -8 ${top}Z`;
  }

  /** The role's details over the clothes: the hero's mantle, a guard's gorget, an apron's pocket, a collar. */
  function costume(ctx, L, role, side, back, dress) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (role === 'hero') {
      if (!back) {
        shape(ctx, side ? 'M-12 -59 L-7 -64 -2 -61 5 -59 6 -55 0 -53 -4 -55 -8 -51 -12 -53Z' : 'M-16 -58 L-9 -63 -3 -61 4 -60 10 -63 15 -57 11 -53 5 -53 0 -56 -8 -50 -15 -51Z', pigment(ctx, L.cloak || '#a85b47', 'cloak'), 1.3);
        mark(ctx, 'M-13 -55 L-8 -59 -2 -57 M5 -57 l4 -2', GOLD, 1.15);
        const clasp = side ? 1.6 : 1;
        stud(ctx, clasp, -55.4, 2.4);
        stud(ctx, clasp - 0.35, -56, 0.76, BRASS);
        shape(ctx, 'M-10 -37 L-5 -37 -3 -33 -4 -27 -8 -25 -12 -28 -12 -33Z', '#835e40', 1.12);
        mark(ctx, 'M-11 -33 L-7 -31 -4 -34', GOLD, 0.83);
      }
    } else if (role === 'guard' || role === 'sergeant') {
      if (!back) {
        shape(ctx, side ? 'M-10 -60 L-5 -63 1 -61 2 -55 -1 -51 -9 -54Z' : 'M-16 -55 L-14 -61 -7 -64 -4 -60 -6 -55 -14 -51Z', pigment(ctx, '#8e9c92', 'steel'), 1.4);
        mark(ctx, side ? 'M-8 -58 L-5 -61 -1 -59' : 'M-14 -55 L-11 -59 -7 -61', BRASS, 1.13);
        if (!side) {
          shape(ctx, 'M5 -61 L10 -63 15 -59 16 -54 12 -51 7 -54Z', '#72877d', 1.3);
          mark(ctx, 'M8 -60 L12 -61 14 -58', BRASS, 1);
        }
      }
    } else if (role === 'innkeeper' && !back && L.apron) {
      shape(ctx, side ? 'M1 -25 L9 -27 12 -23 10 -17 5 -16 2 -19Z' : 'M-9 -25 L1 -27 3 -23 -1 -17 -7 -18Z', '#bfa37b', 1.05);
      mark(ctx, side ? 'M3 -23 L9 -25 M4 -18 l1.4 .3' : 'M-7 -23 L.5 -25 M-6 -20 l1.3 .8', BRASS, 0.9);
    } else if (role === 'elder' && !back && dress) {
      shape(ctx, side ? 'M-10 -60 L-6 -64 -1 -60 7 -61 9 -55 6 -51 1 -47 -3 -51 -8 -52Z' : 'M-13 -59 L-7 -64 0 -61 7 -64 13 -59 11 -51 6 -52 1 -47 -5 -50 -11 -51Z', pigment(ctx, '#696778', 'cloth'), 1.25);
      mark(ctx, 'M-10 -56 L-6 -53 -4 -54 0 -50 4 -54 6 -53 10 -56', GOLD, 1.18);
      stud(ctx, side ? 3 : 0, -55.7, 1.9, '#b99f66');
    } else if (role === 'merchant' && !back) {
      shape(ctx, 'M-11 -58 L-6 -62 5 -60 12 -62 14 -57 10 -54 5 -55 5 -48 1 -47 -1 -55 -10 -54Z', pigment(ctx, '#a97950', 'cloth'), 1.25);
      mark(ctx, 'M-9 -57 Q0 -55 10 -58', BRASS, 1.04);
    }
    ctx.restore();
  }

  G.v02 = { ROLES, HAIR_STYLES, BEARD_STYLES, GEAR: Object.keys(GEAR), FACE_SHAPES: Object.keys(HEADS), EXPRESSIONS: Object.keys(MOUTHS), EYES, NOSES, LIPS, design, head, keptHead, headKey, headCache, HEAD_BOX: BOX, scalpFit, pigment, coatCut, costume, gearOf, ringOf, gearColor };
})(typeof window !== 'undefined' ? window : globalThis);
