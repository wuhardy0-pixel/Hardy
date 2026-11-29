// Blockwild — Hardy's own block-building game (2026-11-29, Barbara: "make a new game like minecraft and cubeberg").
// An endless world made of blocks: hills, beaches, oceans, snowy mountains, caves, trees and ores. Dig blocks, collect them, craft,
// and build. Survival: you place only what you've collected. Creative: every block, and you can fly. The world is saved on this device.
// Everything is drawn here in code (the block pictures too) — nothing is borrowed from other games.
(()=>{"use strict";
const $=s=>document.querySelector(s);
const CS=16,CH=96,SEA=24,RD=5;   // chunk size, world height, sea level, how many chunks you see in each direction

// ---------------- the blocks ----------------
// tex: [top, side, bottom] picture numbers in the block atlas; hard: seconds to dig by hand in Survival
const BL=[
 {n:"Air"},
 {n:"Grass",tex:[0,1,2],hard:.6,drop:2},
 {n:"Dirt",tex:[2,2,2],hard:.5},
 {n:"Stone",tex:[3,3,3],hard:1.8,drop:10},
 {n:"Sand",tex:[4,4,4],hard:.5},
 {n:"Water",tex:[5,5,5],water:true},
 {n:"Log",tex:[7,6,7],hard:1.4},
 {n:"Leaves",tex:[8,8,8],hard:.25,see:true},
 {n:"Planks",tex:[9,9,9],hard:1},
 {n:"Glass",tex:[10,10,10],hard:.3,see:true},
 {n:"Cobblestone",tex:[11,11,11],hard:1.8},
 {n:"Coal ore",tex:[12,12,12],hard:2.2,drop:17},
 {n:"Iron ore",tex:[13,13,13],hard:2.6},
 {n:"Brick",tex:[14,14,14],hard:2},
 {n:"Snow",tex:[15,16,2],hard:.5,drop:2},
 {n:"Bedrock",tex:[17,17,17],hard:Infinity},
 {n:"Gold ore",tex:[18,18,18],hard:2.8},
 {n:"Coal",tex:[19,19,19],hard:.5,item:true},
 {n:"Iron block",tex:[20,20,20],hard:3},
 {n:"Gold block",tex:[21,21,21],hard:3},
 {n:"Lamp",tex:[22,22,22],hard:.6,glow:true},
 {n:"Red wool",tex:[23,23,23],hard:.7},
 {n:"Blue wool",tex:[24,24,24],hard:.7},
 {n:"Yellow wool",tex:[25,25,25],hard:.7},
 {n:"White wool",tex:[26,26,26],hard:.7},
 {n:"Bookshelf",tex:[9,27,9],hard:1.2},
 {n:"Clay",tex:[28,28,28],hard:.6},
];
const ID=Object.fromEntries(BL.map((b,i)=>[b.n.replace(/ /g,"").toUpperCase(),i]));
const solid=id=>id>0&&!BL[id].water&&!BL[id].item;
const opaque=id=>solid(id)&&!BL[id].see;

// ---------------- the pictures: 16×16 pixel tiles painted by code into one atlas ----------------
const T=16,AT=document.createElement("canvas");AT.width=AT.height=T*16;const ax=AT.getContext("2d");
function tile(i,paint){const ox=(i%16)*T,oy=Math.floor(i/16)*T;let s=i*9973+17;const r=()=>((s=(s*16807)%2147483647)/2147483647);
  const px=(x,y,c)=>{ax.fillStyle=c;ax.fillRect(ox+x,oy+y,1,1);};paint(px,r);}
const shade=(h,s,l,j,r)=>`hsl(${h},${s}%,${Math.max(0,Math.min(100,l+(r()-.5)*j))}%)`;
const fill=(h,s,l,j)=>(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)px(x,y,shade(h,s,l,j,r));};
const ore=(h,s,l)=>(px,r)=>{fill(0,0,50,14)(px,r);for(let k=0;k<5;k++){const cx=1+Math.floor(r()*13),cy=1+Math.floor(r()*13);for(let d=0;d<4;d++)px(cx+(d&1),cy+(d>>1),shade(h,s,l,12,r));}};
tile(0,fill(100,55,42,14));
tile(1,(px,r)=>{fill(28,40,36,12)(px,r);for(let x=0;x<T;x++){const d=3+Math.floor(r()*3);for(let y=0;y<d;y++)px(x,y,shade(100,55,42,14,r));}});
tile(2,fill(28,40,36,12));
tile(3,fill(0,0,50,14));
tile(4,fill(48,55,74,8));
tile(5,fill(210,70,45,8));
tile(6,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)px(x,y,shade(28,45,x%4===0?24:32,8,r));});
tile(7,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?shade(28,45,28,8,r):shade(35,50,Math.floor(d)%2?52:44,6,r));}});
tile(8,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){if(r()<.18){ax.clearRect((8%16)*T+x,y,1,1);continue;}px(x,y,shade(115,50,30,16,r));}});
tile(9,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)px(x,y,y%4===3?shade(32,45,34,4,r):shade(34,50,52,8,r));});
tile(10,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const edge=x===0||y===0||x===15||y===15;if(edge||(x===y&&x>3&&x<8))px(x,y,"rgba(220,240,255,.95)");}});
tile(11,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const c=((x>>2)+(y>>2)*3)%5;px(x,y,(x%4===0||y%4===0)?shade(0,0,30,6,r):shade(0,0,44+c*4,10,r));}});
tile(12,ore(0,0,10));tile(13,ore(25,60,70));
tile(14,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const row=y>>2,mx=(x+(row%2)*4)%8;px(x,y,(y%4===3||mx===7)?shade(0,0,75,6,r):shade(8,55,42,10,r));}});
tile(15,fill(200,20,96,4));
tile(16,(px,r)=>{fill(28,40,36,12)(px,r);for(let x=0;x<T;x++){const d=3+Math.floor(r()*3);for(let y=0;y<d;y++)px(x,y,shade(200,20,96,4,r));}});
tile(17,fill(0,0,18,16));
tile(18,ore(50,90,60));
tile(19,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const d=Math.hypot(x-7.5,y-7.5);if(d<6)px(x,y,shade(0,0,14,10,r));}});
tile(20,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)px(x,y,(x===0||y===0)?"#f2f2f2":(x===15||y===15)?"#8a8a8a":shade(0,0,80,6,r));});
tile(21,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)px(x,y,(x===0||y===0)?"#fff3a0":(x===15||y===15)?"#b08a10":shade(48,90,58,8,r));});
tile(22,(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?shade(30,40,30,6,r):shade(45,100,Math.max(55,85-d*4),6,r));}});
tile(23,fill(0,65,45,8));tile(24,fill(220,60,45,8));tile(25,fill(50,85,55,8));tile(26,fill(0,0,90,5));
tile(27,(px,r)=>{const cols=[0,210,120,45,280];for(let y=0;y<T;y++)for(let x=0;x<T;x++){if(y===0||y===15||y===7||y===8)px(x,y,shade(34,50,40,6,r));else px(x,y,shade(cols[Math.floor(x/3)%5],50,38,10,r));}});
tile(28,fill(210,10,62,6));
const tex=new THREE.CanvasTexture(AT);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;
if("colorSpace" in tex)tex.colorSpace=THREE.SRGBColorSpace;
const icon={};function iconOf(id){if(icon[id])return icon[id];const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.imageSmoothingEnabled=false;
  const t=BL[id].tex[1];if(!BL[id].item&&!BL[id].see&&!BL[id].water){g.drawImage(AT,(BL[id].tex[0]%16)*T,Math.floor(BL[id].tex[0]/16)*T,T,T,4,2,24,10);}
  g.drawImage(AT,(t%16)*T,Math.floor(t/16)*T,T,T,BL[id].item?4:4,BL[id].item?4:10,24,BL[id].item?24:20);return icon[id]=c.toDataURL();}

