// Shared setup for the browser specs (W-00). Every test starts from a known device: its own empty
// storage (a fresh browser context), fixed settings, a seeded Math.random and a fixed start time.
// Assertions read the game's state through window.Crownless; controls are driven by real input
// (mouse clicks on desktop, touch taps on the phone), never by calling the function under test.
const fs = require('node:fs');
const path = require('node:path');
const base = require('@playwright/test');

const { expect } = base;
const FIXTURES = path.join(__dirname, '..', 'fixtures');

/**
 * Device settings for tests: no tips over the controls, no full-screen request on touch, no sound.
 * P10-G1: the classic 960×540 canvas (Sharpness Fast). Headless Chromium draws in software, and a canvas
 * at the screen's real pixels, six workers at once, slowed frames enough to expire the map's 2.5 s
 * message before the layout checks reached it. `art.spec.js` tests Balanced and Sharp on purpose.
 */
const TEST_SETTINGS = { music: 0, sfx: 0, battleSize: 30, battleSizeChosen: true, battlefield: 'large', prepPreset: 'balanced', prepSkip: false, prepCustom: null, reducedEffects: false, healthBars: true, tips: 'all', fullscreen: false, mapSpeed: 'fast', mapSpeedChosen: true, sharpness: 'fast' }; // P10-01: Fast, as before 4.1.0's Normal default (P12-05: chosen, so Relaxed doesn't replace it)

/** P17-11: every hint, seen already: the guide's own cards show, and no hint comes over the controls. A spec about hints passes `tips` in its settings. */
const HINTS = Object.keys((() => {
  require('../../data/help.js');
  return globalThis.CROWNLESS_CONTENT.tips;
})()).concat('realm_marks'); // P17-28: and the Realms screen's three marks

/** A fixed moment for Date.now and timers (Playwright's clock), so dates and animations repeat. */
const START_TIME = new Date('2026-11-18T10:00:00Z');

/** An exported save file from tests/fixtures (the whole file text, as Import would read it). */
function fixtureText(set, file) {
  return fs.readFileSync(path.join(FIXTURES, set, file), 'utf8');
}

/** A fixture's campaign as the browser would hold it in localStorage (crownless_save). */
function fixtureCampaign(set, file) {
  return JSON.stringify(JSON.parse(fixtureText(set, file)).campaign);
}

/** What the build that wrote a fixture recorded about it (tests/fixtures/<set>/index.json). */
function fixtureExpect(set, file) {
  const index = JSON.parse(fs.readFileSync(path.join(FIXTURES, set, 'index.json'), 'utf8'));
  return index.find((f) => f.file === file).expect;
}

/**
 * Prepare a page before the game loads: storage contents, settings, a seeded Math.random.
 * `storage` is written once per test (a reload keeps what the game saved since).
 */
async function prepare(page, { storage = {}, settings = {}, seed = 1234, loading = false } = {}) {
  // P16-09: the loading screen, and faces painted ahead, only where a test is about them (`loading: true`).
  if (!loading) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => Object.assign(window.Crownless?.loading?.options || {}, { screen: false, ahead: false })));
  await page.clock.install({ time: START_TIME });
  await page.addInitScript(
    ({ storage, settings, seed, hints }) => {
      // Mulberry32: the same small seeded generator the Node bots use.
      let a = seed >>> 0;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      if (!sessionStorage.getItem('crownless_test_ready')) {
        sessionStorage.setItem('crownless_test_ready', '1');
        localStorage.clear();
        localStorage.setItem('crownless_settings', JSON.stringify(settings));
        if (hints) localStorage.setItem('crownless_tips_seen', JSON.stringify(hints));
        // Play as the published site does: the Logs and Debug buttons hidden (debug() shows them briefly).
        localStorage.setItem('crownless_dev', '0');
        for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
      }
    },
    { storage, settings: { ...TEST_SETTINGS, ...settings }, seed, hints: 'tips' in settings ? null : HINTS },
  );
}

/** Load the game and wait for it to boot onto the title screen. */
async function open(page, options) {
  await prepare(page, options);
  await page.goto('/index.html');
  await page.waitForFunction(() => window.Crownless?.game?.mode === 'title' && document.querySelector('#primaryBtn')?.offsetParent !== null);
}

/** Wait until the game is in a mode (state, never a fixed sleep). */
async function waitMode(page, mode, timeout = 15_000) {
  await page.waitForFunction((m) => window.Crownless.game.mode === m, mode, { timeout });
}

