/* Crownless story moments (P17-06): a small painted scene above a conversation's words, drawn in code with
 * the art kit's own figures. A dialogue node names one (`moment`, data/dialogue.js). The freed driver:
 *   bound     on their knees at the post, the hero come up to them
 *   standing  on their feet, the ropes on the grass, a hand held out
 *   letter    the sealed letter handed over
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

  /** Draw the moment `kind`, `t` seconds in, on a W×H canvas. */
  function draw(ctx, kind, t, c) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ground(ctx);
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
