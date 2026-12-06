import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildGrandfatherClock} from '../src/scripts/gallery-grandfather-clock.js';
import {buildGalleryRadioProp} from '../src/scripts/gallery-radio-prop.js';
const rotations=[],numerals=[];
const context=new Proxy({rotate:a=>rotations.push(a),fillText:s=>numerals.push(s)},{get:(o,k)=>k in o?o[k]:(()=>{})});
const canvas=()=>({width:512,height:512,getContext:()=>context});
globalThis.document={createElement:()=>canvas()};
const root=new THREE.Group();
const visual=buildGrandfatherClock({THREE,canvasTex:(w,h,fn)=>{const c=canvas();c.width=w;c.height=h;fn(context,w,h);return new THREE.CanvasTexture(c);}},root);
root.updateMatrixWorld(true);
const bounds=new THREE.Box3().setFromObject(root);
assert.ok(bounds.min.y>=-.001&&bounds.max.y<2.35,'Clock must stand on floor below cabin ceiling');
assert.ok(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<.34,'Clock must fit existing walking clearance');
// The plinth may project farther; the note itself sits on the trunk at y=1.17.
for(const x of [-.17,0,.17])for(const y of [1.0,1.17,1.35]){
 const ray=new THREE.Raycaster(new THREE.Vector3(x,y,-.4),new THREE.Vector3(0,0,1));
 const hits=ray.intersectObject(root,true);assert.ok(hits.length&&hits[0].point.z>-.156,'Back-note rectangle must sit outside the trunk');
}
assert.ok(Math.hypot(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x)),Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z)))<.55,'Entire case including handle fits the existing obstacle radius');
assert.equal(visual.pendHinge.parent,root);
assert.equal(visual.faceTex.image.width,512);
visual.drawFace(3,45);
assert.equal(new Set(numerals).size,12);
assert.ok(Math.abs(rotations.at(-2)-Math.PI*3.75/6)<1e-10);
assert.ok(Math.abs(rotations.at(-1)-Math.PI*1.5)<1e-10);
visual.drawFace(12,0);assert.equal(rotations.at(-2),0);assert.equal(rotations.at(-1),0);
visual.drawFace(2,30);assert.ok(Math.abs(rotations.at(-2)-Math.PI*2.5/6)<1e-10);assert.ok(Math.abs(rotations.at(-1)-Math.PI)<1e-10);
let meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;const a=o.geometry.attributes.position.array;assert.ok([...a].every(Number.isFinite));}});
assert.ok(meshes<=20,'Clock visual must keep draw-call additions bounded');
assert.equal(visual.pendDoor.material.depthWrite,false);
assert.ok(visual.pendDoor.material.opacity<=.15);
console.log(JSON.stringify({pass:true,meshCount:meshes,dialResolution:512,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},timesChecked:['12:00','2:30','3:45'],backNotePlaneClear:true}));
const radio=buildGalleryRadioProp({THREE,scene:new THREE.Scene(),canvasTex:(w,h,fn)=>{const c=canvas();c.width=w;c.height=h;fn(context,w,h);return new THREE.CanvasTexture(c);}},visual.materials);
radio.group.updateMatrixWorld(true);const radioBounds=new THREE.Box3().setFromObject(radio.group);
assert.ok(radioBounds.min.y>=.799&&radioBounds.max.y<1.23,'Radio feet sit on existing table');
assert.ok(radioBounds.max.z<6.57&&radioBounds.min.x>-2.9,'Radio stays clear of clock and back wall');
let radioMeshes=0;radio.group.traverse(o=>{if(o.isMesh)radioMeshes++;});assert.ok(radioMeshes<=12);
const worldNeedles=[];
for(const dial of [550,740,950]){
 radio.setState(dial,dial===740);radio.group.updateMatrixWorld(true);
 assert.equal(radio.needle.parent,radio.group);assert.equal(radio.pilot.parent,radio.group);
 assert.ok(Math.abs(radio.needle.position.x-(.155+((dial-550)/400-.5)*(.167*640/768)))<1e-10);
 worldNeedles.push(radio.needle.getWorldPosition(new THREE.Vector3()).toArray());
}
assert.ok(worldNeedles[0][0]>worldNeedles[1][0]&&worldNeedles[1][0]>worldNeedles[2][0],'Increasing scale follows rotated cabinet');
assert.ok(worldNeedles.every(v=>Math.abs(v[2]-(6.25-.181))<1e-10));
console.log(JSON.stringify({radioPass:true,radioMeshCount:radioMeshes,bounds:{min:radioBounds.min.toArray(),max:radioBounds.max.toArray()},dialPositions550740950:worldNeedles,sharedWoodAndBrass:true}));
