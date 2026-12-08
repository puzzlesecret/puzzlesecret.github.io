// Small shared loader. Fetching/decoding never starts playback.
const defaultFetch=url=>fetch(url,{signal:AbortSignal.timeout(20000)});
const rawCaches=new WeakMap(),decodedCaches=new WeakMap();
function raw(path,fetchAudio){
 let cache=rawCaches.get(fetchAudio);if(!cache){cache=new Map();rawCaches.set(fetchAudio,cache);}
 if(!cache.has(path))cache.set(path,Promise.resolve().then(()=>fetchAudio(path)).then(r=>{if(!r.ok)throw Error('Recording unavailable');return r.arrayBuffer();}).catch(()=>null));
 return cache.get(path);
}
export const preloadGalleryRecording=(path,{fetchAudio=defaultFetch}={})=>raw(path,fetchAudio);
export function loadGalleryRecording(ctx,path,{fetchAudio=defaultFetch}={}){
 let perContext=decodedCaches.get(ctx);if(!perContext){perContext=new WeakMap();decodedCaches.set(ctx,perContext);}
 let cache=perContext.get(fetchAudio);if(!cache){cache=new Map();perContext.set(fetchAudio,cache);}
 if(cache.has(path))return cache.get(path);
 const item={status:'loading',buffer:null,ready:null};cache.set(path,item);
 item.ready=raw(path,fetchAudio).then(bytes=>{if(!bytes)throw Error('Recording unavailable');return ctx.decodeAudioData(bytes.slice(0));}).then(buffer=>{item.buffer=buffer;item.status='ready';return true;}).catch(()=>{item.status='failed';return false;});
 return item;
}
