// A score in seconds, shared by the interactive player and the offline exporter.
// No playhead state: seeking, changing aspect and rendering out of order are safe.
function makeDirector({tracks, sections=[], duration, fps}) {
  if (!tracks?.length || !(duration>0) || !(fps>0)) throw Error('Missing track envelopes or clock');
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const smooth=x=>x*x*x*(x*(x*6-15)+10);
  const energy=(t,k)=>clamp((t.values?.[k]||0)/255);
  const sectionAt=t=>{
    let j=sections.length-1;
    while(j>=0 && sections[j][0]>t) --j;
    return j;
  };
  // Boundary candidates near a phrase attack are preferred to cuts in a sustain.
  function boundary(time, limit) {
    let best=-Infinity, winner=time;
    const radius=Math.min(1.05,(limit-time)*.38);
    const step=Math.max(1,Math.round(fps/20));
    for(let k=Math.ceil((time-radius)*fps); k<=(time+radius)*fps; k+=step) {
      let lift=0, strongest=0;
      for(const t of tracks) {
        const rise=Math.max(0,energy(t,k+step)-energy(t,k-step*3));
        lift+=rise; strongest=Math.max(strongest,rise);
      }
      const score=lift/Math.sqrt(tracks.length)+strongest*.6-.41*((k/fps-time)/radius)**2;
      if(score>best) {winner=k/fps; best=score;}
    }
    return winner;
  }
  const shots=[], last=tracks.map(()=>-Infinity);
  const bed=tracks.map(t=>{
    let sum=0;
    const n=t.values?.length||0;
    for(let k=0;k<n;k++) sum+=energy(t,k)**2;
    return Math.sqrt(sum/Math.max(n,1));
  });
  let lastWide=0;
  function add(start,end) {
    const n=shots.length;
    let focus=-1, power=0, top=0;
    // Measure sustained activity and a new entrance relative to the preceding bar.
    for (const [i,t] of tracks.entries()) {
      const a=Math.floor(start*fps), b=Math.ceil(end*fps), p=Math.max(0,a-Math.ceil(fps*1.6));
      let sum=0,peak=0,prev=0,active=0;
      for(let k=p;k<a;k++) prev+=energy(t,k);
      for(let k=a;k<b;k++) {
        const x=energy(t,k);
        peak=Math.max(x,peak); sum+=x*x;
        if(x>.12) active++;
      }
      const mean=Math.sqrt(sum/(b-a)), onset=Math.max(0,mean-prev/Math.max(1,a-p));
      const presence=.52*mean+.26*peak+.22*active/(b-a);
      // Give real new entries priority over beds that play through the entire song.
      const recent=[0,.27,.54,.72,.85,.93][n-last[i]]??1;
      const vocal=t.role==='vocal'||t.icon==='mic';
      const entrance=vocal ? 1+.26*onset : 1;
      const score=(presence+.45*onset)*recent*entrance*clamp(1.3-.68*bed[i],.76,1.18);
      if(score>top && peak>.08) {focus=i;top=score;power=presence;}
    }
    const establishing=!n && duration>=6;
    const chapter=sectionAt(start)!==sectionAt(start-.001);
    const panorama=n-lastWide>=5 && !chapter;
    if(establishing || panorama) focus=-1;
    if(focus>=0) last[focus]=n;
    else lastWide=n;
    const kind=focus<0?'wide':(n%3===2?'arc':'close');
    shots.push({start,end,focus,kind,section:sectionAt(start),power});
  }
  const anchors=[0];
  for (const [at] of sections) {
    if (at-anchors.at(-1)>=1.8 && duration-at>=1.8) anchors.push(at);
  }
  anchors.push(duration);
  for (let j=1;j<anchors.length;j++) {
    const end=anchors[j];
    let start=anchors[j-1];
    while(end-start>6.1) {
      const goal=shots.length ? Math.min(4.6,(end-start)/2) : 2.95;
      const cut=clamp(boundary(start+goal,end),start+2.4,end-2.3);
      add(start,cut); start=cut;
    }
    add(start,end);
  }
  function pose(time,sources,home,aspect=1.6,fov=38) {
    const t=clamp(time,0,duration);
    let lo=0,hi=shots.length-1;
    while(lo<hi) {
      const mid=(lo+hi)>>1;
      if(t<shots[mid].end) hi=mid;
      else lo=mid+1;
    }
    function frame(j) {
      const {start,end,focus,kind}=shots[j];
      const u=clamp((t-start)/(end-start),-.4,1.4);
      const side=j%2 ? 1 : -1;
      if(kind==='wide' || !sources[focus]) {
        const orbit=j?side*(u-.5)*.36:-.11*u;
        const dolly=j?.935+.065*u:1-.092*u;
        return {x:home.x+home.z*dolly*Math.sin(orbit), y:home.y*(j?1.10-.09*u:1-.075*u),
          z:home.z*dolly*Math.cos(orbit),yaw:home.yaw-orbit*.92,pitch:home.pitch-(j?.03:0)};
      }
      const subject=sources[focus], arc=kind==='arc';
      const angle=clamp(-subject.x*.053+side*(u-.5)*(arc?.55:.25),-.63,.63);
      const size=clamp(.385/Math.tan(fov*Math.PI/360),.6,1.23);
      const dist=(arc?5.72:4.27)*size*(1.10-.15*u);
      const lift=(subject.z<-.5?.51:.34)+(aspect<.86?.13:0);
      const height=Math.max(1.22,dist*lift);
      const bias=clamp(aspect,.7,1.8)*.035*side;
      return {x:subject.x+dist*Math.sin(angle),y:subject.y+height,z:subject.z+dist*Math.cos(angle),
        yaw:-angle+bias,pitch:-Math.atan2(height+.05,dist)};
    }
    const shot=shots[lo];
    let p=frame(lo);
    // A single eased move straddles the phrase boundary. Lift the lens above the
    // intervening desks, without intersecting the steady part of adjacent shots.
    function transition(j) {
      const before=shots[j-1],after=shots[j],cut=after.start;
      const half=Math.min(1.52,(before.end-before.start)*.43,(after.end-after.start)*.43);
      if(t<cut-half || t>cut+half) return;
      const weight=smooth((t-cut+half)/(2*half)), a=frame(j-1), b=frame(j);
      const travel=Math.hypot(a.x-b.x,a.z-b.z);
      const rise=Math.min(1.14,travel*.09)*4*weight*(1-weight);
      for(const key of ['x','y','z','pitch','yaw']) p[key]=a[key]+(b[key]-a[key])*weight;
      p.y+=rise; p.pitch-=rise*.107;
    }
    if(lo) transition(lo);
    if(lo+1<shots.length) transition(lo+1);
    return {...p,focus:shot.focus,kind:shot.kind,section:sectionAt(t)};
  }
  return {pose,shots};
}