// ---------------- the world: seeded noise ----------------
let SEED=1;
function h2(x,z){let h=(Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(SEED,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
function h3(x,y,z){let h=(Math.imul(x,374761393)+Math.imul(y,2246822519)+Math.imul(z,668265263)+Math.imul(SEED,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
const sm=t=>t*t*(3-2*t);
function vn(x,z){const xi=Math.floor(x),zi=Math.floor(z),u=sm(x-xi),v=sm(z-zi),a=h2(xi,zi),b=h2(xi+1,zi),c=h2(xi,zi+1),d=h2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function vn3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm(x-xi),v=sm(y-yi),w=sm(z-zi);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(h3(xi,yi,zi),h3(xi+1,yi,zi),u),L(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),L(L(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),L(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w);}
function fbm(x,z,o){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=vn(x*f+i*31.7,z*f-i*17.3)*a;n+=a;a*=.5;f*=2;}return s/n;}
function heightAt(x,z){const cont=fbm(x/190,z/190,3),hills=fbm(x/48,z/48,4),m=Math.max(0,fbm(x/110+300,z/110,3)-.52)*2.4;return Math.floor(8+cont*30+hills*10+m*m*46);}
const isTree=(x,z)=>h2(x*7+3,z*13-5)<.014;

// ---------------- chunks ----------------
const CHUNKS=new Map(),EDITS={};const ck=(cx,cz)=>cx+","+cz,I=(x,y,z)=>x+z*CS+y*CS*CS;
function genChunk(cx,cz){const d=new Uint8Array(CS*CS*CH),X0=cx*CS,Z0=cz*CS;
  for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const wx=X0+x,wz=Z0+z,h=Math.min(CH-12,heightAt(wx,wz)),beach=h<=SEA+1,snow=h>60;
    for(let y=0;y<=Math.max(h,SEA);y++){let b;
      if(y===0)b=ID.BEDROCK;else if(y>h)b=ID.WATER;else if(y===h)b=beach?ID.SAND:snow?ID.SNOW:ID.GRASS;else if(y>h-4)b=beach?(y>h-3?ID.SAND:ID.CLAY):ID.DIRT;else{b=ID.STONE;
        const r=h3(wx,y,wz);if(y<52&&r<.011)b=ID.COALORE;else if(y<34&&r<.018&&r>=.011)b=ID.IRONORE;else if(y<16&&r>.997)b=ID.GOLDORE;}
      if(y>1&&y<h-2&&b!==ID.WATER){const a=vn3(wx/18,y/11,wz/18),c=vn3(wx/18+50,y/11,wz/18+50);if(Math.abs(a-.5)<.045&&Math.abs(c-.5)<.07)b=0;}   // winding caves
      d[I(x,y,z)]=b;}}
  for(let z=-2;z<CS+2;z++)for(let x=-2;x<CS+2;x++){const wx=X0+x,wz=Z0+z;if(!isTree(wx,wz))continue;const h=heightAt(wx,wz);if(h<=SEA+1||h>58||h>CH-14)continue;   // trees, also the leaves from trees next door
    const th=4+Math.floor(h2(wx,wz+99)*3);const put=(px,py,pz,b,soft)=>{px-=X0;pz-=Z0;if(px<0||pz<0||px>=CS||pz>=CS||py<1||py>=CH)return;const k=I(px,py,pz);if(soft&&d[k])return;d[k]=b;};
    for(let ly=h+th-2;ly<=h+th+1;ly++){const rr=ly>h+th-1?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&h2(wx+dx,wz+dz+ly)<.6)continue;put(wx+dx,ly,wz+dz,ID.LEAVES,true);}}
    for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.LOG);put(wx,h,wz,ID.DIRT);}
  const e=EDITS[ck(cx,cz)];if(e)for(const k in e)d[+k]=e[k];
  const c={cx,cz,d,mesh:null,water:null,dirty:true};CHUNKS.set(ck(cx,cz),c);return c;}
const chunk=(cx,cz)=>CHUNKS.get(ck(cx,cz))||genChunk(cx,cz);
function get(x,y,z){if(y<0)return ID.BEDROCK;if(y>=CH)return 0;const cx=Math.floor(x/CS),cz=Math.floor(z/CS);return chunk(cx,cz).d[I(x-cx*CS,y,z-cz*CS)];}
function set(x,y,z,b){if(y<1||y>=CH)return;const cx=Math.floor(x/CS),cz=Math.floor(z/CS),c=chunk(cx,cz),lx=x-cx*CS,lz=z-cz*CS,k=I(lx,y,lz);c.d[k]=b;
  (EDITS[c.cx+","+c.cz]||(EDITS[c.cx+","+c.cz]={}))[k]=b;c.dirty=true;
  const near=(dx,dz)=>{const n=CHUNKS.get(ck(cx+dx,cz+dz));if(n)n.dirty=true;};if(lx===0)near(-1,0);if(lx===CS-1)near(1,0);if(lz===0)near(0,-1);if(lz===CS-1)near(0,1);saveSoon();}

// ---------------- making the chunk shapes (only faces you can see, with soft shadows in corners) ----------------
const FACES=[
 {n:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],t:1,l:.8},{n:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],t:1,l:.8},
 {n:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],t:0,l:1},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],t:2,l:.55},
 {n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],t:1,l:.9},{n:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],t:1,l:.9}];
