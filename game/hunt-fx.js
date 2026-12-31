// V10. Map-space tide wells, coral shrines and resting rivals. Markings for
// voluntary challenges stay below all hostile telegraphs and ground impacts.
(() => {
  'use strict';
  const {abs,min,max,cos,sin,hypot,PI}=Math;
  const gold='#ffcf69',cream='#fff5c2',ink='#482718',foam='#b2ffea',purple='#edbaff';
  const grad=(c,y,h,...colors)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g
  };
  function title(c,s,x,y,size,color,maxWidth=192){
    c.save();c.font='900 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.strokeStyle='#302027';c.lineWidth=max(3,size*.23);c.strokeText(s,x,y,maxWidth);
    c.fillStyle=color;c.fillText(s,x,y,maxWidth);c.restore()
  }
  function badge(c,x,y,tier,active=false){
    const {poly,star}=BayDraw;c.save();c.translate(x,y);c.lineJoin='round';
    poly(c,[-23,-10,0,-24,23,-10,22,11,0,26,-22,11],ink,ink,4);
    poly(c,[-22,-11,0,-23,22,-11,21,10,0,24,-21,10],grad(c,-22,45,cream,'#df873c',gold));
    const bg=active?'#aa2733':tier===2?'#553457':'#065e65';
    poly(c,[-18,-9,0,-19,18,-9,17,8,0,19,-17,8],bg,'#713918',2);
    star(c,-13,-15,5,cream);
    title(c,tier===1?'I':'II',0,1,22,cream);
    c.restore()
  }
  // Camp residents in Crossing are live actors. Only paint a soft tide mark
  // under their feet here. The depth-sorted pass owns both mesh and sprite.
  function resting(v,o){
    if(o.done||o.active||!o.resident?.neutral)return;
    const e=o.resident,c=v.c,{ellipse,poly}=BayDraw;
    c.save();c.translate(e.x,e.y+e.r*.74);
    const r=e.r*1.67,a=o.tier===2?'#ffeaba':'#c4fff0';
    ellipse(c,0,0,r,r*.36,'#07444744');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      for(const [width,tone] of [[4.4,'#133e409c'],[2,a]]){
        c.beginPath();c.ellipse(0,0,r,r*.36,0,-1.05,1.05);
        c.lineWidth=width;c.strokeStyle=tone;c.stroke()
      }
      const x=r+4+sin(v.t*2)*1.6;
      poly(c,[x-6,0,x,-6,x+7,0,x,6],a,'#1d4039',2);
      c.restore()
    }
    c.restore()
  }
  // A chart mark retains its camp ID and interaction radius while its actor
  // moves. No render pass updates the den, its simulation owner or the pin.
  function locate(g,o){
    const e=o.resident;
    return g.awareness&&!g.trial&&e&&!o.done&&(o.x!==e.x||o.y!==e.y)?{...o,x:e.x,y:e.y}:o
  }
  // Keep the hunter's identifying crown and the warning symbol separate.
  const markY=e=>e.y-e.r*2.15-31-(e.hunter?40:0);
  // Preview only the closest boundary, on the side facing the player.
  // Radius is measured in world units exactly as in the fixed-step test.
  function edge(v,g){
    if(g.roam&&BayAwareness.sheltered(g))return;
    const p=g.player,c=v.c;
    let best=154,owner,r;
    for(const e of g.enemies){
      if(e.hp<=0||e.neutral||e.aggro||e.huntId||!v.visible(e))continue;
      if(g.roam&&(!e.roam||e.roam.returning||e.lostAt!=null&&g.time-e.lostAt<BayAwareness.rest.cooldown))continue;
      const radius=BayAwareness.spec(e).notice;
      if(!(radius>0))continue;
      const gap=hypot(e.x-p.x,e.y-p.y)-radius;
      if(gap>=-1&&gap<best){owner=e;best=gap;r=radius}
    }
    if(!owner)return;
    const a=min(.46,144/r);
    c.save();c.translate(owner.x,owner.y);c.rotate(Math.atan2(p.y-owner.y,p.x-owner.x));
    c.globalAlpha*=min(1,(154-best)/85)*.86;
    const band=c.createRadialGradient(0,0,r-45,0,0,r);
    band.addColorStop(0,'#ffad3100');band.addColorStop(1,'#ffd05c70');
    c.beginPath();c.arc(0,0,r,-a,a);c.arc(0,0,r-45,a,-a,true);c.closePath();
    c.fillStyle=band;c.fill();
    c.beginPath();c.arc(0,0,r,-a,a);c.lineCap='round';
    c.setLineDash([a*r-34,9,50,9,a*r-34]);
    c.lineWidth=5;c.strokeStyle='#4e3027';c.stroke();
    c.lineWidth=2.6;c.strokeStyle=gold;c.stroke();
    c.setLineDash([]);
    for(const angle of [-a,-a*.65,0,a*.65,a]){
      c.save();c.rotate(angle);c.translate(r,0);
      if(angle&&abs(angle)<a){
        BayDraw.poly(c,[2,-9,-13,0,2,9,-2,0],gold,ink,1.7);
        c.restore();continue
      }
      const w=angle===0?8:4;
      BayDraw.poly(c,[-w,0,0,-w*.72,w,0,0,w*.72],cream,ink,1.9);
      c.restore()
    }
    c.restore();
    // A shared amber eye pairs a nearby arc with its moving owner.
    const y=markY(owner);
    if(abs(owner.x-p.x)<p.r+18&&abs(y-p.y+15)<p.r+32)return;
    c.save();c.translate(owner.x,y);
    c.globalAlpha*=min(1,(154-best)/65);
    BayDraw.path(c,'M -18 0 Q 0 -22 18 0 Q 0 22 -18 0',gold,'#3b2430',3);
    BayDraw.ellipse(c,0,0,7,7,'#5e2f1a');
    BayDraw.ellipse(c,2,-2,2.8,2.8,cream);
    c.restore()
  }
  // Brief alert, then a small pursuit barb. Its arc unwinds only while
  // distance is maintained. Enemy attack silhouettes are drawn afterwards.
  function pursuit(v,g){
    const c=v.c,{ellipse,poly}=BayDraw,p=g.player;
    for(const e of g.enemies){
      if(e.hp<=0||!v.visible(e)||(g.roam&&!e.roam))continue;
      const lost=!e.aggro&&e.lostAt!=null?g.time-e.lostAt:Infinity;
      if(!e.aggro&&lost>=.68)continue;
      const since=e.aggroAt==null?Infinity:g.time-e.aggroAt;
      if(e.huntId&&(since<.85||!e.aggro))continue;
      const pop=since<.56,leaving=e.disengage>0;
      const jump=v.lowMotion?0:pop?sin(PI*min(1,since/.24))*9:0;
      const y=markY(e)-jump;
      if(abs(e.x-p.x)<p.r+18&&abs(y-p.y+15)<p.r+32)continue;
      c.save();c.translate(e.x,y);
      if(!e.aggro){
        c.globalAlpha*=max(0,1-lost/.68);
        for(const d of [-1,1]){
          const x=d*(6+(v.lowMotion?0:lost*25));
          poly(c,[x-4,-4,x+4,-4,x,4],foam,ink,2);
        }
      }else if(pop||leaving){
        ellipse(c,0,0,16,16,'#241e27');
        ellipse(c,0,0,13,13,leaving?'#0b5c64':gold);
        if(!leaving)ellipse(c,0,0,11,11,'#bc3633');
        if(leaving){
          const t=max(0,1-e.disengage/BayAwareness.spec(e).delay);
          c.beginPath();c.arc(0,0,12,-PI/2,2*PI*t-PI/2);
          c.strokeStyle=foam;c.lineWidth=3;c.stroke();
          poly(c,[-6,-3,0,1,6,-3,0,6],foam)
        }else{
          poly(c,[-3,-8,3,-8,1.6,2,-1.6,2],cream);
          ellipse(c,0,6,2,2,cream);
          for(const d of [-1,1])poly(c,[d*11,-12,d*18,-20,d*20,-15],gold,ink,1.8)
        }
      }else if(!e.windup&&!e.winding&&!e.rush){
        poly(c,[-9,-4,0,-2,9,-4,0,6],'#ff784e','#492329',2.3)
      }
      c.restore()
    }
  }
  const left=e=>max(0,BayAwareness.spec(e).delay-e.disengage);
  const countDown=s=>s>.85?'脚步声远了':'快甩开了';
  function chaseHud(ui,g){
    if(g.hunt.active||g.front?.tell||g.boss||g.captains?.active)return;
    let count=0,far=0,remaining=0,last=Infinity;
    for(const e of g.enemies){
      if(e.hp<=0)continue;
      if(!e.aggro){
        if(e.lostAt!=null)last=min(last,g.time-e.lostAt);
        continue
      }
      count++;
      if(e.disengage>0){far++;remaining=max(remaining,left(e))}
    }
    if(!count&&last>=.92)return;
    const retreat=far===count;
    // Only promise a group countdown if every pursuer is beyond its leash.
    const msg=!count?'已脱战':retreat?countDown(remaining):'追击 × '+count;
    const c=ui.c;
    c.save();
    if(!count)c.globalAlpha*=min(1,(.92-last)*4);
    BayInstruments.shell(ui,1071,40,165,45,retreat?'#10363deb':'#5e2935ee');
    ui.text(msg,1071,40,22,retreat?foam:cream,ink,2,140);
    c.restore()
  }
  // Keep labels in world space, ahead of impacts and warning silhouettes.
  // Collapse to the shield when the resident is distant or the field is busy.
  function wild(v,g){
    if(g.trial)return;
    if(g.roam){
      const c=v.c;
      for(const e of g.enemies){
        if(!e.neutral||!e.peaceful||!e.hp||!v.visible(e))continue;
        c.save();c.translate(e.x,markY(e)+5);c.scale(.92/v.stage.zoom,.92/v.stage.zoom);
        c.beginPath();c.moveTo(-8,5);c.quadraticCurveTo(-12,-8,10,-10);
        c.quadraticCurveTo(12,10,-8,5);c.fillStyle='#a3ec9a';c.fill();
        c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#16483c';c.stroke();
        c.beginPath();c.moveTo(-11,9);c.lineTo(3,-3);c.lineCap='round';c.lineWidth=2;c.stroke();c.restore()
      }
    }
    if(g.awareness)pursuit(v,g);
    if(!g.crossing)return;
    const c=v.c,{poly}=BayDraw,p=g.player;
    for(const o of g.camps){
      const e=o.resident;
      if(o.done||!e||e.hp<=0||!v.visible(e))continue;
      const anger=g.time-e.aggroAt,alert=!!o.active&&anger>=0&&anger<.85;
      if(!alert&&!e.neutral)continue;
      const near=hypot(e.x-p.x,e.y-p.y)<454;
      const dy=v.lowMotion?0:alert?-11*sin(PI*min(1,anger/.26)):sin(v.t*2.1)*2.8;
      const y=e.y-e.r*2.23-38+dy;
      const top=(y-v.stage.y)*v.stage.zoom;
      if(top< -325||top>277)continue;
      const cover=(u,w)=>u!==e&&abs(u.x-e.x)<u.r+w&&u.y>y-38-u.r&&u.y<y+55+u.r*1.7;
      if(cover(p,75)||g.enemies.some(u=>cover(u,28)))continue;
      const full=alert||near&&!g.enemies.some(u=>cover(u,125));
      c.save();c.translate(e.x,y);
      if(!full){
        c.scale(.78,.78);badge(c,0,0,o.tier);
      }else{
        const width=alert?69:126;
        const edge=alert?'#ffb068':o.tier===2?'#ffce80':'#9debcf';
        const rail=[-width,-17,width-12,-17,width,-2,width-8,17,-width,17];
        poly(c,rail,alert?'#781d24ee':'#0c3338ed','#201921',5);
        poly(c,rail,null,edge,1.55);
        c.save();c.translate(-width+2,0);c.scale(.88,.88);
        badge(c,0,0,o.tier,alert);c.restore();
        if(alert){
          title(c,'守卫反击',11,1,21,'#fff4bf',93);
        }else{
          title(c,'中立',-76,1,20,foam,46);
          title(c,o.name,-3,1,19,cream,82);
          title(c,g.survey?(o.tier===2?BaySurvey.cfg.warden:BaySurvey.cfg.elite)+' 贝壳':BayCrossing.xp(g,e)+' 经验',78,1,18,'#ffdd87',79)
        }
      }
      c.restore()
    }
  }
  function plinth(c,tint){
    const {ellipse,poly}=BayDraw;
    ellipse(c,6,10,87,31,'#1f17273a');ellipse(c,3,5,71,23,'#20162049');
    ellipse(c,0,1,68,23,ink);
    ellipse(c,0,-2,65,21,'#70505b');
    ellipse(c,0,-10,67,24,ink);ellipse(c,0,-11,64,21,'#cc8f56');
    ellipse(c,0,-12,61,17,'#59667a');
    for(let i=0;i<9;i++){
      const a=i*2*PI/9+.23,x=cos(a)*55,y=sin(a)*17;
      ellipse(c,x,y-8,13,9,'#352335');
      ellipse(c,x,y-10,11.5,7.5,'#8e6865');
      ellipse(c,x,y-13,11.6,6.4,'#e2b675');
      ellipse(c,x-3,y-15,6.5,2.7,'#ffe5a8')
    }
    ellipse(c,0,-13,45,14,tint);
    poly(c,[-11,8,0,0,11,8,0,21],gold,ink,2.6);
    poly(c,[-6,8,0,4,6,8,0,15],tint,'#825037',1.2)
  }
  function fountain(c,t,lit){
    const {ellipse,path,poly,glow,star}=BayDraw;
    plinth(c,lit?'#17adab':'#6f7b78');
    const shell=grad(c,-61,43,'#fff8bd','#ffca69','#cf8144','#975441');
    for(let i=-3;i<=3;i++){
      const x=i*11;
      c.save();c.translate(x,-36+abs(i)*2);c.rotate(i*.293);
      ellipse(c,0,-5,14,30,ink);ellipse(c,0,-6,11.5,26,shell);
      ellipse(c,-2,-10,3.6,20,'#ffeda7');c.restore()
    }
    path(c,'M-49 -39 Q0 -60 49 -39 L35 -16 Q0 -3 -35 -16Z',shell,ink,3);
    ellipse(c,0,-39,51,12,ink);ellipse(c,0,-41,49,11,gold);
    ellipse(c,0,-42,45,8,lit?'#108791':'#687279');
    ellipse(c,0,-41,41,6,lit?'#72efdf':'#94978a');
    if(!lit)return;
    path(c,'M-18 -43 Q-23 -25 -35 -14 L-20 -11 Q-9 -20 -7 -41 M8 -42 Q9 -26 16 -15 L32 -14 Q20 -29 21 -44',
      grad(c,-44,30,'#dffffd','#51d2d9','#159ca5'),null);
    for(let i=0;i<6;i++){
      const u=(i*.17+t*1.32)%1,dir=i%2?1:-1;
      ellipse(c,dir*(29+10*u),-28+18*u,2+2*u,3,'#ecffff');
      ellipse(c,dir*24,-11,4+u*9,1.8,'#bffffd')
    }
    c.save();c.translate(0,-95+3*sin(t*2));
    glow(c,0,0,56,'#49ffefd7');
    const drop='M0 -29 C-5 -16 -25 0 -21 12 C-17 34 17 34 21 12 C24 0 6 -16 0 -29Z';
    path(c,drop,grad(c,-29,56,foam,'#48e2f0','#1974af'),'#4a3341',3.2);
    path(c,'M0 -22 Q-12 -3 -14 6 Q-16 11 -12 15 Q-11 3 0 -22','#fffcc5');
    path(c,'M-9 18 Q7 26 16 9 Q11 27 -9 18','#7effed');
    star(c,10,-8,6);c.restore();
    for(const dir of [-1,1])star(c,37*dir,-58-12*sin(t*2+dir),5+sin(t*3+dir),cream)
  }
  function coral(c,t,lit){
    const {ellipse,path,poly,glow,star}=BayDraw;
    plinth(c,lit?'#af65ca':'#796e7d');
    const arms='M-8 -16 Q-31 -25 -34 -64 L-49 -82 M-34 -60 L-27 -90 M-29 -42 Q-53 -41 -56 -61 M-13 -27 L-11 -53';
    for(const dir of [-1,1]){
      c.save();c.scale(dir,dir<0?.9:1);
      c.lineCap='round';c.lineJoin='round';
      path(c,arms,null,'#4c2250',16);
      path(c,arms,null,lit?grad(c,-96,83,'#ffe6ab','#ff9c9b','#d85187','#7d3875'):'#94788b',11);
      if(lit){
        c.translate(-2,-2);path(c,arms,null,'#ffc894',2.6);
        ellipse(c,-27,-92,3,3,'#fff3c0');
        ellipse(c,-49,-83,3,3,'#fff3c0')
      }
      c.restore()
    }
    if(!lit)return;
    c.save();c.translate(0,-87+sin(t*2.4)*5);
    glow(c,0,0,71,'#ff76e6e1');
    poly(c,[0,-34,-22,0,0,29,22,0],'#582477','#361e3b',5);
    poly(c,[0,-34,-22,0,0,29,22,0],null,'#efc26a',3);
    poly(c,[0,-28,-18,0,0,0],'#f7e5ff');poly(c,[0,-28,0,0,18,0],'#ba83ff');
    poly(c,[0,0,18,0,0,23],'#7934ac');poly(c,[0,0,-18,0,0,23],'#db62df');
    poly(c,[-6,0,0,-28,6,0,0,23],'#fcbeff');
    star(c,-6,-16,8,'#fff4bd');c.restore();
    for(let i=0;i<6;i++){
      const u=(t*.61+i*.17)%1;
      star(c,(i%2?1:-1)*(25+14*sin(u*PI)),-40-u*76,5*sin(PI*u),cream)
    }
  }
  function site(v,g,o){
    const c=v.c,t=v.t,p=g.player,near=hypot(p.x-o.x,p.y-o.y)<340;
    // Readouts should not peek from behind the clock or vitality strip.
    const clearTop=offset=>(o.y-offset-v.stage.y)*v.stage.zoom>-342;
    const cover=u=>abs(u.x-o.x)<78+u.r&&u.y<o.y+42&&u.y>o.y-134;
    const obscured=cover(p)||g.enemies.some(cover);
    c.save();
    if(obscured)c.globalAlpha*=.49;
    if(o.type==='duel'){
      if(o.active||o.done){c.restore();return}
      const {ellipse,star}=BayDraw;
      const y=o.y+o.resident.r*.73;
      ellipse(c,o.x,y,111,41,'#4a352b54');ellipse(c,o.x,y,109,38,'#e4ae65');
      ellipse(c,o.x,y,105,35,'#3b4753');ellipse(c,o.x,y,101,32,'#275e64');
      for(let i=0;i<10;i++){
        const a=i*PI/5+t*.24;
        star(c,o.x+cos(a)*94,y+sin(a)*29,6,cream)
      }
      v.foe(o.resident);
      if(!obscured){
        const h=o.tier===1?126:158,dy=4*sin(t*1.9);
        if(clearTop(h+22))badge(c,o.x,o.y-h+dy,o.tier);
        if(near&&clearTop(h+56)){
          const cause=BayHunt.reason(g,o);
          title(c,cause||'中立 · '+o.name,o.x,o.y-h-42+dy,21,cause?cream:foam);
        }
      }
    }else{
      c.translate(o.x,o.y);
      if(o.type==='spring')fountain(c,t,!o.done);
      else coral(c,t,!o.done);
      if(!o.done&&near&&!obscured&&clearTop(168))title(c,o.name,0,-154,21,o.type==='spring'?foam:purple)
    }
    c.restore()
  }
  function floor(v,g){
    if(!g.hunt)return;
    for(const o of g.shrines)if(v.visible(o))site(v,g,o);
    if(g.awareness&&!g.trial)edge(v,g);
    for(const o of g.camps)if(v.visible(locate(g,o))){
      if(g.crossing)resting(v,o);else site(v,g,o);
    }
  }
  function hud(ui,g){
    const h=g.hunt;
    if(!h)return;
    const c=ui.c;
    const mobile=g.crossing&&g.awareness&&!g.trial;
    if(g.awareness&&!g.trial)chaseHud(ui,g);
    if(h.active){
      const den=g.camps.find(o=>o.id===h.active);
      const e=g.enemies.find(o=>o.huntId===h.active);
      if(e&&den){
        const nearLimit=mobile?e.disengage>0:hypot(g.player.x-den.x,g.player.y-den.y)>BayHunt.tuning.retreat-245;
        if(mobile)BayInstruments.shell(ui,1035,40,240,50,nearLimit?'#10363deb':'#5e2935ee');
        else ui.flag(1035,40,257,52,'#623038');
        badge(c,948,39,den.tier,true);
        ui.text(nearLimit?(mobile?countDown(left(e)):'即将脱战'):den.name+'  '+e.hp,1055,32,20,cream,ink,2,157);
        ui.gauge(979,47,154,9,e.hp/e.maxHp,'#ce3848','#ff9769')
      }
    }
    if(!g.nearby){
      for(const list of [g.camps,g.shrines])for(const o of list){
        if(o.done||o.active||g.crossing&&o.type==='duel'||hypot(g.player.x-o.x,g.player.y-o.y)>o.r)continue;
        const msg=BayHunt.reason(g,o);
        if(msg)ui.text(o.name+' · '+msg,ui.app.touch?713:800,675,21,cream,ink,4,296)
      }
    }
    if(!g.survey&&h.surges){
      const x=ui.app.touch?643:1149,y=ui.app.touch?813:817;
      ui.flag(x,y,166,42,'#135365');
      ui.text('八方潮刃 × '+h.surges,x,y,20,foam,ink,2,148)
    }
  }
  function event(v,e){
    if(e.type==='purse'){
      // Multiple kills can share a single fixed tick. Keep one compact line
      // opposite the streak counter and yield to a timing-sensitive riposte.
      const line=v.items.find(i=>i.type==='salute'&&!i.combo);
      if(line?.shells){
        line.shells+=e.value;line.txt='贝壳 +'+line.shells;line.t=0
      }else if(!line){
        v.effect('salute',e,.65,{shells:e.value,txt:'贝壳 +'+e.value});
        SFX.play('gem',.42,(e.x-v.stage.x)/880)
      }
      return true
    }
    if(e.type!=='interact'||!e.site)return false;
    const color=e.kind==='altar'?purple:e.phase==='start'?'#ff925d':e.phase==='won'?gold:foam;
    v.effect('ring',e,.46,{r:141,col:color});
    v.burst({x:e.x,y:e.y-58},13,[color,gold,'#fff9d5'],247);
    SFX.play(e.phase==='won'?'forge':e.phase==='start'?'warnCircle':'bell',.76,(e.x-v.stage.x)/880);
    return true
  }
  globalThis.BayHuntFx=Object.freeze({floor,hud,event,badge,wild,locate});
})();
