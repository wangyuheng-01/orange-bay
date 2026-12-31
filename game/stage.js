(() => {
  'use strict';
  const {abs,cos,sin,min,max}=Math;
  const {star,ellipse}=BayDraw;
  const crop=[[49,30,422,448],[627,50,303,420],[1056,82,444,362],[60,600,409,354],[547,538,441,459],[1078,589,390,370]];
  // Each decoration sits on a ground point. Objects fade if they would occlude combat.
  const scatter=[
    [0,258,365,250],[0,495,246,238],[2,378,373,105],[5,208,415,105],
    [0,1026,558,254],[2,914,580,120],[5,1090,599,92],[1,645,713,109],
    [2,394,978,97],[0,270,1150,273],[5,369,1183,107],[0,438,1550,321],
    [0,168,1665,282],[2,638,1706,144],[0,792,1344,243],[2,881,1360,124],
    [1,1170,581,80],[2,1288,212,104],[0,1690,294,246],[5,1591,314,92],
    [2,1457,1471,125],[0,1241,1720,292],[5,1318,1740,102],[0,1797,1599,275],
    [2,1904,1615,118],[2,1541,491,90],[0,2344,674,265],[2,2228,704,94],
    [2,2491,284,110],[1,2470,894,96],[3,2334,1324,139],[2,2140,1403,110],
    [0,2545,1720,229],[2,2481,1732,120],[4,2832,424,255],[3,3043,278,161],
    [3,2959,802,125],[4,2820,1235,257],[5,2762,1265,92],[3,3017,1575,185],
    [2,2671,1418,109]
  ];
  // East: a long sandbank across the tidal channel. South: a second grove
  // and an open ford. Leave the centre of each optional hunt unobstructed.
  const reaches=[
    [3,3330,244,156],[4,3711,375,221],[3,3730,395,90],[3,4158,317,148],
    [4,4471,714,219],[5,4409,750,91],[1,3837,1064,89],[3,3514,1172,112],
    [3,4532,1501,189],[2,4014,1630,119],[4,3977,1612,266],[0,3848,1912,174],
    [3,4544,2010,166],[3,3490,2286,175],[4,3926,2496,218],[5,4054,2510,102],
    [3,4421,2502,118],[3,3146,2311,139],[2,2712,2480,128],
    [0,254,2180,221],[2,361,2220,121],[1,579,1848,103],[2,573,2406,124],
    [0,968,2499,232],[5,1055,2508,92],[2,1220,1948,106],[1,1723,2351,105],
    [0,2038,2191,261],[5,1931,2200,113],[0,2182,2366,260],[2,2293,2408,113],
    [1,2788,1884,101],[3,2896,2414,139]
  ];
  const decorate=([prop,x,y,w])=>({prop,x,y,w,h:w*crop[prop][3]/crop[prop][2]});
  function mapSites(c,sim,x,y,k){
    const visit=(o,draw)=>{
      const at=sim.awareness?BayHuntFx.locate(sim,o):o;
      c.save();c.translate(x+at.x*k,y+at.y*k);
      if(sim.vast)c.scale(o.tier?.61:.55,o.tier?.61:.55);
      if(o.done)c.globalAlpha*=.23;
      draw(o);
      c.restore()
    };
    for(const o of sim.shrines||[])visit(o,site=>{
      ellipse(c,0,0,6.1,6.1,'#41212e');
      if(site.type==='spring'){
        BayDraw.path(c,'M0 -5 Q8 4 0 4 Q-8 4 0 -5','#18d7d2','#eefffc',1.3)
      }else{
        BayDraw.poly(c,[0,-5,4,0,0,5,-4,0],'#a076ff','#ffe8fe',1.2);
        ellipse(c,0,0,1.4,1.4,'#fff8ce')
      }
    });
    for(const o of sim.camps||[])visit(o,site=>{
      const strong=site.tier===2;
      if(site.active){
        const r=10+1.8*sin(sim.time*7);
        ellipse(c,0,0,r,r,'#f0312d38','#ffded5',1.4)
      }
      const pts=[-7,-3,0,-7,7,-3,7,4,0,9,-7,4];
      BayDraw.poly(c,pts,site.active?'#c62321':strong?'#703532':'#174454','#351e23',3.7);
      BayDraw.poly(c,pts,null,site.active?'#ff8962':strong?'#ffc75c':'#fff1b6',1.5);
      c.fillStyle='#ffffda';
      if(!strong)c.fillRect(-1.2,-3,2.4,8);
      else for(const d of [-3,1])c.fillRect(d,-3,2,8);
    })
  }
  // The field of view affects rendering only. All presets share the same
  // 1600 x 900 canvas and input ray, including in letterboxed touch mode.
  const coastSight=Object.freeze({near:10/11,wide:.57,far:.50});
  const sights=Object.freeze({near:10/11,wide:.72,far:.625});
  class BayStage{
    constructor(c,a,gear){
      this.c=c;this.a=a;this.gear=gear;
      this.sight='wide';
      this.orchard=scatter.map(decorate);
      this.fullCoast=this.orchard.concat(reaches.map(decorate));
      this.reset()
    }
    get halfW(){return 800/this.zoom}
    get halfH(){return 450/this.zoom}
    setSight(sight,sim){
      this.sight=Object.hasOwn(sights,sight)?sight:'wide';
      // Never displace a locked duel, even if its pause menu changes the preference.
      if(!sim?.roam||sim.trial)return;
      this.denZoom=0;
      this.frameShore(sim)
    }
    frameShore(sim){
      this.roaming=!!sim?.roam&&!sim.trial;
      this.zoom=this.baseZoom=(sim?.tides?coastSight:sights)[this.roaming?this.sight:'near'];
      // Keep feet above the skill strip and heads clear of the life meter.
      // The extra margin is water only: no change to the world or its bounds.
      this.padX=this.halfW-(this.roaming?max(0,135/this.zoom-115):0);
      this.padY=this.halfH-(this.roaming?max(0,215/this.zoom-150):0);
      if(this.roaming){
        this.x=max(this.padX,min(this.width-this.padX,sim.player.x));
        this.y=max(this.padY,min(this.height-this.padY,sim.player.y))
      }
    }
    reset(sim){
      this.vast=!!sim?.vast&&!sim.trial;
      this.explore=!!sim?.explore&&this.vast;this.denZoom=0;this.lure=null;
      this.x=this.vast?sim.player.x:1600;this.y=this.vast?sim.player.y:900;this.visible=[];
      this.offset=this.vast?BayOutposts.offset:{x:0,y:0};
      this.reefSites=null;
      this.reserved=this.explore?sim.explore.sites.flatMap(o=>[o,...(o.target?[o.target]:[])]):[];
      if(sim?.letter)this.reserved.push(sim.letter,...sim.letter.lamps);
      this.clearings=this.vast?[...sim.props,...sim.camps,...sim.shrines].map(o=>[o.x,o.y]).concat(BayOutposts.clearings):[];
      this.width=sim?.width||3200;this.height=sim?.height||1800;
      this.expanded=this.width>3200;
      this.frameShore(sim);
      if(sim?.traces)this.reserved.push(...sim.traces.sites);
      if(sim?.tides)this.reserved.push(...sim.tides.boats);
      this.decor=this.vast&&sim.stage===1?this.outdoors(this.fullCoast,decorate,false):this.expanded?this.fullCoast:this.orchard;
      if(sim?.islet&&!sim.trial)this.decor=this.decor.filter(o=>!BayMaple.flowing(o,85)&&o.prop!==1&&o.prop!==5&&
        !sim.props.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<195))
    }
    outdoors(sites,make,night){
      const dx=this.offset.x,dy=this.offset.y;
      const inner=sites.map(o=>({...o,x:o.x+dx,y:o.y+dy}));
      // Preserve every tree and lamp in the inner bay. Distinct groves on
      // the rim share the painted shore mask. Only feet count for sorting.
      const {width,height}=this;
      let state=night?237101:23164;
      const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
      const from=list=>list[Math.floor(roll()*list.length)];
      const shore=(x,y)=>globalThis.BayScenery?.kindAt?.(x,y,night?2:1)||'land';
      const occupied=(x,y,w)=>this.clearings.some(([X,Y])=>
        abs(x-X)<w*.57+158&&y>Y-133&&y<Y+124+w*.91);
      const place=(x,y,prop,w)=>{
        if(x<50||x>width-55||y<95||y>height-40)return;
        if(x>dx-45&&x<width-dx+45&&y>dy-45&&y<height-dy+45)return;
        if(occupied(x,y,w)||inner.some(o=>abs(x-o.x)<(w+o.w)*.37&&abs(y-o.y)<(w+o.w)*.27))return;
        inner.push(make([prop,Math.round(x),Math.round(y),Math.round(w)]));
      };
      for(let row=0;row<14;row++)for(let col=0;col<23;col++){
        const x=(col+.16+.66*roll())*width/23,y=(row+.31+.6*roll())*height/14;
        if(x>dx&&x<width-dx&&y>dy&&y<height-dy)continue;
        const ground=shore(x,y),sand=ground==='sand',water=ground==='water';
        if(water&&(!night||roll()<.58)||roll()<.21)continue;
        const kinds=night?(water?[4]:sand?[0,3,5,2]:[0,1,1,3,5,2]):
          sand?[3,3,4,5]:[0,0,0,1,2,5];
        const prop=from(kinds);
        const large=night?(prop===1||prop===5):prop===0||prop===4;
        const w=(large?192:night&&prop===0?131:82)*(1+roll()*.47);
        place(x,y,prop,w);
        if(!water&&roll()<.64){
          const sx=x+(roll()>.5?1:-1)*(.54*w+47),sy=y+23+roll()*42;
          if(shore(sx,sy)===ground)place(sx,sy,from(night?[2,3]:sand?[3,5]:[2,5]),64+44*roll())
        }
      }
      // Keep foliage (including the inner orchard) off the playable footprint.
      return this.explore?inner.filter(o=>!this.reserved.some(p=>{
        const r=p.boat?(p.hard?376:200):p.venture?287:p.kind==='garden'?362:p.kind==='nest'?222:p.kind?185:112;
        return abs(o.x-p.x)<o.w*.45+r&&o.y>p.y-r&&o.y<p.y+r*.78+o.h*.94
      })):inner
    }
    follow(p,dt,boss){
      // Bias towards a distant boss without pulling the player out of view.
      const focus=(d,dead,cap)=>Math.sign(d)*min(cap,max(0,abs(d)-dead)*.59);
      const dx=boss?focus(boss.x-p.x,240,220):0,dy=boss?focus(boss.y-p.y,125,191):0;
      const ease=1-Math.exp(-13*dt);
      const tx=max(this.padX,min(this.width-this.padX,p.x+dx));
      const ty=max(this.padY,min(this.height-this.padY,p.y+dy));
      this.x+=(tx-this.x)*ease;this.y+=(ty-this.y)*ease;
      if(this.roaming)this.bound(p)
    }
    bound(p){
      // Bound drag even on blink. The offscreen-spawn test uses this same
      // maximum drift and the largest (far) viewport, independent of settings.
      const limit=(value,at,pad,size,shore)=>{
        const centre=max(pad,min(size-pad,at)),reach=pad-shore;
        // A blink can reach the boundary before smoothing catches up.
        // Preserve the reserved HUD space even on its first rendered frame.
        return max(pad,at-reach,centre-185,min(size-pad,at+reach,centre+185,value))
      };
      this.x=limit(this.x,p.x,this.padX,this.width,115);
      this.y=limit(this.y,p.y,this.padY,this.height,150)
    }
    toWorld(pos){return {x:this.x+(pos.x-800)/this.zoom,y:this.y+(pos.y-450)/this.zoom}}
    floor(t){
      const c=this.c;
      this.t=t;
      if(globalThis.BayScenery)BayScenery.draw(this,t,1,this.decor);
      else c.drawImage(this.a.coast,-10,-6,this.width+20,this.height+12);
      const w=this.halfW,h=this.halfH;
      this.visible=this.decor.filter(o=>abs(o.x-this.x)<w+32+o.w*.78&&o.y>this.y-h-35-o.h*.2&&o.y-o.h<this.y+h+24);
      for(const o of this.visible){
        const large=o.prop===0||o.prop===4;
        if(large){
          c.save();c.translate(o.x+o.w*.18,o.y+3);c.rotate(.09);
          c.globalAlpha=.69;
          c.drawImage(this.gear.shadow,-o.w*.56,-o.h*.17,o.w*1.24,o.h*.44);c.restore()
        }
        this.gear.ground(o.x,o.y-1,o.w*(large?.37:o.prop===1?.45:.92))
      }
      for(let j=0;j<100;j++){
        const a=j*37.7+t*(1+j%3*.2),s=sin(a*1.9);
        if(s<.45)continue;
        const x=this.offset.x+(j<17?3130+j*69%87:90+j*947%3010),y=this.offset.y+90+j*151%1650;
        if(abs(x-this.x)>w+40||abs(y-this.y)>h+25)continue;
        star(c,x+cos(a)*8,y+sin(a*.6)*13,(s-.45)*(j<17?14:7),'#fffdddce')
      }
    }
    // The canopy is painted once at a lower resolution and projected onto the
    // ground. It never darkens the actors, combat markings or HUD.
    lightMask(night){
      const cv=BayDraw.canvas(620,372),c=cv.getContext('2d');
      const g=c.createRadialGradient(310,186,49,310,186,338);
      g.addColorStop(0,night?'#36f7ea00':'#ffec8d00');
      g.addColorStop(.53,night?'#06286600':'#7f843904');
      g.addColorStop(.84,night?'#11175133':'#1b5b503b');
      g.addColorStop(1,night?'#090a3757':'#0f443963');
      c.fillStyle=g;c.fillRect(0,0,620,372);
      c.globalAlpha=night?.075:.096;
      for(let j=0;j<17;j++){
        const x=(j*271)%737-70,w=15+(j*13)%55;
        const shaft=c.createLinearGradient(x,0,x-92,232+(j*113)%190);
        shaft.addColorStop(0,night?'#44c9ff':'#fff8b4');
        shaft.addColorStop(1,night?'#64e4ff00':'#fff1a100');
        BayDraw.poly(c,[x,0,x+w,0,x+w-151,372,x-248,372],shaft)
      }
      return cv
    }
    air(t,level,p){
      const night=level===2,c=this.c;
      const mask=night?(this.reefLight??=this.lightMask(true)):(this.sunlight??=this.lightMask(false));
      const dx=(this.width/2-this.x)*(this.vast?.016:this.expanded?.037:.053)+18*sin(t*.26);
      const dy=(this.height/2-this.y)*(this.vast?.025:this.expanded?.047:.06)+13*cos(t*.19);
      const scale=max(1,this.halfW/880);
      c.drawImage(mask,this.x-972*scale+dx,this.y-584*scale+dy,1944*scale,1168*scale);
      // Slow drift at two depths. No gameplay or particle RNG consumed.
      c.save();
      for(let i=0;i<34;i++){
        const layer=i%3?.27:.71,a=t*(.61+layer*.36)+i*7.3;
        const x=this.x+((i*313%1872)-933)*scale+dx*layer*1.8+cos(a)*24;
        const y=this.y+((i*781%1043)-522)*scale+dy*layer*1.3+sin(a*.71)*32;
        if(abs(p.x-x)<205&&abs(p.y-y)<168)continue;
        const size=(1.35+sin(i*7.5))*(.71+layer),sway=sin(a*1.27);
        c.globalAlpha=(.36+.32*sway)*(.7+layer*.36);
        if(night){
          ellipse(c,x,y,size*2.6,size*2.6,'#44ffff36');
          ellipse(c,x,y,size,size,'#bafff7')
        }else{
          c.save();c.translate(x,y);c.rotate(a*.68);
          ellipse(c,0,0,size,size*2.3,'#fff7c8');
          ellipse(c,0,size*.3,size*.56,size*1.8,'#ffdd7a');c.restore()
        }
      }
      c.restore()
    }
    decorate(o,player,enemies){
      const c=this.c;
      const occludes=u=>abs(u.x-o.x)<o.w*.5+u.r&&u.y<=o.y&&u.y>o.y-o.h-u.r;
      c.save();
      if(occludes(player)||this.lure&&occludes(this.lure))c.globalAlpha=.105;
      else if(enemies.some(occludes))c.globalAlpha=.15;
      // Only tops sway. The base remains fixed on the terrain.
      const dx=o.prop===1?-.35:-.5;
      c.translate(o.x,o.y+o.h*.03);
      if(o.prop===0||o.prop===2)c.rotate(.016*sin(this.t*1.7+o.x));
      c.drawImage(this.a.props,...crop[o.prop],o.w*dx,-o.h,o.w,o.h);
      c.restore()
    }
    map(ui,sim) {
      const c=this.c,w=this.expanded?214:196,h=Math.round(w*sim.height/sim.width),x=this.expanded?24:30,y=865-h;
      c.save();
      if(sim.player.y-this.y>300&&sim.player.x-this.x<-550)c.globalAlpha=.28;
      ui.frame(x-5,y-5,w+10,h+10,24,'#004850',true);
      c.save();ui.box(x,y,w,h,sim.vast?10:19);c.clip();
      const atlas=this.scenery?.level===sim.stage?(this.scenery.thumb||this.scenery.backdrop):sim.stage===2?this.a.reef:this.a.coast;
      c.drawImage(atlas,x,y,w,h);
      ui.box(x,y,w,h,sim.vast?10:19,'#0a473559');
      const k=w/sim.width;
      if(sim.regions&&globalThis.BayRegionFX)BayRegionFX.map(c,sim,x,y,k);
      if(sim.islet)BayMapleFX.map(c,x,y,k);
      ui.box(x+(this.x-this.halfW)*k,y+(this.y-this.halfH)*k,2*this.halfW*k,2*this.halfH*k,3,'#ffffed2e','#fff6da',1.6);
      for(const e of sim.enemies){
        const roaming=sim.awareness&&!sim.trial;
        if(e.neutral||roaming&&e.huntId)continue;
        const boss=e.type==='boss',r=boss?7:(e.elite?4.8:2.8)*(sim.vast?.73:1);
        const xx=x+e.x*k,yy=y+e.y*k;
        ellipse(c,xx,yy,r+1,r+1,boss?'#440036':'#712312');
        ellipse(c,xx,yy,r,r,boss?'#bf38fc':roaming&&!e.aggro?'#efbc62':e.elite?'#ffab16':'#f74b31');
        if(boss)star(c,xx,yy,5)
      }
      for(const o of sim.props){
        if(sim.tides&&!o.active&&Math.hypot(sim.player.x-o.x,sim.player.y-o.y)>1380)continue;
        c.save();c.translate(x+o.x*k,y+o.y*k);
        if(sim.vast)c.scale(.55,.55);
        if(o.cd&&!o.active)c.globalAlpha*=.45;
        ellipse(c,0,0,6.6,6.6,'#442618');
        ellipse(c,0,0,5.5,5.5,o.type==='stall'?'#ff882c':o.type==='bell'?'#ffce39':'#048dc6');
        if(o.type==='stall'){
          c.fillStyle='white';c.fillRect(-3.6,-1.2,7.2,2.4);c.fillRect(-1.2,-3.6,2.4,7.2)
        }else if(o.type==='bell')star(c,0,0,4,'#764214');
        else{ellipse(c,0,0,3.6,3.6,'#baffff');ellipse(c,0,0,1.9,1.9,'#094d6b')}
        c.restore()
      }
      mapSites(c,sim,x,y,k);
      if(this.explore)for(const o of sim.explore.sites)if(o.seen&&!o.done){
        const xx=x+o.x*k,yy=y+o.y*k;
        ellipse(c,xx,yy,4.1,4.1,'#162237');
        ellipse(c,xx,yy,2.9,2.9,o.kind==='nest'?'#ff7157':o.kind==='garden'?'#66ffec':'#ffda54')
      }
      if(sim.encounter?.offer)BayEventFx.map(c,sim,x,y,k);
      // Keep the player's true position and entire outline at clipped corners.
      c.restore();
      const px=x+sim.player.x*k,py=y+sim.player.y*k;
      c.translate(px,py);if(sim.vast)c.scale(.71,.71);
      ellipse(c,0,0,7.6,7.6,'#113b3b');ellipse(c,0,0,6.3,6.3,'#fffbde');
      ellipse(c,0,0,4.5,4.5,'#12d8e6');c.restore()
    }
  }
  globalThis.BayStage=BayStage;
})();


