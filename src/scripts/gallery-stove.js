import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* The Gallery's working-looking iron stove. The cooking surface is only a
   visual/rest anchor for a later kettle feature; no new puzzle or item state. */
export function buildGalleryStove({ THREE, scene, canvasTex }) {
  const group = new THREE.Group(); group.name = 'Gallery iron cooking stove';
  group.position.set(3.15, 0.078, 3.15); scene.add(group);
  const grain = canvasTex(128, 128, (g,w,h) => {
    g.fillStyle='#b0b1aa';g.fillRect(0,0,w,h);
    let seed=631;
    for(let i=0;i<1700;i++){
      seed=seed*16807%2147483647;const x=seed%w;
      seed=seed*16807%2147483647;const y=seed%h;
      g.fillStyle=i%2?'rgba(20,25,25,.08)':'rgba(239,235,211,.10)';g.fillRect(x,y,1,1);
    }
  });
  const iron=new THREE.MeshStandardMaterial({map:grain,color:0x414741,roughness:.9,metalness:.28});
  const edge=new THREE.MeshStandardMaterial({color:0x464c47,roughness:.9,metalness:.28});
  const black=new THREE.MeshStandardMaterial({color:0x151a18,roughness:1});
  const coal=new THREE.MeshStandardMaterial({color:0x231a15,roughness:1,emissive:0x491207,emissiveIntensity:.5});
  function rounded(w,h,d,mat,x,y,z,r=.012){
    const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,r),mat);m.position.set(x,y,z);group.add(m);return m;
  }
  function cylinder(r0,r1,h,mat,x,y,z){
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,h,24),mat);m.position.set(x,y,z);group.add(m);return m;
  }
  // Separate casing walls leave a real fire chamber behind the glazed door.
  rounded(.075,.65,.62,iron,-.325,.48,0);rounded(.075,.65,.62,iron,.325,.48,0);
  rounded(.72,.65,.055,iron,0,.48,.285);
  rounded(.72,.10,.63,iron,0,.19,0);rounded(.72,.13,.63,iron,0,.755,0);
  // Overlap the front returns with the bezel so fire cannot show through bevel seams.
  rounded(.13,.65,.10,iron,-.305,.48,-.295);rounded(.13,.65,.10,iron,.305,.48,-.295);
  for(const x of [-.28,.28])for(const z of [-.23,.23]){
    const foot=rounded(.09,.16,.10,iron,x,.09,z,.018);foot.rotation.z=x>0?-.08:.08;
    rounded(.13,.035,.14,edge,x,.018,z,.01);
  }
  rounded(.79,.065,.70,iron,0,.835,0,.018);
  // A removable circular plate, clear of the flue and twice the kettle-base width.
  const plate=cylinder(.205,.205,.026,edge,0,.878,-.11);plate.name='Stove circular hotplate';
  for(const radius of [.189,.105]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.003,4,48),black);
    ring.rotation.x=Math.PI/2;ring.position.set(0,.893,-.11);group.add(ring);
  }
  rounded(.032,.002,.008,black,0,.893,-.11,.001);
  const kettleRest=new THREE.Object3D();kettleRest.name='Stove kettle rest';
  kettleRest.position.set(0,.895,-.11);group.add(kettleRest);
  cylinder(.095,.095,.055,iron,0,.884,.23);
  const pipe=cylinder(.066,.066,2.66,iron,0,2.192,.23);pipe.name='Stove rear flue';
  for(const y of [.96,1.88,2.79])cylinder(.071,.071,.025,edge,0,y,.23);
  // Raised frame and hinges sit in front of the fire, rather than on a glowing slab.
  rounded(.057,.375,.05,edge,-.266,.49,-.335);rounded(.057,.375,.05,edge,.266,.49,-.335);
  rounded(.585,.043,.05,edge,0,.664,-.335);rounded(.585,.043,.05,edge,0,.316,-.335);
  for(const y of [.37,.61])cylinder(.018,.018,.083,black,-.302,y,-.345);
  rounded(.08,.03,.04,edge,.31,.49,-.36,.008);
  rounded(.035,.12,.033,black,.345,.455,-.36,.012);
  rounded(.55,.075,.045,iron,0,.24,-.337);
  for(let i=-3;i<=3;i++)rounded(.023,.010,.003,black,i*.049,.24,-.362,.002);
  // Charred logs, ash and ember lumps give the fire a grounded, layered base.
  rounded(.47,.025,.32,black,0,.325,-.105);
  for(const [x,y,z,angle] of [[-.045,.35,-.19,.20],[.065,.35,-.12,-.28]]){
    const log=new THREE.Mesh(new THREE.CylinderGeometry(.034,.041,.29,12),coal);
    log.rotation.z=Math.PI/2+angle;log.position.set(x,y,z);group.add(log);
  }
  const emberMat=new THREE.MeshBasicMaterial({color:0xe96a19});
  for(let i=0;i<9;i++){
    const ember=new THREE.Mesh(new THREE.IcosahedronGeometry(.012+(i%3)*.003,0),emberMat);
    ember.position.set(-.18+i*.045,.34+(i%2)*.012,-.25+(i%3)*.035);group.add(ember);
  }
  const flameUniforms={time:{value:0}};
  const vertexShader=`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fragmentShader=`
    varying vec2 vUv; uniform float time; uniform float phase; uniform float opacity;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){
      vec2 p=vUv;float field=(1.-smoothstep(.08,.25,p.y))*smoothstep(0.,.08,p.x)*(1.-smoothstep(.92,1.,p.x))*.8;
      for(int k=0;k<7;k++){
        float i=float(k),h=.38+.43*noise(vec2(i*1.73+phase,time*.85));
        float bend=(sin(time*(1.4+i*.11)+i*1.9+p.y*9.)*.038+(noise(vec2(i+time*.7,p.y*9.))-.5)*.032)*p.y;
        float cx=(i+.5)/7.+bend;
        float width=.085*pow(max(.02,1.-p.y/h),.65);
        float tongue=(1.-smoothstep(width*.18,width,abs(p.x-cx)))*(1.-smoothstep(h-.1,h,p.y));
        field=max(field,tongue);
      }
      float wisps=noise(vec2(p.x*17.+phase,p.y*12.-time*2.));
      float alpha=field*(.78+.22*wisps)*smoothstep(0.,.14,p.y);
      vec3 orange=vec3(1.,.25,.025),yellow=vec3(1.,.82,.32);
      vec3 color=mix(orange,yellow,pow(field,1.4)*(1.-smoothstep(.06,.65,p.y)));
      gl_FragColor=vec4(color,alpha*opacity);
    }`;
  const layers=[
    {w:.36,h:.21,y:.405,z:-.30,x:-.012,opacity:.44},
    {w:.40,h:.29,y:.445,z:-.245,x:.018,opacity:.66},
    {w:.44,h:.34,y:.47,z:-.19,x:-.012,opacity:.76},
  ];
  layers.forEach((layer,i)=>{
    const mat=new THREE.ShaderMaterial({uniforms:{time:flameUniforms.time,phase:{value:i*2.7},opacity:{value:layer.opacity}},vertexShader,fragmentShader,
      transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const flame=new THREE.Mesh(new THREE.PlaneGeometry(layer.w,layer.h),mat);
    flame.position.set(layer.x,layer.y,layer.z);flame.name='Animated stove fire';flame.raycast=()=>{};group.add(flame);
  });
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(.475,.325),new THREE.MeshBasicMaterial({color:0x96a7a2,transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide}));
  glass.position.set(0,.49,-.365);glass.name='Stove fire glass';glass.raycast=()=>{};group.add(glass);
  const light=new THREE.PointLight(0xffa04b,.95,4.5,2);
  light.position.set(0,.50,-.56);group.add(light);
  const hit=new THREE.Mesh(new THREE.BoxGeometry(.80,.93,.72),new THREE.MeshBasicMaterial({visible:false}));
  hit.position.set(0,.465,0);group.add(hit);
  const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  let time=0;
  return {group,parts:[hit,pipe,plate],kettleRest,
    tick(dt){
      if(reduced?.matches)return;
      const step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0;
      time=(time+step)%4096;flameUniforms.time.value=time;
      light.intensity=.95*(1+.07*Math.sin(time*2.1)+.035*Math.sin(time*3.7+.8));
    },
  };
}
