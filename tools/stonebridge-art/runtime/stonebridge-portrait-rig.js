/* A front-facing face rig. The source faces are vector studies painted to reusable
   Canvas surfaces, then fitted to the same eye, mouth and jaw coordinates. */
(function (root) {
  'use strict';
  const G=root.Crownless.gfx;
  const artwork=root.stonebridgeArtwork;
  const tone=G.tone;
  const dimensions={ width:712, height:912 };
  const study={
    man:{ midtone:'#e99b67', width:552, guideWidth:538, y:[0,300,502,650,760], eyes:[[171,299,19],[370,299,19]] },
    woman:{ midtone:'#e19562', width:534, guideWidth:502, y:[0,310,504,632,760], eyes:[[158,306,20],[346,306,20]] },
    elder:{ midtone:'#ec935e', width:548, guideWidth:532, y:[0,310,509,633,760], eyes:[[169,311,19],[367,311,19]] },
    scout:{ midtone:'#e28e58', width:523, guideWidth:510, y:[0,307,510,635,760], eyes:[[158,307,17],[352,308,17]] },
    veteran:{ midtone:'#e9925b', width:555, guideWidth:560, y:[0,287,478,648,760], eyes:[[183,287,16],[381,286,16]] },
    roundMan:{ midtone:'#e99360', width:552, guideWidth:568, y:[0,294,483,638,760], eyes:[[192,294,19],[386,294,19]] },
    squareMan:{ midtone:'#ea9964', width:552, guideWidth:549, y:[0,279,484,637,760], eyes:[[177,279,19],[376,279,19]] },
    longMan:{ midtone:'#e59561', width:510, guideWidth:483, y:[0,272,509,655,760], eyes:[[163,272,19],[346,272,19]] },
    taperedMan:{ midtone:'#e89460', width:531, guideWidth:517, y:[0,296,505,644,760], eyes:[[169,294,19],[359,297,19]] },
  };
  const sharedY=[79,425,644,790,884];
  const masculineStudies={
    oval:'man', round:'roundMan', tapered:'taperedMan', square:'squareMan',
    long:'longMan', heart:'taperedMan', broad:'squareMan', chiseled:'man',
  };
  const roles={
    hero:[1,1,1,1], guard:[.98,1.05,1.07,1.01], recruiter:[1.012,.98,.92,1.015],
    sergeant:[1.012,.98,.92,1.015], innkeeper:[1.01,1.03,.96,1],
    merchant:[.98,1.056,1.02,.97], elder:[1,.99,.97,1.01], townsman:[1.018,.98,1.028,.99],
  };
  const shapes={
    round:[1.016,1.061,1.045,.985], oval:[1,1,1,1], tapered:[1.008,.995,.921,1.005],
    square:[1.013,1.023,1.078,1.006], long:[.985,.957,.961,1.029], heart:[1.012,1.073,.937,.99],
    broad:[1.015,1.052,1.1,.988], chiseled:[1.013,1.014,.982,1.02],
  };
  const expressions={
    easy:[0,-3,0], warm:[-5,-34,3], gentle:[-3,-19,1], curious:[-9,-3,-5],
    thoughtful:[-4,9,2], focused:[6,5,4], grim:[8,15,7], wary:[-6,9,1],
    sneer:[8,7,4], scowl:[13,27,6],
  };
  const baseCache=new Map();
  const compiled=new Map();

  function canvas(w,h) {
    return Object.assign(root.document.createElement('canvas'),{width:w,height:h});
  }

  function paintPath(ctx,path,color) {
    ctx.fillStyle=color;
    ctx.fill(new Path2D(path));
  }

  function line(ctx,path,color,width) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke(new Path2D(path));
  }

  function palette(target,anchor,strength) {
    const channels=(hex)=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
    const a=channels(anchor);
    const scale=channels(target || anchor).map((v,i)=>((v+35)/(a[i]+35)) ** strength);
    return (hex)=>'#'+channels(hex).map((v,i)=>
      Math.round(Math.max(0,Math.min(255,v*scale[i]))).toString(16).padStart(2,'0')).join('');
  }

  function complexionPalette(target,paintedMidtone) {
    const channels=(hex)=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
    const input=channels(paintedMidtone);
    const output=channels(/^#[0-9a-f]{6}$/i.test(target) ? target : '#e2b48c');
    const luma=([r,g,b])=>.2126*r+.7152*g+.0722*b;
    const sourceLight=luma(input);
    const liftsShadows=luma(output)>sourceLight;
    const shadowGain=input.map((value,i)=>Math.min(1,output[i]/value));
    const highlightGain=input.map((value,i)=>Math.min(1,(255-output[i])/(255-value)));

    return (hex)=>{
      const pigment=channels(hex);
      // Preserve the ink and deepest facial details as lighter skin lifts the paint.
      const level=Math.max(0,Math.min(1,(luma(pigment)-27)/(sourceLight*.73-27)));
      const strength=liftsShadows ? level*level*(3-2*level) : 1;
      return '#'+pigment.map((value,i)=>{
        const delta=value-input[i];
        const adjusted=output[i]+delta*(delta<0 ? shadowGain[i] : highlightGain[i]);
        const channel=Math.round(value+(adjusted-value)*strength);
        return Math.max(0,Math.min(255,channel)).toString(16).padStart(2,'0');
      }).join('');
    };
  }

  function layers(ctx,records,shade,width) {
    ctx.lineWidth=width;
    for(const [color,path] of records) {
      ctx.fillStyle=shade(color);
      ctx.fill(path,'evenodd');
      ctx.strokeStyle=ctx.fillStyle;
      ctx.stroke(path);
    }
  }

  function vectorArt(source,key) {
    let art=compiled.get(key);
    if(!art) {
      const match=(list)=>list.map(([color,path])=>[color,new Path2D(path)]);
      art={silhouette:new Path2D(source.silhouette),base:match(source.underpaint),detail:match(source.layers)};
      compiled.set(key,art);
    }
    return art;
  }

  function vectorPaint(ctx,id,skin,eyes) {
    const source=artwork.get('faces',id);
    const art=vectorArt(source,id);
    const shade=complexionPalette(skin,study[id].midtone);
    ctx.save();
    ctx.lineJoin='round';
    ctx.fillStyle=shade('#8d5132');
    ctx.fill(art.silhouette,'evenodd');
    ctx.clip(art.silhouette,'evenodd');
    layers(ctx,art.base,shade,1.75);
    layers(ctx,art.detail,shade,1.03);
    if(eyes && eyes!=='#5a6e48') {
      ctx.save();
      ctx.beginPath();
      const cx=source.width/study[id].guideWidth;
      const cy=source.height/760;
      for(const [x,y,r] of study[id].eyes) {
        ctx.moveTo((x+r)*cx,y*cy);
        ctx.ellipse(x*cx,y*cy,r*cx,r*.89*cy,0,0,Math.PI*2);
      }
      ctx.clip();
      const iris=palette(eyes,'#5a6e48',.98);
      layers(ctx,art.base,iris,1.7);
      layers(ctx,art.detail,iris,1);
      ctx.restore();
    }
    ctx.restore();
  }

  function gearStudyPalette(color) {
    if(!color || color==='#a8743e')return (pigment)=>pigment;
    const unpack=(hex)=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
    const target=unpack(color);
    const highlight=.42+.37*(target[0]+target[1]+target[2])/765;
    return (pigment)=>{
      const [red,green,blue]=unpack(pigment);
      const value=red*.22+green*.70+blue*.08;
      return '#'+target.map(channel=>{
        const midtone=channel*.85+14;
        const light=value<100
          ? midtone*(value/100) ** .83
          : midtone+(255-midtone)*highlight*((value-100)/155) ** .92;
        return Math.round(light).toString(16).padStart(2,'0');
      }).join('');
    };
  }

  function paintHairStudy(ctx,id,source,color) {
    const art=vectorArt(source,id);
    const shade=root.stonebridgeHairColour.palette(color,id);
    const [x,y,width,height]=source.placement;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width/source.width,height/source.height);
    ctx.lineJoin='round';
    ctx.fillStyle=shade('#542c20');
    ctx.fill(art.silhouette,'evenodd');
    ctx.clip(art.silhouette,'evenodd');
    layers(ctx,art.base,shade,1.65);
    layers(ctx,art.detail,shade,1);
    ctx.restore();
  }

  function faceBase(id,skin,eyes) {
    const key=`${id}|${skin}|${eyes}`;
    let result=baseCache.get(key);
    if(result)return result;
    const source=artwork.get('faces',id), info=study[id];
    const native=canvas(source.width,source.height);
    vectorPaint(native.getContext('2d'),id,skin,eyes);
    result=canvas(dimensions.width,dimensions.height);
    const ctx=result.getContext('2d');
    for(let i=1;i<sharedY.length;i++){
      const sy=source.height*info.y[i-1]/760;
      const sh=source.height*(info.y[i]-info.y[i-1])/760;
      const top=sharedY[i-1], height=sharedY[i]-top;
      ctx.drawImage(native,0,sy,source.width,sh,(712-info.width)/2,top,info.width,height+.22);
    }
    if(baseCache.size>=16)baseCache.delete(baseCache.keys().next().value);
    baseCache.set(key,result);
    return result;
  }

  function paintMarking(ctx,look) {
    const skin=look.skin || '#e2b48c';
    const shadow=tone(skin,-.41);
    const light=tone(skin,.24);
    ctx.save();
    ctx.lineCap='round';
    switch(look.portraitMarking) {
      case 'freckles': {
        const random=G.rng((look.seed || 219)+381);
        for(let i=0;i<38;i++) {
          const x=219+random()*265;
          const y=481+random()*44+.16*Math.abs(x-355);
          const r=.9+random()*2;
          ctx.globalAlpha=.35+random()*.42;
          ctx.fillStyle=shadow;
          ctx.beginPath();
          ctx.ellipse(x,y,r,r*.75,0,0,Math.PI*2);
          ctx.fill();
        }
        break;
      }
      case 'brow-scar':
        paintPath(ctx,'M481 342 Q471 360 461 392 L456 400 Q455 387 460 375 Q467 355 481 342Z',tone(skin,.27));
        line(ctx,'M481 342 Q471 357 467 370 M462 383 L457 398',shadow,1.9);
        break;
      case 'cheek-scar':
        paintPath(ctx,'M484 479 Q473 506 452 522 Q437 537 431 561 Q431 542 441 527 Q459 511 468 498Z',tone(skin,.28));
        line(ctx,'M484 479 Q473 506 452 522 Q437 537 431 561',shadow,1.85);
        break;
      case 'beauty-mark':
        paintPath(ctx,'M452 481 C452 476 459 475 461 480 C464 488 451 489 452 481Z',shadow);
        break;
      case 'sun-lines':
        ctx.globalAlpha=.64;
        line(ctx,'M270 310 Q318 301 366 306 M302 328 Q366 320 416 326 M216 434 L198 443 M497 434 L512 441 M242 469 Q268 480 300 472 M415 472 Q446 480 472 467 M287 611 Q270 627 269 647 M420 610 Q437 627 439 647',shadow,2.1);
        line(ctx,'M270 312 Q318 303 366 308 M242 471 Q268 482 300 474 M415 474 Q446 482 472 469',light,1.45);
        break;
    }
    ctx.restore();
  }

  function offsets(look,design,id) {
    const shape=shapes[design.shape] || shapes.oval;
    const role=roles[look.dialogueRole || look.portraitRole || look.temperaRole] || roles.hero;
    const [brow,mouth,tense]=expressions[design.expression] || expressions.easy;
    return {
      width:[0,1,2,3].map(i=>shape[i]*role[i]),
      brow:brow+(design.brow==='stern' ? 7 : 0), mouth, tense,
      eyebrow:design.brow==='heavy',
      eyeShape:design.eyeShape, noseShape:design.noseShape, lipShape:design.lipShape,
      eyeCenters:study[id].eyes.map(([x])=>(712-study[id].width)/2+x*study[id].width/study[id].guideWidth),
      sneer:design.expression==='sneer', wary:design.expression==='wary',
    };
  }

  function tensionField(x,y,a) {
    const falloff=(point,center,r)=>Math.max(0,1-Math.abs(point-center)/r);
    const smooth=(z)=>z*z*(3-2*z);
    const neck=smooth(falloff(y,741,160));
    const cheeks=smooth(falloff(y,513,171));
    const skull=smooth(falloff(y,219,177));
    const sides = 1+(a.width[0]-1)*skull+(a.width[1]-1)*cheeks+(a.width[2]-1)*neck;
    const brow=smooth(falloff(y,386,48));
    const mouth=smooth(falloff(y,645,48));
    const side=x<355 ? -1 : 1;
    const reach=Math.min(1,Math.abs(x-355)/78)*smooth(falloff(x,355,184));
    const bridge=smooth(falloff(x,355,114))*smooth(falloff(y,552,120));
    const noseTip=smooth(falloff(x,355,108))*smooth(falloff(y,584,93));
    const eyeCenter=a.eyeCenters[side<0 ? 0 : 1];
    const eyeCore=smooth(falloff(y,425,58))*smooth(falloff(x,eyeCenter,82));
    const eyeX=(x-eyeCenter)*(a.eyeShape.width-1)*eyeCore*1.65
      + side*a.eyeShape.spacing*(15*eyeCore+9*brow*smooth(falloff(x,eyeCenter,95)));
    const eyeY=((y-425)*(a.eyeShape.height-1)*1.8
      - side*(x-eyeCenter)*a.eyeShape.tilt*.22+(y<425 ? 1 : -1)*a.tense)*eyeCore;
    const eyebrow=(a.eyebrow?5:0)+a.brow*(.72+(1-reach)*.65)+(a.wary && x>355?-13:0);
    const lipsX=(x-355)*(a.lipShape.width-1)*mouth*smooth(falloff(x,355,152))*1.65;
    const lipsY=((y-645)*(a.lipShape.fullness-1)*1.60 + a.mouth*reach
      +(a.sneer && x>355 ? -26*reach : 0))*mouth;
    return [355+(x-355)*(sides+(a.noseShape.width-1)*bridge*1.1)
      + a.noseShape.curve*12*bridge + eyeX + lipsX,
      y+(y-427)*(a.width[3]-1)+eyebrow*brow+(a.noseShape.length-1)*76*noseTip + eyeY + lipsY];
  }

  function triangle(ctx,source,a,b,c,A,B,C) {
    const dx=b[0]-a[0], dy=c[1]-a[1];
    if(!dx||!dy)return;
    const d=(B[0]-A[0])/dx, e=(B[1]-A[1])/dx;
    const f=(C[0]-A[0]-(c[0]-a[0])*d)/dy;
    const g=(C[1]-A[1]-(c[0]-a[0])*e)/dy;
    ctx.save();
    const cx=(A[0]+B[0]+C[0])/3, cy=(A[1]+B[1]+C[1])/3;
    ctx.beginPath();
    for(const [i,p] of [A,B,C].entries()) {
      // Fractional overlap keeps sub-pixel seams from showing through adjacent triangles.
      const k=.48/Math.max(1,Math.hypot(p[0]-cx,p[1]-cy));
      const x=p[0]+(p[0]-cx)*k, y=p[1]+(p[1]-cy)*k;
      if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.clip();
    ctx.transform(d,e,f,g,A[0]-a[0]*d-a[1]*f,A[1]-a[0]*e-a[1]*g);
    ctx.drawImage(source,0,0);
    ctx.restore();
  }

  function warp(ctx,source,a) {
    const x=[0,95,162,207,242,263,285,311,333,355,378,401,425,447,468,503,548,620,712];
    const y=[0,130,248,336,366,386,401,415,425,437,453,480,516,550,578,601,622,637,645,654,675,701,748,790,860,912];
    // Keep the jaw and neck on the same mesh so their silhouettes stay connected.
    for(let r=1;r<y.length;r++) {
      const top=y[r-1], bottom=y[r], h=bottom-top;
      if(bottom<336){
        const A=tensionField(0,top,a), B=tensionField(712,bottom,a);
        ctx.drawImage(source,0,top,712,h,A[0],A[1],B[0]-A[0],B[1]-A[1]+.3);
        continue;
      }
      for(let c=1;c<x.length;c++){
        const left=x[c-1],right=x[c];
        const p=[left,top],q=[right,top],r=[left,bottom],s=[right,bottom];
        const P=tensionField(...p,a),Q=tensionField(...q,a),R=tensionField(...r,a),S=tensionField(...s,a);
        triangle(ctx,source,p,q,r,P,Q,R);
        triangle(ctx,source,r,s,q,R,S,Q);
      }
    }
  }

  const roleCovering = {
    hero:'hood', guard:'kettle', recruiter:'nasal', sergeant:'nasal',
    merchant:'cap', monk:'hood',
    farmer:'brim', smith:'coif', townswoman:'kerchief', noble:'brim',
  };
  function coveringOf(look,automatic=false) {
    const gear=root.stonebridgeGear;
    const role=look.stonebridgeHero ? 'hero' :
      look.dialogueRole || look.dialogueRole || look.portraitRole || look.temperaRole;
    const wear=gear.of(look) || (Object.hasOwn(gear.catalog,look.portraitHeadwear) ? look.portraitHeadwear : null) ||
      (look.crown ? 'crown' : automatic && !look.stonebridgeDialogue ? roleCovering[role] || 'cap' : null);
    if(!wear)return null;
    return {wear,color:gear.styleColor(look,wear),plume:look.plume || '#9b4635',crown:look.crown && wear!=='crown'};
  }

  function clipCoveredEars(ctx,cover) {
    if(cover?.wear!=='coif' && cover?.wear!=='kerchief')return;
    // Keep the face and neck visible inside the wrap. The ear silhouettes are
    // behind the side panels of the cloth, irrespective of the selected face.
    ctx.clip(new Path2D('M0 0H712V344H575 Q568 397 550 446 Q544 508 533 559 Q531 600 549 619 L712 628V920H0V628L161 619 Q181 600 177 559 Q165 508 161 446 Q143 397 137 344H0Z'));
  }

  function headwear(ctx,cover) {
    const {wear,color,plume,crown}=cover;
    const source=artwork.get('gear',wear);
    const art=vectorArt(source,'headwear:'+wear);
    const [x,y,width,height]=source.placement;
    const textile=['hood','coif','kerchief','cap','brim','furhat'].includes(wear);
    let shade=(pigment)=>pigment;
    if(textile)shade=gearStudyPalette(color);
    if(wear==='plumed' || wear==='crest') {
      const feather=gearStudyPalette(plume);
      shade=(pigment)=>{
        const red=Number.parseInt(pigment.slice(1,3),16);
        const green=Number.parseInt(pigment.slice(3,5),16);
        const blue=Number.parseInt(pigment.slice(5,7),16);
        return red>green*1.5 && red>green+24 && green<blue*1.6 ? feather(pigment) : pigment;
      };
    }
    function section(from,to,top,bottom){
      const vertical=(bottom-top)/((to-from)*source.height);
      ctx.save();
      if(source.bands)ctx.clip(new Path2D(`M${x-1} ${top-.4}h${width+2}v${bottom-top+.8}h-${width+2}Z`));
      ctx.translate(x,top-from*source.height*vertical);
      ctx.scale(width/source.width,vertical);
      ctx.lineJoin='round';
      ctx.fillStyle=shade(source.baseColor);
      ctx.fill(art.silhouette,'evenodd');
      ctx.clip(art.silhouette,'evenodd');
      layers(ctx,art.base,shade,1.3);
      layers(ctx,art.detail,shade,.85);
      ctx.restore();
    }
    if(source.bands) {
      for(let i=1;i<source.bands.length;i++){
        const [from,top]=source.bands[i-1];
        const [to,bottom]=source.bands[i];
        section(from,to,top,bottom);
      }
    }else section(0,1,y,y+height);
    if(crown)headwear(ctx,{wear:'crown',color:'#ba8b43'});
  }

  function paint(ctx,w,h,look,cover=coveringOf(look)) {
    const tempera=root.stonebridgeClassicTempera;
    const spriteLook=tempera.lookOf(look,look.dialogueRole || look.portraitRole,'classic-tempera-v02');
    const design=tempera.faceDesign(spriteLook);
    const role=look.dialogueRole || look.portraitRole || look.temperaRole;
    const elder=role==='elder'||look.old;
    const veteran=elder || role==='recruiter' || role==='sergeant';
    const scout=role!=='innkeeper' && look.stonebridgeDialogue && (look.seed % 2===1);
    const masculine=masculineStudies[design.shape];
    const standard=look.female ? (elder ? 'elder' : scout ? 'scout' : 'woman') :
      (!look.workshopFace && !look.stonebridgeHero && veteran ? 'veteran' :
        Object.hasOwn(study,masculine) ? masculine : 'man');
    const id=Object.hasOwn(study,look.portraitBase) ? look.portraitBase : standard;
    const style=look.portraitHairStyle || look.hairStyle || 'short';
    const color=look.hair || '#a8743e';
    const hair=(!cover || cover.wear==='crown') && style!=='bald';
    const facialFeatures=G.fig.features(look);
    const beardStyle=root.stonebridgeBeards.styleOf(look,facialFeatures);
    const required=[['faces',id], ...root.stonebridgeBeards.pieces(beardStyle).map(id=>['beard',id])];
    if(hair && artwork.has('hair',style)) required.push(['hair',style]);
    if(hair && style==='short') required.push(['reference','hero']);
    if(cover) required.push(['gear',cover.wear]);
    if(cover?.crown) required.push(['gear','crown']);
    const state=artwork.prepare(required);
    if(state!=='ready') return state;
    const source=faceBase(id,look.skin || '#e2b48c',look.eyes || '#5a6e48');
    const hairStudy=hair ? artwork.get('hair',style) : null;
    const [x,y,gearWidth,gearHeight]=cover ? artwork.get('gear',cover.wear).placement : [0,42,712,0];
    const [hairLeft,hairTop,hairRight,hairBottom]=hairStudy?.frame ||
      [0,hair && style==='bun' ? -22 : hair && style==='short' ? -4 : 42,712,890];
    const left=Math.min(x,hairLeft), top=Math.min(y,hairTop);
    const right=Math.max(x+gearWidth,hairRight), bottom=Math.max(y+gearHeight,hairBottom);
    const width=right-left, height=bottom-top;
    const scale=Math.min(w*.93/width,h*.94/height);
    const adjustment=offsets(look,design,id);
    ctx.save();
    ctx.translate((w-width*scale)*.5-left*scale,(h-height*scale)*.5-top*scale);
    ctx.scale(scale,scale);
    if(hair && !hairStudy && style!=='short')root.stonebridgeMenuHair.behind(ctx,style,color);
    ctx.save();
    clipCoveredEars(ctx,cover);
    if(beardStyle!=='clean' || (look.portraitMarking && look.portraitMarking!=='none')) {
      const face=canvas(dimensions.width,dimensions.height), c=face.getContext('2d');
      c.drawImage(source,0,0);
      paintMarking(c,look);
      root.stonebridgeBeards.portrait(c,look,facialFeatures,beardStyle,paintHairStudy);
      warp(ctx,face,adjustment);
    }else warp(ctx,source,adjustment);
    ctx.restore();
    if(hair){
      if(hairStudy)paintHairStudy(ctx,style,hairStudy,look.hair);
      else if(style==='short')root.stonebridgeReferenceFace.paintShortHair(ctx,look.hair);
      else root.stonebridgeMenuHair.foreground(ctx,style,color);
    }
    if(cover)headwear(ctx,cover);
    ctx.restore();
    return 'ready';
  }

  root.stonebridgePortraitRig={ paint, coveringOf, clipCoveredEars, headwear };
})(window);
