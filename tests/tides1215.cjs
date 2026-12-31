'use strict';
const assert=require('node:assert/strict'),before=process.argv.includes('--before');
for(const f of ['deck','reef','sim','controls'])require((before?'../../V12.14/game/':'../game/')+f+'.js');
const make=(seed,stage=1,extra={})=>new BaySim(undefined,'hammer',{seed,stage,survey:true,roam:true,intel:true,crossing:true,expedition:true,tides:true,...extra});
const old=make(3436,1,{tides:false});
assert.ok(!old.tides);
const tides=new Map();
for(const stage of [1,2])for(let seed=1;seed<=64;seed++){
  const g=make(seed,stage),s=g.tides;
  assert.ok(s&&s.boats.length===2,'Two live opportunities per tide, not a fixed intel checklist');
  assert.deepEqual(s,make(seed,stage).tides);
  for(const b of s.boats){
    assert.ok(b.x>=450&&b.x<=g.width-450&&b.y>=450&&b.y<=g.height-450);
    assert.ok(!b.seen&&!b.done);
    assert.ok(g.roam.stops.includes(b));
    assert.ok(g.roam.stops.every(o=>o===b||Math.hypot(o.x-b.x,o.y-b.y)>=340));
  }
  assert.ok(s.boats[1].reward>s.boats[1].keep&&s.boats[1].keep>s.boats[0].reward);
  assert.equal(BayRegions.zone(s.boats[0],g),1);
  assert.ok(BayRegions.zone(s.boats[1],g)>1);
  tides.set(s.surge,{stage,seed})
}
assert.equal(tides.size,3);
console.log('PASS 128 charts, separate tide RNG, paired moorings and shore clearances',tides);
const dt=1/120;
function place(g,o){Object.assign(g.player,{x:o.x,y:o.y,vx:0,vy:0})}
function play(g,bad=false,gamble=false){
  const s=g.tides,boat=s.boats[1];
  place(g,boat);g.step(dt);assert.equal(g.nearby,boat);
  g.step(dt,{interact:true});assert.ok(s.active);
  for(let i=0;i<2000&&s.active;i++){
    const a=s.active,m=a.mark;
    assert.ok(!g.canSummon);
    if(!bad&&m)place(g,m.safe);
    g.step(dt,{interact:a.phase==='offer'&&a.left<4&&gamble});
  }
  assert.ok(!s.active);
  assert.equal(s.choice,boat.id);
  assert.ok(s.boats.every(b=>b.done));
}
for(const [surge,{seed,stage}] of tides){
  for(const plan of ['rest','cash','gamble','fail']){
    const g=make(seed,stage),s=g.tides,[a,b]=s.boats;
    g.player.hp-=40;const hp=g.player.hp;
    if(plan==='rest'){
      place(g,a);g.step(dt);g.step(dt,{interact:true});
      assert.equal(s.choice,a.id);assert.equal(g.coins,a.reward);assert.equal(g.player.hp,hp+a.heal);
      assert.equal(g.intel.mask,0);
    }else {
      play(g,plan==='fail',plan==='gamble');
      assert.equal(g.coins,plan==='fail'?0:plan==='cash'?b.keep:b.reward);
      assert.equal(g.intel.mask,plan==='fail'?0:surge);
      if(plan==='fail')assert.ok(g.player.hp<hp)
    }
    const n=g.coins;
    for(const o of s.boats){place(g,o);g.step(dt);g.step(dt,{interact:true});assert.equal(g.coins,n)}
  }
  console.log('PASS tide',surge,'rest, bank, press on, stationary loss, exclusivity')
}
assert.ok(!make(5,1,{crossing:false}).tides);
assert.ok(!make(5,1,{trial:true}).tides);
console.log('PASS legacy, other routes and practice isolated');
