// Brass bell, lamp skiffs and echo notation. Simulation state is read only.
(() => {
  'use strict';
  const {cos,sin,PI,hypot,max,min}=Math,tau=2*PI;
  const {path:P,ellipse:E,poly:Q,star,unit}=BayDraw;
  const {cfg}=BayLetter;
  const ink='#32203a',teal='#103647',cream='#fff6cc',gold='#ffcd64',sky='#91fff1',fire='#ff694c';
  function rim(c,x,y,r,h,col,w,start=0,end=tau){
    c.beginPath();c.ellipse(x,y,r,h,0,start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function shine(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    E(c,x,y,r,r,g)
  }
  function brass(c,x,w){
    const g=c.createLinearGradient(x,0,x+w,0);
    ['#b35d33','#fff1aa',gold,'#db7132','#7a382a','#f5b853'].forEach((q,i)=>g.addColorStop(i/5,q));
    return g
  }
  function bell(c){
    rim(c,0,-22,4,5,ink,6);rim(c,0,-22,4,5,gold,3);
    E(c,0,3,5,7,ink);E(c,0,2,3.4,6,'#da6b35');
    P(c,'M-15 0Q-10 -5 -10 -11C-10 -25 10 -25 10 -11Q10 -5 15 0L15 3Q0 6 -15 3Z',brass(c,-14,29),ink,2);
    P(c,'M-11 -4 Q0 -1 11 -4 M-15 0Q0 3 15 0',null,'#78402d',1.4);
    P(c,'M-6 -9Q-6 -16 -1 -17',null,cream,1.9);
    Q(c,[-3,-11,0,-16,4,-11,0,-6],teal,ink,1);
    Q(c,[-2,-11,0,-14,1,-11,0,-8],sky)
  }
  function badge(c,done=false){
    E(c,0,0,28,28,ink);E(c,0,0,24,24,done?'#0c7b74':'#872b27');rim(c,0,0,23,23,done?sky:gold,2.8);
    c.save();c.translate(0,9);c.rotate(.18);bell(c);c.restore();star(c,17,-17,6)
  }
  function skiff(c,t,lit,night){
    const cold=night?'#7082ac':'#b57340',warm=night?'#4d3376':'#833628';
    E(c,0,8,48,15,'#142a435f');
    P(c,'M-42 -3Q-32 22 0 19Q36 18 42 -5Q23 -19 -42 -3',cold,ink,3);
    P(c,'M-42 -3Q-31 10 2 7Q25 7 42 -5L29 8Q5 19 -27 9Z',warm,ink,2);
    P(c,'M-39 -4C-22 -22 28 -19 41 -5Q28 6 1 6Q-25 6 -39 -4',brass(c,-38,78),ink,2);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      P(c,'M16 8L9 22L27 29L23 18L31 7','#df4731',ink,1.8);
      P(c,'M22 6Q22 -3 27 -10 Q35 -13 38 -9 M27 5Q28 -3 35 -9',null,gold,3);c.restore()
    }
    E(c,0,-5,22,8,teal);c.save();c.translate(0,-7);c.rotate(.05*sin(t*3));
    const light=lit?gold:night?'#8194dc':'#b3e7dc';
    if(lit)shine(c,0,-24,86,'#ffc45585');
    P(c,'M-13 1L-18 -20L-14 -40Q-1 -51 13 -40L17 -20L13 1Q0 7 -13 1',lit?'#dc5024':teal,ink,2.6);
    P(c,'M-11 -4L-14 -20L-10 -36Q0 -40 11 -36L14 -20L10 -4Z',light);
    P(c,'M-1 -3V-36 M-13 -21H14',null,'#7533257d',1.8);
    if(lit){E(c,0,-19,7,10,cream);star(c,0,-22,9)}
    P(c,'M-22 -36L-8 -47L-3 -55L4 -55L9 -47L22 -36Q0 -31 -22 -36',brass(c,-20,42),ink,2);
    rim(c,0,-55,4,4,ink,5);rim(c,0,-55,4,4,gold,2.5);
    c.restore()
  }
  function tower(c,o,t,age){
    E(c,6,11,95,28,'#11294166');
    P(c,'M-74 -1Q-73 28 9 23Q79 17 67 -7L51 -19Q20 -36 -45 -27Z','#8b452b',ink,3);
    P(c,'M-76 -4Q-45 20 22 11Q55 10 70 -8L54 -21Q19 -35 -46 -27Z','#db9657',ink,2);
    for(let j=-3;j<=3;j++)P(c,'M'+(j*17)+' -22l-12 28',null,'#794134',1.7);
    for(let d of [-1,1]){
      c.save();c.scale(d,1);
      P(c,'M38 -5L41 -112L57 -109L53 -4Q46 3 38 -5','#a55c38',ink,3);
      P(c,'M44 -6L47 -107 M53 -30L54 -70',null,'#ffe09988',2);
      for(let k=0;k<4;k++)P(c,'M36 '+(-k*5-9)+'l20 -3',null,k%2?gold:cream,3);
      P(c,'M45 -89L-2 -60',null,ink,7);
      P(c,'M45 -89L-2 -60',null,'#c97c33',3);c.restore()
    }
    P(c,'M-72 -92L-66 -109L-3 -118L66 -111L72 -97L34 -95L-68 -90Z','#a95431',ink,3);
    P(c,'M-64 -106L-3 -114L61 -108 M18 -99L58 -103',null,'#edb868',2.7);
    P(c,'M-23 -111Q20 -125 40 -115L81 -136L70 -118L91 -107L45 -109Q23 -118 -23 -103Z','#cc3b26',ink,2.4);
    P(c,'M15 -115Q43 -113 72 -124',null,'#ff9848',2.1);
    E(c,0,-112,13,13,ink);E(c,0,-112,11,11,'#ff8b35');
    E(c,-4,-117,5,3,cream);
    P(c,'M0 -124Q0 -137 19 -135Q15 -122 0 -124','#5aa657',ink,2);
    if(o.phase==='active')shine(c,0,-55,120,'#ffbe566e');
    c.save();c.translate(0,-90);c.rotate(o.phase==='active'?.23*sin(age*11):.08*sin(t*2));
    c.translate(0,55);c.scale(2.1,2.1);bell(c);c.restore();
    c.save();c.translate(-32,4);c.rotate(-.27);
    Q(c,[-23,-15,22,-15,22,14,-23,14],cream,ink,2.2);
    P(c,'M-23 -15L0 2L22 -15 M-22 14L-6 -2 M22 14L6 -2',null,'#aa6c48',1.5);
    E(c,0,0,6,6,'#ab3427');star(c,0,0,3,gold);c.restore()
  }
  function signal(c,o,i,t,age){
    const q=o.lamps[i],active=o.phase==='active';
    const count=BayLetter.beats(o,i),heard=active?min(o.beat,count):0;
    const marked=BayLetter.fake(o,i);
    const col=marked?fire:o.night?'#acdfff':gold;
    const phase=age-.22-(heard-1)*cfg.step;
    c.save();c.translate(q.x,q.y);
    if(active){
      E(c,0,0,cfg.pad,cfg.pad,'#11375155');rim(c,0,0,cfg.pad,cfg.pad,ink,6);
      rim(c,0,0,cfg.pad,cfg.pad,col,3);
      if(t&&heard&&phase>=0&&phase<.75){
        c.save();c.globalAlpha=1-phase/.75;const r=23+phase*113;
        rim(c,0,-5,r,r,col,5);c.restore()
      }
    }
    const lit=active&&heard>0;
    E(c,7,13,55,18,'#16284045');
    if(lit)shine(c,0,5,75,o.night?'#ffc04282':'#ffe45885');
    for(let j=0;j<3;j++){
      const base=t*.55+j*2,u=(t?base:0)%1;
      rim(c,1,10,48+u*17+j*3,12+u*8+j*3,lit?'#fff1bda9':'#fff4bc72',2.4-j*.44,j*2.12+.65,j*2.12+1.61)
    }
    skiff(c,t+i,lit,o.night);
    c.restore()
  }
  // Notation is deliberately above the actors: a distracted crab can
  // physically reach a skiff without hiding its response count.
  function notation(c,o,i){
    const q=o.lamps[i],active=o.phase==='active',marked=BayLetter.fake(o,i);
    if(!active&&!marked)return;
    c.save();c.translate(q.x,q.y);
    if(active){
      const heard=min(o.beat,BayLetter.beats(o,i)),col=marked?fire:o.night?'#acdfff':gold;
      c.translate(0,40);
      P(c,'M-48 0L-37 -16H37L48 0L37 16H-37Z',teal,ink,5);
      P(c,'M-46 0L-35 -15H35L46 0L35 15H-35Z',teal,col,2);
      for(let j=0;j<3;j++){
        const x=22*(j-1);E(c,x,0,6,6,j<heard?col:'#0d1b2c');rim(c,x,0,6,6,cream,1.3)
      }
    }
    if(marked&&!o.done){
      const y=active?-121:-82;c.translate(0,y);
      E(c,0,0,17,17,ink);rim(c,0,0,15,15,fire,2.2);
      P(c,'M-7 -7L7 7M-7 7L7 -7',null,fire,4)
    }
    c.restore()
  }
  function floor(v,g){
    const o=g.letter,c=v.c,t=v.lowMotion?0:v.t,age=g.time-o.at;
    if(hypot(v.stage.x-o.x,v.stage.y-o.y)<1800){
      const active=o.phase==='active',alpha=unit((hypot(o.x-g.player.x,o.y-g.player.y)-28)/106);
      c.save();c.translate(o.x,o.y);
      if(!o.done){
        const r=cfg.reach;
        rim(c,0,0,r,r,'#123649ac',4);rim(c,0,0,r-1,r-1,active?sky:gold,2);
        c.setLineDash([6,8]);c.lineDashOffset=-13*t;rim(c,0,0,r+6,r+6,'#fff2ab',1.7);c.setLineDash([]);
        for(let i=0;i<3;i++){
          const q=o.lamps[i];c.save();c.rotate(Math.atan2(q.y-o.y,q.x-o.x));
          P(c,'M46 0Q137 8 213 0',null,ink,5);P(c,'M46 0Q137 8 213 0',null,'#e8bf7d',2.4);
          for(let j=0;j<=14;j++)rim(c,57+j*10.2,4-((j-7)/4.2)**2,5,2.8,j%2?'#a66d49':'#ffdf86',2);
          if(active){
            const u=t?((age+.34)%cfg.step)/cfg.step:.55;
            shine(c,60+137*u,4,13,'#ffe896e6');star(c,60+137*u,4,6,cream)
          }
          c.restore()
        }
      }
      c.globalAlpha=o.done?.57:.45+.55*alpha;tower(c,o,t,v.lowMotion?0:age);c.restore();
      if(!o.done)for(let i=0;i<3;i++)signal(c,o,i,t,age)
    }
    const n=o.order;
    if(n){
      const r=cfg.markRadius,u=unit((g.time-n.at)/cfg.warning);
      E(c,n.x,n.y,r,r,'#9e15347c');E(c,n.x,n.y,r*u,r*u,'#fd372a5f');
      rim(c,n.x,n.y,r*u,r*u,gold,4);
      c.save();c.setLineDash([8,9]);c.beginPath();c.moveTo(n.owner.x,n.owner.y);
      c.lineTo(n.x,n.y);c.strokeStyle='#ffe4a8bd';c.lineWidth=3;c.stroke();c.restore()
    }
    if(o.wake&&g.time-o.wake.at<.43){
      const w=o.wake,u=unit((g.time-w.at)/.43);
      c.save();c.globalAlpha=1-u;
      rim(c,w.x,w.y,cfg.markRadius*u,cfg.markRadius*u,fire,24);rim(c,w.x,w.y,cfg.markRadius*u,cfg.markRadius*u,cream,6);c.restore()
    }
  }
  function top(v,g){
    const c=v.c,o=g.letter,n=o.order;
    if(n){
      const r=cfg.markRadius,e=n.owner;
      rim(c,n.x,n.y,r,r,ink,6);rim(c,n.x,n.y,r,r,fire,3);
      c.save();c.translate(e.x,e.y-e.r*2.25-26);
      c.scale(.68,.68);skiff(c,v.lowMotion?0:v.t,true,false);c.restore()
    }
    if(!o.done&&hypot(v.stage.x-o.x,v.stage.y-o.y)<1800)
      for(let i=0;i<3;i++)notation(c,o,i);
    if(o.phase==='active'){
      for(const e of g.enemies)if(e.postVisit===o.visits&&e.aggro&&e.hp>0){
        const q=o.lamps[e.falseTarget];
        c.save();c.setLineDash([5,6]);c.beginPath();c.moveTo(e.x,e.y);c.lineTo(q.x,q.y);
        c.strokeStyle='#ffcc70cc';c.lineWidth=2;c.stroke();c.restore()
      }
    }
  }
  function objective(o,g){
    const tip=o.armed?o.night?'夜航怕暴露。走进你认准的灯圈。':'邮船从不漏答钟声。走进你认准的灯圈。':
      '钟响了。看看灯下的圆点。';
    return [o.name+'  ·  '+tip,1-(g.time-o.at)/(o.until-o.at),sky]
  }
  function hud(u,g){
    const o=g.letter;if(g.explore.active)return;
    const age=g.time-o.foundAt,n=o.order;
    const msg=n?'提灯的家伙在发号令！它指向哪儿，红圈就落在哪儿。':age<5?o.story:null;
    if(!msg)return;
    const y=g.nearby&&(u.app.touch||g.player.y-u.app.paint.stage.y>228)?570:661;
    BayInstruments.shell(u,800,y,615,45,teal,n?fire:gold);
    u.text(msg,800,y,22,cream,ink,1,580)
  }
  globalThis.BayLetterFX=Object.freeze({badge,floor,top,objective,hud});
})();
