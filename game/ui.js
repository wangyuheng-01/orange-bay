// Battle HUD and screen dispatcher.
(() => {
  'use strict';
  const {ellipse,path,poly,star,unit,out,canvas}=BayDraw;
  const {sin,cos,PI,max,min}=Math, TAU=PI*2;
  const {ink,paper,sea,gold,rust,iconIds,seconds,clock,isInside,stageNames,labels,talents,roman,tips,combos,acquired}=BayStyle;

  class BayUI extends BayScreens {
    gauge(x,y,w,h,percent,col,edge='#fff0a0'){
      const c=this.c,k=h*.39;
      c.save();c.translate(x,y);
      const bar=[0,0,w,0,w-k,h,0,h];
      poly(c,bar,'#35211b','#372017',6);poly(c,bar,null,'#e6ae59',2);
      c.clip();c.fillStyle='#3d2523';c.fillRect(1,1,w,h-2);
      c.fillStyle=col;c.fillRect(0,2,(w-2)*unit(percent),h-4);
      c.fillStyle=edge;c.fillRect(0,2,(w-2)*unit(percent),2);
      c.restore()
    }
    signal(sim) {
      const a=this.app,x=578,y=40,w=228,h=54;
      if(!sim.canSummon){
        const left=Math.ceil(BayBalance.pace.signalAt-sim.time);
        this.flag(x,y,w,h,'#123e47');
        this.text(left>0?'召唤信号还没亮':sim.summonBlock,x,y,19,paper,ink,2,172);
        return
      }
      const armed=a.signalProgress>0;
      const label=a.touch?(armed?'再点一次确认':'召唤首领'):
        BayControls.key.summon+(armed?'  再按确认':'  召唤首领');
      const over=this.button('summon',x,y,w,h,label,23,armed?'orange':'teal');
      if(armed){
        this.c.fillStyle=gold;
        this.c.fillRect(x-78,y+(over?13:16),156*a.signalProgress,3)
      }
    }
    hud(sim,inactive=false) {
      const c=this.c,p=sim.player,app=this.app;
      BayInstruments.top(this,sim,inactive);
      if(sim.boss){
        const b=sim.boss, posture=BayThreat.posture(b), open=posture==='open';
        const move=b.windup?.reef||b.windup?.mode;
        const lock=sim.front?.tell?.owner===b?sim.front.tell:null;
        const label=lock?(lock.ring?'蚀潮环':'截潮斩'):open?'破绽  ·  易伤':posture==='pursue'?'追击':b.rush?'冲锋  ·  减伤':
          ({slam:'震地',rush:'冲锋',moonfall:'月落',ink:'墨潮'}[move]||'蓄势')+'  ·  减伤';
        this.gauge(647,25,343,32,b.hp/b.maxHp,'#ac3541','#ff876c');
        this.text((sim.stage===2?'月冠章鱼王   ':'螺壳蟹王   ')+b.hp+' / '+b.maxHp,814,41,21,'#fff8e0',ink,3,314);
        const tone=open?'#ffce59':posture==='brace'?'#782032':'#114c5a';
        poly(c,[994,22,1164,22,1150,60,980,60],tone,ink,4);
        poly(c,[994,22,1164,22,1150,60,980,60],null,gold,1.6);
        this.text(label,1072,41,20,open?ink:paper,ink,open?0:2,144);
        // The shrinking edge is tied to simulation time, including freeze and slow.
        const k=lock?lock.life/lock.maxLife:open?b.rest/BayBalance.threat.boss.recovery:b.windup?.life/b.windup?.maxLife;
        if(k>0){c.fillStyle=open?'#9d4721':'#ffc360';c.fillRect(995,54,151*unit(k),3)}
      }
      if(inactive)return;
      const pc=app.paint;
      pc.stage.map(this,sim);
      if(sim.freeSail&&!sim.boss)this.signal(sim);
      if(!sim.legacyV9)BayStyleFx.hud(this,sim);
      if(sim.regions&&globalThis.BayRegionFX)BayRegionFX.hud(this,sim);
      if(!sim.legacyV10&&globalThis.BayHuntFx)BayHuntFx.hud(this,sim);
      if(sim.streak>0&&sim.chain>=4){
        c.save();c.translate(1464,142);const scale=1+pc.chainPop*.55;
        c.scale(scale,scale);c.rotate(-.085);c.globalAlpha=unit(sim.streak*3);
        this.text(sim.chain+' 连击',0,0,38,sim.chain>=50&&sim.ranks.speed?'#7affb9':'#ffe44b',ink,7);c.restore()
      }
      const duration=p.haste||p.tiger||p.guard;
      if(duration||p.charging){
        const fill=p.charging?p.chargeProgress:unit(duration/(p.tiger?4:p.guard?5:3+.3*sim.ranks.haste));
        const shown=p.charging?(fill>=1?'蓄满了':'蓄力中'):fill<.2?'快消散了':'';
        const name=labels[sim.move]+(p.guard?'  '+p.guardHp+' 护盾':'');
        const w=260;
        this.box(35,129,w,41,20,'#053d4deb','#ffde84',2);
        if(fill>.002)this.box(40,134,(w-10)*fill,31,15,p.tiger?'#cd590a':p.guard?'#16ac79':'#0d8fc4');
        this.text(name+'    '+shown,165,149,20,paper,ink,2,230)
      }
      this.eventStatus(sim,duration||p.charging?182:125);
      if(!sim.legacyV10&&globalThis.BayOmenFx)BayOmenFx.hud(this,sim);
      if(!sim.legacyV10&&globalThis.BayFrontFx)BayFrontFx.hud(this,sim);
      if(sim.captains&&globalThis.BayCaptainFx)BayCaptainFx.hud(this,sim);
      if(sim.regions&&globalThis.BayChart)BayChart.hud(this,sim);
      if(sim.explore)BayExploreFX.hud(this,sim);
      this.skills(sim);
      BayShellFX.hud(this,sim);
      BayInstruments.guide(this,sim);
      if(app.stick){
        const s=app.stick;
        ellipse(c,s.x,s.y,82,82,'#0a494f6e');ellipse(c,s.x+60*s.dx,s.y+60*s.dy,36,36,'#fff4bfba')
      }
      if(!sim.tides?.active&&!(sim.intel&&app.signalProgress>0)&&app.toast&&app.toastTime>0&&!sim.front?.tell&&!sim.captains?.tell) {
        c.save();c.globalAlpha=unit(app.toastTime*3);
        const w=app.toast.length*23+69;
        const scene=app.paint.stage;
        if(sim.boss&&w<521){
          const occupied=[p,sim.boss].some(u=>u.x-scene.x<-255&&u.y-scene.y<-115);
          c.translate(occupied?500:-500,45)
        }else if([p,sim.boss].some(u=>u&&u.y-scene.y<-225&&Math.abs(u.x-scene.x)<400))c.translate(0,480);
        BayInstruments.shell(this,800,sim.boss?167:110,w,40,'#102a32e3','#ebc88299');
        this.text(app.toast,800,sim.boss?167:110,22,paper,ink,2,w-30);c.restore()
      }
    }
    eventStatus(sim,y){
      const c=this.c,p=sim.player,ev=sim.encounter;
      if(ev?.hostile)return BayOmenFx.status(this,sim,y);
      if(ev){
        const tide=ev.type==='tide',col=tide?'#7bfbff':'#ffcf69';
        const extra=ev.offer?27:0;
        this.box(32,y,338,81+extra,22,'#043943e8',col,2.6);
        c.save();c.translate(72,y+37);
        if(tide)c.drawImage(this.app.paint.gem,-38,-42,76,84);
        else{
          poly(c,[-13,4,23,-28,14,-9,26,-17,3,14],'#ffa62b');
          star(c,-4,6,17,col);star(c,-4,6,10,paper);star(c,-16,-12,6,paper)
        }
        c.restore();
        this.text(ev.name,107,y+23,24,col,ink,2,136,'left');
        this.text(ev.life/ev.maxLife<.2?'将尽':'',323,y+23,20,paper,ink,2,67);
        this.text(ev.desc,107,y+52,18,paper,ink,1.5,247,'left');
        if(ev.offer)BayEventFx.status(this,sim,107,y+79,247);
        this.box(53,y+69+extra,296*unit(ev.life/ev.maxLife),5,3,col);
        y+=92+extra;
      }
      if(p.breeze>0){
        this.box(34,y,308,39,20,'#075851e6','#87ffdd',2);
        this.text(p.breeze<1.5?'风要停了':'乘着顺风，远处的晶石也飞来了',188,y+20,20,paper,ink,2,288)
      }
    }
    interaction(sim){
      if(sim.tides&&!sim.trial&&BayTideFX.action(this,sim))return;
      const active=sim.explore?.active;
      const o=active?.venture&&active.action?{name:active.name,desc:active.action}:sim.nearby,stage=this.app.paint.stage,p=sim.player;
      if(!o){
        const close=sim.props.find(a=>Math.hypot(p.x-a.x,p.y-a.y)<=a.r);
        if(!close||(close.type==='bell'&&p.breeze>0)||(close.active&&this.app.toastTime>0))return;
        const msg=close.active?'正在运转':close.cd?'稍后再来':'生命已满';
        this.box(666,713,268,44,22,'#07363dda','#ffebbd',2);
        this.text(close.name+'   ·   '+msg,800,736,21,paper,ink,1.8,244);
        return
      }
      const desc=sim.survey?o.desc:{bell:'让风捎来晶石',turret:'请炮台支援',stall:'停下来疗伤'}[o.type]||o.desc;
      const x=this.app.touch?713:800,y=(p.y-stage.y>228||this.app.touch)?661:735;
      if(sim.tides&&!sim.trial){
        const c=this.c,start=this.callout;
        if(!start||start.subject!==o.name||sim.time<start.at||sim.time-start.last>.14)this.callout={at:sim.time,subject:o.name};
        this.callout.last=sim.time;
        const f=unit((sim.time-this.callout.at)/.19),pulse=this.lowMotion?0:Math.sin(sim.time*5);
        const hot=this.zone('interact',x-273,y-37,546,74);
        c.save();if(!this.lowMotion)c.translate(0,13*(1-f)**3);
        c.globalAlpha=.48+.52*f;
        BayInstruments.shell(this,x,y,534,66,hot?'#116360':'#0b303afa',hot?'#fff8bf':'#fbd075');
        this.flag(x-207,y,78,49,hot?'#b54d25':'#914424',true);
        this.text(this.app.touch?'使用':BayControls.key.interact,x-207,y+1,this.app.touch?22:30,hot?paper:gold,ink,2,64);
        this.text(o.name,x-95,y+1,25,'#ffdf81',ink,2,126);
        this.text(desc,x+110,y+1,23,paper,ink,2,267);
        c.restore();
        if(Number.isFinite(o.x)&&!active){
          const fx=800+(o.x-stage.x)*stage.zoom,fy=450+(o.y-stage.y)*stage.zoom-102-4*pulse;
          if(fy>120&&fy<y-50){
            c.save();c.translate(fx,fy);poly(c,[-15,-9,0,-4,15,-9,0,12],gold,ink,3);c.restore()
          }
        }
        return
      }
      const hover=this.zone('interact',x-199,y-30,398,60);
      BayInstruments.shell(this,x,y,382,50,hover?'#0f625f':'#142b32f2',hover?'#fff8ae':'#ebc781');
      this.box(x-184,y-18,44,36,7,hover?'#fff5c8':'#f7d591');
      this.text(this.app.touch?'使用':BayControls.key.interact,x-162,y+1,this.app.touch?19:26,ink);
      this.text(o.name,x-73,y+1,23,'#ffdf81',ink,2,102);
      this.text(desc,x+86,y+1,21,paper,ink,2,186)
    }
    skills(sim){
      const c=this.c,p=sim.player,app=this.app;
      const wi=BayWeapons.ids.indexOf(sim.weapon);
      const key=BayControls.key,entries=[
        ['attack',647,p.attackCd,p.attackMax,sim.trial&&BayTrial.canBat(sim)?'击回':app.touch?'攻击':'左键 '+key.attack,sim.ranks.hammer?sim.upgrades.hammer.descs[sim.ranks.hammer-1]:BayWeapons.names[sim.weapon]+' · '+BayWeapons.forms[app.paint.gear.form]+'形态 · 金贝亮时再按普攻，或用身法反弹附近敌弹'],
        ['special',0,p.specialCd,p.specialMax,app.touch?['牵引','突刺','齐射'][wi]:'右键 '+key.special,BayWeapons.specials[wi]+' · '+BayWeapons.details[wi]],
        ['dash',778,p.dashCd,p.dashMax,app.touch?'身法':key.dash,labels[sim.move]+' · '+this.skillInfo(sim,sim.move)],
        ['orange',907,p.orangeCd,p.orangeMax,app.touch?'人物技':key.orange,labels[sim.skill]+' · '+this.skillInfo(sim,sim.skill)]
      ];
      const stage=app.paint.stage;
      const narrow=[p,sim.boss].some(u=>u&&u.y-stage.y>340-u.r&&Math.abs(u.x-stage.x)<332+u.r);
      c.save();if(narrow&&!app.touch)c.globalAlpha=.5;
      // Linked brass sockets. Keep the larger touch targets independent.
      if(!app.touch){
        const rail=[592,827,638,806,960,806,1008,827,977,851,622,851];
        poly(c,rail,'#173038','#0c2029',3);
        poly(c,rail,null,'#ebc27c',1.5);
        for(let j=-1;j<=1;j++)BayInstruments.gem(c,800+j*103,828,5,'#d9a861');
      }
      for(let i=0;i<entries.length;i++){
        const [id,sx,cd,mx,label,help]=entries[i];
        const x=app.touch?1040+i*146:800+(i-1.5)*103,y=app.touch?790:823;
        const size=app.touch?126:82;
        const hover=this.zone(id,x-size/2-3,y-size/2,size+6,size+12)&&!app.touch;
        if(hover&&this.lastOver===id&&app.t-this.hoverTime>.22)this.readout=help;
        const s=size+(hover&&!this.lowMotion?4:0);
        const top=y-s/2;
        const r=s*.5;
        ellipse(c,x,y+1,r+5,r+5,'#0b1a21');
        ellipse(c,x,y,r+3,r+3,hover?'#fff6bd':this.gradient(top,s,'#ffeca9','#c28a4e','#e4c48f','#8e5c28'));
        ellipse(c,x,y,r,r,'#112f3d');
        if(!i){
          app.paint.gear.icon(sim.weapon,app.paint.gear.form,x,y-3,s*.88,-.68)
        }else if(id==='special'){
          this.clipArt(this.a.moves,[wi*512+2,2,508,508],x-r+4,top+4,s-8,s-8,r);
        }else this.talent(i===2?sim.move:sim.skill,x-r+4,top+4,s-8,r);
        if(cd>0&&(i||!sim.trial||!BayTrial.canBat(sim))){
          c.save();this.box(x-r+2,y-r+2,s-4,s-4,r);c.clip();
          c.fillStyle='#021522ad';c.beginPath();c.moveTo(x,y);
          c.arc(x,y,s,-PI/2,TAU*unit(cd/mx)-PI/2);c.closePath();c.fill();
          if(i){
            c.beginPath();c.arc(x,y,r-3,TAU*unit(cd/mx)-PI/2,PI*1.5);c.strokeStyle='#a4fdf0';c.lineWidth=4;c.stroke();
            const end=TAU*unit(cd/mx)-PI/2;
            ellipse(c,x+(r-3)*Math.cos(end),y+(r-3)*Math.sin(end),4,4,'#fff4b3',ink,1);
          }
          c.restore()
        }
        else if(i&&!this.lowMotion&&this.readyAt?.[i]&&app.t-this.readyAt[i]<.28){
          const t=(app.t-this.readyAt[i])/.28;c.save();c.globalAlpha=1-t;
          c.beginPath();c.arc(x,y,r+12*t,0,TAU);c.strokeStyle='#fff4b3';c.lineWidth=4;c.stroke();c.restore()
        }
        if(!this.lastCd){this.lastCd=[];this.readyAt=[]}
        if(cd<=0&&this.lastCd[i]>0)this.readyAt[i]=app.t;
        this.lastCd[i]=cd;
        if(!i&&sim.trial&&BayTrial.canBat(sim)){
          c.beginPath();c.arc(x,y,r+3,0,TAU);c.lineWidth=5;c.strokeStyle='#ffca54';c.stroke()
        }
        const w=label.length>2?80:label.length>1?61:42;
        const ty=app.touch?y+r:868;
        this.box(x-w*.5,ty-13,w,26,6,'#0e2831','#0c1d21',4);
        this.box(x-w*.5,ty-13,w,26,6,null,hover?'#fff6c4':'#bc975d',1.3);
        this.text(label,x,ty,18,paper,ink,0,w-8);
        if(!i)for(let j=0;j<3;j++){
          const color=p.combo%3>j||p.combo===3&&p.attackCd>.08?'#fff066':'#70432d';
          ellipse(c,x-16+16*j,top+2,6,6,ink);ellipse(c,x-16+16*j,top+2,4.2,4.2,color)
        }
      }
      c.restore();
      this.interaction(sim);
    }
    outcome(sim){
      const c=this.c,app=this.app,p=sim.player,s=app.paint.stage;
      const t=unit(app.age/.83),x=800+(p.x-s.x)*s.zoom,y=450+(p.y-s.y)*s.zoom;
      c.save();
      if(sim.state==='lose'){
        const r=180+920*(1-out(t));
        const shadow=c.createRadialGradient(x,y,26,x,y,r);
        shadow.addColorStop(0,'#0a243200');shadow.addColorStop(1,'#061d2eeb');
        c.globalAlpha=unit(t*2);c.fillStyle=shadow;c.fillRect(0,0,1600,900);
        if(!this.lowMotion)for(let j=0;j<14;j++){
          const q=unit(t*1.23-j*.02),dy=70+36*sin(j*3);
          c.globalAlpha=sin(PI*q);
          star(c,x+cos(j*1.74)*q*124,y-24-q*dy-31*sin(PI*q),5+3*sin(j),'#93e5f4')
        }
      }else if(!this.lowMotion){
        for(let i=0;i<32;i++){
          const a=i*2.4,u=unit(t*1.34-i%4*.09);
          c.globalAlpha=sin(u*PI);
          star(c,x+cos(a)*out(u)*324,y+sin(a)*out(u)*174-96*u,8+sin(i)*6,i%3?gold:paper)
        }
      }
      c.restore()
    }
    draw() {
      const app=this.app,sim=app.game,mode=app.mode;
      const c=this.c;c.lineJoin='round';c.lineCap='round';
      this.buttons=[];
      if(mode==='play'||mode==='menu')this.cacheMode='';
      if(mode==='intro')BayCurtain.draw(this);
      else if(mode==='menu')this.menu();
      else if(mode==='armory')this.armory();
      else if(mode==='studio')app.studio.draw(this);
      else if(mode==='loadout')this.loadout();
      else if(mode==='harbor')BayPort.draw(this);
      else if(mode==='journal')BayJournal.draw(this);
      else if(mode==='provision')BayJournal.provision(this,sim);
      else if(mode==='guide'||mode==='notebook')BayFolio.draw(this);
      else if(mode==='trace')BayTraces.draw(this,app.trace);
      else if(mode==='chart')BayChart.draw(this,sim);
      else if(mode==='stats')this.stats(sim);
      else if(mode==='play'){
        app.paint.scene(sim);this.hud(sim);
        if(sim.tides)BayTideFX.hud(this,sim);
        if(sim.survey)BayFolio.hud(this,sim);
        else if(sim.odyssey&&!sim.trial)BayJournal.hud(this,sim)
      }else if(mode==='level')this.level(sim);
      else this.panel(mode,sim);
      this.feedback()
    }
  }
  globalThis.BayUI=BayUI;
})();