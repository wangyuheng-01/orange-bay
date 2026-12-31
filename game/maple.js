// A side passage of the first island. Progress still belongs to journal page 1.
(()=>{
  'use strict';
  const {abs,sin,cos,hypot,PI,round}=Math;
  const width=154;
  const yAt=(x,i)=>i?2590+1050*sin((x-5610)/1350)+200*sin((x-5610)/570):
    2410-1110*sin((x-5310)/1550)+202*sin((x-5310)/466);
  const span=(x,i)=>width+24*sin(x/147+i)+11*sin(x/65+4*i)+5*cos(x/19);
  const flowing=(p,margin=0)=>[0,1].some(i=>abs(p.y-yAt(p.x,i))<span(p.x,i)+margin);
  function init(g){
    g.islet=true;
    Object.assign(g.player,{x:5460,y:round(yAt(5460,0))});
    g.roam.land={x:g.player.x,y:g.player.y};
    const rng=BayRandom.stream('event',(g.seed^0x6af551)>>>0);
    const spots=[g.player,g.letter,...g.letter.lamps,...g.camps,...g.shrines,...g.regions.nodes,...g.explore.sites,...g.explore.sites.map(o=>o.target)].filter(Boolean);
    // Distribute utilities by sectors. Prefer the banks for bells, high ground for turrets.
    for(const [j,o] of g.props.entries()){
      const tx=720+(j%5)*2010,ty=620+Math.floor(j/5)*1360;
      let best,score=Infinity;
      for(let x=300;x<g.width-260;x+=205)for(let y=300;y<g.height-240;y+=191){
        if(hypot(o.x-x,o.y-y)<300||hypot(g.player.x-x,g.player.y-y)<650)continue;
        const offset=Math.min(...[0,1].map(i=>abs(y-yAt(x,i))));
        const rank=hypot(tx-x,ty-y)+rng()*415+abs(offset-(o.type==='bell'?200:o.type==='stall'?440:880))*.44;
        if(rank>=score||spots.some(q=>hypot(x-q.x,y-q.y)<Math.max(405,(q.r||130)+(o.r||130)+90)))continue;
        best={x,y};score=rank
      }
      if(best)Object.assign(o,best);
      spots.push(o)
    }
  }
  globalThis.BayMaple=Object.freeze({width,span,yAt,flowing,init})
})();
