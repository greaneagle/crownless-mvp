/* Crownless: the pictures of the story's end (P17-29), 960×540, drawn in code with the kit's own pieces.
 *   tent   the parley: both envoys at the table, the charter (or both, at the road peace) and you
 *   fort   the contested fort with its banner (both, at the road peace), your company before the gate
 *   home   your village in the evening: the people of the opening, and you riding in
 *   road   the road peace: the carter's wagon between guards of both crowns
 *   fire   your camp at night: who sits with you, and the place left for one who is gone
 * The lower third is quiet: the words stand there. Each is painted once and kept while the end is read; only
 * banners, flames and smoke move after that (nothing with Reduced effects). It reads the campaign only. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const [W, H] = [960, 540];

  /** What each shows, for a screen reader. */
  const WORDS = {
    tent: 'A tent with a table. Two envoys sit behind it, and you stand before them.',
    fort: '{Cast:fort.place} on its hill, its banner flying, and your company before the gate.',
    home: '{Cast:start} in the evening, with people on the green as you ride in.',
    road: 'A wagon on an open road, with guards of both crowns beside it.',
    fire: 'Your camp at night, and the company around the fire.',
  };

  // ---- Who is in them ----

  const art = () => (G.art.style().figures === 'painted' ? 'v02' : null);
  function person(dialogue, c, realm = c.startRealm) {
    const as = CL.story.lookOf(CL.content.get('dialogue', dialogue), c);
    return G.town.personLook({ id: dialogue, role: as.role, gender: as.gender, figure: as.figure }, realm);
  }
  /** At peace: nothing in the hands. */
  const calm = (L) => ({ ...L, weapon: null, shield: null, twoHanded: false });
  const heroLook = (c) => G.fig.heroFrom(c.character, c.equipment, { which: CL.gear.bestLoadout(c), campaign: c });
  function stand(ctx, x, y, L, face, scale = 4, role = 'local', more = {}) {
    G.fig.figure(ctx, x, y, L, { face, walk: 0, move: 0, t: 0, scale, art: art(), role, ...more });
  }
  function riding(ctx, x, y, L, face, scale, role = 'hero') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face === 'left' ? -scale : scale, scale);
    const pose = { face: 'right', hface: 'right', t: 0, walk: 0, move: 0, scale: 1, art: art() };
    G.fig.horse(ctx, 0, 0, { coat: '#7a4c31', mane: '#33241c', cloth: 'player' }, pose, () => G.fig.figure(ctx, 0, 0, L, { ...pose, mounted: true, role }));
    ctx.restore();
  }
  /** Soldiers of a realm, by its own troops; yours from the roster. */
  const guards = (realm, n) => Array.from({ length: n }, (_, i) => G.fig.troopLook(CL.realm.faction(realm).recruits[0], realm, i * 7 + 3));
  const mine = (c, n) => c.roster.slice(0, n).map((s) => G.fig.troopLook(s.troop, 'player', s.id));

  // ---- Land and sky ----

  function sky(ctx, stops, bottom = 330) {
    const g = ctx.createLinearGradient(0, 0, 0, bottom);
    for (const [at, c] of stops) g.addColorStop(at, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const EVENING = [[0, '#5b7488'], [0.5, '#a9aa93'], [0.82, '#e6c48c'], [1, '#f2d6a0']];
  const DAY = [[0, '#6f94a8'], [0.6, '#b9cbbd'], [1, '#e9ddb6']];
  const NIGHT = [[0, '#0f1a2c'], [0.6, '#24344a'], [1, '#3d4a55']];
  function hill(ctx, base, waves, top, bottom) {
    const y = (x) => base + waves.reduce((s, [len, high, at]) => s + Math.sin((x / len + at) * Math.PI * 2) * high, 0);
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y(x));
    ctx.lineTo(W, H);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, base - 20, 0, base + 170);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    G.fill(ctx, g);
    return y;
  }
  function trees(ctx, y, list) {
    for (const [i, [x, dy, s, kind]] of list.entries()) G.tree(ctx, x, y(x) + dy, s, i + 3, kind || 'broad');
  }
  function tufts(ctx, y0, y1, n, seed, light, dark) {
    for (let i = 0; i < n; i++) G.tuft(ctx, G.hash(i, seed) * W, y0 + G.hash(i, seed + 9) * (y1 - y0), 1 + G.hash(i, seed + 5) * 0.7, i % 3 ? light : dark);
  }
  /** A road from (x0, y0), w0 wide, down to the lower edge. */
  function road(ctx, x0, y0, w0, x1, w1) {
    for (const [colour, k] of [['#8f7d54', 1.14], ['#cfb581', 1]]) {
      ctx.beginPath();
      ctx.moveTo(x0 - w0 * k, y0);
      ctx.bezierCurveTo(x0 - w0 * 1.6 * k, y0 + 70, x1 - w1 * 0.6 * k, H - 160, x1 - w1 * k, H);
      ctx.lineTo(x1 + w1 * k, H);
      ctx.bezierCurveTo(x1 + w1 * 0.7 * k, H - 160, x0 + w0 * 1.6 * k, y0 + 70, x0 + w0 * k, y0);
      ctx.closePath();
      G.fill(ctx, colour);
    }
  }

  // ---- The five ----

  function tent(ctx, v) {
    ctx.fillStyle = '#7d6a4c';
    ctx.fillRect(0, 0, W, H);
    // The cloth: long panels from the ridge pole, darker to the sides; the open flap behind the table.
    for (let i = -7; i <= 7; i++) {
      const [a, b] = [480 + i * 34, 480 + i * 92];
      G.poly(ctx, [a - 17, -10, a + 17, -10, b + 46, 330, b - 46, 330]);
      G.fill(ctx, G.tone(i % 2 ? '#cdb588' : '#bfa577', -Math.abs(i) * 0.055));
    }
    G.poly(ctx, [480, 40, 556, 300, 404, 300]);
    G.fill(ctx, '#e7c58c');
    ctx.save();
    ctx.clip();
    G.glow(ctx, 480, 210, 130, 0.7, '255,226,160');
    G.poly(ctx, [380, 300, 380, 262, 440, 250, 500, 256, 580, 246, 580, 300]);
    G.fill(ctx, '#8a9a6c');
    G.cityWall(ctx, 446, 256, 514, 0.8, 26);
    G.tower(ctx, 446, 258, 0.8, 50, 13, 'slate', 'flat');
    G.tower(ctx, 514, 258, 0.8, 50, 13, 'slate', 'flat');
    ctx.restore();
    G.poly(ctx, [480, 34, 404, 304, 384, 304]);
    G.fillLine(ctx, '#a98f62', 2);
    G.poly(ctx, [480, 34, 556, 304, 576, 304]);
    G.fillLine(ctx, '#dcc698', 2);
    // The floor and its rugs.
    const floor = ctx.createLinearGradient(0, 300, 0, H);
    floor.addColorStop(0, '#8d7a55');
    floor.addColorStop(1, '#4e4330');
    ctx.fillStyle = floor;
    ctx.fillRect(0, 300, W, H - 300);
    G.poly(ctx, [250, 336, 710, 336, 800, 440, 160, 440]);
    G.fillLine(ctx, '#7d3f35', 2);
    G.poly(ctx, [274, 346, 686, 346, 756, 428, 204, 428]);
    G.fillLine(ctx, '#93513f', 1.5);
    stand(ctx, 392, 352, calm(v.crownAgent), 'right', 4.3);
    stand(ctx, 568, 352, calm(v.rivalAgent), 'left', 4.3);
    // The table before them, a cloth in each crown's colour.
    const cloth = (x0, x1, colour) => {
      G.poly(ctx, [x0, 306, x1, 306, x1, 362, x0, 362]);
      G.fillLine(ctx, colour, 2);
      ctx.fillStyle = 'rgba(20,14,10,0.22)';
      ctx.fillRect(x0, 340, x1 - x0, 22);
    };
    cloth(330, 480, G.tone(G.realm(v.crown).color, -0.08));
    cloth(480, 630, G.tone(G.realm(v.rival).color, -0.08));
    G.poly(ctx, [330, 306, 630, 306, 616, 290, 344, 290]);
    G.fillLine(ctx, '#a57c4c', 2);
    const charter = (x, turn) => {
      ctx.save();
      ctx.translate(x, 297);
      ctx.rotate(turn);
      G.poly(ctx, [-26, -8, 20, -8, 28, 7, -20, 7]);
      G.fillLine(ctx, '#f3e6c3', 1.2);
      ctx.strokeStyle = '#8a7348';
      ctx.lineWidth = 1;
      for (const y of [-4, -1, 2]) {
        ctx.beginPath();
        ctx.moveTo(-17 + y, y);
        ctx.lineTo(12 + y, y);
        ctx.stroke();
      }
      G.ellipse(ctx, 17, 3, 4.6, 3.2);
      G.fillLine(ctx, '#a32f2a', 0.8);
      ctx.restore();
    };
    if (v.key === 'compromise') {
      charter(446, -0.05);
      charter(516, 0.06);
    } else charter(480, 0);
    G.ellipse(ctx, 394, 293, 6, 3);
    G.fillLine(ctx, '#3a2c22', 1);
    stand(ctx, 772, 390, calm(v.hero), 'left', 4.9, 'hero');
    for (const [i, L] of v.mine.slice(0, 1).entries()) stand(ctx, 884 + i * 60, 382, L, 'left', 4.3, 'guard');
    for (const L of guards(v.crown, 1)) stand(ctx, 150, 372, L, 'right', 4.3, 'guard');
    shade(ctx);
  }

  function fort(ctx, v) {
    sky(ctx, v.key === 'compromise' ? DAY : EVENING);
    if (v.key !== 'compromise') G.glow(ctx, 190, 246, 230, 0.55, '255,230,172');
    const far = hill(ctx, 262, [[460, 14, 0.2], [190, 5, 0.6]], '#97a587', '#83946f');
    trees(ctx, far, Array.from({ length: 22 }, (_, i) => [i * 45 + G.hash(i, 3) * 22, 6, 0.26, 'pine']));
    G.poly(ctx, [220, 330, 300, 268, 390, 236, 580, 232, 680, 262, 770, 330]);
    G.fill(ctx, '#7f9160');
    G.poly(ctx, [580, 232, 680, 262, 770, 330, 610, 330]);
    G.fill(ctx, '#6d8052');
    hill(ctx, 318, [[700, 9, 0.4], [240, 3, 0.1]], '#7f9a5b', '#4e6a3a');
    road(ctx, 480, 300, 17, 520, 150);
    // The fort: the keep behind, the wall, its towers and the gate.
    G.tower(ctx, 430, 236, 1.7, 62, 14, 'slate', 'flat');
    G.tower(ctx, 536, 238, 1.7, 52, 14, 'slate');
    G.cityWall(ctx, 306, 298, 654, 2, 34);
    for (const x of [306, 654]) G.tower(ctx, x, 302, 2, 54, 15, 'slate', 'flat');
    for (const x of [440, 520]) G.tower(ctx, x, 304, 1.9, 58, 14, 'slate', 'flat');
    G.rrect(ctx, 458, 244, 44, 60, 20);
    G.fillLine(ctx, v.key === 'compromise' ? '#d9b878' : '#3f3024', 3);
    if (v.key !== 'compromise') {
      ctx.strokeStyle = '#6b5136';
      ctx.lineWidth = 2.4;
      for (let x = 466; x < 502; x += 9) {
        ctx.beginPath();
        ctx.moveTo(x, 250);
        ctx.lineTo(x, 303);
        ctx.stroke();
      }
    }
    tufts(ctx, 330, 520, 60, 21, '#88a35c', '#56713d');
    v.mine.slice(0, 5).forEach((L, i) => {
      stand(ctx, 128 + i * 58, 362 + (i % 2) * 12, L, 'right', 3.5, 'guard');
    });
    guards(v.owner, 2).forEach((L, i) => {
      stand(ctx, 560 + i * 62, 344, L, 'left', 2.9, 'guard');
    });
    if (v.key === 'compromise') guards(v.other, 1).forEach((L) => {
      stand(ctx, 690, 346, L, 'left', 2.9, 'guard');
    });
    riding(ctx, 796, 390, v.hero, 'left', 3.6);
    shade(ctx);
  }

  function home(ctx, v) {
    sky(ctx, EVENING);
    G.glow(ctx, 770, 240, 240, 0.6, '255,226,166');
    const far = hill(ctx, 268, [[520, 12, 0.7], [210, 4, 0.2]], '#93a17c', '#7f8f66');
    trees(ctx, far, Array.from({ length: 18 }, (_, i) => [i * 54 + G.hash(i, 8) * 26, 6, 0.3, i % 3 ? 'broad' : 'pine']));
    hill(ctx, 306, [[800, 7, 0.1], [300, 3, 0.5]], '#869a5a', '#4d6338');
    road(ctx, 640, 306, 15, 560, 140);
    const C = G.realm(v.crown).culture;
    const M = G.story.materialsOf(C);
    const house = (x, y, s, o) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      G.building(ctx, { x: 0, y: 0, w: 74, h: 34, d: 34, wall: 'plaster', roof: 'thatch', form: 'gable', chimney: 0.5, windows: 2, door: 'center', beams: true, wallColor: M.wall.other, roofColor: M.roof.other, ...o }, 0, 0.8);
      ctx.restore();
    };
    house(150, 318, 1.75, { form: 'gable', roof: M.roof.thatch ? 'thatch' : 'shingle' });
    house(330, 306, 1.35, { form: 'end', w: 56, h: 36 });
    house(864, 322, 1.8, { roof: M.roof.thatch ? 'thatch' : 'shingle' });
    trees(ctx, () => 0, [[36, 330, 0.95], [246, 306, 0.6], [954, 336, 0.9], [746, 304, 0.55]]);
    G.well(ctx, 452, 330, 1.7);
    tufts(ctx, 340, 520, 46, 33, '#8fa25d', '#566b3a');
    G.wagon(ctx, 262, 376, 2.5, 1, 0);
    stand(ctx, 344, 374, v.driver, 'right', 3.9);
    stand(ctx, 420, 380, v.giver, 'right', 3.9);
    if (v.witness) stand(ctx, 500, 372, v.witness, 'right', 3.9);
    riding(ctx, 676, 388, calm(v.hero), 'left', 3.7);
    v.mine.slice(0, 2).forEach((L, i) => {
      stand(ctx, 792 + i * 62, 372 + i * 8, L, 'left', 3.5, 'guard');
    });
    shade(ctx);
  }

  function open(ctx, v) {
    sky(ctx, DAY);
    const far = hill(ctx, 250, [[430, 14, 0.4], [180, 5, 0.1]], '#9aab8c', '#86987a');
    trees(ctx, far, Array.from({ length: 24 }, (_, i) => [i * 41 + G.hash(i, 5) * 20, 5, 0.24, 'pine']));
    G.tower(ctx, 118, 262, 0.9, 52, 13, 'slate', 'flat');
    G.cityWall(ctx, 118, 262, 196, 0.9, 26);
    G.tower(ctx, 196, 262, 0.9, 52, 13, 'slate', 'flat');
    G.cityWall(ctx, 780, 256, 846, 0.9, 26);
    G.tower(ctx, 780, 257, 0.9, 50, 13, 'slate', 'flat');
    G.tower(ctx, 846, 257, 0.9, 50, 13, 'slate', 'flat');
    hill(ctx, 296, [[760, 11, 0.55], [260, 4, 0.2]], '#8ca564', '#4f6d3c');
    // The road between the two forts, from side to side.
    for (const [colour, k] of [['#8f7d54', 5], ['#d3ba86', 0]]) {
      G.poly(ctx, [0, 350 - k, 300, 336 - k, 660, 338 - k, W, 348 - k, W, 412 + k, 640, 404 + k, 300, 402 + k, 0, 416 + k]);
      G.fill(ctx, colour);
    }
    trees(ctx, () => 0, [[46, 330, 1], [252, 322, 0.7], [604, 318, 0.62], [926, 332, 1.05]]);
    tufts(ctx, 424, 530, 40, 44, '#8fa960', '#56743f');
    guards(v.crown, 2).forEach((L, i) => {
      stand(ctx, 190 + i * 70, 372 + i * 8, L, 'right', 3.7, 'guard');
    });
    G.wagon(ctx, 420, 392, 3.1, 1, 0);
    stand(ctx, 512, 390, v.driver, 'right', 3.9);
    guards(v.rival, 2).forEach((L, i) => {
      stand(ctx, 596 + i * 66, 372 + i * 8, L, 'left', 3.7, 'guard');
    });
    riding(ctx, 866, 392, calm(v.hero), 'left', 3.5);
    shade(ctx);
  }

  const FIRE = [480, 372];
  function fire(ctx, v) {
    sky(ctx, NIGHT);
    for (let i = 0; i < 90; i++) {
      const s = 0.6 + G.hash(i, 2) * 1.1;
      ctx.fillStyle = `rgba(240,236,214,${(0.35 + G.hash(i, 6) * 0.55).toFixed(2)})`;
      ctx.fillRect(G.hash(i, 1) * W, G.hash(i, 4) * 230, s, s);
    }
    G.glow(ctx, 760, 84, 90, 0.35, '232,232,214');
    G.ellipse(ctx, 760, 84, 19, 19);
    G.fill(ctx, '#ece6cd');
    const far = hill(ctx, 268, [[480, 13, 0.3], [170, 5, 0.8]], '#2b3a42', '#25333a');
    trees(ctx, far, Array.from({ length: 20 }, (_, i) => [i * 50 + G.hash(i, 7) * 22, 6, 0.42, 'pine']));
    const haze = ctx.createLinearGradient(0, 180, 0, 300);
    haze.addColorStop(0, 'rgba(16,26,40,0)');
    haze.addColorStop(1, 'rgba(16,26,40,0.6)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 180, W, 140);
    hill(ctx, 306, [[700, 6, 0.2], [230, 3, 0.6]], '#39472f', '#1a2419');
    const shelter = (x, y, s, colour) => {
      G.poly(ctx, [x - 62 * s, y, x, y - 74 * s, x + 62 * s, y]);
      G.fillLine(ctx, colour, 2);
      G.poly(ctx, [x, y - 74 * s, x + 62 * s, y, x + 92 * s, y - 10 * s, x + 34 * s, y - 76 * s]);
      G.fillLine(ctx, G.tone(colour, -0.28), 2);
      G.poly(ctx, [x - 15 * s, y, x, y - 50 * s, x + 15 * s, y]);
      G.fill(ctx, '#1c1713');
    };
    shelter(150, 326, 1.35, '#8b7a58');
    shelter(806, 322, 1.25, '#7d6e52');
    shelter(320, 310, 0.85, '#71654d');
    G.glow(ctx, FIRE[0], FIRE[1] - 20, 330, 0.5, '255,178,92');
    tufts(ctx, 330, 420, 26, 61, '#5d6b3d', '#37452a');
    // Round the fire: you, whoever rides with you, then the oldest of your soldiers.
    const seats = [[596, 384, 'left'], [262, 382, 'right'], [688, 372, 'left'], [186, 366, 'right'], [768, 390, 'left']];
    stand(ctx, 366, 388, calm(v.hero), 'right', 4.1, 'hero');
    const around = [...v.fire, ...v.mine.map((L) => ({ L, role: 'guard' }))];
    if (v.empty) {
      // The place left for Mara: her blanket, a cup, and nobody.
      const [x, y] = [596, 384];
      seats.shift();
      G.ellipse(ctx, x + 4, y + 2, 46, 9);
      G.fill(ctx, 'rgba(10,12,10,0.4)');
      G.poly(ctx, [x - 40, y - 6, x + 30, y - 12, x + 46, y - 3, x - 26, y + 5]);
      G.fillLine(ctx, '#6d6a48', 1.8);
      G.rrect(ctx, x + 22, y - 19, 24, 13, 6);
      G.fillLine(ctx, '#86835c', 1.8);
      G.rrect(ctx, x - 54, y - 11, 9, 12, 2);
      G.fillLine(ctx, '#b99a63', 1.4);
    }
    seats.forEach(([x, y, face], i) => {
      if (around[i]) stand(ctx, x, y, calm(around[i].L), face, 3.8, around[i].role);
    });
    ctx.save();
    ctx.translate(...FIRE);
    for (const a of [-0.32, 0.3, 0.02]) {
      ctx.save();
      ctx.rotate(a);
      G.rrect(ctx, -27, -5, 54, 9, 4);
      G.fillLine(ctx, '#5d4129', 1.6);
      ctx.restore();
    }
    ctx.restore();
    for (let i = -3; i <= 3; i++) G.rock(ctx, FIRE[0] + i * 13, FIRE[1] + 11 - Math.abs(i) * 1.4, 0.42, i + 9);
    shade(ctx);
  }

  /** The quiet lower part, where the words stand, and a soft edge at the top. */
  function shade(ctx) {
    const low = ctx.createLinearGradient(0, 372, 0, H);
    for (const [at, a] of [[0, 0], [0.3, 0.72], [0.55, 0.9], [1, 0.96]]) low.addColorStop(at, `rgba(14,20,32,${a})`);
    ctx.fillStyle = low;
    ctx.fillRect(0, 372, W, H - 372);
    const top = ctx.createLinearGradient(0, 0, 0, 90);
    top.addColorStop(0, 'rgba(14,20,32,0.62)');
    top.addColorStop(1, 'rgba(14,20,32,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 90);
  }

  // ---- What moves ----

  function flames(ctx, t) {
    const [x, y] = FIRE;
    G.glow(ctx, x, y - 22, 120 + Math.sin(t * 9) * 5, 0.42, '255,190,96');
    for (const [dx, h, w, c] of [[-13, 40, 11, '#d9702f'], [13, 36, 11, '#d9702f'], [0, 58, 14, '#ee9a40'], [-5, 34, 9, '#f8c763'], [5, 26, 7, '#ffe9ad']]) {
      const sway = Math.sin(t * 6 + dx) * 4;
      const high = h * (0.92 + Math.sin(t * 8 + dx * 2) * 0.08);
      ctx.beginPath();
      ctx.moveTo(x + dx - w, y - 2);
      ctx.quadraticCurveTo(x + dx - w, y - high * 0.5, x + dx + sway, y - high);
      ctx.quadraticCurveTo(x + dx + w, y - high * 0.5, x + dx + w, y - 2);
      ctx.closePath();
      G.fill(ctx, c);
    }
  }
  function smoke(ctx, x, y, t, n) {
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.1 + i / 5 + n * 0.17) % 1;
      G.ellipse(ctx, x + k * 24 + Math.sin(k * 6 + n) * 3, y - k * 62, 3 + k * 9, 2.6 + k * 7);
      ctx.fillStyle = `rgba(238,230,212,${(0.32 * (1 - k)).toFixed(3)})`;
      ctx.fill();
    }
  }
  function life(ctx, kind, v, t) {
    if (kind === 'tent') {
      G.banner(ctx, 222, 338, 5.4, v.crown, t * 0.3, 34);
      G.banner(ctx, 652, 338, 5, v.rival, t * 0.3 + 2, 34);
    }
    if (kind === 'fort') {
      if (v.key === 'compromise') {
        G.banner(ctx, 306, 196, 3.2, v.crown, t * 0.7, 28);
        G.banner(ctx, 654, 196, 3.2, v.rival, t * 0.7 + 2, 28);
      } else for (const [x, y, s] of [[306, 196, 2.4], [654, 196, 2.4], [430, 134, 4]]) G.banner(ctx, x, y, s, v.owner, t * 0.7 + x, 28);
    }
    if (kind === 'road') {
      G.banner(ctx, 96, 384, 3.6, v.crown, t * 0.7, 40);
      G.banner(ctx, 716, 384, 3.6, v.rival, t * 0.7 + 2, 40);
    }
    if (kind === 'fire') flames(ctx, t);
    if (kind === 'home') for (const [i, [x, y]] of [[150, 206], [864, 210]].entries()) smoke(ctx, x, y, t, i);
  }

  const PAINT = { tent, fort, home, road: open, fire };

  /** What the pictures need, once for a reading. @param {any} c @param {string} key @param {any} s the tale's `scene` */
  function cast(c, key, s = {}) {
    const k = CL.story.castOf(c);
    const owner = key === 'rival' ? k.rival : k.crown;
    return {
      key, crown: k.crown, rival: k.rival, owner, other: owner === k.crown ? k.rival : k.crown,
      hero: heroLook(c),
      crownAgent: person('crown_agent', c, k.crown),
      rivalAgent: person('rival_agent', c, k.rival),
      driver: person('opening_driver', c),
      giver: person('opening_giver', c),
      witness: s.witness === false ? null : person('opening_witness', c),
      mine: mine(c, 6),
      fire: (s.fire || []).map((id) => ({ L: G.fig.companionLook(id), role: 'local' })),
      empty: Boolean(s.empty),
    };
  }

  /** A picture painted at `k` real pixels a unit, to keep: a canvas. */
  function paint(kind, v, k) {
    const cv = root.document.createElement('canvas');
    [cv.width, cv.height] = [Math.round(W * k), Math.round(H * k)];
    const ctx = cv.getContext('2d');
    ctx.scale(k, k);
    PAINT[kind](ctx, v);
    return cv;
  }

  G.ending = { W, H, WORDS, cast, paint, life };
})(typeof window !== 'undefined' ? window : globalThis);
