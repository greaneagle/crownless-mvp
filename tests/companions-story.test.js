// P13-09: the companions' conversations and requests. Each conversation opens with days together and
// loyalty, once; each request completes and pays once, never more than a contract; one whose companion
// leaves for good ends unfinished.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, loadContent } = require('./helpers/load');

/** A company with money and soldiers, standing in a settlement, with one companion. */
function camp(id, at = 'stonebridge') {
  const { CL } = loadGame({ random: () => 0.5 });
  const c = CL.campaign;
  c.gold = 800;
  c.roster = [];
  for (const t of ['levy', 'levy', 'levy', 'hunter', 'hunter']) CL.save.addSoldier(c, t);
  go(CL, c, at);
  assert.equal(id === 'mara' ? CL.companion.join(c, id) : CL.retinue.join(c, id), true);
  return { CL, c, S: CL.story };
}
/** Walk in, as the world does: stand there and tell the story. */
function go(CL, c, sid) {
  const s = CL.content.table('settlements')[sid];
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
  CL.story.emit('enter', { settlement: sid }, c);
}
const texts = (v) => Array.from(v.options, (o) => o.text).join(' | ');
/** Talk and pick options by text, in order. Returns the last view (null once a pick ends the talk). */
function say(CL, who, ...picks) {
  let v = CL.story.talk(who);
  for (const p of picks) {
    const o = v?.options.find((x) => p.test(x.text));
    assert.ok(o, `${who}: no option ${p} in ${v && texts(v)}`);
    v = CL.story.choose(v, o.index);
  }
  return v;
}
/** Meet a quest's band and win (or be there when it is won without the companion). */
function beat(CL, c, tag) {
  CL.parties.ensure(c);
  const p = c.parties.find((x) => x.questTag === tag);
  assert.ok(p, `${tag} is on the map`);
  Object.assign(c.world, { x: p.x, y: p.y, location: null });
  CL.parties.open(p.id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
}
/** Long enough together, and fond enough, for everything but what is asked first. */
function close(CL, c, id, loyalty = 65) {
  c.day += 20;
  const m = CL.retinue.find(c, id);
  if (m) m.loyalty = loyalty;
  CL.story.state(c).flags[`${id}_talk1`] = true;
}

const TALK = {
  sigrun: [/home like/, /raiders are gone/, /make of me/, /looking east/],
  iacopo: [/end up in debt/, /full purse/, /good investment/, /went pale/],
  livia: [/join the legion/, /keeps you going/, /doing right/, /hide your face/],
  mara: [/scouting for the empire/, /looking for, Mara/, /watch me/, /scout with/],
};
const REQUEST = { sigrun: 'sq_sigrun_torch', iacopo: 'sq_iacopo_orsola', livia: 'sq_livia_tribune', mara: 'sq_mara_post' };

for (const [id, [first, second, third, request]] of Object.entries(TALK)) {
  test(`${id}: three conversations open in order, with days together${id === 'mara' ? '' : ' and loyalty'}, each once; then the request`, () => {
    const { CL, c, S } = camp(id);
    const m = CL.retinue.find(c, id);
    const menu = () => texts(S.talk(id));
    if (m) m.loyalty = 80;
    const start = c.day;
    assert.equal(menu(), '', 'nothing on the first day');
    assert.equal(S.hasNews(id, c), false);
    c.day = start + 2;
    assert.match(menu(), first);
    assert.equal(S.hasNews(id, c), true);
    assert.doesNotMatch(menu(), second);
    // Walked away from, it is still there; heard out, it is gone.
    say(CL, id, first);
    assert.match(menu(), first);
    const v = say(CL, id, first, /./);
    assert.ok(v.text.length > 20, 'they answer');
    assert.equal(menu(), '');
    c.day = start + 5;
    assert.match(menu(), request);
    c.day = start + 8;
    assert.match(menu(), second);
    if (m) {
      m.loyalty = 50;
      assert.equal(menu(), '', 'not while they are unsure of you');
      m.loyalty = 60;
    }
    c.day = start + 18;
    assert.doesNotMatch(menu(), third, 'the third waits for the second');
    say(CL, id, second, /./);
    if (m) assert.doesNotMatch(menu(), third, 'and for more loyalty');
    if (m) m.loyalty = 65;
    say(CL, id, third, /./);
    assert.doesNotMatch(menu(), third);
    assert.match(menu(), request, 'the request keeps');
    // It can be put off, and taken up later; then it is not offered again.
    say(CL, id, request, /./);
    assert.equal(S.questStatus(c, REQUEST[id]), 'active');
    assert.doesNotMatch(menu(), request);
    assert.equal(S.hasNews(id, c), false, 'all heard');
    // Every option on every page leads somewhere or ends the talk, and no placeholder is left unfilled.
    for (const [nid, n] of Object.entries(CL.content.table('dialogue')[id].nodes)) {
      const words = S.format((Array.isArray(n.text) ? n.text : [n.text]).map((x) => x.text || x).join(' '), c);
      assert.doesNotMatch(words, /\{\w+[^}]*\}/, `${id}.${nid}`);
      assert.ok(n.options?.length || n.cycle, `${id}.${nid}: a way on`);
    }
  });
}

