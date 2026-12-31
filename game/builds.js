// Gameplay-only synergies. The UI reads the same pair definitions as the
// level-up director. No new cards, random draws, DOM or renderer dependencies.
(() => {
  'use strict';
  if (!globalThis.BayBalance && typeof require === 'function') require('./balance.js');
  const cfg = BayBalance.synergy;
  const styles=BayBalance.styles;
  const routes = [
    {id:'tide',title:'潮眼',ids:['wave','orb'],support:'shell',
      desc:'三击聚怪，守圈'+styles.tide.hold+'秒再震击',short:'守圈震击',bonus:'震击命中获'+styles.tide.ward+'点护甲'},
    {id:'sail',title:'追帆',ids:['hammer','magnet'],support:'range',
      desc:'特攻冷却时，跑出青线接贝减冷却',short:'接贝划线减冷却',bonus:'航迹留场'+styles.sail.trail+'秒'},
    {id:'storm',title:'雷引',ids:['lightning','echo'],support:null,
      desc:'三击留印，最多两枚，人物技引雷',short:'人物技引雷',bonus:'原地再落一道余雷'}
  ];
  const support=(sim,b)=>b.support||sim.skill;
  const allowed=(sim,b)=>!sim.legacyV9||b.id!=='storm';
  const present = (sim, id) => sim.ranks[id] > 0;
  const ready = (sim, route) => !sim.legacyV6 && route.ids.every(id => present(sim,id));

  function list(sim) {
    if (sim.legacyV6) return [];
    return routes.filter(b=>allowed(sim,b)).map(b => {
      const {id,title,ids,desc,bonus}=b,key=support(sim,b);
      const count = ids.filter(key => present(sim,key)).length;
      return {id,title,desc,count,parts:ids.map(key=>sim.upgrades[key].title),
        support:key,bonus,advanced:count===ids.length&&present(sim,key),
        active:count===ids.length,procs:sim.buildProcs[id]};
    });
  }

  function hint(sim, id) {
    if (sim.legacyV6) return '';
    const extra = routes.find(b=>support(sim,b)===id && ready(sim,b));
    if(!sim.legacyV9&&extra)return extra.title+' · '+(present(sim,id)?'已进阶':extra.bonus);
    const pair = routes.find(route => allowed(sim,route)&&route.ids.includes(id));
    if (!pair) return '';
    const other = pair.ids.find(key => key !== id);
    const tip = present(sim,other) ? (present(sim,id) ? '已联动' : pair.short)
      : '再选' + sim.upgrades[other].title;
    const closeRange = pair.id==='tide' && sim.weapon==='cannon' && tip!==pair.short;
    return (closeRange ? '近身' : '') + pair.title + ' · ' + tip;
  }

  // Keep the first three choices and consume the same number of normal
  // reward rolls. Offer the missing partner only immediately after picking
  // the first component. Declining doesn't let a pair occupy a slot forever.
  function guide(sim, ids) {
    const lv = sim.player.level;
    if (sim.legacyV6 || lv < 3 || lv > cfg.pairUntil || !ids.length) return ids;
    const pair = routes.find(route => allowed(sim,route)&&route.ids.includes(sim.lastChoice));
    let partner = pair && sim.ranks[sim.lastChoice]===1 && pair.ids.find(id => !present(sim,id));
    // At most one guided slot. A new component takes precedence over a
    // fifth-level support. No repeat guarantee on a manual redraw.
    if(!partner && !sim.legacyV9 && lv===styles.supportLevel){
      const active=routes.find(b=>ready(sim,b)&&!present(sim,support(sim,b)));
      if(active)partner=support(sim,active);
    }
    if (partner && !ids.includes(partner)) ids[ids.length - 1] = partner;
    return ids;
  }

  // Lock the origin of the third strike. Running away from the field is
  // allowed, but then the player's orbiting sparks also leave the field.
  function pull(sim) {
    if (sim.state !== 'play' || !ready(sim,routes[0])) return;
    const p = sim.player;
    const duration = (cfg.pullRadius - cfg.orbit) / cfg.pullSpeed;
    let count = 0;
    for (const e of sim.enemies) {
      if (!e.hp || e.neutral || e.rush || e.winding || e.type === 'boss') continue;
      const d = Math.hypot(e.x-p.x,e.y-p.y);
      if (d <= cfg.orbit || d > cfg.pullRadius) continue;
      e.tide = { x:p.x, y:p.y, until:sim.time+duration };
      count++;
    }
    if (count) {
      sim.buildProcs.tide++;
      sim.emit('tidepull',p,{r:cfg.pullRadius,count});
    }
  }

  function pullStep(sim, e, dt) {
    const a = e.tide;
    if (sim.time >= a.until || e.rush || e.winding) { e.tide = null; return; }
    const dx = a.x-e.x, dy = a.y-e.y, d = Math.hypot(dx,dy);
    if (d <= cfg.orbit) return;
    const move = Math.min(d-cfg.orbit,dt*cfg.pullSpeed*(e.elite ? .5 : 1));
    e.x += dx*move/d;
    e.y += dy*move/d;
    // Clear only outward recoil, preserving sideways motion.
    const drift = Math.min(0,(e.vx*dx + e.vy*dy)/(d*d));
    e.vx -= drift*dx;
    e.vy -= drift*dy;
  }

  // One shared launch record for all shells of the same throw. An upgrade
  // picked while shells are already in the air never changes their contract.
  function launch(sim) {
    const p = sim.player;
    return ready(sim,routes[1]) ? {x:p.x,y:p.y,spent:false,linger:!!sim.ranks.range} : null;
  }

  function catchShell(sim, launch) {
    const p = sim.player;
    if (!launch || launch.spent || !p.specialCd ||
        Math.hypot(p.x-launch.x,p.y-launch.y) < cfg.catchDistance) return;
    launch.spent = true;
    const amount = Math.min(cfg.refund,p.specialCd);
    p.specialCd -= amount;
    sim.buildProcs.sail++;
    sim.emit('sailcatch',p,{amount,fromX:launch.x,fromY:launch.y});
    if(!sim.legacyV9)BayStyles.cut(sim,launch);
  }

  globalThis.BayBuilds = { routes,list,hint,guide,pull,pullStep,launch,catchShell };
})();
