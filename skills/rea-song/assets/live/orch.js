/* Concert instruments, in metres. All parts are built in local coordinates and
   baked into indexed meshes by finish to keep the stage inexpensive to draw. */
function createOrchestra(THREE, kind, singleSeat=false) {
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), pi=Math.PI;
  const scene=new T.Group(), root=new T.Group(), up=V(0,1,0);
  const doubleBass=singleSeat&&kind==='contrabass';
  function finish(color,metalness,roughness,env=1.15) {
    return new T.MeshStandardMaterial({color,metalness,roughness,envMapIntensity:env,side:T.DoubleSide});
  }
  const stand=finish(0x22242f,.7,.30), rubber=finish(0x111119,.05,.8);
  const nickel=finish(0xd8e4f4,.86,.17,1.35), brass=finish(0xf8af38,.82,.215,1.3);
  const gold=finish(0xffda79,.86,.16,1.35), copper=finish(0xbd621f,.74,.29);
  const pearl=finish(0xfff9de,.24,.18), deep=finish(0x391606,.49,.47);
  const wood=finish(0xe2591c,.14,.265), edge=finish(0xec852f,.18,.24);
  const side=finish(0xa6340f,.105,.32), maple=finish(0xffc87b,.11,.36);
  const ebony=finish(0x1d1317,.17,.225), slit=finish(0x0d0507,.12,.85);
  const wire=finish(0xe7d3a8,.75,.19), varnish=finish(0xffffff,.085,.26,1.13);
  varnish.vertexColors=true;
  function group(parent,x=0,y=0,z=0){
    const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
  }
  function put(g,geo,mat,x=0,y=0,z=0) {
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
  }
  function ball(g,x,y,z,rx,ry,rz,m,n=12){
    if(singleSeat)n=Math.min(n,8);
    const q=put(g,new T.SphereGeometry(1,n,singleSeat?4:Math.max(6,Math.round(n*.7))),m,x,y,z);
    q.scale.set(rx,ry,rz);return q;
  }
  function rod(g,a,b,r,m,r2=r,n=12){
    const from=V(...a),to=V(...b),d=to.clone().sub(from);
    const o=put(g,new T.CylinderGeometry(r2,r,d.length(),singleSeat?Math.min(n,7):n),m);
    o.position.copy(from.lerp(to,.5));o.quaternion.setFromUnitVectors(up,d.normalize());return o;
  }
  function curve(g,p,r,mat,n=16,s=8,closed=false) {
    if(singleSeat){n=Math.max(5,Math.round(n*.47));s=4;}
    const line=new T.CatmullRomCurve3(p.map(k=>V(...k)),closed,'centripetal');
    return put(g,new T.TubeGeometry(line,n,r,s,closed),mat);
  }
  function ring(g,p,r,w,m,axis='z',n=24) {
    const o=put(g,new T.TorusGeometry(r,w,singleSeat?4:8,singleSeat?10:n),m,...p);
    if(axis==='x')o.rotation.y=pi/2;
    if(axis==='y')o.rotation.x=pi/2;
    return o;
  }
  function plate(g,points,z,d,m,bev=.002){
    const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    s.closePath();
    return put(g,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:!singleSeat&&bev>0,bevelSize:bev,
       bevelThickness:bev,bevelSegments:2,curveSegments:10}),m,0,0,z);
  }
  function support(x,z,h,r=.29) {
    const g=group(scene,x,0,z);
    rod(g,[0,.112,0],[0,h,0],.018,stand,.012);
    rod(g,[0,.115,0],[0,h*.58,0],.023,stand,.022);
    for(const y of [.122,.215,h*.58,h-.032]){
      rod(g,[0,y-.017,0],[0,y+.017,0],.03,stand);
      ring(g,[0,y,0],.03,.0025,nickel,'y');
    }
    for(let i=0;i<3;i++){
      const th=(i*2/3+.5)*pi,dx=r*Math.sin(th),dz=r*Math.cos(th);
      rod(g,[0,.211,0],[dx,.032,dz],.014,stand,.011);
      rod(g,[0,.122,0],[dx*.64,.095,dz*.64],.0068,stand);
      rod(g,[dx*.91,.047,dz*.91],[dx*1.055,.018,dz*1.055],.019,rubber,.018);
    }
    rod(g,[0,h*.58,0],[.062,h*.58,0],.007,nickel);
    ball(g,.068,h*.58,0,.011,.026,.013,rubber);
    return g;
  }

  // An arched spruce belly, bookmatched maple back and bent ribs. The arc of the
  // waist and four corners are independent of the upper and lower bouts.
  function body(g,shade) {
    const hemi=new T.Path();
    hemi.moveTo(0,0);
    hemi.bezierCurveTo(.218,0,.334,.093,.33,.228);
    hemi.bezierCurveTo(.327,.321,.263,.354,.243,.413);
    hemi.bezierCurveTo(.24,.426,.247,.437,.264,.443);
    hemi.bezierCurveTo(.176,.449,.157,.528,.182,.596);
    hemi.bezierCurveTo(.193,.624,.216,.644,.25,.644);
    hemi.bezierCurveTo(.222,.661,.22,.68,.238,.715);
    // The double bass has sloping viol shoulders and geared tuning machines.
    if(doubleBass)hemi.bezierCurveTo(.253,.802,.078,.94,0,1.002);
    else hemi.bezierCurveTo(.344,.922,.144,1.001,0,1.002);
    const right=hemi.getPoints(singleSeat?4:8),steps=singleSeat?4:12;
    const contour=right.concat(right.slice(1,-1).reverse().map(v=>new T.Vector2(-v.x,v.y)));
    function radius(y) {
      for(let j=1;j<right.length;j++){
        const a=right[j-1],b=right[j];
        if(y<=b.y)return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
      }
      return .01;
    }
    function deck(x,y){return .102+.046*(1-Math.pow(x/Math.max(.001,radius(y)),2))*Math.sqrt(Math.max(0,Math.sin(pi*y/1.002)));}
    function pos(i,j,z){
      const p=contour[i],f=j/steps;
      return [p.x*f,p.y,z*deck(p.x*f,p.y)];
    }
    for(const sign of [1,-1]){
      const geo=new T.BufferGeometry(),xyz=[],colors=[],indices=[],count=contour.length;
      for(let j=0;j<=steps;j++) for(let i=0;i<count;i++){
        const [x,y,z]=pos(i,j,sign);
        xyz.push(x,y,z);
        const c=new T.Color(shade).lerp(new T.Color(0x831909),Math.max(Math.pow(j/steps,3),Math.pow(Math.abs(y-.501)/.501,6))*.9);
        const grain=1+.075*Math.sin(360*x+.8*Math.sin(11*y))+.036*Math.cos(190*x);
        colors.push(c.r*grain,c.g*grain,c.b*grain);
        if(j>0){
          const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count;
          if(sign>0)indices.push(a,a+count,b+count,a,b+count,b);
          else indices.push(a,b+count,a+count,a,b,b+count);
        }
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
      geo.computeVertexNormals();
      const norm=geo.attributes.normal;
      for(let j=0;j<count;j++){
        const p=contour[j];
        norm.setXYZ(j,0,(p.y-.501)*.4,sign);
        for(let k=0;k<=steps;k++)if(Math.abs(p.x)<.0001)norm.setXYZ(k*count+j,0,(p.y-.501)*.85,sign);
      }
      geo.normalizeNormals();put(g,geo,varnish);
      for(const [f,r,m,z] of [[1,.008,edge,.103],[.97,.003,deep,.107],[.954,.0015,edge,.108]]){
        if(singleSeat && f<1)continue;
        curve(g,contour.map(p=>[p.x*f,.515+(p.y-.515)*f,z*sign]),r,m,136,6,true);
      }
    }
    const arr=[],idx=[];
    for(let i=0;i<contour.length;i++){
      const p=contour[i];arr.push(p.x*.987,.515+(p.y-.515)*.987,-.102,p.x*.987,.515+(p.y-.515)*.987,.102);
      const k=i*2,b=(k+2)%(contour.length*2);idx.push(k,b,k+1,b,b+1,k+1);
    }
    const ribs=new T.BufferGeometry();ribs.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    ribs.setIndex(idx);ribs.computeVertexNormals();put(g,ribs,side);return deck;
  }
  function fiddle(x,z,bottom,scale,yaw,lean,isCello,shade){
    const base=group(scene,x,bottom,z);base.rotation.y=yaw;base.scale.setScalar(scale);
    const g=group(base);g.rotation.z=lean;g.rotation.x=-.105;
    const deck=body(g,shade);
    // Maple neck, peg box, scroll and ebony fingerboard.
    rod(g,[0,.948,.035],[0,1.563,.091],.062,wood,.036,16);
    plate(g,[[-.045,.972],[.045,.972],[.032,1.524],[-.032,1.524]],.087,.069,side,.002);
    plate(g,[[-.045,1.507],[.045,1.507],[.033,1.701],[-.033,1.701]],.014,.072,side,.005);
    plate(g,[[-.071,.571],[.071,.571],[.033,1.541],[-.033,1.541]],.153,.028,ebony,.004);
    for(let s of [-1,1]){
      curve(g,[[s*.055,.96,.127],[s*.044,1.02,.13],[s*.03,1.51,.115]],.023,edge,8);
      for(let i=0;i<2;i++){
        const y=1.552+i*.087+(s>0?.043:0);
        if(doubleBass)rod(g,[s*.036,y,.055],[s*.063,y,.055],.041,brass,.041);
        rod(g,[s*.028,y,.055],[s*.107,y,.055],.01,doubleBass?brass:ebony,.009);
        ball(g,s*.112,y,.055,.033,.022,.013,doubleBass?nickel:ebony).rotation.x=.54*s;
        ring(g,[s*.083,y,.055],.012,.002,wire,'x',12);
      }
      const scroll=[];
      for(let j=0;j<=28;j++){
        const a=pi*(j*.119-.68),r=.051-.00155*j;
        scroll.push([s*.046,1.736+Math.sin(a)*r,.045+Math.cos(a)*r]);
      }
      curve(g,scroll,.008,edge,35,7);
    }
    rod(g,[-.046,1.736,.045],[.046,1.736,.045],.051,wood,.051,24);
    rod(g,[-.034,1.527,.18],[.034,1.527,.18],.007,ebony);
    // Openwork bridge and black tailpiece.
    plate(g,[[-.078,.411],[-.067,.436],[-.081,.474],[-.047,.483],[0,.488],[.047,.483],[.081,.474],[.067,.436],[.078,.411]],.147,.013,maple,.002);
    for(const s of [-1,1]){
      rod(g,[s*.061,.443,.14],[s*.066,.443,.213],.013,maple,.009);
      ball(g,s*.044,.449,.163,.012,.018,.003,deep);
    }
    rod(g,[-.077,.441,.211],[.077,.441,.211],.009,maple);
    plate(g,[[-.021,.036],[.021,.036],[.046,.235],[.069,.275],[.06,.308],[-.06,.308],[-.069,.275],[-.046,.235]],.148,.024,ebony,.006);
    curve(g,[[-.014,.052,.15],[0,-.008,.11],[.014,.052,.15]],.004,ebony);
    for(let j=0;j<4;j++){
      const d=j-1.5;
      const points=[[.031*d,.286,.183],[.034*d,.445,.219],[.017*d,1.526,.191],[.012*d,1.57+j*.036,.096]];
      for(let i=1;i<points.length;i++)rod(g,points[i-1],points[i],.00155+.00019*j,j===0?wire:nickel,undefined,6);
      ball(g,.031*d,.28,.182,.008,.011,.008,nickel,8);
    }
    // The paired f-holes sit on the arched soundboard.
    for(const s of [-1,1]){
      const line=[[.109,.578],[.122,.585],[.126,.564],[.121,.514],[.122,.47],[.14,.409],[.16,.365],[.166,.33],[.149,.32]];
      const depth=(x,y)=>deck(x,y)+.002;
      curve(g,line.map(([x,y])=>[s*x,y,depth(x,y)]),.0085,slit,24,6);
      for(const [u,v] of [line[0],line.at(-1)])ball(g,s*u,v,depth(u,v),.015,.015,.007,slit);
      rod(g,[s*.105,.472,.137],[s*.146,.465,.134],.004,slit);
    }
    if(!isCello)ball(g,-.14,.092,.151,.117,.064,.028,ebony,18).rotation.z=-.28;
    if(isCello){
      rod(base,[0,.022,0],[0,-bottom/scale+.027,0],.011,nickel);
      ball(base,0,-bottom/scale+.025,0,.022,.023,.022,rubber);
    }
    // A compact three-foot cradle with cushioned lower arms.
    const post=support(x,z-.139*scale,bottom+.54*scale,.245*scale);
    const cradle=group(post,0,bottom+.094*scale,0);cradle.scale.setScalar(scale);
    for(const s of [-1,1])curve(cradle,[[0,.165,0],[s*.143,.056,-.012],[s*.185,-.057,.011],[s*.185,-.057,.273],[s*.185,.017,.305]],.014,stand,13);
  }
  // Unbatched one-seat template for the instanced orchestra. The full-resolution
  // chamber trio and mixed brass remain available through the two-argument API.
  if(singleSeat){
    const low=kind==='cello'||kind==='contrabass',bottom=low?.14:.30;
    const shade=doubleBass?0xb74813:low?0xdf6e23:kind==='viola'?0xe65316:0xff8f32;
    fiddle(0,0,bottom,1,0,0,low,shade);
    const bow=group(scene,.396,bottom,0);bow.rotation.z=-.038;
    curve(bow,[[0,.039,.028],[.012,.39,.026],[.006,1.25,.018],[0,1.778,.018]],.0098,deep,20);
    rod(bow,[0,1.778,.018],[-.039,1.75,.019],.012,wood,.014);
    rod(bow,[-.039,.136,.032],[-.039,1.75,.019],.0065,pearl,.0061);
    rod(bow,[0,.043,.032],[0,.224,.033],.019,ebony,.021);
    rod(bow,[0,.133,.033],[-.039,.133,.032],.018,nickel,.015);
    // Rubber clip linking the bow's frog to the rear arm of the stand.
    curve(scene,[[0,bottom+.258,-.139],[.379,bottom+.258,-.151],
      [.399,bottom+.253,-.10],[.399,bottom+.195,.032]],.014,stand,18);
    ring(scene,[.402,bottom+.195,.032],.024,.006,rubber,'y');
    return scene;
  }
  // Turn the brass from a measured radial profile. The inside is an open bore
  // with a progressively darker throat, rather than a solid cone.
  function turned(g,x,y,z,profile,mat,count=32){
    const pts=profile.map(([length,r])=>new T.Vector2(r,length));
    const o=put(g,new T.LatheGeometry(pts,count),mat,x,y,z);o.rotation.z=-pi/2;return o;
  }
  function flare(g,x,y,z,l,r){
    const p=[[0,.135],[.21,.157],[.38,.18],[.52,.212],[.64,.249],[.73,.287],
      [.802,.344],[.858,.414],[.907,.503],[.943,.605],[.967,.723],[.987,.868],[1,1]];
    const profile=p.map(([u,v])=>[u*l,v*r]);
    turned(g,x,y,z,profile,brass,52);
    const inside=profile.map(([u,v])=>[u,v-.005]).reverse();
    turned(g,x,y,z,inside.slice(0,6),gold,52);
    turned(g,x,y,z,inside.slice(5,10),copper,52);
    turned(g,x,y,z,inside.slice(9),deep,52);
    rod(g,[x-.003,y,z],[x+.002,y,z],r*.136,deep);
    ring(g,[x+l,y,z],r-.002,.0075,gold,'x',56);
    for(const [u,v] of [[.035,.138],[.064,.142],[.566,.226],[.579,.23],[.861,.417]]){
      ring(g,[x+u*l,y,z],v*r,.0031,gold,'x',32);
    }
  }
  function mouth(g,x,y,z){
    turned(g,x,y,z,[[0,.033],[.005,.041],[.015,.041],[.022,.036],[.04,.035],
      [.061,.031],[.078,.022],[.099,.016],[.107,.02],[.113,.02],[.116,.016],[.184,.019]],nickel,28);
    turned(g,x,y,z,[[0,.033],[.009,.031],[.028,.027],[.052,.013],[.065,.003]],stand,22);
    ring(g,[x+.008,y,z],.04,.003,nickel,'x');
    rod(g,[x+.145,y,z],[x+.203,y,z],.025,gold,.028);
  }
  function collar(g,x,y,z,r=.027,m=gold,length=.045){
    rod(g,[x-length/2,y,z],[x+length/2,y,z],r,m,r,18);
    ring(g,[x-length*.36,y,z],r,.0026,nickel,'x',16);
  }
  function trumpet(g) {
    // Leadpipe and tuning slide, then the first bow behind the valve block.
    mouth(g,-1.05,.115,.135);
    rod(g,[-.862,.115,.135],[.405,.115,.135],.0195,brass,.024,20);
    curve(g,[[.396,.115,.135],[.515,.115,.135],[.603,.081,.135],[.642,-.001,.135],[.635,-.102,.135],[.573,-.169,.135],[.493,-.184,.135],[.14,-.184,.116],[.092,-.128,.079]],.024,brass,34,12);
    for(const y of [.115,-.184]){
      collar(g,.382,y,.135,.03,nickel,.122);
      collar(g,.299,y,.135,.033,gold);
    }
    curve(g,[[-.12,-.158,.011],[-.33,-.159,-.052],[-.56,-.159,-.073],[-.665,-.128,-.073],
      [-.703,-.044,-.073],[-.677,.036,-.073],[-.596,.087,-.073],[-.506,.09,-.073]],.028,brass,30,12);
    rod(g,[-.515,.09,-.073],[.12,.09,-.073],.029,brass,.036,18);
    flare(g,.106,.09,-.073,.991,.264);
    collar(g,-.465,-.159,-.073,.033,gold);
    collar(g,-.533,.089,-.073,.032,gold);
    rod(g,[-.497,.09,-.075],[-.497,.115,.135],.009,brass);
    rod(g,[-.462,-.159,-.066],[-.462,.09,-.066],.008,brass);
    for(let i=0;i<3;i++){
      const x=-.127+i*.108;
      rod(g,[x,-.231,.048],[x,.203,.048],.042,brass,.042,24);
      rod(g,[x,.024,.048],[x,.195,.048],.043,nickel,.043,24);
      for(const y of [-.215,-.143,.006,.186,.211]){
        rod(g,[x,y-.009,.048],[x,y+.009,.048],.047,y===.186?nickel:gold,.047,22);
      }
      const top=.318-.018*(i===1);
      rod(g,[x,.215,.048],[x,top,.048],.015,nickel);
      rod(g,[x,top-.02,.048],[x,top-.004,.048],.042,gold,.045,22);
      ball(g,x,top,.048,.039,.008,.039,pearl,16);
      ring(g,[x,top-.003,.048],.043,.003,nickel,'y');
      for(const j of [-1,1]){
        rod(g,[x+j*.029,-.051,.048],[x+j*.078,-.051,.048],.018,brass);
      }
    }
    // First and third valve slides, second-valve crook and finger rings.
    curve(g,[[-.124,.004,.078],[-.204,.004,.129],[-.338,.004,.14],[-.403,-.024,.14],[-.406,-.072,.14],[-.36,-.099,.14],[-.198,-.099,.127],[-.127,-.099,.074]],.018,brass,24,10);
    curve(g,[[.087,.004,.08],[.179,.005,.134],[.319,.005,.136],[.401,-.013,.136],[.402,-.077,.136],[.337,-.102,.136],[.182,-.102,.136],[.093,-.101,.077]],.018,brass,24,10);
    curve(g,[[-.019,-.019,.084],[-.019,-.025,.157],[-.019,-.070,.19],[-.019,-.112,.157],[-.019,-.114,.08]],.017,brass,16,10);
    for(let y of [.004,-.099])for(const x of [-.30,.286])collar(g,x,y,.136,.023,nickel,.075);
    ring(g,[.26,.057,.167],.047,.007,brass,'z');
    ring(g,[-.283,.173,.115],.048,.007,brass,'z');
    curve(g,[[.185,.112,.134],[.191,.17,.134],[.22,.19,.134],[.252,.178,.134]],.009,gold,10);
    rod(g,[.435,-.212,.135],[.57,-.198,.135],.005,nickel);
    ball(g,.433,-.212,.135,.022,.009,.019,nickel);
  }
  function trombone(g) {
    // Paired long slide rails are parallel with nickel stockings at their roots.
    mouth(g,-.765,.014,.131);
    for(const y of [.014,-.181]){
      rod(g,[-.584,y,.131],[1.045,y,.131],.0175,nickel,.018,14);
      rod(g,[-.436,y,.131],[1.057,y,.131],.021,brass,.022,18);
      collar(g,-.405,y,.131,.025,gold,.065);
      collar(g,.971,y,.131,.025,nickel,.043);
    }
    curve(g,[[1.041,.014,.131],[1.114,.014,.131],[1.184,-.015,.131],[1.206,-.086,.131],
      [1.179,-.154,.131],[1.118,-.181,.131],[1.035,-.181,.131]],.021,brass,26,12);
    for(const x of [-.554,-.334]) {
      rod(g,[x,-.181,.131],[x,.014,.131],.013,x<-.45?brass:nickel);
      for(const y of [-.181,.014])collar(g,x,y,.131,.026,gold,.032);
    }
    rod(g,[-.55,-.181,.13],[-.55,.172,-.094],.012,gold);
    curve(g,[[-.56,-.181,.131],[-.677,-.18,.069],[-.801,-.17,-.059],
      [-.942,-.158,-.094],[-1.067,-.116,-.094],[-1.115,.003,-.094],
      [-1.087,.11,-.094],[-.989,.166,-.094],[-.783,.17,-.094]],.026,brass,32,12);
    rod(g,[-.797,.17,-.094],[-.484,.17,-.094],.028,brass,.033,18);
    flare(g,-.498,.17,-.094,.902,.232);
    for(const y of [-.158,.17])collar(g,-.884,y,-.094,.031,nickel,.127);
    rod(g,[-.944,-.158,-.094],[-.944,.17,-.094],.011,brass);
    rod(g,[-.944,.007,-.125],[-.944,.007,-.057],.072,gold,.072,24);
    ball(g,-.944,.007,-.051,.059,.059,.013,copper,18);
    rod(g,[-.292,.17,-.094],[-.292,.014,.131],.011,brass);
    rod(g,[.974,-.201,.13],[1.158,-.181,.13],.005,nickel);
    ball(g,.966,-.203,.13,.025,.01,.019,nickel);
  }
  function mounted(x,y,z,yaw,roll,isTrumpet){
    const g=group(scene,x,y,z);
    g.rotation.order='YXZ';g.rotation.y=yaw;g.rotation.z=roll;
    if(isTrumpet)trumpet(g);else trombone(g);
    const carrier=support(x,z,y-.262,.30);
    carrier.rotation.y=yaw;
    const fork=group(carrier,0,y,0);
    fork.rotation.z=roll;
    rod(carrier,[0,y-.283,0],[Math.sin(roll)*.287,y-.287*Math.cos(roll),0],.019,stand);
    ball(carrier,0,y-.278,0,.034,.029,.03,stand);
    for(const side of [-1,1]){
      const xx=side*(isTrumpet?.25:.19);
      curve(fork,[[0,-.287,0],[xx*.74,-.259,.018],[xx,-.239,.069],[xx,-.215,.142],[xx,-.154,.183]],.012,stand,10);
      rod(fork,[xx,-.215,.142],[xx,-.199,.136],.016,rubber);
      rod(fork,[xx,-.211,.127],[xx,-.161,.185],.017,rubber);
    }
  }
  if(kind==='violin'){
    fiddle(-1.02,-.258,.431,.694,.354,.125,false,0xff8f31);
    fiddle(.991,-.108,.354,.727,-.442,-.143,false,0xf57124);
    fiddle(0,.285,.153,.964,.067,-.037,true,0xf45a19);
  }else{
    mounted(.406,1.404,-.447,pi+.325,.102,false);
    mounted(-.39,.741,.087,-.575,.171,true);
  }
  scene.updateMatrixWorld(true);
  const bins=new Map();
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry,mat=o.material;
    geo.applyMatrix4(o.matrixWorld);
    if(!bins.has(mat))bins.set(mat,[]);
    bins.get(mat).push(geo);
  });
  for(const [mat,list] of bins){
    const joined=new T.BufferGeometry();
    let nv=0,ni=0;
    for(const src of list){
      nv+=src.attributes.position.count;
      ni+=src.index?src.index.count:src.attributes.position.count;
    }
    const index=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
    for(const attr of mat.vertexColors?['position','normal','color']:['position','normal']){
      const data=new Float32Array(nv*3);
      let start=0;
      for(const src of list){
        const original=src.attributes[attr].array;
        data.set(original,start);start+=original.length;
      }
      joined.setAttribute(attr,new T.BufferAttribute(data,3));
    }
    let vertex=0,pos=0;
    for(const src of list){
      const indices=src.index?.array;
      if(indices){for(let k=0;k<indices.length;k++)index[pos++]=vertex+indices[k];}
      else{for(let k=0;k<src.attributes.position.count;k++)index[pos++]=vertex+k;}
      vertex+=src.attributes.position.count;src.dispose();
    }
    joined.setIndex(new T.BufferAttribute(index,1));
    joined.computeBoundingSphere();
    const mesh=new T.Mesh(joined,mat);
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
  }
  root.name=kind==='violin'?'Bowed strings':'Brass';
  return root;
}
