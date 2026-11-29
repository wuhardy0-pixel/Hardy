// Blockwild — Hardy's own block-building game (2026-11-29, Barbara: "make a new game like minecraft and cubeberg").
// An endless world made of blocks: plains, forests, deserts, snowy lands, oceans, mountains, caves and ores, and villages with houses, a
// well, farms and villagers. Dig blocks (they crack and burst into bits), collect them, make things and build. Survival: you place only what
// you've collected. Creative: every block, and you can fly. The world is saved on this device.
// Everything is drawn here in code (the block pictures too) — nothing is borrowed from other games.
(()=>{"use strict";
const $=s=>document.querySelector(s);
const CS=16,CH=96,SEA=24,RD=5;   // chunk size, world height, sea level, how many chunks you see in each direction

// ---------------- the pictures: 16×16 pixel tiles painted by code into one atlas ----------------
const T=16,AT=document.createElement("canvas");AT.width=AT.height=T*16;const ax=AT.getContext("2d");const TL={};let tileN=0;
function tile(name,paint){const i=tileN++;TL[name]=i;const ox=(i%16)*T,oy=Math.floor(i/16)*T;let s=i*9973+17;const r=()=>((s=(s*16807)%2147483647)/2147483647);
  const px=(x,y,c)=>{if(x<0||y<0||x>15||y>15)return;ax.fillStyle=c;ax.fillRect(ox+x,oy+y,1,1);};paint(px,r);}
const hsl=(h,s,l)=>`hsl(${h},${s}%,${Math.max(0,Math.min(100,l))}%)`;
const J=(h,s,l,j,r)=>hsl(h,s,l+(r()-.5)*j);
const each=f=>(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)f(px,r,x,y);};
const fill=(h,s,l,j)=>each((px,r,x,y)=>px(x,y,J(h,s,l,j,r)));
const spots=(base,h,s,l,n,sz)=>(px,r)=>{base(px,r);for(let k=0;k<n;k++){const cx=Math.floor(r()*15),cy=Math.floor(r()*15);for(let d=0;d<(sz||4);d++)px(cx+(d&1),cy+(d>>1),J(h,s,l,12,r));}};
const topBand=(base,h,s,l)=>(px,r)=>{base(px,r);for(let x=0;x<T;x++){const d=3+Math.floor(r()*3);for(let y=0;y<d;y++)px(x,y,J(h,s,l,14,r));}};
const logSide=(h,s,l)=>each((px,r,x,y)=>px(x,y,J(h,s,x%4===0?l-8:l,8,r)));
const logTop=(h,s,l,rh,rs,rl)=>each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?J(h,s,l,8,r):J(rh,rs,Math.floor(d)%2?rl+8:rl,6,r));});
const leaves=(h,s,l)=>(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){if(r()<.2)continue;px(x,y,J(h,s,l,18,r));}};
const planks=(h,s,l)=>each((px,r,x,y)=>px(x,y,y%4===3?J(h,s,l-18,4,r):((x+(y>>2)*5)%9===0?J(h,s,l-10,4,r):J(h,s,l,8,r))));
const bricks=(h,s,l,ml,bw,bh)=>each((px,r,x,y)=>{const row=Math.floor(y/bh),mx=(x+(row%2)*(bw>>1))%bw;px(x,y,(y%bh===bh-1||mx===bw-1)?J(0,0,ml,6,r):J(h,s,l,10,r));});
const metal=(h,s,l)=>each((px,r,x,y)=>px(x,y,(x===0||y===0)?hsl(h,s,l+18):(x===15||y===15)?hsl(h,s,l-22):((x===3||x===12)&&(y===3||y===12))?hsl(h,s,l-10):J(h,s,l,6,r)));
const gem=(h,s,l)=>(px,r)=>{fill(0,0,50,14)(px,r);for(let k=0;k<4;k++){const cx=2+Math.floor(r()*11),cy=2+Math.floor(r()*11);px(cx,cy,hsl(h,s,l+20));px(cx+1,cy,hsl(h,s,l));px(cx,cy+1,hsl(h,s,l));px(cx-1,cy,hsl(h,s,l-12));px(cx,cy-1,hsl(h,s,l-12));}};
const wool=(h,s,l)=>each((px,r,x,y)=>px(x,y,J(h,s,l+((x+y)%3===0?-5:0),7,r)));
const cross=(stem,head)=>(px,r)=>{for(let y=6;y<16;y++)px(7+(y%3===0?1:0),y,stem);head(px,r);};
// blocks
tile("grass_top",fill(100,55,42,14));tile("grass_side",topBand(fill(28,40,36,12),100,55,42));tile("dirt",fill(28,40,36,12));tile("stone",fill(0,0,50,14));
tile("sand",fill(48,55,74,8));tile("water",fill(210,70,45,8));tile("oak_log",logSide(28,45,32));tile("oak_top",logTop(28,45,28,35,50,44));
tile("oak_leaves",leaves(115,50,30));tile("oak_planks",planks(34,50,52));
tile("glass",each((px,r,x,y)=>{if(x===0||y===0||x===15||y===15||(x===y&&x>3&&x<8))px(x,y,"rgba(220,240,255,.95)");}));
tile("cobble",each((px,r,x,y)=>{const c=((x>>2)+(y>>2)*3)%5;px(x,y,(x%4===0||y%4===0)?J(0,0,30,6,r):J(0,0,44+c*4,10,r));}));
tile("coal_ore",spots(fill(0,0,50,14),0,0,10,5));tile("iron_ore",spots(fill(0,0,50,14),25,60,70,5));tile("brick",bricks(8,55,42,75,8,4));
tile("snow",fill(200,20,96,4));tile("snow_side",topBand(fill(28,40,36,12),200,20,96));tile("bedrock",fill(0,0,18,16));tile("gold_ore",spots(fill(0,0,50,14),50,90,60,5));
tile("coal",each((px,r,x,y)=>{if(Math.hypot(x-7.5,y-7.5)<6)px(x,y,J(0,0,14,10,r));}));tile("iron_block",metal(0,0,80));tile("gold_block",metal(48,90,58));
tile("lamp",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?J(30,40,30,6,r):J(45,100,Math.max(55,85-d*4),6,r));}));
tile("wool_red",wool(0,65,45));tile("wool_blue",wool(220,60,45));tile("wool_yellow",wool(50,85,55));tile("wool_white",wool(0,0,90));
tile("bookshelf",(px,r)=>{const cols=[0,210,120,45,280];for(let y=0;y<T;y++)for(let x=0;x<T;x++){if(y===0||y===15||y===7||y===8)px(x,y,J(34,50,40,6,r));else px(x,y,J(cols[Math.floor(x/3)%5],50,38,10,r));}});
tile("clay",fill(210,10,62,6));
// new blocks (2026-11-29, Barbara: "more blocks")
tile("birch_log",each((px,r,x,y)=>px(x,y,(r()<.08||((y*7+x*3)%23===0))?J(0,0,18,6,r):J(40,15,88,6,r))));tile("birch_top",logTop(40,15,85,40,45,62));
tile("birch_leaves",leaves(85,45,42));tile("birch_planks",planks(42,45,70));
tile("spruce_log",logSide(20,40,20));tile("spruce_top",logTop(20,40,18,28,40,34));tile("spruce_leaves",leaves(150,35,24));tile("spruce_planks",planks(25,40,32));
tile("gravel",each((px,r,x,y)=>px(x,y,J(20,6,r()<.3?35:52,18,r))));tile("mossy",each((px,r,x,y)=>{const c=((x>>2)+(y>>2)*3)%5;px(x,y,(x%4===0||y%4===0)?J(0,0,30,6,r):(r()<.35?J(100,45,35,10,r):J(0,0,44+c*4,10,r)));}));
tile("granite",spots(fill(14,35,52,12),10,30,40,8,4));tile("diorite",spots(fill(0,0,82,8),0,0,60,10,2));tile("andesite",spots(fill(0,0,58,10),0,0,46,10,4));
tile("diamond_ore",gem(180,80,62));tile("ruby_ore",gem(350,80,48));tile("lapis_ore",gem(225,75,42));tile("emerald_ore",gem(140,75,45));
tile("diamond",each((px,r,x,y)=>{const d=Math.abs(x-7.5)+Math.abs(y-7.5);if(d<7)px(x,y,hsl(180,80,d<3?85:62-d*2));}));
tile("diamond_block",metal(180,70,62));tile("ruby_block",metal(350,70,45));tile("lapis_block",metal(225,70,40));tile("emerald_block",metal(140,70,42));
tile("obsidian",each((px,r,x,y)=>px(x,y,r()<.12?hsl(270,50,30):J(265,40,9,8,r))));tile("ice",each((px,r,x,y)=>px(x,y,((x+y*2)%11===0)?hsl(200,60,96):J(200,60,80,6,r))));
tile("cactus_side",each((px,r,x,y)=>px(x,y,(x===0||x===15)?hsl(110,45,22):(x%4===2&&y%4===1)?hsl(60,30,85):J(110,45,x%4===0?28:36,6,r))));
tile("cactus_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?hsl(110,45,24):J(100,45,40,6,r));}));
tile("pumpkin_side",each((px,r,x,y)=>px(x,y,x%5===0?J(28,85,38,6,r):J(30,90,50,8,r))));tile("pumpkin_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2?hsl(90,40,30):J(30,90,45,8,r));}));
tile("melon_side",each((px,r,x,y)=>px(x,y,(x%4<2)?J(105,55,28,6,r):J(85,55,42,8,r))));tile("melon_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2?hsl(40,40,40):J(95,55,35,10,r));}));
tile("hay_side",each((px,r,x,y)=>px(x,y,(y===3||y===12)?hsl(10,55,35):J(48,75,y%2?52:58,8,r))));tile("hay_top",each((px,r,x,y)=>px(x,y,J(48,70,(x+y)%3?55:45,8,r))));
tile("table_top",each((px,r,x,y)=>px(x,y,(x%5===0||y%5===0)?J(28,45,30,4,r):J(34,50,52,8,r))));
tile("table_side",(px,r)=>{planks(34,50,52)(px,r);for(let x=3;x<7;x++)for(let y=3;y<9;y++)px(x,y,hsl(0,0,x===3?60:45));for(let x=9;x<13;x++)px(x,5+(x&1),hsl(28,45,24));});
tile("furnace_side",fill(0,0,46,10));tile("furnace_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,34):J(0,0,50,8,r))));
tile("furnace_front",(px,r)=>{fill(0,0,46,10)(px,r);for(let x=4;x<12;x++)for(let y=8;y<14;y++)px(x,y,y>11?J(20,90,50,20,r):hsl(0,0,10));for(let x=3;x<13;x++)px(x,7,hsl(0,0,30));});
tile("terracotta",fill(18,50,46,6));tile("stone_bricks",bricks(0,0,54,36,8,8));
tile("sandstone_side",each((px,r,x,y)=>px(x,y,(y===0||y===15||y===11)?J(45,45,62,4,r):J(46,50,72,6,r))));tile("sandstone_top",fill(46,50,74,5));
tile("path_top",fill(35,40,44,10));tile("path_side",topBand(fill(28,40,36,12),35,40,44));
tile("wool_green",wool(110,55,35));tile("wool_black",wool(0,0,14));tile("wool_purple",wool(280,50,42));tile("wool_orange",wool(28,90,52));tile("wool_pink",wool(330,70,72));
tile("farmland",each((px,r,x,y)=>px(x,y,(y%4===0)?J(25,40,18,4,r):J(25,40,26,8,r))));
// plants (drawn as two crossed pictures)
tile("tallgrass",(px,r)=>{for(let b=0;b<6;b++){const x0=1+Math.floor(r()*13),h=6+Math.floor(r()*8);for(let y=15;y>15-h;y--)px(x0+(y<10&&b%2?1:0),y,J(100,55,40,16,r));}});
tile("flower_red",cross(hsl(110,50,32),(px)=>{[[7,3],[6,4],[8,4],[7,5],[7,4]].forEach(([x,y],i)=>px(x,y,i===4?hsl(50,90,55):hsl(0,80,50)));px(6,9,hsl(110,50,36));px(8,11,hsl(110,50,36));}));
tile("flower_yellow",cross(hsl(110,50,32),(px)=>{[[7,3],[6,4],[8,4],[7,5],[7,4],[6,3],[8,5]].forEach(([x,y],i)=>px(x,y,i===4?hsl(30,90,45):hsl(52,95,58)));}));
tile("flower_blue",cross(hsl(110,50,32),(px)=>{[[7,2],[6,3],[8,3],[7,4],[7,3],[6,5],[8,5],[7,6]].forEach(([x,y],i)=>px(x,y,i===4?hsl(0,0,95):hsl(215,80,60)));}));
tile("mushroom_red",(px,r)=>{for(let y=10;y<16;y++){px(7,y,hsl(40,30,85));px(8,y,hsl(40,30,80));}for(let x=4;x<12;x++)for(let y=6;y<10;y++)if(Math.abs(x-7.5)<4.5-(9-y)*.6)px(x,y,(x+y)%4===0?"#fff":hsl(0,80,45));});
tile("mushroom_brown",(px,r)=>{for(let y=10;y<16;y++){px(7,y,hsl(40,30,85));px(8,y,hsl(40,30,80));}for(let x=4;x<12;x++)for(let y=7;y<10;y++)if(Math.abs(x-7.5)<4.5-(9-y)*.8)px(x,y,J(28,40,40,8,r));});
tile("sapling",(px,r)=>{for(let y=9;y<16;y++)px(7,y,hsl(28,45,30));for(let k=0;k<26;k++){const x=4+Math.floor(r()*8),y=2+Math.floor(r()*9);px(x,y,J(115,50,32,16,r));}});
tile("deadbush",(px,r)=>{const br=(x,y,dx,n)=>{for(let k=0;k<n;k++)px(x+Math.round(dx*k),y-k,hsl(28,40,32));};br(7,15,0,8);br(7,11,-.6,6);br(8,10,.7,6);br(7,13,1,4);});
tile("wheat",(px,r)=>{for(let b=0;b<5;b++){const x0=2+b*3;for(let y=15;y>4;y--)px(x0,y,hsl(60,50,y<9?55:40));px(x0-1,5,hsl(45,80,55));px(x0+1,6,hsl(45,80,55));px(x0,4,hsl(45,80,60));}});
const tex=new THREE.CanvasTexture(AT);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;if("colorSpace" in tex)tex.colorSpace=THREE.SRGBColorSpace;

// ---------------- the blocks (the numbers never change: saved worlds depend on them) ----------------
// tex: one picture, or [top, side, bottom]; hard: seconds to dig by hand; see: you can see through bits of it; plant: drawn crossed, walk through
const BL=[
 {n:"Air"},
 {n:"Grass",tex:["grass_top","grass_side","dirt"],hard:.6,drop:"Dirt"},{n:"Dirt",tex:"dirt",hard:.5},{n:"Stone",tex:"stone",hard:1.8,drop:"Cobblestone"},
 {n:"Sand",tex:"sand",hard:.5},{n:"Water",tex:"water",water:true},{n:"Log",tex:["oak_top","oak_log","oak_top"],hard:1.4},{n:"Leaves",tex:"oak_leaves",hard:.25,see:true,leaf:true},
 {n:"Planks",tex:"oak_planks",hard:1},{n:"Glass",tex:"glass",hard:.3,see:true},{n:"Cobblestone",tex:"cobble",hard:1.8},{n:"Coal ore",tex:"coal_ore",hard:2.2,drop:"Coal"},
 {n:"Iron ore",tex:"iron_ore",hard:2.6},{n:"Brick",tex:"brick",hard:2},{n:"Snow",tex:["snow","snow_side","dirt"],hard:.5,drop:"Dirt"},{n:"Bedrock",tex:"bedrock",hard:Infinity},
 {n:"Gold ore",tex:"gold_ore",hard:2.8},{n:"Coal",tex:"coal",item:true},{n:"Iron block",tex:"iron_block",hard:3},{n:"Gold block",tex:"gold_block",hard:3},
 {n:"Lamp",tex:"lamp",hard:.6,glow:true},{n:"Red wool",tex:"wool_red",hard:.7},{n:"Blue wool",tex:"wool_blue",hard:.7},{n:"Yellow wool",tex:"wool_yellow",hard:.7},
 {n:"White wool",tex:"wool_white",hard:.7},{n:"Bookshelf",tex:["oak_planks","bookshelf","oak_planks"],hard:1.2},{n:"Clay",tex:"clay",hard:.6},
 // 2026-11-29 more blocks
 {n:"Birch log",tex:["birch_top","birch_log","birch_top"],hard:1.4},{n:"Birch leaves",tex:"birch_leaves",hard:.25,see:true,leaf:true},{n:"Birch planks",tex:"birch_planks",hard:1},
 {n:"Spruce log",tex:["spruce_top","spruce_log","spruce_top"],hard:1.4},{n:"Spruce leaves",tex:"spruce_leaves",hard:.25,see:true,leaf:true},{n:"Spruce planks",tex:"spruce_planks",hard:1},
 {n:"Gravel",tex:"gravel",hard:.6},{n:"Mossy cobblestone",tex:"mossy",hard:1.8},{n:"Granite",tex:"granite",hard:1.8},{n:"Diorite",tex:"diorite",hard:1.8},{n:"Andesite",tex:"andesite",hard:1.8},
 {n:"Diamond ore",tex:"diamond_ore",hard:3.2,drop:"Diamond"},{n:"Ruby ore",tex:"ruby_ore",hard:2.8},{n:"Lapis ore",tex:"lapis_ore",hard:2.6},{n:"Emerald ore",tex:"emerald_ore",hard:3},
 {n:"Diamond",tex:"diamond",item:true},{n:"Diamond block",tex:"diamond_block",hard:3.5},{n:"Ruby block",tex:"ruby_block",hard:3},{n:"Lapis block",tex:"lapis_block",hard:3},{n:"Emerald block",tex:"emerald_block",hard:3},
 {n:"Obsidian",tex:"obsidian",hard:6},{n:"Ice",tex:"ice",hard:.5},{n:"Cactus",tex:["cactus_top","cactus_side","cactus_top"],hard:.4},
 {n:"Pumpkin",tex:["pumpkin_top","pumpkin_side","pumpkin_top"],hard:.9},{n:"Melon",tex:["melon_top","melon_side","melon_top"],hard:.9},{n:"Hay bale",tex:["hay_top","hay_side","hay_top"],hard:.5},
 {n:"Crafting table",tex:["table_top","table_side","oak_planks"],hard:1.2},{n:"Furnace",tex:["furnace_top","furnace_front","furnace_top"],hard:2,front:"furnace_side"},
 {n:"Terracotta",tex:"terracotta",hard:1.4},{n:"Stone bricks",tex:"stone_bricks",hard:1.8},{n:"Sandstone",tex:["sandstone_top","sandstone_side","sandstone_top"],hard:1},
 {n:"Path",tex:["path_top","path_side","dirt"],hard:.5,drop:"Dirt"},
 {n:"Green wool",tex:"wool_green",hard:.7},{n:"Black wool",tex:"wool_black",hard:.7},{n:"Purple wool",tex:"wool_purple",hard:.7},{n:"Orange wool",tex:"wool_orange",hard:.7},{n:"Pink wool",tex:"wool_pink",hard:.7},
 {n:"Farmland",tex:["farmland","dirt","dirt"],hard:.5,drop:"Dirt"},
 {n:"Tall grass",tex:"tallgrass",hard:0,plant:true,drop:null},{n:"Red flower",tex:"flower_red",hard:0,plant:true},{n:"Yellow flower",tex:"flower_yellow",hard:0,plant:true},
 {n:"Blue flower",tex:"flower_blue",hard:0,plant:true},{n:"Red mushroom",tex:"mushroom_red",hard:0,plant:true},{n:"Brown mushroom",tex:"mushroom_brown",hard:0,plant:true},
 {n:"Sapling",tex:"sapling",hard:0,plant:true},{n:"Dead bush",tex:"deadbush",hard:0,plant:true,drop:null},{n:"Wheat",tex:"wheat",hard:0,plant:true},
];
BL.forEach(b=>{if(b.tex){const t=Array.isArray(b.tex)?b.tex:[b.tex,b.tex,b.tex];b.t=t.map(k=>{if(!(k in TL))throw new Error("no picture "+k);return TL[k];});}});
const ID=Object.fromEntries(BL.map((b,i)=>[b.n.replace(/ /g,"").toUpperCase(),i]));
BL.forEach(b=>{if(typeof b.drop==="string")b.drop=ID[b.drop.replace(/ /g,"").toUpperCase()];});
const solid=id=>id>0&&!BL[id].water&&!BL[id].item&&!BL[id].plant;
const opaque=id=>solid(id)&&!BL[id].see;
const icon={};function iconOf(id){if(icon[id])return icon[id];const B=BL[id],c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.imageSmoothingEnabled=false;
  const at=t=>[(t%16)*T,Math.floor(t/16)*T];if(B.item||B.plant||B.see&&!B.leaf){const [x,y]=at(B.t[1]);g.drawImage(AT,x,y,T,T,2,2,28,28);return icon[id]=c.toDataURL();}
  let [x,y]=at(B.t[0]);g.drawImage(AT,x,y,T,T,4,2,24,10);[x,y]=at(B.t[1]);g.drawImage(AT,x,y,T,T,4,10,24,20);g.fillStyle="rgba(0,0,0,.18)";g.fillRect(16,10,12,20);return icon[id]=c.toDataURL();}
// the average colour of each block (for the bits that fly when it breaks)
const AVG={};function avgOf(id){if(AVG[id])return AVG[id];const t=BL[id].t[1],d=ax.getImageData((t%16)*T,Math.floor(t/16)*T,T,T).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>100){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}
  return AVG[id]=new THREE.Color(r/n/255,g/n/255,b/n/255);}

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
// lands: plains, forest, desert, snow (from two slow "warmth" and "wetness" maps)
function biome(x,z){const t=fbm(x/320+700,z/320,2),w=fbm(x/280-400,z/280+900,2);if(t>.6&&w<.5)return "desert";if(t<.36)return "snow";if(w>.56)return "forest";return "plains";}
function treeAt(x,z,bio){const r=h2(x*7+3,z*13-5);if(bio==="desert")return r<.006?"cactus":0;if(bio==="snow")return r<.02?"spruce":0;if(bio==="forest")return r<.045?(h2(x,z+77)<.35?"birch":"oak"):0;return r<.005?"oak":0;}

// ---------------- villages: one may stand in each 144×144 square of flat land ----------------
const REG=144,VCACHE=new Map();
function villageIn(rx,rz){const k=rx+","+rz;if(VCACHE.has(k))return VCACHE.get(k);let v=null;
  if(h2(rx*31+7,rz*17-3)<.6){const cx=rx*REG+28+Math.floor(h2(rx,rz+5)*(REG-56)),cz=rz*REG+28+Math.floor(h2(rx+5,rz)*(REG-56)),bio=biome(cx,cz),h=heightAt(cx,cz);
    if(bio!=="snow"&&h>SEA+1&&h<50){let lo=h,hi=h;for(let a=0;a<12;a++){const hh=heightAt(cx+Math.round(Math.cos(a/12*6.283)*20),cz+Math.round(Math.sin(a/12*6.283)*20));lo=Math.min(lo,hh);hi=Math.max(hi,hh);}
      if(hi-lo<=7&&lo>SEA)v=makeVillage(cx,cz,bio,rx,rz);}}
  VCACHE.set(k,v);return v;}
function makeVillage(cx,cz,bio,rx,rz){const R=(i)=>h2(rx*101+i,rz*37-i),desert=bio==="desert";const S=[],boxes=[];
  const wall=desert?ID.SANDSTONE:R(1)<.5?ID.PLANKS:ID.SPRUCEPLANKS,corner=desert?ID.SANDSTONE:ID.LOG,roof=desert?ID.TERRACOTTA:R(2)<.5?ID.SPRUCEPLANKS:ID.BIRCHPLANKS,base=desert?ID.SANDSTONE:ID.COBBLESTONE;
  const free=(x0,z0,x1,z1)=>!boxes.some(b=>x0<=b[2]+2&&x1>=b[0]-2&&z0<=b[3]+2&&z1>=b[1]-2);
  // the well in the middle
  {const h=heightAt(cx,cz),x0=cx-2,z0=cz-2;boxes.push([x0,z0,x0+4,z0+4]);S.push({x0,z0,x1:x0+4,z1:z0+4,b:p=>{for(let x=x0;x<=x0+4;x++)for(let z=z0;z<=z0+4;z++){p(x,h,z,base);for(let y=h-1;y>h-5;y--)p(x,y,z,base,1);for(let y=h+1;y<h+6;y++)p(x,y,z,0);
      const edge=x===x0||x===x0+4||z===z0||z===z0+4;if(!edge){p(x,h,z,ID.WATER);p(x,h-1,z,ID.WATER);p(x,h-2,z,ID.WATER);p(x,h+1,z,(x===x0+1||x===x0+3)&&(z===z0+1||z===z0+3)?corner:0);}else p(x,h+1,z,(x===x0||x===x0+4)&&(z===z0||z===z0+4)?0:base);}
    for(const [x,z] of [[x0+1,z0+1],[x0+3,z0+1],[x0+1,z0+3],[x0+3,z0+3]])for(let y=h+1;y<=h+3;y++)p(x,y,z,corner);for(let x=x0;x<=x0+4;x++)for(let z=z0;z<=z0+4;z++)p(x,h+4,z,roof);p(cx,h+3,cz,ID.LAMP);}});}
  const n=4+Math.floor(R(3)*4),doors=[];
  for(let i=0;i<n*3&&doors.length<n;i++){const a=R(10+i)*6.283,dist=11+R(30+i)*9,w=R(50+i)<.5?5:7,d=R(70+i)<.5?5:6,hx=Math.round(cx+Math.cos(a)*dist),hz=Math.round(cz+Math.sin(a)*dist);
    const x0=hx-(w>>1),z0=hz-(d>>1),x1=x0+w-1,z1=z0+d-1;if(!free(x0,z0,x1,z1))continue;const f=heightAt(hx,hz);if(f<=SEA||Math.abs(f-heightAt(cx,cz))>6)continue;boxes.push([x0,z0,x1,z1]);
    // the door faces the well
    const dx=cx-hx,dz=cz-hz;let door;if(Math.abs(dx)>Math.abs(dz))door=[dx>0?x1:x0,f+1,hz,dx>0?1:-1,0];else door=[hx,f+1,dz>0?z1:z0,0,dz>0?1:-1];doors.push(door);
    const bed=R(90+i)<.5?ID.REDWOOL:ID.BLUEWOOL;
    S.push({x0:x0-1,z0:z0-1,x1:x1+1,z1:z1+1,b:p=>{for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){p(x,f,z,base);for(let y=f-1;y>f-7;y--)p(x,y,z,base,1);for(let y=f+1;y<f+10;y++)p(x,y,z,0);
        const ex=x===x0||x===x1,ez=z===z0||z===z1;if(ex||ez){for(let y=f+1;y<=f+3;y++)p(x,y,z,ex&&ez?corner:wall);const mid=(ex&&!ez&&z===((z0+z1)>>1))||(ez&&!ex&&x===((x0+x1)>>1));if(mid&&!(ex&&ez))p(x,f+2,z,ID.GLASS);}}
      p(door[0],f+1,door[2],0);p(door[0],f+2,door[2],0);p(door[0]+door[3],f,door[2]+door[4],ID.PATH);p(door[0]+door[3],f+1,door[2]+door[4],0);p(door[0]+door[3],f+2,door[2]+door[4],0);
      // inside: a bed, a crafting table, a furnace or bookshelf, a lamp
      p(x0+1,f+1,z0+1,bed);p(x0+2,f+1,z0+1,bed);p(x1-1,f+1,z1-1,ID.CRAFTINGTABLE);p(x1-1,f+1,z0+1,R(110+i)<.5?ID.FURNACE:ID.BOOKSHELF);p(x0+1,f+3,z1-1,ID.LAMP);
      // the roof: steps going in, overhanging by one
      for(let k=0;k<6;k++){const a0=x0-1+k,a1=x1+1-k,b0=z0-1+k,b1=z1+1-k;if(a0>a1||b0>b1)break;for(let x=a0;x<=a1;x++)for(let z=b0;z<=b1;z++){const last=a0+1>=a1||b0+1>=b1;if(last||x===a0||x===a1||z===b0||z===b1)p(x,f+4+k,z,roof);}}}});}
  // farms
  for(let i=0;i<2;i++){const a=R(200+i)*6.283,dist=13+R(210+i)*8,fx=Math.round(cx+Math.cos(a)*dist),fz=Math.round(cz+Math.sin(a)*dist),x0=fx-3,z0=fz-2,x1=fx+3,z1=fz+2;if(!free(x0,z0,x1,z1))continue;const f=heightAt(fx,fz);if(f<=SEA)continue;boxes.push([x0,z0,x1,z1]);
    S.push({x0,z0,x1,z1,b:p=>{for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const edge=x===x0||x===x1||z===z0||z===z1;for(let y=f-1;y>f-4;y--)p(x,y,z,ID.DIRT,1);for(let y=f+1;y<f+6;y++)p(x,y,z,0);
      if(edge)p(x,f,z,ID.LOG);else if(z===fz)p(x,f,z,ID.WATER);else{p(x,f,z,ID.FARMLAND);p(x,f+1,z,ID.WHEAT);}}}});}
  // paths from each door to the well, and lamp posts along them
  const H0=heightAt(cx,cz);
  S.push({x0:cx-30,z0:cz-30,x1:cx+30,z1:cz+30,path:true,b:p=>{doors.forEach((d,i)=>{let x=d[0]+d[3]*2,z=d[2]+d[4]*2;const go=(tx,tz)=>{let guard=0;while((x!==tx||z!==tz)&&guard++<80){if(x!==tx)x+=Math.sign(tx-x);else z+=Math.sign(tz-z);
        if(Math.abs(x-cx)<=2&&Math.abs(z-cz)<=2)return;p(x,0,z,ID.PATH,"surface");if(guard===6&&i%2===0){p(x+1,0,z,ID.LAMP,"post");}}};
      if(Math.abs(d[3]))go(x,cz);else go(cx,z);go(cx,cz);});}});
  return {cx,cz,h:H0,S,n:doors.length,doors,desert};}

// ---------------- chunks ----------------
const CHUNKS=new Map(),EDITS={};const ck=(cx,cz)=>cx+","+cz,I=(x,y,z)=>x+z*CS+y*CS*CS;
function genChunk(cx,cz){const d=new Uint8Array(CS*CS*CH),X0=cx*CS,Z0=cz*CS,top=new Int16Array(CS*CS);
  for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const wx=X0+x,wz=Z0+z,h=Math.min(CH-14,heightAt(wx,wz)),bio=biome(wx,wz),beach=h<=SEA+1,high=h>62,snowy=bio==="snow"||h>58;top[x+z*CS]=h;
    for(let y=0;y<=Math.max(h,SEA);y++){let b;
      if(y===0)b=ID.BEDROCK;else if(y>h)b=y===SEA&&bio==="snow"?ID.ICE:ID.WATER;
      else if(y===h)b=high&&h<66?(h2(wx,wz)<.5?ID.STONE:ID.GRAVEL):beach?(bio==="snow"?ID.GRAVEL:ID.SAND):bio==="desert"?ID.SAND:snowy?ID.SNOW:ID.GRASS;
      else if(y>h-4)b=beach?(y>h-3?ID.SAND:ID.CLAY):bio==="desert"?(y>h-3?ID.SAND:ID.SANDSTONE):ID.DIRT;
      else{b=ID.STONE;const r=h3(wx,y,wz);
        if(y<52&&r<.011)b=ID.COALORE;else if(y<34&&r<.018)b=ID.IRONORE;else if(y<18&&r>.997)b=ID.GOLDORE;else if(y<13&&r>.9935&&r<=.997)b=ID.DIAMONDORE;
        else if(y<20&&r>.988&&r<=.9935)b=ID.RUBYORE;else if(y<30&&r>.983&&r<=.988)b=ID.LAPISORE;else if(high&&r>.978&&r<=.983)b=ID.EMERALDORE;
        else{const q=vn3(wx/9,y/7,wz/9);if(q>.8)b=[ID.GRANITE,ID.DIORITE,ID.ANDESITE,ID.GRAVEL][Math.floor(vn3(wx/40+9,y/30,wz/40)*4)%4];}}
      if(y>1&&y<h-2&&b!==ID.WATER){const a=vn3(wx/18,y/11,wz/18),c=vn3(wx/18+50,y/11,wz/18+50);if(Math.abs(a-.5)<.045&&Math.abs(c-.5)<.07)b=0;}   // winding caves
      d[I(x,y,z)]=b;}
    // grass, flowers, mushrooms, dead bushes
    if(h>SEA&&h<CH-2&&d[I(x,h+1,z)]===0){const r=h2(wx*3-11,wz*5+7),top0=d[I(x,h,z)];let p=0;
      if(top0===ID.GRASS){if(r<(bio==="plains"?.14:.07))p=ID.TALLGRASS;else if(r<.165)p=[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER][Math.floor(h2(wx,wz-3)*3)];else if(bio==="forest"&&r<.175)p=h2(wz,wx)<.5?ID.REDMUSHROOM:ID.BROWNMUSHROOM;else if(r>.9985)p=h2(wx+1,wz)<.5?ID.PUMPKIN:ID.MELON;}
      else if(top0===ID.SAND&&bio==="desert"&&r<.012)p=ID.DEADBUSH;if(p)d[I(x,h+1,z)]=p;}}
  for(let z=-2;z<CS+2;z++)for(let x=-2;x<CS+2;x++){const wx=X0+x,wz=Z0+z,bio=biome(wx,wz),kind=treeAt(wx,wz,bio);if(!kind)continue;const h=heightAt(wx,wz);if(h<=SEA+1||h>58||h>CH-16)continue;   // trees, also the leaves from trees next door
    const put=(px,py,pz,b,soft)=>{px-=X0;pz-=Z0;if(px<0||pz<0||px>=CS||pz>=CS||py<1||py>=CH)return;const k=I(px,py,pz);if(soft&&d[k]&&!BL[d[k]].plant)return;d[k]=b;};
    if(kind==="cactus"){const th=1+Math.floor(h2(wx,wz+9)*3);for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.CACTUS);continue;}
    const LOG=kind==="birch"?ID.BIRCHLOG:kind==="spruce"?ID.SPRUCELOG:ID.LOG,LEAF=kind==="birch"?ID.BIRCHLEAVES:kind==="spruce"?ID.SPRUCELEAVES:ID.LEAVES;
    const th=(kind==="birch"?5:kind==="spruce"?6:4)+Math.floor(h2(wx,wz+99)*3);
    if(kind==="spruce"){for(let ly=h+2;ly<=h+th+1;ly++){const rr=Math.max(0,Math.round((h+th+1-ly)*.5))-((ly-h)%2?0:1);for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(Math.abs(dx)+Math.abs(dz)>rr+1)continue;put(wx+dx,ly,wz+dz,LEAF,true);}}put(wx,h+th+1,wz,LEAF,true);put(wx,h+th+2,wz,LEAF,true);}
    else for(let ly=h+th-2;ly<=h+th+1;ly++){const rr=ly>h+th-1?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&h2(wx+dx,wz+dz+ly)<.6)continue;put(wx+dx,ly,wz+dz,LEAF,true);}}
    for(let k=1;k<=th;k++)put(wx,h+k,wz,LOG);put(wx,h,wz,ID.DIRT);}
  // villages that reach into this chunk
  const rx0=Math.floor((X0-40)/REG),rx1=Math.floor((X0+CS+40)/REG),rz0=Math.floor((Z0-40)/REG),rz1=Math.floor((Z0+CS+40)/REG);
  for(let rx=rx0;rx<=rx1;rx++)for(let rz=rz0;rz<=rz1;rz++){const v=villageIn(rx,rz);if(!v)continue;
    const p=(x,y,z,b,mode)=>{x-=X0;z-=Z0;if(x<0||z<0||x>=CS||z>=CS)return;
      if(mode==="surface"){const hh=top[x+z*CS];const k=I(x,hh,z),cur=d[k];if(cur===ID.GRASS||cur===ID.DIRT||cur===ID.SAND||cur===ID.SNOW||cur===ID.GRAVEL){d[k]=b;const up=I(x,hh+1,z);if(BL[d[up]].plant)d[up]=0;}return;}
      if(mode==="post"){const hh=top[x+z*CS];if(hh<=SEA||d[I(x,hh+1,z)]&&!BL[d[I(x,hh+1,z)]].plant)return;d[I(x,hh+1,z)]=ID.LOG;d[I(x,hh+2,z)]=ID.LOG;d[I(x,hh+3,z)]=b;return;}
      if(y<1||y>=CH)return;const k=I(x,y,z);if(mode===1&&d[k]&&!BL[d[k]].water&&!BL[d[k]].plant)return;d[k]=b;};
    for(const s of v.S){if(s.x1<X0||s.x0>=X0+CS||s.z1<Z0||s.z0>=Z0+CS)continue;if(s.path)continue;s.b(p);}
    for(const s of v.S)if(s.path&&!(s.x1<X0||s.x0>=X0+CS||s.z1<Z0||s.z0>=Z0+CS))s.b(p);}
  const e=EDITS[ck(cx,cz)];if(e)for(const k in e)d[+k]=e[k];
  const c={cx,cz,d,mesh:null,water:null,dirty:true};CHUNKS.set(ck(cx,cz),c);return c;}
