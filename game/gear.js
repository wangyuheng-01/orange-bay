// Art coordinates: source rectangle, hips/feet, then front and rear paws.
(() => {
  'use strict';
  const {sin, cos, PI, min, max, abs}=Math;
  const {star,ellipse,unit,out,canvas}=BayDraw;
  const poses=[
    [37,26,418,440,275,445,303,341,357,336],
    [541,32,423,424,765,438,818,325,876,318],
    [1063,29,424,437,1315,448,1347,318,1396,324],
    [20,532,445,456,244,962,365,813,419,802],
    [550,535,403,450,783,967,887,794,915,778],
    [1065,533,411,451,1313,957,1405,794,1430,765],
    [27,50,458,425,276,458,209,349,176,329],[525,4,419,442,775,422,894,101,907,105],
    [1058,74,443,400,1290,457,1381,434,1434,430],[18,564,483,415,244,960,425,820,464,805],
    [545,513,419,463,766,965,872,654,892,627],[1026,555,489,424,1300,965,1377,783,1414,760]
  ];
  const items={
    hammer:[[25,17,476,333,115,171],[522,8,500,338,122,180],[1032,6,485,338,121,182]],
    spear:[[13,370,497,235,142,120],[518,366,499,236,145,123],[1027,368,504,236,136,121]],
    cannon:[[20,653,467,320,85,216],[511,648,477,330,85,218],[1024,632,497,350,82,234]]
  };
  // Front plates are baked from the real meshes by tests/engrave1212.cjs.
  // Retain the vintage atlas for evolved forms and older entry points.
  const plateY={hammer:0,spear:350,cannon:700};
  function stamp(c,art,w,f,x,y,width,height){
    const [sx,sy,sw,sh]=items[w][f];
    if(!f&&art.voyager){
      const span=w==='hammer'?490:sw;
      c.drawImage(art.voyager,0,plateY[w],span,sh,x,y,width*span/sw,height);
    }else c.drawImage(art.legend,sx,sy,sw,sh,x,y,width,height)
  }
  const names={hammer:'贝壳重锤',spear:'潮汐三叉戟',cannon:'珍珠手炮'};
  const forms=['原初','海潮','炎雷'];
  const attune=id=>['wave','vortex','hammer','range','magnet','shell','forge','blink','guard','charge','frost','heal'].includes(id)?1:
    ['lightning','orb','crit','power','speed','orange','dash','peel','popcorn','tiger','meteor','echo','haste'].includes(id)?2:0;
  class BayGear {
    constructor(c,art){
      this.c=c;this.art=art;this.form=0;this.weapon='hammer';this.ranks={};
      this.shadow=canvas(300,100);
      const ctx=this.shadow.getContext('2d');
      ctx.translate(150,50);ctx.scale(1,.333);
      const g=ctx.createRadialGradient(0,0,0,0,0,150);
      g.addColorStop(0,'#25141ac2');g.addColorStop(.55,'#40221b81');g.addColorStop(.88,'#56331428');g.addColorStop(1,'#51241700');
      ctx.fillStyle=g;ctx.fillRect(-150,-150,300,300)
    }
    ground(x,y,w,air=0) {
      const c=this.c;
      c.save();c.globalAlpha=.46*(1-.6*unit(air/43));
      c.drawImage(this.shadow,x-w*.7+12,y-w*.2+3,w*1.53,w*.42);
      c.globalAlpha=.56*(1-unit(air/23));
      c.drawImage(this.shadow,x-w*.59,y-w*.145,w*1.18,w*.27);
      c.restore()
    }
    icon(weapon,form,x,y,w,angle=0) {
      const c=this.c,[,,sw,sh]=items[weapon][form];
      const h=w*sh/sw;
      c.save();c.translate(x,y);c.rotate(angle);
      stamp(c,this.art,weapon,form,-w/2,-h/2,w,h);c.restore()
    }
    // Separate the weapon pivot from the body so aiming and recoil follow the hit direction.
    draw(frame,x,y,dir,angle,action=null,sz=155,time=0,ready=null){
      const c=this.c,w=this.weapon,f=this.form;
      const [sx,sy,sw,sh,ax,ay,px,py,bx,by]=poses[frame],q=sz/418;
      const back=frame===4||frame===5,hammer=w==='hammer',spear=w==='spear',t=action?.t||0;
      const heavy=action?.combo===3,second=action?.combo===2;
      const linked=ready?.level??0;
      const rest=back?-.78:frame===6?-2.72:hammer?-.29:spear?-.235:.09;
      const guard=hammer?[.18,-.92,-.53]:spear?[.15,-.17,-.43]:[-.19,-.29,-.13];
      const idle=linked&&!back&&frame!==6?rest+linked*(guard[ready.combo-1]-rest):rest;
      let tilt=0,reach=0,tuck=0,rotation=idle;
      if(action){
        const hit=t-action.windup,pre=unit(t/(action.windup||.001)),follow=out(unit(hit/.16));
        const relax=out(unit((hit-.148)/.155)),aim=Math.atan2(sin(angle),cos(angle)*dir);
        rotation=aim;
        if(hammer){
          if(action.special){
            const q=unit(t/.3);
            rotation=idle+PI*2*q*q*(3-2*q);
          }
          else if(frame===6)rotation=second?2.7:-2.55-.38*pre;
          else if(frame===7)rotation=-2.05+1.38*pre**5;
          else if(frame===8)rotation=.115+aim*.38;
          else if(frame===10)rotation=-.69-.3*follow+aim*.35;
          else rotation+=(second?-1:1)*(-1.35*(1-pre)+.72*follow);
          tilt=frame===6?-.095:frame===7?-.12:frame===8?.035:second?-.06:.088;
          reach=frame===6?0:12*pre*(1-relax);
        }else if(spear){
          if(frame===6)rotation=2.92;
          else if(second){
            rotation+=1.33*(1-pre)-1.23*follow;
            reach=24*pre*(1-relax);
          }else{
            reach=(heavy?51:35)*pre**3*(1-relax);
            tilt=.065*pre;
          }
        }else{
          const kick=out(unit(hit/.05))*(1-unit((hit-.05)/.17))**2;
          tuck=kick*(heavy?17:9);tilt=-.114*kick;
          rotation-=kick*(heavy?.34:.19)+(action.special?.52*sin(PI*unit(hit/.22)):0);
        }
        if(!hammer||!action.special)rotation+=(idle-rotation)*relax;
        tilt*=1-relax;
        if(action.recoil){
          reach-=action.recoil*(hammer?6:12);
          rotation+=action.recoil*(hammer?(second?.22:-.16):second?.17:-.066)
        }
      }
      const [,,iw,ih,gx,gy]=items[w][f];
      const len=(hammer?147:spear?207:130)*(1+.034*(this.ranks.range||0))*(sz/155);
      const k=len/iw;
      c.save();c.translate(x,y);c.scale(dir,1);c.rotate(tilt);
      const top=sz*.41;
      let handX=((px+bx)/2-ax)*q,handY=((py+by)/2-ay)*q+top;
      handX+=reach*.25-tuck*.24;
      if(!action&&!back&&frame<3){handY+=4;handX+=4}
      const body=()=>c.drawImage(frame>=6?this.art.action:this.art.pup,sx,sy,sw,sh,(sx-ax)*q,(sy-ay)*q+top,sw*q,sh*q);
      const weapon=()=>{
        c.save();c.translate(handX,handY);c.rotate(rotation-tilt);
        const extend=(reach*.75-tuck*.76);
        const xx=-gx*k+extend, yy=-gy*k;
        stamp(c,this.art,w,f,xx,yy,len,ih*k);
        const twinkle=sin(time*5);
        if(f&&twinkle>0)star(c,xx+len*(spear?.81:.68),yy+ih*k*.31,twinkle*8,f===1?'#bcffff':'#ffffa6');
        c.restore()
      };
      if(back){weapon();body()}else{
        body();weapon();
        // The front paw overlaps the grip. Redraw just that part of the same cel.
        c.save();c.beginPath();c.ellipse((px-ax)*q,(py-ay)*q+top,25*q,22*q,0,0,PI*2);c.clip();body();c.restore();
      }
      c.restore();
      if(w==='cannon'){
        // Position of the chambered pearl in each painted variant. Apply
        // the same shoulder, mirrored grip, extension and barrel rotations.
        const dx=([this.art.voyager?400:435,449,466][f]-gx)*k+reach*.75-tuck*.76;
        const dy=([this.art.voyager?160:153,162,178][f]-gy)*k;
        return {
          x:x+dir*(handX*cos(tilt)-handY*sin(tilt)+dx*cos(rotation)-dy*sin(rotation)),
          y:y+handX*sin(tilt)+handY*cos(tilt)+dx*sin(rotation)+dy*cos(rotation)
        }
      }
    }
  }
  globalThis.BayGear=BayGear;
  const specials=['潮汐牵引','破阵突刺','珍珠齐射'];
  const details=['挥锤把附近的敌人拉到一处，再一击震飞','挺戟冲出去，沿路的敌人都会被刺穿','珍珠散成一片，打中敌人还会弹开'];
  globalThis.BayWeapons={names,forms,attune,specials,details,ids:Object.keys(names)};
})();
