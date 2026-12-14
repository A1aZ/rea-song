// Executed in a separate, empty offline Chromium page. Its only inputs are
// camera samples in stage coordinates and the lossless mono stem buffers.
({rate, length, fps, frames, sources})=>{
  const ac=new OfflineAudioContext(2,length,rate);
  const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const mono=s=>Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s),v=>v.charCodeAt(0));
  const encode=x=>{
    const data=new Uint8Array(x.buffer);
    if(data.toBase64)return data.toBase64();
    let s='';
    for(let j=0;j<data.length;j+=8192) s+=String.fromCharCode(...data.subarray(j,j+8192));
    return btoa(s);
  };
  function hall() {
    const ir=ac.createBuffer(2,Math.ceil(rate*.69),rate);
    let seed=94721;
    const taps=[[.0143,-1,.44],[.0216,1,.43],[.0291,1,.30],[.0378,-1,.31],
      [.0485,-1,.23],[.0569,1,.24],[.0631,-1,.16],[.0739,1,.15]];
    for(let c=0;c<2;c++) {
      const ch=ir.getChannelData(c), ear=c?1:-1;
      let energy=0,lp=0;
      for(let i=Math.floor(rate*.031);i<ch.length;i++) {
        const t=i/rate-.031;
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        lp+=((seed/2147483648-1)-lp)*(.18+.53*Math.exp(-t*12));
        ch[i]=lp*Math.min(1,t/.025)*Math.exp(-t*10.8);
        energy+=ch[i]**2;
      }
      const norm=.61/Math.sqrt(energy);
      for(let i=0;i<ch.length;i++) ch[i]*=norm;
      for(const [dt,side,g] of taps) ch[Math.round(rate*(dt+(ear===side?0:.00054)))]+=ear===side?g:g*.53;
    }
    const room=ac.createConvolver(),cut=ac.createBiquadFilter(),damp=ac.createBiquadFilter();
    room.normalize=false;room.buffer=ir;
    cut.type='highpass';cut.frequency.value=125;cut.Q.value=-3;
    damp.type='lowpass';damp.frequency.value=5700;damp.Q.value=-3;
    cut.connect(damp).connect(room).connect(ac.destination);
    return cut;
  }
  const room=hall(),width=Math.max(3.6,...sources.map(v=>Math.abs(v.x)));
  const active=[];
  window.addVoice=({index,pcm})=>{
    const samples=new Float32Array(mono(pcm).buffer);
    if(samples.length!==length || active.includes(index)) throw Error('Invalid stem input');
    const buffer=ac.createBuffer(1,length,rate),source=ac.createBufferSource();
    buffer.copyToChannel(samples,0);source.buffer=buffer;
    const tone=ac.createBiquadFilter(),gain=ac.createGain(),pan=ac.createPanner(),send=ac.createGain();
    tone.type='lowpass';tone.Q.value=-3;
    pan.panningModel='HRTF';pan.distanceModel='inverse';pan.rolloffFactor=0;
    source.connect(tone).connect(gain).connect(pan).connect(ac.destination);
    gain.connect(send).connect(room);
    const {x,y,z}=sources[index];
    for (const [i,[cx,cy,cz,yaw,pitch]] of frames.entries()) {
      const co=Math.cos(yaw),si=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const f=clamp((cz-4.5)/8,0,1),seat=f*f*(3-2*f);
      const dx=x-cx+x*seat*(18/width-1),dy=y-cy,dz=z-cz;
      const right=dx*co+dz*si,front=dx*si-dz*co;
      const up=dy*cp-front*sp, back=-front*cp-dy*sp;
      const range=Math.hypot(dx,dy,dz), scale=14/Math.max(range,.3);
      const d=Math.hypot(x-cx,dy,dz), behind=clamp(back/Math.max(range,.3),0,1);
      const near=7/(.5+d),far=19/(4+d);
      function set(param,value) {
        if(!Number.isFinite(value)) throw Error('Invalid spatial parameter');
        if(i===0)param.setValueAtTime(value,0);
        else param.setTargetAtTime(value,i/fps,.016);
      }
      set(pan.positionX,right*scale);set(pan.positionY,up*scale);set(pan.positionZ,range<.03?-1:back*scale);
      set(tone.frequency,clamp(20000-d*345-behind*6800,6500,20000));
      set(send.gain,clamp(.024+d*.020,.045,.48));
      set(gain.gain,clamp(near+(far-near)*seat,.40,3.55)*.868);
    }
    if(pan.panningModel!=='HRTF')throw Error('HRTF unavailable');
    active.push(index);source.start(0);
  };
  window.finishVoices=async()=>{
    const output=await ac.startRendering();
    return [0,1].map(i=>encode(output.getChannelData(i)));
  };
}
