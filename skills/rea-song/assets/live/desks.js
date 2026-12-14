// Bake one finish, preserving per-vertex wood grain and the colour of each part.
// Input geometry belongs to the builder and is released after baking.
function concertBatch(T,source,finish={}) {
  const list=Array.isArray(source)?source:[];
  if(!Array.isArray(source)){
    source.updateMatrixWorld(true);
    source.traverse(o=>{if(o.isMesh)list.push([o,o.geometry,o.material.color])});
  }
  let vertices=0,indices=0;
  for(const [,geo] of list){
    vertices+=geo.attributes.position.count;
    indices+=geo.index?geo.index.count:geo.attributes.position.count;
  }
  const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3);
  const colors=new Float32Array(vertices*3);
  const triangles=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
  let start=0,offset=0;
  for(const [o,geo,c] of list){
    geo.applyMatrix4(o.matrixWorld);
    const attrs=geo.attributes,count=attrs.position.count;
    positions.set(attrs.position.array,start*3);
    normals.set(attrs.normal.array,start*3);
    if(attrs.color)colors.set(attrs.color.array,start*3);
    else for(let j=start;j<start+count;j++){
      colors[3*j]=c.r;colors[3*j+1]=c.g;colors[3*j+2]=c.b;
    }
    if(geo.index){
      for(const idx of geo.index.array)triangles[offset++]=start+idx;
    }else{
      for(let j=0;j<count;j++)triangles[offset++]=start+j;
    }
    start+=count;
    geo.dispose();
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.BufferAttribute(positions,3));
  out.setAttribute('normal',new T.BufferAttribute(normals,3));
  out.setAttribute('color',new T.BufferAttribute(colors,3));
  out.setIndex(new T.BufferAttribute(triangles,1));
  out.computeBoundingBox();out.computeBoundingSphere();
  const material=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.15,roughness:.32,side:T.DoubleSide,...finish
  });
  const mesh=new T.Mesh(out,material);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// One folding stand with a two-page score. The conductor also has a baton.
function concertDesks(T,kind) {
  const out=new T.Group(), b=new T.Group(), pi=Math.PI;
  const conductor=kind==='maestro', y=conductor?1.10:.79;
  const finish=color=>new T.MeshBasicMaterial({color});
  const black=finish(0x182137),gold=finish(0xcb9a50),page=finish(0xefe1c2),ink=finish(0x564945);
  function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
  const part=(p,m,w,h,d,x,y,z)=>add(p,new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z);
  const pole=(p,m,r,h,x,y,z)=>add(p,new T.Mesh(new T.CylinderGeometry(r,r,h,9),m),x,y,z);
  const mark=(p,w,h,x,y,z)=>add(p,new T.Mesh(new T.PlaneGeometry(w,h),ink),x,y,z);
  pole(b,black,.026,y,0,y/2,0);pole(b,black,.032,y*.51,0,y*.255,0);
  pole(b,gold,.037,.029,0,y*.51,0);pole(b,gold,.033,.026,0,y-.10,0);
  for(let i=0;i<3;i++){let arm=add(b,new T.Group());arm.rotation.y=i*2*pi/3;part(arm,black,.031,.034,.255,0,.055,.119).rotation.x=.295}
  const rack=add(b,new T.Group(),0,y,0);rack.rotation.x=-.54;
  part(rack,black,.88,.534,.04,0,0,0);
  part(rack,gold,.891,.024,.086,0,-.267,.025);
  part(rack,black,.906,.025,.125,0,-.28,.035);
  for(let side of [-1,1]){
    const leaf=add(rack,new T.Group(),.005*side,-.006,.028);leaf.rotation.y=-.136*side;
    const center=side*.202;
    part(leaf,page,.4,.486,.011,center,0,0);
    mark(leaf,.164,.011,center,.206,.007);
    for(let sys=0;sys<5;sys++){
      const lane=.136-sys*.077;
      for(let j=0;j<5;j++)mark(leaf,.335,.0025,center,lane-j*.009,.007);
      for(let j=0;j<8;j++){
        const nx=center-.159+j*.042+.005*Math.sin(29*sys*j);
        const ny=lane-.021+.018*Math.sin(j*j*.9+sys*side);
        mark(leaf,.012,.009,nx,ny,.009);
        mark(leaf,.0028,.026,nx+.005,ny+.012,.009);
      }
    }
  }
  if(conductor){
    part(rack,gold,.035,.065,.03,0,.267,.035);
    const stick=add(rack,new T.Group(),.016,-.207,.094);stick.rotation.z=-1.48;
    pole(stick,page,.006,.54,0,.043,0);pole(stick,gold,.014,.094,0,-.267,0);
  }
  const mesh=concertBatch(T,b,{metalness:.12,roughness:.52});
  mesh.position.y=-mesh.geometry.boundingBox.min.y;
  out.name=conductor?'Conductor stand':'Music stand';
  out.add(mesh);
  if(conductor)out.scale.setScalar(1.08);
  return out;
}
