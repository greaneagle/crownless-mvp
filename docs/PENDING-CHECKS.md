# Crownless — deferred owner checks

_The owner's rule (D-P10f, 2026-11-24). A task that needs a run over 20 minutes asks: run it now, or add it to the next run? Each "add it" lands here, with exactly what to run and what to look for. The night run (asked for by the owner) does everything below, with P10-00. Afterwards, what ran is moved to "Done", and the next task fixes what it found first._

> **Owner direction, 2026-12-01:** Manual playtesting is deferred until the owner explicitly
> resumes it. It is not a gate for ongoing development or automated validation. Add every new
> owner-play requirement here with its build, route and observation goal; do not infer acceptance
> from headless or browser automation.

## Pending

**Phase 17 owner checks.** The play by hand comes later (question 10 answered 2026-12-30, D-P17n). The first hour, M11, has its own instructions: *How to play P17-16*, below this table. It replaces M8's play further down.

| Run | What to look for |
|---|---|
| **P17-00 (build 9.10.3 or later) · On a phone:** win the first fight with a thumb still moving on the stick, lift it, and tap *Continue* at once | The first tap works. If it needs a second one, `#primaryBtn` should act when the finger lifts, as the battle buttons do. |
| **P17-02 (build 9.11.0 or later) ·** On a phone, start a new game and play to the first victory | You can always see and press what the card names. The battle's line can be read without losing sight of the fight. The slow moment feels like help, not like a fault |
| **P17-02 (build 9.11.0 or later) ·** The same at Larger text | The card and the *First steps* line leave room for the map |
| **P17-03 (build 9.12.0 or later) ·** On a phone, start in Hrothmark and in Vessaro and ride to the first goal, then to the letter's town | You see yourself and the goal at once. The borrowed zoom does not confuse you. Tapping the goal never opens a panel |
| **P17-03 (build 9.12.0 or later) ·** On the phone, Debug → Performance → Quick | The map scenes are no slower than in 9.11.0 |
| **P17-04 (build 9.13.0 or later) ·** On a phone, *New game*, then *Make my own* | Each step is easy to read. You never wonder what to press next |
| **P17-04 (build 9.13.0 or later) ·** Start with the guide, then leave it or skip the opening half way | You understood what you would keep. The game that follows makes sense |
| **P17-05 (build 9.14.0 or later) ·** On a phone, start a new game with the guide | You know at once where you are, who needs help and how to walk to them. No name or button is in your way |
| **P17-05 (build 9.14.0 or later) ·** Walk to the gate before you talk to anyone | You understand why you cannot leave, and what the two other ways out do |
| **P17-05 (build 9.14.0 or later) ·** Start in each of the six kingdoms | Each village looks like its land. The people look right |
| **P17-06 (build 9.15.0 or later) ·** A new game, *Show me how to play*, up to the letter; any kingdom, then a second one | Could you say who is missing, where to go and who rules here? Which line did you skip? Did you ever look for a button? |
| **P17-06 (build 9.15.0 or later) ·** The first ride, on a phone | The three places are worth the stop, and not in your way |
| **P17-06 (build 9.15.0 or later) ·** The driver's scene, on a phone | The small picture is clear, and you knew the gift was yours to wear |
| **P17-07 (build 9.16.0 or later) ·** A few fights of 3 to 10 a side, on a PC and on a phone | Does it feel like a fight, or like waiting? Do you see a blow coming in time to block? Are too many of your own turned aside? |
| **P17-07 (build 9.16.0 or later) ·** Fight alone, then with archers only, then with riders | Nothing drags, and nobody runs about without end |
| **P17-07 (build 9.16.1 or later) ·** A small fight with archers on a hill, on a PC or a phone | Worth taking the rise, and not a sure win |
| **FIX-CI ·** The first push after this merge | All ten jobs before `deploy` end green, each browser job well under 15 minutes. |
| **P17-08 (build 9.17.0 or later) ·** The drill and the first fight, on a PC and on a phone | Did each lesson wait for you? Did anything cover the fight? Too long, too short? Then lose it once on purpose. |
| **P17-08 (build 9.17.0 or later) ·** The six yards: start in each kingdom once, up to the first fight | Does each place look like its name? |
| **P17-13 (build 9.19.0 or later) ·** On a phone: open a town's *Recruit soldiers*, tap *More* on one, hire someone | Can you tell who to hire? Is *Hire* seen without scrolling? |
| **P17-13 (build 9.19.0 or later) ·** On a phone: finish the first letter, go to Eastwatch, then walk its streets | Is Oswin the first person you see, on the page and in the streets? |
| **P17-09 (build 9.20.0 or later) ·** Phone: a new game with the guide, rescue the driver, ride to the town | Do the cards on the road help, or stop you too often? |
| **P17-09 (build 9.20.0 or later) ·** Phone: give the letter | Can you say, in your own words, what the charter is and why two crowns want it? |
| **P17-09 (build 9.20.0 or later) ·** Phone: do the list, once with *Show me* and once without | Is every button found? Is anything you wanted to do in the way? |
| **P17-09 (build 9.20.0 or later) ·** Leave the town with the list unfinished | Does it feel allowed? Do you find the list again in the Journal? |
| **P17-10 (build 9.21.0 or later) ·** Phone: with the guide on, take the job the board points at, and fight it yourself | Did you win? Did the card before the fight help you choose? |
| **P17-10 (build 9.21.0 or later) ·** Phone: in that fight, follow the overview card | Do you see where your men went, and would you do it again without being asked? |
| **P17-10 (build 9.21.0 or later) ·** Phone: a week with the guide on | Are the cards for wounds, wages and food short enough, and one at a time? |
| **P17-10 (build 9.21.0 or later) ·** Journal, *What you could become* | Do you know what to do next to become a vassal? |
| **P17-10 (build 9.21.0 or later) ·** Choose a road, then ride there | Is the mark easy to find? Does it feel like a choice, not an order? |
| **P17-11 (build 9.22.0 or later) ·** Phone: a new game with *Skip the opening*, one evening | Does each hint come when you need it? Are there too many in the first ten minutes? |
| **P17-11 (build 9.22.0 or later) ·** Phone: Settings, Guide and hints on Few, then Off | Is it as quiet as you expect? |
| **P17-11 (build 9.22.0 or later) ·** Phone: Journal, *First steps*, then each *Show me* | Does it take you to the right place? |
| **P17-11 (build 9.22.0 or later) ·** Phone: a large town, Practice, *Learn to fight, step by step* | Is it easy to find, and worth doing again? |
| **P17-15 (build 9.23.0 or later) ·** PC: a fight with keyboard and mouse | Is the key strip out of the way, and does it help? Is the field clear? |
| **P17-15 (build 9.23.0 or later) ·** PC: open every screen with 1 to 5 | Do you ever look for the old Party button? |
| **P17-15 (build 9.23.0 or later) ·** Phone: walk a town's streets, then press Town at the top | Is it clear how to get back to the menu and the bar? |
| **P17-15 (build 9.23.0 or later) ·** Phone: change your gear | Is Hero, then Character & gear, easy to find? |
| **P17-15 (build 9.23.0 or later) ·** A tablet or laptop with a touch screen, if you have one: change between touch and mouse in a fight | Do the controls follow at once, with nothing stuck? |
| **P17-14 (build 9.24.0 or later) ·** Your phone: the main menu, a town, a soldier's card, the map and a battle, at Normal and Larger text | Every word is easy to read, nothing is cut off, and no text jumps as the game opens |
| **P17-12 (build 9.18.0 or later) ·** On a phone: wait seven days with little food; tap a strong band on the map, then meet it | Do you see the warning before you press Wait? Do the words match how the fight feels? |
| **P17-01 (build 9.17.2 or later) ·** The opening's people in a few kingdoms, on the green and in the talk | Do their faces fit their names, age and work? |
| **FIX-WALK (build 9.17.1 or later) ·** On a phone, walk Vessara and Merrow by tapping people | You always arrive, and the way taken looks natural |
| **P17-08 (build 9.17.0 or later) ·** The parry, on a PC and on a phone | Can you do it on purpose? Do you see when to press? Is the opening worth it, without making fights easy? |
| **P17-16 (M11) ·** The whole first hour: you on a PC and on a phone, then five newcomers, watched | *How to play P17-16*, below. |
| **P17-18 (build 9.25.0 or later) ·** One prepared siege, fought, on a PC and on a phone. Besiege a fort for three days, then Storm the walls. Leave the orders alone at first; try Follow and Charge in a second one | Did the soldiers do what you ordered? Is the wait for the ram too long (about a minute)? Did you know why you won or lost? |
| **P17-18 (build 9.25.0 or later) ·** Defend a fort of yours once | Does the garrison stay on its wall? Do you live long enough to matter? |
| `node --test tests/slow/battle-parity.test.js` (26 to 45 min; ask first) | Passes. The siege attack is a real check again, no longer `todo`. Veterans at a battle size of 40 are a new `todo` |
| `node --test tests/slow/gate-d-campaigns.test.js` (about 41 min; ask first) | Every campaign ends: the bot reads the new odds |
| **P17-19 (build 9.26.0 or later) ·** Look at the odds before ten fights of different sizes, and fight them | Do the words (safe, likely, even, risky) match what happens? |
| **P17-31 (build 9.27.0 or later) ·** On your phone: the creator, your hero, a town's people, your company and the Realm screen | Do the faces look as they did? Any broken edge or missing piece? Any face that comes late? |
| **P17-32 (build 9.28.0 or later) · After the next push whose checks pass:** open the live site once on your phone, wait until Settings (at the bottom) says *Ready to play without a connection*, then turn on flight mode and open the game again | Does it open, fight and save? Is `AGENTS.md` gone from the site's address? |
| **P17-32 (build 9.28.0 or later) · After the push after that:** open the game | Is *A new version is ready* on the main menu? After pressing it, is the version in Settings the new one, and the save still there? |
| **P17-29 (build 9.29.0 or later) · The owner reads all three endings**, on the phone, in your own finished story or a new one | Do the words and pictures suit what you did? Is anything too long to read on the phone? |
| **P17-29 (build 9.29.0 or later) · `node --test tests/slow/gate-d-campaigns.test.js`** (long: only with the owner's yes) | Every campaign still reaches an ending, and the world goes on after it |
| **P17-24 (build 9.30.0 or later) · On your phone and PC:** a fight with *Block with a press*, *Draw a bow with a press* and *Slower* on | Is it easier? Does the gold edge on BLOCK show well enough that the guard is up? |
| **P17-24 (build 9.30.0 or later) · The small map and a big fight in both colour sets**, best by someone who mixes up red and green | Can friend and foe be told apart at a glance? |
| **P17-26 (build 9.31.0 or later) · The map at a few zooms, a village close up, Hrothgard's street, a battle with Orders open, an archery contest**, on your phone and PC | Do the forests and villages look right? Is any message or name still over something? |
| **P17-22 (build 9.32.0 or later)** · On your PC, at your usual window size: Hero, Company (with 20 or more soldiers), and a town (hire, food, market, contracts); try the arrow keys and Escape; try *Larger* text | Nothing cut off or lost; the comparison is easy to read; you find what you look for on the left of a town |
| **P17-22 (build 9.32.0 or later)** · On your phone: the same three screens | They look as before |
| **P17-23 (build 9.33.0 or later) · On your phone, held sideways:** the map, a small and a big battle, a town's streets, and the Soldiers, Hero and Market pages; once with *Larger* text | Does it fill the screen, clear of the notch? Are the battle buttons easy to reach? Do the menu bars fold and return when you expect? Is the picture still sharp enough, and as smooth as before? |
| **P17-28 (build 9.34.0 or later) · The Realms, on the computer and on your phone:** World, People and Diplomacy, at the start and late in a war; follow each line of *What needs you* | Can you tell at a glance who is at war and what needs you? Are the lands and symbols easy to tell apart? Does each button take you where you expect? Is anything you used before hard to find? |
| **P17-17 (build 9.35.0 or later)** · Begin a new game in each of the six kingdoms, as far as the letter (about 5 minutes each) | The first picture, the words, the choice, and the yard: does each feel like its own place? In Hrothmark, Vessaro and Saltreach, is it clear that the snow, water and pans slow you? |
| **P17-17 (build 9.35.0 or later)** · The same on the phone, one kingdom at least | The picture and every answer fit on the screen |
| **P17-17 (build 9.35.0 or later)** · `node --test tests/slow/gate-d-campaigns.test.js` (41 minutes; needs the owner's yes) | The campaigns still pass: the opening's words and flag changed, the `plain` start did not |
| **P17-37 (build 9.36.0 or later)** · Phone and PC: a new game with the guide, then the drill | Does a tap take you where you meant? On a PC, is it clear that a click now strikes? |
| **P17-38 (build 9.36.0 or later)** · A real iPhone and a real Android phone: hold buttons, labels and BLOCK in a fight | No blue handles, no *Copy* bubble. The hero's name can still be typed and selected |
| **P17-39 (build 9.36.0 or later)** · **A real iPhone:** creator and hero's page, *Custom* hair colour, several touches | The picker stays open until you close it, and the colour is kept. If it still closes: P17-39 step 5 |
| **P17-40 (build 9.37.0 or later)** · The mixed sheet of 24 women and 24 men, at 120 and 48 px: the owner, then testers, say who is who | 9 in 10 right |
| **P17-40 (build 9.37.0 or later)** · The creator and the hero's page on a real phone, as a woman: each face shape, the four new hairstyles, the small things | She looks like a woman at every size; nothing sits wrong on her head |
| **P17-41 (build 9.38.0 or later)** · The creator on a real phone: pick the man, change his hair, pick the woman, go back | The pictures are easy to press; the first look comes back; every row fits |
| P17-21 · A battle, a town and the map with headphones and on a phone | Only ears can accept this. |
| P17-T (M12) · A PC and a phone, a new game and an old campaign | The review's issues, closed one by one. |
| P17-06, P17-07, P17-29 · Long runs: `gate-d-campaigns` (about 41 min), `battle-parity` (26 to 45 min) | Asked for by each task when it is ready; the results go into PHASE-17-VALIDATION. |

### How to play P17-16 (milestone M11, the first hour)

For later, when the owner chooses. **Nothing is changed because of this play in this phase** (owner, 2026-12-30, D-P17n): write down what happens, for a later plan. Until it is done, the first hour is not accepted. Write the results in the table *M11 · People in the first hour* of [PHASE-17-VALIDATION.md](PHASE-17-VALIDATION.md).

**Before each play**
1. Use the newest version of the game, and note it. Once you play, it stands beside the game's name, at the top left.
2. Use a browser that has never opened the game, or a private window. Old saves and hints already seen spoil a first hour. A private window forgets the game when it is closed.
3. On a phone, hold it sideways and turn the sound on.

**Part 1 · You, about an hour on a PC and an hour on a phone**
1. PC: *New game*, *Show me how to play*, the recommended captain. Play to the end of the first week's list, when you have marked a road.
2. Phone: the same with *Make my own*, in another kingdom.
3. Then two short starts, on either: *Just the story*, up to the town; and *Skip the opening*, up to your first job.
4. Once more with the guide, and skip the opening half way. Does what follows make sense?

Ask yourself:
- When the map opened, did you know where to go?
- At the mill: who is missing, and who rules here?
- Did the first fight last long enough, and did you block on purpose? (By script: 11 to 26 seconds, and only 15 of 24 blocked.)
- On the phone, did the first tap on *Continue* after the victory work?
- Did you lose a fight in the first week? Did it feel fair?
- Did a job turn out much harder than the board said? (By script: at times in Valedorn, when other bands stand near.)
- Did a card ever cover what you wanted to press?
- Where did you say "wait, what?"

Then give your word on M11: accepted, or not yet, and why.

**Part 2 · Five people who have never seen the game, 45 minutes each, watched**

Never use the same person twice. Use at least one phone and one PC. Say only this: "Play as you like, and think out loud." **Do not help**, even if they are stuck; write it down instead. If they ask you something, say "What would you try?" Ask before you record anyone.

| Watch for | Goal | Write down |
|---|---|---|
| Presses *Begin*, or *Start with a recommended captain* | Under 5 minutes | The time |
| Knows where to go when the map opens | Under 30 seconds | The time, and what they tapped first |
| At the mill, ask: "Who is missing? Who rules here?" | Both right | Their words |
| Strikes, blocks and gives an order on purpose | By the end of the first fight | Which of the three |
| Takes a first job | Within the first half hour | The time |
| "Wait, what?" | None | Every time, and where |
| Wants to stop | Not before the end | When, and why |

At the end, ask:
1. What were you trying to do when you stopped?
2. Tell me about one soldier, by name.
3. Which fight do you remember, and why?
4. When did you feel cheated?
5. What did you never understand?

**Afterwards:** one row for each person in the table, as "newcomer 1" to "newcomer 5". No names in the repository. Mark whatever two or more of them stumbled on.

**Planned Phase 16 owner checks (not implemented; candidate build to be recorded by the integrator).** These are future routes, not measured results; keep existing manual-play deferral. The P16-00 run is the one exception the owner asked for: it comes right after P16-00 merges, since its report sets the order of the rest. The others need not run before P16-T. P16-05 may require an earlier real-device comparison before enabling a disputed tile backend.

| Run | What to look for |
|---|---|
| **P16-00b (build 9.2.5 or later) · Both phones, Debug → Performance → Quick test**, then Copy results into chat. The published site shows Debug after opening it once with `?dev` at the end of the address. | The second line says Steady, no scene says INTERRUPTED, and the screen stays on. It has the two scenes to repeat on the entry-level phone (Battle 40 Small, Siege 60). |
| **P16-06 (build 9.4.0 or later) · Both phones, Debug → Performance → Quick test** (the same run as P16-00b's) | `map-2.4`, `map-7`, `map-travel-80` and the first open against 9.2.3's report. |
| P16-06 · Both phones, a new game, then leave the first town | The map opens without a long wait; the title and new-game screens stay smooth. |
| P16-06/T · Real phone, Places → Weathered: first map open after a reload, pan and zoom fit → 7×, travel; Debug → Performance map scenes with the map switches on and off | Faster first open, fewer stalls when panning to new ground; the same land, towns, labels, fog and ships. |
| **P16-02 (build 9.5.0 or later) · Both phones, Debug → Performance → Quick test** (the same run as P16-00b's) | The three battles of 40 and the town walk against 9.2.3's report, the mounted battle in particular. |
| P16-02 · Both phones, a battle on the Small field and a walk in Stonebridge | Faces blink and talk, heads sit on their necks, nothing is cut off or soft. |
| **P16-04 (build 9.6.0 or later) · Both phones, Debug → Performance → Quick test** (the same run as P16-00b's) | Battle 200 and Siege 60: the simulation's ms a frame against 9.2.3's report. |
| **P16-01 (build 9.7.0 or later) · Phone A (the Zenfone), Debug → Performance → Full test**, then copy the report | The `shared` pool lets nothing go (136 before); the peak in the cache column; the panning and crowded maps no slower. |
| **Phone B (the Motorola), Debug → Performance → "Battle 40 mixed, Small field", twice**, the phone cool and battery saver off | Whether the 50 fps of 2026-12-25 was the phone slowing itself. Send both reports. |
| **P16-07 (build 9.8.0 or later) · Both phones: pinch the map in and out, use + and −, then rest** | No stall; soft only while zooming and just after; no gaps or jumping towns. |
| **P16-07 · Both phones, Debug → Performance → Full test**, then copy the report | `map-zoom` and `map-zoom-cold`: no frame over 50 ms. The Motorola's map panning scenes: at most 5% of frames late. |
| **P16-08 (build 9.9.0 or later) · Both phones: open the game with and without a save** | Only the name and "Loading" first, then one menu; every button easy to press; nothing cut off. |
| P16-08 · Both phones: Settings → Main menu, then Continue | The same game, day and place. |
| **P16-09 (build 9.10.0 or later) · Both phones: Continue a game with a company, then open Company, Hero, Journal and the map** | Under 3 s on the Zenfone and 5 s on the Motorola; no simple face first; the map opens at once. |
| **P16-09 · Both phones: Logs, the line "Loading done"** | Its `ms`, `mapMs`, `faces` and `facesLeft`: they set the time limit. |
| **P16-T (build 9.10.0 or later) · Both phones, cool and charged: Debug → Performance → Full test, then Copy results** | Zenfone: 60 fps in every scene. Motorola: no frame over 100 ms after the first map open; the Small field with 40 fighters, which ran at 50 fps at 9.7.0. |
| P16-T · The Motorola: "Battle 40 mixed, Small field" alone, twice | If both runs are near 90 fps, the 9.7.0 result was the phone slowing itself. |
| **FIX-RIDER-BOX (build 9.10.2 or later) · Both phones: a battle with riders and spearmen, to its end** | Whole lances and spears, whole heads on the fallen; nothing slower than before. |
| P16-T · Real phone, Debug → Battle benchmark, same Painted/Weathered, sharpness and size before/after; mixed and mounted at 40 and 200, Small and siege at 60 (short separate runs) | FPS and frame pacing, first encounter stalls and repeated fights; no different head/face/blink/gear, movement, swings or unit counts. Record phone/browser/settings and frame data. |
| P16-05/T · Generated open, forest, river, village/fort, Small, moving camera and zoom; compare current direct ground and candidate Debug mode at identical settings (about 10–15 min per group) | No missing marks, seams, blur, changed water, bushes or occlusion. Is the candidate visibly/actually smoother on the real GPU? Keep equal-quality direct fallback if not. |
| P16-03/T (build 9.3.0 or later) · Debug map stress and a real campaign with holdings, own patrols/armies; idle, travel, pan/zoom fit, 2.4, 4.2, 7, day/night | No different fog, hidden/remembered parties, detection distances or contact; record observed FPS/pacing. |
| P16-01/T · Repeat map → battle → town → map, change art/zoom/rotation and return; short sessions, same settings | No recurrent baking stalls, cache growth or blurry/missing art; record estimated cache bytes/evictions in Debug and real-device behavior separately. |

**For 9.2.0 (UX-DOCK; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| UX-DOCK · On a real phone held sideways, Settings → Larger text: arrive in Stonebridge, a village and a fort (about 10 min) | The landing fits without scrolling: the illustration and name, Walk the streets, four contacts, Leave town and what to do next, all above the dock. More in town and each page are easy to find and Back returns. |
| UX-DOCK · New game with the guide on, then a battle (about 10 min) | The guide's card and its pulse point at the right button on the new landing; Leave is refused until the company is three. In a battle, Pause shows the dock; Company, Hero and Journal open, and Battle returns to the same paused moment. Does losing the field controls while paused feel right? |
| UX-DOCK · Company → View soldiers with a large company (about 5 min) | Your captain's portrait, troops, food and purse; the roster's portraits and each soldier's profile; large companies grouped as before. |

**For 9.1.0 (MAP-LAB; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| MAP-LAB · On a real phone, Places → Weathered: open the map, pan and travel across the realm, and zoom in to 4.2× and 7× (about 10 min) | Is it smooth enough? Headless phone 4×: 19 fps at every zoom (24 before), about 1.3 s the first time the map opens. Your hero reads at travel zoom, on the horse you have equipped, and stands clear of towns at the closest zoom. Taps on places, parties and your company still land. |

**For 9.0.0 (P15-T; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| P15-T · A forest-edge fight (desktop, then phone) | The forest is on one side, the line says "At the edge of …", both armies form up and fight through the trees without sticking. |
| P15-T · A river fight: a band met across a river, and one along it | The river runs between you (or beside you); the ford or bridge is where you can cross fast; nobody stands stuck in the water. |
| P15-T · A fight below a fort (Greywall) | The walls stand at the edge on the fort's side, "Below the walls of Greywall.", never in the way of forming up. |
| P15-T · A fight beside a village (Oakford) | Houses, fences and a well at the edge on the village's side, in its kingdom's look. |
| P15-T · Open fields, fight until a rare find shows (a statue, a cart, a lone tree…) | Finds are rare (about one open field in six), fit the land, and are named in the line. |
| P15-T · A siege twice at the same fort | The siege field is the same both times. |
| P15-T · The same spot fought twice on different days | The two fields differ: you never fight on the same spot twice. |
| P15-T · Settings → Battlefield → Small, then a few fights from the land | The one-screen field still shows the land (forest side, river) and fights end. A lone hero on Small does worse than on large fields, as before Phase 15. On the phone Small was the slowest field before (14 fps headless) and is about a frame in ten slower from the land: is it smooth enough? |
| P15-T · Places → Weathered, then Original, on the same kinds of field | Weathered draws the towns' look; Original the classic kit. The rules and the line are the same. |
| P15-T · All of the above on the phone | It reads and stays smooth; the forest field on phone was the slowest (28 fps on the headless phone at 40, against 39 for the open field before Phase 15). |

**For 8.17.0 (P15-05; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| P15-05 · Meet a few bands in different land (a river, a forest, near a town, open grass) and read the encounter, Prepare and the report (about 10 min) | The line says where you are, plainly and correctly, and reads well on the phone. |

**For 8.16.0 (P15-04; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| P15-04 · On your phone, fight on a few fields from the land (open country, a forest's edge, a river, a village) in Places → Weathered, then the same in Original; then Debug → Tuning → Battlefields → "Bake the weathered ground into tiles" on, and once more (about 15 min) | Weathered looks like the towns and reads on the phone; it stays smooth (the headless phone profile was about 20% slower than Original: is your phone?); with the bake on, is it smoother or worse? Original is the classic look. |

**For 8.15.0 (P15-03; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| P15-03 · Fight beside a fort (Greywall), a town (Stonebridge) and a village (Oakford), over Stonebridge's bridge, and a few times on open country (about 15 min; Debug → Battlefields helps) | The settlement stands at the edge on the side it lies on the map, in its kingdom's look, and never in the way of forming up. The bridge's parapets read as a bridge. The rare finds are rare and fit the field. |

**For 8.14.0 (P15-02; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| P15-02 · Play a few fights on the map in different land: a forest's edge, inside a forest, across and beside a river (the Vess ford), the hills, a marsh, the coast; once with "Battlefield: Small" (about 20 min) | The field matches the land around you on the map, turned to face the foe. Nobody starts in the water or in the trees. The river slows wading, its ford or bridge does not. It feels like the same game as before. |

**For 8.12.0 (UX-PIXEL; the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Play through a town, an encounter, a conversation and a battle on desktop and on a landscape phone | the Pixel Keep Fine menus read well at every text size; the town screen's priority is the right one; Walk the streets brings you back where you stood; Attack or Leave leads in an encounter as it should; replies and services are easy to tell apart. |

**For 8.11.0 (P14-FIXES; part of M9, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Talk to several townspeople, companions and lords, then fight a battle with your company, with the painted figures; then open Debug → Inspect characters and Debug → Menu portraits | hair, beards and hats sit well on every face and in every facing; locks show under open helmets; each person's figure and portrait share eyes, dyes and beard colour; your soldiers in battle wear their Party faces; the inspector changes nothing once closed; the code-drawn portraits are worth keeping or not. |

**For 8.10.0 (P13-14; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Buy goods in one market and sell them in another, with a companion along, then ride for some days without a fight | the word on a sale shows in the market and is easy to read; the new lines sound like the people who say them; they come often enough and not too often; the Journal's chronicle tells what happened, with a few remarks among it. |

**For 8.9.0 (P13-V; M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Play a long campaign with two or more companions, on desktop and partly on the phone | the voices feel like people and not a feed; they speak often enough and not too often; nothing grows stale; the chronicle still tells the company's story beside the remarks; a trading life is not too quiet. The lists for 8.1.0 to 8.8.0 and 8.10.0 can be done in the same play. |

**For 8.8.0 (P13-13; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Enter two or three tournaments with a companion along, until you meet your rival | the rival's words before and after suit how things stand between you, the lord in the stands sounds like themself, and the result screen reads well on the phone. |

**For 8.7.0 (P13-12; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Play two or three of the adventures, each in another kingdom, beginning with the innkeeper in the capital's streets | the innkeeper's word is enough to find it, the Journal always says where to go, the two small fights are fair for a young company, and the stories are worth the ride. |

**For 8.6.0 (P13-11; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Visit towns of three or four lands, talk to their people, and read the Journal's Lore page | each land feels like its own place, the greetings and the news's turns of phrase don't grow stale, and the page reads well on the phone. |

**For 8.5.0 (P13-10; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Talk to five or six lords of different realms on the Lords tab, and meet some on the road | You can tell the manners apart, the lines fit what was asked, and they don't grow stale too fast; win one over and cross another, and notice they say so. |

**For 8.4.0 (P13-09; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Keep each companion a few weeks, talk to them from the Party screen, and play all four requests | The conversations come at a good pace and sound like them, and you notice there is something new to hear. The requests (the Broken Tower, Vessara, Castra Nova then Tessaro, the Ashgate road then Eastwatch) are each worth the ride, and their endings feel right. |

**For 8.3.0 (P13-08; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Play a few hours with two or more companions | their lines sound like them, none undercuts a loss, about one a battle feels right (not too chatty, not too quiet); visit Hrothgard, Vessara or Tessaro with the companion from there, and an old-empire town with Mara. |

**For 8.2.0 (P13-07; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| Play a while with Sigrun, Iacopo or Livia in the company | after raiders are beaten, a payday or a battle, one of them or a soldier says a line now and then (never two from one person in a day), and the Journal's chronicle keeps it. |

**For 8.1.0 (P13-06; part of M10, the owner's checks at the end):**

| Run | What to look for |
|---|---|
| A new game, the way to the hideout, taken slowly (wait a few days near it) | no band stops you, food doesn't fall, no wage is paid; after the handoff food is eaten and the first wage comes a week later. |

**For 8.0.0 (P14-T, milestone M9: the owner's art gate; deferred to the owner's checks at the end, 2026-12-18):**

| Run | What to look for |
|---|---|
| P14 M9: the whole game on desktop, Figures Painted and Places Weathered (the defaults) | A new game through the opening, every town, a battle, a siege, the map, Party, the Realm, conversations, the Journal. Does it read as one painted world? Anything still in the old look? |
| P14 M9: the same on the owner's phone, outdoors | Text and faces readable; no visible stall entering a town, opening Party or a first conversation; a mounted fight of about 40 feels smooth (it measured 19–22% slower painted on the throttled profile) |
| P14 M9: Settings → Art, both switches, on the phone | Each switch changes only its own part (figures, places); nothing breaks when switched mid-game |
| P14 M9: the same hero everywhere | Street, battle, Party, Appearance, a conversation: one face, hair and beard. A soldier in battle may look unlike their Party portrait (battle draws by troop): acceptable? |
| P14 M9: modular faces (`/tools/modular-faces.html`) | Should they become the default for soldiers and townsfolk, or stay opt-in? |
| P14 M9: the 7.6.1–7.18.0 lists below | Each of the Phase 14 looks below, in one sitting |
| **After the owner accepts M9** (a task, not a check) | Remove Original and the Settings → Art switch, rewrite `docs/ART-STYLE.md` for the painted look, update the Art gallery: one commit, then the Phase 14 lists move to Done |

**For 7.18.0 (P14-10; the owner may look at any time, M9 at P14-T is the gate):**

| Run | Look for |
|---|---|
| The owner opens Party with a large company, the Realm screen and a conversation on a phone (Figures Painted) | The faces fill in quickly as you scroll; the lords' circlets and veils read; nobody looks alike in one list. |

**For 7.17.0 (P14-09; the owner may look at any time, M9 at P14-T is the gate):**

| Run | Look for |
|---|---|
| The owner opens `/tools/modular-faces.html` (desktop and phone) | Do the four heads, their parts, the eight shapes and the veil and braid read as one face each? Should modular faces become the default (P14-10 or M9)? |

**For 7.16.0 (P14-12; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| The menus and the battle controls on a real phone, outdoors, both Places settings | Text and buttons read as easily as Original's; the chosen order and the open tab are plain to see; no visible delay at start-up, and the textures' late arrival is not noticed. |

**For 7.15.0 (P14-11; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| The map on a real phone at every zoom, both Places settings | Roads, rivers, the gold ring and the edge arrow read outdoors; no visible stall at the first zoom to each step (the land's bake measured up to 252 ms on a throttled profile). |

**For 7.14.0 (P14-05; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| Every town on a real phone, both Places settings | Each town's materials read as its own; entering a town has no visible stall (the cold bake measured up to 187 ms in Merrow on a throttled profile). |

**For 7.13.0 (P14-04; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| Stonebridge on a real phone, both Places settings | The wear reads at arm's length; entering the town has no visible stall (the cold bake measured 173 ms on a throttled profile). |

**For 7.12.0 (P14-08; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| On the owner's phone, at Normal and Larger text: a new character's look, then Party → Appearance | Every row reachable and tappable; the portrait and figure follow each choice; Randomise looks varied and believable |

**For 7.11.0 (P14-06 and P14-07; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| On the owner's phone, Figures Painted: Party, Appearance (Show my gear on and off), talk to Elder Maren, the Journal; then the street | The same hero in each (face, hair, beard); the first open shows the bust, then the painted face within a second or two, the second at once; the portrait across from the speaker does not crowd their name at the larger text sizes |

**For 7.9.0 (P14-03; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| A battle of 40 and one of 200 on the owner's phone, Figures Painted then Original (Debug → Battle benchmark) | The painted soldiers read at phone size; frame time within about 10% of Original (headless phone 4×: up to 13% at size 40) |

**For 7.8.0 (P14-02; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| Walk Stonebridge and one other town on the owner's phone, Figures Painted then Original (Settings → Art) | The painted people read at phone size (faces, hair, hats); no stutter against Original (the slowed-phone bench draws about 30% slower painted, `docs/PHASE-14-VALIDATION.md`) |

**For 7.6.1 (P14-00; the owner may look at any time, M9 at P14-T is the gate):**

| Run | What to look for |
|---|---|
| P14: the lab's visual acceptance checks (`tools/stonebridge-art/GRAPHICS-HANDOFF.md`, "Acceptance checks") on a real phone and a desktop browser | Consistent features, clean masks, legible skin and hair swatches, responsive controls and menu paint |
| P14: the battle and campaign suites once V02 is in the game (P14-03, P14-T) | Render-only: identical results with either art setting, stable caches, the right equipment |
| P14: the baselines on the owner's phone (Debug → Battle benchmark) | The real measure behind the `phone4x` numbers in `docs/PHASE-14-VALIDATION.md` |

**For 7.6.0 (P13-T, milestone M8: the owner's new-player play; deferred per the 2026-12-01 direction unless the owner resumes it):**

| Run | What to look for |
|---|---|
| P13-T M8: a new game on desktop, as a new player | Any origin and kingdom; Settings → Show hints again first. Is it clear who to talk to and what to tap at each step? Does being kept in the village feel fair, not stuck? Try a wrong road: is the turn-back clear? The first fight: are the prompts readable and timely; is two robbers right (not too easy, not a likely loss)? Lose it once on purpose: is the set-back clear? Hob's letter: is it clear where to go next? |
| P13-T M8: the same on a landscape phone | The cards and the pulse on the giver, the volunteers and the mill; the stick and ATTACK in the first fight; the text at your text size. |
| P13-T M8: a second new game on the same device | Skip the opening is offered; skipping starts after the rescue with the letter, three men and your origin's edge. |

**For 7.0.0 (owner play, deferred; the owner, 2026-12-13: merged as if played):**

| Run | What to look for |
|---|---|
| P12 M7: a fighter's first week | On phone and desktop. Contracts a lone hero can win; Simulate's odds about as fights go; does it now get easy by day 180 (the bots win 573 of 580 fights)? |
| P12 M7: a merchant who never fights | Trade market to market with a small guard. Does it pay, and can a run of bad luck leave you stuck with too little for a load? |
| P12 M7: a landed noble who delegates | Swear, take a fief, hand it to your people. Do the defaults run it, and do the alerts name only real problems? |
| P12 M7: a ruler | Found or take a realm and rule it a while. Is it clear and worth doing? |
| P12 M7: the whole game | Feel and pace across careers, the opening for a lone fighter, and the M0–M6 lists above. Is 7.0.0 a release you are happy with? |

**For 7.0.0 (open from the night run and the re-measure, for later tasks):** `battle-parity`'s siege assault (0 against 18); `battle-extras`' knoll; seed 1's runaway realm in the 30-year run; the merchant bot's broke seed (a bot weak spot); the careful pilot's first week (a defeat in half its starts); the stale texts in `prototype-f` and `gear.spec`; the `surgeon` phone layout; `archery`'s out-of-arrows message.

**For 6.0.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| H-13: a storming and a defence | No horses on the walls, said before the battle; a pike slung on a ladder; sieges that feel fair. |
| H-14: a tournament of each kind | The board says the rules before the fee; the archery contest is fair to play at 812×375; own arms feels like your build; the mounted lists ride. |
| H-16: build toward a specialist weapon | Requirement messages make sense; find a master, pay to retrain, fail and retry a lesson, and see the permanent unlock. |
| H-17: ordinary contracts and tournaments | Are they more fun than in 5.0.0? Say what feels unfair, unclear or better. |
| Command and fighting together | Hold a line with archers screened and send cavalry after the first volley; then fight personally while the line holds. Does personal fighting make the plan feel usefully different rather than needlessly worse? |
| Recovery after losses | Lose a few ordinary contracts, rebuild the company, and judge whether the warnings, food, wages and recovery feel fair. |
| Long-world observation | Watch the Realm screen over a longer sandbox. If one realm takes most holdings, note the day, realm and whether it feels like a problem. The automated 30-year runs still snowball; Phase 12 owns the retune. |
| P12 M0: desktop and phone baseline | On 6.0.0, play a contract battle, lair, big battle, siege, tournament and a week of travel. Note combat and travel pace, sight, night, map scale, clock, progression, command versus personal fighting, recovery after losses, and anything missed. This is deferred; the P12-00 measurements are not a substitute. |

**For 6.21.0 (night run; asks the owner first):**

- Prototype G in full: `node scripts/prototype-g.js 60 6` (stopped after 14 minutes with nothing printed on the branch). Look for forced screens a 10 days no higher than on 6.20.0, and for the landed style's warnings once it holds land.

**For 6.24.0 to 6.27.0 (night run; asks the owner first):**

- `node --test tests/slow/battle-parity.test.js` alone (about 30 minutes). On 6.27.0 Simulate counts the fighters: expected to fail one row, the siege attack (0 against 18); the lone hero (65/54), close (100/82), outnumbered (5/11) and the big rows within their bands. Every fight ends.
- The long run (`scripts/long-run.js`): kingdom balance as on 6.26.0, since the world's own fights keep its odds.

**For 6.27.0 (owner play):**

| Run | What to look for |
|---|---|
| Phone and desktop | A new lone hero's first contracts: bands of two or three, quoted fairly, won about as often as quoted. |

**For 6.24.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12 M7: battles at the old tempo | Big battles and sieges feel winnable; small fights not too easy; Auto in an even fight with the hero held back (6.24.0 loses most). |

**For 6.23.0 (night run; asks the owner first):**

- `node scripts/progression.js 360 3` (about 45 minutes) on the new XP rules. Look at the days to levels 25 and 40 for each style, and whether any style goes 60 days without a level. A merchant style for the bot would show trade's pace; there is none yet.

**For 6.23.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12 M6: careers, watching where XP comes from | Read the battle report's XP line and the sheet. Does each career (fighting, trade, land, ruling) feel rewarded, and does any one source swamp the rest? |

**For 6.22.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12 M6: a tournament of each kind at a low and a mid level | Is each worth entering? Does the field feel fair at your level, and the prize worth the fee? |
| P12 M6: return to a saved game after a break | Does the Journal's "Where you stand" tell you in a minute where you are and what is pending? |

**For 6.21.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12 M6: a session as a courtier | Read the Ask card's forecasts and the paths to influence; rise without conquest. Are the reasons clear and the paths honest? |
| P12 M6: a fief held while adventuring | Leave a fief on the defaults for some weeks. Does it pay its way, and do the alerts name only real problems? |

**For 6.16.0 (night run; asks the owner first):**

- The 30-year `long-run.js` on seeds 1–3 side by side (about 80 min; the night run): whether any realm passes half the land on the slower world with wars back at 19–41% of days. If one does, P12-16's levers (the overstretch's start and its gather factor, `js/sieges.js`) are the next try; if none does, `docs/PENDING-CHECKS.md`'s inherited item moves to Done.
- `long-run.test.js` (10 years, about 40 min alone on this machine).

**For 6.15.0 (owner play, deferred):**

- The owner's M5 play (with P12-14): manual archery on foot (still and walking) and from the saddle, assisted and manual; whether the area reads at every zoom on the phone, and Q-14 (the clip region or a stated probability region).

**For 6.14.0 (owner play, deferred):**

- `battle-parity` and `battle-extras` (the slow parity and extras suites) on the new tempo: asked for at P12-14, not run. Look for which scenarios leave B-01's band beyond those above.
- The owner's M5 view (with P12-15): whether battles feel long enough, the line plan's weakness, siege defence.

**For 6.13.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-13: slow `battle-parity` (ask first) | Expected to fail where outnumbered until P12-14 re-anchors the odds; run it after P12-14 instead. |
| P12-13: owner M5 play (with P12-14 and P12-15) | 10 v 10 and 25 v 25 fought by hand: are misses explained (the mark, the words)? Does a single blow feel right, and a greatsword's second? Q-10: which weapons should catch a third? |

**For 6.12.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-12: owner M4 (with P12-10 and P12-11) | Several new characters from different kingdoms and origins: do you see danger coming and usually get away? Can you still be punished for riding at a band you can't beat? Is a defeat a setback, not the end? Hrothmark and Valedorn are the casual pilot's hardest starts. |

**For 6.11.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-11: `node --test tests/slow/gate-d-campaigns.test.js` (about 41 minutes; asked) | The story's journeys still finish in time at the slower speeds: every campaign passes. |
| P12-11: owner M4 view of movement | Travel alone, then with 50 soldiers; meet a band; watch a lord's army march. Does a lone rider feel quick and a big army slow? Do bands feel catchable but not outrunnable? Is the fast band (Highland Raiders, Q-4) the right one? Is the horse gone at about 50 right (Q-5)? |

**For 6.10.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-10: owner M4 view of sight | A day and a night of travel through forest and hills, with and without the scout. Do you see bands in time to choose? Do night and forests still matter? Does the ceiling (2.5 × base) ever feel like seeing too much? |

**For 6.9.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-09: owner M3 view of the new ranges (with P12-08) | Two new characters of different origins: the opening fight, the sheet's words (Party: What each attribute and skill does), the first upgrades. Is any rank-1 character weak, any rank-20 effect too strong? Do the armoury's requirements feel like goals (a Greatsword at Strength 6 and Two-Handed 6, a Knight's Sword at One-Handed 12)? Q-8: do Charisma's bargains feel worth a point? Q-9: is 63 places at Leadership 20 right? |

**For 6.8.0 (a night run and owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-08: `node scripts/progression.js 360 3` (about 45 minutes; the owner's night run) | Days to levels 10, 25, 40 and 60 for each bot style over a year, against the targets proposed for Q-6. Does any style stall (no level for 60 days)? |
| P12-08: owner M3 view of progression (with P12-09) | Create a character with five points placed and one kept; level a few times; spend on the sheet. Do the Q-6 targets feel right? Are the suggested placings (Q-7) sensible? |

**For 6.7.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-07: owner M3 view of your look | Create two characters with different looks; check the map, a town, a battle and the sheet; change the beard from Party: Appearance. On the phone: does the creator's look section fit and read well? Are custom colours ever too dark or too light to read (Q-12)? |

**For 6.6.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-06: owner M2 view of the times of day (Q-2) | Wait across a period boundary and through midnight; tap the panel on the phone for the exact hour. Do "Dawn" (from 04:00, while sight still counts it as night) and "Late evening" (all of it night for sight) read clearly? |

**For 6.5.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-05: owner M2 view of Relaxed (Q-1) | A new game: the map at Relaxed; follow a caravan for a while; cycle the ▶ button through Normal and Fast and back. Is 0.25 calm without being tedious? Debug → Tuning → Map → "Relaxed map speed" tries 0.33 or 0.5. |

**For 6.4.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-04: owner M1 view on a phone | The map at "fit", 1× and 2.4×: does the world feel larger? Tap a village, a band and your company at each. Are parties at "fit" big enough to spot? Labels readable at Larger text. Try Debug → Tuning → Map: "Minimum miniature size" off (everything shrinks with the land) and on, and "Constant-size miniatures" (the old icons), and keep the one that looks right. |

**For 6.3.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-03: owner play | Wait on the map and in Stonebridge through 13:00, 19:00, 23:00 and 06:00: the same daylight each time, the HUD time changing, and the night still felt only in shorter sight. |

**For 6.2.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-02: owner play at 200 | A big battle with an infantry-heavy company and a party arriving. The whole company forms up; Logs → "Battle begun" shows the deployment and the reserve; the field never holds more than 200. |

**For 6.1.0 (owner play, deferred):**

| Run | What to look for |
|---|---|
| P12-01: Debug Tuning at 812 × 375 | Open Debug → Tuning. Change Test value, confirm its default, range and help are readable, reset it with Reset all, then reload to confirm it is gone. |

**Earlier milestone play still useful at 6.0.0:**

| Run | What to look for |
|---|---|
| Owner M4 (H-09 to H-11) with Prepare and the report | Prepare shows only what the company knows; a minor battle starts in two taps; the report's summary fits one screen at 812×375; More on request. |
| Owner H-12 at M5 | Find a teacher through a rumour or the armoury, fail and retry a lesson, then confirm the permanent unlock. |
| The owner's phone play: a shield wall that holds and is flanked; a square against riders; M4 part 1 (Balanced's horse on the volley, Defensive's square, an enemy army in a wedge or a wall) | The flags readable at 812×375; Hold holds; the square stops horse |

**Still open** (each needs a measured retune, not a guess):

| Found | What | Where it goes |
|---|---|---|
| `landed` seed 3, `prototype-d`, `phase7-exit` seed 1 (night run, 2026-12-06) | r1 keeps 0 riding lords; the fort retaken for Hrothmark, not Aurelia; 7 hardship warnings. All fail the same on 6.1.0, alone; all passed on 5.18.0, so they came between 5.18.0 and 6.1.0 (not bisected) | Phase 12 world balance (P12-16), or bisect first |
| `battle-parity` | **close: fought 100% against Simulate 73%** (a gap of 27 against the band's 25). The auto-resolve doesn't read Phase 11's profiles yet: reading them moves every scenario's odds, so it needs the whole parity, not a cheap fix (P11-09 looked) | P11-20 |
| `phase7-exit` seed 2 | **The bot's company earns less** (565 crowns at day 100 against 1,079 on 5.5.0, no merchant hired) as it loses more battles than in 5.5.0 (20 against 14). **5.10.0 (P11-10):** seed 2 now falls into a spiral (15 won, 81 lost, 1 soldier at day 100): one 4-against-11 loss on day 3, then failed retreats from bands of 11 and 12, the gear lost with each, until the hero loses to three looters with nothing in hand. Not this task's alone: 5.9.0 spirals the same way on seed 4 (10 won, 45 lost), and over seeds 1, 3, 4 and 5 5.10.0 does better (111–8, 98–8, 105–1, 111–2 against 86–17, 93–5, 10–45, 94–15). The enemy's foot styles tip seed 2 (their openings off: 91–1). For P11-20: the bot (and a player) caught again and again with nothing; the failed retreat's odds | P11-20 (economy and the bots) |
| `phase7-exit` seed 1 (6.19.0, P12-19) | Passed on 6.18.0; fails on 6.19.0 (13 soldiers, 10 hardship warnings, 189 crowns). Undoing P12-19's changes one at a time does not bring it back: the expert bot's 100 days swing on any change to the world's rolls. Seeds 1–8 meet the bar on 3 of 8 on 6.18.0 and 1 of 8 on 6.19.0; the 12-campaign economy is better on 6.19.0 (contracts 32 → 43.5 a day, money at day 60 250 → 372) | Judge the exit on many seeds, not two; or steady the expert bot |
| `prototype-f` (found on P12-21, 2026-12-09) | Expects "Castra Nova is 2 days from his lands"; the ride is 3 days since P12-11 gave lords their template's riding speed. `prototype-d` still stops with "Aurelian is not at war with Valedorn" on 6.21.0 (row above) | Update the expected text |
| `gear.spec.js` "a requirement on the sheet…" (found on P12-20, 2026-12-09) | Fails the same on 6.19.0: the spec expects the One-Handed help line without the accuracy part P12-13 added ("+8.6% blows land") | Update the spec's expected text |
| `campaign-bots` stall test (P12-17, 2026-12-08) | **One unlucky seed in eight:** a bot loses its first men, goes broke and never wins in 15 days (seed 6 on 6.16.0, seed 3 on 6.17.0; over 16 seeds 2–3 such seeds either way). The test asks all eight to win | The bots and the early economy (P12-23), or the test's bar |
| `long-run` (30 years, seeds 1–3) and `long-run.test.js` | **A realm past half the land** (seed 1: Aurelian 55% from day 2,467, 69% at most; seed 2: Hrothmark 62%; seed 3: Valedorn 55%). **Not Phase 11's:** the 10-year test fails identically on 5.0.0 (1,184 problems from the same day). Every other invariant held every day on all three; saves under 200 KB | Phase 12: P12-16, world balance (PHASE-11-PLAN §15.5: inherited political tuning) |

## Done

| Ran | What | Result |
|---|---|---|
| Night run, 2026-12-14 (7.5.0 + P13-T, a worktree at 13d75dc; asked for by the owner) | The whole slow suite (24 tests, 86 min); the 30-year `long-run.js` on seeds 1–3 side by side; `progression.js 360 3`; `prototype-g.js 60 6`; the full browser suite (port 8131). Each failure run alone once | **Slow suite** 16 of 24: `gate-d-campaigns` and `origins` pass (P13-04's and P13-05's pending runs). The 8 failures are all from 2026-12-09: `battle-extras`' shield wall, `battle-parity`'s Auto outnumbered and siege attack, `happenings-bots` (load; passes alone), `long-run.test`, the Phase 8 exit, Prototypes D and F. **30 years:** only half the land, now on all three seeds (seed 2 Valedorn 71%, seed 3 Hrothmark 69%). **XP pace:** no style stalls; level 25 by day 218–322 except hands-off and ruler (23–24 at a year). **Prototype G full:** 0.00 forced screens per 10 days; landed warnings 9 (22 before). **Browser** 402 of 406, 12 skipped: `archery` passes alone; `gear` and `surgeon` fail on `main` too |
| Night run, 2026-12-05/06 (6.2.0, a worktree of 7847846; asked by the owner with P12-03) | `parity.js --siege 30` (P12-02's deferred measurement); `tactics-lab.js 80`; the 30-year `long-run.js` on seeds 1–3 side by side (78–82 min); the whole slow suite (24 tests, 38 min); the full browser suite (366, port 8137). Each failure run once alone, on 6.2.0 and on 6.1.0 | **Siege parity** (size 150): storming 40% against 37 (+3), defending 87% against 62 (+25, over the 5–15 aim as before). **Tactics lab:** every battle ends. **30 years:** only the half-the-land invariant (Aurelian 64% from day 661, Valedorn 71%, Hrothmark 74%); saves under 190 KB. **Slow suite** 18 of 24: `long-run.test.js` (half the land, inherited), and `phase8-exit` (new with P12-02: its test setup redone in 6.3.1, P12-02b), `landed` seed 3, `prototype-d`, `phase7-exit` seeds 1 and 2: "Still open" above. **Browser** 353 of 366, 12 skipped: `archery` "out of arrows" failed under the run's load and passes alone |
| Night run, 2026-11-28 (5.18.0, a worktree of 1dab848; asked by the owner) | `npm test`; `parity.js --siege 30`; `parity.js 40`; `extras.js 40`; the whole slow suite (24 tests, 103 min); the full browser suite (348, port 8137); the 30-year `long-run.js` (seed 1, 57 min) | **`npm test`** 1,123 pass. **Siege parity:** storming 40% against 41 (−1: P11-18's 70% holds), defending 97% against 65 (+31): **fixed in 5.18.1** (85%: +21 at 30 seeds, the defence alone on `parity.js --siege`'s own seeds; 90% gave +35). **`parity.js 40`** and **`extras.js 40`** as at P11-18. **Slow suite** 20 of 24: `battle-parity` close's Simulate gap 27 (25 allowed) and the siege defence (above); `long-run.test.js` a realm past half the land (Aurelian from day 2,467); `phase7-exit` seed 2 (27 of 97 battles lost, 506 crowns, no mill or merchant): all three inherited and "Still open" below, for P11-20. **Browser** 346 of 348: `archery` "out of arrows" and `text-size` large failed under the run's load and pass alone. **30 years:** only the half-the-land invariant (Aurelian, 69% at most), as before |
| Owner, 2026-11-27 (5.12.3) | The phone's P11-12 stress test | Passed ("insanely good"); P11-12e approved, M3 complete. Numbers not passed on |
| P11-10, 2026-11-27 (5.10.0) | `tests/slow/battle-extras.test.js` (3 min) and `tests/slow/phase7-exit.test.js` (4 min), for the fighting styles; `parity.js 40` and `--big`, `duel-lab.js --ai` and `--tourney`, `npm run bench`, each on 5.10.0 and on 5.9.0 (a worktree of cd5498d) | **battle-extras passes** (and so confirms 5.9.0's wagon). **Phase 7 exit:** seed 1 passes, seed 2 fails (1 soldier at day 100; above, for P11-20). The rest: `docs/PHASE-11-VALIDATION.md` "Fighting styles" |
| P11-09, 2026-11-27 (5.9.0, short runs) | The night run's siege defence and the escort's wagon: a kill log, the wagon frame by frame on 5.8.0 and on 5.4.0 (a worktree of 4f740b5), then each retune on 5 to 20 seeds | **Siege defence fixed:** the defence had leaned on the hero's 44 kills (5.4.0); climbers off balance (no guard, blows ×3.2): defending 13 of 15 against odds of 65, storming 8 of 15 against 41. **Wagon fixed:** it burned in a second, before its guards could turn back (about three seconds), and on 5.4.0 lived only when the main fight ended first; 120 HP: saved 45% minding it, 10% not. Both to confirm on the long runs (above) |
| Night run, 2026-11-27 (5.7.0, a worktree of 375dd1e; asked by the owner with P11-08) | The three 30-year long runs side by side; `long-run.test.js`; the whole `battle-parity`; the 360-day XP pace (`progression.js 360 3`); the siege parity (`--siege 30`); every other slow test; `npm test` (the browser suite failed to start in the worktree and ran on 5.8.0 instead) | **Siege parity:** storming +29, defending −65 (for P11-09, above). **battle-parity:** close's gap 27, the sieges (above). **XP pace:** hands-off level 20 on day 281–340 on all three seeds (P11-03's aim); presets seed 3 and expert seed 2 stalled at 15–16, their company losing battles (fixed below). **Long runs:** only the half-the-land invariant, inherited (above). **Slow suite, fixed on 5.8.0:** the Phase 7 exit's company lost 38 of 70 battles (armour's poise from P11-06 made mailed troops unstaggerable by a sword: now mail +0.5, leather +0.25, a gambeson +0.1, and a sword's stagger 1.3: 63 won, 20 lost, 20 soldiers); high ground lengthened when archers may shoot but not their arrows' flight (P11-07: fixed); `battle-extras`'s knoll at 20 seeds was noise (now 40: 25% on against 17.5% off); the events bot's 120 s guard tripped under the run's load (passes alone); `look.spec` counted the sheet's stats before P11-06's Load line. **Browser suite on 5.8.0:** 293 passed, the 2 `look.spec` failures fixed and passing |
| P10-T, 2026-11-26 (5.0.0) | `gate-d-campaigns`, 42 campaigns, 7 a kingdom (asked by P10-04), about 41 min | Passes, after the story bot was taught to play a kept packet (the compromise ending had come by chance once in 42) |
| P10-T, 2026-11-26 (5.0.0) | The full browser suite (asked by P10-G6), beside one slow file | 269 passed, 9 skipped, none failed (4.5 min): the five that failed under load (`ford`, text size, `world-map.spec.js:93`) pass |
| P10-00, 2026-11-25 (4.3.1) | `npm run long-run` (30 years) on seeds 1–3, about 45–55 min each side by side | Every invariant held, every day, on all three. A runaway realm on seeds 2 and 3 (past half the land in year 19 and year 9). Faults found and fixed: a landless realm's patrols (the day threw), the army muster, a founder's village, a landless rising. `docs/PHASE-9-VALIDATION.md` |
| P10-00 | `tests/slow/long-run.test.js` (10 years, seed 1), about 20 min | Passes |
| P10-00 | The whole slow suite (`battle-parity` 30 seeds, `gate-d-campaigns` 40) | 14 of 22 pass. For P10-T: siege defence under the odds; the Phase 7 exit's money (seed 2); `landed`, the Phase 8 and 9 exits, Prototypes D and F as before |
| P10-00 | The full browser suite | 244 passed, 9 skipped; the tourney and `lords` flakes fixed |
