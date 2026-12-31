// Adventure scenes use the same action IDs on touch, mouse and keyboard.
(() => {
  'use strict';
  const {ellipse,path,poly,star,unit,out,canvas}=BayDraw;
  const hotkey=BayControls.key;
  const {sin,cos,PI,max,min}=Math, TAU=PI*2;
  const {ink,paper,sea,gold,rust,iconIds,clock,isInside,stageNames,labels,talents,roman,tips,combos,acquired}=BayStyle;

  // Use only the recorded final hit. A previous attack may not be the cause.
  const lesson={
    '夹击':'蟹钳张得很开，脚下那道扇形却没跟着你转。下回还有机会绕开。',
    '突咬':'它咬得远，咬得却不宽。刚才那道窄红影，指的就是它要扑去的方向。',
    '棘刺':'海胆的刺往四面炸开。再靠近之前，留意它脚下那圈红光。',
    '弹跳':'果冻落地时，连身后的沙子也被震飞了。光绕到背后还不够。',
    '横扫':'它一抡起来，身前一大片都够得着。红影刚铺开时，它还没发力。',
    '潮涌':'浪退了，礁石背后的沙子还是干的。',
    '逐潮':'那盏灯一路照着我。脚下的亮斑先停了下来，浪头才落下。',
    '截潮斩':'斩痕刚在沙上停住，刀就落下来了。下一道痕迹会落在哪儿？',
    '蚀潮环':'浪头绕成一圈，正中间那片水却纹丝不动。',
    '沉锚':'铁锚砸下去的地方，反倒最早平静下来。',
    '返潮':'锚边的沙已经露出来了，外头那圈浪还在往前赶。',
    '裂潮':'浪花沿着十字涌开，几片落叶从浪缝里漂了过去。',
    '折光':'回来的浪转了个角度，正好盖住刚才的空隙。',
    '冲锋':'它冲出去之前，脚下的红影会先停住。',
    '碰撞':'被围住以前，身后还有条窄路。下回记得给自己留个退路。',
    '震地':'地上那圈红光一蓄满，脚下的碎石就全跳了起来。',
    '月落':'月光砸在两侧，中间只剩一道窄窄的影子。',
    '绯潮地火':'刚才那团火跟了你一路。红圈停下来的时候，它才钻出了地面。',
    '礁泉':'泉水可不认人。要是追兵也站在喷口上呢？',
    '水珠':'水面接连起了涟漪。躲过头一颗水珠，别急着回头。',
    '飞弹':'飞弹像扇子一样散开。离得越远，中间的空隙越明显。',
    '尖刺':'海胆正前方的刺最密，两边倒是漏了几道缝。',
    '墨潮':'墨点散开时，后头还跟着一层。隔远些才看得清。'
  };
  class BayScreens extends BayAtlas {
    startButton(){
      const c=this.c,a=this.app,over=this.zone('start',578,725,444,106);
      const t=this.lowMotion?0:a.t,lead=over?6+3*sin(t*4):0;
      c.save();c.translate(800,778);
      // The type always stays on an integer baseline. Only the outer flourishes drift.
      const plate='M -217 0 Q -189 -13 -170 -38 Q -28 -44 0 -39 Q 109 -43 170 -38 Q 183 -14 217 0 Q 190 13 170 38 Q 34 42 0 38 Q -106 44 -170 38 Q -193 10 -217 0 Z';
      c.save();c.translate(0,5);path(c,plate,'#2d1b16','#132128',3);c.restore();
      path(c,plate,over?'#b34f24':'#103946','#261b18',5);
      path(c,plate,this.grain,over?'#ffe8a5':'#f4c47a',2);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        path(c,'M 16 -32 Q 118 -37 166 -32 L 181 -15 M 16 32 Q 120 37 166 32 L 181 15',null,'#c59258',1.2);
        c.translate(lead,0);
        path(c,'M 137 2 Q 178 -3 167 -12 C 155 -23 147 -10 156 -7 M 155 9 Q 182 -9 212 1 Q 244 9 260 -19 Q 252 4 223 5 M 222 9 Q 250 10 254 -3',null,'#ffdb8b',2.3);
        star(c,187,0,7+sin(t*3),paper);star(c,267,-20,4,gold);
        c.restore()
      }
      this.text('开始冒险',0,0,55,'#fff1c5','#2a1b16',3,242);
      c.restore()
    }
    menu(){
      const c=this.c,app=this.app,t=this.lowMotion?0:app.t;
      c.drawImage(this.a.title121,0,0);
      if(!this.lowMotion){
        // Foam on the left-hand breaker and glints along the sun's reflection.
        for(let i=0;i<35;i++){
          const v=(t*.62+i*.7157)%1,x=18+i*17+72*v,y=377+i*6-96*v*(1-v);
          if(i<22){
            c.save();c.globalAlpha=.8*sin(PI*v);ellipse(c,x,y,1+i%3,1.5+i%3,'#fff4da');c.restore()
          }
          const z=sin(t*2.5+i*7.3);
          if(z>.56)star(c,426+95*cos(i*3.4),551+((i*23)%94),(z-.56)*11,'#fff7d6')
        }
        for(let i=0;i<5;i++){
          const f=(t*.036+i*.019)%1;
          c.save();c.globalAlpha=unit(min(f,1-f)*10);
          c.translate(560+f*535,390-55*f+sin(i*13+t*.36)*15);
          c.scale(.52,.42+.35*sin(i+t*4));
          path(c,'M -12 -5 Q -6 -6 0 2 Q 4 -5 12 -4',null,'#24445c',3);c.restore()
        }
      }
      this.circleButton('help',1396,54);this.circleButton('sound',1473,54);this.circleButton('full',1550,54);
      this.startButton();
      const caption={help:'冒险指南',sound:app.muted?'开启声音':'关闭声音',full:'切换全屏'};
      const tip=caption[this.hit(app.mouse)];
      if(tip){BayInstruments.shell(this,1470,125,164,41);this.text(tip,1470,125,21)}
      this.text(app.touch?'轻触启航':'按 Enter 启航',800,854,21,'#ffe4a6','#102636',3);
      for(const d of [-1,1])this.line(800+d*134-40,854,80,'#e2af69')
    }
    wharf(){
      const c=this.c,t=this.app.t;c.drawImage(this.a.wharf121,0,0);
      for(let j=0;j<13;j++){
        const u=sin(t*2.6+j*1.74);
        if(u>0)star(c,180+(171*j)%1180,351+(74*j)%173,u*6)
      }
    }
    armory(){
      const c=this.c,a=this.app,gear=a.paint.gear;
      this.wharf();this.ribbon('海湾武器铺',800,85,452,54);
      if(a.port)BayPort.badge(this,1254,86,371);
      const types=['近战横扫','中距穿刺','远程弹射'];
      const colors=['#b64823','#0e6262','#42426e'];
      for(let i=0;i<3;i++){
        const w=BayWeapons.ids[i],x=353+447*i,y=554;
        const over=this.zone('equip'+i,x-205,183,410,556);
        const phase=out(unit((a.age-.035*i)*4.2));
        c.save();c.translate(x,y+(1-phase)*70);c.globalAlpha=phase;
        const shade=c.createRadialGradient(0,0,1,0,0,170);
        shade.addColorStop(0,'#301918ae');shade.addColorStop(1,'#261a1000');
        c.save();c.translate(0,32);c.scale(1,.16);ellipse(c,0,0,170,170,shade);c.restore();
        if(over){
          c.save();c.translate(0,-194);
          this.compass(0,0,207,.26);
          c.strokeStyle='#fff2bd';c.lineWidth=2;c.beginPath();c.arc(0,0,174,.06,PI-.06);c.stroke();
          c.restore()
        }
        c.save();c.translate(0,-198-(over?18:0)+6*sin(a.t*2.3+i));c.rotate(over?-.06:.025*sin(a.t*1.6+i));
        const g=c.createRadialGradient(0,0,10,0,0,206);
        g.addColorStop(0,'#fff9be');g.addColorStop(.64,over?'#fff386bb':'#fff6c680');g.addColorStop(1,'#fff9cc00');
        c.fillStyle=g;c.fillRect(-208,-208,416,416);
        if(over){
          c.save();c.rotate(a.t*.23);for(let j=0;j<16;j++){c.rotate(PI/8);poly(c,[0,0,202,-13,202,13],'#fffbca55')};c.restore()
        }
        c.save();c.shadowColor='#4a210d9c';c.shadowOffsetY=10;c.shadowBlur=9;
        gear.icon(w,0,0,0,(i===1?389:337)*(over?1.09:1),[-.58,-.72,-.46][i]);
        c.restore();
        for(let j=0;j<5;j++)star(c,cos(j*2.6+i)*142,sin(j*2.6+i)*112,(over?12:7)*(.65+.35*sin(a.t*4+j)),paper);
        c.restore();
        this.parchment(-196,24,392,166);
        this.strokeWash(0,27,237,51,colors[i]);
        this.text((i+1)+'   '+types[i],0,28,23,paper,ink,2);
        this.text(BayWeapons.names[w],0,78,42,ink,ink,.7);
        this.text(combos[i],0,116,21,'#683b24',ink,0,343);
        this.text(over?BayWeapons.details[i]:(a.touch?'技能   ':'右键 / '+hotkey.special+'   ')+BayWeapons.specials[i],0,149,21,colors[i],ink,0,343);
        if(over){star(c,-171,70,10,'#d87422');star(c,171,70,10,'#d87422')}
        c.restore()
      }
      const studio=a.paint.model.ready;
      this.button('home',studio?637:800,827,249,65,'返回标题',27);
      if(studio)this.button('studio',952,827,296,69,'3D 试招台',28,'orange')
    }
    voyagePicker(b){
      const c=this.c,touch=this.app.touch;
      this.text('航线',165,564,29,sea,ink,0,115,'left');
      this.line(249,564,touch?380:287);
      if(!touch)this.text('T 切换',592,564,22,rust);
      if(globalThis.BAY_CROSSING){
        const list=[['crossing','破潮','有人在海湾尽头见过第十三盏灯。','趁将军还没封住海口，去岸上找找线索吧。'],
          ['expedition','远征','通往决战的航道被两名头目守住了。','经典航线。靠近营地，可以先挑一处挑战。'],
          ['timed','短途','首领就在前面那片浪后，留给你的时间不多。','经典航线。适合想快些交手的水手。'],
          ['free','自由','先在群岛间逛逛，等召唤的信号亮起。','经典航线。什么时候迎战，由你来定。']];
        const pick=b.crossing?0:b.expedition?1:b.freeSail?3:2;
        list.forEach(([id,name],i)=>{
          const x=216+122*i,hot=this.zone('sail-'+id,x-57,588,114,64),active=pick===i;
          this.flag(x,620-(hot?3:0),113,60,active?'#075e5c':hot?'#884520':'#58483b',active||hot);
          this.text(name,x,620-(hot?3:0),24,active?gold:paper,ink,2);
          if(active)this.check(x+46,596)
        });
        this.text(list[pick][2],400,682,23,sea,ink,0,476);
        this.text(list[pick][3],400,714,20,'#77421c',ink,0,480);return
      }
      const sel=b.expedition?0:b.freeSail?2:1;
      ['群岛远征','定时迎战','自由航行'].forEach((name,i)=>{
        const id=['expedition','timed','free'][i],x=237+163*i,y=622,active=sel===i;
        const over=this.zone('sail-'+id,x-78,y-32,156,64);
        c.save();c.translate(x,y-(over?3:0));
        this.flag(0,0,156,62,active?(over?'#097e71':'#075e5c'):(over?'#8a532a':'#5c493a'),active||over);
        if(i===2){
          path(c,'M -48 -16 V 9 M -62 9 Q -48 13 -33 8 L -39 15 L -56 15 Z',gold,ink,2);
          path(c,'M -45 -16 Q -34 -9 -35 4 L -45 5 Z',paper,ink,2);
          path(c,'M -51 -11 L -61 6 L -51 4 Z',gold,ink,2)
        }else if(i===1)this.clipArt(this.a.hud,[744,23,52,50],-63,-15,30,30,15);
        else{
          ellipse(c,-48,0,14,14,'#10363f',gold,2);
          path(c,'M -41 -17 L -45 3 L -55 17 L -51 -3 Z',paper,ink,2);
          path(c,'M -41 -17 L -45 3 L -51 -3 Z','#ff7952');
        }
        this.text(name,15,0,21,paper,ink,2,88);
        if(active)this.check(61,-22);
        c.restore()
      });
      const at=clock(BayBalance.progression.bossAt);
      const first=['约 5 分钟   ·   两场头目战，一场决战',at+'  ·  首领自动登场',clock(BayBalance.pace.signalAt)+' 后可'+(touch?'点两次召唤首领':'按两次 '+hotkey.summon+' 召唤首领')];
      const tip=[(touch?'点小地图':'按 N 查看海图')+'，追寻萤光，或挑战红色巢穴','短途航线，直接迎战最终首领',at+' 后可继续探索，召唤前不再增援'];
      this.text(first[sel],400,683,23,sea,ink,0,474);
      this.text(tip[sel],400,714,19,'#77421c',ink,0,474)
    }
    loadout(){
      const c=this.c,app=this.app,b=app.loadout;
      this.wharf();
      this.parchment(115,115,1370,650);
      this.ribbon('出海准备',800,100,394,52);
      if(b.crossing){
        this.flag(383,99,418,56,sea);
        this.text('序章   ·   第十三盏灯',383,99,25,gold,ink,2,360);
        this.button('journal',1248,100,345,64,(app.touch?'':'V  ')+'航海札记   '+((app.pages&1)+(app.pages>>1))+' / 2',25)
      }
      this.box(681,169,2,542,1,'#c49454');
      const maps=b.crossing&&globalThis.BAY_SURVEY;
      for(let i=0;i<(maps?3:2);i++){
        const x=165,y=maps?151+i*132:166+i*202,w=471,h=maps?111:164,sel=b.islet?i===2:b.stage===i+1;
        const over=this.zone('stage-'+(i+1),x,y,w,h);
        c.save();c.translate(x,y-(over?4:0));
        this.frame(-6,-6,w+12,h+12,16,'#613821',true);
        c.save();this.box(0,0,w,h,13);c.clip();
        c.drawImage(i===1?this.a.reef:this.a.coast,0,345,3200,1114,0,0,w,h);
        if(b.crossing){
          if(i===2)BayMapleFX.card(c);
          else if(i)c.drawImage(this.a.deep,36,392,291,281,266,-7,171,165);
          else c.drawImage(app.paint.mobs[1].base,251,3,189,154);
        }
        else if(i)c.drawImage(this.a.deep,13,1049,327,359,259,-5,168,185);
        else c.drawImage(app.paint.mobs[6].base,241,-7,193,174);
        const g=c.createLinearGradient(0,0,385,128);
        g.addColorStop(0,'#092537f7');g.addColorStop(.56,'#08253299');g.addColorStop(1,'#06273409');
        c.fillStyle=g;c.fillRect(0,0,w,h);
        if(!sel&&!over){c.fillStyle='#17253255';c.fillRect(0,0,w,h)}
        if(maps){
          this.text((i+1)+'    '+(i===2?'枫灯汊':stageNames[i]),23,36,36,paper,ink,3,263,'left');
          this.box(0,h-37,w,37,0,'#092b39d9');
          this.text(['缆桩上多了些刻痕，像是有人在数什么。','潮尺都快没入水里了。今晚的潮涨得真急。','枫叶一落进浅水道，就把岸上的人甩在身后。'][i],w/2,h-19,21,i===2?gold:paper,ink,1,435)
        }else{
        this.text(b.crossing?'岛屿  '+(i+1):'第 '+(i+1)+' 关',23,32,23,gold,ink,2,157,'left');
        this.text(stageNames[i],22,83,46,paper,ink,4,257,'left');
        this.box(0,h-42,w,42,0,'#092b39cc');
        this.text(b.crossing?(i?'看看潮水涨到哪里  ·  当心海胆尖刺':'沿岸找旧缆桩  ·  躲开寄居蟹冲锋'):i?'避开海胆尖刺，击退月冠章鱼王':'避开蟹群冲锋，击退螺壳蟹王',w/2,h-21,22,paper,ink,1,430);
        }
        c.restore();
        if(sel||over)this.box(0,0,w,h,14,null,sel?'#ffcb42':'#fffad9',6);
        if(sel)this.check(w-15,16);
        c.restore()
      }
      this.voyagePicker(b);
      for(const key of ['move','skill']){
        const move=key==='move',list=Object.keys(move?BayDeck.moves:BayDeck.skills),y=move?183:455;
        const gap=711/list.length;
        let focus=b[key];
        this.text(move?'身法':'人物技',721,y,31,sea,ink,0,122,'left');
        this.line(836,y,499);
        if(!app.touch)this.text(move?hotkey.dash:hotkey.orange,1389,y,24,rust);
        list.forEach((id,j)=>{
          const x=718+(j+.5)*gap,top=y+33,sel=b[key]===id,over=this.zone(key+'-'+id,x-gap*.48,top-4,gap*.96,153);
          if(over)focus=id;
          const r=over?50:46,cy=top+52-(over?3:0);
          ellipse(c,x,cy+3,r+5,r+5,'#6e4326');ellipse(c,x,cy,r+4,r+4,sel?'#087879':over?'#d07220':'#c89654');
          this.talent(id,x-r+2,cy-r+2,r*2-4,r);
          if(sel)this.check(x+35,cy+31);
          this.text(labels[id],x,top+132,24,sel?'#065e60':ink,ink,0,gap-9);
          if(sel)this.line(x-31,top+155,62,'#147169')
        });
        this.text(tips[focus],1075,y+231,22,sea,ink,0,710)
      }
      this.button('back',277,822,226,67,'重选武器',27);
      if((b.crossing||globalThis.BAY_SURVEY)&&app.port)BayPort.badge(this,503,822,218);
      this.button('launch',800,820,345,86,'出发！',44,'orange');
      const wi=BayWeapons.ids.indexOf(b.weapon);
      this.flag(1285,825,382,74,sea);
      app.paint.gear.icon(b.weapon,0,1175,822,103,-.47);
      this.text(BayWeapons.names[b.weapon],1245,808,24,gold,ink,1,208,'left');
      this.text((app.touch?'武器技':'右键 / '+hotkey.special)+'  ·  '+BayWeapons.specials[wi],1245,841,20,paper,ink,0,205,'left')
    }
    stats(sim){
      const c=this.c,p=sim.player,s=sim.stats,gear=this.app.paint.gear;
      const wi=BayWeapons.ids.indexOf(sim.weapon),list=acquired(sim),page=this.sheet||0,per=5;
      this.backdrop(sim,'stats');
      this.parchment(119,78,1362,766);
      this.parchment(766,91,705,739,true);
      this.box(759,100,6,717,2,'#633d27');
      this.ribbon('冒险手册',800,81,397,47);
      this.text((sim.islet?'枫灯汊':stageNames[sim.stage-1])+(sim.survey?'':'   ·   Lv. '+p.level),166,136,26,sea,ink,0,346,'left');
      this.button('stats',1323,129,218,56,'Tab   返回',24);
      if(sim.explore){
        const e=sim.explore,count=e.sites.filter(o=>o.done).length;
        const labels=sim.survey?(sim.letter?.done?['已辨出真灯']:[]):[sim.letter?.done?'沉钟回声 +0.18 秒':'',e.guard?'月贝珠挡伤 ×'+e.guard:'',e.fast?'武器快施 ×'+e.fast:'',
          e.fang?'碎甲牙 · 武器技后接普攻震波':'',e.scale?'回流鳞 · 受伤刷新武器技':''].filter(Boolean);
        const here=e.active;
        const tip=here?.actor?.lord?(here.variant?'雷光映在青珠上，水母的壳也跟着颤了颤。':
          '巨钳高举时，背甲边会露出一道青弧。'):here?.hint;
        this.text('探险 '+count+'/6   '+(tip||labels.join('  /  ')||'海图追踪奇遇与巢穴，沿萤光寻找月贝庭'),457,169,18,sea,ink,0,567);
      }
      const ready=cd=>cd>0?'恢复中':'就绪';
      const display=[
        [this.app.touch?'普攻':'左键 '+hotkey.attack,BayWeapons.names[sim.weapon],combos[wi],gear.form===0?'原初':BayWeapons.forms[gear.form]],
        [this.app.touch?'武器技':'右键 '+hotkey.special,BayWeapons.specials[wi],BayWeapons.details[wi],ready(p.specialCd)],
        [this.app.touch?'身法':hotkey.dash,labels[sim.move],this.skillInfo(sim,sim.move),p.charging?'蓄力中':ready(p.dashCd)],
        [this.app.touch?'人物技':hotkey.orange,labels[sim.skill],this.skillInfo(sim,sim.skill),ready(p.orangeCd)]
      ];
      display.forEach(([key,name,desc,cd],j)=>{
        const y=199+j*82;
        this.box(181,y,71,71,15,'#0a545e','#b57332',3);
        if(!j)gear.icon(sim.weapon,gear.form,216,y+36,67,-.39);
        else if(j===1)this.clipArt(this.a.moves,[wi*512+2,2,508,508],183,y+2,67,67,13);
        else this.talent(j===2?sim.move:sim.skill,183,y+2,67,13);
        this.box(271,y+2,68,30,11,'#13716e');
        this.text(key,305,y+17,18,paper);
        this.text(name,353,y+18,26,ink,ink,0,244,'left');
        this.text(cd,732,y+18,21,'#994f0c',ink,0,109,'right');
        this.text(desc,272,y+54,19,'#6c4326',ink,0,464,'left')
      });
      this.box(186,533,552,2,1,'#dda35b');
      const attributes=[['当前生命',p.hp+' / '+s.maxHp],['伤害减免',s.armor+'%'],['基础伤害',s.damage],['攻击速度',s.attackSpeed.toFixed(2)+'/秒'],
        ['暴击概率',s.crit+'%'],['暴击伤害',s.critDamage+'%'],['攻击范围',Math.round(s.range)],['移动速度',Math.round(s.moveSpeed)],sim.survey?['击败守卫',sim.hunt.won]:['拾取范围',Math.round(s.magnet)],sim.survey?['金贝追击',sim.shell.fired]:['普攻吸血',s.lifesteal+'%']];
      attributes.forEach(([key,val],i)=>{
        const x=189+(i%2)*285,y=564+Math.floor(i/2)*36;
        this.text(key,x,y,21,'#724622',ink,0,112,'left');
        this.text(val,x+248,y,23,'#075c5d',ink,0,134,'right');
      });
      this.text(sim.ranks.speed?'50 连击触发吸血，每次普攻最多 3 点，每秒最多 5 点':'连击 '+sim.chain+'     ·     最高连击 '+sim.bestChain+'     ·     击败 '+sim.kills,458,768,21,rust,ink,0,545);
      const block=BayBalance.styles.ward[sim.weapon];
      if(!sim.legacyV9&&(block||sim.style.blocked)){
        this.text((block?'贴身普攻击中，获 '+block+' 点单次护甲':'潮眼护甲')+'   ·   累计格挡 '+sim.style.blocked,458,805,20,sea,ink,0,545)
      }
      if(sim.survey)return BayFolio.stats(this,sim);
      this.text('流派联动',813,166,25,gold,ink,0,230,'left');
      this.text('两项成型  ·  第三项进阶',1180,166,19,'#b1dfd3',ink,0,300,'right');
      BayBuilds.list(sim).forEach((b,i)=>{
        const y=207+i*67,lit=b.active?'#80ffca':gold;
        BayStyleFx.crest(c,b.id,836,y+13,49,b.active);
        this.text(b.title,874,y,23,lit,ink,0,66,'left');
        this.text(b.advanced?'进阶':b.count+'/2',939,y,20,lit,ink,0,44,'left');
        const score=b.id==='tide'?'震击命中 '+sim.style.holds:b.id==='sail'?'接贝 '+sim.style.cuts:'引雷 '+sim.style.bolts;
        this.text(b.active?b.desc:b.parts.join('  +  '),1002,y,20,paper,ink,0,416,'left');
        const tip=b.active?score+' 次   ·   '+sim.upgrades[b.support].title+'  '+b.bonus:b.desc;
        this.text(tip,874,y+27,19,b.advanced?'#ffe49a':'#bce8db',ink,0,540,'left')
      });
      this.line(811,392,607,'#d8b975');
      this.text('已选强化   '+list.length,811,421,25,gold,ink,0,310,'left');
      this.text('上限  V',1416,422,21,'#a7dcd0',ink,0,154,'right');
      if(!list.length){
        this.compass(1112,550,80,.87);
        this.text('拾取蓝晶升级，选取第一项强化',1112,670,24,paper)
      }
      list.slice(page*per,page*per+per).forEach(([id,n],i)=>{
        const card=sim.upgrades[id],y=451+i*55,form=BayWeapons.attune(id);
        this.flag(840,y+23,65,39,form===2?'#984223':'#065568');
        this.text(roman[n],840,y+24,21,paper);
        this.text(card.title,889,y+12,22,paper,ink,0,475,'left');
        this.text(card.descs[n-1],889,y+37,19,'#bce8db',ink,0,524,'left')
      });
      const pages=Math.max(1,Math.ceil(list.length/per));
      if(pages>1){
        if(page)this.button('sheet-prev',949,767,138,52,'上一页',21);
        this.text((page+1)+' / '+pages,1111,767,22,paper);
        if(page+1<pages)this.button('sheet-next',1274,767,138,52,'下一页',21)
      }
    }
    skillInfo(sim,id){
      const rank=sim.ranks[id],n=rank?sim.upgrades[id].descs[rank-1]:'';
      if(rank){
        if(id==='tiger')return n+'，移速降低 35%，持续 4 秒';
        if(id==='guard')return n+'，持续 5 秒';
        if(id==='charge')return '按住蓄力，松开震地。'+n;
        if(id==='blink')return '瞬移并短暂免伤，'+n;
        if(id==='dash')return '短暂免伤，'+n;
        return n
      }
      return tips[id]
    }
    level(sim){
      const c=this.c;
      this.backdrop(sim,'level');
      this.ribbon('选择强化',800,85,402,51);
      this.button('stats',263,87,209,60,'Tab   面板',24);
      const id=sim.rerolls?'reroll':null;
      this.button(id,1329,87,259,63,(this.app.touch?'刷新  ':'R 刷新  ')+sim.rerolls+'/1',25,id?'teal':'muted');
      if(!sim.legacyV9&&id&&sim.player.level===2&&sim.harbor?.order!=='storm')this.text('刷新可选「跳跃电弧」走雷引',1329,149,20,'#b3ffe6',ink,3,318);
      const linked=!sim.legacyV10&&BayDraft.routes(sim);
      const route=linked?.length?linked.map(b=>b.title).join(' / '):'';
      const tip=sim.player.level>2&&route?(id?route+'   ·   刷新可换流派':'换路机会   ·   可混搭 '+route):'三选一';
      const job=sim.beacon&&BayHarbor.jobs[sim.harbor.order];
      const request=job&&sim.fare.contracts<2?BayPort.orderText(sim):tip;
      this.text('等级 '+sim.player.level+'    ·    '+request,800,158,job?21:24,paper,ink,3,704);
      for(let i=0;i<sim.choices.length;i++)this.card(sim.choices[i],i);
      const list=acquired(sim);
      this.text('已选强化',800,719,26,gold,ink,3);
      for(const d of [-1,1])this.line(d<0?340:903,719,357,'#ffdf7f85');
      if(!list.length)this.text('首次获得为 I 级，同名强化最多叠至 V 级',800,782,24,paper,ink,3);
      list.forEach(([key,n],i)=>{
        const row=Math.floor(i/6),x=800+(i%6-(min(6,list.length-row*6)-1)*.5)*226,y=763+row*42;
        this.text(sim.upgrades[key].title,x-15,y,21,paper,ink,3,152);
        this.text(roman[n],x+76,y,23,gold,ink,3)
      })
    }
    card(card,index){
      const c=this.c,app=this.app,sim=app.game;
      const x=800+(index-(sim.choices.length-1)/2)*436,y=438;
      const hover=this.zone('choice'+index,x-199,y-232,398,470);
      const u=this.lowMotion?1:unit((app.age-.04*index)*5.7);if(!u)return;
      c.save();c.translate(x,y+(1-out(u))*58-(hover&&!this.lowMotion?8:0));c.globalAlpha=unit(u*2);
      const id=card.id,f=BayWeapons.attune(id),weapon=sim.weapon;
      const side=f===2?'#903627':f===1?'#0a515c':'#42365a';
      const trim=f===2?'#ffc178':f===1?'#98ece1':'#e1c4ff';
      const n=sim.ranks[id],pair=BayBuilds.hint(sim,id);
      const linked=pair&&!sim.legacyV9&&BayBuilds.list(sim).find(b=>pair.includes(b.title));
      const plate=[-204,-217,-193,-232,180,-232,203,-211,203,204,181,228,28,228,0,243,-28,228,-181,228,-204,205];
      c.save();c.shadowColor=hover?'#ffdc83':'#091b21cc';c.shadowBlur=hover?20:12;c.shadowOffsetY=6;
      poly(c,plate,side,'#17181d',6);c.restore();
      poly(c,plate,side,hover?paper:'#d4ac71',hover?3:2);
      c.fillStyle=this.grain;c.fill();
      // Keep badges in the margins so that the art stays readable on focus.
      const idx=iconIds.indexOf(id),row=Math.floor(idx/3),src=['wave','peel','hammer'].indexOf(id);
      const m=['lightning','orb','vortex'].indexOf(id);
      c.save();c.translate(0,30);c.scale(1,.96);
      this.box(-194,-208,388,208,5);c.clip();
      this.rays(0,-104,224,f===2?['#ffb723','#cb3923']:['#65ecdf','#085096']);
      if(talents.includes(id)){
        const n=talents.indexOf(id);
        c.drawImage(this.a.talents,2+n%4*362,42+Math.floor(n/4)*362,358,266,-195,-246,390,282);
      }else if(m>=0)c.drawImage(this.a.moves,m*512+2,599,508,329,-195,-217,390,246);
      else if(src>=0&&(weapon==='hammer'||id==='peel')){
        c.drawImage(this.a.choices,[248,659,1071][src],331,353,224,-195,-218,390,241);
      }else if(idx>=0&&(weapon==='hammer'||idx>=3)){
        c.drawImage(this.a.cards,512*(idx%3)+2,[2,343,668][row],508,[337,321,354][row],-195,-222,390,248);
      }else if(id==='hammer')c.drawImage(app.paint.mobs[8].base,-102,-202,204,204);
      else app.paint.gear.icon(weapon,f,0,-94,278,-.35);
      c.restore();
      c.save();c.translate(0,-201);
      this.text(f?BayWeapons.forms[f]:'通用',-170,0,21,trim,ink,0,88,'left');
      if(!sim.legacyV10)this.text(BayDraft.tag(sim,id),0,0,20,paper,ink,0,150);
      if(linked)BayStyleFx.crest(c,linked.id,106,0,38,linked.active||linked.count===1&&!n);
      this.text(roman[card.rank],154,0,25,gold,ink,1,55);
      c.restore();
      if(hover&&!this.lowMotion){
        const life=app.t-this.hoverTime;
        if(life<.39){
          c.save();this.box(-194,-169,388,192,4);c.clip();c.translate(-290+life*1610,0);
          poly(c,[0,40,83,-156,113,-156,30,40],'#fff9de47');c.restore()
        }
      }
      const page=[-193,24,-92,19,6,26,136,20,193,24,193,201,176,218,-177,218,-193,200];
      poly(c,page,this.gradient(22,192,'#fff5d5','#f1d497'),'#d09d59',1.5);
      c.fillStyle=this.grain;c.fill();
      this.text(card.title,0,57,39,'#30231d',ink,.5,345);
      this.text(card.flavor,0,94,20,'#89522d',ink,0,347);
      this.text(card.desc,0,128,23,side,ink,0,359);
      const effect=(n?'当前 '+roman[n]+' → '+roman[card.rank]:'首次获得')+(f?'  ·  变为'+BayWeapons.forms[f]+'形态':'');
      this.text(pair||effect,0,hover&&pair?159:177,19,pair?'#79351b':side,ink,0,348);
      if(hover&&pair){
        this.text(effect,0,186,18,side,ink,0,316)
      }
      ellipse(c,0,225,24,24,'#39271c');
      ellipse(c,0,224,22,22,hover?paper:'#e6b875');
      ellipse(c,0,224,20,20,hover?'#a5401d':side);
      this.text(String(index+1),0,224,23,paper);
      for(const d of [-1,1]){
        this.line(d<0?-167:40,206,127,'#b27b38');
        if(hover)star(c,d*191,24,11,paper)
      }
      c.restore()
    }
    report(sim,win){
      const c=this.c,app=this.app,paint=app.paint,hit=sim.lastHit;
      const h=sim.hunt,f=sim.front,loc=(sim.islet?'枫灯汊':stageNames[sim.stage-1]);
      const completed=sim.expedition?sim.captains.won:0;
      const track=sim.crossing?'破潮':sim.expedition?'群岛远征':sim.freeSail?'自由航行':'定时迎战';
      const active=BayBuilds.list(sim).filter(b=>b.active).map(b=>b.title);
      this.parchment(212,117,1176,674);
      this.ribbon(win?'凯旋归港':'折戟海湾',800,107,452,53);
      // A postcard from the actual island, in the weapon's final form.
      c.save();c.translate(475,392);c.rotate(-.038);
      this.box(-196,-202,392,425,5,'#713e2675');
      this.box(-199,-208,392,424,4,'#fff8dc','#b88a53',2);
      c.save();this.box(-185,-193,365,323,2);c.clip();
      if(sim.stage===1)c.drawImage(this.a.wharf121,401,161,783,601,-216,-207,444,352);
      else c.drawImage(this.a.reef,770,380,1106,971,-190,-198,375,338);
      if(!win){c.fillStyle='#0b28376b';c.fillRect(-190,-196,380,331)}
      if(win){
        ellipse(c,0,91,104,16,'#08213368');
        if(paint.use3D&&paint.model.render({t:app.t,yaw:.7,form:paint.gear.form,weapon:sim.weapon,tilt:.23}))paint.model.draw(c,-17,101,1.13);
        else paint.gear.draw(1,0,12,1,0,null,186,app.t);
        for(let j=0;j<12;j++)star(c,cos(j*1.67)*148,-10+sin(j*1.67)*96,7+4*sin(app.t*4+j),paper)
      }else{
        c.shadowColor='#12252c97';c.shadowOffsetY=11;c.shadowBlur=8;
        paint.gear.icon(sim.weapon,paint.gear.form,-3,-23,299,-.39)
      }
      c.restore();
      this.text(loc,0,170,34,ink);
      this.pin(-4,-199,9);
      c.restore();
      this.text(sim.beacon?(sim.letter.done?'海雾散了  ·  已辨灯':'未辨灯  ·  钟声未明'):track,733,192,sim.beacon?22:28,sea,ink,0,236,'left');
      this.text((sim.survey?'':'等级 '+sim.player.level+'     ·     ')+'最佳击败 '+app.best+' 只',1320,192,21,'#77421c',ink,0,305,'right');
      this.line(732,220,588);
      if((sim.beacon||sim.survey)&&app.receipt)BayPort.receipt(this,sim);
      const values=[['航行时间',clock(sim.time)],['击败怪物',sim.kills],['最高连击',sim.bestChain],[sim.odyssey?'剩余贝壳':'收集贝壳',sim.coins]];
      values.forEach(([label,n],i)=>{
        const x=798+153*i;
        this.text(label,x,256,20,'#824c27');
        if(i===3)BayInstruments.currency(c,x-46,302,20);
        this.text(n,x+(i===3?15:0),302,37,ink,null,0,i===3?79:136);
        if(i<3)this.box(x+77,244,1.6,73,0,'#d8ad67')
      });
      this.line(732,342,588);
      if(h){
        const lines=[
          (sim.crossing?'击败守卫 ':'守卫挑战 ')+h.won+' / '+h.bouts,
          sim.survey?'战斗所得 '+sim.fare.combat+' 贝壳':sim.crossing?'收集经验 '+sim.crossing.xp:'碎浪引爆 '+f.pulses+' 次',
          sim.crossing&&sim.trial?'弹锚 '+sim.trial.reversals+' 次':'避开猎手技 '+f.avoids+' / '+(f.avoids+f.strikes),
          sim.crossing&&sim.trial?'破绽反击 '+sim.trial.counters+' 次':'反击 '+(sim.voyage?.counters||0)+' 次'
        ];
        for(let i=0;i<4;i++){
          const x=753+293*(i%2),y=378+42*Math.floor(i/2);
          BayInstruments.gem(c,x,y,5,'#db8c3f');
          this.text(lines[i],x+18,y,21,sea,ink,0,248,'left');
        }
      }
      const run=[BayWeapons.names[sim.weapon],...active];
      if(sim.crossing)run.push(sim.trial?'决战 '+(sim.time-sim.crossing.at).toFixed(1)+' 秒':'尚未抵达决战');
      else if(sim.expedition)run.push('头目 '+completed+' / 2');
      this.text(run.join('   ·   '),1025,sim.intel?453:462,21,'#884321',ink,0,590);
      this.strokeWash(1027,527,594,65,win?'#10494e':'#77332b');
      const line=win&&sim.odyssey?BayJournal.finds[sim.stage-1]:win?loc+'   ·   首领已击败':hit?'最后一击    '+hit.name+' · '+hit.attack+'   −'+hit.damage+' 生命':'航行中断';
      this.text(line,1026,526,26,paper,ink,1,536);
      const marks=sim.regions;
      const details=marks?'暖潮贝  '+marks.shell+'     青雷砂  '+marks.sand+(sim.survey?'     地火守卫  '+h.hard:'     绯潮心  '+marks.heart):'';
      this.text(win?details:sim.crossing&&sim.trial?sim.beacon?BayBreakerFX.lesson(hit?.attack):'金光再按普攻，十字斩需连续换位两次。':lesson[hit?.attack]||'暖贝滩上有种摸起来温热的贝壳。受了伤的时候，记得去找找看。',1026,591,22,sea,ink,0,616);
      if(win&&sim.odyssey){
        this.text(BayJournal.next(app),800,649,23,sea,ink,0,1012)
      }else if(!sim.intel||!sim.trial)this.line(278,638,1044);
      if(sim.intel)BayIntelFX.report(this,sim,win);
      this.button('home',464,708,235,66,'回到标题',26);
      this.button('again',800,708,278,81,app.touch?'再来一局':'R  再来一局',30,'orange');
      const next=win&&sim.stage===1;
      this.button(next?'next':'change',1136,708,235,66,next?(sim.odyssey?'前往月灯礁湾':'前往第二关'):'重新配装',26);
    }
    panel(mode,sim){
      const c=this.c,app=this.app;
      this.backdrop(sim,mode);
      const pause=mode==='pause', help=mode==='help',win=mode==='win';
      const top=111;
      c.save();c.translate(800,450);const k=.95+.05*out(unit(app.age*5));c.scale(k,k);c.translate(-800,-450);
      if(help){
        this.parchment(347,top,906,680);
        this.ribbon('冒险指南',800,top+13,404);
        this.compass(1132,655,90,.12);
        const free=app.touch?'自由航行满一分钟，点两次召唤首领':'出海前按 T 切换航线，航行满一分钟后按两次 '+hotkey.summon+' 召唤首领';
        this.text(globalThis.BAY_CROSSING?'沿岸寻找第十三盏灯的下落。大潮一到，将军就会封住海口。':'远征先胜两名头目再决战，点小地图规划路线',800,top+99,27,ink);
        this.text(globalThis.BAY_CROSSING?'护着将军的锁链，另一头都拴在锚上。锚落下来的时候，留意链子上的光。':app.touch?free:'自由航行   ·   '+free,800,top+137,21,sea,ink,0,799);
        const lines=app.touch?[
          ['移动','在屏幕左侧拖动，松开停下'],
          ['攻击','按住右下角的武器按钮连续出击'],
          ['武器技','点武器技图标，等圆环走满就能再用'],
          ['身法','点第三个图标，选冰震时长按蓄力'],
          ['人物技','点第四个图标，施放选好的技能'],
          ['互动',globalThis.BAY_CROSSING?'点设施或事件提示，攻击中立怪才会开战':'靠近设施、守卫或事件标记后点提示'],
          globalThis.BAY_SURVEY?['手记','点开手记，查看指南与沿途见闻']:['强化','升级时点选卡牌，每级可免费刷新一次']
        ]:[
          ['WASD  /  方向键','移动，暂停时可切换自动攻击'],
          ['鼠标左键  /  '+hotkey.attack,'按住连击，左键瞄准，'+hotkey.attack+' 自动找敌'],
          ['鼠标右键  /  '+hotkey.special,'使出武器技，圆环走满就能再用'],
          [hotkey.dash,'使用身法，蓄力冰震按住后松开'],
          [hotkey.orange+'  /  Tab',hotkey.orange+' 放人物技，Tab 查看属性与装备'],
          [hotkey.interact,globalThis.BAY_CROSSING?'使用设施、采集或接取事件':'使用设施、接取事件或挑战中立守卫'],
          globalThis.BAY_SURVEY?['Q  /  N  /  Esc','翻看手记，打开海图，暂停航行']:['1  /  2  /  3','选择强化，选牌时 R 刷新，Esc 暂停']
        ];
        lines.forEach(([keys,desc],i)=>{
          const y=top+181+i*47;
          this.flag(555,y,221,43,sea);
          this.text(keys,555,y,22,paper,ink,0,195);
          this.text(desc,699,y,24,ink,ink,0,468,'left')
        });
        this.text('连招打到收尾，或用普攻击倒敌人时，留意手边亮起的金贝。它会回应你的下一次出招。',800,top+501,20,sea,ink,0,774);
        this.text(globalThis.BAY_CROSSING?'盾徽下的守卫不会先动手。挥锤时留意身旁，误伤也会惹恼它们。':'盾标 I / II 可挑战守卫   ·   红色长带向侧面躲，圆环内外都安全',800,top+530,20,rust,ink,0,774);
        this.button('home',800,top+594,283,80,'知道了',35)
      }else if(mode==='leave'){
        this.parchment(405,254,790,396);
        this.ribbon('要放弃本次冒险吗？',800,264,530,40);
        this.text((sim.islet?'枫灯汊':stageNames[sim.stage-1])+(sim.survey?'':'    ·    Lv. '+sim.player.level)+'    ·    击败 '+sim.kills+' 只',800,372,27,sea);
        this.text(sim.survey?'带回 '+sim.coins+' 枚贝壳，结束这次航行。':'回到标题后，本局进度和强化将丢失。',800,427,27,ink);
        this.line(466,477,668);
        this.button('home',634,555,242,65,'放弃并离开',26,'muted');
        this.button('stay',963,555,252,74,'留在本局',30,'orange');
      }else if(pause){
        this.parchment(271,112,1058,676);
        this.ribbon('暂时靠岸',800,116,424);
        const next=sim.crossing?(sim.trial?'锚钳将军  ·  决战中':'距决战 '+clock(Math.ceil(sim.bossAt-sim.time))):sim.boss?'首领已登场':sim.freeSail?
          '自由航行  ·  '+(sim.summonBlock||(app.touch?'点两次召唤首领':'按两次 '+hotkey.summon+' 召唤首领')):
          sim.expedition?'远征  '+sim.captains.won+'/2  ·  '+(sim.time>=BayBalance.expedition.finalAt?'清除头目后决战':'决战倒计时 '+clock(Math.ceil(sim.bossAt-sim.time))):'距首领登场 '+clock(Math.ceil(sim.bossAt-sim.time));
        this.text((sim.survey?'':'等级 '+sim.player.level+'    ·    ')+'击败 '+sim.kills+' 只    ·    '+next,800,184,24,ink,ink,0,925);
        if(sim.pace&&globalThis.BayPace)this.text(sim.roam&&!sim.trial?'绿叶和盾徽下的家伙，挨了打才会还手。巡逻兵看向哪儿，金弧就转向哪儿。':sim.crossing?(sim.trial?'将军的铁锚总在半空顿一下。那时，链子上是不是闪过一道金光？':'金弧内会被发现，跑远并等追击标记消退。中立守卫只在受伤后反击。'):BayPace.describe(sim),800,218,20,sea,ink,0,875);
        if(sim.regions&&!sim.trial)this.button('chart',1190,205,163,48,app.touch?'打开海图':'N  海图',21);
        this.line(327,239,946);this.line(327,643,946);
        this.box(783,269,2,341,0,'#c9a061');
        const wi=BayWeapons.ids.indexOf(sim.weapon);
        this.compass(533,392,129,.12);
        app.paint.gear.icon(sim.weapon,app.paint.gear.form,532,369,250,-.47);
        this.text(BayWeapons.names[sim.weapon],530,510,39,sea);
        this.text((sim.islet?'枫灯汊':stageNames[sim.stage-1])+'   ·   '+labels[sim.move]+'   ·   '+labels[sim.skill],531,555,23,ink,ink,0,430);
        this.text((app.touch?'武器技  ':'右键 / '+hotkey.special+'   ')+BayWeapons.specials[wi]+'  ·  '+BayWeapons.details[wi],531,594,21,'#77421c',ink,0,428);
        if(sim.shell)this.text('金贝  ·  再按普攻'+['引爆','回穿','跳弹'][wi]+'   /   身法弹反飞弹',531,623,19,sea,ink,0,438);
        const pc=app.paint;
        const settings=[
          ['sound','游戏音效',app.muted?'关闭':'开启',!app.muted],
          ['shake','画面震动',pc.shakeOn?'开启':'关闭',pc.shakeOn],
          ['flash','受击闪光',['关闭','柔和','标准'][[0,.45,1].indexOf(pc.flash)],!!pc.flash],
          ['auto','自动普攻',app.auto?'开启':'关闭',app.auto],
          ['model','角色表现',pc.use3D?'3D 模型':'手绘',pc.use3D]
        ];
        if(sim.crossing)settings.push(['slow','弹锚慢镜头',pc.slow?'开启':'关闭',pc.slow]);
        const sight=sim.roam&&!sim.trial;
        if(sight)settings.push(['sight',app.touch?'探索视野':'视野 · C / 滚轮',({near:'近景',wide:'开阔',far:'远眺'})[pc.stage.sight],true]);
        settings.forEach(([id,name,value,on],i)=>{
          const y=settings.length===7?270+i*56:settings.length===6?279+i*59:304+i*70;
          this.text(name,843,y,25,ink,ink,0,192,'left');
          this.button(i===4&&!pc.model.ready?null:id,1166,y,198,sight?48:52,value,23,on?'teal':'muted')
        });
        this.button('home',460,710,239,67,'回到标题',27);
        this.button('stats',789,710,318,67,sim.survey?'Tab   属性与装备':'Tab   属性与强化',26);
        this.button('continue',1137,710,273,78,'继续冒险',30,'orange')
      }else this.report(sim,win);
      c.restore();this.circleButton('full',1536,61)
    }
  }
  globalThis.BayScreens=BayScreens;
})();
