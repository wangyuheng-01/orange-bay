// Both sides of the old chart agree on the same bearing. Locations live
// for one voyage only, while the story can be reread in future notebooks.
(() => {
  'use strict';
  const {sin,cos,PI,hypot,round}=Math;
  const distance=(p,q)=>hypot(p.x-q.x,p.y-q.y);
  const records=Object.freeze([
    {bit:1,stage:1,name:'旧缆桩',title:'缆桩上的刻痕',
      lines:['缆桩上刻了十二道深痕，缝里嵌满了藤壶。','水下还藏着一道。木茬扎进指头，疼得我直甩手。','桩头刻着把小伞，伞尖朝东。谁刚来过这儿？']},
    {bit:2,stage:1,name:'油纸伞',title:'一把倒撑的伞',
      lines:['沙地上倒撑着一把油纸伞，接了半伞雨水。','我凑过去，水里那盏灯恰好亮在我耳朵边。','我回头找了半天。身后只有一片空荡荡的沙滩。']},
    {bit:4,stage:2,name:'量潮尺',title:'潮尺背面的字',
      lines:['尺上写着「涨潮」的那道水印，居然在底下。','我把尺子掉了个头。这下连字也倒过来了。','背面还写着「往西走，替我看看那只罐子。」']},
    {bit:8,stage:2,name:'青瓷罐',title:'一罐海水',
      lines:['罐子漏了。水珠顺着裂缝，一滴滴砸在脚背上。','我贴着水面，在罐子里头划了道线。','等我收好铅笔，那道线已经淹在水底了。']},
    {bit:16,stage:0,name:'修伞人',title:'岸边的修伞人',
      lines:['苍鹭用膝盖夹住伞骨，腾出翅膀来。','「小画师，铅笔借我用用。昨晚那盏灯，','　我再不画下来，怕是连模样都要忘了。」'],
      questions:[
        ['您在哪儿见的灯？',['「昨晚我坐在这儿缝伞，掉了根针。','　趴下去一找，脚边的水洼里，有盏灯呢。」','他低头瞧了瞧。「可惜，今早就晒干了。」']],
        ['伞里画的是什么？',['他把伞转给我看。伞里有一圈临水的小屋。','「每回见着那盏灯，我就添一扇窗。','　小画师，你眼睛好，替我数数亮了几扇？」']]
      ]},
    {bit:32,stage:0,name:'修伞人',title:'苍鹭收起了伞',
      lines:['「两边的海，你都去过了吧？」','他拿伞尖蘸了点水，在沙地上画了两道潮线。','「这边刚露出滩涂，那边的水就漫到了门槛。」'],
      questions:[
        ['您顺着潮水走过吗？',['「有一年退大潮，我顺着水印走。怪得很，','　明明是往海里去，脚下却一直在上坡。','　等我走累了，抬头一看，到了人家门口。」']],
        ['您去过灯底下？',['「差一点。手都搭在门上了。」','「那您怎么又回来了？」','他捻了捻线头。「屋里有人叫我的小名。」']]
      ]}
  ]);
  const data=bit=>records.find(r=>r.bit===bit);
  const compass=['东','东南','南','西南','西','西北','北','东北'];
  const bearing=(from,to)=>compass[(round(Math.atan2(to.y-from.y,to.x-from.x)*4/PI)+8)%8];
  const otherSite=(g,o)=>g.traces.sites.find(n=>!n.npc&&n!==o);
  function lines(g,bit){
    const r=data(bit);
    if(!r||r.questions||g?.traces&&!g.tides)return r?.lines;
    // The persistent notebook holds a bit mask, not last voyage's coordinates.
    const here=g?.traces?.sites.find(o=>o.bit===bit&&o.done);
    if(!here){
      if(bit===1)return [...r.lines.slice(0,2),'桩头刻了把小伞。每次退潮，伞尖都会转向。'];
      if(bit===4)return [...r.lines.slice(0,2),'尺子背面有一行字。「替我看看那只罐子。」'];
      return r.lines
    }
    const other=otherSite(g,here);
    const dir=bearing(here,other),close=distance(here,other)<2200;
    const where=dir+(close?'边，离这儿很近':'边，得走好远');
    if(bit===1)return [...r.lines.slice(0,2),'桩上刻了把伞。「伞在'+where+'。」'];
    if(bit===4)return [...r.lines.slice(0,2),'「替我瞧瞧那只罐子吧。在'+where+'。」'];
    if(bit===2)return [r.lines[0],'水里明明映着灯，回头看却是空荡荡的沙滩。',
      '伞骨上有行小字。「旧缆桩在'+where+'。」'];
    return [r.lines[0],'罐里的水却越涨越高，淹过了我刚画的线。',
      '罐底刻着一行字。「潮尺在'+where+'。」']
  }
  // The landing is crowded. Sweep rings around a seeded heading instead
  // of accepting the first random point that happens to fit. The other
  // object can lie along that bay, across the landing, or on the open rim.
  function layOut(g,pages,bits,roll,free,add,reserved){
    const p=g.player,tau=2*PI;
    for(const o of g.explore.sites){
      reserved.push(...(o.stones||[]),...(o.rocks||[]));
      if(o.left)reserved.push(o.left,o.right)
    }
    function clear(x,y){
      const q={x:round(p.x+x),y:round(p.y+y)};
      return free(q)?q:null
    }
    function shore(a){
      // In the opening view, but outside automatic discovery. Prefer
      // bearings where the reticle does not hide behind the HUD.
      let best,score=Infinity;
      for(let i=0;i<32;i++)for(let d=468;d<=950;d+=60){
        const t=a+tau*i/32,x=d*cos(t),y=d*sin(t);
        const s=d+240*(1-cos(t-a))+1.2*Math.max(0,Math.abs(y)-412);
        if(s>=score)continue;
        const q=clear(x,y);
        if(q){score=s;best=q}
      }
      if(best)return best;
      // Leave a deterministic escape hatch if the landing gets denser.
      for(let d=965;d<=1300;d+=48)for(let i=0;i<64;i++){
        const t=a+tau*i/64,q=clear(d*cos(t),d*sin(t));
        if(q)return q
      }
      throw Error('No clearance for shore trace')
    }
    const angle=roll()*tau,reverse=roll()<.5,plan=roll();
    const first=shore(angle);
    const aim=Math.atan2(first.y-p.y,first.x-p.x);
    const towards=plan<.33?aim:plan<.66?aim+PI:roll()*tau;
    const reach=plan<.33?1640+roll()*810:plan<.66?1480+roll()*1040:2630+roll()*2130;
    let second;
    // A full turn covers the navigable shore even when a northward
    // bearing would run off the map. Try a shorter ring as a last resort.
    search:for(const d of [reach,1990,2650])for(let i=0;i<64;i++){
      const t=towards+(i%2?1:-1)*Math.ceil(i/2)*tau/64;
      const q=clear(d*cos(t),d*sin(t));
      if(q&&distance(first,q)>930){second=q;break search}
    }
    if(!second)throw Error('No clearance for distant trace');
    add(reverse?second:first,bits[0]);
    add(reverse?first:second,bits[1]);
    if(pages)add(shore(aim+PI),pages===3?32:16)
  }
  function setup(g,pages){
    const bits=g.stage===1?[1,2]:[4,8],p=g.player,sites=[];
    pages=Number.isInteger(pages)&&pages>=0&&pages<=3?pages:0;
    const rng=BayRandom.stream('event',(g.seed^Math.imul(0x95b367,g.stage)^0xa82e9784)>>>0);
    const reserved=[...g.props,...g.camps,...g.shrines,...g.regions.nodes,...g.explore.sites,
      ...g.explore.sites.filter(o=>o.target).map(o=>o.target),g.letter,...g.letter.lamps];
    const reach=134;
    const free=q=>q.x>=205&&q.x<=g.width-205&&q.y>=215&&q.y<=g.height-205&&
      distance(q,p)>255&&reserved.every(r=>distance(q,r)>=Math.max(265,(r.r||0)+(g.tides?reach:0)));
    const add=(q,bit)=>{
      const npc=bit>=16;
      const o={...q,id:608+sites.length,kind:'trace',trace:true,bit,npc,name:data(bit).name,
        desc:npc?'和苍鹭聊聊':'查看痕迹',r:reach,seen:false,done:false};
      sites.push(o);reserved.push(o)
    };
    g.traces={sites,mask:0,pages};
    if(g.tides)return layOut(g,pages,bits,rng,free,add,reserved);
    function near(direction){
      const first=rng()*2*PI;
      let best,bestScore=Infinity;
      for(let d=380;d<=940;d+=65)for(let k=0;k<32;k++){
        const a=first+k*PI/16;
        const q={x:p.x+round(d*cos(a)),y:p.y+round(d*sin(a))};
        if(!free(q))continue;
        // Prefer opposite edges of the opening view, clear of the central path.
        const score=Math.abs(q.x-p.x-direction*476)+Math.abs(Math.abs(q.y-p.y)-145);
        if(score<bestScore){best=q;bestScore=score}
      }
      return best
    }
    const bearing=g.stage===1?1:-1;
    const start=near(bearing);
    add(start,bits[0]);
    let far;
    const offset=Math.floor(7*rng());
    for(let i=0;i<23;i++){
      const q={x:start.x+bearing*(1530+((offset+i)%23)*102),y:start.y};
      if(distance(q,p)>1260&&free(q)){far=q;break}
    }
    if(!far){
      // Smaller legacy arenas may only have space along a slightly oblique heading.
      search:for(let d=1380;d<g.width;d+=120)for(const h of [-120,120,240,-240]){
        const q={x:start.x+d*bearing,y:start.y+h};if(free(q)){far=q;break search}
      }
    }
    if(far)add(far,bits[1]);
    if(pages){
      const bird=near(-bearing);
      if(bird)add(bird,pages===3?32:16)
    }
  }
  function step(g){
    for(const o of g.traces.sites)if(!o.seen&&distance(o,g.player)<=410)o.seen=true
  }
  function nearby(g){
    if(g.state!=='play'||g.trial||g.time>=g.bossAt||g.explore.active||g.hunt?.active||g.regions?.trial)return null;
    return g.traces.sites.find(o=>distance(o,g.player)<=o.r)||null
  }
  function interact(g,o){
    if(nearby(g)!==o)return false;
    o.seen=o.done=true;g.traces.mask|=o.bit;
    if(g.intel)BayIntel.learn(g,o);
    g.emit('trace',o,{bit:o.bit});
    return true
  }
  // Cut ink shapes use a common set of pigments at field and reading scale.
  const edge='#26303a',blue='#2a6670',chalk='#fff1c9',dye='#c74e31',peach='#ffa04c',gold='#f6be65';
  function umbrella(c,x,y,open,t){
    const {path:P,ellipse:E,poly}=BayDraw;
    c.save();c.translate(x,y);
    if(!open){
      P(c,'M0 0L2 -86Q3 -97 -6 -95Q-14 -93 -12 -86',null,edge,7);
      P(c,'M0 -1L2 -86Q3 -97 -6 -95Q-14 -93 -12 -86',null,gold,3);
      P(c,'M0 -5L-13 -74L-6 -68L-2 -76L4 -71L10 -76L14 -69Z',chalk,edge,2.2);
      P(c,'M0 -5L-13 -74L-6 -68ZM0 -5L4 -71L10 -76Z',dye);
      P(c,'M-5 -27L8 -28',null,edge,5);P(c,'M-6 -28L8 -29',null,gold,2)
    }else{
      P(c,'M0 0L-63 -47Q0 -81 62 -47Z','#f9e5b0',edge,3);
      E(c,0,-46,63,17,edge);E(c,0,-46,60,14,chalk);
      // Water in the open canopy carries a wavering amber reflection.
      E(c,0,-45,52,11,blue);E(c,0,-43,47,7,'#64b8ae');
      for(let i=0;i<4;i++)E(c,-22+sin(i*6+t*2)*4,-49+i*3,3+i,1,'#ffefae');
      BayDraw.star(c,-22,-46,4.7+sin(t*3),chalk);
      P(c,'M-52 -45Q-43 -48 -33 -47M-42 -43Q-34 -41 -28 -43M10 -42Q31 -39 42 -46M15 -49Q28 -50 34 -48',null,'#bce4cb',1);
      P(c,'M1 -44L1 -91C2 -107 22 -106 18 -92',null,edge,7);
      P(c,'M1 -44L1 -91C2 -107 22 -106 18 -92',null,gold,3);
      const rim=[-63,-46,-47,-38,-21,-33,0,-36,20,-32,45,-39,63,-46];
      poly(c,[0,3,...rim],chalk,edge,3);
      for(let j=0;j<11;j+=2){
        poly(c,[0,0,...rim.slice(j,j+4)],j%4?'#fff5d0':dye,'#9c4a28',1)
      }
      P(c,'M-54 -38Q-17 -14 47 -32',null,gold,2);
      for(let j=0;j<6;j++){
        const x=-45+18*j,y=-27-6*(x/50)**2;
        P(c,'M'+x+' '+y+'l3 3l4 -4l2 4',null,'#ffe8a4',.85)
      }
      P(c,'M-2 -4L2 -4L1 8H-1Z',gold,edge,2)
    }
    c.restore()
  }
  function post(c,ruler){
    const {path:P,ellipse:E}=BayDraw;
    c.save();c.rotate(ruler?.1:-.095);
    const x=ruler?17:27,h=ruler?113:82;
    P(c,'M-'+x+' -'+h+' h'+x*2+'v'+h+'q-'+x+' 10 -'+x*2+' 0Z','#8b4d31',edge,3);
    P(c,'M'+(-x+1)+' '+(-h+3)+'l'+(x*1.2)+' 1l-3 '+(h-8)+'l-'+(x*1.1)+' -5Z',ruler?'#ead598':'#d08546');
    E(c,0,-h,x+1,7,edge);E(c,0,-h,x-1,5.3,'#edc276');E(c,0,-h,x*.5,2,'#be6b35');
    for(let j=0;j<25;j++){
      const v=(j*17.17)%(x*2-6)-x+3,y=-h+13+Math.sin(j*11)*(.4*h)+h*.4;
      P(c,'M'+v+' '+y+'q1 3 -.25 8',null,j%2?'#713b277a':'#ffe0a07b',.85)
    }
    if(ruler){
      for(let j=0;j<13;j++){
        const y=-h+12+j*7;
        P(c,'M-15 '+y+'h'+(j%3?10:19),null,j%3?edge:dye,2.6)
      }
      P(c,'M17 -77Q36 -78 29 -67L38 -46L22 -53L15 -72Z',dye,edge,2);
      E(c,9,-76,5,5,edge);E(c,8,-77,3,3,gold)
    }else{
      P(c,'M-25 -79L-6 -84L-1 -78L-20 -77ZM-17 -4L-15 -16L-12 -3Z','#6a3a2f');
      for(let i=0;i<3;i++){
        const y=-70+i*6;
        P(c,'M-27 '+y+'q26 9 54 -2',null,edge,9);
        P(c,'M-27 '+(y-.4)+'q26 9 54 -2',null,gold,5);
        P(c,'M-26 '+(y-.7)+'q21 7 34 3',null,chalk,1.6)
      }
      for(let i=0;i<13;i++){
        const x=-19+(i%6)*6+(i%3>=1?0:1),y=-46+Math.floor(i/6)*13;
        P(c,'M'+x+' '+y+'l-1 7',null,edge,3);
        P(c,'M'+(x+1.4)+' '+y+'l-1 7',null,'#f8dc98',1.25)
      }
      P(c,'M-20 -82Q-4 -89 5 -82L-9 -79Z M-7 -82H19',dye,edge,1.4)
    }
    for(let j=0;j<8;j++){
      const y=-j*2.3,x=cos(j*4)*9+11;
      E(c,x,y,4,4,edge);E(c,x,y-.6,3,3,'#efcb9c');E(c,x,y-1,1.8,1.6,'#995a42')
    }
    c.restore()
  }
  function jar(c,t){
    const {path:P,ellipse:E}=BayDraw;
    P(c,'M-24 -69L-20 -56Q-55 -38 -21 -2Q-1 5 21 -2Q54 -38 19 -58L22 -69Z','#79b7ab',edge,3);
    P(c,'M-17 -52Q-41 -27 -19 -7L-4 -4Q-19 -24 3 -46Z','#d4f0d0');
    P(c,'M8 -52Q30 -25 13 -4Q57 -43 8 -52Z','#417884');
    P(c,'M-28 -45Q-3 -33 26 -44M-31 -40Q0 -27 30 -39M-27 -11Q-3 -3 24 -10',null,'#1c6071',2.3);
    P(c,'M-24 -22Q-17 -35 -11 -24T2 -26T15 -26T26 -29',null,blue,3);
    E(c,0,-66,29,9,edge);E(c,0,-67,27,7,chalk);E(c,0,-67,23,5,blue);
    P(c,'M17 -63L29 -70L28 -55L24 -50L20 -59Z',blue,edge,1);
    P(c,'M-16 -68Q3 -69 12 -67M24 -62L26 -52',null,'#baefdc',2);
    const k=t*1.36%1;
    E(c,27+7*k,-52+56*k*k,2.6,4.7,'#8ce9fb');E(c,26+7*k,-52+56*k*k,1,2,'white')
  }
  function heron(c,t,open){
    const {path:P,ellipse:E}=BayDraw;
    P(c,'M-10 -40L-13 -15L-11 0L-23 0 M8 -48L13 -24L12 -3L-1 -1',null,edge,6);
    P(c,'M-10 -40L-13 -15L-11 0L-23 0 M8 -48L13 -24L12 -3L-1 -1',null,peach,2.6);
    P(c,'M-14 -77Q19 -89 27 -52L51 -27L35 -30L44 -19L19 -27L-1 -24Q-32 -25 -14 -77Z','#7894a4',edge,3);
    P(c,'M-12 -67Q6 -79 17 -60L31 -39L19 -42L27 -30L13 -34L9 -27L-13 -36Z','#324757',edge,2);
    P(c,'M-18 -113C18 -96 -13 -71 -15 -63Q-2 -37 6 -32L-3 -34L-5 -25L-14 -31L-19 -23Q-35 -33 -29 -64L-18 -87L-31 -94Z','#fff3d9',edge,3);
    P(c,'M2 -68Q10 -65 15 -57L20 -47L12 -51L11 -44L5 -49L4 -40L-4 -48Z','#647c8d');
    P(c,'M11 -61L18 -46M20 -54L31 -38M17 -44L22 -37M19 -38L21 -32',null,'#adbdba',1);
    P(c,'M-15 -92L-8 -92L-23 -59L-28 -46Q-31 -70 -15 -92Z','#bcccd0');
    P(c,'M-26 -72Q3 -62 30 -70L37 -61L53 -50Q31 -57 13 -54L2 -35L-34 -58Z',dye,edge,3);
    P(c,'M-26 -70Q-7 -56 28 -68M-16 -53L0 -43L5 -51',null,gold,2);
    E(c,-10,-57,6,6,edge);E(c,-10,-58,4,4,gold);
    c.save();c.translate(-21,-99+sin(t*2.3)*1.7);c.rotate(.04*sin(t*1.8));
    P(c,'M-18 -3Q-17 -24 5 -21Q17 -19 24 -13L49 -15L28 -7L52 -10L17 4L15 14L4 8Q-22 10 -18 -3Z',chalk,edge,2.8);
    P(c,'M-15 -8Q-5 -15 16 -13L47 -17L22 -7L50 -11Q38 -6 18 -4Q4 2 -15 -8Z','#233949');
    P(c,'M-14 -5L-61 7L-37 8L-11 4Z',peach,edge,2);
    P(c,'M-19 -4L-55 5L-21 1ZM2 4L13 2L15 11Z','#c98748');
    P(c,'M-14 -14Q-4 -24 17 -16M14 -10L33 -12 M11 -8L22 -8',null,'#bfc7bd',1.3);
    P(c,'M-17 -1L-53 6',null,'#ffe199',1.5);
    E(c,-6,-5,6,6,edge);E(c,-6,-5,4,4,gold);E(c,-7,-5,2,2,edge);
    if(t>0&&t%3.4<.14)E(c,-6,-5,5.5,5.5,edge);
    c.restore();
    c.save();c.translate(-56,1);c.rotate(.08*sin(1.3*t));c.scale(.64,.64);umbrella(c,0,0,open,t);c.restore();
    P(c,'M4 -66L-25 -53L-54 -47L-44 -41L-53 -35Q-10 -33 3 -53Z','#426678',edge,2);
    P(c,'M-42 -42L-18 -45M-30 -47L-16 -48 M-30 -40L-8 -43 M-8 -46L-1 -56 M-13 -46L-2 -60',null,'#aec4bb',1.5);
    P(c,'M-3 -61L-8 -48L-4 -49L-3 -46L2 -50L12 -51L6 -57Z','#31515d');
    E(c,-10,-57,6,6,edge);E(c,-10,-58,4.5,4.5,gold);E(c,-11,-59,1.5,1.5,chalk)
  }
  function icon(c,bit,t){
    c.save();c.lineCap=c.lineJoin='round';
    if(bit===1||bit===4)post(c,bit===4);
    else if(bit===2)umbrella(c,0,0,true,t);
    else if(bit===8)jar(c,t);
    else heron(c,t,bit===16);
    c.restore()
  }
  function floor(v,g){
    const {ellipse:E,path:P}=BayDraw;
    const c=v.c,t=v.lowMotion?0:v.t;
    for(const o of g.traces.sites){
      if(!v.visible(o))continue;
      c.save();c.translate(o.x,o.y);
      E(c,3,2,o.npc?92:64,22,'#0c3b425d');
      E(c,-8,1,o.npc?77:50,15,'#12394155');
      for(let j=0;j<8;j++){
        const x=sin(j*7)*65,y=cos(j*7)*16;
        E(c,x,y,3+j,2+j*.5,j%2?'#58635d':'#527766');
        E(c,x-1,y-2,2+j,1+j*.25,j%2?'#c9b08b':'#97b8a1')
      }
      P(c,'M-70 4Q-116 1 -119 -10M43 9Q85 8 99 -2M-43 18Q-20 28 34 21',null,'#d6ffe8bf',3);
      if(g.intel&&!o.npc&&distance(o,g.player)<490){
        const wave=o.bit===2||o.bit===8;
        for(let i=0;i<2;i++){
          const k=(t*.55+i*.5)%1;
          c.save();c.globalAlpha*=v.lowMotion?.5:.85*(1-k);
          E(c,0,4,60+48*k,16+17*k,null,wave?'#b4fff0':'#ffe29a',4-k);c.restore()
        }
      }
      if(distance(o,g.player)<72)c.globalAlpha=.5;
      icon(c,o.bit,t);
      c.restore()
    }
  }
  function top(v,g){
    const c=v.c,t=v.lowMotion?0:v.t;
    const {star,ellipse:E}=BayDraw;
    if(g.explore.active||g.hunt?.active||g.regions?.trial)return;
    for(const o of g.traces.sites){
      const d=distance(o,g.player);
      if(d>685||d<90||o.done)continue;
      c.save();c.translate(o.x,o.y-(o.npc?151:o.bit===8?100:136)+sin(t*3)*3);
      c.globalAlpha=Math.min(1,(685-d)/130);
      star(c,0,0,19,edge);star(c,0,0,15,gold);star(c,0,0,9,chalk);
      star(c,15,-14,4,chalk);
      if(d<390&&d>o.r){
        c.translate(0,-43);
        E(c,0,0,70,19,'#0d2f36cf');
        c.font='bold 22px "KaiTi","Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle=chalk;c.fillText(o.npc?'有人在这儿':o.name,0,0)
      }
      c.restore()
    }
  }
  function vignette(u,bit,x,y,scale=1,drop=false){
    const {ellipse:E,star}=BayDraw;
    const c=u.c,t=u.lowMotion?0:u.app.t,npc=bit>=16;
    c.save();c.translate(x,y);c.scale(.52*scale,.52*scale);
    E(c,0,0,152,154,'#ab6a2f52');
    E(c,0,0,148,150,'#eee0b5');
    c.beginPath();c.arc(0,0,141,0,PI*2);c.clip();
    for(let i=0;i<8;i++)u.strokeWash(0,-127+i*38,317,52,
      i>5?'#417776':i===5?'#77a9a1':i<2?'#3a626b':'#507f85');
    E(c,43,-65,47,47,'#ffe5a1');
    for(let i=0;i<13;i++)star(c,cos(1.12*i)*105,-79+sin(i*7)*40,1+i%3,'#f5edcb');
    for(let j=0;j<46;j++)E(c,cos(j*4.7)*119,50+(j*23)%84,2+j%12,1,'#eddfb08f');
    E(c,0,69,110,16,'#18333cb3');
    c.translate(npc?25:0,68);
    const k=npc?1.47:bit===2?1.83:bit===4?1.62:2.08;
    c.scale(k,k);icon(c,bit,t);
    if(drop){
      const phase=u.lowMotion?.48:(t*.47)%1;
      c.globalAlpha=Math.min(1,phase*6,6-phase*6);
      c.translate(-37+sin(phase*5)*3,-45-36*phase);
      E(c,0,0,5.6,6.6,edge);E(c,0,-.7,4.6,5.4,'#73d9d6');
      star(c,-1,-3,4,chalk)
    }
    c.restore();
  }
  // A brass wind rose at the edge of the sketch. Deliberately show only
  // the same octant the player read, never a pin or exact coordinates.
  function windRose(u,g,bit){
    const here=g.traces.sites.find(o=>o.bit===bit&&o.done);
    if(!here)return;
    const other=otherSite(g,here);
    const dir=compass.indexOf(bearing(here,other))*PI/4;
    const {path:P,ellipse:E,poly}=BayDraw,c=u.c;
    c.save();c.translate(535,538);c.lineJoin='round';
    E(c,2,5,50,50,'#672e1f6b');
    E(c,0,0,49,49,'#ca8f42',edge,3);
    E(c,0,0,46,46,chalk);
    E(c,0,0,42,42,'#194854',edge,1.8);
    E(c,0,0,28,28,null,'#78ab9c',1);
    for(let i=0;i<32;i++){
      c.save();c.rotate(i*PI/16);
      if(i%4===0){
        poly(c,[0,-40,-4,-30,0,-26,4,-30],i===0?peach:chalk);
        poly(c,[0,-40,0,-26,4,-30],i===0?dye:'#bd8743')
      }else P(c,'M0 -39V-35',null,'#ecd693',1.5);
      c.restore()
    }
    c.rotate(dir);
    P(c,'M-27 0L0 -8L33 0L0 8Z',chalk,edge,2);
    P(c,'M-27 0L0 8V0Z','#a1cfc7');
    P(c,'M0 -8L33 0H0Z',peach);
    P(c,'M0 0H33L0 8Z',dye);
    E(c,0,0,6,6,gold,edge,1.6);
    E(c,-1,-1,2,2,chalk);c.restore()
  }
  // Recognition changes the answer only. It does not gate a question, a
  // discovery, or a future voyage. A player can return after finding an item.
  function reply(bit,branch,notes){
    if(branch===1&&bit===16&&(notes&2))return [
      '「就在那把伞里。你也瞧见水里的灯了吧？」',
      '「那把伞是您的？」',
      '「是啊。你走的时候……没把水倒掉吧？」'
    ];
    if(branch===1&&bit===32&&(notes&8))return [
      '「走到过那只漏水的罐子旁。你也去过吧？」',
      '他摊开翅膀。「前天沾上的水珠，瞧见没？',
      '　都快从翅膀尖儿爬到我脖子上啦。」'
    ];
    return null
  }
  function draw(u,trace){
    const {ink,sea,rust}=BayStyle;
    const {bit,branch}=trace,r=data(bit),a=u.app,npc=!!r.questions;
    const answer=npc&&r.questions[branch-1],body=answer?(reply(bit,branch,a.port.data.notes|a.game.traces.mask)||answer[1]):lines(a.game,bit);
    u.backdrop(a.game,'trace');u.parchment(177,159,1246,571);
    u.ribbon(r.title,800,157,584,44);
    vignette(u,bit,421,bit===32?401:427,bit===32?1.66:1.92,bit===32&&branch===1&&!!(a.port.data.notes&8));
    if(a.game.tides&&!npc)windRose(u,a.game,bit);
    if(bit===32)u.button('trace-past',421,595,336,64,(a.touch?'':'3   ')+'问他从前的事',23,'teal');
    const text=(s,y,size,col)=>u.text(s,645,y,size,col,ink,0,702,'left');
    text(answer?answer[0]:npc?'修伞的苍鹭':r.stage===2?'月灯礁湾   ·   岸边记录':'橘子海湾   ·   岸边记录',286,30,rust);
    u.line(645,323,669);
    body.forEach((s,i)=>text(s,377+56*i,28,ink));
    if(npc)for(let j=0;j<2;j++){
      u.button('trace-'+(j+1),806+352*j,595,337,68,(a.touch?'':(j+1)+'  ')+r.questions[j][0],23,branch===j+1?'orange':'teal')
    }
    else if(a.game.intel)BayIntelFX.trace(u,bit);
    else text((a.touch?'':'Q  ')+'可在手记里重读。',595,23,sea);
    u.button('trace-close',800,726,427,70,(a.touch?'':'空格 / E    ')+'合上手记',27,'orange')
  }
  globalThis.BayTraces=Object.freeze({records,setup,step,nearby,interact,floor,top,draw,vignette,bearing,lines});
})();
