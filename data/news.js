/* Crownless content: news. Plain classic script; no modules, no fetch.
 * GDD §4/§12 "regional news": at a fixed interval one news line is written from recent simulated
 * events (caravan losses, patrol defeats, frontier clashes, forts changing hands, the player's
 * deeds). Each kind has a priority (the bulletin tells the most important recent event) and one or
 * more lines, picked in turn. `market` is the line the Trade screen shows at the town concerned.
 * `turn` (P13-11): how the news is taken where it happened, 'loss' or 'cheer': now and then the bulletin
 * ends with what the people there say of it (data/lore.js).
 * Placeholders: {place} nearest settlement, {region} the region it lies in (W-05b: "the northern
 * highlands"), {dest} destination, {good}, {faction} / {winner} /
 * {loser} / {other} (a kingdom's short name: "Valedorn"), {owner} (its full name), {fort}, {hero}.
 * W-07: war_declared, tension_rising, truce and peace_made tell of relations between kingdoms
 * ({faction} and {other}; {region} where it happened, or "the border").
 * `tensions` is the quiet-days fallback, varied by ending. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.news = {
    master_training: { id: 'master_training', priority: 3, lines: ['A master at arms is teaching in {place}.'] },
    // P7-08: world events (data/world_events.js) write their own line; these are only fallbacks.
    happening: {
      id: 'happening',
      priority: 6,
      lines: ['Word comes of trouble at {place}.']
    },
    // P7-09: tournaments write their own lines too.
    tourney: {
      id: 'tourney',
      priority: 5,
      lines: ['A tournament is called at {place}.']
    },
    tourney_end: {
      id: 'tourney_end',
      priority: 4,
      lines: ['The tournament at {place} is over.']
    },
    happening_end: {
      id: 'happening_end',
      priority: 3,
      lines: ['The trouble at {place} is over.']
    },
    war_declared: {
      id: 'war_declared',
      priority: 7,
      lines: [
        '{faction} and {other} are at war. Blood was spilled in {region}, and now their patrols fight on sight.',
        'War: {faction} has called its levies against {other}. Travellers in {region} keep off the roads.'
      ]
    },
    tension_rising: {
      id: 'tension_rising',
      priority: 5,
      lines: ['Bad blood between {faction} and {other} after a border incident near {place}. Their patrols eye each other in {region}.']
    },
    truce: {
      id: 'truce',
      priority: 5,
      lines: ['{faction} and {other} have stopped fighting, worn out. An uneasy truce holds in {region}.']
    },
    peace_made: {
      id: 'peace_made',
      priority: 4,
      turn: 'cheer',
      lines: ['Tempers cool between {faction} and {other}: the border is quiet again.']
    },
    // P9-02: treaties. Each line is written by its teller (js/diplomacy.js), naming the treaty.
    treaty_signed: {
      id: 'treaty_signed',
      priority: 5,
      lines: ['{faction} and {other} have come to terms.']
    },
    treaty_broken: {
      id: 'treaty_broken',
      priority: 7,
      lines: ['{faction} has broken its word to {other}.']
    },
    faction_rumour: {
      id: 'faction_rumour',
      priority: 6,
      lines: ['There is talk of a faction at the court of {faction}.']
    },
    rising: {
      id: 'rising',
      priority: 9,
      lines: ['Civil war: lords of {other} have risen against their ruler.']
    },
    rebellion_ended: {
      id: 'rebellion_ended',
      priority: 7,
      lines: ['The troubles in {faction} are over.']
    },
    army_raised: {
      id: 'army_raised',
      priority: 6,
      lines: ['{faction} raise an army near {place}.']
    },
    army_battle: {
      id: 'army_battle',
      priority: 8,
      lines: ['The armies of {faction} and {other} have met near {place}.']
    },
    village_raided: {
      id: 'village_raided',
      priority: 6,
      turn: 'loss',
      lines: ['{faction} have raided {place}.']
    },
    army_disbanded: {
      id: 'army_disbanded',
      priority: 3,
      lines: ['The army of {faction} breaks up.']
    },
    realm_gone: {
      id: 'realm_gone',
      priority: 10,
      lines: ['{faction} are no more.']
    },
    lord_died: {
      id: 'lord_died',
      priority: 8,
      lines: ['A lord of {faction} has died.']
    },
    succession_contested: {
      id: 'succession_contested',
      priority: 7,
      lines: ['An inheritance in {faction} is disputed.']
    },
    married: {
      id: 'married',
      priority: 5,
      turn: 'cheer',
      lines: ['A wedding near {place}.']
    },
    marriage_ended: {
      id: 'marriage_ended',
      priority: 5,
      lines: ['A marriage has ended near {place}.']
    },
    restored: {
      id: 'restored',
      priority: 5,
      lines: ['{place} is restored to an old claimant.']
    },
    realm_founded: {
      id: 'realm_founded',
      priority: 8,
      lines: ['A new realm is declared near {place}.']
    },
    realm_accepted: {
      id: 'realm_accepted',
      priority: 5,
      lines: ['{faction} accepts {other}.']
    },
    ally_joins: {
      id: 'ally_joins',
      priority: 6,
      lines: ['{faction} has gone to war beside its ally, against {other}.']
    },
    // P8-01: the lords on the map. Each line is written by its teller (js/lords.js), naming the lord.
    lord_beaten: {
      id: 'lord_beaten',
      priority: 5,
      lines: ['A lord’s household has been broken on the road near {place}.']
    },
    lord_captured: {
      id: 'lord_captured',
      priority: 6,
      turn: 'loss',
      lines: ['A lord has been taken prisoner near {place}.']
    },
    lord_ransomed: {
      id: 'lord_ransomed',
      priority: 4,
      lines: ['A lord held captive is home again at {place}.']
    },
    // P8-06a: sieges. Each line is written by its teller (js/sieges.js), naming the fort.
    siege_begun: { id: 'siege_begun', priority: 7, lines: ['{place} is under siege.'] },
    siege_lifted: { id: 'siege_lifted', priority: 5, lines: ['The siege of {place} is lifted.'] },
    siege_relieved: { id: 'siege_relieved', priority: 6, turn: 'cheer', lines: ['A relief army has reached {place}.'] },
    fort_fell: { id: 'fort_fell', priority: 8, turn: 'loss', lines: ['{place} has fallen.'] },
    // P8-07: the lords' politics (each line names them: js/nobles.js).
    summons: { id: 'summons', priority: 5, lines: ['The lords are summoned to {place}.'] },
    summons_refused: { id: 'summons_refused', priority: 5, lines: ['A lord refuses the summons to {place}.'] },
    lord_grumbles: { id: 'lord_grumbles', priority: 5, lines: ['A lord grumbles at court in {place}.'] },
    lord_left: { id: 'lord_left', priority: 7, lines: ['A lord has changed sides.'] },
    fief_revoked: { id: 'fief_revoked', priority: 6, lines: ['{place} is taken back by the crown.'] },
    fief_granted: {
      id: 'fief_granted',
      priority: 3,
      lines: ['{place} has passed to a new holder.'] // the line names them: js/realm.js transfer
    },
    fort_taken: {
      id: 'fort_taken',
      priority: 6,
      lines: ['{fort} has changed hands. The banner of the {owner} flies over its gate now.']
    },
    frontier_clash: {
      id: 'frontier_clash',
      priority: 5,
      lines: [
        '{winner} and {loser} patrols came to blows near {place}. The {winner} riders held the field.',
        'Blood on the border near {place}: {winner} riders drove {loser} soldiers off the road.',
        'In {region}, {winner} patrols drove {loser} soldiers off the road near {place}.'
      ],
      // Clashes go on after every ending (GDD §12); under the road peace they read as it fraying.
      byEnding: {
        compromise: [
          'The road peace frays: {winner} and {loser} patrols came to blows near {place}.',
          'Hotheads on both sides: {winner} riders chased {loser} soldiers off the road near {place}, peace or no peace.'
        ]
      }
    },
    caravan_lost: {
      id: 'caravan_lost',
      priority: 4,
      turn: 'loss',
      lines: [
        'Road Reavers fell on {faction} wagons near {place}. {good} will cost more in {dest} for a while.',
        'The {faction} caravan bound for {dest} never arrived. Reavers took it near {place}.',
        'Bad news from {region}: Reavers fell on {faction} wagons near {place}, and {dest} goes short of {good}.'
      ],
      market: 'Traders grumble: Reavers took the {faction} caravan bound here, and {good} costs more for it.'
    },
    patrol_beaten: {
      id: 'patrol_beaten',
      priority: 4,
      turn: 'loss',
      lines: [
        'Road Reavers cut up {faction} soldiers near {place}. The roads there are not safe.',
        'The roads of {region} are not safe: Reavers cut up {faction} soldiers near {place}.'
      ]
    },
    escort_arrived: {
      id: 'escort_arrived',
      priority: 3,
      turn: 'cheer',
      lines: ['{hero} brought {faction} wagons safely into {dest}, Reavers or no Reavers.'],
      market: 'The caravan you guarded came in with {good}. Its price has eased.'
    },
    player_deed: {
      id: 'player_deed',
      priority: 3,
      turn: 'cheer',
      lines: [
        'Travellers talk of {hero}, who broke a band of Road Reavers near {place}.',
        'Word on the road: a band of Reavers near {place} met {hero} and did not walk away.',
        'They are telling it all over {region}: {hero} broke a Reaver band near {place}.'
      ]
    },
    reavers_broken: {
      id: 'reavers_broken',
      priority: 2,
      turn: 'cheer',
      lines: ['{faction} soldiers broke a band of Road Reavers near {place}.', '{faction} soldiers are clearing {region} of Reavers: they broke a band near {place}.']
    },
    delivered: {
      id: 'delivered',
      priority: 1,
      lines: ['{hero} delivered {good} to {dest}, as promised.'],
      market: 'Your load of {good} has reached the stalls. It sells a little cheaper now.'
    },
    caravan_arrived: {
      id: 'caravan_arrived',
      priority: 1,
      lines: ['{faction} wagons reached {dest} with {good}. Prices there have eased.'],
      market: 'The {faction} caravan came in with {good}. It is cheaper here for now.'
    },
    tensions: {
      id: 'tensions',
      priority: 0,
      lines: [
        '{Cast:fort.place} still flies the banner of the {owner}, and both crowns watch it.',
        'Both claimants are said to be counting swords along the border.',
        'Quiet days on the road. Merchants do not trust them.'
      ],
      byEnding: {
        crown: ['{Cast:crown.banner}’s hold on {cast:fort.place} is firm. {Cast:rival} riders still watch it.'],
        rival: ['{Cast:rival.banner} sits in {cast:fort.place} now. {Cast:crown} has not forgotten.'],
        compromise: ['The road peace at {cast:fort.place} holds, for now. Both banners fly over its gate.']
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
