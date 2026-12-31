// A committed strike samples the player's feet once. The same plan feeds both renderers.
(()=>{
  'use strict';
  const {PI,cos,sin,hypot,atan2}=Math;
  const styles={
    crab:['夹击',.64,.30,118,.64],fish:['突咬',.58,.21,145,.56],
    urchin:['棘刺',.81,1,96,.85],slime:['弹跳',.76,1,82,.76],
    heavy:['横扫',.78,.51,145,.8]
  };
  function inside(m,p){
    const a=atan2(p.y-m.y,p.x-m.x)-m.dir;
    return hypot(p.x-m.x,p.y-m.y)<=m.reach&&(m.half===PI||Math.abs(atan2(sin(a),cos(a)))<=m.half)
  }
  function arm(g,e,d){
    if(e.captain||e.type==='boss'||e.nestId||e.winding||e.rush||e.stun||e.rest)return false;
    const style=e.type==='slime'?'slime':e.species==='urchin'?'urchin':e.elite?'heavy':e.species==='fish'?'fish':'crab';
    const [name,wind,arc,r,rest]=styles[style],reach=e.r+r;
    if(d>reach*.84)return false;
    e.melee={style,name,wind,left:wind,half:PI*arc,dir:e.angle,x:e.x,y:e.y,reach,rest};
    g.emit('warning',e,{r:reach,length:0,melee:true});return true
  }
  function step(g,e,dt,damage){
    const m=e.melee;
    if(!m)return false;
    if(e.neutral||e.roam&&!e.aggro||e.winding||e.rush||e.stun>.26||hypot(e.x-m.x,e.y-m.y)>56){
      e.melee=null;return false
    }
    if(e.freeze||e.stun&&m.left>0)return true;
    const prev=m.left;m.left-=dt;
    if(prev>0&&m.left<=0){
      e.rest=m.rest;
      if(inside(m,g.player))g.hurt(e.elite?damage.elite:e.type==='slime'?damage.slime:damage.crab,{...m,caster:e,bite:m.name})
    }
    if(m.left<-.20)e.melee=null;
    return true
  }
  globalThis.BayBite=Object.freeze({arm,step,inside})
})();
