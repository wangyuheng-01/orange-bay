// 风暴浅滩。世界坐标与画布由同一个固定相机变换，所有痕迹只用表现时钟。
(() => {
  'use strict';
  const {poly,star,ellipse,path,unit,out,canvas}=BayDraw;
  const {cos,sin,PI,max,min,abs}=Math,tau=PI*2;
  const z=1.25;
  function reset(v){
    Object.assign(v.stage,{zoom:z,x:1600,y:900,visible:[]});
    v.foot=null;v.footSide=1;
    v.duelBeat=null;
  }
  // Surface detail is screen-independent. Waves, spray, lamps and leaves
  // follow the same clock as the otter, including a successful reversal.
  function base(v,t){
    const c=v.c;
    c.drawImage(v.a.storm124,-21,-12,1642,924);
    if(v.lens>0){
      // The shore is static. Filter it once, never blur the live silhouettes,
      // the warning geometry or the particles in front of the camera.
      if(!v.softShore){
        const layer=v.softShore=canvas(1642,924),b=layer.getContext('2d');
        b.filter='blur(5px)';b.drawImage(v.a.storm124,0,0,1642,924)
      }
      c.save();c.globalAlpha=.94*v.lens;c.drawImage(v.softShore,-21,-12);c.restore()
    }
    c.save();
    for(const [x,y,size] of [[1227,85,69],[1564,204,88]]){
      c.globalAlpha=.46+.09*sin(3.6*t)+.11*sin(t*6+x);
      BayDraw.glow(c,x,y,size,'#ffac34');
    }
    // Broken trails of light under the ship lanterns and the west horizon.
    for(let j=0;j<95;j++){
      const strip=j%3===0,s=(1+sin(t*3.6+j*95.73))*.5;
      const x=(strip?1232:j%3===2?1542:252)+sin(j*6.78+t*1.23)*(strip?18:43);
      const y=(strip?250:j%3===2?312:170)+j*(strip?1.45:1.78);
      c.globalAlpha=s*s*.48;
      ellipse(c,x+5*sin(j+t*3),y+4*cos(t+j),1+s*(j%14),1.27,'#fff4bf')
    }
    for(let j=0;j<135;j++){
      const u=(t*.51+j*.639)%1;
      const x=161+(j*107%891)-u*76, y=60+((j*39)%108)-sin(u*PI)*(17+j%49);
      c.globalAlpha=sin(PI*u)*.75;
      ellipse(c,x,y,1.06+(j%4)*.51,1.25,'#ffffef')
    }
    for(let j=0;j<24;j++){
      const x=62+(j*457%1523),y=293+(j*271%608);
      const u=(t*.64+j*.735)%1;
      c.beginPath();c.ellipse(x,y,26*u,6*u,0,.27,5.3);
      c.lineWidth=1.5;c.globalAlpha=.22*sin(PI*u);c.strokeStyle='#e2fffd';c.stroke()
    }
    c.restore()
  }
  function breeze(c,t,quiet){
    if(quiet)return;
    c.save();
    for(let j=0;j<18;j++){
      const u=(t*(.077+.013*(j%4))+j*.328)%1;
      const x=1688-u*1820,y=44+j*316%850+44*sin(6*u+j)+u*98;
      c.save();c.translate(x,y);
      c.rotate(-.3+.58*sin(j+u*10));
      const h=.6+j%4*.2;
      c.scale(h,h*(.23+.71*Math.abs(sin(j+u*16))));
      c.globalAlpha=.85*sin(u*PI);
      path(c,'M-13 1Q-6 -13 15 -2Q2 8 -13 1Z',j%3?'#db642e':'#dc4016','#693b25',1);
      path(c,'M-13 1Q-5 -11 15 -2L1 -2Z',j%3?'#ffe08e':'#ffb561');c.restore()
    }
    for(let j=0;j<52;j++){
      const u=(t*(.19+.017*(j%4))+j*.518)%1;
      const x=1670-u*1800,y=j*149%940+21*sin(j+t*.7);
      c.globalAlpha=.32*sin(PI*u);
      poly(c,[x,y,x+2,y-1,x+20+j%18,y-11],'#b9f5ff')
    }
    c.restore()
  }
  function tracks(v,g){
    const p=g.player;
    if(!v.foot){v.foot={x:p.x,y:p.y};return}
    const x=p.x-v.foot.x,y=p.y-v.foot.y;
    if(Math.hypot(x,y)<(p.dashTime?33:49))return;
    v.foot={x:p.x,y:p.y};
    if(!v.run&&!p.dashTime)return;
    const a=Math.atan2(y,x),side=v.footSide*13;
    v.footSide*=-1;
    v.effect('paw',p,.73,{x:p.x-sin(a)*side,y:p.y+58+cos(a)*side*.65,angle:a,dash:!!p.dashTime});
  }
  function marks(c,i){
    const u=i.t/i.life,q=1-u,burst=i.type==='dent',force=burst?2.1:i.dash?1.5:.87;
    c.save();c.translate(i.x,i.y);c.scale(1,.44);
    const r=burst?i.r*(.48+.95*out(u)):force*(15+60*out(u));
    for(let j=0;j<4;j++){
      c.globalAlpha=(burst?.47:.74)*q*q;
      c.beginPath();c.arc(0,0,r+j%2*5,i.angle+j*1.57+u*.34,i.angle+j*1.57+1.17+u*.34);
      c.strokeStyle=j%3?'#ccfaff':'#fffbe1';c.lineWidth=(burst?8:4)*q;c.stroke()
    }
    c.restore();
    if(!burst){
      c.save();c.globalAlpha=q*q*.97;
      for(let j=0;j<9;j++){
        const a=j*2.4+i.angle,d=(8+u*54)*force;
        const x=i.x+d*cos(a)-26*cos(i.angle)*u,y=i.y+sin(a)*d*.45-force*(10+8*(j%5))*sin(u*PI);
        ellipse(c,x,y,(j%3+1)*q,2.2*q,j%2?'#fcfff9':'#92f3f2')
      }
      c.restore()
    }
  }
  // Project and reflect this frame's meshes into the water, without
  // reading pixels back into JS. The low-resolution reflection fades
  // toward the top of each reflected silhouette.
  function shadows(v,g){
    if(!v.in3D)return;
    const list=[...g.enemies,g.player],layer=v.shadowLayer??=canvas(800,450),ctx=layer.getContext('2d');
    ctx.clearRect(0,0,800,450);ctx.save();ctx.translate(400,225);ctx.scale(z/2,z/2);ctx.translate(-1600,-900);
    for(const o of list){
      ctx.save();
      ctx.translate(o.x,o.y+(o===g.player?59:o.r*.77));
      ctx.transform(.83,.021,-.62,-.22,0,0);
      if(o===g.player)v.model.draw(ctx,0,0);
      else v.model.actor(ctx,o,0,0,v.foeScale(o));
      ctx.restore()
    }
    ctx.restore();ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#291f38';ctx.fillRect(0,0,800,450);ctx.globalCompositeOperation='source-over';
    const c=v.c;c.save();c.globalAlpha=.38;c.drawImage(layer,960,540,1280,720);c.restore();
    for(const o of list){
      const hero=o===g.player,r=hero?64:o.r;
      c.save();c.translate(o.x,o.y+(hero?59:r*.77));
      c.globalAlpha=.23;c.transform(1,0,-.065,-.43,0,0);
      if(hero)v.model.draw(c,0,0);else v.model.actor(c,o,0,0,v.foeScale(o));
      c.restore();
      c.save();c.translate(o.x,o.y+(hero?59:r*.77));
      for(let j=0;j<5;j++){
        const u=(v.t*(o.rush?.9:.59)+j*.2)%1;
        c.globalAlpha=.61*sin(PI*u);c.strokeStyle=j%2?'#ffe8ba':'#bcf8ff';
        c.lineWidth=1.9;c.beginPath();c.ellipse(0,1,r*(.42+u*1.3),r*(.12+.26*u),0,j*2.4,1+j*2.4);c.stroke();
      }
      for(let j=0;j<12;j++){
        const y=(j*17%77)+3,x=(sin(j*8.3+v.t*3)*r*.89);
        c.globalAlpha=.32;c.fillStyle=j%3?'#7aafa8':'#f5eac4';
        c.fillRect(x-17,y,16+j*2,1+j%2)
      }
      c.restore()
    }
  }
  function floor(v,g){
    const c=v.c;
    c.save();c.translate(960,540);c.scale(1/z,1/z);base(v,v.t);c.restore();
    for(const i of v.items)if(i.type==='paw'||i.type==='dent')marks(c,i);
    shadows(v,g)
  }
  function contact(v,e,g){
    if(e.type==='trialArrival'){
      const point={x:e.x,y:e.y+e.r*.68};
      v.burst(point,8,['#fff6c7','#c7ffff','#62cecf'],195);return true
    }
    if(e.type==='quake')v.effect('dent',e,.95,{r:e.r,y:e.y+36});
    if(e.type==='trialCounter'||(e.type==='hit'&&e.source==='melee'&&e.combo===3)){
      const counter=e.type==='trialCounter';
      if(!counter&&v.duelBeat&&v.t-v.duelBeat.at<.13)return false;
      const p=g.player,x=e.x??p.x,y=e.y??p.y;
      const angle=Math.atan2(y-p.y,x-p.x);
      v.duelBeat={at:v.t,x,y,angle,counter};
      if(counter){
        v.kick(12,angle,.096);SFX.play('riposte',.91);
        v.burst({x,y},11,['#ffce49','#fffbdf','#5bddd3'],565);
        return true
      }
    }
    return false
  }
  // A tapered wash with a broken edge. The uppercut climbs; the first swing
  // goes the opposite way. A straight mirrored crescent obscured the grip.
  function arc(v,p,s){
    const elapsed=s.t-s.windup;
    if(elapsed<-.056||elapsed>.17)return;
    const c=v.c,u=unit((elapsed+.056)/.226),a=unit((elapsed+.056)/.138);
    const r=s.range*(.8+.18*out(a)),upper=s.combo===2;
    c.save();c.translate(p.x,p.y);c.rotate(s.angle);
    c.scale(1,-s.dir*(upper?1:.78));
    const start=-1.3+2.65*u*u,end=-1.3+2.68*(1-(1-a)**2);
    c.globalAlpha=unit((1-u)*2)*(v.hazard?.46:.87);
    function brush(rr,width,col,l=0,h=1){
      const pts=[];
      for(let j=0;j<=44;j++){
        const m=j<=22?j/22:2-j/22;
        const th=start+(end-start)*(l+(h-l)*m);
        const w=width*Math.sqrt(sin(PI*m))*(.46+m)*(j<=22?1:-1);
        pts.push(cos(th)*(rr+w),sin(th)*(rr+w))
      }
      poly(c,pts,col)
    }
    brush(r,16,'#13657cb4');brush(r+2,13,'#fff7ce');
    brush(r+1,10,upper?'#ffad2c':'#49d7c2',.04,1);brush(r-2,4,'#fffdf3',.21,.97);
    brush(r+25,2,'#fffcec',.05,.64);brush(r-22,2.8,'#fff9d6',.43,1);
    for(let i=1;i<=13;i++){
      const f=i/14,th=start+(end-start)*f,R=r+u*(14+34*sin(i*7)**2);
      c.save();c.rotate(th);c.translate(R,0);
      ellipse(c,0,0,1+i%3,2.5+(i%4)*3,'#fff9de');c.restore()
    }
    c.restore()
  }
  function strike(v,g){
    const b=v.duelBeat;if(!b||!b.counter)return;
    const c=v.c,u=unit((v.t-b.at)/.32),q=1-u;
    if(!q)return;
    c.save();c.translate(b.x,b.y);c.rotate(b.angle);
    c.globalAlpha=q*(v.hazard?.4:.93);
    for(let k=0;k<9;k++){
      c.rotate(tau/9);
      const d=(k%2?178:122)+out(u)*102;
      poly(c,[42,0,74,-8*q,d,1,81,7*q],'#fffbd9','#bf521c',q*2);
      star(c,d-3,0,9*q,'#fffad8')
    }
    c.restore()
  }
  function air(v,g){
    const b=v.duelBeat,c=v.c,t=v.t;
    breeze(c,t,v.lowMotion);
    if(!b||!v.flash)return;
    const u=unit((t-b.at)/(b.counter?.24:.14));
    if(u===1)return;
    c.save();
    const x=800+(b.x-v.stage.x)*v.stage.zoom,y=450+(b.y-v.stage.y)*v.stage.zoom;
    c.translate(x,y);
    c.globalAlpha=(1-u)**2*v.flash*(b.counter?.83:.44);
    const shade=c.createRadialGradient(0,0,70,0,0,860);
    shade.addColorStop(0,'#20143100');shade.addColorStop(1,'#261428be');
    c.fillStyle=shade;c.fillRect(-x,-y,1600,900);
    for(let j=0;j<41;j++){
      c.rotate(2.4);
      const r=(j%3?401:225)+((j*115)%190)+u*286;
      poly(c,[r,0,1450,-15,1410,18],j%3?'#fffcdd96':'#fff6bf')
    }
    c.restore()
  }
  globalThis.BayCove={reset,base,breeze,contact,floor,tracks,strike,air,arc};
})();
