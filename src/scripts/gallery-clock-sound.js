import { GALLERY_HALL } from './gallery-hall.js';
import { loadGalleryRecording } from './gallery-recorded-audio.js';

// One second per half swing. Both the model and escapement use this phase.
export const clockPendulumAngle = seconds => .07 * Math.cos(Math.PI * seconds);
const NOTES = [493.883, 415.305, 369.994, 246.942];
const PHRASES = [[0,1,2,3], [2,0,1,3], [2,1,0,2], [0,2,1,3], [3,1,0,2]];
export function clockChimeNotes(quarter) {
  const phrases = quarter === 1 ? [0] : quarter === 2 ? [1,2] : quarter === 3 ? [3,4,0] : [1,2,3,4];
  return phrases.flatMap(i => PHRASES[i].map(n => NOTES[n]));
}
export function clockSpatialMix(position, yaw=0, depth=0, source={x:GALLERY_HALL.clockX,z:GALLERY_HALL.propZ}) {
  const dx=source.x-position.x,dz=source.z-position.z,d=Math.hypot(dx,dz);
  return {gain:(1-.985*Math.max(0,Math.min(1,depth)))/(1+(d/2.3)**2),
    pan:d<.01?0:Math.max(-.8,Math.min(.8,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d))};
}

export function createGalleryClockSound(ctx, destination, {fetchAudio}={}) {
  const nodes=new Set(),sources=new Set(),cleanups=new Map();
  const own=n=>(nodes.add(n),n);
  const level=own(ctx.createGain());level.gain.value=0;
  const pan=own(ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain());
  level.connect(pan);pan.connect(destination);
  let disposed=false,lastBeat=-Infinity,lastQuarter=null,greetingAt=null,greeted=false;
  let ticks=0,chimes=0,lastMix=null,lastNotes=[];
  // Real alternating escapement recordings, cut at their attacks and retaining
  // their wooden/mechanical decay. They are scheduled by the visual phase,
  // rather than looping an unrelated recording that can drift from the model.
  const recordings=['tick','tock'].map(name=>loadGalleryRecording(ctx,`/audio/gallery/clock-${name}-v1.wav`,{fetchAudio}));
  function finite(source,chain,start,duration) {
    sources.add(source);const cleanup=()=>{sources.delete(source);cleanups.delete(source);for(const n of [source,...chain]){n.disconnect();nodes.delete(n);}};
    cleanups.set(source,cleanup);source.onended=cleanup;
    source.start(start);source.stop(start+duration);
  }
  function tick(start,beat) {
    const recording=recordings[((beat%2)+2)%2];
    if(recording.status!=='ready'||!recording.buffer)return;
    const s=own(ctx.createBufferSource()),g=own(ctx.createGain());
    s.buffer=recording.buffer;g.gain.value=.065;
    s.connect(g);g.connect(level);finite(s,[g],start,s.buffer.duration);ticks++;
  }
  function bell(start,frequency,strike=false) {
    // Inharmonic, independently decaying partials give a struck metal rod body.
    [1,2.756,5.404].forEach((ratio,i)=>{
      const s=own(ctx.createOscillator()),g=own(ctx.createGain());s.frequency.value=frequency*ratio;
      const duration=(strike?4.8:2.5)/(1+i*.7);
      g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime((strike?.075:.055)*[1,.22,.065][i],start+.004);
      g.gain.exponentialRampToValueAtTime(.00001,start+duration);
      s.connect(g);g.connect(level);finite(s,[g],start,duration+.02);
    });
  }
  function chime(time,quarter,hour=0) {
    lastNotes=clockChimeNotes(quarter);chimes++;
    lastNotes.forEach((f,i)=>bell(time+i*.72+Math.floor(i/4)*.32,f));
    if(quarter===0){const start=time+lastNotes.length*.72+1.1;for(let i=0;i<hour;i++)bell(start+i*1.8,123.471,true);}
  }
  function update(position,yaw=0,depth=0,time=ctx.currentTime,phase=time,wallTime=Date.now(),source) {
    if(disposed)return;
    if(ctx.state&&ctx.state!=='running'){pause();return;}
    lastMix=clockSpatialMix(position,yaw,depth,source);
    level.gain.setTargetAtTime(lastMix.gain,time,.18);
    if(pan.pan)pan.pan.setTargetAtTime(lastMix.pan,time,.18);
    // Every integer is a pendulum endpoint. Schedule up to 150ms ahead;
    // skip a missed endpoint instead of sounding an off-phase late tick.
    const beat=Math.floor(phase+.15);
    if(beat>lastBeat){if(beat-phase>=-.02)tick(time+Math.max(.002,beat-phase),beat);lastBeat=beat;}
    const quarter=Math.floor(wallTime/900000);
    const boundary=lastQuarter!==null&&quarter!==lastQuarter&&wallTime%900000<1500;
    lastQuarter=quarter;
    const nearby=lastMix.gain>.38&&depth<.1;
    if(boundary&&nearby){
      const d=new Date(wallTime);chime(time+.02,Math.floor(d.getMinutes()/15),d.getHours()%12||12);greeted=true;
    }
    if(!greeted){
      if(nearby&&greetingAt===null)greetingAt=time+7;
      if(!nearby)greetingAt=null;
      // The short greeting and its metal decay need six seconds of clear space.
      // Let an imminent quarter chime serve as the first encounter instead.
      if(greetingAt!==null&&time>=greetingAt&&wallTime%900000<894000){chime(time+.02,1);greeted=true;}
    }
  }
  function pause(){for(const s of [...sources]){s.onended=null;try{s.stop();}catch{}cleanups.get(s)?.();}lastBeat=-Infinity;greetingAt=null;}
  function dispose(){if(disposed)return;disposed=true;pause();for(const n of nodes)n.disconnect();nodes.clear();sources.clear();}
  return {update,pause,dispose,inspect:()=>({disposed,nodes:nodes.size,sources:sources.size,ticks,chimes,lastBeat,lastNotes,mix:lastMix,greeted,recordings:recordings.map(r=>r.status)})};
}
