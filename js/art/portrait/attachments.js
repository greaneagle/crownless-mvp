/* P14-FIXES: five-point accessory fitting shared by portrait and sprite rendering. */
(function (root) {
  'use strict';
  const G = root.Crownless.gfx;
  const canvas = (w, h) => Object.assign(root.document.createElement('canvas'), { width: w, height: h });

  function triangle(ctx, source, a, b, c, A, B, C, overlap, sourceTile = false) {
    const dx = b[0] - a[0],
      dy = c[1] - a[1];
    if (!dx || !dy) return;
    const d = (B[0] - A[0]) / dx,
      e = (B[1] - A[1]) / dx;
    const f = (C[0] - A[0] - (c[0] - a[0]) * d) / dy;
    const g = (C[1] - A[1] - (c[0] - a[0]) * e) / dy;
    ctx.save();
    const cx = (A[0] + B[0] + C[0]) / 3,
      cy = (A[1] + B[1] + C[1]) / 3;
    ctx.beginPath();
    for (const [i, p] of [A, B, C].entries()) {
      // Neighboring clips need to cover each other's antialiasing at menu scale.
      const k = overlap / Math.max(1, Math.hypot(p[0] - cx, p[1] - cy));
      const x = p[0] + (p[0] - cx) * k,
        y = p[1] + (p[1] - cy) * k;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.clip();
    ctx.transform(d, e, f, g, A[0] - a[0] * d - a[1] * f, A[1] - a[0] * e - a[1] * g);
    if (sourceTile) {
      const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 8));
      const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 8));
      const right = Math.min(source.width, Math.ceil(Math.max(a[0], b[0], c[0]) + 8));
      const bottom = Math.min(source.height, Math.ceil(Math.max(a[1], b[1], c[1]) + 8));
      ctx.drawImage(source, left, top, right - left, bottom - top, left, top, right - left, bottom - top);
    } else ctx.drawImage(source, 0, 0);
    ctx.restore();
  }

  // Cheek roots, lip corners, and where the beard crosses the chin. Long
  // styles intentionally extend below the chin marker.
  const beardAnchors = {
    short: [
      [178, 516],
      [533, 516],
      [274, 645],
      [436, 645],
      [355, 779],
    ],
    full: [
      [193, 512],
      [518, 512],
      [265, 646],
      [447, 646],
      [355, 783],
    ],
    forked: [
      [176, 512],
      [534, 512],
      [268, 646],
      [443, 646],
      [355, 778],
    ],
    goatee: [
      [182, 516],
      [529, 516],
      [278, 645],
      [432, 645],
      [355, 776],
    ],
    moustache: [
      [182, 516],
      [529, 516],
      [265, 646],
      [445, 646],
      [355, 780],
    ],
    stubble: [
      [183, 525],
      [529, 525],
      [273, 644],
      [437, 644],
      [355, 780],
    ],
  };
  // A thin-plate spline moves the five anchors exactly and interpolates
  // smoothly between them. Solve for deltas in normalized portrait units.
  function attachmentWarp(from, to) {
    const normalize = ([x, y]) => [(x - 355) / 350, (y - 650) / 350];
    const points = from.map(normalize);
    const basis = (a, b) => {
      const squared = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      return squared > 0 ? squared * Math.log(squared) : 0;
    };
    const n = points.length,
      size = n + 3;
    const matrix = points.map((point, i) => [...points.map((other) => basis(point, other)), 1, ...point, (to[i][0] - from[i][0]) / 350, (to[i][1] - from[i][1]) / 350]);
    matrix.push([...points.map(() => 1), 0, 0, 0, 0, 0], [...points.map(([x]) => x), 0, 0, 0, 0, 0], [...points.map(([, y]) => y), 0, 0, 0, 0, 0]);
    for (let i = 0; i < size; i++) {
      let pivot = i;
      for (let j = i + 1; j < size; j++) if (Math.abs(matrix[j][i]) > Math.abs(matrix[pivot][i])) pivot = j;
      if (Math.abs(matrix[pivot][i]) < 1e-10) return (x, y) => [x, y];
      [matrix[i], matrix[pivot]] = [matrix[pivot], matrix[i]];
      const row = matrix[i],
        divisor = row[i];
      for (let k = i; k < size + 2; k++) row[k] /= divisor;
      for (let j = 0; j < size; j++) {
        if (j === i) continue;
        const weight = matrix[j][i];
        for (let k = i; k < size + 2; k++) matrix[j][k] -= weight * row[k];
      }
    }
    return (x, y) => {
      const p = normalize([x, y]);
      let dx = matrix[n][size] + p[0] * matrix[n + 1][size] + p[1] * matrix[n + 2][size];
      let dy = matrix[n][size + 1] + p[0] * matrix[n + 1][size + 1] + p[1] * matrix[n + 2][size + 1];
      for (let i = 0; i < n; i++) {
        const weight = basis(p, points[i]);
        dx += weight * matrix[i][size];
        dy += weight * matrix[i][size + 1];
      }
      return [x + dx * 350, y + dy * 350];
    };
  }

  function drawAttachmentMesh(ctx, source, from, transform, columns, rows, padding = 0, resolution = 1) {
    // Include the actual anchor coordinates as vertices in the draw mesh.
    const axis = (values, index) => [...new Set([...values, ...from.map((point) => point[index])])].sort((a, b) => a - b);
    const xs = axis(columns, 0),
      ys = axis(rows, 1);
    const mesh = ys.map((y) => xs.map((x) => ({ src: [(x + padding) * resolution, (y + padding) * resolution], dst: transform(x, y) })));
    for (let r = 1; r < mesh.length; r++)
      for (let c = 1; c < xs.length; c++) {
        const a = mesh[r - 1][c - 1],
          b = mesh[r - 1][c],
          d = mesh[r][c - 1],
          e = mesh[r][c];
        triangle(ctx, source, a.src, b.src, d.src, a.dst, b.dst, d.dst, 2.1, true);
        triangle(ctx, source, d.src, e.src, b.src, d.dst, e.dst, b.dst, 2.1, true);
      }
  }

  function spriteBeardAnchors(style, side, mouth) {
    const from = side
      ? [
          [-10.2, -79],
          [8.25, mouth],
          [4.5, -65.8],
        ]
      : beardAnchors[style].map(([x, y]) => [(x - 354) * 0.056, mouth + (y - 644) * 0.048]);
    return from;
  }

  function bakeSpriteAttachment(from, to, paint) {
    const x = -19,
      y = -84,
      width = 38,
      height = 33,
      resolution = 6;
    const source = canvas(width * resolution, height * resolution);
    const ink = source.getContext('2d');
    ink.scale(resolution, resolution);
    ink.translate(-x, -y);
    paint(ink);
    const image = canvas(source.width, source.height);
    const ctx = image.getContext('2d');
    const pixel = ([u, v]) => [(u - x) * resolution, (v - y) * resolution];
    const rest = from.map(pixel);
    const fit = attachmentWarp(rest, to.map(pixel));
    drawAttachmentMesh(ctx, source, rest, fit, [0, 70, 114, 159, 228], [0, 38, 72, 108, 148, 198]);
    return { image, x, y, width, height };
  }

  // Temple ends, upper sides, and the structural top (excluding buns and plumes).
  const hairSeating = {
    short: [137, 574, 376, 215, 121],
    crop: [153, 553, 371, 235, 116],
    'side-part': [139, 564, 382, 228, 109],
    fringe: [144, 565, 389, 231, 118],
    receding: [146, 569, 389, 232, 125],
    long: [159, 559, 371, 225, 103],
    bun: [146, 563, 374, 223, 122],
    braid: [151, 559, 375, 221, 113],
    tied: [149, 560, 376, 224, 112],
    'braided-crown': [148, 561, 397, 236, 104],
    'court-curls': [142, 567, 386, 224, 91],
    'half-up': [147, 565, 384, 234, 103],
    waves: [147, 565, 385, 230, 110],
    'double-braid': [151, 561, 374, 221, 111],
    bob: [151, 551, 371, 225, 103],
    'over-shoulder': [149, 560, 376, 224, 112],
    'low-knot': [149, 560, 376, 224, 112],
    'wrapped-braid': [149, 560, 376, 224, 112],
  };
  const coverSeating = {
    cap: [153, 558, 366, 244, 116],
    brim: [139, 572, 291, 190, 103],
    furhat: [146, 569, 344, 231, 119],
    hood: [154, 557, 360, 232, 135],
    coif: [159, 553, 379, 236, 120],
    kerchief: [156, 554, 376, 239, 124],
    kettle: [144, 569, 292, 185, 104],
    nasal: [154, 557, 325, 213, 94],
    spangen: [152, 558, 340, 219, 107],
    sallet: [149, 563, 345, 222, 102],
    plumed: [155, 556, 330, 215, 102],
    crest: [155, 556, 333, 215, 105],
    great: [146, 566, 335, 208, 109],
    bascinet: [151, 561, 349, 222, 101],
    crown: [154, 558, 301, 230, 163],
    circlet: [154, 558, 301, 230, 163],
    'veil-circlet': [157, 557, 375, 236, 117],
  };
  const scalpTemplate = [
    [355, 97],
    [153, 235],
    [555, 235],
    [133, 380],
    [577, 380],
  ];
  const paintedScalps = {
    man: [153, 555, 133, 577],
    roundMan: [158, 550, 131, 579],
    taperedMan: [151, 555, 140, 569],
    squareMan: [155, 555, 132, 577],
    longMan: [167, 547, 148, 563],
    woman: [146, 566, 127, 583],
    elder: [139, 571, 120, 589],
    scout: [154, 555, 136, 572],
    veteran: [158, 553, 130, 578],
  };

  function headAttachment(seating, scalp, fitted) {
    const [left, right, seat, shoulder, top] = seating;
    const from = [
      [355, top],
      [left + 34, shoulder],
      [right - 34, shoulder],
      [left, seat],
      [right, seat],
    ];
    const to = from.map(([x, y], i) => [x + scalp[i][0] - scalpTemplate[i][0], y + scalp[i][1] - scalpTemplate[i][1]]);
    const moved = from.some(([x, y], i) => Math.hypot(x - to[i][0], y - to[i][1]) > 0.1);
    return { from, to, transform: fitted && moved ? attachmentWarp(from, to) : null };
  }

  G.attachments = {
    triangle,
    attachmentWarp,
    drawAttachmentMesh,
    beardAnchors,
    spriteBeardAnchors,
    bakeSpriteAttachment,
    scalpTemplate,
    paintedScalps,
    hairSeating,
    coverSeating,
    headAttachment,
  };
})(typeof window !== 'undefined' ? window : globalThis);
