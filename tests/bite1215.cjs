'use strict';
const assert=require('node:assert/strict');
for(const f of ['deck','reef','sim'])require('../game/'+f+'.js');
const make=(stage,extra)=>new BaySim(undefined,'hammer',{seed:22,stage,survey:true,roam:true,intel:true,crossing:true,expedition:true,tides:true,...extra});
for(const stage of [1,2])for(const kind of ['crab','slime','elite','urchin'])for(const escape of ['stay','side','dash','out','break']){
  const g=make(stage),p=g.player,e=g.spawn(kind==='slime'?'slime':'crab',p.x-60,p.y);
  Object.assign(e,{aggro:true,neutral:false,cd:8,elite:kind==='elite',stun:0});
  if(stage===2)e.species=kind==='urchin'?'urchin':kind==='slime'?'jelly':'fish';
  const hp=p.hp;g.updateEnemy(e,1/120);
  assert.equal(p.hp,hp,'No touch damage');
  const m=e.melee;assert.ok(m&&m.wind>=.55);
  assert.ok(BayBite.inside(m,p));
  for(let i=0;i<Math.floor(m.wind*100);i++)g.updateEnemy(e,1/120);
  assert.equal(p.hp,hp,'No untelegraphed hit');
  if(escape==='side')p.x=e.x-70;
  if(escape==='out')p.x=e.x+m.reach+1;
  if(escape==='dash')p.inv=.5;
  if(escape==='break')e.x-=150;
  for(let i=0;i<48;i++)g.updateEnemy(e,1/120);
  assert.equal(p.hp<hp,escape==='stay'||escape==='side'&&m.half===Math.PI,[stage,kind,escape].join('/'));
  if(p.hp<hp)assert.equal(g.lastHit.attack,m.name)
}
const g=make(1,{tides:false}),p=g.player,e=g.spawn('crab',p.x-60,p.y);
Object.assign(e,{aggro:true,neutral:false,cd:8});g.updateEnemy(e,1/120);assert.ok(p.hp<p.maxHp);
console.log('PASS 40 telegraph / escape / knockback checks and old contact rule');
