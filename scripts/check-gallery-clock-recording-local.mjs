import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createGalleryClockSound,clockPendulumAngle,clockSpatialMix,clockChimeNotes} from '../src/scripts/gallery-clock-sound.js';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
const expected={tick:'7293397b87a181cc951854b1d72e6ac1108d7b31edf0a72c8be9ae0b9120b40a',tock:'6303a131c9358e8c1432587f7290bbaab1834d0fee959e6bacf93e9fc3ecca2a'};
const files=new Map(),rmsIncrease=[];
for(const [i,name]of ['tick','tock'].entries()){
 const bytes=await readFile(new URL(`../public/audio/gallery/clock-${name}-v1.wav`,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected[name]);
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WAVE');
 assert.equal(bytes.readUInt16LE(20),1);assert.equal(bytes.readUInt16LE(22),1);assert.equal(bytes.readUInt32LE(24),48000);assert.equal(bytes.readUInt16LE(34),16);
 const samples=bytes.readUInt32LE(40)/2;assert.equal(samples,17784);let energy=0,peak=0;
 for(let j=0;j<samples;j++){const s=bytes.readInt16LE(44+j*2)/32768;energy+=s*s;peak=Math.max(peak,Math.abs(s));}
 assert.equal(bytes.readInt16LE(44),0);assert.equal(bytes.readInt16LE(bytes.length-2),0);assert.ok(peak<.721&&peak>.68);
 const rms=Math.sqrt(energy*.065**2/24000),old=[.003652836885442221,.0028149391959044895][i],db=20*Math.log10(rms/old);
 assert.ok(db>=4&&db<=8,`Recorded ${name} event must be 4–8dB above old impulse energy`);rmsIncrease.push(db);
 files.set(`/audio/gallery/clock-${name}-v1.wav`,bytes);
}
function audioContext(){
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.value=v;}});
 const node=()=>({connect(){},disconnect(){this.disconnected=true;}});
 const c={state:'running',currentTime:0,sampleRate:48000,voices:[],oscillators:[],async decodeAudioData(bytes){const b=Buffer.from(bytes);return {duration:b.readUInt32LE(40)/2/b.readUInt32LE(24),bytes:b};},createGain(){return {...node(),gain:param()};},createStereoPanner(){return {...node(),pan:param()};},createBufferSource(){const s={...node(),start(time){this.startTime=time;},stop(time){this.stopTime=time??c.currentTime;}};c.voices.push(s);return s;},createOscillator(){const s={...node(),frequency:param(),start(time){this.startTime=time;},stop(time){this.stopTime=time??c.currentTime;}};c.oscillators.push(s);return s;}};
 c.advance=time=>{c.currentTime=time;for(const s of [...c.voices,...c.oscillators])if(s.onended&&s.stopTime<=time){const end=s.onended;s.onended=null;end();}};
 return c;
}
const fetchAudio=async path=>{const b=files.get(path);assert.ok(b);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
const ctx=audioContext(),clock=createGalleryClockSound(ctx,{}, {fetchAudio}),far={x:30,z:30};
assert.deepEqual(clock.inspect().recordings,['loading','loading']);clock.update(far,0,0,0,0,450000);assert.equal(ctx.voices.length,0,'Loading never substitutes a synthetic tick');
await flush();assert.deepEqual(clock.inspect().recordings,['ready','ready']);assert.equal(ctx.voices.length,0,'Decode completion never queues playback');
ctx.currentTime=.88;clock.update(far,0,0,.88,.88,450880);assert.equal(ctx.voices.length,1);assert.equal(ctx.voices[0].startTime,1);assert.equal(ctx.voices[0].buffer.bytes.equals(files.get('/audio/gallery/clock-tock-v1.wav')),true);
clock.update(far,0,0,.92,.92,450920);assert.equal(ctx.voices.length,1,'One voice per endpoint');
ctx.advance(4.4);clock.update(far,0,0,4.4,4.4,454400);assert.equal(ctx.voices.length,1,'Stall skips missed endpoint and backlog');
clock.update(far,0,0,4.88,4.88,454880);const planned=ctx.voices.at(-1);assert.equal(planned.startTime,5);
clock.pause();assert.equal(planned.stopTime,4.4);assert.equal(planned.disconnected,true);assert.equal(planned.onended,null);assert.equal(clock.inspect().sources,0);assert.equal(clock.inspect().nodes,2);
clock.update(far,0,0,4.9,4.9,454900);assert.equal(ctx.voices.at(-1).startTime,5,'Resume can reschedule a cancelled future endpoint');
ctx.state='suspended';clock.update(far,0,0,4.95,4.95,454950);assert.equal(clock.inspect().sources,0);const before=ctx.voices.length;
ctx.state='running';clock.update(far,0,0,5.22,5.22,455220);assert.equal(ctx.voices.length,before,'Resume never replays an expired tick');clock.dispose();clock.dispose();assert.equal(clock.inspect().nodes,0);clock.update(far,0,0,6,6,456000);assert.equal(ctx.voices.length,before);

// Ten minutes of steady scheduling: every real voice starts at the matching
// positive/negative visual extremum, with no cumulative sample-loop drift.
const long=audioContext(),run=createGalleryClockSound(long,{}, {fetchAudio});await flush();
for(let frame=0;frame<=12000;frame++){const phase=frame/20;long.advance(phase);run.update(far,0,0,phase,phase,450000+phase*1000);}
assert.equal(long.voices.length,601);
for(const s of long.voices){const beat=Math.round(s.startTime);assert.ok(Math.abs(s.startTime-beat)<=.00201);assert.ok(Math.abs(Math.abs(clockPendulumAngle(beat))-.07)<1e-10);assert.equal(s.buffer.bytes.equals(files.get(`/audio/gallery/clock-${beat%2?'tock':'tick'}-v1.wav`)),true);}
assert.ok(run.inspect().sources<=1);run.dispose();assert.equal(run.inspect().nodes,0);

// Keep natural distance attenuation and depth separation; chime notes unchanged.
const near=clockSpatialMix({x:1,z:0},0,0,{x:0,z:0}),away=clockSpatialMix({x:8,z:0},0,0,{x:0,z:0}),below=clockSpatialMix({x:1,z:0},0,1,{x:0,z:0});assert.ok(near.gain>away.gain*6);assert.ok(below.gain<near.gain*.02);assert.equal(clockChimeNotes(1).length,4);assert.equal(clockChimeNotes(0).length,16);
for(const failure of ['http','decode']){
 const c=audioContext();if(failure==='decode')c.decodeAudioData=async()=>{throw Error('bad recording');};
 const failed=createGalleryClockSound(c,{}, {fetchAudio:failure==='http'?async()=>({ok:false}):fetchAudio});await flush();assert.deepEqual(failed.inspect().recordings,['failed','failed']);failed.update(far,0,0,0,0,450000);assert.equal(c.voices.length,0);assert.equal(c.oscillators.length,0,'No synthetic fallback tick');failed.dispose();
}
let finish;const pending=audioContext(),disposed=createGalleryClockSound(pending,{}, {fetchAudio:path=>new Promise(resolve=>{(finish??={})[path]=()=>resolve({ok:true,arrayBuffer:async()=>{const b=files.get(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}});})});await flush();disposed.dispose();Object.values(finish).forEach(fn=>fn());await flush();assert.equal(pending.voices.length,0);assert.equal(disposed.inspect().nodes,0);
console.log(JSON.stringify({pass:true,realTickTockAssets:true,eventRMSIncreaseDB:rmsIncrease,tenMinuteEndpointScheduling:601,loadingFailureAndDisposeNoPlayback:true,pauseCancelsScheduledVoices:true,distanceAndChimesPreserved:true}));
