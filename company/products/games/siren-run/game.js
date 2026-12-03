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
  pip:{name:'Pip',desc:'A tiny bubble car. Cheap, nippy, squeezes through anything.',price:400,max:33,acc:24,grip:8,turn:3.1,mass:.7,hp:70,r:1.7,kind:'micro',cozy:0xffe36b,space:0xffe14f},
  zippy:{name:'Zippy',desc:'Light, quick, turns on a coin.',price:1500,max:41,acc:25,grip:8.5,turn:2.8,mass:0.9,hp:80,r:2.1,kind:'sport',cozy:0x8fd3ff,space:0x22e4ff},
  dash:{name:'Dash',desc:'Delivery van. Roomy and sturdy.',price:2500,rank:2,max:36,acc:19,grip:7.2,turn:2.2,mass:2,hp:170,r:2.4,kind:'van',cozy:0xa8e0c8,space:0x22ffc8},
  bulldog:{name:'Bulldog',desc:'Heavy truck — shoves police cars away.',price:4000,rank:3,max:35,acc:17,grip:7,turn:2.1,mass:3,hp:230,r:2.7,kind:'truck',cozy:0xffc36b,space:0xffb020},
  rally:{name:'Mudlark',desc:'Rally car — keeps its grip in the rain and slides beautifully.',price:3500,max:40,acc:26,grip:8.6,turn:2.7,mass:1.1,hp:120,r:2.1,kind:'rally',rainGrip:true,cozy:0x7fd0c0,space:0x22ffc8},
  thunder:{name:'Thunder',desc:'Muscle car. Big engine, loves to slide.',price:6500,rank:4,max:47,acc:28,grip:6.5,turn:2.4,mass:1.4,hp:130,r:2.2,kind:'muscle',cozy:0xb69cff,space:0x9b5bff},
  brute:{name:'Brute',desc:'Monster truck — giant wheels squash small cars flat.',price:9000,rank:5,max:40,acc:24,grip:7.5,turn:2.3,mass:3.2,hp:260,r:2.6,kind:'monster',cozy:0xff9a6b,space:0xff6a00},
  duke:{name:'Duke',desc:'Getaway limo. Long, heavy and very tough — bandits ride in style.',price:5500,max:38,acc:19,grip:7.4,turn:2,mass:2.4,hp:220,r:2.6,kind:'limo',cozy:0x5a6088,space:0x3a3fff},
  hotrod:{name:'Hot Rod',desc:'Big engine sticking out, fat back wheels. Rockets off the line.',price:8000,max:46,acc:33,grip:6.8,turn:2.4,mass:1.3,hp:120,r:2.2,kind:'hotrod',cozy:0xff6f5a,space:0xff2f6d},
  viper:{name:'Viper',desc:'Low wedge sports car with a big wing. Sticks to the road.',price:10500,max:52,acc:31,grip:9.4,turn:2.8,mass:1,hp:100,r:2.1,kind:'wedge',cozy:0xff9a3a,space:0xff6a00},
  comet:{name:'Comet',desc:'The fastest car in town.',price:12000,rank:7,max:55,acc:34,grip:9,turn:2.7,mass:1,hp:100,r:2.1,kind:'super',cozy:0x9be3b0,space:0x39ff88},
  hover:{name:'Skyglide',desc:'Hover car — floats on glowing pads, glides over spikes.',price:16000,max:54,acc:32,grip:8.2,turn:2.9,mass:1,hp:110,r:2.1,kind:'hover',hover:true,cozy:0xd0b8ff,space:0xff4fd8},
  starlight:{name:'Starlight',desc:'The gold star car. Find all 20 hidden ⭐ gold stars to unlock it.',price:0,stars:20,max:57,acc:36,grip:9.6,turn:2.9,mass:1.1,hp:150,r:2.1,kind:'super',cozy:0xffd35a,space:0xffc020},
};
const UPS={speed:['⚙️','Engine'],grip:['🛞','Tyres'],armour:['🛡️','Armour'],nitro:['⚡','Nitro']};
const UP_COST=[250,650,1500];
let save={cash:0,owned:{bubble:true},sel:'bubble',up:{},jobs:0,bestHeat:0,paint:{},gad:{},xp:0,stats:{},found:[],ach:{},used:{}};
try{const s=JSON.parse(localStorage.getItem('sirenrun.save')||'null');if(s&&typeof s==='object')save=Object.assign(save,s);}catch(e){}
for(const k of ['paint','gad','stats','ach','used','owned','up'])if(!save[k]||typeof save[k]!=='object'||Array.isArray(save[k]))save[k]={};if(!Array.isArray(save.found))save.found=[];if(!(save.xp>=0))save.xp=0;save.owned.bubble=true;if(!CARS[save.sel])save.sel='bubble';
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
function paintSky(a,b,c){const top=new THREE.Color(a),mid=new THREE.Color(b),bot=new THREE.Color(c);
  const p=skyGeo.attributes.position,cols=[];for(let i=0;i<p.count;i++){const y=p.getY(i)/1200;const c=y>0.15?mid.clone().lerp(top,Math.min(1,(y-0.15)/0.6)):bot.clone().lerp(mid,clamp((y+0.1)/0.25,0,1));cols.push(c.r,c.g,c.b);}
  skyGeo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));}
// stars + planet for Space, clay clouds for Cozy
const stars=(()=>{const g=new THREE.BufferGeometry(),a=[];for(let i=0;i<1600;i++){const t=Math.random()*Math.PI*2,u=Math.random()*0.95+0.05,r=1100;a.push(Math.cos(t)*Math.sqrt(1-u*u)*r,u*r,Math.sin(t)*Math.sqrt(1-u*u)*r);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false}));})();
scene.add(stars);
const planet=new THREE.Group();{const s=new THREE.Mesh(new THREE.SphereGeometry(90,32,20),new THREE.MeshBasicMaterial({color:0x7a3cff,fog:false}));
  const ring=new THREE.Mesh(new THREE.RingGeometry(120,160,48),new THREE.MeshBasicMaterial({color:0x22e4ff,side:THREE.DoubleSide,transparent:true,opacity:.55,fog:false}));ring.rotation.x=1.2;
  planet.add(s,ring);planet.position.set(-500,420,-800);scene.add(planet);}
const cloudMat=std({color:0xffffff,roughness:1});const clouds=new THREE.Group();{const m=cloudMat;for(let i=0;i<14;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(rnd(10,18),14,10),m);s.position.set(k*14-28+rnd(-4,4),rnd(-3,5),rnd(-6,6));c.add(s);}
  c.position.set(rnd(-300,800),rnd(130,190),rnd(-300,800));c.userData.v=rnd(2,5);clouds.add(c);}scene.add(clouds);}
function applyLights(){applyDay();}
function applyLightsOld(){
  const cz=THEME==='cozy';
  hemi.color.setHex(cz?0xfff4e0:0x5a66ff);hemi.groundColor.setHex(cz?0xb9d7a0:0x150828);hemi.intensity=(cz?0.85:1.0)*Math.PI;
  sun.color.setHex(cz?0xfff1d6:0x9aa8ff);sun.intensity=(cz?1.15:0.6)*Math.PI;
  scene.fog.color.setHex(cz?0xd6eeff:0x120a2e);scene.fog.near=cz?240:160;scene.fog.far=cz?760:620;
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
const winWarm=canvasTex(512,384,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const cols=['#ffd27a','#ffe7b0','#ffb86b','#fff1cf'];
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){if(Math.random()<.4)continue;g.fillStyle=cols[(x+y*3)%cols.length];g.fillRect(x*128+36,y*96+24,56,44);}});
winWarm.repeat.set(0.25,0.25);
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
const bldMats=PAL.cozy.map((c,i)=>TM(std({roughness:.9}),{color:c,map:winCozy,emissiveMap:winWarm,emissive:0x000000},{color:PAL.space[i],map:winSpace,emissiveMap:winGlow,emissive:0xffffff,emissiveIntensity:1.1}));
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
const PROP_GEO={board:new THREE.BoxGeometry(5.4,3.2,.3),cone:new THREE.ConeGeometry(.45,1.1,10),box:new THREE.BoxGeometry(1.4,1.4,1.4),hydrant:new THREE.CylinderGeometry(.35,.42,1.1,10),barrier:new THREE.BoxGeometry(4.2,1.1,.35)};
const PROP_OY={board:1.9,cone:.55,box:.7,hydrant:.55,barrier:.6};
function addProp(kind,x,z,rot){const m=new THREE.Mesh(PROP_GEO[kind],propMats[kind]||propMats.box);m.userData.oy=PROP_OY[kind];
  m.position.set(x,m.userData.oy,z);if(rot)m.rotation.y=rot;m.castShadow=true;scene.add(m);
  const p={kind,m,x,y:m.userData.oy,z,vx:0,vy:0,vz:0,sx:0,sz:0,state:0,spray:0,rad:kind==='barrier'?2.2:kind==='board'?2.7:.6};props.push(p);return p;}
function removeProp(p){const i=props.indexOf(p);if(i<0)return;scene.remove(p.m);props.splice(i,1);}

// ---------------- city ----------------
// 2026-12-03 "make town bigger": 12×12 blocks with districts (downtown towers, docks, factories, a suburb with hump-back streets),
// and outside the highway a countryside loop road through the desert, over a bay on three bridges, past a barn hideout.
const N=12,BL=64,WORLD=N*BL;
const rh=k=>(k===0||k===N)?11:7;           // half road width (the outer ring is the highway)
const OUT=150,LOOP0=-OUT,LOOP1=WORLD+OUT,LRH=8;          // countryside loop: centre lines and half width
const BAY={x0:WORLD+34,x1:WORLD+112,z0:-900,z1:WORLD+900};  // the bay east of town
const BRIDGES=[LOOP0,WORLD/2,LOOP1];                       // z of the three roads over the bay
const solids=[],CELL=32,grid=new Map();
function addSolid(b){solids.push(b);for(let x=Math.floor(b.x0/CELL);x<=Math.floor(b.x1/CELL);x++)for(let z=Math.floor(b.z0/CELL);z<=Math.floor(b.z1/CELL);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}}
let qstamp=0;
function query(x,z,r,out){qstamp++;out.length=0;for(let cx=Math.floor((x-r)/CELL);cx<=Math.floor((x+r)/CELL);cx++)for(let cz=Math.floor((z-r)/CELL);cz<=Math.floor((z+r)/CELL);cz++){const a=grid.get(cx+','+cz);if(!a)continue;for(const b of a)if(b._q!==qstamp){b._q=qstamp;out.push(b);}}return out;}
function insideSolid(x,z){const a=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!a)return null;for(const b of a)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return b;return null;}
function los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/4);for(let i=1;i<n;i++){const t=i/n,b=insideSolid(ax+(bx-ax)*t,az+(bz-az)*t);if(b&&b.h>2)return false;}return true;}

// static scenery is merged into one mesh per material per 192 m chunk (few draw calls); far chunks are hidden
const BATCH=new Map(),CH=128,chunkMeshes=[];const CULL_D=600;   // chunks further than this are hidden (deep in the fog anyway)
let FLAT=[];   // flat ground layers draw after buildings so hidden ground is skipped
function addStatic(geo,mat,x,y,z,ry,shadow){const g=geo.index?geo.toNonIndexed():geo.clone();if(ry)g.rotateY(ry);g.translate(x,y,z);
  const line=!!mat.isLineBasicMaterial;if(!line&&!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const cx=Math.floor(x/CH),cz=Math.floor(z/CH),k=mat.uuid+'|'+cx+','+cz+'|'+(shadow===false?0:1);
  let b=BATCH.get(k);if(!b){b={mat,list:[],x:(cx+.5)*CH,z:(cz+.5)*CH,shadow:shadow!==false,line};BATCH.set(k,b);}b.list.push(g);}
function flushStatic(){for(const b of BATCH.values()){const names=b.line?['position']:['position','normal','uv'];let n=0;for(const g of b.list)n+=g.attributes.position.count;
    const out=new THREE.BufferGeometry();
    for(const nm of names){const sz=nm==='uv'?2:3,arr=new Float32Array(n*sz);let o=0;for(const g of b.list){const a=g.attributes[nm];if(a)arr.set(a.array.subarray(0,a.count*sz),o);o+=g.attributes.position.count*sz;}out.setAttribute(nm,new THREE.BufferAttribute(arr,sz));}
    out.computeBoundingSphere();const m=b.line?new THREE.LineSegments(out,b.mat):new THREE.Mesh(out,b.mat);if(!b.line){m.castShadow=b.shadow;m.receiveShadow=true;m.renderOrder=b.mat===groundMat?3:FLAT.includes(b.mat)?2:0;}
    (b.line?neonGroup:scene).add(m);const bs=out.boundingSphere;chunkMeshes.push({m,x:bs.center.x,z:bs.center.z,r:bs.radius});for(const g of b.list)g.dispose();}BATCH.clear();}

function boxUV(geo,w,h,d){const uv=geo.attributes.uv;for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;let u=uv.getX(i),vv=uv.getY(i);
  if(f===2||f===3){uv.setXY(i,0.02,0.05);continue;} const span=(f<2)?d:w;uv.setXY(i,u*span/8,vv*h/6);}uv.needsUpdate=true;}
const mapBits=[];   // for the minimap: {t:'b'|'park'|'water'|'hide'|'garage', x0,z0,x1,z1}
function building(x0,z0,x1,z1,h,mi,mat){const w=x1-x0,d=z1-z0;const g=new THREE.BoxGeometry(w,h,d);boxUV(g,w,h,d);const px=(x0+x1)/2,pz=(z0+z1)/2;
  addStatic(g,mat||bldMats[mi],px,h/2,pz);
  addStatic(boxG(w-1.4,0.6,d-1.4),roofMat,px,h+0.3,pz,0,false);
  if(Math.random()<.5)addStatic(boxG(3,1.6,3),poleMat,px+rnd(-w/4,w/4),h+1.2,pz+rnd(-d/4,d/4),0,false);
  addStatic(new THREE.EdgesGeometry(g),neonMats[mi%2],px,h/2,pz);
  addSolid({x0,z0,x1,z1,h});mapBits.push({t:'b',x0,z0,x1,z1});}
function plane(w,d,mat,x,y,z,rotY){const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);if(rotY)g.rotateY(rotY);addStatic(g,mat,x,y,z,0,false);}
function roadStrip(x0,z0,x1,z1,mat,alongX){const len=alongX?x1-x0:z1-z0,wid=alongX?z1-z0:x1-x0;const g=new THREE.PlaneGeometry(len,wid);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/16);g.rotateX(-Math.PI/2);if(!alongX)g.rotateY(Math.PI/2);
  addStatic(g,mat,(x0+x1)/2,0.03,(z0+z1)/2,0,false);}
const trunkGeo=new THREE.CylinderGeometry(0.35,0.5,3,7),leafGeos=[0,1,2].map(k=>new THREE.SphereGeometry(1.8-k*0.35,8,6));
function tree(x,z,s){s=s||1;const t=trunkGeo.clone();t.scale(s,s,s);addStatic(t,trunkMat,x,1.5*s,z);
  const lm=leafMats[Math.random()<.5?0:1];for(let k=0;k<3;k++){const c=leafGeos[k].clone();c.scale(s,s,s);addStatic(c,lm,x+rnd(-.6,.6)*s,(3.6+k*1.3)*s,z+rnd(-.6,.6)*s);}
  addSolid({x0:x-.7,z0:z-.7,x1:x+.7,z1:z+.7,h:6});}
