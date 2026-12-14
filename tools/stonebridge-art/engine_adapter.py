"""Adapt an isolated copy of the Crownless engine for the Stonebridge reference scene."""

def edit(source, old, new, count=1):
    if source.count(old) != count:
        raise ValueError(f"Expected {count} occurrences of {old!r}, found {source.count(old)}")
    return source.replace(old, new)

def town_renderer(source):
    source = edit(source, '    if (n.weapon) {', '''    if (n.hat && root.stonebridgeArt.style === 'classic-tempera-v02') L.hat = n.hat;
    if (n.weapon) {''')
    source = edit(source, 'const hub = t.hub;\n    const C = culture(hub);', '''
    const hub = t.hub;
    const art = hub.id === 'stonebridge' && root.stonebridgeArt.enabled ? root.stonebridgeArt : null;
    const variant = art ? ':weathered' : '';
    const paintGround = (c) => art ? art.withPalette(() => art.ground(c, hub, storyGround)) : ground(c, hub);
    const style = hub.id === 'stonebridge' ? root.stonebridgeArt.style : 'original';
    const paintFigure = root.stonebridgeWorkshop.renderer(style);
    const C = culture(hub);'''.lstrip())
    source = edit(source, "`town-ground:${hub.id}${story(hub) ? ':sb' : ''}`", "`town-ground:${hub.id}${story(hub) ? ':sb' : ''}${variant}`")
    source = edit(source, '(c) => ground(c, hub)), 0, 0, 960, 540);\n    else ground(ctx, hub);',
                  'paintGround), 0, 0, 960, 540);\n    else paintGround(ctx);')
    source = edit(source, 'const b = specOf(o, idx, C);', 'const b = specOf(o, idx, C);\n        if (art) Object.assign(b, art.buildingColors(b), { weathered: true });')
    source = edit(source, 'const paint = (c, at) => {', 'const paintBuilding = (c, at) => {')
    source = edit(source, 'trimmings(c, { ...b, banner: false }, C.realm, at);\n            return;',
                  'trimmings(c, { ...b, banner: false }, C.realm, at);\n            if (art) art.frontDressing(c, b, o.look);\n            return;')
    source = edit(source, "const lit = night > 0.3 ? 'n' : 'd';",
                  "const paint = (c, at) => art ? art.withPalette(() => paintBuilding(c, at)) : paintBuilding(c, at);\n        const lit = night > 0.3 ? 'n' : 'd';")
    source = edit(source, "${idx}:${lit}${C.story ? ':sb' : ''}`", "${idx}:${lit}${C.story ? ':sb' : ''}${variant}`")
    source = edit(source, 'items.push([o.y + o.h, () => kit.stall(ctx, o.x + o.w / 2, o.y + o.h, s, awnings[C.culture] || PAL.crimson)]);',
                  '''const drawStall = () => kit.stall(ctx, o.x + o.w / 2, o.y + o.h, s, art ? '#566d82' : awnings[C.culture] || PAL.crimson, art ? ['#ab8c50', '#965a45', '#777f48'] : undefined, Boolean(art));
        items.push([o.y + o.h, () => art ? art.withPalette(drawStall) : drawStall()]);''')
    source = edit(source, "else if (o.look === 'well') items.push([o.y + o.r * 0.5, () => (C.story ? G.story : G).well(ctx, o.x, o.y + o.r * 0.6, o.r / 15)]);",
                  """else if (o.look === 'well') {
        const drawWell = () => (C.story ? G.story : G).well(ctx, o.x, o.y + o.r * 0.6, o.r / 15);
        items.push([o.y + o.r * 0.5, () => art ? art.withPalette(drawWell) : drawWell()]);
      }""")
    source = edit(source, "if (o.look === 'tree') items.push([o.y + o.r * 0.5, () => G.story.tree",
                  """if (o.look === 'tree' && art) {
          const scale = (o.r / 20) * 1.25;
          items.push([o.y + o.r * 0.5, () => {
            const x = o.x;
            const y = o.y + o.r * 0.5;
            if (opts.k && root.document) {
              const stamp = G.cached(`stonebridge-tree:${seed}`, opts.k, 78, 74, 39, 67, (c) => art.tree(c, 0, 0, scale, seed));
              ctx.drawImage(stamp, x - 39, y - 67, 78, 74);
            } else art.tree(ctx, x, y, scale, seed);
          }]);
        } else if (o.look === 'tree') items.push([o.y + o.r * 0.5, () => G.story.tree""")
    source = edit(source, 'G.fig.figure(ctx, n.x, n.y + 4,', 'paintFigure(ctx, n.x, n.y + 4,')
    source = edit(source, 'G.fig.figure(ctx, h.x, h.y + 5, heroInTown(),',
                  "paintFigure(ctx, h.x, h.y + 5, hub.id === 'stonebridge' ? root.stonebridgeWorkshop.heroLook(heroInTown()) : heroInTown(),")
    source = edit(source, 't: time + (n.x % 7), scale: C.story ? STORY_FIG : 1 })]);', 't: time + (n.x % 7), scale: C.story ? STORY_FIG : 1 }, n.role)]);')
    source = edit(source, 'scale: C.story ? STORY_FIG * 1.04 : 1.05 });', "scale: C.story ? STORY_FIG * 1.04 : 1.05 }, 'hero');")
    source = edit(source, 'function labels(ctx, t, hub, opts) {',
                  """function labels(ctx, t, hub, opts) {
    const artStyle = hub.id === 'stonebridge' ? root.stonebridgeArt.style : '';
    const labelOffset = artStyle === 'classic-tempera-v02' ? 6 : 0;""")
    source = edit(source, 'story(hub) ? n.y - 52 : n.y + 22', 'story(hub) ? n.y - 52 - labelOffset : n.y + 22')
    source = edit(source, "n.x, n.y - 58, '#ffe7a8'", "n.x, n.y - 58 - labelOffset, '#ffe7a8'")
    return source

