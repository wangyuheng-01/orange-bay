// Mapmaker's sketchbook. The small animated diagrams illustrate a cue,
// never feed positions, timing or actions back into the simulation.
(() => {
  'use strict';
  const {ink,paper,sea,rust,gold}=BayStyle,{path,ellipse,star,poly}=BayDraw;
  const cyan='#85f2db',foam='#fff2cd',brass='#ffd383',navy='#0a2835',red='#ff9468';
  const {PI,sin,cos,min,max}=Math,clamp=t=>min(1,max(0,t));
  const lines=(c,d,color,w=2)=>{c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(d))};
  function fish(c,x,y,dir){
    c.save();c.translate(x,y);c.scale(dir,1);
    path(c,'M-17 0 Q-1 -14 15 0 Q-1 14 -17 0 L-26 7 L-24 -7Z',cyan,navy,1.5);
    ellipse(c,7,-1,1.8,1.8,navy);c.restore()
  }
  function otter(c,x,y){
    c.save();c.translate(x,y);
    path(c,'M-8 3 Q-29 12 -27 20 Q-12 18 2 7Z','#e46a47',navy,2);
    for(const a of [-1,1])ellipse(c,a*10,-9,5,5,'#c57740',navy,2);
    ellipse(c,0,0,14,13,'#cd8a55',navy,2);ellipse(c,0,5,11,7,foam);
    for(const a of [-1,1])ellipse(c,a*6,-1,1.8,2.4,navy);
    ellipse(c,0,3,3,2,navy);ellipse(c,-1,-14,6,5,'#ff992b',navy,1.3);
    ellipse(c,4,-19,5,2.3,'#8bd093',navy,1.2);c.restore()
  }
  function diagram(u,b,y,known){
    const c=u.c,a=u.app,t=(a.lowMotion||a.paint?.lowMotion)?.7:(a.t%4)/4;
    c.save();c.translate(977,y);c.lineJoin='round';c.lineCap='round';
    const cut=new Path2D('M-326 -72 L-307 -79 L-108 -78 L85 -81 L305 -76 L327 -64 L321 -38 L326 -2 L323 65 L302 76 L-224 78 L-324 72 L-320 39 L-327 12 Z');
    c.fillStyle='#103846';c.fill(cut);c.lineWidth=4;c.strokeStyle='#aa8252';c.stroke(cut);c.clip(cut);
    for(let j=-9;j<=9;j++)for(const axis of [0,1]){
      c.beginPath();if(axis)c.moveTo(35*j,-95),c.lineTo(35*j,95);
      else c.moveTo(-340,35*j),c.lineTo(340,35*j);
      c.strokeStyle='#efd89a1c';c.lineWidth=1;c.stroke()
    }
    for(let i=0;i<10;i++){
      const x=(i*191)%640-305,h=(i*47)%132-65;
      lines(c,'M'+x+' '+h+'q9 4 18 0t19 0','#a7eee43a',1.4)
    }
    if(b===1){
      // From loose chain to the instant the chain takes the load.
      const hot=t>.5&&t<.84,k=clamp((t-.12)*1.75);
      for(const d of [1,.76])ellipse(c,100,19,91*d,39*d,hot?'#ffce5825':'#e84e3822',hot?brass:red,2);
      const x=-132+215*k,h=-11-51*sin(k*PI);
      for(let i=0;i<12;i++){
        const f=i/12;c.save();c.translate(-224+(x+224)*f,-42+(h+42)*f+(1-k)*26*sin(f*PI));
        c.rotate(.3);ellipse(c,0,0,9,3.3,null,hot?brass:'#b7d4c7',2);c.restore()
      }
      BayIntel.icon(c,1,x,h,25,true);
      otter(c,125,17);
      if(hot)for(let i=0;i<7;i++)star(c,100+96*cos(i*.9),12+48*sin(i*.9),5,brass);
      u.text('链响',-201,24,22,foam,navy,2);u.text('金光',234,-12,22,brass,navy,2);
      u.text(known?'普攻':'落点',234,17,22,foam,navy,2)
    }else if(b===2){
      const h=t*60-30;
      for(const [x,w] of [[-328,128],[-83,165],[201,134]]){
        c.fillStyle='#a74c4880';c.fillRect(x,-87,w,174);
        c.save();c.beginPath();c.rect(x,-80,w,160);c.clip();
        for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
          const q=x+j*48;
          lines(c,'M'+q+' '+(h+32*i)+'q12 -10 24 0t24 0','#f6a677b3',2)
        }
        c.restore()
      }
      for(const x of [-200,-83,82,201])lines(c,'M'+x+' -84V84',x<0?foam:cyan,3);
      u.text('原水道',-141,-48,21,foam,navy,2);u.text(known?'镜潮':'鱼影',141,-48,21,cyan,navy,2);
      fish(c,132,41,-1);fish(c,163,26,1);
      otter(c,142*clamp(t*2.7),5)
    }else{
      const k=clamp((t-.22)*2.8),x=-186+269*k;
      if(k<1){
        c.fillStyle='#d955545c';c.fillRect(-211,-15,341,61);
        lines(c,'M-211 -15H125M-211 46H125M-18 2L4 15 -18 28',red,3)
      }
      if(k===1){
        for(const s of [-1,1])lines(c,'M85 15l'+(s*32)+' 15 -3 9 '+(s*25)+' 9',brass,2.5);
        star(c,78,14,36,'#ffdf8d6b');u.text(known?'反击':'钳印',208,17,24,brass,navy,2)
      }
      BayIntel.icon(c,4,x,15,30);
      lines(c,'M12 -22V-53 M4 -45L12 -53 20 -45',cyan,3);
      otter(c,12+clamp((t-.62)*5)*47,16-55*clamp(t*4)+15*clamp((t-.62)*5));
      u.text(known?'侧闪':'冲锋',-141,-46,22,foam,navy,2)
    }
    c.restore()
  }
  // Leave the question open until this voyage has a source for the answer.
  const questions={
    1:['雾这么厚，岸上的人根本瞧不见将军。','可每回锚落水之前，连桩上的海鸟都知道要飞走。'],
    2:['那条小银鱼刚才还在浪头底下。','明明没见它跳出水面，它是怎么游到这边来的？'],
    4:['沙滩上的钳印拖出去老远，尽头却是个深坑。','将军冲得那么快，靠什么停下来呢？']
  };
  const signs={1:'这回的锚在半空停了停。',2:'回浪竟是从侧面来的。',4:'沙地上有折回来的钳印。'};
  function aSignal(a,g){
    if(g.trial)return '等潮水退了，再来找线索吧。';
    if(g.summonBlock)return g.summonBlock;
    return a.touch?'想见将军，就点「提前迎战」再确认。':'想见将军，连按两次 B 迎战。'
  }
  function page(u,g,b){
    const s=g.intel,{rows,icon,stories}=BayIntel,r=rows[b.planIndex||0],src=s.sources[r.bit],known=!!src;
    const tide=g.tides&&BayTides.forecast(g);
    u.text('锚钳将军'+(tide?'  ·  '+tide.name:''),280,282,29,sea,ink,0,290,'left');
    rows.forEach((o,i)=>{
      const y=357+i*91,sel=o===r,active=!!(s.mask&o.bit);
      const hover=u.zone('intel-row-'+i,243,y-39,336,79);
      if(sel||hover)u.strokeWash(416,y,336,76,sel?'#124954':'#955133');
      icon(u.c,o.bit,295,y,24,active);
      u.text(o.name+(tide?.bit===o.bit?' · 今潮':''),340,y-11,26,sel||hover?paper:ink,ink,0,138,'left');
      u.text(active?s.sources[o.bit].name:'寻找线索',340,y+16,18,sel||hover?gold:rust,ink,0,210,'left');
      if(active)star(u.c,537,y,8,sel?gold:rust)
    });
    u.text(tide?signs[tide.bit]:'下次涨潮，海面又会变个样。',416,629,20,sea);
    u.text(aSignal(u.app,g),416,664,20,sea);
    const text=(s,y,size,color=ink)=>u.text(s,977,y,size,color,ink,0,698);
    text(r.name+'   ·   '+r.target,277,30,sea);
    diagram(u,r.bit,385,known);
    const body=known?stories[src.key]:questions[r.bit];
    body.forEach((l,i)=>text(l,507+36*i,23,i?ink:rust));
    u.line(660,575,630);
    text(known?r.action:'我在海图上做了记号，路过时去瞧一眼吧。',609,23,sea);
    text(known?r.lesson:r.field[g.stage-1],655,22);
  }
  function trace(u,bit){
    const r=BayIntel.row(BayIntel.bit({trace:true,bit})),{ink,sea,rust}=BayStyle;
    if(!r)return;
    const story=BayIntel.stories[bit];
    u.line(645,528,669);
    u.text(story[0]+story[1],971,562,21,rust,ink,0,684);
    BayIntel.icon(u.c,r.bit,675,615,23,true);
    u.text(r.name+'   ·   '+r.action,716,615,25,sea,ink,0,590,'left');
    u.text((u.app.touch?'手记':'Q 手记')+'  ·  我把刚才看见的画在「决战情报」里了。',990,665,19,ink,ink,0,605)
  }
  function hud(u,g){
    const a=u.app,s=g.intel,b=s.last,age=b?g.time-b.at:Infinity;
    // A single touch target, below the journal. Never block combat controls.
    if(g.trial||g.boss||g.streak>0&&g.chain>=4)return;
    const x=1366,y=151,hover=u.zone('intel-quick',x-74,y-24,148,50);
    if(hover)u.strokeWash(x,y,154,45,'#0d3a48');
    BayIntel.rows.forEach((r,i)=>{
      const pulse=!a.lowMotion&&age<1.2&&r.bit===b.bit?sin(age*PI/1.2)*4:0;
      BayIntel.icon(u.c,r.bit,x+45*(i-1),y,19+pulse,!!(s.mask&r.bit))
    });
    if(b&&!b.trace&&age<3.7&&!g.front?.tell&&!g.explore?.active){
      const r=BayIntel.row(b.bit);
      u.c.save();u.c.globalAlpha=clamp((3.7-age)*3);
      u.strokeWash(1351,212,384,66,'#0c3444ee');
      u.text('记下了「'+r.name+'」',1351,198,20,brass,ink,1,338);
      u.text(r.action,1351,225,20,foam,ink,1,350);u.c.restore()
    }
  }
  function entry(u,g){
    const s=g.intel;
    if(!s.mask)return;
    const a=s.order,n=a.length,w=146*n;
    u.strokeWash(800,244,w+70,52,'#0c303fed');
    a.forEach((b,i)=>{
      const x=800+(i-(n-1)*.5)*146;
      BayIntel.icon(u.c,b,x-36,244,18,true);
      u.text(BayIntel.row(b).name,x+21,244,22,foam,ink,1,92)
    })
  }
  // The ending still contains the old journal clue. Add a line for what the
  // player actually noticed, with no requirement to find the other two.
  function report(u,g,win){
    const s=g.intel;
    const lines=['雾里传来桨声。海图的尽头，真的还有人家吗？',
      '「听见了？」将军指着海底。「那边也拴着一只锚。」',
      '将军俯身望着水面。「那边的灯，今晚又多了一扇窗。」',
      '岸上只响了一声，水里却有两道浪。将军把锚往回收了一尺。',
      '我把钳印画给将军看。「小画师，这一道是从里面抓的。」',
      '「你也听到了？」他把钳子贴在石上。石头里传来三声轻响。',
      '将军捞起一片红甲。水里的那片，却还留在原处。',
      '将军在我的图上添了一个小小的门把手。「听见敲门，别答应。」'];
    const summary=s.order.map(b=>BayIntel.row(b).name+' × '+s.counts[b]).join('     ');
    const tide=g.tides,boat=tide?({rest:'补给',bank:'收网',deep:'深捞',left:'松缆',miss:'失手'})[tide.result]:'';
    const log=tide?BayTides.forecast(g).name+'  ·  '+(boat?boat+(tide.paid?' +'+tide.paid+' 贝壳':'')+'  ·  ':''):'';
    u.text(log+(summary?(tide?'':'情报生效    ')+summary:'这回没找到将军的线索'),1027,482,19,sea,ink,0,570);
    if(win)u.text(lines[s.mask],1027,619,20,rust,ink,0,620);
    else if(g.trial){
      const attack=g.lastHit?.attack||'',b=/断潮|回浪/.test(attack)?2:/冲锋/.test(attack)?4:1,r=BayIntel.row(b);
      u.text(s.mask&b?r.lesson:'回头翻翻手记里「'+r.name+'」那一页吧。也许岸上的痕迹能解释刚才那一招。',800,639,21,rust,ink,0,905)
    }
  }
  globalThis.BayIntelFX=Object.freeze({page,trace,hud,entry,report})
})();
