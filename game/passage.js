// 破潮远征. All transitions use combat time so they freeze with pause and rewards.
(() => {
  const {unit,star}=BayDraw;
  const gold='#ffda8e',cream='#fff4d5',deep='#081e2e',aqua='#96ffeb';
  function wash(c,k){
    if(k<=0)return;
    c.save();c.globalAlpha=unit(k);
    c.fillStyle=deep;c.fillRect(0,0,1600,900);
    c.fillStyle='#194052';
    for(let i=0;i<7;i++){
      c.beginPath();c.moveTo(0,950);c.lineTo(0,800-36*i);
      c.bezierCurveTo(630,570-18*i,910,986-22*i,1600,673-17*i);
      c.lineTo(1600,950);c.closePath();c.globalAlpha=unit(k)*.16;c.fill()
    }
    c.restore()
  }
  function warning(u,g){
    const c=u.c,remaining=g.bossAt-g.time;
    if(remaining>10)return;
    c.save();
    const danger=!!(g.front.tell||g.regions?.tell||g.hunt.active||g.encounter?.hostile);
    const y=174;
    if(!danger||remaining<3){
      c.globalAlpha=unit((10-remaining)*4);
      u.strokeWash(800,y,424,46,'#0c2634ee');
      u.text('海口传来铁链声。将军要来了！',800,y,21,gold,deep,2);
      c.fillStyle=gold;c.fillRect(630,y+17,340*unit(1-remaining/10),2);
    }
    c.restore()
  }
  function duel(u,g){
    const c=u.c,p=g.player,a=u.app,t=g.time-g.crossing.at;
    if(g.survey)BayInstruments.currency(c,235,78,15);
    u.text(g.survey?g.coins+' 贝壳':'Lv. '+p.level,294,79,18,gold,deep,3,82);
    const boost=p.guard||p.haste||p.tiger;
    if(p.charging||boost){
      const label=p.charging?'蓄力中':p.guard?'护盾':p.tiger?'虎威':'疾行';
      const fraction=p.charging?p.chargeProgress:boost/(p.guard?5:p.tiger?4:3+.3*(g.ranks?.haste||0));
      u.text(label,121,118,20,aqua,deep,3);
      c.save();c.fillStyle=deep;c.fillRect(160,115,103,7);
      c.fillStyle=aqua;c.fillRect(161,116,101*unit(fraction),5);c.restore()
    }
    if(!g.captains.tell&&!g.trial.press&&!g.trial.reflection)BayShellFX.hud(u,g);
    if(a.stick){
      const s=a.stick;
      BayDraw.ellipse(c,s.x,s.y,82,82,'#0a494f6e');
      BayDraw.ellipse(c,s.x+60*s.dx,s.y+60*s.dy,36,36,'#fff4bfba')
    }
    if(t>=1.57)return;
    c.save();
    const fade=unit((1.57-t)/.37);
    wash(c,a.lowMotion?0:unit(1-t/.52));
    c.globalAlpha=fade;
    u.strokeWash(800,157,700,128,'#092430ed');
    const intro=g.tides?'锚钳将军':g.trial.bell?'锚钳将军   ·   打断三道铁链':'决 战    ·    锚 钳 将 军';
    u.text(intro,800,133,35,gold,deep,2);
    for(const d of [-1,1])star(c,800+d*246,132,9,gold);
    u.text(g.tides?'护着他的铁链，另一头拴在锚上。':'锚落下前，红圈里会闪过一道金光。',800,182,22,cream,deep,2);
    if(g.intel)BayIntelFX.entry(u,g);
    if(g.trial.bell?.echo){
      u.strokeWash(800,247,489,43,'#0a2d3bdd');
      u.text('灯光照亮了铁锚，看得更早了。',800,247,22,aqua,deep,1)
    }
    c.restore()
  }
  globalThis.BayPassage=Object.freeze({warning,duel})
})();
