export const ENTRANCE_WIND_SECONDS=4.2;
// One dry hinge creak, then one inward draft. Avoid slow repeated swells:
// those suggest surf rather than air passing through a wooden doorway.
const envelope=[[0,0],[.62,0],[.79,.60],[.98,1],[1.28,.78],[1.85,.45],[2.6,.18],[3.35,.045],[4.2,0]];
export function entranceWindEnvelope(seconds){
 if(seconds<=0||seconds>=ENTRANCE_WIND_SECONDS)return 0;
 const t=Math.max(0,Math.min(ENTRANCE_WIND_SECONDS,seconds));
 for(let i=1;i<envelope.length;i++){const [b,y]=envelope[i],[a,x]=envelope[i-1];if(t<=b)return x+(y-x)*(t-a)/(b-a);}
 return 0;
}
export function entranceDoorEnvelope(t){
 if(t<=0||t>=1.08)return 0;
 return Math.min(1,t/.055)*Math.min(1,(1.08-t)/.24);
}
export function entranceWindSamples(sampleRate){
 const frames=Math.ceil(sampleRate*ENTRANCE_WIND_SECONDS),channels=[new Float32Array(frames),new Float32Array(frames)];
 for(let channel=0;channel<2;channel++){
  let common=97013,side=4639+channel*1129,low=0,body=0,rasp=0,raspLow=0,phase=0,woodPhase=0;
  for(let i=0;i<frames;i++){
   const t=i/sampleRate;common=(Math.imul(common,1664525)+1013904223)>>>0;side=(Math.imul(side,1664525)+1013904223)>>>0;
   const white=(common/2147483648-1)*.91+(side/2147483648-1)*.09;
   const cutoff=1800-900*Math.min(1,Math.max(0,(t-.7)/3.5));
   low+=(1-Math.exp(-2*Math.PI*cutoff/sampleRate))*(white-low);
   body+=(1-Math.exp(-2*Math.PI*175/sampleRate))*(low-body);
   // Close, dry stick/slip friction with a falling pitch and irregular catches.
   const catchAt=Math.sin(t*37)+.45*Math.sin(t*83),slip=.48+.52*Math.max(0,Math.sin(t*22+Math.sin(t*9)*1.4));
   phase+=2*Math.PI*(410-165*Math.min(1,t)+catchAt*19)/sampleRate;
   woodPhase+=2*Math.PI*(148-37*Math.min(1,t))/sampleRate;
   rasp+=(1-Math.exp(-2*Math.PI*1900/sampleRate))*(white-rasp);
   raspLow+=(1-Math.exp(-2*Math.PI*750/sampleRate))*(rasp-raspLow);
   const hinge=(Math.sin(phase)+.33*Math.sin(phase*2)+.14*Math.sin(phase*3))*.16*slip;
   const wood=Math.sin(woodPhase)*.055+Math.sin(woodPhase*2)*.018;
   const door=(hinge+wood+(rasp-raspLow)*.18)*entranceDoorEnvelope(t);
   // Narrow stereo image places the rush at the door; no slow wave-like LFO.
   const rush=(low-body)*entranceWindEnvelope(t)*.96;
   channels[channel][i]=(door+rush)*.8;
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
