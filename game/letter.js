// The post boat's lost signal. No renderer, DOM, card or spawn RNG.
(() => {
  'use strict';
  const {hypot,cos,sin,atan2,PI,floor,min,max,round}=Math;
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const cfg=Object.freeze({reach:134,ring:247,pad:81,timeout:13,step:.56,resolve:1.95,
    orders:[120,200],markRadius:125,warning:1.16,damage:13});
  const clues=Object.freeze({
    turtle:'小龟背上画着一把白伞，伞面朝下',
    chest:'箱底的旧海图上，有盏灯是后来添的',
    idol:'碑上有人刻了句「退潮时别抬头」',
    trade:'船夫说，修伞的苍鹭昨晚又来过',
    fish:'鱼嘴里卡着截伞骨，上面刻满了短横',
    beacon:'值夜簿最后一行写着「谁点的灯？」'
  });
  function setup(g){
    const p=g.player,tau=PI*2;
    const roll=BayRandom.stream('event',((g.seed??0)^Math.imul(g.stage,71413)^0x524acaa9)>>>0);
    const sites=g.explore.sites;
    const reserved=[...g.props,...g.shrines,...g.camps,...g.regions.nodes];
    // Probe rings, not thousands of failed random points at a crowded landing.
    const a=tau*roll();let at;
    search:for(let radius=1080;radius<=g.width;radius+=110){
      for(let j=0;j<72;j++){
        const angle=a+tau*j*29/72;
        const q={x:round(p.x+cos(angle)*radius),y:round(p.y+sin(angle)*radius)};
        if(q.x<530||q.x>g.width-530||q.y<550||q.y>g.height-550)continue;
        if(sites.some(n=>dist(q,n)<820||n.target&&dist(q,n.target)<450))continue;
        if(reserved.some(n=>dist(q,n)<545))continue;
        at=q;break search
      }
    }
    if(!at)throw Error('No space for post buoy');
    const answer=floor(roll()*3),tilt=roll()*.65-.33;
    const lamps=Array.from({length:3},(_,i)=>{
      const theta=tilt-PI/2+tau*i/3;
      return {x:round(at.x+cfg.ring*cos(theta)),y:round(at.y+cfg.ring*sin(theta)),kind:'float'}
    });
    const night=g.stage===2;
    g.letter={...at,id:607,kind:'letter',name:night?'暗灯邮标':'回音邮标',
      desc:night?'夜里的邮船怕见光':'邮船会应钟',
      hint:night?'老船夫说，夜里送信过暗礁，哪怕听见钟声也不敢点灯。':'老船夫说，白天钟楼每响一声，送信的船都会闪一下灯。',
      r:cfg.reach,answer,lamps,night,secret:true,phase:'idle',at:0,done:false,seen:false,
      visits:0,retryAt:0,clues:[],misses:0,lured:0,issued:0,order:null,strikes:0,stopped:0}
  }
  function stats(g){
    const {x,y,answer,seen,phase,done,clues,misses,visits,lured,issued,strikes,stopped}=g.letter;
    return {x,y,answer,seen,phase,done,clues:clues.slice(),misses,visits,lured,issued,strikes,stopped}
  }
  function find(g,site){
    const o=g.letter;
    if(!Object.hasOwn(clues,site.kind)||o.clues.includes(site.kind))return;
    o.clues.push(site.kind);
    o.foundAt=g.time;
    // All three clues have value, including a clue found after solving.
    // Each encounter gives a tangible interruption of the false order.
    o.quietUntil=g.time+12;
    o.story=clues[site.kind]+'  ·  '+(o.done?'已辨出真灯':
      o.clues.length===1?'假灯旁添了红叉':o.clues.length===2?'又认出一盏假灯':'能多看一会儿灯了');
  }
  function start(g,o,api){
    o.until=g.time+cfg.timeout+(o.clues.length===3?6:0);
    o.beat=0;o.armed=false;
    api.cue(g,o,o.hint,'start')
  }
  function fake(o,i){
    if(i===o.answer)return false;
    return ((i-o.answer+3)%3)<=o.clues.length||o.last===i
  }
  function beats(o,i){
    if(o.night)return i===o.answer?0:3;
    return i===o.answer?3:(i+3-o.answer)%3
  }
  function solve(g,o,api){
    const age=g.time-o.at;
    if(g.time>o.until||dist(o,g.player)>548)return api.fail(g,o,g.time>o.until?'没来得及选灯':'离邮标太远了');
    if(o.beat<3&&age>=.22+o.beat*cfg.step){
      o.beat++;g.emit('discover',o,{tone:'post'});
    }
    if(!o.armed&&age>=cfg.resolve){
      o.armed=true;g.emit('discover',o,{tone:'stone'})
    }
    if(!o.armed)return;
    const i=o.lamps.findIndex(n=>dist(n,g.player)<=cfg.pad);
    if(i<0)return;
    if(i!==o.answer){
      o.misses++;o.last=i;
      return api.fail(g,o,o.night?'它一听见钟声就亮了，暴露了行踪':'这盏灯漏应了钟声，是盏假灯')
    }
    const clue=o.night?'值夜簿里夹了根苍鹭的羽毛':'灯罩里有人写了个倒着的「十三」';
    api.finish(g,o,clue);
    g.explore.note.text+=g.survey?'   +'+BayHarbor.cfg.letter+' 贝壳':'  ·  防反时机更宽松了';
    g.emit('discover',o,{tone:'trueBell'});
    o.order=null
  }
  // Only ordinary aggroed shore creatures answer the counterfeit signal.
  // Motion already committed to a rush, a stun or a cast stays with BaySim.
  function eligible(e){
    return e.hp>0&&e.aggro&&e.roam&&!e.neutral&&!e.huntId&&!e.elite&&!e.hunter&&!e.raider&&
      !e.captain&&!e.lord&&!e.nestId&&!e.winding&&!e.rush
  }
  function decoy(g,e,dt){
    const o=g.letter;
    if(!eligible(e))return false;
    if(o.order?.owner===e){
      e.angle=atan2(g.player.y-e.y,g.player.x-e.x);
      e.dir=cos(e.angle)<0?-1:1;
      return true
    }
    if(o.phase!=='active'||dist(e,o)>590)return false;
    if(e.postVisit!==o.visits){
      e.postVisit=o.visits;e.falseTarget=(o.answer+1+(e.id%2))%3;o.lured++
    }
    const q=o.lamps[e.falseTarget],d=dist(q,e);
    e.angle=atan2(q.y-e.y,q.x-e.x);e.dir=cos(e.angle)<0?-1:1;
    if(d>45){
      const stride=min(e.speed*dt,d-45)/d;
      e.x+=(q.x-e.x)*stride;e.y+=(q.y-e.y)*stride
    }
    return true
  }
  function pulse(g,o,target,n){
    const p=g.player;
    o.order={owner:target,index:n,x:p.x,y:p.y,at:g.time,due:g.time+cfg.warning};
    g.emit('discover',target,{tone:'warn'})
  }
  function step(g,api){
    const o=g.letter,p=g.player;
    if(!o.seen&&dist(p,o)<649){
      o.seen=true;
      if(!g.explore.active&&(!g.explore.note||g.time-g.explore.note.at>2))
        api.cue(g,o,o.name+'  ·  '+o.hint,'find')
    }
    const mark=o.order;
    if(o.done||g.explore.active||g.time>=g.bossAt-4||o.quietUntil>g.time||g.hunt?.active||
       g.front?.tell||g.regions?.trial||g.encounter?.hostile){
      // Defer only unspent orders. Cancelling the second warning must
      // never replay a first pulse that already damaged the player.
      if(mark){o.order=null;if(mark.index===1)o.issued--}
      return
    }
    if(mark){
      const e=mark.owner;
      if(!eligible(e)||!g.enemies.includes(e)||dist(p,e)>760){
        o.order=null;o.stopped++;api.cue(g,p,'提灯落地，脚下的红圈也散了。','stone');return
      }
      if(g.time>=mark.due){
        o.strikes++;o.order=null;o.wake={x:mark.x,y:mark.y,at:g.time};
        g.emit('discover',mark,{tone:'smash'});
        if(dist(mark,p)<=cfg.markRadius)g.hurt(cfg.damage,{x:mark.x,y:mark.y,omen:'假灯驱逐令',move:'逐潮'});
        if(mark.index===1&&g.state==='play'&&e.hp>0)pulse(g,o,e,2)
      }
      return
    }
    if(o.issued>=cfg.orders.length||g.time<cfg.orders[o.issued])return;
    const e=g.enemies.find(e=>eligible(e)&&!e.stun&&!e.rest&&!e.freeze&&dist(e,p)<=460);
    if(!e)return;
    o.issued++;pulse(g,o,e,1)
  }
  globalThis.BayLetter=Object.freeze({cfg,clues,setup,stats,find,start,fake,beats,solve,decoy,step});
})();
