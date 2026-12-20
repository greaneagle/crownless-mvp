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
 *   grounds      the hosts whose lists take horses (a mounted format elsewhere is a data error)
 * P13-13: the people of the lists. Words only: nothing here changes a bout, a prize or an opinion. A line
 * has no placeholders, and fits every format (a duel on foot, on horse, or the archery contest).
 *   scenes.rival   your rival's lines, said in turn. Before a bout with them: `ahead` (they have beaten you
 *                  more often), `behind` (you have beaten them more often), `level`. After it: `beats`
 *                  (they won), `bested` (you won). `sworn_beats` and `sworn_bested`: the same, from a
 *                  fighter who becomes your rival by it
 *   scenes.stands  a lord in the stands, by motive as data/noble_voices.js, when your tournament ends:
 *                  `champion`, `final` (lost the final), `out` (lost before it) */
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
      // P12-22: the field and the stakes follow the hero's level (D-P12k's 1–99). From level 1 to `full`
      // the fighters grow evenly to (1 + hp) times their health and (1 + damage) their blows, and the
      // archery contest's scores to (1 + score) times; past `full`, no more. A format's own `field` may
      // set its hp, damage or score growth instead. The prizes' crowns grow from
      // level 1 to 99 to (1 + gold) times, their renown to (1 + renown) times.
      field: { full: 50, hp: 0.7, damage: 0.35, score: 0.2 },
      stakes: { full: 99, gold: 4, renown: 1 },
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
            { name: 'first bout', troop: 'lists_champion', hp: 1.3, damage: 1.05, armor: 0, style: 'rusher' },
            { name: 'semi-final', troop: 'lists_champion', hp: 1.45, damage: 1.15, armor: 0, style: 'heavy' },
            { name: 'final', troop: 'lists_champion', hp: 1.6, damage: 1.3, armor: 1, style: 'counter' }
          ]
        },
        archery: {
          id: 'archery', name: 'The archery contest', kit: 'own', mount: 'foot', weapons: 'ranged', bouts: 'targets', injuries: 'none',
          words: 'Three rounds at the butts: hit the targets as often as you can in 30 seconds. A far target scores more.',
          seconds: 30, mark: 300, targets: [[560, 190], [650, 330], [730, 220], [785, 380]],
          rounds: [
            { name: 'first round', score: 22 },
            { name: 'semi-final', score: 28 },
            { name: 'final', score: 35 }
          ]
        },
        mounted: {
          id: 'mounted', name: 'The mounted lists', kit: 'loan', mount: 'horse', weapons: 'melee', bouts: 'duel', injuries: 'none',
          loan: { weapon: 'war_lance', offhand: 'kite_shield', head: 'iron_helm', body: 'gambeson', feet: 'boots', horse: 'rouncey' },
          words: 'Eight riders, three bouts with lance and shield on a rouncey.',
          field: { hp: 0.25, damage: 0.15 }, // P12-22: the riders grow less with your level (Riding gives less than a weapon skill)
          rounds: [
            { name: 'first bout', troop: 'rider', hp: 2.0, damage: 1.3, armor: 0, style: 'rider' },
            { name: 'semi-final', troop: 'rider', hp: 2.3, damage: 1.45, armor: 0, style: 'rider' },
            { name: 'final', troop: 'rider', hp: 2.6, damage: 1.6, armor: 1, style: 'rider' }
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
      grounds: { horse: ['stonebridge'] },
      scenes: {
        rival: {
          ahead: [
            'I told them the last time was no luck. Do help me prove it.',
            'I have beaten you before. I remember it fondly. Do you?'
          ],
          behind: [
            'You beat me in front of my mother. She is here again today, and she has brought friends.',
            'I have thought of nothing but you since the last time. My family has remarked on it.'
          ],
          level: [
            'As many to you as to me. Let us settle it where people can see.',
            'We are level, you and I. I have not slept well on it.'
          ],
          beats: [
            'That is how it goes between us. Come back soon. I mean it.',
            'Do not look so grim. You made me work for it, and I hate work.'
          ],
          bested: [
            'Well done. I will say it once, and quietly.',
            'Fine. Take the day. I will take the next one.'
          ],
          sworn_beats: [
            'Remember my name. I mean to remember yours.',
            'You are better than they told me. I will look for you in the draw.'
          ],
          sworn_bested: [
            'I came here to win, and you were in the way. I will not forget it.',
            'Enjoy the cheering. You will see me again, and I will be ready.'
          ]
        },
        stands: {
          guard: {
            champion: 'You kept your head to the very end. I would give you a gate to hold.',
            final: 'You watched everything but the last one. Watch that one too.',
            out: 'Out early. Well, nothing is on fire and nobody is hurt. I call that a quiet day.'
          },
          glory: {
            champion: 'Did you hear that crowd? I would give a village for that noise. Not one of mine, but a village.',
            final: 'The final! I forgot to breathe. Come back and finish it.',
            out: 'You went out early, but you went out boldly. I could not look away.'
          },
          loyal: {
            champion: 'An honest win, by the rules, with everyone watching. That is how it should be done.',
            final: 'You lost the final with good grace. I noticed, and so did others.',
            out: 'There is no dishonour in an early loss. You kept the rules, and that counts with me.'
          },
          restless: {
            champion: 'Champion, and nobody bought it for you. I like that more than I should say from this bench.',
            final: 'Second place. They will pat your shoulder and forget you. I would be furious.',
            out: 'The draw was against you. It usually is, for people like us.'
          },
          coin: {
            champion: 'You won, and I had money on you. We should do this more often.',
            final: 'The finalist\u2019s purse is a respectable purse. Quieter, and nobody asks you for a loan.',
            out: 'The fee gone, and nothing back. I felt that one from up here.'
          },
          land: {
            champion: 'All that ground is yours for the day, every foot of it. A good feeling, is it not?',
            final: 'You gave up the last yard, and the last yard is the one that counts.',
            out: 'You did not hold your ground for long. Ground is all there is, you know.'
          },
          plain: {
            champion: 'Well done. Every child in this town will be fighting with sticks until winter.',
            final: 'The final is further than I ever got. Be pleased with it.',
            out: 'A short day for you. The pies by the gate are good, at least.'
          }
        }
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
