// Five short windows of the same channel's audio. Smooth the level in time
// instead of tracing every PCM peak. A quiet channel has no animated motion.
function makeScope(t,i){
 const canvas=create('canvas','scope');canvas.width=88;canvas.height=80;
 canvas.setAttribute('aria-hidden','true');
 t.tag.prepend(canvas);t.tag.title=t.name+' · 点名称独奏，再点恢复合奏';
 const ctx2=canvas.getContext('2d'),samples=new Float32Array(8192);
 const levels=new Float32Array(5),weight=[.31,.69,1,.69,.31];
 const gain=({violin:1.52,bass:.86,mic:1.05,drums:.88,trumpet:1.55,timpani:1.65})[t.icon]||1.15;
 let prior=0,blank=false;
 t.updateScope=()=>{
  const audible=playing&&t.scope&&(!spatial||((solo<0||solo===i)&&t.volume>0));
  const now=performance.now(),dt=Math.min(.075,(now-prior)*.001);prior=now;
  if(audible)(spatial?t.scope:t.flatScope).getFloatTimeDomainData(samples);
  let peak=0,sum=0;
  for(let k=0;k<5;k++){
   let sq=0;
   if(audible){
    const end=samples.length-(4-k)*1280;
    for(let j=end-1280;j<end;j++){
     const v=samples[j];sq+=v*v;
     peak=Math.max(peak,Math.abs(v));
    }
   }
   sum+=sq;
   const rms=Math.sqrt(sq/1280);
   const target=Math.tanh(Math.pow(Math.max(0,rms-.0003)*gain*7,.72));
   const tau=target>levels[k]?.048:.124;
   levels[k]+=(target-levels[k])*(1-Math.exp(-dt/tau));
  }
  const active=peak>.00036;
  if(active!==t.tag.classList.contains('sounding'))t.tag.classList.toggle('sounding',active);
  t.energy=active&&!reduce?t.energy+(Math.min(1,Math.pow(sum/6400,.31)*2.4)-t.energy)*.30:0;
  if(!active){
   levels.fill(0);
   if(blank)return;
  }
  blank=!active;
  ctx2.clearRect(0,0,88,80);
  ctx2.strokeStyle='rgb('+colors[i]+')';ctx2.lineCap='round';ctx2.lineWidth=10;
  ctx2.globalAlpha=active?1:.48;
  ctx2.beginPath();
  for(let k=0;k<5;k++){
   const amount=reduce?(active?.49:0):levels[k];
   const half=.25+weight[k]*(active?3+30*amount:0);
   const x=6+k*19;
   ctx2.moveTo(x,40-half);ctx2.lineTo(x,40+half);
  }
  ctx2.stroke();
 };
 t.updateScope();
}
