// Additional captain moves are scheduled between committed anchor cycles.
// Collision is fixed at lock time and independent of the view, input and RNG.
(() => {
  'use strict';
  const cfg=Object.freeze({
    grace:8,near:258,after:.18,follow:.20,rest:.48,
    rush:Object.freeze({name:'巨钳冲锋',time:.94,travel:.24,r:104,through:215,damage:32,clawRest:1.10}),
    turn:Object.freeze({r:60,mirrorR:47,rim:118,near:115,far:151,opposite:110,along:255}),
    wall:Object.freeze({name:'断潮',time:1.14,r:100,offset:222,damage:30,
      echoName:'回浪',echoTime:.94,echoOffset:190,mirrorR:72,mirrorOffset:164})
  });
  const {hypot,min,max,abs,atan2}=Math;
  const unit=x=>min(1,max(0,x));
  function phase(m){return unit(1-m.life/m.maxLife)}
  // Margin is positive on safe ground. The warning is slightly wider than the
  // real hit. During the sprint only the swept part of this capsule is live.
  function margin(m,p,x=m.x,y=m.y,u=m.toX,v=m.toY){
    if(m.mode==='wall'){
      const axis=m.horizontal?'y':'x',ordinary=m.r+cfg.grace-abs(p[axis]-m[axis]);
      return m.mirror?max(ordinary,m.mirror.r+cfg.grace-abs(p[axis]-m.mirror[axis])):ordinary
    }
    const dx=u-x,dy=v-y;
    const f=unit(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1));
    return hypot(p.x-x-dx*f,p.y-y-dy*f)-m.r+cfg.grace
  }
  function contains(m,p){return margin(m,p)<=0}
  function lane(p,e,prior){
    // A free interval wider than the player always fits, even at a wall.
    // Step across the first opening when possible. Re-aim *once*, on cue.
    const {left,right}=BayTrial.cfg,{offset,echoOffset,r}=cfg.wall;
    const d=prior?echoOffset:offset;
    const sign=prior?-prior.dir:(p.x>e.x?-1:1);
    const x=p.x+d*sign;
    return x>=left+r&&x<=right-r?sign:-sign
  }
  // The new seam is fixed at the same tick as the original. At a wall,
  // leave the old opening reachable on foot. Set the second one beyond
  // it for a long dodge rather than cutting a free pass under the player.
  function reflected(m,p){
    const {left,right}=BayTrial.cfg,{mirrorR:r,mirrorOffset}=cfg.wall;
    const room=m.dir===1?p.x-left:right-p.x;
    const x=room>=2*r+42?p.x-m.dir*min(mirrorOffset,room-r):
      m.x+m.dir*(m.r+r+84);
    return {x,r}
  }
  // The returning surf comes across the beach. Always keep the primary
  // channel close on foot. A mirrored channel by the edge is farther out so
  // neither path touches a bank or shelters a stationary player.
  function turn(m,p,mirror){
    const {left,right,top,bottom}=BayTrial.cfg,t=cfg.turn;
    const d=p.y<(top+bottom)/2?1:-1;
    const room=d===1?p.y-top:bottom-p.y;
    m.dir=d;m.horizontal=true;m.r=t.r;
    m.x=m.toX=(left+right)/2;
    m.y=m.toY=p.y+d*(room<t.rim?t.near:min(t.far,bottom-top-room-t.r));
    if(mirror)m.mirror={r:t.mirrorR,y:p.y+d*(room<t.rim?t.along:-min(t.opposite,room-t.mirrorR))}
  }
  function counter(g){
    const b=g.trial.breakers;
    if(!b?.claw||!g.trial.open)return;
    b.claw=false;
    BayIntel.use(g,4)
  }
  function charge(m,p){
    const {left,right,top,bottom}=BayTrial.cfg;
    let dx=p.x-m.x,dy=p.y-m.y;
    // Avoid a point-like telegraph when the two actors overlap.
    if(hypot(dx,dy)<45){dx=m.x>(left+right)/2?-45:45;dy=0}
    const d=hypot(dx,dy);
    dx/=d;dy/=d;
    const len=min(d+cfg.rush.through,dx?((dx>0?right:left)-m.x)/dx:Infinity,
      dy?((dy>0?bottom:top)-m.y)/dy:Infinity);
    m.toX=m.x+dx*len;m.toY=m.y+dy*len;m.angle=atan2(dy,dx)
  }
  function lock(g,e,mode,prior=null,pursuit=false,returning=false){
    const s=g.trial,p=g.player,spec=cfg[mode],echo=!!prior;
    const life=echo?spec.echoTime:spec.time;
    const m={mode,x:e.x,y:e.y,toX:e.x,toY:e.y,angle:atan2(p.y-e.y,p.x-e.x),
      r:spec.r,life,maxLife:life,travel:0,damage:spec.damage,echo,pursuit,contact:false};
    if(mode==='wall'&&g.tides?.surge===2&&echo){
      turn(m,p,g.intel?.mask&2)
    }else if(mode==='wall'){
      m.dir=lane(p,e,prior);
      m.x=p.x+m.dir*(echo?spec.echoOffset:spec.offset);
      m.y=(BayTrial.cfg.top+BayTrial.cfg.bottom)/2;
      m.toX=m.x;m.toY=m.y;
      if(g.intel?.mask&2)m.mirror=reflected(m,p)
    }else{
      if(g.tides?.surge===4&&!pursuit)m.fold=returning?2:1;
      charge(m,p)
    }
    s.press=m;s.open=s.clean=s.bell.pending=false;
    e.winding=true;e.windup=m;e.vx=e.vy=0;
    e.angle=m.angle;e.dir=Math.cos(m.angle)>=0?1:-1;
    g.captains.locks++;
    const b=s.breakers;
    b[mode]++;if(echo)b.echo++;
    if(pursuit)b.pursuits++;
    g.emit('breakerLock',m,{mode,echo,pursuit})
  }
  function impact(g,e,m){
    if(m.contact)return;
    const p=g.player;
    m.contact=true;
    if(p.inv||p.brace){
      m.dashed=p.dashCd>p.dashMax-.34&&p.inv>0;
      return
    }
    g.captains.strikes++;m.hit=true;
    const spec=cfg[m.mode],hp=p.hp;
    g.hurt(m.damage,{x:e.x,y:e.y,omen:e.title,move:m.echo?spec.echoName:spec.name})
    if(p.hp<hp){
      g.trial.breakers.hits++;
      g.trial.breakers.wounded=true
    }
  }
  function finish(g,e,m){
    const s=g.trial;
    s.press=null;e.winding=false;e.windup=null;
    if(!m.hit)g.captains.avoids++;
    if(!m.contact||m.dashed)s.dodges++;
    if(!e.hp||g.state!=='play')return; // thorns, KO
    s.wake={...m,end:g.time+cfg.after};
    if(m.mode==='wall'&&!m.echo&&!m.pursuit&&(g.tides?.surge===2||e.hp*2<=e.maxHp)){
      lock(g,e,'wall',m);
      return
    }
    const slip=!m.contact||(m.dashed&&(g.move==='dash'||g.move==='blink'));
    if(m.fold===1){
      // Lock a new direction once the first sweep has actually ended. No
      // tracking afterward and no extra punishment after this second lock.
      lock(g,e,'rush',null,false,true);
      s.press.firstClear=!!slip;
      return
    }
    // One punish, only for actual HP loss in this sequence. An absorbed or
    // parried strike never causes a follow-up. No recursive stunlock.
    if(!s.breakers.follow&&s.breakers.wounded&&!m.pursuit&&!m.fold){
      lock(g,e,m.mode==='rush'?'wall':'rush',null,true);
      return
    }
    // A passive shield or a prior hit's invulnerability is not a dodge.
    // A buried claw never counts as an answer to the captain's anchor.
    if(m.mode==='rush'&&(g.intel?.mask&4)&&slip&&m.firstClear!==false&&e.hp>BayBell.floor(g,e)){
      e.rest=cfg.rush.clawRest;
      s.open=s.breakers.claw=true;
      s.wake.claw=true
    }else e.rest=s.breakers.follow?cfg.follow:cfg.rest;
    e.cd=e.rest+.18
  }
  function step(g,e,dt){
    const s=g.trial,m=s.press,p=g.player;
    if(s.breakers?.claw&&(!e.rest||e.hp<=BayBell.floor(g,e)))s.breakers.claw=s.open=false;
    if(s.wake&&!s.breakers?.claw&&s.wake.end<=g.time)s.wake=null;
    if(!m){
      if(e.rest||!s.casts||g.captains.tell)return false;
      const b=s.breakers??={rush:0,wall:0,echo:0,hits:0,pursuits:0,cast:0,follow:false,last:'',count:0};
      if(b.follow){
        b.follow=false;
        lock(g,e,'wall');
        return true
      }
      if(b.cast===s.casts)return false;
      b.cast=s.casts;b.wounded=false;
      // Teach both extra shapes before the second anchor. Later punish close
      // pursuit with a rush and kiting with a wall, avoiding long repeats.
      const first=s.casts===1;
      let mode=first||hypot(p.x-e.x,p.y-e.y)<cfg.near?'rush':'wall';
      if(mode===b.last&&b.count>=2)mode=mode==='rush'?'wall':'rush';
      b.count=mode===b.last?b.count+1:1;b.last=mode;b.follow=first;
      lock(g,e,mode);
      return true
    }
    if(m.life>0){
      m.life=max(0,m.life-dt);
      if(m.life>1e-9)return true;
      m.life=0;
      g.emit('breakerStrike',m,{mode:m.mode,echo:m.echo,pursuit:m.pursuit});
      if(m.mode==='wall'){
        if(contains(m,p))impact(g,e,m);
        else if(m.mirror&&abs(m.horizontal?p.y-m.y:p.x-m.x)>=m.r+cfg.grace)BayIntel.use(g,2);
        finish(g,e,m);
        return true
      }
      return true
    }
    const x=e.x,y=e.y;
    m.travel=unit(m.travel+dt/cfg.rush.travel);
    const u=m.travel*(2-m.travel);
    e.x=m.x+(m.toX-m.x)*u;e.y=m.y+(m.toY-m.y)*u;
    if(!m.contact&&margin(m,p,x,y,e.x,e.y)<=0)impact(g,e,m);
    if(m.travel>=1||!e.hp||g.state!=='play')finish(g,e,m);
    return true
  }
  function metrics(g){
    const {rush=0,wall=0,echo=0,hits=0,pursuits=0}=g.trial.breakers||{};
    return {rush,wall,echo,hits,pursuits}
  }
  globalThis.BayBreaker=Object.freeze({cfg,phase,margin,contains,step,metrics,counter});
})();
