(() => {
  'use strict';
  const screen=document.getElementById('bay'), load=document.getElementById('load');
  const c=screen.getContext('2d',{alpha:false});
  const {get,set}=BayProfile;
  const images={},duel=!!globalThis.BAY_TRIAL,crossing=!!globalThis.BAY_CROSSING;
  const controls=new BayControls();
  const tick=BayTiming.step;
  const a={
    pages:get('v129.pages'),mode:'menu',t:0,age:0,mouse:null,muted:get('mute'),auto:get('v2.auto'),
    best:get('best'),touch:matchMedia('(pointer: coarse)').matches,
    toast:'',toastTime:0,starNotice:'',acc:0,game:null,paint:null,ui:null,log:null,
    get signalProgress(){return controls.signalProgress},
    get held(){return controls.holdingAttack},
    get stick(){return controls.stick}
  };
  const survey=!!globalThis.BAY_SURVEY;
  if(survey)a.book=BayFolio.open();
  const saved=get('v3.build');
  a.loadout={
    weapon:BayWeapons.ids.includes(saved.weapon)?saved.weapon:'hammer',
    move:typeof saved.move==='string'&&Object.hasOwn(BayDeck.moves,saved.move)?saved.move:'dash',
    skill:typeof saved.skill==='string'&&Object.hasOwn(BayDeck.skills,saved.skill)?saved.skill:'orange',
    stage:saved.stage===2?2:1,islet:survey&&saved.islet===true&&saved.stage===1,freeSail:false,expedition:true
  };
  if(crossing){a.loadout.crossing=true;a.auto=false;a.port=BayHarbor.open();a.pages=a.port.data.pages}
  if(duel){
    a.auto=false;
    a.loadout={weapon:'hammer',move:'dash',skill:'orange',stage:1,trial:true,reversal:true}
  }
  // Diagnostic snapshots contain battle inputs, never raw keys or user data.
  // They live in memory for this run only, with no persistence or upload.
  globalThis.BayDiagnostics=Object.freeze({capture:()=>a.log?.finish()??null});
  function mode(name){
    if(a.mode==='intro')BayCurtain.end(a);
    a.previous=a.mode;controls.change(a.mode,name);
    a.mode=name;a.age=0;a.acc=0;
    a.ui.buttons=[];screen.dataset.scene=name;
    SFX.ambience(name==='play'?(a.game.trial?1:a.game.stage):0);
    if(name==='intro')BayCurtain.start(a);
    if(name==='menu'){
      if(a.game){a.paint.reset();a.paint.model.tiles?.clear()}
      a.log=null;a.game=null;a.studio=null;a.ui.meter=null
    }
    if(name==='finish'){
      SFX.cancelCharge();
      if(a.game.beacon||a.game.survey)a.receipt=BayHarbor.settle(a.port,a.game,a.game.state);
      if(a.game.odyssey&&a.game.state==='win'){
        a.pages|=get('v129.pages')|(1<<(a.game.stage-1))|(a.port?.data.pages||0);
        a.pagesLocal=set('v129.pages',a.pages)
      }
    }
  }
  function say(s,d=1.65){a.toast=s;a.toastTime=d}
  function start(weapon,practice=false){
    const {move,skill,stage}=a.loadout;
    if(!duel&&!practice)set('v3.build',{weapon,move,skill,stage,...(a.loadout.islet?{islet:true}:{})});
    a.starNotice='';a.pin=null;
    a.receipt=null;a.landingHint=null;a.showSupplies=false;
    if(a.port)BayHarbor.sync(a.port);
    a.game=new BaySim(undefined,weapon,practice?{trial:true,reversal:true}:{...a.loadout,harbor:a.port?.data,survey,roam:survey,intel:survey,tides:survey,pages:a.port?.data.pages||0});
    a.log=BayReplay.begin(a.game);
    a.paint.reset(a.game);a.ui.lastCd=a.ui.readyAt=null;mode('play');
    if(crossing||duel)a.ui.resetDuel();
    if(a.game.trial)return;
    if(a.game.survey){
      a.book.next=0;a.book.index=0;a.book.notes=false;a.toastTime=0;
      if(a.book.off||a.book.seen&1){
        a.landingHint=a.game.islet?'枫灯汊    ·    枫叶漂得真快。走进浅水里，脚步也轻了。     '+(a.touch?'点海图':'按 N')+' 查路线':a.game.tides?BayTides.forecast(a.game).tip+'   '+(a.touch?'点海图':'按 N')+' 看看船在哪里。':a.game.beacon?'沿岸找找沙地上的痕迹。'+(a.touch?'暂停可调视野。':'按 C 或滚轮调视野。'):'贝壳带回港口，下一次出海前再添置装备。';
        say(a.landingHint,3.6)
      }
      return
    }
    if(a.game.odyssey)return say('追查橘灯号    ·    盾标守卫受伤才反击    ·    '+(a.touch?'点贝壳':'按 Q')+'整备与暂存升级',3.1);
    if(a.game.crossing)return say('金弧是巡逻兵的视线。岸上的守卫只管自己的地盘，除非挨了打。',3.1);
    say(a.game.expedition?(a.touch?'点小地图，标记沿途宝物':'按 N 查海图，标记沿途宝物'):a.game.freeSail?'自由航行   ·   挑战盾标守卫，点亮潮星加速升级':
      a.touch?'左手移动 · 右手出招':a.auto?'自动攻击已开启':'E 挑战盾标守卫   ·   两分钟后迎战首领',1.9);
  }
  function stats(){
    if(a.mode==='stats')mode(a.returnMode);
    else if(['play','level','pause'].includes(a.mode)){
      a.returnMode=a.mode;a.ui.sheet=0;mode('stats')
    }
  }
  function chart(){
    if(a.mode==='chart')mode(a.chartBack);
    else if(a.game?.regions&&!a.game.trial&&['play','pause','level'].includes(a.mode)){
      a.chartBack=a.mode;mode('chart')
    }
  }
  function pause(){
    if(a.mode==='harbor')return click('harbor');
    if(a.mode==='journal')return mode('loadout');
    if(a.mode==='provision')return mode('play');
    if(a.mode==='chart')return chart();
    if(a.mode==='stats')return stats();
    if(a.mode==='leave')return mode('pause');
    if(a.mode==='loadout'||a.mode==='studio')return mode('armory');
    if(a.mode==='play')mode('pause');
    else if(a.mode==='pause')mode('play');
    else if(['help','armory','win','lose'].includes(a.mode))mode('menu');
  }
  function toggleFull(){
    const el=document.documentElement;
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{});
    else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen()
  }
  function choose(i){
    const g=a.game;
    if(a.mode!=='level'||a.age<.235||!g.choices[i])return;
    const card=g.choices[i],prior=BayBuilds.list(g).filter(b=>b.active);
    if(g.choose(i)){
      a.log.choose(i);
      const form=BayWeapons.attune(card.id);
      const changed=form&&form!==a.paint.gear.form;
      if(form)a.paint.gear.form=form;
      SFX.play(changed?'forge':'choose');
      mode('play');
      const message=changed?'武器变为'+BayWeapons.forms[form]+'形态   ·   '+card.title:card.title+'  ·  '+card.desc;
      const unlock=BayBuilds.list(g).find(b=>b.active&&!prior.some(p=>p.id===b.id));
      const advance=BayBuilds.list(g).find(b=>b.advanced&&!prior.some(p=>p.id===b.id&&p.advanced));
      if(unlock)say('联动 · '+unlock.title+'   '+unlock.desc,3);
      else if(advance)say('进阶 · '+advance.title+'   '+advance.bonus,2.8);
      else say(message,1.8);
      a.paint.effect('ring',g.player,.48,{r:156,col:form===1?'#57eafa':'#fff292'});
      a.paint.burst(g.player,14,['#fff37e','#fff','#63e1fa'],330)
    }
  }
  function click(id){
    if(!id)return;
    a.ui.confirm(id);
    if(survey&&BayFolio.act(a,id,mode))return;
    if(a.mode==='intro'){
      if(id==='skip'){mode('menu');return}
      if(id==='hold-film')return BayCurtain.pause(a);
      if(id==='film-audio'||id==='sound'){
        if(id==='sound'||!a.wasLocked||a.muted){
          a.muted=!a.muted;SFX.setMuted(a.muted);set('mute',a.muted)
        }
        SFX.play('click',.48)
      }
      return
    }
    if(id==='replay-film'&&a.mode==='menu'&&crossing)return mode('intro');
    if((duel||crossing&&a.mode==='pause')&&id==='slow'){
      a.paint.slow=!a.paint.slow;set('v124.slow',a.paint.slow);SFX.play('click');return
    }
    if(crossing&&id==='practice')return start('hammer',true);
    if(duel&&id==='start')return start('hammer');
    if((duel||a.game?.trial&&!a.game.crossing)&&id==='home'){SFX.cancelCharge();return mode('menu')}
    if(id==='harbor'){
      if(!a.port)return;
      if(a.mode==='harbor'){
        if(a.restore){a.restore=null;return}
        mode(a.harborBack)
      }else if(a.mode==='armory'||a.mode==='loadout'&&(survey||a.loadout.crossing)||['win','lose'].includes(a.mode)&&(a.game?.beacon||a.game?.survey)){
        a.harborBack=a.mode;BayPort.enter(a);mode('harbor')
      }else return;
      SFX.play('click');return
    }
    if(a.mode==='harbor')return BayPort.act(a,id);
    if(id==='journal'){
      if(a.mode==='journal')mode('loadout');
      else if(a.mode==='loadout'&&a.loadout.crossing)mode('journal');
      else return;
      SFX.play('click');return
    }
    if(a.mode==='journal'&&/^page-[12]$/.test(id)){
      a.loadout.islet=false;a.loadout.stage=+id.slice(-1);SFX.play('choose',.6);return
    }
    if(id==='provision'){
      if(a.mode==='provision')mode('play');
      else if(a.mode==='play'&&a.game.odyssey&&!a.game.trial){a.order=null;mode('provision')}
      else return;
      SFX.play('click');return
    }
    if(a.mode==='provision'){
      const g=a.game;
      if(id==='arm'||id==='art'){
        if(!g.provision.paid){a.order=id;SFX.play('choose',.6)}
        return
      }
      const op=id==='buy'?a.order:id;
      if(!g.provide(op))return;
      a.log.provision(op);
      if(op==='claim'){
        a.order=null;
        for(const e of g.events)a.paint.event(e,g);
        g.events.length=0;mode(g.state)
      }else if(op!=='hold'){
        const form=BayWeapons.attune(op==='arm'?'forge':g.skill);
        if(form)a.paint.gear.form=form;
        a.order=null;SFX.play('forge')
      }else SFX.play('click');
      return
    }
    if(id.startsWith('equip')){
      if(a.mode==='armory'){SFX.play('forge');a.loadout.weapon=BayWeapons.ids[+id.slice(-1)];mode('loadout')}
      return;
    }
    if(id.startsWith('choice')){choose(+id.slice(-1));return}
    if(id==='chart'||id==='chart-key'){chart();SFX.play('click');return}
    if(a.mode==='chart'&&id==='supplies'&&a.game.tides){
      a.showSupplies=!a.showSupplies;SFX.play('choose',.6);return
    }
    if(a.mode==='chart'&&BayChart.act?.(a,id))return;
    if(a.mode==='chart'&&id.startsWith('pin-')){
      a.pin=Number(id.slice(4))||null;
      SFX.play('choose',.6);return
    }
    if(a.mode==='loadout'&&['sail-crossing','sail-expedition','sail-timed','sail-free'].includes(id)){
      a.loadout.crossing=id==='sail-crossing';
      if(!a.loadout.crossing)a.loadout.islet=false;
      a.loadout.expedition=a.loadout.crossing||id==='sail-expedition';
      a.loadout.freeSail=id==='sail-free';
      SFX.play('choose',.55);return
    }
    if(a.mode==='loadout'&&/^(move|skill|stage)-/.test(id)){
      const [key,value]=id.split('-');
      if(key==='stage'){
        if(value==='3'&&!(survey&&a.loadout.crossing))return;
        a.loadout.islet=value==='3';a.loadout.stage=value==='2'?2:1
      }else a.loadout[key]=value;
      SFX.play('choose',.55);return
    }
    if(a.mode==='studio'&&/^(demo[012]|form[012]|slow|try)$/.test(id)){
      a.studio.command(id);SFX.play('click');return
    }
    switch(id){
      case 'studio':a.studio=new BayStudio(a.loadout.weapon);mode('studio');break;
      case 'take':a.loadout.weapon=a.studio.weapon;mode('loadout');break;
      case 'model':
        if(a.paint.model.ready){
          a.paint.use3D=!a.paint.use3D;set('v4.model',a.paint.use3D);a.ui.cacheMode='';
        }
        break;
      case 'launch':start(a.loadout.weapon);break;
      case 'back':case 'change':mode('armory');break;
      case 'next':a.loadout.islet=false;a.loadout.stage=2;mode('loadout');break;
      case 'stats':stats();break;
      case 'sheet-prev':a.ui.sheet--;break;
      case 'sheet-next':a.ui.sheet++;break;
      case 'start':mode('armory');break;
      case 'again':start(a.game.weapon,!!a.game.trial&&!a.game.crossing);break;
      case 'pause':case 'continue':pause();break;
      case 'help':mode('help');break;
      case 'stay':mode('pause');break;
      case 'home':
        if(a.mode==='pause'){mode('leave');break}
        if(a.mode==='leave'&&(a.game.beacon||a.game.survey))BayHarbor.settle(a.port,a.game,'leave');
        mode('menu');SFX.cancelCharge();break;
      case 'sound':
        a.muted=!a.muted;SFX.setMuted(a.muted);set('mute',a.muted);break;
      case 'full':toggleFull();break;
      case 'auto':a.auto=!a.auto;set('v2.auto',a.auto);break;
      case 'flash':{
        const values=[0,.45,1];
        a.paint.flash=values[(values.indexOf(a.paint.flash)+1)%values.length];
        set('v7.flash',a.paint.flash);break
      }
      case 'sight':sight();break;
      case 'shake':a.paint.shakeOn=!a.paint.shakeOn;set('shake',a.paint.shakeOn);break;
      case 'reroll':
        if(a.age<.235||!a.game?.reroll())return;
        a.log.reroll();a.age=0;SFX.play('choose',.75);return;
    }
    SFX.play('click')
  }
  function sight(direction=1,cycle=true){
    if(!a.game?.roam||a.game.trial||!['play','pause'].includes(a.mode))return;
    const stage=a.paint.stage,steps=['near','wide','far'],i=steps.indexOf(stage.sight)+direction;
    const key=steps[cycle?(i+3)%3:Math.max(0,Math.min(2,i))];
    if(key===stage.sight)return;
    stage.setSight(key,a.game);set('v1213.sight',key);a.ui.cacheMode='';
    if(a.mode==='play')say('视野  ·  '+({near:'近景',wide:'开阔',far:'远眺'})[key],.86)
  }
  let wheelAt=-Infinity;
  screen.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!e.deltaY||a.mode!=='play'||!a.game?.roam||a.game.trial)return;
    e.preventDefault();
    if(e.timeStamp-wheelAt<200)return;
    wheelAt=e.timeStamp;sight(Math.sign(e.deltaY),false)
  },{passive:false});
  const commands=new Set(['KeyC','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD',
    ...Object.values(BayControls.code),'Space','Tab','Escape','KeyP','KeyR','Digit1','Digit2','Digit3',
    'Numpad1','Numpad2','Numpad3','Enter','KeyM','KeyF','KeyT','KeyN','KeyV','KeyQ','KeyH']);
  // Space can close a panel or dash. R can cast, reroll or restart. Keep the
  // physical press with its first scene even on duplicate non-repeat events.
  let rHeld=false,spaceHeld=false;
  window.addEventListener('keydown',e=>{
    if(!a.ui)return;
    const k=e.code;
    if(e.altKey||e.ctrlKey||e.metaKey||!commands.has(k))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='KeyR'){if(rHeld)return;rHeld=true}
    if(k==='Space'){if(spaceHeld)return;spaceHeld=true}
    SFX.unlock();a.touch=false;
    if(survey&&k==='KeyC')return sight();
    if(survey&&BayFolio.key(a,k,click))return;
    if(a.mode==='intro'){
      if(k==='Escape'||k==='Enter')return click('skip');
      if(k==='Space'||k==='KeyP')return click('hold-film');
      if(k==='KeyM')return click('sound');
      if(k==='KeyF')return toggleFull();
      return
    }
    if(a.mode==='menu'&&k==='KeyV'&&crossing)return click('replay-film');
    if(k==='KeyH'&&a.port)return click('harbor');
    if(a.mode==='harbor'){
      if(k==='Escape'||k==='KeyP')return click('harbor');
      if(k==='Enter'&&!a.restore)return click('permanent');
      if(/^(Digit|Numpad)[123]$/.test(k))return click('slot-'+k.slice(-1));
      if(k==='KeyD'||k==='ArrowRight')return click('next-order');
      if(k==='KeyA'||k==='ArrowLeft')return click('previous-order');
      return
    }
    // Restrict the shortcut to reading and returning. Do not map Space to
    // Enter globally: that would buy equipment or restart a finished run.
    const resume=k==='Enter'||k==='Space';
    if(k==='KeyV'&&['journal','loadout'].includes(a.mode))return click('journal');
    if(!survey&&k==='KeyQ'&&['play','provision'].includes(a.mode))return click('provision');
    if(a.mode==='journal'){
      if(['ArrowLeft','Digit1','Numpad1'].includes(k))return click('page-1');
      if(['ArrowRight','Digit2','Numpad2'].includes(k))return click('page-2');
      if(resume)return click('journal')
    }
    if(a.mode==='provision'){
      if(k==='Enter')return click('buy');
      if(k==='KeyT')return click('hold');
      if(k==='Space')return click('claim');
      if(/^(Digit|Numpad)[12]$/.test(k))return click(k.endsWith('1')?'arm':'art')
    }
    if(k==='KeyN')return chart();
    if(a.mode==='chart'&&k==='KeyT')return click('supplies');
    if(a.mode==='chart'&&/^(Digit|Numpad)[123]$/.test(k))return BayChart.track(a,Number(k.slice(-1)));
    if(a.mode==='chart'&&resume)return chart();
    if(k==='Tab'||(a.mode==='stats'&&k==='Space'))return stats();
    if(a.mode==='stats'&&['ArrowLeft','ArrowRight'].includes(k)){
      const id=k==='ArrowLeft'?'sheet-prev':'sheet-next';
      if(a.ui.buttons.some(b=>b.id===id))click(id);return
    }
    if(a.mode==='loadout'&&/^(Digit|Numpad)[123]$/.test(k))return click('stage-'+k.slice(-1));
    if(a.mode==='loadout'&&k==='Enter')return click('launch');
    if(a.mode==='loadout'&&k==='KeyT')return click(a.loadout.crossing?'sail-expedition':a.loadout.freeSail?(crossing?'sail-crossing':'sail-expedition'):a.loadout.expedition?'sail-timed':'sail-free');
    if(k==='KeyM')return click('sound');
    if(k==='KeyF')return toggleFull();
    if(k==='Escape'||k==='KeyP')return pause();
    if(a.mode==='studio'){
      if(k==='Space')click('try');
      if(k==='Enter')click('take');
      if(/^(Digit|Numpad)[123]$/.test(k))click('demo'+(Number(k.slice(-1))-1));
      if(k==='ArrowLeft'||k==='ArrowRight')a.studio.yaw+=k==='ArrowLeft'?-.36:.36;
      return
    }
    if(a.mode==='menu'&&(k==='Enter'||k==='Space'))return click('start');
    if(a.mode==='armory'){
      if(/^(Digit|Numpad)[123]$/.test(k))click('equip'+(Number(k.slice(-1))-1));
      return
    }
    if(a.mode==='help'&&resume)return click('home');
    if(a.mode==='pause'&&resume)return click('continue');
    if(a.mode==='leave'&&resume)return click('stay');
    if((a.mode==='win'||a.mode==='lose')&&(k==='Enter'||k==='KeyR'))return click('again');
    if(a.mode==='level'){
      if(/^(Digit|Numpad)[123]$/.test(k))choose(Number(k.slice(-1))-1);
      else if(k==='KeyR')click('reroll');
      return
    }
    if(a.mode!=='play')return;
    controls.down(k)
  });
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyR')rHeld=false;
    if(e.code==='Space')spaceHeld=false;
    controls.up(e.code,a.mode==='play');
    if(controls.cancelCharge)SFX.cancelCharge()
  });
  function locationOnScreen(e){
    const r=screen.getBoundingClientRect();
    return {x:(e.clientX-r.left)*1600/r.width,y:(e.clientY-r.top)*900/r.height}
  }
  screen.addEventListener('contextmenu',e=>e.preventDefault());
  screen.addEventListener('pointerdown',e=>{
    if(!a.ui)return;
    a.wasLocked=!SFX.ready;
    if(e.pointerType!=='mouse')e.preventDefault();SFX.unlock();screen.focus({preventScroll:true});
    if(e.button!==0&&e.button!==2)return;
    screen.setPointerCapture(e.pointerId);
    a.touch=e.pointerType==='touch';
    const pos=locationOnScreen(e);a.mouse=a.touch?null:pos;
    const btn=a.ui.hit(pos);
    if(btn&&a.mode==='play')a.ui.confirm(btn);
    if(a.mode==='studio'&&btn==='rotate'){
      a.studio.drag={id:e.pointerId,x:pos.x,yaw:a.studio.yaw};return
    }
    if(a.mode!=='play'){if(e.button===0)click(btn);return}
    if(e.pointerType==='mouse')controls.mouseId=e.pointerId;
    if(e.button===2){controls.special=true;controls.aim=pos;return}
    if(btn&&!['attack','dash','special','orange','interact','summon'].includes(btn)){click(btn);return}
    controls.point(e.pointerId,pos,btn,a.touch)
  });
  // Pointer events report the first button down and the last button up.
  // Handle the other edge of a mouse chord without changing touch ownership.
  screen.addEventListener('mousedown',e=>{
    if(a.mode!=='play'||e.buttons!==3||controls.mouseId===null)return;
    const pos=locationOnScreen(e);
    if(e.button===2){controls.special=true;controls.aim=pos}
    if(e.button===0)controls.point(controls.mouseId,pos,'',false)
  });
  screen.addEventListener('mouseup',e=>{
    if(e.button===0&&e.buttons===2&&controls.mouseId!==null)controls.end(controls.mouseId,a.mode!=='play')
  });
  screen.addEventListener('pointermove',e=>{
    if(!a.ui)return;
    const p=locationOnScreen(e);
    if(e.pointerType!=='touch')a.mouse=p;
    if(a.mode==='studio'&&a.studio.drag?.id===e.pointerId){
      const d=a.studio.drag;a.studio.yaw=d.yaw+(p.x-d.x)*.009
    }
    controls.move(e.pointerId,p)
  });
  function endPointer(e){
    if(a.studio?.drag?.id===e.pointerId)a.studio.drag=null;
    const signal=controls.signalPointer===e.pointerId&&a.ui.hit(locationOnScreen(e))==='summon';
    controls.end(e.pointerId,e.type!=='pointerup'||a.mode!=='play',signal);
    if(controls.mouseId===e.pointerId)controls.mouseId=null;
    if(controls.cancelCharge)SFX.cancelCharge()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(name,endPointer);
  screen.addEventListener('pointerleave',()=>{a.mouse=null});
  const sleepy=()=>{
    rHeld=spaceHeld=false;
    if(a.mode==='play')mode('pause');
    if(a.studio)a.studio.drag=null;
    controls.blur();SFX.cancelCharge()
  };
  window.addEventListener('blur',sleepy);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sleepy()});
  function playStep(dt){
    const g=a.game,v=a.paint;
    a.toastTime-=dt;
    v.recoil(dt);
    // Hit stop is measured in wall time. Never accumulate a catch-up step during a stop.
    if(v.stop>0){
      const spent=Math.min(dt,v.stop);v.stop-=spent;dt-=spent;
    }
    a.acc+=dt;
    while(a.acc>=tick&&a.mode==='play'&&v.stop<=0){
      const elapsed=g.trial?.reversal?BayFocus.cost(v,tick):tick;
      if(a.acc<elapsed)break;
      a.acc-=elapsed;
      const wasArmed=controls.signalProgress>0;
      const input=controls.read(v.stage,g.trial&&!g.crossing?false:a.auto,g);
      if(!wasArmed&&controls.signalProgress)SFX.play('choose',.55);
      v.tick(tick,g,Math.hypot(input.x,input.y)>.08,input);
      if(g.odyssey)BayDenFX.camera(v,g,tick);
      g.step(tick,input);
      if(g.breaker&&g.trial){
        const m=g.captains.tell;
        if(m&&m!==v.parryCue&&BayTrial.canBat(g)){
          v.parryCue=m;SFX.play('anchorReady',1.1)
        }
      }
      a.log.step(input);
      if(g.crossing&&!g.trial&&g.time>=g.bossAt-10&&!a.ui.stormWarned){
        a.ui.stormWarned=true;SFX.play('warnCircle',.7);
      }
      for(const e of g.events){
        if(e.type==='crossing'){
          a.toastTime=0;a.starNotice='';a.pin=null;
          const form=v.gear.form;v.reset(g);v.gear.form=form;a.ui.resetDuel();
          SFX.cancelCharge();SFX.play('forge',.78);SFX.ambience(1);
        }
        v.event(e,g);
        if(e.type==='trace'&&g.traces)BayFolio.record(a,e,mode);
        if(e.type==='mooring'){
          if(g.tides.choice){a.toastTime=0;if(Math.abs(a.pin)===801||Math.abs(a.pin)===802)a.pin=null}
          const cue={find:'garden',clear:'gem',warn:'warnCircle',fail:'break',start:'harborBell',won:'forge'};
          SFX.play(cue[e.tone],e.tone==='warn'?.72:.62);
          if(e.tone==='won'||e.tone==='clear'){
            if(!a.lowMotion)v.effect('ring',g.player,.5,{r:133,col:e.tone==='won'?'#ffe59c':'#a8ffdb'})
          }
        }
        if(e.type==='postage')say(BayHarbor.jobs[g.harbor.order].title+'委托    ·    贝壳 +'+e.value,1.45);
        if(e.type==='intel'){
          SFX.play('gem',.65);
          if(!a.lowMotion)a.paint.effect('ring',e,.54,{r:122,col:e.bit===1?'#ffcd65':e.bit===2?'#8cffe6':'#ff936b'})
        }
        if(e.type==='den')BayDenFX.event(v,e);
        if(e.type==='discover'){
          // Let the actual discovery take the welcome line's place.
          if(e.tone==='find'&&a.toast===a.landingHint)a.toastTime=0;
          const cue={post:'garden',falseLamp:'break',trueBell:'forge',won:'forge',warn:'warnCircle',stone:'gem',smash:'meteor',fail:'break',find:'garden',start:'choose'};
          SFX.play(cue[e.tone]||'choose',e.tone==='warn'?.93:.69,Math.max(-1,Math.min(1,(e.x-v.stage.x)/880)))
        }
        if(e.type==='interact'){
          if(e.kind==='bell')a.toastTime=0;
          else say(e.name+' · '+e.desc,1.8)
        }
        if(e.type==='boss'&&g.expedition)say('它伤得越重，出招就越急。留意它有没有收手。',2.5);
        else if(e.type==='boss')say('避开红色预警，趁金色破绽反击',2.1);
        if(e.type==='catchShell'&&g.shell.caught<=2&&!g.boss&&!g.captains?.active){
          const again=a.touch?'再点攻击':'再按 J 或左键';
          say('接住金贝！'+again+['引爆','回穿','跳弹'][BayWeapons.ids.indexOf(g.weapon)]+'，或用身法弹反飞弹',2.45)
        }
        if(e.type==='star'&&globalThis.BayPace)a.starNotice=BayPace.describe(g);
      }
      // A hunt reward, its level-up choice and the star can share a tick.
      // Let the existing reward text finish before explaining the new drop rate.
      if(a.starNotice&&a.toastTime<=0&&g.state==='play'&&!g.front?.tell&&
        (!g.encounter||g.encounter.maxLife-g.encounter.life>2.45)){
        say(a.starNotice,2.4);a.starNotice=''
      }
      g.events.length=0;
      if(g.survey&&g.state==='play'&&a.mode==='play')BayFolio.detect(a,mode);
      if(g.state!=='play'){
        if(g.state!=='level'){
          if(!a.game.trial||a.game.crossing){a.best=Math.max(a.best,g.kills);set('best',a.best)}
          mode('finish')
        }else mode(g.state)
      }
      // A stop shorter than the rest of this frame consumes only its own time.
      if(v.stop>0){const spent=Math.min(v.stop,a.acc);v.stop-=spent;a.acc-=spent}
    }
  }
  let last;
  function frame(now){
    const dt=last==null?0:Math.max(0,Math.min((now-last)*.001,BayTiming.maxFrame));
    last=now;a.t+=dt;a.age+=dt;
    if(a.mode==='intro'&&BayCurtain.tick(a,dt))mode('menu');
    if(a.mode==='play')playStep(dt);
    if(a.mode==='studio'){
      if(a.paint.model.ready)a.studio.tick(dt);
      else mode('armory')
    }
    if(a.mode==='finish'){
      a.paint.recoil(dt);
      // Preserve the last contact through its hit stop. Ease back out as
      // the broken carapace lands, with no extra simulation after victory.
      if(a.game.trial&&a.game.state==='win'){
        if(a.age>.098)a.paint.tick(dt*(a.age<.32?.43:.95),a.game,false)
      }else a.paint.tick(dt*.7,a.game,false);
      if(a.age>.83)mode(a.game.state);
    }
    if(a.mode==='finish'){a.paint.scene(a.game);a.ui.outcome(a.game)}
    else a.ui.draw();
    requestAnimationFrame(frame)
  }
  function readImage(name){
    const img=new Image();
    images[name]=img;
    return new Promise((resolve,reject)=>{
      img.onload=()=>img.decode?img.decode().then(resolve,reject):resolve();
      img.onerror=()=>reject(new Error(name+'.png'));
      img.src=window.BAY_ART?.[name]||'game/art/'+name+'.png'
    })
  }
  const retry=document.getElementById('retry'),status=document.getElementById('status');
  async function boot(){
    retry.hidden=true;status.textContent='正在扬帆出海…';
    try{
      await Promise.all(['pup','critters','legend','action','talents','reef','deep','reefProps','spirits','hud','choices','title121','cards','coast','props','moves','wharf121',...(survey?['horizon','voyager']:[]),...(duel||crossing?['storm124','surge124']:[])].map(readImage));
      // Pre-scale the full-screen plates once. Keep frame cost independent of PNG size.
      for(const [name,w,h] of [['title121',1600,900],['wharf121',1600,900],...(duel||crossing?[['storm124',1642,924],['surge124',1600,900]]:[]),['coast',3200,1800],['reef',3200,1800]]){
        const plate=BayDraw.canvas(w,h),ctx=plate.getContext('2d',{alpha:false});
        ctx.imageSmoothingQuality='high';ctx.drawImage(images[name],0,0,w,h);images[name]=plate;
      }
      c.imageSmoothingQuality='medium';
      a.paint=new BayPaint(c,images);if(survey)a.paint.stage.setSight(get('v1213.sight'));a.paint.shakeOn=get('shake');a.paint.flash=get('v7.flash');
      a.paint.use3D=a.paint.model.ready&&get('v4.model');
      if(duel||crossing)a.paint.slow=get('v124.slow');
      a.ui=duel||crossing?new BayDuelUI(c,images,a):new BayUI(c,images,a);SFX.setMuted(a.muted);
      load.hidden=true;mode(crossing&&globalThis.BayPrologue&&!get(BayCurtain.flag)?'intro':'menu');requestAnimationFrame(frame)
    }catch(e){
      status.textContent='海湾加载失败，请重试或检查游戏文件是否完整。';
      retry.hidden=false;console.warn('资源加载失败',e)
    }
  }
  retry.addEventListener('click',boot);
  boot()
})();
