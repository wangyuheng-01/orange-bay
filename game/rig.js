// Shared combat / turntable rig. Animation keys are seconds relative to
// contact. The zero key always coincides with BaySim's strike, even at max speed.
(() => {
  'use strict';
  const {PI,cos,sin,max,min,sqrt,hypot,abs}=Math;
  const {move:M,scale:S,X,Y,Z,mat:A,pos:P,link}=BayPose;
  const clamp=n=>max(0,min(1,n)),smooth=n=>n*n*(3-2*n);
  const blend=(a,b,t)=>a+(b-a)*t;
  // time, spine twist, forward bend, step, hip height, grip XYZ,
  // weapon yaw relative to forward, elevation, roll, chin.
  const rest=[0,0,0,0,0,-8,50,41,1.00,.235,-.04,0];
  const keyframes={
    hammer:[
      // Load on the back foot. The pelvis unwinds a beat before the shell
      // sweeps across waist height. The backhand starts on this same side.
      [[-.061,-1.1,-.24,-14,-12,-36,64,17,-1.58,.51,-.58,-.1],
       [-.039,-.63,-.10,-4,-8,-32,67,27,-1.46,.38,-.59,-.05],
       [-.017,-.08,.12,11,-4,-17,63,41,-.87,.19,-.25,.02],
       [0,.32,.35,21,-8,-1,60,45,.02,.055,.09,.1],
       [.052,1.02,.44,23,-12,30,59,36,1.36,.076,.52,.22],
       [.103,1.09,.33,18,-10,36,57,27,1.75,.078,.68,.19],
       [.168,.84,.22,12,-6,29,55,30,1.55,.15,.51,.07],
       [.233,.54,.17,6,-7,23,54,31,1.31,.09,.35,.04]],
      // A wide scoop. The hips rise out of the crouch, then the wrists
      // roll over the top of the arc with the hammer still clear of the face.
      [[-.061,.91,.37,-7,-15,33,50,26,1.63,.18,.48,.17],
       [-.034,.52,.47,1,-14,25,51,39,1.23,.11,.18,.18],
       [0,-.31,.19,16,-7,-2,50,48,.01,.165,-.21,.07],
       [.047,-.82,-.2,20,-1,-15,65,50,-.17,.92,.19,-.21],
       [.098,-.91,-.32,17,0,-23,79,59,-.45,1.25,.57,-.37],
       [.152,-.72,-.24,11,-4,-23,76,58,-.35,1.17,.67,-.34],
       [.208,-.47,-.14,5,-8,-21,70,48,-.24,1.03,.38,-.23]],
      // Spring, suspend, then drop in two stages. On contact the tool
      // stays planted while the chest and knees take the remaining load.
      [[-.147,-.42,.19,-10,-15,-20,60,43,-.25,.98,.36,.05],
       [-.113,-.58,-.15,-6,39,-27,78,59,-.56,1.25,.27,-.18],
       [-.08,-.72,-.38,3,67,-29,85,65,-.49,1.48,.47,-.31],
       [-.055,-.53,-.27,10,59,-23,86,64,-.44,1.45,.42,-.26],
       [-.027,-.07,.26,17,26,-14,68,55,-.15,1.02,.1,.01],
       [0,.28,.6,23,-15,-3,44,52,.03,.19,.02,.17],
       [.044,.42,.79,25,-17,2,45,54,.066,.19,.16,.4],
       [.106,.34,.65,22,-16,2,44,52,.076,.19,.13,.35],
       [.168,.19,.45,18,-13,0,42,51,.085,.21,.085,.22],
       [.223,.05,.18,6,-6,-7,49,41,.12,.26,-.03,.04]]
    ],
    spear:[
      // Short jab, sharp withdrawal. A second hip turn loads the reverse cut.
      [[-.044,-.62,-.14,-14,-7,-30,44,7,.24,.15,-.48,-.08],
       [0,.39,.49,28,-11,-1,60,56,.026,.065,.19,.1],
       [.034,.43,.52,30,-12,1,59,57,.04,.071,.31,.12],
       [.101,-.33,.02,4,-8,-14,53,29,.18,.11,.55,-.07],
       [.153,-.26,.06,3,-5,-12,52,34,.36,.13,.58,-.07]],
      [[-.068,.95,.08,-10,-10,31,62,23,1.76,.21,.72,.02],
       [-.036,.64,.14,-1,-6,23,60,34,1.54,.17,.54,.04],
       [0,-.1,.33,13,-9,-2,59,47,-.01,.039,.16,.11],
       [.072,-.98,.32,16,-12,-37,53,10,-1.84,.08,-.36,.03],
       [.14,-.78,.25,9,-7,-34,47,15,-1.48,.17,-.6,-.02],
       [.211,-.53,.18,0,-8,-27,47,19,-.23,.18,-.41,.02]],
      // Step through, twisting the haft as the three tips fan out. Unlike
      // the first jab the full extension lasts through the wrist rotation.
      [[-.053,-.8,-.17,-16,-13,-28,48,5,.35,.14,-.77,-.08],
       [-.027,-.37,.19,7,5,-21,48,18,.24,.11,-.36,.03],
       [0,.49,.54,36,-9,-3,57,59,.01,.08,.07,.13],
       [.057,.58,.61,34,-13,-4,55,57,.02,.11,1.24,.19],
       [.115,.32,.42,25,-11,-12,54,51,.12,.14,2.13,.11],
       [.184,-.12,.11,5,-5,-17,53,35,.35,.37,.82,-.04]]
    ],
    cannon:[
      [[-.034,-.32,.18,-3,-7,-17,43,33,.22,-.03,-.16,.12],
       [0,-.07,.23,8,-8,-9,45,43,.011,.014,.01,.1],
       [.033,-.41,-.16,-8,-1,-20,51,32,.14,.32,.25,-.16],
       [.087,-.34,-.04,-5,-4,-17,46,35,.1,.2,.21,-.07],
       [.149,-.05,.13,0,-7,-7,43,39,.1,.03,-.07,.11]],
      // The twin shot bucks out toward the off shoulder.
      [[-.047,.41,.19,2,-9,11,46,36,.24,.06,-.48,.07],
       [0,.16,.24,7,-8,4,47,42,-.046,.012,-.28,.14],
       [.044,.59,-.23,-13,2,24,52,33,.47,.41,-.75,-.2],
       [.104,.37,-.07,-10,-4,16,49,37,.36,.23,-.57,-.12],
       [.179,-.01,.21,0,-8,-4,45,40,.15,.02,.05,.09]],
      // Lean into the pressure before the third shot. Muzzle kicks first,
      // then shoulders, then both heels. Keep the landing separate.
      [[-.072,-.42,.18,-4,-5,-20,49,34,.34,.21,.48,.1],
       [-.036,-.24,.27,2,-14,-15,46,39,.14,.06,.24,.17],
       [0,.03,.31,11,-11,-8,48,45,.018,.03,.029,.16],
       [.031,-.29,-.17,-8,1,-18,50,34,.14,.52,.28,-.17],
       [.066,-.53,-.44,-21,10,-21,52,35,.16,.65,.47,-.32],
       [.116,-.45,-.21,-18,2,-18,54,38,.11,.49,.31,-.2],
       [.176,-.17,.21,-8,-11,-13,46,40,.12,.07,.09,.12],
       [.218,-.12,.13,-4,-5,-12,45,41,.16,.05,-.02,.06]]
    ]
  };
  // The hips commit first. At zero the scallop meets the falling iron.
  // The shaft punches into the wrists before the arms complete the arc.
  const turnAnchor=[
    [-.078,-.61,.27,-8,-12,-29,53,35,-.62,.18,-.63,.10],
    [-.052,-.94,.40,-19,-19,-37,51,24,-1.18,.23,-1.17,.14],
    [-.029,-.45,.37,-8,-15,-31,50,43,-.91,.20,-.91,.06],
    [-.012,.04,.25,9,-10,-16,61,44,-.46,.28,-.57,-.03],
    [0,.49,.21,21,-4,0,66,47,0,.45,-.1,-.06],
    [.013,.54,.22,21,-5,1,66,46,.01,.45,-.04,-.08],
    [.054,.28,.11,1,-14,-2,62,29,.13,.41,.16,.04],
    [.095,.66,-.12,13,-7,14,70,41,.42,.84,.34,-.12],
    [.147,.81,-.28,17,-2,22,79,45,.64,1.11,.36,-.27],
    [.186,.68,-.22,11,-4,22,74,43,.72,.98,.32,-.17],
    [.245,.26,.12,5,-9,5,62,46,.39,.56,.04,-.01]
  ];
  // Ready poses hold part of the next windup between consecutive swings.
  const guards={
    hammer:[
      [0,.42,.21,5,-8,19,52,35,1.18,.12,.29,.09],
      [0,-.35,-.08,1,-7,-20,66,46,-.21,.92,.29,-.18],
      [0,-.42,.17,-5,-8,-23,52,24,-.84,.25,-.28,.03]
    ],
    spear:[
      [0,.29,.13,1,-6,15,55,36,.86,.15,.41,.07],
      [0,-.51,.07,-6,-7,-25,46,18,.16,.15,-.44,.04],
      [0,-.36,.14,-3,-7,-18,46,26,.31,.22,.08,.03]
    ],
    cannon:[
      [0,.27,.16,2,-5,8,47,40,.18,.09,-.24,.05],
      [0,-.27,.14,-1,-8,-16,47,37,.21,.25,.27,.09],
      [0,-.14,.07,-3,-5,-12,46,37,.29,.16,-.09,.02]
    ]
  };
  // K fires immediately. Keep the spear extended through the entire drive.
  const specials={
    spear:[
      [0,.32,.54,26,-9,-4,54,56,0,.062,.1,.04],
      [.05,.46,.68,30,-14,-4,56,58,.01,.083,.55,.14],
      [.159,.27,.57,29,-11,-7,54,57,.01,.068,1.15,.09],
      [.208,-.39,.19,-8,-12,-21,48,24,.13,.31,.43,.14]
    ],
    cannon:[
      [0,.17,.25,11,-9,-6,46,43,.01,.023,-.06,.07],
      [.042,-.48,-.4,-18,5,-22,51,34,.15,.57,.62,-.29],
      [.101,-.58,-.28,-21,5,-22,57,37,-.03,.83,.84,-.32],
      [.179,-.26,.21,-9,-11,-16,47,36,.06,.28,.29,.13],
      [.229,.09,.11,1,-5,-8,46,42,.28,.14,-.14,.06]
    ]
  };
  // Match velocities on either side of a key, including the impact key.
  // A reversal or a held pose has zero tangent to avoid overshooting a grip.
  function slope(a,b,c,k){
    if(!a||!c)return 0;
    const l=b[0]-a[0],r=c[0]-b[0];
    const incoming=(b[k]-a[k])/l,outgoing=(c[k]-b[k])/r;
    if(incoming*outgoing<=0)return 0;
    return 3*(l+r)/((2*r+l)/incoming+(r+2*l)/outgoing)
  }
  function cubic(a,b,da,db,u){
    return blend(a,b,smooth(u))+u*(1-u)*((1-u)*da-u*db)
  }
  // Keep anticipation, contact and the first 45 ms of follow-through in
  // real time. Speed ranks shorten only the remaining return to rest.
  // Leave one fixed step at rest before the earliest possible next swing.
  function elapsed(s){
    const hit=s.t-s.windup;
    if(s.special||!s.interval||hit<=.045)return hit;
    const recovery=max(.12,s.interval-s.windup-1/120);
    if(recovery>=.3)return hit;
    const u=clamp((hit-.045)/(recovery-.045));
    return hit+(.3-recovery)*smooth(u)
  }
  function sample(weapon,s,t,run,charge,dash,brace,ready){
    const idle=rest.slice();
    if(weapon==='hammer'){
      // Carry the shell a little forward, leaving room to wind back
      // without whipping the head through a full semicircle in 50 ms.
      idle[1]=-.16;idle[5]=-11;idle[6]=53;idle[8]=.55;idle[10]=-.13
    }
    if(weapon==='cannon'){idle[6]=43;idle[7]=46;idle[8]=.79;idle[9]=.015}
    if(weapon==='spear'){idle[6]=51;idle[8]=.93;idle[9]=.17}
    if(ready?.level){
      const guard=guards[weapon][ready.combo-1];
      for(let k=1;k<idle.length;k++)idle[k]=blend(idle[k],guard[k],ready.level)
    }
    idle[6]+=sin(t*3.4)*1.5;
    idle[9]+=sin(t*3.4+.5)*.035;
    idle[2]+=run*.17;idle[8]-=run*.21;
    if(brace>0){
      const wind=[0,-.35,.28,0,-9,-15,45,30,.96,.53,-.27,.23+sin(t*40)*max(0,charge)*.02];
      idle.forEach((v,k)=>idle[k]=blend(v,wind[k],brace))
    }
    if(dash>0){
      const burst=[0,-.44,.55,15,-9,-25,42,14,-1.84,-.04,-.46,.06];
      idle.forEach((v,k)=>idle[k]=blend(v,burst[k],dash))
    }
    if(!s)return idle;
    const hit=elapsed(s);
    if(s.special&&weapon==='hammer'){
      const u=clamp(s.t/.3),arc=smooth(clamp(u/.24))*smooth(clamp((1-u)/.32));
      const spin=[0,.72*cos(PI*u),.26+.13*sin(PI*u),0,-8-7*cos(2*PI*u),
        -14+24*u,61,46+11*sin(PI*u),.49-.92*u,.17+.09*cos(PI*u),.63,.12];
      return idle.map((v,k)=>blend(v,spin[k],arc))
    }
    const keys=s.bat?turnAnchor:s.special?specials[weapon]:keyframes[weapon][s.combo-1];
    const end=.3;
    const seq=[[min(-s.windup,keys[0][0]-.005),...idle.slice(1)],...keys,[end,...idle.slice(1)]];
    for(let i=1;i<seq.length;i++){
      if(hit>seq[i][0])continue;
      const a=seq[i-1],b=seq[i],f=clamp((hit-a[0])/(b[0]-a[0]));
      const span=b[0]-a[0];
      return a.map((v,j)=>cubic(v,b[j],span*slope(seq[i-2],a,b,j),span*slope(a,b,seq[i+1],j),f))
    }
    return idle
  }
  function pose(weapon,s,t,run,charge,burst,brace,aim,ready){
    const hit=s?elapsed(s):1;
    const onset=s?.windup?smooth(clamp(s.t/min(.052,s.windup))):1;
    const impact=s?onset*clamp(1-abs(hit-.025)/.119):0;
    const exert=s?smooth(clamp(s.t/.051))*smooth(clamp((.3-hit)/.1)):0;
    const keys=sample(weapon,s,t,run,charge,burst,brace,ready);
    if(weapon==='cannon'&&s)keys[7]+=8*(s.special?clamp((.3-hit)/.1):exert);
    if(weapon==='spear'&&s&&s.combo!==2)keys[5]-=9*impact;
    if(s?.bat){
      // Roll the fan flat to clear the ground when facing the camera.
      const aimY=sin(s.angle);
      const contact=smooth(clamp((hit+.052)/.052))*smooth(clamp((.089-hit)/.073));
      const up=max(0,-aimY)*contact,down=max(0,aimY)*contact;
      keys[4]+=23*up-10*down;
      keys[6]+=13*up-17*down;
      keys[9]+=.41*up-.61*down;
      keys[10]+=.54*up-1.06*down;
      keys[11]+=-.09*up+.11*down;
      keys[7]+=7*up;
      const plant=smooth(clamp((hit+.093)/.067))*smooth(clamp((.23-hit)/.079));
      const recoil=smooth(clamp(hit/.047))*smooth(clamp((.162-hit)/.114));
      return {keys,impact,exert,hit,plant,recoil};
    }
    const tilt=aim*onset*clamp(1-abs(hit)/.16);
    keys[9]+=tilt;
    if(weapon==='spear'){
      // Pivot the haft below the jaw when looking up or down the island.
      // A fixed shoulder pivot used to send the butt through the cheek.
      const down=max(0,-tilt),up=max(0,tilt);
      keys[6]-=4+30*down+24*up;
      keys[9]+=.32*down-.57*up
    }else if(weapon==='hammer'&&s&&!s.special){
      if(s.combo===1)keys[6]-=6*exert;
      if(s.combo===3&&tilt>0)keys[9]-=tilt*clamp(-hit/.05);
      // Downward aim can otherwise bury the hammer in the ground. Keep
      // the neutral and running poses untouched at both ends of a swing.
      const clearance=(35-keys[6]-keys[4]-3)/84;
      keys[9]=max(aim<0?clearance*exert-.1*(1-exert):-.1,keys[9]);
      if(s.combo===3)keys[9]=max(.12*exert-.1*(1-exert),keys[9])
    }
    // Compress into the target after hit stop, never before contact. Only
    // the matching normal attack may carry a reaction. Whiffs follow through.
    const recoil=deflect(s);
    if(recoil){
      const hammer=weapon==='hammer',slam=hammer&&s.combo===3;
      // On contact, arrest a sweep at the wrist, but absorb a thrust
      // along the shaft. The front foot stays put throughout the recoil.
      const sweep=hammer?s.combo===1:s.combo===2;
      keys[1]+=recoil*(sweep?(hammer?-.19:.16):-.07);
      keys[2]-=recoil*(slam?.052:.128);
      keys[4]-=recoil*(slam?2:3);
      keys[7]-=recoil*(slam?6:hammer?8:16);
      if(sweep)keys[8]+=(hammer?-.46:.255)*recoil;
      else keys[9]+=(slam?.193:hammer?-.34:.093)*recoil;
      keys[10]+=(hammer?-.21:.17)*recoil;
      keys[11]+=.104*recoil;
    }
    // Root the standing fighter shortly before contact. On a running attack
    // the separate, distance-driven footfall keeps ownership of the feet.
    const plant=weapon==='hammer'&&s&&!s.special?
      smooth(clamp((hit+.093)/.08))*smooth(clamp((.208-hit)/.108)):0;
    return {keys,impact,exert,hit,plant,recoil}
  }
  function deflect(s){
    if(!s?.contact)return 0;
    const t=s.t-s.contact.time,{rebound,recover}=BayFeel.motion;
    return s.contact.power*smooth(clamp(t/rebound))*smooth(clamp((recover-t)/(recover-rebound)))
  }
  // Elbows and knees stay in a preferred plane as both paws track the grip.
  function bend(a,b,reach,pole){
    const v=b.map((n,i)=>n-a[i]),d=hypot(...v)||.1,n=v.map(x=>x/d);
    const dot=n[0]*pole[0]+n[1]*pole[1]+n[2]*pole[2];
    const perp=pole.map((x,i)=>x-dot*n[i]);
    const h=sqrt(max(5,reach*reach-d*d*.25))/(hypot(...perp)||1);
    return a.map((x,i)=>x+v[i]*.5+perp[i]*h)
  }
  globalThis.BayRig=(model,state)=>{
    const {t,yaw,weapon,form=0,swing:s,run=0,stride=0,charge=-1,dash=false}=state;
    const b=(id,transform)=>model.part(id,transform);
    const burst=state.dashBlend??Number(dash),brace=state.chargeBlend??Number(charge>=0);
    const hammer=weapon==='hammer';
    let {keys,hit,impact,exert,plant,recoil}=pose(weapon,s,t,run,charge,burst,brace,state.aimPitch||0,state.ready);
    const delayed=a=>sample(weapon,{...a,t:max(0,a.t-.047)},t-.047,run,charge,burst,brace,state.ready);
    const follow=s?delayed(s):null;
    // The regular attack has been advancing throughout K. Blend back to
    // that live pose, including the accessory lag, without replaying a hit.
    const attack=s?.special&&state.underlay;
    const catchGrip=hammer&&attack&&s.t<.064&&attack.t>=s.t;
    if(attack&&(s.t>.18||catchGrip)){
      // A hammer vortex can interrupt any beat, including the airborne
      // slam. Pick up the existing grip instead of jumping back to idle.
      const release=hammer?max(.18,s.t-attack.t):.18;
      const mix=smooth(clamp(catchGrip?1-s.t/.064:(s.t-release)/max(.0001,.3-release)));
      const next=pose(weapon,attack,t,run,charge,burst,brace,-.29*sin(attack.angle),state.ready);
      const prior=delayed(attack);
      for(let k=1;k<keys.length;k++){
        keys[k]=blend(keys[k],next.keys[k],mix);
        follow[k]=blend(follow[k],prior[k],mix)
      }
      impact=blend(impact,next.impact,mix);exert=blend(exert,next.exert,mix);
      plant=blend(plant,next.plant,mix);recoil=blend(recoil,next.recoil,mix)
    }
    const from=s?.bat&&s.previous;
    const bridge=from?smooth(clamp(1-s.t/.049)):0;
    if(bridge){
      const next=pose(weapon,from,t,run,charge,burst,brace,-.29*sin(from.angle),state.ready);
      const prior=delayed(from);
      for(let k=1;k<keys.length;k++){
        keys[k]=blend(keys[k],next.keys[k],bridge);
        follow[k]=blend(follow[k],prior[k],bridge)
      }
      impact=blend(impact,next.impact,bridge);
      plant=blend(plant,next.plant,bridge);exert=blend(exert,next.exert,bridge);
      recoil=blend(recoil,next.recoil,bridge)
    }
    let [_,twist,lean,step,lower,gx,gy,gz,sweep,pitch,roll,chin]=keys;
    const side=state.side||1;
    const hand=state.hand??side;
    twist*=hand;gx*=hand;sweep*=hand;roll*=hand;
    const air=max(0,lower),lift=max(0,-lower);
    // The swing foot rolls forward over a short arc. During the planted
    // phase its velocity cancels the hero's translation at normal run speed.
    const travel=run*(1-.7*burst),gait=travel*(1-.44*exert);
    const phase=stride/(2*PI),contact=.35;
    const bounce=gait*(2.9-3.5*cos(2*stride-1.87));
    const breathe=sin(t*3.4);
    const bodyY=52+lower+bounce+.98*breathe;
    const walkTilt=gait*sin(stride+.38)*.115,shift=2.65*gait*sin(stride+.79);
    const whirl=s?.special&&hammer?-smooth(clamp(s.t/.3))*2*PI*(s.dir||side):
      from?.special?-((smooth(clamp(from.t/.3))+.5)%1-.5)*2*PI*(from.dir||side)*bridge:0;
    const base=A(Y(yaw),M(0,0,step),Y(whirl));
    const body=A(base,M(shift,bodyY,0),Y(twist+walkTilt),X(lean),Z(walkTilt*.57-twist*.13));
    const motion=state.motion??yaw;
    // The map scrolls in screen pixels, but the renderer foreshortens Z.
    // Resolve the lost vertical distance along the camera's screen Y axis
    // (rather than stretching the leg along Z), then undo the torso's yaw.
    const tilt=state.tilt??.36,dx=sin(motion),dy=cos(motion);
    const missing=dy*(1-sin(tilt)),dz=dy+missing*sin(tilt),rise=-missing*cos(tilt);
    const along=dx*sin(yaw)+dz*cos(yaw),across=dx*cos(yaw)-dz*sin(yaw);
    for(const d of [-1,1]){
      const f=(phase+(d<0?.5:0))%1,u=clamp((f-contact)/(1-contact));
      const reach=28,pace=-2*reach*(1-contact)/contact;
      const leg=travel*(f<contact?reach*(1-2*f/contact):cubic(-reach,reach,pace,pace,u));
      const flex=sin(u*PI);
      // While moving, the body can lean into an attack independently of
      // a planted boot. Standing attacks keep their authored lunge.
      // In the jump the forward knee folds, the back leg trails behind.
      // Keep the toe roll off the planted phase even as the chest rebounds.
      const tuck=hammer?smooth(clamp(air/66)):0;
      const lead=d*hand;
      const forward=leg*along-step+d*6+(1-travel)*blend(
        step*.4+d*(lift*.53+step*.4),7+d*10,plant)+tuck*(lead*13-6);
      const lateral=d*(17+(1-travel)*blend(lift*.48,6,plant))+leg*across;
      const ground=10+flex*gait*(17-7*abs(dy))+leg*rise+
        air*(hammer?.97+lead*.12:d>0?.98:.69);
      const toe=gait*flex*cos(u*PI)*.91+(hammer?tuck*(.52-lead*.65):air*.009);
      const foot=A(base,M(lateral,ground,forward),Y(d*.16),X(toe));
      const hip=P(body,d*13,-14,0),heel=P(foot,0,2,-3);
      const knee=bend(hip,heel,16,P(Y(yaw),.48*d,0,1));
      b('link',link(hip,knee,12));b('joint',A(M(...knee),S(11)));
      b('link',link(knee,heel,10.8));b('boot',foot)
    }
    // Accessories follow the chest with a short delay, including after contact.
    // Fade delayed layers on the last key as well. Otherwise a loose
    // scarf can still pop when the swing expires after the grip has settled.
    const carry=hammer?smooth(clamp((.3-hit)/.054)):1;
    const lag=follow?(follow[1]*hand-twist)*carry:0;
    const nod=follow?(follow[2]-lean)*carry:0;
    const fall=follow?(follow[4]-lower)*.008*carry:0;
    b('tail',A(body,M(0,-13,-17),Y(.22*sin(t*3.4)+twist*.29+.52*lag+gait*.33*sin(stride-.82)),
      X(-.19+run*.29-lean*.68+.17*nod+.073*cos(t*4.8)+.09*gait*sin(2*stride-1.2))));
    b('body',body);
    for(const d of [-1,1]){
      const gale=state.storm?.86+.14*sin(t*5+1.2*d):0;
      b(state.storm?'streamer':'ribbon',A(body,M(0,21,-30),Y(d*(.26+gale*.11)+sin(t*4.7)*.21+twist*.27+.59*lag+.12*gait*sin(stride-d)),
        X(-.26+d*.17+.086*sin(t*4.4+d)+.14*gait*sin(stride*2+d*.5)+run*.37-lean*.7+.25*nod+fall+
          (hammer?(.16+.06*d)*recoil+.16*fall*d:0)+gale*(.19+.108*sin(t*7+d))),
        Z(.23*d+.32*lag+gale*.18*sin(t*8+d)),S(1,1,(d>0?.94:1.11)*(1+.16*abs(lag)+.23*gale))))
    }
    const neck=P(body,0,24,0);
    const head=A(M(...neck),Y(yaw+twist*(hammer?.18:.3)+whirl+(state.headTurn||0)+(hammer?.08*lag:0)),
      X(-.115+chin+walkTilt*.3+(hammer?.18:.089)*nod),Z(-.12*twist+.029*sin(t*2.5)-walkTilt*.39+.065*lag),M(0,36,4),S(.817,.88,.92));
    b('head',head);
    b('sprout',A(head,M(-5,70,4),Y(-.32),Z(.13*sin(t*3.6)+gait*.12*sin(stride*2-.85)-lean*.21+.21*nod-.22*lag),X(.46+.51*fall)));
    const blink=clamp(abs(((t+.41)%3.7)-1.36)*17);
    for(const d of [-1,1]){
      const squint=s&&weapon==='cannon'&&d<0?smooth(clamp(hit/.022))*smooth(clamp((.12-hit)/.059)):
        .17*impact+min(.35,.23*recoil);
      const eye=A(head,M(d*19.5,3.6,38.7),Y(d*.41),Z(d*(.10+.121*impact)));
      // Look into a turn, then focus on the contact. Gaze is in eye space
      // so it shares the eyelid's blink and never slips during the recoil.
      const lids=A(eye,S(1,max(.092,blink*(1-squint)),1));
      const glance=1.45*run*sin(motion-yaw)+.58*sin(1.9*t)*(1-run);
      b('eye',lids);
      b('iris',A(lids,M((1-impact)*glance-d*.8,-.31+.35*impact,0)));
      b('brow',A(eye,M(0,8.59+d*.87-impact*1.56,2.67),Z(d*(.18+.13*impact))));
    }
    if(impact>.15&&weapon!=='cannon')b('mouth',A(head,M(0,-19,49.7),X(.26),S(1,impact,1)));
    // Both evolved cannons have tall crests. Adjust the grip before solving
    // the arms so these and the puffer's spines clear the muzzle of the otter.
    if(weapon==='cannon'){gy-=4;gz+=(form?14:5)+run*6}
    const factor=1+(state.rangeRank||0)*.028;
    let gripY=gy+lower+bounce+3-.95*gait*sin(stride*2);
    if(hammer){
      // Solve for the lower edge of the actual fan. Downward aim should
      // pivot the wrists before the lip buries itself in the sand.
      const rim=(s?.bat?hypot(47*cos(roll),25*sin(roll)):47*abs(cos(pitch)*cos(roll)))-71*sin(pitch);
      gripY=max(gripY,rim*factor+.7)
    }
    const axis=A(base,M(gx+shift,gripY,gz),Y(sweep-PI/2+walkTilt*.58),Z(pitch),X(roll));
    b('arm:'+weapon+':'+form,A(axis,S(factor)));
    for(const d of [-1,1]){
      const root=P(body,d*23,12,3);
      const lead=(1+d*hand)*.5;
      const grip=blend(weapon==='spear'?-11:hammer?-7:-5,weapon==='cannon'?18:
        hammer?23+6*max(0,sin(pitch))-6*plant:20,lead);
      const palm=P(axis,grip,weapon==='cannon'?-6*lead:0,d*9*(1-abs(hand)));
      // Let the shoulder follow a long reach a little instead of stretching
      // both forearms from a fixed point deep inside the jacket.
      const span=hypot(palm[0]-root[0],palm[1]-root[1],palm[2]-root[2]);
      const slide=8*smooth(clamp((span-52)/31))/max(span,1);
      const shoulder=root.map((x,i)=>blend(x,palm[i],slide));
      const elbow=bend(shoulder,palm,24,P(Y(yaw+whirl),d*.5,-1.7,.25));
      b('joint',A(M(...shoulder),S(11.4)));
      b('link',link(shoulder,elbow,11.6));
      b('sleeve',link(shoulder,shoulder.map((v,i)=>blend(v,elbow[i],.57)),12.1));b('joint',A(M(...elbow),S(10.2)));
      b('link',link(elbow,palm,10.1));
      b('paw',A(M(...palm),Y(yaw+whirl+d*.6+(hammer?sweep*.53:0)),X(-.42-(hammer?pitch*.63:0))))
    }
    return {air,tip:P(axis,(weapon==='hammer'?84:weapon==='spear'?150:94)*factor,weapon==='cannon'?16:0,0)}
  };
  BayRig.elapsed=elapsed;
  BayRig.deflect=deflect;
})();
