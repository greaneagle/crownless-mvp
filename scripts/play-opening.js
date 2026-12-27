// P17-06: the opening's conversations, answered as a player who takes the shortest way through them. Used by
// the headless checks (tests/*.test.js) and by scripts/first-hour.js, so the steps are written down once.

/** Answer `conv` with the option that matches. */
function answer(CL, conv, re) {
  const o = conv?.options.find((x) => re.test(x.text));
  if (!o) throw new Error(`no option ${re} in ${conv ? conv.options.map((x) => x.text).join(' | ') : 'no conversation'}`);
  return CL.story.choose(conv, o.index);
}

/** Hear the giver out and take the task; the words heard, in order. */
function takeTask(CL, c = CL.campaign) {
  const said = [];
  let v = CL.story.talk('opening_giver', c);
  for (const re of [/What happened/, /What can I do/, /bring .+ back/]) {
    said.push(v.text);
    v = answer(CL, v, re);
  }
  return said;
}

/** Meet the witness by the cart, who joins; the words heard. */
function meetWitness(CL, c = CL.campaign) {
  const v = CL.story.talk('opening_witness', c);
  answer(CL, v, /Show me the way/);
  return [v.text];
}

/** The driver, freed: up, the gift (`gift`: 'wear' or 'pack'), and the letter taken; the words heard. */
function hearDriver(CL, c = CL.campaign, gift = 'wear') {
  const said = [];
  let v = CL.story.talk('opening_driver', c);
  for (const re of [/Up you get/, gift === 'wear' ? /Put it on/ : /Keep it/, /take it to/]) {
    if (!v.options.some((o) => re.test(o.text))) continue; // left and come back to: already past it
    said.push(v.text);
    v = answer(CL, v, re);
  }
  return said;
}

module.exports = { answer, takeTask, meetWitness, hearDriver };
