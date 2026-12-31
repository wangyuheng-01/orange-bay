// 破潮远征. One clock, one loadout and one replay through both shores.
(() => {
  'use strict';
  const cfg=Object.freeze({
    duration:270,recovery:.25,arrival:1.62,bossHP:15100,
    retreat:Object.freeze([385,318]),aim:120,tilt:.35,radius:Object.freeze([202,212]),
    xp:Object.freeze({shoal:1,crab:2,slime:3,fish:2,jelly:3,urchin:4,elite:10,sentry:14,hunter:17,raider:21,warden:26}),
    costs:Object.freeze([36,38,39,40,40,41,42,43,44,45,46,47]),
    // V12.2 had two forced commanders with lengthy spawn gaps around them.
    phases:Object.freeze([{until:69,gap:2.25,cap:5,ranged:1},{until:100,gap:3.2,cap:4,ranged:1},
      {until:172,gap:2.38,cap:5,ranged:2},{until:210,gap:2.95,cap:4,ranged:2},
      {until:262,gap:2.55,cap:5,ranged:2},{until:Infinity,gap:0}].map(Object.freeze))
  });
  function cost(level){
    return cfg.costs[level-1]??cfg.costs.at(-1)+(level-cfg.costs.length)*3
  }
  function xp(g,e){
    if(e.nestId)return e.type==='slime'?BayExplore.cfg.blueXp:BayExplore.cfg.redXp;
    const t=cfg.xp;
    if(e.huntId)return e.tier===2?t.warden:t.sentry;
    if(e.raider)return t.raider;
    if(e.hunter)return t.hunter;
    if(e.elite)return t.elite;
    if(e.shoal)return t.shoal;
    return t[e.species]||t[e.type]||t.crab
  }
  function init(g){
    g.bossAt=cfg.duration;g.captains.nextAt=Infinity;
    g.player.nextXp=cost(1);
  }
  function loot(g,e,star){
    if(g.survey)return;
    const value=xp(g,e),a=g.rng.loot()*Math.PI*2;
    const gem={x:e.x,y:e.y,age:0,vx:140*Math.cos(a),vy:140*Math.sin(a),attracted:false,xp:value};
    g.gems.push(gem);
    if(star)g.gems.push({...gem,vx:-gem.vy,vy:gem.vx,star:true,xp:1});
    if(!e.elite&&g.encounter?.type==='tide')g.gems.push({...gem,vx:-gem.vx,vy:-gem.vy,bonus:true});
  }
  function credit(g,n){
    if(g.survey)return;
    g.player.xp+=n;g.crossing.xp+=n;
  }
  function enter(g){
    const s=g.crossing,p=g.player;
    if(g.explore)BayExplore.leave(g);
    s.phase='boss';s.at=g.time;
    // Carry uncollected drops, permanent orbiting allies, upgrades and resources.
    // Clear only the old battlefield and attacks committed against its actors.
    s.banked=g.survey?0:g.gems.reduce((sum,o)=>sum+(o.xp||1),0);
    credit(g,s.banked);
    g.gems.length=0;g.enemies.length=0;
    g.objects=g.objects.filter(o=>o.type==='orb');
    g.swing=g.repeatWave=null;g.attackBuffer=g.peelsLeft=0;
    g.encounter=null;g.forecast=[];g.props=[];g.camps=[];g.shrines=[];
    g.hunt.active=0;
    Object.assign(g.front,{tell:null,after:null,queue:[],until:0,chain:0});
    Object.assign(g.regions,{nodes:[],trial:null,tell:null,bolt:null,nova:null,flare:null,owner:0});
    Object.assign(g.style,{anchor:null,marks:[],echoes:[],trails:[]});
    Object.assign(p,{x:1390,y:936,dir:1,angle:0,moveAngle:null,dashTime:0,lunge:false,
      charge:0,charging:false,chargeProgress:0,inv:1,brace:0,attackCd:0});
    g.walkX=g.walkY=0;g.dashHits.clear();
    g.trial={reversal:true,reflection:null,stagger:0,reversals:0,casts:0,phase:3,reason:'',
      captainAt:g.time,open:false,clean:false,counters:0,dodges:0};
    const spec=BayCaptains.cfg[1],e=g.spawn('crab',1840,896,true);
    delete e.species;
    Object.assign(e,{captain:1,title:spec.title,r:spec.r,angle:Math.PI,dir:-1,speed:spec.speed,
      hp:cfg.bossHP,maxHp:cfg.bossHP,rest:0,cd:cfg.arrival});
    if(g.beacon)BayBell.setup(g);
    g.captains.active=e;g.captains.at.push(g.time);
    g.emit('crossing',e);
    const hp=p.hp;g.heal(Math.round(p.maxHp*cfg.recovery));s.healed=p.hp-hp;
    if(!g.survey&&p.xp>=p.nextXp)g.levelUp();
  }
  function stats(g){
    const {phase,xp,at,healed,banked}=g.crossing;
    return {phase,xp,at,healed,banked}
  }
  globalThis.BayCrossing=Object.freeze({cfg,init,cost,xp,loot,credit,enter,stats});
})();
