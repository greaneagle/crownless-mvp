/* Stonebridge art study. All marks use the game's Canvas and world coordinates. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const palette = {
    meadow: '#828560', meadowLight: '#92926b', meadowDark: '#686f4a',
    crown: '#74794f', crownDark:'#555e3d', road: '#aa9373', roadEdge: '#8b785b',
    cobble: '#a99d83', cobbleLine: '#756953', stone: '#aba18a',
    stoneShade: '#807663', stoneDark: '#635a48', timber: '#493b2d', wood: '#8c6b47',
    woodShade: '#4f3d2c', glass: '#e5b46d', waterDeep: '#536e71', cloth: '#d3c4a4'
  };

  function withPalette(paint) {
    const colors = G.story.SPAL;
    const saved = Object.fromEntries(Object.keys(palette).map((key) => [key, colors[key]]));
    Object.assign(colors, palette);
    try { return paint(); } finally { Object.assign(colors, saved); }
  }

  function path(ctx, points, fill, stroke, width = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function oval(ctx, x, y, rx, ry, color) {
    G.ellipse(ctx, x, y, rx, ry);
    G.fill(ctx, color);
  }

  function onPlaza(p, x, y, pad = 0) {
    return Math.hypot((x - p.x) / (p.rx + pad), (y - p.y) / (p.ry + pad)) <= 1;
  }

  function ground(ctx, hub, paint) {
    const gr = hub.ground;
    const roads = gr.roads;
    const plaza = gr.plaza;
    const rng = G.rng(28419);
    const onRoad = (x, y, pad = 0) => roads.some((r) =>
      x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad);

    paint(ctx, { ...hub, ground: { ...gr, base: '#7a7c58' } });

    // Low-frequency stains read at phone scale. The smallest marks sit in clusters.
    for (let i = 0; i < 1450; i++) {
      const x = rng() * 960;
      const y = rng() * 540;
      if (onPlaza(plaza, x, y, 2)) continue;
      const road = onRoad(x, y, 1);
      const light = rng() > 0.54;
      const w = 1 + rng() * (road ? 3.4 : 9);
      const h = 0.5 + rng() * 2.4;
      oval(ctx, x, y, w, h, light ? '#dfcc9c18' : '#3f372719');
    }

    for (const r of roads) {
      const vertical = r.h > r.w;
      const length = vertical ? r.h : r.w;
      const nominal = vertical ? r.x + r.w / 2 : r.y + r.h / 2;
      for (const offset of [-9, 9]) {
        ctx.beginPath();
        for (let i = 0; i < length - 8; i += 6) {
          const along = (vertical ? r.y : r.x) + 7 + i;
          const across = nominal + offset + Math.sin(i / 37) * 2.4 + (rng() - 0.5) * 2;
          const [x, y] = vertical ? [across, along] : [along, across];
          if (i === 0 || onPlaza(plaza, x, y, 5) || rng() < 0.20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#58432f55';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    for (const [x, y, w] of [[169,306,17], [340,313,20], [475,403,13], [622,246,18], [532,322,13], [417,253,10]]) {
      path(ctx, [x-w,y, x-w*.45,y-3, x+w*.2,y-2, x+w*.6,y-4, x+w,y, x+w*.2,y+3, x-w*.5,y+2], '#666959', '#4b463855', 0.8);
      path(ctx, [x-w*.68,y+.3,x-w*.2,y-.8,x+w*.25,y+.1], null, '#b7b9a477', 0.8);
    }

    for (let i = 0; i < 280; i++) {
      const x = rng() * 960;
      const y = rng() * 540;
      const edge = onRoad(x, y, 10) && !onRoad(x, y, -2);
      const paving = onPlaza(plaza, x, y, 7) && !onPlaza(plaza, x, y, -3);
      if (edge || paving) {
        path(ctx, [x-3,y+1,x-1,y-2,x+2,y-2,x+3,y,x+1,y+1.6], rng() > .5 ? '#b5aa86' : '#726b51', '#534d3c60', 0.55);
        if (rng() > .6) G.story.tuft(ctx, x, y + 2, .45, '#656e46');
      }
    }
  }

  function paintRoof(ctx, x, y, w, h, color, kind) {
    const rng = G.rng(380 + Math.round(w) * 13 + Math.round(x));
    const pitch = kind === 'thatch' ? 5.2 : 7.4;
    for (let row = 0; row * pitch < h + pitch; row++) {
      let xx = x - (row % 2) * 7 - 7;
      const yy = y + row * pitch;
      while (xx < x + w + 9) {
        const width = kind === 'thatch' ? 3 + rng() * 4 : 9 + rng() * 8;
        const depth = pitch * (.8 + rng() * .3);
        const a = rng();
        const slant = (rng() - .5) * (kind === 'thatch' ? 7 : 3);
        const tone = G.tone(color, (a - .52) * .34);
        path(ctx, [xx,yy,xx+width-.5,yy-.5,xx+width+slant-.5,yy+depth-1,xx+slant,yy+depth], tone, G.tone(color,-.24), .65);
        if (rng() > .70) path(ctx, [xx+1,yy+depth-1,xx+width*.7,yy+depth-1], null, G.tone(color,.24), .7);
        xx += width;
      }
    }
    for (let cluster = 0; cluster < 8; cluster++) {
      const cx = x + w * rng();
      const cy = y + h * rng();
      for (let i = 0; i < 6; i++) {
        const xx = cx + (rng() - .5) * 17;
        const yy = cy + (rng() - .5) * 6;
        oval(ctx, xx, yy, 1 + rng() * 3, 0.6 + rng() * 1.3, rng() > .4 ? '#66674773' : '#9d93645a');
      }
    }
  }

  function ageWall(ctx, x, y, w, h, seed) {
    const rng = G.rng(seed);
    for (let i = 0; i < Math.round(w / 3); i++) {
      const px = x + 3 + rng() * (w - 6);
      const py = y + 3 + rng() * (h - 8);
      if (i % 4 === 0) {
        path(ctx, [px,py,px+3,py-2,px+6,py-1,px+5,py+1,px+1,py+2], '#795c4266');
        path(ctx, [px,py+1,px+5,py+1], null, '#e5d0ac92', .75);
      } else {
        path(ctx, [px,py,px+1,py+3,px+.6,py+6], null, '#6d56423d', .7);
      }
    }
  }

  function tree(ctx, x, y, scale, seed) {
    const rng = G.rng(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    oval(ctx, 6, 1, 21, 5.3, '#4e4b3759');
    path(ctx, [-9,1,-5,-5,-4,-17,-8,-24,-6,-29,-1,-22,3,-23,8,-31,10,-29,6,-18,5,-6,9,1,1,-2,-2,1,-4,-2], '#746047', '#453725', 1.3);
    const branches = [
      [-3,-17,-10,-20,-16,-33,-18,-39], [-6,-23,-10,-31,-10,-40],
      [0,-19,-1,-29,1,-42,5,-47], [4,-18,13,-24,18,-34,19,-39],
      [8,-29,10,-38,8,-44], [-10,-28,-18,-30,-24,-37],
      [13,-24,19,-26,24,-33], [0,-30,-5,-36,-3,-43]
    ];
    branches.forEach((b, i) => {
      path(ctx, b, null, '#4a3a29', i < 4 ? 2.4 : 1.5);
      const [tx, ty] = b.slice(-2);
      path(ctx, [tx,ty+3,tx+3,ty-4], null, '#554432', .9);
      for (let n = 0; n < 4; n++) {
        oval(ctx, tx + (rng() - .5) * 13, ty + (rng() - .5) * 8, 1.4 + rng() * 2, 1.3, rng() > .45 ? '#858858' : '#687449');
      }
    });
    path(ctx, [-4,-2,-2,-11,-3,-16,0,-22], null, '#a78b63', 1.3);
    path(ctx, [2,-4,2,-13,4,-18], null, '#4f3b2b', .9);
    ctx.restore();
  }

  function frontDressing(ctx, b, kind) {
    if (kind === 'tavern') {
      G.story.barrel(ctx, b.x - b.w * .35, b.y + 2, .76);
      G.story.crate(ctx, b.x + b.w * .39, b.y + 4, .75);
    } else if (kind === 'barracks') {
      G.story.crate(ctx, b.x + b.w * .4, b.y + 3, .72);
    }
    for (const offset of [-.42, .24, .33]) {
      G.story.tuft(ctx, b.x + offset * b.w, b.y + 2, .58, '#626747');
    }
  }

  function buildingColors(b) {
    const roof = { slate: '#595c60', terracotta: '#955d43', thatch: '#a48a54', shingle: '#766650' };
    return {
      wallColor: b.wall === 'stone' ? '#9a907a' : '#d0bc93',
      roofColor: roof[b.roof] || '#796649',
      doorColor: '#594331',
      ...(b.awning ? { awning: '#884737' } : {})
    };
  }

  root.stonebridgeArt = { enabled: true, style: 'classic-tempera-v02',
    withPalette, ground, paintRoof, ageWall, tree, buildingColors, frontDressing };
})(window);
