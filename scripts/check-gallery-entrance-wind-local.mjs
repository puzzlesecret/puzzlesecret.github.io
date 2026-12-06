import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {APPROVED_GALLERY_AUDIO} from '../src/lib/gallery-entrance-asset.js';
import {createEntranceWind,preloadEntranceFoley,ENTRANCE_WIND_SECONDS} from '../src/scripts/gallery-entrance-wind.js';
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function audioContext(){return {currentTime:3,sources:[],decodes:0,async decodeAudioData(bytes){this.decodes++;return {duration:ENTRANCE_WIND_SECONDS,bytes};},createBufferSource(){const source={connect(){},disconnect(){this.disconnected=true;},start(time,offset,duration){Object.assign(this,{time,offset,duration});},stop(){this.stopped=true;}};this.sources.push(source);return source;}};}
assert.equal(ENTRANCE_WIND_SECONDS,242696/44100);
let preloadRequests=0;const preloadFetch=()=>{preloadRequests++;return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});};
const preloaded=preloadEntranceFoley(preloadFetch);assert.equal(preloadRequests,1,'Preload starts one approved request synchronously before scene work');await preloaded;
const preloadCtx=audioContext(),preloadVoice=createEntranceWind(preloadCtx,{}, {fetchAudio:preloadFetch});await flush();assert.equal(preloadRequests,1);assert.equal(preloadVoice.play(),true);assert.equal(preloadCtx.decodes,1);
const otherCtx=audioContext(),otherVoice=createEntranceWind(otherCtx,{}, {fetchAudio:preloadFetch});await flush();assert.equal(preloadRequests,1,'Different contexts reuse fetched bytes');assert.equal(otherCtx.decodes,1);assert.equal(otherVoice.play(),true);assert.notEqual(preloadCtx.sources[0].buffer.bytes,otherCtx.sources[0].buffer.bytes,'Decode gets an independent byte copy');preloadVoice.dispose();otherVoice.dispose();
let complete;const requested=[],ctx=audioContext();
const fetchAudio=url=>{requested.push(url);return new Promise(resolve=>{(complete??={})[url]=()=>resolve({ok:true,arrayBuffer:async()=>url});});};
const wind=createEntranceWind(ctx,{}, {fetchAudio});
assert.equal(wind.play(),false);assert.equal(ctx.sources.length,0);await flush();
assert.deepEqual(requested,[APPROVED_GALLERY_AUDIO.path]);
const second=createEntranceWind(ctx,{}, {fetchAudio});await flush();assert.equal(requested.length,1,'Context shares in-flight request');
complete[requested[0]]();await flush();assert.deepEqual(wind.inspect().recordings,{approved:'ready'});assert.equal(ctx.decodes,1);assert.equal(ctx.sources.length,0,'Decode must never schedule playback');
assert.equal(wind.play(1.25),true);let source=ctx.sources.at(-1);
assert.equal(source.buffer.bytes,requested[0]);assert.equal(source.offset,1.25);assert.equal(source.time,3);assert.equal(source.duration,ENTRANCE_WIND_SECONDS-1.25);
assert.equal(wind.play(),false,'No overlapping entrance');source.onended();assert.equal(wind.inspect().active,false);assert.equal(source.disconnected,true);
assert.equal(wind.play(.6,true),true);source=ctx.sources.at(-1);assert.equal(source.buffer.bytes,requested[0]);assert.equal(wind.inspect().lastVariant,'approved');
wind.stop();assert.equal(source.stopped,true);assert.equal(source.disconnected,true);assert.equal(source.onended,null);wind.stop();
for(const offset of [ENTRANCE_WIND_SECONDS,10,NaN,Infinity,-1])assert.equal(wind.play(offset),false);
assert.equal(wind.play(4.2),true,'Approved recording continues beyond the rejected mix duration');wind.stop();
wind.dispose();assert.equal(wind.play(),false);assert.equal(second.inspect().recordings.approved,'ready');second.dispose();
for(const failure of ['network','http','decode']){
 const bad=audioContext();if(failure==='decode')bad.decodeAudioData=async()=>{throw Error('invalid wav');};
 const failed=createEntranceWind(bad,{}, {fetchAudio:async()=>{if(failure==='network')throw Error('offline');return {ok:failure!=='http',arrayBuffer:async()=>new ArrayBuffer(0)};}});
 await flush();assert.deepEqual(failed.inspect().recordings,{approved:'failed'});assert.equal(failed.play(),false);assert.equal(failed.play(0,true),false);assert.equal(bad.sources.length,0);failed.dispose();
}
const pendingFetch=new Map(),pendingDecode=new Map(),stoppedCtx=audioContext();
stoppedCtx.decodeAudioData=bytes=>new Promise(resolve=>pendingDecode.set(bytes,()=>resolve({duration:ENTRANCE_WIND_SECONDS,bytes})));
const stopped=createEntranceWind(stoppedCtx,{}, {fetchAudio:url=>new Promise(resolve=>pendingFetch.set(url,()=>resolve({ok:true,arrayBuffer:async()=>url}))) });
await flush();assert.equal(pendingFetch.size,1);stopped.stop();stopped.dispose();
for(const [url,finishFetch]of pendingFetch){
 finishFetch();await flush();assert.equal(pendingDecode.size,1);assert.equal(stoppedCtx.sources.length,0);assert.equal(stopped.play(0,url.includes('papers')),false);
 pendingDecode.get(url)();pendingDecode.delete(url);await flush();assert.equal(stoppedCtx.sources.length,0);assert.equal(stopped.play(0,url.includes('papers')),false);
}
assert.deepEqual(stopped.inspect().recordings,{approved:'ready'});assert.equal(stopped.inspect().played,0);
// Exercise the native wall-clock retry functions without constructing the3D app.
const vault=readFileSync(new URL('../src/scripts/vault3d.js',import.meta.url),'utf8');
const native=vault.slice(vault.indexOf('let entranceWindAt='),vault.indexOf('function initAudio()'));
const calls=[],environment={ENTRANCE_WIND_SECONDS,performance:{now:()=>environment.wall},wall:1000,muted:false,document:{hidden:false},actx:{state:'running'},galleryAudio:{playEntranceWind:(...args)=>{calls.push(args);return environment.ready;},stopEntranceWind:()=>{environment.stops++;}},ready:false,stops:0,initAudio(){},startAmbient(){}};
vm.createContext(environment);vm.runInContext(native,environment);
environment.playEntranceWind({startedAt:500,papers:true});assert.deepEqual(calls.at(-1),[.5]);environment.wall=1700;environment.tryEntranceWind();assert.deepEqual(calls.at(-1),[1.2]);
environment.ready=true;environment.wall=2200;environment.tryEntranceWind();assert.deepEqual(calls.at(-1),[1.7]);let count=calls.length;environment.tryEntranceWind();assert.equal(calls.length,count,'Successful entrance is once only');
environment.playEntranceWind({startedAt:2200,papers:false});assert.deepEqual(calls.at(-1),[0]);environment.stopEntranceWind();environment.tryEntranceWind();assert.equal(environment.stops,1);
environment.ready=false;environment.wall=5000;environment.playEntranceWind({startedAt:1000,papers:true});count=calls.length;environment.wall=1000+ENTRANCE_WIND_SECONDS*1000;environment.tryEntranceWind();assert.equal(calls.length,count,'Pending load expires at the approved recording duration');
environment.document.hidden=true;environment.playEntranceWind({startedAt:5200,papers:false});environment.document.hidden=false;environment.tryEntranceWind();assert.equal(calls.length,count);
environment.muted=true;environment.playEntranceWind({startedAt:5200,papers:false});environment.muted=false;environment.tryEntranceWind();assert.equal(calls.length,count);
const tick=vault.slice(vault.indexOf('if (galleryAudio && galleryAudioT >= 0.1'),vault.indexOf('  ambT += dt;'));
assert.ok(tick.includes('tryEntranceWind();'),'Existing100ms native tick retries decoded recording');
assert.ok(vault.includes('if (GALLERY) preloadEntranceFoley();'),'Ordinary vaults never preload gallery entrance assets');
console.log('PASS single approved WAV fetch/decode/cache,5.5033s duration, both paper flags use approved audio, phase offset/expiry, no queued playback/fallback, network/http/decode failures, stop/dispose, native mute/hidden and once-only retry');

// The Gallery entry must not cover the approved recording with the old vault boom.
const entry=vault.slice(vault.indexOf('function begin(withAudio)'),vault.indexOf("document.getElementById('enterBtn')"));
for(const isGallery of [true,false]){
 const state={GALLERY:isGallery,entered:false,sessionStorage:{getItem:()=>true},gate:{classList:{add(){}}},fadeEl:{classList:{add(){}}},initAudio(){},startAmbient(){},playBoom(){state.booms++;},booms:0,setTimeout(){}};
 vm.createContext(state);vm.runInContext(entry+';begin(true);',state);assert.equal(state.entered,true);assert.equal(state.booms,isGallery?0:1);
}
console.log('PASS Gallery native entry uses approved recording without legacy boom; ordinary vault boom retained');
