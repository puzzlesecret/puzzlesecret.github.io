export const ENTRANCE_WIND_SECONDS=4.2;
const envelope=[[0,0],[.15,.45],[.48,1],[1.05,.72],[1.55,.91],[2.35,.49],[3.25,.18],[4.2,0]];
export function entranceWindEnvelope(seconds){
 const t=Math.max(0,Math.min(ENTRANCE_WIND_SECONDS,seconds));
 for(let i=1;i<envelope.length;i++){const [b,y]=envelope[i],[a,x]=envelope[i-1];if(t<=b)return x+(y-x)*(t-a)/(b-a);}
 return 0;
}
// A finite, stereo rush of air. Locally synthesized PCM avoids downloads and
// lets a first permitted gesture join the entrance at its current phase.
export function entranceWindSamples(sampleRate){
 const frames=Math.ceil(sampleRate*ENTRANCE_WIND_SECONDS),channels=[new Float32Array(frames),new Float32Array(frames)];
 for(let channel=0;channel<2;channel++){
  let seed=97013+channel*4639,low=0,broad=0,body=0;
  for(let i=0;i<frames;i++){
   const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const white=seed/2147483648-1;
   // A strong initial broadband push softens as the door draft dies away.
   const cutoff=380+1450*Math.sin(Math.PI*Math.min(1,t/4.2))**.55;
   const a=1-Math.exp(-2*Math.PI*cutoff/sampleRate);
   low+=a*(white-low);broad+=(1-Math.exp(-2*Math.PI*2400/sampleRate))*(white-broad);
   body+=(1-Math.exp(-2*Math.PI*95/sampleRate))*(low-body);
   const flutter=.91+.06*Math.sin(t*13.7+channel*.5)+.03*Math.sin(t*23.1);
   channels[channel][i]=(.94*(low-body)+.22*(broad-low))*entranceWindEnvelope(t)*flutter*.92;
  }
 }
 return channels;
}
export function createEntranceWind(ctx,destination){
 const buffer=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*ENTRANCE_WIND_SECONDS),ctx.sampleRate);
 entranceWindSamples(ctx.sampleRate).forEach((samples,i)=>buffer.copyToChannel(samples,i));
 let source=null,disposed=false,played=0,stopped=0,lastOffset=null;
 function stop(){if(!source)return;const old=source;source=null;old.onended=null;try{old.stop();}catch{}old.disconnect();stopped++;}
 function play(offset=0){
  if(disposed||source||!Number.isFinite(offset)||offset<0||offset>=ENTRANCE_WIND_SECONDS)return false;
  const voice=ctx.createBufferSource();voice.buffer=buffer;voice.connect(destination);source=voice;played++;lastOffset=offset;
  voice.onended=()=>{voice.disconnect();if(source===voice)source=null;};
  voice.start(ctx.currentTime,offset);return true;
 }
 function dispose(){if(disposed)return;stop();disposed=true;}
 return {play,stop,dispose,inspect:()=>({active:!!source,played,stopped,lastOffset,disposed,duration:ENTRANCE_WIND_SECONDS})};
}
