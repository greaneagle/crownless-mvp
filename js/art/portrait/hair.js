/* Crownless: the painted portrait's hair (P14-06). Ported from the Stonebridge lab:
 * runtime/stonebridge-hair-colour.js (a study's light and shade carried onto the chosen swatch) and
 * runtime/stonebridge-menu-hair.js (front-view hair drawn in code for the styles with no study of their
 * own: waves, the double braid; and the parts behind the head). Coordinates are the portrait plane's
 * (712×912). Paths are compiled once (Path2D) and kept in a bounded cache (`path`).
 */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;

  /** Compiled paths, least recently used first, at most MAX_PATHS (the portrait's own; records keep theirs). */
  const MAX_PATHS = 600;
  const paths = new Map();
  function path(d) {
    let p = paths.get(d);
    if (p) {
      paths.delete(d);
      paths.set(d, p);
      return p;
    }
    p = new root.Path2D(d);
    paths.set(d, p);
    if (paths.size > MAX_PATHS) paths.delete(paths.keys().next().value);
    return p;
  }

  // ---- Hair colour (the lab's stonebridge-hair-colour.js) ----

  const ranges={
    short:[26,79,132], crop:[38,65,111], 'side-part':[34,61,116],
    fringe:[38,68,113], receding:[36,61,111], long:[32,62,121],
    bun:[32,60,111], braid:[33,62,118], tied:[32,61,117],
    'braided-crown':[23,66,139], 'double-braid':[30,52,105], 'court-curls':[23,50,121], 'half-up':[30,60,125],
    bob:[32,62,121], 'over-shoulder':[32,61,121], 'low-knot':[32,61,117], 'wrapped-braid':[30,60,117],
    'beard:short':[31,70,120], 'beard:full':[30,63,119], 'beard:forked':[30,63,116],
    'beard:goatee':[30,66,121], 'beard:lip-full':[34,66,131],
    'beard:lip-goatee':[37,68,132], 'beard:lip-standalone':[35,71,135],
  };
  const unpack=(hex)=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
  const luma=([r,g,b])=>.2126*r+.7152*g+.0722*b;
  const mix=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
  const hex=(rgb)=>`#${rgb.map(value=>Math.round(value).toString(16).padStart(2,'0')).join('')}`;

  function segment(value,stops){
    for(let i=1;i<stops.length;i++){
      if(value<=stops[i])return [(value-stops[i-1])/(stops[i]-stops[i-1]),i];
    }
    return [1,stops.length-1];
  }

  function ramp(colour){
    const base=unpack(/^#[0-9a-f]{6}$/i.test(colour) ? colour : '#a8743e');
    const light=luma(base)/255;
    const stops=[0,.22,.55,.88,1];
    const colours=[
      mix(base,[6,7,10],.59),
      mix(base,[11,12,16],.36),
      base,
      mix(base,[246,246,243],.18+.36*light),
      mix(base,[252,252,250],.29+.40*light),
    ];
    return (value)=>{
      const [fraction,i]=segment(Math.max(0,value),stops);
      return hex(mix(colours[i-1],colours[i],fraction));
    };
  }

  function palette(colour,id){
    const paint=ramp(colour);
    const input=[0,...(ranges[id] || ranges.short),255];
    const output=[0,.22,.55,.88,1];
    return (pigment)=>{
      const [fraction,i]=segment(luma(unpack(pigment)),input);
      return paint(output[i-1]+fraction*(output[i]-output[i-1]));
    };
  }


  // ---- Hair drawn in code (the lab's stonebridge-menu-hair.js) ----


  const crown = 'M142 483 C115 463 114 410 120 361 C119 273 132 190 185 144 C235 99 296 88 353 90 C437 86 509 119 548 185 C578 233 592 310 581 387 C581 433 572 463 556 475 L536 456 C545 380 528 321 500 285 C458 228 399 204 345 214 C279 225 220 269 191 331 C170 375 166 432 154 466Z';
  const swept = [
    'M124 384 Q139 263 190 196 Q251 118 352 105 Q425 101 474 139',
    'M130 407 Q155 303 197 236 Q249 152 338 130 Q421 105 484 156',
    'M143 429 C176 311 225 216 300 180 Q385 133 462 158 Q511 172 535 228',
    'M151 464 C174 345 218 263 291 220 Q381 163 454 190 Q500 207 525 254',
    'M293 207 C355 176 417 178 468 212 Q536 257 558 370',
    'M431 137 Q521 160 552 244 Q575 306 573 381',
    'M497 201 Q570 279 570 430',
  ];
  const sweepPlanes = [
    'M124 385 C132 290 163 212 219 166 C255 136 302 118 355 118 C296 139 260 155 228 191 C179 243 154 310 124 385Z',
    'M130 423 C152 298 221 205 305 172 C356 153 403 151 446 166 C387 168 329 184 278 214 C207 256 159 350 130 423Z',
    'M274 221 C321 178 375 170 424 184 C464 196 505 221 527 267 C491 237 464 223 431 216 C375 201 326 207 274 221Z',
    'M418 125 C493 131 550 194 569 256 C549 222 508 201 484 171 C463 149 447 136 418 125Z',
    'M505 232 C551 267 573 321 571 393 C557 337 542 296 505 232Z',
  ];
  const loosePlanes = [
    'M349 112 C255 131 197 209 159 292 C130 356 120 420 125 475 C142 407 156 370 184 329 C223 261 250 198 349 112Z',
    'M127 461 C142 523 99 600 109 670 C115 710 142 757 124 802 C128 754 93 723 87 675 C80 612 126 541 127 461Z',
    'M363 113 C445 108 505 146 540 210 C557 241 565 276 565 324 C541 258 504 210 464 177 C435 148 401 128 363 113Z',
    'M568 411 C546 488 571 544 568 592 C563 647 543 688 561 740 C551 679 599 626 591 559 C587 507 564 480 568 411Z',
  ];
  const crop = {
    path: 'M139 439 C119 416 124 371 127 324 C124 250 137 190 185 143 Q232 87 313 92 L324 83 349 87 367 79 392 87 410 85 Q484 95 528 144 C570 186 586 245 582 312 Q585 389 563 437 L544 426 Q552 370 542 312 Q542 271 511 245 L488 253 467 239 444 243 422 228 393 235 375 222 347 230 328 222 303 236 283 229 252 245 229 240 C186 258 174 290 167 327 Q155 369 156 435Z',
    strokes: [
      'M140 316 Q149 253 203 216 Q242 190 275 181 M163 274 Q200 228 244 211',
      'M178 219 Q210 165 296 139 Q326 129 355 122 M210 195 Q269 146 360 142',
      'M251 211 Q286 182 335 169 M302 206 Q360 165 425 177',
      'M352 209 Q401 185 452 204 M400 218 Q453 202 483 224',
      'M393 115 Q482 116 531 177 Q560 205 569 242 M457 147 Q516 163 544 207',
      'M467 185 Q542 210 556 272 M512 232 Q568 276 566 352 M552 347 Q560 374 548 409',
    ],
  };
  const parting = {
    path: 'M139 445 Q117 421 121 361 C119 263 136 181 202 138 C262 92 355 72 445 110 Q467 116 486 135 C541 141 580 204 586 275 Q595 360 564 442 L542 421 Q560 359 543 301 C527 253 501 234 463 219 C397 236 346 237 289 268 Q212 307 184 386 L158 446Z',
    strokes: [
      'M458 141 C385 99 300 114 229 158 Q154 206 130 315',
      'M458 153 Q371 129 294 163 Q201 203 154 323',
      'M465 165 C377 157 320 180 251 227 Q176 282 145 390',
      'M462 181 C398 178 322 203 269 247 Q187 308 157 410',
      'M480 156 C539 175 565 215 577 271 M470 179 Q541 197 573 292',
      'M465 197 Q544 233 564 320 Q576 378 553 419',
    ],
  };
  const waves = {
    front: 'M113 408 Q98 350 115 289 Q112 251 140 217 Q149 177 188 151 Q214 115 262 109 Q308 85 351 104 Q396 83 444 104 Q498 112 532 151 Q575 172 589 219 C620 264 601 305 619 352 C639 407 602 447 614 502 Q636 548 617 589 Q601 635 629 680 Q660 725 632 768 Q616 795 633 838 Q601 839 585 813 Q555 865 521 850 Q555 816 546 775 C531 735 567 695 549 656 Q526 606 550 557 C567 515 532 480 547 435 Q573 372 539 310 Q504 240 423 219 Q373 213 346 192 C322 252 241 257 211 328 Q179 387 173 450 C162 501 185 539 155 587 Q135 623 156 663 C185 719 149 742 152 785 Q157 830 127 858 Q127 823 104 804 Q96 847 60 854 Q84 826 78 782 C58 728 87 704 88 671 Q91 640 69 605 C49 550 93 519 88 473 Q82 432 113 408Z',
    strokes: [
      'M338 125 C251 99 191 166 171 235 Q133 270 135 313 Q138 365 108 424 Q87 460 108 494 Q120 536 92 578',
      'M338 150 Q302 205 244 228 Q173 268 162 356 Q152 407 126 444 C99 490 149 515 115 575 Q89 632 121 668 C150 722 104 750 119 807',
      'M321 185 Q289 231 225 263 Q172 304 162 381 M124 579 C105 638 141 646 145 689 Q151 718 128 752',
      'M362 130 Q432 91 498 150 Q551 181 572 249 Q591 290 575 331 Q563 374 592 425',
      'M365 157 Q417 167 461 183 C532 201 548 241 561 300 Q580 340 562 382 Q554 418 576 455 Q601 508 582 559',
      'M370 177 C405 205 467 199 511 246 Q541 271 550 310 M575 471 C602 532 552 559 565 617 C574 667 607 690 588 732 Q568 772 584 806',
      'M607 534 Q612 570 593 607 Q578 649 605 691 C642 736 598 766 611 805',
    ],
  };

  const loose = {
    back: 'M185 163 C95 217 98 344 86 432 C76 536 101 619 73 700 Q47 772 64 819 C73 853 93 867 116 873 L112 841 C137 869 160 877 190 875 Q158 840 181 800 Q224 733 198 677 L209 487 L493 246 Q546 375 534 480 C527 541 560 612 548 691 Q541 737 521 787 Q504 836 538 868 L558 846 Q564 878 596 880 Q586 852 602 823 Q612 862 638 857 Q622 815 642 774 C659 734 660 699 638 641 C610 569 632 506 625 437 C615 365 633 255 560 169 C467 65 295 70 185 163Z',
    front: 'M111 401 Q104 235 167 174 C221 120 277 99 350 94 C426 79 517 116 558 177 C598 235 610 321 595 397 Q584 439 596 490 Q613 579 592 643 Q578 689 598 755 Q611 805 585 849 L576 820 Q560 842 543 853 Q561 804 544 763 Q522 709 541 653 Q548 607 535 574 Q521 510 542 464 C554 401 541 326 497 283 C462 246 414 211 355 208 C313 224 276 264 244 293 C192 338 172 371 169 426 Q166 506 148 575 Q133 637 151 697 Q166 746 143 815 Q131 846 113 863 Q119 830 113 800 Q105 846 80 852 Q106 795 85 740 Q64 697 84 636 Q103 568 95 515 Q87 469 111 401Z',
    strokes: [
      'M348 116 C257 145 207 239 138 347 C104 417 123 504 107 560 Q82 674 112 754 Q126 799 98 836',
      'M329 144 C238 184 197 272 151 354 C127 407 139 486 127 554 C107 647 131 683 135 739 Q138 767 123 786',
      'M365 111 C446 107 506 155 542 224 Q587 312 568 399 Q556 452 578 537 Q593 602 566 649 Q555 692 579 761 Q593 805 574 827',
      'M410 154 C496 171 544 244 552 318 Q559 368 547 435 M567 463 Q587 528 580 582 Q567 655 568 692 Q568 731 580 765',
      'M391 181 Q477 202 517 267 Q542 304 546 339',
    ],
  };

  const bun = 'M249 146 C204 129 192 76 213 47 C230 23 263 15 287 21 C307 -3 349 -8 375 7 C405 -4 446 11 458 36 C478 53 478 87 460 108 C444 132 418 145 382 154Z';
  const bunStrokes = [
    'M224 83 C212 44 258 26 286 43 Q319 5 359 28 Q388 5 419 30 Q456 49 451 79',
    'M239 103 C214 69 250 42 277 57 C298 76 333 53 343 37 Q372 33 396 47 Q418 27 440 62 Q457 88 428 109',
    'M254 111 Q230 83 255 74 Q279 64 297 81 Q324 102 355 64 Q367 43 390 67 Q409 67 422 81 Q441 104 403 127',
    'M279 126 Q276 101 305 105 Q340 113 363 87 Q389 67 409 100 Q415 115 384 127',
  ];

  const tie = {
    path:'M538 434 C568 416 605 439 618 475 Q640 526 609 578 C593 608 604 637 617 667 Q642 718 619 762 Q614 721 586 709 C543 689 532 643 547 597 C564 545 526 511 524 465Z',
    strokes:[
      'M558 456 Q607 479 596 531 C587 575 558 597 569 643 Q576 677 604 696 Q625 723 617 744',
      'M569 451 Q613 471 611 509 Q613 550 588 592 Q574 626 592 660 Q609 686 615 710',
      'M542 475 Q553 518 558 546 Q566 573 557 596',
    ],
  };

  function part(ctx,outline,strokes,color,dim = false,planes = []) {
    const shape=path(outline);
    const tone=ramp(color);
    const paint=ctx.createLinearGradient(156,115,600,696);
    paint.addColorStop(0,tone(dim ? .68 : .86));
    paint.addColorStop(.24,tone(dim ? .59 : .72));
    paint.addColorStop(.42,tone(dim ? .39 : .55));
    paint.addColorStop(.70,tone(.28));
    paint.addColorStop(1,tone(.09));
    ctx.fillStyle=paint;
    ctx.fill(shape);
    ctx.strokeStyle=tone(.04);
    ctx.lineWidth=7;
    ctx.stroke(shape);
    ctx.save();
    ctx.clip(shape);
    ctx.lineCap='round';
    const gold=tone(dim ? .73 : .94);
    const ink=tone(.10);
    for (const [i, plane] of planes.entries()) {
      const glaze=ctx.createLinearGradient(130,100,580,640);
      glaze.addColorStop(0,`${gold}${i%2 ? '6d' : '9f'}`);
      glaze.addColorStop(.47,`${gold}68`);
      glaze.addColorStop(1,`${ink}7b`);
      ctx.fillStyle=glaze;
      ctx.fill(path(plane));
    }
    strokes.forEach((s,i) => {
      const curve=path(s);
      ctx.strokeStyle=`${ink}a8`;
      ctx.lineWidth=17-i%3*3;
      ctx.stroke(curve);
      ctx.save();
      ctx.translate(-5.4,-5.5);
      const shine=ctx.createLinearGradient(190,95,595,680);
      shine.addColorStop(0,`${gold}a4`);
      shine.addColorStop(.4,`${gold}b5`);
      shine.addColorStop(1,`${gold}38`);
      ctx.strokeStyle=shine;
      ctx.lineWidth=8.1-i%3*1.35;
      ctx.stroke(curve);
      for (let fiber=0;fiber<9;fiber++) {
        ctx.save();
        ctx.translate((fiber-4)*2.1,(fiber-3)*1.6);
        ctx.strokeStyle=(fiber%3 ? `${gold}92` : `${ink}c5`);
        ctx.lineWidth=.59+(fiber%4)*.26;
        ctx.stroke(curve);
        ctx.restore();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  function braid(ctx,color,x=544,y=345) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.16);
    for(let i=0;i<10;i++){
      ctx.save();
      ctx.translate(i*2.85,i*42.7);
      const width=(1-i*.043)*(i%2 ? -1 : 1);
      ctx.scale(width,1);
      part(ctx,'M-27 1 C-15 -13 14 -14 29 -6 Q45 10 34 31 Q18 53 -4 52 Q-10 45 -25 34 Q-41 18 -27 1Z',
        ['M-29 5 Q-11 0 25 36','M-22 -2 Q-6 -5 33 24','M-16 -5 Q-2 -8 37 15'],color);
      ctx.restore();
    }
    ctx.translate(28,424);
    part(ctx,'M-14 -7 Q0 -11 16 -6 L15 12 Q28 46 7 67 L4 54 -4 69 Q-22 53 -15 12Z',
      ['M-7 12 Q-12 40 -5 55','M8 11 Q15 37 8 53'],color);
    ctx.strokeStyle='#bc8b53';
    ctx.lineWidth=7.5;
    ctx.stroke(path('M-16 0 Q0 5 15 0 M-16 6 Q0 11 14 6'));
    ctx.restore();
  }

  function behind(ctx,style,color) {
    if(style==='long' || style==='waves') part(ctx,loose.back,loose.strokes,color,true);
    if(style==='bun') part(ctx,bun,bunStrokes,color);
    if(style==='tied') part(ctx,tie.path,tie.strokes,color);
  }

  function foreground(ctx,style,color) {
    if(style==='long') part(ctx,loose.front,loose.strokes,color,false,loosePlanes);
    else if(style==='waves') part(ctx,waves.front,waves.strokes,color,false,loosePlanes);
    else if(style==='crop') part(ctx,crop.path,crop.strokes,color,false,sweepPlanes);
    else if(style==='side-part') part(ctx,parting.path,parting.strokes,color,false,sweepPlanes);
    else if(style!=='bald') {
      part(ctx,crown,swept,color,false,sweepPlanes);
      if(style==='braid') braid(ctx,color);
      if(style==='double-braid') {
        braid(ctx,color,536,385);
        ctx.save();
        ctx.translate(712,0);
        ctx.scale(-1,1);
        braid(ctx,color,536,385);
        ctx.restore();
      }
    }
  }


  /** The short cut: the reference hero's own hair, clipped to its outline, recoloured. */
  const SHORT_HAIR = 'M0 0H712V415 Q686 468 631 474 L625 442 Q603 405 567 437 Q547 404 535 361 L521 322 Q543 283 518 255 Q488 228 438 239 Q408 247 377 252 Q337 229 304 246 Q281 266 283 303 Q286 340 301 356 Q307 378 277 387 Q291 363 260 345 Q241 333 228 350 Q217 361 195 353 L169 388 Q152 406 139 438 Q101 406 82 449 L76 479 Q24 458 0 411Z';

  G.portraitHair = { path, ramp, palette, behind, foreground, SHORT_HAIR, pathCount: () => paths.size };
})(typeof window !== 'undefined' ? window : globalThis);
