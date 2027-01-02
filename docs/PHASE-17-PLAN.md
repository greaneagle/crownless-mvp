# Crownless — Phase 17 plan, the first hour

_Planned 2026-12-25 at build 9.10.2 (main 6e8627b), on the owner's request after the playtest review of the same day ([PLAYTEST-REVIEW-2026-12-25.md](PLAYTEST-REVIEW-2026-12-25.md)). This is a specification: no code, data, tests or versions were changed for it. "PT-05" and the like are the review's issue numbers. File and line numbers are those of 9.10.2; find the function by name if a line has moved._

**In short.** A new player should understand who needs help, where to go, how to fight and what this world is, by doing it and not by reading cards. Part A does that and comes first. Parts B to E hold a task for every other issue the review found.

| Part | Tasks | What it is for |
|---|---|---|
| **A. The first hour** | P17-00 to P17-17 | A first quest that guides you into the game and the world, and can be skipped. Milestone **M11** |
| **B. Battles worth fighting** | P17-18 to P17-21 | Sieges that can be won, honest odds, difficulty, sound |
| **C. Screens and controls** | P17-22 to P17-26 | Desktop and phone layouts, rebinding, gamepad, polish |
| **D. The long game** | P17-27 to P17-30 | Land worth owning, realm screens, an ending, ambitions |
| **E. Ready for other people** | P17-31 to P17-36 | Downloads, offline play, credits, saves, browsers, watched plays |
| **F. From the first tester** | P17-37 to P17-42 | Walking by a tap in the drill, buttons and colours that behave on a phone, women who look like women |
| **Acceptance** | P17-T | Everything together. Milestone **M12** |

---

## 1. The first hour today

### What a new player meets

| Step | Today | What goes wrong |
|---|---|---|
| Creation | One long page: kingdom, name, look, origin, strengths. *Begin* is always active | No recommended first choice. Each origin tells its story and its edge, but not which one suits a first game |
| Arrival | The village **menu**: a panel of buttons. Only the eight capitals and free cities can be walked (`data/town_hubs.js`) | The first thing the game shows is a list, not a place. Moving is first tried in a real fight |
| The ask | A card says to talk to the quest giver. She explains, and you choose | Good writing, but one long speech. She is labelled "Traveller" in her own village, and two replies do the same thing |
| Hiring | A card: "Enlist men" | It covers the *Recruit soldiers* button (PT-04). With the witness, the Farmhand already has three men and is still offered money for more |
| The map | A card, and a mark on the hideout | On a phone the mark is under the status text or the bottom bar in two of six kingdoms, and five pixels above the bar in a third (PT-03) |
| The first fight | Two robbers, in a tournament ring called "In the lists." | About five seconds of contact. Four lessons pass; none is practised (PT-02). Only the first card pauses the game (PT-01) |
| After it | The driver hands over a sealed letter | The best line of the scene plays behind the Victory window |
| Then | One map mark for the letter | **The guide stops.** Work, food, gear, normal hiring, Simulate, map speed, orders, ranks and the war are left to 30 hint cards and 22 help topics |

### Why it feels unguided

1. **It tells and does not wait.** Cards describe an action. Nothing checks that you did it, except the hiring step.
2. **The cards fight the screen.** They cover the button, the place or the fighter they are about.
3. **There is no visible list.** You see one instruction at a time and never how far along you are.
4. **It never explains the world.** Who rules here, who is at war, and why a letter matters come late or not at all.
5. **It ends too soon.** It teaches the rescue, not the life of a captain.
6. **It cannot be refused.** *Skip the opening* is shown only on a device that has finished it once (D-P13i).

### The code it starts from

| Area | Start at | Note |
|---|---|---|
| The three first quests | `data/quests.js` q0 (line 25), q1, q2 | Stages with `guide`, `hold`, `mark`, `route`, `volunteers`, `scene`, `band.tutorial`, `skip`, `skipKeeps` |
| The people of each opening | `data/factions.js` `story.opening` | Giver, witness, driver and hideout for all six kingdoms already exist |
| Their words | `data/dialogue.js` `opening_giver`, `opening_driver`, `story_elder` | Origin lines are conditions inside each node |
| Running it | `js/story.js` `opening`, `skipQuest`, `guide`, `hold`, `route` | `plain` is the bots' start and must keep working |
| Cards and prompts | `js/tips.js` (`steps` at 203–260), `data/help.js` `C.tips`, `js/ui.js` `showTip`, `pointGuide`; `style.css` 259–266 | The card has one fixed place for each screen, whatever is under it |
| The map camera | `js/mapview.js` `centre`, `follow`, `openingView`, `atOpening`, `edgeMarker` | Works on the whole 960×540 canvas and knows nothing about panels |
| Practice bouts | `js/training.js` `practice`, `data/training.js` | Bouts, a range and a riding course already run on the battle engine, in towns |

---

## 2. Decisions

### 2.1 Settled, and the agent's defaults

