// Brass & indigo navigational instruments. Only the lagging damage marker
// is transient presentation state. Never write state to the simulation.
(() => {
  'use strict';
  const {poly,path,unit,star,ellipse}=BayDraw;
  const {gold,paper,clock,isInside}=BayStyle;
  const dark='#102732',deep='#112f39f5',rim='#f1c278',mint='#98f5e2';
  const {min,max,PI}=Math;
  // One purse mark at every scale. A gold fan, a dark hinge and a pearl
  // remain distinct on the parchment, the navy HUD and the shore.
  function currency(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r/25,r/25);c.lineJoin='round';
    const lip='#562513';
    path(c,'M-19 7 Q-29 -1 -21 -7 Q-22 -15 -14 -16 Q-11 -23 -5 -20 Q0 -26 5 -20 Q12 -23 14 -16 Q22 -15 21 -7 Q29 -1 19 7 L11 16 Q0 23 -11 16Z','#ffd783',lip,3.5);
    for(let j=-2;j<=2;j++){
      c.save();c.translate(0,12);c.rotate(j*.36);
      const h=31-Math.abs(j)*3;
      path(c,'M0 0 Q-11 -'+h+' 0 -'+h+' Q10 -'+h+' 0 0',j%2?'#ffb237':'#fff4ad','#c75019',1.6);
      c.restore()
    }
    ellipse(c,0,11,19,8,'#9a3d17',lip,2);
    ellipse(c,0,6,10,10,'#64cbcd',lip,2.8);
    ellipse(c,-1,4,8.2,7.5,'#e9ffff');
    ellipse(c,-4,2,3,3,'#fff');
    path(c,'M-21 9 Q0 20 21 9 Q18 20 7 20 Q0 25 -7 20 Q-18 20 -21 9Z','#ffac29',lip,2.4);
    path(c,'M-18 11 Q0 20 18 11',null,'#fff6aa',2.8);
    star(c,14,-13,6,'#fffbde');c.restore()
  }
  function shell(u,x,y,w,h,fill=deep,edge=rim){
    const c=u.c;
    c.save();c.translate(x,y);
    const f=[-w/2-7,0,-w/2+1,-h/2,-w*.29,-h/2-1,w/2-1,-h/2,w/2+7,0,w/2-1,h/2,w*.26,h/2+1,-w/2+1,h/2];
    poly(c,f,fill,'#10212a',4);
    c.fillStyle=u.grain;c.fill();c.strokeStyle=edge;c.lineWidth=1.35;c.stroke();
    c.restore()
  }
  function gem(c,x,y,r,color){
    poly(c,[x-r,y,x,y-r,x+r,y,x,y+r],color,dark,1.8);
    poly(c,[x-r*.7,y,x,y-r*.7,x,y],'#fff2ad91')
  }
  function portrait(u,s){
    const c=u.c,p=s.player,ratio=unit(p.hp/p.maxHp);
    let m=u.meter;
    if(!m||m.p!==p)m=u.meter={p,hp:p.hp,prev:ratio,since:-10};
    if(p.hp<m.hp){
      const before=m.hp/p.maxHp;
      m.prev=s.time-m.since<.16?max(m.prev,before):before;m.since=s.time
    }else if(p.hp>m.hp)m.since=-10;
    m.hp=p.hp;
    const fall=unit((s.time-m.since-.14)/.36);
    const left=84,w=286;
    c.save();
    // Lacquered wood plate, inset coral bar, a thinner blue capillary for XP.
    path(c,'M 58 24 L 378 24 L 364 42 L 375 57 L 359 64 L 370 84 L 337 93 L 71 91 Z',deep,'#181f24',4);
    path(c,'M 71 89 L 335 91 L 367 83 M 73 22 H 374',null,rim,1.8);
    c.save();
    poly(c,[left,27,369,27,353,42,366,56,left,56],'#381c26');
    c.clip();
    const value=left+ratio*w;
    if(fall<1){
      c.fillStyle='#ffdfa0';c.fillRect(left,27,(ratio+(m.prev-ratio)*(1-fall))*w,30)
    }
    c.fillStyle=u.gradient(26,31,'#f99d6c','#ee5344','#bb343b');c.fillRect(left,27,w*ratio,30);
    c.fillStyle='#ffc883';c.fillRect(left,28,w*ratio,2);
    if(ratio<1&&ratio>0){c.fillStyle='#fff3bb';c.fillRect(value-3,28,3,28)}
    c.restore();
    u.text(p.hp+' / '+p.maxHp,222,41,21,paper,'#6a2527',3,205);
    // Position reserved for the three tide stars at 310, 331 and 352.
    if(s.survey){
      u.text(BayWeapons.names[s.weapon]+'    ·    '+s.kills+' 击败',205,75,19,paper,dark,1,193)
    }else{
    u.text('Lv. '+p.level,130,75,19,paper,dark,1,64);
    const xp=unit(p.xp/p.nextXp);
    u.box(170,69,122,12,5,'#061721','#927f56',1.6);
    if(xp>0){
      u.box(172,71,118*xp,8,4,'#26bcca');u.box(172,71,118*xp,3,1,mint);
    }
    }
    ellipse(c,60,60,47,47,'#0a1e26');
    ellipse(c,60,57,45,45,u.gradient(13,90,'#fff0ba','#c58b3c','#754729','#f2c781'));
    if(s.survey)u.clipArt(u.a.horizon,[1040,0,560,560],18,15,84,84,42);
    else u.clipArt(u.a.hud,[18,10,132,124],18,15,84,84,42);
    if(ratio<=.28&&!u.lowMotion){
      c.globalAlpha=.56+.29*Math.sin(6*s.time);
      c.strokeStyle='#ff7146';c.lineWidth=3;c.beginPath();c.arc(60,57,45,0,2*PI);c.stroke()
    }
    c.restore()
  }
  function tools(u,g,inactive){
    const c=u.c,a=u.app;
    shell(u,1357,44,268,47);
    currency(c,1249,44,19);
    u.text(g.coins+' 贝壳',1324,44,21,paper,dark,1,108);
    if(inactive)return;
    const over=u.zone('stats',1385,14,117,62);
    c.save();c.translate(1386,44);
    path(c,'M 0 -14 L 0 14',null,'#ffe6a37c',1);
    // Open logbook glyph.
    path(c,'M 29 -8 Q 21 -12 17 -10 L 17 9 Q 25 8 29 11 Q 36 8 41 9 L 41 -10 Q 34 -12 29 -8 M 29 -7 V 10',null,over?'#fff8c7':rim,2.5);
    c.restore();
    u.text(a.touch?'面板':over?'面板':'Tab',1460,44,20,over?mint:paper,dark,1,53);
    u.circleButton('pause',1548,43)
  }
  function route(u,g){
    const c=u.c,busy=g.boss||g.captains?.active;
    if(g.crossing){
      const left=Math.max(0,Math.ceil(g.bossAt-g.time));
      const x=g.hunt.active?727:800;
      shell(u,x,40,298,50);
      const ready=g.intel&&g.canSummon,armed=ready&&u.app.signalProgress>0;
      if(ready){
        const hover=u.zone('summon',x-146,14,146,53);
        if(hover||armed)u.strokeWash(x-70,39,133,40,armed?'#ad4121':'#117461');
        u.text((u.app.touch?'':'B ')+(armed?'再按确认':'提前迎战'),x-69,39,21,armed?paper:gold,dark,1,126);
        if(armed){
          u.strokeWash(800,101,503,45,'#70371cee');
          u.text('即将结束探索，保留贝壳和情报。再'+(u.app.touch?'点一次':'按 B')+'迎战。',800,100,21,paper,dark,1,455);
          c.fillStyle=gold;c.fillRect(603,121,394*u.app.signalProgress,3)
        }
      }else u.text('风暴将至',x-72,39,21,left<=15?'#ffc07c':paper,dark,1,114);
      u.text(clock(left),x+66,39,28,left<=15?'#ffbd6c':mint,dark,1);
      c.save();c.fillStyle=left<=15?'#ffb448':mint;
      c.fillRect(x-108,59,216*unit(g.time/g.bossAt),3);c.restore();return
    }
    const s=g.captains,normal=g.expedition&&!busy;
    const imminent=normal&&(s.nextAt-g.time<=BayCaptains.cfg.headsUp||g.time-s.down[s.won-1]<3||g.hunt.active);
    if(!normal||imminent){
      const x=busy?526:800;
      shell(u,x,40,136,44);
      u.clipArt(u.a.hud,[744,23,52,50],x-56,24,32,32,16);
      u.text(clock(g.time),x+17,40,25,paper,dark,1);
      if(imminent){
        shell(u,614,40,138,42);
        u.text('头目  '+s.won+' / 2',614,40,20,gold)
      }
      return
    }
    const end=s.won===2;
    const due=end?g.bossAt:s.nextAt;
    const caption=end?'决战倒计时':BayCaptains.cfg[s.won+1].title;
    const start=s.won?s.down[s.won-1]:0;
    const progress=unit((g.time-start)/max(.01,due-start));
    shell(u,800,40,380,50);
    u.text(clock(g.time),673,39,26,paper,dark,1,99);
    // The next mark is an absolute time. Overtime never displays a fictitious arrival.
    u.text(caption,875,40,21,paper,dark,1,98);
    u.text(end?clock(max(0,Math.ceil(due-g.time))):clock(Math.ceil(due)),955,40,20,end?'#ffb475':mint,dark,1,66);
    for(let i=0;i<2;i++)gem(c,749+i*28,40,10,i<s.won?gold:'#537574');
    c.save();
    c.fillStyle='#395660';c.fillRect(626,59,349,3);
    c.fillStyle='#f8ca7b';c.fillRect(626,59,349*progress,3);
    gem(c,626+349*progress,60,5,paper);c.restore();
    if(isInside(u.app.mouse,{x:606,y:14,w:388,h:52})&&!u.app.touch&&!g.front.tell)
      u.readout='已胜头目  '+s.won+' / 2    ·    '+(end?'距离决战':'下次迎战')+'  '+(end?clock(max(0,Math.ceil(due-g.time))):clock(Math.ceil(due)))
  }
  function top(u,g,inactive){
    u.readout='';
    portrait(u,g);route(u,g);tools(u,g,inactive);
    if(!inactive&&!u.app.touch&&isInside(u.app.mouse,{x:92,y:61,w:273,h:34})){
      u.readout=g.survey?'战斗所得  '+g.fare.combat+' 贝壳    ·    结算后回港添置装备':'经验  '+g.player.xp+' / '+g.player.nextXp+(g.pace?'     潮星  '+g.pace.stars+' / 3':'')
    }
  }
  function guide(u,g){
    const a=u.app,p=g.player,v=a.paint.stage;
    if(!u.readout||g.captains?.tell||g.front?.tell||g.encounter?.hostile||g.regions?.trial||g.regions?.tell)return;
    if(p.y-v.y>130&&Math.abs(p.x-v.x)<440)return;
    const w=min(874,max(266,u.readout.length*21+45));
    const y=g.nearby?657:718;
    shell(u,800,y,w,44);
    u.text(u.readout,800,y,20,paper,dark,1,w-18)
  }
  globalThis.BayInstruments=Object.freeze({shell,gem,currency,top,guide});
})();