const UVC=[[0,0],[1,0],[1,1],[0,1]],AOL=[.45,.62,.8,1];
const matO=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5,side:THREE.FrontSide});
const matW=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
function buildMesh(c){const X0=c.cx*CS,Z0=c.cz*CS,O={p:[],u:[],c:[],i:[]},W={p:[],u:[],c:[],i:[]};
  const g=(x,y,z)=>(x>=0&&x<CS&&z>=0&&z<CS)?(y<0?ID.BEDROCK:y>=CH?0:c.d[I(x,y,z)]):get(X0+x,y,Z0+z);
  for(let y=0;y<CH;y++)for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const b=c.d[I(x,y,z)];if(!b)continue;const B=BL[b],wat=!!B.water;
    for(const F of FACES){const nb=g(x+F.n[0],y+F.n[1],z+F.n[2]);
      if(wat){if(nb===b||solid(nb)&&!BL[nb].see)continue;}else if(opaque(nb)||(nb===b&&B.see&&b!==ID.LEAVES))continue;
      const A=wat?W:O,base=A.p.length/3,t=B.tex[F.t],tu=(t%16)/16,tv=1-(Math.floor(t/16)+1)/16,e=.4/256;const ao=[];
      const top=wat&&F.n[1]!==-1&&g(x,y+1,z)!==b?.88:1;
      const ax=[0,1,2].filter(k=>F.n[k]===0);
      for(let v=0;v<4;v++){const C=F.c[v];A.p.push(X0+x+C[0],y+(C[1]===1?top:0),Z0+z+C[2]);A.u.push(tu+e+UVC[v][0]*(1/16-2*e),tv+e+UVC[v][1]*(1/16-2*e));
        let a=3;if(!wat){const o=[x+F.n[0],y+F.n[1],z+F.n[2]],s=ax.map(k=>C[k]?1:-1);const p1=o.slice(),p2=o.slice(),p3=o.slice();p1[ax[0]]+=s[0];p2[ax[1]]+=s[1];p3[ax[0]]+=s[0];p3[ax[1]]+=s[1];
          const s1=opaque(g(...p1))?1:0,s2=opaque(g(...p2))?1:0,s3=opaque(g(...p3))?1:0;a=s1&&s2?0:3-(s1+s2+s3);}ao.push(a);
        const L=B.glow?1.15:F.l*AOL[a];A.c.push(L,L,L);}
      if(ao[0]+ao[2]<ao[1]+ao[3])A.i.push(base+1,base+2,base+3,base+1,base+3,base);else A.i.push(base,base+1,base+2,base,base+2,base+3);}}
  const mk=(A,m)=>{if(!A.i.length)return null;const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(A.p,3));G.setAttribute("uv",new THREE.Float32BufferAttribute(A.u,2));
    G.setAttribute("color",new THREE.Float32BufferAttribute(A.c,3));G.setIndex(A.i);G.computeBoundingSphere();const M=new THREE.Mesh(G,m);M.matrixAutoUpdate=false;scene.add(M);return M;};
  for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();c[k]=null;}
  c.mesh=mk(O,matO);c.water=mk(W,matW);if(c.water)c.water.renderOrder=1;c.dirty=false;}

