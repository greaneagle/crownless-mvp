/* Whose is it (P17-24): the shape and the colour of the dots on the small map, the rings under the feet and the
 * rings of the map's parties. The shapes say it alone, whatever the colours:
 *
 *   your own     a round one        a foe     a diamond
 *   an ally's    a square           you       a star on a small map; two rings under your feet
 *   neither      a round one, broken (the world map)
 *
 * Settings → Colours: red and green, as always, or blue and orange. Banners keep their own. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;

  const SETS = {
    classic: {
      ring: { friend: 'rgba(76,130,196,0.78)', ally: 'rgba(76,130,196,0.78)', foe: 'rgba(186,72,58,0.78)', hero: 'rgba(216,178,90,0.95)' },
      pip: { ally: '#8fb8ff', foe: '#ff5a4a', hero: '#fff3c4' },
      bar: { friend: '#8bc3a9', foe: '#d07468' },
      edge: { foe: '#e0503c', ally: '#4bc4dc', approach: '#e76860' },
      party: { foe: 'rgba(186,72,58,0.9)', friend: 'rgba(76,130,196,0.85)', neither: 'rgba(240,226,191,0.9)' },
      badge: { foe: '#7a1e16', other: '#1b2a3a' },
      zone: { safe: '#9be07f', danger: '#e0503c' },
      division: null, // each its own (js/divisions.js)
    },
    blueorange: {
      ring: { friend: 'rgba(54,140,235,0.9)', ally: 'rgba(120,200,255,0.9)', foe: 'rgba(245,140,20,0.95)', hero: 'rgba(255,250,235,0.95)' },
      pip: { ally: '#a9dcff', foe: '#ff9a1f', hero: '#ffffff' },
      bar: { friend: '#6db4ff', foe: '#ff9a1f' },
      edge: { foe: '#ff9a1f', ally: '#6db4ff', approach: '#ff9a1f' },
      party: { foe: 'rgba(245,140,20,0.95)', friend: 'rgba(54,140,235,0.95)', neither: 'rgba(240,226,191,0.9)' },
      badge: { foe: '#8a4300', other: '#16345c' },
      zone: { safe: '#6db4ff', danger: '#ff9a1f' },
      division: { infantry: '#5fa8ff', archer: '#b5dcff', cavalry: '#2f7be0', infantry2: '#8a9cff', archer2: '#7fd0f0', cavalry2: '#d3d9ff' },
    },
  };

  const set = () => (CL.settings?.get?.('colours') === 'blueorange' ? 'blueorange' : 'classic');
  const colours = () => SETS[set()];

  /** Whose a fighter is: 'hero', 'friend' (your company), 'ally' (come to help) or 'foe'. */
  const of = (u) => (u.role === 'hero' ? 'hero' : u.team !== 'ally' ? 'foe' : u.outside ? 'ally' : 'friend');

  /** The path of a small mark `r` across at (x, y); `ry` flattens it to lie on the ground. */
  function path(ctx, who, x, y, r, ry = r) {
    ctx.beginPath();
    if (who === 'foe') {
      const k = r < 6 ? 1.55 : 1.25; // as big to the eye as the round one; a tiny one needs its points
      ctx.moveTo(x, y - ry * k);
      ctx.lineTo(x + r * k, y);
      ctx.lineTo(x, y + ry * k);
      ctx.lineTo(x - r * k, y);
      ctx.closePath();
    } else if (who === 'ally') {
      ctx.rect(x - r, y - ry, r * 2, ry * 2);
    } else if (who === 'hero') {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const k = i % 2 ? 0.75 : 1.7;
        ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * k, y + Math.sin(a) * ry * k);
      }
      ctx.closePath();
    } else ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  }

  /** The ring under a fighter's feet, at 0,0. */
  function ring(ctx, u, rx, ry) {
    const who = of(u);
    ctx.lineWidth = who === 'hero' ? 2.2 : 1.6;
    ctx.strokeStyle = colours().ring[who];
    path(ctx, who === 'hero' ? 'friend' : who, 0, 0, rx, ry);
    ctx.stroke();
    if (who !== 'hero') return;
    ctx.lineWidth = 1.2;
    path(ctx, 'friend', 0, 0, rx + 4, ry + 2);
    ctx.stroke();
  }

  G.sides = { SETS, set, colours, of, path, ring };
})(typeof window !== 'undefined' ? window : globalThis);
