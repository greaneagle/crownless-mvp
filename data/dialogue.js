/* Crownless content: dialogue. Plain classic script; no modules, no fetch.
 * Dialogue trees, read by the story interpreter (js/story.js, which documents the condition and
 * effect vocabulary). GDD §4: "use conditional lines, shared scenes and 3–5 quest flags".
 *   speaker  display name
 *   start    a node id, or a list of { if, node } tried in order (a bare id is the fallback)
 *   place    optional settlement id: offered as "Talk to …" on that settlement's menu
 *   visible  optional condition for appearing there
 *   nodes    id → { text, cycle?, services?, options: [{ text, if?, do?, next?, quest? }] }
 *            text: a string, or a list of strings / { if, text }; all matching entries are joined
 *            (with cycle: one per visit, rotating). An option without `next` ends the talk.
 *            The panel puts the words in quotes; a node that tells as well as speaks writes its own “…”
 *            round every spoken part (P13-12).
 *            services: false hides the speaker's shop/recruit/tavern menu on that node. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.dialogue = {
    // P10-04: the main story's people are cast from the kingdom you began in (js/story.js; {cast:role}
    // in text, '@role' in places, realms and conditions). `cast: 'elder' | 'recruiter'` is spoken by
    // that person of your start town's streets; begun in Valedorn, the cast is the Border March's.
    story_elder: {
      id: 'story_elder',
      speaker: '{cast:elder}',
      cast: 'elder',
      start: [{ if: { quest: 'q1', stage: 'q1_deliver' }, node: 'q1_deliver' }, { if: { quest: 'sq_wagon', stage: 'sq_wagon_report' }, node: 'sq_wagon_report' }, { if: { quest: 'q4', stage: 'q4_declare' }, node: 'q4_road' }, { if: { not: { flag: 'met_elder' } }, node: 'first' }, 'again'],
      nodes: {
        first: {
          text: [
            'Welcome to {cast:home}, {name}. Strangers are rarer than reavers these days.',
            { if: { origin: 'farmhand' }, text: 'You have a farmer’s hands. Good — we need people who know what a harvest costs.' },
            { if: [{ origin: 'farmhand' }, { flag: 'origin_done' }], text: 'And word from {cast:start} is that you led its men well.' },
            { if: [{ origin: 'traveller' }, { flag: 'origin_done' }], text: 'You are the one who went to {cast:hideout} on foot and rode back. Half the town has heard it.' },
            { if: [{ origin: 'noble' }, { flag: 'origin_done' }], text: 'An old name, and an old axe that still bites. Your grandfather would have been glad of you.' },
            { if: { origin: 'scout' }, text: 'You walk like someone who reads the ground. The roads could use eyes like yours.' },
            { if: { origin: 'peddler' }, text: 'A peddler, by the look of that pack. Trade has been thin since the caravans started vanishing.' }
          ],
          options: [
            { text: 'Is there work for me?', if: [{ quest: 'q1', is: 'done' }, { quest: 'sq_wagon', is: 'unstarted' }], do: [{ set: 'met_elder' }], next: 'sq_wagon_offer' },
            { text: 'What troubles {cast:home}?', do: [{ set: 'met_elder' }], next: 'troubles' },
            { text: 'Only passing through.', do: [{ set: 'met_elder' }] }
          ]
        },
        again: {
          cycle: true,
          text: [
            '{Cast:home} has stood here since before the empire. It will stand after.',
            { if: { renown: 20 }, text: 'People in the square speak of your band, {name}. Kindly, mostly.' },
            { if: { standing: '@crown', is: 'hostile' }, text: '{Cast:crown.banner}’s riders were asking after you. I told them nothing — but be careful here.' },
            { if: { standing: '@crown', is: 'friendly' }, text: '{Cast:crown.banner}’s captains speak well of you. That opens doors in this town.' },
            { if: { flag: 'ending', is: 'compromise' }, text: 'The Warden of the Road! Sit, sit — the children want to hear about the parley again.' },
            { if: { flag: 'ending', is: 'crown' }, text: '{Cast:fort.place} stays {cast:crown.colour}, and {cast:home} breathes easier. You did that.' },
            { if: { flag: 'ending', is: 'rival' }, text: '{Cast:rival.colour} over {cast:fort.place}. Strange days. But the war is over, and that is something.' }
          ],
          options: [
            { text: 'Is there work for me?', if: [{ quest: 'q1', is: 'done' }, { quest: 'sq_wagon', is: 'unstarted' }], next: 'sq_wagon_offer' },
            { text: 'About the grain wagon…', if: { any: [{ quest: 'sq_wagon', stage: 'sq_wagon_go' }, { quest: 'sq_wagon', stage: 'sq_wagon_back' }] }, next: 'sq_wagon_progress' },
            { text: 'What troubles {cast:home}?', next: 'troubles' },
            { text: 'Who holds {cast:fort.place} now?', if: { flag: 'asked_troubles' }, next: 'greywall' },
            { text: 'One of my soldiers was born here: {veteran}.', if: [{ veteran: 3 }, { quest: 'sq_homecoming', is: 'unstarted' }], next: 'sq_home_offer' },
            { text: 'The grain for the feast is bought.', if: { quest: 'sq_homecoming', stage: 'sq_home_report' }, next: 'sq_home_feast' }
          ]
        },
        sq_home_offer: {
          services: false,
          text: ['{veteran}! I knew the family. Off to the wars with nothing but a borrowed spear, and back with a name. {Cast:home} will feast them properly — if you can find the grain. The granary is bare this season.'],
          options: [
            { text: 'I’ll buy the grain.', do: [{ start: 'sq_homecoming' }], quest: 'sq_homecoming' },
            { text: 'Another time.' }
          ]
        },
        sq_home_feast: {
          services: false,
          text: ['The whole town turns out. {veteran} is seated at the head of the table, red to the ears, while the children ask for the story of every scar. You will hear about this feast in every tavern in the land.'],
          options: [{ text: 'To {veteran}!', do: [{ honourVeteran: 30 }, { complete: 'sq_homecoming' }] }]
        },
        // P13-04 (D-P13b, D-P13c), shorter from P17-09: the driver's sealed letter. The elder or official knows the seal, pays the
        // wage and sends you on to the caravan master (Q2).
        q1_deliver: {
          services: false,
          text: [
            'You brought {cast:driver.short} home from {cast:hideout}? Then we owe you.',
            'And a letter? That is the old imperial eagle.'
          ],
          options: [{ text: 'What does it mean?', do: [{ set: 'knows_charter' }, { note: 'The story goes on with {cast:caravan} in {cast:rival_town}, if you want it. Or leave it: the world goes on without it.', quest: 'q1' }, { complete: 'q1' }], next: 'q1_charter' }]
        },
        sq_wagon_offer: {
          services: false,
          text: [
            'Work? There is always work. A grain wagon waits at {cast:village} and needs bringing home, and the Reavers watch that road.',
            'Forty crowns, and the town’s thanks.',
            { if: { origin: 'farmhand' }, text: 'It would suit you: you know what that grain is worth.' }
          ],
          options: [
            { text: 'I’ll bring the grain wagon from {cast:village}.', do: [{ start: 'sq_wagon' }], quest: 'sq_wagon', next: 'sq_wagon_taken' },
            { text: 'Not now.' }
          ]
        },
        sq_wagon_taken: {
          services: false,
          text: ['Good. {Cast:village} lies {cast:village.dir} along the road. Bring the wagon back whole, and yourself with it.'],
          options: [{ text: 'I’ll see it done.' }]
        },
        sq_wagon_progress: {
          services: false,
          cycle: true,
          text: ['The wagon is not in yet, {name}. Check your journal.', '{Cast:home} is counting on that grain. No hurry, but do not forget us.'],
          options: [{ text: 'On my way.' }]
        },
        sq_wagon_report: {
          services: false,
          text: [
            { if: { flag: 'sq_wagon_safe' }, text: 'The grain is in, and the drivers say you broke the ambush yourself.' },
            { if: { not: { flag: 'sq_wagon_safe' } }, text: 'The grain is in, and not a sack lost. The drivers say you slipped past the Reavers like a fox.' },
            'Here is your wage, and the town’s thanks with it.'
          ],
          options: [{ text: 'Glad to help.', do: [{ complete: 'sq_wagon' }] }]
        },
        q4_road: {
          services: false,
          text: [
            'Both armies are marching on {cast:fort.place}, {name}, and {cast:home} sits between them. Whoever wins, we bury our sons.',
            'There are hard men on both sides who want this war, and they have hired blades to start it. Break those blades, and the envoys will have to talk instead.',
            { if: [{ has: 'courier_packet' }, { flag: 'has_evidence' }], text: 'And you still carry {cast:caravan.short}’s packet. Two charters, both sealed — lay that on the parley table and neither crown can claim the law is theirs alone.' },
            { if: { not: [{ has: 'courier_packet' }, { flag: 'has_evidence' }] }, text: 'Without proof that neither claim is clean, though, they may only listen to the winner of the field.' }
          ],
          options: [
            { text: 'I’ll stand for the road — for neither crown.', do: [{ set: 'q4_side', to: 'road' }, { stage: 'q4_field_road', quest: 'q4' }], next: 'q4_road_sworn' },
            { text: 'I have not decided yet.' }
          ]
        },
        q4_road_sworn: {
          services: false,
          text: ['Then the road thanks you. Ride for {cast:fort.place} — and come home.'],
          options: [{ text: 'I will.' }]
        },
        q1_charter: {
          services: false,
          moment: 'lands', // P17-09: the two crowns' lands and the fort (js/art/moment.js)
          text: [
            'It goes with a charter that says who should hold {cast:fort.place}.',
            { if: { owner: '@fort', is: '@crown' }, text: '{Cast:crown} holds it; {cast:rival} claims it.' },
            { if: { not: { owner: '@fort', is: '@crown' } }, text: '{Cast:crown} and {cast:rival} both claim it.' },
            'Both want that charter.'
          ],
          options: [{ text: 'Where is it now?', next: 'q1_bye' }]
        },
        // P17-09: the goodbye, with the next name in the story, so the caravan master is no surprise.
        q1_bye: {
          services: false,
          text: [
            '{Cast:caravan}, in {cast:rival_town}, lost a sealed packet. Show {cast:caravan.short} your letter.',
            'But eat, arm yourself and find work here first.'
          ],
          options: [{ text: 'I’ll keep it safe.' }]
        },
        troubles: {
          services: false,
          text: [
            'Reavers on the roads, and nobody agrees whose job it is to stop them.',
            '{Cast:crown.banner} says {cast:fort} is theirs by right; {cast:rival.banner} says an imperial charter gives it to them.',
            'While the lords argue, the wagons burn.'
          ],
          options: [
            { text: 'Tell me about {cast:fort.place}.', do: [{ set: 'asked_troubles' }], next: 'greywall' },
            { text: 'I will keep my eyes open.', do: [{ set: 'asked_troubles' }] }
          ]
        },
        greywall: {
          services: false,
          text: [
            { if: { owner: '@fort', is: '@crown' }, text: '{Cast:fort.place} flies {cast:crown.banner}’s {cast:crown.colour}, as it has for thirty years.' },
            { if: { owner: '@fort', is: '@rival' }, text: '{Cast:fort.place} flies the {cast:rival} {cast:rival.colour} now. I never thought I would see it.' },
            'They say an old imperial charter would settle who should hold it — if anyone could find the thing.',
            { if: { flag: 'heard_charter' }, text: 'You have asked me that before. My answer has not changed.' }
          ],
          options: [{ text: 'Thank you.', do: [{ set: 'heard_charter' }] }]
        }
      }
    },
    story_recruiter: {
      id: 'story_recruiter',
      speaker: '{cast:recruiter}',
      cast: 'recruiter',
      start: 'talk',
      nodes: {
        talk: {
          cycle: true,
          text: [
            'Strong backs and steady hands wanted. Coin up front.',
            'A levy with a full belly fights twice as hard.'
          ],
          options: [
            { text: 'Any advice for a growing company?', if: [{ soldiers: 3 }, { quest: 'sq_larders', is: 'unstarted' }], next: 'sq_larders_offer' },
            { text: 'My quartermaster has laid in stores.', if: { quest: 'sq_larders', stage: 'sq_larders_report' }, next: 'sq_larders_done' },
            { text: 'Teach me to fight to a plan.', if: [{ soldiers: 5 }, { quest: 'sq_planned', is: 'unstarted' }], next: 'sq_planned_offer' }
          ]
        },
        sq_larders_offer: {
          services: false,
          text: ['A company marches on its stomach and fights for its pay. Get yourself a quartermaster: they keep the next wages aside and the larder full, and they write down every crown. Then come and tell me you never once ran out of bread.'],
          options: [
            { text: 'I’ll find one.', do: [{ start: 'sq_larders' }, { stage: 'sq_larders_stock', quest: 'sq_larders', if: { follower: 'quartermaster' } }] },
            { text: 'I can count my own bread.' }
          ]
        },
        sq_larders_done: {
          services: false,
          text: ['Full larders and the wages in the chest. Now that is a company. Here — for your trouble.'],
          options: [{ text: 'Thank you.', do: [{ complete: 'sq_larders' }] }]
        },
        sq_planned_offer: {
          services: false,
          text: ['A band of Reavers has dug in near {cast:village}: shields locked, sell-swords in the middle. Charge them and you lose good soldiers. Fight them yourself, and before you do, pick a setup on the Prepare screen. Defensive lets them come to your line.'],
          options: [
            { text: 'I’ll take them on to a plan.', do: [{ start: 'sq_planned' }] },
            { text: 'Not now.' }
          ]
        }
      }
    },
    // ---- P13-04: the opening's people (data/factions.js story.opening, cast from your realm).
    // P17-06: the giver walks up to you and says it in three short lines (at most 25 words each, with an
    // answer between them); what the village is and who rules it are there to be asked, never needed. A
    // line about your company tests the company itself, so it is never wrong.
    opening_giver: {
      id: 'opening_giver',
      speaker: '{cast:giver}',
      cast: 'giver',
      place: '@start',
      visible: { not: { quest: 'q0', is: 'unstarted' } },
      start: [{ if: { quest: 'q0', stage: 'q0_ask' }, node: 'ask' }, { if: { quest: 'q0', stage: 'q0_witness' }, node: 'witness' }, { if: { quest: 'q0', stage: 'q0_gather' }, node: 'gather' }, { if: { quest: 'q0', is: 'active' }, node: 'go' }, 'after'],
      nodes: {
        ask: {
          services: false,
          moment: 'first', // P17-17: each kingdom's own first picture
          text: [
            { if: { origin: 'traveller' }, text: 'On foot? You met robbers.' },
            { if: { origin: 'noble' }, text: 'A crested axe. Good.' },
            { if: { origin: 'farmhand' }, text: 'There you are, and armed.' },
            { if: { origin: 'scout' }, text: 'You know the roads.' },
            { if: { origin: 'peddler' }, text: 'A peddler, with a blade.' },
            '{opening:ask}'
          ],
          options: [{ text: 'What happened to {cast:driver.him}?', next: 'where' }]
        },
        where: {
          services: false,
          text: ['{opening:held}'],
          options: [{ text: 'What can I do?', next: 'task' }, { text: 'Who would sell it?', if: { crown: 'saltreach' }, next: 'sold' }]
        },
        sold: {
          services: false,
          text: ['Tonio asked when the cart leaves. He asked twice. I accuse nobody. I only count.'],
          options: [{ text: 'What can I do?', next: 'task' }]
        },
        task: {
          services: false,
          text: [
            { if: { not: { soldiers: 2 } }, text: 'Take {cast:witness.short} and two of ours. I will pay them. Bring {cast:driver.short} back.' },
            { if: { soldiers: 2 }, text: '{company}, thank you for standing up. Take {cast:witness.short} too. Bring {cast:driver.short} back, all of you.' }
          ],
          options: [
            { text: 'I’ll bring {cast:driver.short} back.', do: [{ stage: 'q0_witness', quest: 'q0' }] },
            { text: 'I have a question first.', next: 'more' }
          ]
        },
        more: {
          services: false,
          text: ['Ask, then.'],
          options: [
            { text: 'Who rules here?', next: 'rules' },
            { text: 'What is this place?', next: 'village' },
            { text: 'Why me?', next: 'why' },
            { text: 'I’ll bring {cast:driver.short} back.', do: [{ stage: 'q0_witness', quest: 'q0' }] }
          ]
        },
        rules: { services: false, text: ['{opening:rules}'], options: [{ text: 'I’ll bring {cast:driver.short} back.', do: [{ stage: 'q0_witness', quest: 'q0' }] }, { text: 'Another question.', next: 'more' }] },
        village: { services: false, text: ['{opening:place}'], options: [{ text: 'I’ll bring {cast:driver.short} back.', do: [{ stage: 'q0_witness', quest: 'q0' }] }, { text: 'Another question.', next: 'more' }] },
        why: {
          services: false,
          text: [
            { if: { origin: 'traveller' }, text: 'They took your horse and our driver. We want the same men.' },
            { if: { origin: 'noble' }, text: 'Your family was good to this village once. And nobody else here owns an axe like that.' },
            { if: { origin: 'farmhand' }, text: 'You grew up with {cast:driver.short}. And when you stand up, people here stand up with you.' },
            { if: { origin: 'scout' }, text: 'You read the ground. You will see them before they see you.' },
            { if: { origin: 'peddler' }, text: 'You live by the road, as {cast:driver.he} does. If it can take {cast:driver.short}, it can take you.' }
          ],
          options: [{ text: 'I’ll bring {cast:driver.short} back.', do: [{ stage: 'q0_witness', quest: 'q0' }] }, { text: 'Another question.', next: 'more' }]
        },
        witness: {
          services: false,
          text: ['{Cast:witness.short} is by {opening:cart}. Talk to {cast:witness.him}: {cast:witness.he} knows the way.'],
          options: [{ text: 'I will.' }]
        },
        gather: {
          services: false,
          text: ['Three of you, at least. The men waiting here are ready, and I pay their fee.'],
          options: [{ text: 'I’ll see to it.' }]
        },
        go: {
          services: false,
          cycle: true,
          text: ['{Cast:hideout}. {Cast:witness.short} knows the way. Bring {cast:driver.him} home.', 'Every hour they keep {cast:driver.short}, the worse for {cast:driver.him}.'],
          options: [{ text: 'On my way.' }]
        },
        after: {
          cycle: true,
          text: ['{Cast:driver.short} is home and mending. {Cast:start} will not forget it.', 'The road is quieter since you went out to {cast:hideout}. A little.'],
          options: [{ text: 'Glad to help.' }]
        }
      }
    },
    // P17-06: the witness, by the empty cart: joins you when you have talked, not before.
    opening_witness: {
      id: 'opening_witness',
      speaker: '{cast:witness}',
      cast: 'witness',
      place: '@start',
      visible: [{ quest: 'q0', is: 'active' }, { not: { flag: 'q0_witness' } }],
      start: [{ if: { quest: 'q0', stage: 'q0_ask' }, node: 'early' }, 'meet'],
      nodes: {
        early: {
          services: false,
          text: ['I saw them take {cast:driver.short}. {Cast:giver.short} wants someone with a blade. Talk to {cast:giver.him} first.'],
          options: [{ text: 'I will.' }]
        },
        meet: {
          services: false,
          text: ['{opening:saw}'],
          options: [
            {
              text: 'Show me the way, {cast:witness.short}.',
              do: [
                { recruit: '@crown', name: '@witness', if: { not: { flag: 'q0_witness' } } },
                { set: 'q0_witness' },
                { stage: 'q0_gather', quest: 'q0' },
                { message: '{Cast:witness.short} joins you. Your company: {soldiers}.', if: { not: { soldiers: 3 } } },
                { stage: 'q0_mill', quest: 'q0', if: { soldiers: 3 } },
                { message: '{Cast:witness.short} joins you. Three at your back: ride for {cast:hideout}.', if: { soldiers: 3 } }
              ]
            }
          ]
        }
      }
    },
    // P17-08: ready to ride, the witness offers the drill on the green (js/drill.js); asked once, and then from the first steps.
    opening_drill: {
      id: 'opening_drill',
      speaker: '{cast:witness}',
      cast: 'witness',
      tag: 'Rides with you',
      start: ['ask'],
      nodes: {
        ask: {
          services: false,
          text: ['They will not wait for us to learn. Come to the post, and I will show you how a fight goes.'],
          options: [
            { text: 'Show me.', do: [{ drill: 'start' }] },
            { text: 'I know this. Let us ride.', do: [{ drill: 'skip' }] }
          ]
        }
      }
    },
    // The driver, freed at the hideout (a stage's scene; P17-06: before the result window, with a painted
    // moment, `moment` in js/art/moment.js): thanks, something of the robbers' to wear, then the letter and why
    // it matters. The gift is given once; a scene left there opens again at the letter.
    opening_driver: {
      id: 'opening_driver',
      speaker: '{cast:driver}',
      cast: 'driver',
      tag: 'Carter',
      // P17-17: each kingdom's own turn and small choice (`q0_choice`), which only the driver speaks of, once, on the road (road_driver).
      start: [
        { if: { flag: 'q0_gift' }, node: 'letter' },
        { if: [{ flag: 'q0_choice' }, { any: [{ crown: 'hrothmark' }, { crown: 'vessaro' }, { crown: 'ostrand' }, { crown: 'saltreach' }] }], node: 'gift' },
        { if: [{ not: { flag: 'q0_choice' } }, { crown: 'valedorn' }], node: 'yield' },
        { if: { crown: 'hrothmark' }, node: 'hungry' },
        { if: { crown: 'ostrand' }, node: 'roof' },
        'free'
      ],
      nodes: {
        // Valedorn: the last robber gives up, and the witness wants his turn.
        yield: {
          services: false,
          speaker: 'The last robber',
          who: 'q0_robber',
          moment: 'yield',
          text: ['Enough! I yield. We wanted the cart, not the man.'],
          options: [
            { text: 'Stay down.', if: { soldier: 'witness', is: 'up' }, next: 'revenge' },
            { text: 'You go to the King’s law.', if: { not: { soldier: 'witness', is: 'up' } }, do: [{ set: 'q0_choice', to: 'law' }], next: 'free' },
            { text: 'Run. Do not come back.', if: { not: { soldier: 'witness', is: 'up' } }, do: [{ set: 'q0_choice', to: 'run' }], next: 'free' }
          ]
        },
        revenge: {
          services: false,
          speaker: '{cast:witness}',
          who: 'opening_witness',
          moment: 'yield',
          text: ['Hob is tied to a post in there. Leave this one to me.'],
          options: [
            { text: 'No. He goes to the King’s law.', do: [{ set: 'q0_choice', to: 'law' }], next: 'law' },
            { text: 'Run. Do not come back.', do: [{ set: 'q0_choice', to: 'run' }], next: 'run' }
          ]
        },
        law: { services: false, speaker: '{cast:witness}', who: 'opening_witness', text: ['Tied, then. Edda will like that better than I do.'], options: [{ text: 'Now for Hob.', next: 'free' }] },
        run: { services: false, speaker: '{cast:witness}', who: 'opening_witness', text: ['He had better run fast.'], options: [{ text: 'Now for Hob.', next: 'free' }] },
        // Hrothmark: they were starving.
        hungry: {
          services: false,
          speaker: 'The last robber',
          who: 'q0_robber',
          moment: 'yield',
          text: ['No more. We have not eaten since the frost. The meal was for us, not to sell.'],
          options: [{ text: 'Where is Thora?', next: 'free' }]
        },
        // Ostrand: nobody had to free her.
        roof: {
          services: false,
          moment: 'standing',
          text: ['I had nearly won. Do not tell Sigrun. A shield is never thrown away, she says, and I threw four.'],
          options: [
            { text: 'Nail this one to your cart.', do: [{ set: 'q0_choice', to: 'cart' }], next: 'shield' },
            { text: 'Put them back on the roof.', do: [{ set: 'q0_choice', to: 'roof' }], next: 'shields' }
          ]
        },
        shield: { services: false, moment: 'standing', text: ['Ha! Let them try the cart now.'], options: [{ text: 'They would be fools to.', next: 'gift' }] },
        shields: { services: false, moment: 'standing', text: ['All four. You are as bad as my grandmother.'], options: [{ text: 'I will hold the ladder.', next: 'gift' }] },
        free: {
          services: false,
          moment: 'bound',
          text: [
            { if: { crown: 'valedorn' }, text: 'You came for me! The horse went home? Good. She was always the clever one of us. Cut these ropes.' },
            { if: [{ crown: 'aurelian' }, { not: { flag: 'q0_choice', is: 'back' } }], text: 'You came in by the front gate. Quite right. People have no manners now. The ropes, if you please.' },
            { if: [{ crown: 'aurelian' }, { flag: 'q0_choice', is: 'back' }], text: 'You opened the old gate? Nobody opens that gate. There is a notice. The ropes, if you please.' },
            { if: { crown: 'hrothmark' }, text: 'You came for me! Cut these ropes. And let me see that one. Is he the one I bit?' },
            { if: { crown: 'vessaro' }, text: 'You came for me! Cut these ropes, and quickly. My feet are wet already.' },
            { if: { crown: 'saltreach' }, text: 'You came for me! I had stopped hoping. Cut these ropes, and I am on my feet.' }
          ],
          options: [
            { text: 'Up you get, {cast:driver.short}.', if: { any: [{ crown: 'valedorn' }, { crown: 'aurelian' }] }, next: 'gift' },
            { text: 'Up you get, {cast:driver.short}.', if: { crown: 'hrothmark' }, next: 'meal' },
            { text: 'Up you get, {cast:driver.short}.', if: { crown: 'vessaro' }, next: 'tide' },
            { text: 'Up you get, {cast:driver.short}.', if: { crown: 'saltreach' }, next: 'route' }
          ]
        },
        meal: {
          services: false,
          moment: 'standing',
          text: ['He is thin, I grant him that. It is our meal. It is also a long winter.'],
          options: [
            { text: 'Leave them one sack.', do: [{ set: 'q0_choice', to: 'sack' }], next: 'sack' },
            { text: 'Every sack goes home.', do: [{ set: 'q0_choice', to: 'all' }], next: 'sacks' }
          ]
        },
        sack: { services: false, moment: 'standing', text: ['One fire is warmer than two.', { if: { soldier: 'witness', is: 'up' }, text: '{Cast:witness.short}, give him the small one.' }, { if: { not: { soldier: 'witness', is: 'up' } }, text: 'Give him the small one.' }], options: [{ text: 'That is fair.', next: 'gift' }] },
        sacks: { services: false, moment: 'standing', text: ['Then load it. And do not look at him while you do.'], options: [{ text: 'Load it.', next: 'gift' }] },
        // Vessaro: the water is at the door.
        tide: {
          services: false,
          moment: 'standing',
          text: ['The water is at the door. We can carry one thing: the wages box, or the chapel’s lamp. My mother lit it for my father.'],
          options: [
            { text: 'The wages. People must eat.', note: 'The village’s, not yours', do: [{ set: 'q0_choice', to: 'wages' }], next: 'wages' },
            { text: 'The lamp.', do: [{ set: 'q0_choice', to: 'lamp' }], next: 'lamp' }
          ]
        },
        wages: { services: false, moment: 'standing', text: ['She would say the same. She would not mean it.'], options: [{ text: 'Out, before it floats.', next: 'gift' }] },
        lamp: { services: false, moment: 'standing', text: ['Then I owe the village its wages, and you a cup of wine.'], options: [{ text: 'I will hold you to the wine.', next: 'gift' }] },
        // Saltreach: nobody sold anything.
        route: {
          services: false,
          moment: 'standing',
          text: ['Nobody sold our route. I told it myself, at an inn, over two cups of wine. Must Bettina know?'],
          options: [
            { text: 'She must. She blames Tonio.', do: [{ set: 'q0_choice', to: 'truth' }], next: 'truth' },
            { text: 'I will say only that it was no neighbour.', do: [{ set: 'q0_choice', to: 'kind' }], next: 'kind' }
          ]
        },
        truth: { services: false, moment: 'standing', text: ['Tonio? Oh. Then yes. I will tell her myself. You can stand near the door.'], options: [{ text: 'I will be there.', next: 'gift' }] },
        kind: { services: false, moment: 'standing', text: ['That is true, and it is kind. I will buy the next cup. At home.'], options: [{ text: 'At home, then.', next: 'gift' }] },
        gift: {
          services: false,
          moment: 'standing',
          text: ['Thank you, friend. Here, one of them dropped this. Better on you than on him.'],
          options: [
            { text: 'Put it on.', note: '{gift}', do: [{ gift: 'wear' }], next: 'letter' },
            { text: 'Keep it in the pack.', do: [{ gift: 'pack' }], next: 'letter' }
          ]
        },
        letter: {
          services: false,
          moment: 'letter',
          text: ['They missed this in my coat. It is for {cast:recipient} in {cast:home}. Both crowns would kill for this seal.'],
          options: [
            { text: 'I’ll take it to {cast:home}.', do: [{ give: 'sealed_letter' }, { note: '{Cast:driver.short} gave you a sealed letter for {cast:recipient} in {cast:home}.', quest: 'q0' }, { origin: 'handoff' }, { set: 'origin_done' }, { complete: 'q0' }, { start: 'q1' }] },
            { text: 'What else did they take?', next: 'post' }
          ]
        },
        post: {
          services: false,
          moment: 'letter',
          text: ['The post bags, all of them. Friends of theirs took them to a camp on the {cast:rival_town} road.'],
          options: [
            { text: 'I’ll take the letter to {cast:home}.', do: [{ give: 'sealed_letter' }, { note: '{Cast:driver.short} gave you a sealed letter for {cast:recipient} in {cast:home}.', quest: 'q0' }, { origin: 'handoff' }, { set: 'origin_done' }, { complete: 'q0' }, { start: 'q1' }] }
          ]
        }
      }
    },
    // P17-29: the three of the opening, met once more on the road (a stage's `meet`, data/quests.js). What you
    // answer is only a word given: the ending remembers it (`became`).
    road_driver: {
      id: 'road_driver',
      speaker: '{cast:driver}',
      cast: 'driver',
      tag: 'Carter',
      start: [{ if: { flag: 'q0_choice' }, node: 'hail' }, 'meet'],
      nodes: {
        // P17-17: what came of the small choice at the hideout.
        hail: {
          services: false,
          moment: 'cart',
          text: ['There you are! A mended cart, and the same old horse.'],
          options: [{ text: 'What news from {cast:start}?', next: 'news' }]
        },
        news: {
          services: false,
          moment: 'cart',
          text: [
            { if: { flag: 'q0_choice', is: 'law' }, text: 'That robber mends the mill roof now, by order of the court. He is very bad at it.' },
            { if: { flag: 'q0_choice', is: 'run' }, text: 'Someone left a sack of flour at my door. No name on it. I think of the one you let run.' },
            { if: { flag: 'q0_choice', is: 'front' }, text: 'Livia filled in her line: ‘Returned, by the front gate, in good order.’ She read it to me twice.' },
            { if: { flag: 'q0_choice', is: 'back' }, text: 'Livia filled in her line: ‘Returned, by a gate that does not open.’ A magistrate has asked to see it.' },
            { if: { flag: 'q0_choice', is: 'sack' }, text: 'The one I bit came to Eldmoor in the thaw. He brought a hare to pay for the sack. I did not bite him.' },
            { if: { flag: 'q0_choice', is: 'all' }, text: 'We ate well that winter. I thought about that hut, once or twice. Then I had some more bread.' },
            { if: { flag: 'q0_choice', is: 'wages' }, text: 'Everyone was paid by supper. The lamp is under the sea. My mother bought another. It is not the same.' },
            { if: { flag: 'q0_choice', is: 'lamp' }, text: 'The lamp burns in my mother’s window. Rosa paid the wages from her own jar, and has told everyone.' },
            { if: { flag: 'q0_choice', is: 'cart' }, text: 'See the shield on my cart? It has stopped one arrow and started forty conversations.' },
            { if: { flag: 'q0_choice', is: 'roof' }, text: 'The boathouse roof is whole again. Sigrun came and counted the shields herself. Twice.' },
            { if: { flag: 'q0_choice', is: 'truth' }, text: 'Bettina fined me two cups of wine, and drank them both. Then she poured one for Tonio.' },
            { if: { flag: 'q0_choice', is: 'kind' }, text: 'Bettina still asks who sold the route. No neighbour, I say. She has begun to count my cups.' }
          ],
          options: [{ text: 'It is good to see you, {cast:driver.short}.', next: 'meet' }]
        },
        meet: {
          services: false,
          moment: 'cart',
          text: [{ if: { not: { flag: 'q0_choice' } }, text: 'There you are! A mended cart, and the same old horse.' }, 'I hear that letter has grown: two charters now, and two heirs. I only carried it for the fee.', 'Is it safe out here for a carter, do you think?'],
          options: [
            { text: 'Keep to the main road, {cast:driver.short}.', do: [{ set: 'driver_word', to: 'road' }] },
            { text: 'Here. Buy a stronger axle. (10 crowns)', if: { gold: 10 }, do: [{ gold: -10 }, { set: 'driver_word', to: 'axle' }] },
            { text: 'Stay at home until this is over.', do: [{ set: 'driver_word', to: 'home' }] }
          ]
        }
      }
    },
    road_witness: {
      id: 'road_witness',
      speaker: '{cast:witness}',
      cast: 'witness',
      start: [{ if: { soldier: 'witness', is: 'serving' }, node: 'serving' }, 'home'],
      nodes: {
        serving: {
          services: false,
          moment: 'camp',
          text: ['I stood by an empty cart and told you what I saw. It was the bravest thing I had ever done. Look at us now.', 'They say both armies march next. I will be there. But what about after?'],
          options: [
            { text: 'Your place is with us, {cast:witness.short}.', do: [{ set: 'witness_word', to: 'stay' }] },
            { text: 'When it is over, go home with my thanks.', do: [{ set: 'witness_word', to: 'home' }] }
          ]
        },
        home: {
          services: false,
          moment: 'camp',
          text: ['I saw your banner from the road. In {cast:start} they ask every rider about you. They say both armies march next.', 'What shall I tell them at home?'],
          options: [{ text: 'That I am well, and that I remember.', do: [{ set: 'witness_word', to: 'told' }] }, { text: 'To keep their doors shut this month.', do: [{ set: 'witness_word', to: 'told' }] }]
        }
      }
    },
    road_giver: {
      id: 'road_giver',
      speaker: '{cast:giver}',
      cast: 'giver',
      start: 'meet',
      nodes: {
        meet: {
          services: false,
          moment: 'bread',
          text: [
            'I walked two days to find you. We brought bread, and linen for the wounded.',
            { if: { soldier: 'witness', is: 'fell' }, text: 'We heard about {cast:witness.short}. We will carve the name by the well.' },
            'They will sign something in that tent, and not think of {cast:start} while they do it. Will you?'
          ],
          options: [
            { text: 'I will speak for {cast:start}.', do: [{ set: 'giver_word', to: 'promised' }] },
            { text: 'I can only speak for my own soldiers.', do: [{ set: 'giver_word', to: 'honest' }] }
          ]
        }
      }
    },
    // GDD §4 Q4: "a short negotiation scene" at the contested fort after the deciding battle.
    story_parley: {
      id: 'story_parley',
      speaker: 'The Parley at {cast:fort.place}',
      place: '@fort',
      visible: { quest: 'q4', stage: 'q4_terms' },
      start: 'terms',
      nodes: {
        terms: {
          services: false,
          text: [
            'In a tent below {cast:fort.place}’s walls, {cast:crown_agent} and {cast:rival_agent} sit across a trestle table. Both look at you.',
            { if: { flag: 'q4_side', is: 'crown' }, text: '{Cast:crown_agent.short} smiles; {cast:rival_agent.short} does not. The field was {cast:crown.banner}’s, and everyone in the tent knows who won it.' },
            { if: { flag: 'q4_side', is: 'rival' }, text: '{Cast:rival_agent.short} inclines {cast:rival_agent.his} head; {cast:crown_agent.short} stares at the table. The field was {cast:rival.banner}’s, and everyone in the tent knows who won it.' },
            { if: { flag: 'q4_side', is: 'road' }, text: 'Neither army fired a shot. They are here because you made them talk — and they are waiting to see what you will say.' },
            { if: [{ flag: 'q4_side', is: 'road' }, { not: [{ has: 'courier_packet' }, { flag: 'has_evidence' }] }], text: 'Without proof, neither will yield the law to the other. One of them must have the fort.' }
          ],
          options: [
            { text: '{Cast:fort.place} stays with {cast:crown.banner}.', if: { any: [{ flag: 'q4_side', is: 'crown' }, [{ flag: 'q4_side', is: 'road' }, { not: [{ has: 'courier_packet' }, { flag: 'has_evidence' }] }]] }, do: [{ owner: '@fort', to: '@crown' }, { rep: '@crown', by: 25 }, { rep: '@rival', by: -25, if: { flag: 'q4_side', is: 'crown' } }, { complete: 'q4' }, { ending: 'crown', quest: 'q4' }] },
            { text: '{Cast:fort.place} passes to {cast:rival.banner}.', if: { any: [{ flag: 'q4_side', is: 'rival' }, [{ flag: 'q4_side', is: 'road' }, { not: [{ has: 'courier_packet' }, { flag: 'has_evidence' }] }]] }, do: [{ owner: '@fort', to: '@rival' }, { rep: '@rival', by: 25 }, { rep: '@crown', by: -25, if: { flag: 'q4_side', is: 'rival' } }, { complete: 'q4' }, { ending: 'rival', quest: 'q4' }] },
            { text: 'Lay both charters on the table: neither claim is clean.', if: [{ flag: 'q4_side', is: 'road' }, { has: 'courier_packet' }, { flag: 'has_evidence' }], do: [{ take: 'courier_packet' }, { rep: '@crown', by: 25 }, { rep: '@rival', by: 25 }, { complete: 'q4' }, { ending: 'compromise', quest: 'q4' }] },
            { text: 'Not yet. I need a moment.' }
          ]
        }
      }
    },
    caravan_master: {
      id: 'caravan_master',
      speaker: '{cast:caravan}',
      cast: 'caravan',
      place: '@rival_town',
      start: [
        { if: { quest: 'q2', stage: 'q2_choose' }, node: 'q2_read' },
        { if: { quest: 'q2', stage: 'q2_recover' }, node: 'q2_waiting' },
        { if: { quest: 'q2', is: 'done' }, node: 'after' },
        'intro'
      ],
      nodes: {
        intro: {
          text: [
            '{Cast:caravan.short}, master of the {cast:rival_town} caravans — what is left of them. Reavers hit my wagons on the road and took a courier’s packet sealed with the old imperial eagle.',
            { if: { has: 'sealed_letter' }, text: 'Wait — that letter you carry. The same eagle, the same wax. It was meant to go ahead of the packet.' },
            { if: { not: { has: 'sealed_letter' } }, text: 'Whoever sealed it wanted it to reach {cast:fort.place}. Whoever took it wanted it not to.' },
            'Bring it back and I will pay eighty crowns, no questions.'
          ],
          options: [
            { text: 'I’ll find your packet.', do: [{ start: 'q2' }], next: 'q2_go' },
            { text: 'Not my business.' },
            { text: 'Could a company earn from its wagons?', if: { quest: 'sq_venture', is: 'unstarted' }, next: 'sq_venture_offer' },
            { text: 'My merchant has turned a profit.', if: { quest: 'sq_venture', stage: 'sq_venture_report' }, next: 'sq_venture_done' }
          ]
        },
        q2_go: {
          text: [
            'They are camped on the road between here and {cast:fence_town}, bold as you like.',
            'Fight them if you have the swords. A big enough company might scare them off without a fight. Or there is a fence in {cast:fence_town} who hears everything — for a price.'
          ],
          options: [{ text: 'I’ll be back with it.' }]
        },
        q2_waiting: {
          cycle: true,
          text: ['The road between here and {cast:fence_town}. Fight them, cow them, or buy their secret from the fence in {cast:fence_town}.', 'Every day that packet is out there, someone is reading it who should not.'],
          options: [
            { text: 'On my way.' },
            { text: 'Could a company earn from its wagons?', if: { quest: 'sq_venture', is: 'unstarted' }, next: 'sq_venture_offer' },
            { text: 'My merchant has turned a profit.', if: { quest: 'sq_venture', stage: 'sq_venture_report' }, next: 'sq_venture_done' }
          ]
        },
        q2_read: {
          services: false,
          text: [
            'You found it! Let me see — two charters? Both sealed with the eagle, both naming a different heir to {cast:fort.place}. One for {cast:crown.banner}, one for {cast:rival.banner}.',
            'Someone forged one of these. Or both. Whoever holds this packet holds the argument.',
            '{Cast:crown_agent} of {cast:crown.banner} is in {cast:home}. {Cast:rival_agent} sits here in {cast:rival_town}. Or keep it, and let neither of them have it.'
          ],
          options: [
            { text: 'I’ll keep it. Nobody gets to use this yet.', if: { has: 'courier_packet' }, do: [{ set: 'q2_choice', to: 'kept' }, { set: 'has_evidence' }, { complete: 'q2' }], next: 'kept' },
            { text: 'I need to think about who should see it.' }
          ]
        },
        kept: {
          services: false,
          text: ['A dangerous thing to carry. But maybe the right one. Here is your eighty — and keep your head down on the roads.'],
          options: [{ text: 'I will.' }]
        },
        after: {
          cycle: true,
          text: [
            'The caravans run a little easier these days. Thank you for that.',
            { if: { flag: 'q2_choice', is: 'kept' }, text: 'Still carrying that packet? Good. Neither crown has stopped asking about it.' },
            { if: { flag: 'q2_choice', is: 'crown' }, text: '{Cast:crown.banner}’s men walk taller since you gave them that packet. {Cast:rival_agent.title} does not smile at me any more.' },
            { if: { flag: 'q2_choice', is: 'rival' }, text: '{Cast:rival_agent.title} says the packet proves the {cast:rival} claim. Half of {cast:rival_town} believes {cast:rival_agent.him}.' }
          ],
          options: [
            { text: 'Could a company earn from its wagons?', if: { quest: 'sq_venture', is: 'unstarted' }, next: 'sq_venture_offer' },
            { text: 'My merchant has turned a profit.', if: { quest: 'sq_venture', stage: 'sq_venture_report' }, next: 'sq_venture_done' }
          ]
        },
        sq_venture_offer: {
          services: false,
          text: ['Could it! Hire a merchant, give them a purse, and let them trade as you ride. A good one buys only where they know the price elsewhere is better, and tells you every coin. Bring them to a few markets first: nobody knows a price they have not seen.'],
          options: [
            { text: 'I’ll try it.', do: [{ start: 'sq_venture' }, { stage: 'sq_venture_trade', quest: 'sq_venture', if: { follower: 'merchant' } }] },
            { text: 'I’ll stick to the sword.' }
          ]
        },
        sq_venture_done: {
          services: false,
          text: ['Profit on the first venture! Most lose their shirts. Here is a little something from the guild, and keep that merchant fed.'],
          options: [{ text: 'They will be.', do: [{ complete: 'sq_venture' }] }]
        }
      }
    },
    // Your realm's envoy, in your start town: it holds the contested fort, and asks you to keep it.
    crown_agent: {
      id: 'crown_agent',
      speaker: '{cast:crown_agent}',
      cast: 'crown_agent',
      place: '@home',
      start: [{ if: [{ quest: 'q2', stage: 'q2_choose' }, { has: 'courier_packet' }], node: 'q2' }, { if: [{ quest: 'q2', is: 'done' }, { any: [{ quest: 'q3', is: 'unstarted' }, { quest: 'q3', stage: 'q3_choose' }] }], node: 'q3_offer' }, { if: { quest: 'q4', stage: 'q4_declare' }, node: 'q4_declare' }, 'talk'],
      nodes: {
        q2: {
          services: false,
          text: ['They say you have {cast:caravan.short}’s packet. {Cast:crown.banner} would be grateful to see it, {name} — and {cast:crown.banner} remembers its friends.'],
          options: [{ text: 'Show the packet to {cast:crown.banner}.', if: [{ quest: 'q2', stage: 'q2_choose' }, { has: 'courier_packet' }], do: [{ take: 'courier_packet' }, { set: 'q2_choice', to: 'crown' }, { rep: '@crown', by: 25 }, { rep: '@rival', by: -10 }, { complete: 'q2' }], next: 'q2_thanks' }, { text: 'Not yet.' }]
        },

        q3_offer: {
          services: false,
          text: [
            '{Cast:rival.a} supply column is camped on the {cast:rival_fort.place} road, feeding their garrison. Break it, and {cast:fort.place} stays {cast:crown.colour}. A hundred and twenty crowns, and {cast:crown.banner}’s gratitude.',
            { if: { flag: 'q3_heard_rival' }, text: 'I hear {cast:rival_agent.title} has made you an offer too. Choose wisely — or profitably.' }
          ],
          options: [
            { text: 'I’ll ride for {cast:crown.banner}.', do: [{ start: 'q3' }, { set: 'q3_side', to: 'crown' }, { stage: 'q3_strike_rival', quest: 'q3' }], next: 'q3_go' },
            { text: 'Sell {cast:rival_agent.title}’s plans to {cast:crown.banner} (100 crowns).', if: { flag: 'q3_heard_rival' }, do: [{ start: 'q3' }, { set: 'q3_side', to: 'sold_to_crown' }, { gold: 100 }, { rep: '@crown', by: 10 }, { rep: '@rival', by: -25 }, { stage: 'q3_road', quest: 'q3' }], next: 'q3_sold' },
            { text: 'I’ll fight for neither banner. I’ll guard the road.', do: [{ start: 'q3' }, { set: 'q3_side', to: 'road' }, { stage: 'q3_road', quest: 'q3' }], next: 'q3_refused' },
            { text: 'Let me think about it.', do: [{ start: 'q3' }, { set: 'q3_heard_crown' }] }
          ]
        },
        q3_go: {
          services: false,
          text: ['Good. Your journal has the road. Be quick — columns do not wait.'],
          options: [{ text: 'On my way.' }]
        },
        q3_sold: {
          services: false,
          text: ['A hundred crowns for knowing where they mean to strike. A fair trade — and {cast:rival_agent.title} will never know who told us. While both banners chase shadows, the road is anyone’s. Watch yourself out there.'],
          options: [{ text: 'Pleasure doing business.' }]
        },
        q3_refused: {
          services: false,
          text: ['Neither banner? Then may the road thank you, because I will not.'],
          options: [{ text: 'Someone has to.' }]
        },

        q4_declare: {
          services: false,
          text: ['{Cast:rival.banner} has marched on {cast:fort.place}. One battle will settle it. Stand with {cast:crown.banner}, {name}, and {cast:crown.banner} will stand with you.'],
          options: [
            { text: 'I stand with {cast:crown.banner} at {cast:fort.place}.', do: [{ set: 'q4_side', to: 'crown' }, { stage: 'q4_field_crown', quest: 'q4' }], next: 'q4_sworn' },
            { text: 'Not yet.' }
          ]
        },
        q4_sworn: {
          services: false,
          text: ['Then ride for {cast:fort.place}. Win the field, and the parley will listen to you.'],
          options: [{ text: 'To {cast:fort.place}.' }]
        },
        q2_thanks: {
          services: false,
          text: ['Two charters… and only one of them true. {Cast:crown.banner}’s lawyers will know which. You have done {cast:crown} a service it will not forget.'],
          options: [{ text: 'See that it doesn’t.' }]
        },
        talk: {
          cycle: true,
          text: [
            '{Cast:fort.place} has been {cast:crown.banner}’s for thirty years. Paper will not change that.',
            'Keep the roads clear and {cast:crown.banner} keeps your purse full. Simple.',
            { if: { flag: 'q2_choice', is: 'crown' }, text: 'The packet you brought us has {cast:rival.banner} scrambling. Well done.' },
            { if: { flag: 'q2_choice', is: 'rival' }, text: 'You gave that packet to {cast:rival_agent.title}. I hope {cast:rival_agent.his} gold was worth it.' },
            { if: { flag: 'q2_choice', is: 'kept' }, text: 'You still have that packet, I hear. {Cast:crown.banner} would pay well for it — if you ever tire of carrying it.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'crown' }], text: 'The {cast:rival} column will not trouble {cast:fort.place} again. Good work.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'rival' }], text: 'You broke {cast:crown.a} column. I will not forget whose side you chose.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'road' }], text: 'Neither banner, eh? The carters sing your name. Our ruler does not.' }
          ],
          options: [{ text: 'Any work on the frontier?', if: [{ quest: 'sq_border', is: 'unstarted' }, { not: { standing: '@crown', is: 'hostile' } }], next: 'sq_border_offer' }]
        },
        sq_border_offer: {
          services: false,
          text: ['Raiders are burning farms between {cast:border} and {cast:fort.place}. I have a watch posted near {cast:border}; they are too few to attack, but if they hear a fight they will ride to it. Seventy crowns if you break the raiders.'],
          options: [
            { text: 'I’ll break them.', do: [{ start: 'sq_border' }] },
            { text: 'Not now.' }
          ]
        }
      }
    },
    // The rival realm's envoy, in its town: it claims the contested fort by an imperial charter.
    rival_agent: {
      id: 'rival_agent',
      speaker: '{cast:rival_agent}',
      cast: 'rival_agent',
      place: '@rival_town',
      start: [{ if: [{ quest: 'q2', stage: 'q2_choose' }, { has: 'courier_packet' }], node: 'q2' }, { if: [{ quest: 'q2', is: 'done' }, { any: [{ quest: 'q3', is: 'unstarted' }, { quest: 'q3', stage: 'q3_choose' }] }], node: 'q3_offer' }, { if: { quest: 'q4', stage: 'q4_declare' }, node: 'q4_declare' }, 'talk'],
      nodes: {
        q2: {
          services: false,
          text: ['{Cast:caravan.short} tells me you recovered {cast:caravan.his} packet. Imperial law belongs to those who keep it, {name}. Let me see it.'],
          options: [{ text: 'Show the packet to {cast:rival_agent.title}.', if: [{ quest: 'q2', stage: 'q2_choose' }, { has: 'courier_packet' }], do: [{ take: 'courier_packet' }, { set: 'q2_choice', to: 'rival' }, { rep: '@rival', by: 25 }, { rep: '@crown', by: -10 }, { complete: 'q2' }], next: 'q2_thanks' }, { text: 'Not yet.' }]
        },

        q3_offer: {
          services: false,
          text: [
            '{Cast:crown.a} column holds the {cast:fort.place} road, choking our couriers. Break it, and the law will have room to breathe. A hundred and twenty crowns, and {cast:rival.banner}’s thanks.',
            { if: { flag: 'q3_heard_crown' }, text: 'I hear {cast:crown_agent} has made you an offer too. Choose wisely — or profitably.' }
          ],
          options: [
            { text: 'I’ll ride for {cast:rival.banner}.', do: [{ start: 'q3' }, { set: 'q3_side', to: 'rival' }, { stage: 'q3_strike_crown', quest: 'q3' }], next: 'q3_go' },
            { text: 'Sell {cast:crown.banner}’s plans to {cast:rival_agent.title} (100 crowns).', if: { flag: 'q3_heard_crown' }, do: [{ start: 'q3' }, { set: 'q3_side', to: 'sold_to_rival' }, { gold: 100 }, { rep: '@rival', by: 10 }, { rep: '@crown', by: -25 }, { stage: 'q3_road', quest: 'q3' }], next: 'q3_sold' },
            { text: 'I’ll fight for neither banner. I’ll guard the road.', do: [{ start: 'q3' }, { set: 'q3_side', to: 'road' }, { stage: 'q3_road', quest: 'q3' }], next: 'q3_refused' },
            { text: 'Let me think about it.', do: [{ start: 'q3' }, { set: 'q3_heard_rival' }] }
          ]
        },
        q3_go: {
          services: false,
          text: ['Good. Your journal has the road. Be quick — columns do not wait.'],
          options: [{ text: 'On my way.' }]
        },
        q3_sold: {
          services: false,
          text: ['A hundred crowns for knowing where they mean to strike. A fair trade — and {cast:crown_agent} will never know who told us. While both banners chase shadows, the road is anyone’s. Watch yourself out there.'],
          options: [{ text: 'Pleasure doing business.' }]
        },
        q3_refused: {
          services: false,
          text: ['Neither banner? Then may the road thank you, because I will not.'],
          options: [{ text: 'Someone has to.' }]
        },

        q4_declare: {
          services: false,
          text: ['{Cast:crown.banner} has drawn up its host before {cast:fort.place}. One battle will decide whether the law comes home. Stand with us, {name}.'],
          options: [
            { text: 'I stand with {cast:rival.banner} at {cast:fort.place}.', do: [{ set: 'q4_side', to: 'rival' }, { stage: 'q4_field_rival', quest: 'q4' }], next: 'q4_sworn' },
            { text: 'Not yet.' }
          ]
        },
        q4_sworn: {
          services: false,
          text: ['Then ride for {cast:fort.place}. Win the field, and the parley will listen to you.'],
          options: [{ text: 'To {cast:fort.place}.' }]
        },
        q2_thanks: {
          services: false,
          text: ['Two charters, and one of them a forgery that favours {cast:crown} — I would stake my seat on it. {Cast:rival.banner} owes you, {name}.'],
          options: [{ text: 'I’ll remember that.' }]
        },
        talk: {
          cycle: true,
          text: [
            '{Cast:fort.place} was granted by charter, not won by the sword. The law is on our side.',
            '{Cast:rival_town} remembers the empire’s order. The roads were safe then.',
            { if: { flag: 'q2_choice', is: 'rival' }, text: 'The packet you brought me is in the court archive. {Cast:crown}’s claim is crumbling.' },
            { if: { flag: 'q2_choice', is: 'crown' }, text: 'You handed that packet to {cast:crown.banner}. I hope you know what you have done.' },
            { if: { flag: 'q2_choice', is: 'kept' }, text: 'You still keep that packet. The court would welcome it — whenever you choose.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'rival' }], text: 'The {cast:fort.place} road is open to our couriers again. The court is grateful.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'crown' }], text: 'You cut down our column for {cast:crown.banner}. The law has a long memory.' },
            { if: [{ quest: 'q3', is: 'done' }, { flag: 'q3_side', is: 'road' }], text: 'You guarded the road for everyone. Perhaps there is a third way after all.' }
          ]
        }
      }
    },
    // GDD §10: Mara joins after Q2 "for a modest cost or through a short trust dialogue". She already
    // knows where the caravan master's packet went; an honest answer earns her trust, a lie costs it.
    // P10-04: she waits in your start town.
    mara: {
      id: 'mara',
      speaker: 'Mara',
      place: '@home',
      tag: 'Scout',
      companion: 'mara', // P10-G3: drawn in her own look (data/companions.js)
      // She turns up after Q2, until she joins (or is gone for good).
      visible: [{ quest: 'q2', is: 'done' }, { not: { companion: 'mara' } }, { not: { flag: 'mara_gone' } }, { not: { flag: 'mara_scouting' } }],
      start: [
        { if: { companion: 'mara' }, node: 'with_us' },
        { if: { flag: 'mara_met' }, node: 'verdict' },
        'meet'
      ],
      nodes: {
        meet: {
          services: false,
          text: [
            'You are the one who found {cast:caravan.short}’s packet. I am Mara. I scouted these roads for the empire, back when there was an empire.',
            'I have been looking for someone worth riding with. I do not ride with fools, and I do not ride with liars.',
            { if: { flag: 'mara_saved' }, text: 'And you rode into that clash for me before you even knew my name. I owe you.' }
          ],
          options: [
            { text: 'Then ask me what you want to know.', do: [{ set: 'mara_met' }], next: 'packet' },
            { text: 'I’m not looking for company.' }
          ]
        },
        packet: {
          services: false,
          text: ['So. Where did the packet go?'],
          options: [
            { text: 'To {cast:crown_agent} and {cast:crown.banner}.', if: { flag: 'q2_choice', is: 'crown' }, do: [{ add: 'mara_trust' }], next: 'why' },
            { text: 'To {cast:crown_agent} and {cast:crown.banner}.', if: { not: { flag: 'q2_choice', is: 'crown' } }, do: [{ set: 'mara_lied' }], next: 'why' },
            { text: 'To {cast:rival_agent}.', if: { flag: 'q2_choice', is: 'rival' }, do: [{ add: 'mara_trust' }], next: 'why' },
            { text: 'To {cast:rival_agent}.', if: { not: { flag: 'q2_choice', is: 'rival' } }, do: [{ set: 'mara_lied' }], next: 'why' },
            { text: 'I kept it.', if: { flag: 'q2_choice', is: 'kept' }, do: [{ add: 'mara_trust' }], next: 'why' },
            { text: 'I kept it.', if: { not: { flag: 'q2_choice', is: 'kept' } }, do: [{ set: 'mara_lied' }], next: 'why' },
            { text: 'That’s my business.', next: 'why' }
          ]
        },
        why: {
          services: false,
          text: [
            { if: { flag: 'mara_lied' }, text: 'Hm. Wenna sells stories as well as secrets, and that is not the one I bought.' },
            { if: { flag: 'mara_trust' }, text: 'That matches what I heard. Good.' },
            'One more. Why do you fight, {name}?'
          ],
          options: [
            { text: 'For coin. Someone has to pay for the bread.', do: [{ set: 'mara_why', to: 'coin' }], next: 'verdict' },
            { text: 'For the people on these roads.', do: [{ set: 'mara_why', to: 'people' }], next: 'verdict' },
            { text: 'For a name people will remember.', do: [{ set: 'mara_why', to: 'name' }], next: 'verdict' }
          ]
        },
        verdict: {
          services: false,
          text: [
            { if: [{ flag: 'mara_trust', gte: 1 }, { not: { flag: 'mara_lied' } }], text: 'You told me the truth when it would have been easy not to. That is enough. I will ride with you — no coin.' },
            { if: [{ flag: 'mara_saved' }, { not: [{ flag: 'mara_trust', gte: 1 }, { not: { flag: 'mara_lied' } }] }], text: 'You came for me on the road. That buys more trust than any answer. I will ride with you — no coin.' },
            { if: { not: { any: [{ flag: 'mara_saved' }, [{ flag: 'mara_trust', gte: 1 }, { not: { flag: 'mara_lied' } }]] } }, text: 'I do not know you well enough to work for nothing. A hundred crowns, and I will ride with you and earn every one.' }
          ],
          options: [
            { text: 'Welcome to the company, Mara.', if: [{ any: [{ flag: 'mara_saved' }, [{ flag: 'mara_trust', gte: 1 }, { not: { flag: 'mara_lied' } }]] }, { room: 1 }], do: [{ companion: 'mara' }], next: 'joined' },
            { text: 'Pay 100 crowns.', if: [{ not: { any: [{ flag: 'mara_saved' }, [{ flag: 'mara_trust', gte: 1 }, { not: { flag: 'mara_lied' } }]] } }, { gold: 100 }, { room: 1 }], do: [{ gold: -100 }, { companion: 'mara' }], next: 'joined' },
            { text: 'My company is full. Later.', if: { not: { room: 1 } } },
            { text: 'Not now.' }
          ]
        },
        joined: {
          services: false,
          text: ['Then let us go. I know a few roads the Reavers do not — you will travel faster with me.'],
          options: [{ text: 'Lead on.' }]
        },
        with_us: {
          services: false,
          cycle: true,
          text: [
            'The low roads flood in spring. Keep to the high track past {cast:fence_town}.',
            'Both crowns want {cast:fort.place}. Neither asked the people who live under it.',
            { if: { flag: 'mara_saved' }, text: 'I have not forgotten that you came for me on the road. I never will.' },
            { if: { companion: 'mara', is: 'fit' }, text: 'I am ready when you are.' },
            { if: { not: { companion: 'mara', is: 'fit' } }, text: 'Give me a day or two. That last fight took more out of me than I let on.' },
            { if: { quest: 'sq_mara_post', is: 'done' }, text: 'I passed a milestone today and did not look behind it for a message. First time in years.' }
          ],
          // P13-09: three conversations that open with days together, and one request.
          options: [
            { text: 'Tell me about scouting for the empire.', fresh: true, if: [{ together: { id: 'mara', days: 2 } }, { not: { flag: 'mara_talk1' } }], next: 'past' },
            { text: 'What are you looking for, Mara?', fresh: true, if: [{ flag: 'mara_talk1' }, { together: { id: 'mara', days: 8 } }, { not: { flag: 'mara_talk2' } }], next: 'wants' },
            { text: 'You watch me. What do you see?', fresh: true, if: [{ flag: 'mara_talk2' }, { together: { id: 'mara', days: 18 } }, { not: { flag: 'mara_talk3' } }], next: 'you' },
            { text: 'Who did you scout with?', fresh: true, if: [{ quest: 'sq_mara_post', is: 'unstarted' }, { flag: 'mara_talk1' }, { together: { id: 'mara', days: 5 } }], next: 'sq_mara_post_offer' }
          ]
        },
        past: {
          services: false,
          text: ['You ride ahead, alone, and you come back and say what you saw. People think the riding is the hard part.', 'I once told a legate there was no bridge where his map had one. He marched to it anyway. Two days. He stood on the bank and looked at the map, and then at me, as if I had taken it.'],
          options: [
            { text: 'I’d have listened.', do: [{ set: 'mara_talk1' }], next: 'past_listen' },
            { text: 'Had you taken it?', do: [{ set: 'mara_talk1' }], next: 'past_taken' }
          ]
        },
        past_listen: { services: false, text: ['You might have. That is why I am telling it to you, and not to him.'], options: [{ text: 'Go on ahead, then.' }] },
        past_taken: { services: false, text: ['Hah. Where would I put a bridge?'], options: [{ text: 'You’d find somewhere.' }] },
        wants: {
          services: false,
          text: [
            'An empire ends and nobody tells the people at the far posts. Somebody was still lighting a signal fire a year later. I saw it from the road.',
            { if: { flag: 'mara_why', is: 'coin' }, text: 'You told me you fight for coin. That is honest. I would like to find out what I do it for.' },
            { if: { flag: 'mara_why', is: 'people' }, text: 'You told me you fight for the people on these roads. I have been looking for someone who would still say so after a wet winter.' },
            { if: { flag: 'mara_why', is: 'name' }, text: 'You told me you want a name people remember. Be careful. The empire had one of those.' },
            { if: { not: { flag: 'mara_why' } }, text: 'I suppose I am looking for something that is worth reporting back to.' }
          ],
          options: [
            { text: 'Report to me, then.', do: [{ set: 'mara_talk2' }], next: 'wants_report' },
            { text: 'Who lit the fire?', do: [{ set: 'mara_talk2' }], next: 'wants_fires' }
          ]
        },
        wants_report: { services: false, text: ['Road clear. Weather holding. Captain a little soft about strays. That is my report.'], options: [{ text: 'Noted.' }] },
        wants_fires: { services: false, text: ['I never went to see. I told myself I was in a hurry. I was not in a hurry.'], options: [{ text: 'You were tired.' }] },
        you: {
          services: false,
          text: [
            'I see where you look when you come into a room. The doors first, like everyone. Then whoever is sitting alone. Not like everyone.',
            { if: { renown: 100 }, text: 'They know your name in towns you have never visited. You still ask what theirs is.' },
            { if: { not: { renown: 100 } }, text: 'Hardly anyone knows your name yet. Enjoy it. It is the last quiet road you will have.' },
            'I have scouted for generals. I never once wondered if they got home. With you I count you in.'
          ],
          options: [{ text: 'And I you.', do: [{ set: 'mara_talk3' }] }]
        },
        sq_mara_post_offer: {
          services: false,
          text: ['There were nine posts. When the recall came, I was the one sent to carry it. I reached eight. Somebody had to miss the ninth, and I was tired, and it was snowing.', 'It stood off the road between Eastwatch and the old fort at Ashgate. There are thieves camped in it now. I want to see what is left. I should have gone years ago.'],
          options: [
            { text: 'Then we go now.', do: [{ start: 'sq_mara_post' }] },
            { text: 'When the road allows.' }
          ]
        }
      }
    },
    bandit_informant: {
      id: 'bandit_informant',
      speaker: 'Wenna the Fence',
      place: '@fence_town',
      visible: { quest: 'q2', stage: 'q2_recover' },
      start: 'offer',
      nodes: {
        offer: {
          text: [
            'Word travels fast among those who live off the road. You want {cast:caravan.short}’s packet.',
            'The lads by the river cannot read, so they hid it in a hollow oak and kept the satchel for show. Sixty crowns, and I will tell you which oak.'
          ],
          options: [
            { text: 'Pay 60 crowns.', if: { gold: 60 }, do: [{ gold: -60 }, { give: 'courier_packet' }, { set: 'q2_how', to: 'paid' }, { stage: 'q2_choose', quest: 'q2' }, { note: 'Wenna the Fence sold you the hiding place. The packet was in a hollow oak.', quest: 'q2' }], next: 'paid' },
            { text: 'Too rich for me.' }
          ]
        },
        paid: {
          text: ['Third oak past the ford, a hand’s depth down. Pleasure doing business. You never saw me.'],
          options: [{ text: 'Saw who?' }]
        }
      }
    },

    // ---- W-05c: people of the lands beyond the March, each with an errand that shows their land.
    hrothgard_steward: {
      id: 'hrothgard_steward',
      speaker: 'Steward Ingrid',
      place: 'hrothgard',
      start: 'talk',
      nodes: {
        talk: {
          cycle: true,
          text: [
            'You come up from the March? Then you have seen what two crowns do to a country. Here the clans keep the hills, and the hills keep the clans.',
            'Our axes are heavy and our feet are slow, southerner. We do not need to be quick. We need to be standing when the others are not.',
            'Timber and iron go down to the coast; wine comes back up. The road through the pass is the only road that matters.',
            { if: { quest: 'sq_pass', is: 'done' }, text: 'The pass is open and the carts are moving. The clans have long memories, for friends as well.' }
          ],
          options: [
            { text: 'Is there work for a sword?', if: [{ quest: 'sq_pass', is: 'unstarted' }, { not: { standing: 'hrothmark', is: 'hostile' } }], next: 'sq_pass_offer' },
            { text: 'The pass is open.', if: { quest: 'sq_pass', stage: 'sq_pass_report' }, next: 'sq_pass_done' }
          ]
        },
        sq_pass_offer: {
          services: false,
          text: ['Raiders have walled off the pass on the Greywall road, where it climbs between the peaks. No carts come up, none go down. Eighty crowns, and the clans will know your name, if you clear it.'],
          options: [
            { text: 'I’ll open the pass.', do: [{ start: 'sq_pass' }] },
            { text: 'Not my mountains.' }
          ]
        },
        sq_pass_done: {
          services: false,
          text: ['So I heard: the first carts came through this morning. Here is your silver. Drink with us before you go back down to your squabbling kings.'],
          options: [{ text: 'Gladly.', do: [{ complete: 'sq_pass' }] }]
        }
      }
    },
    vessara_factor: {
      id: 'vessara_factor',
      speaker: 'Factor Salviati',
      place: 'vessara',
      start: 'talk',
      nodes: {
        talk: {
          cycle: true,
          text: [
            'The League has no king, traveller. It has a ledger. Everything here is for sale, and everything has its price, written down.',
            'Our crossbowmen are not brave. They do not need to be: a bolt does not care who is brave.',
            'Wine and salt are cheap on this coast; timber and iron are not. A sensible company carries the one north and the other south.',
            { if: { quest: 'sq_timber', is: 'done' }, text: 'The yards are hammering again, thanks to your timber. The League remembers a good supplier.' }
          ],
          options: [
            { text: 'Anything worth carrying?', if: [{ quest: 'sq_timber', is: 'unstarted' }, { not: { standing: 'vessaro', is: 'hostile' } }], next: 'sq_timber_offer' },
            { text: 'The timber is delivered.', if: { quest: 'sq_timber', stage: 'sq_timber_report' }, next: 'sq_timber_done' }
          ]
        },
        sq_timber_offer: {
          services: false,
          text: ['The shipyards are starved of timber. Up north it lies in heaps: buy it in the highlands, sell it here at our market, and the League adds sixty crowns to whatever profit you make.'],
          options: [
            { text: 'I’ll fetch your timber.', do: [{ start: 'sq_timber' }] },
            { text: 'Too far to haul beams.' }
          ]
        },
        sq_timber_done: {
          services: false,
          text: ['Every beam paid for and logged. Sixty crowns, as agreed: the League always pays what it writes down.'],
          options: [{ text: 'A pleasure.', do: [{ complete: 'sq_timber' }] }]
        }
      }
    },
    merrow_clerk: {
      id: 'merrow_clerk',
      speaker: 'Clerk of the Council',
      place: 'merrow',
      start: 'talk',
      nodes: {
        talk: {
          cycle: true,
          text: [
            'Welcome to Merrow, where no crown is worth more than its weight. The Council asks only that you pay your harbour dues.',
            'Swords are the city’s second trade, after cloth. You will find no better company for hire anywhere on the coast.',
            'Valedorn, Aurelian, the clans, the League: all of them trade here, and none of them rule here. That is how we like it.',
            { if: { quest: 'sq_lights', is: 'done' }, text: 'Ships are coming in whole again. The Council has entered your name on the good side of the ledger.' }
          ],
          options: [
            { text: 'Does the Council need a captain?', if: [{ quest: 'sq_lights', is: 'unstarted' }, { not: { standing: 'merrow', is: 'hostile' } }], next: 'sq_lights_offer' },
            { text: 'The false lights are out.', if: { quest: 'sq_lights', stage: 'sq_lights_report' }, next: 'sq_lights_done' }
          ]
        },
        sq_lights_offer: {
          services: false,
          text: ['Wreckers on the west coast are hanging lanterns on the rocks, and ships bound here run aground on them. The Council will pay ninety crowns to put the lights out, but it wants its own steel there: hire at least one of our sell-swords first.'],
          options: [
            { text: 'I’ll hire your swords and go.', do: [{ start: 'sq_lights' }] },
            { text: 'Find another captain.' }
          ]
        },
        sq_lights_done: {
          services: false,
          text: ['The Council thanks you, in the form it prefers: coin. Ninety crowns. Do come back; Merrow always has work for those who finish it.'],
          options: [{ text: 'I will.', do: [{ complete: 'sq_lights' }] }]
        }
      }
    },
    // ---- P7-06: companions of the wider world (data/companions.js, js/retinue.js) ----
    sigrun: {
      id: 'sigrun',
      speaker: 'Sigrun',
      place: 'hrothgard',
      visible: { not: { flag: 'sigrun_joined' } },
      tag: 'Huntress',
      companion: 'sigrun', // P13-09: in their own look, as Mara
      // P13-09: once they ride with you they speak from the Party screen: three conversations, each opening
      // with days together and loyalty, and one request.
      start: [{ if: { companion: 'sigrun' }, node: 'with_us' }, 'talk'],
      nodes: {
        with_us: {
          services: false,
          cycle: true,
          text: [
            'Sit, if you are sitting. I talk better with a whetstone in my hand.',
            'The company marches well. Loud, but well.',
            { if: { quest: 'sq_sigrun_torch', is: 'done' }, text: 'I sleep through the night now. It is a strange thing to get used to.' },
            { if: { quest: 'sq_sigrun_torch', is: 'active' }, text: 'The Broken Tower, captain. I have not forgotten. I doubt you have.' }
          ],
          options: [
            { text: 'What was your home like?', fresh: true, if: [{ together: { id: 'sigrun', days: 2 } }, { not: { flag: 'sigrun_talk1' } }], next: 'past' },
            { text: 'What will you do when the raiders are gone?', fresh: true, if: [{ flag: 'sigrun_talk1' }, { together: { id: 'sigrun', days: 8 } }, { loyalty: { id: 'sigrun', min: 60 } }, { not: { flag: 'sigrun_talk2' } }], next: 'wants' },
            { text: 'What do you make of me, Sigrun?', fresh: true, if: [{ flag: 'sigrun_talk2' }, { together: { id: 'sigrun', days: 18 } }, { loyalty: { id: 'sigrun', min: 65 } }, { not: { flag: 'sigrun_talk3' } }], next: 'you' },
            { text: 'You keep looking east. What is there?', fresh: true, if: [{ quest: 'sq_sigrun_torch', is: 'unstarted' }, { flag: 'sigrun_talk1' }, { together: { id: 'sigrun', days: 5 } }, { loyalty: { id: 'sigrun', min: 60 } }], next: 'sq_sigrun_torch_offer' }
          ]
        },
        past: {
          services: false,
          text: ['The Steading? One long hall, eleven goats and a roof my brother Leif swore he had mended. He had not. We slept with a bucket between us every spring.', 'I was out hunting when they came. I saw the smoke from the ridge. I ran the whole way, and I was too late by the whole way.'],
          options: [
            { text: 'I’m sorry about your brother.', do: [{ set: 'sigrun_talk1' }], next: 'past_leif' },
            { text: 'You couldn’t have known.', do: [{ set: 'sigrun_talk1' }], next: 'past_known' }
          ]
        },
        past_leif: { services: false, text: ['So am I. He was a bad carpenter and a good man. Say his name now and then. It helps more than sorry.'], options: [{ text: 'Leif.' }] },
        past_known: { services: false, text: ['No. I have told myself so every night. One day I expect to believe it.'], options: [{ text: 'One day.' }] },
        wants: {
          services: false,
          text: ['Gone? Raiders are like mice. But say it happened.', 'I would build again. Not at the Steading; let the grass have it. Somewhere with a view of the road, so I can see who is coming. And a dry roof.'],
          options: [
            { text: 'I’d help you raise it.', do: [{ set: 'sigrun_talk2' }], next: 'wants_help' },
            { text: 'You’d miss the road.', do: [{ set: 'sigrun_talk2' }], next: 'wants_road' }
          ]
        },
        wants_help: { services: false, text: ['You? I have seen you put up a tent. You may carry the beams.'], options: [{ text: 'Fair.' }] },
        wants_road: { services: false, text: ['Hm. Perhaps. I did not think I would like any of this. The noise, the bad soup. People asking if I have eaten.'], options: [{ text: 'Have you eaten?' }] },
        you: {
          services: false,
          text: [
            'You want it plain? Good. I only have plain.',
            { if: { lastBattle: 'lost' }, text: 'We lost the last one. You did not blame the line for it. I noticed.' },
            { if: { not: { lastBattle: 'lost' } }, text: 'You do not send people where you would not stand. I have followed chiefs with twice your name who did.' },
            'In the clans, when you trust someone, you tell them where you sleep. I sleep by the third cart. There.'
          ],
          options: [{ text: 'I’ll know where to find you.', do: [{ set: 'sigrun_talk3' }] }]
        },
        sq_sigrun_torch_offer: {
          services: false,
          text: ['The band at the Steading is broken, and I said my feud was done. I was wrong. I counted the dead. The man who held the torch was not there.', 'His name is Hask. He has a burned hand and a new band, at the Broken Tower in the east. I want to look at him. Will you come?'],
          options: [
            { text: 'We’ll find him together.', do: [{ start: 'sq_sigrun_torch' }] },
            { text: 'Not yet, Sigrun.' }
          ]
        },
        talk: {
          cycle: true,
          text: ['Sigrun sharpens an axe by the hearth and does not look up. Raiders burned my hall at the Steading. I ride with no one until they are broken.', 'The clans fight in a wedge. You would do well to learn it.'],
          options: [
            { text: 'Will you ride with my company?', if: { quest: 'sq_sigrun', is: 'unstarted' }, next: 'sq_sigrun_offer' },
            { text: 'The Steading raiders are broken.', if: { quest: 'sq_sigrun', stage: 'sq_sigrun_report' }, next: 'sq_sigrun_done' }
          ]
        },
        sq_sigrun_offer: {
          services: false,
          text: ['Break the raiders at the Steading, north in the hills, and I will ride with you. Not for coin alone: I want to see them broken.'],
          options: [
            { text: 'I’ll break them.', do: [{ start: 'sq_sigrun' }] },
            { text: 'Not my feud.' }
          ]
        },
        sq_sigrun_done: {
          services: false,
          text: ['Then my feud is done, and my axe is yours. Eight crowns a week, and never pay a Reaver to pass: I would sooner fight.'],
          options: [
            { text: 'Ride with us, Sigrun.', if: [{'room': 1}], do: [{'complete': 'sq_sigrun'}, {'retinue': 'sigrun'}] },
            { text: 'My company is full. Wait for me.', if: { not: { room: 1 } } },
            { text: 'Not yet.' }
          ]
        }
      }
    },
    iacopo: {
      id: 'iacopo',
      speaker: 'Iacopo',
      place: 'vessara',
      visible: { not: { flag: 'iacopo_joined' } },
      tag: 'Crossbow captain',
      companion: 'iacopo', // P13-09: in their own look, as Mara
      // P13-09: once they ride with you they speak from the Party screen: three conversations, each opening
      // with days together and loyalty, and one request.
      start: [{ if: { companion: 'iacopo' }, node: 'with_us' }, 'talk'],
      nodes: {
        with_us: {
          services: false,
          cycle: true,
          text: [
            'Captain. If this is about the dice, they were like that when I found them.',
            'I have been through the accounts. You spend too much on rope. Nobody knows why.',
            { if: { quest: 'sq_iacopo_orsola', is: 'done' }, text: 'I walked past a bank yesterday with my hood down. You have no idea.' },
            { if: { quest: 'sq_iacopo_orsola', is: 'active' }, text: 'Donna Orsola does not grow more patient, and I do not grow more brave. Vessara, captain. When you can.' }
          ],
          options: [
            { text: 'How does a captain of the League end up in debt?', fresh: true, if: [{ together: { id: 'iacopo', days: 2 } }, { not: { flag: 'iacopo_talk1' } }], next: 'past' },
            { text: 'What would you do with a full purse?', fresh: true, if: [{ flag: 'iacopo_talk1' }, { together: { id: 'iacopo', days: 8 } }, { loyalty: { id: 'iacopo', min: 60 } }, { not: { flag: 'iacopo_talk2' } }], next: 'wants' },
            { text: 'Am I a good investment, Iacopo?', fresh: true, if: [{ flag: 'iacopo_talk2' }, { together: { id: 'iacopo', days: 18 } }, { loyalty: { id: 'iacopo', min: 65 } }, { not: { flag: 'iacopo_talk3' } }], next: 'you' },
            { text: 'You went pale when someone said Vessara.', fresh: true, if: [{ quest: 'sq_iacopo_orsola', is: 'unstarted' }, { flag: 'iacopo_talk1' }, { together: { id: 'iacopo', days: 5 } }, { loyalty: { id: 'iacopo', min: 60 } }], next: 'sq_iacopo_orsola_offer' }
          ]
        },
        past: {
          services: false,
          text: ['Slowly, and then at a card table. No. That is the story I tell. It gets a laugh.', 'I had sixty crossbows on a hill above the salt road. The order was to hold. I held a quarter of an hour too long, and then I ordered them to run. Thirty-one came down the hill.'],
          options: [
            { text: 'You got thirty-one out.', do: [{ set: 'iacopo_talk1' }], next: 'past_out' },
            { text: 'Why tell the other story?', do: [{ set: 'iacopo_talk1' }], next: 'past_why' }
          ]
        },
        past_out: { services: false, text: ['That is one way to write the sum. Thank you. I have only ever seen it written the other way.'], options: [{ text: 'Write it my way.' }] },
        past_why: { services: false, text: ['Because people buy a drink for a gambler. Nobody knows what to buy the other fellow.'], options: [{ text: 'Same drink. I’ll buy.' }] },
        wants: {
          services: false,
          text: ['Pay everyone. Every last one, on one morning, and walk down the middle of the street at noon with nobody to cross it for.', 'After that? A small shop. Scales, ink, a bell on the door. I would be bored to tears. I think about it all the time.'],
          options: [
            { text: 'I’d be your first customer.', do: [{ set: 'iacopo_talk2' }], next: 'wants_shop' },
            { text: 'You’d be back within a month.', do: [{ set: 'iacopo_talk2' }], next: 'wants_back' }
          ]
        },
        wants_shop: { services: false, text: ['Then you would pay full price. Friendship is one thing.'], options: [{ text: 'Naturally.' }] },
        wants_back: { services: false, text: ['Two weeks. Do not tell the others. I have a reputation for wanting to leave.'], options: [{ text: 'Your secret’s safe.' }] },
        you: {
          services: false,
          text: [
            'Let me see. Risky. Unpredictable. Sleeps in fields.',
            { if: { gold: 500 }, text: 'On the other side of the page: there is coin in the chest, and it goes to the people who earned it. I checked. Twice.' },
            { if: { not: { gold: 500 } }, text: 'On the other side of the page: the chest is half empty, and nobody has left. That is not in any ledger I know.' },
            'I have stopped looking for a better offer, captain. I thought you should have that in writing, but I find I would rather just say it.'
          ],
          options: [{ text: 'I’ll take it as signed.', do: [{ set: 'iacopo_talk3' }] }]
        },
        sq_iacopo_orsola_offer: {
          services: false,
          text: ['You paid the moneylender. There is one more, and I ought to have said so. Donna Orsola. She sold me sixty crossbows on my word alone, and twenty-nine of them are still on that hill.', 'She never sent a collector. She never even wrote. It is much worse. Come with me to Vessara? I would like not to be alone when I knock.'],
          options: [
            { text: 'We’ll knock together.', do: [{ start: 'sq_iacopo_orsola' }] },
            { text: 'Another time.' }
          ]
        },
        talk: {
          cycle: true,
          text: ['A thin man with ink on his fingers counts coins that are not his. Iacopo, once a crossbow captain of the League. Now I owe a moneylender 120 crowns.', 'My bolts go where I point them, and I know the price of everything. Pay me on time and I will never leave you.'],
          options: [
            { text: 'Would you keep my company’s books?', if: { quest: 'sq_iacopo', is: 'unstarted' }, next: 'sq_iacopo_offer' },
            { text: 'Here are your 120 crowns.', if: { quest: 'sq_iacopo', stage: 'sq_iacopo_pay' }, next: 'sq_iacopo_done' }
          ]
        },
        sq_iacopo_offer: {
          services: false,
          text: ['Settle my debt, 120 crowns, and I am yours. Twelve a week after that, and on time: a man who is not paid does not stay.'],
          options: [
            { text: 'I’ll settle it.', do: [{ start: 'sq_iacopo' }] },
            { text: 'Too dear.' }
          ]
        },
        sq_iacopo_done: {
          services: false,
          text: ['Paid, and logged. Iacopo of Vessara is at your service.'],
          options: [
            { text: 'Welcome to the company.', if: [{'room': 1}, {'gold': 120}], do: [{'gold': -120}, {'complete': 'sq_iacopo'}, {'retinue': 'iacopo'}] },
            { text: 'My company is full. Wait for me.', if: { not: { room: 1 } } },
            { text: 'Not yet.' }
          ]
        }
      }
    },
    livia: {
      id: 'livia',
      speaker: 'Livia',
      place: 'tessaro',
      visible: { not: { flag: 'livia_joined' } },
      tag: 'Medic',
      companion: 'livia', // P13-09: in their own look, as Mara
      // P13-09: once they ride with you they speak from the Party screen: three conversations, each opening
      // with days together and loyalty, and one request.
      start: [{ if: { companion: 'livia' }, node: 'with_us' }, 'talk'],
      nodes: {
        with_us: {
          services: false,
          cycle: true,
          text: [
            'Show me your hands. Hm. Wash them, and then talk to me.',
            'Everyone has eaten, and everyone who should be lying down is lying down. Ask me again in an hour.',
            { if: { quest: 'sq_livia_tribune', is: 'done' }, text: 'I signed a letter with my whole name this morning. It looked very long.' },
            { if: { quest: 'sq_livia_tribune', is: 'active' }, text: 'I keep rehearsing what I will say to him. It gets shorter each time.' }
          ],
          options: [
            { text: 'Why did you join the legion at all?', fresh: true, if: [{ together: { id: 'livia', days: 2 } }, { not: { flag: 'livia_talk1' } }], next: 'past' },
            { text: 'What keeps you going, Livia?', fresh: true, if: [{ flag: 'livia_talk1' }, { together: { id: 'livia', days: 8 } }, { loyalty: { id: 'livia', min: 60 } }, { not: { flag: 'livia_talk2' } }], next: 'wants' },
            { text: 'Do you think I’m doing right?', fresh: true, if: [{ flag: 'livia_talk2' }, { together: { id: 'livia', days: 18 } }, { loyalty: { id: 'livia', min: 65 } }, { not: { flag: 'livia_talk3' } }], next: 'you' },
            { text: 'You hide your face near legion men.', fresh: true, if: [{ quest: 'sq_livia_tribune', is: 'unstarted' }, { flag: 'livia_talk1' }, { together: { id: 'livia', days: 5 } }, { loyalty: { id: 'livia', min: 60 } }], next: 'sq_livia_tribune_offer' }
          ]
        },
        past: {
          services: false,
          text: ['They came to Tessaro when I was seventeen and asked who could sew. I thought they meant cloaks.', 'I was good at it. Six years. Then we were sent to empty a village that had hidden its grain, and afterwards I was told to bandage our own men first. There was nothing wrong with our own men. So I bandaged the village, and then I kept walking.'],
          options: [
            { text: 'That took courage.', do: [{ set: 'livia_talk1' }], next: 'past_brave' },
            { text: 'Do you regret it?', do: [{ set: 'livia_talk1' }], next: 'past_regret' }
          ]
        },
        past_brave: { services: false, text: ['It took shoes. I did not think about courage until much later, and by then it was raining.'], options: [{ text: 'Both, then.' }] },
        past_regret: { services: false, text: ['Not the leaving. The six years, sometimes. But I learned to sew in them, so I try to spend it well.'], options: [{ text: 'You do.' }] },
        wants: {
          services: false,
          text: ['Small things. A fever that breaks. A road where a girl can take eggs to market and come home with the money.', 'I used to want to mend everything. Now I pick the nearest thing and mend that. Then the next nearest.'],
          options: [
            { text: 'What’s nearest today?', do: [{ set: 'livia_talk2' }], next: 'wants_near' },
            { text: 'That sounds tiring.', do: [{ set: 'livia_talk2' }], next: 'wants_rest' }
          ]
        },
        wants_near: { services: false, text: ['The cook’s tooth. He says it is nothing. He has said it very carefully, out of one side of his mouth.'], options: [{ text: 'I’ll hold him down.' }] },
        wants_rest: { services: false, text: ['It is. But I sleep, and I did not always. You could try it. I have seen your lamp.'], options: [{ text: 'I’ll put it out earlier.' }] },
        you: {
          services: false,
          text: [
            'I think you ask. The legion never did. Nobody there ever came to the medic’s tent with that question.',
            { if: { soldiers: 20 }, text: 'You have a great many people trusting you now. Learn their names, as many as you can. It makes the orders harder to give, and it ought to.' },
            { if: { not: { soldiers: 20 } }, text: 'You know every name in this company. Keep that, when it grows. It makes the orders harder to give, and it ought to.' },
            'I would tell you if I thought you were wrong. I promise you that. It is most of why I stay.'
          ],
          options: [{ text: 'I’ll hold you to it.', do: [{ set: 'livia_talk3' }] }]
        },
        sq_livia_tribune_offer: {
          services: false,
          text: ['On the legion’s roll I am still a deserter. While my name stands there, my mother cannot sell a hen in Castra Nova without someone asking where I am.', 'Tribune Varro keeps that roll. He was not a cruel man. He just never asked what the orders were for. I want to stand in front of him and say why I left. Will you come?'],
          options: [
            { text: 'I’ll stand beside you.', do: [{ start: 'sq_livia_tribune' }] },
            { text: 'Let it rest a while.' }
          ]
        },
        talk: {
          cycle: true,
          text: ['A woman with an Aurelian shield on her back binds a farmer’s hand. Livia. Six years I patched up the legion’s wounded, until I saw what it did to people like these.', 'Deserters from my own legion robbed this village. I want them answered for.'],
          options: [
            { text: 'Will you join my company?', if: { quest: 'sq_livia', is: 'unstarted' }, next: 'sq_livia_offer' },
            { text: 'The deserters are broken.', if: { quest: 'sq_livia', stage: 'sq_livia_report' }, next: 'sq_livia_done' }
          ]
        },
        sq_livia_offer: {
          services: false,
          text: ['Break the deserters at their camp in the east. And know this: I will not ride against the people of any kingdom who did us no harm.'],
          options: [
            { text: 'I’ll deal with them.', do: [{ start: 'sq_livia' }] },
            { text: 'Not now.' }
          ]
        },
        sq_livia_done: {
          services: false,
          text: ['Then the village can sleep. My shield is yours: eight crowns a week, and keep your hands off honest caravans.'],
          options: [
            { text: 'Join us, Livia.', if: [{'room': 1}], do: [{'complete': 'sq_livia'}, {'retinue': 'livia'}] },
            { text: 'My company is full. Wait for me.', if: { not: { room: 1 } } },
            { text: 'Not yet.' }
          ]
        }
      }
    },

    // ---- P13-09: the people and the moments of the companions' requests (data/quests.js) ----
    // Scenes on the map, once the fight is won (a stage's `scene`).
    sigrun_torch: {
      id: 'sigrun_torch',
      speaker: 'Sigrun',
      tag: 'Huntress',
      companion: 'sigrun',
      start: 'hask',
      nodes: {
        hask: {
          services: false,
          text: ['That is him. The burned hand. He is smaller than I remember. He says it was a hungry winter and he did what the others did. He says he does not remember the hall.', 'I have thought about this day for three years, and I do not know what to do with it. You say something, captain.'],
          options: [
            { text: 'It’s yours to decide. I’ll stand by it.', do: [{ set: 'sigrun_torch', to: 'hers' }, { loyalty: 'sigrun', by: 10 }, { complete: 'sq_sigrun_torch' }, { give: 'hand_axe' }], next: 'hers' },
            { text: 'Take him to the clans. Let them judge him.', do: [{ set: 'sigrun_torch', to: 'clans' }, { loyalty: 'sigrun', by: 10 }, { complete: 'sq_sigrun_torch' }, { give: 'hand_axe' }], next: 'clans' },
            { text: 'He’s beaten. Let him walk away.', do: [{ set: 'sigrun_torch', to: 'free' }, { loyalty: 'sigrun', by: 5 }, { complete: 'sq_sigrun_torch' }, { give: 'hand_axe' }], next: 'free' }
          ]
        },
        hers: { services: false, text: ['Then he goes to Hrothgard, on his feet, and he says Leif’s name aloud in front of everyone who knew him. I find that is what I want. Here: this was my brother’s axe. It should be used for something.'], options: [{ text: 'It will be.' }] },
        clans: { services: false, text: ['Yes. In front of everyone, in daylight. That is how it ought to be done, and I would not have thought of it today. Here: this was my brother’s axe. It should be used for something.'], options: [{ text: 'It will be.' }] },
        free: { services: false, text: ['You ask a great deal. Go on, then. Run. He will look over his shoulder all his life, and I will not. Here: this was my brother’s axe. Take it before I change my mind.'], options: [{ text: 'You did well.' }] }
      }
    },
    mara_post: {
      id: 'mara_post',
      speaker: 'Mara',
      tag: 'Scout',
      companion: 'mara',
      start: 'wall',
      nodes: {
        wall: {
          services: false,
          text: ['Look here, behind the hearth. They cut a line for every week. Fifty-three. They kept the watch for a year after there was anything to watch for.', 'And here are their names, all six. And under them: relieved by nobody, gone home. They went home, captain. They got tired of waiting and went home.'],
          options: [
            { text: 'Copy the names. Someone should read them out.', next: 'names' },
            { text: 'You can stop carrying it now.', next: 'carry' }
          ]
        },
        names: { services: false, text: ['Yes. In Eastwatch, in the old square, where the rolls used to be read. Come with me?'], options: [{ text: 'Lead on.', do: [{ stage: 'sq_mara_post_read', quest: 'sq_mara_post' }, { note: 'Six names, cut behind a hearth. They had gone home.', quest: 'sq_mara_post' }] }] },
        carry: { services: false, text: ['Almost. There is one thing left to do. In Eastwatch, in the old square, they used to read the rolls aloud. I would like to finish theirs.'], options: [{ text: 'Then we’ll finish it.', do: [{ stage: 'sq_mara_post_read', quest: 'sq_mara_post' }, { note: 'Six names, cut behind a hearth. They had gone home.', quest: 'sq_mara_post' }] }] }
      }
    },
    donna_orsola: {
      id: 'donna_orsola',
      speaker: 'Donna Orsola',
      place: 'vessara',
      tag: 'Bowyer',
      gender: 'female',
      visible: [{ quest: 'sq_iacopo_orsola', stage: 'sq_iacopo_orsola_pay' }, { companion: 'iacopo' }],
      start: 'door',
      nodes: {
        door: {
          services: false,
          text: ['So. Captain Lanza, on my step, with his hat in his hands. I sold you sixty crossbows. I can count, you know. I counted who came back.', 'Sixty crowns is still owed, if you came to talk about crowns. Did you?'],
          options: [
            { text: 'Tell her what happened, Iacopo.', if: { loyalty: { id: 'iacopo', min: 70 } }, do: [{ set: 'iacopo_orsola', to: 'truth' }, { loyalty: 'iacopo', by: 10 }, { complete: 'sq_iacopo_orsola' }, { give: 'mail_mittens' }], next: 'truth' },
            { text: 'Let me see the sums. These are old prices. Say thirty.', if: [{ skill: 'trade', gte: 3 }, { gold: 30 }], do: [{ set: 'iacopo_orsola', to: 'bargain' }, { gold: -30 }, { loyalty: 'iacopo', by: 10 }, { complete: 'sq_iacopo_orsola' }, { give: 'mail_mittens' }], next: 'paid' },
            { text: 'Here are the sixty.', if: { gold: 60 }, do: [{ set: 'iacopo_orsola', to: 'paid' }, { gold: -60 }, { loyalty: 'iacopo', by: 10 }, { complete: 'sq_iacopo_orsola' }, { give: 'mail_mittens' }], next: 'paid' }
          ]
        },
        truth: { services: false, text: ['He tells her. “A quarter of an hour, and then you turned them round,” she says. “My nephew was one of the thirty-one, you foolish man. I have waited all this time to thank you, and you crossed the street.', 'There is no debt. There has not been a debt since he came home. Take these, they were made for a captain. And come in, the pair of you. There is soup.”'], options: [{ text: 'Thank you, Donna Orsola.' }] },
        paid: { services: false, text: ['Struck out. There. Now that we are done with crowns: my nephew was one of the thirty-one, Captain Lanza. He has two girls. You might have asked.', 'Take these, they were made for an officer, and I have no other use for them. Stay for soup. That was never on the bill.'], options: [{ text: 'We’d be glad to.' }] }
      }
    },
    tribune_varro: {
      id: 'tribune_varro',
      speaker: 'Tribune Varro',
      place: 'castra_nova',
      tag: 'Tribune',
      visible: [{ quest: 'sq_livia_tribune', stage: 'sq_livia_tribune_face' }, { companion: 'livia' }],
      start: 'desk',
      nodes: {
        desk: {
          services: false,
          text: ['A grey officer looks up from a long roll, and then looks again. “Corvo. Medic, second cohort. Absent three years.', 'I ought to call the guard. Give me a reason not to.”'],
          options: [
            { text: 'Let her speak, Tribune.', do: [{ set: 'livia_tribune', to: 'spoke' }, { stage: 'sq_livia_tribune_home', quest: 'sq_livia_tribune' }, { note: 'Livia told Varro why she left. He struck out her name.', quest: 'sq_livia_tribune' }], next: 'spoke' },
            { text: 'She’s with my company. I vouch for her.', if: { renown: 40 }, do: [{ set: 'livia_tribune', to: 'vouched' }, { stage: 'sq_livia_tribune_home', quest: 'sq_livia_tribune' }, { note: 'Varro took your word, and struck out Livia’s name.', quest: 'sq_livia_tribune' }], next: 'vouched' }
          ]
        },
        spoke: { services: false, text: ['She does not raise her voice. She tells him about the village, the grain, and which men she was told to bandage first. It takes a long time, and he does not interrupt.', '“I signed that order,” he says at last. “I thought it was about grain.” He draws a line through her name and writes beside it, in full: discharged, with honour. “Go home, Corvo. Tell your mother the hens are welcome.”'], options: [{ text: 'Come, Livia.' }] },
        vouched: { services: false, text: ['“I have heard your name, captain. It is worth something on this road.” He draws a line through hers. “Discharged.”', 'Livia does not move. “You signed the order for that village,” she says. “I wanted you to know someone remembered it.” He looks at the roll for some time. “So do I,” he says. “Go home, Corvo.”'], options: [{ text: 'Come, Livia.' }] }
      }
    },

    // ---- P13-12: six short adventures, one in each kingdom (data/quests.js `sq_cups` to `sq_letter`). Each
    // begins with someone in a village (`adv_…`), whom the capital's innkeeper speaks of (data/town_hubs.js);
    // each can be refused, asked for again, or given up (`left`). None appears during the opening.

    // Valedorn: a veteran asks for help.
    adv_osric: {
      id: 'adv_osric',
      speaker: 'Old Osric',
      place: 'oakford',
      tag: 'Old soldier',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_cups', stage: 'sq_cups_home' }, node: 'home' }, { if: { quest: 'sq_cups', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_cups', is: 'done' }, node: 'after' }, { if: { quest: 'sq_cups', is: 'failed' }, node: 'left' }, 'sq_cups_offer'],
      nodes: {
        sq_cups_offer: {
          services: false,
          text: ['Sit. No, not there, that one is Wat’s. Twelve of us held the ford in the old king’s war. Each harvest we met and drank to it: twelve cups, then nine, then five. Last year I drank alone, and I did not care for it.', 'Two are still living. Perrin in Ashby, who does not answer. Dame Edith in Fernley, who has never forgiven him. My leg will not carry me that far. Would you ask them to come?'],
          options: [{ text: 'I’ll ask them.', do: [{ start: 'sq_cups' }] }, { text: 'I’ve no time for old wars.' }]
        },
        waiting: { services: false, text: ['Twelve cups, washed and set. There is no hurry. Well. There is a little.'], options: [{ text: 'I’ll see to it.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_cups' }], next: 'left' }] },
        left: { services: false, text: ['You told me to my face. That is more than Perrin did. Go well.'], options: [{ text: 'Good health, Osric.' }] },
        home: {
          services: false,
          text: ['They were here before you. Perrin told it himself, standing up, with his hat off. I said we knew. I said we had known since that same night, and nobody could think how to tell him.', 'Edith threw the bread at him. Then she sat down beside him and asked for it back. Here, this cup is yours. It was Wat’s. He would have moved up for you.'],
          options: [{ text: 'To the twelve.', do: [{ complete: 'sq_cups' }], next: 'after' }]
        },
        after: { services: false, text: ['Three cups next harvest. Four, if your road comes this way.'], options: [{ text: 'Keep one for me.' }] }
      }
    },
    adv_perrin: {
      id: 'adv_perrin',
      speaker: 'Perrin Smith',
      place: 'ashby',
      tag: 'Smith',
      visible: { quest: 'sq_cups', stage: 'sq_cups_perrin' },
      start: 'door',
      nodes: {
        door: {
          services: false,
          text: ['Osric sent you. Did he say twelve of us held the ford? It was eleven. I ran. I was nineteen, and I ran until dark, and in the morning they had won.', 'Nobody has ever said a word to me about it. Thirty years. I would almost rather they had.'],
          options: [
            { text: 'Then say it yourself. Go and tell them.', next: 'tell' },
            { text: 'He still sets a cup for you.', next: 'cup' }
          ]
        },
        tell: { services: false, text: ['Stand up and say it. God help me. Yes. Tell Edith first, so she has time to find something to throw.'], options: [{ text: 'I’ll tell her.', do: [{ stage: 'sq_cups_edith', quest: 'sq_cups' }, { note: 'Perrin ran from the ford. He will come and say so.', quest: 'sq_cups' }] }] },
        cup: { services: false, text: ['“Still? Every year?” He goes to wash his hands, and he is a long time about it. “Tell Edith I am coming,” he says. “She ought to be warned.”'], options: [{ text: 'I’ll tell her.', do: [{ stage: 'sq_cups_edith', quest: 'sq_cups' }, { note: 'Osric sets a cup for Perrin every year. Perrin will come.', quest: 'sq_cups' }] }] }
      }
    },
    adv_edith: {
      id: 'adv_edith',
      speaker: 'Dame Edith',
      place: 'fernley',
      tag: 'Old knight',
      gender: 'female',
      visible: { quest: 'sq_cups', stage: 'sq_cups_edith' },
      start: 'gate',
      nodes: {
        gate: {
          services: false,
          text: ['Perrin is coming? To Oakford? I have had a speech ready for that man for thirty years.'],
          options: [{ text: 'How does it go?', next: 'speech' }, { text: 'He was nineteen.', next: 'nineteen' }]
        },
        speech: { services: false, text: ['It goes: you ran, and Wat took your place in the line, and Wat died in it. It is a good speech. I have never got to the end of it. Tell Osric three cups.'], options: [{ text: 'Three cups.', do: [{ stage: 'sq_cups_home', quest: 'sq_cups' }, { note: 'Edith will come too. She is bringing a speech.', quest: 'sq_cups' }] }] },
        nineteen: { services: false, text: ['So was I. So was Wat, who took his place in the line and died in it. I have been angry since I was nineteen, and I am tired of being the only one still at that ford. Tell Osric three cups.'], options: [{ text: 'Three cups.', do: [{ stage: 'sq_cups_home', quest: 'sq_cups' }, { note: 'Edith will come too. She is tired of being angry.', quest: 'sq_cups' }] }] }
      }
    },

    // Aurelian: an absurd bit of bureaucracy.
    adv_gaius: {
      id: 'adv_gaius',
      speaker: 'Gaius Pollo',
      place: 'redfield',
      tag: 'Farmer, deceased',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_pollo', stage: 'sq_pollo_home' }, node: 'home' }, { if: { quest: 'sq_pollo', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_pollo', is: 'done' }, node: 'after' }, { if: { quest: 'sq_pollo', is: 'failed' }, node: 'left' }, 'sq_pollo_offer'],
      nodes: {
        sq_pollo_offer: {
          services: false,
          text: ['You can see me? Good. That is more than the province can. The roll says I died last spring. I wrote to say I had not, and they wrote back that the dead may not petition.', 'They still want my taxes. Would you go to the record hall in Calvinum and tell them I am alive? They might believe a stranger.'],
          options: [{ text: 'I’ll vouch for you.', do: [{ start: 'sq_pollo' }] }, { text: 'My condolences.' }]
        },
        waiting: { services: false, text: ['Still dead, I am afraid. The goat does not mind. The neighbours have started speaking well of me, which is worse.'], options: [{ text: 'Bear up.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_pollo' }], next: 'left' }] },
        left: { services: false, text: ['No, no. I understand. One should not get mixed up with the dead.'], options: [{ text: 'Rest in peace, Gaius.' }] },
        home: {
          services: false,
          text: ['Signed! Let me see. Death reported by… oh. Oh, she never. And I wrote to the province about it. For a year.', 'Now then. If I send this in, I am alive, and I owe tax. If I do not, I am a free man, and a dead one.'],
          options: [
            { text: 'Be alive. Then go and eat your soup.', do: [{ set: 'pollo', to: 'alive' }, { complete: 'sq_pollo' }], next: 'alive' },
            { text: 'Stay dead. Go and eat your soup anyway.', do: [{ set: 'pollo', to: 'dead' }, { complete: 'sq_pollo' }], next: 'dead' }
          ]
        },
        alive: { services: false, text: ['You are right. A man should be alive for soup. Here, for your trouble. Take it now: tomorrow I am a taxpayer.'], options: [{ text: 'Long life, Gaius.' }] },
        dead: { services: false, text: ['A dead man, walking to Tessaro for soup. Do you know, I feel ten years younger. Here, for your trouble. I was never here.'], options: [{ text: 'Who was?' }] },
        after: { services: false, text: [{ if: { flag: 'pollo', is: 'alive' }, text: 'Alive, with a certificate! It has my name spelled wrong. We have decided to leave it.' }, { if: { flag: 'pollo', is: 'dead' }, text: 'A letter came from the province. It offers me its sympathy, and a discount.' }], options: [{ text: 'Give Marcia my best.' }] }
      }
    },
    adv_sabina: {
      id: 'adv_sabina',
      speaker: 'Clerk Sabina',
      place: 'calvinum',
      tag: 'Clerk of the rolls',
      role: 'official',
      gender: 'female',
      visible: { quest: 'sq_pollo', stage: 'sq_pollo_hall' },
      start: 'desk',
      nodes: {
        desk: {
          services: false,
          text: ['Pollo, Gaius. Deceased. And you say he is not. I see. Does he have a certificate?'],
          options: [{ text: 'A certificate of being alive?', next: 'form' }, { text: 'If he’s dead, he can’t owe tax.', next: 'tax' }]
        },
        form: { services: false, text: ['It is the same form as for a death, with a line through it. Only the person who reported the death may draw the line. That was the widow: Marcia Pollo, now of Tessaro.', 'Here it is. Four pages. The third is blank on purpose. Please do not write on it. People do.'], options: [{ text: 'I’ll find the widow.', do: [{ stage: 'sq_pollo_widow', quest: 'sq_pollo' }, { note: 'A death is only corrected by whoever reported it: Marcia Pollo, the widow.', quest: 'sq_pollo' }] }] },
        tax: { services: false, text: ['She puts down her pen. “Please do not say that in this building. There are eleven hundred dead men paying in this district, and we are building a bridge with it.', 'Take this form to the widow, Marcia Pollo, in Tessaro. She reported him, so she may correct him. And you and I never spoke.”'], options: [{ text: 'I was never here.', do: [{ stage: 'sq_pollo_widow', quest: 'sq_pollo' }, { note: 'The clerk would like it settled quietly. The widow, Marcia Pollo, must sign.', quest: 'sq_pollo' }] }] }
      }
    },
    adv_marcia: {
      id: 'adv_marcia',
      speaker: 'Marcia Pollo',
      place: 'tessaro',
      tag: 'Widow, in a way',
      gender: 'female',
      visible: { quest: 'sq_pollo', stage: 'sq_pollo_widow' },
      start: 'kitchen',
      nodes: {
        kitchen: {
          services: false,
          text: ['Alive? Of course he is alive. We quarrelled, I came to my sister’s, and I reported him dead so that he would come and argue about it. He never could leave a wrong form alone.', 'And he wrote to the province. He wrote to the province, and not to me.'],
          options: [{ text: 'He doesn’t know it was you.', next: 'reads' }, { text: 'Sign it, and come home.', next: 'sign' }]
        },
        reads: { services: false, text: ['No. He has never read past the first line of anything. There: signed. And under it, see, I have written that the soup is at noon. Let us find out if he reads that far.'], options: [{ text: 'I’ll see that he does.', do: [{ stage: 'sq_pollo_home', quest: 'sq_pollo' }, { note: 'Marcia signed. The soup is at noon.', quest: 'sq_pollo' }] }] },
        sign: { services: false, text: ['I will sign it. I will not come home with you. He can ask me himself, in person, alive. Tell him the soup is at noon, and that I make enough for two. I always have.'], options: [{ text: 'I’ll tell him.', do: [{ stage: 'sq_pollo_home', quest: 'sq_pollo' }, { note: 'Marcia signed. She makes enough soup for two.', quest: 'sq_pollo' }] }] }
      }
    },

    // Hrothmark: a village emergency.
    adv_yrsa: {
      id: 'adv_yrsa',
      speaker: 'Yrsa',
      place: 'eldmoor',
      tag: 'Headwoman',
      gender: 'female',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_store', stage: 'sq_store_home' }, node: 'home' }, { if: { quest: 'sq_store', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_store', is: 'done' }, node: 'after' }, { if: { quest: 'sq_store', is: 'failed' }, node: 'left' }, 'sq_store_offer'],
      nodes: {
        sq_store_offer: {
          services: false,
          text: ['They came in the last storm and emptied the store. Thirty sacks. We are sixty here, and I can count. So can the children, which is worse.', 'They went toward Ulfstead with sledges, and sledges leave a track. Will you go after them?'],
          options: [{ text: 'I’ll bring it back.', do: [{ start: 'sq_store' }] }, { text: 'I can’t help you.' }]
        },
        waiting: { services: false, text: ['We are on one bowl a day. The old ones say they are not hungry. They all say it at the same time.'], options: [{ text: 'Hold on.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_store' }], next: 'left' }] },
        left: { services: false, text: ['Then I will ask Hrothgard, and wait, and count again. At least you said so.'], options: [{ text: 'Warm hands to you.' }] },
        home: {
          services: false,
          text: [
            { if: { flag: 'store', is: 'all' }, text: 'Thirty sacks. We will see the spring. And you saw the others, then. The ones who knocked.' },
            { if: { flag: 'store', is: 'ten' }, text: 'Twenty sacks, and ten for the ones who knocked. It will be thin, but we will see the spring.' },
            { if: { flag: 'store', is: 'bring' }, text: 'There are eleven strange children in my hall, eating my porridge, and the man who robbed me is mending my roof.' },
            'No door in the Mark may be barred in a storm. I know the law. I heard them knocking, and I counted our sacks, and I barred it.',
            { if: { flag: 'store', is: 'all' }, text: 'I will take them six sacks myself. I want them to see my face.' },
            { if: { flag: 'store', is: 'ten' }, text: 'You kept the law for me, stranger. I will not need telling twice.' },
            { if: { flag: 'store', is: 'bring' }, text: 'One fire is warmer than two. I have said it all my life without listening.' }
          ],
          options: [{ text: 'Keep the fire lit.', do: [{ complete: 'sq_store' }], next: 'after' }]
        },
        after: { services: false, text: ['There is no bar on that door now. We burned it. It was good dry oak.'], options: [{ text: 'Warm hands to you, Yrsa.' }] }
      }
    },
    adv_asgeir: {
      id: 'adv_asgeir',
      speaker: 'Asgeir',
      tag: 'Raider',
      start: 'sledges',
      nodes: {
        sledges: {
          services: false,
          text: ['The last man standing throws down his axe. Behind the sledges there are women, and children, eleven of them, eating raw grain out of their hands.', '“Our steading burned,” he says. “We knocked at Eldmoor first. They barred the door. It was blowing so hard that we had to find the door by feel.”'],
          options: [
            { text: 'The grain goes back. All of it.', next: 'all' },
            { text: 'Keep ten sacks. The rest goes back.', next: 'ten' },
            { text: 'Load up. You’re all coming to Eldmoor.', next: 'bring' }
          ]
        },
        all: { services: false, text: ['He nods. He does not argue. “May the little ones finish,” he asks, “what is in their hands?”'], options: [{ text: 'Let them finish.', do: [{ set: 'store', to: 'all' }, { stage: 'sq_store_home', quest: 'sq_store' }, { note: 'The whole store goes back. The raiders had knocked at Eldmoor first.', quest: 'sq_store' }] }] },
        ten: { services: false, text: ['“Ten,” he says. He says it again, to be sure of it. Then he helps you load the rest.'], options: [{ text: 'Find a roof before the next storm.', do: [{ set: 'store', to: 'ten' }, { stage: 'sq_store_home', quest: 'sq_store' }, { note: 'Ten sacks stayed with the raiders. They had knocked at Eldmoor first.', quest: 'sq_store' }] }] },
        bring: { services: false, text: ['“To Eldmoor? They will not open.” He looks at you, and at the children. Then he takes the rope of the first sledge and puts it over his own shoulder.'], options: [{ text: 'They’ll open.', do: [{ set: 'store', to: 'bring' }, { stage: 'sq_store_home', quest: 'sq_store' }, { note: 'The raiders and their children are pulling the sledges back to Eldmoor.', quest: 'sq_store' }] }] }
      }
    },

    // The Vessaro League: an odd merchant.
    adv_fabrizio: {
      id: 'adv_fabrizio',
      speaker: 'Fabrizio Quill',
      place: 'marenna',
      tag: 'Seller of winds',
      role: 'merchant',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_wind', stage: 'sq_wind_back' }, node: 'back' }, { if: { quest: 'sq_wind', stage: 'sq_wind_dinner' }, node: 'hat' }, { if: { quest: 'sq_wind', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_wind', is: 'done' }, node: 'after' }, { if: { quest: 'sq_wind', is: 'failed' }, node: 'left' }, 'sq_wind_offer'],
      nodes: {
        sq_wind_offer: {
          services: false,
          text: ['Winds! Fresh winds, stopped with wax! A breeze for the washing, a gale for the brave. You are smiling. They all smile, until they are becalmed.', 'I have an order for Pellio: one jar of fair wind, for Nerina at the net sheds. Five crowns, paid. Will you carry it? Do not open it. If it rattles, that is the wind.'],
          options: [{ text: 'I’ll carry your wind.', do: [{ start: 'sq_wind' }] }, { text: 'I’ve wind enough.' }]
        },
        waiting: { services: false, text: ['Is it delivered? It must be this month’s. She has one every month. She is a very good customer.'], options: [{ text: 'It’s on its way.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_wind' }], next: 'left' }] },
        left: { services: false, text: ['No hard feelings. The wind goes where it likes, and so do its carriers.'], options: [{ text: 'Fair wind, Fabrizio.' }] },
        back: {
          services: false,
          text: ['“Stale? My wind?” He breaks the wax. Inside is a piece of paper. It says: “You may stop paying for my nets now. Dinner is at sundown. Bring the jar, I need it for pickles.”', 'He reads it three times. “She knew,” he says. “How long has she known?”'],
          options: [{ text: 'Since the first jar, I think.', next: 'since' }, { text: 'Ask her at dinner.', next: 'ask' }]
        },
        since: { services: false, text: ['And she paid me, every month. Five crowns. I wrote them down as income. Ride with me, will you? Alone, I would turn back at the first milestone.'], options: [{ text: 'Get your hat.', do: [{ stage: 'sq_wind_dinner', quest: 'sq_wind' }] }] },
        ask: { services: false, text: ['At dinner. With my hat in my hands, and nothing to sell. Ride with me, will you? Alone, I would turn back at the first milestone.'], options: [{ text: 'Get your hat.', do: [{ stage: 'sq_wind_dinner', quest: 'sq_wind' }] }] },
        hat: { services: false, text: ['I have the hat. I have the jar. I am almost certain that I have the legs. After you, captain.'], options: [{ text: 'To Pellio.' }, { text: 'Go on without me.', do: [{ fail: 'sq_wind' }], next: 'left' }] },
        after: { services: false, text: ['I have left the wind trade. It is pickles now. They are dreadful. She has bought every jar.'], options: [{ text: 'A very good customer.' }] }
      }
    },
    adv_nerina: {
      id: 'adv_nerina',
      speaker: 'Nerina',
      place: 'pellio',
      tag: 'Net-maker',
      gender: 'female',
      visible: { quest: 'sq_wind', stage: 'sq_wind_jar' },
      start: 'sheds',
      nodes: {
        sheds: {
          services: false,
          text: ['Ah, my wind. He has sent me one a month since his brother did not come home. I was married to the brother. I pay five crowns a jar, and there are always ten inside.', 'He thinks I believe it is the wind that rattles.'],
          options: [{ text: 'Why not tell him you know?', next: 'why' }, { text: 'I heard it rattle too. Strong wind.', next: 'strong' }]
        },
        why: { services: false, text: ['Because then it is charity, and I would have to say no. This way he is only a bad merchant and I am only a foolish customer. But the nets pay now. Take him this jar, and say the last wind was stale.'], options: [{ text: 'Stale. I’ll tell him.', do: [{ stage: 'sq_wind_back', quest: 'sq_wind' }, { note: 'There is money in Fabrizio’s jars. Nerina has always known.', quest: 'sq_wind' }] }] },
        strong: { services: false, text: ['She laughs until she has to sit down. “You will do,” she says. “The nets pay now, so it is time somebody stopped this. Take him this jar, and say the last wind was stale.”'], options: [{ text: 'Stale. I’ll tell him.', do: [{ stage: 'sq_wind_back', quest: 'sq_wind' }, { note: 'There is money in Fabrizio’s jars. Nerina has always known.', quest: 'sq_wind' }] }] }
      }
    },

    // Ostrand: a local mystery.
    adv_ketil: {
      id: 'adv_ketil',
      speaker: 'Ketil',
      place: 'thornby',
      tag: 'Fisher',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_answer', stage: 'sq_answer_home' }, node: 'home' }, { if: { quest: 'sq_answer', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_answer', is: 'done' }, node: 'after' }, { if: { quest: 'sq_answer', is: 'failed' }, node: 'left' }, 'sq_answer_offer'],
      nodes: {
        sq_answer_offer: {
          services: false,
          text: ['We call the names of the drowned from the cliff, at midwinter. I call mine every night. Arn. He was my son. It is foolish, and nobody here has ever said so.', 'Nine nights ago, somebody answered. From below, in the dark. I do not dare go and look. Would you?'],
          options: [{ text: 'I’ll find out who it is.', do: [{ start: 'sq_answer' }] }, { text: 'Let it be, old man.' }]
        },
        waiting: { services: false, text: ['It answered again last night. I said good night to it. I did not know what else to do.'], options: [{ text: 'I’ll find out.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_answer' }], next: 'left' }] },
        left: { services: false, text: ['Perhaps you are right. Perhaps it is better to have an answer, and not ask whose.'], options: [{ text: 'Good night, Ketil.' }] },
        home: {
          services: false,
          text: ['He looks past you, at the boy, for a long time. “You are not him,” he says. “No,” says Eskil. “I am sorry.”', '“You answered every night? Even in the rain?” Ketil is already taking off his coat.'],
          options: [{ text: 'He thought somebody ought to.', next: 'somebody' }, { text: 'He has no one to go home to.', next: 'bed' }]
        },
        somebody: { services: false, text: ['“So did I,” says Ketil. He puts the coat round the boy. “Come in, the pair of you. There is fish. There is always too much fish.”'], options: [{ text: 'We’d be glad to.', do: [{ complete: 'sq_answer' }] }] },
        bed: { services: false, text: ['“There is a bed,” says Ketil. “It has been made up for six years. It may as well be slept in.” He puts the coat round the boy, and does up the buttons.'], options: [{ text: 'Good night to you both.', do: [{ complete: 'sq_answer' }] }] },
        after: { services: false, text: ['I still call him, most nights. Eskil stands with me. After the name we wait a moment, and then one of us says: supper.'], options: [{ text: 'Well met, Ketil.' }] }
      }
    },
    adv_runa: {
      id: 'adv_runa',
      speaker: 'Runa',
      place: 'thornby',
      tag: 'Net-mender',
      gender: 'female',
      visible: { quest: 'sq_answer', stage: 'sq_answer_ask' },
      start: 'nets',
      nodes: {
        nets: {
          services: false,
          text: ['So he told you. We have all heard it. It answers every name, not only Arn’s. I tried my aunt’s, and my aunt never answered anyone in her life.', 'And the dead do not cook. Three nights now I have smelled mutton on the north wind, from False Light Cove.'],
          options: [
            { text: 'Then it’s somebody living.', do: [{ stage: 'sq_answer_cove', quest: 'sq_answer' }, { note: 'The voice answers to any name, and there is mutton cooking at False Light Cove.', quest: 'sq_answer' }] },
            { text: 'Wreckers, with a new kind of lamp.', do: [{ stage: 'sq_answer_cove', quest: 'sq_answer' }, { note: 'Wreckers used to lure ships with lights. A voice would do as well.', quest: 'sq_answer' }] }
          ]
        }
      }
    },
    adv_eskil: {
      id: 'adv_eskil',
      speaker: 'Eskil',
      tag: 'Ship’s boy',
      start: 'ring',
      nodes: {
        ring: {
          services: false,
          text: ['A boy of fourteen or so, roped to a mooring ring, hoarse as a crow. “I am not Arn,” he says at once. “I am Eskil. They took me off a salt boat. They said if I answered the names, somebody would come down to look.', 'Nobody came. I went on anyway. He sounded so sorry. I thought somebody ought to answer.”'],
          options: [{ text: 'Come up. He should meet you.', next: 'meet' }, { text: 'You can go home now, Eskil.', next: 'go' }]
        },
        meet: { services: false, text: ['The one who calls Arn? I know his voice better than my own. Will he be angry that it was only me?'], options: [{ text: 'No. He won’t.', do: [{ stage: 'sq_answer_home', quest: 'sq_answer' }, { note: 'The voice was Eskil, a ship’s boy. He answered because somebody ought to.', quest: 'sq_answer' }] }] },
        go: { services: false, text: ['“There was only the boat,” he says. He rubs his wrists. “Could I see him first? The one who calls Arn? I would like to know what he looks like.”'], options: [{ text: 'Come on, then.', do: [{ stage: 'sq_answer_home', quest: 'sq_answer' }, { note: 'The voice was Eskil, a ship’s boy. He would like to see who was calling.', quest: 'sq_answer' }] }] }
      }
    },

    // The Saltreach League: a lost letter.
    adv_pia: {
      id: 'adv_pia',
      speaker: 'Pia the Packer',
      place: 'marlow',
      tag: 'Salt packer',
      gender: 'female',
      visible: { not: { quest: 'q0', is: 'active' } },
      start: [{ if: { quest: 'sq_letter', is: 'active' }, node: 'waiting' }, { if: { quest: 'sq_letter', is: 'done' }, node: 'after' }, { if: { quest: 'sq_letter', is: 'failed' }, node: 'left' }, 'sq_letter_offer'],
      nodes: {
        sq_letter_offer: {
          services: false,
          text: ['I broke open an old barrel, twenty years in the cellar, and under the salt there was a letter. Dry as the day it was sealed. Salt keeps everything.', 'It says: Lena, the blue door, Tidewell. I would take it myself, but the pans do not wait. Somebody was waiting for this once. Would you?'],
          options: [{ text: 'I’ll find the blue door.', do: [{ start: 'sq_letter' }] }, { text: 'It’s twenty years too late.' }]
        },
        waiting: { services: false, text: ['Did you find her? I keep thinking of it, under all that salt. I have started looking in every barrel.'], options: [{ text: 'Not done yet.' }, { text: 'I can’t see this through.', do: [{ fail: 'sq_letter' }], next: 'left' }] },
        left: { services: false, text: ['Leave it with me. It has waited twenty years. It can wait until the next honest face.'], options: [{ text: 'Sun on your pans, Pia.' }] },
        after: { services: false, text: ['Eighteen of them! And the one in my barrel. I have told everybody. I have told some people twice.'], options: [{ text: 'It’s worth telling twice.' }] }
      }
    },
    adv_lena: {
      id: 'adv_lena',
      speaker: 'Lena',
      place: 'tidewell',
      tag: 'Panner',
      gender: 'female',
      visible: { any: [{ quest: 'sq_letter', stage: 'sq_letter_door' }, { quest: 'sq_letter', stage: 'sq_letter_box' }] },
      start: [{ if: { quest: 'sq_letter', stage: 'sq_letter_box' }, node: 'box' }, 'door'],
      nodes: {
        door: {
          services: false,
          text: ['“The door? It has been green for years.” She looks at the letter, and she does not take it. “That is Bram’s hand. He went to Pennick for work and never wrote. I was so angry that I painted the door.”'],
          options: [{ text: 'Read it to her.', next: 'read' }, { text: 'Some letters are best left shut.', next: 'shut' }]
        },
        shut: { services: false, text: ['Twenty years ago I would have said so too. My eyes are no good for small writing now. Read it. Please.'], options: [{ text: 'Read it to her.', next: 'read' }] },
        read: { services: false, text: ['“Lena,” it says. “There is work here, and a house with a window on the sea. Come at the salt fair. If you do not come I will understand, and I will ask again next year. Bram.”', 'She is quiet for some time. “Find out if he did,” she says. “Find out if he asked again.”'], options: [{ text: 'I’ll go to Pennick.', do: [{ stage: 'sq_letter_pennick', quest: 'sq_letter' }, { note: 'Bram asked Lena to come to Pennick. She never knew.', quest: 'sq_letter' }] }] },
        box: {
          services: false,
          text: ['“Eighteen,” she says. She counts them with her thumb, and then she counts them again. “Tell me about him.”'],
          options: [{ text: 'He asked again. Every year.', next: 'again' }, { text: 'He had a daughter, and he laughed a lot.', next: 'laughed' }]
        },
        again: { services: false, text: ['“And I was across the bay, being angry.” She laughs, and then it is not quite laughing. “Here, take this. I put it by for the fare to Pennick, the first year. Now sit, and read me the next one.”'], options: [{ text: 'Dear Lena…', do: [{ complete: 'sq_letter' }] }] },
        laughed: { services: false, text: ['Good. I am glad. I had that too, you know. Here, take this. I put it by for the fare to Pennick, the first year. I think I will go and see that window. But sit a while first, and read me the next one.'], options: [{ text: 'Dear Lena…', do: [{ complete: 'sq_letter' }] }] }
      }
    },
    adv_nella: {
      id: 'adv_nella',
      speaker: 'Nella',
      place: 'pennick',
      tag: 'Carter',
      gender: 'female',
      visible: { quest: 'sq_letter', stage: 'sq_letter_pennick' },
      start: 'step',
      nodes: {
        step: {
          services: false,
          text: ['“Bram was my father. He died two winters ago, in his chair, by the window. Did you say Lena? With the blue door? Wait.”', 'She comes back with a box. “He wrote one every salt fair. Eighteen. He never sent them. He said she had not answered the first, and it would be rude to press.”'],
          options: [{ text: 'She never got the first.', next: 'never' }, { text: 'Was he happy?', next: 'happy' }]
        },
        never: { services: false, text: ['“Oh,” she says, and sits down on the step. “Oh, the two of them.” She holds out the box. “Take it to her. I always wondered who she was.”'], options: [{ text: 'I’ll take it to her.', do: [{ stage: 'sq_letter_box', quest: 'sq_letter' }, { note: 'Bram wrote every salt fair, and sent none of them. His daughter gave you the box.', quest: 'sq_letter' }] }] },
        happy: { services: false, text: ['He was. He had us, and he laughed a lot. One evening a year he was quiet, and we let him be. Take her the box. She ought to know what he was like.'], options: [{ text: 'I’ll take it to her.', do: [{ stage: 'sq_letter_box', quest: 'sq_letter' }, { note: 'Bram was happy, and quiet one evening a year. His daughter gave you the box.', quest: 'sq_letter' }] }] }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
