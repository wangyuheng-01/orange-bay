// V12. Long sailing and melee ripostes. No renderer or random samples here.
(() => {
  'use strict';
  const cfg=BayBalance.expedition;
  function init(g){
    g.voyage={counters:0,anchors:0,refund:0};
    if(!g.expedition)return;
    g.bossAt=cfg.finalAt;
    g.eliteTimes=cfg.hunters.slice();
    BayCaptains.init(g);
    // Preserve the seeded deck and the first gift roll. The two extra
    // openings use the opposite boon and a late crisis, not guaranteed raids.
    const list=g.forecast;
    for(let i=0;i<3;i++)list[i].at+=cfg.events[i]-[39,65,98][i];
    const gift=list.some(x=>x.type==='tide')?'shower':'tide';
    list.push({at:cfg.events[3],type:gift},{at:cfg.events[4],type:'rift'});
    list.sort((a,b)=>a.at-b.at);
  }
  function beforeSpawn(g,dt){
    BayCaptains.step(g,dt);
    // If a duel runs long, display overtime and leave the last opening
    // intact. Never despawn a captain to put the last boss on the field.
    if(!g.boss&&g.time+1e-8>=g.bossAt&&!BayCaptains.ready(g))g.bossAt=g.time+dt;
  }
  function counter(g,e,attack,source){
    const cfgW=cfg.counter[g.weapon];
    if(!cfgW||!attack||!e.rest||e.punished||e.rush||e.winding||
       (source!=='melee'&&source!=='spear')||(!e.elite&&e.type!=='boss'))return 1;
    const p=g.player;
    if(Math.hypot(p.x-e.x,p.y-e.y)>e.r+cfgW.reach)return 1;
    e.punished=true;
    g.voyage.counters++;
    g.voyage.refund+=Math.min(p.specialCd,cfgW.weapon);
    p.specialCd=Math.max(0,p.specialCd-cfgW.weapon);
    p.dashCd=Math.max(0,p.dashCd-cfgW.move);
    p.inv=Math.max(p.inv,cfgW.safe);
    g.emit('riposte',e,{weapon:g.weapon,r:e.r});
    return 1+cfgW.bonus
  }
  // A break in a lone guardian's defence counts for staying in a tide circle,
  // not as a pull. Do not move the guardian outside its telegraph.
  function anchor(g,a){
    if(!g.voyage||g.weapon==='cannon')return false;
    return g.enemies.some(e=>e.hp>0&&(!g.awareness||!e.neutral)&&(e.elite||e.type==='boss')&&
      Math.hypot(e.x-a.x,e.y-a.y)<=e.r+BayBalance.synergy.orbit)
  }
  function stats(g){
    return {...g.voyage,refund:+g.voyage.refund.toFixed(3)}
  }
  globalThis.BayVoyage=Object.freeze({init,beforeSpawn,counter,anchor,stats});
})();