/** In the starting village. The giver walks up at once, so on a busy machine they may be speaking already. */
const inVillage = (page) => page.waitForFunction(() => ['town', 'talk'].includes(window.Crownless.game.mode), null, { timeout: 15_000 });

/** Read something from the game: a function run in the page with window.Crownless as CL. */
function game(page, fn, arg) {
  return page.evaluate(({ src, arg }) => new Function('CL', 'arg', `return (${src})(CL, arg);`)(window.Crownless, arg), { src: fn.toString(), arg });
}

/** True on the phone project (touch input); set by the test fixture from the project's settings. */
const isTouch = (page) => Boolean(page.crownlessTouch);

/** Press a control the way this project's player would: a touch tap on the phone, a click on desktop. */
async function press(page, locator) {
  const l = typeof locator === 'string' ? page.locator(locator) : locator;
  if ((await page.locator('#stage[data-folded="1"]').count()) && (await l.evaluate((e) => Boolean(e.closest('#campaignDock, #overlayActions'))))) await unfold(page);
  if (isTouch(page)) await l.tap();
  else await l.click();
}

/** P17-23: on a phone the bars fold away down a page; a little up brings them back. */
async function unfold(page) {
  if (!(await page.locator('#stage[data-folded="1"]').count())) return;
  await page.waitForTimeout(300); // a finger's pause
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('#overlay .modal, #journalScreen, #realmScreen')) e.scrollTop -= 40;
  });
  await expect(page.locator('#stage[data-folded="1"]')).toHaveCount(0);
}

/** P17-15: one of the bar's screens: town, road, company, hero, journal (or battle, on a pause). */
async function dock(page, tab) {
  await unfold(page);
  const streets = tab === 'town' && (await game(page, (CL) => CL.game.mode === 'town')); // there Town stands alone, at the top
  await press(page, streets ? '#townMenuBtn' : `#campaignDock [data-dock="${tab}"]`);
}

/** P17-15: your own page: Hero, then Character & gear. */
async function openSheet(page) {
  await dock(page, 'hero');
  await waitMode(page, 'hero');
  if (!(await isWide(page))) await press(page, page.getByRole('button', { name: 'Character & gear', exact: true }));
  await sheetOpen(page);
}

/** P17-22: on a wide screen Hero is that page itself, and Company the soldiers'. */
const isWide = (page) => game(page, (CL) => CL.wide.isWide());

/** The hero's page is open (on a phone, Character & gear). */
async function sheetOpen(page) {
  await expect(page.locator('#sheet')).toBeVisible();
  expect(['hero', 'character']).toContain(await game(page, (CL) => CL.game.mode));
}

/** P17-22: a part of the hero's page ('gear', 'skills', 'realms', 'companions', 'look'): a tab on a wide screen, further down on a phone. */
async function sheetPart(page, part) {
  if (await isWide(page)) await press(page, `#wideBar [data-sheet-tab="${part}"]`);
}

/** P17-22: a part of the market ('goods', 'gear', 'horses', 'sell'): a tab on a wide screen. */
async function tradePart(page, part) {
  if (await isWide(page)) await press(page, `#tradeTabs [data-trade-tab="${part}"]`);
}

/** Your soldiers: under Character & gear, or on a wide screen in Company. Opened anew from the sheet or the map. */
async function openSoldiers(page) {
  if (!(await isWide(page))) return openSheet(page);
  await dock(page, 'company');
  await waitMode(page, 'company');
}

/** Back from Character & gear, and from Hero. */
async function closeSheet(page) {
  if (await game(page, (CL) => CL.game.mode === 'character')) {
    await press(page, '#primaryBtn');
    await waitMode(page, 'hero');
  }
  await press(page, '#primaryBtn');
}

/** P17-28: a page of the Realms screen: its tab along the top, and its own tab under *You* or *All details*. */
const REALM_TAB = { world: 'world', people: 'people', diplomacy: 'diplomacy', allegiance: 'you', fief: 'you', rule: 'you', holdings: 'all', lords: 'all', treaties: 'all' };
async function realmPage(page, id) {
  await unfold(page);
  await press(page, `#wideBar [data-tab="${REALM_TAB[id]}"]`);
  if (REALM_TAB[id] !== id) await press(page, `#realmScreen [data-tab="${id}"]`);
  await expect(page.locator('#realmScreen')).toHaveAttribute('data-page', id);
}

