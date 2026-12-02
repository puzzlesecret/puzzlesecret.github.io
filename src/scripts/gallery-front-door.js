import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* The everyday entrance from the snowy step: oak and iron, never vault gold.
   Its meshes are decorative. The original exit target and navigation stay intact. */
export function buildFrontDoor({ THREE, scene, canvasTex }) {
  const door = new THREE.Group(); door.name = 'Keeper cottage front door';
  door.position.set(0, 0, 3.95); scene.add(door);
  const grain = canvasTex(256, 512, (g,w,h) => {
    g.fillStyle='#a2947b';g.fillRect(0,0,w,h);
    for(let i=0;i<160;i++) {
      const x=i*w/160;
      g.strokeStyle=i%3?'rgba(66,53,39,.18)':'rgba(226,210,174,.22)';
      g.lineWidth=i%5 ? .6 : 1.5;g.beginPath();
      for(let y=0;y<=h;y+=8) {
        const dx=Math.sin(y*.019+i*.37)*1.7+Math.sin(y*.047+i*.5)*.9;
        if(!y)g.moveTo(x+dx,y);else g.lineTo(x+dx,y);
      }
      g.stroke();
    }
    for(const [x,y] of [[71,189],[190,392]]) for(let r=2;r<15;r+=2) {
      g.strokeStyle='rgba(63,48,35,.20)';g.lineWidth=.8;g.beginPath();g.ellipse(x,y,r*.42,r*1.7,.12,0,Math.PI*2);g.stroke();
    }
    const wear=g.createLinearGradient(0,h*.75,0,h);
    wear.addColorStop(0,'rgba(54,52,42,0)');wear.addColorStop(1,'rgba(54,52,42,.22)');
    g.fillStyle=wear;g.fillRect(0,0,w,h);
  });
  const timber=new THREE.MeshStandardMaterial({map:grain,color:0x9b815e,roughness:.94});
  const edge=new THREE.MeshStandardMaterial({map:grain,color:0x766147,roughness:.95});
  const iron=new THREE.MeshStandardMaterial({color:0x343c3e,roughness:.72,metalness:.45});
  const rubbed=new THREE.MeshStandardMaterial({color:0x687071,roughness:.52,metalness:.55});
  const seam=new THREE.MeshStandardMaterial({color:0x302d27,roughness:1});
  const stone=new THREE.MeshStandardMaterial({color:0x8d8b7d,roughness:1});
  const batches=new Map();
  function part(geo,mat,x,y,z,rz=0) {
    if(geo.index){const indexed=geo;geo=geo.toNonIndexed();indexed.dispose();}
    geo.rotateZ(rz);geo.translate(x,y,z);
    if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);
  }
  const box=(w,h,d,mat,x,y,z,rz=0)=>part(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rz);
  const round=(w,h,d,mat,x,y,z,r=.015)=>part(new RoundedBoxGeometry(w,h,d,1,r),mat,x,y,z);
  // A dark backing fills each seam and seals the original 2.4m cabin opening.
  box(2.36,3.18,.12,seam,0,1.59,.025);
  const tones=[0x9c8564,0xa08b6b,0x938063];
  const planks=tones.map(color=>{const m=timber.clone();m.color.set(color);return m;});
  for(let i=0;i<7;i++)round(.307,3.02,.115,planks[i%3],(i-3)*.313,1.55,-.062,.013);
  // Solid jambs and lintel are separate timbers, not another flat rectangle.
  for(const x of [-1.16,1.16])round(.17,3.2,.24,edge,x,1.6,-.025,.022);
  round(2.50,.18,.24,edge,0,3.15,-.025,.025);
  round(2.25,.115,.27,stone,0,.055,-.09,.018);
  // Interior ledges and a lower diagonal brace hold the planks together.
  for(const y of [.35,1.65,2.76])round(2.08,.16,.08,edge,0,y,-.157,.012);
  const dx=1.84,dy=1.08;
  box(Math.hypot(dx,dy),.13,.075,edge,0,.98,-.153,Math.atan2(dy,dx));
  // Hand-forged straps taper away from the hinge pins on the right jamb.
  for(const y of [.42,2.68]) {
    const shape=new THREE.Shape();
    shape.moveTo(1.08,-.075);shape.lineTo(-.51,-.052);
    shape.quadraticCurveTo(-.67,-.12,-.81,0);
    shape.quadraticCurveTo(-.67,.12,-.51,.052);shape.lineTo(1.08,.075);shape.closePath();
    part(new THREE.ExtrudeGeometry(shape,{depth:.026,bevelEnabled:true,bevelSegments:1,bevelSize:.005,bevelThickness:.005,steps:1}),iron,0,y,-.22);
    const pin=new THREE.CylinderGeometry(.035,.035,.25,10);part(pin,rubbed,1.07,y,-.19);
    for(const x of [-.5,-.06,.43,.94])part(new THREE.SphereGeometry(.025,8,6),rubbed,x,y,-.235);
  }
  // An iron thumb latch at hand height; the handle visibly stands off the wood.
  round(.15,.43,.035,iron,-.79,1.28,-.185,.025);
  for(const y of [1.12,1.44])part(new THREE.SphereGeometry(.02,8,6),rubbed,-.79,y,-.215);
  const handle=new THREE.TorusGeometry(.10,.016,6,16,Math.PI*1.65);
  handle.scale(.65,1.35,1);handle.rotateZ(-.62);part(handle,rubbed,-.79,1.27,-.26);
  round(.25,.045,.07,iron,-.72,1.47,-.24,.01);
  round(.05,.14,.08,iron,-1.065,1.47,-.20,.01);
  for(const [material,geos] of batches) {
    const merged=mergeGeometries(geos,false);
    const mesh=new THREE.Mesh(merged,material);mesh.name='Cottage door timber and iron';mesh.raycast=()=>{};door.add(mesh);
    for(const geo of geos)geo.dispose();
  }
  return door;
}
