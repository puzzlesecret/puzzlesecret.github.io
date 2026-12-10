import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {parse} from 'acorn';
import {createHash} from 'node:crypto';
const entry=fs.readFileSync('public/js/book-entry.js','utf8');
const play=fs.readFileSync('src/pages/play.astro','utf8');
const daily=fs.readFileSync('src/components/DailyBoard.astro','utf8');
const dailyJS=daily.match(/<script define:vars[^>]*>([\s\S]*?)<\/script>/)[1];
const playJS=play.match(/<script define:vars[^>]*>([\s\S]*?)<\/script>/)?.[1] || play.match(/<script>([\s\S]*?)<\/script>/)[1];
let checks=0;
const eq=(a,b)=>{assert.equal(a,b);checks++;};
const yes=v=>{assert.ok(v);checks++;};
function findNode(text,predicate){const ast=parse(text,{ecmaVersion:'latest',sourceType:'module'});let found;function walk(n){if(!n||typeof n!=='object'||found)return;if(predicate(n)){found=n;return;}for(const [k,v]of Object.entries(n)){if(k==='start'||k==='end')continue;if(Array.isArray(v))v.forEach(walk);else walk(v);}}walk(ast);assert(found,'test target exists');return text.slice(found.start,found.end);}
const fn=(text,name)=>findNode(text,n=>n.type==='FunctionDeclaration'&&n.id.name===name);
const listener=(text,id)=>findNode(text,n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.property.name==='addEventListener'&&n.callee.object.type==='CallExpression'&&n.callee.object.callee.property?.name==='getElementById'&&n.callee.object.arguments[0]?.value===id);
class Node{
 constructor(tag='div'){this.tagName=tag;this.attrs={};this.children=[];this.events={};this.dataset={};this.style={};this.value='';this.textContent='';this.hidden=false;this.classList={add(){},remove(){},toggle(){}};}
 setAttribute(k,v){this.attrs[k]=String(v);}removeAttribute(k){delete this.attrs[k];}getAttribute(k){return this.attrs[k]??null;}
 appendChild(n){this.children.push(n);return n;}append(...xs){xs.forEach(x=>this.appendChild(x));}addEventListener(k,fn){this.events[k]=fn;}focus(){this.focused=true;}click(){return this.events.click?.({target:this});}
 querySelector(){return this.button??null;}querySelectorAll(sel){if(sel==='.cell')return this.children.flatMap(row=>row.children);return [];}
}
function storage({fail=false,initial={}}={}){const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem(k,v){if(fail)throw Error('blocked');m.set(k,v);},removeItem:k=>m.delete(k),m};}
function makeEntry({localFail=false,sessionFail=false,carried=null,response={ok:true,act:'II',rewardUrl:'/api/reward?act=II&t='+'a'.repeat(40)}}={}){
 const nodes=new Map();const el=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);};const form=el('entry-form');form.button=new Node('button');const local=storage({fail:localFail}),session=storage({fail:sessionFail,initial:carried?{ps_daily_word_v1:JSON.stringify(carried)}:{}});let calls=0,assigned='';
 const c=vm.createContext({URLSearchParams,Date,JSON,Array,crypto:{getRandomValues:a=>a},localStorage:local,sessionStorage:session,location:{search:'',assign:s=>assigned=s},document:{getElementById:el,querySelectorAll:()=>[],createElement:t=>new Node(t),body:{dataset:{}}},window:{psWordMicrophone:()=>null,addEventListener(){}},setTimeout:()=>1,clearTimeout(){},AbortController,fetch:async()=>{calls++;return {status:200,ok:true,json:async()=>response};}});
 c.window.location=c.location; vm.runInContext(entry,c);return {c,nodes,form,local,session,get calls(){return calls;},get assigned(){return assigned;}};
}
const carried=makeEntry({carried:{w:'AZBYCX',s:'E001'}});eq(carried.nodes.get('entry-word').value,'AZBYCX');eq(carried.form.button.textContent,'Open my first room');eq(carried.calls,0);
for(const localFail of [false,true])for(const sessionFail of [false,true]){
 const t=makeEntry({localFail,sessionFail});t.nodes.get('entry-word').value='AZBYCX';await t.form.events.submit({preventDefault(){}});eq(t.calls,1);
 if(localFail&&sessionFail){eq(t.assigned,'');yes(t.nodes.get('entry-message').textContent.includes('cannot keep room access'));eq(t.nodes.get('entry-message').children[0].href,'/api/reward?act=II&t='+'a'.repeat(40));}
 else{eq(t.assigned,'/vault?from=door&act=II');if(!sessionFail){const bridge=JSON.parse(t.session.getItem('ps_visit_access_v1'));eq(bridge.act,'II');eq(bridge.room,null);yes(typeof bridge.ts==='number');eq(Object.hasOwn(bridge,'word'),false);}}
}
const refused=makeEntry({response:{ok:true,act:'V',rewardUrl:'/not-allowed'}});refused.nodes.get('entry-word').value='AZBYCX';await refused.form.events.submit({preventDefault(){}});eq(refused.assigned,'');eq(refused.local.getItem('ps_rewards_v1'),null);
const digit=makeEntry();digit.nodes.get('entry-word').value='M025';await digit.form.events.submit({preventDefault(){}});eq(digit.calls,0);yes(digit.nodes.get('entry-message').children[0].href==='/play');