/** Open the relevant settlement page by its visible controls, then press the requested action. */
async function openTownPanel(page, panel) {
  const section = page.locator(`[data-town-panel="${panel}"]`);
  if (await section.isVisible()) return;
  if (panel === 'home') return press(page, '#campaignDock [data-dock="town"]'); // the landing, as the dock opens it
  if (await isWide(page)) return panel === 'more' ? undefined : press(page, `#townServices [data-town-open="${panel}"]`); // P17-22: always beside the page
  if (await page.locator('#townPageBack').isVisible()) {
    await press(page, '#townPageBack');
    if (await section.isVisible()) return;
  }
  if (!(await page.locator('[data-town-panel="more"]').isVisible())) await press(page, '#townMoreBtn');
  if (panel !== 'more') await press(page, `[data-town-open="${panel}"]`);
}

/** Bring a settlement control into view by its visible controls (More in town, the page, Previous/Next). */
async function revealTown(page, target) {
  const button = typeof target === 'string' ? page.locator(target) : target;
  if (!(await button.isVisible())) {
    const panel = await button.evaluate((element) => element.closest('[data-town-panel]')?.dataset.townPanel);
    if (panel) {
      await openTownPanel(page, panel);
      if (panel === 'events' || panel === 'people') {
        const pages = page.locator(`[data-town-panel="${panel}"]`);
        const previous = pages.getByRole('button', { name: 'Previous', exact: true });
        const next = pages.getByRole('button', { name: 'Next', exact: true });
        while (await previous.isVisible() && await previous.isEnabled() && !(await button.isVisible())) await press(page, previous);
        while (await next.isVisible() && await next.isEnabled() && !(await button.isVisible())) await press(page, next);
      }
    }
  }
  return button;
}

async function pressTown(page, target) {
  await press(page, await revealTown(page, target));
}

/** Tap or click a point given in page (CSS) coordinates. */
async function pressAt(page, x, y) {
  if (isTouch(page)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

/**
 * Real touch input with any number of fingers, held and moved (Playwright's touchscreen only taps).
 * Sent through the Chrome DevTools Protocol, so the page sees genuine touch and pointer events.
 * Fingers are `{ id, x, y }` in page coordinates; W-02 uses two of them to pinch.
 *   const t = await touch(page); await t.down([{ id: 1, x, y }]); await t.move([...]); await t.up();
 */
async function touch(page) {
  const cdp = await page.context().newCDPSession(page);
  const points = (fingers) => fingers.map((f) => ({ x: f.x, y: f.y, id: f.id ?? 0, radiusX: 4, radiusY: 4, force: 1 }));
  return {
    down: (fingers) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(fingers) }),
    move: (fingers) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(fingers) }),
    up: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    /** Lift the fingers listed; the others stay down (P11-09: as Chrome reads it; W-02: the end of a pinch). */
    lift: (lifted) => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: points(lifted) }),
    cancel: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }),
  };
}

/**
 * Press and hold a control, run `during`, then release: a held mouse button on desktop, a held finger
 * on the phone.
 */
async function hold(page, locator, during) {
  const l = typeof locator === 'string' ? page.locator(locator) : locator;
  const b = await l.boundingBox();
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  if (isTouch(page)) {
    const t = await touch(page);
    await t.down([{ id: 1, x, y }]);
    try {
      await during();
    } finally {
      await t.up();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    try {
      await during();
    } finally {
      await page.mouse.up();
    }
  }
}

/** Page coordinates of a point as drawn (CL.view; in the streets a point of the street, through its view). P17-23. */
async function canvasToPage(page, cx, cy) {
  const box = await page.locator('#game').boundingBox();
  const v = await page.evaluate(() => {
    const CL = window.Crownless;
    return { ...CL.view, street: CL.game.mode === 'town' ? CL.town.view() : { k: 1, y: 0 } };
  });
  return { x: box.x + (cx * v.street.k * box.width) / v.w, y: box.y + ((cy - v.street.y) * v.street.k * box.height) / v.h };
}

/**
 * Page coordinates of a point on the strategic map (map units), through the map camera (W-02).
 * Read once the map is still: it eases on for a moment after a ride, and a tap would land beside the point.
 * (A second at most, for a map that keeps moving with the company.)
 */
async function mapToPage(page, mx, my) {
  const [cx, cy] = await page.evaluate(async (m) => {
    const at = () => window.Crownless.world.toScreen(...m);
    const until = performance.now() + 1000;
    let last = at();
    for (let still = 0; still < 4 && performance.now() < until; ) {
      await new Promise(requestAnimationFrame);
      const now = at();
      still = Math.hypot(now[0] - last[0], now[1] - last[1]) < 0.01 ? still + 1 : 0;
      last = now;
    }
    return last;
  }, [mx, my]);
  return canvasToPage(page, cx, cy);
}

/** Page coordinates of a settlement on the map. */
async function settlementOnPage(page, id) {
  const [mx, my] = await game(page, (CL, sid) => {
    const s = CL.content.get('settlements', sid);
    return [s.mapX, s.mapY];
  }, id);
  return mapToPage(page, mx, my);
}

/**
 * Start a new game through the title and creation screens, ending in the first settlement's menu.
 * P10-05: the bare start (Stonebridge, the common quest) unless `opening` plays the origin's quest.
 */
/** P17-06: on the green as the opening begins: the giver comes over and speaks; put off, then the village's menu. */
async function villageMenu(page) {
  await waitMode(page, 'talk');
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'town');
  await dock(page, 'town');
}

