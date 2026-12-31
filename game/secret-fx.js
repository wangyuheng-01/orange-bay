// Moon garden, crab rookery and stranded travellers. Stamps hold only
// immutable paint layers. Neither combat state nor an RNG is touched here.
(() => {
  'use strict';
  const {ellipse:E,path:P,poly:Q,star,canvas,unit,glow}=BayDraw;
  const {PI,abs,cos,sin,min,max}=Math,TAU=2*PI;
  const ink='#392339',sea='#16364a',milk='#fff9ce',foam='#d2ffff',gold='#ffce66';
  const cache=new Map(),sides=[-1,1];
  function stops(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
  function dye(c,y,h,...a){return stops(c.createLinearGradient(0,y,0,y+h),a)}
  function wash(c,x,y,r,...a){return stops(c.createRadialGradient(x,y,0,x,y,r),a)}
  function tile(c,key,w,h,base,draw,scale=1.4){
    let cv=cache.get(key);
    if(!cv){
      cv=canvas(Math.ceil(w*scale),Math.ceil(h*scale));
      const b=cv.getContext('2d');b.scale(scale,scale);b.translate(w/2,base);
      b.lineJoin=b.lineCap='round';draw(b);
      // Fine brush specks break up flat stamp tones. Once per unique stamp.
      b.save();b.globalCompositeOperation='source-atop';
      for(let j=1;j<w*h*.009;j++){
        const x=(j*.754877666%1-.5)*w,y=(j*.569840296%1)*h-base;
        E(b,x,y,.64+j%7*.61,.41+(j%4)*.22,j%3?'#fff8cc0e':'#4528510f')
      }
      b.restore();cache.set(key,cv)
    }
    c.drawImage(cv,-w/2,-base,w,h)
  }
  function oval(c,x,y,w,h,t,col,start=0,end=TAU){
    c.beginPath();c.ellipse(x,y,w,h,0,start,end);c.strokeStyle=col;c.lineWidth=t;c.stroke()
  }
  function pearl(c,x,y,r,cold=false){
    const hue=cold?'#69f7f6':'#ffde98';
    E(c,x,y,r+2,r+2,'#683c64');
    E(c,x,y,r,r,wash(c,x-r*.34,y-r*.38,r*1.36,'#ffffff','#fff7d2',hue,'#d499c4','#7768a7'));
    oval(c,x,y,.84*r,.84*r,max(1,r*.13),foam,.12,2.08);
    E(c,x-r*.3,y-r*.4,r*.29,r*.21,'white')
  }
  function metal(c,y,h){return dye(c,y,h,'#fff3a3','#ffcb5e','#c56c38','#ffe381')}
  function rope(c,d,w=5){
    P(c,d,null,'#42283a',w+3);P(c,d,null,'#c87946',w);
    P(c,d,null,'#ffdc8b',w*.46);
    c.setLineDash([1,5]);P(c,d,null,'#7f462b9a',w);c.setLineDash([])
  }
  function rock(c,x,y,s,dark=false){
    c.save();c.translate(x,y);c.scale(s,s);
    const a=dark?['#2d192a','#514055','#78505a','#9b7370','#e59677']:['#25405a','#4c7b84','#87a29d','#d3dda8','#fff5bb'];
    E(c,2,4,26,8,'#0e1d364f');
    Q(c,[-24,0,-17,-23,-5,-34,15,-31,25,-10,19,3,4,8,-16,5],a[1],a[0],3);
    Q(c,[-23,0,-16,-22,-1,-19,3,6,-15,4],a[2]);
    Q(c,[-16,-22,-5,-33,15,-30,11,-23,-1,-18],a[3]);
    Q(c,[10,-22,15,-30,24,-10,18,2,10,4],a[0]);
    P(c,'M-18 -17L-16 -22L-5 -32L9 -30 M-16 -22L-1 -18L6 -21',null,a[4],1.8);
    P(c,'M-12 -14L-7 -9L-10 0M6 -4L6 -11L11 -16',null,a[0]+'91',1.4);
    c.restore()
  }
  function grass(c,x,y,s,night){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let i=-3;i<=3;i++){
      c.save();c.rotate(i*.26);c.scale(.97,.92+.2*sin(i*7));
      P(c,'M0 0Q-15 -17 0 -30Q9 -40 -1 -53Q18 -44 8 -23Q1 -13 4 0Z',
        dye(c,-50,50,night?'#93f7eb':'#eef48a',night?'#41bcc0':'#8ac858','#14716e'),sea,1.7);
      P(c,'M1 -5Q-4 -17 4 -31',null,'#dcffb38f',1.5);
      c.restore()
    }
    c.restore()
  }
  function reef(c,x,y,s,aqua){
    c.save();c.translate(x,y);c.scale(s,s);
    const d='M0 0 Q-27 -31 -7 -66 Q-2 -78 -8 -94 M-12 -54 Q-37 -55 -36 -78 M-29 -59 Q-46 -55 -53 -68 M-7 -67 Q15 -65 11 -87 M-9 -26 Q32 -36 30 -66 M27 -46 Q45 -46 47 -65 M-4 -15 Q-32 -10 -48 -40 M-37 -25 L-55 -22';
    P(c,d,null,'#433354',16);
    P(c,d,null,dye(c,-90,90,aqua?'#9bffda':'#fff8a7',aqua?'#51dbec':'#ff947d',aqua?'#5262ce':'#ae3a6d'),12);
    c.save();c.translate(-2,-2);P(c,d,null,aqua?'#ddffee90':'#ffdbc590',3);c.restore();
    for(const [u,v] of [[-8,-94],[-36,-78],[11,-87],[30,-66],[47,-65],[-48,-40]]){
      glow(c,u,v,19,aqua?'#36f8ffbf':'#ff9296be');E(c,u-1,v-1,4,3.5,milk)
    }
    c.restore()
  }
  function ruin(c,x,y,s,facing){
    c.save();c.translate(x,y);c.scale(s*facing,s);
    const stone=()=>dye(c,-126,130,'#ffeeba','#adc9b1','#68939a','#387682');
    E(c,12,0,65,18,'#1335545c');
    P(c,'M-34 -8L-35 -101L-23 -117L-5 -109L10 -125L32 -118L30 -5Q7 11 -34 -8Z',stone(),sea,4);
    Q(c,[12,-120,31,-118,28,-6,15,-1],'#24446b4c');
    for(const u of [-25,-11,4,18]){
      E(c,u,-57,4,41,'#314b6454');E(c,u-3,-57,1.6,40,'#ffefb697')
    }
    Q(c,[-34,-102,-23,-116,-6,-110,10,-125,32,-118,11,-103,-7,-106,-16,-96],'#fff2b7',sea,2.5);
    P(c,'M2 -107L-5 -88L4 -70L-13 -47M-7 -54L-26 -49',null,'#315b67',3);
    for(const h of [-89,-30,-13]){
      c.save();c.translate(0,h);
      P(c,'M-40 -9 Q-4 5 39 -8L39 4Q7 19 -41 5Z',h===-89?metal(c,-10,25):stone(),sea,3);
      P(c,'M-38 -6Q3 6 37 -5',null,milk,2);
      if(h===-89)Q(c,[-10,1,0,-11,10,1,0,15],'#66e9ce',ink,2.4);
      c.restore()
    }
    grass(c,19,-2,.62,true);rock(c,-39,6,.68);rock(c,9,10,.47);
    c.restore()
  }
  // Fluted scallop with a pearlescent nacre lining and hammered brass lip.
  function scallop(c,open){
    const ridge=()=>dye(c,-142,144,'#fffbd0','#ffd19a','#ed8980','#b45073','#754f88');
    const pink=()=>dye(c,-148,149,'#fff9d3','#fac4de','#ae7dc8','#724e9b');
    E(c,0,3,119,29,'#0734496d');E(c,0,1,81,21,'#07435871');
    c.save();c.translate(0,-17);if(!open)c.scale(1,.85);
    const lip='M-14 5 Q-79 -10 -110 -62 Q-131 -91 -106 -105 Q-105 -132 -74 -134 Q-61 -157 -32 -146 Q-10 -169 17 -151 Q41 -162 62 -144 Q88 -147 100 -119 Q123 -110 113 -86 Q126 -55 86 -32 Q51 -7 15 6Z';
    P(c,lip,open?pink():ridge(),ink,6);P(c,lip,null,milk,2);
    for(let i=-4;i<=4;i++){
      c.save();c.rotate(i*.25);c.scale(.95,1-.018*i*i);
      P(c,'M0 -3 Q-21 -60 -17 -124 Q-15 -154 0 -151 Q19 -151 17 -119 Q16 -54 0 -3Z',open?pink():ridge(),'#8d547591',2);
      P(c,'M-5 -25 Q-19 -105 -10 -138 Q-7 -144 -2 -145 Q-7 -103 -5 -25Z','#fff9da9c');
      P(c,'M0 -138 Q9 -127 6 -98',null,'#fffdeac7',2.9);
      for(let j=0;j<3;j++)E(c,-6+4*j,-82+4*(j%2),1.6,2.2,'#ffe9a897');
      c.restore()
    }
    if(open){
      P(c,'M-97 -70 Q-55 -109 1 -98 Q62 -103 94 -65 Q67 -9 1 -4 Q-75 -2 -97 -70',
        dye(c,-101,94,'#ffc8ff00','#f9c1edc2','#805aa2','#522c71'));
      for(let i=-4;i<=4;i++)pearl(c,i*15,-53+i*i*.73,4.5,true)
    }
    c.restore();
    P(c,'M-108 -47Q-66 -14 -8 -23Q40 -12 105 -47 Q91 -7 69 -11 Q49 10 28 1 Q8 19 -17 7 Q-51 17 -66 -5 Q-97 -3 -108 -47Z',
      dye(c,-41,56,'#e48682','#c25983','#754876'),ink,4.5);
    P(c,'M-106 -45Q-43 -6 0 -19Q55 -9 104 -46',null,ink,10);
    P(c,'M-106 -45Q-43 -6 0 -19Q55 -9 104 -46',null,gold,6);
    if(open)E(c,1,-26,72,13,'#6d387b');
    else{
      Q(c,[-23,-23,0,-41,23,-23,0,1],metal(c,-38,38),ink,3.5);
      pearl(c,0,-22,10,true)
    }
    for(const d of sides)for(let i=1;i<=3;i++)pearl(c,d*(29+i*14),-12-i*i*.9,4.5)
  }
  function water(c,night){
    const edge='M-323 -17C-329 -71 -302 -99 -302 -132Q-288 -221 -191 -240Q-110 -310 -25 -285Q53 -325 130 -281C203 -284 200 -234 254 -217Q347 -172 318 -53Q379 19 309 99Q295 169 232 191Q193 280 68 276Q-8 320 -136 273C-208 279 -256 219 -268 182Q-348 142 -315 72Q-358 48 -323 -17Z';
    E(c,1,5,388,369,wash(c,0,6,374,'#10334cbf','#1d404bba','#25395900'));
    for(let i=0;i<230;i++){
      const a=i*2.4,r=332+18*sin(7*a)*cos(5*a)+17*sin(i);
      const x=r*cos(a),y=r*.91*sin(a);
      E(c,x,y,7+i%18,3+i%6,night?'#2f558459':'#ab94385e');
      if(i%5===0)E(c,x+11,y-1,6,2,night?'#5bdbec81':'#ffdc828e')
    }
    P(c,edge,'#16345945','#1936504c',38);
    P(c,edge,night?'#314672':'#489683',night?'#7971a3':'#f4ce8c',21);
    P(c,edge,wash(c,20,-35,352,night?'#19295c':'#105374',night?'#284d85':'#0b8f9e',night?'#28779d':'#21c2bc',night?'#60d3dc':'#97eae1'),foam,4);
    c.save();c.clip(new Path2D(edge));
    // Submerged stones, inlaid mosaic and a broken band of reflected sky.
    for(let j=0;j<250;j++){
      const a=j*2.395,d=324-(j%37)*2.3;
      E(c,d*cos(a),d*.88*sin(a),3+j%8,2+j%4,j%3?'#2156754c':'#d6febf61')
    }
    for(let j=0;j<24;j++){
      c.save();c.scale(1,.91);c.rotate(j*TAU/24);
      if(j%7!==1){
        c.beginPath();c.arc(0,0,255,.016,.246);c.arc(0,0,223,.246,.016,true);c.closePath();
        c.fillStyle=j%3?'#cff6e43b':'#fcebb14d';c.fill();c.lineWidth=1.6;c.strokeStyle='#a1f8f175';c.stroke();
        Q(c,[230,29,237,23,246,31,236,37],'#dffffc89')
      }
      c.restore()
    }
    for(const r of [135,145,193,219,261]){
      oval(c,0,0,r,r*.91,2,'#abfff451');
    }
    for(let j=0;j<9;j++){
      c.save();c.scale(1,.91);c.rotate(j*TAU/9);
      P(c,'M148 0Q163 -34 196 0Q170 32 148 0',null,'#effcc959',2.6);c.restore()
    }
    for(let j=0;j<90;j++){
      const x=j*137%746-354,y=j*91%610-292;
      c.save();c.translate(x,y);
      P(c,'M-28 6Q-11 -1 0 1T43 -4 M5 1Q10 6 16 15',null,j%3===1?'#fffac939':'#a1f8fc28',1+j%4);
      c.restore()
    }
    P(c,edge,null,'#c8ffe787',20);P(c,edge,null,foam,4.5);
    c.restore();
    for(let j=0;j<215;j++){
      const a=j*2.4,r=311+18*sin(12.3*j),x=r*cos(a),y=r*.9*sin(a);
      E(c,x,y,3+j%6,1+j%3,night?'#adffff7a':'#fff1bd9b');
      if(j%7===0)E(c,x+6,y-5,6,2,'#2c63978f')
    }
    for(let j=0;j<46;j++){
      const a=j*2.4,x=(335+11*sin(j))*cos(a),y=(296+7*cos(j))*sin(a);
      rock(c,x,y,.31+(j%7)*.054);
      if(j%3===1)grass(c,x+8,y,.46+(j%4)*.1,night)
    }
    for(const [x,y,s,f] of [[-223,-178,.96,-1],[191,-207,.91,1],[-294,64,.67,1],[303,92,.58,-1]]){
      ruin(c,x,y,s,f)
    }
    for(const [x,y,s] of [[-245,208,.75],[258,164,.93],[-271,-82,1.14],[291,-104,1.25],[-63,-260,.69],[144,265,.65]]){
      grass(c,x-21,y,1,night);reef(c,x,y,s,x===291||x===-245);
      rock(c,x-22,y+8,.78);pearl(c,x+13,y-4,8,true);rock(c,x+37,y,.42);
    }
    for(const [x,y,s] of [[-199,231,1],[50,289,.86],[-313,-8,.81],[298,-28,.67],[97,-262,.86]]){
      c.save();c.translate(x,y);c.scale(s,s*.75);
      E(c,2,5,32,29,'#153b5d77');
      P(c,'M4 0L-24 -18A30 30 0 1 1 -30 5Z',night?'#338db0':'#42b69b',sea,2);
      for(let j=0;j<7;j++){
        c.rotate(TAU/7);
        P(c,'M0 0Q-14 -12 2 -23Q17 -8 0 0Z',dye(c,-22,22,'#ffabbc','#fff3d2'),ink,1.3)
      }
      pearl(c,0,0,5);c.restore()
    }
  }
  function veil(c){
    // A translucent, frayed lower edge rather than a hard circular mask.
    for(let j=0;j<39;j++){
      const a=j*2.41,d=83+j*31%150,x=cos(a)*d,y=sin(a)*d*.73;
      c.save();c.translate(x,y);c.scale(1.41,.9);
      const r=54+j*29%66;
      E(c,0,0,r,r,wash(c,0,0,r,'#e7ffffa4','#c8f2f479','#9ae6ee00'));c.restore()
    }
  }
  function stepStone(c,mode){
    const lit=mode===1,won=mode===2,tint=lit?gold:won?'#85fff1':'#7baaa8';
    E(c,3,4,69,47,'#0b364f80');
    E(c,0,0,63,46,sea);E(c,0,0,60,43,dye(c,-18,61,'#789296','#486478','#225070'));
    for(let j=-3;j<=3;j++)E(c,j*15,32-j*j*1.5,4,4,tint);
    E(c,0,-9,64,44,sea);E(c,0,-9,61,41,metal(c,-45,70));
    E(c,0,-9,57,38,lit?'#a65048':won?'#007b8c':'#315971');
    oval(c,0,-9,50,32,1.7,tint);
    c.save();c.scale(1,.88);c.translate(0,12);
    for(let i=-3;i<=3;i++){
      c.save();c.rotate(i*.32);
      P(c,'M0 1 Q-15 -34 -7 -43 Q2 -52 7 -43 Q15 -36 0 1Z',lit?dye(c,-45,42,milk,gold,'#ff9431'):tint,'#3e3953',2);
      c.restore()
    }
    pearl(c,0,0,7,won);c.restore()
  }
  function garden(c,o,night,t,age,quiet){
    const done=o.phase==='done',open=o.phase!=='idle';
    const reveal=!open?0:done||quiet?1:unit(age/.75);
    if(open){
      c.save();c.globalAlpha*=.2+.8*reveal;
      tile(c,'water'+night,804,798,422,b=>water(b,night),1.08);c.restore();
      for(let j=0;j<5;j++){
        const a=t*(j%2?.24:.19)+j*2.4,r=147+13*j;
        c.save();c.translate(r*cos(a),r*.92*sin(a));c.rotate(a+PI/2);
        const tint=night?'#efffffae':'#ffcf7ece';
        c.globalAlpha*=.83;
        P(c,'M-10 0Q-2 -8 10 -2Q16 1 8 4Q-1 6 -10 0',tint);
        c.translate(-8,0);c.rotate(.44*sin(t*7+j));
        Q(c,[0,0,-10,-6,-7,1,-10,6],tint);c.restore()
      }
      for(let j=0;j<23;j++){
        const a=j*2.39+t*.043,d=105+(j*29%160),x=d*cos(a),y=d*.9*sin(a);
        const u=(t*.46+j*.171)%1;
        oval(c,x,y,5+24*u,2+6*u,1.6,'#edffff5f',.17,2.47);
        if(j%3===1)star(c,x+5,y-4,2+2*sin(PI*u),foam)
      }
      const stones=o.stones||[];
      const point=n=>[n.x-o.x,n.y-o.y];
      for(let i=0;i<stones.length;i++){
        if(i>o.index&&!done)break;
        const prev=i?point(stones[i-1]):[0,0],[x,y]=point(stones[i]);
        for(let j=2;j<11;j++){
          const u=(j+(t*.85)%1)/12;
          const px=prev[0]*(1-u)+x*u,py=prev[1]*(1-u)+y*u;
          E(c,px,py,3.5,2.7,done||i<o.index?'#9fffe4ad':'#fff1a9')
        }
      }
      for(let i=0;i<stones.length;i++){
        const [x,y]=point(stones[i]),mode=done||i<o.index?2:i===o.index?1:0;
        c.save();c.translate(x,y);
        if(mode===1){
          glow(c,0,0,110,'#ffca61c7');
          oval(c,0,0,78,78,5,'#604030a0');oval(c,0,0,78,78,2.4,'#ffe080');
          for(let j=0;j<4;j++){
            const a=t*.85+j*PI/2;
            star(c,78*cos(a),78*sin(a),8,milk)
          }
        }
        tile(c,'plate'+mode,158,121,65,b=>stepStone(b,mode));
        c.restore()
      }
    }
    if(reveal<1){
      c.save();c.scale(1,.58);E(c,0,0,283,283,wash(c,0,0,274,'#065a79f7','#1394a8e7','#6beaf5b1','#77dae400'));c.restore();
      c.save();c.globalAlpha*=.76*(1-reveal);
      c.translate(9*sin(t*.62),-9*cos(t*.52));
      tile(c,'veil',864,626,308,veil,.9);c.restore();
      c.save();c.globalAlpha*=1-reveal;
      for(let j=0;j<13;j++){
        const a=j*2.43+t*.087,d=134+9*j;
        c.save();c.translate(cos(a)*d,sin(a)*d*.61);c.scale(1.9,.53);
        E(c,0,0,60,60,wash(c,0,0,60,'#fbffff9b','#e8fdff40','#ffffff00'));c.restore();
        oval(c,0,0,d,d*.63,1.5,'#edffffa8',a,a+.22+.14*sin(j));
      }
      c.restore()
    }
    const bob=sin(t*2.4)*4;
    c.save();c.translate(0,bob+7);c.scale(open?.91:1,open?.91:1);
    tile(c,'clam'+open,314,249,205,b=>scallop(b,open));
    if(open){
      const y=-62+sin(t*2.2)*7;
      glow(c,0,y,86,'#9dffffe0');
      pearl(c,0,y,30,true);star(c,-13,y-17,9+2*sin(t*4),'white')
    }
    c.restore();
    for(let j=0;j<3;j++){
      const u=(t*.34+j/3)%1;
      oval(c,0,4,80+75*u,22+20*u,2,'#e3fffc8a',.1,3.13)
    }
  }
  function pincer(c){
    const arm='M-12 4 Q-47 -14 -48 -72 C-52 -128 6 -151 55 -138 C20 -118 8 -104 8 -78 L-3 -70 L8 -61 L5 -47 Q22 -54 35 -87 Q43 -106 74 -110 Q58 -93 63 -59 Q70 -21 41 -4Q12 17 -12 4Z';
    P(c,arm,dye(c,-144,154,'#ffcf62','#ff7445','#da3135','#862048','#561831'),ink,5.7);
    P(c,'M-41 -40Q-61 -136 47 -137Q16 -123 5 -102C-26 -88 -29 -73 -41 -40 M17 -41Q36 -94 67 -106Q52 -91 51 -68Z','#ffae4d');
    P(c,'M-36 -87Q-26 -124 21 -130M41 -87L52 -97 M-42 -64L-42 -70',null,'#fff3ad',5);
    P(c,'M-28 -28Q-11 -10 28 -24Q62 -38 60 -76Q69 -35 44 -10Q12 8 -15 -2Z','#9b1a37');
    Q(c,[10,-81,20,-81,10,-70],milk,ink,2);
    Q(c,[31,-71,24,-63,32,-57],milk,ink,2);
    for(let i=0;i<5;i++)E(c,-29+i*5,-35-(i*13%28),2.6,3.1,'#ff915f');
    P(c,'M-19 -2Q4 -5 43 -17L52 -2 Q12 19 -21 13Z',metal(c,-19,33),ink,4)
  }
  function bone(c,x,y,a,s){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
    P(c,'M-30 -5 Q-39 -10 -34 -15Q-28 -22 -22 -9L24 -7Q29 -23 38 -13Q42 -6 34 -1Q43 6 37 13Q28 19 23 4L-23 6Q-29 19 -38 10Q-42 3 -30 -5Z',dye(c,-17,31,milk,'#ebc893','#b78366'),ink,3.4);
    P(c,'M-19 -5L17 -4',null,milk,2);c.restore()
  }
  function tentacle(c){
    const d='M-19 16 C-88 -31 -60 -108 -12 -115 C34 -129 61 -89 31 -65 C9 -54 1 -72 8 -80 Q23 -74 19 -92 C-33 -103 -13 -29 38 -21 L33 13Z';
    P(c,d,dye(c,-117,129,'#7af8fb','#5898de','#6b4ea3','#312447'),ink,5);
    P(c,'M-36 -23C-66 -107 23 -131 24 -89Q21 -113 -13 -97C-46 -72 -21 -31 11 -23Z','#a692ef');
    P(c,'M-47 -71Q-39 -113 4 -112M-47 -35L-49 -49',null,foam,3.9);
    for(let j=0;j<5;j++){
      const x=-21+9*j,y=-79+Math.sqrt(j)*31;
      E(c,x,y,7,6,'#e495ca');E(c,x,y,4,3,'#8d4c9c')
    }
    P(c,'M-30 -17Q2 0 34 -22L40 -8 Q21 13 -31 -3Z',metal(c,-18,27),ink,3.8);
    Q(c,[-10,-8,2,-20,13,-6,1,4],'#6bf7f8',ink,2.4)
  }
  function rookery(c,mode,deep){
    const asleep=mode==='idle';
    c.save();c.scale(1,.5);
    E(c,0,0,254,254,wash(c,0,0,244,'#321833','#65312da9','#75251c00'));c.restore();
    for(let j=0;j<63;j++){
      const a=j*2.4,d=166+(j*49%67);
      E(c,d*cos(a),d*.47*sin(a),j%9+3,j%6+1,j%3?'#4a272b65':'#63163057')
    }
    P(c,'M-199 4 Q-196 -57 -117 -79L-39 -96Q95 -102 133 -65L218 -23L197 16L125 57L94 49L27 83L-61 63L-92 72L-168 49Z',
      dye(c,-80,161,'#291831','#573047','#7c4545'),'#502737',4);
    for(let i=0;i<34;i++){
      const a=i*2.4,d=111+i*71%94;
      rock(c,cos(a)*d,sin(a)*d*.39,.25+(i%5)*.12,true)
    }
    for(const d of ['M-51 18L-61 40L-93 53L-85 61L-140 90 M-62 40L-32 63L-22 98',
      'M28 23L66 41L101 39L133 80 M65 41L55 65L68 95 M116 57L171 65','M-101 -18L-151 4L-174 -7L-226 15M107 7L166 6L203 -10']){
      P(c,d,null,'#491c32',9);P(c,d,null,mode==='done'?'#b46755':deep?'#2a95ed':'#f04c2e',5);
      if(mode!=='done')P(c,d,null,deep?'#9bfaff':'#ffe083',2)
    }
    E(c,0,-9,127,54,'#170e24');
    E(c,0,-11,118,43,mode==='done'?'#352031':deep?dye(c,-48,81,'#2b9ed7','#483176','#240f23'):dye(c,-48,81,'#f43d30','#721231','#240f23'));
    E(c,1,-3,109,33,'#190d22');
    if(mode!=='done')glow(c,0,-23,107,deep?'#4268ffb5':'#ff511075');
    for(let i=-4;i<=4;i++){
      const x=37*i,y=-36+i*i*2;
      const h=(asleep?1.5:.8)+(i%3)*.18;
      c.save();c.translate(x,y);c.scale(1,asleep?2.5:1.25);
      rock(c,0,0,h,true);c.restore()
    }
    if(asleep){
      P(c,'M-108 -3Q-83 -75 -39 -93 Q-4 -108 46 -96Q91 -78 111 -8Z',
        deep?dye(c,-100,104,'#1c1431','#10112d','#24438c','#4adbdb'):dye(c,-100,104,'#291529','#150e21','#722038','#f24a27'),ink,5);
      for(let d=-3;d<=3;d++)Q(c,[d*22-10,-95+d*d*4,d*22+10,-98+d*d*4,d*22,-65+d*d*4+8*sin(d*7)],dye(c,-100,60,'#d09262',milk),ink,2.7);
      for(const i of sides){
        c.save();c.translate(i*124,-59);c.scale(-i*.92,.94);c.rotate(.15);
        if(deep)tentacle(c);else pincer(c);c.restore();
        c.save();c.translate(i*17,-42);c.rotate(i*-.3);
        E(c,0,0,12,5,deep?'#1fe4ff':'#ff8127');E(c,0,0,8,3,milk);c.restore()
      }
      c.save();c.translate(0,-100);c.scale(.75,.75);
      P(c,'M-42 -34L-67 -68Q-53 -69 -23 -51Q0 -62 22 -50L63 -70Q64 -51 41 -29L31 -8L19 -9L13 7L-11 7L-18 -10L-34 -8Z',dye(c,-66,70,milk,'#e8cf99','#bb774e'),ink,6);
      for(const d of sides){
        c.save();c.scale(d,1);
        P(c,'M6 -25Q25 -48 34 -37Q35 -14 13 -18Z','#3d1830');c.restore()
      }
      Q(c,[0,-23,7,-8,-7,-8],ink);c.restore()
    }
    for(const i of sides){
      rock(c,i*134,7,1.55,true);rock(c,i*163,19,.94,true);rock(c,i*88,32,.71,true);
      bone(c,i*170,36,-i*.34,.74);bone(c,i*176,39,i*.61,.67)
    }
    if(mode==='done')bone(c,-3,1,-.28,1.08);
    else for(let j=0;j<13;j++){
      const a=j*2.49;
      E(c,cos(a)*91,14+13*sin(a),2+j%4,2,deep?'#80eafb':j%2?'#ffbb65':'#e75a48')
    }
  }
  function pennant(c,t,deep){
    c.save();c.translate(155,-8);c.rotate(.083);
    P(c,'M-2 0L-2 -211',null,ink,10);P(c,'M-4 -2L-4 -209',null,'#d18c4b',4);
    Q(c,[-12,-210,0,-234,12,-210,0,-198],metal(c,-232,30),ink,3);
    const dy=sin(t*3.5)*6;
    P(c,'M2 -200Q31 -210 60 -199L99 '+(-195+dy)+'L78 -170L93 '+(-145+dy)+'L48 -157Q21 -165 0 -146Z',
      deep?dye(c,-207,63,'#4aa6da','#434785','#231c4f'):dye(c,-207,63,'#e44041','#981c3c','#4c1732'),ink,4.1);
    P(c,'M5 -195Q31 -204 59 -194L87 '+(-190+dy)+'M6 -155Q19 -163 34 -163',null,gold,2.3);
    P(c,deep?'M15 -171Q38 -169 46 -191Q52 -184 48 -179Q44 -184 39 -176Q38 -168 59 -172': 'M34 -166Q14 -177 32 -193L30 -181L39 -189Q49 -183 40 -172L55 -165M23 -164L47 -180',null,milk,3.3);
    c.restore()
  }
  function nest(c,o,t){
    const mode=o.phase,deep=o.variant==='deep';
    if(mode==='idle')pennant(c,t,deep);
    tile(c,'den'+mode+deep,565,392,261,b=>rookery(b,mode,deep));
    if(mode==='done')return;
    for(let j=0;j<13;j++){
      const u=(t*.52+j*.174)%1;
      c.save();c.globalAlpha*=sin(PI*u);
      const x=(j*79%295)-152+8*sin(j+t*2),y=12-76*u;
      E(c,x,y,2,3.2,deep?foam:gold);E(c,x,y+6,1,5,deep?'#2ef5ff9c':'#ff7032bf');
      c.restore()
    }
  }
  function flotsam(c){
    E(c,8,6,116,39,'#22304748');E(c,5,2,99,25,'#30253d4f');
    for(const d of [-1,1]){
      c.save();c.rotate(d*.14);c.translate(d*7,0);
      Q(c,[-105,-16,-89,-12,-81,-19,106,-10,97,7,101,16,-97,12,-87,0],
        dye(c,-19,32,'#ffb863','#ab5c3e','#5f3343'),ink,3);
      P(c,'M-92 -9L70 -7M11 5L90 4M38 -2 Q55 -8 77 -1',null,'#f0a373',2.3);
      c.restore()
    }
    for(const [x,y,s] of [[-92,16,.48],[-66,19,.38],[77,24,.43]])rock(c,x,y,s);
    grass(c,-93,5,.56,false)
  }
  function treasure(c,open){
    flotsam(c);
    const X='M-73 -61Q-77 -106 -49 -117L45 -117Q74 -115 76 -85L74 -62Z';
    const timber=dye(c,-125,68,'#f3a657','#aa5940','#663449');
    c.save();if(open){c.translate(-5,-33);c.rotate(-.06)}
    P(c,X,timber,ink,5);
    for(let i=0;i<3;i++)P(c,'M-67 '+(-73-i*12)+'h136',null,'#5f2b398c',2.5);
    P(c,'M-55 -112L40 -111Q54 -112 61 -104 M-61 -98L-21 -98M10 -84L32 -84',null,'#ffe394',2.8);
    for(const x of [-57,48]){
      c.save();c.translate(x,0);
      P(c,'M-9 -61Q-11 -114 4 -118L18 -118Q4 -109 8 -61Z',metal(c,-114,52),ink,3.3);
      for(const y of [-92,-74])pearl(c,0,y,2);
      c.restore()
    }
    c.restore();
    if(open){
      E(c,0,-66,78,29,'#461e3f');
      for(let j=0;j<21;j++){
        const x=j*41%132-65,y=-66-(j*51%24);
        E(c,x,y,11,7,'#9a442d');E(c,x,y-2,10,6,gold);
        oval(c,x,y-2,7,3.7,1.5,milk)
      }
    }
    Q(c,[-75,-60,76,-62,66,1,46,8,-63,5],dye(c,-62,72,'#854130','#ba6339','#683544'),ink,4.5);
    for(const y of [-44,-26,-10])P(c,'M-65 '+y+'q57 4 127 0',null,'#592435ad',2.3);
    for(const d of sides){
      c.save();c.scale(d,1);
      Q(c,[48,-56,66,-58,58,2,43,4],metal(c,-59,66),ink,3);
      for(const y of [-38,-13])pearl(c,54,y,2.5);
      c.restore()
    }
    Q(c,[-80,-73,80,-73,78,-57,-78,-55],metal(c,-74,21),ink,4);
    Q(c,[-24,-73,0,-81,24,-73,20,-40,0,-28,-21,-40],metal(c,-81,54),ink,4);
    Q(c,[-14,-58,0,-73,14,-58,0,-39],'#146d8c',ink,2);
    Q(c,[-13,-58,0,-71,10,-58,0,-57],'#66f5eb');star(c,-5,-63,5,milk);
    for(const [x,y] of [[-80,12],[-63,17],[66,20],[76,15],[58,22]]){
      E(c,x,y,11,6,ink);E(c,x,y-2,10,5,gold);E(c,x-2,y-3,6,2,milk)
    }
  }
  function obelisk(c){
    E(c,0,3,106,36,'#150d3255');
    for(const i of sides){
      rock(c,i*60,-5,1.43,true);
      c.save();c.scale(i,1);
      Q(c,[48,-27,66,-95,81,-110,91,-87,82,-61,62,-24],'#4d3a56',ink,4);
      Q(c,[50,-28,74,-94,80,-107,77,-75],'#bc658a');
      c.restore()
    }
    P(c,'M-51 0L-64 -124L-42 -161L0 -185L43 -161L62 -132L50 -11L24 4Z',
      dye(c,-181,184,'#9f7091','#725679','#514065','#2e294a'),ink,5);
    Q(c,[-63,-123,-41,-160,-3,-181,-16,-159,-46,-126,-35,-11,-50,-4],'#bd8ea7');
    Q(c,[54,-134,45,-10,26,2,31,-105],'#251b3d');
    P(c,'M-37 -115L-26 -139L0 -158L31 -133L42 -114L34 -40L0 -22L-31 -42Z','#352040','#edaa82',3);
    P(c,'M-46 -127L-44 -109L-52 -98L-37 -83M17 -166L14 -149L27 -140M-12 -63L-19 -54L-2 -44L16 -53L11 -59M-1 -54L-1 -29',null,'#ff5771',3);
    P(c,'M-69 -14L-36 -29L-4 -18L35 -29L66 -13L60 8L4 22L-58 12Z',dye(c,-19,40,'#aa7685','#564160','#312747'),ink,4);
    P(c,'M-60 -12L-5 0L52 -10M-60 -4L-7 10L50 -1',null,'#fac38a',2);
    for(const d of sides)rock(c,d*67,13,.8,true);
    for(let i=0;i<8;i++){
      c.save();c.translate(0,-105);c.rotate(i*PI/4);Q(c,[0,-53,-8,-34,0,-29,8,-34],metal(c,-54,24),ink,2);c.restore()
    }
    glow(c,0,-104,81,'#f6185dbe');
    Q(c,[-31,-105,0,-147,31,-105,0,-63],'#701132',ink,5);
    Q(c,[-30,-106,0,-145,29,-106,0,-69],'#ec1848','#ffbc70',2.6);
    Q(c,[-30,-106,0,-145,-8,-112,0,-72],'#ff7869');
    Q(c,[0,-144,29,-105,0,-110],'#ffb48d');
    Q(c,[0,-69,29,-105,7,-102],'#a21853');
    Q(c,[0,-132,12,-107,0,-83,-12,-108],'#ffd887');
    Q(c,[0,-128,5,-106,0,-89,-5,-106],'#511135')
  }
  function turtle(c,blink,trapped){
    const leaf=dye(c,-46,72,'#e2f991','#72d7a1','#199f9c');
    for(const d of sides){
      c.save();c.scale(d,1);
      P(c,'M16 -9Q39 -26 58 8Q64 23 49 19Q31 15 19 3Z',leaf,sea,3);
      P(c,'M30 1Q40 9 53 11',null,'#289584',2);
      c.restore()
    }
    E(c,3,-7,44,29,sea);E(c,3,-8,41,26,'#ffda83');
    P(c,'M-34 -6Q-43 -46 -10 -53Q29 -65 41 -22Q34 2 -34 -6Z',dye(c,-57,59,'#8de88b','#289c80','#1b6671'),sea,3);
    for(let i=-1;i<=1;i++){
      c.save();c.translate(i*21+3,-39+6*i*i);c.rotate(i*.52);
      Q(c,[-9,-5,0,-12,10,-5,9,8,0,13,-9,8],'#43b996','#a4efa1',2);c.restore()
    }
    c.save();c.translate(-7,4);
    P(c,'M-33 -13Q-30 -38 0 -36Q32 -37 35 -9Q39 18 3 21Q-37 21 -33 -13Z',leaf,sea,3.4);
    P(c,'M-29 6Q-20 -4 1 0Q20 -4 31 6Q27 17 0 18Q-23 18 -29 6','#fff2af');
    for(const i of sides){
      E(c,i*23,3,6,3,'#ff9376');
      if(!blink){
        E(c,i*16,-7,6.7,9,'#202344');E(c,i*16-1.8,-11,2.5,3,'white');E(c,i*16+2,-5,1.5,1.5,'#c2fff4')
      }else P(c,'M'+(i*16-6)+' -5q5 -7 12 0',null,sea,3);
      if(trapped)P(c,'M'+i*9+' -23l'+i*11+' 4',null,sea,2.9)
    }
    P(c,trapped?'M-6 10Q0 3 6 10':'M-7 5Q0 14 7 5',null,sea,2.1);
    E(c,-8,-26,5,2.4,'#fff8b8');c.restore()
  }
  function mast(c){
    flotsam(c);
    P(c,'M-75 0L-91 -175L-68 -163L-50 -3Z',dye(c,-176,181,'#c1764c','#8a5138','#653740'),ink,4);
    P(c,'M-109 -136L26 -172L37 -154L-107 -119Z',dye(c,-169,51,'#e6ac67','#a56242','#743442'),ink,4);
    P(c,'M-71 -107L-65 -26M-48 -147L27 -165',null,'#ffce7a',2.4);
    rope(c,'M-90 -146L-66 -121 M-65 -149L-88 -122 M-85 -150L-62 -125',6);
    rock(c,-66,2,.78)
  }
  function net(c){
    rope(c,'M0 0Q-81 89 -35 120Q-14 136 19 124Q76 108 0 0 M-13 2Q-6 9 8 0');
    c.save();
    c.beginPath();c.rect(-65,0,130,150);c.ellipse(-5,88,28,17,0,0,TAU);c.clip('evenodd');
    for(const d of sides){
      c.save();c.scale(d,1);
      rope(c,'M7 15Q-20 72 -44 86 M17 37Q-6 76 -43 101 M31 55Q9 103 -29 123 M42 78Q33 110 -7 127',2.2);
      c.restore()
    }
    c.restore();
    c.save();c.translate(-5,88);c.scale(1,.66);
    rope(c,'M0 -27A28 28 0 1 1 -1 -27Z',3.8);c.restore();
    for(let j=0;j<3;j++)rope(c,'M-10 '+(10+5*j)+'h20',4)
  }
  function swimmer(c,t,x,y,h,k){
    c.save();c.translate(x,y);c.scale(h*k,k);
    glow(c,1,2,77,'#94ffdbc9');
    E(c,3,6,44,12,'#102e5945');
    c.translate(0,sin(4*t)*4-9);
    const blink=t%3.4>3.22;
    tile(c,'swim'+blink,146,148,87,b=>turtle(b,blink,false));c.restore()
  }
  function ripples(c,x,y,t,r){
    for(let i=0;i<3;i++){
      const u=(t*.47+i/3)%1;
      c.save();c.globalAlpha*=sin(PI*u);
      oval(c,x,y,r*(.54+u*.58),r*(.21+u*.31),3,foam,.12,5.8);c.restore()
    }
  }
  function freed(c,o,t){
    const {pet:p,target:z}=o;
    if(!p||!z)return;
    c.save();c.translate(z.x,z.y);
    c.scale(1,.72);E(c,0,0,199,199,wash(c,0,0,196,'#257993ea','#44d3d7b0','#91fef500'));c.scale(1,1/.72);
    ripples(c,0,1,t,145);
    swimmer(c,t+1,-52,-7,-1,.72);swimmer(c,t,44,-25,1,.85);
    c.restore();
    ripples(c,p.x,p.y,t,53);
    swimmer(c,t,p.x,p.y,1,.75)
  }
  function trapped(c,t){
    tile(c,'mast',296,268,202,mast);
    c.save();c.translate(15,-150);
    c.rotate(sin(t*1.77)*.086);
    glow(c,0,86,99,'#85ffdfd9');
    c.save();c.translate(1,91);c.scale(.83,.83);
    const blink=t%3.4>3.22;
    tile(c,'fear'+blink,146,148,87,b=>turtle(b,blink,true));c.restore();
    tile(c,'net',161,170,20,net);
    c.restore()
  }
  function visible(v,o,r){
    return abs(o.x-v.stage.x)<800/v.stage.zoom+r&&abs(o.y-v.stage.y)<450/v.stage.zoom+r
  }
  function floor(v,g){
    if(!g.explore||g.trial)return;
    const c=v.c,t=v.lowMotion?0:v.t,night=g.stage===2;
    for(const o of g.explore.sites){
      if(o.venture){
        if(!o.done&&o.phase!=='abandoned'&&visible(v,o,600))globalThis.BayVentureFX?.floor(v,g,o);
        continue
      }
      if(o.phase==='abandoned'||o.phase==='done'&&o.kind!=='garden'&&o.kind!=='nest')continue;
      if(o.kind==='turtle'&&o.phase==='active'){
        freed(c,o,t);continue
      }
      if(!visible(v,o,o.kind==='garden'?437:285))continue;
      c.save();c.translate(o.x,o.y);c.lineCap=c.lineJoin='round';
      switch(o.kind){
        case 'garden':garden(c,o,night,t,g.time-o.at,v.lowMotion);break;
        case 'nest':nest(c,o,t);break;
        case 'chest':{
          const open=o.phase==='active';
          glow(c,0,-23,130,'#ffb94996');
          tile(c,'box'+open,283,259,198,b=>treasure(b,open));
          if(open)glow(c,0,-91,81,'#fff39bba');
          break
        }
        case 'turtle':trapped(c,t);break;
        case 'idol':tile(c,'idol',269,271,210,obelisk);break;
      }
      if(night&&o.kind!=='garden')glow(c,-14,-34,131,'#5073ff24');
      c.restore()
    }
  }
  // Tiny overhead particles only: all solid silhouettes sit below enemies,
  // pickups and warning geometry. No screen flashes on entering a site.
  function top(v,g){
    if(!g.explore||g.trial)return;
    const c=v.c,t=v.lowMotion?0:v.t;
    c.save();
    for(const o of g.explore.sites){
      if(o.venture){
        if(!o.done&&o.phase!=='abandoned'&&visible(v,o,600))globalThis.BayVentureFX?.top(v,g,o);
        continue
      }
      if(o.phase==='abandoned'||o.phase==='done'&&o.kind!=='garden'||!visible(v,o,416))continue;
      if(o.kind==='turtle'&&o.phase==='active')continue;
      const pool=o.kind==='garden',hot=o.kind==='nest'||o.kind==='idol';
      const n=pool?23:8;
      for(let i=0;i<n;i++){
        const u=(t*(hot?.56:.29)+i*.623)%1;
        const d=(pool?(o.phase==='idle'?174:296):hot?83:64)*(.68+.31*sin(i*3.6));
        const x=o.x+d*cos(i*2.39)+sin(i+t*1.24)*7;
        const y=o.y+(pool?d*.73*sin(i*2.39):-32)-u*(pool?105:111);
        if(abs(x-g.player.x)<101&&abs(y-g.player.y)<120)continue;
        const r=sin(PI*u);
        if(pool&&i%3){
          oval(c,x,y,4*r,5*r,1.4,'#e9fff8d1');E(c,x-1,y-2,1.25*r,1.25*r,foam)
        }else star(c,x,y,(hot?4.2:6)*r,o.variant==='deep'?foam:hot?'#ff9969':milk)
      }
    }
    c.restore()
  }
  globalThis.BaySecretFX=Object.freeze({floor,top});
})();


