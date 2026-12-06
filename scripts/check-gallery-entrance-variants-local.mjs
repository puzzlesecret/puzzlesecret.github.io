import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';
import {buildPaperCorner} from '../src/scripts/gallery-paper-corner.js';
import {LEGACY_WRITING_KEY,WRITING_STATE_KEY} from '../src/scripts/gallery-writing-state.js';
import {createEntranceWind,ENTRANCE_WIND_SECONDS} from '../src/scripts/gallery-entrance-wind.js';
import {APPROVED_GALLERY_AUDIO} from '../src/lib/gallery-entrance-asset.js';
const priorNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator');
const priorDocument=globalThis.document,priorStorage=globalThis.localStorage,priorMedia=globalThis.matchMedia;
const context=new Proxy({},{get:()=>()=>{}}),canvas=()=>({width:256,height:320,getContext:()=>context});
let wall=1000,callbacks=[],stops=0,events;
const freshStorage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
function setup({request=(_key,_opts,fn)=>Promise.resolve(fn({})),reduced=false,storage=freshStorage(),onWind=()=>{}}={}){
 callbacks=[];stops=0;wall=1000;events={};globalThis.document={hidden:false,createElement:canvas,addEventListener:(event,fn)=>{events[event]=fn;}};
 globalThis.localStorage=storage;globalThis.matchMedia=()=>({matches:reduced});Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request}}});
 return buildPaperCorner({THREE,scene:new THREE.Scene(),canvasTex:(w,h,fn)=>{fn(context,w,h);return new THREE.CanvasTexture(canvas());},tap(){},now:()=>wall,onEntranceWind:options=>{callbacks.push(options);onWind(options);},stopEntranceWind:()=>stops++});
}
try{
 let corner=setup();corner.tick(.05,{entered:false});assert.equal(callbacks.length,0);corner.tick(.05,{entered:true});assert.deepEqual(callbacks,[{papers:true,startedAt:1000}]);assert.equal(corner.inspect().phase,'gust');wall=1200;corner.tick(.05,{entered:true});assert.equal(callbacks.length,1);
 corner=setup({storage:globalThis.localStorage});corner.tick(.05,{entered:true});assert.deepEqual(callbacks,[{papers:false,startedAt:1000}]);assert.equal(corner.inspect().phase,'settled');
 for(const options of [{reduced:true},{request:(_key,_opts,fn)=>Promise.resolve(fn(null))}]){
  corner=setup(options);corner.tick(.05,{entered:true});if(options.reduced)assert.deepEqual(callbacks,[{papers:false,startedAt:1000}]);else assert.equal(callbacks.length,0,'Unavailable lock does not claim');
 }
 const unreadable={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 corner=setup({storage:unreadable});corner.tick(.05,{entered:true});assert.deepEqual(callbacks,[{papers:false,startedAt:1000}]);
 const full={getItem:()=>null,setItem(){throw Error('full');}};
 corner=setup({storage:full});corner.tick(.05,{entered:true});assert.deepEqual(callbacks,[{papers:false,startedAt:1000}]);assert.equal(corner.inspect().phase,'settled');
 // Lock contention retains the original visible-entry timestamp through retries.
 let attempts=0;corner=setup({request:(_key,_opts,fn)=>Promise.resolve(fn(++attempts===1?null:{}))});corner.tick(.05,{entered:true});assert.equal(callbacks.length,0);wall=4800;corner.tick(.05,{entered:true});assert.deepEqual(callbacks,[{papers:true,startedAt:1000}]);
 assert.equal(corner.inspect().elapsed,3.8,'Retried lock joins the original visual entrance phase');
 // Integrate delayed real claims with the native audio coordinator and sample
 // player: both must use the same epoch, including expiration.
 const vault=readFileSync(new URL('../src/scripts/vault3d.js',import.meta.url),'utf8');
 const native=vault.slice(vault.indexOf('let entranceWindAt='),vault.indexOf('function initAudio()'));
 const sources=[],audioCtx={currentTime:0,state:'running',decodeAudioData:async bytes=>({duration:ENTRANCE_WIND_SECONDS,bytes}),createBufferSource(){const source={connect(){},disconnect(){},stop(){},start(time,offset){this.offset=offset;}};sources.push(source);return source;}};
 const player=createEntranceWind(audioCtx,{}, {fetchAudio:async url=>({ok:true,arrayBuffer:async()=>url})});await new Promise(resolve=>setImmediate(resolve));
 for(const delay of [3800,6200]){
  const audio={ENTRANCE_WIND_SECONDS,performance:{now:()=>wall},muted:false,document:{hidden:false},actx:audioCtx,galleryAudio:{playEntranceWind:player.play,stopEntranceWind:player.stop},initAudio(){},startAmbient(){}};
  vm.createContext(audio);vm.runInContext(native,audio);let claim;
  corner=setup({request:(_key,_opts,fn)=>{claim=fn;return Promise.resolve();},onWind:audio.playEntranceWind});corner.tick(.05,{entered:true});wall=1000+delay;const before=sources.length;claim({});
  assert.equal(callbacks[0].startedAt,1000);assert.equal(corner.inspect().elapsed,delay/1000);
  if(delay===3800){assert.equal(corner.inspect().phase,'gust');assert.equal(callbacks[0].papers,true);assert.equal(sources.length,before+1);assert.equal(sources.at(-1).offset,corner.inspect().elapsed,'Audio offset equals visual phase');assert.equal(sources.at(-1).buffer.bytes,APPROVED_GALLERY_AUDIO.path);}
  else{assert.equal(corner.inspect().phase,'settled');assert.equal(callbacks[0].papers,false);assert.equal(sources.length,before,'Expired entrance creates no late source');}
  player.stop();
 }
 // Fresh and returning claims choose the same approved recording; paper state
 // only describes the visuals and no longer selects audio variants.
 let savedVisit;
 for(const returning of [false,true]){
  const audio={ENTRANCE_WIND_SECONDS,performance:{now:()=>wall},muted:false,document:{hidden:false},actx:audioCtx,galleryAudio:{playEntranceWind:player.play,stopEntranceWind:player.stop},initAudio(){},startAmbient(){}};
  vm.createContext(audio);vm.runInContext(native,audio);
  corner=setup({...(returning?{storage:savedVisit}:{}),onWind:audio.playEntranceWind});corner.tick(.05,{entered:true});savedVisit=globalThis.localStorage;
  assert.equal(callbacks[0].papers,!returning);assert.equal(sources.at(-1).buffer.bytes,APPROVED_GALLERY_AUDIO.path);assert.equal(sources.at(-1).offset,0);assert.equal(player.inspect().lastVariant,'approved');player.stop();
 }
 player.dispose();
 // A delayed lock must not start sound or animation after explicit interruption.
 for(const interruption of ['finish','overlay','hidden','visibility-event']){
  let claim;corner=setup({request:(_key,_opts,fn)=>{claim=fn;return Promise.resolve();}});corner.tick(.05,{entered:true});
  if(interruption==='finish')corner.finish();else if(interruption==='visibility-event'){document.hidden=true;events.visibilitychange();document.hidden=false;}else corner.tick(.05,{entered:true,interacting:interruption==='overlay',visible:interruption!=='hidden'});
  wall=2000;claim({});assert.equal(callbacks.length,0,interruption);assert.equal(corner.inspect().phase,'settled',interruption);assert.ok(stops>0);
 }
 // The saved v1 record still suppresses first-visit paper playback.
 const legacy=freshStorage();legacy.setItem(LEGACY_WRITING_KEY,readFileSync(new URL('./fixtures/gallery-writing-v1.json',import.meta.url),'utf8'));
 corner=setup({storage:legacy});corner.tick(.05,{entered:true});assert.equal(callbacks[0].papers,false);assert.ok(legacy.getItem(WRITING_STATE_KEY));
 console.log('PASS fresh/returning claims play one approved WAV; paper state reflects actual claim/save,3.8s visual/audio phase joins,6.2s late expiry, reduced/failed storage, skip/overlay/hidden suppression and legacy seen state');
}finally{
 if(priorNavigator)Object.defineProperty(globalThis,'navigator',priorNavigator);else delete globalThis.navigator;
 globalThis.document=priorDocument;globalThis.localStorage=priorStorage;globalThis.matchMedia=priorMedia;
}
