// A combat tick always lasts exactly 1/120 game seconds. Charge the extra
// wall-clock time to that tick only. Input, replay and hit shapes are unchanged.
(() => {
  'use strict';
  const {min,max,cos,sin,PI}=Math;
  const unit=x=>min(1,max(0,x));
  const ease=x=>{x=unit(x);return x*x*(3-2*x)};
  // Only the successful reversal gets the travelling shot. The visual clock
  // freezes when paused, and runs on combat time even at a low refresh rate.
  const cfg=Object.freeze({speed:.145,hold:.066,release:.19,approach:.71,focus:3.52,
    normal:1.25,impact:2.62,flight:.30,wind:.1,brake:.51,settle:.09,restore:.32});
  function cost(v,step){
    if(!v.slow)return step;
    const f=v.focus,t=v.t-(f?.at??-10);
    if(t>=0&&f?.kind==='wind')return step/(.78-.5*ease(t/cfg.wind));
    if(t>=0&&f?.kind==='clash'&&t<cfg.flight)
      return step/(cfg.speed+(.72-cfg.speed)*ease((t-cfg.hold)/(cfg.release-cfg.hold)));
    if(t>=0&&f?.kind==='crash'&&t<.16)return step/(cfg.brake+(1-cfg.brake)*ease(t/.16));
    const g=v.sim;
    if(g?.trial?.reversal&&g.trial.casts===1&&g.captains.tell?.mode==='anchor'&&BayTrial.canBat(g))return step/cfg.approach;
    return step
  }
  function weight(v){
    if(!v.slow||v.lowMotion||!v.shakeOn||!v.focus)return 0;
    const {kind,at}=v.focus,t=v.t-at;
    if(t<0)return 0;
    if(kind==='wind')return ease(t/cfg.wind)*(1-ease((t-.115)/.21));
    if(kind==='clash')return 1-ease((t-cfg.flight)/.32);
    return 1-ease((t-cfg.settle)/cfg.restore)
  }
  function camera(v){
    const s=v.stage,f=v.focus,w=v.lens=weight(v);
    if(!w){s.x=1600;s.y=900;s.zoom=cfg.normal;return}
    const t=v.t-f.at,a=f.a??0,dx=cos(a),dy=sin(a);
    // Start on the otter's eyes and the leading fluke. Open up for
    // foreshortened vertical swings. Follow the arc into the general's shell.
    const u=f.kind==='crash'?1:f.kind==='clash'?ease((t-.058)/(cfg.flight-.058)):0;
    const arc=sin(PI*u);
    const startX=(f.px??f.x)+dx*100,startY=(f.py??f.y)-43+dy*73;
    const endX=(f.tx??f.x)-dx*39,endY=(f.ty??f.y)-43-dy*25;
    const x=startX+(endX-startX)*u,y=startY+(endY-startY)*u-48*arc;
    const close=cfg.focus-.91*dy*dy;
    s.zoom=cfg.normal+w*(close+(cfg.impact-close)*u-.42*arc-cfg.normal);
    const follow=(delta,margin)=>max(-margin,min(margin,delta*w*(1.55-.55*w)));
    s.x=1600+follow(x-1600,640-800/s.zoom);s.y=900+follow(y-900,360-450/s.zoom)
  }
  function event(v,e,g){
    const p=g.player,a=e.angle||0;
    function take(kind,x,y){
      const target=kind==='crash'?e:g.trial?.reflection?.target||g.captains?.active||e;
      v.focus={kind,at:v.t,x,y,a,px:p.x,py:p.y,tx:target.x,ty:target.y}
    }
    switch(e.type){
      case 'anchorReady':SFX.play('anchorReady',.8);return true;
      case 'anchorWind':
        take('wind',p.x+cos(a)*111,p.y+sin(a)*111-36);
        SFX.play('anchorWind',.92);return true;
      case 'anchorClash':
        take('clash',p.x+cos(a)*126,p.y+sin(a)*126-36);
        v.kick(10.5,a,.071);
        SFX.play('anchorClash',1,(p.x-1600)/980,v.slow);
        return true;
      case 'anchorCrash':
        take('crash',e.x,e.y);
        v.kick(12,a,.091);SFX.play('anchorCrash',1,(e.x-1600)/980,v.slow);
        return true
    }
    return false
  }
  function backdrop(v){
    const w=weight(v);if(w<.001)return;
    const c=v.c,s=v.stage;
    c.save();
    const grad=c.createRadialGradient(s.x,s.y-13,16,s.x,s.y,1150/s.zoom);
    grad.addColorStop(0,'#ffd08a15');grad.addColorStop(.49,'#08213772');grad.addColorStop(1,'#060e20f4');
    c.globalAlpha=w;c.fillStyle=grad;c.fillRect(850,460,1500,910);
    c.restore()
  }
  function sparks(v){
    const b=v.focus;
    if(!b||b.kind!=='clash')return;
    const c=v.c,{poly,star,glow}=BayDraw;
    const t=v.t-b.at,u=unit(t/.21),q=1-u,k=1-q**2;
    if(!q)return;
    c.save();c.translate(b.x,b.y);c.rotate(b.a);c.translate(20,0);
    if(v.flash){
      c.globalAlpha=.7*v.flash*q;
      c.save();
      c.globalCompositeOperation='screen';
      glow(c,0,0,112,'#fa7527');
      glow(c,0,0,57,'#ffdc62');
      c.scale(1,.079);
      glow(c,0,0,178,'#ffbb42');c.restore()
    }
    c.globalAlpha=q;
    for(let j=0;j<18;j++){
      c.save();c.rotate(-b.a);c.translate(0,57*u*u);c.rotate(b.a+(j%2?-1:1)*(.82+1.2*(.5+.5*sin(76*j+.8))));
      const start=(j%4+2)*(4+31*k),d=start+q*(j%3===0?60:28)+17,w=(j%5===0?2.35:1.14)*q;
      poly(c,[start,0,d-13,-w,d,0,start+w,1.6*w],j%4?'#ffbc25':'#ff7032','#d65712',.86*q);
      poly(c,[start,0,d-13,-w*.61,d-2,0,start+w,w],'#fff9c9');
      if(j%4===0)star(c,d+15,3,4*q);
      if(j%3)poly(c,[d+9,0,d+13,-w,d+17,0,d+12,w],'#fff292','#ff921f',q);
      c.restore()
    }
    // Broken salt and bronze chips tumble through the same splash each time.
    for(let j=0;j<22;j++){
      const sign=j%2?-1:1,arc=j*3.761+b.a;
      const length=(17+j%8*8)*(1+1.6*k);
      c.save();c.rotate(-b.a);
      c.translate(length*cos(arc),length*sin(arc)+u*(65*u-29));
      c.rotate(arc+sign*7*u);
      const scale=(.74+.47*sin(j*15.7))*(.28+q)*ease(t/.026);
      c.scale(scale,scale);
      poly(c,[-2,0,1,-1.3,3,.2,.5,1.9],j%3?'#ffe28b':'#d5fbff',j%3?'#bf4e1f':'#4babbc',.44);
      poly(c,[-2,0,1,-1.3,1,.17],'#fffdf9');c.restore()
    }
    const jolt=unit(1-t/.09);
    if(jolt){
      c.rotate(-.4);
      poly(c,[-73,0,-10,-6,-5,-111,9,-11,59,1,9,9,1,144,-6,10].map(x=>x*jolt*.55),'#fffaea','#ffac27',1.35);
      star(c,0,0,21*jolt,'#fff')
    }
    c.restore()
  }
  function rim(v){
    const w=weight(v);
    if(!w)return;
    const c=v.c;
    c.save();
    const edge=c.createRadialGradient(790,435,320,790,435,942);
    edge.addColorStop(0,'#05112500');edge.addColorStop(1,'#030c1fc9');
    c.globalAlpha=w;c.fillStyle=edge;c.fillRect(0,0,1600,900);
    c.fillStyle='#040c19';c.globalAlpha=.94*w;
    c.fillRect(0,0,1600,45*w);c.fillRect(0,900-45*w,1600,45*w);
    c.restore()
  }
  globalThis.BayFocus=Object.freeze({cfg,cost,camera,event,backdrop,sparks,rim,weight});
})();
