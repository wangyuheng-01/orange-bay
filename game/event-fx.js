// Optional destinations are painted underneath monsters and danger lines.
// All animation uses the running scene clock. No gameplay or RNG writes here.
(() => {
  'use strict';
  const {sin,cos,PI,hypot,atan2}=Math,TAU=2*PI;
  const blue='#71ffff',gold='#ffd36d',ivory='#fff5cd',ink='#3a221a';
  const tint=o=>o.type==='tide'?blue:gold;
  const goal=o=>!o.claimed?o:o.route?.[o.index];
  function stroke(c,r,from,to,color,width){
    c.beginPath();c.arc(0,0,r,from,to);c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function shellCoin(c,v,x,y,r){
    BayInstruments.currency(c,x,y,r)
  }
  function shell(c,v,t,survey){
    const {path,glow,star}=BayDraw;
    // Hinged scallop with alternating nacre ribs and a suspended blue crystal.
    c.save();c.translate(0,-11+sin(t*3.7)*2);
    path(c,'M-22 1 Q-52 -16 -42 -38 Q-44 -52 -29 -55 Q-25 -69 -12 -66 Q0 -79 12 -66 Q26 -69 29 -55 Q44 -52 42 -38 Q52 -16 22 1 Z','#119da3',ink,5);
    for(let i=-2;i<=2;i++){
      c.save();c.rotate(i*.395);
      const h=67-4*Math.abs(i);
      path(c,'M0 0 Q-23 -'+h+' 0 -'+h+' Q23 -'+h+' 0 0',i%2?'#72e4cf':'#d2fff1','#11777b',1.8);
      c.restore()
    }
    glow(c,0,-27,44,'#81faff');
    if(survey)shellCoin(c,v,0,-33+3*sin(t*4),18);
    else c.drawImage(v.gem,-47,-84+3*sin(t*4),94,103);
    path(c,'M-45 -16 Q0 2 45 -16 Q42 8 23 10 Q15 18 0 13 Q-14 18 -23 10 Q-42 8 -45 -16','#1a838f',ink,4);
    path(c,'M-43 -16 Q0 -2 43 -16 Q11 12 -43 -16','#95ecea','#fff2bc',3);
    star(c,0,4,9,gold);star(c,0,4,5,ivory);c.restore()
  }
  function anchor(c,t){
    const {path,star,ellipse}=BayDraw;
    c.save();c.translate(0,-1);c.rotate(.11*sin(t*2));
    stroke(c,0.1,0,TAU,'#6b3e19',12);
    c.save();c.translate(0,-71);
    stroke(c,12,0,TAU,ink,12);stroke(c,12,0,TAU,'#cb7730',6);
    stroke(c,11,PI,1.91*PI,'#fff1a9',3);c.restore();
    path(c,'M-6 -59 L6 -59 L7 -48 L23 -48 Q30 -43 22 -37 L7 -37 L9 -12 Q23 -11 31 -26 L24 -28 L45 -41 L46 -18 L39 -21 Q27 3 0 8 Q-28 3 -39 -21 L-46 -18 L-45 -41 L-24 -28 L-31 -26 Q-23 -11 -9 -12 L-7 -37 L-22 -37 Q-30 -43 -23 -48 L-6 -48 Z','#d47e30',ink,4);
    path(c,'M-20 -46 L21 -46 M-42 -36 L-32 -29 M31 -29 L43 -36 M-4 -57 L-5 -10 Q-18 -4 -33 -22 M5 -9 Q20 -6 33 -24',null,'#fff0a3',3);
    ellipse(c,0,-34,16,16,ink);ellipse(c,0,-34,13,13,'#147079');
    star(c,0,-34,13,gold);star(c,0,-34,7,ivory);c.restore()
  }
  function dots(c,a,b,t){
    const distance=hypot(b.x-a.x,b.y-a.y);
    for(let k=78+t*46%26;k<distance-55;k+=26){
      const u=k/distance;
      BayDraw.ellipse(c,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,4.8,4.8,'#076f80aa');
      BayDraw.ellipse(c,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,2.7,2.7,ivory);
    }
  }
  function floor(v,sim){
    const o=sim.encounter?.offer;
    if(!o)return;
    const g=goal(o);if(!g)return;
    const c=v.c,t=v.t,{glow,ellipse,star,poly}=BayDraw;
    const tide=o.type==='tide',color=tint(o),cfg=BayEncounters.offers[o.type];
    const near=sim.nearby===o,active=o.claimed;
    c.save();
    if(active){
      for(let i=o.index;i<o.route.length-1;i++){
        const a=o.route[i],b=o.route[i+1];
        c.globalAlpha=i===o.index?.82:.45;
        dots(c,a,b,t);
        ellipse(c,b.x,b.y,22,22,'#086877');
        ellipse(c,b.x,b.y,18,18,'#78d9d4');
        star(c,b.x,b.y,12,ivory)
      }
      c.globalAlpha=1
    }
    c.translate(g.x,g.y);
    ellipse(c,0,0,55,14,'#3936123b');
    if(!tide){
      // Broken amber perimeter previews the *actual* blast, distinct from
      // hostile solid red. The smaller centre is the interactable anchor.
      c.globalAlpha=near?.86:.53;
      for(let i=0;i<16;i++){
        const a=i*PI/8;
        stroke(c,cfg.blast,a-.125,a+.125,'#9f561f',5);
        stroke(c,cfg.blast,a-.125,a+.125,gold,2.5)
      }
    }
    c.globalAlpha=.8;
    glow(c,0,-10,96,tide?'#0ffff6b5':'#fff48aca');
    const r=active?cfg.stepRadius:56;
    if(active){
      ellipse(c,0,0,r,r,'#20bdbb40');
      stroke(c,r,0,TAU,'#03748d',6);
      stroke(c,r,0,TAU,blue,3)
    }else c.scale(1,.43);
    for(let i=0;i<3;i++){
      const a=t*1.43+i*TAU/3;
      stroke(c,r+6,a,a+1.45,color,7);
      stroke(c,r+6,a,a+1.21,ivory,3);
      star(c,(r+6)*cos(a),(r+6)*sin(a),6,ivory)
    }
    if(!active)c.scale(1,1/.43);
    c.globalAlpha=near&&hypot(sim.player.x-o.x,sim.player.y-o.y)<78?.46:1;
    if(active){
      // The last crest pays three crystals.
      const n=cfg.rewards[o.index];
      for(let i=0;i<n;i++){
        const dx=(i-(n-1)/2)*29,dy=sin(t*3+i)*4;
        if(sim.survey)shellCoin(c,v,dx,-16+dy+(dx?8:0),15);
        else c.drawImage(v.gem,-48+dx,-63+dy+(dx?8:0),96,105)
      }
    }else if(tide)shell(c,v,t,sim.survey);else anchor(c,t);
    c.translate(0,(active?-58:-106)+sin(t*4)*4);
    poly(c,[-13,-7,0,-3,13,-7,0,6],color,ink,2.5);
    c.restore()
  }
  function map(c,sim,x,y,k){
    const o=sim.encounter.offer,g=goal(o);if(!g)return;
    c.save();c.translate(x+g.x*k,y+g.y*k);
    const {poly,star}=BayDraw;
    poly(c,[0,-10,9,0,0,10,-9,0],tint(o),ink,2);
    star(c,0,0,4,'#094352');c.restore()
  }
  function status(ui,sim,x,y,w){
    const o=sim.encounter.offer,g=goal(o),c=ui.c,col=tint(o);
    const complete=o.route?'潮印都亮了':'流星正朝锚边落下';
    const action=ui.app.touch?'靠近点按':'靠近按 '+BayControls.key.interact;
    const line=!g?complete:o.claimed?'下一道潮印亮起来了':
      action+(o.route?(sim.survey?'  ·  潮印里藏着贝壳':'  ·  潮印里藏着晶石'):'  ·  星光会落在锚边');
    if(g){
      c.save();c.translate(x-35,y);c.rotate(atan2(g.y-sim.player.y,g.x-sim.player.x));
      BayDraw.poly(c,[-10,-10,13,0,-10,10,-5,0],col,ink,2);c.restore()
    }else BayDraw.star(c,x-35,y,10,col);
    ui.text(o.name+'   '+line,x,y,18,col,ink,1.5,w,'left')
  }
  function event(v,e){
    const collected=e.phase==='collect',col=e.kind==='tide'?blue:gold;
    v.effect('ring',e,.4,{col,r:collected?90:139});
    v.burst(e,9,[col,ivory,'#fff'],215);
    SFX.play(collected?'gem':e.kind==='shower'?'armTurret':'bell',.87,(e.x-v.stage.x)/880)
  }
  globalThis.BayEventFx={floor,map,status,event};
})();
