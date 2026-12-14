// Show only actions that are meaningful for the current view. Never intercept a walk gesture.
function setupCoach(){
 const box=by('coach'),button=by('coachToggle'),content=by('coachBody'),actions=by('actions'),keys=by('keyTips');
 const icons={
  locate:'M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  turn:'M5 8C.6 10 1 14 6 16c5 2 16 .5 16-4 0-2-2-3-4-4M3 4l2 4-4 2M12 6v12',
  move:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  note:'M9 17V6l11-3v12M9 10l11-3M9 17c0 4-7 5-7 1s7-5 7-1ZM20 15c0 4-7 5-7 1s7-5 7-1Z',
  eq:'M4 10v4M8 6v12M12 3v18M16 8v8M20 6v12',
  play:'M7 4l12 8-12 8z', pause:'M8 5v14M16 5v14', reset:'M4 11a8 8 0 1 1 1 6M4 6v5h5',
  mix:'M5 4v5m0 4v7M12 4v9m0 4v3M19 4v3m0 4v9M3 11h4m3 4h4m3-6h4'
 };
 let last='';
 function refresh(){
  const three=document.body.classList.contains('three'),tour=three&&by('tour').getAttribute('aria-pressed')==='true';
  const state=!spatial?'flat':!three?'map':tour?'tour':'walk';
  const signature=state+'/'+solo+'/'+(tour&&playing);
  if(last===signature)return;
  last=signature;box.dataset.mode=state;
  const listen=solo<0?['eq',three?'点名称':'点图标','独奏']:['eq',three?'再点名称':'再点图标','恢复合奏'];
  const rows=state==='flat'?[['eq','点空间音频','返回舞台'],['mix','点混音','调节声部']]:
   state==='tour'?[['move','拖动画面','手动接管'],[playing?'pause':'play',playing?'点暂停':'点播放',playing?'暂停漫游':'继续漫游'],['reset','停止漫游','原地听'],listen]:
   state==='map'?[['move','拖动耳机','移动位置'],['turn','拖动箭头','转向'],['note','拖动图标','移动乐器'],listen]:
   [['locate','点地面','走到这里'],['turn','拖动画面','环顾四周'],['note','点乐器','靠近聆听'],listen];
  actions.replaceChildren();
  for(const [icon,how,what] of rows){
   const row=create('div','action');
   const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');
   glyph.setAttribute('viewBox','0 0 24 24');glyph.setAttribute('aria-hidden','true');
   const path=document.createElementNS(glyph.namespaceURI,'path');path.setAttribute('d',icons[icon]);glyph.append(path);
   row.append(glyph,create('span','',how),create('strong','',what));actions.append(row);
  }
  keys.replaceChildren();
  const shortcuts=state==='flat'?[]:[
   [[three?'WASD':'←↑↓→',tour?'接管':'移动'],['QE','转向']],
   three?[['F','降低'],['T','升高'],['R','重置']]:[['R','重置站位']]
  ];
  for(const group of shortcuts){
   const line=create('div','coachKeys');keys.append(line);
   for(const [buttons,name] of group){
   const item=create('span');
   for(const key of buttons)item.append(create('kbd','',key));
   item.append(create('span','',name));line.append(item);
   }
  }
 }
 function expand(open){
  dirty=true;content.hidden=!open;button.setAttribute('aria-expanded',String(open));
  button.title=(open?'收起':'展开')+'操作提示（H）';box.classList.toggle('folded',!open);
 }
 button.onclick=()=>expand(content.hidden);
 window.addEventListener('keydown',e=>{
  if(panel.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.isComposing)return;
  if(e.key.toLowerCase()==='h'){e.preventDefault();expand(content.hidden)}
  else if(e.key==='Escape'&&!content.hidden)expand(false);
 });
 const observer=new MutationObserver(refresh);
 observer.observe(document.body,{attributes:true,attributeFilter:['class']});
 for(const node of [by('tour'),...tracks.map(t=>t.el)])observer.observe(node,{attributes:true,attributeFilter:['aria-pressed']});
 refresh();
}
setupCoach();
