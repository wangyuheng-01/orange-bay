// Hand-inked contact marks, a scallop in flight and its recovery cue.
// Rendering never advances a counter, moves a collider or samples battle RNG.
(() => {
  'use strict';
  const {max,min,cos,sin,PI}=Math;
  const TAU=2*PI;
  const colors={
    hammer:['#822f25','#ea5b18','#ffbf32','#fff5c3'],
    spear:['#0c4555','#018b96','#45e6cb','#eaffda'],
    cannon:['#392660','#7650c8','#91c4ff','#fff8eb'],
    gold:['#783218','#e88415','#ffe15d','#fffce0']
  };
  function shell(c,x,y,r,spin=0){
    const {path,star}=BayDraw;
    c.save();c.translate(x,y);c.rotate(spin);c.scale(r/24,r/24);
    path(c,'M-8 12 Q-26 1 -23 -9 Q-23 -15 -17 -14 Q-16 -22 -9 -20 Q-3 -28 4 -22 Q12 -24 15 -17 Q23 -16 22 -9 Q27 -1 8 13 L12 18 Q0 24 -12 18Z','#db701a','#492319',3.4);
    path(c,'M-8 12 Q-26 -2 -22 -10 Q-20 -15 -16 -13 Q-14 -21 -9 -18 Q-3 -26 4 -20 Q10 -23 15 -15 Q22 -15 21 -9 Q25 -2 8 11 L0 8Z','#ffcf37','#fff7c2',1.8);
    path(c,'M-7 11 Q-16 -2 -16 -13 L-3 9 Q-9 -7 -9 -18 L0 9 L4 -20 L3 10 L15 -15 Q12 0 6 11Z','#cd6520');
    path(c,'M-8 -17 Q-4 -23 1 -20 L0 2Z M5 -18 Q10 -21 12 -16 L5 0Z M-15 -12 L-10 -17 L-6 0Z','#fffaac');
    path(c,'M-12 16 Q-4 5 0 11 Q7 5 12 16 Q0 22 -12 16','#2a8d82','#65221a',1.6);
    star(c,0,12,5.6,'#fff9b1');star(c,18,-15,6.5,'#fffdd2');c.restore()
  }
  function cue(v,g){
    const s=g.shell?.ready;
    if(!s)return;
    const c=v.c,p=g.player,{unit,star,glow}=BayDraw;
    const age=g.time-s.at,progress=unit(age/BayShell.cfg.wind),ease=1-(1-progress)**2;
    const x=p.x-70*(cos(v.yaw-PI/2)),y=p.y-76-34*Math.abs(cos(v.yaw))+4*sin(7*age);
    const left=unit((s.until-g.time)/(BayShell.cfg.life-BayShell.cfg.wind));
    c.save();c.globalAlpha=unit(left*13);
    c.translate(s.x+(x-s.x)*ease,s.y+(y-s.y)*ease-44*sin(PI*progress));
    const lit=BayShell.armed(g);
    if(lit){
      if(v.flash)glow(c,0,0,53,'#ffee664e');
      for(const [w,col] of [[6,'#522219'],[3.4,'#ffef84']]){
        c.beginPath();c.arc(0,0,26,-PI/2,-PI/2+TAU*left);c.strokeStyle=col;c.lineWidth=w;c.stroke()
      }
      star(c,26*sin(left*TAU),-26*cos(left*TAU),5,'#ffffdf')
    }
    shell(c,0,0,16+4*progress+2*sin(PI*unit((age-.14)*4)),.18*sin(age*6)+TAU*ease);
    c.restore()
  }
  function hud(u,g){
    const s=g.shell;
    if(!s?.ready||!BayShell.armed(g))return;
    const c=u.c,a=u.app,touch=a.touch;
    const reflect=!g.player.dashCd&&!g.player.lunge&&!g.player.charging&&g.objects.some(o=>BayShell.incoming(g,o));
    const x=touch?(reflect?1332:1040):(reflect?851.5:645.5),y=touch?790:823,r=touch?68:46;
    const col=reflect?'#88fff4':'#ffdf68',key=reflect?touch?'身法':'空格':touch?'再点攻击':'再按 J / 左键';
    c.save();c.translate(x,y);
    c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=col;c.lineWidth=4;c.stroke();
    const desc=reflect?'弹反':({hammer:'炸群',spear:'回穿',cannon:'跳弹'})[g.weapon];
    if(!g.nearby&&!g.captains?.tell&&!g.front?.tell&&!u.readout&&!g.props.some(o=>Math.hypot(o.x-g.player.x,o.y-g.player.y)<=o.r)){
      const text=key+'  ·  '+desc;
      const w=touch?152:193;
      // Keep touch targets and interaction labels free.
      const h=touch?104:72;
      BayInstruments.shell(u,0,-h,w,32,'#162e37ec',col);
      u.text(text,0,-h,19,col,'#08202a',2,w-8)
    }
    c.restore();
  }
  function shot(v,o){
    const {poly,star}=BayDraw,c=v.c;
    c.save();c.translate(o.x,o.y);
    const col=colors[o.kind]||colors.spear;
    const k=o.r/33;
    c.rotate(o.angle);c.scale(k,k);
    c.globalAlpha=v.hazard?.61:.93;
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      const length=138+19*sin(v.t*30+side);
      poly(c,[9,0,-1,28,-length,4,-78,3,-116,-4],col[0]+'b8');
      poly(c,[6,2,-6,23,-length+19,6,-45,7],col[2]);
      poly(c,[12,0,-14,18,-length+59,6,-53,9],col[3]);
      poly(c,[-46,23,-136,19,-63,19],col[3]);c.restore()
    }
    shell(c,0,0,30,v.t*(o.back?-17:17));
    star(c,-54,20,6);c.restore()
  }
  function event(v,e,sim){
    const pan=(e.x-v.stage.x)/880;
    switch(e.type){
      case 'catchShell':SFX.play('catch',.57,pan);break;
      case 'parryShell':
        v.effect('fracture',e,.34,{r:e.r});v.kick(6,PI/2,.034);
        v.effect('salute',sim.player,.63,{txt:'弹反 × '+e.count,combo:true});SFX.play('riposte',.94,pan);break;
      case 'castShell':
        if(e.kind!=='reflect'){
          SFX.play(e.returning?'slash':'throw',.84,pan);
          v.burst(e,6,['#fff7ac','#ed8822','#d9fff4'],260)
        }
        break;
      case 'shatterShell':
        v.effect('fracture',e,.42,{r:e.r});v.burst(e,11,['#ffc339','#fff3b6','#d75927'],470);break;
      default:return false
    }
    return true
  }
  // Mark the side of contact. Split the initial compressed paint wedge into
  // needle streaks, ejected shell chips and a torn edge on the follow-through.
  function contact(v,i,u){
    const {poly,star,glow,unit,out}=BayDraw,c=v.c;
    const spear=i.kind==='spear',pearl=i.kind==='pearl',q=1-u,k=out(u);
    const col=i.kind==='gold'?colors.gold:spear?colors.spear:pearl?colors.cannon:colors.hammer;
    const r=i.radius*(i.big?1.03:.95);
    c.rotate(i.angle);c.globalAlpha=unit(q*2.6)*(v.hazard?.62:1);
    c.scale(r/52*(spear?1.35:1),r/52*(spear?.78:1));
    if(v.flash)glow(c,0,0,73,col[2]+(v.flash>.6?'bd':'7a'));
    // Asymmetric wedge, visibly different from the circular range warnings.
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      const y=side>0?1:.83;
      c.scale(1,y);
      c.beginPath();c.moveTo(-9+19*k,3);
      c.bezierCurveTo(2+43*k,29,38+50*k,48,63+58*k,53);
      c.quadraticCurveTo(13+44*k,48+22*q,-9+19*k,3);
      c.fillStyle=col[1];c.fill();
      for(let n=0;n<(i.big?5:3);n++){
        c.save();
        c.rotate(.17+n*.38+side*.042);
        const l=n%2?46:74,w=(n%2?4:7)*q;
        const start=(23+n*3)*k;
        const end=l+(i.crit?32:8)+k*(n%2?25:43);
        poly(c,[start,2,start+23,-w,end,1,start+20,w],col[2],col[0],2.7*q);
        poly(c,[start+2,1,start+22,-w*.68,end-9,1,start+25,2],col[3]);
        if(n%2===0){
          c.translate(end+6+19*k,5);c.rotate(n+u*6);
          poly(c,[-6,-3,5,-6,11,0,-2,4],col[2],col[0],2*q);
          poly(c,[-6,-3,5,-6,-2,1],col[3])
        }
        c.restore()
      }
      c.restore()
    }
    c.scale(q**.65,q**.65);
    const f=[-34,-7,-10,-13,-17,-49,6,-23,38,-56,26,-11,78,-4,23,11,43,37,7,21,-8,54,-10,17,-36,28,-19,5];
    poly(c,f,col[1],col[0],4);
    c.scale(.85,.85);poly(c,f,col[2]);c.scale(.72,.72);poly(c,f,col[3]);
    if(i.crit){
      c.rotate(-.66);
      poly(c,[-114,0,-9,-5,2,-50,8,-5,152,0,9,6,-2,39,-9,4],'#fffff5');
      star(c,93,-18,9,col[3])
    }
  }
  globalThis.BayShellFX=Object.freeze({event,cue,shot,hud,contact});
})();
