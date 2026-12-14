/* One or two instruments on one riser. All dimensions are in stage metres.
   Only the two baked, vertex-coloured meshes survive scene construction. */
function concertWinds(THREE, kind, seats) {
  const T = THREE, pi = Math.PI, V = (x,y,z)=>new T.Vector3(x,y,z);
  const up = V(0,1,0), stage = new T.Group(), result = new T.Group();
  const metal = [], solid = [];
  function paint(list, value) {
    return {list, color:new T.Color(value)};
  }
  const silver=paint(metal,0xd9eafa), steel=paint(metal,0x8b9ab5);
  const gold=paint(metal,0xffd362), brass=paint(metal,0xf5a638);
  const copper=paint(metal,0xc86921), throat=paint(metal,0x6c2b14);
  const stand=paint(solid,0x26324a), rubber=paint(solid,0x121723);
  const ivory=paint(solid,0xffefd2), cane=paint(solid,0xd89b58);
  const ebony=paint(solid,0x17101a), grenadilla=paint(solid,0x472217);
  const maple=paint(solid,0xa03419), wine=paint(solid,0x731e15), hole=paint(solid,0x08080e);
  function node(g,x=0,y=0,z=0) {
    const o=new T.Object3D();
    o.position.set(x,y,z);g.add(o);return o;
  }
  function part(g,geo,p,x,y,z) {
    const o=node(g,x,y,z);p.list.push([o,geo,p.color]);return o;
  }
  function bar(g,a,b,r,p,t=r,n=9,open=false) {
    const u=V(...a),d=V(...b).sub(u),v=u.addScaledVector(d,.5);
    const o=part(g,new T.CylinderGeometry(t,r,d.length(),n,1,open),p,v.x,v.y,v.z);
    o.quaternion.setFromUnitVectors(up,d.normalize());return o;
  }
  function axle(g,a,b,r,p,t=r,n=18) {
    return bar(g,[0,a,0],[0,b,0],r,p,t,n);
  }
  function egg(g,x,y,z,a,b,c,p,n=9) {
    const o=part(g,new T.SphereGeometry(1,n,Math.max(4,n>>1)),p,x,y,z);
    o.scale.set(a,b,c);return o;
  }
  function box(g,x,y,z,w,h,d,p) {
    return part(g,new T.BoxGeometry(w,h,d),p,x,y,z);
  }
  function tube(g,points,r,p,n=14,s=7) {
    const path=new T.CatmullRomCurve3(points.map(a=>V(...a)),false,'centripetal');
    return part(g,new T.TubeGeometry(path,n,r,s),p);
  }
  function ring(g,x,y,z,r,w,p,axis='z',n=16) {
    const o=part(g,new T.TorusGeometry(r,w,5,n),p,x,y,z);
    if(axis==='x')o.rotation.y=pi/2;
    if(axis==='y')o.rotation.x=pi/2;
    return o;
  }
  function turned(g,profile,p,n=24) {
    const pts=profile.map(([h,r])=>new T.Vector2(r,h));
    return part(g,new T.LatheGeometry(pts,n),p);
  }
  function tripod(g,h,span=.27) {
    axle(g,.095,h,.016,stand,.011,10);
    axle(g,.10,.10+.51*(h-.10),.021,stand,.02,10);
    const lock=.10+.51*(h-.10);
    for(const y of [.107,lock,h-.012]){
      axle(g,y-.012,y+.012,.026,rubber,.026,10);
      axle(g,y+.002,y+.007,.027,steel,.027,10);
    }
    bar(g,[0,lock,0],[.048,lock,0],.0055,steel);
    box(g,.051,lock,0,.011,.032,.017,rubber);
    for(let j=0;j<3;j++){
      const a=pi*(1+2*j)/3,x=span*Math.sin(a),z=span*Math.cos(a);
      bar(g,[0,.176,0],[x,.019,z],.013,stand,.011,7);
      bar(g,[0,.10,0],[x*.61,.083,z*.61],.006,steel,.006,6);
      egg(g,x,.018,z,.026,.018,.026,rubber,8);
    }
  }
  // The four woodwind families share hinged levers, varying pad sizes and key spacing.
  function keys(g,y0,y1,r0,r1,rows,offset=0) {
    const radius=y=>r0+(r1-r0)*(y-y0)/(y1-y0);
    for(const side of [-1,1]){
      const start=y0+.055*(side>0),end=y1-.055*(side<0);
      const edge=y=>offset+side*(radius(y)+.012);
      bar(g,[edge(start),start,.011],[edge(end),end,.011],.0046,silver,.0046,6);
      for(let i=0;i<6;i++){
        const y=start+(end-start)*i/5;
        bar(g,[offset+side*radius(y)*.79,y,.011],[edge(y)+side*.005,y,.011],.007,silver,.006,6);
      }
    }
    rows.forEach(([y,side,size,open,shift=0],j)=>{
      const r=radius(y),x=offset+shift,z=r+.012,h=offset+side*(r+.012);
      bar(g,[h,y+.011,.012],[h,y,z+.004],.0055,silver,.005,6);
      bar(g,[h,y,z+.004],[x,y,z+.004],.0055,silver,.005,6);
      bar(g,[x,y,z-.014],[x,y,z+.009],size,silver,size,12);
      bar(g,[x,y,z+.009],[x,y,z+.011],size*.68,open?hole:ivory,size*.68,12);
      if(j%3===0)ring(g,x,y,z+.01,size*.92,.0027,silver,'z',12);
    });
  }
  function doubleReed(g,x,y,z,angle,s=1) {
    const d=node(g,x,y,z);d.rotation.z=angle;d.scale.setScalar(s);
    axle(d,0,.047,.013,steel,.009);
    axle(d,.024,.092,.011,wine,.014);
    for(const a of [.038,.05,.081])axle(d,a,a+.004,.0145,gold);
    for(const sign of [-1,1]){
      const blade=box(d,0,.125,sign*.003,.028,.075,.005,cane);
      blade.rotation.x=-sign*.045;
    }
    axle(d,.089,.098,.015,ivory,.016);
  }
  function reedPairMember(g,isOboe,side) {
    tripod(g,.255,.245);
    const m=node(g,0,.202,0);
    m.rotation.x=-.065;
    m.rotation.z=side*(isOboe?-.109:.118);
    const body=isOboe?grenadilla:ebony;
    const bell=isOboe?.087:.139;
    // Open bottom with a rolled rim, a tapered upper joint and socket ferrules.
    turned(m,[[0,bell],[.025,bell*.94],[.066,bell*.76],[.113,bell*.59],
      [.181,isOboe?.055:.066],[.215,isOboe?.052:.064]],body,24);
    turned(m,[[.12,.043],[.068,bell*.65],[.024,bell*.82],[0,bell*.91],[0,bell]],hole,24);
    ring(m,0,.006,0,bell,.0065,isOboe?ivory:silver,'y',24);
    ring(m,0,.035,0,bell*.889,.0036,isOboe?ivory:gold,'y',24);
    axle(m,.005,.028,bell*.70,rubber,bell*.57);
    const r=isOboe?.051:.061, rt=isOboe?.032:.050;
    axle(m,.21,1.137,r,body,rt);
    for(const y of [.212,.237,.652,.676,1.125]){
      const rr=r+(rt-r)*(y-.21)/.927;
      axle(m,y-.005,y+.005,rr+.004,silver);
    }
    if(isOboe) {
      // Grenadilla bell with ivory edging, double reed and forked side keys.
      turned(m,[[1.13,.032],[1.149,.034],[1.166,.042],[1.182,.04],[1.214,.031],[1.234,.035]],body);
      axle(m,1.23,1.24,.036,ivory);
      axle(m,1.24,1.277,.018,cane,.013);
      doubleReed(m,0,1.272,0,0);
      const rows=[.266,.328,.38,.44,.51,.57,.615,.718,.771,.827,.887,.958,1.012,1.065];
      keys(m,.248,1.1,r,rt,rows.map((y,i)=>[y,i%2?1:-1,i<3?.023:.018,
        [3,4,5,9,10,11].includes(i),i<3?.011:0]));
      for(const d of [-1,1])for(let i=0;i<4;i++){
        const y=.302+i*.077+(d>0?.408:0);
        const x=d*(d>0?.05:.061);
        tube(m,[[x,y,.01],[x+d*.021,y+.027,.016],[x+d*.017,y+.048,.061]],.005,silver,5,5);
        egg(m,x+d*.017,y+.048,.065,.012,.019,.005,silver,8);
      }
      // Octave vents curve back over the thumb side.
      tube(m,[[.023,.862,-.035],[.014,.96,-.06],[.013,1.076,-.056],[0,1.132,-.033]],.006,silver,9);
    } else {
      // B-flat clarinet barrel and sloping ebonite beak, single reed and gold ligature.
      turned(m,[[1.129,.05],[1.155,.056],[1.206,.061],[1.258,.052],[1.268,.05]],ebony);
      for(const y of [1.147,1.26])axle(m,y,y+.009,.056,silver);
      axle(m,1.268,1.336,.049,ebony,.046);
      const tip=node(m,0,1.33,0);
      tip.rotation.x=.21;
      bar(tip,[0,0,0],[0,.126,0],.046,ebony,.015,18).scale.z=.87;
      box(m,0,1.362,.041,.036,.188,.006,cane).rotation.x=-.018;
      for(const y of [1.294,1.332]){
        ring(m,0,y,0,.048,.006,gold,'y',18);
        bar(m,[-.022,y,-.047],[.059,y,-.047],.005,brass);
        egg(m,.061,y,-.047,.011,.012,.009,gold,7);
      }
      keys(m,.275,1.101,r,rt,[
        [.29,-1,.028,false,-.018],[.355,1,.029,false,.017],[.425,1,.026,true],
        [.506,1,.026,true],[.589,1,.026,true],[.717,-1,.019,false,-.021],
        [.78,-1,.025,true],[.858,-1,.025,true],[.943,-1,.025,true],
        [1.018,1,.02,false,.013],[1.073,-1,.02,false,-.014]]);
      for(let i=0;i<4;i++){
        const y=.307+i*.052;
        tube(m,[[-.07,y,.01],[-.101,y+.02,.044],[-.078,y+.051,.078]],.006,silver,6,6);
        egg(m,-.076,y+.051,.078,.024,.011,.006,silver);
        const a=.815+i*.052;
        bar(m,[.064,a,.013],[.084,a+.038,.049],.006,silver);
        egg(m,.084,a+.038,.049,.014,.02,.006,silver);
      }
      tube(m,[[0,.78,-.055],[.01,.833,-.074],[.011,.981,-.068],[0,1.07,-.05]],.006,silver,10);
    }
  }
  function bassoon(g,side) {
    tripod(g,.23,.275);
    const m=node(g,0,.182,0);m.rotation.z=side*.072;m.rotation.x=-.065;
    // Folded maple bore. The silver boot closes the bottom of the two joints.
    for(const x of [-.055,.055]){
      bar(m,[x,.023,0],[x,.439,0],.058,maple,.057,16);
      egg(m,x,.037,0,.061,.039,.062,silver,12);
    }
    box(m,0,.029,0,.119,.042,.119,steel);
    box(m,0,.235,0,.11,.395,.109,maple);
    for(const y of [.069,.394,.428])box(m,0,y,0,.226,.013,.119,silver);
    const tall=node(m,-.055,0,0);
    axle(tall,.43,1.23,.051,maple,.063);
    turned(tall,[[1.215,.062],[1.26,.064],[1.414,.077],[1.469,.088],[1.49,.088]],wine);
    turned(tall,[[1.49,.088],[1.49,.067],[1.45,.065],[1.33,.047]],hole);
    axle(tall,1.465,1.487,.092,ivory,.092,24);
    // Leave the bell open inside the cap.
    axle(tall,1.486,1.49,.067,hole,.067,20);
    for(const y of [.451,1.225,1.254])axle(tall,y,y+.012,y<1?.055:.067,silver);
    const wing=node(m,.055,0,0);axle(wing,.427,1.08,.052,maple,.033);
    for(const y of [.457,1.063])axle(wing,y,y+.016,y<1?.054:.037,silver);
    const bocal=[[.055,1.076,0],[.06,1.171,.015],[.112,1.243,.033],
      [.195,1.263,.044],[.26,1.225,.073],[.301,1.159,.115],[.368,1.13,.146],[.415,1.14,.169]];
    tube(m,bocal,.01,silver,24,9);
    doubleReed(m,.411,1.139,.168,-1.078,.73);
    keys(m,.122,1.01,.059,.041,[.126,.198,.281,.36,.508,.607,.692,.798,.891,.967]
      .map((y,j)=>[y,j%2?1:-1,j<4?.029:.022,j>4]),.055);
    keys(m,.472,1.169,.053,.063,[.536,.68,.775,.902,1.03,1.152]
      .map((y,j)=>[y,-1,j<4?.026:.034,false]),-.055);
    for(let i=0;i<4;i++){
      const y=.108+i*.069;
      bar(m,[-.104,y,.023],[-.073,y+.026,.072],.0065,silver);
      egg(m,-.071,y+.027,.074,.023,.016,.007,ivory);
    }
    bar(m,[-.06,.827,-.04],[.065,.827,-.04],.008,silver);
  }
  // Horizontal stand with a padded two-point saddle, pivoting with the instrument.
  function rack(x,y,z,yaw,roll,drop,grip,reach) {
    const base=node(stage,x,0,z);base.rotation.y=yaw;
    tripod(base,y-drop,.30);
    const g=node(base,0,y,0);
    g.rotation.z=roll;
    bar(g,[-Math.sin(roll)*drop,-Math.cos(roll)*drop,0],[0,-drop,0],.017,stand);
    egg(base,0,y-drop,0,.029,.028,.029,rubber);
    for(const side of [-1,1]){
      const u=side*grip;
      bar(g,[0,-drop,0],[u,-reach,0],.013,stand);
      bar(g,[u,-reach,.091],[u,-reach,-.06],.014,rubber);
      for(const zz of [-.064,.092]){
        bar(g,[u,-reach,zz],[u,-reach+.042,zz],.009,rubber);
      }
    }
    return g;
  }
  function flute(g) {
    // Crown, headjoint, embouchure, tenons, key stack and an open B foot.
    const body=node(g);body.rotation.z=-pi/2;
    turned(body,[[-.829,.034],[-.82,.042],[-.785,.042],[-.77,.036],
      [-.322,.037],[-.302,.042],[.49,.042],[.516,.045],[.806,.045]],silver,20);
    axle(body,-.829,-.81,.038,steel);
    axle(body,.784,.797,.039,hole);
    turned(body,[[.806,.045],[.806,.039],[.786,.039]],steel,20);
    for(const x of [-.808,-.778,-.365,-.317,-.284,.477,.505,.78,.801]){
      ring(g,x,0,0,x<-.34?.039:.045,.0042,x<-.77||x>.77?gold:silver,'x',18);
    }
    egg(g,-.629,.018,.034,.071,.039,.021,gold,14);
    egg(g,-.631,.024,.052,.031,.022,.008,hole,12);
    for(const side of [-1,1]){
      const y=.053*side;
      bar(g,[-.27,y,.018],[.741,y,.018],.0065,silver);
      for(const x of [-.23,.064,.211,.48,.712])bar(g,[x,side*.024,0],[x,y,.018],.0065,silver);
    }
    const xs=[-.218,-.145,-.081,-.017,.05,.124,.188,.254,.326,.393,.46,.546,.616,.695,.748];
    for(const [i,x] of xs.entries()){
      const y=i%3?.009:-.011,side=i%3?1:-1;
      const rr=i===14?.021:i<2?.024:.03;
      bar(g,[x,side*.053,.018],[x,y,.052],.0065,silver,.006,6);
      bar(g,[x,y,.031],[x,y,.061],rr,steel,rr,12);
      bar(g,[x,y,.061],[x,y,.07],rr,silver,rr*.9,14);
      if([2,4,6,8,10].includes(i))bar(g,[x,y,.07],[x,y,.072],.013,hole,.013,10);
      else egg(g,x,y,.07,rr*.7,rr*.7,.005,ivory,8);
    }
    for(let i=0;i<3;i++){
      bar(g,[.48+i*.047,-.05,.021],[.504+i*.047,-.089,.046],.006,steel);
      egg(g,.508+i*.047,-.087,.046,.021,.014,.009,silver);
    }
  }
  function bell(g,x,y,z,l,r,roll=0,heading=0) {
    const a=node(g,x,y,z);
    a.rotation.order='YXZ';a.rotation.y=heading;a.rotation.z=-pi/2+roll;
    // The flare curls back around the lip. Darken the narrowing inner bore.
    const profile=[[0,.12],[.21,.135],[.43,.16],[.6,.204],[.71,.253],[.792,.316],
      [.863,.409],[.916,.53],[.96,.694],[.986,.84],[1,1]].map(([u,v])=>[u*l,v*r]);
    turned(a,profile,brass,30);
    const mouth=profile.map(([u,v])=>[u,v-.004]).reverse();
    turned(a,mouth.slice(0,5),gold,30);
    turned(a,mouth.slice(4,8),copper,30);
    turned(a,mouth.slice(7),throat,24);
    axle(a,0,.002,r*.12,hole);
    ring(a,0,l,0,r-.002,.0065,gold,'y',32);
    ring(a,0,.75*l,0,.284*r,.0036,gold,'y',18);
    ring(a,0,.046*l,0,.127*r,.004,silver,'y',14);
  }
  function mouthpiece(g,x,y,z,roll=0,s=1){
    const a=node(g,x,y,z);
    a.rotation.z=roll-pi/2;a.scale.setScalar(s);
    turned(a,[[0,.027],[.002,.033],[.014,.033],[.019,.03],[.046,.024],
        [.063,.016],[.076,.013],[.124,.014],[.135,.018]],silver,16);
    turned(a,[[.044,.009],[.016,.023],[0,.027]],steel,16);
    ring(a,0,.004,0,.03,.0035,silver,'y',16);
    axle(a,.113,.146,.017,brass,.02);
  }
  function band(g,x,y,z,r,width=.049,mat=silver) {
    bar(g,[x-width/2,y,z],[x+width/2,y,z],r,mat,r,14);
  }
  function trumpet(g) {
    mouthpiece(g,-.82,.069,.046);
    bar(g,[-.697,.069,.046],[.326,.069,.046],.015,brass,.019,14);
    tube(g,[[.317,.069,.046],[.395,.069,.046],[.453,.032,.046],
      [.462,-.048,.046],[.416,-.12,.046],[.319,-.132,.046],[.076,-.132,.033]],.019,brass,18,9);
    for(const y of [.069,-.132]){
      band(g,.26,y,.046,.024,.127);band(g,.193,y,.046,.025,.024,gold);
    }
    tube(g,[[-.098,-.12,.008],[-.254,-.119,-.058],[-.451,-.119,-.068],
      [-.515,-.066,-.068],[-.51,.015,-.068],[-.443,.065,-.068],[-.314,.065,-.068]],
      .023,brass,19,9);
    bar(g,[-.321,.065,-.068],[.087,.065,-.068],.023,brass,.024);
    bell(g,.079,.065,-.068,.758,.212);
    for(const y of [-.12,.065])band(g,-.385,y,-.068,.026,.063,gold);
    bar(g,[-.342,.066,-.068],[-.342,.069,.046],.008,brass);
    bar(g,[-.353,-.125,-.068],[-.353,.065,-.068],.008,brass);
    for(let i=0;i<3;i++){
      const x=-.097+i*.087,v=node(g,x,0,.004),top=.26-(i===1?.017:0);
      axle(v,-.173,.158,.035,brass,.035,16);
      axle(v,.006,.144,.036,silver,.036,16);
      for(const y of [-.166,-.114,.003,.144,.161])axle(v,y-.006,y+.006,.039,gold,.039,14);
      axle(v,.163,top,.012,silver);
      axle(v,top-.017,top-.004,.035,gold,.037);
      egg(v,0,top,0,.034,.008,.034,ivory,12);
      ring(v,0,top-.003,0,.036,.003,silver,'y',14);
    }
    bar(g,[-.146,-.053,.004],[.13,-.053,.004],.016,brass);
    for(const side of [-1,1]){
      const v=node(g,side*.088,0,.01);
      tube(v,[[0,.003,.021],[.083*side,.003,.072],[.162*side,.003,.079],
       [.218*side,-.015,.079],[.22*side,-.064,.079],[.158*side,-.084,.079],
       [.088*side,-.084,.067],[0,-.084,.025]],.014,brass,16);
      for(const y of [.003,-.084])band(v,.122*side,y,.078,.017,.039);
    }
    tube(g,[[-.009,-.01,.025],[-.009,-.029,.127],[-.009,-.08,.115],[-.009,-.088,.031]],.014,gold,10);
    ring(g,.20,.043,.099,.036,.0065,gold);
    ring(g,-.22,.111,.046,.041,.006,gold);
    tube(g,[[.118,.075,.043],[.127,.123,.043],[.154,.141,.043],[.177,.132,.043]],.007,gold,8);
    bar(g,[.337,-.153,.046],[.438,-.12,.046],.005,silver);
    egg(g,.338,-.154,.046,.015,.01,.013,silver);
  }
  function trombone(g) {
    mouthpiece(g,-.608,.003,.076,0,1.07);
    // Distinct parallel slide rails, hand braces, and tuning bow behind the head.
    for(const y of [.003,-.166]){
      bar(g,[-.477,y,.076],[.802,y,.076],.0155,silver,.016,12);
      bar(g,[-.242,y,.076],[.803,y,.076],.0178,brass,.0185,12);
      band(g,-.209,y,.076,.021,.061,gold);
      band(g,.76,y,.076,.023,.052);
    }
    tube(g,[[.797,.003,.076],[.895,.002,.076],[.946,-.034,.076],
        [.955,-.086,.076],[.923,-.145,.076],[.877,-.166,.076],[.796,-.166,.076]],.0185,brass,16,9);
    for(const x of [-.446,-.187,.75]){
      bar(g,[x,-.166,.076],[x,.003,.076],.012,x===-.187?silver:brass);
      for(const y of [-.166,.003])band(g,x,y,.076,.023,.024,gold);
    }
    bar(g,[-.452,-.166,.076],[-.452,.134,-.071],.011,gold);
    tube(g,[[-.474,-.166,.076],[-.584,-.158,.019],[-.704,-.146,-.072],
      [-.814,-.145,-.072],[-.907,-.098,-.072],[-.925,.006,-.072],[-.887,.097,-.072],
      [-.795,.135,-.072],[-.617,.135,-.072]],.022,brass,23,9);
    bar(g,[-.620,.135,-.072],[-.388,.135,-.072],.023,brass,.026);
    bell(g,-.392,.135,-.072,.753,.204);
    for(const y of [-.145,.135])band(g,-.715,y,-.072,.025,.114);
    bar(g,[-.774,-.145,-.072],[-.774,.135,-.072],.012,brass);
    bar(g,[-.774,0,-.101],[-.774,0,-.036],.061,gold,.061,18);
    egg(g,-.774,0,-.032,.049,.049,.012,copper,12);
    bar(g,[-.305,.135,-.074],[-.305,.002,.076],.01,gold);
    bar(g,[.766,-.187,.077],[.907,-.163,.077],.005,silver);
    egg(g,.78,-.19,.077,.02,.009,.012,silver);
  }
  function horn(g) {
    // French horn: large outer wrap, return tubing, independent valve slides,
    // rotary valve caps, levers, leadpipe and a broad outward-facing bell.
    function wrap(cx,cy,z,r,start,end,width,material,n=42) {
      const pts=[];
      for(let i=0;i<=n;i++){
        const a=start+(end-start)*i/n;
        pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z]);
      }
      tube(g,pts,width,material,n,9);
      return pts;
    }
    wrap(-.037,0,-.025,.292,.47,2*pi+.14,.024,brass);
    wrap(-.037,0,.028,.252,.33,pi*1.95,.0185,gold);
    wrap(-.038,0,-.062,.206,-.35,1.42*pi,.018,brass);
    tube(g,[[.255,.038,-.025],[.255,.143,-.019],[.219,.218,-.013],
       [.167,.276,0],[.107,.315,.023]],.028,brass,16,10);
    bell(g,.115,.312,.017,.374,.207,2.86,-.47);
    tube(g,[[.223,.132,-.025],[.191,.089,.03],[.183,-.018,.067],[.136,-.105,.074],
      [.08,-.124,.07],[.032,-.095,.071]],.019,brass,16);
    tube(g,[[-.084,-.196,-.061],[-.119,-.143,-.032],[-.074,-.071,.016],[-.034,-.041,.05]],.018,brass,10);
    tube(g,[[.2,-.08,.028],[.156,-.125,-.035],[.13,-.008,-.067],[.177,.16,-.063],
      [.269,.258,-.033],[.352,.296,-.025]],.0115,gold,19);
    mouthpiece(g,.451,.344,-.025,pi+.434,.8);
    for(let i=0;i<3;i++){
      const x=-.122+i*.077,y=.045+i*.02;
      const v=node(g,x,y,0);v.rotation.z=.22;
      // Valve slide offsets keep the individual lengths legible at stage scale.
      const length=.164+i*.03;
      tube(v,[[-.021,-.021,.035],[-.026,-length+.048,.044],[-.019,-length,.044],
        [.021,-length,.044],[.026,-length+.048,.044],[.021,-.028,.035]],.012,brass,13,7);
      bar(v,[0,0,-.044],[0,0,.085],.038,brass,.038,14);
      bar(v,[0,0,.085],[0,0,.096],.034,silver,.035,16);
      ring(v,0,0,.096,.03,.0032,gold,'z',14);
      egg(v,0,0,.099,.017,.017,.004,copper,8);
      bar(v,[0,.011,.074],[0,.084,.128],.0065,silver);
      egg(v,0,.094,.13,.028,.02,.006,ivory,8);
    }
    ring(g,.112,.133,.07,.044,.007,brass);
    bar(g,[.1,.098,.062],[.068,.014,.062],.008,gold);
    for(const s of [-1,1]){
      bar(g,[s*.223-.037,-.087,-.026],[s*.138-.037,-.056,.042],.006,silver);
    }
  }

  if(kind==='flute') {
    if(seats===1)flute(rack(0,1.217,0,-.213,.27,.142,.218,.048));
    else{
      flute(rack(-.23,.762,.275,-.28,.214,.142,.218,.048));
      flute(rack(.248,1.358,-.31,.232,.256,.142,.218,.048));
    }
  } else if(kind==='oboe'||kind==='clarinet'||kind==='bassoon') {
    for(const side of seats===1?[0]:[-1,1]){
      const bass=kind==='bassoon',oboe=kind==='oboe';
      const g=node(stage,side*(bass?.437:.383),0,side*.133);
      g.rotation.y=side===0?.09:side<0?.31:-.28;
      if(bass)bassoon(g,side);else reedPairMember(g,oboe,side);
    }
  } else if(kind==='horn') {
    for(const s of seats===1?[0]:[-1,1]){
      const g=rack(s*.543,1.033+s*.073,s*.086,s<0?.048:-.29,-.12+s*.06,.401,.136,.278);
      horn(g);
    }
  } else if(kind==='trumpet'||kind==='trombone'){
    const high=kind==='trumpet',build=high?trumpet:trombone;
    const reach=high?.155:.184;
    if(seats===1)build(rack(0,1.145,0,-.46,.163,.237,.14,reach));
    else{
      build(rack(-.225,.667,.286,-.54,.123,.237,.14,reach));
      build(rack(.216,1.211,-.312,-.334,.159,.237,.14,reach));
    }
  } else {
    throw new Error('Unknown wind section '+kind);
  }
  stage.updateMatrixWorld(true);
  for(const [list,isMetal] of [[metal,true],[solid,false]]) {
    const mesh=concertBatch(T,list,{
      metalness:isMetal?.84:.18, roughness:isMetal?.215:.31, envMapIntensity:isMetal?1.36:.94
    });
    mesh.name=kind+(isMetal?' metalwork':' body and supports');
    result.add(mesh);
  }
  result.name=kind;
  result.userData.seats=seats;
  return result;
}
