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
// tools, food, torches, beds, chests (2026-11-29, Barbara: "add animals and monsters at night ... and more minecraft to it")
const TIER=[[34,50,52],[0,0,58],[0,0,86],[180,75,60]];
const handle=px=>{for(let k=0;k<9;k++){px(2+k,13-k,hsl(30,45,30));px(3+k,13-k,hsl(30,45,40));}};
const toolTile=(kind,tr)=>(px)=>{const [h,s,l]=TIER[tr],c=d=>hsl(h,s,l+d);
  if(kind==="sword"){for(let k=0;k<10;k++){px(5+k,10-k,c(12));px(6+k,10-k,c(0));px(5+k,11-k,c(-16));}for(let k=-2;k<=2;k++)px(4+k,10+k,hsl(30,40,26));px(2,13,hsl(30,45,30));px(3,12,hsl(30,45,38));px(1,14,c(-10));return;}
  handle(px);
  if(kind==="pick"){[[3,2],[4,2],[5,2],[6,2],[7,2],[8,3],[9,3],[10,4],[11,5],[12,6],[12,7],[13,8],[13,9],[13,10],[13,11]].forEach(([x,y],i)=>{px(x,y,c(10));px(x,y+1,c(-8));if(i>3&&i<10)px(x-1,y+1,c(-2));});}
  if(kind==="axe"){for(let x=8;x<14;x++)for(let y=1;y<8;y++){if(x+y<10||(x>11&&y>5))continue;px(x,y,x===13||y===1?c(14):c(-4+((x+y)%3)*4));}}
  if(kind==="shovel"){for(let x=8;x<15;x++)for(let y=0;y<8;y++){const d=Math.abs(x-11.5)+Math.abs(y-3.5);if(d<=3.6)px(x,y,d<1.5?c(10):c(-4));}}};
["pick","axe","shovel","sword"].forEach(k=>[0,1,2,3].forEach(tr=>tile(`${k}_${tr}`,toolTile(k,tr))));
const blob=(cx,cy,rx,ry,col)=>px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;if(d<1)px(x,y,col(d,x,y));}};
tile("stick",px=>{for(let k=0;k<11;k++){px(3+k,13-k,hsl(30,45,32));px(4+k,13-k,hsl(30,45,42));}});
tile("iron_ingot",px=>{for(let y=6;y<12;y++)for(let x=2+(11-y)/2;x<14-(11-y)/2;x++)px(Math.floor(x),y,hsl(0,0,y===6?95:y>9?62:80));});
tile("apple",px=>{blob(8,9.5,5.5,5,(d,x,y)=>hsl(0,75,x<6&&y<8?62:d>.7?34:46))(px);px(8,3,hsl(30,40,28));px(8,4,hsl(30,40,28));px(9,3,hsl(110,55,40));px(10,2,hsl(110,55,40));});
tile("bread",blob(8,9,6.8,3.8,(d,x,y)=>y<8&&(x%4===1)?hsl(30,55,40):hsl(35,60,d>.6?44:56)));
const meat=(h,s,l)=>blob(8,8.5,6,4.5,(d,x,y)=>((x*3+y*5)%11===0)||d>.8?hsl(h,s*.3,l+28):hsl(h,s,l+(d>.5?-6:0)));
tile("raw_beef",meat(355,65,48));tile("steak",meat(20,45,30));tile("raw_pork",meat(350,70,70));tile("cooked_pork",meat(25,55,44));tile("raw_mutton",meat(355,50,56));tile("cooked_mutton",meat(15,40,36));
const drum=(h,s,l)=>px=>{blob(6.5,6.5,4.5,4,(d)=>hsl(h,s,l+(d>.6?-8:0)))(px);for(let k=0;k<5;k++)px(9+k,9+k,hsl(40,20,92));px(14,13,hsl(40,20,92));px(13,14,hsl(40,20,92));};
tile("raw_chicken",drum(30,45,82));tile("cooked_chicken",drum(28,60,42));
tile("melon_slice",px=>{for(let y=4;y<14;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-8,y-4);if(d<7.5&&y>=4)px(x,y,d>6.3?hsl(110,55,30):d>5.6?hsl(90,50,70):((x+y)%5===0&&d<5)?hsl(0,0,10):hsl(355,75,55));}});
tile("bone",px=>{for(let k=0;k<9;k++){px(4+k,12-k,hsl(45,20,92));px(4+k,11-k,hsl(45,20,82));}[[3,12],[3,13],[4,13],[12,3],[13,3],[13,4]].forEach(([x,y])=>px(x,y,hsl(45,20,95)));});
tile("string",px=>{for(let x=1;x<15;x++){const y=Math.round(8+Math.sin(x*.9)*3);px(x,y,hsl(0,0,92));}});
tile("torch",px=>{for(let y=6;y<16;y++){px(7,y,hsl(30,45,30));px(8,y,hsl(30,45,40));}[[7,5,55],[8,5,55],[7,4,62],[8,4,70],[7,3,75],[8,3,68],[7,2,80],[8,6,50]].forEach(([x,y,l])=>px(x,y,hsl(l>70?52:35,100,l)));});
tile("bed_top",each((px,r,x,y)=>px(x,y,y<5?J(0,0,94,4,r):(x===0||x===15)?hsl(0,60,32):J(0,65,45,8,r))));
tile("bed_side",each((px,r,x,y)=>px(x,y,y<7?J(0,65,45,8,r):y<11?J(34,50,48,8,r):((x<3||x>12)?hsl(34,50,36):"rgba(0,0,0,0)"))));
tile("chest_side",each((px,r,x,y)=>px(x,y,(y===6||y===7)?hsl(30,40,20):(x>=7&&x<=8&&y>=5&&y<=9)?hsl(0,0,75):(x===0||x===15||y===0||y===15)?hsl(30,45,24):J(32,50,40,8,r))));
tile("chest_top",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(30,45,24):J(32,50,42,8,r))));
tile("boneblock_side",each((px,r,x,y)=>px(x,y,x%4===0?J(45,20,74,4,r):J(45,25,88,5,r))));tile("boneblock_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,Math.floor(d)%3===0?J(45,20,74,4,r):J(45,25,88,5,r));}));
const ARMC=[[25,50,40],[0,0,80],[180,70,60]];
const armTile=(piece,tr)=>(px)=>{const [h,s,l]=ARMC[tr],c=d=>hsl(h,s,l+d);const on=(x,y)=>{if(piece==="helmet")return y>=3&&y<=10&&x>=3&&x<=12&&(y<=5||x<=4||x>=11);
    if(piece==="chestplate")return (y>=2&&y<=14&&x>=3&&x<=12&&!(y<=3&&x>=6&&x<=9))||(y>=2&&y<=7&&(x<=2&&x>=0||x>=13&&x<=15));
    if(piece==="leggings")return (y>=2&&y<=5&&x>=3&&x<=12)||(y>=6&&y<=14&&((x>=3&&x<=6)||(x>=9&&x<=12)));return y>=8&&y<=13&&((x>=1&&x<=6)||(x>=9&&x<=14))&&!(y<=10&&(x===1||x===14));};
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(on(x,y))px(x,y,on(x-1,y)&&on(x,y-1)?(on(x+1,y)&&on(x,y+1)?c(0):c(-18)):c(18));};
["helmet","chestplate","leggings","boots"].forEach(pc=>[0,1,2].forEach(tr=>tile(`${pc}_${tr}`,armTile(pc,tr))));
tile("leather",blob(8,8,6,5,(d,x,y)=>hsl(25,50,(x+y)%5===0?30:38+(d>.7?-6:0))));
tile("gold_ingot",px=>{for(let y=6;y<12;y++)for(let x=2+(11-y)/2;x<14-(11-y)/2;x++)px(Math.floor(x),y,hsl(48,90,y===6?80:y>9?42:58));});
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
 {n:"Pumpkin",tex:["pumpkin_top","pumpkin_side","pumpkin_top"],hard:.9},{n:"Melon",tex:["melon_top","melon_side","melon_top"],hard:.9,drop:"Melon slice",dropN:3},{n:"Hay bale",tex:["hay_top","hay_side","hay_top"],hard:.5},
 {n:"Crafting table",tex:["table_top","table_side","oak_planks"],hard:1.2},{n:"Furnace",tex:["furnace_top","furnace_front","furnace_top"],hard:2,front:"furnace_side"},
 {n:"Terracotta",tex:"terracotta",hard:1.4},{n:"Stone bricks",tex:"stone_bricks",hard:1.8},{n:"Sandstone",tex:["sandstone_top","sandstone_side","sandstone_top"],hard:1},
 {n:"Path",tex:["path_top","path_side","dirt"],hard:.5,drop:"Dirt"},
 {n:"Green wool",tex:"wool_green",hard:.7},{n:"Black wool",tex:"wool_black",hard:.7},{n:"Purple wool",tex:"wool_purple",hard:.7},{n:"Orange wool",tex:"wool_orange",hard:.7},{n:"Pink wool",tex:"wool_pink",hard:.7},
 {n:"Farmland",tex:["farmland","dirt","dirt"],hard:.5,drop:"Dirt"},
 {n:"Tall grass",tex:"tallgrass",hard:0,plant:true,drop:null},{n:"Red flower",tex:"flower_red",hard:0,plant:true},{n:"Yellow flower",tex:"flower_yellow",hard:0,plant:true},
 {n:"Blue flower",tex:"flower_blue",hard:0,plant:true},{n:"Red mushroom",tex:"mushroom_red",hard:0,plant:true},{n:"Brown mushroom",tex:"mushroom_brown",hard:0,plant:true},
 {n:"Sapling",tex:"sapling",hard:0,plant:true},{n:"Dead bush",tex:"deadbush",hard:0,plant:true,drop:null},{n:"Wheat",tex:"wheat",hard:0,plant:true},
];
// 2026-11-29 tools, food and more (added at the end so old worlds keep their blocks)
BL.push({n:"Stick",tex:"stick",item:true});
["Wooden","Stone","Iron","Diamond"].forEach((w,tr)=>[["pickaxe","pick"],["axe","axe"],["shovel","shovel"],["sword","sword"]].forEach(([nm,k])=>BL.push({n:`${w} ${nm}`,tex:`${k}_${tr}`,item:true,tool:k,tier:tr+1})));
BL.push({n:"Iron ingot",tex:"iron_ingot",item:true},{n:"Apple",tex:"apple",item:true,food:4},{n:"Bread",tex:"bread",item:true,food:5},
 {n:"Raw beef",tex:"raw_beef",item:true,food:3},{n:"Steak",tex:"steak",item:true,food:8},{n:"Raw pork",tex:"raw_pork",item:true,food:3},{n:"Cooked pork",tex:"cooked_pork",item:true,food:8},
 {n:"Raw chicken",tex:"raw_chicken",item:true,food:2},{n:"Cooked chicken",tex:"cooked_chicken",item:true,food:6},{n:"Raw mutton",tex:"raw_mutton",item:true,food:2},{n:"Cooked mutton",tex:"cooked_mutton",item:true,food:6},
 {n:"Melon slice",tex:"melon_slice",item:true,food:2},{n:"Bone",tex:"bone",item:true},{n:"String",tex:"string",item:true},
 {n:"Torch",tex:"torch",hard:0,plant:true,glow:true},{n:"Bed",tex:["bed_top","bed_side","oak_planks"],hard:.4,see:true},{n:"Chest",tex:["chest_top","chest_side","chest_top"],hard:1},
 {n:"Bone block",tex:["boneblock_top","boneblock_side","boneblock_top"],hard:1.5});
