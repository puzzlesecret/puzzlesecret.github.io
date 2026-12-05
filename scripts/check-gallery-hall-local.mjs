import assert from 'node:assert/strict';
import {GALLERY_HALL as h,hallBound,hallSlide,hallRoute} from '../src/scripts/gallery-hall.js';
assert.ok(Math.abs(h.width*h.depth-2*1.9*1.6)<1e-10);
assert.equal(h.doorRight-h.doorLeft,1.5);
let checks=0;
for(const from of [{x:2.5,z:3.1},{x:-3.1,z:3.2},{x:-2.9,z:5.1}]){
 for(const to of [{x:-3.1,z:4.95},{x:2.5,z:3.1},{x:-2.9,z:5.1}]){
  let p={...from};
  for(const [x,z]of hallRoute(p,to)){
   for(let i=0;i<250;i++){
    const [a,b]=hallSlide(p,{x:p.x+(x-p.x)*.12,z:p.z+(z-p.z)*.12});p={x:a,z:b};
    assert.deepEqual(hallBound(a,b),[a,b]);
    if(b>3.45&&b<4.31)assert.ok(a>=h.doorLeft+.3-1e-6&&a<=h.doorRight-.3+1e-6);
    checks++;
   }
  }
  assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.001);
 }
}
// A single large reduced-motion/lagged frame cannot cross the solid wall.
const blocked=hallSlide({x:1,z:3.2},{x:1,z:5.5});assert.ok(blocked[1]<=3.45);
console.log(`PASS gallery hall: area, doorway, ${checks} swept route samples, wall rejection`);
// Match normal-motion tick interpolation while a trackpad or held finger keeps
// updating the destination. No settling between inputs and no approach reset.
for(const hz of [20,30,60])for(const kind of ['wheel','hold']){
 let p={x:-3.1,z:3.1},target={...p},queue=[],max=0;
 for(let frame=0;frame<600;frame++){
  if(frame%Math.round(60/hz)===0){
   const end={x:-3.1,z:kind==='hold'?4.95:Math.min(5.1,p.z+.4)};
   queue=hallRoute(p,end);const a=queue.shift();target={x:a[0],z:a[1]};
  }
  const a=hallSlide(p,{x:p.x+(target.x-p.x)*.04,z:p.z+(target.z-p.z)*.04});p={x:a[0],z:a[1]};max=Math.max(max,p.z);
  if(queue.length&&Math.hypot(p.x-target.x,p.z-target.z)<.08){const a=queue.shift();target={x:a[0],z:a[1]};}
 }
 assert.ok(p.z>4.8,`${kind} ${hz} Hz stalled at ${p.z}`);
 assert.ok(max<=5.1+1e-7);
}
assert.deepEqual(hallRoute({x:-3.1,z:3.2},{x:-3.1,z:3.6}),[[-3.1,3.6]]);
console.log('PASS continuous wheel/hold updates at 20/30/60Hz, single-notch no overshoot');
