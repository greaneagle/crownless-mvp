/* Crownless content: remarks (P13-07, D-P13m; the companions' voices P13-08). Plain classic script; no
 * modules, no fetch.
 * A companion's or a soldier's line, said when something really happens. When an event fires
 * (js/story.js `remark`), at most one line is said: in the message line with the speaker's name,
 * and the chronicle keeps it. Each line rests `cooldown` days (7 if not given) after it is said, and a
 * speaker says at most one a day.
 *   who       a companion id (data/companions.js), or 'soldier' (the longest-serving fit soldier)
 *   on        bandits_beaten, kingdom_attacked, toll_paid, toll_refused, caravan_saved, paid, unpaid
 *             (the retinue's events; toll_refused: Reavers wanting a toll sent off), battle_won,
 *             battle_lost, soldier_fell, place_reached, tourney, sold_gain, sold_loss (your own sale at a
 *             market, a tenth or more over what the goods cost you, or under it: one word a visit),
 *             road_quiet (a new day on the road, and nobody has spoken for three days)
 *   match     optional: the event's own facts. place_reached { place } (one place or a list),
 *             tourney { place, result: champion | final | out }, battle_won and battle_lost
 *             { kind: bandit | patrol | lord … }. A place may be a story role ('@home').
 *   when      optional story conditions (js/story.js), as in dialogue
 *   text      the words; placeholders as in dialogue ({veteran}, {fallen}, {lastPlace}, {companion},
 *             {lord}, {region}, {name} …)
 *   cooldown  days before this line can be said again: 7 or more (P13-V: no line twice in a week)
 * P13-08's voices: Sigrun is blunt and keeps count of raiders; Iacopo is dry and counts coin; Livia is
 * kind and plain, a medic who minds the roads and the people on them; Mara is quiet and watchful, and
 * remembers the empire. Warmth and dry humour, never against a loss. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  var R = {};
  /** One line: id, who, on, text, and any of match, when, cooldown. */
  function L(id, who, on, text, more) {
    var r = { id: id, who: who, on: on, text: text };
    for (var k in more || {}) r[k] = more[k];
    R[id] = r;
  }
  // Mara knew these towns when the empire still held them (the Aurelian Remnant's lands).
  var EMPIRE = ['eastwatch', 'castra_nova', 'calvinum', 'tessaro', 'redfield', 'saltmere', 'dunmarsh'];

  // ---- Soldiers ----
  L('soldier_won', 'soldier', 'battle_won', 'We held, captain. They will sing about this in every tavern.');
  L('soldier_won2', 'soldier', 'battle_won', 'Still standing, all of us who could. A good day.');
  L('soldier_won3', 'soldier', 'battle_won', '{veteran} says that was the cleanest fight in a month. High praise, from them.', { when: { soldiers: 3 } });
  L('soldier_lost', 'soldier', 'battle_lost', 'We live to fight again, captain. That is something.');
  L('soldier_lost2', 'soldier', 'battle_lost', 'We got our wounded out. That counts for more than the field.');
  L('soldier_fell', 'soldier', 'soldier_fell', '{fallen} stood with us to the end. I will drink to them tonight.');
  L('soldier_fell2', 'soldier', 'soldier_fell', 'We buried {fallen} where the ground was soft. They would have liked the view.');
  L('soldier_paid', 'soldier', 'paid', 'Coin on time again. The lads noticed, captain.', { cooldown: 28 });
  L('soldier_unpaid', 'soldier', 'unpaid', 'No pay this week. The talk round the fire is getting sharp.');
  L('soldier_town', 'soldier', 'place_reached', 'A roof and a hot meal. I could weep.', { cooldown: 28 });
  L('soldier_town2', 'soldier', 'place_reached', 'Walls, a well and somebody else\u2019s cooking. That is all I ask of a place.', { cooldown: 28 });
  L('soldier_town3', 'soldier', 'place_reached', 'New faces, same mud. Still, it is good to set the pack down.', { cooldown: 28 });
  L('soldier_town4', 'soldier', 'place_reached', 'I hear the ale here is honest. I mean to find out, captain.', { cooldown: 28 });
  L('soldier_town5', 'soldier', 'place_reached', 'They looked us over at the gate. We must look like trouble. I liked it.', { cooldown: 28 });

  // ---- Sigrun Ashfoot: blunt; raiders burned her steading ----
  L('sigrun_bandits', 'sigrun', 'bandits_beaten', 'One band fewer on the roads. Good. There are always more.');
  L('sigrun_bandits2', 'sigrun', 'bandits_beaten', 'That is for the steading. And there is a long count still to go.');
  L('sigrun_bandits3', 'sigrun', 'bandits_beaten', 'They ran like hares at the end. Raiders always do, when someone stands.');
  L('sigrun_bandits4', 'sigrun', 'bandits_beaten', 'I took a good knife off their leader. He will not be needing it.', { cooldown: 14 });
  L('sigrun_won', 'sigrun', 'battle_won', 'Done. Now we eat.');
  L('sigrun_won2', 'sigrun', 'battle_won', 'You fought well, {name}. In the clans they would give you a name for it.');
  L('sigrun_won3', 'sigrun', 'battle_won', 'A clean fight. My father would have liked you.');
  L('sigrun_lost', 'sigrun', 'battle_lost', 'We lost. We learn. Next time I scout the ground first.');
  L('sigrun_lost2', 'sigrun', 'battle_lost', 'Get the wounded on the carts. Talk later.');
  L('sigrun_lost3', 'sigrun', 'battle_lost', 'There is no shame in living through a bad day. Only in not learning from it.');
  L('sigrun_fell', 'sigrun', 'soldier_fell', '{fallen} did not step back. In the clans we would sing for them. I will, tonight.');
  L('sigrun_fell2', 'sigrun', 'soldier_fell', 'I will carve a mark for {fallen} on my bow. It has room for more than I would like.');
  L('sigrun_home', 'sigrun', 'place_reached', 'Hrothgard. Smell that? Pine smoke and fish. Home.', { match: { place: 'hrothgard' }, cooldown: 20 });
  L('sigrun_home2', 'sigrun', 'place_reached', 'My cousins will want to wrestle you, {name}. Let them win. It saves a lot of trouble.', { match: { place: 'hrothgard' }, cooldown: 30 });
  L('sigrun_toll', 'sigrun', 'toll_paid', 'You paid them. Now they will buy more spears and do it to the next carter.');
  L('sigrun_toll2', 'sigrun', 'toll_paid', 'I will not pretend I liked that, captain.');
  L('sigrun_refused', 'sigrun', 'toll_refused', 'Hah. Did you see their faces? That is the right price for a raider.');
  L('sigrun_refused2', 'sigrun', 'toll_refused', 'They wanted coin and got a look at our steel instead. Better.');
  L('sigrun_caravan', 'sigrun', 'caravan_saved', 'The carters can keep their thanks. The raiders who missed them are what I count.');
  L('sigrun_caravan2', 'sigrun', 'caravan_saved', 'Safe in, every wagon. That is a good day on the road.');
  L('sigrun_unpaid', 'sigrun', 'unpaid', 'I do not need much, captain. But I do need it.');
  L('sigrun_unpaid2', 'sigrun', 'unpaid', 'A late wage again. I am still here. Do not make me think about why.', { cooldown: 10 });
  L('sigrun_attacked', 'sigrun', 'kingdom_attacked', 'Soldiers of a crown. I hope you know why we fought them, because I am not sure I do.');
  L('sigrun_tourney', 'sigrun', 'tourney', 'You won. I shouted your name until my throat went. Do not tell anyone.', { match: { result: 'champion' } });
  L('sigrun_tourney2', 'sigrun', 'tourney', 'Second. In the clans we carve only the winner\u2019s name. I will remember yours anyway.', { match: { result: 'final' } });
  L('sigrun_tourney3', 'sigrun', 'tourney', 'You lost. Good. Now you know what to mend. I counted three things.', { match: { result: 'out' }, cooldown: 30 });

  // ---- Iacopo Lanza: dry; a captain of the League who counts coin ----
  L('iacopo_paid', 'iacopo', 'paid', 'Paid to the day. You would be surprised how rare that is, captain.', { cooldown: 21 });
  L('iacopo_paid2', 'iacopo', 'paid', 'My creditors in Vessara thank you. They do not know your name, but they thank you.', { cooldown: 21 });
  L('iacopo_paid3', 'iacopo', 'paid', 'Another week, another purse. I could get used to an honest employer.', { cooldown: 21 });
  L('iacopo_unpaid', 'iacopo', 'unpaid', 'My purse is light, captain, and my patience is lighter.');
  L('iacopo_unpaid2', 'iacopo', 'unpaid', 'I have left better captains for less. I say it only so you know.', { cooldown: 10 });
  L('iacopo_unpaid3', 'iacopo', 'unpaid', 'When the chest fills, remember who stood by you while it was empty.', { cooldown: 10 });
  L('iacopo_won', 'iacopo', 'battle_won', 'Clean work. If the League fought like this, I would still have my commission.');
  L('iacopo_won2', 'iacopo', 'battle_won', 'Count the loot before the carters do, captain. Trust me on this.');
  L('iacopo_won3', 'iacopo', 'battle_won', 'A good day. Bolts recovered: most. Dignity recovered: all of it.');
  L('iacopo_won_lord', 'iacopo', 'battle_won', 'Beating a lord is good. A lord who can pay a ransom is better.', { match: { kind: 'lord' }, cooldown: 14 });
  L('iacopo_lost', 'iacopo', 'battle_lost', 'Well. Even the best crossbow misses on a wet day.');
  L('iacopo_lost2', 'iacopo', 'battle_lost', 'I have seen worse routs. I led one, once. We came back from it.');
  L('iacopo_lost3', 'iacopo', 'battle_lost', 'We are alive and we can be paid. That is most of what matters.');
  L('iacopo_fell', 'iacopo', 'soldier_fell', '{fallen} kept the line when it mattered. I will see their share goes to their kin.');
  L('iacopo_fell2', 'iacopo', 'soldier_fell', 'No jokes tonight. {fallen} was a good soldier.');
  L('iacopo_home', 'iacopo', 'place_reached', 'Vessara. Keep your purse close and your hood up. I owe money on three of these streets.', { match: { place: 'vessara' }, cooldown: 20 });
  L('iacopo_home2', 'iacopo', 'place_reached', 'Home. Every bell here rings for a debt. Mostly mine.', { match: { place: 'vessara' }, cooldown: 30 });
  L('iacopo_toll', 'iacopo', 'toll_paid', 'A toll is just a price. I have paid worse ones to bankers.');
  L('iacopo_toll2', 'iacopo', 'toll_paid', 'Cheaper than a fight, captain. Not cheaper than a better road.', { cooldown: 10 });
  L('iacopo_refused', 'iacopo', 'toll_refused', 'You saved us the toll. I will think of it as a small raise.');
  L('iacopo_refused2', 'iacopo', 'toll_refused', 'They wanted coin. They got a lesson in arithmetic instead: there were more of us.');
  L('iacopo_caravan', 'iacopo', 'caravan_saved', 'A full wagon in safe hands. That is the whole of trade, really.');
  L('iacopo_caravan2', 'iacopo', 'caravan_saved', 'The merchants will remember us. Merchants remember everything with a price on it.');
  L('iacopo_bandits', 'iacopo', 'bandits_beaten', 'Raiders never carry enough coin to make it worth the bolts. We do it anyway.');
  L('iacopo_attacked', 'iacopo', 'kingdom_attacked', 'A crown remembers who drew on its men. I hope the price of that was in the plan.');
  L('iacopo_tourney', 'iacopo', 'tourney', 'Champion! I put a little on you. A little more than a little.', { match: { result: 'champion' } });
  L('iacopo_tourney2', 'iacopo', 'tourney', 'Out in the lists. I bet on the other fellow, captain. Do not ask me why I am cheerful.', { match: { result: 'out' }, cooldown: 30 });
  L('iacopo_tourney3', 'iacopo', 'tourney', 'Second place pays, captain. First place pays, and then everyone wants a drink.', { match: { result: 'final' } });

  // ---- Livia Corvo: kind and plain; a medic who minds the roads ----
  L('livia_caravan', 'livia', 'caravan_saved', 'Those carters will get home tonight. That is what a company is for.');
  L('livia_caravan2', 'livia', 'caravan_saved', 'Did you see the boy on the last wagon? He waved the whole way in.');
  L('livia_caravan3', 'livia', 'caravan_saved', 'Bread will be cheaper where that grain lands. Nobody will know we did it. Good.');
  L('livia_bandits', 'livia', 'bandits_beaten', 'The road is safer tonight. Someone will walk it tomorrow without looking over their shoulder.');
  L('livia_bandits2', 'livia', 'bandits_beaten', 'I patched two of them too. Even raiders bleed red.', { cooldown: 14 });
  L('livia_won', 'livia', 'battle_won', 'Bring the wounded to me first, then celebrate.');
  L('livia_won2', 'livia', 'battle_won', 'Nobody needs my needle tonight. That is my favourite kind of victory.');
  L('livia_won3', 'livia', 'battle_won', 'You kept them together, {name}. That is what keeps them alive.');
  L('livia_lost', 'livia', 'battle_lost', 'Everyone who can walk, help someone who cannot. We go together.');
  L('livia_lost2', 'livia', 'battle_lost', 'We will mend. People do. Give them a few days and a fire.');
  L('livia_lost3', 'livia', 'battle_lost', 'It was a hard day. You were not wrong to fight, captain. Only unlucky.');
  L('livia_fell', 'livia', 'soldier_fell', 'I could not save {fallen}. I tried. I want you to know I tried.');
  L('livia_fell2', 'livia', 'soldier_fell', '{fallen} asked me to tell their family they were not afraid. I will write tonight.');
  L('livia_home', 'livia', 'place_reached', 'Tessaro. I was born two streets from that well. Nothing here has changed, and everything has.', { match: { place: 'tessaro' }, cooldown: 20 });
  L('livia_home2', 'livia', 'place_reached', 'My mother still lives here. Please do not mention the legion if we meet her.', { match: { place: 'tessaro' }, cooldown: 30 });
  L('livia_toll', 'livia', 'toll_paid', 'Better coin than blood. I have stitched up enough proud men who would not pay.');
  L('livia_toll2', 'livia', 'toll_paid', 'I do not blame you. I only wish the next carter had a company with them too.', { cooldown: 10 });
  L('livia_refused', 'livia', 'toll_refused', 'They ran, and nobody bled. That is the best way to win.');
  L('livia_attacked', 'livia', 'kingdom_attacked', 'Those were soldiers of a crown, captain. Somebody\u2019s sons. I hope we had cause.');
  L('livia_attacked2', 'livia', 'kingdom_attacked', 'I left the legion for doing this to people. Do not make me leave you for it.', { cooldown: 14 });
  L('livia_unpaid', 'livia', 'unpaid', 'I can wait for my wage. Can the soldiers? Some of them send it home.');
  L('livia_paid', 'livia', 'paid', 'My wage goes to a herb-woman in Tessaro. Good medicine is dear.', { cooldown: 28 });
  L('livia_tourney', 'livia', 'tourney', 'You won, and you still have all your fingers. I am very pleased on both counts.', { match: { result: 'champion' } });
  L('livia_tourney2', 'livia', 'tourney', 'You came so far. Sit down, drink some water, and let me look at that hand.', { match: { result: 'final' } });
  L('livia_tourney3', 'livia', 'tourney', 'Nothing broken that I can see, except perhaps your mood. That mends too.', { match: { result: 'out' }, cooldown: 30 });

  // ---- Mara: quiet and watchful; a scout of the old empire ----
  L('mara_won', 'mara', 'battle_won', 'Clean work. The old legions fought no better.');
  L('mara_won2', 'mara', 'battle_won', 'I counted their scouts. All accounted for. We can sleep.');
  L('mara_won3', 'mara', 'battle_won', 'You read the ground well, {name}. Somebody taught you, or you are lucky. Either will do.');
  L('mara_lost', 'mara', 'battle_lost', 'We pull back, we watch, we come again. That is how the old wars were won.');
  L('mara_lost2', 'mara', 'battle_lost', 'I should have seen them sooner. Next time I will.');
  L('mara_fell', 'mara', 'soldier_fell', '{fallen} held the line. The legions had a word for that. I will say it for them tonight.');
  L('mara_fell2', 'mara', 'soldier_fell', 'I will remember {fallen}. Somebody should, and I am good at remembering.');
  L('mara_empire', 'mara', 'place_reached', 'The empire built that wall. You can tell: it is still standing.', { match: { place: EMPIRE }, cooldown: 14 });
  L('mara_empire2', 'mara', 'place_reached', 'I carried dispatches through here when the eagles still flew. It was louder then, and poorer, and prouder.', { match: { place: EMPIRE }, cooldown: 14 });
  L('mara_empire3', 'mara', 'place_reached', 'Do not call it a remnant in their hearing. They still call it the empire.', { match: { place: EMPIRE }, cooldown: 14 });
  L('mara_toll', 'mara', 'toll_paid', 'Paid. Fine. I marked where they camp, in case you change your mind.');
  L('mara_refused', 'mara', 'toll_refused', 'They counted us and chose the road home. Wise of them.');
  L('mara_caravan', 'mara', 'caravan_saved', 'The road from here was quiet all the way. I made sure of it.');
  L('mara_bandits', 'mara', 'bandits_beaten', 'In the old days the legions kept these roads. Now somebody has to.');
  L('mara_unpaid', 'mara', 'unpaid', 'I have gone hungry for worse captains. I would rather not for a good one.');
  L('mara_tourney', 'mara', 'tourney', 'The old champions had their names cut in stone. Yours will be sung in taverns. It lasts about as long.', { match: { result: 'champion' } });
  L('mara_tourney2', 'mara', 'tourney', 'The winner had been watching you all day. Next time, watch them.', { match: { result: 'final' } });
  L('mara_tourney3', 'mara', 'tourney', 'It was over quickly. Good scouts have bad days too.', { match: { result: 'out' }, cooldown: 30 });

  // ---- Between companions, when two ride together ----
  L('sigrun_on_iacopo', 'sigrun', 'battle_won', 'Iacopo hid behind the wagon again. Says it is the best spot for a crossbow. I say it is the best spot for Iacopo.', { when: { companion: 'iacopo', is: 'fit' }, cooldown: 14 });
  L('iacopo_on_sigrun', 'iacopo', 'bandits_beaten', 'Sigrun is counting again. She has a number, you know. She will not tell me what it is.', { when: { companion: 'sigrun', is: 'fit' }, cooldown: 14 });
  L('livia_on_sigrun', 'livia', 'battle_won', 'Sigrun has a cut on her arm she thinks I did not see. I always see.', { when: { companion: 'sigrun', is: 'fit' }, cooldown: 14 });
  L('livia_on_iacopo', 'livia', 'paid', 'Iacopo hummed the whole morning. A paid Iacopo is a tuneful Iacopo.', { when: { companion: 'iacopo', is: 'fit' }, cooldown: 21 });
  L('mara_on_livia', 'mara', 'battle_lost', 'Livia worked through the night. Let her sleep in the cart tomorrow, captain.', { when: { companion: 'livia', is: 'fit' }, cooldown: 14 });
  L('iacopo_on_mara', 'iacopo', 'battle_won', 'Mara saw them coming an hour before I did. Very unsettling. Very useful.', { when: { companion: 'mara', is: 'fit' }, cooldown: 14 });
  L('sigrun_on_livia', 'sigrun', 'soldier_fell', 'Livia did all she could for {fallen}. Tell her so. She will not believe it from me.', { when: { companion: 'livia', is: 'fit' }, cooldown: 10 });
  L('mara_on_sigrun', 'mara', 'toll_refused', 'Sigrun was ready to charge them. I think she is disappointed they ran.', { when: { companion: 'sigrun', is: 'fit' }, cooldown: 14 });

  // ---- Trade and the quiet road (P13-14): a sale of your own, and days when nothing happens ----
  L('soldier_sold', 'soldier', 'sold_gain', 'We guard a cart and the cart pays us. Best war I was ever in.', { cooldown: 28 });
  L('soldier_sold2', 'soldier', 'sold_gain', 'Heavier going in than coming out, and the purse the other way round. Good.', { cooldown: 28 });
  L('soldier_sold3', 'soldier', 'sold_gain', 'If this keeps up, captain, they will call us merchants. I have been called worse.', { cooldown: 28 });
  L('soldier_loss', 'soldier', 'sold_loss', 'All that way to sell it for less. I will not tell the others if you do not.', { cooldown: 28 });
  L('soldier_road', 'soldier', 'road_quiet', 'Days now, and not one blade drawn. I could learn to like this.', { cooldown: 28 });
  L('soldier_road2', 'soldier', 'road_quiet', 'My boots have seen more of this realm than its lords have.', { cooldown: 28 });
  L('soldier_road3', 'soldier', 'road_quiet', '{veteran} has started on the same three stories again. Please, captain, find us a town.', { cooldown: 28 });
  L('soldier_road4', 'soldier', 'road_quiet', 'Quiet road. I keep waiting for the bad part, and it keeps not coming.', { cooldown: 28 });
  L('iacopo_sold', 'iacopo', 'sold_gain', 'Bought low, sold high. Wars are fought for less, and usually by people who cannot count.', { cooldown: 28 });
  L('iacopo_sold2', 'iacopo', 'sold_gain', 'That is a proper margin. My old paymaster would have wept, and then taxed it.', { cooldown: 28 });
  L('iacopo_sold3', 'iacopo', 'sold_gain', 'You have the knack, captain. Never tell a buyer what you paid. Never tell me, either.', { cooldown: 28 });
  L('iacopo_sold4', 'iacopo', 'sold_gain', 'A good sale is like a good shot. You wait, you breathe, and you do not look pleased.', { cooldown: 28 });
  L('iacopo_loss', 'iacopo', 'sold_loss', 'We sold at a loss. I am told it builds character. I have never seen it build anything else.', { cooldown: 28 });
  L('iacopo_loss2', 'iacopo', 'sold_loss', 'Next time we ask the price before we load the cart. I say this with love.', { cooldown: 28 });
  L('iacopo_road', 'iacopo', 'road_quiet', 'No raiders, no tolls, no heroics. At last, a road run like a business.', { cooldown: 28 });
  L('iacopo_road2', 'iacopo', 'road_quiet', 'I have been counting milestones. We owe the cobbler more than we owe anyone.', { cooldown: 28 });
  L('iacopo_road3', 'iacopo', 'road_quiet', 'In Vessara they say a quiet road is only a debt not yet called in. Cheerful people.', { cooldown: 28 });
  L('livia_sold', 'livia', 'sold_gain', 'Somebody here needed that more than the last town did. That is the part of trade I like.', { cooldown: 28 });
  L('livia_sold2', 'livia', 'sold_gain', 'A fair sale, and nobody hurt. I wish all our days paid like this one.', { cooldown: 28 });
  L('livia_loss', 'livia', 'sold_loss', 'So we lost a little coin. Somebody got a bargain today. Let them have it.', { cooldown: 28 });
  L('livia_road', 'livia', 'road_quiet', 'I have not opened my satchel in days. Let us keep it that way.', { cooldown: 28 });
  L('livia_road2', 'livia', 'road_quiet', 'There is feverfew along this verge. Give me a moment, {name}. It costs nothing but the stooping.', { cooldown: 28 });
  L('livia_road3', 'livia', 'road_quiet', 'People wave at us now. They used to hide the children. It is a small thing, but I count it.', { cooldown: 28 });
  L('sigrun_sold', 'sigrun', 'sold_gain', 'More coin than we came with, and no one had to bleed for it. Strange. Not bad.', { cooldown: 28 });
  L('sigrun_sold2', 'sigrun', 'sold_gain', 'In the clans we trade fish for iron. You would do well there. You have the face for it.', { cooldown: 28 });
  L('sigrun_loss', 'sigrun', 'sold_loss', 'A bad trade. A bad hunt is worse. We still have supper.', { cooldown: 28 });
  L('sigrun_road', 'sigrun', 'road_quiet', 'Too quiet. Either the raiders have learned, or they are watching someone richer.', { cooldown: 28 });
  L('sigrun_road2', 'sigrun', 'road_quiet', 'I slept through the night. The whole night. Do not tell Hrothgard I have gone soft.', { cooldown: 28 });
  L('sigrun_road3', 'sigrun', 'road_quiet', 'Good walking. My grandmother said a road tells you things if you do not talk over it.', { cooldown: 28 });
  L('mara_sold', 'mara', 'sold_gain', 'The old empire ran on wagons, not eagles. You understand that better than some emperors did.', { cooldown: 28 });
  L('mara_sold2', 'mara', 'sold_gain', 'You sold well. Two people in that market were counting your coins. I was counting them.', { cooldown: 28 });
  L('mara_loss', 'mara', 'sold_loss', 'The price was better elsewhere. I will ask on the road next time. People tell scouts things.', { cooldown: 28 });
  L('mara_road', 'mara', 'road_quiet', 'No tracks but ours and the carters\u2019. This is what the roads were built for.', { cooldown: 28 });
  L('mara_road2', 'mara', 'road_quiet', 'I look at the treeline every hour. Nothing. I will look again in an hour.', { cooldown: 28 });
  L('mara_road3', 'mara', 'road_quiet', 'I used to ride this fast with bad news. It is pleasant to carry none.', { cooldown: 28 });

  C.remarks = R;
})(typeof window !== 'undefined' ? window : globalThis);
