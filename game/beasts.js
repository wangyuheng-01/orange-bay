// Tide meadow residents. Geometry is cached per joint, with +Z facing forward.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max,min,sqrt,atan2,exp} = Math;
  const TAU = PI*2, zero = [0,0,0], sides = [-1,1];
  const dark = '#532033', pupil = '#38182b', red = '#e63c32', orange = '#fa693c';
  const gold = '#ffb221', light = '#ffdf77', ruby = '#f51350', milk = '#fff4d8';
  const clamp = x => max(0,min(1,x));
  const row = (n,fn) => Array.from({length:n},(_,i)=>fn(i/(n-1)));
  const dot = (m,p,r,c,g=.35) => m.ball(p,[r,r,r],c,zero,g,7,4);
  const oval = (m,p,r,c,g=.35,rot=zero,n=10,k=6) => m.ball(p,r,c,rot,g,n,k);

  // Interpolate the painted colour on the mesh. Keep normals, highlights and
  // the material channel intact, so the broad colour bands follow the surface.
  function tint(m,first,from,to,weight) {
    const a=m.data;
    for(let i=first;i<a.length;i+=11) {
      const u=clamp(weight(a[i],a[i+1],a[i+2]));
      for(let j=0;j<3;j++) a[i+j+6]=(from[j]+u*(to[j]-from[j]))/255;
    }
  }

  function conch(m,king,general,detail=false,breaker=false) {
    // The opening is scalloped high above the eyes and drops behind the legs.
    const skin=(a,h)=>{
      const front=max(0,cos(a));
      const opening=-.78+1.16*front**1.68;
      const v=opening+(PI/2-opening)*h;
      const rib=1+(.042*cos(h*18.9+.54*sin(a*2))+.035*cos(a*9))*cos(v);
      return [47*sin(a)*cos(v)*rib,49*sin(v),(47+6*front)*cos(a)*cos(v)*rib];
    };
    m.material('shell',()=>{
      const first=m.data.length;
      const low=breaker?[13,43,64]:general?[13,39,60]:king?[26,19,64]:[59,34,97];
      const high=breaker?[75,186,173]:general?[36,129,151]:king?[137,67,165]:[228,151,181];
      m.surface((u,v)=>skin(u*TAU,v),'#bb84ec',.12,detail?64:36,detail?31:16);
      tint(m,first,low,high,(x,y,z)=>.18+.014*y+.12*sin(.31*y+z*.09+.5)+
        .09*cos(9*atan2(x,z))+.11*cos(.09*z+.05*x));
      const lip=(h,r,c)=>m.tube(row(detail?56:31,u=>[...skin(TAU*u+PI,h),r]),c,.18,detail?10:6);
      lip(-.025,5.2,general?'#092341':'#452446');
      lip(.022,4.6,breaker?'#ffb139':general?'#24708b':king?'#8140a2':'#de998d');
      if(king||general)m.material('metal',()=>{
        m.tube(row(detail?56:31,u=>[...skin(TAU*u+PI,.025).map(v=>v*1.084),1.65]),gold,.49,6);
        if(detail)for(const d of sides){
          // Inlaid arches run above the eyes, stepping round the whorls.
          for(const j of [0,1]){
            m.tube(row(21,u=>{
              const p=skin(d*(.06+1.03*u),.2+.19*j+.115*sin(u*PI));
              return [...p.map(q=>q*1.011),.18+(j?.78:1.33)*sin(u*PI)**.34]
            }),j?light:gold,.21,5)
          }
          for(const [a,h,r] of [[.56,.402,2.9],[.69,.364,1.4],[.43,.38,1.25]]){
            const p=skin(d*a,h).map(x=>x*1.021);
            dot(m,p,r,light,.3)
          }
        }
      });
      // Broken nacre stripes follow the growth of the whorl. Leave gaps for the
      // dark wash underneath, especially where the shell rolls away from light.
      for(const d of sides)for(const [start,end,h,r] of [
        [.04,1.07,.028,1.19],[.11,.83,.31,1.64],[1.90,3.02,.31,1.96],
        [.63,2.21,.66,1.37],[.16,.69,.72,.82]
      ]){
        m.tube(row(11,u=>{
          const p=skin(d*(start+(end-start)*u),h+.014*sin(5*u));
          return [...p.map(q=>q*(h<.1?1.072:1.005)),.07+r*sin(PI*u)];
        }),king?'#bf73b2':general?'#59aca7':'#ffdfb6',.08,4);
      }
      // Mirror two genuine whorls across the shell. The tapered ridge turns
      // into the centre of each volute, leaving a narrow dark spiral groove.
      for(const d of sides) {
        const coil=u=>{
          const a=-1.08+TAU*1.43*u, r=26*(1-u)**1.06+1.9;
          const y=5+r*sin(a),z=-16+r*cos(a);
          const x=sqrt(max(1,47**2-y*y-z*z))+1.7+u*3;
          return [x*d,y,z,9.3-5.4*u];
        };
        const start=m.data.length;
        m.tube(row(detail?42:28,coil),'#c997fc',.15,detail?12:8);
        tint(m,start,low,breaker?[161,235,198]:general?[75,161,166]:king?[165,102,191]:[247,177,157],
          (x,y,z)=>.036+.083*(abs(x)-sqrt(max(1,47**2-y*y-z*z)))+.06*sin(.32*y));
        const end=coil(1);
        if(king||general) {
          m.material('metal',()=>dot(m,end.slice(0,3),4.8,gold,.82));
          m.material('gem',()=>dot(m,[end[0]+4*d,end[1],end[2]],2.7,ruby,.94));
        } else dot(m,end.slice(0,3),end[3],'#ffca9f',.16);
        // A few irregular hand-painted flecks follow the curve of the cap.
        for(const [a,h,r] of [[.40,.52,3.9],[.61,.36,2.3],[.26,.48,1.5],[1.29,.79,1.85],[2.69,.66,3.8],[2.47,.52,2.4]]) {
          const p=skin(a*d,h);
          dot(m,p.map(v=>v*(1-r*.009)),r,king?'#e3a1dd':general?'#86cebd':'#ffddb6',.12);
        }
      }
      if(king) {
        for(const [a,v,r] of [[1.69,.28,7],[1.77,.53,8.5],[2.25,.64,8.7],[2.76,.51,7]]) for(const d of sides) {
          const at=skin(a*d,v);
          const point=(s,w)=>[...at.map(q=>q*s),w];
          m.tube([point(.92,r),point(1.10,r),point(1.32,r*.54),point(1.48,0)],milk,.15,9);
        }
      }else if(breaker){
        // A forked pair of tusks grows from the shell, curving above the
        // brow. Their ochre sockets are visible from the rear as well.
        for(const d of sides){
          const horn=(x,y,z,r)=>[x*d,y,z,r];
          m.tube([horn(26,22,19,13),horn(35,29,22,12),horn(47,41,26,9),horn(52,52,30,6),horn(50,62,34,0)],milk,.1,9);
          m.tube([horn(27,22,19,15),horn(34,29,22,15),horn(40,34,24,13)],'#c15a22',.08,9);
          m.tube([horn(36,31,23,15),horn(40,34,24,14),horn(42,36,25,12)],light,.18,9);
        }
        // Broken chevrons meet just above the eyes.
        for(const d of sides)m.tube([[0,24,45,3],[10*d,31,38,3.7],[21*d,37,23,2]],'#fff2a6',.08,6)
      }else if(!general){
        // A single rough coral star, draped across the forward rim. Its thick
        // fingers curl over the shell rather than lying on a screen-facing plane.
        m.group([18,37,24],[-.88,.39,-.11],()=>{
          for(let i=0;i<5;i++)m.group(zero,[0,0,i*TAU/5],()=>{
            m.tube([[0,0,0,5],[0,8,-.9,4.9],[1,15,-2.1,2.9],[3,19,-4.5,.54]],'#ff7730',.15,6);
            dot(m,[0,8,3.4],1.3,'#ffd88c',.08);
          });
          oval(m,zero,[8.6,8.6,5.2],'#ee522c',.12);
          dot(m,[0,0,4.4],2.4,milk,.09);
        });
      }
    });
  }

  function crown(m) {
    // The tall central point, smaller side points and warm inner lining are
    // all part of a continuous hollow band, visible from the high camera.
    const point=(u,v,delta=0)=>{
      const a=TAU*u, tooth=(.5+.5*cos(6*a))**1.78;
      const h=13+(16+8*max(0,cos(a))**5)*tooth;
      const r=31+v*4.8+delta;
      return [r*sin(a),v*h,cos(a)*r*.90];
    };
    m.material('metal',()=>{
      m.surface((u,v)=>point(u,v),gold,.83,48,2);
      m.surface((u,v)=>point(1-u,v,-1.9),'#c4691e',.46,48,2);
      m.tube(row(49,u=>[...point(u,1,-.8),1.55]),light,.76,6);
      m.tube(row(33,u=>[...point(u,0),2.45]),'#ffcc38',.85,8);
      for(let i=0;i<6;i++)dot(m,point(i/6,1,-.6),3.1,light,.92);
    });
    m.material('gem',()=>{
      for(let j=-1;j<=1;j++) {
        const a=j*.94, p=point(a/TAU,.53);
        m.group(p,[0,a,0],()=>{
          const r=j?5.1:9.6;
          m.rod([0,0,-1],[0,0,2.8],r+2,r+1,light,.8,4);
          m.rod([0,0,2.8],[0,0,7],r,r*.28,ruby,.93,4);
          dot(m,[-r*.26,r*.33,6],r*.16,'#fff6ee');
        });
      }
    });
  }

  // Horned general. Each horn and the temple guards have their own parent,
  // so the silhouette fans up on the anchor and folds in for the return.
  function antler(m,detail=false){
    m.material('shell',()=>{
      const start=m.data.length;
      m.tube([[0,0,0,8],[10,3,1,9],[20,12,3,7.5],[26,23,3,5.1],
        [28,33,2,2.9],[27,42,0,0]],milk,.10,detail?15:10);
      tint(m,start,[187,98,27],[255,241,178],(x,y,z)=>.24+.028*y+.029*z);
    });
    m.material('metal',()=>{
      m.rod([0,0,0],[6,2,.6],9.5,10.2,'#e1882b',.53,10);
      if(detail){
        m.rod([6,2,.6],[13,6,1.6],10.1,9.3,'#26475f',.15,14);
        m.rod([6,2,.6],[8,3,.9],10.7,10.1,light,.29,14);
        m.rod([11,5,1.4],[13,6,1.6],10.2,9.9,gold,.36,14)
      }
    });
  }
  function cheekGuard(m){
    for(let i=0;i<3;i++){
      const plate=(a,y)=>[cos(a)*y,-11*i-y*.45+17,sin(a)*y];
      const r=39+i*3;
      m.surface((u,v)=>plate(.98-1.53*u,r+4*(1-v)).map((q,j)=>j===1?q+v*12:q),
        i===1?'#337b8d':'#1d4964',.12,10,3);
      m.tube(row(10,u=>[...plate(-.55+1.53*u,r+4),1.49]),'#f0a037',.25,6);
      for(const a of [-.33,.77])dot(m,plate(a,r+2).map((n,j)=>j===1?n+5:n),2,light,.22);
    }
  }
  function lanternRoof(m){
    const brim=(a,v)=>{
      const r=66*(1-v)**1.12+8*v;
      const fold=cos(a*10);
      return [sin(a)*r,37*v+(.5+4*(1-v))*fold+7*max(0,cos(a))**3,cos(a)*r];
    };
    m.material('cloth',()=>{
      const start=m.data.length;
      m.surface((u,v)=>brim(TAU*u,v),'#b82b56',.19,50,8);
      tint(m,start,[95,19,67],[255,119,69],(x,y,z)=>.27+.015*y+.31*cos(10*atan2(x,z)));
      m.surface((u,v)=>brim(-TAU*u,v).map((p,i)=>i===1?p-1.5:p),'#561436',.05,40,3);
    });
    m.material('metal',()=>{
      m.tube(row(61,u=>[...brim(TAU*u,0),2.59]),gold,.47,7);
      for(let i=0;i<10;i++){
        m.tube(row(10,v=>[...brim(i*TAU/10,v),.65+v*.89]),'#ffcc65',.26,5);
      }
      m.rod([0,33,0],[0,40,0],15,11,gold,.34,16);
      m.ring([0,38,0],12,2,light,[PI/2,0,0],.32,18,6);
    });
    m.material('gem',()=>dot(m,[0,48,0],10,'#26e4d5',.55));
    dot(m,[-3,53,7],2.6,milk,.17);
  }
  function pendant(m){
    m.tube([[0,0,0,1.3],[0,-13,1,1.1],[0,-24,0,.92]],'#792140',.09,5);
    dot(m,[0,-9,0],2.4,light,.2);
    m.tube([[0,-23,0,1.6],[0,-30,0,3.8],[0,-42,0,5],[0,-44,0,2.1]],'#d93441',.09,7);
    m.material('metal',()=>dot(m,[0,-23,0],4.5,light,.32));
  }
  // The commander's breastplate has the same cut of ruby as the crown.
  // The outer flanges follow the convex belly, tucked below the carapace.
  function keel(m) {
    m.material('shell',()=>{
      oval(m,zero,[23,20,4],'#12405b',.04,zero,16,6);
      for(const d of sides){
        for(let i=-1;i<2;i++) {
          const y=i*10,x=d*(i===0?18:16);
          oval(m,[x,y,-.65],[7.85,5.7,2.4],i===0?'#39c3b1':'#1e7790',.08,
            [.28*i,.43*d,.35*d*i],9,5);
        }
      }
    });
    m.material('metal',()=>{
      m.ring([0,0,3.1],14.4,1.8,gold,zero,.31,20,6);
      m.ring([0,0,4.1],11.1,1.08,light,zero,.31,16,5);
      for(const d of sides) {
        m.tube([[0,d*18,1.7,.6],[d*5,d*13,3,2.25],[d*10,d*5,3.1,.7]],gold,.23,6);
        dot(m,[d*19.4,0,2.1],1.8,light);
      }
    });
    m.material('gem',()=>{
      m.rod([0,0,3],[0,0,8.2],11.6,7.6,'#db1336',.3,6);
      m.rod([0,0,8],[0,0,10],8.4,4.3,'#ff4131',.3,6);
      m.rod([0,0,9.2],[0,0,11.2],5,1,'#ffbb42',.3,4);
      dot(m,[-4,4,9],1.44,milk,.15)
    });
  }
  function jewel(m){
    m.material('metal',()=>m.rod([0,0,-2],[0,0,3],14.5,14,light,.55,4));
    m.material('gem',()=>m.rod([0,0,3],[0,0,9],11,2.1,ruby,.58,4));
    dot(m,[-3,4,6],1.9,milk,.15);
  }
  function jelly(m,keeper,amber=false) {
    // A low centre of mass, broad base and narrow apex give the gel a droplet
    // profile. The upper and lower halves stretch together when it jumps.
    const skin=(a,v)=>{
      const t=(v-.5)*PI, k=sin(t);
      const wave=cos(8*a+v-.3)*exp(-((v-.36)**2)/.022);
      const r=52*cos(t)*(1-.39*k+.23*max(0,k)**2)*(1+.027*sin(5*a+v)+.064*wave);
      return [sin(a)*r,79*((k+1)*.5)**1.48-3.6*wave,cos(a)*r*.92];
    };
    m.material('jelly',()=>{
      const first=m.data.length;
      m.surface((u,v)=>skin(u*TAU,v),'#48e6bc',.12,40,17);
      tint(m,first,amber?[175,50,30]:keeper?[47,23,115]:[4,114,117],amber?[255,216,92]:keeper?[179,123,226]:[143,242,167],
        (x,y,z)=>.29+.01*y+.75*exp(-((y-5)**2)/39)+.14*cos(.043*x+.06*z)+.085*sin(.23*y+.09*x));
      m.tube(row(41,u=>[...skin(u*TAU,.282),1.49]),amber?'#fff1b2':keeper?'#ffa3bb':'#b7ebac',.09,6);
      // Bubbles and glints sit on the skin rather than on the screen.
      for(const s of sides) {
        for(const [a,h,r] of [[1.12,.426,4.2],[.91,.341,2],[2.68,.48,3.2],[2.46,.53,1.8]]) {
          const p=skin(a*s,h);
          dot(m,p,r,amber?'#ffe5a2':keeper?'#ff82b7':'#72e3b3',.12);
          dot(m,[p[0]-.7,p[1]+r*.6,p[2]+r*.59],r*.35,'#d2fff1',.75);
        }
        const q=skin(s*.76,.72);
        oval(m,q,[5.1,7.4,1.8],s<0?'#e3ffdc':'#9efce8',.09,[-.69,s*.71,s*.89],10,6);
      }
      dot(m,skin(-.52,.676),2.25,milk);
    });
    for(const d of sides) {
      const pos=skin(d*.70,.52);
      oval(m,pos,[8.8,4.45,1.4],'#ff9984',.13,[-.24,d*.6,d*.04]);
      m.tube([[-2+d*10,21,46,0],[-1+d*16,19,44,1.1],[d*23,20,41,0]],'#c8ffe0',.1,5);
    }
  }

  function leaflet(m) {
    m.material('leaf',()=>{
      const first=m.data.length;
      m.tube([[0,-4,0,3],[0,8,0,3],[6,14,0,3]],'#558420',.13,7);
      m.group([0,12,0],[.11,0,0],()=>{
        m.surface((u,v)=>{
          const a=u*TAU,w=sin(PI*v);
          return [3+v*42,16*w+3.3*cos(a)*w+4*v,13.5*w**.88*sin(a)];
        },'#8cc827',.1,10,10);
      });
      tint(m,first,[21,95,36],[178,217,40],(x,y,z)=>y/36+.012*z);
      m.tube([[4,13,0,.4],[12,27,1,1.2],[21,31,2,1.19],[31,30,2,1],[44,16,0,.15]],
        '#e1ed83',.1,6);
    });
  }
  function blossom(m){
    for(let i=0;i<5;i++){
      const a=TAU*i/5;
      oval(m,[8*cos(a),8*sin(a),0],[8,5.8,2.8],milk,.06,[0,-.21,a],7,5);
    }
    dot(m,[0,0,2.2],5.5,'#ff9926',.1);
    dot(m,[-1.8,2.7,5.9],1.32,light,.1);
  }

  // A folded five-lobed maple leaf. The blades have finite thickness, so
  // side views still catch light. The stem follows the shell or the hop.
  function maple(m){
    m.material('leaf',()=>{
      m.tube([[0,-11,-5,3.3],[0,2,0,2.8],[0,13,4,2]],'#74362a',.06,6);
      for(let i=-2;i<=2;i++){
        const h=50-abs(i)*8;
        m.group([0,3,0],[.06*abs(i),-.12*i,i*.61],()=>{
          m.tint('#a72127','#ff7a17',(x,y,z)=>y/h+.05*z,()=>m.surface((u,v)=>{
            const width=sin(PI*v)**.8*(13.5-abs(i))*(1+.17*cos(v*PI*6));
            return [width*sin(TAU*u),h*v,width*(.2*cos(TAU*u)+.5)+7*v]
          },'#e43619',.03,8,9));
          m.tube([[0,0,1,1.7],[0,h*.31,10,1.66],[0,h*.57,13,1.45],[0,h*.86,10,.15]],'#ffcb49',.09,5)
        })
      }
      dot(m,[0,3,3],6,light,.16)
    })
  }
  function build(m,id) {
    const part=id.startsWith('mob:')?id.slice(4):id;
    switch(part) {
      case 'conch':case 'king':case 'general':conch(m,part==='king',part==='general');break;
      case 'breaker':conch(m,false,false,false,true);break;
      case 'amber':jelly(m,false,true);break;
      case 'maple':maple(m);break;
      case 'antler':antler(m);break;
      case 'jewel':jewel(m);break;
      case 'keel':keel(m);break;
      case 'mantle':conch(m,false,true,true);break;
      case 'horn':antler(m,true);break;
      case 'cheek':cheekGuard(m);break;
      case 'roof':lanternRoof(m);break;
      case 'pendant':pendant(m);break;
      case 'blossom':blossom(m);break;
      case 'crown':crown(m);break;
      case 'gel':case 'keeper':jelly(m,part==='keeper');break;
      case 'leaf':leaflet(m);break;
      case 'body':
        m.material('skin',()=>{
          oval(m,[0,0,9],[40,29,35],red,.29,zero,18,10);
          oval(m,[0,-14,9],[32,16.4,29],'#ffb586',.25,zero,12,7);
          for(const d of sides) {
            oval(m,[d*27,-2,34.6],[5.3,2,1.25],'#ff8d66',.19,[0,d*.68,d*.09]);
          }
        });
        break;
      case 'eye':
        oval(m,zero,[10.9,11.5,4],dark,.14);
        oval(m,[0,.3,.9],[10.1,10.6,4.1],milk,.13);
        break;
      case 'pupil':
        oval(m,zero,[5.9,7.1,2.9],pupil,.23);
        oval(m,[0,-3.8,1.38],[3.5,2.2,1.15],'#995528',.37,zero,8,5);
        dot(m,[-1.3,2.3,2.52],1.69,'#fffbea',.2);
        break;
      case 'brow':case 'leftBrow':{
        const s=part==='brow'?1:-1;
        m.tube([[-14*s,0,0,0],[-9*s,-.3,0,3.8],[3*s,0,0,4.9],[12*s,2,-1,2.9],[16*s,6,-4,0]],'#7b1821',.12,8);
        m.tube([[-13*s,1,1,0],[-8*s,1.5,2,2.7],[4*s,2,2,3.2],[12*s,4,1,1.9],[16*s,6,-4,0]],orange,.09,8);
        break;
      }
      case 'beard':
        m.tube([[0,0,0,3],[8,1,2,5],[18,-4,1,4.7],[25,-3,-3,3.3],[29,3,-5,0]],milk,.08,8);
        m.tube([[5,-2,0,4],[10,-6,0,3.9],[19,-9,-1,0]],'#f2c99b',.08,8);
        break;
      case 'fin':
        m.tube([[0,0,0,3],[6,3,1,5.4],[14,7,2,3.3],[20,13,-3,0]],'#649c6b',.05,6);
        m.tube([[0,0,0,4],[9,-1,0,4.1],[16,2,1,0]],'#91d386',.05,6);
        break;
      case 'line': oval(m,zero,[10.4,2.2,1.85],'#3c2322',.09,zero,10,5);break;
      case 'squint':
        m.tube([[-8,-4,0,1.1],[0,0,1,2.5],[-8,5,0,1.4]],dark,.1,7);break;
      case 'frown':
        m.tube([[-8,-3,0,1],[-5,0,.6,1.5],[0,1.6,1,1.8],[5,0,.6,1.5],[8,-3,0,1]],dark,.08,7);break;
      case 'mouth':
        oval(m,zero,[10,12,3.25],'#631932',.1);
        oval(m,[0,-6,2],[7.3,5.1,1.6],'#ff8779',.23,zero,10,6);
        break;
      case 'leg':
        m.tube([[0,0,0,.86],[0,0,.48,1.11],[0,0,1,.87]],'#d42f25',.25,7);break;
      case 'toe':
        m.tube([[0,0,-.1,.72],[0,0,.20,1.1],[0,0,.58,.86],[0,0,.89,.46],[0,0,1,.08]],orange,.34,8);break;
      case 'arm':
        m.tube([[0,0,-.25,.69],[0,0,.16,1.14],[0,0,.69,.91],[0,0,1,1]],'#e23225',.22,9);break;
      case 'cuff':
        m.material('metal',()=>{
          m.rod([0,0,-8],[0,0,3],13,14.6,gold,.72,14);
          m.ring([0,0,-7],12.6,1.7,light,zero,.79,14,6);
          m.ring([0,0,3],14.3,1.4,light,zero,.79,14,6);
        });
        m.material('gem',()=>dot(m,[0,13,-2],4.6,ruby,.91));
        break;
      case 'gauntlet':case 'palm':
        m.material('shell',()=>{
          const first=m.data.length;
          oval(m,[0,0,10],[16.9,17,14.4],red,.13,zero,part==='gauntlet'?22:12,part==='gauntlet'?15:7);
          tint(m,first,[155,22,33],[254,97,36],(x,y,z)=>.12+z*.028+.02*y);
          m.tube([[-13,11,8,0],[-9,15,12,1.36],[2,17,13,1],[9,14,12,0]],'#ffc784',.08,5);
          for(const d of sides)dot(m,[d*11,11,15],2.5,'#ff9661',.13);
        });
        break;
      case 'pincer':case 'finger':
        m.material('shell',()=>{
          const first=m.data.length;
          m.tube([[0,1,-3,8],[0,6,2,11],[0,10,8,9.6],[0,11,17,6.5],
            [0,8,24,4.7],[0,4,28,2.1],[0,2.2,28.4,0]],orange,.11,part==='pincer'?15:8);
          tint(m,first,[214,52,27],[255,185,95],(x,y,z)=>.16+.061*(z-14)+.015*y);
          m.rod([0,9,18],[0,1,16],4.7,0,'#ffcca1',.07,6);
        });break;
    }
  }

  // Blend a little of the forward-facing pose into the heading for readability
  // on a small screen. Charges and leaping attacks use a stronger profile.
  const motion=new WeakMap();
  function movement(e,t,dead) {
    const a=Number.isFinite(e.angle)?e.angle:(e.dir<0?PI:0);
    const dx=cos(a),dz=sin(a),side=abs(dx)<.05?(e.dir||1):Math.sign(dx);
    const yaw=atan2(dx+side*.48*max(0,-dz),max(e.rush?.46:e.captain?1.35:1.01,dz));
    let state=motion.get(e);
    if(!state||t<state.at||t-state.at>.4) {
      state={at:t,yaw,clock:t+(e.id||0)*.731};
      motion.set(e,state);
    }
    const dt=t-state.at;
    if(!e.freeze&&!dead) {
      state.clock+=dt*(e.slow?1-(e.slowPower||.45):1);
      state.yaw+=(yaw-state.yaw)*(1-exp(-dt*(e.rush?31:14)));
    }
    state.at=t;
    return state;
  }

  function pose(model,e,t,dead=false,approach=0,storm=false,islet=false) {
    const {move:M,scale:S,X,Y,Z,mat:A,pos:P,link}=BayPose;
    const b=(id,matrix)=>model.part('mob:'+id,matrix);
    const {clock,yaw}=movement(e,t,dead);
    const king=e.type==='boss', gel=e.type==='slime',general=e.captain===1,keeper=e.captain===2;
    const local=islet&&!king&&!e.captain;
    const bite=e.melee;
    const drawBack=bite?.left>0?clamp(1-bite.left/bite.wind):0;
    const pinch=bite&&bite.left<=0?clamp(1+bite.left/.2):0;
    const hurt=dead?1:clamp((e.flash||0)/.12);
    const wind=e.windup;
    const charge=wind?clamp(1-wind.life/wind.maxLife):e.winding?1:0;
    const wait=charge*charge*(3-2*charge), rush=e.rush?1:0;
    const slam=wind?.mode==='slam'||wind?.mode==='anchor'?wait:0,coil=wait-slam;
    const phase=clock*(king?8.3:12.7), breathe=sin(clock*3.7);
    const blink=clamp(abs((clock%3.38)-1.4)*16);
    // Rotate the whole skeleton around the carapace. The hard shell
    // strikes first and takes one smaller bounce before rolling back.
    const detail=storm&&general;
    const age=general&&Number.isFinite(e.flipAt)?max(0,t-e.flipAt):2;
    const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
    const flip=ease(age/.24)*ease((1.08-age)/.25);
    const topple=age<1.08;
    const hop=topple?31*sin(PI*clamp(age/.285))+10*sin(PI*clamp((age-.285)/.15))+
      18*sin(PI*clamp((age-.83)/.25)):0;
    const roll=flip*(2.32+.12*cos(23*age)+.06*sin(16*age));
    const base=topple?A(Y(yaw),M(0,49+hop+flip*9,-4*flip),
      X(-roll),Z(flip*.15*sin(13*age)),M(0,-49,0)):Y(yaw);

    if(gel) {
      const spit=clamp((e.rest||0)/.25);
      const inhale=max(wait,drawBack*.82);
      const gait=sin(clock*8.15), hop=max(0,gait)*(1-hurt)*(1-spit)*(1-inhale);
      const compress=max(0,-gait)**3*(1-inhale);
      // Keep a sliver of transparent atlas gutter even during a simultaneous
      // wind-up, full hit compression and nearly side-on turn.
      const h=max(.54,1-.12*compress+.06*hop-.33*hurt-.23*inhale+.12*spit);
      const wide=1/sqrt(h);
      const flare=keeper?sin(wait*PI):0;
      const body=A(base,M(0,10*hop+12*flare,-4*spit),Z(sin(clock*4.08)*.045),S(wide,h,wide));
      b(keeper?'keeper':local?'amber':'gel',body);
      if(keeper){
        const brim=A(base,M(0,10*hop+12*flare+68*h,0),Z((wind?.echo?-.16:.16)*flare+.037*breathe),
          X(-.17+.15*spit));
        // The outer cap spins between fixed suspension points at the brim.
        // One full pleat per cast, so the seam is continuous at impact.
        b('roof',A(brim,Y((wind?.echo?1:-1)*wait*TAU/10)));
        for(const d of sides){
          const at=A(brim,Y(d*PI*.6));
          b('pendant',A(at,M(0,2,64),X(-.12-.30*flare+.09*breathe),Z(.13*sin(phase*.46))));
        }
      }else{
        // Each leaf lags a different fraction of the hop.
        const sprout=A(body,M(0,75,0),Z(.13*sin(clock*8-.5)-.33*hurt),X(.07+spit*.48));
        if(local){
          b('maple',A(sprout,X(-.49+.13*sin(clock*8.15-.58)),Z(.29),S(.96)));
          b('leaf',A(sprout,Y(-.52),Z(-.4),S(.88)));
        }else{
        b('leaf',A(sprout,Y(-.32),Z(-.09+.13*sin(clock*8.15-.58)),S(.91)));
        b('leaf',A(sprout,Y(PI+.05),Z(.06+.11*sin(clock*8.15-1.1))));
        b('leaf',A(sprout,Y(1.49),Z(.74+.14*sin(clock*8.15-1.4)),S(.9)));
        b('blossom',A(body,M(-13,72,19),Y(-.35),X(-.45),Z(.26*sin(clock*4))));
        }
      }
      for(const d of sides) {
        if(!keeper)b('fin',A(body,M(48*d,21,-2),Y(d<0?PI:0),Z(.29*hop-.66*inhale+.21*breathe),S(1-.32*hurt)));
        const eye=A(body,M(16*d,36,43.7),Y(d*.32),X(-.27),S(1.21));
        if(hurt>.4) b('squint',A(eye,M(-4*d,0,1),Z(d===1?PI:0)));
        else {
          b('pupil',A(eye,S(1.04,max(.13,blink)*1.09,1)));
          b('line',A(eye,M(1*d,6.9,1.12),Z(d*(.45+.14*inhale))));
        }
      }
      const mouth=A(body,M(0,29,47.6),X(-.24));
      if(spit+inhale>.08)b('mouth',A(mouth,S(.92,.29+.65*spit+.34*inhale,1)));
      else b('frown',mouth);
      return;
    }

    const walk=dead||e.stun||e.rest||e.winding?0:1;
    const stagger=clamp((e.rest||0)/.48);
    const heave=walk*(abs(sin(phase))*3.5-1)+breathe*.8;
    const draw=sin(PI*approach),reach=approach**3;
    // The general braces both claws like a ram, or lifts them to pull a wave.
    const brace=general&&wind?.mode==='rush'?wait:0;
    const lunge=brace*clamp((wind?.travel||0)*7);
    const raise=general&&wind?.mode==='wall'?ease(charge/.64)*(1-ease((charge-.79)/.21)):0;
    const y=36+heave-8*coil+6*slam-5*rush-4*hurt-8*stagger-3*draw+10*raise;
    const root=A(base,M(0,y,-4*coil+3*reach),X(-.16*slam+.12*coil+.11*rush-.12*hurt+.13*stagger+.13*reach-.29*raise+.14*lunge),Z(.038*sin(phase)*walk));
    b('body',root);
    const conch=A(root,M(0,16,-9),Z(.044*cos(phase-.7)*walk+.057*breathe),X(-.035+.04*sin(phase-.55)));
    const breaker=!king&&!general&&!e.peaceful&&!e.huntId;
    b(king?'king':detail?'mantle':general?'general':breaker?'breaker':'conch',conch);
    if(local)b('maple',A(conch,M(-6,42,10),X(-.48-.23*drawBack+.19*pinch),Z(.14+.09*sin(phase*.47)),S(.87)));
    if(king)b('crown',A(conch,M(0,32,7),X(.039),Z(.023*sin(phase-.71))));
    if(general){
      const open=wind?.mode==='ring'?1-wait:slam;
      b('jewel',A(conch,M(0,30,42),X(-.57),S(.92)));
      if(topple)b('keel',A(root,M(0,-28,9),X(PI/2),S(1,1,.6+.4*flip)));
      for(const d of sides){
        b(detail?'horn':'antler',A(conch,M(d*10,32,37),Y(d<0?PI:0),Z(-.11+.32*open)));
        b('cheek',A(conch,M(d*10,0,-1),Y(d<0?PI+.43:0),Z(.29*open-.09*hurt)));
      }
    }

    for(const d of sides) {
      // Alternating tripods keep three toes planted as the other three lift.
      for(let i=0;i<3;i++) {
        const beat=phase+PI*i+(d<0?PI:0);
        const swing=sin(beat)*walk+flip*sin(35*age+i*2+d)*.79;
        const ground=max(0,-cos(beat))*walk;
        const hip=P(root,23*d,-10,11-15*i);
        const knee=P(base,d*(44-3*abs(i-1)+2*swing),19+ground*4-5*wait,17-17*i+6*swing);
        const toe=P(base,d*(55-4*abs(i-1)+4*swing),ground*(rush?13:8)+dead*9,22-23*i+11*swing);
        b('leg',link(hip,knee,8.3));
        b('toe',link(knee,toe,7.5));
      }
      // The claws open on approach and snap together at contact. No
      // floating warning decals or extra attacks on ordinary crabs.
      const jab=clamp(.38*max(0,sin(phase*.56+d*PI/2))**4*walk*(1-rush)+reach+.46*drawBack+.58*pinch);
      const snap=clamp(jab+.63*wait+.69*hurt+.56*flip);
      const wrist=A(base,M(d*(39+6*slam-4*rush+6*stagger+5*draw-5*reach-9*brace+6*raise),
        y-3+8*snap+18*slam+6*hurt-5*stagger+10*draw+15*raise-4*brace,23+6*jab+9*rush+6*coil+9*reach-5*draw+9*brace+7*lunge),
        Y(d*(.22-.17*rush+.22*slam+.32*jab-.68*reach+.19*drawBack-.66*pinch)),
        X(.21-.64*jab-1.33*slam-.51*coil-.88*raise+.37*brace-.48*rush-.97*hurt-.5*draw+flip*(.54+.21*sin(age*17+d))),Z(d*(.42+.16*jab)),
        S(king||general?1.24:d<0?1.04:1.14));
      b('arm',link(P(root,d*25,-5,14),P(wrist,0,0,5),10));
      if(king||general)b('cuff',wrist);
      b(detail?'gauntlet':'palm',wrist);
      for(const half of sides) {
        const gape=.16+snap*.32+wait*.05+sin(phase*1.4+d)*rush*.085+.27*draw-.28*reach+.12*raise-.17*lunge;
        b(detail?'pincer':'finger',A(wrist,M(0,0,10),Z(half<0?PI:0),X(-gape-.23*drawBack+.32*pinch),S(half<0?.89:1)));
      }
      const gaze=A(root,M(15*d,7,41.8),Y(.36*d),X(-.29),S(1.11));
      if(hurt>.45||flip>.45)b('squint',A(gaze,M(-4*d,0,2),Z(d>0?PI:0)));
      else {
        const eye=A(gaze,S(1,max(.09,blink)*(1-.39*rush),1));
        b('eye',eye);
        b('pupil',A(eye,M(-1.8*d,.12,4),S(1.14)));
        b(d<0?'leftBrow':'brow',A(gaze,M(1.8*d,8.5-2*rush,5),Z(d*(.38+.14*wait))));
      }
      if(king)b('beard',A(root,M(3*d,-1.8,47.1),Y(d<0?PI:0),Z(.11*sin(phase+d)+.24*wait)));
    }
    const mouth=A(root,M(0,-5,43.7),X(.08));
    if(wait||rush||hurt>.7)b('mouth',A(mouth,S(.84,.83+.09*breathe,1)));
    else b('frown',mouth);
  }
  function trim(c,e,w,h,islet){
    const breaker=e.type==='crab'&&!e.peaceful&&!e.huntId;
    if(!breaker&&!islet)return;
    const {path,ellipse}=BayDraw;
    c.save();c.translate(0,e.r*.91-h*.87);c.scale(w/150,w/150);
    if(breaker)for(const d of sides){
      c.save();c.scale(d,1);
      path(c,'M20 5 Q43 2 44 -24 Q57 -9 36 14Z',milk,'#572825',2.4);
      path(c,'M18 6 L26 -1 L40 9 L35 17Z',gold,'#713117',2.4);
      c.restore()
    }
    if(islet){
      c.rotate(.26);
      path(c,'M0 12 L-26 -4 L-16 -7 L-20 -23 L-8 -17 L0 -36 L9 -17 L20 -23 L16 -7 L26 -4 Z','#f2491e','#832621',2.5);
      path(c,'M0 10 V-23 M-13 -11 L0 5 L14 -11',null,light,2.3);
      ellipse(c,0,10,5,5,light,'#732319',1.7)
    }
    c.restore()
  }
  globalThis.BayBeasts={build,pose,trim};
})();
