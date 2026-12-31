// The shore is generated once, with a private stream. Rendering, discovery
// order and retries never draw a card or consume any spawn/loot randomness.
(() => {
  'use strict';
  if(!globalThis.BayLetter&&typeof require==='function')require('./letter.js');
  const {max,min,hypot,sin,cos,atan2,PI,round}=Math;
  const dist=(p,q)=>hypot(p.x-q.x,p.y-q.y),tau=2*PI;
  const cfg=Object.freeze({
    sight:715,reach:155,stone:78,stepTime:9,walkAway:565,retry:5,
    leash:710,grace:1.2,baseHp:1780,hpPerSec:5,guardHp:2100,guardPerSec:6,
    shellXp:10,escortXp:12,treasureXp:16,redXp:31,blueXp:37,
    turtleTime:19,petSpeed:222,petWait:340,goal:125,openTime:4,chestR:235,stormTime:13,
    price:18,overdrive:3,kiteTime:1.65,cleave:105,cleaveTime:3,surge:12,
    wind:.81,rage:.66,sector:2.27,sweep:317,ring:396,hole:143,pool:144
  });
  const info=Object.freeze({
    garden:['月贝庭','循光踏石 · 护命珠','沙里有一块发亮的贝石，光底下藏着能护身的珠子。'],
    nest:['赤钳巢','唤醒 · 夺碎甲牙','钳影扫过的地方，连礁石也裂了。胜者能取走碎甲牙。'],
    deep:['幽潮巢','唤醒 · 夺回流鳞','雷光一路追着脚印。幽潮母守着的回流鳞就在前面。'],
    turtle:['迷途海龟','护送 · 获治疗','把小龟送到同伴身边，别走太快'],
    chest:['风暴宝箱','避雷开箱 · 雷砂','一走进金圈，锁舌就松了。雷光也跟着落了下来。'],
    idol:['血珀古碑','献 18 生命 · 连施','献出 18 生命，就能接连使出武器技。']
  });
  function setup(g){
    const roll=BayRandom.stream('event',((g.seed??0)^0x634fa108^Math.imul(g.stage,76191))>>>0);
    const sites=[],occupied=[...g.props,...g.shrines,...g.camps,...g.regions.nodes];
    const p=g.player;
    // Choose clearings outside interaction, decoration and patrol centres.
    function pick(kind,allowed){
      const gap=kind==='garden'?632:kind==='nest'?560:393;
      // Try a seed-dependent walk first. A bounded grid fallback makes map
      // generation safe even with a degenerate RNG.
      for(let i=0;i<6500;i++){
        const x=i<280?round(510+8580*roll()):510+((i-280)%86)*100;
        const y=i<280?round(535+4320*roll()):535+Math.floor((i-280)/86)*100;
        if(y>4855)break;
        const q={x,y},d=dist(p,q);
        if(!allowed(q,d)||sites.some(o=>dist(o,q)<1060))continue;
        if(occupied.some(o=>dist(o,q)<gap))continue;
        return q
      }
      throw Error('no clearing for '+kind)
    }
    function site(kind,allowed,variant=''){
      const point=pick(kind,allowed),[name,desc,hint]=info[variant||kind];
      const o={...point,kind,variant,name,desc,hint,secret:true,id:601+sites.length,
        r:cfg.reach,phase:'idle',seen:false,at:0,retryAt:0,visits:0,done:false};
      sites.push(o);return o
    }
    const types=['turtle','chest','idol'];
    const draw=()=>types.splice(Math.floor(roll()*types.length),1)[0];
    const first=draw();
    site(first,(_,d)=>d>=570&&d<1000);
    const garden=site('garden',({x,y},d)=>d>1270&&d<2580&&(x<2300||y<1290||y>4070));
    const dir=roll()<.5?-1:1,a=tau*roll();
    garden.index=0;garden.stones=Array.from({length:3},(_,i)=>({
      x:garden.x+round(231*cos(a+dir*i*tau/3)),y:garden.y+round(231*sin(a+dir*i*tau/3))
    }));
    // The chart shows a search area, never the exact gate before discovery.
    garden.clue={x:garden.x+round(255*cos(a)),y:garden.y+round(255*sin(a))};
    site('nest',({x,y},d)=>d>1350&&d<3220&&(x>5600||y>3550),'');
    site('nest',({x},d)=>x>6990&&d>3450,'deep');
    site(draw(),({x,y})=>x<2220&&y>900);
    site(['turtle','chest','idol'][Math.floor(roll()*3)],({x,y})=>x>6220||y>4100);
    for(const o of sites)if(o.kind==='turtle'){
      // Home on the nearest western stream or tidal channel, not the player.
      const choices=[{x:o.x,y:320},{x:o.x,y:5090},{x:5460,y:o.y},{x:7160,y:o.y},
        {x:340,y:o.y},{x:9230,y:o.y}].filter(q=>dist(o,q)>630);
      o.target=choices.sort((a,b)=>dist(a,o)-dist(b,o))[0];
      const d=dist(o,o.target);
      if(d>1610)o.target={x:o.x+(o.target.x-o.x)*1540/d,y:o.y+(o.target.y-o.y)*1540/d};
    }
    g.explore={sites,active:null,guard:0,fast:0,fang:false,scale:false,
      fangUntil:0,scaleAt:0,warded:0,cleaves:0,resets:0,failed:0,bonus:0,flash:null}
    if(g.odyssey){BayDens.setup(g);BayVentures.setup(g)}
    if(g.survey)BaySurvey.describe(g);
    if(g.beacon)BayLetter.setup(g)
  }
  const api=Object.freeze({finish,fail,cue});
  function stats(g){
    const s=g.explore;
    return {sites:s.sites.map(o=>[o.id,o.kind,o.variant,o.x,o.y,+o.seen,o.phase,o.visits,o.index||0]),
      guard:s.guard,fast:s.fast,fang:s.fang,scale:s.scale,warded:s.warded,
      cleaves:s.cleaves,resets:s.resets,failed:s.failed,bonus:s.bonus,
      ...(g.letter?{letter:BayLetter.stats(g)}:{}),
      ...(g.odyssey?{dens:{...g.denLog},ventures:BayVentures.stats(g)}:{})}
  }
  function cue(g,o,text,tone='find'){
    const s=g.explore;
    s.note={at:g.time,text,tone,...(g.tides?{name:o.name}:{} )};
    g.emit('discover',o,{tone})
  }
  const lock=(g,o)=>o.done||o.retryAt>g.time||g.time>g.bossAt-
    (o.kind==='letter'?4:o.venture?o.minimum:o.kind==='nest'?(g.odyssey?17:10):o.kind==='turtle'?dist(o,o.target)/cfg.petSpeed+1:
      o.kind==='chest'?cfg.openTime+.25:o.kind==='garden'?4:0);
  function nearby(g){
    const s=g.explore;if(!s||s.active||g.trial)return null;
    if(g.letter&&!lock(g,g.letter)&&dist(g.letter,g.player)<=g.letter.r)return g.letter;
    return s.sites.find(o=>!lock(g,o)&&dist(o,g.player)<=o.r)||null
  }
  function clear(g,o){
    if(g.odyssey){o.pearl=o.breakAt=null;o.action='';g.explore.pressed=false}
    o.pet=null;o.actor=null;o.tell=null;o.wake=null;o.lost=0;
    g.explore.active=null
  }
  function fail(g,o,msg){
    if(o.actor)o.actor.hp=0;
    clear(g,o);o.phase='idle';o.at=g.time;o.index=0;o.retryAt=g.time+cfg.retry;
    g.explore.failed++;cue(g,o,msg+'。稍后还能再试。','fail')
  }
  function finish(g,o,text,xp=0){
    if(o.done)return;
    clear(g,o);o.phase='done';o.at=g.time;o.done=true;
    if(g.survey){text=BaySurvey.finish(g,o,text);xp=0}
    if(xp){BayCrossing.credit(g,xp);g.explore.bonus+=xp}
    if(g.letter)BayLetter.find(g,o);
    if(g.intel)BayIntel.learn(g,o);
    cue(g,o,text+(xp?'   +'+xp+' 经验':''),'won')
  }
  function start(g,o){
    if(!o||nearby(g)!==o||g.state!=='play')return false;
    const p=g.player,s=g.explore;
    if(o.kind==='idol'&&p.hp<=cfg.price){
      cue(g,o,'你太虚弱了，再取贝壳会有性命之忧。','fail');return false
    }
    o.seen=true;o.phase='active';o.at=g.time;o.visits++;o.index=0;o.lost=0;
    s.active=o;
    if(o.kind==='letter'){BayLetter.start(g,o,api);return true}
    if(o.venture){BayVentures.start(g,o,api);return true}
    switch(o.kind){
      case 'garden':o.until=g.time+cfg.stepTime;break;
      case 'turtle':o.pet={x:o.x,y:o.y};o.until=g.time+cfg.turtleTime;break;
      case 'chest':o.progress=0;o.next=g.time+.35;o.until=g.time+cfg.stormTime;break;
      case 'idol':
        p.hp-=cfg.price;
        if(g.survey){finish(g,o,'血珀古碑  ·  −'+cfg.price+' 生命');return true}
        s.fast+=cfg.overdrive;p.specialCd=0;
        finish(g,o,'血珀发烫，武器技暂时能接连施展。');return true;
      case 'nest':{
        const deep=!!o.variant;
        const angle=atan2(o.y-p.y,o.x-p.x);
        const e=g.spawn(deep?'slime':'crab',o.x+cos(angle)*120,o.y+sin(angle)*120,true);
        const hp=round(deep?cfg.guardHp+g.time*cfg.guardPerSec:cfg.baseHp+g.time*cfg.hpPerSec);
        Object.assign(e,{nestId:o.id,roam:null,aggro:true,aggroAt:g.time,r:deep?77:73,
          title:deep?'幽潮母':'赤钳王',hp,maxHp:hp,speed:deep?133:171,cd:.68,pattern:0});
        if(g.stage===2)e.species=deep?'jelly':'urchin';
        o.actor=e;if(g.odyssey)BayDens.spawn(g,o);break
      }
    }
    cue(g,o,o.name+'  ·  '+o.hint,'start');return true
  }
  function stone(g,o){
    if(dist(o,g.player)>cfg.walkAway||g.time>o.until)return fail(g,o,'沙里的微光熄灭了');
    if(dist(g.player,o.stones[o.index])<=cfg.stone){
      if(++o.index===3){
        if(g.survey)return finish(g,o,'贝石连成了一串，沙里露出了贝壳。');
        g.explore.guard++;
        finish(g,o,'月贝珠  ·  抵挡下一次伤害',cfg.shellXp)
      }else g.emit('discover',o,{tone:'stone'})
    }
  }
  function escort(g,o,dt){
    if(g.time>o.until)return fail(g,o,'小龟游回了网边');
    const p=g.player,d=dist(o.pet,p);
    if(d>32&&d<=cfg.petWait){
      const f=min(d-32,cfg.petSpeed*dt)/d;
      o.pet.x+=(p.x-o.pet.x)*f;o.pet.y+=(p.y-o.pet.y)*f
    }
    if(dist(o.pet,o.target)<=cfg.goal){
      g.heal(16);
      if(g.survey)return finish(g,o,'小龟追上了同伴，暖流也抚过你的伤口。');
      g.regions.heals+=2;
      finish(g,o,'归潮  ·  回 16 血，人物技额外治疗两次',cfg.escortXp)
    }
  }
  function storm(g,o,dt){
    const d=dist(o,g.player);
    if(d>cfg.walkAway||g.time>o.until)return fail(g,o,'海浪吞没了箱锁');
    if(d<=cfg.chestR)o.progress+=dt;
    if(g.time>=o.next&&!o.tell){
      o.tell={type:'bolt',x:g.player.x,y:g.player.y,r:108,life:.76,maxLife:.76};
      o.next=g.time+1.14;g.emit('discover',o,{tone:'warn'})
    }
    resolve(g,o,dt);
    if(g.state==='play'&&o.progress+1e-8>=cfg.openTime){
      if(g.survey)return finish(g,o,'咔哒一声，箱锁终于松开了。');
      g.regions.bolts+=2;g.player.specialCd=0;
      finish(g,o,'风暴宝箱  ·  武器技就绪，附落雷两次',cfg.treasureXp)
    }
  }
  function inside(m,p){
    if(m.duel&&(m.type==='rush'||m.type==='cross'))return BayDens.inside(m,p);
    const d=dist(m,p);
    if(d>m.r)return false;
    if(m.type==='ring')return d>=m.inner;
    if(m.type==='arc')return d<40||cos(atan2(p.y-m.y,p.x-m.x)-m.a)>=cos(m.span/2);
    return true
  }
  function resolve(g,o,dt){
    const m=o.tell;if(!m)return;
    if((m.life-=dt)>1e-8)return;
    o.tell=null;o.wake={...m,at:g.time};
    const e=o.actor;
    if(e){e.winding=false;e.rest=m.fury?.62:.91;e.cd=m.fury?.41:.61}
    const amount=e?(m.fury?25:20):14;
    g.emit('discover',m,{tone:'smash'});
    if(inside(m,g.player))g.hurt(amount,{x:m.x,y:m.y,omen:e?.title||o.name,
      move:m.type==='arc'?'裂钳横斩':m.type==='ring'?'环震':'落雷'})
  }
  // One live, dodgeable telegraph. Both art and damage use this frozen shape.
  function fight(g,o,dt){
    const p=g.player,e=o.actor;
    // Heavy guards absorb knockback. The locked attack origin cannot drift.
    e.vx=e.vy=0;
    o.lost=dist(p,o)>cfg.leash?o.lost+dt:0;
    if(o.lost+1e-8>=cfg.grace)return fail(g,o,'巢主回巢养好了伤');
    for(const k of ['lift','slow','flash','freeze'])e[k]=max(0,e[k]-dt);
    if(e.freeze>0)return;
    dt*=e.slow?1-e.slowPower:1;
    if(o.tell)return resolve(g,o,dt);
    e.stun=max(0,e.stun-dt);e.rest=max(0,e.rest-dt);
    if(e.rest>0)return;
    if(e.stun>0&&e.cd>0){e.cd=max(0,e.cd-dt);return}
    const a=atan2(p.y-e.y,p.x-e.x),d=dist(e,p);
    e.angle=a;e.dir=cos(a)<0?-1:1;
    e.cd=max(0,e.cd-dt);
    // A stationary long-range build must also react. Telegraph a locked
    // impact on a sustained kite, never a projectile that tracks after cast.
    e.kite=d>(o.variant?620:310)?(e.kite||0)+dt:0;
    if(e.cd>0||e.kite&&e.kite<cfg.kiteTime){
      const step=min(max(0,d-(o.variant?178:103)),dt*e.speed);
      e.x+=cos(a)*step;e.y+=sin(a)*step;
      e.x=max(e.r,min(g.width-e.r,e.x));e.y=max(45+e.r,min(g.height-e.r-45,e.y));
      return
    }
    const fury=e.hp<=e.maxHp*.5;
    const type=e.kite?'bolt':(e.pattern++%2&&d<cfg.ring)?'ring':o.variant?'bolt':'arc';
    e.kite=0;
    const life=fury?cfg.rage:cfg.wind;
    const origin=type==='bolt'?p:e;
    o.tell={type,x:origin.x,y:origin.y,a,span:cfg.sector,inner:cfg.hole,
      r:type==='bolt'?cfg.pool:type==='arc'?cfg.sweep:cfg.ring,life,maxLife:life,fury};
    e.winding=true;g.emit('discover',e,{tone:'warn'})
  }
  function kill(g,e){
    const o=g.explore.active;
    if(!o||o.actor!==e)return;
    const s=g.explore;
    if(g.survey)return finish(g,o,e.title+'败退');
    if(o.variant){s.scale=true;finish(g,o,'回流鳞亮起时，受伤会让武器技再次就绪。')}
    else{s.fang=true;finish(g,o,'碎甲牙会在武器技后短暂发热，紧接着的普攻能震开海浪。')}
  }
  function block(g,damage){
    const s=g.explore,p=g.player;
    if(!damage||!s.guard)return damage;
    s.guard--;s.warded++;p.inv=.76;g.emit('reflect',p,{r:175,amount:damage});
    cue(g,p,'月贝珠碎裂  ·  抵挡 '+damage+' 点伤害','stone');return 0
  }
  function wounded(g){
    const s=g.explore;
    if(s.scale&&g.time>=s.scaleAt&&g.player.specialCd>0){
      g.player.specialCd=0;s.scaleAt=g.time+cfg.surge;s.resets++;
      cue(g,g.player,'回流鳞  ·  武器技就绪','stone')
    }
  }
  function special(g){
    const s=g.explore;
    if(s.fast){s.fast--;g.player.specialCd=min(g.player.specialCd,2)}
    if(s.fang)s.fangUntil=g.time+cfg.cleaveTime
  }
  function connect(g,e){
    const s=g.explore;
    if(!(s.fangUntil>g.time))return;
    s.fangUntil=0;s.cleaves++;
    // Delay by one step, so the triggering hit always owns its kill.
    s.flash={x:e.x,y:e.y,at:g.time,pending:true}
  }
  function step(g,dt){
    const s=g.explore,f=s.flash;
    if(f?.pending&&f.at<g.time){
      f.pending=false;
      g.emit('quake',f,{r:213});
      for(const e of g.enemies)if(e.hp>0&&dist(e,f)<=213+e.r)
        g.hit(e,'fang',cfg.cleave,atan2(e.y-f.y,e.x-f.x),110,.06);
      if(g.state!=='play')return
    }
    if(g.trial)return;
    if(g.letter){BayLetter.step(g,api);if(g.state!=='play')return}
    for(const o of s.sites)if(!o.seen&&dist(g.player,o)<cfg.sight){
      o.seen=true;
      if(!s.active)cue(g,o,o.kind==='garden'?'萤光尽头，海雾里藏着一枚巨贝':o.name+'  ·  '+o.desc)
    }
    const o=s.active;if(!o)return;
    if(o.venture){
      const pressed=!!s.pressed;s.pressed=false;
      return BayVentures.step(g,o,dt,api,pressed)
    }
    if(o.kind==='letter')return BayLetter.solve(g,o,api);
    if(o.actor?.lord)return BayDens.step(g,o,dt,api);
    if(o.kind==='garden')stone(g,o);
    else if(o.kind==='chest')storm(g,o,dt);
    else if(o.kind==='turtle')escort(g,o,dt);
    else if(o.kind==='nest')fight(g,o,dt)
  }
  function leave(g){
    const s=g.explore;
    if(s.active){const o=s.active;o.phase='abandoned';clear(g,o)}
    s.note=s.flash=null;s.fangUntil=0;
    if(g.letter)g.letter.order=g.letter.wake=null
  }
  globalThis.BayExplore=Object.freeze({cfg,setup,stats,nearby,start,step,kill,block,wounded,special,connect,inside,leave,lock});
})();
