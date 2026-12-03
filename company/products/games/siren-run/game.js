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
  scoop:{name:'Scoop',desc:'Ice-cream van. Slow but tough — press H for its tune.',price:800,max:31,acc:17,grip:7,turn:2.2,mass:1.6,hp:150,r:2.4,kind:'icecream',cozy:0xffd6e8,space:0xff8ad8},
  zippy:{name:'Zippy',desc:'Light, quick, turns on a coin.',price:1500,max:41,acc:25,grip:8.5,turn:2.8,mass:0.9,hp:80,r:2.1,kind:'sport',cozy:0x8fd3ff,space:0x22e4ff},
  dash:{name:'Dash',desc:'Delivery van. Roomy and sturdy.',price:2500,max:36,acc:19,grip:7.2,turn:2.2,mass:2,hp:170,r:2.4,kind:'van',cozy:0xa8e0c8,space:0x22ffc8},
  bulldog:{name:'Bulldog',desc:'Heavy truck — shoves police cars away.',price:4000,max:35,acc:17,grip:7,turn:2.1,mass:3,hp:230,r:2.7,kind:'truck',cozy:0xffc36b,space:0xffb020},
  thunder:{name:'Thunder',desc:'Muscle car. Big engine, loves to slide.',price:6500,max:47,acc:28,grip:6.5,turn:2.4,mass:1.4,hp:130,r:2.2,kind:'muscle',cozy:0xb69cff,space:0x9b5bff},
  brute:{name:'Brute',desc:'Monster truck — giant wheels squash small cars flat.',price:9000,max:40,acc:24,grip:7.5,turn:2.3,mass:3.2,hp:260,r:2.6,kind:'monster',cozy:0xff9a6b,space:0xff6a00},
  comet:{name:'Comet',desc:'The fastest car in town.',price:12000,max:55,acc:34,grip:9,turn:2.7,mass:1,hp:100,r:2.1,kind:'super',cozy:0x9be3b0,space:0x39ff88},
};
const UPS={speed:['⚙️','Engine'],grip:['🛞','Tyres'],armour:['🛡️','Armour'],nitro:['⚡','Nitro']};
const UP_COST=[250,650,1500];
let save={cash:0,owned:{bubble:true},sel:'bubble',up:{},jobs:0,bestHeat:0,paint:{}};
try{const s=JSON.parse(localStorage.getItem('sirenrun.save')||'null');if(s&&typeof s==='object')save=Object.assign(save,s);}catch(e){}
if(!save.paint||typeof save.paint!=='object')save.paint={};if(!CARS[save.sel])save.sel='bubble';
// paint colours you can pick in the garage (or get at the paint shop)
const PAINTS=[{n:'Bubblegum',cozy:0xff9fb2,space:0xff3fa4},{n:'Sky',cozy:0x8fd3ff,space:0x22e4ff},{n:'Mint',cozy:0x9be3b0,space:0x39ff88},{n:'Sunny',cozy:0xffd36b,space:0xffb020},
  {n:'Grape',cozy:0xb69cff,space:0x9b5bff},{n:'Tangerine',cozy:0xffa66b,space:0xff6a00},{n:'Snow',cozy:0xf4f1ea,space:0xffffff},{n:'Midnight',cozy:0x5a6088,space:0x3a3fff}];
function carCols(id){const p=save.paint[id];return p!=null&&PAINTS[p]?PAINTS[p]:CARS[id];}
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
const GEO=new Map();
function boxG(w,h,d){const k='b'+w.toFixed(2)+'|'+h.toFixed(2)+'|'+d.toFixed(2);let g=GEO.get(k);if(!g){g=new THREE.BoxGeometry(w,h,d);GEO.set(k,g);}return g;}
function cylG(r,h,n){const k='c'+r.toFixed(2)+'|'+h.toFixed(2)+'|'+n;let g=GEO.get(k);if(!g){g=new THREE.CylinderGeometry(r,r,h,n);GEO.set(k,g);}return g;}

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
const stripeTex=sp=>canvasTex(128,32,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?(sp?'#22e4ff':'#ffffff'):(sp?'#ff4fd8':'#ff5a5a');g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+16,0);g.lineTo(i*16+8,h);g.lineTo(i*16-8,h);g.fill();}});
const propMats={cone:TM(std(),{color:0xff9a4d,emissive:0},{color:0xff7a1a,emissive:0xff5a00,emissiveIntensity:.6}),box:TM(std(),{color:0xd9a872,emissive:0},{color:0x3a2a5a,emissive:0x22e4ff,emissiveIntensity:.15}),hydrant:TM(std(),{color:0xff6f7d,emissive:0},{color:0xff2f6d,emissive:0xff2f6d,emissiveIntensity:.5}),
  barrier:TM(std(),{map:stripeTex(false),emissiveMap:null,emissive:0,color:0xffffff},{map:stripeTex(true),emissiveMap:stripeTex(true),emissive:0xffffff,emissiveIntensity:.8,color:0xffffff})};
const PROP_GEO={cone:new THREE.ConeGeometry(.45,1.1,10),box:new THREE.BoxGeometry(1.4,1.4,1.4),hydrant:new THREE.CylinderGeometry(.35,.42,1.1,10),barrier:new THREE.BoxGeometry(4.2,1.1,.35)};
const PROP_OY={cone:.55,box:.7,hydrant:.55,barrier:.6};
function addProp(kind,x,z,rot){const m=new THREE.Mesh(PROP_GEO[kind],propMats[kind]);m.userData.oy=PROP_OY[kind];
  m.position.set(x,m.userData.oy,z);if(rot)m.rotation.y=rot;m.castShadow=true;scene.add(m);
  const p={kind,m,x,y:m.userData.oy,z,vx:0,vy:0,vz:0,sx:0,sz:0,state:0,spray:0,rad:kind==='barrier'?2.2:.6};props.push(p);return p;}
function removeProp(p){const i=props.indexOf(p);if(i<0)return;scene.remove(p.m);props.splice(i,1);}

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

const COVER=[],parkTrees=[];let PAINTSHOP={x:0,z:0};
const blockKind={};['2,5','3,5'].forEach(k=>blockKind[k]='park');['5,2','2,2'].forEach(k=>blockKind[k]='plaza');blockKind['4,3']='garage';
['0,0','7,0','0,7','7,7'].forEach(k=>blockKind[k]='hide');blockKind['4,5']='parking';blockKind['6,5']='paint';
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
    for(let k=0;k<9;k++){const a=k/9*Math.PI*2,tx=cx+Math.cos(a)*16,tz=cz+Math.sin(a)*16;tree(tx,tz,rnd(.8,1.2));parkTrees.push({x:tx,z:tz});}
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
  }else if(kind==='parking'){
    // covered parking garage: walls with four entrances and a roof — the helicopter can't see in, and police outside lose sight of you
    const pm=TM(std({roughness:.9}),{color:0xdcd4e8,emissive:0},{color:0x1c1b36,emissive:0});
    plane(lx1-lx0,lz1-lz0,crossMat,cx,0.045,cz);
    const H=7.5,T=1,G=7;
    const walls=[[lx0,lz0,cx-G,lz0+T],[cx+G,lz0,lx1,lz0+T],[lx0,lz1-T,cx-G,lz1],[cx+G,lz1-T,lx1,lz1],[lx0,lz0,lx0+T,cz-G],[lx0,cz+G,lx0+T,lz1],[lx1-T,lz0,lx1,cz-G],[lx1-T,cz+G,lx1,lz1]];
    for(const [x0,z0,x1,z1] of walls){const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,H,z1-z0),pm);m.position.set((x0+x1)/2,H/2,(z0+z1)/2);m.castShadow=m.receiveShadow=true;scene.add(m);addSolid({x0,z0,x1,z1,h:H});mapBits.push({t:'b',x0,z0,x1,z1});}
    for(const px of [-1,1])for(const pz of [-1,1]){const x=cx+px*11,z=cz+pz*11;const m=new THREE.Mesh(boxG(1.2,H,1.2),pm);m.position.set(x,H/2,z);scene.add(m);addSolid({x0:x-.6,z0:z-.6,x1:x+.6,z1:z+.6,h:H});}
    const roof=new THREE.Mesh(new THREE.BoxGeometry(lx1-lx0,.8,lz1-lz0),pm);roof.position.set(cx,H+.4,cz);roof.castShadow=true;scene.add(roof);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(roof.geometry),neonMats[1]);e.position.copy(roof.position);neonGroup.add(e);
    for(let k=0;k<4;k++){const l=new THREE.Mesh(boxG(4,.2,.6),lampMat);l.position.set(cx+(k%2?7:-7),H-.15,cz+(k<2?7:-7));scene.add(l);}
    sign('PARKING',cx,H-1.6,lz0-.06,Math.PI,'#5a7bd8');sign('PARKING',cx,H-1.6,lz1+.06,0,'#5a7bd8');
    sign('PARKING',lx0-.06,H-1.6,cz,-Math.PI/2,'#5a7bd8');sign('PARKING',lx1+.06,H-1.6,cz,Math.PI/2,'#5a7bd8');
    COVER.push({x0:lx0+T,z0:lz0+T,x1:lx1-T,z1:lz1-T,kind:'parking'});mapBits.push({t:'cover',x0:lx0+T,z0:lz0+T,x1:lx1-T,z1:lz1-T});
  }else if(kind==='paint'){
    building(lx0,lz0,lx1,lz0+18,8,5);sign('PAINT SHOP',cx,6,lz0+18.06,0,'#d65aa8');
    const door=new THREE.Mesh(new THREE.BoxGeometry(12,5.5,.3),poleMat);door.position.set(cx,2.75,lz0+18.1);scene.add(door);
    PAINTSHOP={x:cx,z:lz0+25};mapBits.push({t:'paint',x0:lx0,z0:lz0,x1:lx1,z1:lz0+18});
    tree(lx0+3,lz1-3,1);tree(lx1-3,lz1-3,1);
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
// highway tunnel along the north edge: a roof over the road — a place to hide from the helicopter
{const x0=2*BL+14,x1=6*BL-14,zr=rh(0)+2.5,H=8.5;
 const tm=TM(std({roughness:.9}),{color:0xd2c8e0,emissive:0},{color:0x18173a,emissive:0});
 const roof=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,1,zr*2),tm);roof.position.set((x0+x1)/2,H+.5,0);roof.castShadow=true;scene.add(roof);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,H,1),tm);wall.position.set((x0+x1)/2,H/2,-zr-.2);scene.add(wall);
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(roof.geometry),neonMats[0]);e.position.copy(roof.position);neonGroup.add(e);
 for(let x=x0+6;x<x1;x+=14){if(Math.abs(x-Math.round(x/BL)*BL)<rh(1)+4)continue;const p=new THREE.Mesh(boxG(1.2,H,1.2),tm);p.position.set(x,H/2,zr);scene.add(p);addSolid({x0:x-.6,z0:zr-.6,x1:x+.6,z1:zr+.6,h:H});}
 for(let x=x0+8;x<x1;x+=16){const l=new THREE.Mesh(boxG(3,.2,.6),lampMat);l.position.set(x,H-.1,0);scene.add(l);}
 sign('TUNNEL',x0-.1,H-1.4,0,-Math.PI/2,'#5a7bd8');sign('TUNNEL',x1+.1,H-1.4,0,Math.PI/2,'#5a7bd8');
 COVER.push({x0,z0:-rh(0)-1,x1,z1:rh(0)+1,kind:'tunnel'});mapBits.push({t:'cover',x0,z0:-zr,x1,z1:zr});}
