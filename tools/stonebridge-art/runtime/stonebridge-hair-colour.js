/* Translate the value range of each painted lock study to the selected swatch.
   The source supplies light and shade. The selected colour supplies the hue. */
(function(root){
  'use strict';
  const ranges={
    short:[26,79,132], crop:[38,65,111], 'side-part':[34,61,116],
    fringe:[38,68,113], receding:[36,61,111], long:[32,62,121],
    bun:[32,60,111], braid:[33,62,118], tied:[32,61,117],
    'braided-crown':[23,66,139], 'court-curls':[23,50,121], 'half-up':[30,60,125],
    'beard:short':[31,70,120], 'beard:full':[30,63,119], 'beard:forked':[30,63,116],
    'beard:goatee':[30,66,121], 'beard:lip-full':[34,66,131],
    'beard:lip-goatee':[37,68,132], 'beard:lip-standalone':[35,71,135],
  };
  const unpack=(hex)=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
  const luma=([r,g,b])=>.2126*r+.7152*g+.0722*b;
  const mix=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
  const hex=(rgb)=>'#'+rgb.map(value=>Math.round(value).toString(16).padStart(2,'0')).join('');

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

  root.stonebridgeHairColour={ ramp,palette };
})(window);
