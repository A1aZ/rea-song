// Scale in metres. The player sits on -Z; the resonant kick head faces the audience.
function createDrums(THREE) {
  const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Y=V(0,1), Z=V(0,0,1);
  const PI=Math.PI, tau=2*PI, sin=Math.sin, cos=Math.cos;
  const group=new T.Group(), batches=new Map();
  group.name='Acoustic kit · Bordeaux';
  // Self-contained UV finishes for the lacquer, spun bronze and woven drum heads.
  function finish(w,h,fn) {
    const bytes=new Uint8Array(w*h*4);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const c=Math.max(0,Math.min(255,Math.round(fn(i,j,i/w,j/h))));
      bytes.set([c,c,c,255],(j*w+i)*4);
    }
    const tex=new T.DataTexture(bytes,w,h,T.RGBAFormat);
    tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
  }
  const hash=(i,j)=>{let a=sin(i*27.619+j*149.77)*49551.82;return a-Math.floor(a)};
  const burl=finish(512,128,(i,j,u,v)=>{
    const grain=sin(i*.47+2*sin(tau*u*11+v))+sin(i*1.7+v*4+sin(tau*u*21));
    return (209+12*grain+13*hash(i,j)+16*sin(tau*u*8+v*5))*(.47+.53*Math.pow(sin(PI*v),.63));
  });
  const spun=finish(512,512,(i,j,u,v)=>{
    const line=sin(j*1.72+.12*sin(4*tau*u))*.53+sin(j*.461)*.31+sin(j*.138)*.16;
    const pits=sin(64*tau*u+sin(v*312))*sin(v*186+sin(u*tau*23));
    return 200+27*line+17*pits+21*hash(i,j)-38*Math.pow(Math.abs(sin(PI*v*7.1)),82);
  });
  const mesh=finish(128,64,(i,j)=>((i+(j%4<2?2:0))%4<2)?240:72);
  function mat(name,color,metalness,roughness,other={}) {
    const m=new T.MeshStandardMaterial({color,metalness,roughness,...other});m.name=name;return m;
  }
  const wine=new T.MeshPhysicalMaterial({color:0xbb1927,map:burl,metalness:.28,roughness:.235,clearcoat:1,clearcoatRoughness:.12});
  wine.name='Burgundy lacquer';
  const hoop=mat('Black cherry hoops',0x601822,.38,.23,{map:burl});
  const chrome=mat('Nickel',0xe0e5ed,.88,.19), satin=mat('Brushed steel',0x939eaa,.72,.32);
  const dark=mat('Black chrome',0x292c35,.63,.26), black=mat('Rubber',0x101118,.08,.68);
  const skin=mat('Ivory coated head',0xf3ebdb,.02,.49);
  const kickSkin=mat('Resonant head',0xfff8ec,.025,.39);
  const ink=mat('Graphite print',0x15151d,.17,.48);
  const brass=mat('Bronze bell',0xe4a540,.79,.28);
  const bronze=mat('Lathed B20 bronze',0xffc14e,.72,.315,{map:spun,bumpMap:spun,bumpScale:.00014,side:T.DoubleSide});
  const lightGold=mat('Polished brass',0xffdc84,.76,.22);
  const cableMat=mat('Signal cables',0x0b0b10,.06,.77);
  const grille=mat('Microphone mesh',0x696d73,.54,.36,{map:mesh});
  const wood=mat('Hickory',0xedb878,.06,.42), leather=mat('Drum throne',0x211f26,.09,.43);
  // Bake static parts into a single indexed geometry for each finish.
  let frame=new T.Matrix4();
  const quat=(axis,to)=>new T.Quaternion().setFromUnitVectors(axis,to.clone().normalize());
  function local(p,up,fn) {
    const last=frame;
    frame=frame.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(quat(Y,up)).setPosition(p));
    fn();frame=last;
  }
  function put(g,m,p=V(),q=new T.Quaternion()) {
    const mx=frame.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p));
    g.applyMatrix4(mx);
    if(!batches.has(m)) batches.set(m,{p:[],n:[],uv:[],ix:[]});
    const a=batches.get(m), off=a.p.length/3;
    for(const [arr,key] of [[a.p,'position'],[a.n,'normal'],[a.uv,'uv']]){
      const data=g.attributes[key].array;for(let j=0;j<data.length;j++)arr.push(data[j]);
    }
    if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i++)a.ix.push(ix[i]+off)}
    else for(let i=0;i<g.attributes.position.count;i++)a.ix.push(off+i);
    g.dispose();
  }
  function cyl(x,y,z,r,h,m,s=16,top=r,open=false){
    put(new T.CylinderGeometry(top,r,h,s,1,open),m,V(x,y,z));
  }
  function box(p,w,h,d,m,yaw=0){
    put(new T.BoxGeometry(w,h,d),m,p,new T.Quaternion().setFromAxisAngle(Y,yaw));
  }
  function rod(a,b,r,m,s=10,rb=r){
    const axis=b.clone().sub(a);
    put(new T.CylinderGeometry(rb,r,axis.length(),s),m,a.clone().lerp(b,.5),quat(Y,axis));
  }
  function orb(p,r,m,s=10){put(new T.SphereGeometry(r,s,6),m,p)}
  function ring(p,r,t,m,s=48,axis=Y,k=6){
    put(new T.TorusGeometry(r,t,k,s),m,p,quat(Z,axis));
  }
  function cord(path,r=.003,m=cableMat,n=24){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(path),n,r,6,false),m);
  }
  function lathe(points,m,segments=56) {
    put(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),segments),m);
  }
  function polar(t,r,y){return V(r*sin(t),y,r*cos(t))}
  function foot(a,b){
    rod(a,b,.0095,satin,9);
    rod(a.clone().lerp(b,.78),b,.016,black,10,.014);
  }
  function tripod(x,z,height,reach=.28,angle=0,m=chrome){
    const y=Math.min(.295,height*.5);
    cyl(x,height*.47,z,.014,height*.94,m,12);
    cyl(x,height*.78,z,.0105,height*.44,m,12);
    for(const h of [y*.30,y,height*.56,height*.93]){
      cyl(x,h,z,.019,.026,dark,12);cyl(x,h+.013,z,.0185,.006,satin,12);
    }
    for(let i=0;i<3;i++){
      const a=i*tau/3+angle;
      const end=polar(a,reach,.014).add(V(x,0,z)),base=V(x,y,z);
      foot(base,end);
      rod(V(x,.30*y,z),base.clone().lerp(end,.67),.0057,m,7);
    }
    rod(V(x,height*.55,z),V(x+.043,height*.55,z),.004,chrome,7);
    box(V(x+.045,height*.55,z),.008,.028,.012,dark);
  }
  // The drums share local +Y along the shell; the kick rotates that axis into +Z.
  function drum(p,n,r,h,lugs,kick=false,snare=false) {
    local(p,n,()=>{
      let m=kick?72:48;
      cyl(0,0,0,r,h,wine,m,r,true);
      for (const end of [-1,1]){
        let edge=end*h/2;
        cyl(0,edge,0,r-.003,.008,kick?kickSkin:skin,m);
        cyl(0,edge,0,r+.005,.017,satin,m,r+.005,true);
        if(kick) cyl(0,edge+.012*end,0,r+.011,.047,hoop,m,r+.011,true);
        const lip=edge+end*(kick?.034:.014);
        ring(V(0,lip),r+.007,kick?.006:.005,chrome,m);
        ring(V(0,edge+end*.007),r-.005,.0026,kick?dark:chrome,m);
        ring(V(0,edge-end*.014),r+.002,.0021,kick?brass:dark,m);
        for(let i=0;i<lugs;i++){
          const t=(i+.5)*tau/lugs;
          const y=end*(kick?h*.255:h*(snare?.168:.226)),rr=r+.015;
          const block=polar(t,r+.009,y);
          box(block,.021,snare?.032:.049,.021,chrome,t);
          box(polar(t,r+.0203,y),.013,snare?.019:.032,.0036,dark,t);
          rod(polar(t,rr,y),polar(t,rr,lip),.0041,chrome,8);
          const clamp=polar(t,r+.009,lip-end*.008);
          box(clamp,.021,.016,.025,chrome,t);
          const bolt=polar(t,rr,lip+end*.005);
          cyl(bolt.x,bolt.y,bolt.z,.006,.013,satin,6);
        }
      }
      if(snare){
        ring(V(),r+.002,.0028,chrome,m);
        for(let j=-8;j<=8;j++)rod(V(j*.0033,-h/2-.005,-r+.01),V(j*.0033,-h/2-.005,r-.01),.00077,satin,5);
        box(V(.009,0,r+.018),.036,.072,.022,chrome);
        rod(V(.015,.018,r+.026),V(.044,.058,r+.038),.0055,dark);
      }
      // Small cast badges and shell vent.
      if(!kick){
        box(V(0,0,r+.002),.043,.026,.005,brass);
        box(V(0,0,r+.005),.037,.020,.003,dark);
        orb(V(0,0,r+.006),.007,lightGold);
        ring(V(0,.032,r+.001),.006,.002,chrome,15,Z);
      }
    });
  }
  const K=V(0,.345,.277);
  drum(K,Z,.316,.481,10,true);
  // Painted sound-wave emblem and inset port, flush with the audience head.
  const face=.522;
  for(let j=-6;j<=6;j++){
    const u=j*.019,half=[.066,.034,.052,.026,.037,.017,.008][Math.abs(j)];
    const lo=V(u,.377-half,face),hi=V(u,.377+half,face);
    const c=j===0?hoop:ink;
    rod(lo,hi,.005,c,8);orb(lo,.005,c,8);orb(hi,.005,c,8);
  }
  rod(V(.147,.196,face-.002),V(.147,.196,face+.003),.056,black,48);
  ring(V(.147,.196,face+.004),.055,.005,dark,48,Z);
  ring(V(.147,.196,face+.005),.051,.0015,satin,48,Z);
  for(const s of [-1,1]){
    const anchor=V(s*.293,.249,.392),tip=V(s*.407,.016,.505);
    orb(anchor,.025,chrome);
    rod(anchor,tip,.013,chrome);
    foot(anchor.clone().lerp(tip,.47),tip);
  }
  // Kick pedal and double-chain drive.
  box(V(0,.011,-.144),.102,.019,.324,black);
  box(V(0,.024,-.256),.094,.018,.077,satin);
  for(const s of [-1,1])rod(V(s*.045,.024,-.048),V(s*.045,.154,-.048),.009,dark);
  rod(V(-.06,.154,-.048),V(.06,.154,-.048),.012,chrome);
  rod(V(0,.154,-.048),V(0,.328,-.021),.005,chrome);
  rod(V(0,.328,-.035),V(0,.328,.018),.022,skin,18);
  function pedal(x,z){
    const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),-.23);
    put(new T.BoxGeometry(.079,.013,.22),satin,V(x,.054,z),q);
    for(let i=-2;i<=2;i++)rod(V(x+i*.012,.04,z-.086),V(x+i*.012,.081,z+.088),.0037,black,6);
  }
  pedal(0,-.157);
  for(let i of [-1,1])rod(V(i*.008,.080,-.055),V(i*.008,.151,-.062),.004,dark);
  // Rack, floor and snare drums.
  cyl(0,.665,.242,.044,.024,chrome);
  cyl(0,.735,.242,.019,.15,chrome);
  for(const s of [-1,1]){
    const joint=V(s*.218,.661,.171);
    rod(V(0,.747,.242),joint,.014,satin);
    orb(joint,.023,dark);rod(joint,V(s*.218,.81,.171),.014,chrome);
  }
  drum(V(-.218,.889,.168),V(.113,1,-.29),.185,.324,8);
  drum(V(.218,.886,.168),V(-.117,1,-.31),.165,.285,8);
  const fx=-.656,fz=-.185;
  drum(V(fx,.588,fz),Y,.226,.446,8);
  for(let j=0;j<3;j++){
    const a=tau*j/3+.45,p=polar(a,.242,.544).add(V(fx,0,fz));
    const elbow=V(p.x,.195,p.z),tip=polar(a,.318,.015).add(V(fx,0,fz));
    rod(p,elbow,.008,chrome);foot(elbow,tip);
    box(p,.032,.061,.026,satin,a);
  }
  tripod(.356,-.329,.645,.207,.39);
  const sn=V(.356,.751,-.329),snUp=V(-.079,1,.051);
  drum(sn,snUp,.191,.138,10,false,true);
  for(let j=0;j<3;j++){
    const tip=polar(j*tau/3,.198,.684).add(V(sn.x,0,sn.z));
    rod(V(sn.x,.622,sn.z),tip,.007,chrome);orb(tip,.012,black);
  }
  local(sn,snUp,()=>{
    for(const s of [-1,1]){
      let a=V(-.173,.095,s*.087),b=V(.183,.095,s*-.104);
      if(s>0){a.y+=.013;b.y+=.014}
      const m=a.clone().lerp(b,.795);
      rod(a,m,.0072,wood);rod(m,b,.0072,wood,10,.0038);orb(b,.0061,wood);
      rod(a.clone().lerp(m,.18),a.clone().lerp(m,.207),.0074,dark);
    }
  });
  tripod(-.024,-.77,.553,.241,.10);
  cyl(-.024,.58,-.77,.188,.095,leather,48);
  ring(V(-.024,.616,-.77),.18,.013,leather,48);
  ring(V(-.024,.588,-.77),.189,.0023,hoop,48);
  ring(V(-.024,.535,-.77),.179,.006,satin,48);
  // Spun cymbals with a rolled edge, a shallow bow, a domed bell and felt washers.
  function cymbal(p,up,r,pair=false){
    local(p,up,()=>{
      const profile=[[1,0],[.965,.012],[.895,.027],[.785,.043],[.672,.057],[.573,.068],[.43,.084],[.32,.096],[.256,.102],[.222,.119],[.192,.155],[.152,.186],[.108,.198],[.068,.204],[.036,.207]];
      function plate(sign,offset){
        lathe(profile.map(([u,v])=>[u*r,offset+sign*v*r]),bronze,72);
        ring(V(0,offset),r,.0015,lightGold,72, Y,5);
        ring(V(0,offset+sign*.096*r),r*.32,.00105,brass,64,Y,5);
        ring(V(0,offset+sign*.043*r),r*.785,.00074,brass,64,Y,4);
      }
      plate(1,0);
      if(pair)plate(-1,-.012);
      const y=r*.205;
      cyl(0,y-.015,0,.027,.019,black);
      cyl(0,y+.008,0,.021,.015,black);
      cyl(0,y+.018,0,.019,.004,chrome);
      cyl(0,y+.027,0,.009,.019,dark,8);
      box(V(0,y+.035),.044,.008,.008,satin,.37);
      cyl(0,y*.5,0,.006,y+.043,chrome);
      if(pair)cyl(0,y+.069,0,.004,.132,chrome);
    });
  }
  function boomCym(x,z,h,reach,p,up,r,angle) {
    tripod(x,z,h,reach,angle);
    const hub=V(x,h,z),target=p.clone().addScaledVector(up.clone().normalize(),-.066);
    const end=hub.clone().lerp(target,-.338);
    rod(end,target,.009,chrome);rod(target,p,.0098,satin);
    rod(end,end.clone().lerp(hub,.43),.016,dark);orb(target,.018,chrome);
    rod(hub.clone().add(V(-.021)),hub.clone().add(V(.021)),.026,dark,14);
    rod(hub,hub.clone().add(V(0,.033,.036)),.004,chrome);
    cymbal(p,up,r);
  }
  boomCym(-1.01,.309,1.223,.307,V(-.685,1.594,.389),V(.19,1,-.24),.288,.41);
  boomCym(1.053,.299,1.278,.314,V(.749,1.694,.342),V(-.21,1,-.18),.265,-.28);
  boomCym(-1.127,-.302,1.018,.285,V(-.967,1.194,-.199),V(.26,1,-.105),.303,PI);
  boomCym(-.437,.472,.982,.241,V(-.08,1.294,.429),V(.06,1,-.135),.153,.06);
  tripod(.761,-.255,1.066,.194,-.37);
  cymbal(V(.761,1.066,-.255),Y,.196,true);
  box(V(.761,.012,-.40),.092,.012,.31,black);
  pedal(.761,-.40);
  rod(V(.761,.074,-.294),V(.761,.175,-.255),.006,chrome);
  // Dynamic microphones. The capsule end of every body points towards the source.
  function mic(p,dir,size=1,condenser=false) {
    local(p,dir,()=>{
      const r=size*(condenser?.012:.023);
      cyl(0,-.024*size,0,r*.76,.112*size,dark,16,r*.955);
      cyl(0,-.083*size,0,r*.68,.023*size,satin);
      cyl(0,-.098*size,0,r*.55,.016*size,black);
      cyl(0,.033*size,0,r*1.10,.011*size,satin);
      cyl(0,.055*size,0,r*1.115,.036*size,grille,20,r*.99);
      cyl(0,.075*size,0,r*.99,.005*size,dark);
      cyl(0,.078*size,0,r*.82,.002*size,grille);
      cyl(0,-.008*size,0,r*1.18,.019*size,black);
      cyl(0,.023*size,0,r*.983,.003*size,brass);
    });
    return p.clone().addScaledVector(dir.clone().normalize(),-.104*size);
  }
  for(const s of [-1,1]){
    const x=s*1.398,z=-.546;
    tripod(x,z,1.705,.295,.23,dark);
    const hub=V(x,1.705,z),p=V(s*.569,2.015,-.155),end=hub.clone().lerp(p,-.239);
    const dir=V(-s*.36,-1,.12);
    rod(hub.clone().add(V(0,0,-.017)),hub.clone().add(V(0,0,.017)),.028,black,14);
    rod(end,p,.009,dark);
    rod(end,end.clone().lerp(hub,.51),.017,black);
    rod(p.clone().add(V(-.021)),p.clone().add(V(.021)),.011,satin);
    const tail=mic(p,dir,1.019,true);
    cord([tail,tail.clone().add(V(.065*s,.066,-.023)),p.clone().lerp(hub,.28).add(V(0,-.014,.018)),p.clone().lerp(hub,.68).add(V(0,-.054,.018)),hub.clone().add(V(.015*s,-.015,.024)),V(x+.025*s,1.50,z),V(x+.024*s,.735,z),V(x+.069*s,.067,z),V(x+.102*s,.008,z-.112)],.0036,cableMat,44);
    cord([V(x+.102*s,.008,z-.112),V(x+.166*s,.005,z-.244),V(x+.092*s,.004,z-.355),V(x-.184*s,.005,-.964),V(.813*s,.004,-1.011)],.0037);
  }
  // Clip mounts on the rack/floor toms and snare.
  for(const [p,up,r,h,s] of [[V(-.218,.889,.168),V(.113,1,-.29),.185,.324,-1],
    [V(.218,.886,.168),V(-.117,1,-.31),.165,.285,1],[V(fx,.588,fz),Y,.226,.446,-1],[sn,snUp,.191,.138,1]]){
    local(p,up,()=>{
      const lip=V((r+.013)*s,h/2,.034),base=lip.clone().add(V(.038*s,.092,.01));
      const head=V((r-.043)*s,h/2+.112,.035);
      box(lip,.04,.054,.029,black);rod(lip,base,.007,dark);rod(base,head,.006,dark);
      const tail=mic(head,V(-.49*s,-1,-.2),.724);
      cord([tail,base.clone().add(V(.018*s,.058,.022)),lip.clone().add(V(.058*s,.012,.042)),V((r+.034)*s,0,.068),V((r+.033)*s,-h*.56,.026),V(r*.59*s,-h*.76,-.017)]);
    });
  }
  tripod(.432,.824,.202,.163,0,dark);
  const kickMic=V(.171,.199,.695);
  rod(V(.432,.202,.824),kickMic,.009,dark);
  const xlr=mic(kickMic,V(-.23,-.035,-1),1.23);
  cord([xlr,V(.225,.193,.901),V(.344,.119,.922),V(.513,.007,.858),V(.668,.005,.746),V(.768,.005,.677),V(1.011,.005,.582),V(1.326,.004,.295),V(1.469,.005,-.043),V(1.447,.006,-.673)],.004,cableMat,49);
  for(const [material,b] of batches) {
    // Keep the flexible cable jackets and stand ends on the floor.
    for(let i=1;i<b.p.length;i+=3)b.p[i]=Math.max(b.p[i],0);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geo.setIndex(b.ix);geo.computeBoundingSphere();
    const shape=new T.Mesh(geo,material);
    shape.name=material.name;shape.castShadow=true;shape.receiveShadow=true;
    group.add(shape);
  }
  return group;
}
