// Right-handed model space. Each vertex stores xyz, unit normal, sRGB, gloss, material index.
(() => {
  'use strict';
  const {PI,cos,sin,hypot,max,min,abs}=Math, TAU=PI*2;
  const zero=[0,0,0];
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>scale(v,1/(hypot(v[0],v[1],v[2])||1));
  const count=(n,least=3)=>max(least,Math.floor(n));
  const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  function finish(color,gloss){
    const hex=color.length===4?color.slice(1).replace(/./g,'$&$&'):color.slice(1);
    const rgb=parseInt(hex,16);
    return [(rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,min(1,max(0,gloss))];
  }
  // Matrix columns of Rz Ry Rx. Translations affect points only.
  function basis([x,y,z]){
    const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
    return [[e*c,f*c,-d],[e*d*b-f*a,f*d*b+e*a,c*b],[e*d*a+f*b,f*d*a-e*b,c*a]];
  }
  function rotate([a,b,c],[x,y,z]){
    return [a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z];
  }
  function quad(fn,a,b,c,d){
    if(a!==b&&a!==d&&b!==d)fn(a,b,d);
    if(b!==c&&c!==d&&b!==d)fn(b,c,d);
  }
  function join(fn,first,second){
    for(let i=0;i<first.length;i++){
      const next=(i+1)%first.length;
      quad(fn,first[i],first[next],second[next],second[i]);
    }
  }

  const types=['plain','fur','cloth','metal','gem','wood','shell','peel','leaf','jelly','skin','leather'];
  class BayMesh {
    constructor(){
      this.data=[];this.kind=null;this.palette={};
      this.axes=basis(zero);
      this.origin=zero;
    }
    material(name,draw){
      const previous=this.kind;this.kind=name;
      try{draw.call(this,this)}finally{this.kind=previous}
      return this
    }
    finish(color,gloss){
      const key=this.kind||this.palette[color]||this.defaultMaterial||'plain';
      return [...finish(color,gloss),max(0,types.indexOf(key))]
    }
    // Paint a ramp onto one sculpt at build time. Sample in joint space so
    // overlapping pieces and the welded edge of a curved surface agree.
    tint(low,high,amount,draw){
      const a=finish(low,0),b=finish(high,0),start=this.data.length;
      draw();
      for(let i=start;i<this.data.length;i+=11){
        const f=min(1,max(0,amount(this.data[i],this.data[i+1],this.data[i+2])));
        for(let j=0;j<3;j++)this.data[i+6+j]=a[j]+(b[j]-a[j])*f;
      }
      return this;
    }
    group(position,rotation,draw){
      const axes=this.axes,origin=this.origin;
      this.axes=basis(rotation).map(col=>rotate(axes,col));
      this.origin=add(origin,rotate(axes,position));
      try {draw.call(this,this)}
      finally {this.origin=origin;this.axes=axes}
      return this;
    }
    vertex(p,n,material){
      return [...add(this.origin,rotate(this.axes,p)),...rotate(this.axes,n),...material];
    }
    triangle(a,b,c){
      const n=cross(sub(b,a),sub(c,a));
      if(!dot(n,n))return;
      const facing=n[0]*(a[3]+b[3]+c[3])+n[1]*(a[4]+b[4]+c[4])+n[2]*(a[5]+b[5]+c[5]);
      if(facing<0)this.data.push(...a,...c,...b);
      else this.data.push(...a,...b,...c);
    }
    ball(position,[rx,ry,rz],color,rotation=zero,gloss=.22,sides=14,rows=10){
      if(!(rx>0&&ry>0&&rz>0))return this;
      sides=count(sides);rows=count(rows,2);
      const mat=this.finish(color,gloss),tri=this.triangle.bind(this);
      return this.group(position,rotation,()=>{
        const south=this.vertex([0,0,-rz],[0,0,-1],mat);
        const north=this.vertex([0,0,rz],[0,0,1],mat);
        let prev=Array(sides).fill(south);
        for(let j=1;j<rows;j++){
          const v=PI*(j/rows-.5),z=sin(v),r=cos(v);
          const band=row(sides,i=>{
            const u=TAU*i/sides,x=r*cos(u),y=r*sin(u);
            return this.vertex([rx*x,ry*y,rz*z],unit([x/rx,y/ry,z/rz]),mat);
          });
          join(tri,prev,band);prev=band;
        }
        join(tri,prev,Array(sides).fill(north));
      });
    }
    ring(position,radius,tubeRadius,color,rotation=zero,gloss=.22,sides=28,rows=10){
      if(!(radius>0&&tubeRadius>0))return this;
      sides=count(sides);rows=count(rows);
      const mat=this.finish(color,gloss),tri=this.triangle.bind(this);
      return this.group(position,rotation,()=>{
        const bands=row(rows,j=>{
          const v=TAU*j/rows,r=radius+tubeRadius*cos(v);
          return row(sides,i=>{
            const u=TAU*i/sides;
            return this.vertex([r*cos(u),r*sin(u),tubeRadius*sin(v)],[cos(v)*cos(u),cos(v)*sin(u),sin(v)],mat);
          });
        });
        bands.forEach((band,j)=>join(tri,band,bands[(j+1)%rows]));
      });
    }
    rod(from,to,r0,r1,color,gloss=.22,sides=14){
      return this.tube([[...from,r0],[...to,r1]],color,gloss,sides);
    }
    tube(points,color,gloss=.22,sides=10){
      const nodes=[];
      for(const [x,y,z,r] of points){
        const p=[x,y,z],prev=nodes.at(-1);
        if(prev&&hypot(...sub(p,prev.p))<1e-9)prev.r=max(0,r);
        else nodes.push({p,r:max(0,r)});
      }
      const last=nodes.length-1;
      if(last<1)return this;
      sides=count(sides);
      const mat=this.finish(color,gloss),tri=this.triangle.bind(this);
      const segments=row(last,i=>unit(sub(nodes[i+1].p,nodes[i].p)));
      // Transport a single frame with minimal twist, including across vertical segments.
      let a,b;
      nodes.forEach((node,i)=>{
        const d=segments[i]||segments[i-1],prev=nodes[i-1];
        const bend=prev?add(segments[i-1],d):d;
        const t=node.t=dot(bend,bend)>1e-10?unit(bend):d;
        if(!prev)a=abs(t[0])<.9?[1,0,0]:[0,1,0];
        else{
          const k=1+dot(prev.t,t);
          if(k>1e-8)a=sub(a,scale(add(prev.t,t),dot(a,t)/k));
        }
        b=unit(cross(t,a));a=cross(b,t);
        node.radial=row(sides,j=>add(scale(a,cos(TAU*j/sides)),scale(b,sin(TAU*j/sides))));
        node.rim=node.radial.map(ray=>add(node.p,scale(ray,node.r)));
      });
      let prev;
      nodes.forEach(({p,r,t,radial,rim},i)=>{
        let band;
        if(!r){
          const tip=this.vertex(p,i?t:scale(t,-1),mat);
          band=Array(sides).fill(tip);
        }else{
          band=rim.map((pos,j)=>{
            const before=i?unit(sub(pos,nodes[i-1].rim[j])):zero;
            const after=i<last?unit(sub(nodes[i+1].rim[j],pos)):zero;
            const normal=cross(cross(t,radial[j]),add(before,after));
            return this.vertex(pos,dot(normal,normal)>1e-12?unit(normal):radial[j],mat);
          });
          // Duplicate boundary vertices so cap normals stay flat.
          if(i===0||i===last){
            const n=i?t:scale(t,-1),center=this.vertex(p,n,mat);
            const edge=rim.map(pos=>this.vertex(pos,n,mat));
            edge.forEach((v,j)=>{
              const next=edge[(j+1)%sides];
              if(i)tri(center,v,next);else tri(center,next,v);
            });
          }
        }
        if(prev)join(tri,prev,band);
        prev=band;
      });
      return this;
    }
    surface(fn,color,gloss=.22,nu=20,nv=12){
      nu=count(nu,1);nv=count(nv,1);
      const mat=this.finish(color,gloss);
      const grid=row(nv+1,j=>row(nu+1,i=>({p:fn(i/nu,j/nv),u:i/nu,v:j/nv,area:[0,0,0]})));
      const first=grid[0][0].p;
      let extent=0;
      for(const line of grid)for(const pt of line)extent=max(extent,hypot(...sub(pt.p,first)));
      if(!extent)return this;
      const same=(a,b)=>hypot(...sub(a.p,b.p))<=extent*1e-9;
      const wrapU=grid.every(line=>same(line[0],line[nu]));
      const wrapV=grid[0].every((pt,i)=>same(pt,grid[nv][i]));
      // Weld matching boundaries and collapse rows/columns that reduce to one pole.
      if(wrapU)for(const line of grid)line[nu]=line[0];
      if(wrapV)grid[nv]=grid[0];
      for(const line of [grid[0],grid[nv]]){
        if(line.every(pt=>same(pt,line[0])))line.fill(line[0]);
      }
      for(const i of [0,nu]){
        if(grid.every(line=>same(line[i],grid[0][i])))for(const line of grid)line[i]=grid[0][i];
      }
      const triangles=[];
      function collect(a,b,c){
        const face=cross(sub(b.p,a.p),sub(c.p,a.p));
        if(!dot(face,face))return;
        for(const pt of [a,b,c])pt.area=add(pt.area,face);
        triangles.push([a,b,c]);
      }
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
        quad(collect,grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
      }
      // Central differences cross periodic seams, but never evaluate outside [0,1].
      // At singular poles use all adjacent oriented faces to define one smooth normal.
      const step=(value,h,wrap)=>wrap?(value+h+1)%1:min(1,max(0,value+h));
      const hu=.001/nu,hv=.001/nv;
      const vertex=pt=>{
        if(pt.vertex)return pt.vertex;
        const {p,u,v,area}=pt;
        const du=sub(fn(step(u,hu,wrapU),v),fn(step(u,-hu,wrapU),v));
        const dv=sub(fn(u,step(v,hv,wrapV)),fn(u,step(v,-hv,wrapV)));
        let n=cross(du,dv);
        if(hypot(...n)<extent*extent*hu*hv*1e-9)n=area;
        return pt.vertex=this.vertex(p,unit(n),mat);
      };
      for(const [a,b,c] of triangles)this.triangle(vertex(a),vertex(b),vertex(c));
      return this;
    }
  }
  globalThis.BayMesh=BayMesh;
})();