// ---------------- the scene ----------------
const R=new THREE.WebGLRenderer({antialias:false,canvas:$("#view")});R.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.05,400);scene.fog=new THREE.Fog(0x9fd0ff,RD*CS*.55,RD*CS*.95);
const SKY=new THREE.Color(0x9fd0ff),NIGHT=new THREE.Color(0x0c1230);
const sun=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({color:0xfff2a0,fog:false}));const moon=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({color:0xe8ecff,fog:false}));scene.add(sun,moon);
const clouds=new THREE.Group();scene.add(clouds);{const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,fog:false});for(let i=0;i<40;i++){const w=8+Math.random()*16,d=6+Math.random()*12;const m=new THREE.Mesh(new THREE.BoxGeometry(w,2,d),cm);m.position.set((Math.random()-.5)*360,CH+8,(Math.random()-.5)*360);clouds.add(m);}}
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0x111111}));scene.add(outline);outline.visible=false;
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}addEventListener("resize",resize);resize();

// ---------------- you ----------------
const P={x:.5,y:60,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,inWater:false},HW=.3,PH=1.8,EYE=1.62;
let MODE="survival",SEL=0;const HOT=[ID.DIRT,ID.STONE,ID.PLANKS,ID.LOG,ID.GLASS,ID.BRICK,ID.SAND,ID.LAMP,ID.REDWOOL];const INV={};
const keys={};let locked=false,playing=false,clock=.3,lastSpace=0;
const boxHit=(x,y,z)=>{for(let bx=Math.floor(x-HW);bx<=Math.floor(x+HW);bx++)for(let by=Math.floor(y);by<=Math.floor(y+PH-.001);by++)for(let bz=Math.floor(z-HW);bz<=Math.floor(z+HW);bz++)if(solid(get(bx,by,bz)))return true;return false;};
function spawn(){let x=.5,z=.5;for(let k=0;k<200;k++){const h=heightAt(Math.floor(x),Math.floor(z));if(h>SEA+1&&!isTree(Math.floor(x),Math.floor(z)))break;x+=17;z+=11;}
  P.x=x;P.z=z;P.y=heightAt(Math.floor(x),Math.floor(z))+1.01;while(boxHit(P.x,P.y,P.z))P.y++;P.vx=P.vy=P.vz=0;}
