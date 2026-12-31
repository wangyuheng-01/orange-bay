// An opt-in wager from two boats on one mooring. All geometry below is in
// world coordinates. The chart only observes these objects, never reveals them.
(() => {
  'use strict';
  const {sin,cos,hypot,round,PI,abs,max,min}=Math;
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const cfg=Object.freeze({radius:395,discover:505,miss:15,offer:4.5,reserve:13,rest:.36});
  const sea=Object.freeze([
    {bit:1,name:'悬锚',tip:'锚在半空顿了顿，影子却偏了。',task:'金圈里，海面格外平静。'},
    {bit:2,name:'横潮',tip:'浪头一回，水道也跟着转了。',task:'青色的水道里没有白沫。'},
    {bit:4,name:'折钳',tip:'沙上那道钳痕，拐了个急弯。',task:'红影划过，水下有东西。'}
  ].map(Object.freeze));
  function forecast(g){return sea.find(o=>o.bit===g.tides.surge)}
  const rng=(g,salt)=>BayRandom.stream('event',(g.seed^Math.imul(g.stage,0x361129)^salt)>>>0);
  function init(g){
    return {surge:sea[Math.floor(rng(g,0x751e5)()*3)].bit,boats:[],choice:0,active:null,
      result:'none',paid:0,cleared:0,pressed:false,notice:null}
  }
  function moor(g){
    const s=g.tides,p=g.player,roll=rng(g,0x512f010),pick=n=>Math.floor(roll()*n);
    const reserved=[g.letter,...g.letter.lamps,...g.props,...g.shrines,...g.camps,...g.regions.nodes,
      ...g.explore.sites,...g.explore.sites.map(o=>o.target),...g.traces.sites].filter(Boolean);
    // Keep a full playable ring inside the island. Randomize the rich boat's
    // risk band too. No dependence on whether somebody opened a menu.
    const danger=pick(2)+2;
    for(const hard of [false,true]){
      const band=hard?danger:1;
      const spots=[];
      for(let x=510;x<=g.width-480;x+=175)for(let y=510;y<=g.height-480;y+=175){
        const q={x:x+pick(55)-26,y:y+pick(55)-26};
        if(BayRegions.zone(q,g)!==band||distance(p,q)<(hard?1720:1120)||
           s.boats.some(o=>distance(q,o)<1550))continue;
        const d=min(...reserved.map(o=>distance(q,o)));
        if(d>=350)spots.push({...q,d})
      }
      const open=spots.filter(o=>o.d>=(hard?535:395));
      const pool=open.length?open:spots;
      const {x,y}=pool[pick(pool.length)];
      const heal=hard?0:22+pick(3)*5,reward=hard?(band===2?15:19)+pick(3):5+pick(3);
      s.boats.push({x,y,r:142,boat:true,id:hard?802:801,name:hard?'探潮舟':'避风舟',hard,band,heal,
        keep:hard?band+7:0,reward,seen:false,done:false,
        desc:hard?'水下的网绳绷得笔直。':'舱里放着药和一袋贝壳。'})
    }
  }
  function blocked(g){
    if(g.time+cfg.reserve>=g.bossAt)return '风暴就要到了，这时候下网，怕是收不回来了。';
    if(g.hunt.active||g.explore.active||g.regions.trial||g.captains?.active||
       g.encounter?.hostile||g.front.tell||g.letter.order||g.player.charging||
       g.enemies.some(e=>e.hp>0&&e.aggro))return '腾不出手拉网。等身边安静些，再来试试吧。';
    return ''
  }
  function nearby(g){
    if(g.trial||g.tides.choice||g.state!=='play'||g.hunt.active||g.explore.active||g.regions.trial)return;
    return g.tides.boats.find(o=>distance(o,g.player)<=o.r)
  }
  function note(g,o,text,tone){
    g.tides.notice={at:g.time,text,tone};
    g.emit('mooring',o,{tone})
  }
  function finish(g,result){
    const s=g.tides,b=s.boats[1],ok=result==='bank'||result==='deep';
    s.active=null;s.result=result;
    if(ok){
      s.paid=result==='bank'?b.keep:b.reward;
      g.coins+=s.paid;
      BayIntel.learn(g,{...b,lesson:s.surge});
      note(g,b,(result==='bank'?'绳头一紧，满网的贝壳到了岸边。':'这一网真沉！贝壳滚了一甲板。')+'  ·  +'+s.paid+' 贝壳','won')
    }else{
      note(g,b,result==='miss'?(s.pressed?'一个浪头掀翻了网，刚捞到的贝壳也漏光了。':({1:'浪落下来时，金圈里连个水花都没有。',2:'浪把网冲开了。回头一看，那条青色水道早就换了方向。',4:'水下的大钳擦过红影，钩破了网。'})[s.surge]):'你一走远，绳头就从手里滑了出去。','fail');
      if(result==='miss')g.hurt(cfg.miss,{x:b.x,y:b.y,omen:b.name,move:forecast(g).name})
    }
  }
  function interact(g,b){
    const s=g.tides;
    if(nearby(g)!==b)return false;
    if(b.hard&&blocked(g)){note(g,b,blocked(g),'fail');return false}
    s.choice=b.id;s.departed=g.time;
    for(const boat of s.boats)boat.done=true;
    if(!b.hard){
      s.paid=b.reward;s.result='rest';g.coins+=s.paid;
      const hp=g.player.hp;g.heal(b.heal);
      note(g,b,'舱里的布袋装着贝壳。  +'+b.reward+' 贝壳'+(g.player.hp>hp?'   ·   回复 '+(g.player.hp-hp)+' 生命':''),'won')
    }else{
      s.result='fishing';
      s.active={phase:'rest',left:.45,mark:null};
      s.notice=null;
      g.emit('mooring',b,{tone:'start'})
    }
    return true
  }
  // Markers commit at the start of each beat. No homing after a tell.
  // Re-aiming from the actual position rewards a deliberate return to centre.
  function mark(g){
    const s=g.tides,b=s.boats[1],i=s.cleared,p=g.player;
    const roll=rng(g,0x461f0a+i*7919);
    const a=s.active,deep=i>1;
    let angle=roll()*PI*2;
    const m={x:b.x,y:b.y,angle,bit:s.surge,r:0,axis:'',safe:null};
    const d=deep?202:179;
    if(s.surge===1){
      if(distance(b,p)>116)angle=Math.atan2(b.y-p.y,b.x-p.x)+(roll()-.5)*1.7;
      m.x=p.x+cos(angle)*d;m.y=p.y+sin(angle)*d;
      m.r=deep?89:105;m.safe={x:m.x,y:m.y}
    }else if(s.surge===2){
      m.axis=i%2?'y':'x';
      const k=m.axis;
      m[k]=p[k]+(abs(p[k]-b[k])>45?Math.sign(b[k]-p[k]):roll()<.5?-1:1)*d;
      m.r=deep?76:91;m.safe={x:m.x,y:m.y}
    }else{
      // A line through the player, locked at an oblique crossing angle.
      m.x=p.x;m.y=p.y;m.r=deep?122:104;
      const nx=-sin(angle),ny=cos(angle),k=(p.x-b.x)*nx+(p.y-b.y)*ny>0?-1:1;
      m.safe={x:p.x+nx*d*k,y:p.y+ny*d*k}
    }
    a.mark=m;a.phase='tell';a.left=a.total=(deep?1.03:1.42)+(s.surge===1?roll()*.34:0);
    g.emit('mooring',b,{tone:'warn'})
  }
  function safe(m,p){
    if(m.bit===1)return distance(m,p)<=m.r;
    if(m.bit===2)return abs(p[m.axis]-m[m.axis])<=m.r;
    return abs((p.y-m.y)*cos(m.angle)-(p.x-m.x)*sin(m.angle))>m.r
  }
  function step(g,dt,pressed){
    const s=g.tides,p=g.player,b=s.boats[1],a=s.active;
    if(!s.choice){
      for(const o of s.boats)if(!o.seen&&distance(p,o)<=cfg.discover){
        o.seen=true;g.emit('mooring',o,{tone:'find'})
      }
    }
    if(!a)return;
    if(distance(p,b)>cfg.radius||g.time>=g.bossAt-.05)return finish(g,'left');
    a.left=max(0,a.left-dt);
    if(a.phase==='offer'){
      if(pressed&&a.left<cfg.offer-.22){
        s.pressed=true;a.phase='rest';a.left=.42;g.emit('mooring',b,{tone:'start'})
      }else if(!a.left)finish(g,'bank');
      return
    }
    if(a.left)return;
    if(a.phase==='rest')return mark(g);
    if(!safe(a.mark,p))return finish(g,'miss');
    a.mark=null;s.cleared++;
    if(s.cleared===4)return finish(g,'deep');
    a.phase=s.cleared===2?'offer':'rest';
    a.left=a.phase==='offer'?cfg.offer:cfg.rest;
    g.emit('mooring',b,{tone:'clear'})
  }
  function metrics(g){
    const s=g.tides;
    return {surge:s.surge,boats:s.boats.map(b=>[b.x,b.y,b.reward,b.seen]),choice:s.choice,
      result:s.result,paid:s.paid,cleared:s.cleared,pressed:s.pressed}
  }
  globalThis.BayTides=Object.freeze({cfg,init,forecast,moor,nearby,blocked,interact,step,safe,metrics});
})();
