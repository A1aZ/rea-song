function stageEngine(canvas,changed,opts){
 const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.055,98);
 const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})||canvas.getContext('webgl',{alpha:true,antialias:true});
 if(!ctx)throw Error('WebGL unavailable');
 const renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true});
 renderer.setClearColor(0xffffff,0);
 renderer.outputColorSpace=T.SRGBColorSpace;
 const env=new RoomEnvironment(renderer),pm=new T.PMREMGenerator(renderer);
 scene.environment=pm.fromScene(env,.034).texture;pm.dispose();env.dispose();
 const light=(color,p,x,y,z)=>{
  const lamp=new T.DirectionalLight(color,p);lamp.position.set(x,y,z);scene.add(lamp)
 };
 scene.add(new T.HemisphereLight(0xfafaff,0xd3d6ff,.84));
 light(0xfffafa,1.52,-5,8,5);
 light(0xbdd4ff,1.04,3,3,-6);
 light(0xffe5e1,.47,7,3,2);
 const hall=makeTheatre(T,scene);
 const sources=hall.positions.map(v=>v.clone()),ray=new T.Raycaster(),ndc=new T.Vector2();
 const pressed=new Set(),pointers=new Map();
 const p={x:0,y:5.4,z:15,yaw:0,pitch:-.238};
 let directing=false;
 let headYaw=0,headPitch=0;
 let home={...p},active=false,tour=false,traverseTime=0,fly=null,follow=true;
 let drag=null,pinch=0,hasMoved=false,ow=1,oh=1,compress=1,camDirty=true;
 const flat=(x,z)=>z+.026*(x/compress)**2;
 function deckAt(x,z){
  const d=flat(x,z);
  return (hall.slabs.find(s=>d>=s.back)||hall.slabs.at(-1)).y;
 }
 const route=[[0,5.4,15,0,1.36,-1.2],[-4.8,3.4,8.9,-2,1.4,-.5],[-7,2.6,5,-4,1,.3],
   [-4.4,2.32,4.25,-.5,1.19,.31],[-1.51,2.25,3.85,-1.2,1.5,-.6],
   [-1.1,2.55,1.27,-3.5,1.82,-2],[-3.5,3.32,-1.77,-4.3,2.53,-5.25],
   [-1.83,3.38,-4.11,0,2.7,-6.14],[2.81,3.35,-4.47,4.71,2.4,-5.38],
   [6.86,3.75,-2.6,2.64,1.7,-.6],[6.99,3.18,2.5,4,1.38,1.3],
   [5.38,2.29,5.83,2.4,1,1.8],[.9,2.78,6.88,0,1.52,-1.5],[1,5.45,11,0,1.3,-2.04]];
 const trip=new T.CatmullRomCurve3(route.map(v=>V(...v)),true);
 const aim=new T.CatmullRomCurve3(route.map(v=>V(...v.slice(3))),true);
 function reset(){
  stop();release();follow=true;hasMoved=false;
  Object.assign(p,home);camDirty=true;changed()
 }
 function resize(w,h){
  const wasHome=!hasMoved;
  ow=w;oh=h;
  const a=w/h,portrait=cap(0,(1.3-a)/.85,1);
  compress=1-portrait*.425;
  hall.stage.scale.x=compress;
  for(const [i,s] of sources.entries())s.x=hall.positions[i].x*compress;
  const y=5.42+portrait*4,z=15-portrait*2.65;
  const pitch=-Math.atan2(y-(1.37+.30*portrait),z+1.18);
  home={x:0,y,z,yaw:0,pitch};
  if(wasHome)Object.assign(p,home);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h))));
  renderer.setSize(w,h,false);camera.aspect=a;
  const tan=Math.max(.344+portrait*.098,(.625-.221*portrait)/a);
  camera.fov=Math.atan(tan)*360/Math.PI;camera.updateProjectionMatrix();camDirty=true
 }
 function cameraUpdate(){
  camera.position.set(p.x,p.y,p.z);camera.rotation.set(cap(-1.55,p.pitch+headPitch,1.55),-(p.yaw+headYaw),0,'YXZ');
  camera.updateMatrixWorld();opts.listen(camera,sources);
  document.body.classList.toggle('closeup',active&&(p.z<home.z-2.7||Math.abs(p.yaw+headYaw)>.27||Math.abs(p.pitch+headPitch-home.pitch)>.19));
  opts.meter(p);
  camDirty=false
 }
 function nearestHeight(x,z){
   const ground=deckAt(x,z);
   return min(10,max(ground+.88,1.59+cap(0,(z-3.4)/(home.z-3.4),1)*(home.y-1.59)+cap(0,(3.4-flat(x,z))/9.4,1)*1.82))
 }
 function protect(){
   p.z=cap(-9.4,p.z,19.8);p.x=cap(-10,p.x,10);
   p.pitch=cap(-1.47,p.pitch,1.235);p.y=cap(deckAt(p.x,p.z)+.53,p.y,11.5);
   for(const [i,center] of sources.entries()){
    const d=Math.hypot(p.x-center.x,p.z-center.z);
    if(p.y>center.y+.69*hall.models[i].s+.24||d>=1.06)continue;
    const yaw=Math.atan2(p.x-center.x,p.z-center.z);
    p.x=center.x+Math.sin(yaw)*1.06;p.z=center.z+Math.cos(yaw)*1.06;
   }
   camDirty=hasMoved=true
 }
 function step(forward,right,vertical,turn){
    const co=Math.cos(p.yaw+headYaw),si=Math.sin(p.yaw+headYaw);
    p.x+=co*right+si*forward;p.z+=si*right-co*forward;
    if(vertical)follow=false;
    p.yaw+=turn;p.y+=vertical;
    if(follow&&(forward||right)){
      p.y=nearestHeight(p.x,p.z);
      p.pitch=home.pitch*(.38+.62*cap(0,(p.z-2)/(home.z-2),1))
    }
    protect()
 }
 function moveKey(key,dt,fast){
    let on=(k)=>key?k===key:pressed.has(k);
    let x=Number(on('d')||on('arrowright'))-Number(on('a')||on('arrowleft')),
        z=Number(on('w')||on('arrowup'))-Number(on('s')||on('arrowdown')),
        y=Number(on('t')||on('pageup'))-Number(on('f')||on('pagedown')),
        turn=Number(on('e'))-Number(on('q'));
    const distance=dt*(fast?6.8:3.25)/max(1,Math.hypot(x,z));
    step(z*distance,x*distance,y*dt*(fast?5.2:2.58),turn*dt*1.30)
 }
 function keydown(k,repeat,fast){
  if(!active||!['shift','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','t','f','pageup','pagedown','q','e'].includes(k))return false;
  if(repeat||pressed.has(k))return true;
  if(k!=='shift'){stop();opts.unhover();moveKey(k,.056,fast)}
  pressed.add(k);changed();return true
 }
 function turnTo(point,at){
   const dx=at.x-point.x,dz=point.z-at.z;
   return {yaw:Math.atan2(dx,dz),pitch:Math.atan2(at.y-point.y,Math.hypot(dx,dz))}
 }
 function glide(i){
  if(!active)return;
  stop();follow=false;hasMoved=true;
  const c=sources[i],a=Math.atan2(-c.x,13-c.z)*.55;
  const dist=mobile?3.5:4.75;
  const to=V(c.x+Math.sin(a)*dist,c.y+1.02,c.z+Math.cos(a)*dist);
  const look=turnTo(to,c);
  fly={from:{...p},to:{x:to.x,y:to.y,z:to.z,...look},t:0,secs:reduced?.04:1.06};changed()
 }
 function animate(dt){
   if(!active)return;
   if(tour&&!music.paused){
     traverseTime=(traverseTime+dt/58)%1;
     const pos=trip.getPoint(traverseTime),at=aim.getPoint(traverseTime);
     pos.x*=compress;at.x*=compress;
     const look=turnTo(pos,at);
     Object.assign(p,{x:pos.x,y:pos.y,z:pos.z,...look});protect()
   }else if(fly){
     const f=fly;f.t=min(1,f.t+dt/f.secs);
     const a=f.t*f.t*(3-2*f.t);
     for(const k of ['x','y','z','pitch'])p[k]=mix(f.from[k],f.to[k],a);
     const angle=f.to.yaw-f.from.yaw;
     p.yaw=f.from.yaw+a*Math.atan2(Math.sin(angle),Math.cos(angle));
     p.y+=Math.sin(a*Math.PI)*min(1.35,Math.abs(f.to.z-f.from.z)*.13);
     protect();if(f.t===1)fly=null
   }else if(pressed.size)moveKey('',dt,pressed.has('shift'))
 }
 function display(t,r,picked,hovered){
   if(directing){
     const {x,y,z,yaw,pitch}=director.pose(t,sources,home,camera.aspect,camera.fov);
     Object.assign(p,{x,y,z,yaw,pitch});camDirty=true;
   }
   if(camDirty)cameraUpdate();
   hall.animation(t,r,picked,hovered,reduced);
   const scale=1-(1-compress)*.47;
   for(const q of hall.models){
    q.base.scale.multiplyScalar(scale);
    q.base.scale.x/=compress
   }
   renderer.render(scene,camera);
   const data=[];
   for(const [i,q] of hall.models.entries()){
     const center=sources[i].clone();center.y=q.base.position.y;
     const a=center.clone().project(camera);
     const b=center.clone();b.y+=q.height*scale/2;b.project(camera);
     const pos=center.clone().applyMatrix4(camera.matrixWorldInverse);
     const h=Math.abs(a.y-b.y)*oh;
     const x=(a.x+1)*ow*.5,y=(1-a.y)*oh*.5;
     data.push({i,x,y,z:h,depth:-pos.z,visible:a.z<1&&a.z>-1&&x>=0&&x<=ow&&y>=0&&y<=oh});
   }
   return data
 }
 function pick(x,y){
   ndc.set(2*x/ow-1,1-2*y/oh);
   ray.setFromCamera(ndc,camera);
   const hits=ray.intersectObjects(hall.targets,false);
   if(hits.length)return hits[0].object.userData.part;
   let best=.54,idx=-1;
   for(const q of layout){
    if(!q.visible)continue;
    const d=Math.hypot(x-q.x,y-q.y)/max(32,q.z);
    if(d<best){best=d;idx=q.i}
   }
   return idx
 }
 function stop(){
  hasMoved=hasMoved||tour||!!fly||directing;
  directing=false;press($('direct'),false);
  tour=false;fly=null;opts.tour(false)
 }
 function auto(){
  if(tour){stop();changed();return}
  release();stop();follow=false;traverseTime=0;
  tour=true;opts.tour(true);changed()
 }
 function release(){
  opts.cancelHold();pressed.clear();pointers.clear();drag=null;pinch=0;
  canvas.style.cursor='grab';opts.unhover()
 }
 function distance(){
   const pts=[...pointers.values()];return Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)
 }
 canvas.onpointerdown=e=>{
   if(!active||(e.button!==0&&e.button!==2))return;
   e.preventDefault();if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   stop();opts.unhover();canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pointers.size===2){opts.cancelHold();pinch=distance();drag=null;return}
   if(pointers.size!==1)return;
   drag={x:e.clientX,y:e.clientY,start:{...p},moved:false,orbit:e.shiftKey||e.button===2};
   if(!drag.orbit)opts.beginHold(e,pick(e.clientX,e.clientY));
   canvas.style.cursor='grabbing'
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointermove=e=>{
  if(!active)return;
  const x=e.clientX,y=e.clientY;
  if(!pointers.has(e.pointerId)){
    if(e.pointerType==='touch'||pointers.size||tour||fly)return;
    const i=pick(x,y);canvas.style.cursor=i<0?'grab':'pointer';opts.hover(i,x,y);return
  }
  pointers.set(e.pointerId,{x,y});
  if(pointers.size===2){
    const d=distance();if(d>0&&pinch>0){step(cap(-.76,Math.log(d/pinch)*8,.76),0,0,0);changed()}
    pinch=d;return
  }
  if(!drag)return;
  const dx=x-drag.x,dy=y-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?9:4))return;
  if(!drag.moved)opts.cancelHold();
  drag.moved=true;
  const start=drag.start;
  if(drag.orbit){
    const a=dx*3.6/ow,r=Math.hypot(start.x,start.z+1.25),a0=Math.atan2(start.x,start.z+1.25);
    p.x=r*Math.sin(a0-a);p.z=r*Math.cos(a0-a)-1.25;
    p.y=cap(.64,start.y+dy*.015,11.5);
    Object.assign(p,turnTo(p,V(0,1.52,-1.25)));follow=false;
  }else{
    p.yaw=start.yaw-dx*2.10/min(ow,oh*1.7);p.pitch=start.pitch+dy*1.45/oh;follow=false
  }
  protect();changed()
 };
 canvas.onpointerup=e=>{
   pointers.delete(e.pointerId);
   if(pointers.size||!drag)return;
   const click=!drag.moved&&!drag.orbit;
   drag=null;canvas.style.cursor='grab';
   if(click){
    if(opts.finishHold(e))return;
    const i=pick(e.clientX,e.clientY);
    if(i>=0){opts.select(i);return}
    ndc.set(2*e.clientX/ow-1,1-2*e.clientY/oh);
    ray.setFromCamera(ndc,camera);
    const here=ray.intersectObjects(hall.grounds,false)[0];
    if(here){
      const {x,z}=here.point;follow=true;hasMoved=true;
      const y=nearestHeight(x,z);
      fly={from:{...p},to:{x,y,z,yaw:p.yaw,pitch:-.13},t:0,secs:reduced?.04:.9};changed();
    }else opts.select(-1)
   }
 };
 canvas.onpointercancel=()=>release();
 canvas.onlostpointercapture=e=>{if(pointers.has(e.pointerId))release()};
 canvas.onpointerleave=e=>{if(!pointers.size)opts.leave(e)};
 canvas.addEventListener('wheel',e=>{
  if(!active)return;e.preventDefault();stop();opts.unhover();
  if(Math.abs(e.deltaY)>=Math.abs(e.deltaX))step(cap(-1.4,-e.deltaY*(e.ctrlKey?.042:.006),1.4),0,0,0);
  else step(0,0,0,e.deltaX*.0016);changed()
 },{passive:false});
 return {resize,display,animate,reset,auto,release,glide,stop,keydown,
  setActive(v){active=v;if(!v){release();stop()}else{camDirty=true}},
  keyup:k=>pressed.delete(k),busy:()=>!!(fly||pressed.size||tour&&!music.paused),
  direct(enabled){
    release();stop();directing=!!enabled;press($('direct'),directing);changed()
  },
  get home(){return {...home}},get directing(){return directing},
  state:()=>({...p,tour,directing}),get tour(){return tour},
  head(yaw,pitch){
    if(!Number.isFinite(yaw)||!Number.isFinite(pitch))return;
    headYaw=yaw;headPitch=pitch;
    cameraUpdate();if(active)changed()
  },
  place(){cameraUpdate()},get camera(){return camera},get sources(){return sources}
 }
}
