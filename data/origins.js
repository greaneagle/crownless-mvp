/* Crownless content: origins (P10-05; GDD §5's backgrounds, rewritten). Plain classic script; no
 * modules, no fetch. An origin is who you were before the road. From P13-05 (D-P13d) every origin
 * begins the same way: in your realm's village, with the rescue (the common quest, `q0` in
 * data/quests.js), which hands over the sealed letter that starts the story. Each keeps its situation,
 * a line of its own from the giver (data/dialogue.js `opening_giver`) and its edge, given once where
 * the owner decided:
 *   attribute, skill  +1 to each, as the old backgrounds gave
 *   strengths         P12-08: the creator's "Suggested" placing of the five free attribute points (Q-7, provisional)
 *   kit               the start: { gold, equipment, items }; everyone begins poor (GDD §5: 60 crowns)
 *   start             where you stand when the game begins: a story role ('@start', the village)
 *   begin             story effects at the start (js/story.js): the farmhand's two villagers
 *   hideout, handoff  story effects at the rescue's hideout (the fight won) and at its handoff (the
 *                     letter given): the traveller's horse; the scout's Agility, the peddler's crowns.
 *                     The rescue gives them with { origin: 'hideout' } and { origin: 'handoff' }, once.
 *   situation         a line shown as the game begins
 *   edge              the small advantage it keeps (the owner's rule: balanced, not equal in kind)
 *   gain, days        P17-04, for the creator: the edge in a few plain words, and how hard the first days
 *                     are (measured: scripts/early-game.js --rescued)
 * Every origin ends the rescue within `origin_rules.band` (tests/origins.test.js). Nobody starts
 * sworn, landed or at court. */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  var kit = function (gold, weapon) {
    return {
      gold: gold,
      equipment: { weapon: weapon || 'worn_sword', body: 'clothing', offhand: 'oak_shield' },
      items: { food_3_days: 1 }
    };
  };
  C.origins = {
    traveller: {
      id: 'traveller',
      name: 'Unhorsed Traveller',
      description: 'You rode a long road alone, until bandits threw you from your horse and rode off with it.',
      attribute: 'agi',
      skill: 'tactics',
      strengths: { str: 2, agi: 2, int: 1 },
      kit: kit(60),
      start: '@start',
      hideout: [{ equip: 'nag' }, { message: 'Tethered behind the robbers’ fire: your horse. It knows you before they do.' }],
      situation: 'You limp into {cast:start}, bruised and on foot. Bandits on this road threw you from your horse, and the village has trouble of its own.',
      gain: 'You win back your horse: faster on the road.',
      days: 'Harder first days.',
      edge: 'Your horse, tethered at the robbers’ hideout: a little faster on the roads.'
    },
    noble: {
      id: 'noble',
      name: 'Impoverished Noble',
      description: 'An old name and an empty purse. Your father’s debts took everything but your grandfather’s axe.',
      attribute: 'cha',
      skill: 'leadership',
      strengths: { str: 2, agi: 1, cha: 2 },
      kit: kit(60, 'hand_axe'),
      start: '@start',
      situation: 'You come to {cast:start} with your grandfather’s axe and little else. The village has trouble: its carter is missing.',
      gain: 'You start with a better weapon.',
      days: 'Gentler first days.',
      edge: 'Your grandfather’s axe, from the start: it hits harder than a worn sword.'
    },
    farmhand: {
      id: 'farmhand',
      name: 'Farmhand',
      description: 'Years behind a plough left you strong and handy with a blade, and two of your village’s men will follow you.',
      attribute: 'str',
      skill: 'one_handed',
      strengths: { str: 3, agi: 2 },
      kit: kit(60),
      start: '@start',
      begin: [{ recruit: '@crown', n: 2 }],
      situation: 'Home in {cast:start}, two of the village’s men are ready to follow you. Then word comes: {cast:driver} never came back from the road.',
      gain: 'Two men follow you from the start.',
      days: 'Gentler first days.',
      edge: 'Two of your village’s men, who follow you without a recruit’s fee.'
    },
    // P10-06: the last two of today's backgrounds, rewritten as origins.
    scout: {
      id: 'scout',
      name: 'Scout',
      description: 'You ran messages along the borders and know every shortcut. A scout is always wanted somewhere.',
      attribute: 'agi',
      skill: 'pathfinding',
      strengths: { str: 2, agi: 2, int: 1 },
      kit: kit(60),
      start: '@start',
      handoff: [{ attribute: 'agi', by: 1 }, { message: 'The road taught you something: +1 Agility.' }],
      situation: 'You come into {cast:start} off the road, as you always have, and find the village looking for someone who reads the ground.',
      gain: 'You grow quicker: +1 Agility.',
      days: 'Fair first days.',
      edge: 'Quick feet and quicker eyes: +1 Agility when the letter is handed over.'
    },
    peddler: {
      id: 'peddler',
      name: 'Peddler',
      description: 'You hawked wares town to town and can talk a price down. Your pack is nearly empty.',
      attribute: 'cha',
      skill: 'trade',
      strengths: { str: 2, int: 2, cha: 1 },
      kit: kit(60),
      start: '@start',
      handoff: [{ gold: 45 }, { message: '{Cast:driver.short} presses a purse on you: “One trader to another. Forty-five crowns.”' }],
      situation: 'You come into {cast:start} with a nearly empty pack, and find the village worried for its carter.',
      gain: 'You are paid 45 more crowns.',
      days: 'Fair first days.',
      edge: 'A fellow trader’s thanks: 45 crowns when the letter is handed over.'
    }
  };
  // Where every origin ends the rescue (the owner's rule: about the same gold, soldiers, gear, level and
  // renown, within a small band). gear: the worth of what you wear, in crowns (loot in the pack is money).
  // P17-04: the captain Start with a recommended captain gives: the origin and kingdom measured to have
  // the fewest early defeats and the shortest ride with the letter (docs/PHASE-17-PLAN.md, P17-04).
  C.origin_rules = {
    recommended: { id: 'recommended', origin: 'farmhand', realm: 'valedorn' },
    band: { id: 'band', gold: [30, 130], soldiers: [2, 3], gear: [40, 90], level: [1, 2], renown: [3, 12] }
  };
})(typeof window !== 'undefined' ? window : globalThis);
