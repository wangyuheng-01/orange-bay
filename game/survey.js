// V12.12. Shore activities pay only shells or an immediate heal. Victory,
// archival finds and permanent upgrades still belong to BayHarbor.
(() => {
  'use strict';
  const cfg=Object.freeze({
    ordinary:6,elite:2,warden:4,hunter:4,lord:10,raid:10,
    altar:5,sand:4,spring:20,bellRadius:350,bellDamage:82,
    garden:4,turtle:5,chest:6,idol:5,fish:3,double:8,sail:5,pearl:9,
    tide:1,
    // Permanent baseline for all four survey routes, identical from frame 1
    // to the final counter. No dependence on time, money, kills or gear.
    power:Object.freeze({hammer:1.4,spear:1.5,cannon:1.37})
  });
  const hints=Object.freeze({
    garden:['贝石在沙里发光','脚印到这儿就断了。前面那块贝石还亮着。'],
    nest:['惊动赤钳王','赤钳王用巨钳护着脸，背甲上却留着一道旧伤。'],
    deep:['惊动幽潮母','雷声一响，水里的青珠和它身上的护盾就一起发亮。'],
    turtle:['陪小龟找回同伴','小龟探出头来，跟着你挪了几步，又回头望了望渔网。'],
    chest:['雷云下的宝箱','一走近，金圈里的锁舌就松了。头顶却响起了闷雷。'],
    idol:['献出 18 生命换贝壳','珊瑚缝里嵌着贝壳。伸手去取，要付出 18 生命。'],
    trade:['船上有人在熬药','船夫招呼你，左箱的草药随便拿，右边那碗药汤收 6 贝壳。'],
    fish:['金鳍鱼来咬钩了','金光一闪，鱼线就绷紧了。想多钓一条，得拿到手的鱼作赌注。'],
    beacon:['风浪要淹过灯塔了','浪头越过礁石，石背后还剩下一小片平静的青水。']
  });
  function describe(g){
    for(const o of g.explore.sites){
      const entry=hints[o.kind==='nest'&&o.variant?'deep':o.kind];
      if(entry)[o.desc,o.hint]=entry
    }
  }
  function kill(g,e){
    // The raid pays via BayOmens.reward. The final boss uses the port bonus.
    const f=g.fare;
    if(e.raider||e.type==='boss')return;
    let n;
    if(e.nestId)n=cfg.lord;
    else if(e.huntId)n=e.tier===2?cfg.warden:cfg.elite;
    else if(e.hunter||e.captain)n=cfg.hunter;
    else if(e.elite)n=cfg.elite;
    else n=(++f.small%cfg.ordinary===0?1:0)+(g.encounter?.type==='tide'?cfg.tide:0);
    f.combat+=n;g.coins+=n;
    if(n)g.emit('purse',e,{value:n})
  }
  // Called once by BayExplore.finish after checking the done latch. The two
  // lords pay at death. The letter pays once via the port's archival ledger.
  function finish(g,o,text){
    if(o.kind==='trade'||o.kind==='letter')return text;
    const n=o.kind==='nest'?cfg.lord:cfg[o.claim||o.kind]||0;
    if(o.kind!=='nest')g.coins+=n;
    return text+(n?'  ·  +'+n+' 贝壳':'')
  }
  function bell(g,at){
    g.emit('quake',at,{r:cfg.bellRadius});
    for(const e of g.enemies){
      if(!e.hp||e.neutral||Math.hypot(e.x-at.x,e.y-at.y)>cfg.bellRadius+e.r)continue;
      g.hit(e,'bell',cfg.bellDamage,Math.atan2(e.y-at.y,e.x-at.x),215,.1)
    }
  }
  globalThis.BaySurvey=Object.freeze({cfg,describe,kill,finish,bell});
})();