const chunk=(cx,cz)=>CHUNKS.get(ck(cx,cz))||genChunk(cx,cz);
function get(x,y,z){if(y<0)return ID.BEDROCK;if(y>=CH)return 0;const cx=Math.floor(x/CS),cz=Math.floor(z/CS);return chunk(cx,cz).d[I(x-cx*CS,y,z-cz*CS)];}
function set(x,y,z,b){if(y<1||y>=CH)return;const cx=Math.floor(x/CS),cz=Math.floor(z/CS),c=chunk(cx,cz),lx=x-cx*CS,lz=z-cz*CS,k=I(lx,y,lz);c.d[k]=b;
  (EDITS[c.cx+","+c.cz]||(EDITS[c.cx+","+c.cz]={}))[k]=b;c.dirty=true;
  const near=(dx,dz)=>{const n=CHUNKS.get(ck(cx+dx,cz+dz));if(n)n.dirty=true;};if(lx===0)near(-1,0);if(lx===CS-1)near(1,0);if(lz===0)near(0,-1);if(lz===CS-1)near(0,1);
  if(!solid(b)){const up=get(x,y+1,z);if(BL[up].plant||up===ID.CACTUS&&!b){set(x,y+1,z,0);burst(x,y+1,z,up);if(MODE==="survival"&&dropOf(up))give(dropOf(up),1);}}   // flowers and cacti fall with what holds them
  saveSoon();}

