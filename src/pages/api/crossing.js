// Independent capability per milestone. Only predefined messages go to the existing Keeper chat.
import {createHash} from 'node:crypto';
export const prerender=false;
const known=new Map([["b25fccd66166af2b0229dbba35edb8a604904ce3e39986932efe6d5f4a5759ee", "Vault unlocked"], ["5c38a829e719fa9dd5e1baab03a914514973c999e9f453d525256529a1d755ec", "Entered the entrance hall"], ["aeed9587669d2fa6bfd1f0648ff2cd9d7f16f1f708c4091a54611854b71dcf69", "1/10 \u00b7 Shelf solved"], ["36ca4dd3f3ee2b0e8d6d12292afc26910c8ec4d67d1d502247d46a4e81a9a823", "2/10 \u00b7 Book grid solved"], ["045898acbdb9ebee9066b2f7265fae1e3064eaa01c2593bbdbc97c15031db319", "3/10 \u00b7 Story trail solved"], ["9573d77f18436daa429be654561ddd7a6facc718200ea91a07a00d75bb2f0961", "4/10 \u00b7 Mirror clue solved"], ["5183418273ebcf61bf68b4804c7c74d44dbcbc5f55b5ec4b6a8b3e55c80141a6", "5/10 \u00b7 Mini Sudoku solved"], ["381d08dd7e5f313e9a41eaa64749e510c42ee1490b0840f3b22e21b872ceb980", "6/10 \u00b7 Clock passage completed"], ["9b5269d7bf32b3b4f942eda2409b41c6fa6cc93ad014fa6a074be23663ed1777", "7/10 \u00b7 Clock card solved"], ["6d711c0c1fff0343010179325e5176eb0c0a07349817eb5855bbe409f551d857", "8/10 \u00b7 Cellar reached"], ["6a8c2370e598fb585eb17b6ce5f275ab1b5033ef7101661b1cd28c455bc7d1f8", "9/10 \u00b7 Radio tuned"], ["4476274c310a04420cb0359d72e506e1246770768f92046e8b9512f4d79e5d7a", "10/10 \u00b7 Final vault opened"], ["74cc999d615b8c863697574e55b9cfb27d440da5096335146d3180db925db9f9", "Entrance photos solved"], ["52d8423ee02684ebf00171c8e5079809a026ef2d52b099ad5638ef8c8581d8fd", "Upstairs photos solved"], ["d3a0b57036c80c24f8c5cc1949b844e0f886ef5302391828e420aca68af6693c", "Cellar photos solved"], ["9e42a72954479add525372fa3e0ee90fb0c0ebfb553dd05f42b372001a140773", "Release test \u00b7 The 3D Christmas vault is live. Progress alerts are connected. This is a test, not a player."]]);
const recent=new Map();
export async function POST({request}){
 const reply=(status)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('origin')!=='https://puzzlesecret.com'||request.headers.get('content-type')!=='application/json'||Number(request.headers.get('content-length'))>128)return reply(403);
 let ticket;
 try{ticket=(await request.json()).ticket}catch{return reply(400)}
 if(typeof ticket!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(ticket))return reply(400);
 const id=createHash('sha256').update(ticket).digest('hex');
 if(!known.has(id))return reply(403);
 const now=Date.now();
 const last=recent.get(id);
 if(last?.pending)return reply(429);
 if(last?.at>now-300000)return reply(204);
 const env=import.meta.env||{},token=env.TELEGRAM_BOT_TOKEN||process.env.TELEGRAM_BOT_TOKEN,chat=env.TELEGRAM_CHAT_ID||process.env.TELEGRAM_CHAT_ID;
 if(!token||!chat||env.TELEGRAM_DRYRUN==='1'||process.env.TELEGRAM_DRYRUN==='1')return reply(503);
 recent.set(id,{pending:true});
 try{
  const res=await fetch('https://api.telegram.org/bot'+token+'/sendMessage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chat,text:'🗝 PuzzleSecret · Crossing\n'+known.get(id)}),signal:AbortSignal.timeout(6000)});
  const json=await res.json();
  if(res.ok&&json.ok&&json.result?.message_id&&String(json.result.chat?.id)===String(chat)){recent.set(id,{at:Date.now()});return reply(204);}
 }catch{}
 recent.delete(id);return reply(502);
}
