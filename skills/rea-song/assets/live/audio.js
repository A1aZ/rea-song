const W=18, D=24, baseZ=.36;
const wx=t=>(t.x-.5)*W,wz=t=>(t.z-baseZ)*D;
// The listener and the camera share the same rake and orientation.
const audienceLift=4.05+clamp((frontEdge-4)*.39,0,.9);
const seatY=z=>large
 ?1.68+clamp((z-4.3)/(homeDepth-4.3),0,1)*audienceLift+clamp((2.6-z)/8.6,0,1)*1.84
 :1.68+clamp((z-5)/6.8,0,1)*2.42+clamp((1.05-z)/4.1,0,1)*1.2;
const eyeTilt=z=>large?-.09-(.26+(audienceLift-4.05)*.066)*clamp((z-4)/(homeDepth-4),0,1):-.09-.152*clamp((z-4)/7.8,0,1);
let walk=null,reference=false,look=0;
const floorAt=t=>t.platform;
const orient=()=>turn+yaw;
// Active lift control locks a world-space height. The normal walking path follows the audience rake.
let level=null,goalY=null,verticalInput=0,heldAt=0;
const eyeY=z=>level===null?seatY(z):level;
const freeAbove=t=>level!==null&&level>t.platform+2.64;
function minHeight(){
 let limit=.6;
 for(const t of tracks)if(Math.hypot(wx(ear)-wx(t),wz(ear)-wz(t))<t.radius+.19)limit=Math.max(limit,t.platform+2.68);
 return limit;
}
function liftBy(delta){
 if(level===null)goalY=level=seatY(wz(ear));
 goalY=clamp(goalY+delta,minHeight(),10);
 dirty=true;
}
function normalHeight(){
 level=goalY=null;verticalInput=0;
 for(const el of [by('rise'),by('sink')])el.classList.remove('hold');
}
function heightUI(){
 const value=eyeY(wz(ear)).toFixed(1)+' m';
 const n=by('altitude').lastElementChild;
 if(n.textContent!==value)n.textContent=value;
 by('elevation').classList.toggle('manual',level!==null);
}
function viewPitch(z){
 const neutral=eyeTilt(z)+look;
 if(level===null)return clamp(neutral+pitch,-1.42,1.4);
 const span=clamp(3.8+z*.58,3.3,11.5);
 return clamp(Math.atan2(span*Math.sin(neutral)+(seatY(z)-level)*Math.cos(neutral),span*Math.cos(neutral))+pitch,-1.42,1.4);
}

