function setLang(lang){
 if(!audioInfo.languages.includes(lang))throw Error('Unknown language');
 language=lang;document.documentElement.lang=lang;$('language').value=lang;
 staticText.forEach(draw=>draw());
 const title=audioInfo.titles[lang]||audioInfo.title;
 document.title=title+' · REA-SONG';
 document.querySelector('hgroup h1').textContent=title;
 document.querySelector('hgroup p').textContent=audioInfo.subtitles[lang]||localized(audioInfo.subtitle);
 $('panel').querySelector('h2').textContent=parts.length+' '+tr('声部');
 for(const [i,t] of parts.entries()){
   t.name=trackLabel(i);
   buttons[i].b.firstChild.textContent=t.name;
   buttons[i].b.title=t.name+' · '+t.seats+' '+tr('席');
   tags[i].firstChild.nodeValue=t.name;tags[i].title=tr('点名称独奏或恢复合奏');
   labelWidths[i]=Math.ceil(ctx.measureText(t.name).width*1.35+45);
   gains[i].slider.setAttribute('aria-label',t.name+' '+tr('音量'));
   gains[i].output.textContent=Number(gains[i].slider.value)?gains[i].slider.value+'%':tr('静音');
   gains[i].slider.setAttribute('aria-valuetext',gains[i].output.textContent);
 }
 for(const el of document.querySelectorAll('[data-group]'))el.textContent=tr(el.dataset.group);
 Array.from(passage.options).forEach((el,i)=>el.textContent=clock(sections[i])+'　'+sectionLabel(i));
 $('names').textContent=tr(document.body.classList.contains('names')?'隐藏名称':'显示名称');
 $('glyph').querySelector('span').textContent=tr(depth?'3D 舞台':'乐器图形');
 $('depth').textContent=tr(depth?'切至平面':'切至 3D 舞台');
 $('tour').querySelector('span').textContent=tr(stage?.tour?'停止':'漫游');
 $('mute').title=tr(music.muted?'取消静音':'静音');$('mute').setAttribute('aria-label',$('mute').title);
 $('loop').title=tr(music.loop?'关闭单曲循环':'单曲循环');
 transport();motionUI();audioUI();refreshCoach();invalidate()
}
$('language').onchange=e=>setLang(e.target.value);
setLang(language);
window.reaFilm={
 get title(){return document.querySelector('hgroup h1').textContent},
 get subtitle(){return document.querySelector('hgroup p').textContent},
 originalLabels,tracks:parts,sections:audioInfo.sections,duration:audioInfo.duration,fps:audioInfo.fps,
 stage,director,at,setLang,trackLabel,sectionLabel,
 setMode(m){if(m===2)depth=!!stage;mode(m===1?1:0)},
 drawWave(t){ctx.clearRect(0,0,width,height);setupLayout();waves(t,at(t))}
};