function sign(text,x,y,z,rotY,col){const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='900 78px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+4);});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(12,3),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=rotY;scene.add(m);return m;}

// district materials
const towerTex=(sp,glow)=>canvasTex(128,96,(g,w,h)=>{g.fillStyle=glow?'#000':sp?'#2a3a6a':'#f4f7fb';g.fillRect(0,0,w,h);
  for(let x=0;x<4;x++)for(let y=0;y<3;y++){g.fillStyle=glow?(Math.random()<.5?'#22e4ff':'#000'):sp?'#10183a':(y===1?'#bfe2f8':'#a9d3f0');g.fillRect(x*32+3,y*32+3,26,26);}});
const towerMats=[[0xffffff,0x6a7fd8],[0xe6fff6,0x2f6f8f],[0xfff0f6,0x6a3f9f]].map(([c,s])=>TM(std({roughness:.35,metalness:.2}),{color:c,map:towerTex(false),emissiveMap:null,emissive:0},{color:s,map:towerTex(true),emissiveMap:towerTex(true,true),emissive:0xffffff,emissiveIntensity:.9}));
const houseRoofMats=[[0xe0705a,0xff4fd8],[0x6a8fd8,0x22e4ff],[0x8a6a5a,0x9b5bff]].map(([c,s])=>TM(std(),{color:c,emissive:0},{color:0x1a1438,emissive:s,emissiveIntensity:.35}));
const hedgeMat=TM(std({roughness:1}),{color:0x6fbf6a,emissive:0},{color:0x0d2a2c,emissive:0x0a8a6a,emissiveIntensity:.3});
const fenceMat=TM(std(),{color:0xffffff,emissive:0},{color:0x22e4ff,emissive:0x22e4ff,emissiveIntensity:.6});
const factoryMat=TM(std({roughness:.9}),{color:0xc9b8a8,map:winCozy,emissiveMap:null,emissive:0},{color:0x2a2f4a,map:winSpace,emissiveMap:winGlow,emissive:0xffffff,emissiveIntensity:.6});
const tankMat=TM(std({roughness:.5,metalness:.3}),{color:0xe8e4ea,emissive:0},{color:0x1c2140,emissive:0x22e4ff,emissiveIntensity:.15});
const brickMat=TM(std(),{color:0xb86a5a,emissive:0},{color:0x2a1438,emissive:0xff4f6d,emissiveIntensity:.2});
const contTex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#0002';for(let i=0;i<w;i+=8)g.fillRect(i,0,3,h);g.fillStyle='#0003';g.fillRect(0,0,w,3);g.fillRect(0,h-3,w,3);});
contTex.repeat.set(4,1);
const contMats=[[0xff8a6a,0xff4fd8],[0x6ab8ff,0x22e4ff],[0x8fdc7a,0x39ff88],[0xffd36b,0xffb020],[0xb69cff,0x9b5bff]].map(([c,s])=>TM(std(),{color:c,map:contTex,emissiveMap:null,emissive:0},{color:new THREE.Color(s).multiplyScalar(.3).getHex(),map:contTex,emissiveMap:contTex,emissive:s,emissiveIntensity:.35}));
const craneMat=TM(std(),{color:0xffc43a,emissive:0},{color:0x3a2a10,emissive:0xffb020,emissiveIntensity:.6});
const sandMat=TM(std({roughness:1}),{color:0xf1d9a2,emissive:0},{color:0x140c28,emissive:0x12061e});
const cactusMat=TM(std({roughness:1}),{color:0x7fbf6a,emissive:0},{color:0x0d2a2c,emissive:0x39ff88,emissiveIntensity:.25});
const rockMat=TM(std({roughness:1}),{color:0xd8b48a,emissive:0},{color:0x2a1f44,emissive:0x2a0d5a,emissiveIntensity:.3});
const stoneMat=TM(std({roughness:1}),{color:0xcfc6d6,emissive:0},{color:0x1c1b36,emissive:0x22e4ff,emissiveIntensity:.12});
const barnMat=TM(std(),{color:0xd8544a,emissive:0},{color:0x3a0f2a,emissive:0xff4f6d,emissiveIntensity:.3});
const fieldTex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#b9e08a';g.fillRect(0,0,w,h);g.fillStyle='#9ccc6e';for(let i=0;i<w;i+=16)g.fillRect(i,0,8,h);});fieldTex.repeat.set(12,8);
const fieldMat=TM(std({roughness:1}),{color:0xffffff,map:fieldTex,emissive:0},{color:0x0d2a2c,map:fieldTex,emissive:0x04201f});
const rampMat=TM(std(),{color:0xffb38a,emissive:0},{color:0x2a1650,emissive:0xff4fd8,emissiveIntensity:.25});
FLAT=[roadMat,hwyMat,crossMat,walkMat,grassMat,plazaMat,fieldMat,waterMat];waterMat.polygonOffset=true;waterMat.polygonOffsetFactor=-1;waterMat.polygonOffsetUnits=-1;

// the town sits on grass, the countryside is sand, the bay is water
{const g=new THREE.PlaneGeometry(4000,4000);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,sandMat);m.renderOrder=4;m.position.set(WORLD/2,-0.15,WORLD/2);m.receiveShadow=true;scene.add(m);}
plane(WORLD+60,WORLD+60,groundMat,WORLD/2,-0.02,WORLD/2);
{const g=new THREE.PlaneGeometry(BAY.x1-BAY.x0,BAY.z1-BAY.z0);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,waterMat);m.position.set((BAY.x0+BAY.x1)/2,-0.05,(BAY.z0+BAY.z1)/2);scene.add(m);}
// roads: every grid line is a road; intersections are plain squares
for(let k=0;k<=N;k++)for(let i=0;i<N;i++){
  const a=i*BL+rh(i),b=(i+1)*BL-rh(i+1),c=k*BL;
  const mat=(k===0||k===N)?hwyMat:roadMat;
  roadStrip(a,c-rh(k),b,c+rh(k),mat,true);   // along x, at z=c
  roadStrip(c-rh(k),a,c+rh(k),b,mat,false);  // along z, at x=c
}
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){plane(rh(i)*2,rh(j)*2,crossMat,i*BL,0.032,j*BL);}
// guard rails round the highway, with a gap at the middle of each side where a road leads out to the countryside loop
{const e=rh(0),mid=WORLD/2,G=LRH+1;
 const rail=(x0,z0,x1,z1)=>{addStatic(boxG(x1-x0,1.2,z1-z0),railMat,(x0+x1)/2,0.6,(z0+z1)/2);addSolid({x0,z0,x1,z1,h:1.2});};
 for(const [zA,zB] of [[-e-2,-e-1],[WORLD+e+1,WORLD+e+2]]){rail(-e-1.5,zA,mid-G,zB);rail(mid+G,zA,WORLD+e+1.5,zB);}
 for(const [xA,xB] of [[-e-2,-e-1],[WORLD+e+1,WORLD+e+2]]){rail(xA,-e-1.5,xB,mid-G);rail(xA,mid+G,xB,WORLD+e+1.5);}}
// the countryside loop and the four roads out to it
{const L0=LOOP0,L1=LOOP1,R=LRH,mid=WORLD/2,e=rh(0);
 for(const z of [L0,L1])roadStrip(L0+R,z-R,L1-R,z+R,roadMat,true);
 for(const x of [L0,L1])roadStrip(x-R,L0+R,x+R,L1-R,roadMat,false);
 for(const x of [L0,L1])for(const z of [L0,L1])plane(R*2,R*2,crossMat,x,0.032,z);
 roadStrip(mid-R,L0+R,mid+R,-e,roadMat,false);roadStrip(mid-R,WORLD+e,mid+R,L1-R,roadMat,false);
 roadStrip(L0+R,mid-R,-e,mid+R,roadMat,true);roadStrip(WORLD+e,mid-R,L1-R,mid+R,roadMat,true);
 plane(R*2,R*2,crossMat,mid,0.032,L0);plane(R*2,R*2,crossMat,mid,0.032,L1);plane(R*2,R*2,crossMat,L0,0.032,mid);plane(R*2,R*2,crossMat,L1,0.032,mid);
 mapBits.push({t:'road',x0:L0-R,z0:L0-R,x1:L1+R,z1:L0+R},{t:'road',x0:L0-R,z0:L1-R,x1:L1+R,z1:L1+R},{t:'road',x0:L0-R,z0:L0-R,x1:L0+R,z1:L1+R},{t:'road',x0:L1-R,z0:L0-R,x1:L1+R,z1:L1+R},
   {t:'road',x0:mid-R,z0:L0,x1:mid+R,z1:-e},{t:'road',x0:mid-R,z0:WORLD+e,x1:mid+R,z1:L1},{t:'road',x0:L0,z0:mid-R,x1:-e,z1:mid+R},{t:'road',x0:WORLD+e,z0:mid-R,x1:L1,z1:mid+R});
 // sea walls along the bay with openings for the bridges; bridges get rails, the middle one two tall towers with cables
 const gaps=BRIDGES.map(z=>[z-R-1,z+R+1]);
 for(const x of [BAY.x0-1.2,BAY.x1+1.2]){let z=BAY.z0;for(const [a,b] of gaps){if(a>z){addStatic(boxG(1.6,1.1,a-z),stoneMat,x,.55,(z+a)/2,0,false);addSolid({x0:x-.8,z0:z,x1:x+.8,z1:a,h:1.1});}z=b;}
   addStatic(boxG(1.6,1.1,BAY.z1-z),stoneMat,x,.55,(z+BAY.z1)/2,0,false);addSolid({x0:x-.8,z0:z,x1:x+.8,z1:BAY.z1,h:1.1});}
 for(const bz of BRIDGES){for(const s of [-1,1]){const z=bz+s*(R+.6);addStatic(boxG(BAY.x1-BAY.x0+4,1.2,.5),railMat,(BAY.x0+BAY.x1)/2,.6,z);addSolid({x0:BAY.x0-2,z0:z-.25,x1:BAY.x1+2,z1:z+.25,h:1.2});
}
   addStatic(boxG(BAY.x1-BAY.x0+4,.8,R*2+2),stoneMat,(BAY.x0+BAY.x1)/2,-.47,bz,0,false);
   mapBits.push({t:'bridge',x0:BAY.x0-2,z0:bz-R,x1:BAY.x1+2,z1:bz+R});}
 const bm=(BAY.x0+BAY.x1)/2;
 for(const tx of [bm-22,bm+22]){for(const s of [-1,1]){const z=WORLD/2+s*(R+2);addStatic(boxG(1.6,30,1.6),craneMat,tx,15,z);addSolid({x0:tx-.8,z0:z-.8,x1:tx+.8,z1:z+.8,h:30});}
   addStatic(boxG(1.6,1.6,R*2+5.6),craneMat,tx,29,WORLD/2);}
 const cg=new THREE.BufferGeometry(),cp=[];for(const s of [-1,1]){const z=WORLD/2+s*(R+2);for(let k=0;k<12;k++){const t=k/11,x=bm-22+44*t,y=29-20*Math.sin(Math.PI*t)+.5,xb=x;cp.push(bm-22,29,z,xb,.9,z+s*-1.4);}
   cp.push(bm-22,29,z,BAY.x0-8,1,z,bm+22,29,z,BAY.x1+8,1,z,bm-22,29,z,bm+22,29,z);}
 cg.setAttribute('position',new THREE.Float32BufferAttribute(cp,3));scene.add(new THREE.LineSegments(cg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7})));
 mapBits.push({t:'water',x0:BAY.x0,z0:BAY.z0,x1:BAY.x1,z1:BAY.z1});}
// hills far away (no fog, so they show on the skyline)
{const hm=TM(std({roughness:1,fog:false}),{color:0xb5dcae,emissive:0},{color:0x120c30,emissive:0x2a0d5a,emissiveIntensity:.4});
 for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=rnd(1000,1100);const s=new THREE.Mesh(new THREE.SphereGeometry(rnd(50,110),14,9),hm);s.position.set(WORLD/2+Math.cos(a)*r,-14,WORLD/2+Math.sin(a)*r);s.scale.y=rnd(.4,.75);scene.add(s);}}

const COVER=[],parkTrees=[];let PAINTSHOP={x:0,z:0};
const blockKind={};const BK=(l,k)=>l.forEach(s=>blockKind[s]=k);
BK(['3,7','4,7','9,9'],'park');BK(['7,3','3,3','6,6'],'plaza');blockKind['5,4']='garage';
BK(['0,0','11,0','11,11','0,6'],'hide');blockKind['6,8']='parking';blockKind['10,4']='warehouse';blockKind['8,7']='paint';
for(let i=0;i<N;i++)for(let j=0;j<N;j++){const k=i+','+j;if(blockKind[k])continue;
  if(i>=10&&j>=6)blockKind[k]='dock';else if(i>=8&&j>=1&&j<=5)blockKind[k]='factory';else if(j<=2&&i>=1&&i<=7)blockKind[k]='suburb';
  else if(Math.hypot(i+.5-N/2,j+.5-N/2)<2.4)blockKind[k]='downtown';}
const ramps=[],hideouts=[],curbSpots=[],alleys=[],yards=[],chimneys=[],LAMPS=[];
function blockBounds(i,j){return [i*BL+rh(i),j*BL+rh(j),(i+1)*BL-rh(i+1),(j+1)*BL-rh(j+1)];}
let GARAGE={x:0,z:0,h:0};
// a covered lot with four doorways (parking garage / warehouse): the helicopter can't see in, police outside lose sight of you
function coveredLot(lx0,lz0,lx1,lz1,label,col,kind){const cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;
  const pm=kind==='warehouse'?factoryMat:lotMat;
  plane(lx1-lx0,lz1-lz0,crossMat,cx,0.045,cz);
  const H=7.5,T=1,G=7;
  const walls=[[lx0,lz0,cx-G,lz0+T],[cx+G,lz0,lx1,lz0+T],[lx0,lz1-T,cx-G,lz1],[cx+G,lz1-T,lx1,lz1],[lx0,lz0,lx0+T,cz-G],[lx0,cz+G,lx0+T,lz1],[lx1-T,lz0,lx1,cz-G],[lx1-T,cz+G,lx1,lz1]];
  for(const [x0,z0,x1,z1] of walls){addStatic(boxG(x1-x0,H,z1-z0),lotMat,(x0+x1)/2,H/2,(z0+z1)/2);addSolid({x0,z0,x1,z1,h:H});mapBits.push({t:'b',x0,z0,x1,z1});}
  for(const px of [-1,1])for(const pz of [-1,1]){const x=cx+px*11,z=cz+pz*11;addStatic(boxG(1.2,H,1.2),lotMat,x,H/2,z);addSolid({x0:x-.6,z0:z-.6,x1:x+.6,z1:z+.6,h:H});}
  const rg=new THREE.BoxGeometry(lx1-lx0,.8,lz1-lz0);addStatic(rg,pm===lotMat?lotMat:roofMat,cx,H+.4,cz);addStatic(new THREE.EdgesGeometry(rg),neonMats[1],cx,H+.4,cz);
  for(let k=0;k<4;k++)addStatic(boxG(4,.2,.6),lampMat,cx+(k%2?7:-7),H-.15,cz+(k<2?7:-7),0,false);
  sign(label,cx,H-1.6,lz0-.06,Math.PI,col);sign(label,cx,H-1.6,lz1+.06,0,col);sign(label,lx0-.06,H-1.6,cz,-Math.PI/2,col);sign(label,lx1+.06,H-1.6,cz,Math.PI/2,col);
  COVER.push({x0:lx0+T,z0:lz0+T,x1:lx1-T,z1:lz1-T,kind});mapBits.push({t:'cover',x0:lx0+T,z0:lz0+T,x1:lx1-T,z1:lz1-T});}
const lotMat=TM(std({roughness:.9}),{color:0xdcd4e8,emissive:0},{color:0x1c1b36,emissive:0});
function house(x,z,w,d,ry,mi){const h=5;addStatic(boxG(w,h,d),bldMats[mi],x,h/2,z,ry);
  const sh=new THREE.Shape();sh.moveTo(-w/2-.5,0);sh.lineTo(w/2+.5,0);sh.lineTo(0,3);sh.closePath();const rg=new THREE.ExtrudeGeometry(sh,{depth:d+1,bevelEnabled:false});rg.translate(0,h,-(d+1)/2);
  addStatic(rg,houseRoofMats[mi%3],x,0,z,ry);addStatic(boxG(1,3.5,1),brickMat,x+w/4,h+2,z,ry,false);
  const hw=Math.abs(Math.sin(ry))>.5?d/2:w/2,hd=Math.abs(Math.sin(ry))>.5?w/2:d/2;addSolid({x0:x-hw,z0:z-hd,x1:x+hw,z1:z+hd,h:h+3});mapBits.push({t:'b',x0:x-hw,z0:z-hd,x1:x+hw,z1:z+hd});}
