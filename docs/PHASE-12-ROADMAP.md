# Crownless — Phase 12, "The Living World" (plan for 7.0.0)

_Revised 2026-12-01 at build 6.0.0. This roadmap was specified on 2026-11-28 at build 5.19.0 (commit ae80c6d), from the owner's Phase 12 assignment of the same day. It replaces the preliminary roadmap of 2026-11-26, which is kept whole in Appendix A as the record; §14 says what happened to each of its areas and why. **This is planning only: nothing in it is built, measured or validated.** Phase 11 shipped in 6.0.0. Every Phase 12 task starts from the baseline task, P12-00. Each task's specification and Brief are in [`NEXT-TASKS.md`](NEXT-TASKS.md) ("Phase 12"); the order and the owner's decisions (D-P12a to D-P12t) in [`NEXT-PLAN.md`](NEXT-PLAN.md) §6d and §8. The narrative work the owner moved out of this phase is in [`PHASE-13-ROADMAP.md`](PHASE-13-ROADMAP.md)._

**How to read the numbers.** Three kinds, always marked:
- **Decided** — the owner's decision; changing it needs the owner's word.
- **Provisional** — a starting value the owner accepted for building and testing. A task may move it by measurement (two tries a number, `AGENTS.md`), records why, and the owner's play has the last word. None is final because it is written here.
- **Open** — a question for playtesting or for the owner (§12).

## 1. The aim

Phase 12 makes the game that exists **enjoyable, understandable, responsive, rewarding, balanced and worth returning to**. Crownless already has a great many systems. This phase improves, fixes, balances, connects and exposes them; it does not add new ones (D-P12a).

At 7.0.0 the game should feel more deliberate, readable and coherent:
- **The map feels larger** without growing: smaller miniatures when you zoom out, slower and believable travel, a party's size in its pace.
- **You see enough** to find opportunities and avoid danger, and **have time to react**: a slower default map speed, daylight on screen, a calmer clock.
- **You survive the opening** without frequent unavoidable defeats, and recover from the ones you suffer.
- **Your character is yours and grows for a long campaign:** a face, hair and colours you chose; level 99; ranks to 20; points to place from the first screen.
- **Battles last long enough for tactics**, with honest deployment and a real global cap, fewer cleaving blows, melee that sometimes misses, and archery that shows where an arrow may go.
- **The careers you already have** (adventurer, mercenary, merchant, business owner, commander, courtier, noble, ruler, or a mixture) are worth following without the parts you don't want.

