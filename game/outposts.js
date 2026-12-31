// V12.7 · The original shore sits at a fixed offset inside the larger island.
// Only new voyages use these positions. Rendering and rules share world units.
(() => {
  'use strict';
  const size=Object.freeze({width:9600,height:5400});
  const offset=Object.freeze({x:2400,y:1350});
  const fixed=rows=>Object.freeze(rows.map(Object.freeze));
  function shift(rows){
    return rows.map(([x,y,...rest])=>[x+offset.x,y+offset.y,...rest])
  }

  // Same ids on both islands. The west and south-west hold easier camps;
  // the three wardens patrol the eastern shore. Keep them off the prop rings.
  const dens=fixed([
    [1180,850,1],[1510,3380,1],[2880,4750,1],
    [6780,760,2],[8840,1980,2],[8920,4380,2]
  ]);
  const sites=fixed([
    [495,455,'spring'],[7540,545,'spring'],[1970,2550,'spring'],
    [7960,2570,'spring'],[1970,4440,'spring'],[5640,4550,'spring'],
    [9110,510,'altar'],[7760,4460,'altar']
  ]);
  const props=fixed([
    ['stall',5650,830],['stall',550,1680],['stall',8400,3570],['stall',1030,4880],
    ['bell',2010,495],['bell',480,3300],['bell',7630,1840],['bell',3870,4660],['bell',7370,4980],
    ['turret',3710,575],['turret',8420,1020],['turret',850,2475],['turret',9140,2960],['turret',6530,4840]
  ]);

  // One node per pool. None of these rolls alters a reward, encounter, enemy
  // or the original four resource pools. Re-reading the layout is idempotent.
  const pools=[
    ['shell',[2760,830],[2610,875],[2850,710]],
    ['shell',[4740,700],[4630,585],[4865,755]],
    ['shell',[1520,1610],[1420,1710],[1680,1660]],
    ['sand',[610,4080],[485,4160],[735,4000]],
    ['sand',[7600,3460],[7695,3575],[7480,3370]],
    ['sand',[4870,4790],[4750,4710],[5000,4870]],
    ['sand',[8190,4970],[8080,4850],[8340,4930]]
  ];
  // Reserve the possible landing sites, so a fresh seed never leaves
  // shadows baked under a tree that moved between runs.
  const clearings=fixed(pools.flatMap(pool=>pool.slice(1)));
  function resources(g){
    if(!g.vast)return [];
    const roll=BayRandom.stream('event',(g.seed??0)^0x4f55544c^(g.stage<<28));
    return pools.map(pool=>{
      const [x,y]=pool[1+Math.floor(roll()*(pool.length-1))];
      return {x,y,type:pool[0]}
    })
  }
  // A moving player can cross an entire outer shore faster than a trailing
  // crab can see them. Let some ordinary reinforcements enter from the next
  // offscreen lane. The heading is sampled once, and the destination remains
  // fixed by BayAwareness.arrival. Neither the rate nor the pack cap changes.
  function lane(g){
    const fallback=g.edgePoint(),p=g.player,vx=g.walkX,vy=g.walkY;
    if(Math.hypot(vx,vy)<1||
      (p.x>=offset.x&&p.x<=g.width-offset.x&&p.y>=offset.y&&p.y<=g.height-offset.y))return fallback;
    // Retain the ordinary edge roll count. The extra lane decision never
    // draws on the shared spawn, loot, combat or encounter sequence.
    const roll=BayRandom.stream('spawn',(g.seed??0)^0x57534c4e^Math.imul(g.nextId,0x9e3779b1));
    if(roll()>=.7)return fallback;
    const cx=Math.max(880,Math.min(g.width-880,p.x)),cy=Math.max(495,Math.min(g.height-495,p.y));
    const tx=vx?(cx+980*Math.sign(vx)-p.x)/vx:Infinity;
    const ty=vy?(cy+595*Math.sign(vy)-p.y)/vy:Infinity;
    const t=Math.min(tx,ty),side=(roll()<.5?-1:1)*(135+180*roll());
    const x=p.x+t*vx+(ty<tx?side:0),y=p.y+t*vy+(tx<=ty?side:0);
    if(x<95||x>g.width-95||y<115||y>g.height-115||
      g.enemies.some(e=>e.hp&&Math.hypot(e.x-x,e.y-y)<158))return fallback;
    return {x,y}
  }
  globalThis.BayOutposts=Object.freeze({size,offset,shift,dens,sites,props,resources,clearings,lane});
})();
