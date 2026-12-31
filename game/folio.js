// Field notes are UI state. Opening a page never advances a combat tick.
(() => {
  'use strict';
  const {ink,sea,paper,rust,gold}=BayStyle,{poly,star,ellipse,path}=BayDraw;
  const slot='bay.v1212.guide';
  // A stable bit per tutorial. Journal discoveries have their own save mask.
  const cards=[
    ['第一次靠岸','谁把船拖下了海？','岸上有两道拖痕，顺着沙滩一直伸进了海里。',
      '按 N 看海图，按 C 调视野。靠近小船按 E。','点小地图展开海图。走到小船旁，点互动。',
      '按住左键或 J 连击，遇险时按空格使出身法。','按住武器图标就能连击，遇险时点身法。'],
    ['岸上的痕迹','沙子里露出了一角','浪头一来，沙上的脚印就没了。那道刻痕却还在。',
      '靠近标记按 E 细看，兴许能认出谁来过。','走近标记，点下方提示，看看谁来过。',
      '按 Q 翻手记。海潮一变，旧路就未必走得通了。','点开手记。海潮一变，旧路就未必走得通了。'],
    ['中立守卫','它瞧见我了','那家伙打量我一眼，又沿着老路巡逻去了。',
      '顶着绿叶或盾徽的家伙，没挨打就不会还手。',null,
      '要从它身边挤过去，记得先松开普攻。',null],
    ['奇遇与巢穴','礁石后面有动静','巢里的家伙翻了个身，碎石子一路滚到我脚边。',
      '按 N 看海图。红冠标着巢穴，靠近按 E 挑战。','点海图找红冠。到了巢口，点互动才算挑战。',
      '赶路可以绕开。听说巢里藏的贝壳可不少。',null],
    ['金贝追击','手边闪了一下','一套连招刚打完，手边居然浮起了一枚金贝。',
      '金贝一露面，松开左键或 J，再按一下试试。','金贝一露面，松开普攻，再点一下试试。',
      '要是这时有飞弹迎面而来，还能用身法弹回去。',null],
    ['辨灯','雾里有几盏灯？','守灯人说，白天领船的老规矩，入夜就得倒过来。',
      '海图上标了小钟。靠近按 E，看看灯下的光点。','海图上标了小钟。走近点互动，看看灯下的光点。',
      '留意岸边的金色问号。拿定主意，再走进灯圈。',null],
    ['铁锚防反','铁链忽然绷紧了','锚还悬在头顶，脚边的落锚圈里就闪过一线金光。',
      '要是手里的招还没收住，怕是来不及接这一锚。',null,
      '先松开 J 或左键。那道光再亮时，能接住吗？','先松开普攻。那道光再亮时，能接住吗？'],
    ['回港与贝壳','得给口袋缝个衬里','一走路，兜里的贝壳就叮当响。港里的师傅最爱听了。',
      '对付寻常的小家伙，偶尔也能捡到贝壳。',null,
      '结算后按 H 回港。花贝壳改好的装备能一直用。','结算后点港口。花贝壳改好的装备能一直用。']
  ];
  // Voluntary challenges get a single page after acceptance, before their first
  // timed input. A new page doesn't depend on the cooldown of incidental tips.
  const encounters={
    garden:['月贝庭','脚底下亮了','我刚踩上贝石，前面就有一块跟着亮了起来。','贝石上没有把手，倒是磨出不少小脚印。',null,'要是走岔了，停一停，瞧瞧哪块石头还亮着。',null],
    chest:['风暴宝箱','锁眼里透出一点金光','我往金圈里一站，箱盖上的锁就松了一点。','脚下刚一泛红，就听见头顶的雷声。',null,'等雷停了再回来，锁眼里的金光竟然还在。',null],
    turtle:['迷途海龟','小家伙，跟上了没？','我沿着路标跑了一阵，回头一看，身后只剩一串脚印。','小龟腿短，落在后面了，就走回去接接它。',null,'陪它走到水边吧。海风一吹，伤口也好受些。',null],
    trade:['浮舟商铺','船医的两只药箱','「先让我瞧瞧伤口。擦破点皮，可别花冤枉钱。」','靠近药箱按 E。左边的草药白送，右边的能治好伤。','走近后点互动。左箱的草药白送，右箱能治好伤。','只能选一箱。买药要花这趟出海捡的贝壳。',null],
    fish:['金鳍钓场','鱼线绷紧了','老渔夫没看水面，眼睛一直跟着那根指针走。','按 E 提竿。他在刻度上涂的金漆都磨掉了。','点互动提竿。刻度上那段金漆都磨掉了。','收鱼能换贝壳。再钓若失手，连鱼篓里的也留不住。',null],
    beacon:['风眼灯塔','浪花没打湿他的鞋','老守塔人每次躲浪，挑的都不是同一块礁石。','浪头快到时，留意礁石边上泛起的青圈。',null,'躲过一阵别急着走，看看下一阵浪从哪边来。',null]
  };
  const base=cards.length,events=Object.keys(encounters);
  cards.push(...Object.values(encounters));
  const all=(1<<cards.length)-1;
  function open(){
    let d;
    try{d=JSON.parse(localStorage.getItem(slot))}catch{}
    return {off:d?.off===true,seen:Number.isInteger(d?.seen)&&d.seen>=0&&d.seen<=all?d.seen:0,index:0,next:0}
  }
  function save(b){
    try{localStorage.setItem(slot,JSON.stringify({off:b.off,seen:b.seen}));b.local=true}catch{b.local=false}
  }
  function toggle(a,reset=false){
    const b=a.book;
    if(reset){b.seen=0;b.off=false}else b.off=!b.off;
    save(b);SFX.play('choose',.55)
  }
  const pages=a=>BayTraces.records.filter(n=>n.bit&(a.port.data.notes|a.game?.traces?.mask));
  function record(a,e,mode){
    BayHarbor.sync(a.port);
    const d=a.port.data;
    if(!(d.notes&e.bit))BayHarbor.commit(a.port,{...d,notes:d.notes|e.bit});
    a.book.seen|=2;save(a.book);
    if(a.game.state!=='play')return;
    a.trace={bit:e.bit,branch:0};a.toastTime=0;mode('trace');SFX.play('garden',.8)
  }
  function detect(a,mode){
    const g=a.game,b=a.book;
    if(b.off||b.seen===all||g.tides?.active)return;
    const site=g.explore?.active;
    const started=site&&g.time-site.at<BayTiming.step*.75;
    if(!started&&(!g.trial&&g.time<b.next||g.time<1.45))return;
    const fresh=i=>!(b.seen&(1<<i)),p=g.player;
    const close=(o,d)=>o&&Math.abs(o.x-p.x)<d&&Math.hypot(o.x-p.x,o.y-p.y)<d;
    let id=-1;
    if(g.trial){
      if(g.trial.bell&&fresh(6)&&g.time-g.crossing.at>=.67)id=6;
    }else if(started){
      const n=events.indexOf(site.kind);
      const i=n>=0?base+n:site.kind==='letter'?5:site.kind==='nest'?3:-1;
      if(i>=0&&fresh(i))id=i
    }else if(!g.front?.tell&&!g.hunt?.active&&!g.captains?.active&&!g.boss&&!g.explore?.active&&!g.encounter?.hostile&&!p.charging){
      if(fresh(0))id=0;
      else if(g.traces&&fresh(1)&&g.traces.sites.some(o=>!o.done&&close(o,350)))id=1;
      else if(fresh(5)&&g.letter&&!g.letter.done&&close(g.letter,300))id=5;
      else if(fresh(3)&&g.explore?.sites.some(o=>o.kind==='nest'&&!o.done&&close(o,400)))id=3;
      else if(fresh(2)&&g.awareness&&(!g.roam||g.crossing)&&g.camps?.some(c=>!c.active&&close(c.resident,380)))id=2;
      else if(fresh(4)&&g.shell?.ready&&g.time-g.shell.ready.at<.14)id=4;
      else if(fresh(7)&&g.time>25&&g.coins>=6&&g.nearby?.type==='stall')id=7;
    }
    if(id<0)return;
    b.index=id;b.notes=false;a.toastTime=0;
    SFX.play('choose',.54);mode('guide')
  }
  function act(a,id,mode){
    const b=a.book,m=a.mode;
    if(id==='guide-toggle'&&(m==='notebook'||m==='harbor'&&!a.restore||m==='guide')){
      toggle(a);return true
    }
    if(id==='guide-reset'&&m==='harbor'&&!a.restore){toggle(a,true);a.message='已恢复首次提示';a.said=a.t;return true}
    if(m==='trace'){
      if(id==='trace-past'&&a.trace.bit===32){record(a,{bit:16},mode);return true}
      if(id==='trace-1'||id==='trace-2'){a.trace.branch=+id.slice(-1);SFX.play('choose',.6)}
      else if(id==='trace-close'){b.next=a.game.time+10;mode('play')}
      return true
    }
    if(m==='guide'){
      if(id==='read'&&a.age>.16){
        b.seen|=1<<b.index;b.next=a.game.time+13;save(b);
        SFX.play('click');mode('play')
      }
      return true
    }
    if(id==='intel-quick'&&a.game?.intel&&m==='play'){
      b.back=m;b.notes=false;b.plan=true;
      b.planIndex=Math.max(0,BayIntel.rows.findIndex(o=>o.bit===a.game.intel.last?.bit));
      SFX.play('click');mode('notebook');return true
    }
    if(id==='notebook'&&a.game?.survey&&['play','notebook','pause'].includes(m)){
      if(m==='notebook'){b.next=Math.max(b.next,a.game.time+3);mode(b.back)}
      else {b.back=m;b.notes=false;b.plan=false;mode('notebook')}
      SFX.play('click');return true
    }
    if(m!=='notebook')return false;
    if(id.startsWith('book-'))b.plan=false;
    if(id==='book-intel'&&a.game.intel){
      b.plan=true;b.notes=false;
      b.planIndex=Math.max(0,BayIntel.rows.findIndex(o=>o.bit===a.game.intel.last?.bit))
    }
    if(b.plan&&/^intel-row-[0-2]$/.test(id))b.planIndex=+id.slice(-1);
    if(id==='book-notes'){b.notes=true;b.bit=pages(a).at(-1)?.bit}
    if(id==='book-guide'){b.notes=false;b.index=0}
    if(id==='book-sites'){b.notes=false;b.index=base}
    if(id.startsWith('card-'))b.index=+id.slice(5);
    if(id.startsWith('note-'))b.bit=+id.slice(5);
    SFX.play('choose',.52);return true
  }
  function key(a,k,click){
    const m=a.mode,b=a.book;
    if(k==='KeyQ'&&a.game?.survey&&['play','pause','notebook'].includes(m)){click('notebook');return true}
    if(!['trace','guide','notebook'].includes(m))return false;
    if(['Space','Escape','KeyP','Enter','KeyE'].includes(k))click(m==='guide'?'read':m==='trace'?'trace-close':'notebook');
    else if(m==='trace'&&a.trace.bit===32&&/^(Digit|Numpad)3$/.test(k))click('trace-past');
    else if(m==='trace'&&a.trace.bit>=16&&/^(Digit|Numpad)[12]$/.test(k))click('trace-'+k.slice(-1));
    else if(m==='notebook'){
      if(k==='ArrowLeft'||k==='ArrowRight'||k==='Tab'){
        const tab=b.plan?3:b.notes?1:b.index>=base?2:0;
        const tabs=['book-guide','book-notes','book-sites'];
        if(a.game?.intel)tabs.push('book-intel');
        click(tabs[(tab+tabs.length+(k==='ArrowLeft'?-1:1))%tabs.length])
      }
      const step=k==='ArrowDown'?1:k==='ArrowUp'?-1:0;
      if(step&&b.plan){click('intel-row-'+((b.planIndex+3+step)%3));return true}
      if(step){
        const list=pages(a),start=b.index>=base?base:0,n=b.notes?list.length:start?events.length:base;
        if(n)click(b.notes?'note-'+list[(list.findIndex(o=>o.bit===b.bit)+n+step)%n].bit:'card-'+(start+(b.index-start+n+step)%n))
      }
    }
    return true
  }
  function hud(u,g){
    if(g.intel)BayIntelFX.hud(u,g);
    const x=g.trial?1520:1366,y=g.trial?121:99;
    const hover=u.zone('notebook',x-71,y-25,142,50);
    BayInstruments.shell(u,x,y,135,40,hover?'#195756':'#0e2c37',hover?paper:'#d2a96b');
    u.text(u.app.touch?'航海手记':'Q  手记',x,y,20,hover?paper:gold,ink,1)
  }
  // The lamp on the distant island is the focus of the navigator's gaze.
  // One still background and the same rig used in combat share the stage.
  function tideChart(u){
    const plate=BayDraw.canvas(1600,900),c=plate.getContext('2d');
    c.drawImage(u.a.wharf121,0,0);
    const fade=c.createLinearGradient(732,0,1072,60);
    fade.addColorStop(0,'#09263900');fade.addColorStop(.63,'#09263950');fade.addColorStop(1,'#0d2c44eb');
    c.fillStyle=fade;c.fillRect(0,0,1600,900);
    // The painted seam and stitches of the rolled chart.
    const edge='M984 -5 C891 183 947 300 917 435 S896 725 811 908';
    const night=c.createLinearGradient(1198,0,1362,900);
    for(const [p,k] of [[0,'#0e2537df'],[.43,'#113b51fa'],[1,'#071d30ff']])night.addColorStop(p,k);
    c.save();c.shadowColor='#10232dc4';c.shadowBlur=22;c.shadowOffsetX=-7;
    path(c,edge+' L1610 910 L1610 -5Z',night);c.restore();
    c.save();c.globalAlpha=.36;path(c,edge+' L1610 910 L1610 -5Z',u.grain);c.restore();
    path(c,edge,null,'#0e252c',11);
    path(c,edge,null,'#b5864c',5);
    path(c,edge,null,'#efd799',2);
    c.save();c.translate(11,0);c.setLineDash([9,7]);path(c,edge,null,'#ffc98276',1.6);c.restore();
    c.save();c.translate(1244,369);
    for(const r of [193,201,258,264,284])ellipse(c,0,0,r,r,null,'#91e4d420',1.5);
    for(let j=0;j<120;j++){
      c.rotate(Math.PI/60);
      if(j%15===0)poly(c,[0,-262,-12,-192,0,-58,12,-192],'#fbe2a40a','#ffe0a91c',1);
      poly(c,[0,-264,0,j%5===0?-246:-256],null,j%5===0?'#ffe8be49':'#eacb812c',1.4);
      if(j%15===0)star(c,0,-265,8,'#eec98c8f')
    }
    c.restore();
    // Ground the feet with a foreshortened silhouette. This cast shadow
    // uses the original model bake and never samples the title lettering.
    const cast=BayDraw.canvas(496,153),q=cast.getContext('2d');
    q.save();q.transform(.54,.026,.197,-.19,-100,128);
    q.drawImage(u.a.horizon,0,0,1024,900,0,0,1024,900);q.restore();
    q.globalCompositeOperation='source-in';q.fillStyle='#38233b6e';q.fillRect(0,0,496,153);
    c.drawImage(cast,151,718);
    const end=c.createLinearGradient(0,696,0,900);
    end.addColorStop(0,'#10243c00');end.addColorStop(1,'#0e192376');
    c.fillStyle=end;c.fillRect(0,696,1600,204);
    return plate
  }
  function title(u,word,t){
    const c=u.c,x=1244,v=u.app.paint,model=v.model,still=u.lowMotion;
    if(still)t=.5;
    c.drawImage(u.harborChart??=tideChart(u),0,0);
    const {sin,cos,PI}=Math;
    c.save();
    // Gulls, in three different phases, between the wharf and the island.
    for(let i=0;i<3;i++){
      const s=(.337+i*.11+t*.017)%1,y=325-141*s+sin(t*.51+i*6.85)*17+18*i,wing=sin(4.4*t+i*1.74)*.32;
      c.save();c.translate(464+s*332,y);
      c.globalAlpha=.71*sin(PI*s);c.scale(1.35-i*.2,1.35-i*.2);
      for(const d of [-1,1]){
        c.save();c.scale(d,1);c.rotate(wing);
        path(c,'M0 0 Q5 -10 15 -7 Q7 -7 1 2L-2 2Z','#223f55');c.restore()
      }
      c.restore()
    }
    c.globalCompositeOperation='lighter';
    const pulse=.5+.5*cos(t*1.68),h=7+7*pulse;
    const glow=c.createRadialGradient(835,431,1,835,431,29+h);
    glow.addColorStop(0,'#ffdd98e0');glow.addColorStop(.32,'#ff975065');glow.addColorStop(1,'#ff8a3800');
    ellipse(c,835,431,53,53,glow);star(c,835,431,h,'#fff3c4');
    for(let j=0;j<21;j++){
      const y=506+3.48*j;
      ellipse(c,836+sin(t*1.75+j*4)*(5+j*.75),y,1+5*pulse+j*.38,.82,'#ffd88870')
    }
    const flame=c.createRadialGradient(169,281,1,169,281,120+sin(t*3.9)*5);
    flame.addColorStop(0,'#ffb34d45');flame.addColorStop(1,'#ff9a2700');
    ellipse(c,169,281,128,128,flame);
    c.restore();
    // Render at studio resolution. On unsupported systems use the exact same
    // rig, weapon and pose baked by tests/portrait1213.cjs.
    v.gear.ground(407,716,315);
    const pose={t,studio:true,storm:true,weapon:'hammer',form:0,tilt:.19,
      yaw:.81+(still?0:.046*sin(.77*t)),headTurn:.13+(still?0:.062*sin(t*1.02+.19))};
    if(v.use3D&&model.ready&&model.render(pose))model.draw(c,407,720,2.9);
    else c.drawImage(u.a.horizon,0,0,1024,900,0,0,1024,900);
    c.save();
    for(let i=0;i<44;i++){
      const k=(i*.431+t*(.032+.008*(i%4)))%1,j=i*73.8;
      c.globalAlpha=sin(k*PI)*(.41+.27*cos(t*2+j));
      const xx=57+(i*673)%754+sin(j+t*.64)*63,yy=759-(i*53)%283-k*301;
      if(i%10===0)star(c,xx,yy,5,'#fff8c3');
      else ellipse(c,xx,yy,1.25+i%3*.48,1.45,'#fff2ae')
    }
    c.restore();
    c.save();c.translate(x,208);
    for(let j=-6;j<=6;j++){
      if(j)ellipse(c,j*22.5,j*j*.37,2.6,2.6,'#e1bb78');else star(c,0,0,12,'#ffc45e')
    }
    c.shadowColor='#051522';c.shadowBlur=8;c.shadowOffsetY=6;
    word(c,'橘   子   海   湾',0,61,36,'#efd09a',1,'#deb177','"STKaiti","KaiTi"');
    const wash=u.gradient(92,148,'#fff9db','#ffe0ac','#f4b463');
    for(let i=0;i<5;i++)word(c,'第十三盏灯'[i],(i-2)*100,[173,148,166,145,166][i],[105,106,104,126,114][i],wash,1,'#ffe7b6');
    c.restore();
    path(c,'M1004 470Q1187 429 1450 440L1422 445Q1210 443 1029 472L1043 465Z M1050 480L1254 447L1103 476Z','#ea7146');
    word(c,'序 章     /     图 上 的 空 白',x,516,26,'#f8deae',0,ink,'"STKaiti","KaiTi"')
  }

  function vignette(u,index,x,y,r){
    const c=u.c;c.save();c.translate(x,y);c.scale(r/80,r/80);
    ellipse(c,0,0,81,81,'#123840','#ab6a3c',4);
    ellipse(c,0,0,74,74,null,'#ddb673',1.5);
    for(let j=0;j<12;j++){c.rotate(Math.PI/6);poly(c,[0,-73,-2,-67,2,-67],gold)}
    if(index>=base){
      const glyph=['贝','雷','龟','药','钓','灯'][index-base];
      u.text(glyph,0,-3,64,paper,ink,2);
      path(c,'M-35 33 Q-18 23 0 33 T35 33',null,gold,4)
    }else if(index===2)BayHuntFx.badge(c,0,0,2,false);
    else if(index===3)BayRegionFX.emblem(c,3,0,0,2.4);
    else if(index===4||index===7)index===7?BayInstruments.currency(c,0,0,49):u.clipArt(u.a.hud,[1402,21,56,53],-42,-42,84,84,42);
    else if(index===5)BayLetterFX.badge(c,false);
    else if(index===6){
      path(c,'M0 -22V40M-16 -12H16M-39 5Q0 74 39 5M-26 6L-40 2L-43 16M26 6L40 2L43 16',null,gold,8);
      ellipse(c,0,-36,11,11,null,gold,7)
    }else{
      poly(c,[-48,26,-36,-34,-10,-24,23,-38,44,-28,52,28,28,21,-7,38],paper,'#613e26',3);
      path(c,'M-10 -24L-7 38 M23 -38L28 21',null,'#c59057',2);
      c.setLineDash([3,6]);path(c,'M-33 12Q-15 -18 -2 6T30 -9',null,sea,4);c.setLineDash([]);
      path(c,'M21 -17L37 -2M36 -17L22 -1',null,'#b14227',5)
    }
    star(c,58,-57,10,gold);c.restore()
  }
  function draw(u){
    const a=u.app,b=a.book,k=b.index,d=cards[k],touch=a.touch;
    u.backdrop(a.game,a.mode);
    const label=b.off?'首次提示  关':'首次提示  开';
    if(a.mode==='guide'){
      u.parchment(325,236,950,426);u.ribbon('航海手记',800,235,385,44);
      vignette(u,k,481,427,98);
      u.text(d[1],623,333,39,sea,ink,0,556,'left');
      const tide=a.game?.tides&&BayTides.forecast(a.game);
      const sub=tide&&k===0?'今日潮况「'+tide.name+'」。两条船共用一根缆，只能选一条。':d[2];
      u.text(sub,624,390,21,rust,ink,0,577,'left');
      u.line(624,417,558);
      for(let i=3;i<=5;i+=2){
        const msg=touch&&d[i+1]||d[i];
        u.text(msg,624,465+27*(i-3),24,ink,ink,0,576,'left')
      }
      u.button('guide-toggle',537,598,294,55,label,22);
      u.text('已暂停',788,598,21,sea);
      u.button('read',1035,598,307,66,touch?'继续航行':'空格   继续航行',25,'orange');return
    }
    u.parchment(185,81,1230,743);
    u.ribbon('航海手记',800,84,426,44);
    const extra=k>=base;
    const intel=a.game?.intel;
    const sections=[['guide','随船指南'],['notes','沿途见闻'],['sites','奇遇玩法']];
    if(intel)sections.push(['intel','决战情报']);
    const current=b.plan?3:b.notes?1:extra?2:0;
    sections.forEach(([id,label],i)=>u.button('book-'+id,(intel?337:384)+i*(intel?211:263),179,intel?199:244,60,label,intel?24:26,i===current?'orange':'teal'));
    u.button('notebook',intel?1228:1223,179,233,60,touch?'合上手记':'空格   合上手记',24);
    u.line(259,233,1081);u.line(259,715,1081);
    if(intel&&b.plan)BayIntelFX.page(u,a.game,b);
    else {
    const notes=pages(a),offset=extra?base:0,list=b.notes?notes:extra?cards.slice(base):cards.slice(0,base);
    list.forEach((o,i)=>{
      const y=275+55*i,id=b.notes?'note-'+o.bit:'card-'+(i+offset),sel=b.notes?b.bit===o.bit:b.index===i+offset;
      const hover=u.zone(id,250,y-26,331,52);
      if(sel||hover)u.strokeWash(417,y,310,45,sel?'#0e4c55':'#844d31');
      u.text(b.notes?o.title:o[0],421,y,23,sel||hover?paper:ink);
      if(sel)star(u.c,298,y,7,gold)
    });
    const note=notes.find(o=>o.bit===b.bit);
    if(note&&b.notes&&BayTraces.vignette)BayTraces.vignette(u,note.bit,980,333,1);
    else vignette(u,b.notes?1:k,980,333,76);
    u.text(b.notes?note?.title||'这页还是空的':d[1],980,464,38,sea,ink,0,685);
    const lines=b.notes?((note&&BayTraces.lines(a.game,note.bit))||['我想去第十三盏灯下面看看。','先沿岸走走吧。退潮后，兴许有东西露出来。']):[d[2],touch&&d[4]||d[3],touch&&d[6]||d[5]];
    lines.forEach((s,i)=>u.text(s,980,538+i*51,24,i||b.notes?ink:rust,ink,0,701));
    }
    u.text(b.local===false||!a.port.local?'浏览器未保存，请到港口导出存档':touch?'点左页的条目翻看':'←  →   换页       ↑  ↓   翻看条目',272,762,22,sea,ink,0,650,'left');
    u.button('guide-toggle',1194,761,285,56,label,23)
  }
  function stats(u,g){
    const d=g.harbor,C=BayHarbor.cfg;
    u.text('随船装备',813,166,26,gold,ink,0,225,'left');
    const rows=[['软木救生衣',d.hull,'初始生命 +'+C.hull*d.hull],['飞鱼短靴',d.fin,'移动速度 +'+C.fin*d.fin],['珊瑚磨石',d.edge,'攻击伤害 +'+Math.round(100*C.edge*d.edge)+'%']];
    rows.forEach(([name,n,effect],i)=>{
      const y=240+77*i;
      u.text(name,823,y,25,paper,ink,0,182,'left');
      u.text(n+' / 3',1086,y,24,gold);
      u.text(effect,1403,y,23,paper,ink,0,236,'right');
      u.line(823,y+36,578,'#997548')
    });
    u.text('本次航行',823,487,27,gold,ink,0,180,'left');
    BayInstruments.currency(u.c,842,548,18);u.text('随身贝壳  '+g.coins+'         港存贝壳  '+u.app.port.data.bank,875,548,25,paper,ink,0,529,'left');
    u.text('本次调查  '+(g.traces?.sites.filter(o=>o.done).length||0)+' 处         手记  '+pages(u.app).length+' 篇',823,607,24,paper,ink,0,582,'left');
    u.text(g.intel?'决战情报    '+(g.intel.order.map(b=>BayIntel.row(b).name).join('   ·   ')||'尚未记录'):'结算后回港添置装备，下次出海生效。',823,686,22,'#a0e5da',ink,0,580,'left');
    u.text(g.intel&&!g.trial?(u.app.touch?'脱战后留意时钟，等「提前迎战」亮起再点。':'脱战后等「提前迎战」亮起，按 B 再按一次确认。'):u.app.touch?'回到战斗后点手记可翻看线索。':'回到战斗后按 Q 翻看手记，按 N 看海图。',823,747,22,'#a0e5da',ink,0,580,'left')
  }
  globalThis.BayFolio=Object.freeze({open,act,key,detect,record,draw,hud,title,stats});
})();
