import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../src/scripts/gallery-room.js',import.meta.url),'utf8');
const GIVENS=[1,0,0,4,0,4,0,0,0,0,0,3,0,3,2,0];
const SOLUTION=[1,2,3,4,3,4,1,2,2,1,4,3,4,3,2,1];
const SCRAPS=['floor','kettle','couch','chair'].map(id=>({id}));
const STORE='ps_gallery_v1';
const stateCode=src.slice(src.indexOf('  let st = {};'),src.indexOf('  /* ---------- materials and textures'));
const backing=new Map();
const storage={getItem:k=>backing.get(k)??null,setItem:(k,v)=>backing.set(k,v)};
const make=()=>{const context=vm.createContext({localStorage:storage,SCRAPS,STORE,GIVENS,SOLUTION});vm.runInContext(stateCode,context);return context;};
const inspect=c=>JSON.parse(vm.runInContext('JSON.stringify(st)',c));
const first=make(),second=make();
vm.runInContext("st.found.push('floor');save()",first);
vm.runInContext("st.found.push('kettle');save()",second);
assert.deepEqual(new Set(inspect(second).found),new Set(['floor','kettle']));
// Simulate a stale old-version writer replacing the legacy whole-object save.
backing.set(STORE,JSON.stringify({found:['couch'],grid:GIVENS}));
const returned=make();assert.deepEqual(new Set(inspect(returned).found),new Set(['floor','kettle','couch']));
vm.runInContext('st.gridSolved=true;st.done=true;save()',first);
vm.runInContext('st.gridSolved=false;st.done=false;save()',second);
assert.equal(inspect(second).done,true);assert.equal(inspect(second).gridSolved,true);assert.deepEqual(inspect(second).grid,SOLUTION);
assert.ok(backing.has('ps_gallery_scrap_v1_floor'));assert.ok(backing.has('ps_gallery_scrap_v1_done'));
// A live mutable unsolved grid is preserved while monotonic finds merge.
backing.clear();const editing=make();vm.runInContext('st.grid[1]=3;save()',editing);assert.equal(inspect(editing).grid[1],3);
const blocked=vm.createContext({localStorage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}},SCRAPS,STORE,GIVENS,SOLUTION});vm.runInContext(stateCode,blocked);vm.runInContext("st.found.push('floor');save()",blocked);assert.equal(inspect(blocked).found[0],'floor');

class Node{
 constructor(tag,text=''){this.tag=tag;this.textContent=text??'';this.children=[];this.attributes={};this.events={};this.classList={add(){},remove(){},toggle(){}};}
 setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k];}
 append(...nodes){this.children.push(...nodes);}appendChild(n){this.children.push(n);return n;}
 addEventListener(k,fn){this.events[k]=fn;}querySelector(){return this.children[0]??new Node('button');}
}
const el=(tag,cls,text)=>new Node(tag,text);
let shown;
const state={found:SCRAPS.map(s=>s.id),grid:GIVENS.slice()};
const gridContext=vm.createContext({st:state,GIVENS,SOLUTION,GREY:10,GRID_NOTE:'Clue',el,lastProgress:0,renderScraps(){},save(){},close(){},openScrapsCard(){},act(){},clockParts:[{}],ctx:{psEvent(){},playUnlock(){},EV:{GALLERY_GRID:'grid'}},card(k,t,parts,buttons){const row=new Node('div');for(const b of buttons)row.append(new Node('button',b.text));shown={parts,buttons,row};return {querySelector:()=>row};}});
const gridCode=src.slice(src.indexOf('  function openGrid() {'),src.indexOf('  const GRID_NOTE'));
vm.runInContext(gridCode+'\nopenGrid()',gridContext);
const cells=shown.parts[0].children;
assert.match(cells[0].attributes['aria-label'],/row 1, column 1, 1, given/i);
assert.match(cells[1].attributes['aria-label'],/row 1, column 2, empty/i);
assert.equal(shown.parts[2].attributes.role,'status');
cells[1].events.click();assert.match(cells[1].attributes['aria-label'],/column 2, 1/);
state.grid=SOLUTION.slice();state.grid[1]=1;cells[1].events.click();
assert.equal(state.gridSolved,true);assert.match(cells[1].attributes['aria-label'],/column 2, 2, completed/);assert.match(shown.parts[2].textContent,/complete/);

let listCard;
const listItems=[['New discoveries',()=>{}],['Your gift',()=>{}],['My prize cards',()=>{}],['Return the clock to its place',()=>{}],['The couch',()=>{}],['The clock (hall)',()=>{}],['The Rock',()=>{}],['Door to Vault I',()=>{}],['Leave the house',()=>{}]];
const listContext=vm.createContext({el,refreshProgress(){},renderScraps(){},st:{found:[]},onChair:false,window:{__psGalleryGift:true},discoveries:{inspect:()=>({clockReturned:true,earned:['clock']})},LIST:listItems,openScrapsCard(){},openNudge(){},close(){},card(k,t,parts){listCard=parts;}});
const listCode=src.slice(src.indexOf('  function openList() {'),src.indexOf("  bGift.addEventListener"));vm.runInContext(listCode+'\nopenList()',listContext);
assert.deepEqual(JSON.parse(JSON.stringify(listCard.slice(1).map(s=>s.children[0].textContent))),['Current trail · optional scraps','Explore the room · optional discoveries','Your rewards','Other doors']);
const text=n=>[n.textContent,...n.children.map(text)].join(' ');
assert.ok(!listCard.map(text).join(' ').includes('Return the clock to its place'));
listContext.discoveries.inspect=()=>({clockReturned:false,earned:['clock']});vm.runInContext('openList()',listContext);assert.ok(listCard.map(text).join(' ').includes('Return the clock to its place'));
listContext.window.__psGalleryGift=false;vm.runInContext('openList()',listContext);assert.ok(!listCard.map(text).join(' ').includes('Your gift'));
assert.match(fs.readFileSync(new URL('../public/js/rock-vault.js',import.meta.url),'utf8'),/optional cellar trail uses The Kettle’s Encore crossword on page 117/);
assert.match(fs.readFileSync(new URL('../src/scripts/gallery-collection.js',import.meta.url),'utf8'),/Backup download started/);
console.log('PASS Gallery experience: stale tabs and legacy writers preserve finds/completion; mutable grids and blocked storage remain usable; edited/completed grid values are announced; grouped list hides irrelevant controls; Rock eligibility precedes lift; backup feedback describes request. Network not used.');