// the paint shop's drive-in spot
const paintRing=new THREE.Mesh(new THREE.TorusGeometry(5,.3,8,40),new THREE.MeshBasicMaterial({color:0xff6fd0,toneMapped:false}));paintRing.rotation.x=Math.PI/2;paintRing.position.set(PAINTSHOP.x,.3,PAINTSHOP.z);scene.add(paintRing);
// traffic lights at the inner crossings — town traffic stops on red; you and the police don't
const TL_ON={r:new THREE.MeshBasicMaterial({color:0xff3344,toneMapped:false}),y:new THREE.MeshBasicMaterial({color:0xffc020,toneMapped:false}),g:new THREE.MeshBasicMaterial({color:0x33ff77,toneMapped:false})},TL_OFF=new THREE.MeshBasicMaterial({color:0x2a2a38});
const headMat=TM(std(),{color:0x3a3550,emissive:0},{color:0x0d0d1a,emissive:0x22e4ff,emissiveIntensity:.15});
const TLIGHTS=new Map();const lampGeo=new THREE.SphereGeometry(.26,8,6);
for(let i=1;i<N;i++)for(let j=1;j<N;j++){if((i+j)%2)continue;
  const x=i*BL-rh(i)-1.2,z=j*BL-rh(j)-1.2;const pole=new THREE.Mesh(cylG(.14,6.4,6),poleMat);pole.position.set(x,3.2,z);scene.add(pole);
  const heads={};
  for(const [ax,y,ry] of [['x',5.6,-Math.PI/2],['z',3.9,Math.PI]]){const hd=new THREE.Group();hd.add(new THREE.Mesh(boxG(.7,1.8,.5),headMat));const lamps={};
    ['r','y','g'].forEach((c,n)=>{const m=new THREE.Mesh(lampGeo,TL_OFF);m.position.set(0,.55-n*.55,.27);hd.add(m);lamps[c]=m;});
    hd.position.set(x,y,z);hd.rotation.y=ry;scene.add(hd);heads[ax]=lamps;}
  TLIGHTS.set(i+','+j,{off:Math.random()*16,heads,st:{x:'',z:''}});}
function lightState(L,ax){const t=(clock+L.off)%16;if(ax==='x')return t<6.5?'g':t<8?'y':'r';return t<8?'r':t<14.5?'g':'y';}
function updateLights(){for(const L of TLIGHTS.values())for(const ax of ['x','z']){const st=lightState(L,ax);if(st===L.st[ax])continue;L.st[ax]=st;for(const c of ['r','y','g'])L.heads[ax][c].material=c===st?TL_ON[c]:TL_OFF;}}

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
const PAINT_CACHE=new Map();
function paintMat(cz,sp,own){const k=cz+'_'+sp;if(!own&&PAINT_CACHE.has(k))return PAINT_CACHE.get(k);
  const m=TM(std({roughness:.55}),{color:cz,emissive:0},{color:new THREE.Color(sp).multiplyScalar(.35).getHex(),emissive:sp,emissiveIntensity:.25});if(!own)PAINT_CACHE.set(k,m);return m;}
const LB_R=new THREE.MeshStandardMaterial({color:0xff2a3a,emissive:0xff2a3a,emissiveIntensity:2}),LB_B=new THREE.MeshStandardMaterial({color:0x2a6bff,emissive:0x2a6bff,emissiveIntensity:2});
const copStripe=TM(std(),{color:0x6f8dff,emissive:0},{color:0x1a2a8a,emissive:0x2a6bff,emissiveIntensity:.6});
const HL=new THREE.MeshStandardMaterial({color:0xfff6d0,emissive:0xfff2b0,emissiveIntensity:.8}),TL=new THREE.MeshStandardMaterial({color:0xff4a5a,emissive:0xff2a3a,emissiveIntensity:.4});
const darkMat=TM(std(),{color:0x9a8fb3,emissive:0},{color:0x1a1a30,emissive:0});
const taxiSignMat=TM(std(),{color:0xfff3a0,emissive:0xffe066,emissiveIntensity:.5},{color:0xffe066,emissive:0xffd000,emissiveIntensity:1.5});
const creamMat=TM(std(),{color:0xfff3e0,emissive:0},{color:0xffd0f0,emissive:0xff8ad8,emissiveIntensity:.5});
const coneMat=TM(std(),{color:0xe8b06a,emissive:0},{color:0xffb020,emissive:0xff8a00,emissiveIntensity:.5});
const goldMat=TM(std({roughness:.4,metalness:.5}),{color:0xffd35a,emissive:0x5a3a00},{color:0xffc020,emissive:0xff9a00,emissiveIntensity:.5});
const armorMat=TM(std({roughness:.6}),{color:0x5d6680,emissive:0},{color:0x1a1f3a,emissive:0x22e4ff,emissiveIntensity:.12});
const iceConeGeo=new THREE.ConeGeometry(.55,1.3,14),scoopGeo=new THREE.SphereGeometry(.62,14,10),flameGeo=new THREE.ConeGeometry(.28,1.4,10);
const CAR_SHAPE={truck:{L:5.8,W:2.5,bodyH:1.1,wr:.62,wy:.62},super:{bodyH:.62,cabH:.55,cabL:1.8},muscle:{L:4.8},sedan:{L:4.8,cabL:2.5},taxi:{L:4.8,cabL:2.5},
  van:{L:5.4,W:2.3,wr:.5,wy:.5},icecream:{L:5.4,W:2.3,wr:.5,wy:.5},bus:{L:9.4,W:2.6,wr:.56,wy:.56,wz:1.7},monster:{L:4.8,W:2.3,wr:1.15,ww:.9,lift:1.1,bodyH:.9},
  suv:{L:4.9,W:2.35,bodyH:1.0,cabH:.85,cabL:2.8,cabZ:-.4,wr:.55,wy:.55},armored:{L:6.2,W:2.6,wr:.66,wy:.66,wz:1.3,bodyH:1}};
// kinds: hatch sport super muscle truck sedan taxi van icecream bus monster suv armored; opt.police adds the light bar, opt.own gives the car its own paint
function makeCar(kind,cozyCol,spaceCol,opt){opt=opt||{};
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paint=paintMat(cozyCol,spaceCol,!!opt.own);
  const B=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(boxG(w,h,d),mat);m.position.set(x,y,z);body.add(m);return m;};
  const o=Object.assign({L:4.4,W:2.1,cabZ:-.3,cabL:2.2,cabH:.75,bodyH:.8,wy:.45,wr:.46,wz:.85,ww:.42,lift:0},CAR_SHAPE[kind]||{});
  const {L,W,cabZ,cabL,cabH,bodyH,wr,wz,ww,lift}=o,wy=o.wy+lift,top=wy+bodyH;
  let roofY=top+cabH+.27,roofZ=cabZ;
  if(kind==='truck'){B(W,bodyH,L,0,wy+bodyH/2+.1,0,paint);B(W-.1,1.2,1.9,0,top+.7,1.3,paint);B(W-.3,.7,1.7,0,top+.85,1.32,glassMat);
    B(W+.2,.35,.3,0,wy+.45,L/2+.1,tyreMat);B(W,.25,2.6,0,top+.25,-1.4,darkMat);}
  else if(kind==='armored'){const am=opt.gold?goldMat:armorMat;B(W,bodyH,L,0,wy+bodyH/2+.1,0,am);B(W,1.7,L-1.9,0,top+.95,-.9,am);B(W-.05,1.05,1.6,0,top+.6,L/2-.85,am);
    B(W-.2,.55,.1,0,top+.8,L/2-.04,glassMat);B(.14,1,.1,0,top+1,-L/2+.02,darkMat);if(opt.gold)B(W+.04,.3,L-2.4,0,top+1.2,-.9,darkMat);roofY=top+1.95;roofZ=-.9;}
  else if(kind==='van'||kind==='icecream'){B(W,bodyH,L,0,wy+bodyH/2+.1,0,paint);B(W,1.5,L-1.7,0,top+.85,-.85,kind==='icecream'?creamMat:paint);
    B(W-.1,.95,1.5,0,top+.58,L/2-.85,paint);B(W-.15,.6,1.52,0,top+.68,L/2-.84,glassMat);
    if(kind==='icecream'){const c=new THREE.Mesh(iceConeGeo,coneMat);c.position.set(0,top+2.3,-.8);c.rotation.x=Math.PI;body.add(c);const sc=new THREE.Mesh(scoopGeo,paint);sc.position.set(0,top+3.0,-.8);body.add(sc);B(W+.04,.25,L-1.8,0,top+1.35,-.85,paint);}
    else B(W+.04,.3,L-2.2,0,top+.75,-.85,darkMat);roofY=top+1.75;roofZ=-.85;}
  else if(kind==='bus'){B(W,bodyH+1.6,L,0,wy+(bodyH+1.6)/2+.1,0,paint);B(W+.03,.75,L-1.6,0,top+1.0,-.3,glassMat);B(W-.3,.9,.1,0,top+.9,L/2+.02,glassMat);B(W-.1,.18,L-.4,0,top+1.8,0,darkMat);roofY=top+2.1;roofZ=0;}
  else{B(W,bodyH,L,0,wy+bodyH/2+.1,0,paint);B(W-.2,cabH,cabL,0,top+cabH/2+.1,cabZ,paint);B(W-.15,cabH*.72,cabL+.06,0,top+cabH/2+.12,cabZ,glassMat);
    if(kind==='super')B(W,.12,.6,0,top+.45,-L/2+.3,paint);
    if(kind==='muscle')B(.7,.25,1.2,0,top+.2,L/2-1.1,darkMat);
    if(kind==='taxi')B(.9,.35,.45,0,top+cabH+.3,cabZ,taxiSignMat);
    if(kind==='monster')B(W+.3,.25,L-.6,0,wy+.02,0,darkMat);}
  if(opt.police){const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.7,.3,.4),LB_R),b=new THREE.Mesh(boxG(.7,.3,.4),LB_B);r.position.x=-.38;b.position.x=.38;lb.add(r,b);
    lb.position.set(0,roofY,roofZ);body.add(lb);B(W+.02,.32,Math.min(1.6,L*.35),0,wy+bodyH*.55+.1,0.2,copStripe);}
  const tl=opt.own?TL.clone():TL;
  [-1,1].forEach(s=>{const a=new THREE.Mesh(boxG(.5,.25,.1),HL);a.position.set(s*(W/2-.4),wy+bodyH*.7,L/2+.02);body.add(a);
    const b=new THREE.Mesh(boxG(.5,.22,.1),tl);b.position.set(s*(W/2-.4),wy+bodyH*.7,-L/2-.02);body.add(b);});
  g.userData.tail=opt.own?tl:null;
  const wheels=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{const p=new THREE.Group();const w=new THREE.Mesh(cylG(wr,ww,14),tyreMat);w.rotation.z=Math.PI/2;
    const hub=new THREE.Mesh(cylG(wr*.45,ww+.02,8),hubMat);hub.rotation.z=Math.PI/2;const spin=new THREE.Group();spin.add(w,hub);p.add(spin);
    p.position.set(sx*(W/2-.05+(lift?.4:0)),wr,sz*(L/2-wz));g.add(p);wheels.push({p,spin,front:sz>0});});
  g.userData.wheels=wheels;g.userData.wr=wr;g.userData.body=body;
  const flame=new THREE.Mesh(flameGeo,new THREE.MeshBasicMaterial({color:0x6bd5ff,transparent:true,opacity:.85}));flame.rotation.x=-Math.PI/2;flame.position.set(0,wy+.35,-L/2-.8);flame.visible=false;g.add(flame);g.userData.flame=flame;
  g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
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
  const pc=carCols(id);player=newVehicle({type:'player',spec:sp,mass:c.mass,r:c.r,health:sp.hp,nitro:sp.nitroCap,dent:0,popped:false,mesh:makeCar(c.kind,pc.cozy,pc.space,{own:true})});
  if(old){if(keepPos)Object.assign(player,{x:old.x,z:old.z,h:old.h});scene.remove(old.mesh);}
  else Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2});}
