'use strict';
(() => {
const $ = s => document.querySelector(s), by = id=>document.getElementById(id);
const meta=JSON.parse(by('meta').textContent), tracks=meta.tracks, duration=meta.duration;
const stage=by('stage'), listener=by('listener'), play=by('play'), seek=by('seek'), panel=by('panel');
const bridge=window.webkit?.messageHandlers?.headphone;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), tau=2*Math.PI;
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const press=(el,on)=>{if(el.getAttribute('aria-pressed')!==String(on))el.setAttribute('aria-pressed',String(on))};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const familyNames={vocals:'人声',strings:'弦乐',woodwinds:'木管',brass:'铜管',percussion:'打击乐',guitars:'吉他',keys:'键盘',rhythm:'节奏组',other:'其他'};
const familyColors={vocals:'244,160,212',strings:'255,181,109',woodwinds:'101,223,243',brass:'255,212,108',percussion:'195,173,255',guitars:'111,231,190',keys:'144,177,255',rhythm:'255,142,151',other:'182,209,233'};
const colors=meta.ensemble?tracks.map(t=>familyColors[t.family]||familyColors.other)
  :['255,181,106','183,149,255','101,231,231','255,139,163','115,176,255','223,233,142'];
const large=tracks.length>6,orchestral=meta.ensemble&&tracks.filter(t=>['strings','woodwinds','brass'].includes(t.family)).length>=tracks.length*.5;
const frontEdge=Math.max(...tracks.map(t=>(t.z-.36)*24+t.radius));
const homeDepth=large?Math.min(13.68,Math.max(12.2,frontEdge+8.55)):11.8;
const home={x:.5,z:.36+homeDepth/24}, ear={...home};
document.body.classList.toggle('large',large);
let turn=0,yaw=0,pitch=0,motion='off',spatial=true,solo=-1,loop=true,volume=.7,lastVolume=.7;
let pointer=null, toastTimer, dirty=true, fieldW=0,fieldH=0,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.title=meta.title+' · 3D Live · REA-SONG';
$('h1').textContent=meta.title;
$('.edition span').textContent=meta.subtitle;
by('duration').textContent=clock(duration); seek.max=duration;
function toast(s) {
  clearTimeout(toastTimer);
  by('toast').textContent=s;
  by('toast').classList.add('visible');
  toastTimer=setTimeout(()=>by('toast').classList.remove('visible'),2400);
}
function link(el,id){el.querySelector('use').setAttribute('href','#'+id)}
function create(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(text!=null) node.textContent=text;
  return node;
}
tracks.forEach((t,i)=>{
  const el=t.el=create('button','source');
  const pic=create('span','picture'),cap=create('span','label'),eq=create('span','eq');
  for(let b=0;b<5;b++)eq.append(create('i'));
  t.eq=eq.children; t.volume=1; t.home={x:t.x,z:t.z}; t.energy=0;
  el.style.setProperty('--rgb',colors[i]);
  const size=({violin:1.03,viola:.86,clarinet:.93,cello:1.24,keys:.98}[t.icon]||.96)*(tracks.length>4?.83:1);
  el.style.setProperty('--h','calc(var(--s)*'+size+')');
  if(large){
    const mark=create('span','orb',String(i+1).padStart(2,'0'));
    mark.setAttribute('aria-hidden','true');pic.append(mark);
  } else if(t.image){
    const img=create('img');img.alt='';img.src=t.image;img.draggable=false;pic.append(img);
  } else {
    const orb=create('span','orb');
    orb.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 13v-2m4 6V7m4 14V3m4 13V8m4 11V5m4 9v-4"/></svg>';
    pic.append(orb);
  }
  el.dataset.icon=t.icon;
  cap.append(eq,document.createTextNode(t.name));el.append(pic,cap);
  el.title=t.name+' · 点击独奏 · 拖动改变位置';el.setAttribute('aria-label',t.name+'，点击独奏，拖动改变位置');
  el.addEventListener('click',e=>{if(e.detail===0)toggleSolo(i)});
  stage.append(el);
});
// All sources start on one sample clock, including the original used for comparison.
let ctx,master,bus,original,limiter,meters=[],buffers,nodes=[],loading,started=0,offset=0,playing=false,testing=false;
let sequence=0;
const adjustments=[];
function param(p,v,seconds=.018){p.setTargetAtTime(v,ctx.currentTime,seconds)}
/*__AUDIO_ENGINE__*/
function align(buffer,i) {
  const rate=buffer.sampleRate,n=Math.round(duration*rate),excess=buffer.length-n;
  if(Math.abs(excess)>rate*.15)throw Error('声部长度异常');
  let delay=0,score=0;
  if(excess>4){
    const ref=meta.prints[i],samples=buffer.getChannelData(Math.min(ref.channel,buffer.numberOfChannels-1));
    const idx=ref.samples.map((_,j)=>Math.round((ref.start+j*8)*rate/44100));
    const norm=ref.samples.reduce((v,c)=>v+c*c,0);
    if(norm>0){
      for(let k=0;k<=excess;k++){
        let dot=0,energy=0;
        for(let j=0;j<idx.length;j++){
          const a=samples[idx[j]+k];dot+=a*ref.samples[j];energy+=a*a;
        }
        const similarity=dot/Math.sqrt(1e-14+norm*energy);
        if(similarity>score){score=similarity;delay=k}
      }
    }
  }
  adjustments.push({excess,delay,match:+score.toFixed(4)});
  if(excess===0)return buffer;
  const fixed=ctx.createBuffer(buffer.numberOfChannels,n,rate);
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    fixed.getChannelData(ch).set(buffer.getChannelData(ch).subarray(delay,delay+n));
  }
  return fixed;
}
async function ready() {
  if(!ctx)graph();
  const resumed=ctx.resume();
  if(!loading){
    loading=(async()=>{
      const chunks=by('data').textContent.trim().split('\n');
      const decoded=[];
      const status=by('decoding');
      status.hidden=testing||!large;
      // Sequential decoding bounds peak memory on mobile WebKit.
      for(let index=0;index<chunks.length;index++){
        status.textContent=index===0?'正在载入立体声混音…':'正在载入声部  '+index+' / '+(chunks.length-1)+'  ·  '+meta.channels[index];
        const chunk=chunks[index];chunks[index]=null;
        const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(chunk):null;
        let data=bytes;
        if(!data){
          const binary=atob(chunk);data=new Uint8Array(binary.length);
          for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
        }
        decoded.push(align(await ctx.decodeAudioData(data.buffer),decoded.length));
      }
      if(decoded.length!==meta.channels.length||decoded.some(b=>Math.abs(b.duration-duration)>.15))throw Error('声部时长不一致');
      buffers=decoded;by('data').remove();
    })().catch(e=>{loading=null;throw e}).finally(()=>{by('decoding').hidden=true});
  }
  await Promise.all([loading,resumed]);
}
function time(){
  if(!playing)return offset;
  const t=offset+Math.max(0,ctx.currentTime-started);
  return loop?t%duration:Math.min(t,duration);
}
function silence(){
  if(!nodes.length)return;
  const end=ctx.currentTime+.012;
  for(const [node,fade] of nodes){
    fade.gain.cancelScheduledValues(ctx.currentTime);
    fade.gain.setValueAtTime(fade.gain.value,ctx.currentTime);
    fade.gain.linearRampToValueAtTime(0,end);node.onended=null;node.stop(end);
    setTimeout(()=>{node.disconnect();fade.disconnect()},80);
  }
  nodes=[];
}
function transportUI(){
  play.setAttribute('aria-label',play.title=playing?'暂停':'播放');
  link(play,playing?'pauseIcon':'playIcon');
  document.body.classList.toggle('playing',playing);
  dirty=true;progress(true);
}
function start(at) {
  silence();playing=true;
  offset=at>=duration?0:Math.max(0,at);
  started=ctx.currentTime+.018;
  buffers.forEach((b,i)=>{
    const n=ctx.createBufferSource(),fade=ctx.createGain();n.buffer=b;
    n.loop=loop;n.loopStart=0;n.loopEnd=duration;
    fade.gain.value=0;fade.gain.setValueAtTime(0,started);fade.gain.linearRampToValueAtTime(1,started+.009);
    n.connect(fade).connect(i===0?original:i<=tracks.length?tracks[i-1].entry:tracks[meta.extras[i-1-tracks.length]].overheads);
    if(!i&&!loop)n.onended=()=>{if(nodes[0]?.[0]===n)pause(0)};
    n.start(started,offset);nodes.push([n,fade]);
  });
  transportUI();
}
function pause(at=time()) {
  sequence++;silence();playing=false;offset=at;transportUI();
}
async function togglePlay(){
  if(playing){pause();return}
  if(play.classList.contains('busy'))return;
  play.classList.add('busy');
  const token=++sequence;
  try {await ready();if(sequence===token)start(offset)}
  catch(error){console.error(error);toast('音频加载失败，请用最新版 Safari 或 Chrome 打开');if(testing)throw error}
  finally{play.classList.remove('busy')}
}
function jump(t){
  offset=clamp(t,0,duration);
  if(playing)start(offset);else progress(true);
}
function setVolume(v){
  volume=v;by('volume').value=v;by('volume').style.setProperty('--value',v*100+'%');
  link(by('mute'),v?'sound':'silent');by('mute').setAttribute('aria-label',v?'静音':'取消静音');
  if(v>0)lastVolume=v;
  if(master)param(master.gain,testing?0:volume);
}
function mode(value) {
  if(!value)walk?.stop();
  spatial=value;
  if(!spatial&&['tracking','waiting','reconnecting'].includes(motion))bridge?.postMessage('stop');
  press(by('original'),!value);press(by('spatial'),value);
  document.body.classList.toggle('flat',!value);
  tip();place();
}
function tip(){
  by('tip').textContent=!spatial?'固定立体声混音，移动时将切回空间音频':
    solo>=0?tracks[solo].name+' 独奏中，点按乐器恢复合奏':
    motion==='tracking'?'正在追踪头部，面向屏幕点重置可校准':'拖动耳机移动位置，拖动箭头转向';
}
function toggleSolo(i){
  solo=solo===i?-1:i;
  mode(true);tip();
  toast(solo<0?'已恢复合奏':tracks[i].name+' · 独奏');
}
function reset(){
  walk?.stop();normalHeight();turn=yaw=pitch=look=0;Object.assign(ear,home);
  tracks.forEach(t=>Object.assign(t,t.home));
  if(motion==='tracking')bridge?.postMessage('recenter');
  mode(true);toast('已重置听音位置和乐器方位');
}
window.reaMotion=(status,y=0,p=0)=>{
  if(!bridge&&!testing)return;
  if(!Number.isFinite(y)||!Number.isFinite(p))return;
  const before=motion;motion=status;
  if(status!=='reconnecting'){yaw=status==='tracking'?y:0;pitch=status==='tracking'?p:0}
  if(before!==status){
    press(by('tracker'),status==='tracking');
    by('tracker').classList.toggle('waiting',status==='waiting'||status==='reconnecting');
    by('tracker').querySelector('span').textContent=({waiting:'连接中',reconnecting:'重连中',tracking:'追踪中'})[status]||'头部追踪';
    if(!testing)toast(({waiting:'请面向屏幕，正在等待耳机动作',reconnecting:'耳机数据暂时中断，正在等待恢复',tracking:'头部追踪已连接',unavailable:'请佩戴支持头部追踪的 AirPods 并连接到本机，再点一次开启',denied:'请在系统设置的「隐私与安全性」中允许 REA-SONG 访问运动数据',off:'已关闭头部追踪'})[status]);
    tip();
  }
  place();
  return status==='tracking'&&playing&&spatial&&ctx?.state==='running'&&tracks.every(t=>t.panNode?.panningModel==='HRTF');
};
by('tracker').onclick=()=>{
  if(!bridge){guide(true);return}
  if(['waiting','tracking','reconnecting'].includes(motion)){bridge.postMessage('stop');return}
  mode(true);turn=0;bridge.postMessage('start');
};
window.addEventListener('pagehide',()=>{bridge?.postMessage('stop');pause()});
by('original').onclick=()=>mode(false);
by('spatial').onclick=()=>mode(true);
by('reset').onclick=reset;
function labels(){
 const hidden=document.body.classList.toggle('hideNames');
 const btn=by('showNames');
 press(btn,!hidden);btn.title=hidden?'显示声部名称 (N)':'隐藏声部名称 (N)';
 btn.setAttribute('aria-label',btn.title);btn.querySelector('span').textContent=hidden?'显示名称':'隐藏名称';
 dirty=true;
}
by('showNames').onclick=labels;
window.addEventListener('keydown',e=>{if(walk?.active&&!panel.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&e.key.toLowerCase()==='n')labels()});

