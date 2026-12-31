// One timed bout. All warning geometry, motion, hits and gold shells use BaySim.
// Stage placement and the reward for reading a pair of attacks live here.
(() => {
  'use strict';
  if(!globalThis.BayBell&&typeof require==='function')require('./bell.js');
  if(!globalThis.BayBreaker&&typeof require==='function')require('./breaker.js');
  const cfg=Object.freeze({
    left:1080,right:2120,top:710,bottom:1130,duration:30,
    eliteAt:3,flankAt:7.0,captainAt:11,captainHP:3670,eliteHP:580,
    anchorDamage:38,ringDamage:33,guard:.55,counter:3.1,refund:1.65,
    draw:.46,flight:.66,window:.29,batWind:.1,returnTime:.30,stagger:1.24,
    chainDamage:182,follow:.31
  });
  const {min,max,cos,sin,hypot,abs}=Math;
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  function bound(p){
    p.x=max(cfg.left,min(cfg.right,p.x));
    p.y=max(cfg.top,min(cfg.bottom,p.y));
  }
  // The visible charge must end at the same wall as the creature.
  function trim(e,plan){
    const x=cos(plan.angle),y=sin(plan.angle);
    if(abs(x)>1e-8)plan.length=min(plan.length,((x>0?cfg.right:cfg.left)-e.x)/x);
    if(abs(y)>1e-8)plan.length=min(plan.length,((y>0?cfg.bottom:cfg.top)-e.y)/y);
    plan.length=max(0,plan.length);
  }
  function setup(g,reversal=false){
    g.trial={duration:cfg.duration,captainAt:cfg.captainAt,phase:1,reason:'',
      flank:false,open:false,clean:false,counters:0,dodges:0};
    if(reversal)Object.assign(g.trial,{reversal:true,reflection:null,stagger:0,reversals:0,casts:0});
    g.props=[];g.camps=[];g.shrines=[];g.forecast=[];g.eliteTimes=[];
    g.enemies=[];g.nextId=1;g.bossAt=Infinity;
    g.captains={won:0,nextAt:cfg.captainAt,active:null,tell:null,after:null,
      announced:false,locks:0,strikes:0,avoids:0,at:[],down:[]};
    // First swing can connect immediately. A staggered flanking pair follows.
    for(const [x,y,speed] of [[1785,923,105],[1940,827,153],[1195,937,170],[1120,805,142]]){
      const e=g.spawn('crab',x,y);
      e.speed=speed;e.hp=e.maxHp=102;
    }
  }
  function arrive(g,x,y,hp,speed,elite=false){
    const e=g.spawn('crab',x,y,elite);
    e.hp=e.maxHp=hp;e.speed=speed;e.cd=.55;
    g.emit('trialArrival',e,{r:e.r});
    return e;
  }
  function spawn(g){
    const s=g.trial,b=g.captains,t=g.time+1e-8;
    if(b.after&&t>=b.after.end)b.after=null;
    const side=g.player.x>1600?-1:1;
    if(s.phase===1&&t>=cfg.eliteAt){
      s.phase=2;
      const drift=s.reversal?(g.rng.spawn()-.5)*180:0;
      arrive(g,1600+side*445,910+drift,cfg.eliteHP,270,true);
      arrive(g,1600+side*498,752+max(0,drift*.5),94,165);
      arrive(g,1600+side*486,1066+min(0,drift*.5),94,176);
    }
    if(!s.flank&&t>=cfg.flankAt){
      s.flank=true;
      const lane=s.reversal?(g.rng.spawn()-.5)*180:0;
      arrive(g,1600+side*468,840+lane,178,225);
      arrive(g,1600+side*505,994+lane,178,212);
    }
    if(s.phase===2&&t>=cfg.captainAt){
      s.phase=3;
      const spec=BayCaptains.cfg[1],e=arrive(g,1600+side*400,912,cfg.captainHP,spec.speed,true);
      e.captain=1;e.title=spec.title;e.r=spec.r;
      b.active=e;b.at.push(g.time);
      g.emit('captainArrive',e,{rank:1});
    }
  }
  const unit=x=>max(0,min(1,x)),ease=x=>x*x*(3-2*x);
  function between(a,b,u){
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,h:(a.h||0)+((b.h||0)-(a.h||0))*u};
  }
  // Choose a withdrawal along the commander's approach whenever the beach
  // permits. The impact point is committed once. No tracking across a dodge.
  function windChain(g,e,m){
    const p=g.player,s=g.trial;
    const original=Math.atan2(e.y-p.y,e.x-p.x);
    const side=(++s.casts)%2===0;
    let best=-Infinity,heading=original;
    for(let j=0;j<32;j++){
      const a=original+Math.PI*j/16;
      const retreat=g.crossing?BayCrossing.cfg.retreat[+side]:417;
      const q={x:p.x+cos(a)*retreat,y:p.y+sin(a)*retreat};
      q.x=max(1125,min(2075,q.x));q.y=max(785,min(1065,q.y));
      const angle=Math.atan2(q.y-p.y,q.x-p.x);
      const gap=distance(p,q);
      const score=min(gap,344)*4+cos(angle-original)*126+abs(cos(angle))*100+gap*.2;
      if(score>best){best=score;heading=angle;m.cast=q}
    }
    const tilt=g.crossing?BayCrossing.cfg.tilt:.62;
    const a=heading+(side?(p.y>900?tilt:-tilt):0);
    const forward=g.crossing?BayCrossing.cfg.aim:101;
    m.x=p.x+cos(a)*forward;m.y=p.y+sin(a)*forward;
    bound(m);m.r=g.crossing?BayCrossing.cfg.radius[+side]:side?174:148;
    if(s.bell)BayBell.cast(g,e,m);
    m.start=idleAnchor(g);
    m.life=m.maxLife=cfg.draw+cfg.flight+(m.hang||0);
    m.spent=false;
    m.launch={x:m.cast.x-cos(heading)*49,y:m.cast.y-sin(heading)*49,h:122};
    m.angle=Math.atan2(m.y-m.launch.y,m.x-m.launch.x);
  }
  function idleAnchor(g){
    const e=g.captains?.active;
    if(!e)return null;
    return {x:e.x-e.dir*e.r*1.48,y:e.y,h:min(e.y-664,e.r*.78+5*sin(g.time*4)),angle:-e.dir*(.28+sin(g.time*3)*.13)}
  }
  function canBat(g){
    const m=g.captains?.tell,p=g.player;
    return !!(g.state==='play'&&g.trial?.reversal&&m?.mode==='anchor'&&!m.spent&&
      m.life<=(m.window??cfg.window)+1e-8&&m.life>0&&!p.dashTime&&BayCaptains.contains(m,p))
  }
  // Both render paths use this same projection. No mutable trail state,
  // random draws or screen coordinates in the fixed-step model.
  function anchor(g){
    if(!g.trial?.reversal||!g.captains.active)return null;
    const m=g.captains.tell,r=g.trial.reflection;
    let phase,u,q,angle;
    if(r){
      angle=r.angle;
      if(g.time+1e-8<r.hit){
        phase='wind';u=unit((g.time-r.at)/cfg.batWind);
        q=between(r.start,r.end,ease(u));
        angle=r.start.angle+Math.atan2(sin(angle-r.start.angle),cos(angle-r.start.angle))*u
      }else{
        phase='return';u=unit((g.time-r.hit)/cfg.returnTime);
        q=between(r.end,r.target,1-(1-u)**1.35);
        q.h+=80*sin(Math.PI*u)
      }
    }else if(m?.mode==='anchor'){
      angle=m.angle;
      if(m.life>cfg.flight){
        phase='draw';u=unit((m.maxLife-m.life)/cfg.draw);
        q=between(m.start,m.launch,ease(u));q.h+=57*sin(Math.PI*u)
      }else{
        phase='throw';u=unit(1-m.life/cfg.flight);
        q=between(m.launch,m,u**1.38);q.h+=65*sin(Math.PI*u)
      }
    }else return null;
    q.h=min(q.h,max(43,q.y-664));
    return {...q,phase,u,hot:canBat(g),angle}
  }
  function bat(g,input){
    const b=g.captains,s=g.trial,m=b.tell,p=g.player,e=b.active;
    if(g.tides)BayBell.press(g,input);
    if(s.reflection&&g.time<=s.reflection.hit+1e-8){
      g.walkX=g.walkY=0;return true
    }
    if(m?.mode!=='anchor'||!input.batTap||!input.attack||input.cancelAttack)return false;
    // Deliberately committing early spends the single attempt. An attack
    // already held as the cue starts neither consumes nor automatically bats.
    if(!canBat(g)){
      if(m.maxLife-m.life>.1)m.spent=true;
      return false
    }
    if((g.intel?.mask&1)&&m.life>cfg.window+1e-8)BayIntel.use(g,1);
    const angle=Math.atan2(e.y-p.y,e.x-p.x),at=g.time,hit=at+cfg.batWind;
    const end={x:p.x+cos(angle)*148,y:p.y+sin(angle)*148,h:43};
    s.reflection={at,hit,smash:hit+cfg.returnTime,angle,start:anchor(g),end,target:{x:e.x,y:e.y,h:38}};
    b.tell=b.after=null;e.windup=null;
    g.walkX=g.walkY=g.attackBuffer=0;
    g.bufferAngle=g.swing=null;g.heldAttack=true;
    p.angle=angle;p.dir=cos(angle)>=0?1:-1;p.brace=0;p.attackCd=.42;
    g.emit('anchorWind',p,{angle});
    g.emit('swing',p,{bat:true,weapon:g.weapon,angle,combo:2,range:p.range,windup:cfg.batWind,interval:.42});
    return true
  }
  function flyBack(g,e){
    const s=g.trial,r=s.reflection;
    if(!r.clashed&&g.time+1e-8>=r.hit){
      r.clashed=true;
      g.emit('anchorClash',r.end,{angle:r.angle,h:r.end.h})
    }
    if(g.time+1e-8<r.smash)return;
    s.reflection=null;s.reversals++;s.stagger=cfg.stagger;
    e.winding=false;e.flipAt=g.time;e.rest=cfg.stagger;e.cd=e.rest+.44;
    g.emit('anchorCrash',e,{angle:r.angle,r:e.r});
    if(s.bell)BayBell.reply(g,e,'bats');
    g.hit(e,'anchor',cfg.chainDamage,r.angle,0,0,3);
  }
  function captain(g,e,dt){
    const b=g.captains,s=g.trial,prev=b.tell,p=g.player;
    // Crossing bypasses the practice spawn() loop which expires crests.
    // Keep an old cross from suppressing the next anchor's chain renderer.
    if(s.bell&&b.after&&g.time>=b.after.end)b.after=null;
    if(!e.rest)s.open=false;
    if(s.reversal){
      s.stagger=max(0,s.stagger-dt);
      if(s.reflection)return flyBack(g,e);
      if(g.breaker&&BayBreaker.step(g,e,dt))return;
      if(prev?.mode==='anchor'&&prev.life>dt+1e-9){
        const life=prev.life;prev.life-=dt;
        const u=ease(unit((prev.maxLife-prev.life)/cfg.draw));
        e.x=prev.fromX+(prev.cast.x-prev.fromX)*u;
        e.y=prev.fromY+(prev.cast.y-prev.fromY)*u;
        e.angle=prev.angle;e.dir=cos(e.angle)>=0?1:-1;
        const gold=prev.window??cfg.window;
        if(life>gold&&prev.life<=gold&&!prev.spent)g.emit('anchorReady',prev);
        return
      }
      if(prev?.mode==='ring'&&prev.slide){
        const u=ease(unit((prev.maxLife-prev.life+dt)/cfg.follow));
        e.x=prev.slide.x+(prev.x-prev.slide.x)*u;
        e.y=prev.slide.y+(prev.y-prev.slide.y)*u;
      }
    }
    // A true dodge means leaving the footprint or dashing through impact.
    // Passive invulnerability after taking damage and auto-brace do not count.
    const avoided=prev&&(!BayCaptains.contains(prev,p)||p.dashCd>p.dashMax-.34&&p.inv>0);
    BayCaptains.act(g,e,dt);
    if(prev===b.tell)return;
    if(s.bell)s.bell.pending=false;
    if(prev&&avoided)s.dodges++;
    const m=b.tell;
    if(m?.mode==='cross'&&g.crossing){
      s.clean=m.echo?!!avoided:true;
      m.damage=m.echo?34:30;
    }else if(m?.mode==='anchor'){
      // Stop on the near lip of the target, leaving the otter visible. Commit
      // once, before the first rendered warning, never track a retreat.
      const flank=b.locks%4===3;
      const a=Math.atan2(e.y-p.y,e.x-p.x)+(flank?(p.y>900?.95:-.95):0);
      const offset=flank?88:104;
      m.x+=cos(a)*offset;m.y+=sin(a)*offset;
      if(flank)m.r=174;
      bound(m);
      m.damage=cfg.anchorDamage;
      s.clean=false;
      if(s.reversal)windChain(g,e,m);
    }else if(m?.mode==='ring'){
      s.clean=!!avoided;
      // A missed anchor digs into the sand; the chain pulls the captain
      // onto the fixed landing point while the return tide is winding up.
      if(s.reversal){m.slide=prev.cast;e.x=m.slide.x;e.y=m.slide.y}
      m.damage=cfg.ringDamage;
      if(e.hp*2<e.maxHp)m.maxLife=m.life=.88;
      if(s.bell)BayBell.ring(g,e,m);
    }else if(e.rest&&s.clean&&avoided&&distance(e,p)<(prev.mode==='cross'?243:prev.inner)){
      s.open=true;
      if(s.bell&&prev.mode==='ring'&&(!g.tides||s.bell.toll>0))s.bell.pending=true;
    }
  }
  function counter(g,e,attack){
    const s=g.trial;
    if(e.winding)return cfg.guard;
    if(!attack||!s.open||!e.rest)return 1;
    if(s.bell&&BayBell.contact(g,e,attack))BayBell.reply(g,e,'returns');
    else if(g.tides&&s.bell.pending&&BayBell.live(g,e))return 1;
    if(s.breakers?.claw)BayBreaker.counter(g);
    s.open=false;s.counters++;
    g.player.specialCd=max(0,g.player.specialCd-cfg.refund);
    g.emit('trialCounter',e,{id:e.id,r:e.r});
    g.emit('riposte',e,{weapon:g.weapon,r:e.r});
    return cfg.counter;
  }
  function kill(g,e){
    if(!e.captain)return;
    const b=g.captains;
    b.active=null;b.tell=null;b.won=1;b.down.push(g.time);
    e.winding=false;e.windup=null;
    if(g.trial.reversal){g.trial.reflection=null;g.trial.stagger=0}
    if(g.breaker)g.trial.press=g.trial.wake=null;
    g.trial.open=false;g.trial.reason='clear';g.state='win';
    g.emit('win',g.player);
  }
  function finishStep(g){
    for(const e of g.enemies)bound(e);
    if(g.time+1e-8<cfg.duration)return;
    g.time=cfg.duration;
    if(g.state!=='play')return;
    g.trial.reason='timeout';g.state='lose';g.emit('lose',g.player);
  }
  function metrics(g){
    const {reason,counters,dodges,phase,open}=g.trial;
    return {reason,counters,dodges,phase,open,...(g.trial.bell?{bell:BayBell.metrics(g)}:{}),hp:g.captains.active?.hp??null,
      ...(g.breaker?{breakers:BayBreaker.metrics(g)}:{}),
      ...(g.trial.reversal?{reversals:g.trial.reversals,casts:g.trial.casts}:{})};
  }
  globalThis.BayTrial=Object.freeze({cfg,setup,bound,trim,spawn,captain,counter,kill,finishStep,metrics,bat,anchor,canBat,idleAnchor});
})();
