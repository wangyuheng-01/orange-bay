// V12. Hand-painted silhouettes double as navigation marks. The little chart
// always shows the real seeded pools. Draw calls never consume simulation RNG.
(() => {
  'use strict';
  const {min,max,abs,hypot,sin,cos,PI}=Math,tau=PI*2;
  const ink='#44283a',gold='#ffcf68',cream='#fff6cd',ice='#8efafc',coral='#ff9272';
  const zones=[
    null,
    ['暖贝滩','低危','#174e48','#bfffb9'],
    ['鸣砂湾','中危','#0a4260',ice],
    ['绯潮礁','高危','#682c3a',coral]
  ];
  const cache=new Map();
  const dist=(p,q)=>hypot(p.x-q.x,p.y-q.y);
  const bolt=[1,-16,-10,3,-1,3,-5,16,11,-3,2,-3,8,-16];
  const heart='M0 13 C-5 9 -16 1 -14 -7 Q-10 -16 0 -8 Q10 -16 14 -7 C16 1 5 9 0 13Z';
  function gradient(c,y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((t,i)=>g.addColorStop(i/(colors.length-1),t));return g
  }
  function radial(c,x,y,r,...colors){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((t,i)=>g.addColorStop(i/(colors.length-1),t));return g
  }
  function circle(c,x,y,r,w,col,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function text(c,s,x,y,n,color=cream,width=200){
    c.save();c.font='900 '+n+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.lineWidth=max(3,n*.21);c.strokeStyle='#311d24';c.strokeText(s,x,y,width);
    c.fillStyle=color;c.fillText(s,x,y,width);c.restore()
  }
  // One hi-res stamp per pose. Keep only the glints, pole charms and tells live.
  function stamp(c,key,paint){
    if(!cache.has(key)){
      const image=BayDraw.canvas(396,390),b=image.getContext('2d');
      b.scale(1.5,1.5);b.translate(132,204);b.lineCap='round';b.lineJoin='round';
      paint(b);cache.set(key,image)
    }
    c.drawImage(cache.get(key),-132,-204,264,260)
  }
  function emblem(c,kind,x,y,k=1){
    const {ellipse,poly,path}=BayDraw;
    c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';
    if(kind===1){
      path(c,'M-6 11 Q-16 0 -14 -6 Q-12 -11 -8 -10 Q-5 -16 0 -13 Q5 -16 8 -10 Q12 -11 14 -6 Q16 0 6 11Z',
        '#ffb26e',ink,3);
      for(let j=-1;j<2;j++)path(c,'M0 8 L'+(j*8)+' -9',null,cream,2.4);
      ellipse(c,0,4,7,7,ink);ellipse(c,0,4,5,5,'#fffbdd')
    }else if(kind===2)poly(c,bolt,'#81ffff','#09263a',3.2);
    else{
      path(c,heart,'#ff5164',ink,3);
      poly(c,[-10,-5,-3,-8,4,-2,0,0,-10,-1],'#ffb480');
      poly(c,[1,9,1,0,11,-4],'#a51b41');
      ellipse(c,-8,-5,2.7,2.2,cream)
    }
    c.restore()
  }
  function scatter(c,sand){
    const {ellipse,path}=BayDraw;
    ellipse(c,4,9,85,28,'#20332630');ellipse(c,3,6,67,21,'#260d2340');
    for(let j=0;j<10;j++){
      const a=j*tau/10+.4,x=cos(a)*(66+j%3*8),y=sin(a)*23,w=j%2?6:10;
      ellipse(c,x,y+2,w+1,w*.67,'#321c2680');
      ellipse(c,x,y,w,w*.67,sand?'#4f6f7c':'#cf9851');
      ellipse(c,x-2,y-2,w*.74,w*.42,sand?'#a2caca':'#ffde8b');
      ellipse(c,x-4,y-3,2.3,1.2,cream);
    }
    for(let h of [-1,1]){
      c.save();c.scale(h,1);c.translate(43,-3);
      for(let j=0;j<3;j++){
        c.rotate(.37);
        const tone=gradient(c,-58,53,sand?'#6ac5cf':'#c9f174',sand?'#2b6578':'#4b934a','#1d585a');
        path(c,'M1 1 Q-18 -18 -1 -55 Q16 -20 1 1Z',tone,'#294637',2.7);
        path(c,'M0 -10 Q-1 -34 -1 -48',null,sand?'#8bf3e5':'#dfffb6',1.5)
      }
      c.restore()
    }
  }
  function shell(c,done){
    const {path,ellipse}=BayDraw;
    scatter(c,false);
    const rib=gradient(c,-100,87,'#fff6ba','#ffbc76','#ee785b','#9f4350');
    const face='M-63 -24 C-55 -42 56 -42 63 -24 Q63 -7 31 8 Q10 18 0 14 Q-28 20 -60 -13Z';
    if(!done){
      path(c,'M-33 -13 L-70 -66 Q-70 -79 -52 -80 Q-47 -95 -31 -96 Q-18 -112 0 -103 Q18 -112 31 -96 Q47 -95 52 -80 Q70 -79 70 -66 L33 -13Z',rib,ink,5);
      for(let j=-3;j<=3;j++){
        c.save();c.translate(0,-16);c.rotate(j*.281);c.scale(1,1-abs(j)*.05);
        path(c,'M0 -8 Q-13 -56 -11 -78 Q-1 -106 12 -79 Q15 -65 0 -8Z',
          gradient(c,-90,70,'#ffffdc','#ffcd84','#ff846c','#cc5f4d'),'#b46042',1.9);
        path(c,'M-6 -79 Q-3 -87 3 -83 M-6 -74 L-3 -43',null,'#fffde0',2.8);c.restore()
      }
    }
    path(c,face,gradient(c,-30,48,'#f8cc6e','#ffaf55','#b55437'),ink,4);
    for(let j=-2;j<=2;j++)path(c,'M'+(j*23)+' -20 l'+(-j*5)+' 21',null,'#984637',2.2);
    ellipse(c,0,-22,63,18,ink);
    ellipse(c,0,-24,61,17,'#ffe6a0');
    ellipse(c,0,-23,55,14,done?'#ae7250':'#8d3b54');
    if(!done){
      ellipse(c,0,-23,41,11,'#ed785c');
      ellipse(c,0,-23,32,8,'#fff4aa')
    }else{
      path(c,'M-60 -23 Q-56 -45 0 -53 Q57 -48 60 -23 Q29 -4 -11 -10 Q-51 -14 -60 -23Z',rib,ink,3);
      for(let j=-3;j<=3;j++)path(c,'M'+(6*j)+' -46 L'+(15*j)+' -19',null,'#ffbd7c',2)
    }
    path(c,'M-52 -13 Q-24 -4 22 -8 Q38 -8 53 -16',null,cream,3);
    for(let j=-2;j<=2;j++)ellipse(c,j*15,6-j*j*1.4,3.1,2.3,'#ffe398')
  }
  function spike(c,x,y,a,size,red){
    const {poly,path,ellipse}=BayDraw;
    c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);
    const shape=[0,-90,20,-60,15,-7,-2,5,-19,-15,-17,-60];
    poly(c,shape,red?'#9c2844':'#1674ad',ink,4);
    poly(c,[-17,-59,0,-89,19,-59,1,-43],red?'#ff925c':gradient(c,-88,45,'#fff8d9','#70ffff','#169abc'));
    poly(c,[-17,-59,1,-43,-2,2,-18,-14],red?'#e75447':gradient(c,-57,59,'#ddffd4','#35e2ea','#156ea1'));
    poly(c,[0,-89,2,-45,-15,-58],red?'#ffcb90':'#cdfffd');
    poly(c,[1,-43,18,-58,15,-7,-1,-1],red?'#b82354':gradient(c,-58,57,'#69f3f5','#2779c9','#393890'));
    poly(c,[-17,-32,14,-55,16,-44,-16,-22],'#e0ffff3c');
    poly(c,[3,-14,9,-41,5,-19,5,-9],'#ffffff9c');
    ellipse(c,-10,-23,2,2,'#e7ffdc9a');ellipse(c,6,-32,1,1,'#fdf8a9');
    path(c,'M-16 -58 L1 -44 L18 -58 M1 -44 L-1 -8',null,cream,1.7);
    path(c,'M-10 -57 L-4 -71',null,'white',2.7);c.restore()
  }
  function sand(c,done){
    const {ellipse,poly}=BayDraw;
    scatter(c,true);
    ellipse(c,0,-9,53,21,ink);
    ellipse(c,0,-12,51,20,'#536380');
    if(!done){
      spike(c,-32,-10,-.65,.68);
      spike(c,30,-15,.54,.84);
      spike(c,-6,-16,-.015,1.09);
      spike(c,10,-5,.45,.59)
    }
    for(let j=-3;j<=3;j++){
      const r=15+j%2*3;
      c.save();c.translate(j*17,5-abs(j)*4);c.scale(r/14,r/14);
      poly(c,[-14,-5,-5,-16,9,-13,15,-5,11,7,-4,9,-16,3],'#344863',ink,2.3);
      poly(c,[-13,-5,-5,-16,9,-13,14,-5,-5,-1],done?'#7c8296':'#6eaccd');
      poly(c,[-14,-5,-5,-1,-4,8,-15,3],'#6787a2');
      poly(c,[-10,-6,-4,-13,5,-10,-1,-10],done?'#c8c8c1':ice);c.restore()
    }
  }
  const fork=[[3,0],[2,2]];
  // Direction is measured in eighths of a turn clockwise from east.
  const posts=[
    {x:4291,y:2566,to:fork},{x:2010,y:1540,to:fork},
    {x:5600,y:2410,to:[[3,0],[1,4]]},{x:2170,y:3150,to:fork},
    {x:3850,y:3910,to:[[1,6],[3,0]]},{x:5550,y:3900,to:[[1,6],[2,4]]},
    {x:6450,y:2580,to:[[1,4],[2,3]]},{x:8180,y:2970,to:[[1,5],[2,3]]}
  ];
  function post(c,night,to=fork){
    const {poly,path,ellipse}=BayDraw;
    ellipse(c,9,9,63,14,'#2e193936');ellipse(c,0,6,38,9,'#28152655');
    path(c,'M-13 3 L-19 -155 Q-10 -163 8 -157 L14 3 Q3 10 -13 3Z',gradient(c,-160,171,'#f9d082','#9b603a','#6a412d'),ink,3.2);
    path(c,'M-8 -6 L-13 -154 M5 -9 L4 -54',null,'#f8b769',2.4);
    ellipse(c,-5,-155,15,6,ink);ellipse(c,-5,-157,13,4,gold);
    for(const y of [-137,-131,-126,-42,-37,-32])
      path(c,'M-18 '+y+' q15 5 33 -1',null,'#efc995',3.4);
    for(const [row,[id,dir]] of to.entries()){
      const left=dir>=3&&dir<=5;
      c.save();c.translate(0,row?-65:-110);c.rotate(row?.052:-.065);
      if(left)c.scale(-1,1);
      const pts=[-84,-21,65,-21,96,-1,68,20,-87,20,-79,12,-86,3,-84,-12,-74,-14];
      poly(c,pts,gradient(c,-21,42,'#ffd989','#db8c43','#91512c'),ink,5);
      poly(c,[-77,-17,65,-17,88,0,66,15,-78,15,-74,9,-80,4],night?
        gradient(c,-17,34,'#b8827e','#765565','#584057'):
        gradient(c,-17,34,'#da8a4c','#a65d35','#77361d'),'#ffcb7d',2);
      path(c,'M-72 -12 C-38 -17 8 -9 35 -13 Q49 -16 63 -12 M-64 10 Q-29 6 10 12 L59 11 M59 6 L75 5',null,'#ffda9447',1.6);
      path(c,'M-73 6 Q-39 2 -10 6 Q36 10 56 4 M-66 -2 Q-42 2 -28 -3 M15 -6 L72 -7',null,'#54231b47',1.9);
      for(const [x,y] of [[-71,-8],[34,10]]){
        ellipse(c,x,y,3,3,'#643424');ellipse(c,x,y-1,2.5,2.5,'#ce995e');
        ellipse(c,x-.6,y-1.7,1.4,1,cream)
      }
      if(left)c.scale(-1,1);
      emblem(c,id,left?57:-57,0,.87);text(c,zones[id][0],left?3:-3,0,22);
      c.translate(left?-56:56,0);c.rotate(dir*PI/4);
      poly(c,[-12,-4,0,-4,0,-11,14,0,0,11,0,4,-12,4],zones[id][3],ink,2);
      c.restore()
    }
    for(let j=0;j<3;j++){
      ellipse(c,(j-1)*21,3,14,8,'#593d33');ellipse(c,(j-1)*21,1,13,6,'#af8058');
      ellipse(c,(j-1)*21-3,-2,8,3,'#ebc98b')
    }
  }
  function fade(c,g,n,w,h){
    const overlap=e=>abs(n.x-e.x)<w+e.r&&e.y<n.y+e.r+12&&e.y>n.y-h-e.r;
    if(overlap(g.player)||g.enemies.some(e=>e!==n.resident&&overlap(e)))c.globalAlpha*=.38;
  }
  function resource(v,g,n){
    const c=v.c,{star,ellipse,glow}=BayDraw,shellNode=n.type==='shell';
    c.save();c.translate(n.x,n.y);fade(c,g,n,82,132);
    stamp(c,n.type+n.done,b=>(shellNode?shell:sand)(b,n.done));
    if(!n.done&&g.regions.trial?.node!==n){
      const t=v.t+n.id,dy=sin(t*2.2)*4,y=(shellNode?-50:-133)+dy;
      if(shellNode){
        glow(c,0,y,63,'#fff284c5');
        ellipse(c,0,y,28,28,'#973d36');
        ellipse(c,0,y-1,26,26,radial(c,-10,y-11,41,'#fffcee','#fff0ab','#ffb069','#fb6478','#952449'));
        ellipse(c,-9,y-11,8,5,'#ffffffed');
        circle(c,0,y,21,2.5,'#ffdc87',.42,2.24)
      }else{
        glow(c,0,y,51,'#48f5fbca');emblem(c,2,0,y,1.05)
      }
      for(let j=0;j<5;j++){
        const a=j*tau/5+t*.61;
        star(c,cos(a)*(shellNode?40:57),y+sin(a)*26,4+2*sin(3*t+j),cream)
      }
      const gap=dist(n,g.player),at=(n.y+y-64-v.stage.y)*v.stage.zoom;
      if(c.globalAlpha>.7&&gap<410&&at>-340&&at<287){
        const label=g.survey&&shellNode&&gap<=n.r&&g.player.hp>=g.player.maxHp?'生命已满':!shellNode&&gap<=n.r&&g.nearby!==n?'暂不可采':n.name;
        text(c,label,0,y-(shellNode?79:44),22,shellNode?cream:ice)
      }
    }
    c.restore()
  }
  function circleCue(c,p,r,k,back,top){
    const {ellipse,poly}=BayDraw,tone=back?'#68ffd9':'#ff5636';
    c.save();c.translate(p.x,p.y);
    if(!top){
      ellipse(c,0,0,r,r,radial(c,0,0,r,'#1d121912',back?'#10be8f3c':'#f84a183d',back?'#14fad681':'#ff411b98'));
      circle(c,0,0,r*.94*k,3,tone)
    }else{
      circle(c,0,0,r,9,'#441c2d');circle(c,0,0,r,5,tone);circle(c,0,0,r,1.4,cream);
      circle(c,0,0,r-12,7,gold,-PI/2,-PI/2+tau*k);
      for(let j=0;j<8;j++){
        c.rotate(PI/4);poly(c,back?[r-42,0,r-21,-10,r-21,10]:[r-22,0,r-41,-9,r-41,9],cream,ink,2)
      }
    }
    c.restore()
  }
  function warnings(v,g,top){
    const s=g.regions,t=s.trial,c=v.c,conf=BayRegions.cfg;
    if(s.tell)circleCue(c,s.tell,s.tell.r,1-s.tell.life/s.tell.maxLife,false,top);
    if(!t)return;
    const back=t.phase==='back',r=back?conf.backR:conf.outR;
    circleCue(c,t.node,r,back?t.life/conf.backTime:1-t.life/conf.outTime,back,top);
    if(top)text(c,back?'潮退了，砂子露出来了':'脚下要喷潮了！',t.node.x,t.node.y-r-28,23,back?ice:cream)
  }
  function floor(v,g){
    const {ellipse,star,glow}=BayDraw,c=v.c,s=g.regions;
    if(!g.trial)for(const sign of g.vast?posts:[{x:1891,y:1216,to:fork}]){
      if(!v.visible(sign)||g.islet&&BayMaple.flowing(sign,112))continue;
      c.save();c.translate(sign.x,sign.y);fade(c,g,sign,94,150);
      stamp(c,'sign'+g.stage+'-'+sign.to.join('-'),b=>post(b,g.stage===2,sign.to));c.restore()
    }
    for(const n of s.nodes)if(v.visible(n))resource(v,g,n);
    for(const camp of g.camps)if(camp.tier===2&&!camp.done&&!camp.active){
      const n=g.awareness?BayHuntFx.locate(g,camp):camp;
      if(!v.visible(n))continue;
      c.save();c.translate(n.x,n.y+45);fade(c,g,n,129,142);
      // Do not attach static reef rocks to a roaming guardian.
      if(!g.awareness)for(const side of [-1,1]){
        ellipse(c,103*side,1,26,9,'#47182a47');
        spike(c,102*side,-1,.32*side,.57,true);
        spike(c,105*side,4,.77*side,.39,true);
        star(c,116*side,-45,4+2*cos(v.t*3+side),cream)
      }
      const y=-135+sin(v.t*2)*4;
      glow(c,104,y,40,'#ff6d5bc9');emblem(c,3,104,y,1.23);star(c,95,y-9,6,cream);
      c.restore()
    }
    if(s.bolt){
      const b=s.bolt,k=(b.at-g.time)/BayRegions.cfg.delay,r=BayRegions.cfg.blastR;
      circle(c,b.x,b.y,r,4,'#08448591');circle(c,b.x,b.y,r,2,ice);
      circle(c,b.x,b.y,r*k,3,'#faffbbb8');emblem(c,2,b.x,b.y-73,.9)
    }
    warnings(v,g,false)
  }
  function rim(v,g){
    const c=v.c,s=g.regions,p=g.player;
    if(s.shieldUntil>g.time){
      const r=BayRegions.cfg.shieldR;
      c.save();c.translate(p.x,p.y);c.rotate(g.time*2.1);
      c.globalAlpha*=min(1,(s.shieldUntil-g.time)*4);
      for(let i=0;i<6;i++){
        c.rotate(PI/3);
        circle(c,0,0,r,8,'#6d1b4383',0,.87);circle(c,0,0,r,5,'#ff8885e1',0,.87);
        circle(c,0,0,r,2,cream,.06,.64);
        BayDraw.star(c,r,0,7,cream)
      }
      c.restore()
    }
    if(s.flare?.until>g.time)BayDraw.star(c,s.flare.x,s.flare.y,95*(s.flare.until-g.time),cream);
    warnings(v,g,true)
  }
  function map(c,g,x,y,k,chart=false){
    const {south,east,spit}=BayRegions.bounds(g),{ellipse}=BayDraw;
    const compact=g.vast&&!chart;
    c.save();c.translate(x,y);
    c.fillStyle=g.vast?'#2bc69650':'#00e6d52a';c.fillRect(0,0,east*k,south*k);
    c.fillStyle='#004ac98c';c.fillRect(0,south*k,spit*k,(g.height-south)*k);
    c.fillStyle=g.vast?'#ba33479a':'#b21b4280';
    c.fillRect(east*k,0,(g.width-east)*k,g.height*k);
    c.fillRect(spit*k,south*k,(east-spit)*k,(g.height-south)*k);
    c.beginPath();c.moveTo(0,south*k);c.lineTo(east*k,south*k);c.lineTo(east*k,0);
    c.moveTo(spit*k,south*k);c.lineTo(spit*k,g.height*k);
    if(g.vast){c.lineWidth=compact?1.8:4;c.strokeStyle='#152a37aa';c.stroke()}
    c.setLineDash(compact?[3,2]:[5,4]);c.lineWidth=compact?1:1.55;c.strokeStyle='#ffe9a4';
    c.stroke();c.setLineDash([]);
    // The full-size chart owns its interactive emblems and collision layout.
    if(g.vast&&chart){c.restore();return}
    for(const o of g.regions.nodes){
      if(o.done)continue;
      const id=o.type==='shell'?1:2,X=o.x*k,Y=o.y*k;
      c.save();c.translate(X,Y);if(compact)c.scale(.6,.6);
      ellipse(c,0,0,8.6,8.6,ink);ellipse(c,0,0,7.3,7.3,zones[id][3]);
      ellipse(c,0,0,6.2,6.2,'#1b3037');emblem(c,id,0,0,.385);c.restore();
    }
    for(const o of g.camps)if(o.tier===2&&!o.done){
      const at=g.awareness?BayHuntFx.locate(g,o):o;
      circle(c,at.x*k,at.y*k,(compact?6.2:10)+sin(g.time*3),compact?1:1.4,'#ffad86')
    }
    c.restore()
  }
  function hud(ui,g){
    const c=ui.c,p=g.player,s=g.regions,touch=ui.app.touch;
    const stage=ui.app.paint.stage,xx=p.x-stage.x,yy=p.y-stage.y;
    const id=BayRegions.zone(p,g),[name,rank,col,paper]=zones[id];
    const count=[0,s.heals,s.bolts,s.veils],ready=s.comboUntil>g.time;
    const fight=g.boss||g.captains?.active||g.hunt.active;
    const avoid=xx<-490&&yy>155;
    c.save();
    if(avoid)c.globalAlpha*=.25;
    if(!fight){
      ui.flag(131,710,224,42,col);
      emblem(c,id,52,709,.88);
      ui.text(name+'  ·  '+rank,147,709,20,paper,ink,2,148)
    }
    if(!g.survey&&(count[1]||count[2]||count[3])){
      const y=fight?708:664;
      for(let i=1;i<=3;i++)if(count[i]){
        const x=54+(i-1)*74;
        c.save();c.translate(x,y);
        BayDraw.poly(c,[-28,0,-17,-16,23,-16,32,0,23,16,-17,16],zones[i][2],ink,4);
        BayDraw.poly(c,[-28,0,-17,-16,23,-16,32,0,23,16,-17,16],null,zones[i][3],1.7);
        emblem(c,i,-8,0,.8);ui.text(count[i],13,0,19,cream,ink,2,20);
        c.restore()
      }
    }
    if(!g.survey&&(s.shieldUntil>g.time||ready)){
      const live=s.shieldUntil>g.time;
      const msg=live?'消弹潮幕':touch?'接武器技':'接 K 消弹';
      ui.text(msg,134,fight?663:622,22,cream,ink,4,202)
    }
    c.restore()
  }
  globalThis.BayRegionFX=Object.freeze({floor,rim,map,hud,emblem});
})();
