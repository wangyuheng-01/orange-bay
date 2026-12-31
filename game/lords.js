// Two shore rulers. Coordinates are joint-local with +Y up, +Z forward.
// All curves belong to rigid, cached meshes. Attack timing, aim and armour
// come from the simulation; no rendering event can break a seal.
(() => {
  'use strict';
  const {PI,cos,sin,abs,max,min,hypot,atan2}=Math,T=PI*2,LR=[-1,1];
  const {move:M,scale:S,X,Y,Z,mat:A,pos:P,link}=BayPose;
  const zero=[0,0,0],ink='#261934',ruby='#ac1836',flame='#ff4927',peach='#ff9872';
  const navy='#153755',ice='#a0fff9',mint='#24fbe6',teal='#0e868f',azure='#088fb5';
  const gold='#f9a728',glint='#ffdd7b',pearl='#fff5d7',shadow='#530f2e',violet='#792fae';
  const clamp=t=>max(0,min(1,t)),smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
  const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1)));
  const cap=(m,p,r,c,a=zero,n=12,k=7)=>m.ball(p,r,c,a,.08,n,k);
  const dot=(m,p,r,c,n=8)=>cap(m,p,[r,r,r],c,zero,n,5);
  const chain=(m,n,fn,r,c,k=6)=>m.tube(row(n,t=>[...fn(t),typeof r==='number'?r:r(t)]),c,.13,k);
  const metal=(m,fn)=>m.material('metal',fn);
  const shell=(m,fn)=>m.material('shell',fn);
  const darken=(m,c1,c2,weight,fn)=>m.tint(c1,c2,weight,fn);
  function jewel(m,p,a,r,c){
    m.group(p,a,()=>{
      metal(m,()=>m.tube([[0,0,-1,r],[0,0,1,r*1.2],[0,0,2.4,r*.89]],glint,.4,4));
      m.material('gem',()=>m.tube([[0,0,2,r*.92],[0,0,3+r*.18,r*.66],[0,0,4+r*.30,0]],c,.3,4));
      dot(m,[-r*.22,r*.24,3+r*.24],r*.12,pearl);
    });
  }
  // An articulated lacquer cuirass. The central vent on the raised back
  // plate is visible from behind as well as from above.
  function cuirass(m){
    const form=(a,h)=>{
      const t=(h-.5)*PI,u=cos(t),z=cos(a),x=sin(a);
      const f=1+.055*cos(8*a)*u;
      return [44*x*u*f,31*sin(t)-8*u*z,36*z*u*f];
    };
    shell(m,()=>{
      darken(m,'#650e31','#ff622c',(x,y,z)=>.43+.016*y+.009*z+.08*cos(8*atan2(x,z)),
        ()=>m.surface((u,v)=>form(u*T,v),flame,.11,48,17));
      for(const h of [.43,.61])chain(m,49,u=>form(u*T,h),h<.5?2.4:1.5,h<.5?shadow:peach);
      for(let j=-3;j<=3;j++){
        chain(m,11,u=>form(j*.76,.62+.33*u),t=>.29+1.1*sin(t*PI),ruby,5);
      }
      for(const d of LR){
        for(let j=0;j<3;j++){
          const q=[d*(32+j*2),7+j*3,12-j*12];
          m.group(q,[.07,d*.4,-d*.28],()=>{
            cap(m,[0,0,0],[10,9,14],j===0?'#dd2e1d':ruby);
            m.tube([[0,0,-2,7],[d*7,1,-5,5],[d*15,1,-12,0]],'#ff873d',.12,9);
            dot(m,[d*1.8,8,3],2.2,'#ffbc54');
          });
        }
      }
    });
    // A black lacquer mask with a low aperture and flared cheek guards.
    cap(m,[0,-1,24],[34,21,16],ink,[-.25,0,0],22,11);
    shell(m,()=>{
      cap(m,[0,-15,27],[22,9,10],'#ff6431');
      cap(m,[0,-11,36],[12,4,2.8],shadow);
      for(const d of LR){
        m.tube([[d*3,-7,38,2.8],[d*6,-12,39,2.3],[d*9,-14,39,0]],pearl,.06,9);
        for(let j=0;j<3;j++){
          m.tube([[d*20,-10+j*5,29,6.2],[d*32,-13+j*6,32,5],[d*43,-11+j*7,30,0]],j===1?ruby:flame,.12,9)
        }
        m.tube([[d*2,6,39,3.9],[d*19,12,35,6.8],[d*37,16,24,4],[d*48,27,17,0]],ruby,.1,13);
      }
    });
    metal(m,()=>{
      for(const d of LR){
        m.tube([[0,6,40,2.1],[d*14,10,38,2.3],[d*30,13,33,2.3],[d*43,20,24,0]],gold,.32,7);
        m.tube([[0,7,39,2.7],[d*8,16,37,4],[d*15,25,32,5.1],[d*27,34,29,4.2],
          [d*34,45,22,2.7],[d*36,54,18,0]],glint,.34,9);
      }
    });
    jewel(m,[0,15,36],[-.46,0,0],8,teal);
    m.group([0,21,-24],[-2.40,0,0],()=>{
      cap(m,zero,[23,23,4],shadow);
      metal(m,()=>m.ring([0,0,3],20,2.4,gold,zero,.28,28,6));
      jewel(m,[0,0,4],zero,13,'#ffcd13');
      for(let i=0;i<4;i++)m.group(zero,[0,0,PI*(i+.5)/2],()=>{
        m.tube([[0,14,3,2],[-1,19,3,4],[0,27,3,0]],glint,.21,6)
      })
    });
  }
  function clawPalm(m){
    shell(m,()=>{
      darken(m,shadow,'#ff6930',(x,y,z)=>.43+y*.021+z*.017+.088*cos(x*.36),
        ()=>cap(m,[0,0,0],[16.7,22,17],flame,zero,20,13));
      cap(m,[0,-1,-9],[17,21,9],ruby);
      for(const d of LR){
        m.tube([[d*10,5,-2,5],[d*15,10,-3,4],[d*20,15,-7,0]],'#ff7138',.16,7)
      }
    });
    metal(m,()=>{
      for(const d of LR){
        chain(m,10,t=>[d*15*cos(3.1*t-1.55),18*sin(3.1*t-1.55),-4],1.6,gold);
        m.tube([[0,-10,14,.4],[d*9,-5,14,1.8],[d*15,6,6,1.4],[d*11,16,4,0]],gold,.25,7)
      }
    });
    jewel(m,[0,-1,16],zero,7.5,ink);
  }
  // Profile of hooked fingers is authored in the vertical plane. Opposed
  // hinges pinch together, distinct from the arm's sweep across the chest.
  function hook(m){
    shell(m,()=>{
      darken(m,ruby,'#ffb053',(x,y,z)=>.18+.018*y+.015*z,
        ()=>m.tube([[0,1,-6,6],[0,8,0,10],[0,12,8,10],[0,13,16,8.6],
          [0,10,25,6],[0,5,31,3],[0,0,32,0]],flame,.08,14));
      m.tube([[0,11,22,6],[0,10,27,5],[0,3,33,2.5],[0,-3,34,0]],pearl,.14,10);
      for(const d of LR){
        m.tube([[d*9,9,1,0],[d*9,15,7,1.45],[d*7,16,17,1],[d*5,13,22,0]],glint,.08,6)
      }
      for(const z of [7,16])m.rod([0,7,z],[0,-1,z+3],4,0,'#ffd798',.08,7);
    })
  }
  function boot(m){
    shell(m,()=>{
      darken(m,'#7c1832','#ff4c2b',(x,y,z)=>.26+.66*z+.15*y,
        ()=>m.tube([[0,0,-.11,.77],[0,0,0,1.22],[0,0,.39,.99],[0,.14,.78,.47],[0,.12,1,.06]],ruby,.1,9));
    });
    metal(m,()=>m.rod([0,0,.18],[0,0,.29],1.2,1.1,gold,.28,10))
  }
  function vambrace(m){
    shell(m,()=>m.tube([[0,0,-.13,.73],[0,0,.12,1.11],[0,0,.6,.75],[0,0,1,.81]],ruby,.11,11));
    metal(m,()=>m.rod([0,0,.51],[0,0,.68],.92,.91,gold,.27,10))
  }
  function build(m,id){
    switch(id){
      case 'shell':return cuirass(m);
      case 'vambrace':return vambrace(m);
      case 'boot':return boot(m);
      case 'palm':return clawPalm(m);
      case 'hook':return hook(m);
      case 'goldEye':case 'blueEye':{
        const fire=id==='goldEye';
        cap(m,zero,[7.8,5,3.3],fire?'#fff49b':ice);
        cap(m,[0,.15,2.65],[2.9,4.12,1.35],fire?'#b71c21':teal);
        cap(m,[0,.15,3.22],[1.42,3.29,1.1],ink);
        dot(m,[-1,2,4],1.04,pearl);return
      }
      case 'faintEye':return m.tube([[-7,-1,1,.4],[0,1,2,1.65],[7,-1,1,.4]],pearl,.05,6);
      case 'scroll':
        return m.material('cloth',()=>m.tube([[0,0,0,3],[0,8,-7,6],[-2,10,-16,5],[3,10,-29,3.5],[-1,14,-40,0]],flame,.14,8));
      case 'hood':return hood(m);
      case 'tiara':return tiara(m);
      case 'tress':return tress(m);
      case 'wisp':return wisp(m);
      case 'spark':
        return m.material('gem',()=>m.tube([[0,-1,0,0],[0,.1,0,.82],[0,1,0,0]],ice,.5,7));
      case 'seashell':
        cap(m,zero,[9,7.5,5],navy);
        jewel(m,[0,0,4],zero,7,glint);return
      default:throw Error('Unknown ruler joint: '+id)
    }
  }
  // A scalloped mantle rather than a slime silhouette. Curved translucent
  // ribs dip at their tips and flare on each contraction of the bell.
  function hood(m){
    const canopy=(a,h)=>{
      const v=h*1.56,r=52*cos(v)*(1+.085*cos(10*a)*(1-h));
      const point=cos(10*a);
      return [r*sin(a),41*sin(v)-point*(1-h)*4.3-4*cos(a)*(1-h),r*cos(a)*.8]
    };
    cap(m,[0,-3,0],[40,29,33],navy,zero,24,12);
    m.material('jelly',()=>{
      darken(m,'#30237b','#93edfc',(x,y,z)=>{
        const a=atan2(x,z/.8);
        return .20+.015*y+.13*cos(a*10)+.08*sin(y*.37+cos(a*5))
      },()=>m.surface((u,v)=>canopy(T*u,v),'#71b7ed',.08,60,15));
      const fringe=(h,r,c)=>chain(m,81,u=>canopy(T*u,h),r,c);
      fringe(.012,3.2,'#1d2d79');fringe(.049,2.1,mint);
      for(let i=0;i<10;i++){
        const a=(i+.5)*T/10;
        chain(m,14,u=>canopy(a,.04+.76*u),t=>.54+1.02*sin(t*PI),ice);
        dot(m,canopy(a,.22),1.9,pearl);
        for(const d of LR)dot(m,canopy(a+.094*d,.26),1.15,ice);
        const q=canopy(i*T/10,.24);
        m.group(q,[-.27,i*T/10,0],()=>{
          cap(m,zero,[5.3,8,2.9],violet);
          cap(m,[0,0,2.34],[3,4.8,1.6],'#ff94df');
          dot(m,[-1,2,3.9],1.2,pearl);
        });
      }
    });
    // Pendant veil with a cutout for bioluminescent eyes.
    for(const d of LR){
      m.tube([[d*35,1,14,5],[d*32,-10,23,6],[d*22,-22,25,4],[d*13,-29,12,0]],'#a780f9',.12,9);
      chain(m,9,u=>[d*(6+19*u),-6+3*u,32-6*u*u],1,ice);
      dot(m,[d*22,-17,22],1.9,'#ffc4f7')
    }
    m.tube([[-5,-21,24,.5],[0,-19,25,1.34],[5,-21,24,.5]],ice,.12,5);
    jewel(m,[0,-1,42],zero,7,'#e055bb');
  }
  function tiara(m){
    metal(m,()=>{
      const peak=(a,v)=>{
        const q=(.5+.5*cos(a*7))**1.52,r=24+v*8*q;
        return [r*sin(a),v*(6+15*q),.85*r*cos(a)]
      };
      m.surface((u,v)=>peak(u*T,v),gold,.28,56,3);
      m.surface((u,v)=>peak(-u*T,v).map((q,i)=>i===1?q:q*.93),ruby,.21,42,3);
      chain(m,57,t=>peak(t*T,1),1.31,glint);
      m.ring(zero,24,1.8,glint,[1.57,0,0],.34,22,7);
      for(let i=0;i<7;i++)dot(m,peak(T*i/7,1),2.3,ice);
    });
    jewel(m,[0,7,23],[-.37,0,0],7.5,'#0886d9');
    m.material('gem',()=>cap(m,[0,11,0],[13,12,13],mint));
    dot(m,[-3,21,5],2.7,pearl)
  }
  function tress(m){
    const curl=t=>[10*sin(t*5)-5*t,-t*56,15*t+19*sin(t*2.91),6-4*t];
    m.material('jelly',()=>{
      darken(m,'#70208d','#56fffa',(x,y,z)=>.25-y*.011+.24*sin(y*.28),
        ()=>m.tube(row(13,curl),azure,.18,9));
      chain(m,12,t=>{const [x,y,z,r]=curl(t);return [x,y,z+r*.86]},1,'#9bfce8',5);
    });
    const [x,y,z]=curl(1);
    metal(m,()=>m.ring([x,y,z],3.2,1.4,gold,[PI/2,0,0],.28,9,4));
    m.material('gem',()=>m.tube([[x,y,z,.6],[x,y-7,z,4.2],[x,y-12,z,3.2],[x,y-16,z,0]],mint,.26,8))
  }
  function wisp(m){
    const strand=t=>[3*sin(t*7.7),-t*68,12*sin(t*4+1),2.6-2.4*t];
    m.material('jelly',()=>m.tube(row(12,strand),'#abb6ff',.11,7));
    for(const a of [.29,.69,.74,.9])dot(m,strand(a).slice(0,3),a===.69?2.2:1.11,ice)
  }

  function state(e,t,dead){
    const p=clamp(e.progress||0),m=e.motion;
    const charge=m==='wind'?smooth(p/.78)*(1-.58*smooth((p-.86)/.14)):0;
    const snap=m==='strike'?smooth(.45+p*4.8)*(1-smooth((p-.3)/.7)):m==='wind'?.425*smooth((p-.86)/.14):0;
    const open=m==='exposed'?smooth(p*6)*smooth((1-p)*7):0;
    const rise=m==='rise'?smooth(p):1;
    const spin=e.moveName==='ring'||e.moveName==='cross';
    const turn=spin&&m==='strike'?T*smooth(p):0;
    const yaw=PI*.5-e.angle;
    const clock=t*(e.fury?1.22:1);
    const walk=m==='hunt'?1:0,blink=clamp(abs((clock%3.13)-1.6)*17);
    const slouch=max(open,dead?1:0);
    return {charge,snap,turn,yaw,rise,clock,walk,blink,slouch,spin,p};
  }
  function pose(rig,e,t,dead){
    const {charge:q,snap:s,turn,yaw,rise:r,clock:h,walk,blink,slouch:o,spin}=state(e,t,dead);
    const part=(name,b)=>rig.part('lord:'+name,b);
    const lift=.25+.75*r,land=sin(r*PI)*13;
    const base=A(M(0,e.lord==='claw'?10:0,0),S(.87,.87*lift,.87),Y(yaw),M(0,land,0));
    const bob=sin(4*h),wriggle=sin(h*8.9);
    if(e.lord==='claw'){
      const sweep=e.moveName==='arc',thrust=e.moveName==='rush';
      const twist=sweep?-.68*q+1.14*s:0;
      const spine=A(base,M(0,44+bob*1.4+abs(wriggle)*walk*3-8*q-14*o,-7*q+6*s),
        Y(turn+twist),Z(.04*wriggle*walk+.13*q-.19*o),X(-.1-.26*q+.23*s+.21*o+.13*dead));
      part('shell',spine);
      for(const d of LR){
        part('scroll',A(spine,M(13*d,17,-19),Y(-.46*d),X(.34+.14*sin(h*6+d)+.36*q-.47*s),Z(.29*d)));
        if(e.seals>(d>0?1:0))part('seashell',A(spine,M(d*33,12,15),Y(.81*d),X(-.51)));
        for(let i=0;i<3;i++){
          const cycle=h*8.9+PI*i+d*PI/2;
          const bend=sin(cycle)*walk*5;
          const z=19*(i-1);
          const hip=P(spine,23*d,-14,z*.67),knee=P(base,d*(50+4*(1-abs(i-1))+3*o),24+5*q+bend,z);
          const toe=P(base,d*(59+5*o+5*sin(cycle)*walk),max(0,cos(cycle))*11*walk,z*1.64);
          part('vambrace',link(hip,knee,7.6));part('boot',link(knee,toe,7.2))
        }
        const large=d===1,clampArm=thrust||spin||large;
        const reach=clampArm?s:0,lift=clampArm?q:0;
        const wrist=A(spine,M(d*(53+5*lift-18*reach+7*o),1+26*lift-4*reach-12*o+2*sin(h*4+d),
          29+21*reach-30*lift-14*o),
          Y(-d*(.50+.27*reach-.14*lift)),X(-.45-.34*lift+.49*reach+.23*o),
          Z(d*(.48+.64*lift-.41*s)),S(large?1.17:.95));
        part('vambrace',link(P(spine,d*26,-8,9),P(wrist),11));
        part('palm',wrist);
        for(const side of LR)part('hook',A(wrist,M(0,0,10),Z(side>0?0:PI),
          X(-.21-.36*q+.30*s+.14*o),S(side===1?1:.86)));
        const gaze=A(spine,M(d*12,1,38),Y(.29*d),Z(d*(.36+.23*q)),S(1,max(.12,blink),1));
        part(o>.42?'faintEye':e.fury?'blueEye':'goldEye',gaze)
      }
    }else{
      const rise=87+4*sin(h*3.5)+15*q-14*s-31*o;
      // The heart and crown lag behind the bell at the release of a pulse.
      const head=A(base,M(0,rise,-6*q+7*s),Y(turn+.12*sin(h*2)),X(-.24+.1*bob-.18*q+.23*s+.32*o),
        Z(.05*bob-.16*o),S(1-.09*q+.14*s,1+.08*q-.08*s,1-.09*q+.14*s));
      part('hood',head);
      part('tiara',A(head,M(0,32+bob,0),Y(-turn*.48),Z(.04*sin(h*4)-.32*o)));
      for(const d of LR){
        if(e.seals>(d>0?1:0))part('seashell',A(head,M(32*d,10,28),Y(.72*d),X(-.38)));
        part(o>.35?'faintEye':e.fury?'goldEye':'blueEye',
          A(head,M(d*12,-12,31.8),Y(.32*d),X(-.24),Z(d*.18),S(1.12,1.26*max(.12,blink),1)))
      }
      for(let i=0;i<9;i++){
        const a=i*T/9,phase=h*3.6+i*1.74;
        const curl=.02+.19*sin(phase)+q*.61-s*.68+.11*bob+o*.41;
        const arm=A(head,Y(a),M(0,-4,28+5*sin(i)),X(-curl),Z(.23*cos(phase)+.16*s+(i===1?.2:i===8?-.26:0)),
          S(.92,.81+.13*sin(i)-.27*o,.87));
        if(i!==0)part('tress',arm);
        part('wisp',A(head,Y(a+.2),M(0,-13,12),X(-.14-.28*cos(phase)-.33*q+.19*s),Z(.15*sin(phase))));
        if(q>.04||s>.04)part('spark',A(head,Y(a+h*2),M(0,28+16*cos(phase),60),
          Z(.4*sin(phase)),S(4.2*max(q,s),10*max(q,s),4.2*max(q,s))))
      }
    }
  }
  const scale=e=>e.r/(e.lord==='tide'?43:37);
  function draw(v,e,dead){
    const c=v.c,k=scale(e);
    if(!dead)v.gear.ground(e.x,e.y+e.r*.77,e.r*2.59,e.lord==='tide'?26:0);
    c.save();c.translate(e.x,e.y+e.r*.77);
    if(!(v.in3D&&v.model.actor(c,e,0,0,k)))paint(c,e,v.t,k,dead,v.flash);
    c.restore()
  }
  // Draw the same silhouette and articulated tells in painted mode.
  // Paths are authored separately so the option works without WebGL at all.
  function paint(c,e,t,k,dead,flash){
    const {charge:q,snap:s,rise:r,turn,yaw,clock:h,slouch:o,walk}=state(e,t,dead);
    const deep=e.lord==='tide',a=yaw+turn,side=sin(a),back=cos(a)<-.18;
    const pen=(fill,stroke,w)=>{
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    };
    const disk=(x,y,u,v,col,edge,w=1.7)=>{
      c.beginPath();c.ellipse(x,y,u,v,0,0,T);pen(col,edge,w)
    };
    const path=(d,col,edge,w=1.7)=>{
      const b=new Path2D(d);
      if(col){c.fillStyle=col;c.fill(b)}
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(b)}
    };
    const ramp=(top,base,y,b)=>{
      const g=c.createLinearGradient(0,y,0,b);
      g.addColorStop(0,top);g.addColorStop(1,base);return g
    };
    const gem=(x,y,u,col)=>{
      c.save();c.translate(x,y);c.scale(u,u);
      path('M0 -1L.84 0 0 1 -.84 0Z',col,glint,.23);
      path('M0 -.83L.7 0 0 .18Z',pearl);c.restore()
    };
    const claw=(d)=>{
      c.save();c.translate(d*(52+q*6-s*17)+side*(26*s-12*q),-4-24*q+15*o+7*s);
      const scale=d===1?1:.81;
      c.rotate(d*(.48+.59*q-.57*s)+s*side*.46);c.scale(d*scale,scale);
      disk(0,0,18,19,ramp(flame,ruby,-13,14),ink,2.4);
      for(const b of LR){
        c.save();c.scale(b,1);c.rotate(-.25*q+.11*s);
        path('M-6 7 Q-16 6 -21 -6 Q-30 -29 -3 -38 Q-15 -21 -2 -17 L-8 -13 Z',
          ramp(peach,ruby,-36,0),ink,2.1);
        path('M-3 -38 Q-8 -30 -8 -25 L-19 -26 Q-17 -33 -3 -38Z',pearl);
        c.restore()
      }
      path('M-18 -1 Q-5 18 18 -2 Q2 22 -18 -1',gold);
      gem(0,0,7.5,navy);c.restore()
    };
    c.scale(.87*k,.87*k*(.25+.75*r));c.translate(0,-13*sin(PI*r));
    if(!dead&&flash&&e.flash>.045)c.filter='brightness('+(1+1.8*flash)+')';
    if(!deep){
      c.translate(0,-48+8*q+16*o+2*sin(h*4));c.rotate(-.16*o+.1*q+.13*s*side);
      for(const d of LR){
        for(let j=0;j<3;j++){
          c.save();c.translate((21+11*j)*d,8-j*6+2*sin(j*3+h*9)*walk);
          c.scale(d,1);
          path('M-6 -8 Q13 -14 22 2 L20 32 Q13 30 9 13 L-4 6Z',ramp('#f93a35',ruby,-9,29),ink,2);
          path('M8 10L22 7 22 12 10 15Z',gold,shadow,1);c.restore()
        }
        c.save();c.scale(d,1);
        path('M25 -31L55 -39 44 -24 56 -23 40 0 28 -4Z',ruby,ink,2);c.restore()
      }
      disk(0,0,49,35,ramp('#ff9438',ruby,-37,14),ink,2.5);
      path('M-47 -5Q0 52 47 -5Q43 34 0 34Q-41 33 -47 -5','#670d32');
      path('M-40 -16Q-18 -41 18 -31Q-14 -34 -40 -16','#ffd689');
      for(const d of LR){
        c.save();c.scale(d,1);path('M27 13L48 5 36 18 46 15 30 28Z',flame,shadow,1.4);
        for(let i=0;i<3;i++)disk(31+i*4,-7+i*3,1.2,1.2,peach);c.restore()
      }
      for(let j=-2;j<=2;j++){
        c.save();c.translate(0,-1);c.rotate(j*.57);
        path('M0 -32Q-5 -18 0 -3',null,shadow,1.31);c.restore()
      }
      c.save();c.translate(side*12,0);
      if(back){
        disk(0,-6,23,21,navy,gold,3.3);gem(0,-6,14,'#ffba22')
      }else{
        disk(0,6,31,19,ink,shadow,2);
        for(const d of LR){
          c.save();c.scale(d,1);
          path('M-1 -9Q15 -24 42 -28 L31 -11 0 -2Z',flame,shadow,1.9);
          path('M3 -8L23 -33 35 -49 Q34 -18 2 -3Z',ramp(pearl,gold,-46,-5),ink,1.7);
          path('M2 14L8 25 11 13Z',pearl);
          c.translate(13,5);c.rotate(-.27);
          disk(0,0,7,5.3-o*4,e.fury?ice:glint);if(o<.5){disk(0,0,2.4,4,shadow);disk(-1,-2,1.26,1.26,pearl)}
          c.restore()
        }
        gem(0,-13,9,mint)
      }
      c.restore();
      for(const d of LR)claw(d)
    }else{
      c.translate(0,-84-14*q+15*s+28*o+4*sin(h*3.5));
      c.rotate(.08*sin(h*3)+o*.25);c.scale(1-.07*q+.1*s,1+.05*q-.09*s);
      for(let j=-4;j<=4;j++){
        c.save();c.translate(8*j,8);
        c.rotate(.17*sin(h*3.6+j*2.4)-j*(.069+.18*q-.11*s));
        const length=61-3*abs(j)+sin(h*4+j)*5;
        const d='M0 -7 C24 18 -25 33 6 '+length;
        path(d,null,ink,9);path(d,null,ramp(violet,azure,0,49),6.6);
        path(d,null,ice,1.24);gem(6,length,4.8,mint);c.restore()
      }
      disk(0,0,38,28,ramp('#112046','#402376',0,26),ink,2);
      for(const d of LR){
        c.save();c.scale(d,1);path('M21 2Q27 14 14 24Q37 22 39 0Z',ramp('#7c39a7',azure,1,25),navy,1);
        path('M25 4Q29 14 20 21',null,ice,1.3);c.restore();
      }
      if(!back)for(const d of LR){
        c.save();c.translate(11*d+side*10,12);c.rotate(-d*.21);
        disk(0,0,7,5-o*3.7,ice);
        if(o<.5){disk(0,.3,2.8,4,teal);disk(-1,-2,1.34,1.34,pearl)}
        c.restore()
      }
      const dome='M-54 0 Q-45 -43 0 -43 Q46 -43 54 0 Q47 10 34 1 Q25 -6 15 1 Q0 8 -14 1 Q-24 -6 -35 1 Q-46 9 -54 0Z';
      path(dome,ramp('#a5eaff','#482195',-40,4),ink,3.3);
      path('M-52 0Q-46 7 -35 0 Q-24 -7 -14 0 Q0 7 15 0 Q25 -7 34 0 Q47 9 52 0',null,mint,2.35);
      for(let i=-2;i<=2;i++){
        const x=i*20;
        path('M'+x*.31+' -37 Q'+x+' -26 '+x+' -5',null,ice,1.2);
        disk(x,-10,4.3,6,'#dc64dc',violet,1.5);disk(x-1,-12,1.92,2,pearl)
      }
      path('M-20 -36L-27 -54 -8 -46 0 -63 11 -46 27 -54 19 -36Q0 -30 -20 -36Z',ramp(glint,gold,-60,-34),ink,2.1);
      for(const d of LR)for(let i=0;i<3;i++)disk(d*(5+7*i),-30+i*4,1.2,1.3,ice);
      path('M-36 -16Q-31 -29 -14 -32Q-22 -29 -36 -16',pearl);
      gem(0,-43,8,azure);gem(0,2,7,violet)
    }
  }
  globalThis.BayLords=Object.freeze({build,pose,draw,scale});
})();
