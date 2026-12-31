// The iron anchor and lantern are hand-drawn companions to both render paths.
// All hazard geometry and countdowns come directly from the fixed-step plan.
(() => {
  'use strict';
  const {sin,cos,min,max,abs,PI,hypot}=Math,tau=PI*2;
  const ink='#321c29',gold='#ffc65a',cream='#fff6c3',mint='#88fff4',scarlet='#ff4d35';
  const lerp=(a,b,t)=>a+(b-a)*t;
  function line(c,x,y,X,Y,col,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function arc(c,r,col,w,begin=-PI/2,amount=tau){
    c.beginPath();c.arc(0,0,r,begin,begin+amount);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function enamel(c,y,height,...palette){
    const paint=c.createLinearGradient(0,y,4,y+height);
    palette.forEach((shade,i)=>paint.addColorStop(i/(palette.length-1),shade));
    return paint
  }
  function anchor(c,lit){
    const {poly,path,ellipse,star}=BayDraw,metal=lit?mint:'#81cdd7';
    c.lineJoin='round';
    const body='M-5 -22 H5 L7 12 Q18 8 19 2 L13 3 L25 -11 L30 7 L24 5 Q20 21 0 28 Q-20 21 -24 5 L-30 7 L-25 -11 L-13 3 L-19 2 Q-18 8 -7 12 Z';
    path(c,body,enamel(c,-22,49,'#f4faf9','#35587d','#163a53','#7edced'),ink,5.2);path(c,body,null,metal,1.7);
    path(c,'M-25 -8 L-17 1 L-21 1 Q-17 14 -3 16 L0 24 Q-19 16 -23 3 L-27 5 Z',metal);
    path(c,'M4 -16 V14 L0 18 L-2 -16Z',metal);
    poly(c,[-16,-17,-12,-21,14,-21,16,-14,-13,-13],enamel(c,-22,8,cream,gold,'#b15320'),ink,2.2);
    line(c,-9,-19,11,-19,cream,2);
    ellipse(c,0,-26,10,10,ink);ellipse(c,0,-26,7.5,7.5,gold);
    ellipse(c,0,-26,4,4,'#553130');
    poly(c,[0,-9,7,-2,0,6,-7,-2],enamel(c,-9,14,cream,lit?mint:gold,'#c6792e'),ink,2);
    poly(c,[0,-9,0,-1,-7,-2],cream);
    line(c,6,19,16,13,'#95e8e6',1.4);
    star(c,-21,-4,5,cream)
  }
  function lantern(c,lit){
    const {poly,path,ellipse,glow,star}=BayDraw;
    glow(c,0,0,58,lit?'#fff378ee':'#c28afae0');
    path(c,'M-4 19 L-7 35 L0 31 L5 36 L4 17Z','#ff6c43',ink,2);
    ellipse(c,0,-22,9,10,ink);ellipse(c,0,-22,6,7,gold);ellipse(c,0,-22,3,5,ink);
    const body='M-12 -17 Q-27 -4 -12 17 L12 17 Q27 -4 12 -17Z';
    path(c,body,enamel(c,-17,36,lit?'#e44b24':'#642581',lit?'#ffbe2c':'#cb7cff',lit?'#e4492c':'#59236f'),ink,4);
    path(c,'M-4 -17 Q-21 2 -5 16 H6 Q21 1 4 -17Z',enamel(c,-16,32,lit?'#ff9541':'#9867f5',cream,lit?'#ff9629':'#ce6aff'));
    path(c,'M-12 -11 Q-16 -6 -15 3 M12 -9 Q16 1 11 9',null,lit?'#fff993':'#ffe0ff',1.6);
    path(c,'M-6 -12 L-3 -4 M6 4 L4 12',null,cream,1.5);
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      poly(c,[-17,-17,-10,-22,10,-22,17,-17,15,-13,-15,-13],gold,ink,2.8);
      line(c,-11,-18,9,-18,cream,2.5);c.restore();
    }
    star(c,0,0,11,cream);star(c,0,0,7,lit?'#ff8e37':'#a559d5');star(c,-16,-6,4)
  }
  function crest(c,id,x,y,r,lit){
    c.save();c.translate(x,y);c.lineJoin='round';
    c.scale(r/32,r/32);
    if(id===1)anchor(c,lit);else lantern(c,lit);
    c.restore()
  }
  function gear(v,g,e){
    const c=v.c,p=g.player,t=g.time,m=g.captains.tell;
    const k=m?1-m.life/m.maxLife:0;
    if(!v.visible(e))return;
    c.save();c.translate(e.x,e.y);
    if(e.rest){
      c.save();c.translate(0,e.r*.67);c.scale(1,.31);
      for(let i=0;i<3;i++)arc(c,e.r*1.45,cream,8,i*tau/3+t*1.9,1.6);
      c.restore()
    }
    if(e.captain===1){
      // Dangle on the side opposite the facing claw. Lower into a strike on contact.
      const x=-e.dir*e.r*1.48,y=-e.r*.78+5*sin(t*4)-(m?.mode==='anchor'?sin(k*PI)*56:0);
      if(hypot(p.x-e.x-x,p.y-e.y-y)<108)c.globalAlpha*=.42;
      const a=-e.dir*64,angle=-e.dir*(.28+sin(t*3)*.13);
      const endX=x+40*sin(angle),endY=y-40*cos(angle);
      const links=Math.ceil(hypot(endX-a,endY+16)/10)+2;
      for(let i=0;i<=links;i++){
        const u=i/links;
        c.save();c.translate(lerp(a,endX,u),lerp(-16,endY,u)+sin(u*PI)*11);
        c.rotate(Math.atan2(endY+16+cos(u*PI)*11*PI,endX-a));
        c.scale(1,i%2?.44:.77);
        arc(c,7,ink,5.6);arc(c,7,gold,2.6);arc(c,7,cream,1.2,-PI*.85,1.65);
        c.restore();
      }
      c.translate(x,y);c.rotate(angle);c.scale(1.54,1.54);
      anchor(c,e.rest>0);
    }else{
      for(const d of [-1,1]){
        const x=d*(e.r*1.48+8*cos(t*2)+k*12),y=-e.r*.65+d*11*sin(t*3.8)-k*20;
        c.save();
        if(hypot(p.x-e.x-x,p.y-e.y-y)<110)c.globalAlpha*=.38;
        c.translate(x,y);c.rotate(d*.15*sin(t*4));
        c.scale(1.08,1.08);lantern(c,e.hp<=e.maxHp*.5);c.restore();
      }
    }
    c.restore()
  }
  function shape(c,m){
    c.beginPath();
    if(m.mode==='cross'){
      const w=m.width,r=m.r;
      c.moveTo(-w,-r);c.lineTo(w,-r);c.lineTo(w,-w);c.lineTo(r,-w);
      c.lineTo(r,w);c.lineTo(w,w);c.lineTo(w,r);c.lineTo(-w,r);
      c.lineTo(-w,w);c.lineTo(-r,w);c.lineTo(-r,-w);c.lineTo(-w,-w);c.closePath()
    }else{
      c.arc(0,0,m.r,0,tau);
      if(m.inner){c.moveTo(m.inner,0);c.arc(0,0,m.inner,0,tau,true)}
    }
  }
  function zone(v,m,high,frozen,after){
    const c=v.c,r=m.r,w=m.width,hit=after!=null,cross=m.mode==='cross';
    const k=hit?1:1-m.life/m.maxLife;
    const color=frozen?mint:hit?cream:m.echo?'#ff8360':scarlet;
    c.save();c.translate(m.x,m.y);
    if(cross)c.rotate(m.a);
    c.lineJoin='round';
    if(hit)c.globalAlpha*=max(0,1-after);
    shape(c,m);
    if(!high){
      c.clip('evenodd');
      BayFrontFx.wash(c,m,k,frozen,after);
    }else{
      for(const [stroke,width] of [[ink,9],[color,5.5],[cream,1.5]]){
        c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
      }
      if(!hit&&cross){
        for(let j=0;j<4;j++){
          c.rotate(PI/2);
          for(const sign of [-1,1])line(c,w,(w-11)*sign,lerp(w,r-10,k),(w-11)*sign,gold,5);
        }
      }else if(!hit){
        arc(c,r-10,gold,6,-PI/2,k*tau);
        if(m.inner)arc(c,m.inner-10,mint,5,-PI/2,k*tau);
      }
    }
    c.restore()
  }
  function draw(v,g,high){
    const s=g.captains;
    if(!s)return;
    if(g.breaker&&g.trial&&(g.trial.press||g.trial.wake))BayBreakerFX.draw(v,g,high);
    if(g.trial?.bell&&s.active&&!high)BayBellFX.world(v,g,s.active);
    if(g.trial?.reversal&&s.tell?.mode!=='cross'&&s.after?.mode!=='cross'&&globalThis.BayChainFX)return BayChainFX.draw(v,g,high);
    const e=s.active,m=s.tell;
    if(e&&high)gear(v,g,e);
    if(s.after&&(!high||!m))zone(v,s.after,high,false,1-(s.after.end-g.time)/.19);
    if(m){
      zone(v,m,high,e.freeze>0);
      if(high&&BayCaptains.contains(m,g.player)){BayFrontFx.guide(v,g,m);v.pivot(g.player)}
    }
  }
  function hud(ui,g){
    const s=g.captains;
    if(!s||g.boss)return;
    const {cfg}=BayCaptains,c=ui.c,e=s.active,m=s.tell;
    if(!e){
      if(g.hunt.active||g.encounter?.hostile||g.front.tell)return;
      const since=g.time-s.down[s.won-1];
      const left=s.nextAt-g.time;
      if(since<3){
        ui.flag(1034,40,276,52,'#16474b');
        ui.text(g.survey?'头目败退  ·  +'+BaySurvey.cfg.hunter+' 贝壳':'获胜 · 身法与武器技就绪',1034,40,19,mint,ink,2,229)
      }else if(left<=cfg.headsUp){
        const waiting=BayCaptains.waiting(g);
        ui.flag(1034,40,276,52,'#7b303e');
        crest(c,s.won+1,936,41,19,true);
        ui.text(waiting||cfg[s.won+1].title+(left<2?'到了！':'正在靠近'),1054,40,21,cream,ink,2,179)
      }
      return
    }
    const open=e.rest>0,freeze=e.freeze>0;
    const safe=m&&!BayCaptains.contains(m,g.player);
    const hint=freeze?'冰封中':open?'破绽 · 反击':!m?'接近中':
      m.mode==='ring'?'返潮 · 浪往外涌':m.mode==='anchor'?'沉锚 · 当心脚下':
      m.echo?'折光 · 转向了':'裂潮 · 十字浪';
    const fill=freeze||safe?'#146259':open?'#ffc860':m?'#7a242f':'#18435b';
    ui.gauge(646,24,342,34,e.hp/e.maxHp,e.captain===1?'#bd4033':'#984485','#ffa873');
    crest(c,e.captain,647,40,26,!!m);
    ui.text(e.title+'   '+e.hp+' / '+e.maxHp,816,41,22,cream,ink,3,282);
    const pts=[980,21,1168,21,1151,61,964,61];
    BayDraw.poly(c,pts,fill,ink,4);
    BayDraw.poly(c,pts,null,gold,2);
    ui.text(hint,1066,40,20,open&&!freeze?ink:safe||freeze?mint:cream,ink,open?0:2,151);
    const k=m?m.life/m.maxLife:e.rest/cfg[e.captain].rest;
    if(k>0)line(c,985,55,985+156*min(1,k),55,open?'#934022':gold,3);
  }
  function event(v,e){
    switch(e.type){
      case 'bellToll':SFX.play('bell',1.1);v.burst(e,8,[mint,gold,cream],202);break;
      case 'bellBlock':SFX.play('denBlock',.46);break;
      case 'captainSoon':SFX.play('warnLine',.8);break;
      case 'captainArrive':SFX.play('boss',.71);break;
      case 'captainLock':SFX.play(e.mode==='cross'?'warnLine':'warnCircle',1);break;
      case 'captainStrike':
        v.kick(e.mode==='anchor'?7:4,PI/2,.018);
        SFX.play(e.mode==='cross'?'break':'slam',.85);break;
      case 'captainClear':
        v.burst(e,12,[gold,mint,cream],260);SFX.play('forge',.91);break;
      default:return false
    }
    return true
  }
  globalThis.BayCaptainFx=Object.freeze({draw,hud,event});
})();
