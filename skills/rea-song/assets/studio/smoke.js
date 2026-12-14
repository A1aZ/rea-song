// No sensor permission or audible output. An ordinary page never starts playback here.
window.reaSmoke=async function(){
 const report={ok:false,three:!!stage?.camera?.isPerspectiveCamera&&stage.sources.length===parts.length,
               parts:parts.length,synchronized:false};
 const check=(ok,reason)=>{if(!ok)throw Error(reason)};
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const until=async(test,reason,limit=12000)=>{
   const end=performance.now()+limit;
   while(!test()){check(performance.now()<end,reason);await delay(30)}
 };
 if(!window.__reaNativeSelfTest){
   await until(()=>!pending,'Preparation timeout',90000);
   return JSON.stringify({...report,ok:report.three&&spatial.ready,spatial:spatial.enabled,scope:'structure'})
 }
 const count=parts.length;
 const round=x=>+x.toFixed(6);
 try{
   check(report.three&&music.paused&&shownTime===0&&!spatial.ready,'Expected a fresh 3D stage at zero');
   const center=el=>{const box=el.getBoundingClientRect();return box.left+box.width/2};
   const middle=center($('play'));
   report.centerErrorPx=round(Math.abs(middle-center(document.querySelector('footer'))));
   const symmetry=Math.abs(center($('back10'))+center($('forward10'))-middle*2);
   check(report.centerErrorPx<1&&symmetry<1,'Transport not centered');
   const button=$('direct').getBoundingClientRect();
   const label=$('direct').querySelector('span').getBoundingClientRect();
   check(!label.width||(label.left>button.left&&label.right<button.right&&
          label.top>button.top&&label.bottom<button.bottom&&label.height<button.height*.7),'Director label overflows');
   await until(()=>music.readyState>=1,'Stereo metadata timeout');
   await until(()=>Number.isFinite(music.duration),'No finite stereo clock');
   check(Math.abs(music.duration-audioInfo.duration)<.12,'Stereo length '+music.duration+' vs '+audioInfo.duration);
   report.defaultSpatial=await startDefaultSpatial();
   check(report.defaultSpatial&&spatial.enabled&&music.paused&&!motionRequested,'Spatial startup');
   await spatial.wake();
   const initial=spatial.probe();
   report.hrtf=initial.hrtf;
   report.seconds=[music.duration,...initial.durations].map(round);
   check(initial.running&&initial.hrtf===count&&initial.aligned,'HRTF routing or decoder length');
   // Find a musical window from the actual envelopes, including on short fixtures.
   let loudest=-1,frame=0;
   for(let j=0;j<parts[0].values.length;j++){
     const power=parts.reduce((sum,t)=>sum+t.values[j]**2,0);
     if(power>loudest){loudest=power;frame=j}
   }
   const index=parts.reduce((k,t,i)=>t.values[frame]>parts[k].values[frame]?i:k,0);
   const start=cap(0,frame/audioInfo.fps-.24,max(0,audioInfo.duration-.75));
   report.probeTime=round(start);
   for(const key of ['wet','dry']){
     if(key==='dry')await activateSound(false);
     seek(start);await until(()=>!music.seeking&&music.readyState>=2,'Seek timeout');
     await music.play();
     let wanted=0,other=0;
     await until(()=>{
       const q=spatial.probe();
       if(music.currentTime>start+.035&&q.running){
         wanted=Math.max(wanted,q[key]);other=Math.max(other,q[key==='dry'?'wet':'dry']);
         if(key==='wet'&&q.count&&q.clockError<.135){
           report.synchronized=true;report.clockErrorMs=round(q.clockError*1000)
         }
       }
       return wanted>1e-8&&(key==='dry'||report.synchronized)||music.ended
     },'Silent '+key+' output');
     music.pause();
     report[key+'Rms']=round(wanted);
     check(wanted>1e-8&&other<.001,'Missing or doubled '+key+' output');
     await delay(165)
   }
   check(report.synchronized&&await activateSound(true),'Playback synchronization or resume');
   seek(start);
   await until(()=>!music.seeking,'Resume seek timeout');
   music.loop=true;
   await music.play();
   await isolate(index);
   await delay(320);
   report.soloGains=spatial.probe().levels.map(round);
   await until(()=>spatial.probe().levels.every((x,i)=>i===index?x>0:x<1e-6),'Solo routing');
   // Exercise the bridge with simulated motion only, including a reconnection.
   motionRequested=true;
   for(const state of ['waiting','tracking','reconnecting','tracking']){
     window.reaMotion(state,state==='tracking'?.62:0,0);
     check(motion===state&&motionRequested,'Motion state '+state)
   }
   await delay(200);
   const x=spatial.probe().positions;
   window.reaMotion('tracking',-.62,0);
   await delay(200);
   report.reconnectSimulation=spatial.probe().positions.some((v,i)=>Math.abs(v-x[i])>1);
   check(report.reconnectSimulation,'Listener transform');
   window.reaMotion('off');
   await isolate(-1);
   await until(()=>spatial.probe().levels.every(x=>x>0),'Restore ensemble');
   report.ensembleRestored=solo===-1;
   report.muted=true;report.ok=true
 }catch(e){report.error=String(e?.message||e).slice(0,240)}
 finally{music.pause();music.muted=true;spatial.disable()}
 return JSON.stringify(report)
};
