/* Crownless content: quests. Plain classic script; no modules, no fetch.
 * Read by the story interpreter (js/story.js). A quest starts from a dialogue effect
 * ({ start: 'q1' }) and walks through its stages; each stage has a journal line and triggers:
 *   on: [{ event, match?, if?, do }]   — event: battle | enter | recruit | trade | contract | talk | parley
 * Triggers move the quest on with { stage: 'id' } or close it with { complete: 'q1' } / { fail: 'q1' }.
 * rewards are paid on completion: { gold, renown, xp, rep: { faction: n } }.
 * side: true marks an errand (V2-Q): optional, small, built on the new systems.
 * GDD §4: four story quests; the stage triggers are authored with each quest (Gate D 4.8–4.12). */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.quests = {
    // P13-04 (docs/PHASE-13-PLAN.md, D-P13a–g): the guided opening. A new game begins with it (`common`)
    // in your realm's village (`@start`): a carter is missing, the witness saw where he was taken, and
    // the giver pays for two more men. The ride to the hideout is leashed, the fight there is the first
    // fight (a tutorial: one button, two steps, the steps taught one by one, a loss sets you back whole; the witness offers a drill first, P17-08), and the
    // freed driver hands over the sealed letter that starts Q1. P17-06: the giver comes to you, the
    // witness joins when you have talked, and the ride shows you the land (`look`); `gift`: the robbers'
    // gear the driver offers, the first piece you can wear in an empty place (it takes the place of gear in the fight's loot). `skip` is the plain start for bots and
    // scripts: the state right after the rescue; with `skipKeeps`, Skip the opening (P13-05, P17-04). `opening` keeps it out of Gate D's four story quests.
    q0: {
      id: 'q0',
      title: 'The Missing Driver',
      giver: 'opening_giver',
      common: true,
      opening: true,
      summary: '{Cast:driver} never came back from the road. {Cast:witness.short} saw where the robbers took {cast:driver.him}.',
      gift: ['leather_cap', 'gloves', 'boots'],
      skip: [{ give: 'sealed_letter', if: { not: { has: 'sealed_letter' } } }, { start: 'q1' }],
      // P13-05: what a player who skips the opening also keeps: the company of three, the witness among
      // them, and the origin's edges from the hideout and the handoff. P17-04: only what is still missing,
      // from any stage, each guarded so it is never given twice; the quest's rewards are paid with it.
      skipKeeps: [
        { recruit: '@crown', name: '@witness', if: { not: { flag: 'q0_witness' } } },
        { set: 'q0_witness' },
        { recruit: '@crown', name: '@neighbours', if: { not: { soldiers: 3 } } },
        { recruit: '@crown', name: '@neighbours', if: { not: { soldiers: 3 } } },
        { origin: 'hideout' },
        { gift: 'wear' },
        { origin: 'handoff' },
        { set: 'origin_done' }
      ],
      stages: [
        {
          id: 'q0_ask',
          comes: '@giver',
          steps: [{ id: 'ask', text: 'Talk to {cast:giver.short}', where: '{Cast:giver.short} is on the green in {cast:start}, looking for you.', point: '@giver' }],
          journal: 'Speak to {cast:giver} in {cast:start}.',
          mark: '@start',
          guide: { text: '{Cast:giver.short} needs help. Talk to {cast:giver.him}.', point: '@giver' },
          hold: { place: '@start', text: '“Wait,” calls {cast:giver.short}. “Hear me first. Someone is missing.”' }
        },
        {
          id: 'q0_witness',
          steps: [{ id: 'witness', text: 'Meet {cast:witness.short} by the cart', where: '{Cast:witness.short} is by the empty cart, on the green in {cast:start}.', point: '@witness' }],
          journal: 'Speak to {cast:witness} by the empty cart in {cast:start}. {Cast:witness.short} saw where the robbers went.',
          mark: '@start',
          guide: { text: '{Cast:witness.short} saw the robbers. Talk to {cast:witness.him} by the empty cart.', point: '@witness' },
          hold: { place: '@start', text: '“Not without {cast:witness.short},” calls {cast:giver.short}. “Only {cast:witness.short} knows where they went.”' }
        },
        {
          id: 'q0_gather',
          steps: [
            { id: 'gather', text: 'Enlist two men', where: 'Two men wait on the green in {cast:start}. {Cast:giver.short} pays their fee.', point: '#volunteersBtn', if: { not: { origin: 'farmhand' } } },
            { id: 'gather', text: 'Two neighbours at your side', where: 'They follow you from the start.', if: { origin: 'farmhand' }, done: { soldiers: 2 } }
          ],
          journal: 'Gather three for the company: {cast:witness.short} rides with you, and {cast:giver.short} pays the fee of the rest.',
          guide: { text: 'Enlist until you are three. {Cast:giver.short} pays their fee; you pay their weekly wage.', point: '#volunteersBtn' },
          hold: { place: '@start', until: { soldiers: 3 }, text: '“Not with so few,” says {cast:giver.short}. “Three at least, or they will cut you down.”' },
          volunteers: { troop: '@crown', n: 3, fee: 'giver' },
          on: [{ event: 'recruit', if: { soldiers: 3 }, do: [{ stage: 'q0_mill' }, { message: 'Three at your back. {Cast:witness.short} knows the way to {cast:hideout}.' }] }]
        },
        {
          id: 'q0_mill',
          drill: true, // P17-08: the witness shows you how to fight, on the green (js/drill.js)
          steps: [
            { id: 'drill', text: 'Learn to fight, or go on', where: '{Cast:witness.short} will show you on the green. If you know how, take the road.', point: '@hideout' },
            { id: 'look', text: 'Take the road out of {cast:start}', where: 'Leave {cast:start}, then ride toward {cast:hideout}.', point: '@hideout' },
            { id: 'ride', text: 'Reach {cast:hideout}', where: '{Cast:hideout} has a gold ring on the map.', point: '@hideout' },
            { id: 'beat', text: 'Beat the robbers', where: 'They are at {cast:hideout}.', point: '@hideout' }
          ],
          // P17-06: on the road, what the witness points out, one at a time; the map shows each.
          look: [
            { at: '@home', text: '{opening:look_home}' },
            { at: '@border', text: '{opening:look_border}' },
            { at: '@rival_town', text: '{opening:look_rival}' }
          ],
          journal: 'Ride to {cast:hideout} and free {cast:driver}.',
          mark: '@hideout',
          guide: { text: 'Ride to {cast:hideout}: tap it on the map.', point: '@hideout' },
          route: { to: '@hideout', text: '“Not this way,” says {cast:witness.short}. “{Cast:hideout} lies {compass}.”' },
          band: {
            template: 'bandits',
            name: 'Cart Robbers',
            tag: 'q0_robbers',
            near: '@hideout',
            troops: { looter: 3 }, // P17-08: one outside, then two from the door, the last with a shield
            camp: true,
            tutorial: { field: '@yard', first: 1, leader: true, wait: true, retry: { looter: 2 }, steps: ['move', 'attack', 'block', 'order'] },
            text: 'One robber sits outside {cast:hideout}; you hear more within, and {cast:driver} calling out. He reaches for his club.'
          },
          on: [{ event: 'battle', match: { win: true, tag: 'q0_robbers' }, do: [{ stage: 'q0_free' }, { note: 'The robbers at {cast:hideout} are broken.' }, { origin: 'hideout' }] }]
        },
        { id: 'q0_free', steps: [{ id: 'free', text: 'Hear {cast:driver.short} out', where: '{Cast:driver.short} is with you, at {cast:hideout}.' }], journal: 'Free {cast:driver} and hear what {cast:driver.he} has to say.', scene: 'opening_driver' }
      ],
      rewards: { renown: 3, xp: 30 }
    },
    // GDD §4 Q1, from P13-04 (D-P13c) the delivery: the driver's sealed letter goes to the elder or official
    // of your start town, who knows the seal, pays the wage and points to the caravan master (Q2).
    // Its old routes: the grain wagon is the errand sq_wagon; the outlaws and the recruiter are retired.
    q1: {
      id: 'q1',
      title: "A Stranger's Wage",
      giver: 'story_elder',
      summary: '{Cast:driver.short} gave you a letter under the old imperial eagle, for {cast:recipient} in {cast:home}.',
      stages: [{ id: 'q1_deliver', journal: 'Take the sealed letter to {cast:recipient} in {cast:home}.', mark: '@home' }],
      rewards: { gold: 50, renown: 15, xp: 60, rep: { '@crown': 10 } }
    },
    // GDD §4 Q2 (investigation): recover a courier's packet by fighting, paying an informant or
    // intimidating the thieves; it holds contradictory charters for the contested fort. Show it to
    // your own realm, to the rival, or keep it. The choice moves reputation and dialogue, never locks later quests.
    q2: {
      id: 'q2',
      title: 'The Broken Seal',
      giver: 'caravan_master',
      summary: '{cast:caravan} lost a sealed courier packet to Reavers on the road. It may say who should hold {cast:fort.place}.',
      stages: [
        {
          id: 'q2_recover',
          journal: 'Recover the packet from the Reavers camped on the road between {cast:rival_town} and {cast:fence_town} — fight them, cow them, or pay the fence in {cast:fence_town} for their secret.',
          band: {
            template: 'bandits',
            name: 'Packet Thieves',
            tag: 'q2_thieves',
            camp: true, // they sit on their loot; the player chooses how to deal with them
            between: ['@rival_town', '@fence_town'],
            troops: { looter: 4, reaver: 2 },
            text: 'The Reavers who took {cast:caravan.short}’s packet are dug in by the road, a broken courier’s satchel hanging from a spear.'
          },
          on: [
            { event: 'battle', match: { win: true, tag: 'q2_thieves' }, do: [{ give: 'courier_packet' }, { set: 'q2_how', to: 'fought' }, { stage: 'q2_choose' }, { note: 'You took the packet from the Reavers by force.' }, { message: 'You recover the courier packet.' }] },
            { event: 'parley', match: { tag: 'q2_thieves', outcome: 'intimidate' }, do: [{ give: 'courier_packet' }, { set: 'q2_how', to: 'cowed' }, { stage: 'q2_choose' }, { note: 'The Reavers threw the packet at your feet rather than face your company.' }, { message: 'The Reavers drop the packet and flee.' }] }
          ]
        },
        {
          id: 'q2_choose',
          meet: [{ who: 'road_driver' }], // P17-29: the three of the opening come back, once each
          journal: 'The packet holds two sealed copies of the {cast:fort.place} charter, naming different heirs. Show it to {cast:crown_agent} in {cast:home} ({cast:crown}), {cast:rival_agent} in {cast:rival_town} ({cast:rival}), or tell {cast:caravan.short} you are keeping it.'
        }
      ],
      rewards: { gold: 80, renown: 15, xp: 80 }
    },
    // GDD §4 Q3 (commitment): both claimants offer a short mercenary contract. Support one, sell
    // information to the other, or refuse both and protect the road. Each spawns a linked battle:
    // a column to break or a caravan to save. Mara scouts ahead of it; she lives if you get there
    // within 3 days (GDD §10: her one narrative consequence).
    q3: {
      id: 'q3',
      title: 'Two Banners',
      giver: 'crown_agent',
      summary: '{cast:crown_agent} and {cast:rival_agent} both want your sword. Whatever you choose, the roads will burn somewhere.',
      stages: [
        { id: 'q3_choose', journal: 'Hear the offers: {cast:crown_agent} in {cast:home} ({cast:crown}) and {cast:rival_agent} in {cast:rival_town} ({cast:rival}). Support one, sell one’s plans to the other, or refuse both and guard the road.' },
        {
          id: 'q3_strike_rival',
          journal: 'For {cast:crown.banner}: break the {cast:rival} supply column camped on the {cast:rival_fort.place} road, {cast:rival_fort.dir} of {cast:home}.',
          band: { realm: '@rival', force: 'column', name: '{cast:rival} Supply Column', tag: 'q3_column', between: ['@home', '@rival_fort'], camp: true, text: 'The {cast:rival} supply column has made camp, wagons in a ring and spears out. They have seen your banner.' },
          begin: [{ set: 'mara_scouting' }, { send: 'mara' }, { message: 'Mara rides ahead to scout. Reach the clash within 3 days, or she will be caught alone.' }],
          deadline: 3,
          expire: [
            { part: 'mara', reason: 'fell', if: { companion: 'mara' } },
            { set: 'mara_gone', to: 'fell', if: { not: { flag: 'mara_gone' } } },
            { clear: 'mara_scouting' },
            { note: 'You came too late. Mara was caught scouting alone and did not come back.' },
            { message: 'Word comes back from the road: Mara was caught alone. She is gone.' }
          ],
          on: [{ event: 'battle', match: { win: true, tag: 'q3_column' }, do: [{ recall: 'mara' }, { set: 'mara_saved', if: { flag: 'mara_scouting' } }, { note: 'You reached the clash in time. Mara rode out of the smoke unhurt.', if: { flag: 'mara_scouting' } }, { clear: 'mara_scouting' }, { rep: '@crown', by: 25 }, { note: 'The {cast:rival} column is broken. {Cast:crown.banner} is in your debt.' }, { complete: 'q3' }, { start: 'q4' }] }]
        },
        {
          id: 'q3_strike_crown',
          journal: 'For {cast:rival.banner}: break the {cast:crown} column camped on the {cast:fort.place} road, {cast:fort.dir} of {cast:home}.',
          band: { realm: '@crown', force: 'column', name: '{cast:crown} Column', tag: 'q3_column', between: ['@home', '@fort'], camp: true, text: '{Cast:crown.banner}’s column holds the {cast:fort.place} road behind a wall of shields, {cast:crown.colour} pennants snapping.' },
          begin: [{ set: 'mara_scouting' }, { send: 'mara' }, { message: 'Mara rides ahead to scout. Reach the clash within 3 days, or she will be caught alone.' }],
          deadline: 3,
          expire: [
            { part: 'mara', reason: 'fell', if: { companion: 'mara' } },
            { set: 'mara_gone', to: 'fell', if: { not: { flag: 'mara_gone' } } },
            { clear: 'mara_scouting' },
            { note: 'You came too late. Mara was caught scouting alone and did not come back.' },
            { message: 'Word comes back from the road: Mara was caught alone. She is gone.' }
          ],
          on: [{ event: 'battle', match: { win: true, tag: 'q3_column' }, do: [{ recall: 'mara' }, { set: 'mara_saved', if: { flag: 'mara_scouting' } }, { note: 'You reached the clash in time. Mara rode out of the smoke unhurt.', if: { flag: 'mara_scouting' } }, { clear: 'mara_scouting' }, { rep: '@rival', by: 25 }, { note: 'The {cast:crown} column is broken. {Cast:rival.banner} is in your debt.' }, { complete: 'q3' }, { start: 'q4' }] }]
        },
        {
          id: 'q3_road',
          journal: 'While the banners circle each other, Reavers have a caravan pinned on the {cast:rival_town} road. Save it.',
          band: { template: 'bandits', name: 'Caravan Raiders', tag: 'q3_raiders', between: ['@home', '@rival_town'], troops: { looter: 5, reaver: 3 }, camp: true, text: 'Reavers swarm a stranded caravan, cutting at the harness ropes. The drivers are fighting back with cudgels.' },
          begin: [{ set: 'mara_scouting' }, { send: 'mara' }, { message: 'Mara rides ahead to scout. Reach the clash within 3 days, or she will be caught alone.' }],
          deadline: 3,
          expire: [
            { part: 'mara', reason: 'fell', if: { companion: 'mara' } },
            { set: 'mara_gone', to: 'fell', if: { not: { flag: 'mara_gone' } } },
            { clear: 'mara_scouting' },
            { note: 'You came too late. Mara was caught scouting alone and did not come back.' },
            { message: 'Word comes back from the road: Mara was caught alone. She is gone.' }
          ],
          on: [{ event: 'battle', match: { win: true, tag: 'q3_raiders' }, do: [{ recall: 'mara' }, { set: 'mara_saved', if: { flag: 'mara_scouting' } }, { note: 'You reached the clash in time. Mara rode out of the smoke unhurt.', if: { flag: 'mara_scouting' } }, { clear: 'mara_scouting' }, { rep: '@crown', by: 10 }, { rep: '@rival', by: 10 }, { set: 'road_protector', if: { flag: 'q3_side', is: 'road' } }, { note: 'The caravan is safe. Both banners hear that someone still guards the road.' }, { complete: 'q3' }, { start: 'q4' }] }]
        }
      ],
      rewards: { gold: 120, renown: 15, xp: 100 }
    },
    // GDD §4 Q4 (climax): one deciding field battle near the contested fort, then a short negotiation.
    // The outcome uses quest flags plus the battle: your realm's victory, the rival's, or the
    // compromise / independent road peace — only for a hero who refused full allegiance AND kept the
    // caravan master's packet as evidence (Q2). Sets the fort's owner and both realms' standing, shows
    // an ending panel, and the sandbox carries on.
    q4: {
      id: 'q4',
      title: 'The {cast:fort.place} Verdict',
      giver: 'rival_agent',
      summary: 'Both banners march on {cast:fort.place}. One battle and one parley will decide the fort, and the land around it.',
      stages: [
        {
          id: 'q4_declare',
          meet: [{ who: 'road_witness', if: { not: { soldier: 'witness', is: 'fell' } } }],
          journal: 'Both armies march on {cast:fort.place}. Declare for {cast:crown.banner} ({cast:crown_agent}, {cast:home}), for {cast:rival.banner} ({cast:rival_agent}, {cast:rival_town}), or for the road and neither crown ({cast:elder}, {cast:home}).'
        },
        {
          id: 'q4_field_crown',
          journal: 'For {cast:crown.banner}: break the {cast:rival} host drawn up before {cast:fort}.',
          band: { realm: '@rival', force: 'host', name: '{cast:rival} Host', tag: 'q4_host', near: '@fort', map: 'greywall_courtyard', camp: true, text: 'The {cast:rival} host stands before {cast:fort.place}’s gate in {cast:rival.colour} ranks, horse on the wings. {Cast:crown.banner}’s eyes are on you.' },
          on: [{ event: 'battle', match: { win: true, tag: 'q4_host' }, do: [{ stage: 'q4_terms' }, { note: 'The {cast:rival} host broke before {cast:fort.place}. The envoys wait in the parley tent.' }, { message: 'The field is yours. Go to the parley at {cast:fort}.' }] }]
        },
        {
          id: 'q4_field_rival',
          journal: 'For {cast:rival.banner}: break the {cast:crown} host holding {cast:fort.place}’s approach.',
          band: { realm: '@crown', force: 'host', name: '{cast:crown} Host', tag: 'q4_host', near: '@fort', map: 'greywall_courtyard', camp: true, text: '{Cast:crown.banner}’s host holds the approach to {cast:fort.place} behind a wall of {cast:crown.colour} shields, riders waiting on the flanks. {Cast:rival.banner}’s eyes are on you.' },
          on: [{ event: 'battle', match: { win: true, tag: 'q4_host' }, do: [{ stage: 'q4_terms' }, { note: 'The {cast:crown} host broke before {cast:fort.place}. The envoys wait in the parley tent.' }, { message: 'The field is yours. Go to the parley at {cast:fort}.' }] }]
        },
        {
          id: 'q4_field_road',
          journal: 'For the road: hired blades mean to start the war before either envoy can speak. Break them before {cast:fort}.',
          band: { template: 'bandits', name: 'Hired Blades', tag: 'q4_host', near: '@fort', map: 'greywall_courtyard', troops: { mercenary: 5, reaver: 4, looter: 4 }, camp: true, text: 'Sell-swords and Reavers, paid by hard men on both sides, are spreading out to fire the first volley. Break them, and the envoys will have to talk.' },
          on: [{ event: 'battle', match: { win: true, tag: 'q4_host' }, do: [{ stage: 'q4_terms' }, { note: 'The hired blades are broken. Neither army fired a shot. The envoys wait in the parley tent.' }, { message: 'The field is quiet. Go to the parley at {cast:fort}.' }] }]
        },
        { id: 'q4_terms', meet: [{ who: 'road_giver' }], journal: 'Go to the parley at {cast:fort} and set the terms.' }
      ],
      rewards: { gold: 200, renown: 15, xp: 150 },
      endings: {
        // W-07 (D-W5): each ending sets the two realms' relation; from then on the usual rules apply.
        crown: {
          relations: { between: ['@crown', '@rival'], to: 'war' },
          title: '{Cast:crown.banner} Holds {cast:fort.place}',
          pages: [
            { scene: 'tent', text: ['The envoys sign as the light goes. {Cast:crown.banner}’s lawyers call the {cast:rival} charter a forgery, and nobody in the tent says otherwise.', { if: { flag: 'q2_choice', is: 'crown' }, text: 'The packet you gave {cast:crown_agent.short} is read aloud in {cast:crown.court}.' }] },
            { scene: 'fort', text: ['The {cast:crown.colour} banner flies over {cast:fort.place}. {Cast:crown} remembers who rode for it.', '{Cast:rival.banner} licks its wounds beyond {cast:rival_fort.place}.'] },
            { scene: 'home', text: ['In {cast:start} they leave the lamps lit late. The road is quiet, for now, and a cart can go to market and come home.'] },
            { scene: 'fire', text: [{ if: { flag: 'mara_saved' }, text: 'Mara rides at your side still, and the roads between the forts have never been better scouted.' }, { if: { flag: 'mara_gone', is: 'fell' }, text: 'Some nights, at the fire, you still leave a place for Mara.' }, 'The world goes on, and so do you.'] }
          ]
        },
        rival: {
          relations: { between: ['@crown', '@rival'], to: 'war' },
          title: '{Cast:rival.banner} Takes {cast:fort.place}',
          pages: [
            { scene: 'tent', text: ['The envoys sign as the light goes. {Cast:crown_agent.short} leaves the tent without a word.', { if: { flag: 'q2_choice', is: 'rival' }, text: '{Cast:rival_agent.short} holds up the packet you gave {cast:rival_agent.him}, and smiles.' }] },
            { scene: 'fort', text: ['The {cast:rival.colour} banner rises over {cast:fort.place} for the first time in thirty years. {Cast:rival.banner} remembers who won it.', '{Cast:crown.banner} swears it will return.'] },
            { scene: 'home', text: ['In {cast:start} they watch you ride in, and nobody knows what to say. Then someone brings you bread, as they did the first time.'] },
            { scene: 'fire', text: [{ if: { flag: 'mara_saved' }, text: 'Mara rides at your side still, and the roads between the forts have never been better scouted.' }, { if: { flag: 'mara_gone', is: 'fell' }, text: 'Some nights, at the fire, you still leave a place for Mara.' }, 'The world goes on, and so do you.'] }
          ]
        },
        compromise: {
          relations: { between: ['@crown', '@rival'], to: 'peace' },
          title: 'The Road Peace',
          pages: [
            { scene: 'tent', text: ['You lay both charters on the parley table: two eagles, two heirs, both forged. With the proof in front of them and no battle to hide behind, the envoys sign a road peace.'] },
            { scene: 'fort', text: ['{Cast:fort.place} keeps its garrison, but its gates stay open to both crowns.'] },
            { scene: 'road', text: ['The roads between the forts are guarded in common. Carters and drovers call you the Warden of the Road.'] },
            { scene: 'fire', text: [{ if: { flag: 'mara_saved' }, text: 'Mara rides at your side still, and the roads between the forts have never been better scouted.' }, { if: { flag: 'mara_gone', is: 'fell' }, text: 'Some nights, at the fire, you still leave a place for Mara.' }, 'The world goes on, and so do you.'] }
          ]
        }
      },
      // P17-29: what became of the people you met; the words you gave them on the road count (js/ending.js).
      became: [
        {
          who: 'giver',
          text: [
            { if: { flag: 'giver_word', is: 'promised' }, text: 'You spoke for {cast:start}, as you promised. {Cast:giver.short} had it written down, and reads it to anyone who will listen.' },
            { if: { flag: 'giver_word', is: 'honest' }, text: '{Cast:giver.short} never held your answer against you. An honest captain, {cast:giver.he} says, is rarer than a kind one.' },
            { if: { not: { flag: 'giver_word' } }, text: '{Cast:giver.short} still walks the green in {cast:start}, and still asks every rider for news of you.' }
          ]
        },
        {
          who: 'witness',
          text: [
            { if: [{ soldier: 'witness', is: 'serving' }, { flag: 'witness_word', is: 'stay' }], text: '{Cast:witness.short} stayed, as you asked, and rides near the front now. New soldiers are told to watch what {cast:witness.he} watches.' },
            { if: [{ soldier: 'witness', is: 'serving' }, { flag: 'witness_word', is: 'home' }], text: '{Cast:witness.short} has your leave to go home, and has not used it yet.' },
            { if: [{ soldier: 'witness', is: 'serving' }, { not: { any: [{ flag: 'witness_word', is: 'stay' }, { flag: 'witness_word', is: 'home' }] } }], text: '{Cast:witness.short} still rides with you, and still sees trouble first.' },
            { if: { soldier: 'witness', is: 'fell' }, text: '{Cast:witness.short} did not come home. {Cast:witness.his} name is carved by the well in {cast:start}.' },
            { if: { soldier: 'witness', is: 'left' }, text: '{Cast:witness.short} is home in {cast:start}. {Cast:witness.he} tells the story better every winter.' },
            { if: { soldier: 'witness', is: 'home' }, text: '{Cast:witness.short} still watches the road from {cast:start}. Nothing passes without {cast:witness.his} knowing.' }
          ]
        },
        {
          who: 'driver',
          text: [
            { if: { flag: 'driver_word', is: 'axle' }, text: '{Cast:driver.short} drives to {cast:home} and back every week. The axle you paid for has not broken.' },
            { if: { flag: 'driver_word', is: 'road' }, text: '{Cast:driver.short} keeps to the main road, as you said, and nobody has stopped {cast:driver.his} cart since.' },
            { if: { flag: 'driver_word', is: 'home' }, text: '{Cast:driver.short} stayed at home until it was over, then bought a second horse.' },
            { if: { not: { flag: 'driver_word' } }, text: '{Cast:driver.short} is back on the road, and now asks what is in a letter before carrying it.' }
          ]
        },
        {
          who: 'lord',
          text: [
            { if: { flag: 'ending', is: 'crown' }, text: '{lord} holds {cast:fort.place} for {cast:crown.banner}, and knows whose sword kept it.' },
            { if: { flag: 'ending', is: 'rival' }, text: '{lord} holds {cast:fort.place} for {cast:rival.banner}, and sleeps lightly.' },
            { if: { flag: 'ending', is: 'compromise' }, text: '{lord} keeps the keys of {cast:fort.place}, and leaves the gate open by day.' }
          ]
        }
      ]
    },
    // ---- V2-Q: errands (owner decision: no new main story; small, optional quests that show the
    // new systems). Each is side: true, offered by someone you already know, and can be ignored.

    // Named soldiers and the chronicle: a veteran born in your start town is feasted at home.
    sq_homecoming: {
      id: 'sq_homecoming',
      title: 'Home from the Wars',
      giver: 'story_elder',
      side: true,
      summary: '{Cast:home} wants to feast one of its own who rides with your company.',
      stages: [
        {
          id: 'sq_home_grain',
          journal: 'Buy grain at any market for the feast, then bring word to {cast:elder} in {cast:home}.',
          on: [{ event: 'trade', match: { good: 'grain', side: 'buy' }, do: [{ stage: 'sq_home_report' }, { note: 'Grain for the feast is in the wagons.' }] }]
        },
        { id: 'sq_home_report', journal: 'Tell {cast:elder} in {cast:home} the grain is bought.' }
      ],
      rewards: { renown: 10, xp: 30, rep: { '@crown': 5 } }
    },
    // P13-04 (D-P13c): the grain wagon, once Q1's first route, is an errand the elder offers after the delivery.
    sq_wagon: {
      id: 'sq_wagon',
      title: 'The Grain Wagon',
      giver: 'story_elder',
      side: true,
      summary: 'A grain wagon waits at {cast:village}, and {cast:home} needs it brought home past the Reavers.',
      stages: [
        {
          id: 'sq_wagon_go',
          journal: 'Meet the grain wagon at {cast:village}, {cast:village.dir} along the road.',
          on: [{ event: 'enter', match: { settlement: '@village' }, do: [{ stage: 'sq_wagon_back' }, { note: 'The wagon is loaded at {cast:village}. Reavers were seen on the road home.' }, { message: 'The grain wagon creaks out of {cast:village} behind you.' }] }]
        },
        {
          id: 'sq_wagon_back',
          journal: 'Bring the wagon home to {cast:home}. Reavers lie in wait on the {cast:village} road.',
          band: { template: 'bandits', name: 'Reaver Ambush', tag: 'sq_wagon_ambush', between: ['@village', '@home'], troops: { looter: 3 }, text: 'Reavers burst from the ditch and run for the grain wagon, blades out!' },
          on: [
            { event: 'battle', match: { win: true, tag: 'sq_wagon_ambush' }, do: [{ set: 'sq_wagon_safe' }, { stage: 'sq_wagon_report' }, { note: 'You broke the ambush and kept the grain.' }] },
            { event: 'enter', match: { settlement: '@home' }, do: [{ stage: 'sq_wagon_report' }, { note: 'You slipped the wagon past the ambush and into {cast:home}.' }] }
          ]
        },
        { id: 'sq_wagon_report', journal: 'Tell {cast:elder} in {cast:home} the grain is in.' }
      ],
      rewards: { gold: 40, renown: 5, xp: 40 }
    },
    // The quartermaster (V2-11).
    sq_larders: {
      id: 'sq_larders',
      title: 'Full Larders',
      giver: 'story_recruiter',
      side: true,
      summary: '{cast:recruiter} says a company marches on its stomach, and someone should be minding it.',
      stages: [
        {
          id: 'sq_larders_hire',
          journal: 'Hire a quartermaster: Accounts, in any town or village with a market.',
          on: [{ event: 'hire', match: { follower: 'quartermaster' }, do: [{ stage: 'sq_larders_stock' }] }]
        },
        {
          id: 'sq_larders_stock',
          journal: 'Ride to a market with your quartermaster so they lay in stores.',
          on: [{ event: 'stores', do: [{ stage: 'sq_larders_report' }, { note: 'The quartermaster bought food from the company chest, and logged every crown.' }] }]
        },
        { id: 'sq_larders_report', journal: 'Report to {cast:recruiter} in {cast:home}.' }
      ],
      rewards: { gold: 30, xp: 40 }
    },
    // The merchant follower (V2-12).
    sq_venture: {
      id: 'sq_venture',
      title: 'A Merchant’s First Venture',
      giver: 'caravan_master',
      side: true,
      summary: '{cast:caravan} thinks a company with wagons should earn from them.',
      stages: [
        {
          id: 'sq_venture_hire',
          journal: 'Hire a merchant (Accounts, in a market town) and give them a budget.',
          on: [{ event: 'hire', match: { follower: 'merchant' }, do: [{ stage: 'sq_venture_trade' }] }]
        },
        {
          id: 'sq_venture_trade',
          journal: 'Take your merchant to a few markets until they sell at a profit. They only know prices they have seen.',
          on: [{ event: 'venture', match: { profit: true }, do: [{ stage: 'sq_venture_report' }, { note: 'Your merchant sold at a profit. Their log says what and why.' }] }]
        },
        { id: 'sq_venture_report', journal: 'Tell {cast:caravan} in {cast:rival_town} how the venture went.' }
      ],
      rewards: { gold: 40, renown: 5, xp: 40 }
    },
    // Nearby reinforcements (V2-09): your realm's watch close by rides in if you fight here.
    sq_border: {
      id: 'sq_border',
      title: 'Smoke on the Border',
      giver: 'crown_agent',
      side: true,
      summary: 'Raiders are burning farms between {cast:border} and {cast:fort.place}. A watch of {cast:crown.banner} is posted nearby.',
      stages: [
        {
          id: 'sq_border_fight',
          journal: 'Break the raiders between {cast:border} and {cast:fort.place}. The {cast:crown} watch near {cast:border} will ride to the fight if it hears it.',
          bands: [
            { template: 'bandits', tag: 'sq_border_raiders', name: 'Border Raiders', between: ['@border', '@fort'], troops: { looter: 5, reaver: 3 }, camp: true, help: true, text: 'Smoke rises behind the raiders’ camp. Somewhere a horn answers: {cast:crown.banner}’s watch has heard you.' },
            { realm: '@crown', force: 'column', tag: 'sq_border_watch', name: '{cast:crown} Border Watch', near: '@border', camp: true, helper: true, text: '“The raiders are north of here. Engage them and we will come — we can hear a fight from here.”' }
          ],
          on: [
            { event: 'battle', match: { win: true, tag: 'sq_border_raiders', reinforced: true }, do: [{ note: 'The {cast:crown} watch rode in and the raiders broke between you.' }, { rep: '@crown', by: 5 }, { complete: 'sq_border' }] },
            { event: 'battle', match: { win: true, tag: 'sq_border_raiders' }, do: [{ note: 'You broke the raiders before the watch arrived.' }, { complete: 'sq_border' }] }
          ]
        }
      ],
      rewards: { gold: 70, renown: 10, rep: { '@crown': 5 } }
    },
    // Battle preparation (V2-07): a dug-in band, best met with a plan.
    sq_planned: {
      id: 'sq_planned',
      title: 'A Planned Engagement',
      giver: 'story_recruiter',
      side: true,
      summary: '{cast:recruiter} wants to see the company fight to a plan, not just charge.',
      stages: [
        {
          id: 'sq_planned_fight',
          journal: 'Fight the drilled Reavers dug in near {cast:village} yourself. On the Prepare screen try a setup: Defensive lets them come to your line.',
          band: { template: 'bandits', tag: 'sq_planned_reavers', name: 'Drilled Reavers', near: '@village', troops: { looter: 5, reaver: 4, mercenary: 2 }, camp: true, text: 'These Reavers stand in ranks, shields locked, sell-swords in the middle. They will not be rushed. A plan would help.' },
          on: [
            { event: 'battle', match: { win: true, tag: 'sq_planned_reavers', fought: true, preset: ['defensive', 'aggressive', 'custom'] }, do: [{ note: 'You chose your setup and it held. {cast:recruiter.short} will want to hear it.' }, { renown: 5 }, { complete: 'sq_planned' }] },
            { event: 'battle', match: { win: true, tag: 'sq_planned_reavers' }, do: [{ note: 'The Reavers are broken, if not quite to {cast:recruiter.short}’s plan.' }, { complete: 'sq_planned' }] }
          ]
        }
      ],
      rewards: { gold: 60, renown: 10, xp: 50 }
    },

    // ---- W-05c: errands beyond the March, one for each new power, each showing its land's character.
    // Their givers live in the new capitals (data/dialogue.js); like every errand, they can be ignored.

    // Hrothmark: the clans hold the mountain pass, and the pass is where raiders wait.
    sq_pass: {
      id: 'sq_pass',
      title: 'Wolves in the Pass',
      giver: 'hrothgard_steward',
      side: true,
      summary: 'Raiders have closed the pass on the Hrothgard–Greywall road, and the clans want it open before the snows.',
      stages: [
        {
          id: 'sq_pass_fight',
          journal: 'Break the raiders holding the pass, on the road south of Hrothgard where it climbs through the mountains.',
          band: { template: 'highland_raiders', tag: 'sq_pass_raiders', name: 'Pass Raiders', between: ['hrothgard', 'greywall_fort'], along: 0.35, troops: { reaver: 4, looter: 3 }, camp: true, text: 'The raiders have built a wall of stones across the road where it squeezes between the peaks. Behind it, axes and a fire.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_pass_raiders' }, do: [{ stage: 'sq_pass_report' }, { note: 'The pass is open. The raiders’ wall is already being pulled down.' }] }]
        },
        { id: 'sq_pass_report', journal: 'Tell Steward Ingrid in Hrothgard the pass is open.' }
      ],
      rewards: { gold: 80, renown: 8, xp: 40, rep: { hrothmark: 10 } }
    },
    // The Vessaro League: merchants first. Timber from the northern forests for the southern yards.
    sq_timber: {
      id: 'sq_timber',
      title: 'Timber for the Shipwrights',
      giver: 'vessara_factor',
      side: true,
      summary: 'The League’s shipyards are short of timber. The northern forests have plenty, and the League pays well for what it lacks.',
      stages: [
        {
          id: 'sq_timber_buy',
          journal: 'Buy timber where it is cheap: the northern highlands (Hrothgard and its villages).',
          on: [{ event: 'trade', match: { good: 'timber', side: 'buy' }, do: [{ stage: 'sq_timber_sell' }, { note: 'Timber is loaded. Heavy, but the League pays by the beam.' }] }]
        },
        {
          id: 'sq_timber_sell',
          journal: 'Sell the timber at the market in Vessara, on the southern coast.',
          on: [{ event: 'trade', match: { good: 'timber', side: 'sell', settlement: 'vessara' }, do: [{ stage: 'sq_timber_report' }, { note: 'The shipwrights took every beam.' }] }]
        },
        { id: 'sq_timber_report', journal: 'Tell Factor Salviati in Vessara the timber is delivered.' }
      ],
      rewards: { gold: 60, renown: 5, xp: 40, rep: { vessaro: 10 } }
    },
    // The Free City of Merrow: anything can be bought there, swords included.
    sq_lights: {
      id: 'sq_lights',
      title: 'False Lights',
      giver: 'merrow_clerk',
      side: true,
      summary: 'Wreckers are luring ships onto the rocks west of Merrow. The Council will pay, and will rent you the swords to do it.',
      stages: [
        {
          id: 'sq_lights_hire',
          journal: 'Hire sell-swords in Merrow (Recruit): the Council wants its own steel along.',
          on: [{ event: 'recruit', match: { troop: 'mercenary', settlement: 'merrow' }, do: [{ stage: 'sq_lights_fight' }] }]
        },
        {
          id: 'sq_lights_fight',
          journal: 'Break the wreckers at Wreckers’ Cove, on the coast far to the west.',
          band: { template: 'southern_wreckers', tag: 'sq_lights_wreckers', name: 'Wreckers', near: 'wreckers_cove', troops: { reaver: 3, looter: 4 }, camp: true, text: 'Lanterns on poles along the rocks, and a beach strewn with broken casks. The wreckers turn from their plunder.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_lights_wreckers' }, do: [{ stage: 'sq_lights_report' }, { note: 'The false lights are out.' }] }]
        },
        { id: 'sq_lights_report', journal: 'Report to the Clerk of the Council in Merrow.' }
      ],
      rewards: { gold: 90, renown: 10, xp: 50, rep: { merrow: 10 } }
    },

    // ---- P7-06: companions of the wider world. Each joins after a small errand of their own, which
    // shows what they care about (data/companions.js `motive`). Their trees are in data/dialogue.js.
    sq_sigrun: {
      id: 'sq_sigrun',
      title: 'Sigrun’s Feud',
      giver: 'sigrun',
      side: true,
      summary: 'Sigrun of Hrothgard wants the raiders of the Steading broken before she will ride with anyone.',
      stages: [
        {
          id: 'sq_sigrun_fight',
          journal: 'Break the raiders at the Raider Steading, in the hills of the north.',
          band: { template: 'highland_raiders', tag: 'sq_sigrun_raiders', name: 'Steading Raiders', near: 'raider_steading', troops: { reaver: 3, looter: 3 }, camp: true, text: 'Smoke over the Steading, and the raiders who burned Sigrun’s hall drinking in front of it.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_sigrun_raiders' }, do: [{ stage: 'sq_sigrun_report' }, { note: 'The Steading raiders are broken.' }] }]
        },
        { id: 'sq_sigrun_report', journal: 'Tell Sigrun in Hrothgard the raiders are broken.' }
      ],
      rewards: { renown: 5, xp: 30 }
    },
    sq_iacopo: {
      id: 'sq_iacopo',
      title: 'Iacopo’s Debt',
      giver: 'iacopo',
      side: true,
      summary: 'Iacopo, a League crossbow captain fallen on hard times, owes 120 crowns. Settle it and he is yours.',
      stages: [{ id: 'sq_iacopo_pay', journal: 'Bring 120 crowns to Iacopo in Vessara to settle his debt.' }],
      rewards: { xp: 20 }
    },
    sq_livia: {
      id: 'sq_livia',
      title: 'Livia’s Deserters',
      giver: 'livia',
      side: true,
      summary: 'Livia, once a medic of the Aurelian legion, wants the deserters who robbed her village dealt with.',
      stages: [
        {
          id: 'sq_livia_fight',
          journal: 'Break the deserters at the Deserter Camp, in the east.',
          band: { template: 'eastern_deserters', tag: 'sq_livia_deserters', name: 'Deserters', near: 'deserter_camp', troops: { mercenary: 2, looter: 3 }, camp: true, text: 'Stolen grain sacks piled by the fire, and men in torn Aurelian colours who reach for their swords.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_livia_deserters' }, do: [{ stage: 'sq_livia_report' }, { note: 'The deserters are broken.' }] }]
        },
        { id: 'sq_livia_report', journal: 'Tell Livia in Tessaro the deserters are broken.' }
      ],
      rewards: { renown: 5, xp: 30 }
    },

    // ---- P13-09: one request from each companion once they ride with you (`companion`: whose it is; it
    // ends unfinished if they leave for good). Each pays in their loyalty and a small edge, never more
    // than a contract. Asked for from the Party screen; they must be there to see it done.
    sq_sigrun_torch: {
      id: 'sq_sigrun_torch',
      title: 'The Man with the Torch',
      giver: 'sigrun',
      companion: 'sigrun',
      side: true,
      summary: 'One raider was not at the Steading when it was avenged: Hask, who set the fire. Sigrun wants to look at him.',
      stages: [
        {
          id: 'sq_sigrun_torch_fight',
          journal: 'With Sigrun fit and beside you, break Hask’s band at the Broken Tower, in the east.',
          band: { template: 'highland_raiders', tag: 'sq_sigrun_torch_band', name: 'Hask’s Band', near: 'broken_tower', troops: { reaver: 4, looter: 4 }, camp: true, text: 'A fire in the ruin of a tower. The man who gets up last has an old burn across one hand.' },
          on: [
            { event: 'battle', match: { win: true, tag: 'sq_sigrun_torch_band' }, if: { companion: 'sigrun', is: 'fit' }, do: [{ stage: 'sq_sigrun_torch_hask' }, { note: 'Hask’s band is broken, and Hask is taken.' }] },
            { event: 'battle', match: { win: true, tag: 'sq_sigrun_torch_band' }, do: [{ note: 'Hask slipped away. Sigrun was not there to know him, and his band gathers again.' }] }
          ]
        },
        { id: 'sq_sigrun_torch_hask', journal: 'Speak with Sigrun about Hask.', scene: 'sigrun_torch' }
      ],
      rewards: { renown: 5, xp: 40, rep: { hrothmark: 5 } }
    },
    sq_iacopo_orsola: {
      id: 'sq_iacopo_orsola',
      title: 'Sixty Crossbows',
      giver: 'iacopo',
      companion: 'iacopo',
      side: true,
      summary: 'Iacopo owes one creditor who never asked for her money. He would rather not knock alone.',
      stages: [{ id: 'sq_iacopo_orsola_pay', journal: 'Go with Iacopo to Donna Orsola in Vessara. She is owed 60 crowns.' }],
      rewards: { renown: 3, xp: 40, rep: { vessaro: 5 } }
    },
    sq_livia_tribune: {
      id: 'sq_livia_tribune',
      title: 'A Name on the Roll',
      giver: 'livia',
      companion: 'livia',
      side: true,
      summary: 'The legion still lists Livia as a deserter. She wants to tell the officer who keeps the roll why she left.',
      stages: [
        { id: 'sq_livia_tribune_face', journal: 'Go with Livia to Tribune Varro at Castra Nova.' },
        {
          id: 'sq_livia_tribune_home',
          journal: 'Bring Livia home to Tessaro, so she can tell her mother.',
          on: [{ event: 'enter', match: { settlement: 'tessaro' }, if: { companion: 'livia' }, do: [{ note: 'Livia’s mother cried, and then fed everyone.' }, { loyalty: 'livia', by: 10 }, { complete: 'sq_livia_tribune' }, { give: 'smoked_meat' }, { message: 'Livia’s mother feeds the whole company, and sends you off with smoked meat.' }] }]
        }
      ],
      rewards: { renown: 3, xp: 40, rep: { aurelian: 5 } }
    },
    sq_mara_post: {
      id: 'sq_mara_post',
      title: 'The Ninth Post',
      giver: 'mara',
      companion: 'mara',
      side: true,
      summary: 'When the empire fell, Mara carried the recall to eight of nine scout posts. She wants to know what became of the ninth.',
      stages: [
        {
          id: 'sq_mara_post_fight',
          journal: 'With Mara fit and beside you, clear the thieves out of the old scout post between Eastwatch and Ashgate Fort.',
          band: { template: 'bandits', tag: 'sq_mara_post_band', name: 'Post Thieves', between: ['eastwatch', 'ashgate_fort'], troops: { reaver: 3, looter: 4 }, camp: true, text: 'Four low walls and half a roof, off the road. Washing hangs from the old signal mast.' },
          on: [
            { event: 'battle', match: { win: true, tag: 'sq_mara_post_band' }, if: { companion: 'mara', is: 'fit' }, do: [{ stage: 'sq_mara_post_wall' }, { note: 'The thieves are out of the ninth post.' }] },
            { event: 'battle', match: { win: true, tag: 'sq_mara_post_band' }, do: [{ note: 'The thieves scattered, but only Mara would know what to look for, and they are coming back.' }] }
          ]
        },
        { id: 'sq_mara_post_wall', journal: 'Look around the post with Mara.', scene: 'mara_post' },
        {
          id: 'sq_mara_post_read',
          journal: 'Go with Mara to Eastwatch, and read the names out in the old square.',
          on: [{ event: 'enter', match: { settlement: 'eastwatch' }, if: [{ companion: 'mara' }, { not: { flag: 'mara_scouting' } }], do: [{ note: 'Mara read six names in the square at Eastwatch. An old man answered to the fourth.' }, { add: 'mara_trust' }, { complete: 'sq_mara_post' }, { give: 'ring_of_roads' }, { message: 'Mara reads six names in the square. An old man answers to the fourth. She gives you her scout’s ring.' }] }]
        }
      ],
      rewards: { renown: 5, xp: 40 }
    },

    // ---- P13-12: six short adventures, one in each kingdom. Each begins with someone in a village (their
    // dialogue, `adv_…`), can be refused or given up, and pays no more than a contract. Two have a small fight.

    // Valedorn: a veteran asks for help.
    sq_cups: {
      id: 'sq_cups',
      title: 'Twelve Cups',
      giver: 'adv_osric',
      side: true,
      summary: 'Old Osric of Oakford wants the last of his company at his table again. One of them has not answered in thirty years.',
      stages: [
        { id: 'sq_cups_perrin', journal: 'Ask Perrin Smith in Ashby, in the far west, to come to Osric’s table.', mark: 'ashby' },
        { id: 'sq_cups_edith', journal: 'Tell Dame Edith in Fernley that Perrin is coming.', mark: 'fernley' },
        { id: 'sq_cups_home', journal: 'Go back to Old Osric in Oakford.', mark: 'oakford' }
      ],
      rewards: { renown: 5, xp: 40, rep: { valedorn: 8 } }
    },
    // Aurelian: an absurd bit of bureaucracy.
    sq_pollo: {
      id: 'sq_pollo',
      title: 'The Late Gaius Pollo',
      giver: 'adv_gaius',
      side: true,
      summary: 'Gaius Pollo of Redfield is dead, by the province’s roll. He would like it corrected.',
      stages: [
        { id: 'sq_pollo_hall', journal: 'Tell the record hall in Calvinum that Gaius Pollo is alive.', mark: 'calvinum' },
        { id: 'sq_pollo_widow', journal: 'Take the form to the widow, Marcia Pollo, in Tessaro.', mark: 'tessaro' },
        { id: 'sq_pollo_home', journal: 'Take the signed form to Gaius Pollo in Redfield.', mark: 'redfield' }
      ],
      rewards: { gold: 30, renown: 3, xp: 40, rep: { aurelian: 8 } }
    },
    // Hrothmark: a village emergency.
    sq_store: {
      id: 'sq_store',
      title: 'The Winter Store',
      giver: 'adv_yrsa',
      side: true,
      summary: 'Raiders took all of Eldmoor’s winter grain in a storm. Sixty people are waiting for it.',
      stages: [
        {
          id: 'sq_store_track',
          journal: 'Follow the sledge track from Eldmoor toward Ulfstead Hold, and win back the grain.',
          band: { template: 'highland_raiders', tag: 'sq_store_raiders', name: 'Sledge Raiders', between: ['eldmoor', 'ulfstead_hold'], along: 0.4, troops: { reaver: 3, looter: 3 }, camp: true, text: 'Sledges drawn up in a ring, with a little smoke behind them. The men who come out to meet you are thin, and they mean it.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_store_raiders' }, do: [{ stage: 'sq_store_sledges' }, { note: 'The sledge raiders are beaten.' }] }]
        },
        { id: 'sq_store_sledges', journal: 'Decide what becomes of the grain.', scene: 'adv_asgeir' },
        { id: 'sq_store_home', journal: 'Go back to Yrsa in Eldmoor.', mark: 'eldmoor' }
      ],
      rewards: { gold: 40, renown: 6, xp: 40, rep: { hrothmark: 8 } }
    },
    // The Vessaro League: an odd merchant.
    sq_wind: {
      id: 'sq_wind',
      title: 'A Jar of Fair Wind',
      giver: 'adv_fabrizio',
      side: true,
      summary: 'Fabrizio Quill of Marenna sells wind by the jar. He has one regular customer.',
      stages: [
        { id: 'sq_wind_jar', journal: 'Take the jar of fair wind to Nerina in Pellio. Do not open it.', mark: 'pellio' },
        { id: 'sq_wind_back', journal: 'Take Nerina’s jar to Fabrizio in Marenna. The last wind was stale.', mark: 'marenna' },
        {
          id: 'sq_wind_dinner',
          journal: 'Ride with Fabrizio to Pellio. He is expected for dinner.',
          mark: 'pellio',
          on: [{ event: 'enter', match: { settlement: 'pellio' }, do: [{ note: 'Fabrizio turned back twice, and arrived in time for dinner.' }, { complete: 'sq_wind' }, { food: 6 }, { message: 'Fabrizio turns back twice on the way. Then the door opens, and there is a place laid for you as well. You leave with a sack of leftovers.' }] }]
        }
      ],
      rewards: { gold: 25, renown: 4, xp: 40, rep: { vessaro: 8 } }
    },
    // Ostrand: a local mystery.
    sq_answer: {
      id: 'sq_answer',
      title: 'Someone Answers',
      giver: 'adv_ketil',
      side: true,
      summary: 'Ketil of Thornby calls his drowned son’s name from the cliff every night. Now somebody answers.',
      stages: [
        { id: 'sq_answer_ask', journal: 'Ask Runa the net-mender in Thornby what she has heard.', mark: 'thornby' },
        {
          id: 'sq_answer_cove',
          journal: 'Find the voice at False Light Cove, up the coast from Thornby.',
          mark: 'false_light_cove',
          band: { template: 'coast_wreckers', tag: 'sq_answer_wreckers', name: 'Cove Wreckers', near: 'false_light_cove', troops: { reaver: 2, looter: 4 }, camp: true, text: 'Nets hung over the mouth of a cave, and mutton on a spit. From somewhere behind the fire a hoarse voice calls: here, I am here.' },
          on: [{ event: 'battle', match: { win: true, tag: 'sq_answer_wreckers' }, do: [{ stage: 'sq_answer_voice' }, { note: 'The wreckers at the cove are beaten. Somebody is still in the cave.' }] }]
        },
        { id: 'sq_answer_voice', journal: 'See who was answering.', scene: 'adv_eskil' },
        { id: 'sq_answer_home', journal: 'Take Eskil to Ketil in Thornby.', mark: 'thornby' }
      ],
      rewards: { gold: 40, renown: 6, xp: 40, rep: { ostrand: 8 } }
    },
    // The Saltreach League: a lost letter.
    sq_letter: {
      id: 'sq_letter',
      title: 'Salt Keeps Everything',
      giver: 'adv_pia',
      side: true,
      summary: 'A letter lay twenty years in a barrel of salt. It is for Lena, at the blue door in Tidewell.',
      stages: [
        { id: 'sq_letter_door', journal: 'Take the letter to Lena, at the blue door in Tidewell, on the far southern coast.', mark: 'tidewell' },
        { id: 'sq_letter_pennick', journal: 'Find out in Pennick if Bram ever asked again.', mark: 'pennick' },
        { id: 'sq_letter_box', journal: 'Take Bram’s box of letters to Lena in Tidewell.', mark: 'tidewell' }
      ],
      rewards: { gold: 25, renown: 4, xp: 40, rep: { saltreach: 8 } }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