BL.push({n:"Leather",tex:"leather",item:true},{n:"Gold ingot",tex:"gold_ingot",item:true});
["Leather","Iron","Diamond"].forEach((w,tr)=>["helmet","chestplate","leggings","boots"].forEach((pc,slot)=>BL.push({n:`${w} ${pc}`,tex:`${pc}_${tr}`,item:true,armor:{slot,tier:tr+1,pts:[[1,3,2,1],[2,6,5,2],[3,8,6,3]][tr][slot]}})));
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
  const lights=[];for(let k=0;k<d.length;k++)if(d[k]===ID.LAMP||d[k]===ID.TORCH)lights.push([X0+k%CS,Math.floor(k/(CS*CS)),Z0+Math.floor(k/CS)%CS]);
  const c={cx,cz,d,mesh:null,water:null,dirty:true,lights};CHUNKS.set(ck(cx,cz),c);return c;}
const chunk=(cx,cz)=>CHUNKS.get(ck(cx,cz))||genChunk(cx,cz);
function get(x,y,z){if(y<0)return ID.BEDROCK;if(y>=CH)return 0;const cx=Math.floor(x/CS),cz=Math.floor(z/CS);return chunk(cx,cz).d[I(x-cx*CS,y,z-cz*CS)];}
function set(x,y,z,b){if(y<1||y>=CH)return;const cx=Math.floor(x/CS),cz=Math.floor(z/CS),c=chunk(cx,cz),lx=x-cx*CS,lz=z-cz*CS,k=I(lx,y,lz);const old=c.d[k];c.d[k]=b;
  if(old===ID.LAMP||old===ID.TORCH)c.lights=(c.lights||[]).filter(L=>L[0]!==x||L[1]!==y||L[2]!==z);if(b===ID.LAMP||b===ID.TORCH)(c.lights||(c.lights=[])).push([x,y,z]);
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
let held=null,heldShown=-1,swing=0;const heldMat=new THREE.MeshBasicMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide,depthTest:false});hand.renderOrder=10;
function heldMesh(id){if(id===heldShown)return;heldShown=id;if(held){hand.remove(held);held.geometry.dispose();held=null;}arm.visible=!id||!BL[id]||!BL[id].t;if(arm.visible)return;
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
let MODE="survival",SEL=0;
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

// ---------------- health, hunger, falling, air (Survival) ----------------
const ME={hp:20,food:20,exh:0,regen:0,starve:0,air:10,drownT:0,iframe:0,peak:null,dead:false,spawn:null,atkCool:0};
let MONSTERS=true;try{MONSTERS=localStorage.getItem("blockwild.monsters")!=="0";}catch(e){}
const survival=()=>MODE==="survival";
function toast(t,ms){const el=$("#toast");el.textContent=t;el.classList.remove("hidden");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.add("hidden"),ms||3000);}
function tone(f1,f2,len,type,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||"sine";o.frequency.setValueAtTime(f1,t);o.frequency.linearRampToValueAtTime(f2,t+len);
  g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+len+.02);}
function hurtMe(n,fx,fz,why){if(!survival()||ME.dead||ME.iframe>0)return;if(fx!==undefined)n=Math.max(1,Math.round(n*(1-armorPts()*.04)));ME.hp=Math.max(0,ME.hp-n);ME.iframe=.5;ME.why=why||"";tone(320,140,.18,"square",.12);
  const f=$("#hurt");f.classList.remove("hidden");f.style.opacity=.55;setTimeout(()=>f.style.opacity=0,120);
  if(fx!==undefined){const l=Math.hypot(fx,fz)||1;P.vx+=fx/l*6;P.vz+=fz/l*6;P.vy=Math.max(P.vy,4.5);}
  if(ME.hp<=0)die();bars();}
function die(){ME.dead=true;mouseL=false;if(document.exitPointerLock)document.exitPointerLock();$("#deadWhy").textContent=ME.why||"";$("#dead").classList.remove("hidden");tone(300,80,.8,"sawtooth",.1);}
function respawn(){ME.dead=false;ME.hp=20;ME.food=20;ME.air=10;ME.exh=0;$("#dead").classList.add("hidden");const s=ME.spawn;if(s){P.x=s.x+.5;P.z=s.z+.5;P.y=s.y+1;while(boxHit(P.x,P.y,P.z))P.y++;}else spawn();P.vx=P.vy=P.vz=0;ME.peak=null;bars();lock();}
function eat(id){if(ME.food>=20){toast("You're full!");return false;}ME.food=Math.min(20,ME.food+BL[id].food);ME.exh=0;takeHeld(1);bars();tone(500,300,.12,"triangle",.1);setTimeout(()=>tone(450,280,.12,"triangle",.1),160);burst(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z),id,true);return true;}
function bars(){const on=survival();$("#bars").classList.toggle("hidden",!on);if(!on)return;
  const row=(v,full,half,empty)=>Array.from({length:10},(_,i)=>`<span class="${v>=(i+1)*2?full:v>=i*2+1?half:empty}"></span>`).join("");
  $("#hearts").innerHTML=row(ME.hp,"hf","hh","he");$("#food").innerHTML=row(ME.food,"ff","fh","fe");const ap=armorPts();$("#armor").innerHTML=ap?row(ap,"af","ah","ae"):"";$("#air").innerHTML=ME.air<10?Array.from({length:Math.ceil(ME.air)},()=>"<span class='ab'></span>").join(""):"";}
function needs(dt,moved,ran){if(!survival()||ME.dead)return;ME.iframe=Math.max(0,ME.iframe-dt);
  ME.exh+=dt*(.012+(moved?.02:0)+(ran?.03:0));if(ME.exh>=1){ME.exh-=1;if(ME.food>0)ME.food--;bars();}
  if(ME.food>=16&&ME.hp<20){ME.regen+=dt;if(ME.regen>=3){ME.regen=0;ME.hp++;ME.exh+=.5;bars();}}else ME.regen=0;
  if(ME.food<=0&&ME.hp>2){ME.starve+=dt;if(ME.starve>=4){ME.starve=0;ME.hp--;ME.why="You were too hungry — eat something!";bars();}}
  const headIn=BL[get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))].water;
  if(headIn){ME.air=Math.max(0,ME.air-dt);if(ME.air<=0){ME.drownT+=dt;if(ME.drownT>=1){ME.drownT=0;ME.iframe=0;hurtMe(2,undefined,undefined,"You ran out of air under water.");}}bars();}
  else if(ME.air<10){ME.air=Math.min(10,ME.air+dt*4);bars();}}
function fallCheck(wasGround){if(P.fly||P.inWater){ME.peak=null;return;}if(!P.ground){ME.peak=ME.peak===null?P.y:Math.max(ME.peak,P.y);return;}
  if(ME.peak!==null){const d=Math.floor(ME.peak-P.y-3);ME.peak=null;if(d>0)hurtMe(d,undefined,undefined,"You fell from too high.");}}

// ---------------- animals by day, monsters at night ----------------
// Our own creatures: cows, pigs, sheep and chickens; at night (and in dark caves) Shamblers, Bone archers and Big spiders.
// Torches and lamps keep monsters from appearing near them, and villages are safe. Monsters can be switched off in the menu.
const KINDS={
 cow:{name:"Cow",hp:10,hw:.45,h:1.35,speed:1.1,animal:true,drop:[["RAWBEEF",1,3],["LEATHER",0,2]],say:()=>tone(150,105,.7,"sawtooth",.07)},
 pig:{name:"Pig",hp:10,hw:.42,h:.95,speed:1.2,animal:true,drop:[["RAWPORK",1,3]],say:()=>{tone(330,230,.14,"square",.05);setTimeout(()=>tone(300,210,.14,"square",.05),180);}},
 sheep:{name:"Sheep",hp:8,hw:.45,h:1.3,speed:1.1,animal:true,drop:[["WHITEWOOL",1,2],["RAWMUTTON",1,2]],say:()=>tone(430,400,.5,"sawtooth",.05)},
 chicken:{name:"Chicken",hp:4,hw:.25,h:.75,speed:1.3,animal:true,drop:[["RAWCHICKEN",1,1]],say:()=>tone(1000,760,.09,"square",.04)},
 shambler:{name:"Shambler",hp:20,hw:.3,h:1.9,speed:2.0,atk:2,burns:true,drop:[["IRONINGOT",0,1,.15],["APPLE",0,1,.3]],say:()=>tone(95,70,.9,"sawtooth",.08)},
 archer:{name:"Bone archer",hp:16,hw:.3,h:1.9,speed:2.2,ranged:true,burns:true,drop:[["BONE",0,2]],say:()=>pop(2400,.06,.12)},
 spider:{name:"Big spider",hp:14,hw:.65,h:.9,speed:3.3,atk:2,drop:[["STRING",0,2]],say:()=>pop(4200,.25,.06)}};
