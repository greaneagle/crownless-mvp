/* Crownless story moments (P17-06): a small painted scene above a conversation's words, drawn in code with
 * the art kit's own figures. A dialogue node names one (`moment`, data/dialogue.js). The freed driver:
 *   bound     on their knees at the post, the hero come up to them
 *   standing  on their feet, the ropes on the grass, a hand held out
 *   letter    the sealed letter handed over
 *   lands     (P17-09) the two crowns' lands, the fort they both want and the towns of the letter's story
 *   first     (P17-17) before the giver's first words: each kingdom's own picture
 *   yield     (P17-17) the last robber on his knees, his club in the grass
 *   cart, camp, bread   (P17-29) the driver, the witness and the giver, met again on the road
 * Drawing only: it reads the campaign and changes nothing. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const [W, H] = [420, 112];
  const GROUND = 92;
  const POST = 286;
  const HERO = 168;

  /** What each shows, for a screen reader. */
  const WORDS = {
    first: '{opening:picture}',
    yield: 'The last robber on his knees, his club in the grass, and you before him.',
    bound: '{Cast:driver.short} on {cast:driver.his} knees, tied to a post, and you beside {cast:driver.him}.',
    standing: '{Cast:driver.short} on {cast:driver.his} feet again, thanking you.',
    letter: '{Cast:driver.short} holds out a sealed letter to you.',
    cart: '{Cast:driver.short} beside the cart, on the road.',
    camp: '{Cast:witness.short} beside your fire, in camp.',
    bread: '{Cast:giver.short} with bread and linen, come a long way to find you.',
    lands: 'A small map: the lands of {cast:crown} and of {cast:rival}, and {cast:fort.place}, which both want.',
  };

  const SNOW = { sky: [[0, '#7d8b98'], [0.6, '#b9c2c6'], [1, '#d9dcd8']], hills: ['#aab4b4', '#c3cbc9', '#dfe4e2'] };
  function ground(ctx, land = null) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    for (const [at, c] of land?.sky || [[0, '#6f8791'], [0.6, '#c3b48c'], [1, '#e2c88f']]) sky.addColorStop(at, c);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const hill = (base, high, len, at, colour) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, base + Math.sin((x / len + at) * Math.PI * 2) * high);
      ctx.lineTo(W, H);
      ctx.closePath();
      G.fill(ctx, colour);
    };
    const [far, mid, close] = land?.hills || ['#8b9779', '#77875f', '#6c7d4c'];
    hill(56, 7, 300, 0.1, far);
    hill(66, 5, 210, 0.55, mid);
    hill(76, 2, 420, 0.3, close);
  }

  function fire(ctx, x, y, t) {
    G.glow(ctx, x, y - 6, 46, 0.42, '255,190,96');
    for (const a of [-0.3, 0.32]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = '#5b4028';
      ctx.fillRect(-10, -2, 20, 4);
      ctx.restore();
    }
    for (const [dx, h, c] of [[-4, 13, '#e8863a'], [4, 11, '#e8863a'], [0, 17, '#f4b451'], [0, 9, '#ffe49a']]) {
      const sway = Math.sin(t * 7 + dx) * 1.4;
      G.poly(ctx, [x + dx - 4, y - 1, x + dx + sway, y - h, x + dx + 4, y - 1]);
      G.fill(ctx, c);
    }
  }

  function post(ctx) {
    ctx.fillStyle = '#4e3823';
    ctx.fillRect(POST + 6, GROUND - 52, 8, 54);
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(POST + 6, GROUND - 52, 3, 54);
  }

  function rope(ctx, points) {
    ctx.strokeStyle = '#d9c08c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }

  function letter(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#f2e6c4';
    ctx.strokeStyle = '#6b5330';
    ctx.lineWidth = 0.8;
    ctx.fillRect(-9, -6, 18, 12);
    ctx.strokeRect(-9, -6, 18, 12);
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(0, 1);
    ctx.lineTo(9, -6);
    ctx.stroke();
    G.ellipse(ctx, 0, 1.5, 3, 3);
    G.fill(ctx, '#a32f2a');
    ctx.restore();
  }

  const ease = (k) => k * k * (3 - 2 * k);
  let looks = { key: null, hero: null, driver: null };

  /** The two people as they look elsewhere: the hero in their own gear, the driver as their portrait. */
  function people(c) {
    const key = `${c.startRealm}:${c.equipment.head}:${c.equipment.hands}:${c.equipment.feet}`;
    if (looks.key !== key || looks.of !== c) {
      const as = CL.story.lookOf(CL.content.get('dialogue', 'opening_driver'), c);
      looks = {
        key, of: c,
        hero: G.fig.heroFrom(c.character, c.equipment, { which: CL.gear.bestLoadout(c), campaign: c }),
        driver: G.town.personLook({ id: 'opening_driver', role: as.role, gender: as.gender, figure: as.figure }, c.startRealm),
      };
    }
    return looks;
  }

  // ---- P17-29: met again on the road ----

  const AGAIN = { cart: 'opening_driver', camp: 'opening_witness', bread: 'opening_giver' };
  let again = { key: null, L: null };
  function someone(c, kind) {
    if (again.key !== kind || again.of !== c) {
      const id = AGAIN[kind];
      const as = CL.story.lookOf(CL.content.get('dialogue', id), c);
      again = { key: kind, of: c, L: G.town.personLook({ id, role: as.role, gender: as.gender, figure: as.figure }, c.startRealm) };
    }
    return again.L;
  }
  function met(ctx, kind, t, c, art) {
    const near = ease(Math.min(1, t / 0.9));
    const walking = near > 0 && near < 1 ? 1 : 0;
    if (kind === 'cart') G.wagon(ctx, 326, GROUND + 6, 1.7, -1, near * 2);
    if (kind === 'camp') fire(ctx, 236, GROUND + 6, t);
    if (kind === 'bread') {
      G.crate(ctx, 312, GROUND + 5, 1.1);
      G.barrel(ctx, 336, GROUND + 7, 1.1);
      for (const [x, y] of [[306, -17], [316, -18]]) {
        G.ellipse(ctx, x, GROUND + y, 7, 4);
        G.fillLine(ctx, '#c98f4a', 1);
      }
    }
    const [from, to] = kind === 'camp' ? [176, 182] : [150, 196];
    G.fig.figure(ctx, from + (to - from) * near, GROUND + 6, people(c).hero, { face: 'right', walk: t * 8, move: walking, t, scale: 1.75, art, role: 'hero' });
    G.fig.figure(ctx, kind === 'camp' ? 290 : 256, GROUND + 6, someone(c, kind), { face: 'left', walk: 0, move: 0, t, scale: 1.75, art, role: 'local' });
  }

  // ---- P17-17: each kingdom's first picture, and the robber who yields ----

  /** Anyone of the opening, or of the village, as they look in its streets. */
  let crowd = { of: null, looks: {} };
  function lookFor(c, id) {
    if (crowd.of !== c) crowd = { of: c, looks: {} };
    const look = () => {
      if (id.startsWith('opening_')) {
        const as = CL.story.lookOf(CL.content.get('dialogue', id), c);
        return G.town.personLook({ id, role: as.role, gender: as.gender, figure: as.figure }, c.startRealm);
      }
      if (id === 'robber') return { ...G.town.personLook({ id: 'q0_robber', role: 'townsman' }, c.startRealm), hat: null, tunic: '#5d5245', legs: '#4c4238' };
      const n = Object.values(CL.content.table('town_hubs')).find((h) => h.settlement === CL.story.castOf(c).start)?.npcs[Number(id)];
      return G.town.personLook({ ...n, role: n?.role || 'townsman' }, c.startRealm);
    };
    crowd.looks[id] ||= look();
    return crowd.looks[id];
  }
  function stand(ctx, c, id, x, face, t, art, pose = {}) {
    G.fig.figure(ctx, x, GROUND + 6 + (pose.dy || 0), lookFor(c, id), { face, walk: 0, move: 0, t, scale: 1.75, art, role: 'local', ...pose });
  }
  /** Water over the ground from `x0` to `x1`, and its ripples. */
  function water(ctx, x0, x1, y, t) {
    ctx.fillStyle = '#6d7560';
    ctx.fillRect(x0, y, x1 - x0, H - y);
    ctx.strokeStyle = '#a9b09a';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const x = x0 + ((i * 53 + t * 5) % (x1 - x0));
      const yy = y + 5 + ((i * 7) % Math.max(6, H - y - 8));
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.lineTo(Math.min(x1, x + 12), yy);
      ctx.stroke();
    }
  }
  const sack = (ctx, x, y, s = 1) => {
    G.poly(ctx, [x - 8 * s, y, x - 9 * s, y - 9 * s, x - 4 * s, y - 14 * s, x + 4 * s, y - 14 * s, x + 9 * s, y - 9 * s, x + 8 * s, y]);
    G.fillLine(ctx, '#d8cba6', 1);
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - 4 * s, y - 13 * s, 8 * s, 2 * s);
  };
  const plank = (ctx, x, y, w) => {
    ctx.fillStyle = '#5b4028';
    for (const dx of [6, w - 11]) ctx.fillRect(x + dx, y, 5, 18);
    G.rrect(ctx, x, y - 4, w, 7, 1.5);
    G.fillLine(ctx, '#8a643c', 1);
  };
  const horse = (ctx, x, y, face, t, move, art, s = 1.5) => G.fig.horse(ctx, x, y, { coat: '#8a6a4a', mane: '#4a382a' }, { face, hface: face, t, walk: t * 6, move, scale: s, art }, () => {});

  const FIRST = {
    // The horse comes home by itself, as far as the barn.
    valedorn(ctx, c, t, art) {
      const k = ease(Math.min(1, t / 3.4));
      ctx.fillStyle = '#5b4028';
      for (const x of [34, 92]) ctx.fillRect(x, GROUND - 44, 7, 48); // the gate
      ctx.fillRect(30, GROUND - 47, 73, 6);
      const x = 62 + 122 * k;
      G.wagon(ctx, x, GROUND + 7, 1.55, 1, k * 6, '#c9b88e');
      horse(ctx, x + 70, GROUND + 7, 'right', t, k > 0 && k < 1 ? 0.8 : 0, art);
      stand(ctx, c, 'opening_giver', 344, 'left', t, art);
    },
    // The page with one line left empty.
    aurelian(ctx, c, t, art) {
      G.story.masonry(ctx, 30, GROUND - 24, 34, 28, '#a39d8c', 8, 3, 'weathered');
      G.rrect(ctx, 40, GROUND - 66, 14, 43, 5);
      G.fillLine(ctx, '#a39d8c', 1);
      G.ellipse(ctx, 47, GROUND - 71, 7, 7);
      G.fillLine(ctx, '#a39d8c', 1);
      stand(ctx, c, 'opening_giver', 118, 'right', t, art);
      plank(ctx, 138, GROUND - 14, 44);
      ctx.save(); // the ledger, seen close
      ctx.translate(206, 10);
      G.rrect(ctx, -4, -4, 188, 94, 3);
      G.fillLine(ctx, '#6b4428', 1.4);
      for (const x of [0, 91]) {
        ctx.fillStyle = '#f2e6c4';
        ctx.fillRect(x, 0, 89, 86);
      }
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 12; i++) {
        const [px, y] = [i < 6 ? 8 : 99, 13 + (i % 6) * 12];
        const empty = i === 9;
        ctx.strokeStyle = empty ? '#b5811f' : '#5b4a38';
        ctx.globalAlpha = empty ? 0.55 + 0.25 * Math.sin(t * 2.4) : 0.8;
        ctx.beginPath();
        if (empty) ctx.rect(px - 3, y - 6, 78, 10);
        else for (let x = 0; x < 52 + ((i * 17) % 20); x += 9) {
          ctx.moveTo(px + x, y);
          ctx.lineTo(px + x + 6, y - ((i + x) % 3));
        }
        ctx.stroke();
      }
      ctx.restore();
    },
    // Boots, a pair of heels dragged between them, and blood.
    hrothmark(ctx, c, t, art) {
      G.wagon(ctx, 92, GROUND + 2, 1.55, -1, 0, '#b9ad92');
      for (let i = 0; i < 9; i++) {
        const [x, y] = [138 + i * 30, GROUND + 6 - i * 1.5];
        for (const dy of [-5, 11]) {
          G.ellipse(ctx, x + (dy > 0 ? 9 : 0), y + dy, 4.5, 2.2);
          G.fill(ctx, '#8d9a9c');
        }
      }
      ctx.strokeStyle = '#98a5a6';
      ctx.lineWidth = 2.4;
      for (const dy of [1, 6]) {
        ctx.beginPath();
        ctx.moveTo(136, GROUND + 6 + dy);
        ctx.lineTo(W, GROUND - 7 + dy);
        ctx.stroke();
      }
      for (const [x, y] of [[176, 104], [224, 101], [229, 104], [290, 99], [352, 97], [357, 94], [404, 95]]) {
        G.ellipse(ctx, x, y, 2.6, 1.6);
        G.fill(ctx, '#a3302a');
      }
      stand(ctx, c, 'opening_giver', 196, 'right', t, art, { dy: -8 });
      stand(ctx, c, 'opening_witness', 250, 'right', t, art, { dy: -9 });
      ctx.fillStyle = '#ffffffcc';
      for (let i = 0; i < 26; i++) ctx.fillRect((i * 97 + Math.sin(t + i) * 8) % W, (i * 41 + t * 12) % H, 1.8, 1.8);
    },
    // The cart half sunk at the landing.
    vessaro(ctx, c, t, art) {
      const bob = Math.sin(t * 1.3) * 1.2;
      horse(ctx, 250, GROUND + 5, 'right', t, 0, art);
      ctx.save();
      ctx.translate(140, GROUND + 12 + bob * 0.4);
      ctx.rotate(-0.3);
      G.wagon(ctx, 0, 0, 1.6, -1, 0, '#b6a987');
      ctx.restore();
      stand(ctx, c, 'opening_witness', 206, 'right', t, art, { dy: 5 });
      water(ctx, 0, 232, GROUND - 5, t);
      for (const [x, y, s] of [[40, 101, 1], [78, 108, 1.1], [190, 110, 0.9]]) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 20, 0, 40, y + bob);
        ctx.clip();
        G.story.barrel(ctx, x, y + 8 + bob, s, 'weathered');
        ctx.restore();
      }
      G.poly(ctx, [232, GROUND - 5, 244, GROUND + 2, 238, H, 232, H]);
      G.fill(ctx, '#6b5d44');
      stand(ctx, c, 'opening_giver', 348, 'left', t, art);
    },
    // One pull of the rope, and everyone listens.
    ostrand(ctx, c, t, art) {
      for (const [x, y, rx, ry] of [[60, 90, 20, 8], [58, 79, 15, 7], [62, 69, 11, 6], [60, 61, 7, 5]]) { // the cairn
        G.ellipse(ctx, x, y, rx, ry);
        G.fillLine(ctx, '#8f8d84', 1);
      }
      const swing = Math.sin(t * 5) * 0.5 * Math.exp(-t * 0.7);
      ctx.fillStyle = '#4e3823';
      ctx.fillRect(108, GROUND - 74, 7, 78);
      ctx.fillRect(108, GROUND - 74, 40, 6);
      ctx.save();
      ctx.translate(138, GROUND - 67);
      ctx.rotate(swing);
      G.poly(ctx, [-4, 0, 4, 0, 7, 13, 11, 19, -11, 19, -7, 13]);
      G.fillLine(ctx, '#b5893c', 1.2);
      G.ellipse(ctx, 0, 21, 3, 3);
      G.fill(ctx, '#6b4f22');
      ctx.restore();
      rope(ctx, [[138 + swing * 14, GROUND - 46], [150, GROUND - 22]]);
      stand(ctx, c, 'opening_giver', 158, 'left', t, art);
      for (const [id, x] of [['0', 236], ['1', 268], ['3', 318], ['opening_witness', 368]]) stand(ctx, c, id, x, 'left', t, art, { dy: x % 3 });
    },
    // Five of them round the table, until they see you.
    saltreach(ctx, c, t, art) {
      const quiet = t > 2.6;
      const at = [['0', 126, 'right'], ['1', 172, 'right'], ['opening_giver', 214, 'down'], ['2', 262, 'left'], ['3', 306, 'left']];
      for (const [i, [id, x, face]] of at.entries()) stand(ctx, c, id, x, quiet ? 'down' : face, t, art, { dy: -4 - (i % 2) * 2 + (quiet ? 0 : Math.max(0, Math.sin(t * 7 + i * 2)) * -2.5) });
      plank(ctx, 128, GROUND - 4, 172);
      for (const [x, s] of [[150, 1], [172, 0.85], [252, 0.9], [276, 1.05]]) sack(ctx, x, GROUND - 8, s);
      const bang = quiet ? 0 : Math.max(0, Math.sin(t * 9)) * 7; // the spoon
      ctx.save();
      ctx.translate(206, GROUND - 6 - bang);
      ctx.rotate(-0.5 - bang * 0.05);
      G.rrect(ctx, 0, -1.2, 13, 2.4, 1);
      G.fillLine(ctx, '#a07a4a', 0.8);
      G.ellipse(ctx, 15, 0, 3.4, 2.4);
      G.fillLine(ctx, '#a07a4a', 0.8);
      ctx.restore();
      if (!quiet) for (const [i, [, x]] of at.entries()) {
        const a = Math.max(0, Math.sin(t * 7 + i * 2));
        ctx.strokeStyle = `rgba(60,45,30,${a * 0.8})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const side = i < 2 ? 1 : i > 2 ? -1 : 0; // the noise of it, from the mouth
        for (const d of [-5, 0, 5]) {
          if (side) {
            ctx.moveTo(x + side * 17, 46 + d * 0.5);
            ctx.lineTo(x + side * 22, 46 + d);
          } else {
            ctx.moveTo(x + d * 0.8, 20);
            ctx.lineTo(x + d * 1.4, 14);
          }
        }
        ctx.stroke();
      }
    },
  };

  /** The last robber, done: on his knees, the club beside him. */
  function yielded(ctx, t, c, art) {
    G.fig.figure(ctx, 176, GROUND + 6, people(c).hero, { face: 'right', walk: 0, move: 0, t, scale: 1.75, art, role: 'hero' });
    const k = ease(Math.min(1, t / 0.7));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, GROUND + 9);
    ctx.clip();
    stand(ctx, c, 'robber', 262, 'left', t, art, { dy: 17 * k });
    ctx.restore();
    ctx.save(); // the club
    ctx.translate(228, GROUND + 9);
    ctx.rotate(0.12);
    G.rrect(ctx, -11, -2, 22, 4, 2);
    G.fillLine(ctx, '#7a5a38', 1);
    ctx.restore();
  }

  // ---- P17-09: the two crowns' lands ----

  const CELL = 4; // px: how fine the land is sampled
  const LABEL = 15; // px: read at a phone's half size
  let drawnLands = null; // the last map painted: { key, cv }

  /** What the small map shows: { crown, rival, fort, home, far }, from the cast as the realms stand now. */
  function landsOf(c) {
    const k = CL.story.castOf(c);
    const S = CL.content.table('settlements');
    return { crown: k.crown, rival: k.rival, fort: S[k.fort], home: S[k.home], far: S[k.rival_town] };
  }

  function paintLands(ctx, c) {
    const L = landsOf(c);
    const aspect = CL.world.map().aspect ?? 1;
    const places = Object.values(CL.content.table('settlements')).filter((s) => Number.isFinite(s.mapX));
    const three = [L.fort, L.home, L.far];
    const xs = three.map((s) => s.mapX);
    const ys = three.map((s) => s.mapY * aspect);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // The three places in view, with room for their names.
    const k = Math.min((W - 170) / Math.max(1, x1 - x0), (H - 54) / Math.max(1, y1 - y0));
    const at = (s) => [W / 2 + (s.mapX - (x0 + x1) / 2) * k, H / 2 - 5 + (s.mapY * aspect - (y0 + y1) / 2) * k];
    const near = places.map((s) => ({ p: at(s), owner: CL.realm.owner(s.id, c) }));
    const colour = { [L.crown]: CL.realm.faction(L.crown).color, [L.rival]: CL.realm.faction(L.rival).color };
    const landAt = (x, y) => {
      let [best, d] = [null, Infinity];
      for (const s of near) {
        const e = (s.p[0] - x) ** 2 + (s.p[1] - y) ** 2;
        if (e < d) [best, d] = [s, e];
      }
      return best?.owner;
    };
    ctx.fillStyle = '#d9c79c';
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += CELL) {
      for (let x = 0; x < W; x += CELL) {
        const f = landAt(x + CELL / 2, y + CELL / 2);
        if (!colour[f]) continue;
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = colour[f];
        ctx.fillRect(x, y, CELL, CELL);
        ctx.globalAlpha = 0.85; // the border, inked
        ctx.fillStyle = '#4a3320';
        if (x && landAt(x - CELL / 2, y + CELL / 2) !== f) ctx.fillRect(x - 0.75, y, 1.5, CELL);
        if (y && landAt(x + CELL / 2, y - CELL / 2) !== f) ctx.fillRect(x, y - 0.75, CELL, 1.5);
      }
    }
    ctx.globalAlpha = 1;
    const taken = []; // boxes with words or a building in them
    const free = (b) => b[0] >= 2 && b[1] >= 2 && b[2] <= W - 2 && b[3] <= H - 2 && !taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    for (const s of three) {
      const [x, y] = at(s);
      taken.push([x - 14, y - 17, x + 14, y + 8]);
    }
    /** A place's name where there is room: below it, beside it, or above. */
    const name = (s, big) => {
      const [px, py] = at(s);
      ctx.font = `bold ${LABEL}px ${CL.settings.FACES.title}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const half = ctx.measureText(s.name).width / 2 + 4;
      const box = ([x, y]) => [x - half, y - 9, x + half, y + 9];
      const tries = [[px, py + (big ? 21 : 16)], [px + half + 17, py - 4], [px - half - 17, py - 4], [px, py - 28]];
      const open = tries.filter((t) => free(box(t)));
      const own = landAt(px, py);
      const [cx, y] = open.find((t) => landAt(...t) === own) || open[0] || [Math.max(half, Math.min(W - half, px)), py + 18];
      taken.push(box([cx, y]));
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#efe0b8';
      ctx.strokeText(s.name, cx, y);
      ctx.fillStyle = '#2c1d10';
      ctx.fillText(s.name, cx, y);
    };
    for (const s of [L.home, L.far]) {
      const [x, y] = at(s);
      ctx.fillStyle = '#2c1d10';
      ctx.fillRect(x - 6, y - 5, 12, 9);
      G.poly(ctx, [x - 8, y - 5, x, y - 12, x + 8, y - 5]);
      G.fill(ctx, '#7a4a2a');
    }
    // The fort both want: a keep with two towers, in a gold ring.
    const [x, y] = at(L.fort);
    ctx.beginPath();
    ctx.arc(x, y - 3, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#f3dfa6';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#b5811f';
    ctx.stroke();
    ctx.fillStyle = '#4b4238';
    ctx.fillRect(x - 9, y - 7, 18, 11);
    for (const dx of [-10, 4]) ctx.fillRect(x + dx, y - 12, 6, 16);
    name(L.fort, true);
    name(L.home, false);
    name(L.far, false);
    // Whose land is whose, in the roomiest part of each.
    for (const f of [L.crown, L.rival]) {
      const text = CL.realm.faction(f).short.toUpperCase();
      ctx.font = `bold ${LABEL - 2}px ${CL.settings.FACES.title}`;
      const half = ctx.measureText(text).width / 2 + 3;
      let best = null;
      for (let y = 12; y <= H - 12; y += CELL) {
        for (let x = half; x <= W - half; x += CELL * 2) {
          if (!free([x - half, y - 9, x + half, y + 9]) || [-half, 0, half].some((d) => landAt(x + d, y) !== f)) continue;
          const d = Math.min(...three.map((s) => Math.hypot(at(s)[0] - x, at(s)[1] - y)));
          if (!best || Math.abs(d - 90) < best.d) best = { x, y, d: Math.abs(d - 90) };
        }
      }
      if (!best) continue;
      taken.push([best.x - half, best.y - 9, best.x + half, best.y + 9]);
      ctx.fillStyle = '#2c1d10b0';
      ctx.fillText(text, best.x, best.y);
    }
  }

  /** The map, painted once for how things stand. */
  function lands(ctx, c) {
    const L = landsOf(c);
    const key = [L.crown, L.rival, L.fort.id, L.home.id, ...Object.keys(CL.content.table('settlements')).map((id) => CL.realm.owner(id, c))].join();
    if (drawnLands?.key !== key) {
      const cv = root.document.createElement('canvas');
      [cv.width, cv.height] = [W * 3, H * 3];
      const x = cv.getContext('2d');
      x.scale(3, 3);
      paintLands(x, c);
      drawnLands = { key, cv };
    }
    ctx.drawImage(drawnLands.cv, 0, 0, W, H);
  }

  /** Draw the moment `kind`, `t` seconds in, on a W×H canvas. */
  function draw(ctx, kind, t, c) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (kind === 'lands') {
      lands(ctx, c);
      return ctx.restore();
    }
    const snow = c.startRealm === 'hrothmark' && ['first', 'yield', 'bound', 'standing', 'letter'].includes(kind) ? SNOW : null; // P17-17
    ground(ctx, snow);
    if (kind === 'first' || kind === 'yield') {
      const art = G.art.style().figures === 'painted' ? 'v02' : null;
      if (kind === 'first') FIRST[c.startRealm]?.(ctx, c, t, art);
      else yielded(ctx, t, c, art);
      return ctx.restore();
    }
    if (AGAIN[kind]) {
      met(ctx, kind, t, c, G.art.style().figures === 'painted' ? 'v02' : null);
      return ctx.restore();
    }
    fire(ctx, 76, GROUND + 4, t);
    post(ctx);
    const { hero, driver } = people(c);
    const art = G.art.style().figures === 'painted' ? 'v02' : null;
    const up = kind === 'bound' ? 0 : kind === 'standing' ? ease(Math.min(1, t / 0.9)) : 1;
    const near = kind === 'letter' ? ease(Math.min(1, t / 0.8)) : 0;
    const scale = 1.75;
    G.fig.figure(ctx, HERO + 26 * near, GROUND + 6, hero, { face: 'right', walk: t * 8, move: near > 0 && near < 1 ? 1 : 0, t, scale, art, role: 'hero' });
    // On their knees: the figure stands lower, and the grass before them hides the rest.
    const dx = POST - 6 - 34 * near;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, GROUND + 9);
    ctx.clip();
    G.fig.figure(ctx, dx, GROUND + 6 + 17 * (1 - up), driver, { face: 'left', walk: t * 8, move: near > 0 && near < 1 ? 1 : 0, t, scale, art, role: 'local' });
    ctx.restore();
    if (up < 1) {
      for (let i = -4; i <= 4; i++) {
        G.poly(ctx, [dx + i * 5 - 3, GROUND + 11, dx + i * 5 + (i % 2 ? 2 : -1), GROUND + 2 - (i % 3), dx + i * 5 + 3, GROUND + 11]);
        G.fill(ctx, snow ? (i % 2 ? '#c9d1cf' : '#eef1ef') : i % 2 ? '#64753f' : '#768849');
      }
    }
    if (kind === 'bound') for (const y of [-16, -11]) rope(ctx, [[dx - 7, GROUND + y], [dx + 4, GROUND + y + 1], [POST + 14, GROUND + y - 1]]);
    else rope(ctx, [[POST - 4, GROUND + 9], [POST + 6, GROUND + 6], [POST + 15, GROUND + 10], [POST + 24, GROUND + 7]]);
    if (kind === 'letter' && near >= 1) letter(ctx, (HERO + 26 + dx) / 2 + Math.max(0, 6 * (1.4 - t)), GROUND - 22);
    ctx.restore();
  }

  G.moment = { W, H, WORDS, draw };
})(typeof window !== 'undefined' ? window : globalThis);
