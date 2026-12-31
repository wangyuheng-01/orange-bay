// The shore purse belongs to the simulation. Only the harbour owns saved shells.
// Never consult storage while simulating a run or replay.
(() => {
  'use strict';
  const cfg=Object.freeze({hull:5,fin:6,edge:.03,prices:Object.freeze([28,64,108]),
    ordinary:6,elite:2,warden:4,lord:6,site:3,letter:6,victory:14,first:3,last:6,quota:4,
    xp:Object.freeze([36,38,41,47,54,62,70,78,86,94,102,110])});
  const jobs=Object.freeze({
    tide:{title:'潮眼',field:'holds',id:'wave',hint:'第三击后留在圈里，用震波打中敌人',pair:'浪击 + 环海雷珠'},
    sail:{title:'追帆',field:'cuts',id:'hammer',hint:'武器技冷却时，跑到连线变青再接住飞贝',pair:'回旋飞贝 + 蓝晶偏爱'},
    storm:{title:'雷引',field:'bolts',id:'lightning',hint:'第三击留下印记，用人物技引雷击敌',pair:'跳跃电弧 + 影子加班'}
  });
  const keys=['hull','fin','edge'];
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const num=(n,max=99999999)=>valid(n,max)?n:0;
  function stats(o){
    return {hull:num(o?.hull,3),fin:num(o?.fin,3),edge:num(o?.edge,3),
      order:typeof o?.order==='string'&&Object.hasOwn(jobs,o.order)?o.order:''}
  }
  function boot(g,opt){
    const h=g.harbor=Object.freeze(g.survey?{...stats(opt),order:''}:stats(opt)),p=g.player;
    g.fare={small:0,sites:0,contracts:0,letter:false,combat:0};
    p.baseHp+=h.hull*cfg.hull;p.hp=p.maxHp=p.baseHp;
    p.speed=g.moveSpeed();p.nextXp=cfg.xp[0]
  }
  function cost(level){return cfg.xp[level-1]??cfg.xp.at(-1)+8*(level-cfg.xp.length)}
  function kill(g,e){
    if(g.survey)return BaySurvey.kill(g,e);
    const f=g.fare;
    const n=e.nestId?cfg.lord:e.huntId&&e.tier===2?cfg.warden:e.elite?cfg.elite:
      (++f.small%cfg.ordinary===0?1:0);
    f.combat+=n;g.coins+=n
  }
  function count(g){const job=jobs[g.harbor.order];return job?g.style[job.field]:0}
  function tally(g){
    const f=g.fare;
    if(!g.trial){
      for(const o of g.explore.sites){
        const bit=1<<(o.id-601);
        if(!o.done||o.kind==='nest'||(f.sites&bit))continue;
        f.sites|=bit;if(!g.survey)g.coins+=cfg.site
      }
      if(g.letter?.done&&!f.letter){f.letter=true;g.coins+=cfg.letter}
    }
    const n=count(g);
    if(n&&f.contracts===0){f.contracts++;g.coins+=cfg.first;g.emit('postage',g.player,{value:cfg.first})}
    if(n>=cfg.quota&&f.contracts===1){f.contracts++;g.coins+=cfg.last;g.emit('postage',g.player,{value:cfg.last})}
  }
  function first(g){
    const hand=['wave',g.move==='dash'?'peel':g.move,'hammer'],job=jobs[g.harbor.order];
    if(job){
      if(job.id==='lightning')hand[0]=job.id;
      else if(job.id==='hammer')[hand[0],hand[2]]=[hand[2],hand[0]]
    }
    return hand
  }
  // One versioned record, with previous successful state saved separately.
  const slot='bay.v1210.port',backup=slot+'.prev';
  function read(raw){
    if(!raw)return null;
    try{
      const o=JSON.parse(raw);
      if(o?.v!==1||!valid(o.bank,99999999)||!valid(o.rev,Number.MAX_SAFE_INTEGER)||
        !valid(o.letters,3)||!valid(o.pages,3)||!keys.every(k=>valid(o[k],3))||
        typeof o.order!=='string'||(o.order!==''&&!Object.hasOwn(jobs,o.order)))return null;
      return {v:1,rev:o.rev,bank:o.bank,letters:o.letters,pages:o.pages,notes:valid(o.notes,63)?o.notes:0,...stats(o)}
    }catch{return null}
  }
  function open(store){
    let raw,spare;
    try{
      if(store===undefined)store=globalThis.localStorage;
      raw=store?.getItem(slot);spare=store?.getItem(backup)
    }catch{store=null}
    const primary=read(raw),fallback=read(spare);
    const data=primary||fallback||{v:1,rev:0,bank:0,letters:0,pages:0,notes:0,...stats()};
    const pages=globalThis.BayProfile?.get('v129.pages')||0;
    data.pages|=pages;
    return {data,store,local:!!store,recovered:!primary&&!!(raw||spare),settled:new WeakSet()}
  }
  function sync(v){
    if(!v.local)return;
    try{
      const current=read(v.store.getItem(slot));
      if(current&&current.rev>=v.data.rev){current.pages|=v.data.pages;current.notes|=v.data.notes;v.data=current}
    }catch{v.local=false}
  }
  function commit(v,data){
    const next={...data,notes:num(data.notes,63),rev:v.data.rev+1};
    if(!read(JSON.stringify(next)))return false;
    if(v.local)try{
      const prev=v.store.getItem(slot);
      if(read(prev))v.store.setItem(backup,prev);
      v.store.setItem(slot,JSON.stringify(next));
      if(v.store.getItem(slot)!==JSON.stringify(next))throw Error('not persisted');
    }catch{v.local=false}
    v.data=next;return true
  }
  function purchase(v,k,quoted){
    sync(v);
    const d=v.data,n=d[k],price=cfg.prices[n];
    if(!keys.includes(k)||!price||price>d.bank||(quoted!=null&&quoted!==price))return false;
    return commit(v,{...d,bank:d.bank-price,[k]:n+1})
  }
  function select(v,order){
    sync(v);
    if(typeof order!=='string'||(order&&!Object.hasOwn(jobs,order)))return false;
    return commit(v,{...v.data,order})
  }
  function settle(v,g,reason){
    if(!(g?.beacon||g?.survey)||v.settled.has(g)||!['lose','win','leave'].includes(reason)||
      g.state!==(reason==='leave'?'play':reason))return null;
    sync(v);
    const bonus=reason==='win'?cfg.victory:0;
    const bit=1<<(g.stage-1),d=v.data;
    const saved={...d,bank:Math.min(99999999,d.bank+g.coins+bonus),
      pages:d.pages|(bonus&&g.beacon?bit:0),letters:d.letters|(g.letter?.done?bit:0)};
    if(!commit(v,saved))return null;
    v.settled.add(g);
    return {balance:saved.bank,bonus,purse:g.coins,deposit:saved.bank-d.bank}
  }
  globalThis.BayHarbor=Object.freeze({cfg,jobs,stats,boot,cost,kill,count,tally,first,
    slot,backup,read,open,sync,commit,purchase,select,settle});
})();