// Run production grid builder/render/reveal/undo functions using synthetic digits.
const boardFeedback=new Node(); const grid=new Node(),given=Array(81).fill(false),values=Array(81).fill(0),notes=Array.from({length:81},()=>new Set());given[0]=true;values[0]=8;
const c=vm.createContext({document:{createElement:t=>new Node(t),getElementById:()=>boardFeedback},checkedErrors:new Map(),checkedGrid:null,gridEl:grid,gridState:values,givensMask:given,pencilMarks:notes,selectedCell:1,renderCount:0,PUZZLES:[{id:1,solution:'8'+'4'.repeat(80)}],currentId:1,showMistakes:false,history:[],isPencilMode:true,persist(){},updateRemCounts(){},checkVictory(){},buildNotesHTML:s=>Array.from(s).join('')});
vm.runInContext(fn(playJS,'createGridCells')+'\n'+fn(playJS,'renderBoard')+'\n'+fn(playJS,'getHint')+'\n'+fn(playJS,'undoAction')+'\ncreateGridCells();renderBoard();',c);
eq(grid.children.length,9);eq(grid.children.filter(r=>r.getAttribute('role')==='row'&&r.children.length===9).length,9);const cells=grid.querySelectorAll('.cell');yes(cells[0].getAttribute('aria-label').includes('given 8'));eq(cells[1].getAttribute('aria-selected'),'true');eq(grid.getAttribute('aria-activedescendant'),'arcade-cell-1');
vm.runInContext('getHint()',c);eq(values[1],4);eq(notes[1].size,0);yes(cells[1].getAttribute('aria-label').includes(', 4'));eq(c.isPencilMode,true);
vm.runInContext('getHint()',c);eq(values[1],4);vm.runInContext('undoAction();undoAction()',c);eq(c.gridState[1],0);yes(cells[1].getAttribute('aria-label').includes('empty'));
c.pencilMarks[1].add(2);c.pencilMarks[1].add(7);vm.runInContext('renderBoard()',c);yes(cells[1].getAttribute('aria-label').includes('notes 2 7'));c.selectedCell=-1;vm.runInContext('renderBoard()',c);eq(grid.getAttribute('aria-activedescendant'),null);

// Daily renderer announces changing values, gold markers, givens and notes.
const dcells=Array.from({length:81},()=>new Node()),dg=new Node(),dailyFeedback=new Node();const d=vm.createContext({cells:dcells,grid:dg,checkedErrors:new Map(),checkedGrid:null,say:t=>dailyFeedback.textContent=t,vkey:{cells:[1]},scramble:false,solution:'6'+'9'.repeat(80),vals:Array(81).fill(0),given:Array(81).fill(false),notes:Array.from({length:81},()=>new Set()),goldSet:new Set([1]),sel:1,match:false,revealed:false,V:null});d.given[0]=true;d.vals[0]=6;vm.runInContext(fn(dailyJS,'render')+'\nrender()',d);yes(dcells[0].getAttribute('aria-label').includes('given 6'));yes(dcells[1].getAttribute('aria-label').includes('empty, gold square 1'));d.vals[1]=9;vm.runInContext('render()',d);yes(dcells[1].getAttribute('aria-label').includes(', 9, gold square 1'));eq(dg.getAttribute('aria-activedescendant'),'daily-cell-1');d.vals[1]=0;d.notes[1].add(3);vm.runInContext('render()',d);yes(dcells[1].getAttribute('aria-label').includes('notes 3'));yes(daily.includes('role="row" style="display:contents"'));yes(daily.includes('.d-grid > [role="row"]:last-child .d-cell { border-bottom: none; }'));yes(!daily.includes('.d-cell:nth-last-child(-n+9)'));

// Execute the optional hint progression with a synthetic six-letter hash only.
const hb=new Node(),orderIn=new Node(),msg=new Node(),open=new Node();let letters='ABCDXY';const target='XYABCD';const hc=vm.createContext({document:{getElementById:()=>hb},word:()=>letters,vkey:{first:4,h:createHash('sha256').update('E-001:'+target).digest('hex')},serial:'E-001',sha:async s=>createHash('sha256').update(s).digest('hex'),hintStep:0,msg,orderIn,ordered:'',paint(){},openBtn:open});vm.runInContext(listener(dailyJS,'vHint'),hc);await hb.events.click();yes(msg.textContent.includes('Start with X'));eq(hb.hidden,false);await hb.events.click();yes(msg.textContent.includes('begins XY'));await hb.events.click();eq(orderIn.value,target);eq(hc.ordered,target);yes(open.focused);hc.sha=async()=>{throw Error('no crypto');};await hb.events.click();eq(hb.disabled,false);yes(msg.textContent.includes('cannot check the order'));

