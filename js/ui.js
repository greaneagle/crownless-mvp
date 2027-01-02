/* Crownless DOM UI: overlays, roster, messages, pause and the diagnostics panel. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const $ = (s) => document.querySelector(s);

  const MESSAGE_MS = 2500;

  const TYPE_LABEL = { town: 'Market town', fort: 'Fortress', village: 'Village' };

  /** Overlay copy for each mode. Map and battle hide the overlay entirely. */
  function screenFor(mode) {
    const g = CL.game;
    if (mode === 'result' && g.result.practice) {
      if (g.result.practice.bench) return { title: 'BATTLE BENCHMARK', text: 'How this device handled each battle size:', button: 'Continue' };
      return { title: g.result.practice.arena ? 'CAMERA TEST' : 'STRESS TEST', text: 'How this device handled the battle:', button: 'Continue' };
    }
    if (mode === 'result' && g.result.training) {
      return { title: g.result.win ? 'DRILL COMPLETE' : 'DRILL ENDED', text: g.result.training.text, button: 'Continue' };
    }
    if (mode === 'result' && g.result.duel) {
      return { title: g.result.win ? 'BOUT WON' : 'BOUT LOST', text: 'The lists:', button: 'Continue' };
    }
    if (mode === 'result') {
      return {
        title: g.result.win ? 'VICTORY' : 'CAPTURED',
        text: g.result.win
          ? 'The enemy has been routed. Your surviving soldiers gather the spoils.'
          : 'Your company was broken. You were held for half a day, then released without some of your crowns and gear.',
        button: 'Continue',
      };
    }
    if (mode === 'settlement') {
      const s = CL.party.currentSettlement();
      const c = CL.campaign;
      const holder = CL.realm.owner(s.id, c);
      const owner = CL.realm.faction(holder);
      const st = CL.realm.standing(c, holder);
      const mood = st ? ` They are ${CL.realm.STANDING_LABEL[st].toLowerCase()} to you.` : '';
      // GDD §8: forts show their garrison (the holder's troops).
      const gar = CL.realm.garrison(s.id, c);
      const garrison = gar
        ? ` Garrison: ${Object.values(gar).reduce((a, b) => a + b, 0)} (${Object.entries(gar)
            .map(([id, n]) => `${n} ${plural(CL.content.troop(id).name, n)}`)
            .join(', ')}).`
        : '';
      return {
        title: s.name.toUpperCase(),
        text: `${TYPE_LABEL[s.type] || s.type} of the ${owner.name}.${mood} ${CL.world.clockLabel()}.${garrison}`,
        button: 'Leave town',
        secondary: CL.town.streetsOf(s.id) ? (CL.town.hubFor(s.id).village ? 'Walk the green' : 'Walk the streets') : null,
      };
    }
    if (mode === 'company') return { title: 'Company', text: '', button: 'Back' };
    if (mode === 'hero') return { title: 'Hero', text: '', button: 'Back' };
    if (mode === 'roster') return { title: 'Soldiers', text: '', button: 'Back' };
    if (mode === 'encounter') {
      const e = CL.parties.current();
      const ready = CL.party.healthySoldiers().length;
      const known = e.hostile ? CL.prep.known(CL.campaign, e, { ambush: g.caught }) : null; // P17-01: what Prepare will say too
      const them = !known ? '' : known.level === 'unknown' ? ' You cannot tell how many they are.' : ` They number ${known.count}.`;
      const where = e.hostile ? ` ${CL.arena.describe(e.def)}` : ''; // P15-05: where the fight would be
      return {
        title: e.name.toUpperCase(),
        text: `${g.waitCut ? `${g.waitCut} ` : ''}${e.text}${e.tutorial ? ` ${CL.drill.ways()?.ask || ''}`.trimEnd() : ''}${them}${where} You have ${ready} soldier${ready === 1 ? '' : 's'} fit to fight.${e.hostile ? CL.reinforce.note(CL.campaign, e) : ''}`,
        button: null,
      };
    }
    if (mode === 'create') {
      // P17-04: the first screen starts at once or goes on to four short steps.
      const steps = createSteps();
      const n = steps.indexOf(createStep);
      if (createStep === 'quick') return { title: 'A NEW GAME', text: '', button: 'Start with a recommended captain', secondary: 'Make my own' };
      return {
        title: `${g.newGame ? STEP_TITLES[createStep] : 'WHO ARE YOU?'} · ${n + (g.newGame ? 0 : 1)} of ${steps.length - (g.newGame ? 1 : 0)}`,
        text: g.newGame ? '' : 'Your company remembers your deeds, but not your name. Tell them who leads them.',
        button: n === steps.length - 1 ? 'Begin' : 'Next',
        secondary: n || g.newGame ? 'Back' : null,
      };
    }
    if (mode === 'talk') {
      const t = g.talk;
      // P10-08 (reference 05): the speaker's own name, and what they are beneath it.
      const cast = t.npc.dialogue && CL.content.table('dialogue')[t.npc.dialogue]?.cast;
      const own = cast && CL.story.person(cast)?.short === t.npc.tag; // P17-06: on the green the opening's people wear their names: not said twice
      return { title: t.conv?.who ? t.conv.speaker : t.npc.name, sub: (!own && !t.conv?.who && t.npc.tag) || null, text: t.conv && t.line.includes('“') ? t.line : `“${t.line}”`, button: null }; // P13-12: a line that is part telling marks its own speech
    }
    if (mode === 'journal') {
      return { title: 'JOURNAL', text: '', button: 'Back' };
    }
    if (mode === 'wait') {
      return { title: 'WAIT', text: 'The world goes on while you wait, and your enemies can find you.', button: 'Wait', secondary: 'Back' };
    }
    if (mode === 'realm') {
      return { title: 'THE REALMS', text: '', button: 'Back' };
    }
    if (mode === 'grant') {
      const g = CL.fiefs.grantDue(CL.campaign);
      return { title: 'A GRANT OF LAND', text: g ? CL.fiefs.grantLines(CL.campaign, g).join(' ') : 'The messenger has gone.', button: null };
    }
    if (mode === 'siegeAlarm') {
      const sid = CL.game.siegeAlarm;
      const s = sid ? CL.sieges.at(CL.campaign, sid) : null;
      return { title: 'UNDER SIEGE', text: sid ? `${CL.content.get('settlements', sid).name} is besieged${s ? ` by the ${CL.realm.faction(s.realm)?.name}` : ''}. It has food for ${CL.count(Math.ceil(CL.realm.holding(sid, CL.campaign).food), 'day')}.` : '', button: null };
    }
    if (mode === 'conquest') {
      const sid = CL.game.conquest;
      return { title: 'THE CONQUEROR’S CHOICE', text: sid ? `${CL.content.get('settlements', sid).name} is taken for the ${CL.realm.faction(CL.realm.sovereignOf(sid, CL.campaign)).name}. What becomes of it is yours to ask.` : '', button: null };
    }
    if (mode === 'ransom') {
      const x = CL.lords.offerDue(CL.campaign);
      return { title: 'A RANSOM OFFER', text: x ? CL.lords.offerText(CL.campaign, x) : 'The messenger has gone.', button: null };
    }
    if (mode === 'saves') {
      return { title: CL.game.savesReturn === 'title' ? 'LOAD GAME' : 'SAVE & EXPORT', text: '', button: 'Back' };
    }
    if (mode === 'contracts') {
      const s = CL.party.currentSettlement();
      return {
        title: `${s.name.toUpperCase()} — CONTRACTS`,
        text: 'Paid work for a sword and a band of soldiers. One contract at a time.',
        button: 'Back',
      };
    }
    if (mode === 'detachments') {
      return {
        title: 'DETACHMENTS',
        text: 'Send part of the company out under a captain, with orders, food and pay. They report back, and rejoin you when you meet.',
        button: 'Back',
      };
    }
    if (mode === 'accounts') {
      return {
        title: 'ACCOUNTS',
        text: 'Your purse, the company chest and your followers. Wages are paid from the chest first, then from your purse.',
        button: 'Back',
      };
    }
    if (mode === 'trade') {
      const s = CL.party.currentSettlement();
      return {
        title: `${s.name.toUpperCase()} MARKET`,
        text: 'Buy where goods are cheap, sell where they are dear. Prices move as you trade and settle back over the days.',
        button: 'Back',
      };
    }
    if (mode === 'character') {
      // P10-08: the name and level are on the hero's card below.
      return { title: 'CHARACTER & GEAR', text: `${CL.world.clockLabel()}.`, button: 'Back' };
    }
    const existed = CL.save.existed;
    return {
      title: 'CROWNLESS',
      // A save that could not be opened (SC-33, or W-05b's old world) is explained here, where it can't
      // be missed, as well as in the passing message.
      text: CL.save.notice || 'Six kingdoms and the ruins of an empire.',
      button: existed ? 'Continue' : 'New game',
      secondary: existed ? (g.confirmNew ? 'Erase save and start over?' : 'New game') : null,
    };
  }

  function message(text) {
    const held = CL.game.held; // P17-01: said as a fight was settled, behind its result: kept until that is closed
    if (held && (!held.seen || CL.game.mode === 'result')) {
      if (!held.lines.includes(text)) held.lines.push(text);
      CL.diag.log('info', text);
      return;
    }
    CL.game.message = text;
    CL.game.messageUntil = performance.now() + MESSAGE_MS;
    $('#message').textContent = text;
    fitHud();
    CL.audio?.play('note', 0.7);
    CL.diag.log('info', text);
  }

  /** P17-01: from here on, what is said waits until the coming result has been read (js/party.js, js/parties.js). */
  const holdMessages = () => {
    CL.game.held = { lines: [], seen: false };
  };
  /** The result is closed: say the last two things held, after whatever this new screen says itself. */
  function sayHeld() {
    const held = CL.game.held;
    if (!held?.seen) return;
    CL.game.held = null;
    const words = held.lines.slice(-2).join(' ');
    if (!words) return;
    const since = CL.game.messageUntil;
    queueMicrotask(() => message(CL.game.messageUntil !== since ? `${CL.game.message} ${words}` : words));
  }

  /**
   * Phone layout: the HUD panel may only be as wide as the space the top-right buttons leave (its
   * text wraps rather than hiding under them), and announcements sit just below it, not over it.
   */
  function fitHud() {
    const stage = $('#stage')?.getBoundingClientRect();
    const left = $('#topLeft');
    const right = $('#topRight')?.getBoundingClientRect();
    if (!stage || !left || !right) return;
    const room = (right.width ? right.left : stage.right - stage.width * 0.02) - left.getBoundingClientRect().left - 8;
    left.style.maxWidth = `${Math.max(150, Math.floor(room))}px`;
    placeMessage();
    panelsStale = true;
  }

  /**
   * P17-26: the line for what is said. In a battle it keeps clear of the small map (just under it), of the
   * overview's division buttons (up between the top panels), and of an Orders panel that fills the middle of a
   * phone (at its left, under the hero's panel).
   */
  function placeMessage() {
    const m = $('#message');
    const g = CL.game;
    const stage = $('#stage').getBoundingClientRect();
    const box = (s) => {
      const r = $(s).getBoundingClientRect();
      return r.width ? { l: r.left - stage.left, r: r.right - stage.left, t: r.top - stage.top, b: r.bottom - stage.top } : null;
    };
    const hud = box('#topLeft');
    const at = (top, left = null, width = null) =>
      Object.assign(m.style, { top: `${Math.ceil(top)}px`, left: left == null ? '' : `${Math.round(left)}px`, maxWidth: width == null ? '' : `${Math.floor(width)}px` });
    m.classList.remove('beside');
    if (!hud) return at(6);
    if (g?.mode !== 'battle' || !g.battleMap) return at(hud.b + 6);
    const buttons = box('#topRight');
    if (g.overview && buttons && buttons.l - hud.r > 180) return at(hud.t, (hud.r + buttons.l) / 2, buttons.l - hud.r - 16);
    let top = hud.b + 6;
    if (!g.overview && CL.tactics?.active(g)) {
      const c = $('#game').getBoundingClientRect();
      const r = CL.tactics.minimapRect(g);
      top = Math.max(top, c.top - stage.top + ((r.y + r.h) * c.height) / CL.view.h + 6);
    }
    const orders = box('#ordersPanel');
    if (orders && orders.t < top + 40 && orders.l < stage.width * 0.6 && orders.l - hud.l > 118) {
      m.classList.add('beside');
      return at(hud.b + 6, hud.l, orders.l - hud.l - 8);
    }
    at(top);
  }

  /** P17-05: the map's HUD with its own words and width before the camera opens on them. */
  function readyMapHud() {
    CL.render.mapHud();
    fitHud();
  }

  // P17-03: the panels that lie over the map, for its camera (js/mapview.js).
  let panelsNow = null;
  let panelsStale = true;
  /**
   * The map's panels as it stands open and idle, measured from any screen (the camera is ready before the map
   * opens): { list: [{ x, y, w, h }], k }, in canvas px; k is canvas px per CSS px. The same object until one changes.
   */
  function mapPanels() {
    if (!panelsStale && panelsNow) return panelsNow;
    const stage = $('#stage');
    const dock = $('#campaignDock');
    const was = [stage.dataset.mode, dock.classList.contains('hidden')];
    stage.dataset.mode = 'map'; // for the measuring only: nothing is painted before it is put back
    dock.classList.remove('hidden');
    const c = $('#game').getBoundingClientRect();
    const k = CL.view.w / (c.width || CL.view.w);
    const list = ['#topLeft', '#topRight', '#campaignDock', '#mapZoom'].map((s) => $(s).getBoundingClientRect()).filter((b) => b.width && b.height)
      .map((b) => ({ x: Math.round((b.left - c.left) * k), y: Math.round((b.top - c.top) * k), w: Math.round(b.width * k), h: Math.round(b.height * k) }));
    stage.dataset.mode = was[0];
    dock.classList.toggle('hidden', was[1]);
    panelsStale = false;
    if (JSON.stringify(panelsNow) !== JSON.stringify({ list, k })) panelsNow = { list, k };
    return panelsNow;
  }

  /**
   * W-01: the player's text size. Every HTML size in style.css is written against --ui-scale, and
   * touch targets against --ui-grow (never below 1, so a tap area grows with the text but never
   * shrinks); the stage's data-text-size lets CSS shorten what would otherwise crowd. Applied at once,
   * mid-battle included (nothing pauses); open panels simply re-flow.
   */
  function applyTextScale(scale) {
    const root = document.documentElement.style;
    root.setProperty('--ui-scale', String(scale));
    root.setProperty('--ui-grow', String(Math.max(1, scale)));
    const stage = $('#stage');
    if (stage) stage.dataset.textSize = CL.settings?.get('textSize') || 'normal';
    arrange();
    requestAnimationFrame(fitHud); // the top-left panel and the message line move with the text
    placeTip(); // P17-02: the card has grown or shrunk
  }

  /** P17-22: the screens drawn another way when there is room, and whether `mode` is such a screen now. */
  const ARRANGED = ['hero', 'character', 'company', 'roster', 'settlement', 'trade', 'contracts'];
  const wideHero = (mode = CL.game.mode) => CL.wide.isWide() && (mode === 'character' || (mode === 'hero' && !CL.game.menuBattle));
  const wideCompany = (mode = CL.game.mode) => CL.wide.isWide() && (mode === 'roster' || (mode === 'company' && !CL.game.menuBattle));
  /** The town with its people and services beside the one that is open (the market and the board among them). */
  const widePlace = (mode = CL.game.mode) => CL.wide.isWide() && Boolean(CL.campaign?.world?.location) && ['settlement', 'trade', 'contracts'].includes(mode);
  /** Measure the stage again (a window or text of another size); an open screen follows. */
  function arrange() {
    if (CL.wide.measure(CL.settings?.textScale?.() ?? 1) && ARRANGED.includes(CL.game?.mode)) changeMode(CL.game.mode);
  }

  /** P17-15: the keys along the bottom of a fight, shown or not (Settings). */
  const keyStrip = (on) => {
    const stage = $('#stage');
    if (stage) stage.dataset.strip = on ? 'on' : 'off';
  };

  /** P16-08: the screens before a game: the main menu, and the creator and Load game opened from it. */
  const front = (g = CL.game) => ['title', 'create'].includes(g.mode) || (g.mode === 'saves' && g.savesReturn === 'title');

  /** P16-08: whose game Continue opens: the hero, the day and the place ('' with none). */
  function savedLine() {
    const c = CL.save.existed ? CL.campaign : null;
    if (!c?.character) return '';
    const place = CL.party.currentSettlement();
    return `${c.character.name} · Day ${CL.party.dayNumber(c.day)} · ${place ? place.name : 'On the road'}`;
  }

  /** P16-08: leave the campaign for the main menu: saved first, by the game's own rules; stays if it can't be. */
  function toMainMenu() {
    const g = CL.game;
    if (!canLeave() || !CL.save.write()) return false;
    closeSettings();
    CL.portable.resetTransient();
    Object.assign(g, { town: null, talk: null, placeMode: 'settlement', confirmNew: false });
    CL.save.notice = null; // it was about the save this session began with
    changeMode('title');
    return true;
  }
  /** Not in a battle, nor while a choice waits for its answer (leaving must not be a way out of it). */
  const STAY = ['battle', 'prepare', 'result', 'encounter', 'ransom', 'conquest', 'grant', 'ending'];
  const canLeave = () => Boolean(CL.campaign?.character) && !front() && !CL.game.menuBattle && !STAY.includes(CL.game.mode) && !CL.perf?.running();

  /** The way out of a practice battle; from the drill on the green, by saying you know it all (P17-08). */
  function leaveButton() {
    const enc = CL.game.mode === 'battle' ? CL.game.encounterDef : null;
    $('#leavePracticeBtn').classList.toggle('hidden', !(enc?.lesson || enc?.drill));
    $('#leavePracticeBtn').textContent = enc?.drill ? 'I know this' : 'Leave yard';
  }

  /** P17-23: the pages with a title, *Back* and something to read between: on a phone the first two share one slim line. */
  const SHEETS = ['hero', 'character', 'company', 'roster', 'trade', 'contracts', 'accounts', 'detachments', 'journal', 'realm', 'saves'];

  function changeMode(mode) {
    const g = CL.game;
    const previous = g.mode;
    // P17-29: someone from the opening meets you as you come out on the road, once.
    const who = mode === 'map' && ['result', 'settlement', 'town'].includes(previous) && CL.campaign?.character && !CL.campaign.world.location ? CL.story.meeting(CL.campaign) : null;
    if (who) {
      CL.story.met(CL.campaign, who);
      g.travel = null;
      return talkTo(who);
    }
    g.mode = mode;
    if (mode !== 'ending') $('#endingScreen')?.remove(); // P17-29
    if (mode !== 'title') g.confirmNew = false; // the question is asked anew each time
    $('#stage').dataset.mode = mode;
    $('#stage').dataset.sheet = SHEETS.includes(mode) ? '1' : ''; // P17-23
    CL.wide.fold(false);
    $('#stage').dataset.front = front() ? '1' : '';
    delete $('#stage').dataset.loading;
    leaveButton();
    $('#stage').dataset.art = mode === 'town' ? 'storybook' : ''; // P11-12b/c: the storybook town HUD (P11-12d: every screen)
    if (mode !== 'encounter') g.waitCut = null; // P10-01: the note belongs to the encounter it led to
    if (mode === 'create' && previous !== 'create') openCreator(); // P17-04
    $('#createMenuBtn').classList.toggle('hidden', mode !== 'create' || createStep !== 'quick');
    renderSteps(); // P17-03: at once, or the panel would grow after the map has opened
    panelsStale = true;
    requestAnimationFrame(fitHud); // the top-right buttons change with the mode
    if (!g.menuBattle) CL.audio?.onMode(mode);
    // A tip belongs to the screen it explains: a new screen closes it, then may bring its own.
    if (CL.tips?.showing()) hideTip();
    setTimeout(() => CL.tips?.check(), 400);
    if (mode === 'result' && (g.result?.win || !g.result?.training)) CL.audio?.play(g.result?.win ? 'win' : 'capture');
    $('#attackBtn .btnLabel').textContent = mode === 'town' ? 'TALK' : 'ATTACK';
    $('#attackBtn').dataset.does = mode === 'town' ? 'talk' : 'attack'; // P17-15
    CL.keys?.refresh();
    if (mode === 'town') {
      $('#attackBtn').setAttribute('aria-label', 'Talk');
    }
    CL.input?.releaseHeld?.(); // P11-09: nothing stays held across a change of screen (a battle's end among them)
    $('#ordersPanel').classList.add('hidden');
    $('#prepPanel').classList.toggle('hidden', mode !== 'prepare');
    if (mode === 'prepare') renderPrep();
    if (mode !== 'talk') g.resultNext = false; // P17-06
    if (mode === 'map' || mode === 'town' || mode === 'prepare' || mode === 'battle') {
      $('#overlay').classList.add('hidden');
      g.messageUntil = 0; // drop leftover battle/menu messages
      $('#message').textContent = '';
      if (mode === 'map' || mode === 'town') sayHeld();
      else if (g.held?.seen) g.held = null;
      return;
    }
    if (mode === 'ending') {
      $('#overlay').classList.add('hidden');
      return renderEnding();
    }
    $('#overlay').classList.remove('hidden');
    const modal = $('#overlay .modal');
    if (modal) modal.scrollTop = 0; // a new screen starts at its top (not where a long one was scrolled to)
    $('#prep').classList.toggle('hidden', mode !== 'settlement' && !widePlace(mode));
    settleTown(widePlace(mode)); // P17-22
    $('#result').classList.toggle('hidden', mode !== 'result');
    $('#create').classList.toggle('hidden', mode !== 'create');
    $('#sheet').classList.toggle('hidden', mode !== 'character' && mode !== 'roster' && !wideHero(mode) && !wideCompany(mode));
    $('#stage').dataset.wide = wideHero(mode) ? 'hero' : wideCompany(mode) ? 'company' : widePlace(mode) ? 'town' : mode === 'realm' ? 'realm' : ''; // P17-22; P17-28: the Realms the same at every size
    $('#wideBar').classList.toggle('hidden', !wideHero(mode) && !wideCompany(mode) && mode !== 'realm');
    $('#companyScreen').classList.toggle('hidden', mode !== 'company' || wideCompany(mode));
    $('#heroScreen').classList.toggle('hidden', mode !== 'hero' || wideHero(mode));
    $('#tradeScreen').classList.toggle('hidden', mode !== 'trade');
    $('#encounterOptions').classList.toggle('hidden', mode !== 'encounter');
    $('#contractsScreen').classList.toggle('hidden', mode !== 'contracts');
    $('#accountsScreen').classList.toggle('hidden', mode !== 'accounts');
    $('#detachScreen').classList.toggle('hidden', mode !== 'detachments');
    $('#journalScreen').classList.toggle('hidden', mode !== 'journal');
    $('#realmScreen').classList.toggle('hidden', mode !== 'realm');
    $('#savesScreen').classList.toggle('hidden', mode !== 'saves');
    $('#talkOptions').classList.toggle('hidden', mode !== 'talk');
    $('#talkPortrait')?.classList.toggle('hidden', mode !== 'talk');
    if (mode !== 'talk') $('#talkMoment')?.remove();
    $('#talkHero')?.classList.toggle('hidden', mode !== 'talk');
    $('#ransomOptions').classList.toggle('hidden', !['ransom', 'grant', 'conquest', 'siegeAlarm'].includes(mode)); // the decisions that interrupt the map
    $('#titleExtras').classList.toggle('hidden', mode !== 'title');
    $('#waitScreen').classList.toggle('hidden', mode !== 'wait');
    $('#overlayText').classList.toggle('hidden', ['saves', 'journal', 'realm', 'company', 'hero', 'roster'].includes(mode));
    const screen = screenFor(mode);
    if (mode === 'result') {
      if (g.held) g.held.seen = true;
      $('#result').innerHTML = g.result.html;
      if (g.result.slowOffer) $('#result').append(slowOfferBox(g.result.slowOffer));
    }
    $('#overlayTitle').textContent = screen.title;
    $('#overlaySub').textContent = screen.sub || '';
    $('#overlaySub').classList.toggle('hidden', !screen.sub);
    $('#overlayText').textContent = screen.text;
    const townMenu = mode === 'settlement';
    const actions = $('#overlayActions');
    const titleMenu = mode === 'title';
    actions.classList.toggle('hidden', townMenu || titleMenu || (!screen.button && !screen.secondary));
    if (widePlace(mode)) {
      actions.classList.add('hidden');
      $('#townBar').replaceChildren($('#overlayTitle'), $('#townStatus'), $('#secondaryBtn'), $('#primaryBtn'));
      $('.townVisit').append($('#overlayText'));
    } else if (townMenu) {
      $('#townHeroHeader').append($('#overlayTitle'), $('#secondaryBtn'));
      $('#townDescription').append($('#overlayText'));
      $('#townExit').append($('#primaryBtn'));
    } else {
      $('#overlaySub').before($('#overlayTitle'));
      $('#overlaySub').after($('#overlayText'));
      if (titleMenu) {
        // P16-08: one list, in the order it is read: Continue and whose game it is, New game, then the rest.
        $('#titleExtras').prepend($('#primaryBtn'), $('#titleSave'), $('#secondaryBtn'));
        $('#titleSave').textContent = savedLine();
        $('#titleSave').classList.toggle('hidden', !savedLine());
      } else actions.append($('#primaryBtn'), $('#secondaryBtn'), $('#createMenuBtn'));
    }
    $('#primaryBtn').classList.toggle('hidden', !screen.button);
    if (screen.button) $('#primaryBtn').textContent = screen.button;
    $('#secondaryBtn').classList.toggle('hidden', !screen.secondary);
    if (screen.secondary) $('#secondaryBtn').textContent = screen.secondary;
    if (mode === 'settlement' || widePlace(mode)) {
      if (previous === 'map' || previous === 'town' || previous === 'title' || previous === 'create' || previous === 'result') {
        CL.game.townPage = 'home';
        CL.game.townParent = 'more';
      }
      refreshRoster();
      renderTownPage();
    }
    if (wideHero(mode)) renderSheet();
    else if (wideCompany(mode)) renderTroops();
    else if (mode === 'company' || mode === 'hero') renderOverview(mode);
    if (mode === 'roster' && !wideCompany(mode)) renderTroops();
    if (mode === 'create') renderCreator();
    if (mode === 'character' && !wideHero(mode)) renderSheet();
    if (mode === 'trade') renderTrade();
    if (mode === 'encounter') renderEncounter();
    if (mode === 'contracts') renderContracts();
    if (mode === 'accounts') renderAccounts();
    if (mode === 'detachments') renderDetachments();
    if (mode === 'saves') renderSaves();
    if (mode === 'talk') renderTalk();
    if (mode === 'journal') renderJournal();
    if (mode === 'wait') renderWait();
    if (mode === 'realm') renderRealm();
    if (mode === 'ransom') renderRansom();
    if (mode === 'grant') renderGrant();
    if (mode === 'conquest') renderConquest();
    if (mode === 'siegeAlarm') renderSiegeAlarm();
  }

  /**
   * P9-B1: after a battle that ran slowly, the offer of a smaller battle size (never forced).
   * @param {{ fps: number, size: number }} o
   */
  function slowOfferBox(o) {
    const box = Object.assign(document.createElement('p'), { id: 'slowOffer', className: 'slowOffer' });
    box.append(`This battle ran at ${o.fps} frames a second on this device. A battle size of ${o.size} at once would run smoother (Settings → Battle size). `);
    const b = Object.assign(document.createElement('button'), { type: 'button', id: 'slowOfferUse', textContent: `Use ${o.size}` });
    b.onclick = () => {
      CL.settings.set('battleSize', o.size);
      box.textContent = `Battle size set to ${o.size} at once. You can change it in Settings.`;
    };
    box.append(b);
    return box;
  }

  /** A decision's button: a bold label and a short note. */
  function decision(id, label, note, onClick) {
    const b = Object.assign(document.createElement('button'), { type: 'button', id });
    b.append(Object.assign(document.createElement('b'), { textContent: label }), Object.assign(document.createElement('small'), { textContent: note }));
    b.onclick = onClick;
    return b;
  }

  // ---- P10-01: the Wait screen, the fade while time passes, and the map's speed ----

  const WAIT_MAX_DAYS = 30;

  function openWait() {
    const g = CL.game;
    if (g.mode !== 'map' || g.waitPlan) return;
    g.travel = null;
    g.waitPick = { days: g.waitPick.days, hours: g.waitPick.hours }; // P17-12: what the last wait was for is done with
    changeMode('wait');
  }

  /** The chosen days and hours, kept within 1 hour to 30 days. */
  function setWaitPick(days, hours, goal = null) {
    let total = Math.round(days) * 24 + Math.round(hours);
    total = Math.max(1, Math.min(WAIT_MAX_DAYS * 24, total));
    CL.game.waitPick = { days: Math.floor(total / 24), hours: total % 24, goal };
    renderWait();
  }

  function renderWait() {
    const p = CL.game.waitPick;
    $('#waitDays').textContent = String(p.days);
    $('#waitHours').textContent = String(p.hours);
    $('#waitDaysDown').disabled = p.days === 0 || p.days * 24 + p.hours <= 24;
    $('#waitDaysUp').disabled = p.days >= WAIT_MAX_DAYS;
    $('#waitHoursDown').disabled = p.days === 0 && p.hours <= 1;
    $('#waitHoursUp').disabled = p.days >= WAIT_MAX_DAYS;
    const hours = p.days * 24 + p.hours;
    // P17-12: what one could wait for here, and what the wait will eat and cost.
    $('#waitFor').replaceChildren(
      ...CL.world.waitGoals().map((g) => {
        const on = p.goal?.kind === g.kind;
        const b = Object.assign(document.createElement('button'), { type: 'button', className: on ? 'active' : '', textContent: `${g.text}: ${CL.world.span(g.hours)}` });
        b.dataset.goal = g.kind;
        b.setAttribute('aria-pressed', String(on));
        b.onclick = () => setWaitPick(0, g.hours, g);
        return b;
      }),
    );
    const bill = waitBill(hours);
    $('#waitBill').replaceChildren(...bill.lines.map((l) => Object.assign(document.createElement('p'), { className: l.bad ? 'waitWarn' : '', textContent: l.text })));
    $('#primaryBtn').textContent = bill.anyway ? 'Wait anyway' : `Wait ${CL.world.span(hours)}`;
  }

  /**
   * P17-12: the wait's food and wages in words. `bad`: something runs short. `anyway`: it is short already,
   * so the wait will not stop for it (js/world.js beginWait): the button says so.
   */
  function waitBill(hours) {
    const c = CL.campaign;
    const o = CL.upkeep.outlook(c, hours);
    if (o.fed) return { lines: [{ text: 'The village feeds your company for now.' }], anyway: false };
    const lines = [];
    let anyway = false;
    const payIn = o.shortDay == null ? Number.POSITIVE_INFINITY : (o.shortDay - c.day) * 24;
    const payNow = payIn <= CL.world.WAIT_STEP + 1e-6;
    // Of two stops, only the one that comes first is told: the wait does not get to the other.
    if (o.lowIn < 1e-4) {
      anyway = true;
      lines.push({ bad: true, text: o.food <= 0 ? 'Food: none is left. Your company goes hungry, and morale falls.' : o.outIn < hours ? `Food: it runs out in ${CL.world.span(o.outIn)}. Then your company goes hungry, and morale falls.` : 'Food: a day’s worth or less is left. Buy some soon.' });
    } else if (o.lowIn >= hours) lines.push({ text: `Food: your company eats ${CL.count(Math.ceil(o.eats), 'ration')} of ${Math.floor(o.food)}.` });
    else if (payNow || o.lowIn <= payIn) lines.push({ bad: true, text: `Food: only a day’s worth is left after ${CL.world.span(o.lowIn)}. The wait stops there.` });
    if (o.shortDay == null) {
      if (o.paydays) lines.push({ text: `Wages: ${CL.count(o.due, 'crown')} of your ${o.have}.` });
    } else if (anyway || payNow || payIn < o.lowIn) {
      anyway ||= payNow;
      lines.push({ bad: true, text: `Wages: ${CL.count(o.wage, 'crown')} due on day ${CL.party.dayNumber(o.shortDay)}, and you will be short. ${payNow ? 'Unpaid soldiers lose heart.' : 'The wait stops before then.'}` });
    }
    return { lines, anyway };
  }

  function confirmWait() {
    const p = CL.game.waitPick;
    changeMode('map');
    CL.world.beginWait(p.days * 24 + p.hours, { careful: true, goal: p.goal });
  }

  /**
   * P12-06: the exact time on request. On the map or in a town, a tap (or click) on the HUD panel,
   * or Enter or Space on its clock, says "Day 14, 13:00" on the message line for a few seconds.
   */
  function bindClock() {
    const tell = () => {
      if (!CL.campaign || !['map', 'town'].includes(CL.game.mode)) return;
      message(`It is ${CL.world.clockLabel(CL.campaign.day, { exact: true })}.`);
    };
    $('#topLeft').addEventListener('click', tell);
    $('#hudClock').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      tell();
    });
  }

  function bindWait() {
    const pick = (dd, dh) => () => {
      const p = CL.game.waitPick;
      setWaitPick(p.days + dd, p.hours + dh);
    };
    $('#waitDaysDown').onclick = pick(-1, 0);
    $('#waitDaysUp').onclick = pick(1, 0);
    $('#waitHoursDown').onclick = pick(0, -1);
    $('#waitHoursUp').onclick = pick(0, 1);
    for (const b of document.querySelectorAll('#waitScreen [data-wait]')) b.onclick = () => setWaitPick(0, Number(b.dataset.wait));
    $('#speedBtn').onclick = toggleSpeed;
    refreshSpeed();
  }

  /** The screen darkens while a wait passes (0 clear, 1 dark), with the clock in the middle. */
  function setFade(opacity, text = '') {
    const f = $('#fade');
    if (!f) return;
    f.classList.toggle('hidden', !(opacity > 0));
    f.style.opacity = String(opacity);
    $('#fadeText').textContent = opacity >= 1 ? text : '';
  }

  // P12-05: the three map speeds in words and marks: one, two or three chevrons (not colour alone).
  const SPEED_WORDS = {
    relaxed: { name: 'Relaxed', mark: '▶', pace: 'an hour in four seconds' },
    normal: { name: 'Normal', mark: '▶▶', pace: 'an hour a second' },
    fast: { name: 'Fast', mark: '▶▶▶', pace: 'four hours a second' },
  };
  /** The speed after `speed` in the button's cycle (Relaxed → Normal → Fast → Relaxed). */
  function nextSpeed(speed) {
    const order = CL.settings.MAP_SPEED_ORDER;
    return order[(order.indexOf(speed) + 1) % order.length];
  }
  /** Relaxed's pace in words: its own while the rate is the default, else in hours a second (Debug tuning). */
  function speedPace(speed) {
    if (speed !== 'relaxed' || CL.tuning?.isDefault('map.relaxedRate') !== false) return SPEED_WORDS[speed].pace;
    return `${CL.count(CL.world.rate(), 'hour')} a second`;
  }

  /** The speed button shows the map's speed: ▶ Relaxed, ▶▶ Normal, ▶▶▶ Fast (P12-05). */
  function refreshSpeed() {
    const speed = CL.settings.get('mapSpeed');
    const w = SPEED_WORDS[speed] || SPEED_WORDS.relaxed;
    const b = $('#speedBtn');
    if (!b) return;
    b.textContent = w.mark;
    b.dataset.speed = speed;
    b.classList.toggle('fast', speed === 'fast');
    b.setAttribute('aria-label', `Map speed: ${w.name}`);
    b.title = CL.tips.say(`Map speed: ${w.name}, ${speedPace(speed)} (tap for ${SPEED_WORDS[nextSpeed(speed)].name})`);
    if ($('#setMapSpeed')) $('#setMapSpeed').value = speed;
  }

  function toggleSpeed() {
    const speed = nextSpeed(CL.settings.get('mapSpeed'));
    CL.settings.set('mapSpeed', speed);
    refreshSpeed();
    message(`Map speed: ${SPEED_WORDS[speed].name}, ${speedPace(speed)}.`);
  }

  // ---- A grant of land (P8-05): Accept or Decline ----

  function openGrant() {
    if (CL.game.mode !== 'map' || !CL.fiefs.grantDue(CL.campaign)) return;
    changeMode('grant');
  }

  function renderGrant() {
    const c = CL.campaign;
    const g = CL.fiefs.grantDue(c);
    if (!g) return changeMode('map');
    const done = (choice) => () => {
      const r = CL.fiefs.answer(c, choice);
      CL.save.write();
      changeMode('map');
      if (r?.text) message(r.text);
    };
    $('#ransomOptions').replaceChildren(
      decision('grant_accept', 'Accept', 'The holding is yours: its tax, its costs, a day there counts as service', done('accept')),
      decision('grant_decline', 'Decline', 'The crown grants it to someone else', done('decline')),
    );
  }

  // ---- The conqueror's choice (P8-05, D-P8f): ask, suggest, hand over or keep ----

  function openConquest(sid) {
    CL.game.conquest = sid;
    changeMode('conquest');
  }

  function renderConquest() {
    const c = CL.campaign;
    const sid = CL.game.conquest;
    if (!sid) return changeMode('map');
    const f = CL.realm.sovereignOf(sid, c);
    // The lord you'd name: the one who thinks best of you, else the realm's first landless lord.
    const g = { sid, helper: null, declined: [], offeredTo: null };
    const pick = CL.fiefs.candidates(c, g).find((id) => id !== 'player');
    const choose = (choice, who = null) => () => {
      const r = CL.fiefs.conquered(c, sid, 'player', choice, who);
      CL.game.conquest = null;
      CL.save.write();
      changeMode('map');
      const words = { ask: 'You ask the crown for it.', suggest: `You name ${who ? CL.realm.titled(who, c) : 'a lord'} for it.`, hand: 'You hand it to the crown outright.', keep: r?.accepted ? 'You keep it, and the crown lets it stand.' : 'You keep it, and the crown casts you out for it.' };
      message(words[choice]);
    };
    const name = CL.realm.titled(CL.realm.rulerOf(f, c), c);
    $('#ransomOptions').replaceChildren(
      decision('conquest_ask', 'Ask the liege for it', `${name} decides; you did most in its taking (the default)`, choose('ask')),
      ...(pick ? [decision('conquest_suggest', `Suggest ${CL.realm.titled(pick, c)}`, 'If granted, they will remember it', choose('suggest', pick))] : []),
      decision('conquest_hand', 'Hand it to the crown', 'More influence with the ruler', choose('hand')),
      decision('conquest_keep', 'Keep it unasked', 'The ruler may accept it, or cast you out', choose('keep')),
    );
  }

  // ---- A ransom offer (P8-01): Accept, Hold or Release; it interrupts the map ----

  function openRansom() {
    if (CL.game.mode !== 'map' || !CL.lords.offerDue(CL.campaign)) return;
    changeMode('ransom');
  }

  function renderRansom() {
    const c = CL.campaign;
    const x = CL.lords.offerDue(c);
    const box = $('#ransomOptions');
    if (!x) {
      box.replaceChildren();
      return changeMode('map');
    }
    const choice = (id, label, note) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', id: `ransom_${id}` });
      b.append(Object.assign(document.createElement('b'), { textContent: label }), Object.assign(document.createElement('small'), { textContent: note }));
      b.onclick = () => {
        const r = CL.lords.answer(c, x.lord, id);
        CL.save.write();
        changeMode('map');
        if (r?.text) message(r.text); // after the map is back, so it stays on screen
        if (CL.lords.offerDue(c)) openRansom(); // another waiting
      };
      return b;
    };
    box.replaceChildren(
      choice('accept', `Accept · ${CL.count(CL.lords.ransomOf(x), 'crown')}`, 'They go home, and you are paid'),
      choice('hold', 'Hold', 'Keep them for now: another offer in a few days, and they may escape'),
      choice('release', 'Release', `Let them go for nothing: renown, and their goodwill`),
    );
  }

  // ---- Talking to people in town (GDD §8: interaction opens dialogue menus) ----

  function renderTalk() {
    const c = CL.campaign;
    const P = CL.party;
    const U = CL.upkeep;
    const n = CL.game.talk.npc;
    const opts = [];
    /** Back to the place; what the story just said is said again there (a new screen clears the line). */
    const leaveTalk = (since) => {
      const said = CL.game.messageUntil !== since ? CL.game.message : '';
      CL.town.backToPlace();
      if (said && CL.game.mode !== 'result') message(said);
      if (CL.firstDay.delivered(c) && !CL.story.state(c).guide.done.includes('list')) openFirstDay(); // P17-09: once, the letter delivered
    };
    const opt = (label, onClick, disabled = false, note = '', troop = null) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', disabled });
      if (troop) b.append(troopImg(troop, null, 'troopFig btn')); // P10-G5
      b.append(Object.assign(document.createElement('b'), { textContent: label }));
      if (note) b.append(Object.assign(document.createElement('small'), { textContent: note }));
      b.onclick = onClick;
      opts.push(b);
    };
    const redo = () => {
      CL.save.write();
      changeMode('talk');
    };
    // The conversation's own choices come first (data/dialogue.js via the story interpreter).
    const conv = CL.game.talk.conv;
    for (const o of conv?.options || []) {
      opt(o.text, () => {
        const since = CL.game.messageUntil;
        const next = CL.story.choose(conv, o.index);
        CL.save.write();
        if (next) {
          CL.game.talk = { ...CL.game.talk, conv: next, line: next.text };
          changeMode('talk');
        } else if (!['ending', 'battle'].includes(CL.game.mode)) leaveTalk(since); // an ending panel stays up
      }, false, o.note);
    }
    // P17-04: the giver too can be told you will not play the rescue, or not be taught.
    if (conv?.dialogue === 'opening_giver' && CL.story.openingOn(c)) opt('I have my own road.', () => openOpening(), false, CL.story.firstSteps(c) ? 'Leave the guide, or skip the opening' : 'Skip the opening');
    const replyCount = opts.length;
    const services = !conv || conv.services;
    if (!services) {
      // a story moment: no shop menu here
    } else if (n.action === 'training') {
      const T = CL.training;
      const m = T.table()[n.id];
      const p = T.entry(c, m);
      const why = T.qualification(c, m);
      if (T.done(c, m)) opt(`Completed: ${m.title}`, () => {}, true);
      else if (p.step === 0) opt(`Ask about ${m.title.toLowerCase()}`, () => T.hear(c, m) && redo());
      else if (p.step === 1) {
        opt(`Pay the lesson fee · ${CL.count(m.fee, 'crown')}`, () => T.pay(c, m) && redo(), Boolean(why || c.gold < m.fee), why);
      } else {
        const step = m.steps[p.step];
        const blocked = p.retryAt > c.day ? 'Rest a day before retrying.' : why || T.readiness(c, step, true);
        if (T.errands.includes(step.kind)) opt(T.objective(step), () => {}, true);
        else opt(T.objective(step), () => T.lesson(c, m), Boolean(blocked), blocked);
      }
      if (p.step && !T.done(c, m)) opt('Abandon lesson', () => T.abandon(c, m) && redo(), false, 'The fee stays with the master.');
      opt(`Retrain · ${CL.count(CL.content.table('practice').retrain, 'crown')}`, () => {
        const points = T.retrain(c, m);
        if (points) {
          redo();
          message(`Returned ${points.attributes} attribute and ${points.skills} skill points.`);
        }
      }, !T.canRetrain(c, m), 'Recover the points you spent. Training and other grants stay.');
    } else if (n.action === 'practice') {
      const T = CL.training;
      const rules = CL.content.table('practice');
      opt('Learn to fight, step by step', () => CL.drill.practise(c), false, 'The drill: walk, strike, guard, and give an order.'); // P17-11
      for (const id of rules.sparring) {
        const style = CL.content.table('fighting_styles')[id];
        opt(`Spar with a ${style.name.toLowerCase()}`, () => T.practice(c, 'bout', id), false, style.words);
      }
      for (const kind of ['range', 'course']) {
        const why = T.readiness(c, { kind });
        opt(rules.names[kind], () => T.practice(c, kind), Boolean(why), why);
      }
    } else if (n.action === 'volunteer') {
      // P17-05: one of the men the giver's purse pays for, met on the green.
      const v = CL.story.volunteers(c, c.world.location);
      if (v?.left) {
        const t = CL.content.troop(v.troop);
        const payer = CL.story.person('giver', c)?.short;
        const arm = CL.content.table('weapon_families')[t.weapon]?.name || CL.content.table('items')[t.weapon]?.name; // P17-06: his weapon
        opt(`Enlist ${n.name}`, () => {
          const since = CL.game.messageUntil;
          if (!CL.story.enlist(c, n)) return;
          CL.save.write();
          if (CL.game.messageUntil === since) message(v.fee ? `${n.name} joins you.` : `${n.name} joins you. ${payer} pays the fee. Your company: ${c.roster.length}.`);
          leaveTalk(since);
        }, P.headcount(c) >= P.partyCap(c) || c.gold < v.fee, `${t.name}${arm ? ` with ${/^[aeiou]/i.test(arm) ? 'an' : 'a'} ${arm.toLowerCase()}` : ''} · ${v.fee ? `${CL.count(v.fee, 'crown')}` : `${payer} pays the fee`} · you pay ${CL.count(t.wage, 'crown')} a week`, v.troop);
      }
    } else if (n.action === 'trade') {
      opt('See my wares', () => changeMode('trade'), false, `${CL.count(c.gold, 'crown')} · cargo ${CL.trade.cargoWeight(c)}/${CL.trade.capacity(c)}`);
    } else if (n.action === 'recruit') {
      const offers = P.recruitsHere();
      const stop = CL.troopTree.hireStop(c, c.world.location, offers); // P17-13
      if (offers.length) opt((stop ? `${stop.title}. ` : '') + P.offerWords(c, c.world.location) + P.waitCost(c, c.world.location), () => {}, true, stop?.text || CL.troopTree.gapHint(c, offers) || 'Men come forward again with time: faster in rich places, slower in war.'); // P12-17
      for (const id of offers) {
        const t = CL.content.troop(id);
        const h = CL.troopTree.hireCard(id);
        opt(`Hire a ${t.name} · ${CL.count(P.recruitPrice(id), 'crown')}`, () => P.recruit(id) && redo(), !P.canRecruit(c, id), `${h.role} · wage ${h.wage}. ${h.line} ${h.becomes}`, id);
        // P9-B3: five at once, for a company that has room for many.
        if (P.partyCap(c) - P.headcount(c) >= HIRE_MANY) opt(`Hire ${HIRE_MANY} ${plural(t.name, HIRE_MANY)} · ${HIRE_MANY * P.recruitPrice(id)} crowns`, () => P.recruitMany(id, HIRE_MANY) && redo(), P.canHireMany(c, id, HIRE_MANY) < HIRE_MANY, `wages ${HIRE_MANY * t.wage}/week`);
      }
      opt('Review my troops', () => openSheet(), false, `${CL.party.headcount(c)}/${P.partyCap()} in the company${CL.detachments.away(c) ? ` (${CL.detachments.away(c)} away)` : ''}`);
    } else if (n.action === 'tavern') {
      const price = U.rationPrice(c);
      for (const [days, label] of [
        [3, "3 days' food"],
        [7, "a week's food"],
      ]) {
        const rations = U.dailyRations(c) * days;
        opt(`Buy ${label} · ${CL.count(rations * price, 'crown')}`, () => U.buyFood(c, rations) && redo(), c.gold < rations * price);
      }
      opt('Rest a day by the fire', () => {
        P.rest();
        redo();
      }, false, `${P.woundedSoldiers().length} wounded · food ${U.foodDays(c).toFixed(1)} days`);
      const k = c.contract;
      const pay = k?.status === 'done' && k.giver === c.world.location;
      opt(pay ? 'Notice board — collect pay!' : 'Read the notice board', () => changeMode('contracts'), false, CL.contracts.boardWords(c, c.world.location)); // P12-19: what is posted
      opt('Detachments', () => {
        CL.game.returnMode = 'place';
        changeMode('detachments');
      }, false, CL.detachments.active(c).length ? `${CL.detachments.active(c).length} out` : 'Send part of the company out under a captain');
      opt('Accounts and followers', () => changeMode('accounts'), false, 'Your money and your followers: quartermaster, merchant, surgeon, blacksmith, scout');
      opt('Save & export', () => openSaves());
    }
    if (replyCount && opts.length > replyCount) {
      opts.splice(replyCount, 0, el('h2', { className: 'talkServicesTitle', textContent: 'Services' }));
    }
    // P17-01: no second way to say the same: an answer that only ends the talk is the goodbye.
    const wayOut = conv?.options?.some((o) => !o.next && !o.do);
    if (conv?.dialogue !== CL.drill.DIALOGUE && !wayOut) opt('Goodbye', () => leaveTalk(CL.game.messageUntil));
    $('#talkOptions').replaceChildren(...opts);
    talkPortrait(conv?.who ? { id: conv.who, name: conv.speaker, ...(conv.who === 'q0_robber' ? { role: 'townsman' } : {}) } : n); // P17-17: another speaks
    talkMoment(conv);
  }

  /** P17-06: a story moment painted above its words (js/art/moment.js), while its conversation is open. */
  let momentAt = 0;
  function talkMoment(conv) {
    let cv = $('#talkMoment');
    const kind = conv?.moment;
    if (!kind || !CL.gfx.moment) return void cv?.remove();
    if (!cv) {
      cv = el('canvas', { id: 'talkMoment', width: 1, height: 1 });
      cv.setAttribute('role', 'img');
    }
    $('#overlayText').before(cv); // a new screen puts the words back at the top
    cv.setAttribute('aria-label', CL.story.format(CL.gfx.moment.WORDS[kind], CL.campaign));
    cv.dataset.moment = kind;
    const began = performance.now();
    const mine = ++momentAt;
    const still = CL.settings.get('reducedEffects');
    const { W: w, H: h } = CL.gfx.moment;
    const k = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1))) * 1.5;
    [cv.width, cv.height] = [Math.round(w * k), Math.round(h * k)];
    const x = cv.getContext('2d');
    const draw = () => {
      if (mine !== momentAt || !cv.isConnected || CL.game.mode !== 'talk') return;
      const t = still ? 9 : (performance.now() - began) / 1000;
      x.setTransform(k, 0, 0, k, 0, 0);
      CL.gfx.moment.draw(x, kind, t, CL.campaign);
      if (!still) requestAnimationFrame(draw);
    };
    draw();
  }

  // ---- The hero's portrait (P14-07): painted by Settings → Art, the bust while its records load ----

  const portraitScale = () => Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
  /** The hero's look for a portrait: their look in their best loadout, on their cloak's colour. */
  function heroPortraitLook(c) {
    const ch = c.character;
    return { ...CL.gfx.ui.heroLook(ch, c.equipment, { which: CL.gear.bestLoadout(c), campaign: c }), realm: { color: CL.character.lookOf(ch).cloak, dark: '#3a2a22', trim: '#d8b25a', device: 'coin' } };
  }
  /**
   * Draw a portrait into canvas `cv` (w×h CSS px at scale k) with `paint(ctx, again)`; when its painted
   * records are still loading, `again` redraws it once they are in, if it is still on screen.
   * `data-portrait` says what it shows: 'painted', 'loading', 'error' or 'bust' (a test hook).
   */
  function livePortrait(cv, w, h, k, paint) {
    const draw = () => {
      [cv.width, cv.height] = [Math.round(w * k), Math.round(h * k)];
      const x = cv.getContext('2d');
      x.setTransform(k, 0, 0, k, 0, 0);
      x.clearRect(0, 0, w, h);
      cv.dataset.portrait = paint(x, () => {
        if (cv.isConnected) draw();
      });
      if (cv.dataset.portrait === 'loading') setTimeout(() => cv.isConnected && cv.dataset.portrait === 'loading' && draw(), CL.gfx.portrait.SLOW + 20); // P16-09: the bust after all
    };
    draw();
    return cv;
  }
  /** The hero's portrait as a canvas (size CSS px square; the stylesheet sizes it on screen). */
  function heroPortraitCanvas(c, size, opts = {}) {
    const L = heroPortraitLook(c);
    const cv = livePortrait(document.createElement('canvas'), size, size, portraitScale(), (x, again) => CL.gfx.ui.heroPortrait(x, 0, 0, size, L, { ...opts, onSettle: again }));
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', `Portrait of ${c.character.name}`);
    return cv;
  }

  // ---- Everyone else's portrait (P14-10): painted by Settings → Art, the bust first ----

  /** Paintings waiting their turn: a few each frame, so a long list stays smooth. */
  const faceQueue = [];
  let pumping = false;
  function pumpFaces() {
    const end = performance.now() + 8;
    while (faceQueue.length && performance.now() < end && !CL.loading.active()) faceQueue.shift()(); // P16-09: the loading screen paints first, in its own order
    pumping = faceQueue.length > 0;
    if (pumping) requestAnimationFrame(pumpFaces);
  }
  function queueFace(fn) {
    faceQueue.push(fn);
    if (pumping) return;
    pumping = true;
    requestAnimationFrame(pumpFaces);
  }
  /** A list's rows ask for their painted face only when they come into view (the visible rows first). */
  const faceSight =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (seen) => {
            for (const e of seen) {
              if (!e.isIntersecting) continue;
              faceSight.unobserve(e.target);
              const paint = e.target._paintFace;
              if (paint) queueFace(() => e.target.isConnected && paint());
            }
          },
          { rootMargin: '160px' },
        )
      : null;
  /**
   * Put a portrait of look `L` into `img` (size CSS px): the painted face when Settings → Art says Painted,
   * after an empty frame if it is not ready (P16-09), else the bust (CL.gfx.ui.portraitFor). `lazy` (lists)
   * waits until the row is seen. `data-portrait` says what it shows: 'painted', 'waiting', 'loading',
   * 'error' or 'bust' (a test hook).
   */
  const faceTickets = new WeakMap();
  function faceImg(img, L, size, { lazy = false, ...opts } = {}) {
    const ticket = {};
    faceTickets.set(img, ticket);
    const current = () => faceTickets.get(img) === ticket;
    const put = (r) => {
      if (img.getAttribute('src') !== r.src) img.src = r.src;
      img.dataset.portrait = r.state;
    };
    const again = () => {
      if (img.isConnected && current()) queueFace(() => img.isConnected && current() && paint());
    };
    const paint = () => {
      put(CL.gfx.ui.portraitFor(L, size, { ...opts, onSettle: again }));
      if (img.dataset.portrait === 'loading') setTimeout(() => img.dataset.portrait === 'loading' && again(), CL.gfx.portrait.SLOW + 20); // P16-09: the bust after all
    };
    if (!lazy || !faceSight) {
      paint();
      return img;
    }
    put(CL.gfx.ui.portraitFor(L, size, { ...opts, paint: false })); // P16-09: the face if it is ready, else an empty frame until the row is seen
    if (img.dataset.portrait === 'painted') return img;
    if (CL.gfx.art.style().figures === 'painted') {
      img._paintFace = () => current() && paint();
      faceSight.observe(img);
    }
    return img;
  }

  // ---- P16-09: the faces the menus will show, for js/loading.js: the same looks, sizes and options as they use ----

  const FACE = {
    hero: [[80, {}], [96, { headwear: 'bare', context: 'list' }], [96, { headwear: 'bare', context: 'dialogue' }], [84, {}]], // the sheet, Company, a talk, the Journal
    companion: [64, {}],
    soldier: [64, { role: 'guard', context: 'list' }],
    contact: [48, { headwear: 'bare', context: 'list' }],
    speaker: [72, { headwear: 'worn', context: 'dialogue' }],
    lord: [64, { headwear: 'bare', context: 'list' }],
  };
  const FIRST_SOLDIERS = 6; // what the list shows first (three rows on a phone): the rest wait for the lords' turn
  /** Which faces to make ready, in groups, the most wanted first (`need`: the loading screen waits for these). */
  function facesNeeded(c) {
    const face = (L, [size, opts], more) => ({ L, size, opts: { role: 'local', headwear: 'worn', context: 'menu', ...opts, ...more } });
    const hero = heroPortraitLook(c);
    const own = FACE.hero.map((f) => ({ ...face(hero, f, { role: 'hero' }), canvas: true }));
    for (const id of [c.companion?.id, ...(c.retinue || []).map((r) => r.id)]) if (CL.content.table('companions')[id]) own.push(face(CL.gfx.fig.companionLook(id, companySide()), FACE.companion));
    const soldiers = c.roster.filter((s) => s.portrait).map((s) => face(CL.gfx.ui.soldierLook(s, companySide()), FACE.soldier));
    const here = [];
    const talks = [];
    for (const n of c.world.location ? CL.town.peopleOf(c.world.location) : []) {
      if (n.action === 'leave' || !CL.story.test(n.visible)) continue;
      const { look, role } = talkAppearance(n);
      if (!look) continue;
      here.push(face(look, FACE.contact, { role }));
      talks.push(face(look, FACE.speaker, { role }));
    }
    // P17-31: the lords whose land you stand on, whom you can meet; the others when the Realm screen shows them.
    const realm = c.world.location && CL.realm.owner(c.world.location, c);
    const lords = Object.keys(c.people || {}).filter((pid) => realm && c.people[pid].realm === realm).map((pid) => face(CL.gfx.ui.lordLook(c, pid), FACE.lord));
    return [
      { id: 'hero', need: true, faces: own },
      { id: 'town', need: true, faces: here }, // on the town's own screen, the first you see
      { id: 'company', need: true, faces: [...soldiers.slice(0, FIRST_SOLDIERS), ...talks] },
      { id: 'others', faces: [...soldiers.slice(FIRST_SOLDIERS), ...lords] },
    ];
  }
  /** What those faces depend on: plan them again when it changes. */
  const facesSig = (c) => JSON.stringify([c.world.location, c.roster.length, c.roster.at(-1)?.id, c.companion?.id, (c.retinue || []).length, companySide(), c.equipment, c.character, window.devicePixelRatio]);

  function talkAppearance(n) {
    const dialogue = n.dialogue || n.id;
    const tree = CL.content.table('dialogue')[dialogue];
    const cast = !n.role && !n.companion && tree ? CL.story.lookOf(tree) : {};
    const street = !n.role && ['elder', 'recruiter', 'innkeeper', 'merchant'].includes(tree?.cast) && ['townsman', 'townswoman'].includes(cast.role) ? tree.cast : null;
    const location = CL.campaign?.world?.location;
    const person = location && dialogue ? CL.town.peopleOf(location).find((entry) => entry.id === n.id || entry.dialogue === dialogue) : null;
    const who = {
      ...cast, ...person, ...n, id: person?.id || n.id,
      role: n.role || person?.role || street || cast.role,
      companion: n.companion || person?.companion || cast.companion,
      gender: n.gender || person?.gender || cast.gender,
    };
    const look = CL.gfx.ui.speakerLook(who, CL.campaign) ||
      (location === 'stonebridge' || inspectCharacters ? CL.gfx.ui.speakerLook({ ...who, role: 'townsman' }, CL.campaign) : null);
    return { look, role: CL.gfx.ui.speakerRole(who) };
  }

  /** P10-G5: who you are talking to, as a portrait beside their name. */
  function talkPortrait(n) {
    let img = $('#talkPortrait');
    if (!img) {
      img = Object.assign(document.createElement('img'), { id: 'talkPortrait', className: 'portrait', alt: '' });
      $('#overlayTitle').before(img);
    }
    const { look: L, role } = talkAppearance(n);
    img.classList.toggle('hidden', !L);
    if (L) {
      faceImg(img, L, FACE.speaker[0], { role, ...FACE.speaker[1] });
      if (inspectCharacters) {
        $('#talkOptions').prepend(el('button', { type: 'button', textContent: 'Inspect appearance', onclick: () => openAppearanceInspector(n.name, L, role) }));
      }
    }
    // The hero across from the speaker keeps the existing bare-headed framing.
    $('#talkHero')?.remove();
    if (CL.campaign?.character) {
      const hero = heroPortraitCanvas(CL.campaign, 96, { headwear: 'bare', context: 'dialogue' });
      Object.assign(hero, { id: 'talkHero', className: 'portrait' });
      $('#overlayTitle').before(hero);
    }
  }

  // ---- Save & export (GDD §13) ----

  function ago(ms) {
    const s = Math.round((Date.now() - ms) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    return `${Math.round(s / 3600)} h ago`;
  }

  function renderSaves(result) {
    const S = CL.save;
    const inGame = S.existed && Boolean(CL.campaign.character);
    $('#saveVersion').textContent = `Crownless v${CL.BUILD} (test release)`; // P17-01: no longer on every screen
    const status = $('#saveStatus');
    status.className = S.lastError ? 'warn' : '';
    status.textContent = S.lastError
      ? `This browser refused the last save (${S.lastError}). Export your game to keep it.`
      : inGame
        ? `${CL.campaign.character.name}, ${CL.world.clockLabel()}. Last saved ${S.lastSavedAt ? ago(S.lastSavedAt) : 'when this session started'}.`
        : 'No game in progress — you can import a save from another browser or device.';
    if (inGame) {
      const last = CL.portable.lastExport();
      status.textContent += ` ${last ? `Last copy exported ${ago(last.at)}.` : 'No copy exported from this browser yet.'}`;
      if (S.persisted === true) status.textContent += ' This browser has agreed not to clear the game on its own.';
    }
    if (S.stale) {
      status.className = 'warn';
      status.textContent = 'This game is open in another tab, so this one has stopped saving. Reload the page to carry on here.';
    }
    for (const id of ['#saveNowBtn', '#exportBtn', '#copySaveBtn']) $(id).disabled = !inGame;
    $('#restoreBtn').classList.toggle('hidden', !CL.portable.hasPreImport());
    const box = $('#importResult');
    box.replaceChildren();
    if (result) {
      box.className = result.ok ? 'ok' : 'warn';
      box.append(Object.assign(document.createElement('p'), { textContent: result.text }));
      if (result.problems?.length) {
        const ul = document.createElement('ul');
        for (const p of result.problems) ul.append(Object.assign(document.createElement('li'), { textContent: p }));
        box.append(ul);
      }
    }
  }

  function openSaves() {
    const m = CL.game.mode;
    CL.game.savesReturn = m === 'title' ? 'title' : 'place';
    changeMode('saves');
  }

  /** After a successful import: go straight into the imported game. */
  function importDone(r) {
    $('#importText').value = '';
    $('#pasteBox').open = false;
    message(r.migrated ? 'Old save converted and loaded.' : 'Save imported.');
    if (!CL.campaign.character) changeMode('create');
    else {
      if (CL.party.currentSettlement()) CL.town.enterPlace();
      else changeMode('map');
      CL.loading.open(); // P16-09
    }
  }

  // ---- Contracts board ----

  function describeTroops(troops) {
    return Object.entries(troops)
      .map(([id, n]) => `${n} ${CL.content.troop(id).name}${n > 1 ? 's' : ''}`)
      .join(', ');
  }

  /** A trade good's name with its icon (P10-G5: drawn, or a pack's own emoji when it has no drawing). */
  function goodName(g) {
    const b = document.createElement('b');
    if (CL.gfx.ui.ICONS[g.id]) b.append(Object.assign(document.createElement('span'), { className: `ico ico-${g.id}` }), g.name);
    else b.textContent = `${g.icon || ''} ${g.name}`.trim();
    return b;
  }

  function contractCard(title, lines, buttons) {
    const card = Object.assign(document.createElement('div'), { className: 'contractCard' });
    card.append(Object.assign(document.createElement('h3'), { textContent: title }));
    for (const l of lines) card.append(Object.assign(document.createElement('p'), { textContent: l }));
    const row = Object.assign(document.createElement('div'), { className: 'row' });
    for (const [label, onClick, disabled] of buttons) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, disabled: Boolean(disabled) });
      b.onclick = onClick;
      row.append(b);
    }
    if (buttons.length) card.append(row);
    return card;
  }

  function renderContracts() {
    const c = CL.campaign;
    const K = CL.contracts;
    const sid = c.world.location;
    const cards = [];
    const k = c.contract;
    const name = (id) => CL.content.get('settlements', id).name;
    const leagues = (a, b) => {
      const [x, y] = [CL.content.get('settlements', a), CL.content.get('settlements', b)];
      return Math.round(CL.world.mapDist(x.mapX, x.mapY, y.mapX, y.mapY));
    };
    const fill = (text, o) => CL.contracts.fill(text, o); // the board's words: giver, destination and (P9-02) the envoy's treaty
    const rewardLine = (o) => `Reward: ${CL.count(o.reward.gold, 'crown')}${o.deposit ? ` (${o.deposit} of it your deposit back)` : ''} · +${o.reward.renown} renown · +${o.reward.xp} XP`;
    const after = (fn) => () => {
      const r = fn();
      if (r?.ok === false) message(r.reason);
      CL.save.write();
      renderContracts();
    };
    /** What the job asks, for offers and the active card alike. */
    const task = (o) => {
      const t = CL.content.get('contracts', o.template);
      if (t.kind === 'escort') {
        return [`Ride beside the caravan to ${name(o.to)}, ${leagues(o.giver, o.to)} leagues away. It only rolls while you stay within ${t.escortRange} leagues of it.`, `Reavers (${describeTroops(o.troops)}) lie in wait on the road.`];
      }
      if (t.kind === 'delivery') {
        return o.letter
          ? [`Carry a sealed letter to ${name(o.to)}, ${leagues(o.giver, o.to)} leagues away.`]
          : [`Carry ${o.qty} ${CL.content.get('markets', o.good).name} to ${name(o.to)}, ${leagues(o.giver, o.to)} leagues away. Deposit: ${CL.count(o.deposit, 'crown')}, paid back on delivery.`];
      }
      return [`Destroy the marked band (${describeTroops(o.troops)}).`];
    };
    if (k) {
      const t = CL.content.get('contracts', k.template);
      if (k.status === 'done') {
        const here = sid === (k.payAt || k.giver);
        cards.push(
          contractCard(`${t.name} — complete`, [here ? 'The band is broken. Your employer counts out your pay.' : `Return to ${name(k.payAt || k.giver)} to collect.`, rewardLine(k)], [
            [
              'Collect payment',
              after(() => {
                const r = K.collect(c);
                if (r) message(`Paid ${CL.count(r.gold, 'crown')}${r.levels ? ' — level up!' : ''}`);
              }),
              !here,
            ],
          ]),
        );
      } else {
        const where = t.kind === 'hunt' ? [`It is camped about ${Math.round(CL.world.mapDist(CL.content.get('settlements', k.giver).mapX, CL.content.get('settlements', k.giver).mapY, k.x, k.y))} leagues from ${name(k.giver)}.`] : [];
        cards.push(
          contractCard(
            `${t.name} — for ${name(k.giver)}`,
            [...task(k), ...where, `Time left: ${K.daysLeft(c).toFixed(1)} days.`, rewardLine(k)],
            [['Abandon (−2 renown)', after(() => K.abandon(c))]],
          ),
        );
      }
    }
    /** P12-19: the ride and, for a fight, the company's odds as it stands, before you accept. */
    const sizeUp = (o) => {
      const t = CL.content.get('contracts', o.template);
      const to = o.to ? CL.content.get('settlements', o.to) : null;
      const hours = K.rideDays(c, o.giver, to ? to.mapX : o.x, to ? to.mapY : o.y, t.kind) * 24;
      const span = CL.scout.howLong(hours);
      const ride = t.kind === 'hunt' ? `The camp is ${span} away.` : t.kind === 'escort' ? `${span} on the road at the caravan's pace.` : `${span} on the road.`;
      const d = K.danger(c, o);
      return [ride.charAt(0).toUpperCase() + ride.slice(1), ...(d ? [`The fight as you stand${d.joined ? `, with ${d.joined === 1 ? 'another band' : 'other bands'} near enough to join it` : ''}. ${CL.autoresolve.riskLine(d.odds)}.`] : [])];
    };
    const offers = K.offersAt(c, sid);
    for (const o of offers) {
      const t = CL.content.get('contracts', o.template);
      const intro = fill(o.letter ? t.offerLetter : t.offer, o);
      const short = o.deposit && c.gold < o.deposit;
      const why = K.whyWords(o);
      const fits = CL.firstWeek.fits(c, o); // P17-10: the first job to take
      cards.push(
        contractCard(
          `Offer: ${t.name}`,
          [...(fits ? ['This one suits a company of your size.'] : []), intro, ...(why ? [why] : []), ...task(o), ...sizeUp(o), `Time limit: ${CL.count(o.days, 'day')}.`, rewardLine(o)],
          [[k ? 'Finish your current contract first' : short ? `Need ${CL.count(o.deposit, 'crown')} for the deposit` : 'Accept contract', after(() => K.accept(c, sid, o.template)), Boolean(k) || short]],
        ),
      );
      cards.at(-1).classList.toggle('suits', fits);
    }
    const work = CL.rights.may(c, 'player', 'contract', sid); // P8-03
    if (!offers.length && !work.ok) {
      cards.push(contractCard('No work for enemies', [`${work.why}. Win back their favour by fighting Road Reavers on their land.`], []));
    } else if (!offers.length) {
      cards.push(contractCard('Nothing posted', ['The board is bare for now. New work goes up every few days.'], []));
    }
    cards.push(...allegianceCards(c, sid, renderContracts)); // service and fealty at a capital (P8-04)
    $('#contractsScreen').replaceChildren(...cards);
  }

  /**
   * P8-04: a change of allegiance as a card: what it is, the preview's lines (what changes and what
   * stays), and the one button that does exactly that. A refusal shows its reason on the card.
   */
  function allegianceCard(c, action, realm, title, label, redo) {
    const AL = CL.allegiance;
    const p = AL.preview(c, action, realm);
    const card = contractCard(title, p.ok ? p.lines : [p.why], [
      [
        label,
        () => {
          if (AL.act(c, action, realm)) CL.save.write();
          redo();
        },
        !p.ok,
      ],
    ]);
    card.classList.add('allegianceCard');
    card.dataset.action = action;
    return card;
  }

  /**
   * P9-03: the Realms screen's Your realm tab. Not ruling: a realm to declare from a fort you hold (or
   * why not). Ruling: its treasury, laws, offices, vassals and treaties; lords asking to swear to you;
   * your three officers' policies, a line each; a grant and a summons.
   */
  function ruleCards(c, redo) {
    const F = CL.founding;
    const R = CL.realm;
    const name = (sid) => CL.content.get('settlements', sid).name;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const act = (fn) => () => {
      if (fn()) CL.save.write();
      redo();
    };
    const f = F.mine(c);
    if (!f) {
      const forts = R.fiefsOf('player', c).filter((sid) => c.holdings[sid].kind !== 'village');
      if (!forts.length) return [contractCard('Your realm', ['You rule nothing yet. Hold a fort (granted, or a claim taken back with no crown behind you), win 600 renown and gather 40 soldiers, and you may declare a realm of your own there.'], [])];
      return forts.map((sid) => {
        const r = CL.rights.may(c, 'player', 'declare', sid);
        const card = contractCard(`Declare a realm at ${name(sid)}`, r.ok ? [`Your holdings leave the ${R.faction(c.holdings[sid].sovereign)?.name || 'realm they were held of'} and become a realm of your own. The old crown keeps a claim on each, and has ${F.RULES.acceptDays} days to accept it or go to war.`] : [r.why], [['Declare', act(() => F.declare(c, 'player', sid)), !r.ok]]);
        card.classList.add('ruleCard');
        card.dataset.declare = sid;
        return card;
      });
    }
    const cards = [];
    const head = contractCard(R.faction(f).name, F.lines(c), []);
    head.classList.add('ruleCard');
    head.dataset.realm = f;
    cards.push(head);
    for (const a of F.rule(c).asks) {
      const card = contractCard(`${R.titled(a.lord, c)} asks to swear to you`, [CL.nobles.opinionLine(c, a.lord)], [
        ['Accept', act(() => F.answerAsk(c, a.lord, true))],
        ['Decline', act(() => F.answerAsk(c, a.lord, false))],
      ]);
      card.classList.add('ruleCard');
      card.dataset.ask = a.lord;
      cards.push(card);
    }
    // The policies: a line each.
    const pol = el('div', 'contractCard ruleCard');
    pol.dataset.policies = '1';
    pol.append(el('h3', '', 'Your officers’ policies'));
    const others = R.realms().filter((k) => k.id !== f);
    const rows = [
      ['steward', 'Steward', [['grow', 'Grow: light taxes on your land'], ['hold', 'Hold: normal taxes'], ['hoard', 'Hoard: heavy taxes']]],
      ['marshal', 'Marshal', [['defend', 'Defend: no sieges of your own'], ['peace', 'Peace: no sieges'], ...others.map((k) => [`expand:${k.id}`, `Expand toward ${k.short}`])]],
      ['chancellor', 'Chancellor', [['peace', 'Peace: accept truces, peace and trade'], ['allies', 'Allies: alliances too'], ['none', 'None: decline every offer']]],
    ];
    for (const [office, label, options] of rows) {
      const row = el('label', 'setRow ruleRow', `${label} `);
      const sel = el('select', '');
      sel.dataset.policy = office;
      sel.setAttribute('aria-label', `${label}'s policy`);
      for (const [v, t] of options) sel.append(Object.assign(el('option', '', t), { value: v, selected: F.rule(c)[office] === v }));
      sel.onchange = act(() => F.setPolicy(c, office, sel.value));
      row.append(sel);
      pol.append(row);
    }
    cards.push(pol);
    // P9-T (SC-25): your own treaties: an offer to each realm, answered at once, and a treaty to break.
    const WORD = { truce: 'a truce', peace: 'peace', alliance: 'an alliance', trade: 'trade', nonaggression: 'a pact' };
    const tell = (fn) => act(() => fn().ok);
    for (const k of others) {
      const buttons = F.offers(c, k.id).slice(0, 3).map((o) => [o.kind === 'alliance' ? `Ally against ${R.faction(o.against).short}` : `Offer ${WORD[o.kind]}`, tell(() => F.propose(c, o.kind, k.id, o.against || null))]);
      for (const t of (c.treaties || []).filter((x) => x.between.includes(f) && x.between.includes(k.id) && x.kind !== 'peace')) buttons.push([`Break the ${t.kind}`, act(() => F.renounce(c, t.id))]);
      if (!buttons.length) continue;
      const card = contractCard(`Treaties with ${k.short}`, [`You are ${({ war: 'at war', tension: 'in tension', peace: 'at peace' })[R.relation(c, f, k.id)]}. Their ruler answers by their trust in you and what they think of you. A broken treaty is heard in every court.`], buttons);
      card.classList.add('ruleCard');
      card.dataset.treaties = k.id;
      cards.push(card);
    }
    // P9-04: a faction in your realm: answer it, then its demands.
    const RB = CL.rebellion;
    const x = RB?.active(c, f);
    if (x && x.warned >= 1 && x.stage !== 'rising') {
      const say = (fn) => act(() => {
        const r = fn();
        CL.ui.message(r.text);
        return r.ok;
      });
      const buttons = x.stage === 'demands'
        ? [['Meet the demands', say(() => RB.meet(c, x.id))], ['Refuse', say(() => RB.refuse(c, x.id))]]
        : [['Concede', say(() => RB.respond(c, x.id, 'concession'))], ['A mediator', say(() => RB.respond(c, x.id, 'mediator'))], ['Divide them', say(() => RB.respond(c, x.id, 'divide'))], ['Arrest the claimant', say(() => RB.respond(c, x.id, 'arrest'))], ['Prepare', say(() => RB.respond(c, x.id, 'prepare'))]];
      const card = contractCard('A faction at your court', [RB.line(c, x), x.stage === 'demands' ? 'Met, they disperse. Refused, they rise.' : 'Concede land, a lower share or an office; send a mediator; win one of them over; arrest the claimant (they may rise at once); or prepare for war.'], buttons);
      card.classList.add('ruleCard');
      card.dataset.faction = String(x.id);
      cards.push(card);
    }
    return cards;
  }

  /**
   * P9-05: armies. Summoned (the Allegiance tab): the army, and a button to ride to its banner. Ruling
   * (Your realm): raise your army, or give it its orders: besiege or raid a place, ride with you, go home.
   */
  function armyCards(c, redo, { ruling = false } = {}) {
    const AR = CL.armies;
    if (!AR) return [];
    const name = (sid) => CL.content.get('settlements', sid).name;
    const cards = [];
    const card = (title, lines, buttons, key) => {
      const x = contractCard(title, lines, buttons);
      x.classList.add('armyCard');
      x.dataset.army = key;
      cards.push(x);
    };
    if (!ruling) {
      const m = c.armyCall;
      const a = m && AR.byId(c, m.army);
      if (!a) return [];
      const q = AR.lead(c, a);
      const ride = () => {
        if (!q?.id) return;
        CL.ui.changeMode('map');
        CL.world.travelTo({ type: 'army', id: a.id, x: q.x, y: q.y }); // you keep beside its banner until you ride elsewhere
      };
      const lines = [AR.line(c, a), m.answered ? (AR.riding(c, a) ? 'You ride with it: its battles are yours.' : 'You answered: keep near its banner.') : 'Ride to its banner to answer. Not answered, it is marked against you.', 'Riding to its banner, you keep beside it until you ride elsewhere.'];
      card('Summoned to the army', lines, [['Ride to its banner', ride, !q?.id]], 'summons');
      return cards;
    }
    const a = AR.mine(c);
    const say = (fn) => () => {
      const r = fn();
      if (r?.why) CL.ui.message(r.why);
      if (r?.ok) CL.save.write();
      redo();
    };
    if (!a) {
      card('Your army', ['Call your vassals to ride with you. Each answers by what they think of you. The army eats, and costs your treasury a crown a soldier a week.'], [['Raise an army', say(() => AR.raiseMine(c))]], 'raise');
      return cards;
    }
    const lines = [AR.line(c, a)];
    if (a.phase === 'rally') lines.push(`It marches once half your lords have come to ${name(a.rally)}, or after a week.`);
    const buttons = [];
    if (a.phase !== 'rally') {
      for (const sid of AR.targets(c, a.realm, c.world).slice(0, 3)) buttons.push([`Besiege ${name(sid)}`, say(() => AR.order(c, 'besiege', sid))]);
      for (const sid of AR.raidable(c, a, c.world).slice(0, 2)) buttons.push([`Raid ${name(sid)}`, say(() => AR.order(c, 'raid', sid))]);
      buttons.push(['Ride with me', say(() => AR.order(c, 'follow'))]);
      lines.push('To besiege, ride to its gates: your lords come with you.');
    }
    buttons.push(['Send them home', say(() => AR.order(c, 'home'))]);
    card('Your army', lines, buttons, 'mine');
    return cards;
  }

  /** P9-04: the Allegiance tab's civil war: summoned by both sides; deposed, a refuge offered. */
  function risingCards(c, redo) {
    const RB = CL.rebellion;
    const st = RB?.state(c);
    if (!st) return [];
    const say = (fn) => () => {
      const r = fn();
      CL.ui.message(r.text);
      if (r.ok) CL.save.write();
      redo();
    };
    const cards = [];
    const x = st.summons && RB.byId(c, st.summons.id);
    if (x) {
      const card = contractCard('Civil war: both sides summon you', [RB.line(c, x), `Stand with the crown and keep your oath; or ride with the rising, which breaks it (your fiefs go with you).`], [
        ['Stand with the crown', say(() => RB.chooseSide(c, 'crown'))],
        ['Ride with the rising', say(() => RB.chooseSide(c, 'rebels'))],
      ]);
      card.classList.add('risingCard');
      cards.push(card);
    }
    if (st.refuge && c.day <= st.refuge.until) {
      const card = contractCard(`Refuge in ${CL.realm.faction(st.refuge.realm)?.name}`, [`Their ruler offers you a place at court, until day ${CL.party.dayNumber(st.refuge.until)}.`], [['Accept the refuge', say(() => RB.acceptRefuge(c))]]);
      card.classList.add('risingCard');
      cards.push(card);
    }
    return cards;
  }

  /**
   * P8-05: the Realm screen's Fief tab: each of your holdings with who runs it, its garrison or militia,
   * policies, money and last week; policies change in place, money and the castellan at the holding.
   */
  function fiefCards(c) {
    const F = CL.fiefs;
    const R = CL.realm;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const mine = R.fiefsOf('player', c);
    // P8-08: landless, the tab is your claims: no empty chores (SC-21).
    if (!mine.length) return claimCards(c, true);
    const redo = () => renderRealm();
    const btn = (label, fn, disabled = false, title = '') => {
      const b = el('button', '', label);
      Object.assign(b, { type: 'button', disabled, title });
      b.onclick = () => {
        fn();
        CL.save.write();
        redo();
      };
      return b;
    };
    const next = (list, v) => list[(list.indexOf(v) + 1) % list.length];
    return mine.map((sid) => {
      const h = F.ensure(c, sid);
      const s = CL.content.get('settlements', sid);
      const card = el('div', 'contractCard fiefCard');
      card.dataset.fief = sid;
      card.append(el('h3', '', `${s.name} · ${F.adminName(c, sid)}`));
      const men = h.kind === 'fort' ? `Garrison ${F.count(h.garrison)} (target ${F.garrisonTarget(h)})${h.walls < 100 ? ` · walls ${h.walls}%` : ''}` : `Militia ${h.militia}`;
      card.append(el('p', '', `${men} · prosperity ${h.prosperity} · unrest ${h.unrest}${h.unrest > F.RULES.unrest.stop ? ' (pays and recruits nothing)' : ''} · treasury ${F.cash(c, sid)} crowns`));
      const r = h.report;
      // P12-21: the week's essentials; what needs you, or all well; the accounts folded away.
      card.append(el('p', 'fiefReport', F.essentials(c, sid)));
      const warn = F.alerts(c, sid);
      if (warn.length) {
        const ul = el('ul', 'fiefAlerts');
        for (const a of warn) {
          const li = el('li', '', `${a.text.charAt(0).toUpperCase()}${a.text.slice(1)}`);
          li.dataset.alert = a.kind;
          ul.append(li);
        }
        card.append(ul);
      } else if (r) card.append(el('p', 'fiefWell', 'All well.'));
      if (r) {
        const acc = el('details', 'fiefAccounts');
        acc.append(el('summary', '', 'The week’s accounts'), el('p', '', `Tax ${r.tax}, due ${r.due}, wages ${r.wages}${r.unpaid ? ` (${r.unpaid} unpaid)` : ''}${r.steward ? `, steward ${r.steward}` : ''}${r.repairs ? `, repairs ${r.repairs}` : ''}${r.refill ? `, recruits ${r.refill}` : ''}.`));
        card.append(acc);
      }
      const pol = el('div', 'row');
      if (h.kind === 'fort') pol.append(btn(`Garrison: ${h.policies.garrison}`, () => F.setPolicy(c, sid, 'garrison', next(F.GARRISONS, h.policies.garrison))));
      pol.append(btn(`Tax: ${h.policies.tax}`, () => F.setPolicy(c, sid, 'tax', next(F.STANCES, h.policies.tax))));
      if (h.kind === 'fort') pol.append(btn(`Repairs: ${h.policies.repairs ? 'on' : 'off'}`, () => F.setPolicy(c, sid, 'repairs', !h.policies.repairs)));
      card.append(pol);
      const here = c.world?.location === sid;
      const money = el('div', 'row');
      money.append(btn('Put in 50', () => F.fund(c, sid, 50), !here || c.gold < 50, here ? '' : 'At the holding'));
      money.append(btn('Draw 50', () => F.fund(c, sid, -50), !here || F.cash(c, sid) < 50, here ? '' : 'At the holding'));
      if (h.castellan) money.append(btn(h.castellanLeaving ? 'Castellan: coming back' : 'Dismiss castellan', () => F.dismiss(c, sid), h.castellanLeaving));
      else {
        const vet = CL.detachments.captains(c).find((k) => k.kind === 'soldier');
        money.append(btn(vet ? `Make ${vet.name} castellan` : 'No veteran to be castellan', () => F.appoint(c, sid, vet.id), !vet || !here, here ? '' : 'At the holding'));
      }
      card.append(money);
      // P8-08: give it back to the crown yourself, after a word of what that means.
      const back = el('div', 'row handBackRow');
      if (CL.game.handBack === sid) {
        back.append(el('p', 'handBackNote', `${s.name} returns to ${R.titled(R.rulerOf(h.sovereign, c), c)}, and you keep no claim to it.`));
        const yes = btn('Yes, give it back', () => {
          const r = CL.claims.handBack(c, sid);
          CL.game.handBack = null;
          message(r.text);
        });
        yes.id = 'handBackYes';
        const no = btn('Keep it', () => {
          CL.game.handBack = null;
        });
        back.append(yes, no);
      } else {
        const give = btn('Give it back', () => {
          CL.game.handBack = sid;
        });
        give.classList.add('handBackBtn');
        back.append(give);
      }
      card.append(back);
      return card;
    }).concat(claimCards(c, false));
  }

  /**
   * P8-08: your claims, each with how it came about, who holds it now, and what could press it (ask your
   * liege, buy it back; a siege from the fort's own card). Landless, this is the whole tab.
   */
  function claimCards(c, landless) {
    const C = CL.claims;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const list = C.mine(c);
    const out = [];
    if (landless) out.push(el('p', 'realmNote', list.length ? 'You hold no land. Your company, money, mill and followers are yours; these are the places you have a claim to. A claim pays nothing until it is made good.' : 'You hold no land. A sworn vassal may be granted a holding by their liege: a village first, a fort with more renown and service.'));
    else if (list.length) out.push(el('h3', 'claimsHead', 'Your claims'));
    for (const { sid } of list) {
      const k = C.card(c, sid);
      const card = el('div', 'contractCard claimCard');
      card.dataset.claim = sid;
      card.append(el('h3', '', k.title), ...k.lines.map((l) => el('p', '', l)));
      const row = el('div', 'row');
      const act = (id, label, can, fn) => {
        const b = el('button', '', label);
        Object.assign(b, { type: 'button', disabled: !can.ok, title: can.why || '' });
        b.dataset.act = id;
        b.onclick = () => {
          const r = fn();
          message(r.text);
          CL.save.write();
          renderRealm();
        };
        return b;
      };
      if (R_kind(c, sid) !== 'village') {
        row.append(act('liege', 'Ask your liege to press it', k.liege, () => C.askLiege(c, sid)));
        row.append(act('buy', `Buy it back (${CL.count(k.buy.price, 'crown')})`, k.buy, () => C.buyBack(c, sid)));
        row.append(act('serve', 'Serve for it', k.serve, () => C.serveBack(c, sid))); // P9-L1
      }
      if (row.children.length) card.append(row);
      const why = [k.liege, k.buy, k.serve].find((x) => !x.ok && x.why)?.why;
      if (why && R_kind(c, sid) !== 'village') card.append(el('p', 'claimWhy', `${why}.`));
      out.push(card);
    }
    return out;
  }
  const R_kind = (c, sid) => CL.realm.holding(sid, c)?.kind;

  /**
   * P8-06a: at a fort, the siege card. Not besieged: Besiege, with the preview (odds, time, cost), or
   * why not. Your siege: food, ladders and ram, the odds, and the day's choice (Assault, Wait a day, Lift).
   * Someone else's: what is going on.
   */
  function siegeCard(c, sid) {
    const S = CL.sieges;
    const h = CL.realm.holding(sid, c);
    if (h?.kind !== 'fort' || h.holder === 'player') return [];
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const s = S.at(c, sid);
    const card = el('div', 'contractCard siegeCard');
    const redo = () => {
      CL.save.write();
      refreshRoster();
    };
    const btn = (id, label, fn, disabled = false) => {
      const b = el('button', '', label);
      Object.assign(b, { type: 'button', id, disabled });
      b.onclick = () => {
        fn();
        redo();
      };
      return b;
    };
    if (s?.by === 'player') {
      card.dataset.siege = 'yours';
      const days = Math.floor(c.day - s.began);
      const odds = S.odds(c, s);
      card.append(el('h3', '', `Your siege of ${CL.content.get('settlements', sid).name} · day ${days + 1}`));
      card.append(el('p', '', `Food for ${CL.count(Math.ceil(h.food), 'day')} · garrison ${CL.fiefs.count(h.garrison)} · ${days >= S.RULES.ram ? 'a ram and ladders ready' : days >= S.RULES.ladders ? `ladders ready; a ram in ${S.RULES.ram - days} days` : 'ladders by tomorrow'}.`));
      // P8-07: the lords who answered your request: in camp, or on the road.
      const camp = s.lords.map((pid) => {
        const q = CL.lords.partyOf(c, pid);
        const f = CL.content.get('settlements', s.sid);
        return q ? `${CL.realm.titled(pid, c)} ${CL.world.mapDist(q.x, q.y, f.mapX, f.mapY) <= S.RULES.camp * 2 ? 'is in camp' : 'is on the road'}` : null;
      }).filter(Boolean);
      if (camp.length) card.append(el('p', 'siegeLords', `${camp.join('; ')}.`));
      card.append(el('p', '', odds ? `Storm it now: about ${Math.round(odds * 100)}% to win, ${CL.autoresolve.riskWord(odds)}.` : 'No assault until the ladders are ready.'));
      card.append(Object.assign(el('p', 'setNote', CL.assault.fieldLine(c, 'attack')), { id: 'siegeField' })); // P11-18: said before the battle
      const row = el('div', 'row');
      row.append(
        btn('siegeStorm', 'Storm the walls', () => S.storm(c), !odds),
        btn('siegeAssault', 'Simulate', () => S.playerAssault(c), !odds),
        btn('siegeWait', 'Wait a day', () => CL.party.advanceDays(1)),
        btn('siegeLift', 'Lift the siege', () => S.lift(c)),
      );
      card.append(row);
      return [card];
    }
    if (s) {
      card.dataset.siege = 'theirs';
      card.append(el('h3', '', `${CL.content.get('settlements', sid).name} is ${s.phase === 'gathering' ? 'about to be besieged' : 'under siege'}`));
      card.append(el('p', '', `By the ${CL.realm.faction(s.realm)?.name}: ${s.lords.map((id) => CL.realm.titled(id, c)).join(', ')}.`));
      if (c.world.location === sid) card.append(Object.assign(el('p', 'setNote', CL.assault.fieldLine(c, 'defend')), { id: 'siegeField' })); // P11-18: if they storm it with you inside
      return [card];
    }
    const p = S.preview(c, sid);
    card.dataset.siege = 'none';
    card.append(el('h3', '', `Besiege ${CL.content.get('settlements', sid).name}`));
    for (const l of p.ok ? p.lines : [p.why]) card.append(el('p', '', l));
    const row = el('div', 'row');
    row.append(btn('siegeBegin', 'Besiege', () => S.begin(c, sid), !p.ok));
    card.append(row);
    return [card];
  }

  /** P8-06a: your fort is besieged: ride back, or leave it to its castellan. */
  function openSiegeAlarm(sid) {
    CL.game.siegeAlarm = sid;
    changeMode('siegeAlarm');
  }
  function renderSiegeAlarm() {
    const c = CL.campaign;
    const sid = CL.game.siegeAlarm;
    if (!sid) return changeMode('map');
    const s = CL.content.get('settlements', sid);
    $('#ransomOptions').replaceChildren(
      decision('alarm_ride', 'Ride back', `Set off for ${s.name} now`, () => {
        CL.game.siegeAlarm = null;
        changeMode('map');
        CL.world.travelTo({ type: 'settlement', id: sid, x: s.mapX, y: s.mapY });
      }),
      decision('alarm_leave', `Leave it to ${CL.fiefs.adminName(c, sid)}`, 'They hold while the food lasts and the odds are not hopeless', () => {
        CL.game.siegeAlarm = null;
        changeMode('map');
      }),
    );
  }

  /** At a kingdom's capital: Service (a mercenary contract, or its renewal), and Swear fealty to its ruler. */
  function allegianceCards(c, sid, redo) {
    const R = CL.realm;
    const f = R.owner(sid, c);
    if (!R.isRealm(f) || R.capitalOf(f) !== sid) return [];
    const a = CL.allegiance.state(c);
    const name = CL.realm.faction(f)?.name;
    const out = [];
    if (a.kind === 'mercenary' && a.realm === f) out.push(allegianceCard(c, 'renew', f, `Renew your service with the ${name}`, 'Renew for 30 days', redo));
    else if (!(a.kind === 'vassal' && a.realm === f)) out.push(allegianceCard(c, 'serve', f, `Service with the ${name}`, 'Take service', redo));
    if (!(a.kind === 'vassal' && a.realm === f)) out.push(allegianceCard(c, 'swear', f, `Swear fealty to ${R.titled(R.rulerOf(f, c), c)}`, 'Swear fealty', redo));
    return out;
  }

  // ---- Encounter choices (GDD §8): Attack, Auto-resolve, Negotiate, Retreat ----

  const FIRST_WEEK = 7; // days

  function renderEncounter() {
    const c = CL.campaign;
    const P = CL.parties;
    const e = P.current();
    const box = $('#encounterOptions');
    const choice = (label, note, onClick, disabled = false) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', disabled });
      b.append(Object.assign(document.createElement('b'), { textContent: label }));
      if (note) b.append(Object.assign(document.createElement('small'), { textContent: note }));
      b.onclick = onClick;
      return b;
    };
    const buttons = [];
    if (e.tutorial) {
      // P13-03, P17-08: the opening's first fight: in you go, with no screen to prepare on; once beaten, your men can do it.
      const enter = () => P.attack(CL.prep.plan('balanced', CL.arena.forEncounter(P.current().def), {}));
      const way = CL.drill.ways(c); // P17-17: two ways in
      const go = way
        ? way.options.map(([id, label, note]) => choice(label, note, () => {
          CL.drill.goBy(id, c);
          enter();
        }))
        : [choice('Go in', 'Your men follow your lead', enter)];
      for (const b of go) b.classList.add('encounterPrimary');
      box.replaceChildren(...go, ...(P.choices(c, e).includes('leave_it') ? [choice('Leave it to your men', 'They drive the robbers off while you rest', () => P.leaveIt())] : []));
      return;
    }
    const assessed = P.autoEstimate(c, e); // nearby parties that would ride in count too (V2-09)
    const odds = CL.autoresolve.riskLine(assessed.odds); // P17-12: in words, beside the number
    // P17-12: in the first week, a fight you will probably lose is asked about once more.
    const lost = CL.autoresolve.riskWord(assessed.odds) === CL.autoresolve.LOSE && CL.party.dayNumber(c.day) <= FIRST_WEEK;
    const sure = (label, go) => () => {
      if (!lost) return go();
      const yes = choice(label, `${odds}`, go);
      const back = choice('Think again', 'Back to the other choices', renderEncounter);
      back.classList.add('encounterPrimary');
      box.replaceChildren(back, yes);
      back.focus?.({ preventScroll: true });
    };
    if (e.hostile) {
      buttons.push(choice('Attack', 'Fight the battle yourself', sure('Fight anyway', prepareBattle)));
      buttons.push(choice('Auto-resolve', odds, sure('Auto-resolve anyway', () => P.autoResolve())));
      const n = P.negotiation(c, e);
      if (n?.kind === 'intimidate') buttons.push(choice('Intimidate', 'They are badly outmatched', () => P.negotiate()));
      else if (n) buttons.push(choice(`Pay ${CL.count(n.cost, 'crown')}`, 'They let you pass', () => P.negotiate(), c.gold < n.cost));
      const r = P.retreatChance(c, e);
      if (r != null) buttons.push(choice('Retreat', CL.autoresolve.riskLine(r, 'to get away', 'you will probably be caught'), () => P.retreat()));
      else buttons.push(choice('Leave', 'Come back another time', () => changeMode('map')));
    } else {
      // A kingdom's patrol or caravan: you may still fall on them, at a price (GDD §10).
      const f = e.kind === 'party' && e.t.faction && e.t.kind !== 'bandit' && !e.party.escortTo ? CL.realm.faction(e.t.faction) : null;
      buttons.push(choice('Leave', 'Go on your way', () => changeMode('map')));
      if (f) {
        const cost = `−${-CL.realm.REP.attack} reputation with the ${f.name}`;
        buttons.push(choice('Attack them', cost, sure('Fight anyway', prepareBattle)));
        buttons.push(choice('Attack (auto-resolve)', `${odds} · ${cost}`, sure('Auto-resolve anyway', () => P.autoResolve())));
      }
    }
    buttons[0].classList.add('encounterPrimary');
    box.replaceChildren(...buttons);
  }

  // ---- Accounts and the quartermaster (V2-11; js/accounts.js, js/quartermaster.js) ----

  function renderAccounts() {
    const c = CL.campaign;
    const A = CL.accounts;
    const Q = CL.quartermaster;
    const q = Q.get(c);
    const mk = (tag, props = {}, ...kids) => {
      const n = Object.assign(document.createElement(tag), props);
      n.append(...kids.filter(Boolean));
      return n;
    };
    const btn = (text, onClick, disabled = false) => mk('button', { type: 'button', textContent: text, disabled, onclick: () => {
        onClick();
        CL.save.write();
        renderAccounts();
        refreshRoster();
      } });
    const chest = A.balance(c, 'chest');
    const move = (from, to, n, why) => A.transfer(c, from, to, Math.min(n, A.balance(c, from)), why);
    const money = mk(
      'div',
      { className: 'contractCard' },
      mk('h3', { textContent: `Purse ${c.gold} · Company chest ${chest}` }),
      mk('p', { textContent: `Next wages: ${Q.wagesDue(c)} crowns on day ${CL.party.dayNumber(c.nextWagesDay)}. The chest pays first, then your purse. Captors take a share of both.` }),
      mk(
        'div',
        { className: 'row' },
        btn('Put 50 in the chest', () => move('purse', 'chest', 50, 'put in the chest'), c.gold <= 0),
        btn('Put all in the chest', () => move('purse', 'chest', c.gold, 'put in the chest'), c.gold <= 0),
        btn('Take 50 out', () => move('chest', 'purse', 50, 'taken from the chest'), chest <= 0),
        btn('Take all out', () => move('chest', 'purse', chest, 'taken from the chest'), chest <= 0),
      ),
    );
    let qm;
    if (!q) {
      const here = Q.sellsFood(c.world.location);
      qm = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: 'Quartermaster' }),
        mk('p', { textContent: `Keeps the next wages in the chest and food in stock, buying only food, within a weekly budget, and warns you before shortages. ${Q.HIRE} crowns to hire, ${Q.WAGE} a week.` }),
        mk('div', { className: 'row' }, btn(here ? `Hire a quartermaster · ${Q.HIRE} crowns` : 'Hire one in a town or village with a market', () => Q.hire(c) && message('A quartermaster joins the company'), !Q.canHire(c))),
      );
    } else {
      const step = (key, d, lo, hi) => btn(d > 0 ? '+' : '−', () => Q.setRule(c, key, q[key] + d), q[key] + d < lo || q[key] + d > hi);
      qm = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: `Quartermaster ${q.name}` }),
        mk('p', { textContent: `Spent ${q.spent} of ${Q.budgetOf(c)} crowns this week. Paid ${Q.WAGE} a week.` }),
        mk('div', { className: 'row qmRule' }, mk('span', { textContent: `Keep food for ${CL.count(q.reserveDays, 'day')}` }), step('reserveDays', -1, ...Q.LIMITS.reserveDays), step('reserveDays', 1, ...Q.LIMITS.reserveDays)),
        mk(
          'div',
          { className: 'row qmRule' },
          mk('span', { textContent: q.budget === null ? `Spend at most ${Q.budgetOf(c)} a week (automatic: a week’s food and a quarter)` : `Spend at most ${q.budget} a week` }),
          btn('−', () => Q.setRule(c, 'budget', Q.budgetOf(c) - 20), Q.budgetOf(c) - 20 < Q.LIMITS.budget[0]),
          btn('+', () => Q.setRule(c, 'budget', Q.budgetOf(c) + 20), Q.budgetOf(c) + 20 > Q.LIMITS.budget[1]),
          q.budget === null ? null : btn('Automatic', () => Q.setRule(c, 'budget', null)),
        ),
        mk(
          'div',
          { className: 'row qmRule' },
          mk('span', { textContent: q.coverWages ? 'Keeps the next wages in the chest' : 'Does not set wages aside' }),
          btn(q.coverWages ? 'Stop' : 'Start', () => Q.setRule(c, 'coverWages', !q.coverWages)),
        ),
        mk(
          'div',
          { className: 'row qmRule' },
          mk('span', { textContent: q.medicine ? `Keep ${q.medicine} medicine while a surgeon rides with us` : 'Buys no medicine' }),
          step('medicine', -1, ...Q.LIMITS.medicine),
          step('medicine', 1, ...Q.LIMITS.medicine),
        ),
        q.log.length ? mk('ul', { className: 'soldierNotes' }, ...q.log.slice(-6).reverse().map((e) => mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${e.text}` }))) : null,
        mk('div', { className: 'row' }, btn('Buy now', () => Q.act(c), !Q.sellsFood(c.world.location)), btn('Let them go', () => Q.dismiss(c) && message('The quartermaster leaves the company'))),
      );
    }
    const M = CL.merchant;
    const m = M.get(c);
    let mc;
    if (!m) {
      mc = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: 'Merchant' }),
        mk('p', { textContent: `Trades a budget you give them at the markets you visit, at the same prices as you, and tells you what they did and why. They know only the prices they have seen. ${M.HIRE} crowns to hire, ${M.WAGE} a week.` }),
        mk('div', { className: 'row' }, btn(CL.trade.hasMarket(c.world.location) ? `Hire a merchant · ${M.HIRE} crowns` : 'Hire one in a market settlement', () => M.hire(c) && message('A merchant joins the company'), !M.canHire(c))),
      );
    } else {
      const budget = A.balance(c, M.ACCOUNT);
      const stock = Object.entries(m.stock).map(([g, n]) => `${n} ${CL.content.get('markets', g).name.toLowerCase()} (cost ${Math.round(m.paid[g])})`).join(', ');
      mc = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: `Merchant ${m.name}${m.active ? '' : ' · stopped'}` }),
        mk('p', { textContent: `Budget ${CL.count(budget, 'crown')} in hand${stock ? `; goods: ${stock}` : ''}. Knows prices in ${Object.keys(m.prices).length} market${Object.keys(m.prices).length === 1 ? '' : 's'}. Paid ${M.WAGE} a week.` }),
        mk(
          'div',
          { className: 'row' },
          btn('Give 50', () => M.fund(c, Math.min(50, c.gold)), c.gold <= 0),
          btn('Give 200', () => M.fund(c, Math.min(200, c.gold)), c.gold <= 0),
          btn('Take 50 back', () => M.fund(c, -Math.min(50, budget)), budget <= 0),
        ),
        mk(
          'div',
          { className: 'row qmRule' },
          mk('span', { textContent: m.preset === 'bold' ? 'Bold: thinner margins, all of the budget' : 'Cautious: good margins only, at most 70% in goods' }),
          btn(m.preset === 'bold' ? 'Be cautious' : 'Be bold', () => M.setPreset(c, m.preset === 'bold' ? 'cautious' : 'bold')),
        ),
        m.log.length ? mk('ul', { className: 'soldierNotes' }, ...m.log.slice(-6).reverse().map((e) => mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${e.text}` }))) : null,
        mk(
          'div',
          { className: 'row' },
          btn('Trade now', () => M.visit(c), !m.active || !CL.trade.hasMarket(c.world.location)),
          btn(m.active ? 'Stop trading' : 'Start trading', () => M.setActive(c, !m.active)),
          btn('Stop and recover all', () => {
            const r = M.recover(c);
            if (r) message(`Recovered ${CL.count(r.cash, 'crown')}${r.goods ? ` and ${r.goods} goods` : ''} from the merchant`);
          }),
          btn('Let them go', () => M.dismiss(c) && message('The merchant leaves; budget and goods handed back')),
        ),
      );
    }
    // The surgeon and medicine (P7-01; js/surgeon.js).
    const S = CL.surgeon;
    const doc = S.get(c);
    const medPrice = S.medicinePrice(c);
    const buyMed = (n) => btn(`Buy ${n} · ${n * medPrice}`, () => S.buyMedicine(c, n), !S.sellsMedicine(c) || c.gold < n * medPrice || c.medicine + n > S.MEDICINE_MAX);
    const medRow = mk('div', { className: 'row' }, mk('span', { textContent: `Medicine: ${c.medicine}` }), buyMed(1), buyMed(5));
    const sc = doc
      ? mk(
          'div',
          { className: 'contractCard' },
          mk('h3', { textContent: `Surgeon ${doc.name}` }),
          mk('p', { textContent: `After each battle saves those who would otherwise die, one medicine each (a few even without), and wounds heal in a day and a half. Has saved ${doc.saved}. Paid ${S.WAGE} a week.` }),
          medRow,
          doc.log.length ? mk('ul', { className: 'soldierNotes' }, ...doc.log.slice(-4).reverse().map((e) => mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${e.text}` }))) : null,
          mk('div', { className: 'row' }, btn('Let them go', () => S.dismiss(c) && message('The surgeon leaves the company'))),
        )
      : mk(
          'div',
          { className: 'contractCard' },
          mk('h3', { textContent: 'Surgeon' }),
          mk('p', { textContent: `Fewer of your soldiers die after a battle: about a third fewer with medicine (one each, ${CL.count(medPrice, 'crown')} at a market), and wounds heal faster. ${S.HIRE} crowns to hire in a town, ${S.WAGE} a week.` }),
          mk('div', { className: 'row' }, btn(S.canHire(c) || CL.content.table('settlements')[c.world.location]?.type === 'town' ? `Hire a surgeon · ${S.HIRE} crowns` : 'Hire one in a town', () => S.hire(c) && message('A surgeon joins the company'), !S.canHire(c))),
          c.medicine ? medRow : null,
        );
    // The blacksmith (P7-03; js/blacksmith.js): forging the hero's gear, fine kit for soldiers.
    const B = CL.blacksmith;
    const smith = B.get(c);
    const F = B.rules();
    const iron = c.cargo?.[B.IRON] || 0;
    let bc;
    if (!smith) {
      bc = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: 'Blacksmith' }),
        mk('p', { textContent: `Improves your weapon and armour (at most ${F.maxLevel} times each) and fits up to ${F.kit.max} soldiers with fine kit, for crowns and iron from your cargo. ${B.HIRE} crowns to hire in a town, ${B.WAGE} a week.` }),
        mk('div', { className: 'row' }, btn(CL.content.table('settlements')[c.world.location]?.type === 'town' ? `Hire a blacksmith · ${B.HIRE} crowns` : 'Hire one in a town', () => B.hire(c) && message('A blacksmith joins the company'), !B.canHire(c))),
      );
    } else {
      const SLOT_NAMES = { weapon: 'Weapon', offhand: 'Shield', head: 'Head', body: 'Body', hands: 'Hands', feet: 'Feet' };
      const forgeRows = Object.keys(SLOT_NAMES)
        .map((slot) => B.forgeOffer(c, slot))
        .filter((o) => o.from && !/not something/.test(o.reason || ''))
        .map((o) => {
          const name = CL.content.item(o.from).name;
          if (o.reason) return mk('div', { className: 'row qmRule' }, mk('span', { textContent: `${name}: ${o.reason}` }));
          return mk(
            'div',
            { className: 'row qmRule' },
            withIco(mk('span', { textContent: `${name} → ${CL.content.item(o.to).name}` }, ...findingRows(CL.gear.unmet(c, o.to), 'span')), o.from), // P11-03: forging keeps requirements; P11-04: its icon
            btn(`Forge · ${CL.count(o.crowns, 'crown')}, ${o.iron} iron`, () => {
              const r = B.forge(c, o.slot);
              message(r.ok ? `${CL.content.item(o.to).name} is ready` : `Can't forge: ${r.reason}`);
            }, c.gold < o.crowns || iron < o.iron),
          );
        });
      const fit = c.roster
        .filter((s) => !s.kit)
        .sort((a, b) => CL.content.troop(b.troop).tier.localeCompare(CL.content.troop(a.troop).tier) || a.id - b.id)
        .slice(0, 6);
      const kitRows = fit.map((s) =>
        mk(
          'div',
          { className: 'row qmRule' },
          mk('span', { textContent: `${s.name} (${CL.content.troop(s.troop).name})` }),
          btn(`Fine kit · ${F.kit.cost} crowns, ${F.kit.iron} iron`, () => {
            const r = B.giveKit(c, s.id);
            message(r.ok ? `${s.name} has fine kit` : `Can't: ${r.reason}`);
          }, Boolean(B.kitBlocked(c, s.id))),
        ),
      );
      const withKit = c.roster.filter((s) => s.kit).map((s) => s.name);
      bc = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: `Blacksmith ${smith.name}` }),
        mk('p', { textContent: `Iron in your cargo: ${iron} (buy it at a market). Paid ${B.WAGE} a week.` }),
        ...forgeRows,
        mk('p', { textContent: `Fine kit (+${F.kit.armor} armour, +${F.kit.hp} hit points): ${withKit.length ? withKit.join(', ') : 'nobody yet'} · ${B.kitted(c)} of ${F.kit.max}` }),
        ...(B.kitted(c) < F.kit.max ? kitRows : []),
        smith.log.length ? mk('ul', { className: 'soldierNotes' }, ...smith.log.slice(-4).reverse().map((e) => mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${e.text}` }))) : null,
        mk('div', { className: 'row' }, btn('Let them go', () => B.dismiss(c) && message('The blacksmith leaves the company'))),
      );
    }
    // The scout (P7-02; js/scout.js).
    const SC = CL.scout;
    const sct = SC.get(c);
    const scc = sct
      ? mk(
          'div',
          { className: 'contractCard' },
          mk('h3', { textContent: `Scout ${sct.name}` }),
          mk('p', { textContent: `Your company sees half as far again. They warn you of hostile parties as soon as they are seen, with their numbers and heading, tell you how long a ride will take and what is known on the way, and give you more ground to set up on when you attack. Paid ${SC.WAGE} a week.` }),
          sct.log.length ? mk('ul', { className: 'soldierNotes' }, ...sct.log.slice(-4).reverse().map((e) => mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${e.text}` }))) : null,
          mk('div', { className: 'row' }, btn('Let them go', () => SC.dismiss(c) && message('The scout leaves the company'))),
        )
      : mk(
          'div',
          { className: 'contractCard' },
          mk('h3', { textContent: 'Scout' }),
          mk('p', { textContent: `Sees further, warns you early of hostile parties ("about 8 Reavers to the north-east, riding this way"), and estimates each ride. ${SC.HIRE} crowns to hire in a town, ${SC.WAGE} a week.` }),
          mk('div', { className: 'row' }, btn(CL.content.table('settlements')[c.world.location]?.type === 'town' ? `Hire a scout · ${SC.HIRE} crowns` : 'Hire one in a town', () => SC.hire(c) && message('A scout joins the company'), !SC.canHire(c))),
        );
    const lines = A.recent(c, 12).map((e) => {
      const sign = e.to === A.WORLD ? '−' : e.from === A.WORLD ? '+' : '';
      const route = e.from === A.WORLD ? `into ${A.label(e.to)}` : e.to === A.WORLD ? `from ${A.label(e.from)}` : `${A.label(e.from)} → ${A.label(e.to)}`;
      return mk('li', { textContent: `Day ${CL.party.dayNumber(e.day)}: ${sign}${e.amount} ${route} · ${e.why}` });
    });
    const ledger = mk('div', { className: 'contractCard' }, mk('h3', { textContent: 'Ledger' }), lines.length ? mk('ul', { className: 'soldierNotes' }, ...lines) : mk('p', { textContent: 'Nothing yet.' }));
    $('#accountsScreen').replaceChildren(money, ...millCard(c, null), qm, sc, bc, scc, mc, ledger);
  }

  // ---- Detachments (P7-05; js/detachments.js) ----

  function renderDetachments() {
    const c = CL.campaign;
    const D = CL.detachments;
    const g = CL.game;
    const mk = (tag, props = {}, ...kids) => {
      const n = Object.assign(document.createElement(tag), props);
      n.append(...kids.filter(Boolean));
      return n;
    };
    const btn = (text, onClick, disabled = false, extra = {}) =>
      mk('button', {
        type: 'button',
        textContent: text,
        disabled,
        ...extra,
        onclick: () => {
          onClick();
          CL.save.write();
          renderDetachments();
          refreshRoster();
        },
      });
    const day = (d) => CL.party.dayNumber(d);
    const out = D.active(c).map((d) => {
      const o = d.order;
      const what = o.objective === 'road' ? `the road between ${CL.content.get('settlements', o.road[0]).name} and ${CL.content.get('settlements', o.road[1]).name}` : 'hunting bands';
      const fit = d.soldiers.filter((s) => s.woundedUntil === null).length;
      return mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: `${d.captainName}’s patrol · ${d.status === 'out' ? 'out' : 'coming back'}` }),
        mk('p', { className: 'patrolCaptain', textContent: patrolCaptainLine(d) }), // P12-20
        mk('p', { textContent: `${what}, back by day ${day(o.until)}. ${CL.count(d.soldiers.length, 'soldier')} (${fit} fit), ${CL.count(d.food, 'ration')}, ${CL.count(d.purse, 'crown')}. Won ${d.tally.won}, lost ${d.tally.lost}${d.tally.fallen.length ? `, ${d.tally.fallen.length} fell` : ''}.` }),
        d.log.length ? mk('ul', { className: 'soldierNotes' }, ...d.log.slice(-5).reverse().map((e) => mk('li', { textContent: `Day ${day(e.day)}: ${e.text}` }))) : null,
        mk(
          'div',
          { className: 'row' },
          d.status === 'out' ? btn(d.recallAt != null ? 'Courier on the way' : 'Send a courier to call them back', () => D.recall(c, d), d.recallAt != null) : null,
          D.canMeet(c, d) ? btn('Rejoin the company here', () => D.merge(c, d)) : null,
        ),
      );
    });
    const back = D.list(c)
      .filter((d) => d.status === 'back' && d.report)
      .slice(-3)
      .reverse()
      .map((d) => mk('p', { className: 'soldierNotes', textContent: `Day ${day(d.ended.day)}: ${d.report}` }));
    // A new one: captain, soldiers, order (presets), and the expert's constraints.
    const caps = D.captains(c);
    g.detachDraft ??= { captain: null, soldiers: [], objective: 'hunt', days: D.DEFAULTS.days, retreatBelow: D.DEFAULTS.retreatBelow, avoidStronger: true, autonomy: 'judgement' };
    const draft = g.detachDraft;
    if (draft.captain && !caps.some((k) => k.kind === draft.captain.kind && k.id === draft.captain.id)) draft.captain = null;
    draft.soldiers = draft.soldiers.filter((id) => c.roster.some((s) => s.id === id && s.woundedUntil === null));
    let form;
    if (!caps.length) {
      const near = nearestCaptain(c); // P12-20: who is closest, and what they lack
      form = mk('div', { className: 'contractCard' }, mk('h3', { textContent: 'Send a patrol' }), mk('p', { textContent: `A patrol needs a captain: a veteran of tier 3 with ${D.CAPTAIN.battles} battles behind them, or your companion. You have none fit to lead.` }), near ? mk('p', { className: 'muted nearestCaptain', textContent: `Closest: ${near.name}, ${CL.content.troop(near.troop).name}, ${CL.count(near.record.battles, 'battle')}. ${CL.soldiers.captaincy(near).text}` }) : null);
    } else {
      const near = Object.values(CL.content.table('settlements'))
        .map((s) => ({ s, d: CL.world.mapDist(c.world.x, c.world.y, s.mapX, s.mapY) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .map((x) => x.s);
      const road = near.length === 2 ? [near[0].id, near[1].id] : null;
      const pick = (k) => btn(captainLabel(c, k), () => (draft.captain = { kind: k.kind, id: k.id }), false, { className: draft.captain?.kind === k.kind && draft.captain?.id === k.id ? 'active' : '' }); // P12-20: their standing
      const fitSoldiers = c.roster.filter((s) => s.woundedUntil === null && !(draft.captain?.kind === 'soldier' && s.id === draft.captain.id));
      const toggle = (s) =>
        btn(`${CL.soldiers.isVeteran(s) ? '★ ' : ''}${s.name} (${CL.content.troop(s.troop).name})`, () => (draft.soldiers = draft.soldiers.includes(s.id) ? draft.soldiers.filter((x) => x !== s.id) : [...draft.soldiers, s.id]), false, { className: draft.soldiers.includes(s.id) ? 'active' : '' });
      const going = c.roster.filter((s) => draft.soldiers.includes(s.id) || (draft.captain?.kind === 'soldier' && s.id === draft.captain.id));
      const need = D.needs(going, draft.days);
      const retreatText = { 0.5: 'below half', 0.34: 'below a third', 0: 'never' }[draft.retreatBelow];
      form = mk(
        'div',
        { className: 'contractCard' },
        mk('h3', { textContent: 'Send a patrol' }),
        mk('p', { textContent: 'Captain:' }),
        mk('div', { className: 'row' }, ...caps.map(pick)),
        mk('p', { textContent: `Soldiers going (${going.length}):` }),
        mk('div', { className: 'row' }, btn('Half the company', () => (draft.soldiers = fitSoldiers.slice(0, Math.floor(fitSoldiers.length / 2)).map((s) => s.id))), btn('None', () => (draft.soldiers = []))),
        mk('div', { className: 'row' }, ...fitSoldiers.slice(0, 16).map(toggle)),
        // P9-B3: a big company chooses by troop, five at a time.
        ...(fitSoldiers.length > 16 ? [mk('div', { className: 'row detachByTroop' }, ...byTroopPicks(fitSoldiers, draft))] : []),
        mk('p', { textContent: 'Orders:' }),
        mk(
          'div',
          { className: 'row' },
          btn('Hunt bands around here', () => (draft.objective = 'hunt'), false, { className: draft.objective === 'hunt' ? 'active' : '' }),
          road ? btn(`Patrol ${CL.content.get('settlements', road[0]).name}–${CL.content.get('settlements', road[1]).name}`, () => (draft.objective = 'road'), false, { className: draft.objective === 'road' ? 'active' : '' }) : null,
        ),
        mk('div', { className: 'row qmRule' }, mk('span', { textContent: `Back within ${draft.days} days` }), btn('−', () => draft.days--, draft.days <= D.LIMITS.days[0]), btn('+', () => draft.days++, draft.days >= D.LIMITS.days[1])),
        mk('div', { className: 'row qmRule' }, mk('span', { textContent: `Turn back ${retreatText} strength` }), btn('Change', () => (draft.retreatBelow = D.RETREATS[(D.RETREATS.indexOf(draft.retreatBelow) + 1) % D.RETREATS.length]))),
        mk('div', { className: 'row qmRule' }, mk('span', { textContent: draft.avoidStronger ? 'Keeps clear of stronger parties' : 'Does not avoid stronger parties' }), btn('Change', () => (draft.avoidStronger = !draft.avoidStronger))),
        mk('div', { className: 'row qmRule' }, mk('span', { textContent: draft.autonomy === 'exact' ? 'Exact: takes on any band its order names' : 'Judgement: only fights it expects to win' }), btn('Change', () => (draft.autonomy = draft.autonomy === 'exact' ? 'judgement' : 'exact'))),
        mk('p', { textContent: going.length ? `Takes ${CL.count(Math.min(need.rations, Math.floor(c.food)), 'ration')} from your stores and ${CL.count(need.wages, 'crown')} for their pay.` : 'Choose a captain and soldiers.' }),
        mk(
          'div',
          { className: 'row' },
          btn('Send them', () => {
            const r = D.send(c, { captain: draft.captain, soldierIds: draft.soldiers, order: { objective: draft.objective, road, days: draft.days, retreatBelow: draft.retreatBelow, avoidStronger: draft.avoidStronger, autonomy: draft.autonomy } });
            if (r.ok) g.detachDraft = null;
            else message(`Can't send them: ${r.reason}`);
          }, !draft.captain),
        ),
      );
    }
    $('#detachScreen').replaceChildren(...out, form, back.length ? mk('div', { className: 'contractCard' }, mk('h3', { textContent: 'Back from patrol' }), ...back) : '');
  }

  /** P12-20: a captain choice with their standing: "Tam Owl · Sergeant · 12 battles · Steadfast", or "Mara · companion". */
  function captainLabel(c, k) {
    if (k.kind !== 'soldier') return `${k.name} · companion`;
    const s = c.roster.find((x) => x.id === k.id);
    if (!s) return k.name;
    const t = CL.traits.def(s.trait);
    return `${s.name} · ${CL.content.troop(s.troop).name} · ${CL.count(s.record.battles, 'battle')}${t ? ` · ${t.name}` : ''}`;
  }

  /** P12-20: who leads a patrol out, in a line: their troop, battles and trait, or that they are a companion. */
  function patrolCaptainLine(d) {
    if (d.captain.kind !== 'soldier') return `Led by ${d.captainName}, your companion.`;
    const s = d.soldiers.find((x) => x.id === d.captain.id);
    if (!s) return `Led by ${d.captainName}.`;
    const t = CL.traits.def(s.trait);
    return `Led by ${s.name}, ${CL.content.troop(s.troop).name}, a veteran of ${CL.count(s.record.battles, 'battle')}${t ? `, ${t.name}` : ''}.`;
  }

  /** P12-20: the soldier closest to captaining: tier 3 first (fewest battles short), then the most battles. */
  function nearestCaptain(c) {
    const tier = CL.detachments.CAPTAIN.tier;
    const fit = c.roster.filter((s) => s.woundedUntil === null);
    return fit.sort((a, b) => Number(CL.content.troop(b.troop).tier === tier) - Number(CL.content.troop(a.troop).tier === tier) || b.record.battles - a.record.battles)[0] || null;
  }

  // ---- Battle preparation (V2-07; js/prep.js) ----

  const PRESET_NAMES = { auto: 'Auto', balanced: 'Balanced', defensive: 'Defensive', aggressive: 'Aggressive', custom: 'Custom' };
  const PRESET_ABOUT = {
    auto: 'A plan chosen for you from the odds: Aggressive when you are much the stronger, Defensive when you are the weaker, Balanced between. You need give no orders.',
    balanced: 'Infantry in front, archers behind; both go with you. The cavalry waits on a flank and charges when your archers first loose.',
    defensive: 'A tight block. Everyone holds and fights what comes to them, the infantry in a shield wall, or a square if the enemy has horse.',
    aggressive: 'Infantry in a wedge and cavalry forward and charging, archers following you.',
    custom: 'Drag the flags on the map to place each group, and choose each group’s starting order below.',
  };
  const GROUP_NAMES = { infantry: 'Infantry', archer: 'Archers', cavalry: 'Cavalry' };

  /**
   * P9-B4, layer 3: the company's divisions on the Prepare screen, folded away by default. Each division:
   * its captain, formation and facing, and a new name; each troop type: which division it is in; and
   * plans of your own (three, on this device). Every choice is optional: the plan works without them.
   * @param {any} p the preparation state (g.prep) @param {() => void} redo
   */
  function divisionsBox(p, redo) {
    const c = CL.campaign;
    const D = CL.divisions;
    const P = CL.prep;
    const el2 = (tag, props = {}, ...kids) => {
      const n = Object.assign(document.createElement(tag), props);
      n.append(...kids.filter(Boolean));
      return n;
    };
    const select = (label, options, value, onchange, extra = {}) => {
      const sel = el2('select', { ariaLabel: label, onchange: (e) => { onchange(e.target.value); redo(); }, ...extra }, ...options.map(([v, t]) => el2('option', { value: v, textContent: t, selected: v === value })));
      return el2('label', { className: 'divField' }, `${label} `, sel);
    };
    const divs = D.preview(c);
    const caps = D.captains(c);
    const box = el2('details', { className: 'divisions', open: Boolean(p.divisionsOpen), ontoggle: (e) => (p.divisionsOpen = e.target.open) });
    box.append(el2('summary', { textContent: `Divisions (${divs.length}) · captains, formations, your plans` }));
    for (const d of divs) {
      const role = D.roleOf(d.div);
      const capKey = (k) => `${k.kind}:${k.id}`;
      const cur = p.plan.captains?.[d.div];
      box.append(
        el2(
          'div',
          { className: 'divRow' },
          el2('b', { textContent: `${d.name} (${d.soldiers.length})`, style: `color:${D.color(d.div)}` }),
          select('Captain', [['', 'None'], ...caps.map((k) => [capKey(k), k.name])], cur ? capKey(cur) : '', (v) => P.setCaptain(p.plan, d.div, caps.find((k) => capKey(k) === v) || null), { className: 'divCaptain' }),
          select('Formation', D.FORMATIONS[role].map((f) => [f, CL.formations.NAMES[f]]), p.plan.formations?.[d.div] || (d.div === 'infantry' ? p.plan.formation : 'loose') || 'loose', (v) => P.setFormation(p.plan, d.div, v), { className: 'divFormation' }),
          select('Facing', D.FACINGS.map((f) => [f, { right: 'The enemy', up: 'North', down: 'South', left: 'Back' }[f]]), p.plan.facings?.[d.div] || 'right', (v) => P.setFacing(p.plan, d.div, v)),
          el2('label', { className: 'divField' }, 'Name ', el2('input', { className: 'divName', value: d.name, maxLength: 20, ariaLabel: `A name for ${d.name}`, spellcheck: false, autocomplete: 'off', onchange: (e) => { D.rename(c, d.div, e.target.value); CL.save.write(); redo(); } })),
        ),
      );
    }
    // Which division each troop type is in (soldiers one by one: their card on the Party screen).
    const types = [...new Set(CL.party.healthySoldiers().map((s) => s.troop))];
    const moveRow = el2('div', { className: 'divRow' }, el2('b', { textContent: 'Troops' }));
    for (const t of types) {
      const role = CL.content.troop(t).role;
      const options = D.SLOTS.filter((x) => D.roleOf(x) === role || x === role).map((x) => [x, D.name(c, x)]);
      const now = c.divisions?.troops?.[t] || '';
      moveRow.append(select(CL.content.troop(t).name, [['', 'By default'], ...options], now, (v) => {
        D.assign(c, 'troop', t, v || null);
        CL.save.write();
        // The divisions' places again (a new division may now have soldiers), keeping what was chosen for them.
        const kept = { captains: p.plan.captains, formations: p.plan.formations, facings: p.plan.facings, formation: p.plan.formation };
        p.plan = { ...P.plan(p.plan.preset === 'custom' ? 'custom' : p.plan.preset, p.map, { ambush: p.ambush, custom: CL.settings.get('prepCustom') }), ...kept };
      }, { className: 'divTroop' }));
    }
    box.append(moveRow);
    // Plans of your own (the device's).
    const plans = CL.settings.get('prepPlans') || [];
    const planRow = el2('div', { className: 'divRow' }, el2('b', { textContent: 'Your plans' }));
    for (let i = 0; i < P.PLANS_MAX; i++) {
      const saved = plans[i];
      planRow.append(
        el2('button', { type: 'button', textContent: saved ? `Use ${saved.name}` : `Plan ${i + 1}: empty`, disabled: !saved, className: p.plan.plan === i ? 'active' : '', onclick: () => { const q = P.loadPlan(i, p.map, p.ambush); if (q) p.plan = q; redo(); } }),
        el2('button', { type: 'button', textContent: `Save as ${i + 1}`, onclick: () => { P.savePlan(p.plan, p.map, i); redo(); } }),
      );
    }
    box.append(planRow);
    return box;
  }

  /** The fit soldiers by group, for the setup (Mara stands with the hero). */
  function fitByGroup() {
    const out = { infantry: 0, archer: 0, cavalry: 0 };
    for (const s of CL.party.healthySoldiers()) out[CL.content.troop(s.troop).role]++;
    return out;
  }

  /** Attack pressed: the preparation screen, or straight in with the remembered setup. */
  function prepareBattle() {
    const g = CL.game;
    const e = CL.parties.current();
    if (!e) return;
    const map = CL.arena.forEncounter(e.def); // P15-02: the field the battle will be on
    const ambush = Boolean(g.caught && e.hostile);
    const plan = CL.prep.remembered(map, ambush);
    CL.prep.useRemembered(CL.campaign, map); // P11-15: the loadout last chosen on this kind of field
    if (CL.settings.get('prepSkip')) return CL.parties.attack(plan);
    g.prep = { map, plan, ambush, remember: CL.settings.get('prepPreset') !== 'balanced', skip: false, drag: null };
    changeMode('prepare');
  }

  const HIRE_MANY = 5; // P9-B3: the recruiter's "Hire 5"

  /**
   * P9-B3: a detachment's soldiers chosen by troop, five more at a time ("Footman +5 · 10/24"); the
   * draft re-renders through the button helper's redraw. @param {any[]} fit @param {any} draft
   */
  function byTroopPicks(fit, draft) {
    const by = new Map();
    for (const s of fit) {
      if (!by.has(s.troop)) by.set(s.troop, []);
      by.get(s.troop).push(s);
    }
    return [...by.entries()].map(([id, list]) => {
      const chosen = list.filter((s) => draft.soldiers.includes(s.id)).length;
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${CL.content.troop(id).name} +${HIRE_MANY} · ${chosen}/${list.length}`, disabled: chosen === list.length });
      b.dataset.troop = id;
      b.onclick = () => {
        const more = list.filter((s) => !draft.soldiers.includes(s.id)).slice(0, HIRE_MANY).map((s) => s.id);
        draft.soldiers = [...draft.soldiers, ...more];
        renderDetachments();
      };
      return b;
    });
  }

  /**
   * P9-B3: how the company's limit is made up, in words: "8 + Leadership 3 ×5 + renown 4 + 1 officer 10
   * + land 15 + Friendly 2", and the ceiling when it is reached. @param {Campaign} c
   */
  function limitWords(c) {
    const { parts: p, sum } = CL.party.limitParts(c);
    const L = CL.party.LIMIT;
    const officers = p.officers / L.officer;
    const words = [
      `${p.base}`,
      `Leadership ${CL.character.skill('leadership', c)} (${p.leadership})`,
      `renown ${p.renown} (1 per ${L.renownPer})`,
      officers ? `${officers} officer${officers === 1 ? '' : 's'} ${p.officers}` : '',
      p.land ? `land ${p.land}` : '',
      p.friendly ? `Friendly ${p.friendly}` : '',
    ].filter(Boolean);
    return `${words.join(' + ')}${sum > L.ceiling ? `, at most ${L.ceiling}` : ''}`;
  }

  /**
   * P9-B2: how the field is shared ("You: 300, 60 on the field. Them: 200, 40."), or that everyone fits.
   * @param {any} def
   */
  function shareLine(def) {
    const s = CL.combat.fieldShare(def);
    if (s.mine + s.theirs <= CL.combat.BATTLE.activeCap) return `Everyone fits on the field at once (battle size ${CL.combat.BATTLE.activeCap}).`;
    return `You: ${s.mine}, ${s.allies} on the field. Them: ${s.theirs}, ${s.enemies}. The rest step in as men fall.`;
  }

  function renderPrep() {
    const g = CL.game;
    const p = g.prep;
    const e = CL.parties.current();
    if (!p || !e) return;
    const fit = fitByGroup();
    const box = $('#prepPanel');
    const btn = (label, onclick, extra = {}) => Object.assign(document.createElement('button'), { type: 'button', textContent: label, onclick, ...extra });
    const own = fit.infantry + fit.archer + fit.cavalry;
    const odds = CL.parties.autoEstimate(CL.campaign, e).odds;
    const presets = document.createElement('div');
    presets.className = 'prepPresets';
    for (const id of CL.prep.PRESETS) {
      presets.append(
        btn(PRESET_NAMES[id], () => {
          const custom = id === 'custom' && p.plan.preset !== 'custom' ? CL.settings.get('prepCustom') : null;
          p.plan = id === 'custom' && p.plan.preset !== 'custom' && !custom ? { ...p.plan, preset: 'custom' } : CL.prep.plan(id, p.map, { ambush: p.ambush, custom });
          renderPrep();
        }, { className: p.plan.preset === id ? 'active' : '' }),
      );
    }
    const rows = [];
    if (p.plan.preset === 'custom') {
      for (const grp of CL.prep.GROUPS) {
        if (!fit[grp]) continue;
        const row = document.createElement('div');
        row.className = 'prepGroup';
        row.append(Object.assign(document.createElement('span'), { textContent: `${GROUP_NAMES[grp]} (${fit[grp]})` }));
        for (const o of CL.prep.ORDERS) {
          row.append(btn(o[0].toUpperCase() + o.slice(1), () => { CL.prep.setOrder(p.plan, grp, o); renderPrep(); }, { className: p.plan.orders[grp] === o ? 'active' : '' }));
        }
        rows.push(row);
      }
    }
    const check = (label, key) => {
      const l = document.createElement('label');
      l.className = 'setCheck';
      const i = Object.assign(document.createElement('input'), { type: 'checkbox', checked: p[key] });
      i.onchange = () => {
        p[key] = i.checked;
        if (key === 'skip' && i.checked) p.remember = true;
        renderPrep();
      };
      l.append(i, ` ${label}`);
      return l;
    };
    const actions = document.createElement('div');
    actions.className = 'prepActions';
    actions.append(
      btn('Fight', () => {
        if (p.remember || p.skip) CL.prep.remember(p.plan, p.map, p.skip);
        const plan = p.plan;
        g.prep = null;
        CL.parties.attack(plan);
      }, { className: 'primary' }),
      btn(`Simulate · ${Math.round(odds * 100)}%, ${CL.autoresolve.riskWord(odds)}`, () => {
        g.prep = null;
        CL.parties.autoResolve();
      }),
      btn('Back', () => {
        g.prep = null;
        changeMode('encounter');
      }),
    );
    const auto = p.plan.preset === 'auto' && p.plan.auto ? ` (${PRESET_NAMES[p.plan.auto]} for this fight)` : '';
    // P11-15: the enemy as far as the company knows it, the field in words, and what the setup does here.
    const f = foeLines(e, p);
    const here = CL.prep.against(p.plan.preset === 'auto' ? p.plan.auto || 'balanced' : p.plan.preset, f.known, fit);
    box.replaceChildren(
      Object.assign(document.createElement('h2'), { textContent: 'Prepare for battle' }),
      f.foe,
      Object.assign(document.createElement('p'), { className: 'setNote', textContent: `Your ${own} fit soldier${own === 1 ? '' : 's'}${fit.infantry + fit.archer + fit.cavalry ? `: ${CL.prep.GROUPS.filter((x) => fit[x]).map((x) => `${fit[x]} ${GROUP_NAMES[x].toLowerCase()}`).join(', ')}` : ''}.${p.ambush ? ' Ambush! Little room to form up.' : ''}` }),
      ...(e.def.share ? [Object.assign(document.createElement('p'), { id: 'prepShare', className: 'setNote', textContent: shareLine(e.def) })] : []),
      actions, // first, so Fight is always in reach (two taps from the encounter)
      gearLine(), // P11-15: the hero line (loadout, horse, quiver) and the findings for this field
      f.field,
      presets,
      Object.assign(document.createElement('p'), { id: 'prepAbout', className: 'setNote', textContent: `${PRESET_ABOUT[p.plan.preset]}${auto}${here ? ` ${here}` : ''}` }),
      ...rows,
      divisionsBox(p, () => renderPrep()),
      check('Remember this setup', 'remember'),
      check('Skip this screen next time', 'skip'),
    );
  }

  // ---- Market ----

  function tradeAction(fn) {
    const r = fn();
    if (r.ok) CL.save.write();
    else message(r.reason);
    if (widePlace()) CL.wide.keep($('#overlay .modal'), () => {
      renderTrade(r.said);
      refreshRoster(); // the purse at the top
    });
    else renderTrade(r.said);
  }

  const TRADE_TABS = { goods: 'Goods', gear: 'Weapons and armour', horses: 'Horses', sell: 'Sell your gear' };
  /** P17-22: the market in parts on a wide screen, so nothing is far down the page. @param {string[]} stock */
  function tradeTabs(stock) {
    const g = CL.game;
    const wide = widePlace();
    const isHorse = (id) => CL.content.item(id).slot === 'horse';
    $('#tradeTabs').classList.toggle('hidden', !wide);
    $('#tradePick').classList.add('hidden');
    if (!wide) {
      delete $('#tradeScreen').dataset.tab;
      return;
    }
    const has = { goods: true, gear: stock.some((id) => !isHorse(id)), horses: stock.some(isHorse), sell: true };
    if (!has[g.tradeTab]) g.tradeTab = 'goods';
    const tab = g.tradeTab;
    $('#tradeScreen').dataset.tab = tab;
    $('#tradeTabs').replaceChildren(...Object.entries(TRADE_TABS).filter(([id]) => has[id]).map(([id, text]) => {
      const b = el('button', { type: 'button', textContent: text, className: id === tab ? 'active' : '', ariaPressed: String(id === tab), onclick: () => {
        g.tradeTab = id;
        CL.wide.keep($('#overlay .modal'), () => renderTrade());
        $('.townPageBody').scrollTop = 0;
      } });
      b.dataset.tradeTab = id;
      return b;
    }));
    if (tab !== 'gear' && tab !== 'horses') return;
    // What a piece is against yours shows beside the list as you point at it or reach it by key.
    const box = $('#tradePick');
    box.classList.remove('hidden');
    const show = (row) => {
      for (const r of $('#tradeArmoury').children) r.classList.toggle('shown', r === row);
      const notes = [...row.querySelectorAll('.compare, .finding')].map((e) => e.cloneNode(true));
      box.replaceChildren(el('h3', {}, itemIco(row.dataset.item), CL.content.item(row.dataset.item).name), ...(notes.length ? notes : [el('p', { textContent: 'Nothing to compare it with.' })]));
    };
    const rows = [...$('#tradeArmoury').children];
    for (const row of rows) {
      row.classList.toggle('hidden', isHorse(row.dataset.item) !== (tab === 'horses'));
      row.onpointerenter = () => show(row);
      row.onfocus = null;
      row.addEventListener('focusin', () => show(row));
    }
    const at = rows.find((r) => r.contains(document.activeElement)) || rows.find((r) => r.dataset.item === g.tradePick && !r.classList.contains('hidden')) || rows.find((r) => !r.classList.contains('hidden'));
    if (at) show(at);
  }

  /** @param {{ name: string, text: string } | null} [said] a remark on the sale just made (P13-14): the panel covers the message line */
  function renderTrade(said = null) {
    const c = CL.campaign;
    const T = CL.trade;
    const sid = c.world.location;
    const weight = T.cargoWeight(c);
    const cap = T.capacity(c);
    const slow = Math.round((1 - T.loadFactor(c)) * 100);
    $('#tradeHeader').textContent =
      `${CL.count(c.gold, 'crown')} · Cargo ${weight}/${cap} weight${slow ? ` (travel ${slow}% slower)` : ''}`;
    const talk = CL.news.marketTalk(c, sid);
    $('#tradeTalk').textContent = [said ? `${said.name}: “${said.text}”` : '', talk ? `Market talk: ${talk}` : ''].filter(Boolean).join(' ');
    $('#tradeTalk').classList.toggle('hidden', !talk && !said);

    const btn = (label, disabled, onClick) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, disabled });
      b.onclick = onClick;
      return b;
    };
    $('#tradeGoods').replaceChildren(
      ...T.goods().map((g) => {
        const have = c.cargo[g.id] || 0;
        const buyP = T.unitBuyPrice(c, sid, g.id);
        const sellP = T.unitSellPrice(c, sid, g.id);
        const card = Object.assign(document.createElement('div'), { className: 'tradeCard' });
        const word = T.priceWord(T.scarcity(c, sid, g.id));
        const head = Object.assign(document.createElement('div'), { className: 'tradeHead' });
        head.append(
          goodName(g),
          Object.assign(document.createElement('span'), { className: `tag ${word}`, textContent: word }),
        );
        const info = Object.assign(document.createElement('div'), {
          className: 'tradeInfo',
          textContent: `Buy ${buyP} · Sell ${sellP} · You have ${have} (wt ${g.weight} each)`,
        });
        const dear = T.dearWords(c, sid, g.id); // P12-18: where it usually sells well, a short ride away
        if (dear) info.append(document.createElement('br'), Object.assign(document.createElement('small'), { className: 'tradeDear', textContent: `${dear}.` }));
        const row = Object.assign(document.createElement('div'), { className: 'tradeBtns' });
        row.append(
          btn('Buy 1', c.gold < buyP, () => tradeAction(() => T.buy(c, sid, g.id, 1))),
          btn('Buy 5', c.gold < T.quote(c, sid, g.id, 5, 'buy').total, () => tradeAction(() => T.buy(c, sid, g.id, 5))),
          btn('Sell 1', !have, () => tradeAction(() => T.sell(c, sid, g.id, 1))),
          btn(`Sell all`, !have, () => tradeAction(() => T.sell(c, sid, g.id, have))),
        );
        card.append(head, info, row);
        return card;
      }),
    );

    // Armoury: what this place sells, with how it compares to what you're wearing.
    const stock = T.gearStock(sid);
    $('#armouryHead').classList.toggle('hidden', !stock.length);
    $('#tradeArmoury').replaceChildren(
      ...stock.map((id) => {
        const it = CL.content.item(id);
        const price = T.gearBuyPrice(c, id);
        const worn = it.slot ? c.equipment[it.slot] : null;
        const vs = worn ? ` — wearing ${CL.content.item(worn).name}` : it.slot ? ' — slot empty' : '';
        // P11-02: what the gear check finds before you buy. A piece you couldn't use can still be bought,
        // after a second tap that says why.
        const findings = CL.gear.checkItem(c, id);
        const stop = CL.gear.stops(findings) ? findings.find((f) => f.kind === 'incompatible' || f.kind === 'requirement') : null;
        const row = li(`${it.name}${itemSummary(it)}${vs}`, `Buy · ${price}`, null, id);
        const b = row.querySelector('button');
        b.onclick = () => {
          if (stop && !b.dataset.confirm) {
            b.dataset.confirm = '1';
            b.textContent = `Buy anyway · ${price}`;
            message(CL.tips.say(`${stop.text} Tap again to buy it.`));
            return;
          }
          tradeAction(() => T.buyGear(c, sid, id));
          CL.tips.told('wear'); // P17-09: what it pointed at is bought
          if (it.slot) message(`Bought ${it.name} — equip it from Character & gear.`);
        };
        if (it.region) row.append(el('small', { className: 'compare muted', textContent: 'Made here' }));
        if (it.slot === 'weapon') row.append(el('small', { className: 'compare muted', textContent: CL.gear.compare(c, id, c.equipment.weapon) }));
        row.append(...verdictLine(c, id), ...findingRows(findings, 'span'));
        return row;
      }),
    );
    for (const b of document.querySelectorAll('#tradeArmoury button')) {
      const id = stock[[...document.querySelectorAll('#tradeArmoury button')].indexOf(b)];
      b.disabled = c.gold < T.gearBuyPrice(c, id);
    }

    tradeTabs(stock);
    const gear = Object.entries(c.inventory).filter(([id]) => T.gearPrice(c, id) > 0);
    $('#tradeGear').replaceChildren(
      ...(gear.length
        ? gear.map(([id, n]) =>
            li(`${n > 1 ? `${n}× ` : ''}${CL.content.item(id).name}`, `Sell · ${T.gearPrice(c, id)}`, () =>
              tradeAction(() => T.sellGear(c, sid, id)),
            id),
          )
        : [li('Nothing to sell. Equipped gear must be removed first; quest items cannot be sold.')]),
    );
  }

  /** Re-render whichever menu screen is open (after a debug change, equip, etc.). */
  function refresh() {
    const m = CL.game.mode;
    if (m !== 'battle' && m !== 'map') changeMode(m);
  }

  // ---- Character creator ----

  // P12-07: the look being chosen. P17-41: `gender`, a man or a woman: by chance, evenly, until `picked`; `own`, each
  // one's hair, beard and small things while the creator is open, so changing your mind twice changes nothing.
  // P12-08: `strengths`, the creation points placed (the rest are kept for the sheet).
  // P17-04: `placed` once the player has placed them (until then they follow the origin's suggestion), `begin`: how to begin.
  const draft = { origin: 'farmhand', realm: null, gender: 'man', picked: false, own: {}, look: null, gear: false, strengths: {}, placed: false, begin: null };

  // P17-04: the creator's screens: the quick start, then four short steps (an old save without a character: three).
  const STEP_TITLES = { who: 'YOUR KINGDOM AND PAST', look: 'YOUR NAME AND LOOK', strengths: 'YOUR STRENGTHS', begin: 'HOW TO BEGIN' };
  const BEGIN = [
    ['full', 'Show me how to play', 'A rescue that teaches as you go. You can leave the guide at any time.'],
    ['story', 'Just the story', 'The same rescue, without the lessons.'],
    ['skip', 'Skip the opening', 'Begin after the rescue, with the letter and three soldiers.'],
  ];
  const createSteps = () => (CL.game.newGame ? ['quick', 'who', 'look', 'strengths', 'begin'] : ['who', 'look', 'strengths']);
  let createStep = 'quick';

  /** The creator opened from another screen: its first step, with what was chosen before kept. */
  function openCreator() {
    createStep = createSteps()[0];
    draft.own = {};
    if (!draft.picked) setGender(eitherGender());
    draft.begin ||= CL.tips.openingDone() ? 'story' : 'full';
    if (!CL.story.startRealms().includes(draft.realm)) draft.realm = CL.story.recommended().realm;
    if (!draft.placed) draft.strengths = CL.character.suggestedStrengths(draft.origin);
  }

  const eitherGender = () => (Math.random() < 0.5 ? 'man' : 'woman');
  /** P17-41: a man or a woman: the rest of the look stays, an untouched one is the other's default. */
  function setGender(gender) {
    if (draft.gender === gender && draft.look) return;
    const C = CL.character;
    const before = draft.look;
    const plain = !before || C.lookSig(before) === C.lookSig(C.defaultLook(draft.gender));
    if (before) draft.own[draft.gender] = before;
    draft.look = plain && !draft.own[gender] ? C.defaultLook(gender) : C.changeGender(before || C.defaultLook(gender), gender, draft.own[gender]);
    draft.gender = gender;
  }

  /** P17-41: the man and the woman at the top of the look's step: two pictures, built once. */
  function renderGenders() {
    const box = $('#heroGender');
    if (!box.firstChild) {
      box.append(...[['man', 'Man'], ['woman', 'Woman']].map(([id, name]) => {
        const b = choiceButton(name, false, () => {
          draft.picked = true;
          setGender(id);
          renderCreator();
        }, [Object.assign(el('canvas', { className: 'genderPic' }), { ariaHidden: 'true' }), name]);
        b.dataset.gender = id;
        return b;
      }));
      for (const b of box.children) {
        const gender = b.dataset.gender;
        const L = CL.gfx.fig.heroFrom({ name: '', gender, look: CL.character.defaultLook(gender) }, {}, { campaign: null });
        livePortrait(b.firstChild, 64, 64, portraitScale(), (x, again) => CL.gfx.ui.heroPortrait(x, 0, 0, 64, L, { headwear: 'bare', onSettle: again }));
      }
    }
    for (const b of box.children) b.setAttribute('aria-checked', String(b.dataset.gender === draft.gender));
  }

  /** Next (+1) or Back (−1). False at either end: past the last is Begin, before the first the main menu. */
  function creatorGo(by) {
    const steps = createSteps();
    const to = steps[steps.indexOf(createStep) + by];
    if (!to) return false;
    createStep = to;
    changeMode('create');
    return true;
  }

  /** Set the creator's choices and its step at once (the browser tests and the measuring scripts). */
  function setCreator({ step = 'begin', name, ...patch } = {}) {
    if (name !== undefined) $('#heroName').value = name;
    if (patch.strengths) patch.placed = true;
    const { gender, ...rest } = patch;
    Object.assign(draft, rest);
    if (gender) {
      draft.picked = true;
      setGender(gender);
    }
    createStep = step;
    changeMode('create');
  }

  function choiceButton(label, checked, onPick, html) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(checked));
    if (html) b.append(...html);
    else b.textContent = label;
    b.onclick = onPick;
    return b;
  }

  /** P17-04: the captain as they stand, beside every step but the look's own. */
  function renderCreatorSide(who) {
    const look = createStep === 'look';
    $('#createSide').classList.toggle('hidden', look);
    const o = CL.content.get('origins', who.origin);
    $('#createWho').textContent = `${$('#heroName').value.trim() || 'Wanderer'}, ${o.name}`;
    if (look) return;
    const L = CL.gfx.fig.heroFrom({ name: $('#heroName').value, gender: who.gender, look: who.look }, o.kit?.equipment || {}, { campaign: null });
    $('#createPortrait').dataset.gender = who.gender;
    livePortrait($('#createPortrait'), 120, 120, portraitScale(), (x, again) => CL.gfx.ui.heroPortrait(x, 0, 0, 120, L, { onSettle: again }));
  }

  function renderCreator() {
    for (const s of document.querySelectorAll('#createMain [data-step]')) s.classList.toggle('hidden', s.dataset.step !== createStep);
    renderCreatorSteps();
    const quick = createStep === 'quick';
    const best = recommendedChoices();
    renderCreatorSide(quick ? best : { origin: draft.origin, gender: draft.gender, look: draft.look });
    const o = CL.content.get('origins', best.origin);
    $('#quickNote').textContent = `A good first captain: a ${o.name} of ${CL.realm.faction(best.realm).short}. ${o.gain} ${o.days}`;
    $('#beginNote').textContent = 'How would you like to start?';
    $('#beginChoices').classList.toggle('hidden', !quick && createStep !== 'begin');
    $('#beginChoices').replaceChildren(...BEGIN.map(([id, title, words]) => {
      const b = choiceButton(title, draft.begin === id, () => {
        draft.begin = id;
        renderCreator();
        $(`#beginChoices [data-begin="${id}"]`).focus({ preventScroll: true });
      }, [el('b', { textContent: title }), words]);
      b.dataset.begin = id;
      return b;
    }));
  }

  /** The recommended captain (chosen by measurement: `recommended` in data/origins.js), as Begin takes it. */
  function recommendedChoices() {
    const { origin, realm } = CL.story.recommended();
    return { origin, realm, gender: draft.gender, look: CL.character.defaultLook(draft.gender), strengths: CL.character.suggestedStrengths(origin) };
  }

  function renderCreatorSteps() {
    // P10-04: which kingdom you begin in, at a new game: you start in its start town, and the story
    // is told from there.
    const realms = CL.story.startRealms();
    if (!realms.includes(draft.realm)) draft.realm = CL.story.recommended().realm;
    $('#realmPick').classList.toggle('hidden', !(CL.game.newGame && realms.length > 1));
    $('#realmChoices').replaceChildren(
      ...realms.map((id) => {
        const f = CL.realm.faction(id);
        const town = CL.story.startOf(id);
        const b = choiceButton(f.name, draft.realm === id, () => {
          draft.realm = id;
          renderCreator();
        }, [Object.assign(document.createElement('b'), { textContent: f.short }), `from ${town.name}`]);
        b.title = `${f.name}: ${f.description}`;
        return b;
      }),
    );
    const chosen = CL.realm.faction(draft.realm);
    $('#realmNote').textContent = chosen ? `${chosen.fights || ''} ${chosen.name}: ${chosen.description}`.trim() : '';
    // P12-07: Your look: the editor and its preview (in the origin's kit with "Show my gear").
    if (!draft.look) setGender(draft.gender);
    if (createStep === 'look') renderGenders();
    $('#lookEditor').replaceChildren(
      lookEditor({
        look: draft.look,
        gender: draft.gender,
        gear: draft.gear,
        kit: CL.content.get('origins', draft.origin)?.kit?.equipment || {},
        campaign: null,
        brief: true,
        name: () => $('#heroName').value,
        randomise() {
          if (!draft.picked) draft.gender = eitherGender(); // P17-41: either, until you have picked one
          draft.own = {};
          return CL.character.randomLook(draft.gender);
        },
        onChange(look, { gear, live } = {}) {
          draft.look = look;
          if (gear !== undefined) draft.gear = gear;
          if (!live) renderCreator(); // P17-39: never under an open colour picker
        },
      }),
    );
    $('#bgChoices').replaceChildren(
      ...Object.values(CL.content.table('origins')).map((bg) => {
        // P10-05: a short card each (as the kingdoms'); the chosen one's story is in the note below.
        const title = Object.assign(document.createElement('b'), { textContent: bg.name });
        return choiceButton(bg.name, draft.origin === bg.id, () => {
          draft.origin = bg.id;
          if (!draft.placed) draft.strengths = CL.character.suggestedStrengths(bg.id);
          renderCreator();
        }, [title, bg.gain]);
      }),
    );
    const o = CL.content.get('origins', draft.origin);
    const kit = o.kit;
    const gear = Object.values(kit.equipment).map((id) => CL.content.item(id).name);
    // P10-05: an origin's start is its opening quest; its edge is what it keeps.
    const plus = `${CL.content.get('attributes', o.attribute).name}: ${CL.content.get('attributes', o.attribute).effect}. ${CL.content.get('skills', o.skill).name}: ${CL.content.get('skills', o.skill).effect}.`; // P11-03
    $('#createNote').textContent = CL.game.newGame
      ? `${o.days} ${o.description} ${plus} You start with ${CL.count(kit.gold, 'crown')}, ${gear.join(', ')} and ${CL.party.describeItems(kit.items)}.`
      : 'Your gold, soldiers and gear are kept.';
    $('#strengthsEditor').replaceChildren(strengthsEditor(o));
  }

  /**
   * P12-08 (D-P12k): Your strengths: five attribute points to place, each attribute's effect in plain
   * words, − and + a row; any left are kept to spend on the sheet. "Suggested" places the origin's (Q-7).
   * @param {any} o the origin chosen
   */
  function strengthsEditor(o) {
    const C = CL.character;
    const start = (a) => C.BASE_ATTRIBUTE + (o.attribute === a ? 1 : 0);
    draft.strengths = C.cleanStrengths(draft.strengths, Object.fromEntries(C.ATTRIBUTES.map((a) => [a, start(a)])));
    const used = Object.values(draft.strengths).reduce((x, y) => x + y, 0);
    const left = C.CREATION_POINTS - used;
    const set = (a, v) => {
      draft.strengths = { ...draft.strengths, [a]: v };
      if (!v) delete draft.strengths[a];
      draft.placed = true;
      renderCreator();
    };
    const btn = (text, label, disabled, onclick) => {
      const b = el('button', { type: 'button', className: 'strBtn', textContent: text, disabled, onclick });
      b.setAttribute('aria-label', label);
      return b;
    };
    const rows = C.ATTRIBUTES.map((a) => {
      const placed = draft.strengths[a] || 0;
      const value = start(a) + placed;
      const name = C.ATTRIBUTE_NAMES[a];
      const row = el('div', { className: 'strRow' },
        el('b', { className: 'strName', textContent: name }),
        btn('−', `Take a point from ${name}`, !placed, () => set(a, placed - 1)),
        el('span', { className: 'strValue', textContent: String(value) }),
        btn('+', `Put a point in ${name}`, !left || value >= C.MAX_ATTRIBUTE, () => set(a, placed + 1)),
        el('span', { className: 'strEffect', textContent: `${CL.content.get('attributes', a).effect}.${o.attribute === a ? ' (+1 from your origin)' : ''}` }),
      );
      row.dataset.strength = a;
      return row;
    });
    const suggested = C.suggestedStrengths(o.id);
    return el('div', { className: 'strengths' },
      el('p', { id: 'strengthsLeft', className: 'strLeft', textContent: left ? `${left} point${left === 1 ? '' : 's'} to place. Keep any you like: spend them later, under Hero.` : 'All five points placed.' }),
      ...rows,
      el('div', { className: 'row' },
        btn('Suggested', `Suggested for the ${o.name}`, !Object.keys(suggested).length, () => {
          draft.strengths = suggested;
          draft.placed = false;
          renderCreator();
        }),
        btn('Clear', 'Take back every point placed', !used, () => {
          draft.strengths = {};
          draft.placed = true;
          renderCreator();
        }),
      ),
    );
  }

  // ---- Your look (P12-07, D-P12n): one editor for the creator and the character sheet ----

  /** Draw the look's preview: the face large (bare-headed unless "Show my gear") and the whole figure. */
  function drawLook(face, body, L, gear) {
    const k = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));
    // P14-07/08: the face and the figure side by side, by Settings → Art (the painted portrait and the V02
    // figure, or the bust and the original figure); the gear toggle is the same face with or without headwear.
    const painted = CL.gfx.art.style().figures === 'painted';
    livePortrait(face, 120, 120, k, (x, again) => CL.gfx.ui.heroPortrait(x, 0, 0, 120, L, { headwear: gear ? 'worn' : 'bare', onSettle: again }));
    livePortrait(body, 80, 120, k, (x) => {
      CL.gfx.ui.figure(x, 80, 120, gear ? L : { ...L, helmet: null, hat: null }, painted ? { art: 'v02', role: 'hero' } : {});
      return painted ? 'v02' : 'figure';
    });
  }

  /**
   * The look editor: the preview (Show my gear, Randomise, Reset) and a row for each field: the face's
   * named picks and Other, skin, hair and its style, the beard and its colour, the eyes and the cloak;
   * each colour row ends in Custom (any #rrggbb). Every change calls `onChange(look)`; the gear toggle
   * `onChange(look, { gear })`. P17-39: a colour of your own is `onChange(look, { live: 'moving' })` as it
   * moves and `{ live: 'rest' }` once it rests: the editor shows it itself and must not be built again then,
   * since that throws away the field the picker belongs to and closes it (an iPhone's `change` comes at every
   * touch). The cloak's row keeps the id #cloakChoices in the creator.
   */
  let lookMoreOpen = false;
  const COLOUR = { paint: 200, rest: 700 }; // ms: the face follows a moving colour this often; a colour left alone this long is chosen
  function lookEditor({ look, gender, gear, kit, campaign, name, onChange, idPrefix = '', inspection = null, brief = false, randomise = () => CL.character.randomLook(gender) }) {
    const C = CL.character;
    const A = CL.content.table('appearance');
    let L0 = C.sanitizeLook(look, gender); // P17-39: a colour being chosen changes it in place
    const set = (patch) => onChange(C.sanitizeLook({ ...L0, ...patch, face: { ...L0.face, ...(patch.face || {}) } }, gender));
    const swatch = (color) => {
      const s = el('span', { className: 'swatch' });
      s.style.background = color;
      return s;
    };
    const row = (label, id, children) => el('div', { className: 'lookRow' }, el('span', { className: 'lookLabel', textContent: label }), Object.assign(el('div', { className: 'choiceRow lookChoices', id: id || '' }, ...children), { role: 'radiogroup', ariaLabel: label }));
    // A colour row: the palette's swatches, then Custom (the browser's colour input; a bad value keeps the old).
    const colours = (label, field, list, id) => {
      const known = list.some((p) => p.color === L0[field]);
      const custom = el('input', { type: 'color', value: L0[field], className: 'lookCustom', title: `${label}: your own colour`, ariaLabel: `${label}: your own colour` });
      let painting = 0;
      let resting = 0;
      const rest = () => {
        if (!resting) return;
        clearTimeout(resting);
        resting = 0;
        if (custom.isConnected) onChange(L0, { live: 'rest' }); // else another choice came after it, and was kept
      };
      const pick = () => {
        const v = String(custom.value).toLowerCase();
        if (!/^#[0-9a-f]{6}$/.test(v)) {
          message('That colour cannot be used.'); // the previous one is kept
          return;
        }
        if (v === L0[field]) return;
        L0 = C.sanitizeLook({ ...L0, [field]: v }, gender);
        const at = list.findIndex((p) => p.color === v);
        for (const [i, b] of swatches.entries()) b.setAttribute('aria-checked', String(i === at));
        customWrap.classList.toggle('chosen', at < 0);
        if (!painting) {
          painting = setTimeout(() => {
            painting = 0;
            if (custom.isConnected) paint();
          }, COLOUR.paint);
        }
        clearTimeout(resting);
        resting = setTimeout(rest, COLOUR.rest);
        onChange(L0, { live: 'moving' });
      };
      custom.oninput = pick;
      custom.onchange = pick;
      custom.onblur = rest;
      const swatches = list.map((p) => {
        const b = choiceButton(p.name, p.color === L0[field], () => set({ [field]: p.color }), [swatch(p.color)]);
        b.classList.add('swatchBtn');
        b.title = p.name;
        b.setAttribute('aria-label', `${label}: ${p.name}`);
        return b;
      });
      const customWrap = el('label', { className: `lookCustomWrap${known ? '' : ' chosen'}`, title: 'Custom' }, custom, el('span', { textContent: 'Custom' }));
      return row(label, id, [...swatches, customWrap]);
    };
    // The 81 faces the original art draws (P14-01: the face is kept in ids; these are the ids each of the
    // four numbers stands for). A face with other ids (Randomise, later the painted controls) is none of them.
    const face81 = (f) => {
      const o = C.originalOf({ face: f }).face;
      const back = C.sanitizeLook({ face: o }).face;
      return ['shape', 'nose', 'mouth', 'expression'].every((k) => back[k] === f[k]) ? o : null;
    };
    const faceIndex = (f) => {
      const o = face81(f);
      return o ? o.shape + 3 * o.brow + 9 * o.nose + 27 * o.mouth : -1;
    };
    const faceAt = (n) => ({ ...C.sanitizeLook({ face: { shape: n % 3, brow: Math.floor(n / 3) % 3, nose: Math.floor(n / 9) % 3, mouth: Math.floor(n / 27) % 3 } }).face, eyes: L0.face.eyes });
    const named = A.faces.map((p) => faceIndex(C.sanitizeLook({ face: p.face }).face));
    const others = [...Array(81).keys()].filter((n) => !named.includes(n));
    const at = faceIndex(L0.face);
    const other = others.indexOf(at);
    const faces = row('Face', '', [
      ...A.faces.map((p) => choiceButton(p.name, at >= 0 && faceIndex(C.sanitizeLook({ face: p.face }).face) === at, () => set({ face: { ...p.face } }))),
      Object.assign(choiceButton(other >= 0 ? `Other ${other + 1}/${others.length}` : 'Other', other >= 0, () => set({ face: faceAt(others[(other + 1) % others.length]) })), { title: 'Step through the other faces' }),
    ]);
    // P14-08: a choice whose words another row also uses is named for the screen reader with its row's
    // ("Nose: Long", as the colours are "Hair: Red"), so every choice has a name of its own.
    const labelled = (b, label, name) => {
      b.setAttribute('aria-label', `${label}: ${name}`);
      return b;
    };
    const parts = A.faceParts.map((p) =>
      row(p.label, `${idPrefix}look-${p.field}`, p.options.map((o) => labelled(choiceButton(o.name, L0.face[p.field] === o.id, () => set({ face: { [p.field]: o.id } })), p.label, o.name))),
    );
    // Markings: up to C.MAX_MARKINGS, each on or off; when two are chosen the rest wait.
    const marks = L0.markings || [];
    const full = marks.length >= C.MAX_MARKINGS;
    const markings = el('div', { className: 'lookRow' },
      el('span', { className: 'lookLabel', textContent: `Markings (up to ${C.MAX_MARKINGS})` }),
      Object.assign(el('div', { className: 'choiceRow lookChoices', id: `${idPrefix}look-markings` },
        ...A.markings.map((m) => {
          const on = marks.includes(m.id);
          const b = el('button', { type: 'button', textContent: m.name, disabled: !on && full });
          b.setAttribute('role', 'checkbox');
          b.setAttribute('aria-checked', String(on));
          b.setAttribute('aria-label', `Marking: ${m.name}`);
          if (!on && full) b.title = `Two at most: take one off first`;
          b.onclick = () => set({ markings: on ? marks.filter((x) => x !== m.id) : [...marks, m.id] });
          return b;
        })), { role: 'group', ariaLabel: 'Markings' }),
    );
    // P17-40: earrings, a ribbon, a comb: offered to women, each on or off.
    const worn = L0.ornaments || [];
    const things = C.offered('ornaments', gender);
    const ornaments = things.length > 0 && el('div', { className: 'lookRow' },
      el('span', { className: 'lookLabel', textContent: 'Small things' }),
      Object.assign(el('div', { className: 'choiceRow lookChoices', id: `${idPrefix}look-ornaments` },
        ...things.map((o) => {
          const on = worn.includes(o.id);
          const b = el('button', { type: 'button', textContent: o.name });
          b.setAttribute('role', 'checkbox');
          b.setAttribute('aria-checked', String(on));
          b.onclick = () => set({ ornaments: on ? worn.filter((x) => x !== o.id) : [...worn, o.id] });
          return b;
        })), { role: 'group', ariaLabel: 'Small things' }),
    );
    // The preview.
    const face = el('canvas', { className: 'lookFace', id: `${idPrefix}lookFace` });
    face.setAttribute('aria-hidden', 'true');
    const body = el('canvas', { className: 'lookBody', id: `${idPrefix}heroPreview` });
    body.setAttribute('aria-hidden', 'true');
    const paint = () => {
      if (!inspection) return drawLook(face, body, CL.gfx.fig.heroFrom({ name: name?.(), gender, look: L0 }, gear ? kit : {}, { campaign }), gear);
      const { original, baseline, role, wear, facing, faces, fit, guides } = inspection;
      const L = { ...original, ...C.originalOf(L0), contract: L0, skin: L0.skin, hair: L0.hair, eyes: L0.eyes, beard: L0.beard };
      if (L0.cloak !== baseline.cloak) L.cloak = L0.cloak;
      if (wear !== 'worn') {
        L.helmet = wear === 'none' || ['crown', 'circlet', 'veil-circlet'].includes(wear) ? null : wear;
        L.hat = null;
        L.crown = ['crown', 'circlet', 'veil-circlet'].includes(wear) ? wear : null;
      }
      const k = portraitScale();
      livePortrait(face, 120, 120, k, (ctx, onSettle) => CL.gfx.portrait.draw(ctx, 0, 0, 120, L, { role, faces, fit, guides, onSettle }));
      livePortrait(body, 80, 120, k, (ctx) => {
        CL.gfx.ui.figure(ctx, 80, 120, L, {
          face: facing, reduced: true, art: 'v02', role, spriteBeardFit: fit, spriteScalpFit: fit,
          showBeardAnchors: guides === 'beard', showHairAnchors: guides === 'hair', showHeadwearAnchors: guides === 'headwear',
        });
        return 'v02';
      });
    };
    paint();
    const gearBox = el('input', { type: 'checkbox', checked: Boolean(gear), id: `${idPrefix}lookGear` });
    gearBox.onchange = () => onChange(L0, { gear: gearBox.checked });
    const preview = el('div', { className: 'lookPreview' },
      el('div', { className: 'lookPics' }, face, body),
      !inspection && el('label', { className: 'lookGear' }, gearBox, ' Show my gear'),
      el('div', { className: 'row lookButtons' },
        Object.assign(el('button', { type: 'button', id: `${idPrefix}lookRandom`, textContent: 'Randomise', title: 'A look at random (only the look)' }), { onclick: () => onChange(randomise()) }),
        Object.assign(el('button', { type: 'button', id: `${idPrefix}lookReset`, textContent: 'Reset', title: inspection ? 'Back to the character’s appearance' : 'Back to the default look' }), { onclick: () => onChange(inspection?.baseline || C.defaultLook(gender)) }),
      ),
    );
    // P17-41: a man's or a woman's list, and what this one wears already (the character inspector: anyone).
    const list = (field, now) => A[field].filter((x) => x.id === now || C.offered(field, gender).includes(x));
    const beards = list('beards', L0.beardStyle);
    // P17-04: in the creator the choices that show most come first, the rest behind one more tap.
    const short = brief && [faces, colours('Skin', 'skin', A.skin), colours('Hair', 'hair', A.hair), colours('Cloak', 'cloak', A.cloak, 'cloakChoices')];
    const more = short && el('details', { className: 'lookMore', open: lookMoreOpen }, el('summary', { textContent: 'More of your look' }));
    if (more) more.ontoggle = () => (lookMoreOpen = more.open);
    const fields = el('div', { className: 'lookFields' },
      ...(short || [faces]),
      more,
      ...parts,
      markings,
      brief ? null : colours('Skin', 'skin', A.skin),
      brief ? null : colours('Hair', 'hair', A.hair),
      row('Hair style', `${idPrefix}look-hairStyle`, list('hairStyles', L0.hairStyle).map((s) => choiceButton(s.name, L0.hairStyle === s.id, () => set({ hairStyle: s.id })))),
      ornaments || null,
      beards.length > 1 ? row('Beard', `${idPrefix}look-beard`, beards.map((s) => choiceButton(s.name, L0.beardStyle === s.id, () => set({ beardStyle: s.id })))) : null,
      L0.beardStyle !== 'clean' ? colours('Beard colour', 'beard', A.hair) : null,
      colours('Eyes', 'eyes', A.eyes),
      brief ? null : colours('Cloak', 'cloak', A.cloak, idPrefix ? '' : 'cloakChoices'),
    );
    if (more) more.append(...[...fields.children].slice([...fields.children].indexOf(more) + 1));
    return el('div', { className: 'lookArea' }, preview, fields);
  }

  const PORTRAIT_STYLES = [
    ['studies', 'Painted'],
    ['modular', 'Modular painted'],
    ['drawn', 'Code-drawn'],
  ];
  let inspectCharacters = false;

  function artSelect(label, choices, value, change) {
    const select = el('select', { ariaLabel: label }, ...choices.map(([id, name]) => el('option', { value: id, textContent: name })));
    select.value = value;
    select.onchange = () => change(select.value);
    return el('label', {}, label, ' ', select);
  }

  function appearanceDialog(title) {
    const dialog = el('dialog', { className: 'appearanceInspector' });
    dialog.setAttribute('aria-labelledby', title.id);
    dialog.append(el('div', { className: 'appearanceInspectorHead' }, title,
      el('button', { type: 'button', textContent: 'Close', onclick: () => dialog.close() })));
    // Keep game shortcuts from handling keys pressed in the preview, including Tab and Escape.
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    return dialog;
  }

  function openAppearanceDirectory() {
    const entries = CL.debugTools.appearanceEntries();
    if (CL.game.mode === 'talk' && CL.game.talk?.npc) {
      const npc = CL.game.talk.npc;
      const { look, role } = talkAppearance(npc);
      if (look) entries.unshift({ name: npc.name, group: 'Current conversation', detail: 'Current speaker', look: () => look, role });
    }
    const battle = entries.some((entry) => entry.group === 'Current battle');
    const groups = [...new Set(entries.map((entry) => entry.group))];
    const search = el('input', { type: 'search', placeholder: 'Name, role or town' });
    const results = el('ul', { className: 'appearanceResults' });
    const status = el('p', { role: 'status' });
    const more = el('button', { type: 'button', textContent: 'Show more' });
    const dialog = appearanceDialog(el('h2', { id: 'appearanceDirectoryTitle', textContent: 'Browse characters' }));
    let category = battle ? 'Current battle' : '';
    const batch = 40;
    let limit = batch;

    function render() {
      const query = search.value.trim().toLocaleLowerCase();
      const matches = entries.filter(({ name, group, detail }) => (
        (!category || group === category) && `${name} ${group} ${detail}`.toLocaleLowerCase().includes(query)
      ));
      status.textContent = matches.length ? `${Math.min(matches.length, limit)} of ${matches.length} characters`
        : entries.length ? 'No matching characters.' : 'Start or load a campaign to browse characters.';
      more.classList.toggle('hidden', matches.length <= limit);
      results.replaceChildren(...matches.slice(0, limit).map((entry) => (
        el('li', {}, el('button', { type: 'button', onclick: () => {
          const look = entry.look();
          openAppearanceInspector(entry.name, look, entry.role || look.paintedRole);
        } }, el('strong', { textContent: entry.name }), el('small', { textContent: entry.detail || entry.group })))
      )));
    }
    function filter() {
      limit = batch;
      render();
    }
    search.oninput = filter;
    more.onclick = () => {
      limit += batch;
      render();
      results.children[limit - batch]?.querySelector('button').focus();
    };
    dialog.append(
      el('div', { className: 'appearanceTools' },
        el('label', {}, 'Find a character', search),
        artSelect('Group', [['', 'All characters'], ...groups.map((group) => [group, group])], category, (value) => {
          category = value;
          filter();
        })),
      status, results, more,
    );
    render();
    dialog.showModal();
    if (battle && !CL.game.paused) {
      setPaused(true, 'character inspection');
      dialog.addEventListener('close', () => setPaused(false, 'character inspection'), { once: true });
    }
  }

  function openAppearanceInspector(name, original, role) {
    const gender = original.female ? 'woman' : 'man';
    const G = CL.gfx;
    const F = G.fig.features(original);
    const baseline = CL.character.sanitizeLook({ ...original, ...G.fig.contractOf(original), beard: F.beard, eyes: F.eyes }, gender);
    const initial = { wear: 'worn', facing: 'down', faces: G.portrait.faces, fit: true, guides: '' };
    const inspection = { original, baseline, role, ...initial };
    let look = baseline;
    const title = el('h2', { id: 'inspectAppearanceTitle', textContent: name });
    const dialog = appearanceDialog(title);
    const controls = el('div', { className: 'appearanceTools' });
    const editor = el('div');
    const originalWear = G.portrait.covering(original)?.wear || 'none';
    const wearChoices = [['worn', `Original · ${originalWear}`], ['none', 'None'], ...G.v02.GEAR.map((id) => [id, id.replaceAll('-', ' ')])];
    function render() {
      editor.replaceChildren(
        lookEditor({
          look,
          gender,
          idPrefix: 'inspect-',
          inspection,
          onChange: (next, { live } = {}) => {
            if (live) {
              look = next;
              return;
            }
            if (next === baseline) {
              Object.assign(inspection, initial);
              renderControls();
            }
            look = next;
            render();
          },
        }),
      );
    }
    function renderControls() {
      const pick = (label, key, choices, convert = (v) => v) =>
        artSelect(label, choices, String(inspection[key]), (value) => {
          inspection[key] = convert(value);
          render();
        });
      controls.replaceChildren(
        pick('Headwear', 'wear', wearChoices),
        pick('Sprite facing', 'facing', [
          ['down', 'Front'],
          ['left', 'Left'],
          ['right', 'Right'],
          ['up', 'Back'],
        ]),
        pick('Portrait style', 'faces', PORTRAIT_STYLES),
        pick(
          'Attachment fit',
          'fit',
          [
            ['true', 'Landmarks'],
            ['false', 'Fixed placement'],
          ],
          (value) => value === 'true',
        ),
        pick('Attachment guides', 'guides', [
          ['', 'Hidden'],
          ['beard', 'Beard'],
          ['hair', 'Hair'],
          ['headwear', 'Headwear'],
        ]),
      );
    }
    dialog.append(
      el('p', { textContent: 'Appearance preview. Changes are temporary.' }),
      controls,
      editor,
    );
    renderControls();
    render();
    dialog.showModal();
  }

  function creatorChoices() {
    // CL.game.plainStart (debug, and the browser tests): the bare start, without the opening quest.
    const who = createStep === 'quick' ? recommendedChoices()
      : { gender: draft.gender, look: draft.look, origin: draft.origin, realm: draft.realm, strengths: { ...draft.strengths } };
    return { ...who, name: $('#heroName').value, plain: Boolean(CL.game.plainStart), skip: draft.begin === 'skip', guide: draft.begin === 'story' ? 'story' : 'full' };
  }

  // ---- Character sheet ----

  /** P11-04: an item's icon, drawn in code, named in words for a screen reader (none for goods). */
  function itemIco(id) {
    const ic = id ? CL.gfx.ui.itemIcon(id) : null;
    return ic ? el('span', { className: `ico itemIco ico-${ic.name}`, role: 'img', ariaLabel: ic.label, title: ic.label }) : null;
  }

  /** P11-04: an element with an item's icon in front. */
  function withIco(node, id) {
    const ic = itemIco(id);
    if (ic) node.prepend(ic);
    return node;
  }

  /** A row: its words (after an item's icon, when `itemId` names one), and a button. */
  function li(text, buttonLabel, onClick, itemId = null) {
    const row = document.createElement('li');
    const words = Object.assign(document.createElement('span'), { textContent: text });
    const ic = itemIco(itemId);
    if (ic) words.prepend(ic);
    row.append(words);
    if (itemId) row.dataset.item = itemId;
    if (buttonLabel) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: buttonLabel });
      b.onclick = onClick;
      row.append(b);
    }
    return row;
  }

  function itemSummary(it) {
    const s = it.stats;
    const bits = [];
    if (s.damage) bits.push(`${s.damage} dmg`);
    if (s.armor) bits.push(`+${s.armor} armor`);
    if (s.block) bits.push('can block');
    if (s.travel) bits.push(`+${Math.round(s.travel * 100)}% travel`);
    for (const k of Object.keys(CL.content.table('skills'))) if (s[k]) bits.push(`+${s[k]} ${CL.content.get('skills', k).name}`);
    if (s.food) bits.push(`${s.food} ${s.food === 1 ? 'day’s' : 'days’'} food`);
    return bits.length ? ` (${bits.join(', ')})` : '';
  }

  /** The companion's card on the Party sheet: her numbers, her gear, and what you can give her. */
  /** A companion's portrait (P10-G5), in their own look. */
  function companionPic(id) {
    if (!CL.content.table('companions')[id]) return document.createTextNode('');
    const img = Object.assign(document.createElement('img'), { className: 'portrait small companionPic', alt: '' });
    return faceImg(img, CL.gfx.fig.companionLook(id, companySide()), FACE.companion[0], { lazy: true }); // P14-10
  }

  function renderCompanion() {
    const c = CL.campaign;
    const M = CL.companion;
    const m = M.get(c);
    const others = CL.retinue.list(c);
    $('#companionHead').classList.toggle('hidden', !m && !others.length);
    $('#sheetCompanion').classList.toggle('hidden', !m && !others.length);
    const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || '' });
    // P13-09: talk to any companion here; the button says when they have something new to say.
    const talkBtn = (id, name) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'companionTalk', textContent: `Talk to ${name}${CL.story.hasNews(id, c) ? ` · ${CL.story.NEWS_WORDS.toLowerCase()}` : ''}` });
      b.dataset.talk = id;
      b.onclick = () => {
        talkTo(id);
        CL.save.write();
      };
      return b;
    };
    const retinueRows = others.map((r) => {
      const R = CL.retinue;
      const rd = R.def(r.id);
      const rs = R.combat(r);
      const where = r.detached ? 'leading a patrol' : r.woundedUntil !== null ? `wounded — back in ${Math.max(0, r.woundedUntil - c.day).toFixed(1)} days` : 'fit to fight';
      const lend = Object.entries(rd.skills || {})
        .map(([k, n]) => `+${n} ${CL.content.get('skills', k).name}`)
        .join(', ');
      const card = el('div');
      card.className = 'retinueCard';
      card.dataset.companion = r.id;
      card.append(companionPic(r.id));
      card.append(
        el('p', `${rd.name}, ${rd.title} · ${R.mood(r)} (${r.loyalty}) · ${where} · HP ${rs.hp} · Damage ${Math.round(rs.damage * 10) / 10} · Armor ${rs.armor}${lend ? ` · ${lend} while fit` : ''} · ${CL.count(rd.wage, 'crown')} a week`),
        el('p', `Cares about: ${rd.motive}${r.loyalty < R.WARN_BELOW && r.why ? `. Unhappy: ${R.REASONS[r.why] || r.why}` : ''}`),
      );
      if (!r.detached) card.append(talkBtn(r.id, rd.name)); // P13-09
      return card;
    });
    if (!m) {
      $('#sheetCompanion').replaceChildren(...retinueRows);
      return;
    }
    const d = M.def(m.id);
    const s = M.combat(c);
    const btn = (label, onClick) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
      b.onclick = () => {
        onClick();
        CL.save.write();
        renderSheet();
      };
      return b;
    };
    const status = m.away ? 'scouting ahead' : M.fit(c) ? 'fit to fight' : `wounded — back in ${Math.max(0, m.woundedUntil - c.day).toFixed(1)} days`;
    const bonus = Object.entries(d.skills || {})
      .map(([k, n]) => `+${n} ${CL.content.get('skills', k).name}`)
      .join(', ');
    const rows = [companionPic(m.id), el('p', `${d.name}, ${d.title} · ${status} · HP ${s.hp} · Damage ${Math.round(s.damage * 10) / 10} · Armor ${s.armor}${bonus ? ` · ${bonus} while fit` : ''}`)];
    for (const slot of d.gearSlots) {
      const id = m.equipment[slot];
      const row = el('div', `${CL.character.SLOT_NAMES[slot]}: ${id ? CL.content.item(id).name + itemSummary(CL.content.item(id)) : '—'}`);
      row.className = 'statLine';
      if (id) row.append(btn('Take back', () => M.takeBack(c, slot)));
      for (const [pid] of Object.entries(c.inventory)) {
        const it = CL.content.item(pid);
        if (it.slot === slot) row.append(btn(`Give ${it.name}`, () => M.give(c, pid)));
      }
      rows.push(row);
    }
    if (!m.away && !m.detached) rows.push(talkBtn(m.id, d.name));
    $('#sheetCompanion').replaceChildren(...rows, ...retinueRows);
  }

  /** P11-06: the load you carry, its band in words, and a bar to the capacity (a mark at heavy). */
  const BAND_WORDS = { light: 'light', medium: 'medium', heavy: 'heavy: slower', overloaded: 'too heavy: much slower' };
  function loadStat(c) {
    const e = CL.profile.encumbrance(c, c.equipment);
    const share = Math.min(1, e.load / (e.capacity * 1.4));
    const bar = el('span', { className: `loadBar load-${e.band.id}`, role: 'img', ariaLabel: `Load ${e.load} of ${Math.round(e.capacity)}, ${BAND_WORDS[e.band.id]}` }, Object.assign(document.createElement('span'), { style: `width:${Math.round(share * 100)}%` }));
    return el('div', { className: 'loadStat' }, el('span', { className: 'ico ico-boot' }), 'Load', el('b', { textContent: `${e.load} / ${Math.round(e.capacity)} · ${BAND_WORDS[e.band.id]}` }), bar);
  }

  /** P11-03: "Your points would unlock: War Mace (Strength 6)", or '' when they unlock nothing you have. */
  function unlockWords(c) {
    const u = CL.gear.unlocks(c);
    return u.length ? `Your points would unlock: ${u.map((x) => `${CL.content.item(x.item).name} (${x.needs})`).join(', ')}` : '';
  }

  /**
   * P11-03: what each attribute and skill does, folded away (data/character.js `effect`); P12-09: with its
   * real effect at your rank and the next ("Strength 3: 84 health, carry 14.2; at 4: …").
   */
  function statHelp() {
    const rows = [...Object.values(CL.content.table('attributes')), ...Object.values(CL.content.table('skills'))].map((s) => {
      const now = CL.character.rankWords(s.id);
      return el('li', { id: `statHelp_${s.id}` }, el('b', { textContent: `${s.name}: ` }), `${s.effect}.`, now ? el('span', { className: 'statNow', textContent: `${now}.` }) : '');
    });
    return el('details', { className: 'statHelp' }, el('summary', { textContent: 'What each attribute and skill does' }), el('ul', {}, ...rows));
  }

  let sheetGear = false; // P12-07: the Appearance preview in your gear or bare-headed
  /** P12-07: the sheet's Appearance: the same editor as the creator; a change is free and shows at once. */
  function renderSheetLook() {
    const c = CL.campaign;
    const ch = c.character;
    $('#sheetLookEditor').replaceChildren(
      lookEditor({
        look: ch.look,
        gender: ch.gender,
        gear: sheetGear,
        kit: c.equipment,
        campaign: c,
        name: () => ch.name,
        idPrefix: 'sheet',
        onChange(look, { gear, live } = {}) {
          if (gear !== undefined) sheetGear = gear;
          else {
            CL.character.setLook(look, c);
            if (live === 'moving') return; // P17-39: saved once the colour rests
            CL.save.write();
            CL.diag.log('info', 'Look changed', { sig: CL.character.lookSig(c.character.look) });
          }
          if (live) return $('#sheetStats .heroPortrait')?.replaceWith(sheetPortrait(c));
          renderSheet();
        },
      }),
    );
  }

  /** The hero's page's own portrait: painted by Settings → Art (the bust while its records load), in the kit's helmet (P14-07). */
  function sheetPortrait(c) {
    const heroL = heroPortraitLook(c);
    const portrait = livePortrait(document.createElement('canvas'), 64, 80, portraitScale(), (x, again) => CL.gfx.ui.heroPortrait(x, -8, 0, 80, heroL, { onSettle: again }));
    portrait.className = 'heroPortrait';
    portrait.setAttribute('role', 'img');
    portrait.setAttribute('aria-label', `Portrait of ${c.character.name}`);
    portrait.dataset.sig = heroL.sig || ''; // P11-04: the kit it is drawn in (a test hook, and nothing else reads it)
    portrait.dataset.look = heroL.lookSig || ''; // P12-07: and the look (a test hook too)
    return portrait;
  }

  /** P17-22: the hero's page again, with the focus and the lists where they were. */
  function renderSheet() {
    if (CL.wide.isWide()) CL.wide.keep($('#overlay .modal'), drawSheet);
    else drawSheet();
  }
  function drawSheet() {
    const c = CL.campaign;
    const C = CL.character;
    renderSheetLook();
    const hero = C.heroCombat();
    const stats = $('#sheetStats');
    const line = (parts) => {
      const d = Object.assign(document.createElement('div'), { className: 'statLine' });
      d.append(...parts.map((t) => Object.assign(document.createElement('span'), { textContent: t })));
      return d;
    };
    const ch = c.character;
    // A stat with a "+" button while there are points to spend.
    const spendable = (label, canSpend, onSpend) => {
      const span = Object.assign(document.createElement('span'), { textContent: label });
      if (canSpend) {
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'plus', textContent: '+' });
        b.setAttribute('aria-label', `Raise ${label}`);
        b.onclick = () => {
          onSpend();
          CL.save.write();
          renderSheet();
        };
        span.append(b);
      }
      return span;
    };
    const spendLine = (parts) => {
      const d = Object.assign(document.createElement('div'), { className: 'statLine spendLine' });
      d.append(...parts);
      return d;
    };
    const next = C.xpToNext(ch.level);
    const points = [
      ch.skillPoints ? `${ch.skillPoints} skill point${ch.skillPoints > 1 ? 's' : ''} to spend` : '',
      ch.attributePoints ? `${ch.attributePoints} attribute point${ch.attributePoints > 1 ? 's' : ''} to spend` : '',
    ].filter(Boolean);
    const cap = CL.party.partyCap(c);
    // P10-08 (reference 04): a framed portrait, the name, level and origin, the road to the next level.
    // P10-G5: the hero's portrait, drawn by the art kit from the creator's choices and what they carry.
    const origin = CL.content.get('origins', ch.origin);
    const toNext = ch.level >= C.MAX_LEVEL ? 1 : ch.xp / next;
    const card = el('div', { className: 'heroCard' },
      el('div', { className: 'frame' }, sheetPortrait(c)),
      el('div', { className: 'who' },
        el('b', { textContent: ch.name }),
        el('i', { textContent: `Level ${ch.level} ${origin?.name || ''}` }),
        el('div', { className: 'xpBar' }, Object.assign(document.createElement('span'), { style: `width:${Math.round(toNext * 100)}%` })),
        el('div', { className: 'xpText', textContent: ch.level >= C.MAX_LEVEL ? 'Highest level' : `${ch.xp} / ${next} XP` }),
      ),
    );
    const stat = (icon, label, value) => el('div', {}, el('span', { className: `ico ico-${icon}` }), label, el('b', { textContent: String(value) }));
    const grid = el('div', { className: 'statGrid' },
      stat('heart', 'Health', hero.hp),
      stat('sword', 'Damage', Math.round(hero.damage * 10) / 10),
      stat('shield', 'Armour', `${hero.armor}${hero.canBlock ? '' : ' · no block'}`),
      stat('boot', 'Travel', `${CL.world.paceOf(null, c).toFixed(1)} an hour`), // P12-11: your speed on open grass, as you move
      loadStat(c),
      stat('people', 'Company', `${CL.party.headcount(c)} / ${cap}`),
      stat('star', 'Renown', c.renown),
      stat('coin', 'Crowns', c.gold),
    );
    // P17-22: three parts, so a wide screen can give each its own place.
    stats.replaceChildren(el('div', { className: 'sheetCore' },
      card,
      grid,
      Object.assign(line(points), { className: 'statLine pointsLine' }),
      spendLine(
        C.ATTRIBUTES.map((a) =>
          spendable(`${C.ATTRIBUTE_NAMES[a]} ${C.attribute(a)}`, ch.attributePoints > 0 && C.attribute(a) < C.MAX_ATTRIBUTE, () =>
            C.spendAttribute(a),
          ),
        ),
      ),
      spendLine(
        Object.values(CL.content.table('skills')).map((sk) =>
          spendable(`${sk.name} ${C.skill(sk.id)}`, ch.skillPoints > 0 && ch.skills[sk.id] < C.MAX_SKILL, () => C.spendSkill(sk.id)),
        ),
      ),
      // P11-03: what the points you have would let you use, of the gear you have (Guided).
      line(unlockWords(c) ? [unlockWords(c)] : [])),
      statHelp(),
      el('div', { className: 'sheetRealms' }, line([
        `Company size ${CL.party.headcount(c)}/${cap} (${limitWords(c)})`,
      ]),
      line(
        CL.realm.kingdoms().map((f) => {
          const st = CL.realm.standing(c, f.id);
          return `${f.name}: ${CL.realm.STANDING_LABEL[st]} (${CL.realm.score(c, f.id)})`;
        }),
      ),
      el('div', { className: 'statLine' }, ...supplyParts(c))),
    );
    renderTroops();
    renderCompanion();
    const after = () => {
      CL.save.write();
      renderSheet();
    };
    // P11-02: the slots (a second weapon and a quiver among them), the loadout a battle starts with,
    // and what the gear check finds, in words with a mark for each kind.
    const G = CL.gear;
    const starts = G.bestLoadout(c);
    const wide = wideHero();
    $('#sheetEquip').replaceChildren(
      ...C.SLOTS.filter((slot) => slot !== 'ammo' || c.equipment.ammo).map((slot) => {
        const id = c.equipment[slot];
        const it = id ? CL.content.item(id) : null;
        if (wide) return wornSlot(slot, it, () => { C.unequip(slot); after(); });
        return li(`${C.SLOT_NAMES[slot]}: ${it ? it.name + itemSummary(it) : '—'}`, it ? 'Remove' : null, () => {
          C.unequip(slot);
          after();
        }, id);
      }),
      loadoutRow(c, starts, after),
    );
    $('#sheetFindings').replaceChildren(...findingRows(G.checkAll(c))); // full width: two lines at most
    const pack = Object.entries(c.inventory);
    $('#sheetPick').classList.toggle('hidden', !wide);
    if (wide) {
      $('#sheetEquip').append(el('li', { className: 'wornFigure' }, heroFigure(c)));
      heroTabs();
      return packCells(c, pack, after);
    }
    $('#sheetPack').replaceChildren(
      ...(pack.length
        ? pack.map(([id, n]) => {
            const it = CL.content.item(id);
            const equippable = it.slot && C.SLOTS.includes(it.slot);
            const row = li(`${n > 1 ? `${n}× ` : ''}${it.name}${itemSummary(it)}`, equippable ? 'Equip' : null, () => {
              C.equip(id);
              after();
            }, id);
            if (it.slot === 'weapon') {
              // A weapon can also be carried second; the compare line says how it differs from yours.
              row.append(el('button', { type: 'button', className: 'carrySecond', textContent: 'Carry second', onclick: () => C.equip(id, c, 'weapon2') && after() }));
              row.append(el('small', { className: 'compare muted', textContent: G.compare(c, id, c.equipment.weapon) }));
              row.append(...findingRows(G.checkItem(c, id), 'span'));
            }
            row.append(...verdictLine(c, id));
            return row;
          })
        : [li('Empty')]),
    );
  }

  // ---- P17-22: the hero's page on a wide screen: tabs, the gear round the hero, the pack beside it ----

  const HERO_TABS = { gear: 'Gear', skills: 'What skills do', realms: 'Realms and company', companions: 'Companions', look: 'Appearance' };
  function heroTabs() {
    const g = CL.game;
    const none = $('#sheetCompanion').classList.contains('hidden');
    if (!HERO_TABS[g.sheetTab] || (none && g.sheetTab === 'companions')) g.sheetTab = 'gear';
    $('#sheet').dataset.tab = g.sheetTab;
    $('#sheetLook').open = g.sheetTab === 'look' || $('#sheetLook').open;
    if (g.sheetTab === 'skills') $('#sheetStats .statHelp').open = true;
    $('#wideBar').replaceChildren(...Object.entries(HERO_TABS).filter(([id]) => id !== 'companions' || !none).map(([id, text]) => {
      const b = el('button', { type: 'button', textContent: text, ariaPressed: String(id === g.sheetTab), className: id === g.sheetTab ? 'active' : '', onclick: () => {
        g.sheetTab = id;
        renderSheet();
      } });
      b.dataset.sheetTab = id;
      return b;
    }));
  }

  /** A slot round the figure: what is worn there, and Remove. */
  function wornSlot(slot, it, remove) {
    const row = el('li', { className: `wornSlot worn-${slot}${it ? '' : ' empty'}` },
      itemIco(it?.id),
      el('span', {}, el('small', { textContent: `${CL.character.SLOT_NAMES[slot]}: ` }), el('b', { textContent: it ? it.name : '—' }), it ? el('small', { textContent: itemSummary(it) }) : null),
      it ? el('button', { type: 'button', textContent: 'Remove', ariaLabel: `Remove ${it.name}`, onclick: remove }) : null);
    row.dataset.slot = slot;
    if (it) row.dataset.item = it.id;
    return row;
  }

  /** The hero from head to foot, in what they wear. */
  function heroFigure(c) {
    const cv = el('canvas', { className: 'wornHero', ariaHidden: 'true' });
    const L = heroPortraitLook(c);
    const painted = CL.gfx.art.style().figures === 'painted';
    return livePortrait(cv, 170, 240, Math.max(2, portraitScale()), (x) => {
      CL.gfx.ui.figure(x, 170, 240, L, painted ? { art: 'v02', role: 'hero' } : {});
      return painted ? 'v02' : 'figure';
    });
  }

  /** Better (▲), worse (▼) or both, of a piece in the pack against what is worn; '' when there is nothing to say. */
  function packMark(c, id) {
    const it = CL.content.item(id);
    if (!it.slot) return '';
    if (CL.gear.stops(CL.gear.checkItem(c, id))) return '✕';
    if (it.slot === 'weapon') {
      const words = CL.gear.compare(c, id, c.equipment.weapon);
      return `${words.includes('▲') ? '▲' : ''}${words.includes('▼') ? '▼' : ''}`;
    }
    return { Better: '▲', Worse: '▼' }[CL.gear.verdict(c, id)?.word] || '';
  }
  const MARK_WORDS = { '▲': 'better', '▼': 'worse', '▲▼': 'better and worse', '✕': 'you cannot use it yet' };

  /** The pack as a grid of pieces, with the chosen one (or the one pointed at) compared under it. */
  function packCells(c, pack, after) {
    const g = CL.game;
    const can = (id) => Boolean(CL.content.item(id).slot && CL.character.SLOTS.includes(CL.content.item(id).slot));
    if (!c.inventory[g.sheetPick]) g.sheetPick = (pack.find(([id]) => can(id)) || pack[0])?.[0] || null;
    const list = $('#sheetPack');
    const show = (id) => {
      $('#sheetPick').replaceChildren(...pickParts(c, id, can(id), after));
      for (const e of $('#sheetEquip').children) e.classList.toggle('against', Boolean(id && e.dataset.item && e.dataset.slot === CL.content.item(id).slot));
    };
    const pick = (id) => {
      g.sheetPick = id;
      for (const b of list.querySelectorAll('.packCell')) b.setAttribute('aria-pressed', String(b.parentElement.dataset.item === id));
      show(id);
    };
    list.replaceChildren(...pack.map(([id, n]) => {
      const it = CL.content.item(id);
      const mark = packMark(c, id);
      const b = el('button', { type: 'button', className: 'packCell', title: it.name, ariaLabel: `${n > 1 ? `${n}× ` : ''}${it.name}${itemSummary(it)}${mark ? `, ${MARK_WORDS[mark]}` : ''}`, ariaPressed: String(id === g.sheetPick), onclick: () => pick(id), onfocus: () => pick(id) },
        itemIco(id) || el('span', { className: `ico itemIco ico-${it.type === 'consumable' ? 'food_ration' : 'book'}` }),
        mark ? el('i', { className: `packMark${mark === '▲' ? ' up' : mark === '▼' ? ' down' : ''}`, textContent: mark, ariaHidden: 'true' }) : null,
        n > 1 ? el('small', { textContent: `×${n}` }) : null);
      b.dataset.focus = `pack-${id}`;
      const cell = el('li', { onpointerenter: (e) => e.pointerType === 'mouse' && show(id) }, b);
      cell.dataset.item = id;
      return cell;
    }), ...(pack.length ? [] : [li('Empty')]));
    list.onpointerleave = () => show(g.sheetPick);
    show(g.sheetPick);
  }

  /** The piece itself, how it does against yours, and what to do with it. */
  function pickParts(c, id, can, after) {
    if (!id) return [el('p', { className: 'muted', textContent: 'Your pack is empty.' })];
    const C = CL.character;
    const it = CL.content.item(id);
    const worn = can && c.equipment[it.slot] ? CL.content.item(c.equipment[it.slot]) : null;
    const side = (label, x, xid) => el('div', {}, el('small', { textContent: label }), withIco(el('b', { textContent: x ? x.name : 'Nothing' }), xid), x ? el('small', { textContent: itemSummary(x).trim() }) : null);
    const wear = (slot) => {
      const old = c.equipment[slot || it.slot];
      if (!C.equip(id, c, slot)) return;
      CL.game.sheetPick = old || null; // what you took off is the next to compare
      after();
    };
    const equip = can ? el('button', { type: 'button', className: 'pickEquip', textContent: 'Equip', onclick: () => wear() }) : null;
    if (equip) equip.dataset.equip = id;
    return [
      el('h3', { textContent: it.name }),
      can ? el('div', { className: 'pickPair' }, side('You wear', worn, c.equipment[it.slot]), side('This one', it, id)) : el('p', { textContent: itemSummary(it).trim() || 'You carry it with you.' }),
      it.slot === 'weapon' ? el('p', { className: 'compare', textContent: CL.gear.compare(c, id, c.equipment.weapon) }) : null,
      ...verdictLine(c, id),
      ...(can ? findingRows(CL.gear.checkItem(c, id), 'p') : []),
      can ? el('div', { className: 'row' }, equip, it.slot === 'weapon' ? el('button', { type: 'button', className: 'carrySecond', textContent: 'Carry second', onclick: () => wear('weapon2') }) : null) : null,
    ].filter(Boolean);
  }

  /** P17-09: armour or a shield against what you wear in its place, in words. */
  function verdictLine(c, id) {
    const v = CL.gear.verdict(c, id);
    return v ? [el('small', { className: `compare verdict ${v.word.toLowerCase()}`, textContent: `${{ Better: '▲ ', Worse: '▼ ' }[v.word] || '= '}${v.text}` })] : [];
  }

  /** P11-09: a battle button's icon (one of the kit's, or none), named in its label. */
  function setBtnIcon(btn, name) {
    const ic = btn.querySelector('.btnIco');
    if (!ic) return;
    ic.className = `btnIco ico${name ? ` ico-${name}` : ''}`;
    ic.classList.toggle('hidden', !name);
  }

  /**
   * P11-02, P11-09: the battle's gear buttons. ATTACK's icon is the weapon in hand (sword, axe, bow,
   * lance...); BLOCK's the shield, or the weapon that guards (disabled with neither). The switch control
   * sits on ATTACK's edge with the other weapon's icon, only when there is one to bring to hand (with the
   * swipe setting, it is hidden and a swipe across ATTACK switches).
   */
  function gearButtons() {
    const g = CL.game;
    const h = g.hero;
    $('#dismountBtn').classList.toggle('hidden', !h?.mounted); // P11-08: only while riding
    const guard = h?.guardKind || (h?.canBlock === false ? 'none' : 'shield');
    const block = $('#blockBtn');
    block.disabled = guard === 'none'; // P11-05: a weapon guard blocks too
    const L = g.loadout;
    const inHand = L?.kit ? (L.which === 'secondary' ? L.kit.weapon2 : L.kit.weapon) : CL.campaign?.equipment?.weapon;
    const weaponIcon = (id) => (id ? CL.gfx?.ui?.itemIcon?.(id) : null);
    const lance = h?.profile?.family === 'lance';
    const atk = weaponIcon(inHand);
    setBtnIcon($('#attackBtn'), lance ? 'lance' : atk?.name || 'fist');
    const atkName = inHand ? CL.content.item(inHand)?.name : 'your fists';
    $('#attackBtn').setAttribute('aria-label', g.mode === 'town' ? 'Talk' : `Attack with ${atkName}${h?.ranged ? ' (hold to draw)' : ''}`);
    setBtnIcon(block, guard === 'none' ? null : guard === 'shield' ? 'shield' : lance ? 'lance' : atk?.name);
    block.setAttribute('aria-label', guard === 'none' ? 'Block (nothing to block with)' : guard === 'shield' ? 'Block with your shield' : `Guard with ${atkName}`);
    const sw = $('#switchBtn');
    const swipe = CL.settings?.get?.('switchControl') === 'swipe';
    sw.classList.toggle('hidden', !L?.can || swipe);
    $('#attackWrap').classList.toggle('canSwitch', Boolean(L?.can));
    if (L?.can) {
      const other = L.which === 'primary' ? L.kit?.weapon2 : L.kit?.weapon;
      sw.disabled = Boolean(L.switching);
      setBtnIcon(sw, weaponIcon(other)?.name || 'fist');
      sw.setAttribute('aria-label', `Switch to ${other ? CL.content.item(other).name : 'fists'} (${CL.keys.of('switch')})`);
    }
  }

  /**
   * P11-15: Prepare's hero line: what is in hand (drawn), on horse or on foot, the quiver, and the two
   * choices (the other weapon, ride or walk), then what the gear check finds for this field. The
   * loadout chosen here is remembered for this kind of field (`loadout.last`).
   */
  function gearLine() {
    const c = CL.campaign;
    const G = CL.gear;
    const map = CL.game.prep?.map;
    const lo = G.battleLoadout(c);
    const a = G.active(c, c.equipment, lo.which);
    const ico = (name, label) => el('span', { className: `ico itemIco ico-${name}`, role: 'img', ariaLabel: label, title: label });
    const line = el('p', { className: 'heroLine' });
    const chip = (...kids) => el('span', { className: 'heroChip' }, ...kids);
    const shield = a.shield ? itemIco(a.shield) : null;
    line.append(chip(itemIco(a.weapon) || ico('fist', 'Fists'), shield, el('span', { className: 'handWord', textContent: G.describe(c, c.equipment, lo.which) })));
    // On horse or on foot this battle (P11-08), and why not when you can't.
    const horse = c.equipment.horse && G.mountOf(c.equipment.horse)?.battle !== 'no' ? c.equipment.horse : null;
    const st = horse ? G.rideState({ ...c, loadout: { ...c.loadout, ride: true } }, c.equipment, lo.which, map) : null;
    const rides = Boolean(st?.ride) && c.loadout.ride !== false;
    line.append(chip(rides ? ico('horse', 'Riding') : ico('boot', 'On foot'), el('span', { className: 'rideWord', textContent: rides ? `Riding your ${CL.content.item(horse).name}` : 'On foot' })));
    const shots = G.ammoOf(c.equipment, lo.which);
    if (shots != null) line.append(chip(ico('quiver', 'Quiver'), el('span', { className: 'quiverWord', textContent: `${shots} shots` })));
    const box = el('div', { id: 'prepGear', className: 'setNote prepHero' }, line);
    const choices = el('div', { className: 'heroChoices' });
    if (c.equipment.weapon2) {
      const other = lo.which === 'primary' ? 'secondary' : 'primary';
      const otherName = CL.content.item(other === 'secondary' ? c.equipment.weapon2 : c.equipment.weapon)?.name || 'fists';
      choices.append(el('button', { type: 'button', id: 'prepLoadout', textContent: `Use ${otherName}`, title: `Start this battle with your ${G.LOADOUT_NAMES[other]}, and on this kind of field from now on`, onclick: () => {
        CL.prep.chooseLoadout(c, map, other);
        CL.save.write();
        renderPrep();
      } }));
    }
    if (st?.ride) {
      choices.append(el('button', { type: 'button', id: 'prepRide', textContent: c.loadout.ride === false ? 'Ride' : 'Fight on foot', onclick: () => {
        c.loadout.ride = c.loadout.ride === false;
        CL.save.write();
        renderPrep();
      } }));
    }
    if (choices.childElementCount) box.append(choices);
    // What stops or weakens you here: the preferred loadout unusable, the field refusing horses, the gear check.
    const findings = G.check(c, c.equipment, { which: lo.which, mounted: rides });
    const notes = [];
    if (lo.message) notes.push(lo.message);
    if (horse && st && !st.ride && st.reason && !findings.some((x) => x.text === st.reason)) notes.push(st.reason); // the field or the weapon (a requirement is a finding already)
    else if (rides && c.roster.length && c.roster.every((s) => CL.content.troop(s.troop)?.role !== 'cavalry')) notes.push('Your soldiers are on foot: gallop ahead and you arrive alone.'); // measured (P11-08)
    const climb = CL.assault?.ladderPlan(c, c.equipment, lo.which, map); // P11-18: a pike on the ladders
    if (climb) notes.push(climb.text);
    for (const n of notes) box.append(el('p', { className: 'finding finding-note' }, el('b', { className: 'findingMark', ariaHidden: 'true', textContent: G.ICONS.note }), el('span', { className: 'findingText', textContent: n })));
    box.append(...findingRows(findings, 'p'));
    return box;
  }

  /**
   * P11-15: what the company knows of the foe (only that), and the field in words, for Prepare.
   * @param {any} e the encounter @param {any} p the preparation state
   */
  function foeLines(e, p) {
    const k = CL.prep.known(CL.campaign, e, { ambush: p.ambush });
    const who = k.level === 'scout' ? ` (your scout’s estimate)` : '';
    const foe = el('p', { id: 'prepFoe', className: `prepFoe known-${k.level}` }, el('b', { textContent: `${e.name}: ` }), k.level === 'unknown' ? 'how many and how armed, unknown.' : `${k.words}${who}.`);
    const notes = CL.prep.terrainNotes(p.map, p.plan);
    // P15-05: where you fight, in a line, then what the field means.
    const field = el('p', { id: 'prepField', className: 'setNote' }, el('b', { textContent: `${CL.arena.describe(e.def, p.map)} ` }), notes.join(' '));
    return { known: k, foe, field };
  }

  /**
   * P11-02: the loadout a battle starts with, in words, and the choice of the other one (with a swap of
   * the two weapons) when a second weapon is carried. @param {any} c @param {string} starts @param {() => void} after
   */
  function loadoutRow(c, starts, after) {
    const G = CL.gear;
    const row = el('li', { className: 'loadoutRow' }, el('span', { textContent: `Battles start with your ${G.LOADOUT_NAMES[starts]}: ${G.describe(c, c.equipment, starts)}` }));
    if (c.equipment.weapon2) {
      const other = starts === 'primary' ? 'secondary' : 'primary';
      row.append(
        el('button', { type: 'button', className: 'startWith', textContent: `Start with ${G.LOADOUT_NAMES[other]}`, onclick: () => {
          c.loadout.start = other;
          c.loadout.last = {}; // P11-15: the sheet's choice is the default again on every field
          after();
        } }),
        el('button', { type: 'button', className: 'swapWeapons', textContent: 'Swap weapons', onclick: () => CL.character.swapWeapons(c) && after() }),
      );
    }
    return row;
  }

  /**
   * The gear check's findings as rows: a mark (a shape, not a colour) and the words.
   * @param {any[]} findings @param {string} [tag] 'li' in a list, 'span' inside a row
   */
  function findingRows(findings, tag = 'li') {
    const G = CL.gear;
    return findings.map((f) => el(tag, { className: `finding finding-${f.kind}`, title: G.KIND_NAMES[f.kind] }, el('b', { className: 'findingMark', ariaHidden: 'true', textContent: G.ICONS[f.kind] }), el('span', { className: 'findingText' }, el('span', { className: 'visuallyHidden', textContent: `${G.KIND_NAMES[f.kind]}: ` }), f.text)));
  }

  const plural = CL.plural; // js/core.js: the auto-battle's words use it too (P17-01)

  /** Make an element: el('p', { className: 'x' }, child, 'text'). */
  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter((x) => x != null && x !== false));
    return node;
  }

  /** "XP 32/100", or "XP 285 · max tier" at the end of a troop's path (finding F-1). */
  function xpText(s) {
    const need = CL.party.UPGRADE_XP[CL.content.troop(s.troop).tier];
    return need && CL.party.upgradeOptions(s.troop).length ? `XP ${s.xp}/${need}` : `XP ${s.xp} · max tier`;
  }

  const FILTER_LABELS = { all: 'Everyone', fit: 'Fit', wounded: 'Wounded', ready: 'Ready to upgrade', veteran: 'Veterans', infantry: 'Infantry', archer: 'Archers', cavalry: 'Cavalry' };

  /**
   * The company (V2-03): the soldiers as people (a list with a filter, then a profile card), or the
   * older view grouped by troop type. Which one shows is remembered for the session.
   */
  function renderTroops() {
    if (wideCompany()) CL.wide.keep($('#overlay .modal'), () => {
      companyBar();
      drawTroops();
    });
    else drawTroops();
  }
  function drawTroops() {
    const g = CL.game;
    const c = CL.campaign;
    const view = ['types', 'tree', 'honour'].includes(g.troopView) ? g.troopView : 'soldiers';
    const tab = (id, label) =>
      el('button', {
        type: 'button',
        textContent: label,
        className: view === id ? 'active' : '',
        ariaPressed: String(view === id),
        onclick: () => {
          g.troopView = id;
          g.soldierProfile = null;
          renderTroops();
        },
      });
    const detach = el('button', { type: 'button', textContent: `Detachments${CL.detachments.active(c).length ? ` (${CL.detachments.active(c).length} out)` : ''}`, onclick: () => {
      if (g.mode === 'roster' || g.mode === 'company') g.returnMode = g.mode;
      changeMode('detachments');
    } }); // P7-05 (Back returns here)
    const tabs = el('div', {}, el('div', { className: 'viewTabs' }, tab('soldiers', 'Soldiers'), tab('types', 'By type'), tab('tree', 'Troop tree'), tab('honour', 'Roll of honour')), el('div', { className: 'row' }, detach));
    CL.wide.tabMenu(tabs.firstChild, 'Show'); // P17-23
    if (view === 'honour') {
      $('#sheetTroops').replaceChildren(tabs, ...honourRoll());
      return;
    }
    if (view === 'tree') {
      $('#sheetTroops').replaceChildren(tabs, upgradeAllBlock(), ...troopTree());
      return;
    }
    if (!c.roster.length) {
      g.soldierProfile = null;
      $('#sheetTroops').replaceChildren(tabs, el('p', { textContent: 'No soldiers yet. Hire some in a town.' }));
      return;
    }
    if (view === 'types') {
      $('#sheetTroops').replaceChildren(tabs, upgradeAllBlock(), ...troopTypeRows());
      return;
    }
    if (wideCompany()) {
      $('#sheetTroops').replaceChildren(tabs, ...companyWide(c));
      return;
    }
    const profile = g.soldierProfile != null && c.roster.find((s) => s.id === g.soldierProfile);
    if (profile) {
      $('#sheetTroops').replaceChildren(tabs, soldierCard(profile));
      return;
    }
    g.soldierProfile = null;
    const filter = CL.soldiers.FILTERS.includes(g.soldierFilter) ? g.soldierFilter : 'all';
    const select = el(
      'select',
      {
        ariaLabel: 'Show soldiers',
        onchange: (e) => {
          g.soldierFilter = e.target.value;
          renderTroops();
        },
      },
      ...CL.soldiers.FILTERS.map((f) => el('option', { value: f, selected: f === filter, textContent: `${FILTER_LABELS[f]} (${CL.soldiers.list(c, f).length})` })),
    );
    const shown = CL.soldiers.list(c, filter);
    const rows = shown.map((s) => {
      const t = CL.content.troop(s.troop);
      const status = s.woundedUntil !== null ? ` · wounded until day ${CL.party.dayNumber(s.woundedUntil)}` : '';
      const ready = CL.party.soldierUpgrades(s, c).some((o) => o.can) ? ' · ready to upgrade' : '';
      return el(
        'button',
        {
          type: 'button',
          className: `soldierRow${CL.soldiers.isVeteran(s) ? ' veteran' : ''}`, // P12-20
          onclick: () => {
            g.soldierProfile = s.id;
            renderTroops();
          },
        },
        portraitImg(s, 'portrait small'), // P10-09
        el('b', { textContent: s.name }),
        el('span', { textContent: `${t.name} · ${t.tier} ${t.role}${CL.traits.def(s.trait) ? ` · ${CL.traits.def(s.trait).name}` : ''} · ${xpText(s)}${status}${ready}` }),
        CL.soldiers.isVeteran(s) ? el('span', { className: 'veteranMark', textContent: `★ ${CL.soldiers.veteranText(s)}` }) : null, // P12-20
      );
    });
    $('#sheetTroops').replaceChildren(
      tabs,
      upgradeAllBlock(),
      ...[officersBlock(c)].filter(Boolean), // P12-20; P17-01: nothing, not the word "null", when there is nobody to show
      el('label', { className: 'soldierFilter' }, 'Show ', select),
      ...(rows.length ? (shown.length > GROUP_FROM ? soldierGroups(shown, rows) : rows) : [el('p', { textContent: 'Nobody matches.' })]),
    );
  }

  // ---- P17-22: the company on a wide screen: everyone in a grid, the chosen soldier's card beside it ----

  /** The company's numbers, on the bar at the top. */
  function companyBar() {
    const c = CL.campaign;
    const word = (label, value, warn) => el('span', { className: warn ? 'warn' : '' }, `${label} `, el('b', { textContent: value }));
    const food = CL.upkeep.foodDays(c);
    const wages = CL.upkeep.weeklyWages(c);
    const rest = c.world.location && (CL.party.canRest() || CL.party.currentSettlement()?.services.includes('trade'));
    $('#wideBar').replaceChildren(
      word('Soldiers', `${CL.party.headcount(c)}/${CL.party.partyCap(c)}`),
      word('Ready', String(CL.party.healthySoldiers().length)),
      word('Food', `${food.toFixed(1)} days`, food < 1),
      word('Morale', String(Math.round(c.morale)), c.morale < CL.upkeep.MORALE.desertBelow),
      wages ? word('Wages', `${CL.count(wages, 'crown')}, day ${CL.party.dayNumber(c.nextWagesDay)}`, wages > c.gold + CL.accounts.balance(c, 'chest')) : '',
      word('Purse', String(c.gold)),
      ...(rest ? [el('button', { type: 'button', textContent: 'Food & rest', onclick: () => {
        CL.menuNav.go('town');
        openTownPage('provisions', 'home');
      } })] : []),
    );
  }

  /** What to know of a soldier at a glance: wounded, ready to rise, or how far along. */
  function soldierState(s, c) {
    if (s.woundedUntil !== null) return ['hurt', `Wounded until day ${CL.party.dayNumber(s.woundedUntil)}`];
    if (CL.party.soldierUpgrades(s, c).some((o) => o.can)) return ['ready', '▲ Ready to upgrade'];
    return ['', xpText(s)];
  }

  function companyWide(c) {
    const g = CL.game;
    const filter = CL.soldiers.FILTERS.includes(g.soldierFilter) ? g.soldierFilter : 'all';
    const filters = el('div', { className: 'filterChips', role: 'group', ariaLabel: 'Show soldiers' }, ...CL.soldiers.FILTERS.map((f) => {
      const n = CL.soldiers.list(c, f).length;
      const b = el('button', { type: 'button', textContent: `${FILTER_LABELS[f]} ${n}`, ariaPressed: String(f === filter), className: f === filter ? 'active' : '', disabled: !n && f !== filter, onclick: () => {
        g.soldierFilter = f;
        renderTroops();
      } });
      b.dataset.filter = f;
      b.dataset.focus = `filter-${f}`;
      return b;
    }));
    const shown = CL.soldiers.list(c, filter);
    // The one whose card is open, else the first in the list (without choosing them for the player).
    const chosen = c.roster.find((s) => s.id === g.soldierProfile) || shown[0];
    const card = el('div', { className: 'companyCard' }, chosen ? soldierCard(chosen) : null);
    card.dataset.scroll = 'card';
    const list = el('div', { className: 'companyList' });
    list.dataset.scroll = 'list';
    const pick = (s) => {
      if (g.soldierProfile === s.id && card.dataset.soldier === String(s.id)) return;
      g.soldierProfile = s.id;
      card.dataset.soldier = String(s.id);
      card.replaceChildren(soldierCard(s));
      card.scrollTop = 0;
      for (const b of list.querySelectorAll('.soldierRow')) b.setAttribute('aria-pressed', String(b.dataset.soldier === String(s.id)));
    };
    card.dataset.soldier = String(chosen?.id ?? '');
    const rows = shown.map((s) => {
      const t = CL.content.troop(s.troop);
      const need = CL.party.UPGRADE_XP[t.tier];
      const rises = need && CL.party.upgradeOptions(s.troop).length;
      const [kind, words] = soldierState(s, c);
      const b = el('button', { type: 'button', className: `soldierRow${CL.soldiers.isVeteran(s) ? ' veteran' : ''}`, ariaPressed: String(s === chosen), onclick: () => pick(s), onfocus: () => pick(s) },
        portraitImg(s, 'portrait small'),
        el('b', { textContent: s.name }),
        el('span', { className: 'soldierKind', textContent: `${t.name} · ${t.tier} ${t.role}${CL.traits.def(s.trait) ? ` · ${CL.traits.def(s.trait).name}` : ''}` }),
        el('span', { className: 'xpBar', ariaHidden: 'true' }, Object.assign(el('i'), { style: `width:${rises ? Math.min(100, Math.round((s.xp / need) * 100)) : 100}%` })),
        el('span', { className: `soldierState ${kind}`, textContent: words }),
        CL.soldiers.isVeteran(s) ? el('span', { className: 'veteranMark', textContent: `★ ${CL.soldiers.veteranText(s)}` }) : null);
      b.dataset.soldier = String(s.id);
      b.dataset.focus = `soldier-${s.id}`;
      return b;
    });
    list.append(...[officersBlock(c)].filter(Boolean), ...(rows.length ? (shown.length > GROUP_FROM ? soldierGroups(shown, rows) : [el('div', { className: 'soldierGrid' }, ...rows)]) : [el('p', { textContent: 'Nobody matches.' })]));
    return [el('div', { className: 'companyTools' }, filters, upgradeAllBlock()), el('div', { className: 'companyBody' }, list, card)];
  }

  /**
   * P12-20: the company's officers and those who could be, folded under one line ("Officers and
   * veterans · 3 veterans"), open while the screen is. @param {any} c
   */
  function officersBlock(c) {
    const lines = CL.soldiers.officers(c);
    const vets = c.roster.filter(CL.soldiers.isVeteran).length;
    if (!lines.length && !vets) return null;
    const g = CL.game;
    const box = el('details', { className: 'officers', open: Boolean(g.officersOpen) });
    box.ontoggle = () => {
      g.officersOpen = box.open;
    };
    box.append(el('summary', { textContent: `Officers and veterans${vets ? ` · ${vets} veteran${vets === 1 ? '' : 's'}` : ''}` }), ...lines.map((t) => el('p', { textContent: t })));
    return box;
  }

  const GROUP_FROM = 20; // P9-B3: a longer list is grouped by troop, each group opened by a tap

  /**
   * P9-B3: the soldiers grouped by troop, with counts (wounded, ready to upgrade), each group's rows
   * shown on a tap and remembered while the screen is open. @param {any[]} shown @param {HTMLElement[]} rows
   */
  function soldierGroups(shown, rows) {
    const g = CL.game;
    const c = CL.campaign;
    g.soldierOpen ??= {};
    const by = new Map();
    shown.forEach((s, i) => {
      if (!by.has(s.troop)) by.set(s.troop, []);
      by.get(s.troop).push([s, rows[i]]);
    });
    return [...by.entries()].map(([id, list]) => {
      const t = CL.content.troop(id);
      const hurt = list.filter(([s]) => s.woundedUntil !== null).length;
      const ready = list.filter(([s]) => CL.party.soldierUpgrades(s, c).some((o) => o.can)).length;
      const box = el('details', { className: 'soldierGroup', open: Boolean(g.soldierOpen[id]) });
      box.dataset.troop = id;
      box.ontoggle = () => {
        g.soldierOpen[id] = box.open;
      };
      const vets = list.filter(([s]) => CL.soldiers.isVeteran(s)).length; // P12-20
      box.append(el('summary', { textContent: `${t.name} ×${list.length} · ${t.tier} ${t.role}${vets ? ` · ${vets} veteran${vets === 1 ? '' : 's'}` : ''}${hurt ? ` · ${hurt} wounded` : ''}${ready ? ` · ${ready} ready to upgrade` : ''}` }), ...list.map(([, row]) => row));
      return box;
    });
  }

  /** P9-B4: a soldier's division (theirs, their troop's, or by default), chosen on their card. @param {any} s */
  function divisionLine(s) {
    const c = CL.campaign;
    const D = CL.divisions;
    const role = CL.content.troop(s.troop).role;
    const now = c.divisions?.soldiers?.[s.id] || '';
    const sel = el(
      'select',
      { ariaLabel: 'Division', className: 'soldierDivision', onchange: (e) => { D.assign(c, 'soldier', s.id, e.target.value || null); CL.save.write(); renderTroops(); } },
      el('option', { value: '', textContent: `As their troop (${D.name(c, c.divisions?.troops?.[s.troop] || role)})`, selected: !now }),
      ...D.SLOTS.filter((x) => D.roleOf(x) === role).map((x) => el('option', { value: x, textContent: D.name(c, x), selected: x === now })),
    );
    return el('label', { className: 'soldierDivisionRow' }, 'Division ', sel);
  }

  /** The roll of honour (V2-10): those who fell or left, newest first, then how many before them. */
  function honourRoll() {
    const h = CL.campaign.honour || CL.chronicle.blankHonour();
    const rows = [...h.list].reverse().map((e) => {
      const t = CL.chronicle.honourText(e);
      return el('div', { className: `honourRow ${e.how}` }, el('b', { textContent: t.title }), el('span', { textContent: t.line }));
    });
    const before = h.earlier;
    const older = (before.fell || 0) + (before.deserted || 0) + (before.retired || 0);
    const out = [el('p', { className: 'muted', textContent: 'Those who fell, deserted or retired. They are remembered here.' })];
    if (!rows.length && !older) out.push(el('p', { textContent: 'Nobody yet. May it stay that way.' }));
    out.push(...rows);
    if (older) out.push(el('p', { className: 'muted', textContent: `And ${older} before them: ${before.fell || 0} fallen, ${before.deserted || 0} deserted, ${before.retired || 0} retired.` }));
    return out;
  }

  /** One soldier's profile card: who they are, their record and notes, rename and upgrade. */
  // ---- Soldiers' portraits (P10-09's faces, drawn by the art kit from P10-G5) ----

  /** The colours a soldier of the company wears: your realm's when sworn or serving, else your own banner. */
  const companySide = () => {
    const c = CL.campaign;
    return (c && (CL.allegiance?.sworn?.(c) || CL.allegiance?.serves?.(c))) || 'player';
  };
  // P14-10: a soldier's own face, painted by Settings → Art once their row is seen.
  const portraitImg = (s, cls = 'portrait') => (s.portrait ? faceImg(el('img', { className: cls, alt: '' }), CL.gfx.ui.soldierLook(s, companySide()), FACE.soldier[0], { ...FACE.soldier[1], lazy: true }) : null);
  /** A troop's small figure (P10-G5): in the recruit screens, the troop tree and the soldiers' cards. */
  const troopImg = (id, side, cls = 'troopFig') => el('img', { className: cls, src: CL.gfx.ui.troopUrl(id, side), alt: '' });

  /** The local patterns a known troop can point you to. */
  function regionalGear(t) {
    return (t.regionalGear || []).map((id) => {
      const it = CL.content.item(id);
      const towns = CL.trade.gearTowns(id).map((place) => place.name);
      if (!towns.length) return null;
      const button = el('button', { type: 'button', textContent: it.name, ariaExpanded: 'false' });
      const info = el('p', { className: 'muted hidden', textContent: `Sold at ${towns.join(' and ')}.` });
      button.onclick = () => button.setAttribute('aria-expanded', String(!info.classList.toggle('hidden')));
      return el('div', {}, button, info);
    });
  }

  function soldierCard(s) {
    const g = CL.game;
    const c = CL.campaign;
    const P = CL.party;
    const t = CL.content.troop(s.troop);
    const culture = CL.content.table('cultures')[s.culture]?.name || '';
    const joined = s.joined === null ? 'Served before the company kept records' : `Joined ${s.origin ? `at ${CL.soldiers.placeName(s.origin)} ` : ''}on day ${P.dayNumber(s.joined)}`;
    const status = s.woundedUntil === null ? 'Fit' : `Wounded until day ${P.dayNumber(s.woundedUntil)}`;
    const r = s.record;
    const back = el('button', {
      type: 'button',
      textContent: '‹ The company',
      onclick: () => {
        g.soldierProfile = null;
        renderTroops();
      },
    });
    const nameRow = el('div', { className: 'soldierName' }, el('h3', { textContent: s.name }));
    const renameBtn = el('button', { type: 'button', textContent: 'Rename' });
    renameBtn.onclick = () => {
      const input = el('input', { value: s.name, maxLength: CL.soldiers.NAME_MAX, ariaLabel: 'New name', spellcheck: false, autocomplete: 'off' });
      const save = () => {
        if (CL.soldiers.rename(c, s.id, input.value)) CL.save.write();
        renderTroops();
      };
      input.onkeydown = (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') renderTroops();
      };
      nameRow.replaceChildren(input, el('button', { type: 'button', textContent: 'Save', onclick: save }), el('button', { type: 'button', textContent: 'Cancel', onclick: renderTroops }));
      input.focus();
      input.select();
    };
    nameRow.append(renameBtn);
    const portrait = el('div', { className: 'soldierPics' }, portraitImg(s), troopImg(s.troop, companySide())); // P10-09, P10-G5
    const stat = (label, n) => el('span', {}, el('b', { textContent: String(n) }), ` ${plural(label, n)}`);
    const upgrades = P.soldierUpgrades(s, c).map((o) => {
      const to = CL.content.troop(o.to);
      return el('button', {
        type: 'button',
        disabled: !o.can,
        textContent: o.can ? `Upgrade to ${to.name} · ${CL.count(o.cost, 'crown')}` : `${to.name}: ${o.why}`,
        onclick: () => {
          if (P.upgradeSoldier(c, s.id, o.to)) {
            CL.save.write();
            message(`${s.name} is now a ${to.name}`);
          }
          renderSheet();
        },
      });
    });
    return el(
      'div',
      { className: 'soldierCard' },
      wideCompany() ? null : back,
      el('div', { className: 'soldierHead' }, portrait, el('div', {}, nameRow, el('p', { textContent: `${t.name} · ${t.tier} ${t.role} · ${xpText(s)}` }), el('p', { textContent: `${status} · ${culture} · ${joined}` }), CL.styles?.card(t.id) ? el('p', { className: 'soldierStyle muted', textContent: CL.styles.card(t.id) }) : null)), // P11-10, P11-11: its weapon, armour and style
      el(
        'p',
        { className: 'soldierStats' },
        stat('battle', r.battles),
        stat('victory', r.victories),
        stat('kill', r.kills),
        stat('assist', r.assists),
        stat('wound', r.wounds),
        stat('capture', r.captures),
        el('span', {}, el('b', { textContent: String(r.wagesPaid) }), ` ${plural('crown', r.wagesPaid)} paid`),
      ),
      deedsBlock(c, s), // P12-20
      ...regionalGear(t),
      traitLine(s),
      divisionLine(s),
      el('ul', { className: 'soldierNotes' }, ...s.notes.map((n) => el('li', { textContent: `Day ${P.dayNumber(n.day)}: ${CL.soldiers.noteText(n)}` }))),
      upgrades.length ? el('div', { className: 'soldierUpgrades' }, ...upgrades) : el('p', { className: 'muted', textContent: `${t.name} is at max tier; experience still counts toward the record.` }),
      retireButton(s),
    );
  }

  /** P12-20: a soldier's notable deeds and whether they can captain, on their card. */
  function deedsBlock(c, s) {
    const list = CL.soldiers.deeds(c, s);
    const cap = CL.soldiers.captaincy(s);
    const vet = CL.soldiers.isVeteran(s);
    return el(
      'div',
      { className: `soldierDeeds${vet ? ' veteran' : ''}` },
      vet ? el('p', { className: 'veteranMark', textContent: `★ A veteran of ${CL.count(s.record.battles, 'battle')}` }) : null,
      list.length ? el('ul', {}, ...list.map((d) => el('li', { textContent: d }))) : el('p', { className: 'muted', textContent: 'No deeds of note yet.' }),
      vet || cap.can || CL.content.troop(s.troop).tier === (CL.detachments.CAPTAIN?.tier || 'T3') ? el('p', { className: cap.can ? 'soldierCaptain' : 'soldierCaptain muted', textContent: cap.text }) : null,
    );
  }

  /** A soldier's trait (P7-07), or how far they are from each milestone. */
  function traitLine(s) {
    const T = CL.traits;
    const t = T.def(s.trait);
    if (t) return el('p', { className: 'soldierTrait', textContent: `${t.name}: ${t.text}` });
    const next = T.ORDER.map((id) => T.TRAITS[id])
      .map((x) => `${x.name} at ${x.at} ${x.record}`)
      .join(', ');
    return el('p', { className: 'soldierTrait muted', textContent: `No trait yet (${next}).` });
  }

  /** Retire with honour (V2-10): a second tap confirms; it can't be undone. */
  function retireButton(s) {
    const b = el('button', { type: 'button', className: 'retireBtn', textContent: 'Retire with honour' });
    b.onclick = () => {
      if (!b.dataset.confirm) {
        b.dataset.confirm = '1';
        b.textContent = CL.tips.say(`Retire ${s.name}? They leave the company for good. Tap again`);
        return;
      }
      if (CL.party.retireSoldier(CL.campaign, s.id)) {
        CL.save.write();
        message(`${s.name} retires from the company with honour`);
        CL.game.soldierProfile = null;
      }
      renderSheet();
    };
    return b;
  }

  /** "3× Levy (T1 infantry) · 1 wounded · best XP 30/40 · 1 ready", or "… · max tier" (F-1). */
  function troopTypeInfo(id, list) {
    const P = CL.party;
    const t = CL.content.troop(id);
    const opts = P.upgradeOptions(id);
    const wounded = list.filter((s) => s.woundedUntil !== null).length;
    const head = `${list.length}× ${t.name} (${t.tier} ${t.role})${wounded ? ` · ${wounded} wounded` : ''}`;
    if (!opts.length) return `${head} · max tier`;
    const ready = list.filter(P.readyFor).length;
    const best = Math.max(...list.map((s) => s.xp));
    return `${head} · best XP ${best}/${opts[0].xp}${ready ? ` · ${ready} ready` : ''}`;
  }

  /** One button per upgrade path of a troop type, each saying why when it can't be pressed. */
  function typeUpgradeButtons(id, list) {
    const P = CL.party;
    const c = CL.campaign;
    const t = CL.content.troop(id);
    const ready = list.filter(P.readyFor).length;
    return P.upgradeOptions(id).map((o) => {
      const to = CL.content.troop(o.to);
      let why = o.locked;
      if (!why && !list.length) why = 'none in the company';
      if (!why && !ready) why = list.some((s) => s.xp >= o.xp) ? 'the ready ones are wounded' : `needs ${o.xp} XP`;
      if (!why && c.gold < o.cost) why = `needs ${CL.count(o.cost, 'crown')}`;
      return el('button', {
        type: 'button',
        disabled: Boolean(why),
        textContent: why ? `→ ${to.name} · ${o.cost} each (${why})` : `→ ${to.name} · ${o.cost} each`,
        onclick: () => {
          const n = P.upgrade(id, o.to);
          if (n) {
            CL.save.write();
            message(`Upgraded ${n} ${plural(t.name, n)} to ${plural(to.name, n)}`);
          }
          renderSheet();
        },
      });
    });
  }

  /**
   * "Upgrade all ready" (V2-03b, F-1): the total cost first, then a confirmation that says exactly
   * what will happen, including who waits (wounded) and who can't be afforded.
   */
  function upgradeAllBlock() {
    const g = CL.game;
    const c = CL.campaign;
    const P = CL.party;
    const plan = P.upgradeAllPlan(c);
    const box = el('div', { className: 'upgradeAll' });
    const waiting = [
      plan.wounded ? `${plan.wounded} wounded wait${plan.wounded === 1 ? 's' : ''}` : '',
      plan.unaffordable ? `${plan.unaffordable} more need${plan.unaffordable === 1 ? 's' : ''} crowns` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (!plan.items.length) {
      if (waiting) box.append(el('span', { className: 'muted', textContent: `Ready to upgrade: ${waiting}.` }));
      return box;
    }
    const n = plan.items.length;
    if (!g.confirmUpgradeAll) {
      box.append(
        el('button', {
          type: 'button',
          textContent: `Upgrade all ready · ${n} for ${CL.count(plan.total, 'crown')}`,
          onclick: () => {
            g.confirmUpgradeAll = true;
            renderTroops();
          },
        }),
        ...(waiting ? [el('span', { className: 'muted', textContent: waiting })] : []),
      );
      return box;
    }
    const groups = {};
    for (const it of plan.items) groups[`${it.from}>${it.to}`] = (groups[`${it.from}>${it.to}`] || 0) + 1;
    const what = Object.entries(groups)
      .map(([k, k2]) => {
        const [from, to] = k.split('>');
        return `${k2} ${plural(CL.content.troop(from).name, k2)} → ${plural(CL.content.troop(to).name, k2)}`;
      })
      .join(', ');
    const twoPath = plan.items.some((it) => P.upgradeOptions(it.from).length > 1);
    box.append(
      el('p', {
        textContent: `Upgrade ${n} soldier${n === 1 ? '' : 's'} for ${CL.count(plan.total, 'crown')}: ${what}.${waiting ? ` (${waiting}.)` : ''}${twoPath ? ' Troops with two paths take the first; choose the other on a soldier’s card.' : ''}`,
      }),
      el('button', {
        type: 'button',
        textContent: 'Upgrade',
        onclick: () => {
          g.confirmUpgradeAll = false;
          const r = P.upgradeAll(c);
          if (r.done) {
            CL.save.write();
            message(`Upgraded ${r.done} soldier${r.done === 1 ? '' : 's'} for ${CL.count(r.cost, 'crown')}`);
          }
          renderSheet();
        },
      }),
      el('button', {
        type: 'button',
        textContent: 'Cancel',
        onclick: () => {
          g.confirmUpgradeAll = false;
          renderTroops();
        },
      }),
    );
    return box;
  }

  /** The troop tree as the company knows it (V2-03b): unknown troops hidden, seen ones named, owned ones in full. */
  function troopTree() {
    const c = CL.campaign;
    const lines = CL.troopTree.view(c);
    if (!lines.length) return [el('p', { textContent: 'You have not met any troops yet. The tree fills in as you hire, train and fight them.' })];
    const node = (n) => {
      const kids = n.children.length ? el('ul', {}, ...n.children.map(node)) : null;
      if (n.level === 'unknown') return el('li', { className: 'treeNode unknown' }, el('span', { textContent: '? An unknown troop' }), kids);
      if (n.level === 'seen') return el('li', { className: 'treeNode seen' }, troopImg(n.id, null, 'troopFig small'), el('b', { textContent: n.name }), el('span', { className: 'muted', textContent: ' · seen, not yet known' }), kids);
      const st = n.stats;
      const company = n.count ? `In your company: ${n.count}${n.ready ? ` (${n.ready} ready)` : ''}` : 'None in your company';
      const ways = n.maxTier
        ? 'Max tier'
        : n.paths.map((p) => `→ ${CL.troopTree.level(c, p.to) ? CL.content.troop(p.to).name : '?'}: ${p.xp} XP and ${CL.count(p.cost, 'crown')}`).join(' · ');
      const list = c.roster.filter((s) => s.troop === n.id);
      return el(
        'li',
        { className: 'treeNode owned' },
        troopImg(n.id, companySide(), 'troopFig small'),
        el('b', { textContent: n.name }),
        el('span', { textContent: ` · ${n.tier} ${n.role} · HP ${st.hp} · damage ${st.damage} · armour ${st.armor} · wage ${st.wage}/week` }),
        el('div', { className: 'muted', textContent: `${company} · ${ways}` }),
        CL.styles?.card(n.id) ? el('div', { className: 'muted treeStyle', textContent: CL.styles.card(n.id) }) : null, // P11-10, P11-11
        ...regionalGear(CL.content.troop(n.id)),
        n.count && !n.maxTier ? el('div', { className: 'treeButtons' }, ...typeUpgradeButtons(n.id, list)) : null,
        kids,
      );
    };
    return lines.map((line) => el('div', { className: 'treeLine' }, el('h4', { textContent: line.name }), el('ul', {}, ...line.nodes.map(node))));
  }

  /** Troops grouped by type, with XP progress and upgrade buttons (GDD §7). */
  function troopTypeRows() {
    const c = CL.campaign;
    const groups = {};
    for (const s of c.roster) {
      groups[s.troop] ||= [];
      groups[s.troop].push(s);
    }
    const rows = Object.entries(groups).map(([id, list]) => {
      const row = Object.assign(document.createElement('div'), { className: 'troopRow' });
      row.append(el('span', { textContent: troopTypeInfo(id, list) }), ...typeUpgradeButtons(id, list));
      return row;
    });
    return rows;
  }

  function openSheet() {
    if (!CL.campaign.character) return;
    const m = CL.game.mode;
    if (m === 'hero') CL.game.returnMode = 'hero';
    if (m === 'map' || m === 'settlement' || m === 'town' || m === 'talk') CL.game.returnMode = m === 'map' ? 'map' : 'place';
    changeMode('character');
  }

  function renderOverview(mode) {
    const c = CL.campaign;
    const portrait = heroPortraitCanvas(c, 96, { headwear: 'bare', context: 'list' });
    portrait.classList.add('overviewPortrait', 'portrait');
    const card = el('div', { className: 'overviewCaptain' }, portrait,
      el('div', {}, el('h2', { textContent: c.character.name }), el('p', { textContent: `Captain · Level ${c.character.level}` })));
    const action = (name, fn) => el('button', { type: 'button', textContent: name, onclick: fn });
    const row = el('div', { className: 'row' });
    if (mode === 'company') {
      const ready = CL.party.healthySoldiers().length;
      const wounded = CL.party.woundedSoldiers().length;
      const stats = el('dl', { className: 'overviewStats' });
      for (const [label, value] of [
        ['Ready', ready], ['Wounded', wounded], ['Soldiers', `${CL.party.headcount(c)}/${CL.party.partyCap(c)}`],
        ['Food', `${CL.upkeep.foodDays(c).toFixed(1)} days`], ['Purse', `${CL.count(c.gold, 'crown')}`],
      ]) stats.append(el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: value })));
      if (!CL.game.menuBattle) {
        row.append(action('View soldiers', () => {
          Object.assign(CL.game, { troopView: 'soldiers', soldierProfile: null, soldierFilter: 'all' });
          changeMode('roster');
        }));
        if (c.world.location && (CL.party.canRest() || CL.party.currentSettlement()?.services.includes('trade'))) row.append(action('Food & rest', () => {
          CL.menuNav.go('town');
          openTownPage('provisions', 'home');
        }));
      }
      $('#companyScreen').replaceChildren(card, stats, row);
    } else {
      const gear = CL.gear.describe(c, c.equipment, CL.gear.bestLoadout(c));
      if (!CL.game.menuBattle) row.append(action('Character & gear', () => openSheet()));
      $('#heroScreen').replaceChildren(card, el('p', { textContent: gear }), row);
    }
  }

  const TOWN_PAGE_LABELS = {
    more: 'More in town', provisions: 'Food & rest', recruit: 'Recruit soldiers',
    people: 'More people', events: 'Town events', business: 'Company business',
  };
  /** P17-13: a hire card round its button: who they are, and a longer look on tap. One is open at a time. */
  let hireOpen = null;
  function hireCard(button, troopId) {
    const card = button.closest('.hireCard');
    for (const e of [...card.children]) if (e !== button) e.remove();
    card.classList.toggle('hidden', !troopId);
    if (!troopId) return;
    const h = CL.troopTree.hireCard(troopId);
    const female = CL.content.troop(troopId).gender === 'female';
    const look = CL.gfx.ui.soldierLook({ troop: troopId, portrait: `${female ? 'f' : 'm'}-1-0-1-0` }, null);
    const face = faceImg(el('img', { className: 'portrait hireFace', alt: '' }), look, FACE.soldier[0], { ...FACE.soldier[1], lazy: true });
    const more = el('div', { className: 'hireMore', id: `${button.id}More` },
      el('p', { textContent: h.gear }),
      el('p', { textContent: h.numbers }),
      ...(h.ways.length ? h.ways : [h.becomes]).map((way) => el('p', { textContent: h.ways.length ? `Way up: ${way}.` : way })),
    );
    const lookBtn = el('button', { type: 'button', className: 'hireLook' });
    const show = () => {
      const open = hireOpen === button.id;
      more.classList.toggle('hidden', !open);
      lookBtn.textContent = open ? 'Less' : 'More';
      lookBtn.setAttribute('aria-expanded', String(open));
    };
    lookBtn.setAttribute('aria-controls', more.id);
    lookBtn.setAttribute('aria-label', `More about the ${h.name}`);
    lookBtn.onclick = () => {
      hireOpen = hireOpen === button.id ? null : button.id;
      for (const e of document.querySelectorAll('.hireCard .hireLook')) e.dispatchEvent(new Event('hireshow'));
      if (hireOpen) more.scrollIntoView({ block: 'nearest' });
    };
    lookBtn.addEventListener('hireshow', show);
    show();
    button.before(
      el('div', { className: 'hireWho' }, face, el('div', {}, el('b', { textContent: h.name }), el('span', { className: 'hireRole', textContent: h.role }), el('span', { className: 'hireWage', textContent: h.wage }))),
      el('p', { className: 'hireLine', textContent: h.line }),
      el('p', { className: 'hireNext', textContent: h.becomes }),
    );
    button.after(lookBtn, more);
  }

  /** P17-13: the one mark of someone with something for you, and its words. */
  const markOf = (m) => el('small', { className: 'contactMark' }, el('i', { textContent: '!', ariaHidden: 'true' }), ` ${m.words.split(':')[0]}`, el('span', { className: 'markTitle', textContent: m.words.slice(m.words.split(':')[0].length) }));

  // ---- P17-22: a place on a wide screen: who and what is here on the left, the chosen service on the right ----

  /** Put the services list, the market and the board where the arrangement wants them. */
  function settleTown(wide) {
    const choices = $('.townChoices:has(#tradeBtn)');
    const home = wide ? $('#townServices') : $('[data-town-panel="more"]');
    if (choices.parentElement !== home) home.prepend(choices);
    if (wide) $('#townServices').prepend($('#townServicesTitle') || el('h2', { id: 'townServicesTitle', textContent: 'Services' })); // always first
    $('#townServices').classList.toggle('hidden', !wide);
    $('#townBar').classList.toggle('hidden', !wide);
    $('#townMoreBtn').classList.toggle('hidden', wide);
    $('#townContactsTitle').textContent = wide ? 'People' : 'Town contacts';
    if (!wide) $('#townContactHeader').after($('#townStatus'));
    for (const sel of ['#tradeScreen', '#contractsScreen']) {
      const e = $(sel);
      if (wide) $('.townPageBody').append(e);
      else if ($('.townPageBody').contains(e)) $('#accountsScreen').before(e);
    }
  }

  /** Each service: its button, the building it is in, who keeps it and what it is for. */
  const SERVICES = {
    provisions: { look: 'tavern', role: 'innkeeper', label: 'Food & rest', name: 'Inn' },
    recruit: { look: 'barracks', role: 'recruiter', label: 'Recruit soldiers', name: 'Muster Hall' },
    trade: { look: 'stall', role: 'merchant', label: 'Market', name: 'Market', does: 'Trade & gear' },
  };
  const serviceOf = () => (['trade', 'contracts'].includes(CL.game.mode) ? CL.game.mode : CL.game.townPage || 'home');
  const serviceBtn = (id) => (id === 'trade' ? $('#tradeBtn') : id === 'contracts' ? $('#contractsBtn') : $(`[data-town-open="${id}"]`));

  /** The services' buttons as rows with their keepers (wide), or the plain words again. @param {any[]} contacts */
  function serviceRows(contacts) {
    const wide = widePlace();
    const landmarks = CL.town.hubFor(CL.campaign.world.location)?.obstacles || [];
    for (const [id, s] of Object.entries(SERVICES)) {
      const b = serviceBtn(id);
      if (!wide) {
        b.textContent = s.label;
        continue;
      }
      const keeper = contacts.find((p) => p.service && p.person?.role === s.role);
      const { look, role } = keeper ? talkAppearance(keeper.person) : {};
      const place = landmarks.find((o) => o.look === s.look)?.label || (keeper ? s.name : s.label);
      b.replaceChildren(
        look ? faceImg(el('img', { className: 'portrait contactPortrait', alt: '' }), look, FACE.contact[0], { role, ...FACE.contact[1], lazy: true }) : '',
        el('span', {}, el('b', { textContent: place }), el('small', { textContent: [keeper && shortName(keeper), s.does || s.label].filter((x) => x && x !== place).join(' · ') })),
      );
    }
    if (!wide) return;
    for (const id of ['provisions', 'recruit', 'trade', 'contracts', 'events', 'business']) {
      const b = serviceBtn(id);
      if (serviceOf() === id) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
    drawKeeper(contacts);
  }
  const shortName = (contact) => contact.person?.short || (/ of the /i.test(contact.name) ? contact.name : contact.name.replace(/ the .+$/i, ''));

  /** The strip over a service: its building, and a word with whoever keeps it. */
  function drawKeeper(contacts) {
    const id = serviceOf();
    const s = SERVICES[id];
    const c = CL.campaign;
    const keeper = s && contacts.find((p) => p.service && p.person?.role === s.role);
    const box = $('#townKeeper');
    box.classList.toggle('hidden', id === 'home');
    if (id === 'home') return;
    const key = `${c.world.location}/${CL.settings.get('artSetting')}/${id}`;
    let cv = box.querySelector('canvas');
    if (box.dataset.for !== key) {
      box.dataset.for = key;
      cv = el('canvas', { width: 1440, height: 180, ariaHidden: 'true' });
      CL.gfx.town.strip(cv, CL.town.hubFor(c.world.location), CL.party.currentSettlement(), s?.look);
    }
    const talk = keeper ? el('button', { type: 'button', textContent: `Talk to ${shortName(keeper)}`, onclick: keeper.open }) : '';
    if (talk) talk.dataset.keeper = keeper.npc;
    box.replaceChildren(cv, talk);
  }

  function openTownPage(page, parent = 'more') {
    const g = CL.game;
    const wide = widePlace();
    if (wide) { // everything is on the left already
      if (page === 'more') page = 'home';
      parent = 'home';
      if (g.mode !== 'settlement') changeMode('settlement');
    }
    const here = document.activeElement?.closest?.('#townServices') ? document.activeElement : null;
    if (CL.tips.showing()?.day) hideTip(); // P17-09: its page is left
    g.townPage = page;
    if (page !== 'home' && page !== 'more') g.townParent = parent;
    if (page === 'people') g.townPeoplePage = 0;
    if (wide) refreshRoster();
    else renderTownPage();
    (wide && here ? here : page !== 'home' ? $('#townPageTitle') : wide ? $('#secondaryBtn') : $('#townMoreBtn')).focus({ preventScroll: true });
    pointGuide();
    placeTip();
  }
  function pageTownCards(items, strip, key, size) {
    const g = CL.game;
    const count = Math.ceil(items.length / size);
    const page = Math.max(0, Math.min(g[key] || 0, count - 1));
    g[key] = page;
    items.forEach((card, i) => { card.hidden = Math.floor(i / size) !== page; });
    const turn = (step, text) => el('button', {
      type: 'button', textContent: text, disabled: page + step < 0 || page + step >= count,
      onclick: () => { g[key] = page + step; renderTownPage(); $('#townPageTitle').focus(); },
    });
    strip.replaceChildren(...(count > 1 ? [
      turn(-1, 'Previous'), el('span', { textContent: `${page + 1} of ${count}`, role: 'status' }), turn(1, 'Next'),
    ] : []));
  }
  function renderTownPage() {
    const g = CL.game;
    const wide = widePlace();
    if (wide && g.townPage === 'more') g.townPage = 'home';
    const page = wide ? serviceOf() : g.townPage || 'home';
    $('#townDetails').classList.toggle('hidden', page === 'home');
    for (const panel of document.querySelectorAll('[data-town-panel]')) panel.classList.toggle('hidden', panel.dataset.townPanel !== page && !(wide && panel.dataset.townPanel === 'home'));
    $('.townVisit').classList.toggle('hidden', wide && page !== 'home');
    $('#townPageBack').classList.toggle('hidden', wide && g.mode !== 'settlement'); // there the Back at the top leaves it
    $('#townPageTitle').textContent = TOWN_PAGE_LABELS[page] || (wide ? { trade: 'Market', contracts: 'Contracts' }[page] : '') || '';
    if (page === 'people') pageTownCards([...$('#townOtherPeople').children], $('#townPeoplePages'), 'townPeoplePage', 4);
    if (page === 'events') pageTownCards([...$('#townEventBody').querySelectorAll(':scope > div > *')], $('#townEventPages'), 'townEventPage', 1);
    document.querySelector('#overlay .modal').scrollTop = 0;
    if (wide) $('.townPageBody').scrollTop = 0;
  }
  function townEvent(target) {
    const events = [...$('#townEventBody').querySelectorAll(':scope > div > *')];
    CL.game.townEventPage = Math.max(0, events.indexOf(target));
    openTownPage('events', 'home');
  }
  function bindTownMenu() {
    $('.townPageBar #townPageBack').onclick = () => openTownPage(CL.game.townPage === 'more' || widePlace() ? 'home' : CL.game.townParent);
    for (const b of document.querySelectorAll('[data-town-open]')) {
      b.onclick = () => {
        if (b.dataset.townOpen === 'events') CL.game.townEventPage = 0;
        openTownPage(b.dataset.townOpen);
      };
    }
  }

  function refreshRoster() {
    const c = CL.campaign;
    const p = CL.party;
    // P10-08: the company's numbers with their icons (the words stay for screen readers and tests).
    const sum = (icon, text) => el('span', { className: 'sumItem' }, el('span', { className: `ico ico-${icon}` }), text);
    $('#rosterSummary').replaceChildren(
      sum('book', `Day ${p.dayNumber()}`),
      sum('coin', `${CL.count(c.gold, 'crown')}`),
      sum('star', `${c.renown} renown`),
      sum('people', `${CL.party.headcount(c)}/${CL.count(p.partyCap(), 'soldier')}`),
      sum('sword', `${CL.count(c.victories, 'win')}`),
    );

    const sid = c.world.location;
    const settlement = p.currentSettlement();
    const wide = widePlace(); // P17-22
    if (settlement && (wide || CL.game.mode === 'settlement')) {
      const canvas = $('#townIllustration');
      const artKey = `${sid}/${CL.settings.get('artSetting')}`;
      if (canvas.dataset.place !== artKey) {
        CL.gfx.town.preview(canvas, CL.town.hubFor(sid), settlement);
        canvas.dataset.place = artKey;
      }
      const days = CL.upkeep.foodDays(c).toFixed(1);
      $('#townStatus').replaceChildren(sum('coin', `${CL.count(c.gold, 'crown')}`), sum('food_ration', `${days} ${Number(days) === 1 ? 'day’s' : 'days’'} food`), sum('people', `${p.healthySoldiers().length}/${c.roster.length} ready`));
    }

    $('#supplies').replaceChildren(...supplyParts(c));

    // Food: sold wherever the settlement trades (GDD §9: food is bought through settlement menus).
    const sellsFood = p.currentSettlement()?.services.includes('trade');
    const U = CL.upkeep;
    const price = U.rationPrice(c);
    [
      ['#buyFoodA', 3, "3 days'"],
      ['#buyFoodB', 7, "a week's"],
    ].forEach(([sel, days, label]) => {
      const b = $(sel);
      b.classList.toggle('hidden', !sellsFood);
      const rations = U.dailyRations(c) * days;
      b.dataset.rations = rations;
      b.textContent = `Buy ${label} food · ${CL.count(rations * price, 'crown')}`;
      b.disabled = c.gold < rations * price;
    });

    // Recruit buttons: one per troop the settlement's owner offers (hidden when none). A refusal
    // (P8-03) leaves them shown but disabled, with the reason on them and in the note below.
    const offers = p.troopsOffered();
    const hire = CL.rights.may(c, 'player', 'recruit', c.world.location);
    ['#recruitA', '#recruitB', '#recruitC'].forEach((sel, i) => {
      const b = $(sel);
      const id = offers[i];
      b.classList.toggle('hidden', !id);
      hireCard(b, id);
      if (!id) return;
      const t = CL.content.troop(id);
      b.dataset.troop = id;
      const price = CL.count(p.recruitPrice(id), 'crown');
      b.textContent = `Hire · ${price}`; // P17-13: the name, the face and the rest are on the card
      b.setAttribute('aria-label', `Hire · ${price}, ${t.name}`);
      b.disabled = !hire.ok || !p.canRecruit(c, id);
      b.title = hire.ok ? '' : hire.why;
    });
    // P13-01: a story stage's volunteers, paid by the quest or at a fixed fee, outside the place's own men.
    const vol = CL.story.volunteers(c, c.world.location);
    const vb = $('#volunteersBtn');
    vb.classList.toggle('hidden', !vol?.left);
    hireCard(vb, vol?.left ? vol.troop : null);
    if (vol?.left) {
      const t = CL.content.troop(vol.troop);
      vb.textContent = `Enlist a ${t.name} · ${vol.fee ? `${CL.count(vol.fee, 'crown')}` : 'paid for you'} (${vol.left} more)`;
      vb.disabled = p.headcount(c) >= p.partyCap(c) || c.gold < vol.fee;
    }
    $('#restBtn').classList.toggle('hidden', !p.canRest());
    $('#tradeBtn').classList.toggle('hidden', !CL.trade.hasMarket(c.world.location));
    const board = CL.contracts.offersContracts(c.world.location);
    $('#contractsBtn').classList.toggle('hidden', !board);
    const payday = c.contract?.status === 'done' && c.contract.giver === c.world.location;
    const posted = board ? CL.contracts.offersAt(c, c.world.location) : [];
    const better = posted.filter((o) => o.why).length; // P12-19: what is posted, at a glance
    $('#contractsBtn').textContent = payday ? 'Contracts — collect pay!' : posted.length ? `Contracts · ${posted.length} posted${better ? ', better pay' : ''}` : 'Contracts';
    const locals = CL.town.peopleOf(sid).filter((n) => n.action !== 'leave' && CL.story.test(n.visible));
    const places = ['innkeeper', 'merchant', 'recruiter', 'elder'].map((role) => CL.town.cast(sid, role)).filter(Boolean);
    const localContact = (n) => ({
      id: n.dialogue || n.id,
      name: n.name,
      npc: n.id,
      tag: n.tag,
      person: n,
      open: () => CL.town.open(n),
    });
    const contacts = CL.story.byMatter([
      ...places.map((place) => locals.find((n) => n.id === place.id)).filter(Boolean).map(localContact),
      ...locals.filter((n) => n.dialogue && !places.some((place) => place.id === n.id)).map(localContact),
      ...CL.story.peopleAt(sid, c).map((t) => ({ id: t.id, name: CL.story.speakerOf(t, c), open: () => talkTo(t.id) })),
    ].filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i).map((p) => {
      const matter = CL.story.matter(c, sid, p.person || { dialogue: p.id }); // P17-13: a quest, a payment or news first
      return { ...p, matter, service: places.some((place) => place.id === p.npc) };
    }), (p) => p);
    const landmarks = CL.town.hubFor(sid)?.obstacles || [];
    const services = {
      innkeeper: ['tavern', 'Inn', 'Food & rest'],
      merchant: ['stall', 'Market', 'Trade & gear'],
      recruiter: ['barracks', 'Muster Hall', 'Recruit soldiers'],
      elder: [null, 'Elder’s house', 'Local affairs'],
      official: [null, 'Local official', 'Local affairs'],
    };
    // P17-22: on a wide screen a service's keeper is met at the service, unless they have something for you.
    const guided = CL.story.guide(c)?.point;
    const guidedNpc = guided?.[0] === '@' ? CL.story.person(guided.slice(1), c)?.npc : null;
    const listed = wide ? contacts.filter((p) => !p.service || p.matter || p.npc === guidedNpc || !Object.values(SERVICES).some((s) => s.role === p.person?.role)) : contacts;
    const contactButtons = [
      ...listed.map((contact) => {
        const name = `Talk to ${contact.name}`;
        const b = el('button', { type: 'button', onclick: contact.open, ariaLabel: name });
        const service = contact.service && services[contact.person?.role];
        const m = contact.matter;
        if (service) {
          const label = landmarks.find((o) => o.look === service[0])?.label || service[1];
          const { look, role } = talkAppearance(contact.person);
          if (look) b.append(faceImg(el('img', { className: 'portrait contactPortrait', alt: '' }), look, FACE.contact[0], { role, ...FACE.contact[1], lazy: true }));
          const namePlate = shortName(contact);
          b.append(el('span', {}, el('b', { textContent: label }), el('small', { textContent: namePlate }), m ? markOf(m) : el('small', { className: 'contactService', textContent: service[2] })));
        } else {
          if (m) {
            const { look, role } = talkAppearance(contact.person || { id: contact.id });
            if (look) b.append(faceImg(el('img', { className: 'portrait contactPortrait', alt: '' }), look, FACE.contact[0], { role, ...FACE.contact[1], lazy: true }));
          }
          b.append(m ? el('span', {}, el('b', { className: 'contactWho' }, el('span', { className: 'talkTo', textContent: 'Talk to ' }), contact.name), markOf(m)) : el('b', { textContent: name }));
        }
        if (m) {
          b.dataset.matter = m.kind;
          if (m.kind === 'quest') b.dataset.quest = m.quest;
          b.setAttribute('aria-description', m.words);
        }
        b.dataset.contactName = name;
        const cast = CL.content.table('dialogue')[contact.id]?.cast;
        if (typeof cast === 'string') b.dataset.cast = cast;
        if (contact.npc) b.dataset.npc = contact.npc;
        return b;
      }),
      ...CL.training.here(c, sid).map((m) => el('button', {
        type: 'button', textContent: `Talk to ${m.master}`, onclick: () => CL.town.open(CL.training.npc(m))
      })),
      ...(CL.training.yard(c) ? [el('button', {
        type: 'button', textContent: 'Practice', onclick: openYard
      })] : []),
    ];
    const first = wide ? contactButtons.length : 4;
    $('#townMainPeople').replaceChildren(...contactButtons.slice(0, first));
    $('#townOtherPeople').replaceChildren(...contactButtons.slice(first));
    $('#townOtherBtn').classList.toggle('hidden', contactButtons.length <= first);
    $('#townContactsTitle').classList.toggle('hidden', wide && !contactButtons.length);
    const waiting = contacts.slice(4).find((p) => p.matter)?.matter; // more marked people than the page holds
    $('#townOtherBtn').replaceChildren('More people', ...(waiting ? [markOf(waiting)] : []));
    $('#happeningsHere').replaceChildren(...happeningCards(c, c.world.location));
    const tourney = CL.tourney.view(c, sid);
    $('#tourneyHere').replaceChildren(...tourneyCard(c, sid, tourney));
    renderTownPriority(c, payday, tourney);
    $('#businessHere').replaceChildren(...millCard(c, c.world.location));
    $('#siegeHere').replaceChildren(...siegeCard(c, c.world.location)); // P8-06a
    $('#townEventsBtn').classList.toggle('hidden', !$('#townEventBody').querySelector(':scope > div > *'));
    $('#townEventsBtn').textContent = $('#siegeHere').childElementCount ? 'Siege & town events' : 'Town events';
    $('[data-town-open="provisions"]').classList.toggle('hidden', !sellsFood && !p.canRest());
    $('[data-town-open="recruit"]').classList.toggle('hidden', !offers.length && !vol?.left);
    serviceRows(contacts);
    if ((wide || CL.game.mode === 'settlement') && CL.game.townPage) renderTownPage();
    $('#serviceNote').textContent = !hire.ok
      ? `${hire.why}.`
      : offers.length
        ? p.offerWords(c, c.world.location) + p.waitCost(c, c.world.location) // P12-17: how many are left, and when more will come
        : 'No one here is looking to take up arms.';
    // P17-13: why nobody can join now, and what the company lacks.
    const stop = hire.ok ? CL.troopTree.hireStop(c, sid, offers) : null;
    $('#recruitStop').classList.toggle('hidden', !stop);
    $('#recruitStop').textContent = stop?.title || '';
    $('#recruitHint').textContent = stop?.text || (hire.ok && !stop && offers.length ? CL.troopTree.gapHint(c, offers) : '');
    pointGuide();
  }

  /** Put one actionable update beside the town's entrance. Its source is the live campaign. */
  function renderTownPriority(c, payday, tourney) {
    const guide = CL.story.guide(c);
    const hold = CL.story.holdAt(c, c.world.location);
    const quest = CL.story.currentQuest(c);
    const food = CL.upkeep.foodDays(c) < 1;
    const canRestock = !$('#buyFoodA').classList.contains('hidden');
    const card = $('#townPriority');
    const offer = quest ? null : document.querySelector('#prep button[data-quest]');
    const listHere = CL.firstDay.delivered(c) && CL.story.spotOf('@home', c)?.id === c.world.location ? CL.firstDay.steps(c) : null;
    const show = (title, text, label, action) => {
      card.classList.remove('hidden');
      card.replaceChildren(
        el('h2', { id: 'townPriorityTitle', textContent: title }),
        el('p', { textContent: text }),
        el('button', { type: 'button', textContent: label, onclick: action }),
      );
    };
    const storyStep = (title, text, point, step = null) => {
      const contact = guideTarget(point)?.closest('button[data-contact-name]') || (step ? document.querySelector(`#prep button[data-quest="${step}"]`) : null); // P17-13: whoever has the step here
      const name = contact?.dataset.contactName;
      show(title, text, name || 'Open Journal', contact ? () => contact.click() : openJournal);
    };
    if (hold && guide && guide.point === '#volunteersBtn') show(guide.title, CL.tips.say(guide.text), 'See volunteers', () => openTownPage('recruit', 'home'));
    else if (hold && guide) storyStep(guide.title, CL.tips.say(guide.text), guide.point);
    else if (payday) show(CL.story.PAY_WORDS, 'Your completed contract is ready to turn in here.', 'Open contracts', () => changeMode('contracts'));
    else if (food && canRestock) show('Low provisions', 'Less than one day of food remains.', 'See food and prices', () => {
      openTownPage('provisions', 'home');
      const foodButton = $('#buyFoodA');
      (foodButton.disabled ? $('#townPageTitle') : foodButton).focus();
    });
    else if (listHere) show(listHere.title, `Still to do: ${listHere.steps.filter((s) => s.state !== 'done').map((s) => s.text.toLowerCase()).join(', ')}.`, 'See the list', openFirstDay); // P17-09
    else if (quest?.objective) {
      // The letter has a named recipient even though its stage does not open a tutorial card.
      const here = CL.story.marks(c).some((mark) => mark.quest === quest.id && mark.id === c.world.location);
      const point = guide?.quest === quest.id ? guide.point : quest.id === 'q1' && here ? '@recipient' : null;
      storyStep(quest.title, quest.objective, point, quest.id);
    }
    else if (offer) show(CL.story.title(offer.dataset.quest, c), `${offer.dataset.contactName.replace(/^Talk to /, '')} is here.`, offer.dataset.contactName, () => offer.click()); // P17-13: the next quest's giver
    else if (tourney) show('Tournament', tourney.title, 'See tournament', () => townEvent($('#tourneyHere .tourney')));
    else {
      card.classList.add('hidden');
      card.replaceChildren();
    }
  }

  /** P17-02: the button to press now for a guide's point: its own, else on the way to the volunteers the one that leads there. */
  function guideWay(point) {
    if (point !== '#volunteersBtn' || CL.game.mode !== 'settlement' || CL.game.townPage === 'recruit') return guideTarget(point);
    if (widePlace()) return $(CL.game.townPage === 'home' ? '#townPriority button' : '#townServices [data-town-open="recruit"]'); // P17-22: always at hand there
    return CL.game.townPage === 'more' ? $('[data-town-open="recruit"]') : $('#townPriority button');
  }

  function guideTarget(point) {
    if (!point) return null;
    if (point[0] === '#') return $(point);
    const cast = point.slice(1);
    const npc = CL.story.person(cast, CL.campaign)?.npc;
    return document.querySelector(`#prep button[data-cast="${cast}"]`) || (npc ? document.querySelector(`#prep button[data-npc="${npc}"]`) : null);
  }

  /**
   * P13-01: the story guide's pulse on what to tap: a button, or the Talk to button of a person. With
   * reduced effects, a still frame instead. The streets and the map draw their own (js/render.js).
   */
  function pointGuide() {
    const guide = CL.campaign && CL.story.guide(CL.campaign);
    const step = CL.game.mode === 'battle' && CL.tips.touchy() ? CL.tips.showing()?.control : null; // P17-02: the button a fight's prompt names
    const asked = CL.tips.showing(); // P17-09: *Show me*, or the speed button on the road
    const target = step ? $(step) : asked?.control && !asked.step ? controlOf(asked) : guideWay(guide?.point);
    const cls = CL.settings?.get('reducedEffects') ? 'guideFrame' : 'guidePulse';
    for (const e of document.querySelectorAll('.guidePulse, .guideFrame')) if (e !== target) e.classList.remove('guidePulse', 'guideFrame');
    if (target) {
      target.classList.remove(cls === 'guidePulse' ? 'guideFrame' : 'guidePulse');
      target.classList.add(cls);
    }
  }

  /**
   * World events here (P7-08): what is going on, what happens if no one helps, and the one decision
   * (take part or not); a choice that cannot be made says why.
   */
  function happeningCards(c, sid) {
    const H = CL.happenings;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    return H.here(c, sid).map((e) => {
      const d = CL.content.get('world_events', e.kind);
      const card = el('div', 'happening');
      card.dataset.happening = e.kind;
      const left = Math.max(0, e.until - c.day);
      card.append(el('b', '', `${d.name} · ${left < 1 ? 'today only' : `${CL.count(Math.floor(left), 'day')} left`}`));
      card.append(el('p', '', H.fill(d.text, e, c)));
      const taken = H.takenText(e);
      if (taken) card.append(el('p', 'taken', taken));
      else card.append(el('p', 'ignored', H.fill(d.ignored, e, c)));
      const row = el('div', 'row');
      for (const o of H.options(c, e)) {
        const b = el('button', '', o.text);
        b.type = 'button';
        b.dataset.choice = o.id;
        b.disabled = Boolean(o.reason);
        if (o.reason) b.title = o.reason;
        b.onclick = () => {
          const r = H.choose(c, e.id, o.id);
          if (!r.ok) message(r.reason);
          CL.save.write();
          refreshRoster();
        };
        row.append(b);
        if (o.reason) row.append(el('span', 'why', o.reason));
      }
      if (row.childElementCount) card.append(row);
      return card;
    });
  }

  /** The tournament here (P7-09): its prizes and fee and Enter, or your place in the bracket and Fight. */
  function tourneyCard(c, sid, v) {
    if (!v) return [];
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const card = el('div', 'happening tourney');
    card.tabIndex = -1;
    card.dataset.tourney = v.kind;
    card.append(el('b', '', v.title));
    for (const l of v.lines) card.append(el('p', '', l));
    if (v.format) card.dataset.format = v.format; // P11-19
    // P11-02: the format's kit (P11-19: loaned, or your own), through the gear check: what you fight with, and anything it finds.
    const F = CL.tourney.formatAt(c, sid);
    const kit = CL.tourney.kitFor(c, F);
    if (kit) card.append(...findingRows(CL.gear.check(c, kit, { which: 'primary', loaner: F.kit !== 'own', mounted: F.mount === 'horse' }), 'p'));
    const row = el('div', 'row');
    const button = (text, id, fn, reason = '') => {
      const b = el('button', '', text);
      b.type = 'button';
      b.id = id;
      b.disabled = Boolean(reason);
      if (reason) b.title = reason;
      b.onclick = fn;
      row.append(b);
      if (reason) row.append(el('span', 'why', reason));
    };
    if (v.kind === 'open') {
      button(v.enter, 'tourneyEnter', () => {
        const r = CL.tourney.enter(c, sid);
        if (!r.ok) message(r.reason);
        CL.save.write();
        refreshRoster();
      }, v.reason);
    } else {
      button(v.fight, 'tourneyFight', () => CL.tourney.fight(c));
      button('Withdraw', 'tourneyWithdraw', () => {
        CL.tourney.withdraw(c);
        CL.save.write();
        refreshRoster();
      });
    }
    card.append(row);
    return [card];
  }

  /**
   * The mill (P7-10): for sale here, with what it would make at today's prices and the one decision
   * (buy); or yours, with its money, who runs it, its weekly reports, a seizure warning, money in and
   * out and the manager (at the mill only), the expert price rules, and Sell (from anywhere: the
   * Accounts screen shows it too). Selling asks for a second tap.
   * @param {Campaign} c @param {string | null} sid the settlement you are in, or null on the Accounts screen
   */
  function millCard(c, sid) {
    const B = CL.business;
    const R = B.rules();
    const mine = B.get(c);
    const v = sid ? B.view(c, sid) : mine ? { kind: 'owned', b: mine } : null;
    if (!v) return [];
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const redraw = () => {
      CL.save.write();
      refreshRoster();
      if (c === CL.campaign && CL.game.mode === 'accounts') renderAccounts();
    };
    const card = el('div', 'happening mill');
    card.dataset.mill = v.kind;
    const row = el('div', 'row');
    const button = (text, id, fn, reason = '') => {
      const b = el('button', '', text);
      b.type = 'button';
      b.id = id;
      b.disabled = Boolean(reason);
      if (reason) b.title = reason;
      b.onclick = () => {
        if (fn(b) !== false) redraw();
      };
      row.append(b);
      if (reason) row.append(el('span', 'why', reason));
      return b;
    };
    const signed = (n) => (n >= 0 ? `+${n}` : `−${-n}`);
    const guess = (where, id) => {
      const e = B.estimate(c, where, id);
      return e.n ? `about ${e.n} sacks a week, for ${signed(e.profit)} crowns after the wage and the lord's due` : `nothing: ${e.why}`;
    };
    if (v.kind === 'forSale') {
      card.append(el('b', '', `A mill for sale · ${CL.count(v.price, 'crown')}`));
      card.append(el('p', '', `A miller grinds grain into flour and sells it here every week, paying for grain and wages from the mill's own money; the owner of ${CL.soldiers.placeName(sid)} takes ${Math.round(R.due * 100)}% of the sales. You decide only to buy or to sell.`));
      card.append(el('p', 'estimate', `At today's prices the village miller would grind ${guess(sid, 'miller')}.`));
      // P12-18: what it would take to earn back its price, with each manager.
      const pay = (id) => B.paybackWords(v.price, B.estimate(c, sid, id).profit);
      const master = R.managers.master;
      card.append(el('p', 'estimate', `With the village miller it ${pay('miller')}; with ${master.name} (${master.hire} to hire, ${master.wage} a week) it ${pay('master')}. Each payday it keeps ${R.keep} crowns for the next week and sends you the rest.`));
      button(`Buy the mill · ${v.price}`, 'millBuy', () => {
        const b = B.buy(c, sid);
        message(b ? `You own the mill at ${CL.soldiers.placeName(sid)}. Put crowns in for grain and wages.` : B.blocked(c, sid) || 'Cannot buy it');
      }, v.why || '');
      card.append(row);
      return [card];
    }
    const b = v.b;
    const m = B.manager(b);
    const here = B.atMill(c);
    const money = B.cash(c);
    card.append(el('b', '', `Your mill at ${CL.soldiers.placeName(b.place)} · its money ${CL.count(money, 'crown')}`));
    card.append(el('p', '', `Run by ${m.name} (${m.wage} a week). ${b.weeks ? `${b.weeks} week${b.weeks === 1 ? '' : 's'} run, ${signed(b.profit)} crowns in all. ` : ''}Each payday it runs a week on its own, keeps ${R.keep} crowns for the next and sends you the rest.`));
    // P12-18: how far it has come toward paying for itself.
    if (b.weeks) {
      const left = b.paid - b.profit;
      const pace = b.profit / b.weeks;
      card.append(el('p', 'estimate', left <= 0 ? `It has paid for itself (${CL.count(b.paid, 'crown')}).` : `It has earned back ${Math.max(0, b.profit)} of its ${CL.count(b.paid, 'crown')}; at this pace it ${B.paybackWords(left, pace).replace('would pay for itself', 'pays for itself')}.`));
    }
    if (b.seizeOn !== null) card.append(el('p', 'warn', `${CL.realm.faction(b.owner)?.name || 'The owner'} will seize it on day ${CL.party.dayNumber(b.seizeOn)} unless you sell it or mend relations first.`));
    if (here) card.append(el('p', 'estimate', `At today's prices: ${guess(b.place, b.manager)}.`));
    if (b.log.length) {
      const ul = el('ul', 'soldierNotes millLog');
      for (const e of b.log.slice(-4).reverse()) ul.append(el('li', e.bad ? 'bad' : '', `Day ${CL.party.dayNumber(e.day)}: ${e.text}`));
      card.append(ul);
    }
    const away = here ? '' : 'At the mill only';
    button('Put in 50', 'millFund', () => B.fund(c, Math.min(50, c.gold)), away || (c.gold <= 0 ? 'Your purse is empty' : ''));
    button('Put in 200', 'millFund200', () => B.fund(c, Math.min(200, c.gold)), away || (c.gold <= 0 ? 'Your purse is empty' : ''));
    button('Take all out', 'millTake', () => B.fund(c, -money), away || (money <= 0 ? 'Nothing in it' : ''));
    const other = b.manager === 'master' ? 'miller' : 'master';
    const om = R.managers[other];
    button(other === 'master' ? `Hire ${om.name} · ${om.hire}` : `Back to ${om.name}`, 'millManager', () => B.setManager(c, other), away || (om.hire > c.gold ? `You need ${CL.count(om.hire, 'crown')}` : ''));
    const sale = B.saleValue(b);
    button(`Sell · ${CL.count(sale, 'crown')}`, 'millSell', (btn) => {
      if (!btn.dataset.confirm) {
        btn.dataset.confirm = '1';
        btn.textContent = CL.tips.say(`Sell for ${sale} and its ${CL.count(money, 'crown')}? It can't be undone. Tap again`);
        return false;
      }
      const r = B.sell(c);
      if (r) message(`Sold the mill for ${CL.count(r.price, 'crown')}${r.cash ? `, and took its ${CL.count(r.cash, 'crown')}` : ''}`);
    });
    card.append(row);
    // The expert layer: price rules.
    const rules = el('details', 'millRules');
    rules.append(el('summary', '', 'Price rules (expert)'));
    const pick = (key, label, words) => {
      const lab = el('label', '', `${label} `);
      const sel = Object.assign(document.createElement('select'), { id: key === 'maxInput' ? 'millMaxGrain' : 'millMinFlour' });
      for (const x of R.rules[key]) sel.append(Object.assign(document.createElement('option'), { value: x === null ? '' : String(x), textContent: x === null ? 'no limit' : words(x), selected: b.rules[key] === x }));
      sel.onchange = () => {
        B.setRule(c, key, sel.value === '' ? null : Number(sel.value));
        redraw();
      };
      lab.append(sel);
      return lab;
    };
    rules.append(pick('maxInput', 'Pay for grain at most', (x) => `${x} a sack`), pick('minOutput', 'Sell flour for at least', (x) => `${x} a sack`));
    rules.append(el('p', '', 'Without rules the miller grinds while each sack leaves a crown after the lord’s due.'));
    card.append(rules);
    return [card];
  }

  /** Food / morale / wages readout, with warnings highlighted (GDD §11). */
  function supplyParts(c) {
    const U = CL.upkeep;
    const days = U.foodDays(c);
    const wages = U.weeklyWages(c);
    const span = (text, warn) => Object.assign(document.createElement('span'), { textContent: text, className: warn ? 'warn' : '' });
    const moraleWord = c.morale >= 60 ? 'steady' : c.morale >= U.MORALE.desertBelow ? 'shaken' : 'mutinous';
    return [
      span(`Food: ${days >= 10 ? Math.floor(days) : days.toFixed(1)} days (${U.dailyRations(c)}/day)`, days < 1),
      span(` · Morale: ${Math.round(c.morale)} ${moraleWord}`, c.morale < U.MORALE.desertBelow),
      span(
        wages ? ` · Wages: ${CL.count(wages, 'crown')} due day ${CL.party.dayNumber(c.nextWagesDay)}` : ' · No wages owed',
        wages > c.gold + CL.accounts.balance(c, 'chest'),
      ),
      span(CL.accounts.balance(c, 'chest') ? ` · Chest: ${CL.count(CL.accounts.balance(c, 'chest'), 'crown')}` : ''),
    ];
  }

  function hideBattleOverlays() {
    $('#stage').dataset.mode = 'battle';
    leaveButton();
    $('#stage').toggleAttribute('data-duel', Boolean(CL.game.duel)); // a tournament bout: no orders (P7-09)
    if (CL.tips?.showing()) hideTip();
    setTimeout(() => CL.tips?.check('battle'), 0); // at once: the first battle waits on its card (battles don't start through changeMode)
    requestAnimationFrame(fitHud);
    $('#attackBtn .btnLabel').textContent = 'ATTACK';
    CL.input?.releaseHeld?.(); // P11-09: a battle starts with nothing held
    gearButtons();
    $('#overlay').classList.add('hidden');
    $('#ordersPanel').classList.add('hidden');
    $('#prepPanel').classList.add('hidden'); // the battle starts from the preparation screen (V2-07)
  }

  /** Show the selected group and highlight it plus that group's current order. */
  /** The tactical overview opened or closed (V2-06): the Orders panel comes with it, to pick a group. */
  function showOverview(on) {
    $('#mapBtn')?.classList.toggle('active', on);
    $('#ordersPanel').classList.toggle('hidden', !on);
    if (on) showSelectedGroup(CL.game.group);
    placeMessage();
  }

  /**
   * The Orders panel for the selected division (P9-B4: a button for each division the battle has, its
   * formations, and on the tactical map what a tap does and when).
   */
  function showSelectedGroup(group) {
    const g = CL.game;
    const D = CL.divisions;
    const c = CL.campaign;
    const role = D.roleOf(group);
    const state = g.groupState?.[group]; // forming · formed · advancing · engaged (V2-08a)
    const mood = CL.morale?.word(g, 'ally', role); // wavering · falling back · routing (V2-08b)
    // P11-13: the order's state (moving, holding, engaged, done, can't: why) and a formation's ranks.
    const os = g.orderState?.[group];
    const ranks = os?.cohesion != null ? ` · ranks ${Math.round(os.cohesion * 100)}%` : '';
    const doing = os ? (os.state === 'cant' ? `can't: ${os.reason}` : os.word) : state;
    $('#selectedGroup').textContent = D.name(c, group) + (doing && !(os?.state === 'cant' && mood) && mood !== 'routing' ? ` · ${doing}` : '') + (os?.state !== 'cant' ? ranks : '') + (mood ? ` · ${mood}` : '');
    $('#selectedGroup').dataset.state = os?.state || state || '';
    for (const b of document.querySelectorAll('#groupRow [data-group]')) b.dataset.state = g.orderState?.[b.dataset.group]?.state || '';
    const wait = g.mode === 'battle' ? Math.ceil(CL.morale?.rallyIn(g) || 0) : 0;
    const rb = $('#rallyBtn');
    if (rb) {
      rb.textContent = wait ? `Rally in ${wait} s` : `${CL.keys ? CL.keys.mark('rally') : 'R '}Rally`;
      rb.disabled = Boolean(wait) || !g.hero?.alive;
    }
    // The divisions: the three of the roles always (one without soldiers shown unavailable, GDD §7), and the others the battle has.
    const here = new Set(D.present(g));
    const shown = D.SLOTS.filter((d, i) => i < 3 || here.has(d));
    const row = $('#groupRow');
    if (row && row.childElementCount !== shown.length) {
      row.replaceChildren(
        ...shown.map((d) => {
          const btn = Object.assign(document.createElement('button'), { type: 'button' });
          btn.dataset.group = d;
          btn.onclick = () => CL.combat.order(d, null);
          return btn;
        }),
      );
    }
    for (const b of row ? row.querySelectorAll('[data-group]') : []) {
      b.textContent = `${CL.keys ? CL.keys.mark(b.dataset.group) : `${D.SLOTS.indexOf(b.dataset.group) + 1} `}${D.name(c, b.dataset.group)}`;
      b.disabled = !g.allies?.some((a) => a.alive && (a.div || a.role) === b.dataset.group && !a.companion && !a.outside) && D.roleOf(b.dataset.group) !== 'infantry';
      b.classList.toggle('active', b.dataset.group === group);
    }
    const current = g.orders?.[group];
    for (const b of document.querySelectorAll('[data-order]')) b.classList.toggle('active', b.dataset.order === current);
    // The selected division's formation: only those its soldiers can take (P7-11, P9-B4).
    const can = D.FORMATIONS[role] || ['loose'];
    const has = D.members(g, group).length > 0;
    for (const b of document.querySelectorAll('[data-formation]')) {
      b.classList.toggle('hidden', !can.includes(b.dataset.formation));
      b.classList.toggle('active', b.dataset.formation === CL.formations.chosenFor(g, group));
      b.disabled = !has;
    }
    // Layer 4: on the tactical map, what a tap does and when.
    for (const id of ['#mapActionRow', '#mapTimingRow']) $(id)?.classList.toggle('hidden', !g.overview);
    $('#ordersPanel').classList.toggle('onMap', Boolean(g.overview)); // on the map: the divisions, the action and when, out of the field's way
    for (const b of document.querySelectorAll('[data-map-action]')) b.classList.toggle('active', b.dataset.mapAction === (g.mapAction || 'move'));
    for (const b of document.querySelectorAll('[data-map-timing]')) b.classList.toggle('active', b.dataset.mapTiming === String(g.mapTiming ?? 'now'));
  }

  function setPaused(paused, reason) {
    const g = CL.game;
    if (g.mode !== 'battle' || g.paused === paused) return;
    g.paused = paused;
    if (paused) CL.input?.releaseHeld?.(); // P11-09: a pause (or a card, Help, Settings) lets go of everything
    $('#pauseBtn').textContent = paused ? 'Resume' : 'Pause';
    CL.diag.log('info', paused ? 'Paused' : 'Resumed', reason ? { reason } : undefined);
  }

  function togglePause() {
    setPaused(!CL.game.paused);
  }

  /** Pause for a lifecycle reason (tab hidden, rotation). Never auto-resumes. */
  function autoPause(reason) {
    setPaused(true, reason);
  }

  function showRotatePrompt(show) {
    $('#rotate').classList.toggle('hidden', !show);
  }

  // ---- Diagnostics panel ----

  function report() {
    const g = CL.game;
    return {
      build: CL.BUILD,
      time: new Date().toISOString(),
      url: location.href,
      userAgent: navigator.userAgent,
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      game: {
        mode: g.mode,
        paused: g.paused,
        hero: g.hero ? { hp: g.hero.hp, x: g.hero.x, y: g.hero.y, alive: g.hero.alive } : null,
        wave: g.wave,
        kills: g.kills,
        allies: g.allies.length,
        liveAllies: g.allies.filter((x) => x.alive).length,
        enemies: g.enemies.length,
        liveEnemies: g.enemies.filter((x) => x.alive).length,
        orders: g.orders,
        group: g.group,
        campaign: CL.campaign,
      },
      fps: CL.diag.fps,
      events: CL.diag.events,
    };
  }

  function download(name, type, data) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([data], { type }));
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function bindArtDebug() {
    const inspect = el('input', { type: 'checkbox', checked: inspectCharacters });
    const browse = el('button', { type: 'button', textContent: 'Browse characters', disabled: !inspectCharacters, onclick: openAppearanceDirectory });
    inspect.onchange = () => {
      inspectCharacters = inspect.checked;
      browse.disabled = !inspectCharacters;
      if (CL.game.mode === 'talk') renderTalk();
    };
    $('#cheatPanel h2').after(el('div', { id: 'debugAppearanceControls', className: 'appearanceTools' },
      el('label', {}, inspect, ' Inspect characters'),
      browse,
      artSelect('Menu portraits', PORTRAIT_STYLES, CL.gfx.portrait.faces, (faces) => {
        CL.gfx.portrait.faces = faces;
        if (CL.game.mode === 'talk') renderTalk();
        else refresh();
      }),
    ));
  }

  function renderDebug() {
    const r = report();
    $('#debugStats').textContent = JSON.stringify(
      {
        build: r.build,
        mode: r.game.mode,
        hero: r.game.hero,
        units: { allies: r.game.liveAllies, enemies: r.game.liveEnemies },
        fps: r.fps,
        frameMs: { simulation: Number(CL.diag.simMs.toFixed(2)), drawing: Number(CL.diag.drawMs.toFixed(2)) },
        battleSize: CL.combat.BATTLE.activeCap,
        assets: r.assets,
        campaign: CL.campaign,
      },
      null,
      2,
    );
    $('#debugEvents').textContent = CL.diag.events
      .slice(-150)
      .map((e) => `${e.date} [${e.level}] ${e.msg} ${e.data ? JSON.stringify(e.data) : ''}`)
      .join('\n');
  }

  const isDebugOpen = () => !$('#debugPanel').classList.contains('hidden');

  function toggleDebug() {
    $('#debugPanel').classList.toggle('hidden');
    if (isDebugOpen()) renderDebug();
  }

  // ---- Conversations from a settlement menu, and the Quest Journal (GDD screen 10) ----

  /** The story's end, full screen (P17-29); afterwards the sandbox carries on (GDD §10). */
  function showEnding() {
    const e = CL.ending.of(CL.campaign);
    if (!e) return;
    CL.game.ending = { e, at: 0, again: false };
    CL.save.write();
    changeMode('ending');
  }

  /** P17-29: the end, read again from the Journal. */
  function readEnding() {
    const e = CL.ending.of(CL.campaign);
    if (!e) return;
    CL.game.ending = { e, at: 0, again: true };
    changeMode('ending');
  }

  /** The faces beside what became of them: the people of the opening, a companion, a lord. */
  function endingFace(b) {
    const c = CL.campaign;
    if (b.who === 'lord') return b.pid && c.people?.[b.pid] ? { L: CL.gfx.ui.lordLook(c, b.pid), role: 'local' } : null;
    if (CL.content.table('companions')[b.who]) return { L: CL.gfx.fig.companionLook(b.who), role: 'local' };
    const { look, role } = talkAppearance({ id: `opening_${b.who}` });
    return look ? { L: look, role } : null;
  }

  /** P17-29: the end's pages: its pictures, what became of them, your company, your tale. Next and Back, by hand or by the arrow keys. */
  function renderEnding() {
    const c = CL.campaign;
    const g = CL.game.ending;
    const t = g.e.tale;
    const A = CL.gfx.ending;
    const pages = [...t.pages.map((p) => ({ ...p, kind: 'picture' })), { kind: 'became' }, { kind: 'company' }, { kind: 'tale' }];
    const last = pages.length - 1;
    const behind = t.pages.at(-1).scene; // the lists stand over the last picture
    const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    $('#endingScreen')?.remove();
    const box = Object.assign(make('section'), { id: 'endingScreen' });
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'endingTitle');
    const cv = Object.assign(document.createElement('canvas'), { id: 'endingPicture' });
    cv.setAttribute('role', 'img');
    const words = Object.assign(make('div'), { id: 'endingWords' });
    const bar = Object.assign(make('div'), { id: 'endingBar' });
    box.append(cv, words, bar);
    $('#stage').append(box);
    const who = A.cast(c, g.e.ending, t.scene);
    const k = Math.min(3, Math.max(1, (box.clientWidth / A.W) * (window.devicePixelRatio || 1)));
    [cv.width, cv.height] = [Math.round(A.W * k), Math.round(A.H * k)];
    const x = cv.getContext('2d');
    const kept = {};
    const still = CL.settings.get('reducedEffects');
    let shown = null;
    let turn = 0;
    const frame = () => {
      if (!box.isConnected || CL.game.mode !== 'ending') return;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.drawImage(kept[shown], 0, 0);
      x.setTransform(k, 0, 0, k, 0, 0);
      A.life(x, shown, who, still ? 0 : performance.now() / 1000);
    };
    const run = (n) => {
      if (n !== turn || !box.isConnected) return;
      frame();
      if (!still) requestAnimationFrame(() => run(n));
    };
    const picture = (scene) => {
      kept[scene] ||= A.paint(scene, who, k);
      if (shown === scene) return;
      shown = scene;
      cv.dataset.scene = scene;
      cv.setAttribute('aria-label', CL.story.format(A.WORDS[scene], c));
      run(++turn);
    };
    const button = (id, label, fn) => {
      const b = Object.assign(make('button', '', label), { type: 'button', id });
      b.onclick = fn;
      return b;
    };
    const go = (to) => {
      const at = Math.max(0, Math.min(last, to));
      if (at === g.at && words.firstChild) return;
      g.at = at;
      page();
    };
    const copy = async () => {
      const text = CL.ending.text(t);
      const b = $('#endingCopy');
      const say = (ok) => {
        b.textContent = ok ? 'Copied' : 'Select the text to copy it';
      };
      try {
        await navigator.clipboard.writeText(text);
        say(true);
      } catch {
        // No clipboard here: the text itself, selected.
        const area = Object.assign(make('textarea'), { id: 'endingText', value: text, readOnly: true });
        $('#endingText')?.remove();
        words.append(area);
        area.focus();
        area.select();
        say(false);
      }
    };
    function page() {
      const p = pages[g.at];
      box.dataset.page = p.kind;
      picture(p.scene || behind);
      const title = Object.assign(make('h2', '', { picture: t.title, became: 'What became of them', company: 'Your company', tale: t.hero }[p.kind]), { id: 'endingTitle' });
      words.scrollTop = 0;
      if (p.kind === 'picture') words.replaceChildren(make('p', '', p.text));
      if (p.kind === 'became') {
        const list = make('ul', 'endingPeople');
        for (const b of t.became) {
          const li = make('li');
          li.dataset.who = b.who;
          const f = endingFace(b);
          const img = Object.assign(document.createElement('img'), { className: 'portrait', alt: '' });
          if (f) faceImg(img, f.L, FACE.speaker[0], { role: f.role, ...FACE.speaker[1] });
          const say = make('div');
          say.append(make('b', '', b.name), make('p', '', b.text));
          li.append(...(f ? [img] : []), say);
          list.append(li);
        }
        words.replaceChildren(title, list);
      }
      if (p.kind === 'company') {
        const served = make('p', 'endingNames', t.served.length ? `${t.served.join(', ')}${t.more ? ` and ${t.more} more` : ''}.` : 'Nobody rides with you now.');
        const fell = make('ul', 'endingFell');
        fell.append(...t.fell.map((f) => make('li', '', CL.ending.fellLine(f))));
        const before = t.lost - t.fell.length;
        words.replaceChildren(title, make('h3', '', `Served to the end (${t.served.length + t.more})`), served,
          make('h3', '', `Fell on the way (${t.lost})`), ...(t.fell.length ? [fell] : [make('p', '', 'Nobody. You brought them all through.')]),
          ...(before > 0 ? [make('p', '', `And ${before} before them.`)] : []));
      }
      if (p.kind === 'tale') {
        const list = make('dl', 'endingCount');
        for (const [name, value] of CL.ending.rows(t)) {
          const row = make('div');
          row.append(make('dt', '', name), make('dd', '', value));
          list.append(row);
        }
        words.replaceChildren(title, make('p', 'endingWho', t.who), list);
      }
      box.querySelector(':scope > h2')?.remove(); // the first picture's title stands above it
      if (p.kind === 'picture' && !g.at) box.prepend(title);
      if (p.kind === 'picture' && g.at) box.setAttribute('aria-label', t.title);
      const dots = Object.assign(make('span', '', `${g.at + 1} of ${pages.length}`), { id: 'endingAt' });
      const back = button('endingBack', 'Back', () => go(g.at - 1));
      back.disabled = g.at === 0;
      const next = button('endingNext', 'Next', () => go(g.at + 1));
      const out = g.again ? [button('endingRide', 'Back to the Journal', closeEnding)] : [button('endingMenu', 'Main menu', () => { closeEnding(); toMainMenu(); }), button('endingRide', 'Ride on', closeEnding)];
      bar.replaceChildren(back, dots, ...(g.at < last ? [next] : [button('endingCopy', 'Copy as text', copy), ...out]));
      (g.at < last ? next : out.at(-1)).focus({ preventScroll: true });
    }
    box.addEventListener('keydown', (e) => {
      if (['F3', 'Tab'].includes(e.code)) return;
      e.stopPropagation();
      if (e.target.closest('textarea')) return;
      if (e.code === 'ArrowRight') go(g.at + 1);
      else if (e.code === 'ArrowLeft') go(g.at - 1);
      else if (e.code === 'Escape') g.again ? closeEnding() : go(last);
    });
    cv.onclick = () => go(g.at + 1);
    page();
  }

  function closeEnding() {
    const again = CL.game.ending?.again;
    CL.game.ending = null;
    if (again) return changeMode('journal');
    if (CL.campaign.world.location) CL.town.backToPlace();
    else changeMode('map');
  }

  function talkTo(dialogueId) {
    const conv = CL.story.talk(dialogueId);
    if (!conv) return;
    // P10-08: what they are, under their name: their tag in the streets, or the story person's own.
    const street = CL.town.peopleOf(CL.campaign.world.location).find((n) => n.dialogue === dialogueId);
    const tree = CL.content.table('dialogue')[dialogueId];
    const tag = street?.tag || (tree?.tag || tree?.cast ? CL.story.lookOf(tree).tag : null);
    CL.game.talk = { npc: { id: dialogueId, name: conv.speaker, tag, action: 'talk' }, conv, line: conv.text };
    changeMode('talk');
  }

  function openJournal() {
    if (!CL.campaign.character) return;
    const m = CL.game.mode;
    CL.game.journalReturn = ['map', 'company', 'hero', 'roster', 'talk'].includes(m) ? m : 'place';
    CL.game.journalLore = false; // P13-11: the Journal opens on its first page
    changeMode('journal');
  }

  // ---- The Realm screen (P8-02): who holds what, and the lords; read-only for now ----

  // It opens from the Journal (on the map and in every settlement): the phone's top row and the
  // settlement menu have no room for another button. Back returns to the Journal.
  function openRealm() {
    if (!CL.campaign.character) return;
    CL.game.realmTab = 'world'; // P17-28: the state of the world first
    changeMode('realm');
  }

  function closeRealm() {
    changeMode('journal');
  }

  /** P10-G5: a lord's portrait and their house's arms, drawn by the art kit. */
  function lordPics(c, pid) {
    const box = Object.assign(document.createElement('span'), { className: 'lordPics' });
    const img = Object.assign(document.createElement('img'), { className: 'portrait small', alt: '' });
    box.append(faceImg(img, CL.gfx.ui.lordLook(c, pid), FACE.lord[0], { ...FACE.lord[1], lazy: true })); // P14-10
    const h = CL.houses?.houseOf(c, pid);
    const arms = h && CL.gfx.ui.houseArms(c, h);
    if (arms) box.append(armsPic(arms, h));
    return box;
  }
  /** A house's shield as a small image. */
  function armsPic(arms, h, size = 26) {
    const img = Object.assign(document.createElement('img'), { className: 'arms', alt: '', src: CL.gfx.ui.url(`arms|${arms.house}|${arms.device}|${arms.trim}|${arms.color}`, size, size + 4, (x) => CL.gfx.ui.arms(x, size / 2, size / 2 + 1, size * 0.4, arms)) });
    img.dataset.house = h.id;
    img.title = CL.houses.name(h);
    return img;
  }

  function renderRealm() {
    const c = CL.campaign;
    const R = CL.realm;
    const V = CL.realmView;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const S = (id) => CL.content.get('settlements', id);
    const tab = V.PAGES.includes(CL.game.realmTab) ? CL.game.realmTab : 'world';
    const go = (page) => {
      CL.game.realmTab = page;
      renderRealm();
      $('#realmScreen').scrollTop = 0;
      CL.tips?.check('realm'); // P9-02: a page's first-time tip
    };
    const row = (cls, list, on) => {
      const tabs = el('div', `row realmTabs ${cls}`);
      for (const [id, label, page] of list) {
        const b = el('button', id === on ? 'on' : '', label);
        b.type = 'button';
        b.dataset.tab = id;
        b.setAttribute('aria-pressed', String(id === on));
        b.onclick = () => go(page);
        tabs.append(b);
      }
      CL.wide.tabMenu(tabs, 'Realm page'); // P17-23
      return tabs;
    };
    // P17-28: five tabs along the top; the pages behind *You* and *All details* have a row of their own.
    const on = V.tabOf(tab);
    CL.wide.keep($('#wideBar'), () => $('#wideBar').replaceChildren(row('realmTop', Object.entries(V.TABS).map(([id, [label, pages]]) => [id, label, pages[0]]), on)));
    $('#realmScreen').dataset.page = tab;
    if (V.TABS[on][1].length === 1) return CL.realmPage.draw($('#realmScreen'), tab, realmKit(c, go));
    const LABELS = {
      holdings: 'Holdings',
      lords: 'Lords',
      treaties: 'Treaties', // P9-02
      allegiance: 'Allegiance',
      fief: R.fiefsOf('player', c).length || !CL.claims?.mine(c).length ? 'Fief' : 'Claims', // P8-08: landless with claims
      rule: 'Your realm', // P9-03
    };
    const tabs = row('realmSub', V.TABS[on][1].map((id) => [id, LABELS[id], id]), tab);
    const cards = [];
    if (tab === 'fief') {
      $('#realmScreen').replaceChildren(tabs, ...fiefCards(c));
      return;
    }
    if (tab === 'rule') {
      $('#realmScreen').replaceChildren(tabs, ...ruleCards(c, () => renderRealm()), ...(CL.founding?.mine(c) ? armyCards(c, () => renderRealm(), { ruling: true }) : []));
      return;
    }
    if (tab === 'treaties') {
      // P9-02: each pair of realms, at peace, in tension or at war, their treaties and trust.
      const pairs = CL.diplomacy.pairLines(c).map((p) => {
        const card = el('div', 'contractCard realmCard diplomacyCard');
        card.dataset.pair = p.pair;
        card.append(el('h3', '', p.title), ...p.lines.map((l) => el('p', '', l)));
        return card;
      });
      $('#realmScreen').replaceChildren(tabs, ...pairs);
      return;
    }
    if (tab === 'allegiance') {
      // P8-04: what you are, its term or service, what is owed, and leaving, each with its preview.
      const s = CL.allegiance.summary(c);
      const me = el('div', 'contractCard realmCard');
      me.dataset.realm = 'you';
      me.append(el('h3', '', s.title), ...s.lines.map((l) => el('p', '', l)));
      const a = CL.allegiance.state(c);
      const redo = () => renderRealm();
      const leave = [];
      if (a.kind === 'mercenary') leave.push(allegianceCard(c, 'release', a.realm, 'Leave their service', 'Leave now', redo));
      if (a.kind === 'vassal') {
        leave.push(allegianceCard(c, 'release', a.realm, 'Ask for release', 'Ask for release', redo));
        leave.push(allegianceCard(c, 'defect', a.realm, 'Break your oath', 'Defect', redo));
      }
      // P12-21: the ways to rise without conquest, with where you stand on each.
      const ways = CL.allegiance.paths(c);
      const pathsCard = el('div', 'contractCard realmCard pathsCard');
      if (ways.length) {
        const ul = el('ul', 'realmList');
        for (const w of ways) {
          const li = el('li', '', w.text);
          li.dataset.path = w.path;
          ul.append(li);
        }
        pathsCard.append(el('h3', '', 'Paths to influence'), ul);
      }
      $('#realmScreen').replaceChildren(tabs, me, ...(ways.length ? [pathsCard] : []), ...leave, ...armyCards(c, redo), ...risingCards(c, redo));
      return;
    }
    const bye = CL.game.lordBye; // P13-10: a parting word, for this showing only
    CL.game.lordBye = null;
    for (const f of R.realms()) {
      const card = el('div', 'contractCard realmCard');
      card.dataset.realm = f.id;
      card.append(el('h3', '', `${f.name} · ${R.titled(R.rulerOf(f.id, c), c)}`));
      if (tab === 'holdings') {
        // P9-01: its treasury and trend, its laws, its offices.
        for (const line of CL.crowns?.cardLines(c, f.id) || []) card.append(el('p', 'realmCrown', line));
        const reb = CL.rebellion?.active(c, f.id);
        if (reb && reb.warned >= 1) card.append(el('p', 'realmCrown', CL.rebellion.line(c, reb))); // P9-04: what the court hears
        const army = CL.armies?.ofRealm(c, f.id);
        if (army) card.append(el('p', 'realmCrown', CL.armies.line(c, army))); // P9-05: its army in the field
        const list = el('ul', 'realmList');
        const ids = Object.keys(c.holdings).filter((sid) => c.holdings[sid].sovereign === f.id);
        const order = { town: 0, fort: 1, village: 2 };
        ids.sort((a, b) => order[c.holdings[a].kind] - order[c.holdings[b].kind] || S(a).name.localeCompare(S(b).name));
        for (const sid of ids) list.append(el('li', '', R.holdingLine(sid, c)));
        card.append(list);
      } else {
        // P8-07: each lord with what they hold, their kin, friends and rivals, their top need, where they
        // are, and what they think of you; Ask… opens the request card at the top.
        const list = el('ul', 'realmList lordList');
        for (const p of Object.values(c.people).filter((x) => x.realm === f.id)) {
          const li = el('li', 'lordRow');
          li.dataset.person = p.id;
          const [first, ...rest] = CL.nobles.lordLines(c, p.id);
          li.append(lordPics(c, p.id), el('b', '', first), ...rest.map((l) => el('span', 'lordLine', l)));
          if (bye?.pid === p.id && bye.text) li.append(el('span', 'lordLine lordSays lordBye', `“${bye.text}”`));
          if (!R.rules(p.id, c) && p.status !== 'dead') {
            const b = el('button', 'lordAskBtn', 'Ask…');
            b.type = 'button';
            b.onclick = () => {
              CL.game.realmLord = p.id;
              CL.game.lordAnswer = null;
              renderRealm();
              $('#realmScreen').scrollTop = 0;
            };
            li.append(b);
          }
          list.append(li);
        }
        card.append(list);
      }
      cards.push(card);
    }
    const free = R.kingdoms().filter((f) => f.freeCity);
    const note = free.length ? el('p', 'realmNote', `${free.map((f) => f.name).join(', ')}: ${free.length > 1 ? 'free cities' : 'a free city'}, with no lords and no fiefs.`) : null;
    const top = tab === 'lords' ? lordsTop(c) : [];
    $('#realmScreen').replaceChildren(tabs, ...top, ...cards, ...(note ? [note] : []));
  }

  /**
   * P9-06: your house at the top of the Lords tab: its line and name; your spouse, with their orders
   * (ride with me, run a holding, end the marriage, a ransom); petitions for restoration.
   */
  function houseCards(c, redo) {
    const H = CL.houses;
    const h = H?.mine(c);
    if (!h) return [];
    const R = CL.realm;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const say = (fn) => () => {
      const r = fn();
      const t = r?.text || r?.why || r?.line;
      if (t) CL.ui.message(t);
      if (r?.ok) CL.save.write();
      redo();
    };
    const buttons = [];
    const sp = H.spouseOf(c);
    const lines = [H.line(c, h)];
    if (sp) {
      lines.push(`You are married to ${R.titled(sp, c)}, since day ${CL.party.dayNumber(c.people[sp].married ?? c.day)}.`);
      if (c.people[sp].status === 'captive') buttons.push([`Ransom them (${H.RULES.ransom} crowns)`, say(() => H.ransomSpouse(c))]);
      else {
        buttons.push(['Ride with me', say(() => H.askSpouse(c, 'ride'))]);
        const fief = R.fiefsOf('player', c)[0];
        if (fief) buttons.push([`Run ${CL.content.get('settlements', fief).name}`, say(() => H.askSpouse(c, 'run', fief))]);
      }
      buttons.push(['End the marriage', say(() => H.end(c, 'player'))]);
    } else lines.push('Unmarried. Ask a lord of another house on the People page: Ask…, then Propose marriage.');
    for (const sid of H.restorable(c, 'player').slice(0, 2)) buttons.push([`Petition for ${CL.content.get('settlements', sid).name}`, say(() => H.petition(c, 'player', sid))]);
    const card = contractCard(H.name(h), lines, buttons);
    card.classList.add('houseCard');
    const myArms = CL.gfx.ui.houseArms(c, h);
    if (myArms) card.querySelector('h3').prepend(armsPic(myArms, h, 30)); // P10-G5: your house's arms
    card.dataset.house = h.id;
    // Its name: yours to choose.
    const row = el('div', 'row');
    const input = Object.assign(el('input', ''), { value: h.name, maxLength: 24 });
    input.setAttribute('aria-label', 'Your house’s name');
    const save = el('button', '', 'Rename');
    save.type = 'button';
    save.onclick = say(() => (H.rename(c, input.value) ? { ok: true, text: `Your house is ${H.name(h)} now.` } : { why: 'Give it a name' }));
    row.append(input, save);
    card.append(row);
    return [card];
  }

  /**
   * P8-07: the top of the Lords tab: the open petition (Accept or Decline), and the lord you chose to
   * ask (four requests, each with why not; the answer with its reasons, and Pay for a price).
   */
  const lordsTop = (c) => [...petitionCards(c), ...houseCards(c, renderRealm), ...askCards(c)];

  function petitionCards(c) {
    const N = CL.nobles;
    const R = CL.realm;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const out = [];
    const redo = () => renderRealm();
    const btn = (label, fn) => {
      const b = Object.assign(el('button', '', label), { type: 'button' });
      b.onclick = fn;
      return b;
    };
    const x = N.petition(c);
    if (x) {
      const card = el('div', 'contractCard petitionCard');
      card.dataset.petition = x.kind;
      card.append(el('h3', '', `A petition from ${R.titled(x.lord, c)}`), el('p', '', `${N.petitionText(c, x)}.`.replace(/^./, (m) => m.toUpperCase())));
      card.append(el('p', '', x.accepted ? `You have promised it: by day ${CL.party.dayNumber(x.until)}.` : `Answer by day ${CL.party.dayNumber(x.until)}.`));
      if (CL.game.petitionNote) card.append(el('p', 'petitionNote', CL.game.petitionNote));
      if (!x.accepted) {
        const row = el('div', 'row');
        const go = (choice) => () => {
          const r = N.answerPetition(c, choice);
          CL.game.petitionNote = r.ok ? null : r.text;
          if (r.ok) CL.ui.message(r.text);
          CL.save.write();
          redo();
        };
        const accept = btn('Accept', go('accept'));
        accept.id = 'petitionAccept';
        const decline = btn('Decline', go('decline'));
        decline.id = 'petitionDecline';
        row.append(accept, decline);
        card.append(row);
      }
      out.push(card);
    }
    return out;
  }

  /** The lord you chose to ask: what you may ask, how they would answer, and their answer. */
  function askCards(c) {
    const N = CL.nobles;
    const R = CL.realm;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const out = [];
    const redo = () => renderRealm();
    const btn = (label, fn, disabled = false, title = '') => {
      const b = el('button', '', label);
      Object.assign(b, { type: 'button', disabled, title });
      b.onclick = fn;
      return b;
    };
    const pid = CL.game.realmLord;
    if (!pid || !c.people[pid] || R.rules(pid, c)) return out;
    const card = el('div', 'contractCard lordAskCard');
    card.dataset.person = pid;
    const face = faceImg(Object.assign(document.createElement('img'), { className: 'portrait lordAskPortrait', alt: '' }), CL.gfx.ui.lordLook(c, pid), 72, { headwear: 'bare', context: 'dialogue' }); // P14-10: whom you ask
    card.append(face, el('h3', '', `Ask ${R.titled(pid, c)}`), ...N.lordLines(c, pid).slice(1).map((l) => el('p', '', l)));
    const hello = N.greeting(c, pid); // P13-10: in their own manner
    if (hello) card.append(el('p', 'lordSays', `“${hello}”`));
    const wish = N.wants(c, pid); // P12-21: the favour that would win them
    if (wish) card.append(el('p', 'lordWants', wish));
    const can = N.askable(c, pid);
    const ahead = N.outlook(c, pid); // P12-21: each answer before you ask, with its weightiest reasons
    const labels = { siege: 'Join my siege', relief: 'Relieve my fort', ride: 'Ride with me', back: 'Back my claim' };
    const row = el('div', 'row');
    for (const kind of ['siege', 'relief', 'ride', 'back']) {
      const b = btn(
        labels[kind],
        () => {
          CL.game.lordAnswer = { pid, ...N.ask(c, pid, kind) };
          CL.save.write();
          redo();
          ($('#realmScreen .lordAnswer') || $('#realmScreen .lordAskCard .lordWhyNot'))?.scrollIntoView({ block: 'nearest' }); // the answer, in sight on a phone
        },
        !can[kind].ok,
        can[kind].why,
      );
      b.dataset.ask = kind;
      row.append(b);
    }
    card.append(row);
    const outlookList = (kinds) => {
      const ul = el('ul', 'lordOutlook');
      for (const kind of kinds.filter((k) => ahead[k])) {
        const li = el('li', '', '');
        li.dataset.outlook = kind;
        li.dataset.answer = ahead[kind].answer;
        li.append(el('b', '', `${{ ...labels, marriage: 'Marriage' }[kind]}: `), document.createTextNode(ahead[kind].line));
        ul.append(li);
      }
      return ul.children.length ? [ul] : [];
    };
    card.append(...outlookList(['siege', 'relief', 'ride', 'back']));
    // P9-06: a marriage, proposed by you (with a dowry, if you will); answered by the same model.
    if (CL.houses) {
      const may = CL.houses.canMarry(c, 'player', pid);
      const wed = el('div', 'row lordMarry');
      for (const dowry of [0, 200]) {
        const b = btn(
          dowry ? `Propose, with ${CL.count(dowry, 'crown')}` : 'Propose marriage',
          () => {
            CL.game.lordAnswer = { pid, offered: dowry, ...CL.houses.propose(c, 'player', pid, { dowry }) };
            CL.save.write();
            redo();
            $('#realmScreen .lordAnswer')?.scrollIntoView({ block: 'nearest' });
          },
          !may.ok,
          may.why,
        );
        b.dataset.ask = dowry ? 'marryDowry' : 'marry';
        wed.append(b);
      }
      card.append(wed, ...outlookList(['marriage']));
    }
    const why = Object.values(can).find((k) => !k.ok && k.why)?.why;
    if (why && !Object.values(can).some((k) => k.ok)) card.append(el('p', 'lordWhyNot', `${why}.`));
    // A price named earlier and not yet paid stays open until the lord's answer runs out.
    const open = N.state(c).asks[pid];
    const r = CL.game.lordAnswer?.pid === pid ? CL.game.lordAnswer : open?.price && !open.paid && c.day < open.until ? { pid, answer: 'negotiate', price: open.price, words: `${R.titled(pid, c)} will, for ${CL.count(open.price, 'crown')} (until day ${CL.party.dayNumber(open.until)}).`, line: '', said: N.voice(c, pid, 'price') } : null;
    if (r && r.pid === pid && r.answer) {
      const ans = el('div', 'lordAnswer');
      ans.dataset.answer = r.answer;
      ans.append(el('b', '', r.words), ...(r.said ? [el('p', 'lordSays', `“${r.said}”`)] : []), ...(r.line ? [el('p', '', r.line)] : []));
      const a = N.state(c).asks[pid];
      if (r.answer === 'negotiate' && r.price && a && !a.paid) {
        const pay = btn(`Pay ${CL.count(r.price, 'crown')}`, () => {
          const done = N.pay(c, pid);
          if (done?.ok) CL.ui.message(done.text);
          else if (done) CL.ui.message(done.why);
          CL.game.lordAnswer = null;
          CL.save.write();
          redo();
        });
        pay.id = 'lordPay';
        ans.append(pay);
      } else if (r.answer === 'negotiate' && r.favour) ans.append(el('p', '', 'Their petition is open above.'));
      else if (r.answer === 'negotiate' && r.dowry && CL.houses) {
        // P9-06: the dowry that would do it, offered in one tap.
        const n = r.dowry + (r.offered || 0);
        const again = btn(`Propose, with ${CL.count(n, 'crown')}`, () => {
          CL.game.lordAnswer = { pid, offered: n, ...CL.houses.propose(c, 'player', pid, { dowry: n }) };
          CL.save.write();
          redo();
        });
        again.dataset.ask = 'marryAgain';
        ans.append(again);
      }
      card.append(ans);
    } else if (r && r.pid === pid && r.why) card.append(el('p', 'lordWhyNot', `${r.why}.`));
    const close = btn('Close', () => {
      CL.game.realmLord = null;
      CL.game.lordAnswer = null;
      CL.game.lordBye = { pid, text: N.farewell(c, pid) }; // P13-10: said once, in their own row
      redo();
      $('#realmScreen .lordBye')?.closest('.lordRow')?.scrollIntoView({ block: 'nearest' });
    });
    close.id = 'lordAskClose';
    card.append(close);
    out.push(card);
    return out;
  }

  /** P17-28: what the pages of the Realms screen (js/realm-page.js) borrow from here. */
  function realmKit(c, go) {
    const toMap = () => {
      if (c.world.location) CL.world.leaveSettlement();
      else changeMode('map');
      return CL.game.mode === 'map';
    };
    return {
      c,
      go,
      redo: renderRealm,
      armsPic,
      face: (pid, size = FACE.lord[0]) => {
        const img = Object.assign(document.createElement('img'), { className: 'portrait', alt: '' });
        return faceImg(img, pid === 'player' ? heroPortraitLook(c) : CL.gfx.ui.lordLook(c, pid), size, { ...FACE.lord[1], lazy: true });
      },
      petition: petitionCards,
      house: () => houseCards(c, renderRealm),
      ask: askCards,
      /** The road map, looking at a spot of it. */
      show: (spot) => {
        if (toMap()) CL.mapView.lookAt(spot);
      },
      grant: () => {
        if (toMap()) openGrant();
      },
    };
  }

  function closeJournal() {
    if (CL.game.journalLore) {
      // P13-11: back from the Lore page to the Journal first.
      CL.game.journalLore = false;
      renderJournal();
      $('#journalScreen').scrollTop = 0;
      return;
    }
    if (CL.game.menuBattle) CL.menuNav.back();
    else if (CL.game.journalReturn !== 'place' && CL.game.journalReturn) changeMode(CL.game.journalReturn);
    else CL.town.backToPlace();
  }

  /** P13-11: the Journal's Lore page: each land you have been to, its history, customs and saying; the rest by name. */
  function lorePage() {
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    const { known, unseen } = CL.journal.lore(CL.campaign);
    const cards = known.map((l) => {
      const card = el('div', 'newsCard loreCard');
      card.dataset.lore = l.id;
      const ul = el('ul');
      for (const t of l.customs) ul.append(el('li', '', t));
      card.append(el('h3', '', l.name), el('p', '', l.history), el('h4', '', 'Customs'), ul, el('p', 'loreSaying', `They say: “${l.saying}”`));
      return card;
    });
    const rest = unseen.length ? [el('p', 'loreUnseen', `Not yet visited: ${unseen.join(', ')}.`)] : [];
    $('#journalScreen').replaceChildren(el('p', 'loreIntro', known.length ? 'What you have learned of the lands you have been to.' : 'Travel to a land to learn its ways.'), ...cards, ...rest);
  }

  function renderJournal() {
    $('#overlayTitle').textContent = CL.game.journalLore ? 'LORE' : 'JOURNAL';
    if (CL.game.journalLore) return lorePage();
    const rows = CL.story.journal();
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    // Regional news (GDD §12): the latest bulletins, newest first.
    const news = CL.news.recent();
    const newsCard = el('div', 'newsCard');
    newsCard.append(el('h3', '', 'Regional news'));
    if (news.length) {
      const ul = el('ul');
      for (const n of news) {
        const li = el('li');
        li.append(el('span', 'day', `Day ${CL.party.dayNumber(n.day)}`), document.createTextNode(n.text));
        ul.append(li);
      }
      newsCard.append(ul);
    } else newsCard.append(el('p', '', 'No news yet. Word travels every couple of days.'));
    // The company chronicle (V2-10): the company's own history, newest first, beside the news.
    const chronCard = el('div', 'newsCard chronicleCard');
    chronCard.append(el('h3', '', 'Company chronicle'));
    const cl = el('ul');
    for (const e of CL.chronicle.recent(CL.campaign, 15)) {
      const li = el('li');
      li.append(el('span', 'day', `Day ${CL.party.dayNumber(e.day)}`), document.createTextNode(CL.chronicle.text(e)));
      cl.append(li);
    }
    chronCard.append(cl);
    // World events the company knows of first-hand (P7-08): where, what, and how long they have.
    const known = CL.happenings.journal();
    const eventsCard = el('div', 'newsCard happeningsCard');
    if (known.length) {
      eventsCard.append(el('h3', '', 'Happenings'));
      const ul = el('ul');
      for (const k of known) {
        const li = el('li');
        li.append(el('b', '', `${k.title} (${k.left}). `), document.createTextNode(`${k.text} `), el('i', '', k.ignored));
        ul.append(li);
      }
      eventsCard.append(ul);
    }
    const extra = known.length ? [eventsCard] : [];
    // P12-19: your contract and the work posted on boards you have read.
    const work = CL.contracts.journal(CL.campaign);
    if (work.length) {
      const card = el('div', 'newsCard contractsJournal');
      const ul = el('ul');
      for (const line of work) ul.append(el('li', '', line));
      card.append(el('h3', '', 'Contracts'), ul);
      extra.unshift(card);
    }
    const masters = CL.training.journal(CL.campaign);
    if (masters.length) {
      const card = el('div', 'newsCard');
      const ul = el('ul');
      for (const line of masters) ul.append(el('li', '', line));
      card.append(el('h3', '', 'Masters at arms'), ul);
      extra.push(card);
    }
    // P12-22: where you stand, first: the company, money, food, deadlines, requests (js/journal.js).
    const glance = el('div', 'newsCard glanceCard');
    // P14-07: whose journal: the hero's portrait beside where they stand.
    const heroPic = heroPortraitCanvas(CL.campaign, 84);
    heroPic.id = 'journalHeroPortrait';
    heroPic.className = 'portrait journalHero';
    glance.append(heroPic, el('h3', '', 'Where you stand'));
    const gl = el('ul');
    for (const g of CL.journal.glance(CL.campaign)) {
      const li = el('li', g.warn ? 'warn' : '', g.text);
      li.dataset.glance = g.key;
      gl.append(li);
    }
    glance.append(gl);
    // P17-02: the opening's first steps, ticked as they are done.
    const first = CL.story.firstSteps(CL.campaign);
    if (CL.story.openingOn(CL.campaign)) {
      const card = el('div', 'newsCard');
      card.id = 'journalSteps';
      const list = el('ol', 'firstStepsList');
      if (first) list.append(...stepRows(first, null));
      card.append(el('h3', '', first ? first.title : 'The opening'), ...(first ? [list] : []), openingButton('journalStepsBtn', first ? 'Leave the guide or skip the opening' : 'Skip the opening')); // P17-04
      extra.push(card);
    }
    // P17-09: the first day in town, kept here until it is over.
    for (const [id, day] of [['journalDay', CL.firstDay.steps(CL.campaign)], ['journalWeek', CL.firstWeek.steps(CL.campaign)]]) {
      if (!day) continue; // P17-10: and the first week
      const card = el('div', 'newsCard');
      card.id = id;
      card.append(el('h3', '', `${day.title} · ${day.n} of ${day.of} done`), dayRows(day, null));
      extra.push(card);
    }
    // P17-10: what you could become, and the road you marked.
    const way = CL.firstWeek.road(CL.campaign);
    const wayCard = el('div', 'newsCard');
    wayCard.id = 'journalRoads';
    const wayRow = el('div', 'row');
    wayRow.append(...[['journalBecomeBtn', 'What you could become', openBecome], ...(CL.story.openingOn(CL.campaign) ? [] : [['journalBasicsBtn', 'First steps', openBasics]]), ...(CL.story.openingOn(CL.campaign) || CL.world.map().sandbox ? [] : [['journalRoadsBtn', way ? 'Change your road' : 'Choose your road', openRoads]])].map(([id, text, onclick]) => Object.assign(el('button', '', text), { type: 'button', id, onclick })));
    wayCard.append(el('h3', '', 'Your road'), el('p', '', way ? `${way.title}: ${way.spot.name}, marked on the map.` : `A captain can become a ${CL.campaign.character?.gender === 'woman' ? 'queen' : 'king'}.`), wayRow);
    extra.unshift(wayCard);
    // P12-22: the campaign's milestones, kept for the whole campaign (js/chronicle.js).
    const marks = CL.chronicle.milestoneList(CL.campaign);
    if (marks.length) {
      const d = el('details', 'milestones');
      d.append(el('summary', '', `Milestones (${marks.length})`));
      const ul = el('ul');
      for (const e of marks) {
        const li = el('li');
        li.append(el('span', 'day', `Day ${CL.party.dayNumber(e.day)}`), document.createTextNode(CL.chronicle.text(e)));
        ul.append(li);
      }
      d.append(ul);
      chronCard.append(d);
    }
    // The Realm screen (P8-02): who holds what, and the lords.
    const realmRow = el('div', 'row journalRealm');
    const realmBtn = el('button', '', 'The Realms: who holds what');
    realmBtn.type = 'button';
    realmBtn.id = 'journalRealmBtn';
    realmBtn.onclick = openRealm;
    if (!CL.game.menuBattle) realmRow.append(realmBtn);
    const end = CL.ending.of(CL.campaign); // P17-29
    if (end && !CL.game.menuBattle) realmRow.append(el('button', '', `Read the end again: ${end.tale.title}`));
    if (end && !CL.game.menuBattle) Object.assign(realmRow.lastChild, { type: 'button', id: 'journalEndingBtn', onclick: readEnding });
    // P13-11: the Lore page, where the world has any.
    const lore = CL.journal.lore(CL.campaign);
    if (lore.known.length + lore.unseen.length) {
      const loreBtn = el('button', '', `Lore: the lands you have seen (${lore.known.length} of ${lore.known.length + lore.unseen.length})`);
      loreBtn.type = 'button';
      loreBtn.id = 'journalLoreBtn';
      loreBtn.onclick = () => {
        CL.game.journalLore = true;
        renderJournal();
        $('#journalScreen').scrollTop = 0;
      };
      realmRow.append(loreBtn);
    }
    if (!rows.length) {
      $('#journalScreen').replaceChildren(glance, realmRow, el('p', '', CL.world.map().sandbox ? 'No story in this world: take contracts, serve a realm or found your own.' : 'No quests yet. People in Stonebridge may have work for a stranger — try the Elder.'), ...extra, chronCard, newsCard);
      return;
    }
    const label = { active: 'In progress', done: 'Complete', failed: 'Failed' };
    $('#journalScreen').replaceChildren(
      glance,
      realmRow,
      ...rows.map((r) => {
        const card = el('div', `questCard ${r.status}`);
        card.append(el('h3', '', `${r.title}${r.side ? ' (errand)' : ''} — ${label[r.status]}`));
        if (r.summary) card.append(el('p', '', r.summary));
        if (r.objective) card.append(el('p', 'objective', `▸ ${r.objective}`));
        if (r.mark) card.append(el('p', 'objective questMark', r.mark)); // P13-01: the map's mark, in the same words
        if (r.notes.length) {
          const ul = el('ul');
          for (const n of r.notes) ul.append(el('li', '', n));
          card.append(ul);
        }
        return card;
      }),
      ...extra,
      chronCard,
      newsCard,
    );
  }

  // ---- Settings panel (GDD screen 12) ----

  let settingsPaused = false;

  function openSettings() {
    const s = CL.settings.all();
    $('#setMusic').value = String(s.music);
    $('#setSfx').value = String(s.sfx);
    $('#setTextSize').value = s.textSize;
    $('#setBattleSize').value = String(s.battleSize);
    $('#setBattlefield').value = s.battlefield;
    $('#setSharpness').value = s.sharpness;
    $('#setArtFigures').value = s.artFigures; // P14-01
    $('#setArtSetting').value = s.artSetting;
    $('#setPrepSkip').value = s.prepSkip ? 'skip' : 'prepare';
    $('#setHealthBars').checked = s.healthBars;
    $('#setReduced').checked = s.reducedEffects;
    $('#setParry').checked = s.timedParry; // P17-08
    $('#setAimMouse').checked = s.aimMouse; // P11-07
    $('#setAimAssist').checked = s.aimAssist; // P11-09
    $('#setGlint').checked = s.glint;
    $('#setSwitch').value = s.switchControl;
    $('#setAimTouch').checked = s.aimTouch;
    $('#setTips').value = s.tips;
    $('#setKeyStrip').checked = s.keyStrip; // P17-15
    $('#setMapSpeed').value = s.mapSpeed;
    $('#setBlockPress').checked = s.blockPress; // P17-24
    $('#setDrawPress').checked = s.drawPress;
    $('#setBattleSpeed').value = s.battleSpeed;
    $('#setColours').value = s.colours;
    renderKeys();
    $('#packResult').textContent = '';
    $('#mainMenuRow').classList.toggle('hidden', !canLeave()); // P16-08
    renderPacks();
    refreshFullscreen();
    showVolumes();
    // A battle waits while you change settings.
    settingsPaused = CL.game.mode === 'battle' && !CL.game.paused;
    if (settingsPaused) setPaused(true, 'settings');
    $('#settingsPanel').classList.remove('hidden');
  }

  // ---- P17-24: the player's own keys ----

  let asking = null; // { id, slot, button }: waiting for the key to give an action

  function renderKeys(said = '') {
    stopAsking();
    const el = (tag, props, ...kids) => {
      const e = Object.assign(document.createElement(tag), props);
      e.append(...kids);
      return e;
    };
    const K = CL.keys;
    const rows = [];
    let group = null;
    for (const [id, a] of Object.entries(K.ACTIONS)) {
      if (a.group !== group) rows.push(el('h4', { className: 'keysGroup', textContent: a.group }));
      group = a.group;
      const pair = K.keysOf(id);
      const buttons = [0, 1].map((slot) => {
        const b = el('button', { type: 'button', textContent: K.longLabel(pair[slot]) || '–', onclick: () => ask(id, slot, b) });
        b.setAttribute('aria-label', `${a.name}: ${pair[slot] ? K.longLabel(pair[slot]) : 'no key'}${slot ? ', second key' : ''}`);
        b.dataset.slot = `${id}.${slot}`;
        return b;
      });
      const none = !pair.some(Boolean);
      rows.push(el('div', { className: `keyRow${none ? ' none' : ''}` }, el('span', { textContent: none ? `${a.name} (no key)` : a.name }), ...buttons));
    }
    $('#keysList').replaceChildren(...rows);
    $('#keysSaid').textContent = said;
  }

  /** Wait for a key for this place; the same button again leaves it empty. */
  function ask(id, slot, button) {
    if (asking?.button === button) return give(null);
    stopAsking();
    asking = { id, slot, button, was: button.textContent };
    button.textContent = 'Press a key';
    button.classList.add('asking');
    $('#keysSaid').textContent = CL.tips.say('Press the key you want. Esc keeps the old one; tap the button again to leave it empty.');
    root.addEventListener('keydown', onAsked, true);
  }

  function stopAsking() {
    root.removeEventListener('keydown', onAsked, true);
    if (!asking) return;
    asking.button.textContent = asking.was;
    asking.button.classList.remove('asking');
    asking = null;
  }

  function onAsked(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    CL.keys.learn(e);
    if (e.code === 'Escape') return renderKeys();
    give(e.code);
  }

  /** Give the key; say which action lost it, and where. */
  function give(code) {
    const K = CL.keys;
    const { id, slot } = asking;
    const lost = K.assign(id, slot, code);
    if (!lost) {
      $('#keysSaid').textContent = 'That key cannot be used here. Press another, or Esc.';
      return;
    }
    const name = (x) => `“${K.ACTIONS[x].name}”`;
    renderKeys(!code ? `${name(id)}: left empty.` : `${name(id)} is ${K.longLabel(code)} now.${lost.map((x) => ` It was the key for ${name(x)}, which has ${K.of(x) === K.NONE ? 'none now' : `${K.of(x)} still`}.`).join('')}`);
    $(`#keysList [data-slot="${id}.${slot}"]`)?.focus();
  }

  function closeSettings() {
    stopAsking();
    $('#settingsPanel').classList.add('hidden');
    if (settingsPaused) setPaused(false, 'settings');
    settingsPaused = false;
    if (CL.game.mode === 'settlement') refreshRoster();
    if (CL.game.mode === 'company' || CL.game.mode === 'hero') renderOverview(CL.game.mode);
  }

  function showVolumes() {
    $('#setMusicOut').textContent = `${$('#setMusic').value}%`;
    $('#setSfxOut').textContent = `${$('#setSfx').value}%`;
  }

  /** The full-screen row: a switch where the browser allows it, otherwise how to get there. */
  function refreshFullscreen() {
    const F = CL.fullscreen;
    const canSwitch = F.supported() && !F.installed();
    $('#setFullscreenRow').classList.toggle('hidden', !canSwitch);
    $('#setFullscreen').checked = Boolean(CL.settings.get('fullscreen'));
    $('#setFullscreenNote').textContent = F.installed()
      ? 'Running from your home screen, so there are no browser bars.'
      : canSwitch
        ? 'If you leave full screen, the next tap brings it back. For no bars at all, add Crownless to your home screen (browser menu → Add to Home screen).'
        : 'This browser can’t hide its bars for a web page. To play full screen, add Crownless to your home screen: Share → Add to Home Screen on iPhone, or the ⋮ menu → Add to Home screen on Android.';
  }

  function bindSettings() {
    $('#setFullscreen').onchange = () => {
      const on = $('#setFullscreen').checked;
      CL.settings.set('fullscreen', on);
      CL.fullscreen.setWanted(on);
    };
    // P17-15: the Logs and Debug buttons are on the top bar only with ?dev; players find them here.
    $('#reportLogsBtn').onclick = () => {
      closeSettings();
      if (!isDebugOpen()) toggleDebug();
    };
    $('#reportDebugBtn').onclick = () => {
      closeSettings();
      $('#cheatBtn').click();
    };
    $('#settingsBtn').onclick = openSettings;
    $('#titleSettingsBtn').onclick = openSettings;
    $('#mainMenuBtn').onclick = toMainMenu;
    $('#closeSettings').onclick = closeSettings;
    $('#doneSettings').onclick = closeSettings;
    $('#setMusic').oninput = () => {
      CL.settings.set('music', Number($('#setMusic').value));
      showVolumes();
    };
    $('#setSfx').oninput = () => {
      CL.settings.set('sfx', Number($('#setSfx').value));
      showVolumes();
    };
    $('#setSfx').onchange = () => CL.audio?.play('coin'); // a sample at the new level
    $('#setTextSize').onchange = () => CL.settings.set('textSize', $('#setTextSize').value);
    $('#setBattleSize').onchange = () => CL.settings.set('battleSize', Number($('#setBattleSize').value));
    $('#setBattlefield').onchange = () => CL.settings.set('battlefield', $('#setBattlefield').value);
    $('#setSharpness').onchange = () => CL.settings.set('sharpness', $('#setSharpness').value); // P10-G1
    $('#setArtFigures').onchange = () => CL.settings.set('artFigures', $('#setArtFigures').value); // P14-01 (D-P14b)
    $('#setArtSetting').onchange = () => CL.settings.set('artSetting', $('#setArtSetting').value);
    $('#setPrepSkip').onchange = () => CL.settings.set('prepSkip', $('#setPrepSkip').value === 'skip');
    $('#setHealthBars').onchange = () => CL.settings.set('healthBars', $('#setHealthBars').checked);
    $('#setReduced').onchange = () => CL.settings.set('reducedEffects', $('#setReduced').checked);
    $('#setParry').onchange = () => CL.settings.set('timedParry', $('#setParry').checked);
    $('#setAimMouse').onchange = () => CL.settings.set('aimMouse', $('#setAimMouse').checked);
    $('#setAimAssist').onchange = () => CL.settings.set('aimAssist', $('#setAimAssist').checked); // P11-09
    $('#setGlint').onchange = () => CL.settings.set('glint', $('#setGlint').checked);
    $('#setSwitch').onchange = () => {
      CL.settings.set('switchControl', $('#setSwitch').value);
      if (CL.game.mode === 'battle') gearButtons();
    };
    $('#setBlockPress').onchange = () => {
      CL.settings.set('blockPress', $('#setBlockPress').checked); // P17-24
      CL.input.releaseHeld();
    };
    $('#setDrawPress').onchange = () => {
      CL.settings.set('drawPress', $('#setDrawPress').checked);
      CL.input.releaseHeld();
    };
    $('#setBattleSpeed').onchange = () => CL.settings.set('battleSpeed', $('#setBattleSpeed').value);
    $('#setColours').onchange = () => CL.settings.set('colours', $('#setColours').value);
    $('#keysReset').onclick = () => {
      CL.keys.reset();
      renderKeys('The keys are as they were to begin with.');
    };
    $('#setAimTouch').onchange = () => CL.settings.set('aimTouch', $('#setAimTouch').checked);
    // P9-07: content packs (js/packs.js), kept in this browser.
    $('#packImportBtn').onclick = () => $('#packFile').click();
    $('#packFile').onchange = async () => {
      const f = $('#packFile').files?.[0];
      $('#packFile').value = '';
      if (!f) return;
      if (f.size > CL.packs.LIMIT) return packResult([`${f.name}: ${Math.ceil(f.size / 1024)} KB is over the 2 MB a pack may be`]);
      const r = await CL.packs.importText(await f.text(), f.name);
      packResult(r.ok ? [] : r.errors, r.ok ? `${f.name} is kept in this browser. Turn it on below; it takes effect on a new game or a reload.` : '');
      renderPacks();
    };
  }

  /** What an import said: the first problems, each naming the file, the entry and what is wrong. */
  function packResult(errors, ok = '') {
    const box = $('#packResult');
    box.textContent = '';
    if (ok) box.textContent = ok;
    else {
      box.append(el('b', { textContent: 'Not imported:' }), el('ul', {}, ...errors.slice(0, 8).map((e) => el('li', { textContent: e }))));
      if (errors.length > 8) box.append(`and ${errors.length - 8} more.`);
    }
  }

  /** The packs kept in this browser, each with on and off, and Remove. */
  async function renderPacks() {
    const box = $('#packList');
    let rows = [];
    try {
      rows = await CL.packs.list();
    } catch (e) {
      box.textContent = `Packs can't be kept in this browser (${String(e.message || e)}).`;
      return;
    }
    const playing = CL.packs.applied().map((p) => p.id);
    box.textContent = rows.length ? '' : 'No packs yet. A pack is a .json file in the world format.';
    for (const r of rows) {
      const on = el('input', { type: 'checkbox', checked: r.on });
      on.setAttribute('aria-label', `${r.title} on`);
      on.onchange = () => {
        CL.packs.setOn(r.id, on.checked);
        renderPacks();
      };
      const now = playing.includes(r.id) ? 'in this game' : r.on ? 'on from the next new game or reload' : 'off';
      const remove = el('button', { textContent: 'Remove' });
      remove.onclick = async () => {
        await CL.packs.remove(r.id);
        renderPacks();
      };
      const row = el('div', { className: 'packRow' }, el('label', { className: 'setCheck' }, on), el('span', { className: 'packName' }, el('b', { textContent: r.title }), ' ', el('small', { textContent: `${r.version} · ${r.author} · ${now}` })), remove);
      row.dataset.pack = r.id;
      box.append(row);
    }
  }

  // ---- First-time tips and How to play (Gate E tutorial; data/help.js) ----

  /** Is this control on the screen at all (it may need a scroll)? */
  const onScreen = (sel) => shown($(sel));
  const shown = (e) => Boolean(e) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;

  /** The top of the page at a point, the tip card aside. */
  function topAt(x, y) {
    const card = $('#tipCard');
    const was = card.style.pointerEvents;
    card.style.pointerEvents = 'none';
    const e = document.elementFromPoint(x, y);
    card.style.pointerEvents = was;
    return e;
  }

  /** P17-02: a rectangle of the 960×540 canvas, on the page. */
  function fromCanvas(x, y, w, h) {
    const c = $('#game').getBoundingClientRect();
    const [kx, ky] = [c.width / CL.view.w, c.height / CL.view.h];
    return { x: c.x + x * kx, y: c.y + y * ky, w: w * kx, h: h * ky };
  }
  const boxOf = (e) => {
    const b = e.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  };
  const mid = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
  /** Two rectangles closer than `by` px. */
  const near = (a, b, by = 0) => a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by;
  /** Can its middle be pressed: on the screen, on, and nothing over it (a tip card moves away)? */
  function pressable(e) {
    if (!shown(e) || e.disabled) return false;
    const m = mid(boxOf(e));
    const t = topAt(m.x, m.y);
    return Boolean(t) && (t === e || e.contains(t));
  }

  /** P17-23: someone in the streets, as drawn there (a wide phone's street is larger, and follows the hero). */
  const inStreet = (who) => {
    const v = CL.town.view();
    return fromCanvas((who.x - 18) * v.k, (who.y - 50 - v.y) * v.k, 36 * v.k, 60 * v.k);
  };

  /** P17-02: what a story guide's point is on this screen: { el }, or { rect } on the canvas, or null when it is not here. */
  function pointed(point) {
    if (!point) return null;
    const g = CL.game;
    if (point[0] !== '#' && CL.story.spotOf(point, CL.campaign)) {
      if (g.mode !== 'map') return null;
      const s = CL.story.spotOf(point, CL.campaign);
      const [x, y] = CL.mapView.toScreen(s.x, s.y);
      return { rect: fromCanvas(x - 19, y - 21, 38, 38) };
    }
    const n = g.mode === 'town' ? CL.town.pointAt(point)?.npc : null;
    if (n) return { rect: inStreet(n) };
    if (point[0] === '@' && g.mode === 'town') return null;
    const el = guideWay(point);
    return el ? { el, rect: boxOf(el) } : null;
  }

  /** P17-02: may the guide speak of this point: is it on the screen, and can it be pressed now? */
  function canPoint(point) {
    if (!point) return true;
    const p = pointed(point);
    if (!p) return false;
    if (p.el) {
      if (!pressable(p.el)) p.el.scrollIntoView({ block: 'nearest' });
      return pressable(p.el);
    }
    const m = mid(p.rect);
    return topAt(m.x, m.y)?.id === 'game';
  }

  // P17-02: where the tip card goes. Never over its target, the goal, the company, a living fighter or a
  // control; then over as few words as can be; then near its target. In battle it is one line, along the
  // top while the top is free. If no card fits, it becomes the line too; if not even that, it waits unseen.
  const TIP = { gap: 10, edge: 8, grid: 12 };
  const CONTROLS = 'button, input, select, summary, textarea, #joystick';
  const WORDS = 'h1, h2, h3, h4, p, li, label, small, #summaryText, #version, #message';
  let tip = null; // the tip shown: { t, line, at, side }

  /** P17-09: the control a card is about: by its selector, or the element itself. */
  const controlOf = (t) => (typeof t.control === 'string' ? $(t.control) : t.control) || null;

  /** The living fighters as drawn: about 28 px wide, head to feet. */
  function fighters(g) {
    const z = CL.camera.drawnZoom(g);
    return [g.hero, ...g.allies, ...g.enemies].filter((u) => u?.alive).map((u) => {
      const s = CL.camera.toScreen(g, u.x, u.y);
      return fromCanvas(s.x - 14 * z, s.y - 44 * z, 28 * z, 50 * z);
    });
  }

  /** What the card must keep clear of, and what it had better not cover: { hard, soft, target }. */
  function tipObstacles(give = null) {
    const g = CL.game;
    const inCard = (e) => e.closest('#tipCard');
    const stage = boxOf($('#stage'));
    const visible = (e) => !inCard(e) && shown(e) && near(boxOf(e), stage);
    const hard = [];
    for (const e of $('#stage').querySelectorAll(CONTROLS)) {
      if (!visible(e)) continue;
      const m = mid(boxOf(e));
      const top = topAt(m.x, m.y);
      if (top && (top === e || e.contains(top) || top.contains(e))) hard.push(boxOf(e));
    }
    for (const s of ['#topLeft', '#campaignDock']) if (shown($(s)) && !($('#stage').dataset.mode === 'settlement' && s === '#topLeft')) hard.push(boxOf($(s)));
    const soft = [...$('#stage').querySelectorAll(WORDS)].filter(visible).map(boxOf);
    const guide = tip?.t.story ? pointed(CL.story.guide(CL.campaign)?.point) : null;
    let target = guide?.rect || null;
    if (tip?.t.spot && g.mode === 'map') {
      const [x, y] = CL.mapView.toScreen(tip.t.spot.x, tip.t.spot.y); // P17-06: the place pointed out
      target = fromCanvas(x - 30, y - 34, 60, 56);
    }
    if (g.mode === 'map' && CL.campaign) {
      const keep = give ? soft : hard;
      for (const m of CL.story.marks(CL.campaign)) {
        const [x, y] = CL.mapView.toScreen(m.x, m.y);
        keep.push(fromCanvas(x - 22, y - 40, 44, 76)); // its pointer and ring, and its name below
      }
      const [x, y] = CL.mapView.toScreen(CL.campaign.world.x, CL.campaign.world.y);
      keep.push(fromCanvas(x - 45, y - 44, 90, 76)); // and its name, above or below
    } else if (g.mode === 'town' && g.town) hard.push(inStreet(g.town.hero));
    else if (g.mode === 'battle') {
      hard.push(...fighters(g));
      if (CL.tactics.active?.(g)) {
        const r = CL.tactics.minimapRect(g);
        hard.push(fromCanvas(r.x, r.y, r.w, r.h));
      }
    }
    if (target) hard.push(target);
    else if (tip?.t.control && !tip.t.step) { // P17-09: the control shown
      const e = controlOf(tip.t);
      if (e && shown(e)) {
        target = boxOf(e);
        hard.push(target);
      }
    } else if (tip?.t.id === 'prepare') target = boxOf($('#prepPanel .prepActions') || $('#prepPanel'));
    return { hard, soft, target, stage };
  }

  /** The best clear place for a box of this size, or null: { x, y, cost }. */
  function clearSpot(w, h, o, line) {
    const { x: X, y: Y, w: W, h: H } = o.stage;
    let best = null;
    for (let y = Y + TIP.edge; y + h <= Y + H - TIP.edge; y += TIP.grid) {
      for (let x = X + TIP.edge; x + w <= X + W - TIP.edge; x += TIP.grid) {
        const r = { x, y, w, h };
        const m = mid(r);
        // Along the top and in the middle for a battle's line; near its target, or low and in the middle, for a card.
        let cost = line && CL.game.mode === 'battle' ? (y - Y) * 3 + Math.abs(m.x - X - W / 2)
          : o.target ? Math.hypot(Math.max(0, o.target.x - x - w, x - o.target.x - o.target.w), Math.max(0, o.target.y - y - h, y - o.target.y - o.target.h))
            + 0.15 * (Math.abs(m.x - o.target.x - o.target.w / 2) + Math.abs(m.y - o.target.y - o.target.h / 2)) // beside its middle
            : (Y + H - y - h) * 0.5 + Math.abs(m.x - X - W / 2) * 0.5;
        if (best && cost >= best.cost) continue;
        if (o.hard.some((b) => near(r, b, TIP.gap))) continue;
        for (const b of o.soft) {
          const across = Math.min(x + w, b.x + b.w) - Math.max(x, b.x);
          const down = Math.min(y + h, b.y + b.h) - Math.max(y, b.y);
          if (across > 0 && down > 0) cost += 60 + (across * down) / 20;
        }
        if (!best || cost < best.cost) best = { x, y, cost };
      }
    }
    return best;
  }

  /**
   * Put the card where it hides nothing that matters, in the widest shape that fits. P17-06: the ride waits
   * on the card of a place pointed out, so that one is always shown: `give` is what it may cover when nothing
   * is clear, 'marks' (the goal and the company: the place pointed out comes first), then 'all'.
   */
  function placeTip(give = null) {
    if (typeof give !== 'string') give = null; // called by a frame
    const card = $('#tipCard');
    if (!tip || card.classList.contains('hidden')) return;
    const o = tipObstacles(give);
    if (give === 'all') o.hard = o.target ? [o.target] : [];
    const battle = CL.game.mode === 'battle';
    let best = null;
    for (const line of battle ? [true] : [false, true]) {
      card.classList.toggle('tipLine', line);
      for (const width of [Math.min(520, o.stage.w * 0.56), 400, 300, 230]) {
        if (width > o.stage.w * 0.9) continue;
        card.style.width = line ? 'max-content' : `${Math.round(width)}px`;
        card.style.maxWidth = `${Math.round(width)}px`;
        const [w, h] = [card.offsetWidth, card.offsetHeight];
        const at = clearSpot(w, h, o, line);
        if (at && (!best || at.cost + 40 < best.cost)) best = { ...at, line, width, w, h };
      }
      if (best && !tip.t.day) break; // P17-09: beside a control asked about, whichever hides less
    }
    if (!best && tip.t.look && give !== 'all') return placeTip(give ? 'all' : 'marks');
    card.style.visibility = best ? '' : 'hidden';
    if (!best) return;
    card.classList.toggle('tipLine', best.line);
    card.style.width = best.line ? 'max-content' : `${Math.round(best.width)}px`;
    card.style.maxWidth = `${Math.round(best.width)}px`;
    card.style.left = `${Math.round(best.x - o.stage.x - $('#stage').clientLeft)}px`;
    card.style.top = `${Math.round(best.y - o.stage.y - $('#stage').clientTop)}px`;
    pointTip(best, o.target);
  }

  /** A short pointer on the card's edge, toward its target. */
  function pointTip(r, target) {
    const p = $('#tipPoint');
    p.classList.toggle('hidden', !target);
    if (!target) return;
    const m = mid(target);
    const [dx, dy] = [Math.max(r.x - m.x, 0, m.x - r.x - r.w), Math.max(r.y - m.y, 0, m.y - r.y - r.h)];
    const side = dy >= dx ? (m.y < r.y ? 'top' : 'bottom') : m.x < r.x ? 'left' : 'right';
    p.dataset.side = side;
    const along = side === 'top' || side === 'bottom' ? Math.max(16, Math.min(r.w - 16, m.x - r.x)) : Math.max(16, Math.min(r.h - 16, m.y - r.y));
    p.style.setProperty('--at', `${Math.round(along)}px`);
  }

  /** From each frame: a few times a second, move the card if something that matters has come under it. */
  let tipLook = 0;
  function keepTipClear(now) {
    if (!tip || now - tipLook < 200) return;
    tipLook = now;
    const card = $('#tipCard');
    if (card.style.visibility === 'hidden') return placeTip();
    const r = boxOf(card);
    const o = tipObstacles();
    if (o.hard.some((b) => near(r, b, 1))) placeTip();
    else pointTip(r, o.target);
  }

  /**
   * P17-02: the first steps in one line, under the HUD's words and in a village. P17-04: it opens the
   * opening's own window (the steps, Leave the guide, Skip the opening); with the guide left, it offers the skip.
   */
  let stepsDrawn = '';
  // P17-06: a step still to do can be tapped: it says where, and points there.
  const stepRows = (s, before) => s.steps.map((x) => {
    const text = `${x.state === 'done' ? '✓ ' : x.state === 'now' ? '▸ ' : ''}${x.text}`;
    if (x.state === 'done' || !x.where) return el('li', { className: x.state, textContent: text });
    const b = el('button', { type: 'button', className: 'stepWhere', textContent: text, onclick: () => showWhere(x, before) });
    b.dataset.step = x.id;
    b.setAttribute('aria-description', 'Shows where');
    return el('li', { className: x.state }, b);
  });

  const LOOK_FOR = 6000; // ms a step's place stays ringed after it was asked for
  let sought = null; // { point, until }
  /** The place of a step the player asked about, while its ring shows (js/render.js, the streets). */
  const lookedFor = () => (sought && performance.now() < sought.until ? sought.point : null);
  /** Where a step is: back to the place or the map, its words said, and its person or place shown. */
  function showWhere(step, before) {
    before?.();
    if (CL.game.mode === 'journal') closeJournal();
    if (step.id === 'drill' && CL.drill.open() && CL.game.mode !== 'talk') return talkTo(CL.drill.DIALOGUE); // P17-08: here and now
    sought = step.point ? { point: step.point, until: performance.now() + LOOK_FOR } : null;
    const spot = CL.game.mode === 'map' && step.point?.[0] === '@' ? CL.story.spotOf(step.point, CL.campaign) : null;
    if (spot) CL.mapView.lookAt(spot);
    message(step.where);
    if (step.state === 'now') CL.story.remind(CL.campaign);
  }
  function openingButton(id, text, open = () => openOpening()) {
    const b = el('button', { type: 'button', className: 'openingLine', id, textContent: text });
    b.onclick = (e) => {
      e.stopPropagation(); // the panel it sits in tells the time on a tap
      open();
    };
    return b;
  }
  function renderSteps() {
    const mode = CL.game.mode;
    const c = CL.campaign?.character && ['map', 'town', 'settlement'].includes(mode) ? CL.campaign : null;
    const on = c && CL.story.openingOn(c);
    const s = on ? CL.story.firstSteps(c) : null;
    const day = c && !on ? dayLine(c, mode) : ''; // P17-09, P17-10
    const text = day || (!on ? '' : s ? `▸ ${s.title} ${s.n} of ${s.of}: ${s.steps[s.n - 1].text}` : '▸ Skip the opening');
    const key = text ? `${mode}:${text}` : '';
    if (key === stepsDrawn) return;
    stepsDrawn = key;
    const open = day ? openFirstDay : undefined;
    $('#hudSteps').replaceChildren(...(text ? [openingButton('hudStepsBtn', text, open)] : []));
    $('#townSteps').replaceChildren(...(text && mode === 'settlement' ? [openingButton('townStepsBtn', text, open)] : []));
  }

  // ---- P17-09: the first day in town (js/first-day.js) ----

  /** P17-10: the list now: the first day's, then the first week's. */
  const listNow = (c) => CL.firstDay.steps(c) || CL.firstWeek.steps(c);

  /** The list in one line: on the road only the letter; in a town, how much is done. */
  function dayLine(c, mode) {
    if (mode === 'map' && CL.firstDay.delivered(c)) return ''; // it is in the Journal
    const s = listNow(c);
    return !s ? '' : mode === 'map' ? `▸ ${s.steps[0].text}` : `▸ ${s.title}: ${s.n} of ${s.of} done`;
  }

  /** The list's rows: what is done, and *Show me* for the rest. */
  function dayRows(s, before) {
    const list = el('ol', { className: 'firstStepsList dayList' });
    for (const x of s.steps) {
      const row = el('li', { className: x.state }, el('span', { textContent: `${x.state === 'done' ? '✓ ' : ''}${x.text}` }));
      row.dataset.step = x.id;
      if (x.show) row.append(el('button', { type: 'button', textContent: 'Show me', ariaLabel: `Show me: ${x.text}`, onclick: () => {
        before?.();
        showDay(x);
      } }));
      else if (x.state !== 'done') row.append(el('small', { textContent: x.where }));
      list.append(row);
    }
    return list;
  }

  /** P17-10: a place shown on the map, from wherever you are (out of a town by the same way as the Map button). */
  function lookThere(spot, title, text) {
    if (CL.game.mode !== 'map') CL.menuNav.go('road');
    if (CL.game.mode === 'map') CL.tips.showPlace(title, text, spot);
  }

  /** *Show me*: the right page, and a card beside the thing to press. It is never pressed for you. */
  function showDay(x) {
    const c = CL.campaign;
    if (x.id === 'become') return openBecome();
    if (x.id === 'road') return openRoads();
    const goal = x.id === 'paid' ? CL.firstWeek.jobSpot(c) : null; // P17-10
    if (goal && goal.id !== c.world.location) return lookThere(goal, x.text, x.where);
    if (x.id === 'paid') return changeMode('contracts');
    if (!c.world.location) { // on the road: the letter's town on the map
      if (CL.game.mode !== 'map') changeMode('map');
      const spot = CL.story.spotOf('@home', c);
      if (spot) CL.mapView.lookAt(spot);
      return message(x.where);
    }
    const toTown = (page) => {
      CL.game.placeMode = 'settlement';
      if (CL.game.mode !== 'settlement') changeMode('settlement');
      openTownPage(page, 'home');
    };
    if (x.id === 'letter') {
      toTown('home');
      const who = guideTarget('@recipient');
      if (who) CL.tips.point({ id: 'letter', title: x.text, text: 'The letter is for the one marked here.', control: who });
      else message(x.where);
      return;
    }
    const a = CL.firstDay.ask(c, x.id);
    if (!a) return message(x.where);
    toTown(a.page || 'home');
    const piece = CL.wide.isWide() && a.control?.match(/data-item="([^"]+)"/)?.[1]; // P17-22: on a wide screen the piece is chosen, and its own button named
    if (a.screen === 'character') {
      if (piece) Object.assign(CL.game, { sheetTab: 'gear', sheetPick: piece });
      openSheet();
      if (piece) a.control = `#sheetPick [data-equip="${piece}"]`;
    } else if (a.screen) {
      if (piece) Object.assign(CL.game, { tradeTab: 'gear', tradePick: piece });
      changeMode(a.screen);
    }
    if (controlOf(a)) CL.tips.point({ id: x.id, title: x.text, text: a.text, control: a.control });
  }

  /** The list in its own window: opened by the line in town, and once when the letter is delivered. */
  /** P17-10: a page of the guide's in its own window; a ride waits while you read. `rows` draws it, again after `redraw`. */
  function guidePage(id, title, rows) {
    if (document.querySelector('#stage dialog[open]')) return false;
    const ride = CL.game.travel;
    CL.game.travel = null;
    CL.input?.releaseHeld?.();
    if (CL.tips.showing()) hideTip();
    const dialog = el('dialog', { id, className: 'guideDialog weekPage' });
    dialog.setAttribute('aria-labelledby', `${id}Title`);
    const close = el('button', { type: 'button', textContent: 'Close', onclick: () => dialog.close() });
    close.dataset.close = '1';
    const redraw = () => dialog.replaceChildren(el('h2', { id: `${id}Title`, textContent: title }), ...rows({ redraw, close: () => dialog.close() }), el('div', { className: 'row' }, close));
    redraw();
    dialog.addEventListener('keydown', (e) => e.stopPropagation());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (ride && CL.game.mode === 'map' && !CL.game.travel) CL.game.travel = ride;
      if (CL.game.mode === 'journal' && !CL.game.journalLore) {
        const at = $('#journalScreen').scrollTop;
        renderJournal();
        $('#journalScreen').scrollTop = at;
      }
    }, { once: true });
    $('#stage').append(dialog);
    dialog.showModal();
    close.focus({ preventScroll: true }); // a long page opens at its top
    dialog.scrollTop = 0;
    return true;
  }

  /** A town's practice yard. */
  const openYard = () => CL.town.open({ id: 'practice', name: 'Practice yard', action: 'practice', lines: ['Try your own kit in the yard. Your company and gear are safe.'] });

  /** P17-11: what a captain should know, to read again at any time; *Show me* where it can be done from here. */
  function openBasics() {
    const c = CL.campaign;
    return guidePage('basicsDialog', 'First steps', (page) => {
      const list = el('ol', { className: 'firstStepsList roadList' });
      for (const x of CL.firstDay.basics(c)) {
        const li = el('li', {}, el('b', { textContent: x.title }), el('span', { textContent: CL.tips.say(x.text) }));
        li.dataset.basic = x.id;
        if (x.show) li.append(el('button', { type: 'button', textContent: 'Show me', ariaLabel: `Show me: ${x.title}`, onclick: () => {
          page.close();
          if (x.id === 'drill') openYard();
          else if (x.id === 'pace') {
            changeMode('map');
            CL.tips.point({ id: 'pace', title: x.title, text: 'This button sets how fast time runs on the map.', control: '#speedBtn' });
          } else showDay({ id: x.id, text: x.title, where: x.where });
        } }));
        else li.append(el('small', { textContent: x.where }));
        list.append(li);
      }
      return [list];
    });
  }

  /** P17-10: what you could become: the four rungs, yours, and what the next one takes. */
  function openBecome() {
    const c = CL.campaign;
    return guidePage('becomeDialog', 'What you could become', (page) => {
      CL.story.lessonDone(c, 'become');
      const need = CL.firstWeek.needs(c);
      const list = el('ol', { className: 'rungs' });
      for (const r of CL.firstWeek.rungs(c)) {
        const li = el('li', { className: r.state }, el('b', { textContent: `${r.name}${r.state === 'now' ? ' · you' : ''}` }), el('span', { textContent: r.text }));
        li.dataset.rung = r.id;
        if (r.state === 'next') {
          const ul = el('ul', {}, ...need.lines.map((l) => el('li', { className: l.done ? 'done' : '', textContent: `${l.done ? '✓ ' : ''}${l.text}` })));
          li.append(ul, el('span', { textContent: need.after }));
          if (need.where) li.append(el('button', { type: 'button', textContent: 'Show on the map', ariaLabel: `Show on the map: ${need.where.name}`, onclick: () => {
            page.close();
            lookThere(need.where, need.where.name, need.here);
          } }));
        }
        list.append(li);
      }
      return [list, ...(need.lines.length ? [] : [el('p', { textContent: need.after })])];
    });
  }

  /** P17-10: four roads, one of which may be marked on the map. */
  function openRoads() {
    const c = CL.campaign;
    return guidePage('roadsDialog', 'Your road', (page) => {
      const marked = CL.firstWeek.road(c)?.id;
      const list = el('ol', { className: 'firstStepsList roadList' });
      for (const r of CL.firstWeek.roads(c)) {
        const on = r.id === marked;
        const li = el('li', { className: on ? 'now' : '' }, el('b', { textContent: r.title }), el('span', { textContent: r.text }));
        li.dataset.road = r.id;
        const b = el('button', { type: 'button', textContent: on ? '✓ Marked' : 'Mark it', ariaLabel: `${on ? 'Take the mark off' : 'Mark on the map'}: ${r.title}`, onclick: () => {
          const ends = CL.firstWeek.choose(c, on ? null : r.id);
          CL.save.write();
          if (on) return page.redraw();
          page.close();
          message(`Marked on the map: ${r.spot.name}.${ends ? ' The guide ends here. How to Play is in Settings.' : ''}`);
        } });
        b.setAttribute('aria-pressed', String(on));
        li.append(b);
        list.append(li);
      }
      return [el('p', { textContent: 'Mark one on the map. It closes nothing: change it in the Journal at any time.' }), list];
    });
  }

  function openFirstDay(week = false) {
    const c = CL.campaign;
    const s = week === true ? CL.firstWeek.steps(c) : listNow(c);
    if (!s || document.querySelector('#stage dialog[open]')) return false;
    if (s.title === CL.firstWeek.steps(c)?.title) CL.story.lessonDone(c, 'week'); // P17-10
    else if (CL.firstDay.delivered(c)) CL.story.lessonDone(c, 'list');
    const ride = CL.game.travel; // a ride waits while you read
    CL.game.travel = null;
    CL.input?.releaseHeld?.();
    if (CL.tips.showing()) hideTip();
    const dialog = el('dialog', { id: 'firstDayDialog', className: 'guideDialog' });
    dialog.setAttribute('aria-labelledby', 'firstDayTitle');
    dialog.append(
      el('h2', { id: 'firstDayTitle', textContent: s.title }),
      el('p', { textContent: s.any ? 'In any order, or not at all: you may ride on whenever you like. The Journal keeps this list.' : 'Take your time. The Journal keeps this list.' }),
      dayRows(s, () => dialog.close()),
      el('div', { className: 'row' },
        el('button', { type: 'button', id: 'firstDayClose', textContent: 'Close', onclick: () => dialog.close() }),
        el('button', { type: 'button', id: 'firstDayLeave', textContent: 'Leave the guide', onclick: () => {
          dialog.close();
          CL.story.leaveGuide(c);
          afterOpening('You are on your own now. How to Play is in Settings.');
        } }),
      ),
    );
    dialog.addEventListener('keydown', (e) => e.stopPropagation());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (ride && CL.game.mode === 'map' && !CL.game.travel) CL.game.travel = ride;
    }, { once: true });
    $('#stage').append(dialog);
    dialog.showModal();
    $('#firstDayClose').focus();
    return true;
  }

  /** P17-04: the opening's window: where you are in it, and the two ways out. It is the question before a skip. P17-05: `why`, first, when the gate turned you back. */
  function openOpening(why = '') {
    const c = CL.campaign;
    if (!CL.story.openingOn(c) || $('#openingDialog')) return false;
    const s = CL.story.firstSteps(c);
    const ride = CL.game.travel; // a ride waits while you read
    CL.game.travel = null;
    const dialog = el('dialog', { id: 'openingDialog' });
    dialog.setAttribute('aria-labelledby', 'openingTitle');
    const p = (text) => el('p', { textContent: text });
    const act = (id, text, onclick) => el('button', { type: 'button', id, textContent: text, onclick });
    const o = CL.content.get('origins', c.character.origin);
    const edge = ['hideout', 'handoff'].some((k) => o[k] && !CL.story.state(c).flags[`origin_${k}`]); // still to come
    const words = CL.story.format('You keep three soldiers, {cast:witness.short} among them, and the sealed letter for {cast:recipient} in {cast:home}.', c);
    CL.input?.releaseHeld?.(); // no key stays held behind it
    dialog.append(
      el('h2', { id: 'openingTitle', textContent: s ? s.title : 'The opening' }),
      ...(why ? [el('p', { id: 'openingWhy', textContent: why })] : []),
      ...(s && !why ? [el('ol', { className: 'firstStepsList' }, ...stepRows(s, () => dialog.close()))] : []),
      ...(s ? [p('Leave the guide: the rescue goes on, without cards and lessons.')] : []),
      p(`Skip the opening: the rescue is behind you. ${words}${edge ? ` ${o.gain}` : ''}`),
      el('div', { className: 'row' },
        act('openingBack', why ? 'Stay' : 'Go on', () => dialog.close()),
        ...(s ? [act('leaveGuideBtn', 'Leave the guide', () => {
          dialog.close();
          CL.story.leaveGuide(c);
          afterOpening('You are on your own now. The gold rings still show the way.');
        })] : []),
        act('skipOpeningBtn', 'Skip the opening', () => {
          dialog.returnValue = 'skip';
          dialog.close();
          if (CL.story.skipOpening(c)) afterOpening(CL.story.format('The rescue is behind you. Take the sealed letter to {cast:recipient} in {cast:home}.', c));
        }),
      ),
    );
    dialog.addEventListener('keydown', (e) => e.stopPropagation()); // no game shortcut from inside it
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (ride && dialog.returnValue !== 'skip' && CL.game.mode === 'map' && !CL.game.travel) CL.game.travel = ride;
    }, { once: true });
    $('#stage').append(dialog);
    dialog.showModal();
    $('#openingBack').focus();
    return true;
  }

  /** The guide left or the opening skipped: the screen drawn again, saved, and what it means said. */
  function afterOpening(text) {
    if (CL.tips.showing()) hideTip();
    CL.save.write();
    if (CL.game.mode === 'town') CL.town.refresh();
    if (CL.game.mode === 'talk') CL.town.backToPlace();
    else if (CL.game.mode !== 'map' && CL.game.mode !== 'town') changeMode(CL.game.mode);
    renderSteps();
    message(text);
  }

  function showTip(t) {
    $('#tipTitle').textContent = t.title;
    $('#tipOk').textContent = t.ok || (t.story || t.step ? 'Not now' : 'Got it'); // P17-02: a step waits until it is done, or passed
    $('#tipMore').classList.toggle('hidden', !t.help || CL.game.mode === 'battle'); // P13-01: a story guide's card has no help topic
    $('#tipText').textContent = t.late ? `${t.text} ${t.help2}` : t.text;
    $('#tipMore').dataset.topic = t.help;
    $('#tipCard').classList.remove('hidden');
    $('#stage').classList.toggle('lookingOn', Boolean(t.look && t.spot)); // P17-06: the view is led: no zoom buttons
    tip = { t };
    if (t.day || t.week) controlOf(t)?.scrollIntoView({ block: 'center' });
    placeTip();
    requestAnimationFrame(placeTip); // again once the new screen has settled
    pointGuide();
  }

  /** P17-10: is the card where it can be read? */
  const tipSeen = () => Boolean(tip) && $('#tipCard').style.visibility !== 'hidden';

  /** The card goes; `passed`: the player closed it (else the screen moved on, and a guide's step still waits). */
  function hideTip(passed = false) {
    $('#tipCard').classList.add('hidden');
    $('#stage').classList.remove('lookingOn');
    tip = null;
    if (passed === true) CL.tips?.dismiss();
    else CL.tips?.putAway();
    pointGuide();
  }

  const STAGE_NAMES = { captain: 'As a captain', vassal: 'As a vassal', lord: 'As a lord', ruler: 'As a ruler', other: 'And more' };

  function openHelp(topic) {
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });
    // P10-07: How to Play by stage; yours first, its first topic open (unless a tip asked for one).
    const playing = Boolean(CL.campaign?.character);
    const mine = playing ? CL.tips.stage(CL.campaign) : 'captain';
    const stages = [mine, ...CL.tips.STAGES.filter((x) => x !== mine), 'other'];
    const byOrder = Object.values(CL.content.table('help_topics')).sort((a, b) => a.order - b.order);
    const topics = stages.flatMap((st) => byOrder.filter((h) => (h.stage || 'other') === st));
    const first = topic || topics[0]?.id || 'start';
    let shown = null;
    $('#helpTopics').replaceChildren(
      ...topics.flatMap((h) => {
        const st = h.stage || 'other';
        const head = st !== shown ? [el('h3', 'setH helpStage', `${STAGE_NAMES[st]}${playing && st === mine ? ' (you)' : ''}`)] : [];
        shown = st;
        const d = el('details', 'helpTopic');
        d.open = h.id === first;
        d.append(el('summary', '', h.title), ...h.body.map((p) => el('p', '', CL.tips.say(p))));
        for (const s of h.sections || []) d.append(el('h4', 'helpSection', s.title), ...s.body.map((p) => el('p', '', CL.tips.say(p)))); // P11-09: a topic by stage
        if (h.controls?.length) {
          const table = el('table', 'helpKeys');
          const head = el('tr');
          for (const c of ['Touch', 'Keyboard / mouse', '']) head.append(el('th', '', c));
          table.append(head);
          for (const row of h.controls) {
            const tr = el('tr');
            for (const c of row) tr.append(el('td', '', CL.keys.fill(c)));
            table.append(tr);
          }
          d.append(table);
        }
        return [...head, d];
      }),
    );
    if (!$('#settingsPanel').classList.contains('hidden')) $('#settingsPanel').classList.add('hidden');
    // A battle waits while you read.
    helpPaused = CL.game.mode === 'battle' && !CL.game.paused;
    if (helpPaused) setPaused(true, 'help');
    $('#helpPanel').classList.remove('hidden');
    // Start at the chosen topic, not wherever the panel was last scrolled to.
    const open = $('#helpTopics .helpTopic[open]');
    $('#helpPanel').scrollTop = open && topic && topic !== topics[0]?.id ? open.offsetTop - 8 : 0;
  }

  let helpPaused = false;

  function closeHelp() {
    $('#helpPanel').classList.add('hidden');
    if (helpPaused) setPaused(false, 'help');
    helpPaused = false;
  }

  function bindHelp() {
    $('#tipOk').onclick = () => hideTip(true);
    root.addEventListener('resize', () => requestAnimationFrame(placeTip)); // P17-02
    $('#tipMore').onclick = () => {
      const topic = $('#tipMore').dataset.topic;
      hideTip(true);
      openHelp(topic);
    };
    $('#titleHelpBtn').onclick = () => openHelp(); // P10-07: at your stage
    $('#settingsHelp').onclick = () => {
      closeSettings();
      openHelp();
    };
    $('#closeHelp').onclick = closeHelp;
    $('#doneHelp').onclick = closeHelp;
    $('#setKeyStrip').onchange = () => CL.settings.set('keyStrip', $('#setKeyStrip').checked);
    $('#setTips').onchange = () => {
      CL.settings.set('tips', $('#setTips').value);
      if (CL.settings.get('tips') === 'off' && CL.tips.showing()) hideTip(); // P17-11
    };
    $('#setMapSpeed').onchange = () => {
      CL.settings.set('mapSpeed', $('#setMapSpeed').value);
      refreshSpeed();
    };
    bindWait();
    bindClock();
    $('#resetTips').onclick = () => {
      CL.tips.reset();
      CL.settings.set('tips', 'all');
      $('#setTips').value = 'all';
      message('Hints will show again. What the guide taught you is under First steps, in the Journal.');
    };
  }

  /** Another tab took over the save: say so plainly, once. */
  function showStale() {
    message('This game is open in another tab, so this one has stopped saving. Reload to carry on here.');
    if (CL.game.mode === 'saves') renderSaves();
  }

  CL.ui = {
    gearButtons, // P11-02
    refreshFullscreen,
    showStale,
    showTip,
    mapPanels,
    placeTip,
    keepTipClear,
    onScreen,
    canPoint,
    renderSteps,
    lookedFor,
    openOpening,
    openWeek: () => openFirstDay(true),
    tipSeen,
    creatorGo,
    setCreator,
    creatorStep: () => createStep,
    hideTip,
    pointGuide,
    openHelp,
    closeHelp,
    bindHelp,
    fitHud,
    placeMessage,
    readyMapHud,
    applyTextScale,
    arrange,
    font: (px, opts) => CL.settings.font(px, opts),
    openSettings,
    front,
    facesNeeded,
    facesSig,
    toMainMenu,
    closeSettings,
    bindSettings,
    bindArtDebug,
    showEnding,
    closeEnding,
    talkTo,
    openJournal,
    closeJournal,
    openRealm,
    closeRealm,
    openRansom,
    openGrant,
    openConquest,
    openSiegeAlarm,
    openWait,
    confirmWait,
    setWaitPick,
    setFade,
    toggleSpeed,
    refreshSpeed,
    $,
    message,
    holdMessages,
    changeMode,
    refresh,
    refreshRoster,
    openTownPage,
    bindTownMenu,
    supplyParts,
    creatorChoices,
    openSheet,
    openSaves,
    renderSaves,
    importDone,
    hideBattleOverlays,
    showSelectedGroup,
    groupStates: () => {
      if (!$('#ordersPanel').classList.contains('hidden')) showSelectedGroup(CL.game.group);
    },
    showOverview,
    prepareBattle,
    renderPrep,
    setPaused,
    togglePause,
    autoPause,
    showRotatePrompt,
    report,
    download,
    renderDebug,
    isDebugOpen,
    toggleDebug,
    keyStrip,
  };
})(typeof window !== 'undefined' ? window : globalThis);
