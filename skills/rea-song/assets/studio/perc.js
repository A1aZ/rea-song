// Percussion. Lathed profiles include both faces and a soft bevel on the outside edge.
function percGlyph(T,icon,root,m) {
  const pi=Math.PI;
  function ready(drive){
    drive(0,0);
    return drive;
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();
    parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const o=new T.Mesh(geo,mat);
    parent.add(o);o.position.set(x,y,z);return o;
  }
  function lathe(parent,mat,profile,y=0){
    const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64);
    geo.normalizeNormals();
    return mesh(parent,geo,mat,0,y);
  }
  function rim(parent,mat,r,y,w){
    const band=mesh(parent,new T.TorusGeometry(r,w,10,64),mat,0,y);
    band.rotation.x=pi/2;return band;
  }
  function stick(parent,mat,r,length){
    return mesh(parent,new T.CapsuleGeometry(r,length,5,14),mat,0,length*.5);
  }
  function bead(parent,mat,r,x,y,z){
    return mesh(parent,new T.SphereGeometry(r,20,14),mat,x,y,z);
  }
  function skin(parent,r,y){
    lathe(parent,m.light,[[0,-1.5],[r-1,-1.5],[r,-1],[r,.2],[r-.4,.6],[r-1,.8],[0,.8]],y);
    rim(parent,m.edge,r+.35,y+.07,.92);
  }

  if(icon==='triangle'){
    // One bent rod, with the gap and the striker kept clear of one another.
    const v=(x,y)=>new T.Vector3(x,y,0);
    const path=new T.CurvePath();
    const a=v(7,34),b=v(42,-27),c=v(37,-36),d=v(-37,-36),e=v(-42,-27),f=v(-7,34);
    path.add(new T.LineCurve3(a,b));
    path.add(new T.QuadraticBezierCurve3(b,v(47,-36),c));
    path.add(new T.LineCurve3(c,d));
    path.add(new T.QuadraticBezierCurve3(d,v(-47,-36),e));
    path.add(new T.LineCurve3(e,f));
    mesh(root,new T.TubeGeometry(path,100,5.4,18,false),m.body);
    for(const p of [a,f])bead(root,m.body,5.4,p.x,p.y,0);
    const bar=group(root,43,15,12);
    stick(bar,m.dark,2.9,54);
    return ready((energy,time)=>{
      bar.rotation.z=2.30-.09*energy;
      bar.rotation.x=-.137*energy;
    });
  }

  if(icon==='hihat'){
    // The upper plate travels along the stem, revealing the lower rim.
    const pole=stick(root,m.ink,2.4,92);pole.position.y=-1;
    const plate=[[0,-.8],[30,-1.2],[41,-2.6],[44,-2.2],[44.7,-1],
      [44.5,.25],[43,1.2],[17,4.1],[11,6.5],[7,9.8],[4,11],[0,11]];
    const top=group(root),bottom=group(root,0,3);
    bottom.rotation.x=pi;
    lathe(top,m.body,plate);lathe(bottom,m.dark,plate);
    for(const g of [top,bottom])rim(g,m.edge,44,-.8,.86);
    lathe(top,m.dark,[[0,10],[4.6,10],[4.6,14],[4,15],[0,15]]);
    lathe(root,m.dark,[[0,-48],[15,-48],[16,-47],[15,-45],[5,-41],[0,-39]]);
    return ready((energy,time)=>{
      top.position.y=21-12*energy;
      top.rotation.z=.018*energy*Math.sin(time*27);
    });
  }

  if(icon==='crash'){
    // Two complementary shells, including the depression on their playing sides.
    const profile=[[0,-2.8],[4,-2.4],[8,-.9],[11,1.1],[13,2],[16,2.4],
      [28,1.2],[40,-.1],[46,-.8],[48,-.7],[48.8,-.3],[49,.4],[48.6,1.2],
      [47.5,1.6],[39,2.6],[28,4.3],[19,6.1],[15,7.5],[12,9.3],
      [9,12.2],[6,13.8],[3,14.7],[0,14.9]];
    const shells=[-1,1].map(sign=>{
      const shell=group(root);
      const inner=group(shell);
      if(sign<0)inner.rotation.x=pi;
      lathe(inner,sign===1?m.body:m.dark,profile);
      rim(inner,m.edge,48.5,.36,.8);
      rim(inner,m.light,13.1,8.55,.64);
      return shell;
    });
    return ready((energy,time)=>{
      const gap=1-energy;
      shells.forEach((shell,j)=>{
        const sign=j?1:-1;
        shell.position.y=sign*(3.6+13*gap);
        shell.rotation.z=sign*(.012+.212*gap);
        shell.rotation.x=.12+.035*energy*Math.sin(20*time+j);
      });
    });
  }

  if(icon==='bassdrum'){
    // Side-on drum. The hoops run continuously around both heads.
    const carrier=group(root),shell=group(carrier);
    carrier.rotation.y=-.31;carrier.rotation.x=-.14;
    shell.rotation.x=pi/2;
    lathe(shell,m.body,[[0,-16],[42,-16],[44,-15.7],[45,-14.8],[45.6,-13],
      [45.6,13],[45,14.8],[44,15.7],[42,16],[0,16]]);
    for(const sign of [-1,1]){
      const head=group(shell,0,16.5*sign);
      if(sign<0)head.rotation.x=pi;
      rim(head,m.dark,43,0,3);
      skin(head,39.5,.9);
    }
    const hammer=group(carrier,-33,-32,34);
    hammer.rotation.z=-.795;
    stick(hammer,m.ink,2.35,45);
    bead(hammer,m.dark,8,0,45,0);
    return ready((energy,time)=>{
      hammer.rotation.x=-.04-.207*energy;
    });
  }

  const kettle=icon==='timpani';
  const shell=group(root,0,kettle?8:4);
  if(kettle){
    const profile=[];
    for(let n=0;n<=22;n++){
      const a=n*pi/44;
      profile.push([46*Math.sin(a),-48*Math.cos(a)-3.5]);
    }
    profile.push([45.95,-2],[45.35,-.65],[44.1,-.1],[42,.1],[0,.1]);
    lathe(shell,m.body,profile);
    rim(shell,m.dark,45,-1,2.5);
  }else{
    lathe(shell,m.body,[[0,-38],[41,-38],[43,-37.8],[44,-37.2],[44.8,-35.8],
      [45,-34],[45,-4],[44.8,-2],[44,-.6],[43,0],[0,0]]);
    for(const y of [-36,-2])rim(shell,m.dark,44.8,y,2.3);
    const underside=group(shell,0,-38);
    underside.rotation.x=pi;skin(underside,41,.1);
    // A single continuous white line wraps the snare like a folded ribbon.
    const points=[];
    for(let j=0;j<16;j++){
      const a=pi*j/8;
      points.push(new T.Vector3(45.33*Math.sin(a),-19+10*(j%2?1:-1),45.33*Math.cos(a)));
    }
    const edge=new T.CatmullRomCurve3(points,true,'catmullrom',.44);
    mesh(shell,new T.TubeGeometry(edge,144,1.28,8,true),m.white);
  }
  skin(shell,42,.61);
  const mallets=[-1,1].map(sign=>{
    const g=group(shell,sign*40,35,sign*2);
    stick(g,m.dark,kettle?2.25:1.95,38);
    if(kettle)bead(g,m.dark,4.9,0,38,0);
    return g;
  });
  return ready((energy,time)=>{
    const offset=energy*Math.sin(time*(kettle?12:23))*.22;
    mallets.forEach((g,j)=>{
      const sign=j?1:-1;
      g.rotation.z=sign*(2.03+(kettle ? .31 : .43)*energy+sign*.4*offset);
      g.rotation.x=sign*.075;
    });
  });
}
