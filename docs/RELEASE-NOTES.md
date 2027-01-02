## v9.38.0 — A man or a woman (P17-41) · 2027-01-02

### New
- You choose a man or a woman from two pictures. Each is then offered hair of their own; beards are for men, earrings, ribbon and comb for women.

### Changed
- *Unspecified* is gone. An older hero without a choice is a man, as he was drawn.
- Changing between the two keeps your colours, face and name. Change back, and the first look is there again.
- The recommended captain is a man or a woman, by chance.
- A woman lord is a Lady where the game tells what you could become, and a captain may become a queen.

### Under the hood
- A saved hero with hair or a beard from the other list gets the nearest of their own.
- Women have no grim face by chance.

## v9.37.0 — Women's faces (P17-40) · 2027-01-02

### New
- Women have faces of their own: six by the shape of the face, a weathered one, and two for the old.
- Four hairstyles for women: bob, over the shoulder, low knot and wrapped braid.
- Earrings, a ribbon and a comb, if you want them. The ribbon takes the colour of your cloak.

### Changed
- A woman's eyes and lips can be seen on every skin colour.

### Under the hood
- Men's faces are the same as before, and old saves keep their look; a woman's face is the new one of her shape.
- A woman's face is painted about a third faster.

## v9.36.0 — What the first tester found (P17-37, P17-38, P17-39) · 2027-01-01

### New
- **Tap to walk in the drill.** The drill now walks as the village does: tap the ground, or the post, and you go there. With a mouse, a click walks in the first lesson, and strikes from the second on.

### Changed
- The drill's words name the tap or the click, and say when a click begins to strike.
- Holding a button on a phone no longer selects its words or opens the phone's menu. Your name, a save's text and the Logs can still be selected.
- Choosing a custom colour should no longer close the picker on an iPhone. The face follows the colour as you choose.

### Under the hood
- The village's way round walls now serves the drill too.
- One style rule and one listener.
- The look editor is no longer rebuilt while a colour is chosen; the save is written once, when the colour rests.

## v9.35.0 — Six kingdoms, six openings (P17-17) · 2027-01-01

### New
- **Each kingdom begins its own way.** A horse comes home alone in Valedorn. A ledger has one empty line in Aurelian. There is blood in the snow in Hrothmark, a cart in the water in Vessaro, a bell for the missing in Ostrand, and a council that cannot agree in Saltreach.
- **A picture before anyone speaks**, one for each kingdom.
- **One small choice at the rescue.** It wins and costs you nothing. The driver brings it up when you meet again on the road.
- **Each robbers' yard has one thing of its own:** two ways in, deep snow, rising water, a driver throwing shields from the roof, or salt pans that slow you.

### Changed
- The robbers took the post bags, not the cart: the cart was in the village all along.
- Late snow lies on Eldmoor's green.

### Under the hood
- Conversations can depend on the kingdom you began in, and someone else can speak within a scene.

## v9.34.0 — Realm screens you can read (P17-28) · 2027-01-01

### New
- **The Realms open on a map of powers.** See who holds what, and where there is war, truce or alliance. Press a land to read about it.
- **What needs you:** a siege, a summons, a petition or a village in trouble, the most pressing on top. Each has a button to where you deal with it.
- **People:** each house as a family tree with faces, and a card for each lord: what they hold, what they think of you, and why.
- **Diplomacy:** the realms in a ring, with one symbol for each war, truce, alliance or pact. Press a symbol, or two realms, for the details.
### Changed
- Allegiance, Fief and Your realm are now under *You*. The old lists of holdings, lords and treaties are under *All details*.
### Under the hood
- The map is drawn only when the page is open, and once for the same world.

## v9.33.0 — The phone's whole screen (P17-23) · 2026-12-31

### New
- **The game fills a phone held sideways.** You see more of the map and the battlefield at the sides, and small fights and town streets are drawn closer. Battles go exactly as before.
- **Menus on a phone show much more.** The title and Back share one line, and the bars fold away as you scroll down. Scroll a little up to bring them back.
### Changed
- In battle on a phone the buttons stand together at the right, clear of the middle.
- With *Larger* text on a phone, the tabs of Soldiers and the Realms are a menu.
### Under the hood
- The rules keep their own one-screen view; only drawing and taps use the wider one.

## v9.32.0 — The desktop layout (P17-22) · 2026-12-31

### New
- **Hero, Company and Town use the whole screen on a computer.** Your gear, your pack and the comparison stand side by side; twenty soldiers fit on one screen with the chosen one's card beside; and in a town the people and services stay on the left while you hire, eat, trade or take work on the right.
- **Point at a piece to compare it,** or reach it with the arrow keys. Click to choose it, then Equip.
- **The market has tabs:** goods, weapons and armour, horses, and selling your gear.
- **Arrow keys** move about these three screens, and Escape goes back.
### Changed
- On a wide screen Hero opens your gear at once, and Company your soldiers.
- Phones keep their screens as they were.
### Under the hood
- `js/wide.js` chooses the layout from the room there is and the text size; the content is the same in all.

## v9.31.0 — Visual polish (P17-26) · 2026-12-31

### Changed
- Battle messages no longer cover the small map, the division buttons or Orders.
- Division names are shown whole in Orders, and the Orders buttons show your own keys.
- On the map your company stands beside a town or village, not on it, and its name no longer covers the place's name.
- Forests have natural, uneven edges.
- Villages have fields, a hedge, hay, a well, a path and a smoking chimney.
- The archery contest shows your score, the score to beat, your arrows and the time left.
- Text in the menus uses one set of colours.
### Fixed
- Two stray squares of turf in Hrothgard are gone.

## v9.30.0 — Keys, colours and holding (P17-24) · 2026-12-31

### New
- Settings → Keys: give any action the keys you like, two each. If a key was in use, you are told what lost it. Hints, buttons and How to play name your own keys, and the letters printed on your keyboard where the browser can say them.
- Block with a press: one press raises your guard, the next lowers it. Attacking lowers it too.
- Draw a bow with a press: one press draws, the next looses.
- Slower fights: a fight at three quarters of its speed, for both sides.
- Colours: blue and orange in place of red and green.
### Changed
- Friend and foe differ by shape as well as colour, on the small map, on the whole field, under the feet and on the road. Your men are round, foes are diamonds, those who help you are squares, and you are the star (two rings under your feet). Bands that are neither have a broken ring.
- Gear you compare has ▲ for better and ▼ for worse.

## v9.29.0 — A real ending (P17-29) · 2026-12-31

### New
- Each of the three endings is told in four full-screen pictures, with your own hero, your soldiers and your companions in them.
- After them: what became of the people you met, the names of those who served and those who fell, and a count of your days, battles and places. You can copy it as text.
- Then you choose: ride on, or the main menu. The Journal shows the end again whenever you like.
- The carter, the witness and the elder from your first day meet you once more on the road. What you tell them is remembered at the end.
- Battles are counted from this version on. A game already under way shows at least as many as its longest-serving soldier has fought.

## v9.28.0 — Offline play and a clean release (P17-32) · 2026-12-31

### New
- After one visit the game opens without a connection. You can play, fight and save; faces you have not met yet look plainer until you are online again. Settings says when it is ready.
- A new version is offered on the main menu, and only there. Nothing changes until you press it, and your save stays.
- How to play has a Privacy page: what the game keeps on your device, and that it sends nothing.

### Changed
- A shared link shows the game's name, a description and its icon.

### Under the hood
- `scripts/make-site.js` makes the published site: the game's files only (244 instead of the whole repository). The workflow uploads that folder.
- `scripts/site/sw.js` is the service worker, `js/offline.js` the page's side. Neither runs from the repository itself.
- `npm run lint` passes from the main folder with worktrees inside `.claude/worktrees`.
- `tests/slow/battle-parity.test.js`: defending a fort may come out 8 points under the estimate, as the field fights may (it was 5). Its 30 fights won 16; 120 others won 81 (67.5%), so the estimate of 60% stands. No odds changed.

## v9.27.0 — Lighter portraits (P17-31) · 2026-12-31

### Changed
- The painted faces take less than half the data to download, and look the same. They also paint faster.
- The game no longer fetches the faces of lords in far lands before you look at them.

### Under the hood
- `scripts/lighten-vectors.js` writes the shipped records from the full traces in git (commit f15fb59). `scripts/portrait-compare.js` compares two sets pixel by pixel. `scripts/portrait-load.js` measures a first hour's records.
- `facesNeeded` (js/ui.js) asks ahead only for the lords of the land you stand in.
- The size budget in `tests/assets.test.js` is 22 MiB in all (was 56) and 1 MiB a record (was 8).

## v9.26.0 — Honest odds (P17-19) · 2026-12-30

### New
- The contract board counts another band near enough to the camp to join in, and says so.
- The Besiege preview says the odds with ladders tomorrow and with a ram after three days.

### Changed
- The odds are much nearer to what happens. An enemy with four fifths to nine tenths of your strength is an even fight; a small edge decides more surely the bigger the battle.
- Storming a fort has odds of its own. With equal numbers and a ram they are about even; with ladders alone you need far more men.
- A small battle size no longer changes an army: every kind of soldier is among the first on the field, and soldiers waiting in reserve steady those who fight.
- A band you tap far away on the map is judged with whoever is near it, not near you.
- The first job's camp is kept clear of other bands: on another side of the town, or a little nearer.
- The siege card gives its odds in words too.

### Under the hood
- `js/autoresolve.js`: `fieldOdds`, `companyOdds`, `heroPart`, tables `FIELD` and `ALONE`; `js/sieges.js`: `stormOdds`. Fights between others, detachments, the kingdoms' sieges and the enemy's plans keep their old odds. The Debug levers `odds.power` and `odds.numbers` now move only those.
- `js/morale.js` `reserveOf`; `js/combat.js` mixes the first ranks in a shared battle that does not all fit; `js/reinforce.js` `plan` takes a place (`e.at`).
- `scripts/odds-lab.js` (new) fights a grid of strengths, army sizes and battle sizes. `scripts/siege-lab.js` has `--garrison`, `--from` and part companies.
- Recorded again on purpose, for morale with reserves: `bench@40`, `mixed-40`, `mixed-200`, `archers-100`, `cavalry-100`, `squares-80`, `escort-60`, `small-land-40`. With the reserve count switched off, every old recording matched.

## v9.25.0 — Storming a fort (P17-18) · 2026-12-30

### New
- A fort can be taken by fighting. After three days of siege your archers cover the wall, a crew works the ram under its roof, and the rest wait out of bowshot and go in together when the gate falls.
- The battle says how the gate stands, when you have a foothold, and how long the courtyard is held. The result has one line on what decided it.

### Changed
- Blows no longer pass through a fort's wall, and its parapet stops many arrows from below.
- A garrison stays inside its walls. It no longer climbs out to fight in the field.
- At a wall, Charge sends your infantry up the ladders a few at a time, Follow sends them up the ladder nearest you, and Hold keeps them back. The others wait with their shields up.
- Climbing is quicker, and a blow on a climber is less deadly.
- An attack where nobody strikes a blow for 45 seconds is called off, and counts as thrown back.
- The help on storming a fort is rewritten.

### Under the hood
- `js/assault.js`: `share`, `stormPost`, `garrison`, `walled`, `parapet`, `fallBack`, `mixed`, `wallShare`, `status`, `decided`. Debug levers `siege.climb`, `siege.at`, `siege.exposed`, `siege.ram`, `siege.parapet`, `siege.early`.
- `scripts/siege-lab.js`: fights sieges and says who falls where and by what.
- Three recorded battles are recorded again on purpose, and no other changed: `assault:attack`, `siege-60`, `siege-play-40`. The last two run longer (4,800 and 3,600 frames), because the fighting now starts later.

## v9.24.2 — The first hour measured (P17-16) · 2026-12-30

Nothing in the game changes.

### Under the hood
- `scripts/first-hour.js` can begin all three ways (`--begin`) and play on to the end of the first week's list (`--week`).
- The first hour was measured again beside the numbers from before Phase 17. How people find it is still to be seen.

## v9.24.1 — The town page fits (P17-14) · 2026-12-30

### Changed
- On a phone with the largest text, a town's page no longer runs a few pixels past its panel.

### Under the hood
- The first-day and first-week tests use the game's own letters; the DejaVu stand-in failed on GitHub in 9.24.0. The town page may no longer run over at all (8 px were allowed).

## v9.24.0 — Readable letters (P17-14) · 2026-12-30

### New
- **New lettering.** Titles, names and the map are in Alegreya, a storybook face; everything you read is in its plain sister, Alegreya Sans. The C no longer looks like an O, and a zero no longer looks like the letter O.

### Changed
- The same two faces are used everywhere: menus, map, streets, battles and Settings. Before, there were three that did not match.
- Numbers are all the same width, so columns line up.
- The credits name the fonts and their maker.

### Under the hood
- Faces, sizes and line heights are set once, at the top of `style.css`. The first load is 54 KB heavier. The game waits for the letters before it opens, 2.5 seconds at most.

## v9.23.0 — One bar, and the right controls (P17-15) · 2026-12-30

### New
- On a PC, the keys 1 to 5 open Town, Road, Company, Hero and Journal, and O opens your orders in a fight. The buttons show their keys.
- On a PC, a thin line of keys along the bottom of a fight takes the place of the big buttons. Settings can turn it off.
- Settings, Report a problem: the game's logs, to copy or save.

### Changed
- One bar for every screen, at the bottom, also while you ride or wait. In a town's streets, one Town button leads back to it. The second set of buttons at the top is gone.
- "Party" is gone as a name. Your soldiers are under Company; your gear and points are under Hero, Character & gear.
- The walking stick and the round buttons show only when you touch the screen. Pick up a mouse or press a key, and they step aside.
- How to Play says click on a PC and tap on a phone.

### Under the hood
- `#stage[data-input]` (`js/input.js`), `CL.menuNav.key`, the `keyStrip` setting; `dock`, `openSheet` and `closeSheet` in the browser tests' helpers.

## v9.22.0 — Hints after the guide (P17-11) · 2026-12-29

### New
- "First steps" in the Journal: nine things a captain should know, to read again at any time. Show me takes you there when it can be done from where you are.
- Learn to fight again: the drill is in every town's practice yard, step by step, with a drillmaster.
- If you play without the guide, a short hint comes the first time you need each thing it would have taught: how to strike and guard, orders, the parry, payday, hiring, enemies near you.

### Changed
- Fewer, shorter hints. What the guide has taught you is not said again, and no hint is about something you cannot do yet.
- Settings, Guide and hints: All, Few (only money, food and danger) or Off. If you had turned hints off, they stay off.

### Under the hood
- `taught` and `few` on a tip (`data/help.js`); `CL.tips.amount`; `CL.drill.practise`; `CL.firstDay.basics`. `guideSteps`, `skipGuide` and `step` are gone.

## v9.21.0 — The first week (P17-10) · 2026-12-29

### New
- Your first job suits you: the board has a hunt close by that a company of your size should win, and says so. A short card reads the job for you: how far, how long, what it pays, your chances.
- Before your first fight on your own, a card says your chances in words, and what Attack and Auto-resolve mean.
- Once the lines meet, you are shown the overview: look at the whole field, send your men somewhere, go back. You can pass it.
- The first wound, the first wages and the first low food are each explained once, when they happen. If a lord near you wins or loses land, a messenger tells you.
- "Your first week": a short list after your first day in town. It ends with your road.
- In the Journal: what you could become, from captain to ruler, with what the next step takes and where to go. And four roads, one of which you can mark on the map. It closes nothing, and you may change it.

### Changed
- The guide now ends when you choose your road, and says where help is.

### Under the hood
- `js/first-week.js` (`CL.firstWeek`), `CL.contracts.price`, `CL.tips.showPlace` and `commanding`, the `command` fight step, the road's mark in `CL.story.marks`.

## v9.20.0 — The first day in town (P17-09) · 2026-12-29

### New
- On your first ride after the rescue, the first friends and the first enemies in sight are pointed out: who they are, whether they are stronger, and that you may ride around them. The button for the map's speed is shown once too.
- When you hand over the letter, a small map shows the two crowns' lands and the fort they both want.
- "Before you ride on": food, something better to wear, a soldier and a job, in any order. Show me opens the right page and points at the button. You may leave whenever you like; the Journal keeps the list.
- Armour in the market and in your pack says if it is better or worse than what you wear.

### Changed
- The talk about the letter is shorter, and ends with the name of the next person in the story.

### Under the hood
- `js/first-day.js` (`CL.firstDay`), `CL.tips.point` and `told`, `CL.gear.verdict`, `CL.parties.measure`; the `lands` moment in `js/art/moment.js`; `scripts/first-hour.js` plays the first day.

## v9.19.2 — The recruit page in any lettering (FIX-RECRUIT-PAGE) · 2026-12-29

### Changed
- The recruit page fits a small phone with larger text, whatever lettering the phone uses. Its words are shorter.

### Under the hood
- `recruits.spec.js` measures the page in wide lettering, as GitHub's machines have.

## v9.19.1 — The town page on a small phone (FIX-P17-13) · 2026-12-29

### Changed
- On a small phone with larger text, the town page fits again without scrolling.
- People with something to tell you are marked "Has news", which fits every screen.

### Under the hood
- `packs.spec.js` reads the troop's name on its card; `portrait.spec.js` waits for the faces on the page, not those under More people.

## v9.19.0 — Recruits and quest people, easy to judge (P17-13) · 2026-12-28

### New
- Everyone for hire has a card: a face, what they do, what they are good and bad at, their wage and what they can become. Tap More for gear, numbers and the way up.
- The recruit page tells you when your company has no archers or no infantry.
- People with a quest, your pay or something to say come first in every town, with a gold "!". In the streets you see it from anywhere.
- The Journal says who is waiting for you here.

### Changed
- When nobody can join, the page says why: no men today, not enough money, or a full company.
- When no quest is on, the town page names the person who has the next one.

### Under the hood
- `CL.story.matter`, `CL.story.byMatter`, `CL.town.waiting`, `CL.troopTree.hireCard`, `gapHint`, `hireStop`; `line` on every troop.

## v9.18.0 — Safe waiting, plain risks (P17-12) · 2026-12-28

### New
- The Wait screen says what the wait eats, and which wages fall due in it.
- A wait stops when only a day of food is left, and before wages you cannot pay. You may then wait on, if you mean to.
- You can wait until a wounded soldier is fit, or until more men come to the place beside you.
- Tap a hostile band on the map to hear how many they are and how a fight with them would go.

### Changed
- Every chance is said in words beside its number: safe, likely, even, risky, or you will probably lose.
- In your first seven days, a fight you will probably lose is asked about once more.
- Where more men are on their way, you are told what your company eats until then.

### Under the hood
- `upkeep.outlook`, `world.waitGoals`, `beginWait(hours, { careful, goal })`, `parties.sizeUp`, `autoresolve.riskWord` and `riskLine`. No saved state; odds, food, wages and speeds are as before.

## v9.17.2 — Broken words, wrong facts and 18 faces (P17-01) · 2026-12-28

### New
- The 18 people of the opening have faces of their own. The six elders are old women, no two alike; each carter, cowherd, goatherd and net-mender fits their work. The one who joins you keeps their face as your soldier.
- A band you were hired to find has its own words, and takes no toll.

### Changed
- No more "null" above the soldier list or on the Detachments screen.
- One is one: 1 soldier, 1 day, 1 battle, 1 crown. And 7 Clansmen, 3 Levies, 2 Huntresses.
- Tove, Rosa, Wenna and Serena are called by their names.
- The phone says "soldiers", as the desktop does.
- After an ending the button reads "Back to the road". A far land's first hint is titled "A new land".
- A fort the story holds says its lord will not talk until the war is settled. The map names "The band you were hired to find".
- A talk has one goodbye. If an answer already ends it, there is no second button.
- The encounter and Prepare say the same of a foe: if you cannot see them, neither gives their number.
- The "Captured" hint comes only when someone took you, not after a lost bout, lesson or assault.
- What your people say as a fight ends, and the word of your found horse, wait until you close the result.
- The version and the word on saving are in Settings, and the version on the save screen, not on every screen.
- The village elders are tagged "Village elder". Nobody is tagged "Traveller".

### Under the hood
- `CL.plural` and `CL.count` in `js/core.js`, used wherever a changing number meets its word.
- `CL.ui.holdMessages()` and `CL.game.held`: messages said while a fight is settled, shown after its result.
- `look` on `story.opening`'s people (`data/factions.js`) goes over their role's look in both figure styles.
- `result.captured`; `CL.prep.known()` also gives `count`.

## v9.17.1 — A tap in town walks you there (FIX-WALK) · 2026-12-28

### Changed
- In towns and villages, a tap on a person or a spot now takes you all the way. Your hero finds the way round houses, and no longer stops half way or gets caught on a corner.
- A tap's walk no longer takes you out through the gate by accident. Tap the gate to leave.

## v9.17.0 — Learn on the green, then fight (P17-08) · 2026-12-28

### New
- **Learn to fight before you have to.** Once three of you are gathered, the one who saw it happen offers to show you: walk to the post, hit it, raise your guard, turn a blow aside, call your men and send them in. Each task waits for you. *Not now* passes one, *I know this* ends it. Nobody is hurt, no time passes.
- **The parry.** Raise Block just before a blow lands: it is turned aside, and the one who struck is open for a moment. It works everywhere you fight, with a shield or a weapon that guards. You never need it to win. Settings → Timed parry turns it off.
- **A place of its own for the first fight,** in each of the six kingdoms: the old mill, the ruined waystation, the charcoal burners' hut, the drowned chapel, the old boathouse, the abandoned saltworks.
### Changed
- The first fight comes in two steps: one robber outside, then two from the door, the last with a shield. Your men wait for your order, and go in by themselves if you give none for ten seconds.
- One button, *Go in*, instead of the Prepare screen. If you lose, there is one robber fewer the next time, and your men can do it for you.
- The fight only prompts you for what you have not done yet.
### Under the hood
- `js/drill.js` holds the drill and the first fight's steps; its top comment explains both.
- The timed parry was an experiment, off, with almost no reward. It is mended, and stored under a new setting (`timedParry`), so an old stored "off" is not read.

## v9.16.1 — High ground in small fights, and the checks mended (P17-07, FIX-CI) · 2026-12-27

### Changed
- High ground helps archers in small fights again: from a rise they shoot at their usual pace. The last version had taken that advantage away by mistake. It counts for both sides.
### Under the hood
- The checks on GitHub are split into jobs that fit their time, and the tests that had fallen behind the game are up to date.

## v9.16.0 — Small fights that last (P17-07) · 2026-12-27

### New
- Small fights last longer and have a rhythm. Men trade blows, step back for breath, and come in again. The sides start closer, so you walk less.
- A foe who faces you and isn't striking turns many blows aside. Strike as they swing, or from the side.
- Foes' blows at you take a little longer to come in a small fight, so there is time to raise your shield.
- A badly hurt foe falls back for a moment, and a leader may keep a few men behind and call them in.
### Changed
- Archers shoot less often in small fights, on both sides.
- Nothing changes from 20 a side, in duels, on a siege's walls or when you guard a wagon.
### Under the hood
- Debug → Tuning has a "Small fights" group, with a switch that turns it all off. `scripts/small-fights.js` measures such fights.

## v9.15.0 — The Missing Driver, told clearly (P17-06) · 2026-12-27

### New
- The one who needs help walks up to you and says it in three short lines: who is missing, where, and what to do. Ask *Who rules here?*, *What is this place?* or *Why me?* if you like.
- The one who saw it happen waits by the empty cart, and joins you there. Your company walks beside you on the green.
- On the first ride they point out three things, and the map shows each: your town and its ruler, the border, and the other crown.
- The driver thanks you before the result of the fight, with a small picture: tied up, on their feet, and the letter in hand. You get a piece of the robbers' gear, and can put it on at once.
- The first steps are seven. Tap one to see where it is.
### Changed
- Each volunteer shows a weapon and a weekly wage, and the screen says who pays the fee.
- The Farmhand's two neighbours stand beside you from the start. They are thanked by name, and there is nobody to hire.
- *Leave the guide or skip the opening* is now *I have my own road*, in the same conversation.
- The driver's gift is part of the first fight's loot, not more of it.
### Under the hood
- A story stage can say who comes to you, its steps and where each is, and what is pointed out on the ride. A dialogue node can name a picture.

## v9.14.0 — A village to begin in (P17-05) · 2026-12-27

### New
- A new game begins on the green of your village, not in a menu. The one who needs help stands a few steps away. Tap or click a person to walk over and talk, or walk with the arrow keys or W A S D.
- Each of the six kingdoms has its own village: its houses, trees and ground, neighbours with something to say about the place, a child at the well and hens.
- The two men you can enlist stand on the green, with names. They keep them in your company.
- The gate leads to the map. If you leave too early, it says why, and lets you leave the guide or skip the opening.
- *Village menu* is always one tap away, with everything the village offers. After the opening the village opens on its menu, and *Walk the green* takes you back out.
### Changed
- The women who ask for help look like women, on the green and in conversation.
### Under the hood
- The map opens steady. It used to open framed for the last screen's panel, and could jump a frame later.

## v9.13.0 — Three ways into the game (P17-04) · 2026-12-27

### New
- *New game* offers *Start with a recommended captain*: you are in the village after two taps.
- *Make my own* is four short steps, with *Next* and *Back*: kingdom and past, name and look, strengths, how to begin. Your captain stands beside them, and every step is filled in already.
- Choose how to begin: *Show me how to play*, *Just the story* (the same rescue, without the lessons) or *Skip the opening*. Everyone may choose, not only those who have played before.
- Tap the *First steps* line at any time to leave the guide or skip the rest of the opening. It says what you keep. It is also in the Journal and in the giver's conversation.
### Changed
- Each origin says first what it gives you, and how hard its first days are. Each kingdom says how it fights.
- Your five starting points are placed as your origin suggests. You can still move them or keep them.

## v9.12.0 — The goal always in view (P17-03) · 2026-12-27

### New
- When you have a goal, the map opens with you and the goal both in view, clear of every panel. If your zoom cannot show both, the map borrows another one. Your own zoom setting is never changed.
- Press *Centre* (or C) to see yourself. Press it again to see yourself and the goal.
- When the goal is too far to show, its arrow says its name and how far it is.
- With a mouse over the goal, a thin line shows the way.
### Changed
- The goal has one clear mark, a gold ring with a pointer, the same size at every zoom and drawn over the names.
- A tap a finger's width from the goal goes to the goal.
- Arrows at the edge of the map no longer hide under the panels, and the map keeps you in the open part of the screen.

## v9.11.0 — A guide that never gets in the way (P17-02) · 2026-12-27

### New
- Help cards keep out of the way. A card stands beside the thing it talks about, with a small pointer, and never over a button, your goal or your company.
- In a battle, help is one line, clear of every fighter. On a phone the button it names glows.
- *First steps*: a short list of what to do first, ticked as you go. It is on the map, in towns and in the Journal, and folds to one line.
### Changed
- A step of the opening waits until you have done it. *Not now* passes it. If you leave the screen or close the game, it comes back.
- The first fight no longer stops for its first prompt. Each new prompt slows the fight almost to a stop until you act, for six seconds at most.
- Help says *click* with a mouse and *tap* with a finger, by what you used last.
- A hint about something that has passed is dropped, not told late. No hint names a button that is not on the screen.
### Under the hood
- The guide's progress is saved with the campaign (`story.guide`).

## v9.10.3 — The first hour measured (P17-00) · 2026-12-26

### Under the hood
- A script plays the opening in all six kingdoms, on a desktop and a phone screen, and measures it: `node scripts/first-hour.js`. The game itself is unchanged.

## v9.10.2 — Lances and spears drawn whole (FIX-RIDER-BOX) · 2026-12-25

### Changed
- Riders' lances and horses' heads, foot soldiers' spears and pikes, and the heads and weapons of the fallen are no longer cut off in battle.

## v9.10.1 — The speed work checked together (P16-T) · 2026-12-25

### Under the hood
- The whole of Phase 16 was checked together against the game from before it: the same battles, the same world and the same pictures, at more frames.

## v9.10.0 — A loading screen (P16-09) · 2026-12-25

### Changed
- **A short loading screen** after Continue, New game and Load. It draws the map and paints the faces you see first, with a bar that shows the work. It closes as soon as it is done, and after about 6 seconds at the latest.
- **Faces no longer change in front of you.** A face that is not ready shows an empty frame for a moment, then the painted face. The simple face shows only if the painted one fails or is slow to come.
### Under the hood
- The other faces are painted quietly, one at a time, while you are in the menus: never on the map, in a street or in a battle.
- The log says how long each loading took.

## v9.9.0 — One clean main menu (P16-08) · 2026-12-25

### Changed
- **One clean main menu.** The old "Prepare Party" page is gone. The game opens on its own menu: Continue, New game, Load game, Settings and How to play, over a new picture. Under Continue you see whose game it is, the day and the place.
- **Main menu in Settings.** During a campaign, Settings has a button back to the main menu. It saves your game first. It is not there in a battle, or while a choice waits for your answer.
### Under the hood
- The menu's picture is drawn in code once and kept, so nearly all the time on the menu is free for loading (P16-09).

