import {createHmac,createPrivateKey,sign,timingSafeEqual} from 'node:crypto';
import {isIP} from 'node:net';
export const prerender=false;
const salt=import.meta.env?.VAULT_SALT??process.env.VAULT_SALT;
const mac=text=>createHmac('sha256',salt).update('winter-door-v1|'+text).digest();
const expected=Buffer.from('0989565af51822d4193378198fc9ffb2c3d3c75256390bcbe5700d2e0bf0d1f6','hex');
const signer=salt&&createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),mac('signer')]),format:'der',type:'pkcs8'});
const reply=(status,data={},extra={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
export async function POST({request,clientAddress}){
 if(request.headers.get('origin')!=='https://puzzlesecret.com'||request.headers.get('content-type')!=='application/json')return reply(403);
 if(Number(request.headers.get('content-length'))>256)return reply(413);
 let word;
 try{word=(await request.json()).word}catch{return reply(400)}
 if(typeof word!=='string'||!word.trim()||word.length>30)return reply(400);
 const ip=(request.headers.get('x-vercel-forwarded-for')||clientAddress||'').split(',')[0].trim();
 if(!isIP(ip)||!signer)return reply(503);
 const id=mac('connection|'+ip).toString('hex');
 const ok=timingSafeEqual(mac('word|'+word.trim().toUpperCase()),expected);
 const body=JSON.stringify({id,ok,at:Date.now()});
 try{
  const response=await fetch('https://ps-crossing-limits.virtualecommerceinc.workers.dev/attempt',{
   method:'POST',body,redirect:'error',signal:AbortSignal.timeout(7000),
   headers:{'Content-Type':'application/json','X-Door-Proof':sign(null,Buffer.from(body),signer).toString('base64')}
  });
  if(!response.ok)return reply(503);
  const {granted,remaining,wait}=await response.json();
  if(Number.isInteger(wait)&&wait>0)return reply(429,{wait},{'Retry-After':String(wait)});
  if(ok&&granted===true)return reply(200,{key:mac('album').toString('base64')});
  if(!ok&&Number.isInteger(remaining)&&remaining>0&&remaining<5)return reply(401,{remaining});
 }catch{}
 return reply(503)
}
