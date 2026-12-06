import {createHash,randomUUID} from 'node:crypto';
import {readFile,mkdir,writeFile,rename,unlink} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {APPROVED_GALLERY_AUDIO} from '../src/lib/gallery-entrance-asset.js';

const project=fileURLToPath(new URL('../',import.meta.url));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function prepareGalleryAudio({
 asset=APPROVED_GALLERY_AUDIO,
 destination=resolve(project,'public',APPROVED_GALLERY_AUDIO.path.slice(1)),
 fetchAudio=fetch,
}={}){
 const valid=bytes=>bytes.length===asset.bytes&&digest(bytes)===asset.sha256;
 try{if(valid(await readFile(destination)))return {cached:true,bytes:asset.bytes,sha256:asset.sha256};}catch(error){if(error.code!=='ENOENT')throw error;}
 const response=await fetchAudio(asset.download,{signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error(`Approved Gallery recording download failed: HTTP ${response.status}`);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(!valid(bytes))throw Error('Approved Gallery recording failed its pinned size/SHA-256 check');
 await mkdir(dirname(destination),{recursive:true});
 const temporary=`${destination}.${randomUUID()}.part`;
 try{await writeFile(temporary,bytes,{flag:'wx'});await rename(temporary,destination);}
 finally{await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error;});}
 return {cached:false,bytes:bytes.length,sha256:asset.sha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const result=await prepareGalleryAudio();
 console.log(`Approved Gallery recording ${result.cached?'verified from cache':'downloaded and verified'} (${result.bytes} bytes).`);
}