function step(dt){const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);const sp=(P.fly?11:keys.ShiftLeft||keys.ShiftRight?5.6:4.3)*(P.inWater&&!P.fly?.55:1);
  const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);let mx=(-sx*fw+cz*st),mz=(-cz*fw-sx*st);const l=Math.hypot(mx,mz)||1;mx=mx/l*sp*(fw||st?1:0);mz=mz/l*sp*(fw||st?1:0);
  const k=P.ground||P.fly?1:.35;P.vx+=(mx-P.vx)*Math.min(1,dt*10*k);P.vz+=(mz-P.vz)*Math.min(1,dt*10*k);
  const head=get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z)),feet=get(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z));P.inWater=BL[feet].water||BL[head].water;
  if(P.fly){P.vy=((keys.Space?1:0)-(keys.ShiftLeft||keys.ShiftRight?1:0))*9;}
  else if(P.inWater){P.vy=Math.max(-3,P.vy-9*dt);if(keys.Space)P.vy=Math.min(4,P.vy+22*dt);}
  else{P.vy-=28*dt;if(keys.Space&&P.ground){P.vy=8.6;P.ground=false;}}
  P.vy=Math.max(-50,P.vy);
  const mv=(ax,d)=>{if(!d)return;const n=Math.ceil(Math.abs(d)/.4),s=d/n;for(let i=0;i<n;i++){const o={x:P.x,y:P.y,z:P.z};o[ax]+=s;if(boxHit(o.x,o.y,o.z)){
      if(ax!=="y"&&P.ground&&!boxHit(o.x,o.y+1.01,o.z)&&false){}if(ax==="y"){if(s<0)P.ground=true;P.vy=0;}else P[ax==="x"?"vx":"vz"]=0;return;}P[ax]=o[ax];}};
  P.ground=false;mv("x",P.vx*dt);mv("z",P.vz*dt);mv("y",P.vy*dt);
  if(P.y<-20)spawn();}

// ---------------- looking at a block ----------------
function aim(){const dx=-Math.sin(P.yaw)*Math.cos(P.pitch),dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*Math.cos(P.pitch);let x=P.x,y=P.y+EYE,z=P.z;
  let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
  const tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);let tx=dx?((sx>0?ix+1-x:x-ix)*tdx):Infinity,ty=dy?((sy>0?iy+1-y:y-iy)*tdy):Infinity,tz=dz?((sz>0?iz+1-z:z-iz)*tdz):Infinity;let n=[0,0,0],t=0;
  while(t<6){const b=get(ix,iy,iz);if(b&&!BL[b].water)return {x:ix,y:iy,z:iz,n,b};
    if(tx<ty&&tx<tz){ix+=sx;t=tx;tx+=tdx;n=[-sx,0,0];}else if(ty<tz){iy+=sy;t=ty;ty+=tdy;n=[0,-sy,0];}else{iz+=sz;t=tz;tz+=tdz;n=[0,0,-sz];}}return null;}

