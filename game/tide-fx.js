// Painted skiffs, tide trials and diegetic warning marks. No simulation writes.
(() => {
  'use strict';
  const {PI,cos,sin,hypot,min,max}=Math,T=PI*2;
  const {path:P,ellipse:E,poly,star}=BayDraw;
  const ink='#162936',rope='#efc579',foam='#ffefc1',glow='#81fff1',red='#ff8568';
  function ring(c,x,y,r,col,w,fill=null){
    c.beginPath();c.arc(x,y,r,0,T);
    if(fill){c.fillStyle=fill;c.fill()}
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  }
  function lantern(c,x,y,t,warm){
    c.save();c.translate(x,y);c.rotate(.11*sin(t*2));
    const g=c.createRadialGradient(0,0,0,0,0,36);
    g.addColorStop(0,warm?'#ffc642c0':'#4afcd1b0');g.addColorStop(1,'#ecd97400');
    E(c,0,0,36,36,g);
    P(c,'M0 -30V-8M0 8v13',null,ink,3);
    E(c,0,0,10,13,warm?'#ff903e':'#54e8c6',ink,3);
    E(c,0,-1,5,10,foam);P(c,'M-7 -11H7M-8 10H8',null,ink,4);
    P(c,'M-7 -11H7M-8 10H8',null,rope,1.5);star(c,-2,-3,5,'#fff');c.restore()
  }
  // Driftwood on a tidal pool. Keep the shore after the mooring is gone.
  function pool(c,t,night){
    const edge='M-181 -12Q-158 -63 -78 -56Q-5 -87 66 -52Q129 -68 174 -17Q204 8 163 29Q127 59 59 53Q18 81 -49 62Q-137 67 -152 33Q-196 27 -181 -12Z';
    const grad=c.createLinearGradient(0,-59,0,73);
    grad.addColorStop(0,night?'#13465a':'#207989');grad.addColorStop(.65,night?'#18798a':'#42bba9');
    grad.addColorStop(1,night?'#62ccbf':'#9ee9c9');
    E(c,2,9,191,69,'#243b3c3b');
    P(c,edge,grad,night?'#628996':'#e4cb92',13);
    P(c,edge,null,night?'#86dcdd':'#fff0b6',4);
    c.save();c.clip(new Path2D(edge));
    for(let i=0;i<25;i++){
      const x=169*sin(i*31),y=60*cos(i*73);
      c.save();c.translate(x+6*sin(i+t*1.8),y);
      P(c,'M-19 1Q-14 -3 -7 0Q-2 2 8 0L16 -1',null,i%3?'#d1fff264':'#07678242',2.3);
      c.restore()
    }
    c.restore();
    for(let i=0;i<16;i++){
      const x=174*cos(i*2.38),y=63*sin(i*2.38),k=i%5+3;
      E(c,x,y,k*1.8,k,'#51585a');E(c,x-1,y-3,k*1.6,k*.94,night?'#90b1bc':'#c9b18c');
      E(c,x-2,y-5,k,1.5,foam)
    }
    for(const [x,y] of [[146,33],[-161,-22],[124,-48]]){
      c.save();c.translate(x,y);
      for(let i=0;i<6;i++){
        c.rotate(.43);P(c,'M0 0Q-24 -14 -16 -34Q0 -20 0 0',i%2?'#43855a':'#8fbb63',night?'#164259':'#396345',1.6)
      }
      c.restore()
    }
  }
  function boat(c,o,t,night){
    const orange=o.hard,trim=orange?'#b74027':'#107978',
      shade=orange?'#782626':'#135164',lit=orange?'#f87948':'#59d6b5';
    E(c,0,8,130,36,'#0d394454');E(c,0,3,107,27,'#0926306b');
    for(let i=0;i<4;i++){
      const j=(i/4+t*.28)%1;
      c.save();c.globalAlpha*=.58*(1-j);
      E(c,0,6,99+j*54,20+j*30,null,'#b0fce5',2+j*3);c.restore()
    }
    c.save();c.translate(0,4*sin(1.9*t));c.rotate(.028*cos(2*t));
    if(!orange)c.scale(-1,1);
    // Riveted planks, a long steering oar and rope around the stem.
    P(c,'M-66 -45L-124 15 -137 17 -132 4 -73 -49Z','#e5a858',ink,4);
    P(c,'M-96 -14L-124 12',null,'#fff3b2',3);
    P(c,'M-103 -48 Q-12 -69 97 -47 L74 -7 Q24 13 -68 -3Z','#58343a',ink,5);
    P(c,'M-92 -43 Q-6 -59 91 -41 L70 -27 Q12 -8 -77 -24Z','#915537',rope,3);
    for(let j=-2;j<3;j++)
      P(c,'M'+(j*26-8)+' -46 l14 27',null,'#5f3930',4);
    // Mast and shrouds.
    P(c,'M-85 -40L-14 -173L83 -40',null,'#67402f',3);
    P(c,'M-85 -40L-14 -173L83 -40',null,rope,1.3);
    P(c,'M-14 -35V-181',null,ink,10);P(c,'M-15 -35V-182',null,'#b77840',6);
    P(c,'M-17 -38V-180',null,'#f7cc80',2);
    P(c,'M-11 -174Q18 -185 41 -168L23 -165 39 -154Q24 -151 -11 -158Z',trim,ink,3);
    P(c,'M-8 -172Q9 -177 22 -170',null,lit,3);
    // Sewn sail with a cut corner, a contrasting repair and a painted emblem.
    c.save();c.translate(-4,-115);c.transform(1,.02*sin(t),.03*sin(2*t),1,0,0);
    P(c,'M-15 -38 Q33 -48 63 -20 Q79 22 61 53 Q22 36 -45 56 Q-24 28 -15 -38Z','#f8dc9a',ink,4);
    P(c,'M-11 -34 Q36 -41 60 -17 Q45 13 43 39 Q8 37 -32 48 Q-11 3 -11 -34Z','#fff2c7');
    P(c,'M-15 -38 Q33 -48 63 -20 L65 -12 Q21 -32 -16 -28Z',trim,ink,2);
    P(c,'M-38 45Q18 28 65 45L61 53Q22 36 -45 56Z',trim);
    P(c,'M-27 22Q26 9 67 26 M-20 -6Q17 -18 69 3',null,'#9c643f6b',1.5);
    P(c,'M45 17l19 4 -2 16 -18 -4Z','#e7ae63','#b47751',1);
    E(c,14,4,25,25,trim,'#c38146',2);
    if(orange){
      P(c,'M14 -6v26M-2 7Q13 27 31 7M-2 7V13 M31 7V13',null,foam,4);
      E(c,14,-9,5,5,null,foam,3)
    }else P(c,'M8 -11H20V-2H29V10H20V19H8V10H-1V-2H8Z',foam);
    c.restore();
    P(c,'M-54 -37Q-65 -72 -38 -75 Q-17 -70 -28 -37Z',lit,ink,3);
    P(c,'M-55 -55L-27 -58 M-47 -72L-38 -41',null,foam,3);
    E(c,-35,-55,5,5,'#ffd06d',ink,2);
    P(c,'M-104 -46Q-12 -9 102 -50 L81 -6 Q22 26 -71 3Z',shade,ink,5);
    P(c,'M-94 -39Q-4 -4 98 -44 L86 -23Q9 12 -83 -20Z',trim);
    P(c,'M-92 -29Q8 10 86 -27 M-78 -12 Q0 23 84 -15',null,'#270e254d',3);
    P(c,'M-104 -46Q-8 -6 104 -50',null,ink,11);
    P(c,'M-104 -46Q-8 -6 104 -50',null,rope,7);
    P(c,'M-104 -48Q-8 -8 104 -52',null,foam,2);
    for(let j=-3;j<=3;j++)E(c,j*21,-10-j*j*.97,2.5,2.5,rope,ink,1);
    P(c,'M80 -22L101 -80L110 -83',null,ink,7);
    P(c,'M80 -22L101 -80L110 -83',null,rope,3);
    for(let j=0;j<4;j++)P(c,'M'+(80+j*2)+' -'+(39+j*3)+'l14 6',null,foam,2);
    lantern(c,111,-53,t,orange);
    if(night)lantern(c,-84,-71,t+.7,!orange);
    P(c,'M-113 1q15 8 38 5 M63 9q36 -2 49 -13 M-35 19Q-3 25 26 19',null,'#ccfff1bc',4);
    c.restore()
  }
  function field(v,g){
    const c=v.c,s=g.tides,t=v.lowMotion?0:v.t;
    for(const o of s.boats){
      if(!v.visible(o))continue;
      c.save();c.translate(o.x,o.y);c.lineCap='round';c.lineJoin='round';
      pool(c,t,g.stage===2);
      const left=s.choice?min(1,(g.time-s.departed)/.96):0;
      if(left<1){
        if(hypot(o.x-g.player.x,o.y-g.player.y)<94)c.globalAlpha=.66;
        if(left>0){
          c.globalAlpha*=1-left**1.5;
          if(!v.lowMotion){
            for(let i=0;i<3;i++)E(c,0,-8,68+85*left+i*18,24+left*40+i*7,null,'#befffaac',3);
            c.translate((o.hard?1:-1)*left**2*208,-74*left);
            c.rotate(-.11*sin(left*PI))
          }
        }
        boat(c,o,t+o.id,g.stage===2)
      }
      c.restore()
    }
    const a=s.active;
    if(!a)return;
    const b=s.boats[1],r=BayTides.cfg.radius;
    c.save();c.translate(b.x,b.y);
    ring(c,0,0,r,ink,7,'#0e384a7c');
    ring(c,0,0,r,rope,4);
    for(let i=0;i<24;i++){
      const q=i*T/24;
      E(c,cos(q)*r,sin(q)*r,6,6,i%3?foam:red,ink,2)
    }
    const m=a.mark;
    if(m){
      const k=a.left/a.total,col=m.bit===1?rope:glow;
      c.save();ring(c,0,0,r,null,0);c.clip();
      c.translate(m.x-b.x,m.y-b.y);
      if(m.bit===1){
        ring(c,0,0,m.r,ink,9,'#ffcf5a80');ring(c,0,0,m.r,'#ffea91',6);
        ring(c,0,0,m.r+k*103,foam,4);
        BayIntel.icon(c,1,0,0,31,true)
      }else{
        if(m.bit===4)c.rotate(m.angle+PI/2);
        else if(m.axis==='y')c.rotate(PI/2);
        const rad=m.r;
        for(const side of [-1,1]){
          c.save();c.scale(side,1);
          c.fillStyle='#ed453788';
          if(m.bit===2)c.fillRect(rad,-900,980,1800);
          else c.fillRect(0,-900,rad,1800);
          if(m.bit===2){c.fillStyle='#4ef7ec61';c.fillRect(0,-900,rad,1800)}
          P(c,'M'+rad+' -900v1800',null,ink,9);
          P(c,'M'+rad+' -900v1800',null,m.bit===2?col:'#ffd096',5);
          for(let j=-7;j<=7;j++){
            c.save();c.translate(rad+(m.bit===2?1:-1)*(18+k*56),j*71);
            if(m.bit===4)c.scale(-1,1);
            poly(c,[-10,0,11,-14,5,0,11,14],foam,ink,2);c.restore()
          }
          c.restore()
        }
      }
      c.restore()
    }
    const ratio=a.left/(a.total||1);
    if(m){
      c.beginPath();c.arc(0,0,r-11,-PI/2,-PI/2+T*ratio);
      c.lineWidth=8;c.strokeStyle=ratio<.27?red:glow;c.stroke()
    }
    c.restore()
  }
  function label(v,g){
    if(g.tides.choice||g.explore.active||g.hunt.active||g.regions.trial)return;
    const c=v.c;
    for(const b of g.tides.boats){
      const d=hypot(g.player.x-b.x,g.player.y-b.y);
      if(d>620||d<=b.r)continue;
      c.save();c.translate(b.x,b.y-211);c.globalAlpha=min(1,(620-d)/130);
      E(c,0,0,94,23,'#0b303af0',b.hard?red:glow,2);
      c.font='bold 23px "KaiTi","Microsoft YaHei",sans-serif';c.textBaseline='middle';c.textAlign='center';
      c.fillStyle=foam;c.fillText(b.name+'  ·  '+(b.hard?'险':'稳'),0,1);c.restore()
    }
  }
  // The float shares the simulation's offer clock. Pausing freezes the line.
  function hauling(u,x,y,w,left){
    const c=u.c,q=max(0,min(1,1-left/BayTides.cfg.offer)),t=u.lowMotion?0:q*32;
    const L=w/2-58,bx=(2*q-1)*L,by=sin(t)*2;
    c.save();c.translate(x,y);c.lineCap='round';
    c.strokeStyle='#38292d';c.lineWidth=7;c.beginPath();c.moveTo(-L,0);c.lineTo(L,0);c.stroke();
    c.strokeStyle='#89704e';c.lineWidth=4;c.stroke();
    c.beginPath();c.moveTo(-L,0);c.lineTo(bx,0);c.strokeStyle=rope;c.stroke();
    c.setLineDash([2,6]);c.lineWidth=2;c.strokeStyle='#fff1ab';c.stroke();c.setLineDash([]);
    c.save();c.translate(L+9,0);
    P(c,'M-6 9V-11H6V9Z M-13 -8H13V-13H-13Z','#b06139',ink,3);
    P(c,'M-12 -12H12M-6 -3H6M-6 1H6',null,foam,3);
    c.restore();
    c.translate(bx,by);
    E(c,0,6,21+sin(t)*3,4,'#2c969a',glow,1.5);
    c.rotate(-.18+sin(t)*.13);
    ring(c,0,0,18,ink,0,q>.77?'#ffd76966':'#fdf49525');
    P(c,'M0 6V-15',null,ink,6);P(c,'M0 6V-15',null,foam,3);
    E(c,0,-2,9,11,'#ef5231',ink,2);
    P(c,'M-8 -3Q0 0 8 -3L7 2Q0 5 -7 2Z','#fff9da');ring(c,-3,-8,2,'#ffec91',0,'#fff6cb');
    c.restore()
  }
  function action(u,g){
    const {active:a}=g.tides,o=a?g.tides.boats[1]:g.nearby;
    if(!a&&!o?.boat)return false;
    if(a&&a.phase!=='offer')return true;
    const touch=u.app.touch,x=touch?741:800,y=touch?611:666;
    const lock=!a&&o.hard?BayTides.blocked(g):'';
    const width=touch?654:706;
    const hot=u.zone('interact',x-width/2,y-60,width,120);
    const col=o.hard?'#8c3c2b':'#11635c',edge=o.hard?'#ffbd79':glow;
    BayInstruments.shell(u,x,y,width,120,hot?col:'#0b323cf5',edge);
    const text=(s,Y,sz,color)=>u.text(s,x,Y,sz,color,ink,1,width-66);
    const key=touch?'点这里':'按 E';
    if(a){
      text('等浮标靠岸，这一网贝壳就归你了。',y-34,25,foam);
      hauling(u,x,y+1,width,a.left);
      text(key+' 再放一段绳，兴许能多捞些，也可能收回一张空网。',y+34,22,edge);
    }else{
      text(o.hard?'探潮舟的网绳绷得笔直，水下的东西可不轻。':'避风舟里有股药香。药包边上，还搁着一袋贝壳。',y-33,23,foam);
      text(lock||(o.hard?key+' 试着拉网。浪头砸下来，人会受伤，网也可能脱手。':key+' 取走补给。身上有伤的话，正好能用上这包药。'),y,22,edge);
      text('两艘船拴在一起。解开这头，另一艘就会漂走。',y+32,21,'#d7ece0')
    }
    return true
  }
  function receipt(u,g,n,title,age){
    const c=u.c,enter=min(1,max(0,age*4)),exit=min(1,max(0,(3.7-age)*2.4));
    const fail=n.tone==='fail',edge=fail?'#ffb188':glow;
    const h=u.app.paint.stage,low=(g.player.y-h.y)*h.zoom<-152;
    const y=low?585:g.encounter&&g.encounter.maxLife-g.encounter.life<2.45?278:176;
    c.save();c.globalAlpha=exit*(.2+enter*.8);
    c.translate(800,y+(u.lowMotion?0:-23*(1-enter)**3+10*(1-exit)));
    const w=min(806,max(438,n.text.length*22+125));
    BayInstruments.shell(u,0,0,w,83,fail?'#502538f7':'#0a333cf7',edge);
    c.save();c.translate(-w/2+49,0);c.rotate(PI/4);
    c.fillStyle=fail?'#963e35':'#12635e';c.fillRect(-19,-19,38,38);
    c.strokeStyle=edge;c.lineWidth=2;c.strokeRect(-19,-19,38,38);c.rotate(-PI/4);
    c.lineWidth=5;c.lineCap='round';c.beginPath();
    if(fail){c.moveTo(0,-11);c.lineTo(0,1);c.moveTo(0,10);c.lineTo(0,11)}
    else{c.moveTo(-11,0);c.lineTo(-3,8);c.lineTo(12,-8)}
    c.stroke();c.restore();
    u.text(title,27,-16,22,edge,ink,2,w-117);
    u.text(n.text,27,15,23,foam,ink,1,w-110);
    c.fillStyle=edge;c.fillRect(-w*.32,36,w*.64*max(0,1-age/3.7),2);c.restore()
  }
  function hud(u,g){
    if(g.trial)return;
    const s=g.tides,a=s.active,n=s.notice,f=BayTides.forecast(g);
    if(a&&a.phase!=='offer'){
      const m=a.mark,ok=m&&BayTides.safe(m,g.player);
      const text=(s.cleared%2?'回浪来了！':'浪来了！')+'  '+f.task;
      u.strokeWash(800,132,555,76,'#0c303ff5');
      u.text(text,800,118,24,foam,ink,2,456);
      u.gauge(634,143,332,13,m?a.left/a.total:1,'#522b32',!m?rope:ok?glow:red)
    }else if(!a&&!g.front?.tell&&!g.captains?.tell){
      const note=g.explore.note;
      if(!g.explore.active&&note&&g.time-note.at<3.7&&['won','fail'].includes(note.tone))return;
      if(n&&g.time-n.at<3.7)receipt(u,g,n,s.result==='rest'?'补给到手':n.tone==='fail'?(s.choice?'没能收住网':'暂时无法试潮'):'收网了  ·  '+BayIntel.row(s.surge).name,g.time-n.at);
      else if(s.after&&g.time-s.after.at<3.7&&!g.explore.active)receipt(u,g,s.after,s.after.name+' · 结束',g.time-s.after.at)
    }
  }
  globalThis.BayTideFX=Object.freeze({field,label,action,hud,receipt});
})();
