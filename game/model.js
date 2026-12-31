// One small orthographic WebGL stage. Bone matrices and the depth buffer are
// shared by the character, the held weapon and the turntable in the armory.
(() => {
  'use strict';
  const {PI,cos,sin,hypot}=Math;
  const move=(x=0,y=0,z=0)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const scale=(x,y=x,z=x)=>[x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1];
  const X=a=>[1,0,0,0, 0,cos(a),sin(a),0, 0,-sin(a),cos(a),0, 0,0,0,1];
  const Y=a=>[cos(a),0,-sin(a),0, 0,1,0,0, sin(a),0,cos(a),0, 0,0,0,1];
  const Z=a=>[cos(a),sin(a),0,0, -sin(a),cos(a),0,0, 0,0,1,0, 0,0,0,1];
  function multiply(a,b){
    const out=new Array(16);
    for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)
      out[j+i]=a[i]*b[j]+a[4+i]*b[j+1]+a[8+i]*b[j+2]+a[12+i]*b[j+3];
    return out
  }
  const mat=(...args)=>args.reduce(multiply);
  const pos=(m,x=0,y=0,z=0)=>[0,1,2].map(i=>m[12+i]+x*m[i]+y*m[i+4]+z*m[i+8]);
  // A link is a smooth unit capsule in local Z, stretched between two joints.
  function link(a,b,r){
    const [x,y,z]=b.map((n,i)=>n-a[i]),len=hypot(x,y,z);
    return mat(move(...a),Y(Math.atan2(x,z)),X(-Math.atan2(y,hypot(x,z))),scale(r,r,len))
  }
  globalThis.BayPose={move,scale,X,Y,Z,mat,pos,link};
  const width=528,height=458,left=264,baseline=317;
  const {geomVS,geomFS,shadowVS,shadowFS}=BayMaterials;
  // World-space lights are shared by the shadow and colour passes.
  const settingSun=[-.765,.628,.143];
  const daylight=[-.50508,.75761,.41324],moonlight=[.523,.808,.272];
  const cellWidth=228,cellHeight=228,cols=8,rows=7;
  const quadVS=`#version 300 es
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  // A thin toasted outline and short-range contact shadows follow the actual
  // depth discontinuities. They don't make joint seams between touching parts.
  const quadFS=`#version 300 es
    precision highp float;
    uniform highp sampler2D depthMap;
    uniform sampler2D paintMap;
    uniform float lineWidth,night;
    out vec4 frag;

    void main(){
      vec2 texel=1./vec2(textureSize(depthMap,0));
      vec2 uv=gl_FragCoord.xy*texel,stepUV=texel*lineWidth;
      float d=texture(depthMap,uv).x;
      vec3 ink=mix(vec3(.125,.078,.138),vec3(.071,.053,.142),night);
      float outline=0.,shade=0.,edges=0.,brightSide=0.;
      const vec2 directions[8]=vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),
        vec2(.707,.707),vec2(-.707,.707),vec2(.707,-.707),vec2(-.707,-.707));
      for(int i=0;i<8;i++){
        vec2 v=stepUV*directions[i];
        float testD=texture(depthMap,uv+v*1.05).r;
        float delta=(d-testD)*960.;
        float stroke=smoothstep(4.7,18.,delta);
        outline=max(outline,stroke);
        edges+=stroke;
        brightSide+=stroke*dot(directions[i],vec2(.56,-.82));
        if(d<.999){
          float z=(d-texture(depthMap,uv+v*4.25).x)*960.;
          shade+=smoothstep(3.7,11.,z)*(1.-smoothstep(19.,54.,z));
        }
      }
      // A broken sienna line faces the sunlight. The down-facing contour
      // has a denser, violet edge. Both follow the actual projected shape.
      float fine=smoothstep(.23,2.2,brightSide);
      ink+=mix(vec3(.196,.073,.003),vec3(.02,.075,.14),night)*fine;
      if(d>.999){
        frag=vec4(ink,1.)*smoothstep(.22,2.76+1.42*fine,edges);
        return;
      }
      vec3 rgb=texture(paintMap,uv).rgb;
      rgb*=1.-shade*vec3(.033,.04,.029);
      frag=vec4(mix(rgb,ink,outline*(.19+.49*smoothstep(.36,2.92,edges))*(1.-.26*fine)),1.);
    }`;
  function program(gl,vs,fs){
    const p=gl.createProgram();
    for(const [src,type] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);gl.deleteShader(sh)
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p
  }
  class BayModel{
    constructor(){
      this.ready=false;
      const canvas=this.canvas=document.createElement('canvas');
      canvas.width=cols*cellWidth;canvas.height=rows*cellHeight;
      const gl=this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});
      if(!gl)return;
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false});
      canvas.addEventListener('webglcontextrestored',()=>this.restore());
      this.restore()
    }
    restore(){
      const gl=this.gl;
      try{
        this.cache=new Map();this.tiles=new Map();
        this.depthPass=program(gl,shadowVS,shadowFS);
        this.depthBone=gl.getUniformLocation(this.depthPass,'model');
        this.depthSun=gl.getUniformLocation(this.depthPass,'sun');
        this.lightTarget=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.lightTarget);
        this.shadowTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shadowTexture);
        gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,this.canvas.width,this.canvas.height);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
        for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
        for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadowTexture,0);
        gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow target unavailable');
        this.surface=program(gl,geomVS,geomFS);
        this.screen=program(gl,quadVS,quadFS);
        this.surfaceBone=gl.getUniformLocation(this.surface,'model');
        this.surfaceSun=gl.getUniformLocation(this.surface,'sun');
        this.inkNight=gl.getUniformLocation(this.screen,'night');
        this.box=gl.getUniformLocation(this.surface,'box');
        this.shadowTile=gl.getUniformLocation(this.surface,'shadowTile');
        this.lightZoom=gl.getUniformLocation(this.depthPass,'zoom');
        this.flash=gl.getUniformLocation(this.surface,'flash');
        this.storm=gl.getUniformLocation(this.surface,'storm');
        this.glint=gl.getUniformLocation(this.surface,'glint');
        this.shellWash=gl.getUniformLocation(this.surface,'shellWash');
        this.lineWidth=gl.getUniformLocation(this.screen,'lineWidth');
        gl.useProgram(this.surface);gl.uniform1i(gl.getUniformLocation(this.surface,'sunDepth'),2);
        this.aura=gl.getUniformLocation(this.surface,'aura');
        this.tilt=gl.getUniformLocation(this.surface,'tilt');
        this.night=gl.getUniformLocation(this.surface,'night');
        this.target=gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.target);
        this.maps=[];
        for(const [fmt,attach] of [[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
          const tex=gl.createTexture();this.maps.push(tex);
          gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.texStorage2D(gl.TEXTURE_2D,1,fmt,this.canvas.width,this.canvas.height);
          for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
          for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,attach,gl.TEXTURE_2D,tex,0)
        }
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth target unavailable');
        gl.useProgram(this.screen);
        gl.uniform1i(gl.getUniformLocation(this.screen,'paintMap'),0);
        gl.uniform1i(gl.getUniformLocation(this.screen,'depthMap'),1);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        this.ready=true
      }catch(e){this.ready=false;console.warn('3D 初始化失败，已使用手绘角色',e)}
    }
    compile(id){
      const m=new BayMesh();
      if(id.startsWith('arm:')){
        const [,weapon,f]=id.split(':');BayArms3D(m,weapon,Number(f))
      }else if(id.startsWith('lord:'))BayLords.build(m,id.slice(5));
      else if(id.startsWith('mob:'))BayBeasts.build(m,id);
      else if(id.startsWith('land:'))BayLandmarks.build(m,id);
      else BayOtter3D(m,id);
      const gl=this.gl,vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW);
      for(const [i,n,off] of [[0,3,0],[1,3,12],[2,4,24],[3,1,40]]){
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,off)
      }
      const obj={vao,count:m.data.length/11};
      this.cache.set(id,obj);return obj
    }
    part(id,transform){
      const gl=this.gl,o=this.cache.get(id)||this.compile(id);
      gl.bindVertexArray(o.vao);gl.uniformMatrix4fv(this.bone,false,transform);
      gl.drawArrays(gl.TRIANGLES,0,o.count)
    }
    // One atlas per frame lets Canvas sort all models with the hand-painted
    // scenery. The first four columns and rows are reserved for the hero.
    render(state,actors=[]){
      if(!this.ready)return false;
      const gl=this.gl;
      // Keep the planted point fixed. Spend the same tile on a smaller
      // volume for the reversal, leaving room for the spear tip and scarf.
      const crop=(state.duel&&state.swing?.bat?state.lens:0)||0;
      const span=this.span=width-(state.weapon==='spear'?72:138)*crop;
      const high=this.high=height*span/width;
      const ratio=state.studio?3:cellWidth*4/span;
      this.hWidth=Math.round(span*ratio);this.hHeight=Math.round(high*ratio);
      this.tiles.clear();
      // Collect the rig once. Both passes must see the exact same pose.
      const parts=[];
      const rig={part:(name,m)=>parts.push([name,m])};
      this.pose=BayRig(rig,state);
      const big=cellWidth*4;
      const tiles=[{x:0,y:0,size:big,start:0,end:parts.length,flash:0}];
      // Commanders and the final king are mutually exclusive. Give either
      // the existing double-size slot without growing the shared atlas.
      let count=0,king=null;
      // The duel cannot exceed nine ordinary crabs and one commander.
      // Spend the unused cells on contours without growing the WebGL atlas.
      const close=state.duel&&actors.length<=10;
      const small=340;
      // In the storm bay the giant has its own half of the upper row.
      // Up to ten bystanders fit in the two strips below, even if no
      // commander is present. Keep both light and paint atlases unchanged.
      const featured=close&&state.storm&&!state.studio;
      const closeup=(state.closeup??1)>1.21||state.swing?.bat;
      const captainRes=closeup?big:616;
      for(const {o,e,dead,approach} of actors){
        const large=!king&&(e?.type==='boss'||!!e?.captain||!!e?.lord);
        if(!large&&count>=cols*rows-20)continue;
        const index=large?46:count<16?4+Math.floor(count/4)*8+count%4:count<30?count+16:count+18;
        let x=(index%cols)*cellWidth,y=Math.floor(index/cols)*cellHeight;
        let size=large?cellWidth*2:cellWidth;
        if(featured){
          if(large){x=big;y=0;size=captainRes}
          else{x=count%5*small;y=big+Math.floor(count/5)*small;size=small}
        }else if(close){
          if(large){x=big;y=small*3}
          else{
            size=small;
            x=(count<6?big:0)+count%2*small;
            y=(count<6?0:big)+Math.floor((count%6)/2)*small
          }
        }
        const start=parts.length;
        if(o)BayLandmarks.pose(rig,o,state.t);
        else if(e.lord)BayLords.pose(rig,e,state.t,dead||0);
        else BayBeasts.pose(rig,e,state.t,dead||0,approach,state.storm,state.islet);
        const slot={x,y,size,start,end:parts.length,flash:e&&!dead ? .76*(state.flashStrength??1)*Math.min(1,Math.max(0,(e.flash-.043)/.049)) : 0};
        if(close&&e&&!large)slot.wash=e.elite?1:e.id%3===1?-.91:e.id%3===2?.45:0;
        if(large)king=slot;else count++;
        tiles.push(slot);
        this.tiles.set(o||e,[x,this.canvas.height-y-size,size])
      }
      const drawRange=({start,end})=>{
        for(let j=start;j<end;j++)this.part(parts[j][0],parts[j][1])
      };
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.lightTarget);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.depthPass);this.bone=this.depthBone;
      const sun=state.storm?settingSun:state.night?moonlight:daylight;
      gl.uniform3fv(this.depthSun,sun);
      for(const tile of tiles){
        gl.viewport(tile.x,tile.y,tile.size,tile.size);
        gl.uniform1f(this.lightZoom,tile===tiles[0]?1:1.72);
        drawRange(tile)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.target);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.surface);this.bone=this.surfaceBone;
      gl.uniform3fv(this.surfaceSun,sun);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.shadowTexture);
      gl.uniform1f(this.tilt,state.tilt??.36);gl.uniform1f(this.night,state.night?1:0);
      gl.uniform3fv(this.aura,state.aura||[0,0,0]);
      gl.uniform1f(this.storm,state.storm?1:0);
      const swing=state.storm&&state.swing;
      const heat=swing&&(state.weapon==='hammer'||swing.bat)?
        Math.max(0,1-Math.abs(swing.t-(swing.windup??0))/.143)*(swing.bat?1:.32)*(state.flashStrength??.72):0;
      gl.uniform4f(this.glint,...this.pose.tip,heat);
      gl.uniform3f(this.box,span/2,high/2,baseline-height/2);
      for(const tile of tiles){
        const {x,y,size,flash}=tile,hero=tile===tiles[0];
        if(tile===tiles[1]){
          gl.uniform3f(this.aura,0,0,0);
          gl.uniform4f(this.glint,0,0,0,0);
          gl.uniform3f(this.box,104,112,66)
        }
        gl.viewport(x,y,hero?this.hWidth:size,hero?this.hHeight:size);
        gl.uniform4f(this.shadowTile,x,y,size,hero?1:1.72);
        gl.uniform1f(this.shellWash,tile.wash||0);
        gl.uniform1f(this.flash,flash);
        drawRange(tile)
      }
      gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(this.screen);
      gl.uniform1f(this.inkNight,state.night?1:0);
      for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.maps[i])}
      const shade=(x,y,w,h,stroke)=>{
        gl.viewport(x,y,w,h);gl.uniform1f(this.lineWidth,stroke);
        gl.drawArrays(gl.TRIANGLES,0,3)
      };
      shade(0,0,this.hWidth,this.hHeight,ratio*1.85);
      if(close){
        for(let j=1;j<tiles.length;j++){
          const {x,y,size}=tiles[j];
          const line=size===small?2.59:featured?size*.00631:3.35;
          shade(x,y,size,size,line)
        }
        return true
      }
      if(count)shade(4*cellWidth,0,4*cellWidth,Math.ceil(Math.min(16,count)/4)*cellHeight,1.95);
      if(count>16)shade(0,cellHeight*4,this.canvas.width,Math.ceil((count-16+(count>30?2:0))/8)*cellHeight,1.95);
      if(king)shade(king.x,king.y,king.size,king.size,2.97);
      return true
    }
    actor(c,obj,x,y,k=1){
      const at=this.tiles.get(obj);
      if(!at)return false;
      // Exclude the transparent gutter at the atlas tile boundary. Mipmaps
      // used by Canvas at small scales mustn't pick up the neighbouring tile.
      const pad=8,dx=208*pad/at[2],dy=224*pad/at[2];
      c.drawImage(this.canvas,at[0]+pad,at[1]+pad,at[2]-2*pad,at[2]-2*pad,
        x-(104-dx)*k,y-(178-dy)*k,(208-2*dx)*k,(224-2*dy)*k);
      return true
    }
    // (x,y) is the planted point on the ground, not the head's centre.
    draw(c,x,y,k=1){
      // Keep the hero blit inside the transparent gutter too. Fractional
      // zoom can sample a row outside the viewport when Canvas minifies it.
      const pad=3,dx=this.span*pad/this.hWidth,dy=this.high*pad/this.hHeight;
      const heel=baseline-(height-this.high)*.5;
      c.drawImage(this.canvas,pad,this.canvas.height-this.hHeight+pad,this.hWidth-2*pad,this.hHeight-2*pad,
        x-(this.span/2-dx)*k,y-(heel-dy)*k,(this.span-2*dx)*k,(this.high-2*dy)*k)
    }
  }
  globalThis.BayModel=BayModel;
})();

