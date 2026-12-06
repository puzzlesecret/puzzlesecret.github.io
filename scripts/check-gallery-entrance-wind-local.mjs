import assert from 'node:assert/strict';
import {entranceWindSamples,entranceWindEnvelope,entranceDoorEnvelope,createEntranceWind,ENTRANCE_WIND_SECONDS} from '../src/scripts/gallery-entrance-wind.js';
const channels=entranceWindSamples(48000),frames=48000*ENTRANCE_WIND_SECONDS;
assert.equal(channels.length,2);assert.equal(channels[0].length,frames);
const stats=channels.map(samples=>{
 let peak=0,power=0;for(const x of samples){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));power+=x*x;}
 assert.equal(samples[0],0);assert.ok(Math.abs(samples.at(-1))<.00001);assert.ok(peak<.55&&peak>.3);
 const rms=Math.sqrt(power/samples.length);assert.ok(rms>.05&&rms<.12);return {peak,rms};
});
assert.notDeepEqual(channels[0],channels[1]);
assert.equal(entranceWindEnvelope(0),0);assert.equal(entranceWindEnvelope(4.2),0);assert.ok(entranceWindEnvelope(.98)>entranceWindEnvelope(3.5));
let lastSource;const ctx={sampleRate:48000,currentTime:3,createBuffer:(channels,length)=>({length,copyToChannel(){}}),createBufferSource:()=>lastSource={connect(){},disconnect(){this.disconnected=true;},start(time,offset){this.time=time;this.offset=offset;},stop(){this.stopped=true;}}};
const wind=createEntranceWind(ctx,{});assert.equal(wind.play(1.25),true);assert.equal(lastSource.offset,1.25);assert.equal(wind.play(0),false);lastSource.onended();assert.equal(wind.inspect().active,false);assert.equal(lastSource.disconnected,true);
assert.equal(wind.play(4.2),false);assert.equal(wind.play(NaN),false);assert.equal(wind.play(-1),false);
wind.play();wind.stop();assert.equal(lastSource.stopped,true);assert.equal(lastSource.disconnected,true);assert.equal(wind.inspect().active,false);wind.stop();wind.dispose();assert.equal(wind.play(),false);

assert.equal(entranceWindEnvelope(.60),0);assert.ok(entranceDoorEnvelope(.3)>0);assert.equal(entranceDoorEnvelope(1.1),0);
for(const rate of [22050,44100,96000]){const data=entranceWindSamples(rate);for(const ch of data){assert.ok(ch.every(Number.isFinite));assert.ok(ch.reduce((p,x)=>Math.max(p,Math.abs(x)),0)<.6);assert.equal(ch[0],0);assert.ok(Math.abs(ch.at(-1))<.00001);}}
const rms=(a,start,end)=>Math.sqrt(a.slice(start*48000,end*48000).reduce((n,x)=>n+x*x,0)/((end-start)*48000));
assert.ok(rms(channels[0],.1,.5)>.02,'Door creak must audibly lead the draft');assert.ok(rms(channels[0],.85,1.15)>rms(channels[0],3,3.4)*5,'One short rushing push, quiet tail');
for(let i=1.0;i<4.15;i+=.01)assert.ok(entranceWindEnvelope(i+.01)<=entranceWindEnvelope(i)+1e-9,'No repeating surf-like swell after peak');
console.log(JSON.stringify({pass:true,duration:ENTRANCE_WIND_SECONDS,sampleRate:48000,stats,stereo:true,silentEndpoints:true,phaseOffset:true,overlapPrevented:true,endedDisconnects:true,stopAndDispose:true}));
console.log('PASS creak leads single rushing draft; clean endpoints/nonclipping at22.05/44.1/48/96kHz');
