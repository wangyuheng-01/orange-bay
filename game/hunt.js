// Crossing residents are actual damageable combatants from the opening tick.
// Older routes and tapes continue using the original opt-in portraits.
(() => {
  'use strict';
  const d=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const tuning=Object.freeze({
    siteRadius:165,retreat:1120,lock:9,heal:20,payment:18,crystals:9,
    charges:3,blades:8,restAfter:6,mend:.0075,
    1:Object.freeze({type:'crab',r:54,hp:680,growth:4,speed:232,recover:1.73}),
    2:Object.freeze({type:'slime',r:67,hp:1520,growth:6,speed:265,recover:1.24})
  });
  const dens=[[1830,437,1],[3610,721,2],[835,2030,1],[2650,2150,2],[4215,2090,1]];
  const sites=[[805,402,'spring'],[2300,1690,'spring'],[4300,1200,'spring'],
    [1420,2190,'altar'],[3230,1390,'altar']];

  function camps(g,rows,first){
    return rows.map(([x,y,tier],i)=>{
      const {type,r}=tuning[tier],id=first+i;
      const species=g.stage===2?(tier===1?'fish':'jelly'):undefined;
      const name=g.stage===2?(tier===1?'灯鳍卫':'深海灵母'):(tier===1?'珊瑚钳':'风暴胶王');
      const resident=g.crossing?g.spawn(type,x,y,true):{id,x,y,r,type,species,dir:x>g.player.x?-1:1,angle:Math.atan2(g.player.y-y,g.player.x-x),
        hp:1,maxHp:1,speed:0,stun:0,flash:0,rush:0,rest:.01,freeze:0,slow:0,lift:0};
      if(g.crossing){
        Object.assign(resident,{huntId:id,tier,title:name,species,r,speed:tuning[tier].speed});
        settle(g,resident,x,y)
      }
      return {id,x,y,tier,site:true,type:'duel',r:tuning.siteRadius,name,resident,
        desc:g.crossing?'中立 · 受伤还击':tier===1?'挑战  胜回'+tuning.heal+'血':g.survey?'地火战 · 4 贝壳':'强敌  胜得潮刃×'+tuning.charges,
        active:false,done:false}
    });
  }
  function init(g){
    g.hunt={active:0,bouts:0,won:0,hard:0,surges:0,spent:0,springs:0,altars:0};
    const densHere=g.vast?BayOutposts.shift(dens):dens;
    if(g.vast&&g.roam)densHere[0]=[densHere[0][0],950,1];
    g.camps=camps(g,densHere,101);
    const rows=g.vast?BayOutposts.shift(sites).concat(BayOutposts.sites):sites;
    g.shrines=rows.map(([x,y,type],i)=>({
      id:201+i,x,y,type,site:true,r:tuning.siteRadius,done:false,
      name:type==='spring'?'潮汐泉':'血珊瑚',
      desc:g.survey?(type==='spring'?'恢复 20 点生命':'18 血换 5 贝壳'):type==='spring'?'重置全部技能':tuning.payment+' 血换 '+tuning.crystals+' 晶'
    }));
  }
  // Append after the opening pack so their ids, species and first patrols
  // remain identical to the original centre.
  function perimeter(g){
    if(g.vast)g.camps.push(...camps(g,BayOutposts.dens,101+dens.length))
  }
  function metrics(g){return {...g.hunt}}
  function reason(g,o){
    if(o.done)return '已取用';
    if(g.crossing&&o.type==='duel')return '中立 · 受伤还击';
    const p=g.player;
    if(g.survey&&o.type==='spring')return p.hp<p.maxHp?'':'生命已满';
    if(o.type==='spring')return p.specialCd||p.orangeCd||p.dashCd?'':'技能已就绪';
    if(o.type==='altar')return p.hp>tuning.payment?'':'生命不足';
    if(g.boss)return '决战中';
    if(g.time>=g.bossAt-tuning.lock)return '首领将至';
    if(g.encounter?.type==='raid')return '巡猎中';
    if(g.hunt.active)return '交战中';
    if(g.expedition&&BayCaptains.busy(g))return '头目来袭';
    return '';
  }
  function nearby(g){
    if(g.state!=='play'||!g.hunt)return null;
    for(const list of (g.crossing?[g.shrines]:[g.camps,g.shrines]))for(const o of list)
      if(!o.done&&!o.active&&d(g.player,o)<=o.r&&!reason(g,o))return o;
    return null;
  }
  function tell(g,o,phase,desc){
    g.emit('interact',o,{id:o.id,kind:o.type,site:true,name:o.name,desc,phase,duration:0});
  }
  function attack(g,e,c){
    // Telegraph before any contact damage, including challenges accepted on top
    // of the resident. After the cue, use the ordinary projectile / rush rules.
    const veteran=c.tier===2,angry=veteran && e.hp<=e.maxHp*.5;
    const mode=veteran?(e.pattern%2?'rush':'shot'):
      (e.pattern%2 && d(e,g.player)<217?'slam':'rush');
    e.pattern++;
    g.telegraph(e,mode,mode==='shot'?(angry?7:5):1);
    e.rearm=tuning[c.tier].recover*(angry?(g.expedition?BayBalance.expedition.denFrenzy:.72):1);
  }
  function health(g,tier){
    const m=tuning[tier];
    return Math.round((m.hp+Math.min(g.time,BayBalance.progression.bossAt)*m.growth)*(g.stage===2?1.12:1)*(g.expedition&&tier===2?BayBalance.expedition.denHealth:1))
  }
  function settle(g,e,x,y,retreat=false){
    // Reuse the same actor, so projectiles cannot score multiple hits by
    // forcing a retreat. Discard stale impulses, warning and debuff timers.
    if(!retreat||!g.tides)e.hp=e.maxHp=health(g,e.tier);
    Object.assign(e,{x,y,neutral:true,aggroAt:null,dir:x>g.player.x?-1:1,
      angle:Math.atan2(g.player.y-y,g.player.x-x),winding:false,windup:null,pattern:0,rest:0,cd:10,
      vx:0,vy:0,flash:0,lift:0,freeze:0,stun:0,slow:0,slowPower:0,rush:0,rushSpeed:0,
      punished:false,tide:null,rearm:0});
  }
  // Multiple camps can be struck by the same wave. Keep one HUD and fire
  // owner, preferring the high-risk resident. Each living actor has its own AI.
  function focus(g){
    let primary;
    for(const c of g.camps)if(c.active&&(!primary||c.tier>primary.tier))primary=c;
    g.hunt.active=primary?.id||0
  }
  function provoke(g,e){
    if(!g.crossing||!e.neutral||e.hp>=e.maxHp)return;
    const c=g.camps.find(o=>o.resident===e);
    if(!c||c.done)return;
    e.neutral=false;e.aggroAt=g.time;c.active=true;
    g.hunt.bouts++;focus(g);
    // A lethal first blow must still pay the camp reward. Don't schedule
    // a phantom warning or report an encounter before the victory toast.
    if(!e.hp)return;
    // A distant splash can draw the resident out. Wait for attack range
    // instead of aiming an opener across the island.
    if(!g.awareness||d(e,g.player)<(c.tier===2?615:500))attack(g,e,c);
    tell(g,c,'start',c.tier===1?'受击反扑，横移躲开冲锋':'受击反扑，避开扇射与地火')
  }
  function interact(g,o){
    if(!o||nearby(g)!==o)return false;
    const p=g.player;
    if(o.type==='duel'){
      const m=tuning[o.tier],e=g.spawn(m.type,o.x,o.y,true);
      if(g.roam){e.roam=null;e.aggro=true}
      e.huntId=o.id;e.title=o.name;e.species=o.resident.species;e.r=m.r;
      e.hp=e.maxHp=health(g,o.tier);
      e.speed=m.speed;e.cd=10;
      o.active=true;g.hunt.active=o.id;g.hunt.bouts++;
      attack(g,e,o);
      tell(g,o,'start',o.tier===1?'横移避冲锋，获胜回复生命':g.survey?'避开地火和齐射，获胜得 4 贝壳':'避开扇形齐射，获胜解锁三次潮刃');
      return true
    }
    o.done=true;
    if(o.type==='spring'){
      if(g.survey){
        g.heal(BaySurvey.cfg.spring);g.hunt.springs++;
        tell(g,o,'spring','恢复至多 '+BaySurvey.cfg.spring+' 点生命');return true
      }
      p.specialCd=p.orangeCd=p.dashCd=0;
      g.hunt.springs++;
      tell(g,o,'spring','身法、武器技、人物技已就绪');
    }else{
      // A voluntary cost, never a hit: no kill, reflect, damage shield or i-frame.
      p.hp-=tuning.payment;g.hunt.altars++;
      if(g.survey){
        g.coins+=BaySurvey.cfg.altar;
        tell(g,o,'altar','献出 '+tuning.payment+' 点生命，获得 '+BaySurvey.cfg.altar+' 贝壳');return true
      }
      for(let i=0;i<tuning.crystals;i++){
        const a=i*2*Math.PI/tuning.crystals;
        g.gems.push({x:o.x,y:o.y,vx:190*Math.cos(a),vy:190*Math.sin(a),age:0,attracted:true,bonus:true});
      }
      tell(g,o,'altar','献出 '+tuning.payment+' 生命，获得 '+tuning.crystals+' 颗蓝晶');
    }
    return true
  }
  function step(g,dt){
    if(g.crossing){
      for(const c of g.camps){
        if(c.done)continue;
        const e=c.resident;
        // This is the live map marker, not a respawn point. The original den
        // remains in e.roam for the walk back after a pursuit.
        if(g.awareness){c.x=e.x;c.y=e.y}
        if(!c.active){
          // Match the old time-scaled encounter on first contact. Health
          // never grows while in combat, even if the player kites for minutes.
          if(Math.floor(g.time)!==Math.floor(g.time-dt)){
            if(g.tides&&e.hp<e.maxHp){
              // Persist the wound on the walk home, even through repeated
              // engagements. Resume world scaling only when resting safely.
              if(e.roam.returning||g.time-e.lostAt<tuning.restAfter||
                d(e,g.player)<BayAwareness.spec(e).release)continue;
              e.maxHp=health(g,c.tier);
              e.hp=Math.min(e.maxHp,e.hp+Math.ceil(e.maxHp*tuning.mend))
            }else e.hp=e.maxHp=health(g,c.tier)
          }
          continue
        }
        if(g.awareness?!e.aggro:d(g.player,c)>tuning.retreat){
          if(!g.awareness)g.objects=g.objects.filter(o=>o.caster!==e);
          settle(g,e,c.x,c.y,true);
          c.active=false;focus(g);
          tell(g,c,'retreat',g.awareness?'追击结束，守卫恢复中立':'离开领地，守卫恢复中立')
        }else schedule(g,e,c,dt)
      }
      return
    }
    const h=g.hunt;
    if(!h.active)return;
    const c=g.camps.find(o=>o.id===h.active);
    const e=g.enemies.find(u=>u.huntId===h.active&&u.hp);
    if(!e||g.boss||g.time>=g.bossAt||d(g.player,c)>tuning.retreat){
      // A forfeited opponent is removed without loot or a defeat trigger.
      // Already-fired shots retain their trajectory and remain avoidable.
      if(e){
        e.hp=0;
        g.objects=g.objects.filter(o=>o.caster!==e);
      }
      h.active=0;c.active=false;
      if(!g.boss)tell(g,c,'retreat','离开领地，挑战中止');
      return
    }
    schedule(g,e,c,dt)
  }
  // Own the attack schedule while preserving the normal move and hit logic.
  function schedule(g,e,c,dt){
    e.cd=10;
    const tick=dt*(e.slow?1-e.slowPower:1);
    // The bite scheduler runs after this function and decrements rest.
    // Reserve that final tick for a ready special, without ever replacing
    // an already telegraphed swipe or freezing the pursuit timer.
    if(e.freeze||e.rush||e.winding||e.rest>(g.tides?tick:0)||e.stun)return;
    e.rearm=Math.max(0,e.rearm-tick);
    if(!e.melee&&!e.rearm&&d(e,g.player)<(c.tier===2?615:500))attack(g,e,c);
  }
  function kill(g,e){
    if(!e.huntId||e.hp>0)return;
    const c=g.camps.find(o=>o.id===e.huntId);
    if(g.crossing?(!c?.active||c.done||c.resident!==e):g.hunt.active!==e.huntId)return;
    c.done=true;c.active=false;
    if(g.crossing)focus(g);else g.hunt.active=0;
    g.hunt.won++;
    if(c.tier===1){
      g.heal(tuning.heal);
      tell(g,c,'won','击败守卫，恢复至多 '+tuning.heal+' 生命');
    }else{
      g.hunt.hard++;
      if(g.survey)return tell(g,c,'won','击败守卫  ·  +'+BaySurvey.cfg.warden+' 贝壳');
      g.hunt.surges+=tuning.charges;
      g.player.specialCd=0;
      tell(g,c,'won','武器技已就绪，附带八方潮刃 × '+g.hunt.surges);
    }
  }
  function special(g,angle=g.player.angle){
    if(!g.hunt.surges)return;
    g.hunt.surges--;g.hunt.spent++;
    // One hit per enemy for the entire ring. Standing on the target must
    // never turn a single cast into eight simultaneous point-blank hits.
    const hits=new Set();
    for(let i=0;i<tuning.blades;i++){
      const a=angle+i*2*Math.PI/tuning.blades;
      g.object('wave',g.player,60,.72,a,{hits,huntWave:true});
    }
    g.emit('wave',g.player,{angle});
  }
  globalThis.BayHunt=Object.freeze({init,perimeter,step,nearby,interact,kill,special,metrics,tuning,reason,provoke});
})();
