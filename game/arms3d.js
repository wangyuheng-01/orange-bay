// Weapons are built along +X. The origin stays at the rear paw, with +Y up.
// Both cheeks carry real relief so the same mesh works for any viewing angle.
(() => {
  'use strict';
  const {sin, cos, PI, hypot} = Math;
  const gold = '#d99a54', light = '#ffd995', bronze = '#8e4c32';
  const pearl = '#fff2e7', shell = '#ffcfba', coral = '#ff6564';
  const aqua = '#58d6c0', sea = '#165575', foam = '#b5feff', blue = '#1751ae';
  const silver = '#c6def8', ice = '#57eaff', ruby = '#e71741', red = '#de3722';
  const fire = '#ff7b17', garnet = '#86192a', ink = '#202038';
  const both = [-1, 1];
  const axle = [0, PI / 2, 0];
  const face = [0, 0, 0];

  function makeWeapon(m, weapon, form = 0) {
    const tide = form === 1, blaze = form === 2, spear = weapon === 'spear';
    const enamel = blaze ? red : tide ? blue : sea;
    const jewel = blaze ? '#ff6614' : aqua;
    const grip = blaze ? '#a4282b' : tide ? '#164080' : spear ? '#007c84' : '#8a3f25';
    const stitch = blaze ? '#ff8d49' : tide ? silver : spear ? '#63ded4' : '#f6b875';
    // The lacquer, cut stones and nacre use the same palettes on all forms.
    for(const c of [gold,light,bronze,silver])m.palette[c]='metal';
    for(const c of [pearl,shell,'#d58786','#fff1ce','#ffdece','#ffe8dc','#ffcdbc','#ffe4cf'])m.palette[c]='shell';
    for(const c of [aqua,ruby,jewel,ice,'#168bff','#327dff','#32b7ff'])m.palette[c]='gem';
    m.palette[grip]='leather';m.palette[coral]='skin';m.palette[ink]='plain';
    m.palette['#ffe8f4']='shell';m.palette['#ffe3b7']='shell';
    m.defaultMaterial='metal';
    const bead = (x, y, z, r, c, gloss = .68) => m.ball([x,y,z],[r,r,r],c,face,gloss);
    const oval = (x, y, z, rx, ry, rz, c, tilt = 0, gloss = .36) =>
      m.ball([x,y,z],[rx,ry,rz],c,[0,0,tilt],gloss);
    const path = (c, points, gloss = .48, sides = 9) => m.tube(points,c,gloss,sides);
    const shaft = (a, b, y, r0, r1, c, gloss = .6, sides = 14) =>
      m.rod([a,y,0],[b,y,0],r0,r1,c,gloss,sides);
    const band = (x, y, r, thickness, c = gold) => m.ring([x,y,0],r,thickness,c,axle,.82);

    // Facets on each face are set proud of a dark seat and fine gold bezel.
    function stone(x, y, z, r, c, sides = 6) {
      for (const s of both) {
        const base = [x,y,z*s], rim = [x,y,(z+r*.31)*s];
        m.rod(base,rim,r*1.16,r,gold,.76,sides);
        m.rod(rim,[x,y,(z+r*.81)*s],r*.86,r*.38,c,.97,sides);
        bead(x-r*.24,y+r*.33,(z+r*.77)*s,r*.125,pearl,.98);
      }
    }

    // Weapon signatures share a compass rose, worn brass ferrules and waxed
    // leather. The grip's centreline and both hand sockets stay unchanged.
    function compass(x,y,z,r) {
      for(const side of both) {
        m.rod([x,y,side*(z-3)],[x,y,side*z],r*1.08,r,sea,.05,12);
        m.ring([x,y,z*side],r,.93,gold,face,.31,18,6);
        for(let i=0;i<4;i++){
          const a=PI*i/2,l=i%2?r*.86:r*1.42;
          m.rod([x,y,z*side],[x+l*cos(a),y+l*sin(a),z*side],r*.26,.04,i===0?light:gold,.12,5);
        }
        bead(x,y,(z+.7)*side,r*.24,pearl,.1)
      }
    }
    function handle() {
      const back=spear?-46:-19, end=spear?93:76;
      m.material('wood',()=>shaft(back,end,0,4.1,4.44,'#874229',.08,12));
      shaft(back+5,36,0,4.35,4.7,grip,.08,12);
      for(const side of both){
        const wrap=Array.from({length:37},(_,j)=>{
          const t=j/36,a=t*PI*6*side+.5;
          return [back+6+(29-back)*t,cos(a)*4.57,sin(a)*4.57,.39]
        });
        path(stitch,wrap,.13,5)
      }
      shaft(back-3,back+6,0,6.2,5.1,bronze,.19,10);
      band(back-2,0,5.1,1.41,light);band(back+4,0,4.92,.83);
      bead(back-3,0,0,4.57,spear?pearl:jewel,.32);
      shaft(35,47,0,5.12,5.5,sea,.12,10);
      for(const x of [35,47])band(x,0,4.75,1.12);
      if(spear){
        // Two short lengths of faded binding lift behind the thrust.
        path(scarlet,[[-35,0,0,2],[-32,-7,0,3.4],[-22,-13,-2,3.15],[-9,-11,-1,2],[-1,-17,1,0]],.03,7);
        path(scarlet,[[-34,-5,0,2],[-39,-11,0,3.2],[-39,-17,-2,1.8],[-36,-22,-3,0]],.03,7);
      }
    }
    const scarlet='#cb462f';m.palette[scarlet]='cloth';
    function scallop() {
      // Seven ridges grow from one hinge. Deep valleys and a thin visible
      // steel edge give the shell a clear shape even when seen side-on.
      const ribs=7;
      function fan(t,v,side){
        const a=(v-.5)*2.65;
        const rib=Math.sqrt(Math.max(0,.5-.5*cos(v*ribs*2*PI)));
        const r=t*(.883+.113*rib);
        const bulge=Math.pow(Math.max(0,sin(PI*t)),.58);
        const depth=((8.5+4.6*rib)*bulge+10.48*t**4)*Math.pow(Math.max(0,sin(v*PI)),.31);
        return [62+57*cos(a)*r,37*sin(a)*r,side*depth];
      }
      function edge(v,w){
        const [x,y,z]=fan(1,v,1);
        return [x+1.6*(1-w*w)*cos((v-.5)*2.65),y+1.6*(1-w*w)*sin((v-.5)*2.65),z*w]
      }
      m.material('metal',()=>m.tint('#112c48','#267882',(x,y,z)=>.87-.069*Math.abs(z),
        ()=>m.surface((v,u)=>edge(v,2*u-1),sea,.11,70,5)));
      for(const side of both){
        m.material('shell',()=>m.tint('#a7543d','#ffefcf',(x,y,z)=>{
          const d=hypot((x-62)/57,y/37);
          return .02+.85*d-.1*cos(d*17)+.014*Math.abs(z)
        },()=>m.surface((u,v)=>fan(u,side===1?v:1-v,side),shell,.08,17,56)));
        path(gold,Array.from({length:71},(_,i)=>[...edge(i/70,side),1.18]),.21,6);
        path(light,Array.from({length:57},(_,i)=>[...edge(i/56,.55*side),.44]),.17,5);
        path(bronze,Array.from({length:10},(_,i)=>[...fan(i/9,side<0?0:1,1),1.88-i*.1]),.12,6);
        for(let i=1;i<ribs;i++){
          path('#964c39',Array.from({length:14},(_,j)=>{
            const [x,y,z]=fan(.24+.76*j/13,i/ribs,side);
            return [x,y,z+side*.21,.31+.47*sin(j/13*PI)]
          }),.04,5)
        }
        // One inlaid arc of sea glass spans the valves on each side.
        path(sea,Array.from({length:57},(_,i)=>{
          const [x,y,z]=fan(.61+.08*sin(PI*i/56),i/56,side);
          return [x,y,z+.32*side,.1+1.32*Math.pow(sin(PI*i/56),.38)]
        }),.08,6);
        for(let j=0;j<ribs;j++){
          const [x,y,z]=fan(.79,(j+.5)/ribs,side);
          m.rod([x,y,z],[x,y,z+.74*side],1.48,.7,gold,.18,6)
        }
        path(gold,[[59,0,0,5.5],[65,side*8,0,4.2],[68,side*19,0,3.4],[71,side*27,0,1.98],[78,side*30,0,.02]],.24,8);
        path(sea,[[61,side*6,0,4],[67,side*12,0,4.6],[72,side*21,0,3.7],[82,side*24,0,.08]],.13,8);
        path(scarlet,[[52,-3,1.7,1.7],[50,-11,2,2.3],[43,-16,side*3,2.34],[41,-24,side*6,0]],.02,7);
      }
      shaft(50,67,0,4.72,9.1,bronze,.22,10);
      band(54,0,5.83,1.31,gold);band(61,0,7.6,1.4,light);
      oval(75,0,0,14,10.7,11.7,sea,.1,.09);
      compass(77,0,12.8,8.7)
    }

    function tideHammer() {
      oval(87,0,0,32,30,25,'#1243a2',0,.88);
      band(83,0,27,3.8,gold);
      band(87,0,28,1.6,light);
      // Whale flukes taper and split above the crystal.
      path(silver,[[101,17,0,7],[106,30,0,5],[106,36,0,4]],.83);
      path(silver,[[106,32,0,4],[101,39,0,6.6],[96,44,-1,4],[89,50,-3,0]],.83);
      path(silver,[[106,32,0,4],[113,38,0,6.1],[118,39,2,4.2],[125,45,3,0]],.83);
      for (const s of both) {
        m.rod([91,0,13*s],[91,0,23*s],28,24,'#327dff',.86,7);
        m.rod([91,0,23*s],[91,0,31*s],24,8,'#32b7ff',.94,7);
        path(foam,[[77,3,25*s,.15],[90,13,29*s,1.3],[106,11,26*s,.15]],.95);
      }
      stone(62,0,16,10,aqua,8);
      // Broad turquoise swells and finer white curl crests on both faces.
      for (const u of both) {
        const curl = (c, pts, z) => path(c,pts.map(([x,y,r])=>[x,u*y,z,r]),.66);
        curl(sea,[[51,20,0],[59,26,5],[72,31,10],[85,30,8],[98,23,5],[113,12,0]],0);
        for (const s of both) {
          curl(aqua,[[50,18,0],[61,25,6],[74,29,9],[85,28,7],[98,20,1]],11*s);
          curl(foam,[[84,22,.3],[78,27,4],[72,31,5],[65,28,4],[65,24,2],[69,25,0]],17*s);
          curl(ice,[[48,21,0],[57,19,3],[64,22,3],[75,26,0]],14*s);
        }
        bead(50,u*29,1,2.8,ice);
      }
    }

    function sunHammer() {
      // Swept-back radial mane, then the projecting muzzle and lower jaw.
      oval(79,0,0,31,33,24,garnet);
      for (let i = 0; i < 10; i++) {
        const a = i*PI/5+.17;
        const v = (d,t,r) => [79+cos(a+t)*d,sin(a+t)*d,0,r];
        path(i%2 ? red : gold,[v(18,0,10),v(29,.03,8),v(37,.17,5),v(44,.4,0)],.63);
      }
      oval(95,2,0,23,25,21,'#e28a23',.1,.65);
      oval(108,-5,0,14,10,15,'#521932');
      oval(108,-14,0,15,4.8,16,gold,.09,.66);
      oval(110,4,0,15,8,16,light,-.06,.67);
      oval(121,6,0,4,4.4,8,bronze);
      for (const s of both) {
        path(gold,[[98,16,9*s,7],[93,25,10*s,7],[87,34,11*s,5],[85,42,13*s,0]],.8);
        oval(105,10,16*s,6.3,4.2,3.1,ink,-.2);
        oval(106,10,18*s,4,2.7,2.4,ice,-.24,.88);
        path(light,[[112,11,14*s,1],[102,15,17*s,3.1],[97,19,18*s,3.8],[90,21,18*s,.35]],.72);
        path(pearl,[[116,1,11*s,3.1],[117,-4,11*s,2.4],[115,-9,11*s,0]],.71);
        path(light,[[112,0,13*s,2],[102,-3,17*s,4],[94,-9,21*s,6],[87,-13,21*s,0]],.69);
        for (const u of both) {
          path(red,[[86,7*u,19*s,6],[78,15*u,19*s,7],[68,21*u,15*s,6],[53,20*u,8*s,0]],.6);
          path(gold,[[88,12*u,20*s,3],[76,20*u,20*s,2.3],[57,21*u,10*s,0]],.8);
        }
        for (let j=0;j<8;j++) {
          const a = j*PI/4;
          m.rod([69,0,s*23],[69+19*cos(a),19*sin(a),s*23],6,.2,gold,.8,6);
        }
      }
      stone(69,0,23,11,fire,10);
    }

    function blade(start, tip, y) {
      const c = blaze ? fire : tide ? ice : pearl;
      const trim = blaze ? light : tide ? '#328fff' : shell;
      const w = y === 0 ? 10.9 : 8.7;
      const sign=Math.sign(y),end=tip-start;
      // The outer blades curve inward. A raised spine and an unlit painted
      // channel give all three heads different edges even in near-profile.
      const curve=t=>sign*sin(PI*t)*5;
      m.tint(trim,c,(x)=>.23+.91*(x-start)/end,()=>m.tube([
        [start,y,0,3.3],[start+.17*end,y+curve(.17),0,w*.62],
        [start+.32*end,y+curve(.32),0,w],[start+.63*end,y+curve(.63),0,w*.59],
        [tip,y,0,0]
      ],c,.32,6));
      for (const s of both) {
        path(blaze ? gold : tide ? blue : light,
          [[start+15,y+s*3,0,3.6],[start+8,y+s*5,0,3],[start+3,y+s*(blaze ? 12 : 9),0,.1]],.75);
        const rib=[[0,3,.16],[.17,.57*w,1.05],[.32,.89*w,2.12],[.63,.54*w,1.13],[1,0,.05]];
        path(blaze?garnet:tide?blue:sea,rib.map(([t,z,r])=>[start+t*end,y+curve(t),s*z,r]),.14,6);
        path(tide?foam:light,rib.map(([t,z,r])=>[start+t*end,y+curve(t)-r,s*(z+.58*r),r*.43]),.34,6);
      }
    }

    function trident() {
      shaft(70,121,0,7.1,3.7,gold,.8,10);
      for (const s of both) {
        path(gold,[[59,0,0,8],[70,12*s,0,7],[80,23*s,0,5.4],[92,26*s,0,5],[107,26*s,0,3.7]],.82);
        path(light,[[75,19*s,0,5],[76,30*s,0,4.6],[83,34*s,0,3],[87,31*s,0,.4]],.8);
      }
      blade(107,150,0);
      blade(94,136,26);
      blade(94,136,-26);
      if (tide) seaDragon();
      else if (blaze) flameFork();

      oval(70,0,0,14,14,13,bronze,0,.67);
      stone(70,0,12,11.6,tide ? '#168bff' : blaze ? ruby : aqua,blaze ? 8 : 4);
    }

    function coralFork() {
      // Long, narrow spines. The lateral blades curl back into the central
      // tine as they taper. Air between the prongs survives at field scale.
      shaft(67,111,0,5.1,2.8,bronze,.23,10);
      for(const side of both){
        path(gold,[[68,side*2,0,4.8],[79,side*7,0,4.5],[85,side*15,0,3.6],
          [94,side*20,0,3.2],[110,side*20,0,2.9]],.32,8);
        path(sea,[[74,side*4,0,4.1],[85,side*13,0,2],[100,side*14,0,.1]],.19,8);
        path(coral,[[77,side*2,0,3.8],[68,side*10,0,2.8],[57,side*15,0,1.8],[52,side*20,0,0]],.12,7);
        path(light,[[65,side*10,0,1.5],[61,side*18,0,1.6],[62,side*23,0,0]],.15,6);
        path(scarlet,[[71,side*6,0,3.5],[62,side*7,0,2.5],[49,side*13,0,.07]],.05,6);
      }
      for(const j of [-1,0,1]){
        const y=j*20,x=j?99:94,r=j?4.6:6.6,tip=j?138:150;
        const nodes=[[x,y,0,3.4],[x+6,y,0,r*.88],[x+14,y+j,0,r],[tip-12,y-j,0,r*.45],[tip,y-5*j,0,0]];
        m.tint('#609397','#ffefc9',a=>.11+.89*(a-x)/(tip-x),()=>path(pearl,nodes,.06,6));
        for(const side of both){
          path(sea,nodes.map(([a,b,z,w])=>[a,b,.87*side*w,w*.22]),.06,6);
          path(gold,[[x+8,y,0,3.2],[x+4,y+side*r,0,2.36],[x-3,y+side*1.33*r,0,0]],.19,6);
        }
      }
      oval(74,0,0,11,9,7.9,sea,.01,.12);
      compass(74,0,8.4,6.7)
    }

    function seaDragon() {
      path(blue,[[90,-28,0,3],[76,-26,0,7],[59,-12,0,12],[55,4,0,13],[61,18,0,12],[74,26,0,9]],.56);
      path(silver,[[64,28,0,5],[55,34,0,4],[45,38,0,2],[38,45,0,0]],.82);
      oval(74,26,0,14,9,10,blue,.05,.59);
      oval(88,24,0,9,5,6,sea,-.14);
      for (const s of both) {
        path(ice,[[65,28,5*s,5],[54,25,6*s,6],[44,26,7*s,5],[34,20,7*s,5],[22,21,6*s,0]]);
        path(foam,[[58,31,6*s,1],[45,30,9*s,3],[37,27,9*s,2],[30,27,7*s,0]]);
        path(silver,[[72,31,6*s,4],[63,36,6*s,3],[56,43,8*s,0]],.85);
        oval(78,27,9*s,4.8,2.4,1.9,ink,-.21);
        bead(79,27,10*s,2,aqua,.97);
        path(ice,[[89,22,3*s,.2],[79,22,8*s,1.6],[68,21,9*s,2.1],[59,15,10*s,0]]);
        path(sea,[[39,-20,4*s,0],[48,-16,6*s,7],[58,-23,8*s,8],[78,-31,5*s,6],[102,-29,1*s,0]]);
        path(foam,[[39,-20,4*s,0],[44,-13,8*s,3],[51,-12,12*s,4],[55,-16,14*s,3],[50,-18,12*s,0]]);
        path(ice,[[52,-25,10*s,0],[63,-28,11*s,4],[77,-33,8*s,2],[92,-32,4*s,0]]);
      }
    }

    function flameFork() {
      oval(64,0,0,20,16,13,garnet);
      for (const s of both) {
        path(gold,[[74,s*6,0,7],[68,s*21,0,9],[55,s*32,0,6],[35,s*35,0,0]],.78);
        path(fire,[[65,s*6,0,8],[52,s*13,0,7],[42,s*17,0,5],[31,s*13,0,0]],.7);
        path(light,[[67,s*14,0,7],[81,s*28,0,7],[86,s*42,0,0]],.75);
        path(gold,[[90,26*s,0,4],[104,s*32,0,4],[110,s*40,0,0]],.7);
        for (const z of both) {
          path(red,[[67,7*s,z*7,5],[61,s*18,z*7,4.6],[52,s*24,z*6,3],[42,s*25,z*3,0]]);
          path(light,[[72,3*s,z*10,4],[60,7*s,z*12,3],[42,0,z*9,0]],.85);
        }
      }
    }

    function cannon() {
      // Curved stock, trigger loop, then the gun body and the inlaid muzzle.
      path(grip,[[14,10,0,11],[2,0,0,11],[-9,-15,0,10],[-13,-27,0,12]],.33);
      m.rod([-12,-24,0],[-14,-31,0],12,13,gold,.75);
      m.ring([15,-2,0],10,2.3,gold,face,.77);
      path(bronze,[[12,8,0,2],[13,2,0,2.2],[18,-3,0,.45]]);
      shaft(-6,26,16,9,16,gold,.7);
      band(3,16,11.6,2.1,light);
      const body = tide ? blue : blaze ? red : '#ffe3b7';
      m.tint(tide?'#063572':blaze?'#780e1a':'#dd8045',body,(_,y)=>.07+.024*(y+9),
        ()=>oval(48,16,0,41,31,29,body,0,.3));
      shaft(56,87,16,25,26,bronze);
      band(80,16,26,4.8,gold);
      band(86,16,25.2,2.7,light);
      for(let j=0;j<8;j++){
        const a=PI*j/4;
        m.group([77,16,0],[a,0,0],()=>{
          path(gold,[[6,27,0,2.1],[0,27.4,0,3.1],[-7,27,0,1.2],[-11,26,0,0]],.35,7);
          m.ball([.5,29.7,0],[2.67,1.12,1.55],jewel,face,.32,8,5);
        })
      }
      shaft(86,89,16,24.2,23,ink,.24);
      bead(93,16,0,18.7,'#ffe8f4',.96);
      for (const s of both) {
        path(light,[[-19,-22,8*s,.4],[-12,-20,11*s,1.7],[-6,-21,11*s,1.4],[1,-26,10*s,.15]],.74);
        bead(-4,16,8*s,3.4,jewel);
      }
      beastCannon();
    }

    function pearlCannon() {
      // Chambered pearl, brass sights and a narrow gunmetal tube inside a
      // hand-carved nacre stock. The shot still originates at [94,16,0].
      path(grip,[[13,9,0,7.6],[2,0,0,7.6],[-7,-13,0,7.5],[-10,-23,0,8.4]],.11);
      m.rod([-9,-19,0],[-11,-24,0],8.2,9,bronze,.18,10);
      m.ring([14,-1,0],8.8,1.65,gold,face,.19,18,6);
      path(bronze,[[12,8,0,1.61],[13,2,0,1.45],[18,-3,0,.09]],.14);
      shaft(-7,28,16,7.6,12.2,bronze,.19);
      band(2,16,8.8,1.2,light);
      m.tint('#a65332','#ffdfab',(_,y)=>.24+.03*y,()=>oval(33,16,0,29,18.7,15.3,pearl,0,.04));
      shaft(32,84,16,15.8,12.8,sea,.15,16);
      shaft(72,85,16,13.4,16.7,bronze,.19,16);
      for(const [x,r] of [[35,16.6],[58,14.6],[72,13.6],[85,16.8]])band(x,16,r,1.69,x===85?light:gold);
      shaft(84,87,16,15.1,14.3,ink,.02);
      bead(93,16,0,11.38,'#ffe8f4',.28);
      path(gold,[[5,19,0,3.2],[7,27,0,2.8],[3,36,0,2.1],[-4,40,0,0]],.14);
      m.rod([78,29,0],[77,36,0],2.8,1.15,gold,.16,6);
      for(const side of both){
        for(let j=-1;j<2;j++){
          path(j===0?sea:gold,[[32,16+3*j,side*14,3.9],[24,16+5*j,side*15,3.2],
            [11,16+8*j,side*12,2.6],[-4,16+14*j,side*8,.02]],.11,8);
        }
        path(light,[[40,16,side*15,1.21],[53,16,side*15,1.37],[72,16,side*13,.18]],.13,6);
      }
      compass(38,16,17.16,7.9);
    }

    function beastCannon() {
      const crest = blaze ? gold : silver, rim = blaze ? gold : foam;
      const skin = blaze ? garnet : '#0b72c8';
      oval(57,32,0,34,17,24,skin,.14,.59);
      oval(54,-1,0,36,12,23,blaze ? red : pearl,-.13,.46);
      if (!blaze) {
        path(blue,[[43,38,0,13],[38,48,0,10],[29,57,0,6],[15,61,0,0]],.57);
        path(sea,[[19,31,0,7],[8,43,0,5],[-4,47,0,0]]);
      }
      for (const s of both) {
        if (blaze) {
          path(gold,[[45,39,9*s,8],[40,48,11*s,7],[24,53,13*s,5],[15,60,14*s,0]],.87);
          path(red,[[41,30,12*s,9],[26,35,13*s,8],[12,35,9*s,6],[-5,43,4*s,0]]);
          path(fire,[[42,24,14*s,7],[26,25,20*s,8],[12,20,14*s,6],[-8,24,6*s,0]]);
          path(gold,[[18,6,15*s,2],[24,-2,21*s,6],[32,0,24*s,6],[32,7,24*s,4],[26,7,24*s,1]],.78);
        } else {
          path(blue,[[38,5,17*s,9],[29,-4,23*s,6],[16,-16,27*s,0]]);
          for (const x of [35,42,49]) {
            path(ink,[[x,28,24*s,0],[x-2,21,28*s,1.8],[x,12,30*s,1.7],[x+4,7,27*s,0]],.2);
          }
        }
        // Brow, luminous eye, and paired tooth rows along the exposed lip.
        oval(62,35,22*s,7.7,5.3,3.2,ink,-.25);
        oval(62,35,24*s,5,3.7,2.2,ice,-.25,.94);
        bead(63,36,26*s,1.45,pearl);
        path(blaze ? red : blue,[[48,47,13*s,.5],[54,43,20*s,4.3],[63,40,22*s,4],[74,39,18*s,0]],.66);
        path(crest,[[39,7,22*s,2],[53,15,26*s,5],[65,20,24*s,4.6],[79,31,19*s,4.5],[87,36,14*s,2.5]],.73);
        path(rim,[[35,1,21*s,1.5],[51,-4,23*s,4.6],[69,-6,19*s,4],[86,-5,13*s,3.3]],.71);
        for (const u of both) {
          for (const k of [0,1]) {
            const x = 87+6*k, z = s*(16-7*k), y = 16+u*(19+5*k);
            path(pearl,[[x,y,z,4.3],[x+2,y-u*6,z,3.1],[x+2,y-u*13,z,0]],.7);
          }
        }
      }
    }

    if (weapon === 'cannon') form?cannon():pearlCannon();
    else {
      handle();
      if (spear) form?trident():coralFork();
      else if (tide) tideHammer();
      else if (blaze) sunHammer();
      else scallop();
    }
  }
  globalThis.BayArms3D = makeWeapon;
})();
