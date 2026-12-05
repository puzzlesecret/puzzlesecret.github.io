// Shared by the cabin shell, floor picking and upstairs walking.
// Original floor: 1.9 * 1.6 = 3.04; enlarged floor: 2.375 * 2.56 = 6.08.
export const GALLERY_HALL = Object.freeze({
  left: -4.1, right: -1.725, front: 4.01, back: 6.57,
  width: 2.375, depth: 2.56, doorLeft: -3.85, doorRight: -2.35,
  clockX: -3.6, radioX: -2.55, propZ: 6.25, standZ: 4.95,
});
const zones = [
  [-3.55, 3.55, -3.5, 3.45],
  [GALLERY_HALL.doorLeft + .3, GALLERY_HALL.doorRight - .3, 3.4, 4.4],
  [GALLERY_HALL.left + .3, GALLERY_HALL.right - .3, 4.31, GALLERY_HALL.back - .3],
];
export function hallBound(x, z) {
  let best, distance = Infinity;
  for (const [left,right,front,back] of zones) {
    const p = [Math.max(left,Math.min(right,x)), Math.max(front,Math.min(back,z))];
    const d = (x-p[0])**2+(z-p[1])**2;
    if(d<distance){best=p;distance=d;}
  }
  return best;
}
export function hallSlide(from, to) {
  let [x,z]=hallBound(from.x,from.z);
  const dx=to.x-x,dz=to.z-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));
  const valid=(a,b)=>{const p=hallBound(a,b);return Math.abs(a-p[0])+Math.abs(b-p[1])<1e-7;};
  for(let i=0;i<n;i++){
    const a=x+dx/n,b=z+dz/n;
    if(valid(a,b)){x=a;z=b;}else if(valid(a,z))x=a;else if(valid(x,b))z=b;
  }
  return [x,z];
}
export function hallRoute(from, to) {
  const end=hallBound(to.x,to.z), route=[];
  // Small wheel updates and a moving held finger must not restart an approach
  // gate behind the visitor. Use the direct segment whenever it is walkable.
  const steps=Math.max(1,Math.ceil(Math.hypot(end[0]-from.x,end[1]-from.z)/.035));
  let direct=true;
  for(let i=0;i<=steps;i++){
    const x=from.x+(end[0]-from.x)*i/steps,z=from.z+(end[1]-from.z)*i/steps;
    const p=hallBound(x,z);
    if(Math.abs(x-p[0])+Math.abs(z-p[1])>1e-7){direct=false;break;}
  }
  if(direct)return [end];
  // Cross the wall through the opening, including instant reduced-motion walks.
  if((from.z>3.45)!==(end[1]>3.45)){
    const gates=[[-3.1,3.2],[-3.1,4.5]];
    if(from.z>3.45)gates.reverse();
    route.push(...gates);
  }
  route.push(end);return route;
}
