// Route telegraphs belong below the actor layer. Enemy warnings and their edges
// remain on top. Only paint-time data lives here; timers come from BayStyles.
(() => {
  'use strict';
  const {PI,sin,cos,min,max,hypot,atan2}=Math, tau=2*PI;
  const cfg=BayBalance.styles,sky='#86ffef',yellow='#ffe284',ice='#f7fffe',violet='#e0c5ff';
  const colors={tide:'#067c85',sail:'#1662a2',storm:'#623ca1',ward:'#aa5523'};
  function arc(c,x,y,r,start,end,col,w){
    c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function crest(c,id,x,y,size,lit=true){
    const {poly,ellipse,star}=BayDraw;
    c.save();c.translate(x,y);c.scale(size/50,size/50);c.lineJoin='round';c.lineCap='round';
    ellipse(c,0,0,25,25,'#492916');
    ellipse(c,0,-1,23,23,lit?'#ffd883':'#ad9165');
    ellipse(c,0,-1,20,20,lit?colors[id]:'#355260');
    const light=lit?ice:'#a9c4ba';
    if(id==='tide'){
      arc(c,0,-1,12,-.19,PI*1.35,light,4);
      arc(c,-1,-2,7,PI,PI*2.8,sky,4);
      star(c,10,-10,6,yellow)
    }else if(id==='sail'){
      poly(c,[-12,5,-2,-15,-2,4],sky);poly(c,[1,-15,12,3,1,3],light);
      poly(c,[-15,8,14,6,7,12,-9,12],yellow)
    }else if(id==='storm'){
      poly(c,[0,-16,11,-16,3,-4,12,-4,-7,16,-3,2,-12,2],yellow,ice,1.3);
      star(c,-10,-10,4,light)
    }else{
      poly(c,[-13,-9,0,-14,13,-9,10,5,0,14,-10,5],yellow,ice,2);
      poly(c,[0,-11,10,-7,7,4,0,10],'#ef8f28')
    }
    c.restore()
  }
  function line(c,from,to,tint,span,live){
    const len=hypot(to.x-from.x,to.y-from.y);
    if(len<15)return;
    c.save();c.translate(from.x,from.y);c.rotate(atan2(to.y-from.y,to.x-from.x));
    c.fillStyle=live?'#37eef046':'#174b583d';
    c.fillRect(0,-span,len,2*span);
    for(let k of [-1,1]){
      c.beginPath();c.moveTo(0,k*span);c.lineTo(len,k*span);
      c.strokeStyle='#005376b8';c.lineWidth=4;c.stroke();
      c.strokeStyle=tint;c.lineWidth=2;c.stroke();
    }
    for(let d=27;d<len-16;d+=48){
      BayDraw.poly(c,[d-9,-7,d+9,0,d-9,7,d-3,0],tint)
    }
    c.restore()
  }
  function floor(v,sim){
    const c=v.c,p=sim.player,s=sim.style,t=sim.time,a=s.anchor;
    c.save();c.lineCap='round';c.lineJoin='round';
    if(v.hazard)c.globalAlpha=.65;
    for(const l of s.trails){
      c.save();c.globalAlpha*=min(1,(l.until-t)*3);
      line(c,{x:l.fromX,y:l.fromY},l,sky,cfg.sail.halfWidth,true);c.restore()
    }
    if(sim.ranks.hammer&&sim.ranks.magnet&&p.specialCd){
      const o=sim.objects.find(o=>o.type==='hammer'&&o.launch&&!o.launch.spent);
      if(o){
        const at=o.launch,ok=hypot(at.x-p.x,at.y-p.y)>=BayBalance.synergy.catchDistance;
        line(c,at,p,ok?sky:yellow,ok?13:5,ok);
        crest(c,'sail',at.x,at.y,35,ok)
      }
    }
    if(a){
      const k=1-min(1,(a.until-t)/cfg.tide.hold),r=cfg.tide.footing;
      BayDraw.ellipse(c,a.x,a.y,r,r,'#04879248','#065062',7);
      arc(c,a.x,a.y,r,-PI/2,-PI/2+tau*k,sky,5);
      for(let i=0;i<6;i++){
        const b=i*PI/3+t*3;
        arc(c,a.x,a.y,r+12,b,b+.33,'#fffac0',3)
      }
    }
    for(const [i,m] of s.marks.entries()){
      c.save();c.translate(m.x,m.y);c.globalAlpha*=min(1,(m.until-t)*2);
      const r=46+i*10;
      BayDraw.ellipse(c,0,0,r,r,'#793fbf4d','#583777',6);
      arc(c,0,0,r,-PI/2,-PI/2+tau*(m.until-t)/cfg.storm.life,violet,3);
      for(let k=0;k<4;k++){
        const angle=t*(i?1:-1)+k*PI/2;
        BayDraw.star(c,cos(angle)*r,sin(angle)*r,7,yellow)
      }
      crest(c,'storm',0,0,36);
      c.restore()
    }
    for(const e of s.echoes){
      arc(c,e.x,e.y,cfg.storm.radius*(e.until-t)/cfg.storm.repeatDelay,0,tau,violet,3)
    }
    c.restore()
  }
  function event(v,e){
    if(e.type==='wardbreak'){
      v.burst(e,5,[ice,yellow,'#ffbd44'],185);
      SFX.play('reflect',.48);
      v.effect('number',e,.68,{txt:'格挡 '+e.amount,heal:true,big:true,y:e.y-109,dx:-41});
      return true
    }
    if(e.type!=='surge')return false;
    const storm=e.source==='storm';
    v.effect('ring',e,.29,{r:e.r,col:storm?violet:sky});
    if(e.count){
      v.burst(e,8,[ice,storm?violet:sky,yellow],320);
      SFX.play(storm?'zap':'wave',.65)
    }
    return true
  }
  function hud(ui,g){
    const c=ui.c,s=g.style;
    if(s.ward){
      crest(c,'ward',391,80,44);ui.text(s.ward,423,80,21,yellow,'#532501',4);
      arc(c,391,80,24,-PI/2,-PI/2+tau*min(1,(s.until-g.time)/cfg.ward.life),ice,3);
    }
    let i=0;
    for(const b of BayBuilds.routes){
      if(!g.ranks[b.ids[0]]||!g.ranks[b.ids[1]])continue;
      const x=279+i++*79,y=816;
      const active=b.id==='storm'?s.marks.length>0:b.id==='tide'?!!s.anchor:
        g.objects.some(o=>o.type==='hammer'&&o.launch&&!o.launch.spent&&g.player.specialCd);
      crest(c,b.id,x,y,active?53:43,active);
      const label=b.id==='storm'?s.marks.length+'/'+cfg.storm.max:
        b.id==='tide'?(active?'守住':'潮眼'):(active?'移位':'追帆');
      ui.text(label,x,y+42,19,active?yellow:ice,'#173643',4);
      if(b.id==='storm'&&active&&!g.player.orangeCd)ui.text(ui.app.touch?'人物技':'R',x,y-42,20,yellow,'#34204a',4);
    }
  }
  globalThis.BayStyleFx=Object.freeze({event,floor,hud,crest});
})();