function hump(x,z,rot,wid){const len=13,h=2.1;addRamp(x-Math.sin(rot)*len/2,z-Math.cos(rot)*len/2,rot,len,wid,h);addRamp(x+Math.sin(rot)*len/2,z+Math.cos(rot)*len/2,rot+Math.PI,len,wid,h);}
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const [bx0,bz0,bx1,bz1]=blockBounds(i,j),kind=blockKind[i+','+j]||'city';
  plane(bx1-bx0,bz1-bz0,walkMat,(bx0+bx1)/2,0.025,(bz0+bz1)/2);
  const lx0=bx0+3,lz0=bz0+3,lx1=bx1-3,lz1=bz1-3,cx=(lx0+lx1)/2,cz=(lz0+lz1)/2;
  if(kind!=='park'&&kind!=='suburb'&&(i+j)%2===0)addProp('hydrant',bx0+1.5,bz0+1.5);
  if(['city','downtown','suburb','factory','dock'].includes(kind))curbSpots.push({x:cx,z:bz0,side:[0,-1]},{x:cx,z:bz1,side:[0,1]},{x:bx0,z:cz,side:[-1,0]},{x:bx1,z:cz,side:[1,0]});
  if(kind==='park'){
    plane(lx1-lx0,lz1-lz0,grassMat,cx,0.04,cz);mapBits.push({t:'park',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    const pg=new THREE.CircleGeometry(7,28);pg.rotateX(-Math.PI/2);addStatic(pg,waterMat,cx+8,0.06,cz-6,0,false);mapBits.push({t:'water',x0:cx+1,z0:cz-13,x1:cx+15,z1:cz+1});yards.push({x:cx+8,z:cz-6,t:'pond'});
    for(let k=0;k<9;k++){const a=k/9*Math.PI*2,tx=cx+Math.cos(a)*16,tz=cz+Math.sin(a)*16;tree(tx,tz,rnd(.8,1.2));parkTrees.push({x:tx,z:tz});}
    addRamp(cx-8,cz+8,(i+j)%2?0:Math.PI,9,7,2.2);
  }else if(kind==='plaza'){
    mapBits.push({t:'plaza',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    {const pg=new THREE.PlaneGeometry(lx1-lx0,lz1-lz0);const uv=pg.attributes.uv;for(let q=0;q<uv.count;q++)uv.setXY(q,uv.getX(q)*(lx1-lx0)/8,uv.getY(q)*(lz1-lz0)/8);pg.rotateX(-Math.PI/2);addStatic(pg,plazaMat,cx,0.04,cz,0,false);}
    addRamp(cx-10,cz,Math.PI/2,10,7,2.6,'plaza');addRamp(cx+12,cz-10,0,10,7,2.4,'plaza');addRamp(cx+6,cz+12,Math.PI,9,6,2,'plaza');
    for(let k=0;k<7;k++)addProp('cone',cx-14+k*4.5,cz-14);for(let k=0;k<5;k++)addProp('box',lx1-2,lz0+3+k*2.2);
    tree(lx0+2,lz0+2,.9);tree(lx1-2,lz1-2,.9);
  }else if(kind==='garage'){
    building(lx0,lz0,lx1,lz0+20,9,2);sign('GARAGE',cx,6.5,lz0+20.05,0,'#ef8a5a');
    addStatic(boxG(12,6,0.3),poleMat,cx,3,lz0+20.1);
    GARAGE={x:cx,z:lz0+27,h:0};mapBits.push({t:'garage',x0:lx0,z0:lz0,x1:lx1,z1:lz0+20});
    addRamp(lx1-6,lz1-6,-Math.PI*0.75,9,6,2);
  }else if(kind==='hide'){
    const fx=i<N/2?1:-1;const hx0=fx>0?lx1-22:lx0,hx1=fx>0?lx1:lx0+22,hz0=cz-10,hz1=cz+10;
    building(hx0,hz0,hx1,hz1,8,4);mapBits.pop();mapBits.push({t:'hide',x0:hx0,z0:hz0,x1:hx1,z1:hz1});
    const face=fx>0?hx1:hx0;sign('HIDEOUT',face+fx*0.06,6.2,cz,fx>0?Math.PI/2:-Math.PI/2,'#3fae6a');
    addStatic(boxG(0.3,5,10),poleMat,face+fx*0.2,2.5,cz);
    const road=fx>0?(i+1)*BL:i*BL;hideouts.push({x:road-fx*3,z:cz,face,fx});
    for(let k=0;k<4;k++)addProp('box',(fx>0?lx0+3:lx1-3),lz0+3+k*2.2);
    const ox0=fx>0?lx0:hx1+3,ox1=fx>0?hx0-3:lx1;if(ox1-ox0>6)building(ox0,lz0,ox1,lz0+12,rnd(10,18),(i+j)%6);
    yards.push({x:(ox0+ox1)/2,z:lz1-9,t:'yard'});
    tree(fx>0?lx0+3:lx1-3,lz1-3,1);
  }else if(kind==='parking'){coveredLot(lx0,lz0,lx1,lz1,'PARKING','#5a7bd8','parking');yards.push({x:cx,z:cz,t:'lot'});}
  else if(kind==='warehouse'){coveredLot(lx0,lz0,lx1,lz1,'WAREHOUSE','#8a6a5a','warehouse');yards.push({x:cx-6,z:cz+6,t:'lot'});}
  else if(kind==='paint'){
    building(lx0,lz0,lx1,lz0+18,8,5);sign('PAINT SHOP',cx,6,lz0+18.06,0,'#d65aa8');
    addStatic(boxG(12,5.5,.3),poleMat,cx,2.75,lz0+18.1);
    PAINTSHOP={x:cx,z:lz0+25};mapBits.push({t:'paint',x0:lx0,z0:lz0,x1:lx1,z1:lz0+18});
    tree(lx0+3,lz1-3,1);tree(lx1-3,lz1-3,1);
  }else if(kind==='suburb'){
    // little houses with gardens, hedges and trees; the streets here have hump-back crests you can launch off
    plane(lx1-lx0,lz1-lz0,grassMat,cx,0.04,cz);mapBits.push({t:'park',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const hx=cx+sx*11,hz=cz+sz*11,w=rnd(9,12),d=rnd(8,10);house(hx,hz,w,d,(sx>0?Math.PI/2:-Math.PI/2)*0+(srnd()<.5?0:Math.PI/2),Math.floor(srnd()*6));}
    for(const s of [-1,1]){addStatic(boxG(lx1-lx0-14,1.1,.9),hedgeMat,cx,.55,cz+s*(lz1-lz0)/2-s*.6);addStatic(boxG(.9,1.1,lz1-lz0-14),hedgeMat,cx+s*(lx1-lx0)/2-s*.6,.55,cz);}
    tree(cx,cz,1.1);if(srnd()<.6)tree(cx+rnd(-3,3),lz1-3,.9);
    if(j<N&&i%2===0)hump((i+.5)*BL,(j+1)*BL,Math.PI/2,13.6);
  }else if(kind==='factory'){
    // big sheds, chimneys that smoke, storage tanks and crates
    const half=srnd()<.5;building(lx0,lz0,half?cx-2:lx1,lz0+22,rnd(10,15),0,factoryMat);
    const chx=lx0+6,chz=lz0+6;addStatic(new THREE.CylinderGeometry(1.1,1.5,30,10),brickMat,chx,15,chz);chimneys.push({x:chx,y:30,z:chz});addSolid({x0:chx-1.5,z0:chz-1.5,x1:chx+1.5,z1:chz+1.5,h:30});
    for(let k=0;k<2;k++){const tx=lx1-8,tz=lz1-8-k*11;addStatic(new THREE.CylinderGeometry(4,4,9,16),tankMat,tx,4.5,tz);addSolid({x0:tx-3.6,z0:tz-3.6,x1:tx+3.6,z1:tz+3.6,h:9});mapBits.push({t:'b',x0:tx-4,z0:tz-4,x1:tx+4,z1:tz+4});}
    if(half)building(cx+4,lz0,lx1,lz0+14,rnd(8,12),1,factoryMat);
    for(let k=0;k<5;k++)addProp('box',lx0+4+k*2.2,lz1-3);
  }else if(kind==='dock'){
    // stacked shipping containers and a gantry crane
    plane(lx1-lx0,lz1-lz0,crossMat,cx,0.04,cz);
    for(let r=0;r<3;r++)for(let c=0;c<2;c++){const x=lx0+9+c*20,z=lz0+5+r*13;const hgt=1+Math.floor(srnd()*3);
      for(let k=0;k<hgt;k++)addStatic(boxG(12,2.6,2.5),contMats[Math.floor(srnd()*5)],x,1.3+k*2.6,z,0);
      addStatic(boxG(12,2.6,2.5),contMats[Math.floor(srnd()*5)],x,1.3,z+3,0);
      addSolid({x0:x-6,z0:z-1.3,x1:x+6,z1:z+4.3,h:2.6*hgt});mapBits.push({t:'b',x0:x-6,z0:z-1.3,x1:x+6,z1:z+4.3});}
    yards.push({x:cx,z:lz1-4,t:'dock'});
    if((i+j)%2===0){const gx=cx,gz=cz;for(const sx of [-1,1])for(const sz of [-1,1]){const x=gx+sx*14,z=gz+sz*16;addStatic(boxG(1.2,24,1.2),craneMat,x,12,z);addSolid({x0:x-.6,z0:z-.6,x1:x+.6,z1:z+.6,h:24});}
      for(const sx of [-1,1])addStatic(boxG(1.4,1.4,34),craneMat,gx+sx*14,24,gz);addStatic(boxG(30,1.6,1.6),craneMat,gx,25.4,gz);addStatic(boxG(3,2,3),contMats[0],gx,22,gz);}
  }else{
    // city / downtown block: split by an alley (sometimes two); downtown is glass towers
    const down=kind==='downtown',dc=Math.hypot(cx-WORLD/2,cz-WORLD/2),tall=Math.max(0,1-dc/420);
    const splitX=srnd()<.6,splitZ=srnd()<.5,AL=7;
    const xs=splitX?[[lx0,cx-AL/2],[cx+AL/2,lx1]]:[[lx0,lx1]],zs=splitZ?[[lz0,cz-AL/2],[cz+AL/2,lz1]]:[[lz0,lz1]];
    for(const [x0,x1] of xs)for(const [z0,z1] of zs){if(down){const h=40+srnd()*60;building(x0+1,z0+1,x1-1,z1-1,h,Math.floor(srnd()*6),towerMats[Math.floor(srnd()*3)]);}
      else{const h=8+srnd()*12+tall*srnd()*30;building(x0+.5,z0+.5,x1-.5,z1-.5,h,Math.floor(srnd()*6));}}
    if(splitX){alleys.push({x:cx,z:lz1-5});for(let k=0;k<3;k++)addProp('box',cx+rnd(-1.5,1.5),lz0+6+k*9);}
    if(srnd()<.25)for(let k=0;k<4;k++)addProp('cone',bx0+1.5+k*4,bz0+1.2);
  }
}
// street lamps at crossings
const lampPoleGeo=new THREE.CylinderGeometry(.15,.2,7,6),lampBulbGeo=new THREE.SphereGeometry(.55,8,6);
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){if((i+j)%2)continue;const x=i*BL+rh(i)+1.2,z=j*BL+rh(j)+1.2;if(x>WORLD||z>WORLD)continue;
  addStatic(lampPoleGeo,poleMat,x,3.5,z);addStatic(lampBulbGeo,lampMat,x,7.1,z,0,false);LAMPS.push({x,z});}
for(let k=0;k<26;k++){const t=k/26;// lamps along the countryside loop
  const p=t<.25?[LOOP0+(LOOP1-LOOP0)*t*4,LOOP0-LRH-2]:t<.5?[LOOP1+LRH+2,LOOP0+(LOOP1-LOOP0)*(t-.25)*4]:t<.75?[LOOP1-(LOOP1-LOOP0)*(t-.5)*4,LOOP1+LRH+2]:[LOOP0-LRH-2,LOOP1-(LOOP1-LOOP0)*(t-.75)*4];
  if(p[0]>BAY.x0-4&&p[0]<BAY.x1+4)continue;addStatic(lampPoleGeo,poleMat,p[0],3.5,p[1]);addStatic(lampBulbGeo,lampMat,p[0],7.1,p[1],0,false);LAMPS.push({x:p[0],z:p[1]});}
// highway tunnel along the north edge: a roof over the road — a place to hide from the helicopter
{const x0=1*BL+14,x1=5*BL-14,zr=rh(0)+2.5,H=8.5;
 const tm=lotMat;
 const rg=new THREE.BoxGeometry(x1-x0,1,zr*2);addStatic(rg,tm,(x0+x1)/2,H+.5,0);addStatic(new THREE.EdgesGeometry(rg),neonMats[0],(x0+x1)/2,H+.5,0);
 addStatic(boxG(x1-x0,H,1),tm,(x0+x1)/2,H/2,-zr-.2);
 for(let x=x0+6;x<x1;x+=14){if(Math.abs(x-Math.round(x/BL)*BL)<rh(1)+4)continue;addStatic(boxG(1.2,H,1.2),tm,x,H/2,zr);addSolid({x0:x-.6,z0:zr-.6,x1:x+.6,z1:zr+.6,h:H});}
 for(let x=x0+8;x<x1;x+=16)addStatic(boxG(3,.2,.6),lampMat,x,H-.1,0,0,false);
 sign('TUNNEL',x0-.1,H-1.4,0,-Math.PI/2,'#5a7bd8');sign('TUNNEL',x1+.1,H-1.4,0,Math.PI/2,'#5a7bd8');
 COVER.push({x0,z0:-rh(0)-1,x1,z1:rh(0)+1,kind:'tunnel'});mapBits.push({t:'cover',x0,z0:-zr,x1,z1:zr});yards.push({x:(x0+x1)/2+5,z:-4,t:'tunnel'});}
// countryside: a barn hideout by the west loop, fields, a windmill, cacti and rocks in the desert
let windmill=null;
{const bx0=LOOP0+22,bx1=LOOP0+46,bz0=WORLD/2+40,bz1=WORLD/2+66;
 building(bx0,bz0,bx1,bz1,9,0,barnMat);mapBits.pop();mapBits.push({t:'hide',x0:bx0,z0:bz0,x1:bx1,z1:bz1});
 const sh=new THREE.Shape();sh.moveTo(-(bx1-bx0)/2-.6,0);sh.lineTo((bx1-bx0)/2+.6,0);sh.lineTo(0,5);sh.closePath();const rg=new THREE.ExtrudeGeometry(sh,{depth:bz1-bz0+1,bevelEnabled:false});rg.translate(0,9,-(bz1-bz0+1)/2);
 addStatic(rg,houseRoofMats[2],(bx0+bx1)/2,0,(bz0+bz1)/2);
 sign('HIDEOUT',bx0-.06,6.4,(bz0+bz1)/2,-Math.PI/2,'#3fae6a');addStatic(boxG(.3,5,10),poleMat,bx0-.2,2.5,(bz0+bz1)/2);
 hideouts.push({x:LOOP0+3,z:(bz0+bz1)/2,face:bx0,fx:-1,barn:true});
 const fg=new THREE.PlaneGeometry(90,60);fg.rotateX(-Math.PI/2);addStatic(fg,fieldMat,LOOP0+80,-0.1,WORLD/2+150,0,false);addStatic(fg,fieldMat,LOOP0+80,-0.1,WORLD/2-110,0,false);
 mapBits.push({t:'field',x0:LOOP0+35,z0:WORLD/2+120,x1:LOOP0+125,z1:WORLD/2+180},{t:'field',x0:LOOP0+35,z0:WORLD/2-140,x1:LOOP0+125,z1:WORLD/2-80});
 yards.push({x:bx1+10,z:bz1+8,t:'barn'});
 const wx=LOOP0+60,wz=WORLD/2+92;addStatic(new THREE.CylinderGeometry(1.6,2.6,16,8),fenceMat,wx,8,wz);addSolid({x0:wx-2,z0:wz-2,x1:wx+2,z1:wz+2,h:16});
 windmill=new THREE.Group();for(let k=0;k<4;k++){const bl=new THREE.Mesh(boxG(1.2,9,.2),barnMat);bl.position.y=4.5;const a=new THREE.Group();a.add(bl);a.rotation.z=k*Math.PI/2;windmill.add(a);}windmill.position.set(wx,15,wz-2.8);scene.add(windmill);}
{const cyl=new THREE.CylinderGeometry(.55,.65,4.5,8),arm=new THREE.CylinderGeometry(.35,.35,2,6),rock=new THREE.DodecahedronGeometry(2.2,0);
 const onRoad=(x,z)=>{const near=v=>[LOOP0,LOOP1].some(l=>Math.abs(v-l)<LRH+5);
   if(near(z)&&x>LOOP0-LRH-5&&x<LOOP1+LRH+5)return true;if(near(x)&&z>LOOP0-LRH-5&&z<LOOP1+LRH+5)return true;
   if(Math.abs(x-WORLD/2)<LRH+5||Math.abs(z-WORLD/2)<LRH+5)return true;return false;};
 let n=0;for(let t=0;t<900&&n<150;t++){const x=rnd(LOOP0-160,LOOP1+160),z=rnd(LOOP0-160,LOOP1+160);
   if(x>-30&&x<WORLD+30&&z>-30&&z<WORLD+30)continue;if(x>BAY.x0-6&&x<BAY.x1+6)continue;if(onRoad(x,z))continue;if(x<LOOP0+130&&x>LOOP0+20&&Math.abs(z-WORLD/2-20)<180)continue;n++;
   if(Math.random()<.6){addStatic(cyl,cactusMat,x,2.25,z);const a=arm.clone();a.rotateZ(Math.PI/2);addStatic(a,cactusMat,x+.9,2.4,z);const b=arm.clone();b.translate(0,0,0);addStatic(b,cactusMat,x+1.8,3.2,z);addSolid({x0:x-.6,z0:z-.6,x1:x+.6,z1:z+.6,h:4.5});}
   else{const r=rock.clone();r.scale(rnd(.6,1.6),rnd(.4,1),rnd(.6,1.6));addStatic(r,rockMat,x,.4,z);addSolid({x0:x-1.6,z0:z-1.6,x1:x+1.6,z1:z+1.6,h:2});}}
 sign('DESERT LOOP',WORLD/2+LRH+3,4,LOOP0+30,Math.PI/2,'#d89a3a');}
// a ship in the bay
{const sx=(BAY.x0+BAY.x1)/2,sz=WORLD*.72;addStatic(boxG(16,5,60),brickMat,sx,1.5,sz);addStatic(boxG(12,6,14),lotMat,sx,7,sz-18);
 for(let k=0;k<6;k++)addStatic(boxG(12,2.6,2.5),contMats[k%5],sx,5.3,sz-6+k*5,Math.PI/2*0);addSolid({x0:sx-8,z0:sz-30,x1:sx+8,z1:sz+30,h:12});}
// the paint shop's drive-in spot
const paintRing=new THREE.Mesh(new THREE.TorusGeometry(5,.3,8,40),new THREE.MeshBasicMaterial({color:0xff6fd0,toneMapped:false}));paintRing.rotation.x=Math.PI/2;paintRing.position.set(PAINTSHOP.x,.3,PAINTSHOP.z);scene.add(paintRing);
// traffic lights at the inner crossings — town traffic stops on red; you and the police don't. All heads and bulbs are two instanced meshes.
const TL_COL={r:new THREE.Color(0xff3344),y:new THREE.Color(0xffc020),g:new THREE.Color(0x33ff77),off:new THREE.Color(0x2a2a38)};
const headMat=TM(std(),{color:0x3a3550,emissive:0},{color:0x0d0d1a,emissive:0x22e4ff,emissiveIntensity:.15});
const TLIGHTS=new Map();const lampGeo=new THREE.SphereGeometry(.26,8,6);
const tlNodes=[];for(let i=1;i<N;i++)for(let j=1;j<N;j++){if((i+j)%2)continue;tlNodes.push([i,j]);}
const tlHeads=new THREE.InstancedMesh(boxG(.7,1.8,.5),headMat,tlNodes.length*2),tlBulbs=new THREE.InstancedMesh(lampGeo,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),tlNodes.length*6);
{const dm=new THREE.Object3D(),lm=new THREE.Matrix4();let hi=0,bi=0;
 for(const [i,j] of tlNodes){const x=i*BL-rh(i)-1.2,z=j*BL-rh(j)-1.2;addStatic(cylG(.14,6.4,6),poleMat,x,3.2,z);const bulbs={};
   for(const [ax,y,ry] of [['x',5.6,-Math.PI/2],['z',3.9,Math.PI]]){dm.position.set(x,y,z);dm.rotation.set(0,ry,0);dm.updateMatrix();tlHeads.setMatrixAt(hi++,dm.matrix);const b={};
     ['r','y','g'].forEach((c,n)=>{lm.makeTranslation(0,.55-n*.55,.27);lm.premultiply(dm.matrix);tlBulbs.setMatrixAt(bi,lm);tlBulbs.setColorAt(bi,TL_COL.off);b[c]=bi++;});bulbs[ax]=b;}
   TLIGHTS.set(i+','+j,{off:Math.random()*16,bulbs,st:{x:'',z:''}});}
 tlBulbs.instanceColor.needsUpdate=true;scene.add(tlHeads,tlBulbs);}
function lightState(L,ax){const t=(clock+L.off)%16;if(ax==='x')return t<6.5?'g':t<8?'y':'r';return t<8?'r':t<14.5?'g':'y';}
function updateLights(){let ch=false;for(const L of TLIGHTS.values())for(const ax of ['x','z']){const st=lightState(L,ax);if(st===L.st[ax])continue;L.st[ax]=st;ch=true;for(const c of ['r','y','g'])tlBulbs.setColorAt(L.bulbs[ax][c],c===st?TL_COL[c]:TL_COL.off);}
  if(ch)tlBulbs.instanceColor.needsUpdate=true;}

function addRamp(x,z,rot,len,wid,h,tag){
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(len,0);sh.lineTo(len,h);sh.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:wid,bevelEnabled:false});g.translate(-len/2,0,-wid/2);
  // shape x = along, y = up, z = across; turn so "along" points along (sin rot, cos rot)
  g.rotateY(rot-Math.PI/2);
  addStatic(g,rampMat,x,0,z);addStatic(new THREE.EdgesGeometry(g),neonMats[0],x,0,z);
  ramps.push({x,z,dx:Math.sin(rot),dz:Math.cos(rot),len,wid,h,tag});mapBits.push({t:'ramp',x0:x-3,z0:z-3,x1:x+3,z1:z+3});
}
function heightAt(x,z){let y=0;for(const r of ramps){const px=x-r.x,pz=z-r.z;if(px>14||px<-14||pz>14||pz<-14)continue;const al=px*r.dx+pz*r.dz,ac=-px*r.dz+pz*r.dx;
  if(Math.abs(ac)<r.wid/2&&al>-r.len/2&&al<r.len/2){const hh=r.h*(al+r.len/2)/r.len;if(hh>y)y=hh;}}return y;}

