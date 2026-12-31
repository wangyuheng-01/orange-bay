// Two leaves in one logbook. Story flags never seed encounters or change loadouts.
(() => {
  'use strict';
  const {ink,paper,sea,rust,stageNames}=BayStyle;
  const finds=['断链缠着一根白伞骨，尖头还沾着墨。','锚上绑着一把伞。伞里画满了亮灯的窗。'];
  const pages=[
    {title:'缆桩底下还藏着什么？',
     terrain:'船老大说，退潮时才能看清旧缆桩的根。',
     plan:'他还说，滩上有把伞，伞柄朝天，接了好些雨水。',
     foes:[['寄居蟹和果冻','蟹钳一抬，别挡路。果冻会吐泡。'],
      ['赤钳王  ·  可以绕过','巨钳护得住脑袋，护得住背吗？'],
      ['锚钳将军','锚落下时会闪过一道金光。那时，链子绷得最紧。']]},
    {title:'是谁把潮尺装反了？',
     terrain:'礁湾那把量潮尺，我亲手帮人立过。',
     plan:'最近来量潮的水手，倒都蹲在青瓷罐边上。',
     foes:[['灯笼鱼、海胆和水母','提防冲撞、尖刺和分岔的水泡。'],
      ['幽潮母  ·  可以绕过','打雷时，青珠也跟着亮了。'],
      ['锚钳将军','浪退的时候，看看他还来不来得及把锚收回去。']]}
  ];
  function next(a,includeWarning=true){
    const both=a.pages===3,met=(a.port?.data.notes||0)&(both?32:16);
    const text=both?(met?'我顺着两道潮线往下画，笔尖停在同一片空白里。':'苍鹭把伞收了。他还在老地方等谁呢？'):
      met?(a.pages===1?'月灯礁湾的水里，会不会也映着一盏灯？':'听说橘子海湾退了潮，正好去沙滩上瞧瞧。'):
      a.pages?'岸边修伞的苍鹭，兴许认得我带回来的东西。':'老辈人说，潮退尽了，雾外还会亮一盏灯。';
    return text+(includeWarning&&a.pagesLocal===false?'   ·   本机未保存':'')
  }
  function draw(u){
    const a=u.app,c=u.c,i=a.loadout.stage-1,page=pages[i],found=a.pages&(1<<i);
    u.wharf();u.parchment(100,85,1400,712);
    u.ribbon('第十三盏灯',800,86,478,44);
    u.box(794,153,2,583,1,'#ad753e80');
    const note=(s,x,y,size=23,col=ink,w=563)=>u.text(s,x,y,size,col,ink,0,w,'left');
    for(let j=0;j<2;j++){
      u.button('page-'+(j+1),306+294*j,177,270,56,(j+1)+'   '+stageNames[j],24,i===j?'orange':'teal');
    }
    c.save();c.translate(452,328);c.rotate(-.021);
    u.box(-283,-100,566,200,1,'#fffee8','#b18650',2);
    c.drawImage(i?u.a.reef:u.a.coast,0,300,3200,1032,-275,-92,550,184);
    c.fillStyle='#0d303bcc';c.fillRect(-275,38,550,54);
    u.text(page.title,0,65,29,paper,ink,2);
    u.pin(-223,-93,8);u.pin(222,-94,8);c.restore();
    const traced=a.pages&(i?1:2);
    note('绘图师手记',175,476,28,rust);
    const letter=i?['早市上，我问卖鱼的婆婆，今儿什么时候退潮。',
      '「这得看你把脚踩在哪片沙滩上。」',
      traced?'我拿白伞骨在图上比划。她瞧着，笑出了声。':'我摊开海图，想请她把涨潮的地方圈出来。',
      '「要是能画明白，我还用得着天天来瞧？」']:
      ['头一回画海图，我把礁石画成了小鲸鱼。',
      '老师傅叫我擦掉。我偷偷给它添了条尾巴。',
      traced?'今天我又添了把伞，刚好够小鲸鱼遮雨。':'这么多年过去，小鲸鱼还在老地方。',
      '倒是图角那块空白，我迟迟没敢下笔。'];
    letter.forEach((s,j)=>note(s,175,520+35*j,24));
    u.line(174,655,550);note(page.terrain,175,689,23,sea);note(page.plan,175,728,23,sea);
    note('领航员的提醒',858,173,32,sea);
    if(a.port?.data.letters&(1<<i))note('曾找到真灯',1221,173,23,rust,178);
    const chart=a.touch?'海图上的小钟':'按 N 找海图上的小钟';
    [chart+'，敲响它，看看雾里的灯。',
     i?'老水手说，夜里有些灯，比白天还急着招呼船。':'老水手说，大白天舍不得点灯的，哪敢托它领航？',
     '听见钟声，连追你的家伙也会朝假灯跑。',
     '带盾的守卫只顾巡逻，擦肩而过时记得收好兵器。']
      .forEach((s,j)=>note(s,858,221+31*j,22,j===1?sea:ink));
    u.line(858,337,556);
    const t=u.lowMotion?0:a.t;
    BayLords.draw({c,t,gear:a.paint.gear,in3D:false,flash:0},{
      x:1325,y:i?502:477,r:i?71:64,angle:i?1.79:1.84,lord:i?'tide':'claw',motion:'guard'
    },0);
    for(let j=0;j<page.foes.length;j++){
      const y=375+j*90;
      note(page.foes[j][0],858,y,23,rust,j===2?543:357);
      note(page.foes[j][1],858,y+36,21,ink,j===2?550:350);
    }
    u.line(857,626,556);
    note(found?finds[i]:'将军用铁链封住了海湾。他到底在怕什么？',857,666,22,sea);
    note(a.pages?next(a,false):'趁着风顺，两边都能去。先去哪儿瞧瞧呢？',857,718,22,rust);
    if(a.pages&&a.pagesLocal===false)note('本机未保存，离开前请到港口导出存档。',857,754,19,rust);
    u.button('journal',800,812,375,71,(a.touch?'':'V  ')+'返回出海准备',27,'orange')
  }
  // Replays and regression fixtures can still instantiate a pre-survey voyage.
  const {gold,labels,roman}=BayStyle,{ellipse,path}=BayDraw;
  function hud(u,g){
    const touch=u.app.touch,ready=g.player.xp>=g.player.nextXp;
    const hot=u.zone('provision',1261,15,123,55),can=!g.provision.paid&&g.coins>=BayBalance.refitCost;
    if(!hot&&!ready&&g.provision.paid&&!g.provision.manual&&!touch)return;
    const x=1329,col=ready?gold:can?'#a6f4cd':paper;
    const over=u.zone('provision',1242,73,174,47);
    BayInstruments.shell(u,x,96,154,36,hot||over?'#92552b':'#0c303df3',col);
    u.text((touch?'': 'Q  ')+(ready?'可强化':can?'可改装':'整备'),x,96,20,col,ink,1,140)
  }
  function provision(u,g){
    const a=u.app,c=u.c,p=g.player,b=g.provision;
    const keys=s=>a.touch?'':s+'  ',cost=BayBalance.refitCost,ready=p.xp>=p.nextXp;
    u.backdrop(g,'provision');u.parchment(178,121,1244,645);
    u.ribbon('船上整备',800,112,430,47);
    u.text(g.beacon?BayPort.orderText(g):'铁匠只留下了一枚铆钉。每航次可改装一次。',800,197,25,sea,ink,0,1070);
    u.text('手头有 '+g.coins+' 枚贝壳    ·    改装花费 '+cost+' 枚    ·    '+(g.beacon?'改装限本局一次，余款带回港口':'贝壳与改装仅本局有效'),800,241,23,rust);
    for(const [j,id] of ['arm','art'].entries()){
      const key=j?g.skill:'forge',card=g.upgrades[key],n=g.ranks[key],x=523+j*554,sel=(b.paid||a.order)===id;
      const hot=!b.paid&&u.zone(id,x-260,280,520,167);
      const r=n+(b.paid||n===card.max?0:1);
      u.strokeWash(x,364,518,146,sel?'#0c5c59':hot?'#8b4e24':'#3b3730');
      if(j)u.talent(key,x-223,309,106,49);
      else a.paint.gear.icon(g.weapon,1,x-170,361,128,-.56);
      u.text((b.paid?(sel?'已改装  ':''):keys(j+1))+(j?labels[key]:BayWeapons.names[g.weapon]),x+49,324,23,gold,ink,1,290);
      u.text(card.title+'  '+roman[r],x+49,364,28,paper,ink,2,305);
      u.text(r?card.descs[r-1]:'未取得',x+49,401,20,paper,ink,1,306);
      if(sel)u.check(x+209,308)
    }
    const id=a.order==='arm'?'forge':g.skill;
    const reason=b.paid?'本局已改装过了':!a.order?'先选武器或人物技，再确认付款':g.ranks[id]>=5?'此项已满级':
      g.coins<cost?'还差 '+(cost-g.coins)+' 枚贝壳':'';
    if(reason)u.text(reason,800,493,25,sea);
    else u.button('buy',800,492,406,64,keys('Enter')+'花 '+cost+' 贝壳改装',25,'orange');
    u.line(278,548,1044);
    u.text('经验 '+p.xp+' / '+p.nextXp,411,609,26,sea);
    u.button('hold',779,609,345,64,keys('T')+(b.manual?'当前 · 手动选卡':'当前 · 自动弹出'),24);
    if(ready)u.button('claim',1166,609,291,64,keys('空格')+'现在强化',25,'orange');
    else u.text('攒满经验后可强化',1166,609,22,rust);
    u.text((b.manual?'攒够经验后，回这里选卡。':'挑战结束后再弹出选卡。')+'决战开始前，你还能把没选的卡补齐。',800,692,22,sea,ink,0,1033);
    u.button('provision',800,775,358,74,keys('Q')+'回到战场',29,'orange')
  }
  globalThis.BayJournal=Object.freeze({draw,next,finds,hud,provision});
})();