const MOBS=[],ARROWS=[];
function mobMesh(kind){const g=new THREE.Group();const mats=[];const M=c=>{const m=new THREE.MeshBasicMaterial({color:c});m.userData.c=new THREE.Color(c);mats.push(m);return m;};
  const box=(par,w,h,d,c,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==="number"?M(c):c);b.position.set(x,y,z);par.add(b);return b;};
  const limb=(w,h,d,c,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);g.add(p);box(p,w,h,d,c,0,-h/2,0);return p;};
  const legs=[],arms=[];
  if(kind==="cow"||kind==="pig"||kind==="sheep"){const C=kind==="cow"?{b:0x5a3a24,h:0x4a2e1c,l:0x3a2618}:kind==="pig"?{b:0xf0a8b0,h:0xf0a8b0,l:0xe0909a}:{b:0xf2f0ea,h:0x9a8e7e,l:0x8a7e6e};
    const H=kind==="pig"?.36:.62,bw=kind==="pig"?.8:.92,bl=kind==="pig"?1.05:1.35,bh=kind==="pig"?.6:.72;
    for(const [x,z] of [[-.25,-.4],[.25,-.4],[-.25,.4],[.25,.4]])legs.push(limb(.22,H,.22,C.l,x*(bw/.8),H,z*(bl/1.1)));
    box(g,bw,bh,bl,C.b,0,H+bh/2,0);const head=box(g,.52,.5,.45,C.h,0,H+bh*.75,-bl/2-.2);
    if(kind==="cow"){box(g,.36,.3,.06,M(0xffffff),.12,H+bh*.6,.2).rotation.y=0;box(g,.06,.3,.4,M(0xf0f0f0),bw/2+.01,H+bh*.5,.1);box(g,.06,.14,.06,0xd8d0c0,-.22,H+bh+.08,-bl/2-.2);box(g,.06,.14,.06,0xd8d0c0,.22,H+bh+.08,-bl/2-.2);box(g,.3,.16,.06,0xe8b0a0,0,H+bh*.6,-bl/2-.44);}
    if(kind==="pig")box(g,.26,.18,.08,0xe08890,0,H+bh*.65,-bl/2-.46);
    if(kind==="sheep")box(g,.58,.36,.3,0xf6f4ee,0,H+bh*.95,-bl/2-.12);
    box(g,.07,.07,.02,0x111111,-.14,H+bh*.85,-bl/2-.43);box(g,.07,.07,.02,0x111111,.14,H+bh*.85,-bl/2-.43);}
  else if(kind==="chicken"){for(const x of [-.1,.1])legs.push(limb(.06,.3,.06,0xe8b030,x,.3,0));box(g,.36,.36,.48,0xfafafa,0,.48,0);box(g,.06,.22,.3,0xeeeeee,.21,.5,0);box(g,.06,.22,.3,0xeeeeee,-.21,.5,0);
    box(g,.24,.3,.22,0xfafafa,0,.78,-.24);box(g,.16,.08,.12,0xf0a020,0,.78,-.4);box(g,.08,.1,.06,0xd02020,0,.68,-.36);box(g,.05,.05,.02,0x111111,-.08,.85,-.35);box(g,.05,.05,.02,0x111111,.08,.85,-.35);}
  else if(kind==="spider"){const dark=0x2a2420;box(g,.8,.5,.9,dark,0,.5,.25);box(g,.55,.45,.5,0x3a302a,0,.5,-.4);
    for(const [x,y] of [[-.14,.6],[.14,.6],[-.07,.52],[.07,.52]])box(g,.08,.08,.02,M(0xff2020),x,y,-.66);
    for(let i=0;i<4;i++)for(const s of [-1,1]){const p=new THREE.Group();p.position.set(s*.3,.55,-.25+i*.22);g.add(p);const l=box(p,.9,.08,.08,0x1a1614,s*.45,0,0);p.rotation.z=s*-.5;p.userData.s=s;legs.push(p);}}
  else{const sk=kind==="archer",skin=sk?0xd8d8cc:0x6a8a5a,shirt=sk?0xb8b8aa:0x7a5a3a,pants=sk?0xc8c8bc:0x3a3a4a,lw=sk?.14:.24;
    legs.push(limb(lw,.78,lw,pants,-.13,.78,0),limb(lw,.78,lw,pants,.13,.78,0));box(g,.52,.74,.28,shirt,0,1.15,0);if(sk)for(let k=0;k<3;k++)box(g,.4,.04,.3,0x8a8a80,0,1.0+k*.15,0);
    box(g,.5,.5,.5,skin,0,1.77,0);box(g,.1,.08,.02,M(sk?0x111111:0x202020),-.12,1.8,-.26);box(g,.1,.08,.02,M(sk?0x111111:0x202020),.12,1.8,-.26);if(!sk)box(g,.18,.05,.02,0x3a4a30,0,1.64,-.26);
    for(const s of [-1,1]){const a=limb(lw,.72,lw,sk?skin:shirt,s*.34,1.48,0);a.rotation.x=sk?-.3:-1.45;arms.push(a);}
    if(sk){const bow=box(arms[0],.05,.8,.05,0x6a4422,0,-.7,-.12);bow.rotation.x=1.2;}}
  g.traverse(o=>{if(o.isMesh&&!mats.includes(o.material)){o.material.userData.c=o.material.color.clone();mats.push(o.material);}});
  g.userData={legs,arms,mats};scene.add(g);return g;}
function mobHit(x,y,z,hw,h){for(let bx=Math.floor(x-hw);bx<=Math.floor(x+hw);bx++)for(let by=Math.floor(y);by<=Math.floor(y+h-.01);by++)for(let bz=Math.floor(z-hw);bz<=Math.floor(z+hw);bz++)if(solid(get(bx,by,bz)))return true;return false;}
function topAt(x,z){for(let y=Math.min(CH-2,heightAt(x,z)+24);y>0;y--){const b=get(x,y,z);if(b&&!BL[b].plant)return {y,b};}return null;}
function nearLight(x,y,z,r){const cx=Math.floor(x/CS),cz=Math.floor(z/CS);for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const c=CHUNKS.get(ck(a,b));if(!c||!c.lights)continue;for(const L of c.lights)if(Math.abs(L[0]-x)<r&&Math.abs(L[1]-y)<r&&Math.abs(L[2]-z)<r)return true;}return false;}
function nearVillage(x,z,r){const rx=Math.floor(x/REG),rz=Math.floor(z/REG);for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const v=villageIn(a,b);if(v&&Math.hypot(v.cx-x,v.cz-z)<r)return true;}return false;}
const isNight=()=>dayLight()<.35;
function dayLight(){return Math.max(0,Math.min(1,Math.sin(clock*Math.PI*2)*3+.5));}
function addMob(kind,x,y,z){const K=KINDS[kind],g=mobMesh(kind);g.position.set(x,y,z);const m={kind,K,g,hp:K.hp,vx:0,vy:0,vz:0,ground:false,yaw:Math.random()*6.28,t:0,walk:0,hurtT:0,flee:0,cool:1+Math.random(),wx:0,wz:0,sayT:5+Math.random()*20,burnT:0};MOBS.push(m);return m;}
function removeMob(m){scene.remove(m.g);m.g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});const i=MOBS.indexOf(m);if(i>=0)MOBS.splice(i,1);}
let spawnT=0;
function spawnTick(){const animals=MOBS.filter(m=>m.K.animal).length,mons=MOBS.length-animals,night=isNight(),under=P.y<heightAt(Math.floor(P.x),Math.floor(P.z))-6;
  if(animals<10&&Math.random()<.6){const a=Math.random()*6.283,r=24+Math.random()*26,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);
    if(t&&t.b===ID.GRASS&&!solid(get(x,t.y+1,z))&&!solid(get(x,t.y+2,z))){const kind=["cow","pig","sheep","chicken","sheep","cow"][Math.floor(Math.random()*6)],n=1+Math.floor(Math.random()*3);
      for(let i=0;i<n;i++){const xx=x+(i%2),zz=z+(i>>1);if(!mobHit(xx+.5,t.y+1,zz+.5,KINDS[kind].hw,KINDS[kind].h))addMob(kind,xx+.5,t.y+1,zz+.5);}}}
  if(!MONSTERS||!survival())return;if(mons>=(under?4:6)||!(night||under)||Math.random()>.35)return;
  for(let k=0;k<6;k++){const a=Math.random()*6.283,r=(under?12:18)+Math.random()*(under?12:22);let x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),y;
    if(under){y=Math.floor(P.y)+Math.floor(Math.random()*9)-4;if(!solid(get(x,y-1,z))||solid(get(x,y,z))||solid(get(x,y+1,z)))continue;if(y>heightAt(x,z)-4)continue;}
    else{const t=topAt(x,z);if(!t||BL[t.b].water||t.b===ID.LEAVES||BL[t.b].leaf)continue;y=t.y+1;if(solid(get(x,y,z))||solid(get(x,y+1,z)))continue;if(nearVillage(x,z,30))continue;}
    if(nearLight(x,y,z,9))continue;const kind=["shambler","shambler","archer","spider"][Math.floor(Math.random()*4)];if(mobHit(x+.5,y,z+.5,KINDS[kind].hw,KINDS[kind].h))continue;addMob(kind,x+.5,y,z+.5);break;}}
function mobMove(m,dt,wx,wz){const K=m.K,p=m.g.position;const inW=BL[get(Math.floor(p.x),Math.floor(p.y+.4),Math.floor(p.z))].water;
  m.vx+=(wx-m.vx)*Math.min(1,dt*(m.ground?8:2));m.vz+=(wz-m.vz)*Math.min(1,dt*(m.ground?8:2));m.vy-=24*dt;if(inW)m.vy=Math.min(m.vy+40*dt,2);m.vy=Math.max(m.vy,-40);
  let blocked=false;const mv=(ax,d)=>{if(!d)return;const n=Math.ceil(Math.abs(d)/.4),s=d/n;for(let i=0;i<n;i++){const o={x:p.x,y:p.y,z:p.z};o[ax]+=s;if(mobHit(o.x,o.y,o.z,K.hw,K.h)){if(ax==="y"){if(s<0)m.ground=true;m.vy=0;}else{blocked=true;m[ax==="x"?"vx":"vz"]=0;}return;}p[ax]=o[ax];}};
  m.ground=false;mv("x",m.vx*dt);mv("z",m.vz*dt);mv("y",m.vy*dt);if(blocked&&m.ground&&(wx||wz))m.vy=7.2;
  if(Math.hypot(wx,wz)>.1){const want=Math.atan2(-wx,-wz);let d=want-m.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));m.yaw+=d*Math.min(1,dt*8);m.walk+=dt*Math.hypot(m.vx,m.vz)*3;}
  m.g.rotation.y=m.yaw;if(p.y<-10)removeMob(m);}
