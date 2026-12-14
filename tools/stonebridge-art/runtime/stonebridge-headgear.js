/* V02 headgear silhouettes, fitted to the figure's front, profile and rear. */
(function(root){
  'use strict';
  const G=root.Crownless.gfx;
  const tone=G.tone;
  const catalog={
    kettle:['Kettle helmet','helmet'], nasal:['Nasal helmet','helmet'],
    spangen:['Spangenhelm','helmet'], sallet:['Sallet','helmet'],
    bascinet:['Bascinet','helmet'], great:['Great helm','helmet'],
    plumed:['Plumed helmet','helmet'], crest:['Crested helmet','helmet'],
    cap:['Wool cap','hat'], brim:['Brimmed hat','hat'], hood:['Travel hood','helmet'],
    coif:['Linen coif','hat'], kerchief:['Kerchief','hat'], furhat:['Fur hat','helmet'],
    crown:['Royal circlet','crown'],
  };
  const domes={
    pointed:['M-14 -83 Q-14 -94 0 -105 Q13 -94 14 -83 Q0 -86 -14 -83Z',
      'M-15 -83 Q-14 -97 -3 -105 Q11 -98 15 -83Z',
      'M-15 -81 Q-13 -97 0 -105 Q13 -97 15 -81 Q0 -77 -15 -81Z'],
    rounded:['M-15 -83 Q-15 -101 0 -103 Q14 -103 15 -83 Q0 -86 -15 -83Z',
      'M-16 -84 Q-16 -101 -2 -103 Q11 -103 14 -85Z',
      'M-15 -79 Q-17 -101 0 -103 Q16 -101 15 -79 Q0 -75 -15 -79Z'],
    tall:['M-15 -80 Q-16 -97 0 -108 Q16 -97 15 -80 L12 -76 L10 -84 Q0 -87 -10 -84 L-12 -76Z',
      'M-17 -74 Q-16 -98 -5 -108 Q8 -102 15 -88 L12 -83 L5 -85 Q-1 -84 -2 -73Z',
      'M-16 -75 Q-15 -98 0 -108 Q15 -98 16 -75 Q0 -71 -16 -75Z'],
    visor:['M-17 -79 Q-16 -102 0 -103 Q16 -102 17 -79 L14 -72 11 -77 Q0 -80 -11 -77 L-14 -72Z',
      'M-23 -75 Q-17 -83 -16 -91 Q-11 -105 1 -103 Q13 -100 16 -89 L16 -79 L7 -75Z',
      'M-17 -74 Q-17 -102 0 -103 Q17 -102 17 -74 Q0 -70 -17 -74Z'],
    bucket:['M-16 -66 L-16 -94 Q-16 -102 0 -104 Q16 -102 16 -94 L16 -66 Q0 -62 -16 -66Z M-11 -84 H11 V-81 H-11Z',
      'M-17 -66 L-17 -97 Q-12 -104 -1 -104 Q12 -104 16 -98 L17 -67 Q0 -62 -17 -66Z M5 -85 H18 V-82 H5Z',
      'M-16 -66 L-16 -95 Q-14 -104 0 -103 Q14 -104 16 -95 L16 -66 Q0 -62 -16 -66Z'],
  };
  const bands={
    wide:['M-22 -84 Q0 -91 22 -84 L19 -79 Q0 -83 -19 -79Z',
      'M-24 -84 Q0 -90 23 -83 L21 -79 -23 -79Z',
      'M-22 -82 Q0 -88 22 -82 L19 -77 Q0 -74 -19 -77Z'],
    thin:['M-15 -85 Q0 -89 15 -85 L14 -81 Q0 -85 -14 -81Z',
      'M-16 -85 Q-1 -89 16 -84 L15 -80 Q0 -83 -15 -81Z',
      'M-15 -82 Q0 -80 15 -82 L14 -77 Q0 -74 -14 -77Z'],
    straw:['M-24 -83 Q0 -90 24 -83 L21 -79 Q0 -82 -21 -79Z',
      'M-24 -83 Q0 -90 24 -82 L21 -78 Q0 -81 -22 -79Z',
      'M-23 -81 Q0 -88 23 -81 L21 -77 Q0 -74 -21 -77Z'],
    fur:['M-16 -90 Q0 -96 16 -90 L17 -82 14 -80 9 -82 5 -80 0 -82 -5 -80 -10 -82 -15 -80 -17 -83Z',
      'M-18 -90 Q-3 -94 15 -89 L16 -82 10 -81 5 -83 0 -81 -6 -82 -12 -80 -18 -83Z',
      'M-17 -90 Q0 -94 17 -90 L16 -81 10 -79 5 -81 0 -79 -6 -81 -12 -79 -17 -82Z'],
  };
  const cloth={
    hood:['M-19 -58 Q-23 -77 -16 -91 Q-11 -102 0 -104 Q17 -100 19 -85 L19 -58 Q0 -48 -19 -58Z M-11 -75 Q-12 -89 0 -94 Q12 -89 11 -75 Q9 -65 0 -62 Q-9 -65 -11 -75Z',
      'M-23 -59 Q-21 -81 -13 -95 Q-2 -107 11 -96 L15 -86 L15 -70 L6 -61 Q-1 -51 -23 -59Z M-5 -81 Q-1 -93 9 -91 L16 -84 L16 -73 Q7 -65 1 -67 Q-5 -71 -5 -81Z',
      'M-20 -58 Q-22 -80 -14 -93 Q-8 -103 0 -104 Q14 -102 20 -83 L20 -58 Q0 -50 -20 -58Z'],
    coif:['M-16 -77 Q-17 -97 0 -101 Q17 -97 16 -77 L11 -66 0 -61 -11 -66Z M-12 -78 Q-12 -91 0 -93 Q12 -91 12 -78 L8 -67 0 -64 -8 -67Z',
      'M-17 -77 Q-16 -96 -4 -101 Q10 -101 14 -87 L14 -72 L3 -62 -11 -67Z M-6 -82 Q0 -94 9 -91 L15 -86 L15 -75 L5 -66 Q-3 -70 -6 -82Z',
      'M-17 -76 Q-17 -98 0 -101 Q17 -98 17 -76 L10 -67 0 -62 -10 -67Z'],
    kerchief:['M-15 -74 Q-20 -95 -3 -102 Q13 -102 17 -90 L17 -76 22 -68 17 -66 12 -72 10 -84 Q0 -89 -11 -84 L-13 -73Z',
      'M-19 -73 Q-22 -91 -9 -101 Q6 -103 14 -89 Q7 -86 -1 -85 L-7 -74 -13 -70 -15 -64Z',
      'M-16 -76 Q-20 -96 0 -102 Q18 -97 17 -76 L4 -70 9 -61 3 -60 -1 -67 -5 -63 -8 -67 -4 -72Z'],
  };
  const trim={
    nose:['M-1.6 -85 H2 L1.6 -75 Q0 -73 -1.6 -75Z','M12 -86 L16 -85 L16 -74 H13Z'],
    mail:['M-15 -80 Q-17 -69 -14 -62 L14 -62 Q17 -69 15 -80 H10 L8 -66 H-8 L-10 -80Z',
      'M-18 -80 L-17 -66 Q-11 -62 4 -61 L8 -67 -3 -70 -3 -81Z',
      'M-16 -82 L-17 -65 Q0 -56 17 -65 L16 -82Z'],
    cheeks:['M-14 -83 L-9 -83 -10 -73 -15 -74Z M14 -83 L9 -83 10 -73 15 -74Z',
      'M-9 -85 L-2 -84 -2 -75 -7 -74Z'],
    plumed:['M-2 -101 Q1 -115 15 -114 Q21 -113 24 -108 Q12 -110 5 -100Z',
      'M-1 -102 Q-10 -119 -24 -110 Q-16 -109 -10 -101Z',
      'M1 -102 Q-4 -117 -21 -109 Q-13 -109 -4 -100Z'],
    crest:['M-3 -102 Q0 -114 3 -102 L2 -97 H-2Z',
      'M-15 -100 Q-15 -115 -4 -115 Q9 -114 13 -104 L8 -101 -7 -103Z',
      'M-3 -103 Q0 -115 3 -103 L2 -96 H-2Z'],
    crown:['M-14 -84 L-15 -95 -10 -92 -7 -98 -4 -92 0 -102 4 -92 7 -98 10 -92 15 -95 14 -84 Q0 -81 -14 -84Z',
      'M-16 -87 L-16 -97 -12 -92 -7 -100 -4 -94 3 -101 6 -93 13 -95 12 -86Z',
      'M-14 -84 L-15 -95 -8 -92 -4 -98 0 -92 5 -98 10 -92 15 -95 14 -84 Q0 -80 -14 -84Z'],
  };
  const palette={cap:'#8c573f',brim:'#ab8754',furhat:'#765941',hood:'#76604b',coif:'#d3c4a4',kerchief:'#98714f'};
  const metal='#8d9d9b';
  function styleColor(look,wear){
    const base=palette[wear];
    if(!base)return wear==='crown' ? '#ba8b43' : metal;
    const dye=wear==='hood' ? look.hoodColor || look.cloak : wear==='cap' ? look.capColor : look.hatColor;
    const chosen=look.workshopDye || dye || (wear!=='coif' && wear!=='brim' && wear!=='furhat' && look.tunic);
    return typeof chosen==='string' && /^#[0-9a-f]{6}$/i.test(chosen) ? chosen : base;
  }
  function of(look){
    const wear=look.helmet || look.hat;
    return Object.hasOwn(catalog,wear) ? wear : null;
  }
  function sprite(ctx,look,side,back,wear=of(look)){
    if(!wear)return false;
    const index=side?1:back?2:0;
    const color=styleColor(look,wear);
    const plume=look.plume || '#9b4635';
    const point=['nasal','plumed','crest'].includes(wear);
    const dome=point?'pointed':wear==='bascinet'?'tall':wear==='sallet'?'visor':wear==='great'?'bucket':'rounded';
    const isCloth=Object.hasOwn(palette,wear);
    function paint(d,tint,width=1.15){
      if(!d)return;
      const path=new Path2D(d);
      const wash=ctx.createLinearGradient(-11,-104,12,-70);
      wash.addColorStop(0,tone(tint,.34));
      wash.addColorStop(.42,tint);
      wash.addColorStop(1,tone(tint,-.32));
      ctx.fillStyle=wash;
      ctx.fill(path,'evenodd');
      ctx.strokeStyle=tone(tint,-.56);
      ctx.lineWidth=width;
      ctx.stroke(path);
    }
    function seam(d,tint,width){
      ctx.strokeStyle=tint;
      ctx.lineWidth=width;
      ctx.stroke(new Path2D(d));
    }
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    if(wear==='crown'){
      paint(trim.crown[index],color);
      seam('M-10 -86 H10',tone(color,.43),.85);
    }else if(cloth[wear]){
      paint(cloth[wear][index],color);
      seam(back?'M-1 -99 Q-5 -81 -2 -65':side?'M-15 -73 Q-15 -91 -5 -96':'M-14 -72 Q-16 -91 -5 -96',tone(color,.26),.8);
    }else{
      if(wear==='bascinet')paint(trim.mail[index],'#78807c');
      if(wear==='plumed'||wear==='crest')paint(trim[wear][index],plume);
      paint(domes[dome][index],color);
      if(wear==='spangen'){
        seam(index===1?'M-3 -102 Q-6 -94 -5 -84':'M0 -102 V-85','#ae9154',2.2);
        paint(trim.cheeks[index],tone(color,-.13),.8);
      }
      if(wear!=='great'&&wear!=='bascinet'){
        const band=wear==='kettle'?'wide':wear==='brim'?'straw':wear==='furhat'?'fur':'thin';
        paint(bands[band][index],tone(color,isCloth?-.12:.12),.9);
      }
      if(point)paint(trim.nose[index],color,.9);
      if(wear==='great'&&!back)seam('M2 -76 H4 M6 -76 H8 M2 -73 H4 M6 -73 H8',tone(color,-.52),.92);
      seam(side?'M-10 -96 Q-6 -101 -1 -99':'M-9 -93 Q-6 -98 -2 -99',tone(color,.47),1);
    }
    ctx.restore();
    return true;
  }
  root.stonebridgeGear={catalog,of,styleColor,sprite};
})(window);
