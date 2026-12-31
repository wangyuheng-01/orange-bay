// Two cut-paper headdresses attached to the actual sprite transform on both
// islands. The named weapons, shadows and attack outlines stay in captain-fx.
(() => {
  'use strict';
  const ink='#2d1930',gold='#ef9c37',sun='#fff2ad',coral='#c74835';
  function paint(c,top,h,...colors){
    const g=c.createLinearGradient(0,top,4,top+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function general(c,power){
    const {path,poly,ellipse}=BayDraw;
    // Lacquered helmet, sea-foam horns and a bronze keel.
    const shade=paint(c,-54,56,'#5fbba8','#184862','#11283c');
    path(c,'M-63 5 Q-54 -49 -5 -52 Q48 -56 69 -6 L65 12 Q28 -6 -59 9 Z',shade,ink,4);
    path(c,'M-42 -10 Q-35 -46 -7 -51 Q-36 -44 -52 -9Z M6 -52 Q32 -47 46 -7 Q39 -41 6 -52Z','#88d2bb');
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      c.translate(1,0);c.rotate(.15*power);
      const tooth='M5 -15 Q48 -32 58 -75 Q72 -32 20 -7 L10 -8Z';
      path(c,tooth,paint(c,-70,63,'#fffdde','#ffd379','#c8641c'),ink,4);
      path(c,'M18 -16 Q53 -36 58 -64 Q59 -38 18 -16Z',sun);
      c.restore();
    }
    path(c,'M-70 4 Q-27 -23 21 -15 L69 -9 L68 0 Q-28 -8 -67 12Z',gold,ink,3);
    path(c,'M-61 4 Q-33 -12 10 -13',null,sun,2.5);
    for(let i=0;i<3;i++){
      const y=i*12-3;
      c.save();c.translate(39+i*3,y);c.rotate(-.13*power);
      path(c,'M-5 -9 L28 -8 L35 8 L2 8 Z',i===1?'#26647a':'#19455e',ink,3);
      path(c,'M3 5 L32 5',null,gold,3);ellipse(c,6,-2,2.1,2.1,sun);c.restore();
    }
    poly(c,[-26,-13,-12,-37,7,-15,-10,6],gold,ink,3);
    poly(c,[-20,-13,-11,-30,1,-15,-10,-1],coral);
    poly(c,[-20,-13,-11,-30,-9,-15],'#ffa467');
  }
  function keeper(c,k,echo){
    const {path,ellipse,star,poly}=BayDraw;
    const shade=paint(c,-65,69,'#ffde88',echo?'#ff6842':'#db4067','#6e2149');
    const w=.98+.12*k;c.scale(w,1/w);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(68,0);c.rotate(-.10-k*.38);
      path(c,'M0 -6 Q14 26 0 51',null,ink,5);
      path(c,'M0 -6 Q14 26 0 51',null,gold,2.5);
      path(c,'M1 39 Q10 56 6 74 L2 68 L-9 74 Q-10 52 1 39Z',coral,ink,2.8);
      ellipse(c,2,38,7,8,ink);ellipse(c,2,38,5,6,sun);c.restore();
    }
    path(c,'M-80 3 Q-43 -20 -23 -54 Q0 -64 22 -54 Q39 -21 80 3 Q21 32 -80 3Z',shade,ink,4);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      path(c,'M5 -54 Q15 -26 46 -8 Q13 -15 5 -54Z','#ffbc67');
      path(c,'M13 -52 Q30 -28 61 -3 Q27 -19 13 -52Z','#a22a4c');c.restore();
    }
    path(c,'M-77 1 Q-1 -22 78 1 L77 7 Q-12 -9 -77 7Z',gold,ink,3);
    path(c,'M-67 1 Q-10 -13 54 -4',null,sun,2.3);
    ellipse(c,0,-55,25,6,ink);ellipse(c,0,-57,23,5,gold);
    const pearl=paint(c,-87,30,sun,'#83f4de','#1a92ad');
    ellipse(c,0,-71,14,15,ink);ellipse(c,0,-71,11,12,pearl);star(c,-5,-76,5);
    poly(c,[-18,-6,0,-27,17,-6,0,13],gold,ink,3);
    star(c,0,-6,12,sun);
  }
  function draw(c,e,w,h){
    const m=e.windup,k=m?1-m.life/m.maxLife:0;
    const fish=e.species==='fish',reef=!!e.species,anchor=e.captain===1;
    // Origins are measured from the top of each frame. The taller sprout
    // and its compact hurt sprite need different sockets for the brim.
    const compact=!reef&&!anchor&&(e.flash>.02||e.stun>.22);
    const y=anchor?(fish?.25:.30):reef?.20:compact?.19:e.rest?.41:.475;
    c.save();c.lineJoin='round';c.lineCap='round';
    c.translate(w*(anchor?(fish?-.04:.01):reef?0:.01),e.r*(reef?.9:.91)-h*(1-y));
    c.scale(w/(fish?228:anchor?218:205),w/(fish?228:anchor?218:205));
    c.rotate((anchor?-.055:-.02)+(m?.echo?.115:-.073)*Math.sin(k*Math.PI));
    if(anchor)general(c,m?.mode==='ring'?1-k:k);
    else keeper(c,k,!!m?.echo);
    c.restore();
  }
  globalThis.BayCrests=Object.freeze({draw});
})();