function canSee(a,b){const d=b.clone().sub(a),n=Math.ceil(d.length()*2);for(let i=1;i<n;i++){const q=a.clone().addScaledVector(d,i/n);if(opaque(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z))))return false;}return true;}
function stepMobs(dt,active){spawnT-=dt;if(spawnT<=0&&active){spawnT=1;spawnTick();}
  const L=.1+.9*dayLight()**2,day=dayLight()>.6;const me=new THREE.Vector3(P.x,P.y+1.4,P.z);
  for(let i=MOBS.length-1;i>=0;i--){const m=MOBS[i],K=m.K,p=m.g.position,dx=P.x-p.x,dz=P.z-p.z,dist=Math.hypot(dx,dz);
    if(dist>(K.animal?110:70)||(!K.animal&&(!MONSTERS||!survival()))){removeMob(m);continue;}
    m.g.userData.mats.forEach(mt=>{mt.color.copy(mt.userData.c).multiplyScalar(L);if(m.hurtT>0)mt.color.lerp(new THREE.Color(1,.15,.1),.6);});m.hurtT=Math.max(0,m.hurtT-dt);
    if(!active){continue;}
    let wx=0,wz=0;m.cool-=dt;m.t-=dt;m.sayT-=dt;if(m.sayT<=0){m.sayT=8+Math.random()*20;if(dist<16)K.say();}
    const hunt=!K.animal&&!ME.dead&&survival()&&dist<(m.kind==="spider"?16:22)&&Math.abs(P.y-p.y)<8&&(dist<6||!day||m.kind!=="spider");
    if(K.animal&&m.flee>0){m.flee-=dt;const l=dist||1;wx=-dx/l*K.speed*2.4;wz=-dz/l*K.speed*2.4;}
    else if(hunt){const l=dist||1;let s=K.speed;
      if(K.ranged){if(dist<6)s=-K.speed;else if(dist<11)s=0;wx=dx/l*s+(-dz/l)*Math.sin(performance.now()/900)*1.2;wz=dz/l*s+(dx/l)*Math.sin(performance.now()/900)*1.2;m.yaw=Math.atan2(-dx,-dz);
        if(m.cool<=0&&dist<17){const from=new THREE.Vector3(p.x,p.y+1.5,p.z);if(canSee(from,me)){m.cool=2.2;shoot(from,me,dist);}}}
      else{wx=dx/l*s;wz=dz/l*s;if(m.kind==="spider"&&dist<4&&m.ground&&m.cool<=0){m.vy=6;m.vx=dx/l*6;m.vz=dz/l*6;m.cool=1.2;}
        if(dist<K.hw+.9&&Math.abs(P.y-p.y)<1.6&&m.cool<=.6){m.cool=1.1;hurtMe(K.atk,dx,dz,`A ${K.name} got you.`);m.swing=1;}}}
    else{if(m.t<=0){m.t=2+Math.random()*5;const a=Math.random()*6.283,go=Math.random()<.6;m.wx=go?Math.cos(a)*K.speed:0;m.wz=go?Math.sin(a)*K.speed:0;}wx=m.wx;wz=m.wz;}
    // sunlight burns Shamblers and Bone archers that stand under the open sky
    if(K.burns&&day){let sky=true;for(let y=Math.floor(p.y+2);y<Math.min(CH,p.y+14);y++)if(opaque(get(Math.floor(p.x),y,Math.floor(p.z)))){sky=false;break;}
      if(sky){m.burnT+=dt;if(Math.random()<dt*8)burstColor(p.x,p.y+1+Math.random(),p.z,0xff8a20,1);if(m.burnT>.5){m.burnT=0;hitMob(m,2,0,0,true);if(!MOBS.includes(m))continue;}}}
    mobMove(m,dt,wx,wz);
    const legs=m.g.userData.legs,s=Math.sin(m.walk)*.6;legs.forEach((lg,j)=>{if(lg.userData.s)lg.rotation.x=Math.sin(m.walk+j)*.4;else lg.rotation.x=j%2?s:-s;});
    if(m.g.userData.arms.length&&m.kind==="shambler"){m.swing=Math.max(0,(m.swing||0)-dt*3);m.g.userData.arms.forEach(a=>a.rotation.x=-1.45+Math.sin((m.swing||0)*Math.PI)*.6);}
    // you can't walk through them
    if(dist<K.hw+.32&&P.y<p.y+K.h&&P.y+PH>p.y){const l=dist||1;P.x=p.x+dx/l*(K.hw+.32);P.z=p.z+dz/l*(K.hw+.32);}}
  for(let i=ARROWS.length-1;i>=0;i--){const a=ARROWS[i];a.t-=dt;if(!a.stuck){a.v.y-=12*dt;const p=a.m.position;p.addScaledVector(a.v,dt);a.m.lookAt(p.clone().add(a.v));
      if(solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))){a.stuck=true;a.t=Math.min(a.t,2);}
      else if(Math.abs(p.x-P.x)<.4&&Math.abs(p.z-P.z)<.4&&p.y>P.y&&p.y<P.y+PH){hurtMe(2,a.v.x,a.v.z,"A Bone archer's arrow got you.");a.t=0;}}
    if(a.t<=0){scene.remove(a.m);ARROWS.splice(i,1);}}}
const arrowG=new THREE.BoxGeometry(.04,.04,.6),arrowM=new THREE.MeshBasicMaterial({color:0x6a4422});
function shoot(from,to,dist){const v=18,t=dist/v,d=to.clone().sub(from);d.y+=6*t*t;d.normalize().multiplyScalar(v);d.x+=(Math.random()-.5)*1.2;d.z+=(Math.random()-.5)*1.2;const m=new THREE.Mesh(arrowG,arrowM);m.position.copy(from);scene.add(m);ARROWS.push({m,v:d,t:6});pop(1800,.08,.15);}
function burstColor(x,y,z,col,n){const c=new THREE.Color(col);for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(.7+Math.random()*.5)}));m.position.set(x+(Math.random()-.5)*.6,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.6);scene.add(m);BITS.push({m,v:new THREE.Vector3((Math.random()-.5)*2.5,1+Math.random()*3,(Math.random()-.5)*2.5),t:.6+Math.random()*.4});}}
function hitMob(m,dmg,dx,dz,quiet){m.hp-=dmg;m.hurtT=.3;if(!quiet){const l=Math.hypot(dx,dz)||1;m.vx=dx/l*7;m.vz=dz/l*7;m.vy=4.5;m.K.say();}if(m.K.animal){m.flee=4;}
  if(m.hp<=0){const p=m.g.position;burstColor(p.x,p.y+m.K.h/2,p.z,0xdddddd,10);burstColor(p.x,p.y+m.K.h/2,p.z,m.g.userData.mats[1]?m.g.userData.mats[1].userData.c:0x888888,8);removeMob(m);
    if(survival())for(const [k,lo,hi,ch] of m.K.drop){if(ch&&Math.random()>ch)continue;const n=lo+Math.floor(Math.random()*(hi-lo+1));if(n>0)give(ID[k],n);}}}
function mobAim(){const o=new THREE.Vector3(P.x,P.y+EYE,P.z),d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));let best=null;
  for(const m of [...MOBS,...VILLAGERS.map(v=>({g:v.g,K:{hw:.3,h:1.9},villager:v}))]){const p=m.g.position;if(p.distanceTo(o)>6)continue;const hw=m.K.hw+.1;
    let t0=0,t1=4;for(const [ax,lo,hi] of [["x",p.x-hw,p.x+hw],["y",p.y,p.y+m.K.h],["z",p.z-hw,p.z+hw]]){const dd=d[ax],oo=o[ax];if(Math.abs(dd)<1e-6){if(oo<lo||oo>hi){t0=9;break;}continue;}let a=(lo-oo)/dd,b=(hi-oo)/dd;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);}
    if(t0<=t1&&t0<4&&(!best||t0<best.t))best={m,t:t0};}return best;}
function attack(m){if(ME.atkCool>0)return;ME.atkCool=.35;swing=1;if(m.villager){tone(200,160,.3,"sine",.06);toast("Hmm! (Villagers don't like that.)",1500);return;}
  const it=BL[heldId()]||{};if(it.tool)wearHeld();const dmg=it.tool==="sword"?[0,4,5,6,8][it.tier]:it.tool==="axe"?[0,3,4,5,6][it.tier]:it.tool?2:1;ME.exh+=.1;
  hitMob(m,dmg,m.g.position.x-P.x,m.g.position.z-P.z);pop(600,.08,.3);}
// tools: the right one digs faster (pickaxe for stone, axe for wood, shovel for earth); stone by hand is slow
const CAT=id=>{const n=BL[id].n;if(/Log|Planks|table|Bookshelf|Chest|Pumpkin|Melon|Bed/.test(n))return "axe";if(/^(Dirt|Grass|Sand|Gravel|Snow|Clay|Path|Farmland)$/.test(n))return "shovel";if(/Leaves|wool|Hay|Cactus|Glass|Lamp/i.test(n)||BL[id].plant)return "";return "pick";};
function digTime(b){const h=BL[b].hard,it=BL[heldId()]||{},c=CAT(b);if(it.tool&&it.tool===c)return h/[1,2,4,6,9][it.tier];if(c==="pick")return h*2;return h;}
// beds, crafting tables, furnaces and chests: right click them
function useBlock(t){const k=t.x+","+t.y+","+t.z;if(t.b===ID.CRAFTINGTABLE){openWin("table");return true;}if(t.b===ID.FURNACE){openWin("furnace",k);return true;}if(t.b===ID.CHEST){openWin("chest",k);return true;}
  if(t.b===ID.BED){const night=isNight();ME.spawn={x:t.x,y:t.y,z:t.z};
    if(!night){toast("You can only sleep at night — but you'll wake up at this bed now.");return true;}
    if(MOBS.some(m=>!m.K.animal&&m.g.position.distanceTo(new THREE.Vector3(P.x,P.y,P.z))<10)){toast("You can't sleep now — there are monsters nearby!");return true;}
    const f=$("#sleep");f.classList.remove("hidden");f.style.opacity=1;setTimeout(()=>{clock=.03;MOBS.filter(m=>!m.K.animal).forEach(removeMob);f.style.opacity=0;setTimeout(()=>f.classList.add("hidden"),600);toast("Good morning! ☀️");save();},1400);return true;}
  return false;}
// saplings grow into trees after a while
const GROW=[];
function growTick(){const now=Date.now();for(let i=GROW.length-1;i>=0;i--){const g=GROW[i];if(now<g.at)continue;if(get(g.x,g.y,g.z)!==ID.SAPLING){GROW.splice(i,1);continue;}
  if(!CHUNKS.has(ck(Math.floor(g.x/CS),Math.floor(g.z/CS))))continue;GROW.splice(i,1);const th=4+Math.floor(Math.random()*2);
  for(let ly=g.y+th-3;ly<=g.y+th;ly++){const rr=ly>g.y+th-2?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&Math.random()<.5)continue;if(!get(g.x+dx,ly,g.z+dz))set(g.x+dx,ly,g.z+dz,ID.LEAVES);}}
  for(let k=0;k<th;k++)set(g.x,g.y+k,g.z,ID.LOG);burst(g.x,g.y+1,g.z,ID.LEAVES);}}
// ---------------- looking at a block ----------------
function aim(){const dx=-Math.sin(P.yaw)*Math.cos(P.pitch),dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*Math.cos(P.pitch);let x=P.x,y=P.y+EYE,z=P.z;
  let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
  const tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);let tx=dx?((sx>0?ix+1-x:x-ix)*tdx):Infinity,ty=dy?((sy>0?iy+1-y:y-iy)*tdy):Infinity,tz=dz?((sz>0?iz+1-z:z-iz)*tdz):Infinity;let n=[0,0,0],t=0;
  while(t<6){const b=get(ix,iy,iz);if(b&&!BL[b].water)return {x:ix,y:iy,z:iz,n,b,t};
    if(tx<ty&&tx<tz){ix+=sx;t=tx;tx+=tdx;n=[-sx,0,0];}else if(ty<tz){iy+=sy;t=ty;ty+=tdy;n=[0,-sy,0];}else{iz+=sz;t=tz;tz+=tdz;n=[0,0,-sz];}}return null;}