flushStatic();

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
  suv:{L:4.9,W:2.35,bodyH:1.0,cabH:.85,cabL:2.8,cabZ:-.4,wr:.55,wy:.55},micro:{L:3.0,W:1.75,bodyH:.75,cabH:.95,cabL:1.7,cabZ:-.1,wr:.38,wy:.38,wz:.55,ww:.34},
  rally:{L:4.3,cabL:2.1},limo:{L:7.2,W:2.2,cabL:4.6,cabZ:-.5,bodyH:.75,cabH:.7,wz:1.1},hotrod:{L:4.4,W:2.0,bodyH:.7,cabH:.75,cabL:1.6,cabZ:-.9,wr:.42,wz:.75},
  wedge:{L:4.6,W:2.2,bodyH:.55,cabH:.5,cabL:1.6,cabZ:-.2,wr:.44},hover:{L:4.6,W:2.2,bodyH:.6,cabH:.6,cabL:2.0,lift:.5},armored:{L:6.2,W:2.6,wr:.66,wy:.66,wz:1.3,bodyH:1}};
// kinds: hatch sport super muscle truck sedan taxi van icecream bus monster suv armored; opt.police adds the light bar, opt.own gives the car its own paint
// headlight beams on the road at night (one shared additive material)
const hconeTex=canvasTex(64,128,(g,w,h)=>{const id=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h,sp=.25+.75*t,dx=Math.abs(x-w/2)/(w/2*sp);
  const a=dx<1?(1-dx)*(1-t)*Math.min(1,t*6):0;const i=(y*w+x)*4;id.data[i]=255;id.data[i+1]=240;id.data[i+2]=200;id.data[i+3]=a*255;}g.putImageData(id,0,0);});
hconeTex.wrapS=hconeTex.wrapT=THREE.ClampToEdgeWrapping;
const hconeMat=new THREE.MeshBasicMaterial({map:hconeTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});hconeMat.visible=false;
const hconeGeo=new THREE.PlaneGeometry(5,15);hconeGeo.rotateX(-Math.PI/2);hconeGeo.rotateY(Math.PI);hconeGeo.translate(0,0,7.5);
const padMat=new THREE.MeshBasicMaterial({color:0x6bd5ff,toneMapped:false}),chromeMat=TM(std({roughness:.2,metalness:.9}),{color:0xe8e8f0,emissive:0},{color:0xffffff,emissive:0x22e4ff,emissiveIntensity:.4});
const riderMat=TM(std(),{color:0x2a3a7a,emissive:0},{color:0x10184a,emissive:0x2a6bff,emissiveIntensity:.3});
function makeBike(cozyCol,spaceCol){const g=new THREE.Group(),body=new THREE.Group();g.add(body);const paint=paintMat(cozyCol,spaceCol,false);
  const B=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(boxG(w,h,d),mat);m.position.set(x,y,z);body.add(m);return m;};
  B(.4,.5,1.9,0,.75,0,paint);B(.5,.3,.7,0,1.05,-.3,darkMat);B(.55,.8,.4,0,1.55,-.25,riderMat);const hm=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),paint);hm.position.set(0,2.15,-.15);body.add(hm);
  B(.5,.2,.1,0,1.25,.85,glassMat);B(.3,.2,.1,0,.9,.97,HL);B(.25,.15,.1,0,.9,-.97,TL);B(1.1,.1,.1,0,1.25,.65,darkMat);
  const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.22,.18,.18),LB_R),b=new THREE.Mesh(boxG(.22,.18,.18),LB_B);r.position.x=-.13;b.position.x=.13;lb.add(r,b);lb.position.set(0,1.35,-.95);body.add(lb);
  const wheels=[];[1,-1].forEach(sz=>{const p=new THREE.Group();const w=new THREE.Mesh(cylG(.42,.22,14),tyreMat);w.rotation.z=Math.PI/2;const hub=new THREE.Mesh(cylG(.2,.24,8),hubMat);hub.rotation.z=Math.PI/2;
    const spin=new THREE.Group();spin.add(w,hub);p.add(spin);p.position.set(0,.42,sz*.85);g.add(p);wheels.push({p,spin,front:sz>0});});
  g.userData.wheels=wheels;g.userData.wr=.42;g.userData.body=body;g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
  const hc=new THREE.Mesh(hconeGeo,hconeMat);hc.scale.set(.6,1,.7);hc.position.set(0,.09,1);g.add(hc);scene.add(g);return g;}
function makeCar(kind,cozyCol,spaceCol,opt){opt=opt||{};
  if(kind==='bike')return makeBike(cozyCol,spaceCol);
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
    if(kind==='monster')B(W+.3,.25,L-.6,0,wy+.02,0,darkMat);
    if(kind==='rally'){B(.6,.25,.9,0,top+cabH+.2,cabZ,darkMat);for(const x of[-.6,-.2,.2,.6])B(.26,.26,.12,x,top+cabH+.28,cabZ+cabL/2-.1,HL);for(const s of[-1,1])B(.5,.45,.06,s*(W/2-.4),wy+.15,-L/2+.25,darkMat);B(W+.02,.18,L+.02,0,wy+bodyH*.55+.1,0,creamMat);}
    if(kind==='limo'){B(.18,.18,.3,0,top+.1,L/2-.3,goldMat);B(W+.02,.12,L+.02,0,wy+bodyH*.85+.1,0,chromeMat);}
    if(kind==='hotrod'){B(.9,.55,1.1,0,top+.28,L/2-1.0,chromeMat);B(.7,.3,.7,0,top+.65,L/2-1.0,darkMat);for(const s of[-1,1])B(.16,.16,1.6,s*(W/2+.1),wy+.25,.3,chromeMat);}
    if(kind==='wedge'){B(W,.1,.7,0,top+.75,-L/2+.35,darkMat);for(const s of[-1,1])B(.1,.45,.1,s*.6,top+.45,-L/2+.35,darkMat);B(W-.6,.1,1.4,0,top+.06,L/2-.8,darkMat);}
    if(kind==='hover'){for(const sx of[-1,1])for(const sz of[-1,1]){const pd=new THREE.Mesh(cylG(.5,.12,14),padMat);pd.position.set(sx*(W/2-.3),wy-.1,sz*(L/2-.8));body.add(pd);}B(.12,.5,1.2,0,top+cabH+.3,-L/2+.6,paint);}}
  if(opt.police){const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.7,.3,.4),LB_R),b=new THREE.Mesh(boxG(.7,.3,.4),LB_B);r.position.x=-.38;b.position.x=.38;lb.add(r,b);
    lb.position.set(0,roofY,roofZ);body.add(lb);B(W+.02,.32,Math.min(1.6,L*.35),0,wy+bodyH*.55+.1,0.2,copStripe);}
  const tl=opt.own?TL.clone():TL;
  [-1,1].forEach(s=>{const a=new THREE.Mesh(boxG(.5,.25,.1),HL);a.position.set(s*(W/2-.4),wy+bodyH*.7,L/2+.02);body.add(a);
    const b=new THREE.Mesh(boxG(.5,.22,.1),tl);b.position.set(s*(W/2-.4),wy+bodyH*.7,-L/2-.02);body.add(b);});
  g.userData.tail=opt.own?tl:null;
  const wheels=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{const p=new THREE.Group();const w=new THREE.Mesh(cylG(wr,ww,14),tyreMat);w.rotation.z=Math.PI/2;
    const hub=new THREE.Mesh(cylG(wr*.45,ww+.02,8),hubMat);hub.rotation.z=Math.PI/2;const spin=new THREE.Group();spin.add(w,hub);p.add(spin);
    p.position.set(sx*(W/2-.05+(lift?.4:0)),wr,sz*(L/2-wz));g.add(p);wheels.push({p,spin,front:sz>0});});
  if(kind==='hotrod')for(const w of wheels){const k=w.front?.85:1.3;w.p.scale.setScalar(k);w.p.position.y=wr*k;}
  if(kind==='hover'){for(const w of wheels)w.p.visible=false;g.userData.hover=true;}
  g.userData.wheels=wheels;g.userData.wr=wr;g.userData.body=body;
  const flame=new THREE.Mesh(flameGeo,new THREE.MeshBasicMaterial({color:0x6bd5ff,transparent:true,opacity:.85}));flame.rotation.x=-Math.PI/2;flame.position.set(0,wy+.35,-L/2-.8);flame.visible=false;g.add(flame);g.userData.flame=flame;
  g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
  const hc=new THREE.Mesh(hconeGeo,hconeMat);hc.position.set(0,.09,L/2);g.add(hc);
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
  const hat=new THREE.Group();{const hb=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.06,16),dark),ht=new THREE.Mesh(new THREE.CylinderGeometry(.28,.3,.55,16),dark),band=new THREE.Mesh(new THREE.CylinderGeometry(.305,.305,.1,16),gold);
    ht.position.y=.3;band.position.y=.1;hat.add(hb,ht,band);hat.position.set(0,2.2,0);hat.visible=false;g.add(hat);g.userData.hat=hat;}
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
const COPSPEC=()=>({max:33+heat*3.5,acc:26+heat*3,grip:9*(1-.2*rain),turn:2.9});   // 2026-12-02 harder: faster than the starter car from 1★
// police: patrol cars from 1★, fast interceptors from 2★, ramming SUVs from 3★, a big armoured van from 4★
const COP_TYPES={patrol:{kind:'sedan',col:[0xffffff,0x9aa8ff],max:0,acc:0,turn:0,mass:1.2,r:2.2,dmg:1.2},
  interceptor:{kind:'super',col:[0xf4f4ff,0x22e4ff],max:9,acc:8,turn:.3,mass:.95,r:2.1,dmg:1.1},
  suv:{kind:'suv',col:[0x3a3f5a,0x2a2f6a],max:-1,acc:3,turn:-.1,mass:2.3,r:2.4,dmg:1.6,ram:true},
  armored:{kind:'armored',col:[0x5d6680,0x1a1f3a],max:-6,acc:-5,turn:-.4,mass:4.5,r:2.9,dmg:2},
  bike:{kind:'bike',col:[0xffffff,0x9aa8ff],max:12,acc:12,turn:.7,mass:.55,r:1.3,dmg:.5},
  k9:{kind:'van',col:[0xf4f4ff,0x2a2f6a],max:-2,acc:0,turn:-.1,mass:2,r:2.4,dmg:1.3}};
function spawnCop(x,z,mode,type){type=type||'patrol';const T=COP_TYPES[type];
  const c=newVehicle({type:'cop',ctype:type,x,z,h:Math.random()*6.28,mass:T.mass,r:T.r,mode:mode||'search',wp:null,mesh:makeCar(T.kind,T.col[0],T.col[1],{police:true}),sees:false});if(type==='k9')addDog(c.mesh);cops.push(c);return c;}
function pickCopType(){const st=Math.ceil(heat-0.001);if(!(job&&job.picked)&&!angry)return 'patrol';const r=Math.random();
  if(st>=4&&r<.16&&!cops.some(c=>c.ctype==='armored'))return 'armored';if(st>=3&&r<.38)return 'suv';if(st>=2&&r<.58)return 'bike';if(st>=2&&r<.78)return 'interceptor';return 'patrol';}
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
  audioInit();if(k==='r'&&state==='play')resetCar();if(k==='g'&&state==='play')openGarage();if(k==='m')toggleMute();if(k==='h'&&state==='play'&&!e.repeat)honk();
  const gi=['1','2','3','4'].indexOf(k);if(gi>=0&&state==='play'&&!e.repeat)useGadget(GKEYS.find(g=>GADGETS[g].key===k));
  if(k==='p'&&!e.repeat){if(state==='prog')closeProg();else openProg();}});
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
  let high=false;if(state==='play'&&job){const T=jobTarget();if(T){tx=T.x;tz=T.z;high=T.high;}}
  if(tx!=null){goalArrow.visible=true;goalArrow.position.set(tx,(job&&job.rings?16:high?9:5)+Math.sin(clock*4)*.8,tz);goalArrow.rotation.y+=dt*2;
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
  const rr=Math.random();clearRings();if(job&&job.boards)for(const p of job.boards)removeProp(p);
  type=type||forceType||(save.jobs>=2&&rr<.1?'heist':save.jobs>=1&&rr<.22?'stunt':save.jobs>=1&&rr<.34?'checkpoint':rr<.44?'vip':rr<.6?'double':rr<.74?'hot':'normal');
  if(type==='stunt'){newStunt();return;}
  const s1=makeSpot(player,110,1e9),spots=[s1];if(type==='vip')s1.name=['Boss Bianca','Duke Dimples','Lady Loot','Sir Swipe'][Math.floor(Math.random()*4)];
  if(type==='double'){const s2=makeSpot({x:s1.px,z:s1.pz},90,230);if(s2.name===s1.name)s2.name=NAMES[(NAMES.indexOf(s1.name)+3)%NAMES.length];spots.push(s2);}
  const last=spots[spots.length-1];const hs=hideouts.filter(h=>Math.hypot(h.x-last.px,h.z-last.pz)>220);const hide=hs[Math.floor(Math.random()*hs.length)]||hideouts[0];
  job={type,spots,idx:0,hide,picked:false,bonus:0,maxHeat:0,base:0,timer:0,crack:0,name:s1.name};
  spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.userData.run=null;m.userData.hat.visible=type==='vip';m.position.set(q.cx,.03,q.cz);m.rotation.y=q.rot;});
  for(let i=spots.length;i<crooks.length;i++)crooks[i].visible=false;
  if(heistTruck)heistTruck.visible=false;
  if(type==='heist'){if(!heistTruck)heistTruck=makeCar('armored',0xffd35a,0xffc020,{gold:true});const dir=[-s1.side[1],s1.side[0]];
    heistTruck.position.set(s1.x-s1.side[0]*1.4+dir[0]*8,0,s1.z-s1.side[1]*1.4+dir[1]*8);heistTruck.rotation.set(0,Math.atan2(dir[0],dir[1]),0);heistTruck.visible=true;}
  pickMarker.position.set(s1.px,0,s1.pz);pickMarker.visible=true;hideMarker.visible=false;updateJobHud();
  if(type!=='normal')msg(type==='heist'?'💎 BIG HEIST! Crack the armoured truck — worth 3×':type==='double'?'👯 Two bandits need a ride — pick up both':type==='vip'?`🎩 VIP job! ${s1.name} pays double — but the police come faster`:type==='checkpoint'?'⭕ Checkpoint getaway: after the pickup, drive through every ring before time runs out':'🔥 Hot loot job — be quick for extra cash',2.8);}
function jobTag(){return job.type==='hot'?'🔥 HOT':job.type==='double'?'👯 ×2':job.type==='heist'?'💎 HEIST':job.type==='vip'?'🎩 VIP':job.type==='checkpoint'?'⭕ RINGS':'';}
function updateJobHud(){if(!job){$('job').textContent='';return;}const q=curSpot();let t;
  if(job.type==='stunt'){$('job').textContent=job.sub==='jump'?`🎬 Stunt: jump ${job.need} m+ off the 🟡 marked ramp`:`🎬 Stunt: smash the billboards · ${4-job.boards.length}/4 · ⏱ ${Math.ceil(Math.max(0,job.timer))}s`;return;}
  if(job.rings){$('job').textContent=`⭕ Ring ${job.ri+1}/${job.rings.length} · ⏱ ${Math.ceil(Math.max(0,job.timer))}s · loot $${lootNow()}`;return;}
  if(job.type==='heist'&&!job.picked)t='💎 Big heist — stop at the 🟡 armoured truck';
  else if(q&&!job.picked)t=`🦝 ${q.name} is waiting — 🟡 yellow light`;
  else if(q)t=`🦝 Now pick up ${q.name} 🟡 · loot $${lootNow()}`;
  else t=`🦝 loot $${lootNow()} → 🟢 hideout`;
  if(job.type==='hot'&&job.picked)t+=job.timer>0?` · ⏱ ${Math.ceil(job.timer)}s`:' · cooled off';
  const tag=jobTag();$('job').textContent=(tag&&job.type!=='heist'?tag+' · ':'')+t;}
function lootNow(){if(!job)return 0;const m=job.type==='heist'?3:job.type==='double'?1.6:job.type==='vip'?2.2:job.type==='checkpoint'?(job.ringsDone?2:job.ringsFailed?.8:1.2):(job.type==='hot'&&job.timer>0)?1.6:1;
  return Math.round(job.base*m*(1+0.35*Math.ceil(job.maxHeat)))+(job.bonus|0);}
