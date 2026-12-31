// V10. Alternating packs and duels. Each threat commits to world coordinates.
// Rendering never advances the wave, changes targets, or awards damage.
(() => {
  'use strict';
  const cfg=BayBalance.front;
  const {min,max,hypot,cos,sin,atan2,round}=Math;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  function init(){
    return {next:0,until:0,chain:0,lastKill:-10,queue:[],tell:null,after:null,
      pulses:0,locks:0,strikes:0,avoids:0,interrupted:0};
  }
  function stats(g){
    const {pulses,locks,strikes,avoids,interrupted}=g.front;
    return {pulses,locks,strikes,avoids,interrupted};
  }
  function promote(g,e){
    const king=e.type==='boss';
    e.hunter=true;
    e.speed=king?cfg.kingPace*(g.stage===2?1.07:1):cfg.hunterPace+min(g.time,120)*.55;
    e.hp=e.maxHp=round(e.maxHp*(king?cfg.kingHp:cfg.hunterHp));
    if(king&&g.expedition)e.hp=e.maxHp=round(e.maxHp*BayBalance.expedition.finalHealth);
    e.scan=king?2.65:.75;
    e.orders=0;
    return e;
  }
  function spawn(g){
    const s=g.front;
    const rules=g.legacyV11?cfg:g.expedition?BayBalance.expedition:BayBalance.pace;
    if(s.next>=rules.swells.length||g.time<rules.swells[s.next]||g.boss)return;
    if(!g.legacyV11){
      // A side challenge can occupy a whole wave. Do not stack missed packs.
      while(s.next<rules.swells.length&&g.time>=rules.swells[s.next]+cfg.packTime)s.next++;
      if(s.next>=rules.swells.length||g.time<rules.swells[s.next])return
    }
    s.next++;
    s.until=g.time+cfg.packTime;
    s.chain=0;
    const point=g.edgePoint(),p=g.player;
    const a=atan2(point.y-p.y,point.x-p.x);
    const occupants=g.crossing?g.enemies.filter(e=>!e.neutral):g.enemies;
    const room=g.awareness?BayAwareness.room(g,occupants,rules.packCap):rules.packCap-occupants.length;
    const count=g.legacyV11?min(cfg.pack,cfg.cap-g.enemies.length):
      max(0,min(rules.packs[s.next-1],room));
    for(let i=0;i<count;i++){
      const lane=(i%3-1)*76,row=Math.floor(i/3)*63;
      const x=point.x+row*cos(a)-lane*sin(a),y=point.y+row*sin(a)+lane*cos(a);
      const e=g.spawn('crab',min(g.width-74,max(74,x)),min(g.height-92,max(92,y)));
      e.shoal=true;e.r=round(e.r*.8);
      e.hp=e.maxHp=round(e.hp*cfg.hp);
      e.speed*=cfg.pace;
      if(g.awareness)BayAwareness.arrival(g,e);
    }
    g.emit('shoal',point,{count});
  }
  function kill(g,e,source){
    const s=g.front;
    if(s.tell?.owner===e){s.tell=null;s.interrupted++}
    if(s.until<=g.time||source==='breaker'||e.type==='boss')return;
    if(g.time-s.lastKill>cfg.span)s.chain=0;
    s.lastKill=g.time;
    if(++s.chain>=cfg.combo){
      s.chain=0;
      s.queue.push({x:e.x,y:e.y});
    }
  }
  function contains(m,p){
    const dx=p.x-m.x,dy=p.y-m.y;
    if(m.ring){const d=hypot(dx,dy);return d>=m.inner&&d<=m.outer}
    return Math.abs(dx*cos(m.a)+dy*sin(m.a))<=m.reach&&Math.abs(dx*sin(m.a)-dy*cos(m.a))<=m.width;
  }
  function cue(g,e,follow=false){
    const s=g.front,p=g.player;
    const king=e.type==='boss',d=dist(p,e);
    const double=g.expedition&&king&&e.hp<=e.maxHp*BayBalance.expedition.frenzy;
    const ring=follow?!follow.ring:king&&(double?g.stage===1:e.orders%2===1)&&d<cfg.ring.outer+60;
    const spec=ring?cfg.ring:cfg.slash;
    // The line follows the travel direction at lock-on, never the later dodge.
    const a=hypot(g.walkX,g.walkY)>1?atan2(g.walkY,g.walkX):atan2(p.y-e.y,p.x-e.x);
    const at=ring?e:p;
    s.tell={owner:e,x:at.x,y:at.y,a,ring,life:spec.time,maxLife:spec.time,
      part:follow?2:double?1:0,width:spec.width,reach:spec.reach,inner:spec.inner,outer:spec.outer,
      damage:round(spec.damage*(king?1.16:1)*(g.stage===2?cfg.reef:1))};
    s.locks++;e.orders++;
    g.emit('crossLock',at,{ring});
  }
  function step(g,dt){
    const s=g.front,p=g.player;
    if(s.after&&g.time>=s.after.end)s.after=null;
    if(s.chain&&(s.until<=g.time||g.time-s.lastKill>cfg.span))s.chain=0;
    while(s.queue.length&&g.state==='play'){
      const at=s.queue.shift();s.pulses++;
      g.emit('breaker',at,{r:cfg.blast});
      for(const e of g.enemies)if(e.hp>0&&dist(e,at)<=cfg.blast+e.r)
        g.hit(e,'breaker',cfg.burst,atan2(e.y-at.y,e.x-at.x),240,.15);
    }
    if(g.state!=='play')return;
    const prior=s.tell;
    for(const e of g.enemies){
      if(!e.hunter||!e.hp||e.freeze>0||(g.awareness&&e.roam&&!e.aggro))continue;
      e.scan-=dt;
      if(e.scan<=0&&!s.tell&&!s.after&&!e.rush&&!e.winding&&!e.rest&&dist(e,p)<745)cue(g,e);
    }
    const m=s.tell;
    if(!m||m!==prior)return;
    const e=m.owner;
    if(!e.hp){s.tell=null;s.interrupted++;return}
    if(e.freeze>0)return;
    m.life-=dt*(e.slow?1-e.slowPower:1);
    if(m.life>0)return;
    s.tell=null;s.after={...m,end:g.time+.20};
    const king=e.type==='boss';
    e.scan=king?cfg.bossPeriod:cfg.slash.period;
    e.rest=m.part===1?0:max(e.rest,m.part===2?BayBalance.expedition.counterOpen:king?.62:.74);
    e.cd=max(e.cd,e.rest+.05);
    g.emit('crossFire',m,{ring:m.ring});
    if(contains(m,p)&&!p.inv&&!p.brace){
      s.strikes++;
      g.hurt(m.damage,{x:m.x,y:m.y,caster:e,mode:m.ring?'undertide':'crosscut'});
    }else s.avoids++;
    if(m.part===1&&e.hp&&g.state==='play')cue(g,e,m);
  }
  globalThis.BayFront=Object.freeze({init,stats,spawn,promote,step,contains,kill});
})();
