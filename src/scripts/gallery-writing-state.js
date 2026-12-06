export const LEGACY_WRITING_KEY='ps_gallery_writing_corner_v1';
export const WRITING_STATE_KEY='ps_gallery_writing_corner_v2';
export const WRITING_SEED=20261205;
export const WRITING_DESK=Object.freeze({x:-3.22,z:1.55,width:.50,length:1.04,top:.76,radius:.60});
export const WRITING_CHAIR=Object.freeze({x:-2.48,z:1.60,eye:2.12,angle:Math.PI/2});
export const MARKED_PAGE=Object.freeze({x:-2.07,z:.97,angle:-.47});
const anchors=[[-3.48,.55,.34],[-2.80,.2,-.22],[-2.16,-.65,.61],[-2.07,.97,-.47],[-3.15,-.95,.22],[-2.41,-1.28,.84],[-1.30,-.18,-.18],[-2.95,2.31,.34],[-1.30,1.35,-.4]];
function landingsFor(anchors,seed){
 let n=seed>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 return anchors.map(([x,z,angle],i)=>({x:i===3?x:x+(random()-.5)*.04,z:i===3?z:z+(random()-.5)*.04,angle:i===3?angle:angle+(random()-.5)*.22,y:.010+i*.0003}));
}
export function makePaperLandings(seed=WRITING_SEED){return landingsFor(anchors,seed);}
function legacyLandings(seed){return landingsFor([[-3.48,-1.95,.34],[-2.80,-2.08,-.22],[-2.16,-2.24,.61],[-2.07,-1.83,-.47],[-3.15,-2.60,.22],[-2.41,-2.58,.84],[-1.89,-1.18,-.18],[-2.95,-.49,.34],[-1.95,-.53,-.4]],seed);}
export function parseWritingState(text){
 try{const p=JSON.parse(text);if(!p||![1,2].includes(p.v)||p.seen!==true||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Array.isArray(p.landings)||p.landings.length!==9)return null;
  const landings=p.landings.map((q,i)=>{
   if(!q||![q.x,q.z,q.angle,q.y].every(Number.isFinite)||q.x<-3.7||q.x>(p.v===1?-1.65:-1.05)||q.z<(p.v===1?-2.82:-1.5)||q.z>(p.v===1?-.25:2.6)||Math.abs(q.angle)>Math.PI||q.y<.008||q.y>.02)throw Error('layout');
   // Move a previously saved arrangement with its writing corner; never replay it.
   q={...q,z:q.z+(p.v===1?2.8:0)};
   if(i===3&&(Math.abs(q.x-MARKED_PAGE.x)>.001||Math.abs(q.z-MARKED_PAGE.z)>.001||Math.abs(q.angle-MARKED_PAGE.angle)>.001))throw Error('mark');
   if(i!==3&&Math.hypot(q.x-MARKED_PAGE.x,q.z-MARKED_PAGE.z)<.34)throw Error('covered mark');
   return {x:q.x,z:q.z,angle:q.angle,y:q.y};
  });return {v:2,seen:true,seed:p.seed,landings};
 }catch{return null;}
}
export function readWritingState({storage,knownVisitor=false}={}){
 const fallback={v:2,seen:!!knownVisitor,seed:WRITING_SEED,landings:makePaperLandings(),storageOK:true};
 try{const s=storage??globalThis.localStorage;const parsed=parseWritingState(s.getItem(WRITING_STATE_KEY))||parseWritingState(s.getItem(LEGACY_WRITING_KEY));return parsed?{...parsed,storageOK:true}:fallback;}
 catch{return {...fallback,seen:true,storageOK:false};}
}
export function saveWritingState(state,storage){
 try{const s=storage??globalThis.localStorage,record={v:2,seen:true,seed:state.seed,landings:state.landings};if(!parseWritingState(JSON.stringify(record)))return false;
  // Preserve the old layout and once-only marker for rollback and older open tabs.
  if(!parseWritingState(s.getItem(LEGACY_WRITING_KEY)))s.setItem(LEGACY_WRITING_KEY,JSON.stringify({v:1,seen:true,seed:state.seed,landings:legacyLandings(state.seed)}));
  s.setItem(WRITING_STATE_KEY,JSON.stringify(record));return true;}catch{return false;}
}
export function paperFlight(landing,index,progress){
 const t=Math.max(0,Math.min(1,progress));
 const start={x:WRITING_DESK.x+.185+(index%3)*.008,z:WRITING_DESK.z+(index-4)*.018,y:.766+index*.00045};
 if(t===0)return {...start,angle:0,tilt:-Math.PI/2,roll:0};
 if(t===1)return {...landing,tilt:-Math.PI/2,roll:0};
 // Door draft: peel upward and away from the wall, sail north, then flutter down.
 // A cubic curve gives horizontal momentum before the final descent, not a drop.
 const a=1-t,b=3*a*a*t,c=3*a*t*t,d=t*t*t;
 const x1=-2.10+(index%3)*.17,z1=start.z-.42-(index%2)*.18;
 const x2=landing.x+.18,z2=landing.z-.32-(index%3)*.09;
 const flutter=Math.sin(Math.PI*t),late=Math.sin(Math.PI*Math.min(1,t/.38));
 return {x:a*a*a*start.x+b*x1+c*x2+d*landing.x+flutter*Math.sin(t*8+index)*.10,
  z:a*a*a*start.z+b*z1+c*z2+d*landing.z+flutter*Math.sin(t*6+index)*.12,
  y:a*a*a*start.y+b*(1.85+(index%3)*.16)+c*(1.30+(index%2)*.25)+d*landing.y,
  angle:landing.angle*t+flutter*Math.sin(t*10+index)*1.0+Math.sin(Math.PI*t)*((index%3)-1)*1.4,
  tilt:-Math.PI/2+flutter*Math.sin(t*13+index)*1.05+late*.25,
  roll:flutter*Math.cos(t*11+index)*.65};
}
