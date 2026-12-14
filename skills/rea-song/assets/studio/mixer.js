// The stereo mix remains unaltered. Individual faders act on the spatial emitters.
const passage=$('passage');
const passageNames=audioInfo.sections.map(s=>s[1]);
sections.forEach((t,i)=>passage.add(new Option(clock(t)+'　'+passageNames[i],String(i))));
function displaySection(){
 if(document.activeElement===passage)return;
 let i=0;
 while(i+1<sections.length&&sections[i+1]<=music.currentTime+.012)i++;
 passage.selectedIndex=i
}
passage.addEventListener('change',()=>{seek(sections[passage.selectedIndex]);passage.blur()});
music.addEventListener('timeupdate',displaySection);
music.addEventListener('seeked',displaySection);
$('loop').onclick=()=>{
 music.loop=!music.loop;
 press($('loop'),music.loop);
 $('loop').title=music.loop?(tr('关闭单曲循环')):(tr('单曲循环'))
};
$('masterLevel').oninput=e=>{
 music.volume=Number(e.target.value)/100;
 if(music.muted&&music.volume>0)$('mute').click();
 $('masterReadout').textContent=e.target.value+'%'
};
const gains=buttons.map(({s},i)=>{
 const slider=document.createElement('input'),output=document.createElement('output');
 slider.type='range';slider.min='0';slider.max='150';slider.step='1';slider.value='100';
 slider.id='level-'+i;output.setAttribute('for',slider.id);
 slider.setAttribute('aria-label',parts[i].name+(tr('音量')));slider.style.setProperty('--part-color',tones[i][0]);
 const apply=()=>{
   const value=Number(slider.value);
   spatial.setLevel(i,value/100);
   output.textContent=value?value+'%':(tr('静音'));
   slider.setAttribute('aria-valuetext',output.textContent);invalidate()
 };
 slider.oninput=apply;
 slider.ondblclick=()=>{slider.value='100';apply()};
 s.before(slider,output);apply();return {slider,output,apply}
});
$('resetMix').onclick=()=>gains.forEach(({slider,apply})=>{slider.value='100';apply()});
const updateMotionUI=onAudioUI;
onAudioUI=()=>{
 updateMotionUI();
 const off=!spatial.enabled;
 $('mixReset').hidden=off;
 $('backing').hidden=!stage||!parts.some(t=>t.role==='vocal');
 press($('backing'),backing);
 gains.forEach(({slider,output})=>{slider.hidden=off;output.hidden=off});
 if(stage)$('panel').querySelector('p').textContent=off
   ?(tr('点名称聚焦，点「独奏」单听。开启空间音频后可调各声部音量。'))
   :(tr('双击滑块可恢复原音量。切回立体声后使用原始混音。'))
};
displaySection();onAudioUI();

const groups=new Map();
buttons.forEach(({s},i)=>{
 const key=parts[i].family;
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(s.parentElement)
});
for(const [key,rows] of groups){
 const h=document.createElement('h3');h.className='family';h.dataset.group=key;
 $('levels').append(h,...rows)
}
$('backing').onclick=async()=>{
 if(!spatial.enabled&&!(await activateSound(true)))return;
 if(solo>=0)await isolate(-1);
 backing=!backing;spatial.backing(backing);audioUI()
};
