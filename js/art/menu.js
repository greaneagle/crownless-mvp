/* Crownless main menu background (P16-08, D-P16i): a rider above a walled town at the end of the day.
 * Drawn once in code with the art kit's own pieces and kept; only the banners, the smoke and the gulls
 * move after that (nothing with Reduced effects), so a frame costs one picture and the time is left for
 * loading. The left third stays quiet: the menu stands there. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const [W, H] = [960, 540];

  /** A line of hills: its height at x, from a few slow waves. */
  const ridge = (base, waves) => (x) => base + waves.reduce((y, [len, high, at]) => y + Math.sin((x / len + at) * Math.PI * 2) * high, 0);
  const FAR = ridge(282, [[420, 13, 0.1], [170, 5, 0.4]]);
  const MID = ridge(322, [[620, 15, 0.62], [230, 5, 0.2]]);
  const NEAR = ridge(392, [[840, 20, 0.36], [300, 5, 0.7]]);
  const FRONT = ridge(487, [[1100, 26, 0.78], [260, 4, 0.1]]);
  const TOWN = { x: 700, y: 336 };
  const FLAGS = [[TOWN.x - 74, TOWN.y - 67, 0.95], [TOWN.x + 74, TOWN.y - 67, 0.95], [TOWN.x + 6, TOWN.y - 124, 1.25]];
  const SMOKE = [[TOWN.x - 37, TOWN.y - 56], [TOWN.x + 44, TOWN.y - 52], [466, 341]];

  function land(ctx, line, top, bottom, edge) {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, line(x));
    ctx.lineTo(W, H);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, line(W / 2) - 20, 0, line(W / 2) + 120);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    G.fill(ctx, g);
    if (!edge) return;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, line(x));
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  function cloud(ctx, x, y, s, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const [dx, dy, rx, ry] of [[0, 0, 62, 9], [-26, -7, 30, 10], [14, -10, 34, 13], [44, -3, 26, 8]]) {
      G.ellipse(ctx, x + dx * s, y + dy * s, rx * s, ry * s);
      G.fill(ctx, '#fff0d2');
    }
    ctx.restore();
  }

  function sky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 330);
    for (const [at, c] of [[0, '#4f7088'], [0.45, '#93a99e'], [0.78, '#e3c792'], [1, '#f1d7a0']]) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 360);
    G.glow(ctx, 868, 236, 250, 0.55, '255,232,176');
    G.ellipse(ctx, 868, 236, 24, 24);
    G.fill(ctx, '#fff1c8');
    for (const [x, y, s, a] of [[560, 86, 1.15, 0.34], [818, 124, 0.85, 0.42], [402, 150, 0.7, 0.3], [700, 176, 0.6, 0.36], [190, 74, 0.9, 0.2]]) cloud(ctx, x, y, s, a);
  }

  /** The far mountains: pale, faceted, snow on the highest. */
  function mountains(ctx) {
    for (const [x, w, h, snow] of [[90, 150, 64, 0], [215, 190, 96, 1], [345, 150, 70, 0], [468, 200, 112, 1], [590, 150, 74, 0], [905, 170, 58, 0]]) {
      const y = 300;
      G.poly(ctx, [x - w / 2, y, x - w * 0.16, y - h * 0.7, x, y - h, x + w * 0.2, y - h * 0.58, x + w / 2, y]);
      G.fill(ctx, '#8f9f9c');
      G.poly(ctx, [x, y - h, x + w * 0.2, y - h * 0.58, x + w / 2, y, x + w * 0.05, y, x + w * 0.07, y - h * 0.45]);
      G.fill(ctx, '#7b8d8f');
      if (snow) {
        G.poly(ctx, [x - w * 0.09, y - h * 0.82, x, y - h, x + w * 0.1, y - h * 0.79, x + w * 0.03, y - h * 0.74, x - w * 0.02, y - h * 0.8]);
        G.fill(ctx, '#eee5cf');
      }
    }
  }

  /** The river from the hills to the lower edge, and the road from the gate to the rider's hill. */
  function river(ctx) {
    for (const [colour, w] of [['#b9ad7c', 1.22], ['#7fa9b0', 1], ['#a9c8c6', 0.36]]) {
      ctx.beginPath();
      ctx.moveTo(566 - 5 * w, 322);
      ctx.bezierCurveTo(530 - 8 * w, 352, 640 - 14 * w, 372, 590 - 22 * w, 404);
      ctx.bezierCurveTo(545 - 30 * w, 434, 420 - 34 * w, 440, 380 - 52 * w, H);
      ctx.lineTo(380 + 52 * w, H);
      ctx.bezierCurveTo(440 + 34 * w, 452, 585 + 30 * w, 440, 612 + 22 * w, 404);
      ctx.bezierCurveTo(660 + 14 * w, 372, 548 + 8 * w, 350, 572 + 5 * w, 322);
      ctx.closePath();
      G.fill(ctx, colour);
    }
  }
  function road(ctx) {
    for (const [colour, w] of [['#8d7a4d', 1.2], ['#d3b981', 1]]) {
      ctx.beginPath();
      ctx.moveTo(TOWN.x - 7 * w, TOWN.y);
      ctx.bezierCurveTo(690 - 9 * w, 366, 770 - 12 * w, 380, 768 - 15 * w, 412);
      ctx.bezierCurveTo(766 - 20 * w, 440, 700 - 22 * w, 452, 700 - 28 * w, H);
      ctx.lineTo(700 + 28 * w, H);
      ctx.bezierCurveTo(712 + 22 * w, 456, 786 + 20 * w, 444, 786 + 15 * w, 412);
      ctx.bezierCurveTo(786 + 12 * w, 376, 704 + 9 * w, 362, TOWN.x + 7 * w, TOWN.y);
      ctx.closePath();
      G.fill(ctx, colour);
    }
  }

  const house = (x, y, s, o) => ({ x, y, s, w: 56, h: 24, d: 24, wall: 'plaster', roof: 'terracotta', form: 'gable', chimney: 0.5, windows: 2, ...o });
  function houses(ctx, list) {
    for (const { x, y, s, ...spec } of list) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      G.building(ctx, { ...spec, x: 0, y: 0 }, 0, 0);
      ctx.restore();
    }
  }

  function town(ctx) {
    const { x, y } = TOWN;
    // The keep on its rock, the roofs inside the wall, then the wall and its gate.
    G.poly(ctx, [x - 52, y - 20, x - 34, y - 48, x + 6, y - 58, x + 44, y - 46, x + 60, y - 20]);
    G.fill(ctx, '#7f8a63');
    G.tower(ctx, x - 14, y - 46, 0.72, 48, 13, 'slate');
    G.tower(ctx, x + 27, y - 46, 0.72, 44, 13, 'slate');
    G.tower(ctx, x + 6, y - 50, 1, 66, 13, 'slate', 'flat');
    houses(ctx, [
      house(x - 50, y - 26, 0.5, { roof: 'slate' }),
      house(x + 56, y - 26, 0.5, { roof: 'thatch', wall: 'timber' }),
      house(x - 34, y - 15, 0.56, { form: 'end' }),
      house(x + 40, y - 15, 0.56, { wall: 'whitewash' }),
      house(x + 3, y - 14, 0.6, { roof: 'terracotta', wall: 'stone' }),
    ]);
    G.cityWall(ctx, x - 74, y, x + 74, 0.72, 24);
    G.tower(ctx, x - 74, y, 0.72, 48, 14, 'slate');
    G.tower(ctx, x + 74, y, 0.72, 48, 14, 'slate');
    G.tower(ctx, x - 15, y + 1, 0.6, 50, 12, 'slate', 'flat');
    G.tower(ctx, x + 15, y + 1, 0.6, 50, 12, 'slate', 'flat');
    G.rrect(ctx, x - 7, y - 16, 14, 17, 6);
    G.fillLine(ctx, '#4b382b', 1);
  }

  /** Trees along a line, small and close together: [x, dy, size, kind]. */
  function trees(ctx, line, list) {
    for (const [i, [x, dy, s, kind]] of list.entries()) G.tree(ctx, x, line(x) + dy, s, i + 3, kind || 'broad');
  }
  const spread = (from, to, n, dy, s, kind) => Array.from({ length: n }, (_, i) => {
    const h = G.hash(i * 7 + from, n + to);
    return [from + ((to - from) * (i + h * 0.6)) / n, dy + h * 8, s * (0.85 + h * 0.3), kind];
  });

  function rider(ctx) {
    const [x, y] = [806, FRONT(806) + 14];
    G.shadow(ctx, x, y + 2, 44, 8, 20);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-2.05, 2.05); // looking back over the valley, to the left
    const L = G.fig.heroLook();
    const pose = { face: 'right', hface: 'right', t: 0, walk: 0, move: 0, scale: 1 };
    G.fig.horse(ctx, 0, 0, { coat: '#7a4c31', mane: '#33241c', cloth: 'player' }, pose, () => G.fig.figure(ctx, 0, 0, L, { ...pose, mounted: true, role: 'hero' }));
    ctx.restore();
  }

  function scene(ctx) {
    sky(ctx);
    mountains(ctx);
    land(ctx, FAR, '#93a47b', '#7f9468');
    trees(ctx, FAR, [...spread(0, 330, 24, 5, 0.22, 'pine'), ...spread(820, 960, 11, 6, 0.22, 'pine')]);
    land(ctx, MID, '#8aa063', '#73904f', '#5f744066');
    trees(ctx, MID, [...spread(30, 300, 15, 12, 0.4, 'pine'), ...spread(850, 960, 6, 16, 0.42)]);
    river(ctx);
    road(ctx);
    town(ctx);
    houses(ctx, [house(448, 356, 0.62, { roof: 'thatch' }), house(488, 364, 0.66, { roof: 'thatch', wall: 'timber', form: 'end' }), house(520, 354, 0.58, { roof: 'shingle' })]);
    trees(ctx, () => 0, [[420, 362, 0.5], [548, 360, 0.44], [604, 350, 0.4], [826, 356, 0.52], [848, 366, 0.6]]);
    ctx.save();
    ctx.beginPath(); // the near hills, open where the river and the road come through
    ctx.moveTo(0, H);
    for (let x = 0; x <= 400; x += 6) ctx.lineTo(x, NEAR(x) + Math.max(0, x - 250) ** 2 / 140);
    ctx.lineTo(400, H);
    ctx.closePath();
    G.fill(ctx, '#6d8a49');
    ctx.beginPath();
    ctx.moveTo(W, H);
    for (let x = W; x >= 800; x -= 6) ctx.lineTo(x, NEAR(x) + Math.max(0, 900 - x) ** 2 / 105);
    ctx.lineTo(800, H);
    ctx.closePath();
    G.fill(ctx, '#6d8a49');
    ctx.restore();
    trees(ctx, NEAR, [[18, 16, 0.95], [66, 20, 0.85, 'pine'], [116, 14, 0.9], [168, 22, 0.8, 'pine'], [214, 18, 0.72], [944, 16, 0.95], [908, 26, 0.75, 'pine']]);
    land(ctx, FRONT, '#5f7f41', '#3f5a31', '#3b4f2b88');
    for (let i = 0; i < 46; i++) {
      const x = G.hash(i, 31) * W;
      G.tuft(ctx, x, FRONT(x) + 8 + G.hash(i, 77) * 46, 0.8 + G.hash(i, 5) * 0.5, i % 3 ? '#7f9a50' : '#4c6b34');
    }
    for (const [x, dy, s, n] of [[470, 26, 1, 2], [606, 34, 0.7, 5], [914, 22, 1.2, 8]]) G.rock(ctx, x, FRONT(x) + dy, s, n);
    rider(ctx);
    // The quiet side, where the menu stands, and a soft edge all round.
    const left = ctx.createLinearGradient(0, 0, 520, 0);
    left.addColorStop(0, 'rgba(14,20,32,0.86)');
    left.addColorStop(0.55, 'rgba(14,20,32,0.62)');
    left.addColorStop(1, 'rgba(14,20,32,0)');
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, 520, H);
    const low = ctx.createLinearGradient(0, 430, 0, H);
    low.addColorStop(0, 'rgba(14,20,32,0)');
    low.addColorStop(1, 'rgba(14,20,32,0.42)');
    ctx.fillStyle = low;
    ctx.fillRect(0, 430, W, H - 430);
  }

  /** What moves: the town's banners, smoke from three chimneys, a few gulls over the river. */
  function life(ctx, t, still) {
    for (const [x, y, s] of FLAGS) G.banner(ctx, x, y, s, 'valedorn', still ? 0 : t * 0.7 + x, 24);
    if (still) return;
    SMOKE.forEach(([x, y], n) => {
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.11 + i / 4 + n * 0.13) % 1;
        G.ellipse(ctx, x + k * 16 + Math.sin(k * 6 + n) * 2, y - k * 34, 1.6 + k * 4.4, 1.4 + k * 3.4);
        ctx.fillStyle = `rgba(240,232,214,${(0.34 * (1 - k)).toFixed(3)})`;
        ctx.fill();
      }
    });
    ctx.strokeStyle = 'rgba(66,60,56,0.7)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 3; i++) {
      const x = 500 + ((t * 7 + i * 150) % 480);
      const y = 206 + i * 17 + Math.sin(t * 0.5 + i * 2) * 7;
      const wing = 2.4 + Math.sin(t * 5 + i * 2) * 1.8;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - wing);
      ctx.quadraticCurveTo(x - 2, y - 1.5, x, y);
      ctx.quadraticCurveTo(x + 2, y - 1.5, x + 6, y - wing);
      ctx.stroke();
    }
  }

  /** The whole background on a 960×540 canvas at `k` real pixels a unit; `still` stops what moves. */
  function draw(ctx, k, t, still) {
    const img = G.cached('menu', k, W, H, 0, 0, scene, 2, 'menu');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, W, H);
    life(ctx, t, still);
    ctx.imageSmoothingEnabled = false;
  }

  G.menu = { draw };
})(typeof window !== 'undefined' ? window : globalThis);
