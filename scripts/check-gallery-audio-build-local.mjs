import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {prepareGalleryAudio} from './prepare-gallery-audio.mjs';

const prefix=join(tmpdir(),'gallery-approved-audio-'),folder=await mkdtemp(prefix);
try{
 const bytes=Buffer.from('test recording bytes'),asset={download:'https://example.invalid/approved.wav',bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 const destination=join(folder,'approved.wav');let requests=0;
 const fetchAudio=async()=>{requests++;return {ok:true,arrayBuffer:async()=>bytes};};
 assert.equal((await prepareGalleryAudio({asset,destination,fetchAudio})).cached,false);
 assert.deepEqual(await readFile(destination),bytes);
 assert.equal((await prepareGalleryAudio({asset,destination,fetchAudio})).cached,true);assert.equal(requests,1);
 await writeFile(destination,'wrong cached data');
 await assert.rejects(prepareGalleryAudio({asset,destination,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>Buffer.from('wrong download')})}),/pinned size/);
 assert.equal((await readFile(destination)).toString(),'wrong cached data','Failed integrity never replaces the existing file');
 await assert.rejects(prepareGalleryAudio({asset,destination,fetchAudio:async()=>({ok:false,status:503})}),/HTTP 503/);
 await assert.rejects(prepareGalleryAudio({asset,destination,fetchAudio:async()=>{throw Error('offline');}}),/offline/);
 assert.equal((await prepareGalleryAudio({asset,destination,fetchAudio})).cached,false);assert.deepEqual(await readFile(destination),bytes);
 console.log('PASS approved audio build: pinned bytes/hash, verified cache, repair, HTTP/network/integrity fail closed, atomic replacement');
}finally{
 assert.ok(resolve(folder).startsWith(resolve(tmpdir())+sep+'gallery-approved-audio-'));
 await rm(folder,{recursive:true});
}
