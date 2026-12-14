// Stepped acoustic shell. A custom continuous surface follows each orchestra row.
// World coordinates are metres, the audience is on +Z.
function makeTheatre(T,scene){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 // Group nearby source depths on curved risers. Retain the left/right
 // and front/back ordering, including pinned and repeated instruments.
 const rowList=[];
 for(const i of parts.map((_,i)=>i).sort((i,j)=>parts[j].z-parts[i].z)){
   let row=rowList.at(-1);
   if(!row||parts[row[0]].z-parts[i].z>.058){row=[];rowList.push(row)}
   row.push(i);
 }
 const front=rowList.length>4?3.14:rowList.length===1?-.1:2.36;
 const rear=rowList.length<3?-2.2:-5.94;
 const step=(front-rear)/Math.max(1,rowList.length-1);
 const sections=rowList.map((ids,k)=>{
   const z=front-k*step;
   const xs=ids.map(i=>Math.max(-6.58,Math.min(6.58,18*(parts[i].x-.5))));
   const high=ids.reduce((a,i)=>a+parts[i].platform,0)/ids.length;
   const wide=Math.max(6.16,7.98-k*.35,...xs.map(x=>Math.abs(x)+1.24));
   return [ids,xs,z,high,wide,z+step*.5,z-step*.5+.01];
 });
 const stage=new T.Group();scene.add(stage);
 const positions=[],models=[],targets=[],slabs=[],grounds=[];
 const sizes=parts.map(q=>({violin1:1.65,violin2:1.55,viola:1.66,cello:1.8,contrabass:1.83,
   horn:1.77,trumpet:1.78,trombone:1.79,tuba:1.62,triangle:1.34,mic:1.84,bass:1.62}[q.icon]||1.54));
 const bend=x=>x*x*.026;
 function deck(index,wide,front,back,y){
   const group=new T.Group();stage.add(group);
   const thickness=index===0?.25:.54;
   const top=[],bottom=[],rim=[];
   const r=.78;
   // Soft tangent endcaps, sampled clockwise round the platform.
   for(let i=0;i<128;i++)rim.push([-wide+r+(wide-r)*2*i/128,front]);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/64;
     rim.push([wide-r+Math.sin(a)*r,front-r+r*Math.cos(a)])
   }
   for(let i=0;i<32;i++){
     const a=i*Math.PI/64;
     rim.push([wide-r+Math.cos(a)*r,back+r-r*Math.sin(a)])
   }
   for(let i=0;i<128;i++)rim.push([wide-r-(wide-r)*2*i/128,back]);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/64;
     rim.push([-wide+r-r*Math.sin(a),back+r-r*Math.cos(a)])
   }
   for(let i=0;i<32;i++){
     const a=i*Math.PI/64;
     rim.push([-wide+r-r*Math.cos(a),front-r+r*Math.sin(a)])
   }
   for(const [x,z] of rim){
     const bent=z-bend(x);
     top.push(V(x,y,bent));bottom.push(V(x,y-thickness,bent));
   }
   // A triangulated, curved plan instead of a flat wall across the back.
   const plane=new T.Shape(top.map(p=>new T.Vector2(p.x,-p.z)));
   const geometry=new T.ShapeGeometry(plane);geometry.rotateX(-Math.PI/2);
   geometry.translate(0,y,0);
   const mat=new T.ShaderMaterial({
     uniforms:{r:{value:wide},z0:{value:front},z1:{value:back}},
     vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec3 v;uniform float r,z0,z1;
      void main(){
        float x=v.x/r,z=clamp((z0-v.z-v.x*v.x*.026)/(z0-z1),0.,1.);
        float fade=pow(abs(x),2.9);
        float h=pow(.5+.5*cos(x*7.2-.9+z*.88),2.);
        vec3 ink=mix(vec3(.836,.859,.967),vec3(.957,.928,.986),.5+x*.5);
        ink+=.018*h+.017*fade;
        ink+=.069*exp(-z*13.);
        ink-=vec3(.141,.14,.095)*exp((z-1.)*6.6);
        ink+=.012*vec3(sin(x*6.+3.*z),sin(x*7.-z),1.);
        gl_FragColor=vec4(ink,1.);
      }`
   });
   const slab=new T.Mesh(geometry,mat);group.add(slab);grounds.push(slab);
   const verts=[],co=[];
   for(let k=0;k<=rim.length;k++){
     const j=k%rim.length;
     verts.push(...top[j].toArray(),...bottom[j].toArray());
     co.push(0,1)
   }
   const side=new T.BufferGeometry();
   side.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   side.setAttribute('depthF',new T.Float32BufferAttribute(co,1));
   const indices=[];
   for(let j=0;j<rim.length*2;j+=2)indices.push(j,j+1,j+2,j+1,j+3,j+2);
   side.setIndex(indices);side.computeVertexNormals();
   const coat=new T.ShaderMaterial({side:T.DoubleSide,
    vertexShader:`attribute float depthF;varying float depth;varying vec3 pt;varying vec3 n;
      void main(){depth=depthF;pt=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float depth;varying vec3 pt,n;
    void main(){
     vec3 dir=normalize(cameraPosition-pt);
     float rim=pow(1.-abs(dot(normalize(n),dir)),2.3);
     float k=sin(dir.x*8.+pt.x*.76-pt.z*.39);
     vec3 tint=mix(vec3(.713,.749,.886),vec3(.869,.823,.907),.54+.43*k);
     tint+=.07*sin(3.14159*depth)+rim*.12+.10*pow(.5+.5*k,7.);
     tint+=.23*exp(-depth*19.)+.17*exp((depth-1.)*35.);
     tint-=.055*exp((depth-1.)*4.);
     gl_FragColor=vec4(tint,1.);
    }`
   });
   group.add(new T.Mesh(side,coat));
   const floor=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.BackSide,color:0x9caadc,toneMapped:false}));
   floor.position.y=-thickness;group.add(floor);
   function stroke(g,height,thick,color,alpha){
    const curve=new T.CatmullRomCurve3(g,true,'chordal');
    const tube=new T.TubeGeometry(curve,318,thick,6,true);
    const line=new T.Mesh(tube,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,toneMapped:false,depthWrite:false}));
    line.position.y=height;group.add(line);
   }
   stroke(top,.002,.0145,0xfffffe,.94);
   stroke(bottom,.01,.0095,0xfafaff,.81);
   slabs.push({top,bottom,front,back,y,wide});
 }
 // Diffuse contact penumbra, cool bounce and a dim family-tinted reflection.
 function field(x,y,z,w,d,color,amount){
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dye:{value:new T.Color(color)},amount:{value:amount}},
     vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 st;uniform vec3 dye;uniform float amount;
     void main(){vec2 p=(st-.5)*2.;float a=dot(p,p);gl_FragColor=vec4(sqrt(dye),amount*max(0.,exp(-4.6*a)-.011));}`});
   const sheet=new T.Mesh(new T.PlaneGeometry(w,d),mat);
   sheet.rotation.x=-Math.PI/2;sheet.position.set(x,y,z);stage.add(sheet);return sheet
 }
 field(0,-.72,-1.6,26,19,'#62659e',.195);
 field(0,-.71,1.9,22,7,'#6e85c1',.19);
 for(const [row,[ids,xs,cz,y,wide,front,back]] of sections.entries()){
   deck(row,wide,front,back,y);
   for(const [order,i] of ids.entries()){
    const x=xs[order],z=cz-bend(x),size=sizes[i],base=new T.Group();
    const model=objectOfSound(T,i,base);
    const spacing=Math.min(3.6,...xs.filter((_,j)=>j!==order).map(u=>Math.abs(x-u)));
    const s=Math.min(size,spacing*.84/Math.max(model.width,.52),size*Math.min(1,step/2.04));
    const height=s*model.height;
    const middle=y+(parts[i].icon==="trumpet"?.082:.20)+height*.5+Math.max(0,(1.48-height)*.38);
    const center=V(x,middle,z);
    base.position.copy(center);base.scale.setScalar(s);
    base.rotation.y=-Math.atan2(x,13-z)*.88;
    stage.add(base);positions[i]=center;
    const w=Math.max(.70,model.width*s);
    // Each seat has one inlaid marker. A desk is a single source, regardless of seat count.
    const seats=parts[i].seats;
    if(seats>1){
      const plate=new T.InstancedMesh(new T.CylinderGeometry(.049,.043,.022,12),new T.MeshBasicMaterial({color:tones[i][1]}),seats);
      for(let j=0;j<seats;j++){
        const offset=(j-(seats-1)/2)*.153;
        plate.setMatrixAt(j,new T.Matrix4().makeTranslation(x+offset,y+.016,z+.52-.22*offset**2));
      }
      stage.add(plate);
    }
    const shade=field(x,y+.012,z,w*1.74,.89,tones[i][0],.32);
    const glow=field(x,y+.008,z+.23,w*2.18,1.46,tones[i][1],.18);
    base.traverse(o=>{if(o.isMesh)targets.push(o)});
    models[i]={base,i,model,center,s,shade,glow,height,foot:y,heading:base.rotation.y};
   }
 }
 function animation(t,r,selected,hover,isStatic){
   for(const {i,base,center,model,s,shade,glow,heading} of models){
     const lit=selected===i||hover===i;
     const muted=selected>=0&&!lit;
     const e=isStatic?0:r[i]*(muted?.26:1);
     model.drive(e,t);
     model.tone(muted,lit);
     base.position.y=center.y+e*.047+(lit?.09:0);
     base.scale.setScalar(s*(1+(lit?.048:0)+.013*e));
     base.rotation.y=heading+e*.022*Math.sin(2.5*t+i);
     shade.material.uniforms.amount.value=(.36-e*.084)*(muted?.44:1);
     glow.material.uniforms.amount.value=lit?.65:muted?.08:.17+e*.23;
   }
 }
 return {stage,positions,models,slabs,targets,grounds,animation,bend}
}
