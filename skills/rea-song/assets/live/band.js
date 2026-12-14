// Static, metre-scale props. Build each instrument in local coordinates, then
// batch by material so the fine hardware does not cost a draw call per piece.
function createBand(THREE, kind) {
  'use strict';
  const T=THREE, pi=Math.PI, tau=pi*2, V=(...p)=>new T.Vector3(...p);
  const root=new T.Group();
  function mat(color,metalness=.1,roughness=.45,opt={}){
    return new T.MeshStandardMaterial({color,metalness,roughness,...opt});
  }
  const nickel=mat(0xe1e6e9,.86,.22), steel=mat(0xb4bfce,.80,.32),
    alloy=mat(0x647079,.72,.32), gun=mat(0x292f38,.56,.36),
    gold=mat(0xe3ae61,.82,.27), brass=mat(0x956238,.74,.26),
    edge=mat(0x12161c,.18,.34), abs=mat(0x16181b,.13,.6),
    rubber=mat(0x0e1015,.06,.74), inset=mat(0x05070b,.06,.83),
    bone=mat(0xffeaca,.22,.34), blackWire=mat(0x131314,.1,.38);
  function node(parent,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.set(rx,ry,rz);return g;
  }
  function put(p,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const a=new T.Mesh(g,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);p.add(a);return a;
  }
  function box(p,m,x,y,z,w,h,d,r=0,steps=2){
    if(!r)return put(p,new T.BoxGeometry(w,h,d),m,x,y,z);
    r=Math.min(r,w*.499,h*.499,d*.499);
    // Rounded cuboid, with vertices only at the edges and corners.
    const n=steps*2+1,geo=new T.BoxGeometry(1,1,1,n,n,n),
      pos=geo.attributes.position,norm=geo.attributes.normal;
    const sizes=[w,h,d],u=V(),core=V(),a=V();
    for(let i=0;i<pos.count;i++){
      u.fromBufferAttribute(pos,i);
      for(let k=0;k<3;k++){
        const value=u.getComponent(k),s=Math.sign(value),c=(sizes[k]/2-r)*s;
        core.setComponent(k,c);
        a.setComponent(k,s*Math.max(0,Math.round((Math.abs(value)*n-.5)))/steps);
      }
      a.normalize();u.copy(core).addScaledVector(a,r);
      pos.setXYZ(i,u.x,u.y,u.z);norm.setXYZ(i,a.x,a.y,a.z);
    }
    return put(p,geo,m,x,y,z);
  }
  function cyl(p,m,x,y,z,r,h,axis='y',n=24,rt=r){
    return put(p,new T.CylinderGeometry(rt,r,h,n),m,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?-pi/2:0);
  }
  function bar(p,m,r,from,to,segments=12){
    const a=V(...from),b=V(...to),dir=b.clone().sub(a),c=a.clone().lerp(b,.5);
    const o=cyl(p,m,c.x,c.y,c.z,r,dir.length(),'y',segments);
    o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o;
  }
  function oval(p,m,x,y,z,w,h,d,n=18){
    const o=put(p,new T.SphereGeometry(1,n,Math.max(6,n>>1)),m,x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function ring(p,m,x,y,z,R,r,axis='z',n=48){
    return put(p,new T.TorusGeometry(R,r,7,n),m,x,y,z,axis==='y'?pi/2:0,axis==='x'?pi/2:0);
  }
  function hose(p,m,r,points,n=40,k=8){
    let curve=new T.CatmullRomCurve3(points.map(v=>V(...v)));
    const geo=new T.TubeGeometry(curve,n,r,k,false);
    if(m===blackWire){
      // Let the cable settle flat even where the spline slopes into a loop.
      const pos=geo.attributes.position;
      for(let i=0;i<=n;i++){
        const dy=Math.max(0,r+.00015-curve.getPointAt(i/n).y);
        for(let j=i*(k+1);j<(i+1)*(k+1);j++)pos.setY(j,pos.getY(j)+dy);
      }
    }
    return put(p,geo,m);
  }
  function lathe(p,m,x,y,z,profile,axis='y',n=48){
    const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n);
    return put(p,g,m,x,y,z,axis==='z'?pi/2:0);
  }
  function plate(p,m,shape,z,thick,r=.002,segments=8){
    const g=new T.ExtrudeGeometry(shape,{depth:thick,curveSegments:segments,bevelEnabled:r>0,
      bevelThickness:r,bevelSize:r,bevelSegments:3});
    return put(p,g,m,0,0,z);
  }
  function screw(p,x,y,z,s=.005,m=nickel){
    cyl(p,m,x,y,z,s,s*.45,'z',10);
    box(p,gun,x,y,z+s*.23,s*1.4,s*.28,s*.086).rotation.z=x*7.4-y*12.1;
  }
  function winding(x,z,r,turns,phase,dir=1){
    const points=[];
    for(let i=0;i<=turns*16;i++){
      const a=phase+dir*i*tau/16,b=r-.0014*i;
      points.push([x+b*Math.cos(a),.008+.00022*i,z+b*.74*Math.sin(a)]);
    }
    return points;
  }

  if(['nylon','acoustic','perc'].includes(kind)){
    createAcoustics(T,kind,root,{mat,node,put,box,cyl,bar,oval,ring,hose,lathe,plate,screw,winding,
      nickel,steel,alloy,gun,gold,brass,edge,abs,rubber,inset,bone,blackWire});
  }

  if(kind==='mic'){
    const p=root, silver=mat(0xdfe3e1,.72,.265), cloth=mat(0x20212a,.29,.72);
    // Stepped weighted cast base with a nickel accent and telescoping column.
    lathe(p,gun,0,0,0,[[0,.003],[.195,.003],[.207,.008],[.212,.023],[.207,.033],
      [.194,.042],[.123,.052],[.09,.059],[.067,.074],[.048,.076],[0,.076]],'y',64);
    ring(p,nickel,0,.031,0,.205,.004,'y');
    ring(p,alloy,0,.046,0,.158,.0028,'y');
    cyl(p,rubber,0,.005,0,.192,.010,'y',48);
    cyl(p,edge,0,.126,0,.04,.102,'y',24,.029);
    cyl(p,gold,0,.086,0,.042,.014);
    cyl(p,steel,0,.173,0,.031,.011);
    cyl(p,alloy,0,.548,0,.021,.75);
    cyl(p,nickel,0,1.203,0,.015,.566);
    for(const [y,h,r,m] of [[.9,.019,.027,gold],[.952,.094,.029,edge],[1.005,.012,.026,steel],
      [1.422,.07,.025,gun],[1.453,.015,.032,gold],[1.466,.014,.03,nickel]]){
      cyl(p,m,0,y,0,r,h);
    }
    for(let i=0;i<8;i++)ring(p,gun,0,.917+i*.01,0,.029,.00165,'y',24);
    cyl(p,steel,.034,.964,0,.008,.038,'x');
    cyl(p,edge,.053,.964,0,.017,.022,'x',12);
    // Hinged yoke with isolation bushings.
    const profile=[[-.173,1.652,0],[-.173,1.54,0],[-.169,1.501,0],
      [-.142,1.476,0],[-.103,1.472,0],[.103,1.472,0],[.142,1.476,0],
      [.169,1.501,0],[.173,1.54,0],[.173,1.652,0]];
    hose(p,silver,.015,profile,44,12);
    for(const side of [-1,1]){
      cyl(p,gun,side*.148,1.652,0,.028,.045,'x');
      cyl(p,silver,side*.174,1.652,0,.032,.024,'x',32);
      cyl(p,gold,side*.19,1.652,0,.021,.012,'x');
      cyl(p,alloy,side*.198,1.652,0,.013,.011,'x',6);
    }
    // Art-deco microphone. Both grilles wrap around the rounded sides.
    const h=node(p,0,1.663,0,-.119,-.042,0);
    box(h,silver,0,0,0,.279,.336,.193,.066,5);
    box(h,cloth,0,0,0,.284,.288,.201,.060,5);
    for(let i=-4;i<=4;i++){
      const y=i*.028;
      const w=.291-(Math.abs(i)===4?.005:0);
      const rr=.060;
      const points=[];
      for(let k=0;k<4;k++){
        for(let j=0;j<=7;j++){
          const a=k*pi/2+j*pi/14;
          points.push([(k===0||k===3?1:-1)*(w*.5-rr)+rr*Math.cos(a),
            y,(k<2?1:-1)*(.104-rr)+rr*Math.sin(a)]);
        }
      }
      // A single continuous, flattened chrome band around each slot.
      const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(x,0,z)),true,'centripetal');
      const band=new T.TubeGeometry(path,68,.0051,8,true);band.scale(1,1.43,1);
      put(h,band,silver,0,y,0);
    }
    for(const face of [-1,1]){
      box(h,silver,0,0,face*.101,.033,.284,.022,.009,3);
      for(const s of [-1,1]){
        box(h,steel,s*.052,face*.139,0,.014,.051,.153,.006).rotation.x=.05;
        box(h,gun,s*.041,face*.167,0,.019,.005,.096,.002);
        box(h,gun,s*.013,face*.167,0,.017,.005,.096,.002);
      }
      // Fine perforated cloth texture behind the shutters.
      for(let u=-.08;u<.082;u+=.0055){
        bar(h,inset,.00076,[u,-.099,face*.10045],[u,.099,face*.10045],5);
      }
      for(let i=-4;i<4;i++){
        bar(h,inset,.00071,[-.082,(i+.5)*.028,.10045*face],[.082,(i+.5)*.028,.10045*face],5);
      }
    }
    cyl(h,gold,0,-.067,.112,.027,.008,'z',32);
    cyl(h,edge,0,-.067,.117,.0215,.004,'z');
    for(let i=-2;i<=2;i++)box(h,gold,.006*i,-.067,.120,.003,.026-.007*Math.abs(i),.002);
    for(const y of [-.118,.111])screw(h,0,y,.112,.004,alloy);
    box(h,alloy,0,.002,-.112,.054,.128,.011,.005);
    box(h,inset,0,.002,-.119,.025,.084,.005,.002);
    box(h,steel,0,.024,-.124,.023,.03,.006,.002);
    cyl(h,gun,0,-.164,-.057,.024,.035);
    cyl(h,nickel,0,-.196,-.057,.021,.043);
    cyl(h,rubber,0,-.227,-.057,.013,.026,'y',14,.019);
    hose(p,blackWire,.0068,[[0,1.434,-.033],[.03,1.389,-.052],[.087,1.295,-.092],
      [.076,1.182,-.071],[.022,1.039,-.031],[.012,.825,-.027],[-.017,.612,-.023],
      [-.026,.39,.003],[-.082,.214,.022],[-.203,.058,.094],[-.274,.008,.118],
      [-.401,.008,.077],...winding(-.606,.259,.214,1.5,-pi/2,-1),
      [-.36,.01,.369],[-.177,.009,.462],[.12,.008,.446],[.39,.008,.28],
      [.638,.008,.097],[.736,.008,-.131],[.835,.008,-.34],[.94,.008,-.424]],162,8);
    for(const y of [.74,1.036])cyl(p,abs,0,y,0,.034,.017);
    bar(p,gun,.011,[.935,.011,-.42],[.989,.011,-.455]);
    bar(p,nickel,.006,[.989,.011,-.455],[1.018,.011,-.474]);
  }
  if(kind==='bass'){
    const p=root, tolex=mat(0x24252a,.09,.78), surf=mat(0x101116,.045,.8),
      cone=mat(0x303338,.19,.75,{side:T.DoubleSide}), surround=mat(0x17191c,.12,.71),
      maple=mat(0xd39c60,.08,.35), rose=mat(0x3d1c14,.08,.38),
      lacquer=mat(0x220f0c,.16,.20), ivory=mat(0xeacda0,.28,.36);
    // Bass cabinet, recessed baffle, four baffled drivers and road hardware.
    const amp=node(p,.491,0,-.18,0,-.113,0);
    const wid=1.04;
    for(const x of [-.416,.416])for(const z of [-.208,.208])
      cyl(amp,rubber,x,.034,z,.057,.068,'y',16,.064);
    box(amp,tolex,0,.581,0,wid,1.04,.614,.041,3);
    box(amp,gun,0,.581,.304,.987,.984,.034,.016);
    box(amp,surf,0,.581,.323,.960,.958,.02,.009);
    for(const s of [-1,1]){
      box(amp,steel,s*.485,.581,.321,.007,.941,.011);
      box(amp,steel,0,.581+s*.485,.321,.941,.007,.011);
      for(const t of [-1,1]){
        for(const q of [-1,1]){
          box(amp,gun,s*.477,.581+t*.479,q*.268,.091,.086,.089,.025);
          if(q===1)screw(amp,s*.497,.581+t*.487,.314,.006,alloy);
        }
      }
      // Flush side handles.
      box(amp,edge,s*.52,.794,0,.02,.181,.296,.009);
      box(amp,inset,s*.531,.794,0,.008,.135,.241,.003);
      bar(amp,alloy,.021,[s*.548,.798,-.122],[s*.548,.798,.122]);
      for(const z of [-.124,.124])bar(amp,gun,.025,[s*.521,.795,z],[s*.55,.795,z]);
    }
    for(const x of [-.235,.235])for(const y of [.346,.816]){
      const sp=node(amp,x,y,.337);
      cyl(sp,inset,0,0,0,.224,.014,'z',56);
      ring(sp,alloy,0,0,.011,.219,.0045);
      ring(sp,edge,0,0,.014,.207,.009);
      lathe(sp,cone,0,0,0,[[.063,.007],[.10,.011],[.15,.022],[.18,.039],[.192,.042]],'z');
      ring(sp,surround,0,0,.032,.187,.014);
      ring(sp,edge,0,0,.019,.196,.005);
      for(let i=0;i<5;i++)ring(sp,surround,0,0,.017+i*.0038,.128+i*.0108,.0015,'z',36);
      oval(sp,gun,0,0,.002,.075,.075,.052,24);
      ring(sp,rubber,0,0,.013,.073,.0038);
      for(let j=0;j<8;j++){
        const a=(j+.5)*pi/4;
        screw(sp,.207*Math.cos(a),.207*Math.sin(a),.025,.0057,alloy);
      }
    }
    // Matching valve-style amplifier head with ribbed knobs and grille.
    for(const x of [-.323,.323])for(const z of [-.121,.145])
      cyl(amp,rubber,x,1.118,z,.034,.042,'y',14);
    box(amp,edge,0,1.265,0,.842,.267,.449,.031,3);
    box(amp,brass,0,1.258,.222,.788,.179,.016,.007);
    box(amp,gun,0,1.258,.232,.776,.163,.009,.004);
    box(amp,edge,.015,1.303,.238,.458,.029,.006);
    for(let n=0;n<34;n++)box(amp,alloy,-.205+n*.0133,1.303,.242,.003,.025,.004);
    for(let n=0;n<8;n++){
      const x=-.213+n*.067;
      const ctl=node(amp,x,1.222,.238,0,0,Math.sin(n*5.12)*1.62);
      cyl(ctl,alloy,0,0,.007,.028,.012,'z');
      cyl(ctl,edge,0,0,.023,.023,.033,'z',16,.021);
      cyl(ctl,n===7?gold:nickel,0,0,.04,.019,.003,'z',20);
      box(ctl,gun,0,.011,.042,.003,.015,.002);
      for(let j=0;j<7;j++){
        const angle=(j-3)*.62;
        box(amp,ivory,x+.03*Math.sin(angle),1.222+.03*Math.cos(angle),.238,.0017,.004,.001).rotation.z=-angle;
      }
    }
    box(amp,inset,.329,1.273,.239,.047,.061,.012,.004);
    box(amp,mat(0x9c281c,.26,.28),.329,1.273,.251,.035,.048,.014,.003).rotation.x=.21;
    for(const x of [-.326,-.278]){
      cyl(amp,nickel,x,1.248,.24,.018,.014,'z',6);
      cyl(amp,inset,x,1.248,.249,.010,.005,'z');
    }
    cyl(amp,gold,-.326,1.248,.277,.011,.058,'z');
    cyl(amp,edge,-.326,1.248,.321,.012,.042,'z');
    box(amp,inset,0,1.261,-.222,.69,.173,.01);
    for(let i=0;i<37;i++)box(amp,alloy,-.323+i*.018,1.265,-.23,.005,.145,.008);
    for(const y of [.291,.941])for(const x of [-.395,.395])cyl(amp,alloy,x,y,-.307,.011,.007,'z',10);
    box(amp,gun,0,.711,-.308,.185,.172,.022,.009);
    for(const x of [-.046,.046]){
      cyl(amp,steel,x,.715,-.323,.027,.01,'z',6);
      cyl(amp,inset,x,.715,-.33,.019,.006,'z');
    }
    hose(amp,abs,.018,[[-.158,1.405,0],[-.133,1.434,0],[-.084,1.448,0],[.084,1.448,0],[.133,1.434,0],[.158,1.405,0]],24);
    for(const x of [-.165,.165])box(amp,alloy,x,1.4,0,.069,.018,.055,.007);
    // Foldable padded cradle and offset neck support.
    for(const s of [-1,1]){
      const x=-.475+s*.253;
      bar(p,edge,.018,[-.49,.47,.116],[x,.022,.44]);
      bar(p,rubber,.025,[x,.025,.443],[x+s*.011,.025,.48]);
      bar(p,alloy,.011,[-.477,.191,.11],[x-s*.087,.168,.332]);
    }
    bar(p,edge,.022,[-.477,.44,.115],[-.476,.024,-.238]);
    bar(p,rubber,.025,[-.476,.025,-.212],[-.476,.025,-.272]);
    bar(p,gun,.021,[-.444,.124,.122],[-.57,.702,.108]);
    bar(p,alloy,.014,[-.573,.687,.106],[-.704,1.164,.084]);
    for(const s of [-1,1]){
      const x=-.386+s*.147;
      const bottom=s===1?.133:.103;
      hose(p,rubber,.017,[[-.457,.253,.123],[x,.195,.193],[x,bottom,.311],
        [x,bottom,.416],[x,bottom+.062,.443]],22);
      const xx=-.705+s*.061;
      hose(p,rubber,.015,[[-.70,1.167,.079],[xx,1.167,.133],[xx,1.17,.238],[xx,1.207,.271]],17);
    }
    // Carved asymmetrical solid body. Face UVs are in the same coordinates as
    // the wood, so the grain follows the arch instead of the UVs of a stock box.
    const g=node(p,-.369,.158,.351,-.137,.112,.287);
    const contour=new T.Shape();
    contour.moveTo(-.008,0);
    for(const pts of [
      [-.136,-.009,-.227,.055,-.229,.176],[-.237,.267,-.162,.315,-.168,.391],
      [-.175,.459,-.186,.503,-.15,.59],[-.135,.633,-.104,.654,-.091,.618],
      [-.076,.575,-.099,.496,-.057,.471],[-.023,.449,.018,.473,.059,.463],
      [.096,.455,.095,.387,.146,.408],[.18,.421,.185,.491,.207,.462],
      [.231,.417,.174,.355,.168,.304],[.163,.245,.241,.203,.231,.125],
      [.219,.036,.125,.006,-.008,0]])contour.bezierCurveTo(...pts);
    const W=320,H=480,data=new Uint8Array(W*H*4);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const x=(i/W-.5)*.54,y=j/H*.72-.03;
      const v=190*x+1.7*Math.sin(y*12+x*15)+4*y;
      const grain=Math.sin(v)*6+Math.sin(v*3.27)*3.8+Math.cos(v*7.3)*3+Math.sin(130*y+2*Math.sin(x*36))*5;
      const radius=Math.sqrt((x/.244)**2+((y-.235)/.376)**2);
      const t=Math.min(1,Math.max(0,(radius-.43)*1.73));
      const amber=[245,145,40],wine=[139,37,9],rim=[52,9,7];
      const a=(j*W+i)*4;
      for(let k=0;k<3;k++){
        const base=t<.56?amber[k]+(wine[k]-amber[k])*t/.56:wine[k]+(rim[k]-wine[k])*(t-.56)/.44;
        data[a+k]=Math.min(255,Math.max(1,base+grain*(1-.45*t)*(k===2?.3:1)));
      }
      data[a+3]=255;
    }
    const tex=new T.DataTexture(data,W,H,T.RGBAFormat);
    tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
    const finish=mat(0xffffff,.095,.203,{map:tex});
    const body=plate(g,finish,contour,-.033,.066,.014,10);
    const att=body.geometry.attributes;
    for(let i=0;i<att.position.count;i++){
      att.uv.setXY(i,.5+att.position.getX(i)/.54,(att.position.getY(i)+.03)/.72);
    }
    // Small black pickguard with contrasting edge binding.
    const guard=new T.Shape();guard.moveTo(.02,.454);
    guard.bezierCurveTo(.062,.458,.075,.394,.146,.392);
    guard.bezierCurveTo(.187,.39,.186,.409,.196,.426);
    guard.bezierCurveTo(.191,.381,.146,.346,.148,.302);
    guard.bezierCurveTo(.142,.223,.213,.205,.181,.135);
    guard.bezierCurveTo(.164,.099,.122,.113,.105,.159);
    guard.bezierCurveTo(.077,.227,.003,.176,-.056,.219);
    guard.bezierCurveTo(-.087,.244,-.064,.336,-.07,.375);
    guard.bezierCurveTo(-.077,.42,-.101,.445,-.086,.51);
    guard.bezierCurveTo(-.085,.448,-.051,.449,.02,.454);
    plate(g,ivory,guard,.047,.002,.002,6);
    plate(g,lacquer,guard,.051,.002,.0006,6);
    for(const [x,y] of [[-.058,.421],[.057,.421],[-.062,.255],[.117,.281],[.148,.163],[.136,.366],[.072,.213]])
      screw(g,x,y,.054,.0039);
    // Maple neck, rosewood fingerboard and 24 nickel-silver frets.
    const buildNeck=(a,b,m,z,d)=>{
      const s=new T.Shape();s.moveTo(-a,.39);s.lineTo(a,.39);s.lineTo(b,1.235);
      s.lineTo(-b,1.235);s.closePath();plate(g,m,s,z,d,.0025,2);
    };
    buildNeck(.047,.032,maple,-.001,.053);
    buildNeck(.045,.031,rose,.054,.012);
    box(g,bone,0,1.233,.07,.069,.009,.008,.002);
    const fretY=n=>.115+1.117*Math.pow(2,-n/12);
    for(let i=1;i<=24;i++){
      const y=fretY(i),r=.032+(1.232-y)*.0172;
      bar(g,nickel,.00155,[-r,y,.0685],[r,y,.0685],8);
      if([3,5,7,9,12,15,17,19,21,24].includes(i)){
        for(const x of (i%12===0?[-.017,.017]:[0]))
          cyl(g,bone,x,(fretY(i-1)+y)/2,.06875,.0046,.001,'z',14);
      }
    }
    box(g,steel,0,.415,-.049,.087,.091,.006,.002);
    for(const x of [-.031,.031])for(const y of [.383,.445])
      cyl(g,nickel,x,y,-.054,.005,.004,'z',12);
    box(g,rose,.124,.158,-.048,.119,.113,.005,.002).rotation.z=-.42;
    // Curved asymmetric headstock, with four bushing / machine-head pairs.
    const head=new T.Shape();head.moveTo(-.03,1.232);
    head.bezierCurveTo(-.035,1.277,-.053,1.266,-.052,1.318);
    head.lineTo(-.032,1.504);head.bezierCurveTo(-.027,1.552,.029,1.551,.046,1.519);
    head.bezierCurveTo(.065,1.479,.014,1.466,.018,1.406);
    head.bezierCurveTo(.018,1.337,.039,1.331,.03,1.232);head.closePath();
    plate(g,maple,head,.002,.046,.005,6);
    for(let i=0;i<4;i++){
      const tx=-.03+i*.0065,ty=1.307+i*.059;
      cyl(g,alloy,tx,ty,-.012,.022,.021,'z',18);
      cyl(g,gold,tx,ty,.058,.014,.012,'z',6);
      cyl(g,nickel,tx,ty,.07,.008,.032,'z',16);
      ring(g,steel,tx,ty,.075,.009,.0018);
      cyl(g,steel,tx-.034,ty,-.003,.005,.058,'x');
      oval(g,nickel,tx-.071,ty,-.003,.022,.018,.006);
      oval(g,nickel,tx-.067,ty-.011,-.003,.014,.012,.005);
    }
    // Bridge, pole pieces, strings, and knobs.
    box(g,nickel,0,.119,.055,.155,.078,.013,.005);
    box(g,steel,0,.089,.065,.155,.012,.021,.003);
    for(const py of [.244,.331]){
      box(g,edge,0,py,.062,.151,.046,.018,.007);
      for(const s of [-1,1])screw(g,s*.066,py,.072,.004,alloy);
    }
    for(let i=0;i<4;i++){
      const bottom=(i-1.5)*.034,top=(i-1.5)*.0164,sy=.115+i*.003;
      box(g,alloy,bottom,.119,.067,.028,.04,.011,.003);
      cyl(g,gold,bottom,sy,.074,.007,.026,'x',14);
      bar(g,steel,.002,[bottom,.083,.071],[bottom,sy,.071]);
      for(let v=0;v<5;v++)ring(g,nickel,bottom,.096+v*.003,.071,.004,.0008,'y',9);
      for(const py of [.244,.331]){
        const tx=bottom+(top-bottom)*(py-sy)/(1.233-sy);
        for(const dx of [-.0051,.0051])cyl(g,steel,tx+dx,py,.072,.0039,.003,'z',10);
      }
      const radius=.00155-i*.00024;
      const string=[[bottom,.091,.069],[bottom,sy,.082],[top,1.235,.076],
                    [-.022+i*.0065,1.307+i*.059,.078]];
      for(let j=0;j<3;j++)bar(g,nickel,radius,string[j],string[j+1],7);
    }
    for(const [x,y] of [[.109,.181],[.141,.134],[.179,.191]]){
      cyl(g,gold,x,y,.063,.017,.022,'z',24,.015);
      cyl(g,gun,x,y,.076,.0125,.005,'z',20);
      box(g,bone,x,y+.008,.079,.002,.009,.001);
    }
    // Jack from the instrument through a slack service coil to the amp.
    cyl(g,nickel,.093,.073,.055,.017,.015,'z',6);
    cyl(g,gun,.093,.073,.086,.012,.056,'z');
    cyl(g,blackWire,.093,.073,.121,.009,.02,'z');
    root.updateMatrixWorld(true);
    const jack=g.localToWorld(V(.093,.073,.129));
    const plug=amp.localToWorld(V(-.326,1.248,.338));
    hose(p,blackWire,.0065,[jack.toArray(),[jack.x+.017,jack.y-.02,jack.z+.024],
      [-.16,.064,.535],[-.117,.009,.558],[.041,.007,.603],
      ...winding(.316,.544,.205,1.5,pi,-1),[.502,.008,.41],[.392,.011,.286],
      [.22,.061,.249],[.159,.193,.241],[.124,.478,.235],[.097,.903,.251],
      [.115,1.142,.242],[.128,1.232,.205],plug.toArray()],142,8);
  }
  // Bake each rigid transform once. Keep indices so the round grille, cable
  // and milled components retain smooth normals without duplicating vertices.
  root.updateMatrixWorld(true);
  const bins=new Map();
  root.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(!bins.has(m))bins.set(m,{v:0,i:0,parts:[]});
    const bin=bins.get(m),g=obj.geometry;
    g.applyMatrix4(obj.matrixWorld);
    bin.v+=g.attributes.position.count;
    bin.i+=g.index?g.index.count:g.attributes.position.count;
    bin.parts.push(g);
  });
  const result=new T.Group();
  result.name={mic:'Vintage vocal microphone',bass:'Amber bass and four-driver stack',
    nylon:'Cedar classical guitar',acoustic:'Spruce steel-string guitar',perc:'Hand percussion'}[kind];
  for(const [material,bin] of bins){
    const g=new T.BufferGeometry(),pos=new Float32Array(bin.v*3),normal=new Float32Array(bin.v*3);
    const uv=material.map?new Float32Array(bin.v*2):null;
    const idx=bin.v<65536?new Uint16Array(bin.i):new Uint32Array(bin.i);
    let offset=0,total=0;
    for(const part of bin.parts){
      const a=part.attributes;
      pos.set(a.position.array,3*offset);normal.set(a.normal.array,3*offset);
      if(uv)uv.set(a.uv.array,offset*2);
      if(part.index){
        const src=part.index.array;
        for(let i=0;i<src.length;i++)idx[total++]=src[i]+offset;
      }else{
        for(let i=0;i<a.position.count;i++)idx[total++]=i+offset;
      }
      offset+=a.position.count;part.dispose();
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3));
    if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=true;mesh.receiveShadow=true;result.add(mesh);
  }
  return result;
}