## v9.8.0 — Smooth map zoom (P16-07) · 2026-12-25

### Changed
- **Zooming the world map is smooth.** While you zoom, the map may look a little soft and small details come in just after; at rest it is exactly the picture it was.
### Under the hood
- Tiles are painted ahead at the screen's own rate (60, 90 or 120 Hz), and the next zoom step is prepared while the map rests.
- Debug → Performance has two zooming scenes and a switch for the old way.

## v9.7.1 — Phase 16 grows: map zoom, main menu, loading screen (docs only) · 2026-12-25

### Under the hood
- The plan has three new tasks: a smooth map zoom (P16-07), one clean main menu (P16-08) and a loading screen for the map and the faces (P16-09). No change to the game yet.
- The two phone reports for 9.7.0 are in the validation.

## v9.7.0 — Steady memory in long sessions (P16-01) · 2026-12-25

### Changed
- **Long sessions stay within a set amount of memory for pictures.** Nothing is drawn smaller or softer: a picture unused for a long time is let go and painted again when it is needed.
- The map's small pictures are no longer let go after 400 of them, so moving round the map on a phone repaints less.
### Under the hood
- `js/art/kit.js`: each pool is limited by its pixels (width × height × 4), all of them together by 192 MB. Debug → Performance reports now show the memory held, its peak and the pictures let go.
- `scripts/p16-memory.js` prints what each scene uses and what is kept after it.

## v9.6.0 — Faster big battles and sieges (P16-04) · 2026-12-25

### Changed
- **Big battles and sieges run faster.** Every fighter moves, chooses and strikes exactly as before.
### Under the hood
- Keeping fighters apart takes about a third of the time it did, and walls are checked with far less work.
- `scripts/p16-trace.js` has six more recorded battles (`tests/fixtures/p16/combat-trace.json`): horse, changing formations, the wagon's escort, a Small land field, a hero who fights, a siege.

## v9.5.0 — Smoother battles and towns (P16-02) · 2026-12-25

### Changed
- **Battles and towns run smoother.** A fighter's painted head is kept as an image instead of being painted again every frame. Blinking, talking and every swing are as before.
### Under the hood
- Drawing a figure does less repeated work, with the same drawing calls.
- Debug → Performance counts kept heads and has a switch to compare.

## v9.4.0 — The world map opens faster (P16-06) · 2026-12-25

### Changed
- **The world map opens faster and pans more smoothly.** The land is now painted a little at a time while you are in a menu, a settlement or a town, and just ahead of the camera on the map. It is the same map.
### Under the hood
- The land's build and tiles do the same sums with less repetition, and can run in slices.
- Far zoomed in, map tiles are a quarter of the size, so each takes less time to appear.
- Debug → Performance has two new switches, to compare with and without.
- `scripts/p16-map-land.js` and `tests/fixtures/p16/map-land.json`: the exact land, for later changes.

## v9.3.0 — The world map with many parties (P16-03) · 2026-12-25

### Changed
- **The world map runs faster**, most of all with many parties about. What you see, who sees you, and what every party does are exactly the same.
### Under the hood
- Sight is worked out once a step and once a frame, not once a party. Party searches use number keys and check the distance first.
- `scripts/p16-map-trace.js` and `tests/fixtures/p16/map-trace.json`: thirty recorded days of the world map, which every later change must live again exactly.

## v9.2.5 — Trustworthy phone runs (P16-00b) · 2026-12-25

### Fixed
- **A performance test can no longer overwrite your save.** Before, locking the phone or switching apps during a map or town test could save the test's campaign over yours. Your campaign is now saved when a test starts, and nothing is saved until it ends. The same fault in Debug's map stress test is fixed.
### Changed
- During a performance test the screen stays on where the browser allows it, and taps on the game do nothing. Debug → Stop test, or Escape, ends it.
- A scene the phone interrupts is marked and played again.
- Quick and Full end by repeating their first scene, and the report says whether the phone was steady.
- Two new scenes: the map with 80 and with 200 parties at the Fast map speed. Quick has the first.
### Under the hood
- A pause no longer lowers a scene's fps, warm-up counts are kept apart, and each scene shows the display's refresh rate. Report format 2.

## v9.2.4 — Phase 16 adapted to the phone reports · 2026-12-25

### Under the hood
- Planning only. The owner's reports from a flagship and an entry-level phone set the order of the Phase 16 work: the map first (sight, first open, tiles), then live figures, then large battles. A small new task, P16-00b, protects the save during a performance test and makes phone runs comparable. No game changes.

## v9.2.3 — Phone diagnostics: Debug → Performance (P16-00) · 2026-12-24

### New
- **Debug → Performance** (for testing): a Quick test (about 3 minutes) and a Full test (about 7 minutes) play short fixed scenes:
  - battles of 40 (Large, Small, the hero mounted, forest, river and village fields, a fixed field, two zooms), 100 archers and 200, and a siege of 60;
  - the map at fit, 2.4×, 4.2× and 7×, with 80 and 200 parties and with the four armies, and the first map open;
  - a walk through Stonebridge's streets, and a battle → map → town → battle round trip.
- Each test measures where every frame's time goes: in battle, the ground, scenery, figures, heads, effects and the HUD; on the map, land tiles, new tiles being painted, fog, places, parties and labels; in town, the streets and the people.
- Copy results gives a short text report to paste in chat. Download results saves the full detail. The last five reports stay on the device, never in the save.
- Your campaign is put back exactly after every test. One button per scene repeats a single scene.
- The switches to compare old and new (session-only) list the existing baked ground switch. Each later optimization adds its own.
### Changed
- Nothing in play.
### Under the hood
- `js/perf.js`: the stage profiler (on only while a test measures a frame), the counters, the scenes, the report and the panel.
- Marks only, no logic change: `js/main.js` (the frame), `combat.js`, `render.js`, `parties.js`, `town.js`, `art/battle.js`, `art/figures.js` (every head), `art/town.js` and `art/map-landscape.js` (tile bakes, the first open's build, the overview, ships).
- `art/kit.js` keeps each cache pool's hits, misses and evictions and reports its estimated bytes.
- `scripts/phone-suite.js` runs the same suite headless and writes the same report.
- `scripts/bench-browser.js`: the surface samples are isolated. Live numbers are taken first, with fps from the real elapsed time. The field-only samples have the battle frozen and the main loop not drawing, and everything is restored in `finally`.
- Exact references for P16-02 to P16-06:
  - `scripts/p16-trace.js` and `tests/fixtures/p16/trace.json` hold four seeded battles hashed frame by frame, with a checkpoint every 60 frames.
  - `scripts/p16-capture.js` takes frozen-time captures and compares two sets, writing diff images.
  - The golden fixtures are unchanged.

## v9.2.2 — Phase 16 revised: phone diagnostics first, and the map · 2026-12-23

### Under the hood
- Planning only. P16-00 is now a Debug → Performance section for the owner's phone: quick and full test suites of short fixed scenes, a profiler of where each frame's time goes, and a report to copy or download and send back. A new task, P16-06, speeds up the world map's drawing (MAP-LAB's slower phone map). The phone report sets the order of the optimizations. No game changes.

## v9.2.1 — Phase 16 performance specification · 2026-12-23

### Under the hood
- Planning only: the owner selected painted head caching, reusable map sight calculations, exact combat spatial queries, static battlefield rendering and memory-aware graphics caches. Task Briefs, test and measurement gates in `docs/PHASE-16-PLAN.md`; results will be filled in `docs/PHASE-16-VALIDATION.md` as work ships. No performance changes, new benchmark results, art/gameplay changes or save changes in this patch.

## v9.2.0 — The campaign dock and town menus (UX-DOCK) · 2026-12-22

### New
- A fixed campaign dock opens Town, Road, Company, Hero and Journal. It stays out of the way while you travel or fight.
- The town landing shows the town's illustration and name, Walk the streets, the four main contacts, Leave town and what to do next, without scrolling, even on a 667×375 phone with Larger text. Villages and forts without streets show their own map landmark.
- More in town opens short pages: Food & rest, Recruit soldiers, Market, Contracts, More people, Town events (with the siege card) and Company business. Long event details scroll in their own panel.
- Company shows your captain's portrait, troop counts, food and purse. View soldiers opens the portrait roster and each soldier's profile, grouped as before for large companies.
### Changed
- A paused battle shows the dock in place of the field controls: you can look at Company, Hero and Journal, read-only, and Battle returns to the same paused moment. Orders are given unpaused or from the tactical map, as before.
- The town reopens on the page you left it on; the dock's Town opens the landing.
### Under the hood
- Browser tests follow the new town pages (a shared `revealTown` helper), and the portrait count waits for the contacts' portraits.

## v9.1.0 — The approved world map (map-lab) · 2026-12-22

### New
- A hand-painted-looking, fully code-drawn map across the realm, with woods, relief, coasts, bridges, ships, roads, clustered rural lanes, little houses, hedges and farm plots.
- Two closer zoom steps. The landscape gains finer details rather than stretching one low-resolution map image.
### Changed
- Your company is represented by your own hero, in their actual gear, on foot or on an equipped horse. Other travelling parties use a single representative, wagons or mounted riders; troop numbers and faction information still come from the campaign.
- People stay readable at travel zoom and stop growing disproportionately at detail zoom. Larger landmarks no longer swallow stopped parties at the closest zoom.
- Existing settlement and site interactions, siege and occupation marks, quest marks and fog still apply.
### Under the hood
- The approved lab uses two world pixels per original game pixel. Game zoom 7 corresponds to lab 3.5; the same approved soft party-size curve is applied in game coordinates.
- Seeded generator produces 29,417 trees, 612 farmsteads, 183 farm clusters, 186 lanes, 612 driveways and 165 groves on the built-in map. These are illustration, not new gameplay locations or passable paths.
- The cache bakes visible land tiles at effective device resolution and evicts old tiles above 26 million pixels; far zoom uses a lazy overview. Tile detail increases at the original lab thresholds. No edits to the real travel graph, terrain rules, battles, towns or menus.
- Map tests no longer race the message line or Fast map time on a busy machine.

## v9.0.0 — Fields from the Land (Phase 15, P15-T) · 2026-12-22

### Changed
- Phase 15, "Fields from the land", is complete. Every field fight on the world map is fought on ground made from the land around it: the forest at your side, the river between you, the fort's walls behind. A siege is always the same field at the same place; anywhere else you never fight on the same spot twice. With Places → Weathered the field is drawn in the towns' look. A line on the encounter, Prepare and the report says where you fight.
### Under the hood
- `node scripts/parity.js N --small` fights every scenario on Small fields (add `--land` for Small fields from the land); `bench-browser.js` measures them with `field-land-small-<spot>@<size>`.
- The sample pack's engine range raised to `<10.0.0`, so it still loads at 9.0.0.

## v8.17.0 — Telling the field (P15-05) · 2026-12-22

### New
- Before a fight, Prepare and the encounter say where you will fight, in a line: "At the edge of the Ashwood." "The Vess runs between you. A ford crosses it." "Below the walls of Greywall." "Open grass. A broken cart lies abandoned." The battle report names the place too.
- The rivers and forests of the realm have names.
- Prepare's small map shows the field in the look you play with.

## v8.16.0 — The field in the town look (P15-04) · 2026-12-22

### Changed
- Battlefields built from the land are drawn in the weathered look of the towns (Settings → Places → Weathered): dry grass in broad bands, worn tracks with ruts and puddles, rivers with muddy banks, reeds and stones in the shallows, fords and stone or timber bridges, shade under the trees, hedgerows at the field's edge, and forts, houses, walls and wells built in their kingdom's style. Places → Original keeps the classic battle look.
### Under the hood
- Debug → Tuning → Battlefields: "Bake the weathered ground into tiles", to compare on a phone.

## v8.15.0 — What people built, and the rare finds (P15-03) · 2026-12-22

### New
- Fight near a fort, town or village and it stands at the edge of the field on the side it lies: a fort's wall and towers under its realm's banner, a town's wall and gatehouse or its outer houses and gardens, a village's houses, haystack, well and cart, built in its kingdom's style.
- Bridges on the battlefield have low parapets: cross on the deck at full speed.
- Now and then (about one open field in six) something stands alone on the field: a lone tree, a statue, a wayside shrine, a broken cart, a standing stone, an old well, a cairn or a stub of ruined wall.
### Under the hood
- Debug → Tuning → Battlefields: how often an open field has a rare find.

## v8.14.0 — Fields from the land (P15-02) · 2026-12-22

### New
- Battlefields are built from the land around the fight, facing the foe. Meet a band at a forest's edge and the wood stands on that side; inside a forest you fight in a clearing; on a river the water runs between the armies (or beside them) and slows everyone wading it, with its fords and bridges crossed at full speed. Hills give rises for archers, marshes have pools that slow, roads cross as tracks, and the sea lies beyond the coast. No two fights are on the same field. Sieges keep their walls; the opening's first fight and story battles keep their own fields.
- "Battlefield: Small" builds a one-screen field from the same land.
### Changed
- The loadout remembered for a field is kept per kind of field (open, forest, river, hills, marsh).
### Under the hood
- Debug → Battlefields: see the field at your spot or a random one from above, turn it, re-roll it, and fight on it.
- The measuring scripts and golden battles stay on the named fixed fields; `node scripts/parity.js --land` measures the generated ones.

## v8.13.0 — Reading the land (P15-01) · 2026-12-21

### Under the hood
- Every fight now reads the land around it (forest, rivers, roads, hills, the coast, a nearby fort, town or village), turned to face the foe, and gets a seed of its own. Nothing changes on the battlefield yet: Phase 15's next step builds the field from it.
- Debug → Tuning → Battlefields: how far around a fight the land is read, and how close a settlement must be to stand at the field's edge.

## v8.12.1 — Phase 15's baseline (P15-00) · 2026-12-21

### Under the hood
- Phase 15's baseline: today's battlefields photographed, timed and measured, and a count of where fights happen, before the fields are built from the land (`docs/PHASE-15-VALIDATION.md`).
- New measuring tools: a field's own draw time in the browser benchmark, `--map` for the parity script, and `scripts/field-sites.js`.

## v8.12.0 — Pixel Keep Fine (UX-PIXEL) · 2026-12-21

### Changed
- The game uses Pixel Keep Fine across its menus and HUD. Major titles and short navigation labels use Pixelify Sans. Dialogue, actions, and character information use system text.
- The Art settings still choose the figures and scenery. Both scenery options use the same menus.
- Towns put Walk the streets and one current priority on the left, with local contacts and Leave town on the right. Company, hero, journal and services are further down the same screen. Places without walkable streets keep their settlement menu.
- The town priority uses the campaign’s story objective, contract payout, provisions or tournament. Contact buttons open the game’s existing conversations. Resuming the streets keeps the player’s position.
- Encounters emphasize Attack against hostile parties and Leave when the party is friendly. Dialogue separates replies from services when both are available.

## v8.11.0 — Graphics fixes (Phase 14, P14-FIXES) · 2026-12-21

### Changed
- Hair, beards and hats sit better on every face, in portraits and on the painted figures. Locks show under open helmets and brims, and closed helmets hide them.
- A person's figure and portrait now share their eye colour, cloth dyes and beard colour. Fair stubble is easier to see.
- In painted battles, your company's soldiers wear the faces shown in the Party list.
- A conversation portrait shows the speaker in the hat or helmet they wear.

### Added
- Debug → Inspect characters: browse everyone in the game, or inspect the person you are talking to, and try other looks. Nothing is saved.
- Debug → Menu portraits: compare painted, modular painted and code-drawn portraits.

## v8.10.0 — Voices of trade, and a quieter chronicle (Phase 13, P13-14) · 2026-12-20

### Added
- Your companions and soldiers have something to say when you sell goods well or badly, on long quiet roads, and on reaching a town: 39 new lines.

### Changed
- The company chronicle keeps only the newest 15 remarks, so it tells what happened. The Journal's latest lines show at most five.

## v8.9.0 — The voices' validation (Phase 13, P13-V) · 2026-12-20

### Changed
- No companion or soldier repeats a line within a week. A few lines, on a fallen soldier or a missed wage, could come back after three or five days.

### Under the hood
- Every line of Phase 13 is checked by a test, and `scripts/voices.js` measures who speaks, how often, and what it takes of the save.

## v8.8.0 — Tournament scenes (Phase 13, P13-13) · 2026-12-20

### Added
- Your tournament rival has a word for you before and after a bout, and so does anyone who becomes your rival.
- When your tournament ends, a lord in the stands says what they thought of it, if one is in town.
- Sigrun, Iacopo, Livia and Mara each have something to say whether you win, lose the final or go out early. It now shows on the result screen.

## v8.7.0 — Short adventures (Phase 13, P13-12) · 2026-12-20

### Added
- Six short adventures, one in each kingdom, each beginning with someone in a village: an old soldier's table, a farmer who is dead on paper, a stolen winter store, a seller of winds, a voice under a cliff, and a letter lost in salt for twenty years.
- In the streets of each capital, the innkeeper tells you who needs help. You can say no, change your mind, or give an adventure up.

### Fixed
- In a conversation, only what is said stands in quotes; what people do is told plainly.

## v8.6.0 — Regional lore and town voices (Phase 13, P13-11) · 2026-12-20

### Added
- The Journal has a Lore page: the history, two customs and a saying of each kingdom and free city, once you have been there. The land you begin in is there from the start.
- Townspeople greet you in their land's own way the first time you talk to them on a visit, and innkeepers and elders speak of its customs.
- News now and then ends with what the people there say of it.

## v8.5.0 — Nobles' voices (Phase 13, P13-10) · 2026-12-19

### Added
- Lords speak in their own manner: one who guards their lands, one hungry for glory, one who minds the coin. They greet you on the Lords tab and on the road, with a word on the war or the peace, answer your requests in their own words, and see you off. An enemy, or a lord who thinks ill of you, is cold.
- When a lord comes to think better or worse of you, they say so, and the chronicle keeps it.

## v8.4.0 — Companions' conversations and requests (Phase 13, P13-09) · 2026-12-19

### Added
- Talk to any companion from the Party screen. With days together and loyalty they tell you where they come from, what they want, and what they think of you. The button says when they have something to say.
- Each companion has one request of their own: The Man with the Torch (Sigrun), Sixty Crossbows (Iacopo), A Name on the Roll (Livia) and The Ninth Post (Mara). They earn loyalty and a small keepsake.
### Changed
- A request ends unfinished if its companion leaves for good.

## v8.3.0 — Companions on what happens (Phase 13, P13-08) · 2026-12-19

### Added
- Sigrun, Iacopo, Livia and Mara speak in their own voices about what really happens: battles won and lost, soldiers fallen (by name), tolls paid or refused, caravans saved, late wages, and their home towns. Mara remembers the old empire's towns. Two who ride together sometimes speak of each other.
### Changed
- At most one remark at a time: when a soldier falls, someone speaks of them, and nobody cheers after it.
- A message that comes just after a remark shows beside it instead of hiding it.

## v8.2.0 — The narrative's small words and remarks (Phase 13, P13-07) · 2026-12-18

### Added
- Your companions and soldiers now speak up when something happens: a battle won or lost, a soldier fallen, raiders beaten, a wage paid. A line shows with the speaker's name, and the Journal's chronicle keeps it. A few lines for now; the companions' own voices come next.
### Under the hood
- New words for conversations and quests: conditions on a companion (any of them now), the last battle, places visited, a companion's loyalty, a lord's motive and the region; placeholders for the longest-serving soldier, the last one lost, the last place reached, a companion, a lord and the region.
- A new table, `data/remarks.js`: each line's speaker, the event it answers, its conditions and how long it rests. The content checks refuse unknown words, placeholders, speakers and events.
- News fills its own words before the story's, so a news line's region is where it happened.

## v8.1.0 — The opening's loose ends (Phase 13, P13-06) · 2026-12-18

### Changed
- The opening's road is quiet: until the rescue is done, no band of the world stops you on the way, and none forms near it.
- The village feeds your company until the rescue is done, and the first wages fall a week after it. The low-food card waits until then.
### Under the hood
- `docs/WORLD-FORMAT.md` says what a world with a story must give the opening.
- The opening's checks wait ten days on the way in every realm; the origins suite checks 30 starts for a world encounter before the handoff.

## v8.0.0 — The Painted Look (Phase 14, P14-T) · 2026-12-18

### Changed
- Phase 14, "The Painted Look", is complete: painted figures in town and battle, weathered towns, villages and map, a painted interface, and painted portraits for everyone with a face.
### Under the hood
- An acceptance spec checks the two Art settings stay independent, that the hero and companions look the same in the street, a battle, the menus and a conversation, the five complexions and every expression, and how fast a portrait loads.
- The render-only proof (`node scripts/render-only.js`) runs the slow battle and campaign suites with each art setting and finds identical results.
- The sample pack's engine range raised to `<9.0.0`, so it still loads at 8.0.0.

## v7.18.0 — Portraits for everyone (P14-10) · 2026-12-18

### New
- **Everyone is painted.** Soldiers, companions, lords and ladies, and whoever you talk to now have painted portraits, like the hero (Settings → Art → Figures: Painted). Original keeps the drawn busts.
- **Lords wear their rank:** a ruler the crown, other lords a circlet, some ladies a veil and circlet.
- **Ask a lord** on the Realm screen and their face is beside the question.

### Under the hood
- Long lists paint the rows you can see first, a few a frame; Party with 40 soldiers opens as fast as before.

## v7.17.0 — Modular faces and new studies (P14-09) · 2026-12-18

### New
- **Modular faces, a pilot.** Painted faces built from parts: four heads (a woman, a man, an old woman, an old man) and eyes, noses and mouths that swap on them, each traced from a painted picture. Face shapes now come from the head's own lines. Not in the game yet: the portraits stay as they were until the owner chooses. See them on `tools/modular-faces.html`.
- **Painted waves and double braid** in every painted portrait, in place of the hair drawn in code.
- **A circlet and a veil circlet** for lords and ladies, in the portraits and on both figures. Nobody wears them until P14-10.
- **V02's relaxed mouth** is a level closed line, and every V02 mouth has full lips.

### Under the hood
- Vector records store points as steps: the same records are 38% smaller. 86 records, 43.7 MiB of 56.
- Troops and townsfolk lean toward their realm's faces.
- The source pictures stay local; their prompts and checksums are in `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`.

## v7.16.0 — The weathered interface (P14-12) · 2026-12-17

### New
- The menus, buttons and the on-screen controls are weathered to match the towns and the map: scuffed slate panels, tarnished brass, worn painted buttons. Settings → Art → Places: Original shows them as before.

### Under the hood
- Nothing moved: every panel, button and line of text has the same place and size in both looks, and a test measures it on every key screen.

## v7.15.0 — The weathered world map (P14-11) · 2026-12-17

### New
- The world map is weathered to match the towns: dry grass, rutted roads, old stone, darker woods, cracked mountains, and every town and village in its own people's worn materials. Settings → Art → Places: Original shows the map as before.
- Your company and every party on the map are the painted figures (Settings → Art → Figures).

### Under the hood
- Map scale, tap targets, sight and travel are the same in either look. The roads stand out from the land at least as well as before, and a test checks it.

## v7.14.0 — Every town weathered (P14-05) · 2026-12-16

### New
- Every town is weathered now, each in its own people's materials: Eastwatch's aged whitewash and tile, Hrothgard's dark timber and turf roofs, Vessara's sun-bleached ochre, Ostrand's sea-grey stone and slate, Calder's salt-white walls. Ruts, stains and puddles in each town's own roads; the water, piers and bridges stay clean. Settings → Art → Places: Original shows the towns as before.

### Under the hood
- A town's weathered look is its data: a seed, a ground colour, and its puddles as spots or a count the seed places. Each culture has its own weathered materials; a building's own colours are dulled, never replaced. Layout, collision, doors and people are the same in both settings in every town.
- Found, not fixed: on a phone, the tap-walk to Vessara's innkeeper stops short and the talk never opens (in both settings); its test is marked to fix later.

## v7.13.0 — Weathered Stonebridge (P14-04) · 2026-12-15

### New
- Stonebridge is weathered: worn plaster and roofs with moss, rough stone, cart ruts, stains and puddles in the roads, a faded market awning, bare old trees. Settings → Art → Places: Original shows the town as before.

### Under the hood
- The weathered look is a named variant every town painter takes, never a swapped palette. Its seed and puddles are in the town's data. The street's layout, collision, doors and people are the same in both.

## v7.12.0 — Your look, part by part (P14-08) · 2026-12-14

### Your look
- Creating a character and Party → Appearance now offer many more choices: 15 hair styles (crop, side part, fringe, curls, waves, two braids, a crown braid and more), 7 beards (a moustache, a goatee and a forked beard among them), and the face part by part: its shape, eyes, nose, mouth and expression, and up to two markings (freckles, scars, a beauty mark, sun lines). The named faces are still there as quick picks.
- The preview shows your painted portrait beside your painted figure, and both change as you choose (Settings → Art → Figures: Painted; Original shows the drawn ones).
- Randomise now picks from all of these.

### Fixes
- A painted portrait whose download had just failed no longer waits for a redraw that never comes; it keeps the drawn portrait and tries again the next time it opens.

## v7.11.0 — The hero's painted portrait (P14-07) · 2026-12-14

### Art
- Your hero's portrait is painted (Settings → Art → Figures: Painted): on your sheet (Party), in Appearance, across from whoever you talk to, and beside "Where you stand" in the Journal. The first time, the old drawn portrait shows for a moment while the painting loads. "Show my gear" in Appearance shows the same face with or without your helmet. With Figures Original, every portrait stays as before.

## v7.10.0 — The portrait engine (P14-06) · 2026-12-14

No change you can see yet.

### Under the hood
- The painted portraits' engine: any look can be painted as a face from the painted studies, which now live in `art/vectors/` and are downloaded only when a painted portrait is shown (nothing on the street, in battle or on the map). Portraits in the game still show the drawn bust; the painted ones arrive in the next builds. Image caches now have a size limit, so long lists of large portraits stay light on a phone.

## v7.9.0 — Painted figures in battle (P14-03) · 2026-12-14

### New
- **Painted battles.** Every soldier, rider, archer, lord and tournament fighter, and your hero, is drawn in the painted style in battle, in every pose and when fallen. Settings → Art → Figures → Original brings back the old figures. Battles play exactly the same either way.

### Under the hood
- Every baked soldier frame is keyed by the art style; the battle's frames keep their own cache, so a town or the map no longer trims them. A test plays a field battle, a siege and a tournament bout undrawn, drawn painted and drawn original, and all three end the same.

## v7.8.0 — Painted figures in town (P14-02) · 2026-12-14

### New
- **Painted people in town.** In every walkable town the townsfolk, guards and the hero are drawn in the new painted style: rounder faces with real eyes, noses and expressions, all 15 hair styles, all 7 beards and painted hats and helmets, in every facing. Settings → Art → Figures → Original brings back the old figures.
- The hair and beard you chose now show in town as chosen: a crop, a moustache, a forked beard and the rest. (The creator and Appearance still show the old figure until later builds.)
- Elder Maren wears her linen coif.

### Changed
- Names over people's heads in town sit a little higher, clear of the new hair.

### Under the hood
- `js/art/figures-v02.js`: the painted figure, ported from the Stonebridge lab with no palette swap, no `Path2D` and an explicit role. `js/art/sprites-v02.js` (made by `scripts/make-v02-sprites.js`, 79 KB) holds the front hair and beard masks from the vector records; the street fetches no record. `G.fig.figure` takes `art: 'v02'` and `role` in its pose; battles follow in P14-03. People walk, block and talk the same in either setting (a test walks every town in both).

## v7.7.0 — The appearance contract and the art setting (P14-01) · 2026-12-14

### New
- **Settings → Art:** Figures (Painted or Original) and Places (Weathered or Original), on this device only. The painted look arrives over the next builds; until then both draw the look you know.

