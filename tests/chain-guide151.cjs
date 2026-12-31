'use strict';
// Read only. Verify that a first sighting, an earned note and a missed throw
// give different information. Browser checks separately exercise live input.
const assert=require('node:assert/strict');
const root=process.argv[2]||'../game',stage={zoom:1,x:800,y:450};
global.Path2D=class{};
const noop=()=>{},c=new Proxy({},{get:()=>noop});
global.BayDraw={unit:k=>Math.max(0,Math.min(1,k)),ellipse:noop,poly:noop,star:noop,path:noop};
global.BayStyle={};global.BayBalance={pace:{signalAt:60}};
global.BayTides={forecast:g=>({bit:g.tides.surge,name:'悬锚',tip:'看潮'})};
global.BayBell={live:()=>true,floor:()=>20};
global.BayTrial={canBat:g=>g.ready};global.BayCaptains={contains:m=>m.inside};
for(const name of ['intel','intel-fx','bell-fx','passage','breaker-fx'])require(root+'/'+name+'.js');
global.BayBreaker={contains:m=>m.inside};
const lines=[],u={c,app:{paint:{stage},t:2},strokeWash:noop,text:s=>lines.push(s),line:noop,zone:()=>false};
const g={stage:1,time:90,bossAt:270,player:{x:880,y:500},intel:BayIntel.init(),explore:{},regions:{},hunt:{},front:{},letter:{},enemies:[],captains:{active:{hp:40}},tides:{surge:1},crossing:{at:85}};
function read(f){
  lines.length=0;const start=JSON.stringify(g);f();assert.equal(start,JSON.stringify(g));
  const text=lines.join(' ');assert.doesNotMatch(text,/\d\.?\d*\s*[秒度]|一分钟/);return text
}
for(const [i,r] of BayIntel.rows.entries()){
  const before=read(()=>BayIntelFX.page(u,g,{planIndex:i}));
  assert.ok(!before.includes(r.action),'Fresh page reveals benefit: '+r.name);
  assert.doesNotMatch(before,/反击|普攻|挑一处就够了/);
  g.intel.sources[r.bit]={name:'样本',key:['net1','net2','net4'][i]};
  g.intel.mask|=r.bit;
  const after=read(()=>BayIntelFX.page(u,g,{planIndex:i}));
  assert.ok(after.includes(r.action));assert.notEqual(after,before)
}
g.time=g.bossAt-5.4;assert.match(read(()=>BayPassage.warning(u,g)),/将军|锚|风暴/);
Object.assign(g,{trial:{casts:1,bell:{toll:0,at:-10,blocks:0}}});
const hint=()=>read(()=>u.text(BayBellFX.hud(u,g)[0]));
g.captains.tell={mode:'anchor',inside:true};
assert.match(hint(),/金光/);assert.doesNotMatch(hint(),/打回|断链/);
g.captains.tell.spent=true;assert.match(hint(),/出圈/);
g.captains.tell.spent=false;g.trial.casts=2;assert.match(hint(),/击回|打回/);
g.ready=true;assert.match(hint(),/铁锚|击回/);u.app.held=true;assert.match(hint(),/松开/);
g.ready=false;u.app.held=false;
g.captains.tell=null;
for(const [mode,params,expected] of [
  ['rush',{fold:1},/冲锋/],['rush',{fold:2},/冲锋/],
  ['wall',{horizontal:true},/回浪/],['wall',{mirror:true},/浪/]
]){
  for(const inside of [true,false]){
    g.trial.press={mode,inside,...params};
    assert.match(hint(),expected)
  }
}
for(const attack of ['冲锋','断潮','十字','返潮','落锚']){
  assert.ok(read(()=>u.text(BayBreakerFX.lesson(attack))).length>7)
}
console.log('PASS unread/earned sketches, storm signs, first throw, miss, retry, active and held cues; no simulation mutation');