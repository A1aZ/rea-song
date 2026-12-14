function makeSpace(){
 const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI;
 const canvas=by('world'), overlay=by('names');
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.812;
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(46,1,.045,220);
 scene.background=new T.Color(0x010619);
 const environment=new RoomEnvironment(r),pm=new T.PMREMGenerator(r);
 scene.environment=pm.fromScene(environment,.035).texture;pm.dispose();environment.dispose();
 function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
 const basic=(color,attr={})=>new T.MeshBasicMaterial({color,toneMapped:false,...attr}),standard=(color,metalness=.5,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const metal=standard(0x283246,.78),slab=standard(0x111a2b,.76),lip=standard(0x525e78,.88),belt=standard(0x070b16,.44);
 const mesh=(parent,g,m,x,y,z)=>add(parent,new T.Mesh(g,m),x,y,z);
 const cyl=(p,mat,rt,rb,h,x,y,z,n=48)=>mesh(p,new T.CylinderGeometry(rt,rb,h,n),mat,x,y,z);
 const box=(p,m,a,b,c,x,y,z)=>mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z);
 function hoop(p,m,rad,width,x,y,z){const a=mesh(p,new T.TorusGeometry(rad,width,5,76),m,x,y,z);a.rotation.x=pi/2;return a}
 function bar(p,m,x,y,z,X,Y,Z,w=.028){
  const d=V(X-x,Y-y,Z-z),a=cyl(p,m,w,w,d.length(),(x+X)/2,(y+Y)/2,(z+Z)/2,8);
  a.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return a;
 }
 function glowTexture(){
  const el=document.createElement('canvas');el.width=el.height=128;const c=el.getContext('2d');
  const grad=c.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,1],[.055,.96],[.17,.46],[.39,.13],[.74,.032],[1,0]])grad.addColorStop(t,'rgba(255,255,255,'+a+')');
  c.fillStyle=grad;c.fillRect(0,0,128,128);return new T.CanvasTexture(el);
 }
 const soft=glowTexture();
 function flare(p,x,y,z,col,size,opacity){
  const sprite=add(p,new T.Sprite(new T.SpriteMaterial({map:soft,color:col,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);
  sprite.scale.setScalar(size);return sprite;
 }
 function pool(p,x,y,z,col,a,b,opacity,dark=false){
  const m=basic(col,{map:soft,depthWrite:false,blending:dark?T.NormalBlending:T.AdditiveBlending,transparent:true,opacity});
  const sheet=mesh(p,new T.PlaneGeometry(a,b),m,x,y,z);sheet.rotation.x=-pi/2;return sheet;
 }
 // The mountain horizon surrounds the physical stage, including the path behind the drum riser.
 const horizon=new T.TextureLoader().load('data:image/webp;base64,__LAKE__',()=>dirty=true);
 horizon.colorSpace=T.SRGBColorSpace;horizon.wrapS=T.MirroredRepeatWrapping;horizon.repeat.x=4;
 const sky=mesh(scene,new T.CylinderGeometry(96,96,85,128,1,true),basic(0xffffff,{map:horizon,side:T.BackSide}),0,-18.7,0);
 sky.rotation.y=pi*.25;
 sky.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n if(vMapUv.x<1. || vMapUv.x>2.){float u=1.-abs(mod(vMapUv.x,2.)-1.);float m=(1.-smoothstep(.03,.129,abs(u-.2)))*smoothstep(.835,.86,vMapUv.y); diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vec2(.50+u*.44,vMapUv.y)).rgb,m);} diffuseColor.rgb=mix(vec3(.000304,.00182,.00972),diffuseColor.rgb,smoothstep(0.,.18,1.-vMapUv.y)*smoothstep(0.,.055,vMapUv.x)*smoothstep(0.,.055,4.-vMapUv.x));');
 };
 const pts=[];for(let i=0;i<3500;i++){const a=rand()*tau,y=rand()*.97;pts.push(83*Math.cos(a)*Math.sqrt(1-y*y),3+y*83,83*Math.sin(a)*Math.sqrt(1-y*y))}
 const stars=new T.BufferGeometry();stars.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 scene.add(new T.Points(stars,new T.PointsMaterial({color:0xb3d9ff,size:.119,opacity:.58,transparent:true,blending:T.AdditiveBlending})));
 add(scene,new T.HemisphereLight(0xddeaff,0x4a5085,.81));
 const spot=add(scene,new T.DirectionalLight(0xffedd6,2.3),-4,11,4);
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 spot.castShadow=true;spot.shadow.mapSize.set(2048,2048);spot.shadow.normalBias=.011;
 Object.assign(spot.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:33});
 spot.shadow.camera.updateProjectionMatrix();r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
 add(scene,new T.DirectionalLight(0x83bdff,2.7),1,4,-6);
 add(scene,new T.DirectionalLight(0xffbba8,.8),6,2,1);
 const mirror=new Reflector(new T.PlaneGeometry(23,25.8),{textureWidth:700,textureHeight:434,multisample:0,clipBias:.0004});
 mirror.rotation.x=-pi/2;mirror.position.z=3.58;scene.add(mirror);mirror.material.toneMapped=false;
 const ice=basic(0x96dbff),lilac=basic(0xb39dec),line=basic(0x39587e),white=basic(0xf3fafc);
 for(const s of [-1,1]){
  for(const v of [8.02,8.16,10.46])box(scene,v===8.02?ice:line,.022,.009,24.6,s*v,.008,3.1);
  box(scene,metal,.4,.24,25.8,s*11.45,.05,3.58);
  box(scene,line,.12,.12,25.8,s*11.25,.14,3.58);
 }
 // Glowing stage rig. All spots, trusses and beams are in world space.
 const beams=[];
 function beam(from,to,radius,colour,strength){
  const length=from.distanceTo(to),ax=to.clone().sub(from).normalize();
  const mat=new T.ShaderMaterial({vertexShader:beamVS,fragmentShader:beamFS,uniforms:{hue:{value:new T.Color(colour)},gain:{value:strength}},
       transparent:true,side:T.FrontSide,depthWrite:false,blending:T.AdditiveBlending});
  const o=new T.Mesh(new T.CylinderGeometry(.10,radius,length,34,1,true),mat);
  o.position.lerpVectors(from,to,.5);o.quaternion.setFromUnitVectors(V(0,-1,0),ax);
  scene.add(o);beams.push({mat,strength});
  const head=add(scene,new T.Group(),from.x,from.y,from.z);head.quaternion.copy(o.quaternion);
  cyl(head,metal,.185,.15,.37,0,.20,0,14);cyl(head,basic(colour),.125,.125,.02,0,0,0,20);
  flare(head,0,-.055,0,colour,1.3,.88);
 }
 function rig(x,z,h){
  const p=add(scene,new T.Group(),x,0,z);
  for(const a of [-.19,.19])for(const b of [-.19,.19])bar(p,lip,a,0,b,a,h,b,.037);
  for(let j=0;j<10;j++)for(const b of [-1,1]){
   const a=(j%2?1:-1)*.19;
   bar(p,metal,a,j*h/10,b*.19,-a,(j+1)*h/10,b*.19,.019);
   bar(p,metal,b*.19,j*h/10,a,b*.19,(j+1)*h/10,-a,.019);
  }
  const cooler=x<0?0x829aff:0xb59fff;
  for(let j=0;j<4;j++){const y=1.22+j*1.48;
   box(p,belt,.26,.7,.28,0,y,.14);box(p,basic(cooler),.055,.57,.035,0,y,.3);
   flare(p,0,y,.325,cooler,1,.34);
  }
  return p
 }
 for(const s of [-1,1]){
  const cool=s<0?0x56beff:0xc58dff;
  rig(s*8.42,-4.4,7.55);rig(s*10.12,6.1,7.55);
  bar(scene,metal,s*8.42,7.34,-4.4,s*10.12,7.34,6.1,.082);
  bar(scene,lip,s*8.42,7.55,-4.4,s*10.12,7.55,6.1,.05);
  beam(V(s*8.37,6.36,-4.28),V(s*4.73,.16,1.25),1.77,cool,.35);
  beam(V(s*8.38,6.94,-4.27),V(s*.87,.26,2.6),1.45,0x8cc8ff,.16);
  beam(V(s*8.36,5.73,-4.29),V(s*5.34,.3,-3.2),1.01,0xffdbad,.135);
  beam(V(s*9.94,6.81,6.02),V(s*2.8,.14,9.2),1.18,cool,.19);
  for(let j=0;j<4;j++){
   const x=s*(1.94+1.76*j);
   beam(V(x,.36,-8.04),V(x+s*(1.82+j*.58),6.2+j*.44,-8.96),.93,j%2?cool:0x7b9dff,.24);
   box(scene,belt,.57,.28,.53,x,.14,-8.04);
  }
  for(let j=0;j<10;j++){
   const z=j*2-7.25;
   box(scene,slab,.42,.18,.65,s*8.88,.10,z);
   box(scene,ice,.21,.025,.205,s*8.88,.21,z);
   flare(scene,s*8.88,.24,z,cool,.95,.58);
  }
 }
 for(const z of [-8.76,15.42]){
  box(scene,belt,21,.26,.41,0,.11,z);
  box(scene,ice,20.25,.014,.03,0,.21,z+.22);
  for(let i=-14;i<=14;i++){
   box(scene,i%3?ice:lilac,.22,.052,.19,i*.704,.29,z);
   flare(scene,i*.704,.34,z,0x659bff,1.4,.38);
  }
 }
 function timpani(){
  const g=new T.Group(),copper=standard(0xbb5d30,.76,.29),shell=standard(0xead9b4,.1,.66),rim=standard(0xb2bed3,.85);
  for(const [x,z,rad,h] of [[-.86,-.24,.39,1.06],[.01,.29,.47,.96],[.91,-.20,.385,1.01]]){
   const drum=add(g,new T.Group(),x,0,z);
   const kettle=mesh(drum,new T.SphereGeometry(rad,36,20,0,tau,pi/2,pi/2),copper,0,h-.06,0);kettle.scale.y=1.36;
   cyl(drum,shell,rad,rad,.039,0,h,0);hoop(drum,rim,rad,.026,0,h+.009,0);hoop(drum,metal,rad,.035,0,h-.064,0);
   cyl(drum,metal,.077,.16,.3,0,.19,0);
   for(let j=0;j<8;j++){
    const a=j*tau/8,s=Math.sin(a),c=Math.cos(a);
    bar(drum,rim,s*rad,h+.02,c*rad,s*rad,h-.145,c*rad,.018);
    if(j%2)bar(drum,metal,s*.04,.14,c*.04,s*rad,.02,c*rad,.027);
   }
  }
  for(const s of [-1,1]){
   bar(g,standard(0x9d653c),.085*s,.996,-.03,-s*.19,.996,.57,.011);
   mesh(g,new T.SphereGeometry(.039,12,8),shell,.085*s,.996,-.03);
  }return g;
 }
 const palettes=meta.ensemble?colors.map(rgb=>new T.Color("rgb("+rgb+")").getHex()):[0xf6b264,0xb99bff,0x81f2f8,0xfc8c9d,0x82baff,0xf3cc80];
 // Tiered walnut risers with narrow brass rings and small inlaid lamps.
 function parquet(){
   const c=document.createElement('canvas');c.width=c.height=512;const pen=c.getContext('2d');
   let seed=4205;function dice(){seed=seed*16807%2147483647;return seed/2147483647}
   for(let j=0;j<16;j++){
     const shade=92+Math.floor(24*dice());pen.fillStyle='rgb('+shade+','+Math.round(.63*shade)+','+Math.round(.43*shade)+')';pen.fillRect(0,j*32,512,32);
     for(let l=0;l<72;l++){
       const u=dice()*512,v=j*32+dice()*32;
       pen.fillStyle=dice()<.51?'#ffe4ad13':'#260c0c20';pen.fillRect(u,v,40+dice()*245,.75);
     }
     pen.fillStyle='#2b1418';pen.fillRect(0,j*32,512,1.5);pen.fillRect(70+dice()*360,j*32,1,32);
   }
   const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   return new T.MeshStandardMaterial({map:texture,metalness:.14,roughness:.55});
 }
 const wood=orchestral?parquet():null, bronze=standard(0xc28d50,.66,.33),rim=standard(0x11182a,.42,.48);
 function legacyModel(icon,col){
  if(icon==='drums')return createDrums(T);
  if(icon==='timpani')return timpani();
  if(['bass','mic','nylon','acoustic','perc'].includes(icon))return createBand(T,icon);
  if(['violin','trumpet'].includes(icon))return createOrchestra(T,icon);
  return createExtra(T,icon,col);
 }
 const clicks=[],roots=[];
 // Leave an open central aisle for the conductor. Explicit positions take priority.
 const scoreStand=large&&orchestral?concertDesks(T,'maestro'):null;
 const standZ=Math.min(6.3,frontEdge+.34);
 if(scoreStand){scoreStand.position.set(0,0,standZ);scene.add(scoreStand)}

 for(const [i,t] of tracks.entries()){
  const col=palettes[i],p=add(scene,new T.Group(),wx(t),0,wz(t)),rad=t.radius,h=t.platform;
  const band=basic(col);
  let bloom;
  if(orchestral){
   cyl(p,rim,rad-.018,rad+.035,h-.035,0,(h-.035)/2,0,54);
   if(h>.48){
     for(const offset of [.073,h-.141])hoop(p,bronze,rad,.013,0,offset,0);
     for(let j=-3;j<=3;j++){
       const angle=.39*j;
       box(p,metal,.069,h-.18,.045,Math.sin(angle)*rad,h/2,Math.cos(angle)*rad).rotation.y=angle;
     }
   }
   cyl(p,wood,rad,rad,.064,0,h-.032,0,64).receiveShadow=true;
   hoop(p,band,rad-.005,.014,0,h-.048,0);hoop(p,bronze,rad-.025,.023,0,h+.001,0);
   hoop(p,bronze,rad-.106,.008,0,h+.007,0);
   bloom=pool(p,0,.009,0,col,rad*4.35,rad*4.35,.32);
   pool(p,0,h+.006,0,col,rad*3.1,rad*3.1,.125);
  }else{
   const m=standard(0x131e35,.68,.52);
   cyl(p,belt,rad-.06,rad+.065,h-.046,0,(h-.046)/2,0,68);
   if(h>.5){
     for(let j=1;j<4;j++)hoop(p,lip,rad+.042-j*.021,.018,0,h*j*.22,0);
     for(const x of [-1,-.5,0,.5,1].map(a=>a*Math.min(1,rad*.8)))box(p,metal,.065,h-.12,.048,x,h/2,Math.sqrt(rad*rad-x*x)-.015);
   }
   cyl(p,m,rad,rad,.076,0,h-.038,0,68).receiveShadow=true;hoop(p,band,rad-.022,.018,0,h-.061,0);
   hoop(p,lip,rad-.075,.016,0,h+.004,0);hoop(p,band,rad-.155,.006,0,h+.005,0);
   bloom=pool(p,0,.009,0,col,rad*4.9,rad*4.9,.43);
   pool(p,0,h+.006,0,col,rad*3.9,rad*3.9,.33);
  }
  const section=meta.ensemble&&createEnsemble(T,t);
  const instr=section||legacyModel(t.icon,col);
  if(large&&!section){
    const size=new T.Box3().setFromObject(instr).getSize(V());
    const fit=Math.min(1,1.81*rad/Math.max(size.x,size.z),2.46/size.y);
    instr.scale.multiplyScalar(fit);
  }
  p.add(instr);instr.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}}); instr.position.y=h+.012;instr.rotation.y=-Math.atan2(wx(t),homeDepth-wz(t))*.78;
  pool(p,0,h+.011,0,0x000000,rad*(orchestral?2.14:3),rad*1.86,orchestral?.49:.7,true);
  for(const v of [-1,1])flare(p,v*(rad*.77),h+.075,-.41*rad,col,1.01,.50);
  const tag=t.tag=create('button','tag');tag.dataset.icon=t.icon;
  tag.style.setProperty('--rgb',colors[i]);tag.setAttribute('aria-label',t.name+'独奏');tag.title=t.name+' · 点击独奏或恢复合奏';
  const label=create('span','partName',t.name);
  tag.dataset.number=String(i+1).padStart(2,'0');
  Object.assign(label.style,{maxWidth:'clamp(5.45em,8vw,8em)',minWidth:'0',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'});
  tag.append(label);tag.onclick=()=>toggleSolo(i);overlay.append(tag);makeScope(t,i);
  roots.push({p,t,tag,band,bloom,col:new T.Color(col),instr});
  p.traverse(o=>{if(o.isMesh&&!o.material.transparent){clicks.push(o);o.userData.target=i}});
 }
 const pressed=new Set(),ray=new T.Raycaster(),floor=new T.Plane(V(0,1,0),0),pos=V(),facing=V();
 let lastT=0,active=true,tour=false,target=null,pathTime=0,drag=null,frame=0,size=[0,0],moving=false;
 const route=large?ensembleRoute():[
 [0,11.8,0,-1],[-2,8.1,-1,1.7],[-3.67,4.23,-4.9,1.1],[-2.48,1.75,-4.5,-1.4],
 [-3.18,-.75,-3.86,-4.12],[-1.12,-.57,0,-4.33],[1.91,-.48,2.86,-4.15],[4.9,-.88,4.36,-4.38],
 [7.63,-.24,3.75,.35],[7.65,3.22,4.45,1.04],[4.88,4.8,4.51,1.1],[2.1,5.07,0,2.79],[.05,6.94,0,2.7],[0,9.2,0,.22]
 ];
 let trail,gaze,tagH=30;
 const rhythm=tracks.find(t=>t.icon==='drums'||t.icon==='timpani');
 // Let audience cameras follow the actual footprint, including off-centre bands.
 function ensembleRoute(){
  const positions=tracks.map(t=>[wx(t.home),wz(t.home),t.radius]);
  const width=clamp(Math.max(...positions.map(([x,,r])=>Math.abs(x)+r))+.52,5,8.48);
  const rear=Math.max(-7.3,Math.min(...positions.map(([,z])=>z))-.12);
  const near=Math.min(homeDepth-2.3,frontEdge+1.28),middle=(near+rear)/2;
  const stops=[[0,homeDepth,0,0],[-2,near+1,-3,frontEdge-2],[-width*.68,near,-width*.69,frontEdge-1],
   [-width,middle+1,-4,middle],[-width,rear,-4,rear],[-width*.48,rear+1.8,-3,rear],
   [0,rear+1.7,0,rear],[width*.48,rear+1.8,3,rear],[width,rear,4,rear],[width,middle,4,middle-1],
   [width*.82,near-.75,4,frontEdge-1],[width*.4,near,0,frontEdge-2],[0,near+.78,0,0],[0,homeDepth-1.6,0,0]];
  return stops;
 }

 function aim(x,z){return Math.atan2(x-wx(ear),wz(ear)-z)}
 function safePoint(x,z,pad){
  for(let pass=0;pass<8;pass++){
   let clear=true;
   x=clamp(x,-8.58,8.58);z=clamp(z,-7.66,13.77);
   for(const t of tracks){
    if(freeAbove(t))continue;
    const dx=x-wx(t),dz=z-wz(t),min=t.radius+pad;
    if(Math.hypot(dx,dz)<min-.00001){
     clear=false;
     const a=Math.atan2(dx,dz);
     x=wx(t)+min*Math.sin(a);z=wz(t)+min*Math.cos(a);
    }
   }
   if(clear)return [x,z];
  }
  // At a wall or between touching risers, select the closest exposed rim.
  let best=Infinity,out=[wx(ear),wz(ear)];
  for(const t of tracks)for(let j=0;j<40;j++){
   const a=tau*j/40,u=wx(t)+(t.radius+pad)*Math.cos(a),v=wz(t)+(t.radius+pad)*Math.sin(a);
   if(Math.abs(u)>8.58||v< -7.66||v>13.77)continue;
   const d=Math.hypot(x-u,z-v);
   if(d<best&&tracks.every(k=>freeAbove(k)||Math.hypot(u-wx(k),v-wz(k))>=k.radius+pad-.00001)){
    best=d;out=[u,v];
   }
  }
  return out;
 }
 function locate(x,z){
  [x,z]=safePoint(x,z,.2);ear.x=.5+x/W;ear.z=baseZ+z/D;
 }
 function planTour(){
  const stops=route.map(([x,z])=>safePoint(x,z,large?.23:.38));
  const points=[],looks=[];
  const focus=route.map(([x,z,a,b],i)=>{
   if(i===0||i===route.length-1){
    return tracks.reduce((v,t)=>v.add(V(wx(t),t.platform+.9,wz(t))),V()).multiplyScalar(1/tracks.length);
   }
   const distance=t=>Math.hypot(wx(t)-a,wz(t)-b);
   const t=tracks.reduce((p,q)=>distance(p)<=distance(q)?p:q);
   const y=t.platform+(t.icon==='mic'?1.13:.86);
   return distance(t)<1.24?V(a,y,b):V(wx(t),y,wz(t));
  });
  // Preserve the original sweep and insert detours only where a riser blocks it.
  stops.forEach((start,i)=>{
   const next=(i+1)%stops.length;
   const segment=pathTo(...stops[next],start,large?.20:.34).points;
   for(let j=0;j<segment.length-1;j++){
    points.push(segment[j]);
    looks.push(focus[i].clone().lerp(focus[next],j/(segment.length-1)));
   }
  });
  trail=new T.CatmullRomCurve3(points,true);
  gaze=new T.CatmullRomCurve3(looks,true);
 }
 function stop(){endLift();tour=false;target=null;press(by('tour'),false);by('tourText').textContent='自动漫游';pressed.clear()}
 // Route clicks around occupied platforms on a small visibility grid.
 function pathTo(x,z,start=[wx(ear),wz(ear)],pad=.19){
  x=clamp(x,-8.54,8.54);z=clamp(z,-7.58,13.72);
  const end=[x,z];
  for(const {t} of roots){
    if(freeAbove(t))continue;
    const dx=x-wx(t),dz=z-wz(t),d=Math.hypot(dx,dz);
    if(d<t.radius+.21){
      const a=Math.atan2(start[0]-wx(t),start[1]-wz(t));
      end[0]=wx(t)+(t.radius+.29)*Math.sin(a);end[1]=wz(t)+(t.radius+.29)*Math.cos(a);
    }
  }
  if(large)[end[0],end[1]]=safePoint(end[0],end[1],pad+.022);
  const grid=[start,end];
  const obstacles=tracks.filter(t=>!freeAbove(t)).map(t=>[wx(t),wz(t),t.radius+pad]);
  const divisions=large?12:16;
  for(const {t} of roots)for(let j=0;j<divisions;j++){
   const a=j*tau/divisions,u=wx(t)+(t.radius+pad+.17)*Math.cos(a),v=wz(t)+(t.radius+pad+.17)*Math.sin(a);
   if(Math.abs(u)<=8.58&&v>=-7.66&&v<=13.77&&
      !obstacles.some(([x,z,r])=>(u-x)**2+(v-z)**2<r*r))grid.push([u,v]);
  }
  function visible(a,b){
    const u=b[0]-a[0],v=b[1]-a[1];
    for(const [x,z,radius] of obstacles){
     const ax=a[0]-x,az=a[1]-z,k=clamp(-(u*ax+v*az)/(u*u+v*v+1e-12),0,1);
     if((ax+u*k)**2+(az+v*k)**2<radius*radius-1e-7)return false;
    }return true
  }
  const estimate=grid.map(([u,v])=>Math.hypot(end[0]-u,end[1]-v));
  const dist=grid.map(()=>1e5),prev=[],done=new Set();dist[0]=0;
  for(let i=0;i<grid.length;i++){
   let a=-1;for(let j=0;j<grid.length;j++)if(!done.has(j)&&(a===-1||dist[j]+estimate[j]<dist[a]+estimate[a]))a=j;
   if(a===1||dist[a]===1e5)break;
   done.add(a);
   for(let j=1;j<grid.length;j++)if(!done.has(j)){
    const val=dist[a]+Math.hypot(grid[a][0]-grid[j][0],grid[a][1]-grid[j][1]);
    if(val<dist[j]&&visible(grid[a],grid[j])){dist[j]=val;prev[j]=a}
   }
  }
  const pts=[];for(let j=1;j!==undefined;j=prev[j])pts.unshift(V(grid[j][0],0,grid[j][1]));
  if(pts.length<2)pts.unshift(V(...[start[0],0,start[1]]));
  return new T.CatmullRomCurve3(pts,false);
 }
 function toSpot(x,z,at=null){
  stop();mode(true);

  const path=pathTo(x,z);
  target={path,at,t:0,dur:clamp(path.getLength()/4,.64,5.5),look,turn};
 }
 function glide(i){
  const t=tracks[i],dx=wx(ear)-wx(t),dz=wz(ear)-wz(t),a=Math.atan2(dx,dz);
  const gap=t.radius+(large?1.14:t.icon==='mic'?1.6:2.18);
  toSpot(wx(t)+Math.sin(a)*gap,wz(t)+Math.cos(a)*gap,t);
 }
 function shift(forward,side){
  const a=orient(),dx=forward*Math.sin(a)+side*Math.cos(a),dz=-forward*Math.cos(a)+side*Math.sin(a);
  let x=wx(ear),z=wz(ear);
  // Slide along a podium if a forward step points directly at its centre.
  for(const {t} of roots){
   if(freeAbove(t))continue;
   const vx=x-wx(t),vz=z-wz(t),d=Math.hypot(vx,vz);
   if(d<t.radius+.33&&d>.01&&(vx*dx+vz*dz)<0){
    const side=Math.sign(vz*dx-vx*dz||-1);
    const glide=Math.hypot(dx,dz)*.59*side;
    x+=glide*vz/d;z-=glide*vx/d;
   }
  }
  locate(x+dx,z+dz);place();
 }
 function startTour(){
  if(tour){stop();return}
  if(!active)view(true);stop();
  normalHeight();turn=look=0;Object.assign(ear,home);
  tracks.forEach(t=>Object.assign(t,t.home));
  planTour();mode(true);pathTime=0;tour=true;press(by('tour'),true);by('tourText').textContent='停止漫游';
  if(!playing)togglePlay();
 }
 function view(on){
  stop();active=on;document.body.classList.toggle('three',on);
  by('viewText').textContent=on?'俯视图':'3D 舞台';by('view').title=on?'俯视图 · 拖动调整乐器':'进入三维舞台';
  by('view').setAttribute('aria-label',by('view').title);press(by('view'),!on);
  if(!on)look=0;
  if(on){if(level!==null&&level<minHeight())normalHeight();locate(wx(ear),wz(ear))}
  lastT=0;place();resize();tip();
 }
 by('view').onclick=()=>view(!active);
 by('tour').onclick=startTour;
  function startLift(sign){
  stop();if(!spatial)mode(true);
  verticalInput=sign;heldAt=performance.now();liftBy(.25*sign);
 }
 function endLift(){verticalInput=0;by('rise').classList.remove('hold');by('sink').classList.remove('hold')}
 for(const [btn,sign] of [[by('rise'),1],[by('sink'),-1]]){
  btn.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   e.preventDefault();btn.setPointerCapture(e.pointerId);startLift(sign);btn.classList.add('hold');
  };
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=endLift;
  btn.onclick=e=>{if(e.detail===0){startLift(sign);endLift()}};
 }
 by('altitude').onclick=()=>{
  if(level===null){toast('当前高度随地形变化');return}
  stop();normalHeight();locate(wx(ear),wz(ear));place();toast('已恢复默认高度');
 };
 window.addEventListener('blur',endLift);
 function fly(dt){
  const direction=Number(pressed.has('t')||pressed.has('pageup'))-Number(pressed.has('f')||pressed.has('pagedown'));
  const pointerMove=verticalInput&&performance.now()-heldAt>190?verticalInput:0;
  if(direction||pointerMove)liftBy((direction||pointerMove)*dt*(pressed.has('shift')?5.6:2.85));
  if(level!==null){
   const limit=minHeight();
   goalY=clamp(goalY,limit,10);
   if(level!==goalY){
    level=Math.max(limit,level+(goalY-level)*(1-Math.exp(-dt*16)));
    if(Math.abs(level-goalY)<.003)level=goalY;
    place();
   }
  }
 }

 const keys=['t','f','pageup','pagedown','a','d','w','s','q','e','arrowleft','arrowright','arrowup','arrowdown','shift'];
 window.addEventListener('keydown',e=>{
  if(!active||panel.open||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toLowerCase();if(!keys.includes(k))return;
  if(e.target.tagName==='INPUT'&&k.startsWith('arrow'))return;
  e.stopImmediatePropagation();e.preventDefault();if(tour||target)stop();if(!spatial)mode(true);if(!e.repeat&&['t','f','pageup','pagedown'].includes(k))liftBy(['t','pageup'].includes(k)?.18:-.18);pressed.add(k);
 },true);
 window.addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()),true);
 window.addEventListener('blur',()=>{drag=null;pressed.clear()});
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();stop();if(!spatial)mode(true);
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,turn,look,id:e.pointerId,moved:false};
 };
 canvas.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;
  turn=drag.turn-dx*2.35/Math.min(innerWidth,innerHeight*1.4);
  look=clamp(drag.look+dy*1.73/innerHeight,-1.03,1.08);
  place();
 };
 canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
 canvas.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const did=drag.moved;drag=null;if(did)return;
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);
  const hit=ray.intersectObjects(clicks,false)[0];
  if(hit){glide(hit.object.userData.target);return}
  if(ray.ray.intersectPlane(floor,pos)&&Math.abs(pos.x)<12&&pos.z<16&&pos.z>-10){toSpot(pos.x,pos.z);return}
  toast('点地面前往，拖动画面环顾');
 };
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();stop();if(!spatial)mode(true);
  if(Math.abs(e.deltaY)>=Math.abs(e.deltaX))shift(clamp(-e.deltaY*.007,-.72,.72),0);
  else{turn+=e.deltaX*.002;place()}
 },{passive:false});
 function tick(dt){
  if(testing||panel.open)return;
  fly(dt);
  if(tour){
   if(!playing)return;
   pathTime=(pathTime+dt/48)%1;
   trail.getPoint(pathTime,pos);gaze.getPoint(pathTime,facing);
   locate(pos.x,pos.z);
   const angle=aim(facing.x,facing.z);
   turn+=deltaYaw(angle,turn)*(1-Math.exp(-dt*4));

   const incline=clamp((facing.y-seatY(wz(ear)))/Math.max(2,Math.hypot(pos.x-facing.x,pos.z-facing.z)),-.35,.38);
   look+=((incline-.071-eyeTilt(wz(ear)))*clamp((11.15-wz(ear))/3.4,0,1)-look)*(1-Math.exp(-dt*2.7));
  }else if(target){
   const p=target;p.t=Math.min(p.t+dt/p.dur,1);const f=p.t*p.t*(3-2*p.t);
   p.path.getPointAt(f,pos);locate(pos.x,pos.z);
   if(p.at){
    const a=aim(wx(p.at),wz(p.at)),dist=Math.hypot(wx(p.at)-wx(ear),wz(p.at)-wz(ear));
    turn=p.turn+deltaYaw(a,p.turn)*f;
    const incline=Math.atan2(p.at.platform+(p.at.icon==='mic'?1.12:.78)-seatY(wz(ear)),dist);
    look=p.look+f*(incline-.078-eyeTilt(wz(ear))-p.look);
   }
   if(p.t>=1)target=null;
  }else if(pressed.size){
   const key=(a,b)=>Number(pressed.has(a)||pressed.has(b)), speed=(pressed.has('shift')?5.4:2.65)*dt;
   turn+=(key('e')-key('q'))*dt*1.47;const up=key('w','arrowup')-key('s','arrowdown'),side=key('d','arrowright')-key('a','arrowleft');
   const norm=Math.max(1,Math.hypot(up,side));shift(up*speed/norm,side*speed/norm);return;
  }else return;
  place();
 }
 const map=by('locator'),mc=map.getContext('2d');
 function compass(){
  const size=map.width,half=size/2,s=size/25;
  const ex=half+wx(ear)*s,ez=half+(wz(ear)-3.3)*s;
  mc.clearRect(0,0,size,size);
  mc.lineWidth=1.45;mc.strokeStyle='#c6e4ff29';
  for(const rr of [.23,.43]){mc.beginPath();mc.arc(half,half,size*rr,0,tau);mc.stroke()}
  mc.fillStyle='#caeaff58';mc.beginPath();mc.moveTo(ex,ez);mc.arc(ex,ez,s*4,orient()-pi*.5-.47,orient()-pi*.5+.47);mc.closePath();mc.fill();
  for(const {t,col} of roots){
    mc.fillStyle='#'+col.getHexString();mc.beginPath();mc.arc(half+wx(t)*s,half+(wz(t)-3.3)*s,5.2,0,tau);mc.fill();
  }
  mc.fillStyle='#fff';mc.beginPath();mc.arc(ex,ez,6,0,tau);mc.fill();
 }
 // Group projected labels by actual depth and measured width on narrow displays.
 // If space is limited the mix panel always offers all of the tracks.
 function labelRows(w,h,notes,controls,safeBottom,numbered=false){
  const result=new Map(),rows=[];
  for(const root of [...roots].sort((a,b)=>wz(a.t)-wz(b.t))){
    let row=rows.at(-1);
    if(!row||wz(root.t)-row.depth>1.35){
      row={depth:wz(root.t),items:[]};rows.push(row);
    }
    row.items.push(root);
  }
  const half=item=>numbered?20:item.half;
  const lines=[];
  for(const row of rows){
   let line=[],used=0;
   for(const root of row.items.sort((a,b)=>wx(a.t)-wx(b.t))){
     const size=half(root)*2+5;
     if(line.length&&used+size>w-4){lines.push(line);line=[];used=0}
     line.push(root);used+=size;
   }
   lines.push(line);
  }
  const top=Math.max(h*.276,notes.bottom+6);
  const bottom=Math.min(h*.71,controls.top-tagH-7,safeBottom);
  const spacing=tagH+4,room=bottom-top-spacing*(lines.length-1);
  if(room<0)return result;
  const split=Math.ceil(lines.length/2);
  for(const [j,line] of lines.entries()){
    const sum=line.reduce((a,t)=>a+half(t)*2,0);
    const gap=Math.min(.13*w,(w-sum-8)/Math.max(1,line.length-1));
    let x=(w-sum-(line.length-1)*gap)*.5;
    const y=top+j*spacing+(j>=split?room:0);
    for(const item of line){result.set(item.t,[x+half(item),y]);x+=half(item)*2+gap}
  }
  return result;
 }
 function render(ts){
  const dt=lastT?Math.min(.085,(ts-lastT)*.001):0;lastT=ts;
  if(!active)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(w!==size[0]||h!==size[1]){
   document.body.classList.remove('numbered');
   for(const {tag} of roots)tag.hidden=false;
   tagH=0;
   for(const root of roots){
    const rect=root.tag.getBoundingClientRect();
    root.half=Math.ceil(rect.width/2);tagH=Math.max(tagH,Math.ceil(rect.height));
   }
   size=[w,h];r.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(3100000/(w*h))));r.setSize(w,h,false);
   cam.aspect=w/h;cam.fov=Math.min(124,Math.max(48.6,Math.atan((large?.70:.723)/cam.aspect)*360/pi));cam.updateProjectionMatrix();dirty=true;
  }
  if(!verticalInput&&level===goalY&&!dirty&&!tour&&!target&&!pressed.size&&!drag&&(!playing||reduce||ts-frame<32))return;
  frame=ts;tick(dt);
  cam.position.set(wx(ear),eyeY(wz(ear)),wz(ear));
  cam.rotation.set(inclination(),-orient(),0,'YXZ');cam.updateMatrixWorld();
  if(scoreStand)scoreStand.visible=tracks.every(t=>Math.hypot(wx(t),wz(t)-standZ)>t.radius+.4);
  const anchors=[];
  const bottom=by('switches').getBoundingClientRect().top;
  const safeBottom=bottom-tagH-6;
  const controls=by('elevation').getBoundingClientRect();
  const notes=by('coach').getBoundingClientRect();
  const avoid=['#view','#showNames','#elevation','#coach','header','.title h1','.edition span'].map(s=>document.querySelector(s)).filter(el=>el.getClientRects().length&&+getComputedStyle(el).opacity>.08).map(el=>el.getBoundingClientRect());
  const distant=large&&level===null&&wz(ear)>10&&Math.abs(look)<.11&&Math.abs(Math.sin(orient()/2))<.10;
  const rack=distant&&w/h<.91&&w<790&&tracks.every(t=>t.x===t.home.x&&t.z===t.home.z);
  let seats=rack?labelRows(w,h,notes,controls,safeBottom):null;
  // On the smallest screens use the map numbers if names cannot fit in rows.
  const numbered=rack&&!seats.size;
  if(numbered)seats=labelRows(w,h,notes,controls,safeBottom,true);
  document.body.classList.toggle('numbered',numbered);
  const backEdge=distant?Math.min(...tracks.map(wz)):0;
  for(const [i,{p,t,tag,band,col,bloom}] of roots.entries()){
   if(p.position.x!==wx(t)||p.position.z!==wz(t))r.shadowMap.needsUpdate=true; p.position.set(wx(t),0,wz(t));
   t.updateScope();
   const bright=spatial&&(solo>=0&&solo!==i||t.volume===0)?.21:1;
   band.color.copy(col).multiplyScalar(bright*(.69+t.energy*1.56));bloom.material.opacity=bright*(.27+.55*t.energy);
   pos.copy(p.position);pos.y=t.platform+.018;
   pos.z+=t.radius*(large?.78:h<650?.22:.54);
   const dist=cam.position.distanceTo(p.position);pos.project(cam);
   let x=(pos.x+1)*.5*w,y=(1-pos.y)*.5*h+5;
   const half=numbered?21:roots[i].half+1;
   const front=pos.z<1&&pos.z>-1;
   // Looking from the audience in portrait, the front instruments project
   // onto the rear risers. Move the rear row's names into the clear sky.
   if(!large&&front&&w<940&&w/h<.92&&p.position.z<-2.8&&wz(ear)>8&&dist>11&&
      level===null&&Math.abs(look)<.15&&Math.abs(Math.sin(orient()/2))<.15){
    facing.copy(p.position);facing.y=t.platform+2.67;facing.project(cam);
    const high=(1-facing.y)*.5*h-tagH-3;
    if(high>68&&high>=notes.bottom-14)y=Math.max(high,notes.bottom+5);
   }
   if(rack&&seats.has(t)){
    [x,y]=seats.get(t);
   }else if(distant&&front&&wz(t)-backEdge<1.10){
    facing.copy(p.position);facing.y=t.platform+1.83;facing.project(cam);
    y=Math.max((1-facing.y)*.5*h-tagH-4,document.querySelector('.edition').getBoundingClientRect().bottom+6);
   }else if(dist<6||!front||y>safeBottom){
    facing.copy(p.position);facing.y=t.platform+1.02;facing.project(cam);
    if(facing.z<1&&facing.z>-1&&Math.abs(facing.x)<1&&Math.abs(facing.y)<.98){
     x=(facing.x+1)*.5*w;
     y=clamp(Math.min(y<0?safeBottom:y,safeBottom),75,safeBottom);
    }else if(!front||y>safeBottom+32)continue;
   }
   if(x<8||x>w-8||y<69||y>safeBottom+28)continue;
   x=clamp(x,half+5,w-half-5);y=Math.min(y,safeBottom);
   anchors.push({tag,x,y,dist,half});
  }
  const used=[],visibleTags=new Set();
  for(const {tag,x:origin,y:y0,half} of anchors.sort((a,b)=>(b.tag.classList.contains("solo")-a.tag.classList.contains("solo"))||a.dist-b.dist)){
   let best=1e6,x=0,y=0;
   const dxs=rack&&seats.size?[0]:[0,-6,6,-18,18,-30,30,-52,52];
   const dys=rack&&seats.size?[0]:[0,-9,9,-17,17,-29,29,-42,42];
   for(const dy of dys)for(const dx of dxs){
     const cost=Math.abs(dx)+1.15*Math.abs(dy);if(cost>=best)continue;
     const u=origin+dx,v=y0+dy;
     if(u-half<2||u+half>w-2||v<59||v>safeBottom)continue;
     if(avoid.some(r=>u+half+3>=r.left&&u-half-3<=r.right&&v+tagH+2>=r.top&&v-2<=r.bottom))continue;
     if(used.some(([a,b,l])=>Math.abs(u-a)<half+l+1&&Math.abs(v-b)<tagH+3))continue;
     best=cost;x=u;y=v;
   }
   if(best===1e6)continue;
   visibleTags.add(tag);
   tag.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translateX(-50%)';used.push([x,y,half]);
  }
  for(const {tag} of roots)tag.hidden=!visibleTags.has(tag);
  document.body.classList.toggle('inside',level!==null||Math.abs(wx(ear))>1.4||wz(ear)<8||Math.abs(Math.sin(orient()/2))>.18||Math.abs(look)>.18);
  const pulse=rhythm?.energy??Math.max(...tracks.map(t=>t.energy||0));
  if(!reduce)for(const {mat,strength} of beams)mat.uniforms.gain.value=strength*(.94+pulse*.25);
  compass();r.render(scene,cam);dirty=false;
 }
 view(true);
 return {render,view,stop,get active(){return active},get touring(){return tour},get calls(){return r.info.render.calls}};
}
