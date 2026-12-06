import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GALLERY_HALL as HALL } from './gallery-hall.js';

// The cabinet, scale, needle and lamp share one transform; none can drift away.
export function buildGalleryRadioProp(ctx,materials){
  const {THREE:T,canvasTex,scene}=ctx,{wood,edge,brass,darkBrass,shadow}=materials;
  const group=new T.Group();group.name='Gallery walnut radio';group.position.set(HALL.radioX,.8,HALL.propZ);group.rotation.y=Math.PI;scene.add(group);
  const clothTex=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle='#b7a57b';g.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){g.fillStyle=i%9?'rgba(68,53,34,.36)':'rgba(235,218,176,.52)';g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);}
    for(let y=1;y<h;y+=6)for(let x=(y%12?2:5);x<w;x+=6){g.fillStyle='rgba(44,34,23,.3)';g.fillRect(x,y,1,2);}
  });
  const cloth=new T.MeshStandardMaterial({map:clothTex,roughness:1,color:0xd4c8aa});
  const bakelite=new T.MeshStandardMaterial({color:0x332a20,roughness:.43,metalness:.05});
  const batches=new Map();
  function add(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(geo.index){const flat=geo.toNonIndexed();geo.dispose();geo=flat;}
    geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));
    if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);
  }
  const box=(w,h,d,mat,x,y,z)=>add(new T.BoxGeometry(w,h,d),mat,x,y,z);
  const shape=new T.Shape();shape.moveTo(-.31,.025);shape.lineTo(.31,.025);shape.lineTo(.31,.325);shape.quadraticCurveTo(.31,.405,.23,.405);shape.lineTo(-.23,.405);shape.quadraticCurveTo(-.31,.405,-.31,.325);shape.closePath();
  add(new T.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:true,bevelSize:.009,bevelThickness:.007,bevelSegments:3,curveSegments:16}),wood,0,0,-.14);
  // The face panel is recessed within a softly rounded veneered cabinet.
  box(.555,.315,.012,shadow,0,.214,.143);
  box(.535,.294,.012,edge,0,.214,.151);
  box(.505,.272,.012,shadow,0,.214,.159);
  box(.28,.238,.008,cloth,-.095,.222,.168);
  for(const x of [-.225,-.18,-.135,-.09,-.045,0,.045])box(.009,.24,.013,wood,x,.222,.18);
  box(.18,.10,.013,brass,.155,.279,.168);
  for(const x of [-.21,.21]){box(.095,.025,.21,shadow,x,.0125,-.005);box(.075,.015,.19,edge,x,.031,-.005);}
  box(.57,.018,.026,edge,0,.049,.155);
  // Two actual ridged knobs sit below the tuning window.
  for(const x of [.105,.217]){
    add(new T.CylinderGeometry(.035,.038,.034,28),bakelite,x,.137,.19,Math.PI/2);
    add(new T.TorusGeometry(.026,.002,5,28),darkBrass,x,.137,.209);
    for(let k=0;k<18;k++){const a=k*Math.PI/9;box(.0025,.009,.014,edge,x+Math.cos(a)*.034,.137+Math.sin(a)*.034,.196);}
    box(.003,.013,.002,brass,x,.151,.209);
  }
  const parts=[];
  for(const [mat,geos]of batches){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.name='Radio '+(mat===cloth?'woven speaker cloth':mat===wood?'walnut cabinet':mat===bakelite?'ridged knobs':'trim');group.add(mesh);parts.push(mesh);geos.forEach(g=>g.dispose());}
  const scaleTex=canvasTex(768,256,(g,w,h)=>{
    g.fillStyle='#e6dcc4';g.fillRect(0,0,w,h);g.strokeStyle='#796842';g.lineWidth=5;g.strokeRect(10,10,w-20,h-20);
    g.fillStyle='#20251d';g.textAlign='center';g.textBaseline='middle';g.font='600 54px Georgia,serif';
    for(let i=0;i<5;i++)g.fillText(String(550+i*100),64+i*160,82);
    g.strokeStyle='#30352a';for(let i=0;i<=40;i++){const x=64+i*16;g.lineWidth=i%10?3:6;g.beginPath();g.moveTo(x,i%10?165:142);g.lineTo(x,202);g.stroke();}
  });
  const scale=new T.Mesh(new T.PlaneGeometry(.167,.08),new T.MeshStandardMaterial({map:scaleTex,roughness:.72}));scale.name='Radio ivory tuning scale';scale.position.set(.155,.279,.178);group.add(scale);parts.push(scale);
  const needle=new T.Mesh(new T.BoxGeometry(.002,.037,.002),new T.MeshStandardMaterial({color:0x81543a,roughness:.7}));needle.name='Radio tuning needle';needle.position.set(.0854,.273,.181);group.add(needle);parts.push(needle);
  const pilot=new T.Mesh(new T.SphereGeometry(.007,10,6),new T.MeshBasicMaterial({color:0x77623c}));pilot.name='Radio pilot lamp';pilot.position.set(.155,.202,.179);group.add(pilot);parts.push(pilot);
  // Scale endpoints follow the printed tick positions, increasing left to right.
  function setState(dial,on){needle.position.x=.155+((Math.max(550,Math.min(950,dial))-550)/400-.5)*(.167*640/768);pilot.material.color.setHex(on?0xffc276:0x77623c);}
  setState(550,false);
  return {group,parts,needle,pilot,scale,setState};
}
