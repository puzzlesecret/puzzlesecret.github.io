import {loadGalleryRecording} from './gallery-recorded-audio.js';
import {GALLERY_HALL} from './gallery-hall.js';
export const RADIO_TRACK=Object.freeze({path:'/audio/gallery/in-your-arms-v1.mp3',title:'In Your Arms',artist:'Kevin MacLeod',source:'https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1500042',license:'https://creativecommons.org/licenses/by/4.0/'});
export function createGalleryRadio(ctx,destination,{fetchAudio}={}){
 const bus=ctx.createGain(),low=ctx.createBiquadFilter(),high=ctx.createBiquadFilter(),pan=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
 // A warm receiver bandwidth; the original full performance stays intact.
 high.type='highpass';high.frequency.value=150;high.Q.value=.5;
 low.type='lowpass';low.frequency.value=4200;low.Q.value=.5;
 bus.gain.value=0;high.connect(low);low.connect(bus);bus.connect(pan);pan.connect(destination);
 let on=false,disposed=false,source=null,recording=null,events=0,listener=null,lastMix=null;
 const state=()=>({on,disposed,voices:source?1:0,events,status:recording?.status||'idle',playing:!!source,audible:!!source&&(!ctx.state||ctx.state==='running'),track:RADIO_TRACK.title,mix:lastMix});
 const notify=()=>{if(!disposed)listener?.(state());};
 ctx.addEventListener?.('statechange',notify);
 function stop(){if(!source)return;const old=source;source=null;old.onended=null;try{old.stop();}catch{}old.disconnect();}
 function setOn(value,onChange){
  if(disposed)return;if(onChange)listener=onChange;
  on=!!value;if(!on){stop();bus.gain.setTargetAtTime(0,ctx.currentTime,.025);notify();return;}
  if(!recording){recording=loadGalleryRecording(ctx,RADIO_TRACK.path,{fetchAudio});recording.ready.then(()=>{if(!disposed)notify();});}
  notify();
 }
 function update(position,yaw=0,depth=0,time=ctx.currentTime){
  if(disposed)return;
  const dx=GALLERY_HALL.radioX-position.x,dz=GALLERY_HALL.propZ-position.z,d=Math.hypot(dx,dz);
  lastMix={gain:(on?.28:0)*(1-.985*Math.max(0,Math.min(1,depth)))/(1+(d/3.4)**2),pan:d<.01?0:Math.max(-.8,Math.min(.8,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/d))};
  bus.gain.setTargetAtTime(lastMix.gain,time,.2);if(pan.pan)pan.pan.setTargetAtTime(lastMix.pan,time,.2);
  if(!on||source||recording?.status!=='ready'||(ctx.state&&ctx.state!=='running'))return;
  const voice=ctx.createBufferSource();voice.buffer=recording.buffer;voice.loop=true;voice.connect(high);source=voice;
  voice.onended=()=>{voice.disconnect();if(source===voice){source=null;notify();}};
  try{voice.start(time);events++;notify();}catch{voice.onended=null;voice.disconnect();source=null;recording={status:'failed'};notify();}
 }
 function dispose(){if(disposed)return;disposed=true;on=false;ctx.removeEventListener?.('statechange',notify);listener=null;stop();for(const n of [high,low,bus,pan])n.disconnect();}
 return {setOn,update,dispose,inspect:state};
}
