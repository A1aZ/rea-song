// Contextual cues stay in sync with the listener without consuming walk gestures.
(()=>{
 const box=$('coach'),toggle=$('coachToggle'),body=$('coachBody'),keys=$('shortcuts'),rows=$('gestures');
 let signature='';
 const el=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 const icons={
  point:'M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12ZM14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  turn:'M5 8C.6 10 1 14 6 16c5 2 16 .5 16-4 0-2-2-3-4-4M3 4l2 4-4 2M12 6v12',
  move:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  note:'M9 17V6l11-3v12M9 10l11-3M9 17c0 4-7 5-7 1s7-5 7-1ZM20 15c0 4-7 5-7 1s7-5 7-1Z',
  eq:'M4 10v4M8 6v12M12 3v18M16 8v8M20 6v12',
  play:'M7 4l12 8-12 8z', pause:'M8 5v14M16 5v14',reset:'M4 11a8 8 0 1 1 1 6M4 6v5h5',
  mix:'M5 4v5m0 4v7M12 4v9m0 4v3M19 4v3m0 4v9M3 11h4m3 4h4m3-6h4'
 };
 toggle.onclick=()=>{
   body.hidden=!body.hidden;box.classList.toggle('folded',body.hidden);
   toggle.setAttribute('aria-expanded',String(!body.hidden));
   toggle.title=(body.hidden?(tr('展开')):(tr('收起')))+(tr('操作提示'))
 };
 refreshCoach=()=>{
  const walk=view3D(),tour=walk&&stage.tour,playing=!music.paused,named=document.body.classList.contains('names');
  const state=walk?tour?'tour':'walk':style?'wave':'flat';
  const code=[language,state,solo,spatial.enabled,named,tour&&playing,focus>=0].join('/');
  if(code===signature)return;
  signature=code;box.dataset.mode=state;
  const listen=stage?['eq',(tr('长按乐器')),solo>=0?(tr('切换独奏')):(tr('独奏'))]:['eq',(tr('按 N 键')),named?(tr('隐藏名称')):(tr('显示名称'))];
  const labels=['point',(tr('按 N 键')),named?(tr('隐藏名称')):(tr('显示名称'))];
  const actions=tour?
   [['move',(tr('拖动画面')),(tr('手动接管'))],[playing?'pause':'play',playing?(tr('点暂停')):(tr('点播放')),playing?(tr('暂停漫游')):(tr('继续漫游'))],['reset',(tr('停止漫游')),(tr('原地聆听'))],listen]:
   walk?[focus<0?['note',(tr('点乐器')),(tr('走近聆听'))]:['reset',(tr('再点一次')),(tr('回到全景'))],listen,['turn',(tr('拖动画面')),(tr('环顾四周'))],labels]:
   [['note',style?(tr('点曲线')):(tr('点乐器')),(tr('突出声部'))],stage?['eq',style?(tr('长按曲线')):(tr('长按乐器')),(tr('独奏'))]:['mix',(tr('打开调节')),(tr('选择声部'))]];
  const shortcuts=walk?[['WASD',tour?(tr('接管')):(tr('移动'))],['QE',(tr('转向'))],['TF',(tr('升降'))],['R',(tr('复位'))]]:[['1',(tr('曲线'))],['2',stage?(tr('舞台')):(tr('图形'))]];
  rows.replaceChildren();keys.replaceChildren();
  for(const [icon,how,what] of actions){
    const row=el('div','');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',icons[icon]);svg.append(path);
    row.append(svg,el('span',how),el('strong',what));rows.append(row)
  }
  for(const [key,action] of shortcuts){
    const pair=el('span','');pair.append(el('kbd',key),el('span',action));keys.append(pair)
  }
 };
 refreshCoach()
})();