play.onclick=togglePlay;
by('prev').onclick=()=>jump(time()-10);
by('next').onclick=()=>jump(time()+10);
by('looping').onclick=()=>{
  const at=time();loop=!loop;press(by('looping'),loop);
  if(playing)start(at);
  toast(loop?'单曲循环已开启':'播放至结尾停止');
};
by('mute').onclick=()=>setVolume(volume?0:lastVolume);
by('volume').oninput=e=>setVolume(+e.target.value);
let seeking=false;
seek.oninput=()=>{seeking=true;progress(true)};
seek.onchange=()=>{seeking=false;jump(+seek.value)};
seek.onpointercancel=()=>{seeking=false;progress(true)};
function openPanel(title){
  $('#panel h2').textContent=title;by('contents').replaceChildren();
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  return by('contents');
}
function guide(head=false) {
  const out=openPanel(head?'AirPods 头部追踪':'聆听指南');
  const paragraphs=[
    ['3D 漫游','拖动画面环顾，点击地面行走，点击乐器靠近，点名称独奏。滚轮前后移动，WASD 或方向键行走，Q / E 转身。按 R 回到观众席并重置所有乐器。自动漫游约 48 秒一圈，播放暂停时也会停步。'],
    ['听音高度','按住右侧双箭头升降，也可用 T 升高、F 降低。点高度数字恢复随地形变化。可从上方越过乐器，站在乐器上方时会限制下降。'],['声部律动','名称左边的五根细条跟随这个声部的声音起伏，安静时收成小点。点名称独奏，再点恢复合奏。'],['舞台定位','Live 舞台按观众视角布置。声像参考使用分轨的左右能量和宽度，或制作者标定的声像。两种模式的纵深均为模拟。立体声播放固定混音。'],
    ['俯视图','拖动耳机或点按湖面移动。拖动白色箭头转向。点按乐器独奏，再点恢复合奏。乐器也可以拖动。'],
    ['快捷键','N 显示或隐藏声部名称，H 展开或收起操作提示，Esc 收起提示。空格播放或暂停，方向键移动，Q / E 转向，R 重置方位。'],
    ['关于这首歌',meta.description]
  ];
  const device=bridge?'戴好并连接 AirPods，面向屏幕开启「头部追踪」，允许访问运动数据。看到「追踪中」后再转头。方向偏移时，面向屏幕点「重置方位」。':'请在 Mac 上使用 REA-SONG.app，连接支持运动检测的 AirPods，面向屏幕打开「头部追踪」并允许访问运动数据。独立网页支持手动转向。';
  paragraphs.splice(head?0:2,0,['头部追踪',device+' 建议关闭系统的「空间化立体声」，避免叠加处理。']);
  for(const [a,b] of (head?paragraphs.slice(0,2):paragraphs)){
    const p=create('p');p.append(create('b','',a+'　'),document.createTextNode(b));out.append(p);
  }
}
function mixer(){
  mode(true);
  const out=openPanel('声部混音 · '+tracks.length);
  const families=new Map(),solos=[];
  const bank=create('div','deskBanks');
  if(large){
    for(const [id,name] of Object.entries(familyNames)){
      const count=tracks.filter(t=>t.family===id).length;
      if(!count)continue;
      const section=create('section','family');
      section.append(create('h3','',name+' · '+count));bank.append(section);families.set(id,section);
    }
    if(families.size===1)bank.classList.add('singleFamily');
    out.append(bank);
  }
  tracks.forEach((t,i)=>{
    const row=create('div','row'),label=create('label'),slider=create('input'),s=create('button','','独奏');
    label.append(create('span','dot'),document.createTextNode(t.name));row.style.setProperty('--rgb',colors[i]);
    row.dataset.index=String(i);label.dataset.number=String(i+1).padStart(2,'0');
    label.title=t.name;slider.type='range';slider.min='0';slider.max='1.5';slider.step='.01';slider.value=t.volume;
    slider.id='channel'+i;label.htmlFor=slider.id;
    slider.oninput=()=>{t.volume=+slider.value;slider.style.setProperty('--value',100*t.volume/1.5+'%');place()};
    slider.style.setProperty('--value',100*t.volume/1.5+'%');
    press(s,solo===i);s.setAttribute('aria-label','独奏'+t.name);
    solos.push(s);
    s.onclick=()=>{toggleSolo(i);solos.forEach((el,k)=>press(el,k===solo))};
    row.append(label,slider,s);(families.get(t.family)||out).append(row);
  });
  const actions=create('div','chips'),clear=create('button','','恢复默认混音'),done=create('button','','完成');
  const vocals=tracks.filter(t=>t.icon==='mic');
  if(vocals.length&&vocals.length<tracks.length){
    const backing=create('button');
    const label=()=>{backing.textContent=vocals.some(t=>t.volume>0)?'纯伴奏':'恢复人声'};
    label();out.querySelectorAll('input').forEach(el=>el.addEventListener('input',label));
    backing.onclick=()=>{
      const mute=vocals.some(t=>t.volume>0);
      for(const t of vocals){
        if(mute){t.previousVolume=t.volume;t.volume=0}
        else t.volume=t.previousVolume??1;
      }
      solo=-1;tip();place();mixer();
    };
    actions.append(backing);
  }
  clear.onclick=()=>{solo=-1;tracks.forEach(t=>{t.volume=1;delete t.previousVolume});tip();place();mixer()};
  done.onclick=()=>panel.close();
  actions.append(clear,done);out.append(actions);
}
const sections=meta.sections;
by('sections').hidden=sections.length===0;
by('sections').onclick=()=>{
  const grid=create('div','chapterList'),now=time();
  openPanel('选段').append(grid);
  sections.forEach(([at,name],i)=>{
    const item=create('button');
    item.append(create('time','',clock(at)),document.createTextNode(name));
    if(now>=at && now<(sections[i+1]?.[0]??duration)) item.setAttribute('aria-current','true');
    item.onclick=()=>{panel.close();jump(at);if(!playing)togglePlay()};
    grid.append(item);
  });
};
by('mixer').onclick=mixer;by('help').onclick=()=>guide();
$('.dialogTop button').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel&&(e.clientX<panel.offsetLeft||e.clientX>panel.offsetLeft+panel.offsetWidth||e.clientY<panel.offsetTop||e.clientY>panel.offsetTop+panel.offsetHeight))panel.close()};
function constrain(target,x,z){
  const isEar=target===ear;
  const padX=isEar?Math.max(.035,28/fieldW):Math.max(.055,Math.max(large?24:44,target.el.lastChild.offsetWidth/2)/fieldW);
  const top=isEar||large?.075:clamp(parseFloat(getComputedStyle(target.el.firstChild).height)/fieldH-.12,.13,.35);
  target.x=clamp(x,padX,1-padX);target.z=clamp(z,top,isEar?Math.min(.92,1-31/fieldH):1-56/fieldH);
  place();
}
function drag(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  const r=stage.getBoundingClientRect(),p=pointer;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(!p.moved&&Math.hypot(dx,dy)<3)return;
  p.moved=true;
  if(p.rotate) {
    turn=Math.atan2(e.clientX-r.left-ear.x*r.width,r.top+ear.z*r.height-e.clientY)-yaw;place();
  } else if(p.field)constrain(ear,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  else constrain(p.target,p.ox+dx/r.width,p.oz+dy/r.height);
}
stage.onpointerdown=e=>{
  if(pointer||e.button!==0||!e.isPrimary)return;
  e.preventDefault();
  const button=e.target.closest('button');
  const index=tracks.findIndex(t=>t.el===button),target=index<0?ear:tracks[index];
  const field=!button;
  if(!spatial)mode(true);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,rotate:button===by('turn'),field,index,target,ox:target.x,oz:target.z,button,moved:false};
  button?.classList.add('dragging');stage.setPointerCapture(e.pointerId);
};
stage.onpointermove=drag;
function release(e){
  if(!pointer||pointer.id!==e.pointerId)return;
  const p=pointer;pointer=null;p.button?.classList.remove('dragging');
  if(e.type!=='pointerup'||p.moved)return;
  if(p.index>=0)toggleSolo(p.index);
  else if(p.field){
    const r=stage.getBoundingClientRect();
    constrain(ear,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
  } else if(p.rotate){turn=0;if(motion==='tracking')bridge?.postMessage('recenter');place()}
}
stage.onpointerup=release;stage.onpointercancel=release;stage.onlostpointercapture=release;
window.addEventListener('keydown',e=>{
  if(panel.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target.tagName==='INPUT'&&e.key.startsWith('Arrow'))return;
  if(e.code==='Space'){
    if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==play)return;
    e.preventDefault();if(!e.repeat)togglePlay();return;
  }
  if(e.key.toLowerCase()==='r'){reset();return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','q','e'].includes(e.key.length===1?e.key.toLowerCase():e.key))return;
  e.preventDefault();if(!spatial)mode(true);
  if(e.key.length===1){turn+=(e.key.toLowerCase()==='q'?-1:1)*Math.PI/18;place();return}
  const d=e.shiftKey?.07:.028;
  constrain(ear,ear.x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),ear.z+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0));
});
const field=by('field'),wave=by('wave'),c=field.getContext('2d'),wc=wave.getContext('2d');
let waveWidth=0,waveHeight=0,lastProgress=-1,peaks=[];
function canvasSize(canvas){
  const {width,height}=canvas.getBoundingClientRect(),pixel=Math.min(devicePixelRatio,2);
  canvas.width=width*pixel;canvas.height=height*pixel;
  canvas.getContext('2d').setTransform(pixel,0,0,pixel,0,0);return[width,height];
}
function resize(){
  [fieldW,fieldH]=canvasSize(field);
  [waveWidth,waveHeight]=canvasSize(wave);
  let count=Math.max(1,Math.floor(waveWidth/(innerWidth<600?3.3:4.4)));
  peaks=Array.from({length:count},(_,i)=>{
    const step=meta.wave.length/count;
    return Math.max(...meta.wave.slice(Math.floor(i*step),Math.ceil((i+1)*step)))/255;
  });
  dirty=true;progress(true);
}
function progress(force=false){
  const current=seeking?+seek.value:time();
  const x=waveWidth*current/duration;
  if(!force&&Math.abs(x-lastProgress)<.22)return;
  lastProgress=x;by('elapsed').textContent=clock(current);
  if(!seeking)seek.value=current;
  seek.setAttribute('aria-valuetext',clock(current)+' / '+clock(duration));
  const mid=waveHeight/2,step=waveWidth/peaks.length;
  wc.clearRect(0,0,waveWidth,waveHeight);
  wc.lineCap='round';wc.lineWidth=step*.54;
  peaks.forEach((v,i)=>{
    const height=Math.max(.7,v*mid*.70),pos=(i+.5)*step;
    wc.beginPath();wc.moveTo(pos,mid-height);wc.lineTo(pos,mid+height);
    wc.strokeStyle=pos<=x?'#a5dfff':'#9aaed2a8';wc.stroke();
  });
  wc.beginPath();wc.lineWidth=2.4;wc.moveTo(Math.max(1.3,x),mid*.16);wc.lineTo(Math.max(1.3,x),mid*1.84);
  wc.strokeStyle='#f7fdff';wc.stroke();
}
let seed=914;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const drops=Array.from({length:Math.max(240,tracks.length*30+52)},()=>[rand(),rand(),rand(),rand()]);
function oval(x,y,w,h,color,width=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function haze(x,y,w,h,rgb,alpha) {
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.48,'rgba('+rgb+','+alpha*.38+')');g.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function paint(ts) {
  const w=fieldW,h=fieldH;
  c.clearRect(0,0,w,h);
  const px=w*ear.x,py=h*ear.z;
  const scale=Math.min(w/1250,Math.max(.7,h/405)),sm=w<660;
  c.save();c.globalCompositeOperation='lighter';
  // Sound ripples are anchored to the same coordinates as the audio emitters.
  for(let j=1;j<=4;j++){
    const radius=(sm?.154:.113)*w*j;
    c.setLineDash(j%2===0?[1.8,5]:[]);
    oval(px,py,radius,Math.min(h*.155,w*.085)*j,'rgba(149,192,254,'+(j===4?.18:.13)+')',.95);
  }
  c.setLineDash([]);
  haze(px,py,Math.max(65,110*scale),24,'73,151,255',.22);
  for(const [i,t] of tracks.entries()){
    const x=w*t.x,y=h*t.z, rgb=colors[i];
    if(t.entry&&playing&&!reduce&&(!spatial||(t.volume>0&&(solo<0||i===solo)))) {
      (spatial?t.scope:t.flatScope).getFloatTimeDomainData(t.samples);
      let rms=0;
      for(const v of t.samples)rms+=v*v;
      const target=clamp(Math.pow(rms/t.samples.length,.31)*2.45,0,1.1);
      t.energy+=.27*(target-t.energy);
    }else t.energy=0;
    const a=t.energy,quiet=(solo>=0&&solo!==i)||!t.volume;
    c.globalAlpha=quiet?.24:1;
    const ratio=(t.icon==='cello'?1.12:1)*(tracks.length>4?.83:1);
    const rx=(sm?Math.min(47,w*.102):Math.min(117,82*scale))*ratio*(large?.62:1);
    const ry=rx*(sm?.3:.21);
    haze(x,y-ry*.2,rx*1.62,ry*2,rgb,.27+.19*a);
    haze(x,y,rx*.98,ry*.42,rgb,.39+.29*a);
    haze(x,y-ry*1.4,rx*.64,ry*3.4,rgb,.085+.07*a);
    for(let j=0;j<4;j++) {
      const f=.53+j*.235+.03*Math.sin(ts*.00098+j+i)+a*.11;
      oval(x,y,rx*f,ry*f,'rgba('+rgb+','+([.71,.48,.28,.13][j]+a*.16)+')',j===1?1.25:.8);
    }
    for(let j=0;j<52;j++){
      const [u,q,r,k]=drops[i*30+j],tide=(q+ts*.000077*(.44+k))%1;
      const dx=(u-.5)*2.25,dy=tide*tide*(1-Math.abs(dx)*.34);
      const alpha=(.15+.77*k)*Math.sin(tide*Math.PI);
      c.fillStyle='rgba('+rgb+','+alpha+')';
      c.beginPath();c.arc(x+rx*dx,y-dy*ry*(4+a*2)+ry*(r-.5),.45+.85*r,0,tau);c.fill();
    }
    if(!reduce){
      for(let j=0;j<5;j++){
        const size=2+a*[5,11,15,11,5][j];
        t.eq[j].style.height=size+'px';
      }
    }
  }
  c.restore();
}
let last=0;
function draw(ts){
  if(walk?.active)walk.render(ts);else if(dirty||(!reduce&&ts-last>=(playing?32:64))){
    paint(reduce?0:ts);dirty=false;last=ts;
  }
  if(playing&&!seeking)progress();
  requestAnimationFrame(draw);
}
// No sensor access is requested by the automated test. Meter before a muted output.
window.reaSmoke=async()=>{
  if(playing||testing)throw Error('Player busy');
  testing=true;
  const assert=(x,msg)=>{if(!x)throw Error(msg)};
  const report={motion:'simulated'};
  try{
    if(master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.value=0}
    await ready();
    assert(ctx.state==='running','AudioContext '+ctx.state);
    assert(tracks.every(t=>t.panNode.panningModel==='HRTF'),'HRTF unavailable');
    report.three=!!walk?.active;
    report.channels=meta.channels;report.emitters=tracks.map(t=>t.emitters.length);
    report.adjustments=adjustments;report.seconds=buffers.map(b=>+b.duration.toFixed(4));
    // Locate sustained signal in either channel. Use only one stem for the direction check.
    const active=tracks.map((t,i)=>{
      const buffer=buffers[i+1];
      let max=0,at=0;
      for(let ch=0;ch<buffer.numberOfChannels;ch++){
        const d=buffer.getChannelData(ch);
        for(let n=0;n<d.length;n+=4096){
          let sum=0;
          for(let j=n;j<Math.min(n+4096,d.length);j+=4)sum+=d[j]**2;
          if(sum>max){max=sum;at=n/ctx.sampleRate}
        }
      }
      return {i,max,at};
    }).sort((a,b)=>b.max-a.max)[0];
    reference=false;press(by('live'),true);press(by('reference'),false);
    walk?.stop();normalHeight();turn=look=0;loop=true;press(by('looping'),loop);
    solo=active.i;const t=tracks[solo];t.x=.22;t.z=.5;ear.x=.5;ear.z=.5;mode(true);
    async function probe(angle){
      window.reaMotion('tracking',angle,0);
      start((duration+active.at-.22)%duration);await wait(250);
      assert(time()>0&&nodes.length===meta.channels.length,'Transport did not start');
      const power=[0,0];
      for(let k=0;k<5;k++){
        for(let i=0;i<2;i++){
          const data=new Float32Array(meters[i].fftSize);
          meters[i].getFloatTimeDomainData(data);for(const v of data)power[i]+=v*v;
        }
        await wait(16);
      }
      pause(0);
      assert(power[0]+power[1]>1e-8,'No sound from HRTF renderer');
      return +(10*Math.log10((power[1]+1e-10)/(power[0]+1e-10))).toFixed(2);
    }
    report.rightMinusLeftDb=[await probe(0),await probe(Math.PI)];
    window.reaMotion('reconnecting',0,0);
    assert(yaw===Math.PI&&!by('tracker').matches('[aria-pressed=true]'),'Stale head pose');
    window.reaMotion('tracking',.24,0);
    assert(yaw===.24,'Tracking did not resume');
    report.reconnectSimulation=true;
    window.reaMotion('off',0,0);solo=-1;Object.assign(t,t.home);Object.assign(ear,home);place();
    mode(false);start(duration-.075);await wait(205);
    const elapsed=ctx.currentTime-started;
    report.wrapped=time();assert(elapsed>.075&&Math.abs(report.wrapped-((elapsed-.075)%duration))<.01&&playing,'Loop did not wrap '+JSON.stringify(report));
    mode(true);jump(duration*.36);await wait(97);
    assert(Math.abs(time()-((duration*.36+ctx.currentTime-started)%duration))<.01,'Seek mismatch '+time());
    report.synchronized=nodes.every(([n])=>n.loopEnd===duration&&n.loop);
    assert(report.synchronized,'Loop boundaries differ');
    pause(0);report.ok=true;
    return JSON.stringify(report);
  }finally{
    pause(0);testing=false;solo=-1;
    tracks.forEach(t=>Object.assign(t,t.home));Object.assign(ear,home);
    window.reaMotion('off',0,0);mode(true);
    if(master)setTimeout(()=>{if(!testing)setVolume(volume)},60);
  }
};
/*__SCENE_CODE__*/
function setReference(on){
 reference=on;press(by('live'),!on);press(by('reference'),on);mode(true);
 toast(on?'参考左右声像 · 空间深度为模拟':'Live 舞台 · 观众视角');
}
by('live').onclick=()=>setReference(false);by('reference').onclick=()=>setReference(true);
try{walk=makeSpace()}catch(e){
 console.error(e);document.body.classList.remove('three');document.body.classList.add('no3d');toast('三维渲染不可用，已切换到俯视图');
}
/*__COACH__*/
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize',resize);
resize();place();transportUI();if(walk)walk.render(performance.now());requestAnimationFrame(draw);
})();
