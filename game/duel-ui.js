// 破潮 · play, briefing, pause and score sheet share a brush and a single
// live scene. Logic and timers always come from the current simulation.
(() => {
  'use strict';
  const {poly,path,star,ellipse,unit,out}=BayDraw;
  const {PI,sin,cos,min,max}=Math;
  const ink='#142a35',cream='#fff4cf',gold='#ffd266',foam='#92ffe5';
  const entries=[
    ['attack','J','连锤','attackCd','attackMax'],
    ['special','K','聚潮','specialCd','specialMax'],
    ['dash','空格','闪避','dashCd','dashMax'],
    ['orange','R','橘爆','orangeCd','orangeMax']
  ];
  function brush(c,x,y,w,h,col){
    c.save();c.translate(x,y);c.scale(w/200,h/100);
    path(c,'M-94 -45 L-55 -46 L-73 -49 Q45 -53 97 -46 L78 -44 L103 -41 L92 -26 L99 -22 L90 -17 L94 -2 L84 3 L96 16 L88 19 L101 35 L83 30 L94 42 L41 41 L79 46 Q-30 44 -97 49 L-86 43 L-103 40 L-88 30 L-96 22 L-91 12 L-102 5 L-90 -4 L-96 -15 L-89 -19 L-103 -28 L-83 -33Z',col);
    path(c,'M-98 53L-68 48L-10 50Z M-78 -52L20 -54L-33 -51Z M88 41L105 44L98 39Z',col);
    c.restore()
  }
  function word(c,str,x,y,size,color,edge=0,outline=ink,font='"STXingkai","STKaiti","KaiTi","Microsoft YaHei"'){
    c.save();c.font='normal '+size+'px '+font+',sans-serif';c.textAlign='center';c.textBaseline='middle';
    if(edge){c.strokeStyle=outline;c.lineWidth=edge;c.strokeText(str,x,y)}
    c.fillStyle=color;c.fillText(str,x,y);c.restore()
  }
  class BayDuelUI extends BayUI{
    constructor(c,images,app){
      super(c,images,app);
      app.paint.lowMotion=this.lowMotion;
      this.resetDuel()
    }
    resetDuel(){this.stormWarned=false;this.wounds=new WeakMap();this.lastCd=this.readyAt=null;this.meter=null}
    banner(id,label,x,y,w=310){
      const c=this.c,hot=!!this.zone(id,x-w*.5,y-39,w,78);
      c.save();c.translate(x,y);c.rotate(-.018);
      if(hot&&!this.lowMotion)c.scale(1.043,1.043);
      brush(c,0,5,w+5,74,'#572d28');
      brush(c,0,0,w,74,hot?'#e85422':'#b7361e');
      brush(c,0,0,w-10,65,this.grain);
      for(const side of [-1,1]){
        const dx=side*(w/2-39+(hot?4:0));
        star(c,dx,1,8,gold);star(c,dx,1,4,cream)
      }
      word(c,label,0,0,40,cream,3,'#723626');
      c.restore()
    }
    option(id,label,x,y,w=164){
      const hot=this.zone(id,x-w/2,y-23,w,46);
      brush(this.c,x,y,w,43,hot?'#ab3e20':'#0c2633f9');
      if(this.app.mode!=='menu')this.line(x-w*.37,y+20,w*.74,hot?cream:'#ab8e5c');
      this.text(label,x,y,21,hot?cream:gold,ink,1,w-21)
    }
    menu(){
      const c=this.c,a=this.app,v=a.paint,t=this.lowMotion?1:a.t;
      if(globalThis.BAY_SURVEY){BayFolio.title(this,word,t);this.startMenu(1244,t);return}
      c.drawImage(v.a.surge124,0,0,1600,900);
      // Sea spray is lit against the dark body of the ship and moves across
      // the real-time hero. The background is a single unmorphed painting.
      c.save();
      for(let i=0;i<214;i++){
        const j=i*.671,u=(t*(.32+i%5*.063)+j)%1;
        const x=162+i*63%860-u*(32+i%41),y=452+(i*135)%146-4*u*(1-u)*(12+i%68);
        c.globalAlpha=sin(PI*u)*.84;ellipse(c,x,y,.6+i%3*.55,1+i%4*.42,i%3?'#fff9db':'#ffc253');
      }
      c.restore();
      const x=346,y=741,k=2.03;
      c.save();c.translate(x,y);c.scale(k,k);
      const model=v.model,ok=v.use3D&&model.ready&&model.render({t,studio:true,storm:true,weapon:'hammer',form:0,rangeRank:0,
        yaw:1.19+sin(t*.8)*.11,headTurn:.13+sin(t*.9)*.06,side:1,hand:1,motion:.5,
        run:0,stride:0,dash:false,charge:-1,ready:{combo:1,level:0},night:false,flashStrength:v.flash},[]);
      if(ok){
        const shadow=this.heroShade??=BayDraw.canvas(485,154),q=shadow.getContext('2d');
        q.clearRect(0,0,485,154);q.save();q.translate(200,47);q.transform(.91,.04,-.64,-.29,0,0);model.draw(q,0,0);q.restore();
        q.globalCompositeOperation='source-in';q.fillStyle='#65364f54';q.fillRect(0,0,485,154);q.globalCompositeOperation='source-over';
        c.drawImage(shadow,-200,-47);
        c.save();c.globalAlpha=.33;c.transform(1,.02,-.26,-.44,0,0);model.draw(c,0,0);c.restore();
        v.gear.ground(0,0,132);model.draw(c,0,0)
      }else{
        v.gear.ground(0,0,132);v.gear.draw(0,0,-60,1,0,null,165,t)
      }
      c.restore();BayCove.breeze(c,t,this.lowMotion);
      c.save();
      const wash=c.createLinearGradient(940,0,1440,0);
      wash.addColorStop(0,'#041b2a00');wash.addColorStop(1,'#02172370');
      c.fillStyle=wash;c.fillRect(940,0,660,900);
      const xx=1244;
      this.line(xx-177,213,56,'#fbd998');this.line(xx+121,213,56,'#fbd998');
      word(c,'橘 子 海 湾',xx,214,36,'#ffdf91',2,'#492b18','"STKaiti","KaiTi"');
      c.translate(xx-12,359);c.rotate(-.11);
      for(let j=0;j<2;j++){
        const glyph=j?'潮':'破',dx=j?108:-95,dy=j?6:-4,f=j?216:228;
        word(c,glyph,dx+1,dy+6,f,'#7f3d29',8,'#061826');
        word(c,glyph,dx,dy,f,this.gradient(-100,205,'#fffae2','#fff6d3','#e99938'),2,'#ffe9aa')
      }
      path(c,'M-220 126 Q-116 97 234 106 Q-13 100 -223 137 L-186 130 L-212 136Z M-190 141L-88 124L-201 149Z','#ea6633');
      path(c,'M-176 125 Q-28 102 205 104 L116 101Z','#ffd78e');
      c.restore();
      this.text(globalThis.BAY_CROSSING?'序章    ·    失踪的橘灯号':'趁潮水涌来前，迎战锚钳将军',xx,530,23,cream,ink,3);
      this.startMenu(xx,t)
    }
    startMenu(xx,t){
      const a=this.app,c=this.c;
      const over=this.zone('start',1046,586,396,91);
      const col=over?'#ffe299':'#ffc368',dy=over&&!this.lowMotion?-4:0;
      c.save();c.translate(xx,631+dy);
      this.strokeWash(0,2,365,71,'#70291f');
      this.strokeWash(0,-2,362,65,over?'#e95121':'#bb3424');
      for(const d of [-1,1]){
        const tip=d*(129+4*sin(t*3));star(c,tip,0,10,col);star(c,tip,0,4,cream);
      }
      word(c,globalThis.BAY_CROSSING?'启 程':'迎  战',0,-1,47,cream,2,'#84210d','"STKaiti","KaiTi"');c.restore();
      if(globalThis.BAY_CROSSING){
        this.option('practice','重锤试炼',xx-95,718,173);
        this.option('help','航海指南',xx+95,718,173);
        this.option('replay-film',a.touch?'重看序章':'V    重看序章',xx,781,189);
        // Display only the public build number. Tapes keep their own rules tag.
        const build=document.documentElement.dataset.version;
        if(build)this.text('早期试玩   ·   '+build,xx,854,21,'#a9c8c6',ink,2,300);
      }else this.text(a.touch?'见金光，再点普攻击回铁锚':'见金光，再按 J 或左键击回铁锚',xx,708,21,'#ffe2a3',ink,4);
      this.option('sound',a.muted?'声音 · 关':'声音 · 开',1481,53,155);
      if(!globalThis.BAY_SURVEY)this.legend(865)
    }
    legend(y){
      const c=this.c,touch=this.app.touch;
      c.save();c.fillStyle=this.gradient(y-89,141,'#03172300','#021724d9','#031521');
      c.fillRect(0,y-89,1600,150);
      if(globalThis.BAY_CROSSING)this.text(touch?'左手移动     ·     右手出招     ·     中立守卫受击后反击':'WASD  移动      J / 左键  普攻      K / 右键  武器技      空格  身法      R  人物技      E  互动      N  海图',800,y,22,cream,ink,3,1260);
      else this.text(touch?'左手滑动移动     ·     右手点按出招     ·     见金光再点连锤击回铁锚':
        'WASD  移动       J / 左键  连锤       K / 右键  聚潮       空格  闪避       R  橘爆回血',800,y,22,cream,ink,3,1176);
      c.restore()
    }
    bar(o,x,y,w,h,boss=false){
      const c=this.c,k=unit(o.hp/o.maxHp),t=this.app.game.time;
      let b=this.wounds.get(o);
      if(!b){b={before:k,k,t};this.wounds.set(o,b)}
      if(b.k!==k){b.before=b.k;b.k=k;b.t=t}
      const ghost=unit((t-b.t-.09)/.37);
      c.save();c.translate(x,y);
      const pts=[0,0,w+8,0,w-5,h,0,h];
      poly(c,pts,'#472830',ink,8);poly(c,pts,null,'#ffdd95',3);c.clip();
      c.fillStyle=cream;c.fillRect(0,0,(w+8)*(b.before+(k-b.before)*ghost),h);
      c.fillStyle=boss?'#ad3843':'#ca3825';c.fillRect(0,0,(w+8)*k,h);
      c.fillStyle=boss?'#e96156':'#ff7441';c.fillRect(0,1,(w+8)*k,h*.47);
      c.fillStyle='#ffec9680';c.fillRect(0,1,(w+8)*k,2);
      for(let i=1;i<(boss?8:5);i++){const X=w*i/(boss?8:5);poly(c,[X,0,X+3,0,X-2,h,X-5,h],'#54232e99')}
      c.restore()
    }
    player(g){
      const c=this.c,p=g.player,a=this.app;
      c.save();c.fillStyle=this.gradient(0,134,'#021520da','#02152070','#02152000');
      c.fillRect(0,0,1600,134);c.restore();
      this.bar(p,78,44,278,17);
      this.text(p.hp+' / '+p.maxHp,302,26,19,cream,ink,4);
      ellipse(c,63,57,41,41,ink);ellipse(c,63,57,38,38,'#f5d28d');
      if(globalThis.BAY_SURVEY)this.clipArt(this.a.horizon,[1040,0,560,560],27,21,72,72,36);
      else this.clipArt(this.a.hud,[18,10,132,124],27,21,72,72,36);
      const count=p.combo===3&&p.attackCd>.09?3:p.combo%3;
      for(let j=0;j<3;j++){
        const x=122+j*28,y=76;
        poly(c,[x-10,y,x,y-7,x+10,y,x,y+7],j<count?gold:'#122534',j<count?cream:'#e3ba7f',1.7)
      }
      this.text(BayWeapons.names[g.weapon],153,26,20,cream,ink,4);
      const left=g.crossing?Math.floor(g.time-g.crossing.at):max(0,g.trial.duration-g.time),danger=!g.crossing&&left<6;
      this.text(g.crossing?String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'):'00:'+String(Math.ceil(left)).padStart(2,'0'),1416,48,38,danger?'#ffa862':cream,ink,4);
      this.line(1350,78,131,'#d6aa68');
      const hot=this.zone('pause',1491,14,96,85);
      ellipse(c,1539,51,29,29,hot?cream:gold);ellipse(c,1539,51,27,27,hot?'#a03926':'#0e2530');
      for(const dx of [-7,7]){c.fillStyle=cream;c.fillRect(1536+dx,40,6,22)}
    }
    opponent(g){
      const a=this.app,c=this.c,cap=g.captains.active,m=g.captains.tell,b=a.paint.duelBeat;
      let prompt='',tone=cream;
      if(cap){
        const open=g.trial.open,safe=m&&!BayCaptains.contains(m,g.player);
        const done=b?.counter&&a.paint.t-b.at<.85;
        const hot=BayTrial.canBat(g);
        if(m?.mode==='anchor'){
          prompt=m.spent?'错过时机  ·  撤出红圈':safe?'已出圈  ·  等待返潮':hot?
            (a.touch?'再点攻击  ·  击回铁锚':'再按 J / 左键  ·  击回铁锚'):'等金光再攻击  /  撤出红圈';
          tone=hot?gold:safe?foam:cream
        }else if(m?.mode==='cross'){
          prompt=m.echo?'回旋斩  ·  再移一步':'十字斩  ·  走向斜角';
          tone=safe?foam:'#ffab83'
        }else if(m){
          prompt='返潮  ·  进内圈';tone=safe?foam:'#ffe095'
        }else if(g.trial.reflection){prompt='';}
        else if(g.trial.stagger>0){prompt='倒地  ·  追击';tone=gold}
        else if(open||done){prompt=done?'漂亮的反击！':'将军露出破绽了！';tone=gold}
        else if(cap.rest)prompt='追击';
        this.bar(cap,534,50,527,13,true);
        if(g.trial.bell)[prompt,tone]=BayBellFX.hud(this,g,prompt,tone);
        word(c,'锚 钳 将 军',800,27,27,cream,3,ink,'"STKaiti","KaiTi"');
        for(const side of [-1,1]){
          star(c,800+side*274,57,10,gold);star(c,800+side*274,57,5,cream)
        }
        if(prompt){
          const col=hot?'#77301bed':m&&!safe?'#532335de':'#0a2635dd';
          const w=max(204,prompt.length*25+64);
          this.strokeWash(800,101,w,42,col);
          this.text(prompt,800,100,hot?25:23,tone,ink,2,w-30);
        }
        if(g.trial.press){
          const q=1-BayBreaker.phase(g.trial.press);
          c.fillStyle=tone;c.fillRect(800-173*q,128,346*q,5)
        }else if(m||open||g.trial.stagger>0){
          const q=m?m.life/m.maxLife:unit(cap.rest/(open?BayCaptains.cfg[1].rest:BayTrial.cfg.stagger));
          c.fillStyle=tone;c.fillRect(800-173*q,126,346*q,3)
        }
      }else{
        const remaining=Math.ceil(g.trial.captainAt-g.time);
        prompt=remaining<=3?'听，锚链响了！':g.time<3?'蟹群围上来了！':'小心冲锋！';
        this.text(prompt,800,47,26,remaining<=3?gold:cream,ink,4);
        for(const d of [-1,1])star(c,800+d*136,48,7,gold);
      }
    }
    deck(g){
      const c=this.c,a=this.app,p=g.player,touch=a.touch,bat=BayTrial.canBat(g),armed=BayShell.armed(g)&&!g.captains.tell&&!g.trial.reflection;
      const r=touch?55:34,y=touch?806:827;
      const start=touch?1040:621,step=touch?146:119;
      if(!touch){
        c.fillStyle=this.gradient(757,144,'#03162b00','#03162b51','#021725eb');c.fillRect(0,757,1600,144);
        this.line(587,829,425,'#e3bb7d')
      }
      for(const [i,[id,key,name,cd,mx]] of entries.entries()){
        const x=start+step*i,remain=p[cd];
        const hot=this.zone(id,x-r-6,y-r-6,2*r+12,2*r+31),lit=!i&&(armed||bat);
        ellipse(c,x,y,r+6,r+6,ink);ellipse(c,x,y,r+4,r+4,lit?gold:hot?cream:'#e9b875');
        ellipse(c,x,y,r+1,r+1,'#173844');
        if(lit){c.save();c.translate(x,y);c.rotate(a.t*3);star(c,r+9,0,8,gold);star(c,-r-9,0,8,cream);c.restore()}
        if(!i)a.paint.gear.icon('hammer',0,x,y-2,r*1.83,-.68);
        else if(i===1)this.clipArt(this.a.moves,[2,2,508,508],x-r+2,y-r+2,2*r-4,2*r-4,r);
        else this.talent(i===2?'dash':'orange',x-r+2,y-r+2,2*r-4,r);
        if(i&&remain>0){
          c.fillStyle='#0b192dc9';c.beginPath();c.moveTo(x,y);c.arc(x,y,r,-PI/2,PI*2*unit(remain/p[mx])-PI/2);c.fill();
          c.save();c.lineWidth=3;c.strokeStyle=cream;c.beginPath();
          c.arc(x,y,r-2,-PI/2,PI*2*unit(remain/p[mx])-PI/2);c.stroke();c.restore()
        }
        this.text(!i&&bat?(touch?'弹锚':'J 弹锚'):touch?name:key+' '+name,x,y+r+11,21,lit?gold:cream,ink,5);
      }
      if(armed){
        const x=touch?1040:473,ty=touch?711:827;
        brush(c,x,ty,202,51,'#74321ef2');
        this.text(touch?'再点连锤引爆':'再按普攻引爆',x,ty,22,gold,ink,2);
      }
      if(a.stick){
        const s=a.stick;ellipse(c,s.x,s.y,80,80,'#06243d83');ellipse(c,s.x+56*s.dx,s.y+56*s.dy,34,34,'#fff6d6cf')
      }
    }
    cloth(){
      const c=this.c;
      c.save();c.translate(800,449);c.lineJoin='round';
      const border='M -404 -260 L -369 -269 Q 0 -289 369 -269 L 404 -260 Q 378 -39 397 237 L 377 259 Q 0 287 -377 259 L -397 237 Q -378 -39 -404 -260 Z';
      // The sheet is a sail on a spar. Keep the thread size in screen pixels.
      c.save();c.translate(0,10);path(c,border,'#10192384',ink,6);c.restore();
      path(c,border,this.gradient(-280,552,'#144253','#123443','#0d2731'),ink,6);
      path(c,border,this.grain,'#e2b869',3);
      c.save();c.scale(.967,.96);path(c,border,null,'#87b7a18c',1.8);
      c.scale(.982,.982);c.setLineDash([8,7]);path(c,border,null,'#e3b76899',1.6);c.restore();
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        path(c,'M385 -252 Q399 -177 381 -130 L371 -169 L352 -137 L358 -255Z','#a43b25',ink,3);
        path(c,'M357 -179 L370 -197 L384 -179 L370 -161Z','#d8893c','#ffdc92',2);
        star(c,370,-179,7,cream);
        path(c,'M278 252 Q305 229 328 237 Q315 228 294 226 Q327 198 359 221 Q338 211 348 194 Q354 185 367 192 Q362 182 350 184 Q325 186 325 208 Q294 202 262 227 Q283 214 306 216 Q265 224 235 250Z','#446f70');
        path(c,'M245 245 Q282 212 313 217 Q293 222 290 228 Q319 207 346 218 Q326 200 348 185',null,'#b99b64',2);
        c.restore()
      }
      c.save();c.translate(0,-259);
      path(c,'M-446 -9 Q-74 -29 446 -9 V9 Q9 -9 -446 9Z',this.gradient(-16,24,'#9d5535','#ffcd6e','#65351d'),ink,5);
      for(const d of [-1,1]){
        c.save();c.scale(d,1);
        for(const x of [347,361,375,420,434])path(c,'M'+x+' -14l-6 20q6 6 12 1l5 -20q-4 -6 -11 -1Z','#fcda8b','#714122',2);
        c.restore()
      }
      c.restore();
      this.compass(0,-265,52,1);c.restore();
      if(this.app.mode!=='pause')this.line(502,361,596,'#c69755');
      if(this.app.mode!=='pause')this.line(502,500,596,'#c69755')
    }
    summary(g){
      const c=this.c,a=this.app,paused=a.mode==='pause',stats=a.mode==='stats',win=a.mode==='win';
      const title=paused?'歇 息':stats?'战 况':win?'破 潮':'惜 败';
      c.fillStyle='#0d203379';c.fillRect(0,0,1600,900);
      this.cloth();
      word(c,title,800,261,72,win?gold:cream);
      for(const sign of [-1,1]){star(c,800+sign*150,261,11,gold);star(c,800+sign*174,261,5,cream)}
      if(paused){
        this.text('铁锚落下前，脚下的红圈会闪过一道金光。',800,327,23,gold,ink,1,690);
        this.text('不想硬接，就看看锚落地以后，海浪往哪里走。',800,371,22,cream);
        this.text('金贝亮起时再点普攻，它就会炸开。受了伤，别忘了吃橘子。',800,410,20,foam);
        this.option('slow',a.paint.slow?'慢动作  开':'慢动作  关',544,649,161);
        this.option('sound',a.muted?'声音  关':'声音  开',560,475);
        this.option('shake',a.paint.shakeOn?'震动  开':'震动  关',800,475);
        this.option('flash','闪光  '+Math.round(a.paint.flash*100)+'%',1040,475);
        this.option('full','全屏切换',560,539);
        this.option('stats','查看战况',800,539);
        if(a.paint.model.ready)this.option('model',a.paint.use3D?'模型  立体':'模型  手绘',1040,539);
        this.banner('continue','继续交手',800,646);this.option('home','回到岸边',1062,649,164)
      }else{
        const reason=g.trial.reason,b=g.captains.active;
        const desc=stats?'贝壳重锤    ·    破浪冲刺    ·    橘子爆发':win?'锚钳将军已败':reason==='timeout'?'潮水已至   ·   将军剩余 '+Math.ceil(100*b.hp/b.maxHp)+'% 体力':'体力耗尽';
        this.text(desc,800,323,30,cream,ink,2);
        const tally=[[g.time.toFixed(2)+' s','用时'],[g.kills,'击倒'],[g.shell.fired,'金贝'],[g.trial.reversals,'弹锚'],[g.trial.counters,'回锤']];
        for(const [j,[n,label]] of tally.entries()){
          const x=800+139*(j-2);
          this.text(label,x,402,21,foam);
          this.text(n,x,455,30,gold,ink,2);
        }
        this.text(win?'沉锚、返潮共避开 '+g.trial.dodges+' 次    ·    余血 '+g.player.hp:
          g.trial.phase===3?'锚落下前，红圈里有道金光。下次等它亮了再出手试试。':'蟹群散得太开，很难一锤打中。试试聚潮，看看它们会往哪儿跑。',800,537,23,cream);
        this.banner(stats?'stats':'again',stats?'返回':'再战   ↵',800,646);
        if(!stats)this.option('home','回到岸边',1062,649,164)
      }
    }
    hud(g,inactive=false){
      if(!g.crossing||!g.trial){
        super.hud(g,inactive);
        if(g.crossing&&!inactive)BayPassage.warning(this,g);
        return
      }
      if(inactive)return;
      const c=this.c,a=this.app;
      c.save();
      if(!a.touch)c.globalAlpha=unit(1-1.65*BayFocus.weight(a.paint));
      this.player(g);this.opponent(g);this.skills(g);
      if(g.explore)BayExploreFX.hud(this,g);
      BayPassage.duel(this,g);
      if(g.breaker)BayBreakerFX.prompt(this,g);
      c.restore()
    }
    draw(){
      const a=this.app,c=this.c,g=a.game;
      if(globalThis.BAY_CROSSING&&(!g?.trial||g.crossing))return super.draw();
      c.save();c.lineJoin='round';c.lineCap='round';this.buttons=[];
      if(a.mode==='menu')this.menu();
      else{
        a.paint.scene(g);
        if(a.mode==='play'){
          c.save();
          if(!a.touch)c.globalAlpha=unit(1-1.65*BayFocus.weight(a.paint));
          this.player(g);this.opponent(g);this.deck(g);c.restore()
        }
        else this.summary(g)
      }
      this.feedback();c.restore()
    }
  }
  globalThis.BayDuelUI=BayDuelUI;
})();
