// Offers consume only the reward stream. A deliberate redraw can start a second route.
(() => {
  'use strict';
  const groups=BayBuilds.routes;
  const parts=groups.flatMap(b=>b.ids);
  const training=['forge','range','power','speed','crit','shell','heart'];
  const support=(b,g)=>b.support||g.skill;
  function routes(g){return groups.filter(b=>b.ids.some(id=>g.ranks[id]>0))}
  function draw(g,excluded=[]){
    const used=new Set(excluded),hand=[],live=routes(g);
    const all=Object.keys(g.upgrades).filter(id=>g.ranks[id]<g.upgrades[id].max);
    const available=ids=>ids.filter(id=>all.includes(id)&&!hand.includes(id)&&!used.has(id));
    const own=live.flatMap(b=>b.ids),off=parts.filter(id=>!own.includes(id));
    const normal=all.filter(id=>!live.length||!off.includes(id));
    // A restricted pool may run dry with every rank maxed. Prefer three
    // different cards over repeating a capped card or stranding the player.
    function deal(...pools){
      for(const ids of [...pools,normal,all]){
        const a=available(ids);
        if(!a.length)continue;
        hand.push(a[Math.floor(g.rng.reward()*a.length)]);
        return;
      }
      const rest=all.filter(id=>!hand.includes(id));
      if(rest.length)hand.push(rest[Math.floor(g.rng.reward()*rest.length)]);
    }
    const tools=normal.filter(id=>!parts.includes(id)&&!training.includes(id));
    if(excluded.length){
      deal(live.length?off:['lightning','echo']);
      deal(training);deal(tools,normal);
      return hand;
    }
    const partner=live.find(b=>b.ids.includes(g.lastChoice)&&g.ranks[g.lastChoice]===1&&b.ids.some(id=>!g.ranks[id]));
    const advanced=live.find(b=>b.ids.every(id=>g.ranks[id])&&!g.ranks[support(b,g)]);
    if(partner&&g.player.level<=BayBalance.synergy.pairUntil)
      deal(partner.ids.filter(id=>!g.ranks[id]));
    else if(advanced&&g.player.level===BayBalance.styles.supportLevel)deal([support(advanced,g)]);
    else if(live.length)deal([...own,...live.map(b=>support(b,g))]);
    else deal(parts);
    deal(training);
    // The third slot cycles between a mastery and equipment. Never preclude
    // a defensive pivot or a rank-up because a route is already complete.
    if(g.player.level%2)deal(tools,training);
    else deal(normal.filter(id=>!parts.includes(id)));
    return hand;
  }
  function tag(g,id){
    const b=groups.find(b=>b.ids.includes(id));
    if(b)return b.title;
    if(id===g.skill)return '人物技';
    if(id===g.move||id==='peel'||id==='vortex')return '身法';
    return ['heart','shell'].includes(id)?'生存':['forge','range'].includes(id)?'武器':'战技';
  }
  globalThis.BayDraft=Object.freeze({draw,routes,tag});
})();
