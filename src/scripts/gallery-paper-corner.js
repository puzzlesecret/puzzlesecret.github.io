import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {LEGACY_WRITING_KEY,WRITING_STATE_KEY,WRITING_DESK,WRITING_CHAIR,MARKED_PAGE,makePaperLandings,readWritingState,saveWritingState,paperFlight} from './gallery-writing-state.js';
export {WRITING_DESK,WRITING_CHAIR};
export const PAPER_CORNER=Object.freeze({width:.24,height:.31,marked:MARKED_PAGE});
export function paperPlacements(landings=makePaperLandings()){
 const pages=[];for(let stack=0;stack<3;stack++)for(let i=0;i<22;i++)pages.push({x:WRITING_DESK.x+Math.sin(i*2.1+stack)*.006,z:WRITING_DESK.z-.30+stack*.35+Math.cos(i*1.7+stack)*.006,y:.767+i*.00045,angle:Math.sin(i*.81+stack)*.025,stack,marked:false});
 landings.forEach((p,i)=>pages.push({...p,stack:null,marked:i===3}));return pages;
}
export function buildPaperCorner({THREE:T,scene,canvasTex,tap,found,knownVisitor=false,materials={},onEntranceWind=()=>{},stopEntranceWind=()=>{},now=()=>performance.now()}){
 const group=new T.Group();group.name='Keeper’s writing desk and papers';scene.add(group);
 let state=readWritingState({knownVisitor}),landings=state.landings,phase=state.seen?'settled':'waiting',elapsed=0,updates=0,checking=false,entryChecked=false,skip=false,entrancePlayed=false,entranceWallStart=null,gustStarted=0;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),firstVisit=!state.seen;
 const texture=marked=>canvasTex(256,320,(g,w,h)=>{
  g.fillStyle='#e1d6bd';g.fillRect(0,0,w,h);
  // The grids are atmospheric working pages: no readable puzzle digits.
  const x=28,y=42,size=200;g.strokeStyle='#a69d87';g.lineWidth=1;
  for(let i=0;i<=9;i++){const d=size*i/9;g.beginPath();g.moveTo(x+d,y);g.lineTo(x+d,y+size);g.moveTo(x,y+d);g.lineTo(x+size,y+d);g.stroke();}
  g.strokeStyle='#817c69';g.lineWidth=2;for(let i=0;i<=3;i++){const d=size*i/3;g.beginPath();g.moveTo(x+d,y);g.lineTo(x+d,y+size);g.moveTo(x,y+d);g.lineTo(x+size,y+d);g.stroke();}
  g.fillStyle='#9c937e';g.fillRect(28,24,70,2);g.fillRect(28,265,120,2);g.fillRect(28,273,83,2);
  g.strokeStyle='#c7baa0';g.lineWidth=1;g.beginPath();g.moveTo(7,9);g.lineTo(9,h-8);g.stroke();
  if(marked){g.strokeStyle='#2d3028';g.lineWidth=13;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(62,146);g.lineTo(104,198);g.lineTo(201,81);g.stroke();}
 });
 const sheetTex=texture(false),tickTex=texture(true),sheetGeo=new T.PlaneGeometry(PAPER_CORNER.width,PAPER_CORNER.height);
 const sheetMat=new T.MeshStandardMaterial({map:sheetTex,roughness:.98}),looseMat=new T.MeshStandardMaterial({map:sheetTex,roughness:.98,side:T.DoubleSide});
 const sheets=new T.InstancedMesh(sheetGeo,sheetMat,66);sheets.name='Three bundles of working grids';
 const dummy=new T.Object3D(),pages=paperPlacements(landings);let index=0;
 for(const page of pages){if(page.stack===null)continue;dummy.position.set(page.x,page.y,page.z);dummy.rotation.set(-Math.PI/2,0,page.angle);dummy.updateMatrix();sheets.setMatrixAt(index++,dummy.matrix);}
 sheets.instanceMatrix.needsUpdate=true;sheets.computeBoundingSphere();group.add(sheets);tap(sheets,'gfield','The Keeper’s working papers');
 const looseSheets=new T.InstancedMesh(sheetGeo,looseMat,8);looseSheets.name='Wind-scattered working pages';looseSheets.frustumCulled=false;group.add(looseSheets);tap(looseSheets,'gfield','The loose working pages');
 const tickMat=new T.MeshStandardMaterial({map:found?tickTex:sheetTex,roughness:.98,side:T.DoubleSide});
 const tickSheet=new T.Mesh(sheetGeo,tickMat);tickSheet.name='Chair discovery marked working page';group.add(tickSheet);tap(tickSheet,'gtick','One working page has a mark on it');
 function drawLoose(progress){let index=0;
  landings.forEach((landing,i)=>{const p=paperFlight(landing,i,progress<0?0:Math.max(0,Math.min(1,(progress-.20-i*.045)/3.35)));
   if(i===3){tickSheet.position.set(p.x,p.y,p.z);tickSheet.rotation.set(p.tilt,p.roll,p.angle);}
   else{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.tilt,p.roll,p.angle);dummy.updateMatrix();looseSheets.setMatrixAt(index++,dummy.matrix);}
  });looseSheets.instanceMatrix.needsUpdate=true;updates++;
 }
 function settled(){drawLoose(10);phase='settled';}
 function finish(){stopEntranceWind();skip=true;if(phase==='settled'&&entryChecked)return;state={...state,seen:true,landings};state.storageOK=saveWritingState(state);entryChecked=true;settled();}
 function beginEntry(){checking=true;
  const claim=exclusive=>{checking=false;if(entryChecked||skip||globalThis.document?.hidden)return;
   state=readWritingState({knownVisitor});landings=state.landings;
   const animate=exclusive&&!state.seen&&!reduced?.matches&&!skip&&state.storageOK!==false;
   state={...state,seen:true,landings};state.storageOK=saveWritingState(state);entryChecked=true;
   // A delayed lock joins the original entrance phase, just like the audio.
   elapsed=Math.max(0,(now()-entranceWallStart)/1000);gustStarted=entranceWallStart;
   const papers=animate&&state.storageOK&&elapsed<4.05;
   if(papers){phase='gust';drawLoose(elapsed);}else settled();
   if(!entrancePlayed){entrancePlayed=true;onEntranceWind({papers,startedAt:entranceWallStart});}
  };
  try{const locks=globalThis.navigator?.locks;
   if(locks?.request)locks.request(LEGACY_WRITING_KEY,{ifAvailable:true},lock=>{if(!lock){checking=false;return;}claim(true);}).catch(()=>claim(false));
   else claim(false);
  }catch{claim(false);}

 }
 function tick(dt,{entered=false,visible=true,interacting=false}={}){
  if(!visible){stopEntranceWind();if(phase==='gust'||checking)finish();return;}
  if(!entered)return;
  if(entranceWallStart===null)entranceWallStart=now();
  if(interacting){stopEntranceWind();if(phase!=='settled'||!entryChecked)finish();return;}
  if(!entryChecked&&!checking)beginEntry();
  if(phase!=='gust')return;
  if(skip||reduced?.matches){finish();return;}
  elapsed=Math.max(elapsed,(now()-gustStarted)/1000);drawLoose(elapsed);
  if(elapsed>=4.05)settled();
 }
 globalThis.document?.addEventListener?.('visibilitychange',()=>{if(document.hidden&&(phase==='gust'||checking))finish();});
 // A shallow, narrow desk; its circle is added by the room to normal collision handling.
 const wood=materials.wood||new T.MeshStandardMaterial({color:0x775238,roughness:.86}),edge=materials.woodDark||new T.MeshStandardMaterial({color:0x493526,roughness:.9});
 const cloth=new T.MeshStandardMaterial({color:0x526454,roughness:.96}),brass=new T.MeshStandardMaterial({color:0x9f8657,metalness:.4,roughness:.65});
 const batches=new Map();
 function piece(w,h,d,mat,x,y,z,angle=0){const source=new T.BoxGeometry(w,h,d),geo=source.toNonIndexed();source.dispose();geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(1,1,1)));if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);}
 const desk=WRITING_DESK;
 piece(desk.width,.04,desk.length,wood,desk.x,.74,desk.z);
 for(const x of [-.19,.19])for(const z of [-.45,.45])piece(.04,.72,.04,edge,desk.x+x,.36,desk.z+z);
 piece(.025,.16,.88,edge,desk.x+.235,.64,desk.z);piece(.028,.12,.79,wood,desk.x+.25,.64,desk.z);
 piece(.018,.016,.11,brass,desk.x+.273,.64,desk.z);
 piece(.34,.006,.31,cloth,desk.x,.763,desk.z-.30);piece(.34,.006,.31,cloth,desk.x,.763,desk.z+.05);
 piece(.35,.009,.018,edge,desk.x,.767,desk.z-.125);
 piece(.009,.007,.18,wood,desk.x+.15,.767,desk.z-.35);piece(.009,.007,.023,edge,desk.x+.15,.767,desk.z-.45);
 for(const [mat,geos]of batches){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.name=mat===cloth?'Open cloth folio on writing desk':mat===brass?'Writing desk drawer pull':mat===wood?'Small walnut writing desk':'Desk legs and binding';group.add(mesh);tap(mesh,'gdesk','The small writing desk',{stand:[WRITING_CHAIR.x+.15,WRITING_CHAIR.z+.35],look:[desk.x,.76,desk.z]});geos.forEach(g=>g.dispose());}
 if(state.seen||reduced?.matches)settled();else drawLoose(0);
 return {group,sheetTex,tickTex,sheetGeo,sheets,looseSheets,tickMat,tickSheet,TICK:MARKED_PAGE,tick,finish,firstVisit,
  get placements(){return paperPlacements(landings);},inspect:()=>({phase,elapsed,updates,entryChecked,storageOK:state.storageOK,landings:landings.map(p=>({...p}))})};
}
