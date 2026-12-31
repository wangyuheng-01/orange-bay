// Single adapter for older bay.* preferences and V7 input timing.
(() => {
  'use strict';
  const defaults=Object.freeze({'v1213.sight':'wide','v1211.intro':false,'v1212.intro':false,'v129.pages':0,'v124.slow':true,mute:false,'v2.auto':false,shake:true,'v4.model':true,'v7.flash':.45,best:0,'v3.build':{}});
  function get(k){
    const fallback=defaults[k];
    try{
      const value=JSON.parse(localStorage.getItem('bay.'+k));
      if(k==='v1213.sight')return ['wide','far','near'].includes(value)?value:fallback;
      if(k==='v7.flash')return [0,.45,1].includes(value)?value:fallback;
      if(k==='v129.pages')return Number.isInteger(value)&&value>=0&&value<=3?value:0;
      if(k==='best')return Number.isSafeInteger(value)&&value>=0?value:fallback;
      if(k==='v3.build')return value&&typeof value==='object'&&!Array.isArray(value)?value:{};
      return typeof value==='boolean'?value:fallback
    }catch{return fallback}
  }
  function set(k,v){
    try{localStorage.setItem('bay.'+k,JSON.stringify(v));return true}catch{return false}
  }
  globalThis.BayProfile={get,set,defaults};
  // Fixed steps at 120 Hz. Release always stops movement immediately.
  globalThis.BayTiming=Object.freeze({step:1/120,maxFrame:.1,startSpeed:.72,rampSteps:4,deadZone:.09,queueSteps:10});
})();