// ---------------- making the chunk shapes (only faces you can see, with soft shadows in corners) ----------------
const FACES=[
 {n:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],t:1,l:.8},{n:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],t:1,l:.8},
 {n:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],t:0,l:1},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],t:2,l:.55},
 {n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],t:1,l:.9},{n:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],t:1,l:.9}];
const PLANT=[[[.15,0,.15],[.85,0,.85],[.85,1,.85],[.15,1,.15]],[[.85,0,.85],[.15,0,.15],[.15,1,.15],[.85,1,.85]],[[.15,0,.85],[.85,0,.15],[.85,1,.15],[.15,1,.85]],[[.85,0,.15],[.15,0,.85],[.15,1,.85],[.85,1,.15]]];
const UVC=[[0,0],[1,0],[1,1],[0,1]],AOL=[.45,.62,.8,1];
const matO=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.5,side:THREE.FrontSide});
const matW=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
const tileUV=t=>{const e=.4/256;return [(t%16)/16+e,1-(Math.floor(t/16)+1)/16+e,1/16-2*e];};
function buildMesh(c){const X0=c.cx*CS,Z0=c.cz*CS,O={p:[],u:[],c:[],i:[]},W={p:[],u:[],c:[],i:[]};
  const g=(x,y,z)=>(x>=0&&x<CS&&z>=0&&z<CS)?(y<0?ID.BEDROCK:y>=CH?0:c.d[I(x,y,z)]):get(X0+x,y,Z0+z);
  for(let y=0;y<CH;y++)for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const b=c.d[I(x,y,z)];if(!b)continue;const B=BL[b],wat=!!B.water;
    if(B.plant){const [tu,tv,ts]=tileUV(B.t[1]);for(const q of PLANT){const base=O.p.length/3;for(let v=0;v<4;v++){O.p.push(X0+x+q[v][0],y+q[v][1],Z0+z+q[v][2]);O.u.push(tu+UVC[v][0]*ts,tv+UVC[v][1]*ts);O.c.push(.95,.95,.95);}O.i.push(base,base+1,base+2,base,base+2,base+3);}continue;}
    for(let fi=0;fi<6;fi++){const F=FACES[fi],nb=g(x+F.n[0],y+F.n[1],z+F.n[2]);
      if(wat){if(nb===b||solid(nb)&&!BL[nb].see)continue;}else if(opaque(nb)||(nb===b&&B.see&&!B.leaf))continue;
      const A=wat?W:O,base=A.p.length/3;let t=B.t[F.t];if(B.front&&F.t===1&&fi!==4)t=TL[B.front];const [tu,tv,ts]=tileUV(t);const ao=[];
      const top=wat&&F.n[1]!==-1&&g(x,y+1,z)!==b?.88:1;const axs=[0,1,2].filter(k=>F.n[k]===0);
      for(let v=0;v<4;v++){const C=F.c[v];A.p.push(X0+x+C[0],y+(C[1]===1?top:0),Z0+z+C[2]);A.u.push(tu+UVC[v][0]*ts,tv+UVC[v][1]*ts);
        let a=3;if(!wat){const o=[x+F.n[0],y+F.n[1],z+F.n[2]],s=axs.map(k=>C[k]?1:-1);const p1=o.slice(),p2=o.slice(),p3=o.slice();p1[axs[0]]+=s[0];p2[axs[1]]+=s[1];p3[axs[0]]+=s[0];p3[axs[1]]+=s[1];
          const s1=opaque(g(...p1))?1:0,s2=opaque(g(...p2))?1:0,s3=opaque(g(...p3))?1:0;a=s1&&s2?0:3-(s1+s2+s3);}ao.push(a);
        const L=B.glow?1.15:F.l*AOL[a];A.c.push(L,L,L);}
      if(ao[0]+ao[2]<ao[1]+ao[3])A.i.push(base+1,base+2,base+3,base+1,base+3,base);else A.i.push(base,base+1,base+2,base,base+2,base+3);}}
  const mk=(A,m)=>{if(!A.i.length)return null;const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(A.p,3));G.setAttribute("uv",new THREE.Float32BufferAttribute(A.u,2));
    G.setAttribute("color",new THREE.Float32BufferAttribute(A.c,3));G.setIndex(A.i);G.computeBoundingSphere();const M=new THREE.Mesh(G,m);M.matrixAutoUpdate=false;scene.add(M);return M;};
  for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();c[k]=null;}
  c.mesh=mk(O,matO);c.water=mk(W,matW);if(c.water)c.water.renderOrder=1;c.dirty=false;}