function board(){const q=curSpot(),m=crooks[job.idx];if(m)m.visible=false;const first=!job.picked;job.idx++;
  if(first){job.picked=true;let path=0;for(let i=1;i<job.spots.length;i++)path+=Math.hypot(job.spots[i].px-job.spots[i-1].px,job.spots[i].pz-job.spots[i-1].pz);
    const L=job.spots[job.spots.length-1];job.base=Math.round(90+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))*0.7);
    heat=Math.max(heat,job.type==='heist'?3:job.type==='vip'?2:1);job.maxHeat=heat;job.pickT=clock;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};evaded=false;rbT=job.type==='heist'?4:9;
    if(job.type==='hot')job.timer=Math.round(30+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))/14);
    for(let k=0;k<(job.type==='heist'?5:3);k++)spawnCopNear(55,110);}
  else heat=Math.min(5,heat+.6);
  const nx=curSpot();
  if(nx){pickMarker.position.set(nx.px,0,nx.pz);pickMarker.visible=true;hideMarker.visible=false;msg(`🦝 ${q.name} hopped in! Now grab ${nx.name} — follow the green arrow`,3.2);}
  else if(job.type==='checkpoint'){pickMarker.visible=false;hideMarker.visible=false;buildRings();msg(`⭕ ${q.name} hopped in! Fly through all ${job.rings.length} rings in ${job.ringTime}s for double loot`,3.2);}
  else{pickMarker.visible=false;hideMarker.position.set(job.hide.x,0,job.hide.z);hideMarker.visible=true;
    msg(job.type==='heist'?'💎 Truck cracked! Lose the cops, then go to the 🟢 hideout':job.type==='hot'?`🔥 Hot loot! Reach the 🟢 hideout in ${job.timer}s for extra cash`:`🦝 ${q.name} hopped in! Lose the cops, then go to the 🟢 hideout`,3.5);}
  jingle([0,4,7,12],'square',.07);updateJobHud();}
function deliver(){const pay=lootNow();save.cash+=pay;save.jobs++;save.bestHeat=Math.max(save.bestHeat,Math.ceil(job.maxHeat));
  const dur=clock-(job.pickT||clock);stat('earned',pay);if(dur>5){stat('longestChase',dur,true);const s=ST();if(!s.fastest||dur<s.fastest)s.fastest=dur;}
  if(job.type==='heist')stat('heists');if(job.type==='vip')stat('vips');if(night>.5)stat('nightJobs');addXP(pay*.5+60);persist();
  burst(job.hide.x,2,job.hide.z,80,[0xffd23a,0x3fdc7a,0xff6fb0,0x22e4ff],9,10,14,1.6);jingle([0,4,7,12,16,19,24],'triangle',.12,.07);tone(1568,.5,'sine',.08,.5);
  msg(job.type==='heist'?`💎 HUGE SCORE! The gang pays you $${pay}`:job.spots.length>1?`💰 Cha-ching! ${job.spots.map(q=>q.name).join(' and ')} pay you $${pay}`:`💰 Cha-ching! ${job.spots[0].name} pays you $${pay}`,3);
  job.spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.position.set(job.hide.x,0.03,job.hide.z+i*1.6);m.userData.run={x:job.hide.face-job.hide.fx*1,z:job.hide.z+i*1.6,t:0};});
  if(heistTruck)heistTruck.visible=false;
  clearRings();hideMarker.visible=false;job=null;heat=0;angry=false;clearChase();checkAch();player.health=Math.min(player.spec.hp,player.health+player.spec.hp*0.3);updateJobHud();
  setTimeout(()=>{if(state!=='title'&&!job)newJob();},3500);}
function busted(why){if(state!=='play')return;state='busted';const lost=job&&job.picked?lootNow():0;
  if(!job||!job.picked){const fine=Math.min(150,Math.round(save.cash*0.1));save.cash-=fine;persist();$('bText').textContent=(why||'The police stopped you.')+(fine?` You paid a $${fine} fine.`:'');}
  else $('bText').textContent=(why||`The police caught ${job.spots.slice(0,job.idx).map(q=>q.name).join(' and ')}.`)+` The $${lost} loot is gone.`;
  $('bTitle').textContent='🚔 BUSTED!';$('busted').classList.add('on');jingle([7,4,0,-5],'square',.08,.18);}
function afterBust(){$('busted').classList.remove('on');clearRings();if(job&&job.boards)for(const p of job.boards)removeProp(p);clearGadgets();job=null;heat=0;angry=false;bustT=0;hideMarker.visible=false;pickMarker.visible=false;clearChase();
  for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;
  while(cops.length)removeCop(cops[0]);Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0,y:0,vy:0,health:player.spec.hp,nitro:player.spec.nitroCap,popped:false});rebuildMesh();
  newJob();state='play';}
function resetCar(){const p=player;let best=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.hypot(i*BL-p.x,j*BL-p.z);if(d<bd){bd=d;best=[i,j];}}
  if(insideSolid(p.x,p.z)||bd<60){if(insideSolid(p.x,p.z)){p.x=best[0]*BL;p.z=best[1]*BL;}}p.y=heightAt(p.x,p.z);p.vy=0;p.vx=p.vz=0;p.onGround=true;msg('🔄 Back on the road',1.2);}
function nearestNode(x,z){return[clamp(Math.round(x/BL),0,N),clamp(Math.round(z/BL),0,N)];}
const LOOP_PTS=[];for(let v=LOOP0;v<=LOOP1;v+=64)for(const p of [[v,LOOP0],[v,LOOP1],[LOOP0,v],[LOOP1,v]])if(!(p[0]>BAY.x0-8&&p[0]<BAY.x1+8))LOOP_PTS.push(p);
function spawnCopNear(dmin,dmax,type){const opts=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=i*BL,z=j*BL,d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  for(const [x,z] of LOOP_PTS){const d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  if(!opts.length)return null;const [x,z]=opts[Math.floor(Math.random()*opts.length)];const c=spawnCop(x,z,'search',type||pickCopType());c.h=Math.atan2(player.x-x,player.z-z);return c;}

// ---------------- chase extras (2026-12-02): roadblocks, spikes, helicopter, hiding, pickups, tricks ----------------
function coverAt(x,z){for(const c of COVER)if(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)return c;return null;}
function underTrees(x,z){for(const t of parkTrees)if((t.x-x)*(t.x-x)+(t.z-z)*(t.z-z)<16)return true;return false;}
function pop(text){const el=document.createElement('div');el.className='pop';el.textContent=text;$('pops').appendChild(el);setTimeout(()=>el.remove(),1400);}
// trick money goes into the loot bag while you carry a bandit (lost if busted), straight to your cash otherwise
function bonus(amt,label){addXP(amt*.4);if(job&&job.picked)job.bonus=(job.bonus||0)+amt;else{save.cash+=amt;persist();}pop(label+' +$'+amt);tone(1046,.1,'triangle',.06);tone(1318,.12,'triangle',.05,.06);}
function honk(){if(CARS[save.sel].kind==='icecream'){jingle([0,4,7,4,0,4,7,12],'triangle',.08,.13);return;}tone(392,.22,'square',.06);tone(494,.22,'square',.05);}
function honkTraffic(t){const f=t.kind==='bus'?220:t.kind==='icecream'?660:330;tone(f,.16,'square',.035);tone(f*1.26,.16,'square',.03,.2);}
function crush(o){o.squash=5;if(o.type==='traffic')o.stun=Math.max(o.stun,5);else{o.spin=Math.max(o.spin||0,3);o.parked=false;}
  if(o.type==='cop')wreck(o);burst(o.x,1,o.z,30,[0xffd35a,0xff8a3a,0xffffff,0x9be3b0],7,6,14,.7);crashSnd(.5);shake=Math.max(shake,.4);bonus(o.type==='cop'?40:20,'🦶 SQUASH');}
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

// ================= 2026-12-03 round: gadgets, day & night, rain, new jobs, gold stars, rank, achievements =================
// ---- rank & XP ----
const RANKS=['Rookie','Getaway Kid','Wheelman','Road Runner','Night Rider','Street Legend','Ghost Driver','Siren Slayer','Kingpin','Living Legend'];
function xpNeed(L){return 100*(L-1)*L;}                 // total XP needed to reach level L
function levelOf(xp){let L=1;while(xp>=xpNeed(L+1))L++;return L;}
function rankName(L){return L<=RANKS.length?RANKS[L-1]:RANKS[RANKS.length-1]+' '+(L-RANKS.length+1);}
const ST=()=>save.stats;
function stat(k,v,max){const s=ST();if(max)s[k]=Math.max(s[k]||0,v);else s[k]=(s[k]||0)+(v==null?1:v);}
function addXP(n){n=Math.round(n);if(!(n>0))return;const before=levelOf(save.xp);save.xp+=n;const after=levelOf(save.xp);persist();if(after>before)levelUp(after);}
function levelUp(L){const un=[...Object.values(GADGETS).filter(g=>g.rank===L).map(g=>g.ic+' '+g.n),...Object.values(CARS).filter(c=>c.rank===L).map(c=>'🚗 '+c.name)];
  toast('🎖️',`Rank up! Level ${L} — ${rankName(L)}`,un.length?'New in the garage: '+un.join(', '):'');jingle([0,4,7,12,16],'square',.08,.08);
  if(player)burst(player.x,2,player.z,50,[0xffd23a,0xffffff,0x6bd5ff],7,8,12,1.2);checkAch();}
// ---- toasts (achievements and rank-ups) ----
function toast(ic,title,sub){const el=document.createElement('div');el.className='toast panel';el.innerHTML=`<b>${ic}</b><div><div class="tt"></div><small></small></div>`;
  el.querySelector('.tt').textContent=title;el.querySelector('small').textContent=sub||'';$('toasts').appendChild(el);setTimeout(()=>el.remove(),4200);}
// ---- achievements ----
const ACH=[
  {id:'first',ic:'🦝',n:'First Ride',d:'Deliver your first bandit',ok:s=>save.jobs>=1},
  {id:'jobs10',ic:'💼',n:'Regular',d:'Deliver 10 bandits',ok:s=>save.jobs>=10},
  {id:'heist',ic:'💎',n:'Big Score',d:'Finish an armoured-truck heist',ok:s=>(s.heists|0)>=1},
  {id:'wanted',ic:'⭐',n:'Most Wanted',d:'Reach 5 police stars',ok:s=>(s.maxStars|0)>=5},
  {id:'sky',ic:'🛫',n:'Sky High',d:'Jump 30 m in one go',ok:s=>(s.longestJump|0)>=30},
  {id:'drift',ic:'🌀',n:'Sideways',d:'Hold a drift for 3 seconds',ok:s=>(s.bestDrift||0)>=3},
  {id:'wreck',ic:'💥',n:'Pile-up',d:'Wreck 10 police cars',ok:s=>(s.wrecked|0)>=10},
  {id:'stars5',ic:'🌟',n:'Stargazer',d:'Find 5 gold stars',ok:s=>save.found.length>=5},
  {id:'stars20',ic:'👑',n:'All That Glitters',d:'Find all 20 gold stars',ok:s=>save.found.length>=20},
  {id:'gadgets',ic:'🧰',n:'Gadgeteer',d:'Use every gadget at least once',ok:s=>Object.keys(GADGETS).every(k=>save.used[k])},
  {id:'rings',ic:'⭕',n:'Ring Master',d:'Finish a checkpoint getaway',ok:s=>(s.rings|0)>=1},
  {id:'stunt',ic:'🎬',n:'Stunt Double',d:'Finish a stunt job',ok:s=>(s.stunts|0)>=1},
  {id:'vip',ic:'🎩',n:'VIP Service',d:'Deliver a VIP bandit',ok:s=>(s.vips|0)>=1},
  {id:'night',ic:'🌙',n:'Night Owl',d:'Deliver a bandit at night',ok:s=>(s.nightJobs|0)>=1},
  {id:'rain',ic:'🌧️',n:'Wet Wheels',d:'Lose the police in the rain',ok:s=>(s.rainEscapes|0)>=1},
  {id:'rank5',ic:'🎖️',n:'Street Legend',d:'Reach rank 6',ok:s=>levelOf(save.xp)>=6},
];
function checkAch(){let any=false;for(const a of ACH){if(save.ach[a.id])continue;if(a.ok(ST())){save.ach[a.id]=Date.now();any=true;toast('🏆','Achievement: '+a.n,a.d);tone(1318,.15,'triangle',.08);tone(1760,.25,'triangle',.07,.12);}}
  if(any)persist();}
function wreck(c){if(c.wrT&&clock-c.wrT<4)return;c.wrT=clock;stat('wrecked');addXP(15);}
function spinCop(c,t){if(c.ctype==='bike'){fallBike(c);return;}c.spin=Math.max(c.spin||0,t);wreck(c);}
function fallBike(c){if(c.fallen>0)return;c.fallen=4.5;c.spin=0;wreck(c);burst(c.x,.8,c.z,22,[0xffffff,0x6f8dff,0xffd35a],5,4,14,.6);crashSnd(.35);if(msgT<.5)pop('🏍️ BIKE DOWN');}

// ---- gadgets ----
const GADGETS={oil:{ic:'🛢️',n:'Oil slick',d:'Leaves a slippery puddle — police cars that drive over it spin out.',key:'1',cd:12,price:600,rank:2},
  smoke:{ic:'💨',n:'Smoke screen',d:'A thick cloud behind you — police inside it (or behind it) can\'t see you.',key:'2',cd:16,price:900,rank:3},
  spike:{ic:'📌',n:'Spike drop',d:'Drops your own spike strip — police that cross it spin out with flat tyres.',key:'3',cd:14,price:1300,rank:4},
  emp:{ic:'🔵',n:'EMP pulse',d:'A blue blast that stalls every police car close by (and the helicopter light) for 3 seconds.',key:'4',cd:22,price:2200,rank:6}};
const GKEYS=Object.keys(GADGETS);const gcd={oil:0,smoke:0,spike:0,emp:0};
const slicks=[],smokes=[],mySpikes=[],empRings=[];
const slickGeo=new THREE.CircleGeometry(4.2,28);slickGeo.rotateX(-Math.PI/2);
const slickMat=TM(new THREE.MeshStandardMaterial({roughness:.08,metalness:.6,transparent:true,opacity:.88,polygonOffset:true,polygonOffsetFactor:-3}),{color:0x2a2440,emissive:0x000000},{color:0x10081e,emissive:0x5a2a9a,emissiveIntensity:.5});
const puffGeo=new THREE.SphereGeometry(1,10,8);
const empGeo=new THREE.TorusGeometry(1,.12,6,48);empGeo.rotateX(Math.PI/2);
function useGadget(k){const G=GADGETS[k];if(!G||state!=='play'||!save.gad[k]||gcd[k]>0||paintBusy>0)return false;gcd[k]=G.cd;const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h);
  stat('gadgets');if(!save.used[k]){save.used[k]=1;persist();}
  if(k==='oil'){const x=P.x-fx*5,z=P.z-fz*5;const m=new THREE.Mesh(slickGeo,slickMat);m.position.set(x,.06,z);m.receiveShadow=true;scene.add(m);slicks.push({m,x,z,r:4.2,t:18,hit:new Set()});
    tone(140,.35,'sine',.09);burst(x,.3,z,18,[0x1a1a22,0x3a3a50,0x6a5a9a],4,2,12,.5);pop('🛢️ OIL SLICK');}
  else if(k==='smoke'){const x=P.x-fx*7,z=P.z-fz*7,g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:THEME==='cozy'?0xe8e4ee:0x6a5aa8,emissive:THEME==='cozy'?0x000000:0x2a1a5a,roughness:1,transparent:true,opacity:.92,depthWrite:false});
    for(let n=0;n<14;n++){const s=new THREE.Mesh(puffGeo,mat);const a=Math.random()*6.28,r=Math.random();s.position.set(Math.cos(a)*r*7,1.5+Math.random()*4,Math.sin(a)*r*7);s.userData.s=rnd(2.6,4.2);g.add(s);}
    g.position.set(x,0,z);g.scale.setScalar(.2);scene.add(g);smokes.push({g,mat,x,z,r:2,t:10});tone(220,.6,'sawtooth',.03);pop('💨 SMOKE SCREEN');}
  else if(k==='spike'){const x=P.x-fx*6,z=P.z-fz*6,len=9;const m=new THREE.Mesh(boxG(len,.12,1.3),spikeMat);m.position.set(x,.08,z);m.rotation.y=P.h;scene.add(m);
    mySpikes.push({m,x,z,ax:Math.cos(P.h),az:-Math.sin(P.h),len,t:22,hits:0});tone(880,.1,'square',.05);tone(660,.1,'square',.05,.1);pop('📌 SPIKES DROPPED');}
  else if(k==='emp'){const ring=new THREE.Mesh(empGeo,new THREE.MeshBasicMaterial({color:0x4fb8ff,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));ring.position.set(P.x,1,P.z);scene.add(ring);empRings.push({m:ring,t:0});
    let n=0;for(const c of cops){if(Math.hypot(c.x-P.x,c.z-P.z)<50){c.stall=3;n++;}}if(heli&&Math.hypot(heli.sx-P.x,heli.sz-P.z)<80)heli.stall=3;bustT=0;
    tone(1200,.5,'sine',.08);tone(300,.6,'square',.04);shake=Math.max(shake,.25);burst(P.x,1.5,P.z,60,[0x4fb8ff,0xffffff,0x9be3ff],14,3,2,.6);pop(n?`🔵 EMP — ${n} STALLED`:'🔵 EMP');}
  renderGadgetBar();return true;}
