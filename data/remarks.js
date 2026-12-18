/* Crownless content: remarks (P13-07, D-P13m). Plain classic script; no modules, no fetch.
 * A companion's or a soldier's line, said when something really happens. When an event fires
 * (js/story.js `remark`), at most one line is said: in the message line with the speaker's name,
 * and the chronicle keeps it. Each line rests `cooldown` days (7 if not given) after it is said, and a
 * speaker says at most one a day.
 *   who       a companion id (data/companions.js), or 'soldier' (the longest-serving fit soldier)
 *   on        bandits_beaten, kingdom_attacked, toll_paid, caravan_saved, paid, unpaid (the retinue's
 *             events), battle_won, battle_lost, soldier_fell, place_reached, tourney
 *   match     optional: the event's own facts. place_reached { place }, tourney { place, result:
 *             champion | final | out }, battle_won and battle_lost { kind: bandit | patrol | lord … }.
 *             A place may be a story role ('@home').
 *   when      optional story conditions (js/story.js), as in dialogue
 *   text      the words; placeholders as in dialogue ({veteran}, {fallen}, {lastPlace}, {companion},
 *             {lord}, {region}, {name} …)
 *   cooldown  days before this line can be said again
 * The few lines here prove the table; the companions' own voices are P13-08's. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.remarks = {
    soldier_won: { id: 'soldier_won', who: 'soldier', on: 'battle_won', text: 'We held, captain. They will sing about this in every tavern.' },
    soldier_lost: { id: 'soldier_lost', who: 'soldier', on: 'battle_lost', text: 'We live to fight again, captain. That is something.' },
    soldier_fell: { id: 'soldier_fell', who: 'soldier', on: 'soldier_fell', text: '{fallen} stood with us to the end. I will drink to them tonight.', cooldown: 3 },
    sigrun_bandits: { id: 'sigrun_bandits', who: 'sigrun', on: 'bandits_beaten', text: 'One band fewer on the roads. Good. There are always more.' },
    iacopo_paid: { id: 'iacopo_paid', who: 'iacopo', on: 'paid', text: 'Paid to the day. You would be surprised how rare that is, captain.', cooldown: 21 },
    livia_caravan: { id: 'livia_caravan', who: 'livia', on: 'caravan_saved', text: 'Those carters will get home tonight. That is what a company is for.' },
    mara_won: { id: 'mara_won', who: 'mara', on: 'battle_won', when: { lastBattle: 'won' }, text: 'Clean work. The old legions fought no better.' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