// ---------------- the scene ----------------
const R=new THREE.WebGLRenderer({antialias:false,canvas:$("#view")});R.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.05,400);scene.add(cam);scene.fog=new THREE.Fog(0x9fd0ff,RD*CS*.55,RD*CS*.95);
const SKY=new THREE.Color(0x9fd0ff),NIGHT=new THREE.Color(0x0c1230);
const sun=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({color:0xfff2a0,fog:false}));const moon=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({color:0xe8ecff,fog:false}));scene.add(sun,moon);
const clouds=new THREE.Group();scene.add(clouds);{const cm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,fog:false});for(let i=0;i<40;i++){const w=8+Math.random()*16,d=6+Math.random()*12;const m=new THREE.Mesh(new THREE.BoxGeometry(w,2,d),cm);m.position.set((Math.random()-.5)*360,CH+8,(Math.random()-.5)*360);clouds.add(m);}}
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0x111111}));scene.add(outline);outline.visible=false;
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}addEventListener("resize",resize);resize();

// ---------------- breaking: cracks that grow, and bits that fly (2026-11-29, Barbara: "make breaking animation") ----------------
const CRACK=[];for(let s=0;s<10;s++){const c=document.createElement("canvas");c.width=c.height=16;const g=c.getContext("2d");let seed=7;const r=()=>((seed=(seed*16807)%2147483647)/2147483647);
  g.fillStyle="rgba(0,0,0,.75)";const lines=2+s;for(let k=0;k<lines;k++){let x=7+Math.floor(r()*3)-1,y=7+Math.floor(r()*3)-1;const dx=r()<.5?-1:1,dy=r()<.5?-1:1;const len=2+Math.floor((s+1)*.8);for(let i=0;i<len;i++){g.fillRect(x,y,1,1);if(r()<.6)x+=dx;else y+=dy;if(r()<.25){x+=dx;y-=dy;}}}
  const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;CRACK.push(t);}
