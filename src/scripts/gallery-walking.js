// The basement hall joins the narrow stair at its north-facing opening.
export const GALLERY_STAIR = Object.freeze({ left: 1.6, right: 2.56, bottom: -1.12, top: 1.9, landing: 2.54, depth: 3.18 });
export function stairFloor(x, z) {
  return -GALLERY_STAIR.depth * Math.max(0, Math.min(1, (GALLERY_STAIR.top - z) / (GALLERY_STAIR.top - GALLERY_STAIR.bottom)));
}
export function boundWalk(x, z, hall) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const options = [
    [clamp(x, hall.left, hall.right), clamp(z, hall.far, hall.near)],
    [clamp(x, GALLERY_STAIR.left, GALLERY_STAIR.right), clamp(z, hall.near - 0.02, GALLERY_STAIR.landing)],
  ];
  return options.reduce((a, b) => Math.hypot(x-a[0], z-a[1]) <= Math.hypot(x-b[0], z-b[1]) ? a : b);
}
export function slideWalk(from, to, hall) {
  let [x,z] = boundWalk(from.x, from.z, hall);
  const dx=to.x-x, dz=to.z-z, steps=Math.min(1024,Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.035)));
  const valid=(a,b)=>{const p=boundWalk(a,b,hall);return Math.abs(p[0]-a)+Math.abs(p[1]-b)<1e-7;};
  for(let i=0;i<steps;i++) {
    const nx=x+dx/steps,nz=z+dz/steps;
    if(valid(nx,nz)){x=nx;z=nz;}
    else if(valid(nx,z))x=nx;
    else if(valid(x,nz))z=nz;
  }
  return [x,z];
}
export function walkRoute(from, to, hall) {
  const start=boundWalk(from.x,from.z,hall),end=boundWalk(to.x,to.z,hall);
  const route=[{x:start[0],z:start[1]}];
  if((start[1]>hall.near)!==(end[1]>hall.near))route.push({x:(GALLERY_STAIR.left+GALLERY_STAIR.right)/2,z:hall.near-.08});
  route.push({x:end[0],z:end[1]});return route;
}
