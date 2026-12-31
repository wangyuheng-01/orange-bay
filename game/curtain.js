// Playback belongs to the title scene. It never starts a game or a replay.
(() => {
  'use strict';
  const flag='v1212.intro',ink='#10202e',cream='#fff1cb',gold='#ffd77f';
  const cues=[
    [1.70,'harborBell',.76],[2.20,'harborBell',.72],[2.70,'harborBell',.69],
    [5.25,'squall',.95],[7.88,'surf',.68],[10.4,'choose',.40],
    [14.3,'anchorCrash',.84],[14.54,'surf',.7],[18.6,'harborBell',.6],[20.5,'surf',.54]
  ];
  function start(a){
    a.movie={time:0,paused:false,next:0};
    SFX.ambience(1)
  }
  function end(a){BayProfile.set(flag,true);a.movie=null}
  function pause(a){
    const f=a.movie;
    f.paused=!f.paused;
    SFX.ambience(f.paused?0:1)
  }
  function tick(a,dt){
    const f=a.movie;
    if(!f.paused&&!document.hidden){
      f.time+=dt;
      while(f.next<cues.length&&cues[f.next][0]<=f.time){
        const [,name,amp]=cues[f.next++];SFX.play(name,amp)
      }
    }
    return f.time>=BayPrologue.duration
  }
  function draw(u){
    const c=u.c,a=u.app,f=a.movie;
    c.save();c.lineJoin='round';c.lineCap='round';
    BayPrologue.draw(c,a,f.time,u.lowMotion);
    const {poly,star}=BayDraw;
    function action(id,x,y,w,label){
      const hot=u.zone(id,x-w/2,y-30,w,60);
      c.save();c.translate(x,y);
      const b=w/2-2;
      poly(c,[-b+13,-23,b-13,-23,b,0,b-13,23,-b+13,23,-b,0],hot?'#963b22':'#051f2de0',hot?cream:'#dca55e',1.8);
      u.text(label,0,0,21,hot?cream:gold,ink,2,w-27);c.restore()
    }
    action('skip',1475,52,201,a.touch?'跳过序章':'Esc   跳过序章');
    action('hold-film',103,52,156,f.paused?'继续播放':a.touch?'暂停':'空格   暂停');
    action('film-audio',304,52,226,a.muted?'开启声音':SFX.ready?'关闭声音':'轻点画面开启声音');
    const t=f.time;
    c.save();c.translate(800,871);
    const next=BayPrologue.starts.findIndex(x=>x>t);
    const ix=next<0?BayPrologue.starts.length-1:next-1;
    for(let i=0;i<5;i++){
      if(i<4){c.fillStyle=ix>i?gold:'#e3cb986b';c.fillRect(-76+42*i,-1,26,2)}
      star(c,(i-2)*42,0,i===ix?9:5,i===ix?cream:i<ix?gold:'#97795a')
    }
    c.restore();c.restore()
  }
  globalThis.BayCurtain=Object.freeze({flag,start,end,pause,tick,draw});
})();
