// V12.9 · Three optional encounters. RNG is used only while the shore is
// laid out. The tick and the painter share the exact bite window and shelter.
(() => {
  'use strict';
  const cfg=Object.freeze({
    cost:6,heal:18,shop:15,stall:161,reach:76,marketExit:360,
    fishExit:280,firstCast:3.3,secondCast:2.4,firstWindow:.61,secondWindow:.42,
    keepTime:1.45,catchXP:8,doubleXP:18,
    waves:3,interval:1.95,radius:180,safeR:83,exit:380,damage:13,lanternXP:17
  });
  const {abs,hypot,cos,sin,PI,floor,min}=Math,d=(p,q)=>hypot(p.x-q.x,p.y-q.y);
  const book={
    trade:['浮舟商铺','挑一只货箱','左箱里是免费的草药，右箱里的潮幕收 6 贝壳。','商',1],
    fish:['金鳍钓场','试试手气','鱼咬稳时会闪出金光。想再钓一条，先前那条也可能跑掉。','钓',cfg.firstCast],
    beacon:['风眼灯塔','守住灯火','浪头打过来时，礁石背后还有一小片青水。守住灯，能拿到潮幕。','灯',cfg.waves*cfg.interval]
  };
  function setup(g){
    if(!g.odyssey)return;
    const roll=BayRandom.stream('event',((g.seed??0)^0x9a8316bc^Math.imul(g.stage,41873))>>>0);
    function shuffle(a){
      for(let j=a.length-1;j>0;j--){
        const i=floor(roll()*(j+1));[a[i],a[j]]=[a[j],a[i]]
      }
      return a
    }
    const sites=shuffle(g.explore.sites.filter(o=>[601,605,606].includes(o.id)));
    const choices=shuffle(Object.keys(book));
    const preserved=new Set(),keep=roll()<.5?1:2;
    for(const o of sites){
      // V12.8's first two draws differ. Preserve one or two unique old
      // encounters in place, including all their precomputed destinations.
      if(preserved.size<keep&&!preserved.has(o.kind)){
        preserved.add(o.kind);continue
      }
      const kind=choices.pop(),[name,desc,hint,badge,minimum]=book[kind];
      Object.assign(o,{kind,name,desc,hint,badge,minimum,venture:true});
      delete o.target;
      if(kind==='trade'){
        o.left={x:o.x-cfg.stall,y:o.y+39};
        o.right={x:o.x+cfg.stall,y:o.y+39}
      }else if(kind==='fish'){
        o.bites=[.40+.39*roll(),.32+.46*roll()];
      }else{
        const a=roll()*PI*2;
        o.rocks=shuffle([0,1,2].map(i=>{
          const angle=a+2*PI*i/3;
          return {x:o.x+cfg.radius*cos(angle),y:o.y+cfg.radius*sin(angle),angle}
        }))
      }
    }
  }
  const stats=g=>g.explore.sites.filter(o=>o.venture).map(o=>({
    id:o.id,kind:o.kind,claim:o.claim||'',saved:o.saved||0,
    stage:o.phase==='active'?(o.keep?'hold':o.index):null
  }));
  function hook(o,cast,at){
    o.keep=false;o.onGold=false;o.index=cast;o.castAt=at;
    o.duration=cast?cfg.secondCast:cfg.firstCast;
    o.until=at+o.duration;o.progress=0;
    o.targetPhase=o.bites[cast];
    o.halfWidth=(cast?cfg.secondWindow:cfg.firstWindow)/o.duration/2;
    o.action='等鱼咬稳'
  }
  function wave(o,now){
    o.shelter=o.rocks[o.index];
    o.until=now+cfg.interval;o.progress=0
  }
  function start(g,o,api){
    if(o.kind==='trade'){
      o.until=g.time+cfg.shop;o.action='走近一侧货箱'
    }else if(o.kind==='fish')hook(o,0,g.time);
    else{
      o.saved=0;o.action='';wave(o,g.time)
    }
    api.cue(g,o,o.name+'  ·  '+o.hint,'start')
  }
  function chosen(o,p){
    return d(o.left,p)<=cfg.reach?'left':d(o.right,p)<=cfg.reach?'right':''
  }
  function trade(g,o,api,pressed){
    if(g.time>o.until||d(o,g.player)>cfg.marketExit)return api.fail(g,o,'商船离岸');
    const side=chosen(o,g.player);
    const canPay=g.coins>=cfg.cost;
    o.action=side==='left'?'免费领药':side==='right'?(canPay?'支付 6 贝壳':'贝壳不足'):'走近一侧货箱';
    if(!pressed||!side)return;
    if(g.survey){
      if(side==='right'&&!canPay)return api.cue(g,o,'贝壳不足，左边可免费领药','fail');
      const p=g.player,hp=p.hp;
      if(hp>=p.maxHp)return api.cue(g,o,'生命已满，先把药留在这里吧。','stone');
      if(side==='right')g.coins-=cfg.cost;
      o.claim=side==='left'?'medicine':'soup';g.heal(side==='left'?cfg.heal:p.maxHp);
      return api.finish(g,o,(side==='left'?'草药':'药汤  ·  −6 贝壳')+'  ·  恢复 '+(p.hp-hp)+' 点生命')
    }
    if(side==='left'){
      const hp=g.player.hp;
      g.heal(cfg.heal);g.regions.heals++;
      o.claim='medicine';
      api.finish(g,o,'草药包  ·  回血 '+(g.player.hp-hp)+'，受伤后用人物技能再回一次血')
    }else if(canPay){
      g.coins-=cfg.cost;g.regions.veils+=2;o.claim='veil';
      api.finish(g,o,'潮幕  ·  人物技后紧接武器技，能震散飞来的敌弹。')
    }else api.cue(g,o,'贝壳不足，左边可免费领药','fail')
  }
  function fish(g,o,api,pressed){
    if(d(o,g.player)>cfg.fishExit)return api.fail(g,o,'鱼线绷断');
    if(o.keep){
      if(g.time>=o.until){hook(o,1,o.until);return}
      if(pressed){
        o.claim='fish';
        if(g.survey)return api.finish(g,o,'钓到一条金鳍鱼');
        g.regions.heals++;
        return api.finish(g,o,'金鳍鱼  ·  受伤后用人物技多回一次血',cfg.catchXP)
      }
      return
    }
    if(g.time>=o.until)return api.fail(g,o,'鱼儿脱钩');
    o.progress=min(1,(g.time-o.castAt)/o.duration);
    o.onGold=abs(o.progress-o.targetPhase)<=o.halfWidth;
    o.action=o.onGold?'收竿！':'等鱼咬稳';
    if(!pressed)return;
    if(!o.onGold)return api.fail(g,o,'没咬稳，鱼跑了');
    if(!o.index){
      o.keep=true;o.onGold=false;o.index=1;o.until=g.time+cfg.keepTime;
      o.action='收下这条鱼';
      return api.cue(g,o,'收鱼就能带走它。继续等，失手可就全跑了。','stone')
    }
    o.claim='double';
    if(g.survey)return api.finish(g,o,'两条都钓到了');
    g.regions.heals++;g.explore.fast++;
    api.finish(g,o,'两条鱼  ·  人物技回血、武器技缩短冷却各一次',cfg.doubleXP)
  }
  function beacon(g,o,api){
    if(d(o,g.player)>cfg.exit)return api.fail(g,o,'离开风眼');
    o.progress=1-(o.until-g.time)/cfg.interval;
    if(g.time<o.until-1e-8)return;
    const covered=d(o.shelter,g.player)<=cfg.safeR;
    o.flashAt=g.time;o.blocked=covered;
    if(covered){
      o.saved++;api.cue(g,o,'浪头拍在礁石上，灯还亮着。','stone')
    }else{
      g.hurt(cfg.damage,{x:o.x,y:o.y,omen:o.name,move:'潮涌'});
      if(g.state!=='play')return;
      api.cue(g,o,'浪头越过了你，灯火一晃。','smash')
    }
    if(++o.index<cfg.waves)return wave(o,o.until);
    if(o.saved<2)return api.fail(g,o,'灯火熄灭');
    o.claim=o.saved===cfg.waves?'pearl':'sail';
    if(g.survey)return api.finish(g,o,o.saved===cfg.waves?'风停了，塔灯始终没晃一下。':'风停了，灯火总算保住了。');
    g.regions.veils++;
    if(o.claim==='pearl')g.explore.guard++;
    api.finish(g,o,'灯塔亮了  ·  获得一道挡弹的潮幕'+(o.claim==='pearl'?'和一颗月贝珠':''),cfg.lanternXP)
  }
  function step(g,o,dt,api,pressed){
    if(o.phase!=='active'||g.explore.active!==o||g.trial||g.state!=='play')return;
    if(o.kind==='trade')trade(g,o,api,pressed);
    else if(o.kind==='fish')fish(g,o,api,pressed);
    else beacon(g,o,api)
  }
  globalThis.BayVentures=Object.freeze({cfg,setup,start,step,stats,chosen});
})();
