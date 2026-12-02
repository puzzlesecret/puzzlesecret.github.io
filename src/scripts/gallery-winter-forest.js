/* A small real exterior beyond the Gallery window. Local -Z points out of the
   house; the existing cabin wall and mullions occlude it. No network or storage. */
export function buildWinterForest({ THREE, scene, canvasTex }, completed) {
  const world = new THREE.Group();
  world.name = 'Gallery winter forest';
  world.position.set(4.08, 0, -0.5);
  world.rotation.y = -Math.PI / 2;
  scene.add(world);
  let seed = 1807;
  const rand = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  const haze = new THREE.Color('#7e96b0');
  const light = new THREE.Vector3(-0.5, 0.85, 0.35).normalize();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const color = new THREE.Color();
  const solid = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const bag = () => ({ positions: [], colors: [] });
  function tri(data, p, q, r, hex, distance = 0) {
    a.fromArray(q).sub(b.fromArray(p));
    b.fromArray(r).sub(n.fromArray(p));
    n.crossVectors(a, b).normalize();
    color.set(hex).multiplyScalar(0.78 + 0.22 * Math.max(0, n.dot(light)));
    color.lerp(haze, Math.min(0.87, Math.max(0, distance - 3) / 46));
    data.positions.push(...p, ...q, ...r);
    for (let k = 0; k < 3; k++) data.colors.push(color.r, color.g, color.b);
  }
  function mesh(data, name, parent = world) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
    geo.computeBoundingSphere();
    const obj = new THREE.Mesh(geo, solid); obj.name = name;
    obj.raycast = () => {}; parent.add(obj); return obj;
  }
  const height = (x, depth) => 0.37 + 0.045 * Math.sin(x * 1.3 + depth * 0.4)
    + 0.035 * Math.sin(x * 2.1 - depth * 0.7) + Math.max(0, Math.abs(x) - 1.4) * 0.035;
  const pathX = depth => 0.18 + Math.sin(depth * 0.17) * 0.5;
  // Follow the actual triangulated surface, not just its sampled height function.
  // Otherwise a path triangle can dip into the ground between grid vertices.
  const surfaceHeight = (x, depth) => {
    const x0=Math.floor((x+35)/1.4)*1.4-35,d0=Math.floor(depth/1.5)*1.5;
    const u=(x-x0)/1.4,v=(depth-d0)/1.5;
    const a=height(x0,d0),b=height(x0+1.4,d0),c=height(x0+1.4,d0+1.5),d=height(x0,d0+1.5);
    return u>=v ? a+(b-a)*u+(c-b)*v : a+(c-d)*u+(d-a)*v;
  };

  // Snow rolls away from the sill into the trees, rather than filling half a postcard.
  const terrain = bag();
  for (let d = 0; d < 48; d += 1.5) for (let x = -35; x < 35; x += 1.4) {
    const pts = [[x, height(x, d), -d], [x + 1.4, height(x + 1.4, d), -d],
      [x + 1.4, height(x + 1.4, d + 1.5), -d - 1.5], [x, height(x, d + 1.5), -d - 1.5]];
    const tint = '#c9dbe7';
    tri(terrain, pts[0], pts[2], pts[1], tint, d);
    tri(terrain, pts[0], pts[3], pts[2], tint, d);
  }
  mesh(terrain, 'Wind-shaped snow ground');
  const trail = bag();
  for (let d = 0; d < 15; d += 0.3) {
    const x = pathX(d), nx = pathX(d + 0.3), w = 0.38;
    const p = [[x-w,surfaceHeight(x-w,d)+0.015,-d], [x+w,surfaceHeight(x+w,d)+0.015,-d],
      [nx+w,surfaceHeight(nx+w,d+0.3)+0.015,-d-0.3], [nx-w,surfaceHeight(nx-w,d+0.3)+0.015,-d-0.3]];
    tri(trail,p[0],p[2],p[1],'#a6bed2',d); tri(trail,p[0],p[3],p[2],'#a6bed2',d);
  }
  mesh(trail, 'Path through the nearby forest');

  const skyTex = canvasTex(256, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#172b49'); sky.addColorStop(0.5, '#476581'); sky.addColorStop(1, '#91a9bf');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.65, h * 0.36, 3, w * 0.65, h * 0.36, 125);
    glow.addColorStop(0, 'rgba(183,206,221,.26)'); glow.addColorStop(1, 'rgba(183,206,221,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 90), new THREE.MeshBasicMaterial({ map: skyTex, fog: false }));
  sky.position.set(0, 24, -49); sky.name = 'Overcast winter sky'; sky.raycast = () => {}; world.add(sky);

  function trunk(data, x, y, z, radius, tall, distance) {
    for (let k = 0; k < 7; k++) {
      const a = k * Math.PI * 2 / 7, b = (k + 1) * Math.PI * 2 / 7;
      const p = [x + Math.cos(a)*radius,y,z+Math.sin(a)*radius];
      const q = [x + Math.cos(b)*radius,y,z+Math.sin(b)*radius];
      const r = [x+Math.cos(b)*radius*0.25,y+tall,z+Math.sin(b)*radius*0.25];
      const s = [x+Math.cos(a)*radius*0.25,y+tall,z+Math.sin(a)*radius*0.25];
      tri(data,p,q,r,'#4a4646',distance); tri(data,p,r,s,'#4a4646',distance);
    }
  }
  function spruce(data, x, y, z, h, radius, distance) {
    trunk(data,x,y,z,radius*0.10,h*0.9,distance);
    const phase = rand() * Math.PI * 2, levels = 9;
    for (let level = 0; level < levels; level++) {
      const t = level / levels, cy = y + h * (0.19 + t * 0.76 + (rand()-.5)*.022);
      const r = radius * (1 - t * 0.91), crown = h * (0.23 - t * 0.13);
      const ring = [], snow = [], segments = 24;
      for (let j = 0; j < segments; j++) {
        const angle = j * Math.PI * 2 / segments + phase + level * 0.37;
        const lobe = (j % 3 === 0 ? 1 : 0.83) * (0.9 + rand() * 0.17);
        const droop = j % 3 === 0 ? -h * 0.019 : h * 0.006;
        ring.push([x+Math.cos(angle)*r*lobe, cy+droop, z+Math.sin(angle)*r*lobe]);
        snow.push([x+Math.cos(angle)*r*lobe*0.94, cy+droop+h*0.022, z+Math.sin(angle)*r*lobe*0.94]);
      }
      for (let j = 0; j < segments; j++) {
        const k = (j + 1) % segments;
        const top = [x,cy+crown,z];
        tri(data,top,ring[j],ring[k], level%2 ? '#274e51' : '#315e5d',distance);
        // A raised snow blanket leaves irregular dark branch tips and a deep underside.
        if (j % 7 !== 2) tri(data,[x,cy+crown+h*0.012,z],snow[j],snow[k],j%3 ? '#d7e6ed' : '#b8d2df',distance);
        tri(data,[x,cy-h*0.045,z],ring[k],ring[j],'#203d46',distance);
      }
      // Rounded drifts on separate boughs soften the folded silhouette close to the house.
      if (distance < 18 && level < 7) for (let clump=0;clump<4;clump++) {
        const angle=phase+clump*Math.PI/2+level*.43;
        const cx=x+Math.cos(angle)*r*.58,cz=z+Math.sin(angle)*r*.58;
        const py=cy+crown*.35,cr=r*.30,top=[cx,py+h*.038,cz];
        const rim=[];
        for(let k=0;k<8;k++) {
          const a=k*Math.PI/4,rr=cr*(.85+rand()*.23);
          rim.push([cx+Math.cos(a)*rr,py+Math.sin(a*3)*h*.004,cz+Math.sin(a)*rr*.7]);
        }
        for(let k=0;k<8;k++)tri(data,top,rim[k],rim[(k+1)%8],'#e2eef2',distance);
      }
    }
  }
  // Three real distance bands; the nearest boughs are only a few feet beyond the glass.
  const still = bag(), moving = [];
  const bands = [
    { count: 29, start: 18, spread: 24, width: 35, low: 4.5, high: 8.5 },
    { count: 20, start: 6, spread: 12, width: 18, low: 4.4, high: 7.5 },
  ];
  for (const band of bands) for (let i = 0; i < band.count; i++) {
    const d=band.start+rand()*band.spread, x=(rand()-.5)*band.width;
    if (Math.abs(x-pathX(d)) < 1.1) continue;
    const h=band.low+rand()*(band.high-band.low);
    spruce(still,x,height(x,d),-d,h,h*(0.17+rand()*0.035),d);
  }
  mesh(still,'Layered middle and distant spruce trees');
  for (const [x,d,h,r] of [[-2.5,3.8,6.3,1.55],[2.6,4.5,7.2,1.7],[-4.4,7,6.8,1.6],[4.8,8,7.7,1.9],[-1.9,9.5,5.7,1.25],[2.9,12,6.8,1.5]]) {
    const data=bag(), tree=new THREE.Group(); tree.position.set(x,height(x,d),-d); world.add(tree);
    spruce(data,0,0,0,h,r,d); mesh(data,'Nearby snow-laden spruce',tree);
    moving.push({tree,phase:rand()*Math.PI*2});
  }

  const gate = new THREE.Group(); gate.position.set(pathX(14),height(pathX(14),14),-14); gate.name='Forest path gate'; world.add(gate);
  const wood = new THREE.MeshBasicMaterial({color:0x52606b,fog:false});
  const cap = new THREE.MeshBasicMaterial({color:0xc5dbe5,fog:false});
  for (const x of [-0.64,0.64]) {
    const post=new THREE.Mesh(new THREE.BoxGeometry(.13,1.05,.14),wood); post.position.set(x,.5,0);gate.add(post);
    const snow=new THREE.Mesh(new THREE.BoxGeometry(.18,.055,.18),cap);snow.position.set(x,1.05,0);gate.add(snow);
  }
  for(const y of [.4,.83]) {
    const rail=new THREE.Mesh(new THREE.BoxGeometry(1.4,.09,.08),wood);rail.position.y=y;gate.add(rail);
    const snow=new THREE.Mesh(new THREE.BoxGeometry(1.4,.045,.11),cap);snow.position.y=y+.06;gate.add(snow);
  }

  const prints = new THREE.Group(); prints.name='Gallery earned footprints'; prints.visible=!!completed; world.add(prints);
  const sole = new THREE.CircleGeometry(1,12);
  const printMat=new THREE.MeshBasicMaterial({color:0x718ba5,fog:false,transparent:true,opacity:.78,depthWrite:false});
  for(let i=0;i<26;i++) {
    const d=.8+i*.46,x=pathX(d)+(i%2 ? .12 : -.12),f=new THREE.Mesh(sole,printMat);
    f.rotation.set(-Math.PI/2,0,(i%2 ? -.16 : .16));f.scale.set(.075,.14,1);
    f.position.set(x,surfaceHeight(x,d)+.035,-d);f.raycast=()=>{};prints.add(f);
  }

  const flakeTex=canvasTex(64,64,(g,w,h)=>{
    const glow=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w*.48);
    glow.addColorStop(0,'rgba(245,252,255,.95)');glow.addColorStop(.35,'rgba(224,241,252,.8)');glow.addColorStop(1,'rgba(224,241,252,0)');
    g.fillStyle=glow;g.fillRect(0,0,w,h);
  });
  const storms=[];
  for(const [count,near,far,size,opacity] of [[820,.15,12,.085,.9],[500,12,32,.055,.6]]) {
    const pos=new Float32Array(count*3),speed=new Float32Array(count);
    for(let i=0;i<count;i++){pos[i*3]=(rand()-.5)*26;pos[i*3+1]=.4+rand()*13;pos[i*3+2]=-near-rand()*(far-near);speed[i]=.55+rand()*.8;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
    const flakes=new THREE.Points(geo,new THREE.PointsMaterial({map:flakeTex,color:0xeaf5ff,size,sizeAttenuation:true,transparent:true,opacity,depthWrite:false,fog:false}));
    flakes.name='Windblown snow';flakes.frustumCulled=false;flakes.raycast=()=>{};world.add(flakes);storms.push({flakes,pos,speed,near,far});
  }
  // Thin edge frost sits behind the original timber frame; the centre remains clear.
  const frostTex=canvasTex(256,320,(g,w,h)=>{
    for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){
      const wash=g.createRadialGradient(x,y,0,x,y,70);wash.addColorStop(0,'rgba(205,231,244,.42)');wash.addColorStop(1,'rgba(205,231,244,0)');
      g.fillStyle=wash;g.fillRect(0,0,w,h);
      g.strokeStyle='rgba(218,238,247,.28)';g.lineWidth=.8;
      for(let i=0;i<24;i++){const angle=rand()*Math.PI*2,len=12+rand()*40;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(angle)*len,y+Math.sin(angle)*len);g.stroke();}
    }
  });
  const frost=new THREE.Mesh(new THREE.PlaneGeometry(1.6,2),new THREE.MeshBasicMaterial({map:frostTex,transparent:true,depthWrite:false,fog:false}));
  frost.position.set(0,1.9,.015);frost.name='Frost at the glass edges';frost.raycast=()=>{};world.add(frost);

  const reduced=typeof matchMedia==='function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let time=0;
  return {
    setCompleted(value){prints.visible=!!value;},
    tick(dt){
      if(reduced?.matches)return;
      const step=Math.max(0,Math.min(.05,dt));time+=step;
      const gust=.9+.65*Math.sin(time*.47)+.3*Math.sin(time*1.13);
      for(const {tree,phase} of moving)tree.rotation.z=.008*Math.sin(time*.68+phase)+.006*gust;
      for(const {flakes,pos,speed,near,far} of storms){
        for(let i=0;i<speed.length;i++){
          const k=i*3;pos[k]+=step*(.65+gust)*speed[i];pos[k+1]-=step*(.75+speed[i]*.6);
          pos[k+2]+=step*.12*Math.sin(time*.34+i);
          if(pos[k+2]>-near)pos[k+2]=-far+(pos[k+2]+near);
          if(pos[k+2]<-far)pos[k+2]=-near-(-far-pos[k+2]);
          if(pos[k]>13)pos[k]=-13;
          if(pos[k+1]<.42)pos[k+1]=13.4;
        }
        flakes.geometry.attributes.position.needsUpdate=true;
      }
    },
  };
}