const cops=[],traffic=[];
const COPSPEC=()=>({max:33+heat*3.5,acc:26+heat*3,grip:9,turn:2.9});   // 2026-12-02 harder: faster than the starter car from 1★
// police: patrol cars from 1★, fast interceptors from 2★, ramming SUVs from 3★, a big armoured van from 4★
const COP_TYPES={patrol:{kind:'sedan',col:[0xffffff,0x9aa8ff],max:0,acc:0,turn:0,mass:1.2,r:2.2,dmg:1.2},
  interceptor:{kind:'super',col:[0xf4f4ff,0x22e4ff],max:9,acc:8,turn:.3,mass:.95,r:2.1,dmg:1.1},
  suv:{kind:'suv',col:[0x3a3f5a,0x2a2f6a],max:-1,acc:3,turn:-.1,mass:2.3,r:2.4,dmg:1.6,ram:true},
  armored:{kind:'armored',col:[0x5d6680,0x1a1f3a],max:-6,acc:-5,turn:-.4,mass:4.5,r:2.9,dmg:2}};
function spawnCop(x,z,mode,type){type=type||'patrol';const T=COP_TYPES[type];
  const c=newVehicle({type:'cop',ctype:type,x,z,h:Math.random()*6.28,mass:T.mass,r:T.r,mode:mode||'search',wp:null,mesh:makeCar(T.kind,T.col[0],T.col[1],{police:true}),sees:false});cops.push(c);return c;}
function pickCopType(){const st=Math.ceil(heat-0.001);if(!(job&&job.picked)&&!angry)return 'patrol';const r=Math.random();
  if(st>=4&&r<.18&&!cops.some(c=>c.ctype==='armored'))return 'armored';if(st>=3&&r<.45)return 'suv';if(st>=2&&r<.72)return 'interceptor';return 'patrol';}
function removeCop(c){scene.remove(c.mesh);cops.splice(cops.indexOf(c),1);}
const TRAFFIC_COL={cozy:[0xfff0a8,0xc9f0ff,0xffd9f0,0xd8ffd0,0xffe0c0,0xe0d6ff],space:[0xffb020,0x22e4ff,0xff4fd8,0x39ff88,0x9b5bff,0xffffff]};
const TKINDS=[['sedan',6],['hatch',4],['taxi',3],['sport',2],['van',2],['bus',1.4],['icecream',.7],['muscle',1]];
const TSPEC={bus:{r:3.4,mass:3,speed:9},van:{r:2.5,mass:1.8,speed:10.5},icecream:{r:2.5,mass:1.8,speed:9.5}};
const TRAFFIC_N=36;
function pickTKind(){let s=0;for(const k of TKINDS)s+=k[1];let r=Math.random()*s;for(const k of TKINDS){r-=k[1];if(r<=0)return k[0];}return 'sedan';}
// put a town car on a random lane, optionally between dmin and dmax from you
function placeOnEdge(t,dmin,dmax){for(let tries=0;tries<40;tries++){const alongX=Math.random()<.5;let ai,aj,bi,bj;
    if(alongX){ai=Math.floor(Math.random()*N);aj=Math.floor(Math.random()*(N+1));bi=ai+1;bj=aj;}else{ai=Math.floor(Math.random()*(N+1));aj=Math.floor(Math.random()*N);bi=ai;bj=aj+1;}
    if(Math.random()<.5){[ai,bi]=[bi,ai];[aj,bj]=[bj,aj];}
    const dx=bi-ai,dz=bj-aj,mx=(ai+bi)/2*BL-dz*3.8,mz=(aj+bj)/2*BL+dx*3.8;
    if(player&&dmin!=null){const d=Math.hypot(mx-player.x,mz-player.z);if(d<dmin||d>dmax)continue;}
    let ok=true;for(const o of traffic)if(o!==t&&Math.hypot(o.x-mx,o.z-mz)<12){ok=false;break;}if(!ok)continue;
    Object.assign(t,{a:[ai,aj],b:[bi,bj],x:mx,z:mz,h:Math.atan2(dx,dz),kx:0,kz:0,stun:0,cur:t.speed*.6,squash:0});return true;}return false;}
function spawnTraffic(){for(let k=0;k<TRAFFIC_N;k++){const kind=pickTKind(),ts=TSPEC[kind]||{},ci=k%6;let cz=TRAFFIC_COL.cozy[ci],sp=TRAFFIC_COL.space[ci];
    if(kind==='taxi'){cz=0xffd84a;sp=0xffd000;}if(kind==='bus'){const a=Math.random()<.5;cz=a?0xff9a6b:0x7fc8ff;sp=a?0xff4fd8:0x22e4ff;}if(kind==='icecream'){cz=0xffc8e0;sp=0xff8ad8;}
    const t=newVehicle({type:'traffic',kind,mass:ts.mass||1.1,r:ts.r||2.2,kx:0,kz:0,stun:0,speed:(ts.speed||11)+rnd(-1,2),blockT:0,mesh:makeCar(kind,cz,sp)});traffic.push(t);placeOnEdge(t);}}

// ---------------- input ----------------
const key={};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();key[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
  audioInit();if(k==='r'&&state==='play')resetCar();if(k==='g'&&state==='play')openGarage();if(k==='m')toggleMute();if(k==='h'&&state==='play'&&!e.repeat)honk();});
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
let evaded=false,driftT=0,airT=0,paintBusy=0,rbT=9,spikeT=7,respT=0;const EVADE_T=9;
const pickMarker=makeMarker(0xffd23a),hideMarker=makeMarker(0x3fdc7a);const crooks=[];let heistTruck=null;
function crookMesh(i){while(crooks.length<=i)crooks.push(makeRaccoon());return crooks[i];}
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
  let high=false;if(state==='play'&&job){const sp=curSpot();if(sp){tx=sp.cx;tz=sp.cz;high=job.type==='heist';}else{tx=job.hide.x;tz=job.hide.z;high=true;}}
  if(tx!=null){goalArrow.visible=true;goalArrow.position.set(tx,(high?9:5)+Math.sin(clock*4)*.8,tz);goalArrow.rotation.y+=dt*2;
    const d=Math.hypot(tx-P.x,tz-P.z);guide.visible=d>14;guide.position.set(P.x,P.y+2.7+camExtra()[1]*.9,P.z);guide.rotation.y=Math.atan2(tx-P.x,tz-P.z);
    const s=1+Math.sin(clock*6)*.08;guide.scale.set(s,s,s);}
  else{goalArrow.visible=false;guide.visible=false;}
  for(const c of cops){const t=copTags(c);t.g.rotation.y=-c.mesh.rotation.y;const cd=Math.hypot(c.x-P.x,c.z-P.z);t.g.visible=cd>13;t.g.scale.setScalar(clamp(cd/40,1,4));t.a.position.y=Math.sin(clock*5+c.x)*.4;
    const alert=!!c.sees;t.b.visible=true;const k=alert?(1+Math.abs(Math.sin(clock*10))*.35)*3.6:2.6;t.b.scale.set(k,k,1);}}

const NAMES=['Rocco','Bandit Betty','Sly Sal','Mo Mask','Penny Pockets','Ziggy','Tiny Tess','Lucky Lou'];
function msg(t,secs){const m=$('msg');m.textContent=t;m.classList.add('on');msgT=secs||2.5;}
function curSpot(){return job&&job.idx<job.spots.length?job.spots[job.idx]:null;}
function makeSpot(from,dmin,dmax){let c=curbSpots.filter(q=>{const d=Math.hypot(q.x-from.x,q.z-from.z);return d>dmin&&d<dmax;});if(!c.length)c=curbSpots;const q=c[Math.floor(Math.random()*c.length)];
  return {x:q.x,z:q.z,side:q.side,px:q.x+q.side[0]*-4.5,pz:q.z+q.side[1]*-4.5,cx:q.x+q.side[0]*1.6,cz:q.z+q.side[1]*1.6,rot:Math.atan2(-q.side[0],-q.side[1]),name:NAMES[Math.floor(Math.random()*NAMES.length)]};}
let forceType=null;
// job kinds: normal · double (two bandits, one trip) · hot (beat the timer for extra) · heist (rare: crack an armoured truck, worth 3×, instant 3★)
function newJob(type){
  type=type||forceType||(save.jobs>=2&&Math.random()<.12?'heist':Math.random()<.28?'double':Math.random()<.4?'hot':'normal');
  const s1=makeSpot(player,110,1e9),spots=[s1];
  if(type==='double'){const s2=makeSpot({x:s1.px,z:s1.pz},90,230);if(s2.name===s1.name)s2.name=NAMES[(NAMES.indexOf(s1.name)+3)%NAMES.length];spots.push(s2);}
  const last=spots[spots.length-1];const hs=hideouts.filter(h=>Math.hypot(h.x-last.px,h.z-last.pz)>220);const hide=hs[Math.floor(Math.random()*hs.length)]||hideouts[0];
  job={type,spots,idx:0,hide,picked:false,bonus:0,maxHeat:0,base:0,timer:0,crack:0,name:s1.name};
  spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.userData.run=null;m.position.set(q.cx,.03,q.cz);m.rotation.y=q.rot;});
  for(let i=spots.length;i<crooks.length;i++)crooks[i].visible=false;
  if(heistTruck)heistTruck.visible=false;
  if(type==='heist'){if(!heistTruck)heistTruck=makeCar('armored',0xffd35a,0xffc020,{gold:true});const dir=[-s1.side[1],s1.side[0]];
    heistTruck.position.set(s1.x-s1.side[0]*1.4+dir[0]*8,0,s1.z-s1.side[1]*1.4+dir[1]*8);heistTruck.rotation.set(0,Math.atan2(dir[0],dir[1]),0);heistTruck.visible=true;}
  pickMarker.position.set(s1.px,0,s1.pz);pickMarker.visible=true;hideMarker.visible=false;updateJobHud();
  if(type!=='normal')msg(type==='heist'?'💎 BIG HEIST! Crack the armoured truck — worth 3×':type==='double'?'👯 Two bandits need a ride — pick up both':'🔥 Hot loot job — be quick for extra cash',2.8);}
