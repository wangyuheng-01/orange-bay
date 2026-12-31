// V12. Optional resources share neither a random cursor nor a cooldown with
// events. A player's equipment is untouched. All spending uses actual casts.
(() => {
  'use strict';
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const cfg=Object.freeze({
    south:1800,east:3200,spit:2380,reach:140,heal:18,
    outTime:1.1,outR:176,backTime:4,backR:110,surgeDamage:16,
    bolts:3,delay:.72,range:790,blastR:188,blastDamage:128,
    emberDelay:1.05,emberR:161,emberDamage:18,emberGap:4.3,
    veils:3,linkTime:3,shieldTime:2.5,shieldR:142,novaR:255,novaDamage:140
  });
  // Non-overlapping pools, hand-sited for both islands. One source per pool
  // makes both the central coast and the farther corners useful for visiting.
  const pools=[
    [[1300,410],[1195,1290],[1610,1320]],
    [[2310,320],[2860,1590],[3050,570]],
    [[475,2190],[435,2010],[1075,2320]],
    [[1770,1970],[1820,2010],[1730,1940]]
  ];
  const outer=Object.freeze({east:6000,south:3300,spit:4660});
  const bounds=g=>g?.vast?outer:cfg;
  function zone(p,g) {
    const {east,south,spit}=bounds(g);
    if(p.x>=east || (p.y>=south&&p.x>=spit))return 3;
    return p.y>=south?2:1
  }
  function init(g){
    // Instantiate a private stream, even when the arena injects a test RNG.
    const roll=BayRandom.stream('event',(g.seed??0)^0x49534c45^(g.stage<<28));
    const anchor=g.vast?BayOutposts.offset:{x:0,y:0};
    const original=pools.map((pool,i)=>{
      const [x,y]=pool[Math.floor(roll()*pool.length)];
      return {x:x+anchor.x,y:y+anchor.y,type:i>=2?'sand':'shell'}
    });
    const sites=g.vast?original.concat(BayOutposts.resources(g)):original;
    const nodes=sites.map(({x,y,type},i)=>{
      const sand=type==='sand';
      if(g.vast&&sand)y=Math.max(bounds(g).south+65,y);
      return {x,y,id:301+i,r:cfg.reach,region:true,type:sand?'sand':'shell',done:false,
        name:sand?'青雷砂':'暖潮贝',desc:g.survey?(sand?'潮水退了，才露出砂子':'暖流能缓一缓伤痛'):sand?'潮退时拾砂':'蓄一次额外治疗'}
    });
    // Keep the old tier-II reward. The territorial fire and heart are an
    // additional bargain, accepted only with the original challenge action.
    for(const c of g.camps)if(c.tier===2)c.desc=g.survey?'守卫脚下有地火冒出来':'地火战 · 潮刃与绯潮心';
    g.regions={nodes,shell:0,sand:0,heart:0,heals:0,bolts:0,veils:0,blocked:0,
      wounds:0,fizzles:0,blasts:0,shields:0,trial:null,tell:null,owner:0,fireAt:0,
      comboUntil:0,shieldUntil:0,bolt:null,nova:null,flare:null};
  }
  function metrics(g){
    const {shell,sand,heart,heals,bolts,veils,blocked,wounds,fizzles,blasts,shields}=g.regions;
    return {shell,sand,heart,heals,bolts,veils,blocked,wounds,fizzles,blasts,shields}
  }
  const busy=g=>g.boss||g.captains?.active||g.captains?.tell||g.encounter?.hostile;
  function nearby(g){
    const s=g.regions;
    if(g.state!=='play'||s.trial)return null;
    for(const n of s.nodes){
      if(n.done||distance(n,g.player)>n.r)continue;
      if(g.survey&&n.type==='shell'&&g.player.hp>=g.player.maxHp)continue;
      if(n.type==='sand'&&(busy(g)||g.hunt.active||g.time+cfg.outTime+cfg.backTime>=g.bossAt||
          (g.captains&&globalThis.BayCaptains?.busy?.(g))))continue;
      return n
    }
    return null
  }
  function tell(g,node,phase,desc,name=node.name){
    g.emit('interact',node,{id:node.id,kind:'resource',name,desc,phase,site:true,duration:0});
  }
  function interact(g,n){
    if(!n||nearby(g)!==n)return false;
    const s=g.regions;
    if(n.type==='shell'){
      n.done=true;s.shell++;
      if(g.survey){const before=g.player.hp;g.heal(cfg.heal);tell(g,n,'won','掌心一暖，恢复 '+(g.player.hp-before)+' 点生命。');return true}
      s.heals++;
      tell(g,n,'won','下次带伤使出人物技，暖流会替你疗伤。');
    }else{
      s.trial={node:n,phase:'out',life:cfg.outTime};
      tell(g,n,'start','脚下的砂子在冒泡，潮水快喷出来了！')
    }
    return true
  }
  function erupt(g,at,r,damage,name,move){
    g.emit('break',at,{r});
    if(distance(g.player,at)>r)return false;
    const hp=g.player.hp;
    g.hurt(damage,{x:at.x,y:at.y,omen:name,move});
    if(g.player.hp<hp)g.regions.wounds++;
    return true
  }
  function mining(g,dt){
    const s=g.regions,t=s.trial;
    if(!t)return;
    const n=t.node;
    if(busy(g)||g.hunt.active){s.trial=null;return}
    t.life-=dt;
    if(t.phase==='back'&&distance(g.player,n)<=cfg.backR){
      n.done=true;s.sand++;s.trial=null;
      if(g.intel)BayIntel.learn(g,n);
      if(g.survey){g.coins+=BaySurvey.cfg.sand;return tell(g,n,'won','采砂成功  ·  +'+BaySurvey.cfg.sand+' 贝壳')}
      s.bolts+=cfg.bolts;
      tell(g,n,'won','武器技追加定点落雷 × '+cfg.bolts);
    }else if(t.life<=1e-8){
      if(t.phase==='out'){
        if(!erupt(g,n,cfg.outR,cfg.surgeDamage,n.name,'喷潮')){
          t.phase='back';t.life=cfg.backTime;return
        }
      }
      // Invulnerability can prevent the hit but cannot replace the step out.
      s.fizzles++;s.trial=null;
      if(g.state==='play')tell(g,n,'idle','砂子又淹进水里了。还能再试。')
    }
  }
  function wardens(g,dt){
    const s=g.regions,c=g.hunt.active&&g.camps.find(c=>c.id===g.hunt.active&&c.tier===2);
    if(!c||busy(g)||(g.crossing&&g.awareness&&!BayAwareness.inReach(g,c.resident))){
      s.tell=null;s.owner=0;
      return
    }
    if(c.id!==s.owner){
      s.owner=c.id;s.tell=null;s.fireAt=g.time+1.42;
    }
    if(s.tell){
      s.tell.life-=dt;
      if(s.tell.life<=1e-8){
        const loc=s.tell;
        s.tell=null;s.fireAt=g.time+cfg.emberGap;
        erupt(g,loc,loc.r,cfg.emberDamage,c.name,'绯潮地火');
      }
    }else if(g.time>=s.fireAt&&!g.front?.tell){
      // The impact point is copied once. Running out of the decal is sufficient.
      s.tell={x:g.player.x,y:g.player.y,r:cfg.emberR,life:cfg.emberDelay,maxLife:cfg.emberDelay};
      g.emit('warning',s.tell,{r:cfg.emberR,length:0});
    }
  }
  function kill(g,e){
    if(!e.huntId||e.hp>0)return;
    const c=g.camps.find(c=>c.id===e.huntId&&c.tier===2);
    if(!c?.done||c.heartTaken)return;
    c.heartTaken=true;
    const s=g.regions;
    s.tell=null;s.owner=0;
    if(g.survey)return;
    s.heart++;s.veils+=cfg.veils;
    tell(g,e,'won','潮刃与消弹潮幕各 × '+cfg.veils+'，先人物技再武器技','绯潮心');
  }
  function skill(g){
    const s=g.regions,p=g.player;
    if(s.heals&&p.hp<p.maxHp){
      s.heals--;g.heal(cfg.heal);
    }
    if(s.veils)s.comboUntil=g.time+cfg.linkTime;
  }
  function special(g){
    const s=g.regions,p=g.player;
    if(s.bolts&&!s.bolt){
      const e=g.nearest(p,null,cfg.range);
      if(e){
        s.bolts--;
        s.bolt={x:e.x,y:e.y,at:g.time+cfg.delay};
      }
    }
    if(s.veils&&s.comboUntil>g.time){
      s.veils--;s.shields++;s.comboUntil=0;s.shieldUntil=g.time+cfg.shieldTime;
      s.nova={x:p.x,y:p.y};
    }
  }
  function intercept(g,o){
    const s=g.regions;
    if(o.type!=='shot'||o.life<=0||s.shieldUntil<=g.time||distance(o,g.player)>cfg.shieldR+o.r)return false;
    o.life=0;s.blocked++;
    s.flare={x:o.x,y:o.y,until:g.time+.23};
    return true
  }
  function blast(g,at,source,r,damage){
    for(const e of g.enemies){
      if(g.state!=='play')break;
      if(e.hp&&distance(e,at)<=r+e.r)g.hit(e,source,damage,Math.atan2(e.y-at.y,e.x-at.x),160,.075)
    }
  }
  function step(g,dt){
    const s=g.regions;
    if(g.state!=='play')return;
    mining(g,dt);
    if(g.state!=='play')return;
    wardens(g,dt);
    if(g.state!=='play')return;
    if(s.nova){
      const n=s.nova;s.nova=null;
      g.emit('quake',n,{r:cfg.novaR});
      blast(g,n,'heart',cfg.novaR,cfg.novaDamage)
    }
    if(g.state==='play'&&s.bolt&&g.time+1e-8>=s.bolt.at){
      const b=s.bolt;s.bolt=null;s.blasts++;
      g.emit('lightning',b,{toX:b.x+24,toY:b.y-325});
      blast(g,b,'sand',cfg.blastR,cfg.blastDamage);
    }
  }
  globalThis.BayRegions=Object.freeze({
    cfg,init,bounds,zone,nearby,interact,step,kill,skill,special,intercept,metrics
  });
})();
