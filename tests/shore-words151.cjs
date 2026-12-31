'use strict';
const assert=require('node:assert/strict');
globalThis.BayDraw={};globalThis.BayStyle={};
for(const f of ['deck','reef','sim','controls','letter-fx','venture-fx','explore-fx'])require((process.argv.includes('--before')?'../../V12.15/game/':'../game/')+f+'.js');
const issues=new Set(),kinds=new Set();
const check=s=>{if(!s)return;const copy=s.replaceAll(BayVentures.cfg.cost+' 贝壳','').replaceAll(BayExplore.cfg.price+' 生命','');if(/[0-9]|全亮|全暗|躲到斜侧|引雷破珠|绕背破甲/.test(copy))issues.add(s)};
for(const stage of [1,2])for(let seed=1;seed<=24;seed++){
 const g=new BaySim(undefined,'hammer',{seed,stage,survey:true,roam:true,intel:true,tides:true,crossing:true,expedition:true});
 for(const o of [...g.props,...g.explore.sites,...g.regions.nodes,g.letter]){
  check(o.desc); check(o.hint);
  if(o.kind)kinds.add(o.kind);
  if(o.kind==='idol')assert.ok((o.hint+o.desc).includes(BayExplore.cfg.price+' '));
  if(o.kind==='trade')assert.ok((o.hint+o.desc).includes(BayVentures.cfg.cost+' '));
 }
 for(const armed of [false,true]){const [msg,k]=BayLetterFX.objective({...g.letter,at:0,until:13,armed},{time:8.9});check(msg);assert.ok(k>0&&k<1)}
 for(const keep of [false,true])for(const onGold of [false,true])check(BayVentureFX.objective({kind:'fish',keep,onGold,until:2,progress:.2},g)[0]);
}
for(const f of ['trade','fish','beacon','garden','nest','chest','turtle','idol','letter'])assert.ok(kinds.has(f),f);
assert.deepEqual([...issues],[]);
console.log('PASS 48 survey layouts, price disclosure, post and catch guidance, no timing spoilers')

