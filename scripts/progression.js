// P11-00: the XP pace. The campaign bots (tests/helpers/campaign-bot.js, each style) play brand-new games
// (scripts/simulate-campaign.js's start) and record the game day of each level and the XP by source,
// so P11-03 can set the curve past level 10 from measured play (docs/PHASE-11-PLAN.md §7, §9).
//
//   node scripts/progression.js [days=360] [seeds=3] [--styles hands-off,presets,expert,ruler] [--json]
//
// Sources (P12-23): each award's own tag (CL.character.award): battle, personal, trade, business, conquest,
// holdings, ruling, contract, quest, tourney, other.
const path = require('node:path');
const ROOT = process.env.CL_ROOT || path.join(__dirname, '..');
const { makeBot } = require(path.join(ROOT, 'tests/helpers/campaign-bot'));
const { newCampaign } = require(path.join(ROOT, 'scripts/simulate-campaign'));

const STYLES = ['hands-off', 'presets', 'expert', 'ruler', 'landed']; // P12-23: and the landed style
const MARKS = [60, 120, 180, 360]; // the days at which the level and the XP earned so far are reported (XP keeps counting past the cap)

/** One campaign: days to each level and XP by source. */
function campaign(seed, style, days) {
  const { CL } = newCampaign(seed);
  const c = CL.campaign;
  const C = CL.character;
  const levelDay = { 1: 0 };
  // P12-23: every award carries its source (CL.character.onXp); XP keeps counting past 99.
  const xp = Object.fromEntries(C.XP_SOURCES.map((s) => [s, 0]));
  const at = {};
  let level = c.character.level;
  C.onXp((src, n, camp) => {
    xp[src] += n;
    for (let L = level + 1; L <= camp.character.level; L++) levelDay[L] = Math.round(camp.day * 10) / 10;
    level = camp.character.level;
  });
  const bot = makeBot(CL, { style });
  let played = 0;
  for (const m of [...MARKS.filter((d) => d < days), days]) {
    bot.play(m - played);
    played = m;
    at[m] = { level: c.character.level, xp: Math.round(Object.values(xp).reduce((a, b) => a + b, 0)) };
  }
  return { seed, style, level: c.character.level, levelDay, xp, at };
}

function run({ days = 360, seeds = 3, styles = STYLES } = {}) {
  const rows = [];
  for (const style of styles) for (let seed = 1; seed <= seeds; seed++) rows.push(campaign(seed, style, days));
  return rows;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const nums = args.filter((a, i) => /^\d+$/.test(a) && !String(args[i - 1]).startsWith('--'));
  const days = Number(nums[0] || 360);
  const seeds = Number(nums[1] || 3);
  const i = args.indexOf('--styles');
  const styles = i >= 0 ? args[i + 1].split(',') : STYLES;
  const t0 = Date.now();
  const rows = run({ days, seeds, styles });
  if (args.includes('--json')) console.log(JSON.stringify({ days, seeds, rows }, null, 2));
  else {
    console.log(`XP pace: the campaign bots, ${days} days, ${seeds} seeds a style. The day each level came (– never)`);
    // P12-08: the levels on the road to 99 (the pacing bands' edges: 10, 25, 40, 60).
    const LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 35, 40, 50, 60];
    const SRC = Object.keys(rows[0]?.xp || {}).filter((k) => rows.some((r) => r.xp[k] > 0));
    console.log(`${'style'.padEnd(10)}seed ${LEVELS.map((L) => `L${L}`.padStart(4)).join(' ')}  ${MARKS.filter((d) => d <= days).map((d) => `L/XP@${d}`.padStart(11)).join('')}   XP: ${SRC.join(' ')}`);
    for (const r of rows) {
      const cells = LEVELS.map((L) => String(r.levelDay[L] != null ? Math.round(r.levelDay[L]) : '–').padStart(4)).join(' ');
      const marks = MARKS.filter((d) => d <= days).map((d) => `${r.at[d].level}/${r.at[d].xp}`.padStart(11)).join('');
      console.log(`${r.style.padEnd(10)}${String(r.seed).padStart(4)} ${cells} ${marks}   ${SRC.map((k) => String(Math.round(r.xp[k])).padStart(8)).join(' ')}`);
    }
    console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
}

module.exports = { STYLES, campaign, run };
