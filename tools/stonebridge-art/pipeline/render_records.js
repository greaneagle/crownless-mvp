// P17-40: full-detail portrait records, straight from git, drawn in their own paint on the portrait plane
// (712 by 912, at twice its size, with a margin of 120): what womens_faces.py and womens_hair.py start from.
//
//   node tools/stonebridge-art/pipeline/render_records.js OUT [group/id …]
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('@playwright/test');

const SOURCE = 'f15fb59'; // 9.26.0: the last commit with every study at full detail (scripts/lighten-vectors.js)
const WANTED = ['faces/woman', 'faces/elder', 'faces/scout', 'hair/long', 'hair/half-up', 'hair/braid', 'hair/tied', 'hair/bun'];
// A face's width on the plane, and its own rows (of 760) that land on the plane's (js/art/portrait/rig.js, then).
const FACES = { woman: [534, [0, 310, 504, 632, 760]], elder: [548, [0, 310, 509, 633, 760]], scout: [523, [0, 307, 510, 635, 760]] };
const ROWS = [79, 425, 644, 790, 884];

/* global document, Path2D */
function draw([r, face, rows]) {
  const K = 3;
  const own = document.createElement('canvas');
  own.width = r.width * K;
  own.height = r.height * K;
  const c = own.getContext('2d');
  c.scale(K, K);
  c.lineJoin = 'round';
  const edge = new Path2D(r.silhouette);
  c.fillStyle = face ? '#8d5132' : '#542c20';
  c.fill(edge, 'evenodd');
  c.clip(edge, 'evenodd');
  const lay = (list, width) => {
    c.lineWidth = width;
    for (const [color, d] of list) {
      const p = new Path2D(d);
      c.fillStyle = c.strokeStyle = color;
      c.fill(p, 'evenodd');
      c.stroke(p);
    }
  };
  lay(r.underpaint, 1.7);
  c.globalAlpha = face ? 0.9 : 0.85;
  lay(r.layers, 1);
  const out = document.createElement('canvas');
  out.width = 1904;
  out.height = 2304;
  const x = out.getContext('2d');
  x.scale(2, 2);
  x.translate(120, 120);
  x.imageSmoothingQuality = 'high';
  if (face) {
    const [w, y] = face;
    for (let i = 1; i < 5; i++) x.drawImage(own, 0, (own.height * y[i - 1]) / 760, own.width, (own.height * (y[i] - y[i - 1])) / 760, (712 - w) / 2, rows[i - 1], w, rows[i] - rows[i - 1] + 0.3);
  } else x.drawImage(own, ...r.placement);
  return out.toDataURL();
}

async function main([out, ...ids]) {
  if (!out) throw new Error('say where the pictures go (a folder git ignores, such as art-work/)');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const id of ids.length ? ids : WANTED) {
      const record = JSON.parse(execFileSync('git', ['show', `${SOURCE}:art/vectors/${id}.json`], { maxBuffer: 1 << 26 }));
      const url = await page.evaluate(draw, [record, FACES[path.basename(id)], ROWS]);
      fs.writeFileSync(path.join(out, `${path.basename(id)}.png`), Buffer.from(url.split(',')[1], 'base64'));
      console.log(id);
    }
  } finally {
    await browser.close();
  }
}

main(process.argv.slice(2));