const inclination=()=>viewPitch(wz(ear));
const deltaYaw=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Each track has a stereo pair. Bass instead carries two complementary mono bands.
// An optional drum pair carries independently recorded cymbals on a single clock.
const dimensions={
 violin1:[1.03,.81],violin2:[.95,.84],contrabass:[.7,1.05],flute:[.55,1.05],oboe:[.46,1.05],bassoon:[.48,1.07],
 horn:[.6,.99],trombone:[.69,1.06],triangle:[.18,1.13],crash:[.54,.93],bassdrum:[.38,.89],snare:[.29,.86],
 violin:[1.53,1.1],viola:[.54,1.1],cello:[.53,.83],clarinet:[.38,1.15],
 keys:[1.1,1],mic:[.32,1.65],drums:[.65,.82],trumpet:[1.26,1.26],
 timpani:[1.11,1.1],layer:[1.05,1.1],
 nylon:[.33,.69],acoustic:[.36,.72],perc:[.48,.90]
};
function centerX(t){
 return reference?t.referencePan*6.5+wx(t)-wx(t.home):wx(t);
}
function xyz(t,i){
 const cx=centerX(t),h=floorAt(t),z=wz(t);
 if(t.icon==='bass')return i===0?[wx(t)-wx(t.home),h+.6,z]:[cx,h+1.03,z];
 if(i>1){
   const hat=i===2;
   const x=reference?t.cymbalPans[i-2]*6.5+wx(t)-wx(t.home):cx-(hat?.55:1.35);
   return [x,h+(hat?1.24:1.66),z+(hat?.18:-.04)];
 }
 const [span,height]=dimensions[t.icon]||dimensions.layer;
 // Additional visual seats widen a stereo section without duplicating audio.
 const width=meta.ensemble?Math.min(.8*t.radius,t.seats>1?.32+.195*Math.sqrt(t.seats):Math.min(span,.46)):span;
 return [cx+(i===0?-1:1)*(reference?t.referenceWidth*7:width),h+height,z];
}
const distanceGain=d=>1/Math.pow(1+Math.pow(d/4.2,2),.38);
function place(){
 heightUI();dirty=true;
 const angle=orient(),co=Math.cos(angle),si=Math.sin(angle),elev=inclination(),cp=Math.cos(elev),sp=Math.sin(elev);
 listener.style.left=100*ear.x+'%';listener.style.top=100*ear.z+'%';
 by('heading').style.transform='rotate('+angle+'rad)';
 for(const [i,t] of tracks.entries()){
  t.el.style.left=100*t.x+'%';t.el.style.top=100*t.z+'%';
  const active=solo<0||i===solo;
  for(const el of [t.el,t.tag])if(el){
   el.classList.toggle('dim',spatial&&(!active||t.volume===0));el.classList.toggle('solo',spatial&&i===solo);press(el,spatial&&i===solo);
  }
  if(!t.panNode)continue;
  const ex=wx(ear),ez=wz(ear),ey=eyeY(ez);
  const cX=centerX(t);
  const d=Math.hypot(cX-ex,wz(t)-ez,floorAt(t)+1.1-ey);
  const compensated=distanceGain(d)/t.refDist;
  const vol=active?t.volume*1.31*t.baseGain:0;
  const spread=t.icon==='violin'&&reference?1.095:1;
  const direct=clamp(compensated,.41,2.38);
  const back=Math.max(0,((wz(t)-ez)*co-(cX-ex)*si)/Math.max(d,.6));
  for(const [j,pan] of t.emitters.entries()){
   const [x,y,z]=xyz(t,j);
   const dx=x-ex,dz=z-ez,dy=y-ey;
   const r=dx*co+dz*si,front=dx*si-dz*co;
   const near=Math.hypot(dx,dz,dy);
   const u=dy*cp-front*sp,f=front*cp+dy*sp;
   if(pan.positionX){
    param(pan.positionX,r,.014);param(pan.positionY,u,.014);param(pan.positionZ,-f,.014);
   }else pan.setPosition(r,u,-f);
   const mono=t.icon==='bass'||j>1;
   const base=mono?1:.5*t.correction;
   const relative=(t.icon==='bass'&&j===0)?clamp(distanceGain(near)/t.refDist,.5,1.48):direct*clamp((5+d)/(5+near),.78,1.28);
   const level=base*relative*spread*(j===3?1.09:1);
   param(t.paths[j].gain,level,.025);
  }
  param(t.gain.gain,vol,.018);if(t.cym)param(t.cym.gain,vol*t.cymGain/t.baseGain,.018);
  param(t.send.gain,(reference?.033:.082)*(1+.28*back)*clamp(Math.sqrt(compensated),.65,1.36),.045);
  param(t.filter.frequency,clamp(20900-235*d-6350*back,6000,20000),.036);
 }
 if(!bus)return;
 param(bus.gain,spatial?1:0,.022);param(original.gain,meta.originalGain*(spatial?0:.84),.022);
}
function roomIR(){
 const n=Math.ceil(ctx.sampleRate*.87),ir=ctx.createBuffer(2,n,ctx.sampleRate);
 let seed=327;
 for(let c=0;c<2;c++){
  const p=ir.getChannelData(c);let z=0;
  for(let j=0;j<n;j++){
   seed=(seed*16807)%2147483647;
   z=z*.65+.35*(2*seed/2147483647-1);
   if(j>.038*ctx.sampleRate)p[j]=z*.09*Math.exp(-6.2*j/n);
  }
  [.017,.027,.042,.061,.077].forEach((v,i)=>p[Math.round(ctx.sampleRate*(v+.004*(i%2?1-c:c)))]=.53*Math.pow(-.78,i));
 }
 const rev=ctx.createConvolver();rev.normalize=false;rev.buffer=ir;rev.connect(bus);return rev;
}
function graph(){
 ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive',sampleRate:44100});
 master=ctx.createGain();master.gain.value=testing?0:volume;master.connect(ctx.destination);
 limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-4;limiter.knee.value=4;limiter.ratio.value=14;limiter.attack.value=.002;limiter.release.value=.16;const safety=ctx.createGain();safety.gain.value=.78;limiter.connect(safety).connect(master);
 const split=ctx.createChannelSplitter(2);limiter.connect(split);
 for(let i=0;i<2;i++){const meter=ctx.createAnalyser();meter.fftSize=2048;split.connect(meter,i);meters.push(meter)}
 original=ctx.createGain();original.gain.value=0;original.connect(limiter);
 bus=ctx.createGain();bus.connect(limiter);
 const room=roomIR();
 for(const t of tracks){
  t.refDist=distanceGain(Math.hypot(wx(t.home),wz(t.home)-wz(home),floorAt(t)+1.1-seatY(wz(home))));
  t.baseGain=t.gain;
  t.entry=ctx.createAnalyser();t.entry.fftSize=1024;t.samples=new Float32Array(1024);
  t.gain=ctx.createGain();t.gain.gain.value=0;
  t.filter=ctx.createBiquadFilter();t.filter.type='lowpass';t.filter.Q.value=-3;
  t.entry.connect(t.gain).connect(t.filter);
  t.send=ctx.createGain();t.send.gain.value=0;t.filter.connect(t.send).connect(room);
  const branch=ctx.createChannelSplitter(2);t.filter.connect(branch);
  let cy;
  if(t.cymbals){
    t.cym=ctx.createGain();t.cym.gain.value=0;
    cy=ctx.createChannelSplitter(2);t.cym.connect(cy);
    t.cym.connect(t.send);
  }
  // Meter the sum of this instrument's panners without routing it back to the mix.
  t.scope=ctx.createAnalyser();t.scope.fftSize=8192;
  t.flatScope=ctx.createAnalyser();t.flatScope.fftSize=8192;
  t.entry.connect(t.flatScope);
  if(cy){
    t.overheads=ctx.createGain();t.overheads.connect(t.cym);t.overheads.connect(t.flatScope);
  }
  t.paths=[];
  t.emitters=Array.from({length:t.cymbals?4:2},(_,i)=>{
   const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.rolloffFactor=0;
   const g=ctx.createGain();g.gain.value=0;t.paths.push(g);
   (i<2?branch:cy).connect(g,i%2);g.connect(p);p.connect(bus);p.connect(t.scope);return p;
  });
  t.panNode=t.emitters[0];
 }
 place();
}
