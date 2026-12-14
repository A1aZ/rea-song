/* Orchestra percussion, metres. The resonant head of the bass drum faces +Z.
   Three indexed batches share all solid, polished and brushed finishes. */
function concertPercussion(THREE,kind) {
  const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), tau=2*Math.PI;
  const root=new T.Group(), bins=new Map(), up=V(0,1), front=V(0,0,1);
  root.name='Concert percussion · '+kind;
  const paint=(name,metalness,roughness)=>Object.assign(new T.MeshStandardMaterial({
    vertexColors:true,metalness,roughness,side:T.DoubleSide,envMapIntensity:1.3
  }),{name});
  const steel=paint('Polished hardware',.83,.195);
  const satin=paint('Brushed metal',.63,.30);
  const matte=paint('Vellum, wood and leather',.095,.54);
  const ink=0x202938,black=0x10111a,shadow=0x45495d,silver=0xe7f1ff,grey=0x95a4bc;
  const gold=0xf4b353,pale=0xffda88,wood=0xe8a969,calf=0xfff0d4,ruby=0x99162b;
  const polar=(a,r,h)=>V(Math.sin(a)*r,h,Math.cos(a)*r);
  const orient=(n,axis=up)=>new T.Quaternion().setFromUnitVectors(axis,n.clone().normalize());
  const transform=(p,q)=>new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p);
  let space=new T.Matrix4();
  function local(p,q,fn){
    const last=space;space=last.clone().multiply(transform(p,q));fn();space=last;
  }
  function put(g,mat,color,p=V(),q=new T.Quaternion(),tint=null){
    if(!bins.has(mat))bins.set(mat,{pos:[],normal:[],rgb:[],index:[]});
    const b=bins.get(mat),off=b.pos.length/3,c=new T.Color(color);
    const source=g.attributes.position;
    for(let i=0;i<source.count;i++){
      const k=tint?tint(source.getX(i),source.getY(i),source.getZ(i),i):1;
      b.rgb.push(c.r*k,c.g*k,c.b*k);
    }
    g.applyMatrix4(space.clone().multiply(transform(p,q)));
    const a=source.array,n=g.attributes.normal.array;
    for(let i=0;i<a.length;i+=3){
      b.pos.push(a[i],Math.max(0,a[i+1]),a[i+2]); b.normal.push(n[i],n[i+1],n[i+2]);
    }
    if(g.index){for(const j of g.index.array)b.index.push(off+j);}
    else for(let j=0;j<source.count;j++)b.index.push(off+j);
    g.dispose();
  }
  function rod(a,b,r,m,c,end=r,n=9){
    const d=b.clone().sub(a);
    put(new T.CylinderGeometry(end,r,d.length(),n),m,c,a.clone().lerp(b,.5),orient(d));
  }
  function cyl(p,r,h,m,c,n=20,top=r){
    put(new T.CylinderGeometry(top,r,h,n),m,c,p);
  }
  function box(p,w,h,d,m,c,angle=0){
    put(new T.BoxGeometry(w,h,d),m,c,p,new T.Quaternion().setFromAxisAngle(up,angle));
  }
  function orb(p,r,m,c,s=12){
    put(new T.SphereGeometry(r,s,Math.max(6,s/2)),m,c,p);
  }
  function ring(p,r,w,m,c,n=44,axis=up){
    put(new T.TorusGeometry(r,w,6,n),m,c,p,orient(axis,front));
  }
  function bend(path,r,m,c,n=18,s=8){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(path),n,r,s,false),m,c);
  }
  function turn(profile,m,c,n=48,tint=null){
    put(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,c,V(),new T.Quaternion(),tint);
  }
  function stand(p,h,reach){
    local(p,new T.Quaternion(),()=>{
      cyl(V(0,(h+.08)/2),.016,h-.08,steel,silver,14);
      cyl(V(0,h*.34+.048),.024,h*.68-.08,satin,ink,16);
      for(const y of [.117,.295,h*.68,h-.024]){
        cyl(V(0,y),.033,.043,satin,shadow,12);
        ring(V(0,y+.013),.033,.004,steel,silver,14);
      }
      for(let i=0;i<3;i++){
        const a=i*tau/3+.23,end=polar(a,reach,.032);
        rod(V(0,.295),end,.017,steel,grey,.013);
        rod(V(0,.118),polar(a,reach*.69,.113),.008,satin,grey);
        rod(polar(a,reach*.91,.058),end,.023,matte,black,.022);
        cyl(polar(a,reach,.015),.023,.030,matte,black,10);
      }
      rod(V(0,h*.68),V(.065,h*.68),.007,steel,silver);
      box(V(.068,h*.68),.012,.046,.025,satin,ink);
    });
  }
  function wheel(x,z){
    const o=V(x,.048,z),axis=V(1,0,0);
    ring(o,.034,.014,matte,black,16,axis);
    rod(o.clone().add(V(-.018)),o.clone().add(V(.018)),.028,satin,grey,.028,12);
    for(const s of [-1,1]){
      box(o.clone().add(V(.019*s,.028)),.009,.068,.024,satin,ink);
      rod(o,o.clone().add(V(.026*s)),.009,steel,silver);
    }
    cyl(V(x,.106,z),.023,.026,satin,shadow,10);
  }
  function mallet(a,b,r){
    const u=t=>a.clone().lerp(b,t);
    rod(a,b,r,matte,wood,.88*r,12);
    rod(u(.018),u(.22),r*1.18,matte,0x47242a);
    for(let i=0;i<3;i++)rod(u(.21+i*.019),u(.217+i*.019),r*1.24,satin,gold);
    rod(u(.87),u(.93),r*1.22,satin,ink);
    orb(b,r*3.35,matte,calf,16);
  }
  function kettle(x,z,r,h){
    local(V(x,0,z),new T.Quaternion(),()=>{
      const profile=[[0,.43],[.18,.435],[.34,.454],[.56,.508],[.74,.59],[.88,.687],[.95,.776],[.976,.89],[.982,.935],[.998,.94]].map(([a,b])=>[a*r,b*h]);
      turn(profile,satin,0xd2713b,48,(x,y,z,i)=>.76+.2*y+.085*Math.sin(i*723.281)+.034*Math.sin(i*104.53));
      cyl(V(0,h-.052),r+.008,.051,satin,ink,48);
      cyl(V(0,h-.009),r-.002,.024,matte,calf,48);
      ring(V(0,h-.001),r,.013,steel,silver,56);
      ring(V(0,h-.031),r+.01,.005,steel,grey,48);
      ring(V(0,h-.07),r+.008,.013,satin,shadow);
      ring(V(0,h+.004),r-.026,.002,matte,0xb69878);
      for(let i=0;i<8;i++){
        const a=tau*(i+.5)/8,b=(k,y)=>polar(a,r+k,y);
        box(b(.012,h-.018),.031,.026,.044,satin,grey,a);
        rod(b(.026,h-.138),b(.026,h+.019),.0075,steel,silver);
        cyl(b(.026,h+.018),.012,.016,steel,gold,6);
        box(b(.017,h-.112),.034,.046,.034,satin,ink,a);
        if(i%2===1){
          bend([b(.014,h-.115),b(.012,h*.76),b(-.02,h*.56),b(-r+.165,.30),b(-r+.065,.199)],.015,satin,ink,13);
          rod(b(-r+.072,.162),b(-r+.143,.312),.009,steel,silver);
        }
      }
      turn([[0,.11],[.142,.109],[.156,.144],[.092,.206],[.049,.216],[.049,h*.405],[.069,h*.437],[0,h*.437]],satin,ink,28);
      ring(V(0,.158),.143,.006,steel,grey,24);
      for(let j=0;j<3;j++){
        const a=tau*j/3+.28,p=polar(a,.69*r,.12);
        rod(V(0,.185),p,.031,satin,ink,.022);
        wheel(p.x,p.z);
      }
      // Foot pedal and linkage opposite the player's stool.
      rod(V(0,.157),V(0,.058,r*.78),.018,steel,grey);
      rod(V(0,.065,r*.76),V(0,.194,r*.39),.033,satin,ink,.036);
      for(let i=0;i<5;i++)box(V(0,.104+i*.019,r*(.745-i*.052)),.054,.007,.009,satin,grey);
      box(V(0,h-.093,r+.024),.092,.048,.01,satin,gold);
      box(V(0,h-.093,r+.032),.069,.032,.01,matte,0x552e1b);
    });
  }
  function timpani(){
    kettle(-.786,-.182,.351,1.082);
    kettle(.788,-.163,.314,1.055);
    kettle(0,.247,.405,1.005);
    mallet(V(-.24,1.023,.065),V(.155,1.051,.439),.012);
    mallet(V(.245,1.04,.075),V(-.157,1.059,.443),.012);
  }
  function triangle(){
    stand(V(-.493,0,-.04),1.512,.403);
    bend([V(-.493,1.478,-.04),V(-.493,1.553,-.04),V(-.457,1.612,-.04),V(-.386,1.631,-.04),V(.047,1.631,-.04),V(.078,1.616,.01),V(.078,1.568,.02)],.0145,steel,silver,32);
    for(const x of [-.415,-.368,-.328]){
      rod(V(x,1.629,-.04),V(x+.027,1.629,-.04),.021,satin,ink);
    }
    cyl(V(.078,1.577,.02),.022,.061,satin,ink);
    ring(V(.078,1.547,.02),.023,.006,steel,gold,18);
    bend([V(.078,1.561,.023),V(.022,1.426,.044),V(.074,1.398,.048),V(.134,1.423,.035),V(.078,1.561,.018)],.006,matte,0xd83139,24);
    // Bend a single polished steel bar. The bottom right gap must stay open.
    const points=[V(.339,.796,.037),V(-.217,.796,.037),V(-.244,.798,.037),V(-.268,.825,.037),V(-.268,.854,.037),
      V(.022,1.382,.037),V(.047,1.406,.037),V(.077,1.413,.037),V(.11,1.404,.037),V(.13,1.38,.037),V(.423,.851,.037)];
    bend(points,.0235,steel,0xfff8e8,110,14);
    for(const p of [points[0],points[points.length-1]])orb(p,.0237,steel,silver);
    // A second clip supports the bronze-handled beater below the triangle.
    rod(V(-.493,.663,-.04),V(.172,.663,-.04),.012,satin,ink);
    for(const x of [-.182,.155]){
      rod(V(x,.663,-.04),V(x,.663,.081),.016,satin,shadow);
      cyl(V(x,.683,.081),.014,.047,matte,black,10);
    }
    rod(V(-.284,.686,.062),V(.337,.686,.062),.008,steel,silver);
    rod(V(-.296,.686,.062),V(-.075,.686,.062),.018,matte,0x992a28);
    for(const x of [-.298,-.104,-.086])rod(V(x,.686,.062),V(x+.013,.686,.062),.019,steel,gold);
    orb(V(.337,.686,.062),.013,steel,silver);
  }
  function crash(){
    stand(V(0,0,-.187),.993,.425);
    rod(V(-.567,.899,-.187),V(.567,.899,-.187),.026,satin,ink);
    for(const s of [-1,1]){
      const x=s*.348,r=.322;
      const normal=V(-s*.255,.18,.988).normalize();
      rod(V(x,.878,-.187),V(x,1.157,-.187),.02,steel,grey);
      rod(V(x,1.135,-.187),V(x,1.135,-.033),.022,satin,ink);
      for(const k of [-1,1]){
        const xx=x+.151*k,zz=.039+k*s*.04;
        bend([V(xx,.9,-.19),V(xx,.841,-.11),V(xx,.832,zz+.036),V(xx,.856,zz+.1),V(xx,.893,zz+.12)],.015,satin,ink);
        rod(V(xx,.831,zz),V(xx,.833,zz+.064),.022,matte,black);
      }
      local(V(x,1.128,.035),orient(normal),()=>{
        const profile=[[.008,.093],[.035,.092],[.048,.085],[.062,.074],[.071,.057],[.08,.045],[.093,.04],[.119,.037],[.163,.032],[.207,.024],[.252,.014],[.298,.004],[r,0]];
        turn(profile,satin,0xffba3d,80,(x,h,z,i)=>{
          const t=Math.atan2(x,z);
          return .87+.12*Math.sin(5*t+4*h)+.078*Math.sin(39*t+.2*i)+.052*Math.cos(i*17.8);
        });
        ring(V(),r,.003,steel,pale,72);
        for(const [rad,h] of profile.slice(6,-1)){
          ring(V(0,h+.0003),rad,.00077,steel,0xc48b2a,64);
        }
        ring(V(0,.045),.08,.002,steel,pale,48);
        cyl(V(0,.097),.047,.018,matte,0x53240e,24);
        cyl(V(0,.109),.028,.015,matte,0x211613,20);
        ring(V(0,.111),.029,.003,satin,gold,24);
        // Leather hand strap threaded through the centre cup.
        bend([V(-.009,.11),V(-.041,.164,.02),V(-.057,.221,.039),V(-.019,.237,.062),V(.014,.196,.053),V(.013,.112)],.012,matte,0x3f2013,24);
        bend([V(-.014,.116),V(-.047,.166,.025),V(-.062,.222,.044),V(-.024,.241,.066),V(.009,.198,.058),V(.008,.116)],.0045,matte,0xbb7344,24);
      });
    }
  }
  function barrel(r,h,count,bass){
    const trim=bass?.045:.017,side=bass?.031:.018;
    turn([[r,-h/2],[r,0],[r,h/2]],satin,bass?0xa53717:0x991b31,104,(x,y,z)=>{
      const t=Math.atan2(x,z);
      return (.85+.105*Math.sin(25*t+19*y)+.13*Math.sin(37*t+12*y)+.055*Math.sin(13*t))*(1-.37*Math.abs(y*2/h));
    });
    for(const end of [-1,1]){
      const e=end*h/2;
      cyl(V(0,e),r-.003,.009,matte,bass?0xffefd8:0xfff8ec,60);
      turn([[r-.008,e+end*.003],[r-.008,e+end*trim],[r+.012,e+end*trim],[r+.012,e-end*.025]],bass?satin:steel,bass?0x552421:grey,60);
      ring(V(0,e+end*trim),r+.004,bass?.009:.006,steel,bass?gold:silver,60);
      ring(V(0,e+end*.006),r-.018,.003,satin,bass?0x8a6249:grey,60);
      ring(V(0,e-end*.025),r+.011,.004,steel,bass?gold:silver,60);
      for(let i=0;i<count;i++){
        const a=tau*(i+.5)/count,p=(dr,y)=>polar(a,r+dr,y);
        const mid=end*h*.175,edge=e+end*trim;
        box(p(.009,mid),.043,bass?.108:.046,.027,satin,ink,a);
        box(p(.023,mid),.032,bass?.098:.04,.022,steel,silver,a);
        cyl(p(side+.008,mid),.012,bass?.11:.052,steel,silver,10);
        rod(p(side+.008,mid),p(side+.008,edge),.0067,steel,silver);
        box(p(side*.72,edge),.032,.019,bass?.055:.037,steel,bass?gold:silver,a);
        cyl(p(side+.008,edge+end*.01),.011,.018,satin,grey,6);
      }
    }
    for(const side of [-1,1])ring(V(0,side*h*.18),r+.001,.0026,satin,gold,56);
  }
  function bassdrum(){
    const h=.873;
    for(const s of [-1,1]){
      const x=.724*s;
      for(const z of [-.402,.402])wheel(x,z);
      rod(V(x,.134,-.426),V(x,.134,.426),.035,satin,ink);
      for(const z of [-.42,.42]){
        rod(V(x,.14,z),V(x,.389,0),.019,satin,grey);
        rod(V(x,.134,z),V(x,.134,z*.92),.036,matte,black);
      }
      rod(V(x,.139),V(x,h),.039,satin,ink);
      for(const y of [.216,.341,.789])ring(V(x,y),.039,.007,steel,silver,18);
      rod(V(x,h),V(.57*s,h),.029,steel,silver);
      rod(V(x-s*.045,h),V(x+s*.045,h),.079,satin,ink,.079,28);
      rod(V(x+s*.045,h),V(x+s*.065,h),.05,steel,gold,.05,22);
      box(V(x+.07*s,h),.025,.088,.02,matte,black);
    }
    rod(V(-.731,.164,-.149),V(.731,.164,-.149),.028,satin,ink);
    rod(V(-.731,.164,.149),V(.731,.164,.149),.028,satin,ink);
    local(V(0,h),orient(V(0,.157,.988)),()=>{
      barrel(.587,.457,12,true);
      // A thin inner printed perimeter on both calfskin heads.
      for(const s of [-1,1]){
        ring(V(0,.2335*s),.527,.0023,matte,0xbca282,72);
        ring(V(0,.2335*s),.518,.0017,matte,0xc8b295,72);
        const k=V(0,.234*s,-.456);
        ring(k,.037,.003,matte,0x91462a,24);
        for(let i=-2;i<=2;i++)box(k.clone().add(V(i*.008)),.004,.002,.046-.011*Math.abs(i),matte,0x864326);
      }
    });
    // Felt beater rests diagonally in the front fork on the right upright.
    const a=V(.894,.396,.276),b=V(.533,1.132,.358);
    for(const t of [.25,.55]){
      const p=a.clone().lerp(b,t);
      rod(V(.724,p.y),p,.017,satin,ink);
      ring(p,.033,.008,satin,shadow,16,b.clone().sub(a));
    }
    mallet(a,b,.024);
  }
  function snare(){
    stand(V(),.731,.401);
    const h=1.028,axis=V(-.04,1,.178);
    for(let i=0;i<3;i++){
      const a=i*tau/3+.46;
      const p=polar(a,.295,.896),y=.896-.17*p.z+.04*p.x;
      p.y=y;
      rod(V(0,.711),p,.014,steel,silver);
      rod(V(0,.625),p.clone().lerp(V(0,.711),.48),.008,steel,grey);
      box(p,.045,.051,.071,matte,black,a);
    }
    local(V(0,h),orient(axis),()=>{
      barrel(.294,.221,10,false);
      // Strainer lever, wire end plates, straining ribbons beneath the shell.
      for(const s of [-1,1]){
        box(V(.313*s,0),.027,.133,.075,satin,shadow);
        box(V(.33*s,0),.016,.091,.047,steel,silver);
        box(V(.278*s,-.131),.089,.008,.048,steel,silver);
      }
      rod(V(.327,.038),V(.357,.142),.009,steel,silver);
      box(V(.358,.139),.025,.036,.035,matte,black);
      for(let i=-5;i<=5;i++)rod(V(-.256,-.121,.005*i),V(.256,-.121,.005*i),.0018,satin,grey,.0018,5);
      box(V(0,0,.303),.108,.072,.007,satin,gold);
      box(V(0,0,.307),.086,.052,.004,matte,0x502319);
      ring(V(0,0,.312),.02,.003,satin,pale,20,front);
      for(const s of [-1,1]){
        const a=V(.27*s,s===1?.151:.177,-.218),b=V(-.18*s,s===1?.148:.174,.163);
        const p=t=>a.clone().lerp(b,t);
        rod(a,p(.81),.013,matte,wood,.011,12);
        rod(p(.81),p(.98),.011,matte,wood,.006,12);
        for(let k=0;k<3;k++)rod(p(.156+k*.016),p(.162+k*.016),.013,matte,0x642c14);
        orb(b,.013,matte,0xfac782);
      }
    });
  }
  ({timpani,triangle,crash,bassdrum,snare})[kind]();
  for(const [m,b] of bins){
    const g=new T.BufferGeometry();
    for(const [attr,data] of [['position',b.pos],['normal',b.normal],['color',b.rgb]]){
      g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
    }
    g.setIndex(b.index);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;
    mesh.name=kind+' · '+m.name;root.add(mesh);
  }
  root.userData.seats=1;
  return root;
}
