// Five performed shots. No simulation, saved-state reads or random streams.
// Narration shares the exact same clock as the ship bell, storm and anchor.
(() => {
  'use strict';
  const {cos,sin,PI,max,min,abs,round}=Math, TAU=PI*2;
  const {ellipse,path,poly,star,unit}=BayDraw;
  const starts=Object.freeze([0,4.6,9.3,13.7,17.6]),duration=22;
  const lines=[
    ['我替港里的船长画海图。','今天，卖鱼的婆婆说我少画了一盏灯。'],
    ['「十二座灯塔，我挨个儿去过呀。」','「那你去的时候，潮退到底了吗？」'],
    ['婆婆拿橘子压住了图角。','「等潮退尽，雾外头还会亮一盏。」'],
    ['我赶到海口时，将军正在锁最后一道铁链。','「将军，您防着谁进来？」他摇摇头。「怕你们出去。」'],
    ['那天，我没舍得在图角签名。','那块空白，正好留给第十三盏灯。']
  ];
  const smooth=x=>(x=unit(x),x*x*(3-2*x));
  const fall=x=>1-(1-unit(x))**3;
  const navy='#061929',hull='#38222b',pale='#ffefbd';
  const grad=(c,y,h,...colors)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
  };
  function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function light(c,x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(c,x-r,y-r,r*2,r*2,g)
  }
  function lamp(c,x,y,k){
    c.save();c.translate(x,y);
    light(c,0,0,86+34*k,'#ffc64170');
    path(c,'M-8 -10L-4 -15L4 -15L9 -10L7 10L3 14L-4 14L-8 10Z','#ffd861',hull,3);
    ellipse(c,0,0,5,9,'#ffffda');
    path(c,'M-12 -10L-3 -18H3L11 -10Z M-9 10H9L6 15H-6Z','#b36836',hull,2);
    if(k>0){
      c.globalAlpha=k;light(c,0,0,54,'#fff6aaff');star(c,0,0,19,'#fff9da')
    }
    c.restore()
  }
  // The spar, two sails, fluttering pennant, compass rose and oil lamps
  // belong to a single hull. Its waterline follows the passing swell.
  function sailboat(c,x,y,scale,pitch,t,storm,quiet){
    const force=storm?1.5:1,motion=quiet?0:sin(t*3)*force;
    const pulse=quiet?0:max(0,...[1.7,2.2,2.7].map(k=>1-abs(t-k-.04)*5));
    c.save();c.translate(x,y);c.rotate(pitch);c.scale(scale,scale);
    const rope=storm?'#272637':'#653e35';
    const cloth=storm?grad(c,-270,220,'#ffc783','#c2d2d0','#8c9ca6','#673939')
      :grad(c,-270,220,'#ffe8a4','#fff9d3','#dca366','#9c4834');
    const frame='M-238 -116L-35 -309L193 -73M-32 -299L-124 -74M-182 -64L-92 -258L-31 -275';
    path(c,frame,null,rope,1.8);
    path(c,'M-36 -319L-32 -319L-24 -43H-36Z M-220 -107L-264 -128L-266 -132L-129 -85Z','#ab6135',hull,3);
    path(c,'M-34 -272L-34 -313 M-255 -128L-168 -92',null,pale,2);
    path(c,'M-37 -311Q3 -328 44 '+(-308+motion*8)+'Q85 '+(-286-motion*9)+' 125 -312L99 -291L122 -286Q82 -268 44 '+(-286+motion*7)+'Q3 -303 -37 -290Z','#bd4426','#572229',1.5);
    path(c,'M-35 -308Q19 -324 43 '+(-304+motion*8)+'Q67 '+(-286-motion*9)+' 114 -306',null,'#ffb659',2);
    path(c,'M-48 -273Q-142 -255 -209 -111Q-140 -143 -49 -124Q-73 -189 -48 -273Z',cloth,rope,3);
    path(c,'M-53 -265Q-117 -215 -184 -124Q-132 -143 -67 -132Q-109 -159 -53 -265Z','#bd674745');
    path(c,'M-53 -267Q-147 -247 -201 -119M-160 -166Q-121 -189 -75 -192',null,pale,2);
    path(c,'M-28 -279Q73 -276 89 -267Q144 -202 125 -104Q54 -127 -25 -112Q-44 -196 -28 -279Z',cloth,rope,3);
    path(c,'M-18 -274Q-23 -167 17 -127Q-13 -208 9 -274Z M93 -257Q129 -171 102 -116L124 -108Q142 -190 93 -257Z','#ce753665');
    path(c,'M-31 -140Q57 -154 129 -130M-29 -254Q12 -250 98 -249',null,'#b94e2c',8);
    path(c,'M-39 -276L105 -265M-41 -108Q60 -130 140 -101',null,rope,5);
    path(c,'M-37 -279L103 -268M-37 -111Q63 -133 140 -104',null,'#ffc470',2);
    c.save();c.translate(40,-192);c.rotate(.064);compass(c,.69,'#9d4023');c.restore();
    // Raised cabin, rail and brass portlights.
    path(c,'M75 -51L76 -99Q115 -96 149 -102L155 -62Z','#703b29',hull,3);
    path(c,'M62 -99L78 -114L147 -119L164 -100Z','#294256',hull,3);
    path(c,'M68 -98L157 -103',null,'#f7b454',3);
    for(let i=0;i<4;i++)box(c,84+16*i,-93-i,9,17,i%2?'#ffb331':'#ffdd78');
    path(c,'M-222 -113Q-77 -26 201 -91L160 -9Q24 22 -144 -4Q-200 -38 -222 -113Z',
      grad(c,-109,122,'#d98e47','#833d26','#193448','#193441'),hull,5);
    path(c,'M-220 -110Q-45 -27 200 -88L193 -68Q-17 -15 -211 -89Z','#dc7143',hull,3);
    path(c,'M-220 -111Q-44 -33 204 -92M-187 -60Q-89 -11 180 -47',null,'#ffd076',4);
    path(c,'M-163 -31Q9 -2 172 -31 M-167 -42Q-100 -22 -18 -25',null,'#b96b42',2);
    for(let i=0;i<8;i++){
      const z=i-3.5;
      ellipse(c,-143+42*i,-27-z*z*1.33,7,6,'#291e24');
      ellipse(c,-144+42*i,-28-z*z*1.33,4.5,4.5,i%3?'#ffbf60':'#ffc789')
    }
    for(const [xx,yy] of [[-198,-111],[169,-89],[-32,-291]]){
      path(c,'M'+xx+' '+yy+'v-34',null,hull,3);lamp(c,xx,yy-29,pulse)
    }
    c.restore();
    if(!quiet&&!storm)for(const beat of [1.7,2.2,2.7]){
      const k=(t-beat)/1.12;if(k<0||k>=1)continue;
      c.save();c.globalAlpha=(1-k)**1.4*.85;c.strokeStyle='#fff8c8';c.lineWidth=(1-k)*4+1;
      c.beginPath();c.arc(x-32*scale,y-320*scale,(19+214*fall(k))*scale,0,TAU);c.stroke();c.restore()
    }
  }
  function wake(c,x,y,t,scale,pitch,storm){
    c.save();c.translate(x,y);c.rotate(pitch);c.scale(scale,scale);
    path(c,'M-159 -8Q-143 -17 -118 -10L-133 -9Q-89 11 4 5Q114 11 164 2L145 9L388 21Q180 30 77 20Q-77 26 -158 -2Z',
      storm?'#4d93aeb5':'#46a9bdb2');
    path(c,'M-154 -10Q-133 -16 -118 -3L-136 -8Q-44 17 86 10Q-101 22 -154 -10M165 6L316 16L101 13Z','#fff7dcc4');
    for(let i=0;i<75;i++){
      const q=(t*.81+i*.84)%1,h=(4+26*(i%7)/6)*(storm?2.4:1);
      c.globalAlpha=.79*sin(q*PI);
      const bow=i<28;
      ellipse(c,bow?-157+q*65+18*sin(i): -133+q*540+25*sin(i),
        bow?-5+4*q*(q-1)*h:12+10*q+6*sin(i),bow?1+i%4:3+i%17,1+i%3,'#fffee1')
    }
    c.restore()
  }
  function birds(c,t,x,y){
    for(let i=0;i<6;i++){
      const a=sin(t*4+i*3.5)*.3-.18;
      c.save();c.translate(x-i*37+37*t,y+(i%3)*14-12*t);
      c.scale(.62+i*.116,.62+i*.116);
      for(const s of [-1,1]){
        c.save();c.scale(s,1);c.rotate(a);path(c,'M0 0Q6 -14 18 -3Q8 -8 2 3Z','#334354');c.restore()
      }
      c.restore()
    }
  }
  function ferry(c,v,t,quiet){
    // The opening and departure share the same horizon and lighthouse.
    const x=1190-87*t,y=606+sin(t*2.9)*5;
    c.drawImage(v.a.wharf121,223,185,1150,404,0,0,1600,689);
    box(c,0,0,1600,689,grad(c,0,689,'#02133852','#ff96310f','#e67d3517'));
    birds(c,t,503,289);
    for(let i=0;i<105;i++){
      const q=sin(t*2.6+i*6.9);
      if(q>.04){
        const dx=309+cos(i*1.8)*(81+i%43),dy=501+i*43%168;
        ellipse(c,dx,dy,23*q,1.3,'#ffedad88');
        if(q>.77&&i%3===0)star(c,dx,dy,(q-.77)*31,'#fffae7')
      }
    }
    c.save();c.translate(x,y);c.scale(1,-.24);c.globalAlpha=.21;
    sailboat(c,0,0,1.05,.021*sin(t*2),t,false,true);c.restore();
    const pitch=.021*sin(t*2);
    sailboat(c,x,y,1.05,pitch,t,false,quiet);wake(c,x,y,t,1.05,pitch,false);
    // Break the waterline with whitecaps and a low foreground swell.
    box(c,0,616,1600,103,grad(c,616,91,'#10465c00','#114358','#053145'));
    box(c,0,712,1600,193,'#053145');
    BayCove.breeze(c,t,quiet)
  }
  function rain(c,t,count){
    c.save();c.strokeStyle='#c5ffff47';c.lineWidth=1.5;c.beginPath();
    for(let i=0;i<count;i++){
      const k=(i*3.7141+t*(1.04+i%6*.061))%1;
      const x=(1847+i*617.46)%2200-k*490,y=k*900;
      c.moveTo(x,y);c.lineTo(x+7+i%10,y-13-i%20)
    }
    c.stroke();c.restore()
  }
  function swell(c,t,y,depth,amplitude,color,top){
    const wave=x=>y+amplitude*(.6*sin(x*.009+depth+t*2.1)+.34*cos(x*.017-t*1.4)+.09*sin(x*.038+depth+t));
    c.beginPath();c.moveTo(-10,940);
    for(let i=-10;i<=1610;i+=7)c.lineTo(i,wave(i));
    c.lineTo(1610,941);c.closePath();c.fillStyle=grad(c,y-amplitude,amplitude*2.7,top,color);c.fill();
    // Brush along the slope. The crest, wake and foam follow the same phase.
    for(let i=0;i<160;i++){
      const x=(i*147.1+t*110)%1730-87,l=5+i%34;
      const k=(t*.6+i*.381)%1,Y=wave(x),d=wave(x+l)-Y,h=amplitude*.079;
      c.beginPath();c.moveTo(x,Y+2);
      c.quadraticCurveTo(x+l*.37,Y+d*.3-h,x+l,Y+d+1);
      c.quadraticCurveTo(x+l*.65,Y+d*.71+h,x,Y+2);
      c.fillStyle=i%4?'#7bb8c584':'#cef2efc5';c.fill();
      const q=Y+7+amplitude*(i*.327%1),w=l*1.6;
      poly(c,[x,q,x+w*.4,q+d*.21-h*.3,x+w,q+d*.39,x+w*.5,q+d*.26+h*.61],i%4?'#bcecf226':'#08183027');
      if(i%3===0)ellipse(c,x+12,Y-6-4*k*(1-k)*h*7,1+i%5,1+i%3,'#e3ffff90')
    }
  }
  function storm(c,v,t,quiet){
    c.drawImage(v.a.wharf121,163,177,1190,392,0,0,1600,625);
    box(c,0,0,1600,800,grad(c,0,635,'#05152cfd','#02284bed','#124873ba'));
    const pulse=quiet?0:max(0,1-abs(t-.65)*3)*unit(v.flash??1);
    if(pulse){
      c.save();c.globalAlpha=pulse;light(c,1142,176,483,'#c8eeffac');
      path(c,'M1006 0L1108 137L1084 119L1199 256L1165 247L1315 430L1177 259L1218 276L1101 129L1130 153L1025 0Z','#fffcea');
      path(c,'M1093 116L1201 144L1192 126L1241 166 M1202 265L1160 305L1151 350',null,'#b4deff',2);
      c.restore()
    }
    // The distant light only shines through where the fog thins. Never
    // reveal a building, a boat or a face behind the reflection.
    box(c,0,265,1600,230,grad(c,265,230,'#c6e9f400','#8da69c63','#325171d7'));
    swell(c,t,435,5,16,'#1e495f','#4e8498');
    const lit=quiet?.87:smooth((t-.67)/1.7);
    c.save();c.globalAlpha=lit;
    light(c,516,343,238,'#ffc368ac');light(c,516,343,82,'#ff872db8');
    star(c,516,343,21+3*sin(t*3),'#fff7c5');ellipse(c,516,343,7,14,'#fffdf2');
    for(let j=0;j<42;j++){
      const x=516+sin(j*6.9+t*3)*j*.9;
      ellipse(c,x,435+j*2,4+9*(1+sin(t*4+j*1.5)),1+j%2,j%3?'#ffda86ac':'#fffaeeb3')
    }
    c.restore();
    for(let j=0;j<5;j++){
      const x=240+j*381-47*t;
      c.save();c.translate(x,415-43*(j%3));
      path(c,'M-577 -23Q-503 -38 -413 -25T-182 -29T77 -31L195 -25Q-6 -13 -60 -4T-577 -23','#b4cdd526');
      c.restore()
    }
    swell(c,t,510,3,36,'#255375','#6da4ba');
    const x=1280-t*61,y=583+18*sin(2.46*t),pitch=.078*sin(2.22*t);
    sailboat(c,x,y,1.02,pitch,t,true,true);wake(c,x,y,t,1.02,pitch,true);
    swell(c,t,605,1,40,'#11314e','#4895a9');
    swell(c,t,668,3,38,'#051c30','#32778c');rain(c,t,89)
  }
  function citrus(c,t){
    const glow=c.createRadialGradient(-43,-71,3,-16,-35,161);
    ['#ffec96','#ffbb31','#fb7714','#bf360d','#4f1c14'].forEach((s,i)=>glow.addColorStop(i/4,s));
    const peel='M-8 -104C53 -127 110 -83 113 -12Q118 66 55 91Q21 106 -15 102C-106 101 -126 23 -113 -38Q-91 -115 -8 -104Z';
    path(c,peel,glow,'#823213',3);
    c.save();c.clip(new Path2D(peel));
    for(let i=0;i<492;i++){
      const x=sin(174.77*i)*113,y=cos(825.13*i)*103;
      ellipse(c,x,y,1+i%4*.3,1+i%2*.66,i%4?'#fff28b51':'#64211145')
    }
    path(c,'M-102 -66Q-52 -119 8 -99Q-76 -93 -101 -51Z','#fff8a9');
    path(c,'M84 -87Q146 35 50 88Q131 64 122 -33Z','#ffa443');c.restore();
    ellipse(c,-7,-96,19,6,'#994120');
    path(c,'M-10 -92L-16 -133L-6 -139L2 -96Z','#4e4722','#622a16',2);
    for(const d of [-1,1]){
      c.save();c.translate(-10,-113);c.rotate((d===1?-.07:.18)+.04*sin(t*3+d));c.scale(d===1?.87:-1,d===1?1:.78);
      path(c,'M0 0Q20 -76 126 -20C73 -21 50 43 0 0Z',grad(c,-48,57,'#d6e63f','#78a332','#284724'),'#4c4613',3);
      path(c,'M1 -1Q46 -34 113 -20Q41 -41 1 -1Z','#e8d53c');c.restore()
    }
    ellipse(c,-58,-58,12,5,'#fffed8ce');ellipse(c,-80,-47,5,4,'#fffdec');star(c,-69,-61,4+3*sin(t*3))
  }
  function compass(c,k,col){
    c.save();c.scale(k,k);
    for(const r of [35,42]){
      c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=col;c.lineWidth=r===35?1.4:3;c.stroke()
    }
    for(let j=0;j<8;j++){
      const len=j%2?37:59;
      poly(c,[0,0,0,-len,9,-9],col);
      poly(c,[0,0,0,-len,-9,-9],pale,col,1.4);
      c.rotate(PI/4)
    }
    ellipse(c,0,0,6,6,col);ellipse(c,0,0,4,4,pale);c.restore()
  }
  function chart(c,v,t,quiet){
    c.drawImage(v.a.wharf121,0,126,1600,774,0,0,1600,900);
    box(c,0,0,1600,900,grad(c,0,720,'#1620357a','#351b1ba6','#1f1518c7'));
    c.save();c.translate(768,406);c.rotate(-.071);
    const z=1.03+.018*t;c.scale(z,z);
    const paper='M-492 -244L-217 -249L-196 -244L30 -248L122 -246L412 -253L418 -246L482 -252L491 227L214 231L208 225L201 231L-481 241Z';
    c.save();c.translate(2,21);path(c,paper,'#48231788');c.restore();
    path(c,paper,grad(c,-245,499,'#d39b5c','#fff2c2','#eed59c','#c79656'),'#7f461d',6);
    c.save();c.clip(new Path2D(paper));
    path(c,'M-478 -232L465 -234L475 206L-462 223Z',null,'#885128',2.7);
    c.setLineDash([3,7]);
    for(let x=-391;x<470;x+=83)path(c,'M'+x+' -232l10 442',null,'#94715187',1.4);
    for(let y=-152;y<211;y+=72)path(c,'M-472 '+y+'l936 -9',null,'#94715187',1.4);
    c.setLineDash([]);
    // Brushed outlines follow the shore and small islands. The north-east
    // corner stays empty so the audience can see what the child will fill.
    const islands=[[-398,-22,101,93],[-191,-141,112,49],[-109,48,129,88],[95,-50,60,57],[243,101,94,48]];
    for(const [x,y,w,h] of islands){
      c.save();c.translate(x,y);
      let shore='';
      for(let i=0;i<72;i++){
        const a=TAU*i/72,r=.86+sin((3+x%2)*a+x)*.16+cos(a*7-y)*.09+sin(29*a)*.029+sin(16*a)*.04;
        shore+=(i?'L':'M')+round(cos(a)*w*r)+' '+round(sin(a)*h*r)
      }
      for(const k of [1.24,1.14,1]){
        c.save();c.scale(k,k);path(c,shore+'Z',k===1?'#82a289':'#8da79625',k===1?'#325768':'#69948e',k===1?3:1);c.restore()
      }
      c.save();c.clip(new Path2D(shore+'Z'));
      for(let i=0;i<33;i++){
        const x=sin(i*5.43)*w,y=cos(i*7.7)*h;
        path(c,'M'+x+' '+y+'l-13 6',null,'#f7e9b955',1.5)
      }
      for(let i=0;i<w/24;i++){
        c.save();c.translate(-w*.43+17*i,sin(i*.78+x)*h*.18);
        const peak=-17-(i*19+round(x))%15;
        poly(c,[-14,8,0,peak,20,7,0,2],i%2?'#9eae84':'#b1b385','#3c5e59',1.5);
        poly(c,[0,peak,15,2,11,0,10,2,4,-2,6,0,2,-2],'#4b6b62');
        c.restore()
      }
      for(let j=0;j<10;j++){
        const x=cos(j*34)*w*.58,y=h*.49+sin(5*j)*h*.12;
        path(c,'M'+x+' '+y+'v-8l-4 3l4 -8l4 8l-4 -3',null,'#3d6258',1.1)
      }
      c.restore();
      c.restore()
    }
    c.save();c.translate(-374,151);compass(c,.98,'#85432b');c.restore();
    for(let j=0;j<11;j++)path(c,'M'+(-381+j*23)+' -205h23',null,j%2?'#b34328':'#684029',6);
    for(let j=0;j<101;j++){
      const x=-458+j*169%913,y=-210+j*71%412;
      if(x>162&&y<17||islands.some(([u,v,w,h])=>Math.hypot((x-u)/w,(y-v)/h)<1.12))continue;
      path(c,'M'+x+' '+y+'q6 6 12 0q6 6 12 0',null,'#74542276',1.5)
    }
    // Little whale among the reefs. The same drawing is mentioned in the journal.
    c.save();c.translate(369,-9);c.rotate(.14);
    path(c,'M-39 5Q-52 -19 -18 -21Q14 -22 21 2Q31 12 39 -6Q25 -8 22 -22Q37 -24 42 -13Q53 -23 60 -17Q55 -6 45 -5Q32 27 -19 14Z','#55767c','#364952',2);
    path(c,'M-40 -1Q-28 10 -18 4Q-8 15 19 7Q-33 31 -40 -1Z','#efd89f','#364952',1.3);
    ellipse(c,-18,-6,2.7,2.7,'#32251e');
    path(c,'M-10 -23Q-22 -43 -28 -32 M-9 -24Q-5 -48 4 -39 M-13 -27L-17 -38 M-7 -28Q0 -37 11 -31',null,'#556d72',1.8);
    path(c,'M-40 18Q-31 25 -22 18Q-11 25 0 18Q8 23 16 18M18 13Q23 17 30 11',null,'#52676b',2);
    c.restore();
    const towers=[[-251,147],[-283,64],[-334,-34],[-319,-153],[-166,-199],[-42,-135],[76,-128],[149,-55],[208,28],[76,103],[-17,154],[-97,-35]];
    for(const [i,[x,y]] of towers.entries()){
      c.save();c.translate(x,y);
      const k=quiet?1:unit(.9-abs(t-1-.078*i)*5);
      if(k)light(c,0,-12,46*k,'#ffbb3fdd');
      path(c,'M-9 7L-5 -10H5L9 7Z',pale,'#563320',2.3);
      path(c,'M-6 -3L6 -7L7 -1L-8 3Z M-11 -12L0 -23L11 -12Z','#b34526');
      ellipse(c,0,-10,5,4,'#ffbf44');
      path(c,'M-13 8L13 8',null,'#623623',3);c.restore()
    }
    c.restore();
    c.save();c.translate(345,-192);c.rotate(-.26);
    path(c,'M-89 0L-52 -9H208V10H-52Z','#fbcc75','#5c301b',3);
    path(c,'M-89 0L-68 -6V6Z','#33292c');
    path(c,'M-49 -8H206V9H-48L-43 2Z','#b94524');
    path(c,'M-47 -6H205',null,'#ffb652',3);path(c,'M-47 5H205',null,'#7a2b16',4);
    c.restore();
    const k=quiet?1:fall((t+.03)/1.12),x=609-k*220,y=148+13*k-17*abs(sin(k*2*PI))*(1-k);
    ellipse(c,x,y+8,112,69,'#5f341d40');ellipse(c,x-3,y+14,103,57,'#5e291837');
    c.save();c.translate(x,y-16);c.rotate((1-k)*2.1-.15);c.scale(.87,.87);citrus(c,t);c.restore();
    c.restore();
    for(let i=0;i<63;i++){
      const u=.49+.42*sin(t*2+i*2.51);
      ellipse(c,117+i*113%1410+11*sin(t+i),160+i*99%460-16*t,u*3,u*3,'#fff1a9d8')
    }
  }
  function chain(c,y,a,k,u,t){
    c.save();c.translate(800,y+(1-u)*515);c.rotate(a);c.scale(k,k);
    const sag=85*(1-u)+12*sin(t*12)*(1-unit((t-.6)*1.5));
    for(let i=-18;i<=18;i++){
      const x=i*70,v=sag*(1-x*x/1350000),edge=i%2;
      c.save();c.translate(x,v);c.rotate(-sag*x/675000);
      if(edge){
        path(c,'M-53 0L53 0',null,'#0f1324',28);
        path(c,'M-51 0L51 0',null,'#34435a',17);
        path(c,'M-47 -6L45 -6',null,'#996847',3)
      }else{
        const link='M-24 -25H24 A25 25 0 0 1 24 25H-24 A25 25 0 0 1 -24 -25Z';
        path(c,link,null,'#0e1423',23);
        path(c,link,null,grad(c,-32,63,'#c98651','#553746','#2d344a','#182639'),15);
        path(c,'M-31 -27H24Q34 -27 40 -21 M-40 5Q-37 17 -24 19H-8',null,'#f2ac5e',2.4);
      }
      c.restore()
    }
    c.restore()
  }
  function lock(c,v,t,quiet){
    c.drawImage(v.a.surge124,0,0);box(c,0,0,1600,900,'#001a3640');
    for(let i=0;i<213;i++){
      const k=(t*(.39+i%5*.078)+i*.701)%1;
      const x=101+i*63%939-k*49,y=451+i*135%148-4*k*(1-k)*(28+i%101);
      ellipse(c,x,y,1+i%3*.9,1+i%4*.7,i%4?'#fff9dbaf':'#ffe27591')
    }
    chain(c,506,-.14,.81,quiet?1:smooth(t/.61),t);
    chain(c,568,.18,.97,quiet?1:smooth((t-.06)/.63),t);
    chain(c,627,-.05,1.14,quiet?1:smooth((t-.13)/.59),t);
    if(!quiet)for(let i=0;i<87;i++){
      const k=unit((t-.52-i%7*.049)/.91),x=190+i*571%1270-101*k;
      if(k>0&&k<1)star(c,x,611+378*k*k-k*(411+i%7*32),sin(PI*k)*(2+i%6),'#ffcc63')
    }
    rain(c,t,101)
  }
  function row(c,v,t,quiet){
    const {model}=v;
    c.drawImage(v.a.wharf121,223,185,1150,404,0,0,1600,689);
    box(c,0,596,1600,109,grad(c,596,96,'#10476000','#104760'));
    box(c,0,0,1600,800,grad(c,0,741,'#122f4745','#ffcd5109','#96d4d85c'));
    birds(c,t,689,288);
    for(let i=0;i<88;i++){
      const k=sin(t*2+i*3.24);
      if(k>0)star(c,308+96*cos(i*.84),510+i*71%121,7*k,pale)
    }
    c.save();c.translate(999-t*68,582+sin(t*3)*7);c.rotate(.026*sin(t*3.1));
    path(c,'M-474 -41Q-178 -147 437 -34L314 62H-349Z','#502a26',hull,8);
    const turn=smooth((t-1.04)/1.92);
    const ok=v.use3D&&model.ready&&model.render({t,studio:true,storm:true,weapon:'hammer',form:0,rangeRank:0,
      yaw:-.4-.86*turn,headTurn:-.09-.13*sin(t*1.4),side:-1,hand:-1,motion:.65,run:0,stride:0,dash:false,
      charge:-1,ready:{combo:1,level:0},night:false,flashStrength:v.flash},[]);
    if(ok)model.draw(c,50,23,2.52);
    else{
      c.save();c.scale(-1,1);
      c.drawImage(v.a.pup,37,26,418,440,-261,-405,399,420);c.restore()
    }
    path(c,'M-487 -86Q-131 39 426 -66L354 69Q-159 125 -406 53Z',grad(c,-67,155,'#ffbf4a','#a4512c','#482435'),hull,8);
    path(c,'M-497 -88Q-139 41 439 -67M-461 -49Q-117 62 409 -36',null,hull,11);
    path(c,'M-497 -89Q-139 37 439 -69M-437 -14Q-108 81 388 -8',null,'#ffdc84',5);
    for(let i=0;i<11;i++)ellipse(c,-389+i*72,35-(i-5)**2*1.05,6,6,'#74361d');
    path(c,'M-448 -76L-455 -201',null,hull,14);
    path(c,'M-451 -185Q-404 -204 -394 -155',null,hull,6);
    c.save();c.translate(-395,-110);c.rotate(.12*sin(t*3));c.scale(2.1,2.1);lamp(c,0,0,.41);c.restore();
    c.restore();
    swell(c,t,662,2,22,'#16445c','#70abb7');
    BayCove.breeze(c,t,quiet)
  }
  const acts=[ferry,storm,chart,lock,row];
  function draw(c,app,seconds,reduced){
    const time=max(0,min(duration,seconds)),i=starts.findLastIndex(a=>time>=a),t=time-starts[i];
    const left=(starts[i+1]??duration)-time;
    c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=1;
    box(c,0,0,1600,900,navy);
    acts[i](c,app.paint,reduced?[2.1,2.2,2.4,2.6,3.4][i]:t,reduced);
    const vignette=c.createRadialGradient(833,413,285,800,431,886);
    vignette.addColorStop(0,'#04152b00');vignette.addColorStop(1,'#00102578');box(c,0,0,1600,900,vignette);
    box(c,0,566,1600,334,grad(c,566,334,'#04192900','#051827ae','#041728f9','#041420'));
    box(c,0,0,1600,61,grad(c,0,61,'#03172393','#04132400'));
    c.textAlign='center';c.textBaseline='middle';
    for(let j=0;j<2;j++){
      c.globalAlpha=smooth((t-.15-j*.63)/.32);
      c.font='bold '+(j?46:37)+'px "STKaiti","KaiTi","Microsoft YaHei",sans-serif';
      c.shadowColor='#031627';c.shadowBlur=7;c.shadowOffsetY=3;
      c.fillStyle=j?'#fff5d0':'#ffd892';c.fillText(lines[i][j],800,730+63*j,1320);
      c.shadowBlur=c.shadowOffsetY=0
    }
    c.globalAlpha=1;
    const fade=1-min(smooth(t/(i ? .21 : .5)),smooth(left/(i===4 ? .5 : .23)));
    if(fade){c.globalAlpha=fade;box(c,0,0,1600,900,navy)}
    c.restore()
  }
  globalThis.BayPrologue=Object.freeze({duration,starts,draw})
})();