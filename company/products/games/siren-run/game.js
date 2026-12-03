/* Siren Run — an original cartoon getaway-driving game (local only, 2026-12-02).
   Pick up raccoon bandits, lose the police, deliver them to a hideout, buy faster cars. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
const rnd=(a,b)=>a+Math.random()*(b-a);
let seed=7;const srnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
if(isTouch)document.body.classList.add('touch');

// ---------------- cars, upgrades, save ----------------
const CARS={
  bubble:{name:'Bubble',desc:'A happy little hatchback.',price:0,max:34,acc:20,grip:7.5,turn:2.5,mass:1,hp:100,r:2.1,kind:'hatch',cozy:0xff9fb2,space:0xff3fa4},
  zippy:{name:'Zippy',desc:'Light, quick, turns on a coin.',price:1500,max:41,acc:25,grip:8.5,turn:2.8,mass:0.9,hp:80,r:2.1,kind:'sport',cozy:0x8fd3ff,space:0x22e4ff},
  bulldog:{name:'Bulldog',desc:'Heavy truck — shoves police cars away.',price:4000,max:35,acc:17,grip:7,turn:2.1,mass:3,hp:230,r:2.7,kind:'truck',cozy:0xffc36b,space:0xffb020},
  thunder:{name:'Thunder',desc:'Muscle car. Big engine, loves to slide.',price:6500,max:47,acc:28,grip:6.5,turn:2.4,mass:1.4,hp:130,r:2.2,kind:'muscle',cozy:0xb69cff,space:0x9b5bff},
  comet:{name:'Comet',desc:'The fastest car in town.',price:12000,max:55,acc:34,grip:9,turn:2.7,mass:1,hp:100,r:2.1,kind:'super',cozy:0x9be3b0,space:0x39ff88},
};
const UPS={speed:['⚙️','Engine'],grip:['🛞','Tyres'],armour:['🛡️','Armour'],nitro:['⚡','Nitro']};
const UP_COST=[250,650,1500];
let save={cash:0,owned:{bubble:true},sel:'bubble',up:{},jobs:0,bestHeat:0};
try{const s=JSON.parse(localStorage.getItem('sirenrun.save')||'null');if(s&&typeof s==='object')save=Object.assign(save,s);}catch(e){}
function persist(){try{localStorage.setItem('sirenrun.save',JSON.stringify(save));}catch(e){}}
function ups(id){return save.up[id]||(save.up[id]={speed:0,grip:0,armour:0,nitro:0});}
function specOf(id){const c=CARS[id],u=ups(id);return Object.assign({},c,{max:c.max*(1+0.07*u.speed),acc:c.acc*(1+0.08*u.speed),grip:c.grip*(1+0.1*u.grip),turn:c.turn*(1+0.03*u.grip),
  armour:1-0.17*u.armour,nitroCap:3+1.2*u.nitro,nitroRegen:0.22+0.1*u.nitro});}

// ---------------- theme ----------------
let THEME=document.documentElement.dataset.theme==='space'?'space':'cozy';
const themed=[],themeHooks=[];
function apply1(t){const p=t[THEME];for(const k in p){const v=p[k];if((k==='color'||k==='emissive')&&typeof v==='number')t.mat[k].setHex(v);else t.mat[k]=v;}t.mat.needsUpdate=true;}
function TM(mat,cozy,space){const t={mat,cozy,space};themed.push(t);apply1(t);return mat;}
function std(o){return new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o||{}));}

// ---------------- renderer / scene ----------------
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,1,0.5,2000);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight(0xffffff,0x888888,1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1.4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:10,far:300});sun.shadow.bias=-0.0008;
scene.add(sun);scene.add(sun.target);
scene.fog=new THREE.Fog(0xffffff,200,700);

// sky dome with a vertical gradient
const skyGeo=new THREE.SphereGeometry(1200,24,16);
const skyMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false});
const sky=new THREE.Mesh(skyGeo,skyMat);scene.add(sky);
function paintSky(){const top=new THREE.Color(THEME==='cozy'?0x8fd0ff:0x05031a),mid=new THREE.Color(THEME==='cozy'?0xd8f0ff:0x2a0d4a),bot=new THREE.Color(THEME==='cozy'?0xfff0dc:0x120a2e);
  const p=skyGeo.attributes.position,cols=[];for(let i=0;i<p.count;i++){const y=p.getY(i)/1200;const c=y>0.15?mid.clone().lerp(top,Math.min(1,(y-0.15)/0.6)):bot.clone().lerp(mid,clamp((y+0.1)/0.25,0,1));cols.push(c.r,c.g,c.b);}
  skyGeo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));}
// stars + planet for Space, clay clouds for Cozy
const stars=(()=>{const g=new THREE.BufferGeometry(),a=[];for(let i=0;i<1600;i++){const t=Math.random()*Math.PI*2,u=Math.random()*0.95+0.05,r=1100;a.push(Math.cos(t)*Math.sqrt(1-u*u)*r,u*r,Math.sin(t)*Math.sqrt(1-u*u)*r);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false}));})();
scene.add(stars);
const planet=new THREE.Group();{const s=new THREE.Mesh(new THREE.SphereGeometry(90,32,20),new THREE.MeshBasicMaterial({color:0x7a3cff,fog:false}));
  const ring=new THREE.Mesh(new THREE.RingGeometry(120,160,48),new THREE.MeshBasicMaterial({color:0x22e4ff,side:THREE.DoubleSide,transparent:true,opacity:.55,fog:false}));ring.rotation.x=1.2;
  planet.add(s,ring);planet.position.set(-500,420,-800);scene.add(planet);}
const clouds=new THREE.Group();{const m=std({color:0xffffff,roughness:1});for(let i=0;i<14;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(rnd(10,18),14,10),m);s.position.set(k*14-28+rnd(-4,4),rnd(-3,5),rnd(-6,6));c.add(s);}
  c.position.set(rnd(-300,800),rnd(130,190),rnd(-300,800));c.userData.v=rnd(2,5);clouds.add(c);}scene.add(clouds);}
function applyLights(){
  const cz=THEME==='cozy';
  hemi.color.setHex(cz?0xfff4e0:0x5a66ff);hemi.groundColor.setHex(cz?0xb9d7a0:0x150828);hemi.intensity=(cz?0.85:1.0)*Math.PI;
  sun.color.setHex(cz?0xfff1d6:0x9aa8ff);sun.intensity=(cz?1.15:0.6)*Math.PI;
  scene.fog.color.setHex(cz?0xd6eeff:0x120a2e);scene.fog.near=cz?240:160;scene.fog.far=cz?760:620;
  stars.visible=planet.visible=!cz;clouds.visible=cz;paintSky();
}

// ---------------- canvas textures ----------------
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;return t;}
// building walls: one tile = 8 m wide × 6 m tall, with one window
const winCozy=canvasTex(128,96,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.fillStyle='#e9dccd';g.fillRect(0,h-8,w,8);
  g.fillStyle='#ffffff';g.fillRect(30,18,68,56);g.fillStyle='#9ccbef';g.fillRect(36,24,56,44);g.fillStyle='#ffffffaa';g.fillRect(40,28,16,36);g.fillStyle='#f6c7a8';g.fillRect(26,72,76,8);});
const winSpace=canvasTex(128,96,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);g.fillStyle='#000000';g.fillRect(36,24,56,44);});
const winGlow=canvasTex(512,384,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const cols=['#ffd36b','#22e4ff','#ff4fd8','#9b7bff','#ffffff'];
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){if(Math.random()<0.35)continue;g.fillStyle=cols[(x*3+y*7)%cols.length];g.globalAlpha=0.55+Math.random()*0.45;g.fillRect(x*128+36,y*96+24,56,44);}g.globalAlpha=1;});
winGlow.repeat.set(0.25,0.25);
function roadTex(kind,mode){return canvasTex(128,128,(g,w,h)=>{const sp=mode==='space',glow=mode==='glow';
  g.fillStyle=glow?'#000':sp?'#2a2b44':'#aca5bf';g.fillRect(0,0,w,h);
  if(!glow&&!sp){for(let i=0;i<220;i++){g.fillStyle=Math.random()<.5?'#a09ab3':'#b8b1ca';g.fillRect(Math.random()*w,Math.random()*h,2,2);}}
  const line=glow?'#22e4ff':sp?'#22e4ff':'#fff7e6',edge=glow?'#ff4fd8':sp?'#ff4fd8':'#ffffff';
  if(kind==='hwy'){g.fillStyle=edge;g.fillRect(0,6,w,4);g.fillRect(0,h-10,w,4);g.fillStyle=line;g.fillRect(0,h/2-3,w,6);g.fillRect(0,h/4-1,w/2,3);g.fillRect(0,3*h/4-1,w/2,3);}
  else if(kind==='road'){g.fillStyle=line;g.fillRect(0,h/2-3,w/2,6);g.fillStyle=edge;g.globalAlpha=.6;g.fillRect(0,4,w,3);g.fillRect(0,h-7,w,3);g.globalAlpha=1;}
});}
const roadMat=TM(std({roughness:.95}),{map:roadTex('road','cozy'),emissiveMap:null,emissive:0x000000,color:0xffffff},{map:roadTex('road','space'),emissiveMap:roadTex('road','glow'),emissive:0xffffff,emissiveIntensity:1,color:0xffffff});
const hwyMat=TM(std({roughness:.95}),{map:roadTex('hwy','cozy'),emissiveMap:null,emissive:0x000000,color:0xffffff},{map:roadTex('hwy','space'),emissiveMap:roadTex('hwy','glow'),emissive:0xffffff,emissiveIntensity:1,color:0xffffff});
const crossMat=TM(std({roughness:.95}),{color:0xaca5bf,emissive:0x000000},{color:0x24253c,emissive:0x000000});
const walkMat=TM(std(),{color:0xe6cfb4,emissive:0x000000},{color:0x1b1a34,emissive:0x0a0a22});
const groundMat=TM(std({roughness:1}),{color:0x95d48a,emissive:0x000000},{color:0x0b0f24,emissive:0x05061a});
const grassMat=TM(std({roughness:1}),{color:0x9be09a,emissive:0x000000},{color:0x0d2a2c,emissive:0x04201f});
const waterMat=TM(std({roughness:.2,metalness:.1}),{color:0x8fd3ff,emissive:0x000000},{color:0x0a1a4a,emissive:0x1a3cff,emissiveIntensity:.35});
const trunkMat=TM(std(),{color:0xc8946a,emissive:0},{color:0x2a1e2e,emissive:0});
const leafMats=[TM(std({roughness:1}),{color:0x7fcf8a,emissive:0},{color:0x103a44,emissive:0x0a8a8a,emissiveIntensity:.35}),TM(std({roughness:1}),{color:0xa6e3a0,emissive:0},{color:0x1a2a50,emissive:0x7a3cff,emissiveIntensity:.3})];
const PAL={cozy:[0xffb3a0,0xffd98a,0xa8d2ff,0xb5e6a4,0xd0b8ff,0xffb0cf],space:[0x4a3f8f,0x5a2f7a,0x2f4f8f,0x6a2f6f,0x2f6070,0x484470]};
const bldMats=PAL.cozy.map((c,i)=>TM(std({roughness:.9}),{color:c,map:winCozy,emissiveMap:null,emissive:0x000000},{color:PAL.space[i],map:winSpace,emissiveMap:winGlow,emissive:0xffffff,emissiveIntensity:1.1}));
const tileTex=(sp)=>canvasTex(128,128,(g,w,h)=>{g.fillStyle=sp?'#1a1838':'#ffd9b8';g.fillRect(0,0,w,h);g.fillStyle=sp?'#231f4a':'#ffc9a0';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);g.strokeStyle=sp?'#ff4fd8':'#ffffff';g.lineWidth=sp?2:4;g.strokeRect(0,0,w,h);});
const plazaMat=TM(std(),{map:tileTex(false),emissiveMap:null,emissive:0,color:0xffffff},{map:tileTex(true),emissiveMap:tileTex(true),emissive:0x6a4aaa,emissiveIntensity:.5,color:0xffffff});
const roofMat=TM(std(),{color:0xf3c7a6,emissive:0},{color:0x15142a,emissive:0});
const neonMats=[new THREE.LineBasicMaterial({color:0x22e4ff}),new THREE.LineBasicMaterial({color:0xff4fd8})];
const neonGroup=new THREE.Group();scene.add(neonGroup);
const railMat=TM(std(),{color:0xffffff,emissive:0},{color:0x22e4ff,emissive:0x22e4ff,emissiveIntensity:.8});
const lampMat=TM(std(),{color:0xfff2c8,emissive:0xfff0c0,emissiveIntensity:.2},{color:0xffffff,emissive:0xff4fd8,emissiveIntensity:2});
const poleMat=TM(std(),{color:0x7d8fb3,emissive:0},{color:0x22243e,emissive:0});

// ---------------- props (cones, boxes, hydrants) ----------------
const props=[];
const propMats={cone:TM(std(),{color:0xff9a4d,emissive:0},{color:0xff7a1a,emissive:0xff5a00,emissiveIntensity:.6}),box:TM(std(),{color:0xd9a872,emissive:0},{color:0x3a2a5a,emissive:0x22e4ff,emissiveIntensity:.15}),hydrant:TM(std(),{color:0xff6f7d,emissive:0},{color:0xff2f6d,emissive:0xff2f6d,emissiveIntensity:.5})};
function addProp(kind,x,z){let m;
  if(kind==='cone'){m=new THREE.Mesh(new THREE.ConeGeometry(.45,1.1,10),propMats.cone);m.userData.oy=.55;}
  else if(kind==='box'){m=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.4,1.4),propMats.box);m.userData.oy=.7;}
  else {m=new THREE.Mesh(new THREE.CylinderGeometry(.35,.42,1.1,10),propMats.hydrant);m.userData.oy=.55;}
  m.position.set(x,m.userData.oy,z);m.castShadow=true;scene.add(m);
  props.push({kind,m,x,y:m.userData.oy,z,vx:0,vy:0,vz:0,sx:0,sz:0,state:0,spray:0});}

// ---------------- city ----------------
const N=8,BL=64,WORLD=N*BL;
const rh=k=>(k===0||k===N)?11:7;           // half road width (the outer ring is the highway)
const solids=[],CELL=32,grid=new Map();
function addSolid(b){solids.push(b);for(let x=Math.floor(b.x0/CELL);x<=Math.floor(b.x1/CELL);x++)for(let z=Math.floor(b.z0/CELL);z<=Math.floor(b.z1/CELL);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}}
let qstamp=0;
function query(x,z,r,out){qstamp++;out.length=0;for(let cx=Math.floor((x-r)/CELL);cx<=Math.floor((x+r)/CELL);cx++)for(let cz=Math.floor((z-r)/CELL);cz<=Math.floor((z+r)/CELL);cz++){const a=grid.get(cx+','+cz);if(!a)continue;for(const b of a)if(b._q!==qstamp){b._q=qstamp;out.push(b);}}return out;}
function insideSolid(x,z){const a=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!a)return null;for(const b of a)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return b;return null;}
function los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/4);for(let i=1;i<n;i++){const t=i/n,b=insideSolid(ax+(bx-ax)*t,az+(bz-az)*t);if(b&&b.h>2)return false;}return true;}

function boxUV(geo,w,h,d){const uv=geo.attributes.uv;for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;let u=uv.getX(i),vv=uv.getY(i);
  if(f===2||f===3){uv.setXY(i,0.02,0.05);continue;} const span=(f<2)?d:w;uv.setXY(i,u*span/8,vv*h/6);}uv.needsUpdate=true;}
const mapBits=[];   // for the minimap: {t:'b'|'park'|'water'|'hide'|'garage', x0,z0,x1,z1}
function building(x0,z0,x1,z1,h,mi){const w=x1-x0,d=z1-z0;const g=new THREE.BoxGeometry(w,h,d);boxUV(g,w,h,d);
  const m=new THREE.Mesh(g,bldMats[mi]);m.position.set((x0+x1)/2,h/2,(z0+z1)/2);m.castShadow=true;m.receiveShadow=true;scene.add(m);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(w-1.4,0.6,d-1.4),roofMat);roof.position.set(m.position.x,h+0.3,m.position.z);scene.add(roof);
  if(Math.random()<.5){const ac=new THREE.Mesh(new THREE.BoxGeometry(3,1.6,3),poleMat);ac.position.set(m.position.x+rnd(-w/4,w/4),h+1.2,m.position.z+rnd(-d/4,d/4));scene.add(ac);}
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(g),neonMats[mi%2]);e.position.copy(m.position);neonGroup.add(e);
  addSolid({x0,z0,x1,z1,h});mapBits.push({t:'b',x0,z0,x1,z1});return m;}
function plane(w,d,mat,x,y,z,rotY){const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);if(rotY)g.rotateY(rotY);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
function roadStrip(x0,z0,x1,z1,mat,alongX){const len=alongX?x1-x0:z1-z0,wid=alongX?z1-z0:x1-x0;const g=new THREE.PlaneGeometry(len,wid);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/16);g.rotateX(-Math.PI/2);if(!alongX)g.rotateY(Math.PI/2);
  const m=new THREE.Mesh(g,mat);m.position.set((x0+x1)/2,0.03,(z0+z1)/2);m.receiveShadow=true;scene.add(m);}
function tree(x,z,s){s=s||1;const t=new THREE.Mesh(new THREE.CylinderGeometry(0.35*s,0.5*s,3*s,8),trunkMat);t.position.set(x,1.5*s,z);t.castShadow=true;scene.add(t);
  const lm=leafMats[Math.random()<.5?0:1];for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.SphereGeometry((1.8-k*0.35)*s,14,10),lm);c.position.set(x+rnd(-.6,.6)*s,(3.6+k*1.3)*s,z+rnd(-.6,.6)*s);c.castShadow=true;scene.add(c);}
  addSolid({x0:x-.7,z0:z-.7,x1:x+.7,z1:z+.7,h:6});}
function sign(text,x,y,z,rotY,col){const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='900 78px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+4);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(12,3),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=rotY;scene.add(m);return m;}

plane(3000,3000,groundMat,WORLD/2,-0.02,WORLD/2);
// roads: every grid line is a road; intersections are plain squares
for(let k=0;k<=N;k++)for(let i=0;i<N;i++){
  const a=i*BL+rh(i),b=(i+1)*BL-rh(i+1),c=k*BL;
  const mat=(k===0||k===N)?hwyMat:roadMat;
  roadStrip(a,c-rh(k),b,c+rh(k),mat,true);   // along x, at z=c
  roadStrip(c-rh(k),a,c+rh(k),b,mat,false);  // along z, at x=c
}
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){plane(rh(i)*2,rh(j)*2,crossMat,i*BL,0.032,j*BL);}
// guard rails round the highway
const RAIL=[[-rh(0)-1.5,-rh(0)-2,WORLD+rh(N)+1.5,-rh(0)-1],[-rh(0)-1.5,WORLD+rh(N)+1,WORLD+rh(N)+1.5,WORLD+rh(N)+2],[-rh(0)-2,-rh(0)-1.5,-rh(0)-1,WORLD+rh(N)+1.5],[WORLD+rh(N)+1,-rh(0)-1.5,WORLD+rh(N)+2,WORLD+rh(N)+1.5]];
for(const [x0,z0,x1,z1] of RAIL){const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,1.2,z1-z0),railMat);m.position.set((x0+x1)/2,0.6,(z0+z1)/2);m.castShadow=true;scene.add(m);addSolid({x0,z0,x1,z1,h:1.2});}
// hills outside the city
{const hm=TM(std({roughness:1}),{color:0x9fd99a,emissive:0},{color:0x120c30,emissive:0x2a0d5a,emissiveIntensity:.4});
 for(let i=0;i<40;i++){const a=i/40*Math.PI*2,r=rnd(380,520);const s=new THREE.Mesh(new THREE.SphereGeometry(rnd(30,70),18,12),hm);s.position.set(WORLD/2+Math.cos(a)*r,-10,WORLD/2+Math.sin(a)*r);s.scale.y=rnd(.5,.9);scene.add(s);}}

const blockKind={};['2,5','3,5'].forEach(k=>blockKind[k]='park');['5,2','2,2'].forEach(k=>blockKind[k]='plaza');blockKind['4,3']='garage';
['0,0','7,0','0,7','7,7'].forEach(k=>blockKind[k]='hide');
const ramps=[],hideouts=[],curbSpots=[];
function blockBounds(i,j){return [i*BL+rh(i),j*BL+rh(j),(i+1)*BL-rh(i+1),(j+1)*BL-rh(j+1)];}
let GARAGE={x:0,z:0,h:0};
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const [bx0,bz0,bx1,bz1]=blockBounds(i,j),kind=blockKind[i+','+j]||'city';
  plane(bx1-bx0,bz1-bz0,walkMat,(bx0+bx1)/2,0.025,(bz0+bz1)/2);
  const lx0=bx0+3,lz0=bz0+3,lx1=bx1-3,lz1=bz1-3,cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;
  // hydrants at two corners, curb spots for bandits on all four sides
  if(kind!=='park'){addProp('hydrant',bx0+1.5,bz0+1.5);addProp('hydrant',bx1-1.5,bz1-1.5);}
  if(kind==='city'){curbSpots.push({x:cx,z:bz0,side:[0,-1]},{x:cx,z:bz1,side:[0,1]},{x:bx0,z:cz,side:[-1,0]},{x:bx1,z:cz,side:[1,0]});}
  if(kind==='park'){
    plane(lx1-lx0,lz1-lz0,grassMat,cx,0.04,cz);mapBits.push({t:'park',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    const pond=new THREE.Mesh(new THREE.CircleGeometry(7,32),waterMat);pond.rotation.x=-Math.PI/2;pond.position.set(cx+8,0.06,cz-6);scene.add(pond);mapBits.push({t:'water',x0:cx+1,z0:cz-13,x1:cx+15,z1:cz+1});
    for(let k=0;k<9;k++){const a=k/9*Math.PI*2;tree(cx+Math.cos(a)*16,cz+Math.sin(a)*16,rnd(.8,1.2));}
    addRamp(cx-8,cz+8,j===5&&i===2?0:Math.PI,9,7,2.2);
  }else if(kind==='plaza'){
    mapBits.push({t:'plaza',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    {const pg=new THREE.PlaneGeometry(lx1-lx0,lz1-lz0);const uv=pg.attributes.uv;for(let q=0;q<uv.count;q++)uv.setXY(q,uv.getX(q)*(lx1-lx0)/8,uv.getY(q)*(lz1-lz0)/8);pg.rotateX(-Math.PI/2);
     const pm=new THREE.Mesh(pg,plazaMat);pm.position.set(cx,0.04,cz);pm.receiveShadow=true;scene.add(pm);}
    addRamp(cx-10,cz,Math.PI/2,10,7,2.6);addRamp(cx+12,cz-10,0,10,7,2.4);addRamp(cx+6,cz+12,Math.PI,9,6,2);
    for(let k=0;k<7;k++)addProp('cone',cx-14+k*4.5,cz-14);for(let k=0;k<5;k++)addProp('box',lx1-2,lz0+3+k*2.2);
    tree(lx0+2,lz0+2,.9);tree(lx1-2,lz1-2,.9);
  }else if(kind==='garage'){
    building(lx0,lz0,lx1,lz0+20,9,2);sign('GARAGE',cx,6.5,lz0+20.05,0,'#ef8a5a');
    const door=new THREE.Mesh(new THREE.BoxGeometry(12,6,0.3),poleMat);door.position.set(cx,3,lz0+20.1);scene.add(door);
    GARAGE={x:cx,z:lz0+27,h:0};mapBits.push({t:'garage',x0:lx0,z0:lz0,x1:lx1,z1:lz0+20});
    addRamp(lx1-6,lz1-6,-Math.PI*0.75,9,6,2);
  }else if(kind==='hide'){
    // the hideout faces the road toward the middle of town
    const fx=i<N/2?1:-1;const hx0=fx>0?lx1-22:lx0,hx1=fx>0?lx1:lx0+22,hz0=cz-10,hz1=cz+10;
    building(hx0,hz0,hx1,hz1,8,4);mapBits.pop();mapBits.push({t:'hide',x0:hx0,z0:hz0,x1:hx1,z1:hz1});
    const face=fx>0?hx1:hx0;sign('HIDEOUT',face+fx*0.06,6.2,cz,fx>0?Math.PI/2:-Math.PI/2,'#3fae6a');
    const door=new THREE.Mesh(new THREE.BoxGeometry(0.3,5,10),poleMat);door.position.set(face+fx*0.2,2.5,cz);scene.add(door);
    const road=fx>0?(i+1)*BL:i*BL;hideouts.push({x:road-fx*3,z:cz,door,face,fx});
    for(let k=0;k<4;k++)addProp('box',(fx>0?lx0+3:lx1-3),lz0+3+k*2.2);
    const ox0=fx>0?lx0:hx1+3,ox1=fx>0?hx0-3:lx1;if(ox1-ox0>6)building(ox0,lz0,ox1,lz0+12,rnd(10,18),(i+j)%6);
    tree(fx>0?lx0+3:lx1-3,lz1-3,1);
  }else{
    // city block: split by an alley (sometimes two), downtown is taller
    const dc=Math.hypot(cx-WORLD/2,cz-WORLD/2),tall=Math.max(0,1-dc/300);
    const splitX=srnd()<.6,splitZ=srnd()<.5,AL=7;
    const xs=splitX?[[lx0,cx-AL/2],[cx+AL/2,lx1]]:[[lx0,lx1]],zs=splitZ?[[lz0,cz-AL/2],[cz+AL/2,lz1]]:[[lz0,lz1]];
    for(const [x0,x1] of xs)for(const [z0,z1] of zs){const h=8+srnd()*12+tall*srnd()*36;building(x0+.5,z0+.5,x1-.5,z1-.5,h,Math.floor(srnd()*6));}
    if(splitX)for(let k=0;k<3;k++)addProp('box',cx+rnd(-1.5,1.5),lz0+6+k*9);
    if(srnd()<.35)for(let k=0;k<4;k++)addProp('cone',bx0+1.5+k*4,bz0+1.2);
  }
}
// street lamps at crossings
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){if((i+j)%2)continue;const x=i*BL+rh(i)+1.2,z=j*BL+rh(j)+1.2;if(x>WORLD||z>WORLD)continue;
  const p=new THREE.Mesh(new THREE.CylinderGeometry(.15,.2,7,6),poleMat);p.position.set(x,3.5,z);scene.add(p);
  const l=new THREE.Mesh(new THREE.SphereGeometry(.55,10,8),lampMat);l.position.set(x,7.1,z);scene.add(l);}

function addRamp(x,z,rot,len,wid,h){
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(len,0);sh.lineTo(len,h);sh.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:wid,bevelEnabled:false});g.translate(-len/2,0,-wid/2);
  // shape x = along, y = up, z = across; turn so "along" points along (sin rot, cos rot)
  g.rotateY(rot-Math.PI/2);
  const m=new THREE.Mesh(g,TM(std(),{color:0xffb38a,emissive:0},{color:0x2a1650,emissive:0xff4fd8,emissiveIntensity:.25}));m.position.set(x,0,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
  const e=new THREE.LineSegments(new THREE.EdgesGeometry(g),neonMats[0]);e.position.copy(m.position);neonGroup.add(e);
  ramps.push({x,z,dx:Math.sin(rot),dz:Math.cos(rot),len,wid,h});mapBits.push({t:'ramp',x0:x-3,z0:z-3,x1:x+3,z1:z+3});
}
function heightAt(x,z){let y=0;for(const r of ramps){const px=x-r.x,pz=z-r.z,al=px*r.dx+pz*r.dz,ac=-px*r.dz+pz*r.dx;
  if(Math.abs(ac)<r.wid/2&&al>-r.len/2&&al<r.len/2){const hh=r.h*(al+r.len/2)/r.len;if(hh>y)y=hh;}}return y;}

// ---------------- particles, skid marks ----------------
const PN=900,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN),pGrav=new Float32Array(PN);
for(let i=0;i<PN;i++)pPos[i*3+1]=-999;
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const parts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.35,vertexColors:true,transparent:true,depthWrite:false}));parts.frustumCulled=false;scene.add(parts);
let pIdx=0;const tmpC=new THREE.Color();
function burst(x,y,z,n,col,spd,up,grav,life){for(let k=0;k<n;k++){const i=pIdx=(pIdx+1)%PN;pPos[i*3]=x;pPos[i*3+1]=y;pPos[i*3+2]=z;
  const a=Math.random()*Math.PI*2,s=Math.random()*spd;pVel[i*3]=Math.cos(a)*s;pVel[i*3+1]=up*(0.4+Math.random());pVel[i*3+2]=Math.sin(a)*s;
  tmpC.setHex(Array.isArray(col)?col[k%col.length]:col);pCol[i*3]=tmpC.r;pCol[i*3+1]=tmpC.g;pCol[i*3+2]=tmpC.b;pLife[i]=life*(0.6+Math.random()*0.6);pGrav[i]=grav;}}
function stepParts(dt){for(let i=0;i<PN;i++){if(pLife[i]<=0)continue;pLife[i]-=dt;if(pLife[i]<=0){pPos[i*3+1]=-999;continue;}
  pVel[i*3+1]-=pGrav[i]*dt;pPos[i*3]+=pVel[i*3]*dt;pPos[i*3+1]+=pVel[i*3+1]*dt;pPos[i*3+2]+=pVel[i*3+2]*dt;if(pPos[i*3+1]<0.05){pPos[i*3+1]=0.05;pVel[i*3+1]*=-.3;pVel[i*3]*=.7;pVel[i*3+2]*=.7;}}
  pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true;}
const SK=700,skidMat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
const skidGeo=new THREE.PlaneGeometry(.42,1.1);skidGeo.rotateX(-Math.PI/2);
const skids=new THREE.InstancedMesh(skidGeo,skidMat,SK);skids.frustumCulled=false;scene.add(skids);
{const m=new THREE.Matrix4().makeTranslation(0,-999,0);for(let i=0;i<SK;i++)skids.setMatrixAt(i,m);}
let skIdx=0;const skM=new THREE.Matrix4(),skQ=new THREE.Quaternion(),skP=new THREE.Vector3(),skS=new THREE.Vector3(1,1,1),UP=new THREE.Vector3(0,1,0);
function skid(x,z,h,y){skP.set(x,(y||0)+0.045,z);skQ.setFromAxisAngle(UP,h);skM.compose(skP,skQ,skS);skids.setMatrixAt(skIdx,skM);skIdx=(skIdx+1)%SK;skids.instanceMatrix.needsUpdate=true;}

// ---------------- car models ----------------
const glassMat=TM(std({roughness:.2,metalness:.3}),{color:0x5b6f9a,emissive:0},{color:0x0a0d22,emissive:0x22e4ff,emissiveIntensity:.15});
const tyreMat=TM(std(),{color:0x4a4458,emissive:0},{color:0x0d0d16,emissive:0});
const hubMat=TM(std(),{color:0xffffff,emissive:0},{color:0x22e4ff,emissive:0x22e4ff,emissiveIntensity:.8});
function makeCar(kind,cozyCol,spaceCol){
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paint=TM(std({roughness:.55}),{color:cozyCol,emissive:0},{color:new THREE.Color(spaceCol).multiplyScalar(.35).getHex(),emissive:spaceCol,emissiveIntensity:.25});
  const B=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;body.add(m);return m;};
  let L=4.4,W=2.1,cabZ=-0.3,cabL=2.2,cabH=0.75,bodyH=0.8,wy=0.45,wr=0.46;
  if(kind==='truck'){L=5.8;W=2.5;bodyH=1.1;wr=0.62;wy=0.62;}
  if(kind==='super'){bodyH=0.62;cabH=0.55;cabL=1.8;}
  if(kind==='muscle'){L=4.8;}
  if(kind==='truck'){B(W,bodyH,L,0,wy+bodyH/2+.1,0,paint);B(W-.1,1.2,1.9,0,wy+bodyH+.7,1.3,paint);B(W-.3,.7,1.7,0,wy+bodyH+.85,1.32,glassMat);
    B(W+.2,.35,.3,0,wy+.45,L/2+.1,tyreMat);B(W,.25,2.6,0,wy+bodyH+.25,-1.4,TM(std(),{color:0x9a8fb3,emissive:0},{color:0x1a1a30,emissive:0}));}
  else{B(W,bodyH,L,0,wy+bodyH/2+.1,0,paint);B(W-.2,cabH,cabL,0,wy+bodyH+cabH/2+.1,cabZ,paint);B(W-.15,cabH*.72,cabL+.06,0,wy+bodyH+cabH/2+.12,cabZ,glassMat);
    if(kind==='super')B(W,.12,.6,0,wy+bodyH+.45,-L/2+.3,paint);
    if(kind==='police'){const lb=new THREE.Group();const r=new THREE.Mesh(new THREE.BoxGeometry(.7,.3,.4),new THREE.MeshStandardMaterial({color:0xff2a3a,emissive:0xff2a3a,emissiveIntensity:2}));
      const b=new THREE.Mesh(new THREE.BoxGeometry(.7,.3,.4),new THREE.MeshStandardMaterial({color:0x2a6bff,emissive:0x2a6bff,emissiveIntensity:2}));r.position.x=-.38;b.position.x=.38;lb.add(r,b);
      lb.position.set(0,wy+bodyH+cabH+.27,cabZ);body.add(lb);g.userData.lights=[r.material,b.material];
      B(W+.02,.32,1.6,0,wy+bodyH*.55+.1,0.2,TM(std(),{color:0x6f8dff,emissive:0},{color:0x1a2a8a,emissive:0x2a6bff,emissiveIntensity:.6}));}
  }
  const hl=new THREE.MeshStandardMaterial({color:0xfff6d0,emissive:0xfff2b0,emissiveIntensity:.8});
  const tl=new THREE.MeshStandardMaterial({color:0xff4a5a,emissive:0xff2a3a,emissiveIntensity:.4});
  [-1,1].forEach(s=>{const a=new THREE.Mesh(new THREE.BoxGeometry(.5,.25,.1),hl);a.position.set(s*(W/2-.4),wy+bodyH*.7,L/2+.02);body.add(a);
    const b=new THREE.Mesh(new THREE.BoxGeometry(.5,.22,.1),tl);b.position.set(s*(W/2-.4),wy+bodyH*.7,-L/2-.02);body.add(b);});
  g.userData.tail=tl;
  const wheels=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{const p=new THREE.Group();const w=new THREE.Mesh(new THREE.CylinderGeometry(wr,wr,.42,14),tyreMat);w.rotation.z=Math.PI/2;
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(wr*.45,wr*.45,.44,8),hubMat);hub.rotation.z=Math.PI/2;const spin=new THREE.Group();spin.add(w,hub);p.add(spin);
    p.position.set(sx*(W/2-.05),wr,sz*(L/2-.85));g.add(p);wheels.push({p,spin,front:sz>0});});
  g.userData.wheels=wheels;
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.28,1.4,10),new THREE.MeshBasicMaterial({color:0x6bd5ff,transparent:true,opacity:.85}));flame.rotation.x=-Math.PI/2;flame.position.set(0,wy+.35,-L/2-.8);flame.visible=false;g.add(flame);g.userData.flame=flame;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  scene.add(g);return g;
}
// raccoon bandit with a loot bag
function makeRaccoon(){const g=new THREE.Group();
  const fur=std({color:0x9b98a8,roughness:1}),light=std({color:0xe9e4ee}),dark=std({color:0x2b2836}),bag=std({color:0xc8925a}),gold=std({color:0xffd35a,emissive:0xffb020,emissiveIntensity:.4});
  const S=(r,m,x,y,z,sx,sy,sz)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);s.position.set(x,y,z);if(sx)s.scale.set(sx,sy,sz);s.castShadow=true;g.add(s);return s;};
  S(.6,fur,0,.85,0,1,1.15,.9);S(.38,light,0,.8,.38,1,1.2,.5);S(.48,fur,0,1.75,0);S(.3,dark,0,1.82,.3,1.5,.45,.6);
  S(.09,light,-.16,1.85,.46);S(.09,light,.16,1.85,.46);S(.045,dark,-.16,1.85,.54);S(.045,dark,.16,1.85,.54);S(.17,light,0,1.62,.42);S(.07,dark,0,1.67,.58);
  [-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.ConeGeometry(.15,.3,8),fur);e.position.set(s*.3,2.18,0);g.add(e);});
  for(let k=0;k<5;k++){const t=new THREE.Mesh(new THREE.CylinderGeometry(.2-k*.02,.22-k*.02,.32,10),k%2?dark:fur);t.position.set(0,.6+k*.22,-.6-k*.18);t.rotation.x=-.7;g.add(t);}
  const b=S(.42,bag,.7,1.0,.1);const coin=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.05,14),gold);coin.rotation.x=Math.PI/2;coin.position.set(.7,1.05,.53);g.add(coin);
  scene.add(g);return g;}
function makeMarker(col){const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.35,8,48),new THREE.MeshBasicMaterial({color:col}));ring.rotation.x=Math.PI/2;ring.position.y=.3;g.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,90,16,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));beam.position.y=45;g.add(beam);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.08;g.add(disc);
  scene.add(g);g.visible=false;return g;}

// ---------------- vehicles ----------------
function newVehicle(o){return Object.assign({x:0,z:0,y:0,vy:0,h:0,vx:0,vz:0,onGround:true,slopeV:0,steer:0,spin:0,stuck:0,rev:0,health:100,mesh:null,wheelRot:0},o);}
let player=null;
function buildPlayer(keepPos){const id=save.sel,c=CARS[id],sp=specOf(id);const old=player;
  player=newVehicle({type:'player',spec:sp,mass:c.mass,r:c.r,health:sp.hp,nitro:sp.nitroCap,mesh:makeCar(c.kind,c.cozy,c.space)});
  if(old){if(keepPos)Object.assign(player,{x:old.x,z:old.z,h:old.h});scene.remove(old.mesh);}
  else Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2});}
const cops=[],traffic=[];
const COPSPEC=()=>({max:28+heat*3.2,acc:22+heat*2.5,grip:8,turn:2.6});
function spawnCop(x,z,mode){const c=newVehicle({type:'cop',x,z,h:Math.random()*6.28,mass:1.2,r:2.1,mode:mode||'search',wp:null,mesh:makeCar('police',0xffffff,0x9aa8ff),sees:false});cops.push(c);return c;}
function removeCop(c){scene.remove(c.mesh);cops.splice(cops.indexOf(c),1);}
const TRAFFIC_COL={cozy:[0xfff0a8,0xc9f0ff,0xffd9f0,0xd8ffd0,0xffe0c0,0xe0d6ff],space:[0xffb020,0x22e4ff,0xff4fd8,0x39ff88,0x9b5bff,0xffffff]};
for(let k=0;k<18;k++){const i=Math.floor(Math.random()*(N+1)),j=Math.floor(Math.random()*N);const ci=k%6;
  const t=newVehicle({type:'traffic',a:[i,j],b:[i,j+1],x:i*BL,z:j*BL+BL/2,h:0,mass:1.1,r:2.1,kx:0,kz:0,stun:0,speed:11,mesh:makeCar(['hatch','sport','muscle'][k%3],TRAFFIC_COL.cozy[ci],TRAFFIC_COL.space[ci])});traffic.push(t);}

// ---------------- input ----------------
const key={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();key[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  audioInit();if(k==='r'&&state==='play')resetCar();if(k==='g'&&state==='play')openGarage();if(k==='m')toggleMute();});
addEventListener('keyup',e=>{key[e.key.toLowerCase()]=false;});
const touch={};
[['tL','left'],['tR','right'],['tGas','gas'],['tBrk','brake'],['tNos','nitro'],['tDrift','drift']].forEach(([id,f])=>{const el=$(id);
  const on=e=>{e.preventDefault();touch[f]=true;el.classList.add('on');audioInit();},off=e=>{e.preventDefault();touch[f]=false;el.classList.remove('on');};
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);});
function playerInput(){return{gas:key['arrowup']||key['w']||touch.gas,brake:key['arrowdown']||key['s']||touch.brake,
  steer:((key['arrowright']||key['d']||touch.right)?1:0)-((key['arrowleft']||key['a']||touch.left)?1:0),drift:key[' ']||touch.drift,nitro:key['shift']||touch.nitro};}

// ---------------- sound (made on the fly) ----------------
let AC=null,master=null,eng=null,siren=null,screech=null,whoosh=null,muted=false;
try{muted=localStorage.getItem('sirenrun.mute')==='1';}catch(e){}
function noiseBuf(){const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
function loopNoise(type,f,q){const s=AC.createBufferSource();s.buffer=noiseBuf();s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start();return{g,fl};}
function audioInit(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=muted?0:0.9;master.connect(AC.destination);
  const o1=AC.createOscillator(),o2=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o1.type='sawtooth';o2.type='square';o2.detune.value=-1200;lp.type='lowpass';lp.frequency.value=700;g.gain.value=0;
  o1.connect(lp);o2.connect(lp);lp.connect(g);g.connect(master);o1.start();o2.start();eng={o1,o2,g,lp};
  const so=AC.createOscillator(),sg=AC.createGain();so.type='triangle';sg.gain.value=0;so.connect(sg);sg.connect(master);so.start();siren={o:so,g:sg};
  screech=loopNoise('bandpass',2200,6);whoosh=loopNoise('lowpass',900,1);}
function tone(f,d,type,vol,when){if(!AC)return;const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.1,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05);}
function crashSnd(v){if(!AC)return;const s=AC.createBufferSource();s.buffer=noiseBuf();const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500+Math.random()*700;f.Q.value=.8;const g=AC.createGain(),t=AC.currentTime;
  g.gain.setValueAtTime(clamp(v,0.05,0.6),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+.4);tone(90,.25,'sine',clamp(v,.05,.4));}
function jingle(notes,type,vol,step){notes.forEach((n,i)=>tone(440*Math.pow(2,n/12),.25,type||'triangle',vol||.12,i*(step||.09)));}
function toggleMute(){muted=!muted;try{localStorage.setItem('sirenrun.mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:.9;$('muteBtn').textContent=muted?'🔇':'🔊';}
$('muteBtn').textContent=muted?'🔇':'🔊';$('muteBtn').onclick=()=>{audioInit();toggleMute();};

// ---------------- game state ----------------
let topDown=false;
let state='title',heat=0,job=null,timeSinceSeen=99,lastSeen={x:0,z:0},bustT=0,shake=0,lookBack=false,msgT=0,spawnT=0,angry=false,clock=0;
const pickMarker=makeMarker(0xffd23a),hideMarker=makeMarker(0x3fdc7a);let crook=null;
// ---- 2026-12-02 Barbara: "green arrow to show where the robber is, and a red arrow and exclamation point over police" ----
// Arrows draw on top of everything (seen through buildings) so they're easy to spot.
function topMat(col,op){return new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op==null?1:op,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});}
function flatArrow(col,len){const sh=new THREE.Shape();const w=.9,hw=2.2,hl=2.6;sh.moveTo(-w,0);sh.lineTo(w,0);sh.lineTo(w,len-hl);sh.lineTo(hw,len-hl);sh.lineTo(0,len);sh.lineTo(-hw,len-hl);sh.lineTo(-w,len-hl);sh.closePath();
  const g=new THREE.Group();const ol=new THREE.Mesh(new THREE.ShapeGeometry(sh),topMat(0xffffff,.95));ol.scale.set(1.25,1.12,1);ol.position.y=-.3;ol.renderOrder=998;
  const m=new THREE.Mesh(new THREE.ShapeGeometry(sh),topMat(col));m.renderOrder=999;m.position.z=.01;g.add(ol,m);g.rotation.x=Math.PI/2;return g;}
function arrowMesh(col,scale){const g=new THREE.Group(),m=topMat(col),o=topMat(0xffffff,.9);
  const head=new THREE.Mesh(new THREE.ConeGeometry(1.4,2.2,4),m);head.rotation.x=Math.PI;head.position.y=1.1;
  const shaft=new THREE.Mesh(new THREE.BoxGeometry(.9,2.4,.9),m);shaft.position.y=3.3;
  const rim=new THREE.Mesh(new THREE.ConeGeometry(1.75,2.75,4),o);rim.rotation.x=Math.PI;rim.position.y=1.15;rim.renderOrder=998;
  head.renderOrder=shaft.renderOrder=999;g.add(rim,head,shaft);g.scale.setScalar(scale||1);g.renderOrder=999;return g;}
function bangSprite(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#ff2338';x.strokeStyle='#fff';x.lineWidth=10;x.beginPath();x.arc(64,64,52,0,7);x.fill();x.stroke();
  x.fillStyle='#fff';x.font='900 92px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('!',64,70);
  const t=new THREE.CanvasTexture(c);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,depthWrite:false}));sp.renderOrder=1000;sp.scale.set(3.2,3.2,1);return sp;}
// big green arrow bobbing over the waiting bandit (and over the hideout once he's in the car)
const goalArrow=arrowMesh(0x2fe36a,1.6);goalArrow.visible=false;scene.add(goalArrow);
// small green arrow above your car that points the way
const guide=new THREE.Group();{const a=flatArrow(0x18e05a,5);a.rotation.x=-0.42;a.position.z=-1.4;a.scale.setScalar(.36);guide.add(a);}guide.visible=false;scene.add(guide);
function copTags(c){if(c.tag)return c.tag;const g=new THREE.Group(),a=arrowMesh(0xff2338,.75),b=bangSprite();a.position.y=0;b.position.y=6.4;g.add(a,b);
  g.position.y=4.2;c.mesh.add(g);c.tag={g,a,b};return c.tag;}
function updateArrows(dt){const P=player;let tx=null,tz=null;
  if(state==='play'&&job){if(!job.picked&&crook&&crook.visible){tx=job.cx;tz=job.cz;}else if(job.picked){tx=job.hide.x;tz=job.hide.z;}}
  if(tx!=null){goalArrow.visible=true;goalArrow.position.set(tx,(job.picked?9:5)+Math.sin(clock*4)*.8,tz);goalArrow.rotation.y+=dt*2;
    const d=Math.hypot(tx-P.x,tz-P.z);guide.visible=d>14;guide.position.set(P.x,P.y+2.7,P.z);guide.rotation.y=Math.atan2(tx-P.x,tz-P.z);
    const s=1+Math.sin(clock*6)*.08;guide.scale.set(s,s,s);}
  else{goalArrow.visible=false;guide.visible=false;}
  for(const c of cops){const t=copTags(c);t.g.rotation.y=-c.mesh.rotation.y;const cd=Math.hypot(c.x-P.x,c.z-P.z);t.g.visible=cd>13;t.g.scale.setScalar(clamp(cd/40,1,4));t.a.position.y=Math.sin(clock*5+c.x)*.4;
    const alert=!!c.sees;t.b.visible=true;const k=alert?(1+Math.abs(Math.sin(clock*10))*.35)*3.6:2.6;t.b.scale.set(k,k,1);}}

const NAMES=['Rocco','Bandit Betty','Sly Sal','Mo Mask','Penny Pockets','Ziggy','Tiny Tess','Lucky Lou'];
function msg(t,secs){const m=$('msg');m.textContent=t;m.classList.add('on');msgT=secs||2.5;}
function newJob(){
  const far=curbSpots.filter(s=>Math.hypot(s.x-player.x,s.z-player.z)>110);const s=far[Math.floor(Math.random()*far.length)]||curbSpots[0];
  const hs=hideouts.filter(h=>Math.hypot(h.x-s.x,h.z-s.z)>220);const hide=hs[Math.floor(Math.random()*hs.length)]||hideouts[0];
  const px=s.x+s.side[0]*-4.5,pz=s.z+s.side[1]*-4.5;  // ring on the lane next to the curb
  job={name:NAMES[Math.floor(Math.random()*NAMES.length)],px,pz,cx:s.x+s.side[0]*1.6,cz:s.z+s.side[1]*1.6,hide,picked:false,loot:0,maxHeat:0};
  if(!crook)crook=makeRaccoon();crook.visible=true;crook.position.set(job.cx,0.03,job.cz);crook.rotation.y=Math.atan2(-s.side[0],-s.side[1]);
  pickMarker.position.set(px,0,pz);pickMarker.visible=true;hideMarker.visible=false;updateJobHud();}
function updateJobHud(){if(!job){$('job').textContent='';return;}
  $('job').textContent=job.picked?`🦝 ${job.name} · loot $${lootNow()} → 🟢 hideout`:`🦝 ${job.name} is waiting — 🟡 yellow light`;}
function lootNow(){if(!job)return 0;return Math.round(job.base*(1+0.35*Math.ceil(job.maxHeat)));}
function pickUp(){job.picked=true;job.base=Math.round(90+Math.hypot(job.hide.x-job.px,job.hide.z-job.pz)*0.7);heat=Math.max(heat,1);job.maxHeat=heat;
  crook.visible=false;pickMarker.visible=false;hideMarker.position.set(job.hide.x,0,job.hide.z);hideMarker.visible=true;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};
  msg(`🦝 ${job.name} hopped in! Lose the cops, then go to the 🟢 hideout`,3.5);jingle([0,4,7,12],'square',.07);
  // two police cars hear about it right away
  for(let k=0;k<2;k++)spawnCopNear(70,120);updateJobHud();}
function deliver(){const pay=lootNow();save.cash+=pay;save.jobs++;save.bestHeat=Math.max(save.bestHeat,Math.ceil(job.maxHeat));persist();
  burst(job.hide.x,2,job.hide.z,80,[0xffd23a,0x3fdc7a,0xff6fb0,0x22e4ff],9,10,14,1.6);jingle([0,4,7,12,16,19,24],'triangle',.12,.07);tone(1568,.5,'sine',.08,.5);
  msg(`💰 Cha-ching! ${job.name} pays you $${pay}`,3);
  if(!crook)crook=makeRaccoon();crook.visible=true;crook.position.set(job.hide.x,0.03,job.hide.z);crook.userData.run={x:job.hide.face-job.hide.fx*1,z:job.hide.z,t:0};
  hideMarker.visible=false;job=null;heat=0;angry=false;player.health=Math.min(player.spec.hp,player.health+player.spec.hp*0.3);updateJobHud();
  setTimeout(()=>{if(state!=='title'&&!job)newJob();},3500);}
function busted(why){if(state!=='play')return;state='busted';const lost=job&&job.picked?lootNow():0;
  if(!job||!job.picked){const fine=Math.min(150,Math.round(save.cash*0.1));save.cash-=fine;persist();$('bText').textContent=(why||'The police stopped you.')+(fine?` You paid a $${fine} fine.`:'');}
  else $('bText').textContent=(why||`The police caught ${job.name}.`)+` The $${lost} loot is gone.`;
  $('bTitle').textContent='🚔 BUSTED!';$('busted').classList.add('on');jingle([7,4,0,-5],'square',.08,.18);}
function afterBust(){$('busted').classList.remove('on');job=null;heat=0;angry=false;bustT=0;hideMarker.visible=false;pickMarker.visible=false;
  while(cops.length)removeCop(cops[0]);Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0,y:0,vy:0,health:player.spec.hp,nitro:player.spec.nitroCap});
  newJob();state='play';}
function resetCar(){const p=player;let best=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.hypot(i*BL-p.x,j*BL-p.z);if(d<bd){bd=d;best=[i,j];}}
  if(insideSolid(p.x,p.z)||bd<60){if(insideSolid(p.x,p.z)){p.x=best[0]*BL;p.z=best[1]*BL;}}p.y=heightAt(p.x,p.z);p.vy=0;p.vx=p.vz=0;p.onGround=true;msg('🔄 Back on the road',1.2);}
function nearestNode(x,z){return[clamp(Math.round(x/BL),0,N),clamp(Math.round(z/BL),0,N)];}
function spawnCopNear(dmin,dmax){const opts=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=i*BL,z=j*BL,d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  if(!opts.length)return null;const [x,z]=opts[Math.floor(Math.random()*opts.length)];const c=spawnCop(x,z,'search');c.h=Math.atan2(player.x-x,player.z-z);return c;}

// ---------------- driving physics ----------------
const near=[];
function stepCar(c,inp,s,dt){
  const fx=Math.sin(c.h),fz=Math.cos(c.h);
  let vf=c.vx*fx+c.vz*fz,vl=-c.vx*fz+c.vz*fx;
  const nitroOn=c.type==='player'&&inp.nitro&&c.nitro>0.05&&inp.gas;c.nitroOn=nitroOn;
  if(c.onGround){
    const maxS=s.max*(nitroOn?1.32:1);
    if(inp.gas&&vf<maxS)vf+=s.acc*(nitroOn?1.7:1)*dt*(1-Math.max(0,vf)/maxS*0.55);
    if(inp.brake){if(vf>1)vf-=s.acc*2.3*dt;else if(vf>-13)vf-=s.acc*.7*dt;}
    if(!inp.gas&&!inp.brake)vf*=1-.55*dt;
    if(vf>maxS)vf-=(vf-maxS)*1.5*dt;
    const g=inp.drift?s.grip*.16:s.grip;vl*=Math.exp(-g*dt);
    if(inp.drift)vf*=1-.35*dt;
    const sf=clamp(vf/6,-1,1),hi=1/(1+Math.abs(vf)/55);
    c.steer+=(inp.steer-c.steer)*Math.min(1,dt*10);
    c.h-=c.steer*s.turn*sf*hi*dt*(inp.drift?1.45:1);
  }else{c.h-=inp.steer*0.6*dt;vf*=1-.05*dt;}
  c.vx=fx*vf-fz*vl;c.vz=fz*vf+fx*vl;c.vf=vf;c.vl=vl;
  const px=c.x,pz=c.z;c.x+=c.vx*dt;c.z+=c.vz*dt;
  const gy=heightAt(c.x,c.z);
  if(c.onGround){
    if(gy>c.y+0.9){c.x=px;c.z=pz;c.vx*=-.3;c.vz*=-.3;}               // ran into the tall end of a ramp
    else if(gy<c.y-0.15){c.onGround=false;c.vy=Math.max(0,c.slopeV)*1.15;}   // off the top of a ramp: fly!
    else{c.slopeV=(gy-c.y)/dt;c.y=gy;}
  }else{c.vy-=30*dt;c.y+=c.vy*dt;if(c.y<=gy){const imp=-c.vy;c.y=gy;c.vy=0;c.onGround=true;c.slopeV=0;if(c.type==='player'&&imp>7){shake=Math.max(shake,clamp(imp/30,0,.6));crashSnd(imp/60);burst(c.x,.3,c.z,12,0xd9cbb5,4,2,8,.6);}}}
  // walls
  let hit=0,hx=0,hz=0;
  for(const b of query(c.x,c.z,c.r+1,near)){if(c.y>b.h-.2)continue;const qx=clamp(c.x,b.x0,b.x1),qz=clamp(c.z,b.z0,b.z1);let dx=c.x-qx,dz=c.z-qz,d=Math.hypot(dx,dz);
    if(d>=c.r)continue;
    if(d<1e-4){const l=c.x-b.x0,r=b.x1-c.x,t=c.z-b.z0,bt=b.z1-c.z,m=Math.min(l,r,t,bt);dx=m===l?-1:m===r?1:0;dz=m===t?-1:m===bt?1:0;d=0;c.x+=dx*(m+c.r);c.z+=dz*(m+c.r);}
    else{dx/=d;dz/=d;c.x+=dx*(c.r-d);c.z+=dz*(c.r-d);}
    const vn=c.vx*dx+c.vz*dz;if(vn<0){c.vx-=1.35*vn*dx;c.vz-=1.35*vn*dz;c.vx*=.9;c.vz*=.9;if(-vn>hit){hit=-vn;hx=qx;hz=qz;}}}
  // stay in the world
  c.x=clamp(c.x,-40,WORLD+40);c.z=clamp(c.z,-40,WORLD+40);
  return {hit,hx,hz};
}

// ---------------- AI ----------------
function routeTo(c,tx,tz,direct){
  if(direct){c.wp=null;return[tx,tz];}
  if(!c.wp)c.wp=nearestNode(c.x,c.z);
  let [wi,wj]=c.wp;
  if(Math.hypot(wi*BL-c.x,wj*BL-c.z)<10){const [ti,tj]=nearestNode(tx,tz);const di=ti-wi,dj=tj-wj;
    if(!di&&!dj)return[tx,tz];
    if(Math.abs(di)>=Math.abs(dj)&&di)wi+=Math.sign(di);else if(dj)wj+=Math.sign(dj);else wi+=Math.sign(di);c.wp=[wi,wj];}
  return[c.wp[0]*BL,c.wp[1]*BL];}
function wander(c){if(!c.wp||Math.hypot(c.wp[0]*BL-c.x,c.wp[1]*BL-c.z)<10){const [i,j]=c.wp||nearestNode(c.x,c.z);const opts=[[i+1,j],[i-1,j],[i,j+1],[i,j-1]].filter(([a,b])=>a>=0&&b>=0&&a<=N&&b<=N);c.wp=opts[Math.floor(Math.random()*opts.length)];}
  return[c.wp[0]*BL,c.wp[1]*BL];}
function aiDrive(c,tx,tz,dt,urgent){
  const dx=tx-c.x,dz=tz-c.z,want=Math.atan2(dx,dz),a=wrap(want-c.h),sp=Math.hypot(c.vx,c.vz);
  const inp={gas:true,brake:false,steer:clamp(-a*2.4,-1,1),drift:false};
  if(Math.abs(a)>1.1&&sp>14)inp.brake=true;
  if(Math.abs(a)>.7&&sp>20&&urgent)inp.drift=true;
  if(!urgent&&sp>20)inp.gas=false;
  // unstick: if we are not moving although we try, back up for a moment
  if(c.rev>0){c.rev-=dt;inp.gas=false;inp.brake=true;inp.steer=-inp.steer;}
  else if(sp<2&&c.onGround){c.stuck+=dt;if(c.stuck>1.2){c.rev=1.1;c.stuck=0;}}else c.stuck=0;
  return inp;}

// ---------------- collisions between cars ----------------
function carHit(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),R=a.r+b.r;if(d>=R||d<1e-4||Math.abs(a.y-b.y)>1.6)return;
  const nx=dx/d,nz=dz/d,ov=R-d,ma=a.mass,mb=b.mass,im=1/ma+1/mb;
  a.x-=nx*ov*(1/ma)/im;a.z-=nz*ov*(1/ma)/im;b.x+=nx*ov*(1/mb)/im;b.z+=nz*ov*(1/mb)/im;
  const avx=a.vx+(a.kx||0),avz=a.vz+(a.kz||0),bvx=b.vx+(b.kx||0),bvz=b.vz+(b.kz||0);const vr=(bvx-avx)*nx+(bvz-avz)*nz;if(vr>=0)return;
  const j=-(1.25)*vr/im;
  if(a.type==='traffic'){a.kx-=j/ma*nx;a.kz-=j/ma*nz;a.stun=Math.max(a.stun,1.2);}else{a.vx-=j/ma*nx;a.vz-=j/ma*nz;}
  if(b.type==='traffic'){b.kx+=j/mb*nx;b.kz+=j/mb*nz;b.stun=Math.max(b.stun,1.2);}else{b.vx+=j/mb*nx;b.vz+=j/mb*nz;}
  const imp=-vr,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
  if(imp>4)burst(mx,1,mz,Math.min(30,imp|0),[0xffd35a,0xff8a3a,0xffffff],6,4,14,.5);
  for(const [me,other] of [[a,b],[b,a]]){
    if(me.type==='player'){if(imp>5){me.health-=(imp-5)*0.6*me.spec.armour*(other.type==='cop'?1.2:1);shake=Math.max(shake,clamp(imp/35,0,.7));crashSnd(imp/45);}
      if(other.type==='cop'){if(imp>6)heat+=0.18;angry=true;timeSinceSeen=0;if(me.mass>=2&&imp>9){other.spin=2.6;msg('💪 Shoved!',1);}else if(imp>24){other.spin=1.6;}}
      if(other.type==='traffic'&&job&&job.picked&&imp>8)heat+=0.05;}
  }}

// ---------------- props ----------------
function stepProps(dt){
  const movers=[player,...cops,...traffic];
  for(const p of props){
    if(p.state===0){for(const c of movers){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz<(c.r+.6)*(c.r+.6)){const vx=c.vx+(c.kx||0),vz=c.vz+(c.kz||0),sp=Math.hypot(vx,vz);
        if(sp>3&&c.y<1.5){p.state=1;p.vx=vx*1.15+rnd(-2,2);p.vz=vz*1.15+rnd(-2,2);p.vy=4+sp*.25;p.sx=rnd(-8,8);p.sz=rnd(-8,8);
          if(c.type==='player'){tone(p.kind==='box'?180:p.kind==='cone'?520:300,.12,'square',.05);c.vx*=.97;c.vz*=.97;}
          if(p.kind==='hydrant')p.spray=5;}}}}
    if(p.state===1){p.vy-=25*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.m.rotation.x+=p.sx*dt;p.m.rotation.z+=p.sz*dt;
      if(p.y<p.m.userData.oy*.6){p.y=p.m.userData.oy*.6;p.vy*=-.35;p.vx*=.6;p.vz*=.6;p.sx*=.5;p.sz*=.5;if(Math.abs(p.vy)<1&&Math.hypot(p.vx,p.vz)<1){p.state=2;p.m.rotation.x=Math.PI/2*(Math.random()<.5?1:-1);p.m.rotation.z=0;}}
      p.m.position.set(p.x,p.y,p.z);}
    if(p.spray>0){p.spray-=dt;burst(p.m.position.x,.8,p.m.position.z,2,[0x8fd3ff,0xffffff],1.5,9,18,.9);}
  }}

// ---------------- main update ----------------
function update(dt){
  clock+=dt;const inp=playerInput();lookBack=!!key['b'];
  const P=player,s=P.spec;
  if(P.nitroOn)P.nitro=Math.max(0,P.nitro-dt);else P.nitro=Math.min(s.nitroCap,P.nitro+s.nitroRegen*dt);
  const r=stepCar(P,inp,s,dt);
  if(r.hit>6){const dmg=(r.hit-6)*0.35*s.armour;P.health-=dmg;shake=Math.max(shake,clamp(r.hit/40,0,.6));crashSnd(r.hit/50);burst(r.hx,1,r.hz,Math.min(26,r.hit|0),[0xffd35a,0xff8a3a,0xffffff],5,4,14,.5);
    if(job&&job.picked)heat+=0.02;}
  // skid marks
  if(P.onGround&&(Math.abs(P.vl)>4.5||(inp.brake&&P.vf>12))){const fx=Math.sin(P.h),fz=Math.cos(P.h);for(const sx of [-.95,.95])skid(P.x-fx*1.4-fz*sx,P.z-fz*1.4+fx*sx,P.h,P.y);
    if(Math.random()<.3)burst(P.x-fx*2,.3,P.z-fz*2,1,THEME==='cozy'?0xffffff:0x9b7bff,1,1.5,-.5,.7);}
  // police
  const cs=COPSPEC();let seenNow=false;
  for(const c of [...cops]){
    if(c.spin>0){c.spin-=dt;c.h+=dt*7*Math.min(1,c.spin);stepCar(c,{gas:false,brake:true,steer:0},cs,dt);continue;}
    const d=Math.hypot(P.x-c.x,P.z-c.z);
    const chasing=(job&&job.picked)||angry;
    c.sees=chasing&&d<150&&los(c.x,c.z,P.x,P.z);
    if(c.sees){seenNow=true;c.mode='chase';}
    let tgt;
    if(c.sees){const lead=d<25?0.35:0.15;tgt=routeTo(c,P.x+P.vx*lead,P.z+P.vz*lead,true);}
    else if(chasing&&c.mode!=='wander'){tgt=routeTo(c,lastSeen.x,lastSeen.z,false);if(Math.hypot(lastSeen.x-c.x,lastSeen.z-c.z)<14)c.mode='wander';}
    else tgt=wander(c);
    const ri=stepCar(c,aiDrive(c,tgt[0],tgt[1],dt,c.sees||chasing),c.mode==='wander'&&!chasing?{max:16,acc:14,grip:8,turn:2.4}:cs,dt);
    if(ri.hit>22&&c.sees)c.spin=1.2;
  }
  if(seenNow){timeSinceSeen=0;lastSeen={x:P.x,z:P.z};}else timeSinceSeen+=dt;
  // heat
  if(job&&job.picked){heat=Math.min(5,heat+dt/32);if(timeSinceSeen>5)heat=Math.max(1,heat-dt*.14);job.maxHeat=Math.max(job.maxHeat,heat);}
  else if(angry){if(timeSinceSeen>8){angry=false;heat=0;msg('😮‍💨 They gave up',1.5);}}
  // how many police cars are out
  const want=job&&job.picked?Math.min(6,1+Math.floor(heat)):angry?2:2;
  spawnT-=dt;
  if(cops.length<want&&spawnT<=0){const c=spawnCopNear(job&&job.picked?80:120,job&&job.picked?170:260);if(c){c.mode=(job&&job.picked)||angry?'search':'wander';}spawnT=job&&job.picked?3.5:6;}
  for(const c of [...cops]){const d=Math.hypot(P.x-c.x,P.z-c.z);if((cops.length>want&&d>200&&!c.sees)||d>420)removeCop(c);}
  // traffic
  for(const t of traffic){
    if(t.stun>0)t.stun-=dt;
    const [bi,bj]=t.b,[ai,aj]=t.a;let dx=bi-ai,dz=bj-aj;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const tx=bi*BL-dz*3.8,tz=bj*BL+dx*3.8;
    if(Math.hypot(tx-t.x,tz-t.z)<5){const opts=[[bi+1,bj],[bi-1,bj],[bi,bj+1],[bi,bj-1]].filter(([a,b])=>a>=0&&b>=0&&a<=N&&b<=N&&!(a===ai&&b===aj));t.a=t.b;t.b=opts[Math.floor(Math.random()*opts.length)];}
    let sp=t.speed;
    if(t.stun>0)sp=0;else{const fx=Math.sin(t.h),fz=Math.cos(t.h);for(const o of [P,...cops,...traffic]){if(o===t)continue;const ox=o.x-t.x,oz=o.z-t.z,ahead=ox*fx+oz*fz,side=Math.abs(-ox*fz+oz*fx);if(ahead>0&&ahead<9&&side<2.6){sp=0;break;}}}
    const want=Math.atan2(tx-t.x,tz-t.z);t.h+=clamp(wrap(want-t.h),-2.4*dt,2.4*dt);
    t.cur=(t.cur||0)+(sp-(t.cur||0))*Math.min(1,dt*2);
    t.vx=Math.sin(t.h)*t.cur;t.vz=Math.cos(t.h)*t.cur;
    t.x+=(t.vx+t.kx)*dt;t.z+=(t.vz+t.kz)*dt;const k=Math.exp(-2.2*dt);t.kx*=k;t.kz*=k;
    t.y=heightAt(t.x,t.z);
    for(const b of query(t.x,t.z,t.r+1,near)){const qx=clamp(t.x,b.x0,b.x1),qz=clamp(t.z,b.z0,b.z1),ddx=t.x-qx,ddz=t.z-qz,d=Math.hypot(ddx,ddz);if(d<t.r&&d>1e-4){t.x+=ddx/d*(t.r-d);t.z+=ddz/d*(t.r-d);}}
  }
  // car vs car
  const all=[P,...cops,...traffic];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)carHit(all[i],all[j]);
  stepProps(dt);
  // busted: a police car right next to you while you are nearly stopped
  let close=false;for(const c of cops)if(c.spin<=0&&Math.hypot(c.x-P.x,c.z-P.z)<7.5&&((job&&job.picked)||angry))close=true;
  const spd=Math.hypot(P.vx,P.vz);
  if(close&&spd<4)bustT+=dt;else bustT=Math.max(0,bustT-dt*.8);
  if(bustT>2.6)busted();
  if(P.health<=0){P.health=0;busted(job&&job.picked?`Your car broke down and the police caught ${job.name}.`:'Your car broke down.');}
  // pick up / deliver
  if(job&&!job.picked&&Math.hypot(P.x-job.px,P.z-job.pz)<6.5){if(spd<14)pickUp();else if(msgT<.5)msg('🐢 Slow down so they can hop in!',1);}
  if(job&&job.picked&&Math.hypot(P.x-job.hide.x,P.z-job.hide.z)<7){let watched=timeSinceSeen<2.5;for(const c of cops)if(Math.hypot(c.x-P.x,c.z-P.z)<35&&c.spin<=0)watched=true;
    if(watched){if(msgT<.5)msg('👀 The police are watching — lose them first!',1.2);}else deliver();}
}

// ---------------- drawing ----------------
const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();let camInit=false,fov=62;
function placeCar(c,dt){const m=c.mesh;m.position.set(c.x,c.y,c.z);
  const roll=clamp(-(c.vl||0)*0.012,-.12,.12),pitch=c.onGround?0:clamp(-c.vy*0.02,-.35,.35);m.rotation.set(0,c.h,0);m.rotation.order='YXZ';m.rotation.x=pitch;m.rotation.z=roll;
  const vf=c.vf!==undefined?c.vf:(c.cur||0);c.wheelRot=(c.wheelRot||0)+vf*dt/.46;
  for(const w of m.userData.wheels){w.spin.rotation.x=c.wheelRot;if(w.front)w.p.rotation.y=-(c.steer||0)*.45;}
  if(m.userData.flame){m.userData.flame.visible=!!c.nitroOn;if(c.nitroOn)m.userData.flame.scale.set(1,1+Math.random()*.6,1);}
  if(m.userData.tail)m.userData.tail.emissiveIntensity=(c.type==='player'&&playerInput().brake)?2:.4;
  if(m.userData.lights){const on=Math.floor(clock*7)%2;m.userData.lights[0].emissiveIntensity=on?3:.2;m.userData.lights[1].emissiveIntensity=on?.2:3;}}
function drawHud(){
  const P=player;$('cash').textContent='$'+save.cash.toLocaleString();
  const hs=Math.ceil(heat-0.001);let st='';for(let i=0;i<5;i++)st+=i<hs?'<b>★</b>':'☆';$('stars').innerHTML=st;$('stars').classList.toggle('flash',timeSinceSeen<1&&hs>0);
  $('speed').innerHTML=Math.round(Math.hypot(P.vx,P.vz)*3.6)+' <small>km/h</small>';
  $('hp').firstChild.style.width=clamp(P.health/P.spec.hp*100,0,100)+'%';$('nos').firstChild.style.width=clamp(P.nitro/P.spec.nitroCap*100,0,100)+'%';
  const b=$('bust');if(bustT>0.15){b.style.display='block';b.textContent='🚔 Getting caught… '+Math.round(bustT/2.6*100)+'%  — drive!';}else b.style.display='none';
  if(job&&job.picked)updateJobHud();}
// minimap: the town turns with you, your way is up
const mapC=$('map'),mctx=mapC.getContext('2d');let mapBase=null;const MS=0.6,MM=60;
function buildMapBase(){const cz=THEME==='cozy';const c=document.createElement('canvas');c.width=c.height=Math.ceil((WORLD+MM*2)*MS);const g=c.getContext('2d');
  g.fillStyle=cz?'#bfe6b4':'#0b0f24';g.fillRect(0,0,c.width,c.height);
  g.fillStyle=cz?'#f2e6d6':'#25263f';for(let i=0;i<N;i++)for(let j=0;j<N;j++){const [x0,z0,x1,z1]=blockBounds(i,j);g.fillRect((x0+MM)*MS,(z0+MM)*MS,(x1-x0)*MS,(z1-z0)*MS);}
  g.fillStyle=cz?'#9d97ad':'#4b4f7a';for(let k=0;k<=N;k++){g.fillRect((k*BL-rh(k)+MM)*MS,(-11+MM)*MS,rh(k)*2*MS,(WORLD+22)*MS);g.fillRect((-11+MM)*MS,(k*BL-rh(k)+MM)*MS,(WORLD+22)*MS,rh(k)*2*MS);}
  const col={b:cz?'#f3b9a4':'#7a3cff',park:cz?'#8fd58a':'#0f5a4a',water:cz?'#8fd3ff':'#1a3cff',plaza:cz?'#e8d3c0':'#2f2a55',hide:'#3fdc7a',garage:'#ef8a5a',ramp:cz?'#ff9a6a':'#ff4fd8'};
  for(const b of mapBits){g.fillStyle=col[b.t];g.fillRect((b.x0+MM)*MS,(b.z0+MM)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS);}
  mapBase=c;}
function drawMap(){const P=player,W=mapC.width,R=W/2,k=W/2/150;const ch=Math.cos(P.h),sh=Math.sin(P.h);
  mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,W,W);mctx.save();mctx.beginPath();mctx.arc(R,R,R,0,Math.PI*2);mctx.clip();
  const a=-k*ch/MS,c=k*sh/MS,e=R+k*(ch*(MM+P.x)-sh*(MM+P.z)),b=-k*sh/MS,d=-k*ch/MS,f=R+k*(sh*(MM+P.x)+ch*(MM+P.z));
  mctx.setTransform(a,b,c,d,e,f);mctx.drawImage(mapBase,0,0);mctx.setTransform(1,0,0,1,0,0);
  const to=(x,z,edge)=>{const dx=x-P.x,dz=z-P.z;let u=-dx*ch+dz*sh,v=-(dx*sh+dz*ch);u*=k;v*=k;const l=Math.hypot(u,v);if(edge&&l>R-10){u*=(R-10)/l;v*=(R-10)/l;}return[R+u,R+v];};
  const dot=(x,z,col,r,edge,ring)=>{const [u,v]=to(x,z,edge);mctx.fillStyle=col;mctx.beginPath();mctx.arc(u,v,r,0,7);mctx.fill();if(ring){mctx.strokeStyle='#fff';mctx.lineWidth=2;mctx.stroke();}};
  for(const t of traffic)dot(t.x,t.z,THEME==='cozy'?'#9a8fb3':'#5a5f99',3);
  if(job&&!job.picked)dot(job.px,job.pz,'#ffd23a',8,true,true);
  if(job&&job.picked)dot(job.hide.x,job.hide.z,'#3fdc7a',9,true,true);
  const fl=Math.floor(clock*6)%2;for(const c of cops)dot(c.x,c.z,c.sees?(fl?'#ff2a3a':'#2a6bff'):'#ff8a9a',6,true,true);
  mctx.fillStyle=THEME==='cozy'?'#22325e':'#ffffff';mctx.beginPath();mctx.moveTo(R,R-10);mctx.lineTo(R+7,R+8);mctx.lineTo(R,R+4);mctx.lineTo(R-7,R+8);mctx.closePath();mctx.fill();
  mctx.restore();}
function drawFrame(dt){
  const P=player;
  for(const c of [P,...cops,...traffic])placeCar(c,dt);
  updateArrows(dt);
  pickMarker.rotation.y+=dt;hideMarker.rotation.y-=dt;const pul=1+Math.sin(clock*4)*.05;pickMarker.scale.set(pul,1,pul);hideMarker.scale.set(pul,1,pul);
  if(crook&&crook.visible){crook.position.y=0.03+Math.abs(Math.sin(clock*5))*.25;crook.rotation.z=Math.sin(clock*5)*.08;
    const rr=crook.userData.run;if(rr){rr.t+=dt;crook.position.x+=(rr.x-crook.position.x)*dt*2;crook.position.z+=(rr.z-crook.position.z)*dt*2;crook.rotation.y=Math.atan2(rr.x-crook.position.x,rr.z-crook.position.z);if(rr.t>1.6){crook.visible=false;crook.userData.run=null;}}}
  for(const c of clouds.children){c.position.x+=c.userData.v*dt;if(c.position.x>900)c.position.x=-400;}
  // smoke when the car is hurt
  if(P.health<P.spec.hp*.3&&Math.random()<.4)burst(P.x+Math.sin(P.h)*1.6,1.4,P.z+Math.cos(P.h)*1.6,1,[0x777777,0x999999],.8,3,-1,1.2);
  stepParts(dt);
  // camera
  if(state==='title'){const a=clock*.08;camera.position.set(WORLD/2+Math.cos(a)*260,150,WORLD/2+Math.sin(a)*260);camera.lookAt(WORLD/2,0,WORLD/2);camInit=false;}
  else if(topDown){camera.position.set(P.x,90,P.z+1);camera.lookAt(P.x,0,P.z);}
  else{const fx=Math.sin(P.h),fz=Math.cos(P.h),sp=Math.hypot(P.vx,P.vz);
    const tall=camera.aspect<1?1.55:1,dist=(8.5+sp*.07)*tall,hgt=(3.8+sp*.02)*(tall>1?1.4:1);
    const want=lookBack?new THREE.Vector3(P.x+fx*7,P.y+3.2,P.z+fz*7):new THREE.Vector3(P.x-fx*dist,P.y+hgt,P.z-fz*dist);
    const look=lookBack?new THREE.Vector3(P.x-fx*10,P.y+1,P.z-fz*10):new THREE.Vector3(P.x+fx*5,P.y+1.3,P.z+fz*5);
    if(!camInit){camPos.copy(want);camLook.copy(look);camInit=true;}
    const kk=1-Math.exp(-(lookBack?20:6)*dt);camPos.lerp(want,kk);camLook.lerp(look,1-Math.exp(-10*dt));
    // keep the camera out of buildings
    const hitB=insideSolid(camPos.x,camPos.z);if(hitB&&camPos.y<hitB.h){camPos.x+=(P.x-camPos.x)*.35;camPos.z+=(P.z-camPos.z)*.35;}
    camera.position.copy(camPos);if(shake>0){camera.position.x+=rnd(-1,1)*shake;camera.position.y+=rnd(-1,1)*shake;camera.position.z+=rnd(-1,1)*shake;shake=Math.max(0,shake-dt*1.6);}
    camera.lookAt(camLook);
    const tf=62+sp*.28+(P.nitroOn?10:0);fov+=(tf-fov)*Math.min(1,dt*3);camera.fov=fov;camera.updateProjectionMatrix();}
  sun.position.set(P.x+60,110,P.z+40);sun.target.position.set(P.x,0,P.z);
  // sounds
  if(AC){const sp=Math.abs(P.vf||0);const gear=Math.floor(sp/13),inG=(sp%13)/13;
    const f=state==='play'?55+inG*70+gear*16+(playerInput().gas?10:0):40;eng.o1.frequency.setTargetAtTime(f,AC.currentTime,.05);eng.o2.frequency.setTargetAtTime(f,AC.currentTime,.05);
    eng.g.gain.setTargetAtTime(state==='play'?.05+Math.min(.05,sp/600):0,AC.currentTime,.1);eng.lp.frequency.setTargetAtTime(500+sp*25,AC.currentTime,.1);
    let nd=1e9,nc=null;for(const c of cops){const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<nd){nd=d;nc=c;}}
    const chasing=state==='play'&&((job&&job.picked)||angry)&&nc;
    if(chasing){const dx=P.x-nc.x,dz=P.z-nc.z,l=Math.hypot(dx,dz)||1;const vr=((nc.vx-P.vx)*dx+(nc.vz-P.vz)*dz)/l;const dop=1+clamp(vr/90,-.25,.25);
      const fast=heat>=3;const base=fast?(Math.floor(clock*4)%2?1300:850):900+350*Math.sin(clock*Math.PI*0.7);
      siren.o.frequency.setTargetAtTime(base*dop,AC.currentTime,.03);siren.g.gain.setTargetAtTime(.06*clamp(1-nd/170,0,1),AC.currentTime,.1);}
    else siren.g.gain.setTargetAtTime(0,AC.currentTime,.2);
    screech.g.gain.setTargetAtTime(state==='play'&&P.onGround&&Math.abs(P.vl||0)>5?Math.min(.08,(Math.abs(P.vl)-5)*.01):0,AC.currentTime,.05);
    whoosh.g.gain.setTargetAtTime(P.nitroOn&&state==='play'?.12:0,AC.currentTime,.08);}
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').classList.remove('on');}
  drawHud();drawMap();
  renderer.render(scene,camera);
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);let dt=Math.min(.05,(now-last)/1000);last=now;if(!(dt>0))dt=.016;
  if(state==='play'){const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)update(dt/n);}else clock+=dt;
  drawFrame(dt);}

// ---------------- garage ----------------
function openGarage(){if(job&&job.picked){msg('🦝 Drop the bandit at the hideout first!',1.6);return;}if(state==='play'||state==='title'||state==='busted'){$('busted').classList.remove('on');$('title').classList.remove('on');}
  state='garage';renderGarage();$('garage').classList.add('on');}
function renderGarage(){$('gCash').textContent='💰 $'+save.cash.toLocaleString()+' · '+save.jobs+' bandits delivered';
  const max={max:60,acc:36,grip:10,hp:240};
  $('gCars').innerHTML=Object.entries(CARS).map(([id,c])=>{const own=save.owned[id],sel=save.sel===id;const col='#'+c[THEME].toString(16).padStart(6,'0');
    const st=(n,v,m)=>`<div class="stat"><span>${n}</span><i><u style="width:${Math.round(v/m*100)}%"></u></i></div>`;
    return `<div class="car ${sel?'sel':''} ${own?'':'locked'}" data-id="${id}"><div class="sw" style="background:${col}"></div><b>${c.name}${sel?' ✓':''}</b><small>${c.desc}</small>
      ${st('Speed',c.max,max.max)}${st('Grip',c.grip,max.grip)}${st('Tough',c.hp,max.hp)}<div style="margin-top:5px;font-weight:800">${own?(sel?'Driving':'Owned — tap to drive'):'🔒 $'+c.price.toLocaleString()}</div></div>`;}).join('');
  [...document.querySelectorAll('#gCars .car')].forEach(el=>el.onclick=()=>{const id=el.dataset.id,c=CARS[id];
    if(save.owned[id]){save.sel=id;}else if(save.cash>=c.price){save.cash-=c.price;save.owned[id]=true;save.sel=id;jingle([0,4,7,12],'triangle',.1);}else{msg(`Need $${(c.price-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);}
    persist();buildPlayer(true);renderGarage();});
  const u=ups(save.sel);$('gUpsTitle').textContent='Upgrades for '+CARS[save.sel].name;
  $('gUps').innerHTML=Object.entries(UPS).map(([k,[ic,nm]])=>{const lv=u[k],cost=lv<3?UP_COST[lv]*(1+Object.keys(CARS).indexOf(save.sel)*.25):0;
    return `<div class="up"><b>${ic} ${nm}</b> <span class="pips">${'●'.repeat(lv)}${'○'.repeat(3-lv)}</span><br><button data-k="${k}" ${lv>=3?'disabled':''}>${lv>=3?'Maxed':'Upgrade $'+Math.round(cost).toLocaleString()}</button></div>`;}).join('');
  [...document.querySelectorAll('#gUps button')].forEach(b=>b.onclick=()=>{const k=b.dataset.k,lv=u[k];if(lv>=3)return;const cost=Math.round(UP_COST[lv]*(1+Object.keys(CARS).indexOf(save.sel)*.25));
    if(save.cash<cost){msg(`Need $${(cost-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=cost;u[k]++;persist();buildPlayer(true);jingle([0,7,12],'triangle',.1);renderGarage();});}
function closeGarage(){$('garage').classList.remove('on');player.health=player.spec.hp;player.nitro=player.spec.nitroCap;
  if(!job){Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0});newJob();}state='play';camInit=false;}

// ---------------- buttons, theme ----------------
function paintThemeBtn(){const b=$('themeBtn');b.textContent=THEME==='cozy'?'🚀':'☕';b.title=THEME==='cozy'?'Switch to the Space look':'Switch to the Cozy look';}
function setTheme(v){THEME=v;document.documentElement.dataset.theme=v;const dom=location.hostname.endsWith('hardywu.com')?';domain=.hardywu.com':'';
  try{document.cookie='hw_theme='+v+';path=/;max-age=31536000;SameSite=Lax'+dom;localStorage.setItem('hw-theme',v);}catch(e){}
  for(const t of themed)apply1(t);neonGroup.visible=v==='space';applyLights();buildMapBase();paintThemeBtn();if(state==='garage')renderGarage();}
$('themeBtn').onclick=()=>setTheme(THEME==='cozy'?'space':'cozy');
$('playBtn').onclick=()=>{audioInit();$('title').classList.remove('on');state='play';if(!job)newJob();camInit=false;};
$('garageBtn').onclick=()=>{audioInit();openGarage();};$('garageBtn2').onclick=()=>{audioInit();openGarage();};
$('gClose').onclick=closeGarage;$('bOk').onclick=afterBust;$('bGarage').onclick=()=>{afterBust();openGarage();};

buildPlayer(false);neonGroup.visible=THEME==='space';applyLights();buildMapBase();paintThemeBtn();
for(let k=0;k<2;k++){const c=spawnCopNear(100,300);if(c)c.mode='wander';}
// test hooks (used by the automatic tests)
window.__sr={get state(){return state;},get player(){return player;},get job(){return job;},get cops(){return cops;},get heat(){return heat;},set heat(v){heat=v;},save:()=>save,
  start(){$('playBtn').onclick();},teleport(x,z,h){Object.assign(player,{x,z,h:h||0,vx:0,vz:0});camInit=false;},forcePickup(){if(job&&!job.picked){this.teleport(job.px,job.pz,0);}},
  set topDown(v){topDown=v;},hideNow(){timeSinceSeen=99;for(const c of [...cops])removeCop(c);},openGarage,setTheme,busted,update};
requestAnimationFrame(loop);
})();