const crackM=new THREE.MeshBasicMaterial({map:CRACK[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.002,1.002,1.002),crackM);crack.visible=false;scene.add(crack);
const BITS=[],bitG=new THREE.BoxGeometry(.11,.11,.11);
function burst(x,y,z,id,few){if(!BL[id]||!BL[id].t)return;const col=avgOf(id),n=few?3:14;for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(.75+Math.random()*.5)}));
    m.position.set(x+.2+Math.random()*.6,y+.2+Math.random()*.6,z+.2+Math.random()*.6);scene.add(m);BITS.push({m,v:new THREE.Vector3((Math.random()-.5)*3,1.5+Math.random()*3,(Math.random()-.5)*3),t:few?.35:.6+Math.random()*.4});}}
function stepBits(dt){for(let i=BITS.length-1;i>=0;i--){const b=BITS[i];b.t-=dt;b.v.y-=14*dt;const p=b.m.position;const nx=p.x+b.v.x*dt,ny=p.y+b.v.y*dt,nz=p.z+b.v.z*dt;
    if(solid(get(Math.floor(nx),Math.floor(ny),Math.floor(nz)))){b.v.multiplyScalar(.3);b.v.y=Math.abs(b.v.y)*.3;}else p.set(nx,ny,nz);b.m.scale.setScalar(Math.max(.2,Math.min(1,b.t*2)));
    if(b.t<=0){scene.remove(b.m);b.m.material.dispose();BITS.splice(i,1);}}}