// ---------------- digging and building ----------------
let target=null,dig={t:0,at:"",bit:0},mouseL=false;
const AC=window.AudioContext?new AudioContext():null;
function pop(f,len,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  n.buffer=b;const fl=AC.createBiquadFilter();fl.frequency.value=f;const g=AC.createGain();g.gain.value=vol||.3;n.connect(fl);fl.connect(g);g.connect(AC.destination);n.start();}
const soundOf=id=>{const n=BL[id].n;return /Glass|Ice/.test(n)?2400:/Leaves|Grass|flower|mushroom|Sapling|bush|Wheat|Hay|wool/i.test(n)?1400:/Sand|Dirt|Gravel|Snow|Path|Farmland|Clay/.test(n)?700:/Log|Planks|table|shelf|Pumpkin|Melon|Cactus/.test(n)?500:300;};
const dropOf=id=>BL[id].drop===null?(id===ID.TALLGRASS&&Math.random()<.12?ID.WHEAT:0):(BL[id].drop||id);
function breakIt(t){const B=BL[t.b];if(B.hard===Infinity)return;set(t.x,t.y,t.z,0);burst(t.x,t.y,t.z,t.b);pop(soundOf(t.b),.14,.35);swing=1;
  // water flows into the hole from beside or above
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])if(BL[get(t.x+a,t.y+b,t.z+c)].water&&t.y<=SEA){set(t.x,t.y,t.z,ID.WATER);break;}
  {const k=t.x+","+t.y+","+t.z;const C=t.b===ID.CHEST?CHESTS[k]:t.b===ID.FURNACE&&FURN[k]?FURN[k].s:null;if(C&&survival()&&Array.isArray(C))C.forEach(st=>{if(st)addTo(SL,ALLI,st);});delete CHESTS[k];if(t.b===ID.FURNACE)delete FURN[k];}
  if(BL[heldId()].tool)wearHeld();
  if(ME.spawn&&t.b===ID.BED&&ME.spawn.x===t.x&&ME.spawn.y===t.y&&ME.spawn.z===t.z)ME.spawn=null;
  if(MODE==="survival"){give(dropOf(t.b),B.dropN||1);if(t.b===ID.LEAVES&&Math.random()<.08)give(ID.APPLE,1);if(BL[t.b].leaf&&Math.random()<.1)give(ID.SAPLING,1);}}
function useHeld(){if(target&&useBlock(target))return;const id=heldId();if(target&&BL[id].tool==="shovel"&&(target.b===ID.GRASS||target.b===ID.DIRT)&&!solid(get(target.x,target.y+1,target.z))){set(target.x,target.y,target.z,ID.PATH);pop(700,.12,.3);swing=1;wearHeld();return;}if(id&&BL[id].food&&survival()&&count(id)>0){eat(id);swing=1;return;}place();}
function place(){if(!target)return;const id=heldId();if(!id||count(id)<1||BL[id].item)return;const x=target.x+target.n[0],y=target.y+target.n[1],z=target.z+target.n[2];const cur=get(x,y,z);if(cur&&!BL[cur].water&&!BL[cur].plant)return;
  if(BL[id].plant&&!solid(get(x,y-1,z)))return;
  if(solid(id)&&x+1>P.x-HW&&x<P.x+HW&&z+1>P.z-HW&&z<P.z+HW&&y+1>P.y&&y<P.y+PH)return;
  if(solid(id)&&MOBS.some(m=>Math.abs(m.g.position.x-(x+.5))<m.K.hw+.5&&Math.abs(m.g.position.z-(z+.5))<m.K.hw+.5&&m.g.position.y<y+1&&m.g.position.y+m.K.h>y))return;
  if(solid(id)&&VILLAGERS.some(o=>Math.abs(o.g.position.x-(x+.5))<.8&&Math.abs(o.g.position.z-(z+.5))<.8&&o.g.position.y<y+1&&o.g.position.y+1.9>y))return;
  set(x,y,z,id);if(id===ID.SAPLING)GROW.push({x,y,z,at:Date.now()+60000+Math.random()*60000});pop(soundOf(id)*.8,.08,.3);burst(x,y,z,id,true);swing=1;takeHeld(1);}

// ---------------- the inventory, crafting table, furnace and chests — laid out the way block-game players know them ----------------
// (2026-11-29, Barbara: "I can't access the crafting table, and the inventory when you press E should look just like Minecraft")
// E opens your inventory: armour, a picture of you, a 2×2 crafting square → result, 27 slots and the hotbar. A crafting table (right
// click it) gives a 3×3 square. Recipes are shapes. Click to pick up a stack and click to put it down; right click to take half or put one;
// shift-click to send a stack across. The 📖 recipe book shows every recipe and fills the square for you.
const SL=new Array(36).fill(null),ARM=[null,null,null,null],CRAFT=new Array(9).fill(null);   // SL 0–8 hotbar, 9–35 the inventory; ARM head, chest, legs, feet
const CHESTS={},FURN={};let CUR=null,WIN=null,bookOn=false;
const maxOf=id=>(BL[id].tool||BL[id].armor)?1:64;
const DUR=[0,60,132,251,1562];
const heldId=()=>SL[SEL]?SL[SEL].id:0;
function count(id){if(MODE==="creative")return Infinity;let n=0;for(const s of SL)if(s&&s.id===id)n+=s.n;return n;}
function addTo(arr,idx,st){for(const i of idx){const s=arr[i];if(s&&s.id===st.id&&s.n<maxOf(s.id)){const m=Math.min(st.n,maxOf(s.id)-s.n);s.n+=m;st.n-=m;if(!st.n)return 0;}}
  for(const i of idx){if(!arr[i]){const m=Math.min(st.n,maxOf(st.id));arr[i]=Object.assign({},st,{n:m});st.n-=m;if(!st.n)return 0;}}return st.n;}
const HOTI=[0,1,2,3,4,5,6,7,8],MAINI=Array.from({length:27},(_,i)=>i+9),ALLI=[...HOTI,...MAINI];
function give(id,n){if(!id||!n||MODE==="creative")return;const left=addTo(SL,ALLI,{id,n});if(left)toast("Your inventory is full!",1500);hud();saveSoon();}
function takeHeld(n){if(MODE==="creative")return;const s=SL[SEL];if(!s)return;s.n-=n||1;if(s.n<=0)SL[SEL]=null;hud();saveSoon();}
function wearHeld(){if(MODE==="creative")return;const s=SL[SEL];if(!s||!BL[s.id].tool)return;s.d=(s.d||0)+1;if(s.d>=DUR[BL[s.id].tier]){SL[SEL]=null;toast(`Your ${BL[s.id].n.toLowerCase()} broke!`,1800);pop(3000,.25,.3);}hud();}
const armorPts=()=>ARM.reduce((a,s)=>a+(s?BL[s.id].armor.pts:0),0);

// recipes: shapes in a 3×3 (or 2×2) square; P = any planks, W = any wool
const PL=()=>[ID.PLANKS,ID.BIRCHPLANKS,ID.SPRUCEPLANKS],WOOLS=()=>[ID.WHITEWOOL,ID.REDWOOL,ID.BLUEWOOL,ID.YELLOWWOOL,ID.GREENWOOL,ID.BLACKWOOL,ID.PURPLEWOOL,ID.ORANGEWOOL,ID.PINKWOOL];
const RP=(p,k,out,n)=>({p,k,out:ID[out],n:n||1}),RSL=(s,out,n)=>({s,out:ID[out],n:n||1});
const RECIPES=[
 RP(["L"],{L:ID.LOG},"PLANKS",4),RP(["L"],{L:ID.BIRCHLOG},"BIRCHPLANKS",4),RP(["L"],{L:ID.SPRUCELOG},"SPRUCEPLANKS",4),
 RP(["P","P"],{P:PL()},"STICK",4),RP(["PP","PP"],{P:PL()},"CRAFTINGTABLE"),RP(["C","S"],{C:ID.COAL,S:ID.STICK},"TORCH",4),
 ...[["WOODEN",PL()],["STONE",[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE]],["IRON",ID.IRONINGOT],["DIAMOND",ID.DIAMOND]].flatMap(([w,m])=>[
   RP(["MMM"," S "," S "],{M:m,S:ID.STICK},w+"PICKAXE"),RP(["MM","MS"," S"],{M:m,S:ID.STICK},w+"AXE"),RP(["M","S","S"],{M:m,S:ID.STICK},w+"SHOVEL"),RP(["M","M","S"],{M:m,S:ID.STICK},w+"SWORD")]),
 ...[["LEATHER",ID.LEATHER],["IRON",ID.IRONINGOT],["DIAMOND",ID.DIAMOND]].flatMap(([w,m])=>[
   RP(["MMM","M M"],{M:m},w+"HELMET"),RP(["M M","MMM","MMM"],{M:m},w+"CHESTPLATE"),RP(["MMM","M M","M M"],{M:m},w+"LEGGINGS"),RP(["M M","M M"],{M:m},w+"BOOTS")]),
 RP(["PPP","P P","PPP"],{P:PL()},"CHEST"),RP(["CCC","C C","CCC"],{C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE]},"FURNACE"),RP(["WWW","PPP"],{W:WOOLS(),P:PL()},"BED"),
 RP(["WWW"],{W:ID.WHEAT},"BREAD"),RP(["PPP","WWW","PPP"],{P:PL(),W:ID.WHEAT},"BOOKSHELF"),RP(["SS","SS"],{S:ID.STONE},"STONEBRICKS",4),RP(["SS","SS"],{S:ID.SAND},"SANDSTONE"),
 RP(["SS","SS"],{S:ID.STRING},"WHITEWOOL"),RP(["SS","SS"],{S:ID.SNOW},"ICE"),RP(["CC","CC"],{C:ID.CLAY},"BRICK"),RP([" G ","GCG"," G "],{G:ID.GLASS,C:ID.COAL},"LAMP",2),
 RP(["XXX","XXX","XXX"],{X:ID.IRONINGOT},"IRONBLOCK"),RP(["XXX","XXX","XXX"],{X:ID.GOLDINGOT},"GOLDBLOCK"),RP(["XXX","XXX","XXX"],{X:ID.DIAMOND},"DIAMONDBLOCK"),
 RP(["XXX","XXX","XXX"],{X:ID.RUBYORE},"RUBYBLOCK"),RP(["XXX","XXX","XXX"],{X:ID.LAPISORE},"LAPISBLOCK"),RP(["XXX","XXX","XXX"],{X:ID.EMERALDORE},"EMERALDBLOCK"),
 RP(["XXX","XXX","XXX"],{X:ID.WHEAT},"HAYBALE"),RP(["XXX","XXX","XXX"],{X:ID.MELONSLICE},"MELON"),RP(["XXX","XXX","XXX"],{X:ID.BONE},"BONEBLOCK"),
 RSL([ID.COBBLESTONE,ID.LEAVES],"MOSSYCOBBLESTONE"),RSL([ID.WHITEWOOL,ID.REDFLOWER],"REDWOOL"),RSL([ID.WHITEWOOL,ID.YELLOWFLOWER],"YELLOWWOOL"),RSL([ID.WHITEWOOL,ID.BLUEFLOWER],"BLUEWOOL"),
 RSL([ID.WHITEWOOL,ID.CACTUS],"GREENWOOL"),RSL([ID.WHITEWOOL,ID.COAL],"BLACKWOOL"),RSL([ID.WHITEWOOL,ID.LAPISORE],"PURPLEWOOL"),RSL([ID.WHITEWOOL,ID.PUMPKIN],"ORANGEWOOL"),
 RSL([ID.WHITEWOOL,ID.REDFLOWER,ID.WHITEWOOL],"PINKWOOL",2),RSL([ID.DIRT,ID.GRAVEL],"PATH",2),RSL([ID.CLAY,ID.SAND],"TERRACOTTA",2)];
