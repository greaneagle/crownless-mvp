# Crownless: playtest, critique and market review

**Build:** 9.10.2 "Fields from the Land" (commit `6e8627b`) · **Date:** 25 December 2026
**Reviewer:** Claude (an AI agent), working as playtester, critic, market analyst and producer
**Changes made to the game:** none. This file is the only thing added.

---

## Contents

1. [The verdict](#1-the-verdict)
2. [How it was tested, and what was not](#2-how-it-was-tested-and-what-was-not)
3. [The first hour, as a new player](#3-the-first-hour-as-a-new-player)
4. [What is already good](#4-what-is-already-good)
5. [Issues that should block a beta](#5-issues-that-should-block-a-beta)
6. [Major issues](#6-major-issues)
7. [Text, story and polish issues](#7-text-story-and-polish-issues)
8. [Critique, system by system](#8-critique-system-by-system)
9. [Balance and economy](#9-balance-and-economy)
10. [Performance, size and stability](#10-performance-size-and-stability)
11. [Accessibility and options](#11-accessibility-and-options)
12. [Market fit](#12-market-fit)
13. [Legal and store readiness](#13-legal-and-store-readiness)
14. [What beta needs](#14-what-beta-needs)
15. [What release needs](#15-what-release-needs)
16. [Recommended roadmap](#16-recommended-roadmap)
17. [A human playtest plan](#17-a-human-playtest-plan)
18. [Risks](#18-risks)
19. [Decisions only you can make](#19-decisions-only-you-can-make)
20. [Issue checklist](#20-issue-checklist)
21. [Sources](#21-sources)

---

## 1. The verdict

**Crownless is a strong, unusually deep alpha. It is not a beta yet.** What stands between them is not more systems. It is the first hour, readability, sieges, and the fact that strangers have not played it.

The engine is stable and fast. The simulation is richer than most small games in this genre. But a new player meets it through instructions that cover the fight they describe, a first battle that ends before it teaches anything, and, in some starts on a phone, a first destination hidden behind the interface. Most people who would love day 60 will not get past minute 10.

### The five things that matter most

1. **Fix the first hour.** Help cards cover live combat and the buttons they tell you to press. The first fight lasts about six seconds (§5, PT-01 to PT-04).
2. **Fix storming a fort.** Under the default order the company stands at the wall and dies. Fought attacks won 0 of 10 in simulation, and the project's own notes record 0% since 6.13.0 (PT-05).
3. **Get strangers playing now.** Hand testing is officially deferred, and `docs/PENDING-CHECKS.md` holds 454 lines of checks. No automated test can tell you whether the game is fun.
4. **Change or clear the name.** A different game called exactly *Crownless* already has a Steam page. There is also *The Crownless*, a medieval sandbox RPG with a browser demo (PT-08).
5. **Settle how the art was made.** The in-game credits are not accurate today, and the answer affects your Steam page, your audience and possible publishers (PT-07).

### Scorecard

These scores are my judgement, against what a paying player expects from a finished indie game.

| Area | Score | In short |
|---|:---:|---|
| Depth of systems | 9/10 | Remarkable for the size of the project |
| Large battles | 7/10 | 200 fighters, smooth, formations matter |
| Small and early battles | 4/10 | Too short to read or influence |
| Sieges | 2/10 | Attacking does not work in practice |
| First hour | 4/10 | Good story hook, poor teaching |
| Interface and readability | 5/10 | Honest and clear in words; cramped and text-heavy in layout |
| Portraits | 8/10 | The game's best visual asset |
| Overall look | 6/10 | Painted art, pixel lettering and flat panels disagree |
| Writing | 7/10 | Tidy and dry; a few broken lines hurt it |
| Late game and endings | 5/10 | Deep mechanics, weak payoff |
| Sound | not scored | I cannot hear it. It is all synthesized, and the README calls it a placeholder |
| Stability and saves | 9/10 | No crash or console error in any session |
| Performance | 8/10 | Very good, including your phone reports |
| Accessibility | 6/10 | Strong basics, few options |
| Commercial readiness | 2/10 | No store page, demo, trailer, packaging or clear name |

**Where it stands:** late alpha for technology and content, early alpha for player experience, and pre-production for the commercial side.

---

## 2. How it was tested, and what was not

I am an AI agent. I played through a real browser with real mouse, keyboard and touch input, and used scripts and the repository's own simulation tools for the rest. I can judge clarity, flow, bugs, numbers and layout well. **I cannot feel whether a sword swing is satisfying, and I cannot hear.** Treat my comments on "feel" as informed guesses to check with people.

### Played by hand

| Session | Screen | What I did |
|---|---|---|
| Hrothmark, Unhorsed Traveller | 1280×720 | Days 1 to 10: opening, letter quest, hiring, a contract, a 7-day wait, Eastwatch, the Broken Seal packet, a hopeless fight at a Reaver Hideout, capture and release |
| Valedorn, Farmhand | App browser | Opening up to the first fight |
| Saltreach | 812×375 (phone size) | Opening up to the first fight, then larger battles |
| Vessaro, Impoverished Noble | 1280×720 | Boosted to level 25 with debug tools: gear, an archery tournament, two practice siege assaults, the Realms screens |
| All six kingdoms | Desktop and phone size | First map view and where the first destination appears |
| Late game, set up with debug calls | 1280×720 | A land grant, the Fief and Allegiance tabs, one ending panel |

### Run by script

| Check | Result |
|---|---|
| `npm test` | 1,474 of 1,474 passed |
| Type check | Passed |
| Lint on `js data scripts tests` | 2 old warnings, no errors |
| `npm run lint` from the main folder | **Fails now**: it trips over a second `biome.json` in `.claude/worktrees/cool-cohen-129c31`. The game's code is fine |
| Odds against fought results | See §9 |
| Story played by bots, 2 runs | Both reached an ending, on day 52 and day 72.5 |
| Economy, trade, world and levelling labs | Short runs; see §9 |
| Save exported on desktop, imported at phone size | Worked first time |
| Tap size, contrast, unnamed buttons, keyboard focus | Clean on the screens checked |

### Not tested

Please do not read silence as a pass on any of these.

- Main quests 3 and 4 by hand, and the parley scene. I only opened one ending panel directly.
- Earning a fief, vassalage or a crown through play; marriage; founding a realm.
- A real siege on the campaign map. I played practice assaults and ran simulations.
- Caravan escorts, melee tournaments and companions, including Mara.
- Sound and music by ear.
- A real phone. I cite your own two phone reports instead, and say so.
- Firefox, Safari and any iPhone.
- The slow test suite and the browser test suite. Your 9.10.1 notes record 528 passed, 13 skipped and 9 failed; one failure is old and known, and the rest are explained or fixed there.

---

## 3. The first hour, as a new player

This is a diary of the Hrothmark and Saltreach starts. It matters more than any other section, because it is all most players will ever see.

**Title screen.** Clean and quick, about 3.6 MB to load. Then I read the logo as "OROWNLESS". The pixel font's C looks like an O.

**Character creation.** Generous: six kingdoms, five origins, face, hair, colours, attributes. The live portrait is a real pleasure. But it is one long page, *Begin* is always active, and nothing recommends a first choice.

**The opening scene.** A good hook: someone is in trouble, and a stranger asks for help. The writing is short and confident. Then small cracks appear. The quest giver is labelled "Traveller" in their own village. Two replies, "I'll see to it" and "Goodbye", do the same thing.

**"Enlist men."** A card tells me to hire. It sits on top of the *Recruit soldiers* button.

**The map.** Handsome, with a living world on it. On a phone, in the Hrothmark start, the place I was told to visit was under the status text. In the Vessaro start it was under the bottom buttons. In the Saltreach start (Calder) it sat five pixels above them, and my tap opened *Company* instead.

**The first fight.** One card pauses the game. The next ones do not: "strike", "block", "hold them together" appear in the middle of the screen, over me and the enemy, while the enemy hits me. The fight ended in about six seconds. I had been taught four things and practised none. The text also said we were "In the lists.", which is a tournament ground. We were rescuing someone at a mill.

**After the fight.** A nice story line about a returned horse plays behind the Victory window, dimmed.

**The first contract.** Much better. The board tells me the odds, the distance and the pay. The band I had come to hunt then "blocks the way" and offers to let me pass for a toll.

**Seven days of waiting for recruits.** I pressed Wait, and my food ran out on the way without the wait stopping.

**The Reaver Hideout.** The game was very honest: 14 Reavers, 15 more nearby, about 10% to win. I fought anyway, lost in 25 seconds, and was let go near a town minus 20% of my crowns and my sword. That is a fair and well-explained defeat.

**Would I keep playing?** As a fan of the genre, yes, because of the contract board, the named soldiers and the world. As a curious stranger, probably not. By minute ten I had seen a confusing fight, a hidden destination and the word "null" on my party screen.

---

## 4. What is already good

These are the reasons the game deserves the work. Protect them.

- **Scale.** Two hundred fighters on the field at a steady 60 fps on my test PC, in a browser, with formations, divisions and flanking.
- **It tells the truth.** Odds, distance and pay are shown before you commit. Oath-breaking lists exactly what you lose. Few games in this genre are this fair to the player.
- **Named soldiers.** Each has a face, a trait, a record and a place on the roll of honour. This is the emotional heart of the game and it is under-sold.
- **Portraits that change with gear.** The strongest art in the project.
- **A living world.** In one 60-day run without a player there were 3 wars, 4 field battles, 2 forts taken, a marriage, 3 deaths and new treaties, and every consistency check held.
- **Real careers.** Mercenary, merchant, mill owner, vassal and ruler all exist and connect.
- **Fair defeat.** You lose some money and gear, not the game.
- **Orders while time stands still.** The tactical view (Tab or M) freezes the battle while you direct each group. It is excellent, and the first hour never mentions it. Many players would call it the solution to hectic fights.
- **A rival who remembers.** They taunt you after a bout.
- **Small touches.** *Your points would unlock…* hints; plain help pages; a guard against playing one save in two tabs.
- **Saves you can trust.** Autosave, backup, export, import, and moving a game from PC to phone.
- **Clean engineering.** 1,474 fast tests, repeatable simulations and careful records. This lets you fix things quickly and safely.
- **No accounts, no trackers, no purchases.** That is a selling point today.

---

## 5. Issues that should block a beta

**Severity.** *Blocker*: do not invite the public until fixed. *Major* (§6): fix during beta. *Polish* (§7): fix before release.
**Size** is a relative guess at scope: S is a small, local change; M touches several screens or rules; L needs design work.

### PT-01 · Help cards cover live combat · Blocker · M
- **What happens:** cards such as "A miss costs time" and the block and hold prompts appear in the middle of the battlefield and do not pause the fight. They hide the hero and the enemy, on desktop and phone.
- **Why it matters:** the player is punished while reading advice about not being punished.
- **Where:** `js/tips.js:238`. By design, "only the first pauses the fight".
- **Fix:** pause for every lesson in the first fight. In later fights, show one line at the edge of the screen, or save the card for the result.
- **Done when:** no card ever overlaps a living fighter while time is running.

### PT-02 · The first fight is over before it teaches anything · Blocker · M
- **What happens:** about six seconds from contact to victory, with four lessons queued.
- **Fix:** make the first fight a staged lesson: one weak enemy to strike, one slow swing to block, then the rest of the band to order your men against. Each step waits for the player to do it.
- **Done when:** five out of five new players have attacked, blocked and given one order by the end, and can say what each does.

### PT-03 · On a phone, the first destination can be hidden · Blocker · S
- **What happens:** at 812×375, Hrothmark's first target (Hrothgard) is under the status text. Vessaro's (Vessara) is under the bottom buttons. Saltreach's (Calder) is 5 px above them. With the first card open, the target is covered in **all six** starts on a phone, and in two of six on desktop (Vessara and Calder). *Centre* does not help. Zooming in twice does.
- **Fix:** when a goal is set, frame the hero and the goal inside the free area between the panels.
- **Done when:** all six starts show the target clear of every panel at 812×375 and 1280×720. This is easy to automate.

### PT-04 · Cards cover the button they tell you to press · Blocker · S
- **What happens:** "Enlist men" covers *Recruit soldiers* on the *More in town* page. The first-battle card covers *Fight*. That card also describes Balanced, Simulate, Defensive, Aggressive and Custom, and none of those are on the screen at that moment.
- **Fix:** anchor each card beside its target, highlight the target, and never mention a control that is not visible.
- **Done when:** a test checks that no card overlaps the control it names.

### PT-05 · Storming a fort does not work · Blocker · L
- **What happens:** in a practice assault with the default *Follow* order, the company stands still or piles up against solid wall and is speared through it. Ordered to *Charge*, they used the ladders but lost all 15 men for 5 kills. A level-25 hero in good gear died in about 16 seconds.
- **In numbers:** 10 simulated attacks were quoted at 18% and won 0, both fought and auto-resolved. `docs/PHASE-12-VALIDATION.md:372` also records fought attacks at 0%. This is one fixed scenario with a bot, so treat it as a warning light and not a full measurement.
- **It contradicts the help page:** `data/help.js:79` says "Your infantry go for the ladders".
- **Why it matters:** taking a castle is the fantasy of this genre. It is also the gate to your late game.
- **Fix:** give sieges their own default order that sends men to ladders and gate. Stop spears reaching through solid wall. Show ladders and gate on the field with markers. Then rebalance.
- **Done when:** a well-prepared attacker with clear superiority wins most of the time without giving a single order, and the quoted odds match.

### PT-06 · The word "null" on the Party screen · Blocker · S
- **What happens:** *Party → Soldiers* prints "null" above the soldier list for every company with no veterans yet. That is every new player.
- **Cause:** `officersBlock()` returns `null` and `js/ui.js:3279` passes it straight to `replaceChildren()`, which prints it as text.
- **Fix:** leave out empty blocks. Then search for other `replaceChildren` calls with optional parts.
- **Note:** 1,474 tests miss this. A simple check for "null", "undefined", "NaN" and "[object" in the visible text of every screen would catch this whole family of bugs.

### PT-07 · The credits and art records are not accurate · Blocker for any store page · S to fix, M to decide
- **What the game says:** no third-party fonts are used, and everything is drawn in code (`data/help.js`, Credits).
- **What ships:** the Pixelify Sans font, under the Open Font License, is in `fonts/`.
- **What the records say:** `docs/ASSETS.md` says "Nothing generated ships" and "none shipped" for fonts. But `tools/stonebridge-art/pipeline/P14-09-SOURCES.md` lists ChatGPT ImageGen pictures as the sources for tracing: base heads (`oval-base-clean`, `man-base-clean`), feature donors for eyes, noses and mouths, `hair/waves`, `hair/double-braid`, `gear/circlet` and `gear/veil-circlet`. So the painted portraits, your best visual asset, start from AI pictures. I did not trace every one of the 86 portrait records to its source.
- **Why it matters:** players and Valve both ask. A wrong statement does more harm than an honest one.
- **Fix:** credit the font, correct `ASSETS.md`, and list the origin of every one of the 86 traced portrait records. See §13 for the disclosure question.

### PT-08 · The name is taken · Blocker for any store page · Your decision
- *Crownless*, an indie fantasy MMORPG by HolyTrinityGames, already has a Steam page (release to be announced).
- *Crownless: Reignfall*, an open-world RPG whose text says "every kingdom has fallen", is also on Steam as coming soon.
- *Crownless Abyss*, a roguelite, is on Steam as coming soon.
- *The Crownless* by NightMoonGamess on itch.io calls itself a medieval sandbox RPG and has a playable browser version. If that one is not yours, it is the closest clash of all.
- **Why it matters:** search, word of mouth and possibly trademark. You would be competing for your own name.
- **Fix:** choose a distinctive name, or at least a strong subtitle, before making a store page, trailer or social account. Have a professional check trademarks. I have not done a legal search.

---

## 6. Major issues

| ID | Issue | What I saw | Suggested direction | Size |
|---|---|---|---|:---:|
| PT-09 | **Quoted odds are wrong for large battles and sieges** | A 49 v 64 battle was quoted at 33%. It was won 6 of 6 when fought at size 40, and 3 of 6 at size 100. Siege attack: quoted 18%, won 0 of 10 | Honest odds are your best feature, so correct these two cases first. Show a range such as "risky" where the model is weak | M |
| PT-10 | **Small battles are too short** | A 7 v 4 fight was a 12-second walk and then about 5 seconds of contact. It was won although my hero landed none of 4 blows (scripted input, so partly my fault) | Start closer. Slow the first clash. Make the hero's work visible: a summary of what *you* did | M |
| PT-11 | **No difficulty setting** | The repository's bots show a careful player beaten in 23% of starts by day 3 and 50% by day 7, and a casual one in 71% and 90%. The late game may be too easy | Three presets that change enemy numbers, losses and prices. This was ruled out for Phase 12; I would reopen it | M |
| PT-12 | **The ending is one paragraph in a small box** | After 50 to 70 days of story you get a dimmed map, a text panel, and a button that says "Return to the March" | A full-screen painted scene, what became of the people you met, your company's roll of honour, and your statistics | M |
| PT-13 | **The sandbox has no finish line** | Your hero never ages or dies, and nothing says "you won" | Named ambitions: unite the realm, found a dynasty, retire rich. Each with its own epilogue | L |
| PT-14 | **All six kingdoms open with the same story** | Only names and colours change | Keep one shared plot, but give each kingdom its own first scene, first fight ground and first helper | L |
| PT-15 | **Desktop wastes its screen** | Hero and Party sit in one 540 px column with about 1,690 px of scrolling on a 1280 px screen. Town, village and recruit screens are mostly empty | A two- or three-column desktop layout: character, details, comparison | L |
| PT-16 | **The heading font is hard to read** | "OROWNLESS", "Oompany", "Oentre" | Change the C or change the font. This is your logo | S |
| PT-17 | **Three lettering styles that do not belong together** | Pixel headings, system sans, Georgia on the map and in Settings, over painted portraits | Pick one display face that suits the painted look, and one reading face | M |
| PT-18 | **Two sets of navigation** | Party and Journal at the top, Company, Hero and Journal at the bottom | One bar, one name for each place | S |
| PT-19 | **Touch controls are drawn on desktop** | The joystick and big buttons cover part of the battlefield on a PC. Text says "tap" | Show them only after a touch | S |
| PT-20 | **No key rebinding, no gamepad** | Nothing in Settings, and no gamepad code | Rebinding for beta. Gamepad before Steam, for Steam Deck | M |
| PT-21 | **Waiting can starve you** | A 7-day wait ran food to 0 without stopping | Warn first, and stop the wait when food falls under a day | S |
| PT-22 | **Travel feels slow by default** | A 5.6-hour ride took 22.8 real seconds on Relaxed. Normal is four times faster | Speed up when nothing is near, and slow down when something is | S |
| PT-23 | **Owning land barely pays** | Fernley: +22 crowns a *week*. The bots earned about 54 crowns a *day* from contracts | Make land worth it in money, soldiers or influence, and say which | M |
| PT-24 | **Phone picture is letterboxed** | 662 of 812 px used. Fighters are tiny. With *Larger* text, less than half of the Party screen's height is left for content | Use the full width. Hide the bottom bar inside sheets | M |
| PT-25 | **Heavy portrait downloads** | About 34 MB of data (before compression) in one session, nearly all portraits. `hero.json` alone is 2.3 MB | Load only what is seen, trim precision, split the hero file | M |
| PT-26 | **No offline play** | It installs to the home screen but has no service worker | Add one, or package the game | S |
| PT-27 | **Recruiting is blind** | Recruit buttons give no stats or description | Role, strengths, wage and upgrade path on each | S |
| PT-28 | **Late game is walls of text** | The Realms screens are long lists | A political map, a family tree, and one "what needs you" list | L |
| PT-29 | **Quest people are hard to find** | Oswin, who gives a main quest step, is under *More people* | Put people with a quest first, with a mark | S |
| PT-30 | **Sound is a placeholder** | 14 effects and 3 short loops, all synthesized | See §8.8. It affects trailers and reviews more than most features | L |

---

## 7. Text, story and polish issues

Each is small. Together they decide whether the game feels finished.

### Wrong or broken words

| What the player sees | Where | Fix |
|---|---|---|
| "In the lists." for the mill rescue, in the encounter, on the Prepare screen and in the result; the fight is staged in a fenced tournament ring | `data/quests.js:69`, `js/fields.js:797` | Its own field and its own words |
| "Tove of", "Rosa of" (seen); "Wenna of", "Serena of" by the same rule | `js/ui.js:3875` cuts "the Hearth" off the name | Cut only real titles |
| "7 Clansmans" | `js/autoresolve.js:283` and `:292` add an "s" to every name | Use the existing `plural()` |
| "1 soldiers" | `js/render.js:621` | Use a singular |
| "1 battles", "1 victories", "1 kills", "More men in about 1 days" | Soldier card; recruit screen (`js/party.js`) | Use a singular |
| "4 men" on phones, "4 soldiers" on desktop, for a company that includes women | `js/render.js:620` | One word |
| "· the story decides it", "Contract target 4" | Fort line; contract band | Say it in the world's terms |
| "Return to the March", "Beyond the March", "The Border March" | `js/ui.js:111`, `data/help.js:395`, credits, `manifest.webmanifest` | The game is now "six kingdoms"; retire the old name |
| "(test release) · AUTO-SAVES IN THIS BROWSER" always on screen | Footer | Move to Settings |

### Story logic

- **Farmhand start:** Edda says her purse pays for more men, but this origin already has three. No money and no hiring step follow.
- **Labels:** Edda, Old Brynja and Thora are all "Traveller" (`js/story.js:1004`, the default tag).
- **Faces:** "Old Brynja" and "Goodwife Edda" have young, masculine-looking portraits.
- **A band you were hired to hunt** "blocks the way" and offers to let you pass for a toll.
- **The hideout** says 14 enemies on one screen and "how many and how armed, unknown" on the next.
- **The "Captured" card** appears after you lose an archery contest.
- **The returned horse and a companion's line** play behind the Victory window.

### Visual polish

- Battle messages such as "Interrupted!" are drawn over the minimap. In the tactical view the banner covers the group buttons.
- "5 Second archers" is cut off in Orders.
- "Your company" overlaps town names on the map, and the hero hides villages.
- Forests have hard, straight edges.
- Stray square patches of turf lie in the Hrothgard street.
- A village is four small houses in an empty space.
- The archery contest shows health and "Enemies 4 · Wave 1/1" instead of your score and the time left.

---

## 8. Critique, system by system

### 8.1 Battles
**Works:** scale, formations, terrain, weapon variety, named soldiers falling and living.
**Does not yet:** the small fight, which is the one everybody plays first. It has a long walk, then a blur.
**Recommendation:** treat a 5 v 5 as its own product. Aim for 30 to 60 seconds with two or three clear decisions. Large battles are already close.
**Also:** timed parry is an experiment switched off by default. Decide whether it is the hero's skill move. If it is, teach it. If not, remove it.

### 8.2 Sieges
The rules are thoughtful: ladders by day, a ram by day three, a courtyard to hold. The execution fails (PT-05). Until it is fixed, consider offering only *Simulate* for attacks, with corrected odds. A missing feature is better than a broken promise.

### 8.3 The map and travel
The best "world" moment in the game. Bands, lords and armies move with purpose. Improve what draws the eye: your goal, dangers near you, and places you have never visited.

### 8.4 Towns
The walkable capitals look good, and the contract board is excellent. Most services still end in a list on a dark panel. One painted backdrop per service (inn, market, hall, stable) would lift the whole game cheaply.

### 8.5 Characters and people
The creator, the portraits and the soldier records are excellent. The company is where players will find their own stories, so push it further: let veterans speak, let a death be marked, let the player write a name on a grave.

### 8.6 Story
The sealed letter is a good thread, and the three endings set lasting politics. It needs different openings by kingdom, more scenes after quest 2, and a real finale (PT-12). The dialogue and quest files hold at most 24,000 words, code included. That is respectable, but thin for the 20-plus hours this genre expects.

### 8.7 Ruling and politics
This is where the game outgrows its rivals on paper. It is also the least visible part: 30 help cards, 22 help topics and long lists. Players will not find it alone. Bring it forward earlier, for example by letting the player see a grant of land happen to someone else.

### 8.8 Sound
I could not listen. By design it is 14 synthesized effects and 3 loops. For a commercial release this is the weakest production value on the list. Priorities: hits, blocks and deaths; crowd noise in large battles; a title theme; map, town, battle and siege music; short voice barks. Licensed libraries are enough for beta.

### 8.9 The interface
The words are clear and honest. The shapes are not: one narrow panel for everything. Read *Battle Brothers* and *Wartales* for how they show a company on one screen.

---

## 9. Balance and economy

**How to read this.** These come from bots and small samples. They show direction, not proof.

### Quoted odds against results

| Fight | Quoted | Won when fought | Runs | Reading |
|---|:---:|:---:|:---:|---|
| Lone hero, 1 v 3 | 54% | 55% | 20 | Good |
| Small, 6 v 6 | 90% | 100% | 20 | Good |
| Close, 7 v 8 | 82% | 100% | 20 | Slightly shy |
| Outnumbered, 6 v 11 | 11% | 10% | 20 | Good |
| Large and close, 49 v 64, size 40 | 33% | 100% | 6 | **Far too low** |
| Large and close, 49 v 64, size 100 | 33% | 50% | 6 | Low |
| Large veterans, 55 v 60 | 77% | 100% | 6 | Low |
| Siege attack | 18% | 0% | 10 | **Too high, and unwinnable** |
| Siege defence | 60% | 60% | 10 | Good |

At battle size 40 a larger enemy loses its advantage, because only part of it can fight at once. That means **the battle size setting changes the difficulty**. Correct the odds for it, or tell the player.

### Money

- **40 days, 3 bot campaigns:** about 54 crowns a day from contracts and 52 from spoils. The biggest cost was training (46), then hiring (21), wages (12) and food (10). The middle campaign had 65 crowns on day 15 and 331 on day 40. Money is tight and then eases, which is healthy.
- **Trade corrects itself well.** The best single trips net 480 to 500 crowns, but repeating one route for 30 days falls to between a loss of 28 and a gain of 11 crowns a day for a beginner. A travelling trader who knows every price makes about 49 a day as a beginner and 290 at top skill. This is a good design. The help pages explain it, but I saw nothing teach it during play.
- **Land** is the odd one out (PT-23).

### Progress

- A bot reached level 9 by day 29 and level 11 by day 60 in one run. The cap is 99. The repository's own estimate puts level 99 around day 1,050.
- **Concern:** at the Relaxed speed one game day takes 96 real seconds, so 1,050 days is 28 hours of map time before any fight. Few will see it. Make sure levels 10 to 30 hold the exciting unlocks.

### Early defeats

Your bots show defeats are nearly always fights the player chose. That is a good design result. But a new player does not know what a 30% chance feels like yet. In the first week, warn plainly: "You will probably lose this."

---

## 10. Performance, size and stability

| Measure | Result | Source |
|---|---|---|
| 150 and 200 fighters, desktop | Steady 60 fps, slowest frames about 17 ms | My test, headless Chromium on an RTX 2080 PC |
| Flagship Android (Zenfone), build 9.7.0 | 59 to 60 fps throughout | Your phone report, not measured by me |
| Budget Android (Motorola), build 9.7.0 | About 89 fps; 70 to 87 while the map moves; 50 on the Small field | Your phone report, not measured by me |
| First load to the title | About 3.6 MB | My test |
| Data in one session | About 34 MB before compression | My test |
| All portrait data | 44 MB, about 14.5 MB compressed | Measured from the files |
| Crashes and console errors | None in any session | My test |

This is a real strength, and the Phase 16 work paid off. Two open points:

- **iPhone is unknown.** Safari has stricter memory limits than Chrome. Test it before you promise mobile.
- **The published site contains the whole repository.** The deploy step uploads the root folder (`path: .` in the workflow), so design documents, tools and notes are public with the game. Publish a folder that holds only the game.

---

## 11. Accessibility and options

**Good already:** text size in four steps; reduced effects; health bars; separate music and effects volume; assisted aim; full keyboard focus; no small tap targets; no low-contrast text on the screens I checked.

**Missing, in order of value:**

1. Difficulty presets (PT-11)
2. Key rebinding
3. Colour-blind support. On the minimap and tactical view your men are green and teal dots and the enemy are red ones. That is the hardest pair for the most common kind of colour blindness. Use different shapes, or blue against orange
4. Gamepad
5. Hold or toggle choice for block
6. Languages (§12)
7. A one-handed phone layout

---

## 12. Market fit

### Who it is for

- **Core:** people who love *Mount & Blade*, *Battle Brothers* and *Kenshi*. They forgive rough graphics. They do not forgive shallow or broken systems. You have what they want.
- **Second:** strategy players who want a sandbox on a laptop, a Steam Deck or a phone.
- **Not a fit yet:** casual browser and mobile players. The start is too slow and wordy.

### Is there demand?

Yes, and it pays well for good games.

| Game | US price | Evidence of demand |
|---|---:|---|
| Mount & Blade II: Bannerlord | $49.99 | Over 5 million sold by March 2025 [1] |
| Wartales | $34.99 | 600,000 by May 2023 [2], over 1 million on Steam by November 2024 [3] |
| Kenshi | $29.99 | About 117,500 Steam reviews, about 96% positive [4] |
| Battle Brothers | $29.99 | About 29,300 Steam reviews, 87% positive [5] |
| Sands of Salzaar | $14.99 | Estimated 50,000 in its first week [6]. A top-down *Mount & Blade*-like, so the closest older comparison |
| Mount & Blade: Warband | $19.99 | Still sold 16 years on |
| Symphony of War | $19.99 | Squad battles, smaller scope |
| Warsim | $9.99 | Text-heavy, one developer |

Prices are Steam US list prices on 25 December 2026.

### Your most direct rival: *Sword & Banner*

You need to know this game. It is a 2D top-down sandbox that openly builds on *Mount & Blade*, by Bitrot Games. It has a free Steam demo now, and its page says Q1 2027 [7]. PC Gamer and GamingOnLinux have both written about it [8][9].

| | Sword & Banner | Crownless |
|---|---|---|
| View and look | Top-down pixel art | Top-down painted vectors |
| Setting | Fantasy, five races | Human, medieval, political |
| Battle role | Commander (tagged real-time strategy) | **You fight as the hero and command** |
| Languages | 13 | 1 |
| Platforms | Windows and macOS listed; the demo has a Linux build | Browser, including phones |
| Demo and store page | Yes | No |

**What this means:**

- The press attention shows the niche is alive.
- You cannot be "the 2D *Mount & Blade*". They will be first.
- Your honest differences are the hero in the battle, faces and names for every soldier, houses and marriages and oaths, and playing anywhere in a browser.

### The sentence to sell

> *Start with nothing. Lead men with names and faces. End as their king, or in a ditch.*

Lead with **people and politics**, not with the number of systems.

### Platform advice

| Platform | Advice | Why |
|---|---|---|
| **Steam, PC** | **Main target** | The buyers are there, and they pay $15 to $35 |
| **itch.io, browser** | **Use now** | Free, fast feedback, and the game already runs there |
| Steam Deck | At launch | A great fit once a gamepad works |
| Android and iPhone | After Steam | Good performance, but it needs its own first hour. Newer personal Google Play accounts must first run a closed test with 12 testers for 14 days [10] |
| CrazyGames, Poki | Not first | Built for instant play. CrazyGames allows 50 MB for the first load and Poki aims for under 8 MB [11][12]. You pass the first load; your pacing does not fit |

### Price and model

- **Recommended:** $14.99 in Early Access, with a rise at 1.0 if reviews support it. This is my judgement from the table above.
- **Early Access suits this game.** Wartales credited a well-run Early Access with clear roadmaps for part of its success [2].
- **Do not** add ads or in-game purchases. This audience punishes both.
- **Version number:** "9.10" tells a buyer the game is finished. Use 0.x in public.

### What sales could look like

This is simple arithmetic, not a forecast. It assumes $14.99 with a 10% launch discount ($13.49) and Steam's 30% share, before refunds, tax and regional prices. The first-week rates come from two published studies: a median near 10% [13] and higher figures of 15 to 23% depending on wishlists [14].

| Wishlists at launch | First-week sales | You receive, about |
|---:|---:|---:|
| 2,000 | 200 to 300 | $1,900 to $2,800 |
| 8,000 | 800 to 1,600 | $7,600 to $15,100 |
| 50,000 | 5,000 to 11,500 | $47,000 to $109,000 |

**Be realistic.** Roughly 20,000 games came to Steam in 2025. One estimate says about two thirds earned under $1,000 [15], and another counted more than 5,000 that did not earn back the $100 fee [16]. Good games in a hungry niche do much better, but only if people know they exist. **You currently have no store page, so nobody can wishlist you.** That is the most expensive gap in this report.

### Calendar that affects you

- Valve has cancelled the February 2027 Steam Next Fest because of a review backlog [17].
- The next is planned for **14 to 21 June 2027**. Register by **25 April**. Submit the demo and store page by **10 May** to be in the press preview [18]. Reports say Valve calls June a goal rather than a promise [19].
- A game may take part **once only**. If the demo is not ready, wait for October 2027.
- Steam reviews are slow at the moment, so submit early.

### Languages

English only. Your text is in data files, which helps, but sentences built from pieces ("{n} soldiers") are hard to translate. Fix that structure before translating. Then start with Simplified Chinese, German, Russian, French, Spanish, Polish, Turkish and Brazilian Portuguese. Your direct rival offers all of these.

---

## 13. Legal and store readiness

This is a producer's list, not legal advice.

| Item | Status | What to do |
|---|---|---|
| Name | **Clash** | PT-08 |
| Credits | **Inaccurate** | PT-07 |
| AI art disclosure | **Undecided** | See below |
| Font licence | Licence file is present | Credit it in the game |
| Licence for the repository | No licence file | Decide, especially if the repository is public |
| Privacy | No tracking | Write a short, honest privacy page. The stores ask |
| Age rating | Not done | Fill in the store questionnaires: medieval violence |
| Steam account, tax, fee | Not done | Start early. Valve says processing is slower than usual for new developers |
| Page description and share image | None in `index.html` | Add both, so links look good when shared |
| Terms for AI tools used | An old note exists in R-01 | Reopen it, since traced parts now ship |

### The AI question, plainly

- Steam's rules changed in January 2026. Tools used behind the scenes do not need disclosure. AI-made content that players see does, including art made before release [20][21].
- Portrait parts traced from AI pictures are likely to be asked about. Whether tracing counts is for Valve to say. **Ask them in writing, and disclose if in doubt.**
- **It can cost sales.** One study of 9,879 Steam games found that games with a disclosure had about 53% fewer first-month reviews than comparable games. The report on it warns that this is a correlation: budget, marketing and quality could not be separated cleanly [22].
- **It can cost a publisher.** Hooded Horse, a natural home for a game like this, is reported to refuse generative AI art [23].
- **Your options:**
  1. Disclose clearly and explain the process.
  2. Pay an illustrator to redraw the traced parts. There are 86 portrait records, so this is a real commission and not a quick job. Start with the base heads and feature donors, since the rest sits on them.
  3. Do both: disclose now, replace over time.
- I recommend **option 2 for portraits and store art**, because portraits are your best asset and the first thing a buyer will see.

---

## 14. What beta needs

By "beta" I mean: *strangers can play for ten hours without help, and you mostly fix rather than add.*

**Must have**

- [ ] PT-01 to PT-06 fixed
- [ ] The first hour watched with at least 10 people who have never seen the game, in two rounds
- [ ] Odds correct for large battles and sieges (PT-09)
- [ ] Three difficulty presets (PT-11)
- [ ] The main story finished by hand, by at least three people, in at least two kingdoms
- [ ] A fief, a marriage, a real siege and a crown each reached by hand at least once
- [ ] Every text error in §7 fixed, and the "null / undefined / 1 soldiers" screen check added to the tests
- [ ] The readable font (PT-16), one navigation bar (PT-18), no touch controls on desktop (PT-19)
- [ ] Waiting stops before starvation (PT-21)
- [ ] Better sounds for hits, blocks, deaths and victory
- [ ] Firefox, Safari and one iPhone tested
- [ ] A *Send feedback* button that copies the build, day, place and recent log. You already have most of this in Logs
- [ ] A promise about saves. Today old saves are ignored between versions. Beta players will not accept losing a 20-hour game
- [ ] **No new systems** until all of this is done

**Should have:** key rebinding, the desktop layout for Hero and Party, recruit descriptions, the fief rebalance, lighter portrait loading.

---

## 15. What release needs

**Early Access, on top of beta**

- [ ] Name cleared, store page live for months rather than weeks
- [ ] Trailer that shows a named soldier, a 200-man battle and an oath within 20 seconds
- [ ] Key art and capsule image by a professional
- [ ] A desktop package with saves in files, Steam Cloud and achievements. The planned R-02 trial is the right first step
- [ ] Gamepad and Steam Deck support
- [ ] A demo with its own ending: the opening quest plus about 10 days of freedom, with the save carrying over
- [ ] Real music and effects
- [ ] A public roadmap and a place to talk, such as Discord
- [ ] AI disclosure settled, credits correct

**Version 1.0, on top of that**

- [ ] Ambitions and epilogues (PT-13), and the full finale (PT-12)
- [ ] A different opening for each kingdom (PT-14)
- [ ] Sieges as a highlight, not merely fixed
- [ ] Six or more languages
- [ ] Colour-blind and gamepad options complete
- [ ] A tested late game: 20 or more people past day 150

---

## 16. Recommended roadmap

I give an order and exit tests, not durations. How fast it goes depends on how much testing time people can give, and I have no basis to guess that.

### Stage 1 · "The first ten minutes"
**Do:** PT-01 to PT-04, PT-06, PT-16, PT-18, PT-19, PT-21, and all of §7's text.
**Do not:** add anything.
**Exit:** 5 new players in a row reach their first contract without help, and can explain attack, block and orders.

### Stage 2 · "Battles worth fighting"
**Do:** PT-05, PT-09, PT-10, PT-11, core battle sounds.
**Exit:** testers choose to fight rather than simulate most small battles. A prepared siege is won.

### Stage 3 · Name, art and a store page
Can run beside stage 2.
**Do:** PT-07, PT-08, key art, first trailer, the Steam page, a small itch.io release.
**Exit:** people can wishlist the game.

### Stage 4 · Closed beta
**Do:** everything in §14. Invite 30 to 50 people from *Mount & Blade* and *Battle Brothers* communities.
**Exit:** half of testers return on a second day. The middle play session passes 40 minutes. No save lost.

### Stage 5 · Demo and Next Fest
**Do:** the demo, gamepad, desktop package.
**Decision point, before 25 April 2027:** if testers play the demo for less than about 20 minutes on average, skip June and aim for October. You only get one try. For scale, one 2022 study put the middle demo playtime at 18 minutes for modest earners and 38 minutes for strong ones [14].

### Stage 6 · Early Access, then 1.0
Follow §15. Launch when wishlists and beta feedback support it, not by date.

### What to cut or freeze

- More kingdoms, items or systems. You have 44 settlements, 42 troops and 27 quests. Depth of experience is the gap, not quantity.
- Further speed work, unless iPhone tests show a problem.
- Content packs. Keep them, but do not extend them before 1.0.
- The *Original* art mode, if keeping two looks costs you time.

### A word on how the project works

There were 589 commits in six weeks, with excellent records and tests. But the process rewards adding and measuring, and nobody is asked "was that fun?". Hand testing has been deferred since 1 December. **Lifting that rule is the single most useful decision in this report.**

---

## 17. A human playtest plan

### Round 1 · Five people, 45 minutes each, watched
Say only: "Play as you like, and think out loud." Do not help.

Write down when each of these happens:

| Moment | Goal |
|---|---|
| Presses *Begin* | Under 5 minutes |
| Knows where to go on the map | Under 30 seconds after the map opens |
| Lands a blow and blocks one on purpose | In the first fight |
| Gives an order on purpose | In the first or second fight |
| Takes a first contract | Under 20 minutes |
| Says "wait, what?" | Note every time, and where |
| Wants to stop | Note why |

### Round 2 · Five new people, after the fixes
Same script. Never reuse a tester for the first hour.

### Round 3 · Long play, 20 or more people at home
Ask for 5 hours over a week. Ask for the save file at the end.

**Questions to ask**

1. What were you trying to do when you stopped?
2. Tell me about one soldier by name.
3. Which fight do you remember, and why?
4. When did you feel cheated?
5. What did you never understand?
6. Would you pay $15 for this today? What would have to change?
7. Which game would you compare it to?

**If nobody can answer question 2, the strongest part of your game is not reaching people.**

### Devices to cover
A small laptop, a large monitor, Firefox, Safari on Mac, one iPhone, one cheap Android, and later a Steam Deck.

---

## 18. Risks

| Risk | Chance | Harm | What to do |
|---|:---:|:---:|---|
| New players leave in ten minutes | High | High | Stage 1 before anything else |
| *Sword & Banner* defines the niche first | High | Medium | Sell the hero, faces and politics; do not race them |
| Backlash over AI art | Medium | High | Accurate records, disclosure, human-made portraits and key art |
| Name dispute or confusion | High | High | Decide before the store page |
| Endless adding, no release | High | High | Freeze systems; use exit tests |
| Sieges stay broken | Medium | High | Simulate only until fixed |
| Next Fest slot wasted on a weak demo | Medium | High | The April decision point |
| Saves break during beta | Medium | High | Make a save promise and test it |
| Late game is dull or too easy | Medium | Medium | People past day 150, not only bots |
| Too much hangs on one owner's approval | Medium | Medium | Give trusted testers a voice |

---

## 19. Decisions only you can make

1. **The name.** Keep it with a subtitle, or change it? I recommend changing it.
2. **AI art.** Disclose, replace, or both? I recommend replacing portraits and key art, and disclosing until then.
3. **Hand testing.** Lift the deferral? I recommend yes, now.
4. **A system freeze** until beta? I recommend yes.
5. **Difficulty options.** Reopen the Phase 12 decision? I recommend yes.
6. **Saves.** When does the "old saves are ignored" rule end? I recommend at the start of closed beta.
7. **First platform.** I recommend Steam on PC, with a free browser demo on itch.io.
8. **Look.** Painted or pixel? I recommend painted, with a matching typeface.

---

## 20. Issue checklist

In the order I would do them.

| Order | ID | Issue | Severity | Size |
|:---:|---|---|---|:---:|
| 1 | PT-06 | "null" on the Party screen | Blocker | S |
| 2 | PT-04 | Cards cover the button they name | Blocker | S |
| 3 | PT-03 | First destination hidden on phones | Blocker | S |
| 4 | PT-01 | Cards cover live combat | Blocker | M |
| 5 | PT-02 | First fight teaches nothing | Blocker | M |
| 6 | §7 | Broken words and story logic | Polish, but do it now | S |
| 7 | PT-16 | C reads as O | Major | S |
| 8 | PT-21 | Waiting starves you | Major | S |
| 9 | PT-19 | Touch controls on desktop | Major | S |
| 10 | PT-18 | Two navigation bars | Major | S |
| 11 | PT-29 | Quest people hard to find | Major | S |
| 12 | PT-27 | Blind recruiting | Major | S |
| 13 | PT-07 | Credits and art records | Blocker for a store | S |
| 14 | PT-08 | The name | Blocker for a store | Decision |
| 15 | PT-05 | Storming a fort | Blocker | L |
| 16 | PT-09 | Odds for large battles and sieges | Major | M |
| 17 | PT-10 | Small battles too short | Major | M |
| 18 | PT-11 | Difficulty presets | Major | M |
| 19 | PT-30 | Sound | Major | L |
| 20 | PT-15 | Desktop layout | Major | L |
| 21 | PT-17 | One lettering style | Major | M |
| 22 | PT-20 | Rebinding, then gamepad | Major | M |
| 23 | PT-22 | Travel speed | Major | S |
| 24 | PT-24 | Phone picture and large text | Major | M |
| 25 | PT-23 | Land pays too little | Major | M |
| 26 | PT-25 | Portrait downloads | Major | M |
| 27 | PT-26 | Offline play | Major | S |
| 28 | PT-12 | A real ending | Major | M |
| 29 | PT-28 | Late-game screens | Major | L |
| 30 | PT-14 | Different openings | Major | L |
| 31 | PT-13 | Ambitions and epilogues | Major | L |

**Housekeeping:** `npm run lint` fails from the main folder while `.claude/worktrees/cool-cohen-129c31` exists (§2), and the website publishes the whole repository (§10).

---

## 21. Sources

Steam prices and store details were read from Steam on 25 December 2026. Sales and review figures are third-party reports or estimates, except where a company stated them. Sources marked † I read only as search results, not as full pages.

1. Bannerlord, 5 million sold: [Gematsu](https://www.gematsu.com/2025/03/mount-blade-ii-bannerlord-sales-top-five-million-dlc-expansion-war-sails-announced) †
2. Wartales at 600,000: [GameDiscoverCo](https://newsletter.gamediscover.co/p/wartales-how-did-it-sell-600k-copies)
3. Wartales at 1 million: [WN Hub](https://wnhub.io/news/stores-and-publishing/item-46302) †
4. Kenshi reviews: [Steam Statistics](https://steamstatistics.com/games/kenshi) †
5. Battle Brothers reviews: [Notebookcheck](https://www.notebookcheck.net/Praised-by-87-of-players-this-medieval-turn-based-RPG-is-back-at-its-lowest-price-on-Steam.1458046.0.html) †
6. Sands of Salzaar first week: [PC Gamer](https://www.pcgamer.com/chinese-open-world-rpg-becomes-a-steam-top-seller-english-coming-soon) †
7. Sword & Banner: [Steam page](https://store.steampowered.com/app/4574370/Sword_Banner/)
8. Sword & Banner coverage: [PC Gamer](https://www.pcgamer.com/games/strategy/upcoming-rts-sword-and-banner-tickles-all-the-mount-and-blade-loving-parts-of-my-brain-and-you-can-try-the-demo-right-now/) † (a search summary gives "first half of 2027" for its release, later than its Steam page)
9. Sword & Banner demo: [GamingOnLinux](https://www.gamingonlinux.com/2026/12/try-the-demo-for-sword-banner-a-pixel-art-mount-blade-meets-rts/)
10. Google Play testing rule: [Google Play Help](https://support.google.com/googleplay/android-developer/answer/14151465) †
11. CrazyGames limits: [technical requirements](https://docs.crazygames.com/requirements/technical/) †
12. Poki limits: [new requirements](https://sdk.poki.com/new-requirements) †
13. First-week conversion, median 10.5%, from GameDiscoverCo as reported by [Steam Page Analyzer](https://www.steampageanalyzer.com/blog/steam-wishlist-conversion-rates)
14. Conversion by wishlist count (2020 study) and demo playtime (2022 study): [How To Market A Game](https://howtomarketagame.com/benchmarks/)
15. Steam earnings in 2025, the 65.9% estimate: [Respawn](https://respawn.outlookindia.com/gaming/gaming-news/thousands-of-steam-games-fail-to-recoup-100-submission-fee) †. Estimates differ widely: [PC Gamer](https://www.pcgamer.com/games/with-over-13-000-new-games-on-steam-this-year-so-far-over-a-third-of-them-havent-even-made-enough-to-break-even-on-valves-submission-fee) † reported about 40% below the $100 fee partway through the year
16. Games that did not earn back the fee: [GamesRadar](https://gamesradar.com/games/over-5-000-games-released-on-steam-this-year-didnt-make-enough-money-to-recover-the-usd100-fee-to-put-a-game-on-valves-store-research-estimates) †
17. February 2027 Next Fest cancelled: [Valve's notice](https://store.steampowered.com/news/group/4145017/view/696530069632320391) † and [VideoCardz](https://videocardz.com/newz/valve-cancels-february-2027-steam-next-fest-following-surge-in-game-submissions) †
18. June 2027 Next Fest dates and rules: [Steamworks](https://partner.steamgames.com/doc/marketing/upcoming_events/nextfest/june_2027)
19. June described as a goal: [Nacionale](https://www.nacionale.com/en/articles/is-steam-next-fest-canceled-february-2027-june-2027-dates-why) †
20. Steam AI rules, January 2026: [PC Gamer](https://www.pcgamer.com/software/ai/steam-updates-ai-disclosure-form-to-specify-that-its-focused-on-ai-generated-content-that-is-consumed-by-players-not-efficiency-tools-used-behind-the-scenes/) †
21. The same: [Video Games Chronicle](https://www.videogameschronicle.com/news/valve-has-significantly-rewritten-steams-rules-for-how-developers-much-disclose-ai-use) †
22. AI disclosure and review counts, a Game Oracle study: [Notebookcheck](https://www.notebookcheck.net/Study-suggests-AI-is-hurting-video-game-sales.1328725.0.html)
23. Hooded Horse and AI art: [Kotaku](https://kotaku.com/hooded-horse-gen-ai-art-ban-4x-strategy-steam-2000658179) †

**Games already using the name:** [Crownless](https://store.steampowered.com/app/4398030/Crownless/) · [Crownless: Reignfall](https://store.steampowered.com/app/5011850/) · [Crownless Abyss](https://store.steampowered.com/app/2440030/Crownless_Abyss/) · [The Crownless on itch.io](https://nightmoongamess.itch.io/the-crownless)

**Repository records used:** `docs/PHASE-12-VALIDATION.md` (early defeats, siege record, level pace), `docs/PHASE-16-VALIDATION.md` (phone reports, test runs), `docs/PENDING-CHECKS.md`, `docs/ASSETS.md`, `art/vectors/CATALOGUE.md`, `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`.