Kept from the preliminary roadmap: five-minute sessions and long campaigns both satisfying; offline play, portable saves, the code-drawn storybook look, the dependency-light runtime; the existing desktop and phone controls; Basic, Guided and Expert where a system already has them (no new layers invented for features that don't need them); no payments, accounts, ads or store work.

## 2. The scope rule (D-P12a) and what changed

**Decided (owner, 2026-11-28).** No new independent gameplay systems in Phase 12. Allowed: refinements to existing mechanics, configuration, character creation, visual presentation and progression. Not allowed: new skill categories, perk trees, personality simulation, population simulation, a separate scouting system, extensive crafting, new independent business simulations, new combat subsystems, unnecessary micromanagement.

What this changed in the preliminary roadmap (details in §14):
- **Narrowed:** recruitment (tune existing replenishment, no manpower pool or population simulation), businesses (the mill's loop, delegation and clarity; no new enterprise types), contracts and events (existing kinds and generators; no new quest subsystems), relationships (existing opinions made clearer; no new relationship machinery), tournament society (existing formats' balance and rewards; no social scenes), returning (the Journal and existing reports; no new recap subsystem).
- **Deferred to a later decision (not automatically Phase 13):** romance and courtship as a new subsystem (preliminary area J); new enterprises (C); new contract kinds with branches (E's new kinds); new mini-quest kinds (F).
- **Moved to Phase 13 (D-P12b):** authored personalities, companion conversations, individual noble dialogue, regional stories, traditions, lore, history, whimsy and authored adventures (preliminary areas G's conversations, M's stories and customs, N's lore and whimsy).
- **Added (from the owner's play):** battle deployment and the global cap, daylight by default, proportional map scaling, vision, a slower map speed, the time-of-day HUD, the movement rebalance, early-game safety, appearance customisation, the level-99 progression, battle pacing and melee accuracy, archery dispersion, and a debug tuning panel.

## 3. The owner's decisions

All of them are in NEXT-PLAN §8 with their wording; in short:

| ID | Decision (owner, 2026-11-28) | Kind |
|---|---|---|
| D-P12a | No new independent systems in Phase 12 (§2) | Decided |
| D-P12b | Authored narrative and personality belong to Phase 13 (PHASE-13-ROADMAP) | Decided |
| D-P12c | Role-based deployment limits off by default; kept only as a debug-only legacy switch; the battle size a real global cap for both sides | Decided |
| D-P12d | Ordinary play stays in daylight; the day-and-night picture a debug-only legacy switch; the clock and every time rule unchanged | Decided |
| D-P12e | World-map miniatures scale with the terrain; the constant-screen-size compensation a debug-only legacy switch; labels and tap areas may stay screen-sized | Decided |
| D-P12f | Vision rebalanced on the existing model, with the starting values of §11 | Decided direction; values provisional |
| D-P12g | A third, slower map speed ("Relaxed", 0.25 game hours a second) as the new default; Normal 1 and Fast 4 kept; no travel-control changes | Decided; 0.25 and the name provisional |
| D-P12h | The HUD shows broad times of day; the precise time one tap or hover away; the internal clock untouched | Decided; labels provisional |
| D-P12i | A movement balance pass replaces the earlier flat −25% proposal: a speed hierarchy, a gradual party-size factor for everyone, the horse fading with company size, debug control of base speeds | Decided direction; values provisional |
| D-P12j | Early-game safety by tuning existing movement, sight, spawns, pursuit and retreat; no invulnerability, tutorial protection or difficulty system | Decided |
| D-P12k | Level cap 99; skill caps 20; attribute cap 20; attributes and skills start at 1; origin bonuses kept; 5 free attribute points at creation (may be kept for later); a skill point a level and an attribute point every second level kept; no new skills, perks, classes or use-based growth | Decided |
| D-P12l | An exponential XP curve in the shape of RuneScape's (the cumulative total doubling about every 7 levels after the opening), scaled by Crownless measurements; level 99 a long-term achievement, never a gate; debug XP controls | Decided shape; scale open |
| D-P12m | Every attribute and skill effect, requirement and dependent formula reviewed for the new ranges; rank 1 is a functional beginner; no circular equipment qualification; the company limit not raised just because Leadership reaches 20 | Decided |
| D-P12n | Appearance customisation: skin, hair colour, hairstyle, facial hair style and colour, eye colour, cloak colour and face presets, palettes ending in Custom, a live preview, Randomise and Reset; revisited freely from the character sheet; purely cosmetic | Decided |
| D-P12o | Battle pacing after the 6.0.0 baseline and the owner's observations: fewer and weaker cleaving blows, a bounded melee accuracy, slower ordinary troop combat, a significant contribution kept for a skilled, well-equipped hero | Decided direction; values provisional |
| D-P12p | Archery aiming shows the shot's real dispersion; one model for the picture and the shot; no second roll; no Crossbow skill; its own task | Decided |
| D-P12q | Debug policy (§9): three legacy switches off by default with no dedicated legacy test suites; practical tuning controls with ranges and a reset; never in saves or production defaults | Decided |
| D-P12r | Saves: D-P11a and D-P10g kept (old saves ignored; new state by `sanitize` defaults; current-format saves round-trip) | Decided |
| D-P12s | Versions: P12-00 a patch on 6.0.0; then a minor version a task in merge order; P12-T ships 7.0.0 | Proposed default (D-V1, D-AG1) |
| D-P12t | XP grows with what you do: battle victories by the enemy defeated (on top of personal fighting XP), trade by profit, conquest in chunks by size, weekly XP for each holding and more for a monarch, quests, contracts and tournaments by scale; level 99 hard but reachable | Decided direction; values provisional |

The owner explicitly **rejected** the earlier suggestion to change travel controls (stopping, chasing, selecting parties, shortcuts, mobile input, camera, automatic pauses when enemies appear): the controls are satisfactory. Every task that touches the map keeps them as they are.

## 4. Where Phase 12 starts (verified read-only at 5.19.0, ae80c6d)

Phase 11 may still move some of these. P12-00 re-checks every row on 6.0.0 before any task uses it. Where the owner's assignment quoted a value that differs from the code or the record, the code's value is given and the difference noted ("**Differs**").

### 4.1 Battle deployment (`js/combat.js`, `js/reinforce.js`)
- `DEPLOY_CAP = { infantry: 12, archer: 8, cavalry: 6 }` (`js/combat.js:50`), scaled by `scaleOf() = max(1, activeCap / 40)` in `deployCap(role)` (`:106–109`): at 200, 60 / 40 / 30; at 150, 45 / 30 / 23 (`tests/battle-size.test.js:29–31` pins both). **Differs (detail):** the role caps apply only to **your side's** initial placement (`:265–293`); the enemy's first wave is limited by `enemyCap` alone (`spawnWave`, `:376–387`). The caps also shape the formation blocks (`startSpot`, `filesOf(deployCap(role))`, `:354–372`), so removing them must keep the block geometry working from the real counts.
- `BATTLE = { activeCap: 40 (set from Settings), base: 40, stack: 3, minEnemies: 6, minShare: 10, stall: 45 }` (`:73`); sizes 20 to 200 in tens.
- `shareOf(size, mine, theirs)` (`:87–92`): everyone fights if both fit; otherwise each side in proportion, never fewer than 10 (or all of a smaller side).
- Shared battles (`g.share`): `allyCap` and `enemyCap` from `shareOf` at the start (`:254–258`). Fixed-wave encounters (lairs, story, the walls, the lists): the enemy gets `max(min(biggestWave, cap/2), 6)` (`:261–263`).
- `reinforce(g)` (`:433–457`) fills each side up to its own cap, a stack at a time; "active" is `alive && !routing` (`aliveCount`, `:391`).
- **Confirmed fault:** when a party rides in to a shared battle, `arriveShared` (`js/reinforce.js:236–246`) re-shares the field by the new totals and sets both caps; each side is then filled against its own cap while the other side's living fighters stay on, so the sum of active fighters can pass `activeCap`. The non-shared `arrive` (`:205–229`) counts the global room first, then raises the side's cap to what is on the field.
- **Confirmed symptom:** a company smaller than the field's share but heavy in one role leaves the excess of that role in reserve; `reinforce` then sees free room and sends them in at once, the "reinforcements" the owner saw.

### 4.2 Day and night on screen
- Mechanical night: `js/sight.js` `NIGHT = { from: 20, to: 5, factor: 0.6 }`; `isNight(day)`.
- The map: `js/render.js:454–460` lays `#0b1530` at alpha 0.28 over the whole map at night. The fog of sight is a separate pass (`js/render.js:378–`), drawn unless Reduced effects.
- Towns: `G.town.nightOf(day)` (`js/art/town.js:337–343`): 1 from 20:00 to 05:00, 0.5 from 18:00 and until 07:00, else 0; it chooses lit windows and the street shade (`:359–444`).
- Battles have no night picture (not found in `js/art/battle.js`); P12-03 confirms no other environment reads the clock for darkness.

### 4.3 World-map miniatures (`js/art/worldmap.js`, `js/render.js`, `js/mapview.js`)
- "Icons keep about the size they had on screen, so taps and labels land where they did" (`js/art/worldmap.js:7–9`); party figures at `FIGURE = 0.62`; miniatures cached per kind, culture, side, facing, step and scale.
- Zoom from "fit" (about 0.5× on the 350 × 200 map) to 2.4×, steps 1, 1.6, 2.4 (`js/mapview.js:24, 46–52`); the terrain in a cached layer per zoom step.

### 4.4 Sight (`js/sight.js`, `js/scout.js`, `data/world_map.js`)
- The world's `sight` row (`data/world_map.js:33`): `base 12, pathfinding 0.04, companion 0.15 (Mara), horse 0.1, holdings { fort 10, town 8 }, detachment 8`; the scout follower ×1.5 (`js/scout.js:21`); high ground ×1.3; forest ×0.6 (the watched in a forest); Hide ×0.4; a company's visibility 0.7 alone to 1.3 (`SIZE`).
- **Shared factor:** `factor(day, from, to)` scales **every** watcher, parties hunting you included (`js/sight.js` `partyRange`): a gentler night or forest makes NPCs see you further too. Party templates' `detection` is 7 to 9 for patrols, bands and lords.
- The worst ordinary case today: 12 × 0.6 × 0.6 = 4.3 map units (about 13% of the area of a 12-unit circle).

### 4.5 Map speed and the clock (`js/settings.js`, `js/world.js`, `js/clock.js`, `js/ui.js`)
- `MAP_SPEEDS = { normal: 1, fast: 4 }` game hours a real second (`js/settings.js:35`), the setting `mapSpeed` ('normal' default), `CL.world.rate()` (`js/world.js:31–34`). A day passes in 24 s at Normal, 6 s at Fast.
- The ▶ button toggles two states (`js/ui.js:358–370`); Settings has a `#setMapSpeed` select.
- `js/clock.js` is the one authority for campaign time: the map moves `c.day` while travelling or waiting; fixed charges for a battle (4 h), capture (12 h) and rest (24 h); nothing else passes time.
- The HUD's label: `CL.world.clockLabel` (`js/world.js:592–595`) → "Day 14, 13:00".

### 4.6 Movement (`data/world_map.js`, `data/world_parties.js`, `js/world.js`, `js/parties.js`, `js/armies.js`, `js/character.js`)
- The player: `baseSpeed 4` × terrain × cargo `loadFactor` × `travelFactor` (`js/world.js:165–167`); `travelFactor = (1 + 0.03 × Pathfinding) × (1 + horse.stats.travel)` (`js/character.js:221–224`). **Differs (detail):** the horse's travel bonus is the item's own: Nag 0.1, Rouncey 0.2, Courser 0.35, Destrier 0.15, Valedorn Warhorse 0.17, League Light Horse 0.3 (`data/items.js:72–77`). The **sight** bonus is a flat 0.1 for any horse.
- Templates (`data/world_parties.js`): bands 3.8 (the coast's too), lords 3.7, kingdom patrols 3.6, caravans 3, your patrol (`company_detachment`) 3.8. No party-size term anywhere.
- NPCs: `min(template speed, p.pace) × terrain` (`js/parties.js:477`). Armies: `pace` = the slowest member's **template** speed (`js/armies.js:202–209`). **Differs (detail):** an army **you** command gets no pace at all (the commander is the player, so `cq` is null); your own speed is unchanged by the lords following you.
- Retreat: `retreatChance = clamp(0.5 + 0.1 × (your speed − theirs), 0.15, 0.85)` (`js/parties.js:741–746`), an **absolute** difference: scaling every speed by 0.8 changes its results.

### 4.7 Progression (`js/character.js`, `data/character.js`, `js/profile.js`, `data/origins.js`)
- `MAX_LEVEL 20`, `MAX_SKILL 10`, `MAX_ATTRIBUTE 20`, `BASE_ATTRIBUTE 5`, skills start at 0; an origin +1 to one attribute and +1 to one skill; a skill point every level, an attribute point every even level (`js/character.js:28–41, 62–121`); `budget { cap 20, middle 10, late 15 }` (`data/character.js`).
- XP to the next level: `round(100 × L^1.35)` below 10, then `2,239 + 550 × (L − 10)`; **`ch.xp` is progress toward the next level, not a running total** (`:91–117`). Cumulative: 8,428 to level 10 (matches the assignment), 55,568 to level 20. P11-00 measured level 10 on day 49–55 and about 170–205 XP a day unused after it (5.0.0's curve).
- Effects (`data/character.js`, `js/profile.js`, `js/character.js`): HP `60 + 5 × Str` (`js/profile.js:132`); load capacity `12 + 1.2 × (base Str − 5)` (`:233–234`); Agility +2% walking pace a point above 5 and 6% less slowed by load; Intelligence +2% XP a point above 5 (`INT_XP`); Charisma only opens story requests; weapon skills +3% damage and −0.02 s recovery a point; Shield +10% capacity and recovery and +2° a side a point; Leadership +5 company places a point (limit `8 + 5 × Leadership + renown/20 + …`, ceiling 200, `js/party.js:62`); Tactics +3% simulated power a point; Pathfinding +3% travel and +4% sight a point; Trade −1% buying and +1% selling a point; crossbow draw by `Str − 6`.
- Effective against base: `skill()` (with companions, retinue and equipment) against `baseAttribute()`; requirements read base values (P11-03).

### 4.8 Melee (`js/combat.js`, `data/weapons.js`, `js/morale.js`)
- `MELEE.second = 0.7` (`js/combat.js:27`): every target after the first takes 70%; its comment records that 0.6 left the outnumbered company 20 points under the odds.
- `maxTargets`: sword 3, greatsword 3, greataxe 2, axe, mace, spear, pike, unarmed 1 (`data/weapons.js:52–66`). Cooldowns: sword and spear 0.68 s, axe and mace 0.74, pike 0.82, greatsword 0.92, greataxe 1.04. The family's `miss` is extra recovery after a whiff, **not** an accuracy roll: melee has none.
- Morale (`js/morale.js:36–66`): `RATE { down 15, up 5 }` a second; group loss −60 × share; side loss −25 × share; outnumbered −15 an extra enemy a friend (up to −30); flank −25 × share; nearby routs −6 each (up to −24); a field of only routing enemies with no reserve leaves after `FLEE.conceded` 2 s.
- **Not verified in the record (Differs):** the assignment's "close fights about 15.3 seconds at 5.15.0" — `docs/PHASE-11-VALIDATION.md` records 15.3 as the close fights' **points over the odds** (`parity.js 40`, P11-14), not seconds; no close-fight duration is recorded for 5.15.0. The "49 against 64 at 100, about 16 s" battle was not found in the repository's records. What is recorded: duels lost in 14–16 s at 5.0.0; the benchmark's large field has its first blow at 19.7 s at 40 (the march). P12-00 measures durations on 6.0.0; none of the historical figures is used as a baseline.

### 4.9 The hero's archery (`js/profile.js`, `js/combat.js`, `js/art/battle.js`)
- Accuracy `min(0.95, max(0.75, family accuracy) + 0.03 × Archery)` (`js/profile.js:160`): the 0.75 floor hides the families' own 0.6 (bows) and 0.7 (crossbow); the cap is reached at **rank 7**.
- A missed shot is thrown off by 0.12–0.25 rad (`MISS_ANGLE`, `js/combat.js:21`): a binary hit-or-deviate. Galloping adds `SADDLE.gallopSpread 0.25`, eased by Riding; walking on foot has no penalty.
- Draw time: bows `max(0.6, 1 − 0.03 × Archery)` (the floor at about rank 14); crossbows by Strength.

### 4.10 The hero's look (`js/character.js`, `js/art/figures.js`, `js/art/ui.js`, `js/ui.js`, `index.html`)
- The character stores `gender` and `cloak` (one of `crimson`, `forest`, `violet`, `ash`, by name; `G.fig.CLOAKS` maps them to colours). No other look field is saved.
- `heroLook(cloak, female)` (`js/art/figures.js:1488–`): skin `SKINS[1]`, hair `HAIRS[2]`, `braid` for a woman, `short` otherwise; `js/art/ui.js:112–115` sets the face from a hash of the hero's **name** and **`beardKind: 0`**, so today's hero never has a beard and renaming changes the face.
- The kit offers: 5 skins, 7 hair colours, 5 eye colours; hairstyles `short`, `long`, `braid`, `bun`, `bald`, `tied`; facial hair 0 none, 1 stubble, 2 short with a moustache, 3 full; faces of `shape`, `brow`, `nose`, `mouth`, three each (81). Helmets that hide hair are listed (`HIDES_HAIR`).
- The creator's preview is a 72 × 92 canvas (`#heroPreview`), with the name, Presentation, a cloak row and the origins.

### 4.11 The debug panel (`js/debug.js`, `js/ui.js`)
- Action buttons (gold, soldiers, items, days, battles, benchmarks, tests) and a few toggles (god mode, the troop tree's Reveal). **No central store of tuning values**: balancing constants live in each module (`MELEE`, `RATE`, `sight` rules, `MAP_SPEEDS`, the XP curve). Release builds hide the panel (`?dev` shows it).

## 5. The work areas

Each: the intended experience, the scope, and what stays out. The tasks are in §6; their full specifications in NEXT-TASKS.

**W1. Honest deployment and a real cap** (P12-02). *Whatever your company is made of, it all fights when there is room; nobody walks in as a fake "reinforcement".* Role caps off by default (a legacy debug switch); the configured size a global cap on active fighters (alive and not routing) for both sides, heroes, companions, allies, enemies and arrivals included; proportional shares when the armies don't fit; re-sharing when a party rides in that never pushes the total past the cap and never removes a living fighter; reserves fill room left by casualties and routs. *Out:* forcing balanced armies; new deployment modes.

**W2. Your own face** (P12-07). *You make a character that looks like yours, and see it everywhere.* Skin, hair colour, hairstyle, facial hair and its colour, eyes, cloak colour, face presets; palettes ending in Custom; a large live preview without a helmet; Randomise and Reset (look only); the same look in portraits, the sheet, the map, towns and battles; changeable from the character sheet at any time, free. *Out:* sculpting sliders, image assets, a barber, hair growth, any gameplay effect.

**W3. Daylight** (P12-03). *The world is always pleasant to look at; the HUD tells the time.* The map overlay and the towns' night shading off by default (a legacy debug switch); fog of sight, terrain, forests and interiors unchanged; every time rule unchanged. *Out:* removing the clock, night sight or any time-driven system.

**W4. A map that feels large** (P12-04). *Zoomed out, the world is vast and its people small; zoomed in, they grow with the land.* Settlements, sites and parties scale with the terrain; coherent relative sizes; labels, badges, rings and invisible tap areas may stay screen-sized; landmark offsets, bounds, clipping and caches reviewed; the old constant-screen size a legacy debug switch. *Out:* any change to taps, selection, camera, travel commands or input.

**W5. Seeing the world** (P12-10). *You notice what is near and can find what you look for; scouting helps but is never required.* The sight numbers rebalanced (§11); the stacking of night and forest softened; Pathfinding, companions, the scout, the horse, holdings and patrols kept as the only means; NPC detection balanced on purpose, not by accident; scout reports and warnings consistent. *Out:* a scouting skill, scout units, new scouting machinery.

**W6. Time to react** (P12-05, P12-06). *A new player can follow the world; an old hand can speed it up.* Relaxed, Normal and Fast on the existing ▶ button and Settings, Relaxed the default for new players; every system scaled alike so the speed never changes outcomes; the HUD's "Day 14, Afternoon" with the exact time on request. *Out:* travel-control changes, automatic pauses, changes to the clock or the Wait screen's rules.

**W7. Believable travel** (P12-11, P12-12). *Lone riders are quick, armies slow, caravans slower; you can usually escape a band at the start.* The hierarchy and the size factor (§11) for the player and NPCs alike; armies by their members' real pace and marching strength (the player's armies too), never penalised twice; the horse fading with company size; Pathfinding bounded on the new ranks; every place that computes travel (pursuit, contact, retreat, estimates, escorts, armies, reinforcement arrival) on one effective speed; debug base speeds. Then early-game safety and the measured consequences for food, wages, deadlines and the economy. *Out:* a logistics subsystem, a new scout-party system, tutorial protection, a difficulty setting.

**W8. A long road to mastery** (P12-08, P12-09). *Early levels come quickly, specialisation grows steadily, level 99 is a rare achievement.* D-P12k's caps and starting values; a rank-scaling contract every rank-dependent effect follows; the exponential curve; points placed at creation; every effect and requirement recalibrated so rank 1 is a capable beginner and rank 20 still matters; Charisma given real value through existing mechanics; Intelligence useful but not mandatory; debug XP controls. *Out:* new skills, attributes, perks, classes, prestige levels, use-based growth.

**W9. Battles worth commanding** (P12-13, P12-14). *A balanced fight lasts long enough to look, order, flank, rally and fight.* One target for ordinary blows, two for great weapons, more only for exceptional player weapons; weaker secondary hits; a bounded accuracy once per swing and target; then tempo (cooldowns, health, damage, morale decline, routing) measured one at a time against the duration targets of §11; downstream effects on auto-resolve, casualties and the economy. *Out:* undoing Phase 11's architecture, new combat subsystems, artificial timers or longer walks.

**W10. Aiming you can read** (P12-15). *The aiming area tells you honestly where the arrow may fly.* One continuous, bounded dispersion model from Archery, motion, the saddle, Riding, distance, draw and the weapon, used for both the picture and the release; projectiles decide what they hit; manual and assisted aim; readable on phones. *Out:* a Crossbow skill, ballistic arcs, NPC archery changes unless W9 needs them.

**W11. The living world, refined** (P12-16 to P12-22). *Every career is worth following, and the world stays healthy.* The inherited world balance first (runaway realms, war frequency, risings, kingdom survival); then recruitment and recovery after defeat, trade and the mill, contracts and events, the company's records, politics and fiefs made clear, tournaments and the Journal, and last the XP rewards of every career on the final combat and travel. *Out:* every new system the preliminary roadmap proposed (§14).

**W12. Tuning in the open** (P12-01). *The owner can try a number in play and put it back.* One debug tuning store over production defaults, organised, bounded, explained, resettable, never saved with a campaign; the three legacy switches. *Out:* a second settings screen for players.

**W13. Phase 13's boundary** (no task). Authored narrative and personality are recorded in PHASE-13-ROADMAP. Phase 12 may fix unclear gameplay text, wrong descriptions and broken dialogue conditions, and must keep the main story working; it writes no new narrative.

## 6. Tasks, order and milestones

Sizes as Phase 11's (S, M, L, XL). Versions are the expected merge order only (D-AG1). Every task **needs P12-00**, which needs 6.0.0.

| ID | Task | Size | Needs | Milestone |
|---|---|---|---|---|
| **P12-00** | The 6.0.0 baseline: owner observations, durations, travel, sight, XP pace, economy, careers, early defeats, world health (6.0.1) | M | 6.0.0 | M0 |
| **P12-01** | Debug tuning: one store over the defaults, the legacy switches' home | S–M | P12-00 | M0 |
| **P12-02** | Battle deployment and the global cap | M | P12-01 | M1 |
| **P12-03** | Daylight by default | S | P12-01 | M1 |
| **P12-04** | World-map miniatures to scale | M | P12-01 | M1 |
| **P12-05** | The Relaxed map speed | S–M | P12-01 | M2 |
| **P12-06** | Times of day on the HUD | S | P12-05 | M2 |
| **P12-07** | Your look: appearance in the creator and the sheet | M–L | P12-01 | M3 |
| **P12-08** | Progression to 99: caps, curve, the rank contract, points at creation | L | P12-07 | M3 |
| **P12-09** | Attributes and skills across their new ranges | L | P12-08 | M3 |
| **P12-10** | Sight on the map, rebalanced | M | P12-09 | M4 |
| **P12-11** | Movement: the hierarchy and a party's size | L | P12-09 | M4 |
| **P12-12** | A safe opening, and what slower travel changes | M | P12-05, P12-10, P12-11 | M4 |
| **P12-13** | Melee targets and accuracy | M–L | P12-02, P12-09 | M5 |
| **P12-14** | Battle tempo, morale and durations | L | P12-13 | M5 |
| **P12-15** | Archery: the aiming area and its dispersion | L | P12-09 (P12-13 merged, for one shared baseline) | M5 |
| **P12-16** | World balance and the system links | M–L | P12-12 | M6 |
| **P12-17** | Recruitment, replenishment and recovery | M | P12-14, P12-16 | M6 |
| **P12-18** | Trade, the merchant and the mill | M–L | P12-12, P12-16 | M6 |
| **P12-19** | Contracts and world events | M | P12-12, P12-14 | M6 |
| **P12-20** | The company's people shown | M | P12-14 | M6 |
| **P12-21** | Politics, fiefs and delegation made clear | M–L | P12-16 | M6 |
| **P12-22** | Tournaments, the Journal and coming back | M | P12-09, P12-14 | M6 |
| **P12-23** | XP that grows with your deeds: the sources and the final tuning (D-P12t) | M–L | P12-14, P12-17, P12-18, P12-19, P12-21 | M6 |
| **P12-24** | Battle balance after accuracy and tempo (opened 2026-12-10, P12-T's night run) | M–L | P12-23 | before M7 |
| **P12-25** | Fought fights against the odds: the open rows (opened 2026-12-11, P12-24) | M–L | P12-24 | before M7 |
| **P12-26** | Strength sums against fought fights (opened 2026-12-12, P12-25) | M–L | P12-25 | before M7 |
| **P12-27** | The opening under honest odds (opened 2026-12-12, P12-26) | M–L | P12-26 | before M7 |
| **P12-T** | Integrated validation and acceptance (7.0.0) | M–L | all above | M7 |

**Order:** P12-00 → P12-01 → (P12-02 ∥ P12-03, then P12-04) **M1** → P12-05 → P12-06 **M2** → P12-07 → P12-08 → P12-09 **M3** → P12-10 ∥ P12-11 → P12-12 **M4** → P12-13 → (P12-14 ∥ P12-15) **M5** → P12-16 → P12-17, P12-18, P12-19, P12-20, P12-21, P12-22 (pairs as below) → P12-23 **M6** → P12-24 → P12-25 → P12-26 → P12-27 → P12-T **M7**.

**Milestones the owner plays** (each waits for the owner's word before the next task starts):
- **M0 — the baseline:** the owner's notes on 6.0.0 (combat, travel, sight, progression), recorded before anything changes.
- **M1 — An honest field, a bright and larger map:** an infantry-only and an archer-only company deploy whole; no early fake reinforcements; daylight at every hour; the zoomed-out map feels big; taps still land.
- **M2 — Time to react:** a new game on Relaxed; following a caravan; the HUD's time; Normal and Fast still there.
- **M3 — Your character:** create a character with a look and five points; level a few times; see the face on the map, in town and in battle; open the sheet and change the beard.
- **M4 — Travel and sight together:** new characters from several kingdoms and origins; spot and avoid a band; outrun a band alone; be caught by something quick when careless; an army that marches slowly.
- **M5 — Battles:** 10 v 10, 25 v 25, 50 v 50, a big battle and a siege; time to order and flank; manual archery on foot and from the saddle.
- **M6 — Careers:** a merchant, a mercenary captain, a landed noble, and a mixed career, each for a while; a defeat recovered from.
- **M7 — The whole game:** P12-T's acceptance (§10).

**Side by side** (`docs/AGENTS-WORKFLOW.md` §3's rule: Needs done on `main`, Brief files not overlapping):

| Pair | Why it is safe | Watch |
|---|---|---|
| P12-02 ∥ P12-03 | Deployment is `js/combat.js`, `js/reinforce.js`; daylight is `js/render.js`'s night pass and `js/art/town.js` | Both register a switch in P12-01's store: separate entries |
| P12-10 ∥ P12-11 | Sight is `js/sight.js`, `js/scout.js`; movement is `js/world.js`, `js/parties.js`, `js/armies.js`, `data/world_parties.js` | Both edit `data/world_map.js` (`sight` against `baseSpeed`): different rows; `js/scout.js`'s route estimate belongs to P12-11 |
| P12-14 ∥ P12-15 | Tempo is `js/morale.js`, troop data, cooldown scaling; archery is the hero's ranged profile and `js/art/battle.js`'s aim | Both touch `js/combat.js`: 15 owns the shot functions, 14 the melee timing; the second to merge re-runs the shared battle measurements |
| P12-18 ∥ P12-20 | Trade and the mill against the company's screens | `js/ui.js`: separate screens |
| P12-19 ∥ P12-21 | Contracts and events against politics and fiefs | `js/nobles.js` petitions: 21 owns it |

Not in parallel: P12-07 and P12-08 (both the creator), P12-08 and P12-09 (the same effects), P12-13 and P12-14 (the same swing code), P12-17 and P12-18 (both `js/party.js` money paths).

### 6.1 Dependencies, and why

| Dependency | Reason |
|---|---|
| Everything after P12-00 | The 6.0.0 baseline and the owner's notes come before any change (D-P12o); historical pilots are not baselines |
| P12-02 before P12-14 | Large-battle pacing is measured only once the active cap is real |
| P12-01 before every task with a switch or a tuning value | One store, so debug values never scatter or leak |
| P12-07 before P12-08 | Both change the creator; the look settles the creator's layout, then the attribute step joins it |
| P12-08 before P12-09, P12-10, P12-11, P12-13, P12-15 | Every rank-dependent bonus follows the rank contract and the new ranges |
| P12-05, P12-10, P12-11 before P12-12 | Speed, sight and movement together decide early-game accessibility and the world's size: tested as one |
| P12-12 before P12-16, P12-18, P12-19 | The economy, deadlines and world balance are tuned on the final travel |
| P12-13 before P12-14 | Target limits and accuracy are measured alone before tempo multipliers are tried |
| P12-14 and P12-15 at one acceptance (M5) | Separate tasks, one shared baseline and a joint troop-balance check |
| P12-14, P12-17, P12-18, P12-19, P12-21 before P12-23 | Final XP rewards follow the final combat duration, casualties, income and travel; its new sources touch trade, sieges and fiefs, so it comes after the tasks that own those files |
| P12-16 first in M6 | The inherited political drift is settled before careers are tuned on it (Appendix A §A.8, item 4, kept) |

## 7. What Phase 12 needs from Phase 11

| Phase 12 needs | From Phase 11 |
|---|---|
| A finished combat to measure and play | 6.0.0 (P11-T) and the owner's play of it |
| Fair auto-resolve for non-fighting careers | P11-20 |
| The progression budget and requirement rule to rebuild | P11-03 (`js/gear.js`'s budget rule, `tests/requirements.test.js`) |
| Profiles, families, stagger, shields, formations and morale to tune | P11-01 to P11-14 |
| Tournament formats to balance | P11-19 |
| The world's long-term state | P11-20's world check and the 6.0.0 night run |

## 8. The phase boundary matrix

Phase 11 built and validated the combat architecture and features. Phase 12 refines their pacing, usability, progression and balance from the owner's actual play. Phase 13 adds authored narrative.

| Topic | Phase 11 (The Art of War) | Phase 12 (The Living World) | Phase 13 (narrative, preliminary) |
|---|---|---|---|
| Battle architecture | Profiles, families, rhythm, stagger, shields, formations, combined arms, orders, Prepare, the report | Unchanged | — |
| Battle pacing | Each mechanic measured alone, parity in B-01's band | Durations, lethality, cleaving, melee accuracy, morale tempo, the real cap, from the owner's play | — |
| Archery | Hold to draw, aim assist, quivers, swept flight | A dispersion model and an honest aiming area | — |
| Progression | Level 20, two new skills, requirements by budget | Level 99, ranks to 20, the curve, effects recalibrated, points at creation | — |
| Character | The equipment you see | Appearance chosen and changed freely | Personal backstory writing |
| Map | The storybook map | Daylight, scale, sight, speed, movement, the clock's words | Regional stories on the map |
| Recruitment | Troop identities | Replenishment and recovery tuned | — |
| Economy | Prices of arms, prizes, fees kept viable | Trade after travel, the mill, delegation, money explained | — |
| Contracts and events | Battles inside them | Frequency, fairness, deadlines, variety by parameters | Authored adventures |
| Companions and soldiers | Gear, profiles, styles | Records, veterans and officers shown | Conversations, comments on real events |
| Politics and relationships | Lords' battles, sieges | Clarity, constraints, recovery | Nobles' voices and mannerisms |
| Tournaments | Formats, kits, rewards | Balance, access, rewards | Social scenes at the lists |
| Romance | — | Deferred (no new courtship system) | Not assigned: a future decision |
| History and lore | The battle report | Records kept readable | Regional history, traditions, humour |
| World balance | Regressions from combat | Runaway realms, wars, risings, survival | — |

## 9. Debug policy (D-P12q)

- **One store.** P12-01 adds `CL.tuning`: a registry of named values, each with its production default (read from `data/` where the value lives in data), a label, a unit, what it changes, a validated range and a step. Modules read the value through it; with nothing overridden, every read returns the production default, so the game plays exactly as before.
- **Debug only.** Overrides are set in the Debug panel (hidden in release builds), live for the page session, are never written into a campaign save or `crownless_settings`, and are cleared by **Reset to defaults** (one value, one group, or all). Out-of-range input is refused, not clamped silently. Whether overrides should survive a reload is open (Q-11); the default is no.
- **Organised.** Groups: Battle (deployment legacy switch, cooldown and health and damage scales, melee accuracy by tier, secondary damage, target limits, morale decline, routing), Archery (base dispersion, skill scaling, walking, mounted, distance), Map (daylight legacy switch, miniature-scale legacy switch, map speeds), Sight (base, night, forest, Pathfinding, Mara, holdings, patrols), Travel (base speeds of the player and each party kind, a shared NPC scale, the size curve's points, the horse fade, Pathfinding), Progression (XP multiplier, curve scale). A battle shows "Debug tuning on" in its report and the Logs while any value is overridden, so a measurement is never mistaken for the defaults.
- **The three legacy switches**, each off by default: *Role-based deployment limits* (P12-02), *Day and night picture* (P12-03), *Constant-size map miniatures* (P12-04). Each is labelled "Legacy experiment, kept for comparison; not supported play". **No dedicated regression suites for their legacy behaviour** are written or kept (owner's decision); the shared safety checks (the global cap, the clock, taps) still run in production mode, and one smoke test per switch only checks that turning it on and off does not throw and that off is the default.
- **Not a settings screen.** Players get the balanced defaults; the Debug panel is for the owner's playtesting and agents' measurements.
- **Debug base movement speed** is an explicit requirement (P12-11).

## 10. Testing and acceptance

- **The repository's tiers stand** (`AGENTS.md`, NEXT-PLAN "The test tiers"): every task `npm test`, `npm run lint` and its own browser specs on desktop and the landscape phone; the full browser suite when shared UI changes; only the slow files a task reaches; nothing over 20 minutes without the owner's yes; long runs written in `docs/PENDING-CHECKS.md`.
- **This plan writes no tests.** Each task lists the tests to write or update when it is built; expectations that pinned the old behaviour (role caps, two map speeds, the clock label, level 20 and rank 10, attribute 5, 0.7 secondary damage, 0.95 archery) are updated by the task that changes the behaviour, never weakened to pass.
- **Deterministic randomness:** melee accuracy and shot dispersion from the battle's seeded streams, sampled once per attempt; statistical tests over enough seeded samples for meaningful bounds (for example 2,000 shots a case), never one arrow.
- **Invariants** (production mode, every relevant task): active fighters never above the cap; the clock independent of the map speed; progression points never negative, overspent or granted twice; the creator's budget; current-format saves round-trip; debug defaults equal production.
- **Representative players, not only optimised ones:** new characters from every kingdom and origin, passive and casual pilots, manual combat and auto-resolve, trading and delegation, early, middle and late campaigns.
- **Measured at P12-00 and again at P12-T:** early defeat risk and recovery, threats avoided, travel times, trade viability, contract success, income and costs, XP by career, days to meaningful levels, troop survival, battle durations (total and from first contact), morale collapse, kingdom balance, save continuity, controls after the scale and speed changes.
- **The owner's play decides feel.** Automated tests prove correctness and catch regressions; whether the game is enjoyable is the owner's call at each milestone.
- **P12-T's acceptance** (7.0.0): every confirmed decision of §3 met or recorded as changed with the owner's word; the M0 to M6 notes resolved; every provisional value either confirmed by play or listed as still provisional; the full slow suite and browser suite on the owner's night run; `docs/PHASE-12-VALIDATION.md` complete.

## 11. The provisional numbers

Starting values for building and testing, accepted by the owner as directions (D-P12f, g, h, i, l, o). A task may move them by measurement and records why.

**Sight** (P12-10; today → start):

| Value | Today | Start |
|---|---|---|
| Base | 12 | 16 |
| Night factor | 0.6 | 0.8 |
| Forest factor | 0.6 | 0.75 |
| High ground | 1.3 | 1.3 (kept) |
| Pathfinding a point | 4% | about 6% (bounded by the rank contract) |
| Mara | 15% | about 20% |
| Scout follower | ×1.5 | ×1.5 (kept) |
| Horse | 10% | 10% (kept) |
| Fort / town / your patrol | 10 / 8 / 8 | 15 / 12 / 12 |

The worst ordinary case becomes 16 × 0.8 × 0.75 = 9.6 units (about 36% of a 16-unit circle's area, against 13% of 12 today). Party `detection` radii are **not** raised in proportion.

**Map speed** (P12-05): Relaxed 0.25, Normal 1, Fast 4 game hours a real second; a day 96 s, 24 s, 6 s. Also to try: 0.33 and 0.5 as the default.

**Times of day** (P12-06): Night 00–04, Dawn 04–08, Morning 08–12, Afternoon 12–16, Evening 16–20, Late evening 20–24.

**Base speeds** (P12-11; map units a game hour): player 3.2 (4), bands and Reavers 3.0 (3.8), your patrols 3.0 (3.8), kingdom patrols 2.9 (3.6), lords 2.8 (3.7), caravans 2.2 (3), fast light forces about 3.5 where an existing party or troop mix supports it.

**The size factor** (P12-11), a reference curve for one continuous, monotonic, bounded formula: 1 fighter 100%, 10 97%, 25 93%, 50 86%, 100 77%, 150 70%, 200 65%, 400 about 55%; never below a floor (for example 50%).

**Progression** (P12-08): a skill point a level (98 by level 99), an attribute point every second level (49); with ranks starting at 1 and the origin's bonus, 109 skill ranks of 200 and 59 attribute ranks of 80 by level 99 before training and bonuses. Today's 5 + 1 + 0 attribute and 0 + 1 skill starts become 1 + 1 + 5 free and 1 + 1.

**The XP curve** (P12-08), the reference shape: `xpTotal(L) = S × Σ_{l<L} (l + 300 × 2^(l/7)) / 4` (RuneScape's formula with a Crownless scale `S`). RuneScape's own totals (1,154 at 10, 4,470 at 20, 101,333 at 50, 13,034,431 at 99) are **not targets**. The shape's consequence must be faced: the total at 99 is about 11,300 times the total at 10 and 129 times the total at 50. Scaled so that level 10 costs today's 8,428 (S ≈ 7.3), level 99 would need about 95 million XP; at 5.0.0's late pace (about 200 XP a day, P11-00) that is unreachable. The answer is the owner's D-P12t (below): rewards grow with the scale of what you do, as in RuneScape, so the XP rate of a veteran commander, merchant or ruler is many times a beginner's. P12-08 sets `S` and the early-level tuning with that growth in mind, from P12-00's measured XP rates, and proposes campaign-time targets for the owner (Q-6); P12-23 builds the sources and tunes them on the final game. The pacing bands are descriptions, not gates: 1–10 the opening, 11–25 developing, 26–40 established, 41–60 experienced, 61–80 veterans, 81–90 exceptional, 91–99 mastery.

**XP that grows with what you do** (D-P12t, owner 2026-11-28; P12-23 builds it, P12-08 sets the curve with it in mind). As in RuneScape, the XP you earn grows as your deeds grow, so the exponential curve stays reachable: harder at every step, never impossible. Today (verified at 5.19.0) the hero earns XP from only three places: a battle (a flat 25 for a win or 5 for a loss, plus 8 or 4 for each of the hero's own kills; `js/party.js:12, 237–239`), contracts (`xpBase` plus a share by size or distance; `js/contracts.js:88–93, 369`) and quests (`js/story.js:330, 438`). Trade, conquest, holdings and ruling give none. The sources to build, all through the one `gainXp` (Intelligence's bonus applied once), each tagged with its source for the measurements:

| Source | XP from | Starting rule (provisional) |
|---|---|---|
| Battle victory | The strength of the enemy defeated (each beaten fighter's tier or troop power), on top of the hero's own fighting XP | Scaled by the enemy's power relative to your side's, so crushing a band of looters with 150 men gives little and a hard win against the odds gives most; a loss gives a small share |
| Personal fighting | The hero's own kills and blows, as today | Kept, re-scaled with the curve |
| Trade | Realised profit on a sale | XP grows with the profit, sub-linearly (for example with its square root) so huge trades are worth more but money is not XP one for one; nothing for a loss; the merchant follower's profit counts at a reduced share |
| Businesses | The mill's weekly profit | A small weekly amount by profit |
| Conquest | Taking a holding by siege or storm | A chunk by its size: village < fort < town < capital |
| Holdings | Each fief held, once a week | Passive weekly XP by size: village < fort < town |
| Ruling | Being a monarch, once a week | More than any single holding, growing with the realm's size |
| Contracts | Completion | Kept, and scaling with their danger and size |
| Quests | Completion | Kept; later and harder quests give more |
| Tournaments | Rounds won and the title | By the round and the field's strength |

Guards: no XP from losses, refunds, retraining or repeated same-target actions; the week's passive XP comes on the campaign clock only (never while away: the world doesn't advance); a cap per source per day where farming would be possible (for example the same band's lair cleared again and again). The target is a curve where every career can reach high levels by its own activity, level 99 stays a long achievement for a committed player, and no single source dominates. The pace is measured by source and career (P12-00, P12-23) and the targets agreed with the owner (Q-6).

**Melee** (P12-13, P12-14): ordinary swords, axes, maces, spears and pikes 1 target; greatswords and greataxes 2 for ordinary soldiers; exceptional player weapons up to 3 where the weapon and its arc justify it; secondary damage about 30% (from 70%), a third target lower still. Accuracy reference points for a valid opportunity: untrained 60%, regular 70%, veteran 80%, elite 90%, mapped onto the existing T1 to T3 and experience (no new tier). Tempo experiments, one at a time first: troop cooldowns ×1.3 to ×1.5, troop health ×1.25 to ×1.5, morale decline 15 → 7 to 10 a second, nearby routs' maximum 24 → 12 to 18.

**Duration targets** (P12-14), for playtesting, never enforced: duels 10–30 s; small bandit skirmishes 20–45 s; 10 v 10 30–60 s; 25 v 25 45–90 s; 50 v 50 1–2 min; large army battles 2–4 min; major sieges 3–6 min; measured both in total and from first meaningful contact to the decisive outcome.

**Archery** (P12-15): no numbers yet; the rule is a continuous bounded dispersion, satisfying across Archery 1 to 20, a minimum spread at the top, larger for walking, much larger galloping (Riding easing it), wider with distance.

## 12. Open questions (for playtesting or the owner)

| # | Question | Where |
|---|---|---|
| Q-1 | Is 0.25 the right default, or 0.33 or 0.5? Is "Relaxed" the name? | P12-05, M2 |
| Q-2 | Are the six time-of-day names clear, and does "Late evening" (20–24) mislead about mechanical night (20–05)? | P12-06, M2 |
| Q-3 | Should the clock's exact time show on a long-press, a tap of the clock, or the Wait screen alone on phones? | P12-06 |
| Q-4 | Which existing parties are the "fast" ones (about 3.5): Reaver horse, a light outlaw band, a realm's light cavalry? | P12-11 |
| Q-5 | How strongly should the horse fade with company size (gone by 20? 50?)? | P12-11, M4 |
| Q-6 | Campaign-time targets for levels 10, 25, 40, 60 and 99 (and hours of play for a committed player to reach 99), and the curve's scale | P12-08, P12-23, M3, M6 |
| Q-17 | The XP sources' weights (D-P12t): how much a monarch's week, a town held, a big trade or a capital taken is worth against a hard battle | P12-23, M6 |
| Q-7 | The starting attribute allocation suggested in the creator for each origin (a one-tap "suggested" spread?) | P12-08 |
| Q-8 | Which existing mechanics give Charisma its value (recruit prices, toll and ransom bargaining, opinions' gain, petitions' odds)? | P12-09 |
| Q-9 | Leadership at 20: same company ceiling (200) reached later, or a lower slope? | P12-09 |
| Q-10 | Which weapons count as "exceptional" for a third target? | P12-13 |
| Q-11 | Should debug overrides survive a page reload? | P12-01 |
| Q-12 | Should a custom colour be limited (lightness bounds) to keep the storybook look, or free? | P12-07 |
| Q-13 | The battle duration targets: right as written once played? | P12-14, M5 |
| Q-14 | Does the aiming area show a strict boundary or a probability region (for example 90%)? | P12-15 |
| Q-15 | Should Randomise be offered at the creator's start or only as a button? | P12-07 |
| Q-16 | The preliminary roadmap's question on the free regional edition (Border March as a slice): still open, no packaging work | — |

## 13. Exclusions and deferrals

**Excluded from Phase 12 (D-P12a):** new skills or attributes, perk trees, classes, prestige levels, use-based skill growth; personality or population simulation; a manpower pool system; a separate scouting system or scout units; crafting; new business types; new combat subsystems; a difficulty system or tutorial protection; travel-control changes; daily obligations, login rewards, absence penalties, real-world timers; the world advancing while the player is away; multiplayer; a large geographical expansion; extensive magic; settlement construction; childbirth and ageing; minigames; payments, accounts, ads, subscriptions or store integration.

**Deferred to a separate owner decision (not assigned to a phase):** a courtship subsystem; new enterprises (inn, smithy, weaving, warehouse, stables); new contract kinds with branches and alternative solutions; new mini-quest kinds; a recap screen if the Journal proves insufficient; a manpower pool if tuning proves insufficient.

**Moved to Phase 13 (D-P12b):** see PHASE-13-ROADMAP.

## 14. What happened to the preliminary roadmap's areas

| Area (Appendix A §3) | Disposition | Why |
|---|---|---|
| A Recruitment and manpower | **Narrowed** → P12-17 | Tune existing replenishment and recovery; a manpower pool would be a new system (D-P12a). The problem it named (a rich player rebuilding at once) stays the target |
| B Trading and the economy | **Kept, re-timed** → P12-18 | Final tuning after the movement changes, which alter every journey's cost |
| C Businesses | **Narrowed** → P12-18; new enterprises **deferred** | New enterprises are new business simulations (D-P12a) |
| D General progression | **Kept, widened** → P12-08, P12-09, P12-23 | Merged with the level-99 overhaul; XP that grows with the scale of each career's deeds (D-P12t) through the one XP system |
| E Contracts | **Narrowed** → P12-19; new kinds and branches **deferred** | Variety by parameters and circumstances on existing kinds; new quest subsystems excluded |
| F Events and mini-quests | **Narrowed** → P12-19; authored adventures **to Phase 13** | Frequency and consequences of existing events in Phase 12; writing in Phase 13 |
| G Company and companions | **Split**: presentation → P12-20; conversations, motives, personal events **to Phase 13** | No personality simulation; authored companion writing is narrative |
| H Politics | **Kept as clarity** → P12-21 | Existing mechanics made understandable; no new paths built |
| I Personal relationships | **Narrowed** → P12-21; new relationship machinery **excluded** | Existing opinions and reasons shown; no new model |
| J Romance and courtship | **Deferred** (a future decision) | It was "the one desired new subsystem"; D-P12a excludes new subsystems. Marriage as it exists (P9-06) stays and is made clearer in P12-21 |
| K Fiefs and delegation | **Kept** → P12-21 | Clearer defaults, reports and alerts on existing options |
| L Tournament society | **Narrowed** → P12-22; social scenes **to Phase 13** | Balance, access and rewards of existing formats |
| M Regional identity | **Split**: reasons to travel through existing markets, arms and contracts (P12-18, P12-19); stories, customs and speech **to Phase 13** | Authored regional writing is narrative |
| N Lore, history and legacy | **Split**: the chronicle and records kept readable (P12-20, P12-22); lore, history and whimsy **to Phase 13** | Authored writing |
| O Returning | **Narrowed** → P12-22 | The Journal and existing reports; never advancing while away; no new recap subsystem unless the owner approves one later |
| P System links and balance | **Kept** → P12-16 | The inherited runaway realm (the 30-year run's half-the-land invariant, `docs/PENDING-CHECKS.md`) first |
| Q Acceptance | **Kept** → P12-T | Widened to the new work areas |

The preliminary questions (§A.6): 1, 2, 4, 8 and 9 are now P12-00's measurements; 3 is closed by the deferral of new enterprises; 5 by the deferral of courtship; 6 and 7 are P12-22's and P12-20's; 10 stays open (Q-16).

---

# Appendix A — The preliminary roadmap of 2026-11-26 (the record, superseded where §2 and §14 say)

_Written 2026-11-26 at build 5.0.0, beside the Phase 11 plan ([`PHASE-11-PLAN.md`](PHASE-11-PLAN.md)). **Preliminary only.** It sets the scope, the reasons, the dependencies, the boundaries and the questions; it has **no tasks, no numbers and no implementation decisions**. It is re-evaluated against the finished 6.0.0, starting with a baseline task (P12-00), before any Phase 12 task is specified. Nothing here predicts what Phase 11 will measure._

### A.1 The aim

Make the whole sandbox entertaining, rewarding, varied, connected and worth returning to, so that each of these is a real career, alone or mixed: **independent adventurer, mercenary, merchant, business owner, military commander, courtier, landed noble, ruler, or a casual mixture.** Every system keeps the three levels (Basic: good defaults and competent delegation; Guided: presets and priorities; Expert: detail and optimisation), chosen independently per system and changeable at any time. Five-minute sessions and long evenings are both satisfying. Offline play, portable saves, the code-drawn art and the dependency-light runtime are kept; no payments, accounts, ads or store work.

### A.2 What already exists (at 5.0.0; re-checked at 6.0.0)

| Area | Existing foundations (module) | Gap the owner has named |
|---|---|---|
| A Recruitment and manpower | Recruiting by settlement and realm (`party.js`, `rights.js`), the company limit (P9-B3), women's lines (P10-09), garrisons and households (`fiefs.js`, `lords.js`), armies (`armies.js`) | Recruitment is effectively unlimited; a rich player rebuilds a destroyed army in one town |
| B Trading and economy | Markets, scarcity, cargo, caravans' price effects (`trade.js`, `parties.js`), the merchant follower (`merchant.js`), the economy report | The owner finds trading weak |
| C Businesses | The mill: miller, books, the owner's due, seizure, breakdowns (`business.js`) | One kind of business |
| D Progression | Phase 11's budget and requirements; XP from fights and quests | Non-combat careers progress slowly or not at all |
| E Contracts | Bandit hunts, escorts, deliveries, envoy errands, lords' petitions (`contracts.js`, `nobles.js`) | Repetitive; the owner's main way to play |
| F Events and mini-quests | World events (`happenings.js`), errands, the quest interpreter (`story.js`), town hubs | Few kinds; little variety across a big world |
| G Company and companions | Named soldiers, records, traits, the roll of honour, chronicle, four companions, officers and detachments | Attachment is mostly records; companions say little |
| H Politics | Allegiance, holdings, nobles' needs and opinions, petitions, claims, grants, houses, diplomacy, factions, rebellion, founding, deposition | Rich but opaque; power mostly through conquest |
| I Relationships | Opinions with reasons (`nobles.js`), houses' regard | People feel like numbers |
| J Romance | Marriage with agency, dowries, alliances, shared claims, spouses, separation (`houses.js`) | No courtship; marriage needs land |
| K Fiefs and realms | Fief administration, castellans, policies, treasuries, offices, laws | Delegation works but reports and alerts are thin |
| L Tournament society | Phase 11's formats, rivals, renown | No social side |
| M Regional identity | Seven cultures in art and troops, eight walkable towns, regional news | Regions feel alike to play |
| N Lore and legacy | The chronicle (80 lines), the roll of honour, news | Little authored history; milestones scroll away |
| O Returning | Autosave, the Journal | No recap when you come back |
| P System links | Many links exist (raids and prosperity, wars and trade, ownership and rights) | Not mapped; inherited tuning (rare risings, war frequency, runaway realms) open since P10-T |

### A.3 The areas (scope and intended experience)

Each area: **intended experience**, **scope to investigate**, **links**, **not in scope**.

**A. Recruitment and manpower.** *A settlement's men are a resource that recovers; losing an army hurts but never ends a campaign.* Availability by settlement type and prosperity, recent recruiting, raids, war, casualties, security, reputation, relationships and policies; separate from the company limit; the AI's lords, garrisons and armies under the same rules; mercenaries and volunteers; wounded recovery; veterans' value (Phase 11's combat makes them matter). Shown in plain words with the expected recovery. Never permanent exhaustion; an accessible rebuilding path after defeat; no AI collapse. *Not:* a population simulation or uniform hard limits.

**B. Trading and the economy.** *A merchant can make a living from routes and judgement, without a spreadsheet.* Net profit after travel, food, wages, risk, cargo and spread, measured first; regional routes, market information, supply and demand, changing conditions; Trade skill effects; a competent delegated merchant; no same-market flipping or one endless route, without removing honest profit; links to war, caravans, shortages, prosperity, businesses and diplomacy.

**C. Businesses and tycoon play.** *Owning property is worthwhile progress with good default management.* Improve the mill's loop; investigate a coherent small set of new enterprises (candidates: an inn, a smithy, weaving, a warehouse, stables; not all); Guided priorities, Expert optimisation; portfolios if they earn their place; no unlimited passive growth, no constant artificial crises.

**D. General progression.** *Every career advances through its own activity.* Income, expenses, XP, renown, reputation, skill growth and thresholds for merchants, adventurers, owners and politicians; short, medium and long goals without forced war or grinding. Phase 11's equipment progression kept unless measurements show a conflict.

**E. Contracts and the mercenary career.** *A captain can live well on contracts alone, and they stay interesting.* Variety (protection, rescue, ransom, scouting, investigation, missing persons, stolen cargo, supply, noble commissions, wartime assignments) built on the existing kinds; occasional branches, alternative solutions, negotiation and surprises, with simple work still on offer; contracts from real world conditions (raids, shortages, wars, captured nobles, lost caravans); difficulty chosen, not always fitted to the company; active-contract limits and compatible concurrent work; rewards by time, danger, cost, urgency and reputation.

**F. Events and mini-quests.** *The road surprises you now and then, never constantly.* Frequency, distribution, cooldowns, discoverability and simultaneous limits for the one world; simulation-driven events, roadside and town encounters, short authored adventures (candidates: family disputes, stranded travellers, lost letters, odd merchants, village emergencies, veterans asking for help, local mysteries, absurd bureaucracy) with dynamic participants; optional, with consequences for helping, refusing or failing; the main story protected.

**G. Company and companions.** *You care about particular soldiers and companions.* Service records and achievements more visible; occasional personal events from real histories (origins, wounds, service, promotions, home regions), not a personality simulation; companion conversations, motives, loyalty, requests; delegation, officers, detachments and clearer reports; veterans' value tied to Phase 11's combat and Area A's manpower.

**H. Politics and other paths to power.** *A respected merchant, mercenary or courtier has real chances without conquering castles.* The existing architecture reviewed in play; progress by relationships, diplomacy, money, service, reputation, negotiation and alliances, with war as one path; what nobles want and why requests succeed or fail, shown; legitimate constraints kept; wealth alone can't buy unlimited power.

**I. Personal relationships.** *Important people are individuals who remember you.* Friendship, rivalry, trust, motives, memories, favours and introductions on the existing opinions; good relationships open recruitment, information, work, invitations, help and support for claims; rivals have consequences; affection, faction standing, family interest and obligation kept distinct; no trivial gift farming; never forced.

**J. Romance and courtship** (the one desired new subsystem, modest). *An optional courtship that ends in a marriage both families and the partner chose.* Introductions through good relationships (a noble's adult relative), visits, conversations, letters, favours, suitable gifts, short quests; the partner's own preferences and the right to refuse; family approval influences, never guarantees; a small set of eligible adults (some civilian, not commanders); credible chances for unlanded merchants and mercenaries; integrated with houses, claims, alliances and spouses. *Not:* a dating simulation, repetitive gifts, timers, obligations, childbirth, childhood or generational succession.

**K. Fiefs, businesses and realm delegation.** *Land runs well while you adventure, and tells you what matters.* Administration, prosperity, taxes, garrisons, managers, officers, budgets, laws, treasuries; competent defaults; Guided policies; Expert detail; concise reports and real alerts; links to economy, manpower, security, local relationships and obligations; you can always continue after losing land or a crown.

**L. Tournament society.** *A tournament is also a social occasion, if you want it.* Nobles, merchants, rivals, invitations, rumours, employers, introductions and courtship chances at the lists, on Phase 11's formats; fighting stays enjoyable without any of it.

**M. Regional identity and exploration.** *Each region plays differently and gives reasons to visit.* The six kingdoms and free cities deepened (culture, economy, architecture, politics, military, traditions, settlement personalities, stories, customs) with the art kit and town hubs; reasons to go somewhere new; markers, dialogue, quests and encounters reused; no map clutter or collectible chores; no large map expansion.

**N. Lore, history, whimsy and legacy.** *The world has a past, and your campaign becomes part of it.* Authored history, traditions, old conflicts and families with emergent history; warmth, dry humour, eccentric characters and occasional absurdity in a Discworld-like spirit, without undermining loss or war; the chronicle, roll of honour, regional news and personal records improved; major milestones (founding the company, losing a companion, a great tournament win, marriage, a first business or holding, founding a realm, deposition) kept for the whole campaign; routine history summarised; bounded save size.

**O. Returning.** *Coming back after a week takes a minute, not a log.* An optional, dismissible recap: where you are, the company, money, food, contracts, quests and deadlines, businesses, political requests, opportunities; optional personal objectives; clearer notifications; **the world never advances while you are away**, no daily obligations, no absence penalties.

**P. System links and long-term balance.** *Systems feed each other in ways that make sense and never trap you.* Map the links that exist; prioritise those with real play value (raids → prosperity → recruitment → protection work; war → trade disruption → supply work; wealth → access; tournament wins → renown, rivals, introductions; friendships → grants and claims; marriage → houses; ownership changes → taxes, rights, security; veterans' deaths → capability, morale, history; powerful realms → reactions); no circular loops, runaways, duplicate rewards or unrecoverable cascades; the inherited tuning (risings, war frequency, kingdom survival, runaway realms) re-measured on 6.0.0's world; success stays enjoyable.

**Q. Acceptance.** Representative campaigns for each career, including ones that ignore trade, romance, politics or manual fighting, and ones that delegate; recovery from major setbacks; ease of returning; measured profits, payback, contract variety, recruitment recovery, political progress, relationships, delegation, events, world health and save continuity; the owner's play and, if practical, outside players. Automated tests can't say whether players enjoy coming back; people can.

### A.4 Dependencies on Phase 11

| Phase 12 needs | From Phase 11 |
|---|---|
| Veterans worth keeping (A, G) | Troops by weapons and styles (P11-10, P11-11) |
| Combat contracts with variety (E) | The rhythm, archery, mounted combat, special fields (P11-05 to P11-08, P11-18) |
| Fair auto-resolve for non-fighting careers (B, C, H) | P11-20 |
| Tournament society (L) | Formats and styles (P11-19) |
| Progression for non-combat careers (D) | The budget and the room left in it (P11-03) |
| Regional reasons to travel (M) | Regional arms and masters (P11-16, P11-17) as one model to extend |
| The world's long-term balance (P) | P11-20's world check and the 6.0.0 night run |

### A.5 Phase boundary matrix

| Topic | Phase 11 (combat) | Phase 12 (the living world) |
|---|---|---|
| Recruitment | Troop identities, fine kit, equipment by line | Availability, manpower, recovery, mercenary supply |
| Economy | Prices of arms, loot, training fees, tournament prizes, replacement and healing costs (kept viable) | Trade routes, markets, scarcity, merchants, the rebalance |
| Businesses | — | The mill and new enterprises |
| Progression | Combat skills, attributes, requirements, the level budget | Non-combat progression, income and renown thresholds |
| Contracts | Battles inside existing contracts work under the new rules | New kinds, branches, generation from world conditions, limits |
| Quests | Combat training quests and the practice yard | Mini-quests, authored adventures, events |
| Companions | Their gear, profiles, mounts, styles | Conversations, motives, requests, personal events |
| Politics | Battles of lords and armies; siege balance | Paths to power, explanations, factions, the inherited tuning |
| Relationships, romance | — | Friendship, rivalry, courtship, marriage for the unlanded |
| Tournaments | Formats, rules, kits, styles, rewards, anti-farm | Nobles, invitations, introductions, courtship at the lists |
| Regions | Regional arms and masters | Culture, economy, traditions, stories |
| History | The battle report | Chronicle, milestones, lore, whimsy |
| Returning | — | The recap and notifications |
| World balance | Regressions caused by combat changes | Rebellions, war frequency, survival, concentration |

### A.6 Open questions for after 6.0.0

1. How profitable is trading **after** Phase 11's economy changes, measured with travel, food, wages and risk? (B)
2. How fast do companies rebuild after defeat today, and what would a manpower pool change for the AI's armies? (A, P)
3. Which business kinds fit the existing market goods and the mill's code with the least new machinery? (C)
4. Which political actions does the player actually use in the bots and the owner's play, and which are invisible? (H)
5. How should romance appear in the Journal and the Realm screen without becoming a chore? Which adult relatives exist in the 26 people of the realms, and are more needed? (J)
6. What does a returning player most need to see first? (O; from the owner's own returns)
7. Do Phase 11's veterans and styles make soldiers memorable enough that personal events are needed, or does visibility suffice? (G)
8. Which system links already exist in code, and which produce loops or runaways in the long runs? (P)
9. Does Phase 11's progression budget leave room for the non-combat careers, or must Phase 12 adjust it? (D)
10. Should the free regional edition (the original Border March) be a playable slice of the one world, and does any Phase 12 design make that harder? (product direction; no packaging work)

### A.7 Exclusions

Multiplayer; a large geographical expansion; a full population simulation; extensive magic; detailed crafting; complete settlement construction; childbirth and ageing; numerous independent minigames; commercial payments, accounts, ads, subscriptions or store integration.

### A.8 How Phase 12 will be planned

1. **P12-00, a baseline** on 6.0.0: the economy, progression, contracts, politics, relationships, events and world health measured as P11-00 measured combat; the owner's play of a few careers; the night run.
2. The areas above turned into tasks by evidence, combining or splitting as needed, each with a Brief, in NEXT-TASKS's format.
3. Romance (J) is planned as one modest subsystem on houses and marriage, after relationships (I).
4. The inherited political tuning (P) is measured first, so later tasks don't build on a drifting world.
