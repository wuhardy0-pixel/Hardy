/* Siren Run — an original cartoon getaway-driving game (local only, 2026-12-02).
   Pick up masked bandits, lose the police, deliver them to a hideout, buy faster cars. */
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
  noir:{name:'Noir GT',desc:'Black street coupe with a quick turn-in and long slides.',price:0,max:39,acc:24,grip:8,turn:2.65,mass:1.1,hp:115,r:2.1,kind:'sport',cozy:0x101421,space:0x101421},
  bubble:{name:'Bubble',desc:'A happy little hatchback.',price:0,max:36,acc:23,grip:8,turn:2.6,mass:1,hp:130,r:2.1,kind:'hatch',cozy:0xff9fb2,space:0xff3fa4},
  ridge:{name:'Ridge',desc:'Heavy pickup with a reinforced bed. Tough, with a wide turning circle.',price:2100,max:38,acc:22,grip:7.8,turn:2.15,mass:2.15,hp:195,r:2.48,kind:'pickup',cozy:0x486079,space:0x407fff},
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
  hover:{name:'Skyglide',desc:'Hover car — floats on glowing pads, glides over spikes and across the bay, hard to shove. 🛸 J lifts it over cars for a moment.',price:16000,max:54,acc:32,grip:8.2,turn:2.9,mass:1.6,hp:110,r:2.1,kind:'hover',hover:true,floats:true,ab:'lift',cozy:0xd0b8ff,space:0xff4fd8},
  // 2026-12-08 Barbara: "add different funny cars to the game like hover car and maybe jumper car" (+ "Homer's van"): each has a special ability on J / the ability button
  hopper:{name:'Hopper',desc:'Springy jumper car. 🦘 J hops over police cars, roadblocks and traffic.',price:3000,max:37,acc:24,grip:8,turn:2.7,mass:1,hp:120,r:2.1,kind:'jumper',ab:'jump',cozy:0xff9a3a,space:0xff6a00},
  boinky:{name:'Boinky',desc:'Fairground bumper car. Police that bump you go BOING; 💥 J blasts everyone nearby away.',price:2200,max:35,acc:26,grip:9,turn:3.2,mass:1.4,hp:160,r:2.2,kind:'bumper',ab:'bounce',cozy:0xe8473a,space:0xff2f6d},
  franks:{name:"Frank's Franks",desc:'Hot-dog van. 🌭 J squirts a ketchup slick that spins out the police behind you.',price:2800,max:34,acc:20,grip:7.6,turn:2.3,mass:1.7,hp:170,r:2.4,kind:'hotdog',ab:'ketchup',cozy:0xffd36b,space:0xffb020},
  splash:{name:'Splish Splash',desc:'A bathtub on wheels. Floats across the bay; 🫧 J blows a bubble cloud to hide in.',price:2400,max:33,acc:21,grip:8,turn:2.6,mass:1.2,hp:140,r:2.2,kind:'tub',ab:'bubbles',floats:true,cozy:0xffffff,space:0xbfe8ff},
  rocketcart:{name:'Rocket Cart',desc:'A shopping cart with a rocket strapped on. 🚀 J fires it for a huge burst of speed.',price:4200,max:35,acc:25,grip:8.4,turn:3,mass:.8,hp:90,r:1.9,kind:'cart',ab:'rocket',cozy:0xc8ccd8,space:0x9be3ff},
  homer:{name:"Homer's Van",desc:'White van with HOMER\'S on the side and a giant net. 🥅 J next to a police car scoops them up — then you pick what happens to them.',price:5200,max:34,acc:20,grip:7.4,turn:2.2,mass:1.8,hp:190,r:2.4,kind:'netvan',ab:'scoop',cozy:0xf6f6f2,space:0xeef4ff},   // 2026-12-09: a white van with HOMER'S on the sides and back
  starlight:{name:'Starlight',desc:'The gold star car. Find all 20 hidden ⭐ gold stars to unlock it.',price:0,stars:20,max:57,acc:36,grip:9.6,turn:2.9,mass:1.1,hp:150,r:2.1,kind:'super',cozy:0xffd35a,space:0xffc020},
};
const UPS={speed:['⚙️','Engine'],grip:['🛞','Tyres'],armour:['🛡️','Armour'],nitro:['⚡','Nitro']};
const UP_COST=[250,650,1500];
let save={cash:0,owned:{bubble:true},sel:'noir',up:{},jobs:0,bestHeat:0,paint:{},gad:{},xp:0,stats:{},found:[],ach:{},used:{}};
try{const s=JSON.parse(localStorage.getItem('sirenrun.save')||'null');if(s&&typeof s==='object')save=Object.assign(save,s);}catch(e){}
for(const k of ['paint','gad','stats','ach','used','owned','up'])if(!save[k]||typeof save[k]!=='object'||Array.isArray(save[k]))save[k]={};if(!Array.isArray(save.found))save.found=[];if(!(save.xp>=0))save.xp=0;save.owned.noir=save.owned.bubble=true;if(!CARS[save.sel])save.sel='bubble';
// paint colours you can pick in the garage (or get at the paint shop)
const PAINTS=[{n:'Bubblegum',cozy:0xff9fb2,space:0xff3fa4},{n:'Sky',cozy:0x8fd3ff,space:0x22e4ff},{n:'Mint',cozy:0x9be3b0,space:0x39ff88},{n:'Sunny',cozy:0xffd36b,space:0xffb020},
  {n:'Grape',cozy:0xb69cff,space:0x9b5bff},{n:'Tangerine',cozy:0xffa66b,space:0xff6a00},{n:'Snow',cozy:0xf4f1ea,space:0xffffff},{n:'Midnight',cozy:0x5a6088,space:0x3a3fff},{n:'Onyx',cozy:0x101421,space:0x101421}];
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
let district=null;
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
// 2026-12-03 Gemini art (art/, cover_*.jpg). Pictures are only swapped in when they load; the drawn-in-code versions stay as the fallback.
// Opened straight from a file (file://) the browser won't let WebGL use pictures, so the 3D ones are skipped there.
const ART_OK=location.protocol!=='file:';
function artTex(url,mat,keys){if(!ART_OK)return;new THREE.TextureLoader().load(url,t=>{if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;for(const k of keys)mat[k]=t;mat.needsUpdate=true;},undefined,()=>{});}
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
function roadTex(kind,mode,img){const S=img?512:128;return canvasTex(S,S,(g,w,h)=>{const sp=mode==='space',glow=mode==='glow';
  g.fillStyle=glow?'#000':sp?'#2a2b44':'#aca5bf';g.fillRect(0,0,w,h);
  if(img){g.drawImage(img,0,0,w,h);g.scale(S/128,S/128);w=h=128;}
  else if(!glow&&!sp){for(let i=0;i<220;i++){g.fillStyle=Math.random()<.5?'#a09ab3':'#b8b1ca';g.fillRect(Math.random()*w,Math.random()*h,2,2);}}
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
const drainMat=TM(std({roughness:.15,metalness:.2}),{color:0x5a7a8a,emissive:0},{color:0x0a1a3a,emissive:0x1a3cff,emissiveIntensity:.3});
const plazaMat=TM(std(),{map:tileTex(false),emissiveMap:null,emissive:0,color:0xffffff},{map:tileTex(true),emissiveMap:tileTex(true),emissive:0x6a4aaa,emissiveIntensity:.5,color:0xffffff});
const roofMat=TM(std(),{color:0xf3c7a6,emissive:0},{color:0x15142a,emissive:0});
const neonMats=[new THREE.LineBasicMaterial({color:0x22e4ff}),new THREE.LineBasicMaterial({color:0xff4fd8})];
const neonGroup=new THREE.Group();scene.add(neonGroup);
const railMat=TM(std(),{color:0xffffff,emissive:0},{color:0x22e4ff,emissive:0x22e4ff,emissiveIntensity:.8});
const lampMat=TM(std(),{color:0xfff2c8,emissive:0xfff0c0,emissiveIntensity:.2},{color:0xffffff,emissive:0xff4fd8,emissiveIntensity:2});
const poleMat=TM(std(),{color:0x7d8fb3,emissive:0},{color:0x22243e,emissive:0});

// made-up adverts: billboards on some roofs and the smashable stunt boards (Gemini pictures, drawn-text fallback)
const ADS=[['SIREN COLA','#ef8a5a','ad_cola'],['SIREN NEWS','#5a7bd8','ad_tv'],['TOP SPEED','#3fae6a','ad_speed'],['CRASH ME!','#d65aa8','ad_crash']];
const adMats=ADS.map(([t,col,f])=>{const tex=canvasTex(256,128,(g,w,h)=>{g.fillStyle=col;g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
  g.fillStyle='#fff';g.font='900 40px Trebuchet MS, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2);});tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const m=TM(new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,roughness:.6}),{emissiveIntensity:.18},{emissiveIntensity:.75});artTex('art/'+f+'.jpg',m,['map','emissiveMap']);return m;});
const adGeo=new THREE.PlaneGeometry(10,5);let adN=0;
// ---------------- props (cones, boxes, hydrants) ----------------
const props=[];
const stripeTex=sp=>canvasTex(128,32,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?(sp?'#22e4ff':'#ffffff'):(sp?'#ff4fd8':'#ff5a5a');g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+16,0);g.lineTo(i*16+8,h);g.lineTo(i*16-8,h);g.fill();}});
const propMats={cone:TM(std(),{color:0xff9a4d,emissive:0},{color:0xff7a1a,emissive:0xff5a00,emissiveIntensity:.6}),box:TM(std(),{color:0xd9a872,emissive:0},{color:0x3a2a5a,emissive:0x22e4ff,emissiveIntensity:.15}),hydrant:TM(std(),{color:0xff6f7d,emissive:0},{color:0xff2f6d,emissive:0xff2f6d,emissiveIntensity:.5}),
  fence:TM(std(),{color:0xd9a872,emissive:0},{color:0x3a2a5a,emissive:0xff4fd8,emissiveIntensity:.35}),
  barrier:TM(std(),{map:stripeTex(false),emissiveMap:null,emissive:0,color:0xffffff},{map:stripeTex(true),emissiveMap:stripeTex(true),emissive:0xffffff,emissiveIntensity:.8,color:0xffffff})};
const PROP_GEO={fence:new THREE.BoxGeometry(7,1.4,.25),board:new THREE.BoxGeometry(5.4,3.2,.3),cone:new THREE.ConeGeometry(.45,1.1,10),box:new THREE.BoxGeometry(1.4,1.4,1.4),hydrant:new THREE.CylinderGeometry(.35,.42,1.1,10),barrier:new THREE.BoxGeometry(4.2,1.1,.35)};
const PROP_OY={fence:.7,board:1.9,cone:.55,box:.7,hydrant:.55,barrier:.6};
function addProp(kind,x,z,rot){const m=new THREE.Mesh(PROP_GEO[kind],propMats[kind]||propMats.box);m.userData.oy=PROP_OY[kind];
  m.position.set(x,m.userData.oy,z);if(rot)m.rotation.y=rot;m.castShadow=true;scene.add(m);
  const p={kind,m,x,y:m.userData.oy,z,vx:0,vy:0,vz:0,sx:0,sz:0,state:0,spray:0,rad:kind==='barrier'?2.2:kind==='board'?2.7:kind==='fence'?3:.6};props.push(p);return p;}
function removeProp(p){const i=props.indexOf(p);if(i<0)return;scene.remove(p.m);props.splice(i,1);}

// ---------------- city ----------------
// 2026-12-03 "make town bigger": 12×12 blocks with districts (downtown towers, docks, factories, a suburb with hump-back streets),
// and outside the highway a countryside loop road through the desert, over a bay on three bridges, past a barn hideout.
const N=12,BL=64,WORLD=N*BL;
const rh=k=>(k===0||k===N)?11:7;           // half road width (the outer ring is the highway)
const OUT=150,LOOP0=-OUT,LOOP1=WORLD+OUT,LRH=8;          // countryside loop: centre lines and half width
const RAIL_X=-70;                                          // the railway runs north-south between the highway and the west loop
const DB_X=WORLD+73,DB_H=18;                               // the drawbridge in the middle of the east bridge (two 18 m leaves)
const ROOFS=[];                                            // flat roofs you can drive on (the downtown rooftop run)
const BAY={x0:WORLD+34,x1:WORLD+112,z0:-900,z1:WORLD+900};  // the bay east of town
const BRIDGES=[LOOP0,WORLD/2,LOOP1];                       // z of the three roads over the bay
const solids=[],CELL=32,grid=new Map();
function addSolid(b){solids.push(b);for(let x=Math.floor(b.x0/CELL);x<=Math.floor(b.x1/CELL);x++)for(let z=Math.floor(b.z0/CELL);z<=Math.floor(b.z1/CELL);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}}
let qstamp=0;
function query(x,z,r,out){if(district){out.length=0;return out}qstamp++;out.length=0;for(let cx=Math.floor((x-r)/CELL);cx<=Math.floor((x+r)/CELL);cx++)for(let cz=Math.floor((z-r)/CELL);cz<=Math.floor((z+r)/CELL);cz++){const a=grid.get(cx+','+cz);if(!a)continue;for(const b of a)if(b._q!==qstamp){b._q=qstamp;out.push(b);}}return out;}
function insideSolid(x,z){if(district)return district.wallAt(x,z);const a=grid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!a)return null;for(const b of a)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return b;return null;}
function los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/4);for(let i=1;i<n;i++){const t=i/n,b=insideSolid(ax+(bx-ax)*t,az+(bz-az)*t);if(b&&b.h>2)return false;}return true;}

// static scenery is merged into one mesh per material per 192 m chunk (few draw calls); far chunks are hidden
const BATCH=new Map(),CH=128,chunkMeshes=[];const CULL_D=600;   // chunks further than this are hidden (deep in the fog anyway)
let FLAT=[];   // flat ground layers draw after buildings so hidden ground is skipped
function addStatic(geo,mat,x,y,z,ry,shadow){const g=geo.index?geo.toNonIndexed():geo.clone();if(ry)g.rotateY(ry);g.translate(x,y,z);
  const line=!!mat.isLineBasicMaterial;if(!line&&!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const ws=!line&&typeof WUV!=='undefined'&&WUV.get(mat);if(ws){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/ws,-p.getZ(i)/ws);uv.needsUpdate=true;}
  const cx=Math.floor(x/CH),cz=Math.floor(z/CH),k=mat.uuid+'|'+cx+','+cz+'|'+(shadow===false?0:1);
  let b=BATCH.get(k);if(!b){b={mat,list:[],x:(cx+.5)*CH,z:(cz+.5)*CH,shadow:shadow!==false,line};BATCH.set(k,b);}b.list.push(g);}
function flushStatic(){for(const b of BATCH.values()){const names=b.line?['position']:['position','normal','uv'];let n=0;for(const g of b.list)n+=g.attributes.position.count;
    const out=new THREE.BufferGeometry();
    for(const nm of names){const sz=nm==='uv'?2:3,arr=new Float32Array(n*sz);let o=0;for(const g of b.list){const a=g.attributes[nm];if(a)arr.set(a.array.subarray(0,a.count*sz),o);o+=g.attributes.position.count*sz;}out.setAttribute(nm,new THREE.BufferAttribute(arr,sz));}
    out.computeBoundingSphere();const m=b.line?new THREE.LineSegments(out,b.mat):new THREE.Mesh(out,b.mat);if(!b.line){m.castShadow=b.shadow;m.receiveShadow=true;m.renderOrder=b.mat===groundMat?3:FLAT.includes(b.mat)?2:0;}
    if(!FLAT.includes(b.mat)&&b.mat!==groundMat)m.layers.enable(1);
    (b.line?neonGroup:scene).add(m);const bs=out.boundingSphere;chunkMeshes.push({m,x:bs.center.x,z:bs.center.z,r:bs.radius});for(const g of b.list)g.dispose();}BATCH.clear();}

function boxUV(geo,w,h,d){const uv=geo.attributes.uv;for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;let u=uv.getX(i),vv=uv.getY(i);
  if(f===2||f===3){uv.setXY(i,0.02,0.05);continue;} const span=(f<2)?d:w;uv.setXY(i,u*span/8,vv*h/6);}uv.needsUpdate=true;}
const mapBits=[];   // for the minimap: {t:'b'|'park'|'water'|'hide'|'garage', x0,z0,x1,z1}
const marquees=['NOVA  /  24','KAI   HOTEL','APEX   GT','LUX   FM'].map((word,i)=>{
  const map=canvasTex(512,96,(c,w,h)=>{
    c.fillStyle='#050b19';c.fillRect(0,0,w,h);
    c.shadowBlur=13;c.shadowColor=c.fillStyle=['#22edff','#ff3261','#ffa442','#ab69ff'][i];
    c.fillRect(0,1,w,4);c.fillRect(0,h-5,w,4);c.font='italic 900 62px Arial';c.textAlign='center';
    c.fillText(word,w/2,70);c.fillStyle='#fff';c.fillText(word,w/2,70);
  });return new THREE.MeshBasicMaterial({map});
});
// Shared street atlas. Every tile includes its own door, display and sign.
const streets=[
 ['KAI HOTEL','#ff5f8f'],['NOVA  24','#43e9ff'],['RAMEN','#ff633e'],['VINYL','#bf85ff'],
 ['ORBIT','#579cff'],['APEX  GT','#ffb440'],['CAFÉ LUNE','#68f4ce'],['METRO','#ffe76c'],
 ['GARAGE','#ff643b'],['HIDEOUT','#44f3a7'],['PAINT SHOP','#fc50c4'],['FREIGHT','#ffb641'],
 ['01','#65caff'],['02','#ff6349'],['03','#ffc95d'],['04','#b384ff']
];
const arcadeMap=canvasTex(2048,1024,c=>{
  streets.forEach(([word,col],i)=>{
    c.save();c.translate(i%4*512,Math.floor(i/4)*256);c.beginPath();c.rect(0,0,512,256);c.clip();
    const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h);};
    rect(0,0,512,256,'#111827');
    for(let j=0;j<512;j+=16)rect(j,0,1,256,'#364055');
    if(i<8){
      const glass=c.createLinearGradient(0,83,0,241);
      glass.addColorStop(0,'#101524');glass.addColorStop(.36,col+'88');glass.addColorStop(1,'#101928');
      rect(14,83,484,155,glass);
      for(let j=0;j<6;j++){
        const x=42+j*84;
        rect(x,86,2,24,'#0d1a32');rect(x-14,110,30,4,'#fff6d9');
        if(j===2||j===3)continue;
        if(i===0||i===4||i===6){
          rect(x+2,178,5,43,'#212033');rect(x-22,174,50,5,'#291d2b');
          rect(x-17,193,9,25,'#3f2032');rect(x-25,191,25,4,col);
          if(j%2){
            rect(x,153,2,21,'#201623');
            for(let q=0;q<5;q++){c.fillStyle='#155349';c.beginPath();c.ellipse(x+1,157,4,18,q*.69,0,Math.PI*2);c.fill();}
          }
          continue;
        }
        if(i===3||i===5){
          for(let row=0;row<2;row++){
            c.beginPath();c.arc(x+3,149+46*row,21,0,Math.PI*2);c.fillStyle='#131628';c.fill();
            c.beginPath();c.arc(x+3,149+46*row,i===3?7:14,0,Math.PI*2);c.fillStyle=col;c.fill();
          }
          continue;
        }
        for(let y=155;y<212;y+=23){
          rect(x-26,y,70,4,'#151a2a');
          for(let q=0;q<7;q++)rect(x-24+q*9,y-6-(q*13+i)%12,6,12,[col,'#101a31','#ffdda7','#2e4960'][(q+y+i)%4]);
        }
      }
      for(const x of [18,100,196,254,312,406,488])rect(x,81,6,158,'#111927');
      rect(196,80,120,18,'#21273a');rect(201,98,110,139,'#10172b88');
      for(const x of [245,264])rect(x,156,3,26,'#ecf8ff');
      for(let j=0;j<4;j++){c.save();c.translate(j*129+60,84);c.transform(1,0,-.4,1,0,0);rect(0,0,20,147,'#c7e8ff12');c.restore();}
    }else if(i<12){
      for(let j=0;j<19;j++)rect(24,84+j*9,464,7,j%2?'#384357':'#414960');
      for(let j=0;j<6;j++){rect(47+j*72,125,57,27,'#0b1423');rect(51+j*72,128,49,19,col+'88');}
      for(const x of [10,484])for(let j=0;j<12;j++)rect(x,83+j*14,14,6,col);
    }else{
      rect(12,12,488,232,'#172b47');
      for(const x of [28,338]){
        rect(x,76,146,112,'#10141f');rect(x+6,82,134,97,'#ffcd82');
        for(let q=0;q<5;q++)rect(x+8,84+q*9,130,4,'#634735');
        rect(x+70,81,6,105,'#222739');rect(x-5,187,156,8,'#b4c3cf');
      }
      rect(200,63,112,193,col);rect(211,74,90,182,'#192031');rect(278,172,6,18,'#ffc688');
    }
    if(i<12){
      rect(225,127,62,24,'#091c29');
      c.fillStyle='#4fffd3';c.font='900 17px Arial';c.textAlign='center';c.fillText('OPEN',256,145);
    }
    c.shadowBlur=13;c.shadowColor=col;rect(9,6,494,3,col);
    if(i<12){
      rect(10,71,492,4,col);rect(16,86,480,2,'#fff4d1');
      for(const x of [28,460])for(let k=0;k<3;k++)rect(x,26+k*11,25,4,col);
    }
    c.font=i>=12?'bold 28px monospace':i%2?'italic 900 54px Arial':'bold 48px Arial';
    c.textAlign='center';c.fillStyle=col;c.fillText(word,256,i>=12?50:58,377);
    c.shadowBlur=5;c.fillStyle='#fff9ee';c.fillText(word,256,i>=12?50:58,377);c.restore();
  });
});
const shopWall=std({map:arcadeMap,emissiveMap:arcadeMap,emissive:0xffffff,roughness:.42});
const cornice=std({color:0x42546a,roughness:.37,metalness:.22,emissive:0x040710});
const beacon=std({color:0xfb2042,emissive:0xff1630,emissiveIntensity:3});
const entrances=[];
const entryGlow=new THREE.MeshBasicMaterial({color:0x3bfadb,toneMapped:false});
function storefront(i,width,height,x,z,a,y=height/2){
  const s=Math.sin(a),c=Math.cos(a);
  entrances.push({x,z,a,s,c,id:i,name:i>=12?'Residence '+streets[i][0]:streets[i][0]});
  addStatic(boxG(2.2,.052,.32),entryGlow,x+s*.56,.091,z+c*.56,a,false);

  const p=new THREE.PlaneGeometry(width,height),uv=p.attributes.uv;
  for(let j=0;j<4;j++)uv.setXY(j,(i%4+.007+.986*uv.getX(j))/4,(3-Math.floor(i/4)+.013+.974*uv.getY(j))/4);
  addStatic(p,shopWall,x,y,z,a,false);
}
// Independent window patterns keep street generation and gameplay random seeds intact.
function districtFacade(glass,lit){
  return canvasTex(768,768,c=>{
    let seed=glass?755:132;
    const roll=()=>((seed=seed*16807%2147483647)/2147483647);
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    rect(0,0,768,768,lit?(glass?'#172742':'#271f30'):glass?'#23354e':'#a8a5a4');
    for(let j=0;j<8;j++){
      const y=96*j,hot=roll()>.78;
      if(!lit){
        rect(0,y,768,6,glass?'#617e93':'#dfd6c8');
        rect(0,y+6,768,6,glass?'#152d42':'#675953');
      }
      for(let k=0;k<12;k++){
        const x=k*64,active=roll()<(hot?.76:.28),inset=glass?2:8;
        const tone=['#ffd597','#fff1c8','#78bce7','#c8e6ff','#f69c71'][Math.floor(roll()*5)];
        const shade=roll(),blinds=roll(),desk=roll();
        if(lit&&!active){
          rect(x+inset,y+14,64-2*inset,glass?78:65,glass?'#0d1a35':'#100e1e');continue;
        }
        const pane=c.createLinearGradient(0,y+14,0,y+86);
        pane.addColorStop(0,lit?tone:glass?'#8daaca':'#4c6880');
        pane.addColorStop(1,lit?'#242032':glass?'#264766':'#223851');
        rect(x+inset,y+14,64-2*inset,glass?78:65,pane);
        if(blinds<.45)for(let q=0;q<3+shade*9;q++)rect(x+inset,y+14+q*4,64-inset*2,2,'#121d2f99');
        if(desk>.4)rect(x+11,y+60,16+shade*25,19,'#101729c9');
        rect(x+31,y+14,2,glass?79:66,'#142137');
        if(!lit&&!glass)rect(x+3,y+79,58,6,'#eee3cf');
        if(lit)rect(x+inset,y+14,64-inset*2,78,'rgba(0,0,0,'+shade*.62+')');
      }
    }
  });
}
const cityWalls=[false,true].flatMap(glass=>{
  const map=districtFacade(glass,false),emissiveMap=districtFacade(glass,true);
  return (glass?[0x96bce4,0x71d3d8,0xc5bde0]:[0xffd1af,0xe5edf8,0xc58270]).map(color=>
    std({map,emissiveMap,color,emissive:0xffffff,roughness:glass?.28:.83,metalness:glass?.19:0}));
});
function cityShell(w,h,d,x,y,z,index,seed){
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;
  for(let face=0;face<6;face++)for(let j=0;j<4;j++){
    const k=face*4+j,bays=Math.max(2,Math.round((face<2?d:w)/2.85));
    if(face===2||face===3)uv.setXY(k,.001,.001);
    else uv.setXY(k,(uv.getX(k)*bays+(seed+face)%12)/12,(uv.getY(k)*Math.max(1,Math.round(h/3.65))+(seed+face)%8)/8);
  }
  addStatic(g,cityWalls[index],x,y+h/2,z);
}
function districtBlock(x,z,w,d,h,mi,tower,landmark){
  const seed=Math.abs(Math.round(x*79+z*113+h*13)),style=seed%4,index=(tower?3:0)+mi%3;
  const belt=(width,depth,y,size,material)=>addStatic(boxG(width,size,depth),material,x,y,z,0,false);
  cityShell(w,h-5,d,x,5,z,index,seed);
  belt(w,d,2.5,5,cornice);belt(w+.72,d+.72,5,.29,cornice);
  for(let f=0;f<4;f++){
    const a=f*Math.PI/2,s=Math.sin(a),c=Math.cos(a),span=f%2?d:w,edge=(f%2?w:d)/2;
    const sx=x+s*(edge+.055),sz=z+c*(edge+.055);
    const road=Math.abs((f%2?sx:sz)-Math.round((f%2?sx:sz)/BL)*BL)<17;
    const bays=Math.max(1,Math.round(span/13)),width=span/bays;
    for(let j=0;j<bays;j++){
      const dx=(j+.5)*width-span/2;
      storefront(road?(seed+3*f+5*j)%8:11,width-.22,4.76,sx+c*dx,sz-s*dx,a);
    }
    if(road){
      addStatic(boxG(span+.3,.23,1.15),cornice,sx,3.48,sz,a,false);
      if(h>15&&(seed+f)%3===0){
        const dx=span/2-1.65;
        const panel=new THREE.PlaneGeometry(10,1.85);panel.rotateZ(Math.PI/2);
        addStatic(panel,marquees[(seed+f)%4],sx+c*dx,10.58,sz-s*dx,a,false);
      }
    }
  }
  belt(w+.28,d+.28,h-.12,.32,cornice);
  if(!tower){
    if(style===1||style===2)for(let y=8.6;y<h-1;y+=7.2)belt(w+.56,d+.56,y,.23,cornice);
    return;
  }

  for(const dx of [-1,1])for(const dz of [-1,1])
    addStatic(boxG(.48,h-5,.48),cornice,x+dx*(w/2-.08),(h+5)/2,z+dz*(d/2-.08),0,false);
  for(let y=15;y<h-2;y+=16)belt(w+.37,d+.37,y,.52,cornice);
  if(landmark){
    // An illuminated observation deck on the plaza side of downtown.
    const radius=Math.min(w,d)*.46;
    for(const side of [-1,1]){
      for(const side2 of [-1,1]){
        addStatic(boxG(.27,h-12,.27),skyBands[0],x+side*w/2,h/2+6,z+side2*(d/2-.76),0,false);
      }
    }
    const ring=(r1,r2,base,height,m)=>addStatic(new THREE.CylinderGeometry(r1,r2,height,24),m,x,h+base+height/2,z,0,false);
    ring(radius*.43,radius*.72,0,11,cornice);
    ring(radius,radius*.43,11,4,cornice);
    ring(radius,radius,15,.75,skyBands[0]);
    ring(radius*.96,radius*.96,15.75,4,cornice);
    ring(radius,radius,19.75,.75,skyBands[1]);
    ring(radius*.29,radius,20.5,4,cornice);
    ring(.16,1.24,24.5,21,cornice);
    ring(.23,.23,39,7,skyBands[1]);
    addStatic(new THREE.SphereGeometry(.56,10,8),beacon,x,h+46,z,0,false);
    return;
  }
  let y=h;
  for(let k=0;k<=style;k++){
    const cw=w*(.88-k*.155),cd=d*(.88-k*.155),rise=4+((seed+k)%3)*3;
    cityShell(cw,rise,cd,x,y,z,index,seed+k);y+=rise;
    belt(cw+.24,cd+.24,y,.5,cornice);
    belt(cw+.28,cd+.28,y-.46,.24,skyBands[style]);
  }
  if(style>=2){
    addStatic(new THREE.CylinderGeometry(.08,.45,14,8),cornice,x,y+7,z,0,false);
    addStatic(new THREE.SphereGeometry(.41,8,6),beacon,x,y+14,z,0,false);
  }
}
const skyBands=[0x49dfff,0xff4970,0xffb542,0xa77aff].map(color=>std({color,emissive:color}));

function building(x0,z0,x1,z1,h,mi,mat,retail=false,landmark=false){
  const w=x1-x0,d=z1-z0,px=(x0+x1)/2,pz=(z0+z1)/2;
  const g=new THREE.BoxGeometry(w,h,d);boxUV(g,w,h,d);
  const tower=towerMats.includes(mat);
  if(retail||tower)districtBlock(px,pz,w,d,h,mi,tower,landmark);
  else{
    addStatic(g,mat||bldMats[mi],px,h/2,pz);
    if(mat===factoryMat){
      for(let j=0;j<Math.max(1,Math.floor(w/11));j++)
        storefront(11,10,5.5,x0+6+11*j,z1+.045,0);
      addStatic(boxG(w+.3,.31,d+.3),cornice,px,h-.5,pz,0,false);
    }
  }
  addStatic(boxG(w-1.4,0.6,d-1.4),roofMat,px,h+0.3,pz,0,false);
  if(h<30&&w>12&&d>12&&Math.random()<.16){const ry=Math.floor(Math.random()*4)*Math.PI/2,m=adMats[adN++%4],y=h+5.2;   // a rooftop billboard on two legs
    for(const sx of [-3.5,3.5]){const lx=Math.cos(ry)*sx,lz=-Math.sin(ry)*sx;addStatic(boxG(.4,4.6,.4),poleMat,px+lx,h+2.3,pz+lz,0,false);}
    addStatic(boxG(10.6,5.6,.35),poleMat,px,y,pz,ry,false);const fx=Math.sin(ry)*.2,fz=Math.cos(ry)*.2;
    addStatic(adGeo,m,px+fx,y,pz+fz,ry,false);addStatic(adGeo,m,px-fx,y,pz-fz,ry+Math.PI,false);}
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
const towerMats=[[0xffffff,0x6a7fd8],[0xe6fff6,0x2f6f8f],[0xfff0f6,0x6a3f9f]].map(([c,s])=>TM(std({roughness:.35,metalness:.2}),{color:c,map:towerTex(false),emissiveMap:towerTex(true,true),emissive:0},{color:s,map:towerTex(true),emissiveMap:towerTex(true,true),emissive:0xffffff,emissiveIntensity:.9}));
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
FLAT=[roadMat,hwyMat,crossMat,walkMat,grassMat,plazaMat,fieldMat,waterMat];
// 2026-12-05 painted Gemini surfaces for the Cozy look (art/tex/). Each one only replaces the plain colour once it has loaded; Space keeps its neon look.
// Flat ground layers get world-space UVs (one picture every N metres) so the pictures line up across blocks.
const WUV=new Map([[groundMat,11],[grassMat,9],[walkMat,3.2],[plazaMat,6],[crossMat,16],[roofMat,5],[waterMat,14]]);
const TEXS={};
function cozyArt(mat,file,props,rep){if(!ART_OK)return;new THREE.TextureLoader().load('art/tex/'+file,t=>{if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(rep)t.repeat.set(rep[0],rep[1]);TEXS[file]=t;
  const e=themed.find(q=>q.mat===mat);if(!e)return;Object.assign(e.cozy,{map:t},props||{});for(const k in e.cozy)if(!(k in e.space))e.space[k]=k==='map'?null:mat[k];
  if(typeof baseCols!=='undefined')baseCols.clear();if(THEME==='cozy'){apply1(e);if(typeof applyDay==='function')applyDay();}},undefined,()=>{});}
cozyArt(groundMat,'grass.jpg',{color:0xffffff});cozyArt(grassMat,'park.jpg',{color:0xffffff});
cozyArt(walkMat,'stone.jpg',{color:0xfff4ea});cozyArt(plazaMat,'stone.jpg',{color:0xffd9bd});
cozyArt(sandMat,'sand.jpg',{color:0xffffff});cozyArt(waterMat,'water.jpg',{color:0xffffff,roughness:.35});
cozyArt(roofMat,'roof.jpg',{color:0xfff6ee});cozyArt(crossMat,'asphalt.jpg',{color:0xffffff});
for(const [i,m] of leafMats.entries())cozyArt(m,'leaves.jpg',{color:i?0xe8ffd0:0xffffff},[2,1]);
for(const m of bldMats)cozyArt(m,'facade.jpg',{});for(const m of towerMats)cozyArt(m,'office.jpg',{});for(const m of houseRoofMats)cozyArt(m,'shingles.jpg',{},[.45,.45]);
if(ART_OK)new THREE.TextureLoader().load('art/tex/asphalt.jpg',t=>{for(const [m,k] of [[roadMat,'road'],[hwyMat,'hwy']]){const e=themed.find(q=>q.mat===m);if(!e)continue;e.cozy.map=roadTex(k,'cozy',t.image);if(THEME==='cozy'){apply1(e);if(typeof applyDay==='function')applyDay();}}},undefined,()=>{});waterMat.polygonOffset=true;waterMat.polygonOffsetFactor=-1;waterMat.polygonOffsetUnits=-1;

// the town sits on grass, the countryside is sand, the bay is water
{const g=new THREE.PlaneGeometry(4000,4000);{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4000/22,uv.getY(i)*4000/22);}g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,sandMat);m.renderOrder=4;m.position.set(WORLD/2,-0.15,WORLD/2);m.receiveShadow=true;scene.add(m);}
plane(WORLD+60,WORLD+60,groundMat,WORLD/2,-0.02,WORLD/2);
{const g=new THREE.PlaneGeometry(BAY.x1-BAY.x0,BAY.z1-BAY.z0);{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(BAY.x1-BAY.x0)/14,uv.getY(i)*(BAY.z1-BAY.z0)/14);}g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,waterMat);m.position.set((BAY.x0+BAY.x1)/2,-0.05,(BAY.z0+BAY.z1)/2);scene.add(m);}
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
 roadStrip(L0+R,mid-R,-e,mid+R,roadMat,true);roadStrip(WORLD+e,mid-R,DB_X-DB_H,mid+R,roadMat,true);roadStrip(DB_X+DB_H,mid-R,L1-R,mid+R,roadMat,true);
 plane(R*2,R*2,crossMat,mid,0.032,L0);plane(R*2,R*2,crossMat,mid,0.032,L1);plane(R*2,R*2,crossMat,L0,0.032,mid);plane(R*2,R*2,crossMat,L1,0.032,mid);
 mapBits.push({t:'road',x0:L0-R,z0:L0-R,x1:L1+R,z1:L0+R},{t:'road',x0:L0-R,z0:L1-R,x1:L1+R,z1:L1+R},{t:'road',x0:L0-R,z0:L0-R,x1:L0+R,z1:L1+R},{t:'road',x0:L1-R,z0:L0-R,x1:L1+R,z1:L1+R},
   {t:'road',x0:mid-R,z0:L0,x1:mid+R,z1:-e},{t:'road',x0:mid-R,z0:WORLD+e,x1:mid+R,z1:L1},{t:'road',x0:L0,z0:mid-R,x1:-e,z1:mid+R},{t:'road',x0:WORLD+e,z0:mid-R,x1:L1,z1:mid+R});
 // sea walls along the bay with openings for the bridges; bridges get rails, the middle one two tall towers with cables
 const gaps=BRIDGES.map(z=>[z-R-1,z+R+1]);
 for(const x of [BAY.x0-1.2,BAY.x1+1.2]){let z=BAY.z0;for(const [a,b] of gaps){if(a>z){addStatic(boxG(1.6,1.1,a-z),stoneMat,x,.55,(z+a)/2,0,false);addSolid({x0:x-.8,z0:z,x1:x+.8,z1:a,h:1.1});}z=b;}
   addStatic(boxG(1.6,1.1,BAY.z1-z),stoneMat,x,.55,(z+BAY.z1)/2,0,false);addSolid({x0:x-.8,z0:z,x1:x+.8,z1:BAY.z1,h:1.1});}
 for(const bz of BRIDGES){for(const s of [-1,1]){const z=bz+s*(R+.6);addStatic(boxG(BAY.x1-BAY.x0+4,1.2,.5),railMat,(BAY.x0+BAY.x1)/2,.6,z);addSolid({x0:BAY.x0-2,z0:z-.25,x1:BAY.x1+2,z1:z+.25,h:1.2});
}
   if(bz===WORLD/2){const a=BAY.x0-2,b=DB_X-DB_H,c=DB_X+DB_H,d=BAY.x1+2;addStatic(boxG(b-a,.8,R*2+2),stoneMat,(a+b)/2,-.47,bz,0,false);addStatic(boxG(d-c,.8,R*2+2),stoneMat,(c+d)/2,-.47,bz,0,false);}
   else addStatic(boxG(BAY.x1-BAY.x0+4,.8,R*2+2),stoneMat,(BAY.x0+BAY.x1)/2,-.47,bz,0,false);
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
BK(['3,5','4,5','5,5'],'roofrun');BK(['0,0','11,0','11,11','0,6'],'hide');blockKind['6,8']='parking';blockKind['10,4']='warehouse';blockKind['8,7']='paint';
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
  storefront(12+mi%4,w-.1,4.98,x+Math.sin(ry)*(d/2+.045),z+Math.cos(ry)*(d/2+.045),ry);
  addStatic(boxG(2.9,.19,1.2),cornice,x+Math.sin(ry)*(d/2+.43),3.93,z+Math.cos(ry)*(d/2+.43),ry,false);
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
  }else if(kind==='roofrun'){
    // the rooftop run: a long ramp up, three flat roofs with kickers over the streets, a ramp back down
    const hs={3:10,4:8.5,5:7}[i],z0=cz-6,z1=cz+6;
    building(lx0,lz0,lx1,z0-3,16+srnd()*10,Math.floor(srnd()*6));building(lx0,z1+3,lx1,lz1,16+srnd()*10,Math.floor(srnd()*6));
    let rx0=lx0,rx1=lx1;
    if(i===3){addRamp(lx0+12,cz,Math.PI/2,24,10,hs,'roof');rx0=lx0+24;sign('ROOFTOP RUN',lx0-.06,4,z0-3.2,-Math.PI/2,'#d65aa8');}
    if(i===5){addRamp(lx0+32,cz,-Math.PI/2,24,10,hs,'roof');rx1=lx0+20;}
    const g=new THREE.BoxGeometry(rx1-rx0,hs,12);boxUV(g,rx1-rx0,hs,12);addStatic(g,bldMats[(i+2)%6],(rx0+rx1)/2,hs/2,cz);addStatic(new THREE.EdgesGeometry(g),neonMats[0],(rx0+rx1)/2,hs/2,cz);
    addStatic(boxG(rx1-rx0,.1,1),railMat,(rx0+rx1)/2,hs+.05,cz,0,false);
    addSolid({x0:rx0+(i===3?2.6:0),z0,x1:rx1-(i===5?2.6:0),z1,h:hs});mapBits.push({t:'roof',x0:rx0,z0,x1:rx1,z1});ROOFS.push({x0:rx0-(i===3?.4:0),z0,x1:rx1+(i===5?.4:0),z1,h:hs});
    if(i<5)addRamp(rx1-3,cz,Math.PI/2,6,10,1.4,'kick',hs);
    yards.push({x:(rx0+rx1)/2,z:cz,t:'roof',y:hs+1.3});
  }else if(kind==='plaza'){
    mapBits.push({t:'plaza',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    {const pg=new THREE.PlaneGeometry(lx1-lx0,lz1-lz0);const uv=pg.attributes.uv;for(let q=0;q<uv.count;q++)uv.setXY(q,uv.getX(q)*(lx1-lx0)/8,uv.getY(q)*(lz1-lz0)/8);pg.rotateX(-Math.PI/2);addStatic(pg,plazaMat,cx,0.04,cz,0,false);}
    addRamp(cx-10,cz,Math.PI/2,10,7,2.6,'plaza');addRamp(cx+12,cz-10,0,10,7,2.4,'plaza');addRamp(cx+6,cz+12,Math.PI,9,6,2,'plaza');
    for(let k=0;k<7;k++)addProp('cone',cx-14+k*4.5,cz-14);for(let k=0;k<5;k++)addProp('box',lx1-2,lz0+3+k*2.2);
    tree(lx0+2,lz0+2,.9);tree(lx1-2,lz1-2,.9);
  }else if(kind==='garage'){
    building(lx0,lz0,lx1,lz0+20,9,2);storefront(8,13,7,cx,lz0+20.31,0);
    addStatic(boxG(12,6,0.3),poleMat,cx,3,lz0+20.1);
    GARAGE={x:cx,z:lz0+27,h:0};mapBits.push({t:'garage',x0:lx0,z0:lz0,x1:lx1,z1:lz0+20});
    addRamp(lx1-6,lz1-6,-Math.PI*0.75,9,6,2);
  }else if(kind==='hide'){
    const fx=i<N/2?1:-1;const hx0=fx>0?lx1-22:lx0,hx1=fx>0?lx1:lx0+22,hz0=cz-10,hz1=cz+10;
    building(hx0,hz0,hx1,hz1,8,4);mapBits.pop();mapBits.push({t:'hide',x0:hx0,z0:hz0,x1:hx1,z1:hz1});
    const face=fx>0?hx1:hx0;storefront(9,11,6.8,face+fx*.41,cz,fx*Math.PI/2);
    addStatic(boxG(0.3,5,10),poleMat,face+fx*0.2,2.5,cz);
    const road=fx>0?(i+1)*BL:i*BL;hideouts.push({x:road-fx*3,z:cz,face,fx});
    for(let k=0;k<4;k++)addProp('box',(fx>0?lx0+3:lx1-3),lz0+3+k*2.2);
    const ox0=fx>0?lx0:hx1+3,ox1=fx>0?hx0-3:lx1;if(ox1-ox0>6)building(ox0,lz0,ox1,lz0+12,rnd(10,18),(i+j)%6);
    yards.push({x:(ox0+ox1)/2,z:lz1-9,t:'yard'});
    tree(fx>0?lx0+3:lx1-3,lz1-3,1);
  }else if(kind==='parking'){coveredLot(lx0,lz0,lx1,lz1,'PARKING','#5a7bd8','parking');yards.push({x:cx,z:cz,t:'lot'});}
  else if(kind==='warehouse'){coveredLot(lx0,lz0,lx1,lz1,'WAREHOUSE','#8a6a5a','warehouse');yards.push({x:cx-6,z:cz+6,t:'lot'});}
  else if(kind==='paint'){
    building(lx0,lz0,lx1,lz0+18,8,5);storefront(10,13,7,cx,lz0+18.31,0);
    addStatic(boxG(12,5.5,.3),poleMat,cx,2.75,lz0+18.1);
    PAINTSHOP={x:cx,z:lz0+25};mapBits.push({t:'paint',x0:lx0,z0:lz0,x1:lx1,z1:lz0+18});
    tree(lx0+3,lz1-3,1);tree(lx1-3,lz1-3,1);
  }else if(kind==='suburb'){
    // little houses with gardens, hedges and trees; the streets here have hump-back crests you can launch off
    plane(lx1-lx0,lz1-lz0,grassMat,cx,0.04,cz);mapBits.push({t:'park',x0:lx0,z0:lz0,x1:lx1,z1:lz1});
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const hx=cx+sx*11,hz=cz+sz*11,w=9+Math.abs(Math.sin(hx*7+hz))*3,d=8+Math.abs(Math.sin(hz*3+hx))*2;house(hx,hz,w,d,(sx>0?Math.PI/2:-Math.PI/2)*0+(srnd()<.5?0:Math.PI/2),Math.floor(srnd()*6));}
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
    const drain=j===9&&i>=1&&i<=8;let splitX=srnd()<.6,splitZ=srnd()<.5,AL=7;
    if(drain){splitZ=true;AL=11;}   // the storm drain: a covered channel straight through this row of blocks
    const xs=splitX?[[lx0,cx-AL/2],[cx+AL/2,lx1]]:[[lx0,lx1]],zs=splitZ?[[lz0,cz-AL/2],[cz+AL/2,lz1]]:[[lz0,lz1]];
    for(const [x0,x1] of xs)for(const [z0,z1] of zs){if(down){const h=40+srnd()*60,landmark=i===6&&j===5&&x0===lx0&&z0===lz0;
        building(x0+1,z0+1,x1-1,z1-1,landmark?114:h,Math.floor(srnd()*6),towerMats[Math.floor(srnd()*3)],false,landmark);}
      else{const h=8+srnd()*12+tall*srnd()*30;building(x0+.5,z0+.5,x1-.5,z1-.5,h,Math.floor(srnd()*6),null,true);}}
    if(splitX){alleys.push({x:cx,z:lz1-5});for(let k=0;k<3;k++)addProp('box',cx+rnd(-1.5,1.5),lz0+6+k*9);if(srnd()<.5){addProp('fence',cx,lz0-.6,Math.PI/2*0);addProp('fence',cx,lz1+.6);}}
    if(drain){const w=lx1-lx0,y=7.2;addStatic(boxG(w+6,.8,AL+1),stoneMat,cx,y,cz);addStatic(boxG(w+6,.2,AL-3),drainMat,cx,.06,cz,0,false);
      for(const sd of [-1,1])addStatic(boxG(w+6,1.2,.4),stoneMat,cx,y-.9,cz+sd*(AL/2+.3),0,false);
      if(i===1||i===8)sign('STORM DRAIN',i===1?bx0-.06:bx1+.06,y-1.7,cz,i===1?-Math.PI/2:Math.PI/2,'#5a6a7a');
      COVER.push({x0:lx0-3,z0:cz-AL/2,x1:lx1+3,z1:cz+AL/2,kind:'drain'});mapBits.push({t:'drain',x0:lx0-3,z0:cz-AL/2,x1:lx1+3,z1:cz+AL/2});
      for(const ex of [lx0-1.5,lx1+1.5])if(srnd()<.6)addProp('fence',ex,cz,Math.PI/2);}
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
   if(x>-30&&x<WORLD+30&&z>-30&&z<WORLD+30)continue;if(x>BAY.x0-6&&x<BAY.x1+6)continue;if(onRoad(x,z)||Math.abs(x-RAIL_X)<9)continue;if(x<LOOP0+130&&x>LOOP0+20&&Math.abs(z-WORLD/2-20)<180)continue;n++;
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

function addRamp(x,z,rot,len,wid,h,tag,base){base=base||0;
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(len,0);sh.lineTo(len,h);sh.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(sh,{depth:wid,bevelEnabled:false});g.translate(-len/2,0,-wid/2);
  // shape x = along, y = up, z = across; turn so "along" points along (sin rot, cos rot)
  g.rotateY(rot-Math.PI/2);
  addStatic(g,rampMat,x,base,z);addStatic(new THREE.EdgesGeometry(g),neonMats[0],x,base,z);
  ramps.push({x,z,dx:Math.sin(rot),dz:Math.cos(rot),len,wid,h,tag,base,ext:len/2+wid/2});mapBits.push({t:'ramp',x0:x-3,z0:z-3,x1:x+3,z1:z+3});
}
function heightAt(x,z){let y=0;for(const r of ramps){const px=x-r.x,pz=z-r.z,e=r.ext||14;if(px>e||px<-e||pz>e||pz<-e)continue;const al=px*r.dx+pz*r.dz,ac=-px*r.dz+pz*r.dx;
  if(Math.abs(ac)<r.wid/2&&al>-r.len/2&&al<r.len/2){const hh=(r.base||0)+r.h*(al+r.len/2)/r.len;if(hh>y)y=hh;}}
  if(!district)for(const f of ROOFS)if(x>f.x0&&x<f.x1&&z>f.z0&&z<f.z1&&f.h>y)y=f.h;return y;}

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
const glassMat=TM(std({roughness:.2,metalness:.3}),{color:0x142239,emissive:0},{color:0x0a0d22,emissive:0x22e4ff,emissiveIntensity:.15});
const tyreMat=TM(std(),{color:0x161824,emissive:0},{color:0x0d0d16,emissive:0});
// The lacquer and glass share a painted skyline. Sample it in world space
// so highlights travel across panels as a vehicle turns or the camera moves.
const skylineFinish=canvasTex(1024,256,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [t,color] of [[0,'#152039'],[.33,'#516598'],[.49,'#e0efff'],[.51,'#182034'],[1,'#090d19']])sky.addColorStop(t,color);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=32){
    const y=36+Math.floor(64*(.5+.5*Math.sin(x*2.17)));
    c.fillStyle='#141931';c.fillRect(x,y,30,131-y);
    c.fillStyle=['#70deff','#f71b54','#6178ff','#ffd494'][(x/32)%4];
    c.fillRect(x,y,3,126-y);
    for(let k=y+5;k<124;k+=7)c.fillRect(x+7,k,19,2);
  }
});
function lacquer(m,glass=false){
  m.roughness=glass?.12:.23;m.metalness=glass?.32:.18;
  m.onBeforeCompile=shader=>{
    shader.uniforms.coatMap={value:skylineFinish};
    shader.fragmentShader='uniform sampler2D coatMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 refl=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 coord=vec2(atan(refl.z,refl.x)*0.159155+.5,.5+.47*refl.y);
      float edge=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      vec3 city=texture2D(coatMap,coord).rgb;
      outgoingLight+=city*(${glass?'.16':'.085'}+edge*.33)+vec3(.035,.07,.13)*edge;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>glass?'tinted-glass':'clearcoat';
  return m;
}
lacquer(glassMat,true);
const carbon=std({color:0x101623,roughness:.46}),alloy=std({color:0xb7c8dc,roughness:.24,metalness:.52,emissive:0x1c2535});
const fleetParts=new Map();
function partGeo(key,build){
  if(!fleetParts.has(key))fleetParts.set(key,build());
  return fleetParts.get(key);
}
// Rounded rectangular cross sections, with separate normals for the end caps.
function coachwork(key,sections){
  return partGeo(key,()=>{
    const pos=[],idx=[],n=16;
    sections.forEach(([z,w,base,top,taper=.91,waist=base],i)=>{
      const rise=top-waist;
      const side=[[0,base],[w*.75,base],[w*.94,waist],[w,waist+.21*rise],
        [w,waist+.64*rise],[w*.984,waist+.83*rise],[w*taper,top-.045],[w*taper*.82,top-.009],[0,top]];
      for(const [x,y] of side)pos.push(x,y,z);
      for(let j=7;j>0;j--)pos.push(-side[j][0],side[j][1],z);
      if(i)for(let j=0;j<n;j++){
        const a=n*(i-1)+j,b=n*(i-1)+(j+1)%n;
        idx.push(a,b,b+n,a,b+n,a+n);
      }
    });
    for(const end of [0,sections.length-1]){
      const start=pos.length/3,k=end*n*3;
      pos.push(...pos.slice(k,k+n*3));
      for(let j=1;j<n-1;j++)idx.push(start,start+j+(end?0:1),start+j+(end?1:0));
    }
    const geo=new THREE.BufferGeometry();geo.setIndex(idx);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();return geo;
  });
}
function touringBody(body,kind,o,paint,B,own){
  const {L,W,wy,lift,wr,wz,bodyH,cabZ,cabH,cabL}=o,h=wy+lift+bodyH,w=W/2,l=L/2,axle=l-wz;
  const fast=['sport','super','wedge','hover'].includes(kind),wagon=['rally','suv','hatch','micro','hotdog','jumper'].includes(kind);
  const add=(id,rows,mat)=>body.add(new THREE.Mesh(coachwork(kind+id,rows),mat));
  const zs=[-l,-l+.13,-l+.33,0,l-.33,l-.13,l],r=wr+.042;
  if(!lift)for(const s of [-1,1]){
    for(let j=0;j<=14;j++)zs.push(s*axle+r*Math.cos(j*Math.PI/14));
    for(const t of [-1,1])zs.push(s*axle+t*(r+.045));
  }
  const rows=zs.sort((a,b)=>a-b).map(z=>{
    const end=Math.max(0,1-(l-Math.abs(z))/.4),d=Math.abs(z)-axle;
    const crown=Math.exp(-d*d*3),base=wy+lift-.22;
    const arch=!lift&&Math.abs(d)<=r+.00001?wr+Math.sqrt(Math.max(0,r*r-d*d)):base;
    const top=h+.085+.075*crown-end*(z>0&&fast?.26:.1);
    return [z,w*(.978+.036*crown-.094*end),base,top,.87,arch];
  });
  add('skin',rows,paint);
  const rear=wagon?-l+.24:Math.max(-l+.22,cabZ-cabL*.5-(fast?.39:.11));
  const front=Math.min(l-.22,cabZ+cabL*.5+(fast?.31:.21));
  const a=rear+(front-rear)*(wagon?.085:fast?.36:.22),b=front-(front-rear)*(fast?.31:.24);
  const y=h+cabH+.09;
  add('glass',[[rear,w*.82,h-.035,h+.16],[a,w*.887,h-.035,y-.025,.83],[b,w*.877,h-.035,y-.025,.82],[front,w*.8,h-.04,h+.12]],glassMat);
  add('roof',[[a-.07,w*.68,y-.084,y-.012],[a+.045,w*.76,y-.056,y+.04],[b-.05,w*.75,y-.056,y+.04],[b+.075,w*.68,y-.085,y-.012]],paint);
  for(const s of [-1,1]){
    const pillar=B(.081,cabH*.96,.112,s*w*.855,h+.08+cabH*.48,(a+b)/2,carbon);
    pillar.rotation.z=s*.15;
    B(.25,.105,.19,s*(w+.045),h+.22,b+.13,paint).rotation.y=-s*.24;
    B(.16,.07,.17,s*w*.925,h+.18,b+.13,carbon);
    if(own){
      B(.032,.04,.27,s*w*.986,h-.12,-.42,alloy);
      B(.065,.08,Math.max(.4,2*(axle-r)),s*w*.97,wy+lift-.15,0,carbon);
    }
  }
}
const wheelFaces=[5,7,10].map(count=>{
  const map=canvasTex(256,256,c=>{
    c.translate(128,128);
    function circle(r,color){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
    circle(128,'#151b27');circle(123,'#adb7c7');circle(116,'#0c101a');circle(91,'#505b6b');circle(78,'#272d38');
    for(let j=0;j<40;j++){c.rotate(Math.PI/20);c.fillStyle='#141825';c.fillRect(-2,81,4,6);}
    for(let j=0;j<count;j++){
      c.rotate(2*Math.PI/count);
      c.fillStyle='#75859c';c.beginPath();c.moveTo(-13,20);c.lineTo(-7,115);c.lineTo(13,115);c.lineTo(7,22);c.fill();
      c.fillStyle='#e6f5ff';c.fillRect(-6,26,5,88);c.fillRect(6,52,3,63);
    }
    circle(31,'#131923');circle(19,'#aeb8c8');circle(13,'#202737');
    for(let j=0;j<5;j++){c.rotate(Math.PI*.4);c.fillStyle='#ebf5ff';c.fillRect(-2,22,5,5);}
  });
  return std({map,roughness:.3,metalness:.25,emissiveMap:map,emissive:0x878ea5});
});
const plateMats=['SR   07','PATROL','NIGHT GT'].map(label=>new THREE.MeshBasicMaterial({map:canvasTex(256,72,(c,w,h)=>{
  c.fillStyle='#a3b8cc';c.fillRect(0,0,w,h);c.fillStyle='#060c1a';c.fillRect(4,4,w-8,h-8);
  c.font='bold 44px monospace';c.textAlign='center';c.fillStyle='#f2f8ff';c.fillText(label,128,52);
})}));

const PAINT_CACHE=new Map();
function paintMat(cz,sp,own){const k=cz+'_'+sp;if(!own&&PAINT_CACHE.has(k))return PAINT_CACHE.get(k);
  const m=TM(std({roughness:.55}),{color:cz,emissive:0},{color:new THREE.Color(sp).multiplyScalar(.35).getHex(),emissive:sp,emissiveIntensity:.25});lacquer(m);if(!own)PAINT_CACHE.set(k,m);return m;}
const LB_R=new THREE.MeshStandardMaterial({color:0xff2a3a,emissive:0xff2a3a,emissiveIntensity:2}),LB_B=new THREE.MeshStandardMaterial({color:0x2a6bff,emissive:0x2a6bff,emissiveIntensity:2});

const HL=new THREE.MeshStandardMaterial({color:0xfff6d0,emissive:0xfff2b0,emissiveIntensity:.8}),TL=new THREE.MeshStandardMaterial({color:0xff4a5a,emissive:0xff2a3a,emissiveIntensity:.4});
const darkMat=TM(std(),{color:0x9a8fb3,emissive:0},{color:0x1a1a30,emissive:0});
const taxiSignMat=TM(std(),{color:0xfff3a0,emissive:0xffe066,emissiveIntensity:.5},{color:0xffe066,emissive:0xffd000,emissiveIntensity:1.5});
const creamMat=TM(std(),{color:0xfff3e0,emissive:0},{color:0xffd0f0,emissive:0xff8ad8,emissiveIntensity:.5});
const coneMat=TM(std(),{color:0xe8b06a,emissive:0},{color:0xffb020,emissive:0xff8a00,emissiveIntensity:.5});
const goldMat=TM(std({roughness:.4,metalness:.5}),{color:0xffd35a,emissive:0x5a3a00},{color:0xffc020,emissive:0xff9a00,emissiveIntensity:.5});
const armorMat=TM(std({roughness:.6}),{color:0x5d6680,emissive:0},{color:0x1a1f3a,emissive:0x22e4ff,emissiveIntensity:.12});
const iceConeGeo=new THREE.ConeGeometry(.55,1.3,14),scoopGeo=new THREE.SphereGeometry(.62,14,10),flameGeo=new THREE.ConeGeometry(.28,1.4,10);
const CAR_SHAPE={pickup:{L:5.5,W:2.38,bodyH:.88,wr:.55,wy:.55,wz:1,cabZ:.62,cabH:.92},sport:{L:4.75,W:2.22,bodyH:.61,cabH:.54,cabL:2.48,cabZ:-.18},truck:{L:5.8,W:2.5,bodyH:1.1,wr:.62,wy:.62},tow:{L:5.8,W:2.5,bodyH:1.1,wr:.62,wy:.62},super:{bodyH:.62,cabH:.55,cabL:1.8},muscle:{L:4.8},sedan:{L:4.8,cabL:2.5},taxi:{L:4.8,cabL:2.5},
  van:{L:5.4,W:2.3,wr:.5,wy:.5},icecream:{L:5.4,W:2.3,wr:.5,wy:.5},bus:{L:9.4,W:2.6,wr:.56,wy:.56,wz:1.7},monster:{L:4.8,W:2.3,wr:1.15,ww:.9,lift:1.1,bodyH:.9},
  suv:{L:4.9,W:2.35,bodyH:1.0,cabH:.85,cabL:2.8,cabZ:-.4,wr:.55,wy:.55},micro:{L:3.0,W:1.75,bodyH:.75,cabH:.95,cabL:1.7,cabZ:-.1,wr:.38,wy:.38,wz:.55,ww:.34},
  rally:{L:4.3,cabL:2.1},limo:{L:7.2,W:2.2,cabL:4.6,cabZ:-.5,bodyH:.75,cabH:.7,wz:1.1},hotrod:{L:4.4,W:2.0,bodyH:.7,cabH:.75,cabL:1.6,cabZ:-.9,wr:.42,wz:.75},
  wedge:{L:4.6,W:2.2,bodyH:.55,cabH:.5,cabL:1.6,cabZ:-.2,wr:.44},hover:{L:4.6,W:2.2,bodyH:.6,cabH:.6,cabL:2.0,lift:.5},armored:{L:6.2,W:2.6,wr:.66,wy:.66,wz:1.3,bodyH:1},
  jumper:{L:3.9,W:2.1,lift:.55,wr:.55,bodyH:.75,cabH:.7,cabL:1.8},bumper:{L:3.2,W:2.3,bodyH:.55,cabH:.3,cabL:1.1,cabZ:-.5,wr:.3,wy:.3},hotdog:{L:5.0,W:2.3,wr:.5,wy:.5,cabH:.95,cabL:3.2},
  netvan:{L:5.4,W:2.3,wr:.58,wy:.58,cabH:1,cabL:3.4,wz:1.05},tub:{L:3.7,W:2.1,bodyH:.9,cabH:.05,cabL:.5,wr:.32,wy:.32},cart:{L:3.1,W:1.8,bodyH:.9,cabH:.05,cabL:.5,wr:.3,wy:.3}};
// funny cars (2026-12-08): their extra parts are added in funnyDecor()
const FUNNY_KINDS=['jumper','bumper','hotdog','tub','cart','netvan'];
let HOMER_TEX=null,onFoot=false;
const fMat={};const FM=(k,c,o)=>fMat[k]||(fMat[k]=std(Object.assign({color:c},o||{})));
// kinds: hatch sport super muscle truck sedan taxi van icecream bus monster suv armored; opt.police adds the light bar, opt.own gives the car its own paint
// headlight beams on the road at night (one shared additive material)
const hconeTex=canvasTex(64,128,(g,w,h)=>{const id=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=y/h,sp=.25+.75*t,dx=Math.abs(x-w/2)/(w/2*sp);
  const a=dx<1?(1-dx)*(1-t)*Math.min(1,t*6):0;const i=(y*w+x)*4;id.data[i]=255;id.data[i+1]=240;id.data[i+2]=200;id.data[i+3]=a*255;}g.putImageData(id,0,0);});
hconeTex.wrapS=hconeTex.wrapT=THREE.ClampToEdgeWrapping;
const hconeMat=new THREE.MeshBasicMaterial({map:hconeTex,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});hconeMat.visible=false;
const hconeGeo=new THREE.PlaneGeometry(5,15);hconeGeo.rotateX(-Math.PI/2);hconeGeo.rotateY(Math.PI);hconeGeo.translate(0,0,7.5);
const padMat=new THREE.MeshBasicMaterial({color:0x6bd5ff,toneMapped:false}),chromeMat=TM(std({roughness:.2,metalness:.9}),{color:0xe8e8f0,emissive:0},{color:0xffffff,emissive:0x22e4ff,emissiveIntensity:.4});
const riderMat=TM(std(),{color:0x2a3a7a,emissive:0},{color:0x10184a,emissive:0x2a6bff,emissiveIntensity:.3});
function makeBike(cozyCol,spaceCol,civil=false){const g=new THREE.Group(),body=new THREE.Group();g.add(body);const paint=paintMat(cozyCol,spaceCol,false);
  const B=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(boxG(w,h,d),mat);m.position.set(x,y,z);body.add(m);return m;};
  B(.4,.5,1.9,0,.75,0,paint);B(.5,.3,.7,0,1.05,-.3,darkMat);B(.55,.8,.4,0,1.55,-.25,riderMat);const hm=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),paint);hm.position.set(0,2.15,-.15);body.add(hm);
  B(.5,.2,.1,0,1.25,.85,glassMat);B(.3,.2,.1,0,.9,.97,HL);B(.25,.15,.1,0,.9,-.97,TL);B(1.1,.1,.1,0,1.25,.65,darkMat);
  B(.53,.16,.28,0,2.17,.045,glassMat);
  for(const s of [-1,1]){
    B(.06,.96,.07,s*.16,.82,.78,alloy).rotation.x=-.19;
    B(.17,.16,.76,s*.29,1.42,.2,riderMat).rotation.x=.38;
    B(.19,.69,.22,s*.27,.85,.03,carbon).rotation.x=.38;
    B(.26,.38,.52,s*.33,.91,-.66,paint);
  }
  const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.22,.18,.18),LB_R),b=new THREE.Mesh(boxG(.22,.18,.18),LB_B);r.position.x=-.13;b.position.x=.13;lb.add(r,b);lb.position.set(0,1.35,-.95);if(!civil)body.add(lb);
  const wheels=[];[1,-1].forEach(sz=>{const p=new THREE.Group();const w=new THREE.Mesh(cylG(.42,.22,14),tyreMat);w.rotation.z=Math.PI/2;const hub=new THREE.Mesh(cylG(.3,.24,28),wheelFaces[2]);hub.rotation.z=Math.PI/2;
    const spin=new THREE.Group();spin.add(w,hub);p.add(spin);
    p.position.set(0,.42,sz*.85);g.add(p);wheels.push({p,spin,front:sz>0});});
  g.userData.wheels=wheels;g.userData.wr=.42;g.userData.body=body;g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.layers.enable(1);}});
  const hc=new THREE.Mesh(hconeGeo,hconeMat);hc.scale.set(.6,1,.7);hc.position.set(0,.09,1);g.add(hc);scene.add(g);return g;}
// One atlas tile per livery, shared by every instance and both sides.
const fleetBadges=new Map();
function fleetBadge(label){
  if(!fleetBadges.has(label)){
    const map=canvasTex(512,128,(c,w,h)=>{
      const ice=label==='SCOOP',taxi=label==='CITY CAB',police=label==='POLICE';
      c.fillStyle=ice?'#d23263':taxi?'#171b24':'#09172f';c.fillRect(0,0,w,h);
      c.fillStyle=ice?'#ffdb89':police?'#307cff':'#11cfdc';
      for(let i=-1;i<5;i++){
        c.beginPath();c.moveTo(i*27,0);c.lineTo(i*27+18,0);c.lineTo(i*27-40,h);c.lineTo(i*27-58,h);c.fill();
      }
      if(taxi||police){
        c.fillStyle=taxi?'#ffbd1c':'#e8f1ff';
        for(let i=0;i<16;i++)c.fillRect(384+i%4*32,Math.floor(i/4)*32,(i+Math.floor(i/4))%2?32:0,32);
      }
      c.fillStyle='#ffffff';c.font='italic 900 77px Arial';c.textAlign='center';
      c.fillText(label,252,92,249);
    });
    fleetBadges.set(label,new THREE.MeshBasicMaterial({map}));
  }
  return fleetBadges.get(label);
}
function fleetTrim(kind,o,B,police){
  const {W,L,bodyH,lift,wy}=o,w=W/2,l=L/2,y=wy+lift+bodyH;
  if(police||kind==='taxi')B(W+.024,.32,1.47,0,y-.3,.04,fleetBadge(police?'POLICE':'CITY CAB'));
  if(kind==='bus'){
    for(let i=-3;i<=3;i++)B(W+.06,.78,.065,0,y+1,i*1.04-.25,carbon);
    B(W-.3,.73,.05,0,y+1,-l-.012,glassMat);
    B(1.45,.3,.06,0,y+.4,-l-.016,fleetBadge('NIGHT 09'));
    B(W+.05,.23,L-.18,0,y+.37,0,carbon);
  }
  if(['van','icecream','armored'].includes(kind)){
    const label=police?'POLICE':kind==='icecream'?'SCOOP':kind==='van'?'EXPRESS':'VAULT';
    B(W+.042,.61,2.75,0,y+.84,-.84,fleetBadge(label));
    B(W*.87,.46,.044,0,y+1.12,-l-.012,fleetBadge(label));
    B(.03,1.38,.04,0,y+.8,-l-.009,carbon);
    for(const s of [-1,1]){
      B(.12,.08,.06,s*.14,y+.5,-l-.026,alloy);
      B(.085,.46,.07,s*(w-.096),y+.48,-l-.025,TL);
    }
    B(W-.014,.57,1.19,0,y+.65,l-.87,glassMat);
    B(W-.19,.57,.058,0,y+.65,l-.082,glassMat);
  }
  if(kind==='truck'||kind==='tow'){
    B(W-.06,.72,1.56,0,y+.8,1.32,glassMat);
    B(W-.41,.72,1.96,0,y+.8,1.3,glassMat);
    for(const side of [-1,1])B(.095,.44,2.97,side*(w-.08),y+.32,-1.25,carbon);
    B(W,.44,.105,0,y+.32,-l+.09,carbon);
    B(1.45,.26,.05,0,y+.32,-l+.014,fleetBadge(kind==='tow'?'RESCUE':'RIDGE'));
  }
  if(kind==='pickup'){
    B(1.52,.29,.045,0,y+.2,-l-.009,fleetBadge('RIDGE'));
    for(const s of [-1,1])B(.08,.85,.1,s*(w-.12),y+.42,1.5,carbon);
  }
  if(kind==='suv'||kind==='hatch'||kind==='rally'){
    for(const s of [-1,1])B(.07,.075,1.3,s*w*.64,y+o.cabH+.15,-.56,carbon);
  }
}
// Merge only fixed, opaque panels. Player damage, steering, wheels and
// light bars retain their original transforms and independent materials.
function batchFleetBody(body){
  const batches=new Map();
  for(const part of body.children){
    if(!part.isMesh||part.material.transparent)continue;
    if(!batches.has(part.material))batches.set(part.material,[]);
    batches.get(part.material).push(part);
  }
  for(const [material,parts] of batches){
    if(parts.length<2)continue;
    const signature=parts.map(m=>{m.updateMatrix();return m.geometry.id+':'+m.matrix.elements.join(',');}).join('|');
    const geo=partGeo('merged'+signature,()=>{
      const pos=[],norm=[],uv=[];
      for(const m of parts){
        const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
        g.applyMatrix4(m.matrix);
        pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
        if(g.attributes.uv)uv.push(...g.attributes.uv.array);
        else for(let i=0;i<g.attributes.position.count;i++)uv.push(0,0);
        g.dispose();
      }
      const out=new THREE.BufferGeometry();
      for(const [name,arr,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])
        out.setAttribute(name,new THREE.Float32BufferAttribute(arr,n));
      return out;
    });
    body.remove(...parts);body.add(new THREE.Mesh(geo,material));
  }
}
function makeCar(kind,cozyCol,spaceCol,opt){opt=opt||{};
  if(kind==='bike')return makeBike(cozyCol,spaceCol);
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paint=paintMat(cozyCol,spaceCol,!!opt.own);
  const B=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(boxG(w,h,d),mat);m.position.set(x,y,z);body.add(m);return m;};
  const o=Object.assign({L:4.4,W:2.1,cabZ:-.3,cabL:2.2,cabH:.75,bodyH:.8,wy:.45,wr:.46,wz:.85,ww:.42,lift:0},CAR_SHAPE[kind]||{});
  const {L,W,cabZ,cabL,cabH,bodyH,wr,wz,ww,lift}=o,wy=o.wy+lift,top=wy+bodyH;
  let roofY=top+cabH+.27,roofZ=cabZ;
  const basePanel=(mat=paint)=>{
    const l=L/2,w=W/2;
    body.add(new THREE.Mesh(coachwork(kind+'base',[-l,-l+.2,l-.2,l].map((z,i)=>
      [z,w*(i===0||i===3?.94:1),wy-.17,top+.09,.94])),mat));
  };
  if(kind==='truck'||kind==='tow'){basePanel();roofY=top+1.45;roofZ=1.3;
    if(kind==='tow'){const bm=B(.3,.3,3,0,top+1.2,-2.2,darkMat);bm.rotation.x=-.45;B(.12,1.4,.12,0,top+.3,-3.6,darkMat);B(.5,.3,.2,0,top-.4,-3.6,goldMat);}B(W-.1,1.2,1.9,0,top+.7,1.3,paint);B(W-.3,.7,1.7,0,top+.85,1.32,glassMat);
    B(W+.06,.23,.23,0,wy+.04,L/2+.06,tyreMat);B(W,.25,2.6,0,top+.25,-1.4,darkMat);}
  else if(kind==='armored'){const am=opt.gold?goldMat:armorMat;basePanel(am);B(W,1.7,L-1.9,0,top+.95,-.9,am);B(W-.05,1.05,1.6,0,top+.6,L/2-.85,am);
    B(W-.2,.55,.1,0,top+.8,L/2-.04,glassMat);B(.14,1,.1,0,top+1,-L/2+.02,darkMat);if(opt.gold)B(W+.04,.3,L-2.4,0,top+1.2,-.9,darkMat);roofY=top+1.95;roofZ=-.9;}
  else if(kind==='van'||kind==='icecream'){basePanel();B(W,1.5,L-1.7,0,top+.85,-.85,kind==='icecream'?creamMat:paint);
    B(W-.1,.95,1.5,0,top+.58,L/2-.85,paint);B(W-.15,.6,1.52,0,top+.68,L/2-.84,glassMat);
    if(kind==='icecream'){const c=new THREE.Mesh(iceConeGeo,coneMat);c.position.set(0,top+2.3,-.8);c.rotation.x=Math.PI;body.add(c);const sc=new THREE.Mesh(scoopGeo,paint);sc.position.set(0,top+3.0,-.8);body.add(sc);B(W+.04,.25,L-1.8,0,top+1.35,-.85,paint);}
    roofY=top+1.75;roofZ=-.85;}
  else if(kind==='bus'){B(W,bodyH+1.6,L,0,wy+(bodyH+1.6)/2+.1,0,paint);B(W+.03,.75,L-1.6,0,top+1.0,-.3,glassMat);B(W-.3,.9,.1,0,top+.9,L/2+.02,glassMat);B(W-.1,.18,L-.4,0,top+1.8,0,darkMat);roofY=top+2.1;roofZ=0;}
  else if(kind==='pickup'){
    basePanel();
    B(W-.22,cabH,1.92,0,top+.42,cabZ,glassMat);
    B(W-.14,.12,1.96,0,top+cabH,cabZ,paint);
    B(W-.14,.08,2.18,0,top,-1.52,tyreMat);
    for(const side of [-1,1]){
      B(.14,.43,2.25,side*(W/2-.07),top+.19,-1.59,paint);
      B(.1,.88,.13,side*(W/2-.12),top+.45,-.32,paint);
      B(.14,.14,2.2,side*W/2,wy,.1,chromeMat);
    }
    B(W,.44,.12,0,top+.19,-2.69,paint);
    g.userData.bumper=B(W+.08,.2,.21,0,.58,-2.79,chromeMat);
  }
  else{
    if(['tub','cart','netvan'].includes(kind))basePanel();
    else touringBody(body,kind,o,paint,B,opt.own);
    if(kind==='sport'||kind==='super'){
      B(W*.92,.065,.225,0,top+.23,-L/2+.15,paint);
      for(const side of [-1,1])B(.06,.19,.105,side*.68,top+.15,-L/2+.15,carbon);
    }

    if(kind==='muscle')B(.7,.25,1.2,0,top+.2,L/2-1.1,darkMat);
    if(kind==='taxi')B(.9,.35,.45,0,top+cabH+.3,cabZ,taxiSignMat);
    if(kind==='monster')B(W+.3,.25,L-.6,0,wy+.02,0,darkMat);
    if(kind==='rally'){B(1.51,.12,.22,0,top+cabH+.14,cabZ+.41,carbon);for(const x of[-.6,-.2,.2,.6])B(.21,.2,.15,x,top+cabH+.24,cabZ+.52,HL);for(const s of[-1,1])B(.5,.45,.06,s*(W/2-.4),wy+.15,-L/2+.25,darkMat);B(W+.02,.115,L-.62,0,wy+bodyH*.55+.1,0,creamMat);}
    if(kind==='limo'){B(.18,.18,.3,0,top+.1,L/2-.3,goldMat);B(W*.98,.038,L-.64,0,wy+bodyH*.85,0,alloy);}
    if(kind==='hotrod'){B(.9,.55,1.1,0,top+.28,L/2-1.0,chromeMat);B(.7,.3,.7,0,top+.65,L/2-1.0,darkMat);for(const s of[-1,1])B(.16,.16,1.6,s*(W/2+.1),wy+.25,.3,chromeMat);}
    if(kind==='wedge'){B(W,.076,.46,0,top+.61,-L/2+.35,carbon);for(const s of[-1,1])B(.085,.5,.11,s*.6,top+.335,-L/2+.35,carbon);B(W-.6,.1,1.4,0,top+.06,L/2-.8,darkMat);}
    if(kind==='hover'){for(const sx of[-1,1])for(const sz of[-1,1]){const pd=new THREE.Mesh(cylG(.5,.12,14),padMat);pd.position.set(sx*(W/2-.3),wy-.1,sz*(L/2-.8));body.add(pd);}for(const side of [-1,1])B(.12,.32,.91,side*.82,top+.22,-L/2+.54,paint).rotation.x=.3;}}
  if(opt.police){const lb=new THREE.Group();const r=new THREE.Mesh(boxG(.7,.3,.4),LB_R),b=new THREE.Mesh(boxG(.7,.3,.4),LB_B);r.position.x=-.38;b.position.x=.38;lb.add(r,b);
    lb.position.set(0,roofY,roofZ);body.add(lb);B(1.57,.052,.45,0,roofY-.14,roofZ,carbon);}
  fleetTrim(kind,o,B,opt.police);
  const tl=opt.own?TL.clone():TL;
  const low=['sport','wedge','super','hover'].includes(kind),half=L/2,back=top-.19;
  if(!['cart','tub','netvan'].includes(kind)){
    B(W*.88,.19,.066,0,back,-half,carbon);
    const heavy=['truck','tow','suv','monster','pickup','armored'].includes(kind);
    const classic=['micro','hotrod','muscle','rally'].includes(kind);
    B(W*.83,heavy?.36:.23,.065,0,back-.1,half,carbon);
    if(heavy){
      for(let j=-3;j<=3;j++)B(.05,.32,.055,j*.117,back-.098,half+.035,alloy);
    }else if(low){
      B(W*.44,.133,.07,0,wy+.025,half,carbon);
      for(const s of [-1,1])B(W*.15,.12,.055,s*W*.335,wy+.025,half,carbon).rotation.z=s*.16;
    }
    if(!g.userData.bumper)g.userData.bumper=B(W*.91,.14,.18,0,wy-.056,-half+.02,carbon);
    if(kind==='sport'||kind==='hover')B(W*.75,.034,.045,0,back,-half-.039,tl);
    for(const side of [-1,1]){
      const x=side*W*.318;
      const round=kind==='super'||kind==='hotrod';
      const slats=kind==='muscle'||kind==='wedge';
      if(round){
        for(const offset of [-.109,.109]){
          const ring=new THREE.Mesh(partGeo('roundLED',()=>new THREE.TorusGeometry(.074,.018,6,20)),tl);
          ring.position.set(x+offset,back,-half-.052);body.add(ring);
        }
      }else if(slats){
        for(const offset of [-.128,0,.128])B(.068,.147,.045,x+offset,back,-half-.05,tl).rotation.z=side*.24;
      }else B(W*.205,.072,.06,x,back,-half-.048,tl);
      if(classic){
        for(const dx of [-.099,.099]){
          const lamp=new THREE.Mesh(cylG(.083,.06,18),HL);
          lamp.rotation.x=Math.PI/2;lamp.position.set(x+dx,back-.086,half+.042);body.add(lamp);
        }
      }else B(W*.206,heavy?.137:.065,.09,x,back-.042,half+.035,HL).rotation.z=low?side*.139:0;
      if((opt.own||opt.police)&&!round&&!slats){
        B(W*.137,.029,.06,x,back-.074,-half-.05,tl);
        B(.066,.096,.06,side*W*.412,back-.028,-half-.053,tl);
        if(!classic)B(.055,.105,.09,side*W*.41,back-.078,half+.025,HL);
      }
      if(opt.own){
        const pipe=new THREE.Mesh(cylG(.092,.2,16),alloy);
        pipe.rotation.x=Math.PI/2;pipe.position.set(side*W*.33,wy-.015,-half-.018);body.add(pipe);
        const bore=new THREE.Mesh(cylG(.066,.21,16),carbon);
        bore.rotation.x=Math.PI/2;bore.position.copy(pipe.position);body.add(bore);
      }
    }
    if(opt.own||opt.police){
      B(.53,.15,.037,0,back-.205,-half-.037,plateMats[opt.police?1:low?2:0]);
      if(!heavy)for(let k=0;k<3;k++)B(W*.34,.019,.035,0,back-.04-k*.059,half+.034,alloy);
      B(W*.89,.055,.21,0,wy-.145,half-.021,carbon);
    }
    if(opt.own){
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff0925,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
      glow.position.set(0,back,-half-.11);glow.scale.set(W*1.5,.52,1);body.add(glow);g.userData.brakeGlow=glow;
      const amber=FM('turn',0xff9c0c,{emissive:0xff7500,emissiveIntensity:2});
      g.userData.indicators=[-1,1].map(side=>B(.16,.05,.055,side*W*.37,back-.085,-half-.071,amber));
    }
    if(kind==='sport'&&opt.own){
      const lines=[];
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,t=.24+.13*Math.sin(i*13);
        const point=(u,v)=>[.41+u,1.45+v,-1.18+v*2.56];
        lines.push(...point(0,0),...point(.09*Math.cos(a),.046*Math.sin(a)),...point(.09*Math.cos(a),.046*Math.sin(a)),...point(t*Math.cos(a+.32),t*.5*Math.sin(a+.32)));
      }
      const cracks=new THREE.BufferGeometry();cracks.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
      g.userData.cracks=new THREE.LineSegments(cracks,new THREE.LineBasicMaterial({color:0xc4dcff,transparent:true,opacity:.77}));body.add(g.userData.cracks);
    }
  }
  if(!opt.own&&!FUNNY_KINDS.includes(kind)){
    batchFleetBody(body);
    delete g.userData.bumper;
  }
  g.userData.tail=opt.own?tl:null;
  const wheels=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{const p=new THREE.Group();const w=new THREE.Mesh(cylG(wr,ww,28),tyreMat);w.rotation.z=Math.PI/2;
    const rim=kind==='monster'||kind==='suv'||kind==='pickup'?.65:.765;
    const hub=new THREE.Mesh(cylG(wr*rim,ww+.022,32),wheelFaces[low?0:kind==='limo'||kind==='sedan'?2:1]);
    hub.rotation.z=Math.PI/2;const spin=new THREE.Group();spin.add(w,hub);p.add(spin);
    p.position.set(sx*(W/2-ww*.38+(lift?.4:0)),wr,sz*(L/2-wz));g.add(p);wheels.push({p,spin,front:sz>0});});
  if(kind==='hotrod')for(const w of wheels){const k=w.front?.85:1.3;w.p.scale.setScalar(k);w.p.position.y=wr*k;}
  if(kind==='hover'){for(const w of wheels)w.p.visible=false;g.userData.hover=true;}
  g.userData.wheels=wheels;g.userData.wr=wr;g.userData.body=body;g.userData.dims={L,W,top};
  const flame=new THREE.Mesh(flameGeo,new THREE.MeshBasicMaterial({color:0x6bd5ff,transparent:true,opacity:.85}));flame.rotation.x=-Math.PI/2;flame.position.set(0,wy+.35,-L/2-.8);flame.visible=false;g.add(flame);g.userData.flame=flame;
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;if(opt.own||opt.police)m.layers.enable(1);}});
  const hc=new THREE.Mesh(hconeGeo,hconeMat);hc.position.set(0,.09,L/2);g.add(hc);
  if(FUNNY_KINDS.includes(kind))funnyDecor(g,kind,paint,wheels,{L,W,top,wr,wy,cabH,cabL,cabZ});
  scene.add(g);return g;
}
// 2026-12-07 Barbara: "make the people not raccoons but into actual people" — a cartoon human bandit: beanie, black eye-mask,
// striped shirt, loot bag. Each one gets a skin tone and shirt colour of its own.
const BANDIT_LOOKS=[[0xf2c7a5,0x2a63c8],[0xc98b5e,0xd8473a],[0x8a5a3c,0x2a9a6a],[0xf6d2b8,0x8a4ad0],[0xa86b45,0xe08a1a],[0xe8b48c,0x30304a]];
let banditN=0;
// Shared rounded forms keep the runner, museum staff and patrols on one rig.
const crewBall=new THREE.SphereGeometry(1,14,10),crewTube=new THREE.CylinderGeometry(1,1,1,16);
function makeBandit(look){
  const g=new THREE.Group(),u=g.userData,officer=look==='officer',guide=look==='inez';
  const [toneColor,cloth]=BANDIT_LOOKS[banditN++%BANDIT_LOOKS.length];
  const classic=!guide&&!officer&&(!look||look==='robber');
  const color=c=>FM('crew'+c,c),skin=std({color:guide?0xa66345:toneColor}),shirt=std({color:officer?0x2455a4:guide?0x00837e:cloth});
  const dark=color(0x131827),white=color(0xfff7e5),pants=std({color:0x242a43}),shoe=std({color:0x171b28}),gold=color(0xffb936);
  const piping=FM('crewGlow',0x67ffed,{emissive:0x14cbbd,emissiveIntensity:.65});
  function joint(parent,x,y,z){const n=new THREE.Group();n.position.set(x,y,z);parent.add(n);return n}
  function part(parent,mat,x,y,z,w,h,d,geo=crewBall){
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;parent.add(m);return m;
  }
  const tube=(p,m,x,y,z,w,h,d=w)=>part(p,m,x,y,z,w,h,d,crewTube);
  u.arms=[];u.legs=[];u.knees=[];u.elbows=[];u.eyes=[];
  for(const s of [-1,1]){
    const thigh=joint(g,s*.165,.75,0),knee=joint(thigh,0,-.32,0);
    u.legs.push(thigh);u.knees.push(knee);
    part(thigh,pants,0,-.145,0,.15,.25,.16);
    tube(knee,pants,0,-.106,0,.122,.32);
    tube(knee,officer?dark:white,0,-.22,0,.126,.052);
    part(knee,shoe,0,-.3,.055,.144,.122,.222);
    part(knee,white,0,-.38,.064,.15,.046,.23);
    part(knee,piping,s*.13,-.31,.073,.018,.026,.11).rotation.x=-.22;
    const arm=joint(g,s*.37,1.37,0),elbow=joint(arm,0,-.32,0);
    u.arms.push(arm);u.elbows.push(elbow);arm.rotation.z=s*.18;
    part(arm,shirt,0,-.12,0,.134,.24,.158);
    tube(arm,officer?gold:white,0,-.23,0,.122,.06);
    part(elbow,shirt,0,-.114,0,.108,.205,.113);
    tube(elbow,dark,0,-.24,0,.108,.075);
    part(elbow,skin,0,-.326,0,.107,.118,.112);
  }
  part(g,shirt,0,1.105,0,.419,.504,.317);
  tube(g,pants,0,.76,0,.326,.156,.265);
  part(g,gold,0,.78,.269,.086,.049,.02);
  tube(g,skin,0,1.553,0,.15,.24);
  tube(g,dark,0,1.494,0,.249,.098,.236);
  if(classic){
    for(const y of [.95,1.18,1.36]){
      const r=Math.sqrt(1-((y-1.105)/.504)**2);
      tube(g,white,0,y,0,.422*r,.072,.323*r);
    }
    part(g,dark,0,1.16,-.297,.312,.351,.145);
    part(g,shirt,0,1.12,-.398,.24,.22,.068);
    for(const s of [-1,1])part(g,piping,s*.068,1.12,-.468,.026,.114,.014).rotation.z=s*.72;
    part(g,gold,.187,1.294,-.41,.033,.055,.022);
  }
  if(officer||guide){
    const star=new THREE.Shape();
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5,r=i%2?.047:.104;
      star[i?'lineTo':'moveTo'](r*Math.sin(angle),r*Math.cos(angle));
    }
    star.closePath();
    const badge=part(g,gold,.164,1.26,.299,1,1,1,new THREE.ShapeGeometry(star));
    badge.rotation.y=.28;
    tube(g,dark,0,.886,0,.395,.094,.299);
    part(g,dark,-.192,1.305,.221,.082,.108,.045);
    for(const s of [-1,1])part(g,guide?gold:piping,s*.38,1.447,0,.118,.045,.151);
  }
  const face=u.head=joint(g,0,1.894,0);
  part(face,skin,0,0,0,.39,.402,.382);
  part(face,skin,0,-.081,.378,.051,.044,.046);
  const hair=color(guide?0x341e30:0x312031);
  if(classic)part(face,dark,0,.034,.278,.366,.139,.131);
  for(const s of [-1,1]){
    part(face,skin,s*.374,-.018,0,.076,.105,.064);
    const eye=joint(face,s*.145,.035,classic?.393:.352);u.eyes.push(eye);
    part(eye,white,0,0,0,.082,.091,.042);
    part(eye,dark,-s*.008,0,.036,.049,.065,.02);
    part(eye,white,-.017,.027,.056,.013,.016,.009);
    part(face,dark,s*.154,.139,classic?.37:.332,.084,.022,.029).rotation.z=s*(officer?.28:.1);
  }
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.086,.014,5,14,1.98),dark);
  smile.position.set(0,-.105,.344);smile.rotation.z=3.72;face.add(smile);
  if(classic||guide||officer||['skater','chef','astro','prankkid'].includes(look))part(face,hair,0,.091,-.16,.402,.344,.276);
  if(guide){
    part(face,hair,0,.336,-.31,.226,.236,.2);
    part(face,hair,-.137,.237,.194,.26,.115,.169).rotation.z=.29;
    for(const s of [-1,1])part(face,gold,.398*s,-.127,.02,.041,.068,.041);
  }
  if(classic||officer){
    part(face,dark,0,.254,0,.428,.264,.425);
    tube(face,officer?shirt:dark,0,.214,0,.437,.122);
    tube(face,officer?gold:piping,0,.174,0,.439,.021);
    if(officer)part(face,dark,0,.18,.384,.37,.04,.237);
    part(face,gold,0,.271,.43,.059,.064,.015);
  }
  const hat=u.hat=joint(face,0,.407,0);hat.visible=false;
  tube(hat,dark,0,0,0,.475,.06);tube(hat,dark,0,.29,0,.311,.56);tube(hat,gold,0,.118,0,.315,.092);
  u.dress={skin,shirt,pants,shoe,hide:[]};
  if(!classic&&!officer&&!guide&&LOOKS[look]){
    const start=g.children.length;dressUp(g,look);
    for(const obj of g.children.slice(start))if(obj.position.y>=1.72)face.attach(obj);
  }
  scene.add(g);return g;
}
function animateCrew(g,t,k=0,jump=0,riding=false){
  const u=g.userData;if(!u.knees)return;
  const phase=t+g.id%7;
  u.head.rotation.y=Math.sin(phase*1.45)*.12*(1-Math.abs(k));
  u.head.rotation.z=k*.052;u.head.position.y=1.894+.013*Math.sin(phase*3.2);
  for(const eye of u.eyes)eye.scale.y=phase%3.87<.105?.09:1;
  for(let i=0;i<2;i++){
    const stride=(i?-1:1)*k;
    u.legs[i].rotation.x=riding?(i?.29:-.32):-stride*.84-(i?.32:1)*jump;
    u.knees[i].rotation.x=.08+Math.max(0,-stride)*.91+jump*.61;
    u.arms[i].rotation.x=riding?-1.17:stride*.77-jump*.75;
    u.elbows[i].rotation.x=riding?-.24:-.16-Math.abs(k)*.57;
  }
}
// 2026-12-14 Barbara: "skins of the person after they crash and run" — our own cartoon outfits for the runner on foot
const LOOKS={robber:{ic:'🦹',n:'Classic robber',price:0},
  skater:{ic:'🛹',n:'Skater kid',price:0,skin:0xc98b5e,shirt:0xff7a1a,pants:0x2a63c8},
  granny:{ic:'👵',n:'Getaway granny',price:120,skin:0xf2c7a5,shirt:0xff8fc0,pants:0x7a5aa0},
  chef:{ic:'👨‍🍳',n:'Runaway chef',price:150,skin:0xe8b48c,shirt:0xffffff,pants:0x30304a},
  robot:{ic:'🤖',n:'Tin robot',price:200,skin:0xb8c4d0,shirt:0x8a98a8,pants:0x5a6878,shoe:0x3a4450},
  astro:{ic:'👩‍🚀',n:'Space cadet',price:250,skin:0xf6d2b8,shirt:0xf2f2f2,pants:0xdadada,shoe:0xd8473a},
  banana:{ic:'🍌',n:'Banana suit',price:180,skin:0xffe066,shirt:0xffe066,pants:0xffe066,shoe:0x6a4a1a},
  dino:{ic:'🦖',n:'Dino onesie',price:220,skin:0xe8b48c,shirt:0x4cbf5a,pants:0x3a9a48,shoe:0x2a7a38},
  ghost:{ic:'👻',n:'Bedsheet ghost',price:160,skin:0xffffff,shirt:0xffffff,pants:0xffffff,shoe:0xeeeeee},
  // 2026-12-14 Barbara: a funny dad-and-son pair of our own. Each has a special move on V
  couchdad:{ic:'🛋️',n:'Couch Dad',price:140,skin:0xd9a07a,shirt:0x8a2a3a,pants:0x3a5aa8,shoe:0xb8a8e0,move:'😴 V: nap — sleepy officers nearby nod off too'},
  prankkid:{ic:'😜',n:'Prank Kid',price:140,skin:0xf0c098,shirt:0x7a4ad0,pants:0xc8a870,shoe:0xffffff,move:'😜 V: raspberry — officers nearby stamp their feet in a huff'}};
function dressUp(g,look){const L=LOOKS[look],D=g.userData.dress;D.skin.color.setHex(L.skin);D.pants.color.setHex(L.pants);if(L.shoe)D.shoe.color.setHex(L.shoe);
  const top=std({color:L.shirt});g.traverse(o=>{if(o.material===D.shirt)o.material=top;});for(const h of D.hide)h.visible=false;
  const add=(geo,col,x,y,z,o)=>{const m=new THREE.Mesh(geo,col.isMaterial?col:std(Object.assign({color:col},o||{})));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};
  if(look==='skater'){add(new THREE.SphereGeometry(.42,16,10,0,Math.PI*2,0,Math.PI/2),0xd8473a,0,2.0,0);add(new THREE.BoxGeometry(.5,.05,.4),0xd8473a,0,2.02,-.48);
    add(new THREE.BoxGeometry(.3,.06,.9),0x222222,-.5,.95,0).rotation.z=-.3;}
  else if(look==='granny'){add(new THREE.SphereGeometry(.43,16,10,0,Math.PI*2,0,Math.PI*.55),0xc8c8d0,0,1.92,-.04);add(new THREE.SphereGeometry(.2,12,8),0xc8c8d0,0,2.2,-.3);
    for(const sx of [-.15,.15])add(new THREE.TorusGeometry(.1,.02,6,14),0x333333,sx,1.94,.4);add(new THREE.BoxGeometry(.45,.35,.15),0x8a3a7a,.6,.9,.1);}
  else if(look==='chef'){add(new THREE.CylinderGeometry(.36,.36,.5,16),0xffffff,0,2.4,0);add(new THREE.SphereGeometry(.46,14,10),0xffffff,0,2.7,0).scale.set(1,.6,1);
    add(new THREE.BoxGeometry(.5,.6,.05),0xeeeeee,0,1.0,.38);add(new THREE.SphereGeometry(.05,6,6),0x5a3a2a,0,1.76,.39).scale.set(3,1,1);}
  else if(look==='robot'){const metal={metalness:.6,roughness:.35};add(new THREE.BoxGeometry(.72,.62,.72),0xb8c4d0,0,1.9,0,metal);add(new THREE.BoxGeometry(.58,.16,.05),0x111111,0,1.94,.37);
    for(const sx of [-.14,.14])add(new THREE.SphereGeometry(.06,8,6),0x6bd5ff,sx,1.94,.4,{emissive:0x6bd5ff,emissiveIntensity:1.2});
    add(new THREE.CylinderGeometry(.025,.025,.35,6),0x888888,0,2.36,0);add(new THREE.SphereGeometry(.08,8,6),0xff3a3a,0,2.56,0,{emissive:0xff3a3a,emissiveIntensity:.9});}
  else if(look==='astro'){add(new THREE.SphereGeometry(.56,20,16),0xbfe8ff,0,1.9,0,{transparent:true,opacity:.35,roughness:.05,metalness:.2});
    add(new THREE.BoxGeometry(.6,.7,.3),0xe0e0e0,0,1.15,-.45);add(new THREE.BoxGeometry(.25,.15,.05),0x2a63c8,.12,1.25,.36);}
  else if(look==='banana'){add(new THREE.ConeGeometry(.28,.55,12),0xffe066,0,2.45,0);add(new THREE.CylinderGeometry(.06,.08,.2,8),0x6a4a1a,0,2.78,0);
    for(const sx of [-.15,.15])add(new THREE.SphereGeometry(.05,8,6),0x6a4a1a,sx*2.3,1.2,.36);}
  else if(look==='dino'){add(new THREE.SphereGeometry(.45,16,10,0,Math.PI*2,0,Math.PI/2),0x4cbf5a,0,1.98,-.05);
    for(let i=0;i<5;i++)add(new THREE.ConeGeometry(.1,.25,6),0xffd35a,0,2.35-i*.28,-.38-Math.min(i,2)*.05).rotation.x=-.5;
    add(new THREE.ConeGeometry(.2,.8,10),0x4cbf5a,0,.75,-.55).rotation.x=-1.9;}
  else if(look==='couchdad'){add(new THREE.SphereGeometry(.44,16,12),0x8a2a3a,0,1.0,.12).scale.set(1,1,.9);                          // comfy belly in a bathrobe
    add(new THREE.TorusGeometry(.42,.05,6,20),0xd8c8a0,0,1.0,.05).rotation.x=Math.PI/2;                                                   // robe belt
    add(new THREE.SphereGeometry(.43,16,10,0,Math.PI*2,0,Math.PI*.5),0x5a3a22,0,1.96,-.03);for(const [x,z] of [[-.3,.1],[.3,.1],[0,-.3],[-.2,-.25],[.2,-.25]])add(new THREE.SphereGeometry(.13,8,6),0x5a3a22,x,2.08,z); // curly hair
    add(new THREE.SphereGeometry(.3,14,10,0,Math.PI*2,Math.PI*.55,Math.PI*.45),0x5a3a22,0,1.86,.12);                                       // beard
    for(const sx of [-.17,.17])add(new THREE.SphereGeometry(.17,10,8),0xb8a8e0,sx,.1,.07).scale.set(1.1,.7,1.5);                         // fluffy slippers
    const rem=add(new THREE.BoxGeometry(.1,.04,.3),0x222222,0,0,0);rem.position.set(0,-.7,.08);g.userData.arms[1].add(rem);
    const btn=add(new THREE.SphereGeometry(.03,6,6),0xff3a3a,0,.03,.1,{emissive:0xff3a3a});rem.add(btn);btn.position.set(0,.03,.1);}
  else if(look==='prankkid'){g.scale.setScalar(.85);                                                                                       // smaller
    add(new THREE.SphereGeometry(.42,16,10,0,Math.PI*2,0,Math.PI/2),0x2a9a6a,0,2.0,0);add(new THREE.BoxGeometry(.45,.05,.38),0x2a9a6a,0,2.02,-.46); // cap on backwards
    add(new THREE.SphereGeometry(.24,12,8,0,Math.PI*2,0,Math.PI/2),0x6a3ab8,0,1.62,-.3).rotation.x=-1.2;                                 // hoodie hood
    for(const [x,y] of [[-.2,1.82],[-.14,1.78],[.2,1.82],[.14,1.78]])add(new THREE.SphereGeometry(.025,6,6),0xb8603a,x,y,.38);            // freckles
    const sl=new THREE.Group();const y1=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.3,6),std({color:0x8a5a2a}));sl.add(y1);
    for(const sx of [-1,1]){const t=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.2,6),std({color:0x8a5a2a}));t.position.set(sx*.07,.2,0);t.rotation.z=-sx*.4;sl.add(t);}
    sl.position.set(.2,.8,-.38);g.add(sl);}                                                                                                // slingshot in the back pocket
  else if(look==='ghost'){add(new THREE.ConeGeometry(.72,2.3,20,1,true),0xffffff,0,1.1,0,{side:THREE.DoubleSide});add(new THREE.SphereGeometry(.46,16,12),0xffffff,0,2.0,0);
    for(const sx of [-.15,.15])add(new THREE.SphereGeometry(.08,8,6),0x111111,sx,2.05,.42);}
  }
// "add guns": cartoon blasters (paintballs, foam darts, bubbles) that only stun or slow the police, like the rest of the gear
const GUNS={paint:{col:0xff3a8a,speed:48,life:.9,ammo:12},dart:{col:0xff8a1a,speed:75,life:.9,ammo:10},bubble:{col:0x9be3ff,speed:18,life:2.4,ammo:6}};
const shots=[];
function gunMesh(k){const g=new THREE.Group(),c=GUNS[k].col,m=(geo,col,x,y,z)=>{const o=new THREE.Mesh(geo,std({color:col}));o.position.set(x,y,z);g.add(o);return o;};
  m(new THREE.BoxGeometry(.12,.16,.42),c,0,0,.12);m(new THREE.BoxGeometry(.1,.22,.1),0x333333,0,-.14,0);
  if(k==='dart')m(new THREE.CylinderGeometry(.05,.05,.35,8),0x2a63c8,0,.04,.45).rotation.x=Math.PI/2;
  if(k==='bubble')m(new THREE.SphereGeometry(.16,10,8),0xffffff,0,.1,.05);
  if(k==='paint')m(new THREE.SphereGeometry(.11,10,8),0xffd35a,0,.14,0);return g;}
function holdGun(){const P=player,ud=P.mesh&&P.mesh.userData;if(!ud||!ud.arms)return;const k=onFoot&&!hidingIn&&GUNS[save.gearSel]&&(save.gear||{})[save.gearSel]>0?save.gearSel:null;
  if(ud.gunK===k)return;if(ud.gun){ud.gun.parent.remove(ud.gun);ud.gun=null;}ud.gunK=k;if(!k)return;const gm=gunMesh(k);gm.position.set(0,-.66,.12);gm.rotation.x=Math.PI/2;ud.arms[0].add(gm);ud.gun=gm;}
function fireGun(k){const P=player,G=GUNS[k],fx=Math.sin(P.h),fz=Math.cos(P.h),y=onFoot?1.3:1.4,n=k==='bubble'?3:1;
  if(onFoot){const a=P.mesh.userData.arms;if(a)a[0].rotation.x=-1.4;}
  for(let i=0;i<n;i++){const sp=(i-(n-1)/2)*.18,dx=Math.sin(P.h+sp),dz=Math.cos(P.h+sp);let m;
    if(k==='paint')m=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),std({color:[0xff3a8a,0x3fd27a,0xffd35a,0x6bd5ff][Math.floor(Math.random()*4)]}));
    else if(k==='dart'){m=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.6,8),std({color:0xff8a1a}));m.rotation.order='YXZ';m.rotation.y=P.h;m.rotation.x=Math.PI/2;}
    else m=new THREE.Mesh(new THREE.SphereGeometry(.55,14,10),std({color:0x9be3ff,transparent:true,opacity:.45,roughness:.1}));
    m.position.set(P.x+fx*1.2,y,P.z+fz*1.2);scene.add(m);shots.push({m,k,x:m.position.x,z:m.position.z,vx:dx*G.speed+P.vx,vz:dz*G.speed+P.vz,t:G.life});}
  tone(k==='dart'?700:k==='bubble'?300:500,.08,k==='bubble'?'sine':'square',.05);if(k==='dart')tone(1200,.05,'triangle',.03,.05);}
function shotHit(s,o,isFoot){const T={paint:[3,2],dart:[3.5,2.5],bubble:[5,3.5]}[s.k];
  if(isFoot){o.stun=Math.max(o.stun||0,T[0]);}else{o.stall=Math.max(o.stall||0,T[1]);if(s.k==='paint')o.spin=Math.max(o.spin||0,1);}
  bigWord(s.k==='paint'?'SPLAT!':s.k==='dart'?'BOINK!':'BLOOP!',o.x,3.4,o.z,.8);
  burst(o.x,1.8,o.z,20,s.k==='paint'?[s.m.material.color.getHex(),0xffffff]:s.k==='dart'?[0xff8a1a,0x2a63c8]:[0x9be3ff,0xffffff],4,3,6,.6);
  if(heat<1){heat=1;angry=true;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};evaded=false;}stat('gunHits');}
// the outfit's special move (V): Couch Dad naps, Prank Kid blows a raspberry
let emoteT=0,emoteCd=0,emoteK=null;
function outfitMove(){const P=player,k=save.look;if(!onFoot||hidingIn||footRide||state!=='play'||!LOOKS[k]||!LOOKS[k].move)return;
  if(emoteCd>0){msg(`⏳ ${LOOKS[k].n} needs ${Math.ceil(emoteCd)} s before doing that again`,1.2);return;}
  emoteK=k;emoteCd=12;
  if(k==='couchdad'){emoteT=3;bigWord('Zzz…',P.x,3,P.z,1);msg('😴 Couch Dad takes a little nap… officers close by get sleepy too',2);tone(160,.6,'sine',.06);tone(120,.6,'sine',.05,.7);
    for(const f of footCops)if(Math.hypot(f.x-P.x,f.z-P.z)<9){f.stun=Math.max(f.stun||0,4);bigWord('yawn…',f.x,3,f.z,.6);}}
  else{emoteT=1.2;bigWord('THBBBT!',P.x,3.2,P.z,1.1);burst(P.x,1.8,P.z,25,[0xff6fb0,0xffffff],3,2,6,.6);tone(90,.5,'sawtooth',.06);
    for(const f of footCops)if(Math.hypot(f.x-P.x,f.z-P.z)<14){f.stun=Math.max(f.stun||0,2.5);bigWord('HMPH!',f.x,3,f.z,.6);}
    msg('😜 Prank Kid blows a raspberry — the officers stamp their feet in a huff',2);}}
function emoteUpdate(dt){const P=player;if(emoteCd>0)emoteCd-=dt;if(!onFoot||!P.mesh){emoteT=0;return;}
  if(emoteT>0){emoteT-=dt;if(emoteK==='couchdad'){P.vx=P.vz=0;P.mesh.rotation.z=Math.min(1,(3-emoteT)*4,emoteT*4)*1.45;if(Math.random()<.05)bigWord('z',P.x+.5,2+Math.random(),P.z,.5);}
    else{P.mesh.rotation.y=P.h+Math.PI;}if(emoteT<=0)P.mesh.rotation.z=0;}}
addEventListener('keydown',e=>{if(net||e.repeat)return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;if(normKey(e)==='v'&&!actionFor('v'))outfitMove();});
function shotsUpdate(dt){holdGun();emoteUpdate(dt);for(const s of [...shots]){s.t-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.m.position.x=s.x;s.m.position.z=s.z;if(s.k==='bubble')s.m.position.y=1.4+Math.sin(s.t*6)*.25;
    let done=s.t<=0||insideSolid(s.x,s.z);
    if(!done)for(const f of footCops)if(Math.hypot(f.x-s.x,f.z-s.z)<1.1){shotHit(s,f,true);done=true;break;}
    if(!done)for(const c of cops)if(Math.hypot(c.x-s.x,c.z-s.z)<2.6){shotHit(s,c,false);done=true;break;}
    if(done){if(s.t>0&&s.k==='paint')burst(s.x,1,s.z,8,[s.m.material.color.getHex()],2,1,6,.4);scene.remove(s.m);shots.splice(shots.indexOf(s),1);}}}
function addLooks(){save.looks=save.looks||{robber:true,skater:true};const cur=save.look||'robber';
  $('gsItems').insertAdjacentHTML('beforeend','<h3 style="grid-column:1/-1;margin:14px 0 2px">👕 Your look on foot</h3>'+Object.entries(LOOKS).map(([k,L])=>{const own=!L.price||save.looks[k];
    return `<div class="up"><b>${L.ic} ${L.n}</b> <small>${cur===k?'✓ wearing':own?'owned':''}</small><br>${L.move?`<small>${L.move}</small><br>`:''}${cur===k?'':own?`<button data-look="${k}">Wear</button>`:`<button data-look="${k}" ${save.cash<L.price?'disabled':''}>Buy $${L.price}</button>`}</div>`;}).join(''));
  [...document.querySelectorAll('#gsItems button[data-look]')].forEach(b=>b.onclick=()=>{const k=b.dataset.look,L=LOOKS[k];if(L.price&&!save.looks[k]){if(save.cash<L.price)return;save.cash-=L.price;save.looks[k]=true;}
    save.look=k;persist();jingle([0,4,7,12],'triangle',.09);
    if(onFoot&&!borrowed&&!footRide&&player.mesh){const P=player,old=P.mesh,hat=old.userData.hat.visible;scene.remove(old);P.mesh=makeBandit(k);P.mesh.userData.wheels=[];P.mesh.userData.wr=.4;P.mesh.userData.hat.visible=hat;P.mesh.visible=old.visible;}
    renderShop();});}
{const rs=renderShop;renderShop=function(){rs();addLooks();};}
function makeMarker(col){const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.35,8,48),new THREE.MeshBasicMaterial({color:col}));ring.rotation.x=Math.PI/2;ring.position.y=.3;g.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,90,16,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));beam.position.y=45;g.add(beam);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.08;g.add(disc);
  scene.add(g);g.visible=false;return g;}

// ---------------- vehicles ----------------
function newVehicle(o){return Object.assign({x:0,z:0,y:0,vy:0,h:0,vx:0,vz:0,onGround:true,slopeV:0,steer:0,spin:0,stuck:0,rev:0,health:100,mesh:null,wheelRot:0},o);}
let player=null;
function buildPlayer(keepPos){const id=save.sel,c=CARS[id],sp=specOf(id);const old=player;
  const pc=carCols(id);player=newVehicle({type:'player',spec:sp,mass:c.mass,r:c.r,health:sp.hp,nitro:sp.nitroCap,dent:0,popped:false,mesh:makeCar(c.kind,pc.cozy,pc.space,{own:true})});applyMods(player.mesh,id);
  if(old){if(keepPos)Object.assign(player,{x:old.x,z:old.z,h:old.h});scene.remove(old.mesh);}
  else Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2});}
const cops=[],traffic=[];
// 2026-12-04 Barbara: "a little bit too hard at the start" — gentler at 1–2★ (1★ police a touch slower than the starter car), same or harder from 3★ up
// 2026-12-06 Barbara: "make police faster" / "faster than normal cars": ~20–30% faster than before (more at more stars), and always a bit
// faster than the car you drive WITHOUT its upgrades — a normal car can't outrun them on a straight; engine upgrades, nitro, tricks and shortcuts can.
const COPSPEC=()=>{const st=Math.max(1,Math.ceil(heat-0.001)),k=(1.2+.02*st)*(tickleT>0?.6:1),C=CARS[save.sel]||CARS.bubble;
  return{max:Math.max((heat<2.6?24+heat*4.5:21+heat*6)*k,C.max*1.08+st*.5),acc:Math.max((heat<2.6?18+heat*4:14+heat*5.4)*k,C.acc*1.05),grip:9*(1-.2*rain)*(1-.3*snow),turn:2.9};};   // 2026-12-02 harder: faster than the starter car from 1★
// police: patrol cars from 1★, fast interceptors from 2★, ramming SUVs from 3★, a big armoured van from 4★
const COP_TYPES={patrol:{kind:'sedan',col:[0xffffff,0x9aa8ff],max:0,acc:0,turn:0,mass:1.2,r:2.2,dmg:1.2},
  interceptor:{kind:'super',col:[0xf4f4ff,0x22e4ff],max:9,acc:8,turn:.3,mass:.95,r:2.1,dmg:1.1},
  suv:{kind:'suv',col:[0x3a3f5a,0x2a2f6a],max:-1,acc:3,turn:-.1,mass:2.3,r:2.4,dmg:1.6,ram:true},
  armored:{kind:'armored',col:[0x5d6680,0x1a1f3a],max:-6,acc:-5,turn:-.4,mass:4.5,r:2.9,dmg:2},
  bike:{kind:'bike',col:[0xffffff,0x9aa8ff],max:12,acc:12,turn:.7,mass:.55,r:1.3,dmg:.5},
  k9:{kind:'van',col:[0xf4f4ff,0x2a2f6a],max:-2,acc:0,turn:-.1,mass:2,r:2.4,dmg:1.3},
  tow:{kind:'tow',col:[0x3a4a8a,0x2a3a9a],max:-1,acc:2,turn:-.1,mass:2.6,r:2.7,dmg:1.4},
  boss:{kind:'super',col:[0x2a2a3a,0xffc020],max:15,acc:12,turn:.5,mass:2.2,r:2.2,dmg:1.6}};
function spawnCop(x,z,mode,type){type=type||'patrol';const T=COP_TYPES[type];
  const c=newVehicle({type:'cop',unit:((spawnCop.n=(spawnCop.n||0)+1)%40)+1,ctype:type,x,z,h:Math.random()*6.28,mass:T.mass,r:T.r,mode:mode||'search',wp:null,mesh:makeCar(T.kind,T.col[0],T.col[1],{police:true}),sees:false});if(type==='k9')addDog(c.mesh);cops.push(c);return c;}
function pickCopType(){const st=Math.ceil(heat-0.001);if(!(job&&job.picked)&&!angry)return 'patrol';const r=Math.random();
  if(st>=4&&r<.12&&!cops.some(c=>c.ctype==='tow'))return 'tow';if(st>=4&&r<.24&&!cops.some(c=>c.ctype==='armored'))return 'armored';if(st>=3&&r<.38)return 'suv';if(st>=2&&r<.58)return 'bike';if(st>=2&&r<.78)return 'interceptor';return 'patrol';}
function removeCop(c){scene.remove(c.mesh);cops.splice(cops.indexOf(c),1);}
const TRAFFIC_COL={cozy:[0xfff0a8,0xc9f0ff,0xffd9f0,0xd8ffd0,0xffe0c0,0xe0d6ff],space:[0xffb020,0x22e4ff,0xff4fd8,0x39ff88,0x9b5bff,0xffffff]};
const TKINDS=[['sedan',6],['hatch',4],['taxi',3],['sport',2],['van',2],['bus',1.4],['icecream',.7],['muscle',1]];
const TSPEC={bus:{r:3.4,mass:3,speed:9},van:{r:2.5,mass:1.8,speed:10.5},icecream:{r:2.5,mass:1.8,speed:9.5}};
const TRAFFIC_N=36;
function pickTKind(){let s=0;for(const k of TKINDS)s+=k[1];let r=Math.random()*s;for(const k of TKINDS){r-=k[1];if(r<=0)return k[0];}return 'sedan';}
// put a town car on a random lane, optionally between dmin and dmax from you
function placeOnEdge(t,dmin,dmax){if(district)return spawnLane(t,dmin,dmax);for(let tries=0;tries<40;tries++){const alongX=Math.random()<.5;let ai,aj,bi,bj;
    if(alongX){ai=Math.floor(Math.random()*N);aj=Math.floor(Math.random()*(N+1));bi=ai+1;bj=aj;}else{ai=Math.floor(Math.random()*(N+1));aj=Math.floor(Math.random()*N);bi=ai;bj=aj+1;}
    if(Math.random()<.5){[ai,bi]=[bi,ai];[aj,bj]=[bj,aj];}
    const dx=bi-ai,dz=bj-aj,mx=(ai+bi)/2*BL-dz*3.8,mz=(aj+bj)/2*BL+dx*3.8;
    if(player&&dmin!=null){const d=Math.hypot(mx-player.x,mz-player.z);if(d<dmin||d>dmax)continue;}
    let ok=true;for(const o of traffic)if(o!==t&&Math.hypot(o.x-mx,o.z-mz)<12){ok=false;break;}if(!ok)continue;
    Object.assign(t,{a:[ai,aj],b:[bi,bj],x:mx,z:mz,h:Math.atan2(dx,dz),kx:0,kz:0,stun:0,cur:t.speed*.6,squash:0});return true;}return false;}
function spawnTraffic(){for(let k=0;k<TRAFFIC_N;k++){const kind=k%14===0?"moto":k===1?"bus":pickTKind(),ts=kind==="moto"?{mass:.68,r:1.17,speed:14}:TSPEC[kind]||{},ci=k%6;let cz=TRAFFIC_COL.cozy[ci],sp=TRAFFIC_COL.space[ci];
    if(kind==='taxi'){cz=0xffd84a;sp=0xffd000;}if(kind==='bus'){const a=Math.random()<.5;cz=a?0xff9a6b:0x7fc8ff;sp=a?0xff4fd8:0x22e4ff;}if(kind==='icecream'){cz=0xffc8e0;sp=0xff8ad8;}
    const t=newVehicle({type:'traffic',kind,mass:ts.mass||1.1,r:ts.r||2.2,kx:0,kz:0,stun:0,speed:(ts.speed||11)+rnd(-1,2),blockT:0,mesh:kind==="moto"?makeBike(cz,sp,true):makeCar(kind,cz,sp)});traffic.push(t);placeOnEdge(t);}}

// ---------------- input (2026-12-03: rebindable keys, game controller, phone joystick) ----------------
const key={};
const ACTIONS=[
 ['🚗 Driving',[['up','Drive',['arrowup','w']],['down','Brake / reverse',['arrowdown','s']],['left','Steer left',['arrowleft','a']],['right','Steer right',['arrowright','d']],
   ['drift','Drift (handbrake)',[' ']],['nitro','Nitro',['shift']],['ability','Car special ability',['j']],['look','Look back',['b']],['reset','Put the car back on the road',['r']],['horn','Horn',['h']]]],
 ['🧰 Gadgets',[['g1','Gadget 1 — oil slick',['1']],['g2','Gadget 2 — smoke screen',['2']],['g3','Gadget 3 — spike drop',['3']],['g4','Gadget 4 — EMP pulse',['4']]]],
 ['⚙️ Other',[['garage','Garage',['g']],['prog','Progress & achievements',['p']],['radio','Next radio station',['n']],['mute','Sound on / off',['m']],['controls','This controls panel',['k']]]]];
const ACT={};for(const [,list] of ACTIONS)for(const [id,label,def] of list)ACT[id]={label,def};
function defaultBinds(){const b={};for(const id in ACT)b[id]=[...ACT[id].def];return b;}
let binds=defaultBinds();
try{const s=JSON.parse(localStorage.getItem('sirenrun.keys')||'null');if(s&&typeof s==='object')for(const id in ACT)if(Array.isArray(s[id]))binds[id]=s[id].filter(k=>typeof k==='string'&&k).slice(0,2);}catch(e){}
function saveBinds(){try{localStorage.setItem('sirenrun.keys',JSON.stringify(binds));}catch(e){}}
const held=a=>binds[a].some(k=>key[k]);
function actionFor(k){for(const id in binds)if(binds[id].includes(k))return id;return null;}
const KEYNAME={' ':'Space',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→',shift:'Shift',control:'Ctrl',alt:'Alt',meta:'⌘',enter:'Enter',tab:'Tab',backspace:'⌫',escape:'Esc',capslock:'Caps'};
const keyName=k=>KEYNAME[k]||(k.length===1?k.toUpperCase():k[0].toUpperCase()+k.slice(1));
// letters and digits by their place on the keyboard, so Shift (nitro) + 1 still fires gadget 1
function normKey(e){const c=e.code||'';if(c.startsWith('Digit'))return c.slice(5);if(c.startsWith('Key'))return c.slice(3).toLowerCase();return (e.key||'').toLowerCase();}
let rebinding=null,ctrlWarn='';
addEventListener('keydown',e=>{const k=normKey(e);if(!k)return;
  if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return; // typing feedback must not drive the car
  if(state==='tour'){
    if(e.metaKey||e.ctrlKey||e.altKey||k==='tab')return;
    e.stopImmediatePropagation();e.preventDefault();key[k]=true;
    if(!e.repeat)cityDrive.keypress(k);return;
  }
  if(inside){
    if(e.metaKey||e.ctrlKey||e.altKey||k==='tab')return;
    e.preventDefault();e.stopImmediatePropagation();key[k]=true;
    if(!e.repeat&&k==='v')switchIndoorView();
    if(!e.repeat&&k==='e')useRoom();
    if(!e.repeat&&k===' '&&!inside.jump)inside.jump=.72;
    if(!e.repeat&&(k==='escape'||k==='enter')){
      if($('choices').style.display==='block')closeChoices();
      else if(inside.game){inside.game=null;hintRoom('Challenge cancelled')}
      else leaveInterior();
    }
    return;
  }
  if(rebinding){e.preventDefault();finishRebind(k);return;}
  key[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)||binds.drift.includes(k))e.preventDefault();
  audioInit();if(e.repeat)return;
  if(k==='escape'){if(state==='ctrl')closeCtrl();else if(state==='prog')closeProg();return;}
  doAction(actionFor(k));});
addEventListener('keyup',e=>{const k=normKey(e);if(k)key[k]=false;});
addEventListener('blur',()=>{for(const k in key)key[k]=false;});
function doAction(a){if(!a||inside||state==='tour')return;
  if(scoopOpen&&/^g[1-4]$/.test(a)){scoopPick(+a[1]-1);return;}if(bikeMenu&&/^g[1-4]$/.test(a)){takeRide(+a[1]-1,false);return;}if(a==='ability'){abilityPress();return;}
  if(net&&net.live){if(a==='garage'||a==='prog')return;if(/^g[1-4]$/.test(a)){netUse();return;}if(a==='horn'){if(net.team==='cop'){net.siren=!net.siren;msg(net.siren?'🚨 Siren on':'🔕 Siren off',1);}else netSendEmote('📯');return;}}
  if(a==='reset'){if(state==='play')resetCar();}else if(a==='garage'){if(state==='play')openGarage();}else if(a==='mute')toggleMute();else if(a==='horn'){if(state==='play')honk();}
  else if(/^g[1-4]$/.test(a)){if(state==='play')useGadget(GKEYS[+a[1]-1]);}
  else if(a==='prog'){if(state==='prog')closeProg();else openProg();}else if(a==='radio')setRadio(radio+1);
  else if(a==='controls'){if(state==='ctrl')closeCtrl();else openCtrl();}}
// ---- phone: buttons or a left/right joystick ----
const touch={axis:0};
let touchLayout='buttons';try{if(localStorage.getItem('sirenrun.touch')==='stick')touchLayout='stick';}catch(e){}
function setTouchLayout(v){touchLayout=v;document.body.classList.toggle('joy',v==='stick');try{localStorage.setItem('sirenrun.touch',v);}catch(e){}touch.left=touch.right=false;touch.axis=0;if(state==='ctrl')renderCtrl();}
document.body.classList.toggle('joy',touchLayout==='stick');
[['tL','left'],['tR','right'],['tGas','gas'],['tBrk','brake'],['tNos','nitro'],['tDrift','drift']].forEach(([id,f])=>{const el=$(id);
  const on=e=>{e.preventDefault();touch[f]=true;el.classList.add('on');audioInit();},off=e=>{e.preventDefault();touch[f]=false;el.classList.remove('on');};
  el.addEventListener('pointerdown',on);el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('pointerleave',off);});
{const st=$('tStick'),knob=$('tKnob');let pid=null;
 const move=e=>{const r=st.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),R=r.width/2-18;const v=clamp(dx/R,-1,1);touch.axis=Math.abs(v)<.12?0:v;knob.style.transform=`translateX(${clamp(dx,-R,R)}px)`;};
 st.addEventListener('pointerdown',e=>{e.preventDefault();pid=e.pointerId;try{st.setPointerCapture(pid);}catch(_){}st.classList.add('on');audioInit();move(e);});
 st.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e);});
 const end=e=>{if(e.pointerId!==pid)return;pid=null;touch.axis=0;knob.style.transform='';st.classList.remove('on');};st.addEventListener('pointerup',end);st.addEventListener('pointercancel',end);}
// ---- game controller (standard layout: Xbox / PlayStation / Switch Pro…) ----
let pad=null,padId='',padPrev=[];
const PAD_HELP=[['Left stick','Steer (push up / down to drive / brake)'],['RT / R2  or  A / ✕','Drive'],['LT / L2','Brake / reverse'],['B / ◯  or  RB / R1','Drift'],['X / ▢','Nitro'],['Y / △','Look back'],
  ['LB / L1','Horn'],['D-pad ↑ → ↓ ←','Gadgets 1 – 4'],['Back / Select','Put the car back on the road'],['Start / Options','Start the game · controls panel'],['Left stick click','Next radio station'],['Right stick click','Progress']];
function pollPad(){let gp=null;try{const l=navigator.getGamepads?navigator.getGamepads():[];for(const p of l||[])if(p&&p.connected!==false){gp=p;break;}}catch(e){}
  if(!gp){if(pad){pad=null;padId='';toast('🎮','Controller disconnected','');if(state==='ctrl')renderCtrl();}return;}
  if(!pad||padId!==gp.id){padId=gp.id||'Controller';toast('🎮','Controller connected',padId.slice(0,44));if(state==='ctrl')renderCtrl();}
  const b=i=>{const x=gp.buttons&&gp.buttons[i];if(x==null)return 0;return typeof x==='object'?(x.value||(x.pressed?1:0)):+x;},ax=gp.axes||[],sy=ax[1]||0;
  pad={steer:ax[0]||0,gas:b(7)>.2||b(0)>.5||sy<-.6,brake:b(6)>.2||sy>.6,drift:b(1)>.5||b(5)>.5,nitro:b(2)>.5,look:b(3)>.5};
  const edge=(i,f)=>{const on=b(i)>.5;if(on&&!padPrev[i])f();padPrev[i]=on;};
  edge(4,()=>doAction('horn'));edge(8,()=>doAction('reset'));edge(10,()=>doAction('radio'));edge(11,()=>doAction('prog'));
  edge(9,()=>{if(state==='title'){$('playBtn').onclick();}else if(state==='hint')closeHint();else doAction('controls');});
  edge(12,()=>doAction('g1'));edge(15,()=>doAction('g2'));edge(13,()=>doAction('g3'));edge(14,()=>doAction('g4'));}
function playerInput(){const g=pad;let steer=((held('right')||touch.right)?1:0)-((held('left')||touch.left)?1:0);
  if(touch.axis)steer=touch.axis;if(g&&Math.abs(g.steer)>.18)steer=clamp(g.steer,-1,1);
  return{gas:held('up')||touch.gas||!!(g&&g.gas),brake:held('down')||touch.brake||!!(g&&g.brake),steer,drift:held('drift')||touch.drift||!!(g&&g.drift),nitro:held('nitro')||touch.nitro||!!(g&&g.nitro)};}
// ---- the controls panel ----
let ctrlPrev='play';
function openCtrl(){if(state==='ctrl')return;ctrlPrev=state;if(state==='play'||state==='title'||state==='hint')state='ctrl';else return;ctrlWarn='';renderCtrl();$('ctrl').classList.add('on');}
function closeCtrl(){rebinding=null;$('ctrl').classList.remove('on');state=ctrlPrev==='ctrl'?'play':ctrlPrev;camInit=false;renderKeysLine();}
function renderCtrl(){const cap=(a,i)=>{const k=binds[a][i],L=rebinding&&rebinding.a===a&&rebinding.i===i;return `<button class="cap ${L?'listen':''} ${k?'':'empty'}" data-a="${a}" data-i="${i}" title="Click, then press a new key">${L?'press a key…':k?keyName(k):'+'}</button>`;};
  $('cKeys').innerHTML=ACTIONS.map(([g,list])=>`<div class="cgrp"><div class="lbl">${g}</div>${list.map(([id,label])=>`<div class="crow"><span>${label}</span><span class="caps">${cap(id,0)}${cap(id,1)}</span></div>`).join('')}</div>`).join('');
  [...document.querySelectorAll('#cKeys .cap')].forEach(b=>b.onclick=()=>{rebinding={a:b.dataset.a,i:+b.dataset.i};ctrlWarn='';renderCtrl();});
  $('cWarn').textContent=ctrlWarn;$('cWarn').style.display=ctrlWarn?'block':'none';
  $('cPadState').textContent=pad?`🎮 Connected: ${padId.slice(0,50)}`:'🎮 No controller found — plug one in (or connect it by Bluetooth) and press any button on it.';
  $('cPad').innerHTML=PAD_HELP.map(([b,t])=>`<div class="crow"><span>${t}</span><span class="caps"><span class="cap pad">${b}</span></span></div>`).join('');
  [...document.querySelectorAll('#cLayout button')].forEach(b=>b.classList.toggle('on',b.dataset.l===touchLayout));}
function finishRebind(k){const {a,i}=rebinding;rebinding=null;if(k==='escape'){renderCtrl();return;}
  ctrlWarn='';for(const id in binds){if(id===a)continue;const j=binds[id].indexOf(k);if(j>=0){binds[id].splice(j,1);
    ctrlWarn=`⚠️ "${keyName(k)}" was already used for "${ACT[id].label}". It now does "${ACT[a].label}" instead`+(binds[id].length?'.':` — and "${ACT[id].label}" has no key now, so pick one for it.`);}}
  const cur=binds[a].slice();cur[i]=k;binds[a]=[...new Set(cur.filter(Boolean))].slice(0,2);saveBinds();renderCtrl();tone(880,.06,'square',.04);}
function resetBinds(){binds=defaultBinds();saveBinds();ctrlWarn='Keys are back to the defaults.';renderCtrl();}
function renderKeysLine(){const k=a=>binds[a].length?binds[a].map(x=>`<kbd>${keyName(x)}</kbd>`).join(''):'<kbd>—</kbd>';
  $('keysLine').innerHTML=`${k('up')} drive · ${k('down')} brake · ${k('left')}${k('right')} steer · ${k('drift')} drift · ${k('nitro')} nitro · ${k('g1')}–${k('g4')} gadgets · ${k('look')} look back · ${k('reset')} reset · ${k('garage')} garage · ${k('radio')} radio · ${k('prog')} progress · ${k('controls')} all controls`;}
// ---- first-time hint card ----
function showHint(){const k=a=>binds[a].length?binds[a].map(x=>`<kbd>${keyName(x)}</kbd>`).join(' '):'—';
  $('hintBody').innerHTML=isTouch?`<div class="hrow"><b>${touchLayout==='stick'?'🕹️ Joystick':'◀ ▶'}</b><span>steer</span></div><div class="hrow"><b>⛽</b><span>drive</span></div><div class="hrow"><b>🛑</b><span>brake / reverse</span></div><div class="hrow"><b>DRIFT</b><span>slide round corners</span></div><div class="hrow"><b>⚡</b><span>nitro boost</span></div><div class="hrow"><b>🎮</b><span>all controls &amp; joystick layout</span></div>`
   :`<div class="hrow"><b>${k('up')} ${k('down')}</b><span>drive · brake</span></div><div class="hrow"><b>${k('left')} ${k('right')}</b><span>steer</span></div><div class="hrow"><b>${k('drift')}</b><span>drift</span></div><div class="hrow"><b>${k('nitro')}</b><span>nitro boost</span></div><div class="hrow"><b>${k('g1')}–${k('g4')}</b><span>gadgets (buy them in the garage)</span></div><div class="hrow"><b>${k('controls')}</b><span>all controls · change keys · game controller</span></div>`;
  state='hint';$('hint').classList.add('on');}
function closeHint(){$('hint').classList.remove('on');try{localStorage.setItem('sirenrun.hint','1');}catch(e){}if(state==='hint'){state='play';camInit=false;}}

// ---------------- sound (made on the fly) ----------------
let AC=null,master=null,eng=null,siren=null,screech=null,whoosh=null,muted=false;
try{muted=localStorage.getItem('sirenrun.mute')==='1';}catch(e){}
function noiseBuf(){const b=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
function loopNoise(type,f,q){const s=AC.createBufferSource();s.buffer=noiseBuf();s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start();return{g,fl};}
function audioInit(){if(AC){if(AC.state==='suspended')AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  master=AC.createGain();master.gain.value=muted?0:(save.fx??.9);master.connect(AC.destination);
  const o1=AC.createOscillator(),o2=AC.createOscillator(),lp=AC.createBiquadFilter(),g=AC.createGain();o1.type='sawtooth';o2.type='square';o2.detune.value=-1200;lp.type='lowpass';lp.frequency.value=700;g.gain.value=0;
  o1.connect(lp);o2.connect(lp);lp.connect(g);g.connect(master);o1.start();o2.start();eng={o1,o2,g,lp};
  const so=AC.createOscillator(),sg=AC.createGain();so.type='triangle';sg.gain.value=0;so.connect(sg);sg.connect(master);so.start();siren={o:so,g:sg};
  screech=loopNoise('bandpass',2200,6);whoosh=loopNoise('lowpass',900,1);}
function tone(f,d,type,vol,when){if(!AC)return;const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.1,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05);}
function crashSnd(v){if(!AC)return;const s=AC.createBufferSource();s.buffer=noiseBuf();const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=500+Math.random()*700;f.Q.value=.8;const g=AC.createGain(),t=AC.currentTime;
  g.gain.setValueAtTime(clamp(v,0.05,0.6),t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+.4);tone(90,.25,'sine',clamp(v,.05,.4));}
function jingle(notes,type,vol,step){notes.forEach((n,i)=>tone(440*Math.pow(2,n/12),.25,type||'triangle',vol||.12,i*(step||.09)));}
for(const id of ['music','fx']){
  $(id).value=save[id]??(id==='music'?.55:.9);
  $(id).oninput=e=>{save[id]=+e.target.value;const bus=id==='music'?musGain:master;if(bus&&!muted)bus.gain.value=save[id];persist();};
}
function toggleMute(){muted=!muted;if(musGain)musGain.gain.value=muted?0:(save.music??.55);try{localStorage.setItem('sirenrun.mute',muted?'1':'0');}catch(e){}if(master)master.gain.value=muted?0:(save.fx??.9);$('muteBtn').textContent=muted?'🔇':'🔊';}
$('muteBtn').textContent=muted?'🔇':'🔊';$('muteBtn').onclick=()=>{audioInit();toggleMute();};

// ---------------- game state ----------------
let topDown=false;
let impactTime=0;
let state='title',heat=0,job=null,timeSinceSeen=99,lastSeen={x:0,z:0},bustT=0,shake=0,lookBack=false,msgT=0,spawnT=0,angry=false,clock=0;
let evaded=false,driftT=0,airT=0,paintBusy=0,rbT=9,spikeT=7,respT=0;const EVADE_T0=6;const evadeT=()=>heat<1.6?3.5:heat<2.6?4.5:heat<3.6?6:EVADE_T0;const bustLim=()=>heat<1.6?5:heat<2.6?4:heat<3.6?3.2:2.6;   // 2026-12-07 "make it easier": was 4.5/6/8/7.5 s and 3.8/3/2.3/1.9 s
const pickMarker=makeMarker(0xffd23a),hideMarker=makeMarker(0x3fdc7a);const crooks=[];let heistTruck=null;
function crookMesh(i){while(crooks.length<=i)crooks.push(makeBandit());return crooks[i];}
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
// 2026-12-07: the arrow lies flat over the car and points along the road (it used to stand nearly upright, so from behind it always looked like "straight on")
const guide=new THREE.Group();{const gm=new THREE.MeshStandardMaterial({color:0x22e86a,emissive:0x0c8a3a,emissiveIntensity:.7,roughness:.4,depthTest:false}),om=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,depthTest:false});
  const a=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,1.7,14),gm);sh.position.y=.85;const hd=new THREE.Mesh(new THREE.ConeGeometry(.6,1.1,18),gm);hd.position.y=2.2;
  const sho=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,1.8,14),om);sho.position.y=.85;const hdo=new THREE.Mesh(new THREE.ConeGeometry(.72,1.32,18),om);hdo.position.y=2.22;
  sho.renderOrder=hdo.renderOrder=996;sh.renderOrder=hd.renderOrder=997;a.add(sho,hdo,sh,hd);a.rotation.x=Math.PI/2;a.position.z=-1.3;guide.add(a);guide.userData.tip=hd;}guide.visible=false;scene.add(guide);
function copTags(c){if(c.tag)return c.tag;const g=new THREE.Group(),a=arrowMesh(0xff2338,.75),b=bangSprite();a.position.y=0;b.position.y=6.4;g.add(a,b);
  g.position.y=4.2;c.mesh.add(g);c.tag={g,a,b};return c.tag;}
// 2026-12-07 Barbara: "the green arrow doesn't tell direction" → "no gps just an arrow to show where the thing is". The old flat
// arrow had been tipped nearly upright, so from behind it always looked like "straight on" whichever way it really pointed.
// Now a solid 3D arrow over the car points straight at the target (as the crow flies); its tip rises when the target is ahead
// and dips when it is behind you, so it reads right on screen at every heading; the distance floats above it.
const gps={rel:0,dist:-1};
function distSprite(m){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.font='900 64px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=12;x.strokeStyle='#0c5a2a';x.strokeText(m+' m',128,50);x.fillStyle='#fff';x.fillText(m+' m',128,50);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(3.4,1.27,1);s.renderOrder=1002;return s;}
// 2026-12-08 Barbara: "make the arrow like [a police-chase game]" — the genre's road pointer, our own look: a glowing double chevron
// lying flat on the road that circles the car (4.8 m out) on the side facing the target and points at it, pulsing gently,
// with the distance next to it; a light beam over the target; a small chevron at the screen edge when the target is off screen.
const chev=new THREE.Group();{const sh=new THREE.Shape();sh.moveTo(-1.5,-.4);sh.lineTo(0,1);sh.lineTo(1.5,-.4);sh.lineTo(1.5,-1.15);sh.lineTo(0,.25);sh.lineTo(-1.5,-1.15);sh.closePath();
  const geo=new THREE.ShapeGeometry(sh),inner=new THREE.Group();inner.rotation.x=Math.PI/2;chev.add(inner);
  const core=new THREE.MeshBasicMaterial({color:0x3dff8a,side:THREE.DoubleSide,transparent:true,opacity:.95,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6});
  const glow=new THREE.MeshBasicMaterial({color:0x7dffb4,side:THREE.DoubleSide,transparent:true,opacity:.35,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-5});
  for(const oy of [0,-1.15]){const g=new THREE.Mesh(geo,glow);g.scale.set(1.35,1.35,1);g.position.y=oy-.1;g.renderOrder=995;const c=new THREE.Mesh(geo,core);c.position.y=oy;c.renderOrder=996;inner.add(g,c);}
  chev.userData={core,glow};chev.visible=false;scene.add(chev);}
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,60,16,1,true),new THREE.MeshBasicMaterial({color:0x3dff8a,transparent:true,opacity:.18,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));beam.visible=false;scene.add(beam);
let chevLbl=null,chevM=-1;const _pv=new THREE.Vector3();
function updateChevron(tx,tz,d){const P=player,dir=Math.atan2(tx-P.x,tz-P.z),rel=clamp(wrap(dir-P.h),-1.9,1.9),R=4.8+1.8*Math.max(0,Math.cos(rel)),pa=P.h+rel,x=P.x+Math.sin(pa)*R,z=P.z+Math.cos(pa)*R;   // target behind: it waits beside the car (still pointing back) so you can see it
  chev.visible=d>12;chev.position.set(x,Math.max(P.y,heightAt(x,z))+.14,z);chev.rotation.y=dir;
  const k=1+Math.sin(clock*5)*.09;chev.scale.set(k,1,k);chev.userData.glow.opacity=.28+.18*Math.sin(clock*5);
  const m=Math.max(10,Math.round(d/10)*10);if(m!==chevM){chevM=m;if(chevLbl){scene.remove(chevLbl);chevLbl.material.map.dispose();}chevLbl=distSprite(m);chevLbl.scale.set(2.6,.98,1);scene.add(chevLbl);}
  chevLbl.visible=chev.visible;chevLbl.position.set(chev.position.x,chev.position.y+1.5,chev.position.z);
  beam.visible=d>20;beam.position.set(tx,30,tz);
  // off screen: a chevron at the edge of the screen pointing toward it
  const el=$('edgeArrow');_pv.set(tx,P.y+2,tz).project(camera);let nx=_pv.x,ny=_pv.y;const behind=_pv.z>1;if(behind){nx=-nx;ny=-ny;}
  const off=behind||Math.abs(nx)>.92||Math.abs(ny)>.92;
  if(off&&state==='play'){const mx=Math.max(Math.abs(nx),Math.abs(ny))||1;nx/=mx;ny/=mx;if(behind&&Math.abs(ny)<.6)ny=-1;el.style.display='block';
    el.style.left=(50+nx*40)+'%';el.style.top=(50-ny*30)+'%';el.style.transform=`translate(-50%,-50%) rotate(${-Math.atan2(ny,nx)}rad)`;}else el.style.display='none';}
function updateArrows(dt){const P=player;let tx=null,tz=null;
  let high=false;if(state==='play'&&(job||race||onFoot||borrowed||route||flashEvent)){const T=jobTarget();if(T){tx=T.x;tz=T.z;high=T.high;}}
  if(tx!=null){goalArrow.visible=true;goalArrow.position.set(tx,(job&&job.rings?16:high?9:5)+Math.sin(clock*4)*.8,tz);goalArrow.rotation.y+=dt*2;
    const d=Math.hypot(tx-P.x,tz-P.z);guide.visible=false;updateChevron(tx,tz,d);guide.position.set(P.x,P.y+3.5+camExtra()[1]*.9,P.z);guide.rotation.y=Math.atan2(tx-P.x,tz-P.z);gps.rel=wrap(guide.rotation.y-P.h);guide.children[0].rotation.x=Math.PI/2-(Math.cos(gps.rel)>0?.95:.75)*Math.cos(gps.rel);   // tip up when it points ahead, down when it points back at you
    {const m=Math.max(10,Math.round(d/10)*10);if(m!==gps.dist){gps.dist=m;if(guide.userData.lbl){guide.remove(guide.userData.lbl);guide.userData.lbl.material.map.dispose();}const l=distSprite(m);l.position.y=1.9;guide.add(l);guide.userData.lbl=l;}}
    const s=1+Math.sin(clock*6)*.08;guide.scale.set(s,s,s);}
  else{goalArrow.visible=false;guide.visible=false;chev.visible=false;beam.visible=false;if(chevLbl)chevLbl.visible=false;$('edgeArrow').style.display='none';}
  for(const c of cops){const t=copTags(c);t.g.rotation.y=-c.mesh.rotation.y;const cd=Math.hypot(c.x-P.x,c.z-P.z);t.g.visible=cd>13;t.g.scale.setScalar(clamp(cd/40,1,4));t.a.position.y=Math.sin(clock*5+c.x)*.4;
    const alert=!!c.sees;t.b.visible=true;const k=alert?(1+Math.abs(Math.sin(clock*10))*.35)*3.6:2.6;t.b.scale.set(k,k,1);}}

const NAMES=['Rocco','Bandit Betty','Sly Sal','Mo Mask','Penny Pockets','Ziggy','Tiny Tess','Lucky Lou'];
function msg(t,secs){const m=$('msg');m.textContent=t;m.classList.add('on');msgT=secs||2.5;}
function curSpot(){return job&&job.idx<job.spots.length?job.spots[job.idx]:null;}
function makeSpot(from,dmin,dmax){let c=curbSpots.filter(q=>{const d=Math.hypot(q.x-from.x,q.z-from.z);return d>dmin&&d<dmax;});if(!c.length)c=curbSpots;const q=c[Math.floor(Math.random()*c.length)];
  return {x:q.x,z:q.z,side:q.side,px:q.x+q.side[0]*-4.5,pz:q.z+q.side[1]*-4.5,cx:q.x+q.side[0]*1.6,cz:q.z+q.side[1]*1.6,rot:Math.atan2(-q.side[0],-q.side[1]),name:NAMES[Math.floor(Math.random()*NAMES.length)]};}
let forceType=null;
// job kinds: normal · double (two bandits, one trip) · hot (beat the timer for extra) · heist (rare: crack an armoured truck, worth 3×, instant 3★)
function newJob(type,instant=false){
  if(trip&&trip!==2)return;
  const rr=Math.random();clearRings();if(job&&job.boards)for(const p of job.boards)removeProp(p);
  type=type||forceType||(save.jobs<2?'normal':save.jobs>=2&&rr<.1?'heist':save.jobs>=1&&rr<.22?'stunt':save.jobs>=1&&rr<.34?'checkpoint':save.jobs>=3&&rr<.44?'vip':rr<.6?'double':rr<.74?'hot':save.jobs>=2&&rr<.86?'ghost':'normal');
  if(type==='stunt'){newStunt();return;}
  if(type==='snatch'){const s1=makeSpot(player,40,150),i=Math.floor(Math.random()*SNATCH.length);s1.name=SNATCH[i][1];job={type:'snatch',spots:[s1],idx:0,hide:null,picked:false,bonus:0,maxHeat:0,base:0,timer:0,crack:0,name:s1.name,snatch:i};
    for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;pickMarker.position.set(s1.cx,0,s1.cz);pickMarker.visible=true;hideMarker.visible=false;updateJobHud();msg(`${SNATCH[i][0]} On-foot job: ${SNATCH[i][1]} — follow the chevron`,2.6);return;}
  const quick=!sessDone;   // 2026-12-08: the first job of a visit is close by, with a hideout not far away
  const s1=quick?makeSpot(player,60,160):makeSpot(player,110,1e9),spots=[s1];if(type==='vip')s1.name=['Boss Bianca','Duke Dimples','Lady Loot','Sir Swipe'][Math.floor(Math.random()*4)];
  if(type==='double'){const s2=makeSpot({x:s1.px,z:s1.pz},90,230);if(s2.name===s1.name)s2.name=NAMES[(NAMES.indexOf(s1.name)+3)%NAMES.length];spots.push(s2);}
  const last=spots[spots.length-1];let hs=hideouts.filter(h=>Math.hypot(h.x-last.px,h.z-last.pz)>220);if(quick){const near=hideouts.filter(h=>{const d=Math.hypot(h.x-last.px,h.z-last.pz);return d>140&&d<340;});if(near.length)hs=near;}const hide=hs[Math.floor(Math.random()*hs.length)]||hideouts[0];
  job={type,spots,idx:0,hide,picked:false,bonus:0,maxHeat:0,base:0,timer:0,crack:0,name:s1.name};
  spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.userData.run=null;m.userData.hat.visible=type==='vip';m.position.set(q.cx,.03,q.cz);m.rotation.y=q.rot;});
  for(let i=spots.length;i<crooks.length;i++)crooks[i].visible=false;
  if(heistTruck)heistTruck.visible=false;
  if(type==='heist'){if(!heistTruck)heistTruck=makeCar('armored',0xffd35a,0xffc020,{gold:true});const dir=[-s1.side[1],s1.side[0]];
    heistTruck.position.set(s1.x-s1.side[0]*1.4+dir[0]*8,0,s1.z-s1.side[1]*1.4+dir[1]*8);heistTruck.rotation.set(0,Math.atan2(dir[0],dir[1]),0);heistTruck.visible=true;}
  pickMarker.position.set(s1.px,0,s1.pz);pickMarker.visible=true;hideMarker.visible=false;updateJobHud();
  if(!instant&&save.jobs<1)tip('chev','Follow the glowing green chevron on the road','It points at the 🟡 yellow light where your bandit waits. Slow down there so they can hop in.');
  if(type!=='normal')msg(type==='ghost'?'👻 Ghost run — the police don\'t know about this one. Stay out of their sight for double pay':type==='heist'?'💎 BIG HEIST! Crack the armoured truck — worth 3×':type==='double'?'👯 Two bandits need a ride — pick up both':type==='vip'?`🎩 VIP job! ${s1.name} pays double — but the police come faster`:type==='checkpoint'?'⭕ Checkpoint getaway: after the pickup, drive through every ring before time runs out':'🔥 Hot loot job — be quick for extra cash',2.8);}
function jobTag(){return job.type==='ghost'?'👻 GHOST':job.type==='hot'?'🔥 HOT':job.type==='double'?'👯 ×2':job.type==='heist'?'💎 HEIST':job.type==='vip'?'🎩 VIP':job.type==='checkpoint'?'⭕ RINGS':'';}
function jobPic(){const im=$('jobPic');if(!im)return;const f=race||!job?'':job.type==='stunt'?'':job.type==='vip'?'bandit_vip':job.type==='heist'?'bandit_heist':'bandit';
  if(im.dataset.f!==f){im.dataset.f=f;if(f){im.src='art/'+f+'.webp';im.style.display='';}else im.style.display='none';}}
function updateJobHud(){jobPic();if(race){$('job').textContent=race.count>0?`🏁 ${RACE_STARTS[race.si].n} — get ready…`:race.done?'🏁 Finished!':`🏁 Race · checkpoint ${race.idx+1}/${race.cps.length} · ${['','1st','2nd','3rd','4th'][racePos()]} place`;return;}
  if(!job){$('job').textContent='';return;}const q=curSpot();let t;
  if(job.type==='snatch'){$('job').textContent=`${SNATCH[job.snatch][0]} On foot: ${SNATCH[job.snatch][1]}`;return;}
  if(job.type==='stunt'){$('job').textContent=job.sub==='jump'?`🎬 Stunt: jump ${job.need} m+ off the 🟡 marked ramp`:`🎬 Stunt: smash the billboards · ${4-job.boards.length}/4 · ⏱ ${Math.ceil(Math.max(0,job.timer))}s`;return;}
  if(job.rings){$('job').textContent=`⭕ Ring ${job.ri+1}/${job.rings.length} · ⏱ ${Math.ceil(Math.max(0,job.timer))}s · loot $${lootNow()}`;return;}
  if(job.type==='heist'&&!job.picked)t='💎 Big heist — stop at the 🟡 armoured truck';
  else if(q&&!job.picked)t=`🦹 ${q.name} is waiting — 🟡 yellow light`;
  else if(q)t=`🦹 Now pick up ${q.name} 🟡 · loot $${lootNow()}`;
  else t=`🦹 loot $${lootNow()} → 🟢 hideout`;
  if(job.stolen)t+=` · 🥷 -$${job.stolen}`;
  if(job.type==='ghost'&&job.picked)t+=job.spotted?' · spotted':' · 👻 unseen ×2';
  if(job.type==='hot'&&job.picked)t+=job.timer>0?` · ⏱ ${Math.ceil(job.timer)}s`:' · cooled off';
  const tag=jobTag();$('job').textContent=(tag&&job.type!=='heist'?tag+' · ':'')+t;}
function lootNow(){if(!job)return 0;return Math.max(0,lootRaw()-(job.stolen|0));}
function lootRaw(){const m=job.type==='ghost'?(job.spotted?1:2):job.type==='heist'?3:job.type==='double'?1.6:job.type==='vip'?2.2:job.type==='checkpoint'?(job.ringsDone?2:job.ringsFailed?.8:1.2):(job.type==='hot'&&job.timer>0)?1.6:1;
  return Math.round(job.base*m*(1+0.35*Math.ceil(job.maxHeat)))+(job.bonus|0);}
function board(){if(disguised()>0&&cops.some(c=>!c.parked&&c.spin<=0&&Math.hypot(c.x-player.x,c.z-player.z)<40&&los(c.x,c.z,player.x,player.z)))blowDisguise('👀 A police car saw you pick up the bandit — disguise blown!');const q=curSpot(),m=crooks[job.idx];if(m)m.visible=false;const first=!job.picked;job.idx++;
  if(first){job.picked=true;let path=0;for(let i=1;i<job.spots.length;i++)path+=Math.hypot(job.spots[i].px-job.spots[i-1].px,job.spots[i].pz-job.spots[i-1].pz);
    const L=job.spots[job.spots.length-1];job.base=Math.round(90+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))*0.7);
    if(job.type==='ghost'&&!job.spotted){job.maxHeat=heat;}else{heat=Math.max(heat,job.type==='heist'?3:job.type==='vip'?2:1);job.maxHeat=heat;}job.pickT=clock;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};evaded=false;rbT=job.type==='heist'?4:9;
    if(job.type==='hot')job.timer=Math.round(30+(path+Math.hypot(job.hide.x-L.px,job.hide.z-L.pz))/14);
    if(job.type!=='ghost')for(let k=0;k<(job.type==='heist'?4:job.type==='vip'?2:1);k++)spawnCopNear(job.type==='heist'?60:100,job.type==='heist'?120:170);}
  else heat=Math.min(5,heat+.6);
  const nx=curSpot();
  if(nx){pickMarker.position.set(nx.px,0,nx.pz);pickMarker.visible=true;hideMarker.visible=false;msg(`🦹 ${q.name} hopped in! Now grab ${nx.name} — follow the green arrow`,3.2);}
  else if(job.type==='checkpoint'){pickMarker.visible=false;hideMarker.visible=false;buildRings();msg(`⭕ ${q.name} hopped in! Fly through all ${job.rings.length} rings in ${job.ringTime}s for double loot`,3.2);}
  else{pickMarker.visible=false;hideMarker.position.set(job.hide.x,0,job.hide.z);hideMarker.visible=true;
    msg(job.type==='ghost'?`👻 Ghost run! Nobody saw ${q.name} — reach the 🟢 hideout without a police car spotting you for double pay`:job.type==='heist'?'💎 Truck cracked! Lose the cops, then go to the 🟢 hideout':job.type==='hot'?`🔥 Hot loot! Reach the 🟢 hideout in ${job.timer}s for extra cash`:`🦹 ${q.name} hopped in! Lose the cops, then go to the 🟢 hideout`,3.5);}
  jingle([0,4,7,12],'square',.07);updateJobHud();}
function deliver(){let pay=lootNow();const sk=save.streak||0,sb=Math.round(pay*.1*Math.min(5,sk));pay+=sb;save.streak=sk+1;stat('bestStreak',save.streak,true);
  if(sb)setTimeout(()=>pop(`🔥 ${save.streak} in a row! +$${sb}`),700);if(job.type==='ghost'&&!job.spotted){stat('ghostRuns');setTimeout(()=>toast('👻','Perfect ghost run!','Not one police car saw you — double pay'),1200);}
  if(save.jobs<1)setTimeout(()=>tip('garage','Spend your cash in the 🔧 Garage','Faster cars, upgrades, gadgets and paint. Deliver bandits in a row for a 🔥 streak bonus.'),3200);
  sessDone=true;runS.delivered++;runS.earned+=pay;stat('jobsDone');if(snow>.5)stat('snowJobs');removeRival();rivalT=rnd(40,80);unhook();save.cash+=pay;save.jobs++;save.bestHeat=Math.max(save.bestHeat,Math.ceil(job.maxHeat));
  const dur=clock-(job.pickT||clock);stat('earned',pay);if(dur>5){stat('longestChase',dur,true);const s=ST();if(!s.fastest||dur<s.fastest)s.fastest=dur;}
  if(job.type==='heist')stat('heists');if(job.type==='vip')stat('vips');if(night>.5)stat('nightJobs');addXP(pay*.5+60);persist();
  burst(job.hide.x,2,job.hide.z,80,[0xffd23a,0x3fdc7a,0xff6fb0,0x22e4ff],9,10,14,1.6);jingle([0,4,7,12,16,19,24],'triangle',.12,.07);tone(1568,.5,'sine',.08,.5);
  msg(job.type==='heist'?`💎 HUGE SCORE! The gang pays you $${pay}`:job.spots.length>1?`💰 Cha-ching! ${job.spots.map(q=>q.name).join(' and ')} pay you $${pay}`:`💰 Cha-ching! ${job.spots[0].name} pays you $${pay}`,3);
  job.spots.forEach((q,i)=>{const m=crookMesh(i);m.visible=true;m.position.set(job.hide.x,0.03,job.hide.z+i*1.6);m.userData.run={x:job.hide.face-job.hide.fx*1,z:job.hide.z+i*1.6,t:0};});
  if(heistTruck)heistTruck.visible=false;
  clearRings();hideMarker.visible=false;job=null;heat=0;angry=false;clearChase();checkAch();player.health=Math.min(player.spec.hp,player.health+player.spec.hp*0.3);updateJobHud();
  setTimeout(()=>{if(state!=='title'&&!job)newJob();},3500);}
function busted(why){if(state!=='play')return;state='busted';if(trip===2){save.longRun=Math.max(save.longRun||0,Math.floor(elapsed));persist()}if((save.streak||0)>=2)setTimeout(()=>pop(`🔥 Streak of ${save.streak} lost`),600);save.streak=0;sessDone=true;const lost=job&&job.picked?lootNow():0;
  if(!job||!job.picked){const fine=Math.min(150,Math.round(save.cash*0.1));save.cash-=fine;persist();$('bText').textContent=(why||'The police stopped you.')+(fine?` You paid a $${fine} fine.`:'');}
  else $('bText').textContent=(why||`The police caught ${job.spots.slice(0,job.idx).map(q=>q.name).join(' and ')}.`)+` The $${lost} loot is gone.`;
  $('bTitle').textContent='🚔 BUSTED!';$('bRun').innerHTML=runSummary();jingle([7,4,0,-5],'square',.08,.18);
  if(soloBuf.length>12){soloRep={frames:soloBuf.slice(),k:0,dur:3.2,ang:Math.random()*6};const el=$('netBig');el.textContent='📼 BUSTED!';el.style.display='block';}else $('busted').classList.add('on');}
function afterBust(){if(trip===2)trip=0;$('busted').classList.remove('on');if(onFoot||borrowed||wreckCar){hidingIn=null;onFoot=false;if(footRide){if(footRide.g)scene.remove(footRide.g);footRide=null;}footGrace=0;towT=0;clearFootWrenches();if(borrowed){scene.remove(player.mesh);borrowed=null;}if(wreckCar){scene.remove(wreckCar.mesh);wreckCar=null;}for(const f of footCops)scene.remove(f.g);footCops.length=0;scene.remove(player.mesh);buildPlayer(false);}runS=newRun();soloBuf.length=0;soloRep=null;$('netBig').style.display='none';endRace();removeRival();unhook();clearRings();if(job&&job.boards)for(const p of job.boards)removeProp(p);clearGadgets();job=null;heat=0;angry=false;bustT=0;hideMarker.visible=false;pickMarker.visible=false;clearChase();
  for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;
  while(cops.length)removeCop(cops[0]);Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0,y:0,vy:0,health:player.spec.hp,nitro:player.spec.nitroCap,popped:false});rebuildMesh();
  newJob();state='play';if(trip===9&&archive.side)launchEscape(true);}
function resetCar(){const p=player;
 if(district){const {x,z}=GN[gNearest(p.x,p.z)];Object.assign(p,{x,z,vx:0,vz:0,y:0,vy:0,onGround:true});camInit=false;return}
 let best=null,bd=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.hypot(i*BL-p.x,j*BL-p.z);if(d<bd){bd=d;best=[i,j];}}
  if(insideSolid(p.x,p.z)||bd<60){if(insideSolid(p.x,p.z)){p.x=best[0]*BL;p.z=best[1]*BL;}}p.y=heightAt(p.x,p.z);p.vy=0;p.vx=p.vz=0;p.onGround=true;msg('🔄 Back on the road',1.2);}
function nearestNode(x,z){return[clamp(Math.round(x/BL),0,N),clamp(Math.round(z/BL),0,N)];}
const LOOP_PTS=[];for(let v=LOOP0;v<=LOOP1;v+=64)for(const p of [[v,LOOP0],[v,LOOP1],[LOOP0,v],[LOOP1,v]])if(!(p[0]>BAY.x0-8&&p[0]<BAY.x1+8))LOOP_PTS.push(p);
function spawnCopNear(dmin,dmax,type){
 if(district){
  const candidates=GN.concat(district.edges.map(e=>({x:(e.a.x+e.b.x)/2,z:(e.a.z+e.b.z)/2}))).filter(p=>{
   const d=Math.hypot(p.x-player.x,p.z-player.z);return d>=dmin&&d<=dmax
  });
  if(!candidates.length)return null;
  const p=candidates[Math.floor(Math.random()*candidates.length)],c=spawnCop(p.x,p.z,'search',type||pickCopType());
  c.h=Math.atan2(player.x-p.x,player.z-p.z);return c
 }
 const opts=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const x=i*BL,z=j*BL,d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  for(const [x,z] of LOOP_PTS){const d=Math.hypot(x-player.x,z-player.z);if(d>dmin&&d<dmax)opts.push([x,z]);}
  if(!opts.length)return null;const [x,z]=opts[Math.floor(Math.random()*opts.length)];const c=spawnCop(x,z,'search',type||pickCopType());c.h=Math.atan2(player.x-x,player.z-z);return c;}

// ---------------- chase extras (2026-12-02): roadblocks, spikes, helicopter, hiding, pickups, tricks ----------------
function coverAt(x,z){if(district)return false;for(const c of COVER)if(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)return c;return null;}
function underTrees(x,z){if(district)return false;for(const t of parkTrees)if((t.x-x)*(t.x-x)+(t.z-z)*(t.z-z)<16)return true;return false;}
function pop(text){const el=document.createElement('div');el.className='pop';el.textContent=text;$('pops').appendChild(el);setTimeout(()=>el.remove(),1400);}
// trick money goes into the loot bag while you carry a bandit (lost if busted), straight to your cash otherwise
function bonus(amt,label){
  if(trip===4&&!onFoot&&label.includes(score%2?'DRIFT':'BIG AIR')&&++score===4)finishTrip(true);
  if(clock-comboT<6)comboN=Math.min(5,comboN+1);else comboN=1;comboT=clock;amt=Math.round(amt*comboN);if(comboN>1)label+=' ×'+comboN;
  if(/DRIFT/.test(label))runS.drift++;else if(/NEAR MISS|CLOSE CALL/.test(label))runS.near++;else if(/BIG AIR/.test(label))runS.air++;runS.bonus+=amt;
  addXP(amt*.4);if(job&&job.picked)job.bonus=(job.bonus||0)+amt;else{save.cash+=amt;persist();}pop(label+' +$'+amt);tone(1046,.1,'triangle',.06);tone(1318,.12,'triangle',.05,.06);}
function honk(){if(hornSound())return;if(CARS[save.sel].kind==='icecream'){jingle([0,4,7,4,0,4,7,12],'triangle',.08,.13);return;}tone(392,.22,'square',.06);tone(494,.22,'square',.05);}
function honkTraffic(t){const f=t.kind==='bus'?220:t.kind==='icecream'?660:330;tone(f,.16,'square',.035);tone(f*1.26,.16,'square',.03,.2);}
function crush(o){o.squash=5;if(o.type==='traffic')o.stun=Math.max(o.stun,5);else{o.spin=Math.max(o.spin||0,3);o.parked=false;}
  if(o.type==='cop')wreck(o);burst(o.x,1,o.z,30,[0xffd35a,0xff8a3a,0xffffff,0x9be3b0],7,6,14,.7);crashSnd(.5);shake=Math.max(shake,.4);bonus(o.type==='cop'?40:20,'🦶 SQUASH');}
// dents: as the car gets hurt, a few panels bend
function dentLevel(){const f=player.health/player.spec.hp;return f<.25?3:f<.5?2:f<.75?1:0;}
function dentCheck(){const P=player,lv=dentLevel();if(lv<=(P.dent||0))return;P.dent=lv;const parts=P.mesh.userData.body.children.filter(o=>o.isMesh);
  for(let k=0;k<3;k++){const m=parts[Math.floor(Math.random()*parts.length)];if(!m)break;m.rotation.x+=rnd(-.14,.14);m.rotation.z+=rnd(-.14,.14);m.position.y-=rnd(0,.08);}
  burst(P.x,1.2,P.z,14,[0xffd35a,0xffffff],4,3,12,.5);}
function rebuildMesh(){const P=player,pc=carCols(save.sel);scene.remove(P.mesh);P.mesh=makeCar(CARS[save.sel].kind,pc.cozy,pc.space,{own:true});applyMods(P.mesh,save.sel);P.dent=dentLevel();}
// roadblocks: two parked police cars and a barrier across a crossing ahead of you (3★+)
const blocks=[];
function nodeAhead(dmin,dmax){
 if(district){const k=aheadNode(player.x,player.z,Math.sin(player.h)*10,Math.cos(player.h)*10,dmin,dmax);return k==null?null:[GN[k].x/BL,GN[k].z/BL]}
 const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h);let best=null,bs=-1e9;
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
  if(district){if(insideSolid(x,z)||district.isWater(z))return false;half=6}
  else if(alongX){const j=Math.round(z/BL);if(Math.abs(z-j*BL)>rh(j)+2)return false;z=j*BL;const i=Math.round(x/BL);if(Math.abs(x-i*BL)<rh(i)+4)return false;half=rh(j);}
  else{const i=Math.round(x/BL);if(Math.abs(x-i*BL)>rh(i)+2)return false;x=i*BL;const j=Math.round(z/BL);if(Math.abs(z-j*BL)<rh(j)+4)return false;half=rh(i);}
  if(!district&&(x<-5||x>WORLD+5||z<-5||z>WORLD+5))return false;const len=half*2-1;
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
function placePickup(p){
 if(district){
  const e=district.edges[Math.floor(Math.random()*district.edges.length)],u=rnd(.18,.82);
  p.x=e.a.x+u*e.dx*e.len;p.z=e.a.z+u*e.dz*e.len;
  p.g.position.set(p.x,.95,p.z);p.g.visible=true;p.t=0;return
 }
 for(let k=0;k<30;k++){let x,z;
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
function collect(p){p.g.visible=false;p.t=p.kind==='wrench'?10+Math.random()*6:22+Math.random()*10;const P=player;
  burst(p.x,1,p.z,20,p.kind==='cash'?[0xffd23a,0xffffff]:p.kind==='nitro'?[0x22e4ff,0xffffff]:[0xff8a3a,0xffffff],5,4,10,.6);
  if(p.kind==='cash')bonus(20+Math.floor(Math.random()*5)*10,'💰 CASH');
  else if(p.kind==='nitro'){P.nitro=P.spec.nitroCap;pop('⚡ NITRO FULL');tone(990,.15,'sine',.07);}
  else if(onFoot&&wreckCar&&wreckCar.broken){footWrenches=Math.min(WRENCH_NEED,footWrenches+1);pop(`🔧 WRENCH ${footWrenches}/${WRENCH_NEED}`);jingle([0,7],'triangle',.08);if(footWrenches===WRENCH_NEED)msg('🔧 Got the wrenches! Walk back to your car and press E to fix it',2.4);}
  else{P.fuel=100;P.health=Math.min(P.spec.hp,P.health+P.spec.hp*.6);const was=P.popped;P.popped=false;rebuildMesh();pop(was?'🔧 TYRES FIXED':'🔧 REPAIRED');jingle([0,7],'triangle',.08);}}
// 2026-12-06 Barbara: "make the paint make the police man not recognize you for 20 minutes" — a real-clock disguise, saved,
// broken only by crashing into a police car or picking up a bandit right in front of one. Solo game only (online rounds ignore it).
const DISGUISE_MS=20*60*1000;
function disguised(){if(net)return 0;const t=save.disguise||0;return t>Date.now()?(t-Date.now())/1000:0;}
function blowDisguise(why){if(!(save.disguise>0))return;save.disguise=0;persist();msg(why,2.4);tone(220,.3,'square',.06);}
// the paint shop: a new colour and the police lose track of you (costs cash; only when nobody is watching)
function finishPaint(){const cur=save.paint[save.sel];let i;do{i=Math.floor(Math.random()*PAINTS.length);}while(i===cur);save.paint[save.sel]=i;persist();rebuildMesh();
  save.disguise=Date.now()+DISGUISE_MS;persist();if(job&&job.picked)heat=1;else{angry=false;heat=0;}
  timeSinceSeen=99;evaded=true;lastSeen={x:-999,z:-999};for(const c of cops)if(!c.parked){c.mode='wander';c.wp=null;}for(const b of [...blocks])removeBlock(b);
  burst(player.x,1.5,player.z,60,[0xff6fd0,0x6bd5ff,0xffd36b,0x9be3b0],6,5,8,1);
  msg(`🎨 Fresh ${PAINTS[i].n} paint! The police won't recognise you for 20 minutes`,3);jingle([0,4,7,11,12],'triangle',.09,.08);}
function clearChase(){for(const b of [...blocks])removeBlock(b);for(const sp of [...spikes])removeSpike(sp);removeHeli();evaded=false;driftT=0;airT=0;}

// ================= 2026-12-03 round: gadgets, day & night, rain, new jobs, gold stars, rank, achievements =================
// ---- rank & XP ----
const RANKS=['Rookie','Getaway Kid','Wheelman','Road Runner','Night Rider','Street Legend','Ghost Driver','Siren Slayer','Kingpin','Living Legend'];
function xpNeed(L){return 100*(L-1)*L;}                 // total XP needed to reach level L
function levelOf(xp){let L=1;while(xp>=xpNeed(L+1))L++;return L;}
function rankName(L){return L<=RANKS.length?RANKS[L-1]:RANKS[RANKS.length-1]+' '+(L-RANKS.length+1);}
const ST=()=>save.stats;
function stat(k,v,max){const s=ST();if(max)s[k]=Math.max(s[k]||0,v);else s[k]=(s[k]||0)+(v==null?1:v);
  const D=dailyNow();if(max)D.m[k]=Math.max(D.m[k]||0,v);else D.c[k]=(D.c[k]||0)+(v==null?1:v);}
function addXP(n){n=Math.round(n);if(!(n>0))return;const before=levelOf(save.xp);save.xp+=n;const after=levelOf(save.xp);persist();if(after>before)levelUp(after);}
function levelUp(L){const un=[...Object.values(GADGETS).filter(g=>g.rank===L).map(g=>g.ic+' '+g.n),...Object.values(CARS).filter(c=>c.rank===L).map(c=>'🚗 '+c.name)];
  toast('🎖️',`Rank up! Level ${L} — ${rankName(L)}`,un.length?'New in the garage: '+un.join(', '):'');jingle([0,4,7,12,16],'square',.08,.08);
  if(player)burst(player.x,2,player.z,50,[0xffd23a,0xffffff,0x6bd5ff],7,8,12,1.2);checkAch();}
// ---- toasts (achievements and rank-ups) ----
function toast(ic,title,sub,ms){const el=document.createElement('div');el.className='toast panel';if(ms)el.style.animationDuration=(ms/1000)+'s';el.innerHTML=`<b>${ic}</b><div><div class="tt"></div><small></small></div>`;
  el.querySelector('.tt').textContent=title;el.querySelector('small').textContent=sub||'';$('toasts').appendChild(el);setTimeout(()=>el.remove(),ms||4200);}
// ---- achievements ----
const ACH=[
  {id:'first',ic:'🦹',n:'First Ride',d:'Deliver your first bandit',ok:s=>save.jobs>=1},
  {id:'jobs10',ic:'💼',n:'Regular',d:'Deliver 10 bandits',ok:s=>save.jobs>=10},
  {id:'heist',ic:'💎',n:'Big Score',d:'Finish an armoured-truck heist',ok:s=>(s.heists|0)>=1},
  {id:'wanted',ic:'⭐',n:'Most Wanted',d:'Reach 5 police stars',ok:s=>(s.maxStars|0)>=5},
  {id:'sky',ic:'🛫',n:'Sky High',d:'Jump 30 m in one go',ok:s=>(s.longestJump|0)>=30},
  {id:'drift',ic:'🌀',n:'Sideways',d:'Hold a drift for 3 seconds',ok:s=>(s.bestDrift||0)>=3},
  {id:'wreckCar',ic:'💥',n:'Pile-up',d:'Wreck 10 police cars',ok:s=>(s.wrecked|0)>=10},
  {id:'stars5',ic:'🌟',n:'Stargazer',d:'Find 5 gold stars',ok:s=>save.found.length>=5},
  {id:'stars20',ic:'👑',n:'All That Glitters',d:'Find all 20 gold stars',ok:s=>save.found.length>=20},
  {id:'gadgets',ic:'🧰',n:'Gadgeteer',d:'Use every gadget at least once',ok:s=>Object.keys(GADGETS).every(k=>save.used[k])},
  {id:'rings',ic:'⭕',n:'Ring Master',d:'Finish a checkpoint getaway',ok:s=>(s.rings|0)>=1},
  {id:'stunt',ic:'🎬',n:'Stunt Double',d:'Finish a stunt job',ok:s=>(s.stunts|0)>=1},
  {id:'vip',ic:'🎩',n:'VIP Service',d:'Deliver a VIP bandit',ok:s=>(s.vips|0)>=1},
  {id:'night',ic:'🌙',n:'Night Owl',d:'Deliver a bandit at night',ok:s=>(s.nightJobs|0)>=1},
  {id:'rain',ic:'🌧️',n:'Wet Wheels',d:'Lose the police in the rain',ok:s=>(s.rainEscapes|0)>=1},
  {id:'rank5',ic:'🎖️',n:'Street Legend',d:'Reach rank 6',ok:s=>levelOf(save.xp)>=6},
  {id:'race',ic:'🏁',n:'Checkered Flag',d:'Win a street race',ok:s=>(s.racesWon|0)>=1},
  {id:'boss',ic:'👮',n:'Boss Fight',d:'Out-drive a boss police car',ok:s=>(s.bossBeat|0)>=1},
  {id:'rival',ic:'🥷',n:'Not Today',d:'Get your loot back from the Grabber Gang',ok:s=>(s.rivalBeat|0)>=1},
  {id:'train',ic:'🚂',n:'Level Crossing Hero',d:'Beat a train across a crossing',ok:s=>(s.trainBeat|0)>=1},
  {id:'snow',ic:'❄️',n:'Snow Day',d:'Deliver a bandit in the snow',ok:s=>(s.snowJobs|0)>=1},
];
function checkAch(){checkDaily();let any=false;for(const a of ACH){if(save.ach[a.id])continue;if(a.ok(ST())){save.ach[a.id]=Date.now();any=true;toast('🏆','Achievement: '+a.n,a.d);tone(1318,.15,'triangle',.08);tone(1760,.25,'triangle',.07,.12);}}
  if(any)persist();}
function wreck(c){if(c.wrT&&clock-c.wrT<4)return;c.wrT=clock;runS.wrecked++;stat('wrecked');addXP(15);}
function spinCop(c,t){if(c.ctype==='bike'){fallBike(c);return;}if(c.ctype==='boss')t=Math.min(t,.7);c.spin=Math.max(c.spin||0,t);wreck(c);}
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
function useGadget(k){const G=GADGETS[k];if(!G||state!=='play'||!save.gad[k]||gcd[k]>0||paintBusy>0)return false;gcd[k]=G.cd;
  stat('gadgets');if(!save.used[k]){save.used[k]=1;persist();}gadgetFx(k);renderGadgetBar();return true;}
function gadgetFx(k){const P=player,fx=Math.sin(P.h),fz=Math.cos(P.h);
  if(k==='oil'){const x=P.x-fx*5,z=P.z-fz*5;const m=new THREE.Mesh(slickGeo,slickMat);m.position.set(x,.06,z);m.receiveShadow=true;scene.add(m);slicks.push({m,x,z,r:4.2,t:18,hit:new Set()});
    tone(140,.35,'sine',.09);burst(x,.3,z,18,[0x1a1a22,0x3a3a50,0x6a5a9a],4,2,12,.5);pop('🛢️ OIL SLICK');}
  else if(k==='smoke'){const x=P.x-fx*7,z=P.z-fz*7,g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:THEME==='cozy'?0xe8e4ee:0x6a5aa8,emissive:THEME==='cozy'?0x000000:0x2a1a5a,roughness:1,transparent:true,opacity:.92,depthWrite:false});
    for(let n=0;n<14;n++){const s=new THREE.Mesh(puffGeo,mat);const a=Math.random()*6.28,r=Math.random();s.position.set(Math.cos(a)*r*7,1.5+Math.random()*4,Math.sin(a)*r*7);s.userData.s=rnd(2.6,4.2);g.add(s);}
    g.position.set(x,0,z);g.scale.setScalar(.2);scene.add(g);smokes.push({g,mat,x,z,r:2,t:10});tone(220,.6,'sawtooth',.03);pop('💨 SMOKE SCREEN');}
  else if(k==='spike'){const x=P.x-fx*6,z=P.z-fz*6,len=9;const m=new THREE.Mesh(boxG(len,.12,1.3),spikeMat);m.position.set(x,.08,z);m.rotation.y=P.h;scene.add(m);
    mySpikes.push({m,x,z,ax:Math.cos(P.h),az:-Math.sin(P.h),len,t:22,hits:0});tone(880,.1,'square',.05);tone(660,.1,'square',.05,.1);pop('📌 SPIKES DROPPED');}
  else if(k==='emp'){const ring=new THREE.Mesh(empGeo,new THREE.MeshBasicMaterial({color:0x4fb8ff,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));ring.position.set(P.x,1,P.z);scene.add(ring);empRings.push({m:ring,t:0});
    let n=0;for(const c of cops){if(Math.hypot(c.x-P.x,c.z-P.z)<50){c.stall=3;n++;}}if(heli&&Math.hypot(heli.sx-P.x,heli.sz-P.z)<80)heli.stall=3;bustT=0;
    tone(1200,.5,'sine',.08);tone(300,.6,'square',.04);shake=Math.max(shake,.25);burst(P.x,1.5,P.z,60,[0x4fb8ff,0xffffff,0x9be3ff],14,3,2,.6);pop(n?`🔵 EMP — ${n} STALLED`:'🔵 EMP');}}
function segDist(px,pz,ax,az,bx,bz){const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;const t=clamp(((px-ax)*vx+(pz-az)*vz)/l2,0,1);return Math.hypot(ax+vx*t-px,az+vz*t-pz);}
function smokeBlocks(ax,az,bx,bz){for(const s of smokes)if(s.r>3&&segDist(s.x,s.z,ax,az,bx,bz)<s.r*.85)return true;return false;}
function updateGadgets(dt){for(const k of GKEYS)if(gcd[k]>0)gcd[k]=Math.max(0,gcd[k]-dt);
  for(const s of [...slicks]){s.t-=dt;if(s.t<=0){scene.remove(s.m);slicks.splice(slicks.indexOf(s),1);continue;}
    for(const c of cops){if(s.hit.has(c)||c.parked||c.y>.8)continue;if(Math.hypot(c.x-s.x,c.z-s.z)<s.r+.5&&Math.hypot(c.vx,c.vz)>6){s.hit.add(c);spinCop(c,2.4);c.vx*=1.1;c.vz*=1.1;burst(c.x,.4,c.z,10,[0x1a1a22,0x6a5a9a],4,2,12,.4);}}
    for(const t of traffic)if(Math.hypot(t.x-s.x,t.z-s.z)<s.r&&!(t.stun>0))t.stun=1.5;
    if(s.t<2)s.m.scale.setScalar(s.t/2);}
  for(const s of [...smokes]){s.t-=dt;s.r=Math.min(s.max||12,s.r+dt*(s.max?14:10));s.g.scale.setScalar(s.r/9);for(const p of s.g.children){p.scale.setScalar(p.userData.s*(1+Math.sin(clock*1.5+p.position.x)*.08));p.position.y+=dt*.15;}
    s.mat.opacity=Math.min(.92,s.t/2.5*.92);if(s.t<=0){scene.remove(s.g);s.mat.dispose();smokes.splice(smokes.indexOf(s),1);}}
  for(const sp of [...mySpikes]){sp.t-=dt;let gone=sp.t<=0;
    for(const c of cops){if(c.flat>0||c.parked||c.y>.7)continue;const dx=c.x-sp.x,dz=c.z-sp.z,al=dx*sp.ax+dz*sp.az,ac=Math.abs(-dx*sp.az+dz*sp.ax);
      if(Math.abs(al)<sp.len/2+.5&&ac<1.6){c.flat=12;spinCop(c,1.4);sp.hits++;burst(c.x,.4,c.z,16,[0x2a2a2a,0xffd23a],5,3,12,.4);crashSnd(.25);if(sp.hits>=3)gone=true;}}
    if(gone){scene.remove(sp.m);mySpikes.splice(mySpikes.indexOf(sp),1);}}
  for(const r of [...empRings]){r.t+=dt;const k=r.t/.7;r.m.scale.setScalar(1+k*50);r.m.material.opacity=Math.max(0,.9*(1-k));r.m.position.set(player.x,1,player.z);if(k>=1){scene.remove(r.m);r.m.material.dispose();empRings.splice(empRings.indexOf(r),1);}}}
function clearGadgets(){for(const s of slicks)scene.remove(s.m);for(const s of smokes){scene.remove(s.g);s.mat.dispose();}for(const s of mySpikes)scene.remove(s.m);slicks.length=smokes.length=mySpikes.length=0;}
function gIcon(k,c){return `<img class="${c||'gi'}" src="art/gad_${k}.webp" alt="${GADGETS[k].ic}" onerror="this.outerHTML=this.alt">`;}
function renderGadgetBar(){const own=GKEYS.filter(k=>save.gad[k]);const bar=$('gadgets');bar.style.display=own.length?'flex':'none';
  if(bar.dataset.own!==own.join()){bar.dataset.own=own.join();bar.innerHTML=own.map(k=>`<button class="gd" data-k="${k}" title="${GADGETS[k].n} (${GADGETS[k].key})"><span>${gIcon(k)}</span><kbd>${GADGETS[k].key}</kbd><i></i><em></em></button>`).join('');
    [...bar.querySelectorAll('.gd')].forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();useGadget(b.dataset.k);}));}}
function drawGadgetBar(){for(const b of $('gadgets').children){const k=b.dataset.k,f=gcd[k]/GADGETS[k].cd;b.querySelector('i').style.height=Math.round(f*100)+'%';b.querySelector('em').textContent=gcd[k]>0?Math.ceil(gcd[k]):'';b.classList.toggle('rdy',!(gcd[k]>0));}}

// ---- day, night and rain ----
const DAY_LEN=300;let dayT=.55,night=0,dusk=0,rain=1,rainWant=1,rainT=92,dayApplyT=0;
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
function applyDay(){const cz=THEME==='cozy',[n,d]=dayPhase(),r=rain;const crossed=(night<.5)!==(n<.5);night=n;dusk=d;if(crossed&&mapBase)buildMapBase();
  const sk=(i)=>{let c=mixHex(SKY.day[THEME][i],SKY.dusk[THEME][i],d*(1-n*.6));c=mixHex(c,SKY.night[THEME][i],n);c=mixHex(c,SKY.rain[THEME][i],r*(1-n*.83)*.85);return mixHex(c,cz?(n>.5?0x3a4058:0xd4d8e0):0x1e1a34,Math.max(fogW*.85,snow*.5)*(1-n*.4));};
  paintSky(sk(0),sk(1),sk(2));
  hemi.color.setHex(mixHex(mixHex(cz?0xfff4e0:0x5a66ff,0xffc9a0,d),cz?0x5a6aa8:0x3a3aa0,n));hemi.groundColor.setHex(mixHex(cz?0xb9d7a0:0x150828,0x1a2240,n));
  hemi.intensity=(cz?0.85:1.0)*Math.PI*(1-.6*n)*(1-.3*r);
  sun.color.setHex(mixHex(mixHex(cz?0xfff1d6:0x9aa8ff,0xffa060,d),0x8aa0ff,n));sun.intensity=(cz?1.15:.6)*Math.PI*(1-.78*n)*(1-.55*r);
  scene.fog.color.setHex(mixHex(mixHex(mixHex(cz?0xd6eeff:0x120a2e,cz?0xffc8a8:0x3a1440,d*(1-n)),cz?0x141c3c:0x05030f,n),cz?0x384978:0x14102a,r*(1-n*.5)));
  scene.fog.near=(cz?260:180)*(1-.35*r);scene.fog.far=(cz?800:660)*(1-.35*r);
  renderer.toneMappingExposure=1.05-.1*n;
  stars.visible=(!cz||n>.35)&&r<.4;planet.visible=!cz;clouds.visible=cz&&n<.7;cloudMat.color.setHex(mixHex(mixHex(0xffffff,0x8a909c,r),0x3a4268,n));
  lampMat.emissiveIntensity=cz?.2+2.4*n:2+1.2*n;
  for(const m of [walkMat,roadMat,hwyMat,crossMat,plazaMat]){
    const base=themedBase(m);if(typeof base==='number')m.color.setHex(base).multiplyScalar(1-n*.63);
  }
  for(const m of bldMats){if(cz){m.emissive.setHex([0x55cbff,0xffad68,0xff478b,0x827aff][bldMats.indexOf(m)%4]).multiplyScalar(n*1.45);}else m.emissiveIntensity=1.1+.6*n;}
  for(const m of towerMats){if(cz){m.emissive.setHex(0x78abff);m.emissiveIntensity=.44*n;}else m.emissiveIntensity=.7+.35*n;}
  for(const m of cityWalls){
    m.emissive.setHex(cz?0xffffff:0x93caff);
    m.emissiveIntensity=(cz?.035:.29)+n*.89;
  }
  shopWall.emissiveIntensity=(cz?.22:.64)+n*.99;
  for(const m of skyBands)m.emissiveIntensity=.28+n*2;
  HL.emissiveIntensity=.8+2.8*n;poolMat.opacity=.55*n;pools.visible=n>.03;hconeMat.opacity=.4*n;hconeMat.visible=n>.03;
  for(const m of [roadMat,hwyMat,crossMat,plazaMat])m.roughness=.95-.6*r;for(const m of [roadMat,hwyMat])m.metalness=.25*r;
  rainMat.color.setHex(cz?0xb8c8e8:0x22e4ff);rainMat.opacity=.55*r;rainLines.visible=r>.02;applyWeather();}
function updateDay(dt){if(state!=='title'){dayT=(dayT+dt/DAY_LEN)%1;rainT-=dt;}{const w=TEXS['water.jpg'];if(w){w.offset.x=(w.offset.x+dt*.018)%1;w.offset.y=(w.offset.y+dt*.007)%1;}}
  if(rainT<=0){if(rainWant||fogWant||snowWant){rainWant=fogWant=snowWant=0;rainT=rnd(90,160);}else if(Math.random()<.45){const w=Math.random();rainT=rnd(45,80);
      if(w<.5){rainWant=1;if(state==='play')msg('🌧️ It\'s starting to rain — the roads are slippery',2);}else if(w<.75){fogWant=1;if(state==='play')msg('🌫️ Thick fog rolling in — the police can\'t see far',2);}else{snowWant=1;if(state==='play')msg('❄️ It\'s snowing! Roads are very slippery',2);}}else rainT=rnd(60,100);}
  rain+=(rainWant-rain)*Math.min(1,dt/5);fogW+=(fogWant-fogW)*Math.min(1,dt/5);snow+=(snowWant-snow)*Math.min(1,dt/6);
  dayApplyT-=dt;if(dayApplyT<=0){dayApplyT=.25;applyDay();}
  if(rainLines.visible){const sn=snow>rain,cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,fall=(sn?6:42)*dt,sl=sn?.22:1.3,dr=sn?Math.sin(clock*.7)*2*dt:0;
    for(let i=0;i<RN;i++){const o=i*6;let x=rainPos[o],y=rainPos[o+1]-fall,z=rainPos[o+2];
      const yb=Math.max(-.5,cy-22);if(y<yb||y>yb+40){y=yb+((y-yb)%40+40)%40;if(y<yb+1)y+=39;}x=cx-60+((x-cx+60)%120+120)%120;z=cz-60+((z-cz+60)%120+120)%120;
      x+=dr*(1+(i%3));rainPos[o]=x;rainPos[o+1]=y;rainPos[o+2]=z;rainPos[o+3]=x+(sn?.12:.15);rainPos[o+4]=y+sl;rainPos[o+5]=z;}
    rainGeo.attributes.position.needsUpdate=true;
    if(player&&Math.random()<rain*.8&&!sn)burst(player.x+rnd(-14,14),.1,player.z+rnd(-14,14),2,THEME==='cozy'?[0xd8e4ff,0xffffff]:[0x22e4ff,0x9be3ff],1.2,1.5,10,.3);}}

// ---- gold stars hidden around town ----
const starShape=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.45:1.1;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)s.lineTo(x,y);else s.moveTo(x,y);}s.closePath();return s;})();
const starGeo=new THREE.ExtrudeGeometry(starShape,{depth:.3,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1});starGeo.center();
const starMat=new THREE.MeshStandardMaterial({color:0xffd23a,emissive:0xffa000,emissiveIntensity:.8,metalness:.4,roughness:.3});
const GOLD=[];
{const add=(x,z,y,where)=>{if(GOLD.length<20)GOLD.push({x,z,y,where});};
 for(const r of ramps.filter(r=>r.tag==='plaza').slice(0,6))add(r.x+r.dx*(r.len/2+6),r.z+r.dz*(r.len/2+6),r.h+1.2,'air');
 const al=alleys.length,step=Math.max(1,Math.floor(al/5));for(let k=0;k<5&&k*step<al;k++){const a=alleys[k*step];add(a.x,a.z,1.3,'alley');}
 {const cap={roof:2,pond:2,yard:1,lot:2,dock:1,tunnel:1,barn:1},got={};for(const y of [...yards.filter(q=>q.t==='roof'),...yards.filter(q=>q.t!=='roof')]){if((got[y.t]|0)>=(cap[y.t]|0))continue;got[y.t]=(got[y.t]|0)+1;add(y.x,y.z,y.y||1.3,y.t);}}
 add(WORLD,LOOP0+0,1.3,'corner');add(LOOP0,LOOP1,1.3,'corner');add((BAY.x0+BAY.x1)/2,WORLD/2,1.3,'bridge');add(LOOP1,LOOP0,1.3,'corner');
 for(let k=0;GOLD.length<20&&k<curbSpots.length;k+=37){const q=curbSpots[k];add(q.x,q.z,1.3,'curb');}
 GOLD.forEach((s,i)=>{s.i=i;s.m=new THREE.Mesh(starGeo,starMat);s.m.position.set(s.x,s.y,s.z);s.m.visible=!save.found.includes(i);scene.add(s.m);});}
function collectStar(s){if(save.found.includes(s.i))return;save.found.push(s.i);stat('starsFound');s.m.visible=false;persist();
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
  if(district){
    const seen=new Set();let p=district.nodes[gNearest(P.x,P.z)];pts.length=0;
    for(let i=0;i<5;i++){
     seen.add(p);const opts=p.links.filter(n=>!seen.has(n));p=opts[Math.floor(Math.random()*opts.length)]||p.links[0];pts.push([p.x/BL,p.z/BL])
    }
  }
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
const boardMats=adMats;   // the same made-up adverts as the rooftop billboards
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
function jobTarget(){if(!race&&route)return route;if(!race&&!job&&!onFoot&&flashEvent)return flashEvent;if(borrowed&&!(wreckCar&&!wreckCar.broken)){const g=nearestGarage();return{x:g.x,z:g.z,high:true};}if(onFoot&&wreckCar){if(!wreckCar.broken&&!job)return{x:wreckCar.x,z:wreckCar.z,high:true};if(wreckCar.broken){if(footWrenches>=WRENCH_NEED)return{x:wreckCar.x,z:wreckCar.z,high:true};if(!job){const g=nearestGarage();return{x:g.x,z:g.z,high:true};}}}if(race){const c=race.cps[race.idx];return c?{x:c.x,z:c.z,high:true}:null;}if(!job||job.survive)return null;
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
  const rows=[['🦹 Bandits delivered',save.jobs],['💰 Cash earned',s.earned?'$'+s.earned.toLocaleString():'—'],['⏱️ Fastest delivery',tm(s.fastest)],['🚨 Longest chase survived',tm(s.longestChase)],
    ['📏 Longest jump',s.longestJump?s.longestJump+' m':'—'],['🌀 Longest drift',s.bestDrift?s.bestDrift.toFixed(1)+' s':'—'],['💥 Police cars wrecked',f(s.wrecked)],['😎 Times you lost them',f(s.escapes)],
    ['⭐ Most stars',f(s.maxStars)],['💨 Near misses',f(s.nearMiss)],['🧰 Gadgets used',f(s.gadgets)],['💎 Heists',f(s.heists)]];
  $('pStats').innerHTML=rows.map(([k,v])=>`<div><span>${k}</span><b>${v==null?0:v}</b></div>`).join('');
  $('pAch').innerHTML=ACH.map(a=>`<div class="ach ${save.ach[a.id]?'got':''}"><b>${save.ach[a.id]?a.ic:'🔒'}</b><div><div>${a.n}</div><small>${a.d}</small></div></div>`).join('');
  {const D=dailyNow();$('pDaily').innerHTML=D.ids.map(id=>{const q=DAILY.find(x=>x.id===id);if(!q)return '';const v=Math.min(q.need,dailyVal(D,q)),done=D.done[id];
     return `<div class="ach ${done?'got':''}"><b>${done?'✅':'📅'}</b><div style="flex:1"><div>${q.t}</div><small>${done?'Done! +$'+q.cash:Math.round(v)+' / '+q.need+' · reward $'+q.cash}</small><div class="bar" style="margin:3px 0 0;height:5px"><i style="width:${Math.round(v/q.need*100)}%;background:var(--good)"></i></div></div></div>`;}).join('');}
  $('pAchN').textContent=`${ACH.filter(a=>save.ach[a.id]).length} / ${ACH.length}`;}

// ================= 2026-12-03 round 3: smarter police routes, train + drawbridge, races, rivals, tow truck + boss, custom parts, radio, daily challenges, fog + snow =================
// ---- road graph: town crossings + countryside loop, so police follow roads instead of beelining across the desert ----
const GN=[];const gid=(i,j)=>i*(N+1)+j;
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++)GN.push({x:i*BL,z:j*BL,nb:[]});
function glink(a,b,tag){const d=Math.hypot(GN[a].x-GN[b].x,GN[a].z-GN[b].z);GN[a].nb.push({n:b,d,tag});GN[b].nb.push({n:a,d,tag});}
for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){if(i<N)glink(gid(i,j),gid(i+1,j));if(j<N)glink(gid(i,j),gid(i,j+1));}
const LOOPN={};{const st=(LOOP1-LOOP0)/8,key=(x,z)=>Math.round(x)+','+Math.round(z),node=(x,z)=>{const k=key(x,z);if(LOOPN[k]==null){GN.push({x,z,nb:[]});LOOPN[k]=GN.length-1;}return LOOPN[k];};
  for(let k=0;k<8;k++){const a=LOOP0+k*st,b=a+st;glink(node(a,LOOP0),node(b,LOOP0));glink(node(a,LOOP1),node(b,LOOP1));glink(node(LOOP0,a),node(LOOP0,b));glink(node(LOOP1,a),node(LOOP1,b));}
  const mid=WORLD/2;glink(node(mid,LOOP0),gid(N/2,0));glink(node(mid,LOOP1),gid(N/2,N));glink(node(LOOP0,mid),gid(0,N/2));glink(node(LOOP1,mid),gid(N,N/2),'db');}
let dbBlocked=false;const gCache=new Map();
function gNearest(x,z){let b=0,bd=1e18;for(let k=0;k<GN.length;k++){const dx=GN[k].x-x,dz=GN[k].z-z,d=dx*dx+dz*dz;if(d<bd){bd=d;b=k;}}return b;}
function gField(t){let f=gCache.get(t);if(f)return f;f=new Float64Array(GN.length).fill(1e18);const done=new Uint8Array(GN.length);f[t]=0;
  for(;;){let u=-1,bd=1e18;for(let k=0;k<GN.length;k++)if(!done[k]&&f[k]<bd){bd=f[k];u=k;}if(u<0)break;done[u]=1;
    for(const e of GN[u].nb){if(e.tag==='db'&&dbBlocked)continue;const v=f[u]+e.d;if(v<f[e.n])f[e.n]=v;}}gCache.set(t,f);return f;}
function gNext(from,to){const f=gField(to);let best=null,bd=1e18;for(const e of GN[from].nb){if(e.tag==='db'&&dbBlocked)continue;const v=e.d+f[e.n];if(v<bd){bd=v;best=e.n;}}return best;}
function bayCross(ax,az,bx,bz){if(district)return false;const sd=x=>x<BAY.x0?0:x>BAY.x1?2:1,a=sd(ax),b=sd(bx);if(a===b)return false;return !BRIDGES.some(z=>Math.abs(az-z)<LRH&&Math.abs(bz-z)<LRH);}

// ---- custom parts (garage) ----
const MODS={spoiler:{n:'Spoiler',price:300,opts:['Off','On']},glow:{n:'Neon underglow',price:250,opts:['Off','Cyan','Pink','Green','Gold','Purple'],cols:[0,0x22e4ff,0xff4fd8,0x39ff88,0xffc020,0x9b5bff]},
  stripe:{n:'Racing stripes',price:200,opts:['Off','White','Black','Red']},rims:{n:'Rims',price:150,opts:['Standard','Gold','Black','Neon']},horn:{n:'Horn',price:100,opts:['Standard','Trumpet','Duck','Tune','Train']}};
function modsOf(id){save.mods=save.mods||{};return save.mods[id]||(save.mods[id]={spoiler:0,glow:0,stripe:0,rims:0,horn:0,bought:{}});}
const glowTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const rimMats=[null,goldMat,TM(std({roughness:.3}),{color:0x22222a,emissive:0},{color:0x0a0a12,emissive:0}),new THREE.MeshBasicMaterial({color:0x39ff88,toneMapped:false})];
const stripeMats=[null,TM(std(),{color:0xffffff,emissive:0},{color:0xffffff,emissive:0x22e4ff,emissiveIntensity:.5}),TM(std(),{color:0x22222a,emissive:0},{color:0x0a0a12,emissive:0}),TM(std(),{color:0xe0574a,emissive:0},{color:0xff2f6d,emissive:0xff2f6d,emissiveIntensity:.5})];
let glowMesh=null;
function applyMods(g,id){const M=modsOf(id),d=g.userData.dims;glowMesh=null;if(!d)return;const body=g.userData.body;
  if(M.spoiler){const w=new THREE.Mesh(boxG(d.W,.1,.7),darkMat);w.position.set(0,d.top+.75,-d.L/2+.4);body.add(w);for(const s of[-1,1]){const p=new THREE.Mesh(boxG(.1,.5,.1),darkMat);p.position.set(s*.6,d.top+.45,-d.L/2+.4);body.add(p);}}
  if(M.stripe){for(const s of[-1,1]){const st=new THREE.Mesh(boxG(.32,.03,d.L+.02),stripeMats[M.stripe]);st.position.set(s*.24,d.top+.115,0);body.add(st);}}
  if(M.rims)for(const w of g.userData.wheels){const hub=w.spin.children[1];if(hub)hub.material=rimMats[M.rims];}
  if(M.glow){const m=new THREE.Mesh(new THREE.PlaneGeometry(d.W+2.2,d.L+2.4),new THREE.MeshBasicMaterial({map:glowTex,color:MODS.glow.cols[M.glow],transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4}));
    m.rotation.x=-Math.PI/2;m.position.y=.07;g.add(m);glowMesh=m;}}
function hornSound(){const h=modsOf(save.sel).horn;
  if(h===1){jingle([0,4,7,12],'sawtooth',.06,.1);return true;}if(h===2){for(let k=0;k<2;k++){tone(700,.09,'square',.05,k*.15);tone(520,.1,'square',.04,k*.15+.05);}return true;}
  if(h===3){jingle([0,2,4,5,7,9,11,12],'triangle',.07,.09);return true;}if(h===4){tone(185,.6,'sawtooth',.05);tone(233,.6,'sawtooth',.04);tone(277,.6,'sawtooth',.03);return true;}return false;}

// ---- the train and its level crossings ----
const TRAIN={z:LOOP0-500,dir:1,wait:3,speed:24,cars:[],len:0,hornT:0};
const CROSS=[LOOP0,WORLD/2,LOOP1].map(z=>({z,closed:false,ang:0,arms:[],lamps:[],belT:0,beat:false}));
{const rail=TM(std({metalness:.6,roughness:.4}),{color:0x8a8a9a,emissive:0},{color:0x9aa8ff,emissive:0x22e4ff,emissiveIntensity:.5});
 const sleeper=TM(std(),{color:0x8a6a4a,emissive:0},{color:0x2a1a3a,emissive:0});const bed=TM(std({roughness:1}),{color:0xb8a890,emissive:0},{color:0x1a1630,emissive:0});
 const z0=LOOP0-700,z1=LOOP1+700;for(let z=z0;z<z1;z+=128){const len=Math.min(128,z1-z);
   addStatic(boxG(5,.1,len),bed,RAIL_X,-.08,z+len/2,0,false);for(const s of[-1,1])addStatic(boxG(.18,.22,len),rail,RAIL_X+s*.75,.11,z+len/2,0,false);
   for(let k=0;k<len;k+=2.5)addStatic(boxG(2.6,.1,.4),sleeper,RAIL_X,.03,z+k,0,false);}
 mapBits.push({t:'rail',x0:RAIL_X-2,z0:z0,x1:RAIL_X+2,z1:z1});
 const armMat=propMats.barrier,postMat=poleMat,lampOn=new THREE.MeshBasicMaterial({color:0xff3344,toneMapped:false});
 for(const c of CROSS){for(const s of[-1,1]){const x=RAIL_X+s*7;const pz=c.z+s*(LRH+1);
     addStatic(boxG(.4,1.6,.4),postMat,x,.8,pz,0);addStatic(boxG(.2,2.8,.2),postMat,x+s*1.2,1.4,pz,0);
     const g=new THREE.Group();g.position.set(x,1.3,pz);const a=new THREE.Mesh(boxG(.3,.3,LRH*2),armMat);a.position.z=-s*LRH;g.add(a);scene.add(g);c.arms.push({g,s});
     for(const k of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),lampOn);l.position.set(x+s*1.2,2.7,pz+k*.35);l.visible=false;scene.add(l);c.lamps.push(l);}}
   sign('RAILWAY',RAIL_X,4.2,c.z+LRH+4,0,'#c0392b');}
 // a cartoon train: engine + 5 wagons
 const eng=TM(std(),{color:0xe0574a,emissive:0},{color:0x3a0f2a,emissive:0xff4f6d,emissiveIntensity:.45}),wag=[[0x6ab8ff,0x22e4ff],[0xffd36b,0xffb020],[0x8fdc7a,0x39ff88],[0xb69cff,0x9b5bff],[0xff9fb2,0xff3fa4]].map(([c,s])=>TM(std(),{color:c,emissive:0},{color:new THREE.Color(s).multiplyScalar(.3).getHex(),emissive:s,emissiveIntensity:.35}));
 for(let k=0;k<6;k++){const g=new THREE.Group();const L=k?13:15;
   if(!k){const b=new THREE.Mesh(boxG(3.2,2.6,L),eng);b.position.y=2;g.add(b);const cab=new THREE.Mesh(boxG(3.2,2,4),eng);cab.position.set(0,4.2,-L/2+2.2);g.add(cab);
     const ch=new THREE.Mesh(cylG(.5,2,10),darkMat);ch.position.set(0,4,L/2-2.5);g.add(ch);const fr=new THREE.Mesh(boxG(2.6,1,.3),HL);fr.position.set(0,2.4,L/2+.05);g.add(fr);
     const hc=new THREE.Mesh(hconeGeo,hconeMat);hc.position.set(0,.1,L/2);hc.scale.set(1.2,1,1.5);g.add(hc);}
   else{const b=new THREE.Mesh(boxG(3,3,L),wag[(k-1)%5]);b.position.y=2.3;g.add(b);const r=new THREE.Mesh(boxG(3.2,.2,L+.2),darkMat);r.position.y=3.9;g.add(r);}
   for(const z of[-L/2+2,L/2-2])for(const s of[-1,1]){const w=new THREE.Mesh(cylG(.55,.3,12),tyreMat);w.rotation.z=Math.PI/2;w.position.set(s*1.4,.55,z);g.add(w);}
   g.traverse(m=>{if(m.isMesh)m.castShadow=true;});scene.add(g);TRAIN.cars.push({g,L,off:TRAIN.len+L/2});TRAIN.len+=L+1.2;}}
function trainSpan(){const f=TRAIN.z,b=TRAIN.z-TRAIN.dir*TRAIN.len;return[Math.min(f,b),Math.max(f,b)];}
function updateTrain(dt,movers){if(district)return false;const T=TRAIN;if(T.wait>0)T.wait-=dt;else{T.z+=T.dir*T.speed*dt;
    if(T.dir>0&&T.z>LOOP1+700){T.dir=-1;T.z=LOOP1+700+T.len;T.wait=rnd(8,16);}else if(T.dir<0&&T.z<LOOP0-700){T.dir=1;T.z=LOOP0-700-T.len;T.wait=rnd(8,16);}}
  const [z0,z1]=trainSpan();
  for(const c of T.cars){const z=T.z-T.dir*c.off;c.g.position.set(RAIL_X,0,z);c.g.rotation.y=T.dir>0?0:Math.PI;}
  // crossings close while the train is near
  const P=player;
  for(const c of CROSS){const near=c.z>z0-150&&c.z<z1+150&&T.wait<=0||(c.z>z0-6&&c.z<z1+6);
    if(near&&!c.closed){c.closed=true;c.beat=false;}else if(!near&&c.closed)c.closed=false;
    const want=c.closed?0:-Math.PI/2;c.ang+=clamp(want-c.ang,-dt*1.6,dt*1.6);for(const a of c.arms)a.g.rotation.x=c.ang*-a.s;
    const fl=c.closed&&Math.floor(clock*3)%2;c.lamps.forEach((l,i)=>l.visible=c.closed&&(i%2?fl:!fl));
    if(c.closed&&Math.hypot(P.x-RAIL_X,P.z-c.z)<150){c.belT-=dt;if(c.belT<=0){c.belT=.5;const d=Math.hypot(P.x-RAIL_X,P.z-c.z);tone(1320,.18,'triangle',.05*clamp(1-d/150,0,1));}}
    // dashing across right in front of the train
    if(c.closed&&!c.beat&&Math.abs(P.z-c.z)<LRH&&Math.abs(P.x-RAIL_X)<2.5){const td=Math.min(Math.abs(z0-c.z),Math.abs(z1-c.z));if(td<70&&!(c.z>z0&&c.z<z1)){c.beat=true;stat('trainBeat');bonus(120,'🚂 BEAT THE TRAIN');checkAch();}}}
  // the train shoves anything on the track out of the way
  for(const v of movers){if(v.y>4.5)continue;if(v.z<z0-v.r||v.z>z1+v.r)continue;const dx=v.x-RAIL_X;if(Math.abs(dx)>1.8+v.r)continue;
    const sg=dx>=0?1:-1;v.x=RAIL_X+sg*(1.8+v.r+.05);const moving=T.wait<=0;
    if(v.type==='traffic'){v.kx+=sg*10;v.stun=2;continue;}
    v.vx=sg*14;if(moving)v.vz+=T.dir*T.speed*.6;
    if(moving&&!(v.trainT>clock)){v.trainT=clock+1.2;crashSnd(.6);burst(v.x,1.2,v.z,40,[0xffd35a,0xff8a3a,0xffffff],8,6,14,.7);
      if(v.type==='player'){v.health-=v.spec.hp*.35*v.spec.armour;shake=.8;msg('🚂 OUCH! Watch for trains!',1.6);}else if(v.type==='cop'){spinCop(v,3);}else v.spin=2.5;}}
  // horn as it nears you
  T.hornT-=dt;const fz=T.z;if(T.wait<=0&&T.hornT<=0&&Math.hypot(P.x-RAIL_X,P.z-fz)<220){T.hornT=6;tone(196,.9,'sawtooth',.045);tone(247,.9,'sawtooth',.035);}}
// police stop at a closed crossing (you don't have to…)
function crossingBlock(c){if(district)return false;for(const x of CROSS){if(!x.closed||Math.abs(c.z-x.z)>LRH+3)continue;const dx=c.x-RAIL_X;if(Math.abs(dx)<2.6||Math.abs(dx)>11)continue;
    if(c.vx*-Math.sign(dx)>0){c.vx=0;c.x=RAIL_X+Math.sign(dx)*Math.max(Math.abs(dx),9);}}}

// ---- the drawbridge on the middle bay bridge ----
const DB={ang:0,phase:'down',t:rnd(50,80),leaves:[]};
{const deck=TM(std({roughness:.9}),{color:0xaca5bf,emissive:0},{color:0x24253c,emissive:0x22e4ff,emissiveIntensity:.08});
 for(const s of[-1,1]){const g=new THREE.Group();g.position.set(DB_X+s*DB_H,0,WORLD/2);const b=new THREE.Mesh(boxG(DB_H,.8,LRH*2),deck);b.position.set(-s*DB_H/2,-.37,0);b.receiveShadow=true;g.add(b);
   const line=new THREE.Mesh(boxG(DB_H,.02,.3),railMat);line.position.set(-s*DB_H/2,.04,0);g.add(line);
   for(const k of[-1,1]){const r=new THREE.Mesh(boxG(DB_H,1.1,.4),railMat);r.position.set(-s*DB_H/2,.55,k*(LRH-.2));g.add(r);}
   scene.add(g);DB.leaves.push({g,s});
   ramps.push({x:DB_X+s*DB_H/2,z:WORLD/2,dx:-s,dz:0,len:DB_H,wid:LRH*2,h:0,base:0,ext:DB_H/2+LRH,tag:'db'});}
 DB.lamps=[];for(const s of[-1,1])for(const k of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.5,8,6),new THREE.MeshBasicMaterial({color:0xff3344,toneMapped:false}));l.position.set(DB_X+s*22,31,WORLD/2+k*(LRH+2));l.visible=false;scene.add(l);DB.lamps.push(l);}}
function updateDB(dt){if(district)return false;const P=player;DB.t-=dt;
  if(DB.phase==='down'&&DB.t<=0){DB.phase='warn';DB.t=6;if(Math.hypot(P.x-DB_X,P.z-WORLD/2)<350)msg('⚠️ The drawbridge is about to rise!',2.2);}
  else if(DB.phase==='warn'&&DB.t<=0){DB.phase='up';DB.t=22;}
  else if(DB.phase==='up'&&DB.t<=0){DB.phase='lower';}
  const want=DB.phase==='up'?1.2:0;DB.ang+=clamp(want-DB.ang,-dt*.16,dt*.16);
  if(DB.phase==='lower'&&DB.ang<=0.001){DB.phase='down';DB.t=rnd(70,110);}
  for(const l of DB.leaves)l.g.rotation.z=l.s<0?DB.ang:-DB.ang;
  const h=DB_H*Math.sin(DB.ang);for(const r of ramps)if(r.tag==='db')r.h=h;
  const fl=Math.floor(clock*3)%2;DB.lamps.forEach((l,i)=>l.visible=DB.phase!=='down'&&(i%2?fl:!fl));
  const blk=DB.ang>.45;if(blk!==dbBlocked){dbBlocked=blk;gCache.clear();}}
// too steep to drive up: you bounce back off the raised leaves
function dbPush(c){if(district)return false;if(!dbBlocked||Math.abs(c.z-WORLD/2)>LRH||Math.abs(c.x-DB_X)>DB_H||c.y>DB_H*Math.sin(DB.ang)+1)return;const sg=c.x<DB_X?-1:1;c.x=DB_X+sg*(DB_H+c.r);c.vx=sg*Math.abs(c.vx)*.4;c.vz*=.5;if(c.type==='player'&&msgT<.5)msg('🌉 The drawbridge is up — wait, or take another bridge',1.6);}

// ---- street races, speed cameras, drift zones ----
const RACE_STARTS=[{x:BL*1,z:BL*9,n:'Harbour Sprint'},{x:BL*9,z:BL*1,n:'Factory Dash'},{x:LOOP0,z:LOOP0,n:'Desert Loop'}];
const flagTex=canvasTex(64,64,(g,w,h)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*16,y*16,16,16);}});
for(const s of RACE_STARTS){s.m=makeMarker(0xffffff);s.m.position.set(s.x+12,0,s.z+12);s.m.visible=true;s.px=s.x+12;s.pz=s.z+12;
  const f=new THREE.Mesh(new THREE.PlaneGeometry(3,2),new THREE.MeshBasicMaterial({map:flagTex,side:THREE.DoubleSide}));f.position.set(s.px+6,6,s.pz);scene.add(f);s.flag=f;
  addStatic(cylG(.12,7,6),poleMat,s.px+4.5,3.5,s.pz);}
let race=null;const others=[];
const RACER_KINDS=[['sport',0x8fd3ff,0x22e4ff,'Blue Blur'],['muscle',0xffa66b,0xff6a00,'Orange Crush'],['rally',0x9be3b0,0x39ff88,'Green Machine'],['wedge',0xd0b8ff,0xff4fd8,'Violet Vroom']];
function startRace(si){const s=RACE_STARTS[si],P=player;if(race)return;
  let cur=gNearest(s.x,s.z);const pts=[],seen=new Set([cur]);for(let n=0;n<8;n++){let nx=cur;for(let h=0;h<2;h++){const opts=GN[nx].nb.filter(e=>!seen.has(e.n)&&!(e.tag==='db'));if(!opts.length)break;nx=opts[Math.floor(Math.random()*opts.length)].n;seen.add(nx);}if(nx===cur)break;pts.push(nx);cur=nx;}
  const h=Math.atan2(GN[pts[0]].x-s.px,GN[pts[0]].z-s.pz);Object.assign(P,{x:s.px,z:s.pz,h,vx:0,vz:0});camInit=false;
  race={si,cps:pts.map(k=>{const m=new THREE.Mesh(ringGeo,ringMats[1]);m.position.set(GN[k].x,7.2,GN[k].z);scene.add(m);return{x:GN[k].x,z:GN[k].z,m};}),idx:0,count:3.5,t:0,racers:[],finished:[],done:false};
  race.cps.forEach((c,i)=>{const prev=i?race.cps[i-1]:{x:s.px,z:s.pz};c.m.rotation.y=Math.atan2(c.x-prev.x,c.z-prev.z);});race.cps[0].m.material=ringMats[0];
  const sx=Math.cos(h),sz=-Math.sin(h);const picks=[...RACER_KINDS].sort(()=>Math.random()-.5).slice(0,3);
  picks.forEach(([kind,cz,sp,name],i)=>{const o=[-4.5,4.5,-9][i],back=i===2?-6:0;const r=newVehicle({type:'racer',name,x:s.px+sx*o+Math.sin(h)*back,z:s.pz+sz*o+Math.cos(h)*back,h,mass:1.1,r:2.1,idx:0,mesh:makeCar(kind,cz,sp),
    spec:{max:clamp(P.spec.max*rnd(.9,1.03),30,58),acc:clamp(P.spec.acc*rnd(.9,1.05),18,36),grip:9,turn:2.7}});race.racers.push(r);others.push(r);});
  msg(`🏁 ${s.n}! 8 checkpoints — get ready…`,2.5);updateJobHud();}
function racePos(){const all=[{me:true,idx:race.idx,x:player.x,z:player.z},...race.racers.filter(r=>!r.fin).map(r=>({idx:r.idx,x:r.x,z:r.z}))];const fin=race.finished.length;
  const sc=o=>{const c=race.cps[Math.min(o.idx,race.cps.length-1)];return o.idx*1e5-Math.hypot(c.x-o.x,c.z-o.z);};const me=sc(all[0]);return fin+1+all.slice(1).filter(o=>sc(o)>me).length;}
function updateRace(dt){if(!race)return;const P=player,R=race;
  if(R.count>0){const before=Math.ceil(R.count);R.count-=dt;P.vx=P.vz=0;const now=Math.ceil(R.count);if(now!==before&&now>0){msg(`🏁 ${now}…`,.8);tone(660,.15,'square',.07);}
    if(R.count<=0){msg('🏁 GO GO GO!',1);tone(990,.3,'square',.08);}for(const r of R.racers){r.vx=r.vz=0;}return;}
  R.t+=dt;
  for(const r of R.racers){if(r.fin)continue;const c=R.cps[r.idx];if(Math.hypot(c.x-r.x,c.z-r.z)<11){r.idx++;r.wpN=null;if(r.idx>=R.cps.length){r.fin=true;R.finished.push(r.name);continue;}}
    if(r.spin>0){r.spin-=dt;r.h+=dt*7;stepCar(r,{gas:false,brake:true,steer:0},r.spec,dt);continue;}
    const c2=R.cps[r.idx],tg=routeTo(r,c2.x,c2.z,Math.hypot(c2.x-r.x,c2.z-r.z)<60);stepCar(r,aiDrive(r,tg[0],tg[1],dt,true),Object.assign({},r.spec,{grip:r.spec.grip*(1-.2*rain)*(1-.3*snow)}),dt);}
  if(!R.done){const c=R.cps[R.idx];if(Math.hypot(c.x-P.x,c.z-P.z)<9){scene.remove(c.m);R.idx++;tone(880+R.idx*80,.12,'triangle',.07);
      if(R.idx>=R.cps.length){R.done=true;const place=R.finished.length+1;const prize=[700,300,120,0][place-1];if(prize){save.cash+=prize;persist();}addXP([220,120,60,20][place-1]);if(place===1){stat('racesWon');}
        msg(place===1?`🏆 You WIN the race! +$${prize}`:`🏁 You finished ${['','2nd','3rd','4th'][place-1]}${prize?' — +$'+prize:''}`,3);jingle(place===1?[0,4,7,12,16,19,24]:[0,4,7],'triangle',.1,.07);checkAch();setTimeout(endRace,2500);}
      else{R.cps[R.idx].m.material=ringMats[0];}}}
  if(R.t>240&&!R.done){msg('🏁 Race timed out',1.6);endRace();}}
function endRace(){if(!race)return;for(const c of race.cps)scene.remove(c.m);for(const r of race.racers){scene.remove(r.mesh);others.splice(others.indexOf(r),1);}race=null;updateJobHud();}
const CAMS=[{x:8*BL+32,z:0},{x:0,z:9*BL+32},{x:WORLD,z:3*BL+32},{x:LOOP0+200,z:LOOP0},{x:LOOP1,z:WORLD/2+220},{x:WORLD/2-250,z:LOOP1}].map(c=>Object.assign(c,{t:0}));
for(const c of CAMS){const off=c.z===0||c.z===LOOP0||c.z===LOOP1?[0,(c.z===LOOP1?1:-1)*(c.z===0?14:11)]:[(c.x===WORLD||c.x===LOOP1?1:-1)*(c.x===0||c.x===WORLD?14:11),0];
  addStatic(cylG(.15,6,6),poleMat,c.x+off[0],3,c.z+off[1]);const b=new THREE.Mesh(boxG(1,.7,1.2),darkMat);b.position.set(c.x+off[0],6.2,c.z+off[1]);scene.add(b);c.flash=new THREE.Mesh(boxG(.4,.3,.2),HL);c.flash.position.set(c.x+off[0],6.2,c.z+off[1]);scene.add(c.flash);}
const ZONES=[{x:LOOP0,z:LOOP1},{x:LOOP1,z:LOOP1},{x:LOOP1,z:LOOP0},{x:WORLD,z:WORLD}].map(z=>Object.assign(z,{r:34,score:0,in:false}));
{const zg=new THREE.RingGeometry(31,34,48);zg.rotateX(-Math.PI/2);const zm=new THREE.MeshBasicMaterial({color:0xff9a3a,transparent:true,opacity:.6,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
 for(const z of ZONES){const m=new THREE.Mesh(zg,zm);m.position.set(z.x,.08,z.z);scene.add(m);sign('DRIFT ZONE',z.x+(z.x<WORLD/2?1:-1)*20,3.5,z.z+(z.z<WORLD/2?-1:1)*(LRH+16),z.z<WORLD/2?0:Math.PI,'#ff8a3a');}}
function updateCamsZones(dt,spd){const P=player;
  for(const c of CAMS){if(c.t>0){c.t-=dt;c.flash.material=c.t>4.6?ringMats[0]:HL;continue;}if(Math.hypot(P.x-c.x,P.z-c.z)<9&&P.y<3){c.t=5;const kmh=Math.round(spd*3.6);stat('topSpeed',kmh,true);
    const pay=Math.max(0,kmh-90)*2;if(pay)bonus(pay,`📸 ${kmh} km/h`);else pop(`📸 ${kmh} km/h`);tone(2000,.05,'square',.05);checkAch();}}
  for(const z of ZONES){const inside=Math.hypot(P.x-z.x,P.z-z.z)<z.r;if(inside){z.in=true;if(P.onGround&&Math.abs(P.vl||0)>5&&spd>12){z.score+=dt*spd*Math.abs(P.vl)*.5;z.popT=(z.popT||0)-dt;if(z.popT<=0){z.popT=.9;pop(`🌀 ${Math.round(z.score)}`);}}}
    else if(z.in){z.in=false;const sc=Math.round(z.score);z.score=0;if(sc>150){stat('driftScore',sc,true);bonus(Math.round(sc/8),`🌀 DRIFT ZONE ${sc} pts`);checkAch();}}}}

// ---- rival gang: they try to snatch your loot bag ----
let rival=null,rivalT=60;
const rivalTag=(()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#7a3cc8';x.beginPath();x.roundRect?x.roundRect(4,4,248,56,20):x.rect(4,4,248,56);x.fill();
  x.fillStyle='#fff';x.font='900 30px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('🥷 GRABBER GANG',128,34);return new THREE.CanvasTexture(c);})();
function spawnRival(){const P=player;const opts=GN.filter(n=>{const d=Math.hypot(n.x-P.x,n.z-P.z);return d>90&&d<170;});if(!opts.length)return;const n=opts[Math.floor(Math.random()*opts.length)];
  rival=newVehicle({type:'rival',x:n.x,z:n.z,h:Math.atan2(P.x-n.x,P.z-n.z),mass:1.4,r:2.2,mode:'hunt',t:0,close:0,loot:0,mesh:makeCar('muscle',0x7a4ab0,0x39ff88)});
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:rivalTag,depthTest:false}));sp.scale.set(8,2,1);sp.position.y=4.5;sp.renderOrder=1000;rival.mesh.add(sp);others.push(rival);
  msg('🥷 The Grabber Gang wants your loot bag — don\'t let them get close!',2.8);tone(220,.3,'sawtooth',.05);tone(207,.3,'sawtooth',.05,.3);}
function removeRival(){if(!rival)return;scene.remove(rival.mesh);others.splice(others.indexOf(rival),1);rival=null;}
function rivalHit(r,imp){if(!job||!job.picked)return;
  if(r.mode==='hunt'&&imp>5){r.hits=(r.hits||0)+1;if(r.hits>=2)steal(r);}
  else if(r.mode==='flee'&&imp>7){job.stolen=0;r.mode='gone';r.spin=2.5;stat('rivalBeat');bonus(100,'💪 LOOT BACK');msg('💪 You got your loot back from the Grabber Gang!',2.2);checkAch();}}
function steal(r){if(r.mode!=='hunt')return;const amt=Math.round(lootNow()*.5);job.stolen=(job.stolen||0)+amt;r.loot=amt;r.mode='flee';r.t=0;crashSnd(.4);msg(`🥷 They grabbed half the loot ($${amt})! Ram them to get it back`,2.8);}
function updateRival(dt){const P=player;
  if(job&&job.picked&&!rival){rivalT-=dt;if(rivalT<=0){rivalT=rnd(70,120);if(Math.random()<.6)spawnRival();}}
  if(!rival)return;const r=rival;r.t+=dt;const d=Math.hypot(P.x-r.x,P.z-r.z);
  if(r.spin>0){r.spin-=dt;r.h+=dt*7;stepCar(r,{gas:false,brake:true,steer:0},{max:30,acc:20,grip:8,turn:2.6},dt);}
  else if(r.mode==='hunt'){const tg=routeTo(r,P.x+P.vx*.3,P.z+P.vz*.3,d<120);stepCar(r,aiDrive(r,tg[0],tg[1],dt,true),{max:P.spec.max*1.03,acc:28,grip:9*(1-.2*rain),turn:2.8},dt);
    if(d<5.5){r.close+=dt;if(r.close>1.4)steal(r);}else r.close=Math.max(0,r.close-dt);if(r.t>55){r.mode='gone';msg('🥷 The Grabber Gang gave up',1.4);}}
  else{const ax=r.x+(r.x-P.x),az=r.z+(r.z-P.z);const tg=r.mode==='gone'?wander(r):routeTo(r,clamp(ax,0,WORLD),clamp(az,0,WORLD),false);
    stepCar(r,aiDrive(r,tg[0],tg[1],dt,true),{max:P.spec.max*(r.mode==='flee'?.97:.8),acc:26,grip:9,turn:2.7},dt);
    if(r.mode==='flee'&&(r.t>35||d>320)){msg(`🥷 The Grabber Gang got away with $${r.loot}`,2);r.mode='gone';}}
  if(r.mode==='gone'&&d>220)removeRival();if(!job||!job.picked){if(d>150||!job)removeRival();}}

// ---- tow truck (4★) and the boss car (5★) ----
const cableGeo=new THREE.BufferGeometry();cableGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
const cable=new THREE.Line(cableGeo,new THREE.LineBasicMaterial({color:0x222222}));cable.frustumCulled=false;cable.visible=false;scene.add(cable);
let hooked=null,nitroBreak=0;
const BOSS_NAMES=['Sgt. Steel','Captain Clamp','Chief Halt','Inspector Ironside'];
function nameSprite(t){const c=document.createElement('canvas');c.width=320;c.height=64;const x=c.getContext('2d');x.fillStyle='#1a1a2a';x.fillRect(0,0,320,64);x.strokeStyle='#ffc020';x.lineWidth=6;x.strokeRect(3,3,314,58);
  x.fillStyle='#ffc020';x.font='900 30px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('👮 '+t,160,34);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(9,1.8,1);s.renderOrder=1000;return s;}
function spawnBoss(){const c=spawnCopNear(90,170,'boss');if(!c)return;c.mode='chase';c.boss=BOSS_NAMES[Math.floor(Math.random()*BOSS_NAMES.length)];const s=nameSprite(c.boss);s.position.y=3.6;c.mesh.add(s);job.boss=c.boss;
  msg(`👮 ${c.boss} is on your tail — the best driver in the force. Out-drive them!`,3);tone(150,.5,'sawtooth',.06);tone(110,.7,'sawtooth',.06,.4);}
function updateTow(c,d,dt){const P=player;if(hooked===c){if(c.spin>0||c.stall>0||d>16){unhook('🔗 Snapped free!');return;}
    if(P.nitroOn){nitroBreak+=dt;if(nitroBreak>.9){unhook('⚡ Nitro snapped the tow cable!');return;}}
    c.hook-=dt;if(c.hook<=0){unhook('🔗 The hook slipped off');return;}
    const dx=c.x-P.x,dz=c.z-P.z,l=Math.hypot(dx,dz)||1;if(l>7){P.vx+=dx/l*22*dt;P.vz+=dz/l*22*dt;}return;}
  if(c.sees&&d<8&&!hooked){c.hookT=(c.hookT||0)+dt;if(c.hookT>1.1){hooked=c;c.hook=5;c.hookT=0;nitroBreak=0;msg('🪝 The tow truck hooked you! Use ⚡ nitro to snap the cable',2.2);crashSnd(.3);}}else c.hookT=Math.max(0,(c.hookT||0)-dt);}
function unhook(t){hooked=null;cable.visible=false;if(t)msg(t,1.4);}

// ---- radio: three stations made in code (N switches) ----
const STATIONS=[{n:'Off'},{n:'🚨 Siren FM',bpm:150},{n:'🌙 Chill 88.4',bpm:84},{n:'👾 Retro 8-bit',bpm:128},{n:'🎵 Road Trip 101.5',song:'music/car.mp3'}];
// 2026-12-28 Barbara picked "Car Music" by ikoliks_aj (Pixabay, free for commercial use) for Siren Run: it is the new 5th station and the one everybody starts on
let radio=4;try{const v=localStorage.getItem('sirenrun.radio');if(localStorage.getItem('sirenrun.song')&&v!==null&&+v>=0&&+v<STATIONS.length)radio=+v;localStorage.setItem('sirenrun.song','1');}catch(e){}
let songEl=null,songSrc=null,songSeen=0;
function songPause(){if(songEl&&!songEl.paused)songEl.pause();}
function songMake(){if(songEl||!AC)return;musInit();songEl=new Audio(STATIONS.find(x=>x.song).song);songEl.loop=true;songEl.preload='auto';try{songSrc=AC.createMediaElementSource(songEl);songSrc.connect(musGain);}catch(e){songEl.volume=.6;}}
// Safari and phones only let a song start from a tap or key press: start it right inside the first one, then the radio takes over
function songUnlock(){if(!AC||muted||!radio||!STATIONS[radio].song)return;songMake();if(songEl&&songEl.paused){songSeen=performance.now();const pr=songEl.play();if(pr&&pr.catch)pr.catch(()=>{});}}
addEventListener('pointerdown',()=>{audioInit();songUnlock();},true);addEventListener('keydown',()=>{audioInit();songUnlock();},true);
setInterval(()=>{if(performance.now()-songSeen>1000)songPause();},400);addEventListener('visibilitychange',()=>{if(document.hidden)songPause();});
let musGain=null,NB=null,mStep=0,mNext=0,djT=30,tickT=0;
function musInit(){if(musGain||!AC)return;musGain=AC.createGain();musGain.gain.value=save.music??.55;musGain.connect(AC.destination);NB=noiseBuf();mNext=AC.currentTime+.1;}
function mNote(f,t,d,type,v,lp){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  if(lp){const f2=AC.createBiquadFilter();f2.type='lowpass';f2.frequency.value=lp;o.connect(f2);f2.connect(g);}else o.connect(g);g.connect(musGain);o.start(t);o.stop(t+d+.05);}
function mNoise(t,d,v,hp){const s=AC.createBufferSource();s.buffer=NB;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(musGain);s.start(t,Math.random()*.5);s.stop(t+d+.02);}
function mKick(t,v){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(40,t+.15);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(musGain);o.start(t);o.stop(t+.25);}
const hz=n=>440*Math.pow(2,(n-69)/12);
function musicStep(s,t){const st=radio,bar=Math.floor(s/16)%4,b=s%16;
  if(st===1){const root=[45,45,48,43][bar],bass=[0,0,12,0,3,0,12,3,0,0,12,0,5,3,7,10];mNote(hz(root+bass[b]-12+12),t,.12,'sawtooth',.09,900);
    if(b%4===0)mKick(t,.35);if(b%2===1)mNoise(t,.04,.06,7000);if(b===4||b===12)mNoise(t,.15,.12,1500);if(b%8===6)mNote(hz(root+24+[7,3,10,7][bar]),t,.15,'square',.035,2500);}
  else if(st===2){const ch=[[57,60,64],[53,57,60],[55,59,62],[52,55,59]][bar];if(b===0)for(const n of ch)mNote(hz(n),t,2.6,'triangle',.05,1200);
    if(b===0||b===8)mKick(t,.18);if(b%4===2)mNoise(t,.05,.025,8000);if(b%4===0&&Math.random()<.7)mNote(hz(ch[Math.floor(Math.random()*3)]+12+[0,2,4][Math.floor(Math.random()*3)]),t,.6,'sine',.05);
    if(b===0)mNote(hz(ch[0]-24),t,1.8,'sine',.1);}
  else if(st===3){const ch=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]][bar];mNote(hz(ch[b%3]+12),t,.09,'square',.035);if(b%2===0)mNote(hz(ch[0]-12+(b%4?7:0)),t,.12,'square',.05);
    if(b%8===4)mNoise(t,.08,.07,3000);if(b%4===0)mKick(t,.2);}}
const DJ=['Breaking news: a masked getaway driver is tearing up the town — stay off the roads, folks!','Police chief says: "We\'ll catch that car… eventually."','Traffic report: very heavy police traffic around… oh, wherever you are. Heh.',
  'Our helicopter reporter says the suspect drives "really, really fast".','Weather update: {w}. Drive careful out there!','Callers say a mysterious car keeps squeezing through the storm drain.','The Grabber Gang has been seen sniffing around for loot bags tonight.'];
function radioSay(t){const el=$('radioT');el.textContent=t;tickT=6;}
function setRadio(i){radio=(i+STATIONS.length)%STATIONS.length;try{localStorage.setItem('sirenrun.radio',radio);}catch(e){}radioSay(radio?`📻 ${STATIONS[radio].n} — ${['','chase beats all night','smooth tunes for slow cruising','bleeps and bloops from the arcade','a real song with a big beat'][radio]}`:'📻 Radio off');}
function updateRadio(dt){if(!AC||muted){songPause();return;}musInit();if(!musGain)return;
  const song=radio&&STATIONS[radio].song;   // 2026-12-29: the song plays on the title and garage screens too (Barbara heard nothing there)
  if(song){songSeen=performance.now();songMake();
    if(songEl.paused){const pr=songEl.play();if(pr&&pr.catch)pr.catch(()=>{});}} else songPause();
  if(radio&&!STATIONS[radio].song&&state!=='title'){const sp=60/STATIONS[radio].bpm/4;if(mNext<AC.currentTime)mNext=AC.currentTime+.05;while(mNext<AC.currentTime+.2){musicStep(mStep,mNext);mStep++;mNext+=sp;}}
  djT-=dt;if(radio&&djT<=0&&Math.ceil(heat-.001)>=3){djT=40;const w=snow>.3?'snow is falling':fogW>.3?'thick fog rolling in':rain>.3?'rain, rain and more rain':'clear skies';radioSay('📻 '+DJ[Math.floor(Math.random()*DJ.length)].replace('{w}',w));}}

// ---- daily challenges (3 a day, new ones each date) ----
const DAILY=[{id:'del3',t:'Deliver 3 bandits',k:'jobsDone',need:3,cash:400},{id:'wreck5',t:'Wreck 5 police cars',k:'wrecked',need:5,cash:400},{id:'star1',t:'Find a gold star',k:'starsFound',need:1,cash:300},
  {id:'jump25',t:'Jump 25 m in one go',k:'longestJump',need:25,max:1,cash:350},{id:'drift4',t:'Hold a 4-second drift',k:'bestDrift',need:4,max:1,cash:300},{id:'race1',t:'Win a street race',k:'racesWon',need:1,cash:500},
  {id:'cam160',t:'Hit 160 km/h on a speed camera',k:'topSpeed',need:160,max:1,cash:350},{id:'lose3',t:'Lose the police 3 times',k:'escapes',need:3,cash:400},{id:'gad5',t:'Use 5 gadgets',k:'gadgets',need:5,cash:300},
  {id:'stunt1',t:'Finish a stunt job',k:'stunts',need:1,cash:400},{id:'zone',t:'Score 1500 in a drift zone',k:'driftScore',need:1500,max:1,cash:400},{id:'near10',t:'Get 10 near misses',k:'nearMiss',need:10,cash:300},
  {id:'rival',t:'Get your loot back from the Grabber Gang',k:'rivalBeat',need:1,cash:450},{id:'boss',t:'Out-drive a boss police car',k:'bossBeat',need:1,cash:600},{id:'train',t:'Beat a train across a level crossing',k:'trainBeat',need:1,cash:400}];
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dailyNow(){const td=today();let D=save.daily;if(!D||D.date!==td){let h=0;for(const ch of td)h=(h*31+ch.charCodeAt(0))>>>0;const pool=[...DAILY],ids=[];
    for(let k=0;k<3;k++){h=(h*1103515245+12345)>>>0;ids.push(pool.splice(h%pool.length,1)[0].id);}D=save.daily={date:td,ids,c:{},m:{},done:{}};persist();}return D;}
function dailyVal(D,q){return q.max?(D.m[q.k]||0):(D.c[q.k]||0);}
function checkDaily(){const D=dailyNow();for(const id of D.ids){if(D.done[id])continue;const q=DAILY.find(x=>x.id===id);if(q&&dailyVal(D,q)>=q.need){D.done[id]=1;save.cash+=q.cash;addXP(q.cash*.4);persist();toast('📅','Daily challenge done!',`${q.t} — +$${q.cash}`);jingle([0,7,12,16],'triangle',.09,.08);}}}

// ---- weather: fog and snow as well as rain ----
let fogW=0,fogWant=0,snow=0,snowWant=0;
const SNOWY=[groundMat,walkMat,grassMat,sandMat,roofMat,hedgeMat,...leafMats,fieldMat,plazaMat,crossMat];
const snowPts=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xffffff,size:1.1,map:glowTex,transparent:true,opacity:0,depthWrite:false}));snowPts.frustumCulled=false;snowPts.visible=false;scene.add(snowPts);const baseCols=new Map();
function themedBase(m){const k=m.uuid+THEME;if(!baseCols.has(k)){const t=themed.find(q=>q.mat===m);baseCols.set(k,t?t[THEME].color:m.color.getHex());}return baseCols.get(k);}
function applyWeather(){const cz=THEME==='cozy';for(const m of SNOWY){const b=themedBase(m);if(typeof b==='number')m.color.setHex(snow>.01?mixHex(b,cz?0xf6f8fc:0x8a96d8,snow*(cz?.85:.45)):b);if(cz&&m.map&&m.emissive)m.emissive.setScalar(snow*.6*(1-.75*night));}
  scene.fog.near*=1-.9*fogW;scene.fog.far*=1-.8*fogW;scene.fog.color.setHex(mixHex(scene.fog.color.getHex(),cz?0xd8dce4:0x2a2840,Math.max(fogW,snow*.6)));
  snowPts.visible=snow>.02&&snow>rain;snowPts.material.opacity=.9*snow;if(snowPts.visible)rainLines.visible=true,rainMat.opacity=0;}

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
    const slide=c.type==='player'&&c.mesh.userData.dims;
    if(slide)c.slide=(c.slide||0)+((inp.drift&&vf>6?1:0)-(c.slide||0))*(1-Math.exp(-dt*(inp.drift?15:5)));
    const g=slide?s.grip*(1-.84*c.slide):inp.drift?s.grip*.16:s.grip;vl*=Math.exp(-g*dt);
    if(inp.drift)vf*=1-.35*dt;
    if(!c.cityDrive&&slide&&c.slide>.35&&Math.abs(vl)>6&&Math.random()<dt*12)
      burst(c.x-fx*2,.21+c.y,c.z-fz*2,4,[0xffb532,0xff6418,0xffeb91],4,2,10,.39);
    const sf=clamp(vf/6,-1,1),hi=1/(1+Math.abs(vf)/55);
    c.steer+=(inp.steer-c.steer)*Math.min(1,dt*10);
    c.h-=c.steer*s.turn*sf*hi*dt*(inp.drift?1.45:1);
  }else{c.h-=inp.steer*0.6*dt;vf*=1-.05*dt;}
  c.vx=fx*vf-fz*vl;c.vz=fz*vf+fx*vl;c.vf=vf;c.vl=vl;
  const px=c.x,pz=c.z;c.x+=c.vx*dt;c.z+=c.vz*dt;
  if(c.cityDrive)return;
  const gy=heightAt(c.x,c.z);
  if(c.onGround){
    if(gy>c.y+0.9){c.x=px;c.z=pz;c.vx*=-.3;c.vz*=-.3;}               // ran into the tall end of a ramp
    else if(gy<c.y-0.15){c.onGround=false;c.vy=Math.max(0,c.slopeV)*1.15;}   // off the top of a ramp: fly!
    else{c.slopeV=(gy-c.y)/dt;c.y=gy;}
  }else{c.vy-=30*dt;c.y+=c.vy*dt;if(c.y<=gy){const imp=-c.vy;c.y=gy;c.vy=0;c.onGround=true;c.slopeV=0;if(c.type==='player'&&imp>7){shake=Math.max(shake,clamp(imp/30,0,.6));crashSnd(imp/60);burst(c.x,.3,c.z,12,0xd9cbb5,4,2,8,.6);}}}
  if(district)return district.collide(c,c.r,px,pz);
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
  if(direct&&!bayCross(c.x,c.z,tx,tz)){c.wpN=null;return[tx,tz];}
  const tn=gNearest(tx,tz);const reached=c.wpN!=null&&Math.hypot(GN[c.wpN].x-c.x,GN[c.wpN].z-c.z)<10;
  if(c.wpN==null||c.tgtN!==tn||reached){const from=reached?c.wpN:gNearest(c.x,c.z);c.tgtN=tn;
    if(from===tn){c.wpN=null;return[tx,tz];}
    if(!reached&&Math.hypot(GN[from].x-c.x,GN[from].z-c.z)>12&&c.wpN==null){c.wpN=from;}else c.wpN=gNext(from,tn);if(c.wpN==null)return[tx,tz];}
  return[GN[c.wpN].x,GN[c.wpN].z];}
function wander(c){
 if(district){
  if(!c.street||Math.hypot(c.x-c.street.x,c.z-c.street.z)<10){
   const p=district.nodes[gNearest(c.x,c.z)];c.street=p.links[Math.floor(Math.random()*p.links.length)]
  }
  return [c.street.x,c.street.z]
 }
 if(!c.wp||Math.hypot(c.wp[0]*BL-c.x,c.wp[1]*BL-c.z)<10){const [i,j]=c.wp||nearestNode(c.x,c.z);const opts=[[i+1,j],[i-1,j],[i,j+1],[i,j-1]].filter(([a,b])=>a>=0&&b>=0&&a<=N&&b<=N);c.wp=opts[Math.floor(Math.random()*opts.length)];}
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
function carHit(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),R=a.r+b.r;if(d>=R||d<1e-4||Math.abs(a.y-b.y)>(a.onGround===false||b.onGround===false?1:1.6))return;   // in the air you clear a car 1 m above it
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
      if(imp>5){me.health-=(imp-5)*(net?0.6:0.42)*me.spec.armour*(other.type==='cop'?COP_TYPES[other.ctype||'patrol'].dmg*(heat>3?.6:1):1)*(mon?.25:1);shake=Math.max(shake,clamp(imp/35,0,.7));crashSnd(imp/45);}
      if(other.type==='cop'&&CARS[save.sel].ab==='bounce'&&imp>3&&!(net&&net.live)){const sg=me===a?1:-1;other.vx+=nx*sg*16;other.vz+=nz*sg*16;other.spin=Math.max(other.spin||0,1.4);if(msgT<.3)pop('🎪 BOING!');tone(880,.1,'sine',.06);tone(440,.18,'sine',.05,.08);}
      if(other.type==='cop'&&!(disguised()>0&&imp<=6)){if(disguised()>0)blowDisguise('💥 You crashed into the police — they know it\'s you!');if(imp>6)heat+=heat<2?0.04:0.12;angry=true;timeSinceSeen=0;if(other.ctype==='bike'&&imp>3)fallBike(other);else if(me.mass>=2&&imp>9&&other.mass<me.mass+.5){spinCop(other,2.6);if(!mon&&msgT<.5)msg('💪 Shoved!',1);}else if(imp>24&&other.mass<3){spinCop(other,1.6);}}
      if(other.type==='traffic'&&job&&job.picked&&imp>8)heat+=0.03;
      if(other.type==='rival')rivalHit(other,imp);if(other.type==='racer'&&imp>14)other.spin=1;}
  }}

// ---------------- props ----------------
function stepProps(dt){
  const movers=[player,...cops,...traffic,...others];
  for(const p of props){
    if(p.state===0){for(const c of movers){if(p.kind==='board'&&c.type!=='player')continue;const dx=p.x-c.x,dz=p.z-c.z,rr=c.r+p.rad;if(dx*dx+dz*dz<rr*rr){const vx=c.vx+(c.kx||0),vz=c.vz+(c.kz||0),sp=Math.hypot(vx,vz);
        if(sp>3&&c.y<1.5){p.state=1;p.vx=vx*1.15+rnd(-2,2);p.vz=vz*1.15+rnd(-2,2);p.vy=4+sp*.25;p.sx=rnd(-8,8);p.sz=rnd(-8,8);
          if(c.type==='player'&&!onFoot&&!net&&sp>16&&['box','fence','barrier','board'].includes(p.kind)){
            burst(p.x,1,p.z,12,[0xffd877,0xffffff],3,3,5,.55);bonus(8,'SMASH');
            if(sp>29)impactTime=.18;
          }
          if(c.type==='player'&&p.kind==='board')onBoard(p);
          if(c.type==='player'){tone(p.kind==='box'||p.kind==='barrier'?180:p.kind==='cone'?520:300,.12,'square',.05);const sl=p.kind==='barrier'?.8:p.kind==='fence'?.93:.97;c.vx*=sl;c.vz*=sl;if(p.kind==='barrier'){c.health-=3*c.spec.armour;shake=Math.max(shake,.3);crashSnd(.25);}}
          if(p.kind==='hydrant')p.spray=5;}}}}
    if(p.state===1){p.vy-=25*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.m.rotation.x+=p.sx*dt;p.m.rotation.z+=p.sz*dt;
      if(p.y<p.m.userData.oy*.6){p.y=p.m.userData.oy*.6;p.vy*=-.35;p.vx*=.6;p.vz*=.6;p.sx*=.5;p.sz*=.5;if(Math.abs(p.vy)<1&&Math.hypot(p.vx,p.vz)<1){p.state=2;p.m.rotation.x=Math.PI/2*(Math.random()<.5?1:-1);p.m.rotation.z=0;}}
      p.m.position.set(p.x,p.y,p.z);}
    if(p.spray>0){p.spray-=dt;burst(p.m.position.x,.8,p.m.position.z,2,[0x8fd3ff,0xffffff],1.5,9,18,.9);}
  }}

// ---------------- main update ----------------
// Chapter one. Persist deductions and the handoff, never transient scene objects.
const book=$('casebook'),journalBtn=$('journalBtn');
const evidence=[
 ['The drowned city  /  1874','A silver MOON hangs over a harbor that disappeared beneath the reservoir. The inscription reads “Three years after the first light.”'],
 ['The brass orrery  /  1871','The SUN on its axis is stamped with a date. An ivory plaque calls this the first of the three beacons.'],
 ['The courier’s seal  /  1889','A STAR marks the last dispatch. Someone scratched a train number into the wax. 00:39.']
];
const signs=['☀','☽','★'];
let escapeShot=0,archive,orbit,escapePath=[],escapeTime=0,dials=[2,0,1],curator;
function letter(tag,title,body,buttons){
  for(const k in key)key[k]=false;
  touch.left=touch.right=touch.gas=touch.brake=touch.nitro=touch.drift=false;
  book.dataset.lock=tag.includes('POWER FAILURE')?'yes':'no';
  book.classList.remove('worldList');book.replaceChildren();
  function el(type,txt){const n=document.createElement(type);n.textContent=txt;book.append(n);return n}
  el('span','').className='orb';el('small',tag);el('h2',title).id='caseTitle';el('p',body);
  for(const [text,act,style] of buttons){
    const b=el('button',text);b.className=style||'';
    b.onclick=()=>{book.close();if(act)act()};
  }
  if(!book.open)book.showModal();book.scrollTop=0;
}
window.addEventListener('keydown',e=>{
  if(book.open){if(e.target.tagName==='INPUT')return;e.stopImmediatePropagation();if(e.key==='Escape'&&book.dataset.lock==='yes')e.preventDefault()}
},true);
book.oncancel=e=>{if(book.dataset.lock==='yes')e.preventDefault()};
function storyTarget(point){
  route=point?{x:point.x,z:point.z,high:true}:null;routeBeam.visible=!!point;
  if(point)routeBeam.position.set(point.x,heightAt(point.x,point.z),point.z);
}
$('storyStart').onclick=()=>{$('trip').value='9';$('playBtn').click()};
function opening(){
  archive=save.eclipse??={clues:[]};journalBtn.hidden=false;
  const candidates=entrances.filter(e=>e.id===4&&!insideSolid(e.x+e.s*1.35,e.z+e.c*1.35));
  orbit=candidates.sort((a,b)=>Math.hypot(a.x-GARAGE.x,a.z-GARAGE.z)-Math.hypot(b.x-GARAGE.x,b.z-GARAGE.z))[0];
  if(archive.done){trip=1;return ending(true)}
  if(archive.side)return launchEscape(true);
  storyTarget(orbit);jingle([0,7,3,10],'triangle',.11,.18);
  letter('01   /   THE ECLIPSE CONSPIRACY','The Midnight Museum',
    '23:41    •    UNKNOWN SENDER    /    KEY 07\n\n“Vanguard here. Eclipse is coming for the Meridian Compass. Meet me at the Orbit Museum. Look for three dates. Trust no one wearing a star.”\n\nFollow the mint beam to ORBIT. Stop, press Enter to step out, then E at the door.',
    [[archive.clues.length?'Resume investigation  →':'Accept assignment  →']]);
}
function storyText(){
  if(archive.side)return 'Escape  •  '+score+'/4  •  '+Math.ceil(escapeTime)+'s  •  follow mint gates';
  return Math.hypot(player.x-orbit.x,player.z-orbit.z)<12?(onFoot?'E at ORBIT • Museum':'Stop • Enter to step out'):'01   /   Midnight Museum • follow mint beam';
}
function journal(){
  if(!archive||book.open)return;
  if(archive.done)return records();
  const entries=archive.clues.map(i=>evidence[i].join('\n')).join('\n\n');
  const opts=[['Close journal']];
  if(inside?.museum&&archive.clues.length===3&&!archive.linked)opts.unshift(['Find the hidden archive',()=>hintRoom('Go behind the compass • inspect the glowing shelf')]);
  letter('VANGUARD   /   CASE 01','Field journal',
    '07  /  “Meet me at Orbit. Three dates. Trust no one wearing a star.”\n'+
    (archive.met?'\nInez Sol • curator, star badge. Claims the sender is an impostor.\n':'')+
    '\n'+(entries||'No evidence yet. Examine exhibits on the mint markers.')+
    (archive.linked?'\n\nConnection • Each beacon has a year. Set the compass from earliest to latest.':'')+
    (archive.side?'\n\nMeridian Compass • route sent to '+archive.side+'. Cross four gates before the signal fades.':''),opts);
}
journalBtn.onclick=journal;
// Each exhibit has a distinct mechanical interaction. Only solved evidence
// is shared so two players can work on different objects at the same time.
function inspectRelic(i){
 if(archive.clues.includes(i))return examine(i);
 if(i===0){
  const scan=(x=1,y=1)=>{
   const found=x===2&&y===2;
   letter('LOW TIDE   /   UV LENS','A second layer of paint',
    'A note on the frame reads “The moon has a twin. Look beneath the waterline.” Move the lens over the canvas.\n\n'+
    [0,1,2].map(j=>[0,1,2,3].map(k=>(x===k&&y===j?'【':'  ')+(['·','·','☽','·','⌂','⌂','≈','⌂','≈','≈',found?'✧':'≈','≈'][j*4+k])+(x===k&&y===j?'】':'  ')).join('  ')).join('\n')+
    '\n\n'+(found?'Silver ink flares under the varnish. There’s a date and a fingerprint.':y===2?'A silver thread runs beneath the waves.':'Only varnish here.'),
    [...(found?[['Lift the hidden print',()=>examine(i)]]:[]),...['←','↑','↓','→'].map((v,k)=>[v,()=>scan(clamp(x+[ -1,0,0,1][k],0,3),clamp(y+[0,-1,1,0][k],0,2)),'dial']),['Step away']])
  };scan()
 }else if(i===1){
  letter('ORRERY   /   SOLAR LOCK','Catch the eclipse',
   'Every few seconds the moon cuts the light. Start the gears, then press E or tap the moving dot when it crosses the center bars. Miss it and the gears come around again.',
   [['Wind the orrery',()=>{inside.game={start:inside.t+.65,win:()=>examine(i)};hintRoom('Wait for the eclipse • E at the center')}],['Step away']])
 }else{
  const sequence=[2,0,1,0];
  const knock=(n=0,miss=false)=>{
   letter('DISPATCH   /   FALSE BOTTOM','Someone knocks back',
    (miss?'A spring snaps. Start again.\n\n':'')+'Under the wax, a courier has drawn the route of a falling star. Tap the seals in the order of the rhyme.\n\n“From a star to the sun, past the crescent, back to daylight.”\n\n'+sequence.map((v,k)=>k<n?signs[v]:'○').join('    '),
    [...signs.map((v,k)=>[v,()=>{tone(240+k*90,.16,'triangle',.08);if(k!==sequence[n])return knock(0,true);if(n===3)return examine(i);knock(n+1)},'dial']),['Step away']])
  };knock()
 }
}
function revealArchive(){
 if(archive.linked)return letter('FILE 07   /   SEALED','A visitor from tomorrow',
 'A photograph shows you replacing the compass. On the back, in your handwriting, “Inez didn’t take the original. I did.”\n\nThe negative is stamped tomorrow at 00:39. Set the compass from the oldest beacon to the newest.',[['Return to the compass']]);
 if(archive.clues.length<3)return hintRoom('Three empty sockets • recover the missing prints');
 connect()
}

function examine(i){
  if(!archive.clues.includes(i)){archive.clues.push(i);persist();jingle([0,5,12],'triangle',.09)}
  if(archive.coop&&!rail.view.mclues?.includes(i))sendRail('m_clue',i);
  hintRoom(archive.clues.length+'/3 exhibits • open Journal');
  const buttons=[['Keep exploring']];
  if(archive.clues.length===3&&!archive.linked)buttons.unshift(['Trace the scraping sound',()=>hintRoom('Go behind the compass • inspect the glowing shelf')]);
  letter('EVIDENCE   /   '+archive.clues.length+' OF 3',...evidence[i],buttons);
}
function connect(){
  letter('CAMERA 07   /   TOMORROW   00:39','Why are you in this photograph?','You are putting the compass back. In your handwriting on the reverse, “Inez didn’t take the original. I did.” A latch clicks. What links the beacons?\n\nThe canvas, the mechanism and the seal each carry a different symbol. Which detail puts them in sequence?',[
    ['The size of each object',()=>hintRoom('No dimensions recorded • try Journal again')],
    ['The year each beacon was made',()=>{archive.linked=true;persist();if(archive.coop)sendRail('m_link');hintRoom('Set the compass • oldest to newest')}],
    ['The number on the train',()=>hintRoom('Only one seal has a number • retry in Journal')]]);
}
function compassPuzzle(note=''){
  if(archive.clues.length===3&&!archive.linked)return hintRoom('Go behind the compass • inspect the glowing shelf');
  if(archive.clues.length<3)return journal();
  letter('MERIDIAN   /   THREE RINGS','Set the compass',note+'Turn each ring. Read the beacons from the oldest to the newest.\n\n'+archive.clues.map(i=>evidence[i][0]).join('\n'),[
    ...dials.map((v,i)=>[signs[v]+' ↻',()=>{dials[i]=(v+1)%3;tone(480+i*120,.09,'triangle',.07);compassPuzzle()},'dial']),
    ['Release the compass',()=>{
      if(dials.join('')!=='012')return compassPuzzle('The latch caught. Check the dates.\n');
      archive.solved=true;persist();if(archive.coop)sendRail('m_solve','012');hintRoom('Seal broken • E to take the compass');jingle([0,7,14,19],'triangle',.11);
    }],['Read evidence',journal],['Step back']]);
}
function takeCompass(){
  if(archive.coop){archive.taken=true;sendRail('m_take');hintRoom('Compass taken • the whole crew votes');return;}
  archive.taken=true;persist();hintRoom('Signal intercepted • E to choose a route');
  jingle([7,3,0,-5],'triangle',.14,.22);
  letter('23:58   /   POWER FAILURE','The needle points at you.',
    'A voice crackles from the compass. It’s yours, recorded tomorrow.\n\n“Seven lied. The needle tracks its last courier. Don’t give them the route.”\n\nInez pulls off her star badge. Behind it is a Vanguard transmitter. Your phone and her radio both flash the same request.',
    [['Trust Inez • eastbound scooter',()=>handoff('Inez')],['Trust Seven • westbound getaway car',()=>handoff('Seven')]]);
}
function handoff(side){
  archive.side=side;persist();leaveInterior();launchEscape(false);
}
function launchEscape(resume){
  const east=archive.side==='Inez';
  if(resume){
    if(!onFoot)goOnFoot('hop out');
    Object.assign(player,{x:orbit.x+orbit.s*1.4,z:orbit.z+orbit.c*1.4,y:0,vx:0,vz:0});
  }
  const i=0,j=0,s=east?1:-1;
  const ids=east?[4,16,15,14]:[10,22,23,24];
  escapePath=ids.map(k=>GN[k]);
  Object.assign(player,{x:0,z:0,h:s*Math.PI/2,vx:0,vz:0});
  if(east){if(!footRide)startRide('escooter',false,null)}
  else{
    const x=i*BL,z=j*BL;
    if(wreckCar)Object.assign(wreckCar,{x,z,h:s*Math.PI/2,broken:false,health:specOf(save.sel).hp});
    endFoot('wreckCar');Object.assign(player,{x,z,h:s*Math.PI/2,y:0,vx:0,vz:0});
  }
  score=0;escapeTime=east?82:62;storyTarget(escapePath[0]);camInit=false;escapeShot=1.3;
  heat=2.2;angry=true;timeSinceSeen=0;lastSeen={x:player.x,z:player.z};evaded=false;
  spawnCopNear(35,95,'patrol');impactTime=.42;
  letter('GETAWAY   /   '+archive.side.toUpperCase(),east?'Silent running':'The last driver',
    (east?'Inez unfolds an electric scooter. “Take the east route. J boosts. Keep moving.”':'Seven sends your car to the west junction. “Shift for nitro. Follow my signal.”')+
    '\n\nCross four mint gates in '+escapeTime+' seconds. Police have your signal. Watch the minimap for the next turn.',[['Go  →']]);
}
function storyTick(dt){
  if(!archive.side)return;
  escapeTime-=dt;
  if(escapeTime<=0){busted('The signal faded. Retry the getaway with your compass.');return}
  if(Math.hypot(player.x-route.x,player.z-route.z)>10)return;
  jingle([0,7,12],'triangle',.09);
  if(++score<4){
    storyTarget(escapePath[score]);
    if(score===2){heat=3;angry=true;timeSinceSeen=0;spawnCopNear(40,105,'patrol');msg('Signal copied • another patrol incoming',3)}
    return;
  }
  storyTarget(null);trip=1;heat=bustT=footBust=0;angry=false;clearChase();
  while(cops.length)removeCop(cops[0]);
  for(const f of footCops)scene.remove(f.g);footCops.length=0;
  archive.done=true;archive.reward=archive.side==='Inez'?650:500;
  save.cash+=archive.reward;addXP(120);persist();ending(false);
}
function records(){
  letter('CASE FILE   /   01','The Midnight Museum',
    'Recovered • Meridian Compass'+
    '\nField contact • '+archive.side+'\nReward • $'+archive.reward+
    '\n\n'+archive.clues.map(i=>evidence[i].join('\n')).join('\n\n')+
    '\n\nThe bronze needle follows the last courier. The dates unlock the case. Who printed two tickets for the same person?',
    [['Read the final transmission',()=>ending(true)],['Close file']]);
}
function ending(replay){
  const east=archive.side==='Inez';
  letter('01   /   '+(replay?'CASE ARCHIVE':'COMPLETE   +$'+archive.reward+'   +120 XP'),'Passenger zero',
    'Meridian Compass   •   Artifact 01\n\n'+(east?'Inez decodes the sender’s seal. Seven works for Eclipse. Vanguard now has the route, and Inez leaves you her radio.':'Seven pays you. Then your phone switches networks. ECLIPSE thanks you for transmitting the route. Inez cuts contact.')+
    '\n\nThe compass opens. A punched ticket slips out.\n\n00:39   /   NORTHSTAR EXPRESS\nPassenger 01   —   YOU\nPassenger 02   —   YOU\n\nA second voice on the line whispers, “Which one of us got off the train?”',
    [['Explore Paris',()=>cityDrive.open(0)],['View collected evidence',records],[inside?'Close archive':'Return to Free Roam']]);
}

// Northstar is separate from the competitive race transport. A single ordered
// sender retries actions with the same sequence number after uncertain delivery.
// Each stop has a three-space investigation, a decision and a binding word.
const itinerary=[null,null,{city:'Northstar',artifact:'Brass shutter',word:'VOICES'},
{city:'Florence',title:'The paper court',rooms:['Piazza del Sole','Mirror workshop','Arcanum archive'],files:['Proof','Keystone','Folio','Glass'],artifact:'Lens frame',word:'KEEP',
 sky:0xf7b68c,stone:0xeac49a,trim:0x963e2d,accent:0x126963,
 intro:'Five archivists vanished in the middle of a group portrait. Only their shadows remain. A fresh set of keys hangs in the painted doorway.',
 talks:['Inez • “Look above the door. I saw that curve inside the shutter on the train.”','Livia • “I printed the page backwards so the men outside my window would copy it wrong. Take the glass.”','Seven • “You know I work for Eclipse. You don’t know what I kept from them.”'],
 prompts:['Name the curve','Read the reflection'],secret:'The restoration receipt is signed S. Linn. Seven paid to keep the original out of the furnace.',
 twist:'Behind the replica are five ferry tickets. The curator rescued the original. The archivists boarded a night boat under false names.',
 options:['Keep the five names private','Send Tomas the passenger list'],outcomes:['Inez leads the five into hiding.','Tomas finds a sixth passenger under his grandmother’s name.'],hook:'A sixth shadow appears in the portrait. It is waving at you from Venice.'},
{city:'Venice',title:'The drowned timetable',rooms:['Canal landing','Pilot house','Flood chamber'],files:['Tiles','Pilot rule','Reverses','Passage'],artifact:'Tide wheel',word:'FIVE',
 sky:0x85b8cd,stone:0xffd1af,trim:0xac534b,accent:0x116879,
 intro:'Water climbs the steps of Tide House. Tomas is locked below. The only boat has one seat left.',
 talks:['Tomas • “My grandmother drew this route. They called her a thief for saving passengers.”','Evelyn • “Take my seat. I owe your family more than one apology.”','The pilot • “A star on a door means somebody came back for you.”'],
 prompts:['Plot the tiles','Read their backs'],secret:'The star on the boat matches Inez’s badge. It marks a rescue route.',
 twist:'The high passage opens. Tomas is safe, but his grandmother’s map names Evelyn as a witness decades before her birth.',
 options:['Stay with Evelyn','Give Tomas the original map'],outcomes:['Evelyn admits her brother vanished on this route.','Tomas promises to testify for you at the council.'],hook:'A bronze spiral rolls from the map tube. It carries an address in Rome.'},
{city:'Rome',title:'The sixth signature',rooms:['Broken forum','Foundry','Ledger hall'],files:['Spiral','Mold','Ledger','Index'],artifact:'Bronze spiral',word:'TRACKS',
 sky:0xe4ad86,stone:0xe4d6bb,trim:0x915333,accent:0x50705c,
 intro:'There should be five founders. A sixth hand signed the document in the ink of a living witness.',
 talks:['Inez • “My family kept the foundry books. I never wanted you to see them.”','The caster • “Every ring remembers the last two.”','Tomas • “Put the missing wheel back. Look at the name under the ash.”'],
 prompts:['Cast the sixth wheel','Find the signature'],secret:'The ink mark on the sixth signature is identical down to the last drop.',
 twist:'The name is Inez Sol. The ledger lists her as guardian to two children, both supposedly lost.',
 options:['Ask Inez in private','Let Tomas scan the ledger'],outcomes:['Inez sends you a pressed flower.','Tomas spots a family stamp beside the signature.'],hook:'A warm desert wind rises from the book. The pressed flower turns to stone.'},
{city:'Cairo',title:'The aunt’s promise',rooms:['Sun court','Scribe house','Rose sanctuary'],files:['Legend','Stamp','Register','Guardians'],artifact:'Rose stamp',word:'APART',
 sky:0xffc772,stone:0xe9b665,trim:0xb8722b,accent:0x195071,
 intro:'A guild stamp was hidden inside a traveler’s box. Inez refuses to touch it. The signs are a private family invention.',
 talks:['Inez • “I promised their mother I would keep the children off the passenger list.”','Evelyn • “He folded flowers for me out of station receipts.”','Tomas • “A promise can outlive the person it protects.”'],
 prompts:['Name the flower','Identify the siblings'],secret:'A child signed the underside of the case. Theo Cross, age nine.',
 twist:'Inez is Evelyn and Theo’s aunt. She concealed their names because Eclipse could track them through the passenger records.',
 options:['Keep the family record sealed','Give the siblings their file'],outcomes:['Inez entrusts you with a ferry pass.','Evelyn recognizes her brother’s pinholes in the stamp.'],hook:'Three pinholes line up with numbers on an Istanbul ferry ledger.'},
{city:'Istanbul',title:'A voice below the water',rooms:['Ferry steps','Listening room','Echo cistern'],files:['Ledger','Pinholes','Voices','Alias'],artifact:'Copper horn',word:'UNTIL',
 sky:0x976ba2,stone:0xc7a98b,trim:0x4e6373,accent:0x20797d,
 intro:'A ferry announcement in your own voice begs the crew to stay ashore. A second voice underneath says to listen again.',
 talks:['The pilot • “Read the line before the word.”','Evelyn • “Cantor sells voices. He sold mine to a stranger last winter.”','Seven • “I once sent you into a trap. Today I bought you a way out.”'],
 prompts:['Read the pinholes','Name the listener'],secret:'An invoice links Cantor to Dev Arun, the voice curator.',
 twist:'Seven hid the real passenger recording under a false broadcast. The station answers when you raise the horn.',
 options:['Protect Seven’s identity','Give Tomas the invoice'],outcomes:['Seven sends the uncut recording.','Tomas finds a second recording under the shipping label.'],hook:'Four piano notes ring out from an empty concert hall in Vienna.'},
{city:'Vienna',title:'The silent encore',rooms:['Opera terrace','Music room','Cylinder gallery'],files:['Staff key','Score','Taps','Operator'],artifact:'Wax cylinder',word:'ALL',
 sky:0xd7a0ac,stone:0xf1d4ab,trim:0x794344,accent:0x782239,
 intro:'The printed memorial announces Theo’s death. The wax recording underneath it keeps playing after the music stops.',
 talks:['Evelyn • “He made me practice until the neighbors applauded when I stopped.”','The pianist • “Read from the bottom. Then listen for what the paper leaves out.”','Evelyn • “My invitation is the only way into this room.” She burns it to jam the scanner.'],
 prompts:['Read the printed score','Translate the taps'],secret:'A soft laugh after the last tap matches the one on Evelyn’s old voicemail.',
 twist:'Theo is alive. Someone paid for a false memorial. The signature on the receipt belongs to Evelyn.',
 options:['Play the recording for Evelyn','Keep a second copy with Tomas'],outcomes:['She cries before the first note. She knew.','Tomas finds a timestamp that predates the memorial.'],hook:'Every clock in Prague stops at the same hour.'},
{city:'Prague',title:'The borrowed hour',rooms:['Clock square','Dial workshop','Mirror tower'],files:['Clocks','Bell','Access log','Copy'],artifact:'Lens dial',word:'FIVE',
 sky:0x756693,stone:0xc69976,trim:0x423854,accent:0x315e65,
 intro:'The dial shows an impossible city. Every person remembers the same childhood. One clock still tells the truth.',
 talks:['Evelyn • “I sent a copy of every route. They promised me Theo’s address.”','Inez • “One voice at the reference dial would overwrite all the others.”','Tomas • “The team deserves the truth. Evelyn deserves to be heard.”'],
 prompts:['Identify the hour','Identify the courier'],secret:'Theo’s last message reads “I left by choice. Stop searching for me.”',
 twist:'Evelyn admits passing the routes to Eclipse. The Engine can replace the world’s memories with one account of the past.',
 options:['Forgive Evelyn and keep her close','Require a second witness'],outcomes:['Evelyn shares her private archive.','Tomas countersigns every page from now on.'],hook:'Two identical keys arrive from Tokyo. Each claims the other is false.'},
{city:'Tokyo',title:'The two chairs',rooms:['Neon crossing','Bell archive','Split chamber'],files:['Negative','Register','Signatures','Offices'],artifact:'Split key',word:'HOUSES',
 sky:0x1d1b46,stone:0x384365,trim:0xf5539b,accent:0x1eb7ba,
 intro:'The Meridian chair and the head of Eclipse are shown meeting at opposite ends of a table. Both cast the same shadow.',
 talks:['Theo • “I disappeared on purpose. I was the last person who knew the final track.”','Seven • “The woman who hired me signed the order with an unbroken circle.”','Evelyn • “I spent years finding you. You could have sent one word.”'],
 prompts:['Read the chair’s seal','Count the offices'],secret:'The negative shows Mara Venn wearing both insignia. The evidence can survive a public hearing.',
 twist:'Noon is Mara Venn. She leads both organizations. Every recovered page brought her closer to rewriting the disaster that killed her son.',
 options:['Warn the five houses quietly','Give Tomas the negative'],outcomes:['The five houses agree to meet.','Tomas prepares a public hearing.'],hook:'A sixth delegate requests a seat in Athens. Its voice is a perfect echo.'},
{city:'Athens',title:'The witness drum',rooms:['Marble steps','Gear house','Hall of voices'],files:['Pointers','Return','Voices','Roll call'],artifact:'Witness drum',word:'MUST',
 sky:0x88bada,stone:0xffedcc,trim:0x91755c,accent:0x265e96,
 intro:'Six voices claim to have written the atlas. The drum can replay the signing only when its three pointers meet.',
 talks:['Theo • “Count a whole turn, then another. Forget zero.”','Inez • “I heard that cough twice. Listen to the pauses.”','Mara • “Would you leave your son in a memory if you could bring him home?”'],
 prompts:['Align all three pointers','Count the founding houses'],secret:'A scratch on the final groove repeats the third witness’s hesitation.',
 twist:'The sixth voice is a copy. Five displaced families wrote the atlas together. They separated its pages so no single keeper could speak for everyone.',
 options:['Bring Theo to the council','Bring the witnesses to testify'],outcomes:['Theo agrees to return.','The witnesses demand an open council.'],hook:'The drum speaks one last word. Geneva.'},
{city:'Geneva',title:'The last witness',rooms:['Lake promenade','Binding room','Round table'],files:['Restoration','Mount','Bindings','Clasp'],artifact:'Concordance clasp',word:'AGREE',
 sky:0x9fc8db,stone:0xe1e3de,trim:0x526782,accent:0x28615f,
 intro:'The Engine wakes beneath the lake. Mara offers you a world in which nobody you love was ever lost. The second passenger asks for a vote.',
 talks:['Theo • “Rome first. Athens second.”','Evelyn • “If I get to remember my brother, you get to remember what I did.”','Mara • “One voice. One past. No more grief. You only have to turn the key.”'],
 prompts:['Set the two dials','Complete the binding'],secret:'The missing station still holds a second passenger who remembers every version of you.',
 twist:'Ada Sel bound five independent witness tracks into the Codex. Mara wants to replace them with hers. The clasp gives you one final decision.',
 options:['Return the tracks to the houses','Turn the single-voice key'],outcomes:[],hook:''}];
function savedCases(){
  const h={};
  if(save.northstar?.complete)h[2]=[save.northstar.contact,!!save.northstar.rubbing];
  for(const [n,f] of Object.entries(save.atlas||{}))if(f.choice)h[n]=[f.choice,!!f.photo];
  return h;
}
function atlasMenu(){
  const buttons=itinerary.slice(3).map((c,i)=>[(i+3)+'  /  '+c.city+'  ·  '+(save.atlas?.[i+3]?c.artifact:c.title),()=>{destination=i+3;railHome()}]);
  letter('MERIDIAN    /    03 – 12','World chapters','Choose a city to start there or replay a case. One to four players. A shared room can continue to the next city together.',[...buttons,['Back']]);
}
let destination=2;
$('atlasStart').onclick=()=>{audioInit();atlasMenu()};
function loadCase(n){
  rail.chapter=n;rail.episode=n>2?itinerary[n]:null;
  if(n>2){
    exhibits=rail.episode.files;
    carriage=rail.episode.rooms.map((t,i)=>'0'+(i+1)+' • '+t);
  }
}
function arrival(){
  const {episode:c,seat,chapter,view:v}=rail;
  const prior=v.history[chapter-1];
  const link=prior?(chapter===3?(prior[0]==='Tomas'?'Tomas got you into the Paper Court.':'Evelyn left a notebook on the doorstep.'):itinerary[chapter-1].outcomes[+(prior[0]==='Tomas')]):'';
  letter('CHAPTER '+chapter+'   /   '+c.city.toUpperCase(),c.title,
    (link?link+'\n\n':'')+c.intro+'\n\n'+specialties[seat]+' • Walk to gold markers and use E. Publish four reports across three locations. Open Case for roles and clues. Follow the central path to travel.',[['Investigate']]);
}
function nextStop(){
  const r=rail;
  if(r.chapter===12)return [];
  return [['Continue to '+itinerary[r.chapter+1].city,()=>{
    if(r.view.crew[0].id===r.seat)sendRail('next');
    else letter('CREW','Waiting for the lead','Ask '+crewName(r.view.crew[0].id)+' to continue for the group.',[['Close']]);
  }]];
}
function atlasEnding(v){
  const h=v.history;
  if(v.choice==='Tomas')return ['One perfect morning','The city wakes without grief. Mara’s son runs across the square. Nobody remembers the five archivists. On the empty platform, your duplicate writes down every name.'];
  const truth=h[4]?.[0]==='Tomas'||h[2]?.[1]||h[10]?.[1];
  const family=h[9]?.[0]==='Evelyn'&&!!h[8];
  if(truth&&family)return ['The restored station','Tomas exposes Noon. Evelyn and Theo share the five tracks among independent witnesses. The vanished station returns. Passenger two steps onto the platform and chooses a new name.'];
  if(truth)return ['The public hearing','Tomas proves the two chairs belonged to Mara. The council seals the Engine in public. A second ticket remains unclaimed.'];
  if(family)return ['Breakfast for three','Theo and Evelyn take the archive apart. Five couriers leave by five doors. At breakfast the next morning Evelyn saves you the last piece of toast.'];
  return ['The sealed atlas','The five houses lock the Engine away. The station fades beneath the lake. The city remembers its own past, but the second ticket stays cold.'];
}
function closeCase(replay){
  const {view:v,episode:c,chapter:n}=rail;
  const first=!replay&&!save.atlas?.[n],reward=600+n*50+(v.photo?100:0);
  const [title,story]=n===12?atlasEnding(v):[c.city+' • '+c.artifact,c.outcomes[+(v.choice==='Tomas')]+'\n\n'+c.hook];
  if(!replay){
    storyTarget(null);trip=1;heat=bustT=footBust=0;angry=false;clearChase();while(cops.length)removeCop(cops[0]);
    save.atlas??={};
    save.atlas[n]={choice:v.choice,photo:v.photo||!!save.atlas[n]?.photo,title,word:c.word};
    if(first){save.cash+=reward;addXP(150)}persist();
  }
  letter('CASE '+n+'   /   '+(first?'$'+reward+'   +150 XP':'ARCHIVE'),title,story+'\n\n'+c.artifact+'   ·   '+c.word,[['Explore '+c.city,()=>cityDrive.open(n-1)],...nextStop(),['View collection',collection],['Free Roam']]);
}
function collection(){
  const items=itinerary.slice(2).map((c,i)=>rail.view.history[i+2]?c.artifact+'   /   '+c.word:null).filter(Boolean);
  letter('CODEX   /   FIELD COLLECTION','Binding words','Meridian Compass   /   TWO\n'+items.join('\n')+'\n\n'+(rail.view.photo?rail.episode.secret:'Look for a hidden record in the first location.'),[['Back',railDesk]]);
}

let rail=null;
const specialties=['Historian','Analyst','Scout','Engineer'];
// 2026-12-25 (Barbara: "midnight museum add names"): crew members show their hardywu.com username with their role
const crewName=(id,v)=>{v=v||(rail&&rail.view);const n=v&&v.names&&v.names[id];return n?n+' ('+specialties[id]+')':specialties[id];};
let exhibits=['Sky log','Key strip','Ticket','Dispatch'];
let carriage=['01 • Observatory','02 • Dining saloon','03 • Mail vault'];
const stationList=[[0,-2.3,-2],[1,2.3,-2],[1,-2.3,1],[2,-2.3,-2]];
const railKey='sirenrun.northstar.v1';
const prevSeat=()=>{try{return JSON.parse(localStorage.getItem(railKey))}catch{return null}};
function field(placeholder,submit){
  const input=document.createElement('input');input.placeholder=placeholder;input.maxLength=280;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit(input.value)}};
  book.insertBefore(input,book.querySelector('button'));input.focus();return input;
}
function railHome(note=''){
  let input;
  const resume=prevSeat();
  letter('MERIDIAN   /   PRIVATE CO-OP',destination===1?'The Midnight Museum':destination===2?'The Northstar Express':itinerary[destination].city+' • '+itinerary[destination].title,
    (note?note+'\n\n':'')+(destination===1?'Orbit Museum → the getaway':destination===2?'London → Florence':itinerary[destination].rooms.join(' → '))+'   ·   1–4 investigators\nStart alone or share your ten-character invite with friends. Each open seat receives different evidence. Resume on this browser within two hours of the room going idle. Hosting again replaces your saved seat.',[
      ...(resume?[['Resume '+resume.code,()=>boardTrain('sync',{...resume,resume:true})]]:[]),
      ['Create a private room',()=>boardTrain('host',{chapter:destination,history:savedCases()})],
      ['Join with invite',()=>boardTrain('join',{code:input.value.trim()})],['Back']]);
  input=field('Invite code',code=>boardTrain('join',{code:code.trim()}));
}
$('trainStart').onclick=()=>{audioInit();destination=2;railHome()};
$('museumCoop').onclick=()=>{audioInit();destination=1;railHome()};
// Midnight Museum co-op (chapter 1 in a Meridian room): everyone walks the museum together, exhibits / the connection /
// the compass rings are shared, the "whom to trust" choice is a crew vote, then the same four-gate relay as Northstar.
function museumCoopStart(view){
  archive={clues:[],coop:true};journalBtn.hidden=false;
  const candidates=entrances.filter(e=>e.id===4&&!insideSolid(e.x+e.s*1.35,e.z+e.c*1.35));
  orbit=candidates.sort((a,b)=>Math.hypot(a.x-GARAGE.x,a.z-GARAGE.z)-Math.hypot(b.x-GARAGE.x,b.z-GARAGE.z))[0];
  trip=9;state='play';document.body.classList.remove('indoors');$('roomExit').textContent='Exit ↗';
  if(!onFoot)goOnFoot('hop out');
  const side=[1.6,-1.6,3.2,-3.2][rail.seat]||0;
  Object.assign(player,{x:orbit.x+orbit.s*3.2+orbit.c*side,z:orbit.z+orbit.c*3.2-orbit.s*side,h:orbit.a+Math.PI,y:0,vx:0,vz:0});camInit=false;
  storyTarget(orbit);museumSync(view);
  letter('01   /   THE MIDNIGHT MUSEUM   ·   CREW','The Midnight Museum',
    '23:41    •    UNKNOWN SENDER    /    KEY 07\n\n“Vanguard here. Eclipse is coming for the Meridian Compass. Meet me at the Orbit Museum. Look for three dates. Trust no one wearing a star.”\n\nYour crew is at the ORBIT door. Press E to go in. Any exhibit a teammate examines counts for everyone. Open Journal to connect the exhibits and set the compass. Share the invite '+rail.code+' with friends — they can join until the compass is taken.',
    [['Enter the museum  →']]);
}
function museumSync(v){
  if(!archive?.coop)return;
  let found=0;for(const i of v.mclues||[])if(!archive.clues.includes(i)){archive.clues.push(i);found++;}
  if(found&&inside?.museum)hintRoom('A teammate found an exhibit • '+archive.clues.length+'/3 • open Journal');
  if(v.mlinked&&!archive.linked){archive.linked=true;if(inside)hintRoom('The crew connected the exhibits • set the compass, oldest to newest');}
  if(v.msolved&&!archive.solved){archive.solved=true;if(inside)hintRoom('A teammate broke the seal • E to take the compass');}
}
function museumVote(){
  archive.taken=true;
  letter('23:58   /   POWER FAILURE   ·   CREW VOTE','The needle points at you.',
    'A voice crackles from the compass. It’s yours, recorded tomorrow.\n\n“Seven lied. The needle tracks its last courier. Don’t give them the route.”\n\nInez pulls off her star badge. Behind it is a Vanguard transmitter. Your phones and her radio all flash the same request.\n\nEvery connected investigator votes. The earliest connected seat breaks a tie.',
    [['Trust Inez',()=>{sendRail('vote','Inez');hintRoom('Vote sent • waiting for the crew')}],['Trust Seven',()=>{sendRail('vote','Seven');hintRoom('Vote sent • waiting for the crew')}]]);
}
function museumFinish(){
  const v=rail.view,side=v.choice,first=!save.eclipse?.done;
  storyTarget(null);trip=1;heat=bustT=footBust=0;angry=false;clearChase();while(cops.length)removeCop(cops[0]);
  const reward=side==='Inez'?650:500;
  if(first){save.eclipse={clues:[0,1,2],linked:true,solved:true,taken:true,side,done:true,reward};save.cash+=reward;addXP(120);}
  persist();
  const east=side==='Inez';
  letter('01   /   '+(first?'CREW COMPLETE   +$'+reward+'   +120 XP':'CASE CLOSED'),'Passenger zero',
    'Meridian Compass   •   Artifact 01\n\n'+(east?'Inez decodes the sender’s seal. Seven works for Eclipse. Vanguard now has the route, and Inez leaves you her radio.':'Seven pays you. Then your phone switches networks. ECLIPSE thanks you for transmitting the route. Inez cuts contact.')+
    '\n\nThe compass opens. A punched ticket slips out.\n\n00:39   /   NORTHSTAR EXPRESS\nPassenger 01   —   YOU\nPassenger 02   —   YOU',
    [['Explore Paris',()=>cityDrive.open(0)],['Board the Northstar together',()=>{if(rail.view.crew[0].id===rail.seat)sendRail('next');else letter('CREW','Waiting for the lead','Ask '+crewName(rail.view.crew[0].id)+' to continue for the group.',[['Close']]);}],['Free Roam']]);
}
async function railRequest(op,data){
  const res=await fetch('/api/siren/meridian/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(9000)});
  const j=await res.json();
  if(!res.ok)throw Object.assign(new Error(j.error),{status:res.status});
  return j;
}
async function boardTrain(op,data={}){
  if(rail)return;
  letter('NORTHSTAR   /   00:39','Checking tickets…','Connecting to the conductor.',[]);
  book.dataset.lock='yes';
  let j;
  try{j=await railRequest(op,data)}catch(e){book.close();return railHome(e.message)}
  book.close();
  const {code,secret,seat,view,seq,gates}=j;
  try{localStorage.setItem(railKey,JSON.stringify({code,secret}))}catch{}
  rail={code,secret,seat,view,seq,gates,queue:[],peers:new Map(),voices:new Map(),phase:'',aid:0,unread:0,log:0,actors:[],cars:[]};
  $('title').classList.remove('on');$('railBar').hidden=false;state='play';trip=10;camInit=false;
  if(view.chapter===1){mountCity(0);rail.chapter=1;rail.episode=null;applyRail(j);if(view.phase==='train')museumCoopStart(view);railPoll();return;}
  goOnFoot('hop out');state='inside';document.body.classList.add('indoors');
  $('roomExit').textContent='Crew';$('roomBar').style.setProperty('--local','#ffce85');
  loadCase(view.chapter||2);trainCar(0);
  applyRail(j);
  if(view.phase==='train'&&rail.episode){arrival();railPoll();return}
  if(view.phase==='train'){
    const side=save.eclipse?.side;
    letter('02   /   THE MERIDIAN CONSPIRACY','Two punched tickets',
      (side==='Seven'?'Seven paid you to lose this envelope. You kept it.':side==='Inez'?'Inez’s radio clicks twice. “Use the compass order.”':'A duplicate museum ticket waits under your name.')+
      '\n\nEvelyn Cross • “I saved you a seat and burnt the toast. Again. Someone booked your name twice.”\n\nNOON  /  Recover the brass shutter before Florence. The station clock will wait while you investigate.\n\nYou are the '+specialties[seat]+'. Walk to gold circles and press E. Use Case to publish your reports and Talk to compare theories. The front door leads to the next carriage.',
      [['Begin investigation']]);
  }
  railPoll();
}
function sendRail(op,v,callback){
  if(!rail||rail.queue.length>=60)return;
  rail.queue.push({op,v,callback,seq:++rail.seq});
}
function trainPosition(){
  return inside?.train?[inside.car,inside.x,inside.z,player.mesh.rotation.y,1]:inside?.museum?[0,inside.x,inside.z,player.mesh.rotation.y,1]:
    [-1,player.x,player.z,player.h,+onFoot];
}
async function railPoll(){
  const r=rail;if(!r)return;
  const a=r.queue[0];
  try{
    const frame=r.frame;r.frame=null;
    const j=await railRequest('sync',{code:r.code,secret:r.secret,pos:trainPosition(),frame,...a});
    if(rail!==r)return;
    if(r.offline&&r.stream)sendRail('mic',true);
    if(a)r.queue.shift();
    r.offline=false;applyRail(j);
    if(j.notice){if(inside)hintRoom(j.notice);else msg(j.notice,3)}
    else if(a?.callback&&j.view.phase==='train')a.callback();
  }catch(e){
    if(rail!==r)return;
    r.offline=true;$('railState').textContent='Reconnecting…';
    if([403,404].includes(e.status)){letter('NORTHSTAR','Room closed',e.message,[['Return to title',()=>location.reload()]]);return}
    console.warn('Northstar',e.message);
  }
  if(rail===r)setTimeout(railPoll,r.offline?1800:r.queue.length?25:r.stream?105:230);
}
function applyRail(j){
  const r=rail,v=r.view=j.view,me=v.crew.find(p=>p.id===r.seat);
  if(v.chapter===1)museumSync(v);
  if(v.chapter&&r.chapter!==v.chapter){
    if(cityDrive.current)cityDrive.close();
    if(r.chapter===1){archive=save.eclipse??={clues:[]};}
    if(book.open)book.close();
    if(inside)leaveInterior();
    if(state==='busted')afterBust();
    if(state==='garage')closeGarage();
    if(footRide)dismountRide();
    if(!onFoot)goOnFoot('hop out');
    r.gates=j.gates;r.phase='';loadCase(v.chapter);
    trip=10;state='inside';document.body.classList.add('indoors');$('roomExit').textContent='Crew';
    trainCar(0);if(rail.episode)arrival();else letter('02   /   THE MERIDIAN CONSPIRACY','Two punched tickets','The whole crew boards the Northstar Express with the compass.\n\nEvelyn Cross • “I saved you a seat and burnt the toast. Again. Someone booked your name twice.”\n\nNOON  /  Recover the brass shutter before Florence.\n\nYou are the '+specialties[r.seat]+'. Walk to gold circles and press E. Use Case to publish your reports and Talk to compare theories.',[['Begin investigation']]);
  }
  $('railState').textContent=r.code+' · '+v.crew.length+'/4';
  if(r.log!==v.chat.length||r.last!==JSON.stringify(v.chat.at(-1))){
    r.log=v.chat.length;r.last=JSON.stringify(v.chat.at(-1));$('railChat').textContent='Talk •';
  }
  const feed=$('railFeed');
  if(feed&&book.open){
    const column=feed.dataset.column;
    const txt=v[column].map(([id,t])=>crewName(id,v)+'  /  '+t).join('\n');
    if(feed.textContent!==txt){feed.textContent=txt;feed.scrollTop=feed.scrollHeight}
    if(column==='chat')$('railChat').textContent='Talk';
  }
  if($('evidenceMap')&&book.open)refreshPins();
  if(r.stream){
    for(const [id,frame] of j.frames)playCrew(id,frame);
    $('railVoice').textContent='Mic on · '+v.crew.filter(p=>p.mic&&p.id!==r.seat).length;
  }
  if(r.phase!==v.phase){
    r.phase=v.phase;
    if(v.phase==='vote')(v.chapter===1?museumVote:voteRail)();
    if(v.phase==='road'||v.phase==='done'){
      if(book.open)book.close();
      if(inside?.train||inside?.museum||v.chapter===1&&v.phase==='road'&&(onFoot||inside)){
        leaveInterior();$('roomExit').textContent='Exit ↗';endFoot('wreckCar');
        Object.assign(player,{x:0,z:0,vx:0,vz:0,y:0});camInit=false;
      }
      if(v.phase==='road'){
        mountCity(v.chapter-1);trip=10;
        Object.assign(player,{x:0,z:(r.seat-1.5)*2.6,h:Math.atan2(r.gates[0][0],r.gates[0][1]),vx:0,vz:0,y:0});camInit=false;
        heat=1.8;angry=true;timeSinceSeen=0;spawnCopNear(35,100,'patrol');
        if(v.chapter===1){trip=10;archive.side=v.choice;letter('GETAWAY   /   '+v.choice.toUpperCase(),v.choice==='Inez'?'Silent running':'The last driver',
          (v.choice==='Inez'?'The crew trusted Inez. “Take the east route. Keep moving.”':'The crew trusted Seven. “Your cars are at the junction. Follow my signal.”')+
          '\n\nDrive through four mint gates through the city. Any driver can take the next gate. Use Case near a stranded teammate to send repairs.',[['Start relay']]);}
        else if(r.episode)letter(r.episode.city.toUpperCase()+'   /   RELAY','The road out',r.episode.outcomes[+(v.choice==='Tomas')]+'\n\nEscape through four mint gates through the city. Any driver can take the next gate.',[['Start relay']]);
        else letter('LONDON   /   THE SWITCH','The station is gone.',
          (v.choice==='Tomas'?'Tomas broadcasts the manifest. A patrol answers in Evelyn’s voice.':'Evelyn hides the manifest. Tomas slides you the keys anyway.')+
          '\n\nThe vanished platform is still calling. Drive through four mint gates. Anyone can collect the next gate. Use Case near a stranded teammate to send repairs.',[['Start relay']]);
      }else{mountCity(v.chapter-1);finishRail()}
    }
  }
  if(v.phase==='road'){
    const [gx,gz]=r.gates[v.gate];storyTarget({x:gx,z:gz});
    if(me.aid>r.aid&&onFoot&&wreckCar){wreckCar.broken=false;wreckCar.health=specOf(save.sel).hp;endFoot('here','Team repair • back on the road')}
  }
  r.aid=me.aid;
}
function railDrive(){
  if(rail.phase!=='road'||onFoot||!route)return;
  if(Math.hypot(player.x-route.x,player.z-route.z)<10&&!rail.queue.some(a=>a.op==='gate'))sendRail('gate',rail.view.gate);
}
function voteRail(){
  const v=rail.view;
  if(rail.episode){
    const c=rail.episode;
    return letter(c.city.toUpperCase()+'   /   CREW VOTE',c.artifact,c.twist+(v.photo?'\n\n'+c.secret:'')+'\n\nEveryone votes. The earliest connected seat breaks a tie.',c.options.map((o,i)=>[o,()=>{sendRail('vote',i?'Tomas':'Evelyn');hintRoom('Vote sent • waiting for crew')}]));
  }
  letter('BRASS SHUTTER   /   PAGE 01','The second passenger',
    'The shutter projects a memory of you boarding in 1889. The other ticket belongs to a recording. A handwritten note under the glass reads “Two voices.”\n\nTomas • “Evelyn signed the dispatch. Publish it.”\nEvelyn • “I know the knot on that envelope. Please. Someone I love is still on this line.”'+
    (v.photo?'\n\nYour rubbing shows two matching seals. One signature may be a copy.':'')+
    '\n\nEvery connected investigator votes. The earliest connected seat breaks a tie.', ['Evelyn','Tomas'].map(n=>[n==='Evelyn'?'Protect Evelyn’s source':'Publish with Tomas',()=>{sendRail('vote',n);hintRoom('Vote sent • waiting for the crew')}]));
}
function finishRail(replay=false){
  if(rail.view.chapter===1)return museumFinish();
  if(rail.episode)return closeCase(replay);
  const v=rail.view;
  const first=!replay&&!save.northstar?.complete;
  if(!replay){
  storyTarget(null);heat=bustT=0;angry=false;clearChase();while(cops.length)removeCop(cops[0]);

  save.northstar={complete:true,contact:v.choice,rubbing:v.photo,artifact:'Brass shutter',words:['TWO','VOICES']};
  if(first){save.cash+=720;addXP(140)}persist();
  trip=1;
  }
  letter('NORTHSTAR   /   '+(first?'+$720   +140 XP':'CASE CLOSED'),'The Florence negative',
    (v.choice==='Tomas'?'Tomas has a friend at the paper court. He puts both your names on the guest list. Evelyn leaves the group call.':'Evelyn gives you her brother’s notebook. One seat at breakfast stays empty. Tomas has gone ahead.')+
    (v.photo?'\n\nIn the rubbing, the two knots are tied by opposite hands. Someone copied the Cross seal.':'')+
    '\n\nYou cleared the second passenger. But in the window of the recorded train stands Evelyn, holding tomorrow’s paper.\n\nThe headline reads “FLORENCE • FIVE ARCHIVISTS MISSING”.',
    [['Explore London',()=>cityDrive.open(1)],...nextStop(),['Open case file',railDesk],['Free Roam']]);
}
function report(n){
  const v=rail.view;
  letter('FILE 0'+(n+1)+'   /   '+(n===0&&!rail.episode?'REAL HISTORY':'FICTIONAL RECORD'),exhibits[n],v.docs[n],
    [...(!v.shared.includes(n)?[['Publish to the team',()=>sendRail('publish',n,()=>hintRoom('Published • '+exhibits[n]))]]:[]),['Close']]);
}
function readStation(n){
  if(rail.view.docs[n])return report(n);
  sendRail('read',n,()=>report(n));
}
function solveRail(){
  const v=rail.view,n=v.locks.length;
  if(n===2&&rail.episode)return letter('ARCHIVE   /   OPEN',rail.episode.artifact,'The second lock clicks. Your reflection is standing on the other side of the case.',[['Recover artifact',()=>sendRail('take')],['Search further']]);
  if(n===2)return letter('MAIL VAULT   /   OPEN','The brass shutter','You hear your own footsteps on the other side of the glass. The shutter is warm.',[['Recover page one',()=>sendRail('take')],['Search further']]);
  const files=n?[2,3]:[0,1];
  if(files.some(i=>!v.shared.includes(i)))return letter('LOCKED','Missing reports','Publish '+files.map(i=>exhibits[i]).join(' and ')+'. Open Case to locate the investigators.',[['Case board',railDesk],['Back']]);
  let input;
  const submit=value=>sendRail('solve',value,()=>{jingle([0,5,12],'triangle',.08);solveRail()});
  letter('LOCK   /   '+(n+1)+' OF 2',rail.episode?rail.episode.prompts[n]:n?'Reassemble the dispatch':'Decode the seal',files.map(i=>v.docs[i]).join('\n\n'),[['Test answer',()=>submit(input.value)],['Back']]);
  input=field('Type your answer',v=>{book.close();submit(v)});
}
function railDesk(){
  if(!rail)return;
  const r=rail,v=r.view;
  if(v.phase==='vote')return voteRail();
  const info=exhibits.map((name,i)=>name+' • '+carriage[stationList[i][0]].split(' • ')[0]+' / '+(v.shared.includes(i)?'shared':v.docs[i]?'private':crewName(v.owners[i],v))).join('\n');
  const buttons=[['Evidence board',pins],['Notebook',()=>conversation('note')],['Branch archive',branches]];
  for(const i of Object.keys(v.docs))buttons.push([exhibits[i]+(v.shared.includes(+i)?'':' • private'),()=>report(+i)]);
  if(v.phase==='road')for(const p of v.crew)if(p.id!==r.seat&&p.foot)buttons.push(['Repair '+crewName(p.id,v),()=>sendRail('repair',p.id)]);
  if(r.episode)buttons.push(['Collection',collection]);
  if(v.phase==='done')buttons.push(['City drive',()=>cityDrive.open(r.chapter-1)],...nextStop());
  if(v.phase==='done')buttons.push(['Final transmission',()=>finishRail(true)]);
  buttons.push(['Close']);
  letter('ROOM   /   '+r.code,crewName(r.seat,v)+'  ·  '+v.locks.length+'/2 locks',info+
    '\n\n'+(v.phase==='train'?'Inspect gold markers. Publish your findings, then solve the locks in area 03.':v.phase==='road'?'Relay • '+v.gate+'/4 gates.':r.episode?r.episode.artifact+' • '+r.episode.word:'Codex 01 • Brass shutter. TWO VOICES. Contact • '+v.choice)+
    (v.photo?'\n'+(r.episode?.secret||'Rubbing • Two knots, opposite hands.'):'')+'\nCrew • '+v.crew.map(p=>crewName(p.id,v)).join(', '),buttons);
  for(const b of book.querySelectorAll('button'))b.className='railTab';
}
function branches(){
  letter('MERIDIAN CODEX   /   FICTION','The five houses',
  '1204   •   Five harbor families draw an atlas of forgotten travelers. In 1481 the binders scatter its pages. Eclipse begins its own search in 1492.\n\nAxiom / Prague • instrument makers. Spiral.\nArcanum / Florence • translators. Open eye.\nVanguard / Venice • navigators. Star.\nCipher / Tokyo • couriers. Split key.\nMeridian / Geneva • mediators. Circle.\n\nEvelyn Cross, Cipher • Your friend knows the train by heart. She says she has never ridden it.\nTomas Reed, rival • His grandmother was blamed for losing a station.',[['Back',railDesk]]);
}
function conversation(column){
  let input;
  const post=t=>{if(t.trim()){sendRail(column,t);input.value=''}};
  letter('PRIVATE CREW   /   '+rail.code,column==='chat'?'Team radio':'Shared notebook','Use call signs. Keep personal information out of room messages.',[['Close']]);
  input=field('Write and press Enter',post);
  const feed=document.createElement('div');feed.id='railFeed';feed.className='transcript';feed.dataset.column=column;
  feed.textContent=rail.view[column].map(([i,t])=>crewName(i)+'  /  '+t).join('\n');
  input.before(feed);feed.scrollTop=feed.scrollHeight;
  const send=document.createElement('button');send.textContent='Send';send.onclick=()=>post(input.value);input.after(send);
}
function pins(){
  letter('SHARED   /   NO AUTO-SOLVE','Evidence board','Drag published cards. Tap two cards to connect them or remove their link.',[['Back',railDesk]]);
  const area=document.createElement('div');area.id='evidenceMap';area.className='railboard';book.querySelector('button').before(area);
  area.selected=null;refreshPins();
}
function refreshPins(){
  const area=$('evidenceMap'),v=rail.view;
  const key=JSON.stringify([v.pins,v.shared,v.links]);
  if(area.drag||area.snapshot===key)return;
  area.snapshot=key;area.replaceChildren();
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');area.append(svg);
  for(const [i,j] of v.links){
    const line=document.createElementNS(svg.namespaceURI,'line');
    for(const [n,k] of [[i,1],[j,2]]){
      line.setAttribute('x'+k,(v.pins[n][0]+11)+'%');line.setAttribute('y'+k,(v.pins[n][1]+8)+'%');
    }
    line.setAttribute('stroke','#f7bc64');line.setAttribute('stroke-width',2);svg.append(line);
  }
  for(const n of v.shared){
    const b=document.createElement('button');area.append(b);b.textContent=exhibits[n];
    let [x,y]=v.pins[n];const move=()=>{b.style.left=x+'%';b.style.top=y+'%'};move();
    b.onpointerdown=e=>{area.drag=true;b.setPointerCapture(e.pointerId)};
    b.onpointermove=e=>{if(!b.hasPointerCapture(e.pointerId))return;
      const a=area.getBoundingClientRect();x=Math.round(clamp((e.clientX-a.left)/a.width*100-11,0,78));y=Math.round(clamp((e.clientY-a.top)/a.height*100-8,0,80));move()};
    b.onpointercancel=()=>{area.drag=false;area.snapshot=null};
    b.onpointerup=()=>{area.drag=false;
      if(Math.abs(x-v.pins[n][0])+Math.abs(y-v.pins[n][1])>3)sendRail('pin',[n,x,y]);
      else if(area.selected==null){area.selected=n;b.style.outline='2px solid gold'}
      else{if(area.selected!==n)sendRail('link',[area.selected,n]);area.selected=null;area.snapshot=null;refreshPins()}
    };
  }
}
$('railDesk').onclick=railDesk;$('railChat').onclick=()=>conversation('chat');
// Short mono frames travel over the same authenticated room connection as
// the game. Frames are transient and never enter the notebook or save file.
function playCrew(id,data){
  const r=rail,ctx=r.audio;if(!ctx||!r.stream)return;
  const bytes=atob(data),samples=new Int16Array(Uint8Array.from(bytes,c=>c.charCodeAt(0)).buffer);
  const buffer=ctx.createBuffer(1,samples.length,16000);
  const wave=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)wave[i]=samples[i]/32768;
  const source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
  const start=Math.max(ctx.currentTime+.035,r.voices.get(id)||ctx.currentTime+.29);
  if(start>ctx.currentTime+1)return;
  source.start(start);r.voices.set(id,start+buffer.duration);
}
function muteCrew(){
  if(!rail)return;
  rail.stream?.getTracks().forEach(t=>t.stop());rail.stream=null;
  rail.encoder?.disconnect();rail.audio?.close();rail.audio=null;rail.voices.clear();rail.frame=null;
  sendRail('mic',false);$('railVoice').textContent='Mic off';
}
$('railVoice').onclick=()=>{
  if(rail.stream)return muteCrew();
  letter('LIVE AUDIO','Enable room voice?',
    'Your microphone will be sent through the game server to teammates who also enable voice. Audio is briefly buffered for playback. Use trusted rooms and headphones. Tap Mic on to disconnect.',[['Enable microphone',async()=>{
      const r=rail;
      try{
        const ctx=r.audio=new AudioContext({sampleRate:16000});
        await ctx.resume();
        const work=`class Frames extends AudioWorkletProcessor {
          constructor(){super();this.frame=new Int16Array(3200);this.i=0}
          process(inputs){
            if(inputs[0][0])for(const sample of inputs[0][0]){
              this.frame[this.i++]=32767*Math.max(-1,Math.min(1,sample));
              if(this.i===3200){this.port.postMessage(this.frame);this.i=0}
            }
            return true;
          }
        }registerProcessor('voice-frames',Frames)`;
        const url=URL.createObjectURL(new Blob([work],{type:'text/javascript'}));
        try{await ctx.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
        r.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
        const encoder=r.encoder=new AudioWorkletNode(ctx,'voice-frames');
        encoder.port.onmessage=e=>{if(r.stream&&r.encoder===encoder)r.frame=btoa(String.fromCharCode(...new Uint8Array(e.data.buffer)))};
        ctx.createMediaStreamSource(r.stream).connect(encoder);encoder.connect(ctx.destination);
        sendRail('mic',true);$('railVoice').textContent='Mic on';
      }catch(e){muteCrew();letter('AUDIO','Microphone unavailable','Use Talk for team messages.',[['Close']])}
    }],['Cancel']]);
};
window.addEventListener('pagehide',muteCrew);
function railActors(dt){
  if(!rail)return;
  const r=rail;
  const here=inside?.train?inside.car:inside?.museum?0:-1,away=inside&&!inside.train&&!inside.museum;
  for(const [id,actor] of r.peers)if(!r.view.crew.some(p=>p.id===id&&p.car===here)||away)actor.visible=false;
  for(const p of r.view.crew){
    if(p.id===r.seat||p.car!==here||away)continue;
    const foot=!!p.foot;
    let m=r.peers.get(p.id);
    if(!m||m.userData.walker!==foot){
      m?.removeFromParent();
      m=foot?(r.actors[p.id]??=makeBandit(['chef','granny','skater','prankkid'][p.id])):(r.cars[p.id]??=makeCar('sport',0x1cb7bb,0xffbc31));
      r.peers.set(p.id,m);m.userData.walker=foot;m.visible=false;
    }
    const parent=inside?.world||scene;
    if(parent!==m.parent)parent.add(m);
    const dist=Math.hypot(m.position.x-p.x,m.position.z-p.z);
    const f=m.visible&&dist<18?1-Math.exp(-dt*12):1;
    m.visible=true;m.position.x+=(p.x-m.position.x)*f;m.position.z+=(p.z-m.position.z)*f;
    m.position.y=inside?0:heightAt(p.x,p.z);m.rotation.y=p.h;
    if(foot)animateCrew(m,performance.now()/1000,Math.min(dist,1)*Math.sin(performance.now()*.011));
  }
}
function trainCar(n,back=false){
  const r=rail;
  if(!r.suites)r.suites=[];
  inside=r.suites[n]??=buildTrain(n);
  inside.world.add(player.mesh);player.mesh.visible=true;inside.x=[0,.78,-.78,1.55][r.seat];inside.z=back?-3.35:3.42;
  inside.yaw=back?Math.PI:0;inside.pitch=r.episode&&n===0?.285:0;inside.drag=null;
  $('placeName').textContent=carriage[n];$('viewMode').textContent=inside.first?'Third person':'First person';
  hintRoom('E at gold circles • '+specialties[r.seat]);
  roomFrame(0);
}
function buildTrain(car){
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.04,75);
  world.background=new THREE.Color(0x14293e);
  const blocks=[],actions=[],ticks=[],cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24);
  const mats=new Map(),textures=[];
  function shape(geo,x,y,z,w,h,d,color,glow=false){
    const key=color+'-'+glow;
    if(!mats.has(key))mats.set(key,glow?new THREE.MeshBasicMaterial({color}):std({color,roughness:.48}));
    const m=new THREE.Mesh(geo,mats.get(key));m.position.set(x,y,z);m.scale.set(w,h,d);world.add(m);return m;
  }
  const box=(...a)=>shape(cube,...a),round=(...a)=>shape(cyl,...a);
  const wood=[0x57392c,0x5a212e,0x193249][car],felt=[0x074445,0x7b2237,0x17365c][car],gold=0xe6b261,ink=0x101827,linen=0xffe4ae;
  function solid(x,z,w,d){blocks.push({x,z,w:w/2+.31,d:d/2+.31})}
  function point(x,z,title,use,range=1.63){
    const marker=round(Math.abs(x)===2.3?Math.sign(x)*1.66:x,.041,z,.32,.028,.32,gold,true);
    actions.push({x,z,title:typeof title==='string'?()=>title:title,use,range,marker});
  }
  function sign(x,y,z,text,flip=false){
    const map=canvasTex(512,96,c=>{c.fillStyle='#102027';c.fillRect(0,0,512,96);c.fillStyle='#ffe293';c.fillRect(0,0,512,4);c.fillRect(0,92,512,4);c.font='bold 42px Georgia';c.textAlign='center';c.fillText(text,256,62,494)});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(2.95,.55),new THREE.MeshBasicMaterial({map}));
    m.position.set(x,y,z);if(flip)m.rotation.y=Math.PI;world.add(m);textures.push(map,m.geometry,m.material);
  }
  if(rail.episode){
    const {episode:c,chapter:n}=rail,{stone,trim,accent}=c;
    const outdoor=car===0,nightCity=n===10,water=[4,7,12].includes(n);
    world.background=new THREE.Color(outdoor?c.sky:0x11192c);
    world.add(new THREE.HemisphereLight(outdoor?0xffecdc:0xffdfa2,0xabacc9,outdoor?1.85:1.41));
    const sun=new THREE.DirectionalLight(0xffd5a0,1.55);sun.position.set(4,9,6);world.add(sun);
    const sphere=new THREE.SphereGeometry(1,24,16),arch=new THREE.TorusGeometry(1,.124,9,28,Math.PI);
    const cone=new THREE.ConeGeometry(1,1,8),ring=new THREE.TorusGeometry(1,.09,8,36);
    textures.push(sphere,arch,cone,ring);
    function dome(x,y,z,r){
      round(x,y,z,r,.94*r,r,stone);
      shape(sphere,x,y+.4*r,z,r,1.16*r,r,trim);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        round(x+Math.sin(a)*r,y,z+Math.cos(a)*r,.063*r,1.04*r,.063*r,linen);
      }
      round(x,y+1.71*r,z,.18*r,.47*r,.18*r,linen);
      shape(cone,x,y+2.1*r,z,.25*r,.44*r,.25*r,gold);
    }
    function column(x,z,h=4.6){
      round(x,h*.5,z,.23,h,.23,stone);
      for(const y of [.21,h-.18]){box(x,y,z,.76,.36,.76,stone);round(x,y+.2,z,.33,.085,.33,gold)}
      solid(x,z,.54,.54);
    }
    function clockface(x,y,z){
      const face=round(x,y,z,1.32,.14,1.32,ink);face.rotation.x=Math.PI/2;
      shape(ring,x,y,z+.1,1.29,1.29,1.29,gold,true);
      for(let k=0;k<12;k++){const a=k*Math.PI/6;box(x+Math.sin(a)*1.07,y+Math.cos(a)*1.07,z+.14,.065,.2,.04,linen,true).rotation.z=-a}
      box(x,y+.44,z+.18,.07,.91,.08,gold,true);
    }
    box(0,-.2,0,16,.34,13,trim);
    for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)box(i*1.44,-.049,j*1.44,1.426,.091,1.426,(i+j)%2?stone:linen);
    if(!outdoor)box(0,.01,0,2.86,.022,12.9,accent);
    for(const s of [-1,1]){
      box(s*1.32,.028,0,.05,.018,13,gold);
      for(const z of [-5.72,-2.85,0,2.85,5.72])column(s*5.42,z);
      box(s*5.42,4.76,0,.83,.38,13,trim);
      if(!outdoor){
        box(s*7.7,2.95,0,.3,6,13,trim);
        for(const z of [-4,0,4]){
          box(s*7.45,2.64,z,.19,4.1,3.3,ink);
          for(let j=0;j<5;j++){
            box(s*7.18,.68+j*.74,z,.65,.1,3.2,stone);
            for(let k=0;k<7;k++)box(s*7.14,1+j*.74,z+(k-3)*.42,.48,.46+((k+j)%3)*.08,.38,[gold,accent,trim,stone][(j+k+n)%4]);
          }
        }
      }
      if(outdoor){
        if(water)box(s*10,-.37,0,4.4,.28,32,0x168b9c);
        for(let j=-3;j<=3;j++){
          const h=4+((j+4)*n)%6,x=s*(water?14:10);
          box(x,h*.5-1,j*3.55,3.42,h+2,3.44,[trim,stone,accent][(j+3)%3]);
          for(let k=0;k<h-2;k+=2)box(x-s*1.72,1.5+k,j*3.55,.1,1.1,1.45,nightCity?0x65edff:ink,nightCity);
          shape(cone,x,h+.62,j*3.55,2.6,1.57,2.6,trim);
        }
      }
      for(const x of [-4.2,4.2])box(x,2.4,s*6.52,5.51,4.85,.42,outdoor?stone:trim);
      box(0,2,s*6.52,3.1,4,.24,ink);box(0,1.72,s*6.33,2.61,3.39,.16,accent);
      for(const dx of [-1.4,1.4])box(dx,1.62,s*6.17,.16,3.24,.22,linen);
      shape(arch,0,3.16,s*6.16,1.42,1.42,1.42,linen);
      const dest=car-s;
      sign(0,2.82,s*6.09,carriage[dest]||c.city.toUpperCase(),s===1);
      if(carriage[dest])point(0,s*5.25,'Go to '+carriage[dest],()=>trainCar(dest,s===1));
      for(const x of [-4.25,4.25]){
        box(x,2.53,s*6.23,1.9,2.58,.14,accent);
        shape(arch,x,3.65,s*6.08,.99,.97,.97,linen);
        for(const dx of [-1,0,1])box(x+dx*.98,2.48,s*6.09,.1,2.39,.12,linen);
      }
    }
    if(outdoor){
      if([3,4,7,8].includes(n)){
        box(0,3.49,-23,10,7,6,stone);dome(0,7.35,-23,3.53);
        for(let k=0;k<7;k++)box(k*1.3-3.9,5.58,-19.9,.46,1.77,.17,accent);
        for(const x of [-6,6]){
          box(x,5.4,-22,2.24,10.8,2.24,stone);
          for(let k=0;k<5;k++)box(x,1.8+k*2,-22,2.48,.18,2.48,trim);
          for(const dx of [-.43,.43])box(x+dx,9.04,-20.83,.47,1.24,.09,ink);
          shape(cone,x,12,-22,1.72,2.74,1.72,trim);
        }
      }else if(n===6){
        for(const x of [-7,4])shape(cone,x,5,-17,10,12,10,stone).geometry=pyramidShape();
      }else if(n===9||n===12){
        box(0,6,-11,5,12,5,trim);clockface(0,8,-8.41);shape(cone,0,15,-11,3.9,6.3,3.9,accent);
      }else if(n===10){
        for(let j=-4;j<=4;j++){
          const h=10+Math.abs(j*7)%13;
          box(j*3,h/2,-14,2.8,h,4,ink);
          for(let k=0;k<h;k+=2)box(j*3,k,-11.95,2.28,.23,.13,j%2?accent:trim,true);
        }
      }else{
        for(let j=-3;j<=3;j++)round(j*2.3,5,-13,.66,10,.66,stone);
        box(0,10,-13,17,.94,4,stone);shape(cone,0,12,-13,9,4,9,trim);
      }
    }else{
      box(0,6,0,16,.34,13,ink);
      for(const z of [-4,0,4]){
        round(0,5.46,z,.03,1.14,.03,gold);
        shape(ring,0,4.96,z,1,1,1,gold,true).rotation.x=Math.PI/2;
        const l=new THREE.PointLight(0xffce87,18,9,1.45);l.position.set(0,4,z);world.add(l);
      }
      if(n===9)clockface(4,3,-5.91);
      if(n===8)for(let j=0;j<11;j++)round(-4.55,.9+j*.13,-4+j*.35,.13,1.8+j*.26,.13,gold);
      if(n===3&&car===1){
        shape(ring,0,4.37,-5.93,1.55,.73,.75,gold,true);
        shape(sphere,0,4.37,-5.95,.57,.57,.32,accent);
      }
    }
    function pyramidShape(){const p=new THREE.ConeGeometry(1,1,4);textures.push(p);return p}
    // Landmarks and exhibits sit outside the central walkable lane.
    if(outdoor){
      for(const s of [-1,1]){
        for(const z of [-4.6,1.58,4.55]){
          round(s*4.4,.45,z,.48,.9,.48,trim);solid(s*4.4,z,.88,.88);
          round(s*4.4,.89,z,.54,.16,.54,gold);
          if(n===3||n===4||n===5||n===11){
            shape(sphere,s*4.4,1.96,z,.43,1.34,.43,0x234934);
            shape(cone,s*4.4,3.01,z,.29,1,.29,0x234934);
          }else{
            round(s*4.4,1.68,z,.061,1.58,.061,ink);
            shape(sphere,s*4.4,2.59,z,.29,.39,.29,0xffd677,true);
            shape(cone,s*4.4,3,z,.4,.44,.4,ink);
          }
        }
        for(const y of [.32,1.03,4.04,4.78])box(s*4.24,y,-6.25,5.48,.13,.25,n===3?accent:trim);
        for(let j=0;j<6;j++)box(s*(1.77+j*.94),.68,-6.24,.74,.49,.14,trim);
        if(n===3||n===4){
          for(const z of [-4.22,-1.4,1.4,4.22]){
            const a=shape(arch,s*5.42,3.18,z,1.42,1.42,1.42,stone);a.rotation.y=Math.PI/2;
          }
          box(s*5.42,4.46,0,.84,.12,13,accent);
        }
      }
      if(n===3){
        for(const s of [-1,1]){
          for(let k=0;k<5;k++){
            const x=s*(1.74+k*.97);
            box(x,3.31,-6.05,.88,.57,.095,k%2?accent:trim);
            shape(ring,x,3.3,-5.94,.17,.17,.15,linen);
          }
        }
        for(let j=0;j<11;j++){
          const a=j*Math.PI/10;
          const b=box(1.46*Math.cos(a),3.18+1.46*Math.sin(a),-5.99,.32,.29,.23,j%2?accent:linen);b.rotation.z=a;
        }
      }
      if(n===4||n===7){
        for(const s of [-1,1]){
          box(s*6.85,-.06,0,2.8,.08,13,0x147d9e);
          box(s*5.48,.17,0,.21,.34,13,stone);solid(s*6.84,0,2.64,13);
          const boat=shape(sphere,s*6.8,.18,0,.68,.38,2.5,ink);
          ticks.push((dt,r)=>{boat.position.z=s*2.2*Math.sin(r.t*.48);boat.position.y=.19+.06*Math.cos(r.t*1.4)});
        }
      }
    }
    if(car===1){
      for(const s of [-1,1]){
        box(s*4.3,.54,2.65,1.1,1.08,2.28,trim);solid(s*4.3,2.65,1.1,2.28);
        box(s*4.3,1.12,2.65,1.25,.11,2.38,gold);
        for(let k=0;k<3;k++)box(s*4.3,1.22+k*.19,2.62,.79,.17,1.2,k%2?linen:accent).rotation.y=.11*k;
      }
      if(n===3){
        box(3.03,2.17,1.88,2.19,2.8,.21,trim);solid(3.03,1.88,2.19,.25);
        box(3.03,2.17,2.03,1.97,2.59,.11,0x689ca6);
        shape(arch,3.03,3.42,1.92,1.03,1.04,1,trim);
        sign(3.03,2.32,2.13,'N E P O');
        const glass=world.children.at(-1);glass.scale.x=.59;
        sign(3.03,2.32,2.13,'O P E N');
        const reverse=world.children.at(-1);reverse.scale.x=.59;reverse.visible=false;
        point(2.3,2.85,'Tilt the paper mirror',()=>{
          glass.visible=!glass.visible;reverse.visible=!glass.visible;
          hintRoom(reverse.visible?'Read the reflection from the far edge':'Original folio • read it backwards');
          tone(780,.12,'triangle',.06);
        });
      }
      if(n===4||n===11||n===5||n===9){
        for(let i=0;i<3;i++){
          const wheel=shape(ring,3.74,2,1.09,.86-i*.19,.86-i*.19,.9,i%2?accent:gold);
          ticks.push((dt,r)=>wheel.rotation.y=Math.sin(r.t/(i+1)));
        }
      }
    }
    for(const [idx,[zone,x,z]] of stationList.entries())if(zone===car){
      const dx=Math.sign(x)*2.99;
      box(dx,.58,z,1.44,1.16,1.18,trim);solid(dx,z,1.44,1.18);
      box(dx,1.18,z,1.62,.12,1.29,gold);
      const paper=box(dx,1.49,z,1,.071,.75,linen,true);
      paper.rotation.x=.35;
      for(let j=0;j<3;j++)box(dx,1.55-j*.047,z-.06+j*.13,.64,.024,.037,ink);
      sign(dx,.76,z+.61,exhibits[idx]);world.children.at(-1).scale.set(.51,.8,1);
      point(x,z,()=>exhibits[idx]+' • '+(rail.view.shared.includes(idx)?'read':crewName(rail.view.owners[idx])),()=>readStation(idx));
    }
    if(!car){
      box(3,.45,2,1.62,.9,1.32,trim);solid(3,2,1.62,1.32);
      for(const dx of [-.55,.55])box(3+dx,.46,2,.09,.97,1.36,gold);
      point(2.3,2,'Search the traveling chest',()=>sendRail('photo',0,()=>letter('SECRET   /   '+c.city,'A hidden record',c.secret,[['File it']])));
    }
    if(car===2){
      round(3,.7,-2,.76,1.4,.76,ink);solid(3,-2,1.52,1.52);
      round(3,1.41,-2,.83,.12,.83,gold);
      const jewel=new THREE.Group();world.add(jewel);jewel.position.set(3,2.2,-2);
      function gem(geo,x,y,z,w,h,d,mat=gold){
        const obj=shape(geo,x,y,z,w,h,d,mat,true);jewel.add(obj);return obj;
      }
      if(n===3||n===4||n===5||n===9){
        gem(ring,0,0,0,.53,.53,.46);
        const count=n===3?0:n===4?8:n===5?13:12;
        for(let i=0;i<count;i++){
          const a=i*2*Math.PI/count;
          gem(cube,.44*Math.cos(a),.44*Math.sin(a),0,n===4?.81:.18,.05,.08).rotation.z=a;
        }
        if(n===3)gem(sphere,0,0,0,.47,.47,.078,0x69b8cc);
        if(n===9)gem(cube,0,.18,.16,.07,.42,.06);
      }else if(n===6){
        gem(cyl,0,-.27,0,.41,.22,.41);
        for(let i=0;i<6;i++)gem(sphere,Math.cos(i*1.05)*.25,.07,Math.sin(i*1.05)*.25,.2,.31,.2,0xf14c63);
      }else if(n===7)gem(cone,0,0,0,.41,1.12,.41).rotation.z=1.17;
      else if(n===10||n===12){
        gem(ring,0,.25,0,.28,.28,.23);gem(cube,0,-.24,0,.11,.57,.13);
        for(const y of [-.32,-.52])gem(cube,.11,y,0,.29,.086,.13);
      }else{
        gem(cyl,0,0,0,.37,.88,.37,trim);
        for(const y of [-.46,0,.46])gem(cyl,0,y,0,.42,.08,.42);
      }
      const cradle=shape(ring,3,2.2,-2,.8,.8,.8,accent);
      ticks.push((dt,r)=>{jewel.rotation.y=r.t;jewel.position.y=2.2+.09*Math.sin(r.t*2);cradle.rotation.x=rail.view.locks.length*.6});
      point(2.3,-2,()=>rail.view.locks.length===2?'Recover '+c.artifact:'Solve the two locks',solveRail);
    }
    const person=makeBandit(['inez','skater','chef'][(n+car)%3]);world.add(person);person.position.set(-2.75,0,-4.52);solid(-2.75,-4.52,.7,.7);
    ticks.push((dt,r)=>{animateCrew(person,r.t);person.rotation.y=Math.atan2(r.x+2.75,r.z+4.52)});
    point(-2.1,-4.32,'Talk to the witness',()=>letter(c.city.toUpperCase(),'Witness account',c.talks[car],[['Continue']]));
    const token=new THREE.Group();token.visible=false;
    return {world,cam,blocks,actions,ticks,train:true,car,door:{a:0},token,shadow:round(0,.046,0,.48,.018,.48,ink),t:0,step:0,first:true,
      dispose(){for(const m of [...mats.values(),cube,cyl,...textures])m.dispose()}};
  }
  world.add(new THREE.HemisphereLight(0xffecd6,0xb2b8eb,1.65));
  box(0,-.09,0,8,.18,13,wood);box(0,.016,0,2.82,.028,13,felt);
  box(0,4.47,0,8,.15,13,wood);
  for(const s of [-1,1]){
    box(s*1.32,.035,0,.044,.019,13,gold);
    box(s*3.92,.61,0,.19,1.22,13,wood);box(s*3.92,3.94,0,.19,1.18,13,wood);
    solid(s*4.45,0,1.25,15);
    for(const y of [1.22,3.36,4.21])box(s*3.77,y,0,.16,.068,13,gold);
    for(let z=-6;z<=6;z+=3){
      box(s*3.83,2.38,z,.24,2.4,.32,wood);
      box(s*3.68,2.38,z,.06,2.26,.063,gold);
    }
    box(0,2.21,s*6.46,8,4.42,.18,wood);
    for(const x of [-1.14,1.14])box(x,1.71,s*6.29,.12,3.44,.16,gold);
    box(0,1.72,s*6.3,2.18,3.42,.17,ink);
    box(0,2.16,s*6.18,1.47,1.31,.08,0x2e5262);
    for(const x of [-.16,.16])box(x,1.19,s*6.11,.075,.55,.08,gold);
    const dest=car-s;
    sign(0,3.79,s*6.18,carriage[dest]||(!car?'NORTHSTAR':'MAIL VAULT'),s===1);
    if(carriage[dest])point(0,s*5.21,'Enter '+carriage[dest],()=>trainCar(dest,s===1));
  }
  for(const z of [-4,0,4]){
    round(0,4.02,z,.046,.84,.046,gold);round(0,3.67,z,.55,.24,.55,linen,true);
    round(0,3.51,z,.61,.062,.61,gold);
    const lamp=new THREE.PointLight(0xffc373,12,8,1.5);lamp.position.set(0,3.34,z);world.add(lamp);
  }
  // A continuous alpine panorama with faster foreground silhouettes.
  for(const s of [-1,1])for(let layer=0;layer<2;layer++){
    const map=canvasTex(1024,256,c=>{
      if(!layer){const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#16305f');g.addColorStop(.7,'#f09b81');g.addColorStop(1,'#162846');c.fillStyle=g;c.fillRect(0,0,1024,256)}
      for(let i=0;i<48;i++){
        const x=i*23-10,h=layer?20+i*67%67:100+i*47%86;
        c.fillStyle=layer?'#071526':'#2a4162';c.beginPath();c.moveTo(x-46,256);c.lineTo(x,256-h);c.lineTo(x+46,256);c.fill();
        if(!layer){c.fillStyle='#a3cad7';c.beginPath();c.moveTo(x-9,256-h*.8);c.lineTo(x,256-h);c.lineTo(x+9,256-h*.8);c.fill()}
        else{c.fillStyle='#ffcf81';c.fillRect(x,225,4,4)}
      }
    });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(56,10),new THREE.MeshBasicMaterial({map,transparent:!!layer}));
    m.position.set(s*(11-4*layer),3,0);m.rotation.y=-s*Math.PI/2;world.add(m);textures.push(map,m.geometry,m.material);
    ticks.push((dt,r)=>map.offset.x=s*r.t*(layer?.26:.049));
  }
  for(const s of [-1,1])for(const z of [-2,1,3.94]){
    const x=s*2.95;
    solid(x,z,1.34,1.46);
    if(car===1){
      round(x,.59,z,.105,1.18,.105,gold);round(x,1.16,z,.73,.12,.73,linen);
      for(const dz of [-.49,.49])round(x,1.25,z+dz,.167,.095,.167,0xffffff);
      box(x,.59,z+.89,1.36,1.18,.39,felt);solid(x,z+.89,1.36,.39);
    }else{
      box(x,.61,z,1.38,1.22,1.43,wood);box(x,1.23,z,1.42,.07,1.48,gold);
      for(const y of [.35,.86])box(x-s*.72,y,z,.09,.12,.45,gold);
      if(car===2)for(let k=0;k<3;k++)box(x,1.39+k*.31,z,1,.28,1.2,k%2?felt:ink);
      else if(z===-2){
        const tube=round(x,1.96,z,.21,1.65,.21,gold);tube.rotation.z=s*1.12;
        round(x,1.58,z,.085,.83,.085,ink);
        for(let k=0;k<4;k++)round(x,2.63,z+(.5-k*.34),.09,.17,.09,linen,true);
      }else box(x,1.32,z,1,.11,.8,linen);
    }
  }
  for(const [i,[n,x,z]] of stationList.entries())if(n===car){
    const obj=box(x,2.23,z,.52,.13,.65,0xffd486,true);
    ticks.push((dt,r)=>{obj.position.y=2.23+.08*Math.sin(r.t*2);obj.visible=!rail.view.shared.includes(i)});
    point(x,z,()=>exhibits[i]+' • '+(rail.view.shared.includes(i)?'read':crewName(rail.view.owners[i])),()=>readStation(i));
  }
  if(car===0)point(2.3,2,'Inspect a loose panel',()=>sendRail('photo',0,()=>letter('OPTIONAL   /   RUBBING','A double knot','Two seals. One tied left-handed, one right-handed. The same signature appears beneath both. The crew keeps this rubbing.',[['File it']])));
  if(car===2){
    const dial=round(2.16,1.91,-2,.56,.15,.56,gold);dial.rotation.z=Math.PI/2;
    for(const sign of [-1,1]){
      const hand=box(2.06,1.91,-2,.08,.08,.85,ink);
      ticks.push(()=>hand.rotation.x=sign*(.68-rail.view.locks.length*.34));
    }
    ticks.push(()=>dial.rotation.x=rail.view.locks.length*Math.PI*.45);
    point(2.3,-2,()=>rail.view.locks.length===2?'Take brass shutter':'Work the vault',solveRail);
  }
  const npc=makeBandit(car===1?'skater':'inez');world.add(npc);npc.position.set(-2.35,0,-4.5);solid(-2.35,-4.5,.64,.64);
  ticks.push((dt,r)=>{animateCrew(npc,r.t);npc.rotation.y=Math.atan2(r.x+2.35,r.z+4.5)});
  point(-1.8,-4.14,car===1?'Challenge Tomas':car===0?'Talk to Evelyn':'Speak with the conductor',()=>letter('NORTHSTAR   /   '+carriage[car],['Evelyn Cross','Tomas Reed','The conductor'][car],[
    '“I’ve never been on this line. But don’t sit on the right bench. The wood panel comes off.” She folds a napkin into two knots. “My brother taught me this so I’d always recognize his letters.”',
    '“I reached the vault before you. It takes two words. Let me publish the ledger and I’ll clear my grandmother’s name. Why did Evelyn know the lock had three rings?”',
    '“Noon paid for two passengers with one pulse. The mail vault will open if you reverse the sky shift, then read the dispatch by date. Check the first word after each emblem.”'
  ][car],[['Continue']]));
  const token=new THREE.Group();token.visible=false;
  return {world,cam,blocks,actions,ticks,train:true,car,door:{a:0},token,shadow:round(0,.046,0,.48,.018,.48,ink),t:0,step:0,first:true,
    dispose(){for(const m of [...mats.values(),cube,cyl,...textures])m.dispose()}};
}

const trips=['Drive • Classic jobs','Free Roam','Endless Chase','Getaway Challenge','Stunt Master','Treasure Hunt','Scooter Madness','Vehicle Survival','City Explorer','The Eclipse Conspiracy'];
trips.forEach((t,i)=>$('trip').add(new Option(t,i)));
let trip=0,elapsed=0,score=0,untilEvent=45,route=null,flashEvent=null;
const routeBeam=makeMarker(0x62ffe0),dropBeam=makeMarker(0xff55d9);
function waypoint(min,max,beam){
  const spot=makeSpot(player,min,max),p={x:spot.cx,z:spot.cz,high:true};
  beam.position.set(p.x,heightAt(p.x,p.z),p.z);beam.visible=true;return p;
}
function startTrip(n){
  trip=n;score=elapsed=0;route=null;routeBeam.visible=false;
  if(n===9)return opening();
  if(n===2){$('rush').click();job.survive=Infinity;msg('Endless • earn $60 every 30 seconds',3);return}
  if(n===6){goOnFoot('hop out');startRide('escooter',false,null)}
  if(n===7)player.health=player.spec.hp*.44;
  if([3,5,6,7].includes(n))route=waypoint(50,n===6?125:225,routeBeam);
  if(n===8)guideExplorer();
  msg(trips[n]+' • '+tripText(),3);
}
function guideExplorer(){
  const target=entrances.filter(e=>!save.visited?.[e.id]).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0];
  if(!target){
    if(!save.explorerMedal){save.explorerMedal=true;finishTrip(true)}
    else{trip=1;route=null;routeBeam.visible=false;msg('All 16 places discovered',3)}
    return;
  }
  route={...target,high:true};routeBeam.position.set(target.x,0,target.z);routeBeam.visible=true;
}
function finishTrip(win){
  if(win){save.cash+=350;save.records??={};save.records[trip]=Math.min(save.records[trip]??Infinity,Math.ceil(elapsed));addXP(80)}
  msg((win?'Completed • +$350':'Challenge over')+' • Free Roam',3);
  trip=1;route=null;routeBeam.visible=false;
}
function tripText(){
  if(trip===10)return (rail.episode?.city||'Northstar')+' • '+rail.view.gate+'/4 • drive through mint gates';
  if(trip===9)return storyText();
  const left=Math.ceil(100-elapsed);
  return ['',flashEvent?flashEvent.title+' • pink beacon':'Explore • Enter to hop out',
    Math.floor(elapsed)+'s • best '+(save.longRun||0)+'s',
    score+'/5 • '+left+'s',score+'/4 • '+(score%2?'drift 1.2s':'jump 0.8s'),
    score+'/5 • collect on foot',score+'/5 • '+left+'s • '+(footRide?.kind==='escooter'?'J boost':'E to remount'),
    score+'/5 • reach repair gates',Object.keys(save.visited||{}).length+'/16 • find the gold rings'][trip];
}
function cityTick(dt){
  if(trip===10)return railDrive();
  if(trip===9){storyTick(dt);return}
  elapsed+=dt;
  if(trip===2){
    heat=Math.max(heat,Math.min(5,2.1+elapsed/35));
    if(elapsed>=(score+1)*30){score++;save.cash+=60;addXP(12);msg('Chase bonus • +$60',2)}
  }
  if(trip===8&&route&&save.visited?.[route.id])guideExplorer();
  if((trip===3||trip===6)&&elapsed>=100)finishTrip(false);
  if(trip===7){
    if(onFoot||borrowed)finishTrip(false);
    else{player.health-=dt*player.spec.hp*.016;if(player.health<=0)finishTrip(false)}
  }
  if(route&&trip!==8&&Math.hypot(player.x-route.x,player.z-route.z)<7&&
    (trip===6?footRide?.kind==='escooter':trip===5?onFoot&&!footRide:!onFoot)){
    if(trip===7)player.health=Math.min(player.spec.hp,player.health+player.spec.hp*.26);
    score++;jingle([0,7,12],'triangle',.09);
    if(score===5)finishTrip(true);else route=waypoint(55,trip===6?135:230,routeBeam);
  }
  if(flashEvent){
    const f=flashEvent;f.left-=dt;
    if(Math.hypot(player.x-f.x,player.z-f.z)<7&&(!f.speed||Math.abs(player.vf)>f.speed)){
      if(f.kind===5){
        if(onFoot||borrowed||angry||race){flashEvent=null;dropBeam.visible=false;return}
        flashEvent=null;dropBeam.visible=false;startRace(f.si);return;
      }
      if(f.kind===1)save.kits=(save.kits||0)+2;
      else if(f.kind===2)soloBoost=8;
      else save.cash+=120;
      addXP(20);msg(['Found $120','Two repair kits','8s turbo','Speed run • +$120'][f.kind],2);f.left=0;
    }
    if(f.left<=0){flashEvent=null;dropBeam.visible=false}
  }else if((untilEvent-=dt)<=0){
    untilEvent=rnd(46,85);
    const kind=Math.floor(Math.random()*6);
    if(kind===4){
      rainWant=1;fogWant=snowWant=0;rainT=56;
      tone(54,1.2,'triangle',.16);msg('Squall • slippery roads for 56 seconds',3);return;
    }
    if(kind===5&&!onFoot&&!race&&trip===1&&!angry){
      const si=Math.floor(Math.random()*RACE_STARTS.length),s=RACE_STARTS[si];
      flashEvent={x:s.px,z:s.pz,kind,si,left:85,title:'Street race'};
      dropBeam.position.set(s.px,0,s.pz);dropBeam.visible=true;
      msg('Street race • drive into the pink ring to join',4);return;
    }
    const drop=kind===5?0:kind;
    flashEvent={...waypoint(55,190,dropBeam),kind:drop,left:65,speed:kind===3?18:0,title:['Cash drop','Repair supply','Turbo drop','Pass at 65+ km/h'][drop]};
    msg(flashEvent.title+' • pink map marker • 65s',4);
  }
}

function update(dt){
  if(net&&net.live){netUpdate(dt);return;}
  clock+=dt;cityTick(dt);if(state!=='play'||book.open)return;const inp=playerInput();lookBack=held('look')||!!(pad&&pad.look);
  const P=player;let s=P.spec;
  if(P.spec.kind==='sport'&&P.onGround&&Math.random()<dt*(P.nitroOn?24:3)){
    const x=Math.random()<.5?-.74:.74;
    burst(P.x-Math.sin(P.h)*2.53+x*Math.cos(P.h),P.y+.45,P.z-Math.cos(P.h)*2.53-x*Math.sin(P.h),1,P.nitroOn?0x56caff:0x697993,.4,.48,-.15,.32);
  }
  if(job&&job.survive>0){
    job.survive=Math.max(0,job.survive-dt);
    heat=Math.max(heat,Math.min(5,2.1+(90-job.survive)/30));
    if(!job.survive){hideMarker.visible=true;msg('Hideout open • Follow the green arrow',3);jingle([0,4,7,12],'triangle',.1);}
  }
  if(!onFoot&&!borrowed&&P.mesh.userData.dims){
    P.fuel=Math.max(0,(P.fuel??100)-dt*Math.abs(P.vf||0)*(P.nitroOn?.018:.009));
    if(!P.fuel)s=Object.assign({},s,{max:14,acc:10});
  }
  if(k9cd>0)k9cd-=dt;
  if((rain>.05||snow>.05)&&!s.rainGrip)s=Object.assign({},s,{grip:s.grip*(1-.25*rain)*(1-.32*snow)});
  if(hooked)s=Object.assign({},s,{max:s.max*.45,acc:s.acc*.6});
  if(P.popped){s=Object.assign({},s,{max:s.max*.62,grip:s.grip*.65,acc:s.acc*.75});inp.steer=clamp(inp.steer+Math.sin(clock*11)*.22,-1,1);}
  if(paintBusy>0){paintBusy-=dt;inp.gas=false;inp.brake=true;inp.nitro=false;if(Math.random()<.7)burst(P.x+rnd(-2,2),rnd(.5,2.5),P.z+rnd(-2,2),3,[0xff6fd0,0x6bd5ff,0xffd36b,0x9be3b0],2,2,2,.8);if(paintBusy<=0)finishPaint();}
  if(soloBoost>0){soloBoost-=dt;s=Object.assign({},s,{max:s.max*1.3,acc:s.acc*1.6});if(Math.random()<.5)burst(P.x-Math.sin(P.h)*2.4,.8,P.z-Math.cos(P.h)*2.4,2,[0xffb020,0xff4fd8],3,2,0,.4);}
  if(P.nitroOn)P.nitro=Math.max(0,P.nitro-dt);else P.nitro=Math.min(P.spec.nitroCap,P.nitro+P.spec.nitroRegen*dt);
  if(exitReq){inp.gas=false;inp.brake=true;inp.nitro=false;}
  s=abilitySpec(s,inp);
  if(!onFoot){
    if(save.kits>0&&P.health<s.hp*.3){save.kits--;P.health=Math.min(s.hp,P.health+s.hp*.55);persist();msg('Repair kit used',2)}
    const damage=clamp(1-P.health/s.hp,0,1);
    if(damage>.15)s={...s,grip:s.grip*(1-.31*damage),turn:s.turn*(1-.19*damage),acc:s.acc*(1-.22*damage)};
  }
  const wasG=P.onGround;const r=stepCar(P,inp,s,dt);abilityStep(dt,P);trackJump(P,wasG);if(wasG&&!P.onGround&&!onFoot&&P.vy>12)impactTime=.28;dbPush(P);updateRace(dt);
  // driving into the bay: splash, and you're put back on the shore
  if(!district&&P.x>BAY.x0&&P.x<BAY.x1&&P.y<.6&&!P.spec.floats&&!BRIDGES.some(z=>Math.abs(P.z-z)<LRH+1)){burst(P.x,.5,P.z,60,[0x8fd3ff,0xffffff],8,10,14,1);crashSnd(.4);
    const L=P.x-BAY.x0<BAY.x1-P.x;Object.assign(P,{x:L?BAY.x0-6:BAY.x1+6,h:L?-Math.PI/2:Math.PI/2,vx:0,vz:0});P.health-=P.spec.hp*.1;msg('🌊 SPLASH! Use the bridges to cross the bay',2);camInit=false;}
  if(r.hit>22)impactTime=.32;
  if(r.hit>6){const dmg=(r.hit-6)*0.35*P.spec.armour;P.health-=dmg;P.hitT=clock;driftT=0;shake=Math.max(shake,clamp(r.hit/40,0,.6));crashSnd(r.hit/50);burst(r.hx,1,r.hz,Math.min(26,r.hit|0),[0xffd35a,0xff8a3a,0xffffff],5,4,14,.5);
    if(job&&job.picked)heat+=0.01;}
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
  const ghostQuiet=!!(job&&job.picked&&job.type==='ghost'&&!job.spotted);
  if(ghostQuiet&&!(disguised()>0)&&cops.some(c=>!c.parked&&!(c.stall>0)&&Math.hypot(c.x-P.x,c.z-P.z)<75&&los(c.x,c.z,P.x,P.z))){job.spotted=true;heat=Math.max(heat,1.5);job.maxHeat=heat;timeSinceSeen=0;lastSeen={x:P.x,z:P.z};evaded=false;msg('👀 Spotted! The ghost run is blown — now lose them',2.4);tone(300,.3,'square',.06);updateJobHud();}
  const cs=COPSPEC(),disg=disguised()>0;let seenNow=false;const chasing=!!((job&&job.picked&&!(job.type==='ghost'&&!job.spotted))||angry);const myCover=coverAt(P.x,P.z);const seeR=(heat<1.6?105:heat<2.6?125:heat<3.6?155:175)*(1-.32*night)*(1-.15*rain)*(1-.45*fogW)*(1-.1*snow);
  {const stN=Math.max(1,Math.ceil(heat-.001));soloRoleT-=dt;if(soloRoleT<=0){soloRoleT=.7;soloRoles(stN,disg);}soloRadar(dt,stN,disg,chasing);}
  for(const c of [...cops]){
    if(c.squash>0)c.squash-=dt;c.hold=false;
    const T=COP_TYPES[c.ctype||'patrol'],d=Math.hypot(P.x-c.x,P.z-c.z);
    if(!district&&c.x>BAY.x0&&c.x<BAY.x1&&!BRIDGES.some(z=>Math.abs(c.z-z)<LRH+1)){burst(c.x,.5,c.z,30,[0x8fd3ff,0xffffff],6,8,14,.8);wreck(c);removeCop(c);continue;}
    const canSee=chasing&&!disg&&!decoy&&!hidingIn&&!(carHid&&d>12)&&!(c.donut>0)&&d<seeR&&!(c.stall>0)&&!(myCover&&!(coverAt(c.x,c.z)===myCover&&d<40))&&!smokeBlocks(c.x,c.z,P.x,P.z)&&los(c.x,c.z,P.x,P.z);
    if(c.flat>0)c.flat-=dt;if(c.donut>0)c.donut-=dt;
    if(c.spin>0){c.spin-=dt;c.h+=dt*7*Math.min(1,c.spin);stepCar(c,{gas:false,brake:true,steer:0},cs,dt);c.sees=false;continue;}
    if(c.fallen>0){c.fallen-=dt;c.sees=false;const k=Math.exp(-3*dt);c.vx*=k;c.vz*=k;c.x+=c.vx*dt;c.z+=c.vz*dt;c.vf=0;continue;}
    if(c.stall>0){c.stall-=dt;stepCar(c,{gas:false,brake:true,steer:0},cs,dt);c.sees=false;if(Math.random()<.2)burst(c.x,1.6,c.z,2,[0x4fb8ff,0xffffff],3,3,6,.3);continue;}
    if(c.parked){c.sees=canSee;if(c.sees)seenNow=true;c.x+=c.vx*dt;c.z+=c.vz*dt;const k=Math.exp(-5*dt);c.vx*=k;c.vz*=k;c.vf=0;
      if(chasing&&d<16){c.wake=(c.wake||0)+dt;if(c.wake>1.2){c.parked=false;c.mode='chase';c.mass=T.mass;}}continue;}
    c.sees=canSee;if(c.sees){seenNow=true;c.mode='chase';}
    const ram=T.ram&&c.sees&&d<35;const spec={max:Math.min(P.spec.max*1.32*.94,(cs.max+T.max+(ram?4:0)))*(c.flat>0?.62:1),   // 2026-12-07: never faster than your nitro
     acc:(cs.acc+T.acc)*.9,grip:cs.grip,turn:cs.turn+T.turn};
    let tgt;
    if(decoy&&chasing&&!c.parked){tgt=routeTo(c,decoy.x,decoy.z,Math.hypot(decoy.x-c.x,decoy.z-c.z)<45);}
    else if(c.ctype==='k9'&&c.sniff>0&&!c.sees){c.sniff-=dt;tgt=routeTo(c,P.x,P.z,d<45);if(Math.random()<dt*.7)bark(c);
      if(d<22&&!disg&&!hidingIn){seenNow=true;c.sees=true;c.mode='chase';c.sniff=0;evaded=false;msg('🐕 Woof! The K-9 found you!',1.6);bark(c);}}
    else if(c.sees||(chasing&&!disg&&heat>1&&timeSinceSeen<.8&&c.mode==='chase')){tgt=soloCopGoal(c,d,ram);}   // 2026-12-06: from 2★ what one police car sees, all of them know (1★ stays as before)
    else if(chasing&&c.mode!=='wander'){if(heat>3&&timeSinceSeen>3&&!(heli&&heli.spotted)&&Math.random()<dt*.2){c.mode='wander';c.spN=0;}tgt=c.mode==='wander'?wander(c):soloSearch(c,dt);}   // 4–5★: they may give up once you're out of sight
    else tgt=wander(c);
    const ri=stepCar(c,c.hold?{gas:false,brake:true,steer:clamp(-wrap(Math.atan2(P.x-c.x,P.z-c.z)-c.h)*2,-1,1)}:copAvoid(c,aiDrive(c,tgt[0],tgt[1],dt,c.sees||chasing),cops),c.mode==='wander'&&!chasing?{max:16,acc:14,grip:8,turn:2.4}:spec,dt);crossingBlock(c);dbPush(c);if(c.ctype==='tow')updateTow(c,d,dt);
    if(ri.hit>32&&c.sees&&c.mass<3)c.spin=0.8;
  }
  carHideCheck(dt,P,Math.hypot(P.vx,P.vz));if(footUpdate(dt,chasing))seenNow=true;
  if(updateHeli(dt)&&!disg&&!hidingIn&&!carHid)seenNow=true;
  if(seenNow&&chasing&&save.jobs<2&&!(job&&job.survive))tip('nitro','The police have seen you!','Hold ⚡ Shift for nitro, and get out of their sight (round corners, through alleys) to lose them.');
  if(seenNow){if(timeSinceSeen>4&&chasing){const c=cops.find(c=>c.sees);if(c)callout(`📻 Unit ${c.unit}: eyes on the suspect — heading ${dirWord(P.vx,P.vz)} on ${roadAt(P.x,P.z,P.vx,P.vz)}!`);}
    timeSinceSeen=0;lastSeen={x:P.x,z:P.z};lastSeenV={x:P.vx,z:P.vz};}
  else{if(chasing&&timeSinceSeen<1.5&&timeSinceSeen+dt>=1.5&&cops.length){const c=cops.find(c=>!c.parked)||cops[0];callout(`📻 Unit ${c.unit}: lost them near ${crossName(lastSeen.x,lastSeen.z)} — spreading out.`);}timeSinceSeen+=dt;}
  // out of sight for long enough: you lost them
  if(chasing){if(seenNow)evaded=false;else if(!evaded&&timeSinceSeen>=evadeT()){evaded=true;stat('escapes');runS.escapes++;{const bc=cops.find(c=>c.boss);if(bc){stat('bossBeat');save.cash+=500;persist();toast('👮',`You out-drove ${bc.boss}!`,'+$500 for losing the best driver in the force');bc.boss=null;}}if(rain>.4)stat('rainEscapes');if(job&&job.picked&&Math.ceil(heat-.001)>=2)setTimeout(spawnK9,1500);checkAch();if(job&&job.picked){heat=Math.max(1,heat-1);msg('😎 You lost them! Now sneak to the 🟢 hideout',2.2);}
    for(const c of cops)if(!c.parked)c.mode='wander';tone(660,.12,'triangle',.07);tone(880,.16,'triangle',.07,.1);}}
  // heat
  if(job&&job.picked&&disg){heat=Math.max(1,heat-dt*.5);}
  else if(job&&job.picked&&!(job.type==='ghost'&&!job.spotted)){heat=Math.min(5,heat+dt/(job.type==='vip'?20:heat<2?65:heat<3?45:30));stat('maxStars',Math.ceil(heat-.001),true);if(timeSinceSeen>4)heat=Math.max(1,heat-dt*.15);job.maxHeat=Math.max(job.maxHeat,heat);
    if(job.type==='hot'&&job.timer>0){job.timer-=dt;if(job.timer<=0){job.timer=0;msg('⏰ Too slow — the hot loot cooled off',2);}}}
  else if(angry){if(timeSinceSeen>8){angry=false;heat=0;msg('😮‍💨 They gave up',1.5);}}
  const st=Math.ceil(heat-0.001);if(job&&job.picked&&st>=5&&!job.boss)spawnBoss();
  // how many police cars are out (2026-12-07: while you're out of sight, back-up arrives from further away)
  const active=cops.filter(c=>!c.parked);
  const want=job&&job.picked?(st<=1?1:st===2?2:st===3?4:Math.min(10,2+Math.round(st*1.5))):3;
  spawnT-=dt;
  if(active.length<want&&spawnT<=0){const hid=timeSinceSeen>2;const c=spawnCopNear(job&&job.picked?(hid?150:60):110,job&&job.picked?(hid?280:140):240);if(c){c.mode=chasing?'search':'wander';active.push(c);}spawnT=job&&job.picked?(st>=4?1.5:st===3?3:st===2?5:7):5;}
  for(const c of [...cops]){if(c.parked)continue;const d=Math.hypot(P.x-c.x,P.z-c.z);if((active.length>want&&d>200&&!c.sees&&!c.boss)||d>(c.boss?700:420)){removeCop(c);active.splice(active.indexOf(c),1);}}
  // roadblocks (3★) and spike strips (4★)
  if(job&&job.picked&&st>=3){rbT-=dt;if(rbT<=0){const ok=placeRoadblock();rbT=ok?14:3;if(ok){const b=blocks[blocks.length-1];if(b)callout(`📻 Dispatch: roadblock going up at ${crossName(b.i*BL,b.j*BL)}!`);}}}
  if(job&&job.picked&&st>=4){spikeT-=dt;if(spikeT<=0){const ok=placeSpikes();spikeT=ok?10:2;if(ok)callout(`📻 Dispatch: spike strip down on ${roadAt(P.x,P.z,P.vx,P.vz)}.`);}}
  for(const b of [...blocks]){b.t-=dt;const d=Math.hypot(P.x-b.i*BL,P.z-b.j*BL);if((b.t<=0&&d>90)||d>330||(!chasing&&d>60))removeBlock(b);}
  for(const sp of [...spikes]){sp.t-=dt;const hx=Math.abs(P.x-sp.x),hz=Math.abs(P.z-sp.z);
    if(P.y<.7&&!P.spec.hover&&(sp.alongX?(hx<1.5&&hz<sp.len/2):(hz<1.5&&hx<sp.len/2))){popTyres();removeSpike(sp);continue;}
    if(sp.t<=0)removeSpike(sp);}
  stepTraffic(dt,P,spd);
  // car vs car
  const all=[P,...cops,...traffic,...others];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)carHit(all[i],all[j]);
  stepProps(dt);
  // near misses
  if(spd>18&&P.onGround)for(const o of all){if(o===P||o.parked)continue;const d=Math.hypot(o.x-P.x,o.z-P.z),R=P.r+o.r;
    if(d>R+.1&&d<R+1.7&&clock-(o.nmT||-9)>3&&clock-(P.hitT||-9)>.8){const rv=Math.hypot(P.vx-(o.vx||0)-(o.kx||0),P.vz-(o.vz||0)-(o.kz||0));if(rv>16){o.nmT=clock;stat('nearMiss');bonus(o.type==='cop'?30:15,o.type==='cop'?'😎 CLOSE CALL':'💨 NEAR MISS');}}}
  funnyUpdate(dt);soloBoxes(dt);runS.t+=dt;runS.maxStars=Math.min(5,Math.max(runS.maxStars,Math.ceil(heat-.001)));soloRecord(dt);
  // road pickups
  for(const p of pickups){if(p.t>0){p.t-=dt;if(p.t<=0)placePickup(p);continue;}if(P.y<2.2&&Math.hypot(P.x-p.x,P.z-p.z)<3.4)collect(p);}
  updateGadgets(dt);updateStars(dt);updateRings(dt);updateStunt(dt);
  updateTrain(dt,[P,...cops,...traffic,...others]);updateDB(dt);updateRival(dt);updateCamsZones(dt,spd);
  if(trip<=1&&!race&&!onFoot&&!borrowed&&!(job&&job.picked)&&heat<=0&&!angry)RACE_STARTS.forEach((rs,i)=>{if(Math.hypot(P.x-rs.px,P.z-rs.pz)<6.5){if(spd<12)startRace(i);else if(msgT<.4)msg(`🏁 ${rs.n} — stop in the ring to race 3 rivals`,1.2);}});
  else if(!race&&RACE_STARTS.some(rs=>Math.hypot(P.x-rs.px,P.z-rs.pz)<6.5)&&msgT<.4)msg('🏁 No racing while the police are after you',1.2);
  // paint shop
  if(paintBusy<=0&&!onFoot&&!borrowed&&Math.hypot(P.x-PAINTSHOP.x,P.z-PAINTSHOP.z)<6){
    if(chasing&&heat>0){const cost=60*Math.max(1,st);
      if(timeSinceSeen<2){if(msgT<.4)msg('👀 Not while they can see you — lose them first!',1.1);}
      else if(spd>7){if(msgT<.4)msg(`🎨 Stop here for a new paint job ($${cost})`,1.1);}
      else if(save.cash<cost){if(msgT<.4)msg(`🎨 A new paint job costs $${cost} — you have $${save.cash}`,1.4);}
      else{save.cash-=cost;persist();paintBusy=1.3;msg('🎨 Spraying…',1.3);tone(300,1.1,'sawtooth',.02);}}
    else if(disg){if(msgT<.2){const t=Math.ceil(disguised());msg(`🎨 Still disguised — ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')} left`,1.4);}}
    else{const cost=60;if(spd>7){if(msgT<.4)msg(`🎨 Stop here for a new paint job ($${cost}) — the police won't know you for 20 minutes`,1.2);}
      else if(save.cash<cost){if(msgT<.4)msg(`🎨 A new paint job costs $${cost} — you have $${save.cash}`,1.4);}
      else{save.cash-=cost;persist();paintBusy=1.3;msg('🎨 Spraying…',1.3);tone(300,1.1,'sawtooth',.02);}}}
  // busted: a police car right next to you while you are nearly stopped
  let close=false;for(const c of cops)if(c.spin<=0&&!(c.stall>0)&&!(c.fallen>0)&&Math.hypot(c.x-P.x,c.z-P.z)<9&&chasing&&!disg&&!hidingIn)close=true;
  if(close&&spd<(heat<2.6?4:6)&&paintBusy<=0)bustT+=dt;else bustT=Math.max(0,bustT-dt*(heat<2.6?1:.5));
  if(bustT>bustLim())busted();
  if(P.health<=0){if(onFoot)P.health=999;else goOnFoot(borrowed?'💥 The borrowed car broke down too — back on foot!':null);}
  // pick up / deliver
  const q=curSpot();
  if(job&&job.type==='snatch'){if(q&&onFoot&&Math.hypot(P.x-q.cx,P.z-q.cz)<4.5)snatchDone();}
  else if(job&&q&&Math.hypot(P.x-q.px,P.z-q.pz)<9){
    if(job.type==='heist'&&!job.picked){if(spd<5){job.crack+=dt;if(job.crack>=2.2)board();}else{job.crack=Math.max(0,job.crack-dt);if(msgT<.5)msg('🛑 Stop in the ring to crack the truck!',1);}}
    else if(spd<18)board();else if(msgT<.5)msg('🐢 Slow down so they can hop in!',1);}
  else if(job&&job.crack>0)job.crack=Math.max(0,job.crack-dt*.5);
  // 2026-12-07 Barbara: "when you reach the hideout you can just drop off even if there are police following you" — always; the chase ends
  if(job&&job.picked&&!job.survive&&!curSpot()&&!job.rings&&Math.hypot(P.x-job.hide.x,P.z-job.hide.z)<10){const tail=cops.some(c=>!c.parked&&Math.hypot(c.x-P.x,c.z-P.z)<60);deliver();
    for(const c of cops)if(!c.parked){c.mode='wander';c.sees=false;c.role='tail';}bustT=0;timeSinceSeen=99;if(tail)setTimeout(()=>pop('🚓 The gang slams the hideout door — the police lose you!'),900);}
}

function stepTraffic(dt,P,spd){
  // traffic (2026-12-06: its own function so the online chase uses it too)
  respT-=dt;if(respT<=0){respT=.5;for(const t of traffic)if(Math.hypot(t.x-P.x,t.z-P.z)>330)placeOnEdge(t,110,260);}
  const movers=[P,...cops,...traffic,...others];
  for(const t of traffic){
    if(t.stun>0)t.stun-=dt;if(t.squash>0)t.squash-=dt;
    const [bi,bj]=t.b,[ai,aj]=t.a;let dx=bi-ai,dz=bj-aj;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const lane=district&&[1,9].includes(district.id)?-3:3;
    const tx=bi*BL-dz*lane,tz=bj*BL+dx*lane;
    if(district){if(Math.hypot(tx-t.x,tz-t.z)<6)nextLane(t)}else
    if(Math.hypot(tx-t.x,tz-t.z)<5){const opts=[[bi+1,bj],[bi-1,bj],[bi,bj+1],[bi,bj-1]].filter(([a,b])=>a>=0&&b>=0&&a<=N&&b<=N&&!(a===ai&&b===aj));t.a=t.b;t.b=opts[Math.floor(Math.random()*opts.length)];}
    let sp=t.speed,blockedBy=null;
    if(t.stun>0)sp=0;else{const fx=Math.sin(t.h),fz=Math.cos(t.h);
      for(const o of movers){if(o===t)continue;const ox=o.x-t.x,oz=o.z-t.z,ahead=ox*fx+oz*fz,side=Math.abs(-ox*fz+oz*fx);if(ahead>0&&ahead<3.2+t.r+o.r&&side<2.6){sp=0;blockedBy=o;break;}}
      const L=!district&&TLIGHTS.get(bi+','+bj);if(L&&sp>0){const ls=lightState(L,bi!==ai?'x':'z'),dn=Math.hypot(bi*BL-t.x,bj*BL-t.z),stop=Math.max(rh(bi),rh(bj))+5.5;if(ls!=='g'&&dn<stop+9&&dn>stop-1&&!(ls==='y'&&dn<stop+3))sp=0;}
      // jump out of the way when you come at them fast
      const px=P.x-t.x,pz=P.z-t.z,pa=px*fx+pz*fz,ps=-px*fz+pz*fx;if(spd>18&&pa>0&&pa<16&&Math.abs(ps)<3.5){const sg=ps>0?-1:1;t.kx+=-fz*sg*5*dt;t.kz+=fx*sg*5*dt;}}
    if(blockedBy===P){t.blockT+=dt;if(t.blockT>1.3){t.blockT=-2.5;if(Math.hypot(P.x-t.x,P.z-t.z)<45)honkTraffic(t);}}else if(t.blockT>0)t.blockT=0;
    const want2=Math.atan2(tx-t.x,tz-t.z);t.h+=clamp(wrap(want2-t.h),-2.4*dt,2.4*dt);
    t.cur=(t.cur||0)+(sp-(t.cur||0))*Math.min(1,dt*2);
    t.vx=Math.sin(t.h)*t.cur;t.vz=Math.cos(t.h)*t.cur;
    t.x+=(t.vx+t.kx)*dt;t.z+=(t.vz+t.kz)*dt;const k=Math.exp(-2.2*dt);t.kx*=k;t.kz*=k;
    t.y=heightAt(t.x,t.z);
    if(district)district.collide(t,t.r,t.x-t.vx*dt,t.z-t.vz*dt);
    for(const b of query(t.x,t.z,t.r+1,near)){const qx=clamp(t.x,b.x0,b.x1),qz=clamp(t.z,b.z0,b.z1),ddx=t.x-qx,ddz=t.z-qz,d=Math.hypot(ddx,ddz);if(d<t.r&&d>1e-4){t.x+=ddx/d*(t.r-d);t.z+=ddz/d*(t.r-d);}}
  }
}

// ---------------- drawing ----------------
const camPos=new THREE.Vector3(),camLook=new THREE.Vector3();let camInit=false,fov=62;
// tall cars (monster truck, vans, the Bulldog) get the camera a bit further back and higher
const CAM_K={monster:[1.35,2.4],truck:[1.15,.8],van:[1.12,1],icecream:[1.12,1.6]};
function camExtra(){if(onFoot||(net&&net.foot>0))return[.55,-1.4];return CAM_K[CARS[save.sel].kind]||[1,0];}
function placeCar(c,dt){const m=c.mesh;m.position.set(c.x,c.y,c.z);
  const roll=clamp(-(c.vl||0)*0.012,-.12,.12),pitch=c.onGround?0:clamp(-c.vy*0.02,-.35,.35);m.rotation.set(0,c.h,0);m.rotation.order='YXZ';m.rotation.x=pitch;m.rotation.z=roll;
  m.scale.y=c.squash>0?.42:1;
  if(c.fallen>0){m.rotation.z=1.35;m.position.y+=.35;}if(m.userData.hover)m.position.y+=.35+Math.sin(clock*3+c.x)*.08;
  const wr=m.userData.wr||.46,vf=c.vf!==undefined?c.vf:(c.cur||0);c.wheelRot=(c.wheelRot||0)+vf*dt/wr;
  for(const w of m.userData.wheels){w.spin.rotation.x=c.wheelRot;if(w.front)w.p.rotation.y=-(c.steer||0)*.45;if(c.type==='player'){w.p.scale.y=c.popped?.72:1;w.p.position.y=c.popped?wr*.78:wr;}}
  if(m.userData.flame){m.userData.flame.visible=!!c.nitroOn;if(c.nitroOn)m.userData.flame.scale.set(1,1+Math.random()*.6,1);}
  if(m.userData.indicators)m.userData.indicators.forEach((lamp,i)=>lamp.visible=(i?1:-1)*c.steer<-.55&&clock% .6<.3);
  if(m.userData.cracks)m.userData.cracks.visible=c.health<c.spec.hp*.55;
  if(m.userData.brakeGlow){
    m.userData.brakeGlow.material.opacity=playerInput().brake?.88:.38;
  }
  if(m.userData.bumper)m.userData.bumper.visible=c.health>(c.spec?c.spec.hp:100)*.25;
  if(m.userData.tail)m.userData.tail.emissiveIntensity=(c.type==='player'&&playerInput().brake)?5:1.6;}
function drawHud(){
  const P=player;$('cash').textContent='$'+save.cash.toLocaleString()+((save.streak||0)>=2?`  🔥${save.streak}`:'');
  const hs=Math.ceil(heat-0.001);let st='';for(let i=0;i<5;i++)st+=i<hs?'<b>★</b>':'☆';$('stars').innerHTML=st;$('stars').classList.toggle('flash',timeSinceSeen<1&&hs>0);
  $('speed').innerHTML=Math.round(Math.hypot(P.vx,P.vz)*3.6)+' <small>km/h</small>';
  $('hp').firstChild.style.width=clamp(P.health/P.spec.hp*100,0,100)+'%';$('nos').firstChild.style.width=clamp(P.nitro/P.spec.nitroCap*100,0,100)+'%';
  const b=$('bust');if(bustT>0.15){b.style.display='block';b.textContent='🚔 Getting caught… '+Math.round(bustT/bustLim()*100)+'%  — drive!';}else b.style.display='none';
  if(job)updateJobHud();
  if(job&&job.survive>0)$('job').textContent='SURVIVE  /  '+Math.ceil(job.survive)+' s to unlock hideout';
  if(trip&&!net&&!race)$('job').textContent=trips[trip]+' • '+tripText();
  const hp=Math.ceil(clamp(P.health/P.spec.hp*100,0,100));
  $('energy').textContent=onFoot?'Stamina':'⚡ Nitro';
  $('condition').textContent=onFoot?'Health '+hp+'%':'Car '+hp+'%'+(!net&&!borrowed&&P.mesh.userData.dims?'   ·   '+(P.fuel===0?'Reserve • G':'Fuel '+Math.ceil(P.fuel??100)+'%'):'');
  const chasing=state==='play'&&((job&&job.picked)||angry),ev=$('evade');
  if(chasing&&(timeSinceSeen>.4||evaded)){ev.style.display='flex';ev.style.setProperty('--p',evaded?100:Math.round(clamp(timeSinceSeen/evadeT(),0,1)*100));ev.lastChild.textContent=evaded?'😎 Lost them':'🫥 Out of sight…';}else ev.style.display='none';
  $('flat').style.display=P.popped?'block':'none';
  {const el=$('itemT'),I=soloItem?ITEM_INFO[soloItem]:null;el.style.display=I||(comboN>1&&clock-comboT<6)?'block':'none';el.innerHTML=(I?`🎁 ${I[0]} ${I[1]} — <kbd>E</kbd>`:'')+(comboN>1&&clock-comboT<6?`${I?'<br>':''}🔥 COMBO ×${comboN}`:'');}
  {const t=Math.ceil(disguised()),el=$('disgT');el.style.display=t>0?'block':'none';if(t>0)el.textContent=`🎨 Disguised ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;}
  {const L=levelOf(save.xp),a=xpNeed(L),b=xpNeed(L+1);$('rankT').textContent=`🎖️ ${L} ${rankName(L)}`;$('xpBar').style.width=Math.round((save.xp-a)/(b-a)*100)+'%';
   $('worldT').textContent=`⭐ ${save.found.length}/20 · ${night>.5?'🌙':dusk>.35?'🌇':'☀️'} ${clockText()}${rain>.3?' 🌧️':''}`;}
  const k9=cops.find(c=>c.ctype==='k9'&&c.sniff>0);const kt=$('k9Tag');kt.style.display=k9&&state==='play'?'block':'none';
  drawGadgetBar();
  {let t='';const b=cops.find(c=>c.boss);if(hooked)t='🪝 HOOKED! Hit ⚡ nitro to snap the cable';else if(race&&race.count>0)t='🏁 '+Math.ceil(race.count);else if(rival&&rival.mode==='flee')t='🥷 They have your loot — ram them!';
   else if(rival&&rival.mode==='hunt')t='🥷 Grabber Gang closing in!';else if(b)t='👮 '+b.boss+' is chasing you';
   const e=$('evtTag');e.style.display=t&&state==='play'?'block':'none';e.textContent=t;e.classList.toggle('big',!!(race&&race.count>0));}
  $('radioN').textContent=radio?STATIONS[radio].n:'📻 Off';$('radioT').style.display=tickT>0?'block':'none';
  const ck=$('crack');if(job&&job.type==='heist'&&!job.picked&&job.crack>0){ck.style.display='block';ck.textContent='🔓 Cracking the truck… '+Math.round(job.crack/2.2*100)+'%';}else ck.style.display='none';
  const hb=$('heliTag');hb.style.display=heli&&!heli.leave?'block':'none';if(heli)hb.textContent=heli.spotted?'🚁 SPOTLIGHT ON YOU — hide!':'🚁 Helicopter overhead';hb.classList.toggle('hot',!!(heli&&heli.spotted));}
// minimap: the town turns with you, your way is up
const mapC=$('map'),mctx=mapC.getContext('2d');let mapBase=null;const MS=0.6,MM=OUT+40;
function buildMapBase(){const cz=THEME==='cozy'&&night<.5;const c=document.createElement('canvas');c.width=c.height=Math.ceil((WORLD+MM*2)*MS);const g=c.getContext('2d');
  g.fillStyle=cz?'#f1dcaa':'#0d0820';g.fillRect(0,0,c.width,c.height);g.fillStyle=cz?'#bfe6b4':'#0b0f24';g.fillRect((-30+MM)*MS,(-30+MM)*MS,(WORLD+60)*MS,(WORLD+60)*MS);
  g.fillStyle=cz?'#f2e6d6':'#25263f';for(let i=0;i<N;i++)for(let j=0;j<N;j++){const [x0,z0,x1,z1]=blockBounds(i,j);g.fillRect((x0+MM)*MS,(z0+MM)*MS,(x1-x0)*MS,(z1-z0)*MS);}
  g.fillStyle=cz?'#9d97ad':'#4b4f7a';for(let k=0;k<=N;k++){g.fillRect((k*BL-rh(k)+MM)*MS,(-11+MM)*MS,rh(k)*2*MS,(WORLD+22)*MS);g.fillRect((-11+MM)*MS,(k*BL-rh(k)+MM)*MS,(WORLD+22)*MS,rh(k)*2*MS);}
  const col={cover:cz?'#c9bfe0':'#3a3f7a',paint:'#ff6fd0',b:cz?'#f3b9a4':'#7a3cff',park:cz?'#8fd58a':'#0f5a4a',water:cz?'#8fd3ff':'#1a3cff',plaza:cz?'#e8d3c0':'#2f2a55',hide:'#3fdc7a',garage:'#ef8a5a',ramp:cz?'#ff9a6a':'#ff4fd8',road:cz?'#9d97ad':'#4b4f7a',drain:cz?'#7a8a9a':'#2a3a6a',roof:cz?'#e0a0c0':'#ff4fd8',rail:'#a06a4a',bridge:cz?'#b8b0c8':'#6a6fa0',field:cz?'#a9d87a':'#0f3a2a'};
  const order=['water','field','road','bridge'];const bits=[...mapBits].sort((a,b)=>(order.indexOf(b.t)>=0)-(order.indexOf(a.t)>=0)||order.indexOf(a.t)-order.indexOf(b.t));
  for(const b of bits){g.fillStyle=col[b.t];g.fillRect((b.x0+MM)*MS,(b.z0+MM)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS);}
  mapBase=c;}
function drawMap(){const P=player,W=mapC.width,R=W/2,k=W/2/150;const ch=Math.cos(P.h),sh=Math.sin(P.h);
  mctx.setTransform(1,0,0,1,0,0);mctx.clearRect(0,0,W,W);mctx.save();mctx.beginPath();mctx.arc(R,R,R,0,Math.PI*2);mctx.clip();
  const a=-k*ch/MS,c=k*sh/MS,e=R+k*(ch*(MM+P.x)-sh*(MM+P.z)),b=-k*sh/MS,d=-k*ch/MS,f=R+k*(sh*(MM+P.x)+ch*(MM+P.z));
  mctx.setTransform(a,b,c,d,e,f);mctx.drawImage(mapBase,0,0);mctx.setTransform(1,0,0,1,0,0);
  const to=(x,z,edge)=>{const dx=x-P.x,dz=z-P.z;let u=-dx*ch+dz*sh,v=-(dx*sh+dz*ch);u*=k;v*=k;const l=Math.hypot(u,v);if(edge&&l>R-10){u*=(R-10)/l;v*=(R-10)/l;}return[R+u,R+v];};
  if(district)streetMap(to);
  const dot=(x,z,col,r,edge,ring)=>{const [u,v]=to(x,z,edge);mctx.fillStyle=col;mctx.beginPath();mctx.arc(u,v,r,0,7);mctx.fill();if(ring){mctx.strokeStyle='#fff';mctx.lineWidth=2;mctx.stroke();}};
  if(rail)for(const p of rail.view.crew)if(p.id!==rail.seat&&p.car===-1)dot(p.x,p.z,'#8cfffa',6,true,true);
  if(!net&&!district)for(const [x,z] of estatePins)dot(x,z,'#bc6eff',5.5,true,true);
  if(onFoot&&!net)for(const e of entrances)if(Math.hypot(P.x-e.x,P.z-e.z)<55)dot(e.x,e.z,'#29f8d3',3.6);
  for(const t of traffic)dot(t.x,t.z,THEME==='cozy'?'#9a8fb3':'#5a5f99',3);
  if(net&&net.live){netMap(dot,to);}else{for(const b of boxes)if(b.t<=0)dot(b.x,b.z,'#b38bff',4,false,false);if(stall)dot(stall.x,stall.z,'#ff6fb0',5,false,true);
    if((chaseHas()&&heat>0)||onFoot){const L=onFoot?hideSpots:carSpots;for(const h of L)if(Math.hypot(h.x-player.x,h.z-player.z)<170){const [u,v]=to(h.x,h.z);mctx.font='11px sans-serif';mctx.textAlign='center';mctx.textBaseline='middle';mctx.fillText('🙈',u,v);}}
    if(onFoot){for(const a of atms)if(a.t<=0)dot(a.x,a.z,'#3fdc7a',3.5);if(wreckCar&&wreckCar.broken)for(const g of garages)dot(g.x,g.z,'#ef8a5a',6,true,true);for(const r of rideSpots)if(r.t<=0)dot(r.x,r.z,'#ffb020',3);}
    if(wreckCar){const [u,v]=to(wreckCar.x,wreckCar.z,true);mctx.font='14px sans-serif';mctx.textAlign='center';mctx.textBaseline='middle';mctx.fillText(wreckCar.broken?'💥':'🚗',u,v);}}if(!(net&&net.live))for(const p of pickups)if(p.t<=0)dot(p.x,p.z,p.kind==='cash'?'#ffd23a':p.kind==='nitro'?'#22b8ff':'#ff8a3a',3.2);
  for(const sp of spikes)dot(sp.x,sp.z,'#ffb020',4);
  if(!net&&flashEvent)dot(flashEvent.x,flashEvent.z,"#ff55d9",7,true,true);
  if(!net&&route)dot(route.x,route.z,"#62ffe0",7,true,true);
  dot(PAINTSHOP.x,PAINTSHOP.z,'#ff6fd0',4);
  if(job&&job.rings)for(let i=job.ri;i<job.rings.length;i++)dot(job.rings[i].x,job.rings[i].z,i===job.ri?'#ffd23a':'#9bdcff',i===job.ri?8:5,i===job.ri,i===job.ri);
  if(job&&job.type==='stunt'){if(job.sub==='jump')dot(job.ramp.x,job.ramp.z,'#ffd23a',8,true,true);else for(const b of job.boards)dot(b.x,b.z,'#ff6fd0',6,true,true);}
  else if(job){for(let i=job.idx+1;i<job.spots.length;i++)dot(job.spots[i].px,job.spots[i].pz,'#ffe9a0',5,true);const q=curSpot();
    if(q)dot(q.px,q.pz,'#ffd23a',8,true,true);else if(job.picked&&!job.survive&&!job.rings)dot(job.hide.x,job.hide.z,'#3fdc7a',9,true,true);}
  if(heli){const [u,v]=to(heli.sx,heli.sz,true);mctx.strokeStyle=heli.spotted?'#ff2a3a':'#fff3a0';mctx.lineWidth=2;mctx.beginPath();mctx.arc(u,v,9*k,0,7);mctx.stroke();dot(heli.x,heli.z,'#7a3cff',6,true,true);}
  {const [z0,z1]=trainSpan();const a=to(RAIL_X,z0),b=to(RAIL_X,z1);mctx.strokeStyle='#e0574a';mctx.lineWidth=5;mctx.beginPath();mctx.moveTo(a[0],a[1]);mctx.lineTo(b[0],b[1]);mctx.stroke();}
  if(!race)for(const rs of RACE_STARTS)dot(rs.px,rs.pz,'#ffffff',5,false,true);
  if(race){for(let i=race.idx;i<race.cps.length;i++)dot(race.cps[i].x,race.cps[i].z,i===race.idx?'#ffd23a':'#ffffff',i===race.idx?8:4,i===race.idx,i===race.idx);for(const r of race.racers)dot(r.x,r.z,'#ff9a3a',5,true);}
  if(rival)dot(rival.x,rival.z,'#9b5bff',7,true,true);
  const fl=Math.floor(clock*6)%2;for(const c of cops)dot(c.x,c.z,c.sees?(fl?'#ff2a3a':'#2a6bff'):'#ff8a9a',6,true,true);
  mctx.fillStyle=THEME==='cozy'?'#22325e':'#ffffff';mctx.beginPath();mctx.moveTo(R,R-10);mctx.lineTo(R+7,R+8);mctx.lineTo(R,R+4);mctx.lineTo(R-7,R+8);mctx.closePath();mctx.fill();
  mctx.restore();}
// Static skyline and vehicle lights share a reduced-resolution planar reflection.
// Only above-road geometry belongs to layer 1, so streets never sample themselves.
const mirror=new THREE.PerspectiveCamera(),wetTarget=new THREE.WebGLRenderTarget(384,216);
const wet={value:0},resolution={value:new THREE.Vector2()},viewDir=new THREE.Vector3();
mirror.layers.set(1);
for(const l of [sun,hemi,sky])l.layers.enable(1);
const strobes=[0xff072d,0x006aff].map(color=>{
  const l=new THREE.PointLight(color,0,21,1.5);scene.add(l);l.layers.enable(1);return l;
});
let quality=[0,1,2,3].includes(save.quality)?save.quality:(isTouch?1:2);
function setQuality(i){
  quality=save.quality=i;
  renderer.setPixelRatio(Math.min(devicePixelRatio,[.75,1,1.5,2][i]));
  renderer.shadowMap.enabled=i>0;resize();
  $('quality').selectedIndex=i;
}
setQuality(quality);
$('quality').onchange=e=>{setQuality(e.target.selectedIndex);persist();};
for(const m of [roadMat,crossMat,hwyMat,plazaMat,walkMat]){
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{streetView:{value:wetTarget.texture},wet,resolution});
    shader.fragmentShader=`uniform sampler2D streetView;
      uniform float wet;
      uniform vec2 resolution;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(wet>0.001){
        vec2 screen=gl_FragCoord.xy/resolution;
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
        vec2 uv=vec2(screen.x,1.-screen.y)+grain*vec2(.002,.012);
        vec2 dy=vec2(0.,.009);
        vec3 reflection=(texture2D(streetView,uv).rgb*2.+texture2D(streetView,uv+dy).rgb+texture2D(streetView,uv-dy).rgb)*.25;
        float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight=outgoingLight*(1.-wet*.36)+min(reflection,vec3(2.))*wet*(.12+.45*grazing)*(1.+grain*.22);
      }
      #include <opaque_fragment>`);
  };
}
function streetPass(P){
  const title=state==='title',red=LB_R.emissiveIntensity>1;
  let source=null,nearest=55;
  const units=net&&net.live?net.cars.values():cops;
  for(const c of units){
    if(net&&net.live&&c.team!=='cop')continue;
    const d=Math.hypot(c.x-P.x,c.z-P.z);
    if(d<nearest){source=c;nearest=d;}
  }
  for(let i=0;i<2;i++){
    const l=strobes[i],s=i?1:-1;
    if(title)l.position.set(P.x-2,2,P.z+s*3);
    else if(source)l.position.set(source.x+s*Math.cos(source.h),source.y+2.6,source.z-s*Math.sin(source.h));
    l.intensity=title||source?(red===(i===0)?105:8):0;
  }
  wet.value=quality&&camera.position.y>.2&&!topDown?rain:0;
  if(wet.value<.01){wet.value=0;return;}
  const w=Math.round([0,256,448,720][quality]*Math.min(1,camera.aspect));
  wetTarget.setSize(w,Math.max(1,Math.round(w/camera.aspect)));
  renderer.getDrawingBufferSize(resolution.value);
  mirror.position.copy(camera.position);mirror.position.y=.06-camera.position.y;
  camera.getWorldDirection(viewDir);viewDir.y*=-1;
  mirror.lookAt(viewDir.add(mirror.position));
  mirror.projectionMatrix.copy(camera.projectionMatrix);
  renderer.shadowMap.autoUpdate=false;
  renderer.setRenderTarget(wetTarget);renderer.render(scene,mirror);
  renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;
}
function drawFrame(dt){
  const P=player;
  for(const c of [P,...cops,...traffic,...others])placeCar(c,dt);
  if(hooked){const a=cableGeo.attributes.position.array,h=hooked;a[0]=h.x-Math.sin(h.h)*3.6;a[1]=h.y+1.2;a[2]=h.z-Math.cos(h.h)*3.6;a[3]=P.x+Math.sin(P.h)*2;a[4]=P.y+.6;a[5]=P.z+Math.cos(P.h)*2;cableGeo.attributes.position.needsUpdate=true;cable.visible=true;}
  if(glowMesh)glowMesh.material.opacity=.45+.5*night;
  for(const rs of RACE_STARTS){rs.flag.rotation.y=Math.sin(clock*2+rs.x)*.3;rs.m.visible=!race;rs.m.rotation.y+=dt;}
  for(const c of race?race.cps:[])c.m.rotation.z+=dt*.8;
  updateRadio(dt);if(tickT>0){tickT-=dt;}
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
    const rr=crook.userData.run;animateCrew(crook,clock,rr?Math.sin(clock*11):0);if(rr){rr.t+=dt;crook.position.x+=(rr.x-crook.position.x)*dt*2;crook.position.z+=(rr.z-crook.position.z)*dt*2;crook.rotation.y=Math.atan2(rr.x-crook.position.x,rr.z-crook.position.z);if(rr.t>1.6){crook.visible=false;crook.userData.run=null;}}}
  for(const c of clouds.children){c.position.x+=c.userData.v*dt;if(c.position.x>1100)c.position.x=-400;}
  if(windmill)windmill.rotation.z+=dt*(1.2+rain);
  for(const ch of chimneys)if(Math.random()<.25&&Math.hypot(ch.x-P.x,ch.z-P.z)<300)burst(ch.x+rnd(-.5,.5),ch.y+.5,ch.z+rnd(-.5,.5),1,THEME==='cozy'?[0xd8d4dc,0xb8b4c0]:[0x6a4a9a,0x3a2a6a],1.2,3,-.6,2.6);
  // smoke when the car is hurt
  if(P.health<P.spec.hp*.5&&Math.random()<(P.health<P.spec.hp*.25?.6:.2))burst(P.x+Math.sin(P.h)*1.6,1.4,P.z+Math.cos(P.h)*1.6,1,P.health<P.spec.hp*.25?[0x444444,0x666666]:[0x888888,0xaaaaaa],.8,3,-1,1.2);
  stepParts(dt);
  // camera
  if(state==='title'){const a=.55+.16*Math.sin(clock*.22),r=camera.aspect<1?Math.max(7,4.25/camera.aspect):6.8;
    camera.position.set(P.x-r*Math.cos(a),1.9,P.z+r*Math.sin(a));camera.lookAt(P.x-(camera.aspect<1?0:1.45),camera.aspect<1?-.85:1.03,P.z-(camera.aspect<1?0:2.55));camInit=false;}
  else if(state==='photo')photoCam();
  else if(topDown){camera.position.set(P.x,90,P.z+1);camera.lookAt(P.x,0,P.z);}
  else{const fx=Math.sin(P.h),fz=Math.cos(P.h),sp=Math.hypot(P.vx,P.vz);
    const ck=camExtra(),tall=camera.aspect<1?1.55:1,dist=(7.35+sp*.072)*tall*ck[0],hgt=(3.05+sp*.027)*(tall>1?1.4:1)+ck[1];
    const want=lookBack?new THREE.Vector3(P.x+fx*7,P.y+3.2,P.z+fz*7):new THREE.Vector3(P.x-fx*dist,P.y+hgt,P.z-fz*dist);
    const look=lookBack?new THREE.Vector3(P.x-fx*10,P.y+1,P.z-fz*10):new THREE.Vector3(P.x+fx*5,P.y+1.3,P.z+fz*5);
    if(!camInit){camPos.copy(want);camLook.copy(look);camInit=true;}
    const kk=1-Math.exp(-(lookBack?20:6)*dt);camPos.lerp(want,kk);camLook.lerp(look,1-Math.exp(-10*dt));
    // keep the camera out of buildings
    const hitB=insideSolid(camPos.x,camPos.z);if(hitB&&camPos.y<hitB.h){camPos.x+=(P.x-camPos.x)*.35;camPos.z+=(P.z-camPos.z)*.35;}
    camera.position.copy(camPos);if(shake>0){camera.position.x+=rnd(-1,1)*shake;camera.position.y+=rnd(-1,1)*shake;camera.position.z+=rnd(-1,1)*shake;shake=Math.max(0,shake-dt*1.6);}
    camera.lookAt(camLook);
    if(trip===9&&escapeShot>0&&!book.open){
      escapeShot=Math.max(0,escapeShot-dt);
      const t=escapeShot/1.3;
      camera.position.y+=t*t*5;
      camera.lookAt(camLook.x,camLook.y,camLook.z);
    }
    const tf=62+sp*.28+(P.nitroOn?10:0);fov+=(tf-fov)*Math.min(1,dt*3);camera.fov=fov;camera.updateProjectionMatrix();}
  const sa=dayT*Math.PI*2;sun.position.set(P.x+Math.cos(sa)*70,90+Math.sin(sa+.6)*30,P.z+40);sun.target.position.set(P.x,0,P.z);
  // sounds
  if(AC){const sp=Math.abs(P.vf||0);const gear=Math.floor(sp/13),inG=(sp%13)/13;
    const pitch=onFoot?0:clamp(1.22-Math.sqrt(P.mass)*.22+(P.spec.max-36)*.006,.65,1.45);
    const f=state==='play'?(55+inG*70+gear*16+(playerInput().gas?10:0))*pitch:40;eng.o1.frequency.setTargetAtTime(f,AC.currentTime,.05);eng.o2.frequency.setTargetAtTime(f,AC.currentTime,.05);
    eng.g.gain.setTargetAtTime(state==='play'&&!onFoot?.05+Math.min(.05,sp/600):0,AC.currentTime,.1);eng.lp.frequency.setTargetAtTime(500+sp*25,AC.currentTime,.1);
    let nd=1e9,nc=null;for(const c of cops){const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<nd){nd=d;nc=c;}}
    const chasing=state==='play'&&((job&&job.picked)||angry)&&nc;
    if(chasing){const dx=P.x-nc.x,dz=P.z-nc.z,l=Math.hypot(dx,dz)||1;const vr=((nc.vx-P.vx)*dx+(nc.vz-P.vz)*dz)/l;const dop=1+clamp(vr/90,-.25,.25);
      const fast=heat>=3;const base=fast?(Math.floor(clock*4)%2?1300:850):900+350*Math.sin(clock*Math.PI*0.7);
      siren.o.frequency.setTargetAtTime(base*dop,AC.currentTime,.03);siren.g.gain.setTargetAtTime(.06*clamp(1-nd/170,0,1),AC.currentTime,.1);}
    else if(net&&net.live)netSiren();else siren.g.gain.setTargetAtTime(0,AC.currentTime,.2);
    screech.g.gain.setTargetAtTime(state==='play'&&P.onGround&&Math.abs(P.vl||0)>5?Math.min(.08,(Math.abs(P.vl)-5)*.01):0,AC.currentTime,.05);
    whoosh.g.gain.setTargetAtTime(P.nitroOn&&state==='play'?.12:0,AC.currentTime,.08);}
  if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').classList.remove('on');}
  drawHud();if(net)netHud();else{soloHud(dt);footHud();}drawMap();phoneLayout();
  $('game').classList.toggle('boosting',!!P.nitroOn&&!onFoot&&state==='play'&&quality>1);
  if(district)drawDistrict(P);else{streetPass(P);renderer.render(scene,camera)}
}
let last=performance.now();
let fbWas=false;
// Interiors use their own scene so a room can sit behind any shopfront
// without changing road collisions or the outdoor pursuit simulation.
let inside=null,showroomCar=null;
function nearestEntrance(p){
  if(!onFoot||net||footRide||hidingIn||p.y>1.4||bikeMenu||rentMenu)return null;
  let nearest=null,distance=3.1;
  for(const door of entrances){
    const dx=p.x-door.x,dz=p.z-door.z;
    if(Math.abs(dx)>distance||Math.abs(dz)>distance||dx*door.s+dz*door.c<.1)continue;
    const d=Math.hypot(dx,dz);
    if(d<distance){nearest=door;distance=d;}
  }
  return nearest;
}

const homes=save.estates??={},loot=save.cityLoot??={};
const estatePins=Object.keys(homes).map(k=>k.split('@')[1].split(',').map(Number));
function hintRoom(t){$('placeHint').textContent=t}
function closeChoices(){$('choices').style.display='none';$('choices').replaceChildren()}
function choices(title,options){
  const el=$('choices');el.textContent=title+'   ·   $'+save.cash;el.style.display='block';
  for(const [name,fn] of [...options,['Back',()=>{}]]){
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>{closeChoices();if(inside)fn()};el.append(b);
  }
}
function payRoom(price,fn){
  if(save.cash<price)return hintRoom('Need $'+(price-save.cash)+' more');
  save.cash-=price;fn();persist();
}
function changeRoom(level){
  const old=inside;inside=furnish(old.door,level);inside.world.add(player.mesh);old.dispose();
  $('placeName').textContent=inside.name;$('viewMode').textContent='Third person';
  hintRoom(level===2?'Space to land on green pads':'Approach a lit marker • E to use');roomFrame(0);
}
function useRoom(){
  const r=inside;if(!r)return;
  if($('choices').style.display==='block'){closeChoices();return}
  if(r.game){
    if(Math.abs(Math.sin((r.t-r.game.start)*3))<.38){const win=r.game.win;r.game=null;win();jingle([0,4,7],'triangle',.1)}
    else hintRoom('Missed • retry when the dot reaches the middle');
  }else r.near?.use();
}
$('useRoom').onclick=useRoom;
function indoorTick(r,dt){
  for(const tick of r.ticks)tick(dt,r);
  let dist=Infinity;r.near=null;
  for(const a of r.actions){
    const d=Math.hypot(a.x-r.x,a.z-r.z);
    if(d<a.range&&d<dist){dist=d;r.near=a}
  }
  const btn=$('useRoom'),game=r.game;
  btn.style.display=(r.near||game)&&$('choices').style.display!=='block'?'block':'none';
  if(game){
    const i=Math.round(10+10*Math.sin((r.t-game.start)*3));
    btn.textContent='E  ·  '+Array.from({length:21},(_,j)=>i===j?'●':Math.abs(j-10)<=3?'▮':'·').join('');
  }else if(r.near)btn.textContent='E  ·  '+r.near.title();
}
function garageModel(){
  const key=[save.sel,save.paint[save.sel],JSON.stringify(modsOf(save.sel)),THEME].join('/');
  if(showroomCar?.key!==key){
    const pc=carCols(save.sel),m=makeCar(CARS[save.sel].kind,pc.cozy,pc.space,{own:true});
    applyMods(m,save.sel);showroomCar={key,m};
  }
  return showroomCar.m;
}
function refreshParked(swap){
  if(wreckCar){
    const w=wreckCar,pc=carCols(save.sel),m=makeCar(CARS[save.sel].kind,pc.cozy,pc.space,{own:true});
    applyMods(m,save.sel);m.position.copy(w.mesh.position);m.rotation.copy(w.mesh.rotation);scene.remove(w.mesh);w.mesh=m;
    if(swap)Object.assign(w,{broken:false,health:specOf(save.sel).hp,nitro:specOf(save.sel).nitroCap,fuel:100});
  }
  persist();changeRoom(inside.level);
}

function furnish(door,level=0){
  const museum=trip===9&&door===orbit&&!level;
  const id=level===1?(door.id===0?12:door.id===1?6:4):door.id;
  const name=museum?"MIDNIGHT MUSEUM":[door.name,door.id===0?'Suite 12':door.id===1?'Food Court':'Orbit Offices','Sky Terrace','Hidden Vault'][level],accent=museum?"#ffd176":streets[id][1],home=id>=12,auto=id===5||id===8||id===10;
  const cafe=[0,2,6].includes(id),warehouse=id===9||id===11;
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.045,58);
  world.background=new THREE.Color(0x060c18);
  const blocks=[],materials=new Map(),surfaces=[],geometry=new Set();
  const ink=0x111c30,trim=0x25374f,cream=0xffe6b9,oak=0xa65f3d;
  function mat(color,light=false){
    if(color.isMaterial)return color;
    const k=color+'-'+light;
    if(!materials.has(k))materials.set(k,light?new THREE.MeshBasicMaterial({color,toneMapped:false}):std({color,roughness:.68}));
    return materials.get(k);
  }
  function mesh(shape,color,x,y,z,lit=false){
    const m=new THREE.Mesh(shape,mat(color,lit));m.position.set(x,y,z);world.add(m);geometry.add(shape);return m;
  }
  const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,24);
  function box(x,y,z,w,h,d,color,lit=false){
    const m=mesh(cube,color,x,y,z,lit);m.scale.set(w,h,d);return m;
  }
  function cylinder(x,y,z,r,h,color,lit=false){
    const m=mesh(round,color,x,y,z,lit);m.scale.set(r,h,r);return m;
  }
  function solid(x,z,w,d){blocks.push({x,z,w:w/2+.39,d:d/2+.39});}
  function art(x,y,z,w,h,draw,floor=false){
    const map=canvasTex(512,128,(c)=>draw(c));surfaces.push(map);
    const m=new THREE.MeshBasicMaterial({map,toneMapped:false});materials.set(map,m);
    const panel=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z);
    if(floor)panel.rotation.x=-Math.PI/2;
  }
  function label(x,y,z,w,h,word,floor=false){
    art(x,y,z,w,h,c=>{
      c.fillStyle='#081326';c.fillRect(0,0,512,128);c.fillStyle=accent;
      c.fillRect(0,5,512,4);c.fillRect(0,119,512,4);
      c.shadowBlur=15;c.shadowColor=accent;c.fillStyle='white';c.textAlign='center';
      c.font='italic 900 77px Arial';c.fillText(word,256,92,462);
    },floor);
  }
  world.add(new THREE.HemisphereLight(0xfff4e3,0x8b9ada,2.05));
  const sun=new THREE.DirectionalLight(0xffdfbb,1.45);sun.position.set(-3,7,5);world.add(sun);
  for(const s of [-1,1]){
    const l=new THREE.PointLight(s===1?accent:0xffbd78,32,12,1.55);l.position.set(s*4,3.6,-2);world.add(l);
  }
  const flooring=canvasTex(512,512,c=>{
    c.fillStyle='#151c2b';c.fillRect(0,0,512,512);
    const wood=home||cafe,dy=wood?32:128;
    for(let y=0;y<512;y+=dy)for(let x=0;x<512;x+=128){
      c.fillStyle=(wood?['#965e45','#875339','#774734']:['#455269','#4d5b71','#3e4b60'])[(x/128+y/dy*7)%3];
      c.fillRect(x+1,y+1,126,dy-2);c.fillStyle='#ffffff14';c.fillRect(x+2,y+1,125,2);
    }
  });
  flooring.repeat.set(3,2.5);surfaces.push(flooring);
  const tile=std({map:flooring,roughness:.42});materials.set(flooring,tile);
  const floor=mesh(new THREE.PlaneGeometry(16,13),tile,0,0,0);floor.rotation.x=-Math.PI/2;
  box(0,-.28,0,16.6,.53,13.5,ink);
  if(level!==2){box(0,2.6,-6.6,16.5,5.2,.3,ink);
  for(const s of [-1,1]){
    box(s*8.1,2.6,0,.3,5.2,13.3,trim);
    box(s*7.91,3.73,0,.08,.08,13,accent,true);
    box(s*7.91,.22,0,.09,.38,13,ink);
    box(s*4.9,.19,6.5,6.3,.38,.29,ink);
    box(s*1.65,.02,5.8,.07,.04,1.34,accent,true);
    for(const z of [-5,-2,1,4])box(s*7.82,1.9,z,.19,3.8,.14,ink);
    art(s*5.6,3.23,-6.41,3.75,2.22,c=>{
      const sky=c.createLinearGradient(0,0,0,128);sky.addColorStop(0,night>.5?'#142545':'#73bafa');sky.addColorStop(1,night>.5?accent:'#ffd8ac');
      c.fillStyle=sky;c.fillRect(0,0,512,128);
      for(let i=0;i<14;i++){
        const y=17+(i*43+id*29)%74;c.fillStyle='#132038';c.fillRect(i*38,y,36,130);
        for(let j=y+5;j<120;j+=9){c.fillStyle=j%3?'#ffcd83':accent;c.fillRect(i*38+6,j,6,4);c.fillRect(i*38+21,j,8,4);}
      }
      c.fillStyle='#080e1c';for(let j=0;j<=512;j+=128)c.fillRect(j,0,5,128);
    });
  }
  box(0,5,-6.39,16,.085,.09,accent,true);
  label(0,3.66,-6.35,6.25,1.65,name);
  // A complete envelope including the street-facing wall and lit ceiling.
  box(0,5.29,0,16.45,.2,13.45,ink);
  for(const x of [-6,-3,0,3,6]){
    box(x,5.11,0,.12,.17,13.2,trim);
    for(const z of [-4,0,4])box(x,5,z,.09,.05,2.6,Math.abs(x)===6?accent:cream,true);
  }
  for(const s of [-1,1]){
    box(s*4.87,2.6,6.59,6.52,5.2,.22,trim);
    box(s*1.61,1.85,6.42,.1,3.7,.1,0x43f5b3,true);
    for(const z of [-3.5,-.5,2.5]){
      box(s*7.88,2.03,z,.12,2.87,2.38,ink);
      box(s*7.79,1.98,z,.1,2.68,2.22,home||cafe?oak:trim);
      for(let k=0;k<6;k++)box(s*7.72,1.98,z-1+k*.39,.04,2.64,.056,ink);
    }
    box(s*4.72,2.17,6.42,4.85,2.96,.07,ink);
    for(const dx of [-1.4,0,1.4]){
      box(s*4.72+dx,2.15,6.34,1.32,2.68,.04,0x26446b);
      box(s*4.72+dx,3.37,6.3,1.24,.05,.03,accent,true);
    }
  }
  }
  box(0,4.47,6.59,3.3,1.46,.22,ink);
  const panel=box(0,1.84,6.58,3.15,3.7,.1,0x132e42);
  for(const x of [-.15,.15])box(x,1.46,6.38,.06,.63,.09,cream,true);
  label(0,4.24,6.39,3.21,.82,'EXIT');
  world.children.at(-1).rotation.y=Math.PI;
  box(0,3.69,6.39,3.28,.075,.09,0x43f5b3,true);
  label(0,.035,5.84,3,.87,'EXIT  ▼',true);
  for(const side of [-1,1]){
    // Floor lights and fluted walls frame the walkway.
    for(let i=0;i<5;i++)box(side*(3.3+i*.71),.91,-6.37,.088,1.8,.1,oak);
    for(const z of [-4.7,-1.7,1.3,4.3])box(side*7.8,2.42,z,.11,1.56,.095,cream,true);
    box(side*1.19,.018,3.77,.035,.018,3.05,accent,true);
  }
  if(cafe){
    for(const side of [-1,1]){
      // Pendant shades hang above the outside seats.
      for(const z of [-1.08,2.72]){
        const x=side*5.8;
        cylinder(x,3.68,z,.021,.88,ink);
        mesh(new THREE.CylinderGeometry(.15,.36,.32,12),ink,x,3.12,z);
        cylinder(x,2.95,z,.34,.054,0xffcf82,true);
      }
      art(side*1.62,1.98,-6.42,2.73,1.17,c=>{
        c.fillStyle='#10192a';c.fillRect(0,0,512,128);c.font='bold 32px monospace';c.fillStyle=accent;
        c.fillText(id===0?'CHECK IN':side<0?'HOUSE SPECIALS':'DRINKS',22,38);
        c.fillStyle='#ffffff';c.font='25px monospace';c.fillText(id===0?'LOBBY    •   LEVEL 01':side<0?'Lunch set        12':'Cold brew       04',22,78);
        c.fillText(id===0?'OPEN     •   24 HOURS':side<0?'Daily special    09':'Iced tea        03',22,110);
      });
    }
  }
  function plant(x,z){
    solid(x,z,.77,.77);cylinder(x,.36,z,.42,.72,cream);cylinder(x,.74,z,.46,.12,ink);
    const leaf=new THREE.SphereGeometry(1,8,6);
    for(let j=0;j<7;j++){
      const a=j*2.4,m=mesh(leaf,j%2?0x38b68b:0x186850,x+Math.cos(a)*.26,1.27,z+Math.sin(a)*.26);
      m.scale.set(.18,.68,.21);m.rotation.z=Math.cos(a)*-.64;m.rotation.x=Math.sin(a)*.64;
    }
  }
  function sofa(x,z,w){
    solid(x,z,w,1.4);box(x,.4,z,w,.68,1.4,ink);box(x,1,z-.6,w,1.14,.25,accent);
    for(let j=-1;j<=1;j++)box(x+j*w/3,.78,z,w/3-.04,.25,1.08,accent);
    for(const s of [-1,1])box(x+s*(w/2-.1),.84,z,.22,.58,1.34,trim);
  }
  function shelf(x,z,w){
    solid(x,z,w,.88);
    box(x,1.1,z-.4,w,2.2,.12,ink);
    for(let j=0;j<3;j++){
      box(x,.32+j*.65,z,w,.12,.86,oak);
      for(let k=0;k<7;k++)box(x+(k-3)*w/7,.58+j*.65,z,w/8,.38+(k%2)*.14,.44,[cream,accent,0xf27452,trim][(k+j)%4]);
    }
    box(x,2.22,z,w,.08,.86,accent,true);
  }
  function counter(){
    solid(0,-3.88,6,1.14);box(0,.62,-3.88,6,1.24,1.1,trim);
    box(0,1.3,-3.88,6.18,.17,1.27,cream);box(0,1.12,-3.3,5.96,.06,.06,accent,true);
    for(let i=-8;i<=8;i++)box(i*.33,.58,-3.32,.13,.95,.05,oak);
    box(1.99,1.64,-3.92,.7,.53,.38,ink);box(1.99,1.68,-3.71,.6,.29,.025,accent,true);
  }
  const stools=[];
  function booth(x,z){
    cylinder(x,.022,z,1.03,.024,0x372029);
    cylinder(x,.54,z,.11,1.08,ink);cylinder(x,1.1,z,.91,.15,oak);solid(x,z,1.72,1.72);
    for(const s of [-1,1]){
      const a=x+s*1.31;
      const parts=[cylinder(a,.34,z,.11,.68,ink),cylinder(a,.69,z,.38,.13,accent)];
      solid(a,z,.64,.64);stools.push({a,z,parts,block:blocks.at(-1)});
      cylinder(x+s*.4,1.32,z,.12,.31,cream);
    }
  }
  function crate(x,z){
    solid(x,z,1.65,1.65);box(x,.76,z,1.65,1.52,1.65,oak);
    for(const s of [-1,1])box(x+s*.48,.78,z,.13,1.57,1.7,ink);
    box(x,.8,z+.83,.62,.39,.03,cream);
  }
  if(museum){/* Exhibits use the interaction helpers below. */}
  else if(level===2){
    world.background=new THREE.Color(0x162951);
    for(let i=-6;i<=6;i++){
      const h=4+Math.abs(i*13)%11;
      box(i*3,h/2-4,-15,2.85,h,3,trim);
      for(let j=0;j<h-4;j++)box(i*3,j+.3,-13.46,2,.17,.08,j%2?accent:cream,true);
    }
    box(0,.49,-6.42,16,.98,.2,ink);sofa(-4,-2,4);plant(5,-4);
  }else if(level===1&&door.id===4){
    for(const x of [-4,4])for(const z of [-3,1]){
      box(x,.6,z,3,1.2,1.2,oak);solid(x,z,3,1.2);
      box(x,1.8,z,1.65,1,.17,ink);box(x,1.8,z+.1,1.45,.8,.05,accent,true);
    }
  }else if(id===7||level===3){
    sofa(-4,1,4);sofa(4,2,4);
  }else if(home){
    sofa(-4,-2.9,4.8);shelf(4,-5.6,4.7);
    box(-4,.02,-.64,5.7,.025,3.1,0x7b3246);
    box(-4,.38,-.55,2.75,.68,1.17,oak);solid(-4,-.55,2.75,1.17);
    box(4.7,.36,.45,3.65,.72,4.2,cream);box(4.7,.76,1.06,3.71,.22,3,accent);
    for(const x of [3.9,5.5])box(x,.85,-1.02,1.26,.27,.76,0xffffff);solid(4.7,.45,3.7,4.2);
  }else if(auto){
    for(const s of [-1,1]){
      shelf(4.9*s,-5.57,4.5);solid(s*4.25,.5,3.15,5.1);
      box(s*4.25,.12,.5,3.15,.24,5.1,ink);
      for(const dx of [-1,1])box(s*4.25+dx*1.43,.26,.5,.08,.03,5,accent,true);
      if(s<0){
        const model=garageModel();
        world.add(model);model.position.set(-4.25,.26,.5);
        model.traverse(o=>{if(o.material===hconeMat)o.visible=false;});
      }else{
        for(const x of [3.6,4.95])for(let j=0;j<3;j++)cylinder(x,.48+.41*j,.65,.61,.38,0x141721);
        box(4.25,.79,-1,2.61,1.04,1,accent);
      }
    }
  }else if(warehouse){
    shelf(0,-5.68,5.85);
    for(const s of [-1,1])for(const z of [-3.6,1.9]){crate(s*5.5,z);crate(s*3.66,z);}
    for(const x of [-2,2])box(x,.015,0,.1,.03,10,0xffac33);
  }else{
    counter();
    if(cafe){
      if(id===0){sofa(-4.73,.1,4.37);sofa(4.73,.1,4.37);}
      else for(const s of [-1,1])for(const z of [-.93,2.83])booth(s*4.6,z);
    }else{
      for(const s of [-1,1]){
        if(id!==1||s>0)shelf(s*4.7,-1.26,4.33);shelf(s*4.7,2.43,4.33);
        if(id===3)for(const z of [-1.26,2.43])for(const dx of [-1,1]){
          const disc=cylinder(s*4.7+dx,1.5,z+.44,.49,.07,ink);disc.rotation.x=Math.PI/2;
          cylinder(s*4.7+dx,1.5,z+.49,.19,.082,accent).rotation.x=Math.PI/2;
        }
      }
    }
  }
  plant(-7,5.37);plant(7,5.37);
  const actions=[],ticks=[];
  function action(x,z,text,use,range=2){
    const title=typeof text==='function'?text:()=>text;
    const marker=cylinder(x,.047,z,.32,.032,0x61ffcf,true);
    actions.push({x,z,title,use,range,marker});
  }
  function timing(win){inside.game={start:inside.t+.53,win};hintRoom('Press E or tap when ● crosses the center bars')}
  const brass=0xe5aa52;
  function meridian(x,y,z){
    const compass=new THREE.Group();compass.position.set(x,y,z);world.add(compass);
    function mount(m){compass.add(m);return m}
    mount(cylinder(0,0,0,.62,.15,brass)).rotation.x=Math.PI/2;
    mount(cylinder(0,0,.089,.532,.05,ink)).rotation.x=Math.PI/2;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;mount(box(.445*Math.sin(a),.445*Math.cos(a),.13,.023,i%4?.059:.144,.042,brass,true)).rotation.z=-a;
    }
    for(const s of [-1,1])mount(mesh(new THREE.ConeGeometry(.11,.43,4),s>0?0xff5434:cream,0,.202*s,.18,true)).rotation.z=s===1?0:Math.PI;
    mount(mesh(new THREE.TorusGeometry(.137,.035,8,22),brass,0,.722,0));
    return compass;
  }
  if(museum){
    // The catalogue slides aside on its track to expose an illuminated negative.
    const boxBack=box(0,2.35,-5.96,3.74,3.95,.34,ink);
    solid(0,-5.96,3.74,.34);
    art(0,2.47,-5.77,2.65,2.72,g=>{
      g.fillStyle='#82fae8';g.fillRect(0,0,512,128);
      g.fillStyle='#142345';g.beginPath();g.ellipse(255,46,51,17,0,0,7);g.fill();
      g.fillRect(173,62,164,44);g.fillRect(332,65,85,10);g.fillRect(405,49,11,23);
      g.fillStyle='#ffde91';g.beginPath();g.arc(408,43,19,0,7);g.fill();
      g.fillStyle='#081830';g.font='bold 16px monospace';g.fillText('CAM 07     +1 DAY    00:39',93,124);
    });
    const shelf=new THREE.Group();world.add(shelf);
    function panel(x,y,w,h,col){
      const m=box(x,y,-5.58,w,h,.23,col);shelf.add(m);return m
    }
    panel(0,2.32,3.74,4,oak);
    for(let i=0;i<5;i++){
      for(let j=0;j<14;j++){
        const m=panel(-1.62+.25*j,.82+.74*i,.21,.46+.045*((j+i)%4),[ink,0x802639,0x136568,0x503442][(j+i*3)%4]);m.position.z+=.13;
      }
      panel(0,.45+.74*i,3.72,.07,brass).position.z+=.21
    }
    const glow=new THREE.PointLight(0x51ffdf,0,7);glow.position.set(0,2,-5);world.add(glow);
    const socket=[];
    for(let i=0;i<3;i++)socket.push(box((i-1)*.5,4.56,-5.4,.29,.14,.14,brass,true));
    action(0,-4.88,()=>archive.linked?'Read the negative':'Inspect the hidden archive',revealArchive,1.7);
    const cache=actions[actions.length-1];
    let revealed=false;
    ticks.push((dt,r)=>{
      const open=archive.clues.length===3;
      if(open&&!revealed){revealed=true;jingle([0,3,7,12],'triangle',.16);hintRoom('A shelf slides open behind the compass • look for the green light')}
      for(let i=0;i<3;i++)socket[i].material=mat(archive.clues.includes(i)?0x7effda:0x503842,true);
      shelf.position.x=Math.min(3.8,shelf.position.x+(open?dt*2.1:0));
      glow.intensity=open?1.85+.38*Math.sin(r.t*3):0;
      cache.marker.visible=open;cache.range=open?1.7:0;
    });

    const velvet=0x16404b;
    box(0,.024,1,3.6,.025,10.7,velvet);
    for(const side of [-1,1]){
      box(side*1.72,.047,1,.045,.022,10.7,brass,true);
      for(const z of [-5.5,.3,4.9]){
        const x=side*6.75;
        cylinder(x,2.5,z,.29,5,cream);solid(x,z,.65,.65);
        for(const y of [.16,4.77])cylinder(x,y,z,.47,.31,brass);
      }
      for(let k=0;k<4;k++)box(side*(2.12+k*.46),4.6-k*.24,-6.17,.21,.69,.25,brass);
    }
    // Painted harbor, with the moon reflected between the rooftops.
    box(-4.38,2.18,-4.42,4.36,2.76,.29,brass);solid(-4.38,-4.42,4.36,.38);
    art(-4.38,2.18,-4.25,4.1,2.5,c=>{
      const grad=c.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#191744');grad.addColorStop(.67,'#dc7883');grad.addColorStop(.68,'#084361');grad.addColorStop(1,'#071729');
      c.fillStyle=grad;c.fillRect(0,0,512,128);
      c.fillStyle='#fff1bc';c.beginPath();c.ellipse(294,39,40,17,0,0,7);c.fill();
      for(let i=0;i<31;i++){const h=10+i*31%37;c.fillStyle='#141736';c.fillRect(i*17,88-h,17,h);c.fillStyle='#ffbf7c';c.fillRect(i*17+4,92-h,4,2)}
      for(let j=0;j<12;j++){c.fillStyle='#ffd6a3';c.fillRect(260+Math.sin(j*2)*24,90+j*3,60-j*3,1)}
    });
    label(-4.38,.62,-4.2,2.72,.5,'LOW TIDE');
    action(-4.38,-3.43,'Study the painting',()=>inspectRelic(0));
    function plinth(x,z,title){
      cylinder(x,.58,z,.77,1.16,ink);solid(x,z,1.54,1.54);
      for(const y of [.09,1.15])cylinder(x,y,z,.82,.09,brass);
      label(x,.68,z+.79,1.24,.36,title);
    }
    plinth(4.24,-3.13,'ORRERY');
    mesh(new THREE.SphereGeometry(.34,20,16),0xffbf4d,4.24,2.28,-3.13,true);
    for(let i=0;i<3;i++){
      const hoop=mesh(new THREE.TorusGeometry(.76+i*.14,.035,7,48),brass,4.24,2.28,-3.13);
      hoop.rotation.x=.45*i;ticks.push((dt,r)=>hoop.rotation.y=r.t*(.35+i*.23));
    }
    action(4.24,-1.96,'Read the orrery',()=>inspectRelic(1));
    plinth(-4.45,1.58,'DISPATCH');
    box(-4.45,1.32,1.58,1.11,.23,.92,cream).rotation.y=.23;
    const seal=cylinder(-4.45,1.45,1.96,.24,.12,0xcb293d);seal.rotation.x=1.05;
    label(-4.45,1.48,2.16,.36,.29,'★');
    action(-3.33,1.58,'Inspect the seal',()=>inspectRelic(2));
    plinth(0,-3.29,'MERIDIAN');
    const compass=meridian(0,2.08,-3.29);
    action(0,-2.13,()=>archive.taken?'Choose a contact':archive.solved?'Take Meridian Compass':'Examine compass',()=>archive.solved?takeCompass():compassPuzzle());
    curator??=makeBandit('inez');world.add(curator);curator.position.set(3.95,0,1.34);solid(3.95,1.34,.74,.74);
    action(3.19,1.64,'Talk to Inez',()=>{
      archive.met=true;persist();
      letter('INEZ SOL   /   CURATOR','“You’re early.”','“I watched you put that compass back in its case last night. Same coat, same face. You told me to hide the dates in plain sight.”\n\nHer badge is a little gold star.\n\n“Read the canvas, the seal and the orrery. Connect them in your journal. And don’t answer Seven.”',[['Record testimony']]);
    });
    const lamps=world.children.filter(m=>m.isLight&&m!==glow).map(m=>[m,m.intensity]);
    ticks.push((dt,r)=>{
      animateCrew(curator,r.t);curator.rotation.y=Math.atan2(r.x-3.95,r.z-1.34);
      compass.visible=!archive.taken;compass.rotation.y=.48*Math.sin(r.t);compass.position.y=2.13+.075*Math.sin(r.t*2);
      if(archive.taken)for(const [lamp,v] of lamps)lamp.intensity=v*(dim?.09:.28);
    });
  }
  const estate=door.id+'@'+Math.round(door.x)+','+Math.round(door.z);
  const property=auto?'garage':'apartment';
  if((auto||home)&&!level){
    if(save.eclipse?.done&&homes[estate]){
      const trophy=meridian(0,2.09,-5.64);trophy.scale.setScalar(.84);
      label(0,1.26,-5.62,2.4,.52,'MERIDIAN   /   01');
      ticks.push((dt,r)=>trophy.rotation.y=.48*Math.sin(r.t));
      action(0,-4.82,'Review the compass',()=>{archive=save.eclipse;ending(true)},1.32);
    }
    const price=auto?450:300;
    box(-2.8,.56,5.84,1.12,1.12,.59,trim);solid(-2.8,5.84,1.12,.59);
    box(-2.8,1.21,5.84,1.18,.12,.63,accent,true);
    label(-3,2.98,5.96,2.5,.63,homes[estate]?'HOME':'FOR SALE');world.children.at(-1).rotation.y=Math.PI;
    if(homes[estate]>1){
      box(0,.031,1.08,3.74,.02,2.8,0x743396);
      for(const s of [-1,1]){plant(s*2,4.96);box(s*2.6,2,6, .06,3.8,.06,0xff72bd,true)}
      sofa(-4.6,4.93,3.3);
    }
    action(-2.8,4.76,()=>homes[estate]?'Manage '+property:'Buy '+property+' • $'+price,()=>{
      if(!homes[estate])return choices('Buy this '+property, [['Purchase • $'+price,()=>payRoom(price,()=>{homes[estate]=1;estatePins.push([door.x,door.z]);changeRoom(0);hintRoom('Keys received • welcome home')})]]);
      const opts=[['Rest • recharge',()=>{player.nitro=player.spec.nitroCap;footGrace=10;hintRoom('Full stamina • 10s street grace')}]];
      if(homes[estate]===1)opts.push(['Velvet sofa, rug & lighting • $85',()=>payRoom(85,()=>{homes[estate]=2;changeRoom(0)})]);
      if(auto)for(const k of Object.keys(CARS))if(save.owned[k]&&k!==save.sel)opts.push(['Display & drive '+CARS[k].name,()=>{save.sel=k;refreshParked(true)}]);
      choices('My '+property,opts);
    });
  }
  if(auto){
    label(-4.25,2.12,-2.8,3.8,.77,CARS[save.sel].name);
    action(-2.18,.5,'Respray • $35',()=>choices('Select finish',PAINTS.flatMap((p,i)=>save.paint[save.sel]===i?[]:[[p.n,()=>payRoom(35,()=>{save.paint[save.sel]=i;refreshParked(false)})]])));
    action(2.18,.5,'Repair bench',()=>timing(()=>{
      if(wreckCar){Object.assign(wreckCar,{broken:false,health:specOf(save.sel).hp,fuel:100});clearFootWrenches()}
      hintRoom('Vehicle repaired and refueled');
    }));
    label(4.2,2.25,-1,2.7,.67,'SERVICE');
  }
  for(const {a,z,parts,block} of stools){
    action(a,z,'Slide stool',()=>{
      const next=block.z===z?z-1.14:z;
      if(Math.abs(inside.x-a)<block.w&&Math.abs(inside.z-next)<block.d)return hintRoom('Stand to the side');
      block.z=next;for(const part of parts)part.position.z=next;
      seat.z=next;seat.marker.position.z=next;
    },1.46);
    const seat=actions.at(-1);
  }
  const lights=world.children.filter(o=>o.isLight).map(o=>[o,o.intensity]);
  let dim=false;
  box(2.7,1.46,6.16,.4,.68,.2,cream,true);
  action(2.68,5.21,()=>dim?'Lights on':'Dim lights',()=>{dim=!dim;for(const [o,v] of lights)o.intensity=v*(dim?.14:1)});
  let open=false;
  action(0,5.74,()=>open?'Close doors':'Open doors',()=>{open=!open;panel.visible=!open},1.55);
  ticks.push((dt,r)=>{if(r.z>5.9&&!open){open=true;panel.visible=false}});
  if(home){
    box(-4,1.92,-5.92,3.5,1.86,.17,ink);
    label(-4,1.92,-5.8,3.34,1.67,'NIGHT FM');const display=world.children.at(-1);display.visible=false;
    action(-4,-4.7,'Toggle music TV',()=>{display.visible=!display.visible;if(display.visible)jingle([0,7,11,14,9,4,0],'triangle',.15,.18)});
  }
  if(!museum&&!level&&[0,1,4].includes(id)){
    box(4.9,1.65,-5.92,2.65,3.3,.8,trim);solid(4.9,-5.92,2.65,.8);
    for(const x of [4.3,5.5])box(x,1.55,-5.49,1.15,3,.08,0x668899);
    label(4.9,3.46,-5.4,2.6,.62,'LIFT');
    action(4.9,-4.46,'Call elevator',()=>choices('Select floor',[[id===0?'Suite 12':id===4?'Studio offices':'Food court',()=>changeRoom(1)],['Sky terrace',()=>changeRoom(2)]]));
  }
  if(level)action(0,4.86,'Return downstairs',()=>changeRoom(0),1.4);
  if(id===7){
    const start=world.children.length;
    box(0,1.5,-4.98,14,3,2.4,cream);box(0,.68,-3.74,14,.25,.1,accent,true);
    for(let x=-6;x<=6;x+=2)box(x,1.94,-3.74,1.68,1.25,.12,0x143050);
    const train=world.children.slice(start).map(o=>[o,o.position.x]);solid(0,-5,16,2.6);
    ticks.push((dt,r)=>{const t=r.t%13;for(const [o,x] of train)o.position.x=x+(t<8?0:t<10.5?(t-8)**2*3:-3*(13-t)**2)});
    action(0,-2.8,()=>inside.t%13<8?'Board express':'Wait for train',()=>{
      if(inside.t%13>=8)return hintRoom('Next train in '+Math.ceil(13-inside.t%13)+'s');
      const stops=entrances.filter(e=>e.id===7&&e!==door).sort((a,b)=>a.x-b.x);
      choices('Metro express',stops.filter((_,i)=>i%Math.ceil(stops.length/6)===0).map(e=>['Station '+Math.round(e.x/BL)+' / '+Math.round(e.z/BL),()=>{
        player.x=e.x+e.s*1.25;player.z=e.z+e.c*1.25;player.y=heightAt(player.x,player.z);inside.door=e;leaveInterior();
      }]));
    });
  }
  if(!museum&&!level&&!auto&&!home&&id!==7){
    const vend=cafe||id===1,x=-2.08,z=4.76;
    box(x,1.16,z,1.17,2.32,.77,ink);solid(x,z,1.17,.77);
    label(x,1.59,z+.4,1.07,.59,vend?'FIZZ':'PULSE');
    for(let i=-1;i<=1;i++)cylinder(x+i*.27,1,z+.44,.1,.14,[accent,cream,0x75ffaf][i+1],true);
    action(x,3.8,vend?'Vending machine':'Play Pulse',()=>{
      if(vend)return choices('Refreshments',[
        ['Recharge stamina • $5',()=>payRoom(5,()=>{player.nitro=player.spec.nitroCap;hintRoom('Full energy')})],
        ['Road repair kit • $25',()=>payRoom(25,()=>{save.kits=(save.kits||0)+1;hintRoom('Auto repair below 30% health')})]]);
      timing(()=>{save.cash+=20;addXP(5);hintRoom('Perfect beat • +$20')});
    });
  }
  if(warehouse||level===3){
    const x=3.5,z=-.72,first=world.children.length;
    crate(x,z);const pieces=world.children.slice(first),block=blocks.at(-1);
    const key=estate+'/'+level;
    action(x,z,'Supply crate',()=>choices('Freight',[
      ['Push',()=>{
        const dx=block.x>4?-1.45:1.45;
        if(Math.abs(inside.x-block.x-dx)<block.w&&Math.abs(inside.z-z)<block.d)return hintRoom('Stand clear of the crate');
        block.x+=dx;for(const m of pieces)m.position.x+=dx;a.x+=dx;a.marker.position.x+=dx;
      }],
      ['Smash & collect',()=>{
        blocks.splice(blocks.indexOf(block),1);actions.splice(actions.indexOf(a),1);a.marker.visible=false;
        for(const m of pieces)m.visible=false;
        for(let j=0;j<13;j++){
          const chip=box(block.x,.8,z,.26,.18,.32,oak);let v=2+Math.random()*3;
          ticks.push(dt=>{if(chip.position.y<.12)return;chip.rotation.z+=dt*5;chip.position.x+=dt*Math.sin(j)*2;chip.position.z+=dt*Math.cos(j)*2;chip.position.y+=v*dt;v-=dt*12});
        }
        if(loot[key])return hintRoom('Already collected');
        loot[key]=1;save.cash+=level?200:70;
        if(level){save.gear??={};save.gear.hat=(save.gear.hat||0)+1}save.kits=(save.kits||0)+1;addXP(25);hintRoom((level?'Disguise + ':'')+'Repair kit • +$'+(level?200:70));
      }]
    ]),2.35);
    const a=actions.at(-1);
    if(!level)action(-6.98,-1,'Inspect loose panel',()=>changeRoom(3));
  }

  if(level===1&&door.id===4)for(const x of [-4,4])for(const z of [-3,1])action(x,z+1.1,'Sync terminal',()=>timing(()=>{save.cash+=15;addXP(4);hintRoom('Data synced • +$15')}));
  if(level===2){
    const path=[[-2,2],[1,0],[4,-2],[1,-4]],pads=[];
    let index=0;
    for(const [x,z] of path){
      const pad=box(x,.085,z,1.85,.15,1.85,trim);pads.push(pad);
      for(const s of [-1,1])box(x+s*.85,.17,z,.07,.04,1.8,accent,true);
    }
    label(0,2.2,-6.31,5,.89,'JUMP • SPACE');
    hintRoom('Jump on the glowing pads');
    ticks.push((dt,r)=>{
      const pad=pads[index];if(!pad)return;
      pad.material=mat(0x47e5ac,true);
      if(r.land&&Math.hypot(pad.position.x-r.x,pad.position.z-r.z)<1.25){
        pad.material=mat(cream,true);index++;jingle([0,7],'triangle',.08);
        if(index===4){save.cash+=95;addXP(18);hintRoom('Sky run complete • +$95')}
        else hintRoom(index+' / 4 • jump to the next pad');
      }
      r.land=false;
    });
  }
  if(!level&&id===1){
    for(let i=0;i<9;i++)box(-5.7,.13+i*.14,-2.45-i*.37,1.85,.25+i*.28,.4,trim);
    solid(-5.7,-3.9,1.85,3.4);
    label(-5.7,2.6,-5.7,3,.7,'FOOD COURT');
    action(-5.7,-2.04,'Ride escalator',()=>{inside.escalate=0});
    ticks.push((dt,r)=>{if(r.escalate!=null){r.escalate+=dt;r.x=-5.7;r.z=-2.08-2.3*r.escalate;r.lift=1.65*r.escalate;if(r.escalate>1.25)r.arrive=true}});
  }
  if(cafe&&id!==0&&level!==2){
    for(const x of [-1,0,1]){cylinder(x,1.44,-3.83,.33,.14,ink);cylinder(x,1.52,-3.83,.27,.04,0xff9635,true)}
    action(0,-2.65,'Kitchen • time the order',()=>timing(()=>{player.nitro=player.spec.nitroCap;save.cash+=12;addXP(4);hintRoom('Order served • +$12 and full energy')}));
  }
  if(warehouse&&!level){
    const platform=box(-4.6,.1,-.78,2.75,.21,1.8,trim);
    const stripe=box(-4.6,.23,-.78,2.74,.05,.12,accent,true);
    let active=false;
    action(-4.6,-.78,'Toggle cargo lift',()=>{active=!active},1.52);
    ticks.push((dt,r)=>{
      const h=active?.85*(1-Math.cos(r.t*2)):0;
      platform.position.y=.1+h;stripe.position.y=.23+h;
      r.lift=Math.abs(r.x+4.6)<1.38&&Math.abs(r.z+.78)<.9?h+.2:0;
    });
  }
  const seen=museum||!!level||!!save.visited?.[id],token=new THREE.Group();world.add(token);
  const coin=mesh(new THREE.TorusGeometry(.51,.095,8,32),0xffca42,0,0,0,true);
  token.add(coin);const star=mesh(new THREE.OctahedronGeometry(.33),0xffee98,0,0,0,true);token.add(star);
  token.position.set(0,1.1,home||warehouse?-3.7:-1.71);token.visible=!seen;
  const shadow=cylinder(0,.058,0,.56,.025,ink);
  return {world,cam,blocks,museum,name,actions,ticks,level,door,token,shadow,x:0,z:2.95,t:0,step:0,yaw:0,pitch:0,first:true,drag:null,
    dispose(){for(const item of [...materials.values(),...geometry,...surfaces])item.dispose();}};
}
function enterInterior(door){
  if(state!=='play'||net||!onFoot||footRide||inside)return;
  inside=furnish(door);if(inside.museum&&rail)inside.x=[0,1.1,-1.1,2.2][rail.seat]||0;
  state='inside';
  if(AC)for(const sound of [eng,siren,screech,whoosh])sound.g.gain.setTargetAtTime(0,AC.currentTime,.05);
  inside.world.add(player.mesh);
  player.mesh.rotation.set(0,Math.PI,0);player.mesh.visible=true;
  player.vx=player.vz=player.vf=player.vl=0;
  document.body.classList.add('indoors');$('game').classList.remove('boosting');
  $('placeName').textContent=inside.name;
  $('roomBar').style.setProperty('--local',streets[door.id][1]);
  $('placeHint').textContent=inside.museum?'Find three exhibits • E to inspect':door.id>=12||[5,8,10].includes(door.id)?'Property desk behind you on the left':inside.token.visible?'Find the gold ring for $50':'Explored • Walk to EXIT';
  $('viewMode').textContent='Third person';$('roomExit').blur();jingle([0,7],'triangle',.07);
  roomFrame(0);
}
function leaveInterior(){
  if(!inside)return;
  if(inside.train&&rail.view.phase!=='road'&&rail.view.phase!=='done')return railDesk();
  if(inside.train){for(const suite of rail.suites)if(suite&&suite!==inside)suite.dispose();rail.suites=[]}
  const room=inside;inside=null;closeChoices();$('useRoom').style.display='none';
  player.mesh.visible=true;scene.add(player.mesh);room.dispose();
  player.h=room.door.a;player.mesh.position.set(player.x,player.y,player.z);
  player.mesh.rotation.set(0,player.h,0);camInit=false;
  document.body.classList.remove('indoors');state='play';$('roomExit').blur();$('roomExit').textContent='Exit ↗';
  msg('Back on the street',1.2);
}
function roomFrame(dt){
  const r=inside,p=player.mesh,cam=r.cam;
  r.t+=dt;
  if(r.game||$('choices').style.display==='block')dt=0;
  const inp=playerInput(),right=inp.steer,forward=Number(!!inp.gas)-Number(!!inp.brake);
  r.yaw+=((key.r?1:0)-(key.q?1:0))*dt*2.35;
  const sn=Math.sin(r.yaw),cs=Math.cos(r.yaw);
  const dx=cs*right+sn*forward,dz=sn*right-cs*forward,length=Math.hypot(dx,dz);
  const speed=(inp.nitro?7.4:4.9)*dt/Math.max(1,length);
  // Clamp each axis at the furniture edge so diagonal movement slides along it.
  let x=clamp(r.x+dx*speed,-7.25,7.25),z=clamp(r.z+dz*speed,-5.83,r.train?5.8:6.2);
  for(const b of r.blocks)if(Math.abs(r.z-b.z)<b.d&&Math.abs(x-b.x)<b.w)
    x=b.x+Math.sign(r.x-b.x)*(b.w+.001);
  for(const b of r.blocks)if(Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)
    z=b.z+Math.sign(r.z-b.z)*(b.d+.001);
  r.x=x;r.z=z;
  if(r.jump){r.jump=Math.max(0,r.jump-dt);r.land=!r.jump}
  indoorTick(r,dt);
  if(r.arrive){changeRoom(1);return}
  const rise=(r.lift||0)+(r.jump?8*r.jump*(.72-r.jump):0);
  if(Math.abs(r.x)<1.58&&r.z>=6.12){leaveInterior();return;}
  if(length>.05){r.step+=speed*2.45;p.rotation.y=Math.atan2(dx,dz);}
  const swing=length>.05?Math.sin(r.step)*.76:0;
  animateCrew(p,r.t,-swing,rise>0?Math.min(1,rise):0);
  p.position.set(r.x,rise+Math.abs(swing)*.105,r.z);r.shadow.position.set(r.x,.058,r.z);
  r.token.rotation.y=r.t*2;r.token.position.y=1.22+.15*Math.sin(3*r.t);
  if(r.token.visible&&Math.hypot(r.x-r.token.position.x,r.z-r.token.position.z)<.97){
    r.token.visible=false;save.visited=save.visited||{};save.visited[r.door.id]=true;
    save.cash+=50;persist();jingle([0,4,7,12],'triangle',.11);
    $('placeHint').textContent='+$50  •  '+Object.keys(save.visited).length+' / '+streets.length+' places explored';
  }
  cam.aspect=innerWidth/innerHeight;
  // Pull the follow camera in at walls and tall furnishings. Near a wall
  // the player's own head would fill the view, so use eye level there.
  let reach=0;
  const shoulder=Math.min(1.16,cam.aspect*1.15);
  if(!r.first)for(let dist=.1;dist<=3.7;dist+=.1){
    const shift=shoulder*Math.min(1,dist/2.25);
    const cx=r.x-sn*dist+cs*shift,cz=r.z+cs*dist+sn*shift;
    if(Math.abs(cx)>7.57||Math.abs(cz)>6.04||
      r.blocks.some(b=>Math.abs(cx-b.x)<b.w-.15&&Math.abs(cz-b.z)<b.d-.15))break;
    reach=dist;
  }
  const eye=reach<2.25;
  p.visible=!eye;r.shadow.visible=!eye;
  cam.fov=(cam.aspect<1?87:68)+(eye?6:0);cam.updateProjectionMatrix();
  const pitch=r.pitch-(eye?.07:.31);
  const arm=eye?0:reach,offset=eye?0:shoulder;
  cam.position.set(r.x-sn*arm+cs*offset,rise+(eye?1.79+Math.abs(swing)*.05:2.63),r.z+cs*arm+sn*offset);
  cam.lookAt(cam.position.x+sn-cs*offset*.12,cam.position.y+Math.tan(pitch),cam.position.z-cs-sn*offset*.12);
  if(r.museum&&r.t<2.5&&length<.05&&!r.drag&&!r.yaw&&r.first&&!r.walked){
    const t=(1-r.t/2.5)**2;
    cam.position.y+=t*1.47;cam.position.z+=t*2.77;
    cam.lookAt(0,1.52,-1);
  }else if(r.museum)r.walked=true;
  renderer.render(r.world,cam);
}
$('roomExit').onclick=leaveInterior;
function switchIndoorView(){
  if(!inside)return;
  inside.first=!inside.first;inside.pitch=0;
  $('viewMode').textContent=inside.first?'Third person':'First person';
  $('viewMode').blur();
}
$('viewMode').onclick=switchIndoorView;
const roomCanvas=renderer.domElement;
roomCanvas.addEventListener('pointerdown',e=>{
  if(!inside||inside.drag)return;
  roomCanvas.setPointerCapture(e.pointerId);
  inside.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
});
roomCanvas.addEventListener('pointermove',e=>{
  const d=inside?.drag;if(!d||d.id!==e.pointerId)return;
  inside.yaw+=(e.clientX-d.x)*.008;
  inside.pitch=clamp(inside.pitch-(e.clientY-d.y)*.006,-.65,.55);
  d.x=e.clientX;d.y=e.clientY;
});
roomCanvas.addEventListener('lostpointercapture',e=>{
  if(inside?.drag?.id===e.pointerId)inside.drag=null;
});

let worldPrev=null,travelCar=null;
const cityDrive=createWorldDrive({
 audioInit,
 patrolCar(){return makeCar('sedan',0xf1f6ff,0x8fb3ff,{police:true})},
 patrolSound(distance,t,red){
  LB_R.emissiveIntensity=red?4:.18;LB_B.emissiveIntensity=red?.18:4;
  if(!AC)return;
  siren.o.frequency.setTargetAtTime(930+325*Math.sin(t*6),AC.currentTime,.04);
  siren.g.gain.setTargetAtTime(.052*clamp(1-distance/105,0,1),AC.currentTime,.08)
 },
 raceCar(id,color){
   const car=Object.hasOwn(CARS,id)?CARS[id]:CARS.noir;
   return makeCar(car.kind,color,color)
 },
 renderer,TEXS,stepCar,placeCar,makeBandit,animateCrew,input:playerInput,save,
 vehicle(){
  if(onFoot||borrowed){
    if(!travelCar||travelCar.id!==save.sel){
      const pc=carCols(save.sel),c=CARS[save.sel];
      const mesh=makeCar(c.kind,pc.cozy,pc.space,{own:true});applyMods(mesh,save.sel);
      travelCar={mesh,id:save.sel};
    }
    return newVehicle({mesh:travelCar.mesh,spec:specOf(save.sel),type:'player',cityDrive:true});
  }
  return newVehicle({type:'player',mesh:player.mesh,spec:player.spec,cityDrive:true});
 },
 hit:crashSnd,pay(n){save.cash+=n;addXP(20);jingle([0,4,9],'triangle',.09)},
 sound(sp){
  if(!AC)return;
  const f=65+(sp%13)*17;
  eng.o1.frequency.setTargetAtTime(f,AC.currentTime,.05);eng.o2.frequency.setTargetAtTime(f,AC.currentTime,.05);
  eng.g.gain.setTargetAtTime(sp<0?0:.047+Math.min(.05,sp/650),AC.currentTime,.08);
  eng.lp.frequency.setTargetAtTime(500+Math.max(sp,0)*28,AC.currentTime,.08)
 },
 stop(){if(AC)eng.g.gain.setTargetAtTime(0,AC.currentTime,.08)},
 mission:()=>worldPrev!=='title'&&worldPrev!==null,
 menu(rows,open){
  audioInit();letter('SIREN RUN   /   CITY DRIVES','Choose a city','Drive with WASD or arrows. Follow the mint route to discover six landmarks. Click the landmark name to change destinations, or open the map to set your own route.',
   [...rows.map(([city,desc,count,go])=>[city+'   '+count+'/6\n'+desc,go]),[open?'Resume drive':'Back']]);
  book.classList.add('worldList');
 },
 travel(){
  worldPrev=state;state='tour';$('title').classList.remove('on');
  if(AC)for(const sound of [eng,siren,screech,whoosh])sound.g.gain.setTargetAtTime(0,AC.currentTime,.05);
 },
 leave(){
  (inside?inside.world:scene).add(player.mesh);state=worldPrev;worldPrev=null;camInit=false;
  if(state==='title')$('title').classList.add('on')
 }
});

function loop(now){requestAnimationFrame(loop);pollPad();let dt=Math.min(.05,(now-last)/1000);last=now;if(!(dt>0))dt=.016;
  // 2026-12-08: the 💬 feedback box pauses the game (not the online chase — the others keep playing); keys let go when it opens or closes
  const fb=document.getElementById('hwfbBox'),fbOpen=!!(fb&&fb.classList.contains('on'));if(fbOpen!==fbWas){fbWas=fbOpen;for(const k in key)key[k]=false;touch.left=touch.right=touch.gas=touch.brake=touch.nitro=touch.drift=false;}
  const paused=(fbOpen||book.open)&&!net;
  if(cityDrive.current){cityDrive.draw(paused?0:dt);return}
  if(rail)railActors(dt);
  journalBtn.hidden=!archive||!!net||!['play','inside'].includes(state);
  if(inside){roomFrame(paused?0:dt);return;}
  if((state==='play'||state==='title')&&!paused)updateDay(dt);
  if(state==='play'&&!paused&&!net&&impactTime>0){impactTime-=dt;dt*=.42;}
  if(state==='play'&&!paused){const n=Math.ceil(dt/.017);for(let i=0;i<n&&state==='play'&&!book.open;i++)update(dt/n);}else if(!paused)clock+=dt;
  drawFrame(dt);}

// ---------------- garage ----------------
function openGarage(){if(onFoot||borrowed){msg(wreckCar&&!wreckCar.broken?'🚪 Get back in your car first':'🔧 Your car is broken — walk to a 🔧 garage, call a 📞 tow, or bring 2 wrenches back to it',2);return;}if(net&&net.live){msg('🔧 No garage during an online chase',1.4);return;}if(job&&job.picked){msg('🦹 Drop the bandit at the hideout first!',1.6);return;}if(state==='play'||state==='title'||state==='busted'){$('busted').classList.remove('on');$('title').classList.remove('on');}
  state='garage';renderGarage();$('garage').classList.add('on');}
function renderGarage(){$('gCash').textContent='💰 $'+save.cash.toLocaleString()+' · '+save.jobs+' bandits delivered';
  const max={max:60,acc:38,grip:10,hp:270},L=levelOf(save.xp);
  $('gCars').innerHTML=Object.entries(CARS).sort((a,b)=>(a[1].stars?1e9:a[1].price)-(b[1].stars?1e9:b[1].price)).map(([id,c])=>{const own=save.owned[id],sel=save.sel===id;const col='#'+carCols(id)[THEME].toString(16).padStart(6,'0');
    const st=(n,v,m)=>`<div class="stat"><span>${n}</span><i><u style="width:${Math.round(v/m*100)}%"></u></i></div>`;
    return `<div class="car ${sel?'sel':''} ${own?'':'locked'}" data-id="${id}"><div class="sw" style="--c:${col}">${c.noPic?'':`<img src="art/cars/${id}.webp" alt="" loading="lazy" onerror="this.remove()">`}</div><b>${c.name}${sel?' ✓':''}</b><small>${c.desc}</small>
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
  $('gGad').innerHTML=GKEYS.map(k=>{const G=GADGETS[k],own=save.gad[k],lock=L<G.rank;return `<div class="up"><b>${gIcon(k,'gi2')} ${G.n}</b> <kbd>${G.key}</kbd><br><small>${G.d}</small><br>${own?'<b>✓ Fitted</b>':`<button data-g="${k}" ${lock?'disabled':''}>${lock?'🔒 Rank '+G.rank:'Buy $'+G.price.toLocaleString()}</button>`}</div>`;}).join('');
  [...document.querySelectorAll('#gGad button')].forEach(b=>b.onclick=()=>{const k=b.dataset.g,G=GADGETS[k];if(levelOf(save.xp)<G.rank)return;
    if(save.cash<G.price){msg(`Need $${(G.price-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=G.price;save.gad[k]=true;persist();jingle([0,4,7,12],'triangle',.1);renderGadgetBar();renderGarage();});
  {const M=modsOf(save.sel);$('gModTitle').textContent='✨ Custom shop for '+CARS[save.sel].name+' (pay once per part, then switch freely)';
   $('gMods').innerHTML=Object.entries(MODS).map(([k,m])=>`<div class="up"><b>${m.n}</b> ${M.bought[k]?'<small>✓ owned</small>':`<small>$${m.price}</small>`}<div class="opts">${m.opts.map((o,i)=>`<button data-m="${k}" data-i="${i}" class="${M[k]===i?'on':''}">${o}</button>`).join('')}</div></div>`).join('');
   [...document.querySelectorAll('#gMods button')].forEach(b=>b.onclick=()=>{const k=b.dataset.m,i=+b.dataset.i,m=MODS[k];
     if(i>0&&!M.bought[k]){if(save.cash<m.price){msg(`Need $${(m.price-save.cash).toLocaleString()} more`,1.5);tone(200,.2,'square',.05);return;}save.cash-=m.price;M.bought[k]=true;jingle([0,4,7],'triangle',.08);}
     M[k]=i;persist();buildPlayer(true);renderGarage();if(k==='horn'){audioInit();honk();}});}
  const cur=save.paint[save.sel],hex=v=>'#'+v.toString(16).padStart(6,'0');$('gPaintTitle').textContent='Paint for '+CARS[save.sel].name+' (free)';
  $('gPaint').innerHTML=`<button data-p="-1" class="${cur==null?'on':''}" title="Original" style="background:${hex(CARS[save.sel][THEME])}">★</button>`+PAINTS.map((p,i)=>`<button data-p="${i}" class="${cur===i?'on':''}" title="${p.n}" style="background:${hex(p[THEME])}"></button>`).join('');
  [...document.querySelectorAll('#gPaint button')].forEach(b=>b.onclick=()=>{const i=+b.dataset.p;if(i<0)delete save.paint[save.sel];else save.paint[save.sel]=i;persist();buildPlayer(true);renderGarage();tone(700,.08,'triangle',.06);});}
function closeGarage(){player.fuel=100;$('garage').classList.remove('on');player.health=player.spec.hp;player.nitro=player.spec.nitroCap;player.popped=false;rebuildMesh();
  if(!job&&!trip){Object.assign(player,{x:GARAGE.x,z:GARAGE.z+2,h:Math.PI/2,vx:0,vz:0});newJob();}state='play';camInit=false;}

// ---------------- buttons, theme ----------------
function paintThemeBtn(){const b=$('themeBtn');b.textContent=THEME==='cozy'?'🚀':'☕';b.title=THEME==='cozy'?'Switch to the Space look':'Switch to the Cozy look';}
function setTheme(v){THEME=v;document.documentElement.dataset.theme=v;const dom=location.hostname.endsWith('hardywu.com')?';domain=.hardywu.com':'';
  try{document.cookie='hw_theme='+v+';path=/;max-age=31536000;SameSite=Lax'+dom;localStorage.setItem('hw-theme',v);}catch(e){}
  for(const t of themed)apply1(t);neonGroup.visible=v==='space';applyLights();buildMapBase();paintThemeBtn();if(state==='garage')renderGarage();}
$('themeBtn').onclick=()=>setTheme(THEME==='cozy'?'space':'cozy');
$('playBtn').onclick=()=>{audioInit();if(state==='ctrl')closeCtrl();$('title').classList.remove('on');state='play';mountCity(+$('trip').value===9?0:+citySelect.value);if(+$('trip').value){startTrip(+$('trip').value);camInit=false;return}if(!job)newJob();camInit=false;let seen=false;try{seen=localStorage.getItem('sirenrun.hint')==='1';}catch(e){}if(!seen)showHint();};
$('rush').onclick=()=>{
  audioInit();$('title').classList.remove('on');state='play';camInit=false;
  mountCity(+citySelect.value);const [i,j]=[0,0];
  Object.assign(player,{x:i*BL+3,z:j*BL,h:0,vz:12,vx:0});
  newJob('normal',true);board();job.survive=90;job.bonus+=500;hideMarker.visible=false;
  heat=2.1;job.maxHeat=heat;
  for(const side of [-1,1]){
    const patrol=spawnCop(i*BL+side*3,j*BL-12,'search');
    patrol.h=0;patrol.vz=10;
  }
  msg('Survive 90 seconds • $500 bonus at the hideout',3);
};
$('garageBtn').onclick=()=>{audioInit();openGarage();};$('garageBtn2').onclick=()=>{audioInit();openGarage();};
$('gClose').onclick=closeGarage;$('bOk').onclick=afterBust;$('bGarage').onclick=()=>{afterBust();openGarage();};

buildPlayer(false);neonGroup.visible=THEME==='space';applyLights();buildMapBase();paintThemeBtn();renderGadgetBar();
$('progBtn').onclick=()=>{audioInit();openProg();};$('ctrlBtn').onclick=$('ctrlBtn2').onclick=()=>{audioInit();openCtrl();};$('cClose').onclick=closeCtrl;$('cReset').onclick=resetBinds;$('hintOk').onclick=()=>{audioInit();closeHint();};$('hintCtrl').onclick=()=>{closeHint();openCtrl();};
[...document.querySelectorAll('#cLayout button')].forEach(b=>b.onclick=()=>setTouchLayout(b.dataset.l));renderKeysLine();addEventListener('gamepadconnected',()=>pollPad());$('radioBtn').onclick=()=>{audioInit();setRadio(radio+1);};$('radio').onclick=()=>{audioInit();setRadio(radio+1);};$('progBtn2').onclick=()=>{audioInit();openProg();};$('pClose').onclick=closeProg;
spawnTraffic();for(const [kind,n] of [['cash',7],['nitro',4],['wrench',12]])for(let k=0;k<n;k++)pickups.push(makePickup(kind));
for(let k=0;k<2;k++){const c=spawnCopNear(100,300,'patrol');if(c)c.mode='wander';}
// ================= 2026-12-08: funny cars and their special abilities =================
// 2026-12-09 (Barbara: "make it more like a van and make the other abilities better"): a real panel van for Homer, and every
// ability bigger and juicier — hold to charge/paint, ground pounds, shockwaves, a duck decoy, a fire trail, double scoops.
const ABIL={jump:{ic:'🦘',n:'Hop',cd:2,hold:1},lift:{ic:'🛸',n:'Lift off',cd:6},bounce:{ic:'💥',n:'Boing blast',cd:5},ketchup:{ic:'🌭',n:'Sauce trail',cd:3,hold:1},bubbles:{ic:'🫧',n:'Bubbles + duck',cd:8},rocket:{ic:'🚀',n:'Rocket',cd:8},scoop:{ic:'🥅',n:'Net scoop',cd:7}};
const BOUNCE_R=18,POUND_R=12;
let abilCd=0,abilT=0,scoopOpen=null,tickleT=0,abilHold=null,decoy=null;
function funnyDecor(g,kind,paint,wheels,d){const body=g.userData.body,add=(geo,m,x,y,z,par)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;(par||body).add(o);return o;};
  const top=d.top,L=d.L,W=d.W;
  if(kind==='jumper'){for(const w of wheels){for(let k=0;k<4;k++){const c=new THREE.Mesh(new THREE.TorusGeometry(.22,.05,6,14),chromeMat);c.rotation.x=Math.PI/2;c.position.set(w.p.position.x*.85,d.wr+.25+k*.17,w.p.position.z);g.add(c);}}}
  else if(kind==='bumper'){const ring=add(new THREE.TorusGeometry(1,.26,10,30),FM('rubber',0x22222a,{roughness:.9}),0,.5,0);ring.rotation.x=Math.PI/2;ring.scale.set(W/2+.15,L/2+.15,1);
    add(cylG(.05,1.8,6),chromeMat,0,top+.9,-L/2+.35);const sp=add(new THREE.SphereGeometry(.17,10,8),FM('spark',0xffd35a,{emissive:0xffb020,emissiveIntensity:1.2}),0,top+1.85,-L/2+.35);g.userData.spark=sp;}
  else if(kind==='hotdog'){const y=top+d.cabH+.55;const bun=add(cylG(.55,L*.78,16),FM('bun',0xe8b06a),0,y,0);bun.rotation.x=Math.PI/2;
    const sau=add(cylG(.36,L*.95,14),FM('sausage',0xc8443a),0,y+.32,0);sau.rotation.x=Math.PI/2;for(const sz of[-1,1])add(new THREE.SphereGeometry(.36,12,8),FM('sausage',0xc8443a),0,y+.32,sz*L*.475);
    for(let k=0;k<6;k++){const m=add(boxG(.5,.08,.22),FM('mustard',0xffd320),(k%2?.12:-.12),y+.7,-L*.36+k*L*.145);m.rotation.y=k%2?.6:-.6;}}
  else if(kind==='netvan'){for(const o of body.children)o.visible=false;
    // a real panel van: tall box, short sloped nose, flat sides, rear double doors, bumpers, mirrors (built on the car, not the hidden body)
    const y0=d.wr+.15,H=2.0,nose=1.25,cz=-nose/2,cl=L-nose,dk=FM('vanTrim',0x2a2c36,{roughness:.8}),gl=glassMat,P=(geo,m,x,y,z)=>add(geo,m,x,y,z,g);
    P(boxG(W,H,cl),paint,0,y0+H/2,cz);                                                   // the cargo box (and cab roof)
    P(boxG(W,1.05,nose),paint,0,y0+.525,L/2-nose/2);                                      // the nose / hood
    const tri=new THREE.Shape();tri.moveTo(L/2-nose,y0+1.05);tri.lineTo(L/2-.6,y0+1.05);tri.lineTo(L/2-nose,y0+H);tri.closePath();
    const wedge=new THREE.Mesh(new THREE.ExtrudeGeometry(tri,{depth:W*.98,bevelEnabled:false}),paint);wedge.rotation.y=-Math.PI/2;wedge.position.x=W*.49;wedge.castShadow=true;g.add(wedge);
    const wsl=Math.hypot(nose-.6,H-1.05),ws=P(boxG(W*.86,wsl*.86,.06),gl,0,y0+1.05+(H-1.05)/2+.03,L/2-nose+(nose-.6)/2+.05);ws.rotation.x=-Math.atan2(nose-.6,H-1.05);
    for(const sx of[-1,1]){P(boxG(.06,.62,.85),gl,sx*(W/2+.01),y0+1.45,L/2-nose-.5);                     // cab door windows only
      P(boxG(.05,1.7,.05),dk,sx*(W/2+.02),y0+.95,L/2-nose-1.05);                                       // cab door seam
      const mr=P(boxG(.28,.32,.12),dk,sx*(W/2+.22),y0+1.45,L/2-nose+.1);P(boxG(.22,.05,.05),dk,sx*(W/2+.1),y0+1.3,L/2-nose+.1);}
    P(boxG(.05,1.8,.05),dk,W/2+.02,y0+.95,-.25);P(boxG(.05,1.8,.05),dk,W/2+.02,y0+.95,-1.75);P(boxG(.05,.05,1.55),dk,W/2+.02,y0+1.88,-1.0);   // sliding-door line
    P(boxG(.05,H*.92,.04),dk,0,y0+H/2,-L/2-.02);for(const sx of[-.22,.22])P(boxG(.12,.06,.06),dk,sx,y0+1.0,-L/2-.04);          // rear double doors + handles
    for(const sx of[-1,1]){P(boxG(.22,.4,.06),TL,sx*(W/2-.18),y0+.45,-L/2-.03);P(boxG(.34,.24,.06),HL,sx*(W/2-.36),y0+.62,L/2+.03);}
    P(boxG(W*.5,.3,.05),dk,0,y0+.6,L/2+.03);P(boxG(W*1.02,.24,.3),dk,0,y0+.12,L/2+.05);P(boxG(W*1.02,.24,.3),dk,0,y0+.12,-L/2-.08);   // grille + bumpers
    const lt=homerTex(),dm=new THREE.MeshBasicMaterial({map:lt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    for(const sx of[-1,1]){const p=P(new THREE.PlaneGeometry(2.9,.82),dm,sx*(W/2+.04),y0+1.2,-1.0);p.rotation.y=sx*Math.PI/2;p.castShadow=false;}
    const bk=P(new THREE.PlaneGeometry(W*.82,W*.82*.28),dm,0,y0+1.6,-L/2-.05);bk.rotation.y=Math.PI;bk.castShadow=false;
    // the net, folded flat on the roof; it swings up when you scoop
    const arm=new THREE.Group();arm.position.set(0,y0+H+.12,-L/2+.5);g.add(arm);
    const pole=new THREE.Mesh(cylG(.07,3.2,8),FM('pole',0xff8a3a));pole.rotation.x=Math.PI/2;pole.position.z=1.6;arm.add(pole);
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(.6,.06,8,20),chromeMat);hoop.rotation.x=Math.PI/2;hoop.position.set(0,.05,3.6);arm.add(hoop);
    const net=new THREE.Mesh(new THREE.ConeGeometry(.58,.9,12,1,true),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.6,side:THREE.DoubleSide,wireframe:true}));net.position.set(0,-.35,3.6);net.rotation.x=Math.PI;arm.add(net);
    g.userData.netArm=arm;g.userData.flame.position.set(0,y0+.3,-L/2-.8);}
  else if(kind==='tub'||kind==='cart'){for(const o of body.children)o.visible=false;
    if(kind==='tub'){const tub=add(new THREE.CylinderGeometry(1,.82,.95,24),FM('tub',0xffffff,{roughness:.25}),0,d.wr+.75,0,g);tub.scale.set(W/2,1,L/2);
      const water=add(new THREE.CircleGeometry(.92,24),FM('bath',0x6bc8ff,{roughness:.1}),0,d.wr+1.15,0,g);water.rotation.x=-Math.PI/2;water.scale.set(W/2,L/2,1);
      for(let k=0;k<6;k++)add(new THREE.SphereGeometry(.2+Math.random()*.12,8,6),FM('foam',0xffffff),rnd(-.6,.6),d.wr+1.22,rnd(-1.2,1.2),g);
      const duck=new THREE.Group();duck.position.set(W/2-.35,d.wr+1.3,L/2-.5);g.add(duck);add(new THREE.SphereGeometry(.26,10,8),FM('duck',0xffd320),0,0,0,duck);add(new THREE.SphereGeometry(.17,10,8),FM('duck',0xffd320),0,.28,.12,duck);add(new THREE.ConeGeometry(.07,.18,8),FM('beak',0xff8a3a),0,.26,.32,duck).rotation.x=Math.PI/2;
      add(cylG(.05,1.2,6),chromeMat,0,d.wr+1.65,-L/2+.25,g);const head=add(cylG(.2,.08,12),chromeMat,0,d.wr+2.25,-L/2+.5,g);head.rotation.x=.5;
      for(const w of wheels){const f=add(new THREE.SphereGeometry(.16,8,6),goldMat,w.p.position.x*.8,d.wr+.3,w.p.position.z*.8,g);}}
    else{const wm=FM('wire',0xd8dce6,{metalness:.6,roughness:.3}),bw=W*.9,bl=L*.78,by=d.wr+.45,bh=.95;
      for(const sx of[-1,1]){for(let k=0;k<=6;k++)add(boxG(.05,bh,.05),wm,sx*bw/2,by+bh/2,.1-bl/2+k*bl/6,g);for(const yy of[by+bh,by+bh*.5])add(boxG(.06,.06,bl),wm,sx*bw/2,yy,.1,g);}
      for(const sz of[-1,1]){for(let k=0;k<=4;k++)add(boxG(.05,bh,.05),wm,-bw/2+k*bw/4,by+bh/2,.1+sz*bl/2,g);add(boxG(bw,.06,.06),wm,0,by+bh,.1+sz*bl/2,g);}
      add(boxG(W*.9,.06,L*.78),FM('tray',0x8a8f9c),0,d.wr+.45,.1,g);const h=add(cylG(.07,W*.95,8),FM('handle',0xd8473a),0,d.wr+1.55,-L/2+.15,g);h.rotation.z=Math.PI/2;
      const rk=add(cylG(.32,1.5,14),FM('rocket',0xe8473a),0,d.wr+1.55,-.2,g);rk.rotation.x=Math.PI/2;const nose=add(new THREE.ConeGeometry(.32,.6,14),FM('rocket',0xe8473a),0,d.wr+1.55,.85,g);nose.rotation.x=Math.PI/2;
      for(const a of[0,Math.PI/2,Math.PI,Math.PI*1.5]){const fin=add(boxG(.05,.45,.45),FM('fin',0x6a8fd8),Math.cos(a)*.35,d.wr+1.55+Math.sin(a)*.35,-.8,g);fin.rotation.z=a;}
      g.userData.flame.position.set(0,d.wr+1.55,-1.3);}}}
function homerTex(){if(HOMER_TEX)return HOMER_TEX;const c=document.createElement('canvas');c.width=512;c.height=144;const x=c.getContext('2d');x.font='900 104px "Trebuchet MS", "Arial Black", sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.lineJoin='round';x.lineWidth=16;x.strokeStyle='#ffffff';x.strokeText("HOMER'S",256,76);x.fillStyle='#d8262e';x.fillText("HOMER'S",256,76);x.lineWidth=4;x.strokeStyle='#7a0e14';x.strokeText("HOMER'S",256,76);
  HOMER_TEX=new THREE.CanvasTexture(c);if('colorSpace' in HOMER_TEX)HOMER_TEX.colorSpace=THREE.SRGBColorSpace;HOMER_TEX.anisotropy=4;return HOMER_TEX;}
// ---- cartoon words that pop up in the world (BOING!, SPLAT!, THUD!) ----
const words=[];
function bigWord(t,x,y,z,s){const sp=textSprite(t,512,160,110);const k=s||1;sp.scale.set(7*k,2.2*k,1);sp.position.set(x,y,z);scene.add(sp);words.push({sp,t:1.3,k});}
function shockRing(x,z,R,col){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.35,8,40),new THREE.MeshBasicMaterial({color:col||0xffd35a,transparent:true,opacity:.9,toneMapped:false,depthWrite:false}));m.rotation.x=Math.PI/2;m.position.set(x,.5,z);scene.add(m);rings.push({m,t:0,R});}
const rings=[];
function myAbil(){if(onFoot||borrowed||(net&&net.foot>0))return null;if(net&&net.live&&net.team==='cop')return null;const c=CARS[save.sel];return c&&c.ab?c.ab:null;}
function abilitySpec(s,inp){const k=myAbil();if(net&&net.live&&(net.inJail||netCountIn()>0)){abilT=0;return s;}if(abilT>0&&k==='rocket'){inp.gas=true;return Object.assign({},s,{max:s.max*1.8,acc:s.acc*2.4});}
  if(!district&&player.spec.floats&&player.x>BAY.x0&&player.x<BAY.x1&&!BRIDGES.some(z=>Math.abs(player.z-z)<LRH+1)&&!player.spec.hover)return Object.assign({},s,{max:s.max*1.15,grip:s.grip*.8});   // the bathtub is quicker on water
  return s;}
function abilityStep(dt,P){if(abilCd>0)abilCd-=dt;if(tickleT>0)tickleT-=dt;const k=myAbil();
  if(abilHold){const H=abilHold;H.t+=dt;
    if(H.k==='jump'){if(Math.random()<.4)burst(P.x,.3,P.z,2,0xd9cbb5,2,1,6,.4);if(H.t>=1)abilityRelease();}
    else if(H.k==='ketchup'){if(Math.hypot(P.x-H.lx,P.z-H.lz)>2.4){H.lx=P.x;H.lz=P.z;H.n++;dropSauce(P.x-Math.sin(P.h)*3,P.z-Math.cos(P.h)*3,H.n%3===0);}if(H.t>=3)abilityRelease();}}
  if(P.hopAir&&P.onGround){P.hopAir=false;groundPound(P.x,P.z,P.hopPow||0);}
  if(abilT>0){abilT-=dt;
    if(k==='lift'&&!P.onGround){P.vy+=30*dt;if(abilT>.6)P.vy+=((5-P.y)*2.2-P.vy)*Math.min(1,dt*3);if(Math.random()<.5)burst(P.x,P.y-.4,P.z,2,[0x6bd5ff,0xffffff],2,-2,0,.5);}
    if(k==='rocket'){P.nitroOn=true;if(Math.random()<.8)burst(P.x-Math.sin(P.h)*2,1.4,P.z-Math.cos(P.h)*2,3,[0xffb020,0xff4a3a,0xffffff],4,1,0,.4);
      P.fireT=(P.fireT||0)-dt;if(P.fireT<=0){P.fireT=.12;dropFire(P.x-Math.sin(P.h)*2.4,P.z-Math.cos(P.h)*2.4);}
      if(P.rkGround&&!P.onGround&&P.vy>0){P.vy*=1.7;bigWord('WHEEE!',P.x,P.y+4,P.z,.8);}}}       // boost-jump off a ramp
  P.rkGround=P.onGround;
  const sp=P.mesh.userData.spark;if(sp)sp.scale.setScalar(1+Math.sin(clock*12)*.2);}
function abilityPress(){if(onFoot&&state==='play'){footHop();return;}const k=myAbil();if(!k||state!=='play'||abilHold)return;if(net&&net.live&&(net.inJail||netCountIn()>0||net.replay))return;
  if(abilCd>0){if(msgT<.3)msg(`${ABIL[k].ic} ${ABIL[k].n} is recharging — ${Math.ceil(abilCd)} s`,1);return;}
  const P=player;
  if(k==='jump'){if(!P.onGround)return;abilHold={k,t:0};tone(220,.5,'sine',.04);return;}           // hold to charge a mega jump
  if(k==='ketchup'){abilHold={k,t:0,lx:P.x,lz:P.z,n:0};dropSauce(P.x-Math.sin(P.h)*3,P.z-Math.cos(P.h)*3,false);bigWord('SPLAT!',P.x,P.y+4,P.z,.8);return;}   // hold to paint a trail
  fireAbility(k);}
function abilityRelease(){const H=abilHold;if(!H)return;abilHold=null;const P=player,A=ABIL[H.k];
  if(H.k==='jump'){if(!P.onGround){abilCd=.3;return;}const pw=clamp(H.t/.9,0,1);P.onGround=false;P.vy=19+8*pw;P.hopAir=true;P.hopPow=pw;abilCd=A.cd+pw*1.5;
    tone(520,.12,'sine',.08);tone(780+pw*400,.18,'sine',.07,.08);burst(P.x,.3,P.z,20+pw*30,0xd9cbb5,5,4,8,.6);shockRing(P.x,P.z,6,0xd9cbb5);bigWord(pw>.6?'MEGA JUMP!':'BOING!',P.x,P.y+4,P.z,pw>.6?1.1:.8);}
  else if(H.k==='ketchup'){abilCd=A.cd+H.t*.5;}
  stat('abilities');}
function useAbility(){abilityPress();abilityRelease();}   // a quick tap (also used by the tests)
function fireAbility(k){const A=ABIL[k],P=player;
  if(k==='lift'){P.onGround=false;P.vy=Math.max(P.vy,11);abilT=5;tone(300,.8,'sine',.05);burst(P.x,.3,P.z,40,[0x6bd5ff,0xffffff],7,3,2,.6);shockRing(P.x,P.z,8,0x6bd5ff);bigWord('WHOOSH!',P.x,P.y+4,P.z,.9);}
  else if(k==='rocket'){abilT=4;tone(160,1,'sawtooth',.07);tone(90,1.2,'square',.04);shake=Math.max(shake,.45);bigWord('KA-BOOM!',P.x,P.y+4,P.z,1);burst(P.x,1,P.z,50,[0xffb020,0xff4a3a,0xffffff],10,4,4,.6);}
  else if(k==='bounce'){bounceBlast(P.x,P.z,false);if(net&&net.live)net.abil='bounce';}
  else if(k==='bubbles'){bubbleDuck(P);}
  else if(k==='scoop'){if(!scoopTry())return;}
  abilCd=A.cd;stat('abilities');if(net&&net.live&&(k==='bubbles'))net.abil=k;if(k!=='scoop'&&k!=='bounce')pop(A.ic+' '+A.n.toUpperCase());}
function bounceBlast(x,z,pound){const R=pound?POUND_R:BOUNCE_R;burst(x,1,z,pound?60:120,pound?[0xd9cbb5,0xb89a7a,0xffffff]:[0xffd35a,0xff4a3a,0xffffff,0xffe066],pound?12:20,4,0,.7);
  shockRing(x,z,R,pound?0xd9cbb5:0xffd35a);shake=Math.max(shake,pound?.55:.5);tone(pound?90:220,.3,'square',.08);tone(pound?160:660,.35,'sine',.07,.1);bigWord(pound?'THUD!':'BOING!',x,4,z,pound?1:1.2);
  for(let k=0;k<12;k++)burst(x+rnd(-R*.6,R*.6),2+rnd(0,2),z+rnd(-R*.6,R*.6),3,[0xffe066,0xffffff],3,4,6,.9);   // cartoon stars
  if(net)return;let n=0;for(const c of cops){const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz);if(d>R||d<.1)continue;const f=(pound?22:40)*(1-d/R*.5);c.vx+=dx/d*f;c.vz+=dz/d*f;c.spin=Math.max(c.spin||0,pound?2:2.8);if(c.parked)c.parked=false;n++;}
  for(const t of traffic){const dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz);if(d>R||d<.1)continue;t.kx+=dx/d*20;t.kz+=dz/d*20;t.stun=Math.max(t.stun,2);}bustT=0;if(n)pop(`💥 ${n} police car${n>1?'s':''} sent flying!`);}
function groundPound(x,z,pw){bounceBlast(x,z,true);if(net&&net.live)net.abil='bounce';}
// sauces: ketchup spins police out, mustard sticks them in place for a moment
const ketchupMat=new THREE.MeshStandardMaterial({color:0xd6262a,roughness:.15,metalness:.1,transparent:true,opacity:.92,depthWrite:false});
const mustardMat=new THREE.MeshStandardMaterial({color:0xffcc1a,roughness:.2,metalness:.05,transparent:true,opacity:.92,depthWrite:false});
const sauces=[];
function dropSauce(x,z,mustard){if(net&&net.live){net.abil={k:'ketchup',mustard:!!mustard};return;}
  const m=new THREE.Mesh(new THREE.CircleGeometry(2.6,20),mustard?mustardMat:ketchupMat);m.rotation.x=-Math.PI/2;m.position.set(x,.07,z);m.scale.set(1,.7+Math.random()*.5,1);scene.add(m);sauces.push({m,x,z,t:14,mustard,hit:new Set()});
  burst(x,.4,z,10,mustard?[0xffcc1a,0xffe066]:[0xd6262a,0xff5a3a],3,2,12,.4);tone(mustard?240:180,.15,'sine',.05);}
const dropKetchup=(x,z)=>dropSauce(x,z,false);
const fires=[];const fireMat=new THREE.MeshBasicMaterial({color:0xff7a1a,transparent:true,opacity:.85,toneMapped:false,depthWrite:false,blending:THREE.AdditiveBlending});
function dropFire(x,z){const m=new THREE.Mesh(new THREE.CircleGeometry(1.3,12),fireMat);m.rotation.x=-Math.PI/2;m.position.set(x,.09,z);scene.add(m);fires.push({m,x,z,t:3,hit:new Set()});}
// Splish Splash: bubbles hide you at once, and a giant rubber duck decoy draws the police away
function bubbleDuck(P){burst(P.x,2,P.z,70,[0xffffff,0xbfe8ff,0xffc8f0],7,4,-1,1.4);bigWord('BLUB BLUB!',P.x,P.y+4,P.z,.9);tone(880,.1,'sine',.05);tone(1100,.1,'sine',.05,.1);tone(1320,.12,'sine',.05,.2);
  if(net&&net.live)return;gadgetFx('smoke');timeSinceSeen=Math.max(timeSinceSeen,evadeT());lastSeen={x:P.x,z:P.z};for(const c of cops){c.sees=false;if(!c.parked)c.mode='search';}
  const g=new THREE.Group(),y=FM('duck',0xffd320);const b=new THREE.Mesh(new THREE.SphereGeometry(1.6,16,12),y);b.scale.set(1,.8,1.3);b.position.y=1.4;g.add(b);
  const h=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),y);h.position.set(0,3,1.2);g.add(h);const bk=new THREE.Mesh(new THREE.ConeGeometry(.35,.9,10),FM('beak',0xff8a3a));bk.rotation.x=Math.PI/2;bk.position.set(0,2.9,2.3);g.add(bk);
  for(const sx of[-.4,.4]){const e=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),FM('eye',0x111111));e.position.set(sx,3.3,2);g.add(e);}
  const sx=P.x-Math.sin(P.h)*10+rnd(-6,6),sz=P.z-Math.cos(P.h)*10+rnd(-6,6);g.position.set(sx,0,sz);scene.add(g);if(decoy)scene.remove(decoy.g);decoy={g,x:sx,z:sz,t:7};msg('🦆 A giant rubber duck! The police think it\'s you…',2.2);}
// Homer's Van: scoop up to two police cars at once, then pick what happens to them
function scoopTry(){const P=player,m=P.mesh.userData.netArm;if(m)m.userData.swing=.6;
  if(net&&net.live){const c2=[...net.cars.values()].filter(c=>c.team==='cop'&&c.online!==false).map(c=>[Math.hypot(c.x-P.x,c.z-P.z),c]).filter(a=>a[0]<20).sort((a,b)=>a[0]-b[0]).slice(0,2).map(a=>a[1]);
    if(!c2.length){msg('🥅 Get close to a police car first',1.2);return false;}net.abil={k:'scoop',targets:c2.map(c=>c.id)};c2.forEach(scoopFx);bigWord('SWOOSH!',P.x,P.y+5,P.z,.9);return true;}
  const got=cops.filter(c=>!c.boss).map(c=>[Math.hypot(c.x-P.x,c.z-P.z),c]).filter(a=>a[0]<20).sort((a,b)=>a[0]-b[0]).slice(0,2).map(a=>a[1]);
  if(!got.length){msg(cops.some(c=>c.boss&&Math.hypot(c.x-P.x,c.z-P.z)<20)?'🥅 The boss car is too big to scoop!':'🥅 Get close to a police car first',1.4);return false;}
  const keep=got.map(c=>({x:c.x,z:c.z,type:c.ctype||'patrol'}));for(const c of got){scoopFx(c);removeCop(c);}stat('scooped',got.length);if(chaseHas())timeSinceSeen=Math.max(timeSinceSeen,1);
  bigWord(got.length>1?'DOUBLE SCOOP!':'SWOOSH!',P.x,P.y+5,P.z,got.length>1?1.1:.9);shake=Math.max(shake,.3);
  scoopOpen={keep,t:6};$('scoopN').textContent=got.length>1?'2 police cars':'a police car';$('scoop').classList.add('on');return true;}
function chaseHas(){return !!((job&&job.picked)||angry);}
function scoopFx(c){burst(c.x,2.5,c.z,60,[0xffffff,0xa07ad8,0xffd35a],8,6,6,.8);shockRing(c.x,c.z,5,0xffffff);tone(500,.15,'triangle',.07);tone(900,.2,'triangle',.06,.12);}
function scoopPick(i){if(!scoopOpen)return;const Ks=scoopOpen.keep,P=player;scoopOpen=null;$('scoop').classList.remove('on');
  if(i===0){let far=null;for(const n of GN){const d=Math.hypot(n.x-P.x,n.z-P.z);if(d>250&&d<390&&(!far||Math.abs(d-340)<Math.abs(Math.hypot(far.x-P.x,far.z-P.z)-340)))far=n;}
    if(far){Ks.forEach((K,j)=>{const c=spawnCop(far.x+j*6,far.z,'wander',K.type);if(c){c.stall=20;c.donut=20;}});bigWord('🍩 YUM!',far.x,6,far.z,1.4);}
    msg('🍩 Dropped at the donut shop across town — they\'ll be eating for 20 seconds',2.6);toast('🍩','Donut drop!','The police are stuffing their faces across town');}
  else if(i===1){tickleT=12;for(const c of cops){c.spin=Math.max(c.spin||0,1.2);if(Math.hypot(c.x-P.x,c.z-P.z)<200)bigWord('HA HA HA!',c.x,4,c.z,.8);}msg('🤪 Tickled! The whole police force is laughing — slow for 12 seconds',2.6);}
  else if(i===2){Ks.forEach(K=>{walkerAt(K.x,K.z);walkerAt(K.x+2,K.z+1);});msg('🚶 They climb out of the net on foot, very confused, with no car',2.4);}
  else{Ks.forEach(K=>balloonAt(K.x,K.z,K.type));msg('🎈 Up, up and away! Off they float under a bunch of balloons',2.4);for(const K of Ks)burst(K.x,3,K.z,60,[0xff4a5a,0xffd35a,0x6bd5ff,0x9be36b,0xd0b8ff],7,6,4,1.2);}
  shake=Math.max(shake,.25);jingle([0,4,7,12,16],'triangle',.09,.07);}
const walkers=[];
function walkerAt(x,z){const g=new THREE.Group(),blue=FM('cop',0x2a4a9a),skin=FM('skin',0xe8b48c);const b=new THREE.Mesh(cylG(.32,1.1,12),blue);b.position.y=.95;g.add(b);
  const h=new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),skin);h.position.y=1.75;g.add(h);const cap=new THREE.Mesh(cylG(.34,.18,14),FM('cap',0x1a2a5a));cap.position.y=2.05;g.add(cap);
  const q=textSprite('❓',128,128,90);q.scale.set(1.4,1.4,1);q.position.y=2.9;g.add(q);g.position.set(x,0,z);scene.add(g);walkers.push({g,t:20,a:Math.random()*6});}
const floaters=[];
function balloonAt(x,z,type){const T=COP_TYPES[type]||COP_TYPES.patrol,m=makeCar(T.kind,T.col[0],T.col[1],{police:true});m.position.set(x,0,z);
  const cols=[0xff4a5a,0xffd35a,0x6bd5ff,0x9be36b,0xd0b8ff];for(let k=0;k<9;k++){const b=new THREE.Mesh(new THREE.SphereGeometry(.7,12,10),std({color:cols[k%5],roughness:.3}));b.position.set(rnd(-1.6,1.6),4.5+rnd(0,1.8),rnd(-1.6,1.6));b.scale.y=1.2;m.add(b);
    const st=new THREE.Mesh(cylG(.02,3,4),FM('string',0xffffff));st.position.set(b.position.x*.5,3,b.position.z*.5);m.add(st);}floaters.push({m,t:9});}
function funnyUpdate(dt){if(scoopOpen){scoopOpen.t-=dt;$('scoopT').textContent=Math.ceil(scoopOpen.t);if(scoopOpen.t<=0)scoopPick(0);}
  for(const w of [...walkers]){w.t-=dt;w.a+=dt*(Math.sin(clock*1.3+w.t)*1.5);w.g.position.x+=Math.sin(w.a)*dt*1.4;w.g.position.z+=Math.cos(w.a)*dt*1.4;w.g.rotation.y=w.a;w.g.position.y=Math.abs(Math.sin(clock*8+w.t))*.12;if(w.t<=0){scene.remove(w.g);walkers.splice(walkers.indexOf(w),1);}}
  for(const f of [...floaters]){f.t-=dt;f.m.position.y+=dt*(3+(9-f.t)*.6);f.m.rotation.y+=dt*.4;if(f.t<=0){scene.remove(f.m);floaters.splice(floaters.indexOf(f),1);}}
  for(const w of [...words]){w.t-=dt;w.sp.position.y+=dt*2.2;w.sp.material.opacity=Math.min(1,w.t*1.5);const s=w.k*(1+Math.max(0,w.t-1)*2);w.sp.scale.set(7*s,2.2*s,1);if(w.t<=0){scene.remove(w.sp);w.sp.material.map.dispose();words.splice(words.indexOf(w),1);}}
  for(const r of [...rings]){r.t+=dt;const k=Math.min(1,r.t/.45);r.m.scale.setScalar(.5+r.R*k);r.m.material.opacity=.9*(1-k);if(k>=1){scene.remove(r.m);rings.splice(rings.indexOf(r),1);}}
  for(const s of [...sauces]){s.t-=dt;if(s.t<2)s.m.material=s.m.material;s.m.scale.x*=1;if(s.t<=0){scene.remove(s.m);sauces.splice(sauces.indexOf(s),1);continue;}
    for(const c of cops){if(s.hit.has(c)||c.y>1)continue;if(Math.hypot(c.x-s.x,c.z-s.z)<3){s.hit.add(c);if(s.mustard){c.stall=Math.max(c.stall||0,1.6);bigWord('STUCK!',c.x,4,c.z,.7);}else{c.spin=Math.max(c.spin||0,1.6);bigWord('SPLAT!',c.x,4,c.z,.7);}wreck(c);}}}
  for(const f of [...fires]){f.t-=dt;f.m.scale.setScalar(.6+Math.random()*.5);f.m.material.opacity=.85;if(Math.random()<.3)burst(f.x,.5,f.z,1,[0xff7a1a,0xffd35a],1.5,3,-2,.5);if(f.t<=0){scene.remove(f.m);fires.splice(fires.indexOf(f),1);continue;}
    if(!net)for(const c of cops){if(f.hit.has(c))continue;if(Math.hypot(c.x-f.x,c.z-f.z)<2.2){f.hit.add(c);c.spin=Math.max(c.spin||0,1.2);burst(c.x,1,c.z,20,[0xff7a1a,0xffd35a],5,4,8,.5);}}}
  if(decoy){decoy.t-=dt;decoy.g.position.y=Math.abs(Math.sin(clock*4))*.4;decoy.g.rotation.y+=dt*.8;if(decoy.t<=0){burst(decoy.x,2,decoy.z,60,[0xffd320,0xffffff],8,5,6,.8);bigWord('SQUEAK!',decoy.x,5,decoy.z,1);scene.remove(decoy.g);decoy=null;}}
  {const arm=player.mesh.userData.netArm;if(arm){const sw=arm.userData.swing||0;arm.rotation.x=-Math.sin(Math.min(1,Math.max(0,sw)/.6)*Math.PI)*1.1;if(sw>0)arm.userData.swing=sw-dt;}}
  const k=myAbil(),b=$('abilBtn');if(b){b.style.display=k&&(state==='play')?'':'none';if(k){const A=ABIL[k],ch=abilHold&&abilHold.k==='jump'?Math.round(clamp(abilHold.t/.9,0,1)*100):-1;
    b.innerHTML=`${A.ic}<small>${ch>=0?ch+'%':abilCd>0?Math.ceil(abilCd)+'s':keyName((binds.ability&&binds.ability[0])||'j')}</small>`;b.disabled=abilCd>0&&!abilHold;b.title=A.n+(A.hold?' (hold for more)':'');}}}
{const b=$('abilBtn');b.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();abilityPress();});for(const ev of ['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>abilityRelease());
 addEventListener('keyup',e=>{const k=normKey(e);if(binds.ability&&binds.ability.includes(k))abilityRelease();});}
// ================= 2026-12-09: ON FOOT (Barbara: "when your car breaks down you should be a human and walk around and become a robber
// until you can get your car fixed" + "you can still do jobs and there are hiding spots so police in cars don't find you and you can buy
// guns and stuff"). A wrecked car leaves you on foot as a masked bandit: rob cash machines, do small on-foot jobs, hide from the police,
// buy cartoon gear at a street stall (water blaster, nets, glue, banana peels… police are only ever stunned or slowed), and get the car
// fixed: pay the 🔧 garage to tow it, bring 3 wrenches back to it, or borrow a parked car to drive to the garage.
let borrowed=null,wreckCar=null,hidingIn=null,hideSeen=false,footWrenches=0,footBust=0,footSpawnT=0,interact=null,footGrace=0,footRide=null,diveT=0,diveCd=0,towT=0,exitReq=false,footCombo=0;
const WRENCH_NEED=2;
const footCops=[],junk=[],FIX_FEE=150;
const FOOT_SPEC=()=>({max:6.2*(save.gear&&save.gear.skates&&!footRide?1.5:1)*(footRide?(RIDES[footRide.kind].batt&&footRide.batt<=0?RIDES[footRide.kind].low:RIDES[footRide.kind].k)*(footRide.boost>0?1.35:1):1),acc:footRide?18:24,grip:30,turn:footRide&&RIDES[footRide.kind].turn||3.4,mass:.5,r:.6,hp:999,armour:1,nitroCap:5,nitroRegen:1.2,hover:true});
const BORROW_SPEC={max:31,acc:19,grip:7.6,turn:2.4,mass:1.3,r:2.2,hp:110,armour:1,nitroCap:2,nitroRegen:.2};
// hiding spots, cash machines and the gear stall live on the sidewalks
const HIDE_KINDS=[['dumpster','🗑️ the dumpster'],['bush','🌳 the bushes'],['toilet','🚽 the portable toilet'],['booth','☎️ the phone booth']];
const hideSpots=[],atms=[],carSpots=[];let stall=null,HIDE_FOOT_LABELS=null,carHid=null,carHideT=0;
{const pick=(n,k0,step,gap)=>{gap=gap||30;const out=[];for(let k=k0;out.length<n&&k<curbSpots.length*3;k+=step){const q=curbSpots[k%curbSpots.length];const x=q.x+q.side[0]*2.4+q.side[1]*6,z=q.z+q.side[1]*2.4-q.side[0]*6;if(insideSolid(x,z))continue;if(out.some(o=>Math.hypot(o.x-x,o.z-z)<gap)||hideSpots.some(o=>Math.hypot(o.x-x,o.z-z)<gap*.6))continue;out.push({x,z,rot:Math.atan2(q.side[0],q.side[1])});}return out;};
 const M={dumpster:std({color:0x3f8a4a}),lid:std({color:0x2a5a32}),bush:std({color:0x5fb85a,roughness:1}),toilet:std({color:0x3a7ad8}),booth:std({color:0xd8473a}),glass:glassMat,atm:std({color:0x8a8f9c}),screen:new THREE.MeshBasicMaterial({color:0x6bd5ff,toneMapped:false})};
 // 2026-12-10 Barbara: "add more hiding spots" — about 90 on foot, 13 kinds, spread over every district
 const KM=(c,o)=>std(Object.assign({color:c},o||{}));
 const build=(kind,g)=>{const B=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
   if(kind==='dumpster'){B(boxG(2.4,1.3,1.4),M.dumpster,0,.65,0);B(boxG(2.5,.12,1.5),M.lid,0,1.36,0);}
   else if(kind==='bush'){for(let k=0;k<5;k++)B(new THREE.SphereGeometry(.9+Math.random()*.4,10,8),M.bush,rnd(-1,1),.8+rnd(0,.5),rnd(-.6,.6));}
   else if(kind==='toilet'){B(boxG(1.3,2.3,1.3),M.toilet,0,1.15,0);B(boxG(1.4,.12,1.4),KM(0xffffff),0,2.36,0);}
   else if(kind==='booth'){B(boxG(1.2,2.5,1.2),M.booth,0,1.25,0);for(const sx of[-1,1])B(boxG(.05,1.4,.8),M.glass,sx*.61,1.4,0);}
   else if(kind==='can'){B(cylG(.5,1.15,14),KM(0x8a8f9c,{metalness:.4,roughness:.5}),0,.58,0);B(cylG(.56,.12,14),KM(0x6a6f7c),0,1.2,0);}
   else if(kind==='hedge'){B(boxG(3.6,1.6,1.2),KM(0x4f9a4a,{roughness:1}),0,.8,0);}
   else if(kind==='dryer'){B(boxG(1.4,1.5,1.2),KM(0xf4f4f4),0,.75,0);const w=B(new THREE.CircleGeometry(.42,18),KM(0x3a4a6a,{roughness:.1}),0,.8,.61);const s=textSprite('🧺 LAUNDRY',512,128,80);s.scale.set(3,.75,1);s.position.y=2.2;g.add(s);}
   else if(kind==='mailtruck'){B(boxG(2,2,3.4),KM(0xffffff),0,1.25,0);B(boxG(2.02,.3,3.42),KM(0x2a5ad8),0,1.2,0);for(const sx of[-.8,.8])for(const sz of[-1.1,1.1]){const w=B(cylG(.35,.25,12),tyreMat,sx,.35,sz);w.rotation.z=Math.PI/2;}}
   else if(kind==='statue'){B(boxG(2.2,1.3,2.2),KM(0xcfc6d6,{roughness:1}),0,.65,0);B(cylG(.35,1.4,10),KM(0xa8a8b8),0,2,0);B(new THREE.SphereGeometry(.38,12,10),KM(0xa8a8b8),0,2.95,0);}
   else if(kind==='foodtruck'){B(boxG(2.2,2.4,3.8),KM(0xffd36b),0,1.4,0);B(boxG(.05,.9,1.8),glassMat,1.11,1.7,0);B(boxG(.9,.06,2.1),KM(0xd8473a),1.5,2.25,0);for(const sx of[-.9,.9])for(const sz of[-1.3,1.3]){const w=B(cylG(.35,.25,12),tyreMat,sx,.35,sz);w.rotation.z=Math.PI/2;}
     const s=textSprite('🌮 TACOS',512,128,80);s.scale.set(3,.75,1);s.position.y=3.2;g.add(s);}
   else if(kind==='manhole'){const m=B(new THREE.CircleGeometry(.75,20),KM(0x3a3a44,{roughness:.6}),0,.05,0);m.rotation.x=-Math.PI/2;}
   else if(kind==='grass'){for(let k=0;k<14;k++){const c=B(new THREE.ConeGeometry(.22,1.7+Math.random()*.5,5),KM(0x7ab850,{roughness:1}),rnd(-1.2,1.2),.85,rnd(-1.2,1.2));c.rotation.z=rnd(-.2,.2);}}
   else if(kind==='ballpit'){const r=B(new THREE.TorusGeometry(1.8,.35,8,24),KM(0x3a7ad8),0,.35,0);r.rotation.x=Math.PI/2;const cols=[0xff4a5a,0xffd35a,0x6bd5ff,0x9be36b,0xd0b8ff];
     for(let k=0;k<40;k++){const a=Math.random()*6.28,rr=Math.random()*1.6;B(new THREE.SphereGeometry(.2,8,6),KM(cols[k%5]),Math.cos(a)*rr,.3+Math.random()*.3,Math.sin(a)*rr);}}};
 const FK=['dumpster','bush','toilet','booth','can','hedge','dryer','mailtruck','statue','foodtruck','manhole','grass'];
 const FL={dumpster:'🗑️ the dumpster',bush:'🌳 the bushes',toilet:'🚽 the portable toilet',booth:'☎️ the phone booth',can:'🗑️ the garbage can',hedge:'🌿 the hedge',dryer:'🧺 the laundromat dryer',
   mailtruck:'📮 the mail truck',statue:'🗿 the statue base',foodtruck:'🌮 the food truck window',manhole:'🕳️ the manhole',grass:'🌾 the tall grass',ballpit:'🎈 the ball pit',box:'📦 your cardboard box'};
 const put=(p,kind)=>{const g=new THREE.Group();build(kind,g);g.position.set(p.x,0,p.z);g.rotation.y=p.rot||0;scene.add(g);hideSpots.push({x:p.x,z:p.z,kind,label:FL[kind],g});};
 pick(80,5,3,22).forEach((p,i)=>put(p,FK[i%FK.length]));
 for(const pk of mapBits.filter(b=>b.t==='park'||b.t==='plaza')){const cx=(pk.x0+pk.x1)/2,cz=(pk.z0+pk.z1)/2,w=Math.abs(pk.x1-pk.x0),h=Math.abs(pk.z1-pk.z0);
   for(const [dx,dz,kind] of [[-.25,-.25,pk.t==='park'?'ballpit':'statue'],[.25,.25,'grass'],[.25,-.25,'bush'],[-.25,.25,pk.t==='park'?'grass':'can']]){const x=cx+dx*w,z=cz+dz*h;if(!insideSolid(x,z)&&!hideSpots.some(o=>Math.hypot(o.x-x,o.z-z)<10))put({x,z},kind);}}
 // fill the gaps: every crossing gets a hiding spot within a short run
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const nx=i*BL,nz=j*BL;if(hideSpots.some(h=>Math.hypot(h.x-nx,h.z-nz)<55))continue;
   for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const x=nx+sx*(rh(i)+2.6),z=nz+sz*(rh(j)+2.6);if(!insideSolid(x,z)&&!insideSolid(x+sx,z+sz)){put({x,z,rot:0},FK[(i*7+j*3)%FK.length]);break;}}}
 HIDE_FOOT_LABELS=FL;
 pick(10,11,29).forEach(p=>{const g=new THREE.Group(),b=new THREE.Mesh(boxG(.9,1.8,.7),M.atm);b.position.y=.9;g.add(b);const s=new THREE.Mesh(boxG(.6,.4,.05),M.screen);s.position.set(0,1.35,.36);g.add(s);
   const t=textSprite('🏧',128,128,90);t.scale.set(1.3,1.3,1);t.position.y=2.4;g.add(t);g.position.set(p.x,0,p.z);g.rotation.y=p.rot;scene.add(g);atms.push({x:p.x,z:p.z,g,t:0});});
 const sp=pick(1,61,7)[0]||{x:GARAGE.x+40,z:GARAGE.z,rot:0};{const g=new THREE.Group();const tbl=new THREE.Mesh(boxG(3,1,1.4),std({color:0x8a5a3a}));tbl.position.y=.5;g.add(tbl);
   const roof=new THREE.Mesh(new THREE.ConeGeometry(2.4,1.2,4),std({map:stripeTex(false)}));roof.rotation.y=Math.PI/4;roof.position.y=3;g.add(roof);for(const sx of[-1.3,1.3]){const pole=new THREE.Mesh(cylG(.06,2.4,6),poleMat);pole.position.set(sx,1.2,0);g.add(pole);}
   const t=textSprite('🛒 GEAR',512,160,100);t.scale.set(5,1.6,1);t.position.y=4.3;g.add(t);g.position.set(sp.x,0,sp.z);g.rotation.y=sp.rot;scene.add(g);stall={x:sp.x,z:sp.z,g};}}

// car hiding spots: drive in and hold still (2026-12-10)
{const CM=(c,o)=>std(Object.assign({color:c},o||{})),segs=[];for(let i=0;i<=N;i++)for(let j=0;j<N;j++){segs.push({x:i*BL,z:(j+.5)*BL,along:'z',k:i});segs.push({x:(j+.5)*BL,z:i*BL,along:'x',k:i});}
 const used=[];const take=n=>{const out=[];for(let t=0;t<400&&out.length<n;t++){const q=segs[Math.floor(Math.random()*segs.length)];if(used.some(u=>Math.hypot(u.x-q.x,u.z-q.z)<120))continue;used.push(q);out.push(q);}return out;};
 const lbl=(t,y,g)=>{const s=textSprite(t,512,128,80);s.scale.set(5,1.25,1);s.position.y=y;g.add(s);};
 const add=(x,z,r,label,kind,g)=>{g.position.set(x,0,z);scene.add(g);carSpots.push({x,z,r,label,kind,g});};
 for(const q of take(5)){const g=new THREE.Group(),w=rh(q.k)*2+1,rot=q.along==='x'?Math.PI/2:0;g.rotation.y=rot;               // car wash arch over the road
   for(const sx of[-1,1]){const p=new THREE.Mesh(boxG(.6,4.4,6),CM(0x6bc8ff));p.position.set(sx*w/2,2.2,0);g.add(p);const br=new THREE.Mesh(cylG(.7,3.4,12),CM(0x3a7ad8,{roughness:1}));br.position.set(sx*(w/2-1.1),1.9,0);g.add(br);}
   const roof=new THREE.Mesh(boxG(w+.6,.5,6.4),CM(0xffffff));roof.position.y=4.6;g.add(roof);lbl('🫧 CAR WASH',5.8,g);add(q.x,q.z,6,'🫧 the car wash','carwash',g);}
 for(const q of take(5)){const g=new THREE.Group(),w=rh(q.k)*2+1;g.rotation.y=q.along==='x'?Math.PI/2:0;                       // a garage with the roll-down door up, over the road
   for(const sx of[-1,1]){const p=new THREE.Mesh(boxG(.5,4,8),brickMat);p.position.set(sx*w/2,2,0);g.add(p);}const roof=new THREE.Mesh(boxG(w+.5,.4,8.2),roofMat);roof.position.y=4.1;g.add(roof);
   const door=new THREE.Mesh(boxG(w,.9,.2),CM(0xb8b0c8,{metalness:.4}));door.position.set(0,3.5,4);g.add(door);lbl('🚪 GARAGE',5.2,g);add(q.x,q.z,6,'🚪 the roll-down garage','garage',g);}
 for(const q of take(6)){const g=new THREE.Group(),side=rh(q.k)+3.2;const ox=q.along==='z'?side:0,oz=q.along==='x'?side:0;                    // billboards to park behind
   const b=new THREE.Mesh(boxG(q.along==='z'?.3:10,5,q.along==='z'?10:.3),adMats[Math.floor(Math.random()*adMats.length)]);b.position.set(ox*.55,5,oz*.55);g.add(b);
   for(const s2 of[-3.5,3.5]){const p=new THREE.Mesh(cylG(.15,5,6),poleMat);p.position.set(ox*.55+(q.along==='x'?s2:0),2.5,oz*.55+(q.along==='z'?s2:0));g.add(p);}
   add(q.x+ox*1.1,q.z+oz*1.1,5,'🪧 the billboard','billboard',g);}
 for(const [x,z] of [[LOOP0+60,LOOP0-14],[LOOP1+14,LOOP1-80],[LOOP0-14,LOOP1-60]]){const g=new THREE.Group();                         // open barns by the country loop
   for(const sx of[-1,1]){const p=new THREE.Mesh(boxG(.5,5,8),barnMat);p.position.set(sx*3.6,2.5,0);g.add(p);}const back=new THREE.Mesh(boxG(7.6,5,.5),barnMat);back.position.set(0,2.5,-4);g.add(back);
   const roof=new THREE.Mesh(new THREE.ConeGeometry(6,2.4,4),barnMat);roof.rotation.y=Math.PI/4;roof.position.y=6.2;g.add(roof);lbl('🐄 BARN',8,g);add(x,z,5,'🐄 the barn','barn',g);}
 for(const bz of BRIDGES){const g=new THREE.Group();const s=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.25,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.y=.06;g.add(s);
   add(BAY.x0-8,bz+(bz===WORLD/2?13:0),6,'🌉 the shadow under the bridge','bridge',g);}
 for(const c of COVER)carSpots.push({x:(c.x0+c.x1)/2,z:(c.z0+c.z1)/2,r:Math.max(6,Math.min(c.x1-c.x0,c.z1-c.z0)/2),label:({tunnel:'🚇 the tunnel',drain:'🌀 the storm drain',garage:'🅿️ the parking garage',warehouse:'🏭 the warehouse'}[c.kind]||'🅿️ the covered lot'),kind:'cover',g:null});}
function carHideCheck(dt,P,sp){if(onFoot){carHid=null;carHideT=0;return;}let s=null;for(const c of carSpots)if(Math.hypot(P.x-c.x,P.z-c.z)<c.r){s=c;break;}
  if(s&&sp<2.2){carHideT+=dt;if(carHideT>.8&&carHid!==s){carHid=s;msg('🙈 Hidden in '+s.label+' — hold still and the police cars can\'t see you',2);tone(300,.15,'triangle',.05);}}
  else{carHideT=0;if(carHid){carHid=null;if(sp>=2.2)msg('👀 Out of hiding',1);}}}
function officerMesh(){return makeBandit('officer')}
// ---- breaking down ----
// 2026-12-19 Barbara: "make a big smoke screen when the car is down" — a huge cloud round the broken car that hides you from the police
function bigSmoke(){const P=player,g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xd8d6e0,emissive:0x8a8698,emissiveIntensity:THEME==='cozy'?.25:.75,roughness:1,transparent:true,opacity:.55,depthWrite:false});
  for(let n=0;n<46;n++){const s=new THREE.Mesh(puffGeo,mat);const a=Math.random()*6.28,r=Math.sqrt(Math.random());s.position.set(Math.cos(a)*r*9,1+Math.random()*6,Math.sin(a)*r*9);s.userData.s=rnd(2.8,4.8);g.add(s);}
  g.position.set(P.x,0,P.z);g.scale.setScalar(.2);scene.add(g);smokes.push({g,mat,x:P.x,z:P.z,r:2,max:24,t:16});
  burst(P.x,2,P.z,120,[0xcfcfd8,0x9a9aa8,0xffffff],10,6,-1,2);bigWord('💨 SMOKE SCREEN!',P.x,P.y+6,P.z,1.2);tone(160,.9,'sawtooth',.04);tone(110,1.2,'sawtooth',.03,.2);}
function goOnFoot(why){const P=player;if(onFoot)return;
  if(borrowed){junk.push({m:P.mesh,t:30});borrowed=null;}
  else{wreckCar={mesh:P.mesh,x:P.x,z:P.z,h:P.h,broken:!(why&&why.indexOf('hop out')>=0),health:P.health,fuel:P.fuel,nitro:P.nitro};
    if(wreckCar.broken){burst(P.x,2,P.z,60,[0x555555,0x888888,0xffd35a],6,6,4,1.4);bigWord('KA-PUT!',P.x,P.y+4,P.z,1.1);
    const hood=new THREE.Mesh(boxG(1.6,.1,1.2),paintMat(carCols(save.sel).cozy,carCols(save.sel).space,true));hood.position.set(P.x,1.4,P.z);scene.add(hood);floaters.push({m:hood,t:1.6});}}
  onFoot=true;abilHold=null;abilT=0;footWrenches=0;footBust=0;bustT=0;crashSnd(.6);shake=Math.max(shake,.5);exitReq=false;
  if(!why||why.indexOf('broke')>=0){footGrace=8;bigSmoke();heat=Math.max(0,heat-1);timeSinceSeen=Math.max(timeSinceSeen,4);for(const c of cops){c.sees=false;if(!c.parked)c.mode='search';}spawnFootWrenches();}
  const fx=Math.sin(P.h),fz=Math.cos(P.h);P.x+=fz*2.6;P.z-=fx*2.6;P.vx=P.vz=0;P.y=heightAt(P.x,P.z);P.onGround=true;
  P.mesh=makeBandit(save.look);P.mesh.userData.wheels=[];P.mesh.userData.wr=.4;P.spec=FOOT_SPEC();P.mass=.5;P.r=.6;P.health=999;P.nitro=P.spec.nitroCap;P.dent=99;P.popped=false;
  if(disguised()>0)P.mesh.userData.hat.visible=true;
  if(!wreckCar||wreckCar.broken)msg(why||'💥 Your car broke down! You\'re on foot — get it fixed at the 🔧 garage',3.4);
  else msg('🚪 You hop out. Enter (or 🚪) next to your car to get back in',2.4);
  tip('foot','You\'re on foot!','Shift sprints, Space dives, J hops. E: hide, rob a 🏧, ride a skateboard, borrow a 🚗 car, or pay a 🔧 garage. 📞 calls a tow truck. 2 🔧 wrenches fix your car yourself.');
  if(!job)setTimeout(()=>{if(onFoot&&!job)newJob('snatch');},1500);}
function endFoot(where,how){const P=player;onFoot=false;hidingIn=null;for(const f of footCops)scene.remove(f.g);footCops.length=0;
  if(borrowed){scene.remove(P.mesh);borrowed=null;}
  if(wreckCar){scene.remove(wreckCar.mesh);}
  const gg=nearestGarage();const keep=wreckCar&&!wreckCar.broken?wreckCar:null;const at=(where==='wreckCar'||where==='here')&&wreckCar?{x:where==='here'?P.x:wreckCar.x,z:where==='here'?P.z:wreckCar.z,h:wreckCar.h}:{x:gg.x,z:gg.z+2,h:Math.PI/2};wreckCar=null;
  if(footRide){if(footRide.g)scene.remove(footRide.g);footRide=null;}footGrace=0;towT=0;exitReq=false;clearFootWrenches();
  Object.assign(P,{x:at.x,z:at.z,h:at.h,vx:0,vz:0});buildPlayer(true);player.health=keep?Math.max(1,keep.health):player.spec.hp;if(keep){player.nitro=keep.nitro;player.fuel=keep.fuel;}camInit=false;
  if(job&&job.type==='snatch'){job=null;pickMarker.visible=false;setTimeout(()=>{if(!job&&state==='play')newJob();},1200);}
  if(keep){burst(player.x,1,player.z,20,[0xffffff],3,2,6,.4);tone(520,.1,'triangle',.06);msg(how||'🚗 Back in the car!',1.4);return;}
  burst(player.x,1,player.z,90,[0xffd35a,0x6bd5ff,0xffffff,0xff6fb0,0x9be36b],9,7,6,1.3);bigWord('BACK ON THE ROAD!',player.x,player.y+4,player.z,1.2);shake=Math.max(shake,.25);
  setTimeout(()=>{burst(player.x,6,player.z,60,[0xff4a5a,0xffd35a,0x6bd5ff],10,3,4,1.2);tone(1046,.2,'triangle',.07);},400);jingle([0,4,7,12,16,19,24],'triangle',.1,.07);msg(how||'🔧 Your car is fixed — back on the road!',2.6);}
// ---- what E does right here ----
function findInteract(){const P=player;
  if(inside)return null;
  if(hidingIn)return{k:'unhide',t:'come out of '+hidingIn.label};
  if(trip===6&&onFoot&&!footRide)return{k:'loaner',t:'remount e-scooter'};
  const entry=trip===10?null:nearestEntrance(P);
  if(entry&&!(wreckCar&&wreckCar.broken&&footWrenches>=WRENCH_NEED&&Math.hypot(P.x-wreckCar.x,P.z-wreckCar.z)<5))return{k:'inside',o:entry,t:'enter '+(trip===9&&entry===orbit?'Midnight Museum':entry.name)};
  if(onFoot&&wreckCar&&!wreckCar.broken&&Math.hypot(P.x-wreckCar.x,P.z-wreckCar.z)<5)return{k:'enter',t:'get back in your car'};
  if(onFoot&&wreckCar&&wreckCar.broken&&footWrenches>=WRENCH_NEED&&Math.hypot(P.x-wreckCar.x,P.z-wreckCar.z)<5)return{k:'fix',t:'fix your car with '+WRENCH_NEED+' 🔧 wrenches'};
  {const g=nearestGarage();if(((onFoot&&wreckCar&&wreckCar.broken)||borrowed)&&Math.hypot(P.x-g.x,P.z-g.z)<10)return{k:'mechanic',t:`pay $${Math.min(FIX_FEE,save.cash)} to tow & fix your car`};}
  if(stall&&Math.hypot(P.x-stall.x,P.z-stall.z)<6&&Math.hypot(P.vx,P.vz)<8)return{k:'shop',t:'shop at the 🛒 gear stall'};
  if(!onFoot)return null;
  for(const a of atms)if(a.t<=0&&Math.hypot(P.x-a.x,P.z-a.z)<2.8)return{k:'atm',o:a,t:'grab cash from the 🏧'};
  for(const h of hideSpots)if(Math.hypot(P.x-h.x,P.z-h.z)<2.8)return{k:'hide',o:h,t:'hide in '+h.label};
  if(footRide)return{k:'dismount',t:'get off the '+RIDES[footRide.kind].n};
  if(!footRide){const rr=nearRental();if(rr)return{k:'rent',o:rr,t:'ride the rental '+RIDES[rr.kind].n+' (pay or not)'};}
  for(const d of docks)if(!footRide&&Math.hypot(P.x-d.x,P.z-d.z)<3.5&&d.slots.some(sl=>sl.t<=0))return{k:'rack',o:d,t:'get a bike or scooter (steal or buy)'};
  if(!footRide&&save.rides&&Object.keys(save.rides).length&&garages.some(g=>Math.hypot(P.x-g.x,P.z-g.z)<10))return{k:'mybike',t:'ride your own bike/scooter'};
  for(const r of rideSpots)if(r.t<=0&&Math.hypot(P.x-r.x,P.z-r.z)<2.6)return{k:'ride',o:r,t:'ride the '+RIDES[r.kind].n};
  for(const c of parkedCars)if(c.mesh.visible&&Math.hypot(P.x-c.x,P.z-c.z)<4.2)return{k:'borrowP',o:c,t:'borrow this parked car'};
  for(const t of traffic)if(Math.hypot(P.x-t.x,P.z-t.z)<4.2)return{k:'borrow',o:t,t:'borrow '+t.kind};
  return null;}
function doInteract(){const I=findInteract(),P=player;if(!I)return false;
  if(I.k==='inside'){enterInterior(I.o);return true;}
  if(I.k==='borrowP'){const c=I.o;c.mesh.visible=false;c.lbl.visible=false;c.t=60;const t=newVehicle({type:'traffic',kind:c.kind,x:c.x,z:c.z,h:c.h,r:2.1,mass:1.2,mesh:makeCar(c.kind,c.cz,c.sp),stun:0,kx:0,kz:0,speed:0,cur:0,a:[0,0],b:[0,0],blockT:0});I.k='borrow';I.o=t;}
  if(I.k==='unhide'){const h=hidingIn;hidingIn=null;P.mesh.visible=true;
    if(h.kind==='manhole'){const others=hideSpots.filter(o=>o.kind==='manhole'&&o!==h);if(others.length){const o=others.sort((a,b)=>Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z))[Math.min(others.length-1,1+Math.floor(Math.random()*2))];P.x=o.x+1.2;P.z=o.z;camInit=false;for(const f of footCops)f.last=null;msg('🕳️ You crawl through the sewer and pop out of another manhole!',2.2);bigWord('POP!',P.x,3,P.z,.8);}}
    else msg('👀 You sneak out of '+h.label,1.4);if(h.kind==='box'){scene.remove(h.g);}}
  else if(I.k==='hide'){hidingIn=I.o;hideSeen=footCops.some(f=>f.sees)||cops.some(c=>c.sees&&Math.hypot(c.x-P.x,c.z-P.z)<25);P.vx=P.vz=0;P.x=I.o.x;P.z=I.o.z;P.mesh.visible=false;
    msg(hideSeen?'😬 You hide in '+I.o.label+'… but an officer saw you go in!':'🙈 Hidden in '+I.o.label+'. Police in cars can\'t find you here.',2.4);tone(300,.15,'triangle',.05);}
  else if(I.k==='loaner')startRide('escooter',false,null);
  else if(I.k==='atm'){const amt=60+Math.floor(Math.random()*7)*10;save.cash+=amt;persist();I.o.t=90;stat('atms');pop(`🏧 +$${amt}`);bigWord('KA-CHING!',I.o.x,3,I.o.z,.8);
    heat=Math.max(heat,1.4);angry=true;timeSinceSeen=0;lastSeen={x:P.x,z:P.z};evaded=false;msg('🚨 The alarm is ringing — the police are coming!',2);tone(1200,.3,'square',.05);tone(900,.3,'square',.05,.3);}
  else if(I.k==='borrow'){const t=I.o;if(traffic.includes(t))traffic.splice(traffic.indexOf(t),1);scene.remove(P.mesh);borrowed=t;onFoot=false;for(const f of footCops)scene.remove(f.g);footCops.length=0;
    const spec={...BORROW_SPEC,...({bus:{max:23,acc:10,hp:245,turn:1.45},van:{max:27,acc:14,hp:185,turn:1.8},icecream:{max:24,acc:12,hp:195,turn:1.65},muscle:{max:40,acc:24,hp:145,turn:2.1},taxi:{max:33,acc:21,hp:118,turn:2.55},hatch:{max:30,acc:22,hp:98,turn:2.9},truck:{max:27,acc:14,hp:185,turn:1.8},sport:{max:43,acc:26,hp:95,turn:2.8},moto:{max:39,acc:29,hp:72,turn:3.4}}[t.kind])};
    Object.assign(P,{x:t.x,z:t.z,h:t.h,vx:0,vz:0,mesh:t.mesh,spec,mass:t.mass,r:t.r,health:spec.hp,nitro:2,dent:0});t.mesh.visible=true;
    if(footRide)dismountRide();if(wreckCar&&!wreckCar.broken){msg('🚗 You borrowed a car! Your own car stays parked where you left it',2.6);}else msg('🚗 You borrowed a car! Drive it to a 🔧 garage to get yours fixed',2.8);bigWord('VROOM!',P.x,3,P.z,.8);}
  else if(I.k==='fix'){footWrenches=0;endFoot('wreckCar','🔧 Clank, clank… you fixed your car yourself!');}
  else if(I.k==='enter'){endFoot('wreckCar');}
  else if(I.k==='ride'){mountRide(I.o);}
  else if(I.k==='dismount'){dismountRide();}
  else if(I.k==='rack'){openBikeMenu(I.o);}
  else if(I.k==='rent'){openRent(I.o);}
  else if(I.k==='mybike'){mountOwned();}
  else if(I.k==='mechanic'){const fee=Math.min(FIX_FEE,save.cash);save.cash-=fee;persist();endFoot('garage',fee<FIX_FEE?`🔧 The mechanic towed and fixed your car (you only had $${fee} — they\'ll let it slide)`:`🔧 Towed and fixed for $${fee} — back on the road!`);}
  else if(I.k==='shop')openShop();
  return true;}
// ---- the cartoon gear stall ----
const GEAR={water:{ic:'💦',n:'Water blaster',price:80,uses:6,d:'Soaks police in front of you — they slip and slide'},net:{ic:'🕸️',n:'Net launcher',price:120,uses:3,d:'The nearest police car ahead is stuck for 4 s'},
  glue:{ic:'🧴',n:'Foam glue gun',price:100,uses:4,d:'Glues a police car\'s wheels — slow for 6 s'},banana:{ic:'🍌',n:'Banana peels',price:40,uses:6,d:'Drop one behind you — police spin out'},
  stink:{ic:'🤢',n:'Stink bomb',price:90,uses:2,d:'Police around you stop and lose track of you'},hat:{ic:'🎩',n:'Disguise hat',price:150,uses:1,d:'Nobody recognises you for 3 minutes'},
  skates:{ic:'🛼',n:'Roller skates',price:200,uses:0,d:'Keep forever: 50% faster on foot'},box:{ic:'📦',n:'Cardboard box',price:60,uses:3,d:'On foot: hide anywhere, even in the middle of the street'},emp:{ic:'🔑',n:'EMP keychain',price:110,uses:2,d:'Stalls every police car near you'},
  paint:{ic:'🔫',n:'Paintball pistol',price:70,uses:12,d:'Gun! Splats police — officers stunned 3 s, cars skid'},dart:{ic:'🎯',n:'Foam dart rifle',price:90,uses:10,d:'Gun! Long, fast shots — BOINK, officers dizzy 3½ s'},
  bubble:{ic:'🫧',n:'Bubble blaster',price:110,uses:6,d:'Gun! 3 big bubbles — trapped officers float 5 s, cars stall'}};
let shopPrev='play';
function openShop(){if(state!=='play')return;shopPrev=state;state='shop';renderShop();$('gearShop').classList.add('on');}
function closeShop(){$('gearShop').classList.remove('on');state='play';camInit=false;}
function renderShop(){save.gear=save.gear||{};$('gsCash').textContent='💰 $'+save.cash.toLocaleString();
  $('gsItems').innerHTML=Object.entries(GEAR).map(([k,G])=>{const have=save.gear[k]||0,own=k==='skates'&&have;return `<div class="up"><b>${G.ic} ${G.n}</b> <small>${own?'✓ owned':have?'you have '+have:''}</small><br><small>${G.d}</small><br>${own?'':`<button data-g="${k}" ${save.cash<G.price?'disabled':''}>Buy${G.uses?' ×'+G.uses:''} $${G.price}</button>`}</div>`;}).join('');
  [...document.querySelectorAll('#gsItems button')].forEach(b=>b.onclick=()=>{const k=b.dataset.g,G=GEAR[k];if(save.cash<G.price)return;save.cash-=G.price;save.gear[k]=(k==='skates'?1:(save.gear[k]||0)+G.uses);if(!save.gearSel||!(save.gear[save.gearSel]>0))save.gearSel=k==='skates'?save.gearSel:k;persist();
    if(k==='skates'&&onFoot)player.spec=FOOT_SPEC();jingle([0,4,7,12],'triangle',.09);renderShop();});}
function gearList(){save.gear=save.gear||{};return Object.keys(GEAR).filter(k=>k!=='skates'&&save.gear[k]>0);}
function gearNext(){const L=gearList();if(!L.length)return;const i=L.indexOf(save.gearSel);save.gearSel=L[(i+1)%L.length];persist();tone(700,.05,'square',.04);}
function useGear(){const L=gearList();if(state!=='play'||!L.length)return;if(!L.includes(save.gearSel))save.gearSel=L[0];const k=save.gearSel,P=player,fx=Math.sin(P.h),fz=Math.cos(P.h),G=GEAR[k];
  if(k==='box'&&(!onFoot||hidingIn)){msg('📦 You can only hide in the box on foot',1.4);return;}
  save.gear[k]--;persist();stat('gear');if(GUNS[k]){fireGun(k);return;}
  const ahead=(o,R,cone)=>{const dx=o.x-P.x,dz=o.z-P.z,d=Math.hypot(dx,dz);return d<R&&(!cone||(dx*fx+dz*fz)/Math.max(d,.1)>cone);};
  const nearest=(R,cone)=>{let b=null,bd=1e9;for(const o of [...cops,...footCops]){if(!ahead(o,R,cone))continue;const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<bd){bd=d;b=o;}}return b;};
  const stunFoot=(f,t)=>{f.stun=Math.max(f.stun||0,t);};
  if(k==='water'){for(let i=0;i<40;i++)burst(P.x+fx*rnd(1,14),1.2,P.z+fz*rnd(1,14),1,[0x6bd5ff,0xffffff],4,3,10,.5);bigWord('SPLOOSH!',P.x+fx*6,3,P.z+fz*6,.9);tone(500,.3,'sawtooth',.03);
    for(const c of cops)if(ahead(c,16,.75))c.spin=Math.max(c.spin||0,1.6);for(const f of footCops)if(ahead(f,16,.75))stunFoot(f,2.5);}
  else if(k==='net'){const o=nearest(28,.6);if(o){if(footCops.includes(o))stunFoot(o,5);else o.stall=Math.max(o.stall||0,4);bigWord('NETTED!',o.x,3.5,o.z,.9);burst(o.x,2,o.z,30,[0xffffff,0xdddddd],5,4,6,.6);}else msg('🕸️ Missed — nobody in front of you',1);}
  else if(k==='glue'){const o=nearest(22,.5);if(o){if(footCops.includes(o))stunFoot(o,4);else{o.flat=6;o.stall=Math.max(o.stall||0,1.5);}bigWord('GLUED!',o.x,3.5,o.z,.9);burst(o.x,.6,o.z,30,[0xffffff,0xf0f0d0],4,2,10,.6);}else msg('🧴 Missed — nobody in front of you',1);}
  else if(k==='banana'){const m=new THREE.Mesh(new THREE.TorusGeometry(.5,.16,8,12,Math.PI),std({color:0xffe066}));m.rotation.x=-Math.PI/2;m.position.set(P.x-fx*2.5,.15,P.z-fz*2.5);scene.add(m);
    slicks.push({m,x:m.position.x,z:m.position.z,r:2.2,t:40,hit:new Set(),banana:true});tone(400,.1,'triangle',.05);}
  else if(k==='stink'){for(let i=0;i<50;i++)burst(P.x+rnd(-8,8),rnd(.5,3),P.z+rnd(-8,8),1,[0x8ac84a,0x6a9a3a,0xb8d87a],1.5,2,-1,1.6);bigWord('PEE-YEW!',P.x,4,P.z,1);
    for(const c of cops)if(Math.hypot(c.x-P.x,c.z-P.z)<16){c.stall=Math.max(c.stall||0,3);c.sees=false;}for(const f of footCops)if(Math.hypot(f.x-P.x,f.z-P.z)<16){stunFoot(f,4);f.last=null;}timeSinceSeen=Math.max(timeSinceSeen,evadeT()-1);}
  else if(k==='hat'){save.disguise=Date.now()+3*60*1000;persist();if(onFoot)P.mesh.userData.hat.visible=true;msg('🎩 Nice hat! Nobody recognises you for 3 minutes',2.2);for(const c of cops)c.sees=false;}
  else if(k==='emp')gadgetFx('emp');
  else if(k==='box'){const g=new THREE.Group(),bx=new THREE.Mesh(boxG(1.3,1.5,1.3),std({color:0xc8925a,roughness:1}));bx.position.y=.75;g.add(bx);const f=new THREE.Mesh(boxG(1.32,.06,.6),std({color:0xb07a48}));f.position.set(0,1.5,.35);f.rotation.x=-.5;g.add(f);
    g.position.set(P.x,0,P.z);scene.add(g);const spot={x:P.x,z:P.z,kind:'box',label:HIDE_FOOT_LABELS.box,g};hidingIn=spot;hideSeen=footCops.some(f2=>f2.sees);P.vx=P.vz=0;P.mesh.visible=false;bigWord('📦 ...',P.x,2.5,P.z,.7);}
  pop(G.ic+' '+G.n.toUpperCase());}
// ---- every frame while on foot (called from update) ----
function footUpdate(dt,chasing){const P=player;let seen=false;
  for(const a of atms)if(a.t>0)a.t-=dt;
  for(const j of [...junk]){j.t-=dt;if(j.t<=0){scene.remove(j.m);junk.splice(junk.indexOf(j),1);}}
  if(wreckCar&&Math.random()<.25)burst(wreckCar.x+rnd(-.6,.6),1.6,wreckCar.z+rnd(-.6,.6),1,[0x555555,0x888888],1,3,-.8,1.6);
  if(borrowed&&!(wreckCar&&!wreckCar.broken)&&Math.hypot(P.x-nearestGarage().x,P.z-nearestGarage().z)<10&&msgT<.3)msg('🔧 Press E to pay the garage and get your own car back',1.2);
  footFun(dt);
  if(!onFoot){if(footCops.length){for(const f of footCops)scene.remove(f.g);footCops.length=0;}return false;}
  // walking: turn on the spot, swing arms and legs
  const inp=playerInput();if(Math.abs(P.vf||0)<3&&!hidingIn)P.h-=inp.steer*2.6*dt;
  const arms=P.mesh.userData.arms,sp=Math.hypot(P.vx,P.vz);if(arms){P.stride=(P.stride||0)+dt*sp*1.8;
    const k=hidingIn||footRide?0:Math.sin(P.stride)*Math.min(1,sp/4);
    const jump=P.onGround||footRide?0:clamp(P.y*1.5,0,1);
    animateCrew(P.mesh,clock,k,jump,!!footRide);
    if(P.vault>clock)arms[0].rotation.x=arms[1].rotation.x=-1.55*jump;}
  if(hidingIn){P.vx=P.vz=0;P.x=hidingIn.x;P.z=hidingIn.z;}
  // police on foot: officers jump out of nearby police cars to chase you
  footSpawnT-=dt;const want=chasing&&!hidingIn&&footGrace<=0?(heat>3.5?3:Math.min(2,Math.ceil(heat))):0;
  if(footCops.length<want&&footSpawnT<=0){footSpawnT=4;let src=null,bd=120;for(const c of cops){if(c.parked)continue;const d=Math.hypot(c.x-P.x,c.z-P.z);if(d<bd&&d>12){bd=d;src=c;}}
    const g=officerMesh();let x,z;if(src){x=src.x+2;z=src.z;src.stall=Math.max(src.stall||0,1.5);}else{const n=GN[gNearest(P.x+rnd(-60,60),P.z+rnd(-60,60))];x=n.x;z=n.z;}
    g.position.set(x,0,z);footCops.push({g,x,z,h:0,stun:0,sees:false,last:{x:P.x,z:P.z},t:0});if(src)bigWord('HALT!',x,3,z,.7);}
  for(const f of [...footCops]){f.t+=dt;const dx=P.x-f.x,dz=P.z-f.z,d=Math.hypot(dx,dz);
    if(f.stun>0){f.stun-=dt;f.g.rotation.y+=dt*8;f.g.position.set(f.x,0,f.z);continue;}
    for(const s of slicks)if(s.banana&&!s.hit.has(f)&&Math.hypot(f.x-s.x,f.z-s.z)<1.5){s.hit.add(f);f.stun=2.5;bigWord('WHOOPS!',f.x,3,f.z,.7);}
    const was=f.sees;f.sees=!hidingIn&&footGrace<=0&&!(disguised()>0)&&d<50&&los(f.x,f.z,P.x,P.z);if(f.sees){seen=true;f.last={x:P.x,z:P.z};f.lost=0;f.chase=(f.chase||0)+dt;if(!was)bigWord(Math.random()<.5?'HEY!':'STOP!',f.x,3.2,f.z,.7);}else f.lost=(f.lost||0)+dt;
    if(f.chase>12){f.chase=0;f.stun=3;bigWord('WHEEZE…',f.x,3.2,f.z,.7);continue;}
    if(footGag(f))continue;
    let tx=null,tz=null;if(f.sees){tx=P.x;tz=P.z;}else if(hidingIn&&hideSeen){tx=hidingIn.x;tz=hidingIn.z;}else if(f.last){tx=f.last.x;tz=f.last.z;if(Math.hypot(tx-f.x,tz-f.z)<2)f.last=null;}
    if(tx!=null){const a=Math.atan2(tx-f.x,tz-f.z),v=4.7*(tickleT>0?.6:1)*dt,nx=f.x+Math.sin(a)*v,nz=f.z+Math.cos(a)*v;f.h=a;
      if(!insideSolid(nx,nz)){f.x=nx;f.z=nz;}else if(!insideSolid(nx,f.z))f.x=nx;else if(!insideSolid(f.x,nz))f.z=nz;}
    animateCrew(f.g,clock,tx==null?0:Math.sin(f.t*10)*.92);
    f.g.position.set(f.x,tx==null?0:Math.abs(Math.sin(f.t*10))*.08,f.z);f.g.rotation.y=f.h;
    if(hidingIn&&hideSeen&&Math.hypot(f.x-hidingIn.x,f.z-hidingIn.z)<2.2){busted('An officer saw you hide in '+hidingIn.label+' and opened the door!');return seen;}
    if(!hidingIn&&d<1.7&&diveT<=0&&P.y<.8&&!(footRide&&RIDES[footRide.kind].perm)){footBust+=dt;if(footBust>3){busted('A police officer caught you on foot!');return seen;}}
    if(d>160||f.lost>5||(!chasing&&f.t>8&&!f.sees)){scene.remove(f.g);footCops.splice(footCops.indexOf(f),1);}}
  if(!footCops.some(f=>Math.hypot(f.x-P.x,f.z-P.z)<1.7)){if(footBust>1.6){bonus(10,'😅 CLOSE ONE');footBust=0;}footBust=Math.max(0,footBust-dt*1.5);}
  // the bandit you picked up follows you on foot
  if(job&&job.picked&&job.type!=='snatch'){const m=crookMesh(0);m.visible=true;const bx=P.x-Math.sin(P.h)*1.6,bz=P.z-Math.cos(P.h)*1.6;m.position.x+=(bx-m.position.x)*Math.min(1,dt*5);m.position.z+=(bz-m.position.z)*Math.min(1,dt*5);m.rotation.y=P.h;}
  return seen;}
// small on-foot jobs: grab a package, pickpocket a briefcase, sneak in a back door
const SNATCH=[['📦','grab the package'],['💼','pickpocket the briefcase'],['🚪','sneak in the back door']];
function snatchDone(){const P=player,pay=90+Math.floor(Math.random()*10)*10,S=SNATCH[job.snatch];save.cash+=pay;save.jobs++;stat('snatches');persist();pickMarker.visible=false;
  bigWord(S[0]+' GOT IT!',P.x,3,P.z,.9);msg(`${S[0]} You ${S[1].replace('grab','grabbed').replace('pickpocket','pickpocketed').replace('sneak in','snuck in')} — +$${pay}! Now don't get caught`,2.6);
  heat=Math.max(heat,1.2);angry=true;timeSinceSeen=0;lastSeen={x:P.x,z:P.z};evaded=false;jingle([0,4,7,12],'triangle',.09);job=null;updateJobHud();setTimeout(()=>{if(state==='play'&&!job)newJob(onFoot?'snatch':undefined);},3500);}
function doorAction(){const P=player;if(net&&net.live){netDoor();return;}if(state!=='play')return;
  if(onFoot){if(footRide&&RIDES[footRide.kind].perm){dismountRide();msg('👟 You hop off',1);return;}if(wreckCar&&!wreckCar.broken&&Math.hypot(P.x-wreckCar.x,P.z-wreckCar.z)<5)endFoot('wreckCar');else if(wreckCar&&!wreckCar.broken)msg('🚗 Walk back to your car to get in (it\'s on the map)',1.6);return;}
  if(race||paintBusy>0)return;if(Math.hypot(P.vx,P.vz)<3)goOnFoot('🚪 You hop out of the car');else{exitReq=true;msg('🚪 Stopping to hop out…',1);}}
function footHud(){const el=$('footHud'),P=player;interact=state==='play'?findInteract():null;document.body.classList.toggle('foot',!!onFoot);
  $('doorBtn').style.display=state==='play'&&(!onFoot||(wreckCar&&!wreckCar.broken)||(footRide&&RIDES[footRide.kind].perm))?'':'none';$('doorBtn').textContent=onFoot?'🚗':'🚪';$('towBtn').style.display=state==='play'&&onFoot&&wreckCar&&wreckCar.broken&&towT<=0?'':'none';
  if(onFoot&&footBust>.05&&state==='play'){const b=$('bust');b.style.display='block';b.textContent='👮 Getting grabbed… '+Math.round(footBust/3*100)+'% — run! (Space to dive)';}
  let t='';if(hidingIn)t=`🙈 Hidden in ${hidingIn.label}${hideSeen?' — but an officer saw you!':' — police in cars can\'t find you'} · E: come out`;
  else if(carHid)t=`🙈 Hidden in ${carHid.label} — police cars can't see you unless they're right next to you`;
  else if(onFoot&&footRide&&RIDES[footRide.kind].perm){const R=RIDES[footRide.kind];t=`${R.ic} On a ${R.n} — police on foot can't catch you · Enter hops off${R.batt?` · 🔋 ${Math.round(footRide.batt*100)}%${footRide.kind==='escooter'?' · J boost':''}`:''}`;}
  else if(onFoot&&wreckCar&&!wreckCar.broken)t='🚶 Out of the car — Enter (or 🚪) next to it to get back in';
  else if(onFoot)t=(footGrace>0?`💨 Smoke cloud — they lost you for ${Math.ceil(footGrace)} s! · `:'')+(towT>0?`📞 Tow truck coming in ${Math.ceil(towT)} s · `:'')+`🚶 Get your car fixed: a 🔧 garage, 📞 tow, or 🔧 ${footWrenches}/${WRENCH_NEED} wrenches${footWrenches>=WRENCH_NEED?' — go back to your car!':''}`;
  else if(borrowed)t='🚗 Borrowed car — drive to the 🔧 garage to get yours back';
  if(onFoot&&!footRide&&!hidingIn&&!net&&interact?.k==='inside')t='Open door • '+(trip===9&&interact.o===orbit?'Orbit • Midnight Museum':interact.o.name);
  else if(onFoot&&!footRide&&!hidingIn&&wreckCar&&!wreckCar.broken)t='Teal doors · E to enter   /   Enter by your car to drive';
  el.style.display=t&&state==='play'?'block':'none';if(t)el.textContent=t;
  const a=$('actBtn');a.style.display=interact?'':'none';if(interact)a.innerHTML=`<b>E</b> ${interact.t}`;
  const L=gearList(),g=$('gearBtn');g.style.display=L.length&&state==='play'?'':'none';$('gearNext').style.display=L.length>1&&state==='play'?'':'none';
  if(L.length){if(!L.includes(save.gearSel))save.gearSel=L[0];const G=GEAR[save.gearSel];g.innerHTML=`${G.ic}<small>${save.gear[save.gearSel]} · Q</small>`;g.title=G.n+' (Q to use, X to switch)';}}
addEventListener('keydown',e=>{if(net||e.repeat)return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;const k=normKey(e);
  if(state==='shop'&&(k==='escape'||k==='e')){closeShop();return;}if(state!=='play')return;
  if(bikeMenu){if(k>='5'&&k<='8'){takeRide(+k-5,true);return;}if(k==='escape'){closeBikeMenu();return;}}
  if(k==='enter'&&!actionFor('enter')){doorAction();return;}if(k==='t'&&!actionFor('t')){callTow();return;}
  if(k==='q'&&!actionFor('q'))useGear();else if(k==='x'&&!actionFor('x'))gearNext();});
$('actBtn').onclick=()=>{audioInit();doInteract();};$('doorBtn').onclick=()=>{audioInit();doorAction();};$('towBtn').onclick=()=>{audioInit();callTow();};$('gearBtn').onclick=()=>{audioInit();useGear();};$('gearNext').onclick=()=>gearNext();$('gsClose').onclick=closeShop;

// ---------------- 2026-12-10 (Barbara: "make breaking down more fun. It is too hard" + "also you can get out of the car") ----------------
// more 🔧 garages, a 📞 tow truck, parked cars to borrow, rides (skateboard, pogo stick, scooter, shopping cart, farm horse),
// dives and hops, police gags (puddles, donut carts, pigeons), and getting out of a working car with Enter / 🚪.
const garages=[GARAGE];
{const qs=[[.2,.2],[.8,.2],[.2,.8],[.8,.8],[.5,.5]];for(const [fx,fz] of qs){let best=null,bd=1e9;for(const q of curbSpots){const d=Math.hypot(q.x-WORLD*fx,q.z-WORLD*fz);if(d<bd){bd=d;best=q;}}
  if(!best||garages.some(g=>Math.hypot(g.x-best.x,g.z-best.z)<150))continue;const x=best.x+best.side[1]*5,z=best.z-best.side[0]*5;const g=new THREE.Group();
  const shed=new THREE.Mesh(boxG(5,3.4,4),std({color:0xef8a5a}));shed.position.y=1.7;g.add(shed);const door=new THREE.Mesh(boxG(3.6,2.6,.1),std({color:0xb8b0c8,metalness:.4}));door.position.set(0,1.3,2.02);g.add(door);
  const s=textSprite('🔧 GARAGE',512,128,80);s.scale.set(5,1.25,1);s.position.y=4.6;g.add(s);g.position.set(x,0,z);g.rotation.y=Math.atan2(-best.side[0],-best.side[1]);scene.add(g);garages.push({x,z,h:0});}}
function nearestGarage(){const P=player;let b=garages[0],bd=1e9;for(const g of garages){const d=Math.hypot(g.x-P.x,g.z-P.z);if(d<bd){bd=d;b=g;}}return b;}
// parked cars you can borrow, marked "🚗 E" while you're on foot
const parkedCars=[];
{const kinds=[['sedan',0xa8d2ff,0x2f4f8f],['hatch',0xffd98a,0x5a2f7a],['taxi',0xfff0a8,0xffb020],['van',0xb5e6a4,0x2f6070],['sport',0xffb0cf,0x6a2f6f]];let n=0;
 for(let k=2;k<curbSpots.length&&parkedCars.length<26;k+=7){const q=curbSpots[k];const x=q.x-q.side[0]*2.6+q.side[1]*9,z=q.z-q.side[1]*2.6-q.side[0]*9;if(insideSolid(x,z)||parkedCars.some(c=>Math.hypot(c.x-x,c.z-z)<60))continue;
   const K=kinds[n++%kinds.length],h=Math.atan2(q.side[1],-q.side[0]),m=makeCar(K[0],K[1],K[2]);m.position.set(x,0,z);m.rotation.y=h;
   const lbl=textSprite('🚗 E',256,128,80);lbl.scale.set(2.4,1.2,1);lbl.position.set(x,3.4,z);lbl.visible=false;scene.add(lbl);parkedCars.push({x,z,h,kind:K[0],cz:K[1],sp:K[2],mesh:m,lbl,t:0});}}
// rides to grab on foot
const RIDES={skate:{n:'skateboard',ic:'🛹',k:2.1,t:30},pogo:{n:'pogo stick',ic:'🦘',k:1.3,t:20},cart:{n:'shopping cart',ic:'🛒',k:1.7,t:25},horse:{n:'horse',ic:'🐴',k:2.3,t:40},
  scooter:{n:'scooter',ic:'🛴',k:2.4,perm:1,price:60,turn:5.2},bike:{n:'bike',ic:'🚲',k:2.7,perm:1,price:80},escooter:{n:'e-scooter',ic:'⚡🛴',k:3.2,perm:1,price:180,batt:1,low:2.2},ebike:{n:'e-bike',ic:'⚡🚲',k:3.6,perm:1,price:250,batt:1,low:2.5}};
const RIDE_ORDER=['scooter','bike','escooter','ebike'];
const rideSpots=[];
function rideMesh(kind){const g=new THREE.Group(),M=(c)=>std({color:c});
  if(kind==='skate'){const d=new THREE.Mesh(boxG(.5,.08,1.5),M(0xff6a3a));d.position.y=.18;g.add(d);for(const z of[-.5,.5])for(const x of[-.18,.18]){const w=new THREE.Mesh(cylG(.07,.06,8),M(0xffffff));w.rotation.z=Math.PI/2;w.position.set(x,.08,z);g.add(w);}}
  else if(kind==='pogo'){const p=new THREE.Mesh(cylG(.05,1.6,8),M(0xd8473a));p.position.y=.8;g.add(p);const f=new THREE.Mesh(boxG(.6,.06,.15),M(0x222222));f.position.y=.35;g.add(f);const sp=new THREE.Mesh(new THREE.TorusGeometry(.08,.03,6,10),chromeMat);sp.rotation.x=Math.PI/2;sp.position.y=.15;g.add(sp);}
  else if(kind==='scooter'){const d=new THREE.Mesh(boxG(.35,.08,1.1),M(0x6bd5ff));d.position.y=.15;g.add(d);const s=new THREE.Mesh(cylG(.04,1.1,8),chromeMat);s.position.set(0,.7,.5);g.add(s);const h=new THREE.Mesh(cylG(.03,.6,8),chromeMat);h.rotation.z=Math.PI/2;h.position.set(0,1.25,.5);g.add(h);}
  else if(kind==='bike'||kind==='ebike'){const fr=M(kind==='ebike'?0x3fae6a:0xd8473a);for(const z of[-.55,.55]){const w=new THREE.Mesh(new THREE.TorusGeometry(.33,.05,6,18),M(0x222228));w.rotation.y=Math.PI/2;w.position.set(0,.36,z);g.add(w);}
    const t=new THREE.Mesh(boxG(.06,.06,1.1),fr);t.position.set(0,.7,0);t.rotation.x=.25;g.add(t);const st=new THREE.Mesh(cylG(.03,.6,6),fr);st.position.set(0,.65,.5);g.add(st);const hb=new THREE.Mesh(cylG(.03,.6,6),chromeMat);hb.rotation.z=Math.PI/2;hb.position.set(0,1,.5);g.add(hb);
    if(kind==='ebike'){const bt=new THREE.Mesh(boxG(.16,.2,.5),M(0x2a6bff));bt.position.set(0,.62,-.1);g.add(bt);}}
  else if(kind==='escooter'){const d=new THREE.Mesh(boxG(.38,.1,1.15),M(0x22c4a8));d.position.y=.15;g.add(d);const s=new THREE.Mesh(cylG(.05,1.15,8),M(0x22c4a8));s.position.set(0,.72,.52);g.add(s);const h=new THREE.Mesh(cylG(.03,.6,8),chromeMat);h.rotation.z=Math.PI/2;h.position.set(0,1.28,.52);g.add(h);const l=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),HL);l.position.set(0,1.1,.58);g.add(l);}
  else if(kind==='cart'){const b=new THREE.Mesh(boxG(.8,.6,1.1),std({color:0xc8ccd8,wireframe:true}));b.position.y=.75;g.add(b);const t=new THREE.Mesh(boxG(.8,.05,1.1),M(0x8a8f9c));t.position.y=.45;g.add(t);}
  else{const b=new THREE.Mesh(new THREE.CapsuleGeometry?new THREE.CapsuleGeometry(.45,1.2,6,10):cylG(.45,1.6,10),M(0x8a5a3a));b.rotation.x=Math.PI/2;b.position.y=1.1;g.add(b);
    const n=new THREE.Mesh(cylG(.22,.9,8),M(0x8a5a3a));n.position.set(0,1.6,.75);n.rotation.x=-.6;g.add(n);const hd=new THREE.Mesh(boxG(.32,.32,.6),M(0x7a4a2a));hd.position.set(0,1.95,1.05);g.add(hd);
    for(const x of[-.25,.25])for(const z of[-.5,.5]){const l=new THREE.Mesh(cylG(.08,1,6),M(0x6a3a1a));l.position.set(x,.5,z);g.add(l);}}
  scene.add(g);return g;}
{const kinds=['skate','skate','pogo','cart'];let n=0;for(let k=4;k<curbSpots.length&&rideSpots.length<20;k+=5){const q=curbSpots[k];const x=q.x+q.side[0]*1.2-q.side[1]*4,z=q.z+q.side[1]*1.2+q.side[0]*4;
   if(insideSolid(x,z)||rideSpots.some(r=>Math.hypot(r.x-x,r.z-z)<70))continue;const kind=kinds[n++%kinds.length],g=rideMesh(kind);g.position.set(x,0,z);rideSpots.push({x,z,kind,g,t:0});}
 for(const c of carSpots.filter(c=>c.kind==='barn')){const g=rideMesh('horse');g.position.set(c.x+6,0,c.z);rideSpots.push({x:c.x+6,z:c.z,kind:'horse',g,t:0});}}
function mountRide(r){const P=player;r.t=45;r.g.visible=false;footRide={kind:r.kind,t:RIDES[r.kind].t,g:rideMesh(r.kind),from:r};P.mesh.add(footRide.g);footRide.g.position.set(0,r.kind==='horse'?-.9:0,0);if(r.kind==='horse'){P.mesh.position.y+=1;}
  P.spec=FOOT_SPEC();msg(`${RIDES[r.kind].ic} You hop on the ${RIDES[r.kind].n}! ${r.kind==='pogo'?'Boing over the police!':'Zoom!'}`,2);bigWord(r.kind==='horse'?'YEEHAW!':'WHEE!',P.x,3,P.z,.8);tone(660,.12,'triangle',.06);}
function dismountRide(){if(!footRide)return;const P=player;if(footRide.g){P.mesh.remove(footRide.g);}if(footRide.from)footRide.from.g.visible=true;if(footRide.rental){const r=footRide.rental;r.x=P.x;r.z=P.z;r.g.position.set(P.x,0,P.z);r.g.rotation.y=P.h||0;r.g.visible=true;r.t=2;r.batt=footRide.batt==null?1:footRide.batt;const pk=rentParks.find(q=>Math.hypot(q.x-P.x,q.z-P.z)<3);
  if(pk&&r.paid){save.cash+=3;persist();msg('🅿️ Nicely parked! The app gives you $3 back',2);tone(1046,.12,'triangle',.06);}else if(RIDES[footRide.kind].perm)msg(`${RIDES[footRide.kind].ic} You leave the rental ${RIDES[footRide.kind].n} here for the next rider`,1.6);r.paid=false;rentTag(r);footRide.slot=null;footRide.owned=false;}
  if(RIDES[footRide.kind].perm){if(footRide.owned)msg(`${RIDES[footRide.kind].ic} Your ${RIDES[footRide.kind].n} heads back to the 🔧 garage for you`,1.8);if(footRide.slot)footRide.slot.t=20;}footRide=null;P.spec=FOOT_SPEC();}
// police gags on foot: puddles, donut carts, pigeons
const gags=[];
{const pm=new THREE.MeshStandardMaterial({color:0x5a8ad8,roughness:.05,metalness:.3,transparent:true,opacity:.7,depthWrite:false});
 for(let k=1;k<curbSpots.length&&gags.length<40;k+=9){const q=curbSpots[k],x=q.x+q.side[0]*1.5+q.side[1]*14,z=q.z+q.side[1]*1.5-q.side[0]*14;if(insideSolid(x,z))continue;const kind=['puddle','puddle','donut','pigeons'][gags.length%4];const g=new THREE.Group();
   if(kind==='puddle'){const m=new THREE.Mesh(new THREE.CircleGeometry(1.4,16),pm);m.rotation.x=-Math.PI/2;m.position.y=.05;m.scale.y=.7;g.add(m);}
   else if(kind==='donut'){const c=new THREE.Mesh(boxG(1.6,1,1),std({color:0xff9fb2}));c.position.y=.6;g.add(c);const d=new THREE.Mesh(new THREE.TorusGeometry(.4,.18,8,16),std({color:0xd89a5a}));d.position.y=1.6;g.add(d);const ic=new THREE.Mesh(new THREE.TorusGeometry(.4,.1,6,16),std({color:0xff6fb0}));ic.position.y=1.68;g.add(ic);}
   else{for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),std({color:0x9a9aa8}));b.position.set(rnd(-1,1),.18,rnd(-1,1));g.add(b);}}
   g.position.set(x,0,z);scene.add(g);gags.push({x,z,kind,g});}}
function footGag(f){for(const gg of gags){if(Math.hypot(f.x-gg.x,f.z-gg.z)>(gg.kind==='donut'?5:1.6))continue;f.gagged=f.gagged||new Set();if(f.gagged.has(gg))continue;f.gagged.add(gg);
    if(gg.kind==='puddle'){f.stun=2;bigWord('SPLASH!',f.x,3,f.z,.7);burst(f.x,.4,f.z,16,[0x5a8ad8,0xffffff],3,3,10,.5);}
    else if(gg.kind==='donut'){f.stun=3.5;bigWord('OOH, DONUTS!',f.x,3.2,f.z,.7);}
    else{f.stun=2.5;bigWord('PIGEONS!',f.x,3,f.z,.7);burst(gg.x,1,gg.z,10,[0x9a9aa8,0xffffff],3,5,2,.8);for(const b of gg.g.children)b.position.y=.18+Math.random()*2;setTimeout(()=>{for(const b of gg.g.children)b.position.y=.18;},2500);}
    return true;}return false;}
// a pile of wrenches near where you broke down
const footWrenchPU=[];
function spawnFootWrenches(){clearFootWrenches();const P=player;for(let k=0;k<5;k++){const pu=makePickup('wrench');let tries=0;do{placePickup(pu);tries++;}while(tries<25&&Math.hypot(pu.x-P.x,pu.z-P.z)>140);footWrenchPU.push(pu);pickups.push(pu);}}
function clearFootWrenches(){for(const pu of footWrenchPU){scene.remove(pu.g);const i=pickups.indexOf(pu);if(i>=0)pickups.splice(i,1);}footWrenchPU.length=0;}
// 📞 call a tow truck: free the first time each run, $50 after
function callTow(){if(!onFoot||!wreckCar||!wreckCar.broken||towT>0)return;const free=!runS.tows;const fee=free?0:Math.min(50,save.cash);save.cash-=fee;persist();runS.tows=(runS.tows||0)+1;towT=10;
  msg(free?'📞 Tow truck on its way — free this time! (10 s)':`📞 Tow truck on its way for $${fee} (10 s)`,2.4);tone(880,.1,'square',.05);tone(660,.1,'square',.05,.15);}

// 🚲 bike & scooter docks: steal (free, but the alarm goes off — +1 star and the police come faster) or buy (clean, and it's yours)
const docks=[];let copRushT=0,bikeMenu=null;
{let n=0;for(let k=6;k<curbSpots.length&&docks.length<14;k+=4){const q=curbSpots[k];const x=q.x+q.side[0]*1.4+q.side[1]*11,z=q.z+q.side[1]*1.4-q.side[0]*11;
   if(insideSolid(x,z)||docks.some(d=>Math.hypot(d.x-x,d.z-z)<90))continue;const g=new THREE.Group();const bar=new THREE.Mesh(boxG(4.6,.1,.1),chromeMat);bar.position.y=.8;g.add(bar);
   const sl=[];RIDE_ORDER.forEach((kind,i)=>{const m=rideMesh(kind);scene.remove(m);m.position.set(-1.7+i*1.15,0,0);m.rotation.y=Math.PI/2;g.add(m);sl.push({kind,m,t:0});});
   const lb=textSprite('🚲 BIKES & SCOOTERS',512,128,60);lb.scale.set(4.4,1.1,1);lb.position.y=2.2;g.add(lb);g.position.set(x,0,z);g.rotation.y=Math.atan2(q.side[0],q.side[1]);scene.add(g);docks.push({x,z,g,slots:sl});n++;}}
// 2026-12-11 "leave vehicles lying around with an auto pay system": rental bikes & scooters parked loose on sidewalks.
// E → 💳 auto-pay the small fee (clean ride) or 🚫 ride without paying (same as stealing: alarm, +1 star, police come faster).
// Not yours to keep — hop off and it stays right where you left it for the next rider.
const RENT_FEE={scooter:5,bike:8,escooter:15,ebike:20};const rentals=[];let rentMenu=null;
{let n=0;for(let k=2;k<curbSpots.length&&rentals.length<40;k+=3){const q=curbSpots[k];const off=(n%2?-1:1)*(6+(k%5));const x=q.x+q.side[0]*1.5+q.side[1]*off,z=q.z+q.side[1]*1.5-q.side[0]*off;
   if(insideSolid(x,z)||rentals.some(r=>Math.hypot(r.x-x,r.z-z)<45)||docks.some(d=>Math.hypot(d.x-x,d.z-z)<20)||hideSpots.some(h=>Math.hypot(h.x-x,h.z-z)<6)||atms.some(h=>Math.hypot(h.x-x,h.z-z)<6)||rideSpots.some(h=>Math.hypot(h.x-x,h.z-z)<6))continue;const kind=RIDE_ORDER[n++%4],g=new THREE.Group(),m=rideMesh(kind);scene.remove(m);g.add(m);
   const tag=textSprite('💳 RENT $'+RENT_FEE[kind],256,96,48);tag.scale.set(1.6,.6,1);tag.position.y=1.9;g.add(tag);g.position.set(x,0,z);g.rotation.y=(k*1.7)%6.28;scene.add(g);rentals.push({x,z,kind,g,tag,t:0,batt:RIDES[kind].batt?.35+((k*37)%60)/100:1});}}
// 2026-12-11 "add more ideas": 🎟️ day pass (all rentals free this run), 🎁 golden free rides, 🅿️ rental parking spots (+$3 back for a paid ride parked nicely),
// real battery levels on the e-rentals, and a "Good rider" bonus for paying 3 times in a row
let rentPass=false,payStreak=0;const rentParks=[];
function rentTag(r){r.g.remove(r.tag);const t=r.gold?'🎁 FREE RIDE':'💳 RENT $'+RENT_FEE[r.kind]+(RIDES[r.kind].batt?' · 🔋'+Math.round(r.batt*100)+'%':'');
  const wide=r.gold||RIDES[r.kind].batt;r.tag=textSprite(t,wide?384:256,96,48);r.tag.scale.set(wide?2.4:1.6,.6,1);r.tag.position.y=1.9;r.g.add(r.tag);}
function goldRentals(){const want=3-rentals.filter(r=>r.gold).length;for(let i=0;i<want;i++){const free=rentals.filter(r=>!r.gold&&r.t<=0);if(!free.length)return;const r=free[Math.floor(Math.random()*free.length)];r.gold=true;rentTag(r);}}
rentals.forEach(rentTag);goldRentals();
{const pm=new THREE.MeshBasicMaterial({color:0x3fd27a,transparent:true,opacity:.45,toneMapped:false});
 for(let i=0;i<rentals.length&&rentParks.length<10;i+=4){const r=rentals[i];const x=r.x+3,z=r.z+3;if(insideSolid(x,z))continue;
   const g=new THREE.Group(),d=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.05,24),pm);d.position.y=.04;g.add(d);const t=textSprite('🅿️ RENTAL PARKING',512,128,56);t.scale.set(3.6,.9,1);t.position.y=1.4;g.add(t);
   g.position.set(x,0,z);scene.add(g);rentParks.push({x,z,g});}}
function nearRental(){const P=player;let best=null,bd=2.8;for(const r of rentals){if(r.t>0)continue;const d=Math.hypot(P.x-r.x,P.z-r.z);if(d<bd){bd=d;best=r;}}return best;}
function openRent(r){if(r.gold||rentPass){rentMenu=r;takeRental(true);return;}rentMenu=r;const R=RIDES[r.kind],fee=RENT_FEE[r.kind],el=$('bikeMenu');
  $('bmList').innerHTML=`<div class="bmRow"><b>${R.ic} Rental ${R.n}</b>${R.batt?` <small>🔋 ${Math.round(r.batt*100)}%</small>`:''}${payStreak?` <small>⭐ paid ${payStreak} in a row</small>`:''}<br><small>Scan the code and the app pays for you. You can just ride off… but the alarm will ring.</small><br>
   <button data-r="pay" ${save.cash<fee?'disabled':''}>💳 Auto-pay $${fee}<small>${save.cash<fee?'not enough cash':'clean ride · 1'}</small></button><button data-r="pass" ${save.cash<40?'disabled':''}>🎟️ Day pass $40<small>every rental free this run · 3</small></button><button data-r="free">🚫 Don't pay<small>alarm! police come faster · 2</small></button></div>`;
  [...el.querySelectorAll('button[data-r]')].forEach(b=>b.onclick=()=>takeRental(b.dataset.r==='free'?false:b.dataset.r==='pass'?'pass':true));el.classList.add('on');}
function closeRent(){rentMenu=null;$('bikeMenu').classList.remove('on');}
function takeRental(pay){const r=rentMenu;closeRent();if(!r||r.t>0)return;if(!onFoot&&!(net&&net.foot>0))return;const R=RIDES[r.kind],fee=RENT_FEE[r.kind],P=player;
  if(pay==='pass'){if(save.cash<40)return;save.cash-=40;persist();rentPass=true;msg('🎟️ Day pass! Every rental is free for the rest of this run',2.6);jingle([0,4,7,12,16],'triangle',.09);}
  else if(r.gold){msg(`🎁 Free ride! Lucky you — the ${R.n} is on the house`,2.4);jingle([0,4,7,12],'triangle',.09);burst(r.x,1.5,r.z,30,[0xffd35a,0xffffff],4,4,6,.9);}
  else if(pay&&rentPass){msg(`🎟️ Day pass — the ${R.n} is free`,1.6);tone(880,.1,'triangle',.06);}
  else if(pay){if(save.cash<fee)return;save.cash-=fee;payStreak++;let t=`💳 Beep! Auto-paid $${fee} — enjoy your ${R.n}. Park it on a 🅿️ for $3 back`;
    if(payStreak%3===0){save.cash+=10;t=`💳 Paid $${fee} · ⭐ Good rider! 3 paid rides in a row — the app gives you $10`;}persist();msg(t,2.6);jingle([0,7,12],'triangle',.08);stat('rentedRides');}
  else if(!net){payStreak=0;heat=Math.min(5,Math.max(1,heat+1));angry=true;timeSinceSeen=0;lastSeen={x:P.x,z:P.z};evaded=false;copRushT=30;msg(`🚨 You rode off without paying! The ${R.n}'s alarm is ringing — the police are coming faster`,2.6);tone(1200,.3,'square',.06);tone(900,.3,'square',.06,.3);bigWord('🚨 ALARM!',r.x,3,r.z,.9);stat('stolenRides');}
  else msg(`🚫 You rode off without paying!`,1.6);
  const wasGold=r.gold;r.paid=pay===true&&!wasGold&&!rentPass;r.gold=false;r.t=1e9;r.g.visible=false;startRide(r.kind,false,null);footRide.rental=r;if(RIDES[r.kind].batt)footRide.batt=r.batt;if(wasGold)setTimeout(goldRentals,20000);}
addEventListener('keydown',e=>{if(e.repeat)return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;const k=normKey(e);
  if(rentMenu){if(k==='1'||k==='2'||k==='3'){takeRental(k==='1'?true:k==='3'?'pass':false);}else if(k==='escape')closeRent();else return;e.preventDefault();e.stopImmediatePropagation();return;}
  if(k==='e'&&net&&net.live&&net.foot>0&&!footRide){const r=nearRental();if(r){openRent(r);e.preventDefault();e.stopImmediatePropagation();}}},true);
function openBikeMenu(d){bikeMenu=d;const el=$('bikeMenu');save.rides=save.rides||{};
  $('bmList').innerHTML=d.slots.map((s,i)=>{const R=RIDES[s.kind],have=s.t<=0;return `<div class="bmRow"><b>${R.ic} ${R.n}</b>${R.batt?' <small>battery</small>':''}${have?`<button data-a="steal" data-i="${i}">🚨 Steal<small>free · alarm! · ${i+1}</small></button><button data-a="buy" data-i="${i}" ${save.cash<R.price?'disabled':''}>💵 Buy $${R.price}<small>yours to keep · ${i+5}</small></button>`:'<small>taken — back soon</small>'}</div>`;}).join('');
  [...el.querySelectorAll('button[data-a]')].forEach(b=>b.onclick=()=>takeRide(+b.dataset.i,b.dataset.a==='buy'));el.classList.add('on');}
function closeBikeMenu(){bikeMenu=null;$('bikeMenu').classList.remove('on');}
function takeRide(i,buy){const d=bikeMenu;if(!d)return;if(!onFoot&&!(net&&net.foot>0)){closeBikeMenu();return;}const s=d.slots[i];if(!s||s.t>0)return;const R=RIDES[s.kind],P=player;
  if(buy){if(save.cash<R.price)return;save.cash-=R.price;save.rides=save.rides||{};save.rides[s.kind]=true;persist();msg(`💵 You bought the ${R.n} — it's yours! Leave it and it waits for you at any 🔧 garage`,2.6);jingle([0,4,7,12],'triangle',.09);}
  else if(!net){heat=Math.min(5,Math.max(1,heat+1));angry=true;timeSinceSeen=0;lastSeen={x:P.x,z:P.z};evaded=false;copRushT=30;msg(`🚨 Stolen ${R.n}! The alarm is ringing — the police are coming faster`,2.6);tone(1200,.3,'square',.06);tone(900,.3,'square',.06,.3);bigWord('🚨 ALARM!',d.x,3,d.z,.9);stat('stolenRides');}
  s.t=60;s.m.visible=false;closeBikeMenu();startRide(s.kind,buy,s);}
function startRide(kind,owned,slot){const P=player;if(footRide)dismountRide();footRide={kind,t:RIDES[kind].perm?1e9:RIDES[kind].t,g:rideMesh(kind),from:null,slot,owned,batt:1,boost:0};P.mesh.add(footRide.g);footRide.g.position.set(0,0,0);footRide.g.rotation.y=0;
  P.spec=FOOT_SPEC();bigWord(RIDES[kind].batt?'ZZZIP!':'WHEE!',P.x,3,P.z,.8);tone(660,.12,'triangle',.06);if(RIDES[kind].perm)tip('rides','On wheels!','Police on foot can\'t catch you now (police cars still can). Enter (or 🚗/🚪) hops off. E-scooter: J boosts. Batteries refill when you stop.');}
function mountOwned(){save.rides=save.rides||{};const k=[...RIDE_ORDER].reverse().find(r=>save.rides[r]);if(k){startRide(k,true,null);msg(`${RIDES[k].ic} Your own ${RIDES[k].n} — off you go!`,1.8);}}
function rideTick(dt){if(!footRide)return;const R=RIDES[footRide.kind],P=player,sp=Math.hypot(P.vx,P.vz);
  if(R.batt){if(sp>3)footRide.batt=Math.max(0,footRide.batt-dt*(footRide.boost>0?.12:.035));else footRide.batt=Math.min(1,footRide.batt+dt*.15);}
  if(footRide.boost>0)footRide.boost-=dt;P.spec.max=FOOT_SPEC().max;
  const w=footRide.g;if(w&&(footRide.kind==='bike'||footRide.kind==='ebike'))for(const c of w.children)if(c.geometry&&c.geometry.type==='TorusGeometry')c.rotation.x+=sp*dt*3;}
function footHop(){const P=player;if(footRide&&footRide.kind==='escooter'&&footRide.batt>.15){footRide.boost=2;footRide.batt-=.12;bigWord('BOOST!',P.x,3,P.z,.7);tone(900,.2,'sawtooth',.05);return;}if(!onFoot||hidingIn||!P.onGround)return;if(footRide&&footRide.kind==='skate')bigWord('OLLIE!',P.x,2.6,P.z,.6);P.onGround=false;P.vy=footRide&&footRide.kind==='pogo'?10:7.5;tone(600,.08,'sine',.05);burst(P.x,.2,P.z,6,0xd9cbb5,2,2,8,.4);}
function footFun(dt){const P=player;shotsUpdate(dt);
  for(const c of parkedCars){if(c.t>0){c.t-=dt;if(c.t<=0){c.mesh.visible=true;}}c.lbl.visible=onFoot&&c.mesh.visible&&Math.hypot(c.x-P.x,c.z-P.z)<45;}
  for(const r of rideSpots)if(r.t>0){r.t-=dt;if(r.t<=0)r.g.visible=true;}
  for(const r of rentals){if(r.t>0&&r.t<1e8)r.t-=dt;r.tag.visible=onFoot&&(r.gold||Math.hypot(r.x-P.x,r.z-P.z)<30);if(r.gold&&r.g.visible)r.tag.position.y=1.9+Math.sin(performance.now()/330)*.15;}
  for(const q of rentParks)q.g.visible=onFoot;
  for(const d of docks)for(const sl of d.slots)if(sl.t>0){sl.t-=dt;if(sl.t<=0)sl.m.visible=true;}
  if(copRushT>0){copRushT-=dt;spawnT-=dt;}rideTick(dt);
  if(diveCd>0)diveCd-=dt;
  if(!onFoot){if(exitReq&&state==='play'){const sp=Math.hypot(P.vx,P.vz);if(sp<3){exitReq=false;goOnFoot('🚪 You hop out of the car');}}return;}
  if(footGrace>0)footGrace-=dt;
  if(towT>0){towT-=dt;if(towT<=0)endFoot('here','🛻 The tow truck patched your car up right here — back on the road!');}
  // bouncy run: bob and dust puffs; a dive roll on Space
  const sp=Math.hypot(P.vx,P.vz);if(P.mesh&&!hidingIn){if(sp>4&&P.onGround&&Math.random()<sp*.02)burst(P.x-Math.sin(P.h)*.6,.15,P.z-Math.cos(P.h)*.6,1,0xd9cbb5,1.2,1.5,4,.5);
    if(diveT>0){diveT-=dt;P.mesh.rotation.x=(1-diveT/.45)*Math.PI*2;}else if(P.mesh.rotation.x)P.mesh.rotation.x=0;}
  if(held('drift')&&diveCd<=0&&P.onGround&&!hidingIn&&!footRide){diveT=.45;diveCd=1.2;const f=11;P.vx=Math.sin(P.h)*f;P.vz=Math.cos(P.h)*f;tone(400,.15,'triangle',.05);
    if(footCops.some(c=>Math.hypot(c.x-P.x,c.z-P.z)<3)){bonus(8,'🤸 DODGE');footBust=0;}}
  if(footRide){if(!RIDES[footRide.kind].perm)footRide.t-=dt;if(footRide.kind==='pogo'&&P.onGround&&sp>1){P.onGround=false;P.vy=6.5;}if(footRide.t<=0){msg(`${RIDES[footRide.kind].ic} The ${RIDES[footRide.kind].n} ride is over`,1.4);dismountRide();}}}
// ================= 2026-12-08 quality round (Barbara: "make the games all better") =================
let sessDone=false;
// first-time tips: each shows once, ever
function tip(id,title,sub){save.tips=save.tips||{};if(save.tips[id])return;save.tips[id]=1;persist();setTimeout(()=>toast('💡',title,sub,7500),400);}
// 📸 photo mode: the game stops, the HUD hides, drag to look around, scroll / pinch to zoom, save a picture
const photo={a:0,e:.45,r:14,drag:null};
function openPhoto(){if(state!=='play'||net)return;state='photo';document.body.classList.add('photo');photo.a=player.h+Math.PI;photo.e=.45;photo.r=14;$('photoBar').style.display='flex';}
function closePhoto(){if(state!=='photo')return;state='play';document.body.classList.remove('photo');$('photoBar').style.display='none';camInit=false;}
function photoCam(){const P=player,ce=Math.cos(photo.e);let r=photo.r,x,y,z;
  for(let k=0;k<14;k++){x=P.x+Math.sin(photo.a)*r*ce;y=P.y+1+Math.sin(photo.e)*r;z=P.z+Math.cos(photo.a)*r*ce;const b=insideSolid(x,z);if(!b||y>b.h+.6)break;r*=.82;}   // never inside a building
  camera.position.set(x,y,z);camera.lookAt(P.x,P.y+1,P.z);
  chev.visible=false;beam.visible=false;if(chevLbl)chevLbl.visible=false;goalArrow.visible=false;for(const c of cops)if(c.tag)c.tag.g.visible=false;   // clean pictures
  if(camera.fov!==55){camera.fov=55;camera.updateProjectionMatrix();}}
function savePhoto(){if(district)drawDistrict(player);else renderer.render(scene,camera);try{const a=document.createElement('a');a.href=renderer.domElement.toDataURL('image/png');a.download='siren-run.png';document.body.appendChild(a);a.click();a.remove();msg('📸 Picture saved',1.4);}catch(e){msg('📸 Could not save the picture here',1.6);}}
{const c=renderer.domElement;
 c.addEventListener('pointerdown',e=>{if(state==='photo'){photo.drag={x:e.clientX,y:e.clientY,a:photo.a,e:photo.e};}});
 addEventListener('pointermove',e=>{if(state==='photo'&&photo.drag){photo.a=photo.drag.a-(e.clientX-photo.drag.x)*.008;photo.e=clamp(photo.drag.e+(e.clientY-photo.drag.y)*.006,.05,1.45);}});
 addEventListener('pointerup',()=>{photo.drag=null;});
 c.addEventListener('wheel',e=>{if(state==='photo'){photo.r=clamp(photo.r*(e.deltaY>0?1.1:.9),5,60);e.preventDefault();}},{passive:false});}
addEventListener('keydown',e=>{if(e.repeat||net)return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;const k=normKey(e);
  if(k==='f'&&!actionFor('f')){if(state==='photo')closePhoto();else openPhoto();}else if(k==='escape'&&state==='photo')closePhoto();
  else if(state==='photo'){if(k==='arrowleft')photo.a+=.15;else if(k==='arrowright')photo.a-=.15;else if(k==='arrowup')photo.e=clamp(photo.e+.08,.05,1.45);else if(k==='arrowdown')photo.e=clamp(photo.e-.08,.05,1.45);}});
$('photoBtn').onclick=()=>{audioInit();openPhoto();};$('photoSave').onclick=savePhoto;$('photoBack').onclick=closePhoto;
// phones: keep the top buttons under whichever card is showing top-left
function phoneLayout(){if(innerWidth>600){$('btnsTop').style.top='';return;}const el=net&&net.live?$('netBox'):$('topL');const r=el.getBoundingClientRect();if(r.height>0)$('btnsTop').style.top=Math.round(r.bottom+6)+'px';}
// ================= 2026-12-06: the online chase's ideas in the normal game (Barbara: "add this to the normal mode") =================
// Smarter police: what one car sees they all know; one tails, the others cut you off at the next crossing, take the parallel
// streets or box you in (1 unit does tricks at 1★, 2 at 2★, 3 at 3★, all at 4–5★); they search your last known spot spreading
// out, ping the radar at 3★+, steer round walls and each other, and talk on the radio. Same speeds as before.
// Fun: 🎁 power-up boxes (spike strip, oil slick, smoke, EMP, speed boost — E or the 🎁 button), combo points, a BUSTED! replay
// and a run summary with funny titles on the busted card.
let soloRoleT=0,lastSeenV={x:0,z:0},callT=0,radioShow=0,radarT=20,soloItem=null,soloBoost=0,comboN=1,comboT=-99,soloRep=null;
const soloBuf=[];let soloBufT=0;
function newRun(){return{t:0,delivered:0,earned:0,escapes:0,near:0,drift:0,air:0,wrecked:0,items:0,maxStars:0,bonus:0};}
let runS=newRun();
function callout(t){if(callT>0)return;callT=3;const el=$('netRadio');el.textContent=t;el.style.display='block';radioShow=5;tone(1800,.04,'square',.02);tone(1500,.04,'square',.02,.06);}
function soloRoles(st,disg){const P=player,fresh=!disg&&timeSinceSeen<.8&&((job&&job.picked)||angry);if(st<=1){for(const c of cops)if(c.sees&&c.role!=='tail')c.role='tail';}
  const list=cops.filter(c=>!c.parked&&!(c.spin>0)&&!(c.stall>0)&&!(c.fallen>0)&&c.mode==='chase'&&c.ctype!=='k9'&&!hooked);
  for(const c of list){c.prevRole=c.role;c.role='tail';}
  if(!fresh||!list.length)return;
  list.sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z));
  const fancy=st<=1?1:st===2?2:st===3?3:9,sp=Math.hypot(P.vx,P.vz);let used=0,said=false;
  list.forEach((c,i)=>{if(i===0||used>=fancy)return;const d=Math.hypot(c.x-P.x,c.z-P.z);
    if(st>=2&&sp<6&&d<40&&list.filter(o=>o.role==='box').length<2){c.role='box';c.slot=i-1;used++;if(c.prevRole!=='box'&&!said){said=true;callout(`📻 Unit ${c.unit}: boxing them in!`);}return;}
    const want=i===1?'cut':i===2?(st>=2?'flank':'cut'):i===3?'flank':'cut';
    if(want==='cut'){const n=aheadNode(P.x,P.z,P.vx,P.vz,50,170);if(n!=null&&Math.hypot(GN[n].x-c.x,GN[n].z-c.z)<Math.hypot(GN[n].x-P.x,GN[n].z-P.z)*1.6){c.role='cut';used++;
      if(c.prevRole!=='cut'&&!said){said=true;callout(`📻 Unit ${c.unit}: cutting them off at ${crossName(GN[n].x,GN[n].z)}.`);}c.cutN=n;}return;}
    const n=aheadNode(P.x,P.z,P.vx,P.vz,90,220),sn=n!=null?sideNode(n,P.vx,P.vz,i%2?1:-1):null;
    if(sn!=null){c.role='flank';c.cutN=sn;used++;if(c.prevRole!=='flank'&&!said){said=true;callout(`📻 Unit ${c.unit}: taking the parallel street.`);}}});
  if(!said&&clock-(soloRoles.said||0)>10&&sp>6){soloRoles.said=clock;callout(`📻 Dispatch: suspect heading ${dirWord(P.vx,P.vz)} on ${roadAt(P.x,P.z,P.vx,P.vz)}.`);}}
function soloCopGoal(c,d,ram){const P=player;
  if(c.role==='box'){const fx=Math.sin(P.h),fz=Math.cos(P.h),off=[[0,7],[6,0],[-6,0],[0,-7]][(c.slot||0)%4];return routeTo(c,P.x+fx*off[1]+fz*off[0],P.z+fz*off[1]-fx*off[0],true);}
  if((c.role==='cut'||c.role==='flank')&&c.cutN!=null){const q=GN[c.cutN],dq=Math.hypot(q.x-c.x,q.z-c.z),toward=((q.x-P.x)*P.vx+(q.z-P.z)*P.vz)>0,dp=Math.hypot(q.x-P.x,q.z-P.z);
    if(toward&&dp>10){if(dq<8){c.hold=true;return[P.x,P.z];}return routeTo(c,q.x,q.z,dq<40);}}
  const lead=ram?0:(d<25?.5:.32);return routeTo(c,P.x+P.vx*lead,P.z+P.vz*lead,true);}
// low stars search like before (just the spot they last saw you); more stars = they guess where you went and spread out wider
function soloSearch(c,dt){const st=Math.max(1,Math.ceil(heat-.001)),steps=st<=1?0:st===2?2:5,proj=st<=1?0:st===2?1.2:2.5;
  if(st<=1){const t=routeTo(c,lastSeen.x,lastSeen.z,false);if(Math.hypot(lastSeen.x-c.x,lastSeen.z-c.z)<14)c.mode='wander';return t;}   // 1★: exactly as before
  if(!c.sp||c.spT<=0||Math.hypot(c.sp[0]-c.x,c.sp[1]-c.z)<14||c.spAt!==lastSeen){c.spN=c.spAt===lastSeen?(c.spN||0)+1:0;c.spAt=lastSeen;
    if(c.spN>steps){c.mode='wander';c.spN=0;return wander(c);}
    const a=(c.unit||1)*2.1+c.spN*1.3,rr=c.spN===0?6:28+c.spN*18;c.sp=[lastSeen.x+lastSeenV.x*proj+Math.sin(a)*rr,lastSeen.z+lastSeenV.z*proj+Math.cos(a)*rr];c.spT=10;}
  c.spT-=dt;return routeTo(c,c.sp[0],c.sp[1],false);}
function copAvoid(c,inp,list){const sp=Math.hypot(c.vx,c.vz);
  if(sp>6&&!(c.rev>0)){const L=7+sp*.35;for(const s of [-1,1]){const a=c.h+s*.35,b=insideSolid(c.x+Math.sin(a)*L,c.z+Math.cos(a)*L);if(b&&b.h>1.5)inp.steer=clamp(inp.steer+s*.9,-1,1);}
    const fx=Math.sin(c.h),fz=Math.cos(c.h);for(const o of list){if(o===c||o.parked)continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d>7||dx*fx+dz*fz<0)continue;const lat=dx*fz-dz*fx;inp.steer=clamp(inp.steer+(lat>0?1:-1)*.6*(1-d/7),-1,1);}}
  if(sp<2&&c.onGround&&c.stuck>.75&&!(c.rev>0)){c.rev=.9;c.stuck=0;}
  return inp;}
function soloRadar(dt,st,disg,chasing){if(callT>0)callT-=dt;if(!chasing||st<3||disg||timeSinceSeen<6){radarT=Math.max(radarT,8);return;}radarT-=dt;if(radarT>0)return;radarT=45;const P=player;
  if(coverAt(P.x,P.z)||!cops.some(c=>!c.parked&&Math.hypot(c.x-P.x,c.z-P.z)<240))return;
  lastSeen={x:P.x+rnd(-20,20),z:P.z+rnd(-20,20)};lastSeenV={x:0,z:0};for(const c of cops)if(!c.parked){c.mode='search';c.spN=0;}
  callout(`📻 Dispatch: radar ping — suspect somewhere near ${crossName(P.x,P.z)}!`);msg('📡 Police radar ping! They know roughly where you are — hide under cover',2.2);}
// 🎁 power-up boxes on the roads
const SOLO_ITEMS=['spike','oil','smoke','emp','boost'],boxes=[];
function soloBoxes(dt){if(!boxes.length){for(let k=0;k<9;k++){const b={g:netItemMesh(),x:0,z:0,t:0};placePickup(b);boxes.push(b);}}
  const P=player;for(const b of boxes){if(b.t>0){b.t-=dt;if(b.t<=0)placePickup(b);continue;}b.g.position.y=1.6+Math.sin(clock*2.5+b.x)*.3;b.g.children[0].rotation.set(clock*.7,clock*1.3,0);
    if(!soloItem&&P.y<2.4&&Math.hypot(P.x-b.x,P.z-b.z)<3.8){soloItem=SOLO_ITEMS[Math.floor(Math.random()*SOLO_ITEMS.length)];b.g.visible=false;b.t=20+Math.random()*10;
      const I=ITEM_INFO[soloItem];msg(`🎁 ${I[0]} ${I[1]}! Press E (or the 🎁 button) to use it`,2.2);tone(880,.12,'triangle',.08);tone(1320,.14,'triangle',.07,.1);burst(b.x,1.5,b.z,20,[0xb38bff,0xffffff],5,4,10,.6);}}}
function soloUse(){if(net||state!=='play'||!soloItem||paintBusy>0)return;const k=soloItem;soloItem=null;runS.items++;stat('powerups');
  if(k==='boost'){soloBoost=4;player.nitro=player.spec.nitroCap;pop('🚀 SPEED BOOST');tone(520,.3,'sawtooth',.05);tone(1040,.3,'sawtooth',.04,.1);}else gadgetFx(k);}
// the busted replay: where you and the police were over the last few seconds
function soloRecord(dt){soloBufT-=dt;if(soloBufT>0)return;soloBufT=1/15;const P=player;
  soloBuf.push({t:clock,me:[P.x,P.z,P.y,P.h],cars:cops.map(c=>[c,c.x,c.z,c.y,c.h])});while(soloBuf.length&&clock-soloBuf[0].t>4.5)soloBuf.shift();}
function soloHud(dt){const nb=$('netBar');nb.style.display=state==='play'||soloRep?'flex':'none';$('olUse').textContent=soloItem?ITEM_INFO[soloItem][0]:'🎁';$('olUse').disabled=!soloItem;
  if(radioShow>0){radioShow-=dt;if(radioShow<=0)$('netRadio').style.display='none';}
  if(!soloRep)return;const R=soloRep,nowMs=performance.now();R.k+=Math.min(.1,(nowMs-(R.lastMs||nowMs))/1000)||0;R.lastMs=nowMs;
  if(R.k>=R.dur){soloRep=null;$('netBig').style.display='none';$('busted').classList.add('on');camInit=false;return;}
  const F=R.frames,t1=F[F.length-1].t,t=t1-3+R.k*(3/R.dur);let i=0;while(i<F.length-2&&F[i+1].t<t)i++;const a=F[i],b=F[i+1]||a,k=clamp((t-a.t)/Math.max(1e-3,b.t-a.t),0,1);
  const L=(A,B)=>[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+wrap(B[3]-A[3])*k];
  const me=L(a.me,b.me);player.mesh.position.set(me[0],me[2],me[1]);player.mesh.rotation.set(0,me[3],0);
  for(const q of a.cars){const c=q[0];if(!c.mesh.parent)continue;const qb=b.cars.find(o=>o[0]===c)||q;const r=L(q.slice(1),qb.slice(1));c.mesh.position.set(r[0],r[2],r[1]);c.mesh.rotation.set(0,r[3],0);}
  R.ang+=dt*.6;camera.position.set(me[0]+Math.cos(R.ang)*15,me[2]+6,me[1]+Math.sin(R.ang)*15);camera.lookAt(me[0],me[2]+1,me[1]);}
function runSummary(){const R=runS,T=[];const add=(v,ic,t,sub)=>{if(v>0)T.push({v,ic,t,sub});};
  add(R.delivered*3,'🦹','Getaway Pro',R.delivered+' bandit'+(R.delivered>1?'s':'')+' delivered');
  add(R.escapes*2,'😎','Slippery Eel',R.escapes+' escape'+(R.escapes>1?'s':''));
  add(R.near,'💨',"Hair's Breadth",R.near+' near miss'+(R.near>1?'es':''));
  add(R.drift,'🌀','Drift Wizard',R.drift+' big drift'+(R.drift>1?'s':''));
  add(R.air*1.5,'🛫','Frequent Flyer',R.air+' big jump'+(R.air>1?'s':''));
  add(R.wrecked*1.5,'💥','Bumper Car Champ',R.wrecked+' police car'+(R.wrecked>1?'s':'')+' wrecked');
  add(R.items*1.5,'🧰','Gadget Gremlin',R.items+' power-up'+(R.items>1?'s':''));
  add(R.maxStars>=4?R.maxStars:0,'⭐','Most Wanted',R.maxStars+' stars');
  add(R.t>180?R.t/60:0,'⏱️','Marathon Runner',Math.floor(R.t/60)+' minutes on the road');
  T.sort((a,b)=>b.v-a.v);if(!T.length)T.push({ic:'🍩',t:'Donut Break',sub:'quiet run — next time!'});
  const m=Math.floor(R.t/60),s=String(Math.floor(R.t%60)).padStart(2,'0');
  return `<div class="olAwards">${T.slice(0,3).map(a=>`<div><b>${a.ic}</b><span>${a.t}</span><small>${a.sub}</small></div>`).join('')}</div><p class="keys">⏱ ${m}:${s} on the run · 💰 $${(R.earned+R.bonus).toLocaleString()} earned · ⭐ ${R.maxStars} max</p>`;}
addEventListener('keydown',e=>{if(net||e.repeat||state!=='play')return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;if(normKey(e)==='e'&&!actionFor('e')){if(!doInteract())soloUse();}});
// ================= 2026-12-06: ONLINE CHASE — cops and robbers with friends (Barbara: "add multiplayer") =================
// Rooms live on hardywu.com (/api/siren/...). About 10 times a second we post our car and get everyone back; the server
// decides busts, jail, cash bags, power-up boxes, the clock and the winner. The host's browser drives the computer cars.
// Round 2 (Barbara: "make police smarter and multiplayer more fun", for the online chase): computer police share what they
// see, cut you off at the next crossing, take the parallel street, box you in, search your last known spot and talk on the
// radio; power-ups, jail + jailbreak, a heist vault, four modes, combo points, awards, rematch with sides swapped, emotes,
// car colours, a 3-2-1 countdown with a camera fly-in and a BUSTED! replay.
let net=null;
const NET_TICK=.1,COP_SPEC={max:41,acc:26,grip:9,turn:2.8,mass:1.3,r:2.2,hp:180,armour:.8,nitroCap:4,nitroRegen:.3},BOT_COP={max:37,acc:24,grip:9,turn:2.8},BOT_ROB={max:36,acc:23,grip:8.6,turn:2.7};
const NET_MODES={classic:['🚓 Classic','Last 3 minutes. Busted robbers go to jail — a free robber drives through the jail to break them out.'],
  heist:['🏦 Heist','Robbers carry cash bags to the getaway vault. Fill it before time runs out. Jail + jailbreaks.'],
  infection:['🧟 Infection','Every busted robber turns into police. Can anyone last 3 minutes?'],
  last:['🏁 Last robber standing','Busted robbers stay in jail — no jailbreaks. The last free robber wins big.']};
const ITEM_INFO={spike:['📌','Spike strip'],oil:['🛢️','Oil slick'],smoke:['💨','Smoke screen'],emp:['⚡','EMP blast'],boost:['🚀','Speed boost'],roadblock:['🚧','Roadblock'],radar:['📡','Radar ping']};
const EMOTES=['😂','😎','👋','📯'];
const NS_N=['Oak','Pine','Maple','Cedar','Birch','Elm','Willow','Ash','Cherry','Poplar','Hazel','Juniper','Spruce'],EW_N=['Harbor','Market','Station','Mill','Bridge','Park','River','King','Queen','Garden','Canal','Hill','Ocean'];
function roadAt(x,z,vx,vz){if(Math.abs(vz)>=Math.abs(vx)){const i=Math.round(x/BL);if(i>=0&&i<=N&&Math.abs(x-i*BL)<14&&z>-20&&z<WORLD+20)return NS_N[i]+' Street';}
  else{const j=Math.round(z/BL);if(j>=0&&j<=N&&Math.abs(z-j*BL)<14&&x>-20&&x<WORLD+20)return EW_N[j]+' Avenue';}
  return x<-20||x>WORLD+20||z<-20||z>WORLD+20?'the outer loop':'the back streets';}
const dirWord=(vx,vz)=>Math.abs(vz)>=Math.abs(vx)?(vz<0?'north':'south'):(vx>0?'east':'west');
const crossName=(x,z)=>district?district.name+' junction '+(gNearest(x,z)+1):NS_N[clamp(Math.round(x/BL),0,N)]+' and '+EW_N[clamp(Math.round(z/BL),0,N)];
function netApi(path,body){return fetch('/api/siren/'+path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(body||{})})
  .then(async r=>{const j=await r.json().catch(()=>({error:'Lost the connection.'}));if(!r.ok)throw new Error(j.error||'Something went wrong.');return j;});}
const netNow=()=>Date.now()/1000+(net?net.off:0);
const netStartIn=()=>net&&net.beganAt?net.beganAt-netNow():0;
const netCountIn=()=>net&&net.goAt?net.goAt-netNow():0;
// 2026-12-25 (Barbara: the hardywu.com username "should be their name for multiplayer"): signed in = that username, no typing
let SR_UNAME='';try{fetch('/api/me',{credentials:'include'}).then(r=>r.ok?r.json():{}).then(j=>{SR_UNAME=String((j&&j.username)||'').slice(0,16);const w=$('olWho');if(w&&SR_UNAME)w.innerHTML='Others see you as <b>'+esc(SR_UNAME)+'</b> — your hardywu.com username. To change it, click your name at the top of hardywu.com.';}).catch(()=>{});}catch(e){}
function netName(){if(SR_UNAME)return SR_UNAME;let n='';try{n=localStorage.getItem('sirenrun.name')||'';}catch(e){}return n;}
function netPaint(){let i=-1;try{i=+(localStorage.getItem('sirenrun.olpaint')??-1);}catch(e){}return PAINTS[i]?i:-1;}
function netLook(){const i=netPaint(),c=i>=0?PAINTS[i]:carCols(save.sel);return{car:save.sel,cz:c.cozy,sp:c.space,name:SR_UNAME||($('olName')&&$('olName').value.trim())||netName()};}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function netEnter(j){net={code:j.code,id:j.player,token:j.token,view:null,live:false,me:null,cars:new Map(),round:0,team:null,siren:true,evN:0,fresh:false,busy:false,off:0,first:true,
    cashM:[],itemM:[],hz:new Map(),hit:new Set(),stall:0,slow:0,oil:0,boost:0,useReq:false,emote:null,botUse:[],radioQ:[],radioT:0,known:{},roleT:0,buf:[],bufT:0,replay:null,emo:[],big:null,inJail:false};
  try{sessionStorage.setItem('sirenrun.room',JSON.stringify({code:j.code,player:j.player,token:j.token}));}catch(e){}
  if(j.view)netApply(j.view);netLoop();}
function netLoop(){const my=net;if(!my)return;
  const go=()=>{if(net!==my)return;const body={player:my.id,token:my.token};
    if(my.live&&state==='play'){const P=player;body.s=[P.x,P.z,P.y,P.h,P.vx,P.vz,P.steer||0,(P.nitroOn?1:0)|(my.siren&&my.team==='cop'?2:0)|(my.foot>0?4:0)|(my.carHid?8:0)|(my.foot>0&&footRide?16*(1+['skate','pogo','cart','horse','scooter','bike','escooter','ebike'].indexOf(footRide.kind)):0)];
      if(my.useReq){body.use=1;my.useReq=false;}
      if(my.isHost){body.bots={};for(const c of my.cars.values())if(c.bot&&c.sim)body.bots[c.id]=[c.x,c.z,c.y,c.h,c.vx,c.vz,c.steer||0,c.team==='cop'?2:0];
        if(my.botUse.length){body.bot_use=my.botUse;my.botUse=[];}
        if(my.radioQ.length&&performance.now()-my.radioT>2700){body.radio=my.radioQ.shift();my.radioT=performance.now();}}}
    if(my.emote){body.emote=my.emote;my.emote=null;}if(my.abil){body.abil=my.abil;my.abil=null;}
    const t0=performance.now();
    netApi(my.code+'/tick',body).then(j=>{if(net!==my)return;my.fail=0;my.rtt=performance.now()-t0;netApply(j.view);})
      .catch(e=>{if(net!==my)return;my.fail=(my.fail||0)+1;if(/gone|isn't yours|Join the room/.test(e.message)){netQuit('🚪 '+e.message);return;}if(my.fail===5)msg('📶 Connection trouble — trying again…',2);})
      .finally(()=>{if(net===my)setTimeout(go,my.live?NET_TICK*1000:700);});};
  go();}
function netApply(v){const my=net;if(!my)return;my.view=v;my.isHost=v.host;
  const off=v.now-Date.now()/1000-(my.rtt||0)/2000;my.off=my.first?off:my.off*.9+off*.1;my.first=false;
  my.beganAt=v.status==='play'&&v.start_in>0?v.now+v.start_in:0;my.goAt=v.status==='play'&&v.count_in>0?v.now+v.count_in:0;my.endsAt=v.status==='play'?v.now+v.ends_in:0;
  const me=v.players.find(p=>p.id===v.you);my.me=me;if(!me)return;
  if(v.status==='play'&&v.round!==my.round&&me.team)netRoundStart(v);
  for(const e of v.events){if(e.n<=my.evN)continue;my.evN=e.n;if(my.fresh)netEvent(e);}my.fresh=true;
  if(my.live&&v.status!=='play')netRoundOver(v);
  else if(my.live&&me.team!==my.team)netBuildMe(me.team);
  if(my.live){netSyncCars(v);netSyncWorld(v);netJailCheck();}else netPanel();}
function netEvent(e){const my=net,mine=e.who===my.id;
  if(e.k==='bust'){if(mine){msg('🚔 BUSTED!',2);jingle([7,4,0,-5],'square',.08,.18);shake=.5;netStartReplay(e);}
    else if(e.by===my.id){netBig('🚔 BUSTED!',1.6);jingle([0,4,7,12],'triangle',.1,.07);pop(e.t);}else{pop(e.t);tone(330,.15,'square',.05);}}
  else if(e.k==='cash'||e.k==='bank'){if(mine){msg(e.t.replace(my.me.name,'You'),1.8);jingle(e.k==='bank'?[0,4,7,12,16]:[0,7,12],'triangle',.1);}else pop(e.t);}
  else if(e.k==='free'){if((e.freed||[]).includes(my.id)){msg('🗝️ JAILBREAK! You\'re free — get out of here!',2.6);jingle([0,4,7,12,16,19],'triangle',.1,.07);}else if(mine){netBig('🗝️ JAILBREAK!',1.6);jingle([0,4,7,12],'triangle',.1);}else msg(e.t,2.4);}
  else if(e.k==='item'){if(mine){const I=ITEM_INFO[e.item]||['🎁',''];msg(`🎁 ${I[0]} ${I[1]}! Press E or 1 (or the 🎁 button) to use it`,2.4);tone(880,.12,'triangle',.08);tone(1320,.14,'triangle',.07,.1);}}
  else if(e.k==='use'||e.k==='emp'){if(e.item==='boost'&&mine){my.boost=4;player.nitro=player.spec.nitroCap;}
    if(e.k==='emp'){burst(e.x,1.5,e.z,90,[0x6bd5ff,0xffffff,0x9b7bff],18,4,0,.7);tone(140,.5,'sawtooth',.06);
      if(e.team!==my.team&&Math.hypot(player.x-e.x,player.z-e.z)<35&&!mine){my.stall=2.5;msg('⚡ EMP! Your engine cut out!',1.8);}
      if(my.isHost)for(const c of my.cars.values())if(c.sim&&c.team!==e.team&&Math.hypot(c.x-e.x,c.z-e.z)<35)c.stallT=2.5;}
    if(e.item==='radar'&&my.team==='robber')msg('📡 Police radar ping — they can see you on the map!',2);
    if(!mine)pop(e.t);else if(e.k==='use'||e.k==='emp')pop(e.t.replace(my.me.name,'You'));}
  else if(e.k==='emote')netEmote(e.who,e.t);
  else if(e.k==='bounce'){bounceBlast(e.x,e.z,false);const P=player,dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz);
    if(e.team!==my.team&&d<BOUNCE_R&&d>.1){P.vx+=dx/d*30;P.vz+=dz/d*30;bigWord('BOING!',P.x,P.y+4,P.z,1);my.stall=Math.max(my.stall,1.2);msg('💥 BOING! Bounced away by a bumper car!',1.6);}
    if(my.isHost)for(const c of my.cars.values())if(c.sim&&c.team!==e.team){const ex=c.x-e.x,ez=c.z-e.z,dd=Math.hypot(ex,ez);if(dd<BOUNCE_R&&dd>.1){c.vx+=ex/dd*34;c.vz+=ez/dd*34;c.spin=Math.max(c.spin||0,2.6);}}
    if(!mine)pop(e.t);}
  else if(e.k==='scoop'){const c=e.target===my.id?player:my.cars.get(e.target);if(c)burst(c.x,2.5,c.z,40,[0xffffff,0xa07ad8,0xffd35a],7,5,6,.7);
    if(e.target===my.id&&e.to){Object.assign(player,{x:e.to[0],z:e.to[1],vx:0,vz:0,y:heightAt(e.to[0],e.to[1])});my.stall=5;camInit=false;msg('🥅 Scooped up by a giant net and dropped at the donut shop! 🍩 Back on duty in 5 s',3);}
    else if(my.isHost&&c&&c.sim&&e.to){Object.assign(c,{x:e.to[0],z:e.to[1],vx:0,vz:0,wpN:null});c.stallT=6;}
    msg(e.t,2.4);}
  else if(e.k==='radio'){const el=$('netRadio');el.textContent=e.t;el.style.display='block';my.radioShow=5;tone(1800,.04,'square',.02);tone(1500,.04,'square',.02,.06);}
  else if(e.k==='end'||e.k==='start')msg(e.t,3);else pop(e.t);}
function netBig(t,secs){const el=$('netBig');el.textContent=t;el.style.display='block';net.big=secs;}
function netClearSolo(){endRace();removeRival();unhook();clearRings();clearGadgets();if(job&&job.boards)for(const p of job.boards)removeProp(p);
  job=null;heat=0;angry=false;bustT=0;hideMarker.visible=false;pickMarker.visible=false;clearChase();for(const m of crooks)m.visible=false;if(heistTruck)heistTruck.visible=false;
  while(cops.length)removeCop(cops[0]);for(const p of pickups)p.g.visible=false;updateJobHud();}
function netCopSpec(v){let mx=BOT_ROB.max,ac=BOT_ROB.acc;for(const p of v.players)if(p.team==='robber'&&!p.bot){const C=CARS[p.car]||CARS.bubble;mx=Math.max(mx,C.max,40);ac=Math.max(ac,C.acc,25);}
  return{max:mx*1.08,acc:ac*1.08,grip:9,turn:2.8};}
function netRoundStart(v){const my=net,me=my.me;my.round=v.round;my.live=true;my.stall=my.slow=my.oil=my.boost=0;my.siren=true;my.copSpec=netCopSpec(v);my.known={};my.hit.clear();my.inJail=false;my.replay=null;my.buf=[];my.flyGo=false;
  netClearSolo();mountCity(v.city??0);for(const c of my.cars.values())netRemoveCar(c);my.cars.clear();netClearWorld();
  my.team=null;netBuildMe(me.team);
  const sp=me.spawn||[GARAGE.x,GARAGE.z];Object.assign(player,{x:sp[0],z:sp[1],y:heightAt(sp[0],sp[1]),vy:0,vx:0,vz:0,h:Math.atan2(WORLD/2-sp[0],WORLD/2-sp[1]),health:player.spec.hp,nitro:player.spec.nitroCap});camInit=false;
  for(const id of ['title','garage','busted','prog','online','hint'])$(id).classList.remove('on');
  document.body.classList.add('online');state='play';audioInit();
  netBuildWorld(v);netSyncCars(v);
  const M=NET_MODES[v.mode]||NET_MODES.classic;
  msg((me.team==='cop'?'🚓 You are POLICE! Stay next to a robber for 2 seconds to bust them.':'🦹 You are a ROBBER! '+(v.mode==='heist'?'Carry 💰 bags to the 🏦 vault.':'Grab 💰 cash and don\'t get caught.'))+' · '+M[0]+' · '+district.name,4.5);}
function netRoundOver(v){const my=net;my.live=false;state='title';$('bust').style.display='none';$('netBig').style.display='none';$('netRadio').style.display='none';my.replay=null;
  netClearWorld();for(const c of my.cars.values())c.mesh.visible=false;
  const won=my.me&&((v.winner==='cops')===(my.me.team==='cop'));jingle(won?[0,4,7,12,16,19,24]:[7,4,0,-5],won?'triangle':'square',.1,.08);netPanel();}
function netBuildMe(team){const my=net;if(!team||my.team===team)return;my.team=team;
  const keep=save.paint[save.sel],pi=netPaint();if(pi>=0)save.paint[save.sel]=pi;buildPlayer(true);if(keep==null)delete save.paint[save.sel];else save.paint[save.sel]=keep;
  const P=player;
  if(team==='cop'){scene.remove(P.mesh);P.mesh=makeCar('sedan',0xffffff,0x9aa8ff,{police:true});P.spec=Object.assign({},COP_SPEC,my.copSpec?{max:my.copSpec.max,acc:my.copSpec.acc}:{});P.mass=COP_SPEC.mass;P.r=COP_SPEC.r;}
  else P.spec=Object.assign({},P.spec,{max:Math.max(P.spec.max,40),acc:Math.max(P.spec.acc,25)});
  P.health=P.spec.hp;P.nitro=P.spec.nitroCap;}
function netTag(name,team,bot){const c=document.createElement('canvas');c.width=320;c.height=64;const x=c.getContext('2d'),cop=team==='cop';
  x.fillStyle=cop?'#1d3a8add':'#9a4a12dd';x.fillRect(0,0,320,64);x.strokeStyle=cop?'#8fb8ff':'#ffc07a';x.lineWidth=5;x.strokeRect(3,3,314,58);
  x.fillStyle='#fff';x.font='900 30px Trebuchet MS, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((cop?'👮 ':'🦹 ')+name+(bot?' 🤖':''),160,34);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(8,1.6,1);s.renderOrder=1000;s.position.y=3.9;return s;}
function textSprite(t,w,h,px){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.font=`900 ${px}px Trebuchet MS, sans-serif`;x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=8;x.strokeStyle='#1a1a2a';x.strokeText(t,w/2,h/2+2);x.fillStyle='#fff';x.fillText(t,w/2,h/2+2);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.renderOrder=1001;return s;}
function netCarFor(p){const my=net;let c=my.cars.get(p.id);const look=p.team==='cop'?'cop':p.bot?'bot':p.car+'|'+p.cz+'|'+p.sp;
  if(c&&c.look===look&&c.pname===p.name)return c;const old=c;let mesh;
  if(p.team==='cop')mesh=makeCar('sedan',0xffffff,0x9aa8ff,{police:true});
  else if(p.bot){const k=RACER_KINDS[p.id%RACER_KINDS.length];mesh=makeCar(k[0],k[1],k[2]);}
  else{const C=CARS[p.car]||CARS.bubble;mesh=makeCar(C.kind,p.cz||C.cozy,p.sp||C.space);}
  mesh.add(netTag(p.name,p.team,p.bot));
  c=newVehicle({type:'net',id:p.id,bot:p.bot,mass:p.team==='cop'?1.3:1.1,r:2.2,mesh,look,pname:p.name,snaps:[]});
  if(old){Object.assign(c,{x:old.x,z:old.z,y:old.y,h:old.h,vx:old.vx,vz:old.vz,snaps:old.snaps,sim:old.sim,lastSt:old.lastSt,placed:old.placed});netRemoveCar(old);}
  else if(p.s){Object.assign(c,{x:p.s[0],z:p.s[1],y:p.s[2],h:p.s[3],placed:true});}
  else if(p.spawn){c.x=p.spawn[0];c.z=p.spawn[1];c.y=heightAt(c.x,c.z);c.h=Math.atan2(WORLD/2-c.x,WORLD/2-c.z);}
  my.cars.set(p.id,c);others.push(c);return c;}
function netRemoveCar(c){scene.remove(c.mesh);if(c.footMesh)scene.remove(c.footMesh);const i=others.indexOf(c);if(i>=0)others.splice(i,1);}
function netSyncCars(v){const my=net,seen=new Set();
  for(const p of v.players){if(p.id===v.you||!p.team)continue;seen.add(p.id);const c=netCarFor(p);
    Object.assign(c,{team:p.team,busted:p.busted,jailed:p.jailed,bust:p.bust,online:p.online,item:p.item,carry:p.carry,safe:p.safe});c.mesh.visible=p.online&&!c.hid&&!(c.footMesh&&c.footMesh.visible);
    if(my.isHost&&p.bot){if(!c.sim){c.sim=true;c.wpN=null;c.snaps.length=0;}if(!p.item)c.itemAsk=false;continue;}
    c.sim=false;if(p.s&&p.st&&!(p.st<=c.lastSt)){c.lastSt=p.st;c.snaps.push({t:p.st,s:p.s});if(c.snaps.length>12)c.snaps.shift();if(!c.placed){c.x=p.s[0];c.z=p.s[1];c.h=p.s[3];c.placed=true;}}}
  for(const [id,c] of my.cars)if(!seen.has(id)){netRemoveCar(c);my.cars.delete(id);}}
function netInterp(c,tR){const S=c.snaps;if(!S.length)return;let a=null,b=null;
  for(let i=S.length-1;i>=0;i--)if(S[i].t<=tR){a=S[i];b=S[i+1]||null;break;}
  let A,x,z,y,h,vx,vz;
  if(!a){A=S[0].s;[x,z,y,h,vx,vz]=A;}
  else if(b){const k=(tR-a.t)/Math.max(1e-3,b.t-a.t),B=b.s;A=a.s;x=A[0]+(B[0]-A[0])*k;z=A[1]+(B[1]-A[1])*k;y=A[2]+(B[2]-A[2])*k;h=A[3]+wrap(B[3]-A[3])*k;vx=A[4]+(B[4]-A[4])*k;vz=A[5]+(B[5]-A[5])*k;A=B;}
  else{A=a.s;const e=Math.min(.35,tR-a.t);x=A[0]+A[4]*e;z=A[1]+A[5]*e;y=A[2];h=A[3];vx=A[4];vz=A[5];}
  Object.assign(c,{x,z,y,h,vx,vz,steer:A[6],flags:A[7],nitroOn:!!(A[7]&1),onGround:true});c.vf=vx*Math.sin(h)+vz*Math.cos(h);}
// ---- the world pieces of a round: cash bags, ? boxes, jail, vault, hazards ----
function netCashMesh(col){const g=new THREE.Group(),b=new THREE.Mesh(PUG.bag,PUM.cash);b.scale.set(1.6,1.45,1.6);g.add(b);
  const k=new THREE.Mesh(PUG.coin,goldMat);k.rotation.x=Math.PI/2;k.position.set(0,0,1.18);k.scale.setScalar(1.7);g.add(k);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,46,12,1,true),new THREE.MeshBasicMaterial({color:col||0xffd23a,transparent:true,opacity:.22,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));beam.position.y=23;g.add(beam);
  g.visible=false;scene.add(g);return g;}
let BOX_MAT=null;
function netItemMesh(){if(!BOX_MAT){const t=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#7a3cff';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=10;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#fff';g.font='900 90px Trebuchet MS';g.textAlign='center';g.textBaseline='middle';g.fillText('?',w/2,h/2+6);});
    t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;BOX_MAT=new THREE.MeshStandardMaterial({map:t,emissive:0x5a2acf,emissiveIntensity:.5});}
  const g=new THREE.Group(),b=new THREE.Mesh(boxG(1.8,1.8,1.8),BOX_MAT);g.add(b);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,30,10,1,true),new THREE.MeshBasicMaterial({color:0xb38bff,transparent:true,opacity:.2,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));beam.position.y=15;g.add(beam);
  g.visible=false;scene.add(g);return g;}
function netZone(x,z,col,label){const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(11,.45,8,48),new THREE.MeshBasicMaterial({color:col,toneMapped:false}));ring.rotation.x=Math.PI/2;ring.position.y=.3;g.add(ring);
  const fill=new THREE.Mesh(new THREE.CircleGeometry(11,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18,depthWrite:false,toneMapped:false}));fill.rotation.x=-Math.PI/2;fill.position.y=.08;g.add(fill);
  const s=textSprite(label,512,128,64);s.scale.set(16,4,1);s.position.y=12;g.add(s);g.position.set(x,heightAt(x,z),z);scene.add(g);return g;}
function netBuildWorld(v){const my=net;while(my.cashM.length<5)my.cashM.push(netCashMesh());while(my.itemM.length<6)my.itemM.push(netItemMesh());
  if(v.jail){my.jailM=netZone(v.jail[0],v.jail[1],0xff4a5a,'🔒 JAIL');const bars=new THREE.Group();for(let k=0;k<12;k++){const a=k/12*Math.PI*2,m=new THREE.Mesh(cylG(.18,4,6),darkMat);m.position.set(Math.cos(a)*11,2,Math.sin(a)*11);bars.add(m);}my.jailM.add(bars);
    if(v.mode==='infection')my.jailM.visible=false;}
  if(v.vault)my.vaultM=netZone(v.vault[0],v.vault[1],0x3fdc7a,'🏦 VAULT');}
function netClearWorld(){const my=net;if(!my)return;for(const g of [...my.cashM,...my.itemM])g.visible=false;if(my.jailM){scene.remove(my.jailM);my.jailM=null;}if(my.vaultM){scene.remove(my.vaultM);my.vaultM=null;}
  for(const H of my.hz.values())netDropHz(H);my.hz.clear();for(const e of my.emo)e.s.parent&&e.s.parent.remove(e.s);my.emo=[];}
function netHzMesh(h){const g=new THREE.Group(),objs=[];
  if(h.k==='oil'&&(h.skin==='ketchup'||h.skin==='mustard')){const m=new THREE.Mesh(new THREE.CircleGeometry(3.2,20),h.skin==='mustard'?mustardMat:ketchupMat);m.rotation.x=-Math.PI/2;m.position.y=.06;g.add(m);}
  else if(h.k==='smoke'&&h.skin==='bubbles'){for(let k=0;k<14;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(rnd(.8,2.2),12,10),new THREE.MeshStandardMaterial({color:[0xffffff,0xbfe8ff,0xffc8f0][k%3],transparent:true,opacity:.5,roughness:.1,depthWrite:false}));m.position.set(rnd(-6,6),rnd(1,6),rnd(-6,6));g.add(m);}}
  else if(h.k==='spike'){const bar=new THREE.Mesh(boxG(9,.18,.9),darkMat);bar.position.y=.1;g.add(bar);for(let k=-4;k<=4;k++){const c=new THREE.Mesh(PROP_GEO.cone,propMats.cone);c.scale.set(.35,.4,.35);c.position.set(k,.25,0);g.add(c);}}
  else if(h.k==='oil'){const m=new THREE.Mesh(new THREE.CircleGeometry(4.5,24),new THREE.MeshStandardMaterial({color:0x111118,roughness:.05,metalness:.6,transparent:true,opacity:.92,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.06;g.add(m);}
  else if(h.k==='smoke'){for(let k=0;k<9;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(rnd(3,5),10,8),new THREE.MeshBasicMaterial({color:0xcfcfd8,transparent:true,opacity:.55,depthWrite:false}));m.position.set(rnd(-6,6),rnd(1,5),rnd(-6,6));g.add(m);}}
  else if(h.k==='roadblock'){for(const sx of [-3.2,3.2]){const c=newVehicle({type:'net',x:0,z:0,h:0,mass:40,r:2.4,mesh:makeCar('sedan',0xffffff,0x9aa8ff,{police:true}),parkedBlock:true});objs.push({c,ox:sx});others.push(c);}
    for(const sx of [-7,0,7]){const b=new THREE.Mesh(PROP_GEO.barrier||boxG(3,1.2,.4),propMats.barrier||propMats.box);b.position.set(sx,.6,1.5);g.add(b);}}
  g.position.set(h.x,heightAt(h.x,h.z),h.z);g.rotation.y=h.h;scene.add(g);
  for(const o of objs){const fx=Math.sin(h.h),fz=Math.cos(h.h);Object.assign(o.c,{x:h.x+fz*o.ox,z:h.z-fx*o.ox,h:h.h+Math.PI/2,y:0,vx:0,vz:0});}
  return{h,g,objs,t:0};}
function netDropHz(H){scene.remove(H.g);for(const o of H.objs){scene.remove(o.c.mesh);const i=others.indexOf(o.c);if(i>=0)others.splice(i,1);}}
function netSyncWorld(v){const my=net,live=new Set();
  for(const h of v.hazards){live.add(h.n);if(!my.hz.has(h.n))my.hz.set(h.n,netHzMesh(h));}
  for(const [n,H] of my.hz)if(!live.has(n)){netDropHz(H);my.hz.delete(n);}}
function netJailCheck(){const my=net,me=my.me,v=my.view;if(!me||!v.jail)return;
  if(me.jailed&&!my.inJail){my.inJail=true;const a=(my.id%6)/6*Math.PI*2;my.jailSpot=[v.jail[0]+Math.cos(a)*5,v.jail[1]+Math.sin(a)*5];
    setTimeout(()=>{if(net===my&&my.inJail){Object.assign(player,{x:my.jailSpot[0],z:my.jailSpot[1],vx:0,vz:0});camInit=false;
      msg(v.mode==='last'?'🔒 In jail for the rest of the round — cheer on the others!':'🔒 You\'re in jail! A free robber can break you out by driving through it.',3.5);}},my.replay?3800:200);}
  else if(!me.jailed&&my.inJail){my.inJail=false;}}
// ---- the replay buffer: where every car was over the last few seconds ----
function netRecord(dt){const my=net;if(my.replay)return;my.bufT-=dt;if(my.bufT>0)return;my.bufT=1/15;
  const f={t:netNow(),me:[player.x,player.z,player.y,player.h],cars:{}};for(const c of my.cars.values())f.cars[c.id]=[c.x,c.z,c.y,c.h];my.buf.push(f);while(my.buf.length&&f.t-my.buf[0].t>4.5)my.buf.shift();}
function netStartReplay(e){const my=net;if(my.buf.length<10)return;my.replay={frames:my.buf.slice(),k:0,dur:3.6,by:e.by,ang:Math.random()*6};my.stall=Math.max(my.stall,3.8);netBig('📼 BUSTED! — replay',3.6);}
function netReplayFrame(dt){const my=net,R=my.replay;R.k+=dt;if(R.k>=R.dur){my.replay=null;camInit=false;return;}
  const F=R.frames,t1=F[F.length-1].t,t=t1-3+R.k*(3/R.dur);let i=0;while(i<F.length-2&&F[i+1].t<t)i++;const a=F[i],b=F[i+1]||a,k=clamp((t-a.t)/Math.max(1e-3,b.t-a.t),0,1);
  const L=(A,B)=>[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+wrap(B[3]-A[3])*k];
  const put=(m,q)=>{m.position.set(q[0],q[2],q[1]);m.rotation.set(0,q[3],0);};
  const meQ=L(a.me,b.me);put(player.mesh,meQ);for(const c of my.cars.values()){const A=a.cars[c.id],B=b.cars[c.id]||A;if(A)put(c.mesh,L(A,B));}
  R.ang+=dt*.6;camera.position.set(meQ[0]+Math.cos(R.ang)*15,meQ[2]+6,meQ[1]+Math.sin(R.ang)*15);camera.lookAt(meQ[0],meQ[2]+1,meQ[1]);}
// ---- smarter computer cars (host only) ----
function aheadNode(x,z,vx,vz,dmin,dmax){const sp=Math.hypot(vx,vz);if(sp<4)return null;const fx=vx/sp,fz=vz/sp;let best=null,bs=-1e9;dmin=Math.max(dmin,sp*1.2);
  for(let k=0;k<GN.length;k++){const dx=GN[k].x-x,dz=GN[k].z-z,al=dx*fx+dz*fz;if(al<dmin||al>dmax)continue;const lat=Math.abs(-dx*fz+dz*fx);if(lat>14)continue;const sc=-al*.2-lat;if(sc>bs){bs=sc;best=k;}}return best;}
function sideNode(n,vx,vz,side){const sp=Math.hypot(vx,vz)||1,fx=vx/sp,fz=vz/sp;let best=null,bs=-1e9;
  for(const e of GN[n].nb){const q=GN[e.n],dx=q.x-GN[n].x,dz=q.z-GN[n].z,l=Math.hypot(dx,dz)||1,lat=(dx*fz-dz*fx)/l*side,al=Math.abs(dx*fx+dz*fz)/l;const sc=lat-al;if(sc>bs){bs=sc;best=e.n;}}return best;}
function netDrive(c,tx,tz,dt,urgent){const inp=aiDrive(c,tx,tz,dt,urgent),sp=Math.hypot(c.vx,c.vz);
  if(sp>6&&!(c.rev>0)){const L=7+sp*.35;for(const s of [-1,1]){const a=c.h+s*.35,b=insideSolid(c.x+Math.sin(a)*L,c.z+Math.cos(a)*L);if(b&&b.h>1.5)inp.steer=clamp(inp.steer+s*.9,-1,1);}
    const fx=Math.sin(c.h),fz=Math.cos(c.h);for(const o of net.cars.values()){if(o===c||!o.sim)continue;const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz);if(d>7||dx*fx+dz*fz<0)continue;const lat=dx*fz-dz*fx;inp.steer=clamp(inp.steer+(lat>0?1:-1)*.6*(1-d/7),-1,1);}}
  if(sp<2&&c.onGround&&c.stuck>.75&&!(c.rev>0)){c.rev=.9;c.stuck=0;}
  return inp;}
function netSay(t){const q=net.radioQ;if(q.includes(t))return;q.push(t);if(q.length>3)q.shift();}
function netKnow(dt){const my=net,v=my.view,now=clock,radar=v.radar>0;
  const copEyes=[];if(my.team==='cop')copEyes.push(player);for(const c of my.cars.values())if(c.team==='cop'&&c.online!==false)copEyes.push(c);
  const smokes=v.hazards.filter(h=>h.k==='smoke');
  const robs=[];if(my.team==='robber'&&!my.inJail)robs.push({id:my.id,x:player.x,z:player.z,vx:player.vx,vz:player.vz,name:my.me.name,hid:!!my.carHid});
  for(const c of my.cars.values())if(c.team==='robber'&&!c.jailed&&c.online!==false)robs.push({id:c.id,x:c.x,z:c.z,vx:c.vx,vz:c.vz,name:c.pname,hid:!!((c.flags||0)&8)});
  for(const R of robs){const hidden=smokes.some(h=>Math.hypot(h.x-R.x,h.z-R.z)<12);let seer=null;
    if(!hidden)for(const e of copEyes){const d=Math.hypot(e.x-R.x,e.z-R.z);if(d<(R.hid?12:170)&&los(e.x,e.z,R.x,R.z)){seer=e;break;}}
    const K=my.known[R.id];
    if(seer||radar){if(K&&now-K.t>4&&seer&&seer.pname)netSay(`📻 ${seer.pname}: eyes on ${R.name} — heading ${dirWord(R.vx,R.vz)} on ${roadAt(R.x,R.z,R.vx,R.vz)}!`);
      my.known[R.id]={x:R.x,z:R.z,vx:R.vx,vz:R.vz,t:now,name:R.name,said:K?K.said:0,lost:false};}
    else if(K&&!K.lost&&now-K.t>2.5){K.lost=true;const u=[...my.cars.values()].find(c=>c.sim&&c.team==='cop');if(u)netSay(`📻 ${u.pname}: lost ${K.name} near ${crossName(K.x,K.z)} — spreading out.`);}}
  for(const id in my.known)if(!robs.some(R=>String(R.id)===id))delete my.known[id];}
function netRoles(){const my=net,v=my.view,now=clock,cops=[...my.cars.values()].filter(c=>c.sim&&c.team==='cop'&&c.online!==false);
  const fresh=Object.entries(my.known).filter(([,K])=>now-K.t<.8);
  const jailed=v.players.some(p=>p.jailed)&&v.mode!=='last'&&v.mode!=='infection';
  for(const c of cops){c.prevRole=c.role;c.role=null;c.tgt=null;}
  let pool=[...cops];
  if(jailed&&cops.length>=2&&v.jail){pool.sort((a,b)=>Math.hypot(b.x-v.jail[0],b.z-v.jail[1])-Math.hypot(a.x-v.jail[0],a.z-v.jail[1]));const g=pool.pop();g.role='guard';if(g.prevRole!=='guard')netSay(`📻 ${g.pname}: I'll guard the jail.`);}
  const groups={};for(const c of pool){let best=null,bd=1e9;for(const [id,K] of fresh){const d=Math.hypot(K.x-c.x,K.z-c.z);if(d<bd){bd=d;best=id;}}if(best){(groups[best]=groups[best]||[]).push(c);c.tgt=best;}}
  for(const id in groups){const K=my.known[id],g=groups[id].sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z)),sp=Math.hypot(K.vx,K.vz);
    g.forEach((c,i)=>{const d=Math.hypot(c.x-K.x,c.z-K.z);
      if(sp<8&&d<40){c.role='box';c.slot=i;if(c.prevRole!=='box'&&i===0)netSay(`📻 ${c.pname}: boxing ${K.name} in!`);return;}
      if(i===0){c.role='tail';return;}
      if(i===1){const n=aheadNode(K.x,K.z,K.vx,K.vz,50,170);if(n!=null&&Math.hypot(GN[n].x-c.x,GN[n].z-c.z)<Math.hypot(GN[n].x-K.x,GN[n].z-K.z)*1.6){c.role='cut';if(c.cutN!==n&&c.prevRole!=='cut')netSay(`📻 ${c.pname}: cutting ${K.name} off at ${crossName(GN[n].x,GN[n].z)}.`);c.cutN=n;return;}}
      if(i===2||i===3){const n=aheadNode(K.x,K.z,K.vx,K.vz,90,220);const s=n!=null?sideNode(n,K.vx,K.vz,i===2?1:-1):null;if(s!=null){c.role='flank';if(c.prevRole!=='flank')netSay(`📻 ${c.pname}: taking the parallel street.`);c.cutN=s;return;}}
      c.role='tail';});
    if(now-(K.said||0)>9&&g.length){K.said=now;netSay(`📻 Dispatch: ${K.name} ${sp>6?'heading '+dirWord(K.vx,K.vz)+' on '+roadAt(K.x,K.z,K.vx,K.vz):'stopped near '+crossName(K.x,K.z)}.`);}}
  for(const c of pool)if(!c.role){c.role='search';}}
function netCopGoal(c,dt){const my=net,v=my.view,now=clock;
  if(c.role==='guard'){const J=v.jail;let thr=null,td=1e9;for(const K of Object.values(my.known)){if(now-K.t>1.5)continue;const d=Math.hypot(K.x-J[0],K.z-J[1]);if(d<80&&d<td){td=d;thr=K;}}
    if(thr)return{tg:routeTo(c,thr.x+thr.vx*.4,thr.z+thr.vz*.4,true),urgent:true};const d=Math.hypot(c.x-J[0],c.z-J[1]);if(d<16)return{hold:true,tg:[J[0],J[1]]};return{tg:routeTo(c,J[0]+14,J[1],d<40),urgent:false};}
  const K=c.tgt?my.known[c.tgt]:null;
  if(K&&(c.role==='tail'||c.role==='box'||c.role==='cut'||c.role==='flank')){const d=Math.hypot(K.x-c.x,K.z-c.z);
    if(c.role==='box'){const h=Math.atan2(K.vx,K.vz)||0,fx=Math.sin(h),fz=Math.cos(h),off=[[0,7],[6,0],[-6,0],[0,-7]][c.slot%4];return{tg:routeTo(c,K.x+fx*off[1]+fz*off[0],K.z+fz*off[1]-fx*off[0],true),urgent:true};}
    if((c.role==='cut'||c.role==='flank')&&c.cutN!=null){const q=GN[c.cutN],dq=Math.hypot(q.x-c.x,q.z-c.z),toward=((q.x-K.x)*K.vx+(q.z-K.z)*K.vz)>0,dp=Math.hypot(q.x-K.x,q.z-K.z);
      if(toward&&dp>10){if(dq<8)return{hold:true,tg:[K.x,K.z]};return{tg:routeTo(c,q.x,q.z,dq<40),urgent:true};}}
    const lead=d<25?.45:.3;return{tg:routeTo(c,K.x+K.vx*lead,K.z+K.vz*lead,d<45),urgent:true};}
  // search: the last place anyone saw a robber, spreading out
  let best=null,bt=-1;for(const K of Object.values(my.known))if(K.t>bt){bt=K.t;best=K;}
  if(best&&now-best.t<30){if(!c.sp||c.spT<=0||Math.hypot(c.sp[0]-c.x,c.sp[1]-c.z)<14||c.spFor!==best){c.spN=c.spFor===best?(c.spN||0)+1:0;c.spFor=best;const a=c.id*2.1+c.spN*1.3,rr=c.spN===0?8:30+c.spN*18;
      c.sp=[best.x+best.vx*2.5+Math.sin(a)*rr,best.z+best.vz*2.5+Math.cos(a)*rr];c.spT=10;}c.spT-=dt;return{tg:routeTo(c,c.sp[0],c.sp[1],false),urgent:true};}
  // nothing known: patrol between the cash bags (robbers go there)
  const cs=v.cash;if(cs.length){if(c.patrol==null||Math.hypot(cs[c.patrol%cs.length][0]-c.x,cs[c.patrol%cs.length][1]-c.z)<20)c.patrol=Math.floor(Math.random()*cs.length);const q=cs[c.patrol%cs.length];return{tg:routeTo(c,q[0],q[1],false),urgent:false};}
  return{tg:wander(c),urgent:false};}
function netRobGoal(c,dt,chasers){const my=net,v=my.view;let th=null,td=1e9;for(const k of chasers){const d=Math.hypot(k.x-c.x,k.z-c.z);if(d<td){td=d;th=k;}}
  if(th&&td<70){c.fleeT=(c.fleeT||0)-dt;
    if(c.fleeN==null||Math.hypot(GN[c.fleeN].x-c.x,GN[c.fleeN].z-c.z)<12||c.fleeT<=0){const n=gNearest(c.x,c.z);let bn=null,bs=-1e9;
      for(const e of GN[n].nb){if(e.tag==='db'&&dbBlocked)continue;const q=GN[e.n];const sc=Math.hypot(q.x-th.x,q.z-th.z)-Math.hypot(q.x-c.x,q.z-c.z)*.2+Math.random()*12;if(sc>bs){bs=sc;bn=e.n;}}
      c.fleeN=bn;c.fleeT=4;}
    c.wpN=null;return{tg:c.fleeN!=null?[GN[c.fleeN].x,GN[c.fleeN].z]:wander(c),urgent:true,th,td};}
  c.fleeN=null;
  const left=my.endsAt-netNow();
  if(v.mode==='heist'&&v.vault&&c.carry&&(c.carry>=2||left<45))return{tg:routeTo(c,v.vault[0],v.vault[1],Math.hypot(v.vault[0]-c.x,v.vault[1]-c.z)<40),urgent:true,th,td};
  if(v.jail&&v.mode!=='last'&&v.mode!=='infection'&&v.players.some(p=>p.jailed)){const d=Math.hypot(v.jail[0]-c.x,v.jail[1]-c.z);if(d<320)return{tg:routeTo(c,v.jail[0],v.jail[1],d<40),urgent:true,th,td};}
  let bq=null,bd=1e9;for(const q of v.cash){const d=Math.hypot(q[0]-c.x,q[1]-c.z);if(d<bd){bd=d;bq=q;}}
  if(!c.item)for(const q of v.items){const d=Math.hypot(q[0]-c.x,q[1]-c.z)*1.3;if(d<bd){bd=d;bq=q;}}
  return{tg:bq?routeTo(c,bq[0],bq[1],bd<40):wander(c),urgent:!!bq,th,td};}
function netBotItem(c,goal){const my=net;if(!c.item||c.itemAsk)return;let use=false;const fx=Math.sin(c.h),fz=Math.cos(c.h);
  if(c.team==='robber'){const th=goal.th,td=goal.td;if(!th)return;const behind=((th.x-c.x)*fx+(th.z-c.z)*fz)<0;
    use=c.item==='boost'?td<45:c.item==='emp'?td<22:c.item==='smoke'?td<40:(c.item==='spike'||c.item==='oil')?behind&&td<30:false;}
  else{const K=c.tgt?my.known[c.tgt]:null;
    if(c.item==='radar')use=!Object.values(my.known).some(K=>clock-K.t<6);
    else if(K){const d=Math.hypot(K.x-c.x,K.z-c.z),ahead=((K.x-c.x)*fx+(K.z-c.z)*fz)>0;use=ahead&&d<70&&d>15;}}
  if(use){c.itemAsk=true;my.botUse.push(c.id);if(c.team==='cop'&&c.item==='roadblock')netSay(`📻 ${c.pname}: roadblock going up on ${roadAt(c.x,c.z,c.vx,c.vz)}!`);}}
function netBots(dt,frozen){const my=net,v=my.view,all=[...my.cars.values()];
  netKnow(dt);my.roleT-=dt;if(my.roleT<=0){my.roleT=.7;netRoles();}
  const chasers=[];if(my.team==='cop')chasers.push(player);for(const c of all)if(c.team==='cop'&&c.online!==false)chasers.push(c);
  for(const c of all){if(!c.sim)continue;c.y=c.y||0;
    if(c.jailed&&v.jail){const a=(c.id%6)/6*Math.PI*2;Object.assign(c,{x:v.jail[0]+Math.cos(a)*5,z:v.jail[1]+Math.sin(a)*5,vx:0,vz:0,vf:0});continue;}
    if(frozen||(c.team==='cop'&&netStartIn()>0)){c.vx=c.vz=0;c.vf=0;continue;}
    let spec=c.team==='cop'?(my.copSpec||BOT_COP):BOT_ROB;
    if(c.slowT>0){c.slowT-=dt;spec=Object.assign({},spec,{max:spec.max*.55,grip:spec.grip*.7});}
    if(c.boostT>0){c.boostT-=dt;spec=Object.assign({},spec,{max:spec.max*1.3,acc:spec.acc*1.5});}
    if(c.stallT>0){c.stallT-=dt;stepCar(c,{gas:false,brake:true,steer:0},spec,dt);continue;}
    if(c.spin>0){c.spin-=dt;c.h+=dt*7*Math.min(1,c.spin);stepCar(c,{gas:false,brake:true,steer:0},spec,dt);continue;}
    const goal=c.team==='cop'?netCopGoal(c,dt):netRobGoal(c,dt,chasers);
    netBotItem(c,goal);
    const inp=goal.hold?{gas:false,brake:true,steer:clamp(-wrap(Math.atan2(goal.tg[0]-c.x,goal.tg[1]-c.z)-c.h)*2,-1,1)}:netDrive(c,goal.tg[0],goal.tg[1],dt,goal.urgent);
    stepCar(c,inp,spec,dt);crossingBlock(c);dbPush(c);c.vf=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);
    if(!district&&c.x>BAY.x0&&c.x<BAY.x1&&!BRIDGES.some(z=>Math.abs(c.z-z)<LRH+1)){const L=c.x-BAY.x0<BAY.x1-c.x;Object.assign(c,{x:L?BAY.x0-6:BAY.x1+6,vx:0,vz:0,wpN:null,fleeN:null});}
    netHzHit(c,c.team,(k,h)=>{if(k==='spike')c.slowT=5;else if(k==='oil'){if(h.skin==='mustard')c.stallT=1.6;else c.spin=1.2;}});}}
// a hazard of the other team under this car? (each hazard hits each car once)
function netHzHit(c,team,fx){const my=net;for(const H of my.hz.values()){const h=H.h;if(h.team===team||h.k==='smoke'||h.k==='roadblock')continue;const key=h.n+':'+(c===player?'me':c.id);if(my.hit.has(key))continue;
  const dx=c.x-h.x,dz=c.z-h.z,s=Math.sin(h.h),co=Math.cos(h.h),al=dx*s+dz*co,ac=dx*co-dz*s;
  const hitIt=h.k==='spike'?Math.abs(al)<1.6&&Math.abs(ac)<5:Math.hypot(dx,dz)<4.6;if(hitIt&&(c.y||0)<1.2){my.hit.add(key);fx(h.k,h);burst(c.x,.6,c.z,16,h.k==='oil'?[0x111118,0x444455]:[0xffd35a,0xff8a3a],4,3,12,.4);}}}
function netUse(){const my=net;if(!my||!my.live||!my.me||!my.me.item||my.inJail)return;my.useReq=true;tone(700,.08,'square',.05);}
function netSendEmote(e){const my=net;if(!my||!my.live)return;my.emote=e;netEmote(my.id,e);}
function netEmote(id,e){const my=net,c=id===my.id?player:my.cars.get(id);if(!c||!c.mesh)return;
  for(const o of my.emo.filter(o=>o.id===id)){o.s.parent&&o.s.parent.remove(o.s);}my.emo=my.emo.filter(o=>o.id!==id);
  const s=textSprite(e,128,128,96);s.scale.set(3.6,3.6,1);s.position.y=6.2;c.mesh.add(s);my.emo.push({id,s,t:2.6});
  if(e==='📯'){const d=Math.hypot(c.x-player.x,c.z-player.z);if(d<160){const v=.06*clamp(1-d/160,.15,1);tone(392,.22,'square',v);tone(494,.22,'square',v*.9,.25);}}else if(id!==my.id)tone(990,.06,'sine',.04);}
function netUpdate(dt){clock+=dt;const my=net,P=player,inp=playerInput();lookBack=held('look')||!!(pad&&pad.look);let s=P.spec;
  const counting=netCountIn()>0,frozen=counting||(netStartIn()>0&&my.team==='cop')||my.inJail||!!my.replay;
  if(frozen){inp.gas=false;inp.brake=true;inp.nitro=false;if(counting||my.inJail){P.vx*=.8;P.vz*=.8;}}
  if(my.inJail&&my.jailSpot&&!my.replay&&Math.hypot(P.x-my.jailSpot[0],P.z-my.jailSpot[1])>3){P.x=my.jailSpot[0];P.z=my.jailSpot[1];}
  if((rain>.05||snow>.05)&&!s.rainGrip)s=Object.assign({},s,{grip:s.grip*(1-.25*rain)*(1-.32*snow)});
  if(my.stall>0){my.stall-=dt;inp.gas=false;inp.nitro=false;}
  if(my.slow>0){my.slow-=dt;s=Object.assign({},s,{max:s.max*.6,grip:s.grip*.7,acc:s.acc*.75});inp.steer=clamp(inp.steer+Math.sin(clock*11)*.2,-1,1);}
  if(my.oil>0){my.oil-=dt;s=Object.assign({},s,{grip:s.grip*.25});inp.steer=clamp(inp.steer+Math.sin(clock*7)*.8,-1,1);}
  if(my.boost>0){my.boost-=dt;s=Object.assign({},s,{max:s.max*1.3,acc:s.acc*1.6});if(Math.random()<.5)burst(P.x-Math.sin(P.h)*2.4,.8,P.z-Math.cos(P.h)*2.4,2,[0xffb020,0xff4fd8],3,2,0,.4);}
  if(P.nitroOn)P.nitro=Math.max(0,P.nitro-dt);else P.nitro=Math.min(P.spec.nitroCap,P.nitro+P.spec.nitroRegen*dt);
  s=abilitySpec(s,inp);
  const r=stepCar(P,inp,s,dt);abilityStep(dt,P);dbPush(P);
  if(!district&&P.x>BAY.x0&&P.x<BAY.x1&&P.y<.6&&!P.spec.floats&&!BRIDGES.some(z=>Math.abs(P.z-z)<LRH+1)){burst(P.x,.5,P.z,60,[0x8fd3ff,0xffffff],8,10,14,1);crashSnd(.4);
    const L=P.x-BAY.x0<BAY.x1-P.x;Object.assign(P,{x:L?BAY.x0-6:BAY.x1+6,h:L?-Math.PI/2:Math.PI/2,vx:0,vz:0});msg('🌊 SPLASH! Use the bridges to cross the bay',2);camInit=false;}
  if(r.hit>6){P.health-=(r.hit-6)*.35*(P.spec.armour||1);P.hitT=clock;shake=Math.max(shake,clamp(r.hit/40,0,.6));crashSnd(r.hit/50);burst(r.hx,1,r.hz,Math.min(26,r.hit|0),[0xffd35a,0xff8a3a,0xffffff],5,4,14,.5);}
  if(P.health<=0){if(my.team==='robber'&&!(my.foot>0)){my.foot=15;P.health=999;scene.remove(P.mesh);P.mesh=makeBandit(save.look);P.mesh.userData.wheels=[];P.mesh.userData.wr=.4;P.spec=FOOT_SPEC();P.mass=.5;P.r=.6;P.dent=99;bigWord('KA-PUT!',P.x,P.y+4,P.z,1);burst(P.x,2,P.z,60,[0x555555,0x888888],6,6,4,1.4);msg('💥 Your car broke down! You\'re on foot for 15 seconds — run and hide!',3);}
    else{P.health=P.spec.hp*.6;my.stall=2;msg('💥 Engine stalled — 2 seconds!',1.6);}}
  if(my.team==='robber'&&!(my.foot>0)){const sp2=Math.hypot(P.vx,P.vz);let hs=null;for(const c of carSpots)if(Math.hypot(P.x-c.x,P.z-c.z)<c.r){hs=c;break;}
    if(hs&&sp2<2.2){my.hideT=(my.hideT||0)+dt;if(my.hideT>.8&&my.carHid!==hs){my.carHid=hs;msg('🙈 Hidden in '+hs.label+' — police only see you up close',2);}}else{my.hideT=0;my.carHid=null;}}else my.carHid=null;
  if(my.foot>0){rideTick(dt);if(!my.parkedCar&&!footRide)my.foot-=dt;if(Math.abs(P.vf||0)<3)P.h-=inp.steer*2.6*dt;const arms=P.mesh.userData.arms,spd=Math.hypot(P.vx,P.vz);if(arms){const k=Math.sin(clock*spd*1.8)*Math.min(1,spd/4);animateCrew(P.mesh,clock,k,0,!!footRide);}
    if(my.foot<=0){if(footRide)dismountRide();const t=my.team;my.team=null;netBuildMe(t);msg('🔧 Your crew fixed your car — drive!',2);}}
  if(my.parkedCar&&!(my.foot>0)){scene.remove(my.parkedCar.mesh);my.parkedCar=null;}else P.health=Math.min(P.spec.hp,P.health+dt*2);
  if(P.onGround&&(Math.abs(P.vl)>4.5||(inp.brake&&P.vf>12))){const fx=Math.sin(P.h),fz=Math.cos(P.h);for(const sx of [-.95,.95])skid(P.x-fx*1.4-fz*sx,P.z-fz*1.4+fx*sx,P.h,P.y);}
  netHzHit(P,my.team,(k,h)=>{if(k==='spike'){my.slow=5;msg('📌 Spikes! Flat tyres for 5 seconds',1.6);}else if(k==='oil'&&h.skin==='mustard'){my.stall=Math.max(my.stall,1.6);msg('🟡 Mustard! Stuck for a moment',1.2);}else if(k==='oil'){my.oil=1.6;msg(h.skin==='ketchup'?'🌭 Ketchup! Sliiiide…':'🛢️ Oil! Sliiiide…',1.2);}crashSnd(.25);});
  const spd=Math.hypot(P.vx,P.vz),tR=netNow()-.2;
  for(const c of my.cars.values()){if(!c.sim)netInterp(c,tR);const ft=!!((c.flags||0)&4);const rk=((c.flags||0)>>4)&15,rkind=rk?['skate','pogo','cart','horse','scooter','bike','escooter','ebike'][rk-1]:null;
    if(ft&&c.footMesh&&c.rideKind!==rkind){if(c.rideMesh){c.footMesh.remove(c.rideMesh);c.rideMesh=null;}c.rideKind=rkind;if(rkind){c.rideMesh=rideMesh(rkind);scene.remove(c.rideMesh);c.footMesh.add(c.rideMesh);}}
    if(ft){if(!c.footMesh)c.footMesh=makeBandit();c.footMesh.visible=true;c.footMesh.position.set(c.x,c.y||0,c.z);c.footMesh.rotation.y=c.h;c.mesh.visible=false;}else if(c.footMesh&&c.footMesh.visible){c.footMesh.visible=false;c.mesh.visible=c.online!==false;}
    c.hid=!!((c.flags||0)&8)&&c.team==='robber'&&my.team==='cop'&&Math.hypot(c.x-player.x,c.z-player.z)>15;if(c.hid)c.mesh.visible=false;else if(!ft&&c.online!==false)c.mesh.visible=true;}
  for(const H of my.hz.values())for(const o of H.objs){const fx=Math.sin(H.h.h),fz=Math.cos(H.h.h);Object.assign(o.c,{x:H.h.x+fz*o.ox,z:H.h.z-fx*o.ox,vx:0,vz:0,vf:0});}
  if(my.isHost)netBots(dt,counting);
  stepTraffic(dt,P,spd);
  const all=[P,...traffic,...others];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)carHit(all[i],all[j]);
  stepProps(dt);updateTrain(dt,all);updateDB(dt);netRecord(dt);funnyUpdate(dt);
  const v=my.view;if(v){my.cashM.forEach((g,i)=>{const q=v.cash[i];g.visible=!!q;if(q){g.position.set(q[0],1.4+Math.sin(clock*3+i)*.3,q[1]);g.children[0].rotation.y+=dt*2;}});
    my.itemM.forEach((g,i)=>{const q=v.items[i];g.visible=!!q;if(q){g.position.set(q[0],1.6+Math.sin(clock*2.5+i)*.3,q[1]);g.children[0].rotation.set(clock*.7,clock*1.3,0);}});}
  for(const H of my.hz.values())if(H.h.k==='smoke'){H.t+=dt;for(const m of H.g.children){m.scale.setScalar(1+H.t*.12);m.material.opacity=Math.max(0,.55*(1-H.t/7));}}
  for(const o of my.emo)o.t-=dt;for(const o of my.emo.filter(o=>o.t<=0))o.s.parent&&o.s.parent.remove(o.s);my.emo=my.emo.filter(o=>o.t>0);}
function netMap(dot,to){const my=net,v=my.view;if(!v)return;const fl=Math.floor(clock*6)%2;
  if(v.jail&&v.mode!=='infection')dot(v.jail[0],v.jail[1],'#ff4a5a',8,true,true);if(v.vault)dot(v.vault[0],v.vault[1],'#3fdc7a',9,true,true);
  for(const q of v.items)dot(q[0],q[1],'#b38bff',4.5,false,false);
  if(my.team==='robber')for(const h of carSpots)if(Math.hypot(h.x-player.x,h.z-player.z)<170){const [u,v2]=to(h.x,h.z);mctx.font='11px sans-serif';mctx.textAlign='center';mctx.textBaseline='middle';mctx.fillText('🙈',u,v2);}
  for(const q of v.cash)dot(q[0],q[1],'#ffd23a',6,true,true);
  const smokes=v.hazards.filter(h=>h.k==='smoke'&&h.team==='robber');
  for(const c of my.cars.values()){if(!c.mesh.visible||c.hid)continue;let show=true;const d=Math.hypot(c.x-player.x,c.z-player.z);
    if(c.team!==my.team){if(my.team==='cop')show=v.radar>0||(d<150&&!smokes.some(h=>Math.hypot(h.x-c.x,h.z-c.z)<12));else show=d<220;}
    if(show)dot(c.x,c.z,c.team==='cop'?(fl?'#ff2a3a':'#2a6bff'):c.jailed?'#888':'#ff9a3a',c.bot?5:7,c.team===my.team||v.radar>0,!c.bot);}}
function netSiren(){const my=net,P=player;let g=0,f=900+350*Math.sin(clock*Math.PI*.7);
  if(my.team==='cop'&&my.siren)g=.03;
  for(const c of my.cars.values())if(c.team==='cop'&&(c.flags&2||c.sim)){const d=Math.hypot(c.x-P.x,c.z-P.z);g=Math.max(g,.06*clamp(1-d/170,0,1));}
  siren.o.frequency.setTargetAtTime(f,AC.currentTime,.03);siren.g.gain.setTargetAtTime(g,AC.currentTime,.1);}
let netLastF=performance.now();
function netHud(){const now=performance.now(),dt=Math.min(.1,(now-netLastF)/1000);netLastF=now;
  const my=net,box=$('netBox'),bar=$('netBar');if(!my||!my.live||!my.view){box.style.display='none';bar.style.display='none';return;}box.style.display='block';bar.style.display='flex';
  const v=my.view,me=my.me,left=Math.max(0,my.endsAt-netNow()),hs=netStartIn(),cd=netCountIn();const t=Math.ceil(left),mm=Math.floor(t/60),ss=String(t%60).padStart(2,'0');
  const rob=v.players.filter(p=>p.team==='robber'&&!p.busted&&!p.jailed).length,M=NET_MODES[v.mode]||NET_MODES.classic;
  const rows=[...v.players].filter(p=>p.team).sort((a,b)=>b.score-a.score).slice(0,8).map(p=>`<div class="nr ${p.id===v.you?'me':''} ${p.team}">${p.team==='cop'?'👮':p.jailed?'🔒':'🦹'} <span>${esc(p.name)}${p.bot?' 🤖':''}${p.carry?' 💰'+p.carry:''}</span>${p.combo>1?`<i>x${p.combo}</i>`:''}<b>${p.score}</b></div>`).join('');
  const I=me.item?ITEM_INFO[me.item]:null;
  box.innerHTML=`<div class="nt ${my.team}">${my.team==='cop'?'🚓 POLICE':my.inJail?'🔒 IN JAIL':'🦹 ROBBER'}</div><div class="nc">${M[0]} · ⏱ ${mm}:${ss} · 🦹 ${rob} free</div>`+
    (v.mode==='heist'?`<div class="nc">🏦 Vault ${v.bank}/${v.target}${me.carry?` · you carry 💰${me.carry}`:''}</div>`:'')+
    (cd<=0&&hs>0?`<div class="nh">🚦 ${my.team==='cop'?'Wait —':'Go!'} robbers' head start ${Math.ceil(hs)}</div>`:'')+
    (me.safe>0?`<div class="nh" style="background:#3fae6acc">🛡️ Safe for ${Math.ceil(me.safe)}</div>`:'')+
    (I?`<div class="ni">🎁 ${I[0]} ${I[1]} — <kbd>E</kbd>/<kbd>1</kbd></div>`:'')+(me.combo>1?`<div class="ni">🔥 COMBO x${me.combo}</div>`:'')+(v.radar>0?`<div class="ni">📡 Radar ${Math.ceil(v.radar)}</div>`:'')+rows;
  $('olUse').textContent=I?I[0]:'🎁';$('olUse').disabled=!I;
  const b=$('bust');
  if(my.team==='robber'&&me.bust>0.02&&!my.inJail){b.style.display='block';b.textContent='🚔 Getting busted… '+Math.round(me.bust*100)+'% — get away!';}
  else if(my.team==='cop'){let best=null;for(const c of my.cars.values())if(c.team==='robber'&&c.bust>0.02&&Math.hypot(c.x-player.x,c.z-player.z)<14&&(!best||c.bust>best.bust))best=c;
    if(best){b.style.display='block';b.textContent='👮 Catching '+best.pname+'… '+Math.round(best.bust*100)+'% — stay close!';}else b.style.display='none';}
  else b.style.display='none';
  // radio line, big banner
  if(my.radioShow>0){my.radioShow-=dt;if(my.radioShow<=0)$('netRadio').style.display='none';}
  const big=$('netBig');
  if(cd>0){big.style.display='block';big.textContent=cd>2.2?'3':cd>1.1?'2':'1';my.flyGo=true;}
  else if(my.flyGo){my.flyGo=false;netBig('GO!',.9);tone(990,.3,'square',.08);}
  else if(my.big>0){my.big-=dt;if(my.big<=0)big.style.display='none';}
  else if(!my.replay)big.style.display='none';
  // camera: fly down from the sky during the countdown, or the replay
  if(my.replay)netReplayFrame(dt);
  else if(cd>0){const P=player,k=clamp(1-cd/3,0,1),e=k*k*(3-2*k),a=1.2+k*1.6;
    const hx=P.x+Math.cos(a)*160*(1-e),hy=P.y+170*(1-e),hz=P.z+Math.sin(a)*160*(1-e);
    camera.position.set(hx+(camera.position.x-hx)*e,hy+(camera.position.y-hy)*e,hz+(camera.position.z-hz)*e);camera.lookAt(P.x,P.y+1,P.z);}}
// the online menu: join, lobby and results
function openOnline(){audioInit();if(state==='ctrl')closeCtrl();$('title').classList.remove('on');$('online').classList.add('on');netPanel();}
function closeOnline(){$('online').classList.remove('on');$('title').classList.add('on');}
function netAwards(list){const A=[],has=(f,t,ic,sub)=>{const best=[...list].sort((a,b)=>f(b)-f(a))[0];if(best&&f(best)>0)A.push({ic,t,p:best,sub:sub(best)});};
  has(p=>p.score,'MVP','🏆',p=>p.score+' points');
  has(p=>p.stats.cash,'Sticky Fingers','💰',p=>p.stats.cash+' cash bag'+(p.stats.cash>1?'s':''));
  has(p=>p.stats.banked,'Vault Goblin','🏦',p=>p.stats.banked+' banked');
  has(p=>p.stats.busts,'Handcuff Hero','🚔',p=>p.stats.busts+' bust'+(p.stats.busts>1?'s':''));
  has(p=>p.stats.frees,'Key Master','🗝️',p=>p.stats.frees+' freed from jail');
  has(p=>p.stats.items,'Gadget Gremlin','🧰',p=>p.stats.items+' power-up'+(p.stats.items>1?'s':''));
  has(p=>p.last_team==='robber'?p.stats.free_time:0,'Slippery Eel','🐍',p=>Math.round(p.stats.free_time)+' s on the run');
  has(p=>p.stats.jailed,'Frequent Jailbird','🐦',p=>p.stats.jailed+' trip'+(p.stats.jailed>1?'s':'')+' to jail');
  if(list.length>=3){const low=[...list].sort((a,b)=>a.score-b.score)[0];A.push({ic:'🍩',t:'Donut Break',p:low,sub:'lowest score — snacks first'});}
  return A.slice(0,6);}
function netPanel(){const el=$('olBody');if(!el)return;const my=net;
  if(!my){if(el.dataset.v==='join')return;el.dataset.v='join';const lk=save.sel;
    el.innerHTML=`<h2>🌐 Online chase</h2><p>Cops and robbers with friends. 🦹 Robbers grab 💰 cash and 🎁 power-ups and try not to get caught. 🚓 Police stay right next to a robber for 2 seconds to bust them — then it's off to 🔒 jail, unless a friend breaks them out.</p>
    <p id="olWho">${SR_UNAME?'Others see you as <b>'+esc(SR_UNAME)+'</b> — your hardywu.com username. To change it, click your name at the top of hardywu.com.':'<label>Your name <input id="olName" class="olIn" maxlength="14" placeholder="Driver" value="'+esc(netName())+'"></label>'}</p>
    <p class="keys">Robbers drive your own car (${esc(CARS[lk].name)}). Police get a patrol car. Empty places are filled with 🤖 computer cars, so you can play on your own too.</p>
    <p><button class="big" id="olQuick">⚡ Quick play</button> <button id="olNew">➕ Private room</button></p>
    <p><input id="olCode" class="olIn" maxlength="4" placeholder="CODE" style="width:110px;text-transform:uppercase;letter-spacing:4px;text-align:center"> <button id="olJoin">Join a friend's room</button></p>
    <p id="olErr" class="olErr"></p><p><button id="olBack">← Back</button></p>`;
    const err=t=>$('olErr').textContent=t,keep=()=>{try{if($('olName'))localStorage.setItem('sirenrun.name',$('olName').value.trim());}catch(e){}};
    const go=(path,b)=>{keep();err('Connecting…');netApi(path,Object.assign(netLook(),b||{})).then(j=>{el.dataset.v='';netEnter(j);}).catch(e=>err(e.message));};
    $('olQuick').onclick=()=>go('quick');$('olNew').onclick=()=>go('create',{public:false});
    $('olJoin').onclick=()=>{const c=$('olCode').value.trim().toUpperCase();if(c.length!==4){err('Type the 4-letter room code.');return;}go('join/'+c);};
    $('olBack').onclick=closeOnline;return;}
  const v=my.view;if(!v){el.dataset.v='';el.innerHTML='<h2>🌐 Connecting…</h2>';return;}
  $('online').classList.add('on');$('title').classList.remove('on');
  const me=v.players.find(p=>p.id===v.you)||{};const humans=v.players.filter(p=>!p.bot);const pi=netPaint();
  const sig=JSON.stringify([v.status,v.round,v.winner,v.host,v.mode,pi,v.players.map(p=>[p.id,p.name,p.pick,p.online,p.team,p.score,p.host,p.cz])]);if(el.dataset.v===sig)return;el.dataset.v=sig;
  const tick=(t,ic)=>`<button data-t="${t}" class="${me.pick===t?'on':''}">${ic}</button>`;
  const M=NET_MODES[v.mode]||NET_MODES.classic;
  const modes=v.host?`<div class="olModes">${Object.entries(NET_MODES).map(([k,m])=>`<button data-m="${k}" class="${v.mode===k?'on':''}">${m[0]}</button>`).join('')}</div>`:'';
  const hex=n=>'#'+(n>>>0).toString(16).padStart(6,'0').slice(-6);
  const paints=`<div class="olPaint">🎨 <button data-p="-1" class="${pi<0?'on':''}" style="background:${hex(carCols(save.sel)[THEME])}" title="Your garage colour">★</button>${PAINTS.map((p,i)=>`<button data-p="${i}" class="${pi===i?'on':''}" style="background:${hex(p[THEME])}" title="${p.n}"></button>`).join('')}</div>`;
  const pickRow=lbl=>`<p>${lbl} ${tick('robber','🦹 Robber')} ${tick('cop','🚓 Police')} ${tick('any','🎲 Either')}</p>`;
  if(v.status==='over'){const list=[...v.players].filter(p=>p.team).sort((a,b)=>b.score-a.score);const lastEv=[...v.events].reverse().find(e=>e.k==='end');
    const aw=netAwards(list);
    el.innerHTML=`<h2>${v.winner==='cops'?'👮 The police win!':'🦹 The robbers win!'}</h2>${lastEv?`<p>${esc(lastEv.t)}</p>`:''}
      <div class="olAwards">${aw.map(a=>`<div class="${a.p.id===v.you?'me':''}"><b>${a.ic}</b><span>${a.t}</span><i>${esc(a.p.name)}${a.p.bot?' 🤖':''}</i><small>${a.sub}</small></div>`).join('')}</div>
      <div class="olList">${list.map((p,i)=>`<div class="${p.id===v.you?'me':''}">${i+1}. ${p.last_team==='cop'?'👮':'🦹'} ${esc(p.name)}${p.bot?' 🤖':''} <small>${p.stats.cash?'💰'+p.stats.cash+' ':''}${p.stats.busts?'🚔'+p.stats.busts+' ':''}${p.stats.frees?'🗝️'+p.stats.frees+' ':''}${p.jailed?'(in jail)':p.busted?'(busted)':''}</small><b>${p.score}</b></div>`).join('')}</div>
      ${pickRow('Next chase as:')}${modes||`<p class="keys">Next mode: ${M[0]}</p>`}${paints}
      <p>${v.host?'<button class="big" id="olStart">▶ Play again</button> <button id="olSwap">🔁 Rematch — swap sides</button>':'Waiting for the host to start the next chase…'} <button id="olLeave">🚪 Leave</button></p><p id="olErr" class="olErr"></p>`;}
  else{const link=location.origin+location.pathname+'?room='+v.code;
    el.innerHTML=`<h2>🌐 Room <span class="olCode">${v.code}</span></h2><p class="keys">Tell friends the code, or send <a href="${link}" target="_blank">this link</a>.${v.public?' Anyone pressing Quick play can join too.':' Only people with the code can join.'}</p>
      <div class="olList">${humans.map(p=>`<div class="${p.id===v.you?'me':''}">${p.host?'⭐':'🧑'} ${esc(p.name)}${p.online?'':' (away)'} <small>${p.pick==='cop'?'🚓 wants police':p.pick==='robber'?'🦹 wants robber':'🎲 either'}</small></div>`).join('')}
      ${Array.from({length:Math.max(0,6-humans.length)},()=>'<div class="off">🤖 computer car</div>').join('')}</div>
      <p class="keys"><b>${M[0]}</b> — ${M[1]}</p>${modes}
      ${pickRow('I want to be:')}${paints}
      <p class="keys">In the chase: <kbd>E</kbd>/<kbd>1</kbd> use a 🎁 power-up · <kbd>5</kbd>–<kbd>8</kbd> 😂 😎 👋 📯 · <kbd>H</kbd> horn (police: siren)</p>
      <p>${v.host?'<button class="big" id="olStart">▶ Start the chase</button>':'Waiting for the host to start…'} <button id="olLeave">🚪 Leave</button></p><p id="olErr" class="olErr"></p>`;}
  const fail=e=>{if($('olErr'))$('olErr').textContent=e.message;};
  [...el.querySelectorAll('button[data-t]')].forEach(b=>b.onclick=()=>netApi(my.code+'/pick',Object.assign({player:my.id,token:my.token,team:b.dataset.t},netLook())).then(j=>{if(net===my)netApply(j.view);}).catch(fail));
  [...el.querySelectorAll('button[data-m]')].forEach(b=>b.onclick=()=>netApi(my.code+'/mode',{player:my.id,token:my.token,mode:b.dataset.m}).then(j=>{if(net===my)netApply(j.view);}).catch(fail));
  [...el.querySelectorAll('button[data-p]')].forEach(b=>b.onclick=()=>{try{localStorage.setItem('sirenrun.olpaint',b.dataset.p);}catch(e){}el.dataset.v='';
    netApi(my.code+'/pick',Object.assign({player:my.id,token:my.token,team:me.pick},netLook())).then(j=>{if(net===my)netApply(j.view);}).catch(fail);netPanel();});
  if(v.host&&$('olStart')){
    const select=citySelect.cloneNode(true);select.id='hostDistrict';select.value=citySelect.value;
    select.onchange=()=>citySelect.value=select.value;
    $('olStart').parentElement.before(select)
  }
  const start=swap=>{
    const city=+citySelect.value,pool=cityPool(city),jail=[0,0];
    const far=pool.filter(q=>Math.hypot(...q)>260),vault=far[Math.floor(Math.random()*far.length)];
    netApi(my.code+'/start',{player:my.id,token:my.token,city,pool,jail,vault,swap}).then(j=>{if(net===my)netApply(j.view);}).catch(fail);};
  if($('olStart'))$('olStart').onclick=()=>start(false);if($('olSwap'))$('olSwap').onclick=()=>start(true);
  $('olLeave').onclick=()=>netQuit();}
function netDoor(){const my=net,P=player;if(!my.live||my.team!=='robber'||my.inJail)return;
  if(my.foot>0&&my.parkedCar){if(Math.hypot(P.x-my.parkedCar.x,P.z-my.parkedCar.z)<5){const pc=my.parkedCar;my.parkedCar=null;my.foot=0;scene.remove(P.mesh);Object.assign(P,{x:pc.x,z:pc.z,h:pc.h});scene.remove(pc.mesh);const t=my.team;my.team=null;netBuildMe(t);msg('🚗 Back in the car!',1.2);}else msg('🚗 Walk back to your car to get in',1.4);return;}
  if(my.foot>0||Math.hypot(P.vx,P.vz)>4){if(!(my.foot>0))msg('🚪 Slow down to hop out',1);return;}
  my.parkedCar={mesh:P.mesh,x:P.x,z:P.z,h:P.h};my.foot=1;P.mesh=makeBandit(save.look);P.mesh.userData.wheels=[];P.mesh.userData.wr=.4;P.spec=FOOT_SPEC();P.mass=.5;P.r=.6;P.dent=99;P.x+=Math.cos(P.h)*2.6;P.z-=Math.sin(P.h)*2.6;msg('🚪 You hop out — Enter (or 🚗) next to your car to get back in',2);}
function netQuit(why){const my=net;if(!my)return;if(my.parkedCar){scene.remove(my.parkedCar.mesh);my.parkedCar=null;}netClearWorld();net=null;netApi(my.code+'/leave',{player:my.id,token:my.token}).catch(()=>{});try{sessionStorage.removeItem('sirenrun.room');}catch(e){}
  for(const c of my.cars.values())netRemoveCar(c);for(const g of [...my.cashM,...my.itemM])scene.remove(g);
  document.body.classList.remove('online');$('online').classList.remove('on');for(const id of ['bust','netBox','netBar','netBig','netRadio'])$(id).style.display='none';
  buildPlayer(false);for(const p of pickups)placePickup(p);bustT=0;
  state='title';$('title').classList.add('on');camInit=false;$('olBody').dataset.v='';if(why)msg(why,3);}
$('onlineBtn').onclick=openOnline;$('netLeave').onclick=()=>{if(confirm('Leave the online chase?'))netQuit();};
$('olUse').onclick=()=>{audioInit();if(net)netUse();else soloUse();};[...document.querySelectorAll('#netBar button[data-e]')].forEach(b=>b.onclick=()=>{audioInit();netSendEmote(b.dataset.e);});
addEventListener('keydown',e=>{if(!net||!net.live||e.repeat)return;if(e.target&&/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName))return;const k=normKey(e);
  if(bikeMenu){if(k>='1'&&k<='4'){takeRide(+k-1,false);return;}if(k>='5'&&k<='8'){takeRide(+k-5,true);return;}if(k==='escape'){closeBikeMenu();return;}}
  if(k==='enter'){if(footRide&&net.foot>0){dismountRide();return;}netDoor();return;}
  if(k==='e'&&net.foot>0&&!footRide){const d=docks.find(d=>Math.hypot(player.x-d.x,player.z-d.z)<3.5);if(d){openBikeMenu(d);return;}}
  if(k==='e')netUse();else if(k>='5'&&k<='8')netSendEmote(EMOTES[+k-5]);});
{let saved=null;try{saved=JSON.parse(sessionStorage.getItem('sirenrun.room')||'null');}catch(e){}
 const q=new URLSearchParams(location.search).get('room');
 if(saved&&saved.code){$('title').classList.remove('on');$('online').classList.add('on');netEnter({code:saved.code,player:saved.player,token:saved.token});}
 else if(q&&/^[A-Za-z0-9]{4}$/.test(q)){openOnline();$('olCode').value=q.toUpperCase();}}
// Campaign, solo jobs and online chases use the same graph as city exploration.
// Keep dynamic game objects in scene. Only replace the static scenery.
const citySelect=$('district');
cityDrive.names.forEach((name,i)=>citySelect.add(new Option(name,i)));
const doorTypes=Array.from({length:16},(_,id)=>entrances.find(d=>d.id===id)||{id,name:streets[id][0]});
const originalScenery=new Set(scene.children);
const keepActors=()=>[player.mesh,parts,skids,pickMarker,hideMarker,routeBeam,dropBeam,goalArrow,guide,chev,beam,heistTruck,...crooks,
 ...pickups.map(p=>p.g),...traffic.map(t=>t.mesh),...cops.map(c=>c.mesh),...RACE_STARTS.flatMap(r=>[r.flag,r.m])];
function cityPool(id){
 const {nodes}=cityDrive.layout(id);
 return nodes.map(p=>[p.x,p.z]);
}
function cityLane(t,a,b){
 t.from=a;t.to=b;t.a=[a.x/BL,a.z/BL];t.b=[b.x/BL,b.z/BL];
}
function spawnLane(t,min=30,max=490){
 const options=district.edges.filter(e=>{
  const d=Math.hypot((e.a.x+e.b.x)/2-player.x,(e.a.z+e.b.z)/2-player.z);
  return d>=min&&d<=max
 });
 const pool=options.length?options:district.edges;
 let a,b,x,z,h;
 for(let i=0;i<30;i++){
  const edge=pool[Math.floor(Math.random()*pool.length)];
  a=edge.a;b=edge.b;if(Math.random()<.5)[a,b]=[b,a];
  h=Math.atan2(b.x-a.x,b.z-a.z);
  const lane=[1,9].includes(district.id)?3:-3;
  x=(a.x+b.x)/2+Math.cos(h)*lane;z=(a.z+b.z)/2-Math.sin(h)*lane;
  if(!traffic.some(v=>v!==t&&Math.hypot(v.x-x,v.z-z)<10))break
 }
 cityLane(t,a,b);Object.assign(t,{x,z,h,kx:0,kz:0,cur:t.speed*.6,stun:0,squash:0});return true
}
function nextLane(t){
 const opts=t.to.links.filter(n=>n!==t.from);
 cityLane(t,t.to,opts[Math.floor(Math.random()*opts.length)]||t.from)
}
function roadGate(p,label,color){
 const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color});
 const bar=new THREE.BoxGeometry(.15,3,.15);
 for(const i of [-1,1]){
  const post=new THREE.Mesh(bar,m);post.position.set(i*1.5,1.5,0);g.add(post);
 }
 const top=new THREE.Mesh(bar,m);top.rotation.z=Math.PI/2;top.position.y=3;g.add(top);
 const tag=textSprite(label,512,128,52);tag.material.depthTest=true;tag.scale.set(6,1.5,1);tag.position.y=4;g.add(tag);
 if(p.id!=null){
  const museum=p.id===4&&district.id===0;
  const stone=new THREE.MeshStandardMaterial({color:museum?0xdbc69a:0x394050,roughness:.88});
  const glass=new THREE.MeshStandardMaterial({color:0x122139,metalness:.42,roughness:.24});
  const brass=new THREE.MeshStandardMaterial({color:0xd7a358,metalness:.38,roughness:.32});
  for(const mat of [stone,glass,brass])district.owned.add(mat);
  const block=(mat,x,y,z,w,h,d)=>{
   const obj=new THREE.Mesh(bar,mat);obj.position.set(x,y,z);obj.scale.set(w/.15,h/3,d/.15);
   obj.castShadow=true;obj.receiveShadow=true;g.add(obj)
  };
  block(stone,0,2.25,-1.25,museum?9:4.4,4.5,2.3);
  block(glass,0,1.48,-.05,2.9,2.95,.16);
  block(brass,0,1.5,.06,.06,3,.06);
  for(const side of [-1,1])block(brass,.18*side,1.32,.11,.06,.56,.08);
  block(glass,0,3.94,0,museum?8:4.5,1.1,.25);
  tag.position.z=.16;tag.scale.set(museum?6:4.2,1.05,1);
  if(museum){
   for(const i of [-3.85,-2.2,2.2,3.85]){
    block(stone,i,2.1,.15,.4,4.2,.6);
    for(const y of [.22,4.25])block(brass,i,y,.15,.61,.38,.8);
   }
   for(let i=0;i<4;i++)block(i===1?brass:stone,0,4.64+i*.28,0,9.6-i*1.8,.29,1.4);
   const dial=new THREE.TorusGeometry(.48,.054,8,40);district.owned.add(dial);
   const ring=new THREE.Mesh(dial,brass);ring.position.set(0,5.16,.79);g.add(ring);
   block(m,0,5.16,.82,.06,.82,.05);
  }
 }
 g.position.set(p.x,0,p.z);g.rotation.y=p.a||0;district.world.add(g);
 district.owned.add(bar);district.owned.add(m);district.owned.add(tag.material);if(tag.material.map)district.owned.add(tag.material.map);
}
function mountCity(id){
 if(district?.id===id)return;
 if(district){scene.removeFromParent();district.destroy()}
 else{
  for(const m of keepActors())originalScenery.delete(m);
  for(const m of originalScenery)scene.remove(m);
  props.length=0;
 }
 district=cityDrive.build(id);
 const {nodes,edges,world,entry,owned}=district;
 world.add(scene);
 GN.length=ramps.length=curbSpots.length=hideouts.length=entrances.length=0;
 gCache.clear();dbBlocked=false;
 for(const p of nodes)GN.push({x:p.x,z:p.z,nb:[]});
 for(const e of edges){
  glink(e.a.id,e.b.id);
  for(const side of [-1,1]){
   const sx=e.dz*side,sz=-e.dx*side;
   curbSpots.push({x:(e.a.x+e.b.x)/2+sx*4.5,z:(e.a.z+e.b.z)/2+sz*4.5,side:[sx,sz]})
  }
 }
 const land=curbSpots.filter((q,i)=>i%2===0&&!district.isWater(q.z));
 for(const d of doorTypes){
  const q=land[Math.floor((d.id+.35)*land.length/16)],s=-q.side[0],c=-q.side[1];
  const door={...d,x:q.x-3.4*s,z:q.z-3.4*c,s,c,a:Math.atan2(s,c)};
  if(d.id===4&&id===0)Object.assign(door,{x:-10,z:48,a:Math.PI/2,s:1,c:0,name:'ORBIT MUSEUM'});
  entrances.push(door);roadGate(door,door.name,0x60ffe2);
 }
 for(let i=0;i<8;i++){
  const p=nodes[Math.floor((i+.5)*nodes.length/8)];
  hideouts.push({x:p.x,z:p.z,face:0,fx:1})
 }
 for(const [i,r] of RACE_STARTS.entries()){
  const {x,z}=district.places[i+1].p;
  Object.assign(r,{x,z,px:x,pz:z,n:district.name+' • '+district.places[i+1].label});
  r.m.position.set(x,0,z);r.flag.position.set(x+3,5,z)
 }
 // Ramps sit on one side of long avenues, leaving a clear passing lane.
 const long=edges.filter(e=>e.len>90&&!district.isWater((e.a.z+e.b.z)/2));
 for(let i=0;i<6;i++){
  const e=long[Math.floor((i+.55)*long.length/6)],x=(e.a.x+e.b.x)/2+e.dz*3,z=(e.a.z+e.b.z)/2-e.dx*3;
  const rot=Math.atan2(e.dx,e.dz),len=12,wid=5,h=3.2;
  const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(len,0);shape.lineTo(len,h);shape.lineTo(0,0);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:wid,bevelEnabled:false});geo.translate(-len/2,0,-wid/2);geo.rotateY(rot-Math.PI/2);
  const m=new THREE.Mesh(geo,rampMat);m.position.set(x,.035,z);world.add(m);owned.add(geo);
  ramps.push({x,z,dx:e.dx,dz:e.dz,len,wid,h,tag:'plaza',base:0,ext:12});
 }
 garages.forEach((g,i)=>{const p=nodes[Math.floor(i*nodes.length/garages.length)];g.x=p.x;g.z=p.z+6;roadGate(g,'GARAGE',0xffba60)});
 placeCityServices(district,land);
 Object.assign(player,entry,{vx:0,vz:0,y:0,vy:0});camInit=false;
 for(const t of traffic)spawnLane(t);
 for(const p of pickups){placePickup(p);if(net)p.g.visible=false}
 for(const c of cops){const p=nodes[Math.floor(Math.random()*nodes.length)];Object.assign(c,{x:p.x,z:p.z,wpN:null,cutN:null,wp:null,street:null})}
 buildMapBase()
}
function drawDistrict(P){
 const d=district;
 d.skyDome.position.copy(camera.position);
 d.sun.position.set(P.x-57,100,P.z-68);d.sun.target.position.set(P.x,0,P.z);
 d.shadow.visible=!onFoot;d.shadow.position.set(P.x,.045,P.z);d.shadow.rotation.y=P.h;d.shadow.rotation.order='YXZ';
 renderer.render(d.world,camera)
}
function streetMap(to){
 const line=(a,b,w,color)=>{
  mctx.beginPath();mctx.moveTo(...to(a.x,a.z));mctx.lineTo(...to(b.x,b.z));mctx.lineWidth=w;mctx.strokeStyle=color;mctx.stroke()
 };
 mctx.fillStyle='#102034';mctx.fillRect(0,0,mapC.width,mapC.height);
 for(const [a,b] of district.waters)line({x:-1200,z:(a+b)/2},{x:1200,z:(a+b)/2},(b-a)*mapC.width/300,'#1e5578');
 for(const e of district.edges)line(e.a,e.b,e.w*mapC.width/300,'#516578');
 const goal=route||(!net&&jobTarget());
 if(goal&&Number.isFinite(goal.x)){
  let k=gNearest(player.x,player.z),dest=gNearest(goal.x,goal.z);
  for(let i=0;i<GN.length&&k!==dest;i++){
   const n=gNext(k,dest);if(n==null)break;
   line(GN[k],GN[n],3,'#72ffdf');k=n
  }
 }
}
function placeCityServices(d,curbs){
 // Distribute existing interactive street furniture along dry curbs.
 const taken=new Set(),slots=[];
 for(const q of curbs)for(const side of [-1,1]){
  const [sx,sz]=q.side,x=q.x+sx*3+sz*side*15,z=q.z+sz*3-sx*side*15;
  if(!d.isWater(z)&&!d.wallAt(x,z)&&!entrances.some(o=>Math.hypot(o.x-x,o.z-z)<6))
   slots.push({x,z,h:Math.atan2(-sx,-sz)})
 }
 let k=0;
 for(const o of [stall,...docks,...rentals,...parkedCars,...atms,...GOLD,...hideSpots,...rideSpots,...gags,...carSpots]){
  if(!o)continue;
  const m=o.g||o.mesh||o.m;
  if(!m||!slots.length)continue;
  const q=slots.splice(k%slots.length,1)[0];k+=17;
  o.x=q.x;o.z=q.z;o.h=q.h;
  if(o.m)o.y=1.3;
  m.position.set(o.x,o.y||0,o.z);m.rotation.y=q.h;
  if(o.lbl){o.lbl.position.set(o.x,3.4,o.z);scene.add(o.lbl)}
  scene.add(m);taken.add(o)
 }
 for(const a of [carSpots,hideSpots,gags,rideSpots])for(let i=a.length-1;i>=0;i--)if(!taken.has(a[i]))a.splice(i,1);
 for(const [i,c] of [...CAMS,...ZONES,PAINTSHOP].entries()){
  const p=d.nodes[(i*7+5)%d.nodes.length];c.x=p.x;c.z=p.z;
  if(c===PAINTSHOP)roadGate({x:p.x+6,z:p.z},'PAINT',0xff66bb);
  else if(c.flash){c.flash.position.set(p.x+4,4,p.z);scene.add(c.flash)}
  else roadGate({x:p.x+7,z:p.z},'DRIFT',0xff9933)
 }
}

// test hooks (used by the automatic tests)
window.__sr={get district(){return district},cityDrive,entrances,get indoor(){return inside;},get adBoards(){return adN;},get state(){return state;},get player(){return player;},get job(){return job;},get cops(){return cops;},get heat(){return heat;},set heat(v){heat=v;},save:()=>save,
  start(){try{localStorage.setItem('sirenrun.hint','1');}catch(e){}$('playBtn').onclick();},input:()=>playerInput(),get binds(){return binds;},get pad(){return pad;},openCtrl,closeCtrl,resetBinds,setTouchLayout,get touch(){return touch;},showHint,closeHint,teleport(x,z,h){Object.assign(player,{x,z,h:h||0,vx:0,vz:0});camInit=false;},forcePickup(){const q=curSpot();if(q){this.teleport(q.px,q.pz,0);}},
  get traffic(){return traffic;},get blocks(){return blocks;},get spikes(){return spikes;},get heli(){return heli;},get pickups(){return pickups;},get lights(){return TLIGHTS;},get evaded(){return evaded;},
  get timeSinceSeen(){return timeSinceSeen;},get paintShop(){return PAINTSHOP;},get cover(){return COVER;},get parkTrees(){return parkTrees;},get props(){return props;},
  newJob(t){forceType=t||null;job=null;newJob(t);forceType=null;},spawnCop(type,d){return spawnCopNear(d||40,(d||40)+60,type);},placeRoadblock,placeSpikes,lightState,coverAt,
  give(n){save.cash+=n;persist();},goOnFoot,endFoot,doorAction,callTow,garages,parkedCars,rideSpots,gags,docks,takeRide,openBikeMenu,rentals,openRent,takeRental,rentParks,get rail(){return rail;},get inside(){return inside;},get archive(){return archive;},get orbitDoor(){return orbit;},examine:i=>examine(i),compassPuzzle:()=>compassPuzzle(),takeCompass:()=>takeCompass(),sendRail:(o,v)=>sendRail(o,v),shots,LOOKS,useGear,outfitMove,openShop,makeBandit,get scene(){return scene;},THREE,get footCops(){return footCops;},get rentPass(){return rentPass;},get payStreak(){return payStreak;},get rentMenu(){return rentMenu;},startRide,get copRushT(){return copRushT;},get footRide(){return footRide;},get footGrace(){return footGrace;},get towT(){return towT;},get footBust(){return footBust;},set footBust(v){footBust=v;},doInteract,findInteract,useGear,gearNext,openShop,closeShop,get onFoot(){return onFoot;},get borrowed(){return borrowed;},get wreck(){return wreckCar;},get hidingIn(){return hidingIn;},hideSpots,atms,carSpots,get carHid(){return carHid;},get stall(){return stall;},footCops,get footWrenches(){return footWrenches;},set footWrenches(v){footWrenches=v;},GARAGE:()=>GARAGE,useAbility,abilityPress,abilityRelease,get abilHold(){return abilHold;},get decoy(){return decoy;},sauces,fires,words,scoopPick,get scoopOpen(){return scoopOpen;},get abilCd(){return abilCd;},set abilCd(v){abilCd=v;},get tickleT(){return tickleT;},walkers,floaters,ABIL,openPhoto,closePhoto,get photo(){return photo;},tip,get sessDone(){return sessDone;},set sessDone(v){sessDone=v;},boxes,gps,get guide(){return guide;},get chev(){return chev;},get beam(){return beam;},get crooks(){return crooks;},get soloItem(){return soloItem;},set soloItem(v){soloItem=v;},soloUse,get soloRep(){return soloRep;},get runS(){return runS;},get comboN(){return comboN;},bonus,disguised,blowDisguise,finishPaint,clock:()=>clock,crush,renderGarage,closeGarage,paintBusy:()=>paintBusy,
  set topDown(v){topDown=v;},hideNow(){timeSinceSeen=99;for(const c of [...cops])removeCop(c);},openGarage,setTheme,busted,update,
  useGadget,gcd,giveGadgets(){for(const k of GKEYS)save.gad[k]=true;persist();renderGadgetBar();},get slicks(){return slicks;},get smokes(){return smokes;},get mySpikes(){return mySpikes;},
  setDay(t){dayT=t;applyDay();},get night(){return night;},setRain(v){rain=rainWant=v;rainT=999;applyDay();},get rain(){return rain;},
  stars:GOLD,collectStar,addXP,levelOf,ach:()=>save.ach,stats:()=>save.stats,spawnK9(){k9cd=0;spawnK9();},openProg,closeProg,
  setWeather(t,v){rain=rainWant=t==='rain'?v:0;fogW=fogWant=t==='fog'?v:0;snow=snowWant=t==='snow'?v:0;rainT=999;applyDay();},get snow(){return snow;},get fog(){return fogW;},
  TRAIN,CROSS,DB,setDB(phase,ang){DB.phase=phase;DB.ang=ang;DB.t=99;updateDB(0);},get dbBlocked(){return dbBlocked;},startRace,get race(){return race;},endRace,RACE_STARTS,CAMS,ZONES,
  spawnRival(){rivalT=0;spawnRival();},get rival(){return rival;},get hooked(){return hooked;},spawnBoss,modsOf,applyModsNow(){buildPlayer(true);},get radio(){return radio;},get song(){return songEl&&{paused:songEl.paused,t:songEl.currentTime,src:songEl.src};},get muted(){return muted;},get ac(){return !!AC;},setRadio,daily:dailyNow,DAILY,checkDaily,
  stat,get snowPts(){return snowPts;},get cam(){return camera.position;},GN,gNearest,gNext,routeTo,get others(){return others;},ROOFS,heightAt,
  get net(){return net;},netQuit,netEnter,netBots,netApply,jobTarget,onBoard,stuntDone,setStuntRamp(r){job.ramp=r;job.need=r.h>=2.4?20:18;},get ramps(){return ramps;},trackJump,BAY,LOOP0,LOOP1,WORLD,get hideouts(){return hideouts;},renderGadgetBar,checkAch,setXP(v){save.xp=v;persist();}};
window.__srR=()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,chunks:chunkMeshes.length,geos:renderer.info.memory.geometries});
requestAnimationFrame(loop);
})();
