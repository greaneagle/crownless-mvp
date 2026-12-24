/* Crownless strategic landscape — owner-approved World Map Graphics Lab (v7).
 * All artwork is drawn from code. The land generator is the approved demo's deterministic art,
 * in its original 2x world-pixel coordinate space. It reads the live world package and settlement
 * table; lanes, plots, bridges, trees, ships and relief are illustration only. They are never
 * written to content or a campaign and never take part in terrain, travel, sight or contact rules.
 */
(function (root) {
  'use strict';
  const CL = root.Crownless,
    G = CL.gfx;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t,
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function rng(s) {
    return () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(x, y) {
    let v = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return lerp(lerp(hash(a, b), hash(a + 1, b), u), lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v);
  }
  function ellipse(c, x, y, rx, ry, col) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  function poly(c, p, col, stroke, width = 1) {
    c.beginPath();
    p.forEach(([x, y], i) => {
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.closePath();
    c.fillStyle = col;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function stroke(c, p, col, w = 1) {
    c.beginPath();
    p.forEach(([x, y], i) => {
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }
  function curve(c, p) {
    c.beginPath();
    c.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i],
        b = p[i + 1];
      c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    c.lineTo(...p.at(-1));
  }
  const realmColors = {
    valedorn: '#667b9a',
    aurelian: '#aa674a',
    hrothmark: '#576f71',
    vessaro: '#b77b49',
    merrow: '#578e83',
    ostrand: '#6f788c',
    saltreach: '#9a8b55',
    gullhaven: '#798b93',
  };
  function tree(c, t, high) {
    const { x, y, r, h, v, pine } = t;
    const greens = ['#627d49', '#71834b', '#4f713d', '#7d8b4e'],
      light = ['#91a06a', '#a0aa70', '#75915c', '#a1a46c'];
    ellipse(c, x + r * 0.55, y + 0.5, r * 1.1, r * 0.48, '#273b2f48');
    if (!high) {
      if (pine) {
        poly(
          c,
          [
            [x - r, y - h * 0.28],
            [x, y - h],
            [x + r, y - h * 0.28],
          ],
          greens[v],
        );
      } else {
        ellipse(c, x, y - h * 0.57, r, r * 0.79, greens[v]);
        ellipse(c, x - r * 0.25, y - h * 0.68, r * 0.59, r * 0.5, light[v]);
      }
      return;
    }
    stroke(
      c,
      [
        [x, y],
        [x - 0.2, y - h * 0.57],
      ],
      '#5d4935',
      0.48,
    );
    if (pine) {
      for (let i = 0; i < 3; i++) {
        const dy = y - h * 0.25 - i * h * 0.23,
          s = r * (1 - i * 0.22);
        poly(
          c,
          [
            [x - s, dy],
            [x - r * 0.07, dy - h * 0.55],
            [x + s, dy],
          ],
          greens[v],
        );
        poly(
          c,
          [
            [x - r * 0.07, dy - h * 0.55],
            [x + s, dy],
            [x + 0.12, dy - 0.1],
          ],
          '#354f386e',
        );
      }
    } else {
      ellipse(c, x, y - h * 0.62, r, r * 0.88, '#405c3d');
      ellipse(c, x - r * 0.13, y - h * 0.69, r * 0.84, r * 0.73, greens[v]);
      ellipse(c, x - r * 0.31, y - h * 0.85, r * 0.49, r * 0.39, light[v]);
      if (r > 2.2) ellipse(c, x + r * 0.32, y - h * 0.68, r * 0.43, r * 0.39, greens[(v + 1) % 4]);
    }
  }
  function cottage(c, x, y, s, roof, high = true, tower = false) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipse(c, 5, 7, 23, 10, '#25352e45');
    const h = tower ? 34 : 17,
      w = tower ? 15 : 24,
      d = tower ? 8 : 11;
    poly(
      c,
      [
        [-w / 2, 0],
        [0, d],
        [w / 2, 2],
        [w / 2, 2 - h],
        [0, d - h],
        [-w / 2, -h],
      ],
      '#b8a78a',
      '#514639',
      0.9,
    );
    poly(
      c,
      [
        [0, d],
        [w / 2, 2],
        [w / 2, 2 - h],
        [0, d - h],
      ],
      '#8b7b63',
      '#514639',
      0.7,
    );
    poly(
      c,
      [
        [-w / 2 - 2, -h],
        [0, d - h + 2],
        [5, -h - 12],
        [-8, -h - 18],
        [-w / 2 - 4, -h - 6],
      ],
      roof,
      '#493f37',
      0.9,
    );
    poly(
      c,
      [
        [0, d - h + 2],
        [w / 2 + 2, 2 - h],
        [13, -h - 9],
        [5, -h - 12],
      ],
      '#65534a',
      '#493f37',
      0.7,
    );
    if (high) {
      for (let i = 0; i < 3; i++)
        stroke(
          c,
          [
            [-w / 2 + 1, -h + 4 + i * 4],
            [-3, -h + 7 + i * 4],
          ],
          '#796d5b66',
          0.8,
        );
      stroke(
        c,
        [
          [-8, -h + 1],
          [-8, 2],
        ],
        '#64513c',
        1.7,
      );
      stroke(
        c,
        [
          [-11, -h + 3],
          [-1, d - h + 3],
        ],
        '#64513c',
        1.6,
      );
      if (!tower)
        poly(
          c,
          [
            [-3, 1],
            [-3, -7],
            [2, -5],
            [2, 4],
          ],
          '#4b3b2c',
        );
      ellipse(c, -7, -h + 6, 2.2, 2.8, '#473f33');
      ellipse(c, 7, -h + 9, 1.8, 2.5, '#4d4438');
      for (let i = 0; i < 3; i++)
        stroke(
          c,
          [
            [-8 + i * 3, -h - 13 + i],
            [-3 + i * 3, -h - 7 + i],
          ],
          '#d2b69a66',
          0.8,
        );
    }
    c.restore();
  }
  function castle(c, x, y, s, side, high) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipse(c, 8, 7, 55, 26, '#2d3e2e4d');
    const col = realmColor(side);
    poly(
      c,
      [
        [-42, -2],
        [0, 20],
        [45, 2],
        [13, -21],
        [-12, -35],
      ],
      '#9e9876',
      '#5b584a',
      1,
    );
    for (const k of [
      [-25, -18],
      [-5, -25],
      [17, -15],
      [-9, -5],
      [23, 1],
    ])
      cottage(c, k[0], k[1], 0.78, col, high, k[1] < -20);
    poly(
      c,
      [
        [-42, -4],
        [0, 17],
        [0, 2],
        [-42, -19],
      ],
      '#b0a387',
      '#685e49',
      0.8,
    );
    poly(
      c,
      [
        [0, 17],
        [45, -4],
        [45, -20],
        [0, 2],
      ],
      '#8d806b',
      '#685e49',
      0.8,
    );
    for (let i = 0; i < 7; i++) {
      const x = -40 + i * 6,
        y = -19 + i * 3;
      poly(
        c,
        [
          [x, y],
          [x + 4, y + 2],
          [x + 4, y - 3],
          [x, y - 5],
        ],
        '#b8ac92',
        '#6e6451',
        0.5,
      );
      const q = 2 + i * 6,
        yy = 2 - i * 3;
      poly(
        c,
        [
          [q, yy],
          [q + 4, yy - 2],
          [q + 4, yy - 6],
          [q, yy - 4],
        ],
        '#ac9e84',
        '#6e6451',
        0.5,
      );
    }
    for (const [a, b] of [
      [-40, -4],
      [0, 17],
      [44, -4],
    ]) {
      ellipse(c, a + 1, b, 8, 5, '#726952');
      poly(
        c,
        [
          [a - 7, b],
          [a, b + 5],
          [a + 7, b],
          [a + 7, b - 24],
          [a - 7, b - 24],
        ],
        '#b0a58e',
        '#645d4e',
        0.9,
      );
      poly(
        c,
        [
          [a, b + 5],
          [a + 7, b],
          [a + 7, b - 24],
          [a, b - 19],
        ],
        '#817661',
      );
      poly(
        c,
        [
          [a - 10, b - 24],
          [a, b - 40],
          [a + 10, b - 24],
          [a, b - 19],
        ],
        col,
        '#4e4b43',
        0.8,
      );
      if (high) {
        stroke(
          c,
          [
            [a - 6, b - 10],
            [a, b - 6],
          ],
          '#89806a',
          0.9,
        );
        stroke(
          c,
          [
            [a, b - 12],
            [a, b - 19],
          ],
          '#534c3e',
          1.4,
        );
      }
    }
    poly(
      c,
      [
        [-4, 15],
        [-4, 5],
        [0, 1],
        [4, 4],
        [4, 15],
      ],
      '#514838',
    );
    if (high) {
      stroke(
        c,
        [
          [-42, -9],
          [0, 12],
          [44, -9],
        ],
        '#776f5c',
        1,
      );
      stroke(
        c,
        [
          [-42, -14],
          [0, 7],
          [44, -14],
        ],
        '#d0c3a2',
        1,
      );
    }
    c.restore();
  }
  function flag(c, x, y, side, t) {
    stroke(
      c,
      [
        [x, y + 14],
        [x, y - 9],
      ],
      '#493b2b',
      1.4,
    );
    const f = Math.sin(t * 3 + x) * 1.5;
    poly(
      c,
      [
        [x, y - 9],
        [x + 12, y - 7 + f],
        [x + 10, y + 1],
        [x, y - 1],
      ],
      realmColor(side),
      '#d5ca9e',
      0.7,
    );
    stroke(
      c,
      [
        [x + 2, y - 6],
        [x + 8, y - 5 + f],
      ],
      '#e4cf97',
      1,
    );
  }
  function settlement(c, t, high, now, details = true) {
    const s = t.type === 'town' ? 1.25 : t.type === 'fort' ? 0.95 : 0.85;
    c.save();
    c.translate(t.x, t.y);
    c.scale(s, s);
    const col = realmColor(t.faction);
    if (t.type === 'village') {
      for (const [a, b, k] of [
        [-19, -7, 0.76],
        [8, -13, 0.68],
        [15, 5, 0.9],
        [-7, 12, 0.69],
      ])
        cottage(c, a, b, k, col, high);
      if (high) {
        stroke(
          c,
          [
            [-33, 8],
            [-22, 15],
            [-4, 23],
          ],
          '#6b5537',
          1.5,
        );
        for (let i = 0; i < 4; i++)
          stroke(
            c,
            [
              [-33 + i * 7, 8 + i * 3],
              [-33 + i * 7, 3 + i * 3],
            ],
            '#6b5537',
            1.2,
          );
      }
    } else {
      if (t.type === 'town') {
        for (const [x, y, k] of [
          [-48, 20, 0.75],
          [44, 16, 0.7],
          [-34, -43, 0.65],
          [36, -40, 0.76],
          [8, 37, 0.8],
        ])
          cottage(c, x, y, k, col, high);
        if (t.faction === 'hrothmark' || t.faction === 'ostrand') cottage(c, 0, -42, 1.05, col, high, true);
      }
      castle(c, 0, 0, t.type === 'town' ? 1.17 : 0.95, t.side, high);
    }
    if (details) flag(c, t.type === 'village' ? 27 : 40, t.type === 'village' ? -15 : -34, t.side, now);
    if (details && high && t.type === 'town') {
      for (let i = 0; i < 3; i++) {
        const a = (now * 4 + i * 7) % 21;
        ellipse(c, -14 + a * 0.4, -32 - a, 3 + a * 0.13, 3 + a * 0.1, `rgba(226,224,202,${0.22 - a * 0.008})`);
      }
    }
    c.restore();
  }
  function wagon(c, x, y) {
    c.save();
    c.translate(x, y);
    ellipse(c, 1, 7, 30, 9, '#35442d64');
    for (const q of [-14, 12]) {
      ellipse(c, q, 5, 7, 7, '#4c3b2c');
      ellipse(c, q, 5, 4.8, 4.8, '#b19b6d');
      stroke(
        c,
        [
          [q - 4, 5],
          [q + 4, 5],
        ],
        '#6b5236',
        1,
      );
      stroke(
        c,
        [
          [q, 1],
          [q, 9],
        ],
        '#6b5236',
        1,
      );
    }
    poly(
      c,
      [
        [-22, -14],
        [20, -14],
        [17, 0],
        [-18, 0],
      ],
      '#937044',
      '#5b412b',
      1.4,
    );
    ellipse(c, -3, -14, 21, 13, '#c9bd97');
    poly(
      c,
      [
        [-22, -15],
        [-3, -26],
        [18, -15],
        [18, -6],
        [-22, -6],
      ],
      '#c6b791',
      '#766957',
      1,
    );
    stroke(
      c,
      [
        [-3, -24],
        [-3, -6],
      ],
      '#948365',
      1.4,
    );
    c.restore();
  }
  function createLandscape(realm, settlements, view) {
    const SX = view.sx * 2,
      SY = view.sy * 2,
      LAND_W = (realm.bounds?.w || 100) * SX,
      LAND_H = (realm.bounds?.h || 100) * SY,
      MW = LAND_W + Math.max(112, view.x0 * 2),
      MH = LAND_H + Math.max(96, view.y0 * 2),
      coast = realm.coast || [];
    const project = ([x, y]) => [x * SX, y * SY],
      asPoint = (p) => ({ x: p.mapX * SX, y: p.mapY * SY });
    const towns = Object.values(settlements)
      .filter((t) => !realm.factions || realm.factions.includes(t.ownerFaction))
      .map((t) => ({ ...t, ...asPoint(t), faction: t.ownerFaction, side: t.ownerFaction }));
    const townById = Object.fromEntries(towns.map((t) => [t.id, t]));
    const roads = (realm.roads || []).map((r) =>
      r
        .map((id) => townById[id])
        .filter(Boolean)
        .map((t) => [t.x, t.y]),
    );
    const forests = (realm.forests || []).map((p) => p.map(project));
    const visualForests = forests.map((p, f) =>
      p.flatMap((a, i) => {
        const b = p[(i + 1) % p.length],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          d = Math.hypot(dx, dy),
          n = Math.max(1, Math.ceil(d / 15));
        return Array.from({ length: n }, (_, k) => {
          const t = k / n,
            j = k === 0 ? 0 : (hash(i * 77 + k, f * 17) - 0.5) * 22;
          return [a[0] + dx * t - (dy / (d || 1)) * j, a[1] + dy * t + (dx / (d || 1)) * j];
        });
      }),
    );
    const areas = (realm.areas || []).map((a) => ({ ...a, poly: a.poly.map(project) }));
    const waters = [
      ...(realm.river?.length > 1 ? [{ line: realm.river.map(project), width: 23, crossings: [] }] : []),
      ...(realm.waters || []).map((w) => ({
        ...w,
        line: w.line.map(project),
        width: w.width * SX,
        crossings: (w.crossings || []).map((q) => ({ ...q, x: q.x * SX, y: q.y * SY })),
      })),
    ];
    const sites = Object.values(realm.sites || {}).map((p) => ({ ...p, ...asPoint(p) }));
    function inside(x, y, p) {
      let ok = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [a, b] = p[i],
          [u, v] = p[j];
        if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) ok = !ok;
      }
      return ok;
    }
    function bb(p) {
      return {
        x: Math.min(...p.map((a) => a[0])),
        y: Math.min(...p.map((a) => a[1])),
        r: Math.max(...p.map((a) => a[0])),
        b: Math.max(...p.map((a) => a[1])),
      };
    }
    function distLine(x, y, p) {
      let d = 1e9;
      for (let i = 1; i < p.length; i++) {
        const [a, b] = p[i - 1],
          [u, v] = p[i],
          dx = u - a,
          dy = v - b,
          t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        d = Math.min(d, Math.hypot(x - a - dx * t, y - b - dy * t));
      }
      return d;
    }
    function nearRoad(x, y, limit) {
      return roads.some((p) => distLine(x, y, p) < limit);
    }
    function wet(x, y) {
      return waters.some((w) => distLine(x, y, w.line) < w.width * 0.7);
    }
    function buffer(w, h) {
      const c = root.document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    const baseStep = Math.max(5, MW / 4096, MH / 4096),
      base = buffer(Math.ceil(MW / baseStep), Math.ceil(MH / baseStep)),
      bc = base.getContext('2d');
    const coastY = (x) => (coast.includes('south') ? LAND_H + 12 + 11 * Math.sin(x / 90) + 8 * Math.sin(x / 41) : Infinity);
    const coastX = (y) => (coast.includes('east') ? LAND_W + 12 + 10 * Math.sin(y / 75) + 6 * Math.sin(y / 32) : Infinity);
    function land(x, y) {
      return x < coastX(y) && y < coastY(x);
    }
    function baseColor(x, y) {
      const north = clamp((590 - y) / 500, 0, 1),
        south = clamp((y - 1350) / 600, 0, 1),
        salt = clamp((x - 3300) / 900, 0, 1) * clamp((y - 1340) / 220, 0, 1);
      const n = noise(x / 135, y / 105) * 0.55 + noise(x / 43, y / 38) * 0.25 + noise(x / 13, y / 13) * 0.13 + hash(x | 0, y | 0) * 0.07;
      let g = [101 + n * 41, 128 + n * 32, 71 + n * 25];
      g = g.map((v, i) => lerp(v, [111 + n * 32, 124 + n * 29, 98 + n * 29][i], north * 0.65));
      g = g.map((v, i) => lerp(v, [156 + n * 33, 148 + n * 27, 92 + n * 34][i], south * 0.62 + salt * 0.23));
      for (const f of forests)
        if (inside(x, y, f)) {
          g = g.map((v, i) => lerp(v, [57 + n * 38, 88 + n * 36, 53 + n * 25][i], 0.68));
          break;
        }
      for (const a of areas)
        if (inside(x, y, a.poly)) {
          const pal =
            a.kind === 'mountain'
              ? [127 + n * 36, 132 + n * 31, 115 + n * 31]
              : a.kind === 'marsh'
                ? [89 + n * 37, 119 + n * 33, 94 + n * 30]
                : [114 + n * 37, 131 + n * 24, 79 + n * 28];
          g = g.map((v, i) => lerp(v, pal[i], 0.8));
          break;
        }
      const edge = Math.min(coastX(y) - x, coastY(x) - y);
      if (edge < 0) {
        const a = clamp(-edge / 63, 0, 1);
        return [lerp(103, 46, a) + n * 10, lerp(149, 100, a) + n * 12, lerp(145, 114, a) + n * 14];
      }
      if (edge < 15) g = g.map((v, i) => lerp(v, [204, 185, 132][i], (1 - edge / 15) * 0.85));
      return g;
    }
    const raster = bc.createImageData(base.width, base.height);
    for (let y = 0; y < base.height; y++)
      for (let x = 0; x < base.width; x++) {
        const rgb = baseColor(x * baseStep, y * baseStep),
          i = (y * base.width + x) * 4;
        raster.data[i] = rgb[0];
        raster.data[i + 1] = rgb[1];
        raster.data[i + 2] = rgb[2];
        raster.data[i + 3] = 255;
      }
    bc.putImageData(raster, 0, 0);
    const treeList = [],
      relief = [],
      meadows = [],
      farms = [],
      rocks = [],
      pools = [];
    const rnd = rng(4137);
    function addTree(x, y, random = rnd) {
      const r = 1.35 + random() * 1.7;
      treeList.push({ x, y, r, h: r * (1.9 + random() * 0.8), v: Math.floor(random() * 4), pine: y < 580 || random() < 0.2 });
    }
    for (const f of forests) {
      const b = bb(f),
        count = ((b.r - b.x) * (b.b - b.y)) / 125;
      for (let i = 0; i < count; i++) {
        const x = lerp(b.x, b.r, rnd()),
          y = lerp(b.y, b.b, rnd());
        if (inside(x, y, f) && !nearRoad(x, y, 19) && !wet(x, y) && !towns.some((t) => dist(t, { x, y }) < 65)) addTree(x, y);
      }
    }
    // Forest density comes from many small trees rather than oversized individual symbols.
    const forestRand = rng(9468);
    for (const f of forests) {
      const b = bb(f),
        count = ((b.r - b.x) * (b.b - b.y)) / 34;
      for (let i = 0; i < count; i++) {
        const x = lerp(b.x, b.r, forestRand()),
          y = lerp(b.y, b.b, forestRand());
        if (inside(x, y, f) && !nearRoad(x, y, 12) && !wet(x, y) && !towns.some((t) => dist(t, { x, y }) < 60)) addTree(x, y, forestRand);
      }
    }
    for (let i = 0; i < 2700; i++) {
      const x = rnd() * LAND_W,
        y = rnd() * LAND_H;
      if (
        !wet(x, y) &&
        !nearRoad(x, y, 19) &&
        !areas.some((a) => a.kind === 'mountain' && inside(x, y, a.poly)) &&
        noise(x / 90, y / 90) > 0.66 &&
        !towns.some((t) => dist(t, { x, y }) < 55)
      )
        addTree(x, y);
    }
    for (const a of areas) {
      const b = bb(a.poly),
        amount = ((b.r - b.x) * (b.b - b.y)) / (a.kind === 'mountain' ? 1800 : a.kind === 'hills' ? 3200 : 1800);
      for (let i = 0; i < amount; i++) {
        const x = lerp(b.x, b.r, rnd()),
          y = lerp(b.y, b.b, rnd());
        if (!inside(x, y, a.poly) || nearRoad(x, y, 27) || towns.some((t) => dist(t, { x, y }) < 55)) continue;
        if (a.kind === 'marsh') pools.push({ x, y, w: 10 + rnd() * 27, h: 4 + rnd() * 12 });
        else
          relief.push({
            x,
            y,
            w: 20 + rnd() * 43,
            h: a.kind === 'mountain' ? 30 + rnd() * 54 : 10 + rnd() * 19,
            mountain: a.kind === 'mountain',
            snow: y < 510 && rnd() > 0.27,
          });
      }
    }
    for (const [a, b] of realm.hills || []) {
      const [x, y] = project([a, b]);
      relief.push({ x, y, w: 58, h: 25, mountain: false });
    }
    // Decorative agricultural landscape, connected to the existing road network.
    const farmRand = rng(90821),
      paths = [],
      farmClusters = [],
      groves = [];
    const roadSegments = roads.flatMap((p) => p.slice(1).map((b, i) => ({ a: p[i], b })));
    const segmentPoint = (x, y, a, b) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return [a[0] + t * dx, a[1] + t * dy];
    };
    function nearestRoad(x, y) {
      let best = null,
        d = Infinity;
      for (const { a, b } of roadSegments) {
        const p = segmentPoint(x, y, a, b),
          n = Math.hypot(x - p[0], y - p[1]);
        if (n < d) {
          best = p;
          d = n;
        }
      }
      return { p: best, d };
    }
    const highGround = (x, y) => areas.some((a) => a.kind === 'mountain' && inside(x, y, a.poly));
    const wooded = (x, y) => forests.some((f) => inside(x, y, f));
    function clearTrack(p) {
      for (let i = 1; i < p.length; i++) {
        const [ax, ay] = p[i - 1],
          [bx, by] = p[i],
          d = Math.hypot(bx - ax, by - ay);
        for (let n = 0; n <= Math.ceil(d / 6); n++) {
          const t = n / Math.max(1, Math.ceil(d / 6)),
            x = lerp(ax, bx, t),
            y = lerp(ay, by, t);
          if (!land(x, y) || wet(x, y) || highGround(x, y)) return false;
        }
      }
      return true;
    }
    function curvedTrack(a, b, offset = 0) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1;
      return [
        a,
        [lerp(a[0], b[0], 0.35) - (dy / d) * offset, lerp(a[1], b[1], 0.35) + (dx / d) * offset],
        [lerp(a[0], b[0], 0.72) + (dy / d) * offset * 0.45, lerp(a[1], b[1], 0.72) - (dx / d) * offset * 0.45],
        b,
      ];
    }
    function addTrack(p, kind) {
      if (!clearTrack(p)) return false;
      paths.push({ p, kind });
      return true;
    }
    // Connect off-network villages to a nearby existing road; these affect visuals only.
    for (const t of towns.filter((t) => t.type === 'village')) {
      const n = nearestRoad(t.x, t.y);
      if (n.p && n.d > 24 && n.d < 440) {
        const a = [t.x, t.y],
          p = curvedTrack(a, n.p, Math.min(n.d * 0.15, 22));
        if (!addTrack(p, 'lane')) addTrack(curvedTrack(a, n.p, 0), 'lane');
      }
    }
    const openFarm = (x, y) =>
      x > 25 &&
      y > 25 &&
      x < LAND_W - 25 &&
      y < LAND_H - 25 &&
      !wet(x, y) &&
      !nearRoad(x, y, 15) &&
      !wooded(x, y) &&
      !areas.some((a) => inside(x, y, a.poly)) &&
      !towns.some((t) => dist(t, { x, y }) < (t.type === 'town' ? 80 : 46)) &&
      !sites.some((t) => dist(t, { x, y }) < 35) &&
      !farms.some((t) => dist(t, { x, y }) < 26);
    function addFarm(x, y, connection, faction) {
      if (!openFarm(x, y)) return false;
      const a = Math.atan2(connection[1] - y, connection[0] - x),
        end = [x + Math.cos(a) * 10, y + Math.sin(a) * 10];
      if (!addTrack([connection, end], 'drive')) return false;
      farms.push({
        x,
        y,
        angle: a + (farmRand() - 0.5) * 0.24,
        roof: realmColors[faction] || '#8a6e4a',
        w: 5 + farmRand() * 5,
        h: 3 + farmRand() * 3,
        v: Math.floor(farmRand() * 4),
        side: 1,
        barn: farmRand() < 0.44,
        extra: farmRand() < 0.85,
      });
      return true;
    }
    function branch(a, b, faction) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy);
      if (d < 40) return;
      const p = curvedTrack(a, b, (farmRand() - 0.5) * 12);
      if (!clearTrack(p)) return;
      const start = paths.length,
        baseCount = farms.length;
      paths.push({ p, kind: 'lane' });
      for (let k = 0; k < 4; k++) {
        const t = 0.3 + k * 0.21;
        if (t > 1) continue;
        let cx = lerp(a[0], b[0], t),
          cy = lerp(a[1], b[1], t),
          connection = segmentPoint(cx, cy, p[1], p[2]);
        if (k === 3) connection = p[3];
        for (const side of [-1, 1]) {
          if (farmRand() < 0.16) continue;
          const dd = 13 + farmRand() * 8,
            x = connection[0] - (dy / d) * dd * side,
            y = connection[1] + (dx / d) * dd * side;
          addFarm(x, y, connection, faction);
        }
      }
      if (farms.length === baseCount) paths.splice(start, 1);
      else {
        const group = farms.slice(baseCount);
        farmClusters.push({
          x: group.reduce((n, f) => n + f.x, 0) / group.length,
          y: group.reduce((n, f) => n + f.y, 0) / group.length,
          angle: Math.atan2(dy, dx),
          w: Math.max(20, d * 0.49),
          h: 17 + farmRand() * 8,
        });
      }
    }
    // Small branching village lanes, connected to the main road or village centre.
    for (const t of towns) {
      if (t.type === 'fort') continue;
      const count = t.type === 'town' ? 5 : 3;
      for (let k = 0; k < count; k++) {
        const a = k * 2.39 + farmRand() * 0.6,
          rr = 80 + farmRand() * 40,
          x = t.x + Math.cos(a) * rr,
          y = t.y + Math.sin(a) * rr * 0.74;
        const road = nearestRoad(x, y);
        const start = road.d < 64 && road.p ? road.p : [t.x + Math.cos(a) * 28, t.y + Math.sin(a) * 21];
        branch(start, [x + Math.cos(a) * 25, y + Math.sin(a) * 18], t.faction);
      }
    }
    // Rural hamlets along the trading roads, away from the mapped settlements.
    for (const { a, b } of roadSegments) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy);
      if (d < 140) continue;
      for (let k = 1; k < d / 105; k++) {
        const t = k / (Math.floor(d / 105) + 1),
          x = lerp(a[0], b[0], t),
          y = lerp(a[1], b[1], t);
        if (towns.some((q) => dist(q, { x, y }) < 65) || farmClusters.some((q) => dist(q, { x, y }) < 70) || farmRand() < 0.28) continue;
        const sign = farmRand() < 0.5 ? -1 : 1,
          off = 45 + farmRand() * 42;
        branch([x, y], [x - (dy / d) * off * sign, y + (dx / d) * off * sign]);
      }
    }
    const edgeRand = rng(8783);
    for (const f of visualForests) {
      for (let j = 0; j < f.length; j++) {
        const [x, y] = f[j];
        for (let k = 0; k < 8; k++) {
          const a = edgeRand() * Math.PI * 2,
            r = 3 + edgeRand() * 12,
            px = x + Math.cos(a) * r,
            py = y + Math.sin(a) * r;
          if (!wet(px, py) && !nearRoad(px, py, 12) && !towns.some((t) => dist(t, { x: px, y: py }) < 60)) addTree(px, py, edgeRand);
        }
      }
    }
    // Natural copses, scrub and hedge lines give open country a varied silhouette.
    const groveRand = rng(44959);
    for (let i = 0; i < 430; i++) {
      const x = 40 + groveRand() * (LAND_W - 80),
        y = 40 + groveRand() * (LAND_H - 80),
        rad = 12 + groveRand() * 24;
      if (
        wet(x, y) ||
        wooded(x, y) ||
        highGround(x, y) ||
        nearRoad(x, y, rad + 10) ||
        towns.some((t) => dist(t, { x, y }) < rad + 45) ||
        farms.some((t) => dist(t, { x, y }) < rad + 17) ||
        paths.some((t) => distLine(x, y, t.p) < rad + 4) ||
        noise(x / 165, y / 140) < 0.42
      )
        continue;
      groves.push({ x, y, r: rad });
      for (let k = 0; k < rad * 1.75; k++) {
        const a = groveRand() * Math.PI * 2,
          r = Math.sqrt(groveRand()) * rad;
        addTree(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62, groveRand);
      }
    }
    // Spatially index the rural network to clear trees without a world-wide scan for each tree.
    const GRID = 96,
      landIndex = new Map();
    function insertIndex(item, b, kind) {
      for (let j = Math.floor((b.y - 18) / GRID); j <= Math.floor((b.b + 18) / GRID); j++)
        for (let i = Math.floor((b.x - 18) / GRID); i <= Math.floor((b.r + 18) / GRID); i++) {
          const key = `${i}:${j}`;
          if (!landIndex.has(key)) landIndex.set(key, []);
          landIndex.get(key).push({ item, kind });
        }
    }
    for (const f of farms) insertIndex(f, { x: f.x, y: f.y, r: f.x, b: f.y }, 'farm');
    for (const q of paths) {
      q.bounds = bb(q.p);
      insertIndex(q, q.bounds, 'path');
    }
    for (let i = treeList.length - 1; i >= 0; i--) {
      const t = treeList[i],
        near = landIndex.get(`${Math.floor(t.x / GRID)}:${Math.floor(t.y / GRID)}`) || [];
      if (near.some((o) => (o.kind === 'farm' ? dist(t, o.item) < 13 : distLine(t.x, t.y, o.item.p) < 3.7))) treeList.splice(i, 1);
    }
    // Broad irregular brushwork in the plains, discernible from the world view.
    const landBrush = [],
      brushRand = rng(811);
    for (let y = 8; y < LAND_H; y += 17)
      for (let x = 8; x < LAND_W; x += 22) {
        const px = x + (brushRand() - 0.5) * 18,
          py = y + (brushRand() - 0.5) * 13;
        if (!land(px, py) || wet(px, py) || highGround(px, py)) continue;
        const v = noise(px / 94, py / 69),
          w = 7 + brushRand() * 19,
          h = 2.5 + brushRand() * 7;
        landBrush.push({ x: px, y: py, w, h, v, a: brushRand(), wood: wooded(px, py) });
      }
    for (let i = 0; i < 43000; i++) {
      const x = rnd() * LAND_W,
        y = rnd() * LAND_H;
      if (i < 2800 && !wet(x, y)) rocks.push({ x, y, r: 0.55 + rnd() * 1.6 });
      meadows.push({ x, y, v: rnd(), r: 1 + rnd() * 5 });
    }
    relief.sort((a, b) => a.y - b.y);
    treeList.sort((a, b) => a.y - b.y);
    function mountain(c, p, high) {
      const { x, y, w, h, mountain, snow } = p;
      ellipse(c, x + w * 0.25, y + 3, w * 0.93, h * 0.22, '#32473b36');
      if (!mountain) {
        const g = c.createLinearGradient(x, y - h, x + w * 0.3, y + 8);
        g.addColorStop(0, '#a8a46d');
        g.addColorStop(0.55, '#829151');
        g.addColorStop(1, '#667b4c');
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x - w * 0.5, y - h * 1.25, x, y - h);
        c.quadraticCurveTo(x + w * 0.6, y - h * 0.7, x + w, y);
        c.closePath();
        c.fillStyle = g;
        c.fill();
        if (high)
          stroke(
            c,
            [
              [x - w * 0.6, y - h * 0.25],
              [x - w * 0.15, y - h * 0.72],
              [x + w * 0.15, y - h * 0.66],
            ],
            '#c5bd8466',
            1.5,
          );
        return;
      }
      const top = [x - w * 0.18, y - h],
        left = [x - w, y + 2],
        right = [x + w, y + 3],
        ridge = [x + w * 0.12, y - h * 0.19];
      poly(c, [left, [x - w * 0.64, y - h * 0.46], top, [x + w * 0.4, y - h * 0.64], right, ridge], '#9c9b88', '#696d60', 0.8);
      poly(c, [top, [x + w * 0.4, y - h * 0.64], right, ridge, [x - w * 0.06, y - h * 0.54]], '#686f68');
      poly(c, [left, [x - w * 0.64, y - h * 0.46], top, [x - w * 0.06, y - h * 0.54], ridge], '#b0ab93');
      if (snow) {
        poly(
          c,
          [
            top,
            [x - w * 0.39, y - h * 0.67],
            [x - w * 0.2, y - h * 0.72],
            [x - w * 0.08, y - h * 0.61],
            [x + w * 0.04, y - h * 0.74],
            [x + w * 0.31, y - h * 0.67],
          ],
          '#e0dfd1',
        );
        poly(c, [top, [x + w * 0.31, y - h * 0.67], [x + w * 0.04, y - h * 0.74], [x - w * 0.08, y - h * 0.61]], '#b8c2bb');
      }
      if (high) {
        stroke(
          c,
          [
            [x - w * 0.42, y - h * 0.39],
            [x - w * 0.13, y - h * 0.56],
            [x + w * 0.04, y - h * 0.29],
          ],
          '#696c5c99',
          1.5,
        );
        stroke(
          c,
          [
            [x + w * 0.45, y - h * 0.48],
            [x + w * 0.61, y - h * 0.24],
          ],
          '#b8b29a66',
          1.2,
        );
      }
    }
    function field(c, p, level) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      const w = p.w,
        h = p.h;
      const cols = ['#9d9a5d', '#9e8d59', '#b0a269', '#7f9259'];
      function plot(x, y, w, h, v) {
        const pts = [
          [x - w, y - h],
          [x + w, y - h + 0.7],
          [x + w - 0.5, y + h],
          [x - w + 0.4, y + h - 0.4],
        ];
        poly(c, pts, cols[v], '#59674188', 0.55);
        for (let i = -h + 1.1; i < h; i += 1.65) {
          stroke(
            c,
            [
              [x - w + 0.7, y + i],
              [x + w - 1, y + i + 0.4],
            ],
            '#62573c99',
            0.32,
          );
          stroke(
            c,
            [
              [x - w + 0.7, y + i - 0.3],
              [x + w - 1, y + i + 0.1],
            ],
            '#d2c68d99',
            0.27,
          );
          if (level >= 3)
            for (let z = -w + 1; z < w - 1; z += 1.7) {
              const f = hash(Math.floor((p.x + x + z) * 17), Math.floor((p.y + y + i) * 17));
              if (f > 0.36) ellipse(c, x + z, y + i - 0.1, 0.22, 0.33, v === 3 ? '#a2af78' : '#c6b679');
            }
        }
      }
      ellipse(c, 0, 1, w + 7, h + 6, '#acaa7537');
      plot(0, 0, w, h, p.v);
      if (p.extra) plot(1, h + 5, w * 0.8, h * 0.7, (p.v + 1) % 4);
      // Low hedgerow, boundary posts and a little approach to the farmhouse.
      stroke(
        c,
        [
          [-w - 1.6, h + 1.6],
          [-w - 1.6, -h - 1.1],
          [w + 1.6, -h - 1.1],
        ],
        '#64774b',
        0.65,
      );
      if (level >= 3)
        for (let i = -w; i < w; i += 2.5)
          stroke(
            c,
            [
              [i, -h - 1],
              [i, -h - 1.7],
            ],
            '#a68f64',
            0.32,
          );
      const hx = p.side * (w + 6),
        hy = -h - 4;
      stroke(
        c,
        [
          [hx, hy + 2],
          [hx, hy + 7],
          [p.side * (w + 1), h + 3],
        ],
        '#c5b88a88',
        1.25,
      );
      cottage(c, hx, hy, 0.19, p.roof, true);
      if (p.barn) cottage(c, hx + p.side * 5, hy + 5, 0.12, '#8a6c4a', true);
      if (p.extra) {
        for (let j = 0; j < 3; j++) {
          ellipse(c, hx + p.side * 3, hy + 9 + j * 2.4, 1.05, 0.8, '#5d7949');
          ellipse(c, hx + p.side * 3 - 0.25, hy + 8.8 + j * 2.4, 0.51, 0.4, '#a4a56a');
        }
      }
      if (level >= 3) {
        ellipse(c, hx - 2, hy + 4, 0.85, 0.58, '#6e7466');
        ellipse(c, hx - 2.2, hy + 3.7, 0.45, 0.26, '#c7c7ac');
        stroke(
          c,
          [
            [hx + 2, hy + 2],
            [hx + 5, hy + 1],
          ],
          '#6b6550',
          0.38,
        );
      }
      c.restore();
    }
    function pathPaint(c, p, widths, straight = false) {
      if (p.length < 2) return;
      for (const [w, col] of widths) {
        if (straight) {
          c.beginPath();
          p.forEach(([x, y], i) => {
            if (i) c.lineTo(x, y);
            else c.moveTo(x, y);
          });
        } else curve(c, p);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.stroke();
      }
    }
    function paint(c, b, level) {
      const inb = (p, pad = 80) => p.x > b.x - pad && p.y > b.y - pad && p.x < b.r + pad && p.y < b.b + pad;
      const high = level >= 2;
      if (level < 2)
        for (const p of landBrush)
          if (inb(p, 32)) {
            if (level === 0) {
              const a = p.wood
                ? p.v > 0.5
                  ? '#b4b78512'
                  : '#273e2d20'
                : p.v > 0.57
                  ? '#d4c88335'
                  : p.v < 0.36
                    ? '#394f3731'
                    : '#abb16c23';
              c.save();
              c.translate(p.x, p.y);
              c.rotate((p.a - 0.5) * 0.8);
              ellipse(c, 0, 0, p.w, p.h, a);
              c.restore();
              continue;
            }
            const col = p.wood
              ? p.v > 0.5
                ? '#b4b78512'
                : '#273e2d18'
              : p.v > 0.57
                ? '#d4c88329'
                : p.v < 0.36
                  ? '#394f3725'
                  : '#abb16c1b';
            c.save();
            c.translate(p.x, p.y);
            c.rotate((p.a - 0.5) * 0.8);
            const g = c.createRadialGradient(0, 0, 0, 0, 0, p.w);
            g.addColorStop(0, col);
            g.addColorStop(1, '#a5ad7200');
            c.scale(1, p.h / p.w);
            ellipse(c, 0, 0, p.w, p.w, g);
            c.restore();
          }
      for (const p of groves)
        if (inb(p, 50)) {
          const g = c.createRadialGradient(p.x, p.y, p.r * 0.15, p.x, p.y, p.r * 1.2);
          g.addColorStop(0, '#42663c55');
          g.addColorStop(1, '#42663c00');
          ellipse(c, p.x, p.y, p.r * 1.2, p.r * 0.82, g);
        }
      if (level < 2)
        for (const p of farmClusters)
          if (inb(p, 100)) {
            c.save();
            c.translate(p.x, p.y);
            c.rotate(p.angle);
            ellipse(c, 0, 0, p.w, p.h, '#b3a5682d');
            ellipse(c, -p.w * 0.17, -p.h * 0.13, p.w * 0.75, p.h * 0.69, '#d0bb7730');
            if (level === 0)
              for (let k = -p.w * 0.6; k < p.w * 0.6; k += 7)
                stroke(
                  c,
                  [
                    [k, -p.h * 0.45],
                    [k + 5, p.h * 0.42],
                  ],
                  '#7c805141',
                  1.4,
                );
            c.restore();
          }
      for (const q of paths) {
        if (
          q.bounds.r < b.x - 8 ||
          q.bounds.x > b.r + 8 ||
          q.bounds.b < b.y - 8 ||
          q.bounds.y > b.b + 8 ||
          (level === 0 && q.kind === 'drive')
        )
          continue;
        pathPaint(
          c,
          q.p,
          q.kind === 'lane'
            ? level === 0
              ? [[3.2, '#d7c18c85']]
              : [
                  [4, '#6c63463d'],
                  [2.2, '#bba476'],
                  [0.7, '#d0bf8a'],
                ]
            : [[1.1, '#bbaa7f99']],
          true,
        );
      }
      if (level) {
        for (const q of paths) {
          if (q.kind !== 'lane' || q.bounds.r < b.x - 10 || q.bounds.x > b.r + 10 || q.bounds.b < b.y - 10 || q.bounds.y > b.b + 10)
            continue;
          for (let j = 1; j < q.p.length; j++) {
            const [ax, ay] = q.p[j - 1],
              [bx, by] = q.p[j],
              dx = bx - ax,
              dy = by - ay,
              d = Math.hypot(dx, dy);
            if (d < 8) continue;
            for (let t = 4; t < d - 4; t += 5) {
              const v = hash(Math.floor(ax + t), Math.floor(ay + t));
              if (v < 0.62) continue;
              const x = ax + (dx / d) * t - (dy / d) * 3,
                y = ay + (dy / d) * t + (dx / d) * 3;
              ellipse(c, x, y, 1.35, 0.8, '#5e764a73');
              if (high) ellipse(c, x - 0.3, y - 0.3, 0.65, 0.38, '#a0a16c80');
            }
          }
        }
      }
      if (level >= 2) {
        for (let x = Math.floor(b.x / 5) * 5; x < b.r; x += 5)
          for (let y = Math.floor(b.y / 5) * 5; y < b.b; y += 5) {
            const v = hash(x, y);
            if (v < 0.72 || !land(x, y)) continue;
            const px = x + v * 3,
              py = y + hash(y, x) * 3;
            stroke(
              c,
              [
                [px, py],
                [px + 0.3, py - 1.1 - v],
              ],
              v > 0.91 ? '#d0c59950' : '#49653848',
              0.32,
            );
            if (level >= 3 && v > 0.96) {
              stroke(
                c,
                [
                  [px, py],
                  [px - 0.65, py - 0.7],
                ],
                '#61784988',
                0.28,
              );
              ellipse(c, px + 0.3, py - 1.4, 0.28, 0.23, v > 0.985 ? '#f0d7a4' : '#c1ad79');
            }
          }
      }

      if (level) {
        for (const p of meadows)
          if (inb(p, 0)) {
            c.globalAlpha = 0.08 + p.v * 0.14;
            stroke(
              c,
              [
                [p.x, p.y],
                [p.x + p.r * (high ? 0.35 : 1), p.y - (high ? 0.7 : 2) - p.r * (high ? 0.12 : 0.3)],
              ],
              p.v > 0.5 ? '#e1d7a2' : '#365333',
              high ? 0.48 : 1.2,
            );
            if (high && p.v > 0.97) {
              c.globalAlpha = 0.7;
              ellipse(c, p.x, p.y - 1, 0.55, 0.42, p.v > 0.985 ? '#f4e1b4' : '#d5a26d');
            }
          }
        c.globalAlpha = 1;
      }
      for (const p of pools)
        if (inb(p)) {
          ellipse(c, p.x, p.y, p.w + 3, p.h + 3, '#b1aa77');
          ellipse(c, p.x, p.y, p.w, p.h, '#688b80');
          if (high) {
            stroke(
              c,
              [
                [p.x - p.w * 0.7, p.y],
                [p.x + p.w * 0.4, p.y - 1],
              ],
              '#b9c9a0',
              1,
            );
            for (let i = 0; i < 4; i++) {
              const x = p.x + p.w * 0.65 + i * 3;
              stroke(
                c,
                [
                  [x, p.y + 3],
                  [x - 2, p.y - 6],
                ],
                '#5c6844',
                1.5,
              );
            }
          }
        }
      if (high) for (const p of farms) if (inb(p, 30)) field(c, p, level);
      for (const p of relief) if (inb(p, 130)) mountain(c, p, high);
      for (const p of treeList) if (inb(p, 45)) tree(c, p, high);
      if (high)
        for (const p of rocks)
          if (inb(p, 8)) {
            ellipse(c, p.x + 2, p.y, p.r + 1, p.r * 0.5, '#4e62503d');
            poly(
              c,
              [
                [p.x - p.r, p.y],
                [p.x - 1, p.y - p.r],
                [p.x + p.r, p.y - 1],
                [p.x + p.r * 0.6, p.y + 2],
              ],
              '#a4a28b',
              '#6c725e',
              0.6,
            );
          }
      for (const p of roads) {
        pathPaint(
          c,
          p,
          [
            [9, '#6a624948'],
            [6, '#b49d6e'],
            [3.5, '#d1bc8a'],
          ],
          true,
        );
        if (high) pathPaint(c, p, [[0.75, '#ad986d80']], true);
      }
      for (const w of waters) {
        pathPaint(c, w.line, [
          [w.width + 9, '#817f59'],
          [w.width + 4, '#a4a17a'],
          [w.width, '#537f80'],
          [w.width * 0.76, '#719898'],
          [w.width * 0.43, '#86a7a4'],
        ]);
        if (level) {
          for (let j = 1; j < w.line.length; j++) {
            const [ax, ay] = w.line[j - 1],
              [bx, by] = w.line[j],
              dx = bx - ax,
              dy = by - ay,
              d = Math.hypot(dx, dy);
            for (let t = 7; t < d; t += 8) {
              const x = ax + (dx / d) * t,
                y = ay + (dy / d) * t;
              if (!inb({ x, y }, 30)) continue;
              const v = hash(Math.floor(x), Math.floor(y)),
                nx = -dy / d,
                ny = dx / d;
              if (v > 0.54) {
                const f = (v - 0.75) * w.width;
                stroke(
                  c,
                  [
                    [x + nx * f, y + ny * f],
                    [x + nx * f + (dx / d) * (3 + v * 5), y + ny * f + (dy / d) * (3 + v * 5)],
                  ],
                  '#ced6c259',
                  high ? 0.48 : 0.68,
                );
              }
              if (high && v > 0.68) {
                const side = v > 0.83 ? 1 : -1,
                  off = w.width * 0.5 + 2,
                  x1 = x + nx * off * side,
                  y1 = y + ny * off * side;
                for (let k = 0; k < 3; k++)
                  stroke(
                    c,
                    [
                      [x1 + k * 0.6, y1],
                      [x1 + k * 0.7 - 0.4, y1 - 1.6 - k * 0.28],
                    ],
                    '#63754eaa',
                    0.38,
                  );
              }
            }
          }
        }
        for (const q of w.crossings) {
          if (q.kind === 'bridge') {
            c.save();
            c.translate(q.x, q.y);
            const horiz = Math.abs(w.line.at(-1)[0] - w.line[0][0]) > Math.abs(w.line.at(-1)[1] - w.line[0][1]);
            if (horiz) c.rotate(Math.PI / 2);
            c.fillStyle = '#705941';
            c.fillRect(-21, -4.5, 42, 9);
            c.fillStyle = '#bba172';
            c.fillRect(-21, -3.3, 42, 6.6);
            for (let x = -18; x < 20; x += 3)
              stroke(
                c,
                [
                  [x, -3.3],
                  [x, 3.3],
                ],
                '#756046',
                0.55,
              );
            c.restore();
          } else ellipse(c, q.x, q.y, 13, 5, '#c0bfa1aa');
        }
        // Decorative bridges at actual road / river intersections, without adding gameplay connections.
        for (const { a, b } of roadSegments)
          for (let j = 1; j < w.line.length; j++) {
            const u = w.line[j - 1],
              v = w.line[j],
              dx = b[0] - a[0],
              dy = b[1] - a[1],
              ex = v[0] - u[0],
              ey = v[1] - u[1],
              det = dx * ey - dy * ex;
            if (Math.abs(det) < 0.01) continue;
            const rx = u[0] - a[0],
              ry = u[1] - a[1],
              t = (rx * ey - ry * ex) / det,
              f = (rx * dy - ry * dx) / det;
            if (t < 0 || t > 1 || f < 0 || f > 1) continue;
            const x = a[0] + t * dx,
              y = a[1] + t * dy;
            if (!inb({ x, y }, 50) || w.crossings.some((q) => dist(q, { x, y }) < 24)) continue;
            c.save();
            c.translate(x, y);
            c.rotate(Math.atan2(dy, dx));
            const len = Math.min(
              32,
              Math.max(14, (w.width * 0.68) / Math.max(0.45, Math.abs(det) / (Math.hypot(dx, dy) * Math.hypot(ex, ey)))),
            );
            c.fillStyle = '#605440';
            c.fillRect(-len, -4.3, len * 2, 8.6);
            c.fillStyle = '#baa57d';
            c.fillRect(-len, -3.1, len * 2, 6.2);
            if (high)
              for (let k = -len + 1; k < len; k += 2.5)
                stroke(
                  c,
                  [
                    [k, -3],
                    [k, 3],
                  ],
                  '#77684e',
                  0.38,
                );
            c.restore();
          }
      }
      for (let x = Math.max(0, Math.floor(b.x / 45) * 45); x < b.r; x += 45)
        for (let y = Math.max(0, Math.floor(b.y / 22) * 22); y < b.b; y += 22) {
          if (!land(x, y) && hash(x, y) > 0.45) {
            stroke(
              c,
              [
                [x, y],
                [x + 10, y - 2],
                [x + 23, y],
              ],
              '#c6d6c44a',
              1.7,
            );
          }
        }
    }
    function ship(c, x, y, flip) {
      c.save();
      c.translate(x, y);
      c.scale(flip ? -1 : 1, 1);
      ellipse(c, 8, 7, 27, 6, '#264e594d');
      poly(
        c,
        [
          [-25, -3],
          [-13, 7],
          [17, 7],
          [26, -4],
          [9, 0],
          [-13, -1],
        ],
        '#7d5238',
        '#473e31',
        1,
      );
      stroke(
        c,
        [
          [-3, 1],
          [-3, -39],
        ],
        '#5d4931',
        2,
      );
      poly(
        c,
        [
          [-5, -38],
          [-27, -10],
          [-5, -5],
        ],
        '#d9d4b8',
        '#857e66',
        0.8,
      );
      poly(
        c,
        [
          [0, -34],
          [20, -8],
          [0, -5],
        ],
        '#b7b9a2',
        '#807a65',
        0.8,
      );
      stroke(
        c,
        [
          [-26, 10],
          [-38, 11],
        ],
        '#a7c7c080',
        1.5,
      );
      c.restore();
    }
    const ships = [
      ...(coast.includes('south')
        ? [
            { x: (LAND_W * 1600) / 6160, y: LAND_H + Math.min(57, view.y0 * 2 - 8), flip: false },
            { x: (LAND_W * 3290) / 6160, y: LAND_H + Math.min(60, view.y0 * 2 - 8), flip: true },
            { x: (LAND_W * 5410) / 6160, y: LAND_H + Math.min(55, view.y0 * 2 - 8), flip: false },
          ]
        : []),
      ...(coast.includes('east') ? [{ x: LAND_W + Math.min(51, view.x0 * 2 - 18), y: (LAND_H * 1110) / 1984, flip: true }] : []),
    ];
    function detailedGround(c, b) {
      const pix = 1.5,
        n = Math.ceil((b.r - b.x) * pix),
        m = Math.ceil((b.b - b.y) * pix),
        tex = buffer(n, m),
        tc = tex.getContext('2d'),
        im = tc.createImageData(n, m),
        d = im.data,
        bd = raster.data,
        bw = base.width,
        bh = base.height;
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const x = b.x + i / pix,
            y = b.y + j / pix,
            sx = clamp(x / baseStep, 0, bw - 1),
            sy = clamp(y / baseStep, 0, bh - 1),
            ax = Math.floor(sx),
            ay = Math.floor(sy),
            u = sx - ax,
            v = sy - ay,
            ix = (ay * bw + ax) * 4,
            jx = (ay * bw + Math.min(ax + 1, bw - 1)) * 4,
            iy = (Math.min(ay + 1, bh - 1) * bw + ax) * 4,
            jy = (Math.min(ay + 1, bh - 1) * bw + Math.min(ax + 1, bw - 1)) * 4,
            k = (j * n + i) * 4;
          const grain =
            (noise(x / 3.5, y / 2.7) - 0.5) * 12 +
            (noise(x / 11, y / 9) - 0.5) * 8 +
            (hash(Math.floor(x * pix), Math.floor(y * pix)) - 0.5) * 4;
          for (let chan = 0; chan < 3; chan++)
            d[k + chan] = lerp(lerp(bd[ix + chan], bd[jx + chan], u), lerp(bd[iy + chan], bd[jy + chan], u), v) + grain;
          d[k + 3] = 255;
        }
      tc.putImageData(im, 0, 0);
      c.drawImage(tex, b.x, b.y, b.r - b.x, b.b - b.y);
    }
    const overviewScale = Math.min(0.56, 4096 / MW, 4096 / MH);
    let overview = null;
    function overviewImage() {
      if (!overview) {
        CL.perf?.begin('map.overview'); // P16-00: the overview's one-time painting (Debug → Performance)
        overview = buffer(Math.ceil(MW * overviewScale), Math.ceil(MH * overviewScale));
        const oc = overview.getContext('2d');
        oc.scale(overview.width / MW, overview.height / MH);
        oc.drawImage(base, 0, 0, MW, MH);
        paint(oc, { x: 0, y: 0, r: MW, b: MH }, 0);
        CL.perf?.end('map.overview');
      }
      return overview;
    }
    // Cache code-drawn vectors at device resolution, not at a fixed world-pixel resolution.
    const tiles = new Map();
    let cachedPixels = 0;
    const GUTTER = 8;
    function tile(i, j, level, scale, size) {
      const key = [i, j, level, scale, size].join(':');
      if (tiles.has(key)) {
        const t = tiles.get(key);
        tiles.delete(key);
        tiles.set(key, t);
        return t;
      }
      CL.perf?.begin('map.tileBake'); // P16-00: a tile painted mid-frame, counted and timed apart
      CL.perf?.count('tileBakes');
      const x = i * size - GUTTER,
        y = j * size - GUTTER,
        span = size + 2 * GUTTER,
        n = Math.ceil(span * scale),
        t = buffer(n, n),
        c = t.getContext('2d');
      c.scale(n / span, n / span);
      c.translate(-x, -y);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      const bounds = { x, y, r: x + span, b: y + span };
      if (level >= 2) detailedGround(c, bounds);
      else c.drawImage(base, 0, 0, MW, MH);
      paint(c, bounds, level);
      tiles.set(key, t);
      cachedPixels += n * n;
      while (cachedPixels > 26e6 && tiles.size > 1) {
        const old = tiles.keys().next().value,
          v = tiles.get(old);
        cachedPixels -= v.width * v.height;
        tiles.delete(old);
      }
      CL.perf?.end('map.tileBake');
      return t;
    }
    // The caller uses the game's camera. The demo used twice the game's logical world pixels.
    function drawTerrain(c, z, backing, b, t) {
      const level = lod(z),
        scale = Math.max(1, Math.ceil(z * backing)),
        size = level >= 2 ? 256 : 512;
      if (z < 0.45 && z * backing <= overviewScale) {
        c.drawImage(overviewImage(), 0, 0, MW, MH);
        record('overview', level, overviewScale);
      } else {
        const i0 = Math.max(0, Math.floor(b.x / size)),
          i1 = Math.min(Math.ceil(MW / size) - 1, Math.floor(b.r / size)),
          j0 = Math.max(0, Math.floor(b.y / size)),
          j1 = Math.min(Math.ceil(MH / size) - 1, Math.floor(b.b / size));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++)
            c.drawImage(tile(i, j, level, scale, size), i * size - GUTTER, j * size - GUTTER, size + 2 * GUTTER, size + 2 * GUTTER);
        record('tiles', level, scale);
      }
      CL.perf?.begin('map.ships');
      for (const p of ships)
        if (p.x > b.x - 60 && p.x < b.r + 60 && p.y > b.y - 60 && p.y < b.b + 60)
          ship(c, p.x + Math.sin(t * 0.167 + p.x) * 5, p.y + Math.sin(t * 0.526 + p.y) * 2, p.flip);
      CL.perf?.end('map.ships');
    }
    const painted = new Set();
    let lastDraw = null;
    function record(kind, level, scale) {
      lastDraw = { kind, level, scale };
      const key = `${kind}:${level}:${scale}`;
      if (!painted.has(key)) {
        painted.add(key);
        CL.diag?.log('info', 'Map terrain layer drawn', { look: 'approved', level, scale, kind });
      }
    }
    return {
      drawTerrain,
      stats: () => ({
        trees: treeList.length,
        farms: farms.length,
        clusters: farmClusters.length,
        lanes: paths.filter((p) => p.kind === 'lane').length,
        drives: paths.filter((p) => p.kind === 'drive').length,
        groves: groves.length,
        roads: roads.length,
        settlements: towns.length,
        cachedPixels,
        tiles: tiles.size,
        overview: Boolean(overview),
        lastDraw,
      }),
    };
  }

  function lod(z) {
    return z > 2.05 ? 3 : z > 1.15 ? 2 : z < 0.45 ? 0 : 1;
  }
  function partyZoom(z) {
    const knee = 0.7,
      extra = 0.18;
    return z <= knee ? z : knee + extra * (1 - Math.exp(-(z - knee) / 0.8));
  }
  function realmColor(id) {
    return realmColors[id] || G.realm(id).color;
  }
  function settlementBody(c, s, high = true) {
    settlement(c, { ...s, type: s.type === 'town' || s.type === 'fort' ? s.type : 'village', x: 0, y: 0, faction: s.ownerFaction, side: s.ownerFaction }, high, 0, false);
  }
  function settlementDetails(c, s, t, holder, high = true) {
    const k = s.type === 'town' ? 1.25 : s.type === 'fort' ? 0.95 : 0.85;
    c.save();
    c.scale(k, k);
    flag(c, s.type === 'village' ? 27 : 40, s.type === 'village' ? -15 : -34, holder || s.ownerFaction, t);
    if (high && s.type === 'town')
      for (let i = 0; i < 3; i++) {
        const a = (t * 4 + i * 7) % 21;
        ellipse(c, -14 + a * 0.4, -32 - a, 3 + a * 0.13, 3 + a * 0.1, `rgba(226,224,202,${0.22 - a * 0.008})`);
      }
    c.restore();
  }
  function siteBody(c, active) {
    ellipse(c, 7, 5, 23, 9, '#33362850');
    poly(
      c,
      [
        [-17, 0],
        [0, -25],
        [19, 0],
      ],
      active ? '#875844' : '#857866',
      '#463d31',
      1,
    );
    poly(
      c,
      [
        [0, -25],
        [19, 0],
        [4, 0],
      ],
      active ? '#5b392f' : '#685d4e',
    );
    if (active) ellipse(c, 23, 5, 4, 3, '#e6b35b');
  }
  let current = null;
  function getLandscape(map, table, view) {
    const sig = [map.bounds?.w, map.bounds?.h, view.sx, view.sy, view.x0, view.y0].join(':');
    if (!current || current.map !== map || current.table !== table || current.sig !== sig) {
      CL.perf?.begin('map.build'); // P16-00: the first open's generation (Debug → Performance)
      current = { map, table, sig, value: createLandscape(map, table, view) };
      CL.perf?.end('map.build');
    }
    return current.value;
  }
  function draw(ctx, map, V, backing, t = 0) {
    const view = CL.world.VIEW,
      table = CL.content.table('settlements'),
      l = getLandscape(map, table, view),
      z = V.state.zoom / 2,
      r = V.visibleRect(),
      b = { x: r.x0 * view.sx * 2, y: r.y0 * view.sy * 2, r: r.x1 * view.sx * 2, b: r.y1 * view.sy * 2 },
      [x, y] = V.toScreen(0, 0),
      e = V.extent();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(z, z);
    ctx.beginPath();
    ctx.rect(-view.x0 * 2, -view.y0 * 2, e.w * 2, e.h * 2);
    ctx.clip();
    // The original camera margin stays intact. The approved art begins at map coordinate zero.
    ctx.fillStyle = '#748955';
    ctx.fillRect(-view.x0 * 2, -view.y0 * 2, e.w * 2, e.h * 2);
    if ((map.coast || []).includes('north')) {
      ctx.fillStyle = '#426b76';
      ctx.fillRect(-view.x0 * 2, -view.y0 * 2, e.w * 2, view.y0 * 2);
    }
    if ((map.coast || []).includes('west')) {
      ctx.fillStyle = '#426b76';
      ctx.fillRect(-view.x0 * 2, 0, view.x0 * 2, e.h * 2);
    }
    ctx.imageSmoothingEnabled = true;
    l.drawTerrain(ctx, z, backing, b, t);
    ctx.restore();
  }
  const builtInLabels = [
    ['Hrothmark', 100, 13],
    ['Valedorn', 58, 116],
    ['Aurelian', 163, 68],
    ['Vessaro', 48, 181],
    ['Merrow coast', 177, 177],
    ['Gullspine fells', 279, 12],
    ['Ostrand', 241, 96],
    ['Saltreach', 255, 161],
    ['Gullhaven shore', 335, 113],
  ];
  function regions(map) {
    return map.id === 'sundered_realm'
      ? builtInLabels.map(([name, x, y]) => ({ name, x, y }))
      : Object.values(map.regions || {}).map((r) => ({ name: r.name, x: r.x + r.w / 2, y: r.y + r.h / 2 }));
  }
  G.mapLandscape = {
    draw,
    stats: () => current?.value.stats() || null,
    reset: () => {
      current = null;
    },
    lod,
    partyZoom,
    settlementBody,
    settlementDetails,
    siteBody,
    wagon,
    realmColor,
    regions,
  };
})(typeof window !== 'undefined' ? window : globalThis);
