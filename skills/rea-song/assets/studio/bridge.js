// Core Motion is entirely opt-in. Only Swift can request sensor access.
const bridge=window.webkit?.messageHandlers?.headphone, tracker=$('tracker');
tracker.hidden=!stage||!bridge;
let motion='off',motionRequested=false;
const motionLabels=()=>({waiting:(tr('连接中')),tracking:(tr('追踪中')),reconnecting:(tr('重连中'))});
const motionMessages=()=>({
 waiting:(tr('请面向屏幕，等待耳机连接')),tracking:(tr('正在追踪头部 · 按 R 可重新校准')),
 reconnecting:(tr('耳机数据暂时中断，正在等待恢复')),unavailable:(tr('请连接并佩戴支持头部追踪的 AirPods 后重试')),
 denied:(tr('请在系统设置的「隐私与安全性」中允许REA-SONG访问运动数据')),off:(tr('已关闭头部追踪'))
});
function motionUI(){
 const on=motion==='tracking';
 press(tracker,on);
 tracker.classList.toggle('waiting',motion==='waiting'||motion==='reconnecting');
 tracker.querySelector('span').textContent=motionLabels()[motion]||(tr('头部追踪'));
 const title=motionRequested?(tr('关闭头部追踪')):(tr('使用 AirPods 开启头部追踪'));
 tracker.setAttribute('aria-label',title);
 tracker.title=motionRequested?title+(' · '+tr('按 R 重新校准')):title;
}
function releaseMotion(){
 if(!motionRequested)return;
 motionRequested=false;motion='off';stage.head(0,0);motionUI();
 bridge?.postMessage('stop')
}
window.reaMotion=(state,yaw=0,pitch=0)=>{
 if(!stage||!motionRequested||!spatial.enabled||!Object.hasOwn(motionMessages(),state)||
    !Number.isFinite(yaw)||!Number.isFinite(pitch))return false;
 const old=motion;
 motion=state;
 if(!motionLabels()[state])motionRequested=false;
 if(state!=='reconnecting')stage.head(state==='tracking'?yaw:0,state==='tracking'?pitch:0);
 if(old!==state){motionUI();notice(motionMessages()[state],motionRequested?2050:3600)}
 return state==='tracking'&&spatial.rendering&&!music.paused
};
tracker.onclick=async()=>{
 if(!stage||!bridge)return;
 if(motionRequested){releaseMotion();notice((tr('已关闭头部追踪')));return}
 if(pending)return;
 if(!spatial.enabled&&!(await activateSound(true)))return;
 if(!spatial.enabled)return;
 motionRequested=true;
 window.reaMotion('waiting');
 bridge.postMessage('start')
};
onAudioUI=()=>{
 tracker.disabled=pending;
 if(!spatial.enabled)releaseMotion()
};
onHome=()=>{
 if(motionRequested){
   stage.head(0,0);
   bridge?.postMessage('recenter')
 }
};
window.addEventListener('pagehide',()=>{releaseMotion();music.pause()});
motionUI();
