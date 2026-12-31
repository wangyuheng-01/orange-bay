// Pigments are authored in sRGB. Pattern coordinates are local to each part
// so the grain stays on a sleeve or blade while the character turns.
(() => {
  'use strict';
  const light=`
    uniform vec3 sun;
    vec3 lightPos(vec3 p){
      vec3 right=normalize(vec3(sun.z,0.,-sun.x));
      p-=vec3(0.,84.,0.);
      return vec3(dot(right,p)/242.,dot(cross(sun,right),p)/242.,-dot(sun,p)/388.);
    }
  `;
  const shadowVS=`#version 300 es
    layout(location=0) in vec3 point;
    uniform mat4 model;
    uniform float zoom;
    ${light}
    void main(){
      vec3 p=lightPos((model*vec4(point,1.)).xyz);
      gl_Position=vec4(p.xy*zoom,p.z,1.);
    }`;
  const shadowFS=`#version 300 es
    precision highp float;
    void main(){}`;
  const geomVS=`#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 pigment;
    layout(location=3) in float material;
    uniform mat4 model;
    uniform vec3 box;
    uniform float tilt;
    out vec3 norm,world,local,raw;
    flat out int kind;
    out vec4 tint;
    void main(){
      float c=cos(tilt),s=sin(tilt);
      mat3 view=mat3(1,0,0,0,c,s,0,-s,c);
      world=(model*vec4(point,1.)).xyz;
      vec3 size=vec3(length(model[0].xyz),length(model[1].xyz),length(model[2].xyz));
      norm=view*mat3(model)*(normal/max(vec3(.0001),size*size));
      raw=normal;
      local=point*size;
      tint=pigment;kind=int(material+.5);
      vec3 p=view*world;
      gl_Position=vec4(p.x/box.x,(p.y-box.z)/box.y,-p.z/480.,1.);
    }`;
  const geomFS=`#version 300 es
    precision highp float;
    in vec3 norm,world,local,raw;
    flat in int kind;
    in vec4 tint;
    out vec4 result;
    uniform vec3 aura;
    uniform float night,tilt,flash,shellWash,storm;
    uniform vec4 glint; // hammer-head light in world coordinates, intensity
    uniform vec4 shadowTile; // x, y, width in pixels and orthographic zoom

    uniform highp sampler2DShadow sunDepth;
    ${light}
    float hash(vec2 p){
      vec3 f=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      f+=dot(f,f.yzx+33.33);
      return fract((f.x+f.y)*f.z);
    }
    float noise(vec2 p){
      vec2 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
      return mix(mix(hash(a),hash(a+vec2(1,0)),t.x),
                 mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),t.x),t.y);
    }
    float shadow(float l){
      vec3 q=lightPos(world);
      q.xy*=shadowTile.w;
      q=q*.5+.5;
      vec2 delta=1./vec2(textureSize(sunDepth,0));
      float stepSize=484./(shadowTile.z*shadowTile.w);
      q.xy=(shadowTile.xy+clamp(q.xy*shadowTile.z,vec2(2.),vec2(shadowTile.z-2.)))*delta;
      q.z-=(.97+2.05*(1.-max(l,0.)))*stepSize/776.;
      vec2 r=1.2*delta;
      float a=texture(sunDepth,q);
      a+=texture(sunDepth,q+vec3(r.x,r.y*.32,0));
      a+=texture(sunDepth,q+vec3(-r.x*.32,r.y,0));
      a+=texture(sunDepth,q+vec3(-r.x,-r.y*.32,0));
      a+=texture(sunDepth,q+vec3(r.x*.32,-r.y,0));
      return a*.2;
    }
    void main(){
      vec3 n=normalize(norm), normal=normalize(raw);
      float c=cos(tilt),s=sin(tilt);
      vec3 ldir=mat3(1,0,0,0,c,s,0,-s,c)*sun;
      float l=dot(n,ldir);
      float lit=shadow(l);
      float gloss=tint.a;
      vec3 base=tint.rgb;
      // Restrict palette shifts to the crab's nacre. Same material on the
      // hero's hammer always uses its original ivory and coral pigments.
      if(kind==6 && shellWash!=0.){
        float violet=smoothstep(.015,.12,base.b-base.g);
        base=mix(base,base*(shellWash<0.?vec3(.70,1.08,1.13):vec3(1.06,1.02,.73)),violet*abs(shellWash));
      }
      float fres=1.-clamp(n.z,0.,1.),rim=fres*fres;
      vec3 halfDir=normalize(ldir+vec3(0.,0.,1.));
      float spec=max(0.,dot(n,halfDir));
      float halo=max(0.,-.68*n.x+.8*n.y);
      float sky=max(0.,.98*n.x+.2*n.y);
      vec3 reflection=reflect(vec3(0.,0.,-1.),n);
      // Rotated planes give a continuous grain on all but the steepest slopes.
      vec2 uv=local.xy+vec2(.38,-.52)*local.z;
      // Use the fruit's local axes so the stippling stays on the skin.
      if(kind==7)uv=local.xz*(1.44-.006*local.y);
      // Filter marks at the footprint of the final sprite. The intermediate
      // head atlas alone has nearly twice as many texels as the game view.
      float footprint=length(fwidth(uv))*max(1.,shadowTile.z/560.);
      float fine=1.-smoothstep(.7,1.74,footprint);
      // A moving cap in combat projects into fewer fragments than in the
      // armory. Keep large planes of colour, fade the smaller paint strokes.
      float peelDetail=.83-.46*smoothstep(.5,.86,length(fwidth(local)));
      float wash=noise(uv*.096)-.5;
      float tooth=(noise(uv*.68)-.5)*fine;
      // A broad wash and two soft value steps preserve the local colour
      // in shade. The beach reflects warm sand, the reef blue water.
      // Broken strokes sit in the material coordinates, never in screen space.
      // Short, grouped marks push the boundaries of the large value shapes.
      vec2 brush=vec2(uv.x+.47*uv.y,uv.y-.41*uv.x);
      float daub=noise(brush*vec2(.09,.247)+wash*1.1)-.5;
      float stroke=smoothstep(.076,.204,daub)-smoothstep(.122,.254,-daub);
      float facing=l+(.18*wash+.114*daub+.061*stroke)*(kind==7?peelDetail:1.);
      float light=.19*smoothstep(-.55,.86,facing)
        +.46*smoothstep(.003,.114,facing)+.35*smoothstep(.545,.65,facing);
      float down=max(0.,-n.y);
      vec3 bounce=mix(vec3(.194,.115,.051),vec3(.04,.115,.21),night)*down
        +vec3(.026,.077,.149)*mix(sky,halo,night);
      vec3 shade=mix(vec3(.607,.467,.655),vec3(1.197,1.097,.958),light);
      vec3 rgb=base*(shade+bounce);
      vec3 edging=mix(vec3(1.,.72,.32)*halo+vec3(.38,.78,.99)*sky,
        vec3(.20,.79,1.)*halo+vec3(.67,.78,1.)*sky,night);
      float paint=wash*.105+tooth*.037+stroke*.079;
      // fur: layered directional strokes rather than a single smooth specular.
      if(kind==1){
        vec2 comb=vec2(local.x+.48*local.z,local.y-.19*local.z);
        comb.x+=.014*local.y*local.x+.64*sin(local.y*.22)+wash*1.7;
        float clump=noise(comb*vec2(.23,.103))-.5;
        float strand=noise(comb*vec2(.89,.24)+clump*1.35)-.5;
        float fur=.19*clump+strand*(.033+.069*fine);
        float silk=smoothstep(.04,.37,strand+.40*clump);
        rgb*=1.+fur+.055*wash;
        rgb+=vec3(1.,.72,.39)*(.024+.058*silk)*smoothstep(.28,.83,l);
        rgb+=edging*smoothstep(.52,.79,fres+fur)*(.20+.64*fur);
        // Lift the cream muzzle under the peel's shadow. The short fur
        // scatters light here, even if the sun cannot see the surface.
        lit=mix(lit,1.,.22+.27*smoothstep(.58,.84,base.g));
        gloss=.012;
      }else if(kind==2){
        // Two thread directions and a broad, soft cloth sheen at grazing angles.
        vec2 fibre=vec2(uv.x+.26*uv.y,uv.y-.26*uv.x);
        float rib=sin(2.61*fibre.x)*sin(2.46*fibre.y);
        float weave=noise(fibre*vec2(.82,.18))+noise(fibre*vec2(.2,.91))-1.;
        rgb*=1.+.081*weave+.035*rib*fine+.174*wash;
        rgb+=vec3(.096,.096,.15)*rim*(.61+.44*halo);
        rgb+=vec3(.092,.116,.086)*smoothstep(.59,.79,facing)*lit;
        gloss=.006;
      }else if(kind==3){
        // Warm brushed metal with a cool reflected sky, dark horizon and sharp bevels.
        float env=reflection.y+.19*reflection.x+.04*tooth;
        float band=smoothstep(-.28,.03,env)-smoothstep(.07,.26,env);
        float edge=smoothstep(.49,.6,env)-smoothstep(.61,.83,env);
        rgb=base*(.58+.28*light+.31*smoothstep(-.36,.48,env)-.34*band);
        rgb+=vec3(.198,.19,.14)*edge+vec3(.14,.112,.076)*smoothstep(.72,.95,env);
        rgb+=vec3(.19,.31,.33)*rim*sky+vec3(.24,.09,.012)*max(0.,-env);
        rgb*=1.+.081*(noise(uv*vec2(.12,.77))-.5)*fine;
        rgb+=vec3(.07,.16,.22)*smoothstep(.52,.80,env)*(.4+.6*night);
        gloss=.234;
      }else if(kind==4||kind==9){
        float caustic=pow(max(0.,dot(n,normalize(vec3(.21,-.77,.63)))),6.);
        rgb+=vec3(.31,.74,.86)*caustic*.30+vec3(.32,.42,.48)*rim*.61;
        rgb+=vec3(.87,.94,.92)*smoothstep(.961,.979,spec+.041*daub)*(kind==9?.22:.37);
        rgb*=1.+(kind==9?.112:.22)*wash;
        gloss=kind==9?.046:.282;
      }else if(kind==5||kind==11){
        float grain=noise(vec2(uv.x*.09,uv.y*.9+wash*2.6))-.5;
        rgb*=1.+.42*grain+wash*.22;
        if(kind==11)rgb*=.89+.11*smoothstep(.02,.21,fract(uv.x*.15+uv.y*.057));
        gloss=.12;
      }else if(kind==6){
        float nacre=dot(normal,vec3(.31,.43,.59))*5.+length(local.xy)*.17+wash*.66;
        rgb*=.96+.082*wash+.032*sin(nacre*2.9);
        rgb+=vec3(.078,.139,.185)*(.5+.5*cos(nacre+vec3(0.,2.,4.)));
        rgb+=vec3(.14,.112,.092)*smoothstep(.924,.963,spec+daub*.057)+edging*rim*.13;
        gloss=.028;
      }else if(kind==7){
        float cell=noise(uv*.48+wash*.4);
        float pore=(1.-smoothstep(.13,.315,cell))*(.33+.67*fine);
        float peelMark=stroke+.65*smoothstep(.02,.16,wash);
        paint*=peelDetail;
        rgb*=vec3(1.,.96,.86)+(vec3(.115,.18,.07)*wash-pore*vec3(.055,.183,.085))*peelDetail;
        rgb+=vec3(.038,.059,.019)*peelMark*peelDetail;
        rgb+=vec3(.082,.062,.025)*smoothstep(.45,.75,facing)*(1.-pore*peelDetail);
        // Dry brush over the high shoulder of the peel, just below the leaf.
        // Its edges stay in object space and break up the spherical highlight.
        rgb+=vec3(.15,.113,.079)*smoothstep(.86,.943,facing+.11*stroke*peelDetail);
        gloss=.011;
      }else if(kind==8){
        rgb*=1.+.18*wash;
        rgb+=vec3(.17,.121,.016)*max(.0,normal.y);
        gloss=.038;
      }else if(kind==10){
        rgb*=1.+.14*wash+.05*tooth;gloss=.055;
      }
      rgb*=1.+paint*.63;
      rgb+=mix(vec3(.97,.92,.79),vec3(.72,.88,1.),night)
        *(pow(spec,78.)*.7+pow(spec,13.)*.31)*gloss;
      rgb*=mix(vec3(.711,.648,.78),vec3(1.),lit);
      // Blue reflected light on shadowed forms and a cool edge opposite
      // the moon. Keep a warm core so the orange remains a landmark.
      float dark=1.-light*lit;
      rgb*=mix(vec3(1.),vec3(.917,.94,1.082)-vec3(.092,.028,0.)*dark,night);
      rgb+=night*(vec3(.039,.062,.146)*dark+vec3(.0,.045,.097)*sky);
      // Air and surf are blue in the shadows, sand glows back upwards.
      // Use a shared pigment wash for hero and creatures, even in shade.
      rgb+=(1.-night)*(vec3(.052,.064,.118)*dark*(.5+.55*sky)
        +vec3(.07,.037,.008)*dark*down+vec3(.052,.048,.024)*halo*lit);
      rgb+=smoothstep(.58,.83,fres+.066*stroke)*edging*(.127+.18*night);
      if(storm>.5){
        // Counterlight on the breakwater. Soft cold masses with a sliver
        // of direct sun. The edge breaks on the same brush marks as the fur.
        float edge=smoothstep(.32,.55,fres+stroke*.074+wash*.092);
        float gilt=smoothstep(.17,.77,halo+.075*stroke);
        float surf=smoothstep(.08,.88,n.x*.84-n.y*.61+.09*stroke);
        float occlusion=dark*(kind==1?.68:.95);
        rgb*=vec3(1.046,1.,.93)-occlusion*vec3(.32,.191,-.131);
        rgb+=vec3(.013,.018,.062)*occlusion;
        rgb+=vec3(.013,.126,.162)*surf*(.28+.85*edge+.14*stroke);
        rgb+=vec3(.155,.042,-.021)*gilt*lit;
        rgb+=vec3(.83,.494,.163)*gilt*edge*(.63+.38*lit);
        // Amber reflection ramps up on the weapon, struck cheek and cuff.
        // Reproject the light direction using the same view as the normal.
        if(glint.w>0.){
          vec3 d=glint.xyz-world;
          float r2=dot(d,d);
          float f=max(0.,dot(n,vec3(d.x,d.y*c-d.z*s,d.z*c+d.y*s))*inversesqrt(r2+.01));
          float hot=glint.w*7230./(1980.+r2);
          rgb+=vec3(1.,.484,.133)*hot*(.055+.57*f+.125*edge);
          if(kind==6||kind==4) rgb+=vec3(.27,.23,.11)*hot;
        }
      }
      // The hero owns the first tile. Restrict the second pigment pass to
      // that tile, leaving all boss tells, damage flashes and props intact.
      if(shadowTile.xy==vec2(0.)){
        float value=dot(rgb,vec3(.22,.70,.08));
        float washEdge=stroke*.039+wash*.09;
        // A warm underprint and cool shadow plate, broken at the boundary.
        float sunlit=smoothstep(.36,.47,light*lit+washEdge);
        float copper=smoothstep(.70,.82,light*lit+washEdge);
        float mid=smoothstep(.046,.14,value)*(1.-smoothstep(.65,.97,value));
        vec3 cooled=mix(rgb,vec3(.049,.094,.16)+rgb*vec3(.67,.78,.84),.78);
        vec3 warmed=rgb*vec3(1.03,1.035,.996)+vec3(.047,.014,.006)*copper;
        // The rind transmits warm light even when the leaf shadows it.
        // Preserve the orange silhouette in a night encounter too.
        if(kind==7){
          rgb=mix(rgb,max(rgb,base*vec3(1.02,.87,.68)),(.65-.35*night)*dark);
        }else rgb=mix(rgb,mix(cooled,warmed,sunlit),mid);
        if(kind==1||kind==2||kind==11){
          // A screen of dry ink follows local fibres. Filter away strokes
          // smaller than the final game sprite to avoid crawling in motion.
          vec2 fibre=kind==1?vec2(brush.x,brush.y*.37):vec2(brush.y,brush.x*.39);
          float split=noise(fibre*vec2(.29,.16)+wash*.9);
          float hatch=smoothstep(.67,.91,sin(fibre.x*1.72+wash*3.+split))*fine;
          float paper=smoothstep(.34,.69,split+daub*.35);
          rgb*=1.+(.103*paper-.044)*mid-hatch*(1.-sunlit)*.17;
          float edge=smoothstep(.51,.74,fres+washEdge+daub*.07);
          vec3 key=mix(vec3(1.,.62,.17),vec3(.18,.68,.93),night);
          rgb+=key*edge*halo*(.26+.22*paper)*lit;
          rgb+=vec3(.022,.081,.098)*edge*sky;
        }
        rgb=mix(rgb,(rgb-vec3(.23,.22,.21))*1.10+vec3(.22,.203,.194),.69);
      }
      // Compress just the highlights to keep colour in the lit shell ribs.
      vec3 hi=max(vec3(0.),rgb-.86);
      rgb=rgb-hi+hi/(1.+hi*5.1);
      rgb+=aura*(.2+rim)*.43;
      rgb*=.77+.23*smoothstep(0.,22.,world.y);
      result=vec4(mix(rgb,vec3(1.,.98,.77),flash),1.);
    }`;
  globalThis.BayMaterials={geomVS,geomFS,shadowVS,shadowFS}
})();
