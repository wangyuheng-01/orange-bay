// One owner per held pointer. Key/button edges are consumed once per fixed
// step. Releasing over a modal and losing capture are cancellations, not casts.
(() => {
  'use strict';
  if(!globalThis.BayTiming&&typeof require==='function')require('./profile.js');
  const inRun=new Set(['play','pause','leave','level','stats','chart','provision','guide','trace','notebook']);
  // Replay commands stay semantic. The keyboard listener and painted keycaps
  // both derive from this table, without remapping mouse or touch actions.
  const code=Object.freeze({attack:'KeyJ',interact:'KeyE',special:'KeyK',orange:'KeyR',dash:'Space',summon:'KeyB'});
  const confirmTicks=Math.round(2.4/BayTiming.step);
  const pressed=Object.fromEntries(Object.entries(code).map(([action,k])=>[k,action]));
  const key=Object.freeze(Object.fromEntries(Object.entries(code).map(([action,k])=>
    [action,k==='Space'?'空格':k.slice(3)])));
  class BayControls {
    constructor(){
      this.keys=new Set();
      this.reset()
    }
    reset(){
      this.keys.clear();this.speed=0;this.queued={};
      this.stick=this.attackPointer=this.dashPointer=this.mouseId=null;
      this.cancelSignal();
      this.aim=null;this.cancelAttack=false;this.cancelCharge=false;
      this.clearEdges()
    }
    clearEdges(){
      this.attack=this.dash=this.special=this.orange=this.interact=this.summon=false
    }
    get signalProgress(){return this.signalTicks/confirmTicks}
    cancelSignal(){
      this.signalTicks=0;this.summon=false;this.signalPointer=null
    }
    get holdingAttack(){return !!this.attackPointer||this.keys.has(code.attack)}
    get holdingDash(){return this.dashPointer!==null||this.keys.has(code.dash)}
    change(from,to){
      if(!inRun.has(from)||!inRun.has(to)){this.reset();return}
      // No press may be queued by a menu. Physical holds still belong to
      // their original owners until their matching up/cancel is observed.
      if(from==='play'){
        this.cancelSignal();
        if(!this.holdingAttack)this.cancelAttack=true;
        if(!this.holdingDash)this.cancelCharge=true;
        this.queued={};this.clearEdges();
        if(!this.attackPointer)this.aim=null
      }
    }
    blur(){
      this.reset();this.cancelAttack=this.cancelCharge=true
    }
    down(code){
      if((pressed[code]==='summon'||pressed[code]==='attack')&&this.keys.has(code))return;
      this.keys.add(code);
      if(pressed[code])this[pressed[code]]=true
    }
    up(k,active){
      if(!this.keys.delete(k)||active)return;
      if(k===code.dash&&!this.holdingDash)this.cancelCharge=true;
      if(k===code.attack&&!this.holdingAttack)this.cancelAttack=true
    }
    point(id,pos,button,touch){
      if(button==='summon'){
        if(this.signalPointer===null)this.signalPointer=id
      }else if(button==='dash'){
        if(this.dashPointer===null){this.dashPointer=id;this.dash=true}
      }else if(button==='special'||button==='orange'||button==='interact'){
        this[button]=true
      }else if(touch&&!button&&pos.x<805){
        if(!this.stick)this.stick={...pos,dx:0,dy:0,id}
      }else if(!this.attackPointer){
        this.attackPointer={id,manual:button!=='attack'};
        this.attack=true;this.aim=this.attackPointer.manual?pos:null
      }
    }
    move(id,pos){
      if(this.stick?.id===id){
        const s=this.stick,dx=pos.x-s.x,dy=pos.y-s.y,d=Math.max(62,Math.hypot(dx,dy));
        s.dx=dx/d;s.dy=dy/d
      }
      if(this.attackPointer?.id===id&&this.attackPointer.manual)this.aim=pos
    }
    end(id,cancel,onSignal=false){
      if(this.signalPointer===id){
        this.signalPointer=null;
        if(cancel||!onSignal)this.cancelSignal();
        else this.summon=true
      }
      if(this.stick?.id===id)this.stick=null;
      if(this.dashPointer===id){
        this.dashPointer=null;
        if(cancel&&!this.holdingDash){this.dash=false;this.cancelCharge=true}
      }
      if(this.attackPointer?.id===id){
        this.attackPointer=null;
        if(cancel&&!this.holdingAttack){
          this.attack=false;this.aim=null;this.cancelAttack=true
        }
      }
    }
    // The last 83ms of cooldown may accept one early press. Do not
    // carry casts through menus or trigger a charge after releasing it.
    buffer(key,cd,allowed){
      if(!allowed||!Number.isFinite(cd)){delete this.queued[key];return}
      if(this[key]&&cd>BayTiming.step&&cd<=BayTiming.queueSteps*BayTiming.step){
        this.queued[key]={steps:BayTiming.queueSteps,aim:key==='special'?this.aim:null};
        this[key]=false;return
      }
      const q=this.queued[key];if(!q)return;
      if(cd<=BayTiming.step){
        if(!this[key]&&q.aim&&!this.attackPointer)this.aim=q.aim;
        this[key]=true;delete this.queued[key]
      }else if(--q.steps<=0)delete this.queued[key]
    }
    read(stage,auto,sim){
      const p=sim?.player;
      if(p){
        this.buffer('special',p.specialCd,!p.charging);
        this.buffer('orange',p.orangeCd,true);
        this.buffer('dash',p.dashCd,!p.charging&&!p.lunge&&sim.move!=='charge')
      }
      const held=(a,b)=>Number(this.keys.has(a)||this.keys.has(b));
      let x=this.stick?.dx??(held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'));
      let y=this.stick?.dy??(held('KeyS','ArrowDown')-held('KeyW','ArrowUp'));
      if(Math.hypot(x,y)<BayTiming.deadZone){this.speed=x=y=0}
      else{
        this.speed=this.speed?Math.min(1,this.speed+(1-BayTiming.startSpeed)/BayTiming.rampSteps):BayTiming.startSpeed;
        const k=this.speed/Math.max(1,Math.hypot(x,y));x*=k;y*=k;
      }
      const target=(this.attackPointer||this.attack||this.dash||this.special)&&this.aim
        ?stage.toWorld(this.aim):null;
      const input={x,y,auto,interact:this.interact,orange:this.orange,special:this.special,
        attack:this.holdingAttack||this.attack,dash:this.dash,dashHeld:this.holdingDash,
        aimX:target?.x??null,aimY:target?.y??null};
      // A release and re-press may both occur during one hit stop.
      if(this.attack&&sim?.shell?.ready)input.shellTap=true;
      // The chain can interrupt recovery, but never launch from a hold,
      // a buffered attack, automatic targeting or a cancelled pointer.
      if(this.attack&&sim?.trial?.reversal&&!this.cancelAttack)input.batTap=true;
      // Only send a confirmed command. UI arming never affects a replay.
      if(!sim?.canSummon)this.cancelSignal();
      else if(this.summon){
        if(this.signalTicks){input.summon=true;this.cancelSignal()}
        else this.signalTicks=confirmTicks
      }else if(this.signalTicks)this.signalTicks--;
      if(this.cancelCharge)input.cancelCharge=true;
      if(this.cancelAttack)input.cancelAttack=true;
      this.cancelAttack=this.cancelCharge=false;
      this.clearEdges();
      if(!this.attackPointer)this.aim=null;
      return input
    }
  }
  BayControls.code=code;
  BayControls.key=key;
  globalThis.BayControls=BayControls;
})();
