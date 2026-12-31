// 破潮 · 链锚。判定和锚心沿用固定步轨迹。两层绘制都只读，不保存回放外的运动数据。
(() => {
  'use strict';
  const {sin,cos,PI,hypot,atan2,max,min}=Math,tau=2*PI;
  const ink='#171c32',dark='#29213b',gold='#f6b452',sun='#fff2ab',white='#fffde8',foam='#bcfff9';
  const unit=x=>max(0,min(1,x));
  const ease=x=>x*x*(3-2*x);
  function shade(c,x1,y1,x2,y2,...col){
    const a=c.createLinearGradient(x1,y1,x2,y2);
    col.forEach((s,i)=>a.addColorStop(i/(col.length-1),s));
    return a
  }
  function arc(c,r,from,span,col,w){
    c.beginPath();c.arc(0,0,r,from,from+span);c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  function rivet(c,x,y,r){
    const {ellipse}=BayDraw;
    ellipse(c,x,y,r+1,r+1,ink);
    ellipse(c,x,y,r,r,'#924423');
    ellipse(c,x-.3,y-.66,r*.82,r*.8,gold);
    ellipse(c,x-r*.24,y-r*.43,r*.5,r*.4,white)
  }
  // Dry brush chatter fixed to the weapon. Regenerating noise every frame
  // would glitter in a slow-motion exchange.
  let scuff;
  function patina(c,mask){
    if(!scuff){
      const b=BayDraw.canvas(260,260),q=b.getContext('2d');
      q.translate(130,130);q.scale(2,2);q.rotate(-.32);
      for(let i=0;i<720;i++){
        const x=sin(i*31.4)*75,y=sin(i*23.304)*76;
        q.fillStyle=i%3?'#ded4a822':'#231e3840';
        q.fillRect(x,y,i%6+.8,.4+(i%4)*.16);
      }
      scuff=b
    }
    c.save();c.clip(new Path2D(mask));c.drawImage(scuff,-65,-65,130,130);c.restore()
  }
  // Compass rose set into the shaft. Light changes when the iron is hot.
  function compass(c,hot){
    const {poly,ellipse,star}=BayDraw;
    const col=hot?['#c63718','#ff972b','#fffaba']:['#104874','#1bbcbf','#b8fff2'];
    c.save();c.translate(0,2);
    for(const [r,tone] of [[16,ink],[14.6,'#93502c'],[13.2,gold],[11,ink],[9,col[0]]])ellipse(c,0,0,r,r,tone);
    for(let k=0;k<8;k++){
      c.rotate(PI*.25);const d=k%2?21:12;
      poly(c,[-4,0,0,-d,4,0],k%2?gold:sun,'#803f25',1.3);
      poly(c,[-4,0,0,-d,0,0],white)
    }
    ellipse(c,0,0,7.5,7.5,ink);
    poly(c,[-6,0,0,-7,6,0,0,7],col[1]);
    poly(c,[0,-7,6,0,-6,0],col[2]);
    poly(c,[0,7,0,-1,6,0],col[0]);star(c,-2,-3,2.7,white);c.restore()
  }
  // Broad dark back bevels, warm worn brass along the leading edge. Distinct
  // flukes keep the silhouette readable at combat scale and mid-rotation.
  function anchor(c,hot,returning,t,flash){
    const {poly,path,ellipse,star,glow}=BayDraw;
    const metal=shade(c,-28,-18,16,47,'#f7f1c0','#68adbc','#336580','#1e405a','#338393');
    const brass=shade(c,-2,-39,5,-19,sun,'#ffbe66','#a1461a','#f6a140','#fff1ac');
    const edge=hot?'#ffe387':'#8ecbd6',lit=returning?'#ffe685':hot?'#ff8b19':'#44d1d3';
    const spine='M-9 -46 L8 -46 L12 19 Q28 16 35 7 L29 6 L51 -20 L58 16 L50 12 Q41 43 15 46 L0 58 L-15 46 Q-41 43 -50 12 L-58 16 L-51 -20 L-29 6 L-35 7 Q-28 16 -12 19 Z';
    c.lineJoin='round';c.lineCap='round';
    if(hot){
      if(flash)glow(c,0,0,99,'#ffad0596');
      path(c,spine,null,'#e6751b',12);path(c,spine,null,'#ffe282',8.3)
    }
    c.save();c.translate(1.6,4.1);path(c,spine,'#462933',ink,3);c.restore();
    path(c,spine,metal,ink,3.2);
    path(c,'M-7 -42 L0 -43 L-1 34 L-10 26Z','#618ea1');
    path(c,'M-7 -41 L-4 -40 L-7 18 L-10 19Z','#c9e7e7');
    path(c,'M3 -36 L7 -42 L10 22 L4 23 Z','#18304b');
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      path(c,'M0 54 L14 42 Q40 35 49 9 Q32 31 13 33 L0 26Z','#243754');
      path(c,'M0 54 L12 42 Q39 35 47 13 Q39 36 15 45 Z',edge);
      path(c,'M10 19 Q33 17 39 0 L41 5 Q34 22 11 24 Z',edge);
      path(c,'M14 20 Q29 17 35 9 Q28 21 14 22 Z',white);
      path(c,'M8 27 Q23 30 36 20 L33 24 L35 23 Q28 30 15 31Z',lit);
      path(c,'M19 35 L25 32 M31 30 L35 27 M26 28 L33 24',null,'#e5f6cf',1.2);
      path(c,'M51 -18 L57 13 L48 8 L44 11 L38 6 L31 5Z','#84422e',ink,2.1);
      path(c,'M51 -18 L48 5 L34 5 Z','#f9c65d');
      path(c,'M51 -18 L55 10 L48 5Z','#dd742c');
      path(c,'M48 5 L40 5 L51 -18 Z',sun);
      path(c,'M43 -5 L46 -5 L51 -18 Z',white);
      path(c,'M48 10 L44 18 L38 12 L41 6Z',brass,ink,1.9);
      rivet(c,43,12,1.5);
      // Deepened central keel and hammered nicks.
      poly(c,[0,55,0,28,11,37],sign>0?'#a35330':gold);
      poly(c,[0,50,0,32,6,37],sign>0?gold:sun);
      for(let j=0;j<3;j++){
        const x=16+5*j,y=39-1.8*j;
        poly(c,[x,y,x+2,y-3,x+1,y],j%2?ink:edge)
      }
      c.restore()
    }
    patina(c,spine);
    path(c,'M-12 -37 L11 -37 L12 -31 L-13 -29Z','#a75525',ink,2);
    for(let j=0;j<3;j++){
      c.save();c.translate(0,j*4);
      path(c,'M-10 -21 L10 -27 L10 -23 L-10 -17Z',j===1?'#fe6332':'#ba3928','#68252b',1.4);
      path(c,'M-8 -20 L1 -23',null,'#ffa861',1.1);
      c.restore()
    }
    poly(c,[-32,-34,-27,-40,27,-40,32,-34,27,-26,-27,-26],brass,ink,3.2);
    poly(c,[-23,-36,23,-36,23,-31,-23,-31],'#243858');
    poly(c,[-22,-36,20,-36,20,-34,-20,-34],edge);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      poly(c,[19,-40,23,-41,23,-26,19,-26],sun,'#8a4a2b',1.4);rivet(c,27,-33,2.5);
      c.restore()
    }
    c.save();c.translate(0,-50);
    for(const [w,col] of [[11,ink],[7.5,'#b15e2b'],[5,gold]])arc(c,11,0,tau,col,w);
    arc(c,12,-2.9,2.5,sun,2.5);arc(c,9.5,.4,1.3,'#814324',1.5);c.restore();
    compass(c,hot);
    star(c,-50,-15,4.7,white);star(c,21,-38,3.7,white);
    if(hot){
      const pulse=1+.22*sin(t*17);
      for(const side of [-1,1])star(c,side*50,-16,9*pulse,sun);
      if(flash){glow(c,0,0,30,'#fff16ab5');star(c,0,0,12*pulse,white)}
    }
  }
  function chain(c,x,y,X,Y,k,mode,hot){
    const dx=X-x,dy=Y-y,len=hypot(dx,dy);
    const fling=mode==='return',cast=mode==='throw',bend=sin(k*PI);
    const dip=fling?-17-44*bend:cast?-23-16*(1-k):mode==='wind'?-21:16;
    const side=fling?17*bend:cast?-16*bend:0;
    const links=max(3,Math.ceil(hypot(len,dip*2)/12));
    // A hanging cable has a gravity term and a single travelling kink
    // moving from the struck end back to the crab.
    const point=u=>{
      const lift=u*(1-u)*4;
      const ripple=fling?sin(u*8+k*10)*bend*12:cast?sin(u*6-k*7)*10*bend:0;
      return [x+dx*u+lift*(side+ripple*.53),y+dy*u+lift*(dip+ripple)]
    };
    let pos=point(0);
    for(let j=0;j<links;j++){
      const next=point((j+1)/links);
      const ax=next[0]-pos[0],ay=next[1]-pos[1];
      c.save();c.translate((pos[0]+next[0])*.5,(pos[1]+next[1])*.5);c.rotate(atan2(ay,ax));
      const rx=max(5,hypot(ax,ay)*.5+1),ry=j%2?1.8:4.7;
      c.beginPath();c.ellipse(0,0,rx,ry,0,0,tau);
      c.strokeStyle=ink;c.lineWidth=6;c.stroke();
      c.strokeStyle=hot?gold:j%5===0?'#ed994b':'#6c8499';c.lineWidth=3;c.stroke();
      c.beginPath();c.ellipse(0,0,rx,ry,0,-2.9,-.16);
      c.lineWidth=1.3;c.strokeStyle=hot?white:j%5===0?sun:'#fff0cd';c.stroke();
      c.restore();pos=next
    }
  }
  // The bat's waypoint is the contact on the leading fluke, not the
  // painted hub. Ease the hub out behind it and let the iron tumble free.
  function hub(g,a){
    const r=g.trial.reflection;
    if(!r)return a;
    const d=55*(a.phase==='wind'?ease(a.u):1-ease(a.u));
    return {...a,x:a.x+d*cos(r.angle),y:a.y+d*sin(r.angle),h:a.h+.21*d}
  }
  // Sample the analytic trajectory rather than the last few rendered frames.
  // The warm wake keeps its length at 30 Hz and through hit stop.
  function trail(c,g,a){
    if(!['throw','return','wind'].includes(a.phase))return;
    const {poly,ellipse,star}=BayDraw,back=a.phase==='return';
    const r=g.trial.reflection,m=g.captains.tell;
    const life=back?min(g.time-r.hit,.19):a.phase==='wind'?min(g.time-r.at,.1):min(BayTrial.cfg.flight-m.life,.28);
    if(life<.01)return;
    const t={player:g.player,state:g.state,trial:g.trial,captains:m?{...g.captains,tell:{...m}}:g.captains};
    const points=[];
    for(let j=0;j<=14;j++){
      t.time=g.time-life*j/14;
      if(m)t.captains.tell.life=m.life+life*j/14;
      const q=hub(t,BayTrial.anchor(t));points.push([q.x,q.y-q.h])
    }
    const l=hypot(points[0][0]-points[14][0],points[0][1]-points[14][1]);
    const tone=a.hot||r?gold:'#5adbe1';
    c.save();c.globalAlpha*=unit(l/115);
    for(const d of [-1,1]){
      const strip=(h,w,color)=>{
        const pts=[];
        for(let j=0;j<=28;j++){
          const i=j>14?28-j:j,pt=points[i],q=i/14;
          const ds=points[max(i-1,0)],de=points[min(i+1,14)];
          const angle=atan2(de[1]-ds[1],de[0]-ds[0]);
          const s=d*(h*(1-.51*q)+(i===j?1:-1)*w*(1-q));
          pts.push(pt[0]-sin(angle)*s,pt[1]+cos(angle)*s)
        }
        poly(c,pts,color)
      };
      strip(19,31,tone+'74');strip(29,12,tone);strip(34,4,white);strip(46,1.3,foam);
      for(let j=1;j<=13;j+=2){
        const u=j/14,pt=points[j],off=sin(a.u*11+j*7.4);
        const x=pt[0]+12*off,y=pt[1]+d*(44+16*off);
        ellipse(c,x,y,1+(1-u)*5,2+(1-u)*2,white);
        if(j%3===1)star(c,x-3,y+6,7*(1-u),foam)
      }
    }
    c.restore()
  }
  function tackle(v,g,e,a,high){
    const c=v.c,t=g.time;
    const idle=!a,m=g.captains.tell;
    if(g.trial.stagger>.18)return;
    a=a?hub(g,a):BayTrial.idleAnchor(g);if(!a)return;
    // Until the general finishes his tow, leave the iron buried under the
    // spray. Then pull it up by the ring, rather than teleporting it back.
    const recovery=m?.mode==='ring'&&m.slide?ease(unit(((m.maxLife-m.life)/BayTrial.cfg.follow-.52)/.76)):1;
    if(recovery<1){
      a={...a,x:m.x+(a.x-m.x)*recovery,y:m.y+(a.y-m.y)*recovery,h:a.h*recovery+35*sin(recovery*PI)}
    }
    const {x,h,phase,hot}=a,y=a.y-h,u=a.u||0,back=phase==='return';
    const armed=hot||back||phase==='wind';
    const face=e.dir||1,sway=-face*(.23+.12*sin(3*t));
    const winding=g.trial.reflection?.start.u??1;
    const from=.86-1.66*ease(winding);
    const turn=phase==='draw'?sway+face*.86*ease(u):
      phase==='throw'?sway+face*(.86-1.66*ease(u)):
      phase==='wind'?sway+face*(from+(-.43-from)*ease(u)):
      back?sway-face*(.43+u*5.03):sway-face*.8*(1-recovery);
    const scale=idle?.81+.27*(1-recovery):phase==='draw'?.81+.42*ease(u):
      phase==='throw'?1.23-.15*ease(u):1.08;
    const tx=x+sin(turn)*50*scale,ty=y-cos(turn)*50*scale;
    const lift=phase==='draw'?ease(u):idle?1-recovery:1;
    const ax=e.x-face*53,ay=e.y-28-lift*58;
    if(!high){
      const {ellipse}=BayDraw;
      c.save();c.globalAlpha*=unit(1-h/400);ellipse(c,x+h*.18,a.y+43,53*scale,12,'#18204068');
      ellipse(c,x+h*.18,a.y+45,33*scale,6,'#11274270');
      c.restore();
      // During the tow the chain is trailing along the surf, behind the actors.
      c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha*=unit(1-g.trial.stagger/.18);
      if(idle)chain(c,ax,ay,tx,ty,u,phase,armed);
      trail(c,g,a);c.restore();
    }
    // Keep the slung iron behind the actors, also if they switch sides.
    if(high===idle)return;
    c.save();c.lineJoin='round';c.lineCap='round';
    c.globalAlpha*=unit(1-g.trial.stagger/.18);
    if(high){
      chain(c,ax,ay,tx,ty,u,phase,armed);
      rivet(c,ax,ay,7)
    }
    c.translate(x,y);
    // Preserve the face in an overhead pass without disguising the strike.
    const near=hypot(x-g.player.x,y-g.player.y+29);
    if(near<87)c.globalAlpha*=.28+.72*unit((near-42)/45);
    if(hot){
      const k=unit(m.life/(m.window??BayTrial.cfg.window));
      c.save();c.globalAlpha*=k*(.45+.55*v.flash);
      const r=76+28*(1-k);
      BayDraw.poly(c,[-r*1.25,0,-12,-2,0,-r,7,-3,r*1.25,0,9,3,0,r,-8,2],sun);
      for(let j=0;j<7;j++){
        c.rotate(tau/7);
        BayDraw.star(c,r,0,j%3?4:7,white)
      }
      c.restore()
    }
    c.rotate(turn);c.scale(scale,scale);anchor(c,armed,back,t,v.flash);c.restore()
  }
  // The wave meets the painted perimeter exactly when the fixed step fires.
  // Ripples and foam are texture only, with no opaque edge outside the zone.
  function surf(c,front,t,k,inward,hot){
    const {poly,ellipse}=BayDraw;
    const count=max(9,Math.ceil(front/13)),d=inward?-1:1;
    const samples=count*6,wave=[],crest=[],froth=[],line=[];
    for(let j=0;j<=samples;j++){
      const a=j*tau/samples;
      const x=cos(a),y=sin(a);
      const r=front+d*(4*sin(a*9+t*4)+2*cos(a*21-t*7)+1.6*sin(a*44+t*11));
      const h=4+9*sin(a*11-t*3)**2+6*cos(a*7+t*11)**2;
      wave.push(x*r,y*r);crest.push(x*(r-d*.29*h),y*(r-d*.29*h));
      froth.push(x*(r-d*h),y*(r-d*h));line.push(x*(r-d*h*2),y*(r-d*h*2));
      if(j%5===0){
        ellipse(c,x*(r+5*d),y*(r+5*d),1.4,1.7,'#fffcd7ab');
        ellipse(c,x*(r-d*h*2.3),y*(r-d*h*2.3),1.5,1.4,'#ffb477a3')
      }
    }
    const band=(first,last,col)=>{
      const pts=first.slice();
      for(let j=last.length-2;j>=0;j-=2)pts.push(last[j],last[j+1]);
      poly(c,pts,col)
    };
    c.save();c.globalAlpha*=unit(front/70)*(.69+.26*k);
    band(wave,line,'#95234943');
    band(wave,froth,hot?'#ffb11bd6':'#ff7852ad');
    band(wave,crest,hot?white:'#fff1cb');
    c.restore()
  }
  // The warning volume is the exact horizontal footprint. Foam and the
  // moving countdown wash are clipped to it, never used as the hit test.
  function breaker(c,r,t,inner,hot){
    const {ellipse}=BayDraw;
    const n=r>240?26:12,step=tau/n,d=inner?1:-1;
    c.save();c.rotate(t*(inner?-.34:.24));
    for(let i=0;i<n;i++){
      c.rotate(step);
      const l=step*r,h=10+4*sin(i*11+t*9);
      c.save();c.translate(r,0);c.scale(d,1);
      c.beginPath();c.moveTo(1,-l*.44);c.quadraticCurveTo(h,-l*.2,h*1.25,l*.12);
      c.bezierCurveTo(h*1.1,l*.01,h*1.7,-l*.08,h*2,l*.05);
      c.quadraticCurveTo(h*1.1,l*.02,2,l*.49);c.closePath();
      c.fillStyle=hot?'#ffe086cc':i%2?'#ff8e65ba':'#ff634dae';c.fill();
      c.beginPath();c.moveTo(h+6,-l*.25);c.quadraticCurveTo(h+2,-l*.37,4,-l*.46);
      c.quadraticCurveTo(h*.63,-l*.39,h+6,-l*.25);c.fillStyle='#fff6c2bd';c.fill();
      ellipse(c,h+6,l*.19,1.5,2.5,'#fff9cece');
      c.restore()
    }
    c.restore()
  }
  function floor(v,g,m,hot){
    const c=v.c,r=m.r,d=m.inner||0,k=unit(1-m.life/m.maxLife);
    const f=g.captains.active.freeze>0;
    c.save();c.translate(m.x,m.y);
    c.beginPath();c.arc(0,0,r,0,tau);
    if(d){c.moveTo(d,0);c.arc(0,0,d,0,tau,true)}
    c.clip('evenodd');
    const fog=c.createRadialGradient(0,0,d,0,0,r);
    fog.addColorStop(0,d?'#d23049a3':'#ac1d423a');fog.addColorStop(.19,'#ce17364a');
    fog.addColorStop(.63,'#ee293e47');fog.addColorStop(.92,hot?'#ff831796':'#f53646ad');
    fog.addColorStop(1,hot?'#ffa512cb':'#fc6044cc');
    c.fillStyle=f?'#07b8e052':fog;c.fillRect(-r,-r,2*r,2*r);
    breaker(c,r,g.time,false,hot);if(d)breaker(c,d,g.time,true,hot);
    const front=d?(r-5)-(r-d-9)*k:5+(r-10)*k;
    surf(c,front,g.time,k,!!d,hot);
    c.restore()
  }
  // The duel has tighter bounds than the island. In a corner, rotate the
  // escape vane toward the closest *reachable* point past the shoreline.
  function exitPoint(g,m){
    const p=g.player,{left,right,top,bottom}=BayTrial.cfg;
    const a=atan2(p.y-m.y,p.x-m.x),r=m.inner?m.inner-31:m.r+31;
    for(let i=0;i<32;i++){
      const d=a+Math.ceil(i/2)*(i%2?-PI:PI)/16;
      const x=m.x+cos(d)*r,y=m.y+sin(d)*r;
      if(x<left||x>right||y<top||y>bottom||BayCaptains.contains(m,{x,y}))continue;
      return {x,y,angle:atan2(y-p.y,x-p.x)}
    }
    return null
  }
  function rim(v,g,m,hot){
    const c=v.c,progress=unit(1-m.life/m.maxLife);
    c.save();c.translate(m.x,m.y);
    for(const r of m.inner?[m.r,m.inner]:[m.r]){
      const inner=r===m.inner,edge=inner?'#51efda':hot?'#ffd04c':'#ff5145';
      arc(c,r,0,tau,inner?'#13344c':dark,6);
      arc(c,r,0,tau,edge,3.5);
      arc(c,r+(inner?4:-4),-PI/2,progress*tau,inner?foam:sun,2.7);
      if(inner){
        for(let j=0;j<4;j++){
          c.save();c.rotate(j*tau/4);
          const x=r+14+12*cos(progress*tau*2);
          BayDraw.poly(c,[x,0,x+16,-11,x+10,0,x+16,11],foam,'#124345',2);
          c.restore()
        }
      }
    }
    c.restore();
    if(BayCaptains.contains(m,g.player)){
      const q=!hot&&(!g.breaker||m.mode!=='anchor'||m.spent)&&exitPoint(g,m);
      if(q){
        c.save();c.translate(q.x,q.y);c.rotate(q.angle);
        const s=1+.1*sin(progress*PI*3);c.scale(s,s);
        const vane=[-10,-14,14,0,-10,14,-4,0];
        BayDraw.poly(c,vane,'#39d7c8','#132d46',6);
        BayDraw.poly(c,vane,null,white,2);
        BayDraw.poly(c,[-8,-12,12,0,-3,0],foam);
        c.restore()
      }
      v.pivot(g.player)
    }
  }
  function splash(v,o,k,hot){
    const {ellipse,star,poly}=BayDraw,c=v.c,q=1-k;
    const r=hot?166:o.r,span=r*(.55+.53*(1-q*q));
    c.save();c.translate(o.x,o.y);c.globalAlpha*=q;
    c.save();c.scale(1,hot?.48:1);
    arc(c,span,0,tau,hot?'#ff9d28':'#26b8c5',14*q);
    arc(c,span+3,0,tau,white,5*q);c.restore();
    for(let j=0;j<28;j++){
      const a=tau*j/28,x=cos(a)*span,y=sin(a)*span*(hot?.48:1);
      const h=(.31+sin(PI*k))*(j%3===0?58:26),w=j%4+5;
      c.save();c.translate(x,y);
      poly(c,[-w,0,cos(a)*23,-h,w,0],hot&&j%2?gold:'#60d9df',white,1.9);
      ellipse(c,cos(a)*26,-h-11,2,5,foam);
      if(j%4===1)star(c,6,-h-15,6,white);
      c.restore()
    }
    c.restore()
  }
  function spray(v,e,u){
    const {path,poly,ellipse,star}=BayDraw,c=v.c;
    const q=1-u,f=1-q**3;
    c.save();c.translate(e.x,e.y+29);c.globalAlpha*=q;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.save();c.scale(.62+.54*f,.45+.8*sin(u*PI));
      // Split wake opening outwards, beneath the character's silhouette.
      path(c,'M49 15 Q99 -4 165 -134 Q161 -96 145 -76 Q167 -94 196 -103 Q163 -73 159 -41 Q187 -64 214 -60 Q168 -33 149 2 Q109 25 49 15Z','#1587a7cb');
      path(c,'M61 12 Q123 -32 165 -134 Q161 -96 145 -76 Q167 -94 196 -103 Q163 -73 151 -35 Q168 -60 214 -60 Q183 -47 150 -11 L181 -46 L136 -24 L155 -62 L130 -49 L143 -81 Q123 -29 61 12Z','#7df8f1');
      path(c,'M94 -20 Q136 -66 165 -134 Q161 -96 145 -76 Q167 -94 196 -103 Q163 -73 155 -46 Q157 -61 172 -83 L135 -62 L147 -91 Q130 -49 94 -20Z',white);
      path(c,'M134 -9 Q190 -63 214 -60 Q197 -57 134 -9ZM43 12 Q108 21 176 -14 Q127 35 43 12Z',foam);
      c.restore();
      for(let i=0;i<13;i++){
        const d=123+f*(40+sin(i*31)*71),h=(.65+sin(PI*u))*(34+i*11)*(.76+cos(i*14)*.3);
        c.save();c.translate(d,-h);c.rotate(i*.117+.27);
        ellipse(c,0,0,1.5+i%3,4+i%5*2,i%3?foam:sun);
        if(i%4===0)star(c,-3,-14,7,white);
        c.restore()
      }
      c.restore()
    }
    for(let j=0;j<12;j++){
      c.rotate(tau/12);
      const r=86+f*109;
      poly(c,[87,0,r,-5,r+37+(j%4)*10,0,r,4],j%2?white:sun)
    }
    c.restore()
  }
  function draw(v,g,high){
    const s=g.captains,e=s.active,m=s.tell,a=BayTrial.anchor(g);
    const hot=!!a?.hot;
    if(!high){
      if(s.after)splash(v,s.after,unit(1-(s.after.end-g.time)/.19),false);
      if(m)floor(v,g,m,hot);
      if(e&&g.trial.stagger>0){
        const k=(BayTrial.cfg.stagger-g.trial.stagger)/.46;
        if(k<1){splash(v,e,unit(k),true);spray(v,e,unit(k))}
      }
    }
    if(high&&m)rim(v,g,m,hot);
    if(e)tackle(v,g,e,a,high)
  }
  globalThis.BayChainFX=Object.freeze({draw,exitPoint})
})();
