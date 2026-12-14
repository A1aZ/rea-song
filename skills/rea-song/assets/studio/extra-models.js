// Compact pop, rhythm and vocal sculptures. All units are local to one instrument.
function extraGlyph(T,icon,root,m){
  const half=Math.PI/2, motion=[];
  function place(parent,o,x=0,y=0,z=0){
    parent.add(o);o.position.set(x,y,z);return o
  }
  const group=(p,...xyz)=>place(p,new T.Group(),...xyz);
  const mesh=(p,g,mat,...xyz)=>place(p,new T.Mesh(g,mat),...xyz);
  const bar=(p,mat,r,h,...xyz)=>mesh(p,new T.CapsuleGeometry(r,h-2*r,5,16),mat,...xyz);
  function lathe(p,mat,points,...xyz){
    return mesh(p,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),48),mat,...xyz)
  }
  function ring(p,mat,r,w,...xyz){
    return mesh(p,new T.TorusGeometry(r,w,10,48),mat,...xyz)
  }
  function disc(p,mat,r,h,...xyz){
    const a=Math.min(h*.36,r*.2);
    return lathe(p,mat,[[0,-h/2],[r-a,-h/2],[r-.22*a,-h/2+.23*a],[r,-h/2+a],
      [r,h/2-a],[r-.22*a,h/2-.23*a],[r-a,h/2],[0,h/2]],...xyz)
  }
  function solid(p,mat,shape,d,b,detail,...xyz){
    const geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:detail});
    geo.translate(0,0,b-d/2);
    return mesh(p,geo,mat,...xyz)
  }
  function tile(p,mat,w,h,d,r,...xyz){
    const b=Math.min(r*.5,d*.37),x=w/2-b,y=h/2-b,a=r-b;
    const s=new T.Shape();
    s.moveTo(x-a,-y);s.quadraticCurveTo(x,-y,x,-y+a);s.lineTo(x,y-a);
    s.quadraticCurveTo(x,y,x-a,y);s.lineTo(-x+a,y);s.quadraticCurveTo(-x,y,-x,y-a);
    s.lineTo(-x,-y+a);s.quadraticCurveTo(-x,-y,-x+a,-y);s.closePath();
    return solid(p,mat,s,d,b,4,...xyz)
  }
  if(icon==='mic'){
    const head=group(root,0,14,0);
    bar(head,m.body,17,60,0,3,0);
    // Short slots follow the front and back curves of the capsule.
    for(const sign of [-1,1]){
      for(let j=0;j<4;j++){
        const points=[],span=.70-.10*Math.abs(j-1.5);
        for(let k=-6;k<=6;k++){
          const a=k*span/6;
          points.push(new T.Vector3(17*Math.sin(a),14-6*j,sign*17*Math.cos(a)));
        }
        const path=new T.CatmullRomCurve3(points);
        mesh(head,new T.TubeGeometry(path,14,1.17,8,false),m.ink);
      }
      bar(head,m.edge,1.32,7,0,-13,sign*16.93);
    }
    const curve=new T.CurvePath(),v=(x,y)=>new T.Vector3(x,y,0);
    curve.add(new T.LineCurve3(v(-24,15),v(-24,4)));
    curve.add(new T.CubicBezierCurve3(v(-24,4),v(-24,-30),v(24,-30),v(24,4)));
    curve.add(new T.LineCurve3(v(24,4),v(24,15)));
    mesh(root,new T.TubeGeometry(curve,54,2.66,12,false),m.dark);
    for(const side of [-1,1]){
      disc(root,m.dark,4,10,side*21,14,0).rotation.z=half;
      disc(root,m.edge,2.9,2,side*26,14,0).rotation.z=half;
    }
    bar(root,m.dark,3,23,0,-33,0);
    disc(root,m.body,18,4.8,0,-44,0);
    motion.push((e,t)=>{head.rotation.x=-.10+e*.08*Math.sin(t*6)});
  }else if(['bass','acoustic','nylon'].includes(icon)){
    const bass=icon==='bass',nylon=icon==='nylon';
    const body=group(root);
    body.rotation.z=nylon?.36:bass?-.45:-.33;
    body.rotation.y=-.16;
    const outline=new T.Shape();
    if(bass){
      outline.moveTo(-4,-44);
      outline.bezierCurveTo(-34,-45,-17,-11,-21,3);
      outline.bezierCurveTo(-23,12,-16,14,-13,7);
      outline.bezierCurveTo(-7,-6,0,-9,12,1);
      outline.bezierCurveTo(18,6,23,3,19,-2);
      outline.bezierCurveTo(9,-16,28,-19,21,-34);
      outline.bezierCurveTo(18,-42,6,-44,-4,-44);
    }else{
      outline.moveTo(0,-45);
      outline.bezierCurveTo(-23,-45,-30,-29,-19,-16);
      outline.bezierCurveTo(-10,-6,-24,-2,-16,9);
      outline.bezierCurveTo(-11,17,11,17,16,9);
      outline.bezierCurveTo(24,-2,10,-6,19,-16);
      outline.bezierCurveTo(30,-29,23,-45,0,-45);
    }
    const shell=solid(body,m.body,outline,15,3.2,12);
    shell.scale.x=nylon?.91:1;
    tile(body,m.dark,8,62,5,2.5,0,16,7.6);
    tile(body,m.light,bass?10:13,18,6,3.7,0,47,7.3);
    for(let j=0;j<(bass?4:3);j++){
      const side=bass?-1:1;
      const y=42+j*(bass?3.6:5.1);
      bar(body,m.dark,1.55,5,side*6,y,7.3).rotation.z=half;
      if(!bass)bar(body,m.dark,1.55,5,-6,y,7.3).rotation.z=half;
    }
    if(bass){
      for(const y of [-12,-20])tile(body,m.ink,20,4.6,3.6,1.8,0,y,8.7);
      disc(body,m.edge,2.6,2.3,11,-30,8.2).rotation.x=half;
    }else{
      disc(body,m.ink,9,1.7,0,-13,7.4).rotation.x=half;
      ring(body,m.edge,9.5,1.12,0,-13,8.15);
    }
    tile(body,m.dark,16,4.3,4,2,0,-31,9);
    for(let j=-1;j<=1;j++){
      const wire=bar(body,m.edge,.53,73,j*2.26,5,11.1);
      motion.push((e,t)=>{wire.position.x=j*2.26+.44*Math.sin(t*21-j*1.8)*e});
    }
  }else if(icon==='keys'){
    const board=group(root);
    board.rotation.x=-.64;board.rotation.y=-.17;
    tile(board,m.body,101,55,12,6,0,0,-4);
    for(let j=0;j<7;j++){
      const key=tile(board,m.white,12.3,41,6,2.35,(j-3)*13,-3,4);
      motion.push((e,t)=>{key.rotation.x=e*.19*Math.max(0,Math.sin(7*t+2.6*j))**4});
    }
    for(const j of [-2.5,-1.5,.5,1.5,2.5])tile(board,m.ink,7.8,24,6,2,j*13,6,9.1);
    bar(board,m.edge,1.3,17,-36,22,2.1).rotation.z=half;
  }else if(icon==='drums'){
    // A kick, two suspended pads and cymbal controllers on a single rail.
    const kick=group(root,0,-14,7);
    kick.rotation.x=half-.12;
    disc(kick,m.body,25,17);
    disc(kick,m.light,21.7,2,0,9,0);
    ring(kick,m.dark,22,2.2,0,9,0).rotation.x=half;
    const center=disc(kick,m.dark,6,2,0,10,0);
    motion.push(e=>{center.position.y=10+1.5*e});
    bar(root,m.dark,2.2,78,0,4,-6).rotation.z=half;
    for(const side of [-1,1]){
      const pad=group(root,side*16,13,3);
      pad.rotation.z=-side*.13;
      disc(pad,m.body,14,9);
      disc(pad,m.light,12,1.5,0,4.5,0);
      ring(pad,m.edge,12.5,.92,0,5,0).rotation.x=half;
      bar(root,m.dark,1.85,61,side*36,-2,-6);
      const hat=disc(root,m.dark,17,3.9,side*36,27,-6);
      motion.push((e,t)=>{
        const u=e*Math.max(0,Math.cos(13*t+side*1.5));
        hat.rotation.z=-side*(.26+u*.12);pad.rotation.x=.34+u*.13;pad.position.y=13-2*u;
      });
    }
  }else if(icon==='perc'){
    // Paired shakers, with their seams at the widest point.
    for(const side of [-1,1]){
      const shaker=group(root,side*15,-8,side*4);
      bar(shaker,m.dark,4,52,0,-11,0);
      const shell=mesh(shaker,new T.SphereGeometry(1,32,24),side<0?m.body:m.light,0,22,0);
      shell.scale.set(17,23,17);
      ring(shaker,m.edge,16.9,1.1,0,22,0).rotation.x=half;
      motion.push((e,t)=>{shaker.rotation.z=-side*.37+.105*e*Math.sin(t*16+side)});
    }
  }else{
    // A suspended waveform. Each pulse is derived from the energy of this layer.
    for(let j=-3;j<=3;j++){
      const h=[77,49,32,18][Math.abs(j)];
      const p=bar(root,j===0?m.dark:Math.abs(j)%2?m.body:m.light,5.3,h,14*j,0,8*Math.cos(j));
      motion.push((e,t)=>{
        p.scale.y=1+e*(.10+.25*Math.cos(8*t+j*1.9));
        p.position.y=4*Math.sin(j*1.4)+e*4*Math.cos(5*t+j);
      });
    }
  }
  return (energy,time)=>{for(const animate of motion)animate(energy,time)}
}
