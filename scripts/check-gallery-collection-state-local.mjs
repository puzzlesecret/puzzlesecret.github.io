import assert from 'node:assert/strict';
import {readDiscoveryState,persistDiscoveryState,storeCardMarkers,CARD_KEY_PREFIX,DISCOVERY_STORE} from '../src/scripts/gallery-collection-state.js';
import {parseKeepsakeBackup,heldPuzzlePacks} from '../src/scripts/gallery-collection.js';
const map=new Map();let interleaved=false;
const storage={getItem:k=>map.get(k)??null,setItem(k,v){map.set(k,v);if(k===CARD_KEY_PREFIX+'steam'&&!interleaved){interleaved=true;persistDiscoveryState(['clock'],{},storage);}}};
persistDiscoveryState(['steam'],{},storage);
assert.deepEqual(readDiscoveryState(storage).earned,['steam','clock'],'Interleaved combined-store overwrite must not lose either card after reload');
assert.equal(map.get(CARD_KEY_PREFIX+'steam'),'1');assert.equal(map.get(CARD_KEY_PREFIX+'clock'),'1');
// Migration preserves the legacy card set and puzzle-specific prop fields.
const old=new Map([[DISCOVERY_STORE,JSON.stringify({earned:['radio','wrong','mirror','radio'],dial:740,clockReturned:true})]]);
const legacy={getItem:k=>old.get(k)??null,setItem:(k,v)=>old.set(k,v)};
assert.deepEqual(readDiscoveryState(legacy),{earned:['mirror','radio'],dial:740,clockReturned:true,storageOK:true});
assert.equal(storeCardMarkers(readDiscoveryState(legacy).earned,legacy),true);
old.set(DISCOVERY_STORE,'{bad');assert.deepEqual(readDiscoveryState(legacy).earned,['mirror','radio']);
const full={getItem:()=>null,setItem(){throw Error('quota');}};
assert.equal(persistDiscoveryState(['chart'],{},full).cardsSaved,false);
// A full legacy blob may fail while small independent card keys remain durable.
const smallMap=new Map(),small={getItem:k=>smallMap.get(k)??null,setItem(k,v){if(k===DISCOVERY_STORE)throw Error('large blob quota');smallMap.set(k,v);}};
const result=persistDiscoveryState(['chart'],{},small);assert.equal(result.cardsSaved,true);assert.equal(result.detailsSaved,false);assert.deepEqual(readDiscoveryState(small).earned,['chart']);
const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(readDiscoveryState(blocked).storageOK,false);assert.equal(persistDiscoveryState(['radio'],{},blocked).cardsSaved,false);
assert.throws(()=>parseKeepsakeBackup('{}'));assert.throws(()=>parseKeepsakeBackup(' '.repeat(12001)));assert.throws(()=>parseKeepsakeBackup(JSON.stringify({format:'puzzlesecret-keepsakes',version:1,cards:['invalid']})));
const parsed=parseKeepsakeBackup(JSON.stringify({format:'puzzlesecret-keepsakes',version:1,cards:['clock','clock'],collector:'',pinned:null}));assert.deepEqual(parsed,{cards:['clock'],name:'',pinned:null});
globalThis.location={origin:'https://puzzlesecret.com'};
globalThis.localStorage={getItem:()=>JSON.stringify({G:'/api/reward?act=G&t='+'a'.repeat(40),I:'/api/reward?act=I',II:'https://other.example/api/reward?act=II&t='+'b'.repeat(40),III:'/api/reward?act=I&t='+'c'.repeat(40),IV:'/api/unlock?act=IV&t='+'d'.repeat(40)})};
const packs=heldPuzzlePacks(()=>{});assert.equal(packs.length,1);assert.equal(packs[0].title,'Gallery bonus puzzles');
console.log('PASS collection state: deliberately interleaved writers, legacy migration/corruption, per-card durability, quota/blocked storage, backup validation and held-pass boundaries; no network or real tokens');
