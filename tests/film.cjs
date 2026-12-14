'use strict';
// Pure timeline tests. No WebGL, browser, audio files or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../skills/rea-song/assets/studio/director.js'),'utf8');
const plan = vm.runInNewContext(source+'\nmakeDirector');
const home = {x:0,y:5.4,z:15,yaw:0,pitch:-.24};
const sections = [[0, 'Intro'], [7.6, 'First'], [15.35, 'Second']];
const fps = 30, duration = 23;
for(const count of [2, 6, 17, 30]){
  const sources = Array.from({length:count}, (_,i)=>({
    x:(i%6-2.5)*2.1, y:1.3+Math.floor(i/6)*.55, z:2.4-Math.floor(i/6)*2.1
  }));
  const tracks = sources.map((_,i)=>({
    name:'Part '+i, values:Uint8Array.from({length:duration*fps},(_,k)=>{
      const t = k/fps;
      return i === (t<7.6 ? 0 : t<15.35 ? count-1 : 0) ? 206 : 0;
    })
  }));
  const d = plan({tracks,sections,fps,duration});
  assert.equal(d.shots[0].start,0);
  assert.equal(d.shots.at(-1).end,duration);
  assert.equal(d.shots[0].kind,'wide');
  for (const [j, shot] of d.shots.entries()) {
    if(j) assert.equal(shot.start, d.shots[j-1].end);
    assert(shot.end>shot.start);
    if(shot.focus>=0) assert.equal(shot.focus,shot.section===1?count-1:0);
  }
  for(const [start] of sections) assert(d.shots.some(shot=>shot.start===start));
  for(const ratio of [.5625,1,16/9]) {
    const pose = t=>d.pose(t,sources,home,ratio,ratio<1?75:42);
    const checkpoint=pose(10.45);
    let prev=pose(0);
    for(let k=1;k<=duration*fps;k++){
      const p=pose(k/fps);
      for(const prop of ['x','y','z','yaw','pitch']) assert(Number.isFinite(p[prop]));
      assert(Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)<.85,'camera position jumped');
      assert(Math.abs(p.yaw-prev.yaw)<.1 && Math.abs(p.pitch-prev.pitch)<.1);
      prev=p;
    }
    assert.deepEqual(pose(10.45),checkpoint);
  }
  const silence=plan({tracks:tracks.map(()=>({values:[]})),sections,fps,duration});
  assert(silence.shots.every(shot=>shot.focus===-1));
}
console.log('Director passed: section anchors, active parts, silence, continuity, aspect, seeking');