const fits=(k,id)=>Array.isArray(k)?k.includes(id):k===id;
function craftResult(){const w=WIN&&WIN.type==="table"?3:2;const g=[];for(let y=0;y<w;y++)for(let x=0;x<w;x++){const s=CRAFT[y*w+x];g.push(s?s.id:0);}
  let x0=9,x1=-1,y0=9,y1=-1;for(let y=0;y<w;y++)for(let x=0;x<w;x++)if(g[y*w+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(x1<0)return null;
  const W=x1-x0+1,H=y1-y0+1,cell=(x,y)=>g[(y0+y)*w+x0+x];const items=g.filter(Boolean);
  for(const r of RECIPES){if(r.p){if(r.p.length!==H||Math.max(...r.p.map(s=>s.length))!==W)continue;
      for(const mir of [false,true]){let ok=true;for(let y=0;y<H&&ok;y++)for(let x=0;x<W&&ok;x++){const ch=(r.p[y][mir?W-1-x:x]||" "),id=cell(x,y);if(ch===" "?id!==0:!fits(r.k[ch],id))ok=false;}if(ok)return {id:r.out,n:r.n,r};}}
    else{if(r.s.length!==items.length)continue;const left=items.slice();if(r.s.every(k=>{const i=left.findIndex(id=>fits(k,id));if(i<0)return false;left.splice(i,1);return true;}))return {id:r.out,n:r.n,r};}}return null;}
function useCraft(){for(let i=0;i<9;i++){const s=CRAFT[i];if(s){s.n--;if(s.n<=0)CRAFT[i]=null;}}}
// the furnace: something to cook on top, fuel below, it comes out on the right
const SMELT={};const FUEL={};
function smeltInit(){Object.assign(SMELT,{[ID.SAND]:ID.GLASS,[ID.COBBLESTONE]:ID.STONE,[ID.IRONORE]:ID.IRONINGOT,[ID.GOLDORE]:ID.GOLDINGOT,[ID.CLAY]:ID.TERRACOTTA,[ID.RAWBEEF]:ID.STEAK,[ID.RAWPORK]:ID.COOKEDPORK,
  [ID.RAWCHICKEN]:ID.COOKEDCHICKEN,[ID.RAWMUTTON]:ID.COOKEDMUTTON,[ID.LOG]:ID.COAL,[ID.BIRCHLOG]:ID.COAL,[ID.SPRUCELOG]:ID.COAL,[ID.CACTUS]:ID.GREENWOOL});
  Object.assign(FUEL,{[ID.COAL]:8,[ID.LOG]:1.5,[ID.BIRCHLOG]:1.5,[ID.SPRUCELOG]:1.5,[ID.PLANKS]:1.5,[ID.BIRCHPLANKS]:1.5,[ID.SPRUCEPLANKS]:1.5,[ID.STICK]:.5,[ID.SAPLING]:.5,[ID.CRAFTINGTABLE]:1.5,[ID.BOOKSHELF]:1.5,[ID.CHEST]:1.5,[ID.HAYBALE]:2});
  BL.forEach((b,i)=>{if(/^Wooden /.test(b.n))FUEL[i]=1;});}
const COOK=4;   // seconds to cook one thing
function furnTick(dt){for(const k in FURN){const f=FURN[k],[a,b,c]=f.s,out=a&&SMELT[a.id];const can=out&&(!c||(c.id===out&&c.n<64));
  if(f.burn>0)f.burn-=dt;if(can&&f.burn<=0&&b&&FUEL[b.id]){f.burn=f.burnMax=FUEL[b.id]*COOK;b.n--;if(!b.n)f.s[1]=null;}
  if(can&&f.burn>0){f.cook+=dt;if(f.cook>=COOK){f.cook=0;a.n--;if(!a.n)f.s[0]=null;if(c)c.n++;else f.s[2]={id:out,n:1};if(WIN&&WIN.key===k)renderWin();}}else f.cook=0;
  if(WIN&&WIN.key===k&&WIN.type==="furnace"){const fl=$("#fFlame"),ar=$("#fArrow");if(fl)fl.style.setProperty("--p",f.burn>0?f.burn/f.burnMax:0);if(ar)ar.style.setProperty("--p",f.cook/COOK);}}}

// windows
function openWin(type,key){if(ME.dead)return;WIN={type,key,search:""};CUR=null;if(type==="chest"){const c=CHESTS[key];if(!Array.isArray(c))CHESTS[key]=new Array(27).fill(null);}
  if(type==="furnace"&&!FURN[key])FURN[key]={s:[null,null,null],burn:0,burnMax:0,cook:0};
  $("#bag").classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();renderWin();}
function closeWin(){if(!WIN)return;for(let i=0;i<9;i++)if(CRAFT[i]){const st=CRAFT[i];CRAFT[i]=null;if(MODE!=="creative")addTo(SL,ALLI,st);}
  if(CUR){if(MODE!=="creative"||WIN.type!=="creative")addTo(SL,ALLI,CUR);CUR=null;}WIN=null;bookOn=false;$("#bag").classList.add("hidden");$("#tip").classList.add("hidden");$("#cur").innerHTML="";hud();saveSoon();lock();}
const bagOpen=()=>!!WIN;
function arrOf(c){return c==="inv"?SL:c==="arm"?ARM:c==="craft"?CRAFT:c==="chest"?CHESTS[WIN.key]:c==="f"?FURN[WIN.key].s:null;}
function slotHtml(c,i,st,cls,ph){const B=st&&BL[st.id];let h=`<div class="sl ${cls||""}" data-c="${c}" data-i="${i}">`;
  if(st){h+=`<img src="${iconOf(st.id)}">`;if(st.n>1)h+=`<b>${st.n}</b>`;if(B.tool&&st.d){const f=1-st.d/DUR[B.tier];h+=`<u style="--w:${Math.round(f*100)}%;--c:hsl(${Math.round(f*120)},90%,45%)"></u>`;}}
  else if(ph)h+=`<em>${ph}</em>`;return h+"</div>";}
const rowOf=(c,idx,arr,cls)=>idx.map(i=>slotHtml(c,i,arr[i],cls)).join("");
function invPart(){return `<div class="lbl">Inventory</div><div class="g9">${rowOf("inv",MAINI,SL)}</div><div class="g9 hb">${rowOf("inv",HOTI,SL)}</div>`;}
function renderWin(){if(!WIN)return;const T=WIN.type;let h=`<div class="mcwin ${T}">`;
  if(T==="inv"){h+=`<div class="top"><div class="arm">${[0,1,2,3].map(i=>slotHtml("arm",i,ARM[i],"",["⛑","👕","👖","👢"][i])).join("")}</div><canvas id="pv" width="88" height="140"></canvas>
      <div class="cr"><div class="lbl">Crafting</div><div class="crow"><div class="g2">${rowOf("craft",[0,1,2,3],CRAFT)}</div><div class="arrow">➜</div>${slotHtml("res",0,craftResult(),"big")}</div></div></div>`+invPart();}
  else if(T==="table"){h+=`<div class="lbl">Crafting</div><div class="crow tbl"><div class="g3">${rowOf("craft",[0,1,2,3,4,5,6,7,8],CRAFT)}</div><div class="arrow">➜</div>${slotHtml("res",0,craftResult(),"big")}</div>`+invPart();}
  else if(T==="chest"){h+=`<div class="lbl">Chest</div><div class="g9">${rowOf("chest",Array.from({length:27},(_,i)=>i),CHESTS[WIN.key])}</div>`+invPart();}
  else if(T==="furnace"){const f=FURN[WIN.key];h+=`<div class="lbl">Furnace</div><div class="fur"><div class="fcol">${slotHtml("f",0,f.s[0])}<div id="fFlame" class="flame" style="--p:${f.burn>0?f.burn/f.burnMax:0}"></div>${slotHtml("f",1,f.s[1])}</div>
      <div id="fArrow" class="farrow" style="--p:${f.cook/COOK}"></div>${slotHtml("f",2,f.s[2],"big")}</div>`+invPart();}
  else if(T==="creative"){const q=WIN.search.toLowerCase();const list=BL.map((b,i)=>i).filter(i=>i&&!BL[i].water&&BL[i].n.toLowerCase().includes(q));
    h+=`<div class="lbl">Search items <input id="crSearch" value="${WIN.search.replace(/"/g,"")}" placeholder="type to search…" autocomplete="off"></div><div class="g9 crlist">${list.map(i=>slotHtml("cr",i,{id:i,n:1})).join("")}</div>`+invPart()+`<div class="trash">${slotHtml("del",0,null,"","🗑")}</div>`;}
  h+=`</div>`;if(T==="inv"||T==="table")h+=`<button id="bookBtn" class="book">📖 Recipes</button>`;if(bookOn&&(T==="inv"||T==="table"))h+=bookHtml();
  $("#bagIn").innerHTML=h;const s=$("#crSearch");if(s){s.oninput=()=>{WIN.search=s.value;const pos=s.selectionStart;renderWin();const n=$("#crSearch");n.focus();n.setSelectionRange(pos,pos);};}
  const pv=$("#pv");if(pv)drawMe(pv);curShow();}
function bookHtml(){const have=r=>r.p?Object.entries(needOf(r)).every(([k,n])=>haveKey(k,n)):r.s.every(id=>count(id)>=r.s.filter(x=>x===id).length);
  const list=RECIPES.map((r,i)=>({r,i,ok:have(r)})).sort((a,b)=>b.ok-a.ok);
  return `<div class="bookp"><div class="lbl">Recipe book — click one to fill the square</div><div class="g9">${list.map(({r,i,ok})=>`<div class="sl rb ${ok?"":"no"}" data-rb="${i}"><img src="${iconOf(r.out)}">${r.n>1?`<b>${r.n}</b>`:""}</div>`).join("")}</div></div>`;}
function needOf(r){const n={};r.p.join("").split("").forEach(ch=>{if(ch!==" ")n[ch]=(n[ch]||0)+1;});return Object.fromEntries(Object.entries(n).map(([ch,c])=>[JSON.stringify(r.k[ch]),c]));}
function haveKey(k,n){const ids=[].concat(JSON.parse(k));return ids.reduce((a,id)=>a+(count(id)===Infinity?99:count(id)),0)>=n;}
function takeOneOf(k){const ids=[].concat(k);for(const i of ALLI){const s=SL[i];if(s&&ids.includes(s.id)){if(MODE==="creative")return {id:s.id,n:1};s.n--;const id=s.id;if(!s.n)SL[i]=null;return {id,n:1};}}
  if(MODE==="creative")return {id:ids[0],n:1};return null;}
function bookFill(i){const r=RECIPES[i],w=WIN.type==="table"?3:2;if(r.p&&(r.p.length>w||Math.max(...r.p.map(s=>s.length))>w)){toast("This one needs a crafting table — make one and right-click it.",2200);return;}
  for(let j=0;j<9;j++)if(CRAFT[j]){const st=CRAFT[j];CRAFT[j]=null;if(MODE!=="creative")addTo(SL,ALLI,st);}
  const cells=r.p?r.p.flatMap((row,y)=>row.split("").map((ch,x)=>[x,y,ch])).filter(([, ,ch])=>ch!==" ").map(([x,y,ch])=>[y*w+x,r.k[ch]]):r.s.map((k,j)=>[j,k]);
  const back=[];for(const [slot,k] of cells){const st=takeOneOf(k);if(!st){back.forEach(([s2,st2])=>{CRAFT[s2]=null;if(MODE!=="creative")addTo(SL,ALLI,st2);});toast(`You need more things for ${BL[r.out].n.toLowerCase()}.`,1800);renderWin();return;}CRAFT[slot]=st;back.push([slot,st]);}
  renderWin();}
function accepts(c,i,st){if(c==="arm")return !!BL[st.id].armor&&BL[st.id].armor.slot===i;if(c==="f"&&i===2)return false;return true;}
function quick(c,i){const arr=arrOf(c),st=arr[i];if(!st)return;arr[i]=null;let left;
  if(c!=="inv")left=addTo(SL,ALLI,st);
  else if(WIN.type==="chest")left=addTo(CHESTS[WIN.key],Array.from({length:27},(_,k)=>k),st);
  else if(WIN.type==="furnace"){const F=FURN[WIN.key].s;left=SMELT[st.id]?addTo(F,[0],st):FUEL[st.id]?addTo(F,[1],st):st.n;}
  else if(BL[st.id].armor&&!ARM[BL[st.id].armor.slot]){ARM[BL[st.id].armor.slot]=st;left=0;}
  else left=addTo(SL,i<9?MAINI:HOTI,st);
  if(left){st.n=left;arr[i]=st;}}
function slotClick(c,i,btn,shift){const T=WIN.type;
  if(c==="del"){CUR=null;return;}
  if(c==="cr"){if(CUR){CUR=null;return;}const id=i;if(shift){addTo(SL,HOTI.includes(SEL)&&!SL[SEL]?[SEL,...HOTI]:HOTI,{id,n:maxOf(id)});return;}CUR={id,n:btn===2?1:maxOf(id)};return;}
  if(c==="res"){let r=craftResult();if(!r)return;if(shift){let k=0;while(r&&k++<64){const st={id:r.id,n:r.n};const left=addTo(SL,ALLI,st);if(left)break;useCraft();r=craftResult();}tone(900,1200,.08,"square",.05);return;}
    if(!CUR){CUR={id:r.id,n:r.n};useCraft();}else if(CUR.id===r.id&&CUR.n+r.n<=maxOf(r.id)){CUR.n+=r.n;useCraft();}tone(900,1200,.08,"square",.05);return;}
  const arr=arrOf(c),s=arr[i];if(shift&&s){quick(c,i);return;}
  if(c==="f"&&i===2){if(!s)return;if(!CUR){CUR=s;arr[i]=null;}else if(CUR.id===s.id){const m=Math.min(s.n,64-CUR.n);CUR.n+=m;s.n-=m;if(!s.n)arr[i]=null;}return;}
  if(btn===2){if(!CUR){if(s){const h=Math.ceil(s.n/2);CUR=Object.assign({},s,{n:h});s.n-=h;if(!s.n)arr[i]=null;}}
    else if(!s){if(accepts(c,i,CUR)){arr[i]=Object.assign({},CUR,{n:1});CUR.n--;}}else if(s.id===CUR.id&&s.n<maxOf(s.id)){s.n++;CUR.n--;}if(CUR&&CUR.n<=0)CUR=null;return;}
  if(!CUR){if(s){CUR=s;arr[i]=null;}return;}
  if(!s){if(accepts(c,i,CUR)){arr[i]=CUR;CUR=null;}return;}
  if(s.id===CUR.id&&maxOf(s.id)>1){const m=Math.min(CUR.n,maxOf(s.id)-s.n);s.n+=m;CUR.n-=m;if(!CUR.n)CUR=null;return;}
  if(accepts(c,i,CUR)){arr[i]=CUR;CUR=s;}}
let mx=0,my=0;
function curShow(){const el=$("#cur");el.innerHTML=CUR?`<img src="${iconOf(CUR.id)}">${CUR.n>1?`<b>${CUR.n}</b>`:""}`:"";el.style.left=mx+"px";el.style.top=my+"px";}
$("#bag").addEventListener("mousemove",e=>{mx=e.clientX;my=e.clientY;const el=$("#cur");el.style.left=mx+"px";el.style.top=my+"px";
  const t=e.target.closest(".sl"),tip=$("#tip");let name="";if(t){const c=t.dataset.c,i=+t.dataset.i;if(t.dataset.rb){const r=RECIPES[+t.dataset.rb];name=`${BL[r.out].n} — ${r.p?r.p.map(row=>row.split("").map(ch=>ch===" "?"·":BL[[].concat(r.k[ch])[0]].n.split(" ")[0][0]).join("")).join(" / ")+"  ("+[...new Set(Object.values(r.k).map(k=>BL[[].concat(k)[0]].n))].join(", ")+")":r.s.map(id=>BL[id].n).join(" + ")}`;}
    else if(c==="cr")name=BL[i].n;else if(c==="res"){const r=craftResult();name=r?BL[r.id].n:"";}else if(c==="del")name="Throw away";else{const a=arrOf(c),st=a&&a[i];if(st){name=BL[st.id].n;if(BL[st.id].food)name+=` (food +${BL[st.id].food/2} 🍗)`;if(BL[st.id].armor)name+=` (+${BL[st.id].armor.pts} armour)`;}}}
  if(name&&!CUR){tip.textContent=name;tip.style.left=(mx+14)+"px";tip.style.top=(my-30)+"px";tip.classList.remove("hidden");}else tip.classList.add("hidden");});
$("#bag").addEventListener("mousedown",e=>{if(!WIN)return;const rb=e.target.closest("[data-rb]");if(rb){bookFill(+rb.dataset.rb);return;}
  if(e.target.id==="bookBtn"){bookOn=!bookOn;renderWin();return;}if(e.target.id==="crSearch")return;
  const t=e.target.closest(".sl");if(!t){if(!e.target.closest(".mcwin,.bookp")&&CUR){CUR=null;renderWin();}return;}e.preventDefault();slotClick(t.dataset.c,+t.dataset.i,e.button,e.shiftKey);renderWin();if(WIN&&WIN.type==="inv")hud();});
// a picture of you in the inventory, wearing what you wear
function drawMe(cv){const g=cv.getContext("2d"),u=4;g.fillStyle="#1c1c1c";g.fillRect(0,0,cv.width,cv.height);const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x*u+12,y*u+6,w*u,h*u);};
  box(6,0,8,8,"#e0b48a");box(6,0,8,3,"#6a3a1a");box(7,4,2,1,"#222");box(11,4,2,1,"#222");box(9,6,2,1,"#b07a5a");
  box(6,8,8,10,"#f08a20");box(2,8,4,10,"#f08a20");box(14,8,4,10,"#f08a20");box(2,17,4,2,"#e0b48a");box(14,17,4,2,"#e0b48a");box(8,9,4,2,"#ffb050");
  box(6,18,4,9,"#2f4a8a");box(10,18,4,9,"#2f4a8a");box(6,27,4,3,"#ddd");box(10,27,4,3,"#ddd");
  const col=s=>s?{1:"#8a5a32",2:"#d0d4da",3:"#5ad8e0"}[BL[s.id].armor.tier]:null;
  let c;if(c=col(ARM[0]))box(5,-1,10,4,c);if(c=col(ARM[1])){box(6,8,8,10,c);box(2,8,4,5,c);box(14,8,4,5,c);}if(c=col(ARM[2])){box(6,18,8,4,c);box(6,22,4,5,c);box(10,22,4,5,c);}if(c=col(ARM[3])){box(5,26,5,4,c);box(10,26,5,4,c);}}