function segDist(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;const t=clamp(((px-ax)*vx+(pz-az)*vz)/l2,0,1);return Math.hypot(ax+vx*t-px,az+vz*t-pz);}
function smokeBlocks(ax,az,bx,bz){for(const s of smokes)if(s.r>3&&segDist(s.x,s.z,ax,az,bx,bz)<s.r*.85)return true;return false;}
function updateGadgets(dt){for(const k of GKEYS)if(gcd[k]>0)gcd[k]=Math.max(0,gcd[k]-dt);
  for(const s of [...slicks]){s.t-=dt;if(s.t<=0){scene.remove(s.m);slicks.splice(slicks.indexOf(s),1);continue;}
    for(const c of cops){if(s.hit.has(c)||c.parked||c.y>.8)continue;if(Math.hypot(c.x-s.x,c.z-s.z)<s.r+.5&&Math.hypot(c.vx,c.vz)>6){s.hit.add(c);spinCop(c,2.4);c.vx*=1.1;c.vz*=1.1;burst(c.x,.4,c.z,10,[0x1a1a22,0x6a5a9a],4,2,12,.4);}}
    for(const t of traffic)if(Math.hypot(t.x-s.x,t.z-s.z)<s.r&&!(t.stun>0))t.stun=1.5;
    if(s.t<2)s.m.scale.setScalar(s.t/2);}
  for(const s of [...smokes]){s.t-=dt;s.r=Math.min(12,s.r+dt*10);s.g.scale.setScalar(s.r/9);for(const p of s.g.children){p.scale.setScalar(p.userData.s*(1+Math.sin(clock*1.5+p.position.x)*.08));p.position.y+=dt*.15;}
    s.mat.opacity=Math.min(.92,s.t/2.5*.92);if(s.t<=0){scene.remove(s.g);s.mat.dispose();smokes.splice(smokes.indexOf(s),1);}}
  for(const sp of [...mySpikes]){sp.t-=dt;let gone=sp.t<=0;
    for(const c of cops){if(c.flat>0||c.parked||c.y>.7)continue;const dx=c.x-sp.x,dz=c.z-sp.z,al=dx*sp.ax+dz*sp.az,ac=Math.abs(-dx*sp.az+dz*sp.ax);
      if(Math.abs(al)<sp.len/2+.5&&ac<1.6){c.flat=12;spinCop(c,1.4);sp.hits++;burst(c.x,.4,c.z,16,[0x2a2a2a,0xffd23a],5,3,12,.4);crashSnd(.25);if(sp.hits>=3)gone=true;}}
    if(gone){scene.remove(sp.m);mySpikes.splice(mySpikes.indexOf(sp),1);}}
  for(const r of [...empRings]){r.t+=dt;const k=r.t/.7;r.m.scale.setScalar(1+k*50);r.m.material.opacity=Math.max(0,.9*(1-k));r.m.position.set(player.x,1,player.z);if(k>=1){scene.remove(r.m);r.m.material.dispose();empRings.splice(empRings.indexOf(r),1);}}}
function clearGadgets(){for(const s of slicks)scene.remove(s.m);for(const s of smokes){scene.remove(s.g);s.mat.dispose();}for(const s of mySpikes)scene.remove(s.m);slicks.length=smokes.length=mySpikes.length=0;}
function renderGadgetBar(){const own=GKEYS.filter(k=>save.gad[k]);const bar=$('gadgets');bar.style.display=own.length?'flex':'none';
  if(bar.dataset.own!==own.join()){bar.dataset.own=own.join();bar.innerHTML=own.map(k=>`<button class="gd" data-k="${k}" title="${GADGETS[k].n} (${GADGETS[k].key})"><span>${GADGETS[k].ic}</span><kbd>${GADGETS[k].key}</kbd><i></i><em></em></button>`).join('');
    [...bar.querySelectorAll('.gd')].forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();useGadget(b.dataset.k);}));}}
function drawGadgetBar(){for(const b of $('gadgets').children){const k=b.dataset.k,f=gcd[k]/GADGETS[k].cd;b.querySelector('i').style.height=Math.round(f*100)+'%';b.querySelector('em').textContent=gcd[k]>0?Math.ceil(gcd[k]):'';b.classList.toggle('rdy',!(gcd[k]>0));}}

// ---- day, night and rain ----
const DAY_LEN=300;let dayT=.1,night=0,dusk=0,rain=0,rainWant=0,rainT=80,dayApplyT=0;
const SKY={day:{cozy:[0x8fd0ff,0xd8f0ff,0xfff0dc],space:[0x05031a,0x2a0d4a,0x120a2e]},dusk:{cozy:[0x5a78c8,0xffa07a,0xffd08a],space:[0x1a0630,0x8a1f6a,0xff6a3a]},
  night:{cozy:[0x0a1238,0x1e2a5e,0x2c2f5a],space:[0x010008,0x0c0420,0x080418]},rain:{cozy:[0x8590a4,0xaab2c0,0xc2c8d2],space:[0x0a0a1a,0x1a1430,0x100c22]}};
const _c1=new THREE.Color(),_c2=new THREE.Color();
function mixHex(a,b,t){return _c1.setHex(a).lerp(_c2.setHex(b),clamp(t,0,1)).getHex();}
function dayPhase(){const t=dayT;let n;if(t<.42)n=0;else if(t<.5)n=(t-.42)/.08;else if(t<.86)n=1;else if(t<.94)n=1-(t-.86)/.08;else n=0;n=n*n*(3-2*n);
  const d=clamp(Math.max(1-Math.abs(t-.46)/.05,1-Math.abs(t-.9)/.05),0,1);return [n,d];}
function clockText(){const m=Math.floor(((dayT*24+6)%24)*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
// rain streaks follow the camera
const RN=1300,rainPos=new Float32Array(RN*6),rainGeo=new THREE.BufferGeometry();
for(let i=0;i<RN;i++){const x=rnd(-60,60),y=rnd(0,40),z=rnd(-60,60);rainPos.set([x,y,z,x+.15,y+1.3,z],i*6);}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMat=new THREE.LineBasicMaterial({color:0xb8c8e8,transparent:true,opacity:0,depthWrite:false});
const rainLines=new THREE.LineSegments(rainGeo,rainMat);rainLines.frustumCulled=false;rainLines.visible=false;scene.add(rainLines);
// warm pools of light under the street lamps at night (one instanced mesh)
const poolTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,230,160,1)');gr.addColorStop(1,'rgba(255,230,160,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const poolMat=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});
const poolGeo=new THREE.PlaneGeometry(14,14);poolGeo.rotateX(-Math.PI/2);
const pools=new THREE.InstancedMesh(poolGeo,poolMat,LAMPS.length);{const m=new THREE.Matrix4();LAMPS.forEach((l,i)=>{m.makeTranslation(l.x,.07,l.z);pools.setMatrixAt(i,m);});}pools.frustumCulled=false;pools.visible=false;scene.add(pools);
// your own headlights light up the road
// (no real spotlight: it would cost every pixel all day; the beam on the road is a glowing decal)
function applyDay(){const cz=THEME==='cozy',[n,d]=dayPhase(),r=rain;night=n;dusk=d;
  const sk=(i)=>{let c=mixHex(SKY.day[THEME][i],SKY.dusk[THEME][i],d*(1-n*.6));c=mixHex(c,SKY.night[THEME][i],n);return mixHex(c,SKY.rain[THEME][i],r*(1-n*.5)*.85);};
  paintSky(sk(0),sk(1),sk(2));
  hemi.color.setHex(mixHex(mixHex(cz?0xfff4e0:0x5a66ff,0xffc9a0,d),cz?0x5a6aa8:0x3a3aa0,n));hemi.groundColor.setHex(mixHex(cz?0xb9d7a0:0x150828,0x1a2240,n));
  hemi.intensity=(cz?0.85:1.0)*Math.PI*(1-.6*n)*(1-.3*r);
  sun.color.setHex(mixHex(mixHex(cz?0xfff1d6:0x9aa8ff,0xffa060,d),0x8aa0ff,n));sun.intensity=(cz?1.15:.6)*Math.PI*(1-.78*n)*(1-.55*r);
  scene.fog.color.setHex(mixHex(mixHex(mixHex(cz?0xd6eeff:0x120a2e,cz?0xffc8a8:0x3a1440,d*(1-n)),cz?0x141c3c:0x05030f,n),cz?0x9aa4b4:0x14102a,r*(1-n*.5)));
  scene.fog.near=(cz?260:180)*(1-.35*r);scene.fog.far=(cz?800:660)*(1-.35*r);
  renderer.toneMappingExposure=1.05-.1*n;
  stars.visible=!cz||n>.35;planet.visible=!cz;clouds.visible=cz;cloudMat.color.setHex(mixHex(mixHex(0xffffff,0x8a909c,r),0x3a4268,n));
  lampMat.emissiveIntensity=cz?.2+2.4*n:2+1.2*n;
  for(const m of bldMats){if(cz){m.emissive.setHex(0xffc870).multiplyScalar(n*1.1);}else m.emissiveIntensity=1.1+.6*n;}
  for(const m of towerMats){if(cz){m.emissive.setHex(0x000000);}else m.emissiveIntensity=.7+.35*n;}
  HL.emissiveIntensity=.8+2.8*n;poolMat.opacity=.55*n;pools.visible=n>.03;hconeMat.opacity=.4*n;hconeMat.visible=n>.03;
  for(const m of [roadMat,hwyMat,crossMat,plazaMat])m.roughness=.95-.6*r;for(const m of [roadMat,hwyMat])m.metalness=.25*r;
  rainMat.color.setHex(cz?0xb8c8e8:0x22e4ff);rainMat.opacity=.55*r;rainLines.visible=r>.02;}
function updateDay(dt){dayT=(dayT+dt/DAY_LEN)%1;rainT-=dt;
  if(rainT<=0){if(rainWant){rainWant=0;rainT=rnd(90,160);}else if(Math.random()<.4){rainWant=1;rainT=rnd(45,80);if(state==='play')msg('🌧️ It\'s starting to rain — the roads are slippery',2);}else rainT=rnd(60,100);}
  rain+=(rainWant-rain)*Math.min(1,dt/5);
  dayApplyT-=dt;if(dayApplyT<=0){dayApplyT=.25;applyDay();}
  if(rainLines.visible){const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,fall=42*dt;
    for(let i=0;i<RN;i++){const o=i*6;let x=rainPos[o],y=rainPos[o+1]-fall,z=rainPos[o+2];
      if(y<cy-22||y<-.5){y+=40;x=cx+rnd(-60,60);z=cz+rnd(-60,60);}if(x-cx>60)x-=120;else if(cx-x>60)x+=120;if(z-cz>60)z-=120;else if(cz-z>60)z+=120;
      rainPos[o]=x;rainPos[o+1]=y;rainPos[o+2]=z;rainPos[o+3]=x+.15;rainPos[o+4]=y+1.3;rainPos[o+5]=z;}
    rainGeo.attributes.position.needsUpdate=true;
    if(player&&Math.random()<rain*.8)burst(player.x+rnd(-14,14),.1,player.z+rnd(-14,14),2,THEME==='cozy'?[0xd8e4ff,0xffffff]:[0x22e4ff,0x9be3ff],1.2,1.5,10,.3);}}

// ---- gold stars hidden around town ----
const starShape=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.45:1.1;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)s.lineTo(x,y);else s.moveTo(x,y);}s.closePath();return s;})();
const starGeo=new THREE.ExtrudeGeometry(starShape,{depth:.3,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1});starGeo.center();
const starMat=new THREE.MeshStandardMaterial({color:0xffd23a,emissive:0xffa000,emissiveIntensity:.8,metalness:.4,roughness:.3});
const GOLD=[];
{const add=(x,z,y,where)=>{if(GOLD.length<20)GOLD.push({x,z,y,where});};
 for(const r of ramps.filter(r=>r.tag==='plaza').slice(0,6))add(r.x+r.dx*(r.len/2+6),r.z+r.dz*(r.len/2+6),r.h+1.2,'air');
 const al=alleys.length,step=Math.max(1,Math.floor(al/5));for(let k=0;k<5&&k*step<al;k++){const a=alleys[k*step];add(a.x,a.z,1.3,'alley');}
 {const cap={pond:2,yard:2,lot:2,dock:1,tunnel:1,barn:1},got={};for(const y of yards){if((got[y.t]|0)>=(cap[y.t]|0))continue;got[y.t]=(got[y.t]|0)+1;add(y.x,y.z,1.3,y.t);}}
 add(WORLD,LOOP0+0,1.3,'corner');add(LOOP0,LOOP1,1.3,'corner');add((BAY.x0+BAY.x1)/2,WORLD/2,1.3,'bridge');add(LOOP1,LOOP0,1.3,'corner');
 for(let k=0;GOLD.length<20&&k<curbSpots.length;k+=37){const q=curbSpots[k];add(q.x,q.z,1.3,'curb');}
 GOLD.forEach((s,i)=>{s.i=i;s.m=new THREE.Mesh(starGeo,starMat);s.m.position.set(s.x,s.y,s.z);s.m.visible=!save.found.includes(i);scene.add(s.m);});}
function collectStar(s){if(save.found.includes(s.i))return;save.found.push(s.i);s.m.visible=false;persist();
  burst(s.x,s.y,s.z,50,[0xffd23a,0xffffff,0xffa000],7,6,10,1);jingle([0,4,7,12,16,19],'triangle',.1,.06);
  save.cash+=100;addXP(100);pop(`⭐ GOLD STAR ${save.found.length}/20  +$100`);
  if(save.found.length>=20&&!save.owned.starlight){save.owned.starlight=true;persist();toast('🌟','All 20 gold stars!','The gold Starlight car is waiting in your garage — free!');}
  checkAch();}
function updateStars(dt){const P=player;for(const s of GOLD){if(!s.m.visible)continue;s.m.rotation.y+=dt*2.5;
  const dx=P.x-s.x,dz=P.z-s.z;if(dx*dx+dz*dz<12.25&&P.y+1.2>s.y-1.9&&P.y<s.y+2)collectStar(s);}}

// ---- new jobs: checkpoint getaway, stunts, VIP ----
const ringGeo=new THREE.TorusGeometry(7,.55,8,36);
const ringMats=[new THREE.MeshBasicMaterial({color:0xffd23a,toneMapped:false}),new THREE.MeshBasicMaterial({color:0x6bd5ff,transparent:true,opacity:.45,toneMapped:false})];
function buildRings(){const P=player;let [i,j]=nearestNode(P.x,P.z);const seen=new Set([i+','+j]),pts=[];let pi=i,pj=j;
  for(let n=0;n<5;n++){let tries=0,ni,nj;do{const dir=[[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,1],[1,-1],[-1,-1]][Math.floor(Math.random()*8)];ni=pi+dir[0];nj=pj+dir[1];tries++;}
    while((ni<0||nj<0||ni>N||nj>N||seen.has(ni+','+nj))&&tries<40);if(tries>=40)break;seen.add(ni+','+nj);pts.push([ni,nj]);pi=ni;pj=nj;}
  let px=P.x,pz=P.z,dist=0;job.rings=pts.map(([a,b])=>{const x=a*BL,z=b*BL,h=Math.atan2(x-px,z-pz);dist+=Math.hypot(x-px,z-pz);px=x;pz=z;
    const m=new THREE.Mesh(ringGeo,ringMats[1]);m.position.set(x,7.2,z);m.rotation.y=h;scene.add(m);return {x,z,m};});
  job.ri=0;job.ringTime=Math.round(dist/19+10);job.timer=job.ringTime;if(job.rings.length)job.rings[0].m.material=ringMats[0];}
function clearRings(){if(job&&job.rings){for(const r of job.rings)scene.remove(r.m);job.rings=null;}}
function updateRings(dt){if(!job||!job.rings)return;const P=player,r=job.rings[job.ri];job.timer-=dt;
  for(const q of job.rings)q.m.rotation.z+=dt*.8;
  if(Math.hypot(P.x-r.x,P.z-r.z)<8){scene.remove(r.m);job.ri++;tone(880+job.ri*120,.15,'triangle',.08);burst(r.x,4,r.z,30,[0xffd23a,0xffffff],8,4,6,.6);
    if(job.ri>=job.rings.length){job.rings=null;job.ringsDone=true;stat('rings');msg('⭕ All rings done! Double loot — now lose them and get to the 🟢 hideout',3);showHide();checkAch();}
    else{job.rings[job.ri].m.material=ringMats[0];pop(`⭕ ${job.ri}/${job.rings.length}`);}return;}
  if(job.timer<=0){clearRings();job.ringsFailed=true;msg('⏰ Out of time — the gang pays less. Get to the 🟢 hideout',2.6);showHide();}}
