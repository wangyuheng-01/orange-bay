// All shapes use the same world coordinates as BayBreaker. Never read display
// time to decide if a button should be pressed. Low motion keeps the hit lines.
(() => {
  'use strict';
  const {path,ellipse,poly,unit,star}=BayDraw;
  const {cos,sin,PI,max,min,hypot}=Math;
  const ink='#0a2133',dark='#601d25',paper='#fff5d3',amber='#ffca54',mint='#88fff0',hot='#ff9278';
  function drawEdge(c,points,col,w){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1]);
    c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function capsule(c,len,r){
    c.beginPath();c.arc(0,0,r,PI*.5,PI*1.5);c.arc(len,0,r,-PI/2,PI/2);c.closePath()
  }
  function rush(v,m,k,burst,high){
    const c=v.c,r=m.r,len=hypot(m.toX-m.x,m.toY-m.y);
    c.translate(m.x,m.y);c.rotate(m.angle);
    capsule(c,len,r);
    if(high){
      // The submerged dark edge and one bright line remain readable through crits.
      c.strokeStyle='#41202edb';c.lineWidth=5;c.stroke();
      c.strokeStyle=burst?paper:'#ffb080';c.lineWidth=2.8;c.stroke();
      // The two notches show a second windup is coming. The last sweep
      // leaves one bright point. Position on the outer rail, not the player.
      if(m.fold&&!burst){
        const mark=m.fold===1?amber:paper;
        for(const d of [-1,1])for(let i=0;i<3-m.fold;i++){
          const x=len*.5+(m.fold===1?i*34-17:0),y=d*(r-10);
          poly(c,[x-19,y-13,x+20,y,x-19,y+13,x-8,y],mark,ink,3)
        }
      }
      return
    }
    const grad=c.createLinearGradient(0,-r,0,r);
    grad.addColorStop(0,'#d32925ba');grad.addColorStop(.47,'#c5022366');
    grad.addColorStop(1,'#ff583dbc');c.fillStyle=grad;c.fill();c.clip();
    c.fillStyle='#ffbc5544';c.fillRect(-r,-r,(len+r*2)*k,2*r);
    const shift=v.lowMotion?0:48*k;
    for(let x=-2*r+shift;x<len+r;x+=52){
      drawEdge(c,[x-30,-r+14,x+4,0,x-30,r-14],'#99182d7c',8);
      drawEdge(c,[x-30,-r+14,x+4,0,x-30,r-14],'#ffd7a095',3)
    }
    for(const d of [-1,1]){
      drawEdge(c,[-r,d*(r-9),len+r,d*(r-9)],dark,5);
      drawEdge(c,[-r,d*(r-9),-r+(len+2*r)*k,d*(r-9)],'#fff7a6',5)
    }
    if(!burst){
      for(let x=max(97,len*.25);x<len+53;x+=119)
        poly(c,[x-27,-30,x+19,0,x-27,30,x-13,0],paper,dark,3)
    }else{
      for(let i=0;i<35;i++){
        const x=(i*.713%1)*(len+2*r)-r,y=sin(i*4.7)*r;
        poly(c,[x-47,y,x+39,y-6,x+20,y],i%2?paper:'#fc9142')
      }
    }
  }
  function crest(c,x,y,w,a,t){
    const points=[];
    for(let j=0;j<=48;j++){
      const dx=w*j/48;
      points.push(x+dx,y+a*(sin(dx*.035+t)+.38*sin(dx*.085-t*.5)))
    }
    drawEdge(c,points,'#75162abb',14);
    drawEdge(c,points,'#ff8243',9);
    drawEdge(c,points,paper,4)
  }
  // The same locked seam supplies both the edges and the dry water inside.
  // Twin fish swim clockwise around a reflected lantern, rather than
  // marking a third target to collect. Keep the glyph below the actors.
  function mirror(v,q,top,bottom,k,high){
    const c=v.c,t=v.lowMotion?0:k;
    c.save();c.translate(q.x,0);
    if(!high){
      const glass=c.createLinearGradient(-q.r,0,q.r,0);
      glass.addColorStop(0,'#83ffe386');glass.addColorStop(.08,'#007c85c7');
      glass.addColorStop(.5,'#015c74c4');glass.addColorStop(.92,'#007c85c7');
      glass.addColorStop(1,'#83ffe386');
      c.fillStyle=glass;c.fillRect(-q.r,top,q.r*2,bottom-top);
      const h=bottom-top-28;
      for(let j=0;j<31;j++){
        const y=top+14+(j*79+t*h*.76)%h,x=sin(j*12+t*5)*q.r*.68;
        drawEdge(c,[x-9-j%5,y,x,y+2,x+6+j%8,y],j%3?'#95fff466':'#c7ffeab8',1.8)
      }
      for(const sign of [-1,1]){
        c.save();c.translate(0,sign<0?top+70:bottom-70);
        ellipse(c,0,0,44,44,'#003d5961',mint,1.8);
        c.rotate(t*1.8+sign*.4);
        for(let i=0;i<2;i++){
          c.rotate(PI);
          path(c,'M-25 -19 Q-30 -25 -17 -31 Q-4 -35 11 -19 L27 -23 L21 -13 L24 -3 L10 -15 Q-8 -6 -25 -19Z',
            i?mint:paper,ink,2.1);
          path(c,'M-11 -29 Q-8 -21 -13 -14',null,'#287c82',1.5);
          ellipse(c,-18,-23,2,2,ink)
        }
        star(c,0,0,9,amber);star(c,0,0,5,paper);c.restore()
      }
    }
    for(const sign of [-1,1]){
      const x=q.r*sign;
      drawEdge(c,[x,top,x,bottom],ink,high?6:10);
      drawEdge(c,[x,top,x,bottom],mint,high?3:7);
      if(high)for(let y=top+32;y<bottom-10;y+=90){
        poly(c,[x,y-9,x+7,y,x,y+9,x-7,y],paper,ink,2)
      }
    }
    c.restore()
  }
  function wall(v,m,k,burst,high){
    const c=v.c,box=BayTrial.cfg;
    // Exchange the world axes locally. The mirror and its highlight use
    // the same locked coordinates as the hit test, including low motion.
    const side=m.horizontal;
    if(side){c.save();c.transform(0,1,1,0,0,0)}
    const left=side?box.top:box.left,right=side?box.bottom:box.right;
    const top=side?box.left:box.top,bottom=side?box.right:box.bottom;
    const center=side?m.y:m.x,h=bottom-top,sw=m.r,lo=center-sw,hi=center+sw;
    const t=v.lowMotion?0:k*4,front=top+h*k;
    // Keep the red sweep out of both corridors, including the final splash.
    const q=side&&m.mirror?{x:m.mirror.y,r:m.mirror.r}:m.mirror,L=left-110,R=right+110;
    if(q)mirror(v,q,top,bottom,k,high);
    if(!high){
      c.fillStyle='#0d777961';c.fillRect(lo,top,2*sw,h);
      const danger=!q?[[L,lo],[hi,R]]:q.x<lo?
        [[L,q.x-q.r],[q.x+q.r,lo],[hi,R]]:[[L,lo],[hi,q.x-q.r],[q.x+q.r,R]];
      for(const [a,b] of danger){
        const w=b-a;
        c.save();c.beginPath();c.rect(a,top,w,h);c.clip();
        const g=c.createLinearGradient(0,top,0,bottom);
        g.addColorStop(0,'#94192c8f');g.addColorStop(.4,'#d623326c');g.addColorStop(.84,'#c44c376a');g.addColorStop(1,'#e5894877');
        c.fillStyle=g;c.fillRect(a,top,w,h);
        const sea=c.createLinearGradient(0,front-114,0,front+15);
        sea.addColorStop(0,'#72213600');sea.addColorStop(.72,'#9e1c28a6');sea.addColorStop(1,'#ff984916');
        c.fillStyle=sea;c.fillRect(a,front-114,w,130);
        for(let n=0;n<w*.14;n++){
          const x=a+(n*.683%1)*w,y=top+(n*323+t*21)%h;
          ellipse(c,x,y,5+n%26,1+n%2,n%3?'#ffddab36':'#fff6cb69')
        }
        crest(c,a,front-7,w,9,t);
        for(let n=0;n<w/9;n++){
          const x=a+(n*.631%1)*w,y=front-8-sin(n*7.3+t)*14;
          if(n%4===0){
            const r=16+14*sin(n*1.48+t);
            poly(c,[x-8,y,x+6,y-r,x+1,y-5,x+8,y-2],n%3?'#ffd688':'#fff9ee')
          }
          ellipse(c,x,y-4,1.6+n%4,2+n%4,paper)
        }
        if(burst)for(let i=0;i<w/38;i++){
          const x=a+i*38,y=top+27+(i*75)%h;
          poly(c,[x,y,x+26,y-45,x+13,y+25],'#fff2cca6')
        }
        c.restore()
      }
    }
    for(const sign of [-1,1]){
      const x=center+sw*sign;
      drawEdge(c,[x,top,x,bottom],ink,high?6:10);
      drawEdge(c,[x,top,x,bottom],mint,high?3:7);
      if(high){
        for(let y=top+28;y<=bottom-10;y+=91){
          const a=x+sign*24;
          poly(c,[a,y-13,a-sign*20,y,a,y+13,a-sign*6,y],mint,ink,2)
        }
      }
    }
    if(side)c.restore()
  }
  function buried(v,e,high){
    const c=v.c,t=v.lowMotion?.24:unit(1-e.rest/BayBreaker.cfg.rush.clawRest);
    c.save();c.translate(e.x+e.dir*78,e.y+52);c.scale(e.dir,1);
    if(!high){
      c.save();c.scale(1,.47);
      ellipse(c,0,0,133,86,'#42182d50');
      for(let i=0;i<13;i++){
        c.rotate(2*PI/13);
        const a=92+31*sin(i*745);
        poly(c,[12,-6,52,9,54,-5,a,-11,61,3,59,18,10,10],'#432124',ink,1.8);
        drawEdge(c,[18,3,55,11,55,-1,a,-11],amber,3)
      }
      c.restore()
    }else{
      // A burst of sand at the two buried pincers, followed by two glints.
      const f=unit(t*2.6);
      if(f<1)for(let i=0;i<13;i++){
        const x=-51+(i%2)*79+sin(i*34)*63*f;
        const y=-4-4*f*(1-f)*(27+sin(i*71)*24);
        poly(c,[x-7,y+5,x-2,y-9,x+5,y+4],i%2?amber:paper,'#7b4728',1.5)
      }
      for(const x of [-61,22]){
        const y=x<0?28:-2;
        star(c,x,y,16+4*sin(13*t),amber);star(c,x,y,9,paper)
      }
    }
    c.restore()
  }
  function draw(v,g,high){
    const s=g.trial;
    if(s.wake?.claw){
      if(s.open&&s.breakers?.claw&&g.captains.active)buried(v,g.captains.active,high);
      if(!s.press)return
    }
    const m=s.press||(s.wake?.end>g.time?s.wake:null);
    if(!m)return;
    const c=v.c,burst=!s.press||m.life<=0;
    c.save();
    if(!s.press)c.globalAlpha*=unit((m.end-g.time)/.18);
    if(m.mode==='rush')rush(v,m,BayBreaker.phase(m),burst,high);
    else wall(v,m,BayBreaker.phase(m),burst,high);
    if(high&&s.press){
      const e=g.captains.active,p=g.player;
      if(e&&m.mode==='rush'&&m.travel>0&&!v.lowMotion){
        c.save();c.translate(e.x,e.y);c.rotate(m.angle);
        for(let i=0;i<14;i++){
          const dy=((i*67)%137)-68,dx=-90-92*sin(i*2+4*m.travel);
          poly(c,[dx-73,dy,dx+41,dy+3,dx+56,dy-5],i%3?'#f7f9e5b3':'#68dee4')
        }
        c.restore()
      }
      v.pivot(p)
    }
    c.restore()
  }
  function guide(g){
    const m=g.trial.press;
    const bad=BayBreaker.contains(m,g.player);
    if(m.mode==='rush'){
      if(m.fold===1)return [bad?'巨钳冲锋！红道正对着你。':'躲过冲锋了？将军还没收钳！',bad?hot:amber];
      const readClaw=(g.intel?.mask&4)&&g.captains.active.hp>BayBell.floor(g,g.captains.active);
      if(m.fold===2)return [bad?'冲锋折回来了！留意新的红道。':
        readClaw&&m.firstClear?'冲锋快停了，盯紧钳尖！':'冲锋折回来了，别急着追。',bad?hot:mint];
      if(readClaw)return [bad?'巨钳冲锋！红道两侧还有空隙。':'巨钳冲锋，看看他会不会陷进沙里。',bad?hot:mint];
      return [bad?'巨钳冲锋！他正对着你。':m.pursuit?'又一次冲锋！留意红道。':'巨钳冲锋，别走回红道里。',bad?hot:mint]
    }
    if(m.horizontal)return [bad?'回浪转向了！青色水道也换了方向。':'回浪转向了，脚下的水很平静。',bad?hot:mint];
    if(g.tides?.surge===2&&!m.pursuit)return [bad?'浪涌过来了！找找青色的水道。':'浪头过去了，留意回浪的方向。',bad?hot:mint];
    const label=m.pursuit?'浪又追上来了！':m.echo?'回浪来了！':'巨浪来了！';
    if(m.mirror)return [label+(bad?'鱼群游向了青色水道。':'鱼群也在这里避浪。'),bad?hot:mint];
    return [label+(bad?'留意青线之间的空隙。':'这里的水很平静。'),bad?hot:mint]
  }
  // Local reaction cue. A fresh tap is required even with auto attack enabled.
  function prompt(u,g){
    const a=u.app,v=a.paint,s=g.trial,p=g.player,m=g.captains.tell,b=s.bell;
    if(!b||s.reflection||!g.captains.active)return;
    let label='',tone=mint,w=184,fill=ink,ready=false,time=0;
    const key=a.touch?'点攻击':'J / 左键';
    if(m?.mode==='anchor'){
      const inside=BayCaptains.contains(m,p);
      ready=BayTrial.canBat(g);
      if(ready){
        label=g.tides?(a.held?'松开再按！':a.touch?'现在点一下攻击！':'现在按 J 或点左键！'):
          a.held?'松开再按！':a.touch?'点攻击  防反！':'J / 左键  防反！';
        w=g.tides?(a.touch?266:320):a.touch?220:268;tone=ink;fill='#ffdb59';
        time=unit(m.life/(m.window??BayTrial.cfg.window))
      }else if(m.spent){
        label=inside?'没挡住，出圈！':'等锚落地';w=242;tone=hot
      }else if(inside){
        label=p.dashTime?'闪避中':a.held?'松开普攻':'等金光';tone=amber;
        time=unit((m.maxLife-m.life)/(m.maxLife-(m.window??BayTrial.cfg.window)))
      }else if(m.side&&m.life>.22){
        label=g.tides?'进红圈接锚':'进圈可防反';tone=paper
      }
    }else if(m?.mode==='ring'){
      const inner=hypot(m.x-p.x,m.y-p.y)<m.inner;
      if(inner){label=s.clean?'等浪退':'这里安全';tone=mint}
      else if(s.clean||BayCaptains.contains(m,p)){label='回青圈';tone=mint}
    }else if(!m&&b.pending&&s.open){
      label=g.tides&&a.held?'松开再按！':key+'  反击！';ready=true;fill=mint;tone=ink;w=248
    }else if(!m&&s.open&&s.breakers?.claw){
      label=key+'  反击！';ready=true;fill=amber;tone=ink;w=248;
      time=unit(g.captains.active.rest/BayBreaker.cfg.rush.clawRest)
    }
    if(!label)return;
    const c=u.c,z=v.stage.zoom;
    const x=max(w/2+22,min(1578-w/2,800+(p.x-v.stage.x)*z)),py=450+(p.y-v.stage.y)*z;
    const below=py<343,y=below?py+129:py-182;
    c.save();c.translate(x,y);
    const d=w/2,h=ready?31:24;
    const ends=[-d+14,-h,d-14,-h,d,0,d-14,h,-d+14,h,-d,0];
    poly(c,ends,fill,ink,8);poly(c,ends,null,ready?paper:tone,2.5);
    const dir=below?-1:1;
    poly(c,[-10,dir*h,0,dir*(h+10),10,dir*h],ready?fill:tone,ink,2);
    if(time)drawEdge(c,[-d+15,h-4,-d+15+(w-30)*time,h-4],ready?'#c04e1f':tone,4);
    if(ready)for(const sign of [-1,1]){
      star(c,sign*(d+10),0,15,amber);star(c,sign*(d+10),0,6,paper)
    }
    u.text(label,0,-1,ready?32:26,tone,ready?'#fff4ba':ink,ready?1:2,w-30);
    c.restore()
  }
  function lesson(hit){
    if(hit?.includes('冲锋'))return '将军冲锋时跑得飞快，可沙滩上的钳印却笔直得很。';
    if(hit?.includes('浪')||hit?.includes('断潮'))return '浪头里有道青光，那儿的水很平静。浪一转向，它也跟着挪了。';
    if(hit?.includes('裂潮')||hit?.includes('十字'))return '脚下的十字才淡下去，另一道就斜着压了过来。';
    if(hit?.includes('返潮'))return '锚砸出来的浪往外推，偏偏是锚落下的地方最平静。';
    return '接锚得先松开普攻。红圈里闪过金光的那一刻，再点一下试试。'
  }
  function event(v,e){
    if(e.type==='breakerLock')SFX.play(e.mode==='rush'?'pincer':'rise',.97,(e.x-1600)/920);
    else if(e.type==='breakerStrike'){
      const rush=e.mode==='rush';
      SFX.play(rush?'crush':'surf',.9,(e.x-1600)/920);
      v.kick(rush?5:4,rush?0:PI/2,0)
    }
  }
  globalThis.BayBreakerFX=Object.freeze({draw,guide,prompt,event,lesson});
})();