// Execute image export and prove table/row context is inside the saved image.
const save=new Node(),canvas=new Node('canvas'),texts=[];canvas.getContext=()=>new Proxy({fillText(t,x,y){texts.push({t:String(t),x,y});}},{get:(o,k)=>o[k]||(()=>{})});canvas.toBlob=cb=>cb({});const body=new Node();const ic=vm.createContext({document:{getElementById:()=>save,createElement:t=>t==='canvas'?canvas:new Node(t),body},given:Array(81).fill(false),givens:'0'.repeat(81),tierWord:'Medium',code:'M001',serial:'M-001',scramble:true,vkey:{cells:[0,9,18,27,36,45],cols:Array(6).fill('ABCDEFGHI'),rows:[1,2,3,4,5,6]},URL:{createObjectURL:()=>'/fixture-image',revokeObjectURL(){}},setTimeout:()=>1});vm.runInContext(listener(dailyJS,'dSave'),ic);save.click();yes(texts.some(x=>x.t==='Digit'));yes(texts.some(x=>x.t==='Row 6'));yes(texts.some(x=>x.t.includes('Arrange the six letters')));yes(texts.some(x=>x.t.includes('Type the decoded word')));yes(Math.max(...texts.map(x=>x.y))<canvas.height);
const menu=fs.readFileSync('src/components/SiteMenu.astro','utf8');yes(menu.includes('<dialog'));yes(menu.includes('menu.showModal()'));yes(menu.includes("addEventListener('close'"));yes(menu.includes("if(e.key!=='Tab')return"));
// Counterexamples from independent review: explicit checks expose error state and clean it after edits.
vm.runInContext(fn(playJS,'checkErrors'),c);
c.gridState[1]=5;c.selectedCell=1;vm.runInContext('checkErrors()',c);
yes(boardFeedback.textContent.includes('1 square does'));eq(cells[1].getAttribute('aria-invalid'),'true');yes(cells[1].getAttribute('aria-label').includes('incorrect entry'));
c.gridState[1]=4;vm.runInContext('renderBoard()',c);eq(cells[1].getAttribute('aria-invalid'),'false');yes(!cells[1].getAttribute('aria-label').includes('incorrect entry'));yes(boardFeedback.textContent.includes('Entries changed'));
vm.runInContext('checkErrors()',c);eq(boardFeedback.textContent,'No mistakes so far.');eq(c.checkedErrors.size,0);
vm.runInContext(fn(dailyJS,'checkDailyGrid'),d);d.vals[1]=5;vm.runInContext('checkDailyGrid()',d);eq(dcells[1].getAttribute('aria-invalid'),'true');yes(dcells[1].getAttribute('aria-label').includes('gold square 1'));yes(dcells[1].getAttribute('aria-label').includes('incorrect entry'));yes(dailyFeedback.textContent.includes('1 square does'));
d.vals[1]=9;vm.runInContext('render()',d);eq(dcells[1].getAttribute('aria-invalid'),'false');yes(!dcells[1].getAttribute('aria-label').includes('incorrect entry'));vm.runInContext('checkDailyGrid()',d);eq(dailyFeedback.textContent,'No mistakes so far.');
d.scramble=true;vm.runInContext('render()',d);yes(dcells[1].getAttribute('aria-label').includes('gold square'));yes(!dcells[1].getAttribute('aria-label').includes('gold square 1'));

// Invoke actual global key handlers with menu/open-dialog, editing controls and cancelled events.
function keyRegistration(text,marker){return findNode(text,n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='window'&&n.callee.property.name==='addEventListener'&&n.arguments[0]?.value==='keydown'&&text.slice(n.start,n.end).includes(marker));}
for(const [text,marker]of [[playJS,'pickerModal'],[dailyJS,'put(Number']]){
 let handler,calls=0,openDialog=false;const kc=vm.createContext({window:{addEventListener:(name,fn)=>handler=fn},document:{querySelector:()=>openDialog?{}:null,getElementById:()=>null},pickerModal:{hidden:true},dlg:{open:false},selectedCell:0,sel:0,pb:{click:()=>calls++},inputNum:()=>calls++,eraseCell:()=>calls++,undoAction:()=>calls++,togglePencil:()=>calls++,toggleMistakes:()=>calls++,getHint:()=>calls++,selectCell:()=>calls++,put:()=>calls++,render:()=>calls++});
 vm.runInContext(keyRegistration(text,marker),kc);
 const fire=(key,overrides={})=>handler({key,target:{isContentEditable:false,closest:()=>null},preventDefault(){},...overrides});
 for(const key of ['H','N','1']){openDialog=true;fire(key);eq(calls,0);openDialog=false;fire(key,{defaultPrevented:true});eq(calls,0);for(const editing of ['input','textarea','select','contenteditable']){fire(key,{target:{isContentEditable:editing==='contenteditable',closest:()=>({})}});eq(calls,0);}}
 fire('1');eq(calls,1);fire('N');eq(calls,2);
}
console.log(JSON.stringify({ok:true,checks,entryStorageAndRoutes:true,liveBoardSemantics:true,revealUndo:true,graduatedHint:true,decoderImage:true,network:'mocked only',words:'synthetic only'}));
