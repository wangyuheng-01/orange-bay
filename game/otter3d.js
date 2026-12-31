// Original tangerine otter. All parts are built in their own joint space.
// Front is +Z, up is +Y. The brow, pupils and leaf can move independently.
(() => {
  'use strict';
  const {cos,sin,PI,sqrt}=Math,TAU=2*PI;
  const fur='#814730',shade='#41242c',paw='#643729',milk='#ffdfb3',
    dark='#231623',gold='#d89e59',scarf='#da422b',jacket='#226473',leaf='#708526';
  const zero=[0,0,0];
  // Short tapered locks, rooted on the same ellipsoid as the coat beneath.
  // Local deterministic placement avoids shimmer and leaves gameplay RNG alone.
  function coat(m,center,radii,count,color,flow=0){
    let seed=327+radii[0]*47;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n)};
    const mix=(v,d,w)=>v.map((x,j)=>x+d[j]*w);
    const mat=m.finish(color,.04);
    for(let i=0;i<count;i++){
      const y=rand()*2-1,s=sqrt(1-y*y),a=rand()*TAU;
      const v=[sin(a)*s,y,cos(a)*s];
      if(flow===1&&(y>.43||v[2]>.53&&y>-.27&&Math.abs(v[0])<.67))continue;
      const p=center.map((n,j)=>n+v[j]*radii[j]);
      const n=unit(v.map((x,j)=>x/radii[j]));
      const grain=[v[0]*1.7+.43*(rand()-.5),-1,-.53+.44*rand()];
      const tangent=unit(mix(grain,n,-grain.reduce((a,x,j)=>a+x*n[j],0)));
      const across=[n[1]*tangent[2]-n[2]*tangent[1],n[2]*tangent[0]-n[0]*tangent[2],n[0]*tangent[1]-n[1]*tangent[0]];
      const w=.49+1.26*rand(),len=(flow===1?3.3:1.82)+2.38*rand();
      const tip=mix(mix(p,tangent,len),n,.31+.85*rand());
      const root=mix(p,n,-.29),k=.86+.32*rand();
      const shade=mat.map((q,j)=>j<3?q*k:q);
      const hair=(v,f)=>m.vertex(v,unit(mix(n,across,f)),shade);
      const ridge=hair(mix(mix(p,tangent,len*.42),n,.53),0);
      const point=hair(tip,.16);
      m.triangle(hair(mix(root,across,w),.13),ridge,point);
      m.triangle(hair(mix(root,across,-w),-.13),ridge,point);
    }
  }
  // A whole fruit rests between the swept locks. Its stem anchors the
  // independently animated sprout at [-5, 70, 4] in head space.
  function tangerine(m){
    m.group([-3,50,1],[.11,0,.09],()=>{
      m.material('peel',()=>{
        m.tint('#e74e0d','#ff9b14',(x,y,z)=>.48+.035*(y-44)+.012*z,
          ()=>m.ball(zero,[24,20.1,21.4],'#ff9510',zero,.03,32,20));
        m.tube([[-20,6,11,.08],[-16,9,13.2,1.13],[-11,12,14.4,1.01],[-7,13,14,.21]],'#ffcf68',.01,7);
      });
      m.tube([[0,16,1,3],[0,20,0,2.2],[-2,24,0,1.7]],'#56622c',.02,8);
    });
  }
  function sprout(m){
    // Two curved skins, with a raised midrib and a tapered, bent tip.
    function blade(len,bend,width){
      const skin=(a,b,q)=>{
        const edge=sin(PI*a)**.81;
        return [-a*len,2+bend*sin(a*3.68)+edge*(5*(1-Math.abs(b))+b*3)+q,
          -len*.34*a+width*b*edge*(1-.24*a)+3*sin(4*a)]
      };
      m.tint('#255639','#a5c625',(x,y,z)=>.06+y*.037-z*.013,
        ()=>m.surface((u,v)=>skin(u,2*v-1,0),leaf,.06,18,8));
      m.surface((u,v)=>skin(u,1-2*v,-.66),'#477225',.04,18,8);
      m.tube(Array.from({length:16},(_,j)=>[...skin(j/15,0,.15),1.1-.98*j/15]),'#bee267',.04,6);
      for(let j=1;j<=3;j++)for(const side of [-1,1])
        m.tube(Array.from({length:6},(_,i)=>[...skin(.15*j+.19*i/5,side*i*.16,.13),.49-.085*i]),'#a4cd42',.04,5)
    }
    blade(40,9,14);
    m.group([0,1,0],[.17,2.73,-.37],()=>blade(29,8,8));
  }
  // Swept tufts meeting in a point. Cross-sections flatten as they peel
  // away from the cheek. The side fringe breaks the outline at play scale.
  function lock(m,d,x,y,z,dx,dy,dz,w,color){
    m.surface((u,t)=>{
      const a=-TAU*u,r=w*(1-t**1.65);
      return [d*(x+dx*t),y+dy*t+sin(t*PI)*2.3+2.85*t**6+r*sin(a),z+dz*t+d*r*.87*cos(a)]
    },color,.02,12,8);
  }
  function head(m){
    m.tint('#452431','#ac6237',(x,y,z)=>.45-.014*y+.008*z+.055*cos(x*.33+y*.42),
      ()=>m.ball(zero,[49,40,43],fur,zero,.04,38,24));
    coat(m,zero,[49,40,43],550,fur,1);
    for(const d of [-1,1]){
      m.group([d*44,16,2],[.03,d*.77,d*.12],()=>{
        m.ball(zero,[12.1,13.2,8.2],shade,zero,.04,21,13);
        m.ball([d*.7,1.7,2.4],[11.4,12.3,6.7],fur,zero,.03,17,12);
        m.ball([0,.5,4.6],[8.8,9.7,5.5],'#341d26',zero,.03,16,10);
        m.ball([0,-2.6,6.45],[6.8,4.8,3.73],'#a35339',zero,.04,14,8);
        m.tube([[0,-8,8,.1],[d*4,-4,10,1.8],[d*5,-1,9,.25]],'#da9660',.04,6);
      });
    }
    m.ball([0,-16,24],[41,20.2,22],milk,zero,.03,31,16);
    coat(m,[0,-16,24],[41,20.2,22],175,milk);
    for(const d of [-1,1]){
      lock(m,d,36,-5,11,26.2,3,-25,8.5,fur);
      lock(m,d,37,-11,9,20,-6,-23,7,'#935036');
      lock(m,d,33,-16,11,18,-14,-7,8,fur);
      lock(m,d,27,-10,28,23,1,-11,7,milk);
      lock(m,d,28,-13,27,21,-9,-9,8,milk);
      lock(m,d,27,-18,25,15,-11,-5,7,milk);
      m.ball([d*8,-12.1,41],[15,10.2,10.5],'#ffebc7',zero,.04,22,12);
      for(const [x,y,z] of [[11,-10,51.2],[16,-12,50.2],[13,-15,50.4]])
        m.ball([d*x,y,z],[.88,.85,.7],'#864627',zero,.01,7,4);
      for(const j of [0,1,2]){
        m.tube([[14*d,-14-2*j,50,.53],[25*d,-15-3*j,51,.66],
          [38*d,-15-5*j,53+2*j,.5],[d*(56-5*j),-18-9*j,54+5*j,.025]],'#fff1c9',.01,6);
      }
      m.tube([[0,-15.2,52,1.02],[d*4,-16.8,51.45,.94],[d*8,-17.1,50.6,.91],
        [d*12,-16.9,50.2,.89],[d*17,-15-(d<0?1.5:0),48.6,.1]],dark,.01,7);
      // A few larger groupings, breaking the contour behind the ears and jaw.
      for(let j=0;j<4;j++){
        const k=j*9;
        lock(m,d,40-2*j,-3-k*.55,8,15-j,1-j,-29,7, j%2?'#613127':'#965435');
        m.tube([[d*(38-j*2),9-k,12,5.3],[d*(46-j*2),10-k,2,6],
          [d*(51-j*2),7-k,-16,4.3],[d*(57-j*2),9-k,-27,.08]],j%2?fur:'#694032',.02,9)
      }
      for(let j=-1;j<=1;j++){
        const k=j*12;
        m.tube([[d*17,20-k,-19,11],[d*19,13-k,-30,7],
          [d*23,7-k,-36,4.5],[d*30,-2-k,-42,.02]],j===1?fur:'#683228',.02,8);
      }
      m.tube([[d*5,-25,35,6],[d*6,-32,32,5],[d*9,-38,28,.08]],milk,.03,8);
    }
    m.ball([0,-7.35,50.7],[6.6,4.4,5.23],'#261725',[-.1,0,0],.05,20,12);
    m.ball([-1.4,-5.6,55.2],[2.23,.72,.5],'#f2c68d',[0,0,.12],.02,8,6);
    m.tube([[0,-10,52.3,1.1],[0,-15.4,52.03,.86]],dark,.02,7);
    // Layer the nape in broad, tapered clumps. The back is visible on every
    // northbound run and should not look like bare skin between the ears.
    m.material('fur',()=>{
      for(let i=0;i<11;i++){
        const a=(i-5)*.226;
        m.group(zero,[0,a,(i%3-1)*.14],()=>{
          for(let j=0;j<3;j++){
            const h=32-14*j+2.1*sin(1.6*i+j),n=6.1+3*sin(.67*i+.41*j)**2;
            const z=-43*Math.sqrt(1-(h/40)**2);
            m.tube([[0,h,z+8,n],[1,h-7,z,n*.89],[3,h-13,z-4,n*.49],
              [8-4*cos(i),h-16-n*.66,z-8,.01]],['#783e2c','#6e3a2c','#653329'][(i+j)%3],.02,8)
          }
        })
      }
    });
    // Wind-swept crown locks gathered under the orange.
    m.material('fur',()=>{
      m.tube([[4,32,16,9],[15,35,8,8],[28,33,-4,6],[43,37,-19,0]],'#854431',.02,9);
      m.tube([[2,30,16,8],[-13,36,4,7],[-23,35,-10,4],[-32,37,-26,0]],'#6b3527',.02,9);
      m.tube([[-10,24,29,6.4],[-2,22,33,7],[4,16,38,5],[6,10,42,2.6],[5,7,44,.02]],'#7a4030',.02,10);
      m.tube([[-4,25,29,6],[5,22,33,6.5],[12,17,38.6,4],[23,17,35,.04]],'#9d5737',.02,10);
      m.tube([[-10,28,25,5],[-12,23,33,5.5],[-9,18,38,3.6],[-4,12,41,.02]],'#a5603a',.02,9);
      m.tube([[1,22,39,.01],[4,20,39,1.43],[9,17,42,1.09],[16,16,39,.02]],'#d08145',.02,7);
    });
    tangerine(m)
  }
  function eye(m){
    // The upper lid tapers to a point. A bright lower crescent leaves the
    // pupil readable at field scale as the eye concertinas during a blink.
    m.ball([0,0,-.56],[10.72,8.7,3.42],dark,zero,.01,24,14);
    m.ball([0,-.37,.23],[9.83,7.73,3.78],'#fff6da',zero,.01,24,14);
    m.tube([[-10.83,.3,-.1,.1],[-8,4.84,2,1.1],[-4,6.54,3,1.91],[.8,7,3.1,1.76],[6.8,5.44,2,1.46],[10.1,2.4,.1,.29]],dark,.01,8);
  }
  function iris(m){
    m.tint('#ffb837','#2c1925',(x,y)=>.58+.11*y,
      ()=>m.ball([0,.06,1.89],[6.8,7.37,3.63],'#184760',zero,.01,22,12));
    m.ball([0,1,3.91],[4.39,4.75,2.12],'#140d20',zero,.01,18,12);
    m.ball([-2.56,2.92,5.74],[2.05,1.89,.74],'#fffdfa',zero,.02,12,8);
    m.ball([2.82,-3.08,5.2],[1.1,.92,.47],'#ffd673',zero,.02,9,5);
    m.tube([[-5,-3.5,4.47,.01],[-3,-5.42,4.8,.61],[0,-6.13,4.25,.66],[2,-6,4.06,.04]],'#ffcd65',.03,6)
  }
  function body(m){
    m.ball([0,-1.7,0],[30,33,25.5],fur,zero,.15,26,14);
    m.ball([0,-2,12],[21,28,15],milk,zero,.11,24,16);
    coat(m,[0,-2,12],[21,28,15],240,milk);
    const cut=(a,t)=>{
      const r=28.5+12.2*(1-t)**6+1.61*sin(t*PI)-3.8*t*t+(1.1-.65*t)*sin(8*a+1.5*t)+.45*cos(16*a-t*2);
      return [sin(a)*r,-19+43*t+(3.3*cos(3*a)+7*cos(a)+1.7*sin(7*a))*(1-t),cos(a)*(r-3.1+5*(1-t)**3)]
    };
    m.tint('#10283e','#297580',(x,y,z)=>.46-.02*y+.12*cos(x*.36+z*.18),
      ()=>m.surface((u,v)=>cut(.415+u*(TAU-.83),v),jacket,.07,86,16));
    // The shoulder pivots sit just outside the jacket near its armholes.
    // Tailored sleeve caps enclose their upper seams, including from behind.
    for(const d of [-1,1]){
      m.ball([23*d,12,3],[12.17,12.1,12.27],jacket,zero,.13,18,12);
      // Follow the folds with a pair of short embroidered surf crests.
      for(let j=0;j<2;j++){
        const points=Array.from({length:16},(_,i)=>{
          const u=i/15,a=d*(.82+u*1.79+j*.13);
          const t=.13+.064*j+.036*Math.sin(u*10+j*.6)+.028*Math.cos(u*17);
          const p=cut(a,t);
          return [p[0]*1.011,p[1],p[2]*1.011,.12+.68*sin(u*PI)]
        });
        m.material('cloth',()=>m.tube(points,j?'#699787':'#265269',.09,5))
      }
    }
    // Cream stitching inside the hem follows the folds of the jacket.
    for(let i=0;i<32;i++){
      const a=.45+i*(TAU-.92)/32;
      const hem=u=>{const p=cut(u,.079);return [p[0]*1.013,p[1],p[2]*1.013]};
      m.rod(hem(a),hem(a+.1),.39,.39,'#efc775',.1,5);
    }
    m.tube(Array.from({length:46},(_,i)=>[...cut(.415+i*(TAU-.83)/45,0),1.23]),'#c59158',.07,7);
    for(const d of [-1,1]){
      m.tube(Array.from({length:10},(_,i)=>[...cut(d*.415,i/9),1.14]),'#c59158',.07,7);
      m.ball([d*17,12,23],[3,3,2.2],gold,[0,d*.5,0],.78)
    }
    // The surveyor's satchel sits at the left hip. Its strap follows the
    // coat front, crosses the shoulder and continues behind the raised arm.
    m.material('leather',()=>{
      const strap=(u,v)=>[31*sin(u*TAU),7+18*sin(u*TAU)+v*8,29*cos(TAU*u)];
      m.surface(strap,'#86422b',.06,44,3);
      for(const v of [0,1])m.tube(Array.from({length:41},(_,i)=>[...strap(i/40,v),1.14]),v?'#b56438':'#41212a',.08,6);
      m.group([-33,-10,-9],[.07,-1.97,-.16],()=>{
        m.tube([[-19,0,0,6],[-16,0,0,9.7],[14,0,0,9.7],[17,0,0,6]],'#643322',.02,12);
        m.tube([[-18,2,0,6],[-17,2,0,8.7],[14,2,0,8.7],[15,2,0,6]],'#9a5533',.04,12);
        m.rod([-16,1,9.4],[14,1,9.4],.91,.91,'#c98348',.02,6);
        for(const s of [-1,1]){
          m.ring([s*11,0,0],9.66,1.9,'#492124',[0,PI/2,0],.02,12,6);
          m.material('metal',()=>m.ball([s*11,-1,11.3],[2.12,2.33,1.3],gold,zero,.31,9,6));
        }
        // A folded, ochre chart sticking out of the case.
        m.material('cloth',()=>{
          m.rod([-15,7,-2],[21,7,-2],4.6,4.3,'#ffe0a2',.02,10);
          m.ring([21,7,-2],3.45,.81,'#b26935',[0,PI/2,0],.01,10,5);
        })
      })
    });
    m.ball([0,20.5,0],[32.5,11.8,31],'#a92c20',[.11,0,.08],.09,26,13);
    m.ball([0,25,0],[33.3,9.25,31],scarf,[.085,0,-.12],.08,32,16);
    for(let d=0;d<2;d++){
      m.tube(Array.from({length:41},(_,j)=>{
        const a=j*TAU/40;return [32*cos(a),20.5+sin(a*2+.3)*1.35-3.5*cos(a)+d*4,30.2*sin(a),d?1.68:1.43]
      }),d?'#ff7351':'#b92721',.1,7)
    }
    // Worn brass clasp with the same four-point compass as the hammer.
    m.group([-6,13,30],[-.11,-.2,.17],()=>{
      m.rod([0,0,-2],[0,0,2],9,8.6,'#704027',.05,12);
      m.ring([0,0,2.3],7.4,1.26,gold,zero,.31,18,7);
      for(const d of [-1,1]){
        m.rod([0,0,2.3],[d*5.8,0,2.3],1.6,.09,gold,.32,5);
        m.rod([0,0,2.3],[0,d*7,2.3],1.8,.09,'#ffd792',.05,5);
      }
    });
    m.ball([0,22,-31],[12,9.1,11],scarf);
  }
  function ribbon(m,storm=false){
    const curve=(t,v)=>[4*sin(t*6)+v*2.8+cos(v*PI+t*3)*2,8*sin(6.83*t)+v*(9.1+3.2*t),
      -t*82+v*2+t**9*(18*(1-Math.abs(v))+2.2*cos(v*22)+5.2*sin(v*10))];
    m.tint('#912337','#f24b2a',(x,y,z)=>.54+.039*y-.27*Math.sin(.137*z+.15*y),
      ()=>m.surface((u,v)=>curve(u,v*2-1),scarf,.08,22,20));
    m.surface((u,v)=>curve(u,1-v*2),'#bc3122',.08,22,20);
    for(const s of [-1,1])for(let j=0;j<15;j++){
      const v=curve((j+.14)/15,s*.78),w=curve((j+.67)/15,s*.78);
      m.rod(v,w,.36,.36,'#ffb475',.12,5)
    }
    for(const s of [-1,1])m.tube(Array.from({length:24},(_,j)=>[...curve(j/23,s),1.1-j*.027]),s<0?'#ae271a':'#ff8463');
    if(storm)m.material('cloth',()=>{
      // Embroidered surf scroll. Follow the actual fold on either side.
      const band=(n,fn,thick,col)=>m.tube(Array.from({length:n},(_,i)=>{
        const u=i/(n-1);
        return [...curve(...fn(u)),.22+thick*sin(u*PI)**.55]
      }),col,.06,5);
      band(27,u=>[.22+.6*u,.43*sin(2.32*PI*u-.94)],1.42,'#ffc456');
      band(17,u=>[.5+.13*u+.096*sin(1.67*PI*u),.12+.41*cos(1.67*PI*u)],1.1,'#fff4ab');
      band(19,u=>[.67+.16*u+.037*sin(1.4*PI*u),.53-.91*u],.84,'#ff9c3e')
    })
  }
  globalThis.BayOtter3D=(m,id)=>{
    for(const color of [fur,shade,paw,milk,'#ffebc7','#ac5d32','#c97d47'])m.palette[color]='fur';
    for(const color of [scarf,jacket,'#a92c20','#bc3122','#ff8463','#ae271a','#ff7351','#b92721'])m.palette[color]='cloth';
    m.palette[gold]='metal';m.palette['#08dfdb']='gem';m.palette[leaf]='leaf';m.palette['#ff9510']='peel';
    if(id==='sprout')m.defaultMaterial='leaf';
    switch(id){
      case 'head':return head(m);
      case 'sprout':return sprout(m);
      case 'body':return body(m);
      case 'ribbon':return ribbon(m);
      case 'streamer':return ribbon(m,true);
      case 'eye':return eye(m);
      case 'iris':return iris(m);
      case 'brow':
        m.tube([[-12,-1,-1,.21],[-6,.23,0,2.25],[0,1,0,2.79],[6,.27,0,2.02],[13,-1,-1,.12]],dark,.02,9);
        m.tube([[-11,1,-1,.05],[-5,3,0,1.47],[0,4,0,1.68],[6,3,0,1.2],[12,1,-1,.02]],'#d18352',.02,7);
        return;
      case 'mouth':
        m.ball(zero,[8.3,7,2.15],'#5d1613');
        m.ball([0,-3.6,1.28],[6,3.3,1.26],'#ff816f');return;
      case 'tail':
        m.tint('#583029','#9c5738',(x,y,z)=>.36+.035*y+.003*z+.12*sin(.17*z+.19*x),
          ()=>m.tube([[0,1,0,12],[0,0,-11,14],[0,-1,-23,13],[0,1,-34,11],
            [0,5,-46,8.5],[0,10,-56,6],[0,16,-63,3.5],[0,19,-65,1.92],[0,20,-66,0]],fur,.06,18));
        for(const d of [-1,1]){
          m.tube([[d*6,4,-40,4.3],[d*5,9,-48,3],[d*4,13,-53,1.53],[d*3,18,-57,.04]],'#ac5d32',.04,8)
        }
        return;
      case 'link':return m.rod(zero,[0,0,1],.98,.88,fur,.14);
      case 'joint':return m.ball(zero,[1,1,1],fur,zero,.16);
      case 'sleeve':
        m.tube([[0,0,0,1.04],[0,0,.38,1.13],[0,0,.55,1.07],[0,0,.72,1.17],[0,0,1,1.14]],jacket,.08,16);
        m.rod([0,0,.82],[0,0,.99],1.18,1.18,'#d8b486',.04,16);
        return;
      case 'paw':
        m.ball(zero,[10.9,11.3,11],paw);coat(m,zero,[10.9,11.3,11],110,paw);
        for(let j=-1;j<=1;j++)m.ball([j*4.3,3,7.45],[3.6,5.3,3.6],paw);
        for(const d of [-1,1])m.ball([d*2.16,4.8,10.01],[.43,2.34,.33],shade);
        return;
      case 'boot':
        m.ball([0,0,3],[13,10.35,18],fur,zero,.04,22,12);coat(m,[0,0,3],[13,10.35,18],105,fur);
        m.ball([0,-4,3],[11.86,6.8,16.5],shade);
        m.ball([0,-10.3,1],[6,1.4,6.1],'#ff906c');
        for(let j=-1;j<=1;j++){
          m.ball([j*5,-8.66,11],[2.53,1.53,3.4],'#ffad7c');
          m.ball([j*6.8,-1,15.5-Math.abs(j)],[5.1,6.9,7.4],paw,zero,.06,12,8);
          m.tube([[j*6.8,-2,20-Math.abs(j),1.58],[j*6.9,-2.7,23-Math.abs(j),1.25],[j*7,-4.4,24-Math.abs(j),.12]],dark,.12,7)
        }return;
      default:throw Error('Unknown otter part '+id)
    }
  }
})();