// what you hold: the block in your hand (or your arm), swinging when you dig or build
const hand=new THREE.Group();cam.add(hand);hand.position.set(.62,-.52,-.95);const armM=new THREE.MeshBasicMaterial({color:0xe0b48a});const arm=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.6),armM);arm.position.set(.05,-.05,.15);arm.rotation.x=.3;hand.add(arm);
let held=null,heldId=-1,swing=0;const heldMat=new THREE.MeshBasicMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide,depthTest:false});hand.renderOrder=10;
function heldMesh(id){if(id===heldId)return;heldId=id;if(held){hand.remove(held);held.geometry.dispose();held=null;}arm.visible=!id||!BL[id]||!BL[id].t;if(arm.visible)return;
  const B=BL[id];let G;if(B.plant||B.item){G=new THREE.PlaneGeometry(.42,.42);const [tu,tv,ts]=tileUV(B.t[1]);const uv=G.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,tu+uv.getX(i)*ts,tv+uv.getY(i)*ts);}
  else{G=new THREE.BoxGeometry(.34,.34,.34);const uv=G.attributes.uv,ft=[1,1,0,2,1,1];for(let f=0;f<6;f++){const [tu,tv,ts]=tileUV(B.t[ft[f]]);for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,tu+uv.getX(i)*ts,tv+uv.getY(i)*ts);}}}
  held=new THREE.Mesh(G,heldMat);held.rotation.set(.1,.7,0);held.renderOrder=10;hand.add(held);}
arm.material.depthTest=false;arm.renderOrder=10;

// ---------------- villagers: they walk about their village and look at you when you come near ----------------
const VILLAGERS=[];const ROBES=[0x7a4a2a,0x3a6a3a,0x8a2a3a,0x2a4a8a,0xe8e0d0,0x5a3a7a];
function villagerMesh(seed){const g=new THREE.Group();const M=c=>new THREE.MeshBasicMaterial({color:c});const robe=M(ROBES[seed%ROBES.length]),skin=M([0xd8a07a,0xa86a4a,0xf0c8a0][seed%3]);
  const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);return b;};
  const legs=[box(.22,.7,.22,M(0x3a2a1a),-.12,.35,0),box(.22,.7,.22,M(0x3a2a1a),.12,.35,0)];box(.52,.8,.32,robe,0,1.1,0);box(.5,.5,.5,skin,0,1.75,0);box(.1,.18,.1,skin,0,1.68,-.3);
  box(.08,.06,.02,M(0x222222),-.12,1.82,-.26);box(.08,.06,.02,M(0x222222),.12,1.82,-.26);box(.56,.2,.24,robe,0,1.15,-.22);g.userData.legs=legs;scene.add(g);return g;}
function groundAt(x,y,z){for(let k=0;k<10;k++){if(solid(get(x,Math.floor(y)-1,z))&&!solid(get(x,Math.floor(y),z))&&!solid(get(x,Math.floor(y)+1,z)))return Math.floor(y);if(solid(get(x,Math.floor(y),z)))y++;else y--;}return null;}
let villT=0;
function stepVillagers(dt){villT-=dt;if(villT<=0){villT=1;const rx=Math.floor(P.x/REG),rz=Math.floor(P.z/REG);
    for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const v=villageIn(a,b);if(!v||v.people)continue;if(Math.hypot(v.cx-P.x,v.cz-P.z)>70)continue;v.people=[];
      for(let i=0;i<v.n+1;i++){const g=villagerMesh(Math.floor(h2(v.cx+i,v.cz)*1000));const x=v.cx+(i%2?3.5:-2.5),z=v.cz+(i%3)-1+.5;g.position.set(x,v.h+1,z);const o={g,v,tx:x,tz:z,t:0,walk:0};v.people.push(o);VILLAGERS.push(o);}}
    for(let i=VILLAGERS.length-1;i>=0;i--){const o=VILLAGERS[i];if(Math.hypot(o.v.cx-P.x,o.v.cz-P.z)>100){scene.remove(o.g);VILLAGERS.splice(i,1);o.v.people=null;}}}
  for(const o of VILLAGERS){const g=o.g,p=g.position;o.t-=dt;const dP=Math.hypot(P.x-p.x,P.z-p.z);
    if(dP<3.5){g.rotation.y=Math.atan2(-(P.x-p.x),-(P.z-p.z));o.walk=0;}
    else{if(o.t<=0||Math.hypot(o.tx-p.x,o.tz-p.z)<.4){const a=Math.random()*6.283,r=3+Math.random()*16;o.tx=o.v.cx+.5+Math.cos(a)*r;o.tz=o.v.cz+.5+Math.sin(a)*r;o.t=5+Math.random()*6;o.rest=Math.random()<.35?2+Math.random()*3:0;}
      if(o.rest>0){o.rest-=dt;o.walk=0;}else{const dx=o.tx-p.x,dz=o.tz-p.z,l=Math.hypot(dx,dz)||1,nx=p.x+dx/l*1.3*dt,nz=p.z+dz/l*1.3*dt;const gy=groundAt(Math.floor(nx),p.y,Math.floor(nz));
        if(gy===null||Math.abs(gy-p.y)>1.01||BL[get(Math.floor(nx),gy-1,Math.floor(nz))].water){o.t=0;o.walk=0;}else{p.x=nx;p.z=nz;p.y+=(gy-p.y)*Math.min(1,dt*10);g.rotation.y=Math.atan2(-dx,-dz);o.walk+=dt*7;}}}
    const s=Math.sin(o.walk)*.5;g.userData.legs[0].rotation.x=s;g.userData.legs[1].rotation.x=-s;
    // you can't walk through them either
    if(dP<.65&&Math.abs(P.y-p.y)<1.6){const l=dP||1;P.x=p.x+(P.x-p.x)/l*.65;P.z=p.z+(P.z-p.z)/l*.65;}}}

