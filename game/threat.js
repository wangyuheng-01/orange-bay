// Enemy commitments in world space. The HUD, the pre-attack drawing and
// collision all read this plan. No canvas, wall clock or random draws here.
(() => {
  'use strict';
  const {boss, rush, shot, slam, firstCast} = BayBalance.threat;
  const {cos,sin,min,max,hypot,atan2} = Math;
  const attackers = {
    crab:'寄居蟹', slime:'果冻', boss:'螺壳蟹王', fish:'灯笼鱼', jelly:'水母',
    urchin:'海胆', octopus:'月冠章鱼王', unknown:'未知来源'
  };
  const reefAttackers = {bubble:'jelly',thorn:'urchin',ink:'octopus',moonfall:'octopus'};
  const hazards = {bubble:'水珠',thorn:'尖刺',ink:'墨潮',moonfall:'月落'};
  // Retain values only. A projectile may outlive its shooter, and should
  // still be attributable without retaining a reference to the dead enemy.
  function describeHit(from, damage, time) {
    if(from.omen)return {species:'omen',name:from.omen,attack:from.move,damage,time};
    const enemy = from.caster || from;
    const id = from.shooter || reefAttackers[from.reef] || enemy.species || enemy.type;
    const species = Object.hasOwn(attackers,id) ? id : 'unknown';
    const name = enemy.title || from.shooterTitle || (enemy.raider?'赤潮猎手':
      (enemy.hunter&&enemy.elite?'猎手':enemy.elite||from.eliteShot?'精英':'')+attackers[species]);
    const attack = from.bite || (from.mode==='crosscut'?'截潮斩':from.mode==='undertide'?'蚀潮环':null)||hazards[from.reef] || (from.type === 'shot' ? '飞弹' :
      from.mode === 'slam' ? '震地' : from.rush ? '冲锋' : '碰撞');
    return {species,name,attack,damage,time};
  }

  function contactDistance(p,e) { return p.r+e.r*.78; }
  function posture(e) {
    return e.rush || e.winding ? 'brace' : e.rest ? 'open' : 'pursue';
  }
  function delay(elite, ranged, draw) {
    return (elite ? firstCast.elite : ranged ? firstCast.ranged : firstCast.melee) + firstCast.spread*draw;
  }
  function plan(sim,e,mode,count) {
    const p=sim.player, king=e.type==='boss';
    let dx=p.x-e.x,dy=p.y-e.y;
    if(mode==='shot'){
      const bubble=e.species==='jelly',r=bubble?15:14;
      const speed=bubble?shot.bubbleSpeed:shot.speed, lifetime=bubble?shot.bubbleLife:shot.life;
      return {mode,r,delay:shot.windup,angle:atan2(dy,dx),length:speed*lifetime,hitRadius:r+p.r*.76,
        bubble,count,spread:shot.spread,speed,lifetime};
    }
    if(mode==='slam'){
      const r=king?slam.radius:slam.eliteRadius;
      return {mode,r,delay:slam.warning,angle:atan2(dy,dx),length:0,hitRadius:r+p.r*.55};
    }
    // Lead only on commitment. Dash/blink must not turn into a huge aim offset.
    if(king && hypot(dx,dy)>165){
      dx+=sim.walkX*boss.lead;
      dy+=sim.walkY*boss.lead;
    }
    const angle=atan2(dy,dx),r=e.r*rush.width;
    // Stop at the first wall, instead of sliding down it outside the marked lane.
    const vx=cos(angle),vy=sin(angle);
    const wallX=vx===0?Infinity:((vx>0?sim.width-e.r:e.r)-e.x)/vx;
    const wallY=vy===0?Infinity:((vy>0?sim.height-e.r-45:e.r+45)-e.y)/vy;
    const length=max(0,min(rush.reach,wallX,wallY,hypot(dx,dy)+(king?boss.overrun:154)));
    return {mode,r,delay:rush.warning,angle,length,hitRadius:p.r+r};
  }
  function volley(sim,e,o) {
    for(let i=0;i<o.count;i++){
      const angle=o.angle+(i-(o.count-1)/2)*o.spread;
      sim.object('shot',o,o.r,o.lifetime,angle,{speed:o.speed,damage:8,shooter:e.species||e.type,
        eliteShot:e.elite,shooterTitle:e.title,reef:o.bubble?'bubble':undefined});
    }
    e.cd=o.bubble?2.5+sim.random()*.6:2.6+sim.random()*.72;
    e.rest=o.bubble?.35:.25;
  }
  globalThis.BayThreat=Object.freeze({posture,delay,plan,volley,describeHit,contactDistance});
})();
