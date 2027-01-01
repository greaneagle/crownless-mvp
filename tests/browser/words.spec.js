// P17-01: every main screen, read as the player sees it: no broken words ("null", "undefined", "[object …]"),
// no "1" before a plural, no name cut to "Tove of". With one soldier and with many, on the first day and in
// a later saved game. The screens are opened directly: this spec is about their words, not their buttons.
const { test, expect, open, newGame, game, press, fixtureCampaign } = require('./helpers');

const SCREENS = ['settlement', 'town', 'roster', 'character', 'company', 'hero', 'trade', 'contracts', 'accounts', 'detachments', 'journal', 'realm', 'saves', 'wait', 'map'];

/** Open the screens (and their tabs, the soldiers' cards and the talks) and gather what reads wrong. */
const read = (page, screens) => game(page, (CL, screens) => {
  const $ = (s) => document.querySelector(s);
  const bad = new Map();
  const seen = [];
  const WRONG = [
    /\b(null|undefined|NaN)\b|\[object/,
    // "1 soldiers", never "Day 1 …", "1 is", "7/1 …" or a decimal.
    /(?<!day |tier |[\d.,/×+−%-])\b1 (?:more |fit |other )?(?!is\b|was\b|has\b|less\b|as\b|across\b|loss\b|this\b)[a-z]+s\b(?!’|')/i,
    /^(?:Talk to )?[A-Z][\p{L}’-]+ of$/u,
  ];
  const scan = (where) => {
    let words = 0;
    const walk = (el) => {
      if (['SCRIPT', 'STYLE', 'CANVAS'].includes(el.tagName) || el.classList?.contains('hidden') || ['debugPanel', 'cheatPanel'].includes(el.id)) return;
      const said = [el.getAttribute('aria-label'), el.getAttribute('title')];
      if (!el.children.length || [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) said.push(el.textContent);
      for (const raw of said) {
        const text = (raw || '').replace(/\s+/g, ' ').trim();
        if (!text) continue;
        words++;
        for (const re of WRONG) if (re.test(text)) bad.set(`${where}: ${text.match(re)[0]}`, text.slice(0, 160));
      }
      for (const k of el.children) walk(k);
    };
    walk($('#stage'));
    seen.push([where, words]);
  };
  for (const mode of screens) {
    if (mode === 'town') {
      if (!CL.town.enter(CL.campaign.world.location)) continue;
      for (const n of CL.town.peopleOf(CL.campaign.world.location)) if (n.action !== 'leave') {
        CL.town.open(n);
        scan(`talk to ${n.name}`);
      }
      CL.ui.changeMode('town');
      scan('town');
      continue;
    }
    if (mode === 'wait') CL.ui.openWait?.();
    else CL.ui.changeMode(mode);
    scan(mode);
    if (mode === 'realm') for (const id of ['people', 'diplomacy', 'you', 'fief', 'rule', 'all', 'lords', 'treaties', 'world']) {
      $(`#wideBar [data-tab="${id}"], #realmScreen [data-tab="${id}"]`)?.click();
      scan(`realm, ${id}`);
    }
    if (mode === 'roster') {
      const count = document.querySelectorAll('#sheetTroops > :first-child button').length;
      for (let i = count - 1; i >= 0; i--) {
        document.querySelectorAll('#sheetTroops > :first-child button')[i]?.click();
        scan(`roster, tab ${i}`);
      }
    }
  }
  return { bad: [...bad], seen };
}, screens);

const check = ({ bad, seen }) => {
  expect(bad).toEqual([]);
  expect(seen.length).toBeGreaterThan(10);
  for (const [where, words] of seen) if (!/^roster|^realm/.test(where)) expect(words, where).toBeGreaterThan(2);
};

test('the first day: nobody, one soldier, then many', async ({ page }) => {
  await open(page);
  await newGame(page);
  check(await read(page, SCREENS));
  await game(page, (CL) => {
    // One of everything that can be counted.
    const c = CL.campaign;
    c.roster = [];
    const s = CL.save.addSoldier(c, 'levy') || c.roster[0];
    Object.assign((s?.record ? s : c.roster[0]).record, { battles: 1, victories: 1, kills: 1, assists: 1, wounds: 1, captures: 1, wagesPaid: 1 });
    Object.assign(c, { gold: 1, food: 1, victories: 1 });
    c.recruitOffers = { [c.world.location]: { n: 1, day: c.day } };
  });
  check(await read(page, SCREENS));
  await game(page, (CL) => {
    const c = CL.campaign;
    for (const id of ['levy', 'levy', 'footman', 'hunter', 'clansman', 'clansman', 'longbowman', 'militia'].filter((t) => CL.content.table('troops')[t])) CL.save.addSoldier(c, id);
    for (const [i, s] of c.roster.entries()) s.record.battles = i * 4;
    Object.assign(c, { gold: 900, food: 40 });
  });
  check(await read(page, SCREENS));
});

test('a later day, in a saved game; and the people of every town', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, { storage: { crownless_save: fixtureCampaign('saves-4.2', 'campaign-day20.json') } });
  await game(page, (CL) => CL.ui.changeMode('map'));
  const towns = await game(page, (CL) => Object.keys(CL.content.table('town_hubs')).map((k) => CL.content.table('town_hubs')[k].settlement));
  expect(towns.length).toBeGreaterThan(8);
  await game(page, (CL, sid) => (CL.campaign.world.location = sid), towns[0]);
  check(await read(page, SCREENS));
  for (const sid of towns) {
    await game(page, (CL, sid) => (CL.campaign.world.location = sid), sid);
    const r = await read(page, ['settlement', 'town']);
    expect(r.bad, sid).toEqual([]);
  }
});

test('the version and the word on saving are in Settings and on the save screen only', async ({ page }) => {
  await open(page);
  await expect(page.locator('#version')).toBeHidden();
  await press(page, '#titleSettingsBtn');
  await expect(page.locator('#version')).toContainText('Your game saves itself in this browser.');
  await press(page, '#closeSettings');
  await newGame(page);
  await expect(page.locator('#version')).toBeHidden();
  await game(page, (CL) => CL.ui.openSaves());
  await expect(page.locator('#saveVersion')).toContainText(await game(page, (CL) => CL.BUILD));
});

test('a talk has one way out, and what is said as a fight ends waits until its result is closed', async ({ page }) => {
  await open(page);
  await newGame(page, { opening: true });
  const ways = await game(page, (CL) => {
    CL.ui.talkTo('opening_giver');
    const list = () => [...document.querySelectorAll('#talkOptions button b')].map((b) => b.textContent);
    const at = (node) => {
      CL.game.talk.conv = CL.story.view('opening_giver', node);
      CL.ui.changeMode('talk');
      return list();
    };
    return { gather: at('gather'), task: at('task') };
  });
  expect(ways.gather).not.toContain('Goodbye'); // "I’ll see to it." ends it
  expect(ways.gather.length).toBeGreaterThan(0);
  expect(ways.task).toContain('Goodbye'); // the only answer there takes the task
  const held = await game(page, async (CL) => {
    CL.ui.holdMessages();
    CL.ui.message('Osric: “Well fought.”');
    const during = document.querySelector('#message').textContent;
    CL.game.result = { win: true, html: '<p>Won</p>' };
    CL.ui.changeMode('result');
    CL.ui.message('Your horse is found.');
    const behind = document.querySelector('#message').textContent;
    CL.ui.changeMode('map');
    await Promise.resolve();
    return { during, behind, after: document.querySelector('#message').textContent, held: CL.game.held };
  });
  expect(held).toEqual({ during: '', behind: '', after: 'Osric: “Well fought.” Your horse is found.', held: null });
});
