// Props and event timers run exclusively on BaySim's battle clock. This file
// also runs without a DOM, audio system or renderer in the Node simulations.
(() => {
  'use strict';
  if(!globalThis.BayOmens&&typeof require==='function')require('./omens.js');
  const propTypes = {
    stall:  {name:'橘子摊', desc:'吃个橘子，缓缓伤痛', maxCd:45, duration:0},
    bell:   {name:'海风铃', desc:'风会托起脚步，捎来远处的晶石', maxCd:35, duration:7},
    turret: {name:'潮汐炮塔', desc:'炮口会转向附近的敌人', maxCd:40, duration:12}
  };
  const center = [['stall',1090,805],['bell',1430,964],['turret',2040,920]];
  const outskirts = {
    1: [['stall',2510,1220],['bell',2720,733],['turret',572,1065]],
    2: [['stall',2675,930],['bell',1965,1350],['turret',530,706]]
  };
  const events = {
    tide:   {name:'蓝晶潮', desc:'小怪身上沾了更多晶石', maxLife:10},
    shower: {name:'流星雨', desc:'流星自动轰击附近敌群', maxLife:8}
  };
  // Offers are optional additions to the original timed passive bonuses.
  // Positions, touch ranges and spell stats are world-space battle units.
  const offers={
    tide:{name:'逐浪贝',desc:'潮印一路亮到远处',r:126,stepRadius:78,rewards:[1,1,3]},
    shower:{name:'引星锚',r:150,blast:220,delay:.9,damage:148,
      get desc(){return '星光正朝锚边聚拢'}}
  };
  const remaining = (n,dt) => n <= dt + 1e-9 ? 0 : n-dt;

  function places(sim,origin,bearing,prior,margin,subdivide=false){
    const first=prior.length===0, radii=first?(sim.regions?[408,500,464,536,350,292,238]:[408,500]):[274,336,225];
    const choices=[],count=subdivide?512:32;
    for(const radius of radii)for(let i=0;i<count;i++){
      const a=bearing+i*Math.PI/(count/2);
      const x=Math.round(origin.x+radius*Math.cos(a)),y=Math.round(origin.y+radius*Math.sin(a));
      if(x<150||x>sim.width-150||y<205||y>sim.height-185)continue;
      const blocked=b=>Math.hypot(x-b.x,y-b.y)<=b.r+margin;
      if(sim.props.some(blocked)||sim.camps?.some(blocked)||sim.shrines?.some(blocked)||sim.regions?.nodes.some(blocked))continue;
      if(sim.tides&&(sim.traces.sites.some(blocked)||sim.tides.boats.some(blocked)||
          sim.explore.sites.some(blocked)||blocked(sim.letter)))continue;
      if(prior.some(b=>Math.hypot(x-b.x,y-b.y)<206))continue;
      // Prefer a readable arc with the next mark visible, also at the map corners.
      const score=Math.min(i,count-i)*32/count+Math.abs(radius-radii[0])*.035+
        Math.max(0,Math.abs(origin.y-y)-296)*.038;
      choices.push({x,y,score})
    }
    // In a map corner between two sites the free arc can be narrower
    // than one sample. Only subdivide when every original point is blocked.
    if(!sim.legacyV10&&first&&!choices.length&&!subdivide)return places(sim,origin,bearing,prior,margin,true);
    return choices.sort((a,b)=>a.score-b.score)
  }
  function trail(sim,origin,heading,prior,left){
    if(!left)return [];
    const angle=heading+(prior.length%2?.86:-.86);
    // Backtrack when a prop or the shore would trap the next crest.
    for(const {x,y} of places(sim,origin,angle,prior,12)){
      const point={x,y},dir=Math.atan2(y-origin.y,x-origin.x);
      const tail=trail(sim,point,dir,[...prior,point],left-1);
      if(tail)return [point,...tail]
    }
    return null
  }
  function opportunity(sim,type){
    // The existing type roll is also a direction seed. Never advance an RNG
    // to place a marker or to spawn its gems, even if nobody accepts it.
    const cfg=offers[type],angle=(sim.eventRoll%65536)*Math.PI/32768;
    for(const {x,y} of places(sim,sim.player,angle,[],cfg.r+16)){
      const o={x,y,type,name:cfg.name,desc:cfg.desc,r:cfg.r,claimed:false,index:0};
      if(type==='tide'){
        const heading=Math.atan2(y-sim.player.y,x-sim.player.x);
        o.route=trail(sim,o,heading,[o],cfg.rewards.length);
        if(!o.route)continue
      }
      return o
    }
    return null
  }
  function claim(sim,o){
    o.claimed=true;
    const cfg=offers[o.type];
    if(o.type==='shower'){
      // This extra strike is fixed on the ground and can miss. Passive
      // auto-targeted meteors continue on their own, unmodified cadence.
      sim.object('meteor',o,cfg.blast,cfg.delay,0,{damage:cfg.damage,shower:true,anchor:true});
    }
    sim.emit('opportunity',o,{phase:'claim',kind:o.type})
  }
  function collect(sim,o){
    const at=o.route[o.index],cfg=offers.tide;
    if(!at||Math.hypot(sim.player.x-at.x,sim.player.y-at.y)>cfg.stepRadius)return;
    const count=cfg.rewards[o.index++];
    if(sim.survey)sim.coins+=count;
    else for(let i=0;i<count;i++){
      const a=Math.PI*2*i/count;
      sim.gems.push({x:at.x,y:at.y,vx:120*Math.cos(a),vy:120*Math.sin(a),age:0,attracted:true,bonus:true})
    }
    sim.emit('opportunity',at,{phase:'collect',kind:o.type,index:o.index,count})
  }

  function nearby(sim) {
    if (sim.state !== 'play'||sim.tides?.active) return null;
    const p = sim.player;
    let best = null, nearest = Infinity;
    for (const prop of sim.props) {
      if (prop.cd || (prop.type === 'stall' && p.hp >= p.maxHp)) continue;
      const d2 = (p.x-prop.x)**2 + (p.y-prop.y)**2;
      if (d2 <= prop.r**2 && d2 < nearest) {
        best = prop;
        nearest = d2;
      }
    }
    // Buildings always have priority, including when a new offer first appears.
    const o=sim.encounter?.offer;
    if(!best&&o&&!o.claimed&&!sim.boss&&sim.time<sim.bossAt&&Math.hypot(p.x-o.x,p.y-o.y)<=o.r)return o;
    if(!best&&sim.legacyV10===false&&globalThis.BayHunt)return BayHunt.nearby(sim)||(sim.regions?BayRegions.nearby(sim):null)||(sim.explore?BayExplore.nearby(sim):null)||(sim.traces?BayTraces.nearby(sim):null)||(sim.tides?BayTides.nearby(sim)||null:null);
    return best;
  }

  function interact(sim, prop) {
    const {id,type,name,desc,duration,maxCd} = prop;
    prop.cd = maxCd;
    prop.active = duration;
    if (type === 'stall') sim.heal(22);
    if (type === 'bell') {
      if(sim.survey)BaySurvey.bell(sim,prop);
      else sim.player.breeze=duration
    }
    if (type === 'turret') prop.shotCd = 0;
    sim.emit('interact', prop, {id,kind:type,name,desc,duration});
  }

  function fire(sim, prop) {
    const target = sim.roam?BayRoam.engaged(sim,prop,575):sim.nearest(prop, null, 575);
    if (!target) return;
    const barrel = {x:prop.x, y:prop.y-64};
    prop.angle = Math.atan2(target.y-barrel.y, target.x-barrel.x);
    prop.shotCd = .8;
    sim.emit('turret', barrel, {id:prop.id,angle:prop.angle,toX:target.x,toY:target.y});
    sim.hit(target, 'turret', 42, prop.angle, 127, .07);
  }

  function setup(sim, seed) {
    let rows=[...center,...outskirts[sim.stage]];
    if(sim.vast){
      const off=BayOutposts.offset;
      rows=rows.map(([type,x,y])=>[type,x+off.x,y+off.y]).concat(BayOutposts.props)
    }
    sim.props = rows.map(([type,x,y],i)=>({
      id:i+1,type,x,y,r:190,...propTypes[type],cd:0,active:0,angle:0,shotCd:0
    }));
    if(sim.survey)for(const p of sim.props)if(p.type==='bell'){
      p.desc='铃声能震伤、震退身边的敌人';p.duration=0
    }
    if(sim.roam)for(const p of sim.props)if(p.type==='turret')p.desc='你一交手，炮塔就来帮忙';
    sim.player.breeze = 0;
    sim.encounter = null;
    sim.nextEncounter = 15;
    // The event stream never consumes spawn, upgrade or critical-hit rolls.
    // A supplied seed allows replays and deterministic balancing runs.
    sim.encounterSeed = (seed ?? Date.now()) >>> 0;
    sim.eventRoll = sim.encounterSeed;
    if(sim.legacyV10===false)sim.forecast=BayOmens.forecast(sim);
    sim.heldInteract = false;
  }

  function roll(sim) {
    sim.eventRoll = (Math.imul(sim.eventRoll,1664525)+1013904223) >>> 0;
    return sim.eventRoll / 4294967296;
  }

  function updateEvent(sim,dt) {
    if (sim.boss || sim.time >= sim.bossAt) {
      if (sim.encounter?.type === 'shower'||(!sim.legacyV9&&sim.objects.some(o=>o.anchor)))
        sim.objects = sim.objects.filter(o=>!o.shower);
      if(sim.encounter?.hostile)BayOmens.close(sim);
      else sim.encounter = null;
      return;
    }
    if (sim.encounter) {
      sim.encounter.life = remaining(sim.encounter.life,dt);
      if (!sim.encounter.life){
        const ev=sim.encounter,o=ev.offer;
        if(sim.tides&&ev.type!=='raid'){
          const sigils=o?.index||0;
          const text=ev.type==='tide'?(sigils?'踩中 '+sigils+' / 3 道潮印，已拾取 '+offers.tide.rewards.slice(0,sigils).reduce((n,v)=>n+v,0)+' 贝壳':'未拾取潮印奖励'):
            ev.type==='shower'?(o?.claimed?'已引落流星，星雨停了':'星雨已停，引星锚随潮退去'):'礁泉平息，可以通过了';
          sim.tides.after={at:sim.time,name:ev.name,text}
        }
        if(sim.encounter.hostile)BayOmens.close(sim);
        else sim.encounter=null
      }
    }
    // Keep pre-V10 recordings on their original four independent rolls.
    // Current runs keep the first lottery and use three shuffled later slots.
    if(sim.time+1e-9>=sim.nextEncounter){
      const at=sim.nextEncounter,slot=sim.forecast?.find(v=>v.at===at);
      sim.nextEncounter=sim.forecast?(sim.forecast.find(v=>v.at>at)?.at??Infinity):at+25;
      let type=slot?.type;
      if(!type&&at+10<sim.bossAt&&roll(sim)<.45)type=roll(sim)<.5?'tide':'shower';
      // Avoid piling two roaming bosses on top of an accepted hunt.
      if(sim.roam&&type==='rift'&&(BayAwareness.sheltered(sim)||!BayRoam.engaged(sim,sim.player,655)))type='tide';
      if(type==='raid'&&sim.hunt?.active)type='shower';
      if(sim.captains&&BayCaptains.busy(sim))type=null;
      const spec=sim.roam&&type==='shower'?{...events.shower,desc:'流星追着与你交手的敌人'}:sim.survey&&type==='tide'?{name:'拾贝潮',desc:'小怪和潮印都带来了贝壳',maxLife:events.tide.maxLife}:events[type];
      if(type&&sim.time+(spec?.maxLife??BayOmens.duration(type))<sim.bossAt){
        if(spec){
          const {name,desc,maxLife}=spec;
          sim.encounter={type,name,desc,maxLife,life:maxLife,tick:0};
          if(!sim.legacyV9)sim.encounter.offer=opportunity(sim,type);
          sim.emit('encounter',sim.player,{kind:type,name,desc,duration:maxLife})
        }else BayOmens.begin(sim,type)
      }
    }
    const event=sim.encounter;
    if(event?.hostile)BayOmens.step(sim,event,dt);
    if (event?.type === 'shower') {
      event.tick = remaining(event.tick,dt);
      if (event.tick || event.life < .65) return;
      const target = sim.roam?BayRoam.engaged(sim,sim.player,825):sim.nearest(sim.player,null,825);
      if (target) {
        sim.object('meteor',target,120,.62,0,{damage:68,target,shower:true});
        event.tick = 1.4;
      }
    }
  }

  function step(sim,dt,pressed) {
    const p = sim.player;
    p.breeze = remaining(p.breeze,dt);
    for (const prop of sim.props) {
      prop.cd = remaining(prop.cd,dt);
      prop.active = remaining(prop.active,dt);
      prop.shotCd = remaining(prop.shotCd,dt);
    }
    if(pressed&&!sim.heldInteract&&sim.explore?.active?.venture&&sim.explore.active.action){
      sim.explore.pressed=true
    }else if (pressed && !sim.heldInteract) {
      const prop = nearby(sim);
      if (prop){
        if(prop===sim.encounter?.offer)claim(sim,prop);
        else if(prop.boat&&sim.tides)BayTides.interact(sim,prop);
        else if(prop.trace&&sim.traces)BayTraces.interact(sim,prop);
        else if(prop.secret&&sim.explore)BayExplore.start(sim,prop);
        else if(prop.region&&sim.regions)BayRegions.interact(sim,prop);
        else if(sim.legacyV10===false&&!sim.props.includes(prop))BayHunt.interact(sim,prop);
        else interact(sim,prop);
      }
    }
    sim.heldInteract = !!pressed;
    const o=sim.encounter?.offer;
    if(o?.claimed&&o.route&&!sim.boss&&sim.time<sim.bossAt)collect(sim,o);
    updateEvent(sim,dt);
    for (const prop of sim.props) {
      if (prop.type === 'turret' && prop.active && !prop.shotCd) fire(sim,prop);
      if (sim.state !== 'play') return;
    }
  }

  globalThis.BayEncounters = {setup,nearby,step,offers};
})();
