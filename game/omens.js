// Seeded V10 encounters. All clocks, danger shapes and rewards belong to
// the fixed-step simulation. The paint layer consumes these shapes as-is.
(() => {
  'use strict';
  const config={
    rift:{name:'破浪礁',desc:'红圈下的泉水要喷出来了',maxLife:7.5,
      lead:.84,windup:1.15,interval:2.25,waves:3,r:155,damage:16,foeDamage:155},
    raid:{name:'赤潮巡猎',desc:'猎手横刀，潮退就走',maxLife:16,
      lead:1.55,windup:1.08,interval:3.75,r:85,halfLength:448,damage:18,
      hp:1240,perSecond:9,speed:281,heal:12,coins:10,gems:4}
  };
  for(const row of Object.values(config))Object.freeze(row);
  Object.freeze(config);
  const {abs,cos,sin,hypot,atan2,PI,min,max}=Math;
  const clamp=(x,a,b)=>max(a,min(b,x));
  const duration=type=>config[type]?.maxLife??(type==='tide'?10:8);
  const active=(s,e)=>s.state==='play'&&s.encounter===e;
  const age=e=>e.maxLife-e.life;
  function forecast(s){
    // Independent of the first 15-second gift roll, all actions and rendering.
    const draw=BayRandom.stream('event',s.encounterSeed);
    const boon=draw()<.5?'tide':'shower';
    const deck=['rift',boon,draw()<.6?'raid':boon==='tide'?'shower':'tide'];
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(draw()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]]
    }
    return deck.map((type,i)=>({type,at:[39,65,98][i]+Math.floor(draw()*3)}))
  }
  function begin(s,type){
    const cfg=config[type],p=s.player;
    const ev=s.encounter={type,name:cfg.name,desc:cfg.desc,maxLife:cfg.maxLife,life:cfg.maxLife,
      hostile:true,tells:[],nextCast:cfg.lead,wave:0};
    if(type==='raid'){
      // Place the arrival whirlpool ahead of the summon. Never teleport it
      // onto a player who chooses to walk over the warning.
      const side=p.x<s.width/2?1:-1;
      ev.portal=s.roam?BayRoam.edge(s):{x:p.x+side*537,y:clamp(p.y+(s.eventRoll%2?140:-140),205,s.height-190)};
    }
    s.emit('encounter',p,{kind:type,name:cfg.name,desc:cfg.desc,duration:cfg.maxLife,hostile:true})
  }
  function summon(s,e,cfg){
    if(s.roam&&BayRoam.exposed(s,e.portal))e.portal=BayRoam.edge(s);
    const from=e.portal,p=s.player;
    const b=e.actor=s.spawn('crab',from.x,from.y,true);
    b.raider=true;
    if(s.stage===2)b.species='fish';
    b.speed=cfg.speed;b.r=72;
    b.hp=b.maxHp=cfg.hp+Math.round(s.time*cfg.perSecond);
    b.cd=1.6;b.rest=.46;
    if(hypot(p.x-b.x,p.y-b.y)<b.r+p.r+30)b.rest=.88;
    e.nextCast=age(e)+.32;
    s.emit('raider',b,{id:b.id})
  }
  function lock(s,e,cfg){
    const p=s.player,b=e.actor;
    const tell={type:'warning',mode:e.type,angle:0,length:0,x:p.x,y:p.y,
      life:cfg.windup,maxLife:cfg.windup,r:cfg.r,hitRadius:cfg.r,omen:cfg.name,move:'礁泉'};
    if(b){
      // Alternate transverse and diagonal cleaves. The world segment and
      // rounded caps are shared with the unobscured red contour renderer.
      const angle=atan2(p.y-b.y,p.x-b.x)+PI*(e.wave%2?.25:.5);
      Object.assign(tell,{angle,move:'横斩',caster:b,length:cfg.halfLength*2,
        x:p.x-cos(angle)*cfg.halfLength,y:p.y-sin(angle)*cfg.halfLength})
    }
    e.tells.push(tell);
    e.wave++;e.nextCast=age(e)+cfg.interval;
    s.emit('omenLock',p,{kind:e.type,index:e.wave})
  }
  function inside(t,p,margin=0){
    const dx=p.x-t.x,dy=p.y-t.y,vx=cos(t.angle),vy=sin(t.angle);
    const d=clamp(dx*vx+dy*vy,0,t.length);
    return hypot(dx-d*vx,dy-d*vy)<=t.r+margin
  }
  function fire(s,e,t,cfg){
    const x=t.x+t.length*.5*cos(t.angle),y=t.y+t.length*.5*sin(t.angle);
    s.emit('omenBurst',{x,y},{kind:e.type,angle:t.angle,length:t.length,r:t.r});
    if(inside(t,s.player))s.hurt(cfg.damage,{x,y,omen:t.omen,move:t.move});
    if(!active(s,e)||e.type!=='rift')return;
    for(const b of s.enemies){
      if(s.state!=='play')break;
      if(b.hp>0&&(!s.roam||BayRoam.fighting(b))&&inside(t,b,b.r))s.hit(b,'rift',cfg.foeDamage,atan2(b.y-y,b.x-x),340,.22)
    }
  }
  function step(s,e,dt){
    const cfg=config[e.type];
    if(e.type==='raid'&&!e.actor){
      if(age(e)+1e-9>=cfg.lead)summon(s,e,cfg);
      return
    }
    if(s.roam&&e.type==='rift'&&(BayAwareness.sheltered(s)||!BayRoam.engaged(s,s.player,655))){
      e.tells.length=0;return
    }
    if(s.awareness&&e.actor&&!BayAwareness.inReach(s,e.actor)){
      e.tells.length=0;
      return
    }
    if(e.actor?.freeze>0)return;
    const t=e.tells[0];
    if(t){
      t.life=max(0,t.life-dt);
      if(t.life<=1e-9){e.tells.shift();fire(s,e,t,cfg)}
    }
    if(active(s,e)&&!e.tells.length&&age(e)+1e-9>=e.nextCast&&e.life>cfg.windup+.15&&
       (!cfg.waves||e.wave<cfg.waves))lock(s,e,cfg)
  }
  function close(s){
    const e=s.encounter;
    if(e?.actor?.hp){
      // A retreat must never count as a kill, leave a pending melee strike,
      // or invalidate ordinary fired projectiles from unrelated enemies.
      e.actor.hp=0;e.actor.winding=false;
      s.objects=s.objects.filter(o=>o.caster!==e.actor);
      s.emit('retreat',e.actor,{kind:'raid'})
    }
    s.encounter=null
  }
  function reward(s,b){
    if(!b.raider||b.hp>0||s.encounter?.actor!==b)return;
    const cfg=config.raid;
    s.encounter=null;
    s.coins+=cfg.coins;
    if(s.survey)s.fare.combat+=cfg.coins;
    if(!s.survey)for(let i=0;i<cfg.gems;i++){
      const a=i*PI*2/cfg.gems;
      s.gems.push({x:b.x,y:b.y,vx:160*cos(a),vy:160*sin(a),age:0,attracted:true,bonus:true})
    }
    const before=s.player.hp;
    s.heal(cfg.heal);
    s.emit('bounty',b,{kind:'raid',heal:s.player.hp-before,gems:s.survey?0:cfg.gems,coins:cfg.coins})
  }
  globalThis.BayOmens=Object.freeze({config,duration,forecast,begin,step,close,reward,inside})
})();
