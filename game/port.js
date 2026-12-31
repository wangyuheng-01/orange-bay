// A dockside commission book. The record is independent of the current run.
(() => {
  'use strict';
  const {ink,sea,paper,rust,gold}=BayStyle,{star,ellipse,poly,path}=BayDraw;
  const A=BayHarbor,C=A.cfg,orders=['','tide','sail','storm'];
  const entries=[
    ['hull','软木救生衣','初始生命','+'+C.hull,'heal'],
    ['fin','飞鱼短靴','移动速度','+'+C.fin,'haste'],
    ['edge','珊瑚磨石','攻击伤害','+'+Math.round(100*C.edge)+'%','tiger']
  ];
  function enter(a){
    A.sync(a.port);a.pages=a.port.data.pages;a.restore=null;a.catalogue=null;
    a.message='';a.harborSpark=-10
  }
  function tip(a,text){a.message=text;a.said=a.t}
  function select(a,n){
    const k=entries[n][0];
    a.catalogue={k,price:C.prices[a.port.data[k]]};a.message='';SFX.play('click')
  }
  function archive(a){
    const text=JSON.stringify({bay:'橘子海湾',port:a.port.data},null,2);
    const link=document.createElement('a');
    link.href='data:application/json;charset=utf-8,'+encodeURIComponent(text);
    link.download='橘子海湾-港口存档-'+a.port.data.rev+'.json';
    document.body.appendChild(link);link.click();link.remove();
    tip(a,'已请求下载港口存档，请保管好文件')
  }
  function chooseFile(a){
    const el=document.createElement('input');el.type='file';el.accept='.json,application/json';
    el.onchange=async()=>{
      if(!el.files.length)return;
      try{
        const file=el.files[0];if(file.size>4096)throw Error();
        const raw=JSON.parse(await file.text()),data=A.read(JSON.stringify(raw.port));
        if(raw.bay!=='橘子海湾'||!data)throw Error();
        if(a.mode==='harbor'){a.restore=data;a.catalogue=null;a.message=''}
      }catch{tip(a,'备份无效，现有进度未变')}
    };
    el.click()
  }
  function act(a,id){
    const v=a.port;
    if(a.restore){
      if(id==='accept-save'){
        A.sync(v);
        if(A.commit(v,a.restore)){
          a.pages=v.data.pages;a.pagesLocal=BayProfile.set('v129.pages',a.pages);
          tip(a,'港口存档已恢复');SFX.play('forge')
        }
        a.restore=null
      }
      return
    }
    if(id==='export-save'){A.sync(v);archive(a);return}
    if(id==='import-save'){chooseFile(a);return}
    if(id.startsWith('slot-'))return select(a,+id.slice(-1)-1);
    if(id==='permanent'&&a.catalogue?.price){
      const {k,price}=a.catalogue;
      if(A.purchase(v,k,price)){
        a.harborSpark=a.t;SFX.play('forge');tip(a,'装备强化完成，下一次出海生效')
    }else tip(a,'请检查贝壳余额与价格，再选一次')
      a.catalogue=null;return
    }

  }
  function badge(u,x,y,w){
    const a=u.app,d=a.port.data;
    const text=(a.touch?'':'H  ')+(w<260?'港口':'绘图港  ·  永久强化')+'   '+d.bank+' 贝壳';
    const over=u.button('harbor',x,y,w,60,''),row=y-(over&&!u.lowMotion?2:0);
    BayInstruments.currency(u.c,x-w/2+45,row,17);
    u.text(text,x+18,row,w<260?19:22,over?'#fffac0':paper,ink,1.5,w-95)
  }
  function receipt(u,g){
    const a=u.app,r=a.receipt;
    badge(u,1234,78,345);
    u.flag(470,158,383,51,sea,true);
    BayInstruments.currency(u.c,319,158,17);
    u.text('贝壳入港 '+r.deposit+'   随身 '+r.purse+(r.bonus?'  通关 +'+r.bonus:''),488,158,20,gold,ink,1,295);
    if(!a.port.local)u.text('浏览器未保存，请到港口导出备份',470,614,19,rust,ink,0,363)
  }
  function orderText(g){
    const j=A.jobs[g.harbor.order];
    if(!j)return '自由出航   ·   下次可去邮差港接委托，完成后多赚贝壳';
    const progress=Math.min(C.quota,A.count(g))+' / '+C.quota;
    // The level banner shares a short line with the level number. Only
    // recommend an actual, unowned component offered in the current hand.
    if(g.state==='level'){
      const route=BayBuilds.routes.find(b=>b.id===g.harbor.order);
      const missing=route.ids.filter(id=>!g.ranks[id]);
      const prefix=j.title+'委托   ·   ';
      if(!missing.length)return prefix+j.hint+'   '+progress;
      const next=g.choices.find(c=>missing.includes(c.id));
      if(!next)return prefix+'还缺 '+missing.map(id=>g.upgrades[id].title).join(' 和 ');
      return prefix+(missing.length===2?'建议选「'+next.title+'」':'再选「'+next.title+'」就能触发联动')
    }
    return j.title+'委托   ·   '+j.hint+'   '+progress+
      (g.fare.contracts===2?'   已收 9 贝壳':g.fare.contracts?'   满 4 次再得 6 贝壳':'   首次奖 3 贝壳，满 4 次再奖 6 贝壳')
  }
  function mascot(u,t){
    const a=u.app,v=a.paint,{c}=u,x=365,y=505;
    c.save();c.translate(x,y);
    const age=a.t-a.harborSpark;
    const m=v.model,weapon=a.loadout.weapon;
    const mesh=v.use3D&&m.ready&&m.render({t,studio:true,yaw:.69+Math.sin(t*.7)*.12,headTurn:.08,
        weapon,form:0,tilt:.18,ready:{combo:1,level:0},side:1,hand:1,motion:.4,
        run:0,stride:0,dash:false,charge:-1,flashStrength:v.flash},[]);
    c.save();c.translate(0,3);c.scale(1.83,1.83);v.gear.ground(0,0,171);
    if(mesh)m.draw(c,0,0);
    else v.gear.draw(0,0,-60,1,0,null,165,t);
    c.restore();
    if(!u.lowMotion&&age<1.05)for(let j=0;j<20;j++){
      const b=.88*j+age;star(c,Math.cos(b)*(99+age*151),-123+Math.sin(b)*122-age*89,12*(1-age/1.1),'#ffed8c')
    }
    c.restore()
  }
  function draw(u){
    const {app:a,c}=u,v=a.port,d=v.data,t=u.lowMotion?0:a.t,touch=a.touch;
    const key=k=>touch?'':k+'  ';
    u.wharf();
    u.ribbon('绘图港',366,88,488,49);
    mascot(u,t);
    u.parchment(66,540,624,278,true);
    u.flag(376,542,329,53,'#78331d');
    u.text('航海手记',376,541,24,gold,ink,1,267);
    u.text('碰见陌生的东西时，停下来读一页。',377,612,26,paper,ink,1,544);
    u.button('guide-toggle',245,686,250,62,a.book.off?'首次提示  关':'首次提示  开',23);
    u.button('guide-reset',515,686,245,62,'重新提示',23);
    u.text(a.book.local===false?'提示偏好仅本次有效':touch?'航行中点手记，可重读指南与线索。':'航行中按 Q 翻阅手记，随时查阅。',377,760,22,'#b7e5db',ink,1,535);
    u.parchment(717,86,799,687);
    u.ribbon('永久强化',1115,84,406,44);
    BayInstruments.currency(c,830,160,28);
    u.text('港存贝壳  '+d.bank,870,160,31,sea,ink,0,295,'left');
    u.text('下次出海生效，试炼除外',1450,161,21,rust,ink,0,280,'right');
    u.line(772,206,683);
    entries.forEach(([k,name,what,bonus,icon],i)=>{
      const y=275+i*110,sel=a.catalogue?.k===k,n=d[k],cost=C.prices[n];
      const hot=u.zone('slot-'+(i+1),768,y-50,694,101);
      if(sel||hot)u.strokeWash(1114,y,638,97,sel?'#0d5158':'#73432a');
      const color=sel||hot?paper:ink;
      ellipse(c,838,y,44,44,'#4a2d17',gold,3);
      u.talent(icon,798,y-40,80,40);
      u.text(key(i+1)+name,907,y-17,26,color,ink,0,230,'left');
      u.text(what+'  '+bonus+' / 阶',907,y+20,20,sel||hot?gold:rust,ink,0,223,'left');
      for(let j=0;j<3;j++){
        const x=1165+j*40;
        poly(c,[x,y-17,x+13,y,x,y+17,x-13,y],j<n?'#fcac26':(sel||hot)?'#153d41':'#c69964',j<n?'#72341a':'#926133',2);
        if(j<n)star(c,x,y-2,9,'#fff7a6')
      }
      if(cost)BayInstruments.currency(c,1303,y,17);
      u.text(cost?cost+' 贝壳':'已满阶',cost?1374:1357,y,25,sel||hot?gold:sea,ink,0,102);
      if(i<2)u.line(791,y+54,641,'#bc834c')
    });
    u.line(772,559,683);
    const pick=a.catalogue,can=pick?.price&&pick.price<=d.bank;
    if(can)u.button('permanent',1116,605,440,63,key('Enter')+'花 '+pick.price+' 贝壳永久强化',25,'orange');
    else u.text(pick?(pick.price?'还差 '+(pick.price-d.bank)+' 枚贝壳':'这件装备已升满三阶'):
      a.message&&a.t-a.said<4?a.message:'选择一件装备，确认后扣款。三件效果可叠加。',1115,605,23,sea,ink,0,673);
    u.text('遇险也能带回贝壳   ·   找到真灯 +6 贝壳   ·   通关 +'+C.victory+' 贝壳',1115,662,21,rust);
    const warn=!v.local||v.recovered;
    u.text(!v.local?'存储不可用，仅本次打开有效，请导出备份':v.recovered?'存档有损坏，已尝试恢复，请核对并导出备份':
      '本机存档   ·   移动游戏文件或换浏览器前请导出',1115,711,20,warn?'#aa2b13':sea,ink,0,690);
    u.button('export-save',843,825,216,59,'导出存档',23);
    u.button('import-save',1075,825,216,59,'恢复存档',23);
    u.button('harbor',1360,825,299,69,key('H')+'返回',27,'orange');
    if(a.restore){
      const b=a.restore;u.buttons=[];c.fillStyle='#102028a8';c.fillRect(0,0,1600,900);
      u.parchment(351,251,898,386);u.ribbon('替换本地存档？',800,259,480,40);
      u.text('港存  '+d.bank+'  →  '+b.bank+' 枚贝壳',800,351,31,sea);
      u.text('恢复后   ·   救生衣 '+b.hull+'   飞鱼靴 '+b.fin+'   磨石 '+b.edge,800,406,24,ink);
      u.text('将覆盖当前港存、手记和序章进度，无法合并。',800,460,22,rust);
      u.button('harbor',621,553,262,68,'取消',26);u.button('accept-save',978,553,268,68,'确认覆盖',26,'orange')
    }
  }
  globalThis.BayPort=Object.freeze({enter,act,draw,badge,receipt,orderText})
})();
