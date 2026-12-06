import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHmac} from 'node:crypto';
import {buildSync} from 'esbuild';
import {sanitizeRegisterPage} from '../src/lib/basement-register.js';

const salt='synthetic-basement-test-salt',auth='synthetic-sheet-auth',sheets=new Map();
let requests=0,failAfterWrite=false,offline=false,oldRouter=false,lockBusy=false;
class Sheet{
 constructor(){this.rows=[];}
 getLastRow(){return this.rows.length;}
 appendRow(row){this.rows.push([...row]);return this;}
 getRange(start,col,count,width){return{getValues:()=>this.rows.slice(start-1,start-1+count).map(row=>row.slice(col-1,col-1+width))};}
 setFrozenRows(){}
}
const spreadsheet={getSheetByName:name=>sheets.get(name)||null,insertSheet:name=>{const s=new Sheet();sheets.set(name,s);return s;}};
const context={AUTH:auth,Date,JSON,Object,String,Number,Array,isNaN,
 ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({text,setMimeType(){return this;}})},
 SpreadsheetApp:{getActiveSpreadsheet:()=>spreadsheet,flush(){}},
 LockService:{getScriptLock:()=>({tryLock:()=>!lockBusy,releaseLock(){}})}};
vm.createContext(context);vm.runInContext(fs.readFileSync('scripts/basement-register.gs','utf8'),context);
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://sheet.fixture/exec');requests++;
 const body=JSON.parse(options.body);assert.equal(body.tab,'rockRegister');assert.equal(body.auth,auth);
 assert.equal(body.initials,undefined,'Old wall router must never receive top-level initials');
 if(offline)throw new Error('offline');
 if(oldRouter)return Response.json({ok:false,reason:'bad_initials'});
 const data=JSON.parse(context.rockRegisterPost_(body).text);
 if(failAfterWrite&&body.action==='sign'){failAfterWrite=false;throw new DOMException('response lost','TimeoutError');}
 return Response.json(data);
};
process.env.VAULT_SALT=salt;process.env.VISITORS_WEBHOOK='https://sheet.fixture/exec';process.env.VISITORS_AUTH=auth;
const code=buildSync({entryPoints:['src/pages/api/rock.js'],bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':'{}'}}).outputFiles[0].text;
const api=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const legacy=(mark,expiry=Math.floor(Date.now()/1000)+3600)=>{
 const payload=`1.${expiry}.${mark}`,signature=createHmac('sha256',salt).update('rock-record|'+payload).digest('hex');return `ps_rock_record=${payload}.${signature}`;
};
const v2=(mark='_',shared='0',expiry=Math.floor(Date.now()/1000)+3600)=>{
 const payload=`2.${expiry}.${'f'.repeat(32)}.${mark}.${shared}`;
 return 'ps_rock_record='+payload+'.'+createHmac('sha256',salt).update('rock-record|'+payload).digest('hex');
};
const request=(cookie='',body=null,cursor=null)=>new Request('https://site.fixture/api/rock'+(cursor?'?cursor='+encodeURIComponent(cursor):''),{
 ...(body?{method:'POST',body:JSON.stringify(body)}:{}),headers:{cookie,origin:'https://site.fixture',...(body?{'content-type':'application/json'}:{})}});
async function get(cookie='',cursor=null){const r=await api.GET({request:request(cookie,null,cursor)});return{status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
async function sign(cookie,initials,address='synthetic-connection'){const r=await api.POST({request:request(cookie,{action:'sign',initials}),clientAddress:address});return{status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
try{
 assert.equal((await get()).body.solved,false);
 assert.equal((await sign('','QA')).status,403);assert.equal(requests,0);
 assert.equal((await get(legacy('QA',1))).body.solved,false);
 assert.equal((await get(legacy('QA')+'tampered')).body.solved,false);
 assert.equal((await get(v2('QA','1',1))).body.solved,false);
 const signedV2=v2('QA','1');
 for(const tampered of [signedV2.replace('.QA.','.QB.'),signedV2.replace('.1.','.0.'),signedV2.replace('f'.repeat(32),'e'.repeat(32)),signedV2.replace(/2\.(\d+)\./,(_,n)=>'2.'+(Number(n)+1)+'.')]) assert.equal((await get(tampered)).body.solved,false);
 const callsBefore=requests;assert.equal((await get(v2('QA','0'))).body.sharedSigned,false);assert.equal(requests,callsBefore);
 const old=await get(legacy('DSH'));assert.equal(old.body.signed,true);assert.equal(old.body.sharedSigned,false);assert.equal(requests,0,'Legacy migration must not publish initials');assert.ok(old.cookie.startsWith('ps_rock_record=2.'));
 assert.equal((await sign(old.cookie,'<X>')).status,422);assert.equal((await sign(old.cookie,'ASS')).status,422);
 const first=await sign(old.cookie,'DSH');assert.equal(first.status,200);assert.equal(first.body.sharedSigned,true);assert.deepEqual(first.body.entries,['DSH']);
 const publicJson=JSON.stringify(first.body);assert.ok(!publicJson.includes('entryId')&&!publicJson.includes(auth)&&!/[a-f0-9]{32}/.test(publicJson));
 const secondJar=(await get(legacy('_'))).cookie;const second=await sign(secondJar,'QA','connection-two');assert.equal(second.status,200);assert.deepEqual(second.body.entries,['QA','DSH']);
 assert.deepEqual((await get(first.cookie)).body.entries,['QA','DSH'],'Different browser reads shared history');
 await sign(second.cookie,'QA','retry-connection');assert.equal(sheets.get('Basement Visitors').rows.length,3);
 assert.equal((await sign(second.cookie,'QB','different-initials')).status,409);
 const thirdJar=(await get(legacy('_'))).cookie;
 failAfterWrite=true;const uncertain=await sign(thirdJar,'ZX','connection-three');assert.equal(uncertain.status,503);assert.equal(uncertain.cookie,undefined);
 const retry=await sign(thirdJar,'ZY','connection-three');assert.equal(retry.status,200);assert.equal(retry.body.initials,'ZX');assert.equal((await get(retry.cookie)).body.sharedSigned,true);assert.equal(sheets.get('Basement Visitors').rows.length,4,'Changed-initials timeout retry must recover original without duplicate');
 const fourthJar=(await get(legacy('_'))).cookie;await sign(fourthJar,'QA','connection-four');assert.equal(sheets.get('Basement Visitors').rows.filter(row=>row[2]==='QA').length,2,'Different people can share initials');
 const sheet=sheets.get('Basement Visitors');sheet.rows[1][3]='hidden';assert.ok(!(await get(second.cookie)).body.entries.includes('DSH'));
 for(let i=0;i<173;i++)sheet.appendRow([new Date().toISOString(),String(i).padStart(64,'0'),'AB','']);
 let page=await get(second.cookie),entries=[...page.body.entries],cursor=page.body.nextCursor,loops=0;
 while(cursor){assert.ok(++loops<10);page=await get(second.cookie,cursor);entries.push(...page.body.entries);cursor=page.body.nextCursor;}
 assert.equal(entries.length,176);assert.equal(entries.filter(mark=>mark==='AB').length,173,'History has no150-entry cap');
 assert.equal((await get(second.cookie,'0')).status,400);
 offline=true;const down=await get(second.cookie);assert.equal(down.body.sharedSigned,true);assert.equal(down.body.registerAvailable,false);offline=false;
 oldRouter=true;const fifthJar=(await get(legacy('_'))).cookie;assert.equal((await sign(fifthJar,'QE','connection-five')).status,503);oldRouter=false;
 lockBusy=true;assert.equal((await sign(fifthJar,'QE','connection-five')).status,503);lockBusy=false;
 assert.throws(()=>sanitizeRegisterPage({ok:true,register:'basement-v1',entries:['<img>'],total:1,nextCursor:null},new Set()));
 const unsupported=JSON.parse(context.rockRegisterPost_({auth:'wrong',action:'list'}).text);assert.equal(unsupported.ok,false);
 console.log(JSON.stringify({pass:true,crossBrowserHistory:true,legacyConsent:true,cookieForgeryExpiryRejected:true,retryAfterCommitIdempotent:true,duplicateInitialsPreserved:true,moderation:true,entriesRead:entries.length,no150Cap:true,wrongBackendFailsClosed:true,privacySanitized:true,requests}));
}finally{globalThis.fetch=originalFetch;delete process.env.VAULT_SALT;delete process.env.VISITORS_WEBHOOK;delete process.env.VISITORS_AUTH;}
