/* Campaign navigation and the return to a paused battle. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const $ = (selector) => document.querySelector(selector);
  const dockScreens = new Set(['settlement', 'company', 'hero', 'roster', 'character', 'trade', 'contracts', 'accounts', 'detachments', 'journal', 'realm', 'talk', 'saves']);
  const tabForMode = { settlement: 'town', map: 'road', roster: 'company', character: 'hero', realm: 'journal' };
  let overviewSource = null;

  function update() {
    const g = CL.game;
    const dock = $('#campaignDock');
    const onBattle = g.mode === 'battle' && g.paused;
    const idle = g.mode === 'map' && !g.travel && !g.waiting && !g.waitPlan;
    const canNavigate = dockScreens.has(g.mode)
      && (g.mode !== 'talk' || (CL.campaign?.world?.location && (!g.talk?.conv || g.talk.conv.services)))
      && (g.mode !== 'saves' || g.savesReturn !== 'title');
    const visible = Boolean(CL.campaign?.character && (onBattle || idle || canNavigate));
    if (dock.classList.contains('hidden') === visible) dock.classList.toggle('hidden', !visible);
    if (!visible) return;

    const battle = onBattle || g.menuBattle;
    const current = tabForMode[g.mode] || g.mode;
    if (dock.dataset.current === current && dock.dataset.location === (CL.campaign.world.location || '') && dock.dataset.battle === String(Boolean(battle))) return;
    dock.dataset.current = current;
    dock.dataset.location = CL.campaign.world.location || '';
    dock.dataset.battle = String(Boolean(battle));
    for (const button of dock.querySelectorAll('button')) {
      const action = button.dataset.dock;
      button.classList.toggle('hidden', battle ? action === 'town' || action === 'road' : action === 'battle');
      button.disabled = action === 'town' && !CL.campaign.world.location;
      if (action === current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  }

  function go(action) {
    const g = CL.game;
    if (!CL.campaign?.character) return;
    if (action === 'battle') {
      if (g.menuBattle) {
        g.menuBattle = false;
        overviewSource = null;
        CL.ui.changeMode('battle');
      }
      return;
    }
    if (action === 'town' || action === 'road') {
      if (g.mode === 'battle' || g.menuBattle) return;
      if (action === 'town') {
        if (!CL.campaign.world.location) return;
        overviewSource = null;
        g.placeMode = 'settlement';
        if (g.mode !== 'settlement') CL.ui.changeMode('settlement');
        CL.ui.openTownPage('home');
      } else if (CL.campaign.world.location) {
        CL.world.leaveSettlement();
      } else if (g.mode !== 'map') {
        CL.ui.changeMode('map');
      }
      return;
    }
    if (g.mode === 'battle') {
      if (!g.paused) return;
      g.menuBattle = true;
    }
    if (!['company', 'hero', 'roster'].includes(g.mode)) overviewSource = g.mode;
    if (action === 'journal') CL.ui.openJournal();
    else if (g.mode !== action) CL.ui.changeMode(action);
  }

  function back() {
    const g = CL.game;
    if (g.mode === 'roster') return CL.ui.changeMode('company');
    if (g.menuBattle) return go('battle');
    const source = overviewSource;
    overviewSource = null;
    if (source && dockScreens.has(source) && !['company', 'hero', 'roster'].includes(source)) return CL.ui.changeMode(source);
    if (CL.campaign.world.location) CL.town.backToPlace();
    else CL.ui.changeMode('map');
  }

  function bind() {
    $('#campaignDock').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-dock]');
      if (button) go(button.dataset.dock);
    });
  }

  CL.menuNav = { bind, update, go, back };
})(typeof window !== 'undefined' ? window : globalThis);