function jobTag(){return job.type==='hot'?'🔥 HOT':job.type==='double'?'👯 ×2':job.type==='heist'?'💎 HEIST':'';}
function updateJobHud(){if(!job){$('job').textContent='';return;}const q=curSpot();let t;
  if(job.type==='heist'&&!job.picked)t='💎 Big heist — stop at the 🟡 armoured truck';
  else if(q&&!job.picked)t=`🦝 ${q.name} is waiting — 🟡 yellow light`;
  else if(q)t=`🦝 Now pick up ${q.name} 🟡 · loot $${lootNow()}`;
  else t=`🦝 loot $${lootNow()} → 🟢 hideout`;
  if(job.type==='hot'&&job.picked)t+=job.timer>0?` · ⏱ ${Math.ceil(job.timer)}s`:' · cooled off';
  const tag=jobTag();$('job').textContent=(tag&&job.type!=='heist'?tag+' · ':'')+t;}
function lootNow(){if(!job)return 0;const m=job.type==='heist'?3:job.type==='double'?1.6:(job.type==='hot'&&job.timer>0)?1.6:1;
  return Math.round(job.base*m*(1+0.35*Math.ceil(job.maxHeat)))+(job.bonus|0);}
function board(){const q=curSpot(),m=crooks[job.idx];if(m)m.visible=false;const first=!job.picked;job.idx++;
  if(first){job.picked=true;let path=0;for(let i=1;i<job.spots.length;i++)path+=Math.hypot(job.spots[i].px-job.spots[i-1].px,job.spots[i].pz-job.spots[i-1].pz);
    const L=job.spots[job.spots.length-1];job.base=Math.round(90+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))*0.7);
    heat=Math.max(heat,job.type==='heist'?3:1);job.maxHeat=heat;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};evaded=false;rbT=job.type==='heist'?4:9;
    if(job.type==='hot')job.timer=Math.round(30+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))/14);
    for(let k=0;k<(job.type==='heist'?5:3);k++)spawnCopNear(55,110);}
  else heat=Math.min(5,heat+.6);
  const nx=curSpot();
  if(nx){pickMarker.position.set(nx.px,0,nx.pz);pickMarker.visible=true;hideMarker.visible=false;msg(`🦝 ${q.name} hopped in! Now grab ${nx.name} — follow the green arrow`,3.2);}
  else{pickMarker.visible=false;hideMarker.position.set(job.hide.x,0,job.hide.z);hideMarker.visible=true;
    msg(job.type==='heist'?'💎 Truck cracked! Lose the cops, then go to the 🟢 hideout':job.type==='hot'?`🔥 Hot loot! Reach the 🟢 hideout in ${job.timer}s for extra cash`:`🦝 ${q.name} hopped in! Lose the cops, then go to the 🟢 hideout`,3.5);}
  jingle([0,4,7,12],'square',.07);updateJobHud();}
function deliver(){const pay=lootNow();save.cash+=pay;save.jobs++;save.bestHeat=Math.max(save.bestHeat,Math.ceil(job.maxHeat));persist();
  burst(job.hide.x,2,job.hide.z,80,[0xffd23a,0x3fdc7a,0xff6fb0,0x22e4ff],9,10,14,1.6);jingle([0,4,7,12,16,19,24],'triangle',.12,.07);tone(1568,.5,'sine',.08,.5);
  msg(job.type==='heist'?`💎 HUGE SCORE! The gang pays you $${pay}`:job.spots.length>1?`💰 Cha-ching! ${job.spots.map(q=>q.name).join(' and ')} pay you $${pay}`:`💰 Cha-ching! ${job.spots[0].name} pays you $${pay}`,3);
  job.spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.position.set(job.hide.x,0.03,job.hide.z+i*1.6);m.userData.run={x:job.hide.face-job.hide.fx*1,z:job.hide.z+i*1.6,t:0};});
  if(heistTruck)heistTruck.visible=false;
  hideMarker.visible=false;job=null;heat=0;angry=false;clearChase();player.health=Math.min(player.spec.hp,player.health+player.spec.hp*0.3);updateJobHud();
  setTimeout(()=>{if(state!=='title'&&!job)newJob();},3500);}
function busted(why){if(state!=='play')return;state='busted';const lost=job&&job.picked?lootNow():0;
  if(!job||!job.picked){const fine=Math.min(150,Math.round(save.cash*0.1));save.cash-=fine;persist();$('bText').textContent=(why||'The police stopped you.')+(fine?` You paid a $${fine} fine.`:'');}
  else $('bText').textContent=(why||`The police caught ${job.spots.slice(0,job.idx).map(q=>q.name).join(' and ')}.`)+` The $${lost} loot is gone.`;
  $('bTitle').textContent='🚔 BUSTED!';$('busted').classList.add('on');jingle([7,4,0,-5],'square',.08,.18);}
function afterBust(){$('busted').classList.remove('on');job=null;heat=0;angry=false;bustT=0;hideMarker.visible=false;pickMarker.visible=false;clearChase();
  for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;
  while(cops.length)removeCop(cops[0]);Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0,y:0,vy:0,health:player.spec.hp,nitro:player.spec.nitroCap,popped:false});rebuildMesh();
  newJob();state='play';}
function resetCar(){const p=player;let best=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.hypot(i*BL-p.x,j*BL-p.z);if(d<bd){bd=d;best=[i,j];}}
  if(insideSolid(p.x,p.z)||bd<60){if(insideSolid(p.x,p.z)){p.x=best[0]*BL;p.z=best[1]*BL;}}p.y=heightAt(p.x,p.z);p.vy=0;p.vx=p.vz=0;p.onGround=true;msg('🔄 Back on the road',1.2);}
function nearestNode(x,z){return[clamp(Math.round(x/BL),0,N),clamp(Math.round(z/BL),0,N)];}
function spawnCopNear(dmin,dmax,type){const opts=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=i*BL,z=j*BL,d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  if(!opts.length)return null;const [x,z]=opts[Math.floor(Math.random()*opts.length)];const c=spawnCop(x,z,'search',type||pickCopType());c.h=Math.atan2(player.x-x,player.z-z);return c;}

// ---------------- chase extras (2026-12-02): roadblocks, spikes, helicopter, hiding, pickups, tricks ----------------
function coverAt(x,z){for(const c of COVER)if(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)return c;return null;}
function underTrees(x,z){for(const t of parkTrees)if((t.x-x)*(t.x-x)+(t.z-z)*(t.z-z)<16)return true;return false;}
function pop(text){const el=document.createElement('div');el.className='pop';el.textContent=text;$('pops').appendChild(el);setTimeout(()=>el.remove(),1400);}
// trick money goes into the loot bag while you carry a bandit (lost if busted), straight to your cash otherwise
function bonus(amt,label){if(job&&job.picked)job.bonus=(job.bonus||0)+amt;else{save.cash+=amt;persist();}pop(label+' +$'+amt);tone(1046,.1,'triangle',.06);tone(1318,.12,'triangle',.05,.06);}
function honk(){if(CARS[save.sel].kind==='icecream'){jingle([0,4,7,4,0,4,7,12],'triangle',.08,.13);return;}tone(392,.22,'square',.06);tone(494,.22,'square',.05);}
function honkTraffic(t){const f=t.kind==='bus'?220:t.kind==='icecream'?660:330;tone(f,.16,'square',.035);tone(f*1.26,.16,'square',.03,.2);}
function crush(o){o.squash=5;if(o.type==='traffic')o.stun=Math.max(o.stun,5);else{o.spin=Math.max(o.spin||0,3);o.parked=false;}
  burst(o.x,1,o.z,30,[0xffd35a,0xff8a3a,0xffffff,0x9be3b0],7,6,14,.7);crashSnd(.5);shake=Math.max(shake,.4);bonus(o.type==='cop'?40:20,'🦶 SQUASH');}
// dents: as the car gets hurt, a few panels bend
function dentLevel(){const f=player.health/player.spec.hp;return f<.25?3:f<.5?2:f<.75?1:0;}
function dentCheck(){const P=player,lv=dentLevel();if(lv<=(P.dent||0))return;P.dent=lv;const parts=P.mesh.userData.body.children.filter(o=>o.isMesh);
  for(let k=0;k<3;k++){const m=parts[Math.floor(Math.random()*parts.length)];if(!m)break;m.rotation.x+=rnd(-.14,.14);m.rotation.z+=rnd(-.14,.14);m.position.y-=rnd(0,.08);}
  burst(P.x,1.2,P.z,14,[0xffd35a,0xffffff],4,3,12,.5);}
function rebuildMesh(){const P=player,pc=carCols(save.sel);scene.remove(P.mesh);P.mesh=makeCar(CARS[save.sel].kind,pc.cozy,pc.space,{own:true});P.dent=dentLevel();}
// roadblocks: two parked police cars and a barrier across a crossing ahead of you (3★+)
const blocks=[];
function nodeAhead(dmin,dmax){const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h);let best=null,bs=-1e9;
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=i*BL,z=j*BL,dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<dmin||d>dmax)continue;const dot=(dx*fx+dz*fz)/d;if(dot<.8)continue;
    if(hideouts.some(h=>Math.hypot(h.x-x,h.z-z)<45))continue;if(blocks.some(b=>b.i===i&&b.j===j))continue;const sc=dot*100-d*.1;if(sc>bs){bs=sc;best=[i,j];}}return best;}
function placeRoadblock(){const nd=nodeAhead(70,150);if(!nd)return false;const [i,j]=nd,x=i*BL,z=j*BL,P=player,dx=x-P.x,dz=z-P.z;
  const alongX=Math.abs(dx)>Math.abs(dz),ax=alongX?0:1,az=alongX?1:0,half=alongX?rh(j):rh(i);
  const cx=alongX?x-Math.sign(dx)*(rh(i)+3):x,cz=alongX?z:z-Math.sign(dz)*(rh(j)+3),rot=alongX?0:Math.PI/2;
  const b={i,j,t:40,cops:[],props:[]};
  for(const sd of [-1,1]){const c=spawnCop(cx+ax*sd*2.6,cz+az*sd*2.6,'chase','patrol');c.parked=true;c.mass=3;c.h=rot+(sd>0?0:Math.PI);b.cops.push(c);}
  const bs=Math.random()<.5?-1:1,off=half-1.9;b.props.push(addProp('barrier',cx+ax*bs*off,cz+az*bs*off,alongX?Math.PI/2:0));
  for(let k=0;k<3;k++){const o=half-1-k*1.3;b.props.push(addProp('cone',cx-ax*bs*o,cz-az*bs*o));}
  blocks.push(b);msg('🚧 Roadblock ahead! Squeeze past the cones or smash through',2);tone(520,.15,'square',.05);tone(520,.15,'square',.05,.25);return true;}
