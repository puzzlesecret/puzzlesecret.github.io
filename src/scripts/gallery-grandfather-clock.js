import { clockPendulumAngle } from './gallery-clock-sound.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const GRANDFATHER_CLOCK_FACE = Object.freeze({y:1.842,z:.211});

// Local coordinates retain the existing clock root, back-note plane and hinge.
export function buildGrandfatherClock(ctx, clock) {
  const { THREE: T, canvasTex } = ctx;
  clock.name='Gallery grandfather clock';
  const grain = canvasTex(256, 512, (g,w,h) => {
    g.fillStyle='#826343';g.fillRect(0,0,w,h);
    for(let x=0;x<w;x++){
      g.strokeStyle=`rgba(${x%5?36:224},${x%5?25:193},${x%5?18:145},${.08+.06*(1+Math.sin(x*1.71))})`;
      g.lineWidth=x%7? .6:1.3;g.beginPath();
      for(let y=0;y<=h;y+=8){const a=x+1.8*Math.sin(y*.022+x*.08)+.6*Math.sin(y*.07+x);if(y)g.lineTo(a,y);else g.moveTo(a,y);}g.stroke();
    }
    // Fine pores and small worn flecks, without oversized knots on the case.
    let s=4121;const r=()=>((s=s*16807%2147483647)/2147483647);
    for(let i=0;i<1200;i++){g.fillStyle=i%4?'rgba(30,23,17,.12)':'rgba(236,211,168,.13)';g.fillRect(r()*w,r()*h,.5,1+r()*4);}
  });
  grain.anisotropy=8;
  const wood=new T.MeshStandardMaterial({map:grain,color:0xa08363,roughness:.79});
  const edge=new T.MeshStandardMaterial({map:grain,color:0xc0a07a,roughness:.73});
  const shadow=new T.MeshStandardMaterial({color:0x241d17,roughness:.94});
  const brass=new T.MeshStandardMaterial({color:0xa38b54,metalness:.65,roughness:.48});
  const darkBrass=new T.MeshStandardMaterial({color:0x615333,metalness:.55,roughness:.65});
  const batches=new Map();
  function add(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(geo.index){const flat=geo.toNonIndexed();geo.dispose();geo=flat;}
    const transform=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));
    geo.applyMatrix4(transform);if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);
  }
  const box=(w,h,d,mat,x,y,z)=>add(new T.BoxGeometry(w,h,d),mat,x,y,z);
  const ring=(r,tube,mat,x,y,z)=>add(new T.TorusGeometry(r,tube,6,48),mat,x,y,z);
  // Stepped feet and a paneled plinth, with a narrower hollow waist above.
  box(.58,.055,.35,wood,0,.0275,.01);
  box(.55,.05,.33,edge,0,.08,.01);
  box(.49,.22,.30,wood,0,.215,.005);
  box(.41,.145,.012,shadow,0,.215,.162);
  box(.37,.115,.016,wood,0,.215,.174);
  for(const x of [-.213,.213])box(.018,.17,.018,edge,x,.215,.174);
  for(const y of [.13,.30])box(.44,.016,.025,edge,0,y,.174);
  box(.54,.045,.34,edge,0,.3475,.01);
  box(.47,.04,.31,wood,0,.39,.005);
  // A real cavity: back and side pieces, with no opaque board across the front.
  box(.43,1.12,.024,shadow,0,.965,-.142);
  for(const x of [-.192,.192]){
    box(.055,1.13,.32,wood,x,.965,.012);
    box(.018,1.08,.022,edge,x,.965,.184);
  }
  box(.43,.07,.32,wood,0,1.50,.012);
  box(.49,.045,.35,edge,0,1.555,.012);
  // Arched bonnet: a quiet cottage silhouette, rather than gilded scrollwork.
  const bonnet=new T.Shape();bonnet.moveTo(-.30,1.59);bonnet.lineTo(.30,1.59);bonnet.lineTo(.30,2.02);
  bonnet.quadraticCurveTo(.30,2.23,0,2.25);bonnet.quadraticCurveTo(-.30,2.23,-.30,2.02);bonnet.closePath();
  add(new T.ExtrudeGeometry(bonnet,{depth:.285,bevelEnabled:true,bevelSize:.012,bevelThickness:.009,bevelSegments:2,steps:1,curveSegments:18}),wood,0,0,-.142);
  // Narrow arched front molding follows the hood outline.
  const arch=new T.Shape();arch.moveTo(-.315,2.01);arch.quadraticCurveTo(-.315,2.25,0,2.275);arch.quadraticCurveTo(.315,2.25,.315,2.01);
  arch.lineTo(.287,2.01);arch.quadraticCurveTo(.287,2.222,0,2.245);arch.quadraticCurveTo(-.287,2.222,-.287,2.01);arch.closePath();
  add(new T.ExtrudeGeometry(arch,{depth:.026,bevelEnabled:false,curveSegments:24}),edge,0,0,.151);
  box(.64,.035,.35,edge,0,1.59,.012);
  box(.53,.445,.018,shadow,0,1.842,.163);
  for(const x of [-.269,.269]){
    box(.035,.43,.045,edge,x,1.84,.18);
    box(.014,.35,.016,wood,x,1.84,.21);
  }
  for(const y of [1.616,2.065])box(.55,.025,.036,edge,0,y,.183);
  ring(.214,.011,darkBrass,0,1.842,.193);
  ring(.205,.005,brass,0,1.842,.211);
  // Small brass corner rosettes echo the dial, without dominating the wood.
  for(const x of [-.231,.231])for(const y of [1.64,2.04]){
    add(new T.CylinderGeometry(.015,.015,.006,12),darkBrass,x,y,.192,Math.PI/2);
    ring(.009,.002,brass,x,y,.197);
  }
  box(.10,.016,.014,brass,0,2.153,.167);
  // Fine suspension lines connect the weights to the hidden movement above.
  for(const x of [-.085,.085])add(new T.CylinderGeometry(.0018,.0018,.16,6),darkBrass,x,1.435,.015);
  // Merge static pieces per material; the silhouette does not cost one draw per molding.
  const parts=[];
  for(const [mat,geos] of batches){
    const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.name='Clock case '+(mat===wood?'walnut':mat===edge?'moldings':mat===shadow?'recesses':'brass');
    clock.add(mesh);parts.push(mesh);geos.forEach(g=>g.dispose());
  }

  const faceCanvas=document.createElement('canvas');faceCanvas.width=faceCanvas.height=512;
  const faceTex=new T.CanvasTexture(faceCanvas);faceTex.colorSpace=T.SRGBColorSpace;faceTex.anisotropy=8;
  const face=new T.Mesh(new T.CircleGeometry(.199,64),new T.MeshStandardMaterial({map:faceTex,roughness:.76}));
  face.position.set(0,GRANDFATHER_CLOCK_FACE.y,GRANDFATHER_CLOCK_FACE.z);face.name='Grandfather clock ivory dial';clock.add(face);parts.push(face);
  const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  function drawFace(hh,mm){
    const g=faceCanvas.getContext('2d'),c=256;g.clearRect(0,0,512,512);
    g.fillStyle='#e6dcc4';g.beginPath();g.arc(c,c,255,0,Math.PI*2);g.fill();
    const circle=(r,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(c,c,r,0,Math.PI*2);g.stroke();};
    circle(247,'#786640',3);circle(228,'#756342',1.5);circle(161,'#9d8a60',1.2);
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30,inner=i%5?232:225;g.strokeStyle='#39382b';g.lineWidth=i%5?1.4:3;
      g.beginPath();g.moveTo(c+Math.sin(a)*inner,c-Math.cos(a)*inner);g.lineTo(c+Math.sin(a)*241,c-Math.cos(a)*241);g.stroke();
    }
    g.fillStyle='#35352b';g.font='34px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
    romans.forEach((n,i)=>{const a=i*Math.PI/6;g.fillText(n,c+Math.sin(a)*195,c-Math.cos(a)*195);});
    // Three winding holes are details of the dial, never additional puzzle targets.
    for(const [x,y]of [[211,309],[301,309],[256,337]]){
      g.fillStyle='#baa77a';g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill();g.fillStyle='#464132';g.fillRect(x-2.5,y-2.5,5,5);
    }
    function hand(a,length,width){
      g.save();g.translate(c,c);g.rotate(a);g.fillStyle='#25291f';
      g.beginPath();g.moveTo(-width*.5,22);g.lineTo(-width*.55,-length*.55);g.lineTo(-width*.95,-length*.68);g.lineTo(0,-length);g.lineTo(width*.95,-length*.68);g.lineTo(width*.55,-length*.55);g.lineTo(width*.5,22);g.closePath();g.fill();
      g.restore();
    }
    hand(((hh%12)+mm/60)*Math.PI/6,132,12);hand(mm*Math.PI/30,181,7);
    g.fillStyle='#a18b51';g.beginPath();g.arc(c,c,9,0,Math.PI*2);g.fill();g.fillStyle='#34372a';g.beginPath();g.arc(c,c,3,0,Math.PI*2);g.fill();
    faceTex.needsUpdate=true;
  }

  // Visible rod, weight and rounded bob sit inside the hollow trunk.
  const pendulum=new T.Group();pendulum.name='Grandfather clock pendulum';pendulum.position.set(0,1.51,.06);clock.add(pendulum);
  const rod=new T.Mesh(new T.CylinderGeometry(.005,.005,.82,8),darkBrass);rod.position.set(0,-.41,0);pendulum.add(rod);
  const bob=new T.Mesh(new T.SphereGeometry(.092,24,12),brass);bob.scale.set(1,1,.23);bob.position.set(0,-.82,.005);pendulum.add(bob);
  const bobRing=new T.Mesh(new T.TorusGeometry(.076,.003,6,40),darkBrass);bobRing.position.set(0,-.82,.029);pendulum.add(bobRing);
  for(const x of [-.085,.085]){const weight=new T.Mesh(new T.CylinderGeometry(.018,.018,.23,12),darkBrass);weight.position.set(x,1.24,.015);clock.add(weight);}
  const pendHinge=new T.Group();pendHinge.name='Grandfather clock glazed door hinge';pendHinge.position.set(-.15,.9,.198);clock.add(pendHinge);
  const doorFrame=new T.Group();doorFrame.name='Grandfather clock glazed door';pendHinge.add(doorFrame);
  const doorParts=[];
  function doorBox(w,h,d,mat,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);doorFrame.add(m);doorParts.push(m);}
  for(const x of [.013,.287])doorBox(.026,.98,.025,edge,x,0,.012);
  for(const y of [-.477,.477])doorBox(.3,.026,.025,edge,.15,y,.012);
  const glass=new T.Mesh(new T.PlaneGeometry(.248,.928),new T.MeshStandardMaterial({color:0xd8d9cb,roughness:.22,metalness:.05,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}));
  glass.position.set(.15,0,.015);glass.name='Grandfather clock clear glass';doorFrame.add(glass);doorParts.push(glass);
  for(const y of [-.32,.32])doorBox(.015,.045,.018,darkBrass,.005,y,.029);
  doorBox(.014,.07,.018,brass,.272,-.04,.033);
  parts.push(...doorParts);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tick=(seconds)=>{pendulum.rotation.z=motion?.matches?0:clockPendulumAngle(seconds);};
  return {tick,pendulum,parts,drawFace,faceTex,pendHinge,pendDoor:glass,bob,materials:{wood,edge,brass,darkBrass,shadow}};
}
