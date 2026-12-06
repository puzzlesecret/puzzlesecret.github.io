import {APPROVED_GALLERY_AUDIO} from '../lib/gallery-entrance-asset.js';
export const ENTRANCE_WIND_SECONDS=APPROVED_GALLERY_AUDIO.seconds;
const ASSETS=Object.freeze({approved:APPROVED_GALLERY_AUDIO.path});
const fetchRecording=url=>globalThis.fetch(url),rawCaches=new WeakMap();
function rawRecordings(fetchAudio){
 let raw=rawCaches.get(fetchAudio);if(raw)return raw;
 raw={};rawCaches.set(fetchAudio,raw);
 for(const [variant,url]of Object.entries(ASSETS)){
  // Begin network work immediately, before the gallery builds its scene.
  let response;try{response=fetchAudio(url);}catch{response=Promise.reject(Error('Recording unavailable'));}
  raw[variant]=Promise.resolve(response).then(response=>{
   if(!response.ok)throw Error('Recording unavailable');return response.arrayBuffer();
  }).catch(()=>null);
 }
 return raw;
}
export function preloadEntranceFoley(fetchAudio=fetchRecording){
 return Promise.all(Object.values(rawRecordings(fetchAudio)));
}
// Share in-flight loads and decoded recordings per context. Loading never
// schedules a voice or retries a failed request.
const caches=new WeakMap();
function recordings(ctx,fetchAudio){
 let cache=caches.get(ctx);if(cache)return cache;
 cache={};caches.set(ctx,cache);const raw=rawRecordings(fetchAudio);
 for(const variant of Object.keys(ASSETS)){
  const item=cache[variant]={status:'loading',buffer:null};
  raw[variant].then(bytes=>{
   if(bytes===null)throw Error('Recording unavailable');return ctx.decodeAudioData(bytes.slice(0));
  }).then(buffer=>{
   item.buffer=buffer;item.status='ready';
  }).catch(()=>{item.status='failed';});
 }
 return cache;
}
export function createEntranceWind(ctx,destination,{fetchAudio=fetchRecording}={}){
 const cache=recordings(ctx,fetchAudio);
 let source=null,disposed=false,played=0,stopped=0,lastOffset=null,lastVariant=null;
 function stop(){if(!source)return;const old=source;source=null;old.onended=null;try{old.stop();}catch{}old.disconnect();stopped++;}
 function play(offset=0){
  const variant='approved',recording=cache.approved;
  if(disposed||source||recording.status!=='ready'||!Number.isFinite(offset)||offset<0||offset>=ENTRANCE_WIND_SECONDS||offset>=recording.buffer.duration)return false;
  const voice=ctx.createBufferSource();voice.buffer=recording.buffer;voice.connect(destination);source=voice;
  voice.onended=()=>{voice.disconnect();if(source===voice)source=null;};
  try{voice.start(ctx.currentTime,offset,ENTRANCE_WIND_SECONDS-offset);}catch{voice.onended=null;voice.disconnect();source=null;return false;}
  played++;lastOffset=offset;lastVariant=variant;return true;
 }
 function dispose(){if(disposed)return;stop();disposed=true;}
 return {play,stop,dispose,inspect:()=>({active:!!source,played,stopped,lastOffset,lastVariant,disposed,duration:ENTRANCE_WIND_SECONDS,recordings:Object.fromEntries(Object.entries(cache).map(([variant,item])=>[variant,item.status]))})};
}
