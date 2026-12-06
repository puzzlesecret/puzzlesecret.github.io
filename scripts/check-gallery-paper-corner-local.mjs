import assert from 'node:assert/strict';
import * as THREE from 'three';
import {paperPlacements,buildPaperCorner} from '../src/scripts/gallery-paper-corner.js';
import {makePaperLandings,parseWritingState,readWritingState,saveWritingState,paperFlight,WRITING_DESK,WRITING_CHAIR,WRITING_STATE_KEY} from '../src/scripts/gallery-writing-state.js';
const landings=makePaperLandings(),pages=paperPlacements(landings);assert.equal(pages.length,75);assert.equal(pages.filter(p=>p.stack!==null).length,66);assert.equal(pages.filter(p=>p.marked).length,1);assert.deepEqual(makePaperLandings(),landings);
const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};const fresh=readWritingState({storage});assert.equal(fresh.seen,false);assert.equal(saveWritingState(fresh,storage),true);const restored=readWritingState({storage});assert.equal(restored.seen,true);assert.deepEqual(restored.landings,landings);
assert.equal(parseWritingState('{}'),null);assert.equal(parseWritingState(JSON.stringify({...restored,landings:[{x:99}]})),null);assert.equal(readWritingState({storage:{getItem(){throw Error('blocked');}}}).seen,true);assert.equal(saveWritingState(fresh,{setItem(){throw Error('full');}}),false);assert.equal(readWritingState({storage:{getItem:()=>null},knownVisitor:true}).seen,true);
for(let i=0;i<9;i++)for(let n=0;n<=100;n++){const point=paperFlight(landings[i],i,n/100);assert.ok(Object.values(point).every(Number.isFinite));assert.ok(point.y>=.008&&point.y<1.5);if(n===100){assert.ok(Math.abs(point.x-landings[i].x)<1e-9&&Math.abs(point.z-landings[i].z)<1e-9&&Math.abs(point.y-landings[i].y)<1e-9);}}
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
