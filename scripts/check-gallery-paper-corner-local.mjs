import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {paperPlacements,buildPaperCorner} from '../src/scripts/gallery-paper-corner.js';
import {makePaperLandings,parseWritingState,readWritingState,saveWritingState,paperFlight,WRITING_DESK,WRITING_CHAIR,WRITING_STATE_KEY,LEGACY_WRITING_KEY} from '../src/scripts/gallery-writing-state.js';
const landings=makePaperLandings(),pages=paperPlacements(landings);assert.equal(pages.length,75);assert.equal(pages.filter(p=>p.stack!==null).length,66);assert.equal(pages.filter(p=>p.marked).length,1);assert.deepEqual(makePaperLandings(),landings);
const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};const fresh=readWritingState({storage});assert.equal(fresh.seen,false);assert.equal(saveWritingState(fresh,storage),true);const restored=readWritingState({storage});assert.equal(restored.seen,true);assert.deepEqual(restored.landings,landings);
assert.equal(parseWritingState('{}'),null);assert.equal(parseWritingState(JSON.stringify({...restored,landings:[{x:99}]})),null);assert.equal(readWritingState({storage:{getItem(){throw Error('blocked');}}}).seen,true);assert.equal(saveWritingState(fresh,{setItem(){throw Error('full');}}),false);assert.equal(readWritingState({storage:{getItem:()=>null},knownVisitor:true}).seen,true);
for(let i=0;i<9;i++)for(let n=0;n<=100;n++){const point=paperFlight(landings[i],i,n/100);assert.ok(Object.values(point).every(Number.isFinite));assert.ok(point.y>=.008&&point.y<2.1);if(n===100){assert.ok(Math.abs(point.x-landings[i].x)<1e-9&&Math.abs(point.z-landings[i].z)<1e-9&&Math.abs(point.y-landings[i].y)<1e-9);}}
// Old literal positions translate with the desk, retaining seen/progress.
const legacy=JSON.parse(readFileSync(new URL('./fixtures/gallery-writing-v1.json',import.meta.url),'utf8'));
const migrated=parseWritingState(JSON.stringify(legacy));assert.equal(migrated.v,2);assert.equal(migrated.seen,true);
for(let i=0;i<9;i++){assert.equal(migrated.landings[i].x,legacy.landings[i].x);assert.equal(migrated.landings[i].y,legacy.landings[i].y);assert.equal(migrated.landings[i].angle,legacy.landings[i].angle);assert.equal(migrated.landings[i].z,legacy.landings[i].z+2.8);}
const crossVersion=new Map([[LEGACY_WRITING_KEY,JSON.stringify(legacy)]]),both={getItem:k=>crossVersion.get(k)||null,setItem:(k,v)=>crossVersion.set(k,v)};
assert.equal(saveWritingState(readWritingState({storage:both}),both),true);assert.equal(crossVersion.get(LEGACY_WRITING_KEY),JSON.stringify(legacy));assert.deepEqual(readWritingState({storage:both}).landings,migrated.landings);
// Old tabs can write their old key, never overwrite the candidate's exact layout.
crossVersion.set(LEGACY_WRITING_KEY,JSON.stringify(legacy));assert.deepEqual(readWritingState({storage:both}).landings,migrated.landings);
const newOnly=new Map(),dual={getItem:k=>newOnly.get(k)||null,setItem:(k,v)=>newOnly.set(k,v)};assert.ok(saveWritingState(fresh,dual));assert.equal(JSON.parse(newOnly.get(LEGACY_WRITING_KEY)).v,1);assert.equal(JSON.parse(newOnly.get(LEGACY_WRITING_KEY)).seen,true);assert.deepEqual(readWritingState({storage:dual}).landings,landings);
let minTravel=Infinity,maxPeak=0;for(let i=0;i<9;i++){const start=paperFlight(landings[i],i,0);let travel=0;for(let n=1;n<=100;n++){const p=paperFlight(landings[i],i,n/100);travel=Math.max(travel,Math.hypot(p.x-start.x,p.z-start.z));maxPeak=Math.max(maxPeak,p.y);const transform=new THREE.Object3D();transform.position.set(p.x,p.y,p.z);transform.rotation.set(p.tilt,p.roll,p.angle);transform.updateMatrix();for(const x of [-.12,.12])for(const y of [-.155,.155])assert.ok(new THREE.Vector3(x,y,0).applyMatrix4(transform.matrix).y>=.008);assert.ok(p.x> -3.8&&p.x< -.8&&p.z> -1.8&&p.z<2.7);}minTravel=Math.min(minTravel,travel);}assert.ok(minTravel>.65);assert.ok(maxPeak>1.45);
const context=new Proxy({},{get:()=>()=>{}}),canvas=()=>({width:256,height:320,getContext:()=>context});globalThis.document={createElement:canvas};const scene=new THREE.Scene();
const result=buildPaperCorner({THREE,scene,canvasTex:(w,h,fn)=>{fn(context,w,h);return new THREE.CanvasTexture(canvas());},tap(){},found:false});result.finish();scene.updateMatrixWorld(true);
assert.equal(result.sheets.count,66);assert.equal(result.looseSheets.count,8);assert.equal(result.tickMat.map,result.sheetTex);
let meshes=0;result.group.traverse(o=>{if(o.isMesh){meshes++;assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));}});assert.ok(meshes<=8);
assert.ok(Math.hypot(WRITING_CHAIR.x-WRITING_DESK.x,WRITING_CHAIR.z-WRITING_DESK.z)>WRITING_DESK.radius+.1);
for(const x of [-.07,0,.07])for(const y of [-.08,0,.08]){const q=result.tickSheet.localToWorld(new THREE.Vector3(x,y,0)),ray=new THREE.Raycaster(new THREE.Vector3(q.x,2,q.z),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObject(result.group,true)[0].object,result.tickSheet);}
const count=result.inspect().updates;for(let i=0;i<100;i++)result.tick(.1,{entered:true});assert.equal(result.inspect().updates,count,'Settled paper buffers must stop updating');
console.log(JSON.stringify({pass:true,sheets:75,deskBundles:66,loose:9,marked:1,meshes,flightSamples:909,stableSavedPositions:true,clearCentralMarkRays:9,settledNoUpdates:true}));

