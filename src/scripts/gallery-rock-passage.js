import { buildUndercroft } from './undercroft-room.js';
import { boundWalk, slideWalk, stairFloor, walkRoute, GALLERY_STAIR } from './gallery-walking.js';
/* The shelf and its concealed stair share the Gallery's world coordinates. The ordinary
   floor keeps its original walk target. Only during the visit do we reveal its cutout. */
export function buildRockPassage(ctx, mats) {
  const { THREE, scene, box, canvasTex, floor, player, M } = ctx;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shelf = new THREE.Group();
  shelf.name = 'The Rock on its shelf';
  shelf.position.set(1.75, 1.13, 3.76);
  scene.add(shelf);
  const block = (w,h,d,mat,x,y,z,parent) => box(w,h,d,mat,x,y,z,0,parent);
  block(0.74,0.08,0.43,mats.woodDark,0,0,0,shelf);
  for (const x of [-0.23,0.23]) block(0.05,0.19,0.28,M.iron,x,-0.11,0.04,shelf);
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 1), new THREE.MeshStandardMaterial({
    color: 0x726e62, roughness: 0.94, flatShading: true,
    map: ctx.texLoader.load('/art/tex/cabin-fieldstone.webp')
  }));
  stone.position.set(0,0.136,-0.015); stone.scale.set(1.17,0.51,0.82); stone.rotation.y=0.4;
  shelf.add(stone);
  const dialTex = canvasTex(256,256,(g,w,h)=>{
    g.fillStyle='#a98b50';g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);
    for (const radius of [115,108,83]) {
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.strokeStyle='#56452b';g.lineWidth=3;g.stroke();
    }
    for(let n=0;n<60;n++){
      g.save();g.rotate(n*Math.PI/30);g.fillStyle='#3d3325';g.fillRect(-1,-103,n%5?2:4,n%5?5:11);g.restore();
    }
    g.strokeStyle='#292822';g.lineWidth=7;g.lineCap='round';
    g.beginPath();g.moveTo(-39,-26);g.lineTo(0,0);g.lineTo(56,-56);g.stroke();
  });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.156,40),new THREE.MeshStandardMaterial({map:dialTex,roughness:0.52}));
  dial.rotation.x=-Math.PI/2;dial.position.set(0,0.042,-0.015);shelf.add(dial);
  const x0=1.50,x1=2.66,z0=-1.12,z1=1.90,cx=(x0+x1)*0.5,depth=3.18;
  const room=new THREE.Group();room.name='Vault below the Gallery';room.visible=false;scene.add(room);
  const panel=new THREE.Group();panel.name='Concealed floor hatch';panel.position.set(x1,0,0);room.add(panel);
  // UVs in the same frame as the original uninterrupted 8.4 metre floor.
  function boards(left,right,far,near,parent,offset=0) {
    const geo=new THREE.PlaneGeometry(right-left,near-far);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(left+uv.getX(i)*(right-left)+4.2)/8.4,(4.2-near+uv.getY(i)*(near-far))/8.4);
    const part=new THREE.Mesh(geo,mats.boards);part.rotation.x=-Math.PI/2;
    part.position.set((left+right)/2-offset,0,(far+near)/2);parent.add(part);
  }
  let built=false, hall, stairGround, landingGround;
  function revealGeometry() {
    if(built)return;
    built=true;
    boards(-4.2,x0,-4.2,4.2,room);boards(x1,4.2,-4.2,4.2,room);
    boards(x0,x1,-4.2,z0,room);boards(x0,x1,z1,4.2,room);
    boards(x0,x1,z0,z1,panel,x1);
    block(x1-x0,0.085,z1-z0,mats.woodDark,-(x1-x0)/2,-0.045,(z0+z1)/2,panel);
    for(const z of [z0+0.28,z1-0.28])block(x1-x0-0.06,0.05,0.085,M.iron,-(x1-x0)/2,-0.11,z,panel);
    const surface=ctx.texLoader.load('/art/tex/stone_wall.webp');
    surface.colorSpace=THREE.SRGBColorSpace;surface.wrapS=surface.wrapT=THREE.RepeatWrapping;
    const rock=new THREE.MeshStandardMaterial({color:0x968b7d,roughness:1,map:surface});
    const grain=ctx.texLoader.load('/art/tex/cabin-fieldstone.webp');
    grain.colorSpace=THREE.SRGBColorSpace;
    const dark=new THREE.MeshStandardMaterial({color:0xaa9b86,map:grain,roughness:0.95});
    const shell=(w,h,d,mat,x,y,z)=>block(w,h,d,mat,x,y,z,room);
    for(const x of [x0-0.10,x1+0.10])shell(0.2,depth,z1-z0,rock,x,-depth/2,(z0+z1)/2);
    const stairLight=new THREE.PointLight(0xffdaa2,6.5,5.0,2);
    stairLight.position.set(cx,0.23,0.12);room.add(stairLight);
    const deskLight=new THREE.PointLight(0xffe5ba,5.0,4,2);
    deskLight.position.set(cx,-0.62,-4.35);room.add(deskLight);
    const treadCount=13, run=(z1-z0)/treadCount, rise=depth/treadCount;
    const seams=new THREE.InstancedMesh(new THREE.BoxGeometry(x1-x0-0.025,0.014,0.026),M.iron,treadCount);
    const seamPose=new THREE.Matrix4();
    for(let n=0;n<treadCount;n++){
      const height=depth-(n+1)*rise+0.13;
      shell(x1-x0,height,run+0.002,dark,cx,-depth-0.13+height/2,z1-(n+0.5)*run);
      shell(x1-x0+0.02,0.06,run+0.025,dark,cx,-(n+1)*rise,z1-(n+0.5)*run);
      seamPose.makeTranslation(cx,-(n+1)*rise+0.032,z1-(n+1)*run+0.018);
      seams.setMatrixAt(n,seamPose);
    }
    room.add(seams);
    hall=buildUndercroft(ctx, room, cx, depth, mats);
    const ramp = new THREE.BufferGeometry();
    ramp.setAttribute('position', new THREE.Float32BufferAttribute([x0,-depth,z0,x1,-depth,z0,x1,0,z1,x0,0,z1],3));
    ramp.setIndex([0,2,1,0,3,2]);ramp.computeVertexNormals();
    const walkMat=new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide});
    stairGround=new THREE.Mesh(ramp,walkMat);stairGround.name='Walkable Gallery stair ramp';room.add(stairGround);
    landingGround=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,GALLERY_STAIR.landing-z1),walkMat);
    landingGround.rotation.x=-Math.PI/2;landingGround.position.set(cx,0,(z1+GALLERY_STAIR.landing)/2);room.add(landingGround);
    hall.light(0,false);
  }

  // Each hook resolves once its movement is visible. The dialog can then offer the next action.
  let animation=null, lifted=false, opened=false, below=false, movementVisit=0;
  function animate(milliseconds, paint) {
    if(animation)animation.finish();
    return new Promise(resolve=>{
      const generation=movementVisit;
      const start=performance.now();
      function finish(){if(generation===movementVisit)paint(1);animation=null;resolve();}
      if(reduced){finish();return;}
      animation={finish,update(){
        const t=Math.min(1,(performance.now()-start)/milliseconds);
        if(t>=1){finish();return;}
        paint(t*t*(3-2*t));
      }};
    });
  }
  function pose(x,z,y,yaw,pitch) {
    player.pos.set(x,0,z);player.target.copy(player.pos);lastSafe={x,z};ctx.setEye(y-floorHeight(x,z));ctx.setView(yaw,pitch);
  }
  const top={x:x0-0.18,z:z1+0.02,y:1.6,yaw:-0.52,pitch:-1.07};
  function lift(){
    if(lifted)return;
    lifted=true;ctx.playThud();
    return animate(650,t=>{
      stone.position.set(-0.235*t,0.136+0.14*Math.sin(Math.PI*t),-0.015);
      stone.rotation.z=0.48*t;
    });
  }
  function openStairs(){
    if(opened)return;
    opened=true;revealGeometry();floor.visible=false;room.visible=true;ctx.playCreak();
    const start=player.pos.clone(),[fromYaw,fromPitch]=ctx.getView();
    const angle=Math.atan2(Math.sin(top.yaw-fromYaw),Math.cos(top.yaw-fromYaw));
    return animate(1400,t=>{
      panel.rotation.z=-1.43*t;
      pose(start.x+(top.x-start.x)*t,start.z+(top.z-start.z)*t,1.6,fromYaw+angle*t,fromPitch+(top.pitch-fromPitch)*t);
    });
  }
  const bottomZ=-3.12, bottomPitch=-0.21, landingZ=z1+0.64;
  function eyeOnStairs(z) {
    return 1.6-depth*THREE.MathUtils.clamp((z1-z)/(z1-z0),0,1);
  }
  let litAt=null, nearby=null, lastSafe=null;
  function floorHeight(x,z){return below ? stairFloor(x,z) : 0;}
  function descend() {
    ctx.cancelGalleryWalk?.();
    below=true;nearby=null;litAt=performance.now();ctx.stopVoice();ctx.playCreak();
    // Hand control over on the first tread. The reader walks, stops and turns
    // on the same ramp with the same wheel/keys as in the room above.
    pose(cx,z1-.08,eyeOnStairs(z1-.08),0,-.65);
    return Promise.resolve();
  }
  let backOnLanding=false;
  async function returnToRoom() {
    ctx.cancelGalleryWalk?.();
    ctx.playCreak();
    const generation=movementVisit;
    await travelTo(cx,landingZ,Math.PI,-.13);
    if(generation!==movementVisit)return;
    below=false;backOnLanding=true;
  }
  function close(){
    ctx.cancelGalleryWalk?.();
    movementVisit++;
    clearGesture(true);
    if(animation)animation.finish();
    if((opened||below)&&!backOnLanding)pose(cx,landingZ,1.6,0,-0.27);
    floor.visible=true;room.visible=false;panel.rotation.z=0;
    stone.position.set(0,0.136,-0.015);stone.rotation.z=0;
    opened=false;below=false;lifted=false;backOnLanding=false;
  }
  const {canvas,camera}=ctx;
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let gesture=null;
  let holdTimer=null;
  function clearGesture(stop=false){
    clearTimeout(holdTimer);holdTimer=null;
    if(stop && gesture?.hold)player.target.copy(player.pos);
    gesture=null;
  }
  const canWalk=()=>below && !animation && !!window.PSRock?.canWalk?.();
  function bounded(x,z){
    return boundWalk(x,z,hall.bounds);
  }
  function destination(x,z){
    if(!canWalk())return;
    const [bx,bz]=bounded(x,z);
    player.target.set(bx,0,bz);
  }
  function constrainPlayer(){
    if(!below || animation || !hall)return;
    if(!canWalk()){
      if(lastSafe)player.pos.set(lastSafe.x,0,lastSafe.z);
      player.target.copy(player.pos);lastSafe={x:player.pos.x,z:player.pos.z};return;
    }
    const [x,z]=slideWalk(lastSafe||player.pos,player.pos,hall.bounds);
    player.pos.set(x,0,z);lastSafe={x,z};ctx.setEye(1.6);
    if(z>=z1+.25){
      below=false;backOnLanding=true;player.target.copy(player.pos);ctx.setEye(1.6);
      window.PSRock.finishWalkUp?.();
    }
  }
  function focusItem(id){
    const anchor=hall?.anchors.get(id);
    if(!below || !anchor)return;
    const [x,z]=bounded(anchor.x,anchor.z);
    return travelTo(x,z,anchor.yaw,anchor.pitch);
  }
  function travelTo(x,z,toYaw,toPitch){
    const route=walkRoute(player.pos,{x,z},hall.bounds),[yaw,pitch]=ctx.getView();
    const lengths=route.slice(1).map((p,i)=>Math.hypot(p.x-route[i].x,p.z-route[i].z));
    const total=lengths.reduce((a,b)=>a+b,0),dy=Math.atan2(Math.sin(toYaw-yaw),Math.cos(toYaw-yaw));
    return animate(Math.max(650,Math.min(4000,total*500)),t=>{
      let d=t*total,index=0;
      while(index<lengths.length-1 && d>lengths[index])d-=lengths[index++];
      const a=route[index],b=route[index+1],f=lengths[index]>0?Math.min(1,d/lengths[index]):1;
      const px=a.x+(b.x-a.x)*f,pz=a.z+(b.z-a.z)*f;
      pose(px,pz,1.6+stairFloor(px,pz),yaw+dy*t,pitch+(toPitch-pitch)*t);
    });
  }
  const zones={west:'k2',east:'k6',bench:'strip',desk:'register',landing:'stairs'};
  function walkTo(id){return focusItem(zones[id] || id);}
  // Compare each wall at all of its portraits, so a reader at the far end
  // of a wall is still offered the right set of people to inspect.
  const stationItems={
    landing:['stairs'],west:['k1','k2','k3','k4'],east:['k5','k6','k7'],
    bench:['disc','strip','box'],desk:['register']
  };
  let lastX=NaN,lastZ=NaN;
  function updateStation(){
    if(!canWalk()){lastX=NaN;return;}
    const {x,z}=player.pos;
    if (Math.abs(x-lastX)+Math.abs(z-lastZ)<.045)return;
    lastX=x;lastZ=z;
    let closest=null, distance=Infinity;
    for(const [station,ids] of Object.entries(stationItems)){
      for(const id of ids){
        const a=hall.anchors.get(id);
        const d=Math.hypot(x-a.x,z-a.z)-(station===nearby?.16:0);
        if(d<distance){closest=station;distance=d;}
      }
    }
    nearby=closest;
    window.PSRock.setStation?.(closest);
  }
  function pointAt(event){
    const r=canvas.getBoundingClientRect();
    pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObjects([...hall.targets,hall.ground,stairGround,landingGround],false)[0];
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!below)return;
    event.stopImmediatePropagation();
    if(!canWalk() || !event.isPrimary || event.button!==0)return;
    clearGesture();
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,view:ctx.getView(),drag:false,hold:false};
    canvas.setPointerCapture(event.pointerId);
    holdTimer=setTimeout(()=>{
      if(!gesture || gesture.drag || !canWalk())return;
      const hit=pointAt({clientX:gesture.lastX,clientY:gesture.lastY});
      if(hit && !hit.object.userData.exhibit){gesture.hold=true;destination(hit.point.x,hit.point.z);}
    },300);
  },true);
  canvas.addEventListener('pointermove',event=>{
    if(!below)return;
    event.stopImmediatePropagation();
    if(!gesture || gesture.id!==event.pointerId || !canWalk())return;
    gesture.lastX=event.clientX;gesture.lastY=event.clientY;
    if(gesture.hold){const hit=pointAt(event);if(hit&&!hit.object.userData.exhibit)destination(hit.point.x,hit.point.z);return;}
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    if(Math.hypot(dx,dy)>6){gesture.drag=true;clearTimeout(holdTimer);}
    if(gesture.drag)ctx.setView(gesture.view[0]-dx*.005,
      THREE.MathUtils.clamp(gesture.view[1]-dy*.004,-1.05,.84));
  },true);
  canvas.addEventListener('pointercancel',()=>clearGesture(true),true);
  canvas.addEventListener('lostpointercapture',()=>clearGesture(true),true);
  window.addEventListener('blur',()=>clearGesture(true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGesture(true);});
  canvas.addEventListener('pointerup',event=>{
    if(!below)return;
    event.stopImmediatePropagation();
    if(!gesture || event.pointerId!==gesture.id)return;
    if(gesture.hold){clearGesture(true);return;}
    const tapped=!gesture.drag && canWalk();clearGesture();
    if(!tapped)return;
    const hit=pointAt(event);
    if(!hit)return;
    const id=hit.object.userData.exhibit;
    if(!id){destination(hit.point.x,hit.point.z);return;}
    player.target.copy(player.pos);
    if(id==='stairs')destination(cx,z1+.35);
    else {focusItem(id);window.PSRock.inspect(id);}
  },true);
  return {lift,openStairs,descend,returnToRoom,walkTo,focusItem,close,destination,constrainPlayer,floorHeight,
    finishMovement:()=>animation?.finish(),
    get below(){return below;},
    get soundDepth(){return below ? THREE.MathUtils.clamp((1.6-camera.position.y)/depth,0,1) : 0;},
    tick(){
      if(animation)animation.update();
      if(below && litAt!==null){hall.light((performance.now()-litAt)/1000,reduced);updateStation();}
    }};
}
