// @ts-check
/* Crownless story interpreter (GDD §4 quests, §13 "event-driven updates notify quest flags when
 * battles, trades and conversations resolve"; the QuestTracker service).
 *
 * Everything story-shaped is data: dialogue trees in data/dialogue.js and quests in data/quests.js.
 * This module only interprets them. Three small vocabularies:
 *
 *  Conditions (`if`): an object with one test, or an array meaning "all of these".
 *    { flag: 'x' }  { flag: 'x', is: v }  { flag: 'n', gte: 3 }  { not: cond }  { all: [..] }  { any: [..] }
 *    { quest: 'q1', is: 'unstarted'|'active'|'done'|'failed' }  { quest: 'q1', stage: 's' }
 *    { gold: n }  { renown: n }  { level: n }  { soldiers: n }  — "at least n", or { gte, lte }
 *    { rep: 'valedorn', gte: n }  { standing: 'aurelian', is: 'friendly' }
 *    { skill: 'trade', gte: n }  { attribute: 'cha', gte: n }  { origin: 'farmhand' } (P10-05, was background)
 *    { has: 'item' }  { owner: 'greywall_fort', is: 'valedorn' }  { at: 'stonebridge' }
 *    { companion: 'mara' } (with you)  { companion: 'mara', is: 'fit' }  { room: 1 } (free party slots)
 *    { veteran: 3 } (a soldier born where you are, with at least 3 battles; V2-Q)
 *    { follower: 'quartermaster' | 'merchant' } (hired; V2-Q)
 *    P13-07: { companion: 'sigrun' } also for the retinue's companions ('fit': with you and not hurt)
 *    { lastBattle: 'won' | 'lost' }  { visited: 'stonebridge' | '@home' }  { loyalty: { id: 'sigrun', min: 60 } }
 *    { together: { id: 'sigrun', days: 8 } } (P13-09: a companion with you, and for that long since they joined)
 *    { soldier: 'witness', is: 'serving' | 'up' | 'fell' | 'left' | 'home' } (P17-29: a cast person who joined you, or never did; P17-17: `up`, with you and not wounded)
 *    { crown: 'valedorn' } (P17-17: the realm you began in)
 *    { motive: 'glory' } (the lord spoken of: see {lord})  { region: 'id' } (where the company is)
 *
 *  Effects (`do`): a list, applied in order.
 *    { set: 'flag', to: v = true }  { clear: 'flag' }  { add: 'counter', by: 1 }
 *    { gold: n }  { renown: n }  { xp: n }  { food: n }  { rep: 'valedorn', by: n }
 *    { give: 'item', n = 1 }  { take: 'item', n = 1 }  { equip: 'item' } (worn; what it replaces goes to the pack; P10-05)
 *    { recruit: 'levy', n = 1 } (or '@crown' / '@rival': that realm's first recruit; P10-05)
 *    { attribute: 'agi', by = 1 } (the hero's attribute, up to its cap; P10-06)
 *    { start: 'q1' }  { stage: 's', quest: 'q1' }  { complete: 'q1' }  { fail: 'q1' }
 *    { owner: 'greywall_fort', to: 'aurelian' }  { message: 'text' }  { note: 'text', quest: 'q1' }
 *    { companion: 'mara' } (joins)  { part: 'mara', reason: 'fell' } (leaves for good)
 *    { send: 'mara' } (rides ahead; out of the company until recalled)  { recall: 'mara' }
 *    { ending: 'key', quest: 'q4' } (sets flag ending and shows that quest's ending panel)
 *    { honourVeteran: xp } (the most-travelled soldier born here gains xp and a 'feted' service note; V2-Q)
 *    { loyalty: 'sigrun', by: 10 } (P13-09: a retinue companion's loyalty grows)
 *    Any effect may carry its own `if` condition and is skipped when it fails.
 *
 *  Stages may also have: begin (effects when the stage starts), deadline (days) with expire
 *  (effects once, if the stage is still current when the time runs out).
 *
 *  Events: game code calls `emit(name, payload)`; quest stages react with
 *    on: [{ event, match: { key: value | [values] }, if, do }]
 *    Events: battle {win, encounter, site, party, contract}, enter {settlement}, recruit {troop,
 *    settlement}, trade {settlement, good, side}, contract {template, giver}, talk {dialogue, node},
 *    parley {party, tag, outcome: 'intimidate' | 'toll'}.
 *    From V2-Q: battle also has {fought, preset, reinforced}; hire {follower}; stores {rations} (the
 *    quartermaster bought food); venture {profit: true} (the merchant sold at a profit).
 *
 * A stage may also need a band on the map: band: { template, tag, troops, name?, text?, camp?, map?, near | between: [a, b], along? }
 * (along: how far from a to b, 0–1, default halfway; W-05c: a band in a mountain pass)
 * (camp: true holds its ground and only fights if the player goes to it; otherwise it ambushes)
 * (settlement or site ids). It is spawned when the stage begins, re-spawned if lost while the stage
 * is active (so nothing soft-locks), and removed once no active stage needs it. Battles against it
 * carry its tag: match: { tag: 'sq_wagon_ambush' }. A stage may have several: bands: [spec, …] (V2-Q). A band
 * with help: true lets nearby parties join its fight (story battles get none otherwise, V2-09); one
 * with helper: true is a kingdom patrol that rides to the player's aid against bandits, whatever the
 * kingdom thinks of them. P13-04: a band near '@hideout' stands on the hideout itself.
 *
 * P13-04: a stage's `scene` (a dialogue id) opens that conversation on the map while the stage is
 * current (the driver, freed at the hideout); a quest's `skip` effects give what playing it would,
 * for the plain start (`skipQuest`). P17-29: a stage's `meet` ([{ who: dialogue id, if? }]) is a short scene on the road:
 * the next time you come out on the map while the stage is current, once in a campaign (js/ui.js); no script waits for it.
 * A quest's `endings` have `pages` ([{ scene, text }]) and its `became` lines (js/ending.js).
 * { recruit, name: '@witness' } names the recruit after the person.
 *
 * P17-06: a dialogue node's `moment` is the painted scene above its words (js/art/moment.js); an option's `note`
 * a small line under it. { drill: 'start' | 'skip' } begins or passes the drill of a stage with `drill: true` (js/drill.js,
 * P17-08; what a band's `tutorial` holds is told there too). { gift: 'wear' | 'pack' } gives the quest's `gift` (the first piece of the list the hero
 * can wear in an empty place), once. { recruit, name: '@neighbours' } names recruits after the start village's
 * volunteers who are not with you. {opening:key} is your realm's own line (data/factions.js story.opening.words),
 * P17-17: a node's `speaker` and `who` (a dialogue's id, or any id for a stranger) are for a line said by someone else in the same scene.
 * {company} your soldiers' names, {soldiers} how many, {gift} the gift and what it does.
 *
 * Text may use {name}, {gold}, {renown}, {settlement}, {veteran} and {flag:some_flag}. P13-07: {veteran} is
 * the soldier born here with the most battles, else the one longest in the company; {fallen} the last
 * soldier lost; {lastPlace} the last place reached; {companion} a companion with you (not the one
 * speaking); {lord} the lord spoken of (a scene's, else whoever holds the place you stand in); {region}
 * the region the company is in.
 *
 * Remarks (P13-07, D-P13m, data/remarks.js): a companion's or soldier's line said when an event happens
 * (`remark`): at most one an event, in the message line and the chronicle; each line rests its cooldown,
 * and a speaker says at most one a day.
 *
 * The cast (P10-04): the main story is told from whichever kingdom you chose (`c.startRealm`), so its
 * places, realms and people are roles, cast from the map at a new game (`c.story.cast`, see `castFor`):
 *   realms  crown (yours), rival (the realm next to yours)
 *   places  home (your start town), village (your village nearest it: the grain wagon), border (your
 *           village nearest the fort), fort (your fort facing the rival: the contested fort),
 *           rival_fort (the rival's fort nearest you), rival_town (the rival's town), fence_town (the
 *           village nearest it), camp (the outlaws' lair nearest home)
 *   (each fort is its side's nearest the other side's land; the rival is the realm whose town is nearest yours)
 *   people  elder and recruiter (your town's, by their role in its streets), crown_agent and
 *           rival_agent (each realm's envoy), caravan (the rival town's caravan master); data/factions.js `story`
 * In conditions, effects, matches, bands and places a role is written '@role' (e.g. { rep: '@crown' },
 * { owner: '@fort', is: '@rival' }, between: ['@village', '@home']). A band may name `realm` and `force`
 * ('column' | 'host') instead of a template and troops: that realm's patrol, with its story troops.
 * In text, {cast:role} is a role's name and {cast:role.field} one of its words: realms short, a (with
 * its article: "an Aurelian"), name, banner, colour, court ("the King’s hall"); places name, place, dir (the compass from home);
 * people name, short, title ("the magistrate"), he, his, him.
 * {Cast:…} capitalizes it. A dialogue with `cast: 'elder' | 'recruiter'` is spoken by that person in
 * the home town's streets; one whose `place` is a role is also met in its town's streets (a hub's
 * `spots`). The contested forts stay locked and the two realms in tension until an ending.
 * A quest with side: true is an errand (V2-Q): optional, shown as such in the Journal. Story state lives in `campaign.story`.
 *
 * Guidance (P13-01): a stage may also lead the player, each part ending with its stage.
 *   guide: { text, point }   a card naming the action, with a pulse on what to tap: a button ('#recruitA'),
 *                            a person ('@giver': the Talk to button, or the person in the streets) or a
 *                            map place ('@hideout'). Shown when the stage begins and after a refused action.
 *                            P17-02: the card waits until the stage ends, or until Not now.
 *   steps: [{ id, text, where?, point?, if?, done? }]   the stage's lines in the list of first steps (P17-02; the
 *                            opening's quest). P17-06: `where` and `point` say where to look, when tapped; `id` is
 *                            kept in the save once done; `done`, a condition, ticks it before its stage.
 *   comes: '@giver'          P17-06: on the stage's green this person walks up to you and speaks first.
 *   look: [{ at, text }]     P17-06: on the ride, places pointed out one at a time, the map showing each
 *                            (step id 'look'; with the guide on only).
 *   hold: { place, until?, text }   Leave (and the streets' gate) is refused there, with `text` and the
 *                            card again, until the condition `until` holds.
 *   mark: '@role' | id       the settlement, site or hideout is marked on the map, in the Journal and in
 *                            Where you stand.
 *   route: { to, from?, slack?, text? }   P13-02: a ride that strays from the way to `to` (from `from`,
 *                            else @start) is stopped once, with `text` and the card; the next tap goes on.
 *                            The way: within `slack` (1.5) times the direct distance, and never further
 *                            from `to` than `from` is (D-P13f).
 *   volunteers: { troop, n, fee, at? }   men on offer at `at` (else the hold's place, else @start), outside
 *                            the place's own: enough to bring the company to n. `troop` a troop or a realm
 *                            role (its first recruit); `fee` 'giver' (the quest pays) or crowns each. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const EVENTS = ['battle', 'enter', 'recruit', 'trade', 'contract', 'talk', 'parley', 'hire', 'stores', 'venture'];
  const GUIDE_LEVELS = ['full', 'story', 'off']; // P17-02: how much the guide says (the choice itself is P17-04)
  const LESSONS = ['move', 'attack', 'block', 'order', 'parry']; // js/tips.js STEPS; P17-08: and the parry
  /** What the guide remembers as done: a fight's lessons, the opening's own steps (P17-06) the first day's (P17-09, js/first-day.js) and the first week's (P17-10, js/first-week.js). */
  const lessons = () => [...LESSONS, ...(CL.firstDay?.IDS || []), ...(CL.firstWeek?.IDS || []), ...Object.values(CL.content.table('quests') || {}).filter((q) => q.opening).flatMap((q) => q.stages.flatMap((st) => (st.steps || []).map((x) => x.id)))];
  const QUEST_STATUS = ['active', 'done', 'failed'];
  const MAX_FLAGS = 200;
  const MAX_NOTES = 20;
  const PLACE_ROLES = ['home', 'village', 'border', 'fort', 'rival_fort', 'rival_town', 'fence_town', 'start'];
  const REALM_ROLES = ['crown', 'rival'];
  const OPENING_PEOPLE = ['giver', 'witness', 'driver']; // P13-00: the opening's people, data/factions.js story.opening
  const OPENING_WORDS = ['picture', 'ask', 'held', 'cart', 'outside', 'saw', 'rules', 'place', 'look_home', 'look_border', 'look_rival']; // P17-06: {opening:key}
  const PEOPLE_ROLES = ['elder', 'recruiter', 'innkeeper', 'merchant', 'crown_agent', 'rival_agent', 'caravan', ...OPENING_PEOPLE, 'recipient'];
  const STREET_ROLES = ['elder', 'recruiter', 'innkeeper', 'merchant']; // spoken in person by your start town's people
  const ROLES = [...REALM_ROLES, ...PLACE_ROLES, 'camp', 'hideout', ...PEOPLE_ROLES];
  // P13-00 (D-P13a): the rescue's hideout is a ride of 0.5–1.5 game hours from the start for a new hero
  // alone, over open ground (no river away from its crossings, no mountain or marsh), off the road and
  // clear of every place. The ride aimed for, then the others, nearest first.
  const HIDEOUT = { hours: [1, 0.75, 1.25, 0.5, 1.5], least: 0.5, most: 1.5, clear: 2.5, step: 0.05, dirs: 16 };
  const OPEN_GROUND = ['road', 'grass', 'forest', 'hills', 'ford', 'bridge'];
  // P13-01: the buttons a stage's guide may point at (the settlement menu's and the HUD's).
  const GUIDE_BUTTONS = ['#recruitA', '#recruitB', '#recruitC', '#volunteersBtn', '#contractsBtn', '#tradeBtn', '#buyFoodA', '#buyFoodB', '#restBtn', '#primaryBtn', '#secondaryBtn', '#waitBtn'];
  const COND_KEYS = ['flag', 'not', 'all', 'any', 'quest', 'gold', 'renown', 'level', 'soldiers', 'rep', 'standing', 'skill', 'attribute', 'origin', 'has', 'owner', 'at', 'companion', 'room', 'veteran', 'follower', 'lastBattle', 'visited', 'loyalty', 'together', 'motive', 'region', 'soldier', 'crown'];
  // P13-07: what a remark may answer: the retinue's events (js/retinue.js EVENTS) and the chronicle's moments.
  // P13-08: toll_refused, Reavers wanting a toll sent off (js/parties.js, intimidate).
  const REMARK_EVENTS = ['bandits_beaten', 'kingdom_attacked', 'toll_paid', 'toll_refused', 'caravan_saved', 'paid', 'unpaid', 'battle_won', 'battle_lost', 'soldier_fell', 'place_reached', 'tourney', 'sold_gain', 'sold_loss', 'road_quiet'];
  const REMARK_MATCH = { place_reached: ['place'], tourney: ['place', 'result'], battle_won: ['kind'], battle_lost: ['kind'] };
  const REMARK_COOLDOWN = 7; // days, unless a line says
  const REMARK_GAP = 1 / 24; // P13-08: one remark a moment: none within an hour of the last (a battle's fallen, win and foe are one moment)
  // P13-14: your own sale at a market (js/trade.js), and a new day on the road when nobody has spoken for QUIET_DAYS.
  const SALES = ['sold_gain', 'sold_loss'];
  const QUIET_DAYS = 3;
  const MOTIVE_IDS = ['guard', 'glory', 'loyal', 'restless', 'coin', 'land']; // js/nobles.js MOTIVES
  // Every placeholder text may use; {lord} only where a lord can be cast (a place, or a remark on reaching one).
  const WORDS = ['name', 'gold', 'renown', 'company', 'soldiers', 'gift', 'settlement', 'veteran', 'fallen', 'lastPlace', 'companion', 'lord', 'region'];
  const MAX_VISITED = 400;
  const EFFECT_KEYS = ['set', 'clear', 'add', 'gold', 'renown', 'xp', 'food', 'rep', 'give', 'take', 'equip', 'attribute', 'recruit', 'start', 'stage', 'complete', 'fail', 'owner', 'message', 'note', 'companion', 'part', 'send', 'recall', 'ending', 'honourVeteran', 'retinue', 'origin', 'loyalty', 'gift', 'drill'];

  const ORIGIN_MOMENTS = ['hideout', 'handoff']; // P13-05: when an origin's edge comes in the rescue
  const camp = () => CL.campaign;
  const quest = (id) => CL.content.table('quests')[id] || null;
  const tree = (id) => CL.content.table('dialogue')[id] || null;
  const isFlagValue = (v) => ['boolean', 'string'].includes(typeof v) || (typeof v === 'number' && Number.isFinite(v));

  /** A new campaign's story. P9-08: a sandbox world (no story) begins as the others are after theirs. */
  function blank(realm = null) {
    return { flags: CL.world?.map().sandbox ? { ending: 'sandbox' } : {}, quests: {}, visits: {}, training: {}, cast: castFor(realm), words: blankWords(), remarks: { said: {}, by: {}, at: null }, guide: { level: 'full', done: [] } };
  }

  const state = (c = camp()) => {
    if (!c.story) c.story = blank(c.startRealm);
    return c.story;
  };
  /** P13-07: what the small words remember: the last battle, the last soldier lost, places reached. */
  const blankWords = () => ({ lastBattle: null, fallen: null, lastPlace: null, visited: [] });
  const words = (c) => (state(c).words ||= blankWords());
  /** P13-07: the remarks' memory: when each line was last said, and the day each speaker last spoke. */
  const remarkState = (c) => (state(c).remarks ||= { said: {}, by: {}, at: null });

  // ---- The cast (P10-04) ----

  const F = (id) => CL.realm.faction(id); // P9-03: every realm through CL.realm
  /** What the cast is read from: the live world (CL), or a content table set and one of its maps (content checks). */
  const liveWorld = () => ({ S: CL.content.table('settlements'), map: CL.world.map(), faction: F });
  const worldOf = (C, map) => ({ S: C.settlements || {}, map, faction: (id) => C.factions?.[id] || null });
  const realmsIn = (w) => (w.map.factions || []).filter((f) => w.faction(f) && !w.faction(f).freeCity && f !== w.map.outlaws);
  const realmsOf = () => realmsIn(liveWorld());
  /** A realm's start town: its `start` (data/factions.js), else its first town, else the world's start. */
  function startIn(w, realm) {
    const f = w.faction(realm);
    if (f?.start && w.S[f.start]) return w.S[f.start];
    return Object.values(w.S).find((s) => s.ownerFaction === realm && s.type === 'town') || null;
  }
  const startOf = (realm) => startIn(liveWorld(), realm);
  /** The kingdoms a new game may begin in: every realm of the world with a start town. */
  const startRealms = () => realmsOf().filter((f) => startOf(f));
  /** The realm a new game begins in when none is chosen: the one holding the world's start. */
  const defaultRealm = () => CL.content.table('settlements')[CL.world.map().start]?.ownerFaction || startRealms()[0] || null;

  /**
   * The story's cast for a game begun in `realm`, from the map as its data begins it (so the same
   * realm always gives the same cast; Valedorn gives the original March story's). Null if the world
   * cannot cast it (no rival, fort or village).
   */
  function castFor(realm) {
    if (!CL.world || !CL.content.table('settlements')) return null;
    return castIn(liveWorld(), realm || defaultRealm());
  }

  /** The cast in a world `w` (liveWorld or worldOf): castFor's rules, for the live game and for content checks. */
  function castIn(w, realm) {
    const home = startIn(w, realm);
    if (!home) return null;
    const all = Object.values(w.S);
    const d = (a, b) => Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY);
    const nearest = (list, score) => list.slice().sort((a, b) => score(a) - score(b) || (a.id < b.id ? -1 : 1))[0] || null;
    const own = (f, type) => all.filter((s) => s.ownerFaction === f && s.type === type);
    const rival = nearest(realmsIn(w).filter((f) => f !== realm && startIn(w, f)).map((id) => ({ id, town: startIn(w, id) })), (r) => d(home, r.town));
    if (!rival) return null;
    const rt = rival.town;
    // Each side's fort nearest the other's land: the one it holds against it.
    const facing = (f) => (s) => Math.min(...all.filter((x) => x.ownerFaction === f).map((x) => d(s, x)));
    const fort = nearest(own(realm, 'fort'), facing(rival.id));
    const rivalFort = nearest(own(rival.id, 'fort'), facing(realm));
    const village = nearest(own(realm, 'village'), (s) => d(s, home));
    if (!fort || !rivalFort || !village) return null;
    const fence = nearest(all.filter((s) => s.type === 'village' && s.id !== village.id), (s) => d(s, rt));
    const border = nearest(own(realm, 'village').filter((s) => s.id !== village.id && s.id !== fence?.id), (s) => d(s, fort)) || village;
    const sites = Object.values(w.map.sites || {}).filter((s) => s.encounter);
    const lair = nearest(sites, (s) => d(s, home));
    return {
      crown: realm,
      rival: rival.id,
      home: home.id,
      village: village.id,
      border: border.id,
      fort: fort.id,
      rival_fort: rivalFort.id,
      rival_town: rt.id,
      fence_town: (fence || village).id,
      camp: lair?.id || null,
      // P13-00: the opening (D-P13a): it starts at the village; the hideout is a point near it.
      start: village.id,
      hideout: hideoutNear(w, village),
    };
  }

  /**
   * P13-00: where the rescue band waits: a point a ride of about an hour from `start` for a new hero
   * alone (HIDEOUT), found the same way every time. Null if no direction gives one.
   * @returns {{ x: number, y: number, hours: number } | null}
   */
  function hideoutNear(w, start) {
    const m = w.map;
    const k = m.aspect ?? CL.world.MAP_ASPECT_DEFAULT;
    const speed = m.baseSpeed > 0 ? m.baseSpeed : 3.2;
    const bounds = m.bounds || { w: 100, h: 100 };
    const ground = (x, y) => CL.world.terrainOn(m, w.S, x, y);
    const spots = [...Object.values(w.S), ...Object.values(m.sites || {})];
    const clear = (x, y) => spots.every((s) => Math.hypot(s.mapX - x, (s.mapY - y) * k) >= HIDEOUT.clear);
    let best = null;
    for (let i = 0; i < HIDEOUT.dirs; i++) {
      const a = (i / HIDEOUT.dirs) * 2 * Math.PI;
      const [ux, uy] = [Math.cos(a), Math.sin(a) / k]; // a unit of gameplay distance in this direction
      let hours = 0;
      let open = true;
      for (let r = HIDEOUT.step; r < 12 && open; r += HIDEOUT.step) {
        const [x, y] = [start.mapX + ux * r, start.mapY + uy * r];
        const t = ground(x, y);
        if (!OPEN_GROUND.includes(t) || x < 0 || y < 0 || x > bounds.w || y > bounds.h) open = false;
        else hours += HIDEOUT.step / (speed * m.terrain[t]);
        if (!open || hours < HIDEOUT.least) continue;
        if (hours > HIDEOUT.most) break;
        if (t === 'road' || !clear(x, y)) continue;
        const rank = HIDEOUT.hours.findIndex((h) => hours >= h - 0.125 && hours <= h + 0.125);
        const score = (rank < 0 ? HIDEOUT.hours.length : rank) * 10 + Math.abs(hours - 1) + (t === 'forest' ? 0 : 0.5);
        if (!best || score < best.score) best = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, hours: Math.round(hours * 100) / 100, score };
      }
    }
    return best && { x: best.x, y: best.y, hours: best.hours };
  }

  /** @returns {Record<string, any> | null} role → id (P13-00: the hideout a point) */
  const castOf = (c = camp()) => c?.story?.cast || null;
  const isRole = (v) => typeof v === 'string' && v[0] === '@';
  /** A value with its role resolved: '@fort' → 'greywall_fort'. Anything else is itself. */
  function resolve(v, c = camp()) {
    if (Array.isArray(v)) return v.map((x) => resolve(x, c));
    if (!isRole(v)) return v;
    return castOf(c)?.[v.slice(1)] ?? null;
  }

  /** A cast person: { name, short, he, his, him, tag?, frames? }, from a town's streets or a realm's story people. */
  function person(role, c = camp()) {
    const k = castOf(c);
    if (!k) return null;
    if (STREET_ROLES.includes(role) || role === 'recipient') {
      const n = CL.town?.cast(k.home, role === 'recipient' ? 'elder' : role); // P13-00: the recipient is home's elder or official
      return n ? { name: n.name, short: n.short || n.name, he: 'they', his: 'their', him: 'them', npc: n.id } : null;
    }
    const p = realmPerson(k, role);
    const words = { he: ['he', 'his', 'him'], she: ['she', 'her', 'her'], they: ['they', 'their', 'them'] }[p?.he] || ['they', 'their', 'them'];
    return p ? { ...p, he: words[0], his: words[1], him: words[2] } : null;
  }

  /** A role's person in the realms' story data: an envoy, a caravan master, or (P13-00) one of your realm's opening people. */
  function realmPerson(k, role) {
    if (OPENING_PEOPLE.includes(role)) return F(k.crown)?.story?.opening?.[role] || null;
    return F(role === 'crown_agent' ? k.crown : k.rival)?.story?.[role === 'caravan' ? 'caravan' : 'agent'] || null;
  }

  const COMPASS = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
  /** The word for a role in text: {cast:role} or {cast:role.field}. */
  function castWord(c, role, field) {
    const k = castOf(c);
    if (!k || !ROLES.includes(role)) return role;
    if (PEOPLE_ROLES.includes(role)) {
      const p = person(role, c);
      return String(p?.[field || 'name'] ?? p?.name ?? role);
    }
    const id = k[role];
    if (REALM_ROLES.includes(role)) {
      const f = F(id);
      if (!f) return role;
      if (field === 'name') return f.name;
      if (field === 'ruler') return CL.realm.titled(CL.realm.rulerOf(id, c), c); // P17-06
      if (field === 'banner' || field === 'colour' || field === 'court') return f.story?.[field] || f.short;
      if (field === 'a') return `${/^[AEIOU]/.test(f.short) ? 'an' : 'a'} ${f.short}`;
      return f.short;
    }
    // P13-00: the hideout is a point, named by your realm's opening ("the old mill").
    const hideout = () => id && { mapX: id.x, mapY: id.y, name: F(k.crown)?.story?.opening?.hideout };
    const s = role === 'hideout' ? hideout() : role === 'camp' ? CL.world.map().sites?.[id] : CL.content.table('settlements')[id];
    if (!s?.name) return role;
    if (field === 'dir') {
      const h = CL.content.table('settlements')[k.home];
      const a = Math.atan2(-(s.mapY - h.mapY), s.mapX - h.mapX);
      return COMPASS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
    }
    if (field === 'lord') { // P17-06: who holds it now
      const pid = CL.content.table('settlements')[id] ? CL.realm.holderOf(id, c) : null;
      return pid == null ? 'the lord' : pid === CL.realm.PLAYER ? 'you' : CL.realm.titled(pid, c);
    }
    if (field === 'place') return s.placeName || s.name;
    return s.name;
  }

  /** The regions the story is told in (its `home` land: the gentler bands, the "Beyond" tip). */
  const homeLands = new WeakMap();
  function homeLand(rid, c = camp()) {
    const k = castOf(c);
    if (!k) return undefined;
    if (!homeLands.has(k)) {
      const S = CL.content.table('settlements');
      homeLands.set(k, new Set([k.home, k.rival_town, k.fort].map((id) => S[id] && CL.world.regionIdAt(S[id].mapX, S[id].mapY)).filter(Boolean)));
    }
    return homeLands.get(k).has(rid);
  }

  /** The forts the story decides (no siege or grant) until an ending: the contested fort and the rival's. */
  function locksFort(c, sid) {
    const k = castOf(c);
    return Boolean(k) && (sid === k.fort || sid === k.rival_fort) && !state(c).flags.ending;
  }

  /** Are realms a and b the story's pair, held in tension until an ending? */
  function holdsPair(c, a, b) {
    const k = castOf(c);
    return Boolean(k) && ((a === k.crown && b === k.rival) || (a === k.rival && b === k.crown)) && !state(c).flags.ending;
  }

  /**
   * The story dialogue a town's person speaks (a tree with `cast` of a street role, whose `visible`
   * holds), or null. The first that holds, in the table's order.
   */
  function streetDialogue(sid, npcId, c = camp()) {
    const k = castOf(c);
    if (!k || sid !== k.home) return null;
    // One that holds only for a while (an opening quest's, with `visible`) before the person's own.
    const trees = Object.values(CL.content.table('dialogue')).filter((t) => STREET_ROLES.includes(t.cast) && person(t.cast, c)?.npc === npcId && test(t.visible, c));
    return (trees.find((t) => t.visible) || trees[0])?.id || null;
  }

  // ---- Conditions ----

  /** A number test: a bare number means "at least"; otherwise { gte, lte, eq }. */
  function compare(v, t) {
    if (typeof t === 'number') return v >= t;
    if (t == null || typeof t !== 'object') return false;
    if ('gte' in t && !(v >= t.gte)) return false;
    if ('lte' in t && !(v <= t.lte)) return false;
    if ('eq' in t && v !== t.eq) return false;
    return true;
  }

  function questStatus(c, id) {
    return state(c).quests[id]?.status || 'unstarted';
  }

  /**
   * P13-06: is the guided opening on (its quest, `opening: true`, active)? Until the handoff the giver
   * feeds the company, no wage falls, and the world's bands let it pass (js/upkeep.js, js/parties.js).
   */
  function openingOn(c = camp()) {
    if (!c?.story) return false;
    for (const q of Object.values(CL.content.table('quests') || {})) if (q.opening && questStatus(c, q.id) === 'active') return true;
    return false;
  }

  /** P13-06: the opening's way while it is on, from the start to the hideout: { from, to } map points, or null. */
  function openingWay(c = camp()) {
    if (!openingOn(c)) return null;
    const k = c.story.cast;
    const s = k?.start && CL.content.get('settlements', k.start);
    const h = k?.hideout;
    return s && h && typeof h === 'object' ? { from: { x: s.mapX, y: s.mapY }, to: { x: h.x, y: h.y } } : null;
  }

  function test(cond, c = camp()) {
    if (cond == null) return true;
    if (Array.isArray(cond)) return cond.every((x) => test(x, c));
    const s = state(c);
    if ('all' in cond) return cond.all.every((x) => test(x, c));
    if ('any' in cond) return cond.any.some((x) => test(x, c));
    if ('not' in cond) return !test(cond.not, c);
    if ('flag' in cond) {
      if ('is' in cond) return s.flags[cond.flag] === cond.is;
      if ('gte' in cond || 'lte' in cond || 'eq' in cond) return compare(Number(s.flags[cond.flag]) || 0, cond);
      return Boolean(s.flags[cond.flag]);
    }
    if ('quest' in cond) {
      if ('stage' in cond) return s.quests[cond.quest]?.status === 'active' && s.quests[cond.quest].stage === cond.stage;
      return questStatus(c, cond.quest) === (cond.is || 'active');
    }
    if ('gold' in cond) return compare(c.gold, cond.gold);
    if ('renown' in cond) return compare(c.renown, cond.renown);
    if ('level' in cond) return compare(c.character?.level || 1, cond.level);
    if ('soldiers' in cond) return compare(c.roster.filter((x) => x.woundedUntil === null).length, cond.soldiers);
    if ('rep' in cond) return compare(CL.realm.score(c, resolve(cond.rep, c)), cond);
    if ('standing' in cond) return CL.realm.standing(c, resolve(cond.standing, c)) === cond.is;
    if ('skill' in cond) return compare(CL.character.skill(cond.skill, c), cond);
    if ('attribute' in cond) return compare(CL.character.attribute(cond.attribute, c), cond);
    if ('origin' in cond) return c.character?.origin === cond.origin;
    if ('crown' in cond) return castOf(c)?.crown === cond.crown;
    if ('has' in cond) return (c.inventory[cond.has] || 0) > 0 || Object.values(c.equipment || {}).includes(cond.has);
    if ('owner' in cond) return CL.realm.owner(resolve(cond.owner, c), c) === resolve(cond.is, c);
    if ('at' in cond) return c.world.location === resolve(cond.at, c);
    if ('companion' in cond) return companionWith(c, cond.companion, cond.is === 'fit');
    if ('room' in cond) return CL.party.partyCap(c) - CL.party.headcount(c) >= cond.room;
    if ('veteran' in cond) return Boolean(veteranHere(c, cond.veteran));
    if ('follower' in cond) return Boolean(c.followers?.[cond.follower]);
    if ('lastBattle' in cond) return words(c).lastBattle === cond.lastBattle;
    if ('visited' in cond) {
      const sid = resolve(cond.visited, c);
      return c.world?.location === sid || words(c).visited.includes(sid);
    }
    if ('loyalty' in cond) {
      const m = CL.retinue?.find(c, cond.loyalty?.id);
      return Boolean(m) && m.loyalty >= (cond.loyalty.min ?? 0);
    }
    if ('together' in cond) {
      const { id, days = 0 } = cond.together;
      const since = s.flags[`${id}_since`];
      return companionWith(c, id) && typeof since === 'number' && c.day - since >= days;
    }
    if ('soldier' in cond) {
      if (cond.is === 'up') return c.roster.some((s) => s.id === state(c).flags[`${cond.soldier}_id`] && s.woundedUntil === null);
      return soldierState(cond.soldier, c) === cond.is;
    }
    if ('motive' in cond) {
      const pid = lordOf(c);
      return pid != null && pid !== CL.realm?.PLAYER && Boolean(CL.nobles?.motives(c, pid).includes(cond.motive));
    }
    if ('region' in cond) return CL.world?.regionAt(c.world.x, c.world.y, c)?.id === cond.region;
    return false;
  }

  /** P17-29: the witness as a soldier of yours: 'serving', 'fell', 'left' (deserted, retired), or 'home' (never joined). */
  function soldierState(role, c = camp()) {
    const id = state(c).flags[`${role}_id`];
    if (typeof id !== 'number') return 'home';
    if (c.roster.some((s) => s.id === id) || (CL.detachments?.active(c) || []).some((d) => d.soldiers.some((s) => s.id === id))) return 'serving';
    return c.honour?.list.find((h) => h.id === id)?.how === 'fell' ? 'fell' : 'left';
  }

  /** P13-07: is a companion with you (Mara, or one of the retinue), and with `fit` also unhurt and not away? */
  function companionWith(c, id, fit = false) {
    if (CL.companion.has(c, id)) return !fit || CL.companion.fit(c);
    const m = CL.retinue?.find(c, id);
    return Boolean(m) && !m.detached && (!fit || CL.retinue.fit(m));
  }

  /** P13-07: the companions with you now, by id (Mara first). */
  function companionsWith(c, fit = false) {
    const out = [];
    if (CL.companion.has(c) && (!fit || CL.companion.fit(c))) out.push(CL.companion.get(c).id);
    for (const m of CL.retinue?.list(c) || []) if (!m.detached && (!fit || CL.retinue.fit(m))) out.push(m.id);
    return out;
  }

  const companionName = (id) => CL.content.table('companions')[id]?.name || id;

  // P13-07: who a line speaks for. A scene or a remark may name its lord; otherwise the holder of the place you stand in.
  let scope = {};
  /** Run `fn` with `ctx` as the words' scope ({ lord, speaker }). */
  function withScope(ctx, fn) {
    const was = scope;
    scope = { ...was, ...ctx };
    try {
      return fn();
    } finally {
      scope = was;
    }
  }
  function lordOf(c) {
    if (scope.lord != null) return scope.lord;
    const sid = c.world?.location;
    return sid ? CL.realm?.holderOf(sid, c) ?? null : null;
  }

  /** P13-07: the soldier longest in the company (the earliest joined; before the records counts as first). */
  function longestServing(c, fit = false) {
    const list = c.roster.filter((s) => !fit || s.woundedUntil === null);
    return list.sort((a, b) => (a.joined ?? -1) - (b.joined ?? -1) || a.id - b.id)[0] || null;
  }

  /** The most-travelled soldier born where the company is, with at least `n` battles (V2-Q). @param {Campaign} c */
  function veteranHere(c, n = 1) {
    const here = c.world?.location;
    if (!here) return null;
    const born = c.roster.filter((s) => s.origin === here && s.record.battles >= n);
    return born.sort((a, b) => b.record.battles - a.record.battles || a.id - b.id)[0] || null;
  }

  // ---- Effects ----

  function apply(effects, c = camp(), ctx = {}) {
    for (const e of effects || []) if (!e.if || test(e.if, c)) applyOne(e, c, ctx);
  }

  const NEIGHBOURS = '@neighbours';
  /** P17-06: the start village's volunteers (its green's) who are not in your company, by name. */
  function neighbours(c) {
    const mine = new Set(c.roster.map((x) => x.name));
    return (CL.town?.hubFor(castOf(c)?.start)?.volunteers || []).map((v) => v.name).filter((n) => !mine.has(n));
  }

  function applyOne(e, c, ctx) {
    const s = state(c);
    if ('set' in e) s.flags[e.set] = 'to' in e ? e.to : true;
    else if ('clear' in e) delete s.flags[e.clear];
    else if ('add' in e) s.flags[e.add] = (Number(s.flags[e.add]) || 0) + ('by' in e ? e.by : 1);
    else if ('gold' in e) {
      if (e.gold > 0) CL.accounts.earn(c, e.gold, 'story');
      else CL.accounts.spend(c, Math.min(c.gold, -e.gold), 'story');
    }
    else if ('renown' in e) c.renown = Math.max(0, c.renown + e.renown);
    else if ('xp' in e) CL.character.award('quest', e.xp, c);
    else if ('food' in e) c.food = Math.max(0, c.food + e.food);
    else if ('rep' in e) CL.realm.adjust(c, resolve(e.rep, c), e.by, ctx.reason || 'story');
    else if ('give' in e) c.inventory[e.give] = (c.inventory[e.give] || 0) + (e.n || 1);
    else if ('take' in e) {
      const left = (c.inventory[e.take] || 0) - (e.n || 1);
      if (left > 0) c.inventory[e.take] = left;
      else delete c.inventory[e.take];
    } else if ('attribute' in e) {
      const a = c.character?.attributes;
      if (a && e.attribute in a) a[e.attribute] = Math.min(CL.character.MAX_ATTRIBUTE ?? 20, a[e.attribute] + ('by' in e ? e.by : 1));
    } else if ('equip' in e) {
      const it = CL.content.table('items')[e.equip];
      if (it?.slot) {
        const old = c.equipment[it.slot];
        if (old) c.inventory[old] = (c.inventory[old] || 0) + 1;
        c.equipment[it.slot] = it.id;
      }
    } else if ('recruit' in e) {
      const troop = isRole(e.recruit) ? F(resolve(e.recruit, c))?.recruits?.[0] : e.recruit;
      for (let i = 0; troop && i < (e.n || 1) && CL.party.headcount(c) < CL.party.partyCap(c); i++) {
        const s = CL.save.addSoldier(c, troop);
        if (e.name === '@witness') state(c).flags.witness_id = s.id; // P17-29: known however they are called later
        if (e.name) s.name = (e.name === NEIGHBOURS ? neighbours(c)[0] : person(roleOf(e.name), c)?.name) || s.name; // P13-04: a cast person joins (the witness); P17-06: or a neighbour
        CL.events.emit(c, 'SoldierRecruited', { soldierId: s.id, troop, settlement: c.world?.location ?? null, via: 'story' });
      }
    } else if ('gift' in e) {
      // P17-06: the driver's gift, once.
      const it = s.flags.q0_gift ? null : giftOf(c);
      if (it) {
        s.flags.q0_gift = true;
        c.inventory[it.id] = (c.inventory[it.id] || 0) + 1;
        if (e.gift === 'wear') CL.character.equip(it.id, c);
      }
    } else if ('start' in e) start(c, e.start);
    else if ('stage' in e) setStage(c, e.quest || ctx.quest, e.stage);
    else if ('complete' in e) finish(c, e.complete, 'done');
    else if ('fail' in e) finish(c, e.fail, 'failed');
    else if ('owner' in e) CL.realm.setOwner(c, resolve(e.owner, c), resolve(e.to, c), ctx.reason || 'story');
    else if ('message' in e) CL.ui.message(format(e.message, c));
    else if ('note' in e) note(c, e.quest || ctx.quest, format(e.note, c));
    else if ('companion' in e) CL.companion.join(c, e.companion);
    else if ('part' in e) CL.companion.part(c, e.part, e.reason || 'parted');
    else if ('loyalty' in e) CL.retinue.adjust(c, e.loyalty, e.by); // P13-09: a request answered
    else if ('retinue' in e) CL.retinue.join(c, e.retinue); // a companion of the wider world joins (P7-06)
    else if ('send' in e) {
      CL.detachments?.callBackCompanion(c); // away leading a patrol: called back first (P7-05)
      CL.companion.send(c, e.send);
    }
    else if ('recall' in e) CL.companion.recall(c, e.recall);
    else if ('drill' in e) CL.drill[e.drill === 'start' ? 'start' : 'skip'](c); // P17-08
    else if ('ending' in e) showEnding(c, e.quest || ctx.quest, e.ending);
    else if ('honourVeteran' in e) {
      const v = veteranHere(c);
      if (v) {
        v.xp += e.honourVeteran;
        CL.soldiers.note(v, { day: c.day, kind: 'feted', place: c.world.location });
      }
    } else if ('origin' in e) {
      // P13-05 (D-P13d): your origin's edge at this moment of the rescue (data/origins.js), once.
      const flag = `origin_${e.origin}`;
      const o = CL.content.table('origins')?.[c.character?.origin];
      if (!s.flags[flag] && o?.[e.origin]) {
        s.flags[flag] = true;
        apply(o[e.origin], c, { ...ctx, reason: `origin ${o.id}` });
      }
    }
  }

  // ---- Endings (GDD §4 Q4: "show a brief ending panel, return to sandbox") ----

  /** The ending's title and words, with its conditional lines resolved. */
  function endingView(c, questId, key) {
    const e = quest(questId)?.endings?.[key];
    if (!e) return null;
    const text = e.pages ? e.pages.map((p) => nodeText({ text: p.text }, c)).filter(Boolean).join(' ') : nodeText({ text: e.text }, c);
    return { key, title: format(e.title, c), text };
  }

  function showEnding(c, questId, key) {
    const v = endingView(c, questId, key);
    if (!v) return;
    state(c).flags.ending = key;
    CL.diag.log('info', 'Ending', { quest: questId, ending: key });
    // W-07 (D-W5): the ending sets the kingdoms' relation it names; the usual rules take over after.
    const rel = quest(questId).endings[key].relations;
    if (rel) CL.realm.setRelation(c, resolve(rel.between[0], c), resolve(rel.between[1], c), rel.to, `ending ${key}`);
    CL.ending?.record(c, questId, key); // P17-29: its facts, in the chronicle
    CL.ui.showEnding?.(v);
  }

  // ---- Quests ----

  function start(c, id) {
    const q = quest(id);
    if (!q || questStatus(c, id) !== 'unstarted') return false;
    state(c).quests[id] = { status: 'active', stage: q.stages[0].id, notes: [], startedDay: c.day, stageDay: c.day };
    CL.diag.log('info', 'Quest started', { quest: id });
    apply(q.stages[0].begin, c, { quest: id, reason: `quest ${id}` });
    ensureBands(c);
    CL.ui.message(`New quest: ${format(q.title, c)}`);
    return true;
  }

  function setStage(c, id, stageId) {
    const q = quest(id);
    const r = state(c).quests[id];
    if (!q || r?.status !== 'active' || !q.stages.some((st) => st.id === stageId)) return false;
    for (const x of q.stages.find((st) => st.id === r.stage)?.steps || []) lessonDone(c, x.id); // P17-06
    r.stage = stageId;
    r.stageDay = c.day;
    delete r.expired;
    CL.diag.log('info', 'Quest stage', { quest: id, stage: stageId });
    apply(q.stages.find((st) => st.id === stageId).begin, c, { quest: id, reason: `quest ${id}` });
    ensureBands(c);
    return true;
  }

  /** Close a quest. A finished quest pays its rewards (gold, renown, xp, reputation). */
  function finish(c, id, status) {
    const q = quest(id);
    const r = state(c).quests[id];
    if (!q || r?.status !== 'active') return false;
    r.status = status;
    r.stage = null;
    r.endedDay = c.day;
    if (status === 'done') {
      CL.audio?.play('quest');
      const w = q.rewards || {};
      if (w.gold) CL.accounts.earn(c, w.gold, `quest: ${q.title}`);
      if (w.renown) c.renown += w.renown;
      if (w.xp) CL.character.award('quest', w.xp, c);
      for (const [f, n] of Object.entries(w.rep || {})) CL.realm.adjust(c, resolve(f, c), n, `quest ${id}`);
      CL.ui.message(`Quest complete: ${format(q.title, c)}${w.gold ? ` · +${CL.count(w.gold, 'crown')}` : ''}${w.renown ? ` · +${w.renown} renown` : ''}`);
    } else CL.ui.message(`Quest failed: ${format(q.title, c)}`);
    CL.diag.log('info', 'Quest ended', { quest: id, status });
    if (status === 'done' && q.common && q.opening) CL.tips?.markOpeningDone?.(); // P13-05: this device has played the opening
    CL.chronicle?.quest(c, id, status); // the company chronicle (V2-10)
    ensureBands(c);
    return true;
  }

  const SKIP_MODES = ['map', 'town', 'settlement', 'talk', 'journal', 'create', 'title'];

  /**
   * P17-04: the opening left behind, from any point of it: what is still missing is given (the quest's
   * `skipKeeps`: the witness, the company, the origin's edges), its rewards paid and the letter handed
   * over, so every way in ends in one state. Never in a fight, and never twice.
   */
  function skipOpening(c = camp()) {
    if (!SKIP_MODES.includes(CL.game.mode) || CL.game.resultNext) return false; // P17-06: nor in the scene before a fight's result
    const q = Object.values(CL.content.table('quests') || {}).find((x) => x.opening && x.skip);
    const s = state(c);
    if (!q || s.quests[q.id] && s.quests[q.id].status !== 'active') return false;
    CL.game.travel = null;
    const why = { quest: q.id, reason: `quest ${q.id} skipped` };
    apply(q.skipKeeps, c, why);
    s.quests[q.id] = { notes: [], startedDay: c.day, stageDay: c.day, ...s.quests[q.id], status: 'done', stage: null, endedDay: c.day };
    c.renown += q.rewards?.renown || 0;
    if (q.rewards?.xp) CL.character.award('quest', q.rewards.xp, c);
    guideState(c).level = 'off';
    CL.diag.log('info', 'Quest skipped', { quest: q.id });
    apply(q.skip, c, why);
    ensureBands(c);
    return true;
  }

  /** P17-04: the rest of the opening without its lessons: no cards, no drill, no list of steps. */
  function leaveGuide(c = camp()) {
    if (guideState(c).level !== 'full') return false;
    guideState(c).level = 'story';
    CL.diag.log('info', 'Guide left');
    return true;
  }

  /**
   * A new game's opening: your origin's start (P10-05), then the common quest (`common: true`; P13-04 the
   * rescue, q0) begins at once. `plain` (bots, scripts) passes the rescue by its `skip` effects alone;
   * `skip` (Skip the opening) is skipOpening, above. `guide` (P17-04): 'full' or 'story'.
   */
  function opening(c = camp(), { plain = false, skip = false, guide: level = 'full' } = {}) {
    if (state(c).flags.ending) return;
    if (plain || GUIDE_LEVELS.includes(level)) guideState(c).level = plain ? 'off' : level; // P17-09: a bot has no guide
    // P10-05: your origin's start (`plain`, for bots and scripts: none).
    const o = plain ? null : CL.content.table('origins')?.[c.character?.origin];
    apply(o?.begin, c, { reason: 'origin' });
    if (o?.situation && !skip) CL.ui.message(format(o.situation, c));
    if (o?.quest) start(c, o.quest);
    else {
      for (const q of Object.values(CL.content.table('quests') || {})) {
        if (!q.common) continue;
        if (plain && q.skip) skipQuest(c, q.id);
        else if (skip && q.opening) skipOpening(c);
        else start(c, q.id);
      }
    }
  }

  /**
   * P13-04: a quest passed by, as if played (`skip` in data/quests.js): done without its rewards, and its
   * `skip` effects given (the rescue's letter, the next quest). The plain start for bots and scripts.
   */
  function skipQuest(c, id) {
    const q = quest(id);
    if (!q?.skip || questStatus(c, id) !== 'unstarted') return false;
    state(c).quests[id] = { status: 'done', stage: null, notes: [], startedDay: c.day, stageDay: c.day, endedDay: c.day };
    CL.diag.log('info', 'Quest skipped', { quest: id });
    apply(q.skip, c, { quest: id, reason: `quest ${id} skipped` });
    return true;
  }

  /** P13-09: a companion has left for good: a request of theirs still open (a quest's `companion`) ends unfinished. */
  function companionLeft(c, id) {
    for (const q of Object.values(CL.content.table('quests') || {})) if (q.companion === id) finish(c, q.id, 'failed');
  }

  /** P13-09: has the one this dialogue belongs to something new to say (an option marked `fresh`)? */
  function hasNews(dialogueId, c = camp()) {
    const t = tree(dialogueId);
    return Boolean(t?.nodes[startNode(t, c)]?.options?.some((o) => o.fresh && test(o.if, c)));
  }

  // ---- P17-13: what someone here has for you ----

  const NEWS_WORDS = 'Has news';
  const PAY_WORDS = 'Collect your pay';

  /** The quest this dialogue would move on now, or offers, from what you could say in it today: { active: id | null, main: id | null, errand: id | null }. */
  function leadsTo(dialogueId, c) {
    const out = { active: null, main: null, errand: null };
    const t = tree(dialogueId);
    if (!t) return out;
    const status = (id) => questStatus(c, id);
    const seen = new Set();
    const queue = [startNode(t, c)];
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id) || !t.nodes[id]) continue;
      seen.add(id);
      for (const o of t.nodes[id].options || []) {
        if (!test(o.if, c)) continue;
        for (const e of o.do || []) {
          if (e.if && !test(e.if, c)) continue;
          const moves = e.complete || (e.stage && (e.quest || o.quest));
          if (moves && status(moves) === 'active' && state(c).quests[moves].stage !== e.stage) out.active ||= moves;
          if (e.start && status(e.start) === 'unstarted') out[quest(e.start)?.side ? 'errand' : 'main'] ||= e.start;
        }
        if (o.next) queue.push(o.next);
      }
    }
    // A stage that waits for this talk, or whose guide points at the speaker.
    const role = typeof t.cast === 'string' ? t.cast : null;
    for (const { id, st } of currentStages(c)) {
      const heard = (st.on || []).some((x) => x.event === 'talk' && (!x.if || test(x.if, c)) && x.match?.dialogue === dialogueId && (!x.match.node || seen.has(x.match.node)));
      if (heard || (role && st.guide?.point === `@${role}`)) out.active ||= id;
    }
    return out;
  }

  /**
   * What the person has for you, or null: { kind: 'quest' | 'payment' | 'news', words, quest }. The words
   * are the same on the town page, in the streets, in More people and in the Journal.
   * `who`: { dialogue?, action? }, a person of the streets or a dialogue here.
   */
  function matter(c, sid, who) {
    const to = who.dialogue ? leadsTo(who.dialogue, c) : null;
    const q = to?.active || to?.main;
    if (q) return { kind: 'quest', words: `Quest: ${format(quest(q).title, c)}`, quest: q };
    if (who.action === 'tavern' && c.contract?.status === 'done' && c.contract.giver === sid) return { kind: 'payment', words: PAY_WORDS, quest: null };
    if (to?.errand || (who.dialogue && hasNews(who.dialogue, c))) return { kind: 'news', words: NEWS_WORDS, quest: to?.errand || null };
    return null;
  }

  const MATTERS = ['quest', 'payment', 'news'];
  /** The one order of people everywhere: a quest, a payment, news, services, then others; as they came within each. `of`: each one's { matter, service }. */
  function byMatter(list, of) {
    const rank = (x) => {
      const { matter: m, service } = of(x);
      return m ? MATTERS.indexOf(m.kind) : MATTERS.length + (service ? 0 : 1);
    };
    return list.map((x, i) => ({ x, i, r: rank(x) })).sort((a, b) => a.r - b.r || a.i - b.i).map((e) => e.x);
  }

  function note(c, id, text) {
    const r = state(c).quests[id];
    if (!r || !text) return;
    r.notes.push(text);
    if (r.notes.length > MAX_NOTES) r.notes.shift();
  }

  /** Where a stage band stands: beside a settlement or site, or between two of them (halfway, or `along`). */
  function placeOf(id) {
    id = resolve(id);
    if (id && typeof id === 'object') return { x: id.x, y: id.y }; // P13-04: the hideout, a point
    const s = CL.content.table('settlements')[id] || CL.world.map().sites[id];
    return s ? { x: s.mapX, y: s.mapY } : null;
  }

  function bandSpot(spec) {
    if (spec.between) {
      const [a, b] = spec.between.map(placeOf);
      const t = spec.along ?? 0.5;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    const p = placeOf(spec.near);
    if (resolve(spec.near) && typeof resolve(spec.near) === 'object') return p; // P13-04: on the hideout itself
    const [x, y] = CL.world.clampToMap(p.x + 3, p.y + 2, 2); // beside the place, inside the map (W-04)
    return { x, y };
  }

  /** A band spec as cast: a `realm` and `force` become that realm's patrol and its story troops. */
  function bandOf(spec, c = camp()) {
    const out = { ...spec };
    if (spec.name) out.name = format(spec.name, c);
    if (spec.text) out.text = format(spec.text, c);
    if (!spec.realm) return out;
    const f = F(resolve(spec.realm, c));
    return { ...out, template: f?.story?.patrol, troops: { ...(f?.story?.[spec.force] || {}) } };
  }

  /** A stage's bands: its `band` and any `bands`. */
  const stageBands = (st) => [st?.band, ...(st?.bands || [])].filter(Boolean);

  /** The stage band spec behind a quest band's tag (for its encounter text). */
  function bandSpec(tag, c = camp()) {
    for (const [id, r] of Object.entries(state(c).quests)) {
      if (r.status !== 'active') continue;
      const band = stageBands(quest(id)?.stages.find((st) => st.id === r.stage)).find((b) => b.tag === tag);
      if (band) return bandOf(band, c);
    }
    return null;
  }

  /** Keep exactly the bands that active quest stages need on the map. */
  function ensureBands(c = camp()) {
    if (!c?.parties || !c.story) return;
    const wanted = new Map();
    for (const [id, r] of Object.entries(c.story.quests)) {
      if (r.status !== 'active') continue;
      for (const band of stageBands(quest(id)?.stages.find((st) => st.id === r.stage))) wanted.set(band.tag, band);
    }
    for (const p of [...c.parties]) {
      if (p.questTag && !wanted.has(p.questTag)) c.parties.splice(c.parties.indexOf(p), 1);
    }
    for (const [tag, spec] of wanted) {
      if (c.parties.some((p) => p.questTag === tag)) continue;
      const at = bandSpot(spec);
      CL.parties.spawnQuestBand(c, bandOf(spec, c), at.x, at.y);
    }
  }

  /** As the clock moves: a stage whose deadline has passed runs its expire effects, once. */
  function tick(c = camp()) {
    if (!c?.story) return;
    for (const [id, r] of Object.entries(c.story.quests)) {
      if (r.status !== 'active' || r.expired === r.stage) continue;
      const st = quest(id)?.stages.find((x) => x.id === r.stage);
      if (!st?.deadline || c.day < (r.stageDay ?? r.startedDay) + st.deadline) continue;
      r.expired = r.stage;
      CL.diag.log('info', 'Quest deadline passed', { quest: id, stage: r.stage });
      apply(st.expire, c, { quest: id, reason: `quest ${id}` });
    }
  }

  /** Days left on the current stage's deadline, or null. */
  function deadlineLeft(c, id) {
    const r = state(c).quests[id];
    const st = r?.status === 'active' && quest(id)?.stages.find((x) => x.id === r.stage);
    if (!st?.deadline || r.expired === r.stage) return null;
    return (r.stageDay ?? r.startedDay) + st.deadline - c.day;
  }

  const matches = (match, payload, c = camp()) =>
    Object.entries(match || {}).every(([k, v]) => {
      const want = resolve(v, c);
      return Array.isArray(want) ? want.includes(payload[k]) : payload[k] === want;
    });

  /**
   * Something happened in the world. Every active quest's current stage gets a look; the first
   * matching trigger of a stage fires. Returns the number of triggers that fired.
   */
  function emit(name, payload = {}, c = camp()) {
    if (!c?.story) return 0;
    // P13-07: the small words remember, and someone may say something.
    if (name === 'battle') {
      words(c).lastBattle = payload.win ? 'won' : 'lost';
      // P13-08: a win over raiders is one moment with their beating (js/retinue.js says it next): both kinds of line may answer.
      const on = payload.win ? (payload.kind === 'bandit' ? ['battle_won', 'bandits_beaten'] : 'battle_won') : 'battle_lost';
      remark(c, on, { kind: payload.kind || null });
    }
    if (name === 'enter' && payload.settlement) {
      const w = words(c);
      w.lastPlace = payload.settlement;
      if (!w.visited.includes(payload.settlement) && w.visited.length < MAX_VISITED) w.visited.push(payload.settlement);
      remark(c, 'place_reached', { place: payload.settlement });
    }
    let fired = 0;
    for (const [id, r] of Object.entries(state(c).quests)) {
      if (r.status !== 'active') continue;
      const stage = quest(id)?.stages.find((st) => st.id === r.stage);
      const hit = (stage?.on || []).find((t) => t.event === name && matches(t.match, payload, c) && test(t.if, c));
      if (!hit) continue;
      apply(hit.do, c, { quest: id, reason: `quest ${id}` });
      fired++;
    }
    CL.firstDay?.heard(c, name); // P17-09
    CL.firstWeek?.heard(c, name, payload); // P17-10
    if (fired) CL.diag.log('info', 'Story event', { event: name, payload, fired });
    return fired;
  }

  // ---- Remarks (P13-07) ----

  /** Who could say a line now: { id, name } for a fit companion with you, or the longest-serving fit soldier; or null. */
  function speakerFor(c, who) {
    if (who === 'soldier') {
      const s = longestServing(c, true);
      return s ? { id: 'soldier', name: s.name } : null;
    }
    return companionWith(c, who, true) ? { id: who, name: companionName(who) } : null;
  }

  /**
   * Something happened (one of REMARK_EVENTS, with its facts): at most one remark is said. Of the lines
   * that answer it, whose speaker is with you and fit and hasn't spoken today, off their rest and whose
   * facts and conditions hold: one that names the event's facts (`match`: a homecoming) before a general
   * one (P13-08), then the one said longest ago (never said first: of those, the speaker silent longest; then the table's order). Only
   * `only` speaks when given (a companion's own pay). `on` may list events of one moment. At most one
   * remark a moment (REMARK_GAP; a tournament's end is its own, and so is a market visit's selling). Returns { id, who, name, text } or null.
   */
  function remark(c, on, payload = {}, only = null) {
    if (!c?.story || !Array.isArray(c.roster)) return null;
    const r = remarkState(c);
    const ons = [on].flat();
    // P13-13: a tournament is a moment of its own (its bouts take no time on the clock: a word on reaching the town would silence it).
    // P13-14: so is selling (a town's clock stands still too), but one word a visit, however many sales.
    const table = CL.content.table('remarks') || {};
    const just = (day) => day != null && c.day >= day && c.day - day < REMARK_GAP;
    if (SALES.includes(ons[0])) {
      if (Object.keys(r.said).some((id) => SALES.includes(table[id]?.on) && just(r.said[id]))) return null;
    } else if (!ons.includes('tourney') && just(r.at)) return null;
    const today = Math.floor(c.day);
    // The line said longest ago; between two never said, the speaker who has been silent longest (P13-14).
    const sooner = (x, last, b) => (last == null && b.last == null ? (r.by[x.who] ?? -1) < (r.by[b.x.who] ?? -1) : (last ?? -Infinity) < (b.last ?? -Infinity));
    let best = null;
    for (const x of Object.values(table)) {
      if (!ons.includes(x.on) || (only && x.who !== only) || r.by[x.who] === today) continue;
      const last = r.said[x.id];
      if (last != null && c.day - last < (x.cooldown ?? REMARK_COOLDOWN)) continue;
      const sp = speakerFor(c, x.who);
      if (!sp || !matches(x.match, payload, c) || !withScope({ speaker: x.who }, () => test(x.when, c))) continue;
      const sharp = x.match ? 1 : 0;
      if (!best || sharp > best.sharp || (sharp === best.sharp && sooner(x, last, best))) best = { x, sp, last, sharp };
    }
    if (!best) return null;
    const { x, sp } = best;
    const text = withScope({ speaker: x.who }, () => format(x.text, c));
    r.said[x.id] = c.day;
    r.by[x.who] = today;
    r.at = c.day;
    utter(c, { who: x.who, name: sp.name, text });
    CL.diag.log('info', 'Remark', { id: x.id, on: x.on, who: x.who, text });
    return { id: x.id, who: x.who, name: sp.name, text };
  }

  /** P13-14: a new day on the road, and nobody has said a word for QUIET_DAYS: someone may (from advanceDays). @param {Campaign} c @param {number} from */
  function roadDay(c, from) {
    if (!c?.story || Math.floor(from) === Math.floor(c.day) || c.world?.location || CL.game?.mode !== 'map') return null;
    return c.day - (remarkState(c).at ?? 0) < QUIET_DAYS ? null : remark(c, 'road_quiet');
  }

  /** Someone says something: the message line with their name, and the chronicle keeps it (P13-07; a lord too, P13-10). */
  function utter(c, { who, name, text }) {
    const line = `${name}: “${text}”`;
    CL.ui?.message(line);
    // P13-08: a message said just after it (the toll paid, a battle's result) would hide it at once: then both show.
    if (typeof queueMicrotask === 'function')
      queueMicrotask(() => {
        const m = CL.game?.message;
        if (!CL.game?.held?.lines.includes(line) && m && m !== line && !m.includes(line)) CL.ui?.message(`${m} ${line}`);
      });
    CL.chronicle?.add(c, { day: c.day, kind: 'remark', who, name, text });
  }

  // P13-07: a soldier lost is remembered by name, and someone may speak of them.
  CL.events?.on('SoldierKilled', (e, c) => {
    const s = /** @type {any} */ (e.soldier);
    if (!c?.story || !s?.name) return;
    words(c).fallen = String(s.name).slice(0, 40);
    remark(c, 'soldier_fell', {});
  });

  // ---- Dialogue ----

  function format(text, c = camp()) {
    const here = c.world?.location ? CL.content.get('settlements', c.world.location).name : 'the road';
    return String(text)
      .replace(/\{opening:([a-z_]+)\}/g, (_, k) => F(castOf(c)?.crown)?.story?.opening?.words?.[k] ?? '') // P17-06: first, for it names people too
      .replace(/\{company\}/g, () => joined(c.roster.map((x) => x.name)))
      .replace(/\{soldiers\}/g, () => String(c.roster.length))
      .replace(/\{gift\}/g, () => giftWords(c))
      .replace(/\{name\}/g, c.character?.name || 'wanderer')
      .replace(/\{gold\}/g, String(c.gold))
      .replace(/\{renown\}/g, String(c.renown))
      .replace(/\{settlement\}/g, here)
      .replace(/\{veteran\}/g, () => (veteranHere(c) || longestServing(c))?.name || 'your veteran')
      .replace(/\{fallen\}/g, () => words(c).fallen || 'a fallen comrade')
      .replace(/\{lastPlace\}/g, () => CL.content.table('settlements')[words(c).lastPlace]?.name || here)
      .replace(/\{companion\}/g, () => {
        const id = companionsWith(c).find((x) => x !== scope.speaker);
        return id ? companionName(id) : 'your companion';
      })
      .replace(/\{lord\}/g, () => {
        const pid = lordOf(c);
        return pid != null && pid !== CL.realm?.PLAYER ? CL.realm.titled(pid, c) : 'the lord';
      })
      .replace(/\{region\}/g, () => CL.world?.regionAt(c.world.x, c.world.y, c)?.name || 'these lands')
      .replace(/\{([Cc])ast:([a-z_]+)(?:\.([a-z]+))?\}/g, (_, k, role, field) => {
        const w = castWord(c, role, field);
        return k === 'C' ? w.charAt(0).toUpperCase() + w.slice(1) : w;
      })
      .replace(/\{flag:([a-z0-9_:]+)\}/g, (_, f) => String(state(c).flags[f] ?? 0));
  }

  const joined = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] || 'you');

  /** P17-06: the opening quest's gift: the first piece of its list the hero can wear in a place still empty (else the first), or null. */
  function giftOf(c = camp()) {
    const q = Object.values(CL.content.table('quests') || {}).find((x) => x.opening && x.gift);
    const items = (q?.gift || []).map((id) => CL.content.table('items')[id]).filter(Boolean);
    return items.find((it) => !c.equipment[it.slot] && !CL.gear.stops(CL.gear.checkItem(c, it.id))) || items[0] || null;
  }
  function giftWords(c) {
    const it = giftOf(c);
    return it ? `${it.name}: +${it.stats.armor || 0} armour` : '';
  }

  /**
   * A node's words. `text` is a string or a list of entries (strings or { if, text }); every
   * matching entry is joined, so conditional lines compose. With `cycle`, one matching entry is
   * shown per visit instead, rotating.
   */
  function nodeText(node, c = camp(), visit = 0) {
    const entries = (Array.isArray(node.text) ? node.text : [node.text]).filter((x) => typeof x === 'string' || test(x.if, c));
    const words = entries.map((x) => (typeof x === 'string' ? x : x.text));
    if (!words.length) return '';
    return format(node.cycle ? words[visit % words.length] : words.join(' '), c);
  }

  /** The node a conversation opens on: the first `start` entry whose condition holds. */
  function startNode(t, c = camp()) {
    if (typeof t.start === 'string') return t.start;
    for (const s of t.start) {
      if (typeof s === 'string') return s;
      if (test(s.if, c)) return s.node;
    }
    return Object.keys(t.nodes)[0];
  }

  /** Begin talking: returns a conversation { dialogue, node, text, options }. */
  function talk(dialogueId, c = camp()) {
    const t = tree(dialogueId);
    if (!t) return null;
    const s = state(c);
    const visit = s.visits[dialogueId] || 0;
    s.visits[dialogueId] = visit + 1;
    const conv = view(dialogueId, startNode(t, c), c, visit);
    emit('talk', { dialogue: dialogueId, node: conv.node }, c);
    return conv;
  }

  function view(dialogueId, nodeId, c = camp(), visit = state(c).visits[dialogueId] || 0) {
    const t = tree(dialogueId);
    const node = t.nodes[nodeId];
    const options = (node.options || [])
      .map((o, i) => ({ ...o, index: i, text: format(o.text, c), ...(o.note ? { note: format(o.note, c) } : {}) }))
      .filter((o) => test(o.if, c));
    return { dialogue: dialogueId, speaker: format(node.speaker || t.speaker, c), who: node.who || null, node: nodeId, moment: node.moment || null, text: nodeText(node, c, Math.max(0, visit)), options, services: node.services !== false };
  }

  /** Pick an option: apply its effects and move on. Returns the next view, or null when the talk ends. */
  function choose(conv, index, c = camp()) {
    const t = tree(conv.dialogue);
    const o = t.nodes[conv.node].options?.[index];
    if (!o || !test(o.if, c)) return conv;
    apply(o.do, c, { quest: o.quest, reason: `dialogue ${conv.dialogue}` });
    CL.diag.log('info', 'Dialogue choice', { dialogue: conv.dialogue, node: conv.node, option: index });
    if (!o.next) return null;
    const next = view(conv.dialogue, o.next, c);
    emit('talk', { dialogue: conv.dialogue, node: o.next }, c);
    return next;
  }

  /** Conversations on offer at a settlement (dialogues with `place`, a settlement or a place role). */
  function peopleAt(sid, c = camp()) {
    return Object.values(CL.content.table('dialogue')).filter((t) => t.place && resolve(t.place, c) === sid && test(t.visible, c));
  }

  /** A dialogue's speaker, as cast. */
  const speakerOf = (t, c = camp()) => format(t.speaker, c);

  /**
   * A cast dialogue's look in the streets (P10-G3, drawn by the art kit): its tag (none when nobody gave one, P17-01); a companion's own look,
   * or a role (the person's, else a traveller's); a woman's when the person is one.
   */
  function lookOf(t, c = camp()) {
    const p = typeof t.cast === 'string' ? person(t.cast, c) : null;
    const realmP = typeof t.cast === 'string' && !STREET_ROLES.includes(t.cast) && t.cast !== 'recipient' && castOf(c) ? realmPerson(castOf(c), t.cast) : null;
    const gender = t.gender || ((realmP?.he || p?.he) === 'she' ? 'female' : null);
    return { tag: t.tag || realmP?.tag || p?.tag || null, role: t.role || realmP?.role || (gender === 'female' ? 'townswoman' : 'townsman'), companion: t.companion || null, gender, ...(realmP?.look ? { figure: realmP.look } : {}) }; // P17-01: `figure`, how the opening's people look (data/factions.js); P13-09: one who is not cast may give their own
  }

  // ---- Guidance (P13-01) ----

  /** The current stage of every active quest: [{ id, r, st }]. */
  function currentStages(c = camp()) {
    if (!c?.story) return [];
    const out = [];
    for (const [id, r] of Object.entries(c.story.quests)) {
      if (r.status !== 'active') continue;
      const st = quest(id)?.stages.find((x) => x.id === r.stage);
      if (st) out.push({ id, r, st });
    }
    return out;
  }

  /** A place's map point and name: a settlement, a site, or the hideout ({ id, x, y, name }), or null. */
  function spotOf(v, c = camp()) {
    const id = resolve(v, c);
    if (id && typeof id === 'object') {
      const n = F(castOf(c)?.crown)?.story?.opening?.hideout || 'the hideout';
      return { id: 'hideout', x: id.x, y: id.y, name: n.charAt(0).toUpperCase() + n.slice(1) };
    }
    const s = CL.content.table('settlements')[id] || CL.world.map().sites?.[id];
    return s ? { id, x: s.mapX, y: s.mapY, name: s.name } : null;
  }

  /** The guide of the current stage, if any: { quest, text, point, due } (due: the card is to be shown). */
  function guide(c = camp()) {
    const hit = currentStages(c).find((x) => x.st.guide);
    if (!hit) return null;
    const g = hit.st.guide;
    return { quest: hit.id, title: format(quest(hit.id).title, c), text: format(g.text, c), point: g.point || null, due: guideState(c).level === 'full' && hit.r.cue !== hit.r.stage };
  }

  /** P17-02: the guide's own memory in the campaign: how much it says, and the lessons done in a fight. */
  const guideState = (c = camp()) => (state(c).guide ||= { level: 'full', done: [] });
  function lessonDone(c, id) {
    if (!c || !lessons().includes(id)) return;
    const { done } = guideState(c);
    if (!done.includes(id)) done.push(id);
  }

  /**
   * P17-02: the first steps while the opening's quest is on and the guide is with you, or null:
   * { title, n, of, steps: [{ id, text, where, point, state: 'done' | 'now' | 'next' }] }. P17-06: a stage may
   * have several; those before the current stage are done, and so is one the guide remembers or whose `done` holds.
   */
  function firstSteps(c = camp()) {
    const hit = currentStages(c).find(({ id }) => quest(id).opening);
    if (!hit || guideState(c).level !== 'full') return null;
    const stages = quest(hit.id).stages;
    const at = stages.indexOf(hit.st);
    const { done } = guideState(c);
    const all = stages.flatMap((st, i) => (st.steps || []).filter((x) => !x.if || test(x.if, c)).map((x) => ({ x, over: i < at || (i === at && done.includes(x.id)) || Boolean(x.done && test(x.done, c)) })));
    const now = all.findIndex((s) => !s.over);
    if (now < 0) return null;
    return { title: 'First steps', n: now + 1, of: all.length, steps: all.map(({ x, over }, i) => ({ id: x.id, text: format(x.text, c), where: x.where ? format(x.where, c) : null, point: x.point || null, state: over ? 'done' : i === now ? 'now' : 'next' })) };
  }

  /** P17-06: who walks up to you in `sid` for a current stage (a dialogue's cast), or null. */
  function comes(c, sid) {
    const st = currentStages(c).find((x) => x.st.comes && resolve(x.st.hold?.place || '@start', c) === sid)?.st;
    return st ? roleOf(st.comes) : null;
  }

  /** P17-06: what is still to be pointed out on this ride: [{ text, spot }], or null (no such stage, told already, or no guide). */
  function looks(c = camp()) {
    const st = currentStages(c).find((x) => x.st.look)?.st;
    if (!st || guideState(c).level !== 'full' || guideState(c).done.includes('look')) return null;
    return st.look.map((l) => ({ text: format(l.text, c), spot: spotOf(l.at, c) })).filter((l) => l.spot);
  }

  /** The guide's card has been shown: not again until the next stage, or the next refusal. */
  function cueShown(c = camp()) {
    for (const { r, st } of currentStages(c)) if (st.guide) r.cue = r.stage;
  }

  /** A refused action: the card comes up once more. */
  function remind(c = camp()) {
    for (const { r, st } of currentStages(c)) if (st.guide) delete r.cue;
    CL.tips?.cue?.();
  }

  /** The hold on a settlement, if a current stage keeps the player there: { quest, text }, or null. */
  function holdAt(c, sid) {
    const hit = currentStages(c).find(({ st }) => st.hold && resolve(st.hold.place, c) === sid && !(st.hold.until && test(st.hold.until, c)));
    return hit ? { quest: hit.id, text: format(hit.st.hold.text, c) } : null;
  }

  /** Leaving `sid`: refused while a stage holds the player there (with its words and the card). */
  function refuseLeave(c = camp(), sid = c?.world?.location) {
    const h = sid ? holdAt(c, sid) : null;
    if (!h) return false;
    CL.ui.message(h.text);
    CL.diag.log('info', 'Leave refused', { quest: h.quest, settlement: sid });
    remind(c);
    return true;
  }

  /** The places the current stages mark on the map: [{ quest, id, x, y, name }]. P17-10: the road you chose first (`road` false: without it). */
  function marks(c = camp(), road = true) {
    const list = currentStages(c).flatMap(({ id, st }) => {
      const s = st.mark ? spotOf(st.mark, c) : null;
      return s ? [{ quest: id, ...s }] : [];
    });
    const own = road && !openingOn(c) ? CL.firstWeek?.road(c)?.spot : null;
    return own ? [{ quest: null, ...own }, ...list.filter((m) => m.id !== own.id)] : list;
  }

  /** P13-04: the conversation a current stage opens on the map (`scene`, a dialogue id), or null. */
  function scene(c = camp()) {
    return currentStages(c).find(({ st }) => st.scene)?.st.scene || null;
  }

  /** P17-29: who meets you on the road now (a current stage's `meet`, not met yet): a dialogue id, or null. */
  const meeting = (c = camp()) => currentStages(c).flatMap(({ st }) => st.meet || []).find((m) => !state(c).flags[`met_${m.who}`] && test(m.if, c))?.who || null;
  /** They have met you: never again. */
  function met(c, who) {
    state(c).flags[`met_${who}`] = true;
  }

  /** A mark's words, the same in the Journal and Where you stand. */
  const markWords = (m) => `Marked on the map: ${m.name}.`;

  /**
   * The volunteers on offer at `sid` for a current stage: { quest, troop, left, fee } (fee in crowns,
   * 0 when the quest pays), or null. Enough to bring the company to n; followers count.
   */
  function volunteers(c, sid) {
    for (const { id, st } of currentStages(c)) {
      const v = st.volunteers;
      if (!v || resolve(v.at || st.hold?.place || '@start', c) !== sid) continue;
      const troop = isRole(v.troop) ? F(resolve(v.troop, c))?.recruits?.[0] : v.troop;
      if (!troop || !CL.content.table('troops')[troop]) continue;
      return { quest: id, troop, left: Math.max(0, v.n - c.roster.length), fee: v.fee === 'giver' ? 0 : v.fee };
    }
    return null;
  }

  /** Enlist one volunteer here, if there is one, room and the fee. Not from the place's own men. `who`: { name }, one met on the green (P17-05). */
  function enlist(c = camp(), who = null) {
    const sid = c.world?.location;
    const v = sid ? volunteers(c, sid) : null;
    if (!v || v.left < 1 || CL.party.headcount(c) >= CL.party.partyCap(c) || c.gold < v.fee) return false;
    if (v.fee) CL.accounts.spend(c, v.fee, `hiring a ${CL.content.troop(v.troop).name}`);
    const s = CL.save.addSoldier(c, v.troop);
    s.name = who?.name || neighbours(c)[0] || s.name;
    CL.events.emit(c, 'SoldierRecruited', { soldierId: s.id, troop: v.troop, settlement: sid, via: 'volunteer' });
    CL.diag.log('info', 'Volunteer enlisted', { quest: v.quest, troop: v.troop, fee: v.fee });
    emit('recruit', { troop: v.troop, settlement: sid }, c);
    return true;
  }

  // P13-02 (D-P13f): how far a guided ride may stray: the way may be `slack` times the direct distance,
  // and a ride is never further from the goal than its start was (with a little room at the start).
  const ROUTE = { slack: 1.5, room: 0.05 };

  /** The current stage's route, if any: { quest, r, to, from, slack, text }. */
  function route(c = camp()) {
    const hit = currentStages(c).find((x) => x.st.route);
    if (!hit) return null;
    const rt = hit.st.route;
    const to = spotOf(rt.to, c);
    const from = spotOf(rt.from || '@start', c);
    if (!to || !from) return null;
    return { quest: hit.id, r: hit.r, to, from, slack: rt.slack ?? ROUTE.slack, text: rt.text ? format(rt.text, c).replace(/\{compass\}/g, compassTo(c, to)) : `Wrong road. ${to.name} lies ${compassTo(c, to)}.` };
  }

  /** The compass word from the company toward a spot. */
  function compassTo(c, s) {
    const a = Math.atan2(-(s.y - c.world.y), s.x - c.world.x);
    return COMPASS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
  }

  /** Is (x, y) on the way of route `rt`? */
  function onTheWay(rt, x, y) {
    const d = CL.world.mapDist;
    const direct = d(rt.from.x, rt.from.y, rt.to.x, rt.to.y);
    if (direct <= 0) return true;
    return d(rt.from.x, rt.from.y, x, y) + d(x, y, rt.to.x, rt.to.y) <= rt.slack * direct && d(x, y, rt.to.x, rt.to.y) <= direct * (1 + ROUTE.room);
  }

  /**
   * P13-02: as the company rides, is it leashed here? A stray off the way stops it once (true: halt the
   * ride), with the route's words, the card and the goal pulsing; riding on from there is the player's
   * choice. Back on the way, the next stray is stopped again. Given where the step began (px, py), the
   * company is stopped where it left the way, whatever the map's speed: returns that point { x, y }, or null.
   */
  function leash(c, x, y, px = x, py = y) {
    const rt = route(c);
    if (!rt) return null;
    if (onTheWay(rt, x, y)) {
      delete rt.r.strayed;
      return null;
    }
    if (rt.r.strayed) return null;
    rt.r.strayed = true;
    let at = { x, y };
    if (onTheWay(rt, px, py)) {
      // The edge of the way along the step, by halving: the first point past it.
      let [a, b] = [0, 1];
      for (let i = 0; i < 16; i++) {
        const m = (a + b) / 2;
        if (onTheWay(rt, px + (x - px) * m, py + (y - py) * m)) a = m;
        else b = m;
      }
      at = { x: px + (x - px) * b, y: py + (y - py) * b };
    }
    CL.ui.message(rt.text);
    CL.diag.log('info', 'Route stray', { quest: rt.quest, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    remind(c);
    return at;
  }

  // ---- Journal ----

  /** Quest Journal rows (GDD screen 10): active first, then finished. */
  function journal(c = camp()) {
    const rows = [];
    for (const [id, r] of Object.entries(state(c).quests)) {
      const q = quest(id);
      if (!q) continue;
      const stage = q.stages.find((st) => st.id === r.stage);
      const left = deadlineLeft(c, id);
      const objective = stage ? format(stage.journal, c) + (left !== null ? ` (${Math.max(0, left).toFixed(1)} days left)` : '') : null;
      const m = stage?.mark && r.status === 'active' ? spotOf(stage.mark, c) : null;
      rows.push({ id, title: format(q.title, c), status: r.status, objective, mark: m ? markWords(m) : null, notes: r.notes.slice(), summary: format(q.summary || '', c), side: Boolean(q.side) });
    }
    const order = { active: 0, done: 1, failed: 2 };
    return rows.sort((a, b) => order[a.status] - order[b.status]);
  }

  /** The quest to show in the HUD strip: the most recently started active one. */
  function currentQuest(c = camp()) {
    const active = Object.entries(state(c).quests).filter(([, r]) => r.status === 'active');
    if (!active.length) return null;
    active.sort((a, b) => b[1].startedDay - a[1].startedDay);
    const [id, r] = active[0];
    const q = quest(id);
    const left = deadlineLeft(c, id);
    const objective = format(q.stages.find((st) => st.id === r.stage)?.journal || '', c) + (left !== null ? ` (${Math.max(0, left).toFixed(1)} days left)` : '');
    return { id, title: format(q.title, c), objective };
  }

  // ---- Content checks (called by ContentDB.validate) ----

  // A realm, place or site, or a role of its kind (P10-04).
  const roleOf = (v) => (isRole(v) ? v.slice(1) : null);
  const realmKnown = (v, C) => (roleOf(v) ? REALM_ROLES.includes(roleOf(v)) : Boolean(C.factions?.[v]));
  const placeKnown = (v, C) => (roleOf(v) ? PLACE_ROLES.includes(roleOf(v)) : Boolean(C.settlements?.[v]));
  const fortKnown = (v, C) => (roleOf(v) ? ['fort', 'rival_fort'].includes(roleOf(v)) : C.settlements?.[v]?.type === 'fort');
  const spotKnown = (v, C) => {
    const map = Object.values(C.world_map || {})[0];
    return roleOf(v) ? [...PLACE_ROLES, 'camp'].includes(roleOf(v)) : Boolean(C.settlements?.[v] || map?.sites?.[v]);
  };

  function checkLines(text, C, where, err) {
    const lines = Array.isArray(text) ? text : [text];
    if (!lines.length || lines.some((x) => typeof x !== 'string' && typeof x?.text !== 'string')) return err(`${where}: needs text`);
    for (const x of lines) if (typeof x === 'object') checkCond(x.if, C, where, err);
    checkText(lines, where, err);
  }
  function checkCond(cond, C, where, err) {
    if (cond == null) return;
    if (Array.isArray(cond)) {
      for (const x of cond) checkCond(x, C, where, err);
      return;
    }
    if (typeof cond !== 'object') {
      err(`${where}: condition must be an object`);
      return;
    }
    const k = COND_KEYS.find((key) => key in cond);
    if (!k) {
      err(`${where}: unknown condition ${JSON.stringify(cond)}`);
      return;
    }
    if (k === 'all' || k === 'any') {
      if (!Array.isArray(cond[k])) err(`${where}: ${k} needs a list`);
      else for (const x of cond[k]) checkCond(x, C, where, err);
      return;
    }
    if (k === 'not') {
      checkCond(cond.not, C, where, err);
      return;
    }
    if (k === 'quest') {
      if (!C.quests?.[cond.quest]) err(`${where}: unknown quest ${cond.quest}`);
      else if ('stage' in cond && !C.quests[cond.quest].stages.some((s) => s.id === cond.stage)) err(`${where}: unknown stage ${cond.stage}`);
      if ('is' in cond && !['unstarted', ...QUEST_STATUS].includes(cond.is)) err(`${where}: bad quest status ${cond.is}`);
    }
    if ((k === 'rep' || k === 'standing') && !realmKnown(cond[k], C)) err(`${where}: unknown faction ${cond[k]}`);
    if (k === 'has' && !C.items?.[cond.has]) err(`${where}: unknown item ${cond.has}`);
    if ((k === 'owner' || k === 'at') && !placeKnown(cond[k], C)) err(`${where}: unknown settlement ${cond[k]}`);
    if (k === 'owner' && 'is' in cond && !realmKnown(cond.is, C)) err(`${where}: unknown faction ${cond.is}`);
    if (k === 'origin' && !C.origins?.[cond.origin]) err(`${where}: unknown origin ${cond.origin}`);
    if (k === 'crown' && (typeof cond.crown !== 'string' || (C.factions?.[cond.crown] && !C.factions[cond.crown].story))) err(`${where}: crown is a realm the story is told from, not ${cond.crown}`); // one this world does not have is never yours
    if (k === 'skill' && !C.skills?.[cond.skill]) err(`${where}: unknown skill ${cond.skill}`);
    if (k === 'companion' && !C.companions?.[cond.companion]) err(`${where}: unknown companion ${cond.companion}`);
    if (k === 'soldier' && !(cond.soldier === 'witness' && ['serving', 'up', 'fell', 'left', 'home'].includes(cond.is))) err(`${where}: soldier is the witness: serving, up, fell, left or home`);
    if (k === 'veteran' && !(Number.isInteger(cond.veteran) && cond.veteran >= 0)) err(`${where}: veteran needs a number of battles`);
    if (k === 'follower' && !['quartermaster', 'merchant'].includes(cond.follower)) err(`${where}: unknown follower ${cond.follower}`);
    if (k === 'lastBattle' && !['won', 'lost'].includes(cond.lastBattle)) err(`${where}: lastBattle is won or lost`);
    if (k === 'visited' && !placeKnown(cond.visited, C)) err(`${where}: unknown settlement ${cond.visited}`);
    if (k === 'loyalty' && !(C.companions?.[cond.loyalty?.id]?.retinue && Number.isFinite(cond.loyalty.min ?? 0))) err(`${where}: loyalty needs a retinue companion's id and a min`);
    if (k === 'together' && !(C.companions?.[cond.together?.id] && Number.isFinite(cond.together.days ?? 0))) err(`${where}: together needs a companion's id and days`);
    if (k === 'motive' && !MOTIVE_IDS.includes(cond.motive)) err(`${where}: unknown motive ${cond.motive}`);
    if (k === 'region' && !Object.values(C.world_map || {}).some((m) => m.regions?.[cond.region])) err(`${where}: unknown region ${cond.region}`);
  }

  /** P13-07: every placeholder in a text is known, and {lord} is used only where a lord can be cast. */
  function checkText(text, where, err, { lord = true } = {}) {
    for (const t of Array.isArray(text) ? text : [text]) {
      const str = typeof t === 'string' ? t : t?.text;
      if (typeof str !== 'string') continue;
      for (const [, w] of str.matchAll(/\{([A-Za-z]+)(?::[^}]*)?\}/g)) {
        if (['flag', 'cast', 'Cast', 'compass', 'opening'].includes(w)) continue;
        if (!WORDS.includes(w)) err(`${where}: unknown placeholder {${w}}`);
        else if (w === 'lord' && !lord) err(`${where}: {lord} can't be cast here (no lord to speak of)`);
      }
    }
  }

  /** P13-07: data/remarks.js. */
  function checkRemarks(C, err) {
    for (const [id, x] of Object.entries(C.remarks || {})) {
      const w = `remark ${id}`;
      if (x.id !== id) err(`${w}: id is '${x.id}'`);
      if (x.who !== 'soldier' && !C.companions?.[x.who]) err(`${w}: unknown speaker ${x.who}`);
      if (!REMARK_EVENTS.includes(x.on)) err(`${w}: unknown event ${x.on}`);
      for (const k of Object.keys(x.match || {})) if (!(REMARK_MATCH[x.on] || []).includes(k)) err(`${w}: ${x.on} has no fact ${k}`);
      for (const pl of [x.match?.place ?? []].flat()) if (!placeKnown(pl, C)) err(`${w}: unknown place ${pl}`); // P13-08: one place, or a list
      if ('cooldown' in x && !(Number.isFinite(x.cooldown) && x.cooldown >= 0)) err(`${w}: cooldown needs days`);
      if (typeof x.text !== 'string' || !x.text) err(`${w}: needs text`);
      else checkText(x.text, w, err, { lord: x.on === 'place_reached' });
      checkCond(x.when, C, w, err);
    }
  }

  /** P13-10: data/noble_voices.js: every motive, and `plain`, has every kind of line. */
  function checkVoices(C, err) {
    const V = C.noble_voices || {};
    for (const m of Object.keys(V)) if (m !== 'plain' && !MOTIVE_IDS.includes(m)) err(`noble voices: unknown motive ${m}`);
    for (const m of [...MOTIVE_IDS, 'plain'])
      for (const k of new Set([...(CL.nobles?.VOICE_KINDS || []), ...Object.keys(V[m] || {}).filter((x) => x !== 'id')])) {
        const text = V[m]?.[k];
        if (CL.nobles && !CL.nobles.VOICE_KINDS.includes(k)) err(`noble voices ${m}: unknown kind ${k}`);
        else if (typeof text !== 'string' || !text) err(`noble voices ${m}: no ${k} line`);
        else for (const [w] of text.matchAll(/\{[^}]*\}/g)) if (w !== '{name}') err(`noble voices ${m} ${k}: unknown placeholder ${w}`);
      }
  }

  /** P13-12: a townsperson's { if, text } lines, and always a plain one to fall back on. */
  function checkTownLines(C, err) {
    for (const h of Object.values(C.town_hubs || {})) {
      for (const n of h.npcs || []) {
        const w = `town_hub ${h.id}: ${n.id}`;
        if (n.lines?.length && !n.lines.some((l) => typeof l === 'string')) err(`${w} needs a plain line`);
        for (const l of n.lines || []) {
          if (typeof l === 'string') continue;
          if (typeof l?.text !== 'string' || !l.text || !l.if) err(`${w}: a line is words, or { if, text }`);
          else checkCond(l.if, C, w, err);
        }
      }
    }
  }

  function checkEffects(list, C, where, err, questId) {
    if (list == null) return;
    if (!Array.isArray(list)) return err(`${where}: effects must be a list`);
    for (const e of list) {
      const k = EFFECT_KEYS.find((key) => e && key in e);
      if (!k) {
        err(`${where}: unknown effect ${JSON.stringify(e)}`);
        continue;
      }
      if (k === 'set' && 'to' in e && !isFlagValue(e.to)) err(`${where}: flag ${e.set} needs a simple value`);
      if (k === 'add' && 'by' in e && !Number.isFinite(e.by)) err(`${where}: add needs a number`);
      if (['gold', 'renown', 'xp', 'food'].includes(k) && !Number.isFinite(e[k])) err(`${where}: ${k} needs a number`);
      if (k === 'rep' && (!realmKnown(e.rep, C) || !Number.isFinite(e.by))) err(`${where}: bad rep effect`);
      if ((k === 'give' || k === 'take') && !C.items?.[e[k]]) err(`${where}: unknown item ${e[k]}`);
      if (k === 'recruit' && !(C.troops?.[e.recruit] || realmKnown(e.recruit, C) && isRole(e.recruit))) err(`${where}: unknown troop ${e.recruit}`);
      if (k === 'recruit' && e.name != null && !(isRole(e.name) && (e.name === NEIGHBOURS || PEOPLE_ROLES.includes(roleOf(e.name))))) err(`${where}: recruit name needs a person role, not ${e.name}`);
      if (k === 'drill' && !['start', 'skip'].includes(e.drill)) err(`${where}: drill is start or skip`);
      if (k === 'gift' && !['wear', 'pack'].includes(e.gift)) err(`${where}: gift is wear or pack`);
      if (k === 'equip' && !C.items?.[e.equip]?.slot) err(`${where}: equip needs an item that is worn`);
      if (k === 'attribute' && (!['str', 'agi', 'int', 'cha'].includes(e.attribute) || ('by' in e && !Number.isInteger(e.by)))) err(`${where}: attribute needs str, agi, int or cha`);
      if (['start', 'complete', 'fail'].includes(k) && !C.quests?.[e[k]]) err(`${where}: unknown quest ${e[k]}`);
      if (k === 'stage') {
        const q = C.quests?.[e.quest || questId];
        if (!q) err(`${where}: stage effect needs a quest`);
        else if (!q.stages.some((s) => s.id === e.stage)) err(`${where}: unknown stage ${e.stage}`);
      }
      if (k === 'owner' && (!fortKnown(e.owner, C) || !realmKnown(e.to, C))) err(`${where}: bad owner effect`);
      if (['companion', 'part', 'send', 'recall'].includes(k) && !C.companions?.[e[k]]) err(`${where}: unknown companion ${e[k]}`);
      if (k === 'retinue' && !C.companions?.[e.retinue]?.retinue) err(`${where}: unknown retinue companion ${e.retinue}`);
      if (k === 'loyalty' && !(C.companions?.[e.loyalty]?.retinue && e.by > 0)) err(`${where}: loyalty needs a retinue companion and by, above 0`);
      if (k === 'ending' && !C.quests?.[e.quest || questId]?.endings?.[e.ending]) err(`${where}: unknown ending ${e.ending}`);
      if (k === 'honourVeteran' && !Number.isFinite(e.honourVeteran)) err(`${where}: honourVeteran needs a number`);
      if (k === 'origin' && !ORIGIN_MOMENTS.includes(e.origin)) err(`${where}: origin effect is ${ORIGIN_MOMENTS.join(' or ')}`);
      if (e.if) checkCond(e.if, C, where, err);
    }
  }

  /**
   * P13-00: every start realm of a story world casts the opening: the start (a village that hires),
   * a hideout a short ride from it over open ground, and a recipient met in the home town's streets.
   */
  function checkOpening(C, err) {
    if (!CL.world?.terrainOn) return;
    for (const map of Object.values(C.world_map || {})) {
      if (map.sandbox || !C.quests || !Object.keys(C.quests).length) continue;
      const w = worldOf(C, map);
      for (const realm of realmsIn(w).filter((f) => startIn(w, f))) {
        const at = `opening of ${realm}`;
        const k = castIn(w, realm);
        if (!k) {
          err(`${at}: the story cannot be cast (no rival, fort or village)`);
          continue;
        }
        const said = w.faction(realm).story?.opening?.words || {}; // P17-06
        for (const key of OPENING_WORDS) {
          if (typeof said[key] !== 'string' || !said[key]) err(`${at}: its people have no words for ${key}`);
          else checkText(said[key], `${at} ${key}`, err);
        }
        if (!(w.S[k.start]?.services || []).includes('recruit')) err(`${at}: the start ${k.start} offers no hiring`);
        if (!k.hideout) err(`${at}: no hideout within a ride of ${HIDEOUT.least}–${CL.count(HIDEOUT.most, 'hour')} over open ground from ${k.start}`);
        const hub = Object.values(C.town_hubs || {}).find((h) => h.settlement === k.home);
        if (!(hub?.npcs || []).some((n) => !n.visible && ['elder', 'official'].includes(n.role))) err(`${at}: no recipient (an elder or official) in ${k.home}'s streets`);
      }
    }
  }

  /** P13-01: a stage's guide, hold, mark and volunteers name things that exist. */
  function checkGuidance(st, C, where, err) {
    const mapSpot = (v) => v === '@hideout' || spotKnown(v, C);
    const pointKnown = (p) => GUIDE_BUTTONS.includes(p) || (isRole(p) && (PEOPLE_ROLES.includes(roleOf(p)) || mapSpot(p)));
    if (st.guide) {
      const p = st.guide.point;
      if (typeof st.guide.text !== 'string' || !st.guide.text) err(`${where}: guide needs text`);
      const ok = p == null || pointKnown(p);
      if (!ok) err(`${where}: guide points at unknown ${p}`);
    }
    if (st.steps != null && !Array.isArray(st.steps)) err(`${where}: steps are a list`);
    for (const x of Array.isArray(st.steps) ? st.steps : []) {
      if (!/^[a-z_]+$/.test(x?.id || '')) err(`${where}: a step needs an id`);
      for (const key of ['text', 'where']) if (typeof x?.[key] !== 'string' || !x[key]) err(`${where}: step ${x?.id} needs ${key}`);
      if (x?.point != null && !pointKnown(x.point)) err(`${where}: step ${x.id} points at unknown ${x.point}`);
      checkText(`${x?.text} ${x?.where}`, `${where} step ${x?.id}`, err);
      checkCond(x?.if, C, `${where} step ${x?.id}`, err);
      checkCond(x?.done, C, `${where} step ${x?.id}`, err);
    }
    if (st.comes != null && !(isRole(st.comes) && OPENING_PEOPLE.includes(roleOf(st.comes)))) err(`${where}: comes needs one of the opening's people, not ${st.comes}`);
    for (const l of st.look || []) {
      if (!(isRole(l.at) && mapSpot(l.at))) err(`${where}: look needs a known place, not ${l.at}`);
      checkText(l.text, `${where} look`, err);
    }
    if (st.hold) {
      if (!placeKnown(st.hold.place, C)) err(`${where}: hold needs a known place, not ${st.hold.place}`);
      if (typeof st.hold.text !== 'string' || !st.hold.text) err(`${where}: hold needs text`);
      checkCond(st.hold.until, C, `${where} hold`, err);
    }
    if (st.mark != null && !mapSpot(st.mark)) err(`${where}: mark needs a known place, not ${st.mark}`);
    const rt = st.route;
    if (rt) {
      if (!(isRole(rt.to) && mapSpot(rt.to))) err(`${where}: route needs a place role to ride to, not ${rt.to}`);
      if (rt.from != null && !(isRole(rt.from) && mapSpot(rt.from))) err(`${where}: route from needs a place role, not ${rt.from}`);
      if (rt.slack != null && !(Number.isFinite(rt.slack) && rt.slack >= 1)) err(`${where}: route slack is a number of at least 1`);
      if (rt.text != null && (typeof rt.text !== 'string' || !rt.text)) err(`${where}: route text must be words`);
    }
    const v = st.volunteers;
    if (v) {
      if (!(C.troops?.[v.troop] || (isRole(v.troop) && realmKnown(v.troop, C)))) err(`${where}: volunteers need a troop or a realm role, not ${v.troop}`);
      if (!(Number.isInteger(v.n) && v.n > 0)) err(`${where}: volunteers need a number of men`);
      if (!(v.fee === 'giver' || (Number.isFinite(v.fee) && v.fee >= 0))) err(`${where}: volunteers' fee is 'giver' or crowns`);
      if (!placeKnown(v.at || st.hold?.place || '@start', C)) err(`${where}: volunteers need a known place`);
    }
  }

  function validate(C, err) {
    // P10-04: every realm that can be cast has its story people, banner and forces.
    for (const f of Object.values(C.factions || {})) {
      const st = f.story;
      if (!st) continue;
      for (const k of ['agent', 'caravan']) if (!st[k]?.name || !st[k]?.short || !['he', 'she', 'they'].includes(st[k]?.he)) err(`faction ${f.id}: story ${k} needs a name, short and he/she/they`);
      if (!st.banner || !st.colour || !st.court) err(`faction ${f.id}: story needs a banner, a colour and a court`);
      if (/s$/.test(st.banner || '')) err(`faction ${f.id}: story banner is one thing ("the Crown"), for the text's verbs`);
      if (!st.agent?.title) err(`faction ${f.id}: story agent needs a title`);
      // P13-00: the opening's people and the hideout's name.
      const op = st.opening;
      for (const k of OPENING_PEOPLE) if (!op?.[k]?.name || !op[k].short || !['he', 'she', 'they'].includes(op[k].he)) err(`faction ${f.id}: story opening ${k} needs a name, short and he/she/they`);
      if (typeof op?.hideout !== 'string' || !op.hideout) err(`faction ${f.id}: story opening needs a hideout name`);
      if (C.party_templates?.[st.patrol]?.kind !== 'patrol' || C.party_templates[st.patrol].faction !== f.id) err(`faction ${f.id}: story patrol must be its own patrol`);
      for (const force of ['column', 'host']) {
        const t = st[force] || {};
        if (!Object.keys(t).length || Object.entries(t).some(([id, n]) => !C.troops?.[id] || !(Number.isInteger(n) && n > 0))) err(`faction ${f.id}: bad story ${force}`);
      }
    }
    checkOpening(C, err);
    checkRemarks(C, err); // P13-07
    checkVoices(C, err); // P13-10
    checkTownLines(C, err); // P13-12
    // P13-05: an origin's effects at the start, the hideout and the handoff.
    for (const o of Object.values(C.origins || {})) for (const k of ['begin', ...ORIGIN_MOMENTS]) checkEffects(o[k], C, `origin ${o.id} ${k}`, err);
    for (const [id, t] of Object.entries(C.dialogue || {})) {
      const w = `dialogue ${id}`;
      if (t.id !== id) err(`${w}: id is '${t.id}'`);
      if (!t.speaker) err(`${w}: needs a speaker`);
      if (!t.nodes || !Object.keys(t.nodes).length) {
        err(`${w}: no nodes`);
        continue;
      }
      if (t.place && !placeKnown(t.place, C)) err(`${w}: unknown place ${t.place}`);
      if (t.cast != null && !PEOPLE_ROLES.includes(t.cast)) err(`${w}: unknown cast role ${t.cast}`);
      checkCond(t.visible, C, w, err);
      const starts = typeof t.start === 'string' ? [t.start] : t.start || [];
      for (const s of starts) {
        const n = typeof s === 'string' ? s : s.node;
        if (!t.nodes[n]) err(`${w}: start goes to unknown node ${n}`);
        if (typeof s !== 'string') checkCond(s.if, C, w, err);
      }
      if (!starts.length) err(`${w}: needs a start`);
      for (const [nid, node] of Object.entries(t.nodes)) {
        const wn = `${w}.${nid}`;
        const entries = Array.isArray(node.text) ? node.text : [node.text];
        if (!entries.length || entries.some((x) => typeof x !== 'string' && typeof x?.text !== 'string')) err(`${wn}: needs text`);
        for (const x of entries) if (typeof x === 'object') checkCond(x.if, C, wn, err);
        checkText(entries, wn, err); // P13-07
        if (node.speaker) checkText(node.speaker, wn, err);
        if (Boolean(node.speaker) !== Boolean(node.who)) err(`${wn}: a line of someone else's needs both speaker and who`);
        for (const o of node.options || []) {
          if (!o.text) err(`${wn}: option needs text`);
          checkText(o.text, wn, err);
          if (o.next && !t.nodes[o.next]) err(`${wn}: option goes to unknown node ${o.next}`);
          if (o.quest && !C.quests?.[o.quest]) err(`${wn}: unknown quest ${o.quest}`);
          checkCond(o.if, C, wn, err);
          checkEffects(o.do, C, wn, err, o.quest);
        }
      }
    }
    for (const [id, q] of Object.entries(C.quests || {})) {
      const w = `quest ${id}`;
      if (!q.title || !q.stages?.length) {
        err(`${w}: needs a title and stages`);
        continue;
      }
      if (!C.dialogue?.[q.giver]) err(`${w}: no dialogue for giver ${q.giver}`);
      if (q.companion != null && !C.companions?.[q.companion]) err(`${w}: unknown companion ${q.companion}`); // P13-09: whose request it is
      checkEffects(q.skip, C, `${w} skip`, err, id);
      checkEffects(q.skipKeeps, C, `${w} skipKeeps`, err, id);
      const ids = new Set();
      for (const st of q.stages) {
        if (!st.id || ids.has(st.id)) err(`${w}: missing or repeated stage id ${st.id}`);
        ids.add(st.id);
        if (!st.journal) err(`${w}.${st.id}: needs a journal line`);
        checkEffects(st.begin, C, `${w}.${st.id} begin`, err, id);
        checkEffects(st.expire, C, `${w}.${st.id} expire`, err, id);
        if (st.expire && !(st.deadline > 0)) err(`${w}.${st.id}: expire needs a deadline`);
        for (const b of stageBands(st)) {
          const known = (x) => x === '@hideout' || spotKnown(x, C);
          if (b.realm) {
            if (!realmKnown(b.realm, C) || !['column', 'host'].includes(b.force) || b.template || b.troops) err(`${w}.${st.id}: a realm's band needs a force (column or host), and no template or troops`);
          } else if (!['bandit', 'patrol'].includes(C.party_templates?.[b.template]?.kind)) err(`${w}.${st.id}: band needs a bandit or patrol template`);
          if (b.map && !C.battle_maps?.[b.map]) err(`${w}.${st.id}: unknown battle map ${b.map}`);
          if (!/^[a-z0-9_:]{1,81}$/.test(b.tag || '')) err(`${w}.${st.id}: band needs a tag`);
          if (b.between ? !(b.between.length === 2 && b.between.every(known)) : !known(b.near)) err(`${w}.${st.id}: band needs a known place`);
          if (b.along != null && !(b.between && typeof b.along === 'number' && b.along >= 0 && b.along <= 1)) err(`${w}.${st.id}: along must be 0–1, between two places`);
          for (const [tid, n] of Object.entries(b.troops || {})) {
            if (!C.troops?.[tid] || !(Number.isInteger(n) && n > 0)) err(`${w}.${st.id}: bad band troop ${tid}`);
          }
        }
        checkGuidance(st, C, `${w}.${st.id}`, err);
        if (st.scene != null && !C.dialogue?.[st.scene]) err(`${w}.${st.id}: scene needs a dialogue, not ${st.scene}`);
        for (const m of st.meet || []) {
          if (!C.dialogue?.[m.who]) err(`${w}.${st.id}: meet needs a dialogue, not ${m.who}`);
          checkCond(m.if, C, `${w}.${st.id} meet`, err);
        }
        for (const t of st.on || []) {
          if (!EVENTS.includes(t.event)) err(`${w}.${st.id}: unknown event ${t.event}`);
          checkCond(t.if, C, `${w}.${st.id}`, err);
          checkEffects(t.do, C, `${w}.${st.id}`, err, id);
        }
      }
      for (const f of Object.keys(q.rewards?.rep || {})) if (!realmKnown(f, C)) err(`${w}: unknown faction ${f} in rewards`);
      for (const [key, e] of Object.entries(q.endings || {})) {
        if (!e.title || !(e.text || e.pages?.length)) err(`${w}: ending ${key} needs a title, and text or pages`);
        if (e.relations) {
          const r = e.relations;
          const ok = Array.isArray(r.between) && r.between.length === 2 && r.between[0] !== r.between[1] && r.between.every((f) => realmKnown(f, C)) && ['peace', 'tension', 'war'].includes(r.to);
          if (!ok) err(`${w}: ending ${key} relations need two kingdoms and peace, tension or war`);
        }
        for (const p of e.pages || [{ scene: 'fort', text: e.text }]) {
          if (!['tent', 'fort', 'home', 'road', 'fire'].includes(p.scene)) err(`${w}: ending ${key} has no scene ${p.scene}`);
          checkLines(p.text, C, `${w}: ending ${key}`, err);
        }
      }
      for (const b of q.became || []) {
        if (!['giver', 'witness', 'driver', 'lord'].includes(b.who)) err(`${w}: became needs a person, not ${b.who}`);
        checkLines(b.text, C, `${w}: became ${b.who}`, err);
      }
    }
  }

  // ---- Save ----

  function sanitize(s, d) {
    s.story = blank(s.startRealm); // the cast: from the realm the game began in, as the data casts it
    const src = d?.story;
    if (!src || typeof src !== 'object') return;
    for (const [k, v] of Object.entries(src.flags || {}).slice(0, MAX_FLAGS)) {
      if (typeof k === 'string' && k.length <= 60 && isFlagValue(v)) s.story.flags[k] = typeof v === 'string' ? v.slice(0, 200) : v;
    }
    for (const [id, r] of Object.entries(src.quests || {})) {
      const q = quest(id);
      if (!q || !QUEST_STATUS.includes(r?.status)) continue;
      const stage = r.status === 'active' ? (q.stages.some((st) => st.id === r.stage) ? r.stage : q.stages[0].id) : null;
      const day = (n) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0);
      s.story.quests[id] = {
        status: r.status,
        stage,
        notes: Array.isArray(r.notes) ? r.notes.filter((n) => typeof n === 'string').slice(-MAX_NOTES).map((n) => n.slice(0, 300)) : [],
        startedDay: day(r.startedDay),
        stageDay: day(r.stageDay ?? r.startedDay),
      };
      if (r.status === 'active' && r.expired === stage) s.story.quests[id].expired = stage;
      if (r.status === 'active' && r.cue === stage) s.story.quests[id].cue = stage; // P13-01: the guide's card was shown
      if (r.status === 'active' && r.strayed === true) s.story.quests[id].strayed = true; // P13-02: this stray was told
      if (r.status !== 'active') s.story.quests[id].endedDay = day(r.endedDay);
    }
    // P17-02: the guide's memory.
    if (GUIDE_LEVELS.includes(src.guide?.level)) s.story.guide.level = src.guide.level;
    if (Array.isArray(src.guide?.done)) s.story.guide.done = [...new Set(lessons())].filter((id) => src.guide.done.includes(id));
    if (CL.firstWeek?.ROADS.includes(src.guide?.road)) Object.assign(s.story.guide, { road: src.guide.road, at: CL.content.table('settlements')[src.guide.at] ? src.guide.at : undefined }); // P17-10: the road marked, and its place
    CL.training?.sanitize(s, src.training);
    for (const [id, n] of Object.entries(src.visits || {})) {
      if (tree(id) && Number.isInteger(n) && n >= 0) s.story.visits[id] = Math.min(n, 99999);
    }
    // P13-07: the small words and the remarks' memory.
    const settlements = CL.content.table('settlements');
    const w = src.words || {};
    s.story.words = {
      lastBattle: ['won', 'lost'].includes(w.lastBattle) ? w.lastBattle : null,
      fallen: typeof w.fallen === 'string' && w.fallen ? w.fallen.slice(0, 40) : null,
      lastPlace: settlements[w.lastPlace] ? w.lastPlace : null,
      visited: Array.isArray(w.visited) ? [...new Set(w.visited.filter((x) => settlements[x]))].slice(0, MAX_VISITED) : [],
    };
    const remarks = CL.content.table('remarks') || {};
    const rs = src.remarks || {};
    const day = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
    for (const [id, d] of Object.entries(rs.said || {})) if (remarks[id] && day(d)) s.story.remarks.said[id] = d;
    for (const [who, d] of Object.entries(rs.by || {})) if ((who === 'soldier' || CL.content.table('companions')[who]) && Number.isInteger(d) && d >= 0) s.story.remarks.by[who] = d;
    if (day(rs.at)) s.story.remarks.at = rs.at;
  }

  CL.story = {
    EVENTS,
    ROLES,
    blank,
    castFor,
    castOf,
    currentStages, // P17-08: js/drill.js
    lessons, // P17-11: js/tips.js
    startRealms,
    startOf,
    defaultRealm,
    resolve,
    person,
    homeLand,
    locksFort,
    holdsPair,
    streetDialogue,
    speakerOf,
    lookOf,
    bandOf,
    state,
    test,
    apply,
    start,
    setStage,
    finish,
    opening,
    skipQuest,
    skipOpening,
    recommended: () => ({ .../** @type {any} */ (CL.content.get('origin_rules', 'recommended')) }),
    leaveGuide,
    guideLevel: (c = camp()) => guideState(c).level,
    questStatus,
    ensureBands,
    bandSpec,
    tick,
    deadlineLeft,
    endingView,
    emit,
    format,
    nodeText,
    talk,
    view,
    choose,
    peopleAt,
    journal,
    currentQuest,
    guide,
    firstSteps,
    comes,
    looks,
    giftOf,
    lessonDone,
    cueShown,
    remind,
    holdAt,
    remark,
    roadDay, // P13-14
    companionLeft,
    hasNews,
    title: (id, c = camp()) => format(quest(id)?.title || '', c),
    NEWS_WORDS,
    PAY_WORDS,
    matter,
    byMatter,
    withScope,
    utter,
    REMARK_EVENTS,
    WORDS,
    openingOn,
    openingWay,
    refuseLeave,
    marks,
    markWords,
    spotOf,
    volunteers,
    enlist,
    route,
    scene,
    meeting,
    met,
    soldierState,
    onTheWay,
    leash,
    GUIDE_BUTTONS,
    validate,
    checkCondition: checkCond,
    sanitize,
  };
})(typeof window !== 'undefined' ? window : globalThis);
