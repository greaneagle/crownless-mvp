#!/usr/bin/env node
// P14-T: the render-only proof over the slow suites that touch battle. The same seeds run once with
// each art setting (CROWNLESS_ART=painted, then original, read by tests/helpers/load.js), each in its
// own process; every result must match exactly. What runs: the parity fights and their Simulate
// (scripts/parity.js), a siege at 40, the eight 15-day campaign bots (campaign-bots), and Prototype G
// in four styles to day 8 (campaign-bots, short).
//   node scripts/render-only.js [--seeds 10]
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

/** One setting's results, in this process (CROWNLESS_ART is already set). */
function results(seeds) {
  const parity = require(path.join(ROOT, 'scripts/parity'));
  const { makeBot } = require(path.join(ROOT, 'tests/helpers/campaign-bot'));
  const { newCampaign } = require(path.join(ROOT, 'scripts/simulate-campaign'));
  const proto = require(path.join(ROOT, 'scripts/prototype-g'));
  const out = { art: process.env.CROWNLESS_ART };
  out.parity = parity.run({ seeds });
  out.siege = parity.runSiege({ seeds: Math.max(3, Math.round(seeds / 2)), size: 40 });
  out.bots = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
    const { CL } = newCampaign(seed);
    const s = makeBot(CL).play(15);
    const c = CL.campaign;
    return { seed, s, day: c.day, gold: c.gold, level: c.character.level, roster: c.roster.length };
  });
  out.prototypeG = ['hands-off', 'presets', 'expert', 'landed'].map((style) => ({ style, r: proto.run(2, style, 8) }));
  return out;
}

if (process.argv.includes('--child')) {
  const seeds = Number(process.argv[process.argv.indexOf('--seeds') + 1]) || 10;
  const quiet = console.log;
  console.log = () => {}; // the scripts' own progress lines stay out of the JSON
  const r = results(seeds);
  console.log = quiet;
  process.stdout.write(JSON.stringify(r));
} else {
  const i = process.argv.indexOf('--seeds');
  const seeds = i > 0 ? Number(process.argv[i + 1]) : 10;
  const run = (art) => {
    const t = Date.now();
    const raw = execFileSync(process.execPath, [__filename, '--child', '--seeds', String(seeds)], { env: { ...process.env, CROWNLESS_ART: art }, maxBuffer: 1 << 28, encoding: 'utf8' });
    console.log(`${art}: ${((Date.now() - t) / 1000).toFixed(0)} s`);
    return JSON.parse(raw);
  };
  const a = run('painted');
  const b = run('original');
  let diff = 0;
  for (const k of ['parity', 'siege', 'bots', 'prototypeG']) {
    const same = JSON.stringify(a[k]) === JSON.stringify(b[k]);
    if (!same) diff++;
    console.log(`${k}: ${same ? 'identical' : 'DIFFERENT'} (${JSON.stringify(a[k]).length} bytes)`);
  }
  console.log(`parity rows: ${a.parity.map((r) => `${r.scenario} ${r.foughtWin}/${r.autoWin}`).join(', ')}`);
  console.log(diff ? `Render-only proof FAILED: ${diff} part(s) differ.` : 'Render-only proof: painted and original give identical results.');
  process.exit(diff ? 1 : 0);
}