async function newGame(page, { name = 'Tester', origin = null, opening = false } = {}) {
  await press(page, '#primaryBtn'); // New game
  await waitMode(page, 'create');
  // P17-04: the last of the creator's steps, its choices set (startup.spec.js presses them); the five
  // creation points kept, so every spec starts from the bare attributes.
  await game(page, (CL, { name, origin }) => {
    const o = Object.values(CL.content.table('origins')).find((x) => x.name.includes(origin || 'Farmhand'));
    CL.ui.setCreator({ name, gender: 'man', origin: o.id, strengths: {}, begin: 'full' });
  }, { name, origin });
  await game(page, (CL, plain) => (CL.game.plainStart = plain), !opening);
  await press(page, '#primaryBtn'); // Begin
  if (opening) {
    // P17-05: the opening begins on the village's green; its menu is a tap away.
    await villageMenu(page);
  }
  await waitMode(page, 'settlement');
}

/** P17-06: press the answer with these words in the conversation on screen. */
const say = (page, hasText) => press(page, page.locator('#talkOptions button', { hasText }));

/** P17-06: the opening's task from the village menu: the giver heard out, then the witness, who joins. */
async function takeTask(page) {
  const card = async () => {
    if (await page.locator('#tipCard').isVisible()) await press(page, '#tipOk');
  };
  await press(page, page.locator('#peopleHere button[data-cast="giver"]'));
  await waitMode(page, 'talk');
  for (const words of ['What happened', 'What can I do?', /^I’ll bring .+ back/]) await say(page, words);
  await waitMode(page, 'settlement');
  await card();
  await press(page, page.locator('#peopleHere button[data-cast="witness"]'));
  await waitMode(page, 'talk');
  await say(page, 'Show me the way');
  await waitMode(page, 'settlement');
}

/** P17-06: the three places the witness points out on the first ride, each gone on from. */
async function lookAround(page) {
  for (let i = 1; i <= 3; i++) {
    await expect(page.locator('#tipOk')).toHaveText(`Go on (${i} of 3)`, { timeout: 20_000 });
    // The card moves as the map pans to its place, so a tap on a busy machine can miss it: tap again until it goes.
    await expect(async () => {
      if ((await page.locator('#tipOk').textContent()) === `Go on (${i} of 3)` && (await page.locator('#tipOk').isVisible())) await press(page, '#tipOk');
      await expect(page.locator('#tipOk').filter({ hasText: `Go on (${i} of 3)`, visible: true })).toHaveCount(0, { timeout: 1000 });
    }).toPass({ timeout: 15_000 });
  }
}

/** P17-06: the driver, freed: up, the gift put on, the letter taken; then the fight's result. */
async function hearDriver(page, home) {
  // P17-17: each kingdom's own turn on the way, the first answer given; then the gift and the letter.
  for (let i = 0; i < 9 && !(await page.locator('#talkOptions button', { hasText: 'Put it on.' }).isVisible()); i++) {
    const said = await page.locator('#overlayText').textContent();
    await press(page, page.locator('#talkOptions button').first());
    await expect(page.locator('#overlayText')).not.toHaveText(said);
  }
  for (const words of ['Put it on.', `I’ll take it to ${home}.`]) await say(page, words);
  await waitMode(page, 'result');
}