def town_hubs(source):
    return edit(source, "          name: 'Elder Maren',", "          name: 'Elder Maren',\n          hat: 'coif',")


def story_renderer(source):
    source = edit(source, 'function cover(ctx, pts, x, y, w, h, color, kind) {', 'function cover(ctx, pts, x, y, w, h, color, kind, weathered = false) {')
    source = edit(source, 'const dark = tone(color, -0.2);', '''if (weathered) {
      root.stonebridgeArt.paintRoof(ctx, x, y, w, h, color, kind);
      ctx.restore();
      return;
    }
    const dark = tone(color, -0.2);''')
    source = edit(source, 'roof, roofKind);', 'roof, roofKind, b.weathered);', 2)
    source = edit(source, "d + 8, roof, 'thatch');", "d + 8, roof, 'thatch', b.weathered);")
    source = edit(source, 'const over = 5;', 'const over = b.weathered ? 7 : 5;')
    source = edit(source, "ctx.fillStyle = 'rgba(70,50,30,0.12)';",
                  """if (b.weathered && !stone) root.stonebridgeArt.ageWall(ctx, L, T, w, h - base, b.seed);
    ctx.fillStyle = 'rgba(70,50,30,0.12)';""")
    source = edit(source, 'rect(ctx, xx + 0.7, yy + 0.7, sw - 1.4, step - 1.4, tone(color, k), 0.75, 1.6);',
                  '''if (SPAL.stone === '#aba18a') {
          const a = hash(seed + row * 37, i * 7) - 0.5;
          poly(ctx, [xx+1,yy+1.5+a, xx+sw-2,yy+.8-a, xx+sw-.7,yy+step-1.6,
            xx+2,yy+step-.8, xx+.5,yy+step*.6], tone(color, k * 2), 0.65);
        } else rect(ctx, xx + 0.7, yy + 0.7, sw - 1.4, step - 1.4, tone(color, k), 0.75, 1.6);''')
    # Slightly offset individual pavers while keeping the square's original footprint.
    source = edit(source, 'const r0 = r - step * 0.42;\n        const r1 = r + step * 0.42;',
                  '''const worn = SPAL.stone === '#aba18a';
        const edge = worn ? (hash(ring * 83 + 17, i * 5) - 0.5) * 2.7 : 0;
        const r0 = r - step * 0.42 + edge;
        const r1 = r + step * 0.42 + edge * 0.55;''')
    source = edit(source, 'tone(color, tn);', 'tone(color, tn * (worn ? 2.15 : 1));')
    source = edit(source, "goods = ['#d9b04f', '#b84d3a', '#7fa055']) {", "goods = ['#d9b04f', '#b84d3a', '#7fa055'], weathered = false) {")
    source = edit(source, 'line(ctx, [-23, -44, 23, -44], INK, 1.4);', '''line(ctx, [-23, -44, 23, -44], INK, 1.4);
    if (weathered) {
      for (let i = 0; i < 21; i++) {
        const xx = -20 + hash(47, i) * 40;
        const yy = -42.5 + hash(58, i) * 11;
        line(ctx, [xx, yy, xx + 1.3, yy + .6, xx + 2.4, yy + .4], i % 2 ? '#f0d7ab65' : '#42332275', .48);
      }
      for (let i = 0; i < 13; i++) {
        const xx = -21 + hash(51, i) * 43;
        const yy = -12 + hash(97, i) * 9;
        line(ctx, [xx, yy, xx + 2.9, yy - .3], '#4c372780', .54);
      }
    }''')
    return source

