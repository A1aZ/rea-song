// Project instruments. Rigid parts are batched alongside the original mic and
// bass in createBand. All geometry and textures are generated locally.
function createAcoustics(T,kind,root,h){
  const {mat,node,put,box,cyl,bar,oval,ring,hose,lathe,plate,screw,winding,
    nickel,steel,alloy,gun,gold,brass,edge,abs,rubber,inset,bone,blackWire}=h;
  const pi=Math.PI, tau=2*pi, nylon=kind==='nylon', perc=kind==='perc', side=nylon?-1:1;
  const lacquer=mat(0x68240f,.085,.29), rosewood=mat(0x371713,.12,.31);
  const ebony=mat(0x201818,.075,.47), brassWire=mat(0xeacf88,.68,.28);
  const pearl=mat(0xfff8dd,.26,.21), turquoise=mat(0x219f9b,.29,.28);
  const garnet=mat(0xb02e1d,.18,.22), cherry=mat(0xaf4618,.055,.28);
  // Straight bookmatched grain with slight, deterministic growth-ring bends.
  function grain(base){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const q=canvas.getContext('2d');q.fillStyle=base;q.fillRect(0,0,512,512);
    let seed=nylon?235:681;
    const random=()=>((seed=16807*seed%2147483647)/2147483647);
    for(let x=0;x<260;x+=.4+random()*1.5){
      const f=.008+.007*random(), amplitude=.6+3*random();
      q.lineWidth=.3+random()*2;
      q.strokeStyle=random()<.4?'rgba(255,242,196,'+(.035+random()*.13)+')':
        'rgba(85,25,13,'+(.02+random()*.147)+')';
      for(const s of [-1,1]){
        q.beginPath();
        for(let y=0;y<=512;y+=4){
          const offset=amplitude*Math.sin(f*y+x*.016)+5*Math.cos(y*.004+x*.02);
          q.lineTo(256+s*(x+offset),y);
        }
        q.stroke();
      }
    }
    q.fillStyle='rgba(125,56,16,.058)';q.fillRect(255,0,2,512);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return mat(0xffffff,.045,.37,{map});
  }
  function stand(x,z,height,span,rot=0){
    const p=node(root,x,0,z,0,rot);
    for(let i=0;i<3;i++){
      const a=i*tau/3,xx=Math.sin(a),zz=Math.cos(a);
      bar(p,gun,.019,[0,.20,0],[span*xx,.024,span*zz]);
      bar(p,steel,.007,[0,.107,0],[span*.54*xx,.106,span*.54*zz]);
      oval(p,rubber,span*xx,.019,span*zz,.033,.019,.033);
    }
    cyl(p,edge,0,.284,0,.027,.396);
    cyl(p,alloy,0,.19,0,.034,.065);
    cyl(p,nickel,0,(.45+height)*.5,0,.019,height-.45);
    cyl(p,gun,0,.463,0,.033,.074);
    cyl(p,brass,0,.49,0,.034,.008);
    cyl(p,gun,.044,.456,0,.012,.048,'x');
    return p;
  }
  if(!perc){
    // Padded fold-up cradle, yoke and telescopic back support.
    const p=node(root,0,0,.09,-.115,nylon?.08:-.09,nylon?.043:-.05);
    const cradle=node(p,0,0,-.145);
    bar(cradle,gun,.024,[0,.22,0],[0,.922,0]);
    cyl(cradle,rubber,0,.902,0,.037,.071);
    for(const s of [-1,1]){
      bar(root,gun,.024,[0,.25,-.094],[s*.29,.024,.235]);
      bar(root,gun,.022,[0,.275,-.094],[s*.22,.024,-.426]);
      for(const [x,z] of [[.29,.235],[.22,-.426]])oval(root,rubber,s*x,.022,z,.041,.022,.046);
      hose(cradle,edge,.018,[[0,.228,0],[s*.139,.212,.024],
        [s*.145,.204,.185],[s*.145,.204,.256],[s*.145,.232,.268],[s*.145,.277,.269]],28);
      bar(cradle,rubber,.023,[s*.145,.206,.09],[s*.145,.205,.246]);
      hose(cradle,rubber,.016,[[0,.91,0],[s*.066,.91,.014],[s*.074,.91,.162],[s*.075,.935,.20]],18);
    }
    const g=node(p,0,.193,0);
    // The two outlines use different shoulders, waists, neck joints and bridges.
    const outline=new T.Shape();
    outline.moveTo(0,0);
    for(const s of [1,-1]){
      const a=nylon?[[.193,.001,.307,.093,.307,.222],[.307,.368,.178,.398,.185,.498],
        [.19,.565,.234,.58,.234,.66],[.234,.755,.12,.805,0,.805]]:
        [[.232,0,.335,.075,.335,.21],[.335,.35,.219,.396,.219,.484],
        [.219,.538,.254,.577,.254,.63],[.254,.748,.113,.806,0,.806]];
      if(s>0){for(const c of a)outline.bezierCurveTo(...c)}
      else for(let j=a.length-1;j>=0;j--){
        const c=a[j],b=a[j-1]||[0,0,0,0,0,0];
        outline.bezierCurveTo(-c[2],c[3],-c[0],c[1],-b[4],b[5]);
      }
    }
    const top=nylon?.084:.097;
    plate(g,nylon?lacquer:rosewood,outline,-top,2*top-.009,.005,16);
    plate(g,bone,outline,-top-.005,.006,.002,16);
    plate(g,rosewood,outline,-top-.009,.004,.0015,16);
    bar(g,bone,.0016,[0,.006,-top-.011],[0,.798,-top-.011]);
    plate(g,bone,outline,top-.008,.008,.002,16);
    plate(g,ebony,outline,top,.002,.0009,16).scale.set(.986,.989,1);
    const yHole=nylon?.522:.508,rad=nylon?.073:.083;
    const soundhole=new T.Path();soundhole.absarc(0,yHole,rad,0,tau,true);
    outline.holes.push(soundhole);
    const board=plate(g,grain(nylon?'#e68e3f':'#ffd580'),outline,top+.002,.003,.0006,20);
    const pos=board.geometry.attributes.position,uv=board.geometry.attributes.uv;
    for(let j=0;j<pos.count;j++)uv.setXY(j,.5+pos.getX(j)/.74,pos.getY(j)/.84);
    board.scale.set(.976,.977,1);board.position.y=.009;
    // Recessed opening with layered marquetry rings. A small inner shadow
    // avoids showing a bright specular glint on the inside of the soundbox.
    const face=top+.006;
    cyl(g,inset,0,yHole,face+.0001,rad,.0008,'z',64);
    for(const [off,r,m] of [[.002,.002,rosewood],[.01,.007,nylon?rosewood:ebony],
      [.006,.0011,bone],[.015,.0012,brassWire],[.021,.0013,ebony]]){
      ring(g,m,0,yHole,face+.0004,rad+off,r,'z',80);
    }
    for(let i=0;i<52;i++){
      const a=i*tau/52;
      const m=nylon?[gold,garnet,pearl,turquoise][i%4]:[pearl,turquoise][i%2];
      box(g,m,Math.sin(a)*(rad+.01),yHole+Math.cos(a)*(rad+.01),face+.0076,
          .0046,.0046,.0009).rotation.z=pi/4-a;
    }
    if(!nylon){
      const pick=new T.Shape();
      pick.moveTo(.033,.39);pick.bezierCurveTo(.069,.396,.12,.446,.118,.511);
      pick.bezierCurveTo(.117,.548,.143,.561,.163,.525);
      pick.bezierCurveTo(.185,.483,.217,.36,.168,.317);
      pick.bezierCurveTo(.136,.291,.043,.34,.033,.39);
      plate(g,rosewood,pick,face,.002,.001);
    }
    const bridge=nylon?.259:.221, length=nylon?1.092:1.06, nut=bridge+length;
    const head=node(g,0,nut,face+.008,-.212);
    const neckWidth=nylon?.045:.038, end=bridge+length*2**(-(nylon?19:20)/12);
    box(g,lacquer,0,(nut+.749)/2,face-.018,neckWidth*2.02,nut-.749,.041,.018);
    box(g,rosewood,0,.811,.034,.089,.096,.134,.021);
    box(g,bone,0,.813,-.034,.071,.077,.007,.002);
    const taper=(v)=>neckWidth+(nut-v)*.009;
    const fretboard=new T.Shape();
    fretboard.moveTo(-neckWidth,nut);fretboard.lineTo(neckWidth,nut);
    fretboard.lineTo(taper(end),end);fretboard.lineTo(-taper(end),end);fretboard.closePath();
    plate(g,ebony,fretboard,face+.0008,.010,.0009);
    let last=nut;
    for(let i=1;i<=(nylon?19:20);i++){
      const y=bridge+length*2**(-i/12), half=taper(y);
      cyl(g,nylon?brassWire:nickel,0,y,face+.012,.0015,2*half,'x',8);
      if([3,5,7,9,12,15,17].includes(i)){
        if(nylon)oval(g,bone,-half-.001,(y+last)/2,face+.006,.001,.003,.003);
        else for(const x of (i===12?[-.018,.018]:[0])){
          box(g,pearl,x,(y+last)/2,face+.0117,.008,.008,.001).rotation.z=pi/4;
        }
      }
      last=y;
    }
    box(g,bone,0,nut,face+.009,neckWidth*2.03,.009,.017,.001);
    box(head,rosewood,0,.017,-.019,2*neckWidth,.044,.038,.008);
    if(nylon){
      // Open head with two sets of lateral rollers and pearloid keys.
      box(head,lacquer,0,.126,-.016,.025,.208,.033,.006);
      for(const s of [-1,1]){
        box(head,rosewood,.051*s,.119,-.016,.022,.191,.033,.006);
        box(head,gold,.063*s,.122,-.016,.005,.163,.026,.002);
      }
      for(const y of [.037,.207])box(head,lacquer,0,y,-.015,.122,.031,.034,.006);
      for(const i of [-1,0,1])oval(head,rosewood,i*.036,.216,-.016,.025,.016,.017);
    }else{
      const tip=new T.Shape();
      tip.moveTo(-.036,.003);tip.lineTo(-.057,.061);tip.lineTo(-.054,.204);
      tip.bezierCurveTo(-.029,.195,-.012,.201,0,.211);
      tip.bezierCurveTo(.012,.201,.029,.195,.054,.204);
      tip.lineTo(.057,.061);tip.lineTo(.036,.003);tip.closePath();
      plate(head,rosewood,tip,-.03,.031,.003);
      box(head,pearl,0,.128,.004,.015,.015,.001).rotation.z=pi/4;
      for(const y of [.105,.151])oval(head,turquoise,0,y,.004,.004,.006,.001);
    }
    const anchors=[];
    g.updateWorldMatrix(true,true);
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const y=.069+.051*i,x=(nylon?.027:.036)*s, alloy=nylon?gold:nickel;
      if(nylon){
        cyl(head,bone,x,y,-.016,.008,.036,'x');
        cyl(head,brassWire,x,y,-.016,.009,.009,'x');
        cyl(head,gold,s*.068,y,-.016,.011,.008,'x');
      }else{
        cyl(head,nickel,x,y,.003,.012,.006,'z');
        cyl(head,steel,x,y,.012,.006,.014,'z');
        cyl(head,brassWire,x,y,.011,.007,.006,'z');
        box(head,alloy,x,y,-.037,.032,.037,.019,.005);
      }
      cyl(head,alloy,.065*s,y,nylon?-.016:-.037,.004,.039,'x');
      oval(head,nylon?pearl:nickel,.088*s,y,nylon?-.016:-.037,.009,.015,.010);
      const a=head.localToWorld(new T.Vector3(x,y,nylon?-.007:.018));
      anchors[s<0?i:5-i]=g.worldToLocal(a).toArray();
    }
    box(g,nylon?rosewood:ebony,0,bridge-.009,face+.007,.29,.048,.014,.004);
    box(g,nylon?cherry:ebony,0,bridge-.013,face+.012,.125,.039,.016,.003);
    box(g,bone,0,bridge,face+.021,.116,.006,.006,.001).rotation.z=nylon?0:-.049;
    const spacing=nylon?.014:.012;
    for(let i=0;i<6;i++){
      const xb=(i-2.5)*.019,xn=(i-2.5)*spacing, y=bridge-.023;
      const path=[[xb,y,face+.021],[xb,bridge-.04*xb,face+.024],[xn,nut,face+.018],anchors[i]];
      oval(g,nylon?bone:pearl,xb,y,face+.021,.0038,.0038,.0038,10);
      for(let j=1;j<path.length;j++)bar(g,(i>=3&&nylon)?pearl:(nylon?nickel:brassWire),.00116-i*.00009,path[j-1],path[j],6);
    }
    // Small upholstered seat, foot ring and braced legs, with a low
    // condenser microphone aimed towards the neck joint on the opposite side.
    const stool=node(root,side*.681,0,-.33);
    cyl(stool,gun,0,.619,0,.264,.073,'y',48);
    cyl(stool,nylon?lacquer:rosewood,0,.656,0,.272,.067,'y',48);
    ring(stool,brass,0,.634,0,.269,.005,'y');
    oval(stool,nylon?lacquer:rosewood,0,.682,0,.272,.027,.272,36);
    ring(stool,alloy,0,.246,0,.245,.014,'y');
    for(let i=0;i<4;i++){
      const s=Math.sin(pi/4+i*pi/2),c=Math.cos(pi/4+i*pi/2);
      bar(stool,gun,.021,[s*.188,.613,c*.188],[s*.28,.021,c*.28]);
      oval(stool,rubber,s*.28,.019,c*.28,.029,.018,.029);
    }
    const boom=stand(-side*.639,.283,.606,.305,.26);
    const a=[-side*.639,.603,.283],b=[-side*.188,.74,.367];
    bar(root,gun,.014,a,b);
    cyl(boom,alloy,0,.604,0,.035,.081,'x');
    const mic=node(root,...b,0,side<0?1.05:-1.05,0);
    cyl(mic,gun,0,0,0,.031,.149,'z');
    cyl(mic,brass,0,0,-.065,.032,.011,'z');
    cyl(mic,nickel,0,0,-.099,.027,.053,'z');
    for(let j=0;j<5;j++)ring(mic,alloy,0,0,-.084-j*.009,.027,.0018,'z',18);
    root.updateMatrixWorld(true);
    const jack=mic.localToWorld(new T.Vector3(0,0,.069));
    hose(root,blackWire,.006,[jack.toArray(),[b[0]-side*.16,.658,.446],
      [a[0],.521,.354],[a[0]-.018,.193,.353],[a[0],.023,.463],
      ...winding(-side*.4,.695,.173,1.32,pi,side),[0,.013,.794],[side*.338,.011,.398],
      [side*.477,.01,.043]],98);
    return;
  }
  // A matched pair of hand drums on a bracket, jingles on a hook and a
  // separate narrow holder for two turned, hand-painted wooden shakers.
  const pair=stand(-.29,.14,1.03,.43,-.45);
  bar(pair,alloy,.031,[-.61,1.00,0],[.086,1.00,0]);
  for(const s of [-1,1]){
    const rad=s<0?.262:.216, hoop=rad+.014, tone=s<0?cherry:lacquer;
    const d=node(pair,s*.298,1.13,0,.12,0,-.078*s);
    lathe(d,tone,0,0,0,[[0,-.34],[rad*.72,-.34],[rad*.79,-.32],[rad*.91,-.13],[rad,-.015],[rad,0],[0,0]]);
    cyl(d,pearl,0,.006,0,rad,.017,'y',52);
    ring(d,bone,0,.012,0,rad,.011,'y');
    ring(d,nickel,0,-.027,0,hoop,.018,'y');
    ring(d,gold,0,-.051,0,rad,.005,'y');
    ring(d,gun,0,-.311,0,rad*.8,.018,'y');
    for(let j=0;j<6;j++){
      const a=j*tau/6, x=Math.sin(a),z=Math.cos(a);
      bar(d,steel,.009,[x*(hoop+.012),-.029,z*(hoop+.012)],[x*rad*.85,-.349,z*rad*.85]);
      cyl(d,nickel,x*hoop,-.046,z*hoop,.021,.056,'y',8);
      cyl(d,alloy,x*rad*.85,-.343,z*rad*.85,.017,.036,'y',6);
    }
  }
  const tray=stand(.448,-.085,1.025,.358);
  box(tray,gun,0,1.03,0,.555,.052,.206,.015);
  for(const s of [-1,1]){
    const m=node(tray,s*.13,1.02,0,.165,0,-s*.30), color=s<0?garnet:turquoise;
    cyl(m,edge,0,.005,0,.048,.134);
    ring(m,gold,0,.079,0,.044,.005,'y',24);
    lathe(m,cherry,0,0,0,[[0,-.17],[.025,-.17],[.038,-.14],[.029,.041],[.023,.18],[.038,.222],[0,.237]],'y',24);
    lathe(m,color,0,0,0,[[0,.174],[.051,.187],[.087,.219],[.117,.262],[.139,.309],
      [.143,.357],[.134,.416],[.107,.454],[.066,.48],[.023,.49],[0,.49]],'y',38);
    for(const [r,y,w,finish] of [[.04,.183,.011,gold],[.13,.289,.007,gold],[.142,.357,.018,bone],
      [.143,.338,.004,rosewood],[.14,.378,.005,rosewood],[.13,.422,.005,gold]])ring(m,finish,0,y,0,r,w,'y');
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      const b=node(m,.155*Math.sin(a),.357,.155*Math.cos(a),0,a,pi/4);
      box(b,color,0,0,0,.018,.018,.009);
    }
  }
  bar(tray,alloy,.012,[0,.944,0],[0,.944,.231]);
  const tamb=node(tray,0,.71,.218,.135,-.27,.03);
  for(const z of [-.046,.046])ring(tamb,lacquer,0,0,z,.237,.017);
  for(let i=0;i<10;i++){
    const a=i*tau/10;
    const c=node(tamb,0,0,0,0,0,a);
    box(c,rosewood,.237,0,0,.03,.063,.094,.006);
    const j=node(c,0,0,0,0,0,pi/10);
    bar(j,brass,.005,[.237,0,-.047],[.237,0,.047]);
    for(const z of [-.012,.012]){
      oval(j,i%2?gold:nickel,.237,0,z,.051,.051,.009,16);
      ring(j,steel,.237,0,z,.049,.002,'z',20);
    }
  }
}
