/* Crownless runtime state: the live battle/game object.
 * CL.campaign (persistent party data) is assigned at boot by main.js. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  CL.game = {
    mode: 'title', // 'title' | 'camp' | 'battle' | 'result'
    hero: null,
    allies: [],
    enemies: [],
    arrows: [],
    effects: [],
    wave: 0,
    totalWaves: 2,
    kills: 0,
    t: 0,
    paused: false,
    group: 'infantry',
    orders: { infantry: 'follow', archer: 'hold' },
    result: null,
    hold: {}, // keyboard codes currently held
    joystick: { x: 0, y: 0 },
    attackHeld: false,
    attackQueuedAt: null, // battle time of the last attack press (input buffer)
    blockHeld: false,
    message: '',
    messageUntil: 0,
    held: null, // P17-01: { lines, seen }: said while a fight was settled, shown once its result is closed
    nextEnemyId: 1,
    travel: null, // current journey target on the world map
    travelFace: 'down',
    siteId: null, // map site whose encounter is open or being fought
    partyId: null, // world party whose encounter is open or being fought
    contactParty: null, // set by the world sim when a band catches the player
    waiting: false, // map: time passes without travelling
    waitPlan: null, // P10-01: a wait from the Wait screen: { hours, done, phase, t, cut }, and P17-12's careful, goal, stop
    waitCut: null, // P10-01: "Your wait is cut short after …", shown on the encounter it led to
    waitPick: { days: 0, hours: 6 }, // P10-01: the Wait screen's last choice
    town: null, // walkable town scene state while in Stonebridge's streets
    talk: null, // { npc, line } while talking to someone in town
    placeMode: 'settlement', // 'town' or 'settlement': where sub-screens return to
    releasedAt: null, // settlement id after a capture, for the release message
    godMode: false, // debug panel: the hero takes no damage
    newGame: false, // true while the creator is making a fresh campaign
    confirmNew: false, // title screen: second press of New game erases the save
    returnMode: 'map', // where the character sheet goes back to
    troopView: 'soldiers', // character sheet: 'soldiers' (named, V2-03) or 'types' (grouped by troop)
    soldierFilter: 'all', // the soldiers list's filter (CL.soldiers.FILTERS)
    sheetTab: 'gear', // P17-22: the hero's page on a wide screen: which part shows, and the piece compared
    sheetPick: null,
    tradeTab: 'goods', // the market's part on a wide screen
    soldierProfile: null, // soldier id whose profile card is open
    revealTree: false, // debug: show the whole troop tree (V2-03b); never saved
    confirmUpgradeAll: false, // Party: the Upgrade all ready confirmation is showing
  };

  CL.campaign = null;
})(typeof window !== 'undefined' ? window : globalThis);
