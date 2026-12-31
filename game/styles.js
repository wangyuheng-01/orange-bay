// V9. Only fixed simulation steps write to this state. Use a shared launch
// and a target set so multiple shells and lingering frames cannot double-hit.
(() => {
  'use strict';
  const {ward,tide,sail,storm}=BayBalance.styles;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const spot=p=>({x:p.x,y:p.y});
  const init=()=>({anchor:null,marks:[],echoes:[],trails:[],ward:0,until:0,next:0,
    holds:0,cuts:0,blocked:0,grants:0,bolts:0,breaks:0,claims:0,steps:0});
  function metrics(g){
    const {holds,cuts,blocked,grants,bolts,breaks,claims,steps}=g.style;
    return {holds,cuts,blocked,grants,bolts,breaks,claims,steps};
  }
  function grant(g,amount){
    const st=g.style;
    st.ward=Math.max(st.ward,amount);
    st.until=g.time+ward.life;
    st.grants++;
  }
  function connect(g,e,attack){
    const st=g.style;
    if(!attack||!ward[g.weapon]||g.time<st.next||dist(g.player,e)-e.r>ward.gap)return;
    st.next=g.time+ward.cooldown;
    grant(g,ward[g.weapon]);
  }
  // A held charge applies to one actual incoming hit after armor and guard.
  function absorb(g,damage){
    const st=g.style;
    if(!st.ward || g.time>=st.until)return damage;
    const amount=Math.min(st.ward,damage);
    st.blocked+=amount;
    st.ward=0;
    g.emit('wardbreak',g.player,{amount});
    return damage-amount;
  }
  function third(g){
    const p=g.player,s=g.style;
    if(g.ranks.wave&&g.ranks.orb){
      s.anchor={...spot(p),until:g.time+tide.hold,shield:!!g.ranks.shell};
    }
    if(g.ranks.echo&&g.ranks.lightning){
      if(s.marks.length>=storm.max)s.marks.shift();
      s.marks.push({...spot(p),until:g.time+storm.life});
    }
  }
  function pulse(g,at,r,source,base){
    let count=0;
    for(const e of g.enemies){
      if(g.state!=='play')break;
      if(e.hp<=0||dist(at,e)>r+e.r)continue;
      g.hit(e,source,base,Math.atan2(e.y-at.y,e.x-at.x),95,.05);
      count++;
    }
    g.emit('surge',at,{r,source,count});
    return count;
  }
  function hold(g){
    const p=g.player,s=g.style,a=s.anchor;
    if(!a)return;
    if(dist(p,a)>tide.footing){
      s.breaks++;
      s.anchor=null;
    }else if(g.time>=a.until){
      s.anchor=null;
      const close=g.voyage&&BayVoyage.anchor(g,a);
      if(pulse(g,a,tide.radius,'undertow',tide.damage)){
        if(close){
          g.voyage.anchors++;
          if(!a.shield)grant(g,BayBalance.expedition.singleWard);
        }
        s.holds++;
        if(a.shield)grant(g,tide.ward);
      }
    }
  }
  function sweep(g,t){
    const dx=t.x-t.fromX,dy=t.y-t.fromY,mag=dx*dx+dy*dy;
    for(const e of g.enemies){
      if(g.state!=='play')break;
      if(!e.hp||t.hits.has(e.id))continue;
      const x=e.x-t.fromX,y=e.y-t.fromY;
      const q=Math.max(0,Math.min(1,(x*dx+y*dy)/mag));
      if(Math.hypot(x-dx*q,y-dy*q)>sail.halfWidth+e.r)continue;
      t.hits.add(e.id);
      g.hit(e,'wake',sail.damage,Math.atan2(dy,dx),110,.07);
    }
  }
  function cut(g,launch){
    const t={...spot(g.player),fromX:launch.x,fromY:launch.y,hits:new Set(),until:g.time+sail.trail};
    g.style.cuts++;
    sweep(g,t);
    if(launch.linger)g.style.trails.push(t);
  }
  // Mark locations are fixed at the third strike. Activate at the character
  // cast, before its knockback, then strike the same ground on the echo.
  function trigger(g){
    const s=g.style;
    if(!s.marks.length)return;
    const marks=s.marks.splice(0);
    let fired=0;
    for(const mark of marks){
      if(g.state!=='play'||mark.until<=g.time)continue;
      const e=g.nearest(mark,null,storm.reach);
      if(!e)continue;
      fired++;s.bolts++;
      const dest=spot(e);
      g.emit('lightning',mark,{toX:dest.x,toY:dest.y,angle:Math.atan2(dest.y-mark.y,dest.x-mark.x)});
      pulse(g,dest,storm.radius,'storm',storm.damage);
      if(g.ranks[g.skill])s.echoes.push({...dest,until:g.time+storm.repeatDelay});
    }
    if(fired)g.buildProcs.storm++;
  }
  function step(g){
    const s=g.style;
    if(s.ward&&s.until<=g.time)s.ward=0;
    hold(g);
    while(s.marks.length&&s.marks[0].until<=g.time)s.marks.shift();
    while(s.trails.length&&s.trails[0].until<=g.time)s.trails.shift();
    for(const t of s.trails)sweep(g,t);
    while(s.echoes.length&&s.echoes[0].until<=g.time&&g.state==='play')
      pulse(g,s.echoes.shift(),storm.radius,'storm',storm.repeatDamage);
  }
  globalThis.BayStyles=Object.freeze({init,connect,absorb,third,trigger,cut,step,metrics});
})();