def figures(source):
    source = edit(source, '  function headFront(ctx, L, F, back, P) {',
                  """  function temperaPaint(ctx, L, color, surface) {
    return L.temperaRole
      ? root.stonebridgeClassicTempera.pigment(ctx, L, color, surface)
      : color;
  }

  function headFront(ctx, L, F, back, P) {""")
    source = edit(source, 'Q${-rx + 2} -66 ${-rx} -75Z`, skin);',
                  "Q${-rx + 2} -66 ${-rx} -75Z`, temperaPaint(ctx, L, skin, 'face'));")
    source = edit(source, 'sh(ctx, outline, skin);', "sh(ctx, outline, temperaPaint(ctx, L, skin, 'face'));")
    source = edit(source, '    ctx.translate(0, -NECK);',
                  """    ctx.translate(0, -NECK);
    if (L.temperaRole && root.stonebridgeClassicTempera.head(ctx, L, F, face, P)) {
      ctx.restore();
      return;
    }""")
    source = edit(source, 'return { R, coat, sleeve, a, trim: R ? R.trim : tone(coat, 0.35) };',
                  """if (L.temperaTabard && R) return { R, coat: L.temperaTabard, sleeve: '#9da39a', a, trim: '#cfb183' };
    if (L.temperaRole && L.workshopDye && R) return { R, coat: L.workshopDye, sleeve, a, trim: R.trim };
    return { R, coat, sleeve, a, trim: R ? R.trim : tone(coat, 0.35) };""")
    source = edit(source, 'sh(ctx, `M-8 ${top} Q-15', 'const coatPath = `M-8 ${top} Q-15')
    source = edit(source, 'Q0 ${top + 6} -8 ${top}Z`, C.coat);',
                  """Q0 ${top + 6} -8 ${top}Z`;
    const outline = root.stonebridgeClassicTempera.coatCut(L, coatPath, false, top, bottom, dress);
    sh(ctx, outline, temperaPaint(ctx, L, C.coat, 'cloth'), LINE);
""")
    source = edit(source, 'sh(ctx, `M-5 ${top} Q-13', 'const coatPath = `M-5 ${top} Q-13')
    source = edit(source, 'Q1 -57 -5 ${top}Z`, C.coat);',
                  """Q1 -57 -5 ${top}Z`;
    const outline = root.stonebridgeClassicTempera.coatCut(L, coatPath, true, top, bottom, dress);
    sh(ctx, outline, temperaPaint(ctx, L, C.coat, 'cloth'), LINE);
""")
    source = edit(source, "    if (a === 'fur' || L.fur) for (const x of [-11, 0, 11])",
                  "    if (L.temperaRole && L.temperaRole !== 'hero') root.stonebridgeClassicTempera.costume(ctx, L, false, back, dress);\n    if (a === 'fur' || L.fur) for (const x of [-11, 0, 11])")
    source = edit(source, "    if (a === 'fur' || L.fur) for (const x of [-7, 3])",
                  "    if (L.temperaRole && L.temperaRole !== 'hero') root.stonebridgeClassicTempera.costume(ctx, L, true, false, dress);\n    if (a === 'fur' || L.fur) for (const x of [-7, 3])")
    source = edit(source, 'sh(ctx, dome(false), steel);', "sh(ctx, dome(false), temperaPaint(ctx, L, steel, 'steel'));")
    source = edit(source, "sh(ctx, dome(k !== 'spangen'), steel);",
                  "sh(ctx, dome(k !== 'spangen'), temperaPaint(ctx, L, steel, 'steel'));")
    source = edit(source, 'L6 -24 L9 -55Z`, L.cloak);', "L6 -24 L9 -55Z`, temperaPaint(ctx, L, L.cloak, 'cloak'));")
    source = edit(source, 'Q14 -59 10 -62Z`, L.cloak);', "Q14 -59 10 -62Z`, temperaPaint(ctx, L, L.cloak, 'cloak'));")
    source = edit(source, 'Q-17 -58 -11 -62Z`, L.cloak);', "Q-17 -58 -11 -62Z`, temperaPaint(ctx, L, L.cloak, 'cloak'));")
    source = edit(source, "      ov(ctx, 6, -55, 3, 3, PAL.gold, 1.1);\n    }\n  }",
                  """      ov(ctx, 6, -55, 3, 3, PAL.gold, 1.1);
    }
    if (L.temperaRole && L.temperaRole === 'hero') {
      root.stonebridgeClassicTempera.costume(ctx, L, face === 'left' || face === 'right', face === 'up', false);
    }
  }""")
    return source