function removeBlock(b){for(const c of b.cops)if(c.parked&&cops.includes(c))removeCop(c);for(const p of b.props)removeProp(p);blocks.splice(blocks.indexOf(b),1);}
// spike strips (4★+): flat tyres until you find a wrench or visit the garage
const spikes=[];
const spikeTex=canvasTex(128,32,(g,w,h)=>{for(let i=0;i<16;i++){g.fillStyle=i%2?'#2a2a2a':'#ffd23a';g.fillRect(i*8,0,8,h);}g.fillStyle='#e6e6ee';for(let i=0;i<32;i++){g.beginPath();g.moveTo(i*4,h/2+6);g.lineTo(i*4+2,h/2-8);g.lineTo(i*4+4,h/2+6);g.fill();}});
const spikeMat=TM(std(),{map:spikeTex,color:0xffffff,emissive:0,emissiveMap:null},{map:spikeTex,color:0xffffff,emissive:0xffffff,emissiveMap:spikeTex,emissiveIntensity:.7});
function placeSpikes(){const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h),sp=Math.hypot(P.vx,P.vz);if(sp<10)return false;
  const ahead=clamp(sp*1.6,40,75);let x=P.x+fx*ahead,z=P.z+fz*ahead;const alongX=Math.abs(fx)>Math.abs(fz);let half;
  if(alongX){const j=Math.round(z/BL);if(Math.abs(z-j*BL)>rh(j)+2)return false;z=j*BL;const i=Math.round(x/BL);if(Math.abs(x-i*BL)<rh(i)+4)return false;half=rh(j);}
  else{const i=Math.round(x/BL);if(Math.abs(x-i*BL)>rh(i)+2)return false;x=i*BL;const j=Math.round(z/BL);if(Math.abs(z-j*BL)<rh(j)+4)return false;half=rh(i);}
  if(x<-5||x>WORLD+5||z<-5||z>WORLD+5)return false;const len=half*2-1;
  const m=new THREE.Mesh(new THREE.BoxGeometry(alongX?1.3:len,.12,alongX?len:1.3),spikeMat);m.position.set(x,.08,z);m.receiveShadow=true;scene.add(m);
  spikes.push({m,x,z,alongX,len,t:25});msg('⚠️ Spike strip ahead!',1.4);tone(880,.15,'square',.05);return true;}
function removeSpike(sp){scene.remove(sp.m);sp.m.geometry.dispose();spikes.splice(spikes.indexOf(sp),1);}
function popTyres(){const P=player;if(P.popped)return;P.popped=true;msg('💥 Flat tyres! Find a 🔧 wrench on the road to fix them',2.6);crashSnd(.45);shake=Math.max(shake,.35);burst(P.x,.5,P.z,30,[0x2a2a2a,0xffd23a,0xffffff],6,4,14,.6);}
// police helicopter (5★): its searchlight finds you unless you're in the tunnel, the parking garage or under park trees
let heli=null;
const heliHull=TM(std({roughness:.5}),{color:0x3e4a78,emissive:0},{color:0x161a3a,emissive:0x2a6bff,emissiveIntensity:.3});
const beamMat=TM(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}),{color:0xfff0a0,opacity:.2,blending:THREE.NormalBlending},{color:0xfff6c8,opacity:.14,blending:THREE.AdditiveBlending});
const spotMat=TM(new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}),{color:0xffe680,opacity:.42,blending:THREE.NormalBlending},{color:0xfff6c8,opacity:.45,blending:THREE.AdditiveBlending});
const beamGeo=new THREE.CylinderGeometry(.7,9,1,24,1,true),spotGeo=new THREE.CircleGeometry(9,32);
function makeHeli(){const g=new THREE.Group();g.rotation.order='YXZ';
  const b=new THREE.Mesh(new THREE.SphereGeometry(2.2,16,12),heliHull);b.scale.set(1,.85,1.5);g.add(b);
  const gl=new THREE.Mesh(new THREE.SphereGeometry(1.6,14,10),glassMat);gl.position.set(0,.3,1.6);gl.scale.set(1,.8,.9);g.add(gl);
  const boom=new THREE.Mesh(boxG(.5,.5,5),heliHull);boom.position.set(0,.3,-4.6);g.add(boom);
  const fin=new THREE.Mesh(boxG(.15,1.6,1),heliHull);fin.position.set(0,1,-6.9);g.add(fin);
  for(const sd of[-1,1]){const sk=new THREE.Mesh(boxG(.18,.18,4),darkMat);sk.position.set(sd*1.4,-2.1,0);g.add(sk);}
  const rotor=new THREE.Group();for(let k=0;k<2;k++){const bl=new THREE.Mesh(boxG(11,.08,.5),darkMat);bl.rotation.y=k*Math.PI/2;rotor.add(bl);}rotor.position.y=2.1;g.add(rotor);
  const tail=new THREE.Mesh(boxG(.08,2,.3),darkMat);tail.position.set(.2,1,-6.9);g.add(tail);
  const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.5,.25,.3),LB_R),bb=new THREE.Mesh(boxG(.5,.25,.3),LB_B);r.position.x=-.3;bb.position.x=.3;lb.add(r,bb);lb.position.set(0,-1.7,.6);g.add(lb);
  const beam=new THREE.Mesh(beamGeo,beamMat),spot=new THREE.Mesh(spotGeo,spotMat);spot.rotation.x=-Math.PI/2;scene.add(g,beam,spot);
  const P=player,a=Math.random()*Math.PI*2;const hx=P.x+Math.cos(a)*150,hz=P.z+Math.sin(a)*150;
  return {g,rotor,tail,beam,spot,x:hx,z:hz,y:25,sx:hx,sz:hz,h:0,spotted:false,leave:0,thT:0};}
function removeHeli(){if(!heli)return;scene.remove(heli.g,heli.beam,heli.spot);heli=null;}
function updateHeli(dt){const st=Math.ceil(heat-0.001),want=!!(job&&job.picked)&&st>=5;
  if(want&&!heli){heli=makeHeli();msg('🚁 Police helicopter! Hide in the tunnel, the parking garage or under park trees',3.2);}
  if(!heli)return false;const h=heli,P=player;
  if(!want){h.leave+=dt;h.y+=dt*16;h.spotted=false;if(h.leave>4)removeHeli();return false;}
  h.leave=0;h.y+=(25-h.y)*Math.min(1,dt);
  const tx=P.x+Math.sin(P.h)*50,tz=P.z+Math.cos(P.h)*50,dx=tx-h.x,dz=tz-h.z,d=Math.hypot(dx,dz),sp=Math.min(d*1.2,38);
  if(d>.1){h.x+=dx/d*sp*dt;h.z+=dz/d*sp*dt;h.h=Math.atan2(dx,dz);}
  const sx=P.x+Math.sin(clock*1.3)*5,sz=P.z+Math.cos(clock*.9)*5,sdx=sx-h.sx,sdz=sz-h.sz,sd=Math.hypot(sdx,sdz),ssp=Math.min(sd*2,22+heat*1.5);
  if(sd>.01){h.sx+=sdx/sd*ssp*dt;h.sz+=sdz/sd*ssp*dt;}
  const lx=h.sx-h.x,lz=h.sz-h.z,ld=Math.hypot(lx,lz);if(ld>75){h.sx=h.x+lx/ld*75;h.sz=h.z+lz/ld*75;}
  const hidden=coverAt(P.x,P.z)||underTrees(P.x,P.z);h.spotted=Math.hypot(P.x-h.sx,P.z-h.sz)<9&&!hidden;return h.spotted;}
const _hTop=new THREE.Vector3(),_hBot=new THREE.Vector3();
function drawHeli(dt){if(!heli)return;const h=heli;h.g.position.set(h.x,h.y+Math.sin(clock*2)*.6,h.z);h.g.rotation.set(.12,h.h,0);h.rotor.rotation.y+=dt*28;h.tail.rotation.x+=dt*40;
  _hTop.set(h.x,h.y-1.8,h.z);_hBot.set(h.sx,.1,h.sz);h.beam.position.copy(_hTop).add(_hBot).multiplyScalar(.5);const dir=_hTop.sub(_hBot);const len=dir.length();
  h.beam.scale.set(1,len,1);h.beam.quaternion.setFromUnitVectors(UP,dir.normalize());h.spot.position.set(h.sx,.12,h.sz);
  spotMat.color.setHex(h.spotted?0xff5a6a:(THEME==='cozy'?0xffe680:0xfff6c8));
  if(AC&&state==='play'){h.thT-=dt;if(h.thT<=0){h.thT=.11;const d=Math.hypot(h.x-player.x,h.z-player.z);tone(68,.07,'sine',.05*clamp(1-d/260,0,1));}}}
// road pickups: 💰 cash bags, ⚡ nitro cans, 🔧 wrenches (repair + fix flat tyres)
const pickups=[];
const PUG={bag:new THREE.SphereGeometry(.75,14,10),can:new THREE.CylinderGeometry(.45,.45,1.3,12),ring:new THREE.RingGeometry(1.3,1.75,28),wH:new THREE.TorusGeometry(.5,.17,8,16,Math.PI*1.5),wS:new THREE.BoxGeometry(.28,1.5,.28),coin:new THREE.CylinderGeometry(.3,.3,.08,14)};
const PUM={cash:TM(std(),{color:0xd9a35f,emissive:0x3a2000},{color:0xffc020,emissive:0xff9a00,emissiveIntensity:.6}),nitro:TM(std(),{color:0x6bc8ff,emissive:0x0a2a4a},{color:0x22e4ff,emissive:0x22e4ff,emissiveIntensity:.8}),
  wrench:TM(std({metalness:.4,roughness:.4}),{color:0xc8cbd8,emissive:0x202030},{color:0xffffff,emissive:0xff4fd8,emissiveIntensity:.5})};
const PUR={};for(const [k,c] of [['cash',0xffd23a],['nitro',0x22b8ff],['wrench',0xff8a3a]])PUR[k]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.8,toneMapped:false,side:THREE.DoubleSide});
function placePickup(p){for(let k=0;k<30;k++){let x,z;
    if(Math.random()<.5){const i=Math.floor(Math.random()*N),j=Math.floor(Math.random()*(N+1));x=i*BL+rnd(rh(i)+6,BL-rh(i+1)-6);z=j*BL+rnd(-3.5,3.5);}
    else{const i=Math.floor(Math.random()*(N+1)),j=Math.floor(Math.random()*N);z=j*BL+rnd(rh(j)+6,BL-rh(j+1)-6);x=i*BL+rnd(-3.5,3.5);}
    if(player&&Math.hypot(x-player.x,z-player.z)<40)continue;if(pickups.some(o=>o!==p&&o.t<=0&&Math.hypot(o.x-x,o.z-z)<30))continue;p.x=x;p.z=z;break;}
  p.g.position.set(p.x,.95,p.z);p.g.visible=true;p.t=0;}
function makePickup(kind){const g=new THREE.Group(),item=new THREE.Group();g.add(item);
  if(kind==='cash'){const b=new THREE.Mesh(PUG.bag,PUM.cash);b.scale.set(1,.9,1);item.add(b);const k=new THREE.Mesh(PUG.can,PUM.cash);k.scale.set(.5,.25,.5);k.position.y=.75;item.add(k);
    const c=new THREE.Mesh(PUG.coin,goldMat);c.rotation.x=Math.PI/2;c.position.set(0,0,.72);item.add(c);}
  else if(kind==='nitro'){item.add(new THREE.Mesh(PUG.can,PUM.nitro));const t=new THREE.Mesh(boxG(.3,.3,.3),darkMat);t.position.y=.8;item.add(t);}
  else{const h=new THREE.Mesh(PUG.wH,PUM.wrench);h.position.y=.75;item.add(h);item.add(new THREE.Mesh(PUG.wS,PUM.wrench));item.rotation.z=.5;}
  const ring=new THREE.Mesh(PUG.ring,PUR[kind]);ring.rotation.x=-Math.PI/2;ring.position.y=-.85;g.add(ring);scene.add(g);
  const p={kind,g,item,x:0,z:0,t:0};placePickup(p);return p;}
