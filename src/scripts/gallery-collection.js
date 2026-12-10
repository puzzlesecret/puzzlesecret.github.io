import {DISCOVERY_IDS as IDS,COLLECTIBLES,discoveryCardSVG,gallerySealSVG} from './gallery-collectible-art.js';
const PROFILE='ps_gallery_collector_v1';
export function heldPuzzlePacks(open){
 const items=[],titles={G:'Gallery bonus puzzles',I:'Vault I puzzle pack',II:'Vault II puzzle pack',III:'Vault III puzzle pack',IV:'Vault IV puzzle pack'};
 try{const held=JSON.parse(localStorage.getItem('ps_rewards_v1')||'{}');for(const act of Object.keys(titles)){
  if(typeof held?.[act]!=='string')continue;const url=new URL(held[act],location.origin);
  if(url.origin!==location.origin||url.username||url.password||url.pathname!=='/api/reward'||url.searchParams.get('act')!==act||url.searchParams.getAll('act').length!==1||url.searchParams.getAll('t').length!==1||!/^[0-9a-f]{40}$/.test(url.searchParams.get('t')||''))continue;
  items.push({title:titles[act],description:'Revisit your earned bonus puzzles.',open:()=>open(act,url.href)});
 }}catch{}return items;
}
export function readCollector(){
 try{const p=JSON.parse(localStorage.getItem(PROFILE)||'{}');return {name:typeof p?.name==='string'?p.name.slice(0,24):'',pinned:IDS.includes(p?.pinned)?p.pinned:null};}catch{return {name:'',pinned:null};}
}
export function parseKeepsakeBackup(text){
 if(typeof text!=='string'||text.length>12000)throw Error('Choose a Gallery keepsake backup under 12 KB.');
 const p=JSON.parse(text);
 if(!p||p.format!=='puzzlesecret-keepsakes'||p.version!==1||!Array.isArray(p.cards)||p.cards.length>6||p.cards.some(id=>!IDS.includes(id)))throw Error('This is not a Gallery keepsake backup.');
 return {cards:[...new Set(p.cards)],name:typeof p.collector==='string'?p.collector.slice(0,24):'',pinned:IDS.includes(p.pinned)&&p.cards.includes(p.pinned)?p.pinned:null};
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
function art(svg,cls){const n=el('div',null,cls);n.innerHTML=svg;return n;}
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
export function addCabinetClose(dialog,close){if(!dialog.querySelector('.gc-dismiss')){const b=button('Close',close,'gc-dismiss');b.setAttribute('aria-label','Close collection');dialog.prepend(b);}}
function saveBlob(blob,name){const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
export async function downloadKeepsake(id){
 if(!IDS.includes(id))throw Error('Unknown keepsake.');
 const svg=discoveryCardSVG(id),blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),u=URL.createObjectURL(blob);
 try{
  const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=u;});
  const c=document.createElement('canvas');c.width=800;c.height=1120;c.getContext('2d').drawImage(image,0,0);
  const png=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  if(!png)throw Error('Image unavailable');saveBlob(png,`Gallery-${id}-keepsake.png`);return 'PNG';
 }catch{saveBlob(blob,`Gallery-${id}-keepsake.svg`);return 'SVG';}
 finally{URL.revokeObjectURL(u);}
}

