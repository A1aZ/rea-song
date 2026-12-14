// Names are a visual preference. A single transient action is available
// without turning on labels. Keep the path to the action open across gaps.
const tip=$('tip'),quick=$('quickSolo'),action=$('quickAction'),caption=$('quickName');
let tipRegion=null,hold=null,flatPointer=null;
const holdMs=460;
function toggleSolo(i){
 if(i<0||!stage)return;
 if(pending&&soloTarget===i){activateSound(false);return}
 isolate(solo===i?-1:i)
}
quick.onclick=()=>{if(tipRegion)toggleSolo(tipRegion.i)};
function hover(i){if(i!==over){over=i;invalidate()}}
function overPart(i,x,y){
 const t=tipRegion;
 if(t&&over===t.i&&i!==over&&!tip.hidden){
   const frac=(y-t.y)/(t.by-t.y);
   if(frac>=0&&frac<=1.1&&Math.abs(x-mix(t.x,t.bx,frac))<mix(t.radius,t.w/2+5,frac))return
 }
 hover(i)
}
function leavePart(e){
 if(!tip.contains(e.relatedTarget))hover(-1)
}
tip.onpointerleave=e=>{
 if(e.relatedTarget!==art&&e.relatedTarget!==$('world'))hover(-1)
};
quick.onblur=()=>{if(!tip.matches(':hover'))hover(-1)};
function beginHold(e,i){
 cancelHold();
 if(i<0||!stage||e.button!==0||!e.isPrimary||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
 const token={i,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,ready:false};
 hold=token;
 token.timer=setTimeout(()=>{
   if(hold===token){token.ready=true;invalidate()}
 },holdMs)
}
function cancelHold(){
 if(!hold)return;
 clearTimeout(hold.timer);hold=null;invalidate()
}
function finishHold(e){
 const t=hold;cancelHold();
 if(!t||t.id!==e.pointerId||Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)return false;
 // Commit on release, so audio context activation is tied to the gesture.
 if(!t.ready&&e.timeStamp-t.time<holdMs)return false;
 toggleSolo(t.i);return true
}
function drawQuick(){
 const held=!!hold?.ready;
 const index=held?hold.i:over>=0?over:focus;
 const mid=layout.find(q=>q.i===index);
 if(!mid||mid.visible===false||(!held&&!style&&!$('nameLayer').hidden)){
  tip.hidden=true;tipRegion=null;return
 }
 const selected=index===solo,loading=pending&&soloTarget===index;
 const name=parts[index].name,verb=loading?(tr('取消载入')):selected?(tr('恢复合奏')):(tr('独奏'));
 const title=(held?(tr('松开')):'')+verb;
 if(caption.textContent!==name)caption.textContent=name;
 if(action.textContent!==title)action.textContent=title;
 if(quick.dataset.index!==String(index)||quick.dataset.verb!==title){
   quick.dataset.index=index;quick.dataset.verb=title;
   quick.setAttribute('aria-label',stage?title+' · '+name:name);
   press(quick,selected);quick.disabled=!stage;action.hidden=!stage
 }
 tip.classList.toggle('holding',held);tip.hidden=false;
 if(!held&&tipRegion?.i===index&&(tip.matches(':hover')||quick.matches(':focus-visible')))return;
 const w=tip.offsetWidth,h=tip.offsetHeight;
 const x=cap(w/2+8,mid.x,width-w/2-8);
 const extent=style?.31*mid.amp:.48*mid.z;
 const above=mid.y-extent-h-5,below=mid.y+extent+5;
 const floor=document.querySelector('footer').getBoundingClientRect().top-6;
 const top=document.querySelector('header').getBoundingClientRect().bottom+6;
 // Prefer the free space between the strings and transport. Elsewhere
 // use the upper edge so a rear row never covers the front row's name.
 let y=above;
 if((!style&&index<5&&below+h<=floor)||above<top)y=below;
 y=cap(top,y,floor-h);
 const center=Math.round(x),edge=Math.round(y);
 tip.style.left=center+'px';tip.style.top=edge+'px';
 tipRegion={i:index,x:mid.x,y:mid.y,bx:center,by:edge+h*.5,w,radius:cap(15,extent*.92,52)}
}
art.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary){flatPointer=null;cancelHold();return}
 const i=hit(e.clientX,e.clientY);
 flatPointer={id:e.pointerId,x:e.clientX,y:e.clientY,i};
 art.setPointerCapture(e.pointerId);beginHold(e,i)
};
art.onpointermove=e=>{
 if(flatPointer){
   if(Math.hypot(e.clientX-flatPointer.x,e.clientY-flatPointer.y)>9){flatPointer=null;cancelHold()}
   return
 }
 if(e.pointerType==='touch')return;
 const i=hit(e.clientX,e.clientY);art.style.cursor=i<0?'default':'pointer';overPart(i,e.clientX,e.clientY)
};
art.onpointerup=e=>{
 const p=flatPointer;flatPointer=null;
 if(p?.id!==e.pointerId)return;
 if(!finishHold(e)&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=9)highlight(p.i)
};
art.onlostpointercapture=e=>{if(flatPointer?.id===e.pointerId){flatPointer=null;cancelHold()}};
art.onpointercancel=()=>{flatPointer=null;cancelHold()};
art.oncontextmenu=e=>e.preventDefault();
art.onpointerleave=leavePart;
window.addEventListener('blur',()=>{flatPointer=null;cancelHold()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){flatPointer=null;cancelHold()}});
