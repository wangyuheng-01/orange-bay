// The cut and annulus share the same centre, angle, edge and lifetime as impact.
// Keep the fill below actors and a thin, high-contrast rim above all numbers.
(() => {
  'use strict';
  const {PI,sin,cos,min,max}=Math,tau=2*PI;
  const red='#ff5035',ice='#85fff0',gold='#ffe191',ink='#38162b',black='#18313a';
  function event(v,e){
    switch(e.type){
      case 'shoal':SFX.play('wave',.63);break;
      case 'breaker':
        v.effect('ring',e,.34,{r:e.r,col:ice});
        v.effect('fracture',e,.31,{r:e.r});
        v.burst(e,10,[ice,'#fff9dd',gold],340);
        v.kick(6,PI/2,.016);SFX.play('break',.76);break;
      case 'crossLock':SFX.play(e.ring?'warnCircle':'warnLine',1.05);break;
      case 'crossFire':
        v.kick(6,PI/2,.02);SFX.play('slam',.82);break;
      default:return false
    }
    return true;
  }
  function shape(c,m){
    c.beginPath();
    if(m.ring){
      c.arc(0,0,m.outer,0,tau);
      c.moveTo(m.inner,0);c.arc(0,0,m.inner,0,tau,true)
    }else c.rect(-m.reach,-m.width,m.reach*2,m.width*2)
  }
  // Only point through an edge of THIS attack. Other attacks and terrain
  // are not safe by implication. Suppress exits beyond the playable limits.
  function exits(g,m){
    const p=g.player,dx=p.x-m.x,dy=p.y-m.y,pts=[];
    const cross=m.mode==='cross',r=m.outer||m.r,inner=m.inner||0;
    const check=m.mode?BayCaptains:BayFront;
    if(!check.contains(m,p))return pts;
    const add=(x,y,a)=>{
      x+=m.x;y+=m.y;
      if(x>=115&&x<=g.width-115&&y>=165&&y<=g.height-150&&!check.contains(m,{x,y}))
        pts.push({x,y,a,d:Math.hypot(x-p.x,y-p.y)})
    };
    if(r&&!cross){
      const a=Math.atan2(dy,dx);
      if(!inner){
        for(let i=0;i<4;i++)add((r+35)*cos(i*PI/2),(r+35)*sin(i*PI/2),i*PI/2);
      }else{
        add((r+35)*cos(a),(r+35)*sin(a),a);
        add((inner-35)*cos(a),(inner-35)*sin(a),a+PI);
      }
    }else{
      const c=cos(m.a),s=sin(m.a),x=dx*c+dy*s,y=dy*c-dx*s,b=m.width+34;
      const local=(u,v)=>add(u*c-v*s,u*s+v*c,m.a+Math.atan2(v-y,u-x));
      for(const sign of [-1,1]){
        if(cross){
          for(const d of [-1,1])local(sign*max(b,sign*x),d*max(b,d*y));
        }else local(x,sign*b)
      }
    }
    // At the map edge a rotated corner or both perpendicular exits may be
    // inaccessible. Search along legal diagonals without moving the hero.
    if(!pts.length){
      for(let i=0;i<16;i++){
        const a=i*PI/8;
        for(let d=20;d<=350;d+=10){
          if(check.contains(m,{x:p.x+d*cos(a),y:p.y+d*sin(a)}))continue;
          add(dx+(d+31)*cos(a),dy+(d+31)*sin(a),a);break
        }
      }
    }
    pts.sort((a,b)=>a.d-b.d);
    return pts.filter((q,i)=>!i||q.d<=pts[0].d+68).slice(0,4)
  }
  function guide(v,g,m){
    const c=v.c;
    for(const q of exits(g,m)){
      c.save();c.translate(q.x,q.y);c.rotate(q.a);c.lineJoin='round';
      const k=1+.11*sin((1-m.life/m.maxLife)*PI*3);c.scale(k,k);
      // Two swept fins sit just beyond the fixed boundary.
      const vane=[-10,-14,14,0,-10,14,-4,0];
      BayDraw.poly(c,vane,'#38ddcc','#113044',6);
      BayDraw.poly(c,vane,null,'#effff6',2);
      BayDraw.poly(c,[-8,-12,12,0,-3,0],'#cafde6');
      c.restore()
    }
  }
  // The original fixed-step path is already clipped. Draw the lip of a
  // breaking wave on its inside, keeping the middle readable for contact.
  function wash(c,m,k,frozen,age){
    const hit=age!=null,r=m.r||m.outer,w=m.width,inner=m.inner||0;
    const cross=m.mode==='cross',circular=r&&!cross;
    const edge=frozen?'#46dfec':hit?'#ffc03c':m.echo?'#ff762a':'#ff402e';
    c.fillStyle=frozen?'#07497650':hit?'#ffc15525':'#8d062a3c';
    const span=m.reach||r;
    c.fillRect(-span,-span,2*span,2*span);
    c.globalAlpha*=hit?.8:.73+.24*k;
    if(circular){
      const fill=c.createRadialGradient(0,0,inner,0,0,r);
      fill.addColorStop(0,edge+(inner?'b0':'18'));fill.addColorStop(.2,edge+'11');
      fill.addColorStop(.7,edge+'10');fill.addColorStop(1,edge+'e0');
      c.fillStyle=fill;c.fillRect(-r,-r,r*2,r*2);
      c.rotate(k*.59);
      const count=r>200?16:8;
      for(let i=0;i<count;i++){
        c.rotate(tau/count);
        c.beginPath();c.arc(0,0,r-14,0,4.6/count);
        c.quadraticCurveTo(r-41,r*.93/count,r-14,0);
        c.fillStyle='#ffdba69b';c.fill();
      }
      const edgeR=hit?inner+(r-inner)*age:r-(r-inner)*k;
      c.beginPath();c.arc(0,0,max(.1,edgeR),0,tau);
      c.lineWidth=hit?22:4;c.strokeStyle=hit?'#fff6c2':'#fff1bbbb';c.stroke();
    }else{
      const grad=c.createLinearGradient(0,-w,0,w);
      for(const t of [0,.23,.77,1])grad.addColorStop(t,edge+(t===0||t===1?'ef':'00'));
      for(let i=0;i<(cross?4:2);i++){
        c.save();c.rotate(i*(cross?PI/2:PI));
        const start=cross?w:0;
        c.fillStyle=grad;c.fillRect(start,-w,span-start,w*2);
        for(const side of [-1,1]){
          c.save();c.scale(1,side);c.translate(0,w);
          for(let j=0;j<4;j++){
            const x=start+(span-start)*j/4;
            const y=-15-5*sin(j*2+k*5);
            c.beginPath();c.moveTo(x,0);
            c.bezierCurveTo(x+57,y-12,x+59,-3,x+131,y);
            c.quadraticCurveTo(x+92,-4,x+106,-3);c.lineTo(x+140,0);
            c.fillStyle='#ffe89fac';c.fill();
          }
          c.restore()
        }
        if(hit){
          c.beginPath();c.moveTo(0,-25*(1-age));c.lineTo(span,0);c.lineTo(0,25*(1-age));
          c.fillStyle='#fff7b0';c.fill();
        }
        c.restore()
      }
    }
  }
  function line(c,x,y,X,Y,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function zone(v,m,high,age){
    const c=v.c,hit=age!=null,frost=m.owner.freeze>0;
    const progress=hit?1:1-m.life/m.maxLife;
    const tone=frost?ice:hit?'#fff7ba':red;
    c.save();c.translate(m.x,m.y);c.rotate(m.a);c.lineJoin='round';
    if(hit)c.globalAlpha*=max(0,1-age);
    shape(c,m);
    if(!high){
      c.clip('evenodd');wash(c,m,progress,frost,age)
    }else{
      for(const [color,width] of [[ink,8],[tone,5],['#ffefb8',1.4]]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke()
      }
      if(!hit&&m.ring){
        for(const r of [m.inner+10,m.outer-10]){
          c.beginPath();c.arc(0,0,r,-PI/2,-PI/2+tau*progress);
          c.lineWidth=5;c.strokeStyle=frost?ice:gold;c.stroke()
        }
      }else if(!hit){
        for(const d of [-1,1]){
          const y=d*(m.width-10),x=m.reach*progress;
          line(c,-x,y,x,y,frost?ice:gold,5)
        }
      }
    }
    c.restore()
  }
  function draw(v,g,high){
    const s=g.front;
    if(!s)return;
    if(s.after&&(!high||!s.tell))zone(v,s.after,high,1-(s.after.end-g.time)/.2);
    if(s.tell){
      zone(v,s.tell,high);
      if(high&&BayFront.contains(s.tell,g.player)){guide(v,g,s.tell);v.pivot(g.player)}
    }
    if(!high)return;
    const {poly}=BayDraw,c=v.c;
    for(const e of g.enemies){
      if(!e.hunter||e.type==='boss'||!v.visible(e))continue;
      c.save();c.translate(e.x,e.y-e.r*2.1-30);
      poly(c,[-21,-10,-7,-5,0,-18,7,-5,21,-10,15,5,-15,5],e.rest?ice:'#b4232d',ink,5);
      poly(c,[-21,-10,-7,-5,0,-18,7,-5,21,-10,15,5,-15,5],null,gold,2.5);
      c.restore()
    }
  }
  // Recessed star sockets on the experience rail. Same in both renderers.
  function stars(c,g){
    const {stars,litAt}=g.pace,poly=BayDraw.poly;
    for(let i=0;i<BayBalance.pace.every.length;i++){
      const lit=i<stars,age=g.time-litAt;
      c.save();c.translate(310+i*21,77);
      if(lit&&i===stars-1&&age<.46){
        const scale=1+.35*sin(PI*age/.46);
        c.scale(scale,scale);
      }
      const v=[];
      for(let j=0;j<10;j++){
        const a=-PI/2+j*PI/5,r=j%2?5:10;
        v.push(cos(a)*r,sin(a)*r)
      }
      poly(c,v,lit?'#ffbd48':'#0c2b36',lit?'#75421d':'#061e25',3);
      if(lit){
        for(let j=0;j<20;j+=4)poly(c,[0,0,...v.slice(j,j+4)],'#fff7a8');
      }
      poly(c,v,null,lit?'#fff7bb':'#6ea3a2',1.4);
      c.restore()
    }
  }
  function hud(ui,g){
    if(g.pace&&!g.survey){
      stars(ui.c,g);
      if(g.player.xp>=g.player.nextXp&&g.pace.nextPick>g.time)
        ui.text('即将强化',238,78,16,'#fff4ad','#142934',3,105);
    }
    const s=g.front,m=s.tell,c=ui.c;
    if(m){
      const ok=!BayFront.contains(m,g.player),color=ok?ice:gold;
      const x=800,y=g.boss?100:105;
      const prompt=m.owner.freeze>0?'冰封中':ok?'已脱离':m.ring?'冲进内圈或撤出':'向两侧闪开';
      ui.flag(x,y,344,45,ok?'#07474f':'#7c192a');
      ui.text((m.part===2?'又来了！ ':'')+(m.ring?'蚀潮环':'截潮斩')+'   '+prompt,x,y-2,21,color,ink,3,304);
      c.fillStyle=color;c.fillRect(x-143,y+17,286*m.life/m.maxLife,3);
    }
    if(s.until>g.time){
      const remain=s.until-g.time;
      ui.flag(1410,210,303,49,'#104953');
      ui.text('碎浪  '+s.chain+' / '+BayBalance.front.combo+(remain<2?'  ·  浪要退了':'  ·  连杀引爆'),1410,208,19,gold,black,2,273);
      if(s.chain){
        c.fillStyle=ice;
        c.fillRect(1280,227,260*max(0,1-(g.time-s.lastKill)/BayBalance.front.span),4)
      }
    }
  }
  globalThis.BayFrontFx=Object.freeze({draw,event,hud,wash,exits,guide});
})();