// ---------------- you ----------------
const P={x:.5,y:60,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,inWater:false},HW=.3,PH=1.8,EYE=1.62;
let MODE="survival",SEL=0;const HOT=[0,0,0,0,0,0,0,0,0];const INV={};
const keys={};let locked=false,playing=false,clock=.3,lastSpace=0;
const boxHit=(x,y,z)=>{for(let bx=Math.floor(x-HW);bx<=Math.floor(x+HW);bx++)for(let by=Math.floor(y);by<=Math.floor(y+PH-.001);by++)for(let bz=Math.floor(z-HW);bz<=Math.floor(z+HW);bz++)if(solid(get(bx,by,bz)))return true;return false;};
function spawn(){let x=.5,z=.5;
  // start next to a village when there is one nearby
  let best=null;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const v=villageIn(a,b);if(v&&(!best||Math.hypot(v.cx,v.cz)<Math.hypot(best.cx,best.cz)))best=v;}
  if(best){x=best.cx+.5;z=best.cz-5.5;}else for(let k=0;k<200;k++){const h=heightAt(Math.floor(x),Math.floor(z));if(h>SEA+1)break;x+=17;z+=11;}
  P.x=x;P.z=z;P.y=heightAt(Math.floor(x),Math.floor(z))+1.01;while(boxHit(P.x,P.y,P.z))P.y++;P.vx=P.vy=P.vz=0;P.yaw=best?Math.PI:0;}
function step(dt){const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);const sp=(P.fly?11:keys.ShiftLeft||keys.ShiftRight?5.6:4.3)*(P.inWater&&!P.fly?.55:1);
  const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);let mx=(-sx*fw+cz*st),mz=(-cz*fw-sx*st);const l=Math.hypot(mx,mz)||1;mx=mx/l*sp*(fw||st?1:0);mz=mz/l*sp*(fw||st?1:0);
  const k=P.ground||P.fly?1:.35;P.vx+=(mx-P.vx)*Math.min(1,dt*10*k);P.vz+=(mz-P.vz)*Math.min(1,dt*10*k);
  const head=get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z)),feet=get(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z));P.inWater=BL[feet].water||BL[head].water;
  if(P.fly){P.vy=((keys.Space?1:0)-(keys.ShiftLeft||keys.ShiftRight?1:0))*9;}
  else if(P.inWater){P.vy=Math.max(-3,P.vy-9*dt);if(keys.Space)P.vy=Math.min(4,P.vy+22*dt);}
  else{P.vy-=28*dt;if(keys.Space&&P.ground){P.vy=8.6;P.ground=false;}}
  P.vy=Math.max(-50,P.vy);
  const mv=(ax,d)=>{if(!d)return;const n=Math.ceil(Math.abs(d)/.4),s=d/n;for(let i=0;i<n;i++){const o={x:P.x,y:P.y,z:P.z};o[ax]+=s;if(boxHit(o.x,o.y,o.z)){if(ax==="y"){if(s<0)P.ground=true;P.vy=0;}else P[ax==="x"?"vx":"vz"]=0;return;}P[ax]=o[ax];}};
  P.ground=false;mv("x",P.vx*dt);mv("z",P.vz*dt);mv("y",P.vy*dt);
  if(P.y<-20)spawn();}

// ---------------- looking at a block ----------------
function aim(){const dx=-Math.sin(P.yaw)*Math.cos(P.pitch),dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*Math.cos(P.pitch);let x=P.x,y=P.y+EYE,z=P.z;
  let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
  const tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);let tx=dx?((sx>0?ix+1-x:x-ix)*tdx):Infinity,ty=dy?((sy>0?iy+1-y:y-iy)*tdy):Infinity,tz=dz?((sz>0?iz+1-z:z-iz)*tdz):Infinity;let n=[0,0,0],t=0;
  while(t<6){const b=get(ix,iy,iz);if(b&&!BL[b].water)return {x:ix,y:iy,z:iz,n,b};
    if(tx<ty&&tx<tz){ix+=sx;t=tx;tx+=tdx;n=[-sx,0,0];}else if(ty<tz){iy+=sy;t=ty;ty+=tdy;n=[0,-sy,0];}else{iz+=sz;t=tz;tz+=tdz;n=[0,0,-sz];}}return null;}

// ---------------- digging and building ----------------
let target=null,dig={t:0,at:"",bit:0},mouseL=false;
const AC=window.AudioContext?new AudioContext():null;
function pop(f,len,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  n.buffer=b;const fl=AC.createBiquadFilter();fl.frequency.value=f;const g=AC.createGain();g.gain.value=vol||.3;n.connect(fl);fl.connect(g);g.connect(AC.destination);n.start();}
const soundOf=id=>{const n=BL[id].n;return /Glass|Ice/.test(n)?2400:/Leaves|Grass|flower|mushroom|Sapling|bush|Wheat|Hay|wool/i.test(n)?1400:/Sand|Dirt|Gravel|Snow|Path|Farmland|Clay/.test(n)?700:/Log|Planks|table|shelf|Pumpkin|Melon|Cactus/.test(n)?500:300;};
function count(id){return MODE==="creative"?Infinity:(INV[id]||0);}
const dropOf=id=>BL[id].drop===null?(id===ID.TALLGRASS&&Math.random()<.12?ID.WHEAT:0):(BL[id].drop||id);
function give(id,n){if(!id)return;INV[id]=(INV[id]||0)+n;if(!HOT.includes(id)){const e=HOT.findIndex(h=>!h||!count(h));if(e>=0)HOT[e]=id;}hud();saveSoon();}
function breakIt(t){const B=BL[t.b];if(B.hard===Infinity)return;set(t.x,t.y,t.z,0);burst(t.x,t.y,t.z,t.b);pop(soundOf(t.b),.14,.35);swing=1;
  // water flows into the hole from beside or above
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])if(BL[get(t.x+a,t.y+b,t.z+c)].water&&t.y<=SEA){set(t.x,t.y,t.z,ID.WATER);break;}
  if(MODE==="survival")give(dropOf(t.b),1);}
function place(){if(!target)return;const id=HOT[SEL];if(!id||count(id)<1||BL[id].item)return;const x=target.x+target.n[0],y=target.y+target.n[1],z=target.z+target.n[2];const cur=get(x,y,z);if(cur&&!BL[cur].water&&!BL[cur].plant)return;
  if(BL[id].plant&&!solid(get(x,y-1,z)))return;
  if(solid(id)&&x+1>P.x-HW&&x<P.x+HW&&z+1>P.z-HW&&z<P.z+HW&&y+1>P.y&&y<P.y+PH)return;
  if(solid(id)&&VILLAGERS.some(o=>Math.abs(o.g.position.x-(x+.5))<.8&&Math.abs(o.g.position.z-(z+.5))<.8&&o.g.position.y<y+1&&o.g.position.y+1.9>y))return;
  set(x,y,z,id);pop(soundOf(id)*.8,.08,.3);burst(x,y,z,id,true);swing=1;if(MODE==="survival"){INV[id]--;hud();}}

// ---------------- making things (Survival) ----------------
const RC=(make,n,...need)=>({make:ID[make],n,need:need.map(([k,c])=>[ID[k],c])});
const RECIPES=[
 RC("PLANKS",4,["LOG",1]),RC("BIRCHPLANKS",4,["BIRCHLOG",1]),RC("SPRUCEPLANKS",4,["SPRUCELOG",1]),RC("CRAFTINGTABLE",1,["PLANKS",4]),RC("BOOKSHELF",1,["PLANKS",4]),
 RC("FURNACE",1,["COBBLESTONE",8]),RC("STONEBRICKS",4,["STONE",4]),RC("MOSSYCOBBLESTONE",1,["COBBLESTONE",1],["LEAVES",1]),RC("SANDSTONE",1,["SAND",4]),
 RC("GLASS",2,["SAND",2],["COAL",1]),RC("BRICK",2,["CLAY",2],["COAL",1]),RC("TERRACOTTA",2,["CLAY",2],["SAND",1]),RC("LAMP",2,["GLASS",1],["COAL",1]),
 RC("IRONBLOCK",1,["IRONORE",3],["COAL",1]),RC("GOLDBLOCK",1,["GOLDORE",3],["COAL",1]),RC("DIAMONDBLOCK",1,["DIAMOND",4]),RC("RUBYBLOCK",1,["RUBYORE",3],["COAL",1]),
 RC("LAPISBLOCK",1,["LAPISORE",3],["COAL",1]),RC("EMERALDBLOCK",1,["EMERALDORE",3],["COAL",1]),RC("HAYBALE",1,["WHEAT",6]),RC("OBSIDIAN",1,["ICE",2],["COAL",2]),
 RC("WHITEWOOL",1,["LEAVES",4]),RC("REDWOOL",1,["WHITEWOOL",1],["REDFLOWER",1]),RC("YELLOWWOOL",1,["WHITEWOOL",1],["YELLOWFLOWER",1]),RC("BLUEWOOL",1,["WHITEWOOL",1],["BLUEFLOWER",1]),
 RC("GREENWOOL",1,["WHITEWOOL",1],["CACTUS",1]),RC("BLACKWOOL",1,["WHITEWOOL",1],["COAL",1]),RC("PURPLEWOOL",1,["WHITEWOOL",1],["LAPISORE",1]),RC("ORANGEWOOL",1,["WHITEWOOL",1],["PUMPKIN",1]),
 RC("PINKWOOL",2,["WHITEWOOL",2],["REDFLOWER",1]),RC("PATH",2,["DIRT",2]),RC("ICE",1,["SNOW",4])];
