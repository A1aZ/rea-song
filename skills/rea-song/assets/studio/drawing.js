// Instrument, low/mid/high finishes and ribbon palette. Track order is arbitrary.
const glyphStyles={
 violin1:   ['bow','#35468b','#6c84e1','#b0d7ff',3],
 violin2:   ['bow','#48499b','#8a96ef','#b6cfff',3],
 viola:     ['bow','#5350ab','#9485e7','#dfc8ff',3],
 cello:     ['bow','#4d54ac','#7b8fe8','#bfceff',3],
 contrabass:['bow','#384886','#6d80d0','#bccfff',3],
 flute:     ['wind','#156594','#55acce','#a9e5f6',2],
 oboe:      ['wind','#236192','#5ea7de','#aceaff',2],
 clarinet:  ['wind','#295d98','#699bcb','#a7ddf5',2],
 bassoon:   ['wind','#1c6191','#64abcf','#a7e5f3',2],
 horn:      ['wind','#995d58','#d98d76','#ffd2ae',1],
 trumpet:   ['wind','#ad5c5c','#ea9f7a','#ffd9ad',1],
 trombone:  ['wind','#a25550','#e19878','#ffd6b2',1],
 tuba:      ['wind','#944446','#de8560','#ffc2a3',1],
 timpani:   ['drum','#56457e','#9b85cc','#dec3f9',0],
 triangle:  ['drum','#595193','#827ec3','#c8c1fe',0],
 crash:     ['drum','#7b5289','#be8abb','#f5caeb',0],
 bassdrum:  ['drum','#7d528e','#ae8ad3','#f2d0ff',0],
 snare:     ['drum','#765784','#ac8aba','#efcdef',0],
 hihat:     ['drum','#70479f','#a786d8','#dec6ff',0],
 mic:       ['other','#904271','#df709f','#ffd7db',0],
 bass:      ['other','#1f568e','#429cc2','#a8e6ff',2],
 acoustic:  ['other','#94564c','#e68f75','#ffe0ae',1],
 nylon:     ['other','#945783','#ca88a7','#ffd2df',0],
 keys:      ['other','#3b4877','#7280b5','#bce0fd',3],
 drums:     ['other','#754e98','#a286d3','#f3c9ff',0],
 perc:      ['other','#7d4a92','#c581c6','#ffd4eb',0],
 layer:     ['other','#296e86','#49bdc6','#c4f7ec',2]
};
const bowedIcons=['violin1','violin2','viola','cello','contrabass'];
const reedIcons=['flute','oboe','clarinet','bassoon'];
const partIcons=parts.map(({icon})=>icon==='violin'?'violin1':Object.hasOwn(glyphStyles,icon)?icon:'layer');
const tones=partIcons.map((icon,i)=>{
 const n=partIcons.slice(0,i).filter(v=>v===icon).length;
 const colors=glyphStyles[icon].slice(1,4);
 if(!n)return colors;
 // Slightly different tint for each desk sharing the same instrument.
 const phase=n*2.4;
 return colors.map(c=>c.replace(/[a-f0-9]{2}/gi,(p,j)=>
   Math.max(0,Math.min(255,parseInt(p,16)+Math.round(Math.cos(phase+j)*16))).toString(16).padStart(2,'0')));
});
function setupLayout(){
 const top=document.querySelector('hgroup').getBoundingClientRect().bottom;
 const foot=document.querySelector('footer').getBoundingClientRect().top;
 // On phones the help strip sits just above the transport bar.
 const help=document.querySelector('#coach')?.getBoundingClientRect();
 const bottom=!style&&help?.top>(top+foot)/2?min(foot,help.top-5):foot;
 const space=max(1,bottom-top);
 const count=parts.length, band=min(width*.95,space*3.4);
 const order=parts.map(({x,z},i)=>({i,x:x??.5,z:z??.5})).sort((a,b)=>a.z-b.z||a.x-b.x);
 // Preserve the stage rows when there is room. Reflow dense rows on portrait displays.
 let rows=[];
 for(const q of order){
   const row=rows[rows.length-1];
   if(!row||q.z-row[0].z>.072)rows.push([q]);else row.push(q);
 }
 const target=max(1,Math.round(Math.sqrt(count*space/(band*1.22))));
 const maxRows=max(target+1,min(target+2,Math.floor(space/(mobile?76:95))));
 if(rows.length>maxRows||rows.some(row=>row.length>Math.ceil(count/target)+1)){
   rows=[];
   for(let j=0;j<target;j++){
     const row=order.slice(Math.round(count*j/target),Math.round(count*(j+1)/target));
     if(row.length)rows.push(row);
   }
 }
 const heightStep=space/rows.length,cols=max(...rows.map(r=>r.length));
 const caption=min(heightStep*.25,mobile?23:29);
 const unit=min(heightStep-caption,band/cols*.84,space*.49);
 layout=[];
 rows.forEach((row,j)=>{
   const depth=rows.length===1?.5:j/(rows.length-1);
   const step=min(band/row.length,unit*(mobile?1.65:2.8))*(.85+.15*depth);
   row.sort((a,b)=>a.x-b.x).forEach(({i},k)=>{
     const u=k-(row.length-1)*.5,arc=(2*u/row.length)**2;
     const y=top+heightStep*(j+.50+(.5-depth)*arc*.14)-caption*.45;
     layout.push({i,x:width*.5+u*step,y,z:unit*(.76+.24*depth),depth});
   })
 });
 if(style)flowLayout(top,space);
}
function ramp(tone,x1=-30,y1=-47,x2=20,y2=50){
 const g=ctx.createLinearGradient(x1,y1,x2,y2);
 g.addColorStop(0,tone[2]);g.addColorStop(.54,tone[1]);g.addColorStop(1,tone[0]);return g
}
const shapes=new Map();
function form(d,paint,alpha=1,stroke=0){
 const p=typeof d==='string'?(shapes.get(d)||shapes.set(d,new Path2D(d)).get(d)):d;
 ctx.save();ctx.globalAlpha*=alpha;
 if(stroke){ctx.strokeStyle=paint;ctx.lineWidth=stroke;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(p)}
 else{ctx.fillStyle=paint;ctx.fill(p)}
 ctx.restore()
}
function oval(x,y,w,h,rot,paint,alpha=1){
 const p=new Path2D();p.ellipse(x,y,w,h,rot,0,tau);form(p,paint,alpha)
}
function rect(x,y,w,h,r,paint,alpha=1){
 const p=new Path2D();p.roundRect(x,y,w,h,r);form(p,paint,alpha)
}
function group(x,y,rot,s,fn){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s);fn();ctx.restore()
}
function ribbon(x,y,rot,w,h,c,a){
 group(x,y,rot,1,()=>rect(-w*.5,-h*.5,w,h,w/2,c,a))
}
function mark(i,v,t){
 const icon=partIcons[i];
 const palette=tones[i], [dark,mid,light]=palette,g=ramp(palette),k=ramp(palette,34,-10,-31,22);
 if(glyphStyles[icon][0]==='other')return extraMark(icon,v,t,dark,mid,light,g,k);
 if(icon==='tuba'){
   form('M-20 -10V17C-20 47 19 47 19 17V-14',g,1,13);
   form('M13 -6Q13 -23 -4 -35H43Q25 -22 25 -6Z',g);
   oval(19,-35,24,6,0,k);
   form('M-33 -22V-8H9V10C9 24 -8 24 -8 10V-13',dark,.91,5);
   for(let j=-1;j<=1;j++)rect(j*7-7,-14+v*2,4,16,2,light);
 }else if(icon==='hihat'){
   rect(-2,-42,4,82,2,dark);oval(0,38,14,3,0,dark);
   oval(0,2,42,8,0,k);
   oval(0,-14+8*v,42,9,0,g);oval(0,-21+8*v,8,4,0,k);
 }else if(bowedIcons.includes(icon)){
  const i=bowedIcons.indexOf(icon);
  // One continuous bowed waist, suspended strings and a single broad crossing gesture.
  group(0,0,[.35,.31,.1,-.18,-.23][i],i===4?1:.98,()=>{
   const widen=[.93,.84,.99,1.07,1.12][i];
   ctx.scale(widen,1);
   const tint=ramp(palette,-18,3,8,45);
   const len=[29,25,31,30,31][i];
   // The bow is the only complete line crossing the paired resonators.
   oval(0,14,len,26,0,tint,.82);
   oval(0,-11,len*.737,21,0,k,.87);
   const overlap=new Path2D();overlap.ellipse(0,-11,len*.737,21,0,0,tau);
   ctx.save();ctx.clip(overlap);oval(0,14,len,26,0,tint,.72);ctx.restore();
   form('M-2 -48V25',dark,.85,2.15);
   form('M2 -48V25',dark,.73,2.15);
   form('M0 -48V-34',dark,.99,4.9);
   if(i>=3)form('M0 37V47',dark,.85,1.6);
   const dy=-3+6*v;
   ribbon(0,dy,i<3?-1.33:1.27,2.6,92+v*6,dark,.9);
   ribbon(0,dy+2.4,i<3?-1.33:1.27,1.15,86+v*5,'#ffffff',.9)
  })
 } else if(reedIcons.includes(icon)){
  group(0,0,[.90,.32,-.25,-.39][reedIcons.indexOf(icon)],1,()=>{
   const wide=icon==='flute'?10:13;
   if(icon==='bassoon'){rect(-16,-12,14,48,7,k);rect(0,-39,16,75,8,g);form('M-9 28Q-7 46 8 29',dark,.83,12);form('M-9 -6V-35Q-9 -42 -19 -42',dark,.88,4)}
   else{
    rect(-wide/2,-39,wide,79,wide/2,g);
    if(icon!=='flute'){form('M-6 16Q-6 30 -16 38Q0 46 16 38Q6 30 6 16Z',k);rect(-3,-46,6,17,3,dark,.9)}
    if(icon==='flute')rect(-8,-41,16,16,8,light,.8);
    for(let j=0;j<(icon==='flute'?5:4);j++)oval(0,-17+j*10,2.45,2.45,0,'#fff',.97);
   }
   const m=8+v*6;
   for(let q=0;q<2;q++)ribbon((q?1:-1)*(m+5),-5+q*8,0,1.8,22+q*5+v*9,mid,.52+v*.29)
  })
 } else if(icon==='horn'){
    const a=new Path2D();a.arc(-7,7,24,-1.35,3.85);
    form(a,g,1,7.5);
    const b=new Path2D();b.arc(-7,7,10,-1.65,3.93);form(b,k,.93,4.5);
    form('M-35 -8Q-16 -19 9 -6Q15 -19 31 -33Q34 -7 47 4Q25 0 9 5Q-22 -8 -30 0Z',k,.96);
    oval(39,-15,6.5,21,-.4,g);
 } else if(icon==='trumpet'||icon==='trombone'){
   group(0,0,icon==='trumpet'?-.22:.18,icon==='trumpet'?1:-1,()=>{
    if(icon==='trombone')ctx.scale(1,-1);
    form('M-43 -4H0C19 -6 23 -18 38 -25Q33 0 38 25C23 18 19 6 0 4H-43Z',g);
    oval(38,0,6.5,25,0,k);
    if(icon==='trumpet'){for(let j=-1;j<2;j++)rect(-13+j*10,-16,6,30+j*3,3,k);
      form('M-23 2C-36 2 -36 20 -20 20H-5Q2 20 4 8',dark,.75,5)}
    else{form('M-22 0H-33Q-49 0 -49 9T-35 18H8Q19 18 10 4',k,1,6);
    rect(-23,-8,5,32,2.5,dark,.95)}
   })
 } else if(icon==='triangle'){
    form('M6 -33L40 28Q42 33 36 33H-36Q-42 33 -40 28L-6 -33',g,1,9);
    ribbon(18,4,.84,5,53,dark,.96)
 } else if(icon==='timpani'||icon==='snare'){
   const timp=icon==='timpani';
   form(timp?'M-39 -8C-39 46 39 46 39 -8Z':'M-36 -10L-36 21C-36 37 36 37 36 21L36 -10Z',g);
   oval(0,-9,timp?39:36,11,0,k);
   oval(0,-10,timp?34:31,7,0,light,.7);
   ribbon(-15,-25-v*4,-.84,4.5,40,dark,.89);ribbon(15,-25-v*3,.84,4.5,40,dark,.89);
   if(!timp)form('M-26 4l12 19L0 7L14 23L26 4','#fff',.78,3);
 } else if(icon==='crash'){
    for(let j of [-1,1])group(0,j*(9+v*5),j*.25,1,()=>{
      oval(0,0,40,8,0,j===1?g:k);oval(0,j*4,11,9,0,j===1?k:g,.82)
    })
 } else {
    oval(3,0,35,35,0,g);oval(-4,0,32,35,0,k);oval(-5,0,25,27,0,light,.72);
    ribbon(-18,13,.75,5,50,dark);oval(-3,-4,7,7,0,dark);
 }
}
function shadow(x,y,w,h,c,a){
 ctx.save();ctx.translate(x,y);ctx.scale(w,h);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c);g.addColorStop(.53,c+'61');g.addColorStop(1,c+'00');
 ctx.globalAlpha*=a;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function bands(){
 const foot=document.querySelector('footer').getBoundingClientRect().top;
 const top=document.querySelector('hgroup').getBoundingClientRect().bottom;
 for(let n=0;n<3;n++){
  const y=top+(foot-top)*[.303,.625,1.01][n];
  const rx=width*[.39,.53,.67][n],ry=(foot-top)*[.18,.27,.33][n];
  const p=new Path2D();p.ellipse(width/2,y,rx,ry,0,Math.PI,tau);
  form(p,'#fff',.57,1.4)
 }
}
function glyphs(t,levels){
 bands();
 for(const obj of layout){
   const {x,y,z,i}=obj, v=levels[i],active=focus>=0?focus:over;
   const lit=active===i, local=t*.72+i, bump=lit?.09:0;
   const scale=z*(.955+bump+v*.075);
   const lift=reduced?0:z*.026*v;
   ctx.save();ctx.globalAlpha=active>=0&&!lit?.30:1;
   shadow(x,y+z*.54,z*.59,z*.133,tones[i][0],.135);
   group(x,y-lift,0,scale*.01,()=>mark(i,v,local));
   ctx.restore();
 }
}
// Translucent harmonic surfaces. Geometry follows the envelope of one part at a time.
function flowLayout(top,space){
 const W=width*(mobile?1:.93),H=min(space*(mobile?.95:1),width*.80),cy=top+space*.55;
 const count=layout.length;
 layout=layout.map(({i,x},j)=>{
   const depth=count===1?.5:j/(count-1);
   const u=cap(.11,(x-width/2)/W+.5+.024*Math.sin(j*2.4),.89);
   const z=W*cap(.16,.70/Math.sqrt(count)+.09*depth,.36);
   return {i,x:width/2+(u-.5)*W,y:cy+(depth-.5)*H*.23,z,amp:H*(.36+.13*depth),cy,H,W,depth}
 });
}
function ribbonPt(u,d,l,id,t,v,item){
 const {W,H,cy,x}=item;
 const c=(x-width/2)/W+.5;
 const dx=(u-c)*6.25;
 const w=Math.exp(-dx*dx);
 const rate=t*.37;
 const wide=Math.sin(Math.PI*u);
 const base=1.025*wide;
 const sweep=Math.sin(4.15*u-1.32+d*1.53+.18*Math.sin(rate))*tau;
 const q=(u-.5)*tau;
 const wave=Math.sin(q*1.64-1.05-d*3+rate*.61)*.084+Math.sin(q*1.12+.14+rate*.27+d*3)*.082;
 const layer=Math.cos(q*1.6+.45+rate*.68+d*3.4);
 const local=(.064+.154*v)*w;
 const y=(d-.418)*.46+wave+.05*Math.cos(sweep*.67+q)+l*.112*layer -local*(.765+l*.28+Math.sin(t*.44+id)*.13);
 return [width/2+W*(u-.5),cy+H*.394*Math.tanh((base*y+.026*Math.cos(q*1.66+rate*.6))/.417)];
}
function waves(t,levels){
 const active=focus>=0?focus:over;
 const N=cap(8,Math.round((mobile?50:68)/Math.sqrt(layout.length)),24),steps=mobile?92:156;
 const palettes=[
 ['#91cdfa','#7a92ef','#a16cfa','#f89acc','#ffcd9e','#fac4bc','#c6cfff'],
 ['#92e8ff','#73bdf1','#73baf3','#9d78e4','#ee89ab','#f2b494','#f9c7da'],
 ['#89ecf7','#41b4eb','#6099ff','#74b9ff','#b18af2','#ada1ec','#88e2ee'],
 ['#798dfb','#545cf4','#6c60e9','#9272fc','#bf7bfc','#f399db','#9a86f8']
 ];
 for(const item of layout){
  const {x,y,i,z,amp,cy,H,W,depth}=item;
  const lit=active===i,v=levels[i],a=active>=0&&!lit?.11:cap(.77,Math.sqrt(16/layout.length),1.4);
  const colors=palettes[glyphStyles[partIcons[i]][4]];
  const dye=ctx.createLinearGradient((width-W)/2,0,(width+W)/2,0);
  for(let j=0;j<7;j++)dye.addColorStop(j/6,colors[j]+(j===0||j===6?'00':'ff'));
  const tint=ctx.createLinearGradient(x-z*.78,0,x+z*.78,0);
  const spot=colors[cap(1,Math.round(x/width*6),5)];
  tint.addColorStop(0,spot+'00');tint.addColorStop(.5,spot);tint.addColorStop(1,spot+'00');
  const center=ribbonPt((x-width/2)/W+.5,depth,0,i,t,v,item);
  item.y=center[1];item.tipY=item.y;
  shadow(x,item.y,z*.81,amp*.345,spot,a*(.10+.21*v));
  ctx.save();
  ctx.beginPath();
  for(const l of [-1,1])for(let j=0;j<=steps;j++){
    const [px,py]=ribbonPt(l<0?j/steps:1-j/steps,depth,l,i,t,v,item);
    if(j===0&&l<0)ctx.moveTo(px,py);else ctx.lineTo(px,py)
  }
  ctx.closePath();ctx.globalAlpha=a*(.075+.105*v);ctx.fillStyle=dye;ctx.fill();
  for(let k=0;k<=N;k++){
    const l=k/N*2-1;
    ctx.beginPath();
    for(let j=0;j<=steps;j++){
      const [px,py]=ribbonPt(j/steps,depth,l,i,t,v,item);
      if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=dye;
    ctx.lineWidth=cap(.6,width*.00079,1.65)*(k===0||k===N?1.4:1);
    ctx.globalAlpha=a*(.12+.215*v)*(lit?2:1);
    ctx.stroke();
    if(k===0||k===N||k%3===0){
      ctx.lineWidth*=1.5;ctx.strokeStyle=tint;ctx.globalAlpha=a*(.18+.29*v);ctx.stroke()
    }
    if(k===N){
      ctx.lineWidth=.95;ctx.strokeStyle='#fff';ctx.globalAlpha=a*.59;ctx.stroke()
    }
  }
  ctx.restore();
 }
}

// Flat counterparts use the same silhouettes, colour and per-part envelope.
function extraMark(icon,v,t,dark,mid,light,g,k){
 if(icon==='mic'){
   rect(-17,-45,34,59,17,g);
   for(let j=0;j<4;j++)rect(-9,-30+j*6,18,2.6,1.3,dark,.91);
   form('M-24 -15V0C-24 33 24 33 24 0V-15M0 25V41M-16 42H16',dark,.92,5);
   rect(-1.5,0,3,6,1.5,'#fff');
 }else if(icon==='layer'){
   for(let j=-3;j<=3;j++){
     const h=[74,50,32,18][Math.abs(j)]*(1+v*(.1+.27*Math.cos(9*t+j*1.9)));
     rect(j*13-5.1,-h/2+4*Math.sin(j*1.4),10.2,h,5.1,j===0?dark:j%2?g:k);
   }
 }else if(icon==='bass'||icon==='acoustic'||icon==='nylon'){
   const bass=icon==='bass';
   group(0,0,bass?.45:icon==='nylon'?-.36:.33,.98,()=>{
     if(bass)form('M-18 -9Q-13 7 12 -3C34 -15 11 11 19 19C44 55 -34 56 -22 22C-17 9 -30 -17 -18 -9Z',g);
     else {oval(0,25,25,21,0,g);oval(0,3,20,19,0,k);oval(0,11,9,9,0,dark)}
     rect(-4,-43,8,48,4,dark);rect(-6,-53,12,17,4,mid);
     if(bass)for(const y of [11,19])rect(-10,y,20,4,2,dark);
     rect(-8,29,16,4,2,dark);
     for(let j=-1;j<=1;j++)rect(j*2.3-.53+v*.4*Math.sin(j+t*14),-39,1.05,70,.5,'#fff',.86);
   });
 }else if(icon==='keys'){
   group(0,0,-.12,1,()=>{
     rect(-49,-26,98,56,7,g);
     for(let j=-3;j<=3;j++)rect(j*12.8-6,-15,12,39-v*4*Math.max(0,Math.cos(t*7+j*3)),2,'#fff',.91);
     for(const j of [-2.5,-1.5,.5,1.5,2.5])rect(j*12.8-3.7,-15,7.4,24,2,dark);
   });
 }else if(icon==='drums'){
   for(const s of [-1,1]){
     rect(s*34-1.5,-25,3,53,1.5,dark);
     oval(s*34,-25,16,4,s*(.25+.09*v),k);
     rect(s*15-13,-18,26,14,4,k);
     oval(s*15,-18,13,5,0,g);
   }
   oval(0,14,24,24,0,g);oval(0,14,19,19,0,light);oval(0,14,6+v*2,6+v*2,0,dark)
 }else{
   for(const s of [-1,1])group(s*15,5,s*.37+.11*v*Math.sin(t*17+s),1,()=>{
     rect(-4,-9,8,49,4,dark);oval(0,-20,17,23,0,s<0?g:k);rect(-17,-21,34,2,1,'#fff',.83)
   });
 }
}
