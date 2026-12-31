// Hand-inked shore props. Only their immutable layers are cached; the
// pointer, shelter and selected crate derive from this exact simulation tick.
(() => {
  'use strict';
  const {PI,cos,sin,abs,min,max,hypot}=Math,T=PI*2;
  const {path:P,ellipse:E,poly:Q,star,glow,canvas}=BayDraw,C=BayVentures.cfg;
  const ink='#422738',sea='#153a51',cream='#fff7d2',gold='#ffcb58',mint='#8dfff1',hot='#ff8968';
  const cache=new Map(),both=[-1,1];
  function paint(c,y,h,...colors){
    const a=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
  }
  function wire(c,col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  function oval(c,x,y,w,h,col,t,a=0,b=T){
    c.beginPath();c.ellipse(x,y,w,h,0,a,b);wire(c,col,t)
  }
  function band(c,r,col,t,a=0,b=T){oval(c,0,0,r,r,col,t,a,b)}
  function metal(c,y,h){return paint(c,y,h,'#fff3b7',gold,'#b66941','#fec16a')}
  function stamp(c,key,w,h,at,draw){
    let tile=cache.get(key);
    if(!tile){
      tile=canvas(Math.ceil(1.35*w),Math.ceil(1.35*h));
      const b=tile.getContext('2d');b.scale(1.35,1.35);b.translate(w/2,at);
      b.lineJoin=b.lineCap='round';draw(b);
      b.globalCompositeOperation='source-atop';
      // Small, stable spots in the pigment, never drawing gameplay RNG.
      for(let i=0;i<w*h*.009;i++){
        E(b,w*((i*.752163)%1-.5),h*((i*.411569)%1)-at,1+i%3,.5+(i%4)*.19,i%3?'#ffefb518':'#16284318')
      }
      cache.set(key,tile)
    }
    c.drawImage(tile,-w/2,-at,w,h)
  }
  function grounding(c,w,h){
    c.save();c.scale(w,h);
    const shade=c.createRadialGradient(0,0,.1,0,0,1);
    shade.addColorStop(0,'#15243b76');shade.addColorStop(.52,'#18253950');
    shade.addColorStop(1,'#162b4600');
    E(c,0,0,1,1,shade);c.restore()
  }
  function stone(c,x,y,s=1){
    c.save();c.translate(x,y);c.scale(s,s);
    E(c,0,6,36,12,'#0b2c4685');
    Q(c,[-31,4,-24,-29,-4,-46,14,-43,30,-16,25,5,8,11,-17,10],
      paint(c,-40,48,'#98cfbb','#587e91','#424767'),sea,3.4);
    Q(c,[-30,4,-23,-29,-3,-17,-9,6,-20,8],'#739fa1');
    Q(c,[-23,-29,-4,-45,14,-42,9,-30,-3,-17],'#cbe1b9');
    Q(c,[13,-42,28,-16,24,3,11,8,15,-13,9,-29],'#374d74');
    P(c,'M-22 -29L-4 -44L12 -41M-22 -29L-4 -19L3 -25',null,'#fff2bb',2.6);
    P(c,'M-14 4L-12 -7L-17 -12M5 -15L3 -8L9 -2',null,'#21364e88',1.7);
    for(let j=0;j<13;j++){
      const x=sin(j*7.19)*17,y=-17+cos(j*2.41)*16;
      E(c,x,y,1.8+j%4,1.1+j%2,j%2?'#b8dfb44f':'#37536e42')
    }
    for(let k=0;k<4;k++){
      const x=-21+k*4,y=-6+k*2;
      E(c,x,y,5,3,sea);E(c,x,y-1,3.8,2.7,k%2?'#8dcc85':'#3d8d7a')
    }
    c.restore()
  }
  function dew(c,x,y,r,blue=false){
    E(c,x,y,r,r,paint(c,y-r,r*2,cream,blue?'#66efe6':'#ffd67b',blue?'#157a9d':'#d66341'),ink,2);
    oval(c,x,y,r,r,ink,1.7);E(c,x-r*.23,y-r*.35,r*.32,r*.23,cream)
  }
  function rope(c,d,w=5){
    P(c,d,null,ink,w+2);P(c,d,null,'#d09451',w);
    P(c,d,null,'#ffde93',w*.4);c.setLineDash([1,6]);P(c,d,null,'#875131aa',w);c.setLineDash([])
  }
  function boat(c){
    // Persimmon-striped canopy, a sleepy white harbour seal and wicker hull.
    E(c,0,-2,125,26,'#1530465c');E(c,0,0,106,18,'#18234566');
    for(const x of [-75,75]){
      Q(c,[x-5,-30,x-5,-129,x+6,-129,x+6,-30],'#99553b',ink,3);
      P(c,'M'+(x-3)+' -34v-91',null,'#ffc678',2.5)
    }
    P(c,'M-81 -117L-72 -52L76 -53L80 -117Z',paint(c,-113,70,'#572f3e','#7a4548','#a15137'),ink,3);
    for(let j=-2;j<=2;j++){
      c.save();c.translate(j*29,-116);
      P(c,'M-13 0L-11 25Q0 30 11 25L13 0Z',j%2?'#216976':'#155361',sea,2);
      if(!j)star(c,0,15,7,gold);
      c.restore()
    }
    // Sacks, a tied bottle and driftwood cargo.
    for(const d of both){
      c.save();c.scale(d,1);c.translate(66,-48);
      P(c,'M-15 2Q-26 -19 -9 -29L-15 -41L1 -37L12 -41L6 -29Q23 -17 13 1Z',
        paint(c,-40,43,'#f3b872','#cb7142','#743346'),ink,2);
      rope(c,'M-7 -29L6 -29',3.5);star(c,0,-14,6,'#fff2ae');
      c.restore()
    }
    P(c,'M-44 -44Q-47 -82 -23 -89Q2 -102 28 -87Q42 -80 43 -44Z',
      paint(c,-95,58,'#fcf5df','#fff5dd','#e8c08b','#9f6c59'),ink,3);
    P(c,'M-21 -88Q3 -103 23 -87L19 -80Q0 -84 -22 -79Z','#156c73',ink,2);
    P(c,'M-24 -82Q-2 -85 24 -83Q5 -73 -24 -78Z','#63ceb7',ink,1.4);
    Q(c,[-15,-91,2,-107,12,-90],gold,ink,2);dew(c,1,-94,4,true);
    for(const d of both){
      c.save();c.scale(d,1);E(c,28,-60,8,4,'#ffaf8b');
      E(c,18,-68,4.4,5.5,ink);E(c,17,-70,1.7,1.5,cream);
      P(c,'M24 -63L38 -67M25 -60L40 -58',null,'#965042',1.6);
      P(c,'M0 -60Q2 -53 8 -57',null,ink,2);c.restore()
    }
    E(c,0,-63,5,3,ink);
    // Curved woven gunwales.
    P(c,'M-126 -59Q0 -39 126 -59L106 -13Q0 33 -106 -13Z',
      paint(c,-56,62,'#be6842','#a6432d','#7e3c39','#673441'),ink,4);
    for(let i=0;i<3;i++){
      c.save();c.translate(0,i*11);
      P(c,'M-100 -41Q0 -12 100 -41',null,'#713336',3);
      P(c,'M-95 -43Q0 -16 95 -43',null,'#d67b4c',2);c.restore()
    }
    for(let i=-3;i<=3;i++){
      c.save();c.translate(i*28,-38-i*i*.63);c.rotate(i*.13);
      Q(c,[-4,-9,5,-9,4,30,0,35,-4,30],'#8d4638',ink,1.8);
      dew(c,0,1,2.5);c.restore()
    }
    rope(c,'M-124 -57Q0 -34 124 -57',9);
    rope(c,'M-105 -13Q0 28 105 -13',5);
    for(const d of both){
      c.save();c.scale(d,1);c.translate(76,-31);
      E(c,0,0,16,16,'#1f4258');oval(c,0,0,15,15,ink,6);
      oval(c,0,0,15,15,'#fef1bc',4);
      for(let j=0;j<4;j++)oval(c,0,0,15,15,'#f37241',5,j*PI/2,j*PI/2+.68);
      c.restore()
    }
    E(c,0,-28,20,19,ink);E(c,0,-28,17,16,metal(c,-44,33));E(c,0,-28,12,12,'#1d7f85');
    star(c,0,-28,10,cream);
    for(const d of both){
      E(c,d*21,-47,10,6,'#fff2d6');oval(c,d*21,-47,10,6,ink,2)
    }
    P(c,'M-97 -118L-69 -153Q0 -168 69 -153L97 -118Z','#ffd990',ink,3);
    for(let j=-3;j<=3;j++){
      const x=j*27,red=j%2===0;
      c.save();c.translate(x,-118);
      const ox=-j*7;
      Q(c,[-13,0,ox-10,-39+j*j*.6,ox+10,-39+j*j*.6,13,0],
        red?paint(c,-40,40,'#f8924f','#f14f32','#b43734'):paint(c,-40,40,cream,'#ffe597','#ebaa66'));
      P(c,'M-13 -1L-13 9Q0 24 13 9L13 -1Z',red?'#f04f39':'#ffdf94',ink,2.4);
      P(c,'M-9 5Q0 15 8 6',null,red?'#ffb56c':cream,2);c.restore()
    }
    rope(c,'M-66 -154Q0 -168 66 -154',4);
    dew(c,0,-166,9);
    for(const d of both){
      c.save();c.translate(d*89,-101);
      P(c,'M0 0V15',null,ink,2.6);
      E(c,0,22,10,15,metal(c,6,32));oval(c,0,22,10,15,'#853c35',2);
      star(c,0,22,6,cream);
      P(c,'M-7 10H7 M-7 34H7 M0 35V44',null,ink,3.7);c.restore()
    }
  }
  function crate(c,medicine){
    E(c,0,7,44,14,'#173f5757');
    Q(c,[-33,-28,-23,-42,28,-42,34,-28,33,8,0,14,-33,9],'#b97649',ink,3);
    Q(c,[-31,-26,31,-26,31,7,0,12,-31,7],paint(c,-28,40,'#ffb965','#aa5b3b','#81423c'),ink,2);
    P(c,'M-32 -14L0 -11L32 -14 M-32 -4L0 -1L32 -4',null,'#71363b',2);
    for(const d of both)Q(c,[d*34,-28,d*27,-28,d*27,8,d*34,8],metal(c,-27,35),ink,1.4);
    Q(c,[-38,-32,37,-32,37,-25,0,-22,-38,-25],metal(c,-34,11),ink,2);
    if(medicine){
      P(c,'M-5 -30Q-36 -28 -27 -60L-11 -70L-11 -83H12V-70L25 -60Q35 -31 5 -30Z',
        paint(c,-83,54,'#fbffeb','#a9dfda','#f77358','#a33747'),ink,3);
      Q(c,[-13,-93,14,-93,11,-82,-10,-82],'#ad653f',ink,2);rope(c,'M-15 -82H15',5);
      P(c,'M-14 -63Q-22 -60 -22 -53',null,cream,4);
      P(c,'M0 -63V-41M-11 -52H11',null,'#fff9c7',7)
    }else{
      P(c,'M0 -92L31 -77Q32 -43 0 -29Q-31 -43 -31 -77Z',metal(c,-92,59),ink,3);
      P(c,'M0 -84L23 -73Q22 -50 0 -36Q-21 -50 -23 -73Z',
        paint(c,-84,48,'#63eac9','#08999b','#26406e'),sea,2);
      P(c,'M-18 -60Q-6 -69 -1 -61T18 -61 M-11 -52Q-4 -58 1 -53T11 -53',null,cream,3)
    }
    dew(c,0,-9,7,!medicine)
  }
  function harbor(c,o,g,t){
    const active=o.phase==='active';
    const yy=active?-78:-12;
    c.save();c.translate(0,yy+4);grounding(c,173,55);c.restore();
    E(c,0,yy+4,146,32,'#15374f66');
    for(let j=0;j<3;j++)oval(c,0,yy+1,126+j*8,26+j*5,j%2?'#d1ffde90':'#1f747986',3,.4+j*1.8,2.4+j*1.8);
    c.save();c.translate(0,yy+2.3*sin(2*t));c.rotate(.022*sin(t*1.66));
    stamp(c,'market',266,211,182,boat);c.restore();
    if(!active)return;
    const side=BayVentures.chosen(o,g.player);
    for(const key of ['left','right']){
      const box=o[key],lit=key===side,left=key==='left';
      c.save();c.translate(box.x-o.x,box.y-o.y);
      const hue=left?'#ffc784':mint;
      E(c,0,0,C.reach,C.reach,lit?'#fff5b99c':'#10293d69');
      band(c,C.reach,sea,7);band(c,C.reach,lit?cream:hue,lit?5:3);
      c.save();c.setLineDash([3,11]);c.lineDashOffset=-t*14;band(c,C.reach-8,cream,2);c.restore();
      c.translate(0,lit?-8:0);stamp(c,key,106,128,104,b=>crate(b,left));
      c.restore()
    }
  }
  function koi(c,x,y,a,s){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    P(c,'M-14 0Q-34 -19 -40 -10Q-33 -5 -33 1Q-36 6 -41 12Q-31 18 -14 0',
      paint(c,-11,23,cream,'#ffa52b','#e35936'),ink,2);
    P(c,'M-12 -6Q0 -25 16 -16L8 -8',gold,ink,2);
    P(c,'M-22 0Q0 -25 25 -5Q34 3 18 10Q-6 17 -22 0Z',
      paint(c,-13,26,'#ed6739','#ffbe29','#ffef96','#fffcd6'),ink,2);
    P(c,'M8 -12Q-3 -3 6 10 M4 0L-5 8L-10 2Z','#fa8534','#ac462c',1.4);
    P(c,'M-12 -2L-1 -8L6 -8',null,cream,2);
    E(c,16,-3,4,4,ink);E(c,17,-4,1.4,1.4,cream);c.restore()
  }
  function pool(c,night){
    grounding(c,151,90);E(c,0,0,132,78,'#122a5047');E(c,0,0,124,70,'#b8c994');
    oval(c,0,0,124,70,sea,2.2);
    E(c,0,0,118,65,night?paint(c,-58,118,'#224568','#113952','#177895','#6fe7d8'):
      paint(c,-60,119,'#95dfbe','#2e9699','#156987','#2aa6ac','#8cf4dc'));
    for(let j=0;j<25;j++){
      const a=2.39*j;
      oval(c,0,1,116-j*2.1,64-j, j%2?'#defdd876':'#a2e7b964',j%3+1,a,a+.23+j%5*.1)
    }
    for(let j=0;j<43;j++){
      const a=2.39*j,r=114+j%11;
      const x=r*cos(a),y=r*.56*sin(a);
      E(c,x,y+1,3+j%5,2+j%3,'#1328496e');
      E(c,x,y,3+j%5,2+j%3,night?['#679db6','#759297','#527d93'][j%3]:
        ['#dfc58b','#e3d395','#a59f70'][j%3]);
      E(c,x-1.7,y-1.4,2,.7,'#fffbccab')
    }
    for(const d of both){
      for(let k=0;k<3;k++)stone(c,d*(79+k*16),-47+k*19,1.02-k*.26);
      c.save();c.translate(d*103,18);
      for(let j=-3;j<=3;j++){
        c.save();c.rotate(.32*j);c.scale(.67,.8+.23*cos(5*j));
        P(c,'M1 4Q-25 -21 0 -53Q21 -27 1 4Z',paint(c,-53,49,'#c7ea79','#5eb056','#196367'),sea,2);
        P(c,'M0 -37V-1',null,'#dfffac',1.8);
        c.restore()
      }
      c.restore()
    }
    for(let j=0;j<4;j++){
      c.save();c.translate(-69+13*j,32+j*6);c.scale(1-j*.12,.7-j*.1);
      P(c,'M0 0L17 8A20 19 0 1 1 20 -3Z','#47be78','#225f5c',2.4);
      c.rotate(1.2);P(c,'M0 0L-15 6M0 0L11 -11',null,'#afdf84',2);
      c.restore()
    }
    for(const d of both){
      c.save();c.scale(d,1);c.translate(-60,31);
      for(let j=-2;j<=2;j++){
        c.save();c.rotate(j*.63);
        P(c,'M0 0Q-11 -12 0 -26Q11 -10 0 0',paint(c,-26,25,'#fffefe','#ffae92','#e45676'),'#993f60',1.5);
        c.restore()
      }
      dew(c,0,0,5);c.restore()
    }
    // Bamboo rod, hook and cork.
    P(c,'M-103 -7Q-109 -128 13 -100',null,sea,7);
    P(c,'M-103 -7Q-109 -128 13 -100',null,'#eba74a',4);
    c.setLineDash([3,21]);P(c,'M-103 -7Q-109 -128 13 -100',null,'#8c503d',5);c.setLineDash([]);
    P(c,'M-108 -5L-109 -30',null,ink,12);
    rope(c,'M-108 -5L-109 -30',8);
    P(c,'M12 -100Q33 -64 26 2',null,'#fffde9db',1.8);
    dew(c,-91,-31,10,true)
  }
  function fishing(c,o,g,t){
    stamp(c,'pool'+g.stage,307,223,129,b=>pool(b,g.stage===2));
    const active=o.phase==='active';
    if(active){
      c.save();c.setLineDash([4,16]);band(c,C.fishExit,'#fff7d3a9',2);c.restore()
    }
    for(let j=0;j<2;j++){
      const a=t*(j?.94:.72)+j*PI;
      const x=69*cos(a),y=33*sin(a);
      koi(c,x,y,Math.atan2(33*cos(a),-69*sin(a))+.22*sin(5*t+j),j?.58:.74)
    }
    for(let i=0;i<3;i++){
      const a=(t*.62+i*.333)%1;
      c.save();c.globalAlpha*=1-a;oval(c,26,1,15+40*a,5+15*a,cream,2);c.restore()
    }
    c.save();c.translate(26,-12+2*sin(4*t));
    P(c,'M0 -19V-3',null,sea,4);dew(c,0,-17,4.1);
    E(c,0,3,9,13,'#ff6347');oval(c,0,3,9,13,ink,2);E(c,0,7,8,8,cream);
    c.restore()
  }
  function reel(c,o,g,t,stage){
    // The dial stays above the pool, moving to its opposite side if the
    // player would be under the dial. Urgent telegraphs still draw on top.
    const dx=g.player.x-o.x,dy=g.player.y-o.y;
    const flip=dy<-78&&abs(dx)<155;
    const slide=stage?max(0,stage.y-o.y+195-232/stage.zoom):0;
    // Keep the pointer below the clock and objective, even if the player
    // retreats to the southern edge while the line remains taut.
    c.save();c.translate(flip?(dx<0?169:-169):min(205,1.7*slide),flip?-5:-195+slide);
    E(c,0,0,80,80,'#183645ea');band(c,80,ink,6);band(c,79,gold,3);
    band(c,45,'#66cfc1',2.2);band(c,68,'#536b77',1.5);
    for(let j=0;j<24;j++){
      c.rotate(T/24);P(c,'M0 -72L0 -76',null,'#e4e3a3',j%3?1.5:3)
    }
    if(o.keep){
      band(c,58,mint,11,-PI/2,-PI/2+T*min(1,(o.until-g.time)/C.keepTime));
      koi(c,2,1,-.18,1.12)
    }else{
      const a=T*o.progress-PI/2,mid=T*o.targetPhase-PI/2,w=T*o.halfWidth;
      band(c,57,'#072339',17);band(c,57,'#ffad31',16,mid-w,mid+w);band(c,57,'#fff3a2',8,mid-w,mid+w);
      if(o.onGold)glow(c,0,0,71,'#ffee88b5');
      for(let n=0;n<=o.index;n++)koi(c,n===0?4:-4,(n-.5*o.index)*25,n===0?-.12:PI-.18,.81);
      c.rotate(a);
      Q(c,[41,0,58,-10,84,0,58,10],o.onGold?cream:mint,sea,3);
      dew(c,58,0,5,o.onGold)
    }
    c.restore()
  }
  function tower(c){
    E(c,0,0,85,27,'#1530465c');
    for(const d of both){
      stone(c,d*37,-18,.93);stone(c,d*55,-3,.71)
    }
    E(c,0,3,50,13,'#403651');oval(c,0,3,50,13,ink,3);
    P(c,'M-28 -114L-44 -1Q0 22 44 -1L28 -114Z',
      paint(c,-115,132,'#bcddb8','#fff0b5','#dfa66d','#db8262'),ink,3.4);
    P(c,'M-32 -90Q0 -58 36 -68L39 -44Q-3 -32 -36 -60Z M-40 -37Q-12 -5 44 -18L44 -1Q0 22 -42 0Z',
      '#cb5145','#6e4241',1.6);
    P(c,'M9 -105Q27 -56 17 6L43 -1L28 -114Z','#3224504a');
    c.save();
    // Near-white left edge, cool penumbra and curved rows of masonry.
    c.clip(new Path2D('M-28 -114L-44 -1Q0 22 44 -1L28 -114Z'));
    const shell=c.createLinearGradient(-43,0,42,0);
    for(const [offset,col] of [[0,'#823959ac'],[.12,'#ffe1928c'],[.38,'#fff0ba73'],[.62,'#7b293900'],[.89,'#251a4f88'],[1,'#783d47c4']])
      shell.addColorStop(offset,col);
    c.fillStyle=shell;c.fillRect(-44,-109,88,123);
    for(let i=0;i<9;i++){
      c.save();c.translate(0,i*13-109);
      P(c,'M-45 0Q0 13 45 0',null,'#5730464f',1.1);
      P(c,'M-45 1Q0 14 45 1',null,'#ffe7ac63',1);
      for(let j=-2;j<=2;j++){
        const x=j*18+(i%2)*9;
        c.save();c.translate(x,7-x*x*.0035);
        P(c,'M0 0V13',null,'#67375158',1.1);
        if((j+i)%3===0)P(c,'M-15 3H-11M-13 5H-12',null,'#fff2b596',1.5);
        c.restore()
      }
      c.restore()
    }
    c.restore();
    P(c,'M-16 6L-15 -24Q-3 -46 13 -24L14 6Z','#134455',ink,3);
    P(c,'M-10 7V-21Q0 -34 9 -21V7Z','#784d42',ink,2);
    for(let j=0;j<3;j++)P(c,'M'+(-7+7*j)+' -15V5',null,'#b56b42',2);
    dew(c,-8,-62,10,true);dew(c,4,-9,3);
    Q(c,[-46,-117,43,-117,35,-100,0,-93,-36,-100],metal(c,-118,25),ink,3);
    P(c,'M-30 -169H31L34 -118Q0 -103 -34 -118Z',
      paint(c,-173,62,'#ed713b',gold,'#fff9c8','#ffab3f'),ink,3);
    for(const d of both){
      P(c,'M'+(d*14)+' -167L'+(d*15)+' -114',null,sea,4);
      P(c,'M'+(d*41)+' -115V-134',null,sea,3)
    }
    P(c,'M-42 -133Q0 -121 42 -133',null,ink,4);
    P(c,'M-46 -163Q-18 -173 0 -200Q17 -174 46 -163Q0 -147 -46 -163',
      paint(c,-202,50,'#90d8b8','#058285','#16455d'),ink,3.3);
    for(let j=-2;j<=2;j++){
      P(c,'M0 -194L'+(j*15)+' -162',null,'#8ee6c8',2)
    }
    P(c,'M-43 -164Q0 -152 43 -164',null,gold,3.4);
    for(const sign of both){
      c.save();c.translate(32*sign,0);c.scale(sign,1);
      for(let i=-2;i<=2;i++){
        c.save();c.rotate(.37+i*.39);
        P(c,'M0 0 Q-10 -8 1 -22 Q10 -9 0 0',paint(c,-22,20,'#9bcc72','#298266'),sea,1.3);
        c.restore()
      }
      c.restore()
    }
    for(let j=-3;j<=3;j++)dew(c,5*j,10-2*(j%2),2.4,true);
    P(c,'M-45 8Q0 26 45 8L42 17Q0 37 -42 16Z',paint(c,8,17,'#b37966','#684251'),ink,2.2);
    P(c,'M-35 12Q0 24 35 12',null,'#f9c488',2);
    P(c,'M-41 -116Q0 -106 41 -116',null,'#fff3ae',2);
    dew(c,0,-201,8);P(c,'M0 -207V-232',null,ink,4);
    P(c,'M1 -231Q18 -241 43 -228L28 -223L40 -216Q24 -225 1 -213Z','#e8563b',ink,2.2);
    star(c,13,-226,4.7,cream)
  }
  function wind(c,o,t){
    const {x,y,angle:a}=o.shelter,xx=x-o.x,yy=y-o.y,u=o.progress;
    c.save();c.rotate(a);
    // Spray travels in the direction of the wave. The reef breaks its front.
    c.beginPath();c.arc(0,0,C.exit,0,T);c.clip();
    for(let j=0;j<17;j++){
      const x=(t*333+312*j)%830-415,y=310*sin(4*j);
      if(x>54&&abs(y)<86)continue;
      c.save();c.translate(x,y);
      P(c,'M-72 0H11Q31 0 31 -14Q29 -26 16 -20',null,'#fdf9cf8a',2.5);
      P(c,'M-50 6H-28',null,'#fffbe780',1.7);c.restore()
    }
    // The glowing front converges on the tower exactly at the impact tick.
    const pos=C.exit*(u-1);
    c.translate(pos,0);
    const spray=c.createLinearGradient(-125,0,6,0);
    spray.addColorStop(0,'#37bde000');spray.addColorStop(.67,'#57ddf943');
    spray.addColorStop(.94,'#95e6ec77');spray.addColorStop(1,'#88ebff00');
    c.fillStyle=spray;c.fillRect(-125,-384,128,768);
    for(let j=-8;j<=8;j++){
      c.save();c.translate(4*cos(t*5+j*4),j*48);
      P(c,'M1 -25Q13 -21 5 1Q4 18 0 25',null,'#c9fffccf',3);
      P(c,'M-14 -24Q-4 -20 -7 -9M-13 1Q-8 15 -14 21',null,'#e5fffb97',1.6);
      for(let i=0;i<6;i++){
        const x=sin(i*2.71+j*3.47)*18,y=cos(i*5.1+j*4.13)*21;
        E(c,x,y,1.2+i%3,.9+i%2,i%2?'#fdfff1dd':'#8fe6f0d4')
      }
      c.restore()
    }
    c.restore();
    c.save();c.translate(xx,yy);
    E(c,0,0,C.safeR,C.safeR,'#23d4c58c');
    band(c,C.safeR,sea,7);band(c,C.safeR,mint,4);
    band(c,C.safeR-10,'#053651ac',6);
    band(c,C.safeR-10,cream,4,-PI/2,-PI/2+T*u);
    c.restore()
  }
  function beacon(c,o,t){
    const active=o.phase==='active';
    if(active){
      c.save();
      c.setLineDash([17,11]);band(c,C.exit,sea,5);band(c,C.exit,'#ffac72',3);
      c.restore();
      wind(c,o,t)
    }
    for(const rock of active?o.rocks:[]){
      const selected=rock===o.shelter;
      c.save();c.rotate(rock.angle);c.translate(74,0);c.rotate(-rock.angle);
      if(selected)glow(c,0,-13,64,'#56ffedb2');
      stone(c,0,-1,1.09);
      stone(c,-18,4,.65);stone(c,14,8,.46);c.restore()
    }
    grounding(c,140,44);
    if(active){
      c.save();c.translate(0,-141);
      c.rotate(Math.atan2(o.shelter.y-o.y+141,o.shelter.x-o.x));
      const beam=c.createLinearGradient(0,0,253,0);
      beam.addColorStop(0,'#fff6a890');beam.addColorStop(.56,'#ffe99c42');beam.addColorStop(1,'#fff9c400');
      Q(c,[0,-6,253,-59,253,59,0,6],beam);c.restore()
    }
    stamp(c,'lighthouse',191,277,242,tower);
    glow(c,0,-141,70+10*sin(t*3),'#ffb347c5');star(c,0,-141,13+2*sin(t*3),cream);
    if(active){
      for(let j=0;j<3;j++)dew(c,-18+j*18,-106,5.5,j<o.saved)
    }
  }
  function floor(v,g,o){
    if(o.phase==='done'||o.phase==='abandoned')return;
    const c=v.c,t=v.lowMotion?0:v.t;
    c.save();c.translate(o.x,o.y);c.lineJoin=c.lineCap='round';
    if(o.kind==='trade')harbor(c,o,g,t);
    else if(o.kind==='fish')fishing(c,o,g,t);
    else beacon(c,o,t);
    c.restore()
  }
  function label(c,x,y,msg,color){
    c.save();c.translate(x,y);
    Q(c,[-76,0,-68,-17,68,-17,76,0,68,17,-68,17],'#102e3bf2',color,2);
    c.font='bold 19px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=cream;c.fillText(msg,0,1,133);c.restore()
  }
  function top(v,g,o){
    if(o.phase!=='active')return;
    const c=v.c,t=v.lowMotion?0:v.t;
    c.save();c.translate(o.x,o.y);c.lineJoin=c.lineCap='round';
    if(o.kind==='trade'){
      label(c,-C.stall,146,g.survey?'免费 · 草药':'免费 · 治疗',gold);
      label(c,C.stall,146,g.survey?C.cost+' 贝壳 · 药汤':C.cost+' 贝壳 · 潮幕',mint)
    }else if(o.kind==='fish')reel(c,o,g,t,v.stage);
    else{
      const safe=hypot(g.player.x-o.shelter.x,g.player.y-o.shelter.y)<=C.safeR;
      c.save();c.translate(o.shelter.x-o.x,o.shelter.y-o.y);
      if(!safe){
        band(c,C.safeR,sea,5);band(c,C.safeR,mint,3);
        c.translate(0,-C.safeR-9+3*sin(t*5));
        Q(c,[-14,-15,0,-9,14,-15,0,3],mint,sea,3)
      }else{
        band(c,C.safeR,sea,5,0,PI);band(c,C.safeR,cream,3,0,PI)
      }
      c.restore();
      if(o.flashAt&&g.time-o.flashAt<.36&&!v.lowMotion){
        const k=(g.time-o.flashAt)/.36;
        c.globalAlpha*=1-k;band(c,90+k*210,o.blocked?mint:hot,5)
      }
    }
    c.restore()
  }
  function objective(o,g){
    const left=max(0,o.until-g.time);
    if(o.kind==='trade'){
      const side=BayVentures.chosen(o,g.player);
      if(g.survey){
        const text=g.player.hp>=g.player.maxHp?'身上没伤，先把药留着吧。':
          side==='right'?(g.coins<C.cost?'贝壳不够，左边的草药免费。':'药汤能治好所有伤，收 '+C.cost+' 贝壳。'):
          side==='left'?'草药能治些小伤，拿去吧。':'左边是草药，右边是刚熬好的药汤。';
        return ['船夫说：“'+text+'”',left/C.shop,gold]
      }
      const text=side==='right'?(g.coins<C.cost?'贝壳不足，左边可免费领药':'花 6 贝壳买两次挡弹潮幕'):
        side==='left'?'草药能治伤，人物技也能多回些血。':'选好一边，再按互动确认';
      return ['浮舟商铺   '+text,left/C.shop,gold]
    }
    if(o.kind==='fish'){
      if(g.survey&&o.keep)return ['现在收鱼，或再等一条。失手就全跑了！',left/C.keepTime,gold];
      if(o.keep)return ['按互动收鱼，等下去就再钓一次。',left/C.keepTime,gold];
      return [(o.index?'这回失手就全跑了。':'金鳍钓场    ')+(o.onGold?'鱼线绷紧了！':o.progress>o.targetPhase?'金光过去了，鱼要跑了。':'金色那一段，是鱼咬稳的迹象。'),o.progress,o.onGold?gold:mint]
    }
    const safe=hypot(g.player.x-o.shelter.x,g.player.y-o.shelter.y)<=C.safeR;
    return [(o.index===C.waves-1?'最后一阵浪！':'浪头快到了。')+(safe?'这块礁石替你挡住了风。':'哪块礁石后面还留着青色的静水？'),o.progress,safe?mint:hot]
  }
  globalThis.BayVentureFX=Object.freeze({floor,top,objective})
})();
