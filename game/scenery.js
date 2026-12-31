// Island paint layers use only authored positions, a private layout sequence
// and the visual clock. No collision objects, battle random draws or timers.
(() => {
  'use strict';
  const {sin,cos,abs,max,min,PI}=Math, TAU=2*PI;
  const {canvas,ellipse,poly,path}=BayDraw;
  const pier=[3050,1012,14,-PI*.48];
  const ferry=[3240,1390,24,-PI*.5];
  const channel=x=>1887+69*sin(x*.004)+54*cos(x*.007);
  const inlet=y=>3420+55*cos(y*.005)+31*sin(y*.013)+8*cos(y*.053);
  const cape=y=>4606+87*sin(y*.0031)+34*cos(y*.012)+7*sin(y*.067);
  const inView=(s,x,y,w,h=w)=>abs(s.x-x)<(s.halfW??880)+3+w&&abs(s.y-y)<(s.halfH??495)+4+h;
  // Small independent streams keep the old hand-placed trails and shrubs intact.
  function pigment(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  }

  function line(c,col,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function pool(c,x,y,rx,ry,col){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }

  // Broad broken brush marks form a second, finer scale of the painted floor.
  // This is baked into the island, not scattered afresh when the camera moves.
  function meadow(c,night){
    const rnd=pigment(12440);
    c.save();
    const leaves=night?['#73c0be60','#3765ab95','#91aeeb55','#1e277d6b']:
      ['#43854267','#dfff826e','#fdf99f79','#5d802941'];
    for(let i=0;i<790;i++){
      const x=rnd()*2860,y=rnd()*2700;
      if(abs(y-channel(x))<118)continue;
      if(night&&abs(y-(1090-.27*x+106*sin((x-570)*.0024)))<130)continue;
      const scale=.46+.67*rnd(),color=leaves[i%4];
      for(let j=0;j<8;j++){
        const a=x+91*rnd(),b=y+28*rnd(),h=(4+14*rnd())*scale;
        c.beginPath();c.moveTo(a,b);
        c.quadraticCurveTo(a+h*.4,b-h*.74,a+h*1.7,b-h*.82);
        c.quadraticCurveTo(a+h*.68,b-h*.49,a+h*.26,b);
        c.fillStyle=color;c.fill();
      }
    }
    c.restore()
  }

  // Light filtering between overlapping sprays of leaves. Punch holes in the
  // stamp rather than painting white spots on top of the grass and footpaths.
  function canopy(rnd){
    const cell=canvas(470,305),c=cell.getContext('2d');
    c.translate(235,153);
    for(let i=0;i<19;i++){
      const a=TAU*rnd(),x=138*cos(a)*rnd(),y=80*sin(a)*rnd();
      pool(c,x,y,90,67,'#14464649')
    }
    for(let i=0;i<64;i++){
      c.save();c.translate((rnd()-.5)*360,(rnd()-.5)*185);c.rotate(rnd()*4);
      if(i>=25)c.globalCompositeOperation='destination-out';
      c.fillStyle=i<25?'#16534c2a':'#00000099';
      for(let j=0;j<5;j++){
        c.translate(6,2);c.rotate(.47+.86*rnd());
        const l=10+24*rnd();
        c.beginPath();c.moveTo(0,0);
        c.quadraticCurveTo(7,-l*.42,l,0);
        c.quadraticCurveTo(l*.5,l*.31,0,0);c.fill()
      }
      c.restore()
    }
    return cell
  }
  function orchard(c,decor){
    const rnd=pigment(4041),tiles=[canopy(rnd),canopy(rnd)];
    const shade=(x,y,w,h,a)=>{
      c.save();c.translate(x,y);c.rotate(-.47+rnd()*.42);
      c.globalAlpha=a;
      c.drawImage(tiles[rnd()>.5?1:0],-w*.5,-h*.5,w,h);
      c.restore()
    };
    for(const o of decor){
      if(o.prop!==0)continue;
      shade(o.x+o.w*.64,o.y+o.w*.24,o.w*2.3,o.w*1.1,.69);
      shade(o.x-o.w*.25,o.y+o.w*.36,o.w*1.81,o.w*1.04,.5)
    }
    // Distant crowns create light and shadow beyond the camera's treeline.
    // Keep the main junction open for weapons and interaction cues.
    for(const [x,y,w] of [[150,902,734],[793,962,894],[1237,1265,685],[1422,366,972],
      [1935,596,893],[2065,1331,1000],[2560,1240,545],[670,2310,955],[1521,2510,705]]){
      shade(x,y,w,w*.52,.68);
      shade(x+218,y-28,w*.71,w*.38,.54)
    }
  }

  // A refracted net breaks across submerged rock shelves. Edge fragments on
  // adjacent cells share endpoints, bright at junctions, tapering in between.
  function shallows(c,night,rnd,x,y,rx,ry){
    c.save();c.translate(x,y);c.scale(rx/190,ry/105);
    pool(c,0,0,215,131,night?'#074c97aa':'#03697ea1');
    for(let i=0;i<18;i++){
      const a=rnd()*TAU,r=rnd(),w=8+rnd()*34;
      const u=cos(a)*132*r,v=sin(a)*65*r;
      c.save();c.translate(u,v);c.scale(w,w*(.71+rnd()*.5));
      const tint=night?'#37609b':'#40b498';
      poly(c,[-1,0,-.8,-.4,-.5,-.6,.32,-.7,1,-.3,.98,.2,.49,.53,-.5,.55],
        night?'#10165b5e':'#07556765');
      poly(c,[-.99,-.13,-.5,-.61,.32,-.7,.96,-.3,.6,.11,-.49,.26],wash(c,-.55,.3,tint+'cd',tint+'53'));
      poly(c,[-.7,-.43,-.5,-.61,.32,-.7,.58,-.53,-.32,-.36],'#a0faee55');
      c.restore()
    }
    let last;
    for(let j=0;j<=5;j++){
      const row=[];
      for(let i=0;i<=6;i++){
        const u=i*56-168+34*(rnd()-.5),v=j*38-93+31*(rnd()-.5);
        row.push([u,v]);
        for(const q of [row[i-1],last?.[i]]){
          if(!q||rnd()<.19)continue;
          const [a,b]=q,l=(u+a)*.5+rnd()*20-9,h=(v+b)*.5+rnd()*29-17;
          c.beginPath();c.moveTo(a,b);
          c.quadraticCurveTo(l,h,u,v);
          c.lineTo(u-2,v+2);
          c.quadraticCurveTo(l+2,h+2,a,b);
          c.fillStyle=night?'#68fffd50':'#a8ffeb69';c.fill()
        }
      }
      last=row
    }
    c.restore()
  }
  function wash(c,y0,y1,...cols){
    const g=c.createLinearGradient(0,y0,0,y1);
    cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));
    return g
  }

  // A narrow root mat with individual blades, flowers and wind-scattered petals.
  // Cached as small stamps so the geometry cost is independent of map density.
  function verge(night,rnd,blossoms){
    const tile=canvas(184,130), c=tile.getContext('2d');
    c.translate(92,75);
    const dark=night?'#193678':'#47661c',glint=night?'#9aeedf':'#ebee66';
    const leaves=night?['#247591','#238b98','#4bb1b9','#4280ad']:['#809c25','#5e8b21','#91b12e','#b6bd31'];
    pool(c,0,4,89,39,night?'#152b68a1':'#3553198f');
    for(let i=0;i<70;i++){
      const x=(rnd()-.5)*143,y=(rnd()-.5)*40,l=8+rnd()*23,h=4+rnd()*4;
      const side=x/90+.5-rnd();
      c.save();c.translate(x,y);c.rotate(side);
      c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(-h,-l*.58,1,-l);
      c.quadraticCurveTo(h*.6,-l*.29,0,2);
      c.fillStyle=leaves[i%4];c.fill();c.restore()
    }
    for(let i=0;i<11;i++){
      c.save();c.translate((rnd()-.5)*122,(rnd()-.5)*36+10);
      const r=7+rnd()*12;c.rotate((rnd()-.5)*1.6);c.scale(r/20,r/20);
      path(c,'M0 0 Q-13 -17 -31 -19 Q-9 -23 0 0 M0 0 Q-8 -23 8 -34 Q2 -15 0 0 M0 0 Q15 -22 30 -14 Q15 -11 0 0',leaves[i%4],dark,1.5);
      path(c,'M-30 -19 Q-12 -23 -3 -8 M8 -33 Q1 -27 0 -15 M29 -14 Q18 -16 7 -8',null,glint,2);
      c.restore()
    }
    const n=blossoms?7:1;
    for(let i=0;i<n;i++){
      const x=(rnd()-.5)*112,y=(rnd()-.5)*34-8,r=3+rnd()*(blossoms?7.5:3);
      ellipse(c,x+2,y+4,r,r*.8,dark+'94');
      c.save();c.translate(x,y);c.scale(r,r*.78);c.rotate(i*.71);
      const col=i%3===0?(night?'#d4a7ff':'#ffb638'):(night?'#b3fcf6':'#fffadd');
      for(let j=0;j<5;j++){c.rotate(TAU/5);ellipse(c,0,-.62,.35,.6,col)}
      ellipse(c,0,0,.42,.42,night?'#fff8a0':'#d98614');ellipse(c,0,-.11,.3,.22,'#ffdf67');
      c.restore()
    }
    return tile
  }

  // Broken, tapered stone contours are deliberately paler than outlined actors.
  function stone(c,x,y,w,col,rnd){
    const px=[], h=w*(.31+.17*rnd());
    c.save();c.translate(x,y);c.rotate((rnd()-.5)*.48);
    for(let i=0;i<8;i++){
      const a=(i+rnd()*.3)*PI/4, edge=.76+.22*rnd();
      px.push(w*cos(a)*edge,h*sin(a)*edge)
    }
    c.translate(0,h*.32);poly(c,px,col[0]);c.translate(0,-h*.32);
    poly(c,px,wash(c,-h,h,col[1],col[2]),col[0],1);
    line(c,col[3],1.7,...px.slice(8,16));
    c.restore()
  }
  const sand=['#92632e80','#ffedb6','#dcb977','#fff2ce'];
  const shale=['#23366db3','#95b5dc','#6478b0','#bedfeb'];
  function trail(c,rnd,night,route){
    c.save();c.globalAlpha=night?.54:.57;
    const [x,y,x1,y1,x2,y2,n]=route;
    for(let i=0;i<n;i++){
      const q=i/(n-1),z=1-q,px=x*z*z+2*x1*q*z+x2*q*q,py=y*z*z+2*y1*q*z+y2*q*q;
      const rx=px+(rnd()-.5)*18, ry=py+(rnd()-.5)*14;
      stone(c,rx,ry,12+12*rnd(),night?shale:sand,rnd);
      if(i%2)stone(c,rx+21,ry+11,4+6*rnd(),night?shale:sand,rnd)
    }
    c.restore()
  }
  function plank(c,x,y,w,h,rnd,night){
    const side=night?'#332943':'#895332',edge=night?'#624458':'#ad6c37';
    const top=night?['#ce9665','#a8715d','#774651']:['#f8cf85','#df9e5c','#c68140'];
    c.save();c.translate(x,y);c.rotate((rnd()-.5)*.028);
    const half=w*.5;
    const shape=[-half+4,-h,half-5,-h,half,-h+4,half-1,-3,half-8,0,-half+5,0,-half,-4,-half,-h+5];
    c.translate(0,5);poly(c,shape,side);c.translate(0,-5);
    poly(c,shape,wash(c,-h,0,...top),side,1.5);
    line(c,night?'#f1bf8bbf':'#ffe8ab',2,-half+7,-h+2,half-6,-h+2);
    for(let j=0;j<6;j++){
      const a=(rnd()-.5)*w*.79,b=-h*(.22+rnd()*.48);
      line(c,j%2?edge+'85':'#ffe1b355',1.3,a-10,b,a+5,b+.5,a+17,b-.5)
    }
    for(const a of [-1,1]){
      ellipse(c,a*(half-13),-h*.48,2.5,2.1,side);
      ellipse(c,a*(half-13),-h*.53,1.8,1.1,'#ffcf92')
    }
    c.restore()
  }

  // Ground plates take their positions directly from the interactable list.
  function landing(c,o,rnd,night){
    c.save();c.translate(o.x,o.y+1);
    pool(c,4,10,173,90,night?'#131d53c8':'#68512283');
    if(o.type==='stall'){
      for(let i=-2;i<=2;i++)plank(c,(rnd()-.5)*7,18*i+8,198-abs(i)*7,17.6,rnd,night);
      // Tied woven mat at the vendor's counter.
      const weave=night?'#bfc4cf':'#ffe695',stripe=night?'#51497b':'#aa5131';
      poly(c,[-55,13,29,13,33,52,-57,52],weave,stripe,2);
      for(let i=0;i<2;i++)line(c,stripe,3,-55,42+i*5,31,42+i*5);
      for(let i=-54;i<32;i+=5)line(c,weave,2,i,53,i-1,57+rnd()*3)
    }else{
      const hues=night?shale:sand;
      c.save();c.scale(1,.5);
      const b=o.type==='bell';
      ellipse(c,0,7,92,90,hues[0]);ellipse(c,0,0,89,87,hues[2]);
      const n=b?12:8;
      for(let i=0;i<n;i++){
        c.rotate(TAU/n);
        const r=94+rnd()*3,d=b?24:35;
        poly(c,[-d,-r,d,-r,d*.7,-62,-d*.7,-62],i%2?hues[1]:hues[2],hues[0],2.5);
        line(c,hues[3],3,-d+2,-r+2,d-2,-r+2)
      }
      ellipse(c,0,0,62,62,b?(night?'#423b66':'#a47340'):'#375872');
      c.restore()
    }
    c.restore()
  }

  function jetty(c,x,y,count,angle,night,rnd){
    c.save();c.translate(x,y);c.rotate(angle);
    const half=count*12;
    pool(c,18,20,181,half+110,'#13244d94');
    for(const j of [-1,1])line(c,'#342338',14,j*66,-half+6,j*66,half-6);
    for(let i=0;i<count;i++){
      plank(c,rnd()*10-5,24*(i+1)-half,176+rnd()*14,23,rnd,night)
    }
    for(const j of [-1,1]){
      c.save();c.translate(j*91,0);
      const dx=-21*sin(angle),dy=-21*cos(angle),length=half-9;
      const cord='M'+dx+' '+(dy-length)+' Q'+(dx*.2+j*12)+' 0 '+dx+' '+(dy+length);
      path(c,cord,null,'#382943',7);path(c,cord,null,'#dfac75',4);path(c,cord,null,'#ffdc9f',1);
      for(const k of [-1,1]){
        c.save();c.translate(0,(half-9)*k);c.rotate(-angle);
        ellipse(c,2,1,16,7,'#302d4bb5');
        poly(c,[-11,-29,-10,0,-6,4,7,4,11,0,11,-29],'#805048','#46293f',2);
        line(c,'#cf8e4a',4,-6,-21,-6,-3);
        for(const y of [-22,-16,-11])line(c,'#ecb570',3,-11,y,0,y+2,11,y);
        ellipse(c,0,-29,12,7,'#46293f');ellipse(c,0,-30,10,5,'#ffc889');
        ellipse(c,0,-30,5,3,'#ae674f');
        if(night){
          pool(c,0,-40,56,49,'#ffd378c9');
          ellipse(c,0,-40,9,12,'#ff8e32','#804253',1.7);
          ellipse(c,-1,-40,6,10,'#ffdd79');ellipse(c,-2,-41,3,8,'#fffaca');
          line(c,'#773349',4,-6,-50,6,-50);
          line(c,'#ffe491',1.8,-6,-52,3,-52)
        }
        c.restore()
      }
      c.restore()
    }
    c.restore()
  }

  function bunting(c,x,y,span,rise){
    c.save();c.translate(x,y);
    for(const [px,py] of [[0,0],[span,rise]]){
      pool(c,px+8,py+103,36,14,'#3d5d3494');
      line(c,'#805131',12,px+4,py+102,px,py-9);
      line(c,'#da9d53',6,px+3,py+100,px-1,py-10);
      ellipse(c,px,py-10,6,3,'#ffe0a2');
      for(let i=0;i<3;i++)line(c,'#ffde8d',2.5,px-6,py+4*i-2,px+6,py+4*i)
    }
    const curve='M0 0 Q '+span/2+' '+(64+rise/2)+' '+span+' '+rise;
    path(c,curve,null,'#885b34',5);path(c,curve,null,'#ffe3a6',2);
    const cloth=['#0eaba3','#fff3b2','#ff7444','#ffb62d'];
    for(let i=1;i<=8;i++){
      const t=i/9;
      c.save();c.translate(span*t,t*rise+128*t*(1-t));
      c.rotate(Math.atan2(rise+128-256*t,span));
      poly(c,[-14,1,14,1,5,30],cloth[(i-1)%4],'#a4733c',1.5);
      line(c,'#fff9d59e',2.6,-11,3,11,3);
      line(c,'#78393149',2,11,4,5,26);c.restore()
    }
    c.restore()
  }

  const coastal=y=>3043+35*sin(y*.007)+15*cos(y*.029)+6*sin(y*.091);
  function sea(c,night,rnd,W,H){
    c.save();
    const surf=c.createLinearGradient(2960,0,3200,0);
    const colors=night?['#91d5ea','#44bacc','#247dba','#283e94']:['#cdf5d4','#71ddcb','#28c3ba','#1599bc'];
    colors.forEach((col,i)=>surf.addColorStop(i/3,col));
    const bands=night?['#3270a657','#4087b395','#7ed9ebbe',surf]:['#ac773a4d','#c28f5361','#d1e6bdde',surf];
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(W,0);
      for(let y=0;y<=H;y+=8)c.lineTo(coastal(y)-(3-i)*14,y);
      c.lineTo(W,H);c.fillStyle=bands[i];c.fill();
      if(i===3)c.clip()
    }
    if(W>3200){
      pool(c,3360,740,362,1200,night?'#2bbbe6c5':'#37f1d8c5');
      pool(c,4650,1320,531,2400,night?'#2eadd3e4':'#23e8c8ec');
      pool(c,3150,2310,290,790,night?'#179dcbce':'#1cd5c4d4')
    }
    const seabed=pigment(5815);
    for(let y=80;y<H;y+=247){
      shallows(c,night,seabed,3110+97*seabed(),y,148+seabed()*110,104);
      if(W>3200)shallows(c,night,seabed,cape(y)+116,y+104,171,105)
    }
    for(let i=0;i<(W>3200?2550:620);i++){
      const x=i<620?2975+rnd()*260:i%2?4430+rnd()*398:3090+rnd()*430,y=H*rnd(),s=7+rnd()*31;
      c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x,y-5,x+s,y+3);
      c.strokeStyle=i%4?'#b1fff821':'#0a548c1f';c.lineWidth=1+3*rnd();c.stroke()
    }
    c.restore()
  }

  // The old southern hedgerow is now the outermost edge of a lower terrace.
  // A broad irregular creek covers the join, rather than repeating the orchard.
  function terrace(c,img,W,H,night,rnd){
    c.drawImage(img,0,0,img.width,img.height*.90,0,0,3200,1620);
    const fade=wash(c,1470,1620,'#00000000','#000000');
    c.save();c.globalCompositeOperation='destination-out';c.fillStyle=fade;
    c.fillRect(0,1470,3200,151);
    c.globalCompositeOperation='destination-over';
    c.drawImage(img,0,img.height*.38,img.width,img.height*.62,0,1460,3200,H-1460);
    c.fillStyle=night?'#929ddb':'#c6d66d';c.fillRect(0,0,W,H);c.restore();
    pool(c,1530,2100,1640,680,night?'#5062be79':'#14745477');
    pool(c,840,2130,605,458,night?'#8fcce7b2':'#fffba8a5');
    pool(c,2590,2160,480,366,night?'#9579ff87':'#fff495aa');
    // Winding estuary. Water, wet sand, broken foam and dappled reflections.
    const bank=(x,d)=>channel(x)+d*(57+10*sin(x*.025)+5*cos(x*.061)+27*sin(x*.007));
    const bed=wash(c,1660,2080,...(night?['#90cde3','#5fb2cf','#84ccd9']:['#95e8ce','#56cdb9','#83e3c5']));
    for(const [r,col] of [[1.64,night?'#4758997e':'#bd965170'],[1.38,night?'#adc7ea':'#f9dda2'],[1.1,'#e7fff6'],[1,bed]]){
      c.beginPath();
      for(let x=0;x<=3160;x+=10)c.lineTo(x,bank(x,r));
      for(let x=3160;x>=0;x-=10)c.lineTo(x,bank(x,-r));
      c.closePath();c.fillStyle=col;c.fill()
    }
    // Keep the water glints in the winding creek, below the two plank bridges.
    c.save();c.clip();
    const estuary=pigment(9947);
    for(let x=130;x<3000;x+=308+estuary()*170){
      shallows(c,night,estuary,x,channel(x),130,64)
    }
    c.restore();
    for(let j=0;j<760;j++){
      const x=rnd()*3130,y=bank(x,rnd()*1.8-.9);
      line(c,j%4?'#dcfff857':'#05659d2c',1+rnd()*2,x,y,x+8,y-2,x+13+rnd()*14,y)
    }
    for(let j=0;j<240;j++){
      const x=rnd()*2990,side=rnd()<.5?1:-1;
      const y=bank(x,side*(.79+rnd()*.91));
      ellipse(c,x,y,2+rnd()*4,1.5+rnd()*3,night?'#a9d2f04c':'#fff9ca9b');
      if(j%5===1)stone(c,x+5,y,5+rnd()*11,night?shale:sand,rnd)
    }
  }

  // A separate sandy shelf, cut into the strait with two authored contours.
  // Use a crop of the island's own field texture under the grassy high ground.
  function sandbar(c,img,H,night,rnd){
    const shore=(d,col)=>{
      c.beginPath();
      for(let y=0;y<=H;y+=6)c.lineTo(inlet(y)+d,y);
      for(let y=H;y>=0;y-=6)c.lineTo(cape(y)-d,y);
      c.closePath();c.fillStyle=col;c.fill()
    };
    shore(-54,night?'#7adce938':'#89fcea46');
    shore(-27,night?'#64deed61':'#a2ffea68');
    shore(-9,night?'#c6f7fa':'#e3fff5');
    shore(-2,night?'#587bab':'#b59771');
    shore(4,night?'#839cbe':'#dfba80');
    shore(17,wash(c,0,H,...(night?['#adbee8','#a2badb','#847fbc','#b5c4ee']:['#ffeab1','#f8db97','#f3cd89','#ffe6b5'])));
    c.save();c.clip();
    for(let j=0;j<4600;j++){
      const x=3320+rnd()*1390,y=rnd()*H,w=1+5*rnd();
      ellipse(c,x,y,w,w*.6,j%3?'#fffde35b':night?'#304c9d28':'#b1804827')
    }
    for(let j=0;j<92;j++){
      const y=rnd()*H,x=j%2?inlet(y)+40+rnd()*125:cape(y)-40-rnd()*166;
      stone(c,x,y,4+rnd()*15,night?shale:sand,rnd);
      stone(c,x+18,y+8,3+rnd()*7,night?shale:sand,rnd)
    }
    const patch=(x,y,w,h,phase)=>{
      c.save();c.translate(x,y);
      c.beginPath();
      const radius=a=>.94+.108*sin(a*3+phase)+.077*cos(a*5)+.025*sin(a*23)+.026*cos(a*39);
      for(let j=0;j<=360;j++){
        const a=j*TAU/360,r=radius(a);
        c.lineTo(w*cos(a)*r,h*sin(a)*r)
      }
      c.save();
      c.closePath();c.lineWidth=22;c.strokeStyle=night?'#9ea7db7a':'#e5d07b89';c.stroke();
      c.lineWidth=8;c.strokeStyle=night?'#88a1d7a0':'#c8ce659c';c.stroke();c.clip();
      const from=night?.545:.18;
      c.drawImage(img,img.width*.54,img.height*from,img.width*.31,img.height*(night?.32:.65),-1.2*w,-1.2*h,w*2.4,h*2.4);
      pool(c,0,0,w*1.36,h*1.36,night?'#5856b878':'#49895773');
      c.restore();
      // Pigment flecks and little leaflets soften the edge against bare sand.
      for(let j=0;j<890;j++){
        const a=rnd()*TAU,r=radius(a),px=w*cos(a)*r,py=h*sin(a)*r;
        const xx=px+24*rnd()-12,yy=py+25*rnd()-13;
        ellipse(c,xx,yy,1+rnd()*7,1+rnd()*4,night?'#838ccc72':'#bece5a88');
        if(j%13===0){
          const light=night?'#b8f3eab2':'#eef885dc',dark=night?'#377eb0b3':'#759d33bd';
          poly(c,[xx,yy,xx-8,yy-13,xx+3,yy-5,xx+11,yy-11,xx+4,yy],dark);
          line(c,light,2,xx-8,yy-13,xx+1,yy-4,xx+11,yy-11)
        }
      }
      c.restore()
    };
    patch(3975,195,407,326,5);
    patch(4095,1430,387,524,2);
    patch(3990,2620,430,321,3);
    // Scalloped tide marks and tiny shell fragments stay close to the water.
    const washout=pigment(60331);
    for(const [bank,direction] of [[inlet,1],[cape,-1]])for(let y=55;y<H;y+=102+washout()*196){
      const x=bank(y)+direction*(40+washout()*49);
      c.save();c.translate(x,y);c.rotate(washout()*PI);
      const r=.46+washout()*.45;c.scale(r,r*.88);
      path(c,'M-4 9 Q-25 0 -14 -7 Q-12 -15 -5 -12 Q1 -21 7 -14 Q25 -10 9 7 L5 11Z',
        night?'#a876bc':'#db925c',night?'#7c74a9':'#c1874f',2);
      path(c,'M-3 7 Q-25 -2 -12 -8 Q-10 -14 -4 -12 Q1 -22 7 -13 Q25 -12 5 7Z',
        wash(c,-14,8,'#fff6e0',night?'#c994e2':'#ffb46f'));
      for(let i=-2;i<=2;i++)line(c,night?'#9377b693':'#cd73467c',1.7,0,7,6*i,-12+abs(i)*3);
      c.restore()
    }
    c.restore()
  }

  // Compass rose inlaid in the eastern spit. Deliberately broken and weathered,
  // to distinguish this permanent floor engraving from circular danger cues.
  function mariner(c,x,y,night,rnd){
    const dark=night?'#47468d':'#ac743b',light=night?'#e6f7ff':'#fff5cc';
    c.save();c.translate(x,y);c.scale(1,.64);c.rotate(.17);
    c.globalAlpha=.43;
    for(let i=0;i<32;i++){
      c.rotate(TAU/32);
      if(i%7===2||i%9===5)continue;
      const d=290+rnd()*9;
      poly(c,[-24,-d,24,-d,20,-d+21,-20,-d+21],i%2?light:dark,dark,3);
      line(c,light,2,-20,5-d,21,5-d)
    }
    if(night){
      path(c,'M-42 -196 A 201 201 0 1 0 152 130 Q-139 119 -42 -196Z',dark,light,6);
      path(c,'M-114 -136 Q-255 63 -50 149',null,light,8);
      BayDraw.star(c,100,-46,100,light);
      BayDraw.star(c,6,-156,27,light);
      BayDraw.star(c,189,45,31,light);
      for(let i=0;i<22;i++)ellipse(c,28+184*rnd(),-184+240*rnd(),3,4,light)
    }else{
      for(let i=0;i<8;i++){
        c.rotate(TAU/8);
        const h=i%2?245:157;
        poly(c,[-38,-81,0,-h,38,-81,0,-31],light,dark,3);
        poly(c,[0,-h,38,-81,0,-31],dark);
        line(c,dark,3,-20,-270,20,-270)
      }
      ellipse(c,0,0,62,62,dark);ellipse(c,0,0,53,53,light);
      ellipse(c,0,0,44,44,dark);BayDraw.star(c,0,0,30,light)
    }
    c.restore()
  }

  function surf(c,s,t){
    if(s.x+(s.halfW??880)<2920)return;
    c.save();c.lineJoin='round';
    // Foam belongs under the boards, even as the wave front moves inland.
    const W=s.width,H=s.height;
    const bridges=s.expanded?[ferry]:[];
    if(s.scenery.level===1)bridges.push(pier);
    for(const [x,y,count,a] of bridges){
      c.beginPath();c.rect(-18,-18,W+36,H+36);
      c.save();c.translate(x,y);c.rotate(a);
      c.rect(-95,-count*12,208,count*24);
      c.restore();c.clip('evenodd')
    }
    const radius=(s.halfH??495)+25;
    const start=max(0,Math.floor((s.y-radius)/10)*10),end=min(H,s.y+radius);
    for(let i=0;i<3;i++){
      c.beginPath();
      for(let y=start;y<=end;y+=5){
        const x=coastal(y)+i*47+(i===0?-8:5)+sin(y*.019+t*1.7+i*5)*11+cos(y*.077+t*.8)*4;
        c.lineTo(x,y)
      }
      c.strokeStyle=i?'#b2fff429':'#c1fff5af';c.lineWidth=i?8:21;c.stroke();
      c.strokeStyle=i?'#f0fff460':'#fffef3';c.lineWidth=i?2.5:4.5;c.stroke()
    }
    for(let i=0;i<Math.ceil(H/22)+3;i++){
      const y=i*22+7*sin(i*23+t*1.4);
      if(y<start||y>end)continue;
      const q=sin(t*1.5+i*2.1),x=coastal(y)-5+q*17;
      ellipse(c,x,y,4.2+q*3,6+q*3,'#f9ffffb8');
      ellipse(c,x-8,y-7,2,2,'#fcfef2db')
    }
    if(s.expanded)for(const [fn,dir] of [[inlet,-1],[cape,1]]){
      if(!inView(s,fn(s.y),s.y,205))continue;
      c.beginPath();
      for(let y=start;y<=end;y+=6){
        const q=dir*(8+7*sin(y*.03+t*1.42)+4*cos(y*.11-t*.5));
        c.lineTo(fn(y)+q,y)
      }
      c.strokeStyle='#ccfff7a7';c.lineWidth=14;c.stroke();
      c.strokeStyle='#fffef3';c.lineWidth=3;c.stroke();
      // The broken comb of a retreating wave. Use world-aligned strips
      // so camera movement never changes the phase or count along the shore.
      c.save();
      for(let j=Math.floor(start/37);j<=Math.ceil(end/37);j++){
        const y=j*37+8*sin(j*8.21+t*.38),x=fn(y);
        const a=(.5+.5*sin(j*1.31+t*1.65));
        const fringe=x+dir*(23+19*a);
        c.globalAlpha=.16+a*.62;
        line(c,'#d6fff9',1.9,fringe,y,fringe+dir*5,y+4,fringe+dir*4,y+13);
        ellipse(c,fringe+dir*6,y+15,2.6,2.1,'#e5fff9');
        line(c,'#e5fffa',1.7,x+dir*17,y-9,x+dir*(29+9*a),y-11);
        if(j%4===0)line(c,'#e5fffa',2.3,fringe+dir*42,y+15,fringe+dir*(46+24*a),y+17)
      }
      c.restore()
    }
    c.restore()
  }

  // Columns of trees in the orchard become small islands of cool shadow,
  // with a warped silhouette under each moving canopy.
  function shade(c,stage,o,tile){
    c.save();c.translate(o.x,o.y);
    pool(c,74,24,o.w*.92,o.h*.32,'#184d3d90');
    c.transform(.91,.11,-.7,-.32,0,0);
    c.globalAlpha=.26;
    c.drawImage(tile,-o.w*.5,-o.h,o.w,o.h);c.restore()
  }
  function trees(art){
    const v=canvas(230,240),c=v.getContext('2d');
    c.drawImage(art.props,49,30,422,448,0,0,230,240);
    c.globalCompositeOperation='source-in';c.fillStyle='#144d39';c.fillRect(0,0,230,240);
    return v
  }
  // Painted plank crossings and small paths are visual landmarks only. All
  // terrain underneath, including shallow water, stays fully traversable.
  function create(stage,level,decor){
    const W=stage.width,H=stage.height;
    const night=level===2, backdrop=canvas(W*.8,H*.8), c=backdrop.getContext('2d');
    const img=night?stage.a.reef:stage.a.coast;
    let seed=42767+level;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    c.scale(.8,.8);c.lineCap=c.lineJoin='round';
    if(stage.expanded)terrace(c,img,W,H,night,rnd);
    else c.drawImage(img,-10,-6,3220,1812);
    // Keep warm sun on the central clearing, and cooler, moodier light at the fringes.
    c.fillStyle=night?'#17154973':'#247f6b3e';c.fillRect(0,0,W,H);
    if(night){
      const ripple=pigment(2060);
      for(const [x,y,a] of [[350,955,-.16],[967,879,.01],[1410,802,-.42],[1825,635,-.23],[2250,494,-.55],[2570,278,-.5]]){
        c.save();c.translate(x,y);c.rotate(a);
        pool(c,0,0,522,157,'#09ebde9d');
        shallows(c,true,ripple,0,0,280,89);
        c.restore()
      }
      for(const o of decor)if(o.prop!==4)
        pool(c,o.x,o.y,333,224,o.prop===1?'#6924c771':'#091856ac')
    }else{
      pool(c,1554,893,714,510,'#fff5a94a');
      pool(c,380,900,730,1210,'#24574355');
      pool(c,2055,246,720,520,'#17715166');
      pool(c,1840,1710,1040,534,'#225f3940')
    }
    meadow(c,night);
    sea(c,night,rnd,W,H);
    if(stage.expanded){
      sandbar(c,img,H,night,rnd);
      mariner(c,4020,737,night,rnd)
    }
    const tile=night?null:trees(stage.a);
    const clumps=Array.from({length:7},(_,i)=>verge(night,rnd,i%3===0));
    function garden(x,y,size,variant){
      const t=clumps[variant%clumps.length];
      c.drawImage(t,x-92*size,y-75*size,184*size,130*size)
    }
    for(const o of decor){
      if(!night&&o.prop===0)shade(c,stage,o,tile);
      if(night&&o.prop===4)continue;
      const pad=o.w*.64;
      pool(c,o.x,o.y,pad,pad*.52,night?'#163b7797':'#4f601982');
      if(o.x>2780&&(o.x<3750||o.x>4310))continue;
      for(let i=0;i<3;i++){
        const d=o.w*.45*(i-1);
        garden(o.x+d,o.y+rnd()*30-4,rnd()*.45+.49,Math.floor(rnd()*7))
      }
    }
    const wild=night?
      [[551,1320],[1302,661],[1478,1258],[1919,961],[1774,410],[2288,720],[2628,1293],[1519,208],[667,816]]:
      [[390,620],[1116,1084],[1403,582],[1621,1156],[1743,460],[1820,1331],[2072,737],[2184,1124],[2479,511],[2715,1058],[611,1134],[1577,1606]];
    for(const [x,y] of wild){
      pool(c,x,y,176,69,night?'#1834716d':'#48832969');
      garden(x,y,.75+rnd()*.32,0);
      for(let i=0;i<3;i++)garden(x+(rnd()-.5)*228,y+rnd()*57,.33+rnd()*.29,i+1)
    }
    const routes=night?
      [[530,640,510,475,706,451,8],[1120,848,1245,1070,1377,1008,8],[2017,984,2117,1140,1982,1283,9],[2371,703,2480,914,2619,913,8]]:
      [[642,683,461,770,559,998,10],[1181,824,1271,876,1356,923,6],[1817,975,1871,912,1966,957,5],[2388,898,2397,1027,2525,1162,10],[2576,846,2591,799,2638,750,4],[1160,613,1247,698,1146,760,6]];
    for(const points of routes)trail(c,rnd,night,points);
    if(!night)orchard(c,decor);
    if(stage.expanded){
      jetty(c,...ferry,night,rnd);
      jetty(c,1516,channel(1516),13,.25,night,rnd);
      jetty(c,2530,channel(2530),11,-.16,night,rnd);
      for(const points of [[523,1819,667,1943,721,1992,9],[957,2066,1221,2124,1326,2161,13],
          [1518,2256,1585,2333,1691,2338,7],[2194,1666,2459,1674,2510,1777,9],
          [2674,2233,2684,2368,2811,2400,8],[3521,1389,3752,1328,3825,1167,13],
          [3808,1793,3697,2202,4066,2172,16],[4281,1888,4493,1684,4398,1275,16]]){
        trail(c,rnd,night,points)
      }
      for(const [x,y] of [[697,2214],[1594,2485],[1830,1712],[1986,2034],[2427,2282],[3834,1320],[4098,1603],[3900,463]]){
        pool(c,x,y,171,81,night?'#24407c8e':'#48732b80');garden(x,y,1.07,0);
        garden(x+75,y+21,.75,4);garden(x-70,y+6,.53,2)
      }
      if(!night)bunting(c,1838,2393,367,-36)
    }
    if(night){
      jetty(c,651,877,12,.21,true,rnd);
      jetty(c,1878,612,10,-.46,true,rnd);
    }else{
      bunting(c,810,670,380,-32);
      bunting(c,2530,590,329,-19);
      jetty(c,...pier,false,rnd)
    }
    for(const o of stage.props||[])landing(c,o,rnd,night);
    const colonies=[];
    const flora=pigment(981);
    for(const [x,y] of wild.concat([[4050,1630],[3860,1301],[1820,2270],[970,2390],[430,907]])){
      if(night){
        const u=x+85,v=y+18;
        pool(c,u,v-24,109,73,'#12d4eb87');
        for(let j=0;j<9;j++){
          const d=(j-4)*12+flora()*11,h=19+flora()*44;
          c.save();c.translate(u+d*.35,v);c.scale(1,h/55);c.rotate(d*.021);
          const tip='M0 0 C-3 -22 15 -24 0 -55 C24 -35 2 -9 0 0';
          path(c,tip,wash(c,-55,0,'#b7fff4','#37f7d7','#046381'));
          path(c,'M3 -49 Q8 -37 8 -33',null,'#ddfff9',2.6);
          c.restore()
        }
        colonies.push([u,v])
      }else if(x%3!==0)colonies.push([x,y])
    }
    const thumb=canvas(428,241),ctx=thumb.getContext('2d');
    ctx.imageSmoothingQuality='high';ctx.drawImage(backdrop,0,0,thumb.width,thumb.height);
    return {level,width:W,height:H,backdrop,thumb,colonies}
  }

  // Hover between wildflower clusters. Keep wing beats and bioluminescence
  // tied to the visual clock and always behind the warning layer.
  function life(c,s,t,night){
    for(const [x,y] of s.scenery.colonies){
      if(!inView(s,x,y,165))continue;
      const a=x+t*.9;
      if(night){
        pool(c,x,y-37,83,57,'#54ffe7'+Math.round(48+29*sin(a)).toString(16));
        for(let i=0;i<5;i++){
          const f=(t*.25+i*.2+x)%1;
          const u=x+sin(a+i)*39+9*cos(i+a*2),v=y-29-f*53;
          c.save();c.globalAlpha=sin(PI*f)*.85;
          line(c,'#38ffc2',2,u,v,u+3,v-4);
          ellipse(c,u+3,v-4,1.7,1.8,'#c5ffff');
          c.restore()
        }
      }else{
        const dx=x+93*cos(a*.74),dy=y+18*sin(a*1.6);
        pool(c,dx+13,dy+5,14,7,'#29420b87');
        c.save();c.translate(dx,dy-42-11*cos(a*2.4));c.rotate(sin(a)*1.3);
        c.scale(.26+.69*abs(cos(t*10+x)),.83);
        for(let i=0;i<2;i++){
          c.scale(-1,1);
          path(c,'M0 1 Q4 -11 13 -11 Q17 -2 9 1 Q13 10 5 8 Z',x%2?'#ffb322':'#fff7c9','#764531',1.6);
          path(c,'M2 0 Q7 -8 12 -8 L10 -3Z','#ffffd0');
          ellipse(c,7,4,2,2,'#e3760a')
        }
        ellipse(c,0,0,1.8,6,'#59411f');c.restore()
      }
    }
  }

  // Schools under the stream follow its painted current, away from the bridges.
  const moonFish=[[364,966,-.31,101],[1192,887,-.09,105],[1535,741,-.58,111],[2154,557,-.31,118]];
  const shoalFish=[[3210,485,1.58,137],[3275,1860,1.52,122],[4740,1610,1.45,156],[2090,channel(2090),-.02,89]];
  function swimmers(c,s,t,schools){
    for(const [x,y,a,rx] of schools){
      if(!inView(s,x,y,204))continue;
      c.save();c.translate(x,y);c.rotate(a);
      for(let i=0;i<5;i++){
        const phase=t*.19+i*.31+x,dx=sin(phase)*rx,dy=cos(phase)*21+11*sin(t*1.2+i);
        c.save();c.translate(dx,dy);
        c.rotate(Math.atan2(-21*sin(phase),rx*cos(phase)));
        c.scale(.78+.12*i,.59+.06*i);
        c.globalAlpha=.32;
        ellipse(c,0,0,12,5,'#034368');
        c.rotate(.27*sin(t*5+i*2));
        poly(c,[-7,0,-17,-6,-16,5],'#034368');
        ellipse(c,4,-1,4,1,'#83f4de');
        c.restore()
      }
      c.restore()
    }
  }

  // The inner bay retains its original scale and brush detail. The outer
  // coast is baked separately, using a small, mirrored patch of bare turf
  // from each island as pigment under new contours, paths and sand shelves.
  const westFork=x=>channel(x-2400)+1350+min(1,abs(x-2400)/900)*(250*sin(x*.0032)-237);
  const reefSchools=[[1460,westFork(1460),.17,94],[7200,2010,1.52,120],
    [920,230,0,138],[3160,5300,.03,140],[9450,2830,-1.47,127],[5520,4700,1.49,103]];
  function turf(c,img,night){
    const patch=canvas(512,320),b=patch.getContext('2d');
    const left=night?.21:.35,y=night?.611:.13;
    for(const dx of [-1,1])for(const dy of [-1,1]){
      b.save();b.translate(256,160);b.scale(dx,dy);
      b.drawImage(img,left*img.width,y*img.height,.179*img.width,.164*img.height,0,0,257,161);
      b.restore()
    }
    const brush=c.createPattern(patch,'repeat');
    brush.setTransform(new DOMMatrix().rotate(-11).scale(1.91,1.76));
    return brush
  }
  // Three connected shores. Small bends and inlets break up long stretches of
  // tide. Paths deliberately overlap the old shoreline inside the blend zones.
  let outline;
  function contours(){
    if(outline)return outline;
    const land=[
      'M240 540 Q320 265 700 281 C1610 181 1630 380 2060 251 S3080 32 3590 186 S4570 12 5270 273 Q5610 389 5460 831 L5410 1260 Q5560 2660 5410 4270 C5340 4540 5520 5010 5000 5150 C4350 5320 4060 4880 3290 5140 S2250 4820 1640 5020 S380 5240 227 4680 C90 4090 406 3480 240 2860 S379 2080 184 1440 Q96 1040 240 540Z',
      'M5860 1190 C6040 916 5510 286 6300 172 C6890 83 6880 433 7037 970 L7000 3590 Q6950 4190 7060 4480 C7270 5170 6140 5260 5700 4810 Q5440 4510 5820 3900Z',
      'M7350 970 Q7210 277 7650 201 C8120 226 8180 445 8700 197 S9450 533 9310 1100 Q9180 1390 9390 1900 C9570 2400 9140 2540 9340 3300 S9440 4800 9130 4950 C8800 5090 8620 4700 8120 5080 S7510 4720 7530 4130 C7700 3650 7180 3470 7430 2840 S7260 1860 7350 970Z'
    ];
    const garden=[
      'M376 722 C590 730 1100 237 1600 540 S2500 262 2960 425 S3640 222 4380 411 Q5510 360 5190 1160 L5300 3530 Q5230 4300 4550 4500 C3950 4610 3530 4290 3100 4570 S2300 4320 1760 4640 Q890 4850 630 4360 C173 4060 889 3450 515 2920 S617 2140 440 1690 Q210 1330 376 722Z',
      'M6220 550 Q6530 157 6800 731 L6860 3800 C7080 4650 6510 4890 6140 4560 Q5680 4290 6150 3750Z',
      'M7590 1200 C7560 300 8240 1010 8680 584 Q9100 170 8970 1150 Q8840 1630 9100 1830 C9420 2450 8740 2670 9020 3500 Q9380 4320 8710 4480 Q7710 4860 7960 4000 C8160 3500 7430 2650 7740 2230 Q7900 1710 7590 1200Z'
    ];
    // Sample once per bake. Erosion varies along arc length, including bends.
    const breakers=[];
    const erode=(d,shore=false)=>{
      const curve=document.createElementNS('http://www.w3.org/2000/svg','path');
      curve.setAttribute('d',d);const n=curve.getTotalLength(),p=new Path2D();
      for(let t=0;t<n;t+=19){
        const q=curve.getPointAtLength(t);
        const x=q.x+13*sin(t*.022)+5*sin(t*.09)+22*sin(t*.009);
        const y=q.y+14*cos(t*.032)+4*cos(t*.11)+24*cos(t*.008);
        p.lineTo(x,y);
        if(shore&&!(t%57)&&!(x>2400&&x<7210&&y>1350&&y<4050)){
          const next=curve.getPointAtLength(t+30),a=Math.atan2(next.y-q.y,next.x-q.x);
          if(abs(x-5600)>370||abs(y-852)>170){
            if(abs(x-7200)>340||abs(y-4660)>180)breakers.push([x,y,cos(a),sin(a)])
          }
        }
      }
      p.closePath();return p
    };
    return outline={breakers,land:land.map(d=>erode(d,true)),garden:garden.map(d=>erode(d)),test:canvas(1,1).getContext('2d')}
  }
  // Decoration placement only. All shallow channels remain walkable.
  function kindAt(x,y,level=1){
    const a=x-2400,b=y-1350;
    if(a>=85&&b>=90&&a<4730&&b<2610){
      if(a>coastal(b)){
        if(a<inlet(b)||a>cape(b))return 'water';
        return [[3975,195,407,326],[4095,1430,387,524],[3990,2620,430,321]].some(([u,v,w,h])=>((a-u)/w)**2+((b-v)/h)**2<.9)?'land':'sand'
      }
      if(abs(b-channel(a))<57+10*sin(a*.025)+5*cos(a*.061)+27*sin(a*.007))return 'water';
      if(level===2&&abs(b-1090+.27*a-106*sin((a-570)*.0024))<105)return 'water';
      return a>2790?'sand':'land'
    }
    if(x<2520&&abs(y-westFork(x))<90)return 'water';
    const {land,garden,test}=contours();
    if(garden.some(p=>test.isPointInPath(p,x,y)))return 'land';
    return land.some(p=>test.isPointInPath(p,x,y))?'sand':'water'
  }
  function shores(c,night,rnd,grass){
    const {land,garden}=contours();
    const fills=night?['#4488d54f','#6cdfdf77','#e2feff','#626eae','#9fafdd']:['#46ded279','#b6ffe581','#fffee6','#bb9158','#f2cc88'];
    for(const p of land){
      for(const [i,w] of [275,146,92,67,55].entries()){
        c.strokeStyle=fills[i];c.lineWidth=w;c.stroke(p)
      }
      c.fillStyle=night?'#98a2d3':'#f8df9f';c.fill(p)
    }
    for(const p of garden){
      for(const [j,w] of [170,101,42].entries()){
        c.lineWidth=w;c.strokeStyle=night?['#4c5fb22b','#576cb04c','#6e7eba86'][j]:['#c3c95e55','#bfd15f77','#abc94d95'][j];c.stroke(p)
      }
      c.fillStyle=grass;c.fill(p);
      c.fillStyle=night?'#20105572':'#247f6b46';c.fill(p)
    }
    for(const [x,y,dx,dy] of contours().breakers){
      const j=rnd();
      if(j<.29){
        stone(c,x-dy*26,y+dx*26,9+j*58,night?shale:sand,rnd);
        stone(c,x-dy*42,y+dx*42,5+j*30,night?shale:sand,rnd)
      }
      for(let i=0;i<6;i++){
        const u=x+(rnd()-.5)*53+dy*40,v=y+(rnd()-.5)*45-dx*40;
        ellipse(c,u,v,2+rnd()*7,1+rnd()*4,'#fdffe87e')
      }
    }
    for(let i=0;i<280;i++){
      const x=rnd()*9500,y=rnd()*5400;
      if(x>2550&&x<6940&&y>1450&&y<3920)continue;
      if(kindAt(x,y)!=='land')continue;
      const col=night?['#27238b76','#632ab86e','#04cdbe70','#073d8671']:['#ffe96c84','#acc54379','#14715286','#47613c76'];
      pool(c,x,y,290+rnd()*540,200+rnd()*330,col[i%4])
    }
  }
  function estuary(c,rnd,night){
    const creek=new Path2D();
    c.save();c.clip(contours().land[0]);
    for(let x=-90;x<2730;x+=12)creek.lineTo(x,westFork(x));
    for(const [i,w] of [229,200,165,148,101,56].entries()){
      c.strokeStyle=(night?['#46549277','#9db0da','#c1f2fc','#54abc9','#158cc98a','#1561b658']:
        ['#98764e6b','#f2cf8b','#e9fff8','#6bdac1','#00b9ba76','#149ab85c'])[i];
      c.lineWidth=w;c.stroke(creek)
    }
    for(let x=80;x<2500;x+=255+rnd()*137)shallows(c,night,rnd,x,westFork(x),134,63);
    for(let i=0;i<250;i++){
      const x=rnd()*2480,y=westFork(x)+(i%2?-1:1)*(74+29*rnd());
      ellipse(c,x,y,2+7*rnd(),2+rnd()*3,'#fff6d89c');
      if(!(i%6))stone(c,x+9,y,5+12*rnd(),night?shale:sand,rnd)
    }
    c.restore()
  }
  const pockets=[[2760,830],[4740,700],[1520,1610],[610,4080],[7600,3460],[4870,4790],[8190,4970]];
  function outerBay(s,level,decor){
    const {width:W,height:H}=s,night=level===2,ox=(W-4800)/2,oy=(H-2700)/2;
    const within=o=>o.x>=ox&&o.x<ox+4800&&o.y>=oy&&o.y<oy+2700;
    const local=items=>items.filter(within).map(o=>({...o,x:o.x-ox,y:o.y-oy}));
    const old=create({a:s.a,width:4800,height:2700,expanded:true,props:local(s.props||[])},level,local(decor));
    const inner=old.backdrop,fade=inner.getContext('2d');
    // A brief crossfade around all four edges hides the old square boundary.
    fade.save();fade.globalCompositeOperation='destination-out';
    for(const [x,y,u,v] of [[0,0,186,0],[4800,0,4688,0],[0,0,0,201],[0,2700,0,2499]]){
      const g=fade.createLinearGradient(x,y,u,v);
      g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
      fade.fillStyle=g;fade.fillRect(0,0,4800,2700)
    }
    fade.restore();
    const backdrop=canvas(W*.45,H*.45),c=backdrop.getContext('2d');
    c.scale(.45,.45);c.lineCap=c.lineJoin='round';
    const rnd=pigment(42978+level),img=night?s.a.reef:s.a.coast;
    const colonies=old.colonies.map(([x,y])=>[x+ox,y+oy]);
    c.fillStyle=wash(c,0,H,...(night?['#214376','#225b9f','#237497','#362473']:['#139eb9','#2dccbd','#248baa','#13b8b9']));
    c.fillRect(0,0,W,H);
    for(let i=0;i<66;i++){
      const x=i<29?[131,5600,7190,9460][i%4]+rnd()*50:rnd()*W;
      const y=i<29?rnd()*H:i%2?rnd()*250:H-rnd()*303;
      shallows(c,night,rnd,x,y,157+rnd()*161,85+rnd()*71)
    }
    shores(c,night,rnd,turf(c,img,night));
    estuary(c,rnd,night);
    // Highlight and shadow flecks break up the low-tide flats.
    const speck=canvas(322,247),d=speck.getContext('2d');
    for(let i=0;i<290;i++){
      const x=rnd()*322,y=rnd()*247;
      ellipse(d,x,y,.6+2.5*rnd(),.5+1.1*rnd(),i%3?'#fff8dc4e':'#433c7c33')
    }
    const salt=c.createPattern(speck,'repeat');
    salt.setTransform(new DOMMatrix().scale(2));
    c.fillStyle=salt;c.fillRect(0,0,W,H);
    const stamps=[verge(night,rnd,true),verge(night,rnd,false)],shadeTile=canopy(rnd);
    const cluster=(x,y,j)=>{
      pool(c,x,y,245,116,night?'#07357196':'#27622f65');
      c.save();c.translate(x,y);c.scale(j%3?1:-1,.81+.38*rnd());c.rotate((rnd()-.5)*.46);
      const w=121+rnd()*100;
      c.drawImage(stamps[j%2],-w*.5,-w*.38,w,w*.66);
      if(j%4)c.drawImage(stamps[1-j%2],-136-rnd()*20,-41,117,90);
      c.restore();
      if(!(j%3))colonies.push([x,y])
    };
    for(let j=0;j<342;j++){
      const x=rnd()*W,y=rnd()*H;
      if(within({x,y}))continue;
      const ground=kindAt(x,y,level);
      if(ground==='land'){
        if(j%3===0)c.drawImage(shadeTile,x-430,y-230,848,505);
        cluster(x,y,j)
      }else if(ground==='sand'){
        for(let n=0;n<5;n++)stone(c,x+53*rnd(),y+34*rnd(),4+rnd()*17,night?shale:sand,rnd)
      }
    }
    const shadeTree=night?null:trees(s.a);
    for(const o of decor){
      if(within(o))continue;
      if(!night&&o.prop===0)shade(c,s,o,shadeTree);
      pool(c,o.x,o.y,o.w*.89,o.w*.39,night?'#08226295':'#48662273');
      if(o.w>141&&kindAt(o.x,o.y,level)==='land')cluster(o.x+61,o.y,0)
    }
    for(const route of [[600,592,810,629,984,754,13],[1490,818,1580,770,1910,597,15],[1504,1470,2110,1275,2580,1760,31],
      [958,1120,779,1305,641,1552,15],[805,1860,1050,2037,920,2350,16],[1050,2440,1410,2360,1750,2490,18],
      [2155,2430,2390,2360,2750,2200,14],[745,3490,912,3760,720,3910,14],[3130,810,3340,684,3540,605,12],
      [3970,660,4300,877,4610,761,18],[4990,742,5000,1064,4790,1530,22],[6170,866,6320,776,6570,801,11],
      [7900,710,8130,767,8350,924,13],[8800,752,8760,1120,8690,1540,18],[7680,2010,7870,2240,7920,2390,10],
      [8200,2590,8540,2390,8730,2270,14],[8610,2920,8800,3100,8540,3410,13],[7820,3440,8020,3620,8250,3590,12],
      [1660,4690,1440,4800,1220,4820,13],[2080,4370,2260,4310,2680,4590,17],[3200,4570,3480,4720,3720,4670,15],
      [4040,4630,4390,4410,4720,4660,18],[5980,4480,6220,4510,6440,4690,11],[8120,4460,8380,4200,8640,4330,16]]){
      c.save();c.beginPath();c.moveTo(route[0],route[1]);c.quadraticCurveTo(...route.slice(2,6));
      const wash=c.createLinearGradient(route[0],route[1],route[4],route[5]),dye=night?'#6ad9ee':'#ffdd89';
      for(const k of [0,.31,.73,1])wash.addColorStop(k,dye+(k===0||k===1?'00':night?'21':'2e'));
      c.strokeStyle=wash;
      for(const w of [71,51,31]){
        c.lineWidth=w;c.stroke()
      }
      c.restore();
      trail(c,rnd,night,route)
    }
    // Shell beds are shallow rock bowls. Sand sites have a warmer, dry lip.
    // Keep all three candidate positions for each resource in one depression.
    for(const [j,[x,y]] of pockets.entries()){
      const wet=j<3;
      c.save();c.translate(x,y);
      pool(c,0,0,376,250,night?'#4336878c':'#c68d357a');
      const p=new Path2D();
      for(let k=0;k<132;k++){
        const a=k*TAU/132,r=1+.153*sin(3*a+j)+.046*cos(7*a)+.026*sin(21*a);
        p.lineTo(224*r*cos(a),147*r*sin(a))
      }
      p.closePath();
      for(const [n,w] of [66,33,10].entries()){
        c.lineWidth=w;c.strokeStyle=(night?['#7c7abd54','#aea3d69b','#fbd9f9be']:['#dfbc7265','#f7d391c8','#fffcd7c5'])[n];c.stroke(p)
      }
      c.fillStyle=wet?(night?'#329ebd':'#65d6c4'):night?'#aca8d8ab':'#f9db9fbb';c.fill(p);
      c.save();c.clip(p);
      if(wet)shallows(c,night,rnd,0,0,193,115);
      else{c.fillStyle=salt;c.fill(p)}
      c.restore();
      for(let k=0;k<29;k++){
        const a=rnd()*TAU,r=1+.153*sin(3*a+j)+.046*cos(7*a)+rnd()*.24;
        stone(c,224*r*cos(a),147*r*sin(a),5+rnd()*(k%7?10:27),night?shale:sand,rnd)
      }
      c.restore()
    }
    // The full atlas is also the chart source. Reuse the high detail inner
    // raster only in the camera window, outside its transparent perimeter.
    c.drawImage(inner,ox,oy,4800,2700);
    for(const [x,y,n,a] of [[930,westFork(930),16,-.18],[2095,westFork(2095),18,.34],
      [5614,852,24,1.56],[7190,1760,22,1.42],[7214,3170,29,1.55],[5480,4550,23,1.4],[7280,4660,28,1.54]])jetty(c,x,y,n,a,night,rnd);
    jetty(c,7450,4980,21,PI/2,night,rnd);
    if(!night){
      bunting(c,1270,1140,397,-40);
      bunting(c,8000,3184,383,28);
      bunting(c,2210,4750,408,-41)
    }
    for(const o of s.props||[])if(!within(o))landing(c,o,rnd,night);
    const thumb=canvas(856,482),m=thumb.getContext('2d');
    m.imageSmoothingQuality='high';m.drawImage(backdrop,0,0,856,482);
    return {level,width:W,height:H,backdrop,thumb,colonies,inner,ox,oy}
  }
  // Small original brush stamps drawn at world resolution. This layer is
  // shared by every visible section of an island, never a third island map.
  const stamp=176,rows=6;
  function petals(c,night,rnd,j){
    const leaf=night?['#1c728b','#36559a','#527cb7','#257f88']:['#607f29','#679842','#83a437','#4b803d'];
    const col=night?'#62dece':'#cad958';
    pool(c,1,8,81,38,night?'#0b175f91':'#1c4c2984');
    for(let i=0;i<27;i++){
      const x=rnd()*99-51,y=rnd()*21-1,h=8+rnd()*(i<18?30:13);
      c.save();c.translate(x,y);c.rotate(.8*x/52+rnd()-.5);c.scale(.6+rnd()*.38,(i<18?1:.82)*h/31);
      const shade=wash(c,-29,0,col,leaf[i%4],night?'#1c4571':'#46732b');
      path(c,'M0 1 Q-11 -16 1 -34 Q13 -9 0 1Z',shade,night?'#12226280':'#375b2780',1.15);
      path(c,'M0 -1 Q-2 -13 1 -31 Q4 -18 0 -1Z',night?'#45ede271':'#dceb5c9c');
      path(c,'M-4 -17 Q-2 -26 1 -31',null,night?'#b0fff4bd':'#fbf187b3',1.45);
      c.restore()
    }
    if(night&&j%2===0){
      c.save();c.translate(-13,3);c.rotate(.28);
      pool(c,3,-26,61,58,'#c07afd60');
      for(const [w,ink] of [[11,'#173678'],[8,'#c07ddb'],[4,'#f1baf6']]){
        path(c,'M0 1 Q-9 -18 -3 -30 Q1 -40 -2 -58 M-4 -31 Q-22 -27 -28 -46 M-13 -32 L-11 -49 M-3 -18 Q22 -27 18 -43 M14 -31 Q27 -27 31 -38',null,ink,w)
      }
      for(const [x,y] of [[-2,-58],[-11,-49],[-28,-46],[18,-43],[31,-38]])ellipse(c,x,y,3.2,3.2,'#fff0fb');
      c.restore()
    }else if(j!==2){
      for(let k=0;k<3+j%2;k++){
        const x=23*k-32+rnd()*11,y=-13-rnd()*16;
        c.save();c.translate(x,y);c.rotate(1.6*rnd());
        const r=.58+.55*rnd();c.scale(r,r*.8);
        if(night)pool(c,0,0,28,26,'#52ffefa7');
        for(let m=0;m<5;m++){
          c.rotate(TAU/5);
          path(c,'M0 1 C-16 -13 12 -19 0 1Z',wash(c,-12,0,night?'#f2ffff':j===5?'#ffb642':'#fffee7',night?'#4cd9f3':'#f4ce84'),night?'#278bb4':'#867431',.86)
        }
        ellipse(c,0,1,4.3,4.5,'#915520');ellipse(c,0,-.5,3.5,3.8,'#ffba21');
        ellipse(c,-1,-2,1.6,1.7,'#fffba5');c.restore()
      }
    }
  }
  function outcrop(c,night,rnd,j){
    const ink=night?'#173a72':'#685953';
    const colours=night?['#89bfeb','#5b8ccc','#4867a6','#38448d']:['#eecf9f','#cbad8e','#ac9380','#827070'];
    pool(c,0,17,85,39,night?'#143164ca':'#47422fa8');
    for(let i=0;i<(j%2?5:3);i++){
      c.save();
      c.translate([1,-38,37,-27,18][i]+rnd()*9-4,[2,10,14,24,26][i]);
      const s=(.78+rnd()*.34)*[1,.64,.68,.29,.32][i];
      c.scale(s*(j===3?.69:j===4?1.22:1),s*(.76+rnd()*.39)*(j===5?.62:j===3?1.25:1));c.rotate(rnd()*.21-.1);
      path(c,'M-42 9 L-39 -13 L-21 -31 Q-4 -36 22 -28 L36 -18 Q44 -8 41 6 L36 16 L4 21 L-20 20Z',
        wash(c,-30,19,...colours),ink,2.3);
      poly(c,[-40,3,-38,-13,-21,-30,-17,-8,-26,9],colours[1]);
      poly(c,[15,18,24,-11,36,-18,41,1,36,14],ink+'8a');
      poly(c,[-33,-16,-17,-32,9,-33,24,-25,13,-15,-17,-9],colours[0]);
      line(c,night?'#d0fbff':'#fff1c4',2.35,-30,-18,-16,-28,7,-31);
      line(c,ink+'97',1.7,-19,18,-14,-5,4,-10,13,-19);
      line(c,colours[0],1.6,-19,-3,6,-11);
      for(let k=0;k<32;k++){
        const x=rnd()*64-32,y=rnd()*31-16;
        ellipse(c,x,y,.58+rnd()*2,.5+rnd(),k%2?colours[0]+'89':ink+'3f')
      }
      if((i+j)%3===1){
        for(let n=0;n<8;n++){
          const x=rnd()*24-27,y=rnd()*11-18;
          ellipse(c,x,y,4+rnd()*5,3+rnd()*3,night?'#20858c':'#859245');
          ellipse(c,x-1,y-2,3,1.9,night?'#57ded3':'#c8d658')
        }
      }
      c.restore()
    }
    if(j===0){
      c.save();c.translate(11,-21);c.rotate(-.48);
      const pts=[];
      for(let k=0;k<10;k++){const a=k*PI/5,r=k%2?7:18;pts.push(r*cos(a),r*sin(a)*.79)}
      poly(c,pts,night?'#ce86d5':'#ed9257',ink,1.9);
      for(let k=0;k<5;k++)ellipse(c,pts[k*4]*.52,pts[k*4+1]*.52,1.5,1.4,'#ffdd9d');c.restore()
    }
  }
  function beach(c,night,rnd,j){
    const dark=night?'#423783':'#bf8556',salt=night?'#dacbff':'#fff7cc';
    for(let k=0;k<65;k++){
      const x=rnd()*145-73,y=rnd()*64-29;
      ellipse(c,x,y,1+rnd()*3,.6+rnd()*1.3,k%3?dark+'53':salt+'c4')
    }
    for(let i=0;i<1+j%3;i++){
      const x=rnd()*73-35,y=rnd()*40-22;
      c.save();c.translate(x,y);c.rotate(rnd()*5);
      const scale=i===0?.78+.3*rnd():.27+rnd()*.41;c.scale(scale,scale);
      ellipse(c,1,2,17,13,dark+'70');
      if((j+i)%2){
        path(c,'M-5 11 Q-30 -12 -9 -11 Q-4 -18 1 -14 Q10 -18 13 -8 Q22 -5 6 11 L6 14 L-6 14Z',
          wash(c,-15,12,salt,night?'#eeaedb':'#edab78',salt),dark,1.6);
        for(let k=-2;k<=2;k++){
          line(c,dark+'9e',1.3,k*1.4,10,k*6,-11+abs(k)*2);
          line(c,salt,1.7,k*1.4+1,7,k*6+1,-10+abs(k)*2)
        }
      }else{
        ellipse(c,-1,-2,14,12,night?'#ddabd9':'#f7c78f',dark,1.5);
        path(c,'M-11 2 C-20 -13 5 -20 9 -6 Q13 7 -1 6 Q-9 4 -4 -3 Q0 -7 2 -2',null,salt,4.5);
        path(c,'M-12 2 C-16 -11 8 -19 8 0 Q6 10 -3 6 Q-10 0 -2 -4',null,dark,1.6)
      }
      c.restore()
    }
  }
  function windmarks(c,night,rnd,j){
    const dark=night?'#15317461':'#315b256b',light=night?'#7ae4e883':'#f0fd7985';
    for(let i=0;i<12;i++){
      const x=rnd()*122-64,y=rnd()*117-57;
      for(let k=0;k<6;k++){
        c.save();c.translate(x+5*k,y+7*rnd());c.rotate((k-1)*.32);
        const h=3+rnd()*9;
        c.beginPath();c.moveTo(-3,2);c.quadraticCurveTo(-4,-h*.5,2,-h);c.lineTo(1,1);
        c.fillStyle=k%2?light:dark;c.fill();c.restore()
      }
    }
    for(let i=0;i<43;i++){
      const x=rnd()*140-71,y=rnd()*119-62;
      line(c,i%3?light:dark,.9+rnd()*1.8,x,y,x+2+6*rnd(),y-2)
    }
  }
  function swash(c,night,rnd,j){
    const chalk=night?'#bef7ff':'#fffff1';
    pool(c,0,6,85,31,night?'#41cded87':'#cffff685');
    for(let k=0;k<2;k++){
      const y=4-23*k,r=k*12;
      c.beginPath();c.moveTo(-73+r,y);
      let x=-73+r;
      for(let i=0;i<5;i++){
        const len=(147-r*2)*.2;
        c.quadraticCurveTo(x+len*.55,y+4+rnd()*9,x+len,y+6*sin(i*5+j));
        x+=len
      }
      c.strokeStyle=chalk+(k?'60':'d2');c.lineWidth=k?1.1:2.8;c.stroke()
    }
    for(let i=0;i<100;i++){
      const x=rnd()*139-70,y=(rnd()-.62)*rnd()*59,w=.6+3*rnd();
      ellipse(c,x,y,w,w*.67,chalk+(i%2?'b8':'70'))
    }
  }
  function current(c,night,rnd,j){
    const hue=night?'#78c2ea':'#bbfff4';
    pool(c,0,0,85,68,night?'#0c64b771':'#018da050');
    for(let i=0;i<12;i++){
      const x=rnd()*97-67,y=rnd()*118-63,w=3+15*rnd();
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+w,y-rnd()*9,x+w*2,y-1);
      c.quadraticCurveTo(x+w*.84,y+1,x,y);
      c.fillStyle=hue+(i%4?'4a':'80');c.fill()
    }
    for(let i=0;i<7;i++){
      const x=rnd()*130-65,y=rnd()*128-64,r=1+rnd()*3;
      ellipse(c,x,y,r,r*.84,hue+'40',hue+'ac',1.2);
      ellipse(c,x-1,y-1,1.2,.84,'#ffffdec0')
    }
  }
  function inkAtlas(night){
    const sheet=canvas(stamp*6,stamp*rows),c=sheet.getContext('2d');
    const rnd=pigment(night?29710:53918);
    c.lineJoin=c.lineCap='round';
    for(const [row,draw] of [windmarks,petals,beach,outcrop,current,swash].entries()){
      for(let j=0;j<6;j++){
        c.save();c.translate((j+.5)*stamp,(row+.5)*stamp);
        c.beginPath();c.rect(-86,-86,172,172);c.clip();
        draw(c,night,rnd,j);c.restore()
      }
    }
    return sheet
  }
  const cell=480;
  function detailGrid(s,night){
    const sc=s.scenery,ink=sc.ink=inkAtlas(night);
    const rnd=pigment(night?910382:4359043),cols=Math.ceil(s.width/cell);
    const bins=Array.from({length:cols*Math.ceil(s.height/cell)},()=>[]);
    const {land,garden,breakers}=contours();
    // One temporary 480x270 material lookup per island, derived from the
    // same shapes as the map. No readback from a live frame or art image.
    const map=canvas(480,270),m=map.getContext('2d',{willReadFrequently:true});
    m.scale(.05,.05);m.fillStyle='#f00';
    for(const area of land)m.fill(area);
    m.fillStyle='#0f0';
    for(const area of garden)m.fill(area);
    for(const [i,[x,y]] of pockets.entries()){
      m.beginPath();m.ellipse(x,y,261,184,0,0,TAU);m.fillStyle=i<3?'#00f':'#f00';m.fill()
    }
    const ground=m.getImageData(0,0,480,270).data;
    const bridges=[[930,westFork(930),127,228],[2095,westFork(2095),147,264],[5614,852,340,136],
      [7190,1760,318,154],[7214,3170,403,144],[5480,4550,340,147],[7280,4660,366,144],[7450,4980,300,122]];
    for(const o of s.props||[])bridges.push([o.x,o.y,137,97]);
    for(const o of s.reserved||[]){
      const radius=o.kind==='garden'?405:o.kind==='nest'?272:166;
      bridges.push([o.x,o.y,radius,radius*.9])
    }
    const clear=(x,y)=>bridges.some(([u,v,w,h])=>abs(x-u)<w&&abs(y-v)<h);
    function add(x,y,row,k,a,angle=0){
      if(x<0||y<0||x>=s.width||y>=s.height||clear(x,y))return;
      if(x>2310&&x<7290&&y>1260&&y<4140)return;
      const bin=bins[Math.floor(x/cell)+Math.floor(y/cell)*cols];
      bin.push({x,y,sx:stamp*Math.floor(rnd()*6),sy:row*stamp,size:k*stamp,alpha:a,angle})
    }
    for(let i=0;i<4340;i++){
      const x=rnd()*s.width,y=rnd()*s.height,k=4*(Math.floor(x/20)+Math.floor(y/20)*480);
      if((x>2310&&x<7290&&y>1260&&y<4140)||clear(x,y))continue;
      const river=x<2490&&abs(y-westFork(x))<87;
      const lawn=!river&&ground[k+1]>124,sand=!river&&ground[k]>124;
      const scale=.55+rnd()*.59;
      if(lawn){
        add(x,y,0,scale,.32+rnd()*.39);
        if(i%6===0)add(x,y,1,scale*.79,.93)
      }else if(sand){
        if(i%3===1)add(x,y,2,scale,.79);
        if(i%21===0)add(x,y,3,scale*.81,.89)
      }else if(ground[k+2]>124){
        // A pool is only 300 units across. Avoid carrying wavelets uphill.
        if(pockets.some(([u,v],j)=>j<3&&abs(x-u)<100&&abs(y-v)<57))add(x,y,4,.71,.78);
        else rnd() // Keep the independent coast sequence aligned.
      }else add(x,y,4,scale*1.28,.7)
    }
    // Ornament the drift line. Each spray follows its own outward normal.
    for(const [x,y,dx,dy] of breakers){
      const a=Math.atan2(dy,dx),r=42+6*rnd();
      add(x+r*dy,y-r*dx,5,.69+rnd()*.41,.79,a);
      if(rnd()<.22)add(x+118*dy,y-118*dx,5,.5+rnd()*.45,.38,a+.06);
      if(rnd()<.145)add(x-dy*23,y+dx*23,3,.54+rnd()*.61,.95)
    }
    for(const [x,y] of sc.colonies)if(ground[4*(Math.floor(x/20)+Math.floor(y/20)*480)+1]>124)add(x,y,1,1.05,.92);
    return {bins,cols,ink}
  }
  function detail(c,s,night){
    const {bins,cols,ink}=s.scenery.detail??=detailGrid(s,night);
    const hw=(s.halfW??880)+170,hh=(s.halfH??495)+165;
    if(s.x-hw>2350&&s.x+hw<7250&&s.y-hh>1270&&s.y+hh<4130)return;
    const l=max(0,Math.floor((s.x-hw)/cell)),r=min(cols-1,Math.floor((s.x+hw)/cell));
    const top=max(0,Math.floor((s.y-hh)/cell)),bottom=min(bins.length/cols-1,Math.floor((s.y+hh)/cell));
    c.save();
    for(let j=top;j<=bottom;j++)for(let i=l;i<=r;i++){
      for(const mark of bins[j*cols+i]){
        const {x,y,sx,sy,size,alpha,angle}=mark;
        if(!inView(s,x,y,157))continue;
        c.globalAlpha=alpha;
        if(angle){
          c.save();c.translate(x,y);c.rotate(angle);
          c.drawImage(ink,sx,sy,stamp,stamp,-size*.5,-size*.5,size,size);c.restore()
        }else c.drawImage(ink,sx,sy,stamp,stamp,x-size*.5,y-size*.5,size,size)
      }
    }
    c.restore()
  }

  function drawBay(s,t,night){
    const {ox,oy,inner}=s.scenery,c=s.c;
    const x=s.x-ox,y=s.y-oy;
    const hw=s.halfW??880,hh=s.halfH??495;
    if(x+hw>-20&&x-hw<4820&&y+hh>-15&&y-hh<2715){
      c.save();c.translate(ox,oy);
      const a=max(200,x-hw-25),b=max(210,y-hh-30),w=min(4430,x+hw+25)-a,h=min(2490,y+hh+30)-b;
      if(w>0&&h>0)c.drawImage(inner,a*.8,b*.8,w*.8,h*.8,a,b,w,h);
      const camera={x,y,halfW:hw,halfH:hh,width:4800,height:2700,expanded:true,scenery:s.scenery};
      if(night)swimmers(c,camera,t,moonFish);
      swimmers(c,camera,t,shoalFish);
      if(x+hw>4330){
        // Keep the original east coast foam below the two new crossings.
        c.beginPath();c.rect(0,0,4800,2700);
        for(const [u,v,l,a] of [[7190,1760,22,1.42],[7214,3170,29,1.55]]){
          c.save();c.translate(u-ox,v-oy);c.rotate(a);c.rect(-99,-l*12,198,l*24);c.restore()
        }
        c.clip('evenodd')
      }
      surf(c,camera,t);c.restore()
    }
    // Drift with each bank's own tangent. Drawing only the short moving
    // crests keeps high frequency details sharp on the half-scale outer bake.
    c.save();c.lineCap='round';
    if(x-hw>-880&&x+hw<4720&&y-hh>15&&y+hh<2685){
      c.restore();life(c,s,t,night);return
    }
    for(const [u,v,dx,dy] of contours().breakers){
      if(!inView(s,u,v,119))continue;
      const phase=t*1.52+(u+v)*.013, wave=cos(phase),d=41+11*wave;
      const x=u+d*dy,y=v-d*dx,len=18+6*sin(phase);
      c.globalAlpha=.62+.29*wave;
      line(c,'#f6fff6',2.7,x-dx*len,y-dy*len,x+3*dy,y-3*dx,x+dx*len,y+dy*len);
      ellipse(c,x+dy*9+dx*13,y-dx*9+dy*13,2.8,1.8,'#ffffff');
      if(wave>.5)BayDraw.star(c,x+dy*38,y-dx*38,10*(wave-.5),'#fffce5')
    }
    c.restore();
    swimmers(c,s,t,reefSchools);
    life(c,s,t,night)
  }

  // Give the otter room at the physical world limit. Extend only the unwalkable
  // water beyond the baked map with a dark tide and short, irregular highlights.
  // Local coordinates point seaward along +y, mirrored for the opposite bank.
  function offshore(c,s,night,t){
    const {width:W,height:H,halfW:w,halfH:h}=s;
    function bank(side,x,y,a,mid,span){
      c.save();c.translate(x,y);c.rotate(a);
      const lo=mid-span-48,hi=mid+span+48;
      const dye=night?'#194277':'#169cb3';
      const g=c.createLinearGradient(0,-77,0,247);
      g.addColorStop(0,dye+'00');g.addColorStop(.238,dye);
      g.addColorStop(.56,night?'#192b62':'#0b7297');g.addColorStop(1,night?'#0a173d':'#0a3d69');
      c.fillStyle=g;c.fillRect(lo,-77,hi-lo,Math.max(324,h+88));
      // Ripples remain anchored to the same world samples as the camera pans.
      const first=Math.floor((lo-105)/58),end=Math.ceil((hi+105)/58);
      c.lineCap='round';
      for(let i=first;i<=end;i++){
        const u=i*58,b=sin(i*11.72+side*13),phase=t*1.35+u*.021;
        for(let j=0;j<4;j++){
          const y=43*j+16+14*cos(phase+j*11.8)+b*11,x=u+31*sin(i*7+j*12.8);
          const l=7+22*(1+sin(phase*.32+j));
          c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y+7,x+l*.8,y-2);
          c.strokeStyle=j===0?'#b9ffed50':j%2?'#04143730':'#e1fcff2e';
          c.lineWidth=j===0?2.6:4.1;c.stroke();
        }
      }
      c.restore()
    }
    if(s.x<w+108)bank(0,0,0,PI/2,s.y,h);
    if(s.x>W-w-108)bank(1,W,H,-PI/2,H-s.y,h);
    if(s.y<h+108)bank(2,W,0,PI,W-s.x,w);
    if(s.y>H-h-108)bank(3,0,H,0,s.x,w)
  }

  function draw(s,t,level,decor){
    const W=s.width,H=s.height;
    // New exploration sites remove trees and their shadows on each island.
    // Never keep the previous voyage's baked clearings on a same-island retry.
    const layout=s.vast&&s.explore===true?s.reserved:undefined;
    if(s.scenery?.level!==level||s.scenery.width!==W||s.scenery.height!==H||s.scenery.layout!==layout){
      s.scenery=s.vast?outerBay(s,level,decor):create(s,level,decor);
      if(layout)s.scenery.layout=layout
    }
    const c=s.c;
    const img=s.scenery.backdrop;
    if(s.vast){
      const hw=(s.halfW??880)+25,hh=(s.halfH??495)+30;
      const x=max(0,s.x-hw),y=max(0,s.y-hh),w=min(W,s.x+hw)-x,h=min(H,s.y+hh)-y;
      c.drawImage(img,x*.45,y*.45,w*.45,h*.45,x,y,w,h)
    }else c.drawImage(img,0,0,W,H);
    // A one-texel bleed at each outer border covers recoil near a camera clamp.
    if(s.roaming)offshore(c,s,level===2,t);
    else {
    if(s.x<=900)c.drawImage(img,0,0,1,img.height,-16,0,16,H);
    if(s.x>=W-900)c.drawImage(img,img.width-1,0,1,img.height,W,0,16,H);
    if(s.y<=515)c.drawImage(img,0,0,img.width,1,-16,-16,W+32,16);
    if(s.y>=H-515)c.drawImage(img,0,img.height-1,img.width,1,-16,H,W+32,16);
    }
    if(s.vast){
      if(s.explore===true)detail(c,s,level===2);
      return drawBay(s,t,level===2)
    }
    if(level===2)swimmers(c,s,t,moonFish);
    if(s.expanded)swimmers(c,s,t,shoalFish);
    surf(c,s,t);
    life(c,s,t,level===2)
  }
  globalThis.BayScenery=Object.freeze({draw,kindAt})
})();


