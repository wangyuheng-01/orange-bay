// Ember fill travels to the fixed rim at the instant of damage.
(()=>{
  'use strict';
  const {PI,sin,cos,min,max}=Math;
  function draw(v,g,top){
    const c=v.c,z=v.stage.zoom;
    for(const e of g.enemies){
      const m=e.melee;if(!m||!e.hp)continue;
      const impact=m.left<=0,f=impact?min(1,-m.left/.20):0;
      const progress=min(1,1-m.left/m.wind),a=m.half,r=m.reach,round=a===PI;
      const danger=BayBite.inside(m,g.player);
      c.save();c.translate(m.x,m.y);c.rotate(m.dir);
      function fan(rad,fill,stroke,w){
        c.beginPath();if(!round)c.moveTo(0,0);
        c.arc(0,0,rad,-a,a);c.closePath();
        if(fill){c.fillStyle=fill;c.fill()}
        if(stroke){c.lineWidth=w/z;c.strokeStyle=stroke;c.stroke()}
      }
      c.globalAlpha=1-f;
      if(!top){
        fan(r,danger?'#b42a2960':'#a427253b','#591f24',5);
        fan(r*progress,impact?'#fff0aeaa':'#fe5c2d77','#ffad6c',1.6);
      }else{
        c.lineJoin='round';fan(r,null,impact?'#fffced':progress>.77?'#fff48f':'#ff9162',impact?5:2.4);
        if(impact){
          const sweep=round?f*PI:f*2*a;
          c.beginPath();c.arc(0,0,r*(.73+.25*f),-a+sweep*.36,-a+sweep+.12);
          c.strokeStyle='#fff4dc';c.lineWidth=10*(1-f)/z;c.stroke()
        }else{
          c.rotate(-m.dir);c.translate(e.x-m.x,e.y-m.y-e.r*1.6-18/z);c.scale(1/z,1/z);
          c.beginPath();c.moveTo(-23,0);c.lineTo(-17,-5);c.lineTo(17,-5);c.lineTo(23,0);c.lineTo(17,5);c.lineTo(-17,5);c.closePath();
          c.fillStyle='#461f20';c.fill();c.lineWidth=1.4;c.strokeStyle='#ffb471';c.stroke();
          c.fillStyle=progress>.77?'#ffea8a':'#ff6442';c.fillRect(-16,-2.5,32*progress,5);
          if(danger){c.font='900 18px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#572325';c.strokeText(m.name,0,-10);c.fillStyle='#fff1cd';c.fillText(m.name,0,-10)}
        }
      }
      c.restore()
    }
  }
  globalThis.BayBiteFX=Object.freeze({draw})
})();