function collect(p){p.g.visible=false;p.t=22+Math.random()*10;const P=player;
  burst(p.x,1,p.z,20,p.kind==='cash'?[0xffd23a,0xffffff]:p.kind==='nitro'?[0x22e4ff,0xffffff]:[0xff8a3a,0xffffff],5,4,10,.6);
  if(p.kind==='cash')bonus(20+Math.floor(Math.random()*5)*10,'💰 CASH');
  else if(p.kind==='nitro'){P.nitro=P.spec.nitroCap;pop('⚡ NITRO FULL');tone(990,.15,'sine',.07);}
  else{P.health=Math.min(P.spec.hp,P.health+P.spec.hp*.45);const was=P.popped;P.popped=false;rebuildMesh();pop(was?'🔧 TYRES FIXED':'🔧 REPAIRED');jingle([0,7],'triangle',.08);}}
// the paint shop: a new colour and the police lose track of you (costs cash; only when nobody is watching)
function finishPaint(){const cur=save.paint[save.sel];let i;do{i=Math.floor(Math.random()*PAINTS.length);}while(i===cur);save.paint[save.sel]=i;persist();rebuildMesh();
  if(job&&job.picked)heat=1;else{angry=false;heat=0;}
  timeSinceSeen=99;evaded=true;lastSeen={x:-999,z:-999};for(const c of cops)if(!c.parked){c.mode='wander';c.wp=null;}for(const b of [...blocks])removeBlock(b);
  burst(player.x,1.5,player.z,60,[0xff6fd0,0x6bd5ff,0xffd36b,0x9be3b0],6,5,8,1);
  msg(`🎨 Fresh ${PAINTS[i].n} paint! The police don't recognise you`,2.6);jingle([0,4,7,11,12],'triangle',.09,.08);}
function clearChase(){for(const b of [...blocks])removeBlock(b);for(const sp of [...spikes])removeSpike(sp);removeHeli();evaded=false;driftT=0;airT=0;}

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
    if(me.type==='player'){const mon=CARS[save.sel].kind==='monster'&&other.mass<2.5;
      if(imp>3){me.hitT=clock;driftT=0;}
      if(mon&&imp>5&&!(other.squash>0))crush(other);
      if(imp>5){me.health-=(imp-5)*0.6*me.spec.armour*(other.type==='cop'?COP_TYPES[other.ctype||'patrol'].dmg:1)*(mon?.25:1);shake=Math.max(shake,clamp(imp/35,0,.7));crashSnd(imp/45);}
      if(other.type==='cop'){if(imp>6)heat+=0.18;angry=true;timeSinceSeen=0;if(me.mass>=2&&imp>9&&other.mass<me.mass+.5){other.spin=Math.max(other.spin,2.6);if(!mon&&msgT<.5)msg('💪 Shoved!',1);}else if(imp>24&&other.mass<3){other.spin=Math.max(other.spin,1.6);}}
      if(other.type==='traffic'&&job&&job.picked&&imp>8)heat+=0.05;}
  }}

// ---------------- props ----------------
function stepProps(dt){
  const movers=[player,...cops,...traffic];
  for(const p of props){
    if(p.state===0){for(const c of movers){const dx=p.x-c.x,dz=p.z-c.z,rr=c.r+p.rad;if(dx*dx+dz*dz<rr*rr){const vx=c.vx+(c.kx||0),vz=c.vz+(c.kz||0),sp=Math.hypot(vx,vz);
        if(sp>3&&c.y<1.5){p.state=1;p.vx=vx*1.15+rnd(-2,2);p.vz=vz*1.15+rnd(-2,2);p.vy=4+sp*.25;p.sx=rnd(-8,8);p.sz=rnd(-8,8);
          if(c.type==='player'){tone(p.kind==='box'||p.kind==='barrier'?180:p.kind==='cone'?520:300,.12,'square',.05);const sl=p.kind==='barrier'?.8:.97;c.vx*=sl;c.vz*=sl;if(p.kind==='barrier'){c.health-=3*c.spec.armour;shake=Math.max(shake,.3);crashSnd(.25);}}
          if(p.kind==='hydrant')p.spray=5;}}}}
    if(p.state===1){p.vy-=25*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.m.rotation.x+=p.sx*dt;p.m.rotation.z+=p.sz*dt;
      if(p.y<p.m.userData.oy*.6){p.y=p.m.userData.oy*.6;p.vy*=-.35;p.vx*=.6;p.vz*=.6;p.sx*=.5;p.sz*=.5;if(Math.abs(p.vy)<1&&Math.hypot(p.vx,p.vz)<1){p.state=2;p.m.rotation.x=Math.PI/2*(Math.random()<.5?1:-1);p.m.rotation.z=0;}}
      p.m.position.set(p.x,p.y,p.z);}
    if(p.spray>0){p.spray-=dt;burst(p.m.position.x,.8,p.m.position.z,2,[0x8fd3ff,0xffffff],1.5,9,18,.9);}
  }}

