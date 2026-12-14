// Film typography lives outside the interactive player. All strings are painted
// as text on the local canvas, never inserted into HTML.
async ({width:W,height:H,lang,start,count,fps,view,text})=>{
  const film=window.reaFilm;
  if(!film?.stage || !film.director) throw Error('Build a Studio player with director support first');
  const {stage,tracks,director}=film;
  const langId=['zh-Hans','zh-Hant','en','ja'].indexOf(lang);
  const local=(...words)=>words[langId];
  const names=tracks.map((t,i)=>[film.originalLabels?.[i]??t.name,t.icon]);
  // The ribbon layout reads the player's wave-mode geometry. The offscreen
  // WebGL canvas can render explicitly in either mode.
  const hasWave=view==='wave'||text.views?.some(([,mode])=>mode==='wave');
  film.setLang(lang);film.setMode(hasWave?1:2);
  await document.fonts.ready;
  stage.resize(W,H);
  stage.direct(true);
  const world=document.getElementById('world'),art=document.getElementById('art');
  const surface=document.createElement('canvas');
  surface.width=W;surface.height=H;
  const c=surface.getContext('2d',{alpha:false});
  const q=Math.min(W,H)/1080,w=W/q,h=H/q,vertical=H/W>1.24,wide=W/H>1.37;
  const pad=wide?82:64,tail=h*(vertical?.88:.924);
  const ink='#212339',muted='#555875',accent='#5453c4';
  const font=local('"PingFang SC"','"PingFang TC"','"Helvetica Neue"','"Hiragino Sans"');
  const faces='"Helvetica Neue",'+font+',system-ui,sans-serif';
  const title=text.title||film.title,sub=text.subtitle??film.subtitle;
  function label(value,x,y,size,weight,color,align,maxWidth,spacing=0) {
    if(!value)return;
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.letterSpacing=spacing+'px';c.font=weight+' '+size+'px '+faces;
    const width=c.measureText(value).width;
    if(width>maxWidth) {
      size=Math.max(18,size*maxWidth/width);c.font=weight+' '+size+'px '+faces;
      if(c.measureText(value).width>maxWidth) {
        const units=Array.from(value);
        while(units.length && c.measureText(units.join('')+'…').width>maxWidth) units.pop();
        value=units.join('')+'…';
      }
    }
    c.fillText(value,x,y);c.letterSpacing='0px';
  }
  function line(x,y,x2,y2,width,color) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);
    c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function bars(x,y,a,big=false) {
    const grad=c.createLinearGradient(x,0,x+53,0);
    grad.addColorStop(0,'#3578e6');grad.addColorStop(.6,'#6656d9');grad.addColorStop(1,'#a958cb');
    for(const [j,value] of a.entries()) {
      const k=(big?24:18)*value;
      line(x+11*j,y-k,x+11*j,y+k+(k>0?0:.1),6.8,grad);
    }
  }
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  function gradient(y0,y1,stops) {
    const g=c.createLinearGradient(0,y0,0,y1);
    for(const [k,color] of stops)g.addColorStop(k,color);
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  function light(x,y,r,rgb) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgb+'c7');g.addColorStop(1,rgb+'00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  function brand(y) {
    bars(pad+3,y,[.28,.76,1,.54,.26]);
    label('REA-SONG',pad+68,y,31,650,ink,'left',295,1.4);
    const cue=local('戴耳机聆听','戴耳機聆聽','Listen on headphones','ヘッドホン推奨');
    c.font='520 29px '+faces;
    const x=w-pad-c.measureText(cue).width-34;
    c.beginPath();c.arc(x,y,15,Math.PI,2*Math.PI);
    c.strokeStyle=muted;c.lineWidth=3;c.stroke();
    for(const s of [-1,1]) line(x+s*14,y-1,x+s*14,y+9,6.5,muted);
    label(cue,w-pad,y,29,520,muted,'right',450);
  }
  function footer(t,pose,n) {
    const j=pose.focus;
    const subject=j<0?local('合奏','合奏','Ensemble','合奏'):film.trackLabel(j,lang);
    const chapter=pose.section<0?'':film.sectionLabel(pose.section,lang);
    const cue=text.captions?.find(([a,b])=>a<=t&&t<b);
    const caption=cue?.[2]??(chapter===title?'':chapter);
    const y=tail-(vertical?116:91);
    if(caption) label(caption,pad,y,vertical?53:45,580,ink,'left',(w-pad*2)*.655);
    const values=[-2,-1,0,1,2].map(offset=>{
      const row=film.at(Math.max(0,t+offset/film.fps));
      return Math.min(1,j<0?Math.max(...row):row[j]);
    });
    const right=caption?w-pad:pad+66;
    c.font='530 34px '+faces;
    const max=(w-pad*2)*.31-67;
    const left=caption?right-Math.min(max,c.measureText(subject).width)-65:pad+4;
    bars(left,y,values,true);
    label(subject,right,y,34,530,accent,caption?'right':'left',max);
    const length=w-2*pad-123;
    line(pad,tail,pad+length,tail,5.5,'#c4c8e1');
    const progress=n/Math.max(count-1,1);
    const grad=c.createLinearGradient(pad,0,pad+length,0);
    grad.addColorStop(0,'#3975e6');grad.addColorStop(1,'#ad60d0');
    line(pad,tail,pad+progress*length,tail,6,grad);
    line(pad+progress*length,tail,pad+progress*length,tail+.1,13,grad);
    label(clock(n/fps),w-pad,tail,30,520,muted,'right',108,1);
  }
  const poseAt=t=>director.pose(t,stage.sources,stage.home,stage.camera.aspect,stage.camera.fov);
  function waveAmount(t) {
    let value=Number(view==='wave');
    for(const [when,mode] of text.views||[]) {
      if(t<when-.18) break;
      const f=Math.max(0,Math.min(1,(t-when+.18)/.36));
      value+=(Number(mode==='wave')-value)*f*f*(3-2*f);
    }
    return value;
  }
  window.filmFrame=(n,poster=false)=>{
    const t=start+n/fps;
    const wave=waveAmount(t);
    c.save();c.scale(q,q);
    gradient(0,h,[[0,'#e8edf9'],[.38,'#fbfbff'],[.69,'#f2f3ff'],[1,'#dee4fa']]);
    light(.9*w,.13*h,.64*h,'#ffe8e6');light(.12*w,.44*h,.59*h,'#dadfff');
    light(.48*w,.05*h,.57*h,'#ffffff');
    if(wave<1) {
      stage.display(t,film.at(t),-1,-1);
      c.globalAlpha=1-wave;c.drawImage(world,0,0,w,h);
    }
    if(wave>0) {
      film.drawWave(t);
      c.globalAlpha=wave;c.drawImage(art,0,0,w,h);
    }
    c.globalAlpha=1;
    gradient(0,h,[[0,'#f5f7fffa'],[.21,'#f5f7fff0'],[.335,'#f5f7ff00'],
      [.66,'#f0f1ff00'],[.80,'#eef1ffe0'],[1,'#e8ecff']]);
    brand(h*(vertical?.076:.071));
    const center=w/2;
    const hero=h*(vertical?.183:wide?.134:.161);
    label(title,center,hero,poster?(wide?96:109):(vertical?79:61),poster?650:570,
      ink,'center',w*(wide?.57:.81),langId===2?-.7:1.8);
    if(sub) label(sub,center,hero+(poster?95:65),poster?38:30,440,muted,'center',w*.79,.5);
    if(poster) {
      const k=tracks.length;
      const info=local(k+' 个独立声部',k+' 個獨立聲部',k+' independent parts',k+' パート');
      const tagline=local('双耳空间音频','雙耳空間音訊','Binaural audio','バイノーラル音声');
      label(text.cover||info+'   ·   '+tagline,center,tail-35,48,560,ink,'center',w-pad*2);
    } else footer(t,poseAt(t),n);
    c.restore();
    return surface.toDataURL(poster?'image/png':'image/jpeg',.98).split(',')[1];
  };
  const {sources}=stage;
  window.filmPoses=(startFrame,length)=>Array.from({length},(_,i)=>{
    const n=Math.max(0,Math.min(count-1,startFrame+i));
    const {x,y,z,yaw,pitch}=poseAt(start+n/fps);
    return [x,y,z,yaw,pitch];
  });
  return {names,duration:film.duration,title,subtitle:sub,lang,shots:director.shots,
    sources:sources.map(({x,y,z})=>({x,y,z})),labels:tracks.map((_,i)=>film.trackLabel(i,lang))};
}
