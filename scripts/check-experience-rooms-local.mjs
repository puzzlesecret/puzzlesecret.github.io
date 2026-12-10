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
for(const kind of ['valid','expired','future','wrong-act','external','bad-token']){
 const visit={act:'II',ts:Date.now(),rewardUrl:'/api/reward?act=II&t='+'a'.repeat(40)};
 if(kind==='expired')visit.ts-=1800001;if(kind==='future')visit.ts+=300000;if(kind==='wrong-act')visit.act='III';if(kind==='external')visit.rewardUrl='https://example.test/api/reward?act=II&t='+'a'.repeat(40);if(kind==='bad-token')visit.rewardUrl='/api/reward?act=II&t=bad';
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
console.log(JSON.stringify({ok:true,checks,plainReturn:true,visitRecovery:true,HTTPFailuresPreserveWord:true,monotonicStory:true,network:'mocked'}));

// A PinPoint response has the same explicit return retention from all entry surfaces.
{const saved=new Map();const c={window:{},document:{},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},sessionStorage:{setItem(){}},Date,JSON};vm.runInNewContext(fs.readFileSync('public/js/guest-key.js','utf8'),c);c.window.psGuest.note({ok:true,act:'I',guest:'outlet',room:{id:'pinpoint',home:'/pinpoint'}});assert.equal(JSON.parse(saved.get('ps_pinpoint_room_v1')).room.id,'pinpoint');assert.equal(saved.has('ps_owner_v1'),false);console.log('PASS guest return profile retained without owner grant.');}
