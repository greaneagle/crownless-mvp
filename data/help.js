/* Crownless content: help. Plain classic script; no modules, no fetch.
 * help_topics (P10-07: `stage`, captain, vassal, lord or ruler: How to Play opens at yours): the How to Play screen (GDD §11 "initial mappings are documented in Help"), in order.
 *   Each topic has paragraphs and, optionally, controls: [[touch, keyboard/mouse, action], …].
 * tips: the hints (Gate E tutorial; P17-11). Each shows once per device, the first time its moment comes.
 *   taught: [lessons]: the guide's own steps that say it (js/first-day.js, js/first-week.js, js/drill.js): with one
 *       of them done, or the guide still with you, the hint is not shown.
 *   few: true: about money, food or danger: shown with the setting on Few, and before any other hint.
 *   Words: 25 at most; a battle's line 15.
 *   on: the screen (map, town, settlement, encounter, battle, trade, contracts, character, journal, realm, ransom, grant, siegeAlarm,
 *       saves, result), and optionally when: a situation js/tips.js knows (lowFood, points, wounded,
 *       captured, awayFromHome: the party is in a region of the world not marked `home`, …: WHEN). text, or
 *       textTouch + textKeys when the controls differ.
 *   needs: [selectors]: controls the text names; the tip waits until they are on the screen (P17-02).
 *   short, or shortTouch + shortKeys: a battle tip's one line (P17-02), shown in place of its text.
 *   help: the How to Play topic its "More help" button opens. pause: a battle waits until it's read.
 * The rescue (q0, P13-04) is the playable tutorial; tips only explain the screens. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;

  C.help_topics = {
    start: {
      id: 'start',
      stage: 'captain',
      order: 1,
      title: 'Getting started',
      body: [
        'You are a wanderer in the Sundered Realm, where six crowns claim the pieces of an empire that is gone. Earn a name with your sword, hire soldiers, and decide who holds the fort two of them are quarrelling over — or whether it belongs to either.',
        'A new game can start at once with a recommended captain, or you can make your own in four short steps.',
        'Choose your kingdom: you begin in its village, near its start town, and the story is told from there. Any kingdom will do; the story keeps its shape, its choices and its three endings, cast from the people and places around you. Begun in Valedorn, it is the story of the Border March, between Stonebridge and Eastwatch, over Greywall.',
        'Choose your look: a face, skin, hair and its style, a beard or none, eyes and your cloak, each colour from a list or your own (Custom). The picture shows you bare-headed; Show my gear puts on your origin’s kit. Randomise suggests a look, Reset goes back to the first one. You can change it any time, free, under Hero: Character & gear, Appearance. It changes only how you look.',
        'Your strengths: you have five attribute points to place. Each attribute says what it does. Put them where you like, all in one if you wish, or keep some and spend them later under Hero. They are placed for you as your origin suggests; Clear takes them back.',
        'Then choose who you were before the road: your origin. Each keeps a small edge: the unhorsed traveller finds a horse, the impoverished noble has their grandfather’s axe, the farmhand two men of the village, the scout a little more agility, the peddler a trader’s thanks. Every origin ends the opening in about the same place.',
        'Every game begins the same way: on the green of your village, where someone needs help. A carter is missing. Tap a person to walk over and talk, or press Town, at the top, for the same things as a list. The one who asks comes to you. Meet the one who saw it happen, gather three for your company, learn how a fight goes on the green if you like, ride to where the robbers went, and fight your first fight there. A card tells you what to tap at each step, and First steps lists all eight: tap one to see where it is; until you are ready, the village keeps you, and a wrong road turns you back once. Lose the fight and you lose nothing: you fall back to the village and try again.',
        'The carter gives you a sealed letter for the elder of your kingdom’s town. From there the story can be followed or left: the Journal says where it goes on, and the world goes on without it. You need not play the opening, or be taught by it: a new game asks how to begin, and the First steps line, the Journal and the one who asked for help let you leave the guide or skip the rest at any time. You keep the same company and the same letter.',
        'Nothing ends the game. Lose a battle (after the first) and you are captured, lose some crowns and gear, and are let go near a settlement.',
        'The whole realm is yours to roam. The story is one road through it, taken up or left as you please; everywhere else you make your own way.'
      ]
    },
    map: {
      id: 'map',
      stage: 'captain',
      order: 2,
      title: 'The map',
      body: [
        'Tap a town, village, fort, camp or band to travel there. Time passes as you ride: your soldiers eat, wages come due, wounds heal, and the world moves.',
        'Alone you ride quickly; the bigger your company, the slower it goes, and a horse helps less the more people walk beside you (by 50 it adds nothing). Roads are quicker, forests, hills and marsh slower, and a heavy load slows you. Pathfinding quickens you a little, never enough to make a great army fast. Bands are a little slower than you alone, caravans slow, lords and armies slower still; but a fast band can catch a large company. Character & gear, under Hero, shows your speed on open ground.',
        'Roads are fastest. Hills, forests and marsh slow you, mountains most of all (a road through them is a pass), and a river is slow to wade except at a ford or a bridge; heavy cargo slows you too. Patrols and caravans keep the peace and the trade going; Road Reavers prey on both, and on you if you look weak.',
        'Time runs at Relaxed speed, an hour in four seconds, so you can follow what moves. The ▶ button beside the zoom steps to Normal (▶▶), an hour a second, then Fast (▶▶▶), four hours a second, and back to Relaxed (also in Settings). The speed changes only how fast the world plays out: a journey takes the same game hours, food and wages at any speed. Wait lets time pass where you stand: choose days and hours, the screen darkens while the world goes on, and lightens when the time is up. The Wait screen says what the wait eats and costs, and lets you wait until a wounded soldier is fit or more men come. A wait stops when only a day of food is left, and before wages you cannot pay; you may then wait on. Anyone who reaches you meanwhile cuts the wait short, and you face them. The panel at the top left shows the day and the time of day (Night, Dawn, Morning, Afternoon, Evening, Late evening), your crowns, soldiers, food, morale and current quest. Tap the panel (or hover over the time) for the exact hour.',
        'You see only so far, and so do they: less at night, further from hills, less into a forest. The night and the trees hide you from them more than they hide them from you, and you usually see what is near in time to choose. A scout, Pathfinding, Mara and a horse let you see further, up to a limit; forts and towns you hold and your patrols keep their own watch. You see the parties near you; where you last saw one, a faded mark with a ? stays for a day (a contract target’s stays until you find it). A small company is harder to spot than a big one, and in a forest you can Hide (H) until you set off. A band that loses sight of you rides to where it last saw you, searches there for a few hours, then gives up.',
        'Drag the map to look around and pinch (or + and −) to zoom; zoom all the way out to see the whole realm, with the March in its middle. Only a tap sets off, so dragging or pinching never sends you anywhere. While zoomed in, the view follows your company; Centre brings it back after you have looked away, and arrows at the edge point to you and to your contract or quest targets. Zoom changes only what you see: journeys take the same time and bands find you the same way at any zoom. The game remembers your zoom on this device.'
      ],
      controls: [
        ['Tap the map', 'Click the map', 'Travel there'],
        ['Drag the map', 'Drag, or arrow keys', 'Look around'],
        ['Pinch, or + −', 'Mouse wheel, or + −', 'Zoom in and out'],
        ['Centre button', 'C', 'Back to your company'],
        ['The bar at the bottom', '1 to 5', 'Town, Road, Company, Hero, Journal'],
        ['Wait button', '{both:wait}', 'Wait for a while / stop travelling'],
        ['▶ button', '▶ button', 'Map speed: Relaxed, Normal or Fast'],
        ['Hide button (in a forest)', 'H', 'Hide until you set off'],
        ['⚙ button', '⚙ button', 'Settings']
      ]
    },
    lands: {
      id: 'lands',
      stage: 'vassal',
      order: 3,
      title: 'The lands',
      body: [
        'The Border March, where the story is told, lies in the middle of the realm. Valedorn holds its west and the shires beyond; Aurelian its east and the old imperial provinces beyond that.',
        'North, over the mountains, are the highland clans of Hrothmark: heavy, slow infantry and axemen. The road from Greywall climbs to them through a pass. South, on the marshy coast, the merchant towns of the Vessaro League field crossbowmen and fast light horse. In the south-east the Free City of Merrow answers to no crown: it hires out sell-swords and has the best market in the land.',
        'Far to the east, past Castra Nova and Merrow, lies the coast. The Kingdom of Ostrand holds its northern cliffs with shieldmen and cliff bowmen; the Saltreach League its salt flats with pikes and crossbows; the two are at war. Between them the Free Port of Gullhaven trades with everyone. Above the coast the Gullspine fells are wild country, and their raiders come down to the roads.',
        'Every kingdom has its own troops to hire, and every town posts contracts. Each capital has someone with work for a stranger, and its innkeeper has often heard of someone in a village who needs help. Prices differ by land: timber is cheap in the north and wine on the coast, so a company that carries goods between them can do well.',
        'Each land has Reaver lairs of its own, and the news says where trouble is: “the roads of the northern highlands are not safe”. From the far west to Gullhaven is about three and a half days’ ride.',
        'Kingdoms are at peace, in tension or at war with each other. At peace their patrols pass each other by, though a border incident can sour things; in tension or at war they fight wherever they meet, and enough fighting turns tension into war. Wars end when both sides are worn out, and long quiet cools tension back to peace. The story’s two kingdoms stay in tension over their fort until the story settles it (Valedorn and Aurelian over Greywall, begun in Valedorn). The news tells you when things change.',
        'Every town, fort and village of a kingdom is a holding, held by one of its lords or by its ruler: a king, a queen or, in Aurelia, the First Magistrate. A lord may hold a fort and a village, a village alone, or nothing at all (their kin and household knights). Each village answers to its seat, the nearest fort or town of its kingdom, and when a fort changes hands its villages go with it, held by the new ruler until they grant them; whoever lost them keeps a claim. The Realms (from the Journal, on the map and in every settlement) shows who holds what, who has the gates, who claims it, and each lord with their kin and home. Tapping a place on the map tells you its holder. The story’s two forts (Greywall and Ashgate, begun in Valedorn) change hands only in the story until it ends.',
        'The lords ride out with their households: a banner with a gold edge on the map, larger than a patrol, and larger still the more land its lord holds. Tap one to see who they are and what they are doing: riding the bounds of their lands, on campaign, hunting Reavers, or riding home to refill their ranks. They are met like patrols, but attacking one costs more of their kingdom’s goodwill. Beat a lord and they are your prisoner: their family, or their crown, will offer a ransom in a few days. Accept it, hold them for a better moment (they may escape), or let them go for nothing, which earns renown and their goodwill. Lose to a lord and you are ransomed rather than robbed, and let go at their home.',
        'You answer to no crown until you choose to. On a capital’s notice board, take Service: 30 days as that kingdom’s mercenary at a weekly pay (renew it there), with its patrols and lords on your side; attacking its own breaks the contract. Serve 20 days, be counted a friend and earn 150 renown, and you may swear fealty to its ruler as a vassal: no pay, but land may be granted, and you owe 10 days of service a month (fighting its enemies, or staying at your fief) and must never fight its people. The Realms’ You page shows where you stand and lets you leave: ask for release (free when you owe nothing and the realm is at peace), or defect (they will hunt you, and your fief is lost). Every change says first what you lose and what you keep. Your soldiers, money, mill and followers are always yours. That page also lists your paths to influence without conquest (service, fealty, land, the lords, marriage, your claims, standing) and where you stand on each.',
        'Every realm has a treasury of its own. It takes a tenth of every fief’s tax (its law may say more or less), the whole tax of its ruler’s own land, and the ransoms paid to it; it pays its mercenaries, the garrisons of the ruler’s forts, its lords’ ransoms when their kin can’t, and its officers. A realm with an empty treasury hires no company and can’t ransom its lords, and its garrisons go unpaid. Each realm’s card on the Realms screen shows its treasury and whether it is rising or falling, its laws (the Vessaro League is a league: its council of lords decides war, and goes to war only when its lords think ill of the other ruler), and its three officers: a marshal who leads its sieges, a steward who brings in a little more of the crown’s due, and a chancellor. A lord passed over for an office remembers it.',
        'Lords who think ill enough of their ruler, and well of one another, form a faction around a claimant: the ruler’s kin if one is among them, else the strongest. The court hears of it first as whispers, then from your companion or a lord who trusts you. The ruler may concede land, a lower share or an office, send a mediator, win one of them over, arrest the claimant (they may rise at once) or prepare for war. Then the faction makes its demands: met, it breaks up; refused, it rises as a realm of its own and every lord of the realm chooses a side. Sworn to that realm, you are summoned by both: choose on the You page of the Realms. A peace ends it in a compromise; take all the rebels’ forts and the crown wins; leave the crown no fort and the claimant rules. If it is your own realm and you lose, you are deposed, but keep your company, companions, businesses and a claim to the crown, and an old enemy may offer you refuge.',
        'Realms make treaties: peace, a truce after a war, nonaggression, alliances, passage, trade and tribute, each with its end day. A pact of nonaggression or an alliance keeps border clashes short of war, unless one side’s rulers think ill enough of the other to break it. An ally joins its friend’s defensive war if it can afford one, and weighs an offensive one. A broken treaty costs the breaker trust with every court, and a realm that trusts another too little won’t sign with it. Realms seek a truce when a war goes badly or their treasury runs low, an alliance against a neighbour much stronger than they are, and trade when they are rich. As a vassal, your realm may ask you to carry its offer to another court as its envoy (a sealed letter on its capital’s board): the offer is better heard for it. The Diplomacy page on the Realms screen shows it all.',
        'A sworn vassal may be granted land: the crown gives what it holds and has to give (land taken in war, land of a lord held too long, land left by one who left the realm) to who did most to take it, then to landless lords, then to those with least. Your first grant is most likely a village; a fort wants more renown and service. A grant comes as a message: Accept or Decline. Take a fort for your realm and you choose: ask the crown for it, name a lord for it, hand it to the crown for influence, or keep it unasked (the ruler may let it stand, or cast you out). The Realms’ You page, under Fief, shows each holding you hold: who runs it (the steward of a fort, the reeve of a village, or a veteran you make castellan), its garrison or militia, prosperity and unrest, its treasury and the week in a line, with its full accounts folded below. It runs itself on its defaults, and a raided or poor fief recovers on the normal tax. Each week one line says how each did, and names only what needs you: men unpaid or deserting, unrest near the line, a siege, a treasury that can’t pay the wages much longer, a thin garrison, walls down with repairs off. Its money is its own: put crowns in or draw them out at the holding. Heavy tax pays more and stirs unrest (over 80, nothing is paid); a strong garrison costs more; unpaid soldiers desert after two warnings.',
        'At war, kingdoms besiege each other’s forts. Their lords gather, encircle the fort (it and its villages shut their gates and markets), make ladders in a day and a ram in three, and storm it when the odds are good; a fort out of food, or facing hopeless odds, surrenders. The defending kingdom’s lords ride to relieve it. A fort under siege is ringed in red on the map. If yours is besieged you are told at once: ride back, or leave it to your steward or castellan. You can besiege too, from a fort’s own screen, at war with it (or, as an independent, at the cost of attacking that kingdom): its card shows the odds and how long starving it out would take; then each day assault, wait or lift. A fort taken is weak and restless for a month, and a kingdom holds what it took before it reaches for more.',
        'When you storm a fort you besiege, choose Storm the walls to fight it, or Simulate. On the walls, the only ways up are the ladders (one for each day of preparation, three at most) and the gate once a ram (after three days) has broken it: a crew works it and the gate gives way in under a minute. With a ram, your archers cover the wall and your infantry wait out of bowshot, then go in together when the gate falls. Charge sends them up the ladders sooner, a few at a time, and costs many men; Follow sends them up the ladder nearest you once you are near the wall; Hold keeps them back. A ladder takes two at a time, climbing is slow, and nobody can strike from a ladder: the rest stand back with shields up. The first over hold the ladder’s head for the others. Blows don’t pass through the wall, and its parapet stops many arrows from below. Without the ram an assault needs well more strength than the garrison has behind its walls, and the fort’s card says your odds for the day. You meet the part of the garrison on the stretch of wall you strike, as one army with its reserves behind it. Hold the courtyard, or rout the defenders, and the fort is yours; thrown back, you lose men but nothing else. If you are inside a fort when it is stormed, you defend its walls with most of its garrison beside you, fighting for itself.',
        'The lords have needs (land, coin, men, safety for their lands, a name to make) and long memories: what you did to them, and half of what you did to their kin. The Realms’ People page shows each one: what they hold, their kin, friends and rivals, what they want most, where they are, and what they think of you and why. Ask… a lord to join your siege, relieve your fort, ride with you for three days or back your claim: they agree, name a price (or a favour), say when they can come, or refuse, and tell you why: the crown you share, what you have done for them, how far it is from their lands and what threatens them, and whether they fear you. Before you ask, the Ask card shows how they would answer each request and the reasons that weigh most, and the favour that would win them. A refusal holds for a week. Lords quarrel among themselves too: friends who fought together back each other at court, rivals who wanted the same grant, feuds over a fief taken; one who thinks too little of their ruler grumbles at court, and a week later leaves for another crown, as you would. Lords help each other too: a lord short of men asks a friend or kinsman for some; a landless one asks the crown to press a claim, and rides unsummoned to a siege that could win land; a lord held by another crown is ransomed by their kin, from their fiefs, and remembers who held them. A lord who thinks well of you may send a petition (clear bandits from their lands, a loan, a ransom for their kin, your word at court, or an escort for their own caravan): answer it on the People page. As a sworn vassal you are summoned to your crown’s sieges: be there before it ends, or it is a call missed.',
        'You can lose land: a siege takes it (a castellan walks out of a surrender, but is taken with a fort stormed until you win it back); your liege takes a fief back if you miss a second call (after a warning at the first); leaving a crown costs your fiefs; or you hand one back yourself on the You page, under Fief. Your company, money, mill and followers are always yours. Land lost against your will leaves a claim, and the tab becomes Claims when you hold nothing: each claim, how it came about, who holds it now and what could press it. Retake it by siege, and if your liege backs the claim it is yours again with the villages you held. Ask your liege to press it in their war, or, at peace, buy it back from the crown that holds it, or serve that crown for it: win four battles against its enemies within 30 days, never touching its people, and it is handed back. A claim on land your own crown holds becomes a grant offered to you; one held by a lord of your own crown is refused while you are sworn. A claim pays nothing.'
      ]
    },
    towns: {
      id: 'towns',
      stage: 'captain',
      order: 4,
      title: 'Towns and villages',
      body: [
        'Every place opens on its menu: hire, buy food, rest, trade, take contracts and talk to people. Every capital and free city also has streets of its own: Walk the streets to stroll around, tap a person to walk over and talk (or use the joystick and TALK), press Town to get back to the menu, and walk to "To the road" to leave. In each you will find an innkeeper, a merchant, a recruiter and someone who speaks for the town.',
        'The village you began in, and the other villages a game can begin in, have a green: Walk the green, from the menu. A village raided lately has none until it recovers.',
        'Every other place is a menu: hire soldiers, buy food, rest, trade, take contracts and talk to whoever is there. Forts show their garrison. A kingdom that is Hostile to you will not hire out soldiers, give you work, sell you a business, let you into its tournaments or world events, or take you in after a defeat; its markets and beds stay open. Whatever is refused is still shown, greyed out, with the reason on it and beneath.'
      ],
      controls: [
        ['Tap a person', 'Click a person', 'Walk over and talk'],
        ['Joystick', '{walk}', 'Walk'],
        ['TALK', '{both:talk} / Enter', 'Talk to whoever is near']
      ]
    },
    battle: {
      id: 'battle',
      stage: 'captain',
      order: 5,
      title: 'Battle',
      body: [
        'When a band catches you, or you ride at one, choose: Attack fights the battle yourself; Auto-resolve rolls it from your strength; you can also pay a toll, threaten weaker bands, or try to slip away. The buttons say the odds in words beside the number: safe, likely, even, risky, or you will probably lose. Tap a hostile band on the map and you are told the same before you meet.',
        'In battle you fight in person. Swings hit what is in front of you; a shield blocks hits from the front only. Your soldiers follow orders by group: Follow keeps them near you, Hold keeps them where they stand, Charge sends them at the nearest enemy.',
        'Soldiers fight as groups. On Follow they keep loose ranks around you, infantry ahead and archers behind. Footmen, Guards, Legionaries, Mercenaries and Sellswords raise their shields at a blow from the front, and a raised shield also covers the friend just to its left: {hold:block} Block beside a companion to protect them too. Spearmen and Legionaries stop a cavalry charge that comes at their spears. Archers only shoot when no tree or wall is in the way.',
        'Groups on both sides have morale. Heavy losses, being outnumbered, blows from the flank or behind and friends running nearby shake a group; veterans and having you close by steady it. A shaken group wavers (it hits a little lighter), then falls back, and at last routs: it runs off the field and stops fighting. Enemies who flee count as beaten but leave less to loot. Your soldiers who flee come back after the battle unhurt. Rally ({k:rally}, or in Orders) steadies every soldier near you and turns back those running, once every 30 seconds. Nothing about it is luck: the same fight goes the same way. If you fall, your sergeants take over and the whole company charges. An enemy that holds back behind its foot line comes on with what it has left once that line is gone. An enemy that falls back and is left alone gives up the field, and if nobody can close for long the enemy slips away, so a battle always ends. Lines give way slowly: soldiers on both sides can take a few blows, and there is time to look, give orders and rally.',
        'A battle can draw in others nearby. Road Reavers within earshot join their own kind; a kingdom’s patrol helps you only if that kingdom counts you a friend, and comes for you if it is Hostile. They ride in from the side of the field they come from: an hour away on the map is about ten seconds of battle. Those your company can already see are named before you fight; others are announced shortly before they arrive. If the battle ends first, they arrive too late. Enemies cut down by those who came to help are theirs, not yours. Auto-resolve counts the help that would arrive in good time.',
        'Only so many fight at once (Settings → Battle size, from 20 to 200); the rest wait in reserve and step in as others fall. A band or a lord you meet on the map fights as one army: the field is shared by the two sides’ numbers (300 against 200 at a size of 100 fight 60 against 40, never fewer than 10 a side), and both send in their reserves from behind their own line as men fall, keeping their share. Prepare says how it is shared. Your whole company forms up when there is room, whatever its make-up. A party that rides in joins its side’s reserve: the battle size counts both sides together, so it waits until there is room. A lair or a story fight still comes in waves.',
        'Your company fights in divisions: by default one for the infantry, one for the archers and one for the cavalry, and a second of a kind once you have more than 30 of it. Command them as deeply as you like; none of it is needed to win a fair fight. 1, no orders: the Auto setup on the Prepare screen picks a plan from the odds (forward when you are much the stronger, a shield wall that holds when you are the weaker). 2, orders: ORDERS (or {k:infantry}, {k:archer}, {k:cavalry} and on for the division; {k:follow}, {k:hold}, {k:charge}) gives each division Follow, Hold or Charge, and a formation: loose, shield wall, wedge, line, column or square (a square holds off horse from every side, but moves slowly). 3, on the Prepare screen open Divisions: a captain for each (a veteran of tier 3 with 10 battles, or a companion) steadies it and speeds it a little; choose its formation and facing, move a troop type to another division (a single soldier from their card in Company), rename it, and keep up to three plans of your own. 4, on the tactical map (MAP): pick a division, then Move, Charge, Fall back or Face and tap the field; set it for now, in 5 or 10 seconds, or for when your archers next loose, and several go off together. An enemy army plans the same way.',
        'Bigger battles need a quicker device. If a battle runs slowly, its result offers a smaller size once; it never changes by itself. In a battle of more than 80 at once, the fallen fade from the field after a while, there are no hit rings, and health bars show only over the badly hurt, so the field stays readable.',
        'Formations and what each order is doing: see Orders and formations.',
        'The ground matters. On hills, archers standing on a rise shoot a quarter further (yours start on the knoll and hold it), and so do enemy archers on theirs. In a ford the shallows slow everyone.',
        'Escort ambushes: when Reavers spring on a caravan you are escorting, its wagon is on the field behind you, and some of them burst from cover on your flank to burn it. Your soldiers go back for raiders at the wagon by themselves. If it burns, or you lose the fight, the caravan and the contract are lost, even if you win.',
        'Before you fight, choose a setup: Balanced (the default), Defensive, Aggressive, or Custom, where you drag each group’s flag inside the zone and pick its first order. Simulate settles the fight from your strength and explains the odds (your soldiers count a fifth more for fighting in ranks, what decides is the strength of the two sides: an enemy with four fifths to nine tenths of your strength is an even fight, and a small edge decides more surely the bigger the battle; alone, what counts most is how many come at you at once. The odds are the same at every battle size; fighting it out yourself does a little better if you fight well, and usually costs fewer soldiers). The enemy keeps a loose line and goes for archers, the wounded, and a hero who strays from the company. Tick Skip this screen to go straight in with your setup next time (Settings → Before battles turns it back on). When a band ambushes you, there is less room to form up.',
        'On a large battlefield the view follows you. The small map at the top shows you (a star), your company (round), those who came to help (squares) and the enemies your soldiers have seen (diamonds, hollow where they were last seen); the rings under their feet have the same shapes, and Settings has other colours, slower fights and your own keys; tap it to look there for a moment. MAP ({k:overview}, or hold {k:look}) opens the whole field with the battle held still: pick a group in Orders, then tap where it should go and hold. You never have to use it.',
        'On a large battlefield you can also zoom: pinch the field with two fingers (or use the mouse wheel) for anything from 0.75× to 1.5×, or press the zoom button ({k:battleZoom}) to switch between 1× and 0.75×. One finger on the field does nothing, so a pinch never swings, moves you or sends anyone. Zoom only changes what you see: your company spots enemies and fights exactly as at 1×. Pinching in again at the widest zoom opens the whole field; spreading your fingers there closes it. The game remembers your zoom on this device.'
      ],
      controls: [
        ['Joystick', '{walk}', 'Move'],
        ['ATTACK', '{both:attack} / left click', 'Swing'],
        ['{Hold:block} BLOCK', '{both:block} / right click', 'Block (a shield, or a two-handed weapon or spear)'],
        ['The badge on ATTACK (or a swipe)', '{both:switch}', 'Bring your second weapon to hand (if you carry one)'],
        ['ORDERS → Dismount', '{both:dismount}', 'Get off your horse (no getting back on)'],
        ['ORDERS', '{both:orders}', 'Open or close your orders'],
        ['ORDERS → group', '{k:infantry} / {k:archer} / {k:cavalry}', 'Infantry / Archers / Cavalry'],
        ['ORDERS → order', '{k:follow} / {k:hold} / {k:charge}', 'Follow / Hold / Charge'],
        ['ORDERS → Rally', '{both:rally}', 'Steady the soldiers near you (every 30 s)'],
        ['Tap the small map', 'Click the small map', 'Look there for a moment'],
        ['MAP', 'Hold {k:look}, or {k:overview}', 'Tactical overview: send a group to a spot'],
        ['Pinch, or the zoom button', 'Mouse wheel, or {k:battleZoom}', 'Zoom the battle (large fields)'],
        ['Pause', 'Esc', 'Pause']
      ]
    },
    orders: {
      id: 'orders',
      stage: 'captain',
      order: 5.2,
      title: 'Orders and formations',
      body: [
        'You never need formations: loose ranks are the default and Auto chooses for you. Choose one in ORDERS for the selected division, or on the Prepare screen.',
        'A formed division keeps its places. On Hold each soldier fights only what comes close to their place and steps back into it; on Follow they keep their places beside you and break off only for a foe that close. Charge leaves the places and goes for the enemy. Loose soldiers on Hold go for anything near them.',
        'Each formation has a strength and a weakness. Loose: spread out, so arrows find fewer of you, but nobody covers anyone. Shield wall: shoulder to shoulder on Hold or Follow, shields up whenever a foe is in front, every shield covering the ones beside it and taking part of their blows, so a wall holds far longer than one shield; slow, and weak on its flanks. Line: a wide front that meets one foe a place, so a great weapon cannot catch two of you at once; weak on its flanks. Wedge: a point on Follow or Charge, quicker, and its first blow into a formed line breaks the ranks it strikes for a few seconds. Column: narrow and quick on the march, it keeps its shape among trees, but is weak from the side. Square: a ring facing every way that stops horse from any side, and has no flank; very slow.',
        'Flanks: a blow from the side or behind a formed division lands harder and shakes it more than one from the front. Turn a division to face (on the tactical map) where the danger comes from.',
        'Ranks: ORDERS shows how much of a formed division is in its places. Below half, the ranks are broken and the formation helps nobody until they close up again; its flag over it is frayed. A division of fewer than four stays loose. Wading a ford breaks every formation, and thick trees every one but a column.',
        'Every order shows what it is doing: in ORDERS beside the division’s name, and by the mark on its flag over it on the field and on the small map: a square holding, a ring following, an arrow moving, a double arrow charging, a cross engaged, an hourglass waiting for its time, a tick done, and ! when it can’t, with the reason in ORDERS.',
        'Long weapons, spears and pikes, do best in a held line: their points keep shorter blades at bay. In a loose scrum a greatsword or greataxe, catching two at once, does better.',
        'Arms work together. Archers behind a formed line are screened: enemy foot and riders have to get past the line to reach them, and stop singling them out. Riders hunt archers left in the open. Trees give cover: an arrow at someone standing among them is often stopped by the trunks. Spears and squares stop horse, a shield wall stands under arrows, and horse kept back and sent in on the first volley strikes a line already busy.',
        'The setups use all this from what you can see of the enemy: Balanced puts the infantry before the archers and holds the horse on a flank until the first volley; Defensive makes a shield wall, or a square against horse; Aggressive goes in a wedge. Auto picks one from the odds, and an enemy army plans the same way.'
      ]
    },
    preparing: {
      id: 'preparing',
      stage: 'captain',
      order: 5.3,
      title: 'Preparing for battle',
      body: [
        'Attack, then Fight: two taps start a battle. Tick Skip this screen next time and Attack goes straight in with the setup you last chose.',
        'The Prepare screen tells you only what your company knows. A band you can see on the map: about how many, and whether foot, archers or riders. With a scout riding with you: their estimate, and how they are armed ("about 20, mostly axes, some maces and some bows"). A lair, or a band that bursts from cover: unknown.',
        'Your line shows what you will fight with, on horse or on foot, and your shots if you carry a bow. Use the other weapon, or fight on foot, with one tap; the weapon you choose is remembered for that kind of field. Below it, anything that stops or weakens you there: a horse that can’t go onto walls, a weapon you have not trained for.',
        'The field in words: a rise where archers shoot further, a ford that slows everyone and breaks ranks, trees that stop arrows. Each setup says what it does against this enemy, when you know enough of them to say.',
        'After a fought battle, the first lines say who won, the losses on each side and how long it took, with your crowns and loot. Tap More for each division’s kills, losses and breaks, your own blows, blocks, staggers and shots, what stood out (a wall that held against arrows, spears that stopped a charge, a flank that broke them) and who did what.'
      ]
    },
    fighting: {
      id: 'fighting',
      stage: 'captain',
      order: 5.5,
      title: 'Fighting',
      body: [
        'Every weapon has its own rhythm: a windup (it rises), a short strike (only then does it hurt), and a recovery. A sword is quick and middling in reach; an axe and a mace are shorter and slower; a greatsword or greataxe reaches further and hits harder, but takes longer to recover; a spear reaches furthest and strikes narrowly. Your reach, your speed with it and your walking pace are your own, from your weapon and your armour.',
        'A swing that hits nobody takes longer to recover. Holding Attack still works against weak foes, but against a patient one it gives them openings: step out of reach while they wind up, and strike while they recover.',
        'A blow strikes the nearest in front of you: one foe with a sword, axe, mace, spear or pike; a greatsword or greataxe can catch a second for much less. A rare weapon may catch a third. Not every blow lands: a better soldier lands more often, and your weapon skill makes yours land more. A miss goes past them (they dodged, you were short, or it glanced off armour) and costs the time a swing at empty air does; a blocked blow is not a miss.',
        'A blow that lands while someone is winding up can interrupt them, if it is heavy enough for them: a mace or greataxe interrupts almost anyone, a sword only the unarmoured, and two-handed fighters are hard to shake. Nobody can be interrupted twice in quick succession, and repeated hits push less each time.',
        'A shield stops blows from the front, but every blow it stops wears it down; enough of them break the guard and lower it for a moment. Axes press hardest. The Shield skill lets it take more, recover sooner and cover a little wider. Shield troops raise theirs a moment after they see a blow coming, quicker the better they are, and never while they are swinging themselves.',
        'What you wear and wield is your load (Character & gear shows it, against what your Strength carries easily). Light costs nothing; medium slows you a little; heavy makes you slower to walk, to get going and to recover after a blow; too heavy, much slower. Agility lessens all of it. Armour still protects, and mail steadies you against blows that would interrupt you. A mace hits through some of the armour. Your pack never counts, nor your horse.',
        'The parry: raise Block just as a blow is about to land, and it is turned aside, whatever you guard with. The one who struck is open for a moment: strike him then. Too early is still a plain block, so trying costs nothing. Let Block down between tries: tapping it does not work. Arrows are only blocked, and a rider rides on. Settings can turn it off.',
        'With a two-handed weapon or a spear and no shield, Block raises the weapon: it takes part of a frontal blow, in a narrower arc. Each weapon is trained by its skill (One-Handed, Two-Handed or Polearm): more damage and a slightly quicker recovery a point.',
        'You will hear and read what happened: a miss (two pale streaks past them), a blow out of reach, a block, a broken guard, an interruption. A glint on a weapon tip warns you of a blow being wound up at you.'
      ],
      // P11-09: by stage, as a fighter meets each.
      sections: [
        { title: 'Your first fight', body: ['Move with the joystick ({walkKeys}), press ATTACK ({k:attack} or the left button) to strike, and {hold:block} BLOCK ({k:block} or the right button) to raise your shield. Strike when they have missed, not before; a glint on a weapon means it is coming at you.'] },
        { title: 'Your second weapon', body: ['Carry a second weapon under Hero, Character & gear, and choose which one a battle starts with. In battle, the small badge on ATTACK’s edge shows it: tap it, or press Q, to bring it to hand (Settings can make it a swipe across ATTACK). It takes a moment and never comes mid-swing; a two-handed weapon slings your shield on your back.'] },
        { title: 'Bows', body: ['{Hold:draw} ATTACK to draw and {let:draw} to loose; the ring under a foe shows your target (Settings: assisted aim, or the mouse pointer, or a finger on the field). See Bows and crossbows.'] },
        { title: 'Horses', body: ['A battle horse carries you in where the field allows. It turns at its own rate and gathers speed: turn early, keep moving, and keep away from braced spears. Dismount in Orders (X). See On horseback.'] },
      ]
    },
    archery: {
      id: 'archery',
      stage: 'captain',
      order: 5.6,
      title: 'Bows and crossbows',
      body: [
        'With a bow in hand, {hold:draw} ATTACK to draw and {let:draw} to loose; a quick tap looses as soon as the bow is drawn. A ring round you fills as you draw. You walk at half pace while drawing, and your shield is slung on your back.',
        'The game picks the target for you: the nearest foe in front of you with a clear shot, or the one you last shot, shown by a ring of marks under them, and it aims ahead of anyone moving. On a computer you can aim with the mouse pointer instead (Settings); on a phone, a setting lets you drag a finger on the field to aim while the other thumb moves.',
        'A shot flies true to its range and then weakens, and falls at the end of its flight: a shortbow is quick and short, a longbow far and slow to draw, and poor in heavy armour. A crossbow loads itself while you stand still, then a press looses it: slow, but flat, fast, and it goes through some armour. Strength loads it faster; Archery draws a bow faster, aims truer and hits harder.',
        'While you draw, an outline at your aim shows where the arrow may fly: wide for a beginner, while walking, from a galloping horse or past the bow’s range; tight for a skilled archer standing still. The shot flies somewhere in it, most often near the middle, and strikes whatever it meets: your target, someone else, a shield or nothing. Every rank of Archery narrows it; Riding steadies it in the saddle; stop for a moment to steady it after walking.',
        'You have a quiver for each battle (a Full Quiver in your quiver slot adds to it), filled again after: arrows are never bought. Your count is beside your health. When it runs out you draw your other weapon, or fight with your fists if you carry none. Switching weapons loses a draw or a crossbow’s reload.'
      ]
    },
    horseback: {
      id: 'horseback',
      stage: 'captain',
      order: 5.7,
      title: 'On horseback',
      body: [
        'With a horse trained for battle in your horse slot (a Rouncey, a Courser or a Destrier; a Nag only carries you on the road), you ride into battle where the field allows: not onto walls, into a courtyard or in the lists. Prepare says whether you will ride, and lets you choose to fight on foot.',
        'The stick steers: the horse turns toward it at its own rate and gathers speed while you hold a direction; let go and it slows. At a gallop you ride through foot soldiers, and a blow lands harder; a lance does its damage only from a moving horse. Braced spears and squares stop a charge and hurt the horse and rider.',
        'Each horse is different: the Courser is the fastest and frailest, the Destrier the heaviest, slowest to turn and hardest to bring down. Half of every blow that lands on you falls on your horse; if it goes down you are thrown and fight on foot (it is fine after the battle). Dismount (Orders, or X) puts you on foot for the rest of the battle: there is no getting back on.',
        'Some weapons don’t suit the saddle: a greatsword and a shortbow work less well, a greataxe, a pike, a longbow and a crossbow not at all (you fight on foot with them). A gallop throws a bow’s aim. Riding turns and gathers the horse faster and eases those penalties, and the better horses need it.'
      ]
    },
    party: {
      id: 'party',
      stage: 'captain',
      order: 6,
      title: 'Your company',
      body: [
        'Everyone you hire takes a slot, eats a ration a day for every five people, and draws a weekly wage. Food follows the price of grain: a little cheaper among the farms, dearer up in the highlands. Hungry or unpaid soldiers lose morale; at very low morale they desert.',
        'Each place has only so many men to hire: about 30 in a town, 20 in a fort, 10 in a village. Once hired, more come forward over the next days: faster in rich places, slower while the realm is at war, and none for a month after a raid. The menu and the recruiter say how many are left. A big company is rebuilt over several places, not in one.',
        'Fallen soldiers are wounded or killed. The wounded sit out battles for about two days. Soldiers gain experience and can be upgraded for crowns in Company, View soldiers; Leadership and renown raise how many you can lead.',
        'How many you can lead, up to 200: 8, and more with each rank of Leadership (3 at 1, about 30 at 10, 63 at 20), 1 for every 20 renown, 10 for each companion who rides with you as an officer, 15 for each fort or town you hold and 5 for each village, and 2 while a kingdom counts you Friendly. Character & gear shows the sum. A bigger company costs more in wages and food, every week, and earns more: a contract’s band or ambush is matched to your company, and a big company is offered bigger work for bigger pay; a kingdom pays its mercenaries their soldiers’ wages and a tenth more. A recruiter hires five at once once you have the room. Each place has only so many men to offer (about 30 in a town, 20 in a fort, 10 in a village); once you hire them, more come forward over the next days, faster in rich places, slower while its realm is at war, and none for a month after a raid. The recruit screen says how many are left and when more will come. The lords raise their men from the same places, so a large company is rebuilt by riding from place to place. With more than 20 soldiers, View soldiers groups them by troop: tap a group to see who is in it. Beyond the Border March the bands, patrols and caravans are bigger, and every lord rides with a household of dozens.',
        'Every soldier has a name, a home and a service record: battles, kills, wounds and the wages they were actually paid. Company, then View soldiers, lists them by name (filter by who is fit, wounded or ready to upgrade); tap one for their card, where you can rename them or upgrade them on their own. By type groups them as before.',
        'Service shapes a soldier. Each earns one trait, once, at a milestone of their own record, never at random: Steadfast after 8 battles (their group holds together longer), Cautious after a second wound (slower to engage, lets runners go, takes less from each blow and falls less often) or Impulsive after felling 8 enemies (goes in early and hits harder, but takes more wounds). You are told when it happens; the trait shows on their row, their card and the roll of honour.',
        'Soldiers who fall, desert or retire are not forgotten: the Roll of honour, among your soldiers in Company, keeps who they were, where they came from, how long they served and what they did. A soldier’s card has Retire with honour (tap twice) to let a veteran go. After a fought battle, the result says who did what.',
        'Accounts (in a settlement, or ask at the tavern) shows your purse, the company chest and a ledger of every crown in and out. Wages are paid from the chest first, then your purse. Captors take a share of both. A quartermaster (40 crowns, 6 a week) keeps the next wages in the chest and buys food up to a reserve (5 days to start) whenever you reach a market, spending at most a weekly budget (automatic to start: a week’s food for the company and a quarter more, so it grows with you; or a fixed amount), and warns you on the road before food or wages run short. You can change those rules or let them go at any time.',
        'A surgeon (60 crowns in a town, 10 a week) tends the fallen after every battle, fought or simulated: about a third of those who would die are saved, one medicine each (15 crowns at any market; a few are saved even without), and wounds heal in a day and a half instead of two. The result screen names who was saved. Buy medicine on the Accounts screen, or let the quartermaster keep some in stock (4 to start). Captors take half of it.',
        'A blacksmith (50 crowns in a town, 8 a week) works wherever you are. They improve the weapon and armour you wear, at most twice each (a sword +1 hits 2 harder, armour +1 stops 1 or 2 more), and fit up to five soldiers with fine kit (+1 armour, +8 hit points, and they count for a little more when you simulate), for crowns and iron you carry: buy iron at a market. Forged gear sells for more, but never for what the plain piece costs to buy. Nothing wears out.',
        'Detachments (from a settlement’s menu, or among your soldiers in Company): send part of the company out under a captain, a veteran of tier 3 with 10 battles or your companion. Choose who goes and the order: hunt bands around where you are, or patrol a road between two places, for a number of days. They take food from your stores and pay from the chest, fight what they meet by the same rules as any party on the map, and report back. They turn back when their time is up, their food or pay runs out, they fall below the strength you set, they are beaten, or a courier you send reaches them; meeting you, they rejoin the company with everything that happened to them. Soldiers away still count toward your party size.',
        'A scout (45 crowns in a town, 8 a week) lets your company see half as far again, warns you of hostile parties the moment they are seen ("about 8 Reavers to the north-east, riding this way"), tells you as you set off how long the ride should take and which bands are known near the way, and gives you more ground to set up on when you attack a band. Their numbers are a scout’s guesses: close, not exact.',
        'A merchant (50 crowns, 8 a week; hire one in Accounts in a market town) trades a budget you give them whenever you reach a market, at the same prices as you, with their own goods riding in your wagons. They know only prices they have seen on your travels, so take them to a few markets first. Cautious (the default) wants a good margin and keeps some cash; Bold takes thinner margins with nearly all of it. Goods that wait too long are sold at cost, and after two weeks at a small loss, so the money keeps moving. They report what they bought and sold and why. Stop them, take money back, or recover everything (cash to your purse, goods to your cargo) at any time. Captors take a share of their budget too.',
        'You can buy a mill in a village (300 crowns) or a town (600) with a market, from the town screen; one at a time. Its card says what the village miller would make there at today’s prices. The miller grinds grain into flour and sells it in that market every payday on their own, through the same prices as you, paying for grain and the wage from the mill’s own money: put crowns in, or take them out, at the mill. Each payday it keeps 300 crowns for the next week’s grain and wage and sends you the rest, wherever you are. They grind only while a sack of flour still pays for its sack of grain, so a busy week makes grain dearer and flour cheaper there and the next week is smaller; where grain is dear a mill may earn nothing. The owner of the place takes a tenth of the sales. Each week’s report, good or bad, and why, is on the card and in Accounts, with how much it has earned back of its price and about how many weeks are left. Before you buy, the card says how soon it would pay for itself with the village miller or with a master miller. A master miller (60 crowns, 12 a week) gets more flour from each sack. Price rules (expert) cap what they pay for grain or the least they take for flour. If the place changes hands you are told; if its owner turns Hostile to you they will seize the mill and its money in seven days unless you sell it (from anywhere, for 60% of what you paid) or mend relations.',
        'Troop tree shows every troop line as you discover it: troops you have met by name, troops you have hired or trained in full, with their upgrade costs. A troop at the end of its line is at max tier. Upgrade all ready upgrades everyone who has earned it, after showing you the total.',
        'Your own page is Hero, then Character & gear: equip loot, and spend skill and attribute points as you level.'
      ]
    },
    character: {
      id: 'character',
      stage: 'captain',
      order: 6.4,
      title: 'Your character',
      body: [
        'Experience grows with your deeds. A battle gives it by the strength you beat, more for a hard win than an easy one, and more again for the foes you strike down yourself. Profitable trade, your mill’s good weeks, contracts, quests and tournament rounds give it too; so does each fief you hold, each week, and a realm you rule, more as it grows; and a fort or town you take. Beating the same lair again soon gives less each time, and losses, refunds and selling back what you just bought give nothing. The battle report says what the victory and your own blows were worth.',
        'Each level gives a skill point, and each even level an attribute point as well; Character & gear, under Hero, shows what you have to spend. Levels come quickly to 10, then each asks more than the last, up to 99. Level 99 is a long achievement, never needed to enjoy the game.',
        'Attributes start at 1, your origin adds 1 to one of them, and you place five more points when you make your hero (or keep them for later). Attributes and skills go up to 20. Strength gives health and what you carry easily, loads a crossbow faster, and is what heavy weapons, heavy armour and crossbows need. Agility quickens your walk and lessens what a heavy load costs. Intelligence adds experience (up to a fifth more). Charisma strikes better bargains: soldiers and tolls cost less and ransoms pay more; it also opens some of what people in the story ask of you.',
        'Skills start at 1, with 1 more from your origin. One-Handed, Two-Handed and Polearm add damage and a quicker recovery with their weapons; Shield holds a shield up longer and covers a little wider; Archery draws a bow faster and aims truer; Riding turns and spurs a horse faster and fights better from the saddle. Leadership leads more soldiers, Tactics improves simulated battles, Pathfinding speeds travel and Trade gives better prices. Every rank helps, the first ones most; none stops mattering before 20. Character & gear: What each attribute and skill does says what yours do now and at the next rank.',
        'Some gear needs Strength or skill before you can use it: the better weapons, shields and armour of the towns (a goal for a developing hero) and the rarest pieces (for an experienced one). The armoury and your Character & gear page say what a piece needs, what you have and how to get there. Ordinary gear needs nothing, and you can spend your points however you like without losing a usable weapon, shield or horse. What counts is your own: points, your origin, the story and training, never a ring or a companion’s help.'
      ]
    },
    gear: {
      id: 'gear',
      stage: 'captain',
      order: 6.5,
      title: 'Your gear',
      body: [
        'You can carry two weapons: equip one as your weapon and another as your second weapon (Carry second, on Character & gear). A battle starts with the one you choose on the sheet; SWITCH (Q) brings the other to hand in a moment, and neither is ready again any sooner for it. A weapon that needs both hands, or a bow, slings your shield on your back until you switch back.',
        'The armoury and your Character & gear page say in words what a piece of gear means for you: what it can’t do, what it needs, what it does less well, and anything you might not expect. You can still buy a piece you can’t use yet, after a second tap.',
        'Look for “Made here” at town armouries and open the gear notes on a soldier’s card to find the local arms.',
        'A piece you don’t yet meet the needs of is never taken from you: it stays on you or in your pack, and in battle it stays with the baggage. A weapon you can’t wield yet gives way to your other one, or to your fists if neither will do, and the battle says so.'
      ]
    },
    tournaments: {
      id: 'tournaments', stage: 'captain', order: 6.8, title: 'Tournaments',
      body: [
        'Each great town holds its own kind of tournament, by its custom. Stonebridge has the standard lists and the mounted lists. Eastwatch has the standard lists and own-arms duels. Hrothgard has heavy weapons. Vessara, Calder and Harrowgate hold archery contests. Merrow and Gullhaven favour own-arms duels.',
        'The board says the rules before you pay: the kit, who may enter, the prizes and the fee. If you can’t enter, it says why and takes nothing.',
        'The standard lists, heavy weapons and the mounted lists lend you their kit. Your own gear stays in your pack. In own-arms duels you fight in your own arms and armour.',
        'The archery contest needs your own bow or crossbow. Shoot from behind the mark for 30 seconds. A far target scores more. Each round you must beat the other archer’s score.',
        'Each opponent has a style: one rushes, one hides behind a shield, one waits for your miss. Your rival keeps their style in every kind of tournament, and has a word for you before and after. A lord may be watching from the stands, and will say what they thought.',
        'Each win in a town is worth less the next time there, in the same kind of tournament. Another town, or another kind, pays in full.',
        'The field is drawn to your level: as you grow, so do the fighters you meet and the scores to beat, up to level 50. The prizes grow with your level too, to five times a beginner’s at level 99.'
      ]
    },
    masters: {
      id: 'masters', stage: 'captain', order: 6.7, title: 'Masters at arms',
      body: [
        'The armoury names the master for a specialist weapon. When you are ready, listen for word at the inn or in the Journal.',
        'Speak to the master, pay for the lesson and try the drill. Rest a day after a failed attempt. You can try again on the same fee.',
        'Choose Practice in a town with a yard to spar, shoot or ride. Practising costs nothing. A master can also return the points you spent for a fee.'
      ]
    },
    trade: {
      id: 'trade',
      stage: 'captain',
      order: 7,
      title: 'Trade and contracts',
      body: [
        'Six goods are cheap where they are plentiful and dear where they are short. Caravans that arrive make a good cheaper; caravans the Reavers rob make it dearer. Market talk on the Trade screen says what moved prices. Each good also says where it is usually dear within two days’ ride: a place worth carrying it to. A market pays a little less than it asks (four-fifths, more with Trade), so buying and selling in one place always loses; a load carried to where the good is short pays, after the food and wages of the road. One route worked over and over tires both markets: prices come back about a tenth of the way each day, so a trader who moves between places earns most. Cargo slows your march.',
        'Every town posts contracts: hunt a marked band, escort a caravan (it only rolls while you ride beside it), or deliver goods or a letter. One contract at a time; each shows its reward, how long the ride is, your odds if there is a fight, and its time limit (set by the ride: a short job gives you a day or two). Failing one costs renown. Finished work wins favour with the town’s kingdom. The world shapes the work: a raid nearby makes a hunt urgent and better paid, a war puts a bigger ambush on an escort and pays for it, a delivery may carry what a town is short of, and a rush job gives less time for more pay. The settlement menu says how much is posted, the Journal lists the work on boards you have read, and a scout tells you the best of it as you ride in.'
      ]
    },
    story: {
      id: 'story',
      stage: 'captain',
      order: 8,
      title: 'Story, reputation and news',
      body: [
        'Four quests lead to the fate of the story’s fort (Greywall, begun in Valedorn). The Journal lists them with the next step in gold, the company chronicle (your own story: who joined, who was promoted, notable battles, who fell, quests done), the happenings you know of and the regional news.',
        'Coming back after a break? The Journal opens with where you stand: your company and its morale, your money and the next wages, food, your contract and its deadline, the story’s next step, a tournament, your oath, a lord’s petition, your fiefs and the mill. A line marked ! needs you soon.',
        'The chronicle keeps the campaign’s milestones for good: quests, holdings, oaths, the mill, tournaments won. Everyday lines (recruits, battles, practice) make way for new ones. Open Milestones under the chronicle to see them all.',
        'Besides the story there are a few small errands, marked as such in the Journal and never needed: your start town’s elder may want to feast a veteran born there; its recruiter can teach you to keep full larders with a quartermaster, and later to fight a dug-in band to a plan; the rival town’s caravan master will start you on a merchant’s first venture; and your kingdom’s envoy has raiders on the border where a watch of its own will ride to your aid.',
        'Things happen in the world as it changes, and the news tells where: a food shortage where grain is dear, Reavers loose in a village’s fields (with a bounty), a militia asking to be drilled where a kingdom is at odds with its neighbours, a courier stuck with a letter, refugees near a war. In that settlement each has a card with one decision, to take part or not, and says what happens if no one helps: grain staying dear, farms plundered, or, if you were asked and rode on, a little reputation. Each lasts a few days and ends once; what your company had a hand in goes into its chronicle. The same thing does not come back to a region for a while, and none of it ever stands in the story’s way.',
        'The great towns each hold a tournament every two weeks, told in the news; entries stay open three days (see Tournaments for the kinds). Eight fighters, three bouts: you fight each one yourself, alone (lent gear stays the lists’; your own can never be lost there). Each round is harder. Entry costs a fee that rises with your renown. The champion wins crowns, renown and the host’s goodwill; the finalist less; falling in the first bout costs a little renown, never your company. Whoever beats you becomes your rival and may turn up in later tournaments, met only in a final. You can enter the same town again only after four weeks, and each win there is worth less than the last. A bout left unfinished counts as lost.',
        'Each kingdom sees you as Friendly, Neutral or Hostile. Helping it raises that; attacking its patrols or caravans lowers it. Friendly gives two extra party slots; Hostile means its patrols hunt you.',
        'Mara, a former imperial scout, may join you after the second quest. After the ending the March goes on: work, trade and the border’s quarrels continue.',
        'Beyond the March, three more companions wait, each in their own land: Sigrun in Hrothgard, Iacopo in Vessara and Livia in Tessaro. Talk to them; each joins after a small errand of their own. With you they take a party slot, eat, draw a weekly wage, fight beside you (wounded, never killed, when they fall), lend a skill while fit and can captain a patrol. Each has a loyalty shown on your Character & gear page, with what they care about. It moves for reasons you can see: paid wages and victories raise it, missed wages and defeats lower it, and so does what you do: Sigrun hates paying Reavers to pass, Iacopo hates a late wage, Livia hates attacks on a kingdom’s patrols and caravans. Unhappy, they warn you and say why; if it goes on, they leave for good, but never without warning.'
      ]
    },
    saving: {
      id: 'saving',
      stage: 'captain',
      order: 9,
      title: 'Saving and settings',
      body: [
        'The game saves itself in this browser after battles and in settlements. Browsers can clear that storage, so use Save & export now and then: the file (or text) also moves your game to another device.',
        'After one visit the game also opens without a connection. A new version is offered on the main menu; nothing changes until you press it, and your save stays.',
        'Settings (⚙, or on the title screen) has text size, music and effects volume, battle size, health bars, reduced effects, and tips. Settings stay on this device and are not part of a save.',
        'Text size (Small, Normal, Large, Larger) makes the game’s text and buttons bigger at once, in menus, on the map and in battle. The page doesn’t pinch-zoom, because pinching belongs to the map and the battlefield, so this is the way to enlarge the text. It doesn’t enlarge the pictures, and it doesn’t follow your phone’s own font size. On a computer, the browser’s zoom (Ctrl + and Ctrl −) also works, up to 150%.'
      ]
    },
    credits: {
      id: 'credits',
      order: 10,
      title: 'Credits',
      body: [
        'Crownless: The Border March. Design, story and code by the game’s developer.',
        'Everything you see is drawn in code, made for this game: the soldiers, towns, battles, the map and the interface. Sound effects and music are synthesized live in your browser.',
        'The lettering is Alegreya and Alegreya Sans, by Juan Pablo del Peral of Huerta Tipográfica, under the SIL Open Font License 1.1.',
        'No other third-party art, music, fonts or libraries are used, and the game loads nothing from other sites.'
      ]
    },
    privacy: {
      id: 'privacy',
      order: 10.5,
      title: 'Privacy',
      body: [
        'The game sends nothing about you or your play to anyone. There are no accounts, no adverts and no counting of visitors.',
        'It keeps on this device, in this browser: your saves, your settings, which hints you have seen, any packs you add, and a copy of the game’s own files so it opens without a connection.',
        'Clearing this site’s data in your browser deletes all of it, your saves too. Save & export first if you want to keep a game.',
        'The site that hosts the game sees your internet address when your browser fetches the files, as any website does. A save or a log leaves this device only when you copy or export it yourself.'
      ]
    },
    rule: {
      id: 'rule',
      stage: 'ruler',
      order: 11,
      title: 'Your realm',
      body: [
        'Hold a fort of your own and you may found a realm there. A fort comes as a grant from your liege, or, with no crown behind you, by retaking one you claim: then it is yours, held of no realm, recognised by nobody, and any realm may besiege it. With 600 renown and 40 soldiers, declare a realm from it on the You page of the Realms, under Your realm. Your holdings go with you; the crown you held them of keeps a claim on each, and has 7 days to accept your realm or go to war. Other realms recognise it or not, by their trust and what their rulers think of you; one that doesn’t may besiege your forts as if at war.',
        'You rule as you ride. Your three officers run the realm by a policy each, set in a line: the steward the taxes on your land (grow, hold or hoard), the marshal its sieges (defend, peace, or expand toward a realm), the chancellor its treaties (accept peace, alliances too, or nothing). Only what needs you comes as a message: a treaty offer and what your chancellor did with it, a lord asking to swear to you, your seat besieged.',
        'Make treaties of your own on the same tab: a truce or peace with a realm at war with you, an alliance against a common enemy, trade or a pact with one at peace. Their ruler answers at once, by their trust in you and what they think of you. You may break a treaty too, but every court hears of it and trusts you less. The old crown answers your realm before it besieges it; land you hold is yours to grant, never your court’s.',
        'Lords who think ill of their own ruler and well of you ask to swear to you: accept and they are your vassals, with their fiefs left behind. You grant them land and summon them to a siege as any ruler does, and they answer by what they think of you. Lords of other realms may found realms of their own too: one with land, men and a grudge against their ruler.'
      ]
    },
    armies: {
      id: 'armies',
      stage: 'lord',
      order: 12,
      title: 'Armies',
      body: [
        'A realm at war raises an army: its marshal calls up to six lords, and each answers by what they think of the ruler. They gather at the realm’s fort nearest the target, and march when half have come, or after a week. On the map an army is one banner with its size. Each lord keeps their own men, and their own losses.',
        'The marshal chooses what it does: besiege a fort, relieve one of its own, raid a village (its prosperity falls, the raiders take a week of its tax, and its lord remembers), chase an enemy army, defend, or fall back. Two armies that meet fight it out. The beaten one falls back, or breaks up if it lost half its strength, and some of its lords are taken. Only an army can take a capital; then the ruler moves to their next holding, and a realm that holds nothing is gone.',
        'An army eats. In its own land it fills its stores; in enemy land it forages, and the villages it passes suffer; with nothing to forage and no food left, its men desert, from the furthest first. It costs its realm a crown a soldier a week, and an unpaid army breaks up after a week. After a month in the field it goes home.',
        'As a vassal you are summoned: the You page of the Realms shows the army, with a button to ride to its banner. Near its banner you ride with it, and its battles are yours: both armies’ lords ride into the field. As a ruler, raise your own army on the You page, under Your realm: your lords ride with you, and you give the orders: besiege or raid a place, ride with you, or go home.'
      ]
    },
    houses: {
      id: 'houses',
      stage: 'lord',
      order: 13,
      title: 'Houses',
      body: [
        'Every lord belongs to a house: their parents, children and siblings, under the eldest’s name. A house keeps its name and its people even when it loses all its land. Lords think of a house as of its people, and also remember what was done to the house itself. Once you hold land you found a house of your own, in your name; rename it on the People page.',
        'A marriage joins two houses. Propose one from the People page (Ask…, then Propose marriage): the one you ask answers by what they think of you and your house, what the match is worth to their house, and the dowry you offer. They give their reasons. Married, you share each other’s claims, and the two houses are allies: each answers the other’s call more readily. Your spouse may ride with you or run one of your holdings, and may refuse. After 90 days either of you may end the marriage, and the houses become rivals. Lords marry among themselves too.',
        'Lords can die: now and then of wounds after a lost battle (you never do). Their land and office pass by their realm’s law: to the eldest child, to the kin the lords think best of, or to the council’s choice. A close second keeps a claim, and may raise a faction. With no heir, the crown takes the land and grants it. A claim outlives the one who held it: it passes to the heir or the house, and a claimant may petition their liege to restore what the crown holds.'
      ]
    }
  };

  C.tips = {
    // P17-11: thirty cards gone through (the table is in docs/PHASE-17-PLAN.md, P17-11).
    // Money, food and danger.
    lowFood: { id: 'lowFood', few: true, taught: ['hunger'], on: 'map', when: 'lowFood', help: 'party', title: 'Food', text: 'Less than two days of food is left. Hungry soldiers lose heart and may leave. Towns and villages sell it.' },
    wages: { id: 'wages', few: true, taught: ['wages'], on: 'map', when: 'payday', help: 'party', title: 'Payday', text: 'Your soldiers are paid every seven days, and payday is near. Unpaid soldiers lose heart and may leave. The Journal shows what you owe.' },
    bands: { id: 'bands', few: true, taught: ['foe'], on: 'map', when: 'foeInSight', help: 'map', title: 'Enemies in sight', text: 'There are enemies near. Tap a band to see who they are and your chances. You may ride around them.' },
    choice: { id: 'choice', few: true, taught: ['choice'], on: 'encounter', when: 'mayChoose', help: 'battle', title: 'Fight, or leave it to others', text: 'Attack: you fight it yourself. Auto-resolve: your captain-at-arms does, at the chances on its button.' },
    wounded: { id: 'wounded', few: true, taught: ['wound'], on: 'map', when: 'wounded', help: 'party', title: 'Wounded soldiers', text: 'The wounded miss fights for about two days. A town is the safest place to heal.' },
    captured: { id: 'captured', few: true, on: 'result', when: 'captured', help: 'start', title: 'Captured', text: 'A lost battle costs some crowns and gear, never the game. You are let go near a town or village. Rest, hire and try again.' },
    siege: { id: 'siege', few: true, on: 'siegeAlarm', help: 'lands', title: 'Under siege', text: 'Ride back and fight beside your fort, or leave it to the one who runs it. They hold while the food lasts.' },
    // The road and the town.
    save: { id: 'save', on: 'map', when: 'secondDay', help: 'saving', title: 'Saving', text: 'The game saves itself in this browser. Browsers can lose it, so keep a copy now and then: Settings, then Save & export.' },
    speed: { id: 'speed', taught: ['pace'], on: 'map', needs: ['#speedBtn', '#waitBtn'], when: 'originDone', help: 'map', title: 'Map speed', text: 'The ▶ button sets how fast time runs on the map. Wait lets hours or days pass at once.' },
    points: { id: 'points', on: 'map', needs: ['#campaignDock [data-dock="hero"]'], when: 'points', help: 'party', title: 'Points to spend', text: 'You have points to spend on yourself. Open Hero, then Character & gear: it says what each one does before you choose.' },
    hire: { id: 'hire', taught: ['hire'], on: 'settlement', when: 'canHire', help: 'party', title: 'Soldiers for hire', text: 'You ride alone, and there are men for hire here. Each card says what he is good at, his price and his weekly wage.' },
    trade: { id: 'trade', on: 'trade', help: 'trade', title: 'The market', text: 'Goods are cheap where there are many, and dear where there are few. Buy low, sell in another town. Cargo slows you down.' },
    contracts: { id: 'contracts', taught: ['job', 'board'], on: 'contracts', when: 'mayWork', help: 'trade', title: 'Contracts', text: 'Each job says how far, how long, what it pays and your chances. You can hold one at a time, and failing costs renown.' },
    character: { id: 'character', taught: ['wear'], on: 'character', help: 'party', title: 'Character and gear', text: 'Put on what you find or buy: each piece says if it is better. Soldiers who have earned it can be upgraded here.' },
    journal: { id: 'journal', taught: ['become', 'road'], on: 'journal', when: 'onTheirOwn', help: 'story', title: 'The Journal', text: 'It says what you could become, from captain to ruler, and marks a road on the map. First steps can be read again here.' },
    beyond: { id: 'beyond', on: 'map', when: 'awayFromHome', help: 'lands', title: 'A new land', text: 'This land has its own crown, troops and prices. Its capital has work for you. Centre brings the map back to you.' },
    // The fight.
    fight: { id: 'fight', taught: ['attack', 'block'], on: 'battle', when: 'facingFoes', shortTouch: 'Walk with the stick. ATTACK strikes, and BLOCK raises your guard.', shortKeys: '{walkKeys} walks, {k:attack} strikes, and {k:block} raises your guard.', help: 'fighting', title: 'Fighting', textTouch: 'Walk with the stick. ATTACK strikes, and BLOCK raises your guard.', textKeys: '{walkKeys} walks, {k:attack} strikes, and {k:block} raises your guard.' },
    orders: { id: 'orders', taught: ['order'], on: 'battle', when: 'menToLead', shortTouch: 'ORDERS tells your men to hold, charge or follow.', shortKeys: 'Your men: {k:hold} to hold, {k:charge} to charge, {k:follow} to follow.', help: 'battle', title: 'Orders', textTouch: 'ORDERS tells your men to hold, charge or follow.', textKeys: 'Your men: {k:hold} to hold, {k:charge} to charge, {k:follow} to follow.' },
    parry: { id: 'parry', taught: ['parry'], on: 'battle', when: 'blocked', short: 'Blocked! Raise your guard just as a blow lands to turn it aside.', help: 'fighting', title: 'The parry', text: 'Raise your guard just as a blow lands, and you turn it aside.' },
    overview: { id: 'overview', taught: ['command'], on: 'battle', needs: ['#mapBtn'], when: 'wideField', shortTouch: 'MAP shows the whole field. The fight stops while you look.', shortKeys: '{k:overview} shows the whole field. The fight stops while you look.', help: 'battle', title: 'The whole field', textTouch: 'MAP shows the whole field. The fight stops while you look.', textKeys: '{k:overview} shows the whole field. The fight stops while you look.' },
    prepare: { id: 'prepare', on: 'prepare', needs: ['#prepPanel .prepPresets'], help: 'battle', title: 'Prepare for battle', text: 'Balanced suits most fights: just press Fight. Defensive and Aggressive start differently. Custom lets you place each group yourself.' },
    draw: { id: 'draw', on: 'battle', shortTouch: 'Your bow: {hold:draw} ATTACK to draw, {let:draw} to loose.', shortKeys: 'Your bow: {hold:draw} {k:attack} or the left button to draw, {let:draw} to loose.', when: 'bowInHand', help: 'archery', title: 'Drawing a bow', textTouch: '{Hold:draw} ATTACK to draw, {let:draw} to loose.', textKeys: '{Hold:draw} {k:attack} or the left button to draw, {let:draw} to loose.' },
    whiff: { id: 'whiff', on: 'battle', short: 'A miss costs time: step in close before you swing.', when: 'whiff', help: 'fighting', title: 'A miss costs time', text: 'A swing that hits nobody takes longer to recover. Step in close first.' },
    shieldPressure: { id: 'shieldPressure', on: 'battle', short: 'His guard is broken: strike while the shield is down.', when: 'shieldPressure', help: 'fighting', title: 'Shields give way', text: 'Enough blows break a shield’s guard. Strike while it is down.' },
    switch: { id: 'switch', on: 'battle', shortTouch: 'Tap the badge on ATTACK for your other weapon.', shortKeys: 'Press {k:switch} for your other weapon.', when: 'secondWeapon', help: 'fighting', title: 'Your second weapon', textTouch: 'Tap the badge on ATTACK for your other weapon. It takes a moment.', textKeys: '{k:switch} brings your other weapon to hand. It takes a moment.' },
    riders: { id: 'riders', on: 'battle', short: 'Riders turn wide: step aside, and strike as they pass.', when: 'riders', help: 'horseback', title: 'Riders turn slowly', text: 'A horse turns wide. Step aside as a rider comes, and strike as it passes.' },
    // Lords, land and crowns.
    ransom: { id: 'ransom', on: 'ransom', help: 'lands', title: 'A ransom', text: 'The lord you beat is your prisoner. Take the ransom, hold them longer, or let them go: that wins renown, and they remember it.' },
    allegiance: { id: 'allegiance', on: 'contracts', when: 'mayServe', help: 'lands', title: 'Service and fealty', text: 'This court hires companies by the month, paid weekly. Serve it well and you may swear fealty. Each card says what will change.' },
    grant: { id: 'grant', on: 'grant', help: 'lands', title: 'A grant of land', text: 'Your liege offers you land. It runs itself, with one line of news a week. Decline, and someone else gets it.' },
    petition: { id: 'petition', on: 'realm', when: 'petition', help: 'lands', title: 'A petition', text: 'A lord asks you a favour, for a reward, by a set day. Answer on the People page. They remember either way.' },
    army: { id: 'army', on: 'map', when: 'summoned', help: 'armies', title: 'Summoned to the army', text: 'Your liege calls you to the army. Its banner is on the map. Ride to it: near it, its battles are yours too.' },
    houses: { id: 'houses', on: 'realm', when: 'lordsTab', help: 'houses', title: 'Lords and houses', text: 'Every lord belongs to a house, and remembers what was done to their kin. Ask… opens what you can do with a lord.' },
    rule: { id: 'rule', on: 'realm', when: 'ruleTab', help: 'rule', title: 'Your realm', text: 'Your officers run your realm by the policy you give each of them here. Lords who ask to swear to you wait here too.' }
  };
})(typeof window !== 'undefined' ? window : globalThis);
