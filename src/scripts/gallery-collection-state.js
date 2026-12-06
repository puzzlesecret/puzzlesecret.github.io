import {DISCOVERY_IDS as IDS} from './gallery-collectible-art.js';
export const DISCOVERY_STORE='ps_gallery_discoveries_v1';
export const CARD_KEY_PREFIX='ps_gallery_card_v1_';
export function readDiscoveryState(storage){
 const result={earned:[],dial:550,clockReturned:false,storageOK:true};
 try{
  const target=storage??globalThis.localStorage;let raw={};
  try{raw=JSON.parse(target.getItem(DISCOVERY_STORE)||'{}')||{};}catch{result.storageOK=false;}
  const cards=new Set(Array.isArray(raw.earned)?raw.earned.filter(id=>IDS.includes(id)):[]);
  for(const id of IDS){try{if(target.getItem(CARD_KEY_PREFIX+id)==='1')cards.add(id);}catch{result.storageOK=false;}}
  result.earned=IDS.filter(id=>cards.has(id));
  if(Number.isInteger(raw.dial)&&raw.dial>=550&&raw.dial<=950&&raw.dial%10===0)result.dial=raw.dial;
  result.clockReturned=raw.clockReturned===true;
 }catch{result.storageOK=false;}
 return result;
}
export function storeCardMarkers(ids,storage){
 try{const target=storage??globalThis.localStorage;for(const id of ids)if(IDS.includes(id)){try{target.setItem(CARD_KEY_PREFIX+id,'1');}catch{}}
  return [...ids].filter(id=>IDS.includes(id)).every(id=>target.getItem(CARD_KEY_PREFIX+id)==='1');
 }catch{return false;}
}
export function persistDiscoveryState(ids,details={},storage){
 const previous=readDiscoveryState(storage),cards=new Set(previous.earned);
 for(const id of ids)if(IDS.includes(id))cards.add(id);
 const earned=IDS.filter(id=>cards.has(id));
 // Each card has its own idempotent key: competing tabs never overwrite a set.
 const cardsSaved=storeCardMarkers(earned,storage);let detailsSaved=false;
 try{const target=storage??globalThis.localStorage;target.setItem(DISCOVERY_STORE,JSON.stringify({earned,dial:details.dial??previous.dial,clockReturned:details.clockReturned??previous.clockReturned}));detailsSaved=true;}catch{}
 return {earned,cardsSaved,detailsSaved};
}
