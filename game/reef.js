// Moon Lantern Reef. Retain BaySim's melee/ranged/boss categories for rewards
// and collision. The species field selects this island's movement and art.
(() => {
  'use strict';
  const {abs, cos, sin, min, max, hypot, PI} = Math;
  const TAU = 2 * PI;
  const unit = x => max(0, min(1, x));
  const distance = (u, v) => hypot(u.x-v.x, u.y-v.y);

  function spawn(sim, e) {
    const boss = e.type === 'boss', ranged = e.type === 'slime';
    const urchin = !boss && !ranged && (e.id === 2 || (e.id > 2 && sim.rng.spawn() < .33));
    e.species = boss ? 'octopus' : ranged ? 'jelly' : urchin ? 'urchin' : 'fish';
    e.hp = e.maxHp = Math.round(e.hp * (boss ? 1.19 : urchin ? 1.31 : ranged ? 1.16 : 1.09));
    e.speed *= boss ? 1.1 : urchin ? .94 : ranged ? 1.05 : 1.18;
    if (boss) e.r = 97;
    if (urchin) e.r += 2;
  }

  // Hostile projectiles deliberately have different colours to collectible gems.
  function volley(sim, e, kind, n, spread, speed, life, angle) {
    for (let i = 0; i < n; i++) {
      const a = angle + (i - (n-1)*.5) * spread;
      sim.object('shot', e, kind === 'thorn' ? 11 : 15, life, a, {
        reef: kind, speed, damage: kind === 'ink' ? 12 : 8
      });
    }
  }

  // Freeze the radial shot pattern at lock-on. Preview and release both
  // use this formula, including the slower, offset second ring of ink.
  function radial(o) {
    if(o.reef==='thorn'){
      const n=o.caster.elite?10:6;
      return [[n,TAU/n,310,o.caster.elite?1.41:.94,o.angle]]
    }
    if(o.reef!=='ink')return [];
    const frenzy=o.frenzy ?? o.caster.hp<o.caster.maxHp*.5;
    const n=frenzy?12:9;
    const list=[[n,TAU/n,245,3.35,o.angle]];
    if(frenzy)list.push([n,TAU/n,150,3.35,o.angle+PI/n]);
    return list
  }

  function warning(sim, e, mode, target, r, delay, index = 0) {
    e.winding = true;
    const o = sim.object('warning', target, r, delay, e.angle, {
      reef: mode, caster: e, length: 0, index
    });
    if(!sim.legacyV8){
      e.windup=o;
      o.hitRadius=r+sim.player.r*.45;
      if(mode==='ink')o.frenzy=e.hp<e.maxHp*.5
    }
    if (!index) sim.emit('warning', o, {r, length: 0});
  }

  function octopus(sim, e) {
    const p = sim.player, frenzy = e.hp < e.maxHp*.5;
    switch (e.pattern++ % 3) {
      case 0: {
        // The middle strike locks onto the player's *current* position.
        // Subsequent strikes land to the sides, so the player can step in
        // towards the boss or retreat along the line through the two.
        const cross = e.angle + PI/2, offset = frenzy ? 178 : 218;
        const dx = cos(cross)*offset, dy = sin(cross)*offset;
        for (const i of [0, -1, 1]) {
          warning(sim, e, 'moonfall', {x:p.x+i*dx,y:p.y+i*dy},
            frenzy ? 123 : 112, i ? 1.13 : .9, i);
        }
        break;
      }
      case 1:
        warning(sim, e, 'ink', e, frenzy ? 219 : 194, .88);
        break;
      default:
        sim.telegraph(e, 'rush');
    }
  }

  function act(sim, e, dt) {
    // A reflected contact hit may have killed the attacker in updateEnemy.
    if (e.hp <= 0 || sim.state !== 'play') return true;
    const p = sim.player, d = distance(e, p), boss = e.species === 'octopus';
    const jelly = e.species === 'jelly';
    if (!e.cd) {
      const step=e.pattern%3;
      const range=sim.legacyV8 ? (step===0 ? 655 : 435) : step===0 ? BayBalance.threat.boss.moon
        : step===1 ? BayBalance.threat.boss.close : BayBalance.threat.boss.engage;
      if (boss && d < range) {
        octopus(sim, e);
        return true;
      }
      if (e.species === 'fish' && d < (e.elite ? 510 : 386) &&
          (e.elite || (e.id % 3 === 0 && d > 158))) {
        sim.telegraph(e, 'rush');
        return true;
      }
      if (e.species === 'urchin' && d < (e.elite ? 308 : 212)) {
        warning(sim, e, 'thorn', e, e.elite ? 159 : 107, .75);
        return true;
      }
      if (jelly && d < 510) {
        // Alternate a single direct shot and a two-way split.
        const count = e.pattern++ % 2 + 1;
        if(!sim.legacyV8){
          sim.telegraph(e,'shot',count);
          return true;
        }
        volley(sim, e, 'bubble', count, .34, 242, 3.5, e.angle);
        e.cd = 2.5 + sim.random()*.6;
        e.rest = .35;
        return true;
      }
    }
    const contact=BayThreat.contactDistance(p,e);
    const stop = boss && !sim.legacyV8 ? contact+BayBalance.threat.boss.standOff : jelly ? 251 : contact*.81;
    const speed = sim.awareness&&e.roam ? BayAwareness.chase(e,d) :
      e.speed + unit((d - 560)/580)*(boss ? 330 : 152);
    const step = min(max(0, d-stop), speed*dt);
    const sway = jelly ? .45*sin(e.id + sim.time*2) : e.species === 'fish' ? .19*sin(e.id + sim.time*4) : 0;
    e.x += cos(e.angle+sway)*step;
    e.y += sin(e.angle+sway)*step;
    return true;
  }

  function stepObject(sim, o, dt) {
    const p = sim.player;
    if (o.type === 'reefSplash') return;
    if (o.type === 'shot') {
      o.x += cos(o.angle)*o.speed*dt;
      o.y += sin(o.angle)*o.speed*dt;
      if (distance(o,p) < p.r*.76 + o.r) {
        sim.hurt(o.damage,o);
        o.life = 0;
      } else if (o.x < -25 || o.x > sim.width+25 || o.y < -25 || o.y > sim.height+25) {
        o.life = 0;
      }
      return;
    }
    const e = o.caster;
    if (e.hp <= 0) { o.life = 0; return; }
    if (e.freeze > 0) { o.life += dt; return; }
    if (o.life > 0) return;
    const frenzy = e.hp < e.maxHp*.5;
    if (o.reef !== 'moonfall' || o.index === 1) {
      e.winding = false;
      if(!sim.legacyV8)e.windup=null;
      e.rest = .58;
      e.cd = o.reef === 'thorn' ? 3.65 : frenzy ? 1.55 : 2.1;
      if(!sim.legacyV8 && e.type==='boss'){
        const boss=BayBalance.threat.boss;
        e.rest=boss.recovery;
        e.cd=frenzy?boss.frenzy:boss.cycle;
      }
    }
    if(o.reef!=='thorn'&&!o.index)sim.emit('break',o,{r:o.r});
    for(const burst of radial(o))volley(sim,o,o.reef,...burst);
    sim.object('reefSplash', o, o.r, .37, o.angle, {reef:o.reef});
    if (distance(o,p) < (o.hitRadius ?? o.r + p.r*.45)) sim.hurt(o.reef === 'thorn' ? 10 : 21, o);
  }

  // The map and decorations use the same world projection as the first stage.
  // Store feet rather than the sprite centre to allow depth sorting with actors.
  const props = [
    [83,20,354,461],[528,39,460,445],[1116,75,286,375],
    [47,586,436,349],[574,551,343,404],[1036,588,449,333]
  ];
  const asDecor=([prop,x,y,w])=>({prop,x,y,w,h:w*props[prop][3]/props[prop][2]});
  const decor = [
    [1,255,361,192],[2,337,399,78],[5,540,211,131],
    [0,584,462,138],[3,524,489,101],[4,656,1015,88],[5,319,975,151],
    [1,397,1455,209],[2,524,1472,72],[3,811,1594,137],[4,166,1333,69],
    [5,949,1196,158],[0,1053,1215,149],[3,1089,263,127],
    [5,1342,1690,214],[4,1201,899,54],[1,1498,524,144],[2,1411,537,61],
    [3,1737,1449,106],[5,1861,257,166],[4,1957,661,79],
    [0,2185,1072,151],[1,2343,1096,175],[3,2172,326,112],[5,2129,1599,150],
    [1,2712,1574,236],[2,2597,1627,94],[4,2766,244,78],
    [0,2958,459,133],[5,2863,492,150],[4,2940,1357,92],
    [1,2466,702,133],[3,2663,1167,117],[2,3027,927,77],[5,2987,903,130]
  ].map(asDecor);
  const fullReef=decor.concat([
    [1,221,2343,249],[3,362,2385,142],[4,673,1831,71],[5,859,2495,207],
    [2,973,2507,67],[0,1166,1966,127],[1,1378,2546,160],[4,1635,1891,92],
    [5,1855,2268,188],[3,1979,2316,133],[0,2244,2431,158],[1,2746,2479,213],
    [2,2871,2474,75],[3,2841,1869,86],[4,3021,2019,92],
    [0,3594,309,154],[3,3773,1148,113],[5,3924,308,230],[2,4041,324,70],
    [1,4411,679,244],[0,4541,718,135],[4,4217,1002,78],[5,3560,1742,215],
    [3,3726,1730,133],[2,3839,2327,78],[1,3838,2054,198],[0,4011,1521,151],
    [4,3950,1716,87],[0,4219,2444,145],[1,4518,1757,164],[3,4457,2422,147]
  ].map(asDecor));
  const lamps = [[751,63],[2449,74],[121,708],[2327,1677]];
  const reefLamps = [[751,63],[2449,74],[121,716],[2327,2548]];
  const shoal = [[0,1040],[360,947],[604,905],[880,887],[1175,904],
    [1414,809],[1570,706],[1862,632],[2169,576],[2325,443],[2477,344],[2773,187]];

  // Moonlit falloff stays attached to the camera. Precompute it once so
  // scroll and shake only need a small stretch-blit, even on mobile.
  function moonlight() {
    const light=BayDraw.canvas(512,288),c=light.getContext('2d');
    const g=c.createRadialGradient(256,140,37,256,140,296);
    g.addColorStop(0,'#172d7a24');
    g.addColorStop(.61,'#12266b49');
    g.addColorStop(1,'#10165593');
    c.fillStyle=g;c.fillRect(0,0,512,288);
    return light;
  }

  // Use the lamp's hue even at the transparent stop, avoiding a grey rim
  // against the bright tide pools.
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }

  function floor(stage,t) {
    const c=stage.c, {star}=BayDraw;
    const hw=stage.halfW??880,hh=stage.halfH??495;
    const inView=(x,y,pad=60)=>abs(x-stage.x)<hw+pad && abs(y-stage.y)<hh+pad;
    stage.t=t;
    const sites=stage.vast?(stage.reefSites??=stage.outdoors(fullReef,asDecor,true)):stage.expanded?fullReef:decor;
    if(globalThis.BayScenery)BayScenery.draw(stage,t,2,sites);
    else c.drawImage(stage.a.reef,-10,-6,stage.width+20,stage.height+12);
    stage.moonlight ??= moonlight();
    const w=hw+44,h=hh+26;
    c.drawImage(stage.moonlight,stage.x-w,stage.y-h,w*2,h*2);
    stage.visible=sites.filter(o=>inView(o.x,o.y-o.h*.5,16+max(o.h,o.w)*.5));
    for (const [x,y] of stage.expanded?reefLamps:lamps) {
      const lx=x+(stage.offset?.x||0),ly=y+(stage.offset?.y||0);
      if(inView(lx,ly,145))glow(c,lx,ly,135+9*sin(t*3+x),'#ffd674ad');
    }
    for(const {prop,x,y,w} of stage.visible) {
      if(prop===4)continue;
      stage.gear.ground(prop===0?x-w*.11:x,y,w*(prop===0?.53:.85));
      if(prop===0||prop===2)glow(c,x+w*.13,y,w*(1.32+.06*cos(x+4*t)),'#ffbd639e');
    }

    // Restrict moving glints to the painted stream, tide line and lanterns.
    for(let i=0;i<136;i++){
      const phase=i*17.77+t*(1+(i%5)*.28), light=sin(phase);
      if(light<.38)continue;
      let x=3140+(i*37)%58,y=(i*71)%1800;
      if(i<110){
        const a=shoal[i%11], b=shoal[i%11+1], u=((i*41)%97)/97;
        x=a[0]+(b[0]-a[0])*u+8*cos(phase*.73);
        y=a[1]+(b[1]-a[1])*u+((i*103)%131-67)+6*sin(phase);
      }
      if(stage.vast){x+=stage.offset.x;y+=stage.offset.y}
      if(!inView(x,y))continue;
      const s=(light-.38)*(i%4===0?15:8);
      star(c,x,y,s,'#eefeffec');
      if(i%4===0)star(c,x+11,y+3,s*.48,'#e1ffffba');
    }
  }

  function decorate(stage,o,p,enemies) {
    const {c,t}=stage, {prop,x,y,w,h}=o, {star}=BayDraw;
    const occludes=u=>abs(u.x-x)<w*.46+u.r && u.y<=y && u.y>y-h-u.r;
    c.save();
    const jelly=prop===4;
    if(occludes(p)||stage.lure&&occludes(stage.lure)||enemies.some(occludes))c.globalAlpha=.13;
    else if(jelly)c.globalAlpha=.79;
    c.translate(x,y+h*.045);
    if(jelly){
      c.translate(12*cos(t+y),12*sin(t*1.65+x));
      c.rotate(.10*sin(t*1.8+x));
      glow(c,0,-h*.66,w*1.1,'#bcffffbf');
    }
    c.drawImage(stage.a.reefProps,...props[prop],-w*.5,-h,w,h);
    if(prop===0 || prop===2){
      const l=prop===0?w*.27:0, light=sin(t*3.5+x);
      glow(c,l,-h*.43,w*(.71+light*.04),'#ffcd5178');
      glow(c,l,-h*.43,w*.24,'#fff9aac8');
      for(let j=0;j<4;j++){
        const f=(j*.25+t*.32+x)%1;
        star(c,l+sin(j*6.78+t)*w*.22,-h*(.44+.76*f),sin(PI*f)*4,'#fff8a4');
      }
    }else if(prop===3)star(c,w*.04,-h*.46,6+5*sin(t*3+x));
    c.restore();
  }

  const frames=[
    [38,60,303,272],[392,53,306,275],[758,66,293,261],
    [36,392,291,281],[374,385,321,287],[758,393,290,275],
    [36,735,288,268],[373,716,332,296],[767,739,281,265],
    [13,1049,327,359],[353,1042,364,376],[737,1053,326,354]
  ];
  const rows={fish:0,jelly:1,urchin:2,octopus:3};
  const widths=[2.77,2.88,2.59,2.76];

  // Cache highlights lazily when this map is first visited. The atlas stays
  // untouched. Compositing a tint works when playing directly from file://.
  function flashFrame(paint,f) {
    paint.reefFlash ??= [];
    if(!paint.reefFlash[f]){
      const [sx,sy,w,h]=frames[f], sprite=BayDraw.canvas(w,h);
      const c=sprite.getContext('2d');
      c.drawImage(paint.a.deep,sx,sy,w,h,0,0,w,h);
      c.globalCompositeOperation='source-atop';
      c.fillStyle='#fffac9d0';c.fillRect(0,0,w,h);
      paint.reefFlash[f]=sprite;
    }
    return paint.reefFlash[f];
  }

  function foe(paint,e,dead=0) {
    const {c,t}=paint,{star,ellipse,poly}=BayDraw;
    const row=rows[e.species],boss=row===3, frozen=e.freeze>0;
    if(!dead && (abs(e.x-paint.stage.x)>910+e.r*2 || abs(e.y-paint.stage.y)>515+e.r*2.7))return;
    const hit=dead || e.flash>.02 || e.stun>.23 || e.lift>0;
    const close=dead?0:paint.approach(e);
    const wind=e.winding || e.rush || (e.rest && row===1) || close>.44;
    const charge=e.windup&&!dead?unit(1-e.windup.life/e.windup.maxLife):0;
    const rest=dead?0:unit(e.rest/.44);
    const f=row*3+(hit?2:wind?1:0), rect=frames[f];
    const phase=e.id*3.74+(frozen?0:t*[5,3.66,7.2,3.42][row]);
    const w=e.r*widths[row]*(1+(row===2?.15:0)*charge);
    const h=w*rect[3]/rect[2];
    const jump=dead?0:(e.flash?sin(PI*unit(e.flash/.12))*12:
      row===1?8+sin(phase)*7:row===0?7+sin(phase)*5:abs(sin(phase))*(boss?4:6));
    const by=e.y+e.r*.88-h-jump-10;
    if(!dead&&!e.lift)paint.gear.ground(e.x,e.y+e.r*.8,e.r*2.39,jump);
    c.save();
    c.translate(e.x,e.y-jump);
    if(!dead && (e.elite||boss)){
      const rage=boss&&e.hp<e.maxHp*.5;
      glow(c,0,-e.r*.37,w*.79,rage?'#ff3854ac':'#ffe164c9');
      if(rage){
        for(let j=0;j<6;j++){
          const a=t*1.7+j*TAU/6;
          star(c,cos(a)*w*.49,sin(a)*h*.43-h*.2,7,'#fff1a8');
        }
      }
    }
    const sy=1+(boss&&e.windup?.reef ? .09 : -.13)*charge+(row===1?.12:-.10)*rest-.10*sin(PI*close);
    c.translate(0,e.r*.90*(1-sy));
    c.scale((e.dir===1?-1:1)/Math.sqrt(sy),sy);
    c.rotate(dead?dead*1.5:frozen?0:e.winding?(boss?.06:-.10)*charge:e.rush?-.19:
      row===2?.15*sin(phase):.05*sin(phase)-.13*close);
    if(row===0 && !hit)glow(c,-w*.4,e.r*.9-h*.8,w*.27,'#ffd24aab');
    c.drawImage(paint.a.deep,...rect,-w*.5,e.r*.9-h,w,h);
    if(!dead && paint.flash && e.flash>.043){
      c.save();c.globalAlpha*=paint.flash*unit((e.flash-.043)/.049);
      c.drawImage(flashFrame(paint,f),-w*.5,e.r*.9-h,w,h);c.restore()
    }
    if(e.captain&&!dead&&globalThis.BayCrests)BayCrests.draw(c,e,w,h);
    if(!dead && frozen){
      const s=w*.49;
      poly(c,[-s*.94,0,-s*.76,-s*1.15,-s*.21,-s*1.59,s*.46,-s*1.4,
        s*.94,-s*.51,s*.66,s*.48,-s*.53,s*.48],'#8ce8ff80','#dcffff',3);
      star(c,-s*.63,-s,11,'#fff');
    }
    if(!dead && (frozen||e.slow>0))ellipse(c,0,e.r*.78,e.r*1.14,e.r*.26,'#6cf5ffb0');
    c.restore();
    if(dead||boss||e.captain)return;
    if(e.elite || e.hp<e.maxHp) {
      const width=e.elite?88:54;
      c.fillStyle='#431b40';c.beginPath();c.roundRect(e.x-width/2-2,by-5,width+4,10,5);c.fill();
      c.fillStyle=e.elite?'#ffbc10':'#ff6851';c.beginPath();
      c.roundRect(e.x-width/2,by-3,width*unit(e.hp/e.maxHp),6,3);c.fill();
      if(e.elite)star(c,e.x-width/2-4,by,10,'#ffef55');
    }
    if(e.stun>.21)for(let i=0;i<3;i++){
      const a=t*8+i*TAU/3;
      star(c,e.x+cos(a)*27,by-11+sin(a)*6,8,'#fff137');
    }
  }

  function ring(c,r,color,width){
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  }

  function object(paint,o) {
    if(!o.reef)return false;
    const {c}=paint,{ellipse,poly,star}=BayDraw;
    const r=o.r,t=unit(1-o.life/o.maxLife);
    const thorn=o.reef==='thorn';
    const tint=thorn?'#f44021':'#b11064';
    c.save();c.translate(o.x,o.y);
    if(o.type==='reefSplash'){
      c.globalAlpha=1-t;
      ring(c,r*(.91+t*.26),'#ffd477',11*(1-t)+1);
      ring(c,r*(.7+t*.51),tint,6);
      const count=thorn?6:11;
      for(let j=0;j<count;j++){
        c.rotate(TAU/count);
        const h=r*(1.08+t*.28);
        star(c,h,0,16*(1-t),'#fff5bf');
      }
    }else if(o.type==='shot'){
      c.rotate(o.angle);
      if(thorn){
        poly(c,[-17,-8,21,0,-17,8,-11,0],'#ff7c3b','#6d2038',3);
        poly(c,[-14,-5,12,0,-11,-1],'#fff2a1');
      }else{
        const ink=o.reef==='ink';
        ellipse(c,-18,0,20,9,'#e338897e');ellipse(c,-39,0,4,3,'#ff9bdb');
        ellipse(c,0,0,r+3,r+3,'#541448');
        const g=c.createRadialGradient(-4,-5,0,0,0,r);
        g.addColorStop(0,'#ffecf1');g.addColorStop(.48,ink?'#bb1b72':'#ff7291');
        g.addColorStop(.82,ink?'#731769':'#da1654');g.addColorStop(1,'#ffd386');
        ellipse(c,0,0,r,r,g);
        star(c,-5,-5,4,'#fffae8');
      }
    }
    c.restore();
    return true;
  }

  globalThis.BayReef = {spawn, act, stepObject, radial, floor, decorate, foe, object};
})();

