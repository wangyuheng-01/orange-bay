// The harbour design system. World coordinates never enter menu drawing.
(() => {
  'use strict';
  const {ellipse,path,poly,star,unit,out,canvas}=BayDraw;
  const {sin,cos,PI,max,min}=Math, TAU=PI*2;
  const ink='#362015',paper='#fff4cf',sea='#104657',gold='#ffda7c',rust='#aa4a25';
  const iconIds=['power','speed','range','crit','magnet','heart','dash','orange','shell'];
  const digits=n=>String(Math.floor(n)).padStart(2,'0');
  const seconds=value=>Math.round(value*10)/10+' 秒';
  const clock=t=>digits(t/60)+':'+digits(t%60);
  const isInside=(p,b)=>p&&p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h;
  const stageNames=['橘子海湾','月灯礁湾'];
  const labels={dash:'破浪冲刺',haste:'疾风步',blink:'闪烁',tiger:'虎魂',guard:'荆棘护盾',charge:'蓄力冰震',orange:'橘子爆发',frost:'极寒霜环',meteor:'陨星雨',heal:'海风治疗阵'};
  const talents=[...Object.keys(labels),'popcorn','echo'];
  const roman=['','I','II','III','IV','V'];
  const tips={
    dash:'朝移动的方向冲出去。穿过敌群的那一瞬，利爪也够不着你。',
    haste:'借一阵顺风跑得飞快。风停之前，你想追上谁，还是甩开谁？',
    blink:'眼前一晃，人已经到了前头。消失的那一刻，攻击会落空。',
    tiger:'猛虎在身后现形。每一击都更重了，脚步也跟着沉了下来。',
    guard:'荆棘替你挨打，也会把一部分力道还给身边的敌人。',
    charge:'按住蓄力，松开就能震裂地面。蓄得越久，寒气越重，波及得越远。',
    orange:'一口橘子下肚，伤口就好了些。溅出的橘汁还会炸伤身边的敌人。',
    frost:'刺骨的寒气会冻伤身边的敌人，让它们动弹不得。大家伙挣脱得快。',
    meteor:'陨星接连砸向附近的敌人，挤在一块儿的也会遭殃。',
    heal:'脚下绽开一圈暖光。光还亮着的时候，留在里面就能慢慢疗伤。'
  };
  const combos=['横扫、挑飞，第三锤跃起震地','直刺、横切，第三击三路穿刺','单发、双发，第三发强化弹射'];
  const acquired=sim=>Object.entries(sim.ranks).filter(([,rank])=>rank);
  globalThis.BayStyle={ink,paper,sea,gold,rust,iconIds,seconds,clock,isInside,stageNames,labels,talents,roman,tips,combos,acquired};
  function linen(c){
    const cv=canvas(150,130),ctx=cv.getContext('2d');
    // Fixed grain. UI animation never consumes a battle roll.
    let n=41;const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<2600;i++){
      ctx.fillStyle=i%2?'#5d36150d':'#fffeed18';ctx.fillRect(rand()*150,rand()*130,1+rand()*3,1)
    }
    for(let i=0;i<130;i+=5){ctx.fillStyle='#4d260609';ctx.fillRect(0,i,150,1)}
    return c.createPattern(cv,'repeat')
  }
  class BayAtlas {
    constructor(c,a,app){
      this.c=c;this.a=a;this.app=app;this.buttons=[];
      this.back=canvas(1600,900);this.cacheMode='';this.grain=linen(c);
      this.hoverTime=0;this.lastOver=null;this.pulse={};this.lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    gradient(y,h,...colors){
      const g=this.c.createLinearGradient(0,y,0,y+h);
      colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
    }
    text(s,x,y,size,col=paper,stroke=ink,edge=0,maxWidth=1600,align='center'){
      const c=this.c;
      const face=size>=39?'"STXinwei","KaiTi","Microsoft YaHei"':'"Microsoft YaHei","PingFang SC"';
      c.save();c.font=(size<22?600:800)+' '+size+'px '+face+',"Noto Sans CJK SC",sans-serif';
      c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
      if(edge){c.strokeStyle=stroke;c.lineWidth=edge;c.strokeText(s,x,y,maxWidth)}
      c.fillStyle=col;c.fillText(s,x,y,maxWidth);c.restore()
    }
    box(x,y,w,h,r,fill,edge,lw=2){
      const c=this.c;r=max(0,min(r,w*.5,h*.5));c.beginPath();
      if(r>=10&&h>=30&&w>h*1.15){
        const k=min(10,r*.63);
        c.moveTo(x+k,y);c.lineTo(x+w-k,y);c.lineTo(x+w,y+k);c.lineTo(x+w,y+h-k);
        c.lineTo(x+w-k,y+h);c.lineTo(x+k,y+h);c.lineTo(x,y+h-k);c.lineTo(x,y+k);c.closePath()
      }else c.roundRect(x,y,w,h,r);
      if(fill){c.fillStyle=fill;c.fill()}
      if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
    }
    frame(x,y,w,h,r,face,small=false){
      const c=this.c,d=small?4:7;
      this.box(x,y+3,w,h,r,'#422617',ink,3);
      this.box(x,y,w,h,r,this.gradient(y,h,'#fff0a5','#cf8640','#efbc5b'),ink,2.6);
      this.box(x+d,y+d,w-2*d,h-2*d,r-d,face||'#104e56','#4b281a',2);
      if(w>140)this.box(x+d,y+d,w-2*d,h-2*d,r-d,this.grain)
    }
    clipArt(img,src,x,y,w,h,r=0){
      const c=this.c;c.save();this.box(x,y,w,h,r);c.clip();c.drawImage(img,...src,x,y,w,h);c.restore()
    }
    zone(id,x,y,w,h){
      const b={id,x,y,w,h};this.buttons.push(b);return isInside(this.app.mouse,b)
    }
    hit(p){
      return this.buttons.findLast(b=>isInside(p,b))?.id
    }
    confirm(id){
      const b=this.buttons.find(b=>b.id===id);
      if(b)this.pulse={t:this.app.t,x:b.x+b.w/2,y:b.y+b.h/2,mode:this.app.mode};
    }
    feedback(){
      const c=this.c,a=this.app,id=this.hit(a.mouse);
      if(id!==this.lastOver){
        this.lastOver=id;this.hoverTime=a.t;
        if(id&&id!=='rotate'&&a.mode!=='play'&&a.age>.15)SFX.play('hover',.48)
      }
      const p=this.pulse,f=(a.t-p.t)/.28;
      if(f>=0&&f<1&&p.mode===a.mode&&!this.lowMotion){
        c.save();c.globalAlpha=(1-f)*.86;
        for(let i=0;i<7;i++)star(c,p.x+cos(i*TAU/7)*(16+f*51),p.y+sin(i*TAU/7)*(11+f*35),7*(1-f),gold);
        c.restore()
      }
      // The bow wave reveals the new scene, never blocks an input.
      if(a.previous&&a.previous!==a.mode&&a.age<.24&&!this.lowMotion&&
        ['armory','loadout','studio','win','lose'].includes(a.mode)){
        const front=1050*out(unit(a.age/.24))-96;
        c.save();c.beginPath();c.moveTo(0,940);
        for(let x=0;x<=1620;x+=15)c.lineTo(x,front+sin(x*.028+front*.01)*15+sin(x*.009)*33);
        c.lineTo(1620,940);c.fillStyle='#0c6473';c.fill();c.strokeStyle='#fff7d1';c.lineWidth=12;c.stroke();
        c.strokeStyle='#63c7bb';c.lineWidth=5;c.stroke();c.restore()
      }
      const cursor=id==='rotate'?(a.studio.drag?'grabbing':'grab'):id?'pointer':a.mode==='play'?'crosshair':'default';
      if(c.canvas.style.cursor!==cursor)c.canvas.style.cursor=cursor
    }
    pin(x,y,r=5){
      const c=this.c;ellipse(c,x,y+1,r+1,r+1,'#5b301c');ellipse(c,x,y,r,r,'#dda44a');ellipse(c,x-r*.25,y-r*.35,r*.56,r*.42,'#fff3ad')
    }
    compass(x,y,r,alpha=1){
      const c=this.c;c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(r/50,r/50);
      for(const radius of [32,36]){
        c.beginPath();c.arc(0,0,radius,0,TAU);c.strokeStyle='#83471f';c.lineWidth=1.3;c.stroke()
      }
      for(let i=0;i<8;i++){
        const h=i%2?28:49,w=i%2?5:8;
        poly(c,[0,-h,-w,-w,0,0],i?'#276769':'#c64423',ink,1);
        poly(c,[0,-h,w,-w,0,0],'#ffe598',ink,1);
        c.rotate(PI/4)
      }
      this.pin(0,0,5);c.restore()
    }
    // A cut parchment with two rolled edges, compass watermark and stitching.
    parchment(x,y,w,h,dark=false){
      const c=this.c;
      c.save();c.translate(x,y);
      const edge=[0,14,14,0,w*.19,3,w*.2,10,w*.204,2,w-18,0,w,15,w-3,h*.72,w-10,h*.73,w-3,h*.74,w,h-13,w-13,h,w*.67,h-2,w*.657,h-8,w*.65,h-1,17,h,0,h-14,4,h*.25];
      c.save();c.translate(0,7);poly(c,edge,'#321e10a6',ink,4);c.restore();
      poly(c,edge,dark?this.gradient(0,h,'#145963','#0b3745'):this.gradient(0,h,'#f7d38a','#fff1cc','#ffebba','#f3c480'),ink,4);
      c.fillStyle=this.grain;c.fill();
      this.box(12,12,w-24,h-24,14,null,dark?'#ddad62':'#b77c3d',2);
      this.box(17,17,w-34,h-34,12,null,dark?'#73a998':'#e4b967',1);
      for(const j of [21,w-21])for(const k of [21,h-21])this.pin(j,k,4.4);
      c.restore()
    }
    line(x,y,w,color='#b67e39'){
      const c=this.c;this.box(x,y,w,1.6,0,color);
      for(const u of [x,x+w])poly(c,[u-5,y+1,u,y-3,u+5,y+1,u,y+5],color)
    }
    flag(x,y,w,h,col,lit=false){
      const c=this.c;c.save();c.translate(x,y);
      const k=w*.5,d=h*.5,notch=min(17,h*.24);
      const band=[-k+notch,-d,k-notch,-d,k,0,k-notch,d,-k+notch,d,-k,0];
      c.save();c.translate(0,4);poly(c,band,'#653418',ink,3);c.restore();
      poly(c,band,col,ink,4);c.fillStyle=this.grain;c.fill();
      c.scale((w-9)/w,(h-9)/h);poly(c,band,null,lit?'#fffac9':'#edc166',2);
      for(const l of [-1,1])this.pin(l*(k-notch-3),0,min(4.5,h*.07));
      c.restore()
    }
    // Pigment strokes belong to title surfaces only. Deterministic edges
    // keep text and click positions still even on an animated frame.
    strokeWash(x,y,w,h,color){
      const c=this.c;
      c.save();c.translate(x,y);c.scale(w/400,h/70);
      path(c,'M-207 -20 L-173 -23 L-193 -26 Q-51 -37 156 -30 L190 -26 L169 -23 L204 -21 L190 -10 L199 -10 L189 0 L203 5 L185 18 L198 21 L159 24 L178 27 Q85 33 -127 29 L-200 26 L-176 21 L-210 19 L-191 12 L-198 10 L-186 1 L-204 -2 L-191 -8 Z',color);
      path(c,'M-207 -20 L-173 -23 L-193 -26 Q-51 -37 156 -30 L190 -26 L169 -23 L204 -21 L190 -10 L199 -10 L189 0 L203 5 L185 18 L198 21 L159 24 L178 27 Q85 33 -127 29 L-200 26 L-176 21 L-210 19 L-191 12 L-198 10 L-186 1 L-204 -2 L-191 -8 Z',this.grain);
      c.globalAlpha*=.84;
      path(c,'M-214 22 Q-135 31 -26 31 M-175 33 L-115 33 M20 -32 Q114 -36 191 -29 M136 31 L201 26 M184 -25 L221 -21 M-212 -29 L-145 -31 M-223 -15 L-156 -23',null,color,2.4);
      c.restore()
    }
    ribbon(s,x,y,w,size=48){
      const c=this.c,h=size+38;
      c.save();c.translate(x,y);
      this.strokeWash(0,2,w+76,h,'#133640');
      for(const d of [-1,1]){
        c.save();c.scale(d,1);c.translate(w*.5-41,0);
        path(c,'M -1 4 Q 14 6 16 -3 C 17 -12 7 -12 9 -3 M 8 8 Q 23 -12 35 1 Q 53 16 76 -10 Q 58 16 35 7',null,'#ebc389',2.2);
        star(c,31,-6,5,gold);c.restore()
      }
      this.text(s,0,1,size,paper,'#16262d',2.3,w-85);
      c.restore()
    }
    button(id,x,y,w,h,label,size=32,kind='teal'){
      const c=this.c,hover=id&&this.zone(id,x-w/2,y-h/2,w,h);
      const hot=kind==='orange',off=kind==='muted',t=this.app.t;
      const col=off?'#425058':hot?(hover?'#ce5b1f':'#a34021'):(hover?'#116e68':'#113e49');
      c.save();c.translate(x,y-(hover&&!this.lowMotion?2:0));
      const l=w*.5,b=h*.5;
      const tab=[-l+10,-b,-l+19,-b+2,l-17,-b,l-11,-b+2,l-10,-b+9,l,0,l-10,b-10,l-11,b,l-21,b-1,-l+12,b,-l+10,b-9,-l,0,-l+10,-b+9];
      c.save();c.translate(0,3);poly(c,tab,'#4b2c1f','#281e17',3);c.restore();
      poly(c,tab,col,'#342316',4);c.fillStyle=this.grain;c.fill();
      c.save();c.scale(1-10/w,1-10/h);
      poly(c,tab,null,hover?'#fff7c9':off?'#939790':'#eab573',1.7);
      c.restore();
      for(const d of [-1,1]){
        c.save();c.scale(d,1);c.translate(l-19,0);
        poly(c,[-5,0,0,-7,5,0,0,7],off?'#b6b7af':gold);c.restore()
      }
      let offset=0;
      if(id==='reroll'){
        c.save();c.translate(-w*.28,1);c.scale(.72,.72);
        path(c,'M 15 -9 A 18 18 0 1 0 17 5',null,gold,5.5);poly(c,[18,-19,18,-4,4,-6],gold);c.restore();offset=23
      }
      this.text(label,offset,0,size,hover?'#fffac0':paper,ink,1.5,w*.76);
      if(hover&&!this.lowMotion)star(c,w*.39,-h*.44,6+sin(t*6)*2);
      c.restore();return hover
    }
    circleButton(id,x,y){
      const c=this.c;
      const over=this.zone(id,x-35,y-35,70,70);
      c.save();c.translate(x,y);if(over)c.scale(1.075,1.075);
      ellipse(c,0,2,30,30,'#1a242c');ellipse(c,0,0,29,29,over?'#fff7b5':'#d3a468');
      ellipse(c,0,0,27,27,over?'#166760':'#103541');
      if(id==='sound'){
        path(c,'M -16 -5 H -10 L -2 -13 H 0 V 13 H -2 L -10 5 H -16 Z',paper);
        path(c,this.app.muted?'M 6 -6 L 16 6 M 16 -6 L 6 6':'M 6 -6 Q 12 0 6 6 M 12 -11 Q 22 0 12 11',null,paper,3.2);
      }else if(id==='full'){
        for(let i=0;i<4;i++){path(c,'M -13 -4 V -12 H -5',null,paper,3.7);c.rotate(PI/2)}
      }else if(id==='pause'){
        this.box(-11,-13,8,26,3,paper);this.box(3,-13,8,26,3,paper)
      }else this.text('?',0,1,35);
      c.restore()
    }
    talent(id,x,y,size,r=size*.2){
      const n=talents.indexOf(id);
      this.clipArt(this.a.talents,[2+n%4*362,2+Math.floor(n/4)*362,358,358],x,y,size,size,r);
    }
    check(x,y){
      const c=this.c;
      ellipse(c,x+1,y+2,18,18,ink);ellipse(c,x,y,17,17,'#ffdf65');ellipse(c,x,y,14,14,'#008478');
      c.save();c.translate(x,y);path(c,'M -7 0 L -2 6 L 8 -6',null,'#fffbcc',4);c.restore()
    }
    rays(x,y,r,colors){
      const c=this.c;
      const g=c.createRadialGradient(x,y,5,x,y,r);
      g.addColorStop(0,'#fffac5');g.addColorStop(.64,colors[0]);g.addColorStop(1,colors[1]);
      c.fillStyle=g;c.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);
      c.save();c.translate(x,y);
      for(let j=0;j<26;j++){
        c.rotate(PI/13);
        poly(c,[0,0,r*1.35,-r*.07,r*1.35,r*.065],j%2?'#fffcdc31':'#fffaff21')
      }
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        star(c,cos(a)*144,sin(a)*96,5+sin(this.app.t*3+j)*2,'#ffffdf')
      }
      c.restore()
    }
    backdrop(sim,mode) {
      const c=this.c;
      if(this.cacheMode!==mode){
        const b=this.back.getContext('2d');
        if(sim)this.app.paint.scene(sim);
        b.save();b.filter='blur(3px)';
        b.drawImage(sim?c.canvas:this.a.wharf121,-6,-4,1612,908);b.restore();
        b.fillStyle=mode==='level'?'#062c38a8':'#05232baf';b.fillRect(0,0,1600,900);
        this.cacheMode=mode;
      }
      c.drawImage(this.back,0,0)
    }
  }
  globalThis.BayAtlas=BayAtlas;
})();