// V10 heraldry. Read the simulation's exact clocks and hit tests, without
// affecting scheduling, reward draws or the lifetime of the hazard.
(() => {
  'use strict';
  const outcome=new WeakMap();
  const {sin,cos,PI,abs,min,max,hypot,atan2}=Math,tau=2*PI;
  const ink='#4b221b',cream='#fff5cb',gold='#ffda77',danger='#ff9671';
  const colors={raid:danger,rift:'#ffad79',tide:'#83ffff',shower:'#ffe493'};
  function mark(c,type,x,y,size){
    const {ellipse,path,poly,star}=BayDraw;
    const col=colors[type],kind=type==='tide'||type==='shower';
    c.save();c.translate(x,y);c.scale(size/64,size/64);
    c.lineCap='round';c.lineJoin='round';
    ellipse(c,0,0,32,32,ink);ellipse(c,0,-1,29,29,gold);
    ellipse(c,0,-1,26,26,kind?'#11576c':'#722638',ink,1.5);
    if(type==='raid'){
      for(const dx of [-1,1]){
        c.save();c.scale(dx,1);
        path(c,'M8 8 Q29 -1 16 -16 L14 -7 L8 -13 Q6 -6 10 -2 L6 2 Z','#f55b42',ink,2);
        path(c,'M11 -4 L14 -1 L18 -3',null,cream,1.5);c.restore()
      }
      path(c,'M-13 3 Q-10 -6 0 -5 Q10 -6 13 3 Q8 16 0 12 Q-8 16 -13 3 Z',col,ink,2);
      poly(c,[-7,0,-2,3,-6,5, -7,0],ink);
      poly(c,[7,0,2,3,6,5,7,0],ink);
      poly(c,[-7,-18,-3,-14,0,-21,4,-14,8,-18,6,-9,-5,-9],gold)
    }else if(type==='rift'){
      path(c,'M-20 10 Q-9 8 -7 -16 L0 -8 L6 -21 Q7 5 20 11 Q0 21 -20 10Z','#e25132',ink,2);
      path(c,'M-12 11 L-5 3 L-1 7 L6 -7 L8 6 L14 11 Q0 16 -12 11',gold);
      star(c,-13,-12,6,cream)
    }else if(type==='tide'){
      poly(c,[-14,-4,0,-20,14,-4,0,17],col,cream,2);
      poly(c,[-14,-4,0,-8,14,-4,0,16],'#007ed5');
      poly(c,[-14,-4,0,-8,0,16],'#3bccff');
      star(c,-9,-10,7,cream)
    }else{
      poly(c,[-16,6,15,-19,10,-9,19,-13,0,11],'#ff9243');
      star(c,-5,4,16,gold);star(c,-5,4,9,cream);star(c,-12,-13,6,cream)
    }
    c.restore()
  }
  function event(v,e){
    const pan=(e.x-v.stage.x)/880;
    if(e.type==='encounter'){
      if(!e.hostile)return false; // Keep the original tide and meteor cues.
      SFX.play(e.kind==='raid'?'boss':'warnLine',1);
    }else if(e.type==='raider'){
      SFX.play('break',.8,pan);
      v.burst(e,10,[cream,danger,gold],300);
      v.effect('ring',e,.43,{col:danger,r:135});
    }else if(e.type==='omenLock'){
      SFX.play(e.kind==='raid'?'warnLine':'warnCircle',1,pan)
    }else if(e.type==='omenBurst'){
      SFX.play(e.length?'slash':'break',1,pan);
      if(e.length){
        for(let i=-3;i<=3;i++){
          const at={x:e.x+cos(e.angle)*i*124,y:e.y+sin(e.angle)*i*124};
          v.burst(at,3,[cream,danger,gold],228)
        }
      }else{
        v.effect('fracture',e,.44,{r:e.r});
        v.effect('ring',e,.36,{col:danger,r:e.r});
        v.burst(e,12,[cream,danger,gold],343)
      }
      if(hypot(e.x-v.stage.x,e.y-v.stage.y)<660)v.kick(4,e.angle)
    }else if(e.type==='retreat'||e.type==='bounty'){
      const paid=e.type==='bounty';
      SFX.play(paid?'forge':'dash',.9,pan);
      v.effect('ring',e,.53,{col:paid?gold:danger,r:122});
      outcome.set(v.sim,{when:v.sim.time,paid,heal:e.heal});
    }else return false;
    return true
  }
  function floor(v,s){
    const e=s.encounter;
    if(!e?.hostile)return;
    const c=v.c,t=s.time,{ellipse,poly,star}=BayDraw;
    c.save();c.lineJoin='round';c.lineCap='round';
    if(e.portal){
      const at=e.actor||e.portal;
      c.save();c.translate(at.x,at.y);
      if(!e.actor){
        ellipse(c,0,0,103,72,'#41162c66');
        c.save();c.scale(1,.7);
        for(let i=0;i<5;i++){
          const a=t*3+i*tau/5;
          c.beginPath();c.arc(0,0,91,a,a+.92);
          c.strokeStyle='#82203a';c.lineWidth=15;c.stroke();
          c.strokeStyle=gold;c.lineWidth=4;c.stroke();
          star(c,68*cos(-a),68*sin(-a),8,cream)
        }
        c.restore();mark(c,'raid',0,-10+3*sin(t*8),76)
      }else{
        ellipse(c,0,0,94,40,'#8a0d2739','#6a2439',5);
        ellipse(c,0,0,95,41,null,'#ffd672',2);
        for(const dx of [-1,1]){
          c.save();c.scale(dx,1);c.translate(102+4*sin(6*t),0);
          poly(c,[0,-15,15,0,0,15,3,0],gold,ink,3);
          c.restore()
        }
      }
      c.restore()
    }
    // The standard warning renderer supplies exact full-resolution top
    // contours, lock progress, frozen tint and the player foot marker.
    for(const a of e.tells){
      if(a.length)continue;
      c.save();c.translate(a.x,a.y);c.rotate(t*.8);
      const r=a.r*(.32+.58*a.life/a.maxLife);
      for(let i=0;i<8;i++){
        c.rotate(PI/4);
        poly(c,[r-11,0,r+13,-7,r+5,0,r+13,7],cream,'#8a1e30',3)
      }
      c.restore()
    }
    c.restore()
  }
  function status(ui,s,y){
    const e=s.encounter,c=ui.c,b=e.actor,col=colors[e.type],p=s.player;
    const h=e.portal?108:81;
    ui.box(32,y,338,h,21,'#461d32ef',col,2.5);
    mark(c,e.type,70,y+38,53);
    ui.text(e.name,107,y+23,24,col,ink,2,136,'left');
    if(e.life/e.maxLife<.25)ui.text('将尽',323,y+23,20,cream,ink,2,67);
    ui.text(s.roam&&e.type==='raid'&&!b?.aggro?'猎手在红标处，还没发现你':e.desc,107,y+52,18,cream,ink,1.5,247,'left');
    if(b){
      ui.gauge(104,y+68,242,20,b.hp/b.maxHp,'#b12b31','#ff9966');
      ui.text('猎手   '+b.hp+' / '+b.maxHp,224,y+78,17,cream,ink,2,224)
    }else if(e.portal)ui.text('漩涡中即将现身',107,y+78,18,gold,ink,1.5,230,'left');
    ui.box(53,y+h-12,296*e.life/e.maxLife,5,3,col);
    if(!s.survey&&p.breeze>0){
      ui.box(34,y+h+11,308,39,20,'#075851e6','#87ffdd',2);
      ui.text('乘着海风，晶石正朝你飞来',188,y+h+31,20,cream,ink,2,288)
    }
  }
  function pointer(ui,s,e){
    const o=e.offer,point=e.actor||e.portal||(o&&(o.claimed?o.route?.[o.index]:o));
    if(!point)return;
    const v=ui.app.paint,stage=v.stage,c=ui.c,{poly}=BayDraw;
    const dx=(point.x-stage.x)*stage.zoom,dy=(point.y-stage.y)*stage.zoom;
    const col=colors[e.type];
    c.save();
    if(abs(dx)>740||abs(dy)>363){
      const k=min(665/abs(dx),264/abs(dy));
      const x=800+dx*k,y=450+dy*k;
      mark(c,e.type,x,y,49);
      c.translate(x,y);c.rotate(atan2(dy,dx));
      poly(c,[26,-12,47,0,26,12,31,0],col,ink,3)
    }else if(e.actor){
      c.translate(800+dx,450+dy-147);
      poly(c,[-10,-7,0,-2,10,-7,0,7],gold,ink,3);
      mark(c,'raid',0,-25,36)
    }
    c.restore()
  }
  function hud(ui,s){
    const e=s.encounter,v=ui.app.paint,c=ui.c,result=outcome.get(s);
    if(!e){
      if(!result)return;
      const dt=s.time-result.when;
      if(dt<0||dt>2.2)return;
      c.save();c.globalAlpha=min(1,(2.2-dt)*4);
      const prize=BayOmens.config.raid;
      const extra=(s.survey?'+':'额外 '+prize.gems+' 晶 · ')+prize.coins+' 贝壳'+(result.heal?' · 恢复 '+result.heal:'');
      ui.text(result.paid?'猎手击破   '+extra:s.tides?'赤潮退去 · 未击败猎手，未得悬赏':s.roam?'赤潮退去':'赤潮退去 · 猎手逃脱',800,170,25,gold,ink,5,550);
      c.restore();return
    }
    pointer(ui,s,e);
    const age=e.maxLife-e.life;
    if(age>2.45)return;
    const {poly,star}=BayDraw,hostile=e.hostile,col=colors[e.type];
    const hints={
      raid:s.roam?'猎手带着悬赏现身了。要去会会它吗？':'猎手正朝你赶来，击败它就能领赏。',
      rift:'脚下涌出红光，礁泉可不分敌我。',
      tide:s.survey?'小怪身上挂着贝壳，潮印里也藏着。':'小怪身上多了晶石，潮印也亮起来了。',
      shower:'星雨落向敌群，锚边的星光格外亮。'
    };
    const category={raid:s.roam?'远处出没':'首领突袭',rift:'险潮',tide:'福潮',shower:'福潮'};
    const u=min(1,age*5),fade=min(1,(2.45-age)*3.5);
    // Keep a clear lane around the character and active warning edges.
    const px=(s.player.x-v.stage.x)*v.stage.zoom,py=(s.player.y-v.stage.y)*v.stage.zoom;
    const low=abs(px)<336&&py<-175;
    c.save();c.translate(800,(low?556:182)-12*(1-u)*(1-u));
    c.globalAlpha=(.55+.45*u)*fade;
    c.lineJoin='round';
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      poly(c,[190,-20,277,-35,255,-4,285,18,190,31],hostile?'#881f2e':'#07606a',ink,5);
      poly(c,[199,-8,259,-25,249,-14,208,-4],gold);
      c.restore()
    }
    const plaque=[-222,-34,-192,-44,179,-44,226,-30,209,0,226,32,173,41,-184,41,-213,24];
    poly(c,plaque,hostile?'#611f33':'#074752',ink,9);
    poly(c,plaque,null,gold,3);
    for(const i of [-1,1]){
      const y=i*34;
      poly(c,[-153,y,15,y-1,164,y,15,y+1],col);
      star(c,178,y*.88,5,gold);
    }
    mark(c,e.type,-184,-1,86+6*sin(u*PI));
    ui.text(category[e.type]+'  ·  '+e.name,25,-16,26,col,ink,2,319);
    ui.text(hints[e.type],25,15,20,cream,ink,2,342);
    c.restore()
  }
  globalThis.BayOmenFx=Object.freeze({event,hud,floor,status});
})();
