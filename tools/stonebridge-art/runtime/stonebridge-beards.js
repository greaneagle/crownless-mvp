/* Facial-hair silhouettes share the portrait's front landmarks in both views. */
(function(root){
  'use strict';
  const G=root.Crownless.gfx;
  const tone=G.tone;
  const stubbleJaw='M170 500 C182 532 186 566 206 590 Q244 624 267 650 Q274 695 320 708 Q354 728 396 707 Q446 686 451 649 Q485 613 507 590 C529 565 527 531 541 504 C549 592 538 672 515 717 Q475 784 412 799 Q356 824 302 802 Q237 783 198 721 C173 680 161 599 170 500Z';
  const stubbleLip='M237 649 Q263 607 300 594 Q330 585 354 600 Q381 585 416 595 Q448 609 472 649 Q449 644 428 631 Q391 616 354 628 Q317 615 282 631 Q258 644 237 649Z';
  const profile={
    stubble:'M-10.4 -78 Q-7.5 -77 -4 -74.4 Q.3 -71.5 4.2 -71.8 L10.8 -73.3 L11.6 -68.8 L9 -63 H-7.5Z',
    short:'M-10.2 -79 Q-7.5 -78 -3.2 -74.5 Q.6 -71 4.9 -71.2 Q8.1 -72 10.1 -73.3 Q12.2 -70 9.8 -66 Q6 -63 1.5 -63.1 Q-5.7 -64.4 -8 -69 Q-10 -72 -10.2 -79Z',
    full:'M-10.7 -79.4 Q-8 -79 -4 -74.8 Q.4 -71.4 4.7 -71.1 Q8 -71.3 10.4 -74 Q13.2 -70.3 10.8 -64.6 Q8.5 -62.3 6 -59.9 L3 -60.8 1 -59 L-2 -60.4 Q-7.4 -62.7 -9.3 -68 Q-11 -73.1 -10.7 -79.4Z',
    goatee:'M5 -70.7 Q7.2 -69.2 10.8 -72.1 Q12 -68.6 9.1 -64.3 L7 -62.3 Q4.7 -64.9 5 -70.7Z',
    forked:'M-10.6 -79.4 Q-7.7 -78.3 -3.7 -74.7 Q.5 -71.2 4.7 -71.1 Q8 -71.2 10.3 -73.6 Q13 -70.3 10.7 -64 Q8.7 -60.8 6 -57.7 L4.6 -61.4 2.5 -58.7 Q-2.9 -61.5 -6.9 -66 Q-10 -69.9 -10.6 -79.4Z',
  };
  const sideLip={
    full:'M-4.9 .28 Q-3.1 -2.05 -.9 -2.62 Q1.28 -3.15 2.74 -1.75 Q3.3 -1.1 2.48 -.81 Q.27 -.95 -1.42 -.61 Q-3.38 .32 -4.9 .28Z',
    standalone:'M-5.5 -.18 Q-3.18 -2.42 -.78 -2.59 Q1.53 -3.2 3.02 -1.64 Q3.55 -1.19 2.75 -.9 Q.65 -.96 -1.6 -.8 Q-3.81 .23 -5.5 -.18Z',
    goatee:'M-3.62 -.31 Q-2.6 -2.07 -.83 -2.68 Q1.42 -3.18 2.67 -1.67 Q3.18 -1.13 2.55 -.98 Q.57 -1.13 -.95 -.72 Q-2.46 -.34 -3.62 -.31Z',
  };
  const contours={
    short:'M183 553 Q191 661 247 724 M211 601 Q228 693 294 757 M494 602 Q474 694 410 759 M526 548 Q510 671 449 728',
    full:'M176 552 Q182 685 248 747 M203 593 Q229 704 287 776 M243 659 Q260 745 322 805 M465 652 Q451 750 386 804 M517 557 Q514 684 461 746',
    goatee:'M302 682 Q302 729 330 768 M351 703 Q345 751 353 784 M407 688 Q400 745 378 773',
    forked:'M178 537 Q192 685 257 754 M212 609 Q234 716 290 789 M283 736 Q301 808 326 871 M423 731 Q414 811 379 873 M506 586 Q499 695 449 754',
  };
  const lipStyle={ stubble:'full', moustache:'standalone', short:'full', full:'full', goatee:'goatee', forked:'full' };
  const paths=new Map();
  function path(commands){
    if(!paths.has(commands))paths.set(commands,new Path2D(commands));
    return paths.get(commands);
  }

  function styleOf(look,features=G.fig.features(look)){
    if(look.workshopBeard==='clean'||Object.hasOwn(lipStyle,look.workshopBeard))return look.workshopBeard;
    const basic=['clean','stubble','short','full'][features.beardKind] || 'clean';
    return basic==='clean' && features.moustache ? 'moustache' : basic;
  }

  function pigment(ctx,color,side){
    const fill=side ? ctx.createLinearGradient(-7,-79,9,-59) : ctx.createLinearGradient(238,569,456,837);
    fill.addColorStop(0,tone(color,.11));
    fill.addColorStop(.47,color);
    fill.addColorStop(1,tone(color,-.19));
    return fill;
  }

  function facialHairColor(features) {
    const color=features.beard;
    const red=Number.parseInt(color.slice(1,3),16);
    const green=Number.parseInt(color.slice(3,5),16);
    return red*.30+green*.70>155 ? tone(color,-.13) : color;
  }

  function pieces(style) {
    if (style === 'clean' || style === 'stubble') return [];
    const lip = 'lip-' + lipStyle[style];
    return style === 'moustache' ? [lip] : [style, lip];
  }

  function spriteMask(ctx,asset){
    ctx.save();
    const [x,y,width,height]=asset.placement;
    ctx.translate(x,y);
    ctx.scale(width/asset.spriteWidth,height/asset.spriteHeight);
    const mask=path(asset.spriteSilhouette);
    ctx.fill(mask,'evenodd');
    ctx.restore();
  }

  function sprite(ctx,look,features,side,mouth,outline,style=styleOf(look,features)){
    if(style==='clean')return;
    const stubble=style==='stubble';
    const color=facialHairColor(features);
    ctx.save();
    if(stubble)ctx.clip(path(outline));
    if(!side) {
      ctx.translate(0,mouth);
      ctx.scale(.056,.048);
      ctx.translate(-354,-644);
    }
    const fill=pigment(ctx,color,side);
    ctx.globalAlpha*=stubble ? .28 : 1;
    ctx.fillStyle=fill;
    if(side){
      const body=profile[style];
      if(body)ctx.fill(path(body));
      ctx.save();
      ctx.translate(8.25,mouth);
      ctx.clip(path(sideLip[lipStyle[style]]));
      ctx.translate(-8.25,-mouth);
      ctx.fillRect(-4,mouth-4,19,6);
      ctx.restore();
    }else if(stubble) {
      ctx.fill(path(stubbleJaw));
      ctx.fill(path(stubbleLip));
    }else{
      // The sprite uses simplified silhouettes of the actual painted pieces.
      for(const id of pieces(style))spriteMask(ctx,root.stonebridgeSpriteBeard[id]);
    }
    // A broad contour follows the beard without an ink seam along the upper lip.
    if(!stubble && contours[style]){
      ctx.lineWidth=side ? .65 : 9;
      ctx.lineCap='round';
      ctx.strokeStyle=tone(color,.16);
      ctx.globalAlpha*=.44;
      if(side){
        ctx.clip(path(profile[style]));
        ctx.stroke(path('M-8 -75 Q-7 -69 -2 -67 M1 -70 Q3 -66 5 -65'));
      }else{
        const asset=root.stonebridgeSpriteBeard[style];
        const [x,y,width,height]=asset.placement;
        const sx=width/asset.spriteWidth, sy=height/asset.spriteHeight;
        ctx.translate(x,y);
        ctx.scale(sx,sy);
        ctx.clip(path(asset.spriteSilhouette),'evenodd');
        ctx.scale(1/sx,1/sy);
        ctx.translate(-x,-y);
        ctx.stroke(path(contours[style]));
      }
    }
    ctx.restore();
  }

  function stubblePortrait(ctx,look,features){
    const random=G.rng((look.seed || 219)+677);
    const skin=look.skin || '#e2b48c';
    const color=facialHairColor(features);
    const strand=root.stonebridgeHairColour.ramp(color);
    const dark=tone(skin,-.48);
    const shadow=ctx.createLinearGradient(360,505,360,802);
    shadow.addColorStop(0,dark+'00');
    shadow.addColorStop(.33,dark+'49');
    shadow.addColorStop(.70,dark+'66');
    shadow.addColorStop(1,dark+'7a');
    function patch(commands,[x0,y0,x1,y1],count,underpaint){
      const mask=path(commands);
      ctx.save();
      ctx.clip(mask);
      ctx.fillStyle=underpaint;
      ctx.fill(mask);
      const points=['','',''];
      for(let i=0;i<count;i++){
        const x=x0+(x1-x0)*random(), y=y0+(y1-y0)*random();
        const length=3+random()*5, width=.8+random()*1.8;
        const slant=(354-x)*.012;
        points[i%3]+=`M${x.toFixed(1)} ${y.toFixed(1)}q${slant.toFixed(1)} ${(length*.45).toFixed(1)} ${(slant+width).toFixed(1)} ${length.toFixed(1)}l${(-width-.5).toFixed(1)} -.8Z`;
      }
      const pigments=[strand(.34),strand(.17),strand(.80)];
      for(let i=0;i<points.length;i++){
        ctx.fillStyle=pigments[i];
        ctx.globalAlpha=i===2 ? .35 : .72;
        ctx.fill(new Path2D(points[i]));
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    patch(stubbleJaw,[163,518,545,810],1820,shadow);
    patch(stubbleLip,[236,585,473,655],350,dark+'35');
    ctx.restore();
  }

  function portrait(ctx,look,features,style,paintLayer){
    if(style==='clean')return;
    if(style==='stubble'){
      stubblePortrait(ctx,look,features);
      return;
    }
    const color=facialHairColor(features);
    for(const id of pieces(style))paintLayer(ctx,'beard:'+id,root.stonebridgeArtwork.get('beard',id),color);
  }
  root.stonebridgeBeards={styleOf,sprite,portrait,pieces};
})(window);