// ---------------- digging and building ----------------
let target=null,dig={t:0,at:""},mouseL=false;
const AC=window.AudioContext?new AudioContext():null;
function pop(f,len,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  n.buffer=b;const fl=AC.createBiquadFilter();fl.frequency.value=f;const g=AC.createGain();g.gain.value=vol||.3;n.connect(fl);fl.connect(g);g.connect(AC.destination);n.start();}
function count(id){return MODE==="creative"?Infinity:(INV[id]||0);}
function give(id,n){INV[id]=(INV[id]||0)+n;if(!HOT.includes(id)){const e=HOT.findIndex(h=>!h||!count(h));if(e>=0)HOT[e]=id;}hud();saveSoon();}
function breakIt(t){const B=BL[t.b];if(B.hard===Infinity)return;set(t.x,t.y,t.z,0);pop(900,.12,.35);
  // water flows into the hole from beside or above
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])if(BL[get(t.x+a,t.y+b,t.z+c)].water&&t.y<=SEA){set(t.x,t.y,t.z,ID.WATER);break;}
  if(MODE==="survival"){const d=B.drop||t.b;give(d,1);}}
function place(){if(!target)return;const id=HOT[SEL];if(!id||count(id)<1||BL[id].item)return;const x=target.x+target.n[0],y=target.y+target.n[1],z=target.z+target.n[2];const cur=get(x,y,z);if(cur&&!BL[cur].water)return;
  if(solid(id)&&x+1>P.x-HW&&x<P.x+HW&&z+1>P.z-HW&&z<P.z+HW&&y+1>P.y&&y<P.y+PH)return;set(x,y,z,id);pop(400,.08,.3);if(MODE==="survival"){INV[id]--;hud();}}

// ---------------- crafting (Survival) ----------------
const RECIPES=[
 {make:ID.PLANKS,n:4,need:[[ID.LOG,1]]},{make:ID.GLASS,n:2,need:[[ID.SAND,2],[ID.COAL,1]]},{make:ID.BRICK,n:2,need:[[ID.CLAY,2],[ID.COAL,1]]},
 {make:ID.LAMP,n:2,need:[[ID.GLASS,1],[ID.COAL,1]]},{make:ID.IRONBLOCK,n:1,need:[[ID.IRONORE,3],[ID.COAL,1]]},{make:ID.GOLDBLOCK,n:1,need:[[ID.GOLDORE,3],[ID.COAL,1]]},
 {make:ID.BOOKSHELF,n:1,need:[[ID.PLANKS,4]]},{make:ID.COBBLESTONE,n:1,need:[[ID.STONE,0]]},{make:ID.WHITEWOOL,n:1,need:[[ID.LEAVES,4]]},
 {make:ID.REDWOOL,n:1,need:[[ID.WHITEWOOL,1],[ID.CLAY,1]]},{make:ID.BLUEWOOL,n:1,need:[[ID.WHITEWOOL,1],[ID.IRONORE,1]]},{make:ID.YELLOWWOOL,n:1,need:[[ID.WHITEWOOL,1],[ID.SAND,1]]}].filter(r=>r.need.every(([,n])=>n>0));
function openBag(){const b=$("#bag");b.classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();let h="";
  if(MODE==="creative"){h+=`<h2>All blocks</h2><p class="tip">Tap a block to put it in your hand (slot ${SEL+1}).</p><div class="grid">`;BL.forEach((B,i)=>{if(!i||B.water)return;h+=`<button class="cell" data-pick="${i}" title="${B.n}"><img src="${iconOf(i)}"><span>${B.n}</span></button>`;});h+="</div>";}
  else{h+=`<h2>Your bag</h2><p class="tip">Tap a block to put it in your hand (slot ${SEL+1}).</p><div class="grid">`;let any=false;for(const id in INV){if(INV[id]<1)continue;any=true;h+=`<button class="cell" data-pick="${id}"><img src="${iconOf(+id)}"><span>${BL[id].n}</span><b>${INV[id]}</b></button>`;}
    if(!any)h+=`<p class="tip">Empty — dig some blocks!</p>`;h+=`</div><h2>Make</h2><div class="recipes">`;
    RECIPES.forEach((r,i)=>{const ok=r.need.every(([id,n])=>count(id)>=n);h+=`<button class="rec${ok?"":" no"}" data-rec="${i}"><img src="${iconOf(r.make)}"> ${r.n} ${BL[r.make].n} ← ${r.need.map(([id,n])=>`${n} ${BL[id].n}`).join(" + ")}</button>`;});h+="</div>";}
  h+=`<button id="bagClose">Back to the game (E)</button>`;$("#bagIn").innerHTML=h;}
