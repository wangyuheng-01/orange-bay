// Two optional duels. Simulation only. The renderer consumes the same
// frozen footprints and the same action clock as the damage check.
(() => {
  'use strict';
  const {cos,sin,PI,hypot,min,max,atan2,abs}=Math;
  const d=(p,q)=>hypot(p.x-q.x,p.y-q.y);
  const cfg=Object.freeze({
    rise:.62,open:2.35,amplify:1.62,chip:.28,limit:.24,
    back:-.12,pearlR:93,ground:110,cast:1.72,boltR:135,
    halfWidth:76,crossR:461,run:422,runWidth:92,
    hit:20,enragedHit:25,wind:.97,quick:.79,returnTime:.72,
    leaveAfter:3,contact:300,recent:1.5,outer:1140
  });
  function setup(g){
    g.denLog={backs:0,grounds:0,clangs:0,misses:0,slams:0,draws:0};
    for(const o of g.explore.sites)if(o.kind==='nest'){
      o.desc=o.variant?'惊动幽潮母 · 回流鳞':'惊动赤钳王 · 碎甲牙';
      o.hint=o.variant?'雷光追着脚印跑，青珠也跟着发亮。':'巨钳举过头顶，背甲上的旧伤就露出来了。'
    }
  }
  function state(e,motion,seconds){
    e.motion=motion;e.span=seconds;e.age=0;e.progress=0;
    e.winding=motion==='wind'||motion==='strike';
    e.rest=motion==='exposed'||motion==='guard'?seconds:0;
    e.stun=e.vx=e.vy=0
  }
  const face=(e,p)=>{e.angle=atan2(p.y-e.y,p.x-e.x);e.dir=cos(e.angle)<0?-1:1};
  function pearl(g,o){
    // Keep the lure reachable at the shore and inside the leash. Its angle
    // changes at half health. It cannot form underneath a stationary player.
    const p=g.player,e=o.actor,b=atan2(o.y-p.y,o.x-p.x);
    const a=b+(e.fury?-1:1)*(d(p,o)<240?1.51:.41);
    const r=d(p,o)<320?240:312;
    o.pearl={x:p.x+cos(a)*r,y:p.y+sin(a)*r,r:cfg.pearlR}
  }
  function plate(g,o){
    const e=o.actor;
    e.armored=true;e.pattern=0;e.moveName='';
    o.tell=o.wake=null;
    if(o.variant)pearl(g,o);
    face(e,g.player);state(e,'rise',cfg.rise);
    g.emit('den',e,{cue:e.fury?'rage':'enter',deep:!!o.variant})
  }
  function spawn(g,o){
    const e=o.actor;
    Object.assign(e,{lord:o.variant?'tide':'claw',seals:2,fury:false,clangAt:-1});
    plate(g,o)
  }
  function crack(g,o){
    const e=o.actor;
    if(!e.armored)return;
    e.seals--;e.armored=false;e.crackedAt=g.time;
    const source=o.pearl||e;
    o.breakAt={x:source.x,y:source.y,at:g.time};
    o.pearl=o.tell=null;
    state(e,'exposed',cfg.open);
    if(o.variant)g.denLog.grounds++;else g.denLog.backs++;
    g.emit('den',e,{cue:'open',deep:!!o.variant});
  }
  function back(e,p){
    const x=p.x-e.x,y=p.y-e.y;
    return x*cos(e.angle)+y*sin(e.angle)<cfg.back*hypot(x,y)
  }
  const flankable=e=>e.armored&&e.lord==='claw'&&
    (e.moveName==='arc'||e.moveName==='rush')&&
    (e.motion==='wind'||e.motion==='strike'||e.motion==='guard');
  function hit(g,e,source){
    if(!e.armored)return true;
    if(flankable(e)&&back(e,g.player)&&['melee','spear','pearl'].includes(source)){
      crack(g,g.explore.active);return true
    }
    if(g.time>=e.clangAt){
      e.clangAt=g.time+.33;g.denLog.clangs++;
      g.emit('den',e,{cue:'guard',deep:e.lord==='tide'})
    }
    return e.hp>floor(e)
  }
  // Each plated half allows partial progress from normal attacks. A counter
  // opens the core for all weapons. An overkill cannot skip the next plate.
  function floor(e){
    return Math.ceil(e.maxHp*max(0,(e.fury?0:.5)+(e.armored ? .5-cfg.limit : 0)))
  }
  const scale=e=>e.armored?cfg.chip:e.motion==='exposed'?cfg.amplify:1;
  function afterHit(g,e){
    if(g.tides)e.struckAt=g.time;
    if(!e.fury&&!e.armored&&e.hp<=Math.ceil(e.maxHp*.5)){
      e.fury=true;plate(g,g.explore.active)
    }
  }
  function inside(m,p){
    const dx=p.x-m.x,dy=p.y-m.y,c=cos(m.a),s=sin(m.a);
    const x=dx*c+dy*s,y=dy*c-dx*s;
    if(m.type==='rush')return hypot(x-max(0,min(m.run,x)),y)<=m.width;
    if(m.type==='cross')return hypot(x,y)<=m.r&&min(abs(x),abs(y))<=m.width;
    return false
  }
  function begin(g,o,type){
    const e=o.actor,p=g.player,base=BayExplore.cfg;
    const bolt=type==='bolt',cross=type==='cross',rush=type==='rush';
    const life=(e.fury?cfg.quick:cfg.wind)+(cross?.16:0);
    const a=e.angle+(cross&&e.pattern%2?.14:0);
    const r=bolt?cfg.boltR:cross?cfg.crossR:type==='arc'?base.sweep:base.ring;
    const m={type,a,x:bolt?p.x:e.x,y:bolt?p.y:e.y,r,inner:base.hole,
      span:base.sector,life,maxLife:life,fury:e.fury,duel:true};
    if(rush){
      const desired=min(cfg.run,max(0,d(p,e)-90));
      // Sweep the body up to the locked landing point, no late steering.
      m.run=desired;m.width=cfg.runWidth
    }
    if(cross)m.width=cfg.halfWidth;
    if(bolt&&o.pearl){
      m.grounded=d(m,o.pearl)<=cfg.ground;
      g.denLog.draws++
    }
    o.tell=m;e.moveName=type;e.pattern++;state(e,'wind',life);
    g.emit('den',e,{cue:type,deep:!!o.variant})
  }
  function release(g,o){
    const e=o.actor,m=o.tell;
    o.tell=null;o.wake={...m,at:g.time};
    state(e,'strike',m.type==='rush'?.265:.32);
    const name={arc:'断浪钳',ring:'碎潮环',bolt:'召雷',cross:'十字电网',rush:'撞礁突进'}[m.type];
    const landed=BayExplore.inside(m,g.player);
    if(landed){
      g.denLog.slams++;
      g.hurt(m.fury?cfg.enragedHit:cfg.hit,{x:m.x,y:m.y,omen:e.title,move:name})
    }
    if(g.state!=='play'||o.actor!==e||e.motion!=='strike')return;
    g.emit('den',m,{cue:'strike',deep:!!o.variant});
    if(m.grounded)crack(g,o);
    else if(m.type==='bolt'&&o.pearl)g.denLog.misses++
  }
  function hunt(g,o,e,dt){
    const p=g.player,deep=!!o.variant,range=d(e,p);
    face(e,p);
    const snare=deep&&e.armored;
    const step=min(max(0,range-(deep?157:122)),dt*e.speed);
    if(!snare||range>396){
      e.x+=step*cos(e.angle);e.y+=step*sin(e.angle)
    }
    if(e.progress<1)return;
    if(deep){
      const type=snare?(!e.pattern||e.pattern%2===0?'bolt':e.fury?'cross':'ring'):
        ['cross','ring','bolt'][e.pattern%3];
      begin(g,o,type)
    }else{
      const type=range>284?'rush':e.pattern%3===1?'ring':e.fury&&e.pattern%3===2?'rush':'arc';
      begin(g,o,type)
    }
  }
  function step(g,o,dt,api){
    const e=o.actor,base=BayExplore.cfg;
    // A rush or a dodge can briefly carry both contestants over the ring.
    // The outer bound still prevents towing a den challenge across the map.
    const range=d(o,g.player);
    const engaged=g.tides&&range<=cfg.outer&&(d(e,g.player)<=cfg.contact||
      e.struckAt!=null&&g.time-e.struckAt<cfg.recent);
    o.lost=range>base.leash&&!engaged?o.lost+dt:0;
    if(o.lost+1e-8>=(g.tides?cfg.leaveAfter:base.grace))return api.fail(g,o,'巢主回巢养好了伤');
    for(const k of ['flash','freeze','lift','slow','stun'])e[k]=max(0,e[k]-dt);
    e.vx=e.vy=0;
    if(e.freeze>0)return;
    if(e.slow>0)dt*=1-e.slowPower;
    e.age=min(e.span,e.age+dt);e.progress=e.age/e.span;
    e.rest=max(0,e.rest-dt);
    if(e.motion==='wind'){
      o.tell.life=max(0,e.span-e.age);
      if(o.tell.life<=1e-8)release(g,o);
      return
    }
    if(e.motion==='hunt')return hunt(g,o,e,dt);
    if(e.motion==='strike'&&e.moveName==='rush'){
      const m=o.wake,f=1-(1-e.progress)**2;
      e.x=m.x+cos(m.a)*f*m.run;e.y=m.y+sin(m.a)*f*m.run
    }
    if(e.progress<1)return;
    if(e.motion==='strike')state(e,'guard',e.fury?cfg.returnTime*.75:cfg.returnTime);
    else{
      const lure=!!o.pearl&&e.pattern%2===0;
      state(e,'hunt',lure?cfg.cast:e.fury?.43:.64)
    }
  }
  globalThis.BayDens=Object.freeze({cfg,setup,spawn,step,hit,afterHit,floor,scale,inside,back,flankable});
})();