// ---------------- main update ----------------
function update(dt){
  clock+=dt;const inp=playerInput();lookBack=!!key['b'];
  const P=player;let s=P.spec;
  if(P.popped){s=Object.assign({},s,{max:s.max*.62,grip:s.grip*.65,acc:s.acc*.75});inp.steer=clamp(inp.steer+Math.sin(clock*11)*.22,-1,1);}
  if(paintBusy>0){paintBusy-=dt;inp.gas=false;inp.brake=true;inp.nitro=false;if(Math.random()<.7)burst(P.x+rnd(-2,2),rnd(.5,2.5),P.z+rnd(-2,2),3,[0xff6fd0,0x6bd5ff,0xffd36b,0x9be3b0],2,2,2,.8);if(paintBusy<=0)finishPaint();}
  if(P.nitroOn)P.nitro=Math.max(0,P.nitro-dt);else P.nitro=Math.min(P.spec.nitroCap,P.nitro+P.spec.nitroRegen*dt);
  const r=stepCar(P,inp,s,dt);
  if(r.hit>6){const dmg=(r.hit-6)*0.35*P.spec.armour;P.health-=dmg;P.hitT=clock;driftT=0;shake=Math.max(shake,clamp(r.hit/40,0,.6));crashSnd(r.hit/50);burst(r.hx,1,r.hz,Math.min(26,r.hit|0),[0xffd35a,0xff8a3a,0xffffff],5,4,14,.5);
    if(job&&job.picked)heat+=0.02;}
  // skid marks
  if(P.onGround&&(Math.abs(P.vl)>4.5||(inp.brake&&P.vf>12))){const fx=Math.sin(P.h),fz=Math.cos(P.h);for(const sx of [-.95,.95])skid(P.x-fx*1.4-fz*sx,P.z-fz*1.4+fx*sx,P.h,P.y);
    if(Math.random()<.3)burst(P.x-fx*2,.3,P.z-fz*2,1,THEME==='cozy'?0xffffff:0x9b7bff,1,1.5,-.5,.7);}
  const spd=Math.hypot(P.vx,P.vz);
  // tricks: long drifts and big jumps pay
  if(P.onGround&&Math.abs(P.vl||0)>5.5&&spd>14)driftT+=dt;else if(driftT>0){if(driftT>1.1)bonus(Math.round(driftT*14),'🌀 DRIFT');driftT=0;}
  if(!P.onGround)airT+=dt;else if(airT>0){if(airT>.7)bonus(Math.round(airT*45),'🛫 BIG AIR');airT=0;}
  if(P.popped&&spd>8&&Math.random()<.5)burst(P.x+rnd(-1.2,1.2),.3,P.z+rnd(-1.2,1.2),2,[0xffd35a,0xff8a3a],3,2,12,.35);
  if(P.health<P.spec.hp*.5&&spd>10&&Math.random()<.06)burst(P.x,1,P.z,3,[0xffd35a,0xffffff],3,3,12,.4);
  dentCheck();
  // police
  const cs=COPSPEC();let seenNow=false;const chasing=!!((job&&job.picked)||angry);const myCover=coverAt(P.x,P.z);
  for(const c of [...cops]){
    if(c.squash>0)c.squash-=dt;
    const T=COP_TYPES[c.ctype||'patrol'],d=Math.hypot(P.x-c.x,P.z-c.z);
    const canSee=chasing&&d<190&&!(myCover&&!(coverAt(c.x,c.z)===myCover&&d<40))&&los(c.x,c.z,P.x,P.z);
    if(c.spin>0){c.spin-=dt;c.h+=dt*7*Math.min(1,c.spin);stepCar(c,{gas:false,brake:true,steer:0},cs,dt);c.sees=false;continue;}
    if(c.parked){c.sees=canSee;if(c.sees)seenNow=true;c.x+=c.vx*dt;c.z+=c.vz*dt;const k=Math.exp(-5*dt);c.vx*=k;c.vz*=k;c.vf=0;
      if(chasing&&d<16){c.wake=(c.wake||0)+dt;if(c.wake>1.2){c.parked=false;c.mode='chase';c.mass=T.mass;}}continue;}
    c.sees=canSee;if(c.sees){seenNow=true;c.mode='chase';}
    const ram=T.ram&&c.sees&&d<35;const spec={max:cs.max+T.max+(ram?4:0),acc:cs.acc+T.acc,grip:cs.grip,turn:cs.turn+T.turn};
    let tgt;
    if(c.sees){const lead=ram?0:(d<25?0.5:0.32);tgt=routeTo(c,P.x+P.vx*lead,P.z+P.vz*lead,true);}
    else if(chasing&&c.mode!=='wander'){tgt=routeTo(c,lastSeen.x,lastSeen.z,false);if(Math.hypot(lastSeen.x-c.x,lastSeen.z-c.z)<14)c.mode='wander';}
    else tgt=wander(c);
    const ri=stepCar(c,aiDrive(c,tgt[0],tgt[1],dt,c.sees||chasing),c.mode==='wander'&&!chasing?{max:16,acc:14,grip:8,turn:2.4}:spec,dt);
    if(ri.hit>32&&c.sees&&c.mass<3)c.spin=0.8;
  }
  if(updateHeli(dt))seenNow=true;
  if(seenNow){timeSinceSeen=0;lastSeen={x:P.x,z:P.z};}else timeSinceSeen+=dt;
  // out of sight for long enough: you lost them
  if(chasing){if(seenNow)evaded=false;else if(!evaded&&timeSinceSeen>=EVADE_T){evaded=true;if(job&&job.picked){heat=Math.max(1,heat-1);msg('😎 You lost them! Now sneak to the 🟢 hideout',2.2);}
    for(const c of cops)if(!c.parked)c.mode='wander';tone(660,.12,'triangle',.07);tone(880,.16,'triangle',.07,.1);}}
  // heat
  if(job&&job.picked){heat=Math.min(5,heat+dt/20);if(timeSinceSeen>7)heat=Math.max(1,heat-dt*.08);job.maxHeat=Math.max(job.maxHeat,heat);
    if(job.type==='hot'&&job.timer>0){job.timer-=dt;if(job.timer<=0){job.timer=0;msg('⏰ Too slow — the hot loot cooled off',2);}}}
  else if(angry){if(timeSinceSeen>8){angry=false;heat=0;msg('😮‍💨 They gave up',1.5);}}
  const st=Math.ceil(heat-0.001);
  // how many police cars are out
  const active=cops.filter(c=>!c.parked);
  const want=job&&job.picked?Math.min(10,2+Math.round(st*1.5)):3;
  spawnT-=dt;
  if(active.length<want&&spawnT<=0){const c=spawnCopNear(job&&job.picked?60:110,job&&job.picked?140:240);if(c){c.mode=chasing?'search':'wander';active.push(c);}spawnT=job&&job.picked?(st>=3?1.5:2.3):5;}
  for(const c of [...cops]){if(c.parked)continue;const d=Math.hypot(P.x-c.x,P.z-c.z);if((active.length>want&&d>200&&!c.sees)||d>420){removeCop(c);active.splice(active.indexOf(c),1);}}
  // roadblocks (3★) and spike strips (4★)
  if(job&&job.picked&&st>=3){rbT-=dt;if(rbT<=0)rbT=placeRoadblock()?14:3;}
  if(job&&job.picked&&st>=4){spikeT-=dt;if(spikeT<=0)spikeT=placeSpikes()?10:2;}
  for(const b of [...blocks]){b.t-=dt;const d=Math.hypot(P.x-b.i*BL,P.z-b.j*BL);if((b.t<=0&&d>90)||d>330||(!chasing&&d>60))removeBlock(b);}
  for(const sp of [...spikes]){sp.t-=dt;const hx=Math.abs(P.x-sp.x),hz=Math.abs(P.z-sp.z);
    if(P.y<.7&&(sp.alongX?(hx<1.5&&hz<sp.len/2):(hz<1.5&&hx<sp.len/2))){popTyres();removeSpike(sp);continue;}
    if(sp.t<=0)removeSpike(sp);}
  // traffic
  respT-=dt;if(respT<=0){respT=.5;for(const t of traffic)if(Math.hypot(t.x-P.x,t.z-P.z)>330)placeOnEdge(t,110,260);}
  const movers=[P,...cops,...traffic];
  for(const t of traffic){
    if(t.stun>0)t.stun-=dt;if(t.squash>0)t.squash-=dt;
    const [bi,bj]=t.b,[ai,aj]=t.a;let dx=bi-ai,dz=bj-aj;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const tx=bi*BL-dz*3.8,tz=bj*BL+dx*3.8;
    if(Math.hypot(tx-t.x,tz-t.z)<5){const opts=[[bi+1,bj],[bi-1,bj],[bi,bj+1],[bi,bj-1]].filter(([a,b])=>a>=0&&b>=0&&a<=N&&b<=N&&!(a===ai&&b===aj));t.a=t.b;t.b=opts[Math.floor(Math.random()*opts.length)];}
    let sp=t.speed,blockedBy=null;
    if(t.stun>0)sp=0;else{const fx=Math.sin(t.h),fz=Math.cos(t.h);
      for(const o of movers){if(o===t)continue;const ox=o.x-t.x,oz=o.z-t.z,ahead=ox*fx+oz*fz,side=Math.abs(-ox*fz+oz*fx);if(ahead>0&&ahead<3.2+t.r+o.r&&side<2.6){sp=0;blockedBy=o;break;}}
      const L=TLIGHTS.get(bi+','+bj);if(L&&sp>0){const ls=lightState(L,bi!==ai?'x':'z'),dn=Math.hypot(bi*BL-t.x,bj*BL-t.z),stop=Math.max(rh(bi),rh(bj))+5.5;if(ls!=='g'&&dn<stop+9&&dn>stop-1&&!(ls==='y'&&dn<stop+3))sp=0;}
      // jump out of the way when you come at them fast
      const px=P.x-t.x,pz=P.z-t.z,pa=px*fx+pz*fz,ps=-px*fz+pz*fx;if(spd>18&&pa>0&&pa<16&&Math.abs(ps)<3.5){const sg=ps>0?-1:1;t.kx+=-fz*sg*5*dt;t.kz+=fx*sg*5*dt;}}
    if(blockedBy===P){t.blockT+=dt;if(t.blockT>1.3){t.blockT=-2.5;if(Math.hypot(P.x-t.x,P.z-t.z)<45)honkTraffic(t);}}else if(t.blockT>0)t.blockT=0;
    const want2=Math.atan2(tx-t.x,tz-t.z);t.h+=clamp(wrap(want2-t.h),-2.4*dt,2.4*dt);
    t.cur=(t.cur||0)+(sp-(t.cur||0))*Math.min(1,dt*2);
    t.vx=Math.sin(t.h)*t.cur;t.vz=Math.cos(t.h)*t.cur;
    t.x+=(t.vx+t.kx)*dt;t.z+=(t.vz+t.kz)*dt;const k=Math.exp(-2.2*dt);t.kx*=k;t.kz*=k;
    t.y=heightAt(t.x,t.z);
    for(const b of query(t.x,t.z,t.r+1,near)){const qx=clamp(t.x,b.x0,b.x1),qz=clamp(t.z,b.z0,b.z1),ddx=t.x-qx,ddz=t.z-qz,d=Math.hypot(ddx,ddz);if(d<t.r&&d>1e-4){t.x+=ddx/d*(t.r-d);t.z+=ddz/d*(t.r-d);}}
  }
  // car vs car
  const all=[P,...cops,...traffic];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)carHit(all[i],all[j]);
  stepProps(dt);
  // near misses
  if(spd>18&&P.onGround)for(const o of all){if(o===P||o.parked)continue;const d=Math.hypot(o.x-P.x,o.z-P.z),R=P.r+o.r;
    if(d>R+.1&&d<R+1.7&&clock-(o.nmT||-9)>3&&clock-(P.hitT||-9)>.8){const rv=Math.hypot(P.vx-(o.vx||0)-(o.kx||0),P.vz-(o.vz||0)-(o.kz||0));if(rv>16){o.nmT=clock;bonus(o.type==='cop'?30:15,o.type==='cop'?'😎 CLOSE CALL':'💨 NEAR MISS');}}}
  // road pickups
  for(const p of pickups){if(p.t>0){p.t-=dt;if(p.t<=0)placePickup(p);continue;}if(P.y<2.2&&Math.hypot(P.x-p.x,P.z-p.z)<3.4)collect(p);}
  // paint shop
  if(paintBusy<=0&&Math.hypot(P.x-PAINTSHOP.x,P.z-PAINTSHOP.z)<6){
    if(chasing&&heat>0){const cost=60*Math.max(1,st);
      if(timeSinceSeen<2){if(msgT<.4)msg('👀 Not while they can see you — lose them first!',1.1);}
      else if(spd>7){if(msgT<.4)msg(`🎨 Stop here for a new paint job ($${cost})`,1.1);}
      else if(save.cash<cost){if(msgT<.4)msg(`🎨 A new paint job costs $${cost} — you have $${save.cash}`,1.4);}
      else{save.cash-=cost;persist();paintBusy=1.3;msg('🎨 Spraying…',1.3);tone(300,1.1,'sawtooth',.02);}}
    else if(msgT<.2)msg('🎨 Paint shop — come here when the police are after you',1.4);}
  // busted: a police car right next to you while you are nearly stopped
  let close=false;for(const c of cops)if(c.spin<=0&&Math.hypot(c.x-P.x,c.z-P.z)<9&&chasing)close=true;
  if(close&&spd<6&&paintBusy<=0)bustT+=dt;else bustT=Math.max(0,bustT-dt*.5);
  if(bustT>1.9)busted();
  if(P.health<=0){P.health=0;busted(job&&job.picked?`Your car broke down and the police caught your bandit.`:'Your car broke down.');}
  // pick up / deliver
  const q=curSpot();
  if(job&&q&&Math.hypot(P.x-q.px,P.z-q.pz)<6.5){
    if(job.type==='heist'&&!job.picked){if(spd<5){job.crack+=dt;if(job.crack>=2.2)board();}else{job.crack=Math.max(0,job.crack-dt);if(msgT<.5)msg('🛑 Stop in the ring to crack the truck!',1);}}
    else if(spd<14)board();else if(msgT<.5)msg('🐢 Slow down so they can hop in!',1);}
  else if(job&&job.crack>0)job.crack=Math.max(0,job.crack-dt*.5);
  if(job&&job.picked&&!curSpot()&&Math.hypot(P.x-job.hide.x,P.z-job.hide.z)<7){let watched=timeSinceSeen<2.5;for(const c of cops)if(Math.hypot(c.x-P.x,c.z-P.z)<35&&c.spin<=0)watched=true;
    if(watched){if(msgT<.5)msg('👀 The police are watching — lose them first!',1.2);}else deliver();}
}

// ---------------- drawing ----------------
const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();let camInit=false,fov=62;
// tall cars (monster truck, vans, the Bulldog) get the camera a bit further back and higher
const CAM_K={monster:[1.35,2.4],truck:[1.15,.8],van:[1.12,1],icecream:[1.12,1.6]};
function camExtra(){return CAM_K[CARS[save.sel].kind]||[1,0];}
function placeCar(c,dt){const m=c.mesh;m.position.set(c.x,c.y,c.z);
  const roll=clamp(-(c.vl||0)*0.012,-.12,.12),pitch=c.onGround?0:clamp(-c.vy*0.02,-.35,.35);m.rotation.set(0,c.h,0);m.rotation.order='YXZ';m.rotation.x=pitch;m.rotation.z=roll;
  m.scale.y=c.squash>0?.42:1;
  const wr=m.userData.wr||.46,vf=c.vf!==undefined?c.vf:(c.cur||0);c.wheelRot=(c.wheelRot||0)+vf*dt/wr;
  for(const w of m.userData.wheels){w.spin.rotation.x=c.wheelRot;if(w.front)w.p.rotation.y=-(c.steer||0)*.45;if(c.type==='player'){w.p.scale.y=c.popped?.72:1;w.p.position.y=c.popped?wr*.78:wr;}}
  if(m.userData.flame){m.userData.flame.visible=!!c.nitroOn;if(c.nitroOn)m.userData.flame.scale.set(1,1+Math.random()*.6,1);}
  if(m.userData.tail)m.userData.tail.emissiveIntensity=(c.type==='player'&&playerInput().brake)?2:.4;}
function drawHud(){
  const P=player;$('cash').textContent='$'+save.cash.toLocaleString();
  const hs=Math.ceil(heat-0.001);let st='';for(let i=0;i<5;i++)st+=i<hs?'<b>★</b>':'☆';$('stars').innerHTML=st;$('stars').classList.toggle('flash',timeSinceSeen<1&&hs>0);
  $('speed').innerHTML=Math.round(Math.hypot(P.vx,P.vz)*3.6)+' <small>km/h</small>';
  $('hp').firstChild.style.width=clamp(P.health/P.spec.hp*100,0,100)+'%';$('nos').firstChild.style.width=clamp(P.nitro/P.spec.nitroCap*100,0,100)+'%';
  const b=$('bust');if(bustT>0.15){b.style.display='block';b.textContent='🚔 Getting caught… '+Math.round(bustT/1.9*100)+'%  — drive!';}else b.style.display='none';
  if(job)updateJobHud();
  const chasing=state==='play'&&((job&&job.picked)||angry),ev=$('evade');
  if(chasing&&(timeSinceSeen>.4||evaded)){ev.style.display='flex';ev.style.setProperty('--p',evaded?100:Math.round(clamp(timeSinceSeen/EVADE_T,0,1)*100));ev.lastChild.textContent=evaded?'😎 Lost them':'🫥 Out of sight…';}else ev.style.display='none';
  $('flat').style.display=P.popped?'block':'none';
  const ck=$('crack');if(job&&job.type==='heist'&&!job.picked&&job.crack>0){ck.style.display='block';ck.textContent='🔓 Cracking the truck… '+Math.round(job.crack/2.2*100)+'%';}else ck.style.display='none';
  const hb=$('heliTag');hb.style.display=heli&&!heli.leave?'block':'none';if(heli)hb.textContent=heli.spotted?'🚁 SPOTLIGHT ON YOU — hide!':'🚁 Helicopter overhead';hb.classList.toggle('hot',!!(heli&&heli.spotted));}
