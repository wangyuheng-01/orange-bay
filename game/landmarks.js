// Interactive scenery. Positions are the ground contact point, in world pixels.
(() => {
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math,TAU=PI*2;
  const O=[0,0,0],horizontal=[PI/2,0,0],both=[-1,1];
  const gold='#ffc655',brass='#c08027',ivory='#fff1ce',teal='#147980',navy='#164862',
    mint='#60fce5',wood='#985027',oak='#d98536',bark='#643322',red='#ef5230';
  const colors={stall:'#ffd362',bell:'#64ffdb',turret:'#74dbff',tide:'#67dfff',shower:'#ffd18a'};
  const recentShots=new WeakMap();
  const clamp=x=>min(1,max(0,x));
  function coat(m,name,draw){
    if(m.material)m.material(name,draw);else draw();
  }
  function bead(m,center,r,color,gloss=.55){
    m.ball(center,[r,r,r],color,O,gloss,9,6)
  }
  function hoop(m,center,r,width,color,rotation=O){
    m.ring(center,r,width,color,rotation,.68,20,6)
  }
  function fruit(m,x,y,z,s,lean){
    m.group([x,y,z],[0,0,lean],()=>{
      coat(m,'peel',()=>m.ball(O,[s,s*.92,s],lean>0?'#ffab16':'#ff8a08',O,.48,11,7));
      coat(m,'leaf',()=>{
        m.ball([s*.31,s*.94,1],[s*.62,s*.21,s*.31],'#78bc22',[.4,0,.39],.33,8,5);
        m.rod([0,s*.8,0],[-s*.07,s*1.16,0],s*.105,s*.074,'#507329',.14,6)
      })
    });
  }

  // Slatted citrus cart with brass-rimmed wheels, drooping canvas and a healing badge.
  function stall(m){
    coat(m,'wood',()=>{
      for(const d of both){
        m.rod([57*d,12,-19],[57*d,123,-19],5.8,4.6,wood);
        m.rod([57*d,88,-19],[65*d,115,18],3,3,oak);
        m.rod([58*d,47,-25],[58*d,47,29],7,7,oak);
        m.rod([50*d,0,-24],[50*d,23,-24],6,6,bark);
        m.rod([50*d,16,30],[50*d,16,39],15.5,15.5,bark);
        m.rod([50*d,16,38],[50*d,16,41],11,11,oak);
      }
      for(let i=0;i<4;i++){
        const y=21+i*10;
        m.rod([-62,y,28],[62,y,28],6.5,6.5,i%2?oak:wood,.21,10);
        for(const d of both)m.rod([57*d,y,-26],[57*d,y,27],6,6,i%2?oak:wood,.21,10);
        m.rod([-52,45,-23+15*i],[52,45,-23+15*i],8,8,bark,.14,8)
      }
      m.rod([-69,114,30],[69,114,30],4,4,bark)
    });
    coat(m,'metal',()=>{
      for(const d of both){
        hoop(m,[50*d,16,40],13,2.4,gold);
        bead(m,[50*d,16,41],5,brass);
        for(const y of [43,80,112])hoop(m,[57*d,y,-19],5,1.8,gold,horizontal);
        for(const y of [29,48])bead(m,[31*d,y,34],2.7,gold);
      }
      m.rod([0,37,31],[0,37,38],18,18,teal);
      hoop(m,[0,37,38],17,2.5,gold);
      m.rod([-12,37,39],[12,37,39],4.4,4.4,ivory);
      m.rod([0,25,39],[0,49,39],4.4,4.4,ivory)
    });
    coat(m,'cloth',()=>{
      for(let j=0;j<7;j++){
        const x=(j-3)*20,color=j%2?ivory:red;
        m.surface((u,v)=>[x+(u-.5)*20,116+24*sin(PI*v)+1.5*sin(PI*u),39-76*v],color,.14,4,10);
        m.ball([x,113,38],[10.3,11,4.4],color,O,.13,10,6)
      }
      for(const d of both){
        m.tube([[70*d,112,39,2.4],[70*d,129,24,2.4],[70*d,139,7,2.4],[70*d,139,-10,2.4],[70*d,128,-25,2.4],[70*d,114,-37,2.4]],red,.21,8)
      }
    });
    fruit(m,0,141,19,17,-.09);
  }
  function stock(m){
    for(let i=-2;i<=2;i++)fruit(m,i*21,61,16,10.7,i%2?.14:-.26);
    for(let i=0;i<4;i++)fruit(m,(i-1.5)*23,65,-7,12,i%2?-.32:.19);
    fruit(m,-8,72,3,11.7,.16)
  }

  // Tide bell. The clapper, ribbon and flared bronze cup swing from the same eye.
  function bell(m){
    coat(m,'wood',()=>{
      for(const d of both){
        m.tube([[56*d,1,-8,11],[56*d,26,-8,8],[54*d,83,-8,6.2],[54*d,140,-8,7]],wood,.27,12);
        m.rod([54*d,103,-8],[31*d,131,-8],4,4,oak)
      }
      m.tube([[-74,146,-8,5],[-61,139,-8,8],[-42,135,-8,8],[0,134,-8,9],[42,135,-8,8],[61,139,-8,8],[74,146,-8,5]],bark,.28,12)
    });
    coat(m,'metal',()=>{
      for(const d of both){
        m.rod([56*d,0,-8],[56*d,15,-8],15,12,teal);
        for(const y of [14,20,30,119,125])hoop(m,[(y>40?54:56)*d,y,-8],y===14?12:8,2.3,gold,horizontal);
        bead(m,[74*d,146,-8],5.3,gold);
        m.rod([54*d,133,-7],[54*d,133,4],7,7,brass);
        bead(m,[54*d,133,5],4,gold)
      }
      hoop(m,[0,122,1],9,3.8,gold);
      hoop(m,[0,141,3],13,3.5,gold);
      m.tube([[-72,146,0,1.6],[-46,139,0,1.6],[0,137,0,2],[46,139,0,1.6],[72,146,0,1.6]],gold,.66,8)
    });
    coat(m,'gem',()=>bead(m,[0,141,4],11,'#21edcd',.98));
    coat(m,'shell',()=>{
      for(const d of both){
        for(let i=-1;i<=1;i++)m.ball([d*(54+i*7),9,6],[4.7,9,5],i===0?ivory:'#ff9e86',[0,0,-d*i*.47],.54,8,5)
      }
    })
  }
  function chime(m){
    coat(m,'metal',()=>{
      m.rod([0,0,0],[0,-16,0],4,6,brass);
      m.ball([0,-23,0],[22,16,22],gold,O,.59);
      m.surface((u,v)=>{
        const a=u*TAU,r=22+3*v+11*v**5;
        return [r*cos(a),-23-39*v,r*sin(a)]
      },'#ffb62e',.73,26,11);
      m.rod([0,-62,0],[0,-58,0],35,31,'#824020',.38,22);
      hoop(m,[0,-62,0],35,4.1,gold,horizontal);
      hoop(m,[0,-50,0],26,2.4,brass,horizontal);
      hoop(m,[0,-23,0],22,3.3,teal,horizontal);
      hoop(m,[0,-37,23],7,1.9,ivory);
      m.rod([0,-57,0],[0,-80,5],2.3,2.3,bark);
      bead(m,[0,-80,5],7.6,'#ef683c')
    });
    coat(m,'gem',()=>bead(m,[0,-37,24],5.8,'#16d8d0',.89));
    coat(m,'cloth',()=>m.tube([[0,-83,5,3],[0,-89,6,3],[-3,-102,7,6],[-5,-110,7,5]],red,.22,8));
  }

  function turret(m){
    coat(m,'metal',()=>{
      m.rod([0,0,0],[0,15,0],61,56,navy,.38,26);
      m.rod([0,16,0],[0,42,0],53,43,teal,.48,24);
      m.rod([0,39,0],[0,61,0],40,34,navy,.31,24);
      for(const [y,r] of [[6,60],[16,55],[40,44],[49,39]])hoop(m,[0,y,0],r,3.8,gold,horizontal);
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        bead(m,[49*sin(a),29,49*cos(a)],4,j%2?gold:ivory)
      }
      m.ball([0,59,0],[40,18,40],brass,O,.54)
    });
    coat(m,'shell',()=>{
      for(const d of both)for(let j=-1;j<=1;j++){
        m.ball([d*55,19,j*12],[8,19,9],j===0?ivory:'#ffd19a',[j*.36,0,-d*.35],.4,9,6)
      }
    })
  }
  function barrel(m){
    coat(m,'metal',()=>{
      m.ball([0,0,-9],[39,38,43],navy,O,.48,18,12);
      m.rod([0,0,-5],[0,0,67],30,20,teal,.48,22);
      for(const [z,r,w] of [[14,29,4],[26,26,2],[53,23,3],[66,24,5]])hoop(m,[0,0,z],r,w,gold);
      m.rod([0,0,63],[0,0,69],23,22,'#0a2337',.15,24);
      hoop(m,[0,0,69],16,2.8,'#99ffff');
      for(const d of both){
        m.rod([32*d,0,-10],[42*d,0,-10],21,18,brass,.66,18);
        hoop(m,[42*d,0,-10],16,3,gold,[0,PI/2,0]);
        m.ball([42*d,0,-10],[5,13,13],teal,O,.53,11,8);
        bead(m,[47*d,0,-10],6,gold);
        m.tube([[d*12,27,6,2],[d*10,22,41,1.9],[d*9,20,56,2]],gold,.53,7)
      }
      hoop(m,[0,36,-12],13,3.8,gold,horizontal)
    });
    coat(m,'gem',()=>{
      m.ball([0,0,69],[11,11,4],'#56ddff',O,.94,12,8);
      bead(m,[0,42,-12],11.5,'#59eaff',.92)
    });
    coat(m,'shell',()=>{
      for(let j=-2;j<=2;j++)m.ball([j*10,24,-34],[7,19,7],j%2?'#f4a369':ivory,[-.45,0,-j*.24],.5,8,6)
    })
  }
  const parts={stall,fruit:stock,bell,chime,turret,barrel};
  function build(m,id){
    const part=parts[id.startsWith('land:')?id.slice(5):id];
    if(!part)return false;
    part(m);return true
  }
  function swing(o,t){
    return .045*sin(t*2+(o.id||0))+(o.active>0?.15*sin(((o.duration||7)-o.active)*8):0)
  }
  function gun(o,t){
    const age=t-(recentShots.get(o)??-1);
    const recoil=age<0?0:11*sin(PI*clamp(age/.23));
    // Compensate for the stage's .36 rad tilt. The projected barrel and the beam
    // share a bearing even when firing diagonally towards the back of the map.
    const active=o.active>0,a=o.angle||0;
    const yaw=active?Math.atan2(.66*cos(a),sin(a)):.89+.25*sin(t*.74+(o.id||0));
    const pitch=active?Math.atan((.66-sin(.36))*cos(yaw)/cos(.36)):-.105;
    const reach=(73-recoil)*cos(pitch);
    return {yaw,pitch,recoil,dx:sin(yaw)*reach,dy:(cos(yaw)*sin(.36)+Math.tan(pitch)*cos(.36))*reach}
  }
  function gunMatrix(o,t){
    const {move,mat,X,Y}=BayPose,{yaw,pitch,recoil}=gun(o,t);
    return mat(move(0,80,0),Y(yaw),X(pitch),move(0,0,-recoil))
  }
  function pose(model,o,t){
    const {move,mat,Y,Z}=BayPose;
    const part=(id,transform)=>model.part('land:'+id,transform);
    if(o.type==='stall'){
      const a=Y(.14);
      part('stall',a);if(!o.cd)part('fruit',a);
    }else if(o.type==='bell'){
      part('bell',Y(-.07));part('chime',mat(move(0,122,0),Z(swing(o,t))))
    }else if(o.type==='turret'){
      part('turret',move());part('barrel',gunMatrix(o,t))
    }
  }

  // Independent Canvas drawings keep interactive silhouettes visible without WebGL.
  function flat(v,o){
    const {ellipse,path,star}=BayDraw,c=v.c;
    c.save();c.translate(o.x,o.y);c.lineCap='round';c.lineJoin='round';
    const wash=(y0,y1,a,b)=>{
      const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g
    };
    const line=(x,y,X,Y,col,w)=>{
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
    };
    const orange=(x,y,r)=>{
      ellipse(c,x,y,r+1,r,'#974012');ellipse(c,x,y,r-1,r-1,wash(y-r,y+r,'#ffe65b','#ff6906'));
      ellipse(c,x-r*.36,y-r*.34,r*.24,r*.18,ivory);
      ellipse(c,x+r*.28,y-r*.85,r*.54,r*.21,'#579f1b')
    };
    if(o.type==='stall'){
      for(const d of both){
        line(57*d,-118,57*d,-24,bark,12);line(57*d,-117,57*d,-24,oak,6)
      }
      path(c,'M-64 -23 L-64 -51 L54 -55 L64 -47 L64 -15 L52 -9 L-56 -11Z',wood,bark,4);
      for(const y of [-19,-30,-41])line(-61,y,58,y+2,oak,7);
      for(const d of both){
        ellipse(c,d*47,-13,16,16,bark);ellipse(c,d*47,-13,12,12,brass);
        ellipse(c,d*47,-13,6,6,wood);ellipse(c,d*47,-13,3,3,gold)
      }
      if(!o.cd){
        for(let j=0;j<4;j++)orange(j*25-37,-66,12);
        for(let j=-2;j<=2;j++)orange(j*22,-53,11)
      }
      line(-64,-42,63,-42,bark,9);line(-63,-44,62,-44,gold,3);
      ellipse(c,0,-26,20,20,bark);ellipse(c,0,-26,18,18,gold);ellipse(c,0,-26,15,15,teal);
      line(-9,-26,9,-26,ivory,7);line(0,-35,0,-17,ivory,7);
      for(let j=0;j<7;j++){
        c.save();c.translate(20*j-60,0);
        path(c,'M-10 -87 Q-12 -112 -8 -132 L10 -132 Q9 -110 10 -87 Q0 -69 -10 -87Z',
          wash(-130,-84,j%2?'#fff6df':'#ff9960',j%2?'#ffdfa9':'#cf281c'),bark,2);c.restore()
      }
      orange(0,-134,17)
    }else if(o.type==='bell'){
      for(const d of both){
        line(55*d,-127,55*d,-8,bark,17);line(55*d,-127,55*d,-8,wood,10);
        line(55*d,-22,55*d,-9,navy,22);line(55*d,-27,55*d,-25,gold,18);
        ellipse(c,55*d,-5,18,7,teal);ellipse(c,55*d,-11,5,7,ivory)
      }
      path(c,'M-72 -137 Q0 -120 72 -137 L68 -119 Q0 -106 -68 -119Z',wood,bark,4);
      ellipse(c,0,-131,16,16,gold);ellipse(c,0,-131,12,12,teal);star(c,-3,-137,7,ivory);
      c.translate(0,-117);c.rotate(-swing(o,v.t));
      line(0,3,0,75,bark,5);line(0,77,-4,99,red,8);ellipse(c,0,72,8,8,gold);
      path(c,'M-36 60 Q-24 47 -23 26 Q-22 9 0 9 Q21 9 23 26 Q24 47 36 60Z',
        wash(13,57,'#fff7a0','#ef9819'),bark,3);
      ellipse(c,0,60,39,8,bark);ellipse(c,0,59,37,6,gold);
      line(-21,24,21,24,teal,6);ellipse(c,0,40,8,8,ivory);ellipse(c,0,40,6,6,'#12c4b6');
      star(c,-13,30,6,'#fff')
    }else if(o.type==='turret'){
      const {yaw,dx,dy}=gun(o,v.t);
      for(const [y,r,col] of [[-11,61,navy],[-17,59,gold],[-22,55,teal],[-37,46,brass],[-43,42,gold]]){
        ellipse(c,0,y,r,r*.4,col)
      }
      for(let j=-2;j<=2;j++)ellipse(c,47*sin(j*.59),-31+cos(j*.59)*13,4,4,ivory);
      c.translate(0,-74);
      const tube=()=>{
        line(0,0,dx,dy,navy,52);line(0,0,dx,dy,teal,43);line(0,-10,dx,dy-10,'#4ebfc1',9);
        for(const [r,col] of [[27,bark],[24,gold],[18,navy],[10,mint]])ellipse(c,dx,dy,r*.88,r,col);
        star(c,dx-4,dy-3,7,ivory)
      };
      if(cos(yaw)<0)tube();
      ellipse(c,0,0,42,42,navy);ellipse(c,0,-4,37,36,wash(-39,32,'#4ed8dc','#14416a'));
      ellipse(c,0,-41,16,13,gold);ellipse(c,0,-44,11,10,mint);
      if(cos(yaw)>=0)tube();
      const side=dx<0?18:-18;
      ellipse(c,side,4,18,18,gold);ellipse(c,side,4,13,13,teal);ellipse(c,side,4,7,7,gold)
    }
    c.restore()
  }

  function circle(c,r,from,to,col,width){
    c.beginPath();c.arc(0,0,r,from,to);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  function visible(v,o){
    return abs(o.x-v.stage.x)<800/v.stage.zoom+120&&abs(o.y-v.stage.y)<450/v.stage.zoom+182
  }
  function floor(v,sim){
    const c=v.c,t=v.t,nearby=sim.nearby;
    for(const o of sim.props){
      if(!visible(v,o)||o.cd&&!o.active)continue;
      if(sim.tides&&!o.active&&Math.hypot(o.x-sim.player.x,o.y-sim.player.y)>445)continue;
      const near=o===nearby,active=o.active>0,col=colors[o.type],r=80+3*sin(t*3+o.id);
      c.save();c.translate(o.x,o.y+3);c.scale(1,.44);
      c.globalAlpha=active?.9:near?.82:.46;
      BayDraw.glow(c,0,0,r*1.36,col);
      for(let j=0;j<3;j++){
        const a=j*TAU/3+t*(active?1.48:.62);
        circle(c,r,a,a+1.67,col,8);
        circle(c,r+1,a,a+1,ivory,3);
      }
      if(active)circle(c,r+10,-PI/2,TAU*(o.active/o.duration)-PI/2,ivory,5);
      c.restore()
    }
    if(sim.encounter?.type==='tide'){
      for(const gem of sim.gems)if(gem.bonus&&visible(v,gem)){
        BayDraw.glow(c,gem.x,gem.y-10,36,'#44fff3c0')
      }
    }
  }
  function top(v,sim){
    const c=v.c,t=v.t,p=sim.player,{star,glow}=BayDraw;
    if((sim.crossing||sim.roam)&&globalThis.BayHuntFx)BayHuntFx.wild(v,sim);
    for(const o of sim.props){
      if(!visible(v,o)||o.cd&&!o.active)continue;
      if(sim.tides&&!o.active&&Math.hypot(o.x-p.x,o.y-p.y)>350)continue;
      const col=colors[o.type];
      for(let j=0;j<4;j++){
        const f=(t*.72+j*.262+o.id*.3)%1,k=sin(f*PI);
        const x=o.x+(j%2?-1:1)*(65+10*sin(4*f+j)),y=o.y-32-f*107;
        star(c,x,y,k*8,col);star(c,x,y,k*5,'#fff')
      }
    }
    if(p.breeze>0){
      c.save();c.translate(p.x,p.y+51);c.scale(1,.36);
      c.globalAlpha=clamp(p.breeze*4);
      for(let j=0;j<3;j++){
        const a=t*5+TAU*j/3;circle(c,81,a,a+1.12,'#18d6d6',9);circle(c,82,a,a+1.24,ivory,4)
      }
      c.restore()
    }
    for(const i of v.items)if(i.type==='landmark'){
      const u=clamp(i.t/i.life),q=1-u,col=colors[i.kind];
      c.save();c.globalAlpha=clamp(q*1.85);
      if(i.beam){
        let x=i.x,y=i.y;
        if(i.prop){
          const {dx,dy}=gun(i.prop,t);
          x=i.prop.x+dx;y=i.prop.y-(v.in3D?80*cos(.36):74)+dy
        }
        c.beginPath();c.moveTo(x,y);c.lineTo(i.toX,i.toY);
        for(const [color,w] of [['#00aaff77',18],['#56fbff',8],['#ffffff',4]]){
          c.strokeStyle=color;c.lineWidth=w*q;c.stroke()
        }
        glow(c,x,y,43*q,'#59f6ff');star(c,x,y,23*q);star(c,i.toX,i.toY,16*q)
      }else if(i.encounter){
        for(let j=0;j<12;j++){
          const a=j*PI/6+u*.31,r=110+204*(1-q*q);
          const x=i.x+cos(a)*r,y=i.y+sin(a)*r;
          if(i.kind==='shower'){
            c.beginPath();c.moveTo(x+q*38,y-q*52);c.lineTo(x,y);
            c.lineWidth=4*q;c.strokeStyle=col;c.stroke()
          }
          star(c,x,y,13*q,col);star(c,x,y,7*q,ivory)
        }
      }else{
        for(let j=0;j<7;j++){
          const f=clamp(u*1.5-j*.072);
          if(!f||f===1)continue;
          const x=i.x+(p.x-i.x)*f+sin(f*PI)*(j-3)*21;
          const y=i.y+(p.y-i.y+50)*f-sin(f*PI)*(68+14*(j%3));
          glow(c,x,y,24,col);star(c,x,y,9,ivory)
        }
      }
      c.restore()
    }
  }
  function event(v,e,sim){
    const pan=(e.x-v.stage.x)/880;
    if(e.type==='turret'){
      const prop=sim.props.find(o=>o.id===e.id);
      if(prop)recentShots.set(prop,v.t);
      v.effect('landmark',e,.19,{kind:'turret',beam:true,prop,toX:e.toX,toY:e.toY});
      SFX.play('turret',.87,pan);return true
    }
    if(e.type!=='interact'&&e.type!=='encounter')return false;
    const encounter=e.type==='encounter',col=colors[e.kind];
    v.effect('landmark',e,.68,{kind:e.kind,encounter,y:e.y-(encounter?0:86)});
    v.effect('ring',e,.58,{col,r:encounter?270:133});
    if(!encounter)v.burst({x:e.x,y:e.y-68},12,[col,ivory,'#fff'],204);
    SFX.play(e.kind==='turret'?'armTurret':e.kind,1,pan);
    return true
  }
  globalThis.BayLandmarks={build,pose,flat,floor,top,event};
})();