### Changed
- Your look is kept in the new appearance ids (15 hair styles, 7 beards, a face's shape, eyes, nose, mouth and expression, markings), ready for the painted look. Nothing looks different yet. Randomise can now pick any of the new cuts and beards; for now they are drawn as their nearest classic ones.

### Under the hood
- `CL.character.originalOf` draws a look's ids with today's art; today's 81 faces, six cuts and four beards go there and back unchanged (a test walks all of them). `G.fig.contractOf` gives anyone's look (the hero, companions, troops, townsfolk, soldiers) in the same ids. `CL.gfx.art.style()` is the one place renderers ask which art to draw.

## v7.6.1 — Phase 14's baseline (P14-00) · 2026-12-14

No change to play.
- The Stonebridge art lab (`tools/stonebridge-art/`) is in the repository as Phase 14's reference: painted figures, a weathered town and painted portraits, built from traced vector records. The game itself does not load it.
- A test checks every vector record: only paths and colours, no embedded image or link, and a size budget (8 MiB a record, 56 MiB in all; the lab's 43 records are 47.3 MiB).
- The screenshot script has the Phase 14 scenes (`--phase p14`), and the browser benchmark a phone profile with its CPU slowed 4× and `--surfaces` (the town, the map, opening Party). The Original look's baselines are in `docs/PHASE-14-VALIDATION.md`.

## v7.6.0 — The guided opening (P13-T) · 2026-12-14

- The guided opening is checked end to end: every origin from every kingdom through the rescue, by real input on desktop and phone, with saves and reloads at every step, and the story carried on after it. The results are in `docs/PHASE-13-VALIDATION.md`.
- A tap on the hideout now rides to the robbers even when a patrol is passing over it.

## v7.5.0 — The origins in the opening (P13-05) · 2026-12-13

### The story
- Every origin now begins the same way: in your kingdom's village, with the rescue. Each keeps its own situation, a line of its own from the one who asks for help, and its edge. The farmhand's two men and the noble's axe come at the start, the traveller finds a horse tethered at the hideout, and the scout's Agility and the peddler's 45 crowns come when the letter is handed over.
- The five old opening quests are retired.

### Getting started
- The beginner guide keeps its food and saving cards; the opening now teaches the town, hiring, the map, the encounter and the first battle.
- Once you have played the opening on a device, a new game offers **Skip the opening**: you begin right after the rescue, with the letter, three men and your origin's edge.
- How to Play and the creation screen say how a game begins.

## v7.4.0 — The rescue and the handoff (P13-04) · 2026-12-13

### The story
- A new quest, *The Missing Driver*, opens the story in your realm's village, in all six realms. The giver asks for help and the witness joins you. The giver's purse pays for two more men. You ride to the hideout, fight the first fight there, and the freed driver hands you a sealed letter.
- *A Stranger's Wage* is now the delivery: take the sealed letter to the elder or official of your start town. They know the seal, pay the wage and send you to the caravan master (*The Broken Seal*, as before). The caravan master notices the letter.
- The grain wagon is now an errand the elder offers after the delivery. The outlaws and recruiter routes are retired.
- The robbers at the hideout stay on it, and a tap on a story band's marked point rides to the band.
- The origins' own quests now lead into the rescue, until P13-05 brings every origin into the one flow. The plain start (bots and scripts) begins right after the rescue.

## v7.3.0 — The first fight (P13-03) · 2026-12-13

### Under the hood
- A story quest can now make a fight its first lesson: it is fought in person on a small field, with the enemy in sight; short prompts teach moving, striking, blocking and one order as each becomes useful; and a loss takes nothing and puts you back at the village to try again. The guided opening (coming next) uses it.

## v7.2.0 — The route leash (P13-02) · 2026-12-13

### Under the hood
- A guided ride in a story quest can now stop the company once when it takes the wrong road, say which way to go and show the place on the map. The next tap rides on wherever you choose.

## v7.1.0 — Guidance for the story (P13-01) · 2026-12-13

### Under the hood
- Story quests can now guide the player: a card that says what to do next, with a gold pulse on the button, person or map place to tap. They can also keep the player in a village until they are ready, mark a place on the map (and in the Journal), and offer men to enlist for the quest. The guided opening (coming next) is built from these.

## v7.0.1 — The opening's cast (P13-00) · 2026-12-13

### Changed
- The village next to each kingdom's start town now has men to hire (Oakford, Redfield, Eldmoor, Fenwick and Marlow; Marenna already did). The coming guided opening starts there.

### Under the hood
- The story knows each kingdom's opening: the village, the hideout an hour's ride away and who waits there, the person who asks for help, the witness and the missing driver, and who receives the sealed packet in the town. Content checks make sure every kingdom has them.
- A new script measures today's openings, from a new game to the first fight, for comparison with the guided opening.

## v7.0.0 — The Living World (Phase 12, P12-T) · 2026-12-13

Phase 12 makes the existing game more enjoyable, readable and rewarding, without new systems: honest battle deployment and a real battle size, daylight by default, miniatures to scale on the map, a slower Relaxed map speed, times of day on the clock, your own look, levels to 99 with skills and attributes to 20, sight and movement rebalanced, a safer opening, fewer cleaving blows and a melee accuracy, slower battles, an archery aiming area, a calmer world, men that run out where you hire, trade that pays, contracts by the ride, your company's people shown, politics and fiefs explained, tournaments at your level, a Journal that says where you stand, and experience that grows with your deeds.

### Changed
- How to Play says how many men each place has to hire and how they come back.

## v6.27.0 — The opening under honest odds (P12-27) · 2026-12-13

### Changed
- **Simulate counts heads.** Each side's strength counts its fighters as well: three looters strike a lone hero at once. A lone hero, a small band against a big one and a close fight are quoted about as they go when fought. Simulate's explanation and How to Play say so.
- **Contracts a lone hero can take:** a hunt's or an escort's band may be two, and bands are sized a little smaller against your strength.

### Under the hood
- Bands, patrols, armies and sieges between others fight by the odds the kingdoms were balanced on; a band still chases only a company it clearly outmatches.
- Debug: a contract band's least size and strength, the home bands' size, a new campaign's purse and first recruits, and fighters counted on walls.

## v6.26.0 — Strength sums against fought fights (P12-26) · 2026-12-12

### Under the hood
- Debug (Odds): fighters counted (each side's strength times its numbers, as Lanchester's square law has it), an assault's least odds, and Auto's own line threshold. All off or as before; nothing in play changes.
- Auto and the enemy choose their battle plans by the odds they were tuned on, whatever Simulate's odds are set to in Debug.

## v6.25.0 — Fought fights against the odds (P12-25) · 2026-12-12

### Under the hood
- Debug (Melee, Odds): the fortune of the day (each side's blows, the whole battle, times one draw), a blow's spread, and the walls' own odds power. All off or as before; nothing in play changes.
- Steeper odds were measured and not kept: they helped Simulate but cost the players who fight in person.

## v6.24.0 — Battle balance after accuracy and tempo (P12-24) · 2026-12-11

### Changed
- **Battles at their old pace:** ordinary soldiers have their old health and strike and shoot at their old speed again (6.14.0 slowed them by half). Big battles and defending a fort under assault are winnable at the odds again.
- **Odds:** your soldiers count a fifth more for fighting in ranks (was half as much again), and numbers count three times over in a skirmish (was twice): the stronger side is quoted surer odds. Simulate's explanation and the help say so.

### Under the hood
- Golden battles re-recorded for the tempo and the odds. The first-week check asks only that no band forces a fight and no lair beats a careful start.

## v6.23.0 — XP that grows with your deeds (P12-23) · 2026-12-09

### Changed
- Experience grows with your deeds. A battle gives it by the strength you beat, more for a hard win than an easy one, and more for the foes you strike down yourself. The battle report says what the victory and your blows were worth.
- New sources of experience: profitable trade, your mill's good weeks, each fief you hold each week, ruling a realm (more as it grows), a fort or town you take, and tournament rounds.
- Beating the same lair again soon gives less each time. Losses, refunds and selling back what you just bought give nothing.
- The levels past 35 ask less than before, so a long campaign can reach 99. Levels 1 to 35 cost what they did.

## v6.22.0 — Tournaments, the Journal and coming back (P12-22) · 2026-12-09

### Added
- The Journal opens with where you stand: the day and place, your company and its morale, money and the next wages, food, your contract and its deadline, the story's next step, a tournament, your oath, a summons or petition, your fiefs and the mill. A line marked ! needs you soon.
- The chronicle keeps the campaign's milestones for good: quests, holdings, oaths, the mill, tournaments won. Open Milestones under the chronicle to see them all.

### Changed
- Tournaments are drawn to your level: as you grow, so do the fighters and the scores to beat (up to level 50). The prizes grow with your level too, up to five times a beginner's at level 99.
- Heavy weapons and the mounted lists are harder: their fighters are sturdier and strike harder. The archery contest's scores to beat are a little lower.
- A soldier's new trait no longer has its own message: the battle's result screen says it.

## v6.21.0 — Politics, fiefs and delegation made clear (P12-21) · 2026-12-09

### Added
- Before you ask a lord for something, the Ask card shows how they would answer each request and the reasons that weigh most. It does the same for a marriage proposal, and names the favour that would win them.
- The Allegiance tab lists your paths to influence without conquest, and where you stand on each: service, fealty and what it still needs, land, the lords' view of you, marriage, your claims and your standing.

### Changed
- A fief's card shows the week in one line, with the full accounts folded below it. It then names only what needs you, each with what helps: men unpaid or deserting, unrest, a siege, a treasury running dry, a thin garrison, walls down. Otherwise it says "All well."
- The weekly message about your fiefs is one line. It names problems only when there are any.
- A raided or poor fief now recovers on the normal tax, a point of prosperity a week, up to its usual level.

## v6.20.0 — The company's people shown (P12-20) · 2026-12-09

### Added
- A soldier's card lists their notable deeds: the company's records they hold (most felled, most battles, longest served), their best fight, the wounds they came back from and their promotions. It says whether they can captain a patrol, and if not, what they still need.
- Veterans (8 battles or more) carry a ★ in the company list and are counted in each troop group; a new Veterans filter shows only them.
- "Officers and veterans" on the Party screen: your companions, surgeon, quartermaster, merchant, castellans, patrol captains, and the soldiers fit to captain, in one folded list.
- After a battle, the result screen tells what it made of your people: a veteran who fell, a trait earned, a soldier who became a veteran or can now captain a patrol. Veterans are marked among those who stood out.

### Changed
- The Detachments screen shows each captain's troop, battles and trait. When nobody can lead a patrol, it names the soldier closest to it and what they lack.
- The roll of honour marks the veterans among the fallen and retired.

## v6.19.0 — Contracts and world events (P12-19) · 2026-12-08

### Changed
- A contract's time limit now follows the ride it asks for: a short job gives you a day or two, not four or five. A rush job gives less time for more pay.
- The world shapes the work on the boards: a raid nearby this month makes a hunt urgent and better paid; a war puts a bigger ambush on an escort's road, and pays for it; a delivery may carry what its destination is short of, for more.
- Each offer says how long the ride is and, if there is a fight, your odds as your company stands ("63%, a fair fight").
- Hunts pay more for each bandit, and escorts pay by the size of your company, so a big company's escort no longer loses money; deliveries, which risk nothing, pay a little less.
- The Contracts button says how much is posted, the Journal lists the work on boards you have read, and a scout tells you the best of it as you ride in.
- World events now vary more: the kind is chosen first, so bandits near a village and calls for militia no longer crowd out the rest.

## v6.18.0 — Trade, the merchant and the mill (P12-18) · 2026-12-08

### Changed
- Trading pays better: a market now pays four-fifths of what it asks (three-quarters before). Buying and selling in one place still always loses; a load carried to where the good is short pays after the food and wages of the road.
- Each good on the Trade screen says where it is usually dear within two days' ride ("Usually dear in Oakford (4 hours) and Highmere (4 hours)").
- Your mill keeps 300 crowns for the next week's grain and wage and sends you the rest every payday, wherever you are; the report says what it sent.
- The mill's card says how soon it would pay for itself before you buy (with the village miller or a master miller), and as it runs how much of its price it has earned back.

## v6.17.0 — Recruitment, replenishment and recovery (P12-17) · 2026-12-08

### Changed
- Each place now has only so many men to hire: about 30 in a town, 20 in a fort, 10 in a village. Once hired, more come forward over the next days: faster in rich places, slower while the realm is at war, and none for a month after a raid. The settlement menu and the recruiter say how many are left and when more will come ("More men in about 3 days").
- The lords raise their men from the same places, from their home and their own land, so a beaten lord takes some days to ride out at full strength again; a fort's garrison refills from the fort's men too.
- A large company is rebuilt by riding from place to place, not in one visit.

## v6.16.0 — World balance and the system links (P12-16) · 2026-12-08

### Changed
- The realms go to war a little more often again: border clashes are remembered for longer before tempers cool (since travel slowed, patrols met less and wars had grown rare).
### Fixed
- A lord who lost their company while riding with an army, and rode out again from home, was still counted in that army until its next muster.

## v6.15.0 — Archery: the aiming area and its dispersion (P12-15) · 2026-12-08

### Changed
- While you draw a bow or aim a crossbow, an outline at your aim shows where the shot may fly: wide for a beginner, while walking, from a galloping horse or past the bow's range; tight for a skilled archer standing still. The arrow flies somewhere inside it, most often near the middle, and hits whatever it meets.
- Archery now counts at every rank up to 20: each rank narrows your aim (before, it stopped helping at 7). Riding steadies your aim in the saddle; stop walking for a moment to steady it on foot.
- Debug has the aim's numbers (Tuning: Aim).

## v6.14.0 — Battle tempo, morale and durations (P12-14) · 2026-12-08

### Changed
- Battles last longer. Soldiers on both sides can take half as many blows again, and take a little longer between blows and between shots, so after the lines meet there is time to look, give orders and rally. Your own pace is unchanged.
- Lines give way more slowly: a shaken group loses heart at about half the old speed.
- An enemy that waits behind its foot line comes on with its archers and horse once that line is gone, instead of standing off until the battle is called.
- Simulate's odds are re-anchored to the new fighting: better soldiers count for their surer blows, and you alone count for less than before, as one blow now strikes one foe.
- Debug has the new numbers: Tempo (soldiers' health, damage, time between blows and shots), Morale (how fast cohesion falls, nearby routs, a routed field given up) and Odds (the hero's and the company's weight, how much numbers count).

## v6.13.0 — Melee targets and accuracy (P12-13) · 2026-12-07

### Changed
- An ordinary blow strikes one foe. A sword, axe, mace, spear, pike or lance hits the nearest in front of you; a greatsword or greataxe can catch a second for 30% of the blow. A rare weapon may catch a third (the Hrothmark Longaxe).
- Not every blow lands. Better soldiers land more often (about 65% for raw recruits, 75% for trained men, 85% for veterans), and your own weapon skill raises yours (about 73% at rank 1, 90% at rank 20, never certain). A spear's thrust lands a little more often, a greataxe's swing a little less.
- A missed blow goes past them: two pale streaks show where, and you read why (they dodged, you were short, or it glanced off armour). It deals nothing, strikes nobody else, and costs the time a swing at empty air does. A blocked blow is not a miss.
- The battle report counts your missed blows.
- Debug (Tuning: Melee) has the new numbers: targets, the second and third shares, each tier's chance, the hero's, and a switch to turn misses off.

## v6.12.0 — A safe opening, and what slower travel changes (P12-12) · 2026-12-07

### Changed
- A new character is far less often run down in the first days. Bands now come after you only when they clearly outnumber you; a band about your size leaves you be unless you ride at it.
- Speed now decides whether you get away. Alone you slip past an ordinary band about four times in five; a great company hardly ever can, and the fast bands are hard to shake.
- Once you have slipped away, the band loses your trail for a day (it was a quarter of a day).
- Debug (Tuning: Movement) has the new numbers: when bands chase, and the retreat's odds and the time they lose your trail.

## v6.11.0 — Movement: the hierarchy and a party's size (P12-11) · 2026-12-07

### Changed
- Travel takes longer, and size matters. Alone you ride quickly. The bigger your company, the slower it goes. A horse helps less the more people walk beside you, and by 50 it adds nothing.
- Bands are a little slower than you alone. Caravans are slow, and lords and their armies are slower still. The Highland Raiders are fast, and can catch a large company.
- An army marches at its slowest lord's pace, slowed once more by its whole size. That includes your own army.
- Pathfinding quickens you a little on the map. It is never enough to make a great army fast.
- Your chance to slip away from a band depends on how much quicker you are than them, not on the raw difference.
- Party shows your speed on open ground (units an hour) instead of a multiplier.

## v6.10.0 — Sight on the map, rebalanced (P12-10) · 2026-12-06

### Changed
- You see further on the map: about 16 by day, still less at night and into a forest, but the night and the trees hide you from bands more than they hide bands from you. You usually see what is near in time to choose.
- A scout, Pathfinding, Mara and a horse still let you see further, up to a limit; forts and towns you hold, and your patrols, watch wider circles.
- Bands, patrols and lords see you as far as before.

## v6.9.0 — Attributes and skills across their new ranges (P12-09) · 2026-12-06

### New
- Charisma strikes better bargains: soldiers you hire and tolls you pay cost less, and lords' kin pay more to ransom them.
- Party: What each attribute and skill does now says what yours does at your rank and the next ("Strength 3: 84 health, carry 14.2; at 4: 87 health, carry 15.2").
### Changed
- Every attribute and skill now helps from rank 1 and keeps helping to 20, the first ranks most. Nothing runs away at 20: a weapon skill adds up to about 30% damage, Intelligence up to a fifth more experience, Tactics up to 30% in a simulated battle, Trade up to a fifth off prices, and a shield, a horse and a bow each have their limits.
- Health comes from Strength: 78 at 1, 84 at 3, 90 at 5, 135 at 20.
- Leadership: 3 more soldiers at rank 1, about 30 at 10, 63 at 20. Your company still reaches 200 at most, later in a career.
- The better gear now asks more: the town armouries' pieces are a goal for a developing hero (a Greatsword needs Strength 6 and Two-Handed 6), the rarest for an experienced one (a Knight's Sword needs One-Handed 12, a Mail Hauberk Strength 8). Starting kit and village gear still need nothing.

## v6.8.0 — Progression to 99 (P12-08) · 2026-12-06

### New
- Levels now go to 99, and attributes and skills to 20. Levels come as quickly as before to 10, then each asks more than the last; level 99 is a long achievement, never needed.
- Your strengths: when you make your hero you place five attribute points, each attribute's effect said in plain words. Keep any you like and spend them later from Party. Suggested places them for your origin.
### Changed
- Attributes and skills now start at 1 (a beginner), not 5 and 0. A new hero is as strong as before; the numbers on the sheet and on gear requirements moved to the new scale (a piece that needed Strength 7 now needs Strength 3, and One-Handed 3 is now One-Handed 4: the same points either way).
- Until later updates give experience for more of what you do, battles, contracts and quests give more of it as you rise past level 10.

# Crownless — Release Notes

## v6.7.0 — Your look (P12-07) · 2026-12-06

### New
- Choose your look when you create your character: a face, skin, hair and its style, a beard or none, eyes and your cloak. Each colour comes from a list or your own (Custom). The picture shows your face large; Show my gear puts on your kit. Randomise suggests a look; Reset goes back to the first one.
- Change it any time, free, from Party: Appearance. You look the same in your portrait, on the map, in town and in battle, and your banner takes your cloak's colour.

### Changed
- Your face no longer changes with your name.

## v6.6.0 — Times of day on the HUD (P12-06) · 2026-12-06

### Changed
- The panel at the top left now shows the time of day: Night, Dawn, Morning, Afternoon, Evening or Late evening. Tap the panel (or hover over the time) for the exact hour.
- The clock itself is unchanged: waits, deadlines and journeys take the same time, and the Wait screen still counts hours.

## v6.5.0 — The Relaxed map speed (P12-05) · 2026-12-06

### Changed
- The map now runs at Relaxed speed, an hour in four seconds, so you can follow the parties around you. The ▶ button steps to Normal (an hour a second), then Fast (four hours a second), then back; it shows one, two or three arrows. Settings has all three.
- If you had chosen Fast before, you keep it.
- The speed changes only how fast the world plays out: a journey takes the same game hours, food and wages at any speed.

### Under the hood
- Relaxed's pace can be tried at other values in Debug → Tuning → Map.

## v6.4.0 — World-map miniatures to scale (P12-04) · 2026-12-06

### Changed
- Towns, villages, camps and companies on the map now grow and shrink with the land. Zoomed right out, the world looks wide and its places small; zoomed in, they grow. Names, counts and rings stay easy to read, and taps work as before.
- A tap on your company beside a town opens that town at any zoom.

### Under the hood
- The old fixed-size icons are a legacy switch in Debug → Tuning → Map, off. The same group can turn off the smallest size, or change it.

## v6.3.1 — The Phase 8 exit test after the global cap (P12-02b) · 2026-12-06

### Under the hood
- A slow campaign test (the Phase 8 exit) is set up again for the battles of 6.2.0. No change to play.

## v6.3.0 — Daylight by default (P12-03) · 2026-12-06

### Changed
- The world always looks like day, on the map and in every town. The clock still runs, the HUD still tells the time, and you still see less far at night.

### Under the hood
- The old day-and-night picture is a legacy switch in Debug → Tuning, off. The Art gallery keeps a night page for comparison.

## v6.2.0 — Battle deployment and the global cap (P12-02) · 2026-12-05

### Changed
- Your whole company deploys when there is room, whatever its make-up: no more men waiting in reserve on an empty field.
- The battle size now counts both sides together, always: a party riding in waits until there is room.
- Messages tell your reserves stepping in ("Your reserves: 8 step in") from a party riding in ("The Grey Company: 4 ride in").

### Under the hood
- The old limits by role (12 foot, 8 archers, 6 horse for each 40) are a legacy switch in Debug → Tuning, off.

## v6.1.0 — Debug tuning (P12-01) · 2026-12-02

### New
- Debug tuning is available in development builds. Values are session-only, resettable and shown in diagnostics and battle reports.

### Under the hood
- Tuning experiments are never saved or exported.

## v6.0.1 — The Phase 12 baseline (P12-00) · 2026-12-02

### Under the hood
- Battle timing and new early-game, travel and sight labs measure 6.0.0 for Phase 12 (`docs/PHASE-12-VALIDATION.md`). No rule changed. Merged without a build of its own; the tools first ship in 6.1.0.

## v6.0.0 — The Art of War (P11-T) · 2026-12-01

### New
- Phase 11 is complete: weapon rhythm, loadouts, training, formations, combined arms, sieges and tournament formats work together.
### Changed
- The Highcairn sample pack supports Crownless 6.
### Under the hood
- The browser suite now covers behavior only; the optional Linux screenshot-baseline system was removed.
- The Prototype D scenario begins with the enemy already encircling its fort, so its dispossession path no longer depends on AI siege rolls.
- The Phase 8 retake scenario declares war on the fort's current controller, which may change during its oath sequence.
- Owner play and balance observations after release are listed in `docs/PENDING-CHECKS.md`. Long-world realm consolidation is deferred to Phase 12.

## v5.20.0 — Auto-resolve, military balance and the world (P11-20) · 2026-11-30

### Changed
- Simulate now judges each troop from its fighting profile: endurance, damage rate, armour, reach, shots and equipment matter instead of a tier number alone.
- The odds say when braced spears blunt enemy horse, or horse can ride down archers without a foot screen.
### Under the hood
- The same cached profile power feeds encounters, reinforcements, contracts, detachments and off-screen world fights.
- The parity lab can fly the timer pilot and labels siege defence as an estimate, not a player Simulate action.
- Checks: parity, economy, three 360-day worlds, focused browser battle and divisions specs (desktop and phone). `npm test` has one independently reproduced unrelated troop-warning assertion failure; lint/typecheck pass with two old warnings.

## v5.19.0 — The lists: tournament formats (P11-19, Milestone M5) · 2026-11-28

### New
- Each great town holds its own kind of tournament, by its custom: the standard lists, own-arms duels, heavy weapons, the archery contest and the mounted lists. Stonebridge also runs the mounted lists; Eastwatch own-arms duels; Hrothgard heavy weapons; Vessara, Calder and Harrowgate archery contests; Merrow and Gullhaven own-arms duels.
- The board tells you the rules before you pay: the kit, who may enter, the prizes and the fee. If you can't enter (no bow, or the greatsword or the lance needs more), it says why and takes nothing.
- Own-arms duels: fight in your own weapon and armour.
- The archery contest: your own bow or crossbow, 30 seconds at the butts from behind the mark; a far target scores more; beat each round's archer.
- Heavy weapons: a lent greatsword against greatsword champions. The mounted lists: a lent lance and rouncey, rider against rider.
- How to Play: "Tournaments".
### Changed
- Each opponent has a style by round and kind of tournament; your rival keeps theirs. A lost bout says the style that beat you.
- A town's prize falls with each win there in the same kind of tournament; another town or kind pays in full.
### Under the hood
- `data/tournaments.js`: `formats`, `traditions`, `grounds`; `js/tourney.js`: `pickFormat`, `kitFor`, `ineligible`, the contest (`beginContest`, `onTarget`, `update`); two one-line hooks in `js/combat.js` (a contest target is scored, never hurt; the round ends on time). A new lists-only troop, `lists_champion` (`lists: true`: not in the troop tree or lords' ranks).
- Save: `tourney.hosts[*].format` and `won`, the open tournament's and bracket's `format`, through `sanitize` (none read as the standard lists); no migration (D-P11a).
- `scripts/duel-lab.js --tourney --format …`.
- Tests: `tests/tourney.test.js` 16 (6 new); `tests/browser/tourney.spec.js` 3 a project (own arms and the archery contest by real taps). `npm test` 1,129 pass; lint clean (two old warnings); browser `tourney`, `settlement` 30 pass.

## v5.18.1 — After the night run · 2026-11-28

### Changed
- Defending a fort, fewer of its garrison stand on the stretch of wall the enemy climbs (85% instead of 95%): fought defences were won far more often than their odds said.
### Under the hood
- The night run of 5.18.0 (owner's yes): `npm test`, siege and field parity, the extras, the whole slow suite, the full browser suite and the 30-year run; results and what stays open in `docs/PENDING-CHECKS.md`. The visual baselines could not run (Docker did not start).

## v5.18.0 — The walls and other special fields (P11-18) · 2026-11-28

### New
- On the walls nobody rides: your riders and the enemy's fight on foot, at a walking soldier's pace. The siege's card says so before you storm, and if your own horse stays below.
- A pike is too long for a ladder. Climbing with one, you draw your other weapon, or sling the pike and climb with your fists ready, and take it up again at the top. The siege's card tells you first.
### Changed
- Storming a fort, more of its garrison meets you on your stretch of wall (70% instead of 58%): fought assaults were won far more often than their odds said.
- The walls' field notes: the fight is at the ladders, the gate and the walkway; no horses.
### Under the hood
- `units.afoot` for fields with `mounts: false`; a weapon family's `ladder` field (`'no'` for the pike, checked by the content checks); `assault.ladderPlan`, `heroHands`, `canDraw`, `fieldLine`; two gear-text lines (`ladder_other`, `ladder_fists`).
- Tests: `tests/assault.test.js` 17 (6 new); `tests/browser/assault.spec.js` 3 (the field line, a climb with a pike), desktop and phone.
- Checks: `npm test` 1,123 pass; lint clean (two old warnings); browser `assault`, `sieges`, `extras` pass on both projects.

## v5.17.0 — Prepare and the battle report (P11-15, Milestone M4) · 2026-11-27

### New
- **Prepare shows your own line:** what you will fight with (drawn), on horse or on foot, and your shots if you carry a bow. One tap uses your other weapon, one tap fights on foot. The weapon you choose is remembered for that kind of field, and used when there is no time to prepare.
- **Only what your company knows of the enemy:** a band you can see: about how many, and whether foot, archers or riders. With a scout: their estimate and how they are armed ("about 20, mostly axes, some maces and some bows"). A lair, or a band that bursts from cover: unknown.
- **The field in words:** a rise where archers shoot further, a ford, thick or scattered trees, open ground, the walls. Each setup says what it does against this enemy, when enough is known of them.
- **The battle report:** after a fought battle, one line says who won, the losses on each side and how long it took. Tap More for each division's kills, losses and breaks, your own blows, blocks, staggers, shots and hits, what stood out (a shield wall that held against arrows, spears that stopped a charge, a flank that broke them), and who did what.
- How to Play: "Preparing for battle".
### Changed
- Prepare no longer shows the enemy's exact number. A finding is said once (a horse's requirement was said twice).
- The result screen of a fought battle keeps crowns, renown, XP and loot on top; the counts, the names and the rest are under More. Auto-resolve's screen is as before.
- Choosing on the character sheet which weapon battles start with makes it the default again on every field.
### Under the hood
- `js/report.js` (new): a battle's tally, fed by one-line hooks in `combat.hit`, `stagger`, `startAttack`, `loose`, `morale`'s rout and `groups.braceAgainst`. It only counts: the golden battles are unchanged.
- `js/prep.js`: `known`, `makeUp`, `terrainNotes`, `against`, `kindOf`, `useRemembered`, `chooseLoadout`. The loadout memory is P11-02's saved `loadout.last`: no save change.
- Tests: `tests/report.test.js` (new, 6), `tests/prep.test.js` (+6), `tests/browser/prep.spec.js` (new, 4 a project).
- Checks: `npm test` 1,117 pass; lint clean; the full browser suite 344 pass, two load flakes (archery, battle-size) pass alone.

## v5.16.0 — Masters at arms and the practice yard (P11-17) · 2026-11-27

### New

- Learn lance couching in Stonebridge, the longaxe in Hrothgard, pike bracing in Calder, and the horse bow in Merrow or Gullhaven. The armoury tells you who teaches each weapon and the Journal tracks your next step.
- Use the practice yard to spar, shoot at targets or ride a course in your own kit. You can leave at any time. Only the hero’s record changes.
- Pay a master 100 crowns to reclaim points you spent. You keep your completed training.

### Changed

- If war closes a master’s town, look for the lesson at an accessible free port. A failed drill can be retried after a day on the fee you already paid.

### Under the hood

- Specialist lessons use the duel engine. World data can also require a tournament round or contract reward.
- Lesson progress and practice records have save defaults. There is no schema step.

## v5.15.0 — Combined arms and the tactics lab (P11-14) · 2026-11-27

### New
- Archers behind a formed line are screened: enemy foot and riders have to get past the line and stop singling them out. Riders still hunt archers left in the open.
- Trees give cover: an arrow at someone standing among them is often stopped by the trunks.
- The setups read the enemy you can see: Balanced keeps its cavalry on a flank and sends it in when your archers first loose (or after a few seconds); Defensive forms a square instead of a shield wall when the enemy has many riders; Aggressive goes in a wedge.
- An enemy army plans the same way: a wedge when it is much the stronger, a wall or a square when it is the weaker, its horse sent in on its own first volley.
### Changed
- A column on Charge marches in its shape and breaks into loose ranks when it reaches the fight.
- On Follow, a formed division breaks off for a foe as close as it always did (on Hold it keeps to its places).
- Prepare's setup descriptions and How to Play "Orders and formations" say all this.
### Under the hood
- `scripts/tactics-lab.js --compare`: the seven comparisons (screen, brace, flank, wall, hill, forest, hero).
- `js/formations.js` `screens`, `coverOf`; `js/prep.js` `choose`, `seenFoe`, a plan's `timed`; `js/combat.js` the enemy's choices, `enemyVolley`; `js/tactics.js` a timed order due on the volley or a time, aimed at the enemy's middle.
- Tests: `tests/tactics-lab.test.js` (new, 7; about 47 s), `tests/prep.test.js` (+1), `tests/formations.test.js`, `tests/extras.test.js`, `tests/browser/divisions.spec.js`; golden battles recorded again. `npm test` 1,093 pass.

## v5.14.0 — Regional arms (P11-16) · 2026-11-27

### New

- Town armouries stock eight regional weapons, two horses and the Ostrand Kite. Find the compact horse bow in Merrow and Gullhaven.
- Look for “Made here” in the armoury and open the gear notes on a soldier’s card to find the local arms.

### Changed

- Regional gear can turn up in high-tier loot. Its home markets keep selling it when their towns change hands.

### Under the hood

- The Art gallery shows the new equipment. The longaxe has its own silhouette. The horse bow and arbalest use the kit’s recurve and windlass parts.
- The knight’s lance, longaxe, flats pike and compact horse bow need specialist training. P11-17 adds the masters.

## v5.13.0 — Formations and orders that hold (P11-13) · 2026-11-27

### New
- Formations hold. On Hold a formed division keeps its places: each soldier fights only what comes close to their place and steps back into it, instead of chasing. On Follow they keep their places beside you.
- Each formation shows its character: a shield wall shares its blows along the shields and holds far longer, a line meets one foe a place (a sword can't catch several of you), a wedge's first blow breaks the ranks it strikes, a square has no flank, a column marches through trees, and loose ranks are wider so arrows find fewer.
- Flanks: a blow from the side or behind a formed division lands harder and shakes it more.
- Ranks: ORDERS shows how much of a formed division is in its places; below half, the formation helps nobody until it closes up.
- Every order says what it is doing: a small flag over each division on the field, the small map and the tactical map (holding, following, moving, charging, engaged, waiting, done, or ! when it can't), and in ORDERS beside its name, with the reason when it can't ("a line forms on Hold or Follow", "too few to form a shield wall", "the ford breaks their ranks").
- The tactical map shows where each soldier of a formed division should stand.
- How to Play: "Orders and formations".
### Changed
- Soldiers aim their blows at the one they fight. Before, a blow could only go one of four ways, so a spear's or pike's narrow thrust missed a foe standing at an angle: in a crowd a quarter to a third of them missed. A rider is struck as before.
- A division of fewer than four stays loose, and says so.
- Thick forest breaks every formation but a column (fords break all, as before).
- An enemy army forms its foot in a line when it holds.
### Under the hood
- `js/formations.js`: leash, frontage, flanks, `breakRanks`, `sharePressure`, `atBay`, cohesion (`tick`, every 0.25 s), `orderStates`; `js/combat.js`: aimed blows (`USE_AIM`), the leash in the AI, flank damage, the enemy's line.
- `scripts/crowd-lab.js` (new): the pairs at n against n, loose or one side holding in a formation. `scripts/tactics-lab.js`: `form:<kind>` plans and `--enemy <army>` (`horse`, `bows`).
- Tests: `tests/formations.test.js` (new, 13); `tests/browser/divisions.spec.js` (+1); `tests/extras.test.js` (a wall of four); golden battles recorded again. `npm test` 1,082 pass.

## v5.12.4 — Several agents at once (D-AG1) · 2026-11-27

Nothing in the game changed. P11-12 is approved (the owner, after the phone's stress test), so milestone M3 is complete.

### Under the hood
- `AGENTS.md`: one rulebook for every agent (Claude Code reads it through `CLAUDE.md`, OpenAI Codex directly), with the owner's standing rules that had lived only in one agent's memory.
- `docs/AGENTS-WORKFLOW.md`: one task a branch and worktree, the branch as the claim, which tasks may run side by side (first P11-13 beside P11-16), separate ports, a per-task change note (`docs/changes/`) so shared files are written once at merge, versions in merge order, how any agent merges.
- `npm run agents` (`scripts/agents-status.js`): every agent branch, its worktree, how far ahead and behind `main`, its files, and overlaps between branches.

## v5.12.3 — The storybook look, measured (P11-12e) · 2026-11-27

### Changed
- **Battles draw lighter again:** grass and trees on the field cost about as much as in 5.11 (they had doubled the drawing time with the new look).
- **Shorter necks:** heads are back where they were; the neck just joins head and shoulders.
- **The old 5.11 figures are gone** (Debug → "Old figures" with them), and so are the old buildings, trees and props the storybook ones replaced.

### Still to come before Phase 11 goes on
- The owner's phone numbers (Debug → "Benchmark: P11-12 scenarios") and the owner's final look at the graphics; then the Linux screenshot baselines.

## v5.12.2 — One look for every screen (P11-12d) · 2026-11-27

### Changed
- **Every screen** in the storybook colours: deep navy panels with a warm gold rim and cream text, from the title to the market, the Party sheet and the dialogues. Every screen does what it did.
- **A smaller, quieter HUD everywhere:** the status box and the buttons are compact, the joystick and the battle buttons smaller and see-through, so more of the town, the map and the field shows on a phone. Every control is still easy to tap.
- **Coloured icons** for weapons, armour, shields, helmets, horses, quivers and trade goods, with their own shapes for greatswords, greataxes, pikes, longbows, round shields, kettle hats and great helms.
- **Logs and Debug** (testing tools) no longer sit on top of a conversation.

## v5.12.1 — The storybook look everywhere (P11-12c) · 2026-11-27

The owner accepted the Stonebridge slice, so the look now reaches the rest of the world. Nothing in play has changed.

### Changed
- **Necks:** every person now has one, in every view and in their portrait (the owner's one request at the slice).
- **All eight towns** in the storybook look, each in its own materials and colours: Eastwatch's whitewash and terracotta forum, Hrothgard's timber halls under turf on its cold hill, Vessara and Calder in pale plaster, Merrow on its river, Gullhaven's harbour, Harrowgate's grey stone on the cliff; by day and night. The compact HUD in every town.
- **Battlefields, sieges and the map** in the same warm palette, with the new trees, bushes and props. The fields, the walls, the crossings and every place on the map are where they were.

## v5.12.0 — The storybook look: Stonebridge (P11-12b) · 2026-11-27

The vertical slice of the new look the owner approved: every person in the game is redrawn after the approved character design, and Stonebridge's streets after the approved concept. **For the owner's eyes first:** the rest of the towns, the battlefields, the map and the screens wait until the owner accepts this slice. Nothing in play has changed: the same battles, the same rules, the same streets.

### Changed
- **People everywhere** (streets, battles, the map's parties, the creator, the gallery): full-bodied storybook figures with soft round heads, little faces of their own (eyes, brows, noses, mouths, beards), side views with one eye and no ear, separate arms, hands, legs and boots, and the clothes, armour, helmets, weapons and shields they really carry, in every facing and every move: walking, swinging, thrusting, guarding, drawing a bow, winding a crossbow, staggering, falling, and on horseback.
- **Horses** are redrawn to match, a little larger, the rider in the saddle.
- **Portraits** are the same people as the figures: Hilde in her dialogue looks like Hilde in the street.
- **Stonebridge:** a warm meadow, the Grey Ford Inn with its timber frame, tiled roof, front gable, awning and sign, the slate muster hall with its banner and shields, a thatched cottage, the elder's house and its round tower, a well with its winch, the market stall, a plaza of single cobbles, rounded trees; people at a friendlier size, names on the buildings and over the heads, by day, dusk and night.
- **Stonebridge's HUD** is compact: a smaller status box and buttons, a quieter joystick and a small TALK button, so the town stays in view on a phone.

### For testing
- **Debug → "Old figures"** shows the 5.11 people for side-by-side comparison. **Debug → Art gallery** opens on the slice: Stonebridge's people enlarged in four facings and every pose, their portraits, and riders with every weapon.

### Under the hood
- `js/art/figures.js` rewritten inside its contract (the hand, the weapon tip and the glint unchanged); `js/art/story.js` (new) the storybook kit; `js/art/classic.js` the 5.11 figures for comparison.
- `tests/storybook.test.js` (no ear in profile; every part in every facing and pose, mounted too; one set of features; street and portrait one person; every town's layout fingerprinted at 5.11). The parity guard and the golden battles unchanged and passing.

## v5.11.1 — The storybook look: the baseline (P11-12a) · 2026-11-27

The first step of the graphics, UI and performance milestone the owner approved (P11-12, decision D-P11m): the warm, simple storybook look of the approved Stonebridge concept and the character workshop v0.7, built into the game's own renderer in five steps. This one measures the game as it is, so every later step can be compared. Nothing you see or play has changed.

### New (for testing)
- **Debug → "Benchmark: P11-12 scenarios"** (and "at 0.75×"): the battle benchmark for a mixed field, every realm's troops, a mounted hero, an archer hero, a cavalry-heavy and an archer-heavy field and a siege, at 40, 100, 150 and 200 at once (about 15 minutes); frame-time percentiles, simulation and drawing per frame, the bake cache. For the owner's phone.

### Under the hood
- `scripts/bench-browser.js --scenarios … --zoom 1,0.75`: the same headless; `scripts/screens-storybook.js <label>`: before-and-after screenshots of the real game (local, git-ignored).
- `tests/sharpness-parity.test.js`: the same seeded battles end exactly alike at Sharp, Balanced and Fast and at both zooms, drawn through the art: the guard for the whole overhaul.
- The plan: `docs/NEXT-TASKS.md` P11-12a–e, `docs/PHASE-11-PLAN.md` D-P11m, `docs/STORYBOOK-INTEGRATION.md` (the handoff, the native contracts, the gaps); the baseline in `docs/PHASE-11-VALIDATION.md`.

## v5.11.0 — Troops by their weapons (P11-11) · 2026-11-27

Every soldier now fights with the weapon you see in their hands.

### Changed
- **A troop's reach and shot are its weapon's:** Valedorn's longbowmen outrange shortbows, the League's crossbows fly fastest and punch through armour, maces and axes are a little shorter than swords, spears and pikes reach furthest.
- **Spears and pikes brace against horse by their weapon;** the Legionaries and Pavisiers still brace behind their shields. Pikemen now parry with the pike.
- **Veterans are better equipped rather than just tougher:** tier 3 troops have a little less HP and more armour (and, since 5.10, a better way of fighting).
- **Fine kit** from your blacksmith is a better weapon and a step of armour: more damage and armour, a little less HP than before.
- **Lords fight in their realm's best kit, as veterans,** with less raw toughness.
- **Companions** reach as far as their weapon, and block only with a shield.
- **The soldier's card and the troop tree** now say what each troop carries, wears and how it fights: "Sword and shield, mail. In battle: fights patiently, guards well…".

### Under the hood
- `data/troops.js`: every troop names its `weapon`; reach, shots and braces from `data/weapons.js` (a family's `brace`). Packs: a troop's weapon is checked (one without gets one from its look, with a warning). `docs/WORLD-FORMAT.md`.
- `scripts/realm-lab.js`: each realm's lines against each other. Found: spears, pikes and axes win alone and lose in packs, for formations and combined arms (P11-13, P11-14).
- `tests/troops.test.js` (+8). Golden battles recorded again.

## v5.10.0 — Fighters who think (P11-10) · 2026-11-27

Enemies, your soldiers and tournament fighters no longer all fight the same way. The first task of milestone M3, "The armies of the realms".

### New
- **Fighting styles:** a looter brawls (wild, slow to guard); a trained soldier keeps its guard; a veteran waits, guards well and strikes when you miss; a spearman keeps you at the end of its spear; a heavy fighter waits for an opening, then hits hard; archers keep their distance and step back from anyone who closes; riders hunt archers, stay clear of spears facing them, and ride out to charge again when they get stuck.
- **Everyone plays by your rules:** they see only what you see (a swing wound up, a stumble, a lowered shield) and react a moment later, never at once. Holding Attack still beats a brawler; against a veteran it gets you hurt. Step out of reach, let them miss, and strike while they recover.
- **Tournament fighters** each have a way of fighting: the first comes straight at you, the second hides behind a shield, the finalist waits for your mistake. Your rival always fights the same way.
- **The soldier's card and the troop tree** say how each troop fights ("In battle: fights patiently, guards well…").

### Changed
- The semi-final's fighter is a little less tough (the shield-wall makes up for it).
- Big battles at a size of 100 between equal-ish armies are no longer lost far more often than Simulate says.

### Under the hood
- `data/styles.js` (`fighting_styles`, a pack table, checked; a troop's or a round's `style`), `js/styles.js` (`CL.styles`: `melee`, `archer`, `riderTarget`, `rideOut`, `detailed`, `reaction`, `guardUse`). The full style within 360 px of you and in every duel. `duel-lab.js --ai`.
- `tests/ai-styles.test.js` (11). Golden battles recorded again. Measured in `docs/PHASE-11-VALIDATION.md` "Fighting styles".

## v5.9.0 — Controls, feedback and teaching (P11-09) · 2026-11-27

The controls for swords, bows and horses made whole, on the phone and the PC. With this, milestone M2, "Bow and horse", is ready to play.

### New
- **Switching weapons on the phone:** a small badge on ATTACK's top edge shows your other weapon; tap it to bring that weapon to hand. Settings can make it a **swipe across ATTACK** instead. On a computer, Q. Asked for mid-swing, the switch comes as soon as the swing is done.
- **ATTACK and BLOCK show what's in your hands:** a sword, an axe, a bow, a lance, your fists; BLOCK your shield, or the weapon you guard with (greyed out with neither).
- **Hints when they matter:** after your first fight's controls card, one short card the first time each comes up: a swing that misses, a shield giving way, drawing a bow, and now **your second weapon** and **riders**. Each shows once and pauses nothing.
- **How to Play → Fighting** now goes by stage: your first fight, your second weapon, bows, horses.
- **Settings:** Switch weapon (the badge or a swipe), **Assisted aim** (on: the game picks a bow's target; off: you shoot where you face) and **the glint** on a weapon wound up at you (on).

### Fixed
- **Nothing stays held by mistake:** a pause, a card, Help, Settings, the tactical map, the battle ending, a weapon switch, the page going to the background or the phone turned upright now let go of ATTACK, BLOCK, the keys and the stick. A drawn bow is let down, not loosed.
- **Two thumbs:** lifting your thumb off the stick no longer lets go of ATTACK held by the other (it loosed a drawn bow). With a thumb on the stick, a tap on MAP, ORDERS, Pause, zoom or the switch badge now works (it did nothing).
- **With Reduced effects, and in battles of more than 80,** you still see your own fight's cues (a miss, a block, a broken guard, a stagger), and the glint stays, as a still mark.
- **Sieges defended on the walls** were lost almost every time once your hero no longer cut down attackers by the dozen. Now a soldier on a ladder is off balance: no guard, and blows land far harder. Defending is won about as often as Simulate promises, or a little more; storming is a little harder than it was.
- **The escort's wagon** burned in a second, before your soldiers could turn back for it. It now holds out long enough for them: saved in about half the fights when they mind it.

### Under the hood
- `js/input.js` `releaseAttack`, `releaseHeld`, `tapOnRelease`; hold buttons count their pointers; `CL.gear.switchWeapon` keeps a switch asked for mid-swing (`loadout.wanted`). `js/combat.js` `CLIMB`; `CL.objective.WAGON.hp` 120. Settings `switchControl`, `aimAssist`, `glint`. Tips `switch`, `riders`; help topics' `sections`. Icons `lance` and `fist`.
- `tests/browser/controls.spec.js` (new, 19); `tests/tips.test.js` (+2), `assault.test.js` (+1), `art-battle.test.js` (+1). Golden battles recorded again (the assault). To confirm on the next long run: the siege parity, the battle extras and the whole battle parity (`docs/PENDING-CHECKS.md`).

## v5.8.0 — Fighting from the saddle (P11-08) · 2026-11-27

You can ride into battle. With M2's last task (P11-09) still to come, this is the horse half of milestone M2, "Bow and horse".

### New
- **Ride into battle** on a horse trained for it: the **Rouncey** (light, Riding 1), the **Courser** (the fastest and frailest, Riding 3) or the new **Destrier** (a warhorse: the heaviest, slowest to turn, hardest to bring down, the hardest charge; Strength 7 and Riding 3). A **Nag** only carries you on the road.
- **Steering a horse:** it turns toward the stick at its own rate and gathers speed while you hold a direction; let go and it slows. At a gallop you ride through foot soldiers and your blow lands harder. Braced spears and squares stop the charge, and the horse rears and is hurt.
- **The War Lance:** its damage comes from the horse's momentum, next to nothing standing still.
- **Your horse can be hurt:** half of every blow that lands on you falls on it; if it goes down you are thrown and fight on foot. It is fine after the battle.
- **Dismount** in the Orders panel (or X): on foot for the rest of the battle, no getting back on.
- **Where you can't ride:** the walls, a courtyard and the lists; Prepare says whether you will ride, with a choice to fight on foot (remembered), and warns that a company on foot can't keep up with a gallop.
- **From the saddle:** a sword, axe, mace, spear or lance works; a greatsword and a shortbow less well; a greataxe, pike, longbow or crossbow not at all (you fight on foot with them). A gallop throws a bow's aim.
- **Riding** now works: a horse turns and gathers speed faster, and a weapon's or bow's penalty from the saddle is smaller. How to Play → **On horseback**.

### Measured
- Mounted styles are viable and distinct: a lance knight beats foot soldiers and an archer and loses to a rider; a horse archer beats archers and riders and loses to shielded foot. Riding circles round a foe never cuts anyone down (spears and riders kill the circler; otherwise the stall rule ends it).
- **Riding ahead of a company on foot is costly:** with the hero on a rouncey, the outnumbered skirmish is lost every time (on foot 58%): the hero gallops in alone. For P11-13 (orders that hold) and P11-20.

### Fixed (the night run of 5.7.0)
- **Armour steadied too much:** mailed soldiers were all but impossible for a sword to interrupt while they still interrupted you, and a company that fought a lot lost far more often. Armour's steadiness is now gentler (mail +0.5, leather +0.25, a gambeson +0.1) and a sword interrupts a little harder.
- **High ground** let archers shoot further but their arrows still weakened and fell at the usual range: now the flight is longer too.
- **An arrow** a shield stops wears it down a quarter as much as a sword's blow.
- **Still open, for the next task:** a siege defended on the walls is lost far too often, the escort's wagon is never saved, and the bots earn less (`docs/PENDING-CHECKS.md`).
- The screenshot baselines are recorded (and no longer break on a new version number).

### Under the hood
- Horse items' `mount` (battle, speed, accel, turn, hp, charge), checked; each family's `mounted` use; maps' `mounts: false` (the lists, the courtyard, the walls). `CL.gear.rideState`; `js/combat.js` `mountHero`, `rideHero`, `saddleBlow`, `unhorse`, `dismount`. Companions don't ride yet (P11-11).
- `tests/mounted.test.js` (10), `tests/browser/mounted.spec.js` (2); the rider and circler pilots; `duel-lab.js --mounted`.

## v5.7.0 — Bows and crossbows in your hands (P11-07) · 2026-11-27

You can fight as an archer. Every shot now flies by its range, and nothing passes through a target however fast it flies.

### New
- **Bows for the hero.** Hold ATTACK to draw (a ring round you fills), let go to loose; a tap looses as soon as the bow is drawn. You walk at half pace while drawing. New in the armouries: the **Shortbow** (every town), the **Hunting Longbow** and the **Light Crossbow** (the bigger towns), and a **Full Quiver** (more arrows); the bows turn up as loot too.
- **The game aims for you:** the nearest foe in front with a clear shot (or the one you last shot), shown by a ring of marks under them, and it leads anyone moving. On a computer you can aim with the mouse instead (Settings, on by default); on a phone a setting (off by default) lets a finger on the field aim while the other thumb moves. "Too far" and "No clear shot" say why a shot has nothing to go to.
- **A crossbow** loads itself while you stand still, then a press looses it: slow, but flat, fast and piercing. **Strength** loads it faster; **Archery** draws a bow faster, aims truer and hits harder. A longbow draws slower in mail.
- **A quiver each battle:** your count is beside your health ("Arrows 24"), filled again after every battle (arrows are never bought). When it runs out, your other weapon comes to hand, or your fists ("Out of arrows: drawing your Arming Sword"). A switch loses a draw or a reload.
- **How to Play → Bows and crossbows**, and a hint the first time you hold a bow.

### Changed
- **Every shot flies by its range:** full damage to its effective range, then weaker, and it falls at the end of its flight. Shots are swept along their path each step, so no speed passes through anyone; terrain stops them along the way too. Soldiers' arrows follow the same rule (the golden battles are recorded again).

### Under the hood
- `data/weapons.js`: the bows' and crossbow's `maxRange`, `draw` and `ammo` (bounded for packs: range 60–600, speed 120–900, draw 0.2–4 s). `js/combat.js`: `loose`, the swept `updateArrows` through a grid, `aimTarget`, `lead`, `heroShoot`, the quiver. `js/gear.js` `ammoOf`.
- The **archer** pilot (`tests/helpers/pilots.js`); `duel-lab.js --ranged`; `bench-battle.js --archers` (two in five shooting: 3.30 ms a frame at 200).
- `tests/archery.test.js` (10), `tests/browser/archery.spec.js` (2).

## v5.6.0 — Armour, weight and movement (P11-06) · 2026-11-26

What you carry now weighs on you. Heavy armour still protects, but it costs pace and tempo, so light and heavy are both ways to fight.

### New
- **Your load.** Party shows what you wear and wield against what your Strength carries easily, in words and a bar: light, medium, heavy (slower) or too heavy (much slower). A carried second weapon and a slung shield count; your pack and your horse never do.
- **What the load does:** light costs nothing; medium slows you a little; heavy and too heavy slow your walk, your start (a moment to reach full pace) and your recovery after a blow. You can always walk.
- **Strength** now also raises what you carry easily; **Agility** lessens everything a heavy load costs.
- **Armour steadies you:** mail (and less so leather and a gambeson) makes you harder to interrupt, troops too.
- **Maces hit through armour:** a mace's blow ignores a share of the target's armour, as a crossbow's bolt will.
- **The gear check says so:** "Your gear is heavy (18 of 14): you move and recover slower", on the sheet, and in the armoury when a piece would tip you into it.
- Every origin starts light.

### Under the hood
- `data/character.js` `encumbrance`: the capacity (12, +1.2 a point of Strength above 5), the four bands, Agility's 6% a point, a speed floor of 60%, armour's poise. `CL.profile.loadOf`, `capacityOf`, `encumbrance`; the hero's profile carries `load`, `capacity`, `band`, `ramp` and `drawFactor` (for 5.7.0's bows). Companions' gear is a load too.
- `pierce` on the families (the mace 30%, the crossbow 30%); `mitigate(raw, armour, pierce)`.
- `duel-lab.js --styles`: five foot styles. Item weights are checked (0 to 20).
- **Golden battles recorded again** (troops' poise and the mace's pierce change them).

## v5.5.0 — Melee rhythm and defence (P11-05) · 2026-11-26

How you fight now matters. Every weapon has its own rhythm, a miss costs time, shields can be worn down, and the hero fights on the same body rules as everyone else. This is milestone M1, "The weapon in your hand", for the owner to play.

### New
- **Each weapon fights differently.** A sword is quick and catches up to three in front of you; an axe and a mace are shorter and slower, the axe wears shields down and the mace interrupts; a greatsword reaches further, sweeps wide and recovers slowly; a greataxe hits hardest and slowest; a spear reaches furthest with a narrow thrust.
- **New weapons:** the **Ash Spear** (in every town, a shield allowed), the **Greatsword** and the **Greataxe** (in the bigger towns; Strength 7 and Two-Handed 1). The greatsword can also turn up as loot.
- **A miss costs time:** a swing at nobody recovers longer, so a held Attack gives a patient foe openings. "Missed" or "Out of reach" says so.
- **Interruptions within limits:** a heavy blow that lands in someone's windup interrupts it, but nobody can be interrupted twice in quick succession, and repeated hits push less each time.
- **Shields wear down.** Every blocked blow presses a shield; enough break the guard and lower it for a moment ("Your guard is broken!"). The **Shield** skill now works: more before it breaks, quicker recovery, a little wider.
- **Weapon guard:** with a two-handed weapon or a spear and no shield, Block raises the weapon and takes part of a frontal blow.
- **Honest soldiers:** shield troops raise their shields a moment after they see a blow coming (quicker the better they are), and never while recovering from their own swing.
- **You are one of them (D-P11d):** your reach and attack rate are your weapon's, your walking pace your own (Agility helps; mail slows a little, until 5.6.0 weighs your load). One-Handed, Two-Handed and Polearm train their weapons: more damage and a slightly quicker recovery.
- **Feedback:** a glint on a weapon tip wound up at you, a dust arc for a miss, a split arc for a broken guard, marks for a stagger, and sounds for each. How to Play → **Fighting**; two hints the first time you miss and break a guard.
- **Timed parry, an experiment** (Settings, off by default; D-P11j): Block raised just before a blow lands turns it aside and opens the attacker. It stays only if the owner likes it.

### Changed
- **Battles play differently** (on purpose): the golden battles are recorded again. Measured (40 seeds): fought by a button-masher, 6 to 21 points over the stated odds (the outnumbered company +6, was +16); a fighter who strikes into openings beats footmen, huscarls and legionaries without a scratch and wins the lists; the masher wins the first two rounds and loses the final.
- One-Handed now trains only swords, axes and maces.

### Under the hood
- `data/weapons.js`: each melee family's windup, active and recovery, `miss`, `maxTargets`, `stagger`, `poise`, `shieldPressure`, `knockback`, `moveDuringAttack`, `guard`, `skill` and `skillRecovery`; one cooldown for the hero and everyone. `data/character.js` `body`: the hero's pace. The bounds are checked for packs too.
- `js/combat.js`: the whiff, targets nearest first, stagger, knockback, shield pressure, the weapon guard and the parry. `js/groups.js`: the guard's reaction. The tap buffer is measured to when you're next ready.
- `tests/melee.test.js` (13). The simulation at 200 fighters: 3.47 ms a frame (P11-00 3.19, +9%).

## v5.4.0 — The equipment you see (P11-04) · 2026-11-26

The hero now looks like what they carry, everywhere. Nothing about how battles play changed.

### New
- **The hero in their gear.** The weapon in hand, the shield in hand or **slung on the back** (a two-handed weapon or a bow), the helmet or a bare head, the armour, gloves and boots: in battle, the portrait, Party, the creator (in your origin's starting kit), the town's streets and your company on the world map. A switch in battle shows the other weapon at once.
- **Companions** wear the gear you give them; **tournament fighters**, you too, fight in the lists' loaner kit (its helm and gambeson now show).
- **Item icons**, drawn in code, beside every piece of gear in Party, the armoury, the blacksmith and Prepare: a weapon by its kind, body armour by its class, named in words for screen readers.
- **New parts** for what Phase 11 brings: a mace head, the greatsword with both hands on its grip, the slung shield, the recurve bow and the arbalest's windlass, and the bascinet. **Debug → Art gallery → Arms and armour** shows them all.

### Under the hood
- Every item has a `look` (`data/items.js`), checked by slot and against its family; a pack's piece without one gets a default. `G.fig.heroFrom` replaces `heroFor`.
- **Mounted is a state** (`u.mounted`, `CL.units.mounted`), set from the troop: cavalry rides exactly as before.
- **Caches:** a look's key carries the kit's signature; a big battle of every realm with switches stays under 3,000 baked pictures (2,006 measured). Drawing at 40 fighters 0.9 ms a frame (P11-00: 0.8–0.9).
- A troop's look is checked against its weapon family, not its shot's speed or reach.
- Fixed: 5.3.0's typecheck error in `js/gear.js` (a finding's `stat`).
- **Golden battles unchanged.**

## v5.3.0 — The progression budget and equipment requirements (P11-03) · 2026-11-26

Levels go to 20, two new skills join, and the better gear needs a little Strength or skill to use. Ordinary gear needs nothing, and battles fight as before with it.

### New
- **Level 20.** Levels 1–10 come as before (level 10 around day 50); after 10 each level costs 550 XP more than the last, so level 15 comes around day 135–145 and level 20 in a long campaign (around day 280–325, measured). A skill point each level and an attribute point each even one, as before: 19 and 10 by the cap.
- **Two-Handed and Polearm**, two new skills (D-P11c). Every combat skill now says what it does, and from which update it starts working (Two-Handed, Polearm and Shield from 5.5.0, Archery 5.7.0, Riding 5.8.0).
- **Agility and Strength have their jobs.** Strength: health, and what heavy weapons, armour and crossbows need. Agility: a quicker recovery and less slowing in armour, from 5.5.0 and 5.6.0. The creator and Party say so.
- **Requirements.** The War Mace needs Strength 6; the Knight's Sword One-Handed 3; the Iron-Rimmed Heater Shield 2; the Bascinet Strength 6; the Mail Hauberk Strength 7. Party, the armoury, the blacksmith and Prepare say what a piece needs, what you have and how to get there ("Spend 3 skill points on it", or "More points come as you level"), with a lock mark as well as words.
- **Kept, never taken.** A piece you can't use yet stays on you or in your pack; in battle it stays with the baggage. A weapon you can't wield gives way to your other one, or to your fists, and the battle says so.
- **What your points would unlock.** Party names the gear you have that your points to spend would let you use, and so does a level-up after a battle.
- **Party → What each attribute and skill does**, and **How to Play → Your character**.

### Under the hood
- `data/character.js`: the ten skills' and the four attributes' words, and `budget { cap: 20, middle: 10, late: 15 }`. `character.baseSkill` and `baseAttribute` (what requirements read: points, origin, story, training; never an item's, a companion's or the retinue's bonus) beside the effective `skill`. `character.retrain` gives back every point spent, for P11-17's masters; `spent` records them.
- **Requirements** on items (`req { str?, agi?, skills?, training? }`) or as a family's default (greatsword, greataxe, pike, lance, longbow, composite bow and crossbow, for the weapons to come), held to the rule of `docs/PHASE-11-PLAN.md` §7.3 by `CL.gear.ruleProblems`: at load, for packs and for worlds. Village and kit gear needs nothing; a town's at most what level 10 reaches with half its points; a rare piece level 15's.
- **The save** gains `character.spent`, `character.training` and the two skills by defaults (no schema step).
- **Golden battles unchanged.**

## v5.2.0 — Carried and wielded (P11-02) · 2026-11-26

You can carry two weapons, and the game tells you in words what your gear means. Battles fight as before unless you carry a second weapon.

### New
- **A second weapon.** In Party, **Carry second** puts a weapon in the new second-weapon slot.
  - Choose which weapon a battle starts with, or **Swap weapons**.
  - In battle, **SWITCH** (Q) brings the other to hand in 0.4 s: no blow or block meanwhile, and not while you swing.
  - Each weapon keeps its own cooldown, so switching never makes one ready sooner.
- **The gear check.** Party, the armoury, Prepare and the tournament card say what a kit means, each with a mark as well as words:
  - a weapon that needs both hands, or a bow, slings your shield on your back (it doesn't protect or block until you switch back);
  - you carry no weapon;
  - the lists' loaner kit.
- **Compare.** A weapon in your pack or the armoury says how it differs from yours: damage, reach, speed in a word, one hand or two.
- **Buying with a warning.** A piece the check says you couldn't use can still be bought, after a second tap that names why. Nothing the game sells does so yet: requirements come in 5.3.0.
- **How to Play → Your gear.**

### Changed
- **A new slot for a quiver** (empty until bows come, P11-07). It shows on the sheet only once something is in it.
- Taking off your weapon makes your second weapon the first.

### Under the hood
- `js/gear.js`: the loadouts, the one gear check (`check`, `checkItem`, `checkAll`, `bestLoadout`, `battleLoadout`) and the switch in battle. Its words are in `data/gear_text.js`: fixed codes, each line short enough for two lines at 812×375.
- **The save** gains `equipment.weapon2`, `equipment.ammo` and `loadout` by defaults (no schema step).
- **One place for each item:** a seeded run of 2,000 operations (equipping, swapping, buying, selling, forging, battles' loot and capture, tournament bouts, export and import) accounts for every item after each one. It found that an imported save refused a second weapon; fixed.
- **The retired world chooser is gone** ("Which world?", its kept choice in the browser); a save of another world is kept untouched, as before.
- **Golden battles unchanged.** Correction to 5.1.0's notes: there are nine golden battles, not ten.

## v5.1.0 — One combat profile for every fighter (P11-01) · 2026-11-26

Nothing a player can see or feel changed: every battle plays exactly as in 5.0.1. Each fighter now has one **combat profile** that says what their weapon does. Every later Phase 11 weapon and rule is a change to it.

### Under the hood
- **Weapon families** (`data/weapons.js`): sword, axe, mace, greatsword, greataxe, spear, pike, lance, shortbow, longbow, composite bow, crossbow, unarmed. For now each melee family keeps 5.0.0's timing.
  - Every weapon item names its family.
  - Every troop names its weapon, the one its look carries. Its own damage, reach and shot still apply.
- **One profile** (`js/profile.js`) is read by the combat, the AI, the shields, the art's poses and the auto-resolve: timing, cooldowns, the cone of a blow, how many it strikes, the strike range. The hero, Mara, the retinue, a lord in person and a tournament's fighter are all built through it.
- **Golden battles** (`tests/golden-battles.test.js`): nine seeded battles are compared frame by frame with 5.0.1 and are identical. They include the benchmark's, the five parity scenarios, a tournament bout, a lord's battle with the companions, and an assault.
- **Packs** may add weapon families and give a weapon a `combat` block of overrides; the checks keep them in range (`docs/WORLD-FORMAT.md`).

## v5.0.1 — The Phase 11 baseline (P11-00) · 2026-11-26

The first step of Phase 11, "The Art of War". Nothing in play changed. The tools that measure how much timing, equipment and command matter are built, and 5.0.0's numbers are recorded in `docs/PHASE-11-VALIDATION.md`.

### Changed
- **Debug → Battle benchmark** now also reports:
  - the frame time's p50, p95 and p99;
  - the frames that missed 60 fps and 30 fps;
  - the simulation and the drawing at p95;
  - the bake cache's size and hit rate, and the looks built;
  - the memory in use (Chrome only).

### Under the hood
- **Pilots** (`tests/helpers/pilots.js`) fly the hero three ways through the player's own controls: the masher (today's bot), the timer and the turtle.
- **The duel lab** (`npm run duel-lab`): the hero against one fighter, per pilot, weapon, armour set, opponent and tournament round.
- **The tactics lab** (`npm run tactics-lab`): equal armies on Charge, on Auto, or under a scripted plan, with the hero fighting or staying back.
- **The XP pace** (`npm run progression`): the day each level comes, by bot style.
- **The headless browser benchmark** (`npm run bench:browser`): each Sharpness on the desktop and phone profiles. `npm run bench` gains percentiles and the heap.

### Found
- **A shield stops every frontal blow.** A shielded opponent (footman, huscarl, mercenary) is never beaten one on one by holding Attack, waiting for an opening or blocking. A new character can't win a tournament bout that way.
- **Most weapons fight the same.** Four of the five take a looter in the same three blows. Armour only makes a lost fight last a few seconds longer.
- **Command already pays.** With equal armies, a held shield wall, archers behind and cavalry sent in on the first volley win every time with the hero kept back. Charging wins about a third of the time. Auto is uneven: it wins 78% on open ground but 13% on the hills.
- **Levels come fast.** The bots reach level 10, the cap, in about two months of game time.

### Open
- **The owner's 5.0.0 session on the phone** (H-00): P10-T's seven items, then a contract, a lair and a tournament fought both ways, and the questionnaire.
- **For the next night run** (`docs/PENDING-CHECKS.md`): the siege parity and the XP pace over 360 days on three seeds, beside the checks already waiting.

## v5.0.0 — Ways In (P10-T) · 2026-11-26

The end of Phase 10. You choose a kingdom and one of five origins; each origin's opening quest teaches the basics and leads into the same common quest; then the world is open, drawn entirely in code. The evidence is in `docs/PHASE-10-VALIDATION.md`.

### Changed
- **Lords die of their wounds more often:** a lord beaten in battle dies 12% of the time (6% before). A year of the world sees about three to eight deaths, and their heirs inherit.
- **A realm's last fort holds:** a siege of it needs three times its defence to begin (twice before). No realm loses all its land in its first months.
- **A mediator eases a faction less:** its members think 2 better of their ruler (5 before).
- **Defending a fort's walls:** 95% of the garrison fights beside you on the stretch of wall under attack (90% before). A fought defence was 12 points under its odds; now it is about 5 over.

### Under the hood
- **Old failures fixed:** `landed`, the Phase 7, 8 and 9 exits and Prototypes D and F pass. Three tests' setups were brought to the one world's bigger armies (no rule changed for them).
- **The 42 campaigns** (`gate-d-campaigns`, 7 a kingdom) reach every ending; the story bot plays a kept packet as a player would.
- **The origins' balance** confirmed over all five from every kingdom.
- **The scenario matrix** gains SC-45 to SC-52, the new starts and the art.
- **Packs:** the sample pack's engine range is now `>=3.13.0 <6.0.0`.

### Open
- Risings stay rare (about one in three years of the world alone): AI rulers meet most factions' demands.
- Waiting on the owner's phone: every scene in the new art, the battle benchmark and the map stress test.
- For the next night run (`docs/PENDING-CHECKS.md`): the visual baselines, `battle-parity` and the long runs.

## v4.15.0 — The old graphics removed (P10-G6) · 2026-11-26

The last step of the code-drawn art (D-P10k). Every sprite is gone, and everything the game shows is drawn in code. The game looks and plays as in 4.14.0.

### Changed
- **No image files:** the 170 sprite images, their manifest, the sprite loader and the manifest script are deleted. The game ships only its three home-screen icons, and a script draws those with the art kit.
- **The Graphics Demo is retired:** its map, city and battle are the game now. **Debug → Art gallery** stays, in its own small viewer.
- **How to Play → Credits** says the art is drawn in code.
- **Packs:** a map's obstacle `look` and decor kind must be names. Sprite tiles are refused by the content checks.

### Under the hood
- **The asset guard:** `tests/assets.test.js` fails if:
  - any image ships but the icons (the screenshot baselines are test data);
  - code or data names an image, a sprite id or a sprite tile;
  - the page reaches another site.
- **The browser check:** a walk through the menus, the party sheet, the Realm screen, a town, a conversation, the map and a battle must request no image.
- **Retired:**
  - the `crownless-art` skill and the Sprite Studio, ComfyUI and LiliPixel instructions;
  - `npm run assets`;
  - the old tile-id fallback in the battle renderer.
- **Documents:**
  - `docs/ASSETS.md` is rewritten (everything is code);
  - the README, `docs/V1-DOCUMENTATION.md` and `docs/WORLD-FORMAT.md` describe looks and specs instead of sprites;
  - `docs/GRAPHICS-DEMO.md` is marked as the history of the decision.

## v4.14.0 — The UI and portraits in the new art (P10-G5) · 2026-11-26

The fifth step toward the code-drawn art (D-P10k). The screens' pictures are now drawn by the art kit, like the map, the towns and the battles.

### New
- **Portraits with faces:**
  - **Soldiers:** each soldier's own face (skin, face shape, hair, a beard or a woman's hair) in their troop's clothes and your company's colours, in the soldiers' list and on their card.
  - **You:** the hero, in your cloak's colour, armour and helm, on the party sheet.
  - **Companions:** each in their own look, on the party sheet.
  - **Lords and rulers:** on the Realm screen's Lords tab, a ruler with a crown.
  - **Whoever you talk to:** beside their name in every conversation: the innkeeper, the elder, a companion.
- **The hero in the creator** is drawn by the kit and changes at once with the cloak and with presentation.
- **Troops' small figures:**
  - on the hiring buttons (the settlement menu and the recruiter);
  - in the troop tree;
  - on each soldier's card.
- **House arms:**
  - every lord's house has a shield of its own on its realm's colour, and no two houses of a realm share one;
  - they show beside each lord on the Realm screen, and on your house's card;
  - a lord's party on the map and a lord fighting in person fly their house's banner, with a gold edge.
- **Icons:** the stats on the party sheet and in the company summary, and the trade goods (once emoji), are small drawn icons: gold, one outline, one light.
- **The battle HUD and the Prepare panel** have the same frame as the other panels: navy, a double gold border and cream lettering.
- **The home-screen icon** is the kit's hero beside their banner.

### Under the hood
- **`js/art/ui.js`:** portraits, small figures, house arms and the icons. Images are drawn at the screen's resolution and cached.
- **`scripts/make-icons.js`:** draws the home-screen icons with the kit in headless Chromium.
- **Gone:**
  - the 16×16 portrait drawing;
  - the hero sprite and its cloak recolouring (`js/assets.js` now loads nothing);
  - the pixel icon masks and every `image-rendering: pixelated` rule in `style.css`.
- A lord's battle leader carries their house (`leader.house`).

## v4.13.0 — The world map in the new art (P10-G4) · 2026-11-26

The fourth step toward the code-drawn art (D-P10k): the world map is drawn by it. What it shows, and when, is as before.

### New
- **The land as a miniature:**
  - grass with soft variation and fields round the villages;
  - the sea with its sand and shallows;
  - marsh pools and reeds, hills as mounds, mountains as shaded peaks with snow;
  - forests of grouped trees on a darker floor;
  - rivers with banks, stepping-stone fords and stone bridges;
  - roads that curve.
- **Places you recognise at a glance:**
  - walled towns, bigger for a capital, with their towers;
  - castles with a keep and towers on a rise;
  - villages in their culture's style, from Hrothmark's long halls to the south's terracotta;
  - harbours with a pier and a boat;
  - bandit camps with a tent and a fire, cold once cleared.
- **Banners and sieges:** every place flies the banner of the realm it belongs to, with a pennant beside it when another holds its gates. A besieged place has the besiegers' camp round it: tents, a ram and a ladder.
- **Parties as little bands of their own troops:**
  - patrols on foot under their banner, lords mounted under a gold plume, armies under a bigger banner;
  - caravans as covered wagons, bandits under a dark banner, your own detachments in gold.

  A ring under each says friend (blue), neutral (cream) or foe (red). They face the way they go, and one you saw but can't see now is a faded banner.
- **Your company:** you, up to two of your soldiers and your banner, walking as you travel.
- **Unchanged:** the fog of sight, night, the labels, count badges, quest rings, edge markers and every tap.

### Under the hood
- **The map module:** `js/art/worldmap.js` draws the terrain into the renderer's cached layer (one per zoom step, as before), and the settlements, sites, parties, siege camps and your company. Each miniature is drawn once per kind, culture, side, facing, step and scale and then stamped. With 200 parties and the lords on the map, drawing costs 8–20% more than before zoomed out and the same zoomed in.
- **Gone:** the map's old shapes and the hero's map sprite. Only the creator's and the party sheet's hero sprite is left, for P10-G5.

## v4.12.0 — Towns in the new art (P10-G3) · 2026-11-25

The third step toward the code-drawn art (D-P10k): all eight walkable towns are drawn by it. Their layouts, their people and where everything stands are as before.

### New
- **Every town in its own style**, from the art kit's buildings:
  - Stonebridge's timber-framed inn, slate muster hall and the elder's tower.
  - Eastwatch's whitewashed forum and basilica.
  - Hrothgard's dark timber halls under shingle and turf.
  - Vessara and Calder's terracotta guild halls.
  - Merrow's and Gullhaven's harbour sheds and piers.
  - Harrowgate's stone keep on the cliffs.

  Each town keeps its own colours, and its landmark has a tower or a great hall.
- **Signs, awnings and shields say what a building is** before you read its name: a tankard for the inn, crossed spears for the barracks, a key for the guilds. Names show only when you are near.
- **The townsfolk** are drawn by what they do (innkeepers in aprons, merchants in brimmed hats, guards with spears and shields, officials in fine cloaks), and the women as women. The story's envoys and caravan masters, the retainer and Mara appear in their own looks.
- **Life:** chimneys smoke, banners move, a child runs round the well, gulls wheel over the harbours and hens peck in the northern towns. At dusk and at night (the campaign's own hour), the windows and doorways glow.

### Under the hood
- **The town module:** `js/art/town.js` draws the streets. A building is drawn inside its old footprint from a spec: its kind, the town's colours and its realm's culture, or its own `spec` (a landmark). The ground and the buildings are drawn once and stamped, so a town draws in under a millisecond.
- **The town data:** `data/town_hubs.js` names kit looks and decor (planks, earth banks, flowers, ferns, fences) instead of tile ids; the townsfolk's sprite frames are gone, and the women are marked.
- **The story's people:** in `data/factions.js` and `data/dialogue.js` they have a role, or a companion's look, instead of frames.
- **What sprites are left:** only the hero on the world map and in the creator and party sheet, until P10-G4 and P10-G5.

## v4.11.0 — Battles in the new art (P10-G2) · 2026-11-25

The second of the six steps toward the code-drawn art (D-P10k): every battle is now drawn by it. Towns and the map keep their current look until their own steps.

### New
- **Every soldier drawn by the art kit,** from their troop's kit and in their side's colours: your company under your realm's colours (or your own banner, a free company's gold) and the foe in theirs.
  - The hero in their cloak, Mara and the retinue in their own looks.
  - A lord fighting in person under a gold plume with a pennant, and tournament fighters in their own colours.
  - Women soldiers as their lines are.
- **You can see what every soldier is doing,** straight from the battle:
  - the blade rises in the windup, sweeps through and recovers; a spear or pike levels and thrusts;
  - a shield comes across the body on a block;
  - a bow is drawn while the archer reloads, a crossbow wound back over its slower load;
  - a struck soldier flashes and recoils; the fallen lie still and fade.
  - Horses always show in profile, with their legs moving.
  - Blue rings under your soldiers, red under theirs, gold under you.
- **Every battlefield in the new art:** the meadows, forests, the ford, the hills, the courtyard and the lists (now fenced). The assault has its stone curtain wall, the gate, the ladders at the gaps and the ram shed while it works. The escort's wagon burns when lost.
- **The minimap, the tactical overview and the Prepare screen** show a small painted map of the field.
- **Calm effects:** a small burst for a hit, a pale arc for a block, a puff where an arrow lands, the rally's ring. Arrows and bolts have heads and fletching. Reduced effects keeps only the rally.
- **Big battles stay smooth:** a soldier standing or walking is drawn once and then stamped, and in a battle of more than 80 at once their blows are too. With 200 on the field, drawing costs about what the old sprites did.

### Under the hood
- **The battle module:** `js/art/battle.js` draws the ground, the obstacles, every unit, the fallen, arrows, effects and the minimap's field from the battle's state, and never changes it.
- **Kit looks in the maps:** battle maps and the generated arenas name kit looks (`tree`, `bush`, `rock`, `wall`, `fence`, `crate`, `wagon`; decor `flowers`, `ferns`, `leaves`, `stones`, `fence`) instead of tile ids. The arenas' random draws are unchanged, so every map is laid out as before. A pack's map with old tile ids is drawn with the nearest look.
- **Sprites gone from battles:** the soldiers' sprite sets and the companions' `frames`. Only the towns' and the map's sprites are left, until their steps.

## v4.10.0 — The art kit in the game (P10-G1) · 2026-11-25

The first of six steps that re-draw the whole game in code and retire the sprites (the owner's decision after playing the graphics demo, D-P10k). This step builds the foundation; the scenes keep their current look until their own steps.

### New
- **Sharper on every screen:** the game now draws at the screen's real pixels instead of a small picture scaled up. A **Sharpness** setting chooses how fine:
  - **Sharp:** every pixel of the screen.
  - **Balanced:** nearly as crisp and lighter on a phone; the default.
  - **Fast:** the classic picture, for slow devices.
  The sprites still to be replaced keep their pixel look until their step.
- **Every troop has a look:** what the new art draws it wearing and carrying, in its realm's colours and its culture's shapes. Examples: the League's crossbows, pikes, pavises and sallets; the Hrothmark round shields and spangenhelms; Aurelian crests and heater shields; Ostrand's grey and Saltreach's ochre. The companions have theirs, and the hero follows the creator's cloak and presentation.
- **Art gallery** (Debug panel): every realm's troops at battle size and enlarged, turning and cycling poses; the hero, the companions and townsfolk; buildings by culture; nature and props. Nothing in your campaign changes.

### Under the hood
- **The art modules:** the demo's kit moved into the game as `js/art/kit.js` and `js/art/figures.js`.
- **Looks in data:** a `look` on every troop in `data/troops.js` and on each companion. The vocabulary is `CL.content.LOOK`. The content checks hold a look to the kit's parts and to the troop: a shield only with `shield`, a long weapon for a long reach, a bow or crossbow by the shot, a mount for cavalry.
- **Packs:** a pack's troop may give its own look. With none, it is drawn from what it does. The sample pack's troops have theirs.
- **Cultures:** each culture's device, shield and town materials (`CULTURES`). A realm's colours come from `data/factions.js`.
- **The style guide:** `docs/ART-STYLE.md`.
- **Sharpness:** the Debug panel's "Sharp canvas" test is gone; the setting replaces it.

## v4.9.0 — Women soldiers and soldiers' portraits (P10-09) · 2026-11-25

### New
- **Women soldiers,** in two realms and one band (the owner: "don't overdo it"):
  - **Hrothmark's shieldmaidens:** Shieldmaiden, Shield-sister, Hearth Maiden, a quicker shield line.
  - **The Vessaro League's town women:** Popolana, then the crossbow as Balestriera and Arbalestriera.
  - **The western outlaws** ride with up to two Outlaw Huntresses, forest archers.
- **Mixed into the normal recruits:** hire a Clansman or a Militia and, about one time in seven (15%, in data), a woman of the line answers instead. The draw is the campaign's own seeded roll, so the same seed gives the same recruits.
- **Their own progression and names:** a woman upgrades only within her own line, and is named from her culture's women's names.
- **Soldiers' portraits:** a small face for every soldier, a man's or a woman's: one of three skins and two face shapes, five hair colours, and a beard or a hair style. Chosen once from the soldier's id and kept in the save. They show, framed, in the soldiers' list and on each soldier's card. Placeholders until the graphics pass; battle sprites stay the role's.

### Under the hood
- `women: { troop, share }` on a line's first recruit; `CL.soldiers.answers`, `portraitFor`; a `recruits` random stream. The checks hold a woman's line to itself and a line's women's troop to its faction; a pack's troop may say `gender`.

## v4.8.0 — UI toward the references, and the fog of sight (P10-08) · 2026-11-25

### New
- **A new look,** after the art references: deep navy panels with a thin double gold border, cream serif headings in small capitals, gold-rimmed rounded buttons, tabs whose active one stands up in banner red, gold pixel icons, themed inputs and scrollbars.
- **The dialogue box:** the speaker's own name, what they are beneath it in italics, and each answer a framed row, a gold » on the one you point at.
- **The party sheet:** a framed portrait, your name, level and origin, a bar to the next level, and your numbers with icons (health, damage, armour, travel, company, renown, crowns).
- **The town menu's numbers** carry the same icons. The title screen says what the game is now.
- **Seeing further:** Pathfinding (+4% a point), Mara riding with you (+15%) and a horse (+10%) widen the company's sight, with the scout follower's ×1.5; every fort and town you hold watches 10 and 8 map units round it, and each of your patrols 8. Night, high ground and forest scale them all. The numbers are the world's (`sight` in `data/world_map.js`).
- **The fog of sight:** what none of your eyes reach is drawn a little darker, with a soft edge to what they do; it shrinks at night. Reduced effects turns it off.
- **Story bands are named on the map** ("Horse Thieves", "Reaver Ambush"), not "Quest: Reavers".

### Fixed
- The elder no longer thanks a plain-start farmhand, traveller or noble for an opening they never played.

### Open
- Soldiers' portraits (P10-09) and the battle HUD and Prepare panel beyond the new frame; news that tells of parties beyond your sight.

## v4.7.0 — Onboarding and hints (P10-07) · 2026-11-25

### New
- **A beginner guide,** whatever your origin: a town and its people, the streets, hiring (if you have nobody yet), the map, food, an encounter and auto-resolve, the first battle's controls, and saving. Each step shows once, when it is needed, marked "guide". Got it passes one step; **Skip the guide** passes them all.
- **Hints for everything deeper,** each once: the market, contracts, the Realm screen, your fief, sieges, being summoned to an army, lords and houses, your realm.
- **One setting** in Settings, "Guide and hints", turns both off or on; **Show hints again** brings both back.
- **How to Play by stage:** as a captain, a vassal, a lord, a ruler. Yours comes first, marked (you), with the rest a tap away.

### Under the hood
- `guide: true` on a tip makes it a guide step; `CL.tips.skipGuide`, `guideSteps`, `stage`. New moments: `canHire`, `secondDay`, `summoned`, `lordsTab`, `fiefTab`. Help topics take a `stage`.

## v4.6.0 — Origins: the scout and the peddler (P10-06) · 2026-11-25

### New
- **The scout's opening, Eyes on the Road:** your town's recruiter wants outlaws on the border road counted. Hire two, ride to the border village and ask what they have seen, then break the road watchers or scare them off, and report back. The edge: +1 Agility.
- **The peddler's opening, A Pack and a Profit:** your town's merchant has a deal. Take 25 crowns toward it, hire two guards, buy grain in your village, sell it in the town, and collect the rest. It teaches the market. The edge: a merchant's thanks, a little more money.
- **All five origins now have an opening quest** that ends in the common quest, within the same band. The balance check over all five, from every kingdom, is one table in `tests/slow/origins.test.js`.

### Under the hood
- A new effect `attribute` (+1 to one of the hero's attributes); the merchant is a street role; a town person's opening dialogue comes before their own.
- The story bot buys and sells for a `trade` step.

## v4.5.0 — Origins: the frame and the first three (P10-05) · 2026-11-25

### New
- **Origins replace the backgrounds.** At a new game you choose who you were before the road: the unhorsed traveller, the impoverished noble, the farmhand, the scout or the peddler. Each keeps the old +1 attribute and +1 skill.
- **Three opening quests,** each three or four steps that teach the basics (talking, hiring, riding out, a first fight, the Prepare screen or auto-resolve), cast from the kingdom you chose:
  - **Thrown at the Gate** (the traveller): your start town's innkeeper, two hires, the horse thieves on the road, back to the inn. You get your horse back.
  - **A Debt of Honour** (the noble): Old Tam, your family's last retainer, gives you the strongbox; hire three, free your brother from the moneylender's men, bring him home. Tam gives you your grandfather's axe.
  - **Smoke over the village** (the farmhand): you begin in your village with three of its men, the realm's own levies; break the raiders, tell the headman, ride to the town. The men are your edge: soldiers without a fee.
- Each ends by starting the common quest (Q1), with the speed hint; the scout and the peddler begin with the common quest until 4.6.0. A band can be beaten or cowed.
- **The same place at the end:** every opening ends within one band set in data (gold 30–130, 2–3 soldiers, worn gear worth 40–90, level 1–2, renown 3–12). Played from every kingdom, the three end within about 20 crowns' worth of each other.
- The new-game screen: the origins as short cards, the chosen one's story, start and edge below.

### Under the hood
- `data/origins.js` (`origins`, `origin_rules`) replaces `C.backgrounds`; `character.origin` replaces `background`, and the story's condition is `origin`. New effects: `equip`, and `recruit: '@crown'` (a realm's first recruit). The innkeeper is a street role.
- A `plain` start (bots, scripts, `CL.game.plainStart` in the browser tests): the start town and the common quest, the GDD's bare start. Every slow bot keeps it, so their numbers do not move.
- The story bot's `focus`: a new player's way through one quest. `tests/origins.test.js`; `tests/slow/origins.test.js` plays every origin from every kingdom.

## v4.4.0 — Choose your kingdom, and the story from anywhere (P10-04) · 2026-11-25

### New
- **Choose your kingdom** at a new game: Valedorn, Aurelia, Hrothmark, the Vessaro League, Ostrand or Saltreach (not a free city). You begin in its start town (`start` in `data/factions.js`), and the choice is kept in the save.
- **The main story from any kingdom.** It keeps its four quests, its choices and its three endings. Its people and places are cast from the map around you: your town's elder and recruiter, your realm's envoy, the realm next to yours with its envoy and caravan master, your village for the grain wagon, the fort the two realms quarrel over. Begun in Valedorn it is the Border March's story, as before. Twelve new characters: each realm's envoy and caravan master.
- **The story's locks follow the cast.** Its two forts change hands only in the story until it ends, and its two realms stay in tension until then (begun on the coast, Ostrand and Saltreach no longer start at war). The gentler land of the story (smaller bands) is where its places are.
- **Q1 is the common quest.** A new game begins with it, so the journal points at your town's elder from the first minute. It keeps its ending, the charter fragment, and then the Journal says where the story goes on, and that it can be left.
- **In the streets:** your town's elder and recruiter speak the story in person; your realm's envoy and Mara (and in the rival's town its envoy and caravan master) stand in each capital's square.
- Help: "Getting started" tells of choosing a kingdom and the story from anywhere.

### Under the hood
- The story is written by role: `'@role'` in conditions, effects, matches, bands and places, `{cast:role}` and `{cast:role.field}` in text, a band of a realm's `column` or `host` (js/story.js). `CL.story.castFor`, `startRealms`, `resolve`, `person`; `CL.town.peopleOf`. Dialogues renamed by role (`story_elder`, `story_recruiter`, `crown_agent`, `rival_agent`, `story_parley`); the endings and choices are `crown` and `rival`, not realm ids.
- `npm run simulate:story -- --every` plays the seeds in each kingdom in turn; `gate-d-campaigns` plays 7 campaigns in each of the six (42).
- `story: true` on forts and relations is gone (the cast decides). No schema step; old saves are not kept.

## v4.3.1 — The night run, and what it found (P10-00) · 2026-11-25

### New
- **The long run.** `npm run long-run [years]` plays the world alone for 30 years (the owner: "100 years doesn't make sense"), with every realm's ruler the AI's. Every day it checks every invariant, and four of its own: no negative money anywhere, no holding changing hands back and forth in a day, no endless loop of events, and no realm with more than half the land. Each year it reports the day's time, the save's size, the realms, wars, people and forts. `--trace` prints each new problem as it first happens.
- `tests/slow/long-run.test.js`: ten years of it in the slow suite.

### Fixed
- **A crash after a realm lost its last holding:** its patrols looked for a holding to ride to and found none. A realm that holds nothing now has no patrols until it holds land again.
- **A lord could stay counted in an army he had left.** When his household was broken, he rode out again from home before the army's next muster. The army now lets go of anyone whose party is not riding with it.
- **A lord who founded a realm could keep holding a village for the realm he left** (a village whose seat stayed behind). He now gives it up to the old crown, and keeps a claim on it.
- **A rising that lost all its land was left half-ended.** It has now lost the civil war: it ends as the crown's win, and its lords go home.
- **Runaway realms.** Over years one realm could take nearly all the land, mostly by forts surrendering to it. A realm controlling more than a quarter of the land is now overstretched: its sieges need more strength to begin, and no garrison surrenders to it for hopeless odds, only for hunger. The same rule holds for you.
- Two browser tests that sometimes failed: a beaten lord could die of his wounds before the ransom test began, and the tournament test could tap ATTACK after the bout had ended.

### Faster
- **The world runs about three times faster** than in 4.2.0 (twice as fast as 4.1.0). Every terrain lookup rebuilt every road, and the coast's roads made that much costlier. The roads are now kept, and far roads are skipped. The terrain is the same at every point.

### Under the hood
- `battle-parity` plays 30 seeds a scenario (was 40) and `gate-d-campaigns` 40 campaigns (was 60): the night run a little shorter.
- `CL.sieges.stretch` and `gatherNeed`; `CL.armies.needed` takes the realm.
- No schema step.

## v4.3.0 — Walkable towns: every capital and free city (P10-03) · 2026-11-25

### New
- **Every capital and free city has streets.** Walk the streets from the town menu in Eastwatch, Hrothgard, Vessara, Merrow, Gullhaven, Harrowgate and Calder, as in Stonebridge. Villages and forts keep their menu.
- **No two are alike.** Eastwatch is a walled forum of white stone round a fountain. Hrothgard climbs a snowy hill to the jarl's hall. Vessara is a harbour with a quay and jetties. Merrow sits on both banks of a river, joined by a bridge. Gullhaven's road runs down to the sea, and its portwarden works on the jetty. Harrowgate stands walled on a sea cliff. Calder is one long street of salt stalls beside the pans.
- **Each town's own people:** an innkeeper, a merchant, a recruiter and an elder or official, named in the town's own tongue, with their own words about the place.
- Each town builds in its own colours: red tiles in the empire, turf roofs in the north, slate on the cliffs, pale salt walls on the flats.

### Changed
- The streets tip and the help speak of every town, not only Stonebridge.
- The gate out of town can be on any side, and "To the road" points the way.

### Under the hood
- `data/town_hubs.js`: each townsperson has a `role`, and `CL.town.cast(settlement, role)` finds them, for the story to cast (P10-04). Content checks: every hub has an innkeeper, a merchant, a recruiter and an elder or official.
- Scenes may colour their buildings (`colors`), streets (`ground.road`) and square (`plaza.color`). An obstacle with no look is an unseen wall, for the sea and the river.
- `tests/town-hubs.test.js`: every town reachable from its gate to every person and back out, nobody under the joystick, TALK or the top bar, no scenery inside other scenery, the layouts different from each other, and every town walked by tapping.
- No schema step.

## v4.2.0 — One world: the coast joins the realm (P10-02) · 2026-11-24

### New
- **The coast is part of the realm.** The Sundered Coast, a separate world since 3.14.0, now lies in the far east, past Castra Nova and Merrow. The Kingdom of Ostrand holds the northern cliffs and the Saltreach League the salt flats, and they start at war with each other. The Free Port of Gullhaven trades between them. Two roads lead there: Castra Nova to Brindle, and Merrow to Marlow.
- **The Gullspine fells:** wild hills and mountains above the coast, with two raider lairs of their own.
- Each coast realm has two more lords than before: Arne Skarde and Leif Hask in Ostrand, Nella Vento and Dario Ferro in Saltreach. Each realm now has a ruler and five lords, as the others do.
- Gullhaven's traders ride on to Merrow. Gullhaven, Harrowgate and Calder hold tournaments.

### Changed
- One world: a new game no longer asks which world to play.
- The map is 350 by 200 (was 200 by 200). From the far west to Gullhaven is about three and a half days' ride.
- The coast's forts hold 22 men, as every fort does (was 20).
- **Old saves are refused.** A save from before 4.2.0 is kept safe and untouched, and a new campaign begins (the owner's rule: no old saves).

### Fixed
- A lord let go by an army, or forming up again after captivity, at home with thin ranks, now refills and rests at once. Before, it was marked "riding home" until its next step.

### Under the hood
- The world has an `edition` (2). Saves record `worldEdition`, and a save of another edition is refused and kept, as a save of another world is. Schema v1 and v2 saves are refused too.
- `CL.lords.sendHome`. `data/worlds/` keeps the loader for packs and later worlds, with a note and no world in it.
- The old-save tests are gone (D-P10g), and `tests/old-saves.test.js` checks that every old fixture save is refused and kept. `tests/fixtures/saves-4.2/` holds two saves of this build, test data for the browser's Continue and import cases (`node scripts/make-save-fixtures.js --current`).
- No schema step.

## v4.1.0 — Map speed and the Wait screen (P10-01) · 2026-11-24

### New
- **Map speed.** The map now runs at Normal speed, an hour a second, so a new player can follow what happens. The ▶ button beside the map's zoom switches to Fast (▶▶), four hours a second, as before, and back. Settings has the same choice. It is kept on the device, not in the save.
- **The Wait screen.** Wait (or Space) asks how long: days and hours, or a quick pick from 6 hours to 7 days, up to 30 days. The screen darkens, the world goes on as it would (parties, armies, sieges, markets, food, wages, wounds, news), and it lightens again: "3 days have passed."
- **A wait cut short.** A band or lord that reaches you stops the wait there. The screen clears and the encounter opens, saying how long you had waited.
- **A hint** about map speed after your first contract.

### Changed
- The Wait button no longer toggles open-ended waiting; it opens the Wait screen.

### Known
- The first-time map tip covers the ▶ button (and the − button) until it is closed.

### Under the hood
- `CL.settings.MAP_SPEEDS` and the `mapSpeed` setting; `CL.world.rate()` replaces `HOURS_PER_SECOND`; `CL.world.beginWait`, `waitNow`, `span` and `WAIT`; `CL.ui.openWait`, `setFade`, `toggleSpeed`.
- The Node test loader (`loadGame({ mapSpeed })`) and the browser helper run the map Fast, so the bots and the fixed-step tests are unchanged.
- No save schema step.
- **Tests:** 920 fast tests (new `map-speed`, 7 cases); lint clean but the 2 old warnings; typecheck clean. Browser full suite: 239 passed, 9 skipped (new `world-map` cases for the speed button, a wait and a wait cut short). Slow: none run (nothing they exercise changed).

## v4.0.0 — Kingdoms and Houses: tuning and acceptance (P9-T) · 2026-11-24

Phase 9 is complete in code. Its evidence, the tuning and the checks waiting on the phone are in `docs/PHASE-9-VALIDATION.md`.

### New
- **Your own treaties.** When you rule, the Your realm tab has a card for each realm: offer a truce or peace when at war, an alliance against a common enemy, or trade or a pact at peace. Their ruler answers at once, by their trust in you and what they think of you. You may break a treaty, but every court hears of it.
- **Simulate in big battles.** Its odds now sharpen with a battle's size: in a battle of 40 or more a side, a steady edge decides more surely than in a skirmish. Small fights are as before. The same rule for every field battle, yours and the lords'; assaults on the walls are unchanged.

### Changed
- A lord beaten in battle dies of wounds 6% of the time (was 3%).
- A war lasts at least 20 days, and ends by exhaustion after 40 fallen (was 12 days and 12 fallen, which one clash of armies reached).
- A faction keeps a member taken prisoner. A mediator calms it less (+5, was +10).
- A rising fights the crown it rose against first.
- The sample pack and the Sundered Coast accept every build before 5.0.0.

### Fixed
- After a reload, a realm you founded got a made-up second ruler with no home, which could crash the game when a lord rode out.
- Your court granted your own land away, your seat included. It no longer grants yours, nor any realm's seat.
- The old crown besieged your new realm while its 7 days to answer ran, and could take your seat before answering.
- A civil war could end in a truce by exhaustion, whatever the rebellion's state.
- A lord who changed realm stayed one day in his old realm's army.
- A lord who died stayed married.

### Known
- Wars are on 9–18% of days in a year of the world alone (the aim is 20–50%). Risings are rarer than aimed (one in three years), and deaths of lords vary from 0 to 5 a year.
- A realm can lose its last fort (Aurelia on one seed of three).
- The Sundered Coast has one war a year.
- Not tried on a phone: ruling, your treaties, the bigger battles' odds (`docs/PHASE-9-VALIDATION.md`, "Waiting on the owner's play").
- The 20-year and 100-year runs and the whole slow suite are for P10-00.

### Under the hood
- `CL.founding.offers`, `propose` and `renounce`; `CL.armies.leave`; `CL.autoresolve.BIG` and `oddsPower` (`winChance(pa, pb, walls)`).
- `tests/slow/phase9-exit.test.js`, design §18.9 as a scripted campaign with two reloads. Prototype G's `ruler` style (`node scripts/prototype-g.js 12 3 ruler`). `node scripts/landed.js 360 --seed <n>` plays one seed, so seeds run side by side; it now counts the days at war and the treaties per pair.
- The test loader keeps a loaded save's parties (a reload in a test used to drop them).
- No save schema step.
- **Tests:** 913 fast tests (911 of 912 together, the cross-device export passing alone; new cases in `founding`, `houses`, `armies`, `rebellion` and `packs`); lint clean but the 2 old warnings; typecheck clean. Browser: the full suite 231 passed, 21 skipped, and 4 failed in `packs.spec.js` (the engine ranges, fixed: then 4 of 4); `realm.spec.js` 12 of 12 with a new treaties case. Slow: `phase9-exit`, `campaign-bots`, `second-world`, `world-sim` and `test-world` pass; `landed` fails (Aurelia's last fort, seed 2). Not run: `battle-parity` and the whole slow suite (P10-00).

## v3.14.0 — Creator tools and a second world (P9-08) · 2026-11-24

### New
- **The Sundered Coast**, a second world: the Kingdom of Ostrand on the northern cliffs, the Saltreach League on the salt flats, and the Free Port of Gullhaven between them. Its own cultures, troops (three a realm) and eight lords. A sandbox: no story, and the two realms start at war.
- **Which world?** A new game asks which world to play, the Sundered Realm (with the story) or the Sundered Coast. Choosing the coast reloads the page straight back into the creator.
- **Saves know their world.** A save of the coast, opened while the Sundered Realm is chosen, opens the coast instead. The save is untouched.
- **The pack checker:** `npm run check-pack <folder or file>` checks packs and whole worlds with the game's own checks and messages, and exits with code 1 when anything is wrong.
- **The map preview:** `tools/preview.html` draws a world's or a pack's map (places, roads, rivers, regions, sites) and lists what the checks found.
- "Getting started" has a line on worlds. `docs/WORLD-FORMAT.md` has "Making a world".

### Known
- The coast's realms start at war, but the war ends in a truce within about 11 days and rarely returns in 180 days (the shared world pacing). Left for P9-T.
- The second world was played in the desktop pane at phone size, not on a phone.
- The coast's troops, banners and Gullhaven use today's art (requests in `docs/ASSETS.md`, rows 15–20).

### Under the hood
- `js/worlds.js`: the worlds this build has, the one chosen (`crownless_world`), put in place at load before anything reads the content. A world is `data/worlds/<id>.js` in the world format (`kind: "world"`): the tables it gives replace the game's whole; `merge` changes the shared ones (`CL.content.compose`).
- `CL.packs.checkWorld`: the checks for a whole world; `parse` takes either kind. A pack's id may not be any official world's.
- `quests`, `dialogue` and `town_hubs` may be empty. A sandbox world (`sandbox: true`) begins after its story (`ending: 'sandbox'`).
- The bots take a world: `landed` and `prototype-g` (`--world <id>`, or `{ world }`), `newCampaign(seed, background, { world })`; `loadGame({ world })` in the tests.
- No save schema step: `worldId` was already recorded.
- **Tests:** 905 fast tests (1 new in `packs.test.js` for the checker, 2 new in `world-package.test.js` for the coast); browser `startup.spec.js` and `packs.spec.js` 16 of 16 (2 new); slow suite 18 of 22. The 3 new coast tests in `slow/second-world.test.js` pass. The 4 failures were already failing at the P9-06 checkpoint: landed seed 3, the Phase 8 exit, Prototype D and Prototype F.

## v3.13.0 — Content packs (P9-07) · 2026-11-24

### New
- **Content packs.** A pack adds to the world: places, troops and more. It is a JSON file and holds data only: nothing in it is ever run. Import one in Settings → Content packs, turn it on, and start a new game or reload.
- **Precise errors.** A pack with a problem is refused, and each problem says which file, which entry and what is wrong ("bad.json › sample:cairn_spear: … unknown upgrade sample:nobody"). A pack is checked for size (2 MB at most), code, paths, references and the game's own rules before it is kept.
- **Saves and packs.** A new save records the packs it began with. Opened with one of them off, it is refused and left as it was: "This save needs the pack sample (version 1.0.0)". Turn the pack on and reload, and it opens.
- **The sample pack** (`packs/sample/sample.json`): Highcairn, a village of Valedorn west of Westholt, which recruits a new line of three (Cairn Herder, Cairn Spear, Cairn Warden).
- A village or town may now recruit troops of its own, beside its realm's (`recruits` on a settlement).

### Known
- Packs were tried in the desktop pane at phone size, not on a phone.
- A save refused for a missing pack is kept as it was, but if you start a new game before turning the pack back on, the old save is only in the incompatible slot, with no button to bring it back.
- The official world still loads from `data/*.js`; the JSON export is checked against it, not used in its place.

### Under the hood
- `docs/WORLD-FORMAT.md`: the manifest, the tables, `merge` and the checks. `node scripts/export-world.js` writes the official world in the format; a test loads it and compares it with `data/*.js` table by table.
- Ids are namespaced: `sundered_realm:stonebridge` reads as `stonebridge`; a pack's entries are `<pack>:<name>`. The id checks for budgets, story flags and quest tags take a colon.
- `js/packs.js`; packs in IndexedDB (database `crownless`, store `packs`), the ones turned on in `crownless_packs_on`. With none on, the game starts as before, without waiting.
- No save schema step: `packs` is optional.
- **Tests:** 902 fast tests (6 new in `packs.test.js`, with a table of 27 bad packs); the full browser suite 231 passed, 9 skipped (4 new in `packs.spec.js`); slow `test-world` passes.


## v3.12.0 — Houses, marriage and claims (P9-06) · 2026-11-23

### New
- **Houses.** Every lord belongs to one: parents, children and siblings under the eldest's name. A house keeps its name and people even with no land. Lords think of a house as of its people, and also remember what was done to the house itself.
- **Your house,** founded when you first hold land, in your name. Rename it at the top of the Lords tab.
- **Marriage.** On the Lords tab, Ask… a lord, then Propose marriage, with or without a dowry. They answer for reasons you can read: what they think of you and your house, what the match is worth to their house, the dowry. Married, you share each other's claims and the houses are allies. Your spouse may ride with you or run one of your holdings, and may refuse. After 90 days either of you may end it, and the houses become rivals. Lords marry among themselves too.
- **Deaths.** Now and then a lord beaten in battle dies of wounds (3%). You never die. The dead stay in the Lords tab with the day they died.
- **Succession** by the realm's law: the eldest child, the kin the lords think best of, or the council's choice. The heir takes the land and the office; a ruler's heir the crown. A close second keeps a claim and may raise a faction. With no heir, the crown takes the land and grants it.
- **Claims through houses.** A claim passes to the heir, or the house, when its holder dies. A claimant may petition their liege to restore what the crown holds (the Lords tab, for you).
- Debug: **Lord dies** (the nearest) and **Marry me**.

### Known
- Marriages are few: one or two a year in a world.
- No heir was seen in play: every lord near the owner's save holds no land.
- On one test seed Valedorn loses every fort in 90 days. Without the houses' rules the same seed keeps them, so the order of events changed; the armies (3.11.0) take the forts.
- Three slow tests (the Phase 8 exit, Prototypes D and F) fail since 3.11.0's armies.

### Under the hood
- Save version 30: `houses`, `nextHouseId`; `spouse`, `married` and `status: 'dead'` on people.
- `npm run landed` reports marriages, deaths, heirs by law, contested successions and restorations.
- **Tests:** 896 fast tests (7 new in `houses.test.js`); the full browser suite 227 passed, 9 skipped; the slow suite 15 of 19.

## v3.11.0 — Armies and campaigns (P9-05) · 2026-11-23

### New
- **Armies.** A realm at war raises an army: its marshal calls up to six lords, and each answers by what they think of the ruler. They gather at the realm's fort nearest the target and march when half have come, or after a week. On the map an army is one banner with its size; each lord keeps their own men and losses.
- **What armies do.** Besiege a fort (the siege of P8-06a, laid by the army), relieve one of their own, raid a village (its prosperity falls, the raiders take a week of its tax, and its lord remembers), chase an enemy army, defend, or fall back.
- **Supply and cost.** An army eats: it fills its stores in its own land, forages in enemy land (the villages suffer), and starves when there is nothing left (its men desert, the furthest first). It costs its realm a crown a soldier a week; unpaid for a week, it breaks up. After a month in the field it goes home.
- **Battles of armies.** Two armies that meet fight it out. The beaten one falls back, or breaks up if it lost half its strength, and some of its lords are taken.
- **Capitals can fall,** to an army only, with a garrison and stores half again a fort's. The ruler moves to their next holding; a realm that holds nothing is gone, and its lords seek service elsewhere.
- **You in an army.** Summoned, the Allegiance tab shows the army and **Ride to its banner**: you keep beside it until you ride elsewhere, and its battles are yours (both armies' lords ride into the field). As a ruler, **Raise an army** on the Your realm tab and give its orders: besiege or raid a place, ride with you, or go home.
- Debug: **Raise an army here** (the chosen holding's realm) and **Four armies** (the phone test: four armies on the map at once in the map stress test).

### Known
- Armies often go home with nothing they can do: too weak for the forts in reach. In five worlds of 180 days, no capital fell. For P9-T.
- Some news names a realm founded in play "unknown", and some siege lines say "the The …".

### Under the hood
- Save version 29: `armies`, `nextArmyId`, `armyRest`, `armyCall`; a raid's effects on the holding.
- `npm run landed` reports armies raised, their sieges, battles and raids, why they broke up, capitals taken and realms gone. `node scripts/bench-map.js --armies` times the map with four armies.
- Fixed on the way: a realm founded in play gave its lords troops of no kind (3.9.0); two type errors (3.8.0, 3.10.0).
- **Tests:** 889 fast tests pass; the browser specs for sieges, the map, nobles and allegiance (32 of 32); the slow landed, campaign-bots and world-sim tests (world-sim's day times failed once while other tests ran, and passed alone).

## v3.10.0 — Rebellion and deposition (P9-04) · 2026-11-23

### New
- **Factions.** Lords who think ill enough of their ruler, and well of one another, gather around a claimant: the ruler's kin if one is among them, else the strongest. Grievances alone make them; there is no dice roll.
- **Warnings,** a week apart: whispers in the news, your companion's word, a lord who trusts you. Rulers hear them too.
- **The ruler's answers:** concede land, a lower share or an office; send a mediator both sides trust; win one of them over; arrest the claimant (they may rise at once); or prepare for war. If you rule, the Your realm tab offers them, and the demands after.
- **The rising.** Demands refused, the faction becomes a realm of its own at war with the crown, its lords' land and garrisons with it, and the other lords choose a side. Sworn to that realm, you are summoned by both: choose on the Allegiance tab.
- **Three ends:** a peace is a compromise (the claimant pardoned); take all the rebels' forts and the crown wins (their fiefs revoked); leave the crown no fort and the claimant rules. Then 90 quiet days in that realm.
- **Deposed,** you keep your company, companions, businesses and a claim to the crown, and an old enemy who thinks well of you may offer refuge.
- Debug: **Faction now** and **Rise now** for the chosen holding's realm.

### Known
- In a year of the world alone, factions form (five or six) but every ruler sends a mediator and they break up: no rising yet. The rules for a faction are looser than planned (a grudge of −10 rather than −30), and still need tuning. For P9-T.
- A rising's leader is styled as its ruler ("King Hamon").

### Under the hood
- Save version 28: `rebellions`.
- `npm run landed` reports factions, how they were answered, risings, how they ended, and days of civil war per realm.
- **Tests:** 878 fast tests pass; the full browser suite (221 passed, 21 skipped); the slow suite 18 of 19 (Prototype D fails, as it did in 3.9.0).

## v3.9.0 — Founding a kingdom (P9-03) · 2026-11-23

### New
- **Found a realm of your own.** Hold a fort, win 600 renown and gather 40 soldiers, and declare a realm there from the Realms screen's new **Your realm** tab. It flies its own banner, with its land's troops and culture and a crown's laws. Your holdings go with you; the crown you held them of keeps a claim on each, and has 7 days to accept your realm or go to war.
- **Land of your own.** With no crown behind you, a fort you claim and retake is yours, held of no realm. Nobody recognises it, and any realm may besiege it.
- **Recognition.** Other realms recognise a new realm or not, by their trust and what their rulers think of its founder; one that doesn't may besiege its forts as if at war (but not fight it on the road). Peace counts as recognition.
- **Vassals.** Lords who think ill of their own ruler and well of you ask to swear to you; accept or decline on the Your realm tab. Grant them land and summon them to a siege: they answer by what they think of you.
- **Rule as you ride.** Your steward, marshal and chancellor each follow a policy you set in a line: taxes on your land, which sieges your realm plans, which treaty offers it accepts. Only a treaty offer, a lord asking to swear, or your seat besieged come to you, as a message.
- **Lords found realms too:** one with land, men and a grudge against their ruler. At most one new realm in the world in 180 days.
- A **Your realm** help topic and a first-time tip; Debug: **Declare my realm here**.

### Known
- In 180-day runs of the world alone, no lord founded a realm: the grudge they need is still rare. For P9-T.
- You can't make treaty offers of your own yet, and your officers' offices stay vacant until a vassal holds land.

### Under the hood
- Every realm is looked up through `CL.realm` (a grep test), so a realm founded in play is one everywhere a data realm is.
- Save version 27: `realms`, `nextRealmId` and `rule`. A save is read with its own founded realms.
- **Tests:** 870 fast Node tests, all passing. Slow `landed`, `campaign-bots`, `test-world` and `phase8-exit`, passing (the Phase 8 exit, failing since 3.7.0 when the crown began granting two villages on the way, hands them back first); the others not run. Browser `realm` and `world-map`, passing at both sizes; the full suite not run.

## v3.8.0 — Diplomacy and treaties (P9-02) · 2026-11-23

### New
- **Treaties.** Realms make peace (sometimes with a weekly tribute), truces, pacts of nonaggression, alliances, treaties of passage and of trade, each with its end day. A war that wears out leaves a 30-day truce, now a treaty.
- **A pact holds.** A border that heats to the brink stays short of war while a pact of nonaggression or an alliance stands, unless one side's rulers think ill enough of the other to break it.
- **Allies.** An attacked realm's allies march if they can afford a war. Asked to join an attack, an ally weighs it and may say no.
- **Trust.** Each realm trusts the others' word more for every month a treaty is kept, and much less when one is broken: the injured realm most, every other court a little. A realm that trusts another too little won't sign with it.
- **The realms' offers.** Once a week a realm may make an offer: a truce when a war goes badly or its treasury runs low, peace with tribute when beaten, an alliance against a neighbour twice its strength, trade when rich and at peace. The news tells of treaties made and broken.
- **The Diplomacy tab** on the Realms screen: each pair of realms, their state, their treaties with end days, and their trust. A first-time tip explains it.
- **The envoy.** As a vassal, your realm's offer may wait on its capital's board for three days: carry it to the other court for 60 crowns and +5 standing, and it is better heard. Left there, it goes without you.
- Debug: **Offer a treaty now** for the chosen holding's realm.

### Known
- Treaties of passage and of trade have no effect yet beyond trust: there are no tolls or borders for them to lift.
- Pacts are rarely broken: rulers seldom think that ill of each other. For P9-T.

### Under the hood
- Save version 26: `treaties`, `nextTreatyId`, `trust` and `offers`. Older saves load, each truce still running becoming a truce treaty.
- `npm run landed` reports treaties made by kind, kept to their end and broken, allies declining, days at war per pair, and days each realm is at peace with all.
- **Tests:** 861 fast Node tests, all passing. Slow `landed` and `world-sim`, passing; the others not run. Browser `realm`, `settlement` and `allegiance`, passing at both sizes (the allegiance spec's service line, out of date since 3.7.0, updated); the full suite not run.

## v3.7.0 — Realms as organisations (P9-01) · 2026-11-23

### New
- **Every realm has a treasury.** It takes the crown's due from every fief, the whole tax of its ruler's own land and the ransoms paid to it. It pays its mercenaries, the garrisons of the ruler's land, its lords' ransoms when their kin can't, and its officers. Nothing comes from nowhere any more.
- **A realm with an empty treasury** hires no company (the offer says why), pays its mercenaries short, can't ransom its lords, and its own garrisons go unpaid and desert.
- **Laws.** Each realm has laws: a crown or a league, the crown's share of the tax, how an heir is chosen, how many fiefs a lord may hold, and who makes war. The Vessaro League is a league: its council of lords decides war, and goes to war only when its lords think ill of the other ruler.
- **Offices.** Every realm has a marshal (named first for its sieges), a steward (a little more of the crown's due) and a chancellor, chosen by the ruler from the lords with land. A lord passed over remembers it. A captive's office falls vacant and is filled within three days.
- **The Realms screen:** each realm's card shows its treasury and whether it is rising or falling, its laws in a line, and its officers.
- Debug: **Realm treasury +1000** and **−1000** for the chosen holding's realm.

### Changed
- A mercenary's pay comes from the realm's treasury, and the service offer says how much is in it.
- The ruler's own land is the crown's: its tax goes to the treasury and its costs come from it. The treasuries of the ruler's holdings are the ruler's own purse, untouched.

### Known
- The Vessaro League rarely goes to war now: its lords seldom think badly enough of another ruler. Treasuries grow over 180 days of peace (from about 800 crowns to about 5,000). Both are for P9-T.
- You can't be given an office yet (P9-03).

### Under the hood
- Save version 25: `crowns`. Older saves load, each realm starting with four weeks of its income.
- `npm run landed` reports each realm's treasury at the start, its lowest and the end; the books are checked every day with the other invariants.
- **Tests:** 853 fast Node tests, all passing. Slow `landed`, `campaign-bots`, `world-sim` and `phase7-exit`, passing; the others not run. Browser `realm`, passing at both sizes; the full suite not run.

## v3.6.0 — The lords' loose ends (P9-L1) · 2026-11-23

### New
- **Lords ransom their own.** A lord held by another crown is bought back by their kin (or, after a month, their ruler) from the treasuries of their fiefs, and remembers who held them. After two months unpaid, the captors let them go.
- **Lords lend each other men.** A lord whose ranks are thin asks a kinsman or a friend, who answers as lords answer you; kin of one crown usually help.
- **Land-hungry lords.** A landless lord asks the crown to press their claim, and rides unsummoned to a siege that could win them land. A claim the crown presses leads its next siege.
- **A new petition:** a lord short of coin with a market may ask you to escort their own caravan to a town of their realm, for half again a board escort's pay.
- **Serve for it:** on the Claims tab, at peace, instead of buying a lost fort back: win four battles against the holding crown's enemies within 30 days, without touching its people, and it is handed back.

### Fixed
- Accepting a lord's petition to pay a ransom for their kin no longer fails.

### Under the hood
- No save change: the new fields are optional and kept in saves.
- `npm run landed` reports the loose ends: ransoms, men lent, claims pressed and sieges joined.
- **Tests:** 845 fast Node tests, all passing. Slow `landed` and `prototype-f`, passing; the others not run. Browser `nobles` and `claims`, passing at both sizes; the full suite not run.

## v3.5.0 — The walls at the world's scale (P9-B5) · 2026-11-22

### Changed
- **Storming a fort is as hard as its odds again.** Since 3.3.0 garrisons are three times bigger, but they came down from the wall 8 at a time, so a company could take a fort it had little chance against. Now the assault is fought as one army a side, with reserves, as battles on the map have been since 3.2.0.
- **You meet the part of the garrison on the stretch of wall you strike** (a little over half; the rest hold the other walls). **Defending,** most of the garrison fights beside you, and those who don't fit on the field come in as others fall.
- **Ladders:** a ladder takes two at a time, climbing is slow and breaks ranks, and nobody can strike from a ladder. The rest wait at its foot.
- **A battle where neither side will close now ends,** even with reserves still waiting: the whole army withdraws.
- Debug: the practice assaults come as one army; new **Siege assault 100**.

### Known
- At a battle size of 40, storming is still much easier than its odds and defending a little harder. At the default of 150 they are about right.

### Under the hood
- No save change.
- `node scripts/parity.js --siege` measures the walls at the world's scale (a company of 48 against a garrison of 66) at a battle size of 150; `--size 40` for another size.
- **Tests:** 839 fast Node tests, all passing. The slow files this reaches (battle-parity with the siege test, battle-extras, campaign-bots), all passing; the other slow files were not run. 228 browser tests: 206 passing in the full run, 21 skipped by design, and one (the slow-battle offer, which reads this machine's frame rate) failing under the suite's load but passing alone.

## v3.4.0 — Command in layers (P9-B4) · 2026-11-22

### New
- **Divisions.** Your company fights in up to six divisions: infantry, archers, cavalry, and a second of each. A type of more than 30 splits in two by default. On the Prepare screen you can move a troop type to another division and rename a division; on a soldier's card on the Party screen, move one soldier. A company that changes nothing fights as before.
- **New formations:** a **line** (wide, two deep), a **column** (narrow, quicker on the march) and a **square** (a ring that braces against riders from every side, slow). Foot may take all six, archers loose, line and column, horse loose, wedge, line and column.
- **Auto, the new default setup.** It chooses from the odds: Aggressive when you are much the stronger, Defensive with a shield wall when you are much the weaker, Balanced between. Archers on a rise stay there, and the horse go to the open flank.
- **The enemy plans too,** when it is an army of more than 20 met on the map: much the weaker, it holds and waits; otherwise it comes on. Either way it forms up in blocks.
- **Orders by division:** the Orders panel has a button for each division in the battle (keys 1 to 6), and only the formations that division may take.
- **Captains and plans of your own.** On Prepare, a folded Divisions section: each division's captain (a veteran of tier 3 with 10 battles, or a companion), formation, facing and name, and three plans you can save and use again. A captain steadies their division and quickens it a little. Every division's flag can be dragged.
- **Live command on the tactical map:** choose a division, then Move, Charge, Fall back or Face, and when: now, in 5 or 10 seconds, or on your archers' next volley. Orders given together go off together.
- Debug: Reset divisions.

### Known
- Big battles at 40 and 100 are still won far more often than Simulate's odds say (+29 to +37).
- **Storming a fort is too easy since 3.3.0.** The garrisons grew three times, but they still come down from the walls 8 at a time, so a company can beat a far bigger garrison. The assault needs re-fitting for armies.

### Under the hood
- No schema step: an optional `divisions` field in the campaign, and `prepPlans` in the device's settings.
- The extras measurement sets the wedge per division again (it had been fighting in loose ranks).
- **Tests:** 835 fast Node tests, all passing. The whole slow suite: 18 of 19 passing; the siege test fails as above (since 3.3.0). 226 browser tests: 205 passing after fixes to the text-size checks (a closed fold is no longer counted, the Divisions fold is checked open, and the formation row wraps), 21 skipped by design (the visual snapshots, and checks for the other device).

## v3.3.0 — A bigger company (P9-B3) · 2026-11-22

### New
- **Lead up to 200.** How many you can lead: 8, and 5 for each point of Leadership, 1 for every 20 renown, 10 for each companion riding with you as an officer, 15 for each fort or town you hold and 5 for each village, and 2 while a kingdom counts you Friendly. The Party screen shows the sum.
- **Hire five at once** from a recruiter, once you have the room.
- **A big company on the Party screen:** with more than 20 soldiers, they are grouped by troop with counts (wounded, ready to upgrade); tap a group to see who is in it.
- **Detachments** from a big company: choose five more of a troop at a time.
- **A bigger world to match:** every lord rides with a household three times the size (36 to about 80), and every fort's garrison is three times the size at the same cost to its holder. Beyond the Border March, bands, patrols and caravans are two and a half times the size. The March itself is as it was.
- The quartermaster's fixed weekly budget may go up to 10,000 crowns.
- **A bigger company earns more.** Contracts are matched to your company as before, but past 20 in it the boards offer bigger bands and ambushes, for bigger pay. A kingdom pays its mercenaries their soldiers' wages and a tenth more (it was 3 crowns a soldier).

### Changed
- A kingdom's last fort is stormed only at better odds (85%, from 75%), so no kingdom is left without one.

### Under the hood
- No save change. Older saves' garrisons grow to the new size within weeks.
- The world package has `armies` (households, garrisons, beyondHome), validated with the rest.
- The test bots play as careful captains past 20 soldiers (three weeks of wages in hand, a mill before growing further). They reach 85–95 soldiers by day 180 and over 100 within a year.
- **Tests:** 828 fast Node tests; the slow files this reaches (the campaign bots, world-sim, landed, the Phase 7 and Phase 8 exits, Prototypes D and F), all passing after fixes; 199 browser tests with 9 skipped, all passing.

## v3.2.0 — Proportional battles, reserves on both sides (P9-B2) · 2026-11-22

### New
- **A band or a lord you meet on the map fights as one army,** no longer in waves of 8. The field is shared by the two sides' numbers: 300 against 200 at a battle size of 100 fight 60 against 40, never fewer than 10 a side. If everyone fits, everyone fights.
- **Both sides send in their reserves** as men fall or flee, keeping their share: in groups (bigger in bigger battles), from behind their own line. The messages come at most every few seconds.
- **A party that rides in** joins its side's reserve, first in line, and the field is shared again by the new numbers. As many as there is room for ride straight in.
- **The Prepare screen** says how the field is shared: "You: 150, 60 on the field. Them: 100, 40."
- Lairs, story fights, the tournament and the walls' assault still come in waves.

### Changed
- **The enemy's loose line** is looser and kept whatever the numbers. As one army, the old line made an even fight hopeless, and the old swarming made an outnumbered one easy. Fought battles are again a little better than Simulate's odds (5–15 points on average, `npm run parity`).

### Known
- In big battles a company with many archers wins far more often than Simulate's odds say. Against 11 at once the wedge now does worse than loose ranks. Both are for the command task (P9-B4) and Phase 9's tuning.

### Under the hood
- No save change.
- `npm run parity -- --big` measures big battles at sizes 40 and 100.
- **Tests:** 821 fast Node tests; the whole slow suite (18 tests, the checkpoint: two fixed and run again); 195 browser tests with 9 skipped. In the full run, the phone's battle-zoom pinch failed once under load (a known flake) and passed alone.

## v3.1.1 — The phone's battle size · 2026-11-22

### Changed
- **Battles start at 150 at once** on phones and computers. On the owner's phone every size from 40 to 150 ran at 60 frames a second (Debug → Battle benchmark).
- **The battle size goes up to 200** (Settings → Battle size). The large fields grow to fit (4.2 screens across at 200), and the benchmark measures 200 too, as does Debug → Stress 200.

### Under the hood
- No save change.
- **Tests:** 814 fast Node tests; the battle size's own browser specs at both sizes.

## v3.1.0 — Battle size, measured and raised (P9-B1) · 2026-11-22

Phase 9, "Kingdoms & Houses", begins with battles at a bigger scale.

### New
- **Battle size from 20 to 150 at once** (Settings → Battle size, in steps of 10). Until you choose, a device starts at its default: for now 100 on a computer and 60 on a phone, until the owner's phone benchmark sets the phone's. A size you chose is kept.
- **A slow battle offers a smaller size:** if a battle runs under 30 frames a second, its result screen offers a smaller battle size once. It never changes by itself.
- **Big battles have room:** more of your company starts on the field (up to 74 of yours at 150), a big company forms a wide line, and the large fields grow in battles of over 80 (up to 3.75 screens across at 150). A company no bigger than before forms up exactly as before.
- **Big battles stay readable:** above 80 at once there are no hit rings, health bars show only over the badly hurt, and the fallen fade from the field after 20 seconds.
- **Debug → Battle benchmark:** the same open-field battle at 40, 60, 80, 100, 120 and 150, 30 seconds each, reporting each size's frame rate, slowest frame and simulation and drawing time, and the largest size at 30 fps or better. Also Stress 100 and Stress 150.

### Under the hood
- No save change. The battle size stays a device setting.
- **Faster battles:** at 150 the simulation costs about half what it did (finding the nearest opponent without sorting everyone; one grid for morale, group states and sight, with the same answers). Arrows are drawn in one stroke a side.
- `npm run bench` runs the benchmark's battle at the same sizes in Node.
- **Tests:** 814 fast Node tests; the slow files this reaches (`battle-parity`, `battle-extras`); 193 browser tests with 9 skipped (the visual baselines, Linux only, and those for one device only). In the full run, the phone's ford battle failed once on its timed walking under load; it passed 8 times out of 8 alone.

## v3.0.0 — The Landed World (P8-T) · 2026-11-21

Phase 8 is complete: holdings and the people of the realms, permissions, lords on the map, allegiance, fiefs, sieges and the assault battle, named nobles, and losing and retaking land. This release tunes it and checks the phase's exit; the evidence is in `docs/PHASE-8-VALIDATION.md`.

### Changed
- **A fort pays for itself** on the defaults: about +10 crowns a week (it lost 19 before). A village still makes about +22. The lords' forts live by the same rules.
- **A sworn vassal's first land comes sooner:** the crown gives one of its own villages after 30 days of service (from 60).
- **A kingdom's last fort holds out for its relief:** its besiegers wait for the ram and better odds before they storm it, and it surrenders only when the food runs out. Over 180 days on six seeds, every kingdom keeps a fort.
- When you ask the crown for a fort you took, you come first for its grant even if the crown had already put it up.

### Under the hood
- No save change.
- **The Phase 8 exit** runs as a slow test: 120 days in one save, reloaded halfway: serve and swear, win a fort, lose it while away, go landless, change crowns and retake it.
- **Prototype G** has a fourth style, the landed player, and counts the decisions that interrupt the map (about one in 120 days for a landed player).
- **`npm run landed`** also reports how many landless lords won land, how many landed lords lost it all, and the most of a kingdom's land one lord holds.
- **Tests:** 806 fast and 17 slow Node tests (the whole slow suite, the checkpoint), 187 browser tests (9 skipped: the visual baselines, Linux only, and those for one device only).

## v2.32.0 — Losing and retaking land (P8-08) · 2026-11-21

### New
- **Losing land is clear.** A fort taken in a siege, a fief your liege takes back, land lost by leaving a crown, or a fief you hand back yourself: each tells you who holds it now and whether you keep a claim. Your company, money, mill and followers are always yours.
- **Your castellan** walks out of a surrender, but is taken prisoner if the fort is stormed, and freed when you win it back.
- **Your liege can take a fief back.** Miss a call while holding their land and you are warned; miss a second and they take a fief back (a village first). The third still casts you out. If your standing with them falls toward Hostile, you are warned first.
- **Hand a fief back** from the Fief tab (Give it back, then a word of what it means).
- **Claims.** Holding nothing, the Fief tab becomes Claims: each place you have a claim to, how you lost it, who holds it now, and what could press it. No chores. A claim pays nothing, but your policies there are kept with it.
- **Press a claim:** retake it by siege (if your liege backs the claim it is yours again at once, with the villages you held); ask your liege to press it in their war (their next siege goes for it); or, at peace, buy it back from the crown that holds it. A claim on your own crown's land becomes a grant offered to you.
- **Debug → Nobles: Prototype D start:** you hold Westholt Castle and Ashby for Valedorn, with a warband of 12 and a mill, and Hrothmark's lords gather against Westholt. Play the loss and the return.

### Under the hood
- No save version change: a few optional fields (a claim's kept policies, a liege pressing it, a castellan held with a fort, the warnings given).
- **Prototype D**, the dispossessed lord, runs as a slow test: lose the fort while away, lose the office, live 15 days landless, serve and swear to another crown, and retake the same fort, with no land or soldiers doubled.
- **Tests:** 806 fast Node tests; the slow files losing land reaches (the campaign bots, the test world, the landed run, and Prototypes D and F); 187 browser tests (9 skipped: the visual baselines, Linux only, and those for one device only).

## v2.31.0 — Named nobles (P8-07) · 2026-11-21

### New
- **The lords want things, and remember.** Each has needs (land, coin, men, safety for their lands, a name to make), motives from their character (guards their lands, hungry for glory, loyal to the crown, owes it nothing, minds the coin), and opinions of you, their ruler and each other, built from what was done to them, and half of what was done to their kin. Tap a lord on the map to see what they want most.
- **The Lords tab** (the Realms screen) shows every lord: what they hold, their kin, friends and rivals, what they want most, where they are, and what they think of you and why.
- **Ask a lord** (Ask… on the Lords tab) to join your siege, relieve your fort, ride with you for three days, or back your claim at court. They agree, name a price (or a favour), say when they can come, or refuse, and tell you why: the crown you share, what you did for them, how far it is from their lands and what threatens them, whether they fear you. A refusal holds for a week; ask again once you've given them a reason.
- **Lords quarrel among themselves.** Those who fought a siege together become friends and back each other at court; those passed over for a grant become rivals; a lord whose fort was taken has a feud with the taker, and their realm goes for it first at war. Feuding lords won't ride together.
- **Lords change sides by your rules.** One who thinks too little of their ruler grumbles at court (the news tells it), and a week later leaves for another crown: released at peace, or defecting at war with a claim kept to the land they lose. A lord who keeps refusing their ruler's summons loses a fief to someone else.
- **The ruler's summons.** Every lord called to a siege answers by the same reasons, and some refuse. As a sworn vassal you are summoned too: be at the siege before it ends, or it is a call missed.
- **Petitions.** A lord who thinks well enough of you may ask a favour: clear the bandits about their lands, a loan, a kinsman's ransom, your word for their claim or a grant. Answer it at the top of the Lords tab.

### Changed
- The crown's grants weigh opinions: its goodwill to each candidate, and their friends and rivals at court (and your backing and influence for you).
- A lord who takes a fort decides what to do with it by their character.
- Your siege's card shows the lords who answered you, in camp or on the road.
- Defecting tells you how many of that realm's lords who think well of you will think less of you.

### Under the hood
- Save version 24. Saves from 2.30.0 load; the deeds they kept (lords you freed, ransomed or held) become those lords' opinions of you.
- `npm run landed` also reports land gained and lost, who grumbled and who left each realm, summonses refused, revocations, friendships, rivalries and feuds, and the riding lords per realm.
- Debug → Nobles: Lord likes me, Lord grumbles, Lord leaves realm, Petition now, Nobles: a week.
- No new art: the Lords tab is text.
- **Tests:** 797 fast Node tests; the slow files nobles reach (the campaign bots, the landed run with its new checks, the world simulation, the world-event bots and the new Prototype F); 183 browser tests (9 skipped: the visual baselines, Linux only, and those for one device only).

## v2.30.0 — Storming the walls (P8-06b) · 2026-11-21

### New
- **Fight your assault on the walls.** Your siege's card now offers Storm the walls (fought) beside Simulate. The battle is on the fort's wall: the only ways up are the ladders (one for each day of preparation, three at most) and the gate. Keep soldiers at the gate once you have a ram (after three days) and it gives way. The defenders hold the wall and shoot from the walkway. Rout them, or hold the courtyard, and the fort is yours.
- **Thrown back, not captured.** A lost assault costs you soldiers, but nothing is seized and nobody takes you.
- **Defend the walls.** If you are inside a fort when its besiegers storm it, you fight on its walls, with part of its garrison beside you. Hold, and the siege is lifted.
- On the walls your infantry go for the ladders and your archers stay behind them. Defending, your archers take the walkway and your infantry the gate.

### Under the hood
- No save change.
- Fought assaults come out a few points better than Simulate's odds, as other fights do: 9 points over when attacking and 15 when defending (`node scripts/parity.js --siege`, 40 seeds).
- Debug → Battle size & stress test: Siege assault 30 and Siege defence 30, practice fights on the walls that report the frame rate.
- **Tests:** 777 fast and 14 slow Node tests, 179 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.29.0 — Sieges (P8-06a) · 2026-11-21

### New
- **Kingdoms at war besiege each other's forts.** Their lords gather, then encircle the fort: it and its villages shut their gates and markets. They make ladders in a day and a ram in three, and storm the fort when the odds are good. A fort out of food, or facing hopeless odds, surrenders. The defending kingdom's lords ride to relieve it. A fort under siege is ringed in red on the map, and the news tells of every siege begun, lifted, relieved and won.
- **Your fort besieged** brings an urgent message: ride back, or leave it to its steward or castellan. A scout who sees the lords gathering warns you a day earlier. If it falls, its money and control are lost, but you keep a claim, your company and your oath.
- **Besiege a fort yourself,** from its own screen, when your kingdom is at war with it, or as an independent at the cost of attacking that kingdom (−25). Its card shows the garrison, what its walls are worth, the odds of storming it, and how long starving it out would take. Then each day: assault, wait, or lift. If you ride away, the siege ends. Take it and you make the conqueror's choice.
- **A fort taken is weak:** half a garrison, broken walls and unrest for a month.

### Changed
- **Wars leave a truce:** after a war ends, the same two kingdoms can't go to war again for 30 days.

### Under the hood
- Save version 23. Saves from 2.28.0 load with no sieges, each fort with its food.
- **`npm run landed`** plays 180 days of the world alone, after the story's ending, and reports wars, sieges, forts per kingdom, grants and the lords' land. It's also a slow test: forts change hands, and no kingdom loses them all.
- Debug → Lords: siege the chosen fort (its enemies go to war and gather), and a day for every siege.
- **Tests:** 771 fast Node tests and the slow files sieges reach (the 60-campaign story check, the world simulation, the new landed run, the campaign and world-event bots), 177 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.28.0 — Fiefs and castellans (P8-05) · 2026-11-21

### New
- **Every town, fort and village now pays and costs.** Each week its lands pay tax by their prosperity, its garrison or militia is paid, a tenth goes to the crown, and the garrison is topped up from the realm's recruits. The kingdoms' lords live by the same rules, so a lord with rich land fields a fuller household.
- **The crown grants land.** What it takes in war, what it takes from a lord held too long, and what a vassal leaves behind, it grants within a few days. First choice goes to whoever did most to take it, then landless lords, then those with fewest fiefs, then service and renown. As a sworn vassal you compete with the lords: your first grant is most likely a village, and a fort wants more renown and service. A grant comes as a message: Accept or Decline.
- **The conqueror's choice.** Take a fort for your realm and choose: ask the crown for it (the default), name a lord for it (they'll remember), hand it to the crown (influence with the ruler), or keep it unasked (the ruler may let it stand, or cast you out).
- **Your fiefs run themselves.** The Realm screen's new Fief tab shows each one: who runs it, its garrison or militia, prosperity and unrest, its treasury and last week. One line a week sums them all. Put crowns in or draw them out at the holding.
- **For those who want more:** set the garrison (light, normal, strong), the tax (light, normal, heavy) and repairs, and make a veteran castellan in place of the steward. Heavy tax pays about 40% more but stirs unrest; over 80 the lands pay nothing. Unpaid soldiers desert after two warnings.

### Under the hood
- Save version 22. Saves from 2.27.0 load, every holding starting balanced.
- Debug → Lords: take the chosen fort for your realm (with the conqueror's choice), the crown's grants now, the fiefs' week now, empty your fiefs' treasuries.
- The test bots answer ransom offers, grants and the conqueror's choice; a new "landed" bot style serves, swears and keeps a fief.
- **Tests:** 761 fast and 12 slow Node tests (one slow test's time limit broken only when run beside the others), 173 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.27.0 — Service and fealty (P8-04) · 2026-11-21

### New
- **Take service with a kingdom.** A capital's notice board now offers Service: 30 days as that kingdom's mercenary, paid every week by renown and the size of your company. Its patrols and lords take your side in a fight. Attacking its own soldiers breaks the contract. Renew it at the capital.
- **Swear fealty.** Serve a kingdom 20 days (or have stood with it at Greywall), be counted a friend, and earn 150 renown, and you may kneel to its ruler as a vassal. There is no pay, but land may be granted later. You owe 10 days of service a month (fighting its enemies, or staying at a fief of yours), and you must never fight its people. Three months short and you are cast out.
- **Leaving.** The Realm screen's new Allegiance tab shows where you stand. Ask for release: it's free when you owe nothing and the realm is at peace, costs 15 standing if you owe service, and is refused while the realm is at war. Or defect: you lose 40 standing, any fief (keeping a claim to it), and the realm's lords hunt you for 10 days. Leaving a contract early costs 10 standing. Seven days between oaths.
- **Every change says first what it will do:** what you lose, what you keep, and what may follow. Your soldiers, money, mill and followers are never part of it.

### Under the hood
- Save version 21. Saves from 2.26.0 load, independent as before.
- Debug → Lords: serve or swear to the chosen holding's realm whatever the requirements, have that holding granted to you, and +10 days of service.
- **Tests:** 747 fast Node tests and the slow `campaign-bots` file (the whole slow suite runs at the next checkpoint, P8-05), 169 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.26.0 — Lords on the map (P8-01) · 2026-11-20

### New
- **The lords ride.** Twenty-two lords and ladies of the four kingdoms travel the map with their households: a gold-edged banner with their name. The more land a lord holds, the more soldiers ride with them, and the more of them are veterans.
- **Tap a lord** to see who they are and what they are doing: riding the bounds of their lands, on campaign along the borders, riding with a kinsman, hunting Reavers, riding against a rival realm's soldiers, or going home to refill their ranks.
- **Meet them like patrols.** Attacking a lord who isn't after you costs more of their kingdom's goodwill (25, against 15 for a patrol). In battle the lord fights in person, stronger than their soldiers, with their name over their head. Lords help their own kingdom's side in a fight, as patrols do.
- **Prisoners and ransoms.** Beat a lord and they are your prisoner. In two to four days their family, or their crown, offers a ransom: 100 crowns and 25 for every soldier they led. Accept it, Hold them for a later offer (they may escape), or Release them for nothing, for renown and their goodwill. If you are beaten while holding prisoners, they get free.
- **Beaten by a lord,** you are ransomed rather than robbed: they take some of your money but nothing from your pack, and let you go at their home.
- Lords beaten by another kingdom are held for a while and come home. The news tells of lords beaten, captured and ransomed.

### Under the hood
- Save version 20. Saves from 2.25.0 load, and the lords ride out from their homes.
- Debug → Lords: a lord near you, capture one, a ransom offer now, a lord held off-screen. Debug → Map stress 80 now runs 80 parties with every lord on top.
- **Tests:** 738 fast and 12 slow Node tests, 165 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.25.0 — Who may do what (P8-03) · 2026-11-20

### Changed
- **When a kingdom that counts you Hostile won't hire to you, its recruits are still shown,** greyed out, with the reason on them and beneath ("The Valedorn Crown won't let you recruit here: they count you Hostile"). The contract board says the same. Before, the recruit buttons just disappeared.

### Under the hood
- Every right is now decided in one place (`CL.rights`), from your standing, who holds and controls a place, allegiance, war and peace, and the story. Each one has a reason in words. The later Phase 8 tasks (allegiance, fiefs, sieges, ransoms) add their actions to it. Nothing you could or couldn't do has changed.
- Debug → Holdings → Your rights there lists what you may do at a place, and why not, in the log.
- **Tests:** 726 fast and 12 slow Node tests, 159 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.24.0 — Holdings and the lords of the realms (P8-02) · 2026-11-20

### New
- **Every town, fort and village of a kingdom is now a holding,** held by one of its lords or by its ruler. Each village answers to its seat, the nearest fort or town of its kingdom. When a fort changes hands its villages go with it, and the lords who lost them keep a claim.
- **The people of the realms.** Each kingdom has a ruler and five or six lords and ladies, with their families. Some hold a fort and a village, some a village alone, and some nothing at all. Vessaro is ruled by a queen.
- **The Realms screen** (open the Journal, then "The Realms: who holds what"): who holds each place, who holds its gates, and who claims it; and each lord with what they hold, their kin and their home. Nothing here needs doing yet.
- **Tap a place on the map** and you are told who holds it.

### Changed
- **Soldiers have men's names.** Regular soldiers and levies are men. Followers, tournament fighters and nobles can be men or women. Soldiers already in your company keep their names.
- When Greywall passes to Aurelia at the end of the story, Highmere and Brackenfield now go with it. An older save that ended that way is updated when it loads.

### Under the hood
- Save version 19. Saves from 2.23.0 load with the same world, and the story reads the same.
- Debug → Holdings: move a fort's gates to the next realm, give a holding to the next lord, or lay a claim to it.
- **Tests:** 719 fast and 12 slow Node tests, 157 browser tests (21 skipped: the visual baselines, Linux only, and those for one device only).

## v2.23.0 — Phase 7 acceptance (P7-T) · 2026-11-20

### Changed
- **Escort ambushes are fairer.** The Reavers who go for the wagon now lie in wait until the rest of the band has closed with your company, instead of striking first and alone. The wagon burns sooner (40 HP, was 70). Fought ambushes were being won far more often than the odds said; now they are about as hard as any other close fight.

### Under the hood
- **Phase 7 is complete in code.** `docs/PHASE-7-VALIDATION.md` holds the evidence: the design's exit as a scripted 90-day campaign, Prototype G with followers and officers, and the economy and battle passes.
- **The expert test player** now hires a surgeon, a scout and a blacksmith, sends detachments, buys a mill and joins the world's events. The world's events now run in Prototype G (`npm run prototype-g`).
- **Tests:** 704 fast and 12 slow Node tests, 153 browser tests (9 more apply to one device only and are skipped on the other).

## v2.22.0 — Formations, high ground and the wagon (P7-11) · 2026-11-20

### New
- **Formations for your infantry,** in Orders: Loose (as before), Wall and Wedge. You never need them.
- **The shield wall** closes the infantry up on Hold or Follow. They are slower, keep their shields up whenever a foe is near, strike over them, and each raised shield covers the soldiers on both sides. It is strong against archers: in our tests the company won 100% against crossbows in a wall and 73% without. The Defensive setup now starts in a wall.
- **The wedge** points the infantry at the enemy on Follow or Charge. They are quicker, and the first blow on each new foe lands harder and shakes them, but nobody covers anyone.
- **Hills.** Fights in the hills and mountains now take place on the new Hill Slopes. Archers standing on a rise shoot a quarter further, and yours start on the company's knoll and hold it.
- **Fords break formations.** Soldiers wading the shallows fight loose.
- **Protect the wagon.** When Reavers spring the ambush on a caravan you are escorting, its wagon stands behind your company and some of them burst from cover on your flank to burn it. If it burns, or you lose, the caravan and your contract are lost. The battle's top line shows how the wagon is doing, and the result says whether it came through.

### Changed
- An escort ambush now springs close by instead of marching in from the far side of the field.

### Under the hood
- Each effect is measured on its own, on and off on the same fights: `npm run extras`.
- Debug tools: Hills battle 30, Wagon ambush 20.
- No save change.
- 703 fast and 10 slow Node tests, 153 browser tests (9 more apply to one device only and are skipped on the other).

## v2.21.0 — The mill (P7-10) · 2026-11-20

### New
- **Your first business: a mill.** Buy one in a village (300 crowns) or a town (600) with a market, from the town screen. Before you buy, its card says what the village miller would make there at today's prices.
- **It runs itself.** Every payday the miller buys grain and sells flour in that market, at the same prices as you, paying for grain and the wage from the mill's own money. You put crowns in or take them out at the mill.
- **No magic money.** The miller grinds a sack only while its flour still pays for its grain. A busy week makes grain dearer and flour cheaper there, so where grain is dear a mill may earn nothing.
- **Weekly reports.** Every week's numbers are on the mill's card and in Accounts, and a bad week says why: grain too dear, no money for the wage, a cracked millstone, your price limits.
- **The owner's law.** The settlement's owner takes a tenth of the sales. If the place changes hands you are told. If its owner turns Hostile to you, you are warned, and seven days later they seize the mill and its money unless you sell it first or mend relations.
- **Selling.** You can sell the mill from anywhere, for 60% of what you paid, plus its money.
- **For experts:** hire a master miller (more flour from each sack), and set price rules for the most to pay for grain and the least to take for flour.
- **Flour** is a new trade good in every market.

### Fixed
- Markets now restock while you travel. Restocking used to be rounded away in the map's small time steps, so prices recovered mostly when you rested.

### Under the hood
- A business keeps its own ledger, so a week's trading never pushes your own lines out of the Accounts ledger. Captors never take a mill's money.
- Save schema v18 (businesses); older saves migrate.
- Debug tools: Mill: run a week; Mill: owner Hostile.
- 692 fast and 9 slow Node tests, 149 browser tests (9 more apply to one device only and are skipped on the other).

## v2.20.0 — Tournaments (P7-09) · 2026-11-19

### New
- **Tournaments in the great towns.** Stonebridge, Eastwatch, Hrothgard, Vessara and Merrow each hold one every two weeks. The news announces it, and entries stay open three days.
- **The bracket.** Eight fighters on foot and three bouts. You fight each bout yourself, alone, with ATTACK and BLOCK on one fenced field, and each round is harder.
- **Loaner gear.** You fight in tournament gear. Your own gear stays in your pack and can never be lost there.
- **Prizes.** The champion wins crowns, renown and the host's goodwill; the finalist wins less. Falling in the first bout costs a little renown, never your company.
- **Rivals.** Whoever beats you becomes your rival and may turn up in later tournaments, met only in a final.
- **No farming one town.** Entry fees rise with your renown, each win in a town is worth less than the last, and you can enter the same town again only after four weeks.

### Under the hood
- A new one-on-one duel mode on the battle engine, with no soldiers, reserves, morale or orders. A bout's result goes to the bracket, never the battle results. A bout left unfinished (the page reloaded mid-fight) counts as lost.
- Save schema v17 (tournaments); older saves migrate.
- Debug tools: Tournament here.
- 675 fast and 9 slow Node tests, 145 browser tests (9 more apply to one device only and are skipped on the other).

## v2.19.0 — World events (P7-08) · 2026-11-19

### New
- **The world has things going on.** As it changes, events start in its settlements, and the news says where:
  - **food shortage** where grain is dear: sell rations to the reeve at the old price;
  - **Reavers in a village's fields**, with a bounty for whoever drives them off: take it and the band is marked on your map;
  - **a militia asking to be drilled** where a kingdom is at odds with its neighbours: a day of drill for crowns, reputation and experience;
  - **a courier** with a letter to carry to another town in time;
  - **refugees** near a war: feed them, or take on those who can fight.
- In that settlement each event has a card: what is going on, what happens if no one helps, how long it has, and one decision. A choice you cannot make says why.
- Each event lasts a few days and ends once. Ignored, it has the consequence its card states: grain stays dear, farms are plundered, or, if you were asked and rode on, you lose a little reputation.
- What your company had a hand in goes into its chronicle. The Journal lists the events you know of.
- The same kind of event does not come back to a region for a while. None of it stands in the story's way.

### Under the hood
- Save schema v16 (world events); older saves migrate and start with none.
- Debug tools: World event here.
- 664 fast and 9 slow Node tests, 143 browser tests (9 more apply to one device only and are skipped on the other).

## v2.18.0 — Soldier traits (P7-07) · 2026-11-19

### New
- **Service shapes your soldiers.** Each earns one trait, once, at a milestone of their own record (never at random):
  - **Steadfast** after 8 battles: their group holds together longer;
  - **Cautious** after a second wound: slower to engage, lets runners go, takes less from each blow and falls less often;
  - **Impulsive** after felling 8 enemies: goes in early and hits harder, but takes more wounds.
- You are told when it happens. The trait shows on the soldier's row and card, and on the roll of honour. A card without a trait shows the milestones still ahead.
- Traits count in fought battles, in Simulate and on patrols.

### Under the hood
- No save schema step: the trait is a new optional field, and older saves load unchanged.
- 654 fast and 8 slow Node tests, 139 browser tests (9 more apply to one device only and are skipped on the other).

## v2.17.0 — More companions (P7-06) · 2026-11-19

### New
- **Three companions beyond the March,** each in their own land, each joining after a small errand of their own:
  - **Sigrun** in Hrothgard: a huntress of the clans who wants the raiders of the Steading broken (+1 Tactics);
  - **Iacopo** in Vessara: a League crossbow captain with a 120-crown debt (+1 Trade);
  - **Livia** in Tessaro: a legion medic who wants the deserters who robbed her village dealt with (+1 Shield).
- **With you,** they take a party slot, eat, draw a weekly wage and fight beside you. When they fall they are wounded, never killed. They lend their skill while fit and can captain a patrol.
- **Loyalty,** shown on the Party sheet with what each one cares about:
  - wages paid and victories raise it; missed wages and defeats lower it;
  - so does what you do: Sigrun hates paying Reavers to pass, Iacopo hates a late wage, and Livia hates attacks on a kingdom's patrols and caravans.
- **Leaving:** unhappy, they warn you and say why. If it goes on, they leave for good, but never without warning.

### Under the hood
- Saves are now schema v15 (the companions). Older saves update on load, and a copy is kept as it was.
- 648 fast and 8 slow Node tests, 137 browser tests (9 more apply to one device only and are skipped on the other).

## v2.16.0 — Detachments (P7-05) · 2026-11-19

### New
- **Send part of your company out under a captain** (Detachments, in a settlement's menu or from Party on the map). A captain is a veteran (tier 3, 10 battles) or your companion. Choose who goes and the order:
  - hunt bands around where you are, or patrol a road between two places;
  - for how many days;
  - when to turn back, whether to keep clear of stronger parties, and whether to fight only good odds.
- **Out on their own:** they take food from your stores and pay from the chest, fight what they meet, and send word.
- **Coming back:** they turn back when their time is up, their food or pay runs out, they are too few, or they are beaten. You can send a courier to call them back.
- **Rejoining:** meeting you, they rejoin the company with everything that happened to them. Beaten, the captain comes back wounded with the survivors.
- Soldiers away still count toward your party size.

### Under the hood
- Saves are now schema v14 (detachments). Older saves update on load, and a copy is kept as it was.
- 640 fast and 8 slow Node tests, 135 browser tests (9 more apply to one device only and are skipped on the other).

## v2.15.0 — The scout (P7-02) · 2026-11-19

### New
- **A scout** to hire in any town (Accounts, 45 crowns and 8 a week):
  - your company sees half as far again;
  - they warn you the moment a hostile party is seen: "about 8 Reavers to the north-east, riding this way". Their numbers are a scout's guesses: close, not exact;
  - as you set off, they say how long the ride should take and which bands are known near the way;
  - when you attack a band, you get more ground to set up on.

### Under the hood
- Saves are now schema v13 (the scout). Older saves update on load, and a copy is kept as it was.
- 630 fast and 8 slow Node tests, 133 browser tests (9 more apply to one device only and are skipped on the other).

## v2.14.0 — Pursuit and detection (P7-04) · 2026-11-19

### New
- **You see only so far, and so do they:**
  - everyone sees less at night (the map darkens), further from hills, and hardly into a forest;
  - the map shows the parties near you, and a faded "?" where you last saw one, for a day;
  - a contract target's mark stays until you find it.
- **Hide** (in a forest, H): your company is much harder to spot until you set off. A small company is harder to spot than a big one.
- **Losing them:** a band (or a hostile patrol) that loses sight of you rides to where it last saw you, searches there for a few hours, then gives up.
- Story bands and the caravan you escort are always on the map, so nothing a quest needs gets lost.

### Under the hood
- No save change beyond a few optional fields; older saves load as they are.
- 624 fast and 8 slow Node tests, 131 browser tests (9 more apply to one device only and are skipped on the other).

## v2.13.0 — The blacksmith (P7-03) · 2026-11-19

### New
- **A blacksmith** to hire in any town (Accounts, 50 crowns and 8 a week). They work wherever you are:
  - **Forge your gear**, up to twice per piece. A forged weapon hits 2 harder per level, forged armour stops 1 or 2 more. It costs crowns and iron from your cargo (buy iron at a market), and the piece becomes "+1" or "+2".
  - **Fine kit** for up to five of your soldiers: tougher in battle (+1 armour, +8 hit points), and they count for a little more when you simulate.
- Forged gear sells for more, but never for what the plain piece costs to buy. Nothing wears out.

### Under the hood
- Saves are now schema v12 (the blacksmith). Older saves update on load, and a copy is kept as it was.
- 617 fast and 8 slow Node tests, 129 browser tests (9 more apply to one device only and are skipped on the other).

## v2.12.0 — The surgeon (P7-01) · 2026-11-19

### New
- **A surgeon** to hire in any town (Accounts, 60 crowns and 10 a week). After every battle, fought or simulated, they tend the fallen:
  - about a third of those who would have died are saved, one medicine each;
  - a few are saved even without medicine;
  - wounds heal in a day and a half instead of two;
  - the result screen names who was saved.
- **Medicine** at any market (15 crowns). Your quartermaster keeps some in stock while a surgeon rides with you (4 to start, changeable). Captors take half of it.

### Fixes
- Going back from a long screen such as Accounts no longer leaves the settlement menu scrolled down on a phone.

### Under the hood
- Saves are now schema v11 (the surgeon and medicine). Older saves update on load, and a copy is kept as it was.
- 611 fast and 8 slow Node tests, 127 browser tests (9 more apply to one device only and are skipped on the other).

## v2.11.0 — Battle balance (B-01) · 2026-11-19

Simulate is now only a little worse than fighting, and a close fight is a fight.

### Changes
- **Honest odds:** in a melee numbers count twice over, so the stronger side wins more often than its share of the strength (2 : 1 is now 80%, not 67%). The encounter screen, Simulate and fights between parties on the map all use the new odds.
- **The enemy fights better:**
  - its foot comes on in a loose line instead of one at a time, unless it already outnumbers you;
  - it goes for your archers, your wounded, or you if you stray from your soldiers;
  - it holds a little longer, and a band defending its lair holds longer still.
- Fought close battles now come out a few points better than the stated odds, not every time.

### Fixes
- A battle could stall for good when two wounded enemies hung back where your archers had no clear shot and another wave was still to come. Now they slip away and the next wave comes on.

### Under the hood
- `scripts/parity.js` can try one change at a time (`tweak`).
- 603 fast and 8 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other).

## v2.10.0 — The bigger world, tuned (W-08) · 2026-11-19

### Changes
- **Food follows the price of grain:** a little cheaper among the western farms (7 crowns a ration), dearer up in the highlands (9), and it moves with the market. Most markets still sell at 8.

### Under the hood
- The whole realm was played headlessly for 60 days at a time: the economy report, the campaign bot (now also touring every capital, `--roam`), 200 stories and Prototype G. No run got stuck, every story reached an ending, and the economy is as healthy as before the world grew. The figures are in `docs/NEXT-PLAN.md` ("Phase W validation").
- The test bot no longer rides across the whole realm to clear one lair.
- 597 fast and 7 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other).

## v2.9.0 — War and peace, and a world that scales (W-07) · 2026-11-19

### New
- **Kingdoms go to war and make peace.** Every pair of kingdoms is at peace, in tension or at war:
  - At peace, their patrols pass each other by, but a border incident can sour things.
  - In tension or at war, their patrols fight wherever they meet, and enough clashes turn tension into war.
  - Wars end when both sides are worn out, and a long quiet cools tension into peace.
  - The news tells you each time, and names the region.
  - Valedorn and Aurelian stay in tension over Greywall until the story's ending decides: peace after the road peace, war if a crown takes the fort.
- **Debug → Map stress 80**, for checking on a phone: 80 parties and a day every second on the map. It reports simulation and drawing time separately, and how long a save takes, then puts your campaign back as it was.

### Changes
- The world simulation is faster and steadier: about two and a half times faster with 80 parties.
  - It only looks at nearby parties.
  - Parties far from you act once an hour.
  - Two parties can no longer slip past each other between steps.
  - Each region has a limit on how many parties it fills with.
- The map draws only what is in view.
- How to Play → The lands explains war and peace.

### Under the hood
- Saves are now schema v10, adding relations between kingdoms. 2.7 and 2.8 saves update on load, and a copy is kept as it was.
- `node scripts/bench-map.js --season` runs 90 days of a full world without the browser.
- 596 fast and 7 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other). Gate D's random story check counts the two mirror-image Q3 sales as one branch (a fixed test walks both).

## v2.8.0 — Errands beyond the March (W-05c) · 2026-11-19

### New
- **Three errands in the new lands,** each from someone in its capital who has a few words about their land:
  - **Wolves in the Pass**, from Steward Ingrid in Hrothgard: raiders have walled off the mountain pass on the road to Greywall.
  - **Timber for the Shipwrights**, from Factor Salviati in Vessara: bring timber from the cheap north to the League's yards.
  - **False Lights**, from the Clerk of the Council in Merrow: hire the city's sell-swords and put out the wreckers' lanterns on the far west coast.
- **How to Play → The lands** describes the realm: who holds which land, what their soldiers are like, where goods are cheap, and where to find work.
- A tip, **Beyond the March**, the first time you ride out of the March.

### Fixes
- Merrow listed the Mercenary twice for hire.

### Under the hood
- 584 fast and 5 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other); 17 tests for the errands, 7 for tips and help.

## v2.7.0 — The bigger world (W-05b) · 2026-11-19

The Border March is now the heart of a world about four times its size.

### New
- **The Sundered Realm.** The March lies whole in the middle, as it was: the same places, roads and distances, and the same story. Around it:
  - **Valedorn and Aurelian** reach further west and east, each with a new castle and two villages.
  - **Hrothmark**, a kingdom of highland clans in the northern forests and mountains, fields heavy infantry and axemen.
  - **The Vessaro League**, merchant towns of the southern marsh and coast, fields crossbowmen and light horse.
  - **The Free City of Merrow**, a free port in the south-east, hires out sell-swords and has the best market and armoury in the land.
  - 31 settlements in all, every town with a contract board.
- **Twelve new troops:** each new kingdom has its own tier 1 to 3 tree with a cavalry branch, and soldiers with names of their own culture. They use the existing figures until their own art is drawn.
- **Real terrain:** a mountain range with a pass, hills, a marsh, a river to the sea with a ford and a bridge, and the coast.
- **Two new trade goods:** timber (cheap in the north) and wine (cheap on the coast).
- **The wider world is busy:** Reaver bands with two lairs in every region and two new lair fights, patrols for every kingdom, and caravans running between the capitals and Merrow.
- **News names the region** ("The roads of the northern highlands are not safe…").

### Changes
- **Campaigns from before 2.7.0 can't continue in the bigger world.** The game starts a new campaign and tells you why. Your old save is kept in the browser, untouched. Importing an old save file is refused with the same reason.
- How to Play mentions the lands beyond the March and the new kinds of ground.

### Under the hood
- The art team's asset request list is in `docs/ASSETS.md`.
- The test bots pick the nearest lair and contract board, and the story bot keeps to the March.
- 578 fast and 5 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other). New fixture set `tests/fixtures/saves-2.7`: the first saves of the bigger world.

## v2.6.0 — Terrain and the river ford (W-05a) · 2026-11-18

The Border March plays as before; this prepares the bigger region's ground.

### New
- **A new battlefield, the River Ford:** two armies meet across a shallow river, and everyone wading through it moves at half speed. Try it from Debug → Ford battle 30; in the bigger region it will be where fights at river crossings happen.

### Under the hood
- New kinds of ground for the bigger region, each with its travel speed and its battlefield: hills, mountains (crossed fastest by a road through a pass), marsh, rivers (slow to wade, quick at fords and bridges) and the sea along a coast. Everything stays passable, just slower.
- Which battlefield a fight uses now comes from the world's data.
- 567 fast and 5 slow Node tests, 125 browser tests (9 more apply to one device only and are skipped on the other).

## v2.5.0 — A data-driven world (W-04) · 2026-11-18

Nothing changes in play: the Border March plays exactly as before. This prepares a bigger world.

### Under the hood
- The world's size, kingdoms, start, named regions and opening view now come from its data, and the code no longer assumes the Border March, two kingdoms or a 100 × 100 map. Content checks make sure everything on the map lies inside it and belongs to its kingdoms.
- A three-kingdom test world on a 150 × 120 map, played by the tests and by a bot for 30 days.
- Debug → Bandits near me no longer caps their position at the old map edge.
- 560 fast and 5 slow Node tests; the browser tests unchanged.

## v2.4.0 — Battle zoom (W-03) · 2026-11-18

### New
- **Zoom the battle** on a large battlefield: pinch the field with two fingers (or use the mouse wheel) for anything from 0.75× to 1.5×, or press the new zoom button beside MAP (Z on a keyboard) to switch between 1× and 0.75×. The view keeps you in the middle, and the game remembers your zoom for the next battle.
- A pinch never swings, moves you or sends anyone: one finger on the field does nothing, and the joystick and buttons work as before while zoomed.
- Pinching in again at the widest zoom opens the whole field (the tactical overview); spreading your fingers there closes it.
- Zoom only changes what you see: your company spots enemies and the battle runs exactly as at 1×.

### Changes
- On a phone, a tap on the small map or in the overview now acts when your finger lifts (so a pinch can't send a group by accident).

### Under the hood
- 555 fast and 4 slow Node tests, 123 browser tests (9 more apply to one device only and are skipped on the other). The battle benchmark gives the same battles as 2.3.0.

## v2.3.0 — Map camera and gestures (W-02) · 2026-11-18

### New
- **Look around the map:** drag it to pan, pinch (or + and −) to zoom in up to 2.4×, mouse wheel and arrow keys on a computer. Only a tap sets off, so dragging or pinching never sends your company anywhere. While zoomed in, the view follows your company; **Centre** brings it back after you have looked away, and arrows at the edge of the screen point to you and to your contract or quest targets. The game remembers your zoom on this device.
- Zoom only changes what you see: journeys take the same time, bands find you the same way and every rule is the same at any zoom. Today's map fits the screen at 1×, so you can't zoom out further; a bigger map will let you.

### Fixes
- A tap on the map now acts when your finger lifts, not when it lands.

### Under the hood
- The ground of the map is drawn once and reused, and what is off screen isn't drawn.
- The map's sense of distance moved from the drawing into the map's data.
- Debug panel → Map drawing test: frame rate and drawing time at "fit" and at 2.4×, for phones.
- 548 fast and 4 slow Node tests, 115 browser tests (7 more apply to one device only and are skipped on the other).

## v2.2.0 — Text size (W-01) · 2026-11-18

### New
- **Text size** (Settings, at the top): Small, Normal, Large or Larger. The game's text and buttons grow at once, without a reload, in every menu and panel, on the map (place names, labels) and in battle (the HUD, banners, Orders), and stay that way on this device. The page doesn't pinch-zoom, because pinching is for the map and the battlefield, so this is how to enlarge the text. It doesn't enlarge the pictures or follow your phone's font size. How to play explains it.

### Fixes
- **Phones:** every button, slider and list control is now at least 44 px tall (some in Settings, Party and the soldier card were smaller), and grows with the text.
- The menu's own buttons (Leave, Back, Continue) stay on screen when a menu is taller than the screen.
- The top-left panel no longer runs under the buttons when one of them changes ("Wait" becomes "Stop waiting").
- Prepare's "Simulate" button no longer cuts off its odds.
- "PAUSED" is centred.

### Under the hood
- Browser checks of every key screen at all four sizes, on a desktop and five phone sizes, and with the desktop zoomed to 150%. Larger screenshots for the main screens.
- Debug panel → Sharp canvas, to measure a sharper canvas on a phone (decision D-R1); the practice result shows which canvas and text size were measured.
- 534 fast and 4 slow Node tests, 103 browser tests (5 more apply to one device only and are skipped on the other).

## v2.1.1 — Test hygiene (H-01) · 2026-11-18

Nothing new to play.

### Under the hood
- **Test games are isolated:** each gets its own seeded `Math`, so a seeded run gives the same result alone or after others (before, games shared the host's, and results could depend on run order). A new test checks it in a fresh process.
- **Faster tests:** `npm test` takes about 8 s instead of 22 s. The whole-campaign bot tests run under `npm run test:slow`; CI runs both.
- **Measurement tools:** `npm run parity` compares fought and auto-resolved battles over the same encounters (for the coming balance pass), and `npm run bench:map` times the world simulation for 10 to 200 parties (for the bigger world).
- The repository keeps LF line endings on every machine (`.gitattributes`).
- 531 fast and 4 slow Node tests, 86 browser tests.

## v2.1.0 — Browser tests (W-00) · 2026-11-18

The first step of Phase W ("A Bigger World", `docs/NEXT-PLAN.md`). Nothing new to play; two fixes.

### Fixes
- **Phones:** the Orders panel no longer grows up under the Pause button, which covered its close button at 812×375. It stops below the top-right buttons and scrolls if it must.
- **Battles:** an Attack pressed in the first moments of a battle is no longer lost. The hero started with a short random cooldown meant only to stagger the soldiers' first blows.

### Under the hood
- **Browser regression tests** with Playwright (the project's first development dependency; the game still has none): startup, character creation, loading saves, the map, settlements and the streets, a battle and its controls, Save & export, and layout checks on a desktop and a landscape phone with touch. Screenshot comparisons against Linux baselines. CI runs them on every push and pull request, and they block the deploy.
- Save fixtures from the real 2.0.0 build, ready for the save migration into the bigger world (W-06).
- 533 Node tests, 86 browser tests.

## v2.0.0 — "The Living Warband" (testing release) · 2026-11-18

The second version of Crownless. The Border March is the same region and story; what changed is the company you lead, the battles you fight and the world around them. Built in 20 steps (1.1.0 to 1.19.0) from the owner's v2.0 design, every step tested and checked in a browser. It's a **testing release**: the evidence is in `docs/V2-VALIDATION.md`, and a few things still wait on a phone run.

### Your company
- **Every soldier is a person:** a name from their homeland's culture, where and when they joined, and a service record (battles, kills, wounds, crowns actually paid), with short service notes. Rename them, upgrade them one at a time, or retire a veteran with honour.
- **A troop tree you discover** as you meet, hire and train troops. The Mercenary can now train into the Sellsword.
- **A company chronicle** in the Journal (who joined, promotions, notable battles, who fell, quests), and a **roll of honour** for those who fell, deserted or retired.
- **Accounts:** your purse, a company chest that pays wages first, and a ledger of every crown in and out.
- **Camp followers:** a **quartermaster** who keeps the next wages aside and food in stock within a weekly budget, warning you before shortages, and a **merchant** who trades a budget you give them at the markets you visit, at your prices, and tells you what they did and why.

### Battles
- **Large battlefields** three screens across, with a following camera, a minimap of what your company has seen, and a tactical overview that holds the battle while you send a group to a spot.
- **Battle preparation:** Balanced, Defensive, Aggressive or Custom (drag each group's flag); Simulate explains its odds. Ambushes leave less room.
- **Soldiers fight as groups:** loose ranks, shields raised against blows from the front, a raised shield covering the ally beside it, braced spears against cavalry, archers who need a clear shot.
- **Morale:** groups on both sides waver, fall back and rout; Rally steadies your soldiers. Nothing about it is rolled.
- **Nearby reinforcements:** parties close enough to hear a fight and reach it join it, at a worked-out time from their side of the field; a friendly kingdom's patrol helps you, Reavers help Reavers.
- A battle takes a fixed 4 hours of map time, fought or auto-resolved. Battles always end: if you fall, your company fights on.

### The world
- **Errands:** five small optional quests that show the new systems.
- Every encounter's result is applied exactly once; parties in a battle can't be beaten elsewhere at the same time.

### Under the hood
- Save schema v9, with each step migrating older saves (fixtures from real old builds back to 0.3), a pre-migration copy kept, partial saves refused, and a save naming content this version lacks kept safe instead of thinned.
- Seeded random streams; one campaign clock; domain events; 528 automated tests; a type check on the core modules; bot campaigns, story runs, an economy report and Prototype G.

### Known limits
- **Fought and auto-resolved battles:** fighting in person with a company still wins far more often than Simulate's odds. A later balance pass will make close fights harder (owner, 2026-11-18).
- **Phone checks still to do:** the big battle with reinforcements (Debug → Big battle 40 + help) and the feel of the new battles.
- English only. The art is still the v1 sprites; an art guide is planned (ART-01).

## v1.0.0 — "The Border March" (MVP) · 2026-11-17

The first complete version of Crownless: a top-down 2D warband RPG for the browser, playable on phones (landscape, touch) and desktops (keyboard and mouse). Every gate of the MVP design is passed (Gates A–E, `docs/GATE-*-VALIDATION.md`).

### The game
- **You:**
  - A wanderer with a name, a look (presentation and cloak colour) and a background: Farmhand, Scout or Peddler.
  - Levels, attributes and eight skills.
  - Equipment in eight slots, from about 30 items, with armouries in towns.
- **Battles:**
  - Real-time top-down fights where you swing and block in person, with timed swings and a frontal shield.
  - Your company fights alongside under group orders (infantry, archers, cavalry; Follow, Hold, Charge).
  - Three battle maps with cover, enemy waves, and reserves that step in as others fall.
  - Soldiers fight shoulder to shoulder, and riders charge through.
  - Before a fight you can also auto-resolve, pay, threaten or retreat.
- **The company:**
  - 15 troop types across two kingdoms and the Reaver bands, with upgrade trees.
  - Food, weekly wages, morale and desertion.
  - Wounds and deaths; capture without game over.
  - **Mara**, a companion with her own fate.
- **The Border March:**
  - Ten settlements (two towns, two forts, six villages); Stonebridge's streets can be walked.
  - Patrols, caravans and Reaver bands moving on the map, with off-screen fights.
  - Six trade goods whose prices move with trade, caravans and raids.
  - Regional news, and frontier clashes between the kingdoms.
- **Work:** bandit hunts, caravan escorts and deliveries from the town boards.
- **Politics:** reputation with the Valedorn Crown and the Aurelian Remnant (Friendly, Neutral, Hostile), and forts that change hands.
- **The story:** four quests ("A Stranger's Wage", "The Broken Seal", "Two Banners", "The Greywall Verdict") with real choices.
  - Three endings: the Crown holds Greywall, the Remnant takes it, or the road peace.
  - The sandbox carries on afterwards.
- **Comfort:**
  - Synthesized music and sound effects.
  - Settings: volumes, battle size, health bars, reduced effects, tips, full screen.
  - First-time tips and How to Play.
  - Full screen on Android, and Add to Home Screen on any phone.
  - Phone-sized layout.
- **Saves:**
  - Autosave, including when the page is hidden, with a backup copy and a notice if it's ever needed.
  - A guard against the game being open in two tabs.
  - Export and import between devices, by file or pasted text, with a checksum and strict validation.
  - Reminders to keep an exported copy.

### Under the hood
- Plain HTML5 Canvas and classic JavaScript: no bundler, no runtime dependencies, no network use, no accounts. Hosted on GitHub Pages.
- Content lives in data files and is validated at load. Sprites are the owner's own (made with AI through Sprite Studio), and sound and map are code; see `docs/ASSETS.md`.
- **Tests:** 332 automated tests, including:
  - 60 randomized whole-story runs per test run, with no soft-locks and every ending reached
  - money and battle-result exploit probes
  - five v1.0 save fixtures that every later build must keep loading
- **Tools:** headless campaign and story simulations (`npm run simulate`, `npm run simulate:story`) and a battle benchmark (`npm run bench`).
- **Measured** on a Zenfone 10 (Chrome): 60 fps with 30 units in battle.
- The save format is frozen as schema v2 (`docs/SAVE-FORMAT.md`).

### Known limits
- Mercenaries have no upgrade path. The v2 troop tree will show "max tier" and add more paths.
- A raised shield protects only its holder; shield cover for neighbours is planned for v2 formations.
- Hairstyles in character creation wait for art.
- English only. No in-game text size setting, and pinch-zoom is off.
- Browser storage can be cleared by the browser (notably iOS Safari after about 7 days unused). Export a copy now and then.

### What's next
v2.0 "The Living Warband" (`docs/V2-PLAN.md`):
- named soldiers with service records
- a troop tree discovered as you play
- bigger battles with a camera, minimap, deployment presets and smarter units
- reinforcements arriving mid-battle
- a company chronicle
- a quartermaster and a merchant to hire