def battle_renderer(source):
    source = edit(source, '    const horse = mounted(u) && (u.mount || L.mount);', """    const classic = root.stonebridgeArt.style === 'classic-tempera-v02';
    const render = classic ? root.stonebridgeClassicTempera.figureV02 : G.fig.figure;
    const hero = u.role === 'hero';
    if (hero) L = root.stonebridgeWorkshop.heroLook(L);
    const role = hero ? 'hero' : undefined;
    const horse = mounted(u) && (u.mount || L.mount);""")
    source = edit(source, 'G.fig.figure(ctx, 0, 0, L, { ...P, face: sideFace, mounted: true })', 'render(ctx, 0, 0, L, { ...P, face: sideFace, mounted: true }, role)')
    source = edit(source, '} else G.fig.figure(ctx, 0, 0, L, P);', '} else render(ctx, 0, 0, L, P, role);')
    return edit(source, 'const key = `u:${L.key}|', 'const key = `u:${root.stonebridgeArt.style === "classic-tempera-v02" ? "v02:" : ""}${L.key}|')

def art_ui(source):
    source = edit(source, '    G.fig.bust(ctx, L, { helm });', """    const painted = root.stonebridgeDemo.paintedPortrait(L);
    const cover = painted && helm ? root.stonebridgePortraitRig.coveringOf(L, true) : null;
    const state = painted ? root.stonebridgePortraitRig.paint(ctx, 100, 100, L, cover) : 'original';
    if (state !== 'ready') G.fig.bust(ctx, L, { helm });""")
    source = edit(source, '`p|${lookKey(L)}|${opts?.helm ?? 1}`',
                  '`p|${lookKey(L)}|${opts?.helm ?? 1}|${opts?.back ?? 1}|${root.stonebridgeDemo.portraitRevision(L)}`')
    return edit(source, 'return { ...G.fig.heroFrom(ch, kit, ctx) };',
                """const look = { ...G.fig.heroFrom(ch, kit, ctx), stonebridgeHero:true };
    return root.stonebridgeWorkshop.heroLook(look);""")