/** Leave the settlement menu for the map. */
async function toMap(page) {
  await press(page, '#campaignDock [data-dock="road"]');
  await waitMode(page, 'map');
}

/**
 * Open the Debug panel (shown on a local server) and press one of its buttons. Only for reaching a
 * situation quickly (a battle, money, soldiers); the thing under test is then driven by real input.
 */
async function debug(page, selector) {
  // The tests play with developer tools hidden, as players see the game; show the Debug button just
  // for this (test setup, not the thing under test), then hide it again.
  await page.evaluate(() => {
    document.querySelector('#stage').dataset.dev = 'on';
  });
  try {
    if (await page.locator('#cheatPanel').isHidden()) await press(page, '#cheatBtn');
    const b = page.locator(`#cheatPanel ${selector}`).first();
    await b.scrollIntoViewIfNeeded();
    await press(page, b);
    if (await page.locator('#cheatPanel').isVisible()) await press(page, '#closeCheats');
  } finally {
    await page.evaluate(() => {
      document.querySelector('#stage').dataset.dev = 'off';
    });
  }
}

/**
 * Drag from one page point to another the way this project's player would: a held mouse button on
 * desktop, one finger on the phone, moved in `steps` (W-02's map pan).
 */
async function drag(page, from, to, steps = 8) {
  const at = (i) => ({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
  if (isTouch(page)) {
    const t = await touch(page);
    await t.down([{ id: 1, ...from }]);
    for (let i = 1; i <= steps; i++) await t.move([{ id: 1, ...at(i) }]);
    await t.up();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i++) await page.mouse.move(at(i).x, at(i).y);
    await page.mouse.up();
  }
}

/**
 * Key controls must be inside the viewport, must not overlap one another, and touch controls must be
 * at least 44×44 CSS px. A reusable check: W-01 runs it at every text size, W-02 on its new buttons.
 * `selectors` lists the controls expected to be visible on this screen; `info` lists things that are
 * read, not tapped (the HUD panel, the message line): inside the viewport and clear of the controls,
 * with no size rule. With `scrolled: true` the controls are in a panel that scrolls inside itself (the
 * settlement menu on a phone): each is scrolled into view and must then fit the viewport and the size
 * rule; overlap isn't compared, since they aren't on screen together.
 */
async function expectLayoutSound(page, selectors, { info = [], scrolled = false, minTouch = 44, touch = isTouch(page) } = {}) {
  const vp = page.viewportSize();
  const boxes = [];
  if (scrolled && selectors.includes('#primaryBtn')) selectors = ['#primaryBtn', ...selectors.filter((s) => s !== '#primaryBtn')]; // P17-23: before the bars fold
  await unfold(page);
  for (const sel of [...selectors, ...info]) {
    if (sel === '#joystick' && !isTouch(page)) { // P17-15: a PC has none
      await expect(page.locator(sel), 'no stick on a PC').toBeHidden();
      continue;
    }
    const control = selectors.includes(sel);
    const l = page.locator(sel);
    await expect(l, `${sel} is shown`).toBeVisible();
    if (scrolled) await l.scrollIntoViewIfNeeded();
    const b = await l.boundingBox();
    expect(b, `${sel} has a box`).not.toBeNull();
    const where = `${sel} at ${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}×${Math.round(b.height)} in ${vp.width}×${vp.height}`;
    expect(b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= vp.width + 0.5 && b.y + b.height <= vp.height + 0.5, `${where}: inside the viewport`).toBe(true);
    if (touch && control) expect(b.width >= minTouch - 0.5 && b.height >= minTouch - 0.5, `${where}: at least ${minTouch}×${minTouch}`).toBe(true);
    boxes.push({ sel, b });
  }
  if (scrolled) return;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const [p, q] = [boxes[i].b, boxes[j].b];
      const w = Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x);
      const h = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y);
      expect(w > 0.5 && h > 0.5, `${boxes[i].sel} and ${boxes[j].sel} overlap`).toBe(false);
    }
  }
}

/**
 * Keep the message line showing while a layout is checked. A message lasts 2.5 s; on a busy test
 * machine the checks before it can take longer than that (the map-lab map draws more), so the test
 * holds it rather than racing it. Test setup only: no rule depends on how long a message stays.
 */
