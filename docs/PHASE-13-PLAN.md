# Crownless — Phase 13 plan, the guided opening

_Drafted 2026-12-09 at build 6.22.0 from `docs/PHASE-13-ROADMAP.md` §3 (the owner's direction for the guided opening, same day). **The owner took every recommendation in §2 the same day (D-P13a to D-P13j).** The tasks start after Phase 12 (7.0.0). The roadmap's other narrative areas (§2 there) were planned on 2026-12-14: §6 below (P13-06 to P13-V, after Phase 14)._

## 1. What the code already gives, and what it lacks

Reviewed against the roadmap's beats (§3.1, §3.4 first bullet):

| Beat needs | Already there | Missing |
|---|---|---|
| A local asks for help | Dialogue trees with conditions (`data/dialogue.js`); a village's people are met through its menu's **Talk to**, a capital's in its walkable streets (`data/town_hubs.js`: capitals and free cities only). The cast (`js/story.js` `castFor`) gives each of the six start realms a home town, a village, a border village, a camp and the rival's places. | A popup that names the person **and points at** the button or person to tap. Tips (`js/tips.js`) are cards with no pointer, shown once per device, not per campaign. |
| Keep the player in town until ready | — | Any gate on Leave (`js/town.js` `leave`) or "To the road" in the streets. |
| Recruits reliably there and affordable | Hiring, the recruitment pool by place (P12-17), the `recruit` story effect (free men, as the Farmhand's three). | A guarantee: the pool can be short and 60 crowns is tight. Nothing counts origin followers toward a target. |
| Mark the destination | A quest band on the map has a gold ring and an edge arrow (`js/render.js`); Journal and **Where you stand** (P12-22) show the objective. | A marker on a **settlement or site** (the packet's recipient). Today only parties are marked. |
| Stop a stray ride, explain, resume on a tap | Travel by tap (`js/world.js` `travelTo`). | Anything that watches the route. |
| A first fight in person, enemy in sight, controls taught one by one | Story bands (`band`, with `camp: true` they wait); one-screen battle maps (`tourney_lists`); the beginner guide's battle card (pauses the battle once). | Hiding **Auto-resolve**, **Intimidate**, **Pay** and **Retreat** for one encounter; step prompts (move, attack, block, one order) as each becomes useful; a battle field chosen by the encounter. |
| A loss returns a playable attempt | A story band respawns while its stage is active. | Defeat today means capture: gold seized down to a floor, an item lost, half the medicine taken (`js/party.js`). The opening must be safe. |
| Hand over a packet, mark the recipient, then lift every restriction | Items (`charter_fragment`, `courier_packet`), `give`, `note`, `stage`, Journal and **Where you stand**. | The settlement marker above, and a rule that the restrictions belong to the opening's stages only. |

**The story now:**
- *A Stranger's Wage* (Q1) is the common quest. It has three routes (the grain wagon, outlaws, the recruiter), and each ends with the elder handing over a charter fragment.
- The fragment points to the rival town's caravan master. *The Broken Seal* (Q2) is recovering that master's stolen courier packet, with two charters inside.
- Each of the five origins has its own opening quest (`o_traveller`, `o_noble`, `o_scout`, `o_peddler`, `o_farmhand`), and each already teaches talk, hire, ride and fight in its own way, then starts Q1.
- The beginner guide (P10-07, `data/help.js` tips with `guide: true`) teaches the town, hiring, the map, the encounter (with Auto-resolve) and the first battle by cards.

The rescue overlaps all three of these, so the decisions below come first.

## 2. Decisions (settled by the owner, 2026-12-09)

The owner took each recommendation below as written. The tasks follow them.

1. **Where the opening starts (D-P13a).** Settled: at the start realm's **village** (`@village`) for every origin: Oakford for Valedorn, as the roadmap's example. The driver is the village's; the ride to the hideout is short; the recipient is in the town (`@home`). The four origins that start in the town today would begin in the village instead, and their situation lines would be rewritten.
2. **What the packet is (D-P13b).** Settled: the driver's **sealed letter** under the old imperial eagle replaces the charter fragment, and is the only thing the rescue hands over. The elder or official in `@home` recognises the seal and sends the player to the caravan master. Q2 stays as it is: the bandits sent the rest (the courier packet with the two charters) on to the camp on the rival road. The player never carries what they are then sent to recover.
3. **What becomes of *A Stranger's Wage* (D-P13c).** Settled: Q1 becomes the delivery: **Take the sealed packet to {elder} in {home}**, with its wage and reputation paid there. Of the three old routes, the grain wagon becomes an optional errand the elder offers afterwards; the outlaws and the recruiter are retired, since the rescue now teaches them. This removes authored content, which Phase 12 forbade: the owner allowed it for Phase 13.
4. **What becomes of the origins' opening quests (D-P13d).** Settled: one flow for all. Each origin keeps its situation line, a line of its own in the quest giver's conversation, and its edge:
   - The traveller's horse is tethered at the hideout.
   - The noble's grandfather's axe comes at the start.
   - The farmhand's men come at the start.
   - The scout's +1 Agility and the peddler's crowns come at the handoff.

   The five opening quests are retired.
5. **How many recruits, and how followers count (D-P13e).** Settled: the rescue needs **three in the company**, and one of them is always the **witness**, who enlists in the town at no fee and becomes the guide. The others are hired: fees are paid by the quest giver ("take this for their bounty"), and the start settlement always offers enough men for the opening. The Farmhand starts with two villagers, not three, so they still enlist the witness and have no second company.
6. **How far the player may stray (D-P13f).** Settled: anywhere within **1.5 times the direct distance**, measured from the start, and never past a point further from the hideout than the start was. One reminder for each stray.
7. **A loss, a retreat, a reload (D-P13g).** Settled: no capture, no gold, item or medicine taken, and no fallen soldier: the wounded recover. The company is set back at the start settlement with the reminder, and the hideout waits. Retreat is not offered. Reloading at any point resumes the same stage, and every grant (recruits, fee money, the packet, the edge) is guarded by a flag.
8. **The beginner guide's cards (D-P13h).** Settled: the town, hiring, map, encounter and first-battle steps are retired: the opening teaches them, and the encounter card wrongly offers Auto-resolve. The food and saving cards stay, and the hint cards stay.
9. **A way past it for a returning player (D-P13i, a suggestion the roadmap doesn't make).** The roadmap says "required". Settled: keep it required, but offer **Skip the opening** at character creation, only on a device that has finished it once (kept beside the seen tips, never in the save). Skipping gives the state right after the rescue.
10. **Versions and the gate (D-P13j).** Settled: P13-01 to P13-05 are 7.1.0 to 7.5.0, and P13-T is 7.6.0, milestone **M8**: the owner's new-player play on desktop and phone.

## 3. The tasks

Order: P13-00 → P13-01 → P13-02 and P13-03 side by side (their files don't overlap) → P13-04 → P13-05 → P13-T.

---

### P13-00 · The opening's cast and baseline (S) — no version (tools and data checks); ✅ Done in 7.0.1 (the start villages hire)

**Now.** Each start realm's story cast (`castFor`) has no opening roles.

**Outcome.** One table of the opening's roles for every start realm, checked by content validation, and a baseline of the current openings to compare against.

**Build.**
- `castFor` adds the opening's roles, derived from the map like the others:
  - `start`, the village (D-P13a);
  - `hideout`, a point near it for the rescue band, at a ride of 0.5–1.5 hours on Relaxed;
  - `recipient`, the elder or official of `@home`.
- The people are new data in `data/factions.js` `story.opening`, per realm: `giver`, `witness`, `driver` (name, short, he), `hideout` (the band's name, such as "the old mill"). Oakford, the old mill and Elder Maren are Valedorn's.
- Content validation: every start realm casts every role. The hideout is reachable by road from the start; the start offers hiring; the recipient is a person met in `@home`.
- Baseline, measured once: the time and the screens a new game takes from creation to its first fight, for each origin in two realms (Valedorn and one other). Use `scripts/prototype-g.js`'s forced-screen count, or a short new bot script.

**Save.** None.

**Tests.** `tests/story.test.js`: the six casts, and validation's errors on a broken one.

**Out.** Writing the dialogue (P13-04).

**Brief.** Start from `js/story.js` `castFor`, `person`, `data/factions.js` `story`. Run `npm test` and lint.

**Done (2026-12-13).**
- The cast has the opening's roles for every start realm: `start` (the village), `hideout` (a point about an hour's ride away, over open ground, off the road), `recipient` (home's elder or official), and `giver`, `witness` and `driver` from `data/factions.js` `story.opening`.
- One casting rule (`castIn`) serves the live game and the content checks. The checks require every start realm to cast the opening: the start hires, a hideout lies within the ride, a recipient is met in the streets.
- Five start villages did not hire, so they now do. This is the only change to play, and it ships as 7.0.1.
- `scripts/opening-baseline.js` measured today's openings from creation to the first fight: 4–21 game hours, 1–3 screens and 2–5 guide cards, by origin. The table is in `docs/PHASE-13-VALIDATION.md`.

---

### P13-01 · Guidance primitives for a story stage (M) — 7.1.0; ✅ Done in 7.1.0

**Problem.** The interpreter can tell the player what to do only in the Journal. The opening needs a pointer, a gate, a marker and reliable recruits, all of them ending with the stage.

**Outcome.** Four stage fields in `data/quests.js`, read by `js/story.js`, used by any quest:
- `guide: { text, point }`: a short card naming the action, with a pulse on what to tap. `point` is a button (`'#recruitA'`), a person (`'@giver'`: in the village's Talk to list, or the person in the streets) or a map place (`'@hideout'`).
  - The card is shown when the stage begins and again after a refused action, and never more often.
  - It lives in the campaign (its own flags), not in the device's seen tips, so a second campaign is guided too.
  - Desktop and phone; at every text size; with reduced effects there is no pulse, only a frame.
- `hold: { place, until?, text }`: while the stage is current, Leave, and "To the road" in the streets, are refused with `text` and the card again. The town menu otherwise works. A hold ends with its stage, and at the latest when the quest ends.
- `mark: '@role'`: the settlement or site is marked on the map like a quest band (the gold ring, the edge arrow, its label first). The mark is shown in the Journal and **Where you stand** with the same words. It is derived from the stage, so a reload keeps it.
- `volunteers: { troop: '@crown', n, fee: 'giver' | number }`: that many men are always on offer there while the stage is current, outside the recruitment pool. Their fee is paid by the quest's purse or is fixed. Followers named by the origin count toward the stage's target.

**Save.** None beyond story flags (defaults through `sanitize`).

**Tests.**
- `tests/story.test.js`: each field begins, refuses, re-reminds once and ends with its stage. A reload keeps them. Validation names a bad `point` or role.
- Browser: a new spec, `opening.spec.js`, covers the card and its pulse, a refused Leave and the map mark, at desktop and phone size.

**Out.** The route leash (P13-02), the fight (P13-03).

**Brief.** Start from `js/story.js` (stages, `apply`, `begin`), `js/town.js` `leave`, `js/render.js` (quest marks), `js/tips.js` (the card's look), `js/journal.js` `glance`. Run `npm test`, lint, `opening.spec.js`, `settlement.spec.js`, `layout.spec.js`.

**Done (2026-12-13).**
- The four fields work for any quest's stage, and each ends with its stage.
- **The guide's card** uses the tip card's look. It shows when the stage begins and after a refused action, only on the screen where its point can be tapped (a map place on the map, a person or a menu button in the place). It is kept in the campaign and shows even with tips off. The pulse is a gold glow on the button, or a gold ring on the person in the streets or the place on the map; with reduced effects it is a still frame.
- **A hold** refuses Leave and the streets' gate, with its words and the card; `until` lifts it early.
- **A mark** gives a settlement, a site or the hideout the gold ring, the edge arrow and its name first. The Journal and Where you stand say "Marked on the map: …".
- **Volunteers** are an Enlist button in the place's menu. They bring the company to `n`, followers counting, from outside the place's own men; the quest pays, or a fixed fee.
- Content checks name a bad point, place, mark or volunteer. No quest uses the fields yet (P13-04 will). Tests: five in `tests/story.test.js`, and the new `opening.spec.js` at desktop and phone size.

---

### P13-02 · The route leash (S–M) — 7.2.0; ✅ Done in 7.2.0

**Outcome.** A stage field `route: { to: '@hideout', slack }`.
- While the stage is current, travel that strays outside the slack (D-P13f) stops the party. The guide's line comes up ("Wrong road. The mill is east, past the ford."), and the destination pulses on the map.
- The next click or tap on the map resumes travel, toward wherever the player chooses. The reminder comes once for each stray.
- No other stage is ever leashed. After the handoff nothing corrects the route.

**Tests.** `tests/world.test.js` or `tests/story.test.js`: a straight ride and a small detour aren't stopped; a stray is, once; the tap resumes; the leash ends with its stage. `opening.spec.js`: a wrong road and the corrected tap, at desktop and phone size.

**Out.** The world's own encounters on the way: see §5, a quiet road.

**Brief.** Start from `js/world.js` `travelTo` and the travel step, `js/mapview.js` `edgeMarker`. Run `npm test`, lint, `opening.spec.js`, `world-map.spec.js`, `map-camera.spec.js`.

**Done (2026-12-13).**
- A stage's `route: { to, from?, slack?, text? }` watches the ride. The way runs from `from` (else `@start`) to `to`. It is within `slack` (1.5) times the direct distance, and never further from `to` than `from` is, with 5% room at the start (D-P13f).
- A stray stops the company where it left the way, at any map speed. The route's line comes up (else "Wrong road. {place} lies {compass}."), with the guide's card, and the goal pulses on the map.
- The next tap rides on, wherever it points. That stray is not told again; back on the way, the next one is. The told stray is kept in the quest record, so a reload doesn't tell it twice.
- Only a stage with a route is leashed, and only while it is current. Content checks name a bad goal, start, slack or text.
- Tests: two in `tests/story.test.js` (rides by the map's own travel, the way's shape, reload, checks); `opening.spec.js` a wrong road and the corrected tap at desktop and phone size.

---

### P13-03 · The first fight (M) — 7.3.0; ✅ Done in 7.3.0

**Outcome.** A band field `tutorial: { field, steps }`, for the rescue.
- **Only Attack.** The encounter offers Attack alone: no Auto-resolve, Intimidate, Pay or Retreat. The Prepare screen keeps one plan.
- **The field.** It is compact, and the enemy is in sight at the start: a one-screen map such as `tourney_lists`, or a new small one in `data/battle_maps.js`.
- **The steps.** These are short prompts in the battle, each shown once when it becomes useful, and never pausing the fight more than once:
  - **move** at the start;
  - **attack** when a foe is in reach;
  - **block** when a foe winds up a blow;
  - **one order** (Hold, then Charge) when the recruits are near and the foes are in front. The guide's voice gives the reason: "Hold them together. Now send them in."

  Each prompt names the key on desktop and the button on the phone.
- **Safe failure (D-P13g).** On a loss, no capture: the wounded recover, and the company is set back at the start settlement with the reminder.

**Tests.**
- `tests/encounter.test.js` (or `story.test.js`): the only choice is Attack; a loss takes nothing and sets back; a win frees the stage.
- `tests/battle-timing.test.js` stays green.
- Browser: `opening.spec.js` plays the fight by real input, at desktop and phone size.

**Out.** Changes to ordinary battles.

**Brief.** Start from `js/ui.js` `renderEncounter`, `js/parties.js`, `js/party.js` (defeat), `js/combat.js` `startBattle`, `js/tips.js` (the battle card). Run `npm test`, lint, `opening.spec.js`, `battle.spec.js`, `prep.spec.js`.

**Done (2026-12-13).**
- A story band's `tutorial: { field, steps }` makes it the first fight. `field` is its battle map (the one-screen `tourney_lists` in the tests); `steps` are some of `move`, `attack`, `block`, `order`.
- **Only Attack.** The encounter shows Attack alone (`CL.parties.choices`), and auto-resolve, the toll or threat and retreat refuse if called. The Prepare screen keeps one plan (Balanced): Fight or Back, no Simulate, presets, divisions or "skip this screen".
- **The steps** (`js/tips.js` `steps`, from the battle's frame) come once each when useful, titled with the witness's name, naming the key on a keyboard and the button on a phone:
  - move at the start, the only one that pauses the fight;
  - attack when a foe is in reach;
  - block when a foe winds up a blow at the hero;
  - Hold when your men are near and the foe in front, then Charge once you have given Hold.
  A later prompt replaces an earlier one; the beginner guide's battle cards stay away from this fight.
- **Safe failure (D-P13g).** A loss takes no gold, item or medicine, nobody falls, the wounded recover, and morale is untouched. The result says "Beaten back. Nothing is lost". The company is set back at the start with "You fall back to Oakford… the old mill waits." and the guide's card. The band is whole again and waits. A win frees the stage through the quest's own battle trigger.
- Tests: five in `tests/encounter.test.js`; `opening.spec.js` plays the fight by real input (WASD and Space on desktop, the stick and ATTACK on the phone) and a loss, at both sizes. `battle-timing` stays green.

---

### P13-04 · The rescue and the handoff (M–L) — 7.4.0; ✅ Done in 7.4.0

**Outcome.** The opening quest `q0`, "The Missing Driver", cast for all six realms, in `data/quests.js` and `data/dialogue.js`:
1. **Speak to {giver} in {start}.** `guide` points to them; `hold` keeps the player in the village.
2. **Gather three.** The witness enlists; the others are hired with the giver's purse (`volunteers`); `hold` stays until there are three.
3. **Ride to {hideout}.** `mark` and `route`. The witness names the road.
4. **Fight.** `tutorial`.
5. **Free {driver}.** The driver hands over the sealed letter (D-P13b) and names {recipient} in {home}.

Then:
- The quest ends and every restriction lifts. The Journal, **Where you stand** and the map mark show **Take the sealed packet to {recipient} in {home}**, with no deadline.
- That objective is the new Q1 (D-P13c). The recipient's conversation recognises the seal, pays the wage and points to the caravan master, which starts Q2 as today. Q2's lines that mention the charter fragment now mention the letter.
- The grain wagon becomes an errand (`side: true`) the elder offers after the delivery; the outlaws and recruiter routes are retired.

**Save.** The new quest, its flags and the letter item; defaults through `sanitize`. Old saves are ignored (D-P10g).

**Tests.**
- `tests/story.test.js`: the quest walks through every realm's cast, and every grant happens once.
- `tests/gate-d.test.js`, `tests/origins.test.js`: the story's four quests are still reachable, and the endings still hold.
- Slow: `gate-d-campaigns` and `origins`.
- Browser: `opening.spec.js` plays the whole opening in Valedorn, at desktop and phone size.

**Out.** The origins' own lines (P13-05).

**Brief.** Start from `data/quests.js` (`q1`, `q2`, the origins' quests), `data/dialogue.js` (`story_elder`, `caravan_master`), `data/items.js`. Run `npm test`, lint, `opening.spec.js`, `story.spec.js`; slow `gate-d-campaigns`, `origins`.

**Done (2026-12-13).**
- **The rescue, `q0` "The Missing Driver"**, cast for all six realms. It is the common quest, and `opening: true` keeps it out of Gate D's four. Its stages:
  1. **Speak to the giver** in the start village. The giver is on the village's Talk to list; the guide card points there; Leave is held; the village is marked.
  2. **Gather three.** The witness joins, named (`{ recruit, name: '@witness' }`, once, by a flag), and the giver's purse pays for the rest (`volunteers`). The hold lifts at three.
  3. **Ride to the hideout and free the driver.** This is one stage, not two: the robbers stand on the hideout, so riding there is meeting them. The hideout is marked, and the ride is leashed with the witness's words ("“Not this way,” says Tam. “The old mill lies east.”", by a new `{compass}`). The band is the first fight (`tutorial`, on `tourney_lists`). It stays on its spot: story bands otherwise roam 4 units, which broke the ring and the route. A tap on a story band's own point now rides to the band.
  4. **The driver speaks** right after the fight, on the map, through a new stage field `scene` (a conversation that opens while the stage is current, again after a reload). He hands over the **Sealed Letter** (it replaces the Charter Fragment) and names the recipient in the home town. The quest ends; every hold, route and mark lifts.
- **Q1 is the delivery** (D-P13c): "Take the sealed letter to {recipient} in {home}", marked on the map, no deadline. The elder or official knows the seal, pays the wage (50 crowns, 15 renown, +10 with the crown) and sends you to the caravan master; Q2 is unchanged, and the caravan master notices the letter. The grain wagon is the errand `sq_wagon`, offered after the delivery; the outlaws and recruiter routes and the recruiter's advance are retired.
- **Until P13-05**, the five origins' quests hand into the rescue (not Q1), and the giver waits in the village. The **plain start** (bots, scripts, most browser tests) is the state right after the rescue, through a quest's new `skip` effects: the letter, Q1 begun, no extra men.
- **Tuning (two tries):** three robbers lost about half the time to a scripted first-timer who only rushes and strikes; two lose now and then on a phone's stick. Two shipped. A loss is safe and the browser test retries it. Whether two is right for a real new player is for M8.
- Small fixes on the way: a conversation held on the map returns to the map; the speaker's portrait no longer needs a place.
- **Tests:**
  - `tests/story.test.js`: the rescue walked through all six realms' casts, each grant once, the band staying on the hideout, a reload in the scene, every word cast; the plain start; checks for `scene`, `skip` and a recruit's name.
  - `tests/q1.test.js` rewritten: the delivery, the wagon errand, the retired routes. `cast`, `origins`, `gate-d`, `errands`, `town` and `q2` follow the change.
  - Browser: `opening.spec.js` plays the whole opening in Valedorn by real input at desktop and phone size, 16 of 16 in a row (there is no `story.spec.js`). `save-export.spec.js` re-signs its 4.2 save with the letter in place of the fragment.
  - Slow: `origins` (25 runs, every origin and realm) now also plays the rescue by the story bot to one sealed letter and Q1, and passes in 46 s. `gate-d-campaigns` (about 41 minutes) waits for the owner's run: `docs/PENDING-CHECKS.md`.

---

### P13-05 · The origins in the opening (M) — 7.5.0; ✅ Done in 7.5.0

**Outcome.** The five origins in the one flow (D-P13d):
- each keeps its situation line, rewritten for the village start, and a line of its own in the giver's conversation;
- each edge is granted where decided, once;
- the Farmhand starts with two villagers;
- the five old opening quests are retired;
- `origin_rules.band` is re-checked: every origin ends the opening within it;
- the beginner guide's duplicated steps are retired (D-P13h);
- **Skip the opening** at character creation, on a device that has finished it once (D-P13i).

The help text, How to Play and `README.md` say how a game begins.

**Tests.** `tests/origins.test.js` (all five through the opening in two realms, within the band), `tests/tips.test.js`, `tests/gate-e.test.js`. Slow: `origins`.

**Brief.** Start from `data/origins.js`, `js/story.js` `opening`, `data/help.js` tips. Run `npm test`, lint, `opening.spec.js`, `tips.spec.js` (if any), `character.spec.js`; slow `origins`.

**Done (2026-12-13).**
- **One flow for all five origins** (D-P13d). Every origin begins in the village (`start: '@start'`) with the rescue, and the five old opening quests and their five people are retired. Each keeps:
  - its situation line, rewritten for the village;
  - a line of its own in the giver's first words;
  - its edge, given once where decided. The farmhand's two villagers and the noble's axe come at the start (the axe is in the noble's kit). The traveller's horse is tethered at the hideout. The scout's +1 Agility and the peddler's 45 crowns come at the handoff. Each moment is a new effect, `{ origin: 'hideout' | 'handoff' }`, which applies the origin's own list once, guarded by a flag.
  - The farmhand starts with two men, so the witness makes three and no volunteers are needed.
- **The band holds** for every origin from every realm: worth 168–213 (gold + 15 a soldier + gear). The peddler ends with 126 gold, inside the band's 130. No retune.
- **The beginner guide** (D-P13h) loses its town, streets, hiring, map, encounter and first-battle steps; food and saving stay, as do the hints. An ordinary battle no longer opens on a controls card.
- **Skip the opening** (D-P13i) shows at character creation only on a device that has finished the rescue once. That is kept in its own storage key, beside the seen tips, never in the save. Skipping gives the state right after the rescue: the letter, Q1 begun, three men with the witness among them, the origin's edges, and the rescue's renown and XP (the quest's `skipKeeps`). The plain start for bots and scripts still skips without the men or edges.
- The help (Getting started), the creation note and `README.md` say how a game begins. The elder's lines for the origins follow the new opening.
- **Tests:**
  - `tests/origins.test.js` rewritten: all five through the rescue in Valedorn and Ostrand, each edge once, within the band; Skip the opening for all five; the device flag; the plain start; the checks.
  - `tests/guide.test.js` and `tests/tips.test.js` follow the shorter guide; `tests/character.test.js` the village start.
  - Browser: `startup.spec.js` has the rescue's card on a new game and Skip the opening on a device that played it. There is no `tips.spec.js` or `character.spec.js`; creation is in `startup.spec.js`.
  - Slow: `origins` (30 runs) plays every origin from every realm through the rescue with the story bot, within the band.

---

### P13-T · Opening validation (M) — 7.6.0, milestone M8; ✅ Done in 7.6.0 (M8 pending)

**Outcome.** The roadmap's §3.4 checks, written down and run:
- **Every realm and origin.** All 30 combinations run headless (bot) to the handoff. The bot completes the opening; the `plain` start for scripts is kept and documented.
- **Desktop and landscape phone, by real input:** an attempted early departure, a wrong road and the corrected tap, the first fight, a loss and the retry, the handoff.
- **Save and reload** at each beat, and after the rescue.
- **After the rescue,** ride away, do a contract, and come back to continue from the Journal.
- **Prototype G's forced screens** for the first 10 days are compared with P13-00's baseline. The budget is the owner's.
- **The owner's new-player play (M8)** is written in `docs/PENDING-CHECKS.md`.

**Tests.** The slow suites `gate-d-campaigns`, `origins`, `campaign-bots` and `prototype-g` (short); the full browser suite.

**Done (2026-12-14), M8 pending.** The checks are written and run; the results are in `docs/PHASE-13-VALIDATION.md` ("The guided opening's acceptance").
- **Every realm and origin:** the 30 combinations reach the handoff by the story bot, all within the band (`tests/slow/origins.test.js`). The plain start for scripts is kept: it begins after the rescue, with no men or edges.
- **Against the baseline:** the first fight comes at 4.8 game hours for every origin (4.4–20.8 before), after 1 screen and 1 card (1–3 and 2–5). Prototype G's forced screens in the first 10 days: 0.00 on 7.0.1 and now, as its start skips the opening.
- **By real input:** a new `tests/browser/opening-play.spec.js` plays a new game from creation at desktop and phone size: the refused Leave, a reload, the wrong road and the corrected tap, a loss and the retry, the handoff, a reload after it.
- **Saves and after the rescue:** a new `tests/opening-validation.test.js` reloads at every beat and checks each grant once. After the rescue it rides away, does a contract, reloads, reads the Journal, and carries on to Q2.
- **Fixed:** a patrol on the hideout took the tap meant for the robbers; a story band now wins a tap on its spot.
- **Slow:** `origins` and `campaign-bots` pass. `gate-d-campaigns` (about 41 minutes) waits for the owner's yes.
- **M8, the owner's new-player play:** written in `docs/PENDING-CHECKS.md` at merge (the change note).

---

## 4. Not in Phase 13's opening

Following the roadmap's §4: no new dialogue system, no AI dialogue, no deadlines in the opening, no rewards beyond the old openings' band, no second company for origins with followers.

## 5. Gaps the roadmap doesn't cover yet (suggested additions)

1. **A quiet road.** During the opening, the world's own bands and patrols near the route must not stop the player. Their encounters would offer Auto-resolve and could capture the hero before the tutorial fight. Suggested: no hostile spawns within a radius of the route until the handoff; patrols pass by. Night: the opening starts in the morning (P12-03), and the ride ends before dark.
2. **Food and wages.** A new company starts with little food. The opening must not run into hunger or a payday. Suggested: the giver feeds the company ("eat with us tonight"), the first wages fall after the handoff, and the low-food card waits until then.
3. **The beginner guide and the opening's cards are one voice.** Retire the duplicated guide steps (D-P13h). Otherwise a player sees the encounter card offering Auto-resolve on the one encounter where it isn't offered.
4. **Bots and measurement.** `tests/helpers/campaign-bot.js` and the slow suites start `plain` today. The bot needs to finish the opening (or keep `plain` documented as the scripts' start). Prototype G's forced-screen budget needs a number for the opening.
5. **Walkable towns.** Only capitals and free cities have streets. If an origin's start is ever a town with streets, `guide.point` must work for a person there as well as in the menu.
6. **Worlds and packs.** `docs/WORLD-FORMAT.md` should say a world must supply the opening's roles. Content validation refuses a world that can't cast them (P9-08's loader is kept).
7. **Where new players stall.** Suggested: a diagnostic event at each beat (`js/core.js` `CL.diag`, nothing personal), so the owner's play and the bots can show where time goes.
8. **Art.** The driver, the witness and the hideout use existing people and a band's banner in the storybook look (D-P11m). No new figure is needed; a small "old mill" map marker could be a later art request.
9. **The rest of Phase 13.** Planned on 2026-12-14: §6. Items 1, 2 and 6 above are P13-06; items 3 and 4 were done in P13-05 and P13-T; item 7's diagnostics are in `js/story.js` (`CL.diag`); item 8 is Phase 14's.

## 6. The rest of Phase 13: the world's voices (planned 2026-12-14)

_Planned at 7.6.0 from the roadmap's §2 and the owner's answers to its §6 questions, 2026-12-14 (D-P13k to D-P13o). It starts after Phase 14 (8.0.0): `docs/PHASE-14-PLAN.md`, D-P14g._

### 6.1 What the code already gives

| Voice | Already there | Missing |
|---|---|---|
| Companions | Three of the world (`data/companions.js`: Sigrun, Iacopo, Livia, with motives and loyalty `likes`/`dislikes`) and Mara of the story; loyalty moves on six events (`js/retinue.js` `EVENTS`: bandits beaten, kingdom attacked, toll paid, caravan saved, paid, unpaid); one dialogue tree each (`data/dialogue.js`) | Any line said when those events happen; conversations past joining; anything of their own to do |
| Soldiers | Named soldiers with service records, honours and milestones (`js/soldiers.js`, `js/chronicle.js`) | Nobody speaks of them |
| Nobles | Motives from the trait line (`js/nobles.js` `MOTIVES`: guard, glory, loyal, restless, coin, land), opinions with reasons, answers to requests (Prototype F) | Manner: every lord says the same words |
| Towns | 43 people in the walkable towns (`data/town_hubs.js`), regional news (`data/news.js`), world events with their own lines (`data/world_events.js`) | Regional speech, customs, history |
| Adventures | The quest interpreter with stages, bands, scenes, marks, errands (`side: true`) | Authored short adventures |
| Tournaments | Formats, bouts, the board (`js/tourney.js`, `data/tournaments.js`) | People: rivals, watchers, a word after a bout |

### 6.2 Decisions (owner, 2026-12-14)

1. **Voices first (D-P13k):** companions, then nobles, then towns.
2. **Scope (D-P13l):** all four areas stay: companion talk, nobles' voices, regional lore and short adventures, tournament scenes.
3. **The interpreter (D-P13m):** small new condition and placeholder words are allowed in `js/story.js`, validated like the rest. No new dialogue system and no AI text. **Proposed with it (the owner to confirm at P13-07):** one small `remarks` table (`data/remarks.js`): a companion's or a soldier's line chosen when an existing event fires, shown in the message line and kept in the chronicle. It is the only new mechanism, and the companion lines need it.
4. **Size (D-P13n):** modest: about 300–500 new lines over the phase, a few hundred KB of content, nothing in the save beyond story flags and small records. Each task names its count.
5. **Order and gate (D-P13o, proposed):** after 8.0.0, versions in merge order from 8.1.0; one owner gate at the end, **M10**, the owner's play of a long campaign, as Phase 14's single gate (D-P14h).

### 6.3 The tasks

Order: P13-06 → P13-07 → P13-08 → P13-09 → then P13-10, P13-11 and P13-13 side by side (their data files apart) → P13-12 → P13-V.

---

### P13-06 · The opening's loose ends (S) — 8.1.0; ✅ Done in 8.1.0

**Outcome.** The §5 gaps still open after 7.6.0:
- **A quiet road (§5 item 1).** Until the handoff, no hostile band forms within a radius of the opening's way, and those already there let the company pass. A night run shows no world encounter before the rescue in 30 starts.
- **Food and wages (§5 item 2).** The giver feeds the company until the handoff; the first wage falls after it; the low-food card waits until then.
- **Worlds and packs (§5 item 6).** `docs/WORLD-FORMAT.md` says a world must supply the opening's roles; content validation already refuses one that can't.

**Tests.** `tests/opening-validation.test.js`: no world encounter, no hunger, no payday before the handoff, in every realm. `opening-play.spec.js` stays green.

**Brief.** Start from `js/parties.js` (spawns, pursuit), `js/party.js` (food, wages), `js/story.js` (the opening's stages).

**Done (2026-12-18).** `js/story.js` `openingOn` (the opening's quest active) and `openingWay` (the start to the hideout).
- **A quiet road:** until the handoff no party of the world catches the company (`js/parties.js` `wantsPlayer`; the story's own bands still do). No hostile party forms within 25 map units (`QUIET_RADIUS`) of the way: the spawn is dropped and its template waits. A world event's infestation doesn't start near the way either (`js/happenings.js`).
- **Food and wages:** until the handoff the company eats nothing (the giver feeds it), and the next payday stays a full week ahead (`js/upkeep.js`), so the first wage falls a week after the handoff. The low-food card waits (`js/tips.js`).
- **Worlds:** `docs/WORLD-FORMAT.md` says what a world with a story must give the opening (the three people and the hideout name in each start realm, a village that hires, ground for the hideout, a recipient in the home town); the content checks already refuse a world that can't.
- **Tests:** `tests/opening-validation.test.js` waits ten days on the way, in every start realm, with a strong band beside the company and less than a day's food: no world encounter, no hostile party formed near the way, no food eaten, no wage, no low-food card; after the handoff the company eats and the first wage is paid a week on. With the guard switched off, it fails at once. `tests/slow/origins.test.js` (5 origins × 6 realms, 30 starts) now also checks that no world encounter comes before the handoff: passes (28 s). `tests/guide.test.js`: the low-food card waits for the handoff. `opening-play.spec.js` and `opening.spec.js` pass, desktop and phone (16).

---

### P13-07 · The narrative's small words and the remarks table (S–M) — 8.2.0; ✅ Done in 8.2.0

**Outcome.**
- **Condition words** for dialogue options, stages and remarks: `companion: id` (in the company and fit), `lastBattle: 'won' | 'lost'`, `visited: '@role' | id`, `loyalty: { id, min }`, `motive: id` (a lord's), `region: id`.
- **Placeholder words:** `{veteran}` (the named soldier with the longest service), `{fallen}` (the last soldier lost, by name), `{lastPlace}`, `{companion}`, `{lord}`, `{region}`.
- **Remarks** (D-P13m, to confirm): `data/remarks.js` lines, each with `who` (a companion, or `soldier`), `on` (one of the retinue's events or a chronicle kind: a battle won or lost, a soldier fallen, a place reached, a tournament), `when` (conditions), and `text`. When the event fires, at most one remark is said: the message line with the speaker's name, and the chronicle keeps it. Each line has a cooldown, and a speaker says at most one a day.
- Content checks: every word, placeholder and event is known; every placeholder can be cast where it is used.

**Save.** Remark cooldowns in the story record; defaults through `sanitize`.

**Tests.** `tests/story.test.js`: each word, each placeholder, a remark chosen, its cooldown, the daily limit, validation's errors.

**Brief.** Start from `js/story.js` (conditions, `fill`), `js/retinue.js` `onEvent`, `js/chronicle.js` `add`, `js/soldiers.js` records.

**Done (2026-12-18).** The owner confirmed the remarks table (D-P13m) on 2026-12-18 ("Yes, push and start").
- **Condition words** (`js/story.js` `test`): `companion` now also takes the retinue's companions (with `is: 'fit'`, with you and unhurt; it was Mara's alone); `lastBattle`, `visited` (an id or a role; where you stand counts), `loyalty: { id, min }` (a retinue companion's), `motive` (the lord spoken of), `region`.
- **Placeholder words** (`format`): `{veteran}` is still the soldier born here with the most battles (the homecoming), else now the one longest in the company; `{fallen}`, `{lastPlace}`, `{companion}` (a companion with you, never the speaker), `{lord}` (a scene's lord through `withScope`, else whoever holds the place you stand in), `{region}`. What they remember is in the story record (`words`: the last battle, the last soldier lost, the last place reached, the places visited).
- **Remarks** (`data/remarks.js`, `remark`): `who`, `on`, optional `match` (the event's facts: a place, a tournament's result, the foe's kind), `when`, `text`, `cooldown` (7 days if not given). On an event, of the lines whose speaker is with you and fit, hasn't spoken today and is off its rest, the one said longest ago is said (never said first, then the table's order): no random draw, so the simulation is untouched. It goes to the message line with the speaker's name and to the chronicle (a new `remark` line). They answer the retinue's six events (`js/retinue.js`; a companion's own pay only they speak of), a battle won or lost, a soldier fallen (`SoldierKilled`), a place reached, and a tournament's result (`js/tourney.js`). Seven seed lines; the companions' own voices are P13-08's.
- **Content checks:** every condition word's values, every placeholder in remarks and dialogue (unknown ones refused; `{lord}` only where a lord can be cast: dialogue, or a remark on reaching a place), every remark's speaker, event, facts and cooldown.
- **Save:** `words` and the remarks' memory (`said`, `by`) in the story record; defaults and unknown entries dropped through `sanitize`.
- **Along the way:** news filled its own `{region}` after the story's words, so it now fills its own words first (`js/news.js`). A world that leaves out shared companions gives its own `remarks` without their lines (`docs/WORLD-FORMAT.md`; the test world's helper does).
- **Tests:** `tests/browser/remarks.spec.js` (new): Sigrun's words in the message line and the chronicle, desktop and phone. `tests/story.test.js` (five new): each word, each placeholder, a remark chosen, its message and chronicle line, the cooldown, a day each, the save, the retinue's events, a fallen soldier and a tournament, the content checks' errors. `chronicle.test.js` counts its battle lines apart from remarks.

---

### P13-08 · Companions on what happens (M) — 8.3.0, about 100 lines; ✅ Done in 8.3.0

**Outcome.** Each of the four companions remarks on what really happened, in their own voice:
- a battle won and lost; a soldier fallen, by name; their home town reached; a toll paid or refused; a caravan saved; a wage paid late;
- a few that answer their motive: Sigrun on raiders beaten, Iacopo on coin, Livia on the roads kept safe, Mara on the old empire;
- a line or two between companions, when two ride together.

Warmth and dry humour, never undercutting a loss.

**Tests.** A 90-day bot campaign with every companion: remarks come, none twice in a row, at most one a day; content checks.

**Brief.** Start from `data/companions.js` (motives), `data/remarks.js`, `data/dialogue.js` (their voices).

**Done (2026-12-18).** `data/remarks.js` holds 105 lines (98 new): each companion on a battle won and lost, a soldier fallen by name, a toll paid and refused, a caravan saved and a late wage; their home towns (Sigrun's Hrothgard, Iacopo's Vessara, Livia's Tessaro; Mara, who has none, speaks in the old empire's towns); their motives (Sigrun on raiders, Iacopo on coin and the lists, Livia on the roads and on attacking a crown's men, Mara on the empire); eight lines between two who ride together; and a few soldiers' lines.
- **One new event:** `toll_refused`, Reavers asking a toll sent off (`js/parties.js`).
- **Choosing, refined** (`js/story.js` `remark`): a line that names the event's facts (a homecoming) wins over a general one; one remark a moment (none within an hour of the last), so a battle's fallen, its win and its foe are one moment: a soldier's death is spoken of and nobody cheers after it; a win over raiders lets the win's lines and the raiders' lines answer it together. A place in `match` may be a list.
- **The message line:** a message said just after a remark (the toll paid, a result) shows with it instead of over it.
- **Worlds:** a world that leaves out companions or places drops the remarks that name them (`docs/WORLD-FORMAT.md`; the test world's helper does).
- **Tests:** `tests/slow/remarks-bots.test.js` (new, 1 min 30 s): the campaign bot plays 90 days with all four companions: 136 remarks (soldiers 35, Sigrun 32, Iacopo 31, Livia 21, Mara 17; 52 different lines), never the same line twice in a row, one a day for each speaker, every line after its rest, no placeholder left unfilled. `tests/story.test.js`: one remark a moment, a raiders' win answered once. `remarks.spec.js`: the merged message line, desktop and phone.

---

### P13-09 · Companions' conversations and requests (M) — 8.4.0, about 80 lines and 4 small quests; ✅ Done in 8.4.0

**Outcome.**
- Each companion's dialogue gains two or three conversations that open with time and loyalty: where they come from, what they want, what they think of you.
- **One request each** (a side quest, `side: true`, with the existing stages): Sigrun hunts the band that burned her steading; Iacopo settles with a creditor in Vessara; Livia faces her old legion's officer; Mara finds what became of her scout company. Each pays in loyalty and a small edge, never more than a contract.

**Tests.** `tests/story.test.js` or a new `tests/companions-story.test.js`: each conversation opens when it should, each request completes and pays once.

**Brief.** Start from `data/dialogue.js` (their trees), `data/quests.js`, `js/retinue.js`.

**Done (2026-12-19).** Each of the four has three conversations (where they come from, what they want, what they think of you) and one request, in their own trees, spoken from the Party screen.
- **Opening:** the first after 2 days together, the second after 8 (loyalty 60), the third after 18 (loyalty 65), each once and in order; the request after 5 days (loyalty 60) and the first conversation. Mara has no loyalty, so hers open with time alone. Walked away from, a conversation waits. Some lines answer what really happened (the last battle, the company's size, the chest, your name, what you told Mara you fight for).
- **The requests** follow on from how each joined: Sigrun's *The Man with the Torch* (Hask, who was not at the Steading; a fight at the Broken Tower, then her scene and your word), Iacopo's *Sixty Crossbows* (Donna Orsola in Vessara: pay, bargain, or let him tell the truth at loyalty 70), Livia's *A Name on the Roll* (Tribune Varro at Castra Nova, then home to Tessaro), Mara's *The Ninth Post* (a fight on the Ashgate road, her scene, the names read in Eastwatch). Each pays loyalty (+10; +5 if Hask walks free; Mara's trust instead), a little renown, 40 XP, some standing, and one small item worth 45 crowns or less.
- **They must be there:** a fight won without them does not count, and its band gathers again. If they leave for good, an open request ends unfinished (a quest's `companion`).
- **In `js/story.js`:** the condition `together: { id, days }` (from the story flag `<id>_since`), the effect `{ loyalty: id, by }`, an option's `fresh` (the Party screen's button then says "something to say"), and a dialogue's own `gender` for someone not cast. All but `fresh` and `gender` are checked.
- **Tests:** `tests/companions-story.test.js` (new, 11), `tests/browser/companion-talk.spec.js` (new, desktop and phone).

---

### P13-10 · Nobles' voices (M) — 8.5.0, about 70 lines; ✅ Done in 8.5.0

**Outcome.** A lord's words follow their motives (`guard`, `glory`, `loyal`, `restless`, `coin`, `land`):
- a greeting and a farewell;
- how they answer a request, yes and no, around the reasons already shown (Prototype F's lines stay);
- a word at war, at peace, and when you rise or fall in their eyes.

**Tests.** Every motive has every kind of line; the reasons are still shown; content checks.

**Brief.** Start from `js/nobles.js` (`motives`, `motiveLine`, the request answers), `data/dialogue.js`.

**Done (2026-12-19).** `data/noble_voices.js` holds 77 lines: eleven kinds for each of the six motives, and for `plain`, a lord with none.
- **Who says what** (`js/nobles.js` `voice`): a lord of two motives speaks as one or the other, changing each day (no random draw). A ruler never speaks as `loyal`.
- **Where:** a greeting on the lord's card, with a word on war or peace; a line under the answer to a request (yes, no, a price, later), the reasons shown as before; a farewell in their row when the card closes; a greeting on the road, after their household's challenge. An enemy, or a lord whose opinion is −10 or worse, gets the cold line and no farewell. A captive says nothing. Marriage answers have no line.
- **Rising and falling:** when a deed of yours moves a lord's opinion a step (hates, ill, hardly knows, well, friend), they say so in the message line and the chronicle keeps it: one lord a day, and not for what carries through kin. The day is in the save (`nobles.spoke`).
- **Nothing else moves:** no answer, score or opinion changes.
- **Content checks:** every motive has every kind; unknown motives, kinds and placeholders are refused (only `{name}` is allowed).
- **Tests:** `tests/nobles.test.js` (6 new), `tests/browser/nobles.spec.js` (the greeting, the answer, the farewell).

---

### P13-11 · Regional lore and town voices (M) — 8.6.0, about 70 lines; ✅ Done in 8.6.0

**Outcome.**
- For each kingdom and the free cities: a short history, a custom or two, and a saying, readable in the Journal (a Lore page) once you have been there.
- The walkable towns' people greet you in their region's way; their lines mention the place's customs.
- News and world events take a local turn of phrase where one fits.

**Tests.** The Lore page at desktop and phone size; every region has its entry; content checks.

**Brief.** Start from `data/town_hubs.js`, `data/news.js`, `js/journal.js`.

**Done (2026-12-19).** 80 lines: 64 in `data/lore.js` (eight lands: a history, two customs, a saying, two greetings, two turns of phrase each) and 16 in `data/town_hubs.js`.
- **The Lore page** (`js/journal.js` `lore`, `js/ui.js` `lorePage`): a button in the Journal, with how many lands you have seen. A land opens once you have been to any place in it; the one you begin in is open from the start; the rest are named. Back returns to the Journal.
- **A land** is the one a place lay in when the world began, so a conquest changes the banner and not the customs.
- **The towns:** the first time you talk to a townsperson on a visit they greet you in their land's way (neighbours use its two greetings in turn), then say their line. Each town's innkeeper and elder or official has one new line about its customs. People with a story conversation have no greeting.
- **The news:** a kind of news (`data/news.js` `turn`) or a world event's result (`data/world_events.js` `turns`) may be taken as a `loss` or a `cheer`; the bulletin then ends with what the land it happened in says of it, unless a bulletin still on the page says so already. Wars, treaties and the lords' politics have none.
- **Worlds:** `lore` is a shared table; a land without an entry has no page, greeting or turn (`docs/WORLD-FORMAT.md`).
- **Tests:** `tests/lore.test.js` (new, 5), `tests/browser/lore.spec.js` (new, desktop and phone); three older tests updated for the greeting and the turns.

---

### P13-12 · Short adventures (M–L) — 8.7.0, six adventures, about 90 lines; ✅ Done in 8.7.0

**Outcome.** One authored adventure in each kingdom, each three or four stages with the existing interpreter, found through a townsperson or a world event: a lost letter, an odd merchant, a village emergency, a veteran asking for help, a local mystery, and an absurd bit of bureaucracy. Each can be refused or left; none blocks the main story.

**Tests.** Each adventure walked through by the story bot; `gate-d` stays green.

**Brief.** Start from `data/quests.js` (`sq_wagon` as the pattern), `data/dialogue.js`, `js/story.js`.

**Done (2026-12-20).** Six adventures, 101 lines (the plan said about 90), on the existing interpreter with no new words in it. Their people are the dialogues `adv_…`, in villages.

| Adventure | Where it begins | What it is |
|---|---|---|
| *Twelve Cups* (Valedorn) | Old Osric, Oakford | A veteran wants his last two comrades at his table; one of them ran. Ashby, Fernley, home |
| *The Late Gaius Pollo* (Aurelian) | Gaius Pollo, Redfield | A man is dead by the province's roll, and is still taxed. Calvinum, Tessaro, home; he may stay dead |
| *The Winter Store* (Hrothmark) | Yrsa, Eldmoor | Raiders took the winter grain; a small fight, then you decide about the grain |
| *A Jar of Fair Wind* (the Vessaro League) | Fabrizio Quill, Marenna | A seller of winds has one faithful customer. Pellio, back, and Pellio for dinner |
| *Someone Answers* (Ostrand) | Ketil, Thornby | A voice answers the names of the drowned; a small fight at False Light Cove |
| *Salt Keeps Everything* (the Saltreach League) | Pia the Packer, Marlow | A letter twenty years in a barrel. Tidewell, Pennick, Tidewell |

- **Found** in the village's Talk to list, or from the innkeeper in the streets of the kingdom's capital, who speaks of it first on a visit until you take it. None shows while the opening runs.
- **Refused or left:** a refusal can be taken back later; once taken, the giver lets you give it up, with no loss of standing, and it is then over. Nothing in the main story refers to them.
- **Pay:** at most 40 crowns, 6 renown, 40 XP and 8 standing.
- **Choices** change what people say, not the pay.
- **Small additions:** a townsperson's line may be `{ if, text }` (`js/town.js`), a stage's `mark` may name a place or site by id (it had to be a role), both checked; the help says innkeepers know who needs help.
- **Speech and telling:** the talk panel put every line in quotes, also where a line tells what someone does. A node may now mark its own speech (`js/ui.js`); the adventures do, and Donna Orsola's and Tribune Varro's talks (P13-09) and the freed driver's read right with it.
- **The story bot** leaves the adventures' people alone, so Gate D still measures the main story. `gate-d-campaigns` itself (about 41 minutes) was not run: it needs the owner's yes, and P13-V runs it.
- **Tests:** `tests/adventures.test.js` (new, 8), `tests/browser/adventures.spec.js` (new, desktop and phone); the errand, town and content-check tests and two helpers updated.

---

### P13-13 · Tournament scenes (S–M) — 8.8.0, about 40 lines; ✅ Done in 8.8.0

**Outcome.** Named rivals with a line before and after a bout; a lord in the stands who remarks on your showing; a word from a companion if one rides with you. Through the remarks table and the tournament's own text.

**Tests.** A tournament played by the bot: the lines come, once each.

**Brief.** Start from `js/tourney.js`, `data/tournaments.js`, `data/remarks.js`.

**Done (2026-12-20).** 45 new lines, in the tournament's own text (`scenes` in `data/tournaments.js`) and the remarks table. Words only: no bout, prize, opinion or saved state changes.

- **Your rival** (14 lines) speaks on the tournament's board before a bout with you, by who is ahead between you, and on the result screen after it. A fighter who becomes your rival by beating you, or by losing the final to you, speaks too. The lines take turns from meeting to meeting.
- **A lord in the stands** (21 lines) remarks on your showing when your tournament ends: one line by motive (P13-10's) for the champion, the beaten finalist, and an earlier loss. It is a lord who is really there: free, of the realm that holds the town, and its ruler at home or a lord riding within 12 map units. The free ports (Merrow, Gullhaven) have no lords, so nobody speaks there.
- **A companion** (10 lines, beside Iacopo's two): Sigrun, Iacopo, Livia and Mara each have a word for all three results. It shows on the result screen too, since the panel covered the message line.
- **One rule of the remarks changed:** a tournament's end is a moment of its own. Bouts take no time on the clock, so a word said on reaching the town would have silenced the one about the lists. One remark a day for each speaker still holds.
- **Giving up** (Withdraw, or a page reloaded in the middle of a bout) brings no speech from the rival or the stands.
- **Tests:** `tests/tourney.test.js` (4 new), `tests/browser/tourney.spec.js` (1 new, desktop and phone), the remarks test updated.

---

### P13-V · The voices' validation (M) — 8.9.0, milestone M10; ✅ Done in 8.9.0 (M10 pending)

**Outcome.**
- Content checks over every new line: each word known, each placeholder cast.
- A 180-day bot campaign per career style: how often each voice speaks (no more than one remark a day, no line twice in a week), and the save's size.
- `gate-d-campaigns` and `origins` green.
- **M10, the owner's play** of a long campaign with companions, written in `docs/PENDING-CHECKS.md`.

**Tests.** The slow suites above; the full browser suite.

**Done (2026-12-20), M10 pending.** The results are in `docs/PHASE-13-VALIDATION.md` ("P13-V (8.9.0)").

- **Every line read:** 861 lines, each word known and cast, speech marks closed, no voice repeating another (`tests/voices.test.js`).
- **180 days in each of the eight career styles** (`scripts/voices.js`, one seed): no speaker twice on a day, no line twice in a week, nothing unfilled. 8 to 11 remarks a week with all four companions, 1.7 for a merchant who never fights. The voices take 6 to 9 KB of a save of 143 to 218 KB.
- **Changed:** twelve lines rested 3 or 5 days (on a fallen soldier, a missed wage, a toll); now 7 like the rest, as this task asks.
- **Story:** `gate-d-campaigns` and `origins` pass.
- **Found, left open for the owner:**
  - Remarks fill the chronicle: 30 to 49 of its 80 entries after 180 days, in place of everyday lines (battles, recruits). Milestones are safe.
  - A merchant who never fights hears only 6 different lines in 180 days, and "A roof and a hot meal. I could weep." 18 times: it is the only general line for reaching a place.
- **M10, the owner's play,** is written in `docs/PENDING-CHECKS.md` at merge (the change note).

---

### P13-14 · Voices of trade, and a quieter chronicle (S) — after P13-V, from its two findings; ✅ Done

**Outcome.** Remarks no longer push what happened out of the chronicle, and a trading life has voices of its own. The owner's word, 2026-12-20 ("fix the voices"), before the M10 play.

**Done (2026-12-20).** 39 new lines. No price, rule or timing changes.

- **The chronicle** keeps the newest 15 remarks (lords' words among them) of its 80 entries, and the Journal's 15 latest lines hold at most five. Nothing that happened makes way for a remark.
- **Selling** (19 lines): your own sale at a market, a tenth or more over what the goods cost you, or under it. One word a visit, also after a word on arriving, since a town's clock stands still. It shows in the market itself, which covers the message line. Goods that cost nothing, and the hired merchant's and the mill's sales, bring none.
- **The quiet road** (16 lines): a new day on the road when nobody has spoken for three days. A fighting company seldom hears them (0 to 3 in 180 days).
- **Reaching a place:** four more general lines for a soldier, and all five rest 28 days.
- **Who speaks:** between lines never said, the speaker who has been silent longest goes first; it was always the soldier, by the table's order.
- **Measured:** a merchant who trades, 180 days, hears about 6 remarks a week and 37 to 42 different lines (1.7 and 6 before). Without companions: 2.8 a week, 12 lines. Other careers stay at about 11 a week.
- **`scripts/voices.js` corrected:** its merchant got 8,000 crowns for wages and then hardly traded, so P13-V's merchant row showed a life without trade. It gets 500 now; the script also counts remarks by event.
- **Tests:** `tests/story.test.js` (3 new), `tests/chronicle.test.js` (1 new), `tests/browser/remarks.spec.js` (1 new, desktop and phone).
