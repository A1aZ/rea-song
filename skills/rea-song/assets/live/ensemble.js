/* Orchestral sections. Y=0 is the platform, +Z faces the conductor.
   Templates share vertex buffers; every section owns its transforms and picking data. */
function createEnsemble(THREE,t) {
  const T=THREE, kind=t.icon;
  const strings={violin:10,violin1:10,violin2:8,viola:6,cello:6,contrabass:4};
  const string=typeof kind==='string'&&Object.hasOwn(strings,kind);
  const wind=['flute','oboe','clarinet','bassoon','horn','trumpet','trombone'].includes(kind);
  if(!string&&!wind&&!['timpani','triangle','crash','bassdrum','snare'].includes(kind))return null;
  const requested=Math.round(Number(t.seats));
  const seats=Number.isFinite(requested)&&requested>0
    ? Math.min(requested,string?12:wind?2:1)
    : string?strings[kind]:wind?2:1;
  const radius=Number.isFinite(t.radius)&&t.radius>0?t.radius:1.7;
  const root=new T.Group(), section=new T.Group();
  root.name=kind;
  root.userData.seats=seats;
  root.add(section);

  const banks=createEnsemble.banks??=new WeakMap();
  if(!banks.has(T))banks.set(T,new Map());
  const bank=banks.get(T);
  function template(key,make) {
    if(!bank.has(key))bank.set(key,make());
    return bank.get(key);
  }

  function stringsOnStands() {
    const seat=template(kind.startsWith('violin')?'violin':kind,()=>{
      const mesh=concertBatch(T,createOrchestra(T,kind,true),{metalness:.14,roughness:.27});
      const bounds=mesh.geometry.boundingBox, center=bounds.getCenter(new T.Vector3());
      mesh.geometry.translate(-center.x,-bounds.min.y,-center.z);
      return mesh;
    });
    const group=new T.InstancedMesh(seat.geometry,seat.material,seats);
    const rows=[[],[1],[2],[2,1],[2,2],[2,3],[3,3],[2,3,2],[3,3,2],
      [3,3,3],[3,4,3],[4,3,4],[4,4,4]][seats];
    const shades=[0xfff4db,0xfbd1ae,0xffe0c2,0xfff0e7,0xefd5c7];
    const pose=new T.Object3D();
    let i=0;
    for(let row=0;row<rows.length;row++){
      const count=rows[row];
      const stagger=rows[row+1]===count||rows[row-1]===count;
      for(let j=0;j<count;j++){
        const bias=j-(count-1)/2;
        const x=bias*.95+(stagger?(row%2?.093:-.093):0);
        pose.position.set(x,0,-row*.72);
        pose.rotation.y=-bias*.052+.035*Math.sin(3.6*i+.38);
        pose.scale.setScalar(1+.018*row+.009*Math.sin(2.15*i));
        pose.updateMatrix();
        group.setMatrixAt(i,pose.matrix);
        const tint=new T.Color(shades[i%shades.length]);
        if(kind==='violin2')tint.multiplyScalar(.86);
        group.setColorAt(i,tint);
        i++;
      }
    }
    group.name=kind+' seats';
    group.castShadow=group.receiveShadow=true;
    group.computeBoundingBox();
    group.computeBoundingSphere();
    return group;
  }
  const instruments=string?stringsOnStands():template(kind+seats,()=>
    wind?concertWinds(T,kind,seats):concertPercussion(T,kind)).clone();
  section.add(instruments);
  const bounds=new T.Box3().setFromObject(instruments);
  instruments.position.y=-bounds.min.y;

  // Place the rear edge of each tilted score beyond the instruments and their feet.
  const desk=template('desk',()=>concertDesks(T,'section'));
  const pair=string&&seats>=5;
  for(const side of pair?[-1,1]:[0]){
    const stand=desk.clone(), size=string?.72:wind?.62:.56;
    stand.rotation.y=side?-.24*side:.07;
    stand.scale.setScalar(size);
    const back=new T.Box3().setFromObject(stand).min.z;
    const offset=pair?side*(bounds.max.x-bounds.min.x)*.24:seats===1?-.37:0;
    stand.position.x=(bounds.min.x+bounds.max.x)/2+offset;
    stand.position.z=bounds.max.z-back+.055;
    section.add(stand);
  }

  // The circumscribed circle of the whole assembly includes desk corners, bow
  // tips and tripods, even when the caller turns a section toward the podium.
  const box=new T.Box3().setFromObject(section);
  const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
  const desired=string?(kind==='contrabass'?1.125:kind==='cello'?1:kind==='viola'?.86:.79)
    :wind?1.09:kind==='snare'?1.25:1.12;
  section.position.set(-center.x,-box.min.y,-center.z);
  root.scale.setScalar(Math.min(desired,2.34/size.y,1.94*radius/Math.hypot(size.x,size.z)));
  return root;
}