function openBag(){const b=$("#bag");b.classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();let h="";
  if(MODE==="creative"){h+=`<h2>All blocks</h2><p class="tip">Tap a block to put it in your hand (slot ${SEL+1}).</p><div class="grid">`;BL.forEach((B,i)=>{if(!i||B.water)return;h+=`<button class="cell" data-pick="${i}" title="${B.n}"><img src="${iconOf(i)}"><span>${B.n}</span></button>`;});h+="</div>";}
  else{h+=`<h2>Your bag</h2><p class="tip">Tap a block to put it in your hand (slot ${SEL+1}).</p><div class="grid">`;let any=false;for(const id in INV){if(INV[id]<1)continue;any=true;h+=`<button class="cell" data-pick="${id}"><img src="${iconOf(+id)}"><span>${BL[id].n}</span><b>${INV[id]}</b></button>`;}
    if(!any)h+=`<p class="tip">Empty — dig some blocks!</p>`;h+=`</div><h2>Make</h2><p class="tip">Bright ones you can make now.</p><div class="recipes">`;
    RECIPES.map((r,i)=>[r,i,r.need.every(([id,n])=>count(id)>=n)]).sort((a,b)=>b[2]-a[2]).forEach(([r,i,ok])=>{h+=`<button class="rec${ok?"":" no"}" data-rec="${i}"><img src="${iconOf(r.make)}"> ${r.n} ${BL[r.make].n} ← ${r.need.map(([id,n])=>`${n} ${BL[id].n}`).join(" + ")}</button>`;});h+="</div>";}
  h+=`<button id="bagClose">Back to the game (E)</button>`;$("#bagIn").innerHTML=h;}
$("#bag").addEventListener("click",e=>{const t=e.target.closest("[data-pick],[data-rec],#bagClose");if(!t)return;
  if(t.id==="bagClose"){closeBag();return;}
  if(t.dataset.pick){HOT[SEL]=+t.dataset.pick;hud();openBag();return;}
  const r=RECIPES[+t.dataset.rec];const need={};r.need.forEach(([id,n])=>need[id]=(need[id]||0)+n);if(!Object.entries(need).every(([id,n])=>count(+id)>=n)){t.classList.add("shake");setTimeout(()=>t.classList.remove("shake"),300);return;}
  for(const id in need)INV[id]-=need[id];give(r.make,r.n);pop(1500,.1,.25);openBag();});
const closeBag=()=>{$("#bag").classList.add("hidden");lock();};
const bagOpen=()=>!$("#bag").classList.contains("hidden");

// ---------------- the screen ----------------
function hud(){$("#hot").innerHTML=HOT.map((id,i)=>{const c=id?count(id):0;return `<div class="slot${i===SEL?" on":""}">${id&&c>0?`<img src="${iconOf(id)}">${MODE==="survival"?`<b>${c}</b>`:""}`:""}<i>${i+1}</i></div>`;}).join("");
  const id=HOT[SEL];$("#held").textContent=id&&count(id)>0?BL[id].n:"";heldMesh(id&&count(id)>0?id:0);}
function lock(){if(!playing)return;const c=$("#view");if(c.requestPointerLock)c.requestPointerLock();}
document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===$("#view");$("#pause").classList.toggle("hidden",locked||!playing||bagOpen());});
$("#view").addEventListener("mousedown",e=>{if(!playing)return;if(!locked){lock();return;}if(e.button===0){mouseL=true;swing=1;if(MODE==="creative"&&target)breakIt(target);}if(e.button===2)place();});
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
function save(){saveT=0;if(!playing)return;try{localStorage.setItem("blockwild.world",JSON.stringify({seed:SEED,mode:MODE,edits:EDITS,inv:INV,hot:HOT,clock,v:2,p:{x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),yaw:+P.yaw.toFixed(3),pitch:+P.pitch.toFixed(3),fly:P.fly}}));}catch(e){$("#held").textContent="Your world is too big to save on this device!";}}
addEventListener("beforeunload",save);setInterval(save,15000);
function loadSaved(){try{return JSON.parse(localStorage.getItem("blockwild.world")||"null");}catch(e){return null;}}
function clearWorld(){CHUNKS.forEach(c=>{for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();}});CHUNKS.clear();VCACHE.clear();VILLAGERS.forEach(o=>scene.remove(o.g));VILLAGERS.length=0;
  for(const k in EDITS)delete EDITS[k];for(const k in INV)delete INV[k];}
function start(saved,mode){clearWorld();if(saved){SEED=saved.seed|0||1;MODE=saved.mode==="creative"?"creative":"survival";Object.assign(EDITS,saved.edits||{});Object.assign(INV,saved.inv||{});
    if(Array.isArray(saved.hot))saved.hot.slice(0,9).forEach((v,i)=>HOT[i]=BL[v]?v:0);clock=+saved.clock||.3;const p=saved.p||{};spawn();if(Number.isFinite(p.x)){Object.assign(P,{x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,pitch:p.pitch||0,fly:!!p.fly&&MODE==="creative"});}}
  else{SEED=1+Math.floor(Math.random()*1e9);MODE=mode;clock=.3;P.fly=false;HOT.splice(0,9,...(mode==="creative"?[ID.GRASS,ID.STONEBRICKS,ID.PLANKS,ID.LOG,ID.GLASS,ID.BRICK,ID.REDFLOWER,ID.LAMP,ID.DIAMONDBLOCK]:[0,0,0,0,0,0,0,0,0]));P.pitch=0;spawn();}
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
  if(playing){if(!bagOpen())step(dt);loadChunks();stepVillagers(dt);stepBits(dt);clock=(clock+dt/600)%1;
    target=(locked||window.__bwFree)?aim():null;outline.visible=!!target;if(target)outline.position.set(target.x+.5,target.y+.5,target.z+.5);
    if(mouseL&&target&&MODE==="survival"){const k=target.x+","+target.y+","+target.z;if(dig.at!==k){dig.at=k;dig.t=0;}dig.t+=dt;const need=Math.max(.05,BL[target.b].hard);
      const stage=Math.min(9,Math.floor(dig.t/need*10));crack.visible=need>.1;crackM.map=CRACK[stage];crack.position.set(target.x+.5,target.y+.5,target.z+.5);swing=Math.max(swing,.6);
      dig.bit-=dt;if(dig.bit<=0){dig.bit=.22;burst(target.x,target.y,target.z,target.b,true);pop(soundOf(target.b),.05,.15);}
      if(dig.t>=need){breakIt(target);dig.t=0;dig.at="";crack.visible=false;}}else{crack.visible=false;if(!mouseL)dig.t=0;}
    swing=Math.max(0,swing-dt*3.5);const sw=Math.sin(swing*Math.PI);hand.rotation.set(-sw*.9,sw*.3,0);hand.position.set(.62-sw*.15,-.52+Math.sin(now/300)*.008*(Math.hypot(P.vx,P.vz)>1?3:1)-sw*.08,-.95+sw*.1);}
  hand.visible=playing&&!bagOpen();
  const sunA=clock*Math.PI*2,day=Math.max(0,Math.min(1,Math.sin(sunA)*3+.5));const L=.22+.78*day;
  matO.color.setScalar(L);matW.color.setScalar(L);heldMat.color.setScalar(Math.max(.5,L));const sky=NIGHT.clone().lerp(SKY,day);scene.background=sky;scene.fog.color.copy(sky);
  cam.position.set(P.x,P.y+EYE,P.z);cam.rotation.set(P.pitch,P.yaw,0,"YXZ");
  sun.position.set(P.x+Math.cos(sunA)*160,P.y+Math.sin(sunA)*160,P.z+40);sun.lookAt(cam.position);moon.position.set(P.x-Math.cos(sunA)*160,P.y-Math.sin(sunA)*160,P.z-40);moon.lookAt(cam.position);
  clouds.position.set(Math.floor(P.x/360)*360+(now/1000*1.2)%360,0,Math.floor(P.z/360)*360);
  const under=BL[get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))].water;$("#under").classList.toggle("hidden",!under);
  $("#pos").textContent=`${Math.floor(P.x)}, ${Math.floor(P.y)}, ${Math.floor(P.z)}`;
  R.render(scene,cam);}
requestAnimationFrame(frame);
window.__bw={P,get,set,heightAt,biome,villageIn,CHUNKS,INV,HOT,start,openBag,aim,ID,BL,VILLAGERS,BITS,crack,get MODE(){return MODE;},get SEL(){return SEL;},breakIt,place,count,
  digAt:(t,s)=>{target=t;mouseL=true;setTimeout(()=>{mouseL=false;},s*1000);},setTarget:t=>{target=t;}};
})();
