// V12.13. Occupants of fixed territories, independent of the route the player takes.
// All decisions run in world space on the fixed step. Zoom, inputs and FX never
// enter this stream. The view envelope also covers the old expedition arenas.
(() => {
  'use strict';
  const {min,max,hypot,round}=Math;
  const rules=Object.freeze({zoom:.625,tidalZoom:.5,guard:430,spacing:555,site:325,extra:8,
    cell:945,rest:36,check:2,peace:Object.freeze([.62,.42,.24]),pack:3});
  const clamp=(v,a,b)=>min(b,max(a,v));
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  function exposed(g,q,extra=0,zoom=g.tides?rules.tidalZoom:rules.zoom){
    const w=800/zoom,h=450/zoom,b=rules.guard+extra;
    const x=clamp(g.player.x,w,g.width-w),y=clamp(g.player.y,h,g.height-h);
    return Math.abs(q.x-x)<=w+b&&Math.abs(q.y-y)<=h+b
  }
  function clear(g,q){
    return distance(q,g.roam.land)>870&&g.roam.stops.every(p=>distance(p,q)>rules.site)
  }
  // Select an unseen, unoccupied berth. When an optional spawn cannot fit,
  // skip it. A required boss can always enter from the opposite map edge.
  function edge(g,optional=false,padding=0){
    const roll=g.roam.roll;
    let best,score=Infinity;
    for(let i=0;i<88;i++){
      const q={x:round(205+roll()*(g.width-410)),y:round(240+roll()*(g.height-480))};
      if(exposed(g,q,padding)||!clear(g,q)||g.enemies.some(e=>e.hp&&distance(q,e)<440+padding))continue;
      const d=distance(g.player,q);
      if(d<score){score=d;best=q}
    }
    if(best||optional)return best;
    return {x:g.player.x<g.width/2?g.width-110:110,y:clamp(g.player.y,165,g.height-165)}
  }
  function inhabit(g,t){
    const e=g.spawn(t.kind,t.x,t.y);
    e.peaceful=e.neutral=t.peace;
    t.id=e.id;t.ready=null;
    if(g.time>=60)e.speed*=e.type==='slime'?BayBalance.front.shotPace:BayBalance.front.mobPace
  }
  function supplement(g){
    // Fill sparse parts of the shore with opt-in fights. A separate stream
    // keeps all original placement rolls and the later edge patrols intact.
    const roll=BayRandom.stream('spawn',(g.seed??0)^0x53414e44^(g.stage<<24));
    const slots=g.roam.slots,occupied=[...slots,...g.camps];
    const viable=[],gap=rules.spacing**2;
    const square=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
    for(let k=0;k<850;k++){
      const q={x:round(250+roll()*(g.width-500)),y:round(275+roll()*(g.height-550)),score:Infinity};
      if(exposed(g,q)||!clear(g,q))continue;
      for(const t of occupied)q.score=min(q.score,square(q,t));
      if(q.score>=gap)viable.push(q)
    }
    for(let i=0;i<rules.extra;i++){
      let best;
      for(const q of viable)if(q.score>=gap&&(!best||q.score>best.score))best=q;
      if(!best)break;
      slots.push({x:best.x,y:best.y,peace:true,supplement:true,kind:roll()<.35?'slime':'crab'});
      for(const q of viable)q.score=min(q.score,square(q,best))
    }
  }
  function setup(g){
    const s=g.roam,roll=s.roll=BayRandom.stream('spawn',(g.seed??0)^0x524f414d^(g.stage<<24));
    s.stops=[...(g.tides?.boats||[]),g.letter,...g.props,...g.camps,...g.shrines,...(g.traces?.sites||[]),
      ...(g.explore?.sites||[]),...(g.regions?.nodes||[])].filter(Boolean);
    const slots=s.slots=[],cols=round(g.width/rules.cell),rows=round(g.height/rules.cell);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      for(let k=0;k<10;k++){
        const q={x:round((i+.18+.64*roll())*g.width/cols),y:round((j+.2+.6*roll())*g.height/rows)};
        if(exposed(g,q,0,rules.zoom)||!clear(g,q)||slots.some(t=>distance(q,t)<rules.spacing))continue;
        q.peace=roll()<rules.peace[BayRegions.zone(q,g)-1];
        q.kind=roll()<.26?'slime':'crab';
        slots.push(q);break
      }
    }
    if(g.tides){
      // Filter after drawing the original population so a wider view never
      // rerolls a peaceful resident elsewhere into a hostile one.
      s.slots=slots.filter(q=>!exposed(g,q));
      supplement(g)
    }
    for(const t of s.slots)inhabit(g,t);
    s.check=rules.check
  }
  function spawn(g,dt){
    const s=g.roam;
    if(g.boss||g.time>=g.bossAt-8)return;
    // The streak window belongs to actual contact, not to a distant spawn.
    for(const e of g.enemies)if(e.aggro&&e.school&&!e.school.started){
      e.school.started=true;g.front.chain=0;g.front.until=g.time+BayBalance.front.packTime;
      g.emit('shoal',e,{count:e.school.count})
    }
    if((s.check-=dt)>0)return;
    s.check=rules.check;
    const blocked=g.explore?.active||g.hunt?.active||g.regions?.trial||g.captains?.active;
    const live=new Set(g.enemies.filter(e=>e.hp>0).map(e=>e.id));
    for(const t of s.slots)if(!live.has(t.id)){
      t.ready??=g.time+rules.rest;
      if(!blocked&&g.time>=t.ready&&!exposed(g,t)&&!g.enemies.some(e=>distance(t,e)<350)){
        inhabit(g,t);break
      }
    }
    const schedule=g.expedition?BayBalance.expedition:BayBalance.pace;
    if(g.time>=g.eliteTimes[0]){
      g.eliteTimes.shift();
      const at=!blocked&&edge(g,true);
      if(at)BayFront.promote(g,g.spawn('crab',at.x,at.y,true))
    }
    if(g.time>=schedule.swells[g.front.next]){
      const count=min(rules.pack,schedule.packs[g.front.next++]);
      const at=!blocked&&edge(g,true,125);
      if(!at)return;
      const school={count,started:false},cfg=BayBalance.front;
      for(let i=0;i<count;i++){
        const e=g.spawn('crab',at.x+(i-1)*110,at.y+((i%2)?55:-55));
        e.school=school;e.shoal=true;e.r=round(e.r*.8);
        e.hp=e.maxHp=round(e.hp*cfg.hp);e.speed*=cfg.pace
      }
    }
  }
  const fighting=e=>e.hp>0&&!e.neutral&&(!e.roam||e.aggro);
  function engaged(g,p,range){
    let best=null;
    for(const e of g.enemies)if(fighting(e)){
      const d=distance(p,e)-e.r;
      if(d<range){best=e;range=d}
    }
    return best
  }
  globalThis.BayRoam=Object.freeze({rules,exposed,edge,setup,spawn,fighting,engaged});
})();