function showHide(){pickMarker.visible=false;hideMarker.position.set(job.hide.x,0,job.hide.z);hideMarker.visible=true;}
// stunt jobs: a film crew wants a big jump off one ramp, or every billboard smashed
const boardTex=['SIREN COLA','RACCOON TV','TOP SPEED','CRASH ME!'].map((t,i)=>canvasTex(256,128,(g,w,h)=>{g.fillStyle=['#ef8a5a','#5a7bd8','#3fae6a','#d65aa8'][i];g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
  g.fillStyle='#fff';g.font='900 40px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2);}));
const boardMats=boardTex.map(t=>new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.25}));
function newStunt(){const P=player;const sub=Math.random()<.5?'jump':'boards';
  job={type:'stunt',sub,spots:[],idx:0,picked:false,bonus:0,maxHeat:0,base:0,timer:0,crack:0,name:'Film crew'};
  for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;hideMarker.visible=false;
  if(sub==='jump'){const ok=ramps.filter(r=>r.tag==='plaza'&&Math.hypot(r.x-P.x,r.z-P.z)>60);const r=ok[Math.floor(Math.random()*ok.length)]||ramps[0];
    job.ramp=r;job.need=r.h>=2.4?20:18;pickMarker.position.set(r.x,0,r.z);pickMarker.visible=true;msg(`🎬 Stunt job! Jump ${job.need} m or more off the marked ramp`,3);}
  else{const c=curbSpots.filter(q=>{const d=Math.hypot(q.x-P.x,q.z-P.z);return d>40&&d<260;});job.boards=[];
    for(let k=0;k<4&&c.length;k++){const q=c.splice(Math.floor(Math.random()*c.length),1)[0];const p=addProp('board',q.x+q.side[0]*1.2,q.z+q.side[1]*1.2,Math.atan2(q.side[0],q.side[1]));p.m.material=boardMats[k%4];job.boards.push(p);}
    job.timer=75;pickMarker.visible=false;msg('🎬 Stunt job! Smash all 4 billboards before time runs out',3);}
  updateJobHud();}
function onBoard(p){if(!job||job.type!=='stunt'||!job.boards)return;const i=job.boards.indexOf(p);if(i<0)return;job.boards.splice(i,1);p.board=false;crashSnd(.35);pop(`🪧 SMASH! ${4-job.boards.length}/4`);
  if(!job.boards.length)stuntDone(260+Math.round(job.timer*4));}
function stuntDone(pay){save.cash+=pay;stat('stunts');save.jobs++;addXP(pay*.6+80);persist();jingle([0,4,7,12,16,19,24],'triangle',.12,.07);msg(`🎬 That's a wrap! The film crew pays you $${pay}`,3);
  burst(player.x,2,player.z,70,[0xffd23a,0x3fdc7a,0xff6fb0,0x22e4ff],9,10,14,1.4);endStunt();checkAch();setTimeout(()=>{if(state!=='title'&&!job)newJob();},3500);}
function endStunt(){if(job&&job.boards)for(const p of job.boards)removeProp(p);pickMarker.visible=false;job=null;updateJobHud();}
let takeoff=null;
function trackJump(P,wasGround){if(wasGround&&!P.onGround){takeoff={x:P.x,z:P.z,t:clock};}
  else if(!wasGround&&P.onGround&&takeoff){const d=Math.round(Math.hypot(P.x-takeoff.x,P.z-takeoff.z));const air=clock-takeoff.t;const t0=takeoff;takeoff=null;if(air<.35)return;
    stat('longestJump',d,true);if(d>=12)pop(`📏 ${d} m`);
    if(job&&job.type==='stunt'&&job.sub==='jump'){const r=job.ramp;if(Math.hypot(t0.x-r.x,t0.z-r.z)<12){if(d>=job.need)stuntDone(240+(d-job.need)*15);else{pop(`🎬 ${d} m — need ${job.need}! Go faster`);}}}
    checkAch();}}
function updateStunt(dt){if(!job||job.type!=='stunt')return;if(job.sub==='boards'){job.timer-=dt;if(job.timer<=0){msg('⏰ Time\'s up — the film crew packed up',2.4);endStunt();setTimeout(()=>{if(state!=='title'&&!job)newJob();},2600);}}}
function jobTarget(){if(!job)return null;
  if(job.type==='stunt'){if(job.sub==='jump')return{x:job.ramp.x,z:job.ramp.z,high:true};let b=null,bd=1e9;for(const p of job.boards||[]){const d=Math.hypot(p.x-player.x,p.z-player.z);if(d<bd){bd=d;b=p;}}return b?{x:b.x,z:b.z,high:true}:null;}
  if(job.rings&&job.rings[job.ri]){const r=job.rings[job.ri];return{x:r.x,z:r.z,high:true,ring:true};}
  const sp=curSpot();if(sp)return{x:sp.cx,z:sp.cz,high:job.type==='heist'};return{x:job.hide.x,z:job.hide.z,high:true};}

// ---- K-9 unit: sniffs out your trail for a while after you lose the police ----
let k9cd=0;
function addDog(mesh){const body=mesh.userData.body,fur=new THREE.MeshStandardMaterial({color:0xb07a4a,roughness:1}),dk=new THREE.MeshStandardMaterial({color:0x3a2a20});
  const g=new THREE.Group();const head=new THREE.Mesh(new THREE.SphereGeometry(.38,12,9),fur);g.add(head);const sn=new THREE.Mesh(boxG(.3,.24,.4),fur);sn.position.set(.32,-.06,0);g.add(sn);
  const nose=new THREE.Mesh(boxG(.12,.1,.12),dk);nose.position.set(.5,0,0);g.add(nose);for(const s of[-1,1]){const e=new THREE.Mesh(boxG(.12,.32,.16),dk);e.position.set(-.05,.32,s*.22);e.rotation.x=s*.4;g.add(e);}
  const tg=new THREE.Mesh(boxG(.16,.04,.1),new THREE.MeshStandardMaterial({color:0xff7a9a}));tg.position.set(.38,-.24,0);g.add(tg);
  g.position.set(1.3,2.3,1.1);body.add(g);mesh.userData.dog=g;
  const sg=canvasTex(256,64,(x,w,h)=>{x.fillStyle='#1a2a6a';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='900 40px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('K-9 UNIT',w/2,h/2+2);});
  for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.65),new THREE.MeshBasicMaterial({map:sg}));p.position.set(s*1.17,2.1,-.6);p.rotation.y=s*Math.PI/2;body.add(p);}}
function spawnK9(){if(k9cd>0)return;k9cd=35;let c=cops.find(q=>q.ctype==='k9');if(!c){c=spawnCopNear(70,150,'k9');if(!c)return;}c.sniff=14;c.mode='chase';
  msg('🐕 A K-9 unit is sniffing out your trail — keep moving!',2.6);tone(300,.12,'square',.05);tone(260,.14,'square',.05,.16);}
function bark(c){const d=Math.hypot(c.x-player.x,c.z-player.z);if(d<120){tone(420,.08,'square',.06*clamp(1-d/120,0,1));tone(360,.1,'square',.05*clamp(1-d/120,0,1),.12);}}

// ---- progress panel ----
function openProg(){if(state==='play'||state==='title'){progPrev=state;state='prog';}else return;renderProg();$('prog').classList.add('on');}
let progPrev='play';
function closeProg(){$('prog').classList.remove('on');state=progPrev==='title'?'title':'play';camInit=false;}
function renderProg(){const L=levelOf(save.xp),a=xpNeed(L),b=xpNeed(L+1),s=ST();
  $('pRank').innerHTML=`<b>🎖️ Level ${L} — ${rankName(L)}</b><div class="bar" style="margin:6px 0"><i style="width:${Math.round((save.xp-a)/(b-a)*100)}%;background:var(--accent)"></i></div><small>${save.xp-a} / ${b-a} XP to level ${L+1}</small>`;
  $('pStars').innerHTML=`<b>⭐ Gold stars: ${save.found.length} / 20</b><div class="starrow">${GOLD.map(g=>save.found.includes(g.i)?'⭐':'☆').join('')}</div><small>${save.found.length>=20?'Starlight unlocked! 🌟':'Find all 20 to unlock the gold Starlight car. Some float over ramps — you have to jump for them.'}</small>`;
  const f=v=>v==null?'—':v;const tm=v=>v?(v>=60?Math.floor(v/60)+'m '+Math.round(v%60)+'s':Math.round(v)+'s'):'—';
  const rows=[['🦝 Bandits delivered',save.jobs],['💰 Cash earned',s.earned?'$'+s.earned.toLocaleString():'—'],['⏱️ Fastest delivery',tm(s.fastest)],['🚨 Longest chase survived',tm(s.longestChase)],
    ['📏 Longest jump',s.longestJump?s.longestJump+' m':'—'],['🌀 Longest drift',s.bestDrift?s.bestDrift.toFixed(1)+' s':'—'],['💥 Police cars wrecked',f(s.wrecked)],['😎 Times you lost them',f(s.escapes)],
    ['⭐ Most stars',f(s.maxStars)],['💨 Near misses',f(s.nearMiss)],['🧰 Gadgets used',f(s.gadgets)],['💎 Heists',f(s.heists)]];
  $('pStats').innerHTML=rows.map(([k,v])=>`<div><span>${k}</span><b>${v==null?0:v}</b></div>`).join('');
  $('pAch').innerHTML=ACH.map(a=>`<div class="ach ${save.ach[a.id]?'got':''}"><b>${save.ach[a.id]?a.ic:'🔒'}</b><div><div>${a.n}</div><small>${a.d}</small></div></div>`).join('');
  $('pAchN').textContent=`${ACH.filter(a=>save.ach[a.id]).length} / ${ACH.length}`;}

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
  c.x=clamp(c.x,LOOP0-60,LOOP1+60);c.z=clamp(c.z,LOOP0-60,LOOP1+60);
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
      if(other.type==='cop'){if(imp>6)heat+=0.18;angry=true;timeSinceSeen=0;if(other.ctype==='bike'&&imp>3)fallBike(other);else if(me.mass>=2&&imp>9&&other.mass<me.mass+.5){spinCop(other,2.6);if(!mon&&msgT<.5)msg('💪 Shoved!',1);}else if(imp>24&&other.mass<3){spinCop(other,1.6);}}
      if(other.type==='traffic'&&job&&job.picked&&imp>8)heat+=0.05;}
  }}

