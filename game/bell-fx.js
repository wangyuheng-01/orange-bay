// The broken link, bell clapper and tide echoes share the combat clock.
// Keep the active warnings unobstructed. No simulation writes in this file.
(() => {
  'use strict';
  const {ellipse,path,poly,star,unit}=BayDraw,{PI,sin}=Math;
  const ink='#11202d',gold='#ffd888',light='#fff4ca',sea='#89f9df',rose='#ff9577';
  function bell(c,x,y,lit,motion) {
    c.save();c.translate(x,y);c.rotate(motion);
    ellipse(c,0,-15,5,5,ink,gold,2);
    ellipse(c,0,13,4,5,lit?sea:gold,ink,1.6);
    const body='M-15 10 Q-11 7 -10 -3 Q-9 -13 0 -13 Q9 -13 10 -3 Q11 7 15 10 L15 12 L-15 12 Z';
    path(c,body,lit?'#2b9c9a':'#ad592c',ink,4);
    path(c,body,null,lit?sea:gold,1.7);
    path(c,'M-6 4 Q-6 -9 0 -10 L-2 4 Z',light);
    path(c,'M-12 7 Q0 9 12 7',null,light,2);
    if(lit)star(c,7,-5,5,light);
    c.restore()
  }
  function lock(c,x,closed,live) {
    c.save();c.translate(x,56);
    if(!closed){
      poly(c,[-6,0,0,-7,6,0,0,7],sea,ink,2.5);
      poly(c,[-3,0,0,-4,0,2],light);
    }else{
      const col=live?gold:'#cbad94';
      path(c,'M-7 0 V-6 Q-7 -16 0 -16 Q7 -16 7 -6 V0',null,ink,7);
      path(c,'M-7 0 V-6 Q-7 -16 0 -16 Q7 -16 7 -6 V0',null,col,3);
      path(c,'M-11 -4H11V7L0 13L-11 7Z',col,ink,2.5);
      ellipse(c,0,1,2.7,2.7,ink);path(c,'M0 1V7',null,ink,2.4);
    }
    c.restore()
  }
  function hud(u,g,defaultText,tone){
    const s=g.trial,b=s.bell,e=g.captains.active,c=u.c,m=g.captains.tell;
    const live=BayBell.live(g,e),closed=e.hp<=BayBell.floor(g,e),age=g.time-b.at;
    for(let i=0;i<3;i++)lock(c,534+527*(3-i)/4,i>=b.toll,live&&b.toll===i);
    const swaying=!u.app.lowMotion&&age<.7?sin(age*22)*(.7-age)*.62:0;
    const col=b.toll===3?sea:closed?rose:gold;
    bell(c,1115,54,b.echo||b.toll===3,swaying);
    u.text(['铁链紧绷','铁链松动','只剩一环','铁链尽断'][b.toll],1204,54,22,col,ink,4,132);
    if(!s.reflection&&g.time-g.crossing.at>1.56){
      const answer=(msg,color=gold)=>[msg,color];
      if(s.press)return BayBreakerFX.guide(g);
      if(g.tides){
        const held=u.app.held,first=b.toll===0,retry=s.casts>1;
        if(m?.mode==='anchor'){
          const inside=BayCaptains.contains(m,g.player);
          if(m.spent)return answer(inside?'没接住，快出圈！':'锚还没落地，先别靠近。',rose);
          if(BayTrial.canBat(g))return answer(held?'快松开，再点一下普攻！':'金光亮了，击回铁锚！');
          if(!inside)return answer(first?'松开普攻，红圈里能接住锚。':'锚要落在红圈里了。接，还是躲？',sea);
          if(first&&retry)return answer('松开普攻，金光一闪就把锚打回去！',light);
          if(m.hang&&m.life>BayTrial.cfg.flight)return answer('锚还悬着，松开普攻等金光。',light);
          return answer('松开普攻，留意脚下的金光。',light)
        }
        if(m?.mode==='ring'){
          if(first)return answer('浪来了！青圈里倒是很平静。',rose);
          if(!s.clean)return answer('锚没接住，青圈里还能避浪。',rose);
          return answer('青圈里很平静，等浪退了再出手。',sea)
        }
        if(!m){
          if(s.open&&b.pending&&live)return answer('浪退了！将军露出了破绽。',sea);
          if(first){
            if(s.casts||closed)return answer('铁链挡得住刀剑，挡得住他自己的锚吗？',closed?rose:gold);
            return answer('铁链护住了将军。看，他要甩锚了。',light)
          }
          if(age<1.13&&b.toll===1)return answer('链子断了！留意退潮时的破绽。',sea);
          if(closed)return answer('铁链又绷紧了。浪退时也有机会。',rose);
          if(!s.open&&live)return answer('看准锚落下的地方。',light)
        }
      }
      if(m?.mode==='anchor'){
        if(m.spent)return answer(BayCaptains.contains(m,g.player)?'普攻时机不对    退出红圈躲开锚':'锚落地后，回青圈等浪退',rose);
        const inside=BayCaptains.contains(m,g.player);
        if(BayTrial.canBat(g))return answer((g.intel?.mask&1)&&m.life>BayTrial.cfg.window?'听锚    现在普攻防反！':'金光亮了    现在防反！');
        if(m.hang!==undefined){
          if(!inside)return answer((m.hang?'悬锚 · 长':'悬锚 · 短')+'    进圈防反，或留在圈外',sea);
          return answer(m.hang&&m.life>BayTrial.cfg.flight?'悬锚 · 长    还没出手，松开普攻':'等金光亮起，普攻防反',light)
        }
        if(!inside)return answer('进圈防反，或在圈外躲开锚',sea);
        return answer('留在圈里，松开普攻等金光',light)
      }
      if(m?.mode==='ring'){
        if(!s.clean)return answer('回到青圈躲浪，等下一锚',rose);
        return answer('回青圈，等浪退后再普攻',sea)
      }
      if(m?.mode==='cross')return answer(m.echo?'十字斩转向了！':'十字斩！留意脚下的红线。',BayCaptains.contains(m,g.player)?rose:sea);
      if(!m){
        if(s.open&&s.breakers?.claw)return answer('钳子陷进沙里了，普攻反击！',gold);
        if(age<1.13)return answer(b.toll===3?'铁链全断了，趁现在进攻！':'打断一条铁链，追击！',sea);
        if(s.open&&b.pending&&live)return answer('浪退了，普攻打断铁链！');
        if(closed)return answer('铁链挡住了伤害    等投锚时防反',rose);
        if(g.trial.stagger>0)return answer('将军倒地，趁现在攻击！');
        if(!s.open)return answer(live?'锚链又响了，留意他的钳子。':'攻击将军',light)
      }
    }
    return [defaultText,tone]
  }
  function world(v,g,e) {
    const c=v.c,b=g.trial.bell,t=g.time-b.at;
    if(t<.81&&!v.lowMotion){
      c.save();c.translate(e.x,e.y+e.r*.63);c.scale(1,.46);
      for(let i=0;i<3;i++){
        const f=unit((t-i*.088)/.63);
        if(!f||f===1)continue;
        c.save();c.globalAlpha*=(1-f)*.82;c.lineWidth=3+4*(1-f);
        c.beginPath();c.arc(0,0,35+224*f,0,PI*2);c.strokeStyle=i===1?gold:sea;c.stroke();
        c.restore()
      }
      c.restore();
    }
    if(e.hp>BayBell.floor(g,e)||g.captains.tell||g.trial.reflection||b.pending)return;
    c.save();c.translate(e.x,e.y+e.r*.7);c.scale(1,.46);
    for(let j=0;j<8;j++){
      c.rotate(PI/4);c.beginPath();c.arc(0,0,104,.10,.67);
      c.lineWidth=7;c.strokeStyle=ink;c.stroke();
      c.lineWidth=3.5;c.strokeStyle=g.time-b.blocked<.18?rose:gold;c.stroke();
      ellipse(c,104,0,5,9,gold,ink,2)
    }
    c.restore()
  }
  globalThis.BayBellFX=Object.freeze({hud,world});
})();
