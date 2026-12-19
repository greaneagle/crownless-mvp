/* Crownless content: lore (P13-11). Plain classic script; no modules, no fetch.
 * One entry for each kingdom and free city (data/factions.js ids): the land's history, its customs, a
 * saying, and how its people talk. The land is the one a place lay in when the world began
 * (data/settlements.js ownerFaction): a conquest changes the banner, not the customs.
 *   history   a short history, for the Journal's Lore page (js/journal.js), read once you have been there
 *   customs   [two]: what people do there
 *   saying    what they say there
 *   greet     [two]: how its townspeople greet you, the first time you talk to each on a visit (js/town.js)
 *   turns     what people there say of the news (js/news.js): `loss` after bad news, `cheer` after good;
 *             whole sentences, at most 100 letters
 * No placeholders. Plain, short sentences. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  root.CROWNLESS_CONTENT.lore = {
    valedorn: {
      id: 'valedorn',
      history: 'The empire paid knights to hold its western march. When the pay stopped, the knights stayed, and the farms they guarded fed them instead. After a time they chose a king from among themselves. Nobody has told them to leave yet.',
      customs: [
        'Every household hangs a tool by the door: an axe, a hook, a spade. When the beacons are lit, each takes down what is there and goes to the ford.',
        'A knight who dines at a farm washes the bowl after. It is said to keep them honest.'
      ],
      saying: 'Stone stands, water passes.',
      greet: ['Well met at the ford.', 'Stone stand by you, friend.'],
      turns: { loss: 'In the west they say it softly: stone stands, water passes.', cheer: 'They rang the ford bell for it, twice, which is a great deal of noise in the west.' }
    },
    aurelian: {
      id: 'aurelian',
      history: 'When the last emperor’s orders stopped coming, the eastern legions went on obeying the old ones. They still do. They have no emperor now, only a First Magistrate, the law books, and a great many milestones counting the way to a city nobody rules from.',
      customs: [
        'A bargain is not a bargain until it is written down, read aloud, and read aloud again by the other side.',
        'On the year’s last night each house sets a place at table for the emperor. He has never come. The youngest child eats his share.'
      ],
      saying: 'What is written holds.',
      greet: ['Good day, and the law keep you.', 'Health to you, traveller. State your name; it is only manners.'],
      turns: { loss: 'It was written in the rolls at once, and nobody spoke while the ink dried.', cheer: 'The magistrates had it read out in the forum. Then, to be sure, they had it read again.' }
    },
    hrothmark: {
      id: 'hrothmark',
      history: 'The empire marched into the northern highlands three times and wrote home about the weather. The clans were never counted, taxed or paved. They fought each other instead, until one winter killed more of them than any war, and those who were left shared one fire and one king.',
      customs: [
        'In a blizzard no door in the Mark may be barred, not even against a man you have sworn to kill. The quarrel waits for the thaw.',
        'The law is not written. A lawspeaker says all of it aloud each summer, and anyone may stand up and call out a mistake.'
      ],
      saying: 'One fire is warmer than two.',
      greet: ['Warm hands to you.', 'Come in from the wind. Feud outside, if you have one.'],
      turns: { loss: 'In the Mark they put one more log on the fire, and left a seat empty beside it.', cheer: 'The skalds have a verse about it already. It has a bear in it. There was no bear.' }
    },
    vessaro: {
      id: 'vessaro',
      history: 'The towns of the southern coast were the empire’s harbours, and they did the empire’s books. When it fell they noticed first, because the payments stopped. They signed a league before the month was out, and crowned a ruler later, when they found that foreign kings would only write to one.',
      customs: [
        'A lamp burns in the window while anyone of the house is at sea. It is bad luck to ask how long one has been lit.',
        'Two captains who agree a price share one cup of wine. Whoever leaves the last drop has cheated.'
      ],
      saying: 'The sea keeps its own accounts.',
      greet: ['Fair wind to you, friend. Buying or selling?', 'Come in, come in. May your lamp never need lighting.'],
      turns: { loss: 'There are lamps in the windows along the southern coast tonight.', cheer: 'In the League’s towns they shared a cup over it, and nobody left the last drop.' }
    },
    merrow: {
      id: 'merrow',
      history: 'Merrow was a ferry, a rope and a family that argued about the fare. Three roads found it, then a bridge, then three kings. Each of them offered to protect it. The ferrymen borrowed from the first to pay for walls against the second, and from the second to pay back the first. The third now owes them money.',
      customs: [
        'A child born in Merrow is carried over the bridge and back. The toll is paid, and the receipt is kept for life. It is the only proof of birth the city takes.',
        'Nobody kneels in Merrow. A king who visits is offered a chair, at the usual price.'
      ],
      saying: 'Pay the toll and cross.',
      greet: ['Paid your toll? Then you are as good as anyone.', 'Morning. Whose side are you on? Good. Nor am I.'],
      turns: { loss: 'In Merrow they asked who would pay for it, and then, more quietly, who was hurt.', cheer: 'Merrow approves. It has not waived the toll, but it approves.' }
    },
    ostrand: {
      id: 'ostrand',
      history: 'The people of the northern cliffs came by sea, in ships they burned for firewood the first winter. With nowhere to go back to, they built upwards. The empire called them pirates, then allies, and then, at the end, for help. They still keep the letter. They are not sure what to answer.',
      customs: [
        'A shield is never thrown away. Old ones roof the houses, and a roof tells you how many of the family fought.',
        'The names of those lost at sea are called from the cliff at midwinter. People wait a moment after each one, in case.'
      ],
      saying: 'The cliff does not step back.',
      greet: ['Mind the edge, and well met.', 'You are cold. Everyone is. Stand here.'],
      turns: { loss: 'On the cliffs they called the news out to the sea, and waited a moment after.', cheer: 'Ostrand folk were seen to nod at it. A few nodded twice.' }
    },
    saltreach: {
      id: 'saltreach',
      history: 'Nobody wanted the salt flats until somebody wanted supper to keep. The empire sent convicts there to rake the pans. The empire went, the convicts stayed, and their grandchildren sit on the council and sell salt to the grandchildren of the judges.',
      customs: [
        'A guest is given bread and a pinch of salt. To spill the salt is to insult the house, and to put some in your pocket is worse.',
        'The panners sing at dusk so that nobody is left out on the flats when the tide comes in. If a voice is missing, everyone turns back.'
      ],
      saying: 'Salt to the patient.',
      greet: ['Bread and salt to you.', 'Sun on your pans, friend.'],
      turns: { loss: 'On the flats the singing stopped early that evening, and was counted.', cheer: 'They sang about it on the flats until the tide told them to stop.' }
    },
    gullhaven: {
      id: 'gullhaven',
      history: 'Gullhaven was six huts and a bad reputation. Its people lit lamps on the rocks and lived on what washed up. Then one wrecker’s daughter set a lamp in the right place, to see what would happen, and found that a ship which comes in pays more than one, and more than once.',
      customs: [
        'The harbour lamp is lit each night by someone whose family once lit the false ones. They draw lots for it. It is an honour, and a joke.',
        'What the tide brings in belongs to whoever finds it, unless it is breathing. Then it is owed soup.'
      ],
      saying: 'A true light pays twice.',
      greet: ['In off the water? No? You look it. Welcome all the same.', 'A true light to you.'],
      turns: { loss: 'In Gullhaven they trimmed the harbour lamp and left it burning past dawn.', cheer: 'Gullhaven drank to it. Gullhaven would have drunk to it either way.' }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
