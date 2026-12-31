/* Crownless boot and main loop. Must load last. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const { diag } = CL;

  // P9-07: the content packs turned on are applied first, before anything reads the content. With
  // none on (most games) the game starts at once; with some, it waits for IndexedDB.
  if (CL.packs.onIds().length) CL.packs.boot().then(letters, (e) => {
    diag.log('error', 'Packs failed at boot', { error: String(e) });
    letters();
  });
  else letters();

  // P17-14: the first screen opens in the game's own lettering, so no text moves when it arrives. The page
  // asks for it before the scripts, so it is nearly always here; a slow connection waits FONT_WAIT ms at most.
  function letters() {
    const FONT_WAIT = 2500;
    const fonts = root.document.fonts;
    const { title, reading } = CL.settings.FACES;
    const wanted = [`bold 16px ${title}`, `16px ${reading}`, `bold 16px ${reading}`];
    if (!fonts?.load || wanted.every((f) => fonts.check(f))) return start();
    let begun = false;
    const go = () => {
      if (begun) return;
      begun = true;
      start();
    };
    setTimeout(go, FONT_WAIT);
    Promise.all(wanted.map((f) => fonts.load(f))).then(go, go);
  }

  function start() {
    CL.content.init();
    CL.settings.load(); // device settings: volumes, battle size, effects
    CL.audio.bind();
    CL.worlds.forget(); // P11-02: the retired world chooser's choice, if a browser still keeps one
    CL.campaign = CL.save.load();
    // P9-08: the save belongs to another world: this build plays one (P10-02), so it is kept untouched.
    const there = CL.save.elsewhere;
    if (there) CL.save.notice = `Your save belongs to ${CL.worlds.name(there)}, which this build doesn't play. It has been kept safe and nothing will overwrite it.`;
    CL.save.bindTabs();
    CL.gfx.ui.installIcons(); // P10-G5: the stat and goods icons, drawn as vectors in one place

    CL.ui.$('#stage').dataset.dev = CL.dev ? 'on' : 'off';
    root.addEventListener('resize', () => {
      CL.render.fit(); // P17-23: the view first, then what is measured on it
      CL.ui.arrange(); // P17-22
      CL.ui.fitHud();
    });
    // The HUD re-fits whenever its panels change size, not only on a window resize: a button's text
    // changing ("Wait" → "Stop waiting") or a new text size (W-01) would otherwise let the top-left
    // panel run under the buttons.
    if (root.ResizeObserver) {
      let queued = false; // fitting changes the panel being watched, so wait a frame (no observer loop)
      const hud = new root.ResizeObserver(() => {
        if (queued) return;
        queued = true;
        root.requestAnimationFrame(() => {
          queued = false;
          CL.ui.fitHud();
        });
      });
      for (const id of ['#topLeft', '#topRight']) hud.observe(CL.ui.$(id));
      new root.ResizeObserver(() => CL.ui.placeMessage()).observe(CL.ui.$('#ordersPanel')); // P17-26: opened, shut or resized
    }
    CL.ui.$('#overlay').addEventListener('scroll', CL.wide.onScroll, { capture: true, passive: true }); // P17-23
    const canvas = CL.ui.$('#game');
    CL.render.init(canvas);
    CL.input.bind(canvas);
    CL.keys.bind(); // P17-24
    CL.debugTools.bind();
    CL.ui.bindSettings();
    CL.ui.bindHelp();
    CL.fullscreen.bind();
    CL.menuNav.bind();
    // Every button gives a small click (rate-limited; silent until audio is unlocked by this very tap).
    root.document.addEventListener('click', (e) => e.target.closest?.('button') && CL.audio.play('select', 0.6), true);

    let last = performance.now();
    function loop(ts) {
      try {
        const dt = (ts - last) / 1000;
        last = ts;
        // The Art gallery (Debug panel) runs instead of the game while open: nothing of the real
        // campaign updates, travels, autosaves or draws until it is closed (js/gfx/viewer.js).
        if (CL.artGallery?.active) {
          CL.artGallery.frame(dt);
          requestAnimationFrame(loop);
          return;
        }
        if (CL.loading.active()) {
          CL.loading.frame(); // P16-09: the map and the faces made ready; the game waits behind the cover
          requestAnimationFrame(loop);
          return;
        }
        const P = CL.perf;
        P.frameStart(dt); // P16-00: Debug → Performance's scene, if one runs (the marks below cost nothing otherwise)
        const t0 = performance.now();
        P.begin('sim');
        // P17-02: a first lesson all but stops the fight until you act on it. P17-24: slower fights, a setting (never what a test measures).
        CL.combat.update(CL.tips.pace(dt) * (P.running() || CL.game.practice ? 1 : CL.settings.battlePace()));
        CL.world.update(dt);
        CL.mapView.update(dt); // the map camera follows the party (W-02)
        CL.debugTools.stressFrame(dt); // the Debug panel's map stress test, if running (W-07)
        CL.town.update(dt);
        P.end('sim');
        const t1 = performance.now();
        P.begin('draw');
        CL.render.draw();
        CL.menuNav.update();
        CL.wide.settle(); // P17-23
        CL.tips.tick(ts); // situation tips (low food, points to spend, wounded)
        if (CL.gfx.worldmap.variantOf() === 'weathered') CL.gfx.mapLandscape.idle(CL.game.mode, performance.now() - t0, CL.render.backingScale(), dt * 1000); // P16-06: map tiles before they are needed
        CL.loading.idle(CL.game.mode); // P16-09: the faces still to paint
        P.end('draw');
        const t2 = performance.now();
        P.frameEnd(dt, t1 - t0, t2 - t1);
        // Frame timing for the diagnostics panel (smoothed), and a stress battle's tally.
        diag.simMs = diag.simMs * 0.95 + (t1 - t0) * 0.05;
        diag.drawMs = diag.drawMs * 0.95 + (t2 - t1) * 0.05;
        if (CL.game.mode === 'map') CL.mapView.testFrame(t1 - t0, t2 - t1, dt); // the Debug panel's map test, if running
        const ft = CL.game.mode === 'battle' && !CL.game.paused && !CL.game.overview && CL.game.t > 1 ? CL.game.frameTally : null;
        if (ft) {
          ft.frames++;
          ft.ms += dt * 1000;
        }
        const p = CL.game.mode === 'battle' && !CL.game.paused ? CL.game.practice : null;
        if (p) {
          p.frames++;
          p.sim += t1 - t0;
          p.draw += t2 - t1;
          if (CL.game.t > 1) {
            p.worst = Math.max(p.worst, dt * 1000); // from the second second: not the frame that set the battle up (P9-B1)
            // P11-00: each frame's time and its update and draw, for the percentiles.
            p.frameList?.push(dt * 1000);
            p.simList?.push(t1 - t0);
            p.drawList?.push(t2 - t1);
          }
          const g = CL.game;
          const live = (l) => l.reduce((n, u) => n + (u.alive ? 1 : 0), 0);
          p.peak = Math.max(p.peak, (g.hero.alive ? 1 : 0) + live(g.allies) + live(g.enemies));
        }
        CL.debugTools.benchFrame(); // the Debug panel's battle benchmark, if running (P9-B1)
        diag.frames++;
        if (ts - diag.lastFps > 1000) {
          diag.fps = Math.round((diag.frames * 1000) / (ts - diag.lastFps));
          diag.frames = 0;
          diag.lastFps = ts;
          if (CL.ui.isDebugOpen()) CL.ui.renderDebug();
        }
      } catch (e) {
        diag.log('error', 'Frame exception', { message: String(e), stack: e.stack });
      }
      requestAnimationFrame(loop);
    }

    CL.ui.changeMode('title');
    if (CL.save.notice) CL.ui.message(CL.save.notice);
    if (CL.packs.problems().length) CL.ui.message(`A pack was left out: ${CL.packs.problems()[0]} (Settings lists your packs).`); // P9-07
    diag.log('info', 'Crownless booted', { build: CL.BUILD });
    requestAnimationFrame(loop);
  }
})(typeof window !== 'undefined' ? window : globalThis);
