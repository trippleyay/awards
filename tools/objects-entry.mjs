import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
const canvas=document.getElementById("c");const which=location.hash.slice(1);
const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(1000,1000,false);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=0.92;
const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
const cam=new THREE.PerspectiveCamera(30,1,0.1,200);cam.position.set(0,0,30);
const key=new THREE.DirectionalLight(0xfff0d0,1.7);key.position.set(-5,8,9);scene.add(key);
const magenta=new THREE.PointLight(0xff3d9a,40,40);magenta.position.set(9,2,6);scene.add(magenta);
const teal=new THREE.PointLight(0x20e0d0,90,40);teal.position.set(-9,-7,6);scene.add(teal);
const violet=new THREE.PointLight(0x8a55ff,60,40);violet.position.set(-6,8,4);scene.add(violet);
const gold=new THREE.MeshStandardMaterial({color:0xF5B230,metalness:1,roughness:0.36});
const goldFlat=new THREE.MeshStandardMaterial({color:0xFFC23F,metalness:1,roughness:0.16,flatShading:true});
const goldDeep=new THREE.MeshStandardMaterial({color:0xD9901E,metalness:1,roughness:0.3});
const piano=new THREE.MeshPhysicalMaterial({color:0x0e0b18,metalness:.75,roughness:.2,clearcoat:1,clearcoatRoughness:.08});
const ex=(shape,o)=>new THREE.ExtrudeGeometry(shape,{curveSegments:24,...o});
const rr=(w,h,rad)=>{const s=new THREE.Shape();const x=-w/2,y=-h/2;s.moveTo(x+rad,y);s.lineTo(x+w-rad,y);s.quadraticCurveTo(x+w,y,x+w,y+rad);s.lineTo(x+w,y+h-rad);s.quadraticCurveTo(x+w,y+h,x+w-rad,y+h);s.lineTo(x+rad,y+h);s.quadraticCurveTo(x,y+h,x,y+h-rad);s.lineTo(x,y+rad);s.quadraticCurveTo(x,y,x+rad,y);return s;};
const bev=(d,b)=>({depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:5});

function plinth(w,h,d){
  const g=new THREE.Group();
  const body=new THREE.Mesh(ex(rr(w,h,.14),bev(d,.1)),piano);body.geometry.center();g.add(body);
  const top=new THREE.Mesh(ex(rr(w+.25,.16,.05),bev(d+.25,.04)),gold);top.geometry.center();top.position.y=h/2+.02;g.add(top);
  const foot=new THREE.Mesh(ex(rr(w+.25,.14,.05),bev(d+.25,.04)),goldDeep);foot.geometry.center();foot.position.y=-h/2-.02;g.add(foot);
  const plate=new THREE.Mesh(ex(rr(w*.5,h*.42,.07),bev(.04,.04)),gold);plate.geometry.center();plate.position.set(0,0,d/2+.1);g.add(plate);
  return g;
}
// faceted pyramid star
function facetStar(R,ri,thick,apex){
  const n=5,pts=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rad=i%2?ri:R;pts.push([Math.cos(a)*rad,Math.sin(a)*rad]);}
  const pos=[];const tri=(a,b,c)=>pos.push(...a,...b,...c);
  for(const s of [1,-1]){
    const A=[0,0,s*apex];
    for(let i=0;i<10;i++){const p=pts[i],q=pts[(i+1)%10];
      const P=[p[0],p[1],s*thick],Q=[q[0],q[1],s*thick];
      if(s>0)tri(A,P,Q);else tri(A,Q,P);}
  }
  for(let i=0;i<10;i++){const p=pts[i],q=pts[(i+1)%10];
    const a=[p[0],p[1],thick],b=[q[0],q[1],thick],c=[q[0],q[1],-thick],d=[p[0],p[1],-thick];
    tri(a,d,c);tri(a,c,b);}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();return geo;
}
const star=new THREE.Mesh(facetStar(3.15,1.3,.5,1.2),goldFlat);
star.position.set(0,-3.7,0);star.rotation.set(-.18,.24,-.09);scene.add(star);
const sp=plinth(4.8,1.5,2.4);sp.position.set(.1,-7.35,-.3);sp.rotation.set(0,.1,0);scene.add(sp);

// slab: chamfered plaque with inset panel
const sl=new THREE.Shape();sl.moveTo(-1.1,-2.2);sl.lineTo(1.1,-2.2);sl.lineTo(1.1,1.5);sl.lineTo(.4,2.2);sl.lineTo(-1.1,2.2);sl.closePath();
const slabG=new THREE.Group();
const slabMat=new THREE.MeshStandardMaterial({color:0xFFD36A,metalness:.85,roughness:.3});const slabBody=new THREE.Mesh(ex(sl,bev(.7,.22)),slabMat);slabBody.geometry.center();slabG.add(slabBody);
const inset=new THREE.Mesh(ex(rr(1.35,3.3,.12),bev(.03,.05)),goldDeep);inset.geometry.center();inset.position.set(-.05,-.15,.78);slabG.add(inset);
const inner=new THREE.Mesh(ex(rr(1.1,3.05,.1),bev(.02,.04)),goldFlat);inner.geometry.center();inner.position.set(-.05,-.15,.84);slabG.add(inner);
slabG.position.set(-3.1,1.0,0);slabG.rotation.set(.12,.62,-.3);scene.add(slabG);
const slp=plinth(3.2,1.3,2.2);slp.position.set(-3.7,-2.2,-.5);slp.rotation.set(0,.55,-.3);scene.add(slp);

// gem on stem
const gemG=new THREE.Group();
const gemMat=new THREE.MeshStandardMaterial({color:0xFFBF38,metalness:.95,roughness:.17,flatShading:true,envMapIntensity:1.1});
const oct=new THREE.Shape();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;const x=Math.cos(a)*1.75,y=Math.sin(a)*1.75;i?oct.lineTo(x,y):oct.moveTo(x,y);}oct.closePath();
const gem=new THREE.Mesh(ex(oct,{depth:.12,bevelEnabled:true,bevelThickness:.16,bevelSize:.5,bevelSegments:1}),gemMat);
gem.geometry.center();gem.rotation.set(-.35,-.6,.15);gem.scale.setScalar(.95);
gemG.add(gem);
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.3,.42,1.5,24),gold);stem.position.y=-2.5;gemG.add(stem);
const flare=new THREE.Mesh(new THREE.CylinderGeometry(1.0,1.15,.22,32),gold);flare.position.y=-3.5;gemG.add(flare);
gemG.position.set(3.2,3.7,0);gemG.rotation.set(0,-.3,-.22);scene.add(gemG);
const gp=plinth(2.6,1.2,2.0);gp.position.set(3.7,-.1,-.6);gp.rotation.set(0,-.4,-.22);scene.add(gp);


const sets={star:[star,sp],slab:[slabG,slp],gem:[gemG,gp]};
for(const [k,list] of Object.entries(sets)) if(k!==which) list.forEach(o=>scene.remove(o));
const box=new THREE.Box3();sets[which].forEach(o=>box.expandByObject(o));
const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());
const span=Math.max(sz.x,sz.y)*1.12;const dist=span/2/Math.tan(THREE.MathUtils.degToRad(15))+sz.z/2;
cam.position.set(c.x,c.y,dist+c.z);cam.lookAt(c);
r.setClearColor(0x000000,0);r.render(scene,cam);document.title="ready";
