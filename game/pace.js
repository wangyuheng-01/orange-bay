// V11. Battle-time schedules, opt-in boss call and elite-powered progression.
// All bonus experience is ordinary, collectable loot, never a timed level grant.
(() => {
  'use strict';
  const cfg=BayBalance.pace, cutoff=BayBalance.progression.bossAt;
  const normal=e=>!e.elite&&e.type!=='boss';
  function setup(g,opts){
    g.pace={stars:0, nextPick:0, progress:0, bonus:0, litAt:-10, escaped:0};
    g.freeSail=opts.freeSail===true;
    if(g.freeSail)g.bossAt=Infinity;
    g.nextSpawn=cfg.first;
    g.eliteTimes=cfg.hunters.slice();
    const opening=g.vast?BayOutposts.shift(cfg.opening):cfg.opening;
    if(!g.roam)for(const [x,y,kind] of opening)g.spawn(kind,x,y);
    if(g.vast)BayHunt.perimeter(g)
  }
  function stats(g){
    const {stars,progress,bonus,escaped}=g.pace;
    return {stars,progress,bonus,escaped}
  }
  function cost(level){
    const table=cfg.costs;
    return level<=table.length?table[level-1]:table[table.length-1]+(level-table.length)*BayBalance.progression.stepXp
  }
  function summonBlock(g){
    if(g.intel)return BayIntel.block(g);
    if(!g.freeSail||g.boss)return '暂不可召唤';
    if(g.time+1e-8<cfg.signalAt)return '航行满一分钟可召唤';
    if(g.hunt.active)return '请先结束守卫挑战';
    if(g.encounter?.type==='raid')return '巡猎结束后可召唤';
    return ''
  }
  function call(g){
    if(summonBlock(g))return;
    g.bossAt=g.time;
    g.eliteTimes.length=0;
    g.front.next=cfg.swells.length;
    g.front.until=g.front.chain=0;
    g.nextSpawn=cfg.boss.gap;
  }
  function describe(g){
    if(g.survey)return '每击败 6 只普通怪得 1 贝壳，精英至少 2 贝壳';
    const n=g.pace?.stars||0;
    return '潮星 '+n+'/'+cfg.every.length+'  ·  '+(n?'普通怪每 '+cfg.every[n-1]+' 只额外掉 1 晶':'击败猎手或守卫可加快成长')
  }
  function reward(g,e){
    if(g.survey)return false;
    const s=g.pace;
    if(e.elite){
      if(s.stars<cfg.every.length){
        s.stars++;s.litAt=g.time;
        g.emit('star',e,{rank:s.stars});
      }
      return false
    }
    if(!s.stars||++s.progress<cfg.every[s.stars-1])return false;
    s.progress=0;s.bonus++;
    return true
  }
  // A pursuer left well outside the camera retires without loot or kill effects.
  // Active pursuits, telegraphs, residents and projectiles stay committed.
  function retire(g,dt){
    for(const e of g.enemies){
      if(g.awareness&&e.aggro){e.farTime=0;continue}
      if((!normal(e)&&!(g.awareness&&e.hunter&&e.type!=='boss'))||!e.hp||e.winding||e.rush||e.freeze>0)continue;
      const dx=e.x-g.player.x,dy=e.y-g.player.y;
      if(dx*dx+dy*dy<=cfg.leash*cfg.leash){e.farTime=0;continue}
      e.farTime=(e.farTime||0)+dt;
      if(e.farTime>=cfg.outOfSight){
        // The camera clamps near the border, so even a distant unit can still be visible.
        const cx=Math.min(g.width-880,Math.max(880,g.player.x));
        const cy=Math.min(g.height-495,Math.max(495,g.player.y));
        if(Math.abs(cx-e.x)>990||Math.abs(cy-e.y)>620){e.hp=0;g.pace.escaped++}
      }
    }
  }
  function occupied(g){
    const raid=g.encounter?.type==='raid'&&(!g.awareness||!g.encounter.actor||g.encounter.actor.aggro);
    return !!(g.hunt.active||raid)
  }
  function spawn(g,dt){
    if(g.roam)return BayRoam.spawn(g,dt);
    retire(g,dt);
    // Late exploration cannot farm endless reinforcements or scale mobs indefinitely.
    if(g.expedition){
      if(g.boss||g.time>=BayBalance.expedition.supplyEnd||BayCaptains.busy(g))return;
    }else if(!g.boss&&g.time>=cutoff)return;
    if(!g.boss&&!occupied(g)){
      // Never release a backlog of postponed elites into the same opening.
      if(g.time>=g.eliteTimes[0]&&!g.enemies.some(e=>e.elite&&!e.neutral&&e.hp>0&&(!g.awareness||e.aggro))){
        g.eliteTimes.shift();
        const hunter=BayFront.promote(g,g.spawnAtEdge('crab',true));
        if(g.awareness)BayAwareness.arrival(g,hunter);
        if(g.eliteTimes.length)g.eliteTimes[0]=Math.max(g.eliteTimes[0],g.time+cfg.eliteGap);
      }
      BayFront.spawn(g);
    }
    g.nextSpawn-=dt;
    if(g.nextSpawn>0)return;
    const phase=g.boss?cfg.boss:(g.expedition&&g.time>=BayBalance.expedition.earlyTide?(g.crossing?BayCrossing.cfg:BayBalance.expedition):cfg).phases.find(row=>g.time<row.until);
    const resting=!g.boss&&(occupied(g)||g.front.until>g.time||!phase.gap);
    // Closed windows consume no spawn rolls. Re-opening never backfills missed spawns.
    if(resting){g.nextSpawn=.45;return}
    g.nextSpawn=phase.gap*(.88+.24*g.rng.spawn());
    const units=g.enemies.filter(e=>normal(e)&&e.hp>0);
    if(g.awareness?!BayAwareness.room(g,units,phase.cap):units.length>=phase.cap)return;
    const ranged=units.filter(e=>e.type==='slime').length;
    const kind=ranged<phase.ranged&&g.rng.spawn()<.24?'slime':'crab';
    const point=g.vast?BayOutposts.lane(g):null;
    const e=point?g.spawn(kind,point.x,point.y):g.spawnAtEdge(kind);
    if(g.awareness)BayAwareness.arrival(g,e);
    if(g.time>=60)e.speed*=e.type==='slime'?BayBalance.front.shotPace:BayBalance.front.mobPace
  }
  globalThis.BayPace=Object.freeze({setup,stats,cost,summonBlock,call,describe,reward,spawn})
})();
