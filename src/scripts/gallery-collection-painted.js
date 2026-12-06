import {buildCollectorCabinet,downloadKeepsake,addCabinetClose,heldPuzzlePacks} from './gallery-collection.js';
import {DISCOVERY_IDS as IDS,COLLECTIBLES,discoveryCardSVG} from './gallery-collectible-art.js';
import {readDiscoveryState,persistDiscoveryState,storeCardMarkers,DISCOVERY_STORE,CARD_KEY_PREFIX} from './gallery-collection-state.js';
import './gallery-collection.css';
function mount(){
 if(!window.__psGallery||document.getElementById('gcPaintedOpen'))return true;
 const actions=document.querySelector('.gallery-cabin__actions');if(!actions)return false;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;};
 const initial=readDiscoveryState(),memory=new Set(initial.earned);let storageOK=initial.storageOK;
 storeCardMarkers(memory);
 const earned=()=>{for(const id of readDiscoveryState().earned)memory.add(id);return IDS.filter(id=>memory.has(id));};
 const opener=button('My collection',()=>cabinet.open());opener.id='gcPaintedOpen';actions.prepend(opener);
 const dialog=el('dialog');dialog.id='gDiscovery';dialog.setAttribute('aria-labelledby','gdTitle');document.body.append(dialog);let previous;
 const close=()=>{dialog.close();(previous?.isConnected?previous:opener).focus({preventScroll:true});};
 function shell(title){
  if(!dialog.open)previous=document.activeElement;dialog.replaceChildren();dialog.className='';
  const h=el('h2',title);h.id='gdTitle';h.tabIndex=-1;dialog.append(h);if(!dialog.open)dialog.showModal();return dialog;
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Tab'){
  const a=[...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled)')].filter(n=>n.getClientRects().length),first=a[0],last=a.at(-1);
  if(first&&((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last))){e.preventDefault();(e.shiftKey?last:first).focus();}
 }});
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 function openCard(id){
  if(!earned().includes(id))return;shell('Your keepsake');dialog.classList.add('gd-cabinet','gd-reward');addCabinetClose(dialog,close);
  const layout=el('div',null,'gc-reward-layout'),art=el('div',null,'gc-reward-art gc-card-art');art.innerHTML=discoveryCardSVG(id);
  const copy=el('div',null,'gc-reward-copy');copy.append(el('p','Collected keepsake','gc-earned-label'),el('h3',COLLECTIBLES[id].title),el('p',COLLECTIBLES[id].caption,'gc-intro'));
  const status=el('p','','gc-message');status.setAttribute('role','status');const row=el('div',null,'gc-controls');
  const save=button('Save prize card',async()=>{save.disabled=true;try{await downloadKeepsake(id);if(status.isConnected)status.textContent='Your keepsake image is ready.';}catch{if(status.isConnected)status.textContent='The image could not be saved. Try again.';}finally{if(save.isConnected)save.disabled=false;}});save.className='gc-primary';
  const pin=button(cabinet.isPinned(id)?'Unpin this card':'Feature this card',()=>{
   const ok=cabinet.pin(id),selected=cabinet.isPinned(id);pin.textContent=selected?'Unpin this card':'Feature this card';pin.setAttribute('aria-pressed',String(selected));
   status.textContent=ok?(selected?'Featured in your cabinet.':'Card unpinned.'):'Updated for this visit. Browser storage is unavailable.';
  });pin.setAttribute('aria-pressed',String(cabinet.isPinned(id)));
  row.append(save,button('My collection',()=>cabinet.open()),pin,button('Back to the room',close));
  copy.append(status,row);layout.append(art,copy);dialog.append(layout);dialog.querySelector('h2').focus();dialog.scrollTop=0;
 }
 const cabinet=buildCollectorCabinet({
  getEarned:earned,getStorageStatus:()=>storageOK,
  mergeEarned:ids=>{const before=new Set(earned());let count=0;for(const id of ids)if(!memory.has(id)){memory.add(id);count++;}
   const result=persistDiscoveryState(memory);for(const id of result.earned)memory.add(id);storageOK=result.cardsSaved;return {count,saved:storageOK};},
  openCard,close,shell,dialog,
  explore:()=>{if(window.__hasWebGL!==false)location.assign('/vault?mode=3d&act=G');else{shell('Explore the Gallery');dialog.classList.add('gd-cabinet');addCabinetClose(dialog,close);dialog.append(el('p','The discoveries are in the 3D Gallery. You can revisit and save your collected cards here.'),button('Back to my collection',()=>cabinet.open()));}},
  getExtras:()=>[...heldPuzzlePacks((act,url)=>location.assign(url)),{title:'The Rock’s bookplate',description:'Examine The Rock to earn or revisit it.',open:()=>document.querySelector('.gallery-cabin__rock')?.click()}]
 });
 window.addEventListener('storage',event=>{if(event.key!==DISCOVERY_STORE&&!event.key?.startsWith(CARD_KEY_PREFIX)&&event.key!==null)return;earned();storeCardMarkers(memory);if(dialog.open&&dialog.querySelector('.gc-hero'))cabinet.open();});
 return true;
}
if(!mount())document.addEventListener('DOMContentLoaded',mount,{once:true});
