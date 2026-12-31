// Water ribbons, lantern markers and cut maple leaves. Pure world-space decoration.
(()=>{
  'use strict';
  const {sin,cos,PI,abs}=Math,{yAt,width}=BayMaple;
  const colors=['#b23e24','#d95225','#ef8024','#ffb532','#ffd665'];
  const leaf=new Path2D('M0 6 L-2 11 L-1 5 L-6 6 L-5 4 L-11 0 L-8-1 L-9-5 L-4-3 L-4-8 L-2-7 L0-13 L2-7 L4-8 L4-3 L9-5 L8-1 L11 0 L5 4 L6 6 L1 5 Z');
  function maple(c,x,y,s,a,col){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle=col;c.fill(leaf);
    c.strokeStyle='#782e1e80';c.lineWidth=.75;c.beginPath();c.moveTo(0,6);c.lineTo(0,-8);c.moveTo(-6,-2);c.lineTo(0,2);c.lineTo(6,-2);c.stroke();c.restore()
  }
  function paintTree(){
    const pic=BayDraw.canvas(340,319),c=pic.getContext('2d'),rnd=BayRandom.stream('fx',7402);
    c.translate(165,290);c.lineCap='round';
    for(const [w,col] of [[31,'#623427'],[21,'#9d4d28'],[9,'#e48042']]){
      c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(-1+w*.24,0);c.quadraticCurveTo(-26,-77,18,-155);c.moveTo(-7,-69);c.lineTo(-68,-130);c.moveTo(3,-93);c.lineTo(84,-142);c.stroke()
    }
    for(const [x,y,r] of [[0,-114,70],[-79,-122,55],[78,-129,61],[-41,-174,83],[58,-183,70],[12,-207,67]]){
      for(let n=0;n<145;n++){
        const a=rnd()*2*PI,d=r*Math.sqrt(rnd()),k=sin(a)*d*.76;
        maple(c,x+cos(a)*d,y+k,.72+rnd()*.82,a,colors[Math.max(0,Math.min(4,Math.floor(1.4+1.2*rnd()-k/r*2.8+(n>117?.6:0))))])
      }
    }
    return pic
  }
  let tree;
  function beacon(c,x,y,t){
    c.save();c.translate(x,y);c.lineCap='round';
    BayDraw.ellipse(c,0,0,48,11,'#51352558');
    for(const [w,col] of [[13,'#4d3228'],[6,'#cf9050']]){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(0,1);c.lineTo(3,-118);c.moveTo(-9,-108);c.lineTo(50,-115);c.stroke()
    }
    c.translate(39,-113);c.rotate(.11*sin(t*2+x));
    c.fillStyle='#87432d';c.fillRect(-2,0,4,82);
    BayDraw.glow(c,0,44,52,'#ffc7328a');
    BayDraw.ellipse(c,0,44,21,26,'#db471f','#803421',3);
    BayDraw.ellipse(c,0,44,13,24,'#ff9e22');BayDraw.ellipse(c,-3,42,6,20,'#ffe598');
    for(const j of [17,66]){c.fillStyle='#5e3023';c.fillRect(-11,j,22,6);c.fillStyle='#fad379';c.fillRect(-9,j,18,2)}
    c.restore()
  }
  function path(i,start,end){
    const p=new Path2D();
    for(let x=start;x<=end;x+=40)p.lineTo(x,yAt(x,i));return p
  }
  function reach(i,start,end,margin){
    const p=new Path2D();
    for(let side of [-1,1])for(let x=side<0?start:end;side<0?x<=end:x>=start;x-=20*side){
      p.lineTo(x,yAt(x,i)+side*(BayMaple.span(x,i)+margin))
    }
    p.closePath();return p
  }
  function map(c,x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    c.fillStyle='#d8723231';c.fillRect(0,0,9600,5400);
    for(let i=0;i<2;i++){
      const p=path(i,0,9600);
      c.strokeStyle='#764127';c.lineWidth=360;c.stroke(p);
      c.lineWidth=300;c.strokeStyle='#34b7b9';c.stroke(p);
      c.setLineDash([94,92]);c.strokeStyle='#c7fff6';c.lineWidth=43;c.stroke(p);c.setLineDash([])
    }
    c.restore()
  }
  function floor(v,g){
    const c=v.c,s=v.stage,t=v.t,p=g.player;
    const x0=Math.floor((s.x-s.halfW-300)/40)*40,x1=s.x+s.halfW+300;
    c.save();c.beginPath();c.rect(0,0,g.width,g.height);c.clip();
    c.globalCompositeOperation='overlay';c.fillStyle='#fd802099';c.fillRect(x0,s.y-s.halfH-60,x1-x0,2*s.halfH+120);c.globalCompositeOperation='source-over';
    const end=Math.ceil(x1/20)*20;
    for(const [margin,col] of [[41,'#9e4d2929'],[25,'#ffd475a3'],[9,'#fff2bd'],[0,'#82daca'],[-14,'#57c8bb'],[-36,'#309e9e99'],[-79,'#14698924']]){
      c.fillStyle=col;
      for(let i=0;i<2;i++)c.fill(reach(i,x0,end,margin))
    }
    for(let i=0;i<2;i++){
      for(let j=Math.floor(x0/17);j<x1/17;j++){
        const x=j*17,b=yAt(x,i),offset=sin(j*13.64),side=j%2?-1:1;
        if(abs(b-s.y)>s.halfH+520)continue;
        const drift=28*sin(t*1.5+j*5.1),y=b+offset*122;
        c.beginPath();c.moveTo(x-32+drift,y);c.quadraticCurveTo(x+drift,y+6,x+17+drift,y);
        c.strokeStyle=j%4?'#ebfff484':'#08718555';c.lineWidth=2.5+offset;c.stroke();
        if(j%4===0)maple(c,x+drift,y,.69+offset*.23,t*.4+j,colors[Math.abs(j)%4]);
        if(j%3)maple(c,x,b+side*(194+offset*47),1.04+offset*.4,j,colors[Math.abs(j)%5]);
        if((j+8*i)%37===0&&!BayMaple.flowing({x,y:b+side*211},12))beacon(c,x,b+side*211,t);
        if((j+i*13)%29===0){
          const yy=b+side*(332+offset*65);
          if(abs(yy-s.y)>s.halfH+340||BayMaple.flowing({x,y:yy},80))continue;
          tree??=paintTree();
          const near=o=>abs(o.x-x)<162&&o.y<=yy+65&&o.y>yy-275;
          if(g.traces.sites.some(near)||g.props.some(near)||g.tides.boats.some(near))continue;
          const fade=near(p)||g.enemies.some(near);
          c.save();c.globalAlpha=fade?.15:.96;
          BayDraw.ellipse(c,x-15,yy,112,28,'#63342447');
          c.drawImage(tree,x-165,yy-290);c.restore()
        }
      }
    }
    for(let j=0;j<54;j++){
      const x=(305*j+t*31)%3600-1800,y=(529*j+t*43)%2100-1050;
      maple(c,s.x+x+25*sin(j+2*t),s.y+y,.55+.33*cos(j+t),t*1.5+j,colors[j%4])
    }
    if(BayMaple.flowing(p)){
      for(let j=0;j<2;j++){
        const f=(t*1.6+j*.5)%1;
        BayDraw.ellipse(c,p.x,p.y+30,43+f*54,14+f*18,null,'rgba(242,255,248,'+(1-f)+')',4)
      }
    }
    c.restore()
  }
  function card(c){
    c.fillStyle='#c8783299';c.fillRect(0,0,471,112);
    c.strokeStyle='#6fdfcf';c.lineWidth=42;c.beginPath();c.moveTo(125,101);c.bezierCurveTo(240,12,353,141,504,10);c.stroke();
    tree??=paintTree();c.drawImage(tree,286,-17,133,125);beacon(c,411,101,0);maple(c,244,41,2.5,.32,'#ff8531')
  }
  globalThis.BayMapleFX=Object.freeze({floor,map,card})
})();
