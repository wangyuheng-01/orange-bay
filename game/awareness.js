// V12.6 · Patrol and pursuit for the shore. Only a hit provokes a resident.
// All distances are centre-to-centre, timers use fixed simulation seconds.
(() => {
  'use strict';
  const {max,min,hypot,atan2,cos,sin}=Math;
  const profile=(notice,release,delay,roam,pace)=>Object.freeze({notice,release,delay,roam,pace});
  const rules=Object.freeze({
    crab:profile(465,715,1.25,245,61), slime:profile(545,790,1.4,235,54),
    shoal:profile(520,740,1.2,260,77), hunter:profile(640,860,1.55,335,86),
    raider:profile(680,905,1.7,315,82),
    sentry:profile(0,795,1.55,325,78), warden:profile(0,890,1.85,375,69)
  });
  // Survey profile: unlike old landing waves, every patrol has a territory.
  // The danger band is fixed at birth. A patrol crossing the painted line
  // never gains range in the middle of a pursuit.
  const field=(notice,release,delay,roam,pace,home)=>Object.freeze({notice,release,delay,roam,pace,home});
  const shores=Object.freeze([0,1,2].map(i=>Object.freeze({
    maxActive:i+1,gap:[.95,.72,.55][i],
    crab:field(245+25*i,390+30*i,.42,170,49,525+60*i),
    slime:field(300+25*i,435+30*i,.50,155,44,540+60*i),
    shoal:field(245+25*i,390+30*i,.42,175,63,540+60*i),
    hunter:field(340+25*i,495+30*i,.60,205,70,665+60*i),
    raider:field(340+25*i,495+30*i,.60,205,70,665+60*i),
    sentry:field(0,585,.70,295,78,830),
    warden:field(0,665,.80,355,69,945)
  })));
  const rest=Object.freeze({landing:650,site:280,cooldown:3.2,returnSpeed:174});
  // A creature hit by the player follows a moving opponent. Its patrol
  // centre is a destination for the way back, never a mid-duel reset.
  const pursuit=Object.freeze({margin:190,minRange:650,grace:2.4,away:1.5,guardAway:1.8});
  function spec(e){
    const f=e.roam?.field;
    if(f)return e.huntId?(e.tier===2?f.warden:f.sentry):e.raider?f.raider:
      e.hunter?f.hunter:e.shoal?f.shoal:e.type==='slime'?f.slime:f.crab;

    return e.huntId?(e.tier===2?rules.warden:rules.sentry):e.raider?rules.raider:
      e.hunter?rules.hunter:e.shoal?rules.shoal:e.type==='slime'?rules.slime:rules.crab
  }
  const init=()=>({alerts:0,provoked:0,lost:0});
  const stats=g=>({...g.awareness});
  function register(g,e){
    if(!g.awareness||g.trial||e.type==='boss'||e.captain)return;
    // A private waypoint sequence never consumes spawn, combat or reward rolls.
    e.aggro=false;e.aggroAt=e.lostAt=null;e.disengage=0;
    e.roam={cx:e.x,cy:e.y,x:e.x,y:e.y,wait:0,inbound:false,
      seed:(g.seed^Math.imul(e.id,0x9e3779b1))>>>0}
    if(g.roam)e.roam.field=shores[BayRegions.zone(e,g)-1]
  }
  function roll(r){
    r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0;
    return r.seed/4294967296
  }
  const bounded=(v,m,extent)=>max(m,min(v,extent-m));
  function arrival(g,e){
    // Offscreen reinforcements cross the original landing site once. Commit
    // to a fixed location at spawn; never home on a player outside the circle.
    const r=e.roam;
    if(!r||g.trial||g.roam)return;
    const a=roll(r)*Math.PI*2;
    r.cx=r.x=bounded(g.player.x+cos(a)*165,e.r,g.width);
    r.cy=r.y=bounded(g.player.y+sin(a)*165,45+e.r,g.height);
    r.inbound=true
  }
  function patrol(g,e,m,dt){
    const r=e.roam;
    for(const k of ['freeze','flash','lift','slow','stun','rest'])if(e[k]>0)e[k]=max(0,e[k]-dt);
    if(e.freeze||e.stun||e.rest)return;
    // A neighbour can occupy the centre of a shoal. Reaching the den is
    // enough; don't require standing on the same pixel to resume a patrol.
    if(r.returning&&near(e,r,e.r)){r.returning=false;r.x=e.x;r.y=e.y}
    if(r.wait>0){r.wait=max(0,r.wait-dt);return}
    if(r.x===e.x&&r.y===e.y){
      const a=roll(r)*Math.PI*2,d=m.roam*(.44+.56*roll(r));
      r.x=bounded(r.cx+cos(a)*d,e.r,g.width);
      r.y=bounded(r.cy+sin(a)*d,45+e.r,g.height);
    }
    const x=r.x-e.x,y=r.y-e.y,d=hypot(x,y);
    const step=(r.returning?rest.returnSpeed:r.inbound?e.speed:m.pace)*dt*(e.slow?1-e.slowPower:1);
    if(d>0){
      e.angle=atan2(y,x);
      if(Math.abs(x)>1)e.dir=x<0?-1:1;
    }
    if(d<=step){
      e.x=r.x;e.y=r.y;r.inbound=false;
      if(r.returning)r.returning=false;
      r.wait=.32+roll(r)*.83
    }else{e.x+=x*step/d;e.y+=y*step/d}
  }
  // Far-away catch-up used to overtake even sustained sprinting. Preserve
  // close pressure, allowing a player who opens a gap to actually escape.
  function chase(e,d){
    if(e.roam?.field){
      const t=max(0,min(1,(d-265)/(spec(e).release-265)));
      return e.speed-max(0,e.speed-173)*t
    }
    const t=max(0,min(1,(d-370)/300));
    return e.speed-max(0,e.speed-192)*t
  }
  function inReach(g,e){
    return e.aggro&&hypot(g.player.x-e.x,g.player.y-e.y)<=spec(e).release
  }
  // Preserve the local encounter cap, including approaching reinforcements.
  // Two additional places let distant patrols finish a turn out of combat.
  function room(g,actors,cap){
    if(!g.awareness)return max(0,cap-actors.length);
    let local=0;
    for(const e of actors)if(e.aggro||e.roam?.inbound||
      hypot(g.player.x-e.x,g.player.y-e.y)<=spec(e).notice+95)local++;
    return max(0,min(cap-local,cap+2-actors.length))
  }
  function engage(g,e){
    e.disengage=0;
    if(e.aggro)return;
    e.aggro=true;e.aggroAt=g.time;
    e.roam.inbound=false;
    if(e.huntId)g.awareness.provoked++;else g.awareness.alerts++;
    g.emit('alert',e,{id:e.id,guard:!!e.huntId})
  }
  function damage(g,e){
    if(!g.awareness||g.trial||!e.roam||e.hp<=0)return;
    if(g.roam){
      // A player-initiated fight still works in port and during a side job.
      // Camp residents are activated only by BayHunt.provoke after this call.
      if(e.peaceful&&!e.huntId)e.neutral=false;
      e.roam.auto=false;
      e.roam.returning=false;
      if(g.tides)e.roam.struckAt=g.time
    }
    engage(g,e)
  }
  function release(g,e){
    e.aggro=false;e.disengage=0;e.lostAt=g.time;
    e.roam.x=e.x;e.roam.y=e.y;e.roam.wait=.26;
    if(g.roam){
      const r=e.roam;
      r.x=r.cx;r.y=r.cy;r.returning=hypot(e.x-r.cx,e.y-r.cy)>1;
      r.auto=false;r.wait=.09;
      if(g.tides)r.struckAt=null;
      if(e.peaceful&&!e.huntId)e.neutral=true
    }
    // Retract uncommitted warnings, never recall a fired projectile.
    e.winding=false;e.windup=null;e.rush=e.rushSpeed=e.vx=e.vy=0;
    if(g.front.tell?.owner===e){g.front.tell=null;g.front.interrupted++}
    if(g.encounter?.actor===e)g.encounter.tells.length=0;
    g.objects=g.objects.filter(o=>o.caster!==e);
    g.awareness.lost++;
    g.emit('lost',e,{id:e.id,guard:!!e.huntId})
  }
  function near(p,q,r){
    if(!q||Math.abs(q.x-p.x)>r)return false;
    return (q.x-p.x)**2+(q.y-p.y)**2<=r*r
  }
  function bySite(p,list){
    if(list)for(const o of list)if(near(p,o,rest.site))return true;
    return false
  }
  function sheltered(g){
    if(!g.roam)return false;
    const p=g.player;
    if(g.tides?.active||bySite(p,g.tides?.boats)||g.explore?.active||g.hunt?.active||g.regions?.trial||g.captains?.active||g.boss)return true;
    // Fixed E challenges have a reading zone too. A mobile creature is
    // never a safe zone by itself, nor is a combat lure like the star anchor.
    if(!g.crossing&&bySite(p,g.camps))return true;
    return near(p,g.roam.land,rest.landing)||near(p,g.letter,rest.site)||
      bySite(p,g.traces?.sites)||bySite(p,g.explore?.sites)||bySite(p,g.props)||
      bySite(p,g.shrines)||bySite(p,g.regions?.nodes)
  }
  function fieldStep(g,dt){
    const p=g.player,world=g.roam,band=shores[BayRegions.zone(p,g)-1];
    const quiet=sheltered(g),ready=!quiet&&!(world.nextAlert>g.time);
    let closest,range=Infinity,active=0;
    for(const e of g.enemies){
      const r=e.roam;
      if(!r||!e.hp)continue;
      const m=spec(e);
      if(e.aggro){
        // A neutral creature or target that we actually struck can retaliate.
        // Automatic pursuers peel off at quiet stops. The bell puzzle still
        // deliberately lures pursuers to a false lamp, away from the player.
        const lured=g.letter?.phase==='active'&&e.postVisit===g.letter.visits;
        // Drop the target before this tick's auto-swing can restart a fight
        // at a shrine. A swing already in flight can still connect.
        if(quiet&&r.auto&&!lured){release(g,e);continue}
        const provoked=g.tides&&r.struckAt!=null;
        const outside=provoked?!near(e,p,max(pursuit.minRange,m.release+pursuit.margin)):
          !near(e,p,m.release)||(e.x-r.cx)**2+(e.y-r.cy)**2>m.home*m.home;
        e.disengage=outside?e.disengage+dt:0;
        const delay=provoked?(e.huntId?pursuit.guardAway:pursuit.away):m.delay;
        if(e.disengage+1e-8>=delay&&(!provoked||g.time-r.struckAt+1e-8>=pursuit.grace))release(g,e);
        else active++;
        continue
      }
      patrol(g,e,m,dt);
      if(!ready||e.neutral||!m.notice||r.returning||
        (e.lostAt!=null&&g.time-e.lostAt<rest.cooldown))continue;
      const d=(e.x-p.x)**2+(e.y-p.y)**2;
      if(d<=m.notice*m.notice&&d<range){range=d;closest=e}
    }
    // A tightly packed shoal must never all turn together. A newly vacated
    // slot is re-evaluated by distance rather than queuing a remote target.
    if(closest&&active<band.maxActive){
      closest.roam.auto=true;
      engage(g,closest);
      world.nextAlert=g.time+band.gap
    }
  }
  function step(g,dt){
    if(!g.awareness||g.trial)return;
    if(g.roam)return fieldStep(g,dt);
    for(const e of g.enemies){
      if(!e.roam||!e.hp)continue;
      const m=spec(e),d=hypot(g.player.x-e.x,g.player.y-e.y);
      if(e.aggro){
        e.disengage=d>m.release?e.disengage+dt:0;
        if(e.disengage+1e-8>=m.delay)release(g,e)
      }else if(m.notice&&d<=m.notice)engage(g,e);
      else patrol(g,e,m,dt)
    }
  }
  globalThis.BayAwareness=Object.freeze({shores,rest,pursuit,sheltered,init,register,arrival,spec,chase,inReach,room,step,damage,stats});
})();