test('every request can be put off, asks for a companion of its own, and pays no more than a contract', () => {
  const { CL } = loadGame();
  const items = CL.content.table('items');
  const edge = { sq_sigrun_torch: 'hand_axe', sq_iacopo_orsola: 'mail_mittens', sq_livia_tribune: 'smoked_meat', sq_mara_post: 'ring_of_roads' };
  const hunt = CL.content.get('contracts', 'bandit_hunt').reward;
  for (const [id, qid] of Object.entries(REQUEST)) {
    const q = CL.content.get('quests', qid);
    assert.equal(q.companion, id);
    assert.equal(q.side, true);
    const worth = (q.rewards.gold || 0) + items[edge[qid]].value;
    assert.ok(worth <= hunt.goldBase + 3 * hunt.goldPerTroop, `${qid}: worth ${worth}`);
    assert.ok(q.rewards.renown <= hunt.renown && q.rewards.xp <= hunt.xpBase, qid);
  }
});

test('Sigrun, The Man with the Torch: only with her there; her scene on the map; loyalty and an axe, once', () => {
  const { CL, c, S } = camp('sigrun');
  close(CL, c, 'sigrun');
  const m = CL.retinue.find(c, 'sigrun');
  say(CL, 'sigrun', /looking east/, /together/);
  // Won without her: he slips away, and his band gathers again.
  m.woundedUntil = c.day + 30;
  beat(CL, c, 'sq_sigrun_torch_band');
  assert.equal(S.state(c).quests.sq_sigrun_torch.stage, 'sq_sigrun_torch_fight');
  assert.match(S.state(c).quests.sq_sigrun_torch.notes.at(-1), /slipped away/);
  m.woundedUntil = null;
  beat(CL, c, 'sq_sigrun_torch_band');
  assert.equal(S.scene(c), 'sigrun_torch', 'she speaks at once');
  for (const [pick, by] of [[/yours to decide/, 10], [/to the clans/, 10], [/walk away/, 5]]) {
    const d = JSON.parse(JSON.stringify(c));
    const [loyalty, renown] = [CL.retinue.find(d, 'sigrun').loyalty, d.renown];
    let v = S.view('sigrun_torch', 'hask', d, 0);
    const o = v.options.find((x) => pick.test(x.text));
    v = S.choose(v, o.index, d);
    assert.match(v.text, /brother’s axe/);
    assert.equal(S.questStatus(d, 'sq_sigrun_torch'), 'done');
    assert.equal(CL.retinue.find(d, 'sigrun').loyalty, loyalty + by);
    assert.equal(d.inventory.hand_axe, (c.inventory.hand_axe || 0) + 1);
    assert.equal(d.renown, renown + 5);
    assert.equal(S.scene(d), null, 'and the scene is over');
  }
});

test('Iacopo, Sixty Crossbows: Donna Orsola is there for him; three ways to settle, each paid once', () => {
  for (const [pick, cost, want] of [[/what happened/, 0, /no debt/], [/Say thirty/, 30, /soup/], [/the sixty/, 60, /soup/]]) {
    const { CL, c, S } = camp('iacopo', 'vessara');
    assert.equal(S.peopleAt('vessara', c).some((t) => t.id === 'donna_orsola'), false);
    close(CL, c, 'iacopo', 70);
    c.character.skills.trade = 5;
    say(CL, 'iacopo', /went pale/, /together/);
    assert.equal(S.peopleAt('vessara', c).some((t) => t.id === 'donna_orsola'), true);
    const [gold, loyalty] = [c.gold, CL.retinue.find(c, 'iacopo').loyalty];
    assert.match(say(CL, 'donna_orsola', pick).text, want);
    assert.equal(c.gold, gold - cost);
    assert.equal(CL.retinue.find(c, 'iacopo').loyalty, loyalty + 10);
    assert.equal(c.inventory.mail_mittens, 1);
    assert.equal(S.questStatus(c, 'sq_iacopo_orsola'), 'done');
    assert.equal(S.peopleAt('vessara', c).some((t) => t.id === 'donna_orsola'), false, 'not twice');
  }
  // Poor, unskilled and not yet trusted with it: nothing to settle with yet.
  const { CL, c, S } = camp('iacopo', 'vessara');
  close(CL, c, 'iacopo', 60);
  say(CL, 'iacopo', /went pale/, /together/);
  c.gold = 10;
  assert.equal(texts(S.talk('donna_orsola')), '', 'only Goodbye, which the screen adds');
});

