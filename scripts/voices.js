// P13-V, the voices' validation: the campaign bot plays one career style (tests/helpers/campaign-bot.js)
// with all four companions (Mara, Sigrun, Iacopo, Livia) and wages for them, saved and reloaded halfway
// (scripts/prototype-g.js). It counts who speaks, how often, whether a speaker says two things on a day
// or a line comes back within a week, and what the voices take of the save.
//   node scripts/voices.js [days=180] [seed=1] [style…]   (default: every style, one after another)
const { run } = require('./prototype-g');

const STYLES = ['hands-off', 'presets', 'expert', 'landed', 'ruler', 'merchant', 'fighter', 'noble'];
const COMPANIONS = ['mara', 'sigrun', 'iacopo', 'livia'];

/** Play one style and measure its voices. @param {string} style @param {number} days @param {number} seed */
function measure(style, days, seed = 1) {
  const said = []; // remarks: { id, on, who, day, text }
  const lords = []; // a lord's word on a deed of yours: the day
  let news = 0;
  let turns = 0; // news that ended with a local turn of phrase
  /** @type {any} */
  let CL = null;
  const r = run(seed, style, days, {
    tweak(game) {
      // On every boot (a new game and the reload halfway).
      CL = game;
      const local = Object.values(game.content.table('lore')).flatMap((l) => Object.values(l.turns));
      const log = game.diag.log;
      game.diag.log = (lvl, msg, d) => {
        if (msg === 'Remark') said.push({ id: d.id, on: String(d.on), who: d.who, text: d.text, day: game.campaign.day });
        if (msg === 'Regional news') {
          news++;
          if (local.some((t) => d.text.includes(t))) turns++;
        }
        return log.call(game.diag, lvl, msg, d);
      };
      const utter = game.story.utter;
      game.story.utter = (c, w) => {
        if (w.who === 'lord') lords.push(c.day);
        return utter(c, w);
      };
    },
    setup(game, c) {
      c.gold += style === 'merchant' ? 500 : 8000; // wages for four companions as well as the company (P13-14: a rich merchant bot hardly trades)
      game.companion.join(c, 'mara');
      for (const id of COMPANIONS.slice(1)) game.retinue.join(c, id);
    },
  });
  const c = CL.campaign;
  const by = {};
  for (const x of said) by[x.who] = (by[x.who] || 0) + 1;
  const events = {};
  for (const x of said) events[x.on] = (events[x.on] || 0) + 1;
  const daily = {};
  let twiceADay = 0;
  let twiceAWeek = 0;
  const last = {};
  for (const x of said) {
    const k = `${x.who}:${Math.floor(x.day)}`;
    if (daily[k]) twiceADay++;
    daily[k] = true;
    if (last[x.id] != null && x.day - last[x.id] < 7 - 1e-9) twiceAWeek++;
    last[x.id] = x.day;
  }
  const perDay = {};
  for (const x of said) perDay[Math.floor(x.day)] = (perDay[Math.floor(x.day)] || 0) + 1;
  const lordDays = lords.map(Math.floor);
  const bytes = (x) => Buffer.byteLength(JSON.stringify(x ?? null));
  const times = {};
  for (const x of said) times[x.id] = (times[x.id] || 0) + 1;
  const most = Object.entries(times).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
  return {
    style,
    day: Math.round(c.day * 10) / 10,
    stuck: r.stuck,
    invariants: r.invariants,
    resumed: r.resumed,
    remarks: said.length,
    aWeek: Math.round((70 * said.length) / c.day) / 10,
    busiestDay: Math.max(0, ...Object.values(perDay)),
    by,
    events,
    lines: Object.keys(last).length,
    mostSaid: `${most[0]} ×${most[1]}`,
    twiceADay,
    twiceAWeek,
    unfilled: said.filter((x) => /[{}]|undefined/.test(x.text)).length,
    lords: lords.length,
    lordsTwiceADay: lordDays.length - new Set(lordDays).size,
    news,
    turns,
    still: COMPANIONS.filter((id) => (id === 'mara' ? CL.companion.has(c, 'mara') : CL.retinue.find(c, id))).length,
    saveKB: Math.round(bytes(c) / 1024),
    voicesKB: Math.round((bytes(c.story.remarks) + bytes(c.chronicle.filter((e) => e.kind === 'remark'))) / 102.4) / 10,
    chronicleRemarks: c.chronicle.filter((e) => e.kind === 'remark').length,
    chronicle: c.chronicle.length,
  };
}

if (require.main === module) {
  const days = Number(process.argv[2] || 180);
  const seed = Number(process.argv[3] || 1);
  const styles = process.argv.slice(4);
  for (const style of styles.length ? styles : STYLES) console.log(JSON.stringify(measure(style, days, seed)));
}
module.exports = { measure, STYLES, COMPANIONS };