function openChest(k){openWin("chest",k);}
smeltInit();

// ---------------- the screen ----------------
function hud(){$("#hot").innerHTML=SL.slice(0,9).map((st,i)=>{const B=st&&BL[st.id];return `<div class="slot${i===SEL?" on":""}">${st?`<img src="${iconOf(st.id)}">${st.n>1?`<b>${st.n}</b>`:""}${B.tool&&st.d?`<u style="--w:${Math.round((1-st.d/DUR[B.tier])*100)}%"></u>`:""}`:""}<i>${i+1}</i></div>`;}).join("");
  const id=heldId();$("#held").textContent=id?BL[id].n:"";heldMesh(id);bars();}
function lock(){if(!playing)return;const c=$("#view");if(c.requestPointerLock)c.requestPointerLock();}
document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===$("#view");setTimeout(()=>$("#pause").classList.toggle("hidden",locked||!playing||bagOpen()||ME.dead),60);});
$("#view").addEventListener("mousedown",e=>{if(!playing)return;if(!locked){lock();return;}if(ME.dead)return;if(e.button===0){const mh=mobAim();if(mh&&(!target||mh.t<target.t)){attack(mh.m);return;}mouseL=true;swing=1;if(MODE==="creative"&&target)breakIt(target);}if(e.button===2)useHeld();});
addEventListener("mouseup",e=>{if(e.button===0)mouseL=false;dig.t=0;});
addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("mousemove",e=>{if(!locked)return;P.yaw-=e.movementX*.0024;P.pitch=Math.max(-1.55,Math.min(1.55,P.pitch-e.movementY*.0024));});
addEventListener("wheel",e=>{if(!locked)return;SEL=(SEL+(e.deltaY>0?1:8))%9;hud();});
addEventListener("keydown",e=>{if(e.target&&e.target.id==="crSearch"&&e.code!=="Escape")return;keys[e.code]=true;if(!playing)return;
  if(/^Digit[1-9]$/.test(e.code)){SEL=+e.code.slice(5)-1;hud();}
  if(e.code==="KeyE"&&!ME.dead){if(WIN){if(document.activeElement&&document.activeElement.id==="crSearch")return;closeWin();}else openWin(MODE==="creative"?"creative":"inv");}
  if(e.code==="Escape"&&WIN)closeWin();
  if(e.code==="KeyF")useHeld();
  if(e.code==="Space"&&MODE==="creative"&&!e.repeat){const t=performance.now();if(t-lastSpace<300){P.fly=!P.fly;P.vy=0;}lastSpace=t;}
  if(e.code==="Space"||e.code.startsWith("Arrow"))e.preventDefault();});
