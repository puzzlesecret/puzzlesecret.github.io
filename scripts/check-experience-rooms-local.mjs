import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const three=fs.readFileSync('src/scripts/vault3d.js','utf8'),page=fs.readFileSync('src/pages/vault.astro','utf8');
const fn=(s,n)=>{const a=s.indexOf('function '+n+'(');assert(a>=0);let i=s.indexOf('{',a),d=1,j=i+1;for(;d&&j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}')d--;}return s.slice(a,j);};
let checks=0;
// A plain return opens transit but does not create any reward/stamp.
for(const act of ['II','III']){
 const held={[act]:'/api/reward?act='+act+'&t='+'a'.repeat(40)};
 const c=vm.createContext({URL,location:{origin:'https://puzzlesecret.com'},GALLERY:false,ARRIVAL_ACT:null,rewardsHeld:()=>held,hinge:{rotation:{}},doorAmt:0,doorOpened:false,door2Open:false,door3Open:false,door2:{rotation:{},userData:{}},door3:{rotation:{},userData:{}},setTimeout(){throw Error('No auto reward on plain return');}});
 vm.runInContext(fn(three,'restoreEarnedArrival')+'restoreEarnedArrival();',c);
 assert.equal(c.door2Open,true);assert.equal(c.door3Open,act==='III');assert.equal(Object.keys(held).length,1);checks+=3;
}
// Visit handoff must be recent, scoped and signed-shaped; URL alone is insufficient.
const a=page.indexOf('<script is:inline>')+18,b=page.indexOf('</script>',a),guard=page.slice(a,b);
for(const act of ['II','IV'])for(const kind of ['valid','expired','future','wrong-act','external','bad-token']){
 const visit={act,ts:Date.now(),rewardUrl:'/api/reward?act='+act+'&t='+'a'.repeat(40)};
 if(kind==='expired')visit.ts-=1800001;if(kind==='future')visit.ts+=300000;if(kind==='wrong-act')visit.act=act==='II'?'III':'II';if(kind==='external')visit.rewardUrl='https://example.test/api/reward?act=II&t='+'a'.repeat(40);if(kind==='bad-token')visit.rewardUrl='/api/reward?act=II&t=bad';
 const moves=[];const c=vm.createContext({URL,URLSearchParams,location:{origin:'https://puzzlesecret.com',hostname:'puzzlesecret.com',search:'',replace:x=>moves.push(x)},localStorage:{getItem:()=>null},sessionStorage:{getItem:k=>k==='ps_visit_access_v1'?JSON.stringify(visit):null,setItem(){}},document:{referrer:''}});
 vm.runInContext(guard,c);assert.equal(moves.length,kind==='valid'?0:1);checks++;
}
// Requests fail honestly and retain the typed input, with no answer-miss increment.
function element(){return {hidden:false,textContent:'',value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},focus(){},appendChild(){},get offsetWidth(){return 1;}};}
for(const file of ['src/scripts/vault3d.js','public/js/painted-vault.js']){
 const s=fs.readFileSync(file,'utf8'),painted=file.includes('painted'),start=s.indexOf(painted?'  const WORD_LEN = 12;':'let wbTarget = null'),end=s.indexOf(painted?'  /* ---- the sanctum':'function psVid()',start);
const nodes=new Map(),node=key=>{if(!nodes.has(key))nodes.set(key,element());return nodes.get(key);};let status=503;
 const c=vm.createContext({AbortController,setTimeout,clearTimeout,window:{psWordMicrophone:()=>({stop(){}})},document:{hidden:false,getElementById:node,addEventListener(){},createElement:element},MutationObserver:class{observe(){}},addEventListener(){},$:node,wordboxEl:node('wordbox'),wbInput:node('wbInput'),wbMsg:node('wbMsg'),wbSubmit:node('wbSubmit'),DOORS:{first:{act:'I'}},WORD_LEN:12,psVid:()=>'',stopVoice(){},fetch:async(_url,options)=>{assert(options.signal);return {status,json:async()=>({ok:false,error:'service_unavailable'})};}});
 vm.runInContext(s.slice(start,end),c);
 for(const code of [429,503]){status=code;vm.runInContext("wbTarget='first';wbSet('ABCD');globalThis.p=submitWord();",c);await c.p;assert.equal(vm.runInContext('wbWord',c),'ABCD');assert.equal(vm.runInContext('wbFails',c),0);assert.match(node('wbMsg').textContent,/word is still here/);checks+=3;}
}
// Reading one story page cannot remove a page saved by another tab.
const memory={value:'[1]'};const c=vm.createContext({localStorage:{getItem:()=>memory.value,setItem:(_k,v)=>memory.value=v},STORY_KEY:'test',pagesFound:[2]});vm.runInContext(fn(three,'loadStory')+fn(three,'saveStory')+'saveStory(pagesFound);',c);assert.equal(memory.value,'[1,2]');checks++;


