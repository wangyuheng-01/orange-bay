// The three short tolls in the lost mail. One answer per tide, in order.
// Every source, including autonomous weapons, stops at the next unbroken link.
(() => {
  'use strict';
  if(!globalThis.BayTiming&&typeof require==='function')require('./profile.js');
  const cfg=Object.freeze({plates:3,early:.18,ringRadius:185,offset:274,chipDelay:.28,hang:.34});
  function setup(g){
    g.trial.bell={toll:0,bats:0,returns:0,blocks:0,echo:!g.survey&&!!g.letter?.done,at:-10,blocked:-10,
      pending:false,source:'',answerCast:0}
  }
  const live=(g,e)=>{const b=g.trial.bell;
    return b.toll<cfg.plates&&e.hp<=Math.ceil(e.maxHp*(1-b.toll/4))
  };
  const floor=(g,e)=>Math.ceil(e.maxHp*(cfg.plates-g.trial.bell.toll)/4);
  const bonus=g=>g.trial.bell?.echo?cfg.early:0;
  // A side throw begins OUTSIDE its target. Staying at the attack origin
  // cannot bat OR finish the return tide. Aim away from the previous claw.
  function cast(g,e,m){
    const b=g.trial.bell,p=g.player;
    b.pending=false;m.window=BayTrial.cfg.window+(live(g,e)?bonus(g):0);
    if(g.intel?.mask&1)m.window+=BayIntel.early;
    // On hanging tides the chain winds once more on alternate throws,
    // including the first one. The delay is explicit and never shortens gold.
    if(g.tides?.surge===1)m.hang=g.trial.casts%2?cfg.hang:0;
    else if(!b.toll||b.toll===cfg.plates)return;
    const {left,right,top,bottom}=BayTrial.cfg;
    const dir=b.toll===1?-1:1;
    let best=-Infinity;
    for(let j=0;j<24;j++){
      const a=Math.PI*j/12,c=Math.cos(a),s=Math.sin(a);
      const x=p.x+c*cfg.offset,y=p.y+s*cfg.offset;
      if(x<left+18||x>right-18||y<top+16||y>bottom-16)continue;
      const gap=Math.hypot(x-m.cast.x,y-m.cast.y);
      const score=Math.min(gap,390)-.58*Math.abs(y-917)+s*57*dir;
      if(score>best){best=score;m.x=x;m.y=y}
    }
    m.r=cfg.ringRadius;m.side=true;
  }
  function reply(g,e,source){
    const b=g.trial.bell;
    if(g.tides&&!b.toll&&source!=='bats')return;
    if(!live(g,e)||b.answerCast===g.trial.casts)return;
    b.toll++;b[source]++;b.source=source;b.at=g.time;b.answerCast=g.trial.casts;
    b.pending=false;g.emit('bellToll',e,{count:b.toll})
  }
  function ring(g,e,m){
    g.trial.bell.pending=false;
    if(live(g,e))m.maxLife=m.life=m.life+bonus(g)
  }
  // A short tap made AFTER the return wave must own the attack. Pass
  // that intention through one remaining weapon recovery exactly once.
  // Long presses, auto-targeting and pearls already in flight cannot answer.
  function press(g,input){
    const s=g.trial,b=s.bell;
    if(!b?.pending||!s.open||input.cancelAttack){
      if(b)b.tapUntil=0;
      return
    }
    if(input.batTap&&input.attack){
      b.tapUntil=g.time+Math.max(.15,g.player.attackCd+2*BayTiming.step);
      g.heldAttack=false
    }else if(b.tapUntil>g.time)g.attackBuffer=Math.max(g.attackBuffer,b.tapUntil-g.time);
  }
  function launch(g,attack){
    const b=g.trial.bell;
    if(b?.pending&&b.tapUntil>=g.time){
      attack.returnCast=g.trial.casts;
      b.tapUntil=0
    }
  }
  function contact(g,e,attack){
    if(g.tides&&(!g.trial.bell.toll||attack?.returnCast!==g.trial.casts))return false;
    return attack&&g.trial.bell.pending&&g.trial.open&&e.rest&&!e.winding&&live(g,e)
  }
  function hit(g,e,attack){
    if(e.hp>floor(g,e)||contact(g,e,attack))return true;
    const b=g.trial.bell;
    if(g.time>=b.blocked+cfg.chipDelay){
      b.blocks++;b.blocked=g.time;g.emit('bellBlock',e,{r:e.r})
    }
    return false
  }
  function metrics(g){
    const {toll,bats,returns,blocks,echo}=g.trial.bell;
    return {toll,bats,returns,blocks,echo}
  }
  globalThis.BayBell=Object.freeze({cfg,setup,floor,live,cast,hit,contact,reply,ring,metrics,press,launch});
})();
