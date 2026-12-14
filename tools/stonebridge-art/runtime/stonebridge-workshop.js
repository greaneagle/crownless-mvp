/* Character studies use the live town renderers and a temporary hero appearance. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const renderers = {
    original: G.fig.figure,
    'classic-tempera-v02': root.stonebridgeClassicTempera.figureV02,
  };

  let appearance = null;
  let heroLooks = new WeakMap();

  function heroLook(base) {
    if (!appearance) return base;
    let look = heroLooks.get(base);
    if (!look) {
      look = { ...base, ...appearance, lookChosen: true };
      heroLooks.set(base,look);
    }
    return look;
  }

  function resetHero() {
    appearance = null;
    heroLooks = new WeakMap();
  }

  const startingCloth = {
    hero:'#9d533f', guard:'#4d7470', recruiter:'#536b8e', innkeeper:'#9c7d52',
    merchant:'#7b8055', elder:'#9a6f83', townsman:'#9c7d52'
  };
  const expressionMap = {
    easy:[1,2], warm:[1,0], gentle:[1,1], curious:[2,2], thoughtful:[2,2], focused:[0,2],
    grim:[2,2], wary:[1,2], sneer:[2,1], scowl:[0,2],
  };
  const shapeMap = { oval:1, round:0, tapered:1, square:2, long:1, heart:0, broad:2, chiseled:2 };
  const featureProfiles = ['balanced','heavy-brow','broad-nose','rugged'];
  const beardKinds = { clean:0, stubble:1, moustache:0, short:2, full:3, goatee:2, forked:3 };
  const standardFrame = { head:65, full:125, top:109 };
  const spriteCuts = {
    crop:'short', 'side-part':'short', fringe:'short', receding:'short',
    waves:'long', 'double-braid':'braid',
    'court-curls':'short', 'braided-crown':'braid', 'half-up':'long',
  };
  const hairstyles = ['short','long','bun','braid','tied','bald', ...Object.keys(spriteCuts)];
  const markings = ['none','none','none','freckles','brow-scar','cheek-scar','beauty-mark','sun-lines'];
  const faceShapes = Object.keys(shapeMap);
  const expressions = Object.keys(expressionMap);
  const skins = G.fig.SKINS;
  const hairs = [...G.fig.HAIRS, '#d8d4cc'];
  const eyes = G.fig.EYES;
  const startingFaces = {
    hero:      { face:'oval', expression:'easy', hairStyle:'short', skin:skins[1], hair:hairs[2], eyes:eyes[1], beardStyle:'stubble' },
    guard:     { face:'square', expression:'focused', hairStyle:'short', skin:skins[3], hair:hairs[5], eyes:eyes[0], beardStyle:'short', features:'heavy-brow' },
    recruiter: { face:'chiseled', expression:'wary', hairStyle:'tied', skin:skins[2], hair:hairs[4], eyes:eyes[2], beardStyle:'full', features:'rugged' },
    innkeeper: { face:'heart', expression:'warm', hairStyle:'bun', skin:skins[0], hair:hairs[1], eyes:eyes[1] },
    merchant:  { face:'round', expression:'thoughtful', hairStyle:'bald', skin:skins[4], hair:hairs[0], eyes:eyes[3], beardStyle:'moustache', features:'broad-nose' },
    elder:     { face:'tapered', expression:'gentle', hairStyle:'braid', skin:skins[2], hair:hairs.at(-1), eyes:eyes[2] },
    townsman:  { face:'long', expression:'curious', hairStyle:'long', skin:skins[1], hair:hairs[6], eyes:eyes[3] },
  };

  function pick(random,list) {
    return list[Math.floor(random()*list.length)];
  }

  function buildLook(values) {
    const seed = Number(values.seed) || 219;
    const female = values.figure === 'feminine';
    const base = values.role === 'hero'
      ? G.fig.heroFrom({ ...CL.campaign.character, gender: female ? 'woman' : 'man' },CL.campaign.equipment,{ campaign:CL.campaign })
      : G.fig.townLook(values.role,seed);
    const [expressionBrow,mouth] = expressionMap[values.expression];
    const f = G.fig.faceOf(`workshop:${seed}`,shapeMap[values.face]);
    const strongBrow = ['heavy-brow','rugged'].includes(values.features);
    const broadNose = values.noseShape === 'broad' ||
      (values.noseShape === 'natural' && ['broad-nose','rugged'].includes(values.features));
    const gearSlot = root.stonebridgeGear.catalog[values.headwear]?.[1];
    const look = {
      ...base, seed, female, skin:values.skin, hair:values.hair, eyes:values.eyes,
      face:{ ...f, brow:strongBrow ? 2 : expressionBrow, mouth, nose:broadNose ? 1 :
        values.noseShape === 'button' ? 0 : ['long','arched'].includes(values.noseShape) ? 2 : f.nose },
      hairStyle:spriteCuts[values.hairStyle] || values.hairStyle, lookChosen:true,
      portraitHairStyle:values.hairStyle, portraitBase:values.portraitBase, portraitMarking:values.marking,
      portraitHeadwear:values.headwear === 'none' ? null : values.headwear,
      beard:values.beardStyle === 'clean' ? null : values.hair, beardKind:beardKinds[values.beardStyle],
      dress:female && ['innkeeper','elder','merchant','townsman'].includes(values.role),
      tunic:values.dye, workshopDye:values.dye, workshopFace:values.face, workshopExpression:values.expression,
      workshopBeard:values.beardStyle, workshopFeatures:values.features, portraitRole:values.role,
      workshopEyes:values.eyeShape, workshopNose:values.noseShape, workshopLips:values.mouthShape,
      helmet:gearSlot === 'helmet' ? values.headwear : null,
      hat:gearSlot === 'hat' ? values.headwear : null,
      crown:gearSlot === 'crown',
    };
    if (base.cloak) look.cloak = values.dye;
    if (values.kit !== 'role') {
      look.weapon = values.kit === 'none' ? null : values.kit;
      look.shield = values.kit === 'spear' ? 'kite' : null;
      look.shieldBack = null;
      look.quiver = null;
      look.twoHanded = false;
    }
    return look;
  }

  const appearanceFields = [
    'seed','female','skin','hair','eyes','face','hairStyle','beard','beardKind',
    'workshopDye','workshopFace','workshopExpression','workshopBeard','workshopFeatures','portraitRole',
    'portraitHairStyle','portraitBase','portraitMarking',
    'workshopEyes','workshopNose','workshopLips',
  ];

  function heroAppearance(look) {
    const selected = Object.fromEntries(appearanceFields.map((key) => [key,look[key]]));
    selected.tunic = selected.cloak = look.workshopDye;
    return selected;
  }

  function bind() {
    const doc = root.document;
    const dialog = doc.querySelector('#character-workshop');
    const form = doc.querySelector('#workshop-form');
    const sourceStyle = doc.querySelector('#stonebridge-compare');
    const selector = (name) => form.elements.namedItem(name);
    const canvas = doc.querySelector('#workshop-canvas');
    const ctx = canvas.getContext('2d');
    const previews = doc.querySelector('#workshop-previews');
    const menuPreview = doc.querySelector('#workshop-menu-preview');
    const menuCanvas = doc.querySelector('#workshop-menu-canvas');
    const menuCtx = menuCanvas.getContext('2d');
    const partyHeadwear = doc.querySelector('#workshop-party-headwear');
    const facing = doc.querySelector('#workshop-facing');
    const view = doc.querySelector('#workshop-view');
    const motion = doc.querySelector('#workshop-motion');
    const status = doc.querySelector('#workshop-status');
    const portraitStatusElement = doc.querySelector('#workshop-portrait-status');
    const originalHint = doc.querySelector('#workshop-original-hint');
    const headwearHint = doc.querySelector('#workshop-headwear-hint');
    const faceOptions = {
      eyeShape:root.stonebridgeFaceFeatures.eyes,
      noseShape:root.stonebridgeFaceFeatures.noses,
      mouthShape:root.stonebridgeFaceFeatures.lips,
    };
    for (const [field, choices] of Object.entries(faceOptions)) {
      for (const [id,{label}] of Object.entries(choices)) selector(field).add(new Option(label,id));
    }
    for (const [id,[label]] of Object.entries(root.stonebridgeGear.catalog)) {
      selector('headwear').add(new Option(label,id));
    }
    const apply = doc.querySelector('#workshop-apply');
    const save = doc.querySelector('#workshop-png');
    let activeLook;
    let values;
    let frame = 0;
    let clock = 0;
    let portraitLook;
    let portraitFacing;
    let comparisonLook;
    let spriteFacing = facing.value;
    const portraitStatus = 'The front-facing portrait follows your character settings.';
    const spriteStatus = 'Generate uses the seed and selected role. Preview equipment is for inspection.';
    const menuView = () => view.value === 'portrait';
    const compareView = () => view.value === 'compare';
    const viewStatus = () => compareView() ? 'Both previews use the same appearance. The portrait always faces front.' :
      menuView() ? portraitStatus : spriteStatus;
    function labelPreview() {
      const role = selector('role').selectedOptions[0].text;
      canvas.setAttribute('aria-label',`${role} ${compareView() ? 'gameplay sprite' : menuView() ? 'menu portrait' : 'preview'}`);
      menuCanvas.setAttribute('aria-label',`${role} menu portrait`);
    }

    function options(field,palette,labels) {
      for (const [i, value] of palette.entries()) selector(field).add(new Option(labels[i],value));
    }
    options('skin',skins,['Fair','Light','Warm tan','Brown','Deep brown']);
    options('hair',hairs,['Dark brown','Chestnut','Light brown','Blond','Grey','Black','Auburn','Silver']);
    options('eyes',eyes,['Brown','Green','Blue','Hazel','Dark brown']);

    function read() {
      values = Object.fromEntries(new FormData(form));
      activeLook = buildLook(values);
      originalHint.hidden = compareView() || values.style !== 'original';
      headwearHint.hidden = values.headwear === 'none';
      labelPreview();
    }

    function paintComparisonPortrait(target, width, height) {
      target.clearRect(0,0,width,height);
      if (!partyHeadwear.checked) {
        return root.stonebridgeReferenceFace.menu(target,width,height,activeLook);
      }
      const gear = G.fig.heroFrom(CL.campaign.character,CL.campaign.equipment,{ campaign:CL.campaign });
      const look = { ...gear, ...heroAppearance(activeLook), stonebridgeHero:true, lookChosen:true };
      const cover = root.stonebridgePortraitRig.coveringOf(look,true);
      return root.stonebridgeReferenceFace.menu(target,width,height,look,cover);
    }

    function paint(target, width, height, timestamp, exporting = false) {
      const walking = !exporting && motion.value === 'walk';
      target.clearRect(0,0,width,height);
      if (menuView()) {
        return root.stonebridgeReferenceFace.menu(target,width,height,activeLook);
      }
      const closeUp = !exporting && view.value === 'head';
      const style = compareView() ? 'classic-tempera-v02' : values.style;
      const framing = standardFrame;
      const artScale = height / (closeUp ? framing.head : framing.full);
      const scale = artScale / G.fig.KY;
      const base = closeUp ? height * .09 + framing.top * artScale : height * .91;
      const pose = {
        face:facing.value, t:timestamp/1000, move:walking ? 1 : 0,
        walk:walking ? timestamp/130 : 0, scale, reduced:exporting || (compareView() && !walking),
      };
      renderers[style](target,width/2,base,activeLook,pose,values.role);
    }

    function portraitState(state) {
      save.disabled = Boolean(state && state !== 'ready');
      portraitStatusElement.hidden = !save.disabled;
      portraitStatusElement.textContent = state === 'error' ? 'Portrait data unavailable. Reload to try again.' :
        state === 'loading' ? 'Loading portrait layers…' : '';
    }

    root.addEventListener('stonebridge-portraits-settled', () => {
      comparisonLook = portraitLook = null;
    });

    function animate(timestamp) {
      clock = timestamp;
      const current = activeLook;
      if (!menuView() || portraitLook !== current || portraitFacing !== facing.value) {
        const state = paint(ctx,canvas.width,canvas.height,timestamp);
        if (!compareView()) portraitState(state);
        portraitLook = current;
        portraitFacing = facing.value;
      }
      if (compareView() && comparisonLook !== activeLook) {
        portraitState(paintComparisonPortrait(menuCtx,menuCanvas.width,menuCanvas.height));
        comparisonLook = activeLook;
      }
      frame = root.requestAnimationFrame(animate);
    }

    function syncView() {
      const portrait = menuView();
      const comparing = compareView();
      previews.toggleAttribute('data-compare',comparing);
      menuPreview.hidden = !comparing;
      partyHeadwear.closest('label').hidden = !comparing;
      selector('style').closest('label').hidden = comparing;
      originalHint.hidden = comparing || values.style !== 'original';
      canvas.toggleAttribute('data-portrait',portrait);
      canvas.width = portrait ? 1280 : 640;
      canvas.height = portrait ? 1000 : 500;
      portraitLook = null;
      comparisonLook = null;
      portraitState(portrait || comparing ? 'loading' : undefined);
      motion.disabled = portrait;
      if (menuView() && !facing.disabled) {
        spriteFacing = facing.value;
        facing.value = 'down';
      } else if (!menuView() && facing.disabled) {
        facing.value = spriteFacing;
      }
      facing.disabled = menuView();
      save.textContent = comparing ? 'Save comparison PNG' : portrait ? 'Save portrait PNG' : 'Save PNG';
      apply.textContent = comparing ? 'Use as my hero' : 'Use appearance in demo';
      labelPreview();
      status.textContent = viewStatus();
    }
    view.addEventListener('change',syncView);
    partyHeadwear.addEventListener('change',() => { comparisonLook = null; });

    function seedAppearance(seed, first = false) {
      const random = G.rng(seed);
      const role = selector('role').value;
      const feminine = first ? ['innkeeper','elder'].includes(role) : selector('figure').value === 'feminine';
      const preset = first ? startingFaces[role] : {};
      const figure = feminine ? 'feminine' : 'masculine';
      selector('figure').value = figure;
      selector('portraitBase').value = 'auto';
      selector('marking').value = first ? 'none' : pick(random,markings);
      selector('face').value = preset.face || pick(random,faceShapes);
      selector('expression').value = preset.expression || pick(random,expressions);
      selector('hairStyle').value = preset.hairStyle || pick(random,hairstyles);
      selector('skin').value = preset.skin || pick(random,skins);
      selector('hair').value = preset.hair || (role === 'elder' ? hairs.at(-1) : pick(random,hairs));
      selector('eyes').value = preset.eyes || pick(random,eyes);
      selector('headwear').value = ({ guard:'kettle', recruiter:'nasal', merchant:'cap', elder:'coif' })[role] || 'none';
      selector('dye').value = first ? startingCloth[role] : pick(random,Object.values(startingCloth));
      selector('features').value = preset.features || (first || feminine ? 'balanced' : pick(random,featureProfiles));
      selector('beardStyle').value = preset.beardStyle || (first || feminine ? 'clean' : pick(random,Object.keys(beardKinds)));
      selector('kit').value = 'role';
      for (const [field,choices] of Object.entries(faceOptions)) {
        selector(field).value = first ? 'natural' : pick(random,Object.keys(choices));
      }
      read();
    }

    seedAppearance(219,true);
    syncView();
    form.addEventListener('change',(event) => {
      if (event.target.name === 'seed') return;
      if (event.target.name === 'role') seedAppearance(selector('seed').valueAsNumber || 219,true);
      else {
        if (event.target.name === 'figure') selector('portraitBase').value = 'auto';
        read();
      }
    });
    form.addEventListener('submit',(event) => {
      event.preventDefault();
      seedAppearance(selector('seed').valueAsNumber || 219);
      status.textContent = `Generated appearance from seed ${selector('seed').value}.`;
    });
    doc.querySelector('#workshop-random').addEventListener('click',() => {
      selector('seed').value = String(root.crypto.getRandomValues(new Uint32Array(1))[0] % 9999999 + 1);
      form.requestSubmit();
    });
    let started = false;
    doc.querySelector('#workshop-open').addEventListener('click',() => {
      if (!started && [...selector('style').options].some(option => option.value === sourceStyle.value)) {
        selector('style').value = sourceStyle.value;
        read();
      }
      started = true;
      comparisonLook = portraitLook = null;
      status.textContent = viewStatus();
      apply.disabled = CL.game.mode !== 'town' || CL.campaign?.world?.location !== 'stonebridge';
      dialog.showModal();
      frame = root.requestAnimationFrame(animate);
    });
    doc.querySelector('#workshop-close').addEventListener('click',() => dialog.close());
    dialog.addEventListener('close',() => root.cancelAnimationFrame(frame));
    apply.addEventListener('click',() => {
      appearance = heroAppearance(activeLook);
      heroLooks = new WeakMap();
      sourceStyle.value = compareView() || menuView() ? 'classic-tempera-v02' : values.style;
      sourceStyle.dispatchEvent(new Event('change'));
      dialog.close();
      if (menuView() || compareView()) CL.ui.openSheet();
    });
    save.addEventListener('click',() => {
      const portrait = menuView();
      const comparing = compareView();
      const exportCanvas = doc.createElement('canvas');
      const width = comparing ? 1024 : portrait ? 1280 : 640;
      const height = comparing ? 800 : portrait ? 1000 : 500;
      exportCanvas.width = comparing ? width*2 : width;
      exportCanvas.height = height;
      const exportCtx = exportCanvas.getContext('2d');
      paint(exportCtx,width,height,clock,true);
      if (comparing) {
        exportCtx.translate(width,0);
        paintComparisonPortrait(exportCtx,width,height);
      }
      const link = doc.createElement('a');
      link.download = `crownless-${values.role}-${values.seed}${comparing ? '-comparison' : portrait ? '-portrait' : ''}.png`;
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
      status.textContent = comparing ? 'Saved both previews as a PNG.' :
        portrait ? 'Saved the menu portrait as a PNG.' : 'Saved a full-figure PNG of this view.';
    });
  }

  root.stonebridgeWorkshop = {
    bind, heroLook, resetHero,
    renderer: (style) => renderers[style] || G.fig.figure,
  };
})(window);