// minimap: the town turns with you, your way is up
const mapC=$('map'),mctx=mapC.getContext('2d');let mapBase=null;const MS=0.6,MM=60;
function buildMapBase(){const cz=THEME==='cozy';const c=document.createElement('canvas');c.width=c.height=Math.ceil((WORLD+MM*2)*MS);const g=c.getContext('2d');
  g.fillStyle=cz?'#bfe6b4':'#0b0f24';g.fillRect(0,0,c.width,c.height);
  g.fillStyle=cz?'#f2e6d6':'#25263f';for(let i=0;i<N;i++)for(let j=0;j<N;j++){const [x0,z0,x1,z1]=blockBounds(i,j);g.fillRect((x0+MM)*MS,(z0+MM)*MS,(x1-x0)*MS,(z1-z0)*MS);}
  g.fillStyle=cz?'#9d97ad':'#4b4f7a';for(let k=0;k<=N;k++){g.fillRect((k*BL-rh(k)+MM)*MS,(-11+MM)*MS,rh(k)*2*MS,(WORLD+22)*MS);g.fillRect((-11+MM)*MS,(k*BL-rh(k)+MM)*MS,(WORLD+22)*MS,rh(k)*2*MS);}
  const col={cover:cz?'#c9bfe0':'#3a3f7a',paint:'#ff6fd0',b:cz?'#f3b9a4':'#7a3cff',park:cz?'#8fd58a':'#0f5a4a',water:cz?'#8fd3ff':'#1a3cff',plaza:cz?'#e8d3c0':'#2f2a55',hide:'#3fdc7a',garage:'#ef8a5a',ramp:cz?'#ff9a6a':'#ff4fd8'};
  for(const b of mapBits){g.fillStyle=col[b.t];g.fillRect((b.x0+MM)*MS,(b.z0+MM)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS);}
  mapBase=c;}
function drawMap(){const P=player,W=mapC.width,R=W/2,k=W/2/150;const ch=Math.cos(P.h),sh=Math.sin(P.h);
  mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,W,W);mctx.save();mctx.beginPath();mctx.arc(R,R,R,0,Math.PI*2);mctx.clip();
  const a=-k*ch/MS,c=k*sh/MS,e=R+k*(ch*(MM+P.x)-sh*(MM+P.z)),b=-k*sh/MS,d=-k*ch/MS,f=R+k*(sh*(MM+P.x)+ch*(MM+P.z));
  mctx.setTransform(a,b,c,d,e,f);mctx.drawImage(mapBase,0,0);mctx.setTransform(1,0,0,1,0,0);
  const to=(x,z,edge)=>{const dx=x-P.x,dz=z-P.z;let u=-dx*ch+dz*sh,v=-(dx*sh+dz*ch);u*=k;v*=k;const l=Math.hypot(u,v);if(edge&&l>R-10){u*=(R-10)/l;v*=(R-10)/l;}return[R+u,R+v];};
  const dot=(x,z,col,r,edge,ring)=>{const [u,v]=to(x,z,edge);mctx.fillStyle=col;mctx.beginPath();mctx.arc(u,v,r,0,7);mctx.fill();if(ring){mctx.strokeStyle='#fff';mctx.lineWidth=2;mctx.stroke();}};
  for(const t of traffic)dot(t.x,t.z,THEME==='cozy'?'#9a8fb3':'#5a5f99',3);
  for(const p of pickups)if(p.t<=0)dot(p.x,p.z,p.kind==='cash'?'#ffd23a':p.kind==='nitro'?'#22b8ff':'#ff8a3a',3.2);
  for(const sp of spikes)dot(sp.x,sp.z,'#ffb020',4);
  dot(PAINTSHOP.x,PAINTSHOP.z,'#ff6fd0',4);
  if(job){for(let i=job.idx+1;i<job.spots.length;i++)dot(job.spots[i].px,job.spots[i].pz,'#ffe9a0',5,true);const q=curSpot();
    if(q)dot(q.px,q.pz,'#ffd23a',8,true,true);else if(job.picked)dot(job.hide.x,job.hide.z,'#3fdc7a',9,true,true);}
  if(heli){const [u,v]=to(heli.sx,heli.sz,true);mctx.strokeStyle=heli.spotted?'#ff2a3a':'#fff3a0';mctx.lineWidth=2;mctx.beginPath();mctx.arc(u,v,9*k,0,7);mctx.stroke();dot(heli.x,heli.z,'#7a3cff',6,true,true);}
  const fl=Math.floor(clock*6)%2;for(const c of cops)dot(c.x,c.z,c.sees?(fl?'#ff2a3a':'#2a6bff'):'#ff8a9a',6,true,true);
  mctx.fillStyle=THEME==='cozy'?'#22325e':'#ffffff';mctx.beginPath();mctx.moveTo(R,R-10);mctx.lineTo(R+7,R+8);mctx.lineTo(R,R+4);mctx.lineTo(R-7,R+8);mctx.closePath();mctx.fill();
  mctx.restore();}
function drawFrame(dt){
  const P=player;
  for(const c of [P,...cops,...traffic])placeCar(c,dt);
  updateArrows(dt);updateLights();drawHeli(dt);
  {const on=Math.floor(clock*7)%2;LB_R.emissiveIntensity=on?3:.2;LB_B.emissiveIntensity=on?.2:3;}
  for(const p of pickups)if(p.g.visible){p.item.rotation.y+=dt*2.2;p.g.position.y=.95+Math.sin(clock*3+p.x)*.2;}
  paintRing.rotation.z+=dt;paintRing.scale.setScalar(1+Math.sin(clock*4)*.05);
  pickMarker.rotation.y+=dt;hideMarker.rotation.y-=dt;const pul=1+Math.sin(clock*4)*.05;pickMarker.scale.set(pul,1,pul);hideMarker.scale.set(pul,1,pul);
  for(const crook of crooks)if(crook.visible){crook.position.y=0.03+Math.abs(Math.sin(clock*5+crook.position.x))*.25;crook.rotation.z=Math.sin(clock*5)*.08;
    const rr=crook.userData.run;if(rr){rr.t+=dt;crook.position.x+=(rr.x-crook.position.x)*dt*2;crook.position.z+=(rr.z-crook.position.z)*dt*2;crook.rotation.y=Math.atan2(rr.x-crook.position.x,rr.z-crook.position.z);if(rr.t>1.6){crook.visible=false;crook.userData.run=null;}}}
  for(const c of clouds.children){c.position.x+=c.userData.v*dt;if(c.position.x>900)c.position.x=-400;}
  // smoke when the car is hurt
  if(P.health<P.spec.hp*.5&&Math.random()<(P.health<P.spec.hp*.25?.6:.2))burst(P.x+Math.sin(P.h)*1.6,1.4,P.z+Math.cos(P.h)*1.6,1,P.health<P.spec.hp*.25?[0x444444,0x666666]:[0x888888,0xaaaaaa],.8,3,-1,1.2);
  stepParts(dt);
  // camera
  if(state==='title'){const a=clock*.08;camera.position.set(WORLD/2+Math.cos(a)*260,150,WORLD/2+Math.sin(a)*260);camera.lookAt(WORLD/2,0,WORLD/2);camInit=false;}
  else if(topDown){camera.position.set(P.x,90,P.z+1);camera.lookAt(P.x,0,P.z);}
  else{const fx=Math.sin(P.h),fz=Math.cos(P.h),sp=Math.hypot(P.vx,P.vz);
    const ck=camExtra(),tall=camera.aspect<1?1.55:1,dist=(8.5+sp*.07)*tall*ck[0],hgt=(3.8+sp*.02)*(tall>1?1.4:1)+ck[1];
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
  const max={max:60,acc:36,grip:10,hp:270};
  $('gCars').innerHTML=Object.entries(CARS).map(([id,c])=>{const own=save.owned[id],sel=save.sel===id;const col='#'+carCols(id)[THEME].toString(16).padStart(6,'0');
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
    if(save.cash<cost){msg(`Need $${(cost-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=cost;u[k]++;persist();buildPlayer(true);jingle([0,7,12],'triangle',.1);renderGarage();});
  const cur=save.paint[save.sel],hex=v=>'#'+v.toString(16).padStart(6,'0');$('gPaintTitle').textContent='Paint for '+CARS[save.sel].name+' (free)';
  $('gPaint').innerHTML=`<button data-p="-1" class="${cur==null?'on':''}" title="Original" style="background:${hex(CARS[save.sel][THEME])}">★</button>`+PAINTS.map((p,i)=>`<button data-p="${i}" class="${cur===i?'on':''}" title="${p.n}" style="background:${hex(p[THEME])}"></button>`).join('');
  [...document.querySelectorAll('#gPaint button')].forEach(b=>b.onclick=()=>{const i=+b.dataset.p;if(i<0)delete save.paint[save.sel];else save.paint[save.sel]=i;persist();buildPlayer(true);renderGarage();tone(700,.08,'triangle',.06);});}
function closeGarage(){$('garage').classList.remove('on');player.health=player.spec.hp;player.nitro=player.spec.nitroCap;player.popped=false;rebuildMesh();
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
spawnTraffic();for(const [kind,n] of [['cash',7],['nitro',4],['wrench',3]])for(let k=0;k<n;k++)pickups.push(makePickup(kind));
for(let k=0;k<2;k++){const c=spawnCopNear(100,300,'patrol');if(c)c.mode='wander';}
// test hooks (used by the automatic tests)
window.__sr={get state(){return state;},get player(){return player;},get job(){return job;},get cops(){return cops;},get heat(){return heat;},set heat(v){heat=v;},save:()=>save,
  start(){$('playBtn').onclick();},teleport(x,z,h){Object.assign(player,{x,z,h:h||0,vx:0,vz:0});camInit=false;},forcePickup(){const q=curSpot();if(q){this.teleport(q.px,q.pz,0);}},
  get traffic(){return traffic;},get blocks(){return blocks;},get spikes(){return spikes;},get heli(){return heli;},get pickups(){return pickups;},get lights(){return TLIGHTS;},get evaded(){return evaded;},
  get timeSinceSeen(){return timeSinceSeen;},get paintShop(){return PAINTSHOP;},get cover(){return COVER;},get parkTrees(){return parkTrees;},get props(){return props;},
  newJob(t){forceType=t||null;job=null;newJob(t);forceType=null;},spawnCop(type,d){return spawnCopNear(d||40,(d||40)+60,type);},placeRoadblock,placeSpikes,lightState,coverAt,
  give(n){save.cash+=n;persist();},clock:()=>clock,crush,renderGarage,closeGarage,paintBusy:()=>paintBusy,
  set topDown(v){topDown=v;},hideNow(){timeSinceSeen=99;for(const c of [...cops])removeCop(c);},openGarage,setTheme,busted,update};
requestAnimationFrame(loop);
})();
