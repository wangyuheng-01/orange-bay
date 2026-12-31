// Inspect the exact same rig, equipment and contact timing used during play.
(() => {
  'use strict';
  const {cos,sin,PI,max,min}=Math;
  const {ellipse,star,unit}=BayDraw;
  const moves=[['横扫','上挑','跃起震地'],['穿刺','横切','三路突刺'],['单发','双发','重炮']];
  class BayStudio{
    constructor(weapon){
      this.weapon=weapon;this.form=0;this.time=-1;this.yaw=.85;
      this.drag=null;this.slow=false;this.swing=null;this.playhead=0;this.hold=0;
      this.ready={combo:1,level:0}
    }
    command(id){
      if(id==='slow'){this.slow=!this.slow;return}
      if(id==='try'){this.time=0;this.hold=0;this.swing=null;this.last=-1;this.ready.level=0;return}
      if(id.startsWith('demo')){
        this.weapon=BayWeapons.ids[+id.at(-1)];
        this.swing=null;this.time=-1;this.yaw=.85;this.ready.level=0;
      }
      if(id.startsWith('form'))this.form=Number(id.at(-1));
    }
    tick(dt){
      if(this.hold>0){this.hold=max(0,this.hold-dt);return}
      const step=dt*(this.slow?.43:1);
      this.playhead+=step;
      if(this.time<0)return;
      const idx=BayWeapons.ids.indexOf(this.weapon);
      const {interval,windup}=BaySim.weapons[this.weapon];
      const before=this.time;
      this.time+=step;
      const j=Math.floor(this.time/interval);
      if(j>2){this.swing=null;this.time=-1;this.ready.level=0;return}
      const t=this.time-interval*j,contact=windup[j];
      if(j!==this.last){
        this.last=j;
        if(idx!==2)SFX.play(idx===0?'swing':j===1?'slash':'stab',.85)
      }
      if(before<interval*j+contact&&t>=contact){
        const profile=BayFeel.contact(['melee','spear','pearl'][idx],j+1,idx===0&&j===1);
        this.time=interval*j+contact;this.hold=profile.stop;
        SFX.play(idx===2?'cannon':j===2&&idx===0?'slam':profile.sound,.78)
      }
      const age=this.time-interval*j;
      if(age>=contact+BayFeel.motion.settle){
        this.ready.combo=j+1;
        this.ready.level=j===2?0:1-Math.exp(-BayFeel.motion.brace*(age-contact-BayFeel.motion.settle))
      }
      this.swing=age>contact+.3?null:{t:age,combo:j+1,weapon:this.weapon,windup:contact,
        contact:idx===2?null:{time:contact,power:1}}
    }
    draw(ui){
      const {c,app}=ui,{model,gear}=app.paint;
      const ink='#411d10',cream='#fff5cf',i=BayWeapons.ids.indexOf(this.weapon),t=this.playhead;
      ui.backdrop(null,'armory');
      const x=534,y=624;
      ui.frame(62,95,1476,696,50,ui.gradient(110,668,'#167b7e','#043e51','#052e3a'));
      c.save();ui.box(76,109,963,668,39);c.clip();
      c.drawImage(ui.a.coast,1330,500,1870,1300,76,109,963,668);
      const spot=c.createRadialGradient(503,413,30,503,413,579);
      spot.addColorStop(0,'#fff5ace6');spot.addColorStop(.56,'#ffefbb9a');spot.addColorStop(1,'#143f426b');
      c.fillStyle=spot;c.fillRect(76,109,963,668);
      for(let j=0;j<21;j++){
        let a=sin(t*2.55+1.423*j);
        if(a>.15)star(c,107+j*339%882,147+j*187%473,a*8,'#fffde2')
      }
      const stand=(dy,r,h,col)=>ellipse(c,x+12,y+dy,r,h,col);
      stand(41,368,99,'#5c3d2444');stand(29,361,100,'#542e1b');
      stand(23,358,101,'#bd6821');stand(16,358,101,'#ffd26c');stand(12,358,101,'#146363');
      stand(4,358,101,'#603f24');stand(0,357,101,'#ffe391');stand(0,350,98,'#097981');
      stand(0,342,94,'#47baba');stand(0,328,90,'#f7e699');
      stand(0,323,88,ui.gradient(y-88,177,'#229293','#62d6c5'));
      for(let j=0;j<16;j++){
        const a=PI*j/8+this.yaw;star(c,x+12+335*cos(a),y+92*sin(a),j%4?3.3:7.5,'#fff9c9')
      }
      const target=this.time<0?0:unit(min(this.time/.16,(BaySim.weapons[this.weapon].interval*3-this.time)/.22));
      const k=[2.53,2.26,2.56][i]-target*target*(3-2*target)*[.76,.54,.48][i];
      if(model.render({t,yaw:this.yaw,weapon:this.weapon,form:this.form,swing:this.swing,ready:this.ready,tilt:.255,studio:true})){
        const {tip,air}=model.pose;
        c.save();c.globalAlpha=.61-.34*unit(air/60);
        c.drawImage(gear.shadow,x-157,y-46,324,92);c.restore();
        model.draw(c,x,y,k);
        const s=this.swing;
        if(s&&s.t>=s.windup&&s.t-s.windup<.136){
          const u=1-(s.t-s.windup)/.136;
          const px=x+tip[0]*k,py=y-(tip[1]*cos(.255)-tip[2]*sin(.255))*k;
          star(c,px,py,(s.combo===3?37:24)*u,'#fff5a5');
          for(let j=0;j<6;j++){
            const a=j*PI/3+1,r=(1.5-u)*70;
            star(c,px+r*cos(a),py+r*sin(a),7*u,'#fffcec')
          }
        }
      }
      c.restore();
      ui.frame(586,43,428,90,45);
      ui.text('海湾试招台',800,88,44,'#ffe692',ink,5);
      for(const d of [-1,1])star(c,800+d*157,88,12);
      ui.box(332,724,425,41,21,'#043c43d8','#ffe19b',2);
      ui.text('左右拖动旋转    ·    空格试招',544,745,21,cream);
      ui.zone('rotate',83,139,945,576);
      ui.text('选择武器',1093,171,30,'#ffe47c',ink,4,317,'left');
      BayWeapons.ids.forEach((w,n)=>{
        const y=208+87*n,over=ui.zone('demo'+n,1085,y,395,73),sel=this.weapon===w;
        ui.box(1085,y+3,395,73,21,'#092e34');
        ui.box(1085,y,395,73,21,sel?ui.gradient(y,73,'#fff7c2','#ffc661'):over?'#097279':'#135461',sel?'#ffe686':'#529593',sel?4:2);
        gear.icon(w,this.form,1154,y+36,n===1?108:88,-.29);
        ui.text(BayWeapons.names[w],1223,y+37,27,sel?ink:cream,ink,0,197,'left');
        if(sel)ui.check(1444,y+36)
      });
      ui.text('武器外观',1093,505,28,'#ffe781',ink,3,240,'left');
      for(let j=0;j<3;j++){
        const x=1084+135*j,over=ui.zone('form'+j,x,539,124,58),sel=this.form===j;
        ui.box(x,539,124,58,18,sel?'#fcd36d':over?'#158087':'#06505c',sel?'#fff0ae':'#548f93',sel?4:2);
        ui.text(BayWeapons.forms[j],x+62,569,23,sel?ink:cream)
      }
      ui.text('外观仅供预览，实战中通过强化切换',1282,635,19,'#b9ece1',ink,0,395);
      ui.text(moves[i].join('    ·    '),1282,707,24,cream,ink,2,394);
      ui.button('back',226,841,226,64,'返回武器库',25);
      ui.button('slow',489,841,208,64,this.slow?'慢动作  开':'慢动作  关',24,this.slow?'orange':'teal');
      ui.button('try',790,841,297,77,this.time<0?'试试三连击':'再试一次',32,'orange');
      ui.button('take',1282,841,313,68,'选用这把武器',27)
    }
  }
  globalThis.BayStudio=BayStudio
})();
