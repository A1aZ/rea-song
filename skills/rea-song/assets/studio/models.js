// The string glyph is constructed from two intersecting polished resonators.
// The small cant and the bow are physical, so its profile also works from behind.
function stringGlyph(T,icon,root,m){
 const i=bowedIcons.indexOf(icon);
 const body=new T.Group();root.add(body);
 body.rotation.z=[-.28,-.23,-.09,.18,.245][i];
 function mesh(geo,finish,x,y,z){
  const o=new T.Mesh(geo,finish);body.add(o);o.position.set(x,y,z);return o
 }
 function stroke(x,y,z,r,h,finish){
  return mesh(new T.CapsuleGeometry(r,h-2*r,6,14),finish,x,y,z)
 }
 function lens(w,h,z,r,depth,mat,offset){
  const a=mesh(new T.SphereGeometry(1,48,36),mat,0,h,z);
  a.scale.set(w,r,depth);a.rotation.y=offset;
  return a;
 }
 const width=[26,24,29,29,31][i],d=[9,9.5,10.5,12,13][i];
 const a=lens(width,-14,-2,24,d,m.body,-.15),b=lens(width*.79,13,1,19,d*.92,m.light,.14);
 // Pegbox, bridge and two fine parallel strings.
 stroke(0,39,3,2.85,25,m.ink);
 stroke(0,-32,d*.68,2.45,10,m.ink);
 for(const side of [-1,1]){
  stroke(2.09*side,3,d+2,.74,72,m.ink);
  stroke(2.09*side,2,-d-1,.57,69,m.dark);
  const slip=mesh(new T.CapsuleGeometry(.75,d+.25,5,10),m.edge,0,34,side*(d+1.5)*.5+.5);
  slip.rotation.x=Math.PI/2;
 }
 const bridge=stroke(0,-5,d+.35,1.42,17,m.dark);
 bridge.rotation.z=Math.PI/2;
 if(i>2)stroke(0,-42,0,1.28,11,m.ink);
 const bow=new T.Group();body.add(bow);
 bow.position.z=d+4;
 const sign=i<3?1:-1;
 bow.rotation.z=sign*1.19;
 for(const [x,r,h,finish] of [[0,1.3,94,m.ink],[2.2,.61,87,m.white],[0,2,12,m.dark]]){
  const stick=stroke(x,h<20?-40:0,0,r,h,finish);bow.add(stick)
 }
 return (energy,t)=>{
  const u=Math.sin(t*10+i*.82)*energy;
  bow.position.y=4.7*u;
  bow.position.x=-sign*u*11;
  bow.rotation.z=sign*(1.19+u*.047);
  a.scale.x=width*(1+.012*energy);
  b.rotation.y=.14+u*.04
 }
}
function objectOfSound(T,i,root){
 const [low,color,high]=tones[i];
 const C=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
 const surface=(shade,shine,rough=.3)=>new T.MeshPhysicalMaterial({
   color:shade,metalness:.11,roughness:rough+.065,
   clearcoat:shine*.56,clearcoatRoughness:.32,envMapIntensity:.63,
   sheen:.16,sheenColor:new T.Color(0xf1f4ff),sheenRoughness:.54
 });
 const m={
  body:surface(C(color,low,.23),.66),light:surface(C(color,high,.35),.59),
  dark:surface(C(low,color,.18),.48),ink:surface(C(low,0x0b1029,.61),.34),
  white:surface(0xffffff,.46),edge:surface(C(high,0xffffff,.26),.76,.18)
 };
 // Soft internal colour falloff along the local height of each resonator.
 const raw=new T.Group();
 const icon=partIcons[i];
 const draw={bow:stringGlyph,wind:windGlyph,drum:percGlyph,other:extraGlyph}[glyphStyles[icon][0]];
 const drive=draw(T,icon,raw,m);
 drive(0,0);
 const bounds=new T.Box3().setFromObject(raw,true);
 const size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3());
 const group=new T.Group();group.add(raw);root.add(group);
 raw.position.copy(mid).negate();
 const scale=1/Math.max(size.x,size.y);
 group.scale.setScalar(scale);
 const mats=Object.values(m);
 raw.traverse(n=>{
  if(!n.isMesh)return;
  n.userData.part=i;
  const g=n.geometry,attr=g.getAttribute('position');
  if((n.material===m.body||n.material===m.light)&&!g.getAttribute('color')){
   g.computeBoundingBox();
   const lo=g.boundingBox.min.y,h=Math.max(.1,g.boundingBox.max.y-lo);
   const c=new Float32Array(attr.count*3);
   for(let j=0;j<attr.count;j++){
     const f=(attr.getY(j)-lo)/h;
     c[j*3]=.58+f*.64;c[j*3+1]=.56+f*.61;c[j*3+2]=.75+f*.365
   }
   g.setAttribute('color',new T.BufferAttribute(c,3));n.material.vertexColors=true;
  }
 });
 const base=mats.map(m=>m.color.clone());
 let prev=-1;
 return {drive,height:size.y*scale,depth:size.z*scale,width:size.x*scale,tone:(muted,hot)=>{
   const k=hot?2:muted?1:0;if(k===prev)return;prev=k;
   for(const [index,mat] of mats.entries()){
    mat.color.copy(base[index]);if(muted)mat.color.lerp(new T.Color(0xc5c9df),.74);
    mat.emissive.set(hot?color:0x000000);mat.emissiveIntensity=hot?.125:0
   }
 }}
}