// Without exclusive coordination, never start a duplicate first-entry gust.
const savedNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
const freshStorage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
const makeCorner=()=>buildPaperCorner({THREE,scene:new THREE.Scene(),canvasTex:(w,h,fn)=>{fn(context,w,h);return new THREE.CanvasTexture(canvas());},tap(){},found:false});
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});globalThis.localStorage=freshStorage();
const first=makeCorner(),second=makeCorner();first.tick(.05,{entered:true});second.tick(.05,{entered:true});assert.equal(first.inspect().phase,'settled');assert.equal(second.inspect().phase,'settled');assert.deepEqual(first.inspect().landings,second.inspect().landings);
for(const request of [()=>Promise.reject(Error('not allowed')),()=>{throw Error('disabled');}]){
 globalThis.localStorage=freshStorage();Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request}}});const corner=makeCorner();corner.tick(.05,{entered:true});await Promise.resolve();await Promise.resolve();assert.equal(corner.inspect().phase,'settled');assert.equal(corner.inspect().entryChecked,true);
}
if(savedNavigator)Object.defineProperty(globalThis,'navigator',savedNavigator);else delete globalThis.navigator;
console.log('PASS absent/rejected/synchronously throwing Web Locks settle safely; competing fallback starts never animate');

// Simulate a200ms/frame device: wall time, not capped delta, owns completion.
globalThis.localStorage=freshStorage();Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:(_key,_opts,fn)=>Promise.resolve(fn({}))}}});
let wall=0;const slow=buildPaperCorner({THREE,scene:new THREE.Scene(),canvasTex:(w,h,fn)=>{fn(context,w,h);return new THREE.CanvasTexture(canvas());},tap(){},now:()=>wall});slow.tick(.05,{entered:true});assert.equal(slow.inspect().phase,'gust');wall=4200;slow.tick(.05,{entered:true});assert.equal(slow.inspect().phase,'settled');
if(savedNavigator)Object.defineProperty(globalThis,'navigator',savedNavigator);else delete globalThis.navigator;
console.log('PASS exact baseline9page migration, dual-version seen persistence, old/new writer isolation, transformed floor corners and stalled-frame wall timing');
