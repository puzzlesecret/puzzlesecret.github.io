export const WRITING_STATE_KEY='ps_gallery_writing_corner_v1';
export const WRITING_SEED=20261205;
export const WRITING_DESK=Object.freeze({x:-3.22,z:-1.25,width:.50,length:1.04,top:.76,radius:.60});
export const WRITING_CHAIR=Object.freeze({x:-2.48,z:-1.20,eye:2.12,angle:Math.PI/2});
export const MARKED_PAGE=Object.freeze({x:-2.07,z:-1.83,angle:-.47});
const anchors=[[-3.48,-1.95,.34],[-2.80,-2.08,-.22],[-2.16,-2.24,.61],[-2.07,-1.83,-.47],[-3.15,-2.60,.22],[-2.41,-2.58,.84],[-1.89,-1.18,-.18],[-2.95,-.49,.34],[-1.95,-.53,-.4]];
export function makePaperLandings(seed=WRITING_SEED){
 let n=seed>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
 return anchors.map(([x,z,angle],i)=>({x:i===3?x:x+(random()-.5)*.04,z:i===3?z:z+(random()-.5)*.04,angle:i===3?angle:angle+(random()-.5)*.22,y:.010+i*.0003}));
}
export function parseWritingState(text){
 try{const p=JSON.parse(text);if(!p||p.v!==1||p.seen!==true||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Array.isArray(p.landings)||p.landings.length!==9)return null;
  const landings=p.landings.map((q,i)=>{
   if(!q||![q.x,q.z,q.angle,q.y].every(Number.isFinite)||q.x<-3.7||q.x>-1.65||q.z<-2.82||q.z>-.25||Math.abs(q.angle)>Math.PI||q.y<.008||q.y>.02)throw Error('layout');
   if(i===3&&(Math.abs(q.x-MARKED_PAGE.x)>.001||Math.abs(q.z-MARKED_PAGE.z)>.001||Math.abs(q.angle-MARKED_PAGE.angle)>.001))throw Error('mark');
   if(i!==3&&Math.hypot(q.x-MARKED_PAGE.x,q.z-MARKED_PAGE.z)<.34)throw Error('covered mark');
   return {x:q.x,z:q.z,angle:q.angle,y:q.y};
  });return {v:1,seen:true,seed:p.seed,landings};
 }catch{return null;}
}
export function readWritingState({storage,knownVisitor=false}={}){
 const fallback={v:1,seen:!!knownVisitor,seed:WRITING_SEED,landings:makePaperLandings(),storageOK:true};
 try{const s=storage??globalThis.localStorage,text=s.getItem(WRITING_STATE_KEY);const parsed=text?parseWritingState(text):null;return parsed?{...parsed,storageOK:true}:fallback;}
 catch{return {...fallback,seen:true,storageOK:false};}
}
export function saveWritingState(state,storage){
 try{const s=storage??globalThis.localStorage,record={v:1,seen:true,seed:state.seed,landings:state.landings};if(!parseWritingState(JSON.stringify(record)))return false;s.setItem(WRITING_STATE_KEY,JSON.stringify(record));return true;}catch{return false;}
}
export function paperFlight(landing,index,progress){
 const t=Math.max(0,Math.min(1,progress)),e=1-(1-t)**3,arc=Math.sin(Math.PI*t);
 const start={x:-3.035+(index%3)*.008,z:-1.25+(index-4)*.018,y:.766+index*.00045};
 return {x:start.x+(landing.x-start.x)*e+arc*Math.sin(index*1.7)*.06,z:start.z+(landing.z-start.z)*e,
  y:start.y+(landing.y-start.y)*t+arc*(.38+(index%3)*.08),angle:landing.angle*e+arc*Math.sin(t*8+index)*.25,
  tilt:-Math.PI/2+arc*Math.sin(t*9+index)*.48,roll:arc*Math.cos(t*7+index)*.17};
}
