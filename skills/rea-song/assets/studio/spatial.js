// The existing HTML audio element owns the transport. Its stereo path bypasses
// the binaural bus while loading and whenever spatial audio is off.
function makeSpatial(audio, notify=()=>{}){
  let ac, raw, dry, wet, bus, meta, loading, active=false, complete=false;
  let noVocals=false;
  let sink, wetMeter, dryMeter;
  // Only the explicit native self-test may play into this zero-gain terminal.
  function output(node){
    if(!window.__reaNativeSelfTest){node.connect(ac.destination);return}
    if(!sink){
      sink=ac.createGain();sink.gain.value=0;sink.connect(ac.destination);
    }
    const meter=ac.createAnalyser();
    meter.fftSize=4096;
    node.connect(meter).connect(sink);
    return meter
  }
  function probe(){
    if(!sink||sink.gain.value!==0)throw Error('Silent test output required');
    const signal=new Float32Array(4096);
    const rms=meter=>{
      meter.getFloatTimeDomainData(signal);
      return Math.sqrt(signal.reduce((sum,x)=>sum+x*x,0)/signal.length)
    };
    return {wet:rms(wetMeter),dry:rms(dryMeter),running:ac.state==='running',
      count:sources.length,clockError:Math.abs(audio.currentTime-base-(ac.currentTime-clock)*audio.playbackRate),
      hrtf:voices.filter(v=>v.pan.panningModel==='HRTF').length,
      positions:voices.map(v=>v.pan.positionX.value),levels:voices.map(v=>v.gain.gain.value),
      durations:voices.map(v=>v.buf.duration),aligned:voices.every(v=>Math.abs(v.buf.duration-v.length)<.12)}
  }
  let pose=null, selected=-1, sources=[], epoch=0, base, clock, waiting=false;
  let timer=0, retiring=0, asked=false;
  let roomIn, roomIR, room;
  const voices=[],levels=parts.map(()=>1);
  const limit=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const set=(p,x,s=.016)=>{
    p.cancelScheduledValues(ac.currentTime);
    p.setTargetAtTime(x,ac.currentTime,s);
  };
  const volume=()=>active&&!audio.muted?audio.volume:0;
  const updateVolume=()=>{if(wet)set(wet.gain,volume(),.004)};
  // One stereo room for all sections. Opposite lateral reflections arrive
  // a fraction of a millisecond later at the far ear. The diffuse tail
  // starts after those first arrivals and loses treble as it decays.
  function makeRoom(){
    const hz=ac.sampleRate, ir=ac.createBuffer(2,Math.ceil(hz*.69),hz);
    const taps=[[.0143,-1,.44],[.0216,1,.43],[.0291,1,.30],[.0378,-1,.31],
                [.0485,-1,.23],[.0569,1,.24],[.0631,-1,.16],[.0739,1,.15]];
    let seed=94721;
    for(let c=0;c<2;c++){
      const ch=ir.getChannelData(c),ear=c?1:-1;
      let energy=0,lp=0;
      for(let i=Math.floor(hz*.031);i<ch.length;i++){
        const t=i/hz-.031;
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        lp+=((seed/2147483648-1)-lp)*(.18+.53*Math.exp(-t*12));
        ch[i]=lp*Math.min(1,t/.025)*Math.exp(-t*10.8);
        energy+=ch[i]*ch[i];
      }
      const norm=.61/Math.sqrt(energy);
      for(let i=0;i<ch.length;i++)ch[i]*=norm;
      for(const [delay,side,level] of taps){
        const near=ear===side;
        ch[Math.round(hz*(delay+(near?0:.00054)))]+=level*(near?1:.53);
      }
    }
    return ir;
  }
  function openRoom(){
    room=ac.createConvolver();room.normalize=false;room.buffer=roomIR;
    const trim=ac.createBiquadFilter(),damp=ac.createBiquadFilter();
    trim.type='highpass';trim.frequency.value=125;trim.Q.value=-3;
    damp.type='lowpass';damp.frequency.value=5700;damp.Q.value=-3;
    roomIn.connect(trim).connect(damp).connect(room).connect(bus);
  }
  // The MP3s keep the same sample clock as the mix. Some WebKit decoders
  // include LAME priming; compensate by matching a short reference window.
  function delayFor(buf,item){
    const count=Math.round(item.frames*buf.sampleRate/meta.rate);
    const pad=buf.length-count;
    if(Math.abs(pad)>.12*buf.sampleRate||buf.numberOfChannels!==1) throw Error('分轨格式或长度不符');
    if(pad<=3)return 0;
    const data=buf.getChannelData(0), ref=item.sig;
    const idx=ref.map((_,j)=>Math.round((item.at+j*8)*buf.sampleRate/meta.rate));
    const norm=ref.reduce((sum,a)=>sum+a*a,0);
    let offset=0,best=-1;
    for(let i=0;i<=pad;i++){
      let sum=0,power=0;
      for(let j=0;j<idx.length;j++){
        const a=data[idx[j]+i];
        power+=a*a;sum+=a*ref[j];
      }
      const score=sum/Math.sqrt(power*norm+1e-15);
      if(score>best){best=score;offset=i}
    }
    if(best<.65)throw Error('声部对齐失败');
    return offset/buf.sampleRate;
  }
  function unbase64(text){
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
    const raw=atob(text), bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return bytes;
  }
  async function decode(){
    if(!meta){
      const node=document.getElementById('stems');
      meta=JSON.parse(node.textContent);
      if(!meta?.tracks?.length)throw Error('未提供分轨');
      node.textContent='';
    }
    if(Number.isFinite(audio.duration)&&Math.abs(audio.duration-meta.frames/meta.rate)>.12)
      throw Error('混音与分轨时长不符');
    const total=meta.tracks.length;
    notify(voices.length,total);
    while(voices.length<total){
      if(!asked)return;
      const t=meta.tracks[voices.length];
      const bytes=unbase64(t.mp3);
      const buf=await ac.decodeAudioData(bytes.buffer);
      const delay=delayFor(buf,t);
      const pan=ac.createPanner(),gain=ac.createGain(),send=ac.createGain();
      const tone=ac.createBiquadFilter();tone.type='lowpass';tone.Q.value=-3;
      pan.panningModel='HRTF';pan.distanceModel='inverse';pan.rolloffFactor=0;
      gain.gain.value=0;send.gain.value=0;
      tone.connect(gain);
      gain.connect(pan).connect(bus);
      gain.connect(send).connect(roomIn);
      voices.push({pan,gain,tone,send,buf,delay,start:t.start/meta.rate,length:t.frames/meta.rate,amp:t.gain});
      delete t.mp3;delete t.sig;
      notify(voices.length,total);
    }
    complete=true;
  }
  // Transform each world-space emitter into listener space, not screen space.
  function position(){
    if(!complete||!pose)return;
    const {camera,points}=pose;
    const m=camera.matrixWorldInverse.elements;
    // The overview camera sits well behind the orchestra to fit all the
    // objects. Open the listening angle at those seats; onstage use the
    // actual coordinates. Expand in world space before applying head yaw.
    const zEar=-(m[8]*m[12]+m[9]*m[13]+m[10]*m[14]);
    const f=limit((zEar-4.5)/8,0,1),seat=f*f*(3-2*f);
    let width=3.6;
    for(const point of points)width=Math.max(width,Math.abs(point.x));
    const spread=seat*(18/width-1);
    for(const [i,voice] of voices.entries()){
      const {x,y,z}=points[i],{pan,gain,tone,send,amp}=voice;
      const rx=m[0]*x+m[4]*y+m[8]*z+m[12];
      const ry=m[1]*x+m[5]*y+m[9]*z+m[13];
      const rz=m[2]*x+m[6]*y+m[10]*z+m[14];
      const d=Math.hypot(rx,ry,rz),dx=x*spread;
      const right=rx+m[0]*dx,up=ry+m[1]*dx,back=rz+m[2]*dx;
      const range=Math.hypot(right,up,back);
      const scale=14/Math.max(range,.3);
      if(pan.positionX){
        set(pan.positionX,right*scale);set(pan.positionY,up*scale);
        set(pan.positionZ,range<.03?-1:back*scale);
      }else pan.setPosition(right*scale,up*scale,range<.03?-1:back*scale);
      // Approaching a desk raises its direct sound relative to the other
      // desks and to its own reflections. Faders and solo feed both paths.
      const audience=19/(4+d),onStage=7/(.5+d);
      const attenuation=limit(onStage+(audience-onStage)*seat,.40,3.55);
      const behind=Math.max(0,back/Math.max(range,.3));
      set(tone.frequency,limit(20000-d*345-behind*6800,6500,20000));
      set(send.gain,limit(.024+d*.020,.045,.48));
      const soloLevel=selected===-1?1:selected===i?Math.min(5.5,.6/amp+1):0;
      set(gain.gain,amp*attenuation*soloLevel*levels[i]*.868*(noVocals&&parts[i].role==='vocal'?0:1));
    }
  }
  function place(camera,points){
    pose={camera,points};
    if(active)position();
  }
  function stop(){
    clearTimeout(retiring);
    // Drop the old impulse history, including delayed early reflections.
    if(room){roomIn.disconnect();room.disconnect();room=null}
    for(const s of sources){
      try{s.stop()}catch{}
      s.disconnect();
    }
    sources=[];base=NaN;
  }
  function sync(){
    stop();
    if(!active||audio.paused||audio.seeking||audio.ended||waiting)return;
    const rate=audio.playbackRate;
    if(!(rate>0))return;
    openRoom();
    // One future start time for all parts, including later entries with leading silence trimmed.
    clock=ac.currentTime+.022;
    base=audio.currentTime+.022*rate;
    for(const v of voices){
      const offset=base-v.start;
      if(offset>=v.length)continue;
      const src=ac.createBufferSource();
      src.buffer=v.buf;src.playbackRate.value=rate;
      src.connect(v.tone);
      src.start(clock+Math.max(0,-offset)/rate,v.delay+Math.max(0,offset),v.length-Math.max(0,offset));
      sources.push(src);
    }
  }
  function checkClock(){
    if(!active||waiting||audio.paused||audio.seeking||audio.ended)return;
    if(!Number.isFinite(base)||Math.abs(audio.currentTime-base-(ac.currentTime-clock)*audio.playbackRate)>.085)sync();
  }
  audio.addEventListener('volumechange',updateVolume);
  audio.addEventListener('playing',()=>{waiting=false;if(active)checkClock()});
  audio.addEventListener('waiting',()=>{waiting=true;stop()});
  for(const e of ['seeking','pause','ended','emptied'])audio.addEventListener(e,stop);
  for(const e of ['seeked','ratechange'])audio.addEventListener(e,()=>{if(active)sync()});
  function wake(){
    if(ac&&ac.state!=='running')return ac.resume();
    return Promise.resolve();
  }
  audio.addEventListener('play',()=>wake().catch(()=>audio.pause()));
  function disable(){
    asked=false;epoch++;
    if(!active)return;
    active=false;clearInterval(timer);
    if(audio.paused){
      for(const [node,value] of [[dry,1],[wet,0]]){
        node.gain.cancelScheduledValues(ac.currentTime);
        node.gain.setValueAtTime(value,ac.currentTime);
      }
    }else{set(dry.gain,1,.004);updateVolume()}
    if(sources.length)retiring=setTimeout(stop,35);
    else stop();
  }
  async function enable(preload=false){
    if(active)return true;
    const version=++epoch;asked=true;
    try{
      if(!ac){
        ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive',sampleRate:44100});
        bus=ac.createGain();wet=ac.createGain();wet.gain.value=0;
        roomIR=makeRoom();roomIn=ac.createGain();
        const limiter=ac.createDynamicsCompressor();
        limiter.threshold.value=-4;limiter.knee.value=3;
        limiter.ratio.value=18;limiter.attack.value=.001;limiter.release.value=.17;
        const headroom=ac.createGain();headroom.gain.value=.86;
        bus.connect(limiter).connect(headroom).connect(wet);wetMeter=output(wet);
      }
      // WebKit can defer resume until a gesture. Decoding alone needs no playback.
      if(!preload)await wake();
      if(version!==epoch)return false;
      if(!loading&&!complete)loading=decode().finally(()=>{loading=null});
      if(loading)await loading;
      if(version!==epoch||!complete)return false;
      if(!pose||pose.points.length!==voices.length)throw Error('3D 舞台尚未就绪');
      position();
      if(!raw){
        dry=ac.createGain();dryMeter=output(dry);
        raw=ac.createMediaElementSource(audio);raw.connect(dry);
      }
      active=true;
      sync();
      // Fade both routes together at the first rendered spatial block.
      const fadeAt=sources.length?clock+.006:ac.currentTime;
      for(const [node,value] of [[dry,0],[wet,volume()]]){
        node.gain.cancelScheduledValues(ac.currentTime);
        if(audio.paused)node.gain.setValueAtTime(value,ac.currentTime);
        else node.gain.setTargetAtTime(value,fadeAt,.005);
      }
      timer=setInterval(checkClock,330);
      return true;
    }catch(error){
      if(version!==epoch)return false;
      disable();throw error;
    }
  }
  return {enable,disable,place,wake,probe,
    backing(on){noVocals=on;if(active)position()},
    setLevel(i,value){
      if(!Number.isInteger(i)||i<0||i>=levels.length||!Number.isFinite(value))return;
      levels[i]=limit(value,0,1.5);
      if(active)position()
    },
    level(i){return active?levels[i]:1},
    solo(i){selected=Number.isInteger(i)&&i>=0&&i<(pose?.points.length??parts.length)?i:-1;if(active)position()},
    get enabled(){return active},get ready(){return complete},
    get rendering(){return active&&ac?.state==="running"&&voices.every(v=>v.pan.panningModel==="HRTF")}
  }
}