addEventListener("keyup",e=>{keys[e.code]=false;});
$("#resume").onclick=()=>lock();

// ---------------- saving (on this device) ----------------
let saveT=0;const saveSoon=()=>{saveT=saveT||setTimeout(save,2500);};
function save(){saveT=0;if(!playing)return;try{localStorage.setItem("blockwild.world",JSON.stringify({seed:SEED,mode:MODE,edits:EDITS,slots:SL,arm:ARM,furn:FURN,clock,v:4,me:{hp:ME.hp,food:ME.food,spawn:ME.spawn},chests:CHESTS,grow:GROW,p:{x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),yaw:+P.yaw.toFixed(3),pitch:+P.pitch.toFixed(3),fly:P.fly}}));}catch(e){$("#held").textContent="Your world is too big to save on this device!";}}
addEventListener("beforeunload",save);setInterval(save,15000);
function loadSaved(){try{return JSON.parse(localStorage.getItem("blockwild.world")||"null");}catch(e){return null;}}
function clearWorld(){CHUNKS.forEach(c=>{for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();}});CHUNKS.clear();VCACHE.clear();VILLAGERS.forEach(o=>scene.remove(o.g));VILLAGERS.length=0;MOBS.slice().forEach(removeMob);ARROWS.forEach(a=>scene.remove(a.m));ARROWS.length=0;for(const k in CHESTS)delete CHESTS[k];for(const k in FURN)delete FURN[k];SL.fill(null);ARM.fill(null);CRAFT.fill(null);CUR=null;GROW.length=0;Object.assign(ME,{hp:20,food:20,exh:0,air:10,dead:false,spawn:null,peak:null});$("#dead").classList.add("hidden");
  for(const k in EDITS)delete EDITS[k];}
function start(saved,mode){clearWorld();if(saved){SEED=saved.seed|0||1;MODE=saved.mode==="creative"?"creative":"survival";Object.assign(EDITS,saved.edits||{});
    const okSt=st=>st&&BL[st.id]&&st.n>0?{id:st.id,n:Math.min(st.n,maxOf(st.id)),...(st.d?{d:st.d}:{})}:null;
    if(Array.isArray(saved.slots))saved.slots.slice(0,36).forEach((st,i)=>SL[i]=okSt(st));
    else{const inv=Object.assign({},saved.inv||{}),hot=Array.isArray(saved.hot)?saved.hot:[];hot.slice(0,9).forEach((id,i)=>{if(BL[id]&&inv[id]>0){SL[i]={id,n:Math.min(64,inv[id])};inv[id]-=SL[i].n;}else if(BL[id]&&MODE==="creative")SL[i]={id,n:1};});for(const id in inv)if(inv[id]>0&&BL[id])addTo(SL,ALLI,{id:+id,n:inv[id]});}
    if(Array.isArray(saved.arm))saved.arm.slice(0,4).forEach((st,i)=>ARM[i]=okSt(st));
    for(const k in saved.chests||{}){const c=saved.chests[k];if(Array.isArray(c))CHESTS[k]=c.slice(0,27).map(okSt);else{const a=new Array(27).fill(null);for(const id in c)if(c[id]>0&&BL[id])addTo(a,Array.from({length:27},(_,i)=>i),{id:+id,n:c[id]});CHESTS[k]=a;}}
    for(const k in saved.furn||{}){const f=saved.furn[k];if(f&&Array.isArray(f.s))FURN[k]={s:f.s.slice(0,3).map(okSt),burn:+f.burn||0,burnMax:+f.burnMax||1,cook:+f.cook||0};}if(Array.isArray(saved.grow))GROW.push(...saved.grow);if(saved.me){ME.hp=Math.max(1,+saved.me.hp||20);ME.food=+saved.me.food>=0?+saved.me.food:20;ME.spawn=saved.me.spawn||null;}
    clock=+saved.clock||.3;const p=saved.p||{};spawn();if(Number.isFinite(p.x)){Object.assign(P,{x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,pitch:p.pitch||0,fly:!!p.fly&&MODE==="creative"});}}
  else{SEED=1+Math.floor(Math.random()*1e9);MODE=mode;clock=.3;P.fly=false;if(mode==="creative")[ID.GRASS,ID.STONEBRICKS,ID.PLANKS,ID.LOG,ID.GLASS,ID.BRICK,ID.CRAFTINGTABLE,ID.TORCH,ID.DIAMONDSWORD].forEach((id,i)=>SL[i]={id,n:1});P.pitch=0;spawn();}
  playing=true;$("#menu").classList.add("hidden");WIN=null;$("#bag").classList.add("hidden");$("#pause").classList.add("hidden");$("#mode").textContent=MODE==="creative"?"Creative — double-tap Space to fly":"Survival";hud();save();lock();}
function menu(){const s=loadSaved();$("#cont").classList.toggle("hidden",!s);if(s)$("#cont").textContent=`▶ Keep playing (${s.mode==="creative"?"Creative":"Survival"} world)`;}
$("#cont").onclick=()=>start(loadSaved());
$("#newS").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"survival");};
$("#newC").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"creative");};
$("#toMenu").onclick=()=>{save();playing=false;$("#pause").classList.add("hidden");$("#menu").classList.remove("hidden");menu();};
menu();

// ---------------- every frame ----------------
let last=performance.now(),growT=1;
function loadChunks(){const pcx=Math.floor(P.x/CS),pcz=Math.floor(P.z/CS);let todo=null,bd=1e9,built=0;
  for(let dz=-RD;dz<=RD;dz++)for(let dx=-RD;dx<=RD;dx++){if(dx*dx+dz*dz>RD*RD+1)continue;const c=chunk(pcx+dx,pcz+dz);if(c.dirty){const d=dx*dx+dz*dz;if(d<=2){buildMesh(c);built++;}else if(d<bd){bd=d;todo=c;}}}
  if(todo&&built<2)buildMesh(todo);
  CHUNKS.forEach((c,k)=>{if(Math.abs(c.cx-pcx)>RD+2||Math.abs(c.cz-pcz)>RD+2){for(const m of ["mesh","water"])if(c[m]){scene.remove(c[m]);c[m].geometry.dispose();}CHUNKS.delete(k);}});}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  const active=playing&&!ME.dead&&!bagOpen()&&(locked||window.__bwFree);
  if(playing){const y0=P.y;if(!bagOpen()&&!ME.dead){const px=P.x,pz=P.z;step(dt);fallCheck();needs(active?dt:0,Math.hypot(P.x-px,P.z-pz)>.001,keys.ShiftLeft||keys.ShiftRight);}
    loadChunks();stepVillagers(dt);stepMobs(dt,active);stepBits(dt);clock=(clock+dt/600)%1;ME.atkCool=Math.max(0,ME.atkCool-dt);furnTick(dt);growT-=dt;if(growT<=0){growT=1;growTick();}
    target=(locked||window.__bwFree)?aim():null;outline.visible=!!target;if(target)outline.position.set(target.x+.5,target.y+.5,target.z+.5);
    if(mouseL&&target&&MODE==="survival"){const k=target.x+","+target.y+","+target.z;if(dig.at!==k){dig.at=k;dig.t=0;}dig.t+=dt;const need=Math.max(.05,digTime(target.b));
      const stage=Math.min(9,Math.floor(dig.t/need*10));crack.visible=need>.1;crackM.map=CRACK[stage];crack.position.set(target.x+.5,target.y+.5,target.z+.5);swing=Math.max(swing,.6);
      dig.bit-=dt;if(dig.bit<=0){dig.bit=.22;burst(target.x,target.y,target.z,target.b,true);pop(soundOf(target.b),.05,.15);}
      if(dig.t>=need){breakIt(target);dig.t=0;dig.at="";crack.visible=false;}}else{crack.visible=false;if(!mouseL)dig.t=0;}
    swing=Math.max(0,swing-dt*3.5);const sw=Math.sin(swing*Math.PI);hand.rotation.set(-sw*.9,sw*.3,0);hand.position.set(.62-sw*.15,-.52+Math.sin(now/300)*.008*(Math.hypot(P.vx,P.vz)>1?3:1)-sw*.08,-.95+sw*.1);}
  hand.visible=playing&&!bagOpen();
  const sunA=clock*Math.PI*2,day=Math.max(0,Math.min(1,Math.sin(sunA)*3+.5));const L=.07+.93*day*day;
  matO.color.setScalar(L);matW.color.setScalar(L);heldMat.color.setScalar(Math.max(.35,L));armM.color.setHex(0xe0b48a).multiplyScalar(Math.max(.35,L));const sky=NIGHT.clone().lerp(SKY,day);scene.background=sky;scene.fog.color.copy(sky);
  cam.position.set(P.x,P.y+EYE,P.z);cam.rotation.set(P.pitch,P.yaw,0,"YXZ");
  sun.position.set(P.x+Math.cos(sunA)*160,P.y+Math.sin(sunA)*160,P.z+40);sun.lookAt(cam.position);moon.position.set(P.x-Math.cos(sunA)*160,P.y-Math.sin(sunA)*160,P.z-40);moon.lookAt(cam.position);
  clouds.position.set(Math.floor(P.x/360)*360+(now/1000*1.2)%360,0,Math.floor(P.z/360)*360);
  const under=BL[get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))].water;$("#under").classList.toggle("hidden",!under);
  $("#pos").textContent=`${Math.floor(P.x)}, ${Math.floor(P.y)}, ${Math.floor(P.z)}`;
  R.render(scene,cam);}
requestAnimationFrame(frame);
function monLabel(){const t=`👾 Monsters at night: ${MONSTERS?"On":"Off"}`;["#monA","#monB"].forEach(q=>{const b=$(q);if(b)b.textContent=t;});}
["#monA","#monB"].forEach(q=>{const b=$(q);if(b)b.onclick=()=>{MONSTERS=!MONSTERS;try{localStorage.setItem("blockwild.monsters",MONSTERS?"1":"0");}catch(e){}monLabel();};});monLabel();
$("#respawn").onclick=respawn;
window.__bw={SL,ARM,CRAFT,openWin,closeWin,slotClick,craftResult,renderWin,FURN,bookFill,get WIN(){return WIN;},get CUR(){return CUR;},MOBS,ARROWS,KINDS,addMob,ME,hurtMe,attack,mobAim,eat,CHESTS,useBlock,useHeld,isNight,setClock:c=>{clock=c;},GROW,growTick,digTime,RECIPES,P,get,set,heightAt,biome,villageIn,CHUNKS,start,aim,ID,BL,VILLAGERS,BITS,crack,get MODE(){return MODE;},get SEL(){return SEL;},breakIt,place,count,
  digAt:(t,s)=>{target=t;mouseL=true;setTimeout(()=>{mouseL=false;},s*1000);},setTarget:t=>{target=t;}};
})();
