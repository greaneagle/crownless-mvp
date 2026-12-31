/* Crownless story moments (P17-06): a small painted scene above a conversation's words, drawn in code with
 * the art kit's own figures. A dialogue node names one (`moment`, data/dialogue.js). The freed driver:
 *   bound     on their knees at the post, the hero come up to them
 *   standing  on their feet, the ropes on the grass, a hand held out
 *   letter    the sealed letter handed over
 *   lands     (P17-09) the two crowns' lands, the fort they both want and the towns of the letter's story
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
    bound: '{Cast:driver.short} on {cast:driver.his} knees, tied to a post, and you beside {cast:driver.him}.',
    standing: '{Cast:driver.short} on {cast:driver.his} feet again, thanking you.',
    letter: '{Cast:driver.short} holds out a sealed letter to you.',
    cart: '{Cast:driver.short} beside a new cart, on the road.',
    camp: '{Cast:witness.short} beside your fire, in camp.',
    bread: '{Cast:giver.short} with bread and linen, come a long way to find you.',
    lands: 'A small map: the lands of {cast:crown} and of {cast:rival}, and {cast:fort.place}, which both want.',
  };

  function ground(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    for (const [at, c] of [[0, '#6f8791'], [0.6, '#c3b48c'], [1, '#e2c88f']]) sky.addColorStop(at, c);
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
    hill(56, 7, 300, 0.1, '#8b9779');
    hill(66, 5, 210, 0.55, '#77875f');
    hill(76, 2, 420, 0.3, '#6c7d4c');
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
    ground(ctx);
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
        G.fill(ctx, i % 2 ? '#64753f' : '#768849');
      }
    }
    if (kind === 'bound') for (const y of [-16, -11]) rope(ctx, [[dx - 7, GROUND + y], [dx + 4, GROUND + y + 1], [POST + 14, GROUND + y - 1]]);
    else rope(ctx, [[POST - 4, GROUND + 9], [POST + 6, GROUND + 6], [POST + 15, GROUND + 10], [POST + 24, GROUND + 7]]);
    if (kind === 'letter' && near >= 1) letter(ctx, (HERO + 26 + dx) / 2 + Math.max(0, 6 * (1.4 - t)), GROUND - 22);
    ctx.restore();
  }

  G.moment = { W, H, WORDS, draw };
})(typeof window !== 'undefined' ? window : globalThis);
