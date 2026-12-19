/* Crownless content: the nobles' voices (P13-10). Plain classic script; no modules, no fetch.
 * What a lord says, by motive (js/nobles.js MOTIVES, from their trait line). A lord of two motives
 * speaks as one or the other, by the day; `plain` is for a lord with none. The words change nothing:
 * the answer and its reasons come from the rules, and are shown beside them.
 *   greet     a greeting, at the Lords tab or on the road
 *   cold      the same, to an enemy or someone they think ill of
 *   farewell  when you close their card, in their row
 *   yes, no   how they answer a request: agreed, refused
 *   price     agreed for crowns or a favour first
 *   later     agreed, but not yet
 *   war       after the greeting, while their realm is at war
 *   peace     the same, at peace
 *   rise      when their opinion of you climbs a step (hates, ill, hardly knows, well, friend)
 *   fall      when it drops a step
 * A request may be to ride, to join or relieve a siege, or to speak at court: an answer fits them all.
 * A line may use {name}, your own; no other placeholder. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  root.CROWNLESS_CONTENT.noble_voices = {
    // Watches walls, borders and weather. Short, wary, practical.
    guard: {
      id: 'guard',
      greet: 'You were seen an hour ago. My people keep good watch. Speak.',
      cold: 'That is close enough. Say it from there.',
      farewell: 'Mind the road. I would, and I know every yard of it.',
      yes: 'Done. The gate is barred and the watch is set, so I can be spared.',
      no: 'No. While I am doing your work, who is doing mine?',
      price: 'I could. But what I spend on you I must put back into the walls.',
      later: 'When my own walls are safe, and not an hour before.',
      war: 'I sleep in my boots these days, and I count the beacons twice.',
      peace: 'It is quiet. Quiet is when you mend the gate.',
      rise: 'I have watched you a while, {name}. You may come in past the outer gate.',
      fall: 'I left a door open for you. It is shut now.',
    },
    // Wants songs and a place at the front. Loud, quick, generous with other people's blood and their own.
    glory: {
      id: 'glory',
      greet: 'Ha! Is there a fight in it? Tell me there is a fight in it.',
      cold: 'You. I had hoped we would meet with more people watching.',
      farewell: 'Go on, then. Leave a few of them for me.',
      yes: 'Yes! I was starting to rust.',
      no: 'No. Nobody will ever sing about that one.',
      price: 'Glory is free. My horses, alas, are not.',
      later: 'I want to. It hurts me to say wait, so do not make me say it twice.',
      war: 'A war on, and I am here talking. Be quick.',
      peace: 'Peace. I have hunted the same boar three times. He knows my name.',
      rise: 'They were telling a story about you last night, {name}. I told it louder.',
      fall: 'I used to tell that story with you in it. Not now.',
    },
    // The oath first. Formal, steady, fair even in refusing.
    loyal: {
      id: 'loyal',
      greet: 'Well met. I serve the crown, and I have time for those who deal honestly with it.',
      cold: 'I will hear you, because it is proper. Do not take it for welcome.',
      farewell: 'Go well, and keep your word. It is the only thing nobody can take.',
      yes: 'You have my word. I have only the one, so I am careful with it.',
      no: 'I cannot square it with my oath. I am sorry. I did try.',
      price: 'I will do it, but fairly, with the terms said aloud and kept.',
      later: 'I am promised elsewhere first. When that is done, I am yours.',
      war: 'The crown called and I answered. There is not much more to say about a war.',
      peace: 'The realm is at peace. That was the point of all of it.',
      rise: 'I do not say this lightly, {name}: you have dealt fairly, and I have noticed.',
      fall: 'I defended you at table. I will not do it again.',
    },
    // Owes nobody, trusts few. Sharp, amused, never quite says what they mean.
    restless: {
      id: 'restless',
      greet: 'A visitor who is not here for a tax or an oath. You have my attention.',
      cold: 'How brave of you to come. Or did nobody warn you?',
      farewell: 'We never spoke. Or we did, if it is ever useful.',
      yes: 'Why not? It will annoy all the right people.',
      no: 'No. I have been told what to do by better people, and I refused them too.',
      price: 'I do nothing for nothing. It only confuses people.',
      later: 'Not yet. I like to choose my own day.',
      war: 'Kings quarrel, and the rest of us are told it is our quarrel.',
      peace: 'Everyone is smiling. I count the knives at supper.',
      rise: 'How tiresome, {name}. I find I rather trust you.',
      fall: 'I had you down as one of the few. My mistake. I do not make them twice.',
    },
    // Weighs everything. Dry, exact, honest about the ledger.
    coin: {
      id: 'coin',
      greet: 'Sit. The chair costs nothing. What are you selling?',
      cold: 'You are already in my ledger, on the wrong side. Be brief.',
      farewell: 'Good day. That cost us both a little time. Let us call it even.',
      yes: 'I have done the sums, and they come out in your favour. Agreed.',
      no: 'I have done the sums twice, hoping to be wrong. No.',
      price: 'Everything has a price. Mine, you will find, is written down.',
      later: 'Not this week. I never pay for haste if patience will do.',
      war: 'Do you know what oats cost in a war? I do. I know to the penny.',
      peace: 'Carts on the roads and nobody burning them. I could weep.',
      rise: 'You are a sound investment, {name}. I do not say that to people. I say it to ships.',
      fall: 'I am writing you off. It pains me. I hate to lose a good sum.',
    },
    // Wants a field and a roof of their own more than anything.
    land: {
      id: 'land',
      greet: 'Did you come past good fields? Whose were they? No, do not tell me.',
      cold: 'If you have come to tell me what is yours, I can see it from here.',
      farewell: 'If you hear of a manor with no heir, you know where I am.',
      yes: 'Yes. Nobody was ever granted a field for staying home.',
      no: 'No. I would come back just as landless, and a good deal more tired.',
      price: 'I have no rents to live on. If I do it, somebody must feed my people.',
      later: 'Soon. When you own little, you must look after it.',
      war: 'Borders move in a war. I mean to be standing there when they do.',
      peace: 'Every field has an owner this year. I have checked.',
      rise: 'When I have a hall, {name}, there will be a place in it for you.',
      fall: 'There was going to be a chair for you in my hall. I have given it to the dog.',
    },
    // No motive to speak of: easygoing, plain, a good neighbour.
    plain: {
      id: 'plain',
      greet: 'Come in, come in. There is bread, and the wine is better than it looks.',
      cold: 'Oh. It is you. I was having such a good day.',
      farewell: 'Safe road to you. Come back when there is a feast on.',
      yes: 'Oh, go on, then. Somebody find my boots.',
      no: 'No, I think not. I am sorry. It is a bad road, and I have a good chair.',
      price: 'I will, if you make it worth getting up for.',
      later: 'In a few days. Nothing good was ever done in a hurry.',
      war: 'A bad business, this war. The wine carts have stopped coming.',
      peace: 'Good weather, and nobody angry. Long may it last.',
      rise: 'You know, {name}, I was glad to hear it was you. I am not always glad.',
      fall: 'I do not stay cross for long, as a rule. I will make an effort for you.',
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
