// P13-00: the baseline of today's openings, before the guided opening (docs/PHASE-13-PLAN.md). P13-T:
// the same measure of the guided opening, and on to its handoff (the rescue's sealed letter). A new
// game in each origin, in Valedorn and Aurelian, played as a new player would: its origin's opening
// quest followed step by step by the story bot (tests/helpers/story-bot.js `focus`), until the first
// fight is over (through the common quest, Q1, when the origin's quest has no fight). Reports the game hours from creation, the screens entered (every change of screen
// but the map), the guide's cards shown, the conversations and choices, and the rides.
//   node scripts/opening-baseline.js [seeds=3] [--json]
const { newCampaign, mulberry } = require('./simulate-campaign');
const { makeStoryBot } = require('../tests/helpers/story-bot');

const REALMS = ['valedorn', 'aurelian'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];

function runOne({ seed = 1, realm = 'valedorn', origin = 'farmhand' } = {}) {
  const { CL } = newCampaign(seed, origin, { realm, plain: false });
  const c = CL.campaign;
  const start = c.day;
  const screens = {};
  let cards = 0;
  let fought = null;
  // P13-T: and on to the handoff (the rescue's letter): its screens and cards counted on.
  const toHandoff = { screens: 0, cards: 0 };
  let handedAt = null;
  // Every screen the player would be shown, and the guide's cards on it (closed at once, as "Got it").
  const change = CL.ui.changeMode;
  CL.ui.changeMode = (m) => {
    const was = CL.game.mode;
    change(m);
    if (m === was || handedAt != null) return;
    if (m !== 'map') {
      if (!fought) screens[m] = (screens[m] || 0) + 1;
      toHandoff.screens++;
    }
    if (CL.tips.check(m)) {
      if (!fought) cards++;
      toHandoff.cards++;
      CL.tips.dismiss();
    }
  };
  const stop = CL.events.on('BattleResolved', (e) => {
    fought ??= { hours: (e.day - start) * 24, win: e.win };
  });
  const q = CL.content.get('origins', origin)?.quest || 'q0';
  // The origin's quest, then (if it ended without a fight, as the peddler's does) the common quest it leads into.
  const r = makeStoryBot(CL, mulberry(seed * 13 + 5), { focus: q, winChance: 1, reloadChance: 0, until: () => Boolean(fought) || CL.story.questStatus(c, q) === 'done' }).play(300);
  const doneAt = fought ? null : (c.day - start) * 24;
  // P13-04: the common quest is the rescue (q0).
  const r2 = fought || q === 'q0' ? null : makeStoryBot(CL, mulberry(seed * 17 + 3), { focus: 'q0', winChance: 1, reloadChance: 0, until: () => Boolean(fought) }).play(300);
  for (const k of ['talks', 'choices', 'travels', 'waits', 'steps']) r.stats[k] += r2?.stats[k] || 0;
  // P13-T: then the rescue to its handoff, the same way.
  const done = () => CL.story.questStatus(c, 'q0') === 'done';
  if (CL.content.table('quests').q0 && !done()) makeStoryBot(CL, mulberry(seed * 19 + 7), { focus: 'q0', winChance: 1, reloadChance: 0, until: done }).play(300);
  if (done()) handedAt = (c.day - start) * 24;
  stop();
  const total = Object.values(screens).reduce((a, b) => a + b, 0);
  return {
    seed,
    realm,
    origin,
    quest: q,
    fought: Boolean(fought),
    hours: fought ? +fought.hours.toFixed(1) : null,
    questDone: doneAt == null ? null : +doneAt.toFixed(1), // the origin's quest ended before any fight, at this hour
    screens: total,
    byScreen: screens,
    cards,
    talks: r.stats.talks,
    choices: r.stats.choices,
    rides: r.stats.travels,
    waits: r.stats.waits,
    steps: r.stats.steps,
    handoff: handedAt == null ? null : +handedAt.toFixed(1), // P13-T: game hours to the rescue's letter
    handoffScreens: toHandoff.screens,
    handoffCards: toHandoff.cards,
  };
}

function run(seeds = 3) {
  const rows = [];
  for (const realm of REALMS) for (const origin of ORIGINS) for (let seed = 1; seed <= seeds; seed++) rows.push(runOne({ seed, realm, origin }));
  return rows;
}

const median = (xs) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};

/** One row an origin and realm: the medians over the seeds, and how many reached a fight. */
function summary(rows) {
  const out = [];
  for (const realm of REALMS) {
    for (const origin of ORIGINS) {
      const r = rows.filter((x) => x.realm === realm && x.origin === origin);
      const screens = {};
      for (const x of r) for (const [m, n] of Object.entries(x.byScreen)) screens[m] = (screens[m] || 0) + n;
      out.push({
        realm,
        origin,
        fought: `${r.filter((x) => x.fought).length}/${r.length}`,
        'no fight in its quest': r.filter((x) => x.questDone != null).length,
        hours: median(r.map((x) => x.hours)),
        screens: median(r.map((x) => x.screens)),
        cards: median(r.map((x) => x.cards)),
        talks: median(r.map((x) => x.talks)),
        choices: median(r.map((x) => x.choices)),
        rides: median(r.map((x) => x.rides)),
        handoff: median(r.map((x) => x.handoff)),
        'screens to handoff': median(r.map((x) => x.handoffScreens)),
        'cards to handoff': median(r.map((x) => x.handoffCards)),
        'screens (all seeds)': Object.entries(screens)
          .sort((a, b) => b[1] - a[1])
          .map(([m, n]) => `${m} ${n}`)
          .join(', '),
      });
    }
  }
  return out;
}

if (require.main === module) {
  const seeds = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 3);
  const rows = run(seeds);
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
  else {
    console.log(`Today's openings, creation to the first fight: ${seeds} seeds an origin, story bot following the origin's quest`);
    console.table(summary(rows));
  }
}

module.exports = { runOne, run, summary };
