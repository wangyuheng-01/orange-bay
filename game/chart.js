// The chart is a paused view of live sites. Pins belong to the UI only.
(() => {
  'use strict';
  const {poly}=BayDraw,{ink,sea,gold,paper,rust,stageNames}=BayStyle;
  const {hypot,cos,sin,atan2,PI}=Math;
  function ellipse(c,x,y,w,h,fill,edge,width){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  const items=[null,
    ['暖贝滩','低危','暖潮贝','#80f1b8'],
    ['鸣砂湾','中危','青雷砂','#74edff'],
    ['绯潮礁','高危','绯潮心','#ffa28e'],
    ['','','守卫','#8bffe6'],['','','奇遇','#ffe399']];
  const type=n=>n.trace||n.secret||n.boat?5:n.type==='shell'?1:n.type==='sand'?2:n.tier===1?4:3;
  // Hidden hulls are projected to search sectors before placement. Even
  // marker repulsion and the line between boats only see those centres.
  function boats(g){
    if(!g.tides||g.trial||g.tides.choice)return [];
    return g.tides.boats.filter(o=>!o.done).map(o=>o.seen?o:{
      ...area(g,o),boat:true,id:o.id,hard:o.hard,search:true,r:115
    })
  }
  const active=g=>g.regions.nodes.concat(g.camps.filter(c=>g.crossing||c.tier===2).map(c=>BayHuntFx.locate(g,c)),
    g.explore&&!g.trial?g.explore.sites.filter(o=>o.seen||o.kind!=='garden'):[],g.letter&&!g.trial?[g.letter]:[],
    g.traces&&!g.trial?g.traces.sites.filter(o=>o.seen):[],boats(g)).filter(o=>!o.done);
  const name=(g,n)=>n.trace||n.boat?n.name:n.secret?(n.seen||n.kind==='nest'||n.kind==='letter'?n.name:'未知奇遇'):g.crossing&&n.tier?n.name:g.survey&&n.tier===2?'地火守卫':items[type(n)][2];
  const distance=(g,o)=>hypot(g.player.x-o.x,g.player.y-o.y);
  const range=(g,o)=>distance(g,o)<500?'就在附近':BayTraces.bearing(g.player,o)+(distance(g,o)<2350?'不远处':'远处');
  function target(g,i){
    return active(g).filter(o=>type(o)===i).sort((a,b)=>distance(g,a)-distance(g,b))[0]
  }
  function track(a,i){
    const o=target(a.game,i);
    if(o){a.pin=o.id;SFX.play('choose',.6)}
  }
  // The chart keeps a separate presentation state for each voyage. A
  // negative pin names a search area, never an undiscovered world object.
  const cargo=new WeakSet();
  const traceWord=(g,o)=>BayIntel.bit(o)===1?(g.stage===1?'刻痕':'水位'):(g.stage===1?'倒影':'水声');
  function area(g,o){
    if(o.kind==='garden')return {x:o.clue.x,y:o.clue.y,span:435,name:'萤光',garden:true};
    // Disclose the same coarse chart sector anywhere in a ~96 × 90 m box.
    // No line, distance, hazard band or marker can give away the exact spot.
    const w=g.width/10,h=g.height/6;
    return {x:(Math.floor(o.x/w)+.5)*w,y:(Math.floor(o.y/h)+.5)*h,
      span:Math.ceil(hypot(w,h)/2),name:o.boat?o.name:traceWord(g,o)}
  }
  function direction(g,o){
    if(!g.tides)return '找'+(g.stage===1?'东':'西')+'岸';
    const q=area(g,o);
    // Inside the search ring the object could lie on either side, even
    // behind the player. Only give a compass bearing outside the ring.
    return (distance(g,q)<=q.span?'附近':BayTraces.bearing(g.player,q))+' · '
  }
  function resolve(g,id,list){
    if(!id)return;
    if(!g.intel||id>0)return list.find(n=>n.id===id);
    const seen=list.find(n=>n.id===-id);
    if(seen)return seen;
    const o=[...g.traces.sites,...g.explore.sites].find(n=>n.id===-id&&!n.done&&!n.seen);
    if(o&&(o.trace&&!o.npc||o.kind==='garden'))return {...area(g,o),id,search:true,r:115}
  }
  function sources(g,bit){
    const closest=list=>list.filter(o=>o&&!o.done&&BayIntel.bit(o)===bit)
      .sort((a,b)=>distance(g,a)-distance(g,b))[0];
    if(bit===4)return [closest(g.regions.nodes),closest(g.explore.sites)];
    return [closest(g.traces.sites),bit===1?closest([g.letter]):closest(g.explore.sites)]
  }
  const searching=o=>!o.seen&&(o.trace||o.kind==='garden');
  function act(a,id){
    const g=a.game;
    if(!g?.intel||g.trial)return false;
    if(id==='chart-goods')cargo.add(g);
    else if(id==='chart-intel')cargo.delete(g);
    else if(id.startsWith('boat-')||id.startsWith('skiff-')){
      const n=boats(g).find(o=>o.id===Number(id.split('-')[1]));
      if(!n)return false;
      a.pin=n.search?-n.id:n.id
    }
    else{
      const m=/^intel-([124])-([ab])$/.exec(id);
      if(!m)return false;
      const o=sources(g,+m[1])[m[2]==='a'?0:1];
      if(!o)return false;
      a.pin=searching(o)?-o.id:o.id;
    }
    SFX.play('choose',.6);return true
  }
  function tabs(u,goods){
    const c=u.c;
    for(let i=0;i<2;i++){
      const x=1151+203*i,selected=!!i===goods;
      const hot=u.zone(i?'chart-goods':'chart-intel',x-96,179,192,53);
      if(selected||hot)u.strokeWash(x,205,184,44,selected?'#0c4b50':'#8d4e2a');
      u.text(i?'沿岸物资':'决战情报',x,205,24,selected||hot?paper:ink,ink,0,147);
      if(selected)poly(c,[x-7,226,x+7,226,x,234],sea)
    }
  }
  function routes(u,g,pin,inspect){
    const c=u.c,weather=g.tides&&BayTides.forecast(g);
    for(const [i,row] of BayIntel.rows.entries()){
      const y=268+148*i,known=!!(g.intel.mask&row.bit),choices=sources(g,row.bit);
      const focus=inspect||pin;
      const lit=focus&&(focus.search?choices.some(o=>o&&-o.id===focus.id):BayIntel.bit(focus)===row.bit);
      const current=weather?.bit===row.bit;
      if(current){
        u.strokeWash(1179,y,229,48,'#843721');
        u.text(weather.name,1248,y,21,'#ffe791');
        BayDraw.star(c,1203,y,6,'#ffd772')
      }
      BayIntel.icon(c,row.bit,1085,y,current?21:25,known||!!lit||current);
      u.text(row.name,1124,y,29,current?paper:sea,ink,0,104,'left');
      if(known){
        c.save();c.translate(1386,y);c.rotate(-.07);
        poly(c,[-57,-17,56,-18,57,17,-56,17],null,rust,2);
        u.text('已掌握',0,0,21,rust);c.restore()
      }else u.text('待查证',1386,y,20,rust);
      u.text(known?row.action:row.rumor,1067,y+(current?38:44),current?21:23,ink,ink,0,389,'left');
      if(current)u.text(weather.tip,1067,y+65,20,rust,ink,0,389,'left');
      const yy=y+(current?99:90);
      u.text('或',1254,yy,19,'#805534');
      choices.forEach((o,j)=>{
        const x=1144+j*220;
        if(!o){
          const complete=row.bit===4?(j?'巢主已退':'采砂完毕'):j?(row.bit===1?'已辨灯':'庭院已亮'):'已调查';
          u.text(complete,x,yy,21,'#7a5d45');
          return
        }
        const over=u.zone('intel-'+row.bit+(j?'-b':'-a'),x-89,yy-26,178,52);
        const selected=pin&&Math.abs(pin.id)===o.id;
        const label=searching(o)?o.trace?direction(g,o)+traceWord(g,o):'循萤光找庭院':
          o.kind==='nest'?'挑战'+o.name:o.type==='sand'?'采青雷砂':o.name;
        const color=selected?'#a03b1f':'#15555a';
        if(over||selected)u.strokeWash(x,yy,166,41,selected?'#a03b1f':'#0c5153');
        const fg=over||selected?paper:color;
        u.text(label,x+10,yy,21,fg,ink,0,131);
        c.save();c.translate(x-65,yy);
        if(searching(o)){
          c.setLineDash([3,3]);ellipse(c,0,0,9,9,null,fg,2);c.setLineDash([]);
          ellipse(c,0,0,2,2,fg)
        }else poly(c,[-7,-8,8,0,-7,8,-4,0],fg);
        c.restore();
        if(!selected&&!over){
          c.fillStyle='#aa7a4777';c.fillRect(x-73,yy+17,146,1.5)
        }
      });
      if(i<2)u.line(1060,y+(weather?.bit===BayIntel.rows[i+1].bit?116:124),387)
    }
  }
  function searchRing(c,x,y,r,t){
    c.save();c.translate(x,y);
    c.setLineDash([10,6]);c.lineDashOffset=-t*14;
    ellipse(c,0,0,r,r,'#fff5ae1a','#2c281f',5);
    ellipse(c,0,0,r,r,null,'#ffe69c',2.6);c.restore()
  }
  function hud(u,g){
    const c=u.c,a=u.app;
    const over=u.zone('chart',19,741,222,130);
    if(over)u.box(19,741,222,130,22,null,'#fff5a0',4);
    const pin=a.pin&&resolve(g,a.pin,active(g));
    const badge=u.zone('chart-key',248,731,102,43);
    u.flag(300,753,105,38,over||badge?'#0c8072':'#123e47');
    u.text(a.touch?'海图':'N 海图',300,753,18,paper,ink,2,80);
    if(!pin)return;
    const k=214/g.width,x=24+k*pin.x,y=865-Math.round(g.height*k)+k*pin.y;
    c.save();c.translate(x,y);
    const ring=g.vast?9:14;
    ellipse(c,0,0,ring,ring,null,'#522e17',g.vast?3:4);
    ellipse(c,0,0,ring,ring,null,'#ffed92',g.vast?1.6:2);c.restore();
    const v=a.paint.stage,p=g.player,dx=pin.x-p.x,dy=pin.y-p.y,d=hypot(dx,dy);
    if((!pin.search&&d<pin.r)||g.explore?.active||g.boss||g.captains?.active||g.front.tell||g.hunt.active||g.regions.trial)return;
    const angle=atan2(dy,dx),r=Math.min(167,d*v.zoom*.68);
    const cx=800+(p.x-v.x)*v.zoom,cy=450+(p.y-v.y)*v.zoom;
    // Stop drawing the arrow when its tip can reach a guard or nameplate.
    // Keep the tracking ring and distance until the ordinary arrival cutoff.
    const nearGuard=g.awareness&&!g.trial&&pin.resident&&
      d*v.zoom-r<24+(pin.resident.r*2.23+56)*v.zoom;
    if(!nearGuard&&(!pin.search||d>pin.r)){
      c.save();
      c.translate(cx+cos(angle)*r,cy+sin(angle)*r);c.rotate(angle);
      poly(c,[21,0,-10,-14,-4,0,-10,14],'#ffda60',ink,4);
      poly(c,[21,0,-10,-14,-4,0],'#fff8c8');
      c.restore()
    }
    if(pin.search){
      const hint=d<=(g.tides?pin.span:pin.r)?'在附近找'+pin.name:'寻找'+pin.name+'  ·  '+BayTraces.bearing(g.player,pin);
      u.text(hint,383,709,21,gold,ink,4,264);return
    }
    const dest=g.vast?'   ·   '+items[BayRegions.zone(pin,g)][1]:'';
    u.text(name(g,pin)+'  '+range(g,pin)+dest,g.vast?383:355,709,21,gold,ink,4,g.vast?264:211)
  }
  // The map is frozen while open. Fan out coincident actors in stable ID
  // order. A leader ends at the true world point, never the displaced badge.
  function arrange(g,list,x,y,w,h,k){
    const marks=new Map(),occupied=[{xx:x+g.player.x*k,yy:y+g.player.y*k,r:12}];
    const small=[...g.props,...g.shrines].filter(n=>!n.done);
    function place(n,pick){
      const r=n.boat?26:pick?19:13,tx=x+n.x*k,ty=y+n.y*k,edge=n.boat?27:pick?24:14;
      const tryAt=(xx,yy)=>{
        if(xx<x+edge||yy<y+edge||xx>x+w-edge||yy>y+h-edge)return false;
        // Keep a near-true hit centre when only the tip of the player's
        // compass overlaps the icon. A larger displacement moves both.
        const keep=pick&&!n.boat&&hypot(tx-xx,ty-yy)<=13&&tx>x+25&&tx<x+w-25&&ty>y+25&&ty<y+h-25;
        const ax=keep?tx:xx,ay=keep?ty:yy;
        for(const m of occupied){
          if(pick&&m.pick&&Math.abs(m.ax-ax)<52&&Math.abs(m.ay-ay)<52)return false;
          if((m.xx-xx)**2+(m.yy-yy)**2<(m.r+r+1)**2)return false;
        }
        const mark={xx,yy,ax,ay,r,pick,tx,ty};
        occupied.push(mark);marks.set(n,mark);return true
      };
      if(tryAt(tx,ty))return;
      for(let d=6;d<=216;d+=6){
        const count=Math.max(12,Math.ceil(d*.55));
        for(let i=0;i<count;i++){
          const a=i*2*PI/count;
          if(tryAt(tx+d*cos(a),ty+d*sin(a)))return;
        }
      }
      // A pathological stack of guards can exceed the local search radius.
      for(let cy=y+26;cy<=y+h-26;cy+=26)for(let cx=x+26;cx<=x+w-26;cx+=26)
        if(tryAt(cx,cy))return
    }
    for(const n of [...list].sort((a,b)=>Number(!!b.boat)-Number(!!a.boat)||a.id-b.id))place(n,true);
    for(const n of small)place(n,false);
    return marks
  }
  function leaders(c,marks){
    c.save();c.lineCap='round';
    for(const {xx,yy,tx,ty,r} of marks.values()){
      if(hypot(xx-tx,yy-ty)<=r)continue;
      c.beginPath();c.moveTo(tx,ty);c.lineTo(xx,yy);
      c.strokeStyle='#102536';c.lineWidth=3.7;c.stroke();
      c.strokeStyle='#ffe5a0';c.lineWidth=1.55;c.stroke();
      ellipse(c,tx,ty,2.8,2.8,'#ffe5a0','#102536',1.5);
    }
    c.restore()
  }
  // A slack, two-ply rope links the hulls, distinct from the straight
  // navigational line. It attaches to the displayed icons when crowded.
  function mooring(c,pair,marks){
    const [a,b]=pair.map(o=>marks.get(o));
    const {xx:x,yy:y}=a,dx=b.xx-x,dy=b.yy-y;
    const bend=Math.min(57,hypot(dx,dy)*.17);
    c.save();
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx/2,Math.min(672,y+dy/2+bend),b.xx,b.yy);
    c.lineWidth=5.5;c.strokeStyle='#371f1dcf';c.stroke();
    c.lineWidth=3;c.strokeStyle='#cc8550';c.stroke();
    c.setLineDash([4,3]);c.strokeStyle='#fee8ac';c.stroke();
    c.restore()
  }
  function sail(c,n,x,y,size,hot,t){
    const hard=n.hard,line='#172633',trim=hard?'#ffad76':'#8cfff1',flag=hard?'#f05d3b':'#22b8ac';
    const path=(d,fill,edge,w)=>BayDraw.path(c,d,fill,edge,w);
    c.save();c.translate(x,y);c.scale(size,size);
    c.lineJoin=c.lineCap='round';
    if(hot)ellipse(c,0,0,27,27,null,'#fff198',3);
    ellipse(c,0,2,24,24,line,line,2);
    ellipse(c,0,0,22,22,hard?'#682e2c':'#0c4450',trim,2.4);
    if(n.search){
      c.setLineDash([3,5]);ellipse(c,0,0,25,25,null,'#ffec9f',1.5);c.setLineDash([])
    }
    c.save();c.translate(0,hot?sin(t*4)*1.2:0);
    c.rotate(.055*sin(t*3));
    path('M-1 -17V8',null,'#f9dc90',2.2);
    path('M0 -16L12 -14L0 -11Z',flag);
    path('M-3 -14Q-10 -9 -16 1L-3 1Z','#fff1be',line,1.3);
    path('M1 -11Q9 -9 15 2L2 1Z',trim,line,1.5);
    path('M3 -7Q8 -4 10 0L3 -1Z',flag);
    path('M-18 3Q-5 6 18 2L11 11L-11 11Z','#ae583c',line,1.8);
    path('M-18 3Q-5 6 18 2',null,'#ffe2a3',2.5);
    path('M-11 8H9',null,'#f1a357',1.8);
    c.restore();
    path('M-16 12Q-12 10 -8 12T0 12T8 12T16 12',null,trim,2.3);
    path('M-7 16Q-3 14 2 16T9 16',null,'#fff3c8',1.4);
    if(hard){
      poly(c,[17,-27,28,-9,6,-9],'#ff7142',line,2);
      path('M17 -21V-16M17 -13V-13',null,line,2.5)
    }else{
      ellipse(c,17,-16,9,9,'#067169',line,2);
      path('M17 -21V-11M12 -16H22',null,'#fbffdb',3)
    }
    c.restore()
  }
  function choice(u,g,pair,pin){
    const t=u.lowMotion?0:u.app.t;
    u.text('双舟一缆',151,725,25,sea,ink,0,183,'left');
    u.text('只能解开一艘',151,763,21,rust,ink,0,183,'left');
    for(const n of pair){
      const x=n.hard?667:338,selected=n===pin;
      const over=u.zone('skiff-'+n.id,x,703,314,86);
      const lit=over||selected;
      if(lit)u.strokeWash(x+157,745,307,86,n.hard?'#873a24':'#0a5152');
      sail(u.c,n,x+38,744,1,lit,t);
      const label=n.hard?'冒险':'稳妥';
      const detail=n.hard?(n.search?'渔网沉在水里':'拉网得用上双手'):
        n.search?'顺风飘来一阵药香':'舱里有药和贝壳';
      u.text(n.name+'  ·  '+label,x+78,726,23,lit?paper:n.hard?rust:sea,ink,0,214,'left');
      u.text(detail,x+78,760,19,lit?'#ffe6aa':ink,ink,0,221,'left')
    }
  }
  function draw(u,g){
    const c=u.c,a=u.app,t=a.t,s=g.regions;
    const list=active(g),pin=resolve(g,a.pin,list);
    const x=144,y=185,w=880,h=495,k=w/g.width,p=g.player;
    const X=n=>x+n.x*k,Y=n=>y+n.y*k;
    const px=X(p),py=Y(p);
    const marks=g.vast?arrange(g,list,x,y,w,h,k):null;
    const pair=list.filter(n=>n.boat);
    const weather=g.tides&&!g.trial?BayTides.forecast(g):null;
    const counts=g.survey?[0,s.shell,s.sand,g.hunt.hard]:[0,s.heals,s.bolts,s.veils];
    u.backdrop(g,'chart');
    c.save();u.parchment(91,86,1418,737);
    if(weather)u.ribbon('潮汐海图  ·  '+weather.name,800,92,510,44);
    else u.ribbon('潮汐海图',800,92,446,49);
    u.text((g.islet?'枫灯汊':stageNames[g.stage-1])+'  /  '+items[BayRegions.zone(p,g)][0],149,144,27,sea,ink,0,380,'left');
    if(g.vast){
      if(g.tides)u.button('supplies',471,144,175,46,(a.touch?'':'T  ')+(a.showSupplies?'收起补给':'展开补给'),20,a.showSupplies?'orange':'teal');
      else u.text(g.width/10+' × '+g.height/10+' 米',474,145,19,sea);
      for(let i=1;i<=3;i++){
        const tx=(g.letter?627:636)+(i-1)*(g.letter?153:167);
        poly(c,[tx,138,tx+10,148,tx,158,tx-10,148],['','#36a66b','#2662a2','#b44749'][i],ink,2);
        u.text(items[i][0]+' · '+items[i][1],tx+74,149,19,ink,ink,0,116);
      }
    }
    u.text('航行已暂停',1398,144,21,rust);
    if(g.letter){
      const o=g.letter,hot=!o.done&&u.zone('pin-'+o.id,1086,120,240,52);
      u.flag(1201,145,205,42,hot?'#ac582a':sea);
      c.save();c.translate(1130,145);c.scale(.61,.61);BayLetterFX.badge(c,o.done);c.restore();
      u.text(o.done?'已找到真灯':'追踪'+o.name,1219,145,20,gold,ink,1,141)
    }
    u.frame(x-9,y-9,w+18,h+18,18,'#163f45');
    c.save();u.box(x,y,w,h,11);c.clip();
    const plot=a.paint.stage.scenery;
    c.imageSmoothingQuality='high';
    c.drawImage((g.vast&&plot?.thumb)||plot?.backdrop||(g.stage===2?u.a.reef:u.a.coast),x,y,w,h);
    c.fillStyle='#0b374762';c.fillRect(x,y,w,h);
    BayRegionFX.map(c,g,x,y,k,true);
    if(g.islet)BayMapleFX.map(c,x,y,k);
    c.strokeStyle='#fff9cf29';c.lineWidth=1;
    for(let j=1;j<16;j++){
      c.beginPath();c.moveTo(x+j*55,y);c.lineTo(x+j*55,y+h);
      if(j<9){c.moveTo(x,y+j*55);c.lineTo(x+w,y+j*55)}
      c.stroke()
    }
    if(pair.length===2)mooring(c,pair,marks);
    if(pin){
      c.save();c.lineCap='round';
      c.beginPath();c.moveTo(px,py);c.lineTo(X(pin),Y(pin));
      c.strokeStyle='#24272e99';c.lineWidth=6;c.stroke();
      c.setLineDash([7,10]);c.lineDashOffset=-t*18;c.lineWidth=4;c.strokeStyle='#fff2a1';c.stroke();c.restore()
    }
    if(pin?.search)searchRing(c,X(pin),Y(pin),pin.span*k,u.lowMotion?0:t);
    if(g.explore)BayExploreFX.clue(u,g,X,Y);
    if(marks)leaders(c,marks);
    for(const n of [...g.props,...g.shrines,...g.camps]){
      if(n.done||n.tier===2||g.crossing&&n.tier)continue;
      if(g.tides&&!a.showSupplies&&!n.active&&hypot(n.x-p.x,n.y-p.y)>1350)continue;
      const mark={bell:'铃',stall:'橘',spring:'泉',turret:'炮',altar:'血',duel:'Ⅰ'}[n.type];
      c.save();if(n.cd)c.globalAlpha=.55;
      const {xx,yy}=marks?.get(n)||{xx:X(n),yy:Y(n)},r=g.vast?12:15;
      ellipse(c,xx,yy,r,r,'#113a42',gold,g.vast?1.4:2);
      u.text(mark,xx,yy,g.vast?16:18,paper,ink,1);c.restore()
    }
    let inspect;
    for(const n of list){
      const i=type(n),color=items[i][3];
      const {xx,yy,ax=xx,ay=yy}=marks?.get(n)||{xx:X(n),yy:Y(n)};
      const over=u.zone((n.boat?'boat-':'pin-')+n.id,ax-26,ay-26,52,52);
      if(over)inspect=n;
      if(n.boat){
        sail(c,n,xx,yy,.98,n===pin||over,u.lowMotion?0:t);
        continue
      }
      c.save();c.translate(xx,yy);
      if(g.vast)c.scale(.69,.69);
      if(n===pin||over){
        const r=28+sin(5*t)*2;
        ellipse(c,0,0,r,r,null,ink,6);ellipse(c,0,0,r,r,null,'#ffed86',3);
      }
      if(n.trace){
        ellipse(c,0,0,23,23,'#0c3a4a','#fcdf94',3);
        BayDraw.star(c,0,0,17,'#fff1c0')
      }else if(n.secret)BayExploreFX.badge(u,n);
      else if(g.crossing&&n.tier){
        BayHuntFx.badge(c,0,0,n.tier,n.active);
        if(n.tier===2)BayRegionFX.emblem(c,3,19,14,.78);
      }else{
        ellipse(c,0,2,23,23,'#112e3b',ink,4);
        ellipse(c,0,0,21,21,'#112e3b',color,3);
        BayRegionFX.emblem(c,i,0,0,1.04)
      }
      c.restore()
    }
    c.save();c.translate(px,py);c.rotate(p.angle);
    if(g.vast)c.scale(.67,.67);
    poly(c,[18,0,-13,-12,-8,0,-13,12],'#fff6af','#042a34',5);
    poly(c,[18,0,-13,-12,-8,0],'#ffb333');c.restore();
    c.restore();
    const act=a.touch?'点按互动':'按 E',skill=a.touch?'人物技':'R',arms=a.touch?'武器技':'K';
    const rows=g.survey?[null,
      [act+' 拾起暖潮贝。','有伤在身时，贝肉里的暖意能止疼。'],
      [act+' 采砂。沙粒在手心里噼啪作响。','一听见这声响，就得留神脚下了。'],
      [g.crossing?'地火守卫正沿岸巡逻。':act+' 向守卫发起挑战。','它脚边的沙烫得很，藏的贝壳也多。']]:[null,
      [act+' 收集，无需开战','受伤后用 '+skill+'，额外回复 '+BayRegions.cfg.heal+' 生命'],
      [act+' 采砂，跑出圈再回来','每份强化 3 次 '+arms+'，在目标处落雷'],
      [g.crossing?'击败 Ⅱ 级守卫，注意脚下地火':act+' 挑战 Ⅱ 级守卫，避地火',skill+' 后 3 秒内接 '+arms+'，震飞敌弹 ×3']];
    const intel=g.intel&&!g.trial,goods=!!intel&&cargo.has(g);
    if(intel)tabs(u,goods);
    if(intel&&!goods)routes(u,g,pin,inspect);
    else for(let i=1;i<=3;i++){
      const [name,,original]=items[i],gem=g.survey&&i===3?'地火守卫':original,yy=goods?272+(i-1)*134:211+(i-1)*159;
      const next=target(g,i),hover=next&&u.zone('pin-'+next.id,1050,yy-35,407,goods?127:141);
      if(hover)u.box(1051,yy-31,406,goods?120:131,8,'#e8a65550');
      ellipse(c,1084,yy,26,26,'#12373b',ink,3);
      BayRegionFX.emblem(c,i,1084,yy,1.27);
      // Valuable sand may be found east of the danger line. Risk and
      // distance refer to the nearest selectable target, not its item class.
      const band=g.vast&&next?BayRegions.zone(next,g):i;
      const riskX=goods?1289:1267;
      u.text(g.vast?gem:name,1123,yy,goods?27:29,i===3?rust:sea,ink,0,goods?111:132,'left');
      u.flag(riskX,yy,goods?88:96,39,['','#096b60','#165887','#8e3034'][band]);
      u.text(g.vast&&!next?'耗尽':items[band][1],riskX,yy,19,items[band][3],ink,1);
      const key=g.vast?(a.touch?'标记最近':i+' 追踪最近'):(a.touch?'标记':i+' 标记');
      u.text(next?key:'已收集',1400,yy,20,next?sea:'#845934');
      u.text(rows[i][0],1067,yy+(goods?43:47),21,ink,ink,0,394,'left');
      u.text(rows[i][1],1067,yy+(goods?75:83),20,sea,ink,0,394,'left');
      if(i<3)u.line(1065,yy+(goods?98:115),374);
      u.text(gem+'  × '+counts[i],1098+134*(i-1),goods?667:662,19,rust,ink,0,126);
    }
    const focus=g.crossing&&inspect||pin;
    const region=focus&&!focus.search&&g.vast?items[BayRegions.zone(focus,g)]:null;
    const info=region?'    ·    '+region[0]+'  '+region[1]:'';
    const summary=!focus&&pair.length===2;
    const txt=focus?.boat?focus.name+'  ·  '+(focus.hard?'冒险':'稳妥')+'   ·   '+
      (focus.search?'虚线圈里有人见过它。靠近些，也许能看得更清楚。':range(g,focus)+'  ·  '+
        (focus.hard?'网绳绷得笔直。水底拖着什么？':'舱里有药，还有一袋贝壳。')):
      focus?.search?'寻找'+focus.name+'   ·   这片虚线圈里，似乎有些不寻常的痕迹。':
      focus?(focus===pin?'已标记   ':'')+name(g,focus)+info+'    ·    '+range(g,focus):
      weather&&g.tides.choice?'已选'+g.tides.boats.find(o=>o.id===g.tides.choice).name+'，缆绳另一头的船顺流漂走了。':
      intel&&!goods?'点地名可以记下方向。也许岸上的痕迹跟将军有关。':
      g.explore?(a.touch?'点按标记追踪，抵达后可自由决定是否互动':'点选图标追踪，1 / 2 / 3 追踪宝物，抵达后按 E 互动'):
      g.crossing?(a.touch?'点按宝物或守卫，标记目标':g.vast?'点选宝物或守卫，按 1 / 2 / 3 追踪最近的同类宝物':'点选宝物或守卫，按 1 / 2 / 3 标记各区最近的宝物'):
      a.touch?'点海图上的宝物或右侧区域来标记目标':'点击宝物，或按 1 / 2 / 3 标记各区最近的目标';
    if(summary)choice(u,g,pair,pin);
    else u.text(txt,149,726,24,sea,ink,0,weather?841:764,'left');
    const riposte=g.weapon==='hammer'?'贴身砸中破绽，下一记重击就来得更快。':g.weapon==='spear'?'戟尖挑中破绽，转身和出招都会轻快些。':'远程弹射适合清场，集中火力打破绽';
    const den=g.crossing&&focus?.tier;
    const localTip=g.vast&&focus&&!den?(focus.type==='sand'?
      '青雷砂也藏在高危区。退到圈外再折返，采砂前先甩开追兵。':
      '贝肉里的暖意，会在你使出人物技时散开。'):null;
    const hint=focus?.boat?(focus.hard?
      '浪大，拉网会受伤，也可能空手而归。':'船上备着补给，不必冒险。')+'走近'+act+'。解开一头，另一艘就会漂走。':
      focus?.search?focus.garden?'暮色里有萤火聚在一处。它们在等什么呢？':
      (g.tides?'留意脚下和水边。':g.stage===1?'从登陆处往东走。':'从登陆处往西走。')+'四角星出现后，走近'+act+'调查。':
      g.survey?(focus?.trace?'四角星是你留意过的东西。走近'+act+'，看到的细节会记在手记里。':
      focus?.secret?BayExploreFX.hint(g,focus):den?(focus.active?'守卫追了上来。':g.crossing?'守卫只顾巡逻，似乎无意先动手。':'靠近后'+act+'挑战。')+(den===2?'地火旁的贝壳格外多。':'它守着几枚贝壳。'):
      focus?focus.type==='sand'?'沙子刚一松动，脚下的雷光就追了过来。':'暖潮贝能疗伤。贝壳合着，里面的暖意就散不了。':
      g.letter?.done?'假灯已灭。沿岸留意四角星，按手记上的方向找下一处痕迹。':
      g.letter?.clues.length?g.letter.story:
      g.letter?'小钟能帮你辨灯。金色问号是奇遇，红冠是巢穴。靠近遗物后，海图上会多一颗星。':'留意沿途的地形，收集贝壳后回港添置装备。'):
      focus?.secret?BayExploreFX.hint(g,focus):
      g.letter&&!focus?(g.letter.done?'追兵看不到假灯了。如今将军的锚链在空中会多停一会儿。':g.letter.clues.length?'已找到 '+g.letter.clues.length+' 份线索。'+g.letter.story:'点小钟找邮标，金色问号里有线索。青圈是庭院，红冠是巢主。'):
      g.explore&&!focus?'青色光圈藏有月贝庭，沿萤光找入口。红色为巢主，金色问号是未知奇遇。':den?((focus.active?'交战中':g.awareness?'巡逻中，挨打才还手':'中立守卫，挨打才还手')+'   ·   '+BayCrossing.xp(g,focus.resident)+' 经验   ·   '+
      (den===2?'绯潮心与潮刃':'最多回复 '+BayHunt.tuning.heal+' 生命')):
      g.crossing&&g.awareness&&!g.trial&&!focus?'盾徽跟随中立守卫移动，受伤才会反击。点选盾徽查看经验和战利品。':
      g.crossing&&!focus?'盾徽标记中立守卫，受伤才会反击。点选盾徽查看经验和战利品。':localTip||riposte;
    if(!summary)u.text(hint,149,768,20,rust,ink,0,weather?846:765,'left');
    if(pin)u.button('pin-0',1069,748,203,56,'取消标记',21,'muted');
    u.button('chart',1323,748,261,65,a.touch?'收起海图':'N  收起海图',26,'orange');
    c.restore()
  }
  globalThis.BayChart=Object.freeze({track,hud,draw,act});
})();