$("#bag").addEventListener("click",e=>{const t=e.target.closest("[data-pick],[data-rec],#bagClose");if(!t)return;
  if(t.id==="bagClose"){closeBag();return;}
  if(t.dataset.pick){HOT[SEL]=+t.dataset.pick;hud();openBag();return;}
  const r=RECIPES[+t.dataset.rec];if(!r.need.every(([id,n])=>count(id)>=n)){t.classList.add("shake");setTimeout(()=>t.classList.remove("shake"),300);return;}
  r.need.forEach(([id,n])=>INV[id]-=n);give(r.make,r.n);pop(1500,.1,.25);openBag();});
const closeBag=()=>{$("#bag").classList.add("hidden");lock();};
const bagOpen=()=>!$("#bag").classList.contains("hidden");

// ---------------- the screen ----------------
function hud(){$("#hot").innerHTML=HOT.map((id,i)=>{const c=id?count(id):0;return `<div class="slot${i===SEL?" on":""}">${id&&c>0?`<img src="${iconOf(id)}">${MODE==="survival"?`<b>${c}</b>`:""}`:""}<i>${i+1}</i></div>`;}).join("");
  const id=HOT[SEL];$("#held").textContent=id&&count(id)>0?BL[id].n:"";}
function lock(){if(!playing)return;const c=$("#view");if(c.requestPointerLock)c.requestPointerLock();}
document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===$("#view");$("#pause").classList.toggle("hidden",locked||!playing||bagOpen());});
$("#view").addEventListener("mousedown",e=>{if(!playing)return;if(!locked){lock();return;}if(e.button===0){mouseL=true;if(MODE==="creative"&&target)breakIt(target);}if(e.button===2)place();});
addEventListener("mouseup",e=>{if(e.button===0)mouseL=false;dig.t=0;});
addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("mousemove",e=>{if(!locked)return;P.yaw-=e.movementX*.0024;P.pitch=Math.max(-1.55,Math.min(1.55,P.pitch-e.movementY*.0024));});
addEventListener("wheel",e=>{if(!locked)return;SEL=(SEL+(e.deltaY>0?1:8))%9;hud();});
addEventListener("keydown",e=>{keys[e.code]=true;if(!playing)return;
  if(/^Digit[1-9]$/.test(e.code)){SEL=+e.code.slice(5)-1;hud();}
  if(e.code==="KeyE"){if(bagOpen())closeBag();else openBag();}
  if(e.code==="KeyF")place();
  if(e.code==="Space"&&MODE==="creative"&&!e.repeat){const t=performance.now();if(t-lastSpace<300){P.fly=!P.fly;P.vy=0;}lastSpace=t;}
  if(e.code==="Space"||e.code.startsWith("Arrow"))e.preventDefault();});
addEventListener("keyup",e=>{keys[e.code]=false;});
$("#resume").onclick=()=>lock();

// ---------------- saving (on this device) ----------------
let saveT=0;const saveSoon=()=>{saveT=saveT||setTimeout(save,2500);};
function save(){saveT=0;if(!playing)return;try{localStorage.setItem("blockwild.world",JSON.stringify({seed:SEED,mode:MODE,edits:EDITS,inv:INV,hot:HOT,clock,p:{x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),yaw:+P.yaw.toFixed(3),pitch:+P.pitch.toFixed(3),fly:P.fly}}));}catch(e){$("#held").textContent="Your world is too big to save on this device!";}}
addEventListener("beforeunload",save);setInterval(save,15000);
function loadSaved(){try{return JSON.parse(localStorage.getItem("blockwild.world")||"null");}catch(e){return null;}}
function clearWorld(){CHUNKS.forEach(c=>{for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();}});CHUNKS.clear();for(const k in EDITS)delete EDITS[k];for(const k in INV)delete INV[k];}
function start(saved,mode){clearWorld();if(saved){SEED=saved.seed|0||1;MODE=saved.mode==="creative"?"creative":"survival";Object.assign(EDITS,saved.edits||{});Object.assign(INV,saved.inv||{});
    if(Array.isArray(saved.hot))saved.hot.slice(0,9).forEach((v,i)=>HOT[i]=BL[v]?v:0);clock=+saved.clock||.3;const p=saved.p||{};spawn();if(Number.isFinite(p.x)){Object.assign(P,{x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,pitch:p.pitch||0,fly:!!p.fly&&MODE==="creative"});}}
  else{SEED=1+Math.floor(Math.random()*1e9);MODE=mode;clock=.3;P.fly=false;HOT.splice(0,9,...(mode==="creative"?[ID.DIRT,ID.STONE,ID.PLANKS,ID.LOG,ID.GLASS,ID.BRICK,ID.SAND,ID.LAMP,ID.REDWOOL]:[0,0,0,0,0,0,0,0,0]));spawn();}
  playing=true;$("#menu").classList.add("hidden");$("#bag").classList.add("hidden");$("#pause").classList.add("hidden");$("#mode").textContent=MODE==="creative"?"Creative — double-tap Space to fly":"Survival";hud();save();lock();}
