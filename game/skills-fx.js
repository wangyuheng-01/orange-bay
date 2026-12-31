// 这里全部使用世界坐标。提示圈、投射物与持续状态均读取模拟层的半径和剩余时间。
(() => {
  'use strict';
  const {PI,sin,cos,min,max,abs}=Math, TAU=2*PI;
  const {ellipse,star,glow,poly,path,unit,out}=BayDraw;
  const gold='#fff7b3', mint='#81ffbc', ice='#9df8ff';
  function arc(c,r,col,w,start=0,end=TAU) {
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,max(0,r),start,end);c.stroke();
  }
  function pool(c,r,inner,outer){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,inner);g.addColorStop(.78,outer);g.addColorStop(1,inner);
    ellipse(c,0,0,r,r,g);
  }
  function crystal(c,x,y,a,w,h,jade=false){
    c.save();c.translate(x,y);c.rotate(a);
    poly(c,[0,-h,w,-h*.25,w*.43,0,-w*.53,0,-w,-h*.17],jade?'#19c091':'#249ee8','#eaffff',2);
    poly(c,[0,-h,-w,-h*.17,1,-h*.38],jade?mint:ice);
    poly(c,[0,-h,w,-h*.25,1,-h*.38],'#ffffef');
    poly(c,[-w,-h*.17,1,-h*.38,0,0,-w*.53,0],jade?'#45f9ae':'#5edafa');
    c.restore();
  }
  function snowflake(c,x,y,size){
    c.save();c.translate(x,y);c.scale(size/12,size/12);c.beginPath();
    for(let j=0;j<6;j++){
      c.rotate(PI/3);c.moveTo(0,0);c.lineTo(0,12);
      c.moveTo(-3,8);c.lineTo(0,5);c.lineTo(3,8)
    }
    c.lineWidth=4;c.strokeStyle='#0966bb';c.stroke();c.lineWidth=2.3;c.strokeStyle='#f2ffff';c.stroke();c.restore()
  }
  function kernel(c,x,y,angle,sz){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(sz,sz);
    path(c,'M -10 2 C -18 -6 -10 -14 -4 -11 C 1 -21 13 -13 10 -5 C 22 1 11 10 6 7 C 3 17 -10 13 -10 2Z','#ffca54','#8f440d',2.6);
    ellipse(c,2,-7,6,6,'#fffedb');ellipse(c,-6,-4,5,5,'#fff5bf');ellipse(c,7,1,5,4,'#fff9bf');
    path(c,'M -4 4 Q 1 -2 5 4 Q 0 11 -4 4','#bd5914');c.restore()
  }
  function plus(c,x,y,w){
    c.save();c.translate(x,y);c.scale(w/12,w/12);
    poly(c,[-4,-12,4,-12,4,-4,12,-4,12,4,4,4,4,12,-4,12,-4,4,-12,4,-12,-4,-4,-4],'#e2ff9e','#008451',2.6);
    c.restore()
  }

  // 短时爆发由 paint.items 管理，因此跟随顿帧和暂停一起冻结。
  function event(v,e,sim){
    const p=sim.player;
    const fx=(life,data)=>v.effect('skill',e,life,{kind:e.type,r:e.r,...data});
    const ring=(r,col,t=.39,at=e)=>v.effect('ring',at,t,{r,col});
    const play=(s=1)=>SFX.play(e.type,s,(e.x-v.stage.x)/880);
    switch(e.type){
      case 'haste':play();ring(130,'#72ffeb');v.burst(e,11,[mint,'#fff',ice],242);break;
      case 'tiger':play();ring(178,'#ff9426');v.burst(e,21,[gold,'#ff7b04','#fff'],345);v.kick(7,PI/2);break;
      case 'guard':play();ring(154,'#12d884');v.burst(e,14,[mint,'#fff','#02af83']);break;
      case 'reflect':
        play();ring(e.r,'#45e99d');fx(.31);v.kick(5,e.angle,.025);break;
      case 'blink':{
        const dest={x:e.toX,y:e.toY};
        play();ring(90,'#b79dff',.3);ring(e.r||110,ice,.31,dest);
        v.burst(dest,18,['#f8fcff','#a881ff',ice],310);
        fx(.32,{dx:e.toX-e.x,dy:e.toY-e.y,charged:!!sim.ranks.blink});break;
      }
      case 'charge':play();break;
      case 'charged':play();ring(124,'#e3ffff',.26);v.burst(e,13,['#fff',ice]);break;
      case 'icequake':case 'frost':{
        const power=e.type==='frost'?.42:unit(e.progress);
        play(.79+.32*power);v.kick(6+power*8,PI/2,.028+power*.04);
        ring(e.r,ice,.48);v.burst(e,16,[ice,'#fff','#36c4ff'],410);
        fx(.62,{power});break;
      }
      case 'comet':play();break;
      case 'meteor':
        play();ring(e.r,'#ff9742',.36);fx(.38);
        v.kick(7,PI/2);v.burst(e,11,['#ff5033',gold,'#ff9010'],330);break;
      case 'garden':play();ring(e.r,mint,.62);break;
      case 'pop':
        play();fx(.57);ring(e.r,'#ffd240',.36);v.kick(5,e.angle);break;
      case 'echo':play();ring(74,'#c8a4ff',.26);break;
      // 下面仅添加特效，基础技能与伤害反馈仍交给 BayPaint。
      case 'orange':fx(.51);return false;
      case 'hit':
        if(p.tiger>0&&e.combo===3)fx(.236,{kind:'claw'});
        return false;
      default:return false;
    }
    return true;
  }

  function spirit(v,p,tiger){
    const c=v.c, t=v.t, left=tiger?p.tiger:p.guard, age=(tiger?4:5)-left;
    const col=tiger?'#ffa41b':'#19d185';
    c.save();c.translate(p.x,p.y+54);
    c.globalAlpha=unit(left*5);
    c.save();c.scale(1,.31);glow(c,0,0,183,col+'cf');
    arc(c,116,col,9);
    for(let i=0;i<3;i++){
      const a=t*3+i*TAU/3;arc(c,116,gold,5,a,a+1.35);
    }
    c.restore();
    // Keep the face of the phantom above the otter. Lean it sideways near the north shore.
    const edge=unit((v.stage.y-390+241-p.y)/175);
    const w=(tiger?325:273)*(1-.23*edge)*(.82+.18*out(unit(age*6))+.088*Math.exp(-age*4)+.019*sin(t*5));
    const dx=(v.stage.x>p.x?1:-1)*edge*151, dy=4*sin(t*4)+edge*50;
    c.globalAlpha*=.7+.13*Math.exp(-age*3)+.04*sin(t*7);
    const side=v.a.spirits.height;
    c.drawImage(v.a.spirits,tiger?0:side,0,side,side,dx-w/2,dy-w,w,w);
    for(let j=0;j<15;j++){
      const f=(j*.613+t*.77)%1, x=(j%2?1:-1)*(93+27*sin(j*9.8+f*3));
      star(c,x,-f*174,3+5*sin(f*PI),tiger?gold:mint)
    }
    c.restore()
  }
  function haste(v,p){
    const c=v.c,t=v.t,a=v.facing,run=v.run;
    c.save();c.translate(p.x,p.y+51);c.globalAlpha=unit(p.haste*5);
    c.save();c.scale(1,.33);
    for(let j=0;j<3;j++){
      const b=t*8+j*TAU/3;
      arc(c,85,'#04b6ac',12,b,b+1.46);arc(c,87,'#c5ffff',6,b,b+1.55);
    }
    c.restore();
    if(run){
      c.translate(0,-43);c.rotate(a);
      for(let j=0;j<8;j++){
        const f=(t*2.8+j*.37)%1,x=-f*143-25,y=(j%2?1:-1)*(23+6*j);
        poly(c,[x,y,x-112,y+6,x-14,y+9],j%3?'#9bfff1be':'#fffbd0');
      }
    }
    c.restore()
  }
  function target(c,o,t){
    const r=o.r,u=unit(1-o.life/o.maxLife), fiery=o.type==='meteor';
    c.save();c.translate(o.x,o.y);c.globalAlpha=.58+.35*u;
    ellipse(c,0,0,r,r,fiery?'#ff7e1733':'#ffc62441');
    arc(c,r,fiery?'#f17808':'#ffad0c',5);arc(c,r,gold,2);
    arc(c,r*(1-u),gold,3);
    for(let j=0;j<4;j++){
      const a=t*2.7+j*PI/2;arc(c,r-7,'#fffae5',4,a,a+.68);
    }
    c.restore()
  }
  function garden(c,o,t){
    const r=o.r,age=o.maxLife-o.life;
    c.save();c.translate(o.x,o.y);c.globalAlpha=unit(min(age*5,o.life*3));
    pool(c,r,'#49ffd832','#00b36d88');arc(c,r,'#009861',7);arc(c,r,'#d9ff8c',4);
    arc(c,r-13,'#ecffb9',2);
    for(let j=0;j<8;j++){
      const a=j*TAU/8+t*.32, x=cos(a)*(r-6),y=sin(a)*(r-6);
      c.save();c.translate(x,y);c.rotate(a+t*.82);
      for(let k=0;k<5;k++){c.rotate(TAU/5);ellipse(c,0,-9,6,9,'#fffceb')}
      ellipse(c,0,0,7,7,'#ffbd19');c.restore();
      const f=(j*.413+t*.68)%1;
      plus(c,x*(.45+sin(j)*.31),y*.63+25-85*f,15*sin(f*PI));
    }
    c.restore()
  }
  function charging(c,p,t){
    const r=p.chargeRadius,q=unit(p.chargeProgress),full=q>=.999;
    c.save();c.translate(p.x,p.y);
    pool(c,r,'#0cb6e419','#188edf64');
    arc(c,r,'#0873b6',7);arc(c,r,ice,4);
    arc(c,r-11,'#fff',4,-PI/2,-PI/2+q*TAU);
    for(let j=0;j<12;j++){
      const a=j*PI/6+t*.47, d=r-23;
      if(j%2===0)snowflake(c,cos(a)*d,sin(a)*d,12+q*7);
      else star(c,cos(a)*d,sin(a)*d,9+q*6);
      const f=(t*1.18+j*.381)%1, s=65+(r-65)*(1-f);
      c.save();c.rotate(-t*.78+j*PI/6);
      poly(c,[s-10,0,s+4,-4,s+4+34*sin(f*PI),0,s+4,4],full?'#fff':'#a7f9ff');c.restore()
    }
    if(full)arc(c,r+7+sin(13*t)*4,'#fff',3);
    c.restore()
  }

  function floor(v,sim){
    const c=v.c,p=sim.player,t=v.t;
    for(const o of sim.objects){
      if(o.type==='garden')garden(c,o,t);
      if(o.type==='meteor'||o.type==='popcorn')target(c,o,t)
    }
    if(p.charging)charging(c,p,t);
    if(p.haste>0)haste(v,p);
    if(p.tiger>0||p.guard>0)spirit(v,p,p.tiger>0)
  }
  function top(v,sim){
    const c=v.c,p=sim.player,t=v.t;
    if(p.guard>0){
      const r=104+sin(t*5)*2;
      c.save();c.translate(p.x,p.y-15);
      c.globalAlpha=unit(p.guard*4);
      arc(c,r,'#9bffd2be',3);
      arc(c,r-5,'#efffc9',6,3.62,4.23);arc(c,r-4,'#efffc9',3,1.04,1.83);
      star(c,-.78*r,-.61*r,11,'#fff');star(c,.75*r,.65*r,7,'#fff');
      c.translate(0,17);c.scale(1,.7);
      arc(c,113,'#00553b',8,.68,PI-.68);
      arc(c,113,mint,5,.68,.68+(PI-1.36)*unit(p.guardHp/(35+sim.ranks.guard*9)));
      c.restore()
    }
    if(p.charging){
      const q=p.chargeProgress;
      c.save();c.translate(p.x,p.y+25);c.globalAlpha=.65+.28*q;
      for(let j=0;j<6;j++){
        const x=(j%2?1:-1)*(52+12*(j%3));
        crystal(c,x,30,Math.sign(x)*.35,12,24+q*(30+5*j)+6*sin(t*7+j));
      }
      c.restore()
    }
    for(const e of sim.enemies){
      if(!(e.freeze>0||e.slow>0))continue;
      const r=e.r;
      c.save();c.translate(e.x,e.y);
      c.globalAlpha=unit(max(e.freeze,e.slow)*6);
      if(e.freeze>0){
        poly(c,[-1.46*r,0,-.87*r,-r*1.37,r*.64,-r*1.44,1.39*r,-r*.54,r*1.27,r*.78,0,r,-r*1.19,r*.8],'#4bd7ff60','#d9ffff',3);
        for(let j=-1;j<=1;j++)crystal(c,j*r*.86,r*.91,j*.42,r*.36,r*(j?.86:.48));
        snowflake(c,0,-r*1.05,18)
      }else{
        c.translate(0,r*.82);c.scale(1,.38);arc(c,r*1.24,ice,7);
        for(let j=0;j<3;j++){
          const a=j*TAU/3+t;arc(c,r*1.24,'#fff',4,a,a+1);
        }
      }
      c.restore()
    }
  }
  function object(v,o){
    const c=v.c;
    if(o.type==='garden')return true;
    if(o.type==='meteor'){
      // 落点在最后 0.32 秒锁定，陨石此时才冲出屏幕上沿。
      if(o.life>.32)return true;
      const h=o.life*1920;
      c.save();c.translate(o.x+h*.36,o.y-h);c.rotate(.346);
      const trail=c.createLinearGradient(0,0,0,-235);
      trail.addColorStop(0,'#ff4714');trail.addColorStop(.53,'#ffa411cc');trail.addColorStop(1,'#ffce3c00');
      poly(c,[-38,-1,-45,-164,-18,-98,-6,-238,12,-86,33,-176,38,6],trail);
      poly(c,[-32,4,-17,-108,1,-52,21,-125,34,8],gold);
      glow(c,0,0,77,'#ff8009');c.rotate(v.t*9);
      const g=c.createRadialGradient(-12,9,0,0,0,35);
      g.addColorStop(0,'#ffffcd');g.addColorStop(.53,'#ffc72a');g.addColorStop(1,'#eb4416');
      ellipse(c,0,0,34,34,g);arc(c,34,'#fffec1',4);star(c,-11,10,20,'#fff');c.restore();
      return true
    }
    if(o.type==='popcorn'){
      const t=unit(1-o.life/o.maxLife);
      c.save();c.translate(o.x,o.y-45*sin(PI*t));
      ellipse(c,0,45*sin(PI*t)+5,26,8,'#612c1238');
      glow(c,0,0,65,'#ffcf40dc');kernel(c,0,0,v.t*6,1.7+sin(PI*t)*.76);c.restore();
      return true
    }
    if(o.type==='echo'){
      const d=unit(min(o.life,o.maxLife-o.life)*11);
      c.save();c.translate(o.x,o.y);
      c.save();c.rotate(o.angle);c.globalAlpha=.79*d;
      poly(c,[-153,0,-45,-57,63,-12,76,20,-41,52],'#5744d5a5');
      arc(c,77,'#c39cff',16,-1.35,1.35);
      arc(c,84,'#fcfbff',4,-1.29,1.29);
      for(let n=0;n<6;n++){
        const f=(n*.313+v.t*2)%1;
        star(c,-147*f,(n%2?-1:1)*42,12*(1-f),'#f0f1ff');
      }
      c.restore();
      const back=sin(o.angle)<-.43;
      c.globalAlpha=.25*d;
      v.heroPose(back?4:1,-cos(o.angle)*48,-sin(o.angle)*48,o.dir,o.angle,137);
      c.globalAlpha=.79*d;
      v.heroPose(back?5:3,0,0,o.dir,o.angle,141);
      c.restore();return true
    }
    return false
  }

  function particle(v,i){
    if(i.type!=='skill')return false;
    const c=v.c,u=unit(i.t/i.life),q=1-u,w=out(u),r=i.r;
    c.save();c.translate(i.x,i.y);c.globalAlpha=unit(q*2);
    switch(i.kind){
      case 'claw':
        c.rotate(i.angle+.82);
        for(let j=-1;j<=1;j++){
          const x=19*j,d=(78-abs(j)*14)*out(min(1,4*u));
          poly(c,[x-12,-d,x+9,-2,x+13,d,x-2,4],'#ff920f','#fff2b8',2);
        }
        break;
      case 'blink':{
        const d=Math.hypot(i.dx,i.dy);
        c.rotate(Math.atan2(i.dy,i.dx));c.globalAlpha=.86*q;
        for(let j=-2;j<=2;j++){
          const y=22*j;
          poly(c,[0,y+2,d*.24,y-5,d,y,d*.43,y+5],j%2?'#b480ff':'#daffff');
          star(c,(.2+.13*j+w*.31)*d,y,9,'#fff')
        }
        if(i.charged){
          c.translate(d,0);
          for(let j=0;j<6;j++){
            c.rotate(PI/3);
            poly(c,[51,0,122,-22,102,-2,155,-11,80,15,95,-3],'#ad99ff','#fbf8ff',2);
          }
        }
        break;
      }
      case 'frost':case 'icequake':case 'reflect':{
        const jade=i.kind==='reflect',slam=i.kind==='icequake',power=i.power||.32;
        const n=jade?14:slam?20:12,d=r*(.36+.64*out(min(1,u*2)));
        for(let j=0;j<n;j++){
          const a=TAU*j/n,h=(jade?53:28+54*power)*(1+.25*sin(j*7.3))*sin(PI*u)**.55;
          crystal(c,cos(a)*(d-h*.53),sin(a)*(d-h*.53),a+PI/2,h*.235,h,jade);
          if(!slam&&!jade&&j%2===0)snowflake(c,cos(a+.21)*d,sin(a+.21)*d,16*q);
          else star(c,cos(a+.12)*(d+9),sin(a+.12)*(d+9),10*q,jade?mint:'#fff');
        }
        break;
      }
      case 'meteor':
        glow(c,0,0,172*q,'#fff481e8');
        for(let j=0;j<12;j++){
          c.rotate(PI/6);
          const d=(j%2?.78:1)*r*w;
          poly(c,[d*.74,0,d,-15*q,d+33*q,0,d,12*q],j%2?'#ff6931':'#ffbc13',gold,2)
        }
        break;
      case 'pop':case 'orange':
        for(let j=0;j<11;j++){
          const a=TAU*j/11,d=(.72+.28*sin(j*4.38))*r*w;
          const x=cos(a)*d,y=sin(a)*d-61*sin(PI*u)*(j%3)*.5;
          if(i.kind==='pop')kernel(c,x,y,j+6*u,1.3*unit(q*2.5));
          else{
            c.save();c.translate(x,y);c.rotate(a+u*5);
            // 橘瓣和叶子分开飞出，保留中央的角色轮廓。
            if(j%3===0)path(c,'M -17 0 Q -7 -18 17 -4 Q 6 14 -17 0','#9be842','#407b19',2);
            else{
              path(c,'M -17 0 Q -14 24 5 17 Q 17 13 17 0Z','#ff9c0c','#fffec7',3);
              path(c,'M 0 0 L -9 12 M 0 0 L 5 15 M 0 0 L 12 8',null,'#fff3a5',2);
            }
            c.restore()
          }
        }
        break;
    }
    c.restore();return true
  }
  globalThis.BaySkillFX={event,floor,top,object,particle};
})();
