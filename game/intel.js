// The otter's reading of this tide. Nothing here is carried as a permanent
// stat, and opening the map or notebook never mutates the battle record.
(() => {
  'use strict';
  const early=.13;
  const rows=Object.freeze([
    {bit:1,name:'听锚',rumor:'海上没起风，锚链怎么先响了？',hint:'岸边刻痕或邮标',action:'听得出锚链的动静，金光也亮得早了',
      target:'落锚',lesson:'锚落下前，红圈里会闪过一道金光。要是那时迎上去呢？',
      field:['旧缆桩或回音邮标','量潮尺或暗灯邮标']},
    {bit:2,name:'镜潮',rumor:'满眼都是白沫，鱼群从哪儿游过去的？',hint:'岸边遗物或月贝庭',action:'浪里还藏着一条水道',
      target:'断潮',lesson:'小鱼总往浪花最少的地方钻。回浪一来，它们又去了哪儿？',
      field:['油纸伞或月贝庭','青瓷罐或月贝庭']},
    {bit:4,name:'钳痕',rumor:'沙滩上那对钳印，怎么一深一浅？',hint:'青雷砂或任一巢穴',action:'钳子陷进沙里时，正好能还手',
      target:'巨钳冲锋',lesson:'将军扑空时，拔出钳子可费劲了。就是不知道他会不会折回来。',
      field:['青雷砂或巢穴深处','青雷砂或巢穴深处']}
  ].map(Object.freeze));
  const row=b=>rows.find(r=>r.bit===b);
  function bit(o){
    if(!o)return 0;
    if(o.boat)return o.lesson||0;
    if(o.trace||o.kind==='trace')return [1,4].includes(o.bit)?1:[2,8].includes(o.bit)?2:0;
    return o.kind==='letter'?1:o.kind==='garden'?2:o.kind==='nest'||o.type==='sand'?4:0
  }
  // Journal entries take their voice from the object actually investigated.
  const stories=Object.freeze({
    1:['我把耳朵贴在缆桩上。','木头里先响了一下，锚链才猛地绷紧。'],
    4:['尺子在我手里轻轻一颤。','我刚抬起头，海口就传来一声铁响。'],
    2:['隔着油纸看，浪里有两条路。','可我一收伞，就只能看见一条。'],
    8:['罐里的浪纹断了两处。','我顺着缺口一指，正好有鱼从浪里游出来。'],
    letter:['假灯灭了。我没再敲钟，水底却答了一声。','下一刻，横在海口的锚链猛地一跳。'],
    garden:['最后一块贝石亮起，浪从我脚下分开。','水面底下，还藏着一条窄些的路。'],
    sand:['退潮的沙地上，有两道钳印。','一道拖得老长，另一道陷得太深，连底都看不见。'],
    nest:['巢主退走了。岩壁上留着一道旧伤，比它的钳还大。','那位守着海口的将军，也有拔不出钳子的时候。'],
    net1:['船头空空的，缆绳却绷了起来。','我才摸到绳子在抖，远处的铁锚就落了水。'],
    net2:['浪在船舷拐了个弯。我跟着那条小银鱼游，','刚从左边钻出来，下一道缝就在脚底下了。'],
    net4:['两道红印在船底交叉。一道向前，一道折返。','第二道的尽头，夹着半截折断的钳尖。'],
    deep:['巢底卡着一片红甲，跟幽潮母的颜色全不相干。','我撬得爪子发酸，才想起将军钳子上也缺了这么一块。']
  });
  const init=()=>({mask:0,used:0,counts:{1:0,2:0,4:0},sources:{},order:[],last:null});
  const source=o=>o.boat?'net'+o.lesson:o.trace?o.bit:o.type==='sand'?'sand':o.kind==='nest'&&o.variant?'deep':o.kind;
  function learn(g,o){
    const s=g.intel,b=bit(o);
    if(!s||!b||g.trial||!o.done||s.mask&b)return false;
    s.mask|=b;s.order.push(b);
    s.sources[b]={name:o.name,key:source(o)};
    s.last={bit:b,at:g.time,trace:!!o.trace};
    g.emit('intel',o,{bit:b});return true
  }
  function use(g,b){
    const s=g.intel;
    if(!g.trial||!s||!(s.mask&b)||!row(b))return;
    s.used|=b;s.counts[b]++
  }
  // A voluntary challenge uses the existing two-edge signal and the same
  // committed transition as the timer. A modal, battle or timeout disarms it.
  function block(g){
    if(g.tides?.active)return '等这阵潮水退去再迎战';
    if(g.trial||g.time>=g.bossAt-10)return '风暴已至';
    if(g.time+1e-8<BayBalance.pace.signalAt)return '雾还没散，再等等';
    if(g.explore.active||g.regions.trial||g.hunt.active||g.player.charging||
      g.captains.active||g.front.tell||g.letter.order||g.enemies.some(e=>e.hp>0&&e.aggro))return '等周围平静了再迎战';
    return ''
  }
  const metrics=g=>({mask:g.intel.mask,used:g.intel.used,counts:{...g.intel.counts},
    via:g.intel.order.map(b=>[b,g.intel.sources[b].key])});
  // Small engraved signs shared by map, field notebook and duel.
  function icon(c,b,x,y,r,lit=true){
    const edge=lit?'#0f343a':'#57483f',line=lit?(b===1?'#ffe099':b===2?'#8ef9e1':'#ffb18a'):'#c7b697';
    c.save();c.translate(x,y);c.scale(r/22,r/22);
    c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.arc(0,0,21,0,Math.PI*2);c.fillStyle=edge;c.fill();
    c.strokeStyle=line;c.lineWidth=1.6;c.stroke();
    const paths=b===1?['M-4 -11 A4 4 0 1 0 4 -11 A4 4 0 1 0 -4 -11','M0 -7 V13 M-6 -3 H6 M-13 1 Q-13 10 0 13 Q13 10 13 1 M-13 1 L-8 4 M13 1 L8 4']:
      b===2?['M-14 -5 Q-9 -12 0 -6 T14 -6 M-14 5 Q-8 -1 0 5 T14 5 M-9 11 Q-5 8 1 11']:
      ['M-3 13 Q-18 -2 -5 -13 L-4 -3 L7 -12 Q14 0 2 6 L4 12 Z','M-6 3 L-1 1'];
    c.lineWidth=2.7;
    for(const p of paths)c.stroke(new Path2D(p));
    c.restore()
  }
  globalThis.BayIntel=Object.freeze({early,rows,row,bit,init,learn,use,metrics,stories,icon,block});
})();