def menus(source):
    source = edit(source, "if (L) img.src = CL.gfx.ui.portraitUrl(L, 72, { helm: false });", """if (L) {
      const detailed = root.stonebridgeDemo.paintedPortrait({stonebridgeDialogue:true});
      img.classList.toggle('stonebridge-dialogue-portrait',detailed);
      img.src = CL.gfx.ui.portraitUrl({ ...L,stonebridgeDialogue:detailed, dialogueRole:n.role || cast.role },
        detailed ? 144 : 72,{ helm:detailed });
    }""")
    source = edit(source, "  function companionPic(id) {", "  function companionPic(id, equipment) {")
    source = edit(source, "CL.gfx.ui.portraitUrl(CL.gfx.fig.companionLook(id, companySide()), 64)",
                  "CL.gfx.ui.portraitUrl({ ...CL.gfx.fig.companionLook(id, companySide(), equipment),stonebridgeParty:true },64)")
    source = edit(source, "companionPic(m.id),", "companionPic(m.id, m.equipment),")
    source = edit(source, "CL.gfx.ui.portraitUrl(CL.gfx.ui.soldierLook(s, companySide()), 64)",
                  "CL.gfx.ui.portraitUrl({ ...CL.gfx.ui.soldierLook(s, companySide()),stonebridgeParty:true,portraitRole:'guard' },64)")
    source = edit(source, "CL.gfx.ui.portraitUrl(CL.gfx.ui.lordLook(c, pid), 64, { helm: false })",
                  "CL.gfx.ui.portraitUrl({ ...CL.gfx.ui.lordLook(c, pid),stonebridgeParty:true },64,{ helm:root.stonebridgeArt.style === 'classic-tempera-v02' })")
    source = edit(source, "  function openSheet() {", '''  root.addEventListener('stonebridge-portraits-settled', () => {
    if (CL.game.mode === 'talk' && CL.game.talk?.npc) talkPortrait(CL.game.talk.npc);
    if (CL.game.mode === 'character') renderSheet();
    if (CL.game.mode === 'create') renderCreator();
  });

  function openSheet() {''')
    source = edit(source, "    const k = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));\n    for (const [cv, w, h, paint] of [",
                  """    const k = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));
    const classic = root.stonebridgeArt.style === 'classic-tempera-v02';
    const size = classic ? 168 : 120;
    face.classList.toggle('stonebridge-editor-portrait',classic);
    for (const [cv, w, h, paint] of [""")
    source = edit(source, "[face, 120, 120, (x) => CL.gfx.ui.portrait(x, 0, 0, 120, L, { helm: gear })],",
                  "[face, size, size, (x) => CL.gfx.ui.portrait(x, 0, 0, size, { ...L,stonebridgeHero:true }, { helm: gear })],")
    source = edit(source, "[body, 80, 120, (x) => CL.gfx.ui.figure(x, 80, 120, gear ? L : { ...L, helmet: null, hat: null })],",
                  """[body, 80, 120, (x) => {
        const look = gear ? L : { ...L,helmet:null,hat:null };
        CL.gfx.ui.figure(x,80,120,classic ? root.stonebridgeClassicTempera.lookOf(look,'hero','classic-tempera-v02') : look);
      }],""")
    source = edit(source, "    drawLook(face, body, L, gear);",
                  "    drawLook(face, body, idPrefix === 'sheet' ? root.stonebridgeWorkshop.heroLook(L) : L, gear);")
    source = edit(source, "        look: ch.look,\n        gender: ch.gender,",
                  "        look: root.stonebridgeWorkshop.heroLook(CL.character.lookOf(ch)),\n        gender: ch.gender,")
    source = edit(source, "            CL.character.setLook(look, c);", """            root.stonebridgeWorkshop.resetHero();
            CL.character.setLook(look, c);""")
    source = edit(source, """    const portrait = CL.gfx.ui.canvas(64, 80, (x) => {
      CL.gfx.ui.portrait(x, -8, 0, 80, heroL);
    });
    portrait.className = 'heroPortrait';""", """    const detailed = root.stonebridgeArt.style === 'classic-tempera-v02';
    const portrait = detailed
      ? CL.gfx.ui.canvas(192,192,(x) => CL.gfx.ui.portrait(x,0,0,192,heroL,{ back:false }))
      : CL.gfx.ui.canvas(64,80,(x) => CL.gfx.ui.portrait(x,-8,0,80,heroL));
    portrait.className = detailed ? 'heroPortrait stonebridge-party-portrait' : 'heroPortrait';
    if (detailed) {
      portrait.style.width = '';
      portrait.style.height = '';
    }
    portrait.setAttribute('role','img');
    portrait.setAttribute('aria-label',`Portrait of ${ch.name}`);""")
    return source

def main(source):
    source = edit(source, "  if (CL.packs.onIds().length)", "  root.stonebridgeDemo.useMemory();\n  if (CL.packs.onIds().length)")
    source = edit(source, '    CL.campaign = CL.save.load();', '    // The sample campaign is created by the lab.')
    source = edit(source, '        CL.tips.tick(ts); // situation tips (low food, points to spend, wounded)', '')
    return edit(source, "    CL.ui.changeMode('title');", "    root.stonebridgeDemo.start();")


def input_events(source):
    return edit(source, "    root.addEventListener('keydown', (e) => {",
                """    root.addEventListener('keydown', (e) => {
      if (root.document.querySelector('#character-workshop[open], #face-study[open]')) return;""")


PATCHES = {
    'data/town_hubs.js': town_hubs,
    'js/art/town.js': town_renderer,
    'js/art/story.js': story_renderer,
    'js/art/battle.js': battle_renderer,
    'js/ui.js': menus,
    'js/art/ui.js': art_ui,
    'js/art/figures.js': figures,
    'js/input.js': input_events,
    'js/main.js': main,
}