function holdMessage(page) {
  return page.evaluate(() => {
    window.Crownless.game.messageUntil = performance.now() + 60_000;
  });
}

/**
 * The test fixture used by every spec: it collects uncaught page errors, console errors and the
 * game's own logged errors (a frame exception is caught and logged, not thrown), and fails the test
 * if there were any.
 */
const test = base.test.extend({
  page: async ({ page }, use, testInfo) => {
    page.crownlessTouch = Boolean(testInfo.project.use.hasTouch);
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console: ${m.text()}`);
    });
    page.allowedErrors = [];
    await use(page);
    const logged = await page
      .evaluate(() => (window.Crownless?.diag?.events || []).filter((e) => e.level === 'error').map((e) => `game: ${e.msg} ${JSON.stringify(e.data || {})}`))
      .catch(() => []);
    const all = [...errors, ...logged].filter((e) => !page.allowedErrors.some((re) => re.test(e)));
    expect(all, 'no errors in the page').toEqual([]);
  },
});

/** P13-04: hit the nearest foe until the battle ends, by real input: W A S D and Space, or the stick and ATTACK (a card that pauses is closed). */
async function fightByHand(page, seconds = 75) {
  const until = Date.now() + seconds * 1000; // by time, not by presses: a step's card slows the fight while it shows (P17-07)
  const touchy = Boolean(page.crownlessTouch);
  const joy = touchy ? await page.locator('#joystick').boundingBox() : null;
  const atk = touchy ? await page.locator('#attackBtn').boundingBox() : null;
  const t = touchy ? await touch(page) : null;
  while (Date.now() < until) {
    const s = await game(page, (CL) => {
      const g = CL.game;
      const f = g.enemies.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - g.hero.x, a.y - g.hero.y) - Math.hypot(b.x - g.hero.x, b.y - g.hero.y))[0];
      return { mode: g.mode, paused: g.paused, dx: f ? f.x - g.hero.x : 0, dy: f ? f.y - g.hero.y : 0, reach: g.hero.reach || 40 };
    });
    if (s.mode !== 'battle') break;
    if (s.paused) {
      await press(page, '#tipOk'); // a step's card that pauses
      continue;
    }
    const d = Math.hypot(s.dx, s.dy);
    if (d > s.reach * 0.8) {
      if (touchy) {
        const [cx, cy] = [joy.x + joy.width / 2, joy.y + joy.height / 2];
        await t.down([{ id: 1, x: cx, y: cy }]);
        await t.move([{ id: 1, x: cx + (s.dx / d) * joy.width * 0.4, y: cy + (s.dy / d) * joy.height * 0.4 }]);
        await page.waitForTimeout(250);
        await t.up();
      } else {
        const keys = [s.dx > 8 ? 'KeyD' : s.dx < -8 ? 'KeyA' : null, s.dy > 8 ? 'KeyS' : s.dy < -8 ? 'KeyW' : null].filter(Boolean);
        for (const k of keys) await page.keyboard.down(k);
        await page.waitForTimeout(250);
        for (const k of keys) await page.keyboard.up(k);
      }
    } else if (touchy) await pressAt(page, atk.x + atk.width / 2, atk.y + atk.height / 2);
    else await page.keyboard.press('Space');
  }
}

/** P17-08: ready to ride, the witness offers to show you how to fight; said you know it (drill.spec.js plays it). */
async function knowDrill(page) {
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('I will show you how a fight goes.');
  await say(page, 'I know this. Let us ride.');
  await page.waitForFunction(() => window.Crownless.game.mode !== 'talk');
}

module.exports = {
  realmPage,
  closeSheet,
  dock,
  openSheet,
  unfold,
  openSoldiers,
  sheetPart,
  tradePart,
  sheetOpen,
  isWide,
  knowDrill,
  fightByHand,
  say,
  takeTask,
  villageMenu,
  lookAround,
  hearDriver,
  holdMessage,
  test,
  expect,
  TEST_SETTINGS,
  START_TIME,
  fixtureText,
  fixtureCampaign,
  fixtureExpect,
  prepare,
  open,
  waitMode,
  inVillage,
  game,
  isTouch,
  press,
  pressTown,
  revealTown,
  openTownPanel,
  pressAt,
  touch,
  hold,
  drag,
  canvasToPage,
  mapToPage,
  settlementOnPage,
  newGame,
  toMap,
  debug,
  expectLayoutSound,
};
