// A spare shell from a kill / third hit. This module owns the gameplay only.
// The shot carries no basic-attack budget, so it cannot drain or arm itself.
(() => {
  'use strict';
  const cfg=BayBalance.shell,dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
  const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const init=()=>({ready:null,next:0,caught:0,fired:0,parried:0,hits:0});
  function catchShell(g,e,attack,combo){
    const s=g.shell;
    if(!s||!attack||attack.special||attack.gaveShell||s.ready||g.time<s.next||
        (e.hp>0&&combo!==3)||(!e.hp&&e.type==='boss'))return;
    attack.gaveShell=true;
    s.ready={x:e.x,y:e.y,at:g.time,until:g.time+cfg.life};
    s.next=g.time+cfg.gap;
    s.caught++;
    g.emit('catchShell',e);
  }
  const armed=g=>!!g.shell?.ready && g.time>=g.shell.ready.at+cfg.wind && g.time<g.shell.ready.until;
  const incoming=(g,o)=>o.type==='shot'&&o.life>0&&dist(g.player,o)<=cfg.reflect.zone+o.r;
  function send(g,from,kind,angle,target=null){
    const t=cfg[kind];
    const o=g.object('gold',from,t.r,kind==='cannon'?1.7:1.25,angle,
      {kind,travel:t.reach,hitIds:new Set(),target,back:false});
    g.emit('castShell',o,{kind});
  }
  // The trigger is the physical press, independently of maintained attack.
  // Firing does not eat a buffered strike, reset a combo or consume any cooldown.
  function press(g,input,direction){
    const s=g.shell;
    if(!s?.ready)return;
    if(g.time>=s.ready.until){s.ready=null;return}
    if(!armed(g)||!input.attack||!input.shellTap||input.cancelAttack||g.player.charging)return;
    const p=g.player,target=g.nearest();
    const angle=direction??(target?aim(p,target):p.angle);
    s.fired++;s.ready=null;
    send(g,p,g.weapon,angle);
  }
  // Executed on an accepted movement skill, before a blink changes position.
  function reflect(g){
    if(!armed(g))return;
    const p=g.player,shots=g.objects.filter(o=>incoming(g,o));
    if(!shots.length)return;
    const s=g.shell;
    s.ready=null;s.parried+=shots.length;
    shots.sort((a,b)=>dist(a,p)-dist(b,p));
    for(const [i,o] of shots.entries()){
      o.life=0;
      if(i>=cfg.reflect.limit)continue;
      const target=g.nearest(o);
      send(g,o,'reflect',target?aim(o,target):o.angle+Math.PI,target);
    }
    g.emit('parryShell',p,{count:shots.length,r:cfg.reflect.zone});
  }
  function strike(g,o,e,angle){
    const t=cfg[o.kind];
    if(e.hp<=0||g.state!=='play')return;
    o.hitIds.add(e.id);g.shell.hits++;
    g.hit(e,'gold',t.damage,angle,t.knock,.16);
  }
  function shatter(g,o,t){
    g.emit('shatterShell',o,{r:t.blast});
    o.life=0;
    for(const e of g.enemies){
      if(dist(o,e)<=t.blast+e.r)strike(g,o,e,aim(o,e))
    }
  }
  function advance(g,o,dt){
    const p=g.player,t=cfg[o.kind],spear=o.kind==='spear';
    if(o.back){o.angle=aim(o,p);o.travel=dist(o,p)}
    else if(o.target?.hp>0)o.angle=aim(o,o.target);
    const d=Math.min(t.speed*dt,o.travel);
    o.x+=Math.cos(o.angle)*d;o.y+=Math.sin(o.angle)*d;o.travel-=d;
    const end=o.travel<=.001||o.x<=0||o.y<=0||o.x>=g.width||o.y>=g.height;
    for(const e of g.enemies){
      if(e.hp<=0||o.hitIds.has(e.id)||dist(o,e)>o.r+e.r)continue;
      if(o.kind==='hammer')return shatter(g,o,t);
      strike(g,o,e,o.angle);
      if(spear)continue;
      if(o.kind==='cannon'&&o.hitIds.size<=t.bounces){
        o.target=g.nearest(o,o.hitIds,t.link);
        if(o.target){o.angle=aim(o,o.target);o.travel=t.link+120;return}
      }
      o.life=0;return
    }
    if(!end)return;
    if(o.kind==='hammer')return shatter(g,o,t);
    if(spear&&!o.back){
      o.back=true;o.hitIds.clear();o.angle=aim(o,p);
      g.emit('castShell',o,{kind:o.kind,returning:true});return
    }
    o.life=0;
  }
  function metrics(g){
    const {fired,caught,hits,parried}=g.shell;
    return {caught,fired,hits,parried};
  }
  globalThis.BayShell=Object.freeze({cfg,init,armed,incoming,catchShell,press,reflect,advance,metrics});
})();