| ID | Decision | Whose |
|---|---|---|
| **D-P17a** | Phase 17 is about the first hour, with a task for every issue of the review. **The game's name is left as it is for now, so it has no task.** This step is planning only: nothing is fixed yet | **Owner, 2026-12-25** |
| **D-P17b** | The first quest must be more intuitive and guide the player into the game and the world. It must have a way to skip | **Owner, 2026-12-25** |
| D-P17c | The skip is offered to **everyone**, at creation and at any point of the opening. This replaces D-P13i, where only a device that had finished the opening was offered it | Agent's reading of D-P17b |
| D-P17d | The guide teaches **by doing**: a lesson waits until the player has done the thing, and every lesson has *Not now* | Agent's default |
| D-P17e | The guide has three chapters: the rescue, the first day in town, the first week. Only the first holds the player in the village (as today). The rest is a list the player may do in any order or ignore | Agent's default |
| D-P17f | The first fight is three robbers in two steps on a mill yard of its own, after a short drill in the village. Losing it stays harmless (D-P13g) | Agent's default |
| D-P17g | The guide pays nothing: no crowns, XP or items for ticking a step. Lessons spend no game time and draw nothing from the campaign's random streams | Agent's default |
| D-P17h | Phase 16's speed is kept. A task that draws more on the map or in battle runs `scripts/phone-suite.js` (Quick) before and after | Agent's default |
| D-P17i | No new systems beyond the ones named here (as D-P12a) | Agent's default |
| D-P17j | Part A comes first. Parts B to E start after M11, unless the owner picks one or §5 lists it as safe beside a Part A task | Agent's default |
| **D-P17k** | **The timed parry is taught, as the hero's skill move** (question 4). It is planned into P17-08, and P17-08's build waits for the owner's verdict on the first quest (P17-06). How it works is the agent's default: P17-08, "The parry" | **Owner, 2026-12-27** |
| **D-P17l** | **The map never changes speed by itself** (question 11). *Quicker when the road is empty* is not built; the ▶ button stays the only way | **Owner, 2026-12-28** |
| **D-P17m** | **The lettering is Alegreya for titles and the map, Alegreya Sans for reading** (question 2; sample A of three) | **Owner, 2026-12-30** |
| **D-P17n** | **The play by hand comes later, and nothing is changed because of it this time** (question 10). The agent does the measured half of P17-16; the play goes into PENDING-CHECKS. So P17-16's step 6 is dropped. The agent's reading: M11 stays open, and Parts B to E may go on | **Owner, 2026-12-30** |
| **D-P17o** | **Until storming a fort worked, both fighting it and *Simulate* stayed on offer** (question 5): no stopgap | **Owner, 2026-12-30** |
| **D-P17p** | **No difficulty choices** (question 1). D-P12j stands and P17-20 is not built | **Owner, 2026-12-30** |
| **D-P17q** | **A hero is a man or a woman: *Unspecified* goes. The choice decides which features are offered**, men's or women's, with no women's styles in the men's list (two braids, for example). Women get more features of their own, and the people of the world show them too | **Owner, 2027-01-01**, after the first outside tester |
| D-P17r | In the drill, a tap or click on open ground walks you there. Real battles keep today's controls: there a left click strikes | Agent's default |
| D-P17s | The new women's faces are shown as samples first, and nothing is built on them until the owner has picked | Agent's default (the owner's art gate) |

Kept from before: the village start (D-P13a), the sealed letter (D-P13b), q1 as the delivery (D-P13c), one flow for all origins (D-P13d), no capture after the first fight (D-P13g), old saves ignored (D-P10g, D-P11a) until question 9 is answered, art drawn in code or traced (D-P10k, D-P14a), gameplay and art in separate commits.

### 2.2 Questions for the owner

None of these blocks the core of the first hour (P17-00 to P17-06). Each task says which one it needs.

| # | Question | The agent's recommendation | Needed by |
|---|---|---|---|
| 1 | ✅ **Answered 2026-12-30: no** (D-P17p). Three difficulty choices? D-P12j says "no difficulty system" | Yes: Story, Captain, Veteran | P17-20 |
| 2 | ✅ **Answered 2026-12-30: Alegreya, with Alegreya Sans for reading** (D-P17m). Which lettering? | Choose from three samples made in the task | P17-14 |
| 3 | May recorded sounds be shipped, with a clear licence for each? Today every sound is made in code | Yes, for effects and music | P17-21 |
| 4 | ✅ **Answered 2026-12-27: teach it** (D-P17k). The timed parry has been a switched-off experiment since M1. Teach it or remove it? | Teach it as the hero's skill move | P17-08 |
| 5 | ✅ **Answered 2026-12-30: keep both** (D-P17o). Until storming a fort works, should an attack offer only *Simulate*? | Yes, as a stopgap, with corrected odds | P17-18 |
| 6 | What should land mainly give: crowns, soldiers or influence? | Soldiers and influence first, modest crowns | P17-27 |
| 7 | May a sandbox campaign end by choice, with an epilogue? | Yes, and you may always play on | P17-30 |
| 8 | Some portrait parts were traced from AI-made pictures. How is that told to players, and are they redrawn? | Say it plainly in the credits now; redraw the base heads later | P17-33 |
| 9 | From which build are saves kept? | From the first build given to outside testers | P17-34 |
| 10 | ✅ **Answered 2026-12-30: later, and nothing is changed from it this time** (D-P17n). May hand play resume for this phase? It has been deferred since 2026-12-01 | Yes. A first hour cannot be accepted by a script | P17-16, P17-36 |
| 12 | Should more of the soldiers you hire be women? Today every regular soldier is a man (D-P8g), and only two troops have women: about 15 in 100 of Hrothmark's and Vessaro's first recruits | Yes: about one in five in every kingdom, in looks and name only, with the same strength and price | P17-42 (its step 4 only) |
| 11 | ✅ **Answered 2026-12-28: not at all** (D-P17l). May the map run faster by itself when nothing is near? D-P12g set Relaxed as the default | The map keeps the speed the player chose | P17-12 |

---

## 3. What "a good first hour" means

Working targets, set by the agent. P17-00 measures today's values first. Two tries at a number, then keep the better and write down the rest (the standing rule).

| Measure | Target |
|---|---|
| Taps from the main menu to the village, using the recommended start | 3 or fewer |
| Taps to skip the opening, from anywhere in it | 2 or fewer |
| Words in one speech or card | 25 or fewer; at most three speeches in a row without a choice |
| Cards on screen at once | 1 |
| A card covering what it names, the hero, a foe, the goal or a control in use | Never, in six kingdoms at 1280×720 and 812×375 |
| A card naming a control that is not on screen | Never |
| The goal visible when the map opens | Always, clear of every panel |
| Contact time in the first fight | 30 to 60 seconds |
| Each lesson done by the player, not only shown | Move, strike, block, one order |
| A weak pilot's win in the first fight | At least 95 of 100 |
| A new player knows who is missing, where to go and who rules here | Asked at M11, in their own words |

**Rules for every Part A task.**
- The bots' `plain` start and the three skip levels all reach the same story state (quests, letter, company, origin edge).
- Guide text is written for someone who has never played this genre. No term is used before it is shown.
- Every step works by mouse, keyboard and touch, with Larger text and with reduced effects.
- Text says "click" or "tap" by the input last used, never both.
- A closed page resumes at the same step.

---

## 4. The new first hour, beat by beat

This is the target the tasks build together. Valedorn's people are used here; every kingdom has its own (`story.opening`). The words are drafts.

### Chapter 1 · The Missing Driver (the village and the mill)

| Beat | What happens | What you learn | Moves on when |
|---|---|---|---|
| 1. Arrival | You stand on the village green, not in a menu. Edda walks up to you and speaks | This is a place with people | She reaches you |
| 2. The ask | "You carry a blade. Good. Hob drives our cart, and he never came home." "Robbers have him at the old mill. Tam saw three." "Take Tam and two of ours. I'll pay them. Bring Hob back." | Who, what, where, why you | You answer. *Who rules here?* and *What is this place?* are optional. *I have my own road* skips |
| 3. Meet Tam | He waits by the empty cart, a short walk away, marked | Moving, and talking to someone | You talk to him. He joins, and your company goes from none to one |
| 4. Two more | Two neighbours, each with a face, a weapon and one line | Hiring, and what a soldier costs a week | Both have joined. Skipped for the Farmhand, who brings two |
| 5. The drill | Tam on the green: hit the post, raise your guard against his stick, call the others to you | Strike, block, one order | Each is done once. *I know this* ends it at once |
| 6. The map | It opens with you and the mill both in view, and one line drawn between | Where you are, where to go | You click the mill |
| 7. Look around | On the way Tam points out three things: the lord's town, the border, the other crown's land. One line each, and the map shows each | Who rules here and who is at war | They have been shown, or you tap on |
| 8. The mill | A real yard: a mill, a cart, a fence. One robber outside, then two from the door | What you practised, for real | You win. If you lose, you are back in the village with nothing taken |
| 9. Hob | A scene of its own, before any result window. He gives you the letter, and one piece of robbers' gear to wear | Rewards; wearing gear | You choose to carry the letter |

### Chapter 2 · A Stranger's Wage (your first town)

| Beat | What happens | What you learn |
|---|---|---|
| 10. The road | A friendly patrol passes and says so. A band is seen far off, and the game says whether it is stronger | Reading the map: friend, foe, danger, map speed |
| 11. The letter | The town marks one person first. They know the seal and pay you | Quest people; the charter that both crowns quarrel over |
| 12. Before you ride on | Four things, any order: buy food, wear something better, hire a soldier, take a job. Each has *Show me*, and is ticked when done | The town's four services |

### Chapter 3 · First week (your first job)

| Beat | What happens | What you learn |
|---|---|---|
| 13. A first job | The board always holds one that suits a small company | Contracts: distance, pay, risk |
| 14. Fight or simulate | At the band, the choice is explained once, with the odds in words | Fight, Simulate, pay, retreat |
| 15. Command | In this fight the overview opens once, frozen, and you give one order from it | The tactical view |
| 16. The bill | Wounds, wages and food are each explained the first time they happen | Upkeep |
| 17. What you could become | One page: captain, vassal, lord, ruler. Your rung, the next one, and what it takes | Why you play on |
| 18. Your road | Four ways on, each a mark on the map: the letter's story, work for hire, serve a lord, the tournament | You choose. The guide ends and says so |

**The list.** Chapters 1 to 3 show as a short checklist under the objective on the map, and in the Journal as *First steps*. Done steps are ticked. *Leave the guide* is always there.

---

## 5. Order, and what can run side by side

| Task | Size | Needs | Ready? |
|---|---|---|---|
| P17-00 Measure the first hour | S–M | none | ✅ 9.10.3 |
| P17-01 Broken words and wrong facts | M | none | ✅ 9.17.2 |
| P17-02 A guide that never gets in the way | M | P17-00 | ✅ 9.11.0 |
| P17-03 The goal always in view | S–M | P17-00 | ✅ 9.12.0 |
| P17-04 Three ways into the game | M | P17-02 | ✅ 9.13.0 |
| P17-05 A village to begin in | M–L | P17-00 | ✅ 9.14.0 |
| P17-06 The Missing Driver, told clearly | L | P17-02 to P17-05 | ✅ 9.15.0 |
| P17-07 Small fights that last | M | P17-00 | ✅ 9.16.0 (the parry moved to P17-08) |
| P17-08 Learn on the green, then fight | L | P17-02, P17-05, P17-06, P17-07 | ✅ 9.17.0 (the owner plays it before chapter 2) |
| P17-09 The first day in town | L | P17-06, P17-13 | ✅ 9.20.0 |
| P17-10 The first week | L | P17-08, P17-09, P17-12 | ✅ 9.21.0 |
| P17-11 Hints after the guide | S–M | P17-02, P17-10 | ✅ 9.22.0 |
| P17-12 Safe waiting, plain risks | M | none | ✅ 9.18.0 |
| P17-13 Recruits and quest people, easy to judge | S–M | none | ✅ 9.19.0 |
| P17-14 Readable letters | S–M | none | ✅ 9.24.0 |
| P17-15 One bar, and the right controls | M | none | ✅ 9.23.0 |
| P17-16 First-hour acceptance (**M11**) | M | P17-00 to P17-15 | Measured half done (9.24.2); **M11 open**, the play is in PENDING-CHECKS |
| P17-17 Six kingdoms, six openings | L | P17-16 | ✅ 9.35.0 |
| P17-18 Storming a fort | L | none | ✅ 9.25.0 |
| P17-19 Honest odds | M–L | P17-07, P17-18 | ✅ 9.26.0 |
| P17-20 Difficulty | M | P17-19 | Not built (D-P17p) |
| P17-21 Sound | L | none | After question 3 |
| P17-22 The desktop layout | L | P17-14, P17-15 | ✅ 9.32.0 |
| P17-23 The phone's whole screen | M | P17-15 | ✅ 9.33.0 |
| P17-24 Keys, colours and holding | M | P17-15 | ✅ 9.30.0 |
| P17-25 Gamepad | M–L | P17-24 | Specified |
| P17-26 Visual polish | M | P17-05 | ✅ 9.31.0 |
| P17-27 Land worth owning | M | none | After question 6 |
| P17-28 Realm screens you can read | L | P17-22 | ✅ 9.34.0 |
| P17-29 A real ending | M–L | none | ✅ 9.29.0 |
| P17-30 Ambitions and epilogues | L | P17-29 | After question 7 |
| P17-31 Lighter portraits | M | none | ✅ 9.27.0 |
| P17-32 Offline play and a clean release | S–M | none | ✅ 9.28.0 |
| P17-33 Credits and art records | S–M | none | Facts ready; the rest after question 8 |
| P17-34 Saves and feedback for testers | M | P17-32 | After question 9 |
| P17-35 Other browsers and devices | M | P17-16 | Specified; devices need the owner |
| P17-36 Watched plays | M | P17-16 | Question 10 |
| P17-37 Tap to walk in the drill | S–M | none | ✅ 9.36.0 |
| P17-38 Text that is never selected | S | none | ✅ 9.36.0 |
| P17-39 A colour picker that stays open | S–M | none | ✅ 9.36.0 |
| P17-40 Women's faces | L | none | ✅ 9.37.0 |
| P17-41 A man or a woman | M | P17-40 | Built on its branch; the owner's look at it is open |
| P17-42 Women in the world | M | P17-40, P17-41 | Specified; step 4 after question 12 |
| P17-T Acceptance (**M12**) | M–L | all accepted tasks | Owner gate |

**Order for Part A:** 00, then 01, 02, 03, 04, 05, 06, 07, 08, 12, 13, 09, 10, 11, 14, 15, then 16. The owner sees the opening twice before M11: after P17-06 (is the story clear?) and after P17-08 (does the fight teach?).

**After M11** the parts are independent. The suggested order is B, then E's P17-31 to P17-34, then C, then D, with P17-17 whenever the pattern of the opening is settled.

**The first tester's points** (2027-01-01) come before the rest of the open tasks: P17-37, P17-38 and P17-39 first, since they stop a new player at once; then P17-40, P17-41 and P17-42 in that order.

**Side by side (D-AG1).** Most tasks touch `js/ui.js` and `style.css`, so **only one interface task is open at a time**. Pairs that keep apart:

| Safe together | Why |
|---|---|
| P17-05 with P17-07 | Town data and `js/town.js` against `js/combat.js` |
| P17-03 with P17-07 | `js/mapview.js` and `js/render.js` against `js/combat.js` |
| P17-18 with P17-14 or P17-15 | `js/assault.js`, `js/arena.js`, `js/combat.js` against styles and navigation |
| P17-21 with any task but P17-18 and P17-07 | `js/audio.js`, and small calls in combat |
| P17-40 with P17-37, P17-38 or P17-39 | `js/art/portrait/` and `art/vectors/` against `js/drill.js`, `js/input.js`, `js/ui.js` and `style.css` |
| P17-31 or P17-32 with any Part A task | Portrait data and loading; deploy and build files |

**Before starting any of them** run `npm run agents`, and check the live branches' files.

**Checks.** Each task runs `npm test`, `npm run lint` and its own browser specs on desktop and phone. A change to shared screens runs the full browser suite. `gate-d-campaigns` (about 41 minutes) and `battle-parity` (26 to 45 minutes) need the owner's yes each time: ask, or add them to [PENDING-CHECKS.md](PENDING-CHECKS.md).

---

## 6. Part A — The first hour

### P17-00 · Measure the first hour (S–M) — ✅ Done in 9.10.3

**Problem.** The review timed two starts by hand. To know that the first hour got better, every kingdom has to be measured the same way before and after.

**Outcome.** One command plays the opening in all six kingdoms on a desktop and a phone screen, and prints what a player would see and do.

**Build.**
1. `scripts/first-hour.js`, driven by real input through Playwright, as `tests/browser/opening-play.spec.js` does. Six kingdoms × 1280×720 and 812×375, the Farmhand and the Traveller. Seeded, on Claude's or Codex's own port.
2. For each beat record: the screen; the visible words and their count; the rectangle of the card, the thing it names, the goal, the hero and the nearest foe; every overlap; whether the named control exists and can be pressed.
3. For the fight record: seconds of walking and of contact, blows given, landed, blocked and taken, orders given, and whether each prompt came before or after its moment.
4. Count taps from the menu to the village, to the map, to the fight and to the town.
5. Print one table. Keep screenshots in an ignored folder, never in the repository.

**Save.** None.

**Tests and acceptance.** The script repeats its own result with the same seed. Its overlap list for 9.10.2 matches the review: the target covered in all six phone starts and two of six desktop ones. The "before" column of [PHASE-17-VALIDATION.md](PHASE-17-VALIDATION.md) is filled.

**Out.** Any change to the game.

**Brief.** Start from `scripts/opening-baseline.js`, `tests/browser/helpers.js` and `opening-play.spec.js`. Under 10 minutes for the whole run; if longer, split by kingdom. Run `npm test` and lint.

**Done (9.10.3).** `node scripts/first-hour.js` plays 24 starts from the main menu to the letter's town and prints the table, the overlaps and the summary, in one to two minutes. All 24 arrive.
- **How it repeats.** The page's clock is held and moved on by the script, 16 ms a frame. The fight's dice are seeded, and drawing has its own. Sound is off, because it keeps the sound card's time.
- **Options.** `--realms`, `--origins`, `--screens`, `--seed`, `--jobs`, `--no-shots`, `--json`. Everything goes to `test-results/first-hour` (ignored by git).
- **Against the review.** Desktop is the same: the goal is covered in Vessaro and Saltreach. On the phone it is covered in 3 of 6 as the map opens, and in 6 of 6 once the next card, *Points to spend*, has come. The review said 6 of 6 with the first card. Its targets were the letter's towns; the script reads the hideout the card names.
- **For P17-02.** The card covers what it names in the village, in *More in town*, at the volunteers and before the fight, in 6 of 6 on both screens. On the phone the battle's prompts cover the hero and a foe for 4 to 6 s, which is the whole fight.
- **For P17-07.** Contact is 2.4 to 6.1 s. The learner blocked a blow in 1 fight of 24.

---

### P17-01 · Broken words and wrong facts (M) — ✅ Done in 9.17.2

**Problem.** Small errors tell a new player that the game is unfinished (PT-06 and the review's §7).

**Outcome.** None of them is left, and a test stops them coming back.

**Build.** Each row is one fix.

| The player sees | Where | Do this |
|---|---|---|
| "null" on Party → Soldiers | `js/ui.js` `officersBlock` returns null into `replaceChildren` | Leave the block out when there is nothing to show. Look for the same pattern in every `replaceChildren` and `append` |
| "7 Clansmans" | `js/autoresolve.js` 283 and 292 | Use the one `plural()` (`js/ui.js` 3172); move it where both can reach it |
| "1 soldiers"; "4 men" on a phone and "4 soldiers" on desktop | `js/render.js` 620–621 | One word, soldiers, with its singular |
| "1 battles", "1 victories", "1 kills", "about 1 days" | Soldier card; `js/party.js` `offerWords` and the lines near it | Singular |
| "Tove of", "Rosa of", "Wenna of", "Serena of" | `js/ui.js` 3875 cuts at " the " | Give these people a `short` name in `data/town_hubs.js` (307, 408, 616, 836), and cut only a title that ends the name |
| "In the lists." for the mill | `js/fields.js` 797 names the field `tourney_lists` | Say it only in a tournament. For the rescue use its own place, "At the old mill." (P17-08 gives it its own ground) |
| "· the story decides it" on a fort; "Contract target 4" | Fort line; contract band | "Its lord will not talk until the war is settled"; "The band you were hired to find: 4" |
| "Return to the March" after the ending; "Beyond the March" on any far land | `js/ui.js` 111; `data/help.js` 395 | "Back to the road"; "A new land". The March stays as the name of the region in lore and help. **The manifest's and the credits' title lines stay as they are (D-P17a)** |
| "(test release) · AUTO-SAVES IN THIS BROWSER" always on screen | `index.html` footer | Move it to Settings and the save screen |
| Edda, Old Brynja and Thora tagged "Traveller" | `js/story.js` 1004, the default tag | "Village elder", "Carter" and so on, from `story.opening`; the default becomes no tag |
| Old Brynja and Goodwife Edda with young, masculine faces | `js/ui.js` `talkAppearance`; the opening people have no look | Give all 18 opening people a gender, an age and a face that fits, from existing parts |
| "I'll see to it" and "Goodbye" side by side, doing the same | `js/ui.js` 672 | No added *Goodbye* when the conversation already has a way out |
| A band you hunt "blocks the way" and takes a toll | `js/parties.js` 794; `data/world_parties.js` 98 | A contract's band knows why you came: its own line, no toll |
| 14 enemies on one screen, "how many and how armed, unknown" on the next | `js/ui.js` 3135 against the encounter | Both read the same knowledge |
| "Captured" after a lost archery contest | `js/tips.js` 81 | Only after a real capture |
| The returned horse and a companion's line behind the Victory window | `scene` and remarks after a battle | Show them in the result, or after it closes |

**Save.** None.

**Tests and acceptance.**
- A new `tests/browser/words.spec.js` opens every main screen, with one soldier and with many, on day 1 and on a later saved day. It fails on `null`, `undefined`, `NaN`, `[object`, a "1" before a plural, and a name ending in " of".
- A Node test runs every troop's name through `plural()`.
- A search test: no "Return to the March".

**Out.** Rewriting the quest (P17-06). The game's name (D-P17a).

**Brief.** One commit for words, one for the 18 faces (art). `tests/story.test.js`, `tests/tips.test.js`, `settlement`, `layout` and `opening` specs. The farmhand's purse speech is P17-06's.

**Done (9.17.2).** Every row of the table is fixed, and tests read for such mistakes.
- One `CL.plural()` and `CL.count()` (`js/core.js`) serve every screen. The troop test found one more: "Outlaw Huntresss".
- The "null" was also on the Detachments screen. `js/ui.js` was the only file with the pattern.
- What is said while a fight is settled is held (`CL.game.held`) and shown once its result is closed, after that screen's own message.
- A band you were hired to find takes no toll. If you are far stronger, it can still be scared off, as before.
- The encounter reads `CL.prep.known()`, as Prepare does: "They number about 20", or that you cannot tell.
- An answer that only ends the talk replaces *Goodbye*. Where the only answer takes a task, *Goodbye* stays.
- The mill already had its own words (P17-08). A yard with no name now falls back to open grass, not the tournament's lists.
- The 18 looks are data (`story.opening`, `look`), from parts the kit had. The witness keeps their face as a soldier; the simpler original figures in battle still wear their troop's look.
- Tests: `tests/words.test.js`, `tests/opening-faces.test.js`, `tests/browser/words.spec.js`.

---

### P17-02 · A guide that never gets in the way (M) — ✅ Done in 9.11.0

**Problem.** The guide card has one fixed place on each screen (`style.css` 259–266). It covers *Recruit soldiers*, *Fight*, the goal on the map, and the fighters (PT-01, PT-04). It names Balanced, Simulate and Custom on a screen that has none of them. In battle only the first prompt pauses.

**Outcome.** The guide points at things and never hides them. It asks for one thing at a time, waits until it is done, and always has a way out.

**Build.**
1. **Two shapes.** A *card* for quiet screens, and a one-line *prompt* at the top of the field for battle. A battle never shows a card.
2. **Placement.** Give the card the rectangles to keep clear: what it points at, the goal, the hero, the controls in use. Try beside, above and below the target, then the free corners. If nothing fits, it becomes the one-line prompt. Draw a short pointer from the card to its target.
3. **One at a time.** A queue: the guide first, then hints. A hint that has waited too long is dropped, not shown late.
4. **It waits.** A step has `doneWhen`, a real event: a blow landed, a blow blocked, an order given, food bought. The step stays until then. After a while it adds one line of help. *Not now* passes it.
5. **It never lies.** A step names its control by id. If that control is not on screen and pressable, the step is not shown. A test proves it for each step.
6. **Pausing.** The first time a battle prompt appears, the fight slows almost to a stop until the player acts or taps on (the P17-08 drill makes this rare). Hint cards that open during fights today (`whiff`, `shieldPressure`, `riders`, `switch`, `draw`, `reserves`) become prompts, or wait for the result screen.
7. **The checklist.** A small list under the objective on the map and in towns: this chapter's steps, ticked as they are done, folding to one line. The same list is in the Journal as *First steps*.
8. **Click or tap** by the last input used.

**Save.** `c.story.guide = { level, done }`, defaulted by `sanitize`. Seen hints stay on the device, as now.

**Edges.** Larger text; a card open when the window is resized; the pane folded behind the dock; two steps finishing together; a step whose control disappears (the last volunteer is hired elsewhere); a reload in the middle.

**Tests and acceptance.**
- P17-00's script finds no overlap in any kingdom at either size, also at Larger text.
- Node: queue order, `doneWhen`, dropped hints, resume after a reload.
- Browser: each guide step shown on its real screen, with its control pressable. `controls`, `dock`, `opening`, `opening-play` and `startup` specs, then the full browser suite.

**Out.** New lessons and new words (P17-06 to P17-10).

**Brief.** `js/tips.js`, `CL.ui.showTip`, `hideTip`, `pointGuide`, `guideTarget`, the `#tipCard` styles, `js/journal.js` `glance`, and `js/render.js` for the marks. Extend the stage fields described at the head of `js/story.js`; do not make a second guide system. `tests/guide.test.js`, `tests/tips.test.js`.

**Done (9.11.0).** No card covers its target, the goal, the company, a control or a living fighter, in any kingdom, on either screen, also at Larger text.
- **Placement.** `placeTip` in `js/ui.js` collects what must stay clear and tries places near the target, in four widths, then as one line. `keepTipClear` looks again five times a second and moves the card only when something has come under it. If nothing fits, the card waits unseen.
- **What is shown.** `CL.ui.canPoint` asks if the guide's point can be pressed now; `needs` in `data/help.js` does the same for hints.
- **Waiting.** Leaving a screen puts a card away (`putAway`); only *Not now* passes it (`dismiss`). After 20 s it adds a line of help. A hint about a passing moment is dropped after 8 s.
- **The slow moment** is `CL.tips.pace`: 8% of normal speed, until the player acts or passes the prompt. The agent's addition: never more than 6 real seconds, so a fight cannot seem stuck.
- **First steps.** A stage's `step` line gives its row. It starts folded on every screen.
- **For P17-03.** On the phone the goal is under a panel in Hrothmark and Vessaro, and in Saltreach at Larger text, so no card points at it there. At Larger text the letter's town is off the screen in Hrothmark.
- **For P17-04.** `story.guide.level` is saved and defaults to `full`; nothing reads it yet.

---

### P17-03 · The goal always in view (S–M) — ✅ Done in 9.12.0

**Problem.** The map centres on the company as if the whole 960×540 canvas were free. The status text, the dock and the zoom buttons cover its edges. At 812×375, Hrothgard's goal is under the text, Vessara's is under the dock, and Calder's is five pixels above it, so a tap opened *Company* (PT-03). *Centre* does not help.

**Outcome.** When there is a goal, the map opens with you and the goal both visible and clear of every panel.

**Build.**
1. **The free area.** Measure the panels that are really on screen and give `js/mapview.js` the free rectangle. `centre`, `follow` and `edgeMarker` use it, so arrows for far places never hide under a panel either.
2. **Framing.** `frame(points)` picks a centre and a zoom that show the company and the goal with room around both. Use it when the map opens with a new goal, when a quest step moves the goal, and on a second press of *Centre*.
3. **The player's zoom is theirs.** Framing never saves `mapZoom`. Any pan or pinch ends it.
4. If the goal is too far to frame at a readable zoom, keep the company in view and show the arrow with the place's name and distance.
5. **The goal looks like a goal.** One clear mark, one size at every zoom, drawn above labels. A thin line shows the way on hover or first tap.
6. A tap within a finger's width of the goal goes to the goal, and never through to a panel.
7. **P16-06 to P16-09 kept:** `openingView` and `atOpening` must predict the same framing, so the loading screen prepares the right tiles.

**Save.** None.

**Tests and acceptance.** Six kingdoms × 1280×720, 812×375 and 667×375, at normal and Larger text: company and goal inside the free area, at least 24 pixels from every panel. `world-map` and `map-camera` specs. Exact map traces of Phase 16 still pass. Phone suite Quick: map scenes no slower.

**Out.** The dock itself (P17-15). Map art.

**Brief.** `js/mapview.js`, `drawEdgeMarkers` in `js/render.js`, `Centre` in `js/input.js`. Ready beside P17-07.

**Done (9.12.0).** In every kingdom, on both screens and at both text sizes, the map opens with the company and the first goal clear of every panel by 24 CSS px.
- **The panels.** `CL.ui.mapPanels` measures the four panels as the open map will have them, from any screen, so the loading screen foretells the same view. `free` in `js/mapview.js` is the largest rectangle none of them touches.
- **Framing.** `place` tests each point against the panels themselves, not only the free rectangle. It takes your own zoom if the pair fits near the middle, else the nearest zoom from 0.55× to 7× that does. That zoom is `lent`: `remember` never keeps it.
- **When.** A goal new to this visit may change the zoom. A goal the map has already opened on keeps your zoom, and so does one in a game just loaded, if you have a zoom of your own.
- **Centre.** The first press is you at your zoom. The next is you and the goal, and so on in turn. If you are on yourself already, the first press shows both.
- **At the map's edge** the view stops, so the company could sit under a panel. The camera then stands beside it, or borrows a zoom when you press Centre.
- **Too far.** The arrow gives the name and the ride ("Hrothgard, about 5.5 hours").
- **The way there** shows with the mouse over the goal. On a phone the tap starts the ride, and its line was there already.

---

### P17-04 · Three ways into the game (M) — ✅ Done in 9.13.0

**Problem.** Creation is one long page with nothing recommended. The skip is hidden from first-time players (D-P13i), and once the opening has begun it cannot be left.

**Outcome.** A newcomer is in the village after three taps with a good start. A veteran is on the road just as fast. Nobody is trapped.

**Build.**
1. **Quick start.** The first screen offers *Start with a recommended captain* and *Make my own*. The recommended kingdom and origin are chosen by measurement (`scripts/early-game.js`: fewest early defeats, shortest first ride), not by taste.
2. **Make my own** in four short steps with *Back* and *Next*: kingdom and origin; name and look; strengths; how to begin. The live portrait stays visible. *Begin* appears on the last step. Everything has a sensible value already.
3. **Plain meanings.** Each origin already has its story and its `edge` (`data/origins.js`). Put the edge first, in plain words, and say how hard its first days are. Each kingdom says in one line how it fights.
4. **How to begin**, one of three:

| Choice | Words | What it does |
|---|---|---|
| Show me how to play | "A rescue that teaches as you go. You can leave the guide at any time." | All of §4. The default on a new device |
| Just the story | "The same rescue, without the lessons." | The quest and its marks; no drill, cards or checklist. The default once this device has finished the opening |
| Skip the opening | "Begin after the rescue, with the letter and three soldiers." | Today's `skip` and `skipKeeps` |

5. **Leaving in the middle.** *Leave the guide* (keep playing the quest) and *Skip the opening* are on the checklist, in the Journal, in the giver's conversation, and where the village holds you. Skipping asks once and says what you keep.
6. **The same end from every point.** Skipping gives what is still missing and never twice:

| Skipped at | You have | It adds |
|---|---|---|
| Creation, or before the ask | Nothing yet | Witness, two soldiers, letter, origin edge, 3 renown, 30 XP, q1 |
| While gathering | One to three soldiers | The missing ones, then as above |
| On the road, or after a loss | Three soldiers | Letter, edge, renown, XP, q1 |
| After the fight | Most of it | The letter if not taken, then q1 |

It is not offered in the middle of a fight.

**Save.** `c.story.guide.level`. Each grant is guarded by a flag, as in D-P13g.

**Edges.** Two taps on *Skip*; a reload between grants; a company already full; a wounded witness; the page closed on creation.

**Tests and acceptance.** Node: skip at every stage for five origins × six kingdoms reaches one state, and a second skip changes nothing. Browser: three taps to the village; two taps to skip; *Back* keeps choices; each step fits 812×375 at Larger text without long scrolling. `tests/origins.test.js`, `tests/opening-validation.test.js`, `opening`, `startup` and `layout` specs; the full browser suite.

**Out.** New origins or looks. Difficulty.

**Brief.** `#create` in `index.html`, `js/ui.js` around 2330 and 2706, `opening` and `skipQuest` in `js/story.js`, `q0.skip` and `skipKeeps` in `data/quests.js`, `openingDone` in `js/tips.js`. Rewrite D-P13i's tests, and say so in the change note.

**Done (9.13.0).** A newcomer is in the village after two taps; anyone can leave the guide or skip the opening at any point outside a fight, and always ends in the same place.
- **The creator** (`js/ui.js`): a first screen, then four steps; `creatorGo` moves, `setCreator` sets it for tests and scripts. *How to begin* is on the first screen too, so a veteran skips as fast.
- **The recommended captain** is `origin_rules.recommended` in `data/origins.js`, a Farmhand of Valedorn, by `scripts/early-game.js --rescued`. `gain` and `days` are each origin's plain words, `fights` each kingdom's.
- **The look step** shows face, skin, hair and cloak; the rest is under *More of your look*.
- **The five starting points** follow the origin's suggestion until the player moves one.
- **Skipping** is `CL.story.skipOpening`: `skipKeeps` gives what is missing, then the quest's rewards, the letter and q1. The bots' `plain` start is as it was.
- **Leaving the guide** sets `story.guide.level` to `story`: no cards, no list, no drill. The marks, the village's hold and the harmless first loss stay. A skip sets it to `off`.
- **The opening's window** (`openOpening`) is the one question before a skip. It opens from the *First steps* line, the Journal and the giver's conversation; a ride waits behind it. It takes the place of P17-02's folding list.

---

### P17-05 · A village to begin in (M–L) — ✅ Done in 9.14.0

**Problem.** The game begins in a menu. Villages cannot be walked: `data/town_hubs.js` has the eight capitals and free cities only. So the player's first step, first talk and first swing all happen in a fight or a panel. On the map a village is four small houses in an empty space.

**Outcome.** You begin on a small green with people on it. It is a safe place to learn to move, and a picture of home.

**Build.**
1. **One village plan, six dresses.** A hub smaller than a town, about one and a half screens: a green with a well, four to six houses, a cart, a fence, a gate. Each culture's own houses, roofs and trees from the art kit. Marked `entry: 'streets'` while the opening runs.
2. **Three spots the quest needs:** where the giver meets you, where the witness waits, and an open patch for the drill (P17-08).
3. **People:** the giver, the witness, two volunteers and three or four neighbours with one line each about the place, the lord or the road. A child and a dog or hens if the kit has them.
4. **The gate** leads to the map. While the quest holds you, the gate says why, in the giver's words, and offers the skip.
5. **The menu stays.** *Village menu* is always one tap away, with every service, so nothing depends on walking.
6. After the opening, start villages can still be walked. Other villages stay as they are.
7. **First-step help:** arrow keys, WASD, a click or a tap to walk; the stick appears only after a touch (P17-15).

**Save.** None (the town state is transient).

**Edges.** Reduced effects; the smallest phone; a village raided or taken later (its menu's rules win); weather and night.

**Tests and acceptance.** Every spot can be reached in all six, checked by a path test. Every person can be tapped at 812×375. `tests/town*.test.js` where they apply, `settlement` and `opening` specs, the assets test. `phone-suite` town scene no slower. Screenshots of all six for the owner.

**Out.** Walking every village. Interiors. New art outside the kit.

**Brief.** `js/town.js`, `data/town_hubs.js` (its comment at the top explains hubs), `js/art/town.js`, `js/art/kit.js`. Rules and layout in one commit, dressing in another. Safe beside P17-07.

**Done (9.14.0).** A new game begins on a green in all six kingdoms, with the menu one tap away.
- **One plan** (`GREEN` and `green()` at the end of `data/town_hubs.js`): `village: true`, `entry: 'opening'`, `begin`, `places` (giver, witness, drill) and `volunteers`. The six differ in walls, roofs, trees, ground, landmark, names and lines. The file's top comment explains the fields.
- **One screen, not one and a half.** A town has no moving camera, and a longer green would need one.
- **While the opening runs** the village opens on the green (`js/town.js`); afterwards on its menu, with *Walk the green*. A raided village has only its menu until it recovers.
- **The guide** points at people and the gate on the green through `CL.town.pointAt`. The giver's card says how to walk.
- **The volunteers** are men (D-P8g) and keep their names in the company.
- **The gate** opens the opening's window with the giver's words first.
- **For P17-06:** the witness has one line here and the giver waits where she stands. **For P17-08:** the drill patch is `places.drill`, kept clear.
- **Also put right:** the map was framed before its own panel had its words and width (`readyMapHud`), so it could jump a frame after opening.

---

### P17-06 · The Missing Driver, told clearly (L) — ✅ Done in 9.15.0 (the owner, 2026-12-28: "It's good.")

**Problem.** The first quest is good but not intuitive. Who is missing, why you, and where to go arrive in one speech. The steps are cards. Some lines are wrong for some origins. And nothing introduces the world. All six kingdoms share it word for word but for names (PT-14); P17-17 changes that later.

**Outcome.** Chapter 1 of §4, beats 1 to 4, 6, 7 and 9. A new player can say who is missing, where he is and who rules here.

**Build.**
1. **The giver comes to you.** The first scene opens by itself. Three short lines, then your answer. Follow the words limit in §3.
2. **Optional questions** give the world in single lines: *Who rules here?*, *What is this place?*, *Why me?* Asking them is never needed.
3. **Meet the witness** by the empty cart. He joins in front of you, and the company count changes on screen.
4. **Two volunteers**, each with a face, a weapon, one line about themselves and their weekly wage. The giver pays their fee, and the screen says so.
5. **The Farmhand.** Two of your neighbours already stand beside you. The giver thanks them by name; no purse, no hiring. Each other origin gets one line that fits (`data/origins.js` `situation`). No line may contradict what the company holds.
6. **The map and the ride.** The map opens framed (P17-03). On the road the witness says three lines, and the camera shows each thing for a moment: the town and its lord, the border, the other crown. A tap goes on. Not shown for *Just the story*.
7. **One line for the wrong way** (today's `route`), then you are free to wander.
8. **The driver's scene** comes before the result window, with a clear painted moment: he stands up, thanks you, and gives the letter. He says why it matters in one line: "Both crowns would kill for this seal."
9. **A gift to wear.** One piece of the robbers' gear that this hero can use, with *Put it on*. It replaces part of today's loot, not adds to it.
10. **The checklist** (P17-02) with seven steps. Each has a place to look when you are lost: tapping it shows where.

**Save.** As today, plus the chapter's done steps in `c.story.guide.done`.

**Edges.** Losing the fight; a volunteer refused; a reload at any step; the witness wounded; night; a player who leaves the conversation at once; the plain start for bots.

**Tests and acceptance.**
- Node: 30 starts (six kingdoms × five origins) reach the letter by the three choices of P17-04 with the same state, and no line contradicts the company.
- A reading test: no guide speech over 25 words.
- Browser: `opening-play.spec.js` rewritten to play it by real input, desktop and phone, with a reload at each step.
- P17-00's script again: no overlaps, taps and words within §3.
- `gate-d-campaigns` reaches this code: ask the owner, or add it to PENDING-CHECKS.
- **The owner reads or plays it here**, before P17-08 builds on it.

**Out.** The drill and the fight (P17-08). Different stories by kingdom (P17-17).

**Brief.** `data/quests.js` q0, `data/dialogue.js` `opening_giver` and `opening_driver`, `data/factions.js` `story.opening`, `js/story.js`, `js/journal.js`. Write all six kingdoms' words in one pass, then read them aloud once. Commit the words apart from the code.

**Done (9.15.0); the owner, 2026-12-28: "It's good."** Beats 1 to 4, 6, 7 and 9 of §4, in all six kingdoms.
- **The words** are in `data/dialogue.js` (`opening_giver`, the new `opening_witness`, `opening_driver`) and, by kingdom, in `story.opening.words` of `data/factions.js`, used as `{opening:key}`. All six are at most 25 words a speech. `tests/missing-driver.test.js` reads every line of the 30 starts.
- **The robbers are two**, not the three of §4's draft: there are two in the fight.
- **The quest** has a stage more, `q0_witness`. A stage can now have `comes` (who walks up to you), `steps` (the first steps, each with where it is), and `look` (what is pointed out on the ride). The top of `js/story.js` explains them.
- **The giver** walks over by themselves (`comeOver` in `js/town.js`). Put off, they go back to their spot. Your company walks beside you on the green.
- **The ride** stops once, about a fifth of the way, for the three places (`lookAround` in `js/tips.js`, `show` in `js/mapview.js`).
- **The driver's scene** comes before the result. Its picture is `js/art/moment.js`: bound, standing, the letter. A dialogue node names it with `moment`.
- **The gift** is the armour piece of this fight's loot, for an empty place on the hero, so the loot is no larger.
- **No list or places for *Just the story*,** but the giver still comes, and the driver's scene is the same.
- **For P17-08:** the drill's step can go in as another entry of a stage's `steps`; the witness is already beside you on the green.

---

### P17-07 · Small fights that last (M) — ✅ Done in 9.16.0, without the parry (now in P17-08)

**Problem.** A seven against four fight was a 12-second walk and about five seconds of contact (PT-10). The first fight of all is as short (PT-02). Every player's first ten fights are this size. Large battles are already good.

**Outcome.** A fight of about five a side has 30 to 60 seconds of contact and two or three real decisions, and Simulate still tells the truth.

**Build.**
1. **Measure** contact time, walk time and the hero's part at 3v3, 5v5, 8v8 and 12v12 (`scripts/parity.js`, `duel-lab.js`).
2. **Start closer** in small fights, so the walk is about four seconds.
3. **A slower clash.** Try, one at a time: a short standoff as lines meet; fewer men striking one target at once; foes who step back when hurt; a leader who calls them in. Prefer behaviour to more health.
4. **The hero matters but does not decide alone.** Clear wind-ups on enemy blows, so blocking is a choice.
5. **The parry (question 4).** Moved to P17-08: the owner chose to teach it (D-P17k).
6. **Keep big battles as they are.** Changes fade out by about 20 a side.

**Save.** None.

**Edges.** Lone hero; archers only; riders; the Small field; a duel or a tournament bout (unchanged); reinforcements arriving.

**Tests and acceptance.** Contact 30–60 s at 5v5 over 40 seeds. Fought and simulated results within the B-01 aim: fought 5 to 15 points better. Large-battle results unchanged in the seeded trace of Phase 16. `tests/encounter.test.js`, `battle` and `prep` specs. `battle-parity` is long: ask first.

**Out.** New weapons, troops or orders. Odds for big battles (P17-19).

**Brief.** `js/combat.js` (`begin`, `enemyTarget`, `ai`), `js/groups.js`, `js/tuning.js` for the numbers, so each can be tried from Debug. Two tries a number.

**Done (9.16.0), except the parry (step 5), which is now P17-08's.** A fight of five a side has about 31 seconds of contact, from 10; the walk is 3.5 seconds, from 9.
- **`js/clash.js`** holds all of it, and its top comment explains it: a closer start, a breath between blows, wary men, turns at one man, the hurt falling back, a leader who calls the rest in, and longer wind-ups at the hero. Both sides breathe, are wary and take turns alike. No health was changed.
- **By size:** all of it up to 10 a side, less above, nothing from 20. Riders-in count. Never in a duel, a contest, a practice battle, an escort's wagon fight or a siege.
- **Story bands have it too,** so the opening's first fight does.
- **In Debug → Tuning, "Small fights":** thirteen numbers and a switch. The switch off gives the old rules frame for frame; the golden battles run with it off and were not recorded again.
- **`scripts/small-fights.js`** measures it, one number at a time with `--set`.
- **For P17-08:** the first fight (two robbers) has 10 to 18 seconds of contact, from 2 to 5. Three robbers in two steps should reach the 30. `Turned aside: strike as they swing` is the new thing to teach, and a shield now has time to come up.
- **For P17-19:** the odds were not touched. Defensive is far under its odds in small fights, as before, though less so.

---

### P17-08 · Learn on the green, then fight (L) — ✅ Done in 9.17.0 (the owner plays it before chapter 2)

**Problem.** The first fight teaches move, strike, block and orders while the enemy is hitting you, and it is over in five seconds (PT-01, PT-02). It takes place in a tournament ring.

**Outcome.** You practise where nobody can hurt you, then use it in a short fight that you win by what you learned. You also know one skill move, the parry, and never need it to win.

**Build.**
1. **The drill**, on the green with the witness. Five small tasks, each waiting for you:

| Task | Done when |
|---|---|
| "Walk to the post" | You stand by it |
| "Hit it. Watch your swing: a miss costs time" | Two blows land |
| "I'll swing slowly. Raise your guard" | One blow is blocked |
| "Now lower it, and raise it just as my blow comes" | One blow is parried. After three misses the witness says "It takes practice" and goes on |
| "Call them to you, then send them in" | *Follow*, then *Charge* are given |

*I know this* ends it at once. No health is lost, no time passes, no skill is gained (D-P17g).

2. **The mill yard.** A field of its own: the mill wall, a cart, a fence, room to move. In each kingdom it is dressed as the hideout named in `story.opening`: the waystation, the hut, the chapel, the boathouse, the saltworks. Use the built pieces of Phase 15.
3. **The fight in two steps.** One robber outside, so you can fight him alone. When he falls or runs, two come from the door, one of them the leader with a shield. Your men wait for your order at the start of this step, and the prompt says so once.
4. **Prompts, not cards**, one line at the top, only for a lesson not yet done. If you did it in the drill, the fight says nothing.
5. **Prepare** is skipped here: one button, *Go in*.
6. **Losing** is as D-P13g: back in the village, nothing taken. The second try offers one robber fewer, or to skip the fight.
7. **The parry** (D-P17k), below. Its rule is built first, in a commit of its own.

**The parry.** Raise Block just before a blow lands: it is turned aside, and the man who struck is open to your answer.

*Today's code is not ready to teach.* Run on 9.16.1:

| Today | So |
|---|---|
| The attacker is not opened, though Settings says so. His swing ends, but his wait for the next one only goes from 0.42 to 0.45 s | There is no reward |
| In a small fight he is "wary" again at once (P17-07), so your answer lands at a fifth of the usual chance. Before the parry, while he was still swinging, it would have landed at the full chance | A parry is worse than a plain hit |
| Tapping Block ten times a second is inside the window half the time | Mashing beats timing |
| An arrow can be parried, and it stops an archer 400 px away | It makes no sense to the eye |
| Settings are stored whole, so any device that ever changed one has the parry stored as off | A new default would not reach those players |

*The rule to build:*
- **Who:** the hero only, with anything that guards (a shield, a two-handed weapon, a spear). Not with a bow in hand. Soldiers and enemies never parry.
- **When:** Block goes up at most 0.15 s before the blow lands. A second try may be 0.2 s: an enemy's wind-up at the hero in a small fight is only about 0.32 s, and a phone adds delay. Pressing too early is still a plain block, so trying costs nothing.
- **Timing, not tapping:** a press counts only if Block was down for 0.4 s before it.
- **The reward:** the attacker is open for 0.8 s (a second try: 1.0 s). He cannot strike, and he is not wary. No extra damage, no health, no XP.
- **Arrows and bolts** are blocked as today, never parried. **A rider's** blow is turned aside, but the horse rides on and the rider is not opened.
- **The cue** is the glint already drawn on a weapon wound up at you. The drill shows it even if the glint is switched off. "Parried! Strike now" is said when it works.
- **Everywhere the hero fights:** big battles, duels and tournaments too. Simulate and its odds are not touched.
- **Setting:** "Timed parry", on by default, without "an experiment". It is stored under a new name, so the old stored "off" is not read.
- **Debug → Tuning, "Parry":** the window, the pause, the opening, and a switch. The golden battles and seeded traces run with the switch off and are not recorded again.
- **Taught once:** in the drill. The fight never asks for it. Help has a short entry for those who skipped.

**Save.** Lessons done, in `c.story.guide.done`.

**Edges.** A bow or a two-handed weapon in hand at the start (nothing that guards: the block and parry tasks are left out); two blows landing together (one press parries one blow, the other is blocked); Block pressed during your own swing; keyboard only; reduced effects; a hero who hangs back (the men do not win it without you in the first ten seconds); the witness falls (he is only wounded).

**Tests and acceptance.**
- A weak pilot (walks in, strikes slowly, never blocks) wins at least 95 of 100, for five origins. One that does the four things loses nobody in most runs.
- Contact 30 to 60 seconds. Each lesson waited for its action in the browser, by mouse, keys and touch.
- The drill leaves the campaign's random streams, day, health and XP untouched.
- **The parry:** a test for each line of its rule in `tests/melee.test.js`. A new pilot that parries wins more duels than one that only holds Block, and at most 10 points more than the `timer` pilot (`scripts/duel-lab.js`; a working target, two tries). A pilot that taps Block gains nothing over one that holds it. With the switch off, the Phase 16 traces are the same.
- The first fight's 95 of 100 above is measured without a single parry.
- `battle`, `opening-play` specs; the six yards pass `CL.arena.check`.
- **The owner plays this one** before chapter 2 is built, and says if the parry can be done on a phone.

**Out.** A general tutorial mode. Archery and riding lessons: towns already have those (`js/training.js`).

**Brief.** `band.tutorial` in `data/quests.js`, `steps` in `js/tips.js`, `g.fightSteps` in `js/combat.js`, `data/battle_maps.js`, `js/fields.js`, and `js/training.js` for a bout that costs nothing. For the parry: `strike` in `js/combat.js`, `chance` in `js/clash.js`, `js/settings.js`, `index.html`, `js/ui.js`, `data/help.js`, `tests/melee.test.js`, `tests/helpers/pilots.js`. The parry's rule in one commit, the drill and the fight in a second, the six yards' art in a third.

**Done (9.17.0); the owner has not played it yet, and does before chapter 2.**
- **`js/drill.js`** holds the drill and the first fight's steps; its top comment explains both. The drill is a battle of its own (`g.drill`) that opens no encounter and writes no result.
- **The drill is offered by the witness** once three are gathered, in the dialogue `opening_drill` (the effect `{ drill: 'start' | 'skip' }`), and stays in the first steps until you leave the village. There are eight first steps now. Not for *Just the story*.
- **The post stands higher on the green** than `places.drill`: there a phone's ORDERS and BLOCK buttons lay over it.
- **The yards** are `yard_<realm>` in `data/battle_maps.js`, named by `story.opening.yard`; the fight's `tutorial.field` is `'@yard'`. They use Phase 15's pieces, so the mill has a stream and a miller's cart but no wheel.
- **The leader** is a robber with a shield, not a new troop (D-P17i).
- **The words** said by the witness ("two of them") are left: two took the driver, the third was at the hideout.
- **The second try** has two robbers and a second button, *Leave it to your men*: the story goes on as after a win, with nothing won in the fight.
- **The parry's numbers** are the first try's: 0.15 s, 0.4 s down before, 0.8 s open. Debug → Tuning, "Parry".
- **Two misses, left open:** a hand that blocks every blow and gives the order has 16 s of contact, not 30; and a perfect parrying hand is 40 points over `timer` against three huscarls, not 10. The weak hand has 29 s in the middle.
- **For P17-09:** the first fight's gift, scene and result are as they were.

---

### P17-09 · The first day in town (L) — ✅ Done in 9.20.0

**Problem.** After the rescue the guide stops. The first town is a page of services with no sign of which matter today.

**Outcome.** Chapter 2 of §4. You deliver the letter, understand why it matters, and leave the town fed, armed and with work.

**Build.**
1. **The road to town.** When the first friendly and the first hostile party come into sight, one line each: who they are, whether they are stronger, and that you may ride around. Map speed is shown here once.
2. **The letter.** The town page puts the letter's person first, with a mark. The scene pays you and explains the charter in three lines, with a small map of the two crowns' lands and the fort they both want.
3. **Before you ride on:** four steps in any order, as a checklist.

| Step | Show me | Ticked when |
|---|---|---|
| Buy food for five days | The market, the food row marked, how long it will last | You hold five days' food |
| Wear something better | The gear screen, with better and worse shown plainly | Anything is equipped here. Already ticked if you wore the robbers' piece |
| Hire a soldier | The recruit page, with what each is good at (P17-13) | One joins from the normal pool. Offered only if your purse can keep them a week |
| Take a job | The board (P17-10 makes the first one suit you) | A contract is taken |

4. *Show me* opens the right page and points. It never does the thing for you.
5. The person who paid you says a short goodbye with the story's next name, so the caravan master is not a surprise.
6. **You may just leave.** Nothing is locked. The list folds and stays in the Journal until chapter 3 ends.
7. The money must work: after the wage, a player who buys food and hires one soldier can still pay the first week.

**Save.** Steps in `c.story.guide.done`.

**Edges.** Arriving at night or with services shut; a town at war or besieged; no recruits today; an empty purse; a second visit; the letter delivered before the list was seen.

**Tests and acceptance.** Browser, desktop and phone, by real input: each step by *Show me* and without it, in any order. Node: ticks come from real events (`trade`, `recruit`, `contract`), money check for five origins in six kingdoms. P17-00's script extended to the town. `settlement`, `text-size` specs, the full browser suite.

**Out.** New services, prices or rewards.

**Brief.** `q1` in `data/quests.js`, `story_elder` `q1_deliver` in `data/dialogue.js`, the town page in `js/ui.js` around 3840–3900, `js/journal.js`.

**Done (9.20.0).**
- **`js/first-day.js`** holds the rules: when the list is on, the five steps, what *Show me* opens and points at, and the road's cards. It is for *Guide and story* only, from the rescue until all four are done or a week after the letter.
- **The road.** The first party that lets you pass and the first enemy in sight get one card each: who, about how many, stronger or weaker, and that you may ride around. The ride waits and goes on. The speed button has its own short card on the first ride, whoever is about; the older 41-word hint stands back for it. The speed itself is never changed (D-P17l).
- **The letter** is three short speeches (25 words at most each): the seal; the charter, with a small drawn map of the two crowns' lands, both towns and the fort; and the caravan master's name and town as the goodbye. The wage is as before.
- **The list** opens once, when that talk ends. After that it is the town page's card and line (*Before you ride on: 2 of 5 done*), and a card in the Journal. The letter is its first line. Nothing is locked; *Leave the guide* is on it.
- **Ticks** come from the acts themselves (buy food, equip, hire, accept). A tick pays nothing.
- **Show me** never does the step. *Wear* points at the cheapest better piece you can pay for with food and a week's wages kept back, or at one already in your pack. *Hire* says how many crowns are missing when the purse cannot keep a man a week. A step with no way to do it here says where instead.
- **Better and worse:** armour in the market and in your pack says *Better than you wear: +1 armor*, *Worse* or *Same*. Weapons keep their own words, as their numbers trade against each other.
- **The money:** five origins in six kingdoms can each buy three days' food, hire the cheapest man and still pay the first week.
- **`scripts/first-hour.js`** now plays the road's cards, the letter and every *Show me*.
- **For P17-10:** the board's first job is not chosen for you yet. In Stonebridge at 0 soldiers it can be a hunt at about 41%.
- Tests: `tests/first-day.test.js`, `tests/browser/first-day.spec.js`.

---

### P17-10 · The first week: a job, a choice and the world (L) — ✅ Done in 9.21.0

**Problem.** Contracts, Simulate, the tactical view, wages, wounds and ranks are explained in help pages or in cards that appear at odd moments. The game's best idea, that a captain can become a king, is never shown early.

**Outcome.** Chapter 3 of §4. After one job, the player has fought, commanded, paid the bill, and knows four ways on.

**Build.**
1. **A first job that suits you.** On your first visit the board holds one hunt within a day's ride that a company of your size should win (about two chances in three or better by the game's own odds). It uses the normal rules and pay. If you take other work, steps 3 and 4 wait for your next fight.
2. **Reading the board.** Once: distance, days, pay, risk.
3. **The choice.** At the band, one card explains the options and says the odds in words: "You should win this, and may lose one or two." *Simulate* is explained as "let your captain-at-arms handle it".
4. **Command.** In this fight, after the lines meet, a prompt offers the overview (Tab, M or the button). The battle freezes there, as it does today. You give one order and return. This lesson can be passed.
5. **The bill.** The first wound, the first wages and the first low food each get one short card when they happen, with where to see it.
6. **What you could become.** A page in the Journal: captain, vassal, lord, ruler. It shows your rung, what the next one takes in real numbers, and *Show me where*. It uses `CL.tips.stage` and the real rules, so it is never wrong.
7. **See it happen.** A messenger's line, when it is true: a lord nearby was given a village, or lost one. The world goes on without you.
8. **Your road.** Four marks on the map: the letter's story, more work, a lord who hires, the next tournament. Choosing is only a mark; it closes nothing.
9. **The end of the guide** says so in one line, and where help is.

**Save.** Steps in `c.story.guide.done`; the chosen mark.

**Edges.** The job's deadline passes; the band is beaten by someone else; the player ignores it all and rides away (the guide folds after a week); joining a lord before the first job.

**Tests and acceptance.** Browser: the whole of chapter 3 by real input. Node: the first job exists in every kingdom for 40 seeds, with odds in the band; the four marks always exist; ranks' numbers match the rules. `tests/q1.test.js`, contract and journal tests, `world-map` and `battle` specs. Contracts change, so run `scripts/contract-lab.js`; `campaign-bots` is a slow file: run it alone.

**Out.** New ranks, contracts or story.

**Brief.** `js/contracts.js` `offersAt`, `makeOffer`; `js/ui.js` encounter (about 1490) and prepare screens; `js/journal.js`; `js/tips.js`. The economy may not move outside the noise of `scripts/economy-report.js`.

**Done (9.21.0).**
- **`js/first-week.js`** holds the rules: the first job, the cards, the ranks, the four roads and the list. It is for *Guide and story* only, from the rescue until a road is chosen, or a week after the letter (two once a job is paid). *What you could become* and *Your road* stay in the Journal for everyone.
- **The first job.** Until one job is paid, each board's hunt is made to suit: within a day's ride and at 67% or better by the game's own odds. It is only made nearer or smaller, with its normal pay worked out again, and draws nothing from the dice. Its card says *This one suits a company of your size*. A job that runs out, or whose band someone else beats, leaves the first job still to come.
- **The cards**, each once, 25 words at most: the board, the choice before the first fight, the first wound, wages and low food, and the messenger. The messenger only repeats a real line of the news: land that changed hands near you in the last three days.
- **The choice** names the button as it is on the screen: *Auto-resolve: your captain-at-arms does*.
- **Command.** Once the lines have met: open the overview, give one order, go back. *Not now* passes all of it. It waits for a fight you lead with soldiers.
- **What you could become** reads the oath's, the grant's and the founding's own rules. *Show on the map* turns the view to the court.
- **Your road.** Four places. The story's mark goes on with the story; the others stay where they were put, and go when you arrive. The first choice after a paid job ends the guide and says so.
- **Save:** the steps in `c.story.guide.done`; the road in `c.story.guide.road` and its place in `guide.at`.
- **For P17-11:** the older hints on contracts, wounds and low food are marked seen when the week's card has said the same.
- Tests: `tests/first-week.test.js`, `tests/browser/first-week.spec.js`.

---

### P17-11 · Hints after the guide (S–M) — ✅ Done in 9.22.0

**Problem.** There are 30 hint cards of about 29 words each. Several now repeat the guide, and some arrive at a bad moment.

**Outcome.** Fewer, shorter hints, each at the moment it helps, and easy to find again.

**Build.**
1. Go through all 30: keep, shorten to 25 words, fold into the guide, or retire. Write the table in the change note.
2. A player who chose *Just the story* or *Skip* still gets a hint for each thing the guide would have taught, at its first use.
3. No hint about something you cannot do yet.
4. *First steps* in the Journal can be read again at any time, with *Show me* where the thing is possible. The drill can be repeated in any town's practice yard.
5. Settings: Guide and hints: *All*, *Few* (only money, food and danger), *Off*.

**Save.** The setting, on the device.

**Tests and acceptance.** Node: every hint's `when` and words; no hint repeats a guide step already done. Browser: the three settings. `tests/tips.test.js`, `tests/guide.test.js`.

**Out.** How to Play's topics, apart from wrong names.

**Brief.** `data/help.js` `C.tips`, `js/tips.js`, Settings.

**Done (9.22.0).**
- **The 30 hints:** 5 retired, 25 kept and shortened. 8 short ones are new, only for who plays without the guide. Every one is 25 words at most, a battle's line 15.

| Hint | What became of it |
|---|---|
| Food, Wounded, Contracts, Map speed, Party and gear | Shortened. Folded into the guide: not shown when the guide has said it |
| The Journal | Now says what the guide's last steps say (what you could become, your road). Folded in the same way |
| Saving, Points, The market, A new land, Captured, Prepare for battle | Shortened |
| Drawing a bow, A miss, Shields, Second weapon, Riders | Kept: one line each in a fight, as before |
| A ransom, Service and fealty, A grant of land, Under siege, A petition, Summoned, Lords and houses, Your realm | Shortened. *Service* waits until you may serve there; *Your realm* until you rule one |
| Keep a copy | Retired: *Saving* says it |
| Your fief | Retired: *A grant of land* says it |
| Reserves | Retired: the panel says how many wait, and there is nothing to do about it |
| The Realms, Diplomacy | Retired: they only described the page they stood on. How to Play has both |
| New: Payday, Enemies in sight, Fight or leave it to others, Soldiers for hire, Fighting, Orders, The parry, The whole field | For *Just the story* and *Skip*: each at the first use of what the guide would have taught |

- **`taught`** on a hint names the guide's lessons that say the same. While the guide is with you, or once it has taught one of them in this campaign, the hint stays away.
- **Guide and hints: All, Few, Off** (Settings, on the device; an old yes or no is read). Few: food, pay, danger, and the rescue's own cards. Off: no card comes by itself, the first fight has no prompts, and the guide's card shows only when something is refused. The lists and the Journal stay.
- **First steps** in the Journal, for everyone once the opening is over: nine things to know, with *Show me* where it can be done from here, and else where to go.
- **The drill again:** *Learn to fight, step by step* in any town's practice yard, with a drillmaster. Nothing is gained, lost or saved by it.
- The old two-step guide (food and saving) and its *Skip the guide* button are gone; both are plain hints now.
- **For P17-15:** the drill's end button still reads *I know this*.
- Tests: `tests/guide.test.js`, `tests/tips.test.js`, `tests/drill.test.js`, `tests/browser/hints.spec.js`. Browser specs now start with every hint seen, not with the setting off, as Off quiets the guide too.

---

### P17-12 · Safe waiting, plain risks (M) — ✅ Done in 9.18.0

**Problem.** A seven-day wait ran food to zero without a word (PT-21). A 5.6-hour ride took 23 real seconds with nothing to do (PT-22). A new player does not know what a 30% chance feels like.

**Outcome.** The game never lets you starve by accident, and danger is said in plain words.

**Build.**
1. **Waiting.** The wait screen shows food and wages for the chosen time and says if either will run out. A running wait stops when food falls under one day, when wages cannot be paid, and when a wounded or awaited soldier is ready if that is what you waited for. You may go on on purpose.
2. **Recruits.** *Wait for more men* says how long and what it will cost to feed the company until then.
3. **The road (question 11).** Not built: the owner said no (D-P17l). PT-22 stays as it is.
4. **Risk in words.** Encounters, contracts and the map's party card use the same five words for the odds, beside the number: *safe*, *likely*, *even*, *risky*, *you will probably lose*. In the first seven days the last one asks once more before a fight.
5. Retreat's chance is shown with the same words.

**Save.** None.

**Edges.** Besieged; no soldiers; followers' food.

**Tests and acceptance.** Node: a wait never passes one day of food unasked. Browser: the warning, the stop, the words. The bots' waits (`waitNow`) unchanged unless they ask. `world-map` spec, `tests/clock.test.js`, `tests/upkeep.test.js`.

**Out.** Changing speeds, food or odds.

**Brief.** `js/world.js` 625–690 (`runWait`, `waitUpdate`, `beginWait`), `rate`, `js/clock.js`, `js/ui.js` wait and encounter screens, `js/upkeep.js` `foodDays`.

**Done (9.18.0), without the quicker road (D-P17l).**
- **Waiting.** The Wait screen says what the wait eats and which wages fall in it. It stops when a day of food is left, and before a payday you cannot meet. Asked again, it goes on, and the button reads *Wait anyway*. One can also wait until a wounded soldier is fit, or until more men come to the place beside you. Two stops in one wait: only the first is told. The logic is `upkeep.outlook`, `world.waitGoals` and `beginWait(hours, { careful, goal })`; a wait that asks for neither (the bots') is as before.
- **Recruits.** After "More men in about 3 days": the rations until then, and what they are worth here.
- **Risk.** `autoresolve.riskWord` and `riskLine`, by the rounded number shown: safe from 85%, likely from 60, even from 45, risky from 35, below that *you will probably lose*. On the encounter, Prepare's *Simulate*, contracts and the scout's word on a job. The map has no card for a party, so tapping a hostile one says it on the message line: how many, and the odds from where you stand.
- **The first seven days:** Attack and Auto-resolve ask once more when you will probably lose.
- **Retreat** ends in *you will probably be caught*: "lose" is not what happens there.
- **For P17-10:** the word on a band in sight can use `parties.sizeUp`.
- **Left as it was:** the siege card's "about 60%", which this task did not name.

---

### P17-13 · Recruits and quest people, easy to judge (S–M) — ✅ Done in 9.19.0

**Problem.** Recruit buttons give a name and a price (PT-27). Oswin, who gives a main quest step at Eastwatch, is under *More people* (PT-29).

**Outcome.** You can tell who to hire, and the person you came for is first.

**Build.**
1. **Each recruit:** a face, the role in one word, one line on what they are good and bad at, wage a week, and what they can become. A longer look on tap: gear, numbers, the upgrade path.
2. **A hint from your company:** "You have no archers", when true.
3. **Two empty states:** no men today, with when more come; and not enough money.
4. **People.** Anyone with a quest step, a payment or news is first, with one mark, on the town page, in the streets and in *More people*. The mark and the Journal use the same words.
5. The same order everywhere: quest, payment, news, services, others.

**Save.** None.

**Tests and acceptance.** Browser: each kingdom's first recruits at desktop and 812×375; Oswin first at Eastwatch during his step. Node: every troop has a line and a role; order of people. `settlement`, `text-size` specs, `scripts/recruit-lab.js` unchanged.

**Out.** Troop balance and prices.

**Brief.** The recruit page and `contacts` in `js/ui.js` (about 3860), `data/troops.js` for the lines, `CL.story.hasNews`.

**Done (9.19.0).**
- **The cards.** Each troop for hire, and the quest's volunteers, has a card: a face, *Infantry*, *Archer* or *Cavalry*, one line of good and bad, the wage, what they become. *More* opens gear, numbers and every way up. The line is `line` in `data/troops.js` (a pack's troop may leave it out). The recruiter in the streets says the same.
- **What they become is named**, even when the troop tree still shows "?". Reading a card teaches the tree nothing.
- **The hint:** "You have no archers", or infantry; not cavalry, which no place hires out. Not with an empty company or during the opening.
- **Why nobody can join:** *No men today*, *Not enough money*, and a third the spec did not name, *Your company is full* (the buttons were off without a word).
- **People.** `CL.story.matter` reads what someone has for you from what you could say to them now, so new quests need no list. A step you can take, or the next main quest: *Quest: The Broken Seal*. A finished contract: *Collect your pay*, on the innkeeper. An errand on offer, or a companion's news: *Has news* (from 9.19.1; 9.19.0 said *Something to say*, too long for a phone). `CL.story.byMatter` is the one order.
- **The same words** on the town page, in *More people*, and in the Journal's new line *Waiting for you here*. In the streets the name tag turns gold with "!" and shows from anywhere. On a phone the town page keeps only the first words (*! Quest*).
- **The card beside the town** names the next main quest's giver when no quest is on.

---

### P17-14 · Readable letters (S–M) — ✅ Done in 9.24.0

**Problem.** In Pixelify Sans the C looks like an O: "OROWNLESS", "Oompany", "Oentre" (PT-16). The game mixes three kinds of lettering: pixel headings, the system's sans, and Georgia on the map and in Settings, over painted art (PT-17).

**Outcome.** One face for titles that suits the painted look, one for reading, and no letter that can be mistaken.

**Build.**
1. Make three samples with openly licensed faces: the main menu, a town page, a soldier card, a battle and the map labels, at desktop and 812×375. Candidates to try: Alegreya, Almendra, IM Fell, Cinzel for titles only. Check every licence.
2. The owner picks.
3. Replace all three kinds. Set the sizes, weights and line heights once, in `style.css`. Text on the canvas uses the same faces.
4. Keep the files small: only the letters needed, one or two weights. Text never jumps while a font loads.
5. Update the credits' font line and `docs/ART-STYLE.md` §interface (Pixelify Sans is named there).

**Save.** None.

**Tests and acceptance.** `Il1 O0 C rn m` told apart at the smallest size. `text-size` and `layout` specs at all four sizes, then the full browser suite: nothing cut off. Screens before and after for the owner. First load no heavier than 60 KB more.

**Out.** The name or the logo's drawing.

**Brief.** `style.css` 651–720, `fonts/`, `ctx.font` in `js/render.js` and `js/art/*.js`.

**Done (9.24.0).**
- **The owner's pick (D-P17m):** sample A. Alegreya for titles, the bar, names and everything written on the map; Alegreya Sans for everything read. Almendra (its 0 and 1 look like o and l) and Cinzel (wide) were the other samples; IM Fell was tried and dropped as faint.
- **Set once:** the top of `style.css` holds the two faces, nine text sizes (`--text-1` to `--text-9`, 11 to 20 px at Normal), the name's size and three line heights. Weights are 400 and 700. Sizes that grow with the window stay with their screens. `CL.settings.FACES` is the same pair for the canvas, and a test keeps the two lists equal.
- **Files:** three, 62 KB together, cut to Latin letters with full-height digits of one width, so numbers line up. Pixelify Sans (8 KB) is gone: the first load is 54 KB heavier.
- **No jump:** the page asks for the files before the scripts, and `js/main.js` waits for them, 2.5 seconds at most. Without them the game opens in the device's own letters.
- **The name** on the main menu and the loading screen is a little smaller, as the new letters are wider and the last S was cut.
- **Marks the faces lack** (▶ ★ ✓ and the like) come from the device, as before.
- **The credits** name the faces, their maker and their licence. P17-33 has the rest of the records.
- Tests: `tests/browser/letters.spec.js` (how much the ink of two letters differs at 9 px: C and O were 3% apart in the old face and are 34% now; O and 0 were the same drawing), `tests/assets.test.js` (files, licences, weight, one list).

---

### P17-15 · One bar, and the right controls (M) — ✅ Done in 9.23.0

**Problem.** *Party* and *Journal* are at the top; *Company*, *Hero* and *Journal* at the bottom (PT-18). On a PC the joystick and round buttons cover the field, and the text says "tap" (PT-19).

**Outcome.** One way to each screen, with one name. A PC shows PC controls and a phone shows touch controls.

**Build.**
1. **One bar:** Town, Road, Company, Hero, Journal at the bottom, as today's dock. The top keeps only the moment's actions: Hide, Wait, Pause, Settings. *Party* goes; *Company* is the word everywhere, in help and hints too.
2. Each has its key shown on desktop. The old keys keep working.
3. **Debug and Logs** leave the top bar for players. They stay with `?dev` and in Settings → Report a problem.
4. **Controls by input.** Start with the device's main pointer. Show the stick and round buttons after a touch, and hide them after a key or a mouse move. On desktop, a thin key strip in battle (Attack, Block, Orders, Overview) that can be turned off.
5. **Words by input**, from one helper, for hints, help and buttons.

**Save.** The device settings.

**Edges.** Laptops with touch screens; a mouse on a tablet; switching in the middle of a fight (a held input is released); full-screen.

**Tests and acceptance.** Browser: no two controls open the same screen; no touch controls after a mouse; both on a mixed device by last use; every screen reachable by keyboard. `dock`, `controls`, `battle`, `layout`, `startup` specs and the full browser suite.

**Out.** Rebinding (P17-24), gamepad (P17-25), a new layout (P17-22).

**Brief.** `#topRight` and `#campaignDock` in `index.html`, `js/input.js` (stick at 577, `coarse` at 660), `js/menu-nav.js`, `style.css`. Search all text for "Party", "tap" and "press".

**Done (9.23.0).**
- **One bar:** Town, Road, Company, Hero and Journal, at the bottom of every campaign screen. It now also shows while you ride and wait, as it is the only way in. The top bar keeps Hide, Wait, Pause and Settings.
- **In the streets** the bar would cover gates and people (tried: a phone could not reach Merrow's innkeeper, nor Eastwatch's gate). There one button, *Town*, stands at the top and leads back to the menu and the bar. The keys 1 to 5 work there too.
- **Gone:** *Party* and *Journal* at the top; *Company*, *Hero & gear* and *Journal* under Company business; *View hero* and *View company* on the two overview pages.
- **One name:** the old Party page is *Character & gear*, under Hero. Your soldiers are under Company. All help, hints and messages follow. The code's own word *party* stays.
- **Keys:** 1 to 5 open the bar's screens, and each button shows its key when you play with a keyboard or a mouse. In a fight they still pick a division. **O** opens and closes the orders; before, nothing but the button did.
- **Controls by input:** `#stage[data-input]` is `touch` or `keys` (`js/input.js`): the device's main pointer first, then the last thing used. A change lets go of everything held. Typing in a field, a screen's own keyboard and a phone's volume buttons do not count as keys.
- **The key strip:** on a PC the same battle buttons (Attack, Block, Switch, Orders, Map, Zoom) become one thin line at the bottom, each with its key. *Key strip in a fight* in Settings turns it off (`keyStrip`, on the device).
- **Words:** `CL.tips.say` is the one helper; How to Play, titles and the "tap again" buttons go through it too.
- **Logs and Debug** are under Settings, *Report a problem*. On the top bar they show as before: with `?dev`, and on a local server.
- **One more tap:** gear and points are now Hero, then *Character & gear*, where *Party* was one tap. P17-22 (a new layout) may shorten it.
- Tests: `tests/browser/one-bar.spec.js`; the older specs follow the new way in (`dock`, `openSheet` and `closeSheet` in `tests/browser/helpers.js`).

---

### P17-16 · First-hour acceptance, milestone M11 (M) — Needs P17-00 to P17-15

**Outcome.** The first hour is proved by numbers, then by people.

**Build.**
1. P17-00's script again, all kingdoms, both sizes. Fill the "after" column beside the "before".
2. Play it by real input in the browser from the menu to the end of chapter 3, in two kingdoms, for each of the three ways in.
3. `scripts/early-game.js`: defeats by day 3 and 7 for the careful and the casual pilot, against the review's 23% and 50%, 71% and 90%. No target is set; say what changed.
4. **The owner plays** a new game on a PC and on a phone.
5. **Five people who have never seen the game** play 45 minutes, watched, with no help (the review's §17 script). Note the moments:

| Moment | Goal |
|---|---|
| Presses *Begin* | Under 5 minutes |
| Knows where to go when the map opens | Under 30 seconds |
| Says who is missing and who rules here | At the mill, when asked |
| Strikes, blocks and orders on purpose | By the end of the first fight |
| Takes a first job | Within the first half hour |
| Can name one of their soldiers | At the end |
| "Wait, what?" | Every time, and where |

6. Fix what two or more people stumble on, once. Write down the rest.

**Gate.** M11 is the owner's word, after 4 and 5. It also covers M8 (P13-T), which was never played.

**Brief.** Needs question 10. If hand play stays deferred, merge the automated half, write 4 and 5 into PENDING-CHECKS, and do not call the first hour accepted.

**Done, the measured half (9.24.2). The first hour is not accepted: M11 is open.**
- **Measured again** (step 1): the "after" column is filled. Most targets are met. Missed: the first fight's contact, 11 to 26 s against 30 to 60, and blocking, 15 of 24 learners.
- **Played by real input** (step 2): menu to the end of chapter 3, Valedorn and Vessaro, all three ways in, on both screens. All 12 arrive. `scripts/first-hour.js` has `--begin full|story|skip` and `--week` for it.
- **Early defeats** (step 3): the same as the review's for a bare start. After the rescue about 4 in 5 lose a fight in the first week.
- **The play** (steps 4 and 5): written out in PENDING-CHECKS, *How to play P17-16*, for later.
- **Step 6 is dropped** (D-P17n): nothing is changed because of the play this time.
- **Found and left open:** the board's chances against the camp's (P17-19), two hint cards over something (P17-22), early defeats (P17-20), a hint that holds back the overview's lesson. No game file was changed.

---

### P17-17 · Six kingdoms, six openings (L) — ✅ Done in 9.35.0

**Problem.** All six kingdoms open with the same scenes; only names and colours differ (PT-14). A second playthrough, or a friend's story, is the same.

**Outcome.** The same shape and the same letter, but each kingdom has its own first scene, helper, ground and small choice.

**Build.** Drafts, to be shown to the owner before writing in full.

| Kingdom | First picture | The rescue's twist | What it shows of the place |
|---|---|---|---|
| Valedorn | An empty cart rolls home by itself | Edda wants justice, Tam wants revenge: let the last robber go or not | Lords and duty |
| Aurelian | A ledger with one line missing | The waystation's old gate can be opened from the back with Julia's help | Law, roads and order |
| Hrothmark | Snow, and tracks to read | Ulf follows blood in the snow; the robbers are cold and may give up | Clans and hard winters |
| Vessaro | The cart found half sunk at the ferry | The chapel floods; you fight in the shallows | Trade, water and wages |
| Ostrand | A bell rung for the missing | Ingrid is already fighting from the boathouse roof when you arrive | The sea and shield walls |
| Saltreach | A council that argues over who pays | Someone sold the cart's route: Bettina suspects a neighbour | Contracts and salt |

1. Each keeps the same stages, lessons, difficulty, rewards and end state.
2. Each choice is remembered by one later line, not by a new system.
3. The fight's ground is P17-08's yard with one feature of its own.

**Save.** One flag for the choice.

**Tests and acceptance.** P17-06's and P17-08's tests for all six, the win rate for each yard, the reading limit. The owner reads all six.

**Brief.** Words first, all six, for approval. Then data. `data/factions.js`, `data/quests.js`, `data/dialogue.js`, `data/battle_maps.js`.

**Done** (9.35.0). The owner read the drafts (`docs/P17-17-OPENINGS.md`) and chose all six, with Carlo's own loose tongue in Saltreach and thin snow in Hrothmark.

- **Words.** What a kingdom says is in `data/factions.js` `story.opening.words` (`ask`, `held`, `saw`, `outside`, `picture`, `cart`, `ways`). The branches are in `data/dialogue.js`, on a new condition `{ crown: 'vessaro' }` (the realm you began in). A node may name its own `speaker` and `who`: the robber and the witness speak in the driver's scene.
- **Pictures.** `moment: 'first'` draws each kingdom's own (`js/art/moment.js` `FIRST`); `'yield'` is the last robber on his knees.
- **The choice** is one flag, `q0_choice`. It gains and costs nothing. The driver speaks of it once, in `road_driver`. Whoever skips makes none and hears none.
- **The yards.** Haystacks and a cart (Valedorn, as before); two ways in (Aurelian); deep snow (Hrothmark); water that creeps and stops short of the middle (Vessaro); the driver on the roof throwing four shields that hurt nobody (Ostrand); salt pans with dry paths (Saltreach). Slow ground slows both sides alike. By the back, `js/drill.js` turns the whole fight round after it is set up, so each distance is the same.
- **The cart.** The robbers' friends took the post bags, not the cart; on the road later it is a mended cart.
- **A wounded witness** is not there to speak: the choice is then yours alone. New condition `{ soldier: 'witness', is: 'up' }`.
- **Small changes from the drafts:** the giver's line about who you are is five words at most, and a few lines are a little shorter, to stay within 25 words. Each freed driver in ropes asks to be cut loose. Ingrid's words from the roof are in the text before the fight.

---

## 7. Part B — Battles worth fighting

### P17-18 · Storming a fort (L) — ✅ Done in 9.25.0

**Problem.** Fought attacks on a fort won 0 of 10 (PT-05), and the records show 0% since 6.13.0. Under the default *Follow*, the company stands at the wall and is speared through it. *Charge* lost 15 soldiers for 5. Help says the infantry go for the ladders by themselves (`data/help.js` 79).

**Outcome.** A company that prepared well can take a fort by fighting, sees why it wins or loses, and its soldiers do what they are told.

**Build.**
1. **The stopgap, if the owner says yes:** until this is done an attack offers *Simulate* only (*Storm the walls* is hidden), with the odds the lab really shows.
2. **See it first.** Record ten assaults: where each soldier stands, waits, climbs and dies, and by what.
3. **No blows through walls.** A melee blow needs a clear line, unless both are at the same gap or on the walkway's edge. Archers on the wall still shoot.
4. **Orders that make sense at a wall.** At the start: archers cover, infantry goes to the ladders in groups, a reserve waits out of reach. *Follow* near a wall means "use the ladder nearest me". *Charge* sends the next group, not everyone.
5. **Waiting is safe.** Those who wait for a ladder stand back from the wall with shields up.
6. **The top of the ladder.** The first men up hold a small place there, so others can follow. Tune climbing speed, the two-at-a-time rule and the defenders' answer.
7. **The ram** brings a second way in, and it is worth the days it costs.
8. **Say what is happening:** ladders held, gate at half, courtyard held for how long, and one line at the end on what decided it.
9. Correct the help.

**Save.** None.

**Edges.** One, two and three ladders, with and without the ram; only archers; a hero with a pike or a horse; defending (it works today at 60% and must stay); battle sizes 40, 60 and 150; allies' sieges.

**Tests and acceptance.** `parity.js --siege`, 20 seeds a setting. Working aim: an attack with full preparation and equal strength wins 40 to 60%; an unprepared one rarely. Within 10 points of the quoted odds after P17-19. No soldier idle within reach of the wall for more than three seconds. `tests/assault*.test.js`, `assault` and `sieges` specs. One siege played by hand for the owner.

**Out.** New siege engines. Town streets as battlefields.

**Brief.** `js/assault.js`, `js/arena.js` `assault` and `wayThrough`, `js/combat.js` `strike`, 1035, 1078–1160, `js/prep.js` 167–175, `js/divisions.js`. Levers in `js/tuning.js`. Two tries a number. The change note `p12-24.md` tells what was tried before (removed at its merge, still in the git history): read it first.

**Done (9.25.0).**
- **No stopgap** (question 5, D-P17o): both *Storm the walls* and *Simulate* stayed on offer.
- **What was wrong** (step 2; `scripts/siege-lab.js`, new, says where everyone falls and by what). Spears through the wall were a small part: about 19 blows of 331. *Follow* won every time because the garrison climbed out over its own wall and died in the field. *Charge* never won. Most of the garrison's archers were left out of the fight.
- **The wall is a wall.** A blow passes only where its line runs through a ladder or a broken gate. The garrison stays inside: a few men at each ladder's head, a line behind, archers on the walkway. The parapet stops 60% of arrows from below. The part of a garrison on this wall has some of every kind.
- **Orders.** With a ram the archers cover, a crew works the ram under its roof, and the rest wait out of bowshot with shields up, then go in together. *Charge* sends them up the ladders sooner, a few at a time. *Follow* sends them up the ladder nearest the hero, once the hero is near the wall. *Hold* keeps them back. The first men over hold the ladder's head. Shaken men fall back out of bowshot.
- **Besiegers against you** do the same, but one in five tries the ladders at once. On a small field the two sides come nearer to even, because a wall lets only so many come on.
- **Said on screen:** the gate's state while the ram works, half way through, a foothold, the courtyard and its seconds, and one line at the end on what decided it. An attack where nobody strikes for 45 seconds is called off. Help is rewritten.
- **Numbers:** climbing 0.45 of walking speed (0.25 before); a blow on a climber 2 times as hard (3.2 before); the ram still 50 seconds.
- **Measured** (20 seeds each). Attack with three days' preparation: 60% at a battle size of 150, 45% at 60, 30% at 40. After one or two days: 0%. Two ladders with twice the men: 100% (measured before the last changes). Only archers: 0%. Defence: 55% at 150, 45% at 60, 70% at 40. Nobody stood idle under the wall for more than 3 seconds, but for 0.1 s of soldiers' time a battle at 150.
- **Open:** at size 40 the attack is below the aim of 40 to 60%. *Charge* before the gate falls never won with equal numbers; the game now says it costs many men. The script's hero falls in 85 to 100% of defences. The quoted 18% for the attack is far too low: P17-19. The share of besiegers on the ladders took more than the two tries allowed. Not played by hand yet.

---

### P17-19 · Honest odds (M–L) — ✅ Done in 9.26.0

**Problem.** Small fights are quoted well. Large and siege fights are not (PT-09):

| Fight | Quoted | Won |
|---|---:|---:|
| 49 v 64 at battle size 40 | 33% | 6 of 6 |
| 49 v 64 at battle size 100 | 33% | 3 of 6 |
| 55 v 60 veterans | 77% | 6 of 6 |
| Storming a fort | 18% | 0 of 10 |

A larger enemy loses its advantage when only part of it fits on the field. So **the battle size setting changes the difficulty**.

**Outcome.** The number on screen is right within 10 points for every kind of fight, at every battle size.

**Build.**
1. Measure a grid: five strengths × four sizes of army × battle sizes 40, 100 and 200, with enough seeds to trust it. Start with short runs; the full grid may need the owner's yes.
2. First try to make the fight itself fair at every size: the share of the field and reserves by strength (`js/reinforce.js`).
3. Then correct what is left in the odds, using the battle size of this device.
4. Sieges get their own curve from P17-18's results.
5. Simulate must keep one answer for the same campaign on any device. If the quote uses the battle size, say which one the simulation uses.
6. Show a range or a word where the number is uncertain (the five words of P17-12).

**Save.** None. World battles between others keep today's rule.

**Tests and acceptance.** Each cell within 10 points, or listed as open with its number. Small fights keep B-01's aim. `tests/autoresolve*.test.js`; `battle-parity` with the owner's yes.

**Out.** Changing troop strengths.

**Brief.** `js/autoresolve.js` (`winChance`, `oddsPower`, `BIG`, `wallsPower`), `js/reinforce.js`, `scripts/parity.js`. Do it once: it depends on P17-07 and P17-18 being final.

**Done (9.26.0).** Better, not finished: some cells are still more than 10 points off and are listed below.
- **What was wrong.** The odds counted the heads as well as the strength, so they were too low against many weak robbers and too high against fewer good soldiers. They were also far too gentle: between large armies a small edge nearly always decides.
- **The fight first** (step 2). At a small battle size the first men came on in list order, so an army could begin with no archers. Now every kind of soldier is among the first. Morale also forgot the men in reserve, so a small battle size broke armies sooner. Battles where everyone fits are unchanged.
- **The odds** (step 3). Fitted to about 3,000 fought battles (`scripts/odds-lab.js`, new). A hero alone has a rule of their own: how many come at once. Small fights are quoted a little low, for B-01.
- **Sieges** (step 4). One curve for ladders, one with the ram.
- **One number** (step 5). The quote does not use the battle size, so Simulate and every screen say the same on every device. The contract board now counts a band near the camp that would join in. The first job's camp is moved clear of other bands.
- **Words** (step 6): the siege card and the Besiege preview have them too.
- **Kept as before:** fights between others, detachments, the kingdoms' sieges, the enemy's own plans.
- **Measured** on 120 cells of 12 battles: more than 10 points off, 68 with the old odds and 35 with the new (luck alone gives about 29); on average 19.4 and 12.9 points. A prepared assault with equal numbers: quoted 48%, won 14 of 30.
- **Open:** large close fights are won less than quoted at a battle size of 40 (50% and 17% for 91 against 81) and more at 200 (50% and 83%); the default is 150. Nine against twelve robbers: 45% and about 70%. Storming at size 40: 48% and 6 of 32. Two ladders with 1.6 times the men: 60% and 6 of 20. `battle-parity` and `gate-d-campaigns` were not run: they need the owner's yes.

---

### P17-20 · Difficulty (M) — Not built (D-P17p)

**The owner said no on 2026-12-30.** The text below is kept as it was, in case the question is opened again.

**Problem.** The repository's own bots show a careful pilot beaten in 23% of starts by day 3 and 50% by day 7; a casual one in 71% and 90% (PT-11). For others the late game may be too easy. There is nothing to choose.

**Outcome.** Three choices with plain meanings, picked at the start and changeable later.

**Build, if the owner reopens D-P12j.**

| Choice | Words | Moves |
|---|---|---|
| Story | "Fights forgive. You see the tale." | Your side takes less harm, losses are lighter, defeat costs less, bands near you are smaller |
| Captain | "The game as it was made." | Nothing. This is today's balance |
| Veteran | "Every fight counts." | Foes are better led, losses heavier, prices sharper |

1. A few multipliers in one table, read by the fight, the simulation **and the odds**, so the odds stay honest.
2. Shown on the last step of creation (P17-04), in Settings, and in the Journal. A change is noted in the chronicle, with no scolding.
3. No achievement or content is locked.

**Save.** `c.difficulty`, *Captain* by default.

**Tests and acceptance.** Captain is identical to today, seed for seed. Defeats by day 7 fall clearly on Story and rise on Veteran (`scripts/early-game.js`). Odds stay within P17-19's limit on all three.

**Out.** Sliders, permadeath and ironman saves: later, if asked.

**Brief.** `js/tuning.js` is Debug's store and not the place for this; make a small content table. `js/combat.js` `strike`, `js/autoresolve.js`, `js/party.js`.

---

### P17-21 · Sound (L) — Needs question 3

**Problem.** The game has 14 effects and three loops, all made in code (PT-30). It is the weakest part of the production, and the review could not judge it by ear.

**Outcome.** Hits feel like hits, big battles sound big, and each place has its own mood.

**Build.**
1. A list of sounds by importance: strike, block, wound, fall, bow, horse, war cry, order given, victory, defeat; then crowd noise by the number of fighters; then doors, coins, pages and clicks; then music for menu, map, town, battle and siege; then short voices.
2. If recordings are allowed: a licence, source and author for every file in one table; small files; loaded when needed; today's made-in-code sounds as the fallback. If not: the same list, made better in code.
3. Three to five variations for common sounds, so a melee is not one noise repeated.
4. Mixing: the hero first, then danger to the hero, then the crowd. Never harsh at 200 fighters.
5. Sound tells you things: a different ring for a good block; a horn when reserves come.
6. Volumes for music, effects and voices. Captions for sounds that matter.

**Save.** None beyond settings.

**Tests and acceptance.** No sound breaks play when missing. Voices stay under the limit. Battle speed unchanged in the phone suite. First load no heavier; at most 3 MB in the first hour. **The owner listens**: only ears can accept this.

**Out.** Full voice acting.

**Brief.** `js/audio.js`, its callers in `js/combat.js`, the credits, `docs/ASSETS.md`. `tests/assets.test.js` guards pictures: extend it to sounds with their licence.

---

## 8. Part C — Screens and controls

### P17-22 · The desktop layout (L) — ✅ Done in 9.32.0

**Problem.** On a 1280-pixel screen *Hero* and *Company* are one 540-pixel column with about 1,690 pixels of scrolling. Town, village and recruit screens are mostly empty (PT-15).

**Outcome.** A PC player sees the hero, the gear and the comparison at once, and a whole company on one screen.

**Build.**
1. Three layouts by real width: phone (today's), middle, wide. One set of content; only the arrangement changes.
2. **Hero, wide:** portrait and body on the left, worn gear in the middle, pack and comparison on the right.
3. **Company, wide:** soldiers as a grid with faces, health and role; the chosen one's card beside it; filters on top.
4. **Town, wide:** people and services on the left, the chosen service on the right, so hiring or buying needs no new page. A painted backdrop for each service from the kit (inn, market, hall, stable) where it is cheap.
5. **Trade and gear:** compare on hover and on focus.
6. Mouse wheel, arrow keys and Escape work the same in all.

**Save.** None.

**Tests and acceptance.** 1280×720, 1440×900, 1920×1080 and 2560×1440 at four text sizes: nothing cut off; Hero and a company of 20 with little or no scrolling at 1280×720. Phones look as before. The full browser suite. Mock-ups for the owner before the build.

**Out.** New information or rules. The realm screens (P17-28).

**Brief.** One screen a commit, *Hero* first. `style.css`, the render functions in `js/ui.js`. Existing ids stay, since many specs use them.

**Done** (9.32.0). The owner chose Hero B, Company A and Town A from the mock-ups.
- **The layout** (`js/wide.js`) goes by the stage's size and the text's: phone (today's screens), middle (today's, with room for two columns), wide (from about 1100×600; larger text needs more). An open screen follows a resize. A paused battle keeps the short Hero and Company pages.
- **Hero:** *Hero* opens the sheet at once, without *Character & gear*. Body and points on the left, the worn gear round the figure in the middle, the pack as cells and the comparison on the right. Pointing at a piece compares it; a click or a key chooses it. *What skills do*, *Realms and company*, *Companions* and *Appearance* are tabs. What your worn gear means stands along the bottom.
- **Company:** the soldiers in a grid with face, kind, trait, experience and state, filters on top, the chosen one's card beside. Over 20 they are grouped by troop, as before.
- **Town:** people and services always on the left; food, recruits, market, contracts and business open on the right under a strip of the place's own picture. The market has tabs (goods, weapons and armour, horses, selling), with the comparison beside the list on hover and on focus. A keeper without news is met at their service.
- **Keys:** arrows move to the nearest control in the three screens; Escape goes back; the wheel scrolls what is under it.
- **Differs from the mock-up:** its health bars. The game keeps no health for a soldier between fights, only fit or wounded, so the bar is experience and the state is in words.
- **At 1280×720 with normal text** Hero and a company of 20 need no scrolling. With *Larger* text Hero's columns scroll by 76 and 230 pixels and the soldiers by 371 (measured). Long lists (the armoury, contracts) still scroll.
- **Tests:** `tests/wide.test.js`; `tests/browser/desktop-layout.spec.js` (four sizes at four text sizes, mouse and keys). The older desktop specs follow the wide screens through the helpers (`openSoldiers`, `sheetPart`, `tradePart`); `dock.spec.js`'s first test is now the phone's.

---

### P17-23 · The phone's whole screen (M) — ✅ Done in 9.33.0

**Problem.** At 812×375 the picture uses 662 of 812 pixels, and fighters are tiny. With *Larger* text less than half of the Company screen's height is left for content (PT-24).

**Outcome.** The game fills a phone held sideways, and large text stays usable.

**Build.**
1. Let the view be wider than 16:9: show more of the world at the sides, never stretch. Keep clear of notches and rounded corners (`safe-area` insets).
2. Battle controls move into the new side space, off the field.
3. In sheets, the bottom bar and the header fold away while scrolling and return on a small scroll back.
4. With *Larger* text, tabs become a menu and rows stack, so content has at least two thirds of the height.
5. Try a slightly closer camera in small fights on phones. **More of the field on a wide screen must not change the rules:** spawns, sight and the AI use the field, not the view.
6. A check for one-handed reach of the main actions; no separate layout.

**Save.** None.

**Tests and acceptance.** 667×375, 812×375, 915×412 and a 4:3 tablet. Battle results identical by seed at each. Phase 16's phone suite: no slower, and canvas memory within its limits. `layout`, `text-size`, `battle`, `map-camera` specs and the full browser suite.

**Out.** Portrait orientation.

**Brief.** Everything that assumes 960×540: `js/core.js`, `js/camera.js`, `js/mapview.js`, `js/fullscreen.js`, `style.css` `#stage`. Search for `W` and `H` first and write the list in the change note.

**Done** (9.33.0).
- **The view** (`CL.view`, set by `fitStage` in `js/wide.js`): under 500 CSS pixels high, as wide as the screen up to 21:9, inside the safe areas, never stretched. Tablets and computers keep 960×540. `CL.W` and `CL.H` stay the rules' one screen: arenas, spawns, and `sightView`, which no longer reads the drawn view.
- **What it shows:** more of the map and of a large field at the sides. A one-screen fight, the streets and the main menu are drawn closer (about 1.2 times at 812×375). The fight and the streets follow the hero up and down; in the streets the hero stands a little below the middle, so people are clear of the panel.
- **Battle buttons** stand in two rows at the right-hand side, and the joystick at the left edge. On a large field that is the added space. In a one-screen fight the field fills the phone, so they still lie over its lower corners.
- **Menus:** title and *Back* share one slim line; that line and the bottom bar fold away as you scroll down and return on a small scroll back. The page uses the whole width.
- **Larger text:** the tabs of Soldiers and the Realms are a menu. At least two thirds of the height is content at 667×375, 812×375 and 915×412.
- **Speed:** the wider picture keeps the pixel count of a one-screen one on Balanced, the default, so it is about a tenth less fine; *Sharp* keeps every pixel, about a fifth more of them than before (its speed was not measured).
- **Reach:** the main battle buttons are within 300 CSS pixels of a lower corner (checked). *Back* is now at the top right.
- **Tests:** `tests/phone-view.test.js` (the same battle, blow for blow, at three widths on two fields; taps against drawing); `tests/browser/phone-screen.spec.js`.

---

### P17-24 · Keys, colours and holding (M) — ✅ Done in 9.30.0

**Problem.** Keys cannot be changed (PT-20). On the small map and in the overview your men are green and teal dots and the enemy red ones, the hardest pair for the commonest colour blindness. Block must be held.

**Outcome.** More people can play comfortably.

**Build.**
1. **Rebinding:** a table of actions in Settings, two keys each, clashes shown, *Reset*. Hints and buttons show your own keys. Non-English keyboards work by key position.
2. **Shapes as well as colours:** friend, foe, ally and hero have different shapes everywhere a dot or ring is used, and a colour set of blue and orange can be chosen. Banners keep their colours.
3. **Hold or press** for Block, and for drawing a bow.
4. **Slower fights:** an option for 75% speed in battle, for those who need time. The result rules do not change.
5. Look again at red and green text in gear comparison: add an arrow or a sign.

**Save.** On the device.

**Tests and acceptance.** Every action can be rebound and used; the shapes differ in a grey-scale screenshot. `controls`, `battle`, `text-size` specs. The seeded battle trace is identical with the options off.

**Out.** Gamepad. Screen-reader play of battles.

**Brief.** `js/input.js` (keys near 253), `js/settings.js`, dots in `js/art/battle.js` 441 and `js/render.js` 871.

**Done** (9.30.0).
- **Keys** (step 1, `js/keys.js`, new; Settings → Keys): 37 actions, two keys each. A key does one thing on a screen: giving it away says which action lost it, and one left with none is marked. `js/input.js` turns a key into its action, and a held one into the key the rules have always read, so no rule changed. Keys go by their place; their names are those printed on the board where the browser says (Chromium), or learned as they are typed. Esc, Enter and F3 are fixed, and Ctrl, Alt and the F keys cannot be given.
- **Words:** hints, How to play, buttons and their notes name the player's own keys, by tokens such as `{k:charge}` (listed at the top of `js/keys.js`). A new text must use them.
- **Shapes** (step 2, `js/art/sides.js`, new): yours round, a foe a diamond, one who helps you a square, you a star on a small map and two rings under the feet; a band that is neither has a broken ring on the road. Always on. *Colours* chooses blue and orange; banners and the divisions' flags keep theirs.
- **A press for a hold** (step 3): two switches, Block and a bow. A press of Attack lowers a guard raised by a press, or it could not strike. A pause, a screen or a weapon switch lets go of both, as of a hold.
- **Slower fights** (step 4): the battle gets three quarters of each frame's time. Never in a practice battle or a performance test, which measure.
- **Gear** (step 5): ▲ and ▼ before what is better and worse.
- **For P17-25:** a gamepad can use the same table: `CL.keys.ACTIONS`, and `ACTS` and `holdKey` in `js/input.js`.

---

### P17-25 · Gamepad (M–L) — Needs P17-24

**Problem.** There is no gamepad support (PT-20). It is expected on a PC store, and needed on handheld PCs.

**Outcome.** The whole game can be played with a common gamepad.

**Build.** Stick to move, buttons for strike, block, orders and overview; a pointer or snap to towns and parties on the map; focus movement in menus through `js/menu-nav.js`; button pictures that match the pad, drawn in code; rumble as an option; plugging in and out in the middle of a fight pauses it.

**Save.** On the device.

**Tests and acceptance.** A pretend gamepad in the browser plays the opening from the menu to the town. The owner tries a real one, or it goes to PENDING-CHECKS.

**Out.** Other controllers. Store features.

**Brief.** After P17-24, so pads use the same action table.

---

### P17-26 · Visual polish (M) — ✅ Done in 9.31.0

**Problem.** Small visual faults (review §7).

**Build.** Art and layout only; no rule changes.

| Fault | Do this |
|---|---|
| "Interrupted!" and other messages drawn over the small map; the banner over the group buttons in the overview | One reserved line for battle messages, clear of both |
| "5 Second archers" cut off in Orders | Shorter names, or two lines |
| "Your company" over town names; the hero hides villages | The label moves aside in `placeLabels`; the hero stands beside a place, not on it |
| Forests with hard, straight edges | Soften the edge in `js/art/map-landscape.js`; keep P16-06's speed |
| Stray squares of turf in the Hrothgard street | Find the patch in `js/art/town.js` or the hub's data |
| A village is four small houses in an empty space | A little life around it: fields, a fence, smoke, a path. From P17-05's dressing |
| The archery contest shows health and "Enemies 4 · Wave 1/1" | Score, arrows and time left |
| Text on parchment and dark panels in different greys | One set of text colours |

**Save.** None.

**Tests and acceptance.** Before and after screenshots of each at both sizes, for the owner. Phone suite map and battle scenes no slower. Exact sight and simulation traces unchanged. `world-map`, `battle`, `tourney`, `layout` specs.

**Brief.** One fault, one commit. If the forest edge costs speed, keep today's and write it down.

**Done** (9.31.0). Looks and layout only.
- **Messages** (`placeMessage` in `js/ui.js`): under the small map; between the top panels in the overview; at the left, beside Orders, where that panel fills the middle of a phone.
- **Orders:** a division's name on two lines where one is too narrow. The buttons also name the player's own keys, which P17-24 had missed.
- **The map:** your company stands half the place's width and half its own to the left, at every zoom (`companyDrawPos`); a tap on it still means the place. Places are named first; "Your company" makes way.
- **Forests:** the drawn edge wanders up to 62 land px either side of the map's, and thins out. The forest that hides and slows you is the map's own, unchanged, so near an edge the two may differ a little.
- **Hrothgard:** ferns where the two squares of turf were.
- **Villages:** two plots, a hedge, hay, a well, a worn path, and smoke from one hearth (none with reduced effects).
- **The archery contest:** your score, the score to beat, arrows, the time left; the bar is the time.
- **Text:** near-twin tints became names: `--ink`, `--ink-dim`, `--gold-hi`, `--gold`, `--ink-good`, `--ink-bad`, `--ink-warn`. New text must use them (`tests/ui-look.test.js`).
- **The land's reference** (`tests/fixtures/p16/map-land.json`) was recorded again on purpose: only the trees and the ground's tint differ; every other record is the same.

---

## 9. Part D — The long game

### P17-27 · Land worth owning (M) — Needs question 6

**Problem.** A village paid its lord 22 crowns a *week*, while contracts paid the bots about 54 a *day* (PT-23). The prize the whole game points to is worth less than half a day's work.

**Outcome.** A first village changes how you play.

**Build.** With the agent's recommendation (soldiers and influence first):
1. A holding gives a few recruits a week for you alone, cheaper to keep.
2. Food and healing at home for free, within limits.
3. Standing with your liege and a voice when land is given.
4. Income raised to roughly a third of a good week's contracts for a village, more for a fort and a town, after its costs.
5. The page says in one line what this place gave you this week.
6. Lords in the world play by the same rules, so their realms may grow richer: check it.

**Save.** By `sanitize` defaults, if at all.

**Tests and acceptance.** `scripts/landed.js` 60 days: no realm runs away or goes bankrupt. `economy-report.js`: a landed captain is better off than an unlanded one, but contracts still matter. `tests/fiefs*.test.js`, the `fiefs` spec. The slow file `world-sim` if the save grows.

**Out.** New buildings.

**Brief.** `js/fiefs.js` 40–60, `js/party.js` recruits, `js/upkeep.js`.

---

### P17-28 · Realm screens you can read (L) — ✅ Done in 9.34.0

**Problem.** *Realms* is long lists of text (PT-28). The deepest part of the game is the least visible.

**Outcome.** You see the state of the world at a glance and know what needs you.

**Build.**
1. **A map of powers:** who holds what, by colour and pattern, with wars and truces drawn between them.
2. **What needs you:** one short list on top: petitions, summons, a siege, a holding in trouble. Each opens the place to act. Nothing there means "all quiet".
3. **People:** a family tree for each house with faces, and a card for each lord: what they hold, what they think of you and why.
4. **Diplomacy** as a small table of realms by realms, with one symbol each and words on tap.
5. Old lists stay behind *All details*.
6. A first visit shows three marks, not a text card.

**Save.** None.

**Tests and acceptance.** Late-game saves with many lords at desktop and 812×375: the first screen fits without scrolling. The colours pass P17-24's shapes rule. `realm`, `fiefs`, `text-size` specs. Drawing the map of powers costs nothing while closed.

**Out.** New diplomacy.

**Brief.** `#realmScreen` in `js/ui.js`; `js/realm.js`, `js/houses.js`, `js/diplomacy.js` for data. Mock-ups for the owner first.

**Done** (9.34.0). The owner chose from the mock-ups: World C (the map fills the page), People B (one house at a time as a tree), Diplomacy B (the realms in a ring, not the table of point 4).
- **What it says** is `js/realm-view.js` (no page, tested in Node); **how it looks** is `js/realm-page.js`. `js/ui.js` keeps the old lists: *You* holds Allegiance, Fief and Your realm; *All details* holds Holdings, Lords and Treaties.
- **World.** Each power has a colour and a pattern of its own, a founded realm too. A war is a red border with crossed swords, a truce an hourglass, an alliance a star. *What needs you* puts a siege first, then a summons, petitions and promises, and holdings in trouble; its button opens the page or shows the place on the road map.
- **People.** The living only, by generation. A lord's card says what they hold, where they are, what they think of you and the latest deeds behind it (`CL.nobles.memories`), with *Ask…* and *Show on map*.
- **Diplomacy.** One symbol for each pair not at peace; none lies over another (`ring`). Two realms chosen give their pair in words.
- **Marks.** Seen once, under the tips' own list (`realm_marks`); not with the tips off.
- **Cost.** Nothing is drawn until the page opens, and the same world is drawn once.
- **At *Larger* text** the lists scroll inside their own panels; the page itself never does.

---

### P17-29 · A real ending (M–L) — ✅ Done in 9.29.0

**Problem.** After 50 to 70 days of story you get one paragraph in a small box over a dimmed map (PT-12). The review also found few scenes between the second quest and the end.

**Outcome.** The three endings are something to remember and to show to a friend.

**Build.**
1. A full-screen scene for each ending, drawn from existing parts in the storybook look, in three or four pictures with one or two lines each.
2. **What became of them:** the giver, the witness and the driver of your opening, your companions, the lord of the fort. Lines depend on what you did.
3. **Your company:** the roll of those who served and those who fell, from the chronicle, by name.
4. **A summary you can keep:** days, battles, places, and one line about who you were. Copy as text.
5. Then a clear choice: *Ride on* or *Main menu*. The world goes on.
6. **On the way there:** the three people of the opening return once each in the middle of the story, in short scenes at steps that already exist.
7. The end can be read again in the Journal.

**Save.** The ending's facts, in the chronicle.

**Tests and acceptance.** All three endings from six kingdoms, with a small and a large company, with and without companions; no empty names. `gate-d-campaigns` reaches it: ask first. The owner reads all three.

**Out.** New endings. Sandbox epilogues (P17-30).

**Brief.** `endings` in `data/quests.js` 217, `changeMode('ending')` in `js/ui.js` 110 and 4394, `js/chronicle.js`, `js/art/story.js`.

**Done** (9.29.0). The rules, the choices and what each ending changes in the world are as before.
- **The pictures** (step 1): five painted scenes in `js/art/ending.js` (the tent, the fort, your village, the shared road, the fire at night), four to an ending, one to three sentences each. They show your own hero, your soldiers, the two crowns' colours, your companions at the fire, and an empty place if Mara fell. Only flames, smoke and banners move; nothing moves with Reduced effects. Back and Next, or the arrow keys; Escape goes to the last page.
- **What became of them** (step 2): lines in `data/quests.js` (`became`) and `data/companions.js` (`after`), with a face each. The witness is known by number (`witness_id`), so a renamed one is still found: serving, fallen, gone home, or never joined.
- **Your company and the count** (steps 3 and 4): names of those who serve and who fell, with day and foe; days, battles, places, who joined and who fell; one line about who you were. *Copy as text*, with the text itself to select where there is no clipboard.
- **After** (step 5): *Ride on* or *Main menu*.
- **On the way** (step 6): a stage's `meet` in `data/quests.js`. The carter (after Mara's packet is found), the witness (before the armies march; not if fallen) and the giver (before the parley) each meet you once as you come out on the road. Their answers are only words given: the ending remembers them. The axle costs 10 crowns.
- **Again** (step 7): a button in the Journal, also after a reload.
- **Save:** one chronicle entry, `ending`, never folded away; and `honour.tally`, which counts battles, victories and soldiers who joined from now on. A campaign already under way shows at least what its longest-serving soldiers have seen.
- **For the owner:** read all three endings (`docs/changes/P17-29.md`).

---

### P17-30 · Ambitions and epilogues (L) — Needs P17-29 and question 7

**Problem.** After the story nothing says you are going anywhere (PT-13). The hero does not age, and no goal is ever reached.

**Outcome.** You choose what your life was for, and the game knows when you have done it.

**Build.**
1. Five or six **ambitions**, one held at a time, changed freely: a crown of your own; one realm at peace; a house with an heir who holds land; the greatest company; riches and a quiet home; champion of every list. Only things the game can already do.
2. Each has three steps shown in the Journal, in real numbers. The page *What you could become* (P17-10) leads into them.
3. When it is reached: an epilogue with P17-29's pages, then *Ride on* or *End this tale*. An ended tale is kept in a small hall of past captains on the device.
4. Middle rewards that people see: a title, a banner detail, a song in the tavern. No power.
5. **Look at levels 10 to 30** while here: bots reach level 11 by day 60, and 99 is far beyond most campaigns. List what each level opens, and move one or two good things earlier if there is a gap.

**Save.** The ambition and its steps; the hall, on the device.

**Tests and acceptance.** Each ambition can be reached by a bot or a scripted campaign, and each epilogue has no empty names. Progress never goes wrong after losing land.

**Out.** Ageing and death of the hero (a system: D-P17i).

**Brief.** `js/story.js` conditions, `js/journal.js`, `js/chronicle.js`, `js/houses.js`, `js/crowns.js`.

---

## 10. Part E — Ready for other people

### P17-31 · Lighter portraits (M) — ✅ Done in 9.27.0

**Problem.** One session loaded about 34 MB of data before compression, nearly all portraits. `hero.json` alone is 2.3 MB (PT-25). All records together are 44 MB in 86 files.

**Outcome.** A first hour on a phone connection costs little, with the same faces.

**Build.**
1. Measure what a first hour loads, and which parts are ever drawn.
2. Numbers with fewer decimals where no pixel changes at the largest size used. Remove hidden or empty paths.
3. Split `hero.json` and other large records by part (hair, beard, headgear), loaded when chosen.
4. Small faces in lists use a lighter record, or the drawn small face already kept.
5. Ask for the faces of people you can meet now, not the whole kingdom.
6. Keep P16-09's loading screen honest: it still waits only for what the next screen needs.

**Save.** None.

**Tests and acceptance.** Working aim: at most 10 MB before compression in the first hour. Frozen reference pictures identical, or no visible loss at 2× by the owner's eye. `tests/assets.test.js`, portrait and appearance tests, `startup` spec. No basic face appears first where P16-09 removed it.

**Out.** New art.

**Brief.** `art/vectors/`, `scripts/make-vector-index.js`, `js/art/portrait/`, `js/loading.js`. The shipped records are changed by a script that can run again, never by hand.

**Done (9.27.0).**
- **Measured first** (step 1, `scripts/portrait-load.js`, new): the village, the four menus, the first town and six soldiers, in each kingdom, with every face the quiet painting would come to. Before: 22 to 26 records, 19.7 to 20.7 MB, 6.6 to 7.0 MB as sent. After: 7.3 to 8.7 MB, 2.2 to 2.6 MB as sent.
- **Lighter outlines** (step 2, `scripts/lighten-vectors.js`, new): a portrait is at most 120 px at three device pixels each, about half a study's own size. Outlines are now short straight steps within 0.35 px of the traced ones, and specks under 1.5 px are gone. All records: 45.8 MB to 19.9 MB. The full traces stay in git.
- **The hero's record** (step 3): it was drawn only for its short hair, so what the hair's clip hides is cut away: 2.3 MB to 0.4 MB. Hair, beards and headgear had records of their own already.
- **Small faces** (step 4): no second set of records. The one lighter set serves every size.
- **Faces you can meet** (step 5): the quiet painting takes the lords of the land you stand in, not all 38. The Realm screen still paints whoever it shows.
- **The loading screen** (step 6) waits for what it did before.
- **The same faces:** every record drawn before and after (`scripts/portrait-compare.js`, new; 105 faces). At the largest size shown 0.1% of pixels differ by more than 16 of 255 and almost none by more than 32; at twice that size 0.17% and 0.02%. A face also paints about 30% faster.
- **Not done:** the debug page's *Modular painted* style is never downloaded in play, so its records are lighter but still shipped.

---

### P17-32 · Offline play and a clean release (S–M) — ✅ Done in 9.28.0

**Problem.** The game installs to a home screen but does not open without a connection (PT-26). The published site contains the whole repository: plans, notes and tools (`path: .` in `.github/workflows/deploy.yml`). A shared link has no description or picture. And `npm run lint` fails in the main folder when an agent's worktree lies inside `.claude/worktrees`.

**Outcome.** The site holds only the game, works offline after one visit, and looks right when shared.

**Build.**
1. `scripts/make-site.js` copies a written list of folders into `_site`: `index.html`, `style.css`, `js`, `data`, `art/vectors`, `fonts`, icons and the manifest. The workflow uploads `_site`. A test fails when the page asks for a file that is not on the list.
2. A service worker: the game's own files by version, portraits as they are used. A new version is offered, *Update now*, never in the middle of a fight. Never two versions mixed.
3. A description and a share picture in `index.html`. The picture may not be a shipped raster if D-P10k forbids it: ask, or leave the picture out.
4. Lint: leave out `.claude/worktrees` in `biome.json`.
5. A short privacy page: what is kept on the device, and that nothing is sent. Check that it is true.

**Save.** Untouched. A cleared cache must never clear saves.

**Edges.** An update while two tabs are open; a full disk; the first visit cut off half way; opening the page from a file.

**Tests and acceptance.** Browser: load, go offline, reload, play a fight, save, reload. The old version is gone after an update. The size of `_site` is written down. No document or tool is reachable in it.

**Out.** Stores and packages (R-01 to R-03 stay deferred). Publishing itself needs the owner's word.

**Brief.** Safe beside any other task. Do not push: the workflow is only proved when the owner publishes, so say so in the report.

**Done (9.28.0).**
- **The site** (step 1, `scripts/make-site.js`, new): the page, its styles, scripts, data, faces, letters, icons and manifest, and nothing else: 244 files, 4.0 MB and 19.0 MB of faces. `tests/site-files.test.js` fails when the page, a style, the manifest, a script or the face index names a file that is not in it.
- **Offline** (step 2, `scripts/site/sw.js` and `js/offline.js`, new): after one visit the game opens, fights and saves without a connection. Faces are kept as they are met; one not met yet shows the basic face. Settings says whether it is ready.
- **Never two versions mixed:** every file is kept under its content's hash, and a version answers only with the files it was made of. A download that is cut off, or a site that changes half way, leaves the version there was; the next visit goes on from what it had. The one exception: a face that has changed on the site since is shown, not kept.
- **A new version** is offered on the main menu only (*A new version is ready: update now*). A second tab goes on as it is and is offered it on its own main menu. An update fetches only the files that changed.
- **Saves** are out of the worker's reach (localStorage); a test compares the save before and after an update.
- **Shared links** (step 3): a title and a description. The picture is the home-screen icon that ships already, so no new raster (D-P10k); a picture of its own would be the owner's choice.
- **Lint** (step 4) leaves out `.claude/worktrees` and `_site`, and passes from the main folder.
- **Privacy** (step 5): a page in *How to play*. Checked against the code: the only requests are for the game's own files.
- **From the repository itself** there is no worker, so a local server always shows the files as they are.
- **Not proved:** the workflow on GitHub, until the owner publishes. While Pages also publishes the branch by itself, the plain copy is up first and the made site replaces it when the checks pass; if a check fails, a browser with the worker stays on the version it has.

---

### P17-33 · Credits and art records (S–M) — Facts need nothing; the rest question 8

**Problem.** The in-game credits say there are no third-party fonts, but Pixelify Sans ships. Some portrait parts were traced from AI-made pictures, including base heads and feature donors (PT-07). `docs/ASSETS.md` does not say all of this.

**Outcome.** What the game says about how it was made is true and complete.

**Build.**
1. **The record first:** every shipped record in `art/vectors` with its source, tool, date and licence, checked against `art/vectors/CATALOGUE.md` and `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`. Where the source is unknown, write "unknown".
2. **The credits:** the fonts and their licences, tools used, the people. Facts only.
3. **After question 8:** the sentence about AI-made sources in the credits, in the owner's words. If parts are to be redrawn, a list in order: base heads, then feature donors, then hair and headgear. The redrawing is its own task.
4. A licence for the repository is the owner's choice: prepare the question, choose nothing.
5. A test: a shipped record or font without a source line fails.

**Save.** None.

**Tests and acceptance.** `tests/assets.test.js` extended. The owner approves the words.

**Out.** The title line (D-P17a). Legal advice: the review's §13 lists what to ask, and whom.

**Brief.** `data/help.js` 320–330, `docs/ASSETS.md`, `art/vectors/`.

---

### P17-34 · Saves and feedback for testers (M) — Needs P17-32 and question 9

**Problem.** Old saves are ignored between versions. That is right for now, but a tester will not accept losing a 20-hour game. And there is no easy way to report a problem.

**Outcome.** From a build the owner names, a saved game keeps working. Any tester can send a useful report in three taps.

**Build.**
1. **The promise**, written in one place: from build X, a save opens in every later version. AGENTS.md §2, D-P10g and D-P11a are changed by the owner's word, on that date and not before.
2. A step for each change of the save's shape from then on, with one kept save from each version as a test. Nothing for saves before X.
3. If a save cannot be opened, say why, keep the file and offer to export it.
4. A reminder to export a copy after long play, and more than one save slot if it is cheap.
5. **Send feedback:** in Settings and on the result screen. It gathers the build, day, place, device, settings and the last log lines, and adds the player's words. **It shows everything, copies it, and sends nothing by itself.** The save is attached only if asked.
6. An error during play shows one quiet line with the same button.

**Save.** A version step from build X.

**Tests and acceptance.** Kept saves open in the next version. The report holds nothing private beyond what is shown. `load-save`, `save-export` specs.

**Out.** Accounts, cloud saves, a server.

**Brief.** `js/save.js`, `js/debug.js` (Logs already has most of the report), Settings.

---

### P17-35 · Other browsers and devices (M) — Needs P17-16

**Problem.** Every check runs in Chromium. Firefox, Safari and iPhones are unknown.

**Outcome.** A written list of what works where.

**Build.**
1. Firefox and WebKit projects in Playwright for the opening, a battle, the map, save and export. Not in every task's checks: at milestones.
2. Fix what breaks. Where a browser is only slower, write the number.
3. Real devices by the owner or testers: a Mac with Safari, an iPhone, a cheap Android, a small laptop, a large monitor. iPhones have tighter memory: use Phase 16's byte limits.
4. A line in the README: supported, works, not tested.

**Save.** None. Check that saves survive on Safari, which may clear a site's storage after a time without visits: warn there and suggest installing or exporting.

**Tests and acceptance.** The three browsers pass the opening. Device rows in the validation, with who tested and when; empty rows stay empty.

**Out.** Browsers without canvas or modern JavaScript.

**Brief.** `playwright.config.js`. New browsers are a download: ask the owner before installing.

---

### P17-36 · Watched plays (M) — Needs P17-16 and question 10

**Problem.** Nobody outside the project has been watched while playing. Long parts of the game have been reached only by bots.

**Outcome.** The next plan starts from what people did, not from guesses.

**Build.**
1. A one-page script for whoever watches (from the review's §17), a sheet for the moments, and the seven questions.
2. **Round 2:** five new people after M11's fixes. Never the same testers for a first hour.
3. **Round 3:** 20 or more people at home for five hours over a week, with P17-34's feedback button.
4. **By hand at least once, by anyone:** the main story to its end in two kingdoms; a fief; a marriage; a siege won; a crown.
5. Results by issue, how many people met it, and what to do. Names of testers stay out of the repository.

**Tests and acceptance.** The sheets are summarised in the validation. Issues met by a third or more become tasks.

**Out.** Marketing.

**Brief.** The agent writes the script, the sheet and the summary. People and invitations are the owner's.

---

## 10b. Part F — From the first tester

The first person outside the project played on 2027-01-01 (build 9.35.0), on an iPhone among others. The owner passed on four points and asked for tasks. What is written under "Cause" was read in the code of 9.35.0; what could not be tried here says so.

### P17-37 · Tap to walk in the drill (S–M) — ✅ Done in 9.36.0

**Problem.** The drill's first lesson asks you to walk to the post. In the village you have just learned to tap the ground to walk. In the drill a tap does nothing, and a mouse click swings your weapon.

**Cause.** The drill runs on the battle engine. `js/input.js` handles a tap to walk for `town` and `map` only. In `battle` a finger is kept for pinching and the small map, and the left mouse button strikes.

**Outcome.** What the village taught works in the drill too. Nobody is stuck on the first lesson.

**Build.**
1. In a drill (the green and the practice yard, `g.drill`), a clean tap on open ground walks the hero there, round the post and the people. A ring shows the spot, as in the village.
2. Keys, the stick, an attack, a block or the end of the lesson stop that walk at once. A pinch or a drag never starts one.
3. With a mouse, a left click walks during the *walk* lesson only. From the *strike* lesson on it strikes, as in every battle. The lesson's words say so when it changes.
4. A tap on the post walks you to where you can reach it.
5. The lesson's words name the tap as well as the stick or the keys: at most 25 words.
6. Look at the robbers' yard: if the hero is still walking to a tapped place when the real fight begins, it stops.

**Save.** None.

**Tests and acceptance.** `tests/drill.test.js`: a tap walks and passes the lesson; a pinch does not; a strike cancels it. `drill.spec.js` on both screens: pass *walk* with one tap or click, then finish the drill. The same seed and keys without a tap give the same battle as before (Phase 16's traces).

**Out.** Tap to walk in real battles. If testers ask for it, it is a question for the owner: a click already means a strike.

**Brief.** `js/input.js` (`pointerdown`, `battleGestures`), `js/gestures.js`, `js/drill.js` (`TASKS`, `done` for `walk`), `js/tips.js` and `data/help.js` for the words; `js/town.js` `tap` and `walkTo` as the pattern.

**Done** (9.36.0).
- **Walking.** `js/drill.js` `tap` and `walk`; the way round is the village's own (`CL.town.walkOn`), and it also goes round the post and the people. A tap on the post takes you to its near side, in reach and facing it.
- **What stops it:** a key, the stick, a strike, a block, or the end of the lesson. A pinch or a drag never starts it.
- **The mouse** walks in the *walk* lesson only. The *strike* lesson then says that a left click strikes.
- **The ring** on the ground is new: the village shows none, so there was none to copy.
- **The practice yard** in a town has the same, since it is the same drill. In a real battle a tap on the ground still does nothing (tested).

---

### P17-38 · Text that is never selected (S) — ✅ Done in 9.36.0

**Problem.** On a phone, holding a button sometimes selects its words, with the phone's blue handles and its *Copy* bubble. In a fight, where BLOCK is held, that stops the game.

**Cause.** No style rule in `style.css` turns selection off, so the browser treats the game's text as a page to read.

**Outcome.** No text in the game can be selected, and no long press opens the phone's menu. Places made for typing or copying still work.

**Build.**
1. Turn selection off for the whole page (`user-select` and `-webkit-user-select`), and the long-press bubble on iPhones (`-webkit-touch-callout`) and the grey flash on a tap.
2. Turn selection back on only where it is needed: text fields (the hero's name, a save's text) and the Logs text, which a tester may want to copy by hand.
3. A long press on a button must not open the browser's menu on Android either (`contextmenu`), except in those same places.
4. Nothing else about a press changes: no button answers sooner or later than now.

**Save.** None.

**Tests and acceptance.** A browser spec on both screens: on every main screen no button or label can be selected; the name field and the save's text can. Hold BLOCK for two seconds on the phone project: nothing is selected and the block holds. A real iPhone and Android: in PENDING-CHECKS.

**Out.** The look of the buttons.

**Brief.** `style.css` line 29, `js/input.js` (held buttons), `index.html` for the text fields.

**Done** (9.36.0).
- **One rule** for the whole page in `style.css`: no selection, no iPhone bubble, no grey flash on a tap. Text fields and the Logs' text (`#debugPanel pre`) keep theirs.
- **The long press's menu** is stopped after a finger (`js/input.js` `TYPED`), except in those places. A mouse's right click is as it was.
- No button answers sooner or later than before.
- **Not proven here:** the handles and the *Copy* bubble of a real iPhone or Android phone.

---

### P17-39 · A colour picker that stays open (S–M) — ✅ Done in 9.36.0

**Problem.** With *Custom* hair colour, the iPhone's colour picker closes after every touch, so no colour of your own can be chosen. On an Android phone it works.

**Cause.** In `lookEditor` (`js/ui.js`) every `change` of the colour field calls `onChange`, and both the creator and the hero's page then build the whole editor again (`replaceChildren`). The field the picker belongs to is thrown away. Most browsers send `change` once, when the picker closes; iPhones very likely send it at every touch, which fits what the tester saw. There is no iPhone here to prove it.

**Outcome.** You can try colours for as long as you like, and see them on the face as you go, on every phone and computer.

**Build.**
1. While a colour is being chosen, only the face, the swatch and the chosen mark change. The field itself is never replaced.
2. The face follows the colour as it moves, at most a few times a second, so a slow phone keeps up.
3. The editor is built again, if at all, once the picker is closed. On the hero's page the save is written then, not at every touch.
4. All of it for each colour row: skin, hair, beard, eyes and cloak.
5. **If a real iPhone still closes it:** a small picker of the game's own (a strip of hues and a square of shades, with sliders for the keyboard), the same on every device. Do this only if the first way fails.

**Save.** None: the look keeps its `#rrggbb`.

**Tests and acceptance.** A browser spec on both screens sends several `input` and `change` events in a row, as an iPhone does: the field is the same element throughout, and the face and the draft have the last colour. It must fail on 9.35.0. **The proof is a real iPhone:** the owner or the tester; until then it stays in PENDING-CHECKS.

**Out.** New palettes.

**Brief.** `js/ui.js` `lookEditor` (`colours`), `renderCreator`, `renderSheetLook`. Other parts of the editor are also rebuilt at every press; leave them, unless a press loses the keyboard's place.

**Done** (9.36.0).
- **The field stays.** A colour of your own changes only the face, the figure and the chosen mark. The editor is not built again at all, neither while the picker is open nor after: no browser says for sure when it closes.
- **The face follows** at most five times a second.
- **The hero's page** saves, and redraws its small portrait, once the colour has rested for 0.7 seconds or the field is left.
- All five rows, in the creator and on the hero's page, and in the debug appearance inspector, which uses the same editor.
- **Not proven here:** a real iPhone. Step 5 (a picker of the game's own) is not built; it is for the case that the first way fails.

---

### P17-40 · Women's faces (L) — ✅ Done in 9.37.0

**Problem.** Women in the game look like men. The tester said so at once, of the hero and of the people met.

**What is there today** (drawn and looked at in 9.35.0):
- **Every woman hero has the same one face.** Men have five painted faces, chosen by the face's shape. Women have one (`faces/woman`), and the eight shapes hardly change it. A second (`scout`) goes to some of the other women, and a third (`elder`) to the old.
- That one face has heavy, straight brows set low, a lined forehead, hard cheeks, a long straight nose and a strong neck.
- *Randomise* and the recruits often give women a man's cropped hair, or a face that frowns, sneers or scowls.

**Outcome.** At the size of a small portrait, anyone can tell a woman from a man without reading the name. Women differ from each other as much as men do. They still look like people of this hard world, not like dolls.

**Build.** Art only: no rule, name or choice changes here.
1. **Samples first.** Three directions for the same four women (young, grown, weathered, old), drawn beside today's, large and at 48 px. **The owner picks. Nothing further is built before that.**
2. **The faces.** At least six for women, one for each group of shapes: oval, round, tapered and heart, square and broad, long, chiselled. What makes the difference: softer and higher brows, larger eyes with lashes, a smaller nose, fuller lips, a rounder cheek, a narrower jaw, and a slimmer neck. The neck stays short (the owner's rule). Forehead lines only for the old.
3. **More hair for women:** at least four new styles beside today's (for example loose and long over one shoulder, a low knot, a wrapped braid, a short soft bob), on the face and on the whole figure.
4. **Small things of their own:** earrings and a hair ribbon or comb, as choices and never by default; a hint of colour on the lips and cheeks.
5. **The figure:** the painted body of a woman in armour and in plain clothes gets a narrower shoulder and waist, if the samples show it is needed. No hitbox or timing changes.
6. Skin, hair and eye colours work on every new face, the darkest skins too: today the eyes and mouth are hard to see on them.
7. Older and weathered women are kept, and get their own variety.

**How the art is made.** As D-P14a allows: drawn in code, or studies made offline and traced into vector records. No picture files are shipped. Each new record gets its line in `art/vectors/CATALOGUE.md` with its source (P17-33 needs it).

**Save.** None. Today's ids stay valid.

**Tests and acceptance.** A sheet of 24 women and 24 men, mixed, at 48 and 120 px: the owner, and later testers, name each one; aim for 9 in 10 right. No two of the six faces look like the same person. The first hour stays at or under 10 MB of portraits (P17-31). Painting a face is no slower. `portrait`, `art`, `assets` tests; `look.spec.js`. Men's portraits are unchanged, pixel for pixel.

**Out.** Who is a woman (P17-42), the choices in the editor (P17-41), new men's faces.

**Brief.** `js/art/portrait/rig.js` (`studyOf`, `MASCULINE`, `baseOf`), `js/art/portrait/drawn.js` (`feminine`), `js/art/figures.js`, `art/vectors/faces` and `hair`, `tools/stonebridge-art/pipeline/`, `scripts/lighten-vectors.js`, `scripts/portrait-load.js`.

**Done** (9.37.0).
- **Samples** of three directions were drawn; the owner picked (2027-01-02): direction A, with C's narrower jaw and fuller lips, and a gentler brow.
- **Nine faces** in place of three: six by the face's shape, a weathered one for about one in five of the women you meet, and two old ones. All are made from the game's own earlier faces, repainted in code.
- **Eyes and lips on every skin.** Each woman's record keeps them apart, so they show on the darkest skins too. A frown, a smile or a grim look pulls less at them than at a man's face.
- **Four hairstyles:** bob, over the shoulder, low knot, wrapped braid; on the face and on the figure, from the front, the side and behind. The editor offers them to women. *Randomise* gives them to women only.
- **Earrings, a ribbon, a comb:** a row *Small things* in the editor, for a woman. None is on until chosen. The ribbon has the cloak's colour. A look without any is saved exactly as before.
- **Step 5 is not built.** With the new faces and hair the figure reads as a woman's; its shoulder and waist stay as they were.
- **The men are unchanged:** 780 pictures of portraits and figures from before and after are the same, pixel for pixel.
- **First hour:** 8.4 to 10.0 MB of faces by kingdom (the most, 9.97 MB, in Valedorn; 7.3 to 8.7 MB before). Painting a woman's face takes about 102 ms where it took 161 ms; a man's is the same.
- **Left for the owner and testers:** naming the 48 faces of the mixed sheet (aim: 9 in 10 right).

---

### P17-41 · A man or a woman (M) — Needs P17-40

**Problem.** The creator offers Man, Woman and *Unspecified*, and starts on *Unspecified*, which draws a man. All three are offered the same features, so a man can have two braids or a crown braid and a woman a forked beard.

**Outcome.** You choose a man or a woman first. Every feature offered then suits that choice.

**Build.**
1. **Two choices, as two pictures** at the top of *Your look*: a man and a woman (D-P17q). *Unspecified* goes from the creator, the rules and the types. A look or a save without a valid choice reads as a man, which is what it was drawn as.
2. **The recommended start and *Randomise*** use either, evenly. Today the recommended captain is always *Unspecified*.
3. **Lists of their own** in `data/character.js`: each hair style, face, marking and small thing says whether it is for men, women or both. The agent's default, for the owner to correct:

| For | Hair | Other |
|---|---|---|
| Both | Short, curls, long, tied | All eyes, noses, mouths, face shapes and markings |
| Men | Crop, side part, fringe, receding, bald | All beards |
| Women | Half up, waves, bun, braid, two braids, crown braid, and P17-40's new ones | Earrings, ribbon or comb; no beard rows |

4. **Changing your mind:** switching keeps the skin, colours, eyes and name, and turns a feature the other does not have into its nearest one. Switching back brings the first look back, until you leave the page.
5. **Randomise, and the faces made for people** (`randomLook`, `cultureFace`) draw only from the right list. For women, a frown, a sneer or a scowl is chosen, not drawn by chance.
6. **Words:** every line that speaks of the hero uses the choice. Read the texts for a hero called "they" or given no word at all, and mend them.
7. The hero's page shows the same lists, and the man or woman choice stays as it was made.

**Save.** `character.gender` is `man` or `woman`; `sanitize` reads anything else as `man`. No migration (D-P10g).

**Tests and acceptance.** For both choices, 200 random looks hold only features from the right list. Switching there and back gives the same look. No text or type says *unspecified*. `character`, `art-ui`, `portrait` tests; `startup` and `look` specs on both screens, where every row still fits.

**Out.** Any difference in rules: a man and a woman have the same strength, price and chances.

**Brief.** `js/character.js` (`GENDERS`, `defaultLook`, `sanitizeLook`, `randomLook`), `js/ui.js` (`renderCreator`, `lookEditor`, the draft at `gender: 'unspecified'`), `data/character.js` `appearance`, `index.html` `#heroGender`, `types/crownless.d.ts`.

**Done** (version at merge).
- **Two pictures** at the top of the look's step, a man and a woman. *Unspecified* is gone from the creator, the rules, the types and the texts.
- **Chance, evenly:** the recommended captain is a man or a woman. *Randomise* draws either until you have picked one, and then keeps it: otherwise it would undo a choice you made.
- **Lists of their own** in `data/character.js`: `for` (men, women, or none for both) and `near` (what it turns into on the other). Nine hair styles for men, fourteen for women; all beards for men; the small things for women. Faces and markings are for both.
- **Changing your mind:** skin, colours, face, markings and name stay. Each keeps their own hair, beard and small things, so going there and back gives the first look, until the creator is left.
- **The hero is always from the right list**, in the creator, on the hero's page and in a save: a man saved with a braid has his hair tied, a woman saved with a beard has none.
- **Faces by chance:** no grim, sneering or scowling woman unless chosen. This holds for the women the game makes too: a few look thoughtful where they frowned.
- **Words:** the texts speak to the hero as *you*. Two did not fit a woman and now do: *Lady* on the ladder of what you could become, and *A captain can become a queen* in the Journal.
- **No rule differs:** a man and a woman begin the same in everything but the look.
- **The recorded map days** are compared with the hero's new word read as the old one; the recordings are as they were.

---

### P17-42 · Women in the world (M) — Needs P17-40 and P17-41; step 4 question 12

**Problem.** The people you meet already are men or women in the data: 16 of 38 lords, about half of the townspeople, three companions. But they are drawn with the features of P17-40's problem, so many women are not seen as women.

**Outcome.** Everyone you meet is plainly a man or a woman, on the street, in a conversation, in lists and in battle, and their name and words agree with it.

**Build.**
1. Every person made by the game (townspeople, lords, companions, recruits, rivals, the people of the six openings) takes a face, hair and small things from the lists for a man or a woman (P17-41). The same person keeps the same face everywhere.
2. Go through the named people by hand: each one's face, hair and dress against their name, work and words. Write down who changed.
3. **Everyone has it in the data.** Townspeople say `female` today or nothing. Each person says which; a missing one is an error, so nobody is a man by accident.
4. **Soldiers, only after question 12.** If the answer is yes: women among the recruits of every kingdom, in name and looks only. The draw for it uses a stream of its own, so the same seed gives the same battles. If no: only the two troops that have women now get the new faces.
5. Small portraits in lists and the small figures in battle show it too: hair and outline, not only the face.

**Save.** A soldier's kept portrait code (`m-…`, `f-…`) gets new values for women; old ones are read as they are.

**Tests and acceptance.** A test reads every person: gender given, features from the right list, words that agree. A sheet of every named person, looked at. Battles of the same seed are the same before and after steps 1 to 3. `women-soldiers`, `troops`, `opening-faces`, `art-town` tests; `village`, `settlement` and `six-openings` specs.

**Out.** New characters, new troops, new rules for who may hold land or marry.

**Brief.** `js/art/ui.js` (`lordLook`, `speakerLook`, the soldier's `portrait`), `js/art/town.js` (`personLook`), `js/art/figures.js` (`townLook`, the troop look), `js/soldiers.js` (`portraitFor`, `fresh`), `js/content.js` 567, `data/town_hubs.js`, `data/world_map.js`, `data/companions.js`.

---

### P17-T · Acceptance, milestone M12 (M–L) — Needs every accepted task

**Build.**
1. The first hour again, with P17-00's script: still within §3 after Parts B to E.
2. The full Node and browser suites, and the slow files the phase touched (`gate-d-campaigns`, `battle-parity`, `campaign-bots`, `world-sim`), with the owner's yes for the long ones.
3. Phase 16's phone suite: no scene slower than at 9.10.2 beyond noise.
4. The review's 29 issues, one by one: fixed, partly, dropped, with proof (§11's table).
5. Every open number from the time-boxed tuning, listed.
6. **The owner's play**, on a PC and a phone. M12 is the owner's word.

**Out.** Publishing, tagging and store pages, unless the owner asks in so many words.

---

## 11. Every issue and its task

| Review | Issue | Task |
|---|---|---|
| PT-01 | Cards cover live combat | P17-02, P17-08 |
| PT-02 | The first fight teaches nothing | P17-08 (and P17-07) |
| PT-03 | First goal hidden on phones | P17-03 |
| PT-04 | Cards cover the button they name | P17-02 |
| PT-05 | Storming a fort | P17-18 |
| PT-06 | "null" on the Party screen | P17-01 |
| PT-07 | Credits and art records | P17-33 |
| PT-08 | — | Left aside by the owner (D-P17a) |
| PT-09 | Odds for large battles and sieges | P17-19 |
| PT-10 | Small battles too short | P17-07 |
| PT-11 | No difficulty choice | P17-20 |
| PT-12 | The ending is one paragraph | P17-29 |
| PT-13 | The sandbox has no finish | P17-30 |
| PT-14 | Six kingdoms, one opening | P17-17 (and P17-06) |
| PT-15 | Desktop wastes its screen | P17-22 |
| PT-16 | The C reads as an O | P17-14 |
| PT-17 | Three kinds of lettering | P17-14 |
| PT-18 | Two navigation bars | P17-15 |
| PT-19 | Touch controls on a PC | P17-15 |
| PT-20 | No rebinding, no gamepad | P17-24, P17-25 |
| PT-21 | Waiting starves you | P17-12 |
| PT-22 | Slow travel | Left as it is by the owner (D-P17l) |
| PT-23 | Land barely pays | P17-27 |
| PT-24 | Phone picture and large text | P17-23 |
| PT-25 | Heavy portrait downloads | P17-31 |
| PT-26 | No offline play | P17-32 |
| PT-27 | Blind recruiting | P17-13 |
| PT-28 | Realm screens are walls of text | P17-28 |
| PT-29 | Quest people hard to find | P17-13 |
| PT-30 | Sound | P17-21 |
| §3 | Creation is one long page, nothing recommended | P17-04 |
| §3, owner | The first quest is not guided enough; no skip for a new player | P17-04 to P17-11 |
| §7 | Wrong and broken words; labels, faces, tolls, the Captured card, hidden scenes | P17-01 |
| §7 | The Farmhand's purse | P17-06 |
| §7 | Visual faults | P17-26 |
| §8.1 | Timed parry undecided | Decided (D-P17k); P17-08 |
| §8.4 | Services end in a list on a dark panel | P17-22 |
| §8.6 | Few scenes after the second quest | P17-29 |
| §8.7 | Land and politics unseen early | P17-10, P17-28 |
| §9 | Plain warning of a likely defeat | P17-12 |
| §9 | Trade is explained only in help | P17-09 (food), P17-11 |
| §9 | Levels 10 to 30 | P17-30 |
| §10 | The whole repository is published; no iPhone test | P17-32, P17-35 |
| §11 | Colour-blind shapes, hold or press | P17-24 |
| §13 | Font credit, privacy, share description | P17-32, P17-33 |
| §14 | Save promise, feedback, other browsers | P17-34, P17-35 |
| §17 | Watched plays, hand-played late game | P17-16, P17-36 |
| First tester, 1 | No tap to walk in the drill | P17-37 |
| First tester, 2 | Button text gets selected on a phone | P17-38 |
| First tester, 3 | The colour picker closes itself on an iPhone | P17-39 |
| First tester, 4 | Women look like men; features not split; people met | P17-40, P17-41, P17-42 |

---

## 12. Not in this phase

- **The game's name** (D-P17a).
- **Stores, packages, a demo, trailers, key art, achievements, cloud saves, age ratings** (R-01 to R-03 stay deferred until the owner says).
- **Other languages.** The texts of Part A are kept in `data/`, so a later task can translate them.
- **New systems:** ageing, new ranks, new troops, new siege engines (D-P17i).
- **A one-handed phone layout,** and playing upright.
- **More company stories** (veterans who speak, names on graves). A good idea from the review's §8.5, for a later phase.
