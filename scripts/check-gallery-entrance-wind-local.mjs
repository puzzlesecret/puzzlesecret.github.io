import assert from 'node:assert/strict';
import {entranceWindSamples,entranceWindEnvelope,createEntranceWind,ENTRANCE_WIND_SECONDS} from '../src/scripts/gallery-entrance-wind.js';
const channels=entranceWindSamples(48000),frames=48000*ENTRANCE_WIND_SECONDS;
assert.equal(channels.length,2);assert.equal(channels[0].length,frames);
const stats=channels.map(samples=>{
 let peak=0,power=0;for(const x of samples){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));power+=x*x;}
 assert.equal(samples[0],0);assert.ok(Math.abs(samples.at(-1))<.00001);assert.ok(peak<.55&&peak>.3);
 const rms=Math.sqrt(power/samples.length);assert.ok(rms>.05&&rms<.12);return {peak,rms};
});
assert.notDeepEqual(channels[0],channels[1]);
assert.equal(entranceWindEnvelope(0),0);assert.equal(entranceWindEnvelope(4.2),0);assert.ok(entranceWindEnvelope(.48)>entranceWindEnvelope(3.5));
let lastSource;const ctx={sampleRate:48000,currentTime:3,createBuffer:(channels,length)=>({length,copyToChannel(){}}),createBufferSource:()=>lastSource={connect(){},disconnect(){this.disconnected=true;},start(time,offset){this.time=time;this.offset=offset;},stop(){this.stopped=true;}}};
const wind=createEntranceWind(ctx,{});assert.equal(wind.play(1.25),true);assert.equal(lastSource.offset,1.25);assert.equal(wind.play(0),false);lastSource.onended();assert.equal(wind.inspect().active,false);assert.equal(lastSource.disconnected,true);
assert.equal(wind.play(4.2),false);assert.equal(wind.play(NaN),false);assert.equal(wind.play(-1),false);
wind.play();wind.stop();assert.equal(lastSource.stopped,true);assert.equal(lastSource.disconnected,true);assert.equal(wind.inspect().active,false);wind.stop();wind.dispose();assert.equal(wind.play(),false);
console.log(JSON.stringify({pass:true,duration:ENTRANCE_WIND_SECONDS,sampleRate:48000,stats,stereo:true,finiteZeroEndpoints:true,phaseOffset:true,overlapPrevented:true,endedDisconnects:true,stopAndDispose:true}));
