// P12-00: deterministic new-character baseline. The casual pilot accepts every first offer and uses
// the normal campaign bot with its risk check disabled; the careful pilot retains that check.
// node scripts/early-game.js [days=30] [seeds=3] [--json]
const { newCampaign } = require('./simulate-campaign');
const { makeBot } = require('../tests/helpers/campaign-bot');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const PILOTS = ['casual', 'careful'];

function runOne({ seed = 1, realm = 'valedorn', origin = 'farmhand', pilot = 'careful', days = 30 } = {}) {
  const { CL } = newCampaign(seed, origin, { realm });
  const c = CL.campaign;
  const originalChance = CL.autoresolve.winChance;
  if (pilot === 'casual') CL.autoresolve.winChance = () => 1; // accepts and faces the first threat rather than assessing it
  const battles = [];
  const stop = CL.events.on('BattleResolved', (event) => battles.push({ day: event.day, win: event.win, by: event.enemyTroops || [] }));
  const bot = makeBot(CL, { style: 'hands-off' });
  const startGold = c.gold;
  const result = bot.play(days);
  stop();
  CL.autoresolve.winChance = originalChance;
  const losses = battles.filter((x) => !x.win);
  const firstWin = battles.find((x) => x.win);
  const firstAfterLoss = losses.length ? battles.find((x) => x.win && x.day > losses.at(-1).day) : firstWin;
  return {
    seed, realm, origin, pilot, day: +c.day.toFixed(2), defeats: losses.length,
    first3: losses.filter((x) => x.day <= 3).length, first7: losses.filter((x) => x.day <= 7).length,
    first30: losses.length, byWhom: losses.flatMap((x) => x.by), retreats: result.retreats,
    gold: c.gold, goldChange: c.gold - startGold, soldiers: c.roster.length,
    firstWinDay: firstWin?.day ?? null,
    daysToRecovery: firstAfterLoss && losses.length ? +(firstAfterLoss.day - losses.at(-1).day).toFixed(2) : null,
    tuning: CL.tuning.summary(),
  };
}

function run({ days = 30, seeds = 3 } = {}) {
  const rows = [];
  for (const realm of REALMS) for (const origin of ORIGINS) for (const pilot of PILOTS) {
    for (let seed = 1; seed <= seeds; seed++) rows.push(runOne({ seed, realm, origin, pilot, days }));
  }
  return rows;
}

if (require.main === module) {
  const nums = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number);
  const rows = run({ days: nums[0] || 30, seeds: nums[1] || 3 });
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
  else console.table(rows);
}

module.exports = { REALMS, ORIGINS, PILOTS, runOne, run };