test('Livia, A Name on the Roll: the tribune at Castra Nova, then home to Tessaro with her', () => {
  for (const pick of [/Let her speak/, /vouch for her/]) {
    const { CL, c, S } = camp('livia', 'castra_nova');
    close(CL, c, 'livia');
    c.renown = 40;
    say(CL, 'livia', /hide your face/, /beside you/);
    assert.equal(S.peopleAt('castra_nova', c).some((t) => t.id === 'tribune_varro'), true);
    assert.match(say(CL, 'tribune_varro', pick).text, /line through her/);
    assert.equal(S.peopleAt('castra_nova', c).some((t) => t.id === 'tribune_varro'), false);
    const loyalty = CL.retinue.find(c, 'livia').loyalty;
    // Not while she leads a patrol elsewhere.
    CL.retinue.find(c, 'livia').detached = 99;
    go(CL, c, 'tessaro');
    assert.equal(S.questStatus(c, 'sq_livia_tribune'), 'active');
    delete CL.retinue.find(c, 'livia').detached;
    go(CL, c, 'tessaro');
    go(CL, c, 'tessaro');
    assert.equal(S.questStatus(c, 'sq_livia_tribune'), 'done');
    assert.equal(CL.retinue.find(c, 'livia').loyalty, loyalty + 10);
    assert.equal(c.inventory.smoked_meat, 1, 'once');
  }
});

test('Mara, The Ninth Post: the fight with her, the wall, and the names read in Eastwatch', () => {
  const { CL, c, S } = camp('mara');
  close(CL, c, 'mara');
  say(CL, 'mara', /scout with/, /we go now/);
  beat(CL, c, 'sq_mara_post_band');
  assert.equal(S.scene(c), 'mara_post');
  say(CL, 'mara_post', /Copy the names/, /Lead on/);
  assert.equal(S.scene(c), null);
  const trust = S.state(c).flags.mara_trust || 0;
  go(CL, c, 'eastwatch');
  go(CL, c, 'eastwatch');
  assert.equal(S.questStatus(c, 'sq_mara_post'), 'done');
  assert.equal(c.inventory.ring_of_roads, 1, 'once');
  assert.equal(S.state(c).flags.mara_trust, trust + 1);
});

test('one who leaves for good takes the request with them, unfinished; the memory is saved', () => {
  for (const id of ['sigrun', 'mara']) {
    const { CL, c, S } = camp(id);
    close(CL, c, id);
    S.start(c, REQUEST[id]);
    const back = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
    assert.equal(back.story.flags[`${id}_since`], c.story.flags[`${id}_since`], 'days together are kept');
    assert.equal(back.story.quests[REQUEST[id]].status, 'active');
    if (id === 'mara') CL.companion.part(c, 'mara', 'parted');
    else CL.retinue.leave(c, id, 'unpaid');
    assert.equal(S.questStatus(c, REQUEST[id]), 'failed');
    CL.parties.ensure(c);
    assert.equal(c.parties.some((p) => p.questTag?.startsWith(REQUEST[id])), false, 'their band is gone too');
    assert.equal(S.test({ together: { id, days: 0 } }, c), false);
  }
});

test('the content checks know together, loyalty and a request’s companion', () => {
  const { CL } = loadGame();
  const C = loadContent();
  C.quests.sq_mara_post.companion = 'nobody';
  C.dialogue.mara.visible = [{ together: { id: 'nobody', days: 2 } }, { together: { id: 'mara', days: 'x' } }];
  C.dialogue.sigrun_torch.nodes.hask.options[0].do = [{ loyalty: 'mara', by: 5 }, { loyalty: 'sigrun', by: -5 }];
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  assert.equal(errors.filter((e) => /dialogue mara: together needs/.test(e)).length, 2, errors.join('\n'));
  assert.equal(errors.filter((e) => /sigrun_torch\.hask: loyalty needs/.test(e)).length, 2);
  assert.ok(errors.some((e) => /quest sq_mara_post: unknown companion nobody/.test(e)));
});