// The cabinet uses the existing earned set. It never creates a reward pass.
export function buildCollectorCabinet({getEarned,mergeEarned,openCard,explore,close,shell,dialog,getExtras,onChange,getStorageStatus=()=>true}){
 let profile=readCollector(),profileOK=true,filter='all',view='cabinet';
 const earned=()=>new Set(getEarned());
 const persist=()=>{try{localStorage.setItem(PROFILE,JSON.stringify(profile));profileOK=true;return true;}catch{profileOK=false;return false;}};
 const setView=kind=>{view=kind;dialog.classList.add('gd-cabinet');};
 const message=text=>{const p=el('p',text,'gc-message');p.setAttribute('role','status');return p;};
 function focusTitle(){dialog.querySelector('h2')?.focus({preventScroll:true});dialog.scrollTop=0;}
 function page(title){shell(title);setView('cabinet');addCabinetClose(dialog,close);dialog.querySelector('h2').tabIndex=-1;}
 function footer(){const row=el('div',null,'gc-footer');row.append(button('Back to the room',close,'gc-primary'));dialog.append(row);}
 function cabinet(){
  page('Your collection');const got=earned(),pin=got.has(profile.pinned)?profile.pinned:[...got][0];
  const hero=el('section',null,'gc-hero');
  const show=el('div',null,'gc-featured');
  if(pin){const b=button(`View featured card: ${COLLECTIBLES[pin].title}`,()=>openCard(pin),'gc-featured-card');b.replaceChildren(art(discoveryCardSVG(pin),'gc-card-art'));b.setAttribute('aria-label',`View featured card: ${COLLECTIBLES[pin].title}`);show.append(b);}
  else show.append(art(discoveryCardSVG('clock',{locked:true}),'gc-card-art gc-empty-card'));
  const info=el('div',null,'gc-identity');info.append(el('p','The Collector’s Cabinet','gc-kicker'),el('h3',profile.name?`${profile.name}’s keepsakes`:'Your keepsakes.'));
  info.append(el('p',got.size===6?'Every story found. The Gallery seal is yours.':'Look twice. Find a story. Keep a little piece of the Gallery.','gc-intro'));
  const count=el('p',`${got.size} of 6 keepsakes collected`,'gc-count');info.append(count);
  const meter=el('div',null,'gc-progress');meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Gallery keepsakes');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','6');meter.setAttribute('aria-valuenow',String(got.size));const fill=el('span');fill.style.width=`${got.size/6*100}%`;meter.append(fill);info.append(meter);
  const controls=el('div',null,'gc-controls');controls.append(button(profile.name?'Edit collector name':'Add a name',editName),button('Backup & restore',backup),button('Choose featured card',chooseFeatured));info.append(controls,el('p',getStorageStatus()&&profileOK?'Saved in this browser. Use a backup to keep your cards.':'Kept for this visit. Browser storage is unavailable; save a backup.','gc-storage'));
  if(got.size===6){const seal=button('View your Gallery seal',completion,'gc-seal-mini');seal.setAttribute('aria-label','View your Gallery seal');seal.append(art(gallerySealSVG()));info.append(seal);}
  hero.append(show,info);dialog.append(hero);
  const shelf=el('section',null,'gc-shelf'),bar=el('div',null,'gc-shelf-head');bar.append(el('h3','The Gallery collection'));
  const filters=el('div',null,'gc-filters');filters.setAttribute('aria-label','Filter keepsakes');for(const [key,label]of [['all','All six'],['collected','Collected'],['waiting','Still to find']]){const b=button(label,()=>{filter=key;cabinet();dialog.querySelector(`[data-filter="${key}"]`)?.focus();});b.dataset.filter=key;b.setAttribute('aria-pressed',String(filter===key));filters.append(b);}bar.append(filters);shelf.append(bar);
  const grid=el('div',null,'gc-deck');
  for(const id of IDS){const has=got.has(id);if(filter==='collected'&&!has||filter==='waiting'&&has)continue;
   const b=button('',()=>has?openCard(id):locked(id),'gc-slot');b.setAttribute('aria-label',has?`View prize card: ${COLLECTIBLES[id].title}`:`Undiscovered keepsake ${IDS.indexOf(id)+1}`);
   b.append(art(discoveryCardSVG(id,{locked:!has}),'gc-card-art'),el('strong',has?COLLECTIBLES[id].title:'An undiscovered story'),el('span',has?(id===profile.pinned?'Featured keepsake':'Collected'):'Still to find','gc-slot-status'));const status=b.querySelector('.gc-slot-status');status.id='gcSlotStatus-'+id;b.setAttribute('aria-describedby',status.id);b.dataset.collected=String(has);grid.append(b);
  }
  if(!grid.children.length)grid.append(el('p',filter==='collected'?'Your first keepsake is waiting in the room.':'You found every keepsake. Your collection is complete.','gc-empty'));
  shelf.append(grid);dialog.append(shelf);extras();footer();focusTitle();onChange?.(got.size);
 }
 function extras(){
  const items=getExtras?.()||[];if(!items.length)return;
  const area=el('section',null,'gc-extras');area.append(el('h3','More to keep'));
  const grid=el('div',null,'gc-extra-grid');
  for(const item of items){const b=button('',()=>{close();item.open();},'gc-extra');b.append(el('strong',item.title),el('span',item.description));grid.append(b);}area.append(grid);dialog.append(area);
 }
 function locked(id){page('A story still waiting');dialog.append(art(discoveryCardSVG(id,{locked:true}),'gc-locked-art'),el('p','Look a little closer: '+COLLECTIBLES[id].object+'. A story is waiting there.','gc-intro'));const row=el('div',null,'gc-controls');row.append(button('Explore the discoveries',()=>{close();explore(id);},'gc-primary'),button('Back to my collection',cabinet));dialog.append(row);focusTitle();}
 function chooseFeatured(){
  page('Feature a keepsake');dialog.append(el('p','Choose a collected card for the front of your cabinet.','gc-intro'));
  const row=el('div',null,'gc-controls');
  for(const id of earned()){const b=button(COLLECTIBLES[id].title,()=>{profile.pinned=id;const saved=persist();cabinet();if(!saved)dialog.append(message('Featured for this visit. Browser storage is unavailable.'));});b.setAttribute('aria-pressed',String(profile.pinned===id));row.append(b);}
  if(!row.children.length)row.append(el('p','Find a keepsake in the room first.'));
  if(profile.pinned)row.append(button('Use the first collected card',()=>{profile.pinned=null;persist();cabinet();}));
  dialog.append(row,button('Back to my collection',cabinet));focusTitle();
 }
 function editName(){page('Your collector name');const form=el('form',null,'gc-form'),label=el('label','A name for your cabinet'),input=el('input');input.id='gcCollectorName';input.maxLength=24;input.value=profile.name;input.autocomplete='off';label.htmlFor=input.id;form.append(label,input,el('p','Optional. Stays in this browser and in backups you choose to save.','gc-storage'));const submit=el('button','Save name','gc-primary');submit.type='submit';form.append(submit,button('Cancel',cabinet));form.addEventListener('submit',e=>{e.preventDefault();profile.name=input.value.trim().slice(0,24);const saved=persist();cabinet();if(!saved)dialog.append(message('Your name could not be saved. Browser storage is unavailable.'));});dialog.append(form);input.focus();}
 function backup(){page('Keep your collection');dialog.append(el('p','Back up your keepsake cards, collector name and featured card. Puzzle answers, vault access and book downloads are not included.','gc-intro'));
  const status=message(''),row=el('div',null,'gc-controls');row.append(button('Save collection backup',()=>{const data={format:'puzzlesecret-keepsakes',version:1,collector:profile.name,pinned:profile.pinned,cards:[...earned()]};saveBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'Gallery-keepsake-backup.json');status.textContent='Backup download started. Check Downloads or the save prompt, then keep the file somewhere safe.';},'gc-primary'));
  const input=el('input');input.type='file';input.accept='.json,application/json';input.id='gcBackupFile';const label=el('label','Restore a backup','gc-file');label.htmlFor=input.id;row.append(label,input);
  input.addEventListener('change',async()=>{const file=input.files?.[0];input.value='';if(!file)return;if(file.size>12000){status.textContent='Choose a Gallery keepsake backup under 12 KB.';return;}
   let data;try{data=parseKeepsakeBackup(await file.text());}catch{status.textContent='That file could not be restored. Choose a Gallery keepsake backup.';return;}
   try{const result=mergeEarned(data.cards);profile.name=data.name;profile.pinned=data.pinned;const profileSaved=persist(),saved=result.saved&&profileSaved;onChange?.(earned().size);status.textContent=saved?`Collection restored. ${result.count} new keepsake${result.count===1?'':'s'} added. Your existing cards are kept.`:'Restored for this visit. Browser storage is unavailable; keep your backup.';}catch{status.textContent='Your collection could not be stored. Keep your backup and try again.';}});
  dialog.append(row,status,button('Back to my collection',cabinet));focusTitle();
 }
 function completion(){if(earned().size!==6){cabinet();return;}page('The Gallery seal');dialog.append(art(gallerySealSVG(),'gc-complete-seal'),el('h3','Six discoveries. One complete collection.'),el('p','You looked a little closer, listened a little longer, and found all six stories. This seal belongs with your keepsakes.','gc-intro'));const row=el('div',null,'gc-controls');row.append(button('Save the Gallery seal',()=>saveBlob(new Blob([gallerySealSVG()],{type:'image/svg+xml'}),'Gallery-collection-seal.svg'),'gc-primary'),button('Back to my collection',cabinet));dialog.append(row);focusTitle();}
 function pin(id){if(!earned().has(id))return false;profile.pinned=profile.pinned===id?null:id;return persist();}
 function storageChanged(event){if(event.storageArea!==localStorage||event.key!==PROFILE)return;profile=readCollector();if(dialog.open&&view==='cabinet'&&dialog.querySelector('.gc-hero'))cabinet();}
 window.addEventListener('storage',storageChanged);
 return {open:cabinet,pin,isPinned:id=>profile.pinned===id,completion,get profile(){return {...profile};}};
}
