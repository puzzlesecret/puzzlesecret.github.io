import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createGalleryRadio,RADIO_TRACK} from '../src/scripts/gallery-radio.js';
import {loadGalleryRecording,preloadGalleryRecording} from '../src/scripts/gallery-recorded-audio.js';
const recordingBytes=await readFile(new URL('../public'+RADIO_TRACK.path,import.meta.url));assert.equal(recordingBytes.length,5402295);assert.equal(createHash('sha256').update(recordingBytes).digest('hex'),'3b2c159f21abb801ef564c66739bdfc3f750ae49885253bc20204dd0feb7bea7');
class Param{constructor(){this.value=0;}setTargetAtTime(v){this.value=v;}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.Q=new Param();this.pan=new Param();this.disconnected=false;}connect(){return this;}disconnect(){this.disconnected=true;}start(t){this.started=t;this.starts=(this.starts||0)+1;}stop(){this.stopped=true;}}
class Context{constructor(){this.currentTime=0;this.state='running';this.sources=[];this.decodes=0;}createGain(){return new Node();}createBiquadFilter(){return new Node();}createStereoPanner(){return new Node();}createBufferSource(){const n=new Node();this.sources.push(n);return n;}async decodeAudioData(){this.decodes++;return {duration:169,numberOfChannels:2};}}
const at={x:-2.55,z:6.25},far={x:3,z:-3},flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
let requests=0,resolveDownload;const fetchAudio=()=>{requests++;return new Promise(r=>resolveDownload=r);};
const ctx=new Context(),statuses=[],radio=createGalleryRadio(ctx,new Node(),{fetchAudio});
radio.update(at);assert.equal(requests,0,'No song request before explicit play');
radio.setOn(true,s=>statuses.push(s));await flush();assert.equal(requests,1);assert.equal(radio.inspect().status,'loading');
radio.setOn(false);resolveDownload({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});await flush();radio.update(at);assert.equal(ctx.sources.length,0,'Stop before decode must never start a late song');
radio.setOn(true);radio.update(at);assert.equal(ctx.sources.length,1);assert.equal(ctx.sources[0].loop,true);assert.equal(radio.inspect().playing,true);const near=radio.inspect().mix.gain;
for(let i=0;i<10;i++)radio.update(at);assert.equal(ctx.sources.length,1,'One continuous performance, no duplicate voices');
radio.update(far);assert.ok(near>radio.inspect().mix.gain*3);radio.update(at,0,1);assert.ok(radio.inspect().mix.gain<near*.02);
assert.equal(radio.inspect().audible,true);radio.setOn(false);assert.ok(ctx.sources[0].stopped&&ctx.sources[0].disconnected);radio.setOn(true);ctx.state='suspended';assert.equal(radio.inspect().audible,false);radio.update(at);assert.equal(ctx.sources.length,1,'No new node while muted/hidden');ctx.state='running';radio.update(at);assert.equal(ctx.sources.length,2);
radio.dispose();assert.ok(ctx.sources[1].stopped);radio.setOn(true);radio.update(at);assert.equal(ctx.sources.length,2);assert.equal(radio.inspect().voices,0);
let finish;const lateCtx=new Context(),late=createGalleryRadio(lateCtx,new Node(),{fetchAudio:()=>new Promise(r=>finish=r)});late.setOn(true);await flush();late.dispose();finish({ok:true,arrayBuffer:async()=>new ArrayBuffer(3)});await flush();late.update(at);assert.equal(lateCtx.sources.length,0);
for(const failingFetch of [async()=>({ok:false}),async()=>{throw Error('offline');}]){const c=new Context(),r=createGalleryRadio(c,new Node(),{fetchAudio:failingFetch});r.setOn(true);await flush();r.update(at);assert.equal(r.inspect().status,'failed');assert.equal(c.sources.length,0);r.dispose();}
let fetches=0;const sharedFetch=async()=>{fetches++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(3)};};await preloadGalleryRecording(RADIO_TRACK.path,{fetchAudio:sharedFetch});const c=new Context();const a=loadGalleryRecording(c,RADIO_TRACK.path,{fetchAudio:sharedFetch}),b=loadGalleryRecording(c,RADIO_TRACK.path,{fetchAudio:sharedFetch});assert.equal(a,b);await a.ready;assert.equal(fetches,1);assert.equal(c.decodes,1);
const badCtx=new Context();badCtx.decodeAudioData=async()=>{throw Error('bad audio');};const bad=loadGalleryRecording(badCtx,'bad',{fetchAudio:sharedFetch});assert.equal(await bad.ready,false);assert.equal(bad.status,'failed');
console.log('PASS radio recording: lazy single fetch/decode, no late play after stop/dispose, explicit restart, suspended context, distance/depth, network/decode failure');
