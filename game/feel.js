// V8. Values are in seconds and world pixels, independent of simulation balance.
(() => {
  'use strict';
  const impact = {
    // knock is visual recoil of the camera. AI, hitboxes and velocity are unaffected.
    melee: { stop:.044, knock:6.5, radius:40, color:'#ffac32', sound:'hit', volume:.93 },
    spear: { stop:.022, knock:4.8, radius:35, color:'#31c9da', sound:'pierce', volume:.83 },
    pearl: { stop:.008, knock:2.6, radius:31, color:'#97b6ff', sound:'bounce', volume:.81 },
    heavy: { stop:.084, knock:12,  radius:57, color:'#ff9430', sound:'crush', volume:1 },
    jab:   { stop:.043, knock:7.3, radius:42, color:'#1ccfc6', sound:'pierce', volume:1.06 },
    shell: { stop:.031, knock:6.1, radius:40, color:'#b4adff', sound:'bounce', volume:1.10 },
    lift:  { stop:.052, knock:7.3, radius:45, color:'#ffa81f', sound:'lift', volume:1.03 },
    gold:  { stop:.046, knock:8.8, radius:54, color:'#ffc538', sound:'riposte', volume:.94 },
    proc:  { stop:0,    knock:0,   radius:26, color:'#ffca4b', sound:'hit', volume:.47 }
  };
  function contact(source,combo,lift) {
    if(source==='spear')return combo===3?impact.jab:impact.spear;
    if(source==='pearl')return combo===3?impact.shell:impact.pearl;
    if(source==='melee')return combo===3?impact.heavy:lift?impact.lift:impact.melee;
    if(source==='gold')return impact.gold;
    return impact.proc
  }
  globalThis.BayFeel = {
    contact,impact,flash:.45,crit:{stop:.014,knock:2.3,scale:1.18},
    motion:{settle:.042,release:21,brace:26,rebound:.04,recover:.138},
    shake:{decay:15,frequency:55,zoom:.00155,max:12,stopCap:.096},
    recoil:{life:.205,compress:.15,light:7,heavy:12,face:.58},
    particles:{maxChips:82,maxImpacts:14,maxNumbers:14,mergeWindow:.105},
    streak:{window:1.35,first:3,interval:5},
    atmosphere:{day:.075,night:.08,fade:.085},
    sound:{voices:24,reserved:3,priority:new Set(['warnShot','warnLine','warnCircle','level','hurt','boss','win','lose'])}
  };
})();