// ---------------- props ----------------
function stepProps(dt){
  const movers=[player,...cops,...traffic];
  for(const p of props){
    if(p.state===0){for(const c of movers){const dx=p.x-c.x,dz=p.z-c.z,rr=c.r+p.rad;if(dx*dx+dz*dz<rr*rr){const vx=c.vx+(c.kx||0),vz=c.vz+(c.kz||0),sp=Math.hypot(vx,vz);
        if(sp>3&&c.y<1.5){p.state=1;p.vx=vx*1.15+rnd(-2,2);p.vz=vz*1.15+rnd(-2,2);p.vy=4+sp*.25;p.sx=rnd(-8,8);p.sz=rnd(-8,8);
          if(c.type==='player'&&p.kind==='board')onBoard(p);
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
  const P=player;let s=P.spec;if(k9cd>0)k9cd-=dt;
  if(rain>.05&&!s.rainGrip)s=Object.assign({},s,{grip:s.grip*(1-.25*rain)});
  if(P.popped){s=Object.assign({},s,{max:s.max*.62,grip:s.grip*.65,acc:s.acc*.75});inp.steer=clamp(inp.steer+Math.sin(clock*11)*.22,-1,1);}
  if(paintBusy>0){paintBusy-=dt;inp.gas=false;inp.brake=true;inp.nitro=false;if(Math.random()<.7)burst(P.x+rnd(-2,2),rnd(.5,2.5),P.z+rnd(-2,2),3,[0xff6fd0,0x6bd5ff,0xffd36b,0x9be3b0],2,2,2,.8);if(paintBusy<=0)finishPaint();}
  if(P.nitroOn)P.nitro=Math.max(0,P.nitro-dt);else P.nitro=Math.min(P.spec.nitroCap,P.nitro+P.spec.nitroRegen*dt);
  const wasG=P.onGround;const r=stepCar(P,inp,s,dt);trackJump(P,wasG);
  // driving into the bay: splash, and you're put back on the shore
  if(P.x>BAY.x0&&P.x<BAY.x1&&P.y<.6&&!BRIDGES.some(z=>Math.abs(P.z-z)<LRH+1)){burst(P.x,.5,P.z,60,[0x8fd3ff,0xffffff],8,10,14,1);crashSnd(.4);
    const L=P.x-BAY.x0<BAY.x1-P.x;Object.assign(P,{x:L?BAY.x0-6:BAY.x1+6,h:L?-Math.PI/2:Math.PI/2,vx:0,vz:0});P.health-=P.spec.hp*.1;msg('🌊 SPLASH! Use the bridges to cross the bay',2);camInit=false;}
  if(r.hit>6){const dmg=(r.hit-6)*0.35*P.spec.armour;P.health-=dmg;P.hitT=clock;driftT=0;shake=Math.max(shake,clamp(r.hit/40,0,.6));crashSnd(r.hit/50);burst(r.hx,1,r.hz,Math.min(26,r.hit|0),[0xffd35a,0xff8a3a,0xffffff],5,4,14,.5);
    if(job&&job.picked)heat+=0.02;}
  // skid marks
  if(P.onGround&&(Math.abs(P.vl)>4.5||(inp.brake&&P.vf>12))){const fx=Math.sin(P.h),fz=Math.cos(P.h);for(const sx of [-.95,.95])skid(P.x-fx*1.4-fz*sx,P.z-fz*1.4+fx*sx,P.h,P.y);
    if(Math.random()<.3)burst(P.x-fx*2,.3,P.z-fz*2,1,THEME==='cozy'?0xffffff:0x9b7bff,1,1.5,-.5,.7);}
  const spd=Math.hypot(P.vx,P.vz);
  // tricks: long drifts and big jumps pay
  if(P.onGround&&Math.abs(P.vl||0)>5.5&&spd>14)driftT+=dt;else if(driftT>0){stat('bestDrift',Math.round(driftT*10)/10,true);if(driftT>1.1)bonus(Math.round(driftT*14),'🌀 DRIFT');driftT=0;}
  if(!P.onGround)airT+=dt;else if(airT>0){if(airT>.7)bonus(Math.round(airT*45),'🛫 BIG AIR');airT=0;}
  if(P.popped&&spd>8&&Math.random()<.5)burst(P.x+rnd(-1.2,1.2),.3,P.z+rnd(-1.2,1.2),2,[0xffd35a,0xff8a3a],3,2,12,.35);
  if(P.health<P.spec.hp*.5&&spd>10&&Math.random()<.06)burst(P.x,1,P.z,3,[0xffd35a,0xffffff],3,3,12,.4);
  dentCheck();
  // police
  const cs=COPSPEC();let seenNow=false;const chasing=!!((job&&job.picked)||angry);const myCover=coverAt(P.x,P.z);const seeR=190*(1-.32*night)*(1-.15*rain);
  for(const c of [...cops]){
    if(c.squash>0)c.squash-=dt;
    const T=COP_TYPES[c.ctype||'patrol'],d=Math.hypot(P.x-c.x,P.z-c.z);
    if(c.x>BAY.x0&&c.x<BAY.x1&&!BRIDGES.some(z=>Math.abs(c.z-z)<LRH+1)){burst(c.x,.5,c.z,30,[0x8fd3ff,0xffffff],6,8,14,.8);wreck(c);removeCop(c);continue;}
    const canSee=chasing&&d<seeR&&!(c.stall>0)&&!(myCover&&!(coverAt(c.x,c.z)===myCover&&d<40))&&!smokeBlocks(c.x,c.z,P.x,P.z)&&los(c.x,c.z,P.x,P.z);
    if(c.flat>0)c.flat-=dt;
    if(c.spin>0){c.spin-=dt;c.h+=dt*7*Math.min(1,c.spin);stepCar(c,{gas:false,brake:true,steer:0},cs,dt);c.sees=false;continue;}
    if(c.fallen>0){c.fallen-=dt;c.sees=false;const k=Math.exp(-3*dt);c.vx*=k;c.vz*=k;c.x+=c.vx*dt;c.z+=c.vz*dt;c.vf=0;continue;}
    if(c.stall>0){c.stall-=dt;stepCar(c,{gas:false,brake:true,steer:0},cs,dt);c.sees=false;if(Math.random()<.2)burst(c.x,1.6,c.z,2,[0x4fb8ff,0xffffff],3,3,6,.3);continue;}
    if(c.parked){c.sees=canSee;if(c.sees)seenNow=true;c.x+=c.vx*dt;c.z+=c.vz*dt;const k=Math.exp(-5*dt);c.vx*=k;c.vz*=k;c.vf=0;
      if(chasing&&d<16){c.wake=(c.wake||0)+dt;if(c.wake>1.2){c.parked=false;c.mode='chase';c.mass=T.mass;}}continue;}
    c.sees=canSee;if(c.sees){seenNow=true;c.mode='chase';}
    const ram=T.ram&&c.sees&&d<35;const spec={max:(cs.max+T.max+(ram?4:0))*(c.flat>0?.62:1),acc:cs.acc+T.acc,grip:cs.grip,turn:cs.turn+T.turn};
    let tgt;
    if(c.ctype==='k9'&&c.sniff>0&&!c.sees){c.sniff-=dt;tgt=routeTo(c,P.x,P.z,d<45);if(Math.random()<dt*.7)bark(c);
      if(d<22){seenNow=true;c.sees=true;c.mode='chase';c.sniff=0;evaded=false;msg('🐕 Woof! The K-9 found you!',1.6);bark(c);}}
    else if(c.sees){const lead=ram?0:(d<25?0.5:0.32);tgt=routeTo(c,P.x+P.vx*lead,P.z+P.vz*lead,true);}
    else if(chasing&&c.mode!=='wander'){tgt=routeTo(c,lastSeen.x,lastSeen.z,false);if(Math.hypot(lastSeen.x-c.x,lastSeen.z-c.z)<14)c.mode='wander';}
    else tgt=wander(c);
    const ri=stepCar(c,aiDrive(c,tgt[0],tgt[1],dt,c.sees||chasing),c.mode==='wander'&&!chasing?{max:16,acc:14,grip:8,turn:2.4}:spec,dt);
    if(ri.hit>32&&c.sees&&c.mass<3)c.spin=0.8;
  }
  if(updateHeli(dt))seenNow=true;
  if(seenNow){timeSinceSeen=0;lastSeen={x:P.x,z:P.z};}else timeSinceSeen+=dt;
  // out of sight for long enough: you lost them
  if(chasing){if(seenNow)evaded=false;else if(!evaded&&timeSinceSeen>=EVADE_T){evaded=true;stat('escapes');if(rain>.4)stat('rainEscapes');if(job&&job.picked&&Math.ceil(heat-.001)>=2)setTimeout(spawnK9,1500);checkAch();if(job&&job.picked){heat=Math.max(1,heat-1);msg('😎 You lost them! Now sneak to the 🟢 hideout',2.2);}
    for(const c of cops)if(!c.parked)c.mode='wander';tone(660,.12,'triangle',.07);tone(880,.16,'triangle',.07,.1);}}
  // heat
  if(job&&job.picked){heat=Math.min(5,heat+dt/(job.type==='vip'?10:20));stat('maxStars',Math.ceil(heat-.001),true);if(timeSinceSeen>7)heat=Math.max(1,heat-dt*.08);job.maxHeat=Math.max(job.maxHeat,heat);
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
    if(P.y<.7&&!P.spec.hover&&(sp.alongX?(hx<1.5&&hz<sp.len/2):(hz<1.5&&hx<sp.len/2))){popTyres();removeSpike(sp);continue;}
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
    if(d>R+.1&&d<R+1.7&&clock-(o.nmT||-9)>3&&clock-(P.hitT||-9)>.8){const rv=Math.hypot(P.vx-(o.vx||0)-(o.kx||0),P.vz-(o.vz||0)-(o.kz||0));if(rv>16){o.nmT=clock;stat('nearMiss');bonus(o.type==='cop'?30:15,o.type==='cop'?'😎 CLOSE CALL':'💨 NEAR MISS');}}}
  // road pickups
  for(const p of pickups){if(p.t>0){p.t-=dt;if(p.t<=0)placePickup(p);continue;}if(P.y<2.2&&Math.hypot(P.x-p.x,P.z-p.z)<3.4)collect(p);}
  updateGadgets(dt);updateStars(dt);updateRings(dt);updateStunt(dt);
  // paint shop
  if(paintBusy<=0&&Math.hypot(P.x-PAINTSHOP.x,P.z-PAINTSHOP.z)<6){
    if(chasing&&heat>0){const cost=60*Math.max(1,st);
      if(timeSinceSeen<2){if(msgT<.4)msg('👀 Not while they can see you — lose them first!',1.1);}
      else if(spd>7){if(msgT<.4)msg(`🎨 Stop here for a new paint job ($${cost})`,1.1);}
      else if(save.cash<cost){if(msgT<.4)msg(`🎨 A new paint job costs $${cost} — you have $${save.cash}`,1.4);}
      else{save.cash-=cost;persist();paintBusy=1.3;msg('🎨 Spraying…',1.3);tone(300,1.1,'sawtooth',.02);}}
    else if(msgT<.2)msg('🎨 Paint shop — come here when the police are after you',1.4);}
  // busted: a police car right next to you while you are nearly stopped
  let close=false;for(const c of cops)if(c.spin<=0&&!(c.stall>0)&&!(c.fallen>0)&&Math.hypot(c.x-P.x,c.z-P.z)<9&&chasing)close=true;
  if(close&&spd<6&&paintBusy<=0)bustT+=dt;else bustT=Math.max(0,bustT-dt*.5);
  if(bustT>1.9)busted();
  if(P.health<=0){P.health=0;busted(job&&job.picked?`Your car broke down and the police caught your bandit.`:'Your car broke down.');}
  // pick up / deliver
  const q=curSpot();
  if(job&&q&&Math.hypot(P.x-q.px,P.z-q.pz)<6.5){
    if(job.type==='heist'&&!job.picked){if(spd<5){job.crack+=dt;if(job.crack>=2.2)board();}else{job.crack=Math.max(0,job.crack-dt);if(msgT<.5)msg('🛑 Stop in the ring to crack the truck!',1);}}
    else if(spd<14)board();else if(msgT<.5)msg('🐢 Slow down so they can hop in!',1);}
  else if(job&&job.crack>0)job.crack=Math.max(0,job.crack-dt*.5);
  if(job&&job.picked&&!curSpot()&&!job.rings&&Math.hypot(P.x-job.hide.x,P.z-job.hide.z)<7){let watched=timeSinceSeen<2.5;for(const c of cops)if(Math.hypot(c.x-P.x,c.z-P.z)<35&&c.spin<=0)watched=true;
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
  if(c.fallen>0){m.rotation.z=1.35;m.position.y+=.35;}if(m.userData.hover)m.position.y+=.35+Math.sin(clock*3+c.x)*.08;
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
  {const L=levelOf(save.xp),a=xpNeed(L),b=xpNeed(L+1);$('rankT').textContent=`🎖️ ${L} ${rankName(L)}`;$('xpBar').style.width=Math.round((save.xp-a)/(b-a)*100)+'%';
   $('worldT').textContent=`⭐ ${save.found.length}/20 · ${night>.5?'🌙':dusk>.35?'🌇':'☀️'} ${clockText()}${rain>.3?' 🌧️':''}`;}
  const k9=cops.find(c=>c.ctype==='k9'&&c.sniff>0);const kt=$('k9Tag');kt.style.display=k9&&state==='play'?'block':'none';
  drawGadgetBar();
  const ck=$('crack');if(job&&job.type==='heist'&&!job.picked&&job.crack>0){ck.style.display='block';ck.textContent='🔓 Cracking the truck… '+Math.round(job.crack/2.2*100)+'%';}else ck.style.display='none';
  const hb=$('heliTag');hb.style.display=heli&&!heli.leave?'block':'none';if(heli)hb.textContent=heli.spotted?'🚁 SPOTLIGHT ON YOU — hide!':'🚁 Helicopter overhead';hb.classList.toggle('hot',!!(heli&&heli.spotted));}
// minimap: the town turns with you, your way is up
const mapC=$('map'),mctx=mapC.getContext('2d');let mapBase=null;const MS=0.6,MM=OUT+40;
function buildMapBase(){const cz=THEME==='cozy';const c=document.createElement('canvas');c.width=c.height=Math.ceil((WORLD+MM*2)*MS);const g=c.getContext('2d');
  g.fillStyle=cz?'#f1dcaa':'#0d0820';g.fillRect(0,0,c.width,c.height);g.fillStyle=cz?'#bfe6b4':'#0b0f24';g.fillRect((-30+MM)*MS,(-30+MM)*MS,(WORLD+60)*MS,(WORLD+60)*MS);
  g.fillStyle=cz?'#f2e6d6':'#25263f';for(let i=0;i<N;i++)for(let j=0;j<N;j++){const [x0,z0,x1,z1]=blockBounds(i,j);g.fillRect((x0+MM)*MS,(z0+MM)*MS,(x1-x0)*MS,(z1-z0)*MS);}
  g.fillStyle=cz?'#9d97ad':'#4b4f7a';for(let k=0;k<=N;k++){g.fillRect((k*BL-rh(k)+MM)*MS,(-11+MM)*MS,rh(k)*2*MS,(WORLD+22)*MS);g.fillRect((-11+MM)*MS,(k*BL-rh(k)+MM)*MS,(WORLD+22)*MS,rh(k)*2*MS);}
  const col={cover:cz?'#c9bfe0':'#3a3f7a',paint:'#ff6fd0',b:cz?'#f3b9a4':'#7a3cff',park:cz?'#8fd58a':'#0f5a4a',water:cz?'#8fd3ff':'#1a3cff',plaza:cz?'#e8d3c0':'#2f2a55',hide:'#3fdc7a',garage:'#ef8a5a',ramp:cz?'#ff9a6a':'#ff4fd8',road:cz?'#9d97ad':'#4b4f7a',bridge:cz?'#b8b0c8':'#6a6fa0',field:cz?'#a9d87a':'#0f3a2a'};
  const order=['water','field','road','bridge'];const bits=[...mapBits].sort((a,b)=>(order.indexOf(b.t)>=0)-(order.indexOf(a.t)>=0)||order.indexOf(a.t)-order.indexOf(b.t));
  for(const b of bits){g.fillStyle=col[b.t];g.fillRect((b.x0+MM)*MS,(b.z0+MM)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS);}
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
  if(job&&job.rings)for(let i=job.ri;i<job.rings.length;i++)dot(job.rings[i].x,job.rings[i].z,i===job.ri?'#ffd23a':'#9bdcff',i===job.ri?8:5,i===job.ri,i===job.ri);
  if(job&&job.type==='stunt'){if(job.sub==='jump')dot(job.ramp.x,job.ramp.z,'#ffd23a',8,true,true);else for(const b of job.boards)dot(b.x,b.z,'#ff6fd0',6,true,true);}
  else if(job){for(let i=job.idx+1;i<job.spots.length;i++)dot(job.spots[i].px,job.spots[i].pz,'#ffe9a0',5,true);const q=curSpot();
    if(q)dot(q.px,q.pz,'#ffd23a',8,true,true);else if(job.picked&&!job.rings)dot(job.hide.x,job.hide.z,'#3fdc7a',9,true,true);}
  if(heli){const [u,v]=to(heli.sx,heli.sz,true);mctx.strokeStyle=heli.spotted?'#ff2a3a':'#fff3a0';mctx.lineWidth=2;mctx.beginPath();mctx.arc(u,v,9*k,0,7);mctx.stroke();dot(heli.x,heli.z,'#7a3cff',6,true,true);}
  const fl=Math.floor(clock*6)%2;for(const c of cops)dot(c.x,c.z,c.sees?(fl?'#ff2a3a':'#2a6bff'):'#ff8a9a',6,true,true);
  mctx.fillStyle=THEME==='cozy'?'#22325e':'#ffffff';mctx.beginPath();mctx.moveTo(R,R-10);mctx.lineTo(R+7,R+8);mctx.lineTo(R,R+4);mctx.lineTo(R-7,R+8);mctx.closePath();mctx.fill();
  mctx.restore();}
function drawFrame(dt){
  const P=player;
  for(const c of [P,...cops,...traffic])placeCar(c,dt);
  // 2026-12-03 bigger town: hide things far from the camera (they are in the fog anyway)
  {const cx=camera.position.x,cz=camera.position.z;
   for(const t of traffic){const dx=t.x-cx,dz=t.z-cz;t.mesh.visible=dx*dx+dz*dz<250*250;}
   for(const p of props){const dx=p.m.position.x-cx,dz=p.m.position.z-cz;p.m.visible=dx*dx+dz*dz<170*170;}
   for(const k of chunkMeshes){k.m.visible=Math.hypot(k.x-cx,k.z-cz)-k.r<CULL_D;}}
  updateArrows(dt);updateLights();drawHeli(dt);
  {const on=Math.floor(clock*7)%2;LB_R.emissiveIntensity=on?3:.2;LB_B.emissiveIntensity=on?.2:3;}
  for(const p of pickups)if(p.g.visible){p.item.rotation.y+=dt*2.2;p.g.position.y=.95+Math.sin(clock*3+p.x)*.2;}
  paintRing.rotation.z+=dt;paintRing.scale.setScalar(1+Math.sin(clock*4)*.05);
  pickMarker.rotation.y+=dt;hideMarker.rotation.y-=dt;const pul=1+Math.sin(clock*4)*.05;pickMarker.scale.set(pul,1,pul);hideMarker.scale.set(pul,1,pul);
  for(const crook of crooks)if(crook.visible){crook.position.y=0.03+Math.abs(Math.sin(clock*5+crook.position.x))*.25;crook.rotation.z=Math.sin(clock*5)*.08;
    const rr=crook.userData.run;if(rr){rr.t+=dt;crook.position.x+=(rr.x-crook.position.x)*dt*2;crook.position.z+=(rr.z-crook.position.z)*dt*2;crook.rotation.y=Math.atan2(rr.x-crook.position.x,rr.z-crook.position.z);if(rr.t>1.6){crook.visible=false;crook.userData.run=null;}}}
  for(const c of clouds.children){c.position.x+=c.userData.v*dt;if(c.position.x>1100)c.position.x=-400;}
  if(windmill)windmill.rotation.z+=dt*(1.2+rain);
  for(const ch of chimneys)if(Math.random()<.25&&Math.hypot(ch.x-P.x,ch.z-P.z)<300)burst(ch.x+rnd(-.5,.5),ch.y+.5,ch.z+rnd(-.5,.5),1,THEME==='cozy'?[0xd8d4dc,0xb8b4c0]:[0x6a4a9a,0x3a2a6a],1.2,3,-.6,2.6);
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
  const sa=dayT*Math.PI*2;sun.position.set(P.x+Math.cos(sa)*70,90+Math.sin(sa+.6)*30,P.z+40);sun.target.position.set(P.x,0,P.z);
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
  if(state==='play'||state==='title')updateDay(dt);
  if(state==='play'){const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)update(dt/n);}else clock+=dt;
  drawFrame(dt);}

// ---------------- garage ----------------
function openGarage(){if(job&&job.picked){msg('🦝 Drop the bandit at the hideout first!',1.6);return;}if(state==='play'||state==='title'||state==='busted'){$('busted').classList.remove('on');$('title').classList.remove('on');}
  state='garage';renderGarage();$('garage').classList.add('on');}
function renderGarage(){$('gCash').textContent='💰 $'+save.cash.toLocaleString()+' · '+save.jobs+' bandits delivered';
  const max={max:60,acc:38,grip:10,hp:270},L=levelOf(save.xp);
  $('gCars').innerHTML=Object.entries(CARS).sort((a,b)=>(a[1].stars?1e9:a[1].price)-(b[1].stars?1e9:b[1].price)).map(([id,c])=>{const own=save.owned[id],sel=save.sel===id;const col='#'+carCols(id)[THEME].toString(16).padStart(6,'0');
    const st=(n,v,m)=>`<div class="stat"><span>${n}</span><i><u style="width:${Math.round(v/m*100)}%"></u></i></div>`;
    return `<div class="car ${sel?'sel':''} ${own?'':'locked'}" data-id="${id}"><div class="sw" style="background:${col}"></div><b>${c.name}${sel?' ✓':''}</b><small>${c.desc}</small>
      ${st('Speed',c.max,max.max)}${st('Accel',c.acc,max.acc)}${st('Grip',c.grip,max.grip)}${st('Tough',c.hp,max.hp)}<div style="margin-top:5px;font-weight:800">${own?(sel?'Driving':'Owned — tap to drive'):c.stars?`⭐ Find all 20 gold stars (${save.found.length}/20)`:(c.rank&&L<c.rank)?`🔒 Rank ${c.rank} · $${c.price.toLocaleString()}`:'🛒 $'+c.price.toLocaleString()}</div></div>`;}).join('');
  [...document.querySelectorAll('#gCars .car')].forEach(el=>el.onclick=()=>{const id=el.dataset.id,c=CARS[id];
    if(save.owned[id]){save.sel=id;}else if(c.stars){msg(`⭐ Find all 20 gold stars to unlock ${c.name} (${save.found.length}/20)`,2);tone(200,.2,'square',.05);return;}
    else if(c.rank&&levelOf(save.xp)<c.rank){msg(`🎖️ Reach rank ${c.rank} to buy ${c.name}`,1.8);tone(200,.2,'square',.05);return;}else if(save.cash>=c.price){save.cash-=c.price;save.owned[id]=true;save.sel=id;jingle([0,4,7,12],'triangle',.1);}else{msg(`Need $${(c.price-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);}
    persist();buildPlayer(true);renderGarage();});
  const u=ups(save.sel);$('gUpsTitle').textContent='Upgrades for '+CARS[save.sel].name;
  $('gUps').innerHTML=Object.entries(UPS).map(([k,[ic,nm]])=>{const lv=u[k],cost=lv<3?UP_COST[lv]*(1+Object.keys(CARS).indexOf(save.sel)*.25):0;
    return `<div class="up"><b>${ic} ${nm}</b> <span class="pips">${'●'.repeat(lv)}${'○'.repeat(3-lv)}</span><br><button data-k="${k}" ${lv>=3?'disabled':''}>${lv>=3?'Maxed':'Upgrade $'+Math.round(cost).toLocaleString()}</button></div>`;}).join('');
  [...document.querySelectorAll('#gUps button')].forEach(b=>b.onclick=()=>{const k=b.dataset.k,lv=u[k];if(lv>=3)return;const cost=Math.round(UP_COST[lv]*(1+Object.keys(CARS).indexOf(save.sel)*.25));
    if(save.cash<cost){msg(`Need $${(cost-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=cost;u[k]++;persist();buildPlayer(true);jingle([0,7,12],'triangle',.1);renderGarage();});
  $('gGadTitle').textContent='Gadgets (keys 1–4, or tap the buttons while driving)';
  $('gGad').innerHTML=GKEYS.map(k=>{const G=GADGETS[k],own=save.gad[k],lock=L<G.rank;return `<div class="up"><b>${G.ic} ${G.n}</b> <kbd>${G.key}</kbd><br><small>${G.d}</small><br>${own?'<b>✓ Fitted</b>':`<button data-g="${k}" ${lock?'disabled':''}>${lock?'🔒 Rank '+G.rank:'Buy $'+G.price.toLocaleString()}</button>`}</div>`;}).join('');
  [...document.querySelectorAll('#gGad button')].forEach(b=>b.onclick=()=>{const k=b.dataset.g,G=GADGETS[k];if(levelOf(save.xp)<G.rank)return;
    if(save.cash<G.price){msg(`Need $${(G.price-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=G.price;save.gad[k]=true;persist();jingle([0,4,7,12],'triangle',.1);renderGadgetBar();renderGarage();});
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

buildPlayer(false);neonGroup.visible=THEME==='space';applyLights();buildMapBase();paintThemeBtn();renderGadgetBar();
$('progBtn').onclick=()=>{audioInit();openProg();};$('progBtn2').onclick=()=>{audioInit();openProg();};$('pClose').onclick=closeProg;
spawnTraffic();for(const [kind,n] of [['cash',7],['nitro',4],['wrench',3]])for(let k=0;k<n;k++)pickups.push(makePickup(kind));
for(let k=0;k<2;k++){const c=spawnCopNear(100,300,'patrol');if(c)c.mode='wander';}
// test hooks (used by the automatic tests)
window.__sr={get state(){return state;},get player(){return player;},get job(){return job;},get cops(){return cops;},get heat(){return heat;},set heat(v){heat=v;},save:()=>save,
  start(){$('playBtn').onclick();},teleport(x,z,h){Object.assign(player,{x,z,h:h||0,vx:0,vz:0});camInit=false;},forcePickup(){const q=curSpot();if(q){this.teleport(q.px,q.pz,0);}},
  get traffic(){return traffic;},get blocks(){return blocks;},get spikes(){return spikes;},get heli(){return heli;},get pickups(){return pickups;},get lights(){return TLIGHTS;},get evaded(){return evaded;},
  get timeSinceSeen(){return timeSinceSeen;},get paintShop(){return PAINTSHOP;},get cover(){return COVER;},get parkTrees(){return parkTrees;},get props(){return props;},
  newJob(t){forceType=t||null;job=null;newJob(t);forceType=null;},spawnCop(type,d){return spawnCopNear(d||40,(d||40)+60,type);},placeRoadblock,placeSpikes,lightState,coverAt,
  give(n){save.cash+=n;persist();},clock:()=>clock,crush,renderGarage,closeGarage,paintBusy:()=>paintBusy,
  set topDown(v){topDown=v;},hideNow(){timeSinceSeen=99;for(const c of [...cops])removeCop(c);},openGarage,setTheme,busted,update,
  useGadget,gcd,giveGadgets(){for(const k of GKEYS)save.gad[k]=true;persist();renderGadgetBar();},get slicks(){return slicks;},get smokes(){return smokes;},get mySpikes(){return mySpikes;},
  setDay(t){dayT=t;applyDay();},get night(){return night;},setRain(v){rain=rainWant=v;rainT=999;applyDay();},get rain(){return rain;},
  stars:GOLD,collectStar,addXP,levelOf,ach:()=>save.ach,stats:()=>save.stats,spawnK9(){k9cd=0;spawnK9();},openProg,closeProg,
  jobTarget,onBoard,stuntDone,setStuntRamp(r){job.ramp=r;job.need=r.h>=2.4?20:18;},get ramps(){return ramps;},trackJump,BAY,LOOP0,LOOP1,WORLD,get hideouts(){return hideouts;},renderGadgetBar,checkAch,setXP(v){save.xp=v;persist();}};
window.__srR=()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,chunks:chunkMeshes.length,geos:renderer.info.memory.geometries});
requestAnimationFrame(loop);
})();
