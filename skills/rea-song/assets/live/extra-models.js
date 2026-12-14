/* Concert instruments, in metres. All parts are built in local coordinates and
   baked into indexed meshes by finish to keep the stage inexpensive to draw. */
function createExtra(THREE,kind,color) {
  const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), pi=Math.PI;
  const scene=new T.Group(), root=new T.Group(), up=V(0,1,0);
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
    const q=put(g,new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.7))),m,x,y,z);
    q.scale.set(rx,ry,rz);return q;
  }
  function rod(g,a,b,r,m,r2=r,n=12){
    const from=V(...a),to=V(...b),d=to.clone().sub(from);
    const o=put(g,new T.CylinderGeometry(r2,r,d.length(),n),m);
    o.position.copy(from.lerp(to,.5));o.quaternion.setFromUnitVectors(up,d.normalize());return o;
  }
  function curve(g,p,r,mat,n=16,s=8,closed=false) {
    const line=new T.CatmullRomCurve3(p.map(k=>V(...k)),closed,'centripetal');
    return put(g,new T.TubeGeometry(line,n,r,s,closed),mat);
  }
  function ring(g,p,r,w,m,axis='z',n=24) {
    const o=put(g,new T.TorusGeometry(r,w,8,n),m,...p);
    if(axis==='x')o.rotation.y=pi/2;
    if(axis==='y')o.rotation.x=pi/2;
    return o;
  }
  function plate(g,points,z,d,m,bev=.002){
    const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    s.closePath();
    return put(g,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelSize:bev,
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
    hemi.bezierCurveTo(.344,.922,.144,1.001,0,1.002);
    const right=hemi.getPoints(8);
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
      const p=contour[i],f=j/12;
      return [p.x*f,p.y,z*deck(p.x*f,p.y)];
    }
    for(const sign of [1,-1]){
      const geo=new T.BufferGeometry(),xyz=[],colors=[],indices=[],count=contour.length;
      for(let j=0;j<=12;j++) for(let i=0;i<count;i++){
        const [x,y,z]=pos(i,j,sign);
        xyz.push(x,y,z);
        const c=new T.Color(shade).lerp(new T.Color(0x831909),Math.max(Math.pow(j/12,3),Math.pow(Math.abs(y-.501)/.501,6))*.9);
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
        for(let k=0;k<=12;k++)if(Math.abs(p.x)<.0001)norm.setXYZ(k*count+j,0,(p.y-.501)*.85,sign);
      }
      geo.normalizeNormals();put(g,geo,varnish);
      for(const [f,r,m,z] of [[1,.008,edge,.103],[.97,.003,deep,.107],[.954,.0015,edge,.108]]){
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
        rod(g,[s*.028,y,.055],[s*.107,y,.055],.01,ebony,.009);
        ball(g,s*.112,y,.055,.033,.022,.013,ebony).rotation.x=.54*s;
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
  const enamel=finish(color??0x69b5ff,.31,.25),blueblack=finish(0x131b27,.22,.245);
  const glow=finish(color??0x69b5ff,.12,.28);
  glow.emissive.setHex(color??0x69b5ff);glow.emissiveIntensity=.72;
  function box(g,x,y,z,w,h,d,m){
    return put(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  function clarinet(){
    const pivot=group(scene,-.131,.188,.046);
    pivot.rotation.z=-.173;pivot.rotation.x=-.064;
    const g=pivot;
    const shaft=(a,b,r1,r2,m=ebony)=>rod(g,[0,a,0],[0,b,0],r1,m,r2,32);
    const metal=(y,r,w=.006,m=nickel)=>ring(g,[0,y,0],r,w,m,'y',32);
    const curveOfBell=[[.121,.003],[.114,.029],[.1,.05],[.079,.081],[.061,.142],
      [.054,.211],[.057,.237],[.064,.237],[.068,.154],[.086,.096],[.122,.042],[.14,.016],[.14,.003],[.121,.003]];
    put(g,new T.LatheGeometry(curveOfBell.map(q=>new T.Vector2(...q)),52),ebony);
    metal(.011,.139,.0075);metal(.025,.13,.0024,gold);
    shaft(.203,.273,.067,.067);shaft(.26,.718,.063,.056);
    shaft(.711,1.18,.056,.053);shaft(1.177,1.296,.055,.064);shaft(1.296,1.346,.064,.055);
    shaft(1.336,1.402,.05,.048,blueblack);
    for(const [y,r] of [[.217,.068],[.251,.068],[.278,.063],[.696,.058],[.728,.057],[1.171,.055],[1.199,.056],[1.33,.057]])metal(y,r);
    for(const y of [.233,.714,1.187,1.316])metal(y,y<.3?.069:.058,.0023,gold);
    const beak=group(g,0,1.398,0);
    const mouth=plate(beak,[[-.039,0],[.042,0],[.041,.052],[.004,.168],[-.012,.184],[-.031,.173]],-.029,.058,blueblack,.006);
    mouth.rotation.y=pi/2;
    box(g,0,1.467,.034,.044,.17,.006,maple).rotation.x=-.052;
    for(const y of [1.391,1.437]){
      metal(y,.052,.006,gold);
      rod(g,[-.021,y,-.056],[.067,y,-.056],.005,nickel);
      ball(g,.071,y,-.056,.009,.013,.011,gold);
    }
    for(const side of [-1,1]){
      const h=side*.069;
      for(const [a,b] of [[.303,.68],[.753,1.129]]){
        rod(g,[h,a,.02],[h,b,.02],.0052,nickel);
        for(let y of [a,a+(b-a)*.36,a+(b-a)*.65,b]){
          rod(g,[side*.042,y,.012],[h,y,.02],.006,nickel);
          ball(g,h,y,.02,.009,.011,.009,nickel,8);
        }
      }
    }
    function key(x,y,r,side,open){
      const z=.061-(y-.3)*.01;
      const pad=group(g,x,y,z);pad.rotation.y=x*10;
      curve(g,[[side*.069,y+.038,.02],[side*.073,y,.034],[side*.052,y,z+.016],[x,y,z+.015]],.005,nickel,9,7);
      rod(pad,[0,0,-.011],[0,0,.016],r,stand,r,18);
      rod(pad,[0,0,.014],[0,0,.021],r,nickel,r,18);
      ring(pad,[0,0,.022],r-.002,.0036,nickel,'z',16);
      ball(pad,0,0,.021,r*.69,.005+r*.52,.003,open?slit:pearl,10);
    }
    [.47,.558,.646,.823,.91,1].forEach((y,i)=>key(i<3?.008:-.005,y,.025,i<3?1:-1,true));
    [.315,.382,.742,1.071,1.112].forEach((y,i)=>key(i%2?.021:-.021,y,i<2?.031:.018,i%2?1:-1,false));
    for(let i=0;i<4;i++){
      const y=.356+i*.057;
      curve(g,[[-.067,y,.018],[-.09,y+.021,.03],[-.086,y+.04,.067],[-.065,y+.04,.084]],.005,nickel,10);
      ball(g,-.066,y+.04,.087,.022,.012,.006,nickel,12).rotation.y=-.4;
      const t=.867+i*.047;
      curve(g,[[.068,t,.021],[.077,t+.02,.03],[.086,t+.02,.047]],.005,nickel,8);
      ball(g,.086,t+.02,.048,.011,.018,.008,nickel,10);
    }
    curve(g,[[0,.829,-.05],[.011,.887,-.07],[.007,1.043,-.07],[0,1.077,-.053]],.007,nickel,14);
    const s=support(-.13,.045,.283,.253);
    rod(s,[0,.18,0],[.039,.394,-.013],.015,rubber);
    rod(s,[0,.202,0],[.01,.23,0],.124,rubber,.1,24);
  }
  function keyboard(){
    const keybed=group(scene,0,1.005,0);
    keybed.rotation.x=.09;
    const shell=finish(0x822425,.29,.31),matte=finish(0x252935,.27,.32);
    const white=finish(0xf4f0e3,.04,.28),w=.0378;
    box(keybed,0,-.022,0,2.298,.107,.604,blueblack);
    box(keybed,0,.005,-.137,2.302,.117,.342,shell);
    box(keybed,0,-.006,.301,2.302,.033,.013,matte);
    box(keybed,0,.031,.031,1.985,.022,.015,rubber);
    box(keybed,0,.036,.039,1.978,.011,.008,shell);
    for(const s of [-1,1]){
      box(keybed,s*1.159,-.004,0,.037,.147,.608,side);
      box(keybed,s*1.066,.028,.17,.158,.046,.27,matte);
      for(const z of [-.247,.221]){
        rod(keybed,[s*1.174,-.003,z],[s*1.18,-.003,z],.01,nickel);
      }
    }
    for(let i=0;i<52;i++){
      const x=(i-25.5)*w,j=i%7;
      box(keybed,x,.026,.165,w-.00175,.037,.25,white);
      if(i===51||j===1||j===4)continue;
      const shift=j===2||j===5?-.0038:j===0||j===3?.0038:0;
      box(keybed,x+w*.5+shift,.060,.119,.022,.031,.156,blueblack);
    }
    for(let side of [-1,1]){
      const xx=side*.647;
      box(keybed,xx,.068,-.132,.889,.017,.281,matte);
      for(let i=0;i<10;i++){
        const x=xx+(i-4.5)*.084;
        if(i<5){
          box(keybed,x,.077,-.138,.008,.004,.147,rubber);
          box(keybed,x,.088,-.133+.047*Math.sin(i*7.74+side),.041,.022,.026,i===3?pearl:stand);
        }else{
          for(const z of [-.202,-.109]){
            rod(keybed,[x,.073,z],[x,.118,z],.026,stand,.022,16);
            box(keybed,x,.119,z,.004,.003,.021,white).rotation.y=i*side;
          }
        }
        box(keybed,x,.082,-.036,.047,.009,.024,i%4===0?glow:blueblack);
      }
    }
    const face=group(keybed,0,.08,-.12);
    face.rotation.x=.125;
    box(face,0,0,0,.345,.032,.217,stand);
    box(face,0,.017,-.023,.265,.004,.131,blueblack);
    for(let k=0;k<17;k++){
      const h=.015+.068*Math.pow(Math.sin(k*1.31),2);
      box(face,(k-8)*.014,.020,.021-h*.5,.008,.002,h,glow);
    }
    for(let i=0;i<5;i++)box(face,(i-2)*.06,.022,.074,.034,.011,.018,i===1?glow:blueblack);
    for(let i=0;i<2;i++){
      const x=-1.099+i*.066;
      box(keybed,x,.053,.138,.037,.007,.153,rubber);
      rod(keybed,[x-.013,.043,.147],[x+.013,.043,.147],.058,stand,.058,28);
    }
    const desk=group(keybed,0,.073,-.29);
    desk.rotation.x=-.265;
    for(const s of [-1,1]){
      rod(desk,[s*.295,-.09,0],[s*.295,.388,0],.009,stand);
      curve(desk,[[s*.28,.08,0],[s*.484,.089,0],[s*.496,.128,0],[s*.469,.37,0],[s*.41,.39,0],[0,.39,0]],.009,stand,20);
      rod(desk,[s*.445,.089,0],[s*.04,.383,0],.005,stand);
    }
    box(desk,0,.072,.016,.997,.015,.078,blueblack);
    for(const s of [-1,1]){
      for(let z of [-.154,.154]){
        const zz=z+s*.034;
        rod(scene,[s*.805,.05,zz],[-s*.804,.9,zz],.027,stand,.027,14);
        rod(scene,[s*.062,.474-s*.033,zz],[s*.26,.367,zz],.033,rubber);
      }
      for(const y of [.041,.895]){
        rod(scene,[s*.81,y,-.324],[s*.81,y,.324],.032,stand);
        for(const q of [-1,1])rod(scene,[s*.81,y,q*.261],[s*.81,y,q*.33],.041,rubber);
      }
    }
    rod(scene,[0,.475,-.219],[0,.475,.22],.068,stand,.068,32);
    rod(scene,[0,.475,.219],[0,.475,.23],.043,nickel,.043,24);
  }
  function layer(){
    // A freestanding sculpture of nested standing waves, intentionally non-instrumental.
    const core=group(scene,0,1.005,0);
    const light=finish(0xffffff,.18,.255);
    light.emissive.setHex(color??0x69b5ff); light.emissiveIntensity=.43;
    const satin=finish(0x38415d,.65,.28);
    for(let i=0;i<11;i++){
      const angle=pi*(i-5)/12, t=(i-5)/5;
      const ringPoints=[];
      for(let a=0;a<86;a++){
        const p=2*pi*a/86;
        const shape=1+.072*Math.sin(3*p+angle*2);
        const x=.746*Math.cos(p)*shape*(1-.38*t*t);
        const y=.742*Math.sin(p)*shape*(1-.22*t*t);
        const z=Math.sin(p*2+angle)*.091;
        ringPoints.push([x*Math.cos(angle)+z*Math.sin(angle),y,x*Math.sin(angle)*.885+z*Math.cos(angle)]);
      }
      curve(core,ringPoints,i===5?.025:.011,i%5===0?nickel:i%2?enamel:glow,94,7,true);
    }
    for(let j=0;j<3;j++){
      const petals=group(core);petals.rotation.z=j*pi/3;
      const pts=[];
      for(let i=0;i<48;i++){
        const a=pi*i/24;
        pts.push([.226*Math.cos(a),.479*Math.sin(a),.244*Math.sin(a*2+j)]);
      }
      curve(petals,pts,.012,light,60,7,true);
    }
    put(core,new T.IcosahedronGeometry(.152,1),glow);
    for(let i=0;i<3;i++){
      const g=group(scene); g.rotation.y=(i*2/3+.5)*pi;
      curve(g,[[.372,.038,0],[.326,.06,.006],[.161,.104,0],[.076,.157,.002],[.041,.269,0]],.024,satin,17,9);
      ball(g,.37,.024,0,.047,.024,.039,rubber);
    }
    rod(scene,[0,.105,0],[0,.33,0],.099,satin,.076,32);
    for(const y of [.155,.17,.249])ring(scene,[0,y,0],y<.2?.096:.089,.006,glow,'y',32);
  }
  switch(kind){
    case 'clarinet':clarinet();break;
    case 'keys':keyboard();break;
    case 'cello':fiddle(0,.054,.151,.982,.046,-.03,true,0xef601f);break;
    case 'viola':fiddle(.024,.04,.333,.731,-.06,.058,false,0xff7e27);break;
    default:layer();break;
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
  // Snap the actual contact points to the floor, even for scaled cradles.
  const floor=new T.Box3().setFromObject(root).min.y;
  for(const child of root.children)child.geometry.translate(0,-floor,0);
  root.name=kind;
  return root;
}
