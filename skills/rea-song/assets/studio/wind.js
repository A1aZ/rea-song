// Graphic winds. Y is up, with the sound holes on the audience (+Z) side.
function windGlyph(T,icon,root,m){
  const half=Math.PI/2, full=4*half, body=new T.Group(), motions=[];
  root.add(body);
  function place(parent,part,x=0,y=0,z=0) {
    part.position.set(x,y,z);parent.add(part);return part;
  }
  function part(parent,geometry,finish,x,y,z) {
    return place(parent,new T.Mesh(geometry,finish),x,y,z);
  }
  function turned(parent,profile,finish,x=0,y=0,z=0) {
    const points=profile.map(([r,h])=>new T.Vector2(r,h));
    return part(parent,new T.LatheGeometry(points,40),finish,x,y,z);
  }
  function stroke(parent,finish,r,height,x,y,z) {
    return part(parent,new T.CapsuleGeometry(r,height-2*r,5,16),finish,x,y,z);
  }
  function tube(parent,finish,r,knots,segments=40) {
    const line=new T.CatmullRomCurve3(knots.map(v=>new T.Vector3(...v)));
    return part(parent,new T.TubeGeometry(line,segments,r,16,false),finish);
  }
  function edge(parent,r,thickness,finish,height) {
    const o=part(parent,new T.TorusGeometry(r,thickness,10,48),finish,0,height,0);
    o.rotation.x=half;return o;
  }
  // A single uninterrupted tangent from the bore to the flared mouth.
  // Reversing the lining profile gives it inward-facing normals.
  function flare(parent,len,bore,rim,lip) {
    const outer=[],lining=[];
    for(let j=0;j<=22;j++){
      const t=j/22;
      const y=len*(1.35*t-.35*t*t), r=bore+(rim-bore)*t*t*t;
      outer.push([r,y]);lining.push([r-lip*1.55,y]);
    }
    turned(parent,outer,m.body);
    lining.unshift([0,0]);
    turned(parent,lining.reverse(),m.dark);
    const ring=edge(parent,rim-lip*.75,lip,m.edge,len);
    motions.push(e=>{ring.position.y=len+e*.43});
  }
  function pearls(parent,x,r,n,y,spacing,size){
    for(let j=0;j<n;j++){
      const disk=part(parent,new T.SphereGeometry(size,20,12),m.white,x,y-j*spacing,r-.04);
      disk.scale.z=.37;
      motions.push((e,t)=>{disk.position.z=r-.04+e*(.49+.44*Math.sin(t*11-j*2.4))});
    }
  }
  if(reedIcons.includes(icon)){
    body.rotation.z=[-.97,-.31,.25,.39][reedIcons.indexOf(icon)];
    if(icon==='flute'){
      // A single flute tube, its head marked with a rounded asymmetric band.
      turned(body,[[0,-56],[5.1,-56],[6,-55.6],[6.35,-54.8],[6.35,49],[5.8,50],[0,50]],m.body);
      stroke(body,m.light,7.7,19,0,48,0);
      edge(body,6.45,.79,m.dark,39.3);
      edge(body,6.05,.84,m.edge,-53.8);
      pearls(body,0,6.35,5,25,12.2,2.87);
    } else if(icon==='oboe'||icon==='clarinet'){
      const oboe=icon==='oboe', bore=oboe?5.7:7.8;
      const lo=oboe?-24:-21,hi=oboe?29:33;
      const bell=place(body,new T.Group(),0,lo);
      bell.rotation.x=Math.PI+.145;
      flare(bell,oboe?21:24,bore,oboe?11.8:18,oboe?.84:1.18);
      turned(body,[[bore,lo-1.3],[bore,lo+1],[oboe?4.7:7.8,hi-3],[oboe?4.5:7.5,hi-1],[oboe?3.4:6.7,hi],[0,hi]],m.body);
      if(oboe){
        stroke(body,m.ink,2.1,24,0,38,0);
        stroke(body,m.dark,3.3,10,0,30.3,0);
        edge(body,5.22,.71,m.edge,-17.6);
        pearls(body,0,5.2,4,18,10.5,2.58);
      } else {
        const tip=turned(body,[[0,30],[6.5,30],[6.5,37],[3.2,47],[2.4,48],[0,48]],m.ink);
        tip.scale.z=.74;
        edge(body,7.35,.91,m.edge,31);
        edge(body,7.83,.72,m.light,-17);
        pearls(body,0,bore,4,19,10.7,2.84);
      }
    } else {
      // The folded bassoon bore and its curved crook keep their depth in profile.
      tube(body,m.dark,6.6,[[-10,-20,1],[-10,-33,1],[-7.2,-40,.7],[0,-43,0],[7.1,-40,-.7],[10,-33,-1],[10,-20,-1]]);
      stroke(body,m.body,8.15,83,10,5,-1);
      stroke(body,m.body,7.1,56,-10,-6,1);
      edge(body,8,.91,m.edge,39.1).position.set(10,39.1,-1);
      tube(body,m.ink,1.62,[[-10,19,1],[-10,29,1.5],[-13,34,3],[-21.5,36.7,4],[-26,39,4.5]]);
      const tip=stroke(body,m.dark,2.17,9,-27.5,40.5,4.5);
      tip.rotation.z=.97;
      pearls(body,-10,8.1,3,9,11.9,2.67);
    }
    // Two independent air strokes, following the envelope of this part only.
    for(const side of [-1,1]){
      const distance=(icon==='bassoon'?26:icon==='flute'?14:16)+(side>0?1.8:0);
      const s=stroke(body,side>0?m.dark:m.edge,1.18,side===1?22:30,side*distance,side*6.4,0);
      motions.push((e,t)=>{
        s.scale.y=1+e*.32;
        s.position.x=side*(distance+e*3.8);
        s.position.y=side*6.4+e*2.55*Math.sin(t*6+side);
      });
    }
  } else if(icon==='tuba'){
    // A wide, upright bell and a low return bend in a second plane.
    body.rotation.z=-.11;
    const bell=place(body,new T.Group(),14,10,-3);
    bell.rotation.x=.19;bell.rotation.z=-.12;
    flare(bell,33,7.6,26.6,1.3);
    tube(body,m.body,7.6,[[14,11,-3],[14,-20,-3],[12,-30,-2],[5,-37,0],
      [-5,-39,0],[-16,-36,0],[-23,-28,1],[-24,-15,2],[-24,8,2],
      [-20,16,2],[-12,18,2],[-5,14,2],[-3,6,2],[-3,-7,2]],74);
    tube(body,m.dark,3.1,[[-12,8,10],[-12,-12,10],[-9,-19,10],[-1,-20,10],
      [5,-15,10],[6,2,10],[1,5,10],[-30,5,11],[-35,13,11],[-37,26,11]]);
    stroke(body,m.ink,4.2,10,-37,27,11);
    for(let j=-1;j<=1;j++){
      const valve=stroke(body,m.light,2.45,22,-5+j*8,-2,14);
      motions.push((e,t)=>{valve.position.y=-2-e*(2+1.6*Math.cos(t*8+j*2.1))});
    }
  } else {
    // Local X points towards the horn mouth. Rotate the entire assembly in
    // depth so the opening is readable from the audience as well as above.
    const horn=icon==='horn',slide=icon==='trombone';
    body.rotation.order='ZXY';
    body.rotation.z=horn?.085:slide?-.16:.22;
    body.rotation.y=slide?-Math.PI+.36:-.36;
    const bell=place(body,new T.Group());
    if(horn){
      const coil=[];
      for(let j=0;j<=72;j++){
        const u=j/72, a=half+(1-u)*full*1.75, r=7+21*u;
        coil.push([-14+r*Math.cos(a),-8+r*Math.sin(a),-5+u*9]);
      }
      coil.push([-6,21.1,4],[.7,23.15,4]);
      tube(body,m.body,4.75,coil,136);
      tube(body,m.dark,2.44,[[-44,12,7],[-33,12.5,7],[-17,9,7],[-10,3,6],[-6,-6,3],[-7,-8,-5]]);
      const mouth=stroke(body,m.ink,3.5,9,-44,12,7);
      mouth.rotation.z=half;
      bell.position.set(-.5,22.8,4);bell.rotation.z=-half+.307;
      flare(bell,38,4.8,22.5,1.28);
    } else {
      bell.position.set(slide?8:6,5,0);bell.rotation.z=-half;
      flare(bell,slide?36:39,slide?4.75:5.1,slide?20.5:24,1.31);
      const bore=stroke(body,m.body,slide?4.6:5.05,slide?55:60,slide?-13:-17.3,5,0);
      bore.rotation.z=half;
      if(slide){
        const loop=place(body,new T.Group(),0,0,0);
        tube(loop,m.dark,3.24,[[-17,5,0],[-35,5,0],[-44,2.9,0],[-48,-5,0],[-44,-13,0],[-35,-15,0],[-16,-15,0]]);
        tube(body,m.body,3.66,[[-28,-15,0],[0,-15,0],[10,-13,0],[13,-6,0],[10,3,0]]);
        stroke(loop,m.light,2.5,27,-30,-5,1);
        stroke(body,m.dark,2.8,31,-7,-5,2);
        motions.push(e=>{loop.position.x=-6.5*e});
      }else{
        const mouth=stroke(body,m.ink,3.5,10,-46,5,0);
        mouth.rotation.z=half;
        tube(body,m.dark,3,[[2,4,-1],[6,-6,-1],[2,-15,-1],[-12,-16,-1],[-24,-16,-1],[-32,-12,-1],[-32,-3,-1],[-27,4,-1]]);
        for(let j=0;j<3;j++){
          const piston=stroke(body,m.dark,3.15,31,-22+j*10,5,4.2);
          motions.push((e,t)=>{piston.position.y=5-e*(2.25+1.7*Math.cos(t*10+j*2.1))});
        }
      }
    }
  }
  return (energy,time)=>{for(const move of motions)move(energy,time)};
}