// A PinPoint response has the same explicit return retention from all entry surfaces.
{const saved=new Map();const c={window:{},document:{},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},sessionStorage:{setItem(){}},Date,JSON};vm.runInNewContext(fs.readFileSync('public/js/guest-key.js','utf8'),c);c.window.psGuest.note({ok:true,act:'I',guest:'outlet',room:{id:'pinpoint',home:'/pinpoint'}});assert.equal(JSON.parse(saved.get('ps_pinpoint_room_v1')).room.id,'pinpoint');assert.equal(saved.has('ps_owner_v1'),false);console.log('PASS guest return profile retained without owner grant.');}

// A signed-shaped IV response survives failed local writes in both renderers.
for(const file of ['src/scripts/vault3d.js','public/js/painted-vault.js']){
 const source=fs.readFileSync(file,'utf8'),session=new Map(),writes=[];
 const storage={getItem:()=>null,setItem:(key,value)=>{writes.push(key);throw Error('quota');}};
 const moves=[];const pass='/api/reward?act=IV&t='+'b'.repeat(40);
 const ctx=vm.createContext({URL,URLSearchParams,Date,REWARD_KEY:'ps_rewards_v1',localStorage:storage,sessionStorage:{getItem:key=>session.get(key)||null,setItem:(key,value)=>session.set(key,value)},location:{origin:'https://puzzlesecret.com',hostname:'puzzlesecret.com',search:'?from=door&act=IV',replace:v=>moves.push(v)},document:{referrer:''},store:{get:(_key,fallback)=>fallback,set:(key,value)=>{try{storage.setItem(key,JSON.stringify(value));}catch(e){}}}});ctx.window=ctx;
 vm.runInContext(fn(source,'rewardsHeld')+fn(source,'holdReward')+`holdReward('IV',${JSON.stringify(pass)});`,ctx);
 assert.equal(JSON.parse(session.get('ps_visit_access_v1')).act,'IV');checks++;
 vm.runInContext(guard,ctx);assert.equal(moves.length,0);assert.equal(vm.runInContext('rewardsHeld().IV',ctx),pass);checks+=2;
 Object.assign(ctx,{GALLERY:false,ARRIVAL_ACT:null,hinge:{rotation:{}},doorAmt:0,doorOpened:false,door2Open:false,door3Open:false,door4Open:false,door2:{rotation:{},userData:{}},door3:{rotation:{},userData:{}},stairG:{visible:false},tunG:{visible:false},slab:{visible:true},unlitGlim:{material:{}},stairLight:{},stairSconceLight:{},fetchWall:()=>{}});
 const writesBefore=writes.length;vm.runInContext(fn(three,'restoreEarnedArrival')+'restoreEarnedArrival();',ctx);
 assert.equal(ctx.door4Open,true);assert.equal(ctx.stairG.visible,true);assert.equal(writes.length,writesBefore);checks+=3;
}
// Exercise the actual visitors controller: S1 page,409,then explicit newest-page action.
{
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.open=true;this.hidden=false;this._text='';}
  set textContent(value){this._text=value;this.children=[];}
  get textContent(){return this._text;}
  setAttribute(){} append(...items){this.children.push(...items);} insertBefore(item,before){const pos=this.children.indexOf(before);if(pos<0)this.children.push(item);else this.children.splice(pos,0,item);}
  querySelector(selector){return selector==='button'?this.close:null;}
 }
 let dialog;const calls=[];const responses=[{status:200,ok:true,data:{ok:true,entries:[{i:'AA',cc:'US'}],snapshot:'S1',nextCursor:'cur1'}},{status:409,ok:false,data:{ok:false,reason:'page_changed'}},{status:200,ok:true,data:{ok:true,entries:[{i:'BB',cc:'GB'}],snapshot:'S2',nextCursor:null}}];
 const ctx=vm.createContext({URLSearchParams,AbortSignal,Intl,document:{createElement:tag=>new Node(tag)},card:()=>{dialog=new Node('dialog');dialog.close=new Node('button');dialog.append(dialog.close);return dialog;},fetch:async url=>{calls.push(new URL(url,'https://puzzlesecret.com'));const r=responses.shift();assert(r,'No automatic retry beyond fixture');return {status:r.status,ok:r.ok,json:async()=>r.data};}});
 const helper=fs.readFileSync('src/scripts/room-experience.js','utf8'),start=helper.indexOf('async function visitors('),end=helper.indexOf('\nwindow.PSRoomExperience=',start);
 vm.runInContext(helper.slice(start,end)+';globalThis.openBook=visitors;',ctx);
 const settle=()=>new Promise(resolve=>setImmediate(resolve));await ctx.openBook(true);await settle();
 const more=dialog.children.find(x=>x.tag==='button'&&x!==dialog.close),rows=dialog.children.find(x=>x.tag==='ol');
 assert.equal(calls.length,1);assert.equal(rows.children.length,1);assert.equal(more.textContent,'Earlier signatures');checks+=3;
 more.onclick();await settle();assert.equal(calls.length,2);assert.equal(calls[1].searchParams.get('snapshot'),'S1');assert.equal(more.textContent,'Reload newest signatures');assert.equal(rows.children.length,1);checks+=4;
 await settle();assert.equal(calls.length,2);checks++;
 more.onclick();await settle();assert.equal(calls.length,3);assert.equal(calls[2].searchParams.has('cursor'),false);assert.equal(calls[2].searchParams.has('snapshot'),false);assert.equal(rows.children.length,1);assert.match(rows.children[0].textContent,/BB/);checks+=5;
}
// Actual painted hotspots activate the planned-book caption and named wall card.
{
 const source=fs.readFileSync('public/js/painted-vault.js','utf8'),roomStart=source.indexOf('  const ROOMS = {'),roomEnd=source.indexOf('\n  };',roomStart)+6,sayStart=source.indexOf('  const SAY = {'),sayEnd=source.indexOf('\n  };',sayStart)+6;
 const captions=[],game={innerHTML:'',hidden:true};const ctx=vm.createContext({GUEST:null,caption:text=>captions.push(text),stopVoice(){},playThud(){},els:{pvGame:game},localStorage:{getItem:()=>null},drawRegister(){},fetchWall(){},$:()=>({addEventListener(){}})});
 vm.runInContext(source.slice(roomStart,roomEnd)+source.slice(sayStart,sayEnd)+fn(source,'say')+fn(source,'activate')+fn(source,'openRegister'),ctx);
 vm.runInContext("activate(ROOMS.III.hots.find(h=>h.id==='seals'));",ctx);assert.match(captions[0],/three-act book journey is complete/);assert.match(captions[0],/planned future books/);assert.match(captions[0],/optional/);checks+=3;
 assert.equal(vm.runInContext("ROOMS.IV.hots.find(h=>h.id==='plaque').label",ctx),'The Sanctum wall');checks++;
 vm.runInContext("activate(ROOMS.IV.hots.find(h=>h.id==='plaque'));",ctx);assert.equal(game.hidden,false);assert.match(game.innerHTML,/aria-label="The Sanctum wall"/);assert.match(game.innerHTML,/THE SANCTUM WALL/);checks+=3;
}
console.log(JSON.stringify({ok:true,checks,plainReturn:true,visitRecoveryIncludingIV:true,HTTPFailuresPreserveWord:true,monotonicStory:true,visitorSnapshotRecovery:true,network:'mocked'}));
