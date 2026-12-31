// Sea chart, wayfinding, timed danger and loot. No simulation writes.
(() => {
  'use strict';
  const {PI,max,min,cos,sin,atan2,hypot}=Math,tau=2*PI;
  const {poly}=BayDraw,{ink,paper,gold}=BayStyle;
  const mint='#8bffeb',hot='#ff8d64',dark='#142538',cfg=BayExplore.cfg;
  const dist=(p,q)=>hypot(p.x-q.x,p.y-q.y);
  function line(c,color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  function fill(c,color){c.fillStyle=color;c.fill()}
  function circle(c,r,stroke,w,base){
    c.beginPath();c.arc(0,0,r,0,tau);
    if(base)fill(c,base);
    if(stroke)line(c,stroke,w)
  }
  function moth(c,x,y,r,t){
    c.save();c.translate(x,y);c.rotate(.37*sin(t));c.scale(r,r);
    const w=4+.98*cos(t*6);
    for(const d of [-1,1]){
      c.beginPath();c.ellipse(d*w,-2,w,6,d*.78,0,tau);
      fill(c,mint);line(c,'#116771',1.2)
    }
    circle(c,2.8,null,0,'#ffffca');c.restore()
  }
  function clue(u,g,X,Y){
    const o=g.explore.sites.find(s=>s.kind==='garden');if(!o||o.seen)return;
    const t=u.app.t,c=u.c;
    c.save();c.translate(X(o.clue),Y(o.clue));
    const glow=c.createRadialGradient(0,0,1,0,0,50);
    glow.addColorStop(0,'#073540cf');glow.addColorStop(.68,'#47ffe04d');glow.addColorStop(1,'#2bfff100');
    circle(c,50,null,0,glow);c.setLineDash([6,5]);c.lineDashOffset=-8*t;
    circle(c,40,'#06565a',4);circle(c,40,mint,2);c.setLineDash([]);
    for(let i=0;i<3;i++)moth(c,24*cos(t*.7+i*2.1),21*sin(t*.7+i*2.1),.86,t+i);
    c.restore()
  }
  function badge(u,n){
    if(n.kind==='letter')return BayLetterFX.badge(u.c);
    const c=u.c,nest=n.kind==='nest',garden=n.kind==='garden',color=nest?hot:garden?mint:gold;
    circle(c,23,dark,4,nest?'#652335':'#16364b');circle(c,20,color,2.5);
    if(nest){
      poly(c,[-15,-9,-5,-3,0,-15,5,-3,15,-9,11,7,-11,7],color);
      poly(c,[-9,11,9,11,0,15],paper);
      if(n.variant)poly(c,[0,-4,4,1,0,6,-4,1],'#0c5e81')
    }else if(garden)moth(c,0,1,1.7,u.app.t);
    else u.text(n.seen?n.badge||({chest:'箱',idol:'祭',turtle:'龟'})[n.kind]:'?',0,1,n.seen?25:32,color,ink,1)
  }
  function hint(g,n){
    if(n.phase==='active')return '进行中  ·  '+n.hint;
    if(n.retryAt>g.time)return '稍后还能再试。'+n.hint;
    if(BayExplore.lock(g,n))return '决战将至，无法再开启';
    if(g.survey&&n.kind==='letter')return n.hint+(n.clues.length?'  ·  已找到线索':'');
    if(n.kind==='letter')return n.hint;
    if(g.survey&&n.kind==='nest')return n.hint;
    if(n.kind==='nest')return '挑战巢主  ·  '+n.hint;
    return n.seen?n.hint:'箭头那边有动静，靠近些就能看清。'
  }
  function arrow(c,p,q,col){
    const d=dist(p,q);if(d<118)return;
    c.save();c.translate(p.x,p.y);c.rotate(atan2(q.y-p.y,q.x-p.x));c.translate(min(132,d*.55),0);
    poly(c,[14,0,-10,-13,-5,0,-10,13],col,ink,4);
    poly(c,[14,0,-10,-13,-5,0],paper);c.restore()
  }
  // Moths travel along broken, converging paths. The chart deliberately
  // offsets the centre of the search circle relative to the actual pearl.
  function trail(v,g,o,t){
    const c=v.c;if(o.seen&&dist(o,g.player)<555||o.done)return;
    for(let j=0;j<6;j++){
      const a=j*tau/6+.43;
      for(let i=0;i<10;i++){
        const u=(i/10+(v.lowMotion?0:t*.072))%1;
        const d=316+(1-u)*981,w=sin(d*.009+j)*57;
        const x=o.x+d*cos(a)-w*sin(a),y=o.y+d*sin(a)+w*cos(a);
        if(!v.visible({x,y}))continue;
        c.save();c.globalAlpha=.95*sin(u*PI)**.52;
        c.shadowColor='#14c7ae';c.shadowBlur=12;
        moth(c,x,y,.75+.32*sin(i+t),t+i);
        c.restore()
      }
    }
  }
  function shape(c,m){
    c.beginPath();
    if(m.type==='arc'){
      c.arc(0,0,m.r,m.a-m.span/2,m.a+m.span/2);
      c.arc(0,0,40,m.a+m.span/2,m.a-m.span/2+tau);
    }else{
      c.arc(0,0,m.r,0,tau);
      if(m.type==='ring'){c.moveTo(m.inner,0);c.arc(0,0,m.inner,tau,0,true)}
    }
    c.closePath()
  }
  function danger(c,m,rim){
    const u=1-m.life/m.maxLife;
    c.save();c.translate(m.x,m.y);
    shape(c,m);
    if(rim){
      line(c,'#621b25db',6);line(c,u>.76?'#fff2a9':'#ff7354',3);
      if(m.type==='ring')circle(c,m.inner-5,mint,3);
      c.restore();return
    }
    fill(c,'#95132863');c.clip();
    const start=m.type==='ring'?m.inner:0;
    circle(c,start+u*(m.r-start),'#ffce7f',3,'#ff462d70');
    if(m.type==='bolt'){
      for(let i=0;i<4;i++){
        c.rotate(PI*.5);
        poly(c,[m.r*.56,0,m.r-8,-10,m.r-8,10],'#ffebbb')
      }
    }
    c.restore()
  }
  function floor(v,g){
    const c=v.c,s=g.explore,o=s.active,t=v.lowMotion?0:v.t;
    if(g.letter)BayLetterFX.floor(v,g);
    const garden=s.sites.find(q=>q.kind==='garden');
    if(!o&&garden)trail(v,g,garden,t);
    if(!o)return;
    const p=g.player;
    c.save();c.translate(o.x,o.y);
    if(o.kind==='chest'||o.kind==='nest'){
      const box=o.kind==='chest',r=box?cfg.chestR:cfg.leash;
      c.setLineDash(box?[12,6]:[24,12]);c.lineDashOffset=-t*24;
      circle(c,r,dark+'ae',6);circle(c,r,box?gold:hot,3);
      if(box){
        c.beginPath();c.arc(0,0,r+9,-PI/2,tau*o.progress/cfg.openTime-PI/2);
        c.setLineDash([]);line(c,'#4d3a20',11);line(c,'#ffdc68',6)
      }
    }
    c.restore();
    if(o.kind==='turtle'){
      c.save();c.translate(o.target.x,o.target.y);
      circle(c,cfg.goal,'#143646',6);circle(c,cfg.goal,mint,3,'#53ffec36');c.restore();
      c.save();c.setLineDash([4,12]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(o.pet.x,o.pet.y);
      line(c,dist(o.pet,p)>cfg.petWait?hot:mint,4);c.restore()
    }
    if(o.actor?.lord)return globalThis.BayDenFX?.floor(v,g,o);
    if(o.tell)danger(c,o.tell,false);
    const m=o.wake;
    if(m&&g.time-m.at<.32){
      c.save();c.translate(m.x,m.y);c.globalAlpha=(1-(g.time-m.at)/.32)*.76;
      shape(c,m);fill(c,'#ffac3890');line(c,'#fff6a0',10);
      if(m.type==='bolt'){
        c.beginPath();c.moveTo(0,0);c.lineTo(-27,-114);c.lineTo(18,-105);c.lineTo(-9,-360);
        line(c,'#ff8c3b',19);line(c,'#fffbd7',9)
      }
      c.restore()
    }
  }
  function top(v,g){
    const c=v.c,p=g.player,o=g.explore.active;
    if(g.letter)BayLetterFX.top(v,g);
    if(!o)return;
    if(o.kind==='turtle'){
      const wait=dist(p,o.pet)>cfg.petWait;
      arrow(c,p,wait?o.pet:o.target,wait?hot:mint)
    }
    if(o.kind==='garden')arrow(c,p,o.stones[o.index],mint);
    if(o.lost)arrow(c,p,o,hot);
    if(o.actor?.lord)return globalThis.BayDenFX?.top(v,g,o);
    if(o.actor){
      const e=o.actor,a=e.hp*2<=e.maxHp,gem=o.variant?mint:hot;
      c.save();c.translate(e.x,e.y-e.r*2.02-28+(v.lowMotion?0:3*sin(4*v.t)));
      poly(c,[-24,-14,-10,-6,0,-23,10,-6,24,-14,16,5,0,10,-16,5],a?'#ff6030':'#d18c45',ink,4);
      poly(c,[-21,-11,-9,-3,0,-20,9,-3,21,-11,14,-1,0,5,-14,-1],gold);
      poly(c,[0,-13,7,-4,0,6,-7,-4],gem,ink,2);
      poly(c,[0,-12,0,-3,-5,-4],paper);c.restore()
    }
    if(o.tell){
      danger(c,o.tell,true);
      if(BayExplore.inside(o.tell,p))v.pivot(p)
    }
  }
  function objective(o,g){
    if(o.kind==='letter')return BayLetterFX.objective(o,g);
    if(o.venture)return BayVentureFX.objective(o,g);
    if(o.kind==='nest'){
      const m=o.tell,e=o.actor;
      const label=o.lost?'巢主正往回走':m?({bolt:'雷光落在红圈里',arc:'巨钳要横扫了',ring:'一圈震波正在聚拢'})[m.type]:
        e.rest?'破绽  ·  反击':e.hp*2<=e.maxHp?'狂怒':'警戒';
      return [e.title+'   '+e.hp+'   /   '+e.maxHp+'     '+label,e.hp/e.maxHp,hot]
    }
    const label=o.name+'    ';
    if(o.kind==='chest')return [label+(o.tell?'雷光落在红圈里！':dist(o,g.player)<=cfg.chestR?'锁舌在一点点松开。':'离开金圈，锁舌就不动了。'),o.progress/cfg.openTime,gold];
    if(o.kind==='garden')return [label+(o.index?'又有一块贝石亮了。':'发光的贝石就在脚边。'),o.index/3,mint];
    const d=dist(o.pet,o.target);
    return [label+(dist(o.pet,g.player)>cfg.petWait?'小龟跟不上，停下来了。':'青圈里有同伴在等它。'),1-d/dist(o,o.target),mint]
  }
  function hud(u,g){
    const s=g.explore,c=u.c,o=s.active,p=g.player,v=u.app.paint.stage;
    const relics=g.survey?[]:[s.guard?'月贝珠'+(s.guard>1?' ×'+s.guard:''):'',s.fast?'短冷却 ×'+s.fast:'',
      s.fang?(s.fangUntil>g.time?'震波就绪':'碎甲牙'):'',
      s.scale?'回流鳞'+(s.scaleAt>g.time?' · 恢复中':''):''].filter(Boolean);
    if(relics.length){
      c.save();if(p.x-v.x<-450&&p.y-v.y>40)c.globalAlpha=.3;
      for(let i=0;i<relics.length;i++){
        const x=83+(i%2)*129,y=577-Math.floor(i/2)*39;
        BayInstruments.shell(u,x,y,123,34,'#102c36ec','#ffd78e');
        u.text(relics[i],x,y,18,mint,ink,2,104)
      }
      c.restore()
    }
    if(g.letter&&!g.trial)BayLetterFX.hud(u,g);
    const age=s.note?g.time-s.note.at:Infinity;
    if(g.tides&&!g.trial&&!o&&s.note&&['won','fail'].includes(s.note.tone)){
      if(age<3.7&&!g.tides.active&&!g.front?.tell&&!g.captains?.tell)
        BayTideFX.receipt(u,g,s.note,(s.note.name||'探索')+(s.note.tone==='won'?' · 完成':' · 未完成'),age);
      return
    }
    if(!o&&(g.tides?.active||g.nearby?.boat||g.nearby?.trace||age>2.65||!s.note||g.trial&&g.time-g.crossing.at<1.57))return;
    // Leave the lane below the clock free for a weapon toast or enemy tell.
    // Global encounter banners sit lower (182) and keep their own strip.
    const busy=!!g.front?.tell||u.app.toastTime>0;
    const bossHigh=o?.actor?.lord&&(o.actor.y-v.y)*v.zoom<-162;
    const y=g.trial?206:o?.kind==='letter'?(v.y>=o.y?685:99):
      p.y-v.y<-225||bossHigh||busy?(o?.action?589:630):99;
    if(o?.actor?.lord)return BayDenFX.hud(u,g,o,y);
    const [msg,k,color]=o?objective(o,g):[s.note.text,null,s.note.tone==='fail'?hot:s.note.tone==='won'?gold:mint];
    const w=o?o.venture||o.kind==='letter'?598:502:min(780,62+msg.length*21);
    c.save();c.globalAlpha=o?1:min(1,(2.65-age)*3);
    if(g.tides&&!g.trial){
      const enter=min(1,max(0,(o?g.time-o.at:age)/.24||0));
      if(!u.lowMotion)c.translate(0,-12*(1-enter)**2);
      c.globalAlpha*=.45+.55*enter
    }
    BayInstruments.shell(u,800,y,w,o?52:42,'#102b35f0',color);
    u.text(msg,800,y-(o?5:0),21,paper,ink,2,w-40);
    if(o){
      c.fillStyle=ink;c.fillRect(800-w*.44,y+12,w*.88,5);
      c.fillStyle=color;c.fillRect(800-w*.44,y+12,w*.88*min(1,max(0,k)),5);
   const span=o.kind==='garden'?cfg.stepTime:o.kind==='turtle'?cfg.turtleTime:o.kind==='chest'?cfg.stormTime:0;
   if(span){
    const left=min(1,max(0,(o.until-g.time)/span));
    c.fillStyle=left<.25?hot:paper;c.fillRect(800-w*.44,y+19,w*.88*left,2)
   }
    }
    c.restore()
  }
  globalThis.BayExploreFX=Object.freeze({floor,top,hud,clue,badge,hint});
})();
