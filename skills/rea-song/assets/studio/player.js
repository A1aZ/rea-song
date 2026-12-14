const director=makeDirector({...audioInfo,sections:audioInfo.sections});
let backing=false;
let stage=null,depth=true,pending=false,solo=-1,soloTarget=-1,request=0,needsPaint=true,frameTicket=0,prevStamp=0;
let shownTime=0,noticeTimeout,infoTimeout,refreshCoach=()=>{};
const view3D=()=>!!stage&&depth&&!style;
const press=(target,on)=>target.setAttribute('aria-pressed',String(on));
function notice(message,ms=2150){
 clearTimeout(noticeTimeout);
 $('status').hidden=!message;$('status').textContent=message;
 if(message){$('placeInfo').hidden=true;if(ms)noticeTimeout=setTimeout(()=>$('status').hidden=true,ms)}
}
function at(t){
 const p=cap(0,t*audioInfo.fps,parts[0].values.length-1),l=Math.floor(p);
 return parts.map(({values})=>mix(values[l],values[min(l+1,values.length-1)],p-l)/255)
}
const spatial=makeSpatial(music,(done,count)=>{
 if(pending)spatialButton(done,count)
});
function spatialButton(done=0,count=parts.length){
 const button=$('spatial'),on=pending||spatial.enabled;
 const state=pending?(tr('载入')+' ')+done+'/'+count:on?(tr('已开')):(tr('已关'));
 const action=pending?(tr('点击取消载入')):on?(tr('点击切回立体声')):(tr('点击开启空间音频'));
 const label=(tr('空间音频')+' · ')+state;
 press(button,on);
 button.classList.toggle('loading',pending);
 button.setAttribute('aria-busy',String(pending));
 button.querySelector('span').textContent=label;
 button.title=action;button.setAttribute('aria-label',label+'，'+action)
}
let onAudioUI=()=>{},onHome=()=>{};
function audioUI(){
 onAudioUI();
 spatialButton();
 $('soloBar').hidden=solo<0;
 if(solo>=0)$('soloBar').querySelector('span').textContent=parts[solo].name+(' · '+tr('独奏'));
 buttons.forEach(({s},i)=>{
  const back=i===solo,loading=pending&&soloTarget===i;
  press(s,back);s.textContent=loading?(tr('取消')):back?(tr('合奏')):(tr('独奏'));
  s.setAttribute('aria-label',parts[i].name+(loading?(tr('取消载入')):back?(tr('恢复合奏')):(tr('独奏'))))
 });
 invalidate()
}
const startDefaultSpatial=()=>activateSound(true,-1,true);
async function activateSound(enabled,target=-1,preload=false){
 if(!stage)return false;
 const id=++request;soloTarget=enabled?target:-1;
 if(!enabled){
   pending=false;backing=false;spatial.backing(false);solo=-1;spatial.solo(-1);spatial.disable();audioUI();notice((tr('已切回立体声')));return false
 }
 pending=true;stage.place();audioUI();if(!preload)notice(spatial.ready?'':target<0?(tr('正在载入声部 · 再点一次取消')):(tr('正在准备'))+parts[target].name+(tr('独奏 · 点空间音频取消')),0);
 try{
  const ok=await spatial.enable(preload);if(id!==request)return false;
  pending=false;soloTarget=-1;audioUI();if(!preload)notice(ok?(tr('空间音频已开启 · 建议戴耳机')):(tr('已切回立体声')));return ok
 }catch(e){
  if(id!==request)return false;
  pending=false;soloTarget=solo=-1;spatial.disable();audioUI();notice((tr('分轨载入失败，继续播放立体声')),4000);console.warn(e);if(window.__reaNativeSelfTest)throw e;return false
 }
}
async function isolate(i){
 if(i>=0&&!spatial.enabled){
   const ok=await activateSound(true,i);if(!ok)return
 }
 if(i>=0&&parts[i].role==="vocal"){backing=false;spatial.backing(false)}
 solo=i;spatial.solo(i);over=-1;
 audioUI();if(i<0)notice((tr('已恢复合奏')),1250);else notice('');
 closePanel();invalidate()
}
$('unsolo').onclick=()=>isolate(-1);
$('spatial').onclick=()=>activateSound(!pending&&!spatial.enabled);
const buttons=parts.map((part,i)=>{
 const row=document.createElement('div');row.className='part';
 const b=document.createElement('button');b.className='label';const title=document.createElement('span');
 title.className='partName';title.textContent=part.name;b.append(title);
 const line=document.createElement('i');b.appendChild(line);b.style.setProperty('--t',tones[i][1]);
 const s=document.createElement('button');s.textContent=(tr('独奏'));s.className='solo';s.setAttribute('aria-label',part.name+(tr('独奏')));
 b.onclick=()=>{closePanel();highlight(i)};
 s.onclick=()=>toggleSolo(i);
 row.append(b,s);$('levels').appendChild(row);return {b,s,line}
});
const tags=parts.map((part,i)=>{
 const b=document.createElement('button');b.textContent=part.name;
 const meter=document.createElement('span');meter.className='activity';meter.setAttribute('aria-hidden','true');
 for(let n=0;n<5;n++)meter.append(document.createElement('i'));
 b.append(meter);
 b.onclick=()=>stage?toggleSolo(i):highlight(i);b.title=(tr('点名称独奏或恢复合奏'));$('nameLayer').appendChild(b);return b
});
const labelWidths=[];
function drawLabels(sound){
 const show=!style&&document.body.classList.contains('names');
 $('nameLayer').hidden=!show;if(!show)return;
 const top=$('world').parentNode.querySelector('hgroup').getBoundingClientRect().bottom;
 const floor=document.querySelector('footer').getBoundingClientRect().top;
 const boxes=[];
 const sorted=layout.slice().sort((a,b)=>Number(b.i===solo)-Number(a.i===solo)||(a.depth||0)-(b.depth||0));
 for(const q of sorted){
   const i=q.i,tag=tags[i],w=Math.max(42,labelWidths[i]);
   const h=mobile?21:26;
   const x=cap(w/2+4,q.x,width-w/2-4);
   const bottom=q.y+q.z*.49+2;
   const valid=yy=>yy>top+2&&yy+h<floor-3&&!boxes.some(([px,py,pw])=>Math.abs(px-x)<.5*(pw+w)+2&&Math.abs(yy-py)<h+2);
   const y=[bottom,q.y-q.z*.54-h-3,bottom-10,bottom+12].find(valid);
   tag.hidden=q.visible===false||y===undefined;
   if(!tag.hidden){
    tag.style.setProperty('--level',music.paused?'0':sound[i].toFixed(2));
    boxes.push([x,y,w]);tag.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translateX(-50%)';press(tag,i===solo)
   }
 }
}
function names(){
 const on=document.body.classList.toggle('names');
 $('names').textContent=on?(tr('隐藏名称')):(tr('显示名称'));press($('names'),on);invalidate()
}
$('names').onclick=()=>{names();closePanel()};
function highlight(i){
 const old=focus;
 focus=focus===i?-1:i;if(i<0)focus=-1;
 over=-1;
 if(view3D()){
   if(focus>=0)stage.glide(focus);
   else if(old>=0)stage.reset()
 }
 invalidate()
}
function closePanel(){
 $('panel').hidden=true;$('controls').setAttribute('aria-expanded','false')
}
function closeHelp(){
 $('keysHelp').hidden=true;$('coachHelp').setAttribute('aria-expanded','false');$('help').setAttribute('aria-expanded','false')
}
function toggleHelp(){
 const state=$('keysHelp').hidden;
 closePanel();stage?.release();$('walkGuide').hidden=$('walkHelpText').hidden=!view3D();$('coachHelp').setAttribute('aria-expanded',String(state));$('keysHelp').hidden=!state;$('help').setAttribute('aria-expanded',String(state))
}
$('coachHelp').onclick=$('help').onclick=toggleHelp;
$('controls').onclick=()=>{
 const on=$('panel').hidden;closeHelp();stage?.release();
 $('panel').hidden=!on;$('controls').setAttribute('aria-expanded',String(on))
};
$('panel').querySelector('.dismiss').onclick=closePanel;
$('keysHelp').querySelector('.dismiss').onclick=closeHelp;
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#controls,#panel'))closePanel();
 if(!e.target.closest('#help,#coachHelp,#keysHelp'))closeHelp()
});
function invalidate(){
 needsPaint=true;
 if(!frameTicket)frameTicket=requestAnimationFrame(tick)
}
function tick(ts){
 frameTicket=0;
 const dt=prevStamp?min(.082,(ts-prevStamp)*.001):0;
 prevStamp=ts;
 const travelling=view3D()&&stage.busy();
 if(travelling)stage.animate(dt);
 if(needsPaint||travelling||(!music.paused&&ts-frame>=(reduced?95:30))){
   if(!music.paused)shownTime=music.currentTime;
   frame=ts;needsPaint=false;render()
 }
 if((view3D()&&stage.busy()||!music.paused||needsPaint)&&!frameTicket)frameTicket=requestAnimationFrame(tick);
 else if(!frameTicket)prevStamp=0
}
function render(){
 const t=shownTime,r=at(t);
 const sound=spatial.enabled?r.map((v,i)=>solo<0||i===solo?min(1,v*spatial.level(i)*(backing&&parts[i].role==="vocal"?0:1)):0):r;
 if(view3D())layout=stage.display(t,sound,solo<0?focus:solo,over);
 else{
   ctx.clearRect(0,0,width,height);
   if(style===0)glyphs(t,sound);else waves(t,sound)
 }
 drawLabels(sound);refreshCoach();
 drawQuick();
 const share=cap(0,t/audioInfo.duration,1);
 $('current').textContent=clock(t);$('progress').style.transform='scaleX('+share+')';$('handle').style.left=share*100+'%';$('seek').value=t;
 buttons.forEach(({b,line},i)=>{
  if(!$('panel').hidden){line.style.transform='scaleX('+sound[i]+')';press(b,i===focus)}
 })
}
function hit(x,y){
 let nearest=-1,best=1;
 for(const q of layout){
   const d=style?Math.hypot((x-q.x)/(.29*q.z),(y-q.y)/(.355*q.amp)):Math.hypot((x-q.x)/(.46*q.z),(y-q.y)/(.57*q.z));
   if(d<best){best=d;nearest=q.i}
 }
 return nearest
}
__QUICK_SOLO__
function resize(){
 const parent=art.parentElement;
 width=parent.clientWidth;height=parent.clientHeight;mobile=width/height<1.02;
 ratio=min(2,max(1,devicePixelRatio));
 if(art.width!==Math.round(width*ratio)||art.height!==Math.round(height*ratio)){
   art.width=Math.round(width*ratio);art.height=Math.round(height*ratio);
   ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 if(stage)stage.resize(width,height);
 if(!view3D())setupLayout();
 invalidate()
}
function mode(id){
 flatPointer=null;cancelHold();style=id;closePanel();closeHelp();over=-1;
 press($('glyph'),style===0);press($('flow'),style===1);
 $('world').hidden=!view3D();art.hidden=view3D();
 $('walkTools').hidden=!view3D();$('depth').hidden=!stage||!!style;$('names').hidden=!!style;
 $('options').hidden=!!style;
 $('glyph').querySelector('span').textContent=depth?(tr('3D 舞台')):(tr('乐器图形'));
 $('depth').textContent=depth?(tr('切至平面')):(tr('切至 3D 舞台'));
 if(!view3D()){document.body.classList.remove('closeup');shownMeter=false;$('placeInfo').hidden=true}
 stage?.setActive(view3D());resize()
}
$('glyph').onclick=()=>mode(0);$('flow').onclick=()=>mode(1);
$('depth').onclick=()=>{depth=!depth;mode(0)};
function home(){focus=over=-1;onHome();stage?.reset();invalidate()}
$('reset').onclick=home;
$('direct').onclick=async()=>{
 if(!view3D())return;
 focus=over=-1;stage.direct(!stage.directing);
 if(stage.directing&&music.paused)await playPause()
};
$('tour').onclick=async()=>{
 if(!view3D())return;
 focus=over=-1;stage.auto();
 if(stage.tour&&music.paused)await playPause()
};
$('seek').max=audioInfo.duration;$('total').textContent=clock(audioInfo.duration);
music.volume=.64;
function seek(t){
 shownTime=cap(0,t,audioInfo.duration);
 if(music.readyState>0&&Math.abs(music.currentTime-shownTime)>.001)music.currentTime=shownTime;
 invalidate()
}
function jumpSeconds(amount){
 // The displayed target wins for consecutive clicks while the decoder seeks.
 const now=music.paused||music.seeking?shownTime:music.currentTime;
 const target=cap(0,now+amount,audioInfo.duration);
 if(target>=audioInfo.duration&&!music.paused)music.pause();
 seek(target)
}
$('back10').onclick=()=>jumpSeconds(-10);
$('forward10').onclick=()=>jumpSeconds(10);
music.onloadedmetadata=()=>seek(shownTime);
$('seek').oninput=e=>seek(+e.target.value);
$('seek').onpointerup=e=>e.target.blur();
$('mute').onclick=()=>{
 music.muted=!music.muted;press($('mute'),music.muted);
 $('mute').title=music.muted?(tr('取消静音')):(tr('静音'));$('mute').setAttribute('aria-label',$('mute').title);
 $('slash').toggleAttribute('hidden',!music.muted);$('volumeWave').toggleAttribute('hidden',music.muted)
};
function transport(){
 $('action').setAttribute('d',music.paused?'M6 3l18 11L6 25Z':'M6 4H11V24H6Z M17 4H22V24H17Z');
 $('play').title=music.paused?(tr('播放')):(tr('暂停'));$('play').setAttribute('aria-label',$('play').title)
}
music.onplay=()=>{transport();invalidate()};
music.onpause=()=>{shownTime=music.currentTime;transport();invalidate()};
music.onended=()=>{stage?.stop();shownTime=audioInfo.duration;transport();invalidate()};
async function playPause(){
 try{
 if(!music.paused){music.pause();return}
 if(shownTime>=audioInfo.duration-.001||music.ended)seek(0);
 if(music.readyState>0&&Math.abs(music.currentTime-shownTime)>.15)music.currentTime=shownTime;
 // Both calls must run in the same user gesture, even during stem decoding.
 await Promise.all([spatial.wake(),music.play()])
 }catch(e){if(e.name!=='AbortError'){music.pause();notice((tr('请点播放按钮重试')))}}
}
$('play').onclick=playPause;
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
 const key=e.key.toLowerCase();
 if(e.key==='Escape'){
  if(!$('panel').hidden||!$('keysHelp').hidden){closePanel();closeHelp()}
  else if(pending&&soloTarget>=0)activateSound(false);
  else if(solo>=0)isolate(-1);
  else{focus=over=-1;stage?.stop();invalidate()}
  return
 }
 if(e.target.tagName==='SELECT'||(e.target.tagName==='INPUT'&&key.startsWith('arrow')))return;
 if(key==='1'||key==='2'){
  e.preventDefault();
  if(!e.repeat){if(key==='2'&&stage)depth=true;mode(key==='1'?1:0)}return
 }
 if(key===' '||e.code==='Space'){
  e.preventDefault();if(!e.repeat)playPause();return
 }
 if(!$('panel').hidden)return;
 if(!style&&key==='n'){if(!e.repeat)names();return}
 if(key==='h'){if(!e.repeat)toggleHelp();return}
 if(!view3D())return;
 if(key==='r'){if(!e.repeat)home();return}
 if(stage.keydown(key,e.repeat,e.shiftKey)){e.preventDefault();focus=-1;hover(-1)}
},true);
window.addEventListener('keyup',e=>stage?.keyup(e.key.toLowerCase()));
window.addEventListener('blur',()=>stage?.release());
document.addEventListener('visibilitychange',()=>{if(document.hidden)stage?.release()});
window.addEventListener('resize',resize);
try{
 stage=stageEngine($('world'),invalidate,{
   listen:spatial.place,hover:overPart,leave:leavePart,unhover:()=>hover(-1),select:highlight,beginHold,finishHold,cancelHold,
   tour(on){press($('tour'),on);$('tour').querySelector('span').textContent=on?(tr('停止')):(tr('漫游'))},
   meter(p){
    const badge=$('placeInfo');if(shownMeter&&view3D()&&$('status').hidden){
      badge.hidden=false;badge.textContent=(tr('高度')+' ')+p.y.toFixed(1)+' m　·　'+Math.round((p.yaw*180/Math.PI%360+360)%360)+'°';
      clearTimeout(infoTimeout);infoTimeout=setTimeout(()=>{badge.hidden=true;shownMeter=false},1050)
    }
   }
 });
}catch(e){
 console.warn('3D unavailable',e);depth=false;$('spatial').hidden=true;
 buttons.forEach(({s})=>s.hidden=true);
 $('panel').querySelector('p').textContent=(tr('当前使用平面模式，点名称突出相应声部。'));
 notice((tr('当前浏览器无法开启 WebGL，已切换至平面视图')),4400)
}
let shownMeter=false;
window.addEventListener('keydown',e=>{if(view3D()&&['q','e','t','f','pageup','pagedown'].includes(e.key.toLowerCase()))shownMeter=true});
window.stageView=()=>({...stage?.state(),mode:view3D()?'3d':style?'wave':'2d',spatial:spatial.enabled,solo,focus});
$('controls').addEventListener('click',invalidate);
mode(style);audioUI();
if(music.readyState>0&&Math.abs(music.currentTime-shownTime)>.001)music.currentTime=shownTime;
