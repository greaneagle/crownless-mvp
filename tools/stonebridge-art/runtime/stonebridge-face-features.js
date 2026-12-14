/* Each selection describes the same facial proportions in both V02 renderers. */
(function(root){
  'use strict';
  const eyes={
    natural:{label:'Natural',width:1,height:1,tilt:0,spacing:0,fold:0},
    almond:{label:'Almond',width:1.13,height:.86,tilt:1,spacing:0,fold:0},
    round:{label:'Round',width:.98,height:1.29,tilt:0,spacing:0,fold:0},
    hooded:{label:'Hooded',width:1.06,height:.73,tilt:-.42,spacing:0,fold:1},
    wide:{label:'Wide-set',width:1.01,height:1.03,tilt:0,spacing:1.05,fold:0},
    downturned:{label:'Downturned',width:1.05,height:1,tilt:-1.22,spacing:0,fold:0},
  };
  const noses={
    natural:{label:'Natural',width:1,length:1,curve:0,profile:'straight'},
    straight:{label:'Straight',width:.86,length:1.08,curve:0,profile:'straight'},
    button:{label:'Button',width:.86,length:.72,curve:-1,profile:'soft'},
    broad:{label:'Broad',width:1.41,length:.99,curve:0,profile:'broad'},
    long:{label:'Long',width:.95,length:1.31,curve:0,profile:'straight'},
    arched:{label:'Arched',width:1.04,length:1.16,curve:1,profile:'arched'},
  };
  const lips={
    natural:{label:'Natural',width:1,fullness:1},
    narrow:{label:'Narrow',width:.77,fullness:1},
    wide:{label:'Wide',width:1.22,fullness:1},
    thin:{label:'Thin',width:1,fullness:.64},
    full:{label:'Full',width:1.04,fullness:1.36},
  };
  root.stonebridgeFaceFeatures={eyes,noses,lips};
})(window);
