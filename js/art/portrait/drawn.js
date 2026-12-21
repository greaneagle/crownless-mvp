/* P14-FIXES: front-facing portrait geometry, using the same appearance ids as Classic Tempera V02. */
(function (root) {
  'use strict';
  const G = root.Crownless.gfx;
  const { tone } = G;
  function paintPath(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(new root.Path2D(path));
  }

  function line(ctx, path, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new root.Path2D(path));
  }

  const drawnShapes = {
    oval: [1, 1, 1, 1],
    round: [1.05, 1.08, 1.02, 0.96],
    tapered: [1.02, 0.96, 0.85, 1.01],
    square: [1.01, 1.02, 1.14, 1],
    long: [0.95, 0.94, 0.98, 1.04],
    heart: [1.04, 1.05, 0.87, 0.99],
    broad: [1.03, 1.08, 1.13, 0.99],
    chiseled: [1, 1.02, 1.06, 1.02],
  };
  const expressions = {
    easy: [0, -3, 0],
    warm: [-5, -34, 3],
    gentle: [-3, -19, 1],
    curious: [-9, -3, -5],
    thoughtful: [-4, 9, 2],
    focused: [6, 5, 4],
    grim: [8, 15, 7],
    wary: [-6, 9, 1],
    sneer: [8, 7, 4],
    scowl: [13, 27, 6],
  };
  function drawnFaceLayout(look, design) {
    const [skull, cheek, jaw, length] = drawnShapes[design.shape] || drawnShapes.oval;
    const feminine = look.female ? 0.92 : 1;
    const jawWidth = 156 * feminine * jaw;
    const cheekWidth = 204 * cheek;
    const temple = 211 * skull;
    const chin = 758 + (length - 1) * 740;
    const mouth = 648 + (length - 1) * 280;
    const mouthWidth = 67 * design.lipShape.width * feminine;
    const corner = mouth + (expressions[design.expression] || expressions.easy)[1] * 0.46;
    return { jawWidth, cheekWidth, temple, chin, mouth, mouthWidth, corner, rightCorner: corner + (design.expression === 'sneer' ? -11 : 0) };
  }

  function drawPortraitFace(ctx, look, features, design, elder, layout) {
    const skin = look.skin || '#e2b48c';
    const pigment = (change) => tone(skin, change);
    const { jawWidth, cheekWidth, temple, chin, mouth, mouthWidth: width, corner, rightCorner } = layout;
    const left = 355 - cheekWidth,
      right = 355 + cheekWidth;
    const dark = pigment(-0.63),
      ink = pigment(-0.78);
    const shade = pigment(-0.25),
      deep = pigment(-0.4),
      light = pigment(0.11);
    const face = `M${355 - temple} 363 Q131 188 230 117 Q340 41 461 101 Q578 141 ${355 + temple} 355
      L${right} 486 Q${right - 6} 607 ${355 + jawWidth} ${chin - 98}
      Q429 ${chin - 13} 375 ${chin + 4} Q356 ${chin + 10} 334 ${chin + 4}
      Q281 ${chin - 13} ${355 - jawWidth} ${chin - 93} Q${left - 1} 574 ${left} 486Z`;

    paintPath(ctx, 'M219 652 L491 652 L508 811 Q465 854 383 882 Q352 891 323 877 Q257 854 204 814Z', deep);
    paintPath(ctx, 'M216 709 Q301 800 373 808 L352 876 Q280 857 204 814Z', shade);
    paintPath(ctx, 'M409 775 Q457 749 492 701 L506 811 Q474 837 432 853Z', pigment(-0.12));
    line(ctx, 'M219 652 L491 652 L508 811 Q465 854 383 882 Q352 891 323 877 Q257 854 204 814Z', dark, 4);

    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(355 + direction * (cheekWidth - 8), 475);
      ctx.scale(direction, 1);
      const ear = 'M-10 -25 Q36 -61 57 -25 Q75 8 48 59 Q31 97 5 88 Q-11 78 -10 -25Z';
      paintPath(ctx, ear, pigment(-0.12));
      paintPath(ctx, 'M3 -12 Q35 -41 44 -18 Q50 4 25 43 Q12 60 0 49Z', shade);
      line(ctx, 'M18 45 Q7 30 25 11 Q36 0 32 -14', deep, 5);
      line(ctx, ear, dark, 5);
      ctx.restore();
    }

    const wash = ctx.createLinearGradient(168, 195, 513, 692);
    wash.addColorStop(0, pigment(0.12));
    wash.addColorStop(0.55, skin);
    wash.addColorStop(1, pigment(-0.12));
    paintPath(ctx, face, wash);
    ctx.save();
    ctx.clip(new root.Path2D(face));
    paintPath(
      ctx,
      `M110 101 L255 130 Q213 235 214 340 L175 439 L214 519 L198 596 L${355 - jawWidth + 12} ${chin - 91}
      L291 ${chin - 26} L297 687 L263 611 L234 577 L194 560 L102 492Z`,
      shade,
    );
    paintPath(
      ctx,
      `M532 174 Q513 265 506 357 L550 440 L508 522 L468 563 L443 612 L456 657
      L420 ${chin - 32} L370 ${chin + 8} L562 ${chin + 18} L609 436Z`,
      pigment(-0.19),
    );
    paintPath(ctx, 'M226 196 Q308 128 411 149 Q453 177 467 234 Q464 281 449 326 Q432 346 407 353 Q354 333 303 348 Q253 357 224 366 L207 319Z', light);
    paintPath(ctx, 'M211 457 Q242 446 274 454 L309 480 Q294 510 260 516 L220 550 Q199 530 188 510Z', pigment(0.1));
    paintPath(ctx, 'M427 477 Q455 448 492 453 L527 484 L504 509 Q463 534 424 515 L410 496Z', pigment(0.065));
    paintPath(ctx, 'M193 510 L220 550 L260 516 L279 520 L229 573 L213 605Z', pigment(-0.1));
    paintPath(ctx, 'M386 351 Q414 349 429 369 L401 402 L380 448 L368 450 Q375 385 386 351Z', pigment(-0.1));
    paintPath(ctx, 'M326 363 L342 389 L342 453 L325 476 L306 439 Q317 405 326 363Z', pigment(-0.13));
    paintPath(ctx, `M268 680 Q352 718 433 681 L409 ${chin - 33} Q351 ${chin - 18} 301 ${chin - 44}Z`, pigment(0.1));
    ctx.restore();
    line(ctx, face, dark, 5.5);

    const expr = design.expression;
    const eye = design.eyeShape;
    const [browOffset, , tension] = expressions[expr] || expressions.easy;
    const stern = expr === 'scowl' || expr === 'grim' || expr === 'focused';
    const lift = -browOffset * 0.82;
    const hair = look.hair || '#a8743e';
    const brow = tone(hair, -0.47);
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(355 + direction * (90 + eye.spacing * 10), 425 + (expr === 'wary' && direction === 1 ? 6 : 0));
      ctx.scale(direction, 1);
      const span = (look.female ? 43 : 40) * eye.width;
      const lid = ((look.female ? 12 : 10) - tension * 0.26) * eye.height;
      const tilt = eye.tilt * 5;
      const lidPath = `M${-span} 3 Q-19 ${-lid - 5} 3 ${-lid - 3} Q25 ${-lid - 5 + tilt} ${span} ${tilt - 4}
        Q25 ${lid + 3} 5 ${lid + 4} Q-19 ${lid + 5} ${-span} 3Z`;
      paintPath(
        ctx,
        `M${-span - 13} 5 Q-40 -17 -14 -24 Q13 -32 38 -18 L${span + 15} ${tilt - 3}
        Q38 25 12 27 Q-26 35 ${-span - 13} 5Z`,
        shade,
      );
      paintPath(ctx, `M${-span - 9} 7 Q-13 22 17 20 L${span + 5} 7 Q27 31 5 31 Q-24 32 ${-span - 9} 7Z`, pigment(-0.1));
      const sclera = ctx.createLinearGradient(0, -12, 0, 15);
      sclera.addColorStop(0, '#a89884');
      sclera.addColorStop(1, '#e1d0b1');
      paintPath(ctx, lidPath, sclera);
      ctx.save();
      ctx.clip(new root.Path2D(lidPath));
      const iris = features.eyes;
      paintPath(ctx, 'M-12 0 A16 16 0 1 0 20 0 A16 16 0 1 0 -12 0Z', tone(iris, -0.36));
      paintPath(ctx, 'M-8 2 A12 12 0 1 0 16 2 A12 12 0 1 0 -8 2Z', iris);
      paintPath(ctx, 'M-3 -1 A7 8 0 1 0 11 -1 A7 8 0 1 0 -3 -1Z', '#211b17');
      paintPath(ctx, 'M-5 -6 A3 3 0 1 0 1 -6 A3 3 0 1 0 -5 -6Z', '#f3e7d2');
      ctx.restore();
      line(ctx, lidPath, deep, 3);
      line(ctx, `M${-span - 3} 3 Q-19 ${-lid - 6} 3 ${-lid - 3} Q25 ${-lid - 6 + tilt} ${span + 3} ${tilt - 4}`, ink, 5.8);
      line(ctx, `M-29 -12 Q-9 ${-lid - 14} 10 ${-lid - 12} Q28 ${-lid - 11} ${span + 4} -9`, deep, 2.4);
      if (eye.fold || elder) line(ctx, `M-28 24 Q-4 36 23 ${24 + tilt}`, deep, 2.4);
      const browY = stern ? -28 : -37 - lift;
      const browHeight = design.brow === 'heavy' ? 21 : look.female ? 11 : 17;
      paintPath(
        ctx,
        `M-48 ${browY + 8} Q-29 ${browY - browHeight} -5 ${-46 - lift}
        Q26 ${-49 - lift} 51 -28 Q29 ${-40 - lift} 10 ${-36 - lift} Q-17 ${browY + 4} -30 ${browY + 12} L-48 ${browY + 14}Z`,
        brow,
      );
      line(ctx, `M-39 ${browY + 7} l-5 -9 m13 5 l-7 -10 m15 6 l-4 -9 M-1 ${-42 - lift} q13 -2 23 2`, tone(hair, -0.25), 2.6);
      ctx.restore();
    }

    const nose = design.noseShape;
    const tip = 565 + (nose.length - 1) * 93;
    const noseWidth = 33 * nose.width;
    const bridge = 355 + nose.curve * 7;
    paintPath(
      ctx,
      `M340 425 Q${bridge - 22} 480 ${355 - noseWidth} ${tip - 17} Q${355 - noseWidth - 6} ${tip + 7} 354 ${tip + 14}
      Q${355 + noseWidth + 10} ${tip + 10} ${355 + noseWidth} ${tip - 11} Q${bridge + 25} 488 370 426 Q355 409 340 425Z`,
      pigment(-0.11),
    );
    paintPath(
      ctx,
      `M346 431 Q${bridge - 5} 484 342 ${tip - 20} Q341 ${tip - 4} 356 ${tip + 1}
      Q370 ${tip - 6} 363 ${tip - 25} Q${bridge + 9} 488 364 432Z`,
      light,
    );
    paintPath(
      ctx,
      `M${355 - noseWidth + 3} ${tip - 1} Q${355 - noseWidth * 0.65} ${tip - 10} 342 ${tip + 6} Q326 ${tip + 8} ${355 - noseWidth + 3} ${tip - 1}Z
      M${355 + noseWidth - 3} ${tip - 1} Q${355 + noseWidth * 0.65} ${tip - 10} 368 ${tip + 6} Q383 ${tip + 8} ${355 + noseWidth - 3} ${tip - 1}Z`,
      dark,
    );
    paintPath(
      ctx,
      `M${355 - noseWidth - 4} ${tip - 11} Q${355 - noseWidth - 12} ${tip + 8} 342 ${tip + 12} L331 ${tip + 21} Q311 ${tip + 19} ${355 - noseWidth - 4} ${tip - 11}Z`,
      pigment(-0.13),
    );
    line(ctx, `M344 ${tip + 10} Q355 ${tip + 18} 366 ${tip + 10}`, deep, 3);

    const lip = design.lipShape;
    const fullness = lip.fullness * (look.female ? 1.12 : 1);
    paintPath(
      ctx,
      `M${355 - width} ${corner} Q325 ${mouth - 15 * fullness} 346 ${mouth - 11 * fullness}
      Q355 ${mouth - 14 * fullness} 365 ${mouth - 12 * fullness} Q386 ${mouth - 13 * fullness} ${355 + width} ${rightCorner}
      Q388 ${mouth + 24 * fullness} 355 ${mouth + 23 * fullness} Q322 ${mouth + 24 * fullness} ${355 - width} ${corner}Z`,
      pigment(-0.22),
    );
    const lowerLip = ctx.createLinearGradient(0, mouth, 0, mouth + 23 * fullness);
    lowerLip.addColorStop(0, pigment(-0.19));
    lowerLip.addColorStop(0.75, pigment(-0.035));
    lowerLip.addColorStop(1, pigment(-0.14));
    paintPath(ctx, `M318 ${mouth + 5} Q352 ${mouth + 8} 389 ${mouth + 4} Q362 ${mouth + 23 * fullness} 318 ${mouth + 5}Z`, lowerLip);
    line(ctx, `M${355 - width} ${corner} Q330 ${mouth - 3} 355 ${mouth + 1} Q380 ${mouth - 4} ${355 + width} ${rightCorner}`, dark, 4.2);
    line(ctx, `M322 ${mouth + 29 * fullness} Q352 ${mouth + 36 * fullness} 384 ${mouth + 28 * fullness}`, pigment(-0.16), 3.7);
    if (elder) {
      line(ctx, 'M245 299 Q289 280 324 291 M370 289 Q413 278 463 295 M255 320 Q297 306 323 314 M389 314 Q424 309 449 319', shade, 3.3);
      line(ctx, `M299 ${tip + 29} Q276 ${mouth - 24} 269 ${mouth + 6} M413 ${tip + 29} Q438 ${mouth - 25} 445 ${mouth + 5}`, shade, 4);
    }
  }

  G.drawnFace = { layout: drawnFaceLayout, paint: drawPortraitFace };
})(typeof window !== 'undefined' ? window : globalThis);