function menu(){const s=loadSaved();$("#cont").classList.toggle("hidden",!s);if(s)$("#cont").textContent=`▶ Keep playing (${s.mode==="creative"?"Creative":"Survival"} world)`;}
$("#cont").onclick=()=>start(loadSaved());
$("#newS").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"survival");};
$("#newC").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"creative");};
$("#toMenu").onclick=()=>{save();playing=false;$("#pause").classList.add("hidden");$("#menu").classList.remove("hidden");menu();};
menu();

// ---------------- every frame ----------------
let last=performance.now();
function loadChunks(){const pcx=Math.floor(P.x/CS),pcz=Math.floor(P.z/CS);let todo=null,bd=1e9,built=0;
  for(let dz=-RD;dz<=RD;dz++)for(let dx=-RD;dx<=RD;dx++){if(dx*dx+dz*dz>RD*RD+1)continue;const c=chunk(pcx+dx,pcz+dz);if(c.dirty){const d=dx*dx+dz*dz;if(d<=2){buildMesh(c);built++;}else if(d<bd){bd=d;todo=c;}}}
  if(todo&&built<2)buildMesh(todo);
  CHUNKS.forEach((c,k)=>{if(Math.abs(c.cx-pcx)>RD+2||Math.abs(c.cz-pcz)>RD+2){for(const m of ["mesh","water"])if(c[m]){scene.remove(c[m]);c[m].geometry.dispose();}CHUNKS.delete(k);}});}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(playing){if(!bagOpen())step(dt);loadChunks();clock=(clock+dt/600)%1;
    target=locked?aim():null;outline.visible=!!target;if(target)outline.position.set(target.x+.5,target.y+.5,target.z+.5);
    if(mouseL&&target&&MODE==="survival"){const k=target.x+","+target.y+","+target.z;if(dig.at!==k){dig.at=k;dig.t=0;}dig.t+=dt;const need=BL[target.b].hard;
      $("#dig").style.width=Math.min(100,dig.t/need*100)+"%";if(dig.t>=need){breakIt(target);dig.t=0;dig.at="";}if(Math.random()<dt*6)pop(300,.05,.15);}else $("#dig").style.width="0";}
  const sunA=clock*Math.PI*2,day=Math.max(0,Math.min(1,Math.sin(sunA)*3+.5));const L=.22+.78*day;
  matO.color.setScalar(L);matW.color.setScalar(L);const sky=NIGHT.clone().lerp(SKY,day);scene.background=sky;scene.fog.color.copy(sky);
  cam.position.set(P.x,P.y+EYE,P.z);cam.rotation.set(P.pitch,P.yaw,0,"YXZ");
  sun.position.set(P.x+Math.cos(sunA)*160,P.y+Math.sin(sunA)*160,P.z+40);sun.lookAt(cam.position);moon.position.set(P.x-Math.cos(sunA)*160,P.y-Math.sin(sunA)*160,P.z-40);moon.lookAt(cam.position);
  clouds.position.set(Math.floor(P.x/360)*360+(now/1000*1.2)%360,0,Math.floor(P.z/360)*360);
  const under=BL[get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))].water;$("#under").classList.toggle("hidden",!under);
  $("#pos").textContent=`${Math.floor(P.x)}, ${Math.floor(P.y)}, ${Math.floor(P.z)}`;
  R.render(scene,cam);}
requestAnimationFrame(frame);
window.__bw={P,get,set,heightAt,CHUNKS,INV,HOT,start,openBag,aim,ID,BL,get MODE(){return MODE;},get SEL(){return SEL;},breakIt,place,count};
})();
