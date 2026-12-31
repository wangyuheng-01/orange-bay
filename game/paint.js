// Sprite anchors use the hero's hips, so impact frames share a planted stance.
(() => {
  'use strict';
  if(!globalThis.BayFeel&&typeof require==='function')require('./feel.js');
  if(!globalThis.BayShellFX&&typeof require==='function')require('./shell-fx.js');
  if(!globalThis.BayEventFx&&typeof require==='function')require('./event-fx.js');
  if(!globalThis.BayStyleFx&&typeof require==='function')require('./style-fx.js');
  const tuning=BayFeel;
  const PI=Math.PI, TAU=PI*2, {sin,cos,abs,max,min}=Math;
  const random=BayRandom.stream('fx');
  const unit=t=>max(0,min(1,t)), out=t=>1-(1-t)**3;
  const rnd=(a,b)=>a+(b-a)*random();
  const MOBS=[
    [30,65,360,310],[427,62,388,317],[863,62,352,306],
    [80,442,269,340],[443,432,324,328],[855,550,352,227],
    [16,836,389,390],[414,823,422,395],[902,878,311,314]
  ];
  function ellipse(c,x,y,w,h,col) {
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
  }
  function path(c,d,fill,edge,width=2) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  function poly(c,pts,fill,stroke,w=2) {
    c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function star(c,x,y,s,color='#fffbd4') {
    poly(c,[x,y-s*1.3,x+s*.22,y-s*.22,x+s,y,x+s*.22,y+s*.22,x,y+s*1.3,x-s*.22,y+s*.22,x-s,y,x-s*.22,y-s*.22],color);
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  function canvas(w,h) {
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;
  }
  function gemImage() {
    const cv=canvas(104,114), c=cv.getContext('2d');
    c.translate(52,57);c.shadowColor='#019cfc';c.shadowBlur=17;
    poly(c,[0,-24,17,0,0,24,-17,0],'#05c0ff','#f8ffff',3);
    c.shadowBlur=0;
    poly(c,[0,-23,-16,0,-6,0],'#aaffff');
    poly(c,[0,-23,-6,0,7,0],'#22aaff');
    poly(c,[0,-23,7,0,16,0],'#5efbff');
    poly(c,[-16,0,0,23,-6,0],'#0082f9');
    poly(c,[7,0,0,23,-6,0],'#134ae3');
    poly(c,[7,0,0,23,16,0],'#00a3fb');
    poly(c,[-16,0,16,0,0,-1.8],'#fff');star(c,-6,-6,6,'white');
    return cv;
  }
  function arcRibbon(c,r,start,end,width,fill) {
    // A tapered hand-painted crescent, with a narrow tip at either end.
    const n=36;c.beginPath();
    for(let j=0;j<=n;j++){
      const a=start+(end-start)*j/n;
      c.lineTo(cos(a)*r,sin(a)*r)
    }
    for(let j=n;j>=0;j--){
      const a=start+(end-start)*j/n,q=r-width*Math.pow(sin(PI*j/n),.78);
      c.lineTo(cos(a)*q,sin(a)*q)
    }
    c.closePath();c.fillStyle=fill;c.fill()
  }
  function impact(c,r,heavy) {
    c.save();c.lineJoin='miter';
    const a=[];
    for(let i=0;i<22;i++){
      const l=i%2?.23:[1.12,.58,.88,.52,1.03,.62,1.08,.65,.86,1.2,.62][i/2], ang=i*PI/11;
      a.push(cos(ang)*l*r,sin(ang)*l*r)
    }
    poly(c,a,heavy?'#ffae0a':'#ffd92f','#fff9c5',2.5);
    c.scale(.76,.76);poly(c,a,'#fffef1');c.restore();
  }
  class BayPaint {
    constructor(ctx,art){
      this.c=ctx;this.a=art;this.gem=gemImage();this.shakeOn=true;
      this.model=new BayModel();this.use3D=this.model.ready;
      this.gear=new BayGear(ctx,art);
      this.stage=new BayStage(ctx,art,this.gear);
      // Cache sprites and brief white contact highlights. No pixel reads required on file://.
      this.mobs=MOBS.map(([x,y,w,h])=>{
        const cv=canvas(w,h), ctx=cv.getContext('2d');
        ctx.drawImage(art.critters,x,y,w,h,0,0,w,h);
        const flash=canvas(w,h),f=flash.getContext('2d');
        f.drawImage(cv,0,0);f.globalCompositeOperation='source-atop';
        f.fillStyle='rgba(255,253,201,.78)';f.fillRect(0,0,w,h);
        return {base:cv,flash}
      });
      this.reset()
    }
    // Q owns the pose, never the timing of a normal attack. Both clocks
    // run even when the other action (or a dash) is on screen.
    get swing(){return this.specialSwing||this.attackSwing}
    reset(sim){
      this.tip=null;
      this.flash??=tuning.flash;
      this.lastKill=-Infinity;this.killRun=0;
      this.chips=0;this.impacts=0;this.numbers=0;this.hazard=false;
      this.muzzleFlashes=[];this.yaw=.94;this.hand=1;this.motion=.94;this.glide=0;this.dashBlend=0;this.chargeBlend=0;this.gripSide=1;this.trail=[];this.in3D=false;
      this.items=[];this.t=0;this.reactions=new Map();this.attackSwing=this.specialSwing=null;this.walk=0;this.run=false;
      this.ready={combo:1,level:0};
      this.gear.weapon=sim?.weapon||'hammer';this.gear.form=0;this.gear.ranks=sim?.ranks||{};
      this.stage.reset(sim);
      this.focus=null;this.lens=0;
      if(sim?.trial)BayCove.reset(this);
      this.stage.level=sim?.stage||1;this.stage.props=sim?.props||[];
      this.sim=sim;this.recoilAge=0;this.facing=0;
      this.stop=0;this.bump=0;this.shake=0;this.ouch=0;this.angle=0;
      this.ghost=0;this.streak=0;this.chain=0;this.bestChain=0;this.chainPop=0;
    }
    effect(type,e,life,data={}){
      const budget=tuning.particles;
      if(type==='chip'){
        if(this.chips>=budget.maxChips)return;
        this.chips++
      }else if(type==='impact'){
        if(this.impacts>=budget.maxImpacts)return;
        this.impacts++
      }else if(type==='number'){
        if(this.numbers>=budget.maxNumbers&&!data.heal&&!data.hurt)return;
        this.numbers++
      }
      const item={type,x:e.x,y:e.y,angle:e.angle||0,life,t:0,...data};
      this.items.push(item);
      return item
    }
    kick(power,angle,hold=0) {
      const cfg=tuning.shake;
      this.stop=max(this.stop,min(cfg.stopCap,hold));
      if(!this.shakeOn)return;
      power=min(cfg.max,power);
      if(power>=this.shake){this.shake=power;this.angle=angle;this.recoilAge=0}
      this.bump=max(this.bump,power*cfg.zoom)
    }
    burst(e,n,palette,speed=240) {
      for(let i=0;i<n;i++){
        const a=rnd(0,TAU),v=rnd(speed*.3,speed);
        this.effect('chip',e,rnd(.2,.47),{vx:v*cos(a),vy:v*sin(a)-55,size:rnd(4,10),angle:a,col:palette[i%palette.length],spin:rnd(-5,5),spark:i%4===0})
      }
    }
    damageNumber(e,big) {
      if(!this.visible(e))return;
      const cfg=tuning.particles,p=this.sim.player;
      // Repeated pellets, piercing projectiles or aura ticks on the same target
      // share a label. Keep crits separate so the displayed sum has one meaning.
      const old=this.items.find(i=>i.type==='number'&&i.id===e.id&&i.source===e.source&&
        i.crit===e.crit&&i.t<cfg.mergeWindow);
      if(old){
        old.sum+=e.damage;old.txt=String(old.sum)+(e.crit?'!':'');
        return
      }
      const s=this.stage,side=s.roaming?s.halfW-177:703,top=s.y-(s.roaming?s.halfH-135:360);
      const sign=e.x<s.x-side?1:e.x>s.x+side?-1:e.x<p.x?-1:1;
      let x=e.x+sign*15,y=e.y-(big?89:78);
      if(abs(x-p.x)<70&&abs(y-p.y)<115)x=p.x+sign*90;
      if(y<top){y=e.y+77;x+=sign*32}
      for(let n=0;n<4;n++){
        if(!this.items.some(i=>i.type==='number'&&i.t<.27&&abs(i.x-x)<72&&abs(i.y-y)<34))break;
        if(y>top+45)y-=41;
        else x+=sign*72
      }
      if(this.sim?.trial){
        x=max(1040,min(2160,x));
        if(y<697)y=698;
      }else{
        const edge=s.roaming?s.halfW-82:798;
        x=max(s.x-edge,min(s.x+edge,x))
      }
      const dx=sign*(big?45:27);
      this.effect('number',e,big?.68:.51,{id:e.id,source:e.source,sum:e.damage,
        x,y,dx,txt:String(e.damage)+(e.crit?'!':''),crit:e.crit,big})
    }
    event(e,sim) {
      if(e.type==='breakerLock'||e.type==='breakerStrike')return BayBreakerFX.event(this,e);
      if(e.type==='anchorReady'&&sim.breaker)return;
      if(sim.trial?.reversal&&BayFocus.event(this,e,sim))return;
      if(sim.trial&&BayCove.contact(this,e,sim))return;
      if(BayShellFX.event(this,e,sim))return;
      if(globalThis.BayCaptainFx&&BayCaptainFx.event(this,e))return;
      if(e.type==='riposte'){
        if(!sim.trial)this.effect('salute',sim.player,.67,{txt:e.weapon==='hammer'?'破绽 · 回锤':'破绽 · 回身'});
        // Point away from the player's actual contact, independently of
        // the defender's orientation. The cooldown and i-frames stay in sim.
        const angle=Math.atan2(e.y-sim.player.y,e.x-sim.player.x);
        this.effect('riposte',e,.34,{r:e.r,angle,spear:e.weapon==='spear'});
        this.burst(e,7,['#fff2ab','#82fff4','#ffb340'],255);
        if(!sim.trial){this.kick(4,e.angle,.012);SFX.play('forge',.52)}return
      }
      if(globalThis.BayOmenFx&&BayOmenFx.event(this,e))return;
      if(globalThis.BayFrontFx&&BayFrontFx.event(this,e))return;
      if(e.type==='opportunity')return BayEventFx.event(this,e);
      if(BayStyleFx.event(this,e))return;
      if(globalThis.BayHuntFx&&BayHuntFx.event(this,e))return;
      if(BayLandmarks.event(this,e,sim))return;
      if(BaySkillFX.event(this,e,sim))return;
      const pan=(e.x-this.stage.x)/this.stage.halfW,heavy=e.combo===3, big=heavy||e.crit||e.source==='gold';
      const play=(name,s=1)=>SFX.play(name,s,pan);
      switch(e.type){
        case 'swing':{
          const previous=e.bat?this.swing:null;
          if(e.bat)this.specialSwing=null;
          this.attackSwing={bat:!!e.bat,previous,t:0,windup:e.windup,interval:e.interval??sim.player.attackMax,angle:e.angle,dir:cos(e.angle)>=0?1:-1,range:e.range,combo:e.combo,weapon:e.weapon};
          if(!this.specialSwing){this.trail=[];this.facing=e.angle}
          if(!e.bat&&e.weapon!=='cannon')play(e.weapon==='spear'?(e.combo===2?'slash':'stab'):'swing',heavy?1.15:.92);
          break;
        }
        case 'sweep':
          if(this.attackSwing)this.attackSwing.range=e.range;
          break;
        case 'special':
          this.trail=[];
          this.facing=e.angle;
          this.specialSwing={t:0,windup:0,angle:e.angle,dir:cos(e.angle)>=0?1:-1,range:sim.player.range,combo:3,weapon:e.weapon,special:true};
          if(e.weapon==='hammer'){
            play('vortex');this.effect('ring',e,.36,{r:315,col:'#abffff',undertow:true});
          }else{
            // A lunge or spread shot has no windup. Align on the event
            // frame itself, including when aiming behind the last strike.
            this.yaw=Math.atan2(cos(e.angle),sin(e.angle)*1.2);
            if(abs(cos(e.angle))>=.09)this.gripSide=this.hand=this.specialSwing.dir;
            play(e.weapon==='spear'?'stab':'cannon',1.23);
            if(e.weapon==='cannon')this.muzzle(sim.player,this.specialSwing);
            this.burst(e,13,['#fff5b9','#fff','#63e6ff'],290);this.kick(8,e.angle);
          }
          break;
        case 'quake':
          if(!e.special){play('slam');this.kick(9,PI/2,.023)}
          this.effect('fracture',e,.49,{r:e.r});
          if(e.special){play('break');this.kick(12,PI/2,.044)}
          this.effect('splinters',e,.44,{r:e.r});
          this.burst(e,13,['#fff5c5','#ffbe42','#fffcff'],400);break;
        case 'thrust':
          this.effect('thrust',e,.23,{len:e.range,r:e.r,heavy,special:e.special});break;
        case 'lightning':
          this.effect('bolt',e,.245,{dx:e.toX-e.x,dy:e.toY-e.y});play('zap');break;
        case 'hit': {
          const cfg=tuning.contact(e.source,e.combo,e.lift),bonus=tuning.crit;
          const main=e.source==='melee'||e.source==='spear';
          const scale=e.crit?bonus.scale:1;
          const attack=this.attackSwing;
          if(main&&e.basic&&attack?.combo===e.combo){
            // A cleave may hit an entire pack. Keep one response, using
            // the strongest contact, independent of the order of targets.
            attack.contact??={time:attack.t,power:1};
            if(e.crit)attack.contact.power=bonus.scale
          }
          if(this.visible(e)){
            const solid=main||e.source==='pearl'||e.source==='gold';
            const contactAngle=e.lift?-PI/2:e.angle;
            const offset=solid?(e.radius||0)*tuning.recoil.face:0;
            if(solid&&e.radius&&!e.kill){
              const prior=this.reactions.get(e.id);
              if(!prior||prior.at!==this.t||big)
                this.reactions.set(e.id,{at:this.t,angle:contactAngle,big})
            }
            this.effect('impact',e,big?.192:.137,{angle:contactAngle+rnd(-.09,.09),big,main,crit:e.crit,solid,
              x:e.x-cos(e.angle)*offset,y:e.y-sin(e.angle)*offset,
              radius:cfg.radius*scale,color:cfg.color,kind:e.source});
            this.damageNumber(e,big);
            this.burst(e,big?7:main?4:3,['#fff8bb',cfg.color,'#fff'],big?412:222)
          }
          // Area hits dispatch multiple events. Stops combine by maximum, never sum.
          if(cfg.knock||e.crit)this.kick(cfg.knock+(e.crit?bonus.knock:0),
            e.lift?-PI/2:e.angle,cfg.stop+(e.crit&&cfg.stop?bonus.stop:0));
          play(cfg.sound,cfg.volume*(e.crit?.71:1));
          if(e.crit)play('crit',main?.97:.68);
          this.chainPop=.2;this.chain=sim.chain;this.streak=sim.streak;this.bestChain=sim.bestChain;
          break;
        }
        case 'kill':{
          const rare=e.enemy.elite||e.enemy.type==='boss';
          this.effect('gone',e,rare?.50:.29,{enemy:e.enemy,rare,crit:e.crit});
          this.killRun=this.t-this.lastKill<tuning.streak.window?this.killRun+1:1;
          this.lastKill=this.t;
          if(this.killRun===tuning.streak.first||this.killRun%tuning.streak.interval===0){
            const existing=this.items.find(i=>i.type==='salute'&&i.combo);
            if(existing){existing.txt=this.killRun+' 连斩';existing.t=0}
            else this.effect('salute',sim.player,.76,{combo:true,txt:this.killRun+' 连斩'});
            play('streak')
          }
          if(rare)this.effect('ring',e,.38,{r:e.enemy.type==='boss'?193:106,col:'#ffc457'});
          this.burst(e,rare?23:6,['#fff0ac','#fffde8','#ffbb26'],270);
          play(rare?'break':'kill',rare?1:.76);
          if(rare)this.kick(12,e.angle,.078);
          break;
        }
        case 'dash':this.ghost=0;this.effect('ring',e,.28,{r:85,col:'#afffff'});play('dash');if(sim.ranks.vortex)play('vortex');break;
        case 'orange':
          this.effect('ring',e,.53,{r:e.r,col:'#ffae1b',juice:true});
          this.burst(e,28,['#ffaf14','#ffdf57','#fff9d4','#8dd231'],610);
          this.kick(11,PI/2,.045);play('orange');break;
        case 'break':this.effect('ring',e,.42,{r:e.r,col:'#ff673a'});this.kick(9,PI/2);play('break');break;
        case 'gem':
          if(e.xp){
            const prev=this.items.find(i=>i.pickup&&i.t<.25);
            if(prev){prev.pickup+=e.xp;prev.txt='经验  +'+prev.pickup;prev.t=0}
            else this.effect('salute',sim.player,.62,{txt:'经验  +'+e.xp,pickup:e.xp});
          }
          this.burst(e,3,['#d8ffff','#32aeff','#fff'],95);
          play('gem',.73);break;
        case 'heal':this.effect('number',e,1,{txt:'+'+e.amount,heal:true,big:true,y:e.y-75,dx:-25});break;
        case 'hurt':
          this.ouch=.39;this.kick(8,e.angle,.043);play('hurt');
          this.effect('number',e,.75,{txt:'−'+e.damage,hurt:true,y:e.y-64,dx:12});break;
        case 'boss':this.kick(9,0);play('boss');break;
        case 'warning':play(e.mode==='shot'?'warnShot':e.length?'warnLine':'warnCircle');break;
        case 'tidepull':
          this.effect('pull',e,.34,{r:e.r});play('pull',e.count?.85:.49);break;
        case 'sailcatch':
          this.effect('catch',e,.29,{dx:e.fromX-e.x,dy:e.fromY-e.y});
          this.effect('salute',e,.85,{txt:sim.player.specialCd<=0?'特攻就绪':'武器技恢复得更快了'});
          play('catch');break;
        default:play(e.type);
      }
    }
    muzzle(p,s){
      const a=s.angle,hot=this.gear.form===2;
      const at={x:p.x+cos(a)*117,y:p.y+sin(a)*117-8,angle:a};
      const start=this.items.length;
      this.effect('muzzle',at,.167,{heavy:s.combo===3,hot,special:s.special,combo:s.combo});
      this.burst(at,s.combo===3?12:6,hot?['#ffd442','#fc6d19','#fff']:['#69eeff','#b4fcff','#fff'],350);
      for(let i=start;i<this.items.length;i++)this.muzzleFlashes.push(this.items[i]);
    }
    anchorMuzzle(tip){
      this.tip=tip;
      if(tip)for(const i of this.muzzleFlashes){i.x=tip.x;i.y=tip.y}
      this.muzzleFlashes.length=0
    }
    tick(dt,sim,moving,input) {
      this.t+=dt;this.run=moving;
      for(const [id,h] of this.reactions)if(this.t-h.at>=tuning.recoil.life)this.reactions.delete(id);
      if(sim.trial)BayCove.tracks(this,sim);else this.stage.follow(sim.player,dt,sim.boss);
      if(moving&&input&&!sim.player.charging){
        const pace=sim.player.speed/325*min(1,Math.hypot(input.x,input.y));
        this.walk+=dt*8*pace;
        const delta=Math.atan2(input.x,input.y)-this.motion;
        this.motion+=Math.atan2(sin(delta),cos(delta))*(this.glide<.1?1:1-Math.exp(-28*dt));
      }
      const attack=this.attackSwing;
      const hold=(input?.attack||input?.auto&&sim.player.attackCd>0)&&!sim.player.charging;
      const m=tuning.motion,ready=this.ready;
      // Change guard only while the active swing fully owns the grip.
      // The next attack inherits the actual orientation on its first tick.
      if(attack&&attack.t>=attack.windup+m.settle)ready.combo=attack.combo;
      if(!hold)ready.level*=Math.exp(-m.release*dt);
      else if(attack&&attack.t>=attack.windup+m.settle)
        ready.level+=(1-ready.level)*(1-Math.exp(-m.brace*dt));
      if(attack){
        const wind=attack.t<attack.windup;attack.t+=dt;
        if(wind&&attack.t>=attack.windup&&attack.weapon==='cannon'){
          this.kick(attack.combo===3?8:4,attack.angle);
          this.muzzle(sim.player,attack);SFX.play('cannon',attack.combo===3?1.16:.95,(sim.player.x-this.stage.x)/this.stage.halfW)
        }
        if(attack.t>attack.windup+.302||attack.t>=attack.interval)this.attackSwing=null;
      }
      if(this.specialSwing){
        this.specialSwing.t+=dt;
        if(this.specialSwing.t>.302){
          this.specialSwing=null;
          if(this.attackSwing){this.trail=[];this.facing=this.attackSwing.angle}
        }
      }
      const s=this.swing;
      const dashing=sim.player.dashTime>0;
      const run=moving&&!sim.player.charging;
      // Keep the aim between held swings. Turning to the travel direction
      // for a few recovery frames caused a full spin when backpedalling.
      const sustained=input?.attack&&sim.player.attackCd>0&&!sim.player.charging;
      if(!s&&!sustained&&run&&input)this.facing=Math.atan2(input.y,input.x);
      // The torso can already turn during the 120 ms Q recovery, even
      // though Q still owns the animation. Starting the turn only after Q
      // ended snapped the spear across the entire actor in a single tick.
      const aim=s?.special&&s.weapon!=='hammer'&&s.t>.18&&attack&&!dashing?attack:s;
      const bearing=dashing?sim.player.dashAngle:aim?.angle??this.facing;
      const active=dashing||sustained?1:s?unit(1-max(0,s.t-s.windup-.085)*5):0;
      const next=Math.atan2(cos(bearing),sin(bearing)*1.2+(.55-.55*active));
      const err=next-this.yaw;
      // Spread a change of grip and heading over the available windup,
      // arriving before contact even on the cannon's shortest shot.
      const winding=aim&&aim.t<aim.windup&&!dashing;
      const turn=winding?1-(1-dt/max(dt,min(.08,aim.windup-aim.t+dt)))**1.3:1-Math.exp(-(dashing?45:18)*dt);
      this.yaw+=Math.atan2(sin(err),cos(err))*turn;
      // Avoid repeatedly swapping grips at the vertical aiming axis.
      if(aim)this.gripSide=aim.grip??(aim.grip=abs(cos(bearing))<.09?this.gripSide:aim.dir);
      else if(abs(sin(this.yaw))>.13)this.gripSide=sin(this.yaw)<0?-1:1;
      this.hand+=(this.gripSide-this.hand)*(winding?turn:1-Math.exp(-dt*(s?47:20)));
      this.glide+=((run?1:0)-this.glide)*(1-Math.exp(-16*dt));
      const burst=dashing&&!sim.player.lunge;
      this.dashBlend+=((burst?1:0)-this.dashBlend)*(1-Math.exp(-dt*(burst?47:21)));
      this.chargeBlend+=((sim.player.charging?1:0)-this.chargeBlend)*(1-Math.exp(-dt*20));
      this.ouch=max(0,this.ouch-dt);this.streak=max(0,this.streak-dt);
      this.chainPop=max(0,this.chainPop-dt);
      const p=sim.player;
      if(p.dashTime>0){
        this.ghost-=dt;
        if(this.ghost<=0){
          this.ghost=.025;this.effect('ghost',p,.17,{dir:p.dir});
          this.burst(p,3,['#4ee8e5','#e0fffb','#fffcf2'],130)
        }
      }
      // Compact the live list in place, including frames with no events.
      let write=0;
      for(const i of this.items){
        i.t+=dt;
        if(i.t<i.life)this.items[write++]=i;
        else if(i.type==='chip')this.chips--;
        else if(i.type==='impact')this.impacts--;
        else if(i.type==='number')this.numbers--
      }
      this.items.length=write
    }
    recoil(dt) {
      this.recoilAge+=dt;
      if(!this.shakeOn){this.shake=this.bump=0;return}
      this.shake*=Math.exp(-dt*tuning.shake.decay);this.bump*=Math.exp(-dt*11);
      if(this.shake<.18)this.shake=0;
    }
    scene(sim){
      const c=this.c,t=this.t,p=sim.player;
      if(sim.trial?.reversal)BayFocus.camera(this);
      this.landmarks=sim.props.filter(o=>this.visible(o));
      this.in3D=this.use3D&&this.model.ready&&this.renderActor(sim);
      c.save();c.lineJoin='round';c.lineCap='round';
      const force=this.shake*cos(this.recoilAge*tuning.shake.frequency);
      const dx=force*cos(this.angle),dy=force*sin(this.angle);
      c.translate(800-dx,450-dy);
      const stage=this.stage;
      c.scale((1+this.bump)*stage.zoom,(1+this.bump)*stage.zoom);
      c.translate(-stage.x,-stage.y);
      if(sim.trial)BayCove.floor(this,sim);
      else {
        if(sim.stage===2)BayReef.floor(stage,t);else stage.floor(t);
        if(sim.islet)BayMapleFX.floor(this,sim);
        stage.air(t,sim.stage,p)
      }
      if(sim.trial?.reversal)BayFocus.backdrop(this);
      if(sim.explore&&!sim.trial){globalThis.BaySecretFX?.floor(this,sim);globalThis.BayExploreFX?.floor(this,sim);if(sim.traces)BayTraces.floor(this,sim);if(sim.tides)BayTideFX.field(this,sim)}
      // Line-of-fire guides go underneath urgent attacks. Never spend
      // the particle budget on warnings or enemy projectiles.
      const warnings=sim.objects.filter(o=>o.type==='warning').sort((a,b)=>
        Number(b.mode==='shot')-Number(a.mode==='shot')||b.life-a.life);
      if(sim.encounter?.tells)warnings.push(...sim.encounter.tells);
      for(const e of sim.enemies)if(e.rush>0&&e.hp>0){
        const width=sim.legacyV8?.87:BayBalance.threat.rush.width;
        warnings.push({mode:'rush',travelling:true,x:e.x,y:e.y,r:e.r*width+p.r,
          caster:e,angle:e.angle,length:e.rush*e.rushSpeed,life:0,maxLife:1})
      }
      this.hazard=warnings.length>0||!!sim.front?.tell||!!sim.captains?.tell||!!sim.trial?.press||!!sim.regions?.tell;
      for(const o of sim.objects)if(o.type==='peel'||o.type==='vortex')this.object(o);
      for(const i of this.items)if(i.type==='ring'||i.type==='ghost'||i.type==='thrust'||
        i.type==='fracture'||i.type==='splinters'||i.type==='pull'||i.type==='catch')this.particle(i);
      for(const g of sim.gems){
        if(!this.visible(g))continue;
        const y=g.y-8-sin(min(g.age/.4,1)*PI)*21+sin(g.age*5.7)*4;
        ellipse(c,g.x,g.y+11,12,4,'#01414344');
        if(g.bonus){
          // The bonus tide crystal has an orbiting pair of golden glints.
          c.save();c.translate(g.x,y);c.rotate(t*2.4);
          arcRibbon(c,29,-.97,.97,3,'#ffea90');arcRibbon(c,29,PI-.97,PI+.97,3,'#ffea90');
          star(c,28,0,5,'#fff7b1');star(c,-28,0,5,'#fff7b1');c.restore()
        }
        if(g.xp>=10){
          c.save();c.translate(g.x,y);c.rotate(t*.97);
          for(let j=0;j<4;j++){c.rotate(PI/2);star(c,26,0,6,'#ffeb88')}
          c.restore()
        }
        c.drawImage(this.gem,g.x-43,y-47,86,94);
        if(g.star){
          star(c,g.x+10,y-10,11,'#ab6424');
          star(c,g.x+10,y-10,8,'#ffed75');
          star(c,g.x+10,y-10,4,'#fffeee')
        }
      }
      BayLandmarks.floor(this,sim);
      BaySkillFX.floor(this,sim);
      if(sim.tides&&!sim.trial)BayBiteFX.draw(this,sim,false);
      if(!sim.legacyV9)BayStyleFx.floor(this,sim);
      if(sim.encounter?.offer)BayEventFx.floor(this,sim);
      if(!sim.legacyV10&&globalThis.BayOmenFx)BayOmenFx.floor(this,sim);
      if(!sim.legacyV10&&globalThis.BayFrontFx)BayFrontFx.draw(this,sim,false);
      if(sim.captains&&globalThis.BayCaptainFx)BayCaptainFx.draw(this,sim,false);
      if(sim.regions&&globalThis.BayRegionFX)BayRegionFX.floor(this,sim);
      if(!sim.legacyV10&&globalThis.BayHuntFx)BayHuntFx.floor(this,sim);
      for(const o of warnings)this.object(o);
      // Sort by the planted feet. The otter's centre is considerably above
      // its paws. Using the raw y put a crab over its face even on level ground.
      const depth=o=>o.y+(o===p?59:o.hp!=null?o.r*.77:0);
      const units=[...sim.enemies,p,...this.landmarks,...stage.visible].sort((a,b)=>depth(a)-depth(b));
      for(const u of units){
        if(u===p)this.otter(p);
        else if(u.maxCd!==undefined)this.landmark(u,p,sim.enemies);
        else if(u.prop!==undefined){
          if(sim.stage===2)BayReef.decorate(stage,u,p,sim.enemies);
          else stage.decorate(u,p,sim.enemies)
        }
        else if(!this.visible(u))continue;
        else{
          const alpha=depth(u)>depth(p)?this.foeAlpha(u,p):1;
          if(alpha===1)this.foe(u);
          else{c.save();c.globalAlpha=alpha;this.foe(u);c.restore()}
        }
      }
      for(const i of this.items)if(i.type==='gone')this.particle(i);
      for(const o of sim.objects)if(o.type!=='warning'&&o.type!=='shot'&&o.type!=='peel'&&o.type!=='vortex')this.object(o);
      const a=this.attackSwing;
      if((a?.weapon==='hammer'&&!a.bat&&a.combo!==3)||(a?.weapon==='spear'&&!a.bat&&a.combo===2))this.slash(p,a);
      if(this.specialSwing?.weapon==='hammer')this.slash(p,this.specialSwing);
      if(sim.explore&&!sim.trial)globalThis.BaySecretFX?.top(this,sim);
      BaySkillFX.top(this,sim);
      if(sim.tides&&!sim.trial)BayBiteFX.draw(this,sim,true);
      BayLandmarks.top(this,sim);
      for(const i of this.items)if(['impact','chip','bolt','skill','muzzle','riposte'].includes(i.type))this.particle(i);
      if(sim.trial)BayCove.strike(this,sim);
      BayShellFX.cue(this,sim);
      for(const i of this.items)if(i.type==='number'||i.type==='salute')this.particle(i);
      if(sim.boss&&!sim.legacyV8&&BayThreat.posture(sim.boss)==='open')this.opening(sim.boss);
      if(sim.regions&&globalThis.BayRegionFX)BayRegionFX.rim(this,sim);
      if(!sim.legacyV10&&globalThis.BayFrontFx)BayFrontFx.draw(this,sim,true);
      if(sim.captains&&globalThis.BayCaptainFx)BayCaptainFx.draw(this,sim,true);
      if(sim.trial?.reversal)BayFocus.sparks(this);
      if(sim.explore&&!sim.trial)globalThis.BayExploreFX?.top(this,sim);
      if(sim.traces&&!sim.trial)BayTraces.top(this,sim);
      if(sim.tides&&!sim.trial)BayTideFX.label(this,sim);
      for(const o of warnings)this.danger(o);
      if(warnings.some(o=>this.insideTell(o,p)))this.pivot(p);
      for(const o of sim.objects)if(o.type==='shot'&&this.visible(o))this.object(o);
      c.restore();
      if(sim.trial)BayCove.air(this,sim);
      if(sim.trial?.reversal)BayFocus.rim(this);
      if(this.ouch){
        const g=c.createRadialGradient(800,450,290,800,450,880);
        g.addColorStop(0,'#ff353500');g.addColorStop(1,'#f42312');
        c.save();c.globalAlpha=this.ouch*1.5*this.flash;c.fillStyle=g;c.fillRect(0,0,1600,900);c.restore()
      }
    }
    visible(o){
      return abs(o.x-this.stage.x)<800/this.stage.zoom+160 && abs(o.y-this.stage.y)<450/this.stage.zoom+195
    }
    landmark(o,p,enemies){
      const c=this.c,cover=u=>abs(o.x-u.x)<76+u.r && o.y>=u.y && o.y-u.y<152+u.r;
      c.save();
      this.gear.ground(o.x,o.y,144);
      const dim=cover(p)||enemies.some(cover);
      if(dim)c.globalAlpha=.14;
      if(!this.in3D||!this.model.actor(c,o,o.x,o.y))BayLandmarks.flat(this,o);
      c.restore()
    }
    renderActor(sim){
      const p=sim.player,s=p.dashTime&&!p.lunge?null:this.swing;
      const lift=p.charging?p.chargeProgress:-1;
      const aura=p.tiger?[.6,.24,.015]:p.guard?[.06,.48,.16]:p.charging?[.02,.3,.64]:null;
      const side=this.gripSide;
      const actors=this.landmarks.map(o=>({o}));
      if(sim.stage===1||sim.trial){
        if(!sim.crossing)for(const camp of sim.camps||[])if(!camp.done&&!camp.active&&this.visible(camp))actors.push({e:camp.resident,approach:0});
        for(const e of sim.enemies)if(this.visible(e))actors.push({e,approach:this.approach(e)});
        for(const i of this.items)if(i.type==='gone'&&this.visible(i))actors.push({e:i.enemy,dead:i.t/i.life});
      }else{
        // Keep the reef's painted fauna. Only the two new rulers need an
        // atlas tile here, including the last joint pose after defeat.
        for(const e of sim.enemies)if(e.lord&&this.visible(e))actors.push({e});
        for(const i of this.items)if(i.type==='gone'&&i.enemy.lord&&this.visible(i))actors.push({e:i.enemy,dead:i.t/i.life});
      }
      const pitch=.36-.109*this.lens;
      const ok=this.model.render({
        tilt:pitch,lens:this.lens,islet:!!sim.islet,
        t:this.t,closeup:this.stage.zoom/1.25,duel:!!sim.trial,storm:!!sim.trial?.reversal,weapon:sim.weapon,form:this.gear.form,night:sim.stage===2&&!sim.trial,
        yaw:this.yaw,side,hand:this.hand,motion:this.motion,headTurn:-.11*sin(this.yaw),aimPitch:-.29*sin(s?.angle||0),
        stride:this.walk*1.59,run:this.glide,rangeRank:sim.ranks.range,
        dash:p.dashTime>0&&!p.lunge,charge:lift,swing:s,underlay:s?.special?this.attackSwing:null,aura,
        dashBlend:this.dashBlend,chargeBlend:this.chargeBlend,flashStrength:this.flash,ready:this.ready
      },actors);
      if(!ok)return false;
      const [x,y,z]=this.model.pose.tip;
      const current={x:p.x+x,y:p.y+59-y*cos(pitch)+z*sin(pitch),time:this.t};
      // Multiple shots can land between draws. Anchor every flash and
      // spark to the visible barrel once, then let them drift independently.
      this.anchorMuzzle(current);
      if(s&&sim.weapon!=='cannon'&&s.t-s.windup<.21&&s.t-s.windup>-.13){
        if(!this.trail.length||this.t>this.trail.at(-1).time)this.trail.push(current);
      }
      while(this.trail.length&&this.t-this.trail[0].time>.084)this.trail.shift();
      return true
    }
    weaponTrail(){
      const c=this.c,q=this.trail;
      if(q.length<2)return;
      const hot=this.gear.form===2||this.swing?.bat;
      c.save();c.lineCap='round';
      for(let j=1;j<q.length;j++){
        const a=q[j-1],b=q[j],w=unit(1-(this.t-a.time)/.087);
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
        c.lineWidth=w*19;c.strokeStyle=hot?'#ffae2684':'#63ffe187';c.stroke();
        c.lineWidth=w*5;c.strokeStyle='#fff7d6';c.stroke()
      }
      c.restore()
    }
    heroPose(frame,x,y,dir,tilt=0,sz=161) {
      if(this.in3D&&this.model.ready){
        this.model.draw(this.c,x,y+sz*.36,sz/162);return
      }
      this.gear.draw(frame,x,y,dir,tilt,null,sz,this.t)
    }
    otter(p) {
      const c=this.c,s=p.dashTime&&!p.lunge?null:this.swing,tm=this.t;
      const walk=this.run||p.dashTime;
      const bob=walk?abs(sin(this.walk*1.56))*7:1.6+1.6*sin(tm*3.4);
      const angle=p.dashTime?p.dashAngle:s?.angle??this.facing;
      const back=sin(angle)<-.43;
      const dir=abs(cos(angle))>.01?Math.sign(cos(angle)):p.dir;
      let distance=0,air=bob,frame=walk?1+Math.floor(this.walk)%2:0;
      if(back)frame=walk&&sin(this.walk*3)>.1?5:4;
      if(p.charging){frame=6;air=3+sin(tm*32)*p.chargeProgress*2}
      if(s){
        const hit=BayRig.elapsed(s),pre=unit(s.t/(s.windup||.001));
        const lunge=out(pre)*(1-out(unit((hit-.03)/.23)));
        if(s.weapon==='hammer'){
          if(s.special){
            frame=hit<.055?3:hit<.17?4:hit<.245?10:frame;
            distance=6*sin(PI*unit(hit/.3))
          }else if(s.combo===3){
            air+=hit<0?69*sin(pre*PI):12*sin(unit(hit/.27)*PI);
            frame=hit<0?7:hit<.16?8:hit<.233?3:frame;
            distance=20*lunge
          }else{
            distance=-14*sin(pre*PI)+20*lunge;
            if(hit<-.038)frame=6;
            else if(hit<.17)frame=s.combo===2?(hit<.023?8:10):3;
            if(s.combo===2&&hit>0)air+=24*sin(PI*unit(hit/.24))
          }
        }else if(s.weapon==='spear'){
          distance=s.special?21*(1-out(unit((hit-.16)/.12))):(s.combo===3?39:25)*lunge-10*sin(pre*PI);
          if(s.combo===2)frame=hit<0?6:hit<.1?3:hit<.18?10:frame;
          else frame=hit<-.026?2:hit<.17?9:frame;
          if(s.combo===3)air+=(s.special?9:24)*sin(PI*unit(s.t/.27))
        }else{
          distance=hit<0?9*pre:-(s.special?33:s.combo===3?26:17)*out(unit(hit/.05))*(1-unit((hit-.05)/.17))**2;
          frame=hit<0?3:hit<.146?11:hit<.2?2:frame
        }
        if(sin(angle)<-.83&&hit>=-.025&&hit<.14)frame=5
      }
      if(this.in3D){
        air=this.model.pose.air;this.weaponTrail()
      }
      this.gear.ground(p.x,p.y+60,125,air);
      if(s&&s.combo===3&&s.weapon==='hammer'&&s.t<s.windup){
        const progress=unit(s.t/s.windup);
        c.save();c.translate(p.x,p.y+37);c.globalAlpha=.8*progress;
        for(const dir of [-1,1]){
          for(let j=0;j<4;j++){
            const x=dir*(68+19*j),h=air*(1.2+.92*(j%2));
            poly(c,[x,-h,x-4,9,x+2,24],j%2?'#ffe248':'#ffffed')
          }
        }
        c.restore()
      }
      if(p.inv>.1&&p.dashTime<=0) {
        c.strokeStyle='#fff7b5';c.lineWidth=3;
        c.beginPath();c.ellipse(p.x,p.y+56,60,15,0,0,TAU);c.stroke()
      }
      c.save();
      if(p.inv&&sin(tm*42)>.42&&!p.dashTime)c.globalAlpha=1-.4*this.flash;
      if(this.in3D)this.model.draw(c,p.x,p.y+59);
      else {
        const action=s&&s.interval?{...s,t:s.windup+BayRig.elapsed(s),recoil:BayRig.deflect(s)}:s;
        const tip=this.gear.draw(frame,p.x+cos(angle)*distance,p.y-air+sin(angle)*distance,dir,angle,action,163,tm,this.ready);
        this.anchorMuzzle(tip)
      }
      c.restore();
      if(p.charge>0) {
        c.lineWidth=7;c.strokeStyle='#492619';c.beginPath();c.arc(p.x,p.y,84,-PI*.85,-PI*.15);c.stroke();
        c.strokeStyle='#ffe151';c.lineWidth=4;c.beginPath();c.arc(p.x,p.y,84,-PI*.85,-PI*.85+PI*.7*p.charge);c.stroke()
      }
    }
    foeAlpha(e,p){
      // Depth sorting draws foreground enemies last. Fade locally when
      // they would hide the player or the projected tip of the weapon.
      if(e.y<p.y)return 1;
      const body=unit((e.r*1.22+99-abs(e.x-p.x))/58)*unit((1.8*e.r+70-(e.y-p.y))/36);
      const tip=this.tip;
      const weapon=tip?unit((e.r*1.45+33-abs(e.x-tip.x))/39)*
        unit((e.r*1.65+20-abs(e.y-tip.y-e.r*.46))/36):0;
      const fade=max(body,weapon*.88);
      if(e.captain&&this.sim?.trial?.stagger>.18)return 1-fade*.1;
      return 1-fade*(e.type==='boss'?.32:this.swing?.36:.24)
    }
    approach(e){
      if(e.roam&&!e.aggro)return 0;
      if(e.type!=='crab'||e.winding||e.rush||e.stun||e.rest||e.freeze||!e.hp)return 0;
      const p=this.sim.player;
      const gap=Math.hypot(e.x-p.x,e.y-p.y)-BayThreat.contactDistance(p,e);
      return unit(1-gap/max(56,e.speed*.48))
    }
    foe(e,dead=0){
      // Short displacement in the blow's local basis followed by spring-back.
      // Never translate a live warning or alter the target's hit geometry.
      const h=!dead&&this.reactions.get(e.id);
      if(h){
        const c=this.c,cfg=tuning.recoil,u=unit((this.t-h.at)/cfg.life),hard=e.winding||e.rush||e.type==='boss';
        const force=(hard?.36:e.elite?.71:1)*(h.big?1:.77);
        const compression=cfg.compress*force*(1-u)**2*cos(2.65*PI*u);
        const dx=(h.big?cfg.heavy:cfg.light)*force*(1-u)**2*cos(1.72*PI*u);
        c.save();c.translate(e.x,e.y);c.rotate(h.angle);c.translate(dx,0);
        c.scale(1-compression,1+compression*.77);c.rotate(-h.angle);c.translate(-e.x,-e.y)
      }
      const lift=!dead&&!e.lord&&e.lift>0?sin(unit(e.lift/.33)*PI)*62:0;
      if(lift){
        this.gear.ground(e.x,e.y+e.r*.8,e.r*2,lift);
        this.c.save();this.c.translate(0,-lift)
      }
      const bite=!dead&&e.melee;
      if(bite){
        const power=bite.left>0?-sin(PI*(1-bite.left/bite.wind)*.67):2.7*sin(PI*(-bite.left/.2)**.5);
        const c=this.c;c.save();c.translate(e.x+cos(bite.dir)*power*10,e.y+sin(bite.dir)*power*10);
        c.rotate(e.dir*power*.07);c.scale(1-.05*power,1+.07*power);c.translate(-e.x,-e.y)
      }
      if(e.lord)BayLords.draw(this,e,dead);
      else if(e.species)BayReef.foe(this,e,dead);
      else this.coastFoe(e,dead);
      if(bite)this.c.restore();
      if(lift)this.c.restore();
      if(h)this.c.restore()
    }
    foeScale(e){
      if(e.lord)return BayLords.scale(e);
      return e.r*(e.type==='boss'?2.76:e.type==='slime'?2.84:3.09)/120
    }
    coastFoe(e,dead){
      const c=this.c,slime=e.type==='slime',boss=e.type==='boss',hurt=e.flash>.02||dead>0||e.stun>.22;
      const mesh=this.in3D&&this.model.tiles.has(e);
      const gait=(e.id*6+this.t*(slime?4.2:7.8)), jump=mesh?0:hurt?sin(e.flash/.12*PI)*12:abs(sin(gait))*(slime?12:4);
      const close=dead||mesh?0:this.approach(e);
      let f=boss?(e.winding||e.rush||dead?7:6):slime?(hurt?5:e.rest?4:3):hurt?2:e.winding||e.rush||close>.4||sin(gait)>.46?1:0;
      const sprite=this.mobs[f].base;
      const w=e.r*(slime?2.85:boss?2.85:3.07),h=w*sprite.height/sprite.width;
      const sign=e.dir===1?-1:1;
      if(!dead&&!e.lift)this.gear.ground(e.x,e.y+e.r*.77,e.r*2.5,jump);
      c.save();c.translate(e.x,e.y-jump);
      if(!dead&&e.elite)glow(c,0,-10,w*.72,'#fff89a');
      if(mesh)this.model.actor(c,e,0,e.r*.77,this.foeScale(e));
      else{
        const wind=e.windup;
        const u=wind&&!dead?unit(1-wind.life/wind.maxLife):0;
        const recoil=dead?0:unit(e.rest/(slime?.25:.48));
        const raise=wind?.mode==='slam'?u:e.captain===1&&wind?.mode==='wall'?sin(PI*u)*.92:0;
        const sy=1+.10*raise-(slime?.20:.14)*(u-raise)+(slime?.10:-.12)*recoil-.10*sin(PI*close);
        c.translate(0,e.r*.91*(1-sy));
        c.scale(1/Math.sqrt(sy),sy);
        c.scale(sign,1);
        c.rotate(dead?dead*1.38:e.winding?.10*raise-.08*(u-raise):e.rush?-.12:sin(gait)*.035-.13*close);
        c.drawImage(sprite,-w*.5,e.r*.91-h,w,h);
        if(!e.captain&&!boss)BayBeasts.trim(c,e,w,h,this.sim?.islet);
        if(!dead&&this.flash&&e.flash>.043){
          c.globalAlpha*=this.flash*unit((e.flash-.043)/.049);
          c.drawImage(this.mobs[f].flash,-w*.5,e.r*.91-h,w,h)
        }
        if(e.captain&&!dead&&globalThis.BayCrests)BayCrests.draw(c,e,w,h);
      }
      c.restore();
      if(dead||boss||e.captain)return;
      const by=e.y+e.r*.84-(mesh?(slime?120:103)*this.foeScale(e):h)-jump-8;
      if(e.elite||e.hp<e.maxHp){
        const ww=e.elite?88:54;
        c.fillStyle='#542414';c.beginPath();c.roundRect(e.x-ww/2-2,by-5,ww+4,10,5);c.fill();
        c.fillStyle=e.elite?'#ffbc10':'#ff6851';c.beginPath();c.roundRect(e.x-ww/2,by-3,ww*e.hp/e.maxHp,6,3);c.fill();
        if(e.elite)star(c,e.x-ww/2-4,by,10,'#ffef55')
      }
      if(e.stun>.21)for(let j=0;j<3;j++)star(c,e.x+cos(this.t*8+j*TAU/3)*27,by-11+sin(this.t*8+j*TAU/3)*6,8,'#fff137');
    }
    slash(p,s=this.swing) {
      if(this.sim?.trial&&this.sim.weapon==='hammer'&&!s.special)return BayCove.arc(this,p,s);
      const c=this.c,hot=this.gear.form===2;
      const elapsed=s.t-s.windup;
      if(s.special){
        const u=unit(s.t/.3),turn=TAU*u*u*(3-2*u);
        c.save();c.translate(p.x,p.y);c.scale(1,.68);
        c.rotate(s.angle+turn*s.dir);
        c.globalAlpha=sin(u*PI)*(this.hazard?.39:.63);
        for(const side of [0,PI]){
          const r=side?143:171;
          arcRibbon(c,r,side-2.1*s.dir,side,17,'#fffdc8');
          arcRibbon(c,r-3,side-2.1*s.dir,side,10,hot?'#ffaa1e':'#00c7c1');
          arcRibbon(c,r+9,side-1.5*s.dir,side-.22*s.dir,4,'#ffffff')
        }
        c.restore();return
      }
      if(elapsed<-.044||elapsed>.192)return;
      const t=unit((elapsed+.044)/.236),u=out(t),right=s.dir;
      const r=s.range*(.84+.16*out(unit(1+elapsed/.044))),w=s.weapon==='spear'?18:26;
      c.save();c.translate(p.x,p.y+1);c.rotate(s.angle);
      c.scale(1,(s.combo===2?-1:1)*right);
      const start=-1.69+2.64*t*t;
      const end=-1.52+3.1*out(unit((elapsed+.044)/.134));
      c.globalAlpha=unit((1-t)*2)*(this.hazard?.5:.87);
      arcRibbon(c,r+6,start,end,w+19,hot?'#eb440c77':'#00488659');
      arcRibbon(c,r+2,start,end,w+4,'#fffbd8');
      const g=c.createLinearGradient(10,-r,74,r);
      g.addColorStop(0,this.gear.form===2?'#ff6c08':'#18c1bf');g.addColorStop(.42,this.gear.form===2?'#ffce30':'#50f9e0');g.addColorStop(1,'#fbfff8');
      arcRibbon(c,r-3,start+.055,end,w*.94,g);
      arcRibbon(c,r-w*.41,start+.44,end-0.1,6,'#dffff5');
      arcRibbon(c,r+12,start+.23,end-.29,6,'#fffce3');
      const span=end-start;
      for(let j=0;j<6;j++){
        const a=start+span*(.09+.126*j);
        arcRibbon(c,r-6-7*(j%3),a,a+span*(.07+.07*(j%3)),2.5+j%3,j%2?'#ffffffc4':'#ffffacb3')
      }
      for(let j=0;j<9;j++){
        const a=start+span*(.07+j*.105),rr=r+11+((j*17)%27)*u;
        c.save();c.translate(cos(a)*rr,sin(a)*rr);c.rotate(a);
        ellipse(c,0,0,2+(j%3),6+(j%5)*2,'#fffceb');
        c.restore();
      }
      c.restore()
    }
    opening(b){
      const c=this.c,u=unit(b.rest/BayBalance.threat.boss.recovery);
      c.save();c.translate(b.x,b.y+b.r*.79);
      // Short gold brackets recede as the punish window closes.
      c.globalAlpha=.55+.45*unit(u*4);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.translate(b.r*(1.18+.17*u),0);
        c.beginPath();c.moveTo(-42*u,19);c.quadraticCurveTo(26,8,0,-16);
        c.strokeStyle='#813817';c.lineWidth=8;c.stroke();
        c.strokeStyle='#ffd158';c.lineWidth=5;c.stroke();
        poly(c,[-5,-15,3,-26,11,-15,3,-4],'#fff697','#723517',2);
        c.restore()
      }
      c.restore()
    }
    insideTell(o,p){
      if(o.mode==='shot'||o.caster?.freeze)return false;
      const dx=p.x-o.x,dy=p.y-o.y,r=o.hitRadius??o.r;
      const along=max(0,min(o.length,dx*cos(o.angle)+dy*sin(o.angle)));
      const gap=Math.hypot(dx-along*cos(o.angle),dy-along*sin(o.angle));
      return o.mode==='slam'?gap<=r:gap<r
    }
    // The otter's raised feet, scarf and weapon do not define collision.
    // Mark the simulation centre only while in a warned impact zone.
    pivot(p){
      const c=this.c;
      c.save();c.translate(p.x,p.y);
      ellipse(c,0,0,6,6,'#78152b');ellipse(c,0,0,3,3,'#fff9ce');
      for(let i=0;i<4;i++){
        c.rotate(PI/2);
        poly(c,[18,-4,10,0,18,4],'#ffdb64','#78152b',2)
      }
      c.restore()
    }
    shotAngles(o){
      const angles=[];
      if(o.mode==='slam'){
        const n=o.caster.type==='boss'?10:6;
        for(let i=0;i<n;i++)angles.push(o.angle+i*TAU/n);
      }else if(o.mode==='shot'){
        for(let i=0;i<o.count;i++)angles.push(o.angle+(i-(o.count-1)*.5)*o.spread);
      }else if(o.reef){
        for(const [n,spread,,,a] of BayReef.radial(o)){
          for(let i=0;i<n;i++)angles.push(a+(i-(n-1)*.5)*spread)
        }
      }
      return angles
    }
    // Both islands share a floor wash and an unobscured contour. Only
    // the simulation clocks move these markings, including while frozen.
    danger(o){this.tell(o,true)}
    tell(o,top){
      const c=this.c,r=o.hitRadius??o.r,t=unit(1-o.life/o.maxLife),frozen=o.caster?.freeze>0;
      const shot=o.mode==='shot',moon=o.reef==='moonfall',travelling=!!o.travelling;
      const soon=travelling?1:unit(1-o.life/.26);
      const ink=frozen?'#214277':'#751836',edge=frozen?'#72dcff':o.reef?'#ff4364':'#ff4627';
      const gold=frozen?'#dfffff':'#fff3a2';
      const stroke=(color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()};
      const outline=()=>{
        if(top){stroke(ink,8);stroke(edge,5)}
        else{c.fillStyle=edge;c.globalAlpha=shot?.085:.12+.08*t+.085*soon;c.fill()}
      };
      if(shot){
        // Dashed rails indicate travel after release. The inner arrows are
        // only cues for heading, never a damaging beam between the rails.
        for(const angle of this.shotAngles(o)){
          c.save();c.translate(o.x,o.y);c.rotate(angle);
          c.beginPath();c.roundRect(-r,-r,o.length+2*r,r*2,r);
          if(top){
            c.globalAlpha=.34+.26*t;
            c.setLineDash([10,19]);c.lineDashOffset=-t*29;
            stroke(ink,4);stroke(edge,2.5);c.setLineDash([]);
            c.globalAlpha=.55+.29*t;
            for(let x=96+t*28;x<o.length-16;x+=128){
              poly(c,[x-12,-7,x+7,0,x-12,7,x-7,0],gold,ink,2.5)
            }
          }else outline();
          c.restore()
        }
        if(top){
          c.save();c.translate(o.x,o.y);
          c.rotate(o.angle);c.translate(o.caster.r*1.25,0);
          ellipse(c,0,0,9+t*9,9+t*9,ink);
          ellipse(c,0,0,6+t*9,6+t*9,edge);
          star(c,0,0,5+t*5,gold);c.restore()
        }
        return
      }
      c.save();c.translate(o.x,o.y);
      if(o.length)c.rotate(o.angle);
      c.globalAlpha=travelling?.76:.82+.18*t;
      c.beginPath();
      if(o.length)c.roundRect(-r,-r,o.length+2*r,2*r,r);
      else c.arc(0,0,r,0,TAU);
      outline();
      if(!top){
        c.clip();
        c.globalAlpha=.13+.12*t;
        if(o.length){
          c.fillRect(-r,-r,(o.length+2*r)*t,2*r);
          c.globalAlpha=.48;
          for(let x=t*52;x<o.length+25;x+=89){
            poly(c,[x,-r*.45,x+29,0,x,r*.45,x+14,r*.45,x+43,0,x+14,-r*.45],gold)
          }
        }else{
          const g=c.createRadialGradient(0,0,.65*r,0,0,r);
          g.addColorStop(0,edge+'00');g.addColorStop(1,edge);
          c.globalAlpha=.55;ellipse(c,0,0,r,r,g);
          if(moon){
            c.globalAlpha=.95;c.beginPath();c.arc(0,0,28,-PI*.37,PI*1.08);
            c.bezierCurveTo(-22,9,8,3,11,-26);c.fillStyle=gold;c.fill();stroke(ink,2);
            star(c,13,2,10,'#fff7e6')
          }
        }
      }else if(o.length){
        // Rails fill in the direction of travel. Keep the actual remaining
        // swept capsule visible after the wind-up has turned into a rush.
        c.beginPath();
        for(const side of [-1,1]){
          const y=side*r;
          c.moveTo(0,y);c.lineTo(o.length*t,y)
        }
        stroke(gold,2.7+soon);
        for(const side of [-1,1]){
          const y=side*(r-12);
          for(let x=24+37*t;x<o.length-18;x+=91)
            poly(c,[x-10,y-6,x+7,y,x-10,y+6,x-5,y],gold,ink,2)
        }
        const x=o.length+r-12;
        poly(c,[x-19,-17,x+2,0,x-19,17,x-10,0],gold,ink,3);
      }else{
        const end=-PI/2+TAU*t;
        c.beginPath();c.arc(0,0,r,-PI/2,end);stroke(gold,2.6+soon);
        c.save();c.rotate(end);c.translate(r,0);
        ellipse(c,0,0,6+2*soon,6+2*soon,ink);
        star(c,0,0,7+3*soon,gold);c.restore();
        if(moon){
          for(let n=0;n<4;n++){
            c.rotate(PI/2);
            poly(c,[r+6,-10,r-13,0,r+6,10,r+3,0],gold,ink,2.2)
          }
        }else{
          // Each barb is aligned to one outgoing projectile, including
          // the offset, slower ink ring at half health.
          const angles=this.shotAngles(o);
          for(let i=0;i<angles.length;i++){
            c.save();c.rotate(angles[i]);c.translate(r,0);
            const slow=angles.length===24&&i>=12;
            const len=(slow?11:20)+8*t+9*soon;
            poly(c,[-5,-9,len,0,-5,9,0,0],slow?edge:gold,ink,2.5);
            if(!slow)poly(c,[1,-4,len-8,0,1,4],edge);
            c.restore()
          }
        }
      }
      c.restore()
    }
    object(o) {
      if(o.type==='gold')return BayShellFX.shot(this,o);
      if(o.type==='warning'||o.travelling)return this.tell(o,false);
      if((o.reef&&BayReef.object(this,o))||BaySkillFX.object(this,o))return;
      if(o.type==='pearl'&&!o.hits.size&&o.maxLife-o.life<.075)return;
      const c=this.c,r=o.r,t=1-o.life/o.maxLife;
      c.save();c.translate(o.x,o.y);c.rotate(o.angle);
      switch(o.type) {
        case 'pearl': case 'orb': {
          const orb=o.type==='orb',hot=this.gear.form===2;
          if(orb)c.rotate(PI/2);
          if(!orb){
            poly(c,[-r*4,0,0,-r*.87,0,r*.87],hot?'#fff189a1':'#b2f6ffac');
            ellipse(c,-r*2,-r*.56,r*.39,r*.11,'#fffdf0');
          }
          const g=c.createRadialGradient(-r*.34,-r*.4,0,0,0,r);
          g.addColorStop(0,'#fff');g.addColorStop(.29,orb?'#fff282':hot?'#ffed94':'#e5ffff');
          g.addColorStop(.79,orb?'#fc700a':hot?'#ffb62c':'#929bff');g.addColorStop(1,'#fff6f4');
          glow(c,0,0,r*2,hot||orb?'#ffc71b':'#36c7ff');
          ellipse(c,0,0,r+2,r+2,orb||hot?'#853a04':'#154c74');
          ellipse(c,0,0,r,r,g);
          star(c,-r*.33,-r*.35,r*.35,'white');
          if(orb||o.strong){
            c.rotate(this.t*10);
            arcRibbon(c,r+9,0,4.4,6,'#fff07a');
            arcRibbon(c,r+7,4,6,5,'#fff');
          }
          break;
        }
        case 'vortex': {
          const age=o.maxLife-o.life;
          c.rotate(-o.angle);
          c.globalAlpha=(this.hazard?.36:.64)*min(1,age*7,o.life*5);
          const water=c.createRadialGradient(0,0,0,0,0,r);
          water.addColorStop(0,'#092f6199');water.addColorStop(.34,'#097da68c');
          water.addColorStop(.78,'#07e3d074');water.addColorStop(.94,'#22eaec34');water.addColorStop(1,'#fffde200');
          ellipse(c,0,0,r,r,water);
          c.rotate(-this.t*3.1);
          for(let j=0;j<3;j++){
            c.rotate(TAU/3);
            for(const [a,b,w,col] of [[.27,1,.115,'#01b4cc9a'],[.37,.97,.067,'#30ffe4c9'],[.4,.87,.018,'#fffae4'],[.25,.61,.014,'#c7ffff']]){
              const n=30;
              c.beginPath();
              for(let k=0;k<=2*n;k++){
                const f=1-abs(1-k/n),d=a+(b-a)*f;
                const rr=r*(d-(k<=n?0:w*sin(f*PI))),ang=4.2*d+.33*sin(3*d);
                c.lineTo(cos(ang)*rr,sin(ang)*rr)
              }
              c.closePath();c.fillStyle=col;c.fill()
            }
            arcRibbon(c,r*.98,.43,2.14,r*.042,'#e8fffc');
            for(let z=0;z<7;z++){
              const frac=(z*.337+age*.88)%1,rad=r*(1-frac*.77),ang=z*1.71-3*frac;
              c.save();c.translate(rad*cos(ang),rad*sin(ang));c.rotate(ang);
              ellipse(c,0,0,2+(z%3),6+4*(z%2),'#eafff2e0');
              if(!(z%3))star(c,7,4,7);
              c.restore()
            }
          }
          if(o.special){
            c.lineWidth=4;c.strokeStyle='#ffe687';c.beginPath();
            c.arc(0,0,r*(1-.83*t),0,TAU);c.stroke()
          }
          break;
        }
        case 'shot':{
          poly(c,[-r*3.5,0,0,-r,0,r],'#eb331bb3');
          ellipse(c,-r*2.6,0,4,3,'#ffe392');
          ellipse(c,0,0,r+3,r+3,'#78122d');
          const g=c.createRadialGradient(-4,-5,0,0,0,r);
          g.addColorStop(0,'#fffde7');g.addColorStop(.38,'#ff8350');
          g.addColorStop(.78,'#c01225');g.addColorStop(1,'#ffdc73');
          ellipse(c,0,0,r,r,g);star(c,-4,-4,4,'#fffbe8');break;
        }
        case 'peel':
          c.rotate(-o.angle);c.globalAlpha=unit(o.life*3);c.scale(r/33,r/33);
          ellipse(c,0,6,32,7,'#53280044');
          path(c,'M -34 2 Q -28 -13 -10 -9 Q -6 -28 2 -14 Q 18 3 35 -4 Q 24 21 3 9 Q -7 5 -16 9 Q -31 12 -34 2Z','#ff9c08','#6a3309',3);
          path(c,'M -28 -2 Q -22 -13 -6 -2 Q 3 7 29 1 Q 17 11 -3 4 Q -19 -5 -28 2Z','#fff5a3');
          path(c,'M 0 -11 Q 0 -28 17 -23 Q 11 -10 0 -11','#97cf25','#496711',2);break;
        case 'wave':
          c.globalAlpha=unit((1-t)*4);
          c.scale(r/140,r/140);
          path(c,'M -63 -142 Q 22 -103 34 -21 Q 57 85 -51 142 Q -7 90 -12 40 Q -5 -50 -63 -142','#5df8ecb8','#fff6db',6);
          path(c,'M -50 -132 Q 35 -60 14 62 Q 20 -28 -50 -132','#0fc7b8');
          path(c,'M -18 -106 Q 13 -110 17 -69 Q 20 -45 5 -55 Q 22 -102 -18 -106 M -19 110 Q 40 77 22 26 Q 19 84 -19 110','#fffde9');
          for(let i=0;i<7;i++)ellipse(c,54-abs(3-i)*20,-122+i*39,4,9,'#fffeea');
          break;
        case 'hammer':
          c.rotate(this.t*26);
          arcRibbon(c,r*1.39,0,4.7,16,'#fffaca');arcRibbon(c,r*1.54,2.5,6.7,8,'#ffae10');
          if(this.gear.weapon==='hammer')this.gear.icon('hammer',this.gear.form,0,0,r*2.3);
          else c.drawImage(this.mobs[8].base,-r,-r,r*2,r*2);break;
      }
      c.restore();
    }
    particle(i){
      if(BaySkillFX.particle(this,i))return;
      const c=this.c,u=unit(i.t/i.life),q=1-u,t=i.t;
      c.save();c.translate(i.x,i.y);
      switch(i.type) {
        case 'splinters':{
          // Debris moves outward and then falls, with a shadow remaining
          // on the ground plane. The impact radius is shown by the fracture.
          c.globalAlpha=unit(2*q)*(this.hazard?.33:.96);
          for(let j=0;j<14;j++){
            const a=j*2.4+i.angle,d=i.r*(.6+.18*(j%3)+.43*out(u));
            const x=cos(a)*d,y=sin(a)*d,h=sin(PI*u)*(32+17*(j%4)),sz=(7+3*(j%3))*unit(2.6*q);
            ellipse(c,x,y,1.45*sz,.48*sz,'#53240b54');
            c.save();c.translate(x,y-h);c.rotate(a+u*(j%2?6:-5));c.scale(sz,sz);
            poly(c,[-1,-.52,.51,-1,1,.12,-.42,.87,-1,.43],j%3?'#9d5431':'#c97724','#643223',.17);
            poly(c,[-1,-.52,.51,-1,.32,0,-.42,.42],j%3?'#ffc56b':'#fff1ae');
            poly(c,[.51,-1,1,.12,.32,0],'#ffedc6');
            c.restore()
          }
          break;
        }
        case 'fracture':{
          c.rotate(i.angle);
          const reach=i.r*(.93+.07*out(unit(u*5)));
          const hot=this.gear.form===2,edge=hot?'#ff8529':'#52e5f2';
          const wave=c.createRadialGradient(0,0,0,0,0,reach*1.08);
          wave.addColorStop(0,'#ffeb6300');wave.addColorStop(.44,edge+'29');
          wave.addColorStop(.84,edge+'7c');wave.addColorStop(.91,'#fff8ca94');wave.addColorStop(1,edge+'00');
          c.globalAlpha=q*(this.hazard?.45:.86);ellipse(c,0,0,reach*1.08,reach*1.08,wave);
          for(let j=0;j<5;j++){
            const a=j*TAU/5+u*.36;
            arcRibbon(c,reach*(1.07+u*.22),a,a+.96,q*11,'#ffffea');
            arcRibbon(c,reach*(1.1+u*.22),a+.27,a+.92,q*6,edge)
          }
          for(let j=0;j<11;j++){
            c.rotate(TAU/11);
            const r=reach*(.69+(j*13%7)/19),w=6*q;
            poly(c,[25,0,r*.47,w+11,r*.65,0,r,7,r*.61,-w,r*.45,9-w],'#742f008c','#ffed9d',1.8*q);
            if(j%2===0)star(c,r,6,10*q);
            const end=reach*(.84+(j*23%11)/52+.11*u);
            poly(c,[end,0,r*.9,-w*1.7,r*.56,2,r*.88,w*.8],j%3?'#fff6c6':'#fcb731',edge,1.5*q);
          }break;
        }
        case 'muzzle':{
          c.rotate(i.angle);c.globalAlpha=unit(q*2.5)*(.53+.47*this.flash)*(this.hazard?.62:1);
          const k=(i.heavy?1.25:.8)*(.75+u)*q;
          c.scale(k,k);
          if(this.flash)glow(c,12,0,92,i.hot?'#ff9717':'#a2f4ff');
          const rays=i.special?5:i.combo===2?2:1;
          const edge=i.hot?'#ff9800':'#34e4ff';
          for(let j=0;j<rays;j++){
            c.save();c.rotate((j-(rays-1)/2)*(i.special?.22:.146));
            const x=(j%2?72:101)*(1+.13*u),y=rays===1?16:7;
            poly(c,[-9,0,25,-y,x,0,28,y],'#fffbd2',edge,3);
            c.restore()
          }
          c.scale(.5,1);
          arcRibbon(c,37+u*34,-1.9,1.9,6,edge);
          arcRibbon(c,31+u*34,-1.5,1.5,5,'#fff9c4');
          star(c,15,0,28,'white');break;
        }
        case 'bolt':{
          c.globalAlpha=unit(q*2.7)*(.55+.45*this.flash);
          c.beginPath();c.moveTo(0,0);
          for(let n=1;n<9;n++)c.lineTo(i.dx*n/9+sin(n*8.1+t*60)*11,i.dy*n/9+cos(n*3.4-t*62)*14);
          c.lineTo(i.dx,i.dy);
          for(const [color,width] of [['#ff931a9c',14],['#ffe535',8],['#fffde6',3]]){
            c.lineWidth=width;c.strokeStyle=color;c.stroke()
          }break;
        }
        case 'thrust':{
          c.rotate(i.angle);c.globalAlpha=unit(1.7*q)*(this.hazard?.54:.92);
          // Normal thrusts resolve the whole lane on frame zero. Q travels
          // along its lane, so its wake follows the active lunge instead.
          const len=i.special?i.len*unit((i.t+.009)/.18):i.len;
          const r=i.r*(.79+.21*q),hot=this.gear.form===2;
          const inner=hot?'#ffc641':'#74ffed',edge=hot?'#db7215':'#008ea3';
          const tail=len*(.09+.59*u);
          poly(c,[tail,0,len*.81,-r*.35,len,0,len*.81,r*.35],edge+'89','#ffffd9',2.5);
          poly(c,[tail,0,len*.82,-r*.16,len,0,len*.82,r*.16],inner);
          poly(c,[tail,0,len*.74,-3,len,0,len*.74,3],'#fffdee');
          for(const dir of [-1,1]){
            const h=dir*r*(.47+u*.38);
            poly(c,[tail,h*.76,len*.71,h*.67,len*.94,h*.35,len*.73,h],inner+'a8','#ffffff',1.3);
            ellipse(c,len*(.59+u*.37),1.15*h,11*q,2.2*q,'#fffde7')
          }
          star(c,len,0,(i.heavy?11:8)*q);break;
        }
        case 'ghost':
          c.globalAlpha=.34*q;this.heroPose(1,0,0,i.dir,.19);break;
        case 'gone':{
          c.globalAlpha=unit(q*1.77)*(this.hazard?.62:.99);const e=i.enemy;
          const flight=(i.rare?.68:i.crit?1.5:1.12)*out(u);
          c.translate(cos(i.angle)*flight*97,sin(i.angle)*flight*75-sin(PI*u)*(i.crit?73:44));
          c.rotate((cos(i.angle)<0?-1:1)*(i.rare?.42:1.52)*u);
          const sz=unit(q*1.63),squash=.14*cos(u*PI*3)*q;
          c.scale(sz*(1+squash),sz*(1-squash));
          if(!this.in3D||!this.model.actor(c,e,0,e.r*.77,this.foeScale(e)))
            this.foe({...e,x:0,y:0},u+.001);
          break;
        }
        case 'riposte':{
          // Hammer rebounds as a broken clamshell. Spear leaves a narrow
          // wake in the thrust direction. Animation never consumes RNG.
          c.rotate(i.angle);c.globalAlpha=unit(q*2)*(.63+.37*this.flash)*(this.hazard?.46:.96);
          const r=max(40,i.r),wave=out(u);
          const base=i.spear?'#146577':'#a84c16',rim=i.spear?'#67ffe5':'#ffe563';
          const radius=r*(.69+wave*.99);
          if(i.spear)c.scale(1.2,.62);
          for(const sign of [-1,1]){
            c.save();c.scale(1,sign);
            const start=.08+.45*u,end=(i.spear?1.07:1.81)+u*.58;
            arcRibbon(c,radius+3,start,end,18*q,base);
            arcRibbon(c,radius+2,start,end,14*q,rim);
            arcRibbon(c,radius-1,start+.08,end-.1,7*q,'#ffffe8');
            c.rotate(start+.19);
            star(c,radius-2,0,12*q,'#fffddd');
            c.restore()
          }
          for(let j=-2;j<=2;j++){
            c.save();c.rotate(j*(i.spear?.23:.61));
            const x=radius+(j%2?31:9)*wave,w=(i.spear?6:10)*q;
            poly(c,[x-22*q,0,x,-w,x+(i.spear?49:23)*q,0,x,w],rim,base,2*q);
            poly(c,[x-19*q,0,x,-w*.8,x+(i.spear?44:19)*q,0],'#fffde5');
            c.restore()
          }
          break
        }
        case 'impact':{
          if(i.solid){BayShellFX.contact(this,i,u);break}
          const r=i.radius*(1+sin(u*PI)*.11)*unit(q*2);
          c.rotate(i.angle);c.globalAlpha=unit(q*1.7)*(.64+.36*this.flash)*(this.hazard?.71:1);
          if(i.kind==='spear')c.scale(1.46,.7);
          if(i.kind==='pearl'){
            c.beginPath();c.arc(0,0,r*(.4+1.23*out(u)),0,TAU);c.lineWidth=4*q;c.strokeStyle='#affbff';c.stroke()
          }
          if(i.crit){
            for(let side of [-1,1]){
              const x=r*(1.14+u*.56)*side;
              star(c,x,0,13*q,'#ffee65')
            }
          }
          c.translate(i.main?-14:0,0);
          if(i.main||i.big){
            if(this.flash)glow(c,0,0,1.34*r,i.color+'94');
            // A split rim on the struck side breaks away from the
            // compressed core. Keep the target's far edge uncovered.
            if(i.main){
              c.save();c.scale(i.kind==='spear'?.39:.64,1);
              const ring=r*(.82+.91*out(u));
              arcRibbon(c,ring,-1.29,1.29,9*q,i.color);
              arcRibbon(c,ring-2,-1.07,1.07,4*q,'#fffde9');
              c.restore()
            }
            c.save();c.rotate(-1.2);
            for(let j=0;j<6;j++){
              const end=r*(1.16+.55*(j%3)/2+u*.81);
              c.rotate(.38+.04*sin(j));
              poly(c,[r*.32,0,r*.66,-4*q,end,0,r*.73,4*q],j%2?'#fff59b':'#ffffff','#ffab27',1.3*q)
            }
            c.restore()
          }
          impact(c,r*(i.main?.86:.91)*(1-.36*out(u)),i.big);break;
        }
        case 'chip':{
          c.translate(i.vx*t,i.vy*t+274*t*t);c.rotate(i.angle+i.spin*t);
          c.globalAlpha=unit(q*2)*(this.hazard?.57:.95);const n=i.size*(.4+q*.45);
          if(i.spark)star(c,0,0,n*1.2,i.col);
          else poly(c,[-n,0,n,-.45*n,n*1.6,.24*n,n*.74,n*.44],i.col,i.col==='#ff9e0a'?'#86340e':'#ffffce',1.3);
          break;
        }
        case 'ring':{
          const r=i.r*out(u);c.globalAlpha=unit(q*1.6);
          if(i.undertow){
            c.globalAlpha*=this.hazard?.31:.62;
            for(let j=0;j<4;j++){
              c.rotate(PI/2);
              arcRibbon(c,r,.08,.98,10*q,'#e6fff8');
              arcRibbon(c,r+7,.28,1.05,5*q,'#65f4d5')
            }
            break
          }
          if(i.juice){
            const g=c.createRadialGradient(0,0,0,0,0,max(1,r));
            g.addColorStop(0,'#ffbf1704');g.addColorStop(.75,'#ffc21224');g.addColorStop(1,'#ffcc2399');
            ellipse(c,0,0,r,r,g)
          }
          c.strokeStyle=i.col;c.lineWidth=4+q*21;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
          c.strokeStyle='#fff8d3';c.lineWidth=2+q*6;c.stroke();
          for(let j=0;j<13;j++)star(c,cos(j*TAU/13)*r,sin(j*TAU/13)*r,11*q,'#fff9b2');break;
        }
        case 'pull':{
          const radius=i.r*(1-.83*u*u);
          c.globalAlpha=unit(q*3)*(this.hazard?.48:.88);c.rotate(.79*u);
          for(let j=0;j<6;j++){
            c.rotate(TAU/6);
            arcRibbon(c,radius,-.42,.42,8*q,'#e4fef0');
            arcRibbon(c,radius+6,-.07,.56,5*q,'#0f87bb');
            poly(c,[radius-30,0,radius-4,-10,radius-10,0,radius-4,10],'#a8fff7','#05849f',1.7)
          }
          break
        }
        case 'catch':{
          c.rotate(Math.atan2(i.dy,i.dx));
          const d=Math.hypot(i.dx,i.dy);
          c.globalAlpha=unit(q*2);
          for(let j=0;j<3;j++){
            const x=d*(1-out(unit(u*1.05-.04*j)));
            star(c,x,14*(j-1),10*q,'#ffffe2');
            poly(c,[x,14*(j-1),x+min(65,d-x),14*(j-1)+4,x+8,14*(j-1)-4],'#fff197')
          }
          break
        }
        case 'salute':{
          const p=this.sim.player;
          const edge=this.stage.roaming?this.stage.halfW-154:726;
          const x=max(this.stage.x-edge,min(this.stage.x+edge,p.x+(i.combo?110:-110)));
          c.translate(x-i.x,p.y-i.y+(p.y<this.stage.y-280?96:-119)-out(u)*20);
          c.rotate(i.combo?-.106:.041);
          const k=.93+.1*sin(u*PI)+.08*sin(min(1,u*4)*PI);
          c.scale(k,k);c.globalAlpha=unit(q*4);
          c.font='900 25px "Microsoft YaHei", sans-serif';c.textAlign='center';c.textBaseline='middle';
          c.lineWidth=7;c.strokeStyle=i.combo?'#68240c':'#073f53';c.strokeText(i.txt,0,0);
          c.fillStyle=i.combo?'#ffde6f':'#adfff4';c.fillText(i.txt,0,0);
          star(c,-c.measureText(i.txt).width/2-12,-1,8,c.fillStyle);
          break
        }
        case 'number':{
          c.globalAlpha=unit(q*3.5)*(this.hazard&&!i.heal&&!i.hurt?.82:1);
          const punch=i.crit?.29:i.big?.19:.12;
          const k=(.96+punch*sin(min(1,u*4.5)*PI))*min(1,.89+u*2);
          const rise=max(0,min(i.y-this.stage.y+(this.stage.roaming?this.stage.halfH-113:382),i.big?80:63));
          c.translate(i.dx*out(u),-out(u)*rise+u*u*23);c.rotate(i.big?-.135:-.049);c.scale(k,k);
          c.font='italic 1000 '+(i.crit?48:i.big?40:i.hurt?36:32)+'px "Arial Black",Arial,"Microsoft YaHei",sans-serif';
          c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
          c.strokeStyle=i.heal?'#004432':i.hurt?'#741617':'#46200f';c.lineWidth=i.big?10:7;
          c.strokeText(i.txt,1,2);c.strokeText(i.txt,0,0);
          const g=c.createLinearGradient(0,-23,0,22);
          g.addColorStop(0,i.heal?'#edffa6':i.hurt?'#ffe6c4':i.big?'#fff78e':'#fff');
          g.addColorStop(1,i.heal?'#4dfc86':i.hurt?'#ff5849':i.big?'#ffad00':'#fff6d2');
          c.fillStyle=g;c.fillText(i.txt,0,0);c.strokeStyle=g;c.lineWidth=1.6;c.strokeText(i.txt,0,0);break;
        }
      }
      c.restore();
    }
  }
  globalThis.BayPaint=BayPaint;
  globalThis.BayDraw={ellipse,path,poly,star,glow,unit,out,canvas};
})();
