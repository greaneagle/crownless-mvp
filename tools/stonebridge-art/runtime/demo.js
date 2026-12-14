/* Reference-scene setup. The game loop and the campaign's actual rules come from Crownless. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const doc = root.document;
  const artwork = root.stonebridgeArtwork;
  const q = id => doc.getElementById(id);

  function useMemory() {
    const values = new Map();
    CL.storage.use({
      name: 'Stonebridge lab memory',
      get: key => values.get(key) ?? null,
      set: (key, value) => values.set(key, value),
      remove: key => values.delete(key),
    });
  }

  function openStonebridge() {
    const place = CL.content.get('settlements', 'stonebridge');
    CL.campaign = CL.save.starter('farmhand', 'valedorn', { plain: true });
    CL.campaign.character = CL.character.create({ name: 'Adventurer', origin: 'farmhand' });
    Object.assign(CL.campaign.world, { x: place.mapX, y: place.mapY, location: 'stonebridge' });
    CL.campaign.day = 9 / 24;
    CL.town.enter('stonebridge');
  }

  function paintedPortrait(look) {
    return root.stonebridgeArt.style === 'classic-tempera-v02' &&
      (look.stonebridgeHero || look.stonebridgeDialogue || look.stonebridgeParty);
  }

  function bindFaceStudy() {
    const dialog = q('face-study');
    const canvas = q('face-study-canvas');
    const status = q('face-study-status');
    function preview() {
      if (!dialog.open) return;
      const state = artwork.prepare([['reference', 'hero']]);
      status.textContent = state === 'error' ? 'Portrait data unavailable. Reload to try again.' :
        state === 'loading' ? 'Loading the vector study…' : '';
      if (state !== 'ready') return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      root.stonebridgeReferenceFace.portrait(ctx, canvas.width, canvas.height);
    }
    q('face-study-open').addEventListener('click', () => {
      dialog.showModal();
      preview();
    });
    q('face-study-close').addEventListener('click', () => dialog.close());
    root.addEventListener('stonebridge-portraits-settled', preview);
  }

  function start() {
    const art = root.stonebridgeArt;
    const figures = q('stonebridge-compare');
    const landscape = q('stonebridge-environment');
    const setFigures = () => { art.style = figures.value; };
    const setLandscape = () => { art.enabled = landscape.value === 'weathered'; };
    figures.addEventListener('change', setFigures);
    landscape.addEventListener('change', setLandscape);
    setFigures();
    setLandscape();
    CL.tips.check = () => null;
    openStonebridge();
    root.bindStonebridgeZoom();
    root.stonebridgeWorkshop.bind();
    bindFaceStudy();
    q('stonebridge-return').addEventListener('click', () => {
      root.stonebridgeWorkshop.resetHero();
      openStonebridge();
    });
  }

  root.stonebridgeDemo = {
    start, useMemory, paintedPortrait,
    portraitRevision: look => paintedPortrait(look) ? artwork.revision() : 'original',
  };
})(window);
