// Fixed-step areas projected into the existing world transform. Avoid
// screen-wide flash and let the last warning contour sit above particles.
(() => {
  'use strict';
  const {PI,sin,cos,atan2,hypot,max,min,abs,exp}=Math,T=PI*2;
  const {poly,star}=BayDraw,ink='#132335',cream='#fffae5',gold='#ffd575',mint='#95ffeb';
  const gaunt='#762639',ember='#ff7553',purple='#564d9b';
  function edge(c,w,col){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  function wash(c,col){c.fillStyle=col;c.fill()}
  function circle(c,r,fill,col,w=1){
    c.beginPath();c.arc(0,0,r,0,T);if(fill)wash(c,fill);if(col)edge(c,w,col)
  }
  function camera(v,g,dt){
    if(g.trial)return;
    const s=v.stage,b=s.baseZoom??10/11;
    const e=g.explore?.active?.actor;
    s.lure=g.explore?.active?.pearl||null;
    if(!(e?.lord||s.denZoom))return;
    if(!v.shakeOn||v.lowMotion||!v.slow){s.zoom=b;s.denZoom=0;return}
    const p=g.player;
    if(e){
      // Balance the follow spring between both actors. Keep some space over
      // the crown for wind-up and stay inside the painted coast.
      const a=1-exp(-13*dt);
      const lead=(delta,cap)=>max(-cap,min(cap,delta*.44));
      const padX=s.padX??880,padY=s.padY??495;
      s.x=max(padX,min(g.width-padX,s.x+lead(e.x-p.x,203)*a));
      s.y=max(padY,min(g.height-padY,s.y+(lead(e.y-p.y,149)-49)*a));
      if(s.roaming)s.bound(p)
    }
    const room=e?max(0,min(1,(468-hypot(e.x-p.x,e.y-p.y))/222)):0;
    const near=e?max(0,min(1,(360-abs(s.y-p.y))/280,(652-abs(s.x-p.x))/360)):0;
    const crack=e?.motion==='exposed'?max(0,1-e.age/.7):0;
    // Preserve the close-up when the exploration camera starts farther away.
    const amount=room*near*(.157+.235*crack+(g.tides?max(0,.72-b):0));
    s.denZoom=(s.denZoom||0)+(amount-(s.denZoom||0))*(1-exp(-dt*(crack?16:5)));
    if(s.denZoom<.00015&&!amount)s.denZoom=0;
    s.zoom=b+s.denZoom
  }
  function event(v,e){
    const pan=max(-1,min(1,(e.x-v.stage.x)/(v.stage.halfW||800)));
    const play=(s,amp=1)=>SFX.play(s,amp,pan);
    switch(e.cue){
      case 'open':
        play('carapace');
        v.kick(10,e.angle,.065);
        v.burst(e,15,[gold,cream,e.deep?mint:ember],330);break;
      case 'enter':play(e.deep?'denRise':'denClasp',.82);break;
      case 'rage':play('boss',.69);v.kick(5,e.angle,.025);break;
      case 'guard':play('denBlock',.64);break;
      case 'rush':case 'arc':play('denClasp');break;
      case 'cross':case 'bolt':play('denRise');break;
      case 'ring':play('warnCircle');break;
      case 'strike':
        play(e.deep?'zap':'slam',.93);
        if(v.shakeOn&&!v.lowMotion)v.kick(4,e.angle);break
    }
  }
  // Paths in the locked attack's local coordinates, including the round
  // ends of the charge and the exact circular clip of the cross.
  function shape(c,m){
    const r=m.r,w=m.width;c.beginPath();
    if(m.type==='arc'){
      const b=m.span*.5;c.arc(0,0,r,-b,b);c.arc(0,0,40,b,T-b)
    }else if(m.type==='rush'){
      c.arc(0,0,w,PI*.5,PI*1.5);
      c.arc(m.run,0,w,-PI*.5,PI*.5)
    }else if(m.type==='cross'){
      const a=Math.asin(w/r);
      for(let i=0;i<4;i++){
        const theta=i*PI/2;
        c.arc(0,0,r,theta-a,theta+a);
        c.lineTo(w*(cos(theta)-sin(theta)),w*(cos(theta)+sin(theta)))
      }
    }else{
      c.arc(0,0,r,0,T);
      if(m.type==='ring'){c.moveTo(m.inner,0);c.arc(0,0,m.inner,T,0,true)}
    }
    c.closePath()
  }
  function warning(c,m,top){
    const q=1-m.life/m.maxLife;
    c.save();c.translate(m.x,m.y);c.rotate(m.a);
    shape(c,m);
    if(top){
      edge(c,6.3,'#63172ee8');edge(c,3.15,q>.76?'#fff6a5':'#ff8568');
      if(m.type==='ring')circle(c,m.inner-6,null,mint,3);
      c.restore();return
    }
    wash(c,'#89143362');c.clip();
    const r=m.type==='rush'?m.run+m.width:m.r;
    const start=m.type==='ring'?m.inner:0;
    circle(c,start+(r-start)*q,'#ff553466','#ffd281',3);
    c.strokeStyle='#ffe9c125';c.lineWidth=2.4;
    for(let i=-r*2;i<=r*2;i+=36){
      c.beginPath();c.moveTo(i-r,-r);c.lineTo(i+r,r);c.stroke()
    }
    if(m.type==='bolt'||m.type==='cross'){
      for(let i=0;i<4;i++){
        c.rotate(PI/2);poly(c,[r-35,-11,r-56,0,r-35,11,r-42,0],'#fff4b8')
      }
    }
    if(m.type==='rush')for(let i=58;i<m.run+50;i+=61){
      poly(c,[i-18,-24,i+5,0,i-18,24,i-9,0],'#ffe8b2b8')
    }
    c.restore()
  }
  function sparkle(c,x,y,r,t){
    c.save();c.translate(x,y);c.rotate(t);
    poly(c,[0,-r,r*.24,-r*.24,r,0,r*.24,r*.24,0,r,-r*.24,r*.24,-r,0,-r*.24,-r*.24],cream);
    c.restore()
  }
  function sigil(c,x,y,r,lit,t){
    c.save();c.translate(x,y);
    const halo=c.createRadialGradient(0,0,1,0,0,r);
    halo.addColorStop(0,'#ffefae');halo.addColorStop(.44,lit?'#ffac2aba':'#4ce4d9a8');halo.addColorStop(1,'#09618193');
    circle(c,r,halo,ink,7);circle(c,r,null,lit?gold:mint,4);
    c.save();c.rotate(t*.61);c.setLineDash([22,8,5,8]);circle(c,r-9,null,cream,2.5);c.restore();
    for(let i=0;i<6;i++){
      c.rotate(T/6);poly(c,[r+9,0,r-1,6,r-8,0,r-1,-6],gold,ink,2)
    }
    const bead=c.createRadialGradient(-9,-13,0,0,-3,30);
    bead.addColorStop(0,'#fffffd');bead.addColorStop(.31,'#fff1c9');
    bead.addColorStop(.78,'#72e8db');bead.addColorStop(.96,'#648bc6');bead.addColorStop(1,'#422859');
    circle(c,30,bead,ink,4);circle(c,28,null,gold,2);
    sparkle(c,-13,-17,11,t);
    for(let i=0;i<3;i++){
      c.rotate(T/3);poly(c,[r-23,-7,r-36,0,r-23,7,r-27,0],cream)
    }
    c.restore()
  }
  function lure(c,o,t,p){
    const b=o.pearl,e=o.actor;
    if(!b)return;
    c.save();
    c.setLineDash([3,10]);c.lineDashOffset=30*t;
    c.beginPath();c.moveTo(e.x,e.y);c.quadraticCurveTo((e.x+b.x)*.5,(e.y+b.y)*.5+56,b.x,b.y);
    edge(c,6,'#0c344fa0');edge(c,3.6,mint);c.restore();
    sigil(c,b.x,b.y,b.r,hypot(p.x-b.x,p.y-b.y)<=b.r,t)
  }
  function flank(c,e,p,t){
    if(!BayDens.flankable(e))return;
    const ok=BayDens.back(e,p),a=Math.acos(-BayDens.cfg.back),r=141;
    c.save();c.translate(e.x,e.y);c.rotate(e.angle+PI);
    c.beginPath();c.arc(0,0,r,-a,a);c.arc(0,0,61,a,-a,true);c.closePath();
    wash(c,ok?'#9affce91':'#036a707d');
    c.beginPath();c.arc(0,0,r,-a,a);edge(c,10,'#09444a');edge(c,5,ok?gold:mint);
    for(let i=-1;i<=1;i++){
      c.save();c.rotate(i*.65);const x=r-14+4*cos(6*t);
      poly(c,[x,-10,x-17,0,x,10,x-5,0],cream,ink,2);c.restore()
    }
    c.restore()
  }
  function wake(c,m,age,top){
    if(age>.33)return;
    const q=age/.33;
    c.save();c.globalAlpha*=1-q*q;c.translate(m.x,m.y);
    if(!top){
      c.rotate(m.a);shape(c,m);wash(c,'#ff9b3d61');edge(c,7,'#fcdfa3');
      if(m.type==='arc'){
        const a=m.span*(q-.5),r=m.r*.91;
        c.beginPath();c.arc(0,0,r,a-.95,a);
        c.arc(0,0,r-24,a,a-.95,true);wash(c,'#fffccdcf')
      }
    }else if(m.type==='bolt'||m.type==='cross'){
      for(let j=-1;j<=1;j++){
        c.beginPath();c.moveTo(0,0);
        for(let i=1;i<=7;i++)c.lineTo(29*sin(i*4.2+j*3+q*6)+i*j*12,-i*57);
        edge(c,j?6:16,'#83cfffac');edge(c,j?2:6,'#fffbdf')
      }
    }
    c.restore()
  }
  function floor(v,g,o){
    const e=o.actor,c=v.c,t=v.lowMotion?0:v.t;
    const area=c.createRadialGradient(e.x,e.y,44,e.x,e.y,313);
    area.addColorStop(0,o.variant?'#4f3daa59':'#60232c50');area.addColorStop(1,'#2b2f5a00');
    c.save();c.fillStyle=area;c.fillRect(e.x-315,e.y-315,630,630);c.restore();
    lure(c,o,t,g.player);flank(c,e,g.player,t);
    if(o.tell)warning(c,o.tell,false);
    if(o.wake)wake(c,o.wake,g.time-o.wake.at,false)
  }
  function top(v,g,o){
    const c=v.c,e=o.actor,p=g.player,b=o.pearl,t=v.lowMotion?0:v.t;
    c.save();c.lineCap=c.lineJoin='round';
    if(e.armored){
      const lit=g.time<e.clangAt-.16;
      c.save();c.translate(e.x,e.y-e.r*.74);
      if(o.variant){
        c.scale(1,.94);
        const r=119+3*sin(t*5);
        for(let i=0;i<3;i++){
          c.rotate(T/3);c.beginPath();c.arc(0,0,r,t*.3,t*.3+1.61);
          edge(c,lit?7:3,lit?cream:'#93f9ffd4')
        }
      }else{
        c.translate(0,e.r*.74);c.rotate(e.angle);
        c.beginPath();c.arc(0,0,116,-1.19,1.19);edge(c,lit?10:6,'#5d202eae');edge(c,lit?6:3,lit?cream:gold)
      }
      c.restore()
    }
    if(b&&!o.tell){
      const dx=b.x-p.x,dy=b.y-p.y;
      if(hypot(dx,dy)>b.r+18){
        c.save();c.translate(p.x,p.y);c.rotate(atan2(dy,dx));
        c.translate(104,0);poly(c,[13,0,-11,-11,-6,0,-11,11],mint,ink,3);c.restore()
      }else{
        c.save();c.translate(b.x,b.y);circle(c,b.r+2,null,cream,3);c.restore()
      }
    }
    if(o.wake)wake(c,o.wake,g.time-o.wake.at,true);
    if(o.breakAt){
      const q=(g.time-o.breakAt.at)/.58;
      if(q<1){
        c.save();c.translate(o.breakAt.x,o.breakAt.y-e.r*.53);
        c.globalAlpha*=1-q*q;circle(c,28+q*177,null,gold,8*(1-q));
        for(let i=0;i<13;i++){
          const r=(1-(1-q)**3)*(119+40*sin(i*2.8));
          sparkle(c,r*cos(i*2.4),r*sin(i*2.4),6+5*sin(i*1.7),q+i)
        }
        c.restore()
      }
    }
    if(o.tell){
      warning(c,o.tell,true);
      if(BayExplore.inside(o.tell,p))v.pivot(p)
    }
    c.restore()
  }
  function label(o,g){
    const e=o.actor,m=o.tell;
    if(o.lost)return '再走远些，它就回巢养伤了';
    if(e.freeze)return '寒冰封住了它的动作';
    if(e.motion==='exposed')return '护甲碎了！它还没缓过来';
    if(m){
      if(m.type==='bolt')return m.grounded?'雷光锁住青珠了！':'红圈定住了，雷要落了！';
      if(m.type==='cross')return '电光交错，缝隙在斜侧';
      if(m.type==='ring')return '震波绕成了一个空心圆';
      if(!e.armored)return m.type==='arc'?'钳子要从正面扫过来了！':'它盯准了冲撞的方向！';
      if(m.type==='rush'&&m.run>168)return '它要直冲过来了！';
    }
    if(o.pearl&&o.wake?.type==='bolt'&&!o.wake.grounded&&g.time-o.wake.at<.86)
      return '雷打偏了，青珠还亮着';
    if(o.pearl)return hypot(g.player.x-o.pearl.x,g.player.y-o.pearl.y)<o.pearl.r?
      '你和青珠都在雷光下':'雷追着你，青珠也亮了';
    if(e.armored){
      if(!BayDens.flankable(e))return '巨钳还护着背甲';
      return BayDens.back(e,g.player)?'背甲的裂缝露出来了！':'背甲上露出一道青弧'
    }
    return e.motion==='guard'?'它收势时慢了半拍':e.fury?'护甲尽碎，它发狂了！':'当心，它还在追你'
  }
  function hud(u,g,o,y){
    const c=u.c,e=o.actor,deep=!!o.variant,open=e.motion==='exposed',color=open?mint:deep?'#a4ebff':gold;
    c.save();c.translate(800,y);
    const ribbon=[-317,0,-296,-27,289,-27,316,0,293,27,-296,27];
    poly(c,ribbon,'#122431f5','#101b29',6);poly(c,ribbon,null,color,1.65);
    for(let i=0;i<2;i++){
      const x=-275+i*29,on=e.seals>i;
      poly(c,[x,-16,x+12,-4,x,9,x-12,-4],on?color:'#374751',on?cream:'#5c7380',1.6);
      if(on)poly(c,[x,-12,x+7,-4,x,4,x-7,-4],e.armored?(deep?purple:gaunt):ink);
    }
    u.text(e.title,-191,-6,22,color,ink,1,85);
    u.text(e.hp+' / '+e.maxHp,-77,-6,18,cream,ink,1,132);
    u.text(label(o,g),142,-6,21,open?mint:cream,ink,1.5,289);
    const w=563,x=-w*.5;
    c.fillStyle='#09121e';c.fillRect(x,11,w,8);
    c.fillStyle=open?'#41dca9':deep?'#9985ea':'#e35641';c.fillRect(x,11,w*e.hp/e.maxHp,8);
    c.fillStyle=color;c.fillRect(x,11,w*e.hp/e.maxHp,2);
    if(e.seals){c.fillStyle=gold;c.fillRect(-2,9,4,12)}
   if(open){c.fillStyle=mint;c.fillRect(x,21,w*max(0,1-e.progress),3)}
    c.restore()
  }
  globalThis.BayDenFX=Object.freeze({floor,top,hud,event,camera});
})();
