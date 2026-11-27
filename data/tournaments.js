/* Crownless content: tournaments (P7-09). Plain classic script; no modules, no fetch.
 * Decision D-P7c: foot-melee duels in the towns that hold the great markets (the capitals and the free
 * city). One record of rules, used by js/tourney.js:
 *   hosts        the towns that hold a tournament, each every `every` days (staggered by `first` +
 *                `stagger` × its place in the list); entries are open for `openDays`
 *   fee          base + perRenown × renown, between min and max (fees rise with renown)
 *   prize        crowns for the champion and the finalist; renown; reputation with the host's owner
 *   repeat       each earlier win in the same town multiplies the prize by `factor`, never below `floor`
 *   cooldown     days before you may enter again in the same town
 *   lossRenown   renown lost when you fall in the first bout
 *   kit          the loaner tournament gear: the hero fights each bout in it, never in their own
 *   rounds       the fighter you meet in each round (quarter-final, semi-final, final): a troop's body,
 *                its numbers multiplied (hp, damage) and armour added; harder each round
 *   townWins     each earlier win in that town makes its fighters this much stronger (+8%)
 *   skill        the other fighters' skill range (decides their bouts among themselves)
 *   rivalChance  the chance your rival enters a tournament you could enter
 * P11-19 (plan §14, D-P11h): the lists' formats and each host's tradition.
 *   formats      each a way to fight the lists: `kit` 'loan' (the `loan` gear is provided) or 'own' (your
 *                own, through the gear check: a `weapons` 'melee' or 'ranged' weapon you can use);
 *                `mount` 'foot' or 'horse'; `bouts` 'duel' (the battle engine's bout, `rounds` its
 *                fighters) or 'targets' (the archery contest: `targets` [x, y] in the lists, `seconds` to
 *                shoot, and each round's `score` to beat, rolled from that entrant's skill); `words` the
 *                rules in one sentence (said before the fee); `injuries` 'none' (wounds end with the bout)
 *   traditions   each host's formats, weighted (the schedule rolls one when it announces a tournament)
 *   grounds      the hosts whose lists take horses (a mounted format elsewhere is a data error) */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.tournaments = {
    lists: {
      id: 'lists',
      name: 'Tournament',
      hosts: ['stonebridge', 'eastwatch', 'hrothgard', 'vessara', 'merrow', 'gullhaven', 'harrowgate', 'calder'],
      every: 14,
      first: 4,
      stagger: 3,
      openDays: 3,
      entrants: 8,
      fee: { base: 20, perRenown: 0.5, min: 20, max: 150 },
      prize: { champion: 150, finalist: 50, renown: { champion: 5, finalist: 2 }, rep: { champion: 4, finalist: 1 } },
      repeat: { factor: 0.6, floor: 0.2 },
      cooldown: 28,
      lossRenown: 1,
      rivalRenown: 2, // besting your rival in a bout
      kit: { weapon: 'arming_sword', offhand: 'kite_shield', head: 'iron_helm', body: 'gambeson', feet: 'boots' },
      rounds: [
        { name: 'first bout', troop: 'mercenary', hp: 1.0, damage: 0.9, armor: 0, style: 'rusher' },
        { name: 'semi-final', troop: 'mercenary', hp: 1.15, damage: 1.05, armor: 1, style: 'shield_wall' },
        { name: 'final', troop: 'sellsword', hp: 1.25, damage: 1.1, armor: 1, style: 'counter' }
      ],
      townWins: 0.08,
      skill: [0.8, 1.2],
      rivalChance: 0.6,
      map: 'tourney_lists',
      formats: {
        lists: {
          id: 'lists', name: 'The standard lists', kit: 'loan', mount: 'foot', weapons: 'melee', bouts: 'duel', injuries: 'none',
          loan: { weapon: 'arming_sword', offhand: 'kite_shield', head: 'iron_helm', body: 'gambeson', feet: 'boots' },
          words: 'Eight fighters on foot, three bouts with sword and shield.',
          rounds: [
            { name: 'first bout', troop: 'mercenary', hp: 1.0, damage: 0.9, armor: 0, style: 'rusher' },
            { name: 'semi-final', troop: 'mercenary', hp: 1.15, damage: 1.05, armor: 1, style: 'shield_wall' },
            { name: 'final', troop: 'sellsword', hp: 1.25, damage: 1.1, armor: 1, style: 'counter' }
          ]
        },
        own_arms: {
          id: 'own_arms', name: 'Own-arms duels', kit: 'own', mount: 'foot', weapons: 'melee', bouts: 'duel', injuries: 'none',
          words: 'Eight fighters on foot, three bouts, each in their own arms and armour.',
          rounds: [
            { name: 'first bout', troop: 'reaver', hp: 1.0, damage: 0.9, armor: 0, style: 'rusher' },
            { name: 'semi-final', troop: 'spearman', hp: 1.1, damage: 1.0, armor: 1, style: 'reach_keeper' },
            { name: 'final', troop: 'sellsword', hp: 1.2, damage: 1.05, armor: 1, style: 'counter' }
          ]
        },
        heavy: {
          id: 'heavy', name: 'Heavy weapons', kit: 'loan', mount: 'foot', weapons: 'melee', bouts: 'duel', injuries: 'none',
          loan: { weapon: 'great_sword', head: 'iron_helm', body: 'gambeson', feet: 'boots' },
          words: 'Eight fighters on foot, three bouts with the greatsword: no shields.',
          rounds: [
            { name: 'first bout', troop: 'lists_champion', hp: 0.85, damage: 0.8, armor: 0, style: 'rusher' },
            { name: 'semi-final', troop: 'lists_champion', hp: 0.95, damage: 0.9, armor: 0, style: 'heavy' },
            { name: 'final', troop: 'lists_champion', hp: 1.05, damage: 1.0, armor: 1, style: 'counter' }
          ]
        },
        archery: {
          id: 'archery', name: 'The archery contest', kit: 'own', mount: 'foot', weapons: 'ranged', bouts: 'targets', injuries: 'none',
          words: 'Three rounds at the butts: hit the targets as often as you can in 30 seconds. A far target scores more.',
          seconds: 30, mark: 300, targets: [[600, 200], [700, 300], [820, 250], [920, 340]],
          rounds: [
            { name: 'first round', score: 36 },
            { name: 'semi-final', score: 46 },
            { name: 'final', score: 56 }
          ]
        },
        mounted: {
          id: 'mounted', name: 'The mounted lists', kit: 'loan', mount: 'horse', weapons: 'melee', bouts: 'duel', injuries: 'none',
          loan: { weapon: 'war_lance', offhand: 'kite_shield', head: 'iron_helm', body: 'gambeson', feet: 'boots', horse: 'rouncey' },
          words: 'Eight riders, three bouts with lance and shield on a rouncey.',
          rounds: [
            { name: 'first bout', troop: 'rider', hp: 0.8, damage: 0.75, armor: 0, style: 'rider' },
            { name: 'semi-final', troop: 'rider', hp: 0.9, damage: 0.85, armor: 0, style: 'rider' },
            { name: 'final', troop: 'rider', hp: 1.0, damage: 0.95, armor: 1, style: 'rider' }
          ]
        }
      },
      // D-P11h: Valedorn the mounted and the standard lists; Aurelia the standard and own arms; Hrothmark heavy
      // weapons; the League and Saltreach the archery contest (crossbows count); Ostrand archery; the free ports own arms.
      traditions: {
        stonebridge: { lists: 2, mounted: 1 },
        eastwatch: { lists: 1, own_arms: 1 },
        hrothgard: { heavy: 2, lists: 1 },
        vessara: { archery: 1, lists: 1 },
        calder: { archery: 1, lists: 1 },
        harrowgate: { archery: 2, lists: 1 },
        merrow: { own_arms: 2, lists: 1 },
        gullhaven: { own_arms: 2, lists: 1 }
      },
      grounds: { horse: ['stonebridge'] }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
