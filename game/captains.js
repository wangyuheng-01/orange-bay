// V12. Expedition commanders own their attack plans, not the ordinary creep AI.
// Each committed shape is immutable in world space until the strike goes off.
(() => {
  'use strict';
  const {sin,cos,hypot,min,max,abs,PI,atan2,round}=Math;
  const cfg={
    headsUp:5,between:12,afterFinal:6,relief:3,reefHp:1.10,reefDamage:1.08,
    // Engagement range is measured to the player's centre. There is no body damage.
    1:{at:75,title:'锚钳将军',type:'crab',r:74,hp:3350,heal:20,speed:390,engage:375,rest:1.58},
    2:{at:170,title:'裂潮司灯',type:'slime',r:77,hp:6150,heal:26,speed:432,engage:310,rest:1.34},
    anchor:{name:'沉锚',r:148,time:.95,damage:22,travel:.35},
    ring:{name:'返潮',inner:158,r:460,time:1.02,damage:23},
    cross:{name:'裂潮',width:92,r:570,time:1.02,damage:25,echo:.84},
    taken:{brace:.62,open:1.34,pursue:.86}
  };
  Object.values(cfg).filter(x=>typeof x==='object').forEach(Object.freeze);
  Object.freeze(cfg);
  const clamp=(x,a,b)=>max(a,min(b,x));
  const near=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const scale=e=>cfg.taken[e.winding?'brace':e.rest?'open':'pursue'];
  function init(g){
    if(!g.expedition)return;
    g.captains={won:0,nextAt:cfg[1].at,active:null,tell:null,after:null,announced:false,
      locks:0,strikes:0,avoids:0,at:[],down:[]};
  }
  function metrics(g){
    const s=g.captains;
    if(!s)return null;
    return {won:s.won,active:s.active?.captain||0,locks:s.locks,strikes:s.strikes,
      avoids:s.avoids,at:s.at.slice(),down:s.down.slice()}
  }
  function ready(g){
    const s=g.captains;
    return !s||s.won===2&&g.time+1e-8>=s.down[1]+cfg.afterFinal;
  }
  function busy(g){
    const s=g.captains;
    return !!s&&(!!s.active||g.time+cfg.headsUp>=s.nextAt||
      s.won>0&&g.time<s.down[s.won-1]+cfg.relief);
  }
  // Do not cancel an accepted duel, eat its reward, or make a timed raid mandatory.
  // While it plays out, busy() prevents additional waves or a second voluntary duel.
  function waiting(g){
    if(g.hunt.active)return '守卫战结束后';
    if(g.regions?.trial)return '采砂结束后';
    if(g.encounter?.hostile)return '危机结束后';
    if(g.enemies.some(e=>e.hp>0&&e.elite&&!e.neutral&&(!g.roam||!e.roam||e.aggro)))return '先击败精英';
    return '';
  }
  function step(g){
    const s=g.captains;
    if(!s)return;
    if(s.after&&g.time>=s.after.end)s.after=null;
    if(s.active||s.won>=2||g.boss||!busy(g))return;
    const id=s.won+1,spec=cfg[id];
    if(!s.announced&&g.time+cfg.headsUp>=s.nextAt){
      s.announced=true;
      g.emit('captainSoon',g.player,{rank:id});
    }
    if(g.time+1e-8<s.nextAt||waiting(g))return;
    const e=g.spawnAtEdge(spec.type,true);
    if(g.roam){e.roam=null;e.aggro=true}
    s.active=e;
    s.at.push(g.time);
    e.captain=id;e.title=spec.title;
    e.hp=e.maxHp=round(spec.hp*(g.stage===2?cfg.reefHp:1));
    if(g.stage===2)e.species=id===1?'fish':'jelly';
    e.r=spec.r;e.speed=spec.speed;e.cd=.65;
    g.emit('captainArrive',e,{rank:id});
  }
  function contains(m,p){
    const x=p.x-m.x,y=p.y-m.y;
    if(m.mode==='cross'){
      const dx=abs(x*cos(m.a)+y*sin(m.a)),dy=abs(y*cos(m.a)-x*sin(m.a));
      return max(dx,dy)<=m.r&&min(dx,dy)<=m.width
    }
    const d=hypot(x,y);
    return d>=m.inner&&d<=m.r
  }
  function lock(g,e,mode,first){
    const s=g.captains,p=g.player,spec=cfg[mode];
    const point=first||(mode==='ring'?e:p);
    // Cut across the player's heading, then rotate on the same spot at half HP.
    const heading=hypot(g.walkX,g.walkY)>1?atan2(g.walkY,g.walkX):e.angle;
    const a=first?first.a+PI/4:heading,time=first?spec.echo:spec.time;
    s.tell={x:point.x,y:point.y,fromX:e.x,fromY:e.y,mode,a,r:spec.r,inner:spec.inner||0,
      width:spec.width||0,life:time,maxLife:time,echo:!!first,
      damage:round(spec.damage*(g.stage===2?cfg.reefDamage:1))};
    s.locks++;
    e.winding=true;e.windup=s.tell;
    g.emit('captainLock',s.tell,{mode,echo:!!first});
  }
  function strike(g,e,m){
    const s=g.captains;
    s.tell=null;s.after={...m,end:g.time+.19};
    e.winding=false;e.windup=null;
    g.emit('captainStrike',m,{mode:m.mode,r:m.r});
    if(contains(m,g.player)&&!g.player.inv&&!g.player.brace){
      s.strikes++;
      g.hurt(m.damage,{x:m.x,y:m.y,omen:e.title,move:m.echo?'折光':cfg[m.mode].name});
    }else s.avoids++;
    // Thorns can kill even a winding commander. Never re-arm a dead caster.
    if(!e.hp||g.state!=='play')return;
    if(m.mode==='anchor')return lock(g,e,'ring');
    if(m.mode==='cross'&&!m.echo&&e.hp*2<=e.maxHp)return lock(g,e,'cross',m);
    e.rest=cfg[e.captain].rest;
    e.cd=e.rest+.44;
  }
  // BaySim.updateEnemy has already paused frozen actors and applied slow to dt.
  function act(g,e,dt){
    const m=g.captains.tell,p=g.player;
    e.vx=e.vy=0;
    if(m){
      m.life=max(0,m.life-dt);
      if(m.mode==='anchor'){
        const k=clamp(1-m.life/cfg.anchor.travel,0,1);
        const u=k*k*(3-2*k);
        e.x=clamp(m.fromX+(m.x-m.fromX)*u,e.r,g.width-e.r);
        e.y=clamp(m.fromY+(m.y-m.fromY)*u,e.r+45,g.height-e.r-45);
      }
      if(m.life<=1e-9)strike(g,e,m);
      return
    }
    if(e.rest)return;
    const dist=near(p,e),spec=cfg[e.captain];
    e.angle=atan2(p.y-e.y,p.x-e.x);
    if(abs(p.x-e.x)>1)e.dir=p.x>e.x?1:-1;
    if(!e.cd&&dist<=spec.engage){
      if(g.crossing&&g.trial&&e.hp<=e.maxHp/2&&e.lastCross!==g.trial.casts){
        e.lastCross=g.trial.casts;
        return lock(g,e,'cross');
      }
      return lock(g,e,e.captain===1?'anchor':'cross');
    }
    const catchUp=clamp((dist-450)/550,0,1);
    const speed=(spec.speed+220*catchUp)*(e.stun?.45:1);
    const move=min(max(0,dist-e.r-56),speed*dt);
    e.x=clamp(e.x+cos(e.angle)*move,e.r,g.width-e.r);
    e.y=clamp(e.y+sin(e.angle)*move,e.r+45,g.height-e.r-45);
  }
  function kill(g,e){
    const s=g.captains;
    if(!s||s.active!==e||e.hp>0)return;
    s.won++;s.down.push(g.time);
    s.nextAt=s.won===1?max(cfg[2].at,g.time+cfg.between):Infinity;
    s.active=null;s.tell=null;s.announced=false;
    e.winding=false;e.windup=null;
    const hp=g.player.hp;
    g.heal(cfg[e.captain].heal);
    if(!g.survey)g.player.specialCd=g.player.dashCd=0;
    g.emit('captainClear',e,{rank:e.captain,heal:g.player.hp-hp});
  }
  globalThis.BayCaptains=Object.freeze({cfg,init,step,act,kill,metrics,busy,ready,waiting,contains,scale});
})();
