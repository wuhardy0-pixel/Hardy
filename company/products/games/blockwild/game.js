// Blockwild — Hardy's own block-building game (2026-11-29, Barbara: "make a new game like minecraft and cubeberg").
// An endless world made of blocks: plains, forests, deserts, snowy lands, oceans, mountains, caves and ores, and villages with houses, a
// well, farms and villagers. Dig blocks (they crack and burst into bits), collect them, make things and build. Survival: you place only what
// you've collected. Creative: every block, and you can fly. The world is saved on this device.
// Everything is drawn here in code (the block pictures too) — nothing is borrowed from other games.
(()=>{"use strict";
const $=s=>document.querySelector(s);
const CS=16,CH=96,SEA=24,RD=5;   // chunk size, world height, sea level, how many chunks you see in each direction

// ---------------- the pictures: 16×16 pixel tiles painted by code into one atlas ----------------
const T=16,AC_=32,AT=document.createElement("canvas");AT.width=AT.height=T*AC_;const ax=AT.getContext("2d");const TL={};let tileN=0;
function tile(name,paint){const i=tileN++;TL[name]=i;const ox=(i%AC_)*T,oy=Math.floor(i/AC_)*T;let s=i*9973+17;const r=()=>((s=(s*16807)%2147483647)/2147483647);
  const px=(x,y,c)=>{if(x<0||y<0||x>15||y>15)return;ax.fillStyle=c;ax.fillRect(ox+x,oy+y,1,1);};paint(px,r);}
const hsl=(h,s,l)=>`hsl(${h},${s}%,${Math.max(0,Math.min(100,l))}%)`;
const J=(h,s,l,j,r)=>hsl(h,s,l+(r()-.5)*j);
const each=f=>(px,r)=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++)f(px,r,x,y);};
const fill=(h,s,l,j)=>each((px,r,x,y)=>px(x,y,J(h,s,l,j,r)));
const spots=(base,h,s,l,n,sz)=>(px,r)=>{base(px,r);for(let k=0;k<n;k++){const cx=Math.floor(r()*15),cy=Math.floor(r()*15);for(let d=0;d<(sz||4);d++)px(cx+(d&1),cy+(d>>1),J(h,s,l,12,r));}};
const topBand=(base,h,s,l)=>(px,r)=>{base(px,r);for(let x=0;x<T;x++){const d=3+Math.floor(r()*3);for(let y=0;y<d;y++)px(x,y,J(h,s,l,14,r));}};
// ---- 2026-12-07 v43 better pictures (Barbara: "better pictures"): smooth noise that wraps at the tile edges, and pebble/leaf cells, so the main blocks look natural ----
const NZ=(r,n)=>{const g=[];for(let i=0;i<n*n;i++)g.push(r());const c=16/n,G=(a,b)=>g[((b%n+n)%n)*n+((a%n+n)%n)],S=t=>t*t*(3-2*t);return (x,y)=>{const fx=x/c,fy=y/c,x0=Math.floor(fx),y0=Math.floor(fy),u=S(fx-x0),v=S(fy-y0),a=G(x0,y0),b=G(x0+1,y0),e=G(x0,y0+1),d=G(x0+1,y0+1);return a+(b-a)*u+(e-a)*v+(a-b-e+d)*u*v;};};
const VOR=(r,k)=>{const Q=[];for(let i=0;i<k;i++)Q.push([r()*16,r()*16,r()]);return (x,y)=>{let a=1e9,b=1e9,o=null;for(const q of Q){let dx=x+.5-q[0],dy=y+.5-q[1];if(dx>8)dx-=16;if(dx<-8)dx+=16;if(dy>8)dy-=16;if(dy<-8)dy+=16;const d=Math.hypot(dx,dy);if(d<a){b=a;a=d;o={v:q[2],dx,dy};}else if(d<b)b=d;}o.e=b-a;return o;};};
const stoneP=(h,s,l)=>(px,r)=>{const n=NZ(r,4),m=NZ(r,8);for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,hsl(h,s,l+(n(x,y)-.5)*12+(m(x,y)-.5)*7+(r()-.5)*5));
  const cr=[];for(let k=0;k<3;k++){let x=r()*16|0,y=r()*16|0;const dx=r()<.5?1:-1,len=4+(r()*3|0);for(let j=0;j<len;j++){cr.push([x,y]);if(r()<.6)x+=dx;else y++;}}
  for(const [x,y] of cr)px(x,y-1,hsl(h,s,l+6));for(const [x,y] of cr)px(x,y,hsl(h,s,l-14));for(let k=0;k<7;k++)px(r()*16|0,r()*16|0,hsl(h,s,l+(r()<.5?11:-9)));};
const grassP=(h,s,l)=>(px,r)=>{const n=NZ(r,4),m=NZ(r,8);for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const patch=n(x,y)-.5,blade=m(x,y)-.5;
    px(x,y,hsl(h+patch*24-blade*7,s,l+patch*13+blade*7+(r()-.5)*5));
    if(blade>.32&&patch<-.1&&y>0)px(x,y-1,hsl(h-11,s+8,l+9));
  }
  for(let k=0;k<28;k++){const x=r()*16|0,y=r()*16|0,lt=r()<.45;px(x,y,hsl(h-(lt?8:-4),s+6,l+(lt?10:-10)));if(r()<.6)px(x,y+1,hsl(h,s+4,l+(lt?5:-6)));}};
const dirtP=(h,s,l)=>(px,r)=>{const n=NZ(r,4),m=NZ(r,8);for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,hsl(h+(m(x,y)-.5)*8,s,l+(n(x,y)-.5)*9+(m(x,y)-.5)*5+(r()-.5)*7));
  for(let k=0;k<6;k++){const x=r()*15|0,y=r()*15|0,P=48+r()*14;px(x,y,hsl(h+8,12,P));if(r()<.5)px(x+1,y,hsl(h+8,12,P-6));px(x+1,y+1,hsl(h,s,l-12));}for(let k=0;k<12;k++)px(r()*16|0,r()*16|0,hsl(h,s,l-11));};
const sideBand=(base,top)=>(px,r)=>{base(px,r);const n=NZ(r,4);for(let x=0;x<16;x++){let d=3+Math.round(n(x,0)*2.4);if(r()<.22)d+=1+(r()*3|0);for(let y=0;y<d;y++)px(x,y,top(x,y,d,r));px(x,d,"rgba(0,0,0,.25)");}};
const sandP=(h,s,l)=>(px,r)=>{const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=r();let P=l+Math.sin((y+n(x,y)*5)*Math.PI*3/8)*2.6+(n(x,y)-.5)*6+(r()-.5)*4;if(q<.07)P-=9;else if(q<.12)P+=7;px(x,y,hsl(h+(q<.03?-12:0),s,P));}};
const cobbleP=(px,r)=>{const V=VOR(r,9),n=NZ(r,8);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const o=V(x,y);px(x,y,o.e<1.1?hsl(0,0,25+n(x,y)*8+(r()-.5)*4):hsl(210,3,40+o.v*16-(o.dx+o.dy)*1.1+(n(x,y)-.5)*6+(r()-.5)*5));}};
const gravelP=(px,r)=>{const V=VOR(r,16);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const o=V(x,y);px(x,y,o.e<.75?hsl(20,6,22+r()*5):hsl(o.v<.35?25:o.v<.7?210:0,o.v<.35?16:6,36+o.v*26-(o.dx+o.dy)*1.8+(r()-.5)*5));}};
const oreP=(h,s,l)=>(px,r)=>{stoneP(222,10,53)(px,r);const k=4+(r()*2|0);for(let i=0;i<k;i++){const cx=1+(r()*13|0),cy=1+(r()*13|0),pts=[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1],[2,1],[1,2]].filter((q,j)=>j<4||r()<.45);
  for(const [a,b] of pts)px(cx+a+1,cy+b+1,hsl(0,0,32));for(const [a,b] of pts){const t=a+b;px(cx+a,cy+b,hsl(h,s,l+(t<=0?14:t>=2?-10:0)+(r()-.5)*4));}}};
const logSide=(h,s,l)=>(px,r)=>{const col=[];for(let x=0;x<16;x++)col.push(r());const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const seam=(x+(y>>2))%16,g=col[x]<.28&&(y+x*5)%9!==0;let P=l+(col[x]-.5)*7+(n(x,y)-.5)*7+(r()-.5)*4;if(g)P-=11;else if(col[(x+15)%16]<.28)P+=6;
    if(col[seam]<.15&&y%4<3)P+=y%4===0?5:-5;px(x,y,hsl(h,s,P));}
  if(r()<.7){const kx=2+(r()*11|0),ky=2+(r()*11|0);for(const [a,b,d] of [[0,-1,-4],[0,0,-14],[1,0,-12],[0,1,-10],[1,1,-14],[1,2,-4]])px(kx+a,ky+b,hsl(h,s,l+d));}};   // bark grooves and a knot (v43)
const logTop=(h,s,l,rh,rs,rl)=>(px,r)=>{const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const ch=Math.max(Math.abs(x-7.5),Math.abs(y-7.5)),d=ch*.55+Math.hypot(x-7.5,y-7.5)*.45;
  if(ch>6.5)px(x,y,hsl(h,s,l+(r()-.5)*8-(ch>7?4:0)));else{const w=d+(n(x,y)-.5)*.7;px(x,y,hsl(rh,rs,(d<.9?rl-10:Math.floor(w*.9)%2?rl+7:rl)+(r()-.5)*4));}}};   // growth rings (v43)
const leaves=(h,s,l)=>(px,r)=>{const V=VOR(r,11);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const o=V(x,y);if(o.e<.55&&r()<.7||r()<.05)continue;px(x,y,hsl(h+(o.v-.5)*10,s,l+(o.v-.5)*10-(o.dx+o.dy)*2.2+(o.e<1?-7:0)+(r()-.5)*6));}};   // leaf clumps lit from the top left (v43)
const planks=(h,s,l)=>(px,r)=>{const ph=[0,1,2,3].map(()=>r()*6),jt=[0,1,2,3].map(()=>r()*16|0);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const row=y>>2,yy=y&3;let P;if(yy===3)P=l-17;else if(x===jt[row])P=l-13;else{P=l+Math.sin(x*Math.PI/4+ph[row]+yy*1.3)*3.2+(yy===0?4:0)+(r()-.5)*4;if(x===(jt[row]+1)%16)P+=3;}px(x,y,hsl(h,s,P));}
  for(let row=0;row<4;row++){const x=jt[row];px((x+2)%16,row*4+1,hsl(h,s*.6,l-13));}};   // boards with grain, joints and nails (v43)
const bricks=(h,s,l,ml,bw,bh)=>each((px,r,x,y)=>{const row=Math.floor(y/bh),sx=x+(row%2)*(bw>>1),mx=sx%bw,bi=Math.floor(sx/bw);px(x,y,(y%bh===bh-1||mx===bw-1)?J(0,0,ml,6,r):J(h,s,l+((y%bh===0||mx===0)?6:(y%bh===bh-2||mx===bw-2)?-4:0)+((row*7+bi*13)%5-2)*1.6,8,r));});
const metal=(h,s,l)=>each((px,r,x,y)=>px(x,y,(x===0||y===0)?hsl(h,s,l+18):(x===15||y===15)?hsl(h,s,l-22):((x===3||x===12)&&(y===3||y===12))?hsl(h,s,l-10):J(h,s,l,6,r)));
const gem=(h,s,l)=>(px,r)=>{stoneP(222,10,53)(px,r);for(let k=0;k<4;k++){const cx=2+Math.floor(r()*11),cy=2+Math.floor(r()*11);px(cx+1,cy+2,hsl(0,0,32));px(cx+2,cy+1,hsl(0,0,32));px(cx,cy-1,hsl(h,s,l+6));px(cx-1,cy,hsl(h,s,l+4));px(cx+1,cy,hsl(h,s,l));px(cx,cy+1,hsl(h,s,l-4));px(cx+1,cy+1,hsl(h,s,l-16));px(cx,cy,hsl(h,s,l+28));}};
const wool=(h,s,l)=>each((px,r,x,y)=>px(x,y,J(h,s,l+((x+y)%3===0?-5:0),7,r)));
const cross=(stem,head)=>(px,r)=>{for(let y=6;y<16;y++)px(7+(y%3===0?1:0),y,stem);head(px,r);};
// blocks
tile("grass_top",grassP(95,48,49));tile("grass_side",sideBand(dirtP(28,40,36),(x,y,d,r)=>hsl(95+(r()-.5)*8,48,(y===0?47:44)-(y/d)*7+(r()-.5)*7)));tile("dirt",dirtP(28,40,36));tile("stone",stoneP(222,10,53));
tile("sand",sandP(41,64,78));tile("water",(px,r)=>{const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,hsl(187,72,43+Math.sin((y+n(x,y)*4)*Math.PI/4)*3+(r()-.5)*4));for(let k=0;k<7;k++){const x=r()*14|0,y=r()*16|0;px(x,y,hsl(200,70,62));px(x+1,y,hsl(200,70,58));px(x+2,y,hsl(205,70,52));}});tile("oak_log",logSide(28,45,32));tile("oak_top",logTop(28,45,28,35,50,44));
tile("oak_leaves",leaves(115,50,30));tile("oak_planks",planks(34,50,52));
tile("glass",each((px,r,x,y)=>{if(x===0||y===0||x===15||y===15||(x===y&&x>3&&x<8))px(x,y,"rgba(220,240,255,.95)");}));
tile("cobble",cobbleP);
tile("coal_ore",oreP(0,0,14));tile("iron_ore",oreP(25,55,68));tile("brick",bricks(8,55,42,75,8,4));
tile("snow",(px,r)=>{const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,r()<.03?hsl(0,0,100):hsl(205,30,94+(n(x,y)-.5)*5+(r()-.5)*2));});tile("snow_side",sideBand(dirtP(28,40,36),(x,y,d,r)=>hsl(205,28,97-y*1.4+(r()-.5)*3)));tile("bedrock",(px,r)=>{const V=VOR(r,10);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const o=V(x,y);px(x,y,hsl(0,0,o.e<.9?7:14+o.v*22-(o.dx+o.dy)*1.5+(r()-.5)*6));}});tile("gold_ore",oreP(50,95,58));
tile("coal",each((px,r,x,y)=>{if(Math.hypot(x-7.5,y-7.5)<6)px(x,y,J(0,0,14,10,r));}));tile("iron_block",metal(0,0,80));tile("gold_block",metal(48,90,58));
tile("lamp",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?J(30,40,30,6,r):J(45,100,Math.max(55,85-d*4),6,r));}));
tile("wool_red",wool(0,65,45));tile("wool_blue",wool(220,60,45));tile("wool_yellow",wool(50,85,55));tile("wool_white",wool(0,0,90));
tile("bookshelf",(px,r)=>{const cols=[0,210,120,45,280];for(let y=0;y<T;y++)for(let x=0;x<T;x++){if(y===0||y===15||y===7||y===8)px(x,y,J(34,50,40,6,r));else px(x,y,J(cols[Math.floor(x/3)%5],50,38,10,r));}});
tile("clay",fill(210,10,62,6));
// new blocks (2026-11-29, Barbara: "more blocks")
tile("birch_log",each((px,r,x,y)=>px(x,y,(r()<.08||((y*7+x*3)%23===0))?J(0,0,18,6,r):J(40,15,88,6,r))));tile("birch_top",logTop(40,15,85,40,45,62));
tile("birch_leaves",leaves(85,45,42));tile("birch_planks",planks(42,45,70));
tile("spruce_log",logSide(20,40,20));tile("spruce_top",logTop(20,40,18,28,40,34));tile("spruce_leaves",leaves(150,35,24));tile("spruce_planks",planks(25,40,32));
tile("gravel",gravelP);tile("mossy",(px,r)=>{cobbleP(px,r);const n=NZ(r,4);for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(n(x,y)>.52&&r()<.85)px(x,y,hsl(100+(r()-.5)*10,45,30+(n(x,y)-.5)*16+(r()-.5)*6));});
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
tile("sandstone_side",each((px,r,x,y)=>px(x,y,(y===0||y===15||y===11)?J(45,45,62,4,r):J(46,50,72,6,r))));tile("sandstone_top",sandP(46,50,74));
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
  if(kind==="shovel"){for(let x=8;x<15;x++)for(let y=0;y<8;y++){const d=Math.abs(x-11.5)+Math.abs(y-3.5);if(d<=3.6)px(x,y,d<1.5?c(10):c(-4));}}
  if(kind==="hoe"){for(let x=6;x<14;x++){px(x,2,c(12));px(x,3,c(-6));}px(12,4,c(-12));px(13,4,c(-12));px(13,5,c(-18));}};
["pick","axe","shovel","sword","hoe"].forEach(k=>[0,1,2,3].forEach(tr=>tile(`${k}_${tr}`,toolTile(k,tr))));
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
// 2026-12-01 (Barbara: "make more stuff like minecraft, keep building"): farming, doors, stairs, slabs, fences, ladders, panes, lava, buckets, bow, TNT
tile("seeds",px=>{[[4,9],[6,6],[8,10],[10,7],[11,11],[5,12],[9,4],[12,8]].forEach(([x,y],i)=>{px(x,y,hsl(75,45,i%2?42:52));px(x+1,y,hsl(75,40,34));px(x,y+1,hsl(70,40,28));});});
const crop=st=>(px,r)=>{for(let b=0;b<5;b++){const x0=2+b*3,top=15-[4,7,10][st];for(let y=15;y>=top;y--)px(x0+((y+b)%4===0?1:0),y,hsl(105-st*10,55,36+st*4));px(x0-1,top+1,hsl(100,55,44));if(st===2){px(x0+1,top,hsl(70,55,52));}}};
tile("crop0",crop(0));tile("crop1",crop(1));tile("crop2",crop(2));
tile("bone_meal",blob(8,9.5,5.5,4.5,(d,x,y)=>hsl(45,12,((x*7+y*3)%5===0)?78:96-d*10)));
const doorPic=top=>each((px,r,x,y)=>{const rim=x<1||x>14||(top?y<1:y>14);if(rim)return px(x,y,hsl(30,45,25));
  if(top&&y>=3&&y<=11&&x>=3&&x<=12)return px(x,y,(x===7||x===8||y===7)?hsl(30,45,30):"rgba(205,232,255,.96)");if(!top&&(x===12||x===13)&&(y===1||y===2))return px(x,y,hsl(0,0,70));
  px(x,y,(x===7||(top?false:y===7))?hsl(30,45,32):J(32,50,44,6,r));});
tile("door_bottom",doorPic(false));tile("door_top",doorPic(true));
tile("door_item",px=>{for(let y=0;y<16;y++)for(let x=4;x<12;x++){const rim=x===4||x===11||y===0||y===15;px(x,y,rim?hsl(30,45,25):(y>=2&&y<=6&&x>=6&&x<=9)?hsl(205,60,85):(x===10&&y===9)?hsl(0,0,72):hsl(32,50,44));}});
tile("ladder",each((px,r,x,y)=>{if(x===2||x===3||x===12||x===13)px(x,y,J(30,45,x%2?36:30,6,r));else if(y%4===1||y%4===2)px(x,y,J(32,48,y%4===1?44:34,6,r));}));
tile("lava",each((px,r,x,y)=>px(x,y,((x*3+y*7+((x*y)%5))%9<2)?J(45,100,62,6,r):J(16,95,46,10,r))));
const bucketPic=fillC=>px=>{for(let y=5;y<15;y++){const a=3+Math.floor((y-5)/4),b=12-Math.floor((y-5)/4);for(let x=a;x<=b;x++)px(x,y,y===5?hsl(0,0,88):x===a||x===b?hsl(0,0,52):hsl(0,0,72));}
  for(let x=4;x<=11;x++){const y=Math.round(4-Math.sin((x-4)/7*Math.PI)*3);px(x,y,hsl(0,0,45));}if(fillC)for(let x=4;x<=11;x++){px(x,6,fillC);px(x,7,fillC);}};
tile("bucket",bucketPic(null));tile("water_bucket",bucketPic(hsl(210,75,50)));tile("lava_bucket",bucketPic(hsl(22,100,52)));
tile("bow",px=>{for(let a=0;a<=20;a++){const t=a/20*Math.PI/2,x=Math.round(2+11*Math.cos(t)),y=Math.round(2+11*Math.sin(t));px(x,y,hsl(28,50,32));px(x-1,y,hsl(28,50,42));}for(let k=0;k<=10;k++)px(2+k+ (k>4?0:0),13-k,hsl(0,0,88));});
tile("arrow",px=>{for(let k=0;k<10;k++)px(3+k,12-k,hsl(30,40,38));[[12,2],[13,2],[13,3],[11,2],[13,4],[12,3]].forEach(([x,y])=>px(x,y,hsl(0,0,70)));[[2,12],[2,13],[3,13],[1,12],[3,14],[2,11],[4,13]].forEach(([x,y])=>px(x,y,hsl(0,0,95)));});
const TNTW={T:["###",".#.",".#.",".#.",".#."],N:["#.#","###","###","#.#","#.#"]};
tile("tnt_side",each((px,r,x,y)=>{let c=J(2,75,46,8,r);if(y>=5&&y<=11){c=hsl(0,0,94);const L=["T","N","T"][Math.floor((x-2)/4)],col=(x-2)%4,row=y-6;if(x>=2&&x<14&&col<3&&row>=0&&row<5&&L&&TNTW[L][row][col]==="#")c=hsl(0,0,12);}else if(y===4||y===12)c=hsl(0,60,30);px(x,y,c);}));
tile("tnt_top",each((px,r,x,y)=>px(x,y,(x>=6&&x<=9&&y>=6&&y<=9)?((x+y)%2?hsl(0,0,20):hsl(30,30,60)):J(2,75,44,8,r))));tile("tnt_bottom",fill(2,70,36,6));
tile("gunpowder",blob(8,10,6,4,(d,x,y)=>hsl(0,0,((x*5+y*3)%7===0)?70:40-d*12)));
tile("flint",px=>{for(let y=3;y<14;y++)for(let x=4;x<13;x++){if(Math.abs(x-8)+Math.abs(y-8)*.7>5)continue;px(x,y,hsl(0,0,x+y<15?34:18));}});
tile("flint_steel",px=>{for(let a=0;a<24;a++){const t=a/24*Math.PI*1.5+.6,x=Math.round(6+4*Math.cos(t)),y=Math.round(6+4*Math.sin(t));px(x,y,hsl(0,0,75));px(x+1,y,hsl(0,0,55));}for(let y=9;y<15;y++)for(let x=9;x<15;x++)if(x+y>19&&x+y<27)px(x,y,hsl(0,0,x>y?32:20));});
tile("feather",px=>{for(let k=0;k<12;k++){px(3+k,13-k,hsl(0,0,70));for(let s=1;s<=3;s++){if(k<2||k>10)continue;px(3+k-s,13-k-s+1,hsl(0,0,96-s*3));px(3+k+s-1,13-k+s,hsl(0,0,92-s*3));}}});
// 2026-12-01 v6 (Barbara: "add villager trading and wolves you can tame and other animals and more biomes and stuff to craft and more caves")
tile("jungle_log",logSide(30,40,30));tile("jungle_top",logTop(30,40,28,35,50,48));tile("jungle_leaves",leaves(110,70,28));tile("jungle_planks",planks(22,45,46));
tile("acacia_log",logSide(20,8,42));tile("acacia_top",logTop(20,8,40,18,60,52));tile("acacia_leaves",leaves(80,45,36));tile("acacia_planks",planks(18,62,50));
tile("cherry_log",logSide(330,22,24));tile("cherry_top",logTop(330,22,24,350,40,72));tile("cherry_leaves",leaves(330,70,80));tile("cherry_planks",planks(355,45,80));
tile("drygrass_top",fill(55,45,50,12));tile("drygrass_side",topBand(fill(28,40,36,12),55,45,50));
tile("mud",fill(20,15,24,8));tile("red_sand",sandP(22,70,52));
tile("red_sandstone_side",each((px,r,x,y)=>px(x,y,(y===0||y===15||y===11)?J(18,60,40,4,r):J(20,65,50,6,r))));tile("red_sandstone_top",fill(20,62,48,5));
tile("tc_orange",fill(25,65,48,5));tile("tc_yellow",fill(42,70,55,5));tile("tc_white",fill(20,20,78,4));tile("tc_brown",fill(20,40,30,5));
tile("bamboo",px=>{for(let y=0;y<16;y++){const j=y%5===0;px(6,y,hsl(85,50,j?30:40));px(7,y,hsl(85,55,j?34:48));px(8,y,hsl(85,50,j?30:42));}[[9,3],[10,2],[11,2],[5,9],[4,8],[3,8]].forEach(([x,y])=>px(x,y,hsl(100,55,38)));});
tile("sugar_cane",px=>{for(const x0 of [3,7,11])for(let y=0;y<16;y++)px(x0+(y%7===0?1:0),y,hsl(95,45,y%4===0?40:58));[[5,4],[9,9],[13,6]].forEach(([x,y])=>{px(x,y,hsl(100,50,45));px(x+1,y-1,hsl(100,50,45));});});
tile("dripstone",each((px,r,x,y)=>px(x,y,J(25,22,(x+Math.floor(r()*2))%4===0?38:48,6,r))));
tile("pointed_dripstone",px=>{for(let y=2;y<16;y++){const w=Math.floor((y-1)/4);for(let x=8-w;x<=8+w;x++)px(x,y,hsl(25,22,x===8-w?36:50));}});
tile("amethyst",each((px,r,x,y)=>px(x,y,((x*3+y*5)%7===0)?J(280,70,82,6,r):J(275,55,52,12,r))));
tile("amethyst_cluster",px=>{[[7,2,13],[4,6,13],[10,5,13],[2,9,14],[12,8,14]].forEach(([x0,y0,y1])=>{for(let y=y0;y<=y1;y++){px(x0,y,hsl(280,70,y===y0?90:70));px(x0+1,y,hsl(275,55,52));}});});
tile("calcite",fill(0,0,88,6));tile("copper_ore",oreP(22,70,52));tile("copper_block",metal(22,62,52));
tile("lantern",px=>{for(let y=4;y<14;y++)for(let x=4;x<12;x++){const rim=x===4||x===11||y===4||y===13||y===8;px(x,y,rim?hsl(220,10,22):J(42,100,68,8,()=>Math.random()));}px(7,3,hsl(220,10,30));px(8,3,hsl(220,10,30));px(7,2,hsl(220,10,40));px(8,1,hsl(220,10,40));});
const sglass=h=>each((px,r,x,y)=>{if(x===0||y===0||x===15||y===15)px(x,y,hsl(h,70,38));else if((x+y)%2===0||(x===y&&x>3&&x<8))px(x,y,hsl(h,75,58));});
tile("glass_red",sglass(0));tile("glass_blue",sglass(220));tile("glass_yellow",sglass(50));tile("glass_green",sglass(110));
tile("moss",fill(95,55,36,14));
tile("emerald",each((px,r,x,y)=>{const d=Math.abs(x-7.5)*1.4+Math.abs(y-7.5);if(d<8)px(x,y,hsl(140,75,d<3?78:48-d*2));}));
tile("raw_rabbit",meat(5,45,60));tile("cooked_rabbit",meat(25,50,40));
const fishPic=(h,s,l)=>px=>{blob(7,8,5.5,3.2,(d,x,y)=>hsl(h,s,l+(y<7?10:0)-d*8))(px);for(let y=5;y<12;y++){const w=Math.abs(y-8.5);px(13,y,hsl(h,s,l-8));if(w<2.5)px(14,y,hsl(h,s,l-12));}px(4,7,hsl(0,0,10));};
tile("raw_fish",fishPic(205,40,60));tile("cooked_fish",fishPic(28,55,46));
tile("milk_bucket",bucketPic(hsl(0,0,98)));tile("egg",blob(8,9,4.5,5.5,(d,x,y)=>hsl(38,45,x<7&&y<8?94:85-d*8)));
tile("sugar",px=>{for(let k=0;k<26;k++){const x=3+((k*7)%10),y=7+((k*5)%7);px(x,y,hsl(0,0,k%3?96:84));}});
tile("cake",px=>{for(let y=6;y<14;y++)for(let x=1;x<15;x++)px(x,y,y<8?hsl(0,0,97):y===9?hsl(350,70,55):hsl(32,55,62));[[3,5],[7,5],[11,5]].forEach(([x,y])=>{px(x,y,hsl(355,80,48));px(x+1,y,hsl(355,80,48));});});
tile("pumpkin_pie",px=>{for(let y=7;y<13;y++)for(let x=2;x<14;x++)px(x,y,y===7?hsl(30,70,40):y>11?hsl(35,50,66):hsl(28,80,52));});
tile("paper",px=>{for(let y=2;y<14;y++)for(let x=3;x<13;x++)px(x+(y>>3),y,hsl(45,25,y%3===0?86:95));});
tile("book",px=>{for(let y=2;y<14;y++)for(let x=3;x<13;x++)px(x,y,x<5?hsl(25,50,28):y===2||y===13?hsl(25,50,30):x===12?hsl(45,30,92):hsl(25,55,40));});
tile("copper_ingot",px=>{for(let y=6;y<12;y++)for(let x=2+(11-y)/2;x<14-(11-y)/2;x++)px(Math.floor(x),y,hsl(22,65,y===6?72:y>9?38:52));});
tile("amethyst_shard",px=>{for(let k=0;k<10;k++){px(4+k,12-k,hsl(280,60,72));px(5+k,12-k,hsl(275,55,50));if(k>2&&k<8)px(4+k,11-k,hsl(280,70,86));}});
tile("spyglass",px=>{for(let k=0;k<11;k++){for(let w=0;w<3;w++)px(3+k+w,12-k+w-1,k<4?hsl(22,62,46):hsl(22,55,58+w*6));}px(13,2,hsl(280,60,70));px(14,2,hsl(280,60,70));});
tile("compass",px=>{blob(8,8,6,6,d=>hsl(0,0,d>.75?40:78))(px);for(let k=0;k<4;k++){px(8,4+k,hsl(0,80,50));px(8,8+k,hsl(0,0,30));}});
tile("clock",px=>{blob(8,8,6,6,d=>hsl(48,85,d>.75?38:62))(px);blob(8,8,4,4,(d,x,y)=>y<8?hsl(205,70,60):hsl(220,50,22))(px);px(8,8,hsl(0,0,95));px(9,7,hsl(0,0,95));});
// 2026-12-01 v7 (Barbara: "add horses to ride and boats and fishing")
tile("saddle",px=>{for(let y=4;y<13;y++)for(let x=2;x<14;x++){const d=Math.abs(x-7.5)/6+Math.abs(y-8)/5;if(d<1)px(x,y,y<6&&x>4&&x<11?hsl(25,55,24):hsl(25,55,d>.8?28:38));}px(4,12,hsl(0,0,70));px(11,12,hsl(0,0,70));px(4,13,hsl(0,0,55));px(11,13,hsl(0,0,55));});
tile("boat",px=>{for(let y=6;y<12;y++)for(let x=1;x<15;x++){const a=y-6;if(x<1+a*0+(y>9?y-9:0)||x>14-(y>9?y-9:0))continue;px(x,y,y===6?hsl(34,50,62):y===11?hsl(30,45,30):hsl(34,50,48));}for(let y=2;y<9;y++){px(4+((y)>>2),y,hsl(30,45,32));px(11-((y)>>2),y,hsl(30,45,32));}});
tile("fishing_rod",px=>{for(let k=0;k<12;k++){px(2+k,14-k,hsl(30,45,k<3?26:38));}for(let y=3;y<13;y++)px(13,y,hsl(0,0,90));px(13,13,hsl(0,0,60));px(12,13,hsl(0,0,60));});
// 2026-12-01 v8 (Barbara: "add the nether world and minecarts and more stuff"): the Underworld, rails and minecarts, a jukebox
tile("netherrack",each((px,r,x,y)=>px(x,y,J(358,45,((x*5+y*3)%7<2)?24:34,10,r))));tile("soul_sand",each((px,r,x,y)=>px(x,y,((x%5===1||x%5===3)&&(y%6===2||y%6===3))?hsl(25,30,16):J(25,28,34,8,r))));
tile("glowstone",each((px,r,x,y)=>px(x,y,((x>>1)+(y>>1)*3)%4===0?J(40,90,82,6,r):J(36,80,55,12,r))));tile("quartz_ore",(px,r)=>{each((p2,r2,x,y)=>p2(x,y,J(358,45,30,10,r2)))(px,r);for(let k=0;k<6;k++){const cx=1+Math.floor(r()*13),cy=1+Math.floor(r()*13);px(cx,cy,hsl(30,20,92));px(cx+1,cy,hsl(30,15,84));px(cx,cy+1,hsl(30,15,80));}});
tile("quartz",px=>{for(let k=0;k<9;k++){px(4+k,11-k%3-(k>>1),hsl(30,15,95));px(5+k,12-k%3-(k>>1),hsl(30,15,82));}});tile("quartz_block",each((px,r,x,y)=>px(x,y,J(30,15,(x===0||y===0)?96:88,4,r))));
tile("nether_bricks",bricks(355,40,20,12,8,4));tile("magma",each((px,r,x,y)=>px(x,y,((x*7+y*11+((x^y)&3))%9<2)?J(30,100,55,8,r):J(12,70,22,8,r))));
tile("crimson_stem",logSide(345,55,30));tile("crimson_top",logTop(345,55,30,350,40,40));tile("crimson_wart",leaves(355,70,38));
tile("portal",each((px,r,x,y)=>{if((x+y+((x*y)>>2))%2===0)px(x,y,hsl(275,85,40+((x*3+y*5)%5)*6));}));
tile("rail",px=>{for(let y=0;y<16;y++){if(y%4===1||y%4===2)for(let x=1;x<15;x++)px(x,y,hsl(30,45,y%4===1?40:32));px(3,y,hsl(0,0,72));px(4,y,hsl(0,0,55));px(11,y,hsl(0,0,72));px(12,y,hsl(0,0,55));}});
tile("powered_rail",px=>{for(let y=0;y<16;y++){if(y%4===1||y%4===2)for(let x=1;x<15;x++)px(x,y,hsl(30,45,y%4===1?40:32));px(3,y,hsl(48,90,60));px(4,y,hsl(45,85,42));px(11,y,hsl(48,90,60));px(12,y,hsl(45,85,42));px(7,y,hsl(0,80,y%4?40:55));px(8,y,hsl(0,80,y%4?40:55));}});
tile("minecart",px=>{for(let y=5;y<13;y++)for(let x=1;x<15;x++){const edge=x===1||x===14||y===12||y===5;px(x,y,edge?hsl(0,0,40):y<7?hsl(0,0,30):hsl(0,0,62));}[[4,13],[11,13]].forEach(([x,y])=>{px(x,y,hsl(0,0,20));px(x+1,y,hsl(0,0,20));px(x,y+1,hsl(0,0,20));px(x+1,y+1,hsl(0,0,20));});});
tile("jukebox_side",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(25,45,26):J(25,45,36,8,r))));tile("jukebox_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||x===15||y===0||y===15)?hsl(25,45,26):d<4?hsl(0,0,d<1.5?60:12):J(25,45,38,8,r));}));
tile("music_disc",px=>{for(let y=1;y<15;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-7.5,y-7.5);if(d<7)px(x,y,d<1.2?hsl(0,0,90):d<2.6?hsl(200,80,55):(Math.floor(d*1.5)%2?hsl(0,0,14):hsl(0,0,22)));}});
// 2026-12-01 v9 (Barbara: "add more mobs and stuff like minecraft")
tile("ink_sac",blob(8,9,5,5.5,(d,x,y)=>hsl(230,20,x<7&&y<8?30:14)));tile("slimeball",blob(8,8,5,5,(d,x,y)=>hsl(110,55,x<7&&y<7?72:52-d*10)));
tile("slime_block",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15,c=x>3&&x<12&&y>3&&y<12;px(x,y,e?hsl(110,50,48):c?J(110,55,50,6,r):J(110,60,66,6,r));}));
tile("shadow_pearl",blob(8,8,5.5,5.5,(d,x,y)=>hsl(170,55,(x<7&&y<7)?60:d>.6?16:30)));tile("snowball",blob(8,8,5,5,(d,x,y)=>hsl(200,20,x<7&&y<7?99:92-d*12)));
tile("beehive_side",each((px,r,x,y)=>px(x,y,y%5===0?J(40,55,36,4,r):J(42,60,58,6,r))));tile("beehive_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(35,50,38):J(42,60,60,6,r))));
tile("beehive_front",each((px,r,x,y)=>px(x,y,(x>=5&&x<=10&&y>=6&&y<=10)?hsl(30,40,12):y%5===0?J(40,55,36,4,r):J(42,60,58,6,r))));
tile("honey_bottle",px=>{for(let y=4;y<15;y++)for(let x=4;x<12;x++){const w=y<7?1:3;if(Math.abs(x-7.5)>w+.5)continue;px(x,y,y<7?hsl(200,30,85):(x===4||x===11||y===14)?hsl(35,90,38):hsl(40,95,52));}px(7,3,hsl(30,40,40));px(8,3,hsl(30,40,40));});
// 2026-12-01 v10 (Barbara: "add more stuff like minecraft"): experience and enchanting, brewing potions, shields, signs, thunderstorms
tile("lapis",px=>{[[5,6],[9,4],[7,9],[11,8],[4,11],[9,12]].forEach(([x,y])=>{px(x,y,hsl(225,75,58));px(x+1,y,hsl(225,75,42));px(x,y+1,hsl(225,75,34));px(x+1,y+1,hsl(225,80,48));});});
tile("enchant_top",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15;px(x,y,e?hsl(0,0,12):(x>3&&x<12&&y>4&&y<11)?((x===7||x===8)?hsl(0,60,28):hsl(40,30,88)):J(350,60,26,6,r));}));
tile("enchant_side",each((px,r,x,y)=>px(x,y,y<5?J(350,60,26,6,r):((x*3+y)%7===0?hsl(185,80,55):J(260,20,10,4,r)))));
const bottle=c=>px=>{for(let y=3;y<15;y++)for(let x=3;x<13;x++){const w=y<7?1:4;if(Math.abs(x-7.5)>w+.5)continue;const rim=Math.abs(x-7.5)>w-.5||y===14;px(x,y,y<7?hsl(200,25,82):rim?hsl(200,20,70):c?c(y):"rgba(220,235,255,.4)");}px(7,2,hsl(30,40,40));px(8,2,hsl(30,40,40));};
tile("glass_bottle",bottle(null));tile("water_bottle",bottle(y=>hsl(215,75,y>11?42:55)));tile("awkward_potion",bottle(y=>hsl(205,55,y>11?50:62)));
const POTS=[["swift","Potion of Swiftness",195,80],["leap","Potion of Leaping",110,70],["heal","Potion of Healing",350,80],["fireres","Potion of Fire Resistance",30,90],["waterbr","Potion of Water Breathing",230,70],["night","Potion of Night Vision",250,70],["invis","Potion of Invisibility",0,0],["regen","Potion of Regeneration",320,65]];
POTS.forEach(([k,,h,sat])=>tile("pot_"+k,bottle(y=>hsl(h,sat,(k==="invis"?80:52)-(y>11?10:0)))));
tile("brewing_stand",px=>{for(let y=1;y<14;y++){px(7,y,hsl(40,40,30));px(8,y,hsl(40,40,38));}for(let x=2;x<14;x++){px(x,14,hsl(0,0,40));px(x,15,hsl(0,0,30));}[[3,9],[12,9]].forEach(([x,y])=>{for(let k=0;k<4;k++)px(x+(x<8?k:-k),y+k>>0,hsl(0,0,70));px(x,y+4,hsl(200,40,70));});});
tile("brewing_base",each((px,r,x,y)=>px(x,y,J(0,0,32,8,r))));
tile("shield",px=>{for(let y=1;y<15;y++)for(let x=2;x<14;x++){const w=y<10?5.5:5.5-(y-9)*1.1;if(Math.abs(x-7.5)>w)continue;const rim=Math.abs(x-7.5)>w-1.2||y===1;px(x,y,rim?hsl(0,0,62):(x===7||x===8||y===6)?hsl(30,45,30):hsl(30,50,46));}});
tile("sign",px=>{for(let y=2;y<10;y++)for(let x=1;x<15;x++)px(x,y,(x===1||x===14||y===2||y===9)?hsl(30,45,32):hsl(34,50,54));for(const y of [4,6])for(let x=3;x<13;x++)if(x%3)px(x,y,hsl(30,30,25));for(let y=10;y<15;y++){px(7,y,hsl(30,45,30));px(8,y,hsl(30,45,38));}});
tile("lightning_rod",px=>{for(let y=2;y<16;y++){px(7,y,hsl(22,62,y<4?70:50));px(8,y,hsl(22,55,40));}px(6,2,hsl(22,62,62));px(9,2,hsl(22,62,62));});
// 2026-12-01 v11 (Barbara: "add more stuff like minecraft"): the Starfall (floating islands and the Void Wyrm), gliders, fireworks, campfires
tile("star_stone",each((px,r,x,y)=>px(x,y,J(55,45,(x*7+y*3)%11<2?70:80,7,r))));tile("star_bricks",bricks(55,40,78,62,8,8));
tile("star_crystal",each((px,r,x,y)=>{const d=Math.abs(x-7.5)+Math.abs(y-7.5);px(x,y,d<7?hsl(290,80,d<3?92:70-d*3):(x+y)%3?"rgba(0,0,0,0)":hsl(280,70,40));}));
tile("sky_portal",each((px,r,x,y)=>{const v=r();px(x,y,v>.95?hsl(55,80,90):v>.9?hsl(200,70,70):hsl(260,60,v*10+6));}));
tile("star_eye",px=>{blob(8,8,6,6,(d,x,y)=>hsl(170,60,d>.7?22:38))(px);blob(8,8,2.5,3.5,()=>hsl(55,90,72))(px);px(8,8,hsl(0,0,10));});
tile("glider",px=>{for(let y=1;y<15;y++)for(let x=1;x<15;x++){const side=x<8?x:15-x;if(y<2+side*.2||y>13-side*.9)continue;px(x,y,(x===7||x===8)?hsl(260,30,30):((x+y)%4===0)?hsl(265,40,58):hsl(265,45,46));}});
tile("wyrm_egg",each((px,r,x,y)=>{const d=((x-7.5)/6.5)**2+((y-8.5)/7.5)**2;if(d<1)px(x,y,(x*5+y*3)%9===0?hsl(300,90,70):hsl(275,60,d>.7?12:20));}));
tile("firework",px=>{for(let y=5;y<15;y++)for(let x=6;x<10;x++)px(x,y,y<8?hsl(0,75,50):hsl(0,0,y%3?92:80));for(let y=0;y<5;y++)px(7+(y%2),y,hsl(30,40,y<2?70:40));});
tile("campfire_log",logSide(28,45,30));tile("campfire_top",each((px,r,x,y)=>px(x,y,(x>4&&x<11&&y>4&&y<11)?J(30,100,55,15,r):J(28,40,26,8,r))));
// 2026-12-01 v12 (Barbara: "add more stuff like minecraft"): redstone
tile("redstone_ore",oreP(0,85,45));tile("redstone_dust",px=>{[[5,7],[8,5],[10,8],[7,10],[4,11],[11,11],[8,8]].forEach(([x,y])=>{px(x,y,hsl(0,90,48));px(x+1,y,hsl(0,85,32));px(x,y+1,hsl(0,85,38));});});
tile("wire_on",fill(0,95,52,10));tile("wire_off",fill(0,70,24,6));tile("redstone_block",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,80,30):((x*3+y*5)%7===0?hsl(0,90,62):J(0,85,42,8,r)))));
tile("rtorch",px=>{for(let y=6;y<16;y++){px(7,y,hsl(30,45,30));px(8,y,hsl(30,45,40));}[[7,5],[8,5],[7,4],[8,4],[7,3],[8,3]].forEach(([x,y],i)=>px(x,y,hsl(0,95,i<2?40:55)));px(7,2,hsl(10,100,70));});
tile("lever",px=>{for(let y=10;y<15;y++)for(let x=4;x<12;x++)px(x,y,hsl(0,0,y===10?62:48));for(let k=0;k<8;k++){px(7+(k>>2),10-k,hsl(30,45,38));}px(9,2,hsl(30,45,30));});
tile("button",px=>{for(let y=6;y<11;y++)for(let x=4;x<12;x++)px(x,y,hsl(0,0,y===6||x===4?66:52));});tile("plate",px=>{for(let y=4;y<12;y++)for(let x=1;x<15;x++)px(x,y,hsl(0,0,(y===4||x===1)?66:52));});
tile("lamp_off",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15||((x===5||x===10)&&y>2&&y<13)||((y===5||y===10)&&x>2&&x<13);px(x,y,e?hsl(25,40,28):J(30,40,34,8,r));}));
tile("lamp_on",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15||((x===5||x===10)&&y>2&&y<13)||((y===5||y===10)&&x>2&&x<13);px(x,y,e?hsl(30,60,45):J(42,100,72,10,r));}));
tile("piston_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(30,45,30):(x>5&&x<10&&y>5&&y<10)?hsl(0,0,60):J(34,50,52,6,r))));
tile("sticky_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(30,45,30):(x>2&&x<13&&y>2&&y<13)?J(110,55,52,8,r):J(34,50,52,6,r))));
tile("piston_side",each((px,r,x,y)=>px(x,y,y<4?J(34,50,50,6,r):(x===7||x===8)&&y<12?hsl(0,0,58):J(0,0,44,10,r))));tile("piston_bottom",each((px,r,x,y)=>px(x,y,(x>5&&x<10&&y>5&&y<10)?hsl(0,0,30):J(0,0,44,10,r))));
tile("note_block",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(25,45,26):((x>5&&x<8&&y>3&&y<11)||(x>=7&&x<11&&y>3&&y<6)||(x>3&&x<8&&y>8&&y<12))?hsl(0,0,12):J(25,45,38,8,r))));
// 2026-12-01 v13 (Barbara: "add more stuff like minecraft"): structures, maps, witches, soggy shamblers, tridents, building blocks
tile("map_item",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const e=x===2||y===2||x===13||y===13;px(x,y,e?hsl(40,30,62):((x*3+y*5)%7<3)?hsl(110,40,52):((x+y*2)%9<2)?hsl(210,60,60):hsl(45,35,80));}});
tile("treasure_map",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const e=x===2||y===2||x===13||y===13;px(x,y,e?hsl(30,40,50):hsl(40,45,78));}for(let k=0;k<5;k++){px(6+k,6+k,hsl(0,85,45));px(10-k,6+k,hsl(0,85,45));}});
tile("trapdoor",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15||x===7||x===8)?hsl(30,45,30):((x>2&&x<6||x>9&&x<13)&&(y>2&&y<6||y>9&&y<13))?"rgba(0,0,0,0)":J(34,50,48,6,r))));
tile("iron_bars",each((px,r,x,y)=>{if(x%5===2||y===1||y===14)px(x,y,hsl(0,0,x%5===2?62:52));}));
tile("smooth_stone",each((px,r,x,y)=>px(x,y,(y===0||y===15)?hsl(0,0,58):J(0,0,64,4,r))));
tile("pol_granite",each((px,r,x,y)=>px(x,y,(x===0||y===0)?hsl(12,40,56):J(12,38,48,5,r))));tile("pol_diorite",each((px,r,x,y)=>px(x,y,(x===0||y===0)?hsl(0,0,92):J(0,0,82,4,r))));tile("pol_andesite",each((px,r,x,y)=>px(x,y,(x===0||y===0)?hsl(0,0,66):J(0,0,56,4,r))));
tile("trident",px=>{for(let k=0;k<12;k++)px(2+k,14-k,hsl(185,40,k<4?40:58));[[11,1],[13,3],[14,1],[10,4],[12,2],[14,4]].forEach(([x,y])=>px(x,y,hsl(185,50,70)));px(13,1,hsl(185,50,80));px(14,0,hsl(185,50,80));});
tile("cobweb",px=>{for(let k=0;k<16;k++){px(k,k,hsl(0,0,92));px(15-k,k,hsl(0,0,92));px(k,8,hsl(0,0,88));px(8,k,hsl(0,0,88));}for(const rr of [3,6])for(let a=0;a<24;a++){const t=a/24*6.283;px(Math.round(8+Math.cos(t)*rr),Math.round(8+Math.sin(t)*rr),hsl(0,0,84));}});
// 2026-12-02 v14 (Barbara: "add more stuff like minecraft"): dungeons, bandit towers, crossbows, anvils, camels, digging for relics, repeaters
tile("cage",each((px,r,x,y)=>{const e=x%5===0||y%5===0||x===15||y===15;if(e)px(x,y,hsl(220,10,(x+y)%3?26:36));else if(r()<.1)px(x,y,hsl(20,90,45));}));
tile("crossbow",px=>{for(let k=0;k<12;k++){px(2+k,14-k,hsl(30,45,k<3?26:40));px(3+k,14-k,hsl(30,40,30));}for(let k=0;k<=8;k++)px(7+k,1+k,hsl(210,10,58));const ln=(a,b,c,d)=>{for(let t=0;t<=8;t++)px(Math.round(a+(c-a)*t/8),Math.round(b+(d-b)*t/8),hsl(40,30,85));};ln(7,1,9,7);ln(15,9,9,7);});
tile("anvil_top",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(0,0,20):(y===5||y===10)?hsl(0,0,26):J(0,0,32,5,r))));
tile("anvil_side",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,20):J(0,0,30,6,r))));
tile("brush",px=>{for(let k=0;k<8;k++)px(3+k,12-k,hsl(30,45,38));for(let y=1;y<7;y++)for(let x=9;x<15;x++)if(x+y>12&&x+y<20)px(x,y,hsl(35,60,(x+y)%2?75:62));px(10,5,hsl(25,60,50));px(11,6,hsl(25,60,50));});
tile("sus_sand",(px,r)=>{fill(46,52,76,9)(px,r);for(let k=0;k<7;k++){const x=1+Math.floor(r()*14),y=1+Math.floor(r()*14);px(x,y,hsl(30,40,40));px(x+1,y,hsl(30,35,48));}});
tile("sherd",px=>{for(let y=3;y<13;y++)for(let x=3;x<13;x++){if(x+y<8||x-y>7||y-x>7||x+y>22)continue;px(x,y,hsl(18,45,(x===3||y===3)?52:44));}for(let k=0;k<5;k++)px(5+k,8-(k%2),hsl(20,30,22));});
tile("pot_side",each((px,r,x,y)=>px(x,y,(y<2||y>13)?hsl(18,40,38):((x+y)%6===0||(x-y+16)%6===0)&&y>3&&y<12?hsl(20,30,22):J(18,45,46,5,r))));
tile("pot_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d<3?hsl(20,30,16):J(18,42,42,5,r));}));
tile("repeater",each((px,r,x,y)=>px(x,y,(x===7||x===8)&&y>2&&y<13?hsl(0,70,y<6?45:30):(y<5&&Math.abs(x-7.5)<6-y)?hsl(0,0,72):J(0,0,64,4,r))));
tile("ench_book",px=>{for(let y=2;y<14;y++)for(let x=3;x<13;x++)px(x,y,x===3?hsl(280,40,25):(y===2||y===13||x===12)?hsl(280,45,30):hsl(285,50,42));for(let y=3;y<13;y++)px(4,y,hsl(45,30,88));[[7,5],[9,8],[6,10],[10,4]].forEach(([x,y])=>px(x,y,hsl(300,90,80)));});
// 2026-12-02 v15 (Barbara: "add more stuff like minecraft and push"): Embersteel and the smithing table, lava striders, dispensers, jungle temples, igloos
TIER.push([345,30,30]);["pick","axe","shovel","sword","hoe"].forEach(k=>tile(`${k}_4`,toolTile(k,4)));ARMC.push([345,30,32]);["helmet","chestplate","leggings","boots"].forEach(pc=>tile(`${pc}_3`,armTile(pc,3)));
tile("ember_debris",each((px,r,x,y)=>{const sw=Math.abs(Math.sin(x*.8+y*.5))>.88;px(x,y,(x===0||y===0||x===15||y===15)?hsl(20,30,16):sw?hsl(25,90,48):J(15,30,24,8,r));}));
tile("ember_scrap",px=>{blob(8,8.5,5.5,4.5,(d,x,y)=>((x+y)%4===0)?hsl(25,85,50):hsl(15,30,d>.6?18:26))(px);});
tile("ember_ingot",px=>{for(let y=6;y<12;y++)for(let x=2+(11-y)/2;x<14-(11-y)/2;x++)px(Math.floor(x),y,hsl(345,25,y===6?48:y>9?20:32));px(6,8,hsl(25,90,55));px(9,9,hsl(25,90,55));});
tile("smith_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,16):J(220,8,26,6,r))));
tile("smith_side",each((px,r,x,y)=>px(x,y,y<4?J(220,8,26,6,r):y===4?hsl(0,0,14):(x===3||x===12)?hsl(30,40,22):J(30,45,40,8,r))));
tile("disp_front",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,30):d<2.5?hsl(0,0,8):d<3.5?hsl(0,0,30):J(0,0,48,10,r));}));
tile("snow_block",each((px,r,x,y)=>px(x,y,(y%8===7||((x+(y>>3)*8)%16===15))?hsl(205,25,80):J(200,30,95,4,r))));
tile("disp_side",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,30):J(0,0,48,10,r))));
// 2026-12-02 v16 (Barbara: "add more stuff like minecraft and push"): the deep dark and the Listener, lush caves and glimmer newts, hoppers, beacons
tile("hush_moss",each((px,r,x,y)=>px(x,y,r()<.06?hsl(180,90,60):J(195,45,14,6,r))));
tile("hush_sensor",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(195,40,10):(Math.abs(x-7.5)<2.5&&Math.abs(y-7.5)<2.5)?hsl(180,85,55):J(195,45,18,6,r))));
tile("hush_tendril",fill(180,80,58,10));
tile("echo_shard",px=>{for(let y=2;y<15;y++)for(let x=3;x<13;x++){const w=6-Math.abs(y-8)*.55;if(Math.abs(x-8+(y-8)*.3)>w)continue;px(x,y,(x+y)%5===0?hsl(180,90,70):hsl(195,50,y<8?30:22));}});
tile("recovery_compass",px=>{blob(8,8,6.5,6.5,(d)=>hsl(195,40,d>.75?16:24))(px);blob(8,8,4.5,4.5,()=>hsl(195,45,12))(px);for(let k=0;k<4;k++){px(8,4+k,hsl(180,90,62));}px(8,8,hsl(0,0,90));});
tile("glow_vine",px=>{for(let y=0;y<16;y++){px(7+(y%4<2?0:1),y,hsl(110,50,30));}[[5,4],[10,7],[5,11],[10,14]].forEach(([x,y])=>{px(x,y,hsl(38,100,62));px(x+1,y,hsl(38,100,55));px(x,y+1,hsl(30,100,50));});});
tile("glow_berries",px=>{blob(6,9,3,3,(d)=>hsl(38,100,d>.6?48:62))(px);blob(10.5,8,2.8,2.8,(d)=>hsl(35,100,d>.6?46:60))(px);px(8,4,hsl(110,50,32));px(8,5,hsl(110,50,32));});
tile("newt_bucket",px=>{for(let y=4;y<15;y++)for(let x=3;x<13;x++){const w=5-(y-4)*.12;if(Math.abs(x-7.5)>w)continue;px(x,y,y<6?hsl(205,70,55):(x===3||x===12)?hsl(0,0,45):hsl(0,0,64));}px(6,4,hsl(330,80,72));px(7,4,hsl(330,80,72));px(8,5,hsl(330,80,72));});
tile("hopper_top",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?J(0,0,34,4,r):(x<4||x>11||y<4||y>11)?hsl(0,0,22):hsl(0,0,12))));
tile("hopper_side",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,24):J(0,0,36,6,r))));
tile("beacon",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15,d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,e?hsl(190,40,88):d<3?hsl(185,90,75+(d<1.5?15:0)):d<4.5?hsl(0,0,15):"rgba(180,230,240,0.35)");}));
// 2026-12-02 v17 (Barbara: "add more stuff like minecraft"): shears, aging copper, Gloom wings, observers, composters, cauldrons, scaffolding, grindstone, stonecutter, Bandit captain + Life charm
tile("shears",px=>{for(let k=0;k<7;k++){px(4+k,4+k,hsl(0,0,78));px(5+k,4+k,hsl(0,0,62));px(11-k,4+k,hsl(0,0,78));px(10-k,4+k,hsl(0,0,62));}blob(4,12,2.2,2.2,d=>d>.45?hsl(0,70,42):"rgba(0,0,0,0)")(px);blob(12,12,2.2,2.2,d=>d>.45?hsl(0,70,42):"rgba(0,0,0,0)")(px);});
tile("honeycomb",px=>{for(let y=3;y<14;y++)for(let x=2;x<14;x++){const c=((x+(y%2?1:0))%3===0)||y%3===0;px(x,y,c?hsl(38,90,40):hsl(42,95,58));}});
tile("copper_exposed",metal(18,40,50));tile("copper_weathered",metal(150,30,46));tile("copper_oxidized",metal(165,45,52));
tile("gloom_membrane",px=>{blob(8,8,6.5,5,(d,x,y)=>((x+y)%4===0)?hsl(170,30,62):hsl(170,25,76+(d<.4?6:0)))(px);});
tile("pot_slowfall",bottle(y=>hsl(40,25,88-(y>11?10:0))));
tile("life_charm",px=>{blob(8,9,4.5,5.5,d=>hsl(48,95,d>.7?40:58))(px);blob(8,4,2.2,2,d=>hsl(48,95,d>.6?40:60))(px);px(6,8,hsl(140,80,40));px(10,8,hsl(140,80,40));for(let x=6;x<11;x++)px(x,12,hsl(45,80,32));});
tile("observer_front",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,26):(y>=5&&y<=9&&(x>=2&&x<=6||x>=9&&x<=13))?((y===7&&(x===4||x===11))?hsl(0,80,50):hsl(0,0,14)):J(0,0,42,8,r))));
tile("observer_side",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,26):(y===7||y===8)?hsl(0,0,22):J(0,0,46,8,r))));
tile("composter_side",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(30,45,26):(y%4===0)?hsl(30,40,30):J(30,45,42,8,r))));
tile("composter_top",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(30,45,30):J(30,40,20,10,r))));
tile("composter_ready",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(30,45,30):r()<.5?J(0,0,92,6,r):J(30,40,22,8,r))));
tile("cauldron",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,16):J(0,0,26,6,r))));
tile("scaffold_top",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(45,55,40):(x===y||x===15-y)?hsl(45,55,36):"rgba(0,0,0,0)")));
tile("scaffold_side",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2)?hsl(45,55,40):(Math.abs(x-y)<1.2)?hsl(45,50,34):"rgba(0,0,0,0)")));
tile("grind_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<6?J(0,0,58,8,r):J(30,40,36,8,r));}));
tile("grind_side",each((px,r,x,y)=>px(x,y,y<3?J(0,0,58,8,r):(x<3||x>12)?hsl(30,40,30):J(30,40,42,8,r))));
tile("cutter_top",each((px,r,x,y)=>px(x,y,(y===7||y===8)&&x>1&&x<14?((x%2)?hsl(0,0,80):hsl(0,0,60)):J(0,0,50,8,r))));
tile("cutter_side",each((px,r,x,y)=>px(x,y,y<6?J(0,0,50,8,r):J(30,40,40,8,r))));
tile("barrel_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?hsl(28,40,24):d>5.5?J(30,45,38,6,r):(x===7||x===8)&&y>4&&y<11?hsl(28,40,22):J(32,48,44,8,r));}));
tile("barrel_side",each((px,r,x,y)=>px(x,y,(y===2||y===13)?hsl(0,0,30):(x%4===0)?J(28,42,30,6,r):J(30,46,40,8,r))));
tile("smoker_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,22):J(20,10,36,10,r))));
tile("smoker_side",each((px,r,x,y)=>px(x,y,(y<4||y>12)?J(0,0,34,8,r):(x%4===0)?J(28,40,26,6,r):J(30,44,36,8,r))));
tile("smoker_front",(px,r)=>{each((px,r,x,y)=>px(x,y,(y<4||y>12)?J(0,0,34,8,r):J(30,44,36,8,r)))(px,r);for(let x=4;x<12;x++)for(let y=6;y<12;y++)px(x,y,y>9?J(20,90,50,20,r):hsl(0,0,8));for(let x=3;x<13;x++)px(x,5,hsl(0,0,26));});
tile("blast_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,30):J(0,0,46,8,r))));
tile("blast_side",each((px,r,x,y)=>px(x,y,(y===0||y===15||x===0||x===15)?hsl(0,0,58):(y<5)?J(0,0,62,6,r):J(220,6,40,8,r))));
tile("blast_front",(px,r)=>{each((px,r,x,y)=>px(x,y,(y<5)?J(0,0,62,6,r):J(220,6,40,8,r)))(px,r);for(let x=3;x<13;x++)for(let y=7;y<13;y++)px(x,y,(x%3===0)?hsl(0,0,20):y>10?J(15,95,50,20,r):hsl(0,0,8));});
tile("bell",each((px,r,x,y)=>px(x,y,(y===15||y===0)?hsl(44,90,40):J(46,92,(x<4?62:x>11?44:54),8,r))));
tile("bell_item",px=>{for(let y=3;y<13;y++){const w=Math.round(2+(y-3)*.45);for(let x=8-w;x<8+w;x++)px(x,y,hsl(46,92,x<8-w+2?64:x>8+w-3?42:54));}for(let x=2;x<14;x++)px(x,13,hsl(44,90,40));px(7,2,hsl(44,90,40));px(8,2,hsl(44,90,40));px(7,14,hsl(0,0,30));px(8,14,hsl(0,0,30));});
tile("star_chest_top",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(270,40,12):(Math.abs(x-7.5)<2&&Math.abs(y-7.5)<2)?hsl(170,70,55):J(265,30,18,8,r))));
tile("star_chest_side",each((px,r,x,y)=>px(x,y,(y===6||y===7)?hsl(170,60,45):(x>=7&&x<=8&&y>=5&&y<=9)?hsl(170,80,65):(x===0||x===15||y===0||y===15)?hsl(270,40,12):J(265,30,18,8,r))));
tile("wind_cage",each((px,r,x,y)=>{const e=x%5===0||y%5===0||x===15||y===15;if(e)px(x,y,hsl(22,55,(x+y)%3?36:48));else if(r()<.14)px(x,y,hsl(190,80,75));}));
tile("vault_side",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(220,8,24):(Math.abs(x-7.5)<2.5&&Math.abs(y-7.5)<2.5)?((x===7||x===8)&&y>6?hsl(0,0,10):hsl(45,90,55)):(x%5===2||y%5===2)?hsl(22,55,40):J(220,8,34,6,r))));
tile("vault_top",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(220,8,24):J(220,8,32,6,r))));
tile("vault_open",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(220,8,24):(Math.abs(x-7.5)<2.5&&Math.abs(y-7.5)<2.5)?hsl(0,0,8):(x%5===2||y%5===2)?hsl(22,30,30):J(220,8,28,6,r))));
tile("vault_key",px=>{for(let a=0;a<6.3;a+=.3){px(Math.round(5+Math.cos(a)*3),Math.round(5+Math.sin(a)*3),hsl(190,70,60));}for(let k=0;k<7;k++)px(7+k,7+k,hsl(22,60,48));px(11,13,hsl(22,60,48));px(13,11,hsl(22,60,48));px(12,14,hsl(22,60,40));});
tile("gust_rod",px=>{for(let k=0;k<11;k++){px(3+k,13-k,hsl(190,60,82));px(4+k,13-k,hsl(195,60,66));}px(2,14,hsl(190,40,90));px(14,2,hsl(190,40,90));});
tile("wind_charge",px=>{for(let a=0;a<12;a+=.25){const rr=1+a*.45;px(Math.round(8+Math.cos(a)*rr),Math.round(8+Math.sin(a)*rr),hsl(190,70,85-a*3));}});
tile("heavy_core",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>5.5?"rgba(0,0,0,0)":d>4.5?hsl(220,8,28):(Math.abs(x-7.5)<1.5&&Math.abs(y-7.5)<1.5)?hsl(190,40,60):J(220,8,40,8,r));}));
tile("smasher",px=>{for(let k=0;k<9;k++){px(3+k,14-k,hsl(30,40,30));px(4+k,14-k,hsl(30,40,38));}for(let y=1;y<7;y++)for(let x=9;x<15;x++)px(x,y,(x===9||y===1||x===14||y===6)?hsl(220,8,26):hsl(220,8,44));px(11,3,hsl(190,50,65));px(12,4,hsl(190,50,65));});
tile("shell_scute",px=>{for(let y=4;y<12;y++)for(let x=3;x<13;x++){const d=Math.hypot((x-7.5)/5,(y-8)/4);if(d<1)px(x,y,d>.75?hsl(20,40,38):(x%3===0)?hsl(18,45,48):hsl(22,55,60));}});
tile("wolf_armor",px=>{for(let y=4;y<11;y++)for(let x=2;x<14;x++)px(x,y,(y===4||x===2||x===13)?hsl(20,40,34):(x%3===0)?hsl(18,45,46):hsl(22,50,58));for(const x of [3,4,11,12])for(let y=11;y<14;y++)px(x,y,hsl(20,40,40));});
tile("copper_bricks",bricks(22,60,50,34,8,4));
tile("ashstone_bricks",bricks(200,6,40,28,8,8));
tile("seastone",each((px,r,x,y)=>px(x,y,J(170+((x*3+y*5)%7)*3,32,(x*7+y*11)%9<2?52:44,8,r))));
tile("sea_bricks",bricks(172,34,46,30,8,4));
tile("sea_lamp",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15,g=(x+y)%5===0||(x-y+15)%5===0;px(x,y,e?hsl(175,30,55):g?hsl(170,40,70):J(185,60,88,8,r));}));
tile("sponge",each((px,r,x,y)=>px(x,y,r()<.16?hsl(48,60,38):J(52,72,60,10,r))));
tile("wet_sponge",each((px,r,x,y)=>px(x,y,r()<.18?hsl(60,40,26):J(62,55,44,10,r))));
tile("sea_shard",px=>{for(let k=0;k<9;k++){px(4+k,12-k,hsl(170,40,62));px(5+k,12-k,hsl(172,36,48));px(4+k,11-k,hsl(168,45,76));}});
tile("sea_crystal",px=>{for(const [cx,cy] of [[5,6],[10,5],[7,10],[11,11]])for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(Math.abs(a)+Math.abs(b)<2)px(cx+a,cy+b,hsl(185,70,a||b?72:92));});
tile("lead",px=>{for(let a=0;a<6.3;a+=.25)px(Math.round(6+Math.cos(a)*3.5),Math.round(6+Math.sin(a)*3.5),hsl(32,45,45));for(let k=0;k<6;k++)px(9+k,9+k,hsl(32,45,38));px(10,13,hsl(120,40,45));px(13,10,hsl(120,40,45));});
tile("name_tag",px=>{for(let y=5;y<12;y++)for(let x=4;x<14;x++)px(x,y,(y===5||y===11||x===13)?hsl(38,30,60):hsl(40,35,80));px(5,8,hsl(0,0,30));for(let k=0;k<4;k++)px(1+k,4+k,hsl(0,0,85));for(let x=7;x<12;x++)px(x,8,hsl(0,0,55));});
tile("bowl",px=>{for(let y=7;y<13;y++){const w=Math.round(6.5-(y-7)*.7);for(let x=8-w;x<8+w;x++)px(x,y,y===7?hsl(30,45,30):hsl(30,48,x<8-w+2?50:42));}});
tile("mushroom_stew",px=>{for(let y=7;y<13;y++){const w=Math.round(6.5-(y-7)*.7);for(let x=8-w;x<8+w;x++)px(x,y,y<9?hsl(28,40,(x*3+y)%5?36:52):hsl(30,48,42));}px(6,7,hsl(0,70,50));px(10,7,hsl(0,70,50));});
tile("resin_clump",px=>{for(let y=4;y<13;y++)for(let x=4;x<12;x++){const d=Math.hypot(x-7.5,(y-8.5)*.9);if(d<4)px(x,y,hsl(24,95,d<2?62:50));}px(6,6,hsl(36,100,80));});
tile("resin_bricks",bricks(24,85,50,30,8,4));
tile("item_frame",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?J(30,45,40,8,r):J(25,40,30,6,r))));
tile("shell_box_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(18,40,30):((x>>2)+(y>>2))%2?J(20,48,52,6,r):J(16,42,44,6,r))));
tile("shell_box_side",each((px,r,x,y)=>px(x,y,(y===7||y===8)?hsl(18,40,28):(x===0||y===0||x===15||y===15)?hsl(18,40,30):(x%4===0)?J(18,45,44,6,r):J(20,48,54,6,r))));
tile("copper_bulb",each((px,r,x,y)=>{const e=x<2||x>13||y<2||y>13,c=Math.hypot(x-7.5,y-7.5)<4;px(x,y,e?J(22,62,48,8,r):c?hsl(30,20,24):J(22,55,36,8,r));}));
tile("copper_bulb_lit",each((px,r,x,y)=>{const e=x<2||x>13||y<2||y>13,d=Math.hypot(x-7.5,y-7.5);px(x,y,e?J(22,62,52,8,r):d<4?hsl(45,100,80-d*4):J(35,90,62,8,r));}));
tile("honey_block",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15||x===1||y===1||x===14||y===14;px(x,y,e?hsl(38,95,46):J(42,95,58,6,r));}));
tile("snuffler_egg",px=>{for(let y=2;y<15;y++)for(let x=3;x<13;x++){const d=Math.hypot((x-7.5)/5,(y-8.5)/6.5);if(d<1)px(x,y,((x*5+y*3)%7<2)?hsl(120,40,34):hsl(10,55,d<.6?46:38));}});
tile("torch_seed",px=>{for(const [x,y] of [[6,8],[9,7],[8,10],[10,10]]){px(x,y,hsl(30,70,30));px(x+1,y,hsl(30,70,40));}});
tile("torch_sprout",px=>{for(let y=9;y<16;y++)px(8,y,hsl(110,50,34));px(7,10,hsl(110,50,40));px(9,11,hsl(110,50,40));px(8,8,hsl(25,90,50));});
tile("torchbloom",px=>{for(let y=8;y<16;y++)px(8,y,hsl(110,50,32));px(7,12,hsl(110,50,40));px(9,13,hsl(110,50,40));for(let a=0;a<6.3;a+=.4)for(let rr=1;rr<4;rr++)px(Math.round(8+Math.cos(a)*rr),Math.round(5+Math.sin(a)*rr*.8),hsl(25+rr*8,100,70-rr*6));px(8,5,hsl(50,100,85));});
tile("jar_pod",px=>{for(let y=5;y<12;y++)for(let x=5;x<11;x++){if(Math.hypot((x-7.5)/3,(y-8.5)/3.5)<1)px(x,y,hsl(180,45,(x+y)%3?36:46));}px(8,4,hsl(30,60,30));});
tile("jar_sprout",px=>{for(let y=10;y<16;y++)px(8,y,hsl(160,45,34));px(7,11,hsl(160,45,40));px(9,12,hsl(160,45,40));});
tile("jar_plant",px=>{for(let y=4;y<16;y++){const w=y<7?3:y<13?2+((y-7)>>1):2;for(let x=8-w;x<8+w;x++)px(x,y,y<6?hsl(300,50,60):hsl(180,45,(x===8-w)?48:36));}px(7,3,hsl(300,60,70));px(8,2,hsl(300,60,70));});
tile("arm_leather",fill(25,45,36,8));tile("arm_iron",fill(0,0,78,6));tile("arm_diamond",fill(180,70,60,8));tile("arm_ember",fill(10,25,24,8));tile("arm_glider",fill(275,40,52,8));
tile("carved_pumpkin",(px,r)=>{each((px,r,x,y)=>px(x,y,x%5===0?J(28,85,38,6,r):J(30,90,50,8,r)))(px,r);for(const [x,y] of [[4,5],[5,5],[4,6],[10,5],[11,5],[11,6]])px(x,y,hsl(30,60,12));for(let x=4;x<12;x++)px(x,10,hsl(30,60,12));for(const x of [4,6,9,11])px(x,11,hsl(30,60,12));});
tile("jack_lantern",(px,r)=>{each((px,r,x,y)=>px(x,y,x%5===0?J(28,85,38,6,r):J(30,90,50,8,r)))(px,r);for(const [x,y] of [[4,5],[5,5],[4,6],[10,5],[11,5],[11,6]])px(x,y,hsl(50,100,70));for(let x=4;x<12;x++)px(x,10,hsl(48,100,66));for(const x of [4,6,9,11])px(x,11,hsl(48,100,62));});
tile("skyfruit_bush",px=>{for(let y=5;y<16;y++)px(8,y,hsl(280,25,46));for(const [x,y] of [[5,8],[11,7],[6,12],[10,11]])for(let k=0;k<3;k++)px(x+(x<8?k:-k),y,hsl(280,25,46));for(const [x,y] of [[4,7],[12,6],[5,11],[11,10],[8,4]]){px(x,y,hsl(290,45,62));px(x+1,y,hsl(290,40,52));px(x,y+1,hsl(290,40,52));}});
tile("skyfruit",px=>{for(let y=4;y<13;y++)for(let x=4;x<12;x++){const d=Math.hypot(x-7.5,y-8.5);if(d<4)px(x,y,hsl(290,40,d<2?66:52));}px(8,3,hsl(280,25,40));});
tile("popped_skyfruit",px=>{for(let y=4;y<13;y++)for(let x=4;x<12;x++){const d=Math.hypot(x-7.5,y-8.5);if(d<4)px(x,y,(x+y)%3?hsl(285,35,76):hsl(285,30,60));}});
tile("sky_bricks",bricks(285,30,66,52,8,4));
tile("starshell_husk",px=>{for(let y=3;y<13;y++)for(let x=2;x<14;x++)px(x,y,(y===3||x===2||x===13||y===12)?hsl(275,30,38):(y===8)?hsl(275,25,30):hsl(278,32,54));});
// 2026-12-03 v22 (Barbara: "add more stuff like minecraft"): candles, banners, the Wailer of the Underworld, frog lamps, the ram horn
tile("candle_wax",each((px,r,x,y)=>px(x,y,J(45,40,86,5,r))));
tile("wick",fill(0,0,14,4));
tile("candle_flame",each((px,r,x,y)=>px(x,y,Math.abs(x-7.5)<3&&y>3?hsl(55,100,88):y<5?hsl(45,100,70):hsl(36,100,62))));
tile("candle_icon",px=>{for(let y=6;y<15;y++)for(let x=6;x<10;x++)px(x,y,hsl(45,40,x===6?92:x===9?74:86));for(let x=5;x<11;x++)px(x,15,hsl(45,30,66));px(8,5,hsl(0,0,14));px(8,4,hsl(30,100,55));px(8,3,hsl(42,100,62));px(7,3,hsl(42,100,70));px(8,2,hsl(52,100,80));});
const bannerT=(h,s,l,em)=>(px,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){if(y>13&&Math.abs(x-7.5)<(y-13)*2.5)continue;px(x,y,(x===0||x===15)?hsl(h,s,l-10):J(h,s,l,4,r));}if(em)em(px);};
tile("banner_red",bannerT(0,70,44,px=>{for(let x=1;x<15;x++){px(x,5,hsl(48,90,58));px(x,6,hsl(48,90,58));px(x,10,hsl(48,90,58));}}));
tile("banner_blue",bannerT(222,60,40,px=>{for(let k=-4;k<=4;k++){px(8+k,8,hsl(0,0,96));px(8,8+k,hsl(0,0,96));}for(let k=-2;k<=2;k++){px(8+k,8+k,hsl(0,0,90));px(8+k,8-k,hsl(0,0,90));}}));
tile("banner_yellow",bannerT(48,85,55,px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7);if(d<3.2)px(x,y,hsl(24,95,52));else if(d<5&&(Math.round(Math.atan2(y-7,x-7.5)*4)%2===0))px(x,y,hsl(30,95,58));}}));
tile("banner_green",bannerT(120,45,34,px=>{for(let y=3;y<13;y++){const w=Math.round(Math.sin((y-3)/10*Math.PI)*3.5);for(let x=8-w;x<=8+w;x++)px(x,y,x===8?hsl(100,40,20):hsl(95,55,58));}}));
tile("banner_hero",bannerT(170,45,20,px=>{for(let y=0;y<14;y++){px(1,y,hsl(46,90,55));px(14,y,hsl(46,90,55));}for(let x=1;x<15;x++)px(x,0,hsl(46,90,55));for(let y=4;y<11;y++){const w=Math.round(1+(y-4)*.45);for(let x=8-w;x<8+w;x++)px(x,y,hsl(46,92,x<8-w+1?66:56));}for(let x=4;x<12;x++)px(x,11,hsl(44,90,42));px(7,12,hsl(44,90,42));px(8,12,hsl(44,90,42));px(7,3,hsl(44,90,42));px(8,3,hsl(44,90,42));}));
tile("bog_lamp",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(30,70,40):(x%5===2)?hsl(40,95,78):J(38,95,62,6,r))));
tile("wailer_tear",px=>{for(let y=2;y<15;y++){const w=y<8?(y-2)*.5:Math.sqrt(Math.max(0,16-(y-10.5)**2));for(let x=0;x<16;x++)if(Math.abs(x-7.5)<w)px(x,y,hsl(265,40,x<7?94:80));}});
tile("ram_horn",px=>{for(let a=0;a<4.4;a+=.12){const rr=5.5-a*.7,x=Math.round(8+Math.cos(a+1.2)*rr),y=Math.round(8+Math.sin(a+1.2)*rr);for(const [ox,oy] of [[0,0],[1,0],[0,1]])px(x+ox,y+oy,hsl(38,30,a<1?40:a<3?72:84));}for(let k=0;k<5;k++)px(2+k,13-k*.2|0,hsl(38,30,84));});
// 2026-12-03 v23 (Barbara: "add your ideas now") — our own ideas: grappling hook, bounce pads, task boards with daily jobs, hidden Moss gnomes
tile("grapple",px=>{for(let k=0;k<9;k++){px(3+k,13-k,hsl(30,40,34));px(4+k,13-k,hsl(30,40,44));}for(let a=0;a<3.3;a+=.2){px(Math.round(11+Math.cos(a+3)*3),Math.round(4-Math.sin(a+3)*3),hsl(0,0,72));}px(14,4,hsl(0,0,80));px(13,2,hsl(0,0,60));for(let k=0;k<5;k++)px(1+k%2,14-k,hsl(40,20,85));});
tile("bounce_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?hsl(0,0,40):d>5.5?hsl(0,0,58):(d<2.5?hsl(110,60,62):J(110,55,48,6,r)));}));
tile("bounce_side",each((px,r,x,y)=>px(x,y,y<3?hsl(110,55,48):(y===15||x===0||x===15)?hsl(0,0,36):(y%3===0&&x>2&&x<13)?hsl(0,0,70):J(0,0,48,6,r))));
tile("task_board",(px,r)=>{each((px,r,x,y)=>px(x,y,(x<1||x>14||y<1||y>14)?hsl(28,40,30):J(30,45,52,8,r)))(px,r);for(const [x0,y0,c] of [[2,2,hsl(50,30,92)],[9,3,hsl(50,80,80)],[3,9,hsl(190,40,86)],[9,9,hsl(50,30,92)]]){for(let y=y0;y<y0+5;y++)for(let x=x0;x<x0+5;x++)px(x,y,(y%2===1&&x>x0&&x<x0+4&&y>y0)?hsl(0,0,40):c);px(x0+2,y0,hsl(0,70,45));}});
tile("gnome_coat",each((px,r,x,y)=>px(x,y,y===12?hsl(30,50,25):J(215,55,42,6,r))));
tile("gnome_hat",each((px,r,x,y)=>px(x,y,J(355,75,48,6,r))));
tile("gnome_face",each((px,r,x,y)=>px(x,y,(y===6&&(x===4||x===11))?hsl(0,0,10):(y>=8&&y<=10&&x>=6&&x<=9)?hsl(10,60,62):J(25,55,76,3,r))));
tile("gnome_beard",each((px,r,x,y)=>px(x,y,J(0,0,94,5,r))));
tile("gnome_moss",each((px,r,x,y)=>px(x,y,J(100,45,38,10,r))));
tile("gnome_icon",px=>{for(let y=0;y<6;y++){const w=Math.round(y*.7)+1;for(let x=8-w;x<8+w;x++)px(x,y+1,hsl(355,75,48));}for(let y=7;y<10;y++)for(let x=5;x<11;x++)px(x,y,hsl(25,55,76));px(6,8,hsl(0,0,10));px(9,8,hsl(0,0,10));for(let y=10;y<15;y++)for(let x=4;x<12;x++)px(x,y,(x>5&&x<10&&y<13)?hsl(0,0,94):hsl(215,55,42));px(4,14,hsl(100,45,38));px(11,14,hsl(100,45,38));});
// 2026-12-03 v24 (Barbara: "keep adding your own ideas and ones from the game you are copying"): hot-air balloons, magic beans and beanstalks, the wandering peddler, thornberry bushes, toadcows
tile("balloon_item",px=>{for(let y=1;y<10;y++)for(let x=2;x<14;x++){const d=Math.hypot((x-7.5)/5.5,(y-5)/4.6);if(d<1)px(x,y,[hsl(0,70,52),hsl(45,90,58),hsl(210,60,50)][Math.floor((x-2)/4)%3]);}for(const x of [5,10])for(let y=9;y<12;y++)px(x,y,hsl(30,20,70));for(let y=12;y<15;y++)for(let x=5;x<11;x++)px(x,y,(x+y)%2?hsl(30,45,36):hsl(30,45,46));});
tile("magic_bean",px=>{for(let y=4;y<13;y++)for(let x=4;x<12;x++){const d=Math.hypot((x-7.5)/3.6,(y-8.5)/4.4);if(d<1)px(x,y,d<.4?hsl(150,80,72):hsl(140,70,d<.75?48:36));}px(6,6,hsl(60,100,90));px(10,4,hsl(60,100,85));px(3,10,hsl(60,100,85));});
tile("bean_sprout",px=>{for(let y=9;y<16;y++)px(8,y,hsl(120,55,40));for(let k=0;k<3;k++){px(7-k,10-k,hsl(115,60,50));px(9+k,11-k,hsl(115,60,50));}px(8,8,hsl(140,70,60));});
tile("beanstalk",px=>{for(let y=0;y<16;y++){const o=Math.round(Math.sin(y/16*6.283)*2);for(let x=6;x<10;x++)px(x+o,y,hsl(118,50,x===6?46:x===9?28:38));}for(const [x,y] of [[3,4],[12,11]])for(let k=0;k<3;k++)px(x+(x<8?k:-k),y+k%2,hsl(110,60,48));});
tile("bean_leaf",each((px,r,x,y)=>px(x,y,(x===y||x===15-y)?hsl(110,45,30):J(112,55,42,8,r))));
tile("cloud",each((px,r,x,y)=>px(x,y,J(210,30,95,3,r))));
tile("thorn_bush",px=>{for(let y=3;y<16;y++)for(let x=1;x<15;x++){if(Math.hypot(x-7.5,(y-9)*1.1)>7)continue;const v=(x*7+y*13)%11;px(x,y,v<2?hsl(30,35,30):v<3?hsl(40,20,70):hsl(150,30,v<6?24:32));}});
tile("thorn_ripe",px=>{for(let y=3;y<16;y++)for(let x=1;x<15;x++){if(Math.hypot(x-7.5,(y-9)*1.1)>7)continue;const v=(x*7+y*13)%11;px(x,y,v<2?hsl(30,35,30):v<3?hsl(40,20,70):hsl(150,30,v<6?24:32));}for(const [x,y] of [[4,6],[10,5],[7,10],[12,11],[3,12],[9,13]]){px(x,y,hsl(300,60,42));px(x+1,y,hsl(300,60,50));px(x,y+1,hsl(300,60,36));}});
tile("thornberries",px=>{for(const [cx,cy] of [[6,7],[10,9],[6,11]])for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++)if(Math.hypot(x-cx,y-cy)<2.3)px(x,y,hsl(300,60,x<cx?56:42));px(8,3,hsl(120,40,36));px(9,4,hsl(120,40,36));});
// 2026-12-03 v25 (Barbara: "keep adding your own ideas and ones from the game you are copying"): zip lines, mystery boxes, storm jars, the gnome finder, fallen stars, Homestones, trophy heads
tile("mystery_side",(px,r)=>{each((px,r,x,y)=>px(x,y,(x<1||x>14||y<1||y>14)?hsl(40,80,32):J(45,90,52,6,r)))(px,r);const Q=["..####..",".##..##.","......##",".....##.","....##..","....##..","........","....##.."];Q.forEach((row,y)=>[...row].forEach((c,x)=>{if(c==="#")px(x+4,y+4,hsl(30,30,96));}));});
tile("mystery_top",each((px,r,x,y)=>px(x,y,(x<1||x>14||y<1||y>14)?hsl(40,80,32):(x+y)%4===0?hsl(48,95,70):J(45,90,52,6,r))));
tile("storm_jar",px=>{for(let y=4;y<15;y++)for(let x=4;x<12;x++)px(x,y,(x===4||x===11||y===14)?hsl(200,30,80):y<9?hsl(220,15,(x+y)%3?52:42):hsl(210,40,60));for(let x=5;x<11;x++)px(x,3,hsl(28,45,40));px(7,10,hsl(55,100,70));px(8,11,hsl(55,100,70));px(7,12,hsl(55,100,70));});
tile("gnome_finder",px=>{for(let y=3;y<12;y++){const w=Math.round(1+(y-3)*.5);for(let x=8-w;x<8+w;x++)px(x,y,hsl(42,80,x<8-w+1?66:52));}for(let x=3;x<13;x++)px(x,12,hsl(40,70,38));px(7,13,hsl(355,75,48));px(8,13,hsl(355,75,48));px(7,2,hsl(100,45,38));px(8,1,hsl(100,45,44));px(9,2,hsl(100,45,38));});
tile("fallen_star",each((px,r,x,y)=>px(x,y,(Math.abs(x-7.5)+Math.abs(y-7.5)<5)?hsl(55,100,88):J(48,100,66,8,r))));
tile("star_dust",px=>{for(const [x,y] of [[4,5],[9,3],[11,9],[6,10],[8,7],[3,12],[12,13],[7,13]]){px(x,y,hsl(52,100,80));px(x+1,y,hsl(48,100,62));px(x,y+1,hsl(48,100,62));}});
tile("star_lantern",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(230,30,30):(x%5===2||y%5===2)?hsl(230,25,36):(Math.abs(x-7.5)+Math.abs(y-7.5)<4)?hsl(55,100,90):J(50,95,68,8,r))));
tile("homestone_top",each((px,r,x,y)=>px(x,y,(Math.abs(x-7.5)<1.5||Math.abs(y-7.5)<1.5)?hsl(200,30,70):(x<2||x>13||y<2||y>13)?hsl(0,0,36):J(0,0,50,6,r))));
tile("homestone_side",each((px,r,x,y)=>px(x,y,(y<2||y>13)?hsl(0,0,36):(x===7||x===8)&&y>3&&y<12?hsl(200,40,64):J(0,0,48,6,r))));
tile("home_compass",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-7.5);if(d<6)px(x,y,d>5?hsl(0,0,40):hsl(200,25,82));}for(let k=0;k<4;k++){px(8+k>>0,7-k,hsl(0,80,48));px(7-k,8+k,hsl(0,0,40));}px(7,7,hsl(200,60,40));px(8,8,hsl(200,60,40));});
tile("shambler_face",each((px,r,x,y)=>px(x,y,(y===6||y===7)&&(x===4||x===5||x===10||x===11)?hsl(0,0,8):(y===11&&x>4&&x<11)?hsl(100,30,20):J(105,30,42,8,r))));
tile("shambler_back",each((px,r,x,y)=>px(x,y,y<5?J(100,25,24,6,r):J(105,30,42,8,r))));
tile("skull_face",each((px,r,x,y)=>px(x,y,((y>=5&&y<=8)&&((x>=3&&x<=6)||(x>=9&&x<=12)))?hsl(0,0,10):(y>=11&&y<=12&&x>=5&&x<=10&&x%2)?hsl(0,0,30):J(40,10,84,5,r))));
tile("skull_back",each((px,r,x,y)=>px(x,y,J(40,10,82,6,r))));
tile("bandit_face",each((px,r,x,y)=>px(x,y,y<4?J(260,15,24,5,r):(y===6&&(x===4||x===5||x===10||x===11))?hsl(0,0,10):(y>=9&&y<=10&&x>=4&&x<=11)?hsl(0,0,30):J(210,5,62,5,r))));
tile("bandit_back",each((px,r,x,y)=>px(x,y,J(260,15,24,5,r))));
// 2026-12-04 v26 (Barbara: "keep adding your own ideas and push and more minecraft too"): rainbow boots, sleds, cabin kits, kites, paintings, flower pots, Cloud wailers
tile("rainbow_step",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(0,0,96):hsl([0,30,55,120,200,270][Math.min(5,Math.floor((y-1)/2.34))],85,62+(r()-.5)*6))));
tile("rainbow_boots",px=>{const H=[0,30,55,120,200,270];for(const o of [0,7])for(let y=3;y<14;y++)for(let x=1+o;x<(y>10?8+o:5+o);x++)px(x,y,y>=12?hsl(0,0,22):hsl(H[Math.floor((y-3)/1.5)%6],85,58));});
tile("sled",px=>{for(let x=2;x<14;x++){px(x,7,hsl(0,70,50));px(x,8,hsl(0,70,40));}for(let x=1;x<15;x++)px(x,12,hsl(0,0,72));px(1,11,hsl(0,0,72));px(0,10,hsl(0,0,72));px(14,11,hsl(0,0,72));for(const x of [4,8,12])for(let y=9;y<12;y++)px(x,y,hsl(0,0,60));for(let y=4;y<7;y++)px(13,y,hsl(0,70,44));});
tile("cabin_kit",px=>{for(let y=8;y<15;y++)for(let x=3;x<13;x++)px(x,y,(x===3||x===12)?hsl(28,45,26):(y%2?hsl(30,45,42):hsl(30,45,36)));for(let y=3;y<8;y++)for(let x=7-(y-3);x<=8+(y-3);x++)px(x,y,hsl(0,55,y%2?38:44));for(let y=11;y<15;y++){px(7,y,hsl(25,50,20));px(8,y,hsl(25,50,20));}px(5,10,hsl(200,70,72));px(10,10,hsl(200,70,72));});
tile("kite",px=>{for(let y=1;y<12;y++){const w=y<5?Math.round((y-1)*1.6):11-y;for(let x=8-w;x<=8+w;x++)px(x,y,(x<8)===(y<5)?hsl(330,80,60):hsl(190,80,55));}for(let k=0;k<4;k++)px(8+k%2,12+k,hsl(0,0,45));px(7,13,hsl(50,90,55));px(10,15,hsl(120,60,50));});
tile("paint_frame",each((px,r,x,y)=>px(x,y,J(28,45,30,8,r))));
const PIC=f=>(px,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,(x===0||y===0||x===15||y===15)?hsl(28,45,(x+y)%3?24:32):f(x,y,r));};
tile("paint0",PIC((x,y)=>{const d=Math.hypot(x-8,y-8.5);return y<9?(d<3?hsl(48,100,70):hsl(20+y*3,90,62-y*1.5)):(y===9&&Math.abs(x-8)<3?hsl(45,100,65):hsl(210,60,30+((x*7+y*3)%5)*3));}));   // sunset over the sea
tile("paint1",PIC((x,y)=>{const top=Math.min(Math.abs(x-5)+4,Math.abs(x-11)+6);return y>12?hsl(110,45,38):y>=top?(y<top+2?hsl(0,0,95):hsl(220,8,46+(x%3)*3)):hsl(205,70,74-y*2);}));   // mountains
tile("paint2",PIC((x,y)=>{const face=x>=4&&x<=11&&y>=5&&y<=12,ear=(y===3&&(x===4||x===11))||(y===4&&(x===4||x===5||x===10||x===11));if(!(face||ear))return hsl(270,40,42);if(y===8&&(x===6||x===9))return hsl(130,70,30);if(y===10&&(x===7||x===8))return hsl(340,60,62);if(y===11&&(x===6||x===9))return hsl(0,0,20);return (x+y)%4===0?hsl(28,85,45):hsl(30,90,58);}));   // a ginger cat
tile("paint3",PIC((x,y)=>{const d=Math.hypot(x-7.5,y-6);if(d<1.6)return hsl(50,100,55);if(d<4.2)return hsl(355,80,(x+y)%3?55:47);if((x===7||x===8)&&y>9)return hsl(120,55,32);if(y>11&&y<14&&(x===5||x===10))return hsl(120,55,42);return y>13?hsl(100,40,30):hsl(190,40,82);}));   // a big red flower
tile("paint4",PIC((x,y)=>{if(y<7&&Math.abs(x-7.5)<=(y-1)*.8)return hsl(0,70,45);if(y>=7&&y<9&&x>=5&&x<=10)return (y===8&&(x===6||x===9))?hsl(0,0,15):hsl(25,60,75);if(y===9&&(x===7||x===8))return hsl(10,60,60);if(y>=9&&y<14&&Math.abs(x-7.5)<=4.5-(y-9)*.7)return hsl(0,0,95);return y>12?hsl(110,45,35):hsl(110,35,62);}));   // a Moss gnome
tile("paint5",PIC((x,y,r)=>{if(Math.hypot(x-11,y-4)<2.3&&!(Math.hypot(x-12,y-3.4)<2))return hsl(50,90,80);if(r()<.07)return hsl(55,100,85);if(y>12)return hsl(230,30,12+(x%2)*4);return hsl(232,55,18+y);}));   // a starry night
tile("paint6",PIC((x,y)=>{if(y>=4&&y<=10&&x>=5&&x<=8&&x-5<=(y-4)*.6)return hsl(0,0,96);if(x===9&&y>=3&&y<=10)return hsl(28,40,30);if(y>=11&&y<=12&&x>=4&&x<=12&&!(y===12&&(x===4||x===12)))return hsl(15,60,38);return y>11?hsl(205,65,38+((x+y)%3)*4):hsl(200,70,78-y);}));   // a sailboat
tile("paint7",PIC((x,y)=>{const d=Math.hypot(x-7.5,y-14),k=Math.floor(11.5-d);if(d<=11.5&&d>5.5&&y<13)return hsl([0,30,55,120,210,270][Math.max(0,Math.min(5,k))],85,58);if(y>12)return hsl(110,45,40);return hsl(200,70,84);}));   // a rainbow
tile("pot_side",each((px,r,x,y)=>px(x,y,y<3?hsl(16,55,40):J(16,60,50,6,r))));
tile("pot_soil",each((px,r,x,y)=>px(x,y,J(25,40,22,8,r))));
tile("flower_pot",px=>{for(let y=8;y<15;y++){const w=y<10?5:4-((y-10)>>2);for(let x=8-w;x<8+w;x++)px(x,y,y<10?hsl(16,55,40):hsl(16,60,x<8-w+2?56:48));}for(let y=3;y<8;y++)px(8,y,hsl(120,55,35));for(const [x,y] of [[7,2],[9,2],[8,1],[7,3],[9,3]])px(x,y,hsl(355,80,55));px(8,2,hsl(50,100,55));});
tile("wegg_side",each((px,r,x,y)=>px(x,y,(y===7&&((x>=3&&x<=5)||(x>=10&&x<=12)))?hsl(270,20,35):(y===11&&(x===7||x===8))?hsl(340,40,58):J(265,18,86,6,r))));
tile("wegg_top",each((px,r,x,y)=>px(x,y,r()<.08?hsl(265,20,70):J(265,18,88,5,r))));
tile("harness",px=>{for(let x=2;x<14;x++){px(x,5,hsl(28,50,32));px(x,10,hsl(28,50,32));}for(let y=5;y<11;y++){px(3,y,hsl(28,50,28));px(12,y,hsl(28,50,28));}for(const cx of [6,10])for(let y=6;y<9;y++)for(let x=cx-1;x<=cx;x++)px(x,y,hsl(195,70,y===6?82:60));px(7,7,hsl(0,0,30));px(8,7,hsl(0,0,30));for(let x=4;x<12;x++)px(x,12,hsl(0,60,45));});
// 2026-12-04 v27 (Barbara: "keep adding your own ideas and more minecraft and push"): treasure detector, paintbrush, bubble wand, lily pads, coral reefs + sea pickles, chains
tile("detector",px=>{for(let k=0;k<9;k++){px(3+k,14-k,hsl(0,0,40));px(4+k,14-k,hsl(0,0,55));}for(let y=1;y<7;y++)for(let x=9;x<15;x++){const d=Math.hypot(x-11.5,y-3.5);if(d<3)px(x,y,d>2.2?hsl(0,0,30):hsl(45,90,55));}px(2,14,hsl(0,70,45));px(3,13,hsl(0,70,45));px(5,10,hsl(120,80,45));});
tile("paintbrush",px=>{for(let k=0;k<9;k++){px(2+k,14-k,hsl(30,50,35));px(3+k,14-k,hsl(30,50,45));}px(10,6,hsl(0,0,70));px(11,5,hsl(0,0,70));const C=[0,55,120,210,290];for(let i=0;i<5;i++){px(11+(i%3),1+i,hsl(C[i],85,55));px(12+(i%2),2+i,hsl(C[(i+2)%5],85,55));px(13,1+(i%4),hsl(C[(i+1)%5],85,60));}});
tile("bubble_wand",px=>{for(let k=0;k<8;k++){px(2+k,14-k,hsl(300,40,60));px(3+k,14-k,hsl(300,40,72));}for(let a=0;a<6.3;a+=.25)px(Math.round(11+Math.cos(a)*3),Math.round(4+Math.sin(a)*3),hsl(190,80,70));for(const [x,y] of [[4,3],[5,2],[3,7]])px(x,y,hsl(190,70,85));});
tile("lily_pad",px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const d=Math.hypot(x-7.5,y-7.5),a=Math.atan2(y-7.5,x-7.5);if(d>7.2||(a>-.35&&a<.05&&d>1.5))continue;px(x,y,(Math.abs(a-1.2)<.08||Math.abs(a+2)<.08||Math.abs(a-2.8)<.08)?hsl(100,55,28):hsl(105,55,(x*3+y*5)%7<2?32:38));}});
tile("lily_icon",px=>{for(let y=2;y<14;y++)for(let x=1;x<15;x++){const d=Math.hypot((x-7.5)/7,(y-8)/5.5),a=Math.atan2(y-8,x-7.5);if(d>1||(a>-.4&&a<.1&&d>.2))continue;px(x,y,hsl(105,55,(x+y)%4?38:30));}});
const CORAL=(h,s,l)=>each((px,r,x,y)=>{const n=((x*7+y*13)^(x*y))%9;px(x,y,n<1?hsl(h,s,l-22):n<3?hsl(h,s,l+10):J(h,s,l,8,r));});
tile("coral_red",CORAL(355,75,52));tile("coral_blue",CORAL(215,75,52));tile("coral_pink",CORAL(315,65,66));tile("coral_yellow",CORAL(48,90,55));
tile("sea_pickle",each((px,r,x,y)=>px(x,y,(x+y)%5===0?hsl(95,60,70):J(90,55,40,8,r))));
tile("chain",px=>{for(let y=0;y<16;y++){const s=y%8;if(s<4){px(6,y,hsl(220,10,32));px(9,y,hsl(220,10,32));if(s===0||s===3){px(7,y,hsl(220,10,45));px(8,y,hsl(220,10,45));}}else{px(7,y,hsl(220,10,52));px(8,y,hsl(220,10,40));}}});
// 2026-12-04 v28 (Barbara: "keep adding your own ideas and more minecraft and push"): jetpack, warp pads, ice skates, target blocks, big dripleaves, wildflowers + leaf litter
tile("jetpack",px=>{for(const o of [2,9])for(let y=2;y<12;y++)for(let x=o;x<o+5;x++)px(x,y,(x===o||y===2)?hsl(0,0,70):hsl(0,0,(x+y)%3?52:58));for(let x=7;x<9;x++)for(let y=4;y<9;y++)px(x,y,hsl(28,50,32));for(const o of [3,10])for(let y=12;y<16;y++)for(let x=o;x<o+3;x++)px(x,y,hsl(y<14?35:15,100,y<14?60:50));});
tile("warp_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||y===0||x===15||y===15)?hsl(270,30,22):d<2?hsl(185,100,80):d<3.2?hsl(270,70,45):d<4.6?hsl(185,90,62):d<5.8?hsl(270,60,38):J(270,35,30,6,r));}));
tile("warp_side",each((px,r,x,y)=>px(x,y,y>11?hsl(185,90,60):J(270,35,28,6,r))));
tile("ice_skates",px=>{for(const o of [1,8])for(let y=2;y<11;y++)for(let x=o;x<(y>7?o+7:o+4);x++)px(x,y,y===2?hsl(0,0,96):hsl(205,40,(x+y)%3?78:70));for(const o of [1,8]){for(let x=o;x<o+7;x++)px(x,13,hsl(0,0,80));px(o,12,hsl(0,0,80));px(o+3,11,hsl(0,0,60));px(o+5,11,hsl(0,0,60));px(o+3,12,hsl(0,0,60));px(o+5,12,hsl(0,0,60));}});
tile("target_side",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<1.6?hsl(0,80,48):d<3.3?hsl(40,30,90):d<5?hsl(0,80,48):d<6.6?hsl(40,30,90):J(50,40,62,8,r));}));
tile("target_top",each((px,r,x,y)=>px(x,y,J(50,45,60,10,r))));
tile("drip_leaf",each((px,r,x,y)=>px(x,y,(x===7||x===8)||((x-y+16)%6===0&&Math.abs(x-7.5)>1)?hsl(95,55,36):J(100,55,46,8,r))));
tile("drip_stem",each((px,r,x,y)=>px(x,y,J(100,45,34,8,r))));
tile("wildflowers",px=>{const C=[[50,95,60],[0,0,96],[280,60,70],[50,95,60],[330,70,72]];for(let k=0;k<11;k++){const x=1+((k*7)%14),y=1+((k*11)%14),c=C[k%5];px(x,y,hsl(...c));px(x+1,y,hsl(...c));px(x,y+1,hsl(...c));px(x+1,y+1,hsl(c[0],c[1],c[2]-15));px(x+1,y+2,hsl(110,50,35));}});
tile("leaf_litter",px=>{for(let k=0;k<16;k++){const x=(k*5)%14,y=(k*9+3)%14,h=[25,35,15,40][k%4];px(x,y,hsl(h,60,38));px(x+1,y,hsl(h,60,44));px(x,y+1,hsl(h,55,32));px(x+1,y+1,hsl(h,60,40));}});
// 2026-12-05 v29 (Barbara: "keep adding your own ideas and more minecraft and push"): pogo stick, watering can, music box, spear, copper torches, cactus flowers, firefly bushes
tile("pogo_stick",px=>{for(let y=1;y<14;y++){px(7,y,hsl(200,70,45));px(8,y,hsl(200,70,58));}for(let x=4;x<12;x++){px(x,3,hsl(0,0,25));px(x,9,hsl(0,0,70));}for(let y=10;y<14;y++)px(y%2?7:8,y,hsl(0,0,80));px(7,14,hsl(0,0,20));px(8,14,hsl(0,0,20));px(7,15,hsl(0,0,20));px(8,15,hsl(0,0,20));});
tile("watering_can",px=>{for(let y=6;y<14;y++)for(let x=3;x<10;x++)px(x,y,hsl(150,40,(x===3||y===13)?32:x>7?38:46));for(let k=0;k<5;k++){px(10+k,9-k,hsl(150,40,40));px(10+k,10-k,hsl(150,40,34));}px(14,4,hsl(195,80,70));px(15,3,hsl(195,80,70));px(15,5,hsl(195,80,70));for(let a=0;a<3.2;a+=.3)px(Math.round(6.5+Math.cos(a)*3),Math.round(5-Math.sin(a)*3),hsl(150,30,30));});
tile("music_box_side",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(40,70,55):(y>=6&&y<=9&&x>=3&&x<=12)?(((x+y)%3)?hsl(330,50,62):hsl(48,90,62)):J(18,55,32,6,r))));
tile("music_box_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||x===15||y===0||y===15)?hsl(40,70,55):d<1.5?hsl(48,90,65):d<5.5&&d>4.3?hsl(48,80,58):J(18,55,34,6,r));}));
tile("spear",px=>{for(let k=0;k<11;k++){px(2+k,14-k,hsl(30,45,35));px(3+k,14-k,hsl(30,45,45));}for(const [x,y] of [[13,3],[14,2],[13,2],[14,1],[15,0],[12,2],[13,1],[12,3],[11,3],[13,4]])px(x,y,hsl(210,10,(x+y)%2?78:62));px(11,4,hsl(0,60,45));px(12,4,hsl(0,60,45));});
tile("copper_torch",px=>{for(let y=6;y<16;y++){px(7,y,hsl(30,45,30));px(8,y,hsl(30,45,40));}px(7,6,hsl(25,60,50));px(8,6,hsl(25,60,58));[[7,5,48],[8,5,52],[7,4,58],[8,4,66],[7,3,70],[8,3,62],[7,2,76],[8,2,60]].forEach(([x,y,l])=>px(x,y,hsl(l>65?150:135,90,l)));});
tile("cactus_flower",px=>{for(let y=9;y<16;y++){px(7,y,hsl(110,50,34));px(8,y,hsl(110,50,40));}for(let a=0;a<6.28;a+=.25)for(let r=1;r<5;r++){const x=Math.round(7.5+Math.cos(a)*r),y=Math.round(6+Math.sin(a)*r*.75);px(x,y,hsl(335,80,r<2?50:62+((a*3)|0)%3*4));}px(7,6,hsl(50,95,60));px(8,6,hsl(50,95,60));});
tile("firefly_bush",px=>{for(let k=0;k<26;k++){const x=1+((k*7)%14),y=5+((k*5)%11);px(x,y,hsl(95,40,24+(k%3)*5));px(x,y-1,hsl(95,40,30));}for(let y=10;y<16;y++){px(5,y,hsl(30,35,28));px(10,y,hsl(30,35,28));px(7,y-2,hsl(30,35,30));}for(const [x,y] of [[3,2],[12,1],[8,3],[14,6],[1,7]])px(x,y,hsl(55,100,72));});
// 2026-12-05 v30 (Barbara: "keep adding your own ideas and more minecraft and push"): rope ladder, magic mirror, butterfly net + jars, copper tools and armour, kelp, packed mud + mud bricks
tile("rope_ladder",px=>{for(let y=0;y<16;y++){px(3,y,hsl(35,45,52));px(12,y,hsl(35,45,52));}for(let y=2;y<16;y+=4)for(let x=4;x<12;x++)px(x,y,hsl(28,50,(x%3)?36:42));for(let x=1;x<15;x++)px(x,0,hsl(35,40,62));});
tile("magic_mirror",px=>{for(let y=1;y<12;y++)for(let x=3;x<13;x++){const d=Math.hypot((x-7.5)/5,(y-6)/5.2);if(d>1)continue;px(x,y,d>.8?hsl(45,85,52):hsl(200+y*4,60,78-y*2+((x+y)%5===0?10:0)));}for(let y=11;y<16;y++){px(7,y,hsl(45,80,45));px(8,y,hsl(45,80,55));}px(6,15,hsl(45,80,45));px(9,15,hsl(45,80,45));px(5,4,hsl(0,0,100));px(6,3,hsl(0,0,100));});
tile("butterfly_net",px=>{for(let k=0;k<9;k++){px(2+k,14-k,hsl(30,45,38));px(3+k,14-k,hsl(30,45,48));}for(let a=0;a<6.3;a+=.2)px(Math.round(11.5+Math.cos(a)*3.5),Math.round(4+Math.sin(a)*3.5),hsl(0,0,92));for(let y=2;y<8;y++)for(let x=9;x<15;x++)if((x+y)%2===0&&Math.hypot(x-11.5,y-4)<3.2)px(x,y,hsl(0,0,80));});
const BFLY=(c1,c2)=>(px,x0,y0)=>{for(const s of [-1,1])for(let y=-3;y<=3;y++)for(let x=1;x<=4;x++){if(Math.hypot(x-2.2,y*(y<0?.9:1.3))>2.6)continue;px(x0+(s<0?-x:x-1),y0+y,(x+y)%3===0?c2:c1);}for(let y=-2;y<=2;y++)px(x0,y0+y,hsl(0,0,15));};
tile("butterfly_jar",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===15)?hsl(190,30,80):y<2?hsl(28,50,40):hsl(190,40,88))));
tile("butterfly_jar_f",px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,(x===0||x===15||y===15)?hsl(190,30,80):y<2?hsl(28,50,40):hsl(190,40,88));BFLY(hsl(28,95,55),hsl(0,0,10))(px,8,8);});
tile("kelp",px=>{for(let y=0;y<16;y++){const o=Math.round(Math.sin(y*.6)*2);px(7+o,y,hsl(95,50,28));px(8+o,y,hsl(95,50,34));if(y%4===1){px(5+o,y,hsl(95,50,32));px(6+o,y,hsl(95,50,32));}if(y%4===3){px(9+o,y,hsl(95,50,30));px(10+o,y,hsl(95,50,30));}}});
tile("dried_kelp",px=>{for(let y=3;y<13;y++)for(let x=3;x<13;x++)if(Math.abs(x-y)<4)px(x,y,hsl(80,30,(x+y)%3?18:24));});
tile("packed_mud",each((px,r,x,y)=>px(x,y,r()<.06?hsl(45,30,62):J(25,30,42,6,r))));
tile("mud_bricks",each((px,r,x,y)=>{const row=Math.floor(y/4),edge=y%4===3||((x+(row%2)*4)%8===7);px(x,y,edge?hsl(25,25,30):J(28,30,48,5,r));}));
tile("arm_copper",fill(22,60,48,8));
TIER.push([22,65,50]);["pick","axe","shovel","sword","hoe"].forEach(k=>tile(`${k}_5`,toolTile(k,5)));ARMC.push([22,62,50]);["helmet","chestplate","leggings","boots"].forEach(pc=>tile(`${pc}_4`,armTile(pc,4)));
// 2026-12-05 v31 (Barbara: "keep adding your own ideas and more minecraft and push"): boomerang, seed bombs, cloud in a bottle, sunflowers, azaleas, moss carpet, tinted glass
tile("boomerang",px=>{for(let k=0;k<7;k++){for(let w=0;w<3;w++){px(2+k,3+w+Math.floor(k/3),hsl(28,60,40+w*6));px(3+w+Math.floor(k/3),4+k+2,hsl(28,60,40+w*6));}}px(3,4,hsl(0,70,50));px(4,4,hsl(0,70,50));px(4,13,hsl(210,70,50));px(5,13,hsl(210,70,50));});
tile("seed_bomb",px=>{for(let y=3;y<14;y++)for(let x=3;x<14;x++){const d=Math.hypot(x-8,y-8.5);if(d>5.2)continue;px(x,y,((x*3+y*5)%7===0)?hsl(45,70,70):hsl(25,40,d>4?28:36));}for(const [x,y,h] of [[6,6,0],[10,7,50],[8,11,300],[11,10,200]])px(x,y,hsl(h,85,60));px(8,2,hsl(110,60,40));px(9,1,hsl(110,60,45));px(7,1,hsl(110,60,45));});
tile("cloud_bottle",px=>{for(let y=5;y<15;y++)for(let x=4;x<12;x++){if((y<7&&(x<6||x>9)))continue;px(x,y,(x===4||x===11||y===14)?hsl(195,40,70):hsl(200,60,84));}for(const [x,y,r] of [[7,10,2],[9,9,1.6],[6,11,1.4]])for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(Math.hypot(a,b)<=r)px(x+a,y+b,hsl(0,0,99));for(let x=6;x<10;x++){px(x,3,hsl(28,50,40));px(x,4,hsl(28,50,34));}});
tile("sunflower",px=>{for(let y=8;y<16;y++){px(7,y,hsl(100,50,32));px(8,y,hsl(100,50,38));}px(5,11,hsl(100,50,38));px(6,11,hsl(100,50,38));px(10,12,hsl(100,50,38));px(9,12,hsl(100,50,38));for(let y=0;y<10;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-4.5);if(d<2.4)px(x,y,hsl(25,60,(x+y)%2?22:30));else if(d<4.8&&(Math.floor(Math.atan2(y-4.5,x-7.5)*2.5)%2||d<3.6))px(x,y,hsl(48,95,d<3.6?52:60));}});
tile("azalea",px=>{for(let y=2;y<13;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-7.5,(y-7)*1.2);if(d<6.5)px(x,y,hsl(100,45,(x*5+y*3)%7<2?30:38));}for(let y=12;y<16;y++){px(7,y,hsl(30,40,30));px(8,y,hsl(30,40,36));}});
tile("flowering_azalea",px=>{for(let y=2;y<13;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-7.5,(y-7)*1.2);if(d<6.5)px(x,y,(x*7+y*11)%9===0?hsl(310,70,72):hsl(100,45,(x*5+y*3)%7<2?30:38));}for(let y=12;y<16;y++){px(7,y,hsl(30,40,30));px(8,y,hsl(30,40,36));}});
tile("azalea_leaves",each((px,r,x,y)=>{if(r()<.12)return;px(x,y,J(100,45,36,8,r));}));
tile("flowering_azalea_leaves",each((px,r,x,y)=>{if(r()<.1)return;const f=((x*7+y*13)%11)<2;px(x,y,f?hsl(310,70,72):J(100,45,36,8,r));}));
tile("tinted_glass",each((px,r,x,y)=>{if(x===0||y===0||x===15||y===15){px(x,y,hsl(275,25,30));return;}if((x+y)%4===0||(x-y+16)%4===0)px(x,y,hsl(275,30,14+(r()*6|0)));}));
// 2026-12-05 v32 (Barbara: "keep adding your own ideas and more minecraft and push"): messages in bottles, bouncy balls, firework fountains, sea turtles + scutes + turtle helmet, copper lanterns, cut copper
tile("message_bottle",px=>{for(let k=0;k<9;k++)for(let w=-2;w<=2;w++){const x=4+k,y=11-Math.round(k*.6)+w;if(Math.abs(w)===2&&(k<1||k>7))continue;px(x,y,Math.abs(w)===2?hsl(160,40,45):hsl(160,45,62));}for(let k=2;k<7;k++)px(3+k,10-Math.round(k*.6),hsl(45,60,88));px(13,5,hsl(28,50,38));px(14,4,hsl(28,50,38));px(13,4,hsl(28,50,30));});
tile("bouncy_ball",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-7.5);if(d>5.8)continue;px(x,y,(Math.floor((x+y)/3)%2)?hsl(0,80,d>4.6?45:58):hsl(210,80,d>4.6?45:60));}px(5,5,hsl(0,0,100));px(6,4,hsl(0,0,100));});
tile("fountain_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2.2?hsl(45,100,60):d<3?hsl(0,0,15):J(280,50,40,6,r));}));
tile("fountain_side",each((px,r,x,y)=>px(x,y,((x+y*2)%8<2)?hsl([0,45,200,120][Math.floor(y/4)%4],85,58):J(280,50,42,6,r))));
tile("turtle_scute",px=>{for(let y=3;y<13;y++)for(let x=3;x<13;x++){const d=Math.abs(x-7.5)+Math.abs(y-8)*.8;if(d>5.5)continue;px(x,y,(x===7||x===8||y===8)?hsl(120,40,28):hsl(110,50,d>4.5?32:42));}});
tile("turtle_helmet",px=>{for(let y=3;y<11;y++)for(let x=2;x<14;x++){if(y>5&&x>4&&x<11)continue;if(y<5&&(x<3||x>12))continue;px(x,y,((x+y)%4===0)?hsl(120,40,28):hsl(110,50,40));}for(let x=5;x<11;x++)px(x,5,hsl(110,40,30));});
tile("copper_lantern",px=>{for(let y=4;y<14;y++)for(let x=4;x<12;x++){const rim=x===4||x===11||y===4||y===13||y===8;px(x,y,rim?hsl(22,55,38):J(150,85,62,8,()=>Math.random()));}px(7,3,hsl(22,55,40));px(8,3,hsl(22,55,40));px(7,2,hsl(22,55,48));px(8,1,hsl(22,55,48));});
tile("cut_copper",each((px,r,x,y)=>px(x,y,(x%8===7||y%8===7)?hsl(18,55,34):J(22,60,52,5,r))));
// 2026-12-05 v33 (Barbara: "keep adding your own ideas and more minecraft and push"): water balloons, speed pads, pet whistle, glow squid, giant mushrooms, bamboo planks + mosaic
tile("water_balloon",px=>{for(let y=2;y<13;y++)for(let x=3;x<13;x++){const d=Math.hypot(x-7.5,(y-7)*.9);if(d>5)continue;px(x,y,hsl(205,85,d>4?45:58+(x<6&&y<6?18:0)));}px(7,13,hsl(205,70,40));px(8,13,hsl(205,70,40));px(7,14,hsl(0,0,90));px(8,15,hsl(0,0,90));});
tile("speed_top",each((px,r,x,y)=>{const a=Math.abs(x-7.5),c=((y+16-Math.floor(a))%6<3)&&a<5.5;px(x,y,(x===0||y===0||x===15||y===15)?hsl(40,90,45):c?hsl(48,100,60):J(15,85,48,6,r));}));
tile("speed_side",each((px,r,x,y)=>px(x,y,y>11?hsl(48,100,55):J(15,85,45,6,r))));
tile("pet_whistle",px=>{for(let x=2;x<12;x++)for(let y=6;y<10;y++)px(x,y,hsl(0,0,y===6?85:70));for(let y=4;y<12;y++)for(let x=10;x<14;x++)if(Math.hypot(x-11.5,y-8)<2.6)px(x,y,hsl(0,0,(x+y)%3?72:62));px(4,7,hsl(0,0,20));px(5,7,hsl(0,0,20));for(let x=0;x<3;x++)px(x,8,hsl(0,70,50));px(14,3,hsl(48,90,60));px(15,1,hsl(48,90,60));px(13,1,hsl(48,90,60));});
tile("red_mushroom_block",each((px,r,x,y)=>{const sp=[[3,3],[10,4],[6,9],[12,11],[2,12]].some(([a,b])=>Math.hypot(x-a,y-b)<1.6);px(x,y,sp?hsl(40,30,92):J(0,75,44,6,r));}));
tile("brown_mushroom_block",each((px,r,x,y)=>px(x,y,J(25,35,46,7,r))));
tile("mushroom_stem",each((px,r,x,y)=>px(x,y,J(40,25,82,5,r))));
tile("bamboo_planks",each((px,r,x,y)=>px(x,y,x%4===3?hsl(50,45,40):(y%8===0&&x%4!==3)?hsl(52,45,48):J(52,55,58,5,r))));
tile("bamboo_mosaic",each((px,r,x,y)=>{const q=(Math.floor(x/4)+Math.floor(y/8))%2,e=q?x%4===3:y%8===7;px(x,y,e?hsl(50,45,40):J(52,55,q?58:52,5,r));}));
tile("glow_ink_sac",px=>{for(let y=3;y<14;y++)for(let x=3;x<13;x++){const d=Math.hypot(x-8,(y-8.5)*.85);if(d>5)continue;px(x,y,hsl(170,70,d>4?38:50+((x+y)%4===0?20:0)));}px(8,2,hsl(170,60,30));px(7,2,hsl(170,60,30));});
tile("glow_ink_lamp",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||y===0||x===15||y===15)?hsl(190,30,80):J(170,75,d<4?78:62,6,r));}));
// 2026-12-05 v34 (Barbara: "keep adding your own ideas and more minecraft and push"): magnifying glass, wind chimes, launch cannon, llamas, hay-bale soft landing, dried kelp block, tuff
tile("magnifier",px=>{for(let a=0;a<6.3;a+=.15){px(Math.round(6+Math.cos(a)*4),Math.round(6+Math.sin(a)*4),hsl(45,80,45));px(Math.round(6+Math.cos(a)*3.4),Math.round(6+Math.sin(a)*3.4),hsl(45,80,55));}for(let y=3;y<10;y++)for(let x=3;x<10;x++)if(Math.hypot(x-6,y-6)<3)px(x,y,hsl(195,70,(x+y<10)?88:76));for(let k=0;k<5;k++){px(9+k,10+k,hsl(25,50,30));px(10+k,10+k,hsl(25,50,38));}});
tile("wind_chimes",px=>{for(let x=3;x<13;x++)px(x,2,hsl(28,50,40));px(8,0,hsl(0,0,60));px(8,1,hsl(0,0,60));const L=[[4,7],[6,10],[8,8],[10,11],[12,6]];for(const [x,l] of L){px(x,3,hsl(0,0,70));for(let y=4;y<4+l;y++)px(x,y,hsl(200,25,y%3?72:82));}});
tile("cannon_side",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,(x===0||y===0||x===15||y===15)?hsl(28,45,28):d<4?hsl(0,0,d<2.5?8:22):J(220,8,38,6,r));}));
tile("cannon_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<3.5?hsl(0,0,6):d<5?hsl(220,8,28):J(28,45,34,6,r));}));
tile("dried_kelp_block",each((px,r,x,y)=>px(x,y,(y%5===0)?hsl(80,20,10):J(80,28,20,5,r))));
tile("tuff",each((px,r,x,y)=>px(x,y,r()<.08?hsl(90,6,58):J(100,6,40,7,r))));
tile("polished_tuff",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(100,6,32):J(100,6,44,4,r))));
tile("tuff_bricks",each((px,r,x,y)=>{const row=Math.floor(y/8),e=y%8===7||((x+(row%2)*8)%16===15);px(x,y,e?hsl(100,6,30):J(100,6,45,5,r));}));
// 2026-12-05 v35 (Barbara: "keep adding your own ideas and more minecraft and push"): fish trap, snow globe, village finder, pufferfish, powder snow, suspicious gravel + buried ruins
tile("fish_trap",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(28,45,32):((x+y)%4===0||(x-y+16)%4===0)?hsl(40,30,70):"rgba(0,0,0,0)")));
tile("snow_globe",px=>{for(let y=1;y<12;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-6.5);if(d>5.6)continue;px(x,y,d>4.8?hsl(200,40,80):y>8?hsl(0,0,96):hsl(205,60,72));}px(7,7,hsl(120,50,30));px(7,6,hsl(120,50,35));px(8,7,hsl(120,50,30));px(7,5,hsl(120,50,38));px(5,3,hsl(0,0,100));px(10,4,hsl(0,0,100));px(9,2,hsl(0,0,100));for(let y=12;y<15;y++)for(let x=3;x<13;x++)px(x,y,hsl(28,50,y===12?44:34));});
tile("village_finder",px=>{for(let y=1;y<15;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-7.5,y-7.5);if(d>6.8)continue;px(x,y,d>5.8?hsl(30,50,35):hsl(45,40,82));}for(let y=4;y<8;y++)for(let x=6;x<10;x++)px(x,y,hsl(25,45,45));for(let k=0;k<4;k++){px(5+k,3-0,hsl(0,60,45));}px(7,2,hsl(0,60,45));px(8,2,hsl(0,60,45));for(let k=0;k<4;k++)px(7+(k>1?1:0),8+k,hsl(0,70,48));});
tile("powder_snow",each((px,r,x,y)=>px(x,y,J(205,30,94,4,r))));
tile("sus_gravel",(px,r)=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,J(20,6,r()<.3?35:52,18,r));for(let k=0;k<7;k++){const x=1+Math.floor(r()*14),y=1+Math.floor(r()*14);px(x,y,hsl(30,45,42));px(x+1,y,hsl(35,45,55));}});
// 2026-12-05 v36 (Barbara: "keep adding your own ideas and more minecraft and push"): leaf blower, sprinkler, paper plane, conduit, chiseled bookshelf
tile("leaf_blower",px=>{for(let y=5;y<11;y++)for(let x=2;x<10;x++)px(x,y,hsl(25,85,(y===5||x===2)?60:50));for(let k=0;k<6;k++)for(let w=0;w<3;w++)px(10+k,6+w,hsl(0,0,30+w*8));for(let y=11;y<15;y++){px(4,y,hsl(0,0,20));px(5,y,hsl(0,0,28));}for(const [x,y] of [[14,3],[15,5],[13,2]])px(x,y,hsl(100,60,45));});
tile("sprinkler_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2?hsl(200,30,70):d<3?hsl(0,0,30):(x+y)%5===0?hsl(200,80,70):J(140,40,35,6,r));}));
tile("sprinkler_side",each((px,r,x,y)=>px(x,y,y<3?hsl(0,0,45):J(140,40,35,6,r))));
tile("paper_plane",px=>{for(let k=0;k<12;k++){const y=3+k,w=Math.max(0,Math.floor(k*.6));for(let x=7-w;x<=8+w;x++)px(x,15-y+3,x<8?hsl(0,0,96):hsl(0,0,86));}for(let y=4;y<15;y++)px(7,y,hsl(0,0,70));});
tile("conduit",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>6.5?hsl(30,40,40):d>5?J(30,45,55,6,r):d<2.5?hsl(190,90,75):d<3.5?hsl(200,40,30):J(185,60,52,8,r));}));
tile("cbook_side",px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++)px(x,y,(y===0||y===15||y===7||y===8||x===0||x===15||x===5||x===10)?hsl(30,45,32):hsl(30,30,12));});
tile("cbook_full",px=>{const C=[0,210,120,45,280,15];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const sh=(y===0||y===15||y===7||y===8||x===0||x===15||x===5||x===10);if(sh){px(x,y,hsl(30,45,32));continue;}const i=Math.floor(x/5.4)+(y>7?3:0);px(x,y,hsl(C[i%6],55,(x%5===2)?52:40));}});
tile("cbook_half",px=>{const C=[0,210,120];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const sh=(y===0||y===15||y===7||y===8||x===0||x===15||x===5||x===10);if(sh){px(x,y,hsl(30,45,32));continue;}const i=Math.floor(x/5.4);px(x,y,y<7?hsl(C[i%3],55,(x%5===2)?52:40):hsl(30,30,12));}});
// 2026-12-05 v37 (Barbara: "keep adding your own ideas and more minecraft and push"): tree tap + maple syrup + pancakes, ice cream, bird feeder, Dune shambler, bushes, dry grass tufts
tile("tree_tap",px=>{for(let y=5;y<9;y++)for(let x=3;x<12;x++)px(x,y,hsl(0,0,y===5?78:62));for(let y=9;y<14;y++)for(let x=9;x<12;x++)px(x,y,hsl(0,0,55));for(let y=10;y<16;y++)for(let x=2;x<8;x++)px(x,y,(x===2||x===7||y===15)?hsl(0,0,50):hsl(30,80,38+(y>12?6:0)));px(10,14,hsl(30,85,40));});
tile("maple_syrup",px=>{for(let y=5;y<15;y++)for(let x=4;x<12;x++){if(y<7&&(x<6||x>9))continue;px(x,y,(x===4||x===11||y===14)?hsl(30,40,70):hsl(28,85,y<8?52:40));}for(let x=6;x<10;x++){px(x,3,hsl(28,50,40));px(x,4,hsl(28,50,32));}px(6,9,hsl(28,60,70));px(6,10,hsl(28,60,62));});
tile("pancakes",px=>{for(let k=0;k<3;k++)for(let x=2;x<14;x++){px(x,10-k*2,hsl(35,70,62));px(x,11-k*2,hsl(30,60,48));}for(let x=4;x<12;x++)px(x,5,hsl(28,85,40));for(const [x,y] of [[4,6],[5,7],[11,6],[11,7],[11,8]])px(x,y,hsl(28,85,40));px(7,4,hsl(50,90,80));px(8,4,hsl(50,90,80));});
tile("ice_cream",px=>{for(let y=8;y<16;y++){const w=Math.max(0,4-Math.floor((y-8)*.55));for(let x=8-w;x<8+w;x++)px(x,y,(x+y)%3?hsl(35,60,58):hsl(30,55,46));}for(const [cx,cy,h] of [[8,6,330],[6,4,40],[10,4,95]])for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(Math.hypot(a,b)<2.6)px(cx+a,cy+b,hsl(h,h===40?20:70,h===40?90:76));px(8,1,hsl(0,80,50));});
tile("feeder_side",each((px,r,x,y)=>px(x,y,y<3?hsl(0,60,42):(y>12)?hsl(28,45,35):(x>2&&x<13&&y>4&&y<11)?hsl(45,60,(x+y)%2?62:52):J(28,45,45,6,r))));
tile("feeder_top",each((px,r,x,y)=>px(x,y,J(0,60,42,6,r))));
tile("bush",px=>{for(let y=4;y<16;y++)for(let x=1;x<15;x++){const d=Math.hypot(x-7.5,(y-10)*1.1);if(d<6.6)px(x,y,hsl(110,40,(x*5+y*7)%9<3?26:34));}});
tile("dry_tuft",px=>{for(let k=0;k<9;k++){const x0=2+k*1.4|0,h=5+((k*7)%6);for(let y=15;y>15-h;y--)px(x0+((15-y)>3?(k%2?1:-1):0),y,hsl(42,45,58-((15-y)*2)));}});
// 2026-12-05 v38 (Barbara: "keep adding your own ideas and more minecraft and push"): weather vane, party popper, bubble columns, horse armour
tile("weather_vane",px=>{for(let y=4;y<16;y++)px(8,y,hsl(0,0,30));for(let x=2;x<14;x++)px(x,6,hsl(0,0,35));px(1,6,hsl(0,0,35));for(const [x,y] of [[12,4],[12,5],[13,5],[12,7],[12,8],[13,7]])px(x,y,hsl(0,0,35));for(let x=2;x<6;x++)for(let y=3;y<6;y++)px(x,y,hsl(0,0,35));px(6,9,hsl(0,0,30));px(7,9,hsl(0,0,30));px(9,9,hsl(0,0,30));px(10,9,hsl(0,0,30));px(8,2,hsl(45,90,55));px(8,3,hsl(45,90,55));});
tile("party_popper",px=>{for(let y=7;y<15;y++){const w=Math.floor((y-7)*.45)+1;for(let x=8-w;x<8+w;x++)px(x,y,(x+y)%3?hsl(300,70,55):hsl(50,90,60));}const C=[0,50,120,200,280];for(let k=0;k<12;k++)px(2+((k*5)%12),1+((k*3)%6),hsl(C[k%5],90,60));});
tile("horse_armour_iron",px=>{for(let y=4;y<11;y++)for(let x=1;x<15;x++)if(!(y>8&&x>4&&x<11))px(x,y,hsl(0,0,(x+y)%4?78:66));for(let y=2;y<6;y++)for(let x=11;x<15;x++)px(x,y,hsl(0,0,72));});
tile("horse_armour_gold",px=>{for(let y=4;y<11;y++)for(let x=1;x<15;x++)if(!(y>8&&x>4&&x<11))px(x,y,hsl(48,90,(x+y)%4?58:46));for(let y=2;y<6;y++)for(let x=11;x<15;x++)px(x,y,hsl(48,90,52));});
tile("horse_armour_diamond",px=>{for(let y=4;y<11;y++)for(let x=1;x<15;x++)if(!(y>8&&x>4&&x<11))px(x,y,hsl(180,70,(x+y)%4?62:50));for(let y=2;y<6;y++)for(let x=11;x<15;x++)px(x,y,hsl(180,70,58));});
// 2026-12-05 v39 (Barbara: "keep adding your own ideas and more minecraft and push"): gift balloons, bridge kit, snowball launcher, Bog archer, copper grate, chiseled copper
tile("bridge_kit",px=>{for(let k=0;k<4;k++)for(let x=1;x<15;x++){px(x,3+k*3,hsl(30,45,(x+k)%5?50:40));px(x,4+k*3,hsl(30,45,38));}for(let y=2;y<15;y++){px(1,y,hsl(35,40,62));px(14,y,hsl(35,40,62));}});
tile("snow_launcher",px=>{for(let x=2;x<14;x++)for(let y=6;y<10;y++)px(x,y,hsl(205,50,(y===6)?72:55));for(let y=10;y<14;y++)for(let x=4;x<7;x++)px(x,y,hsl(25,40,35));for(let y=2;y<6;y++)for(let x=8;x<12;x++)if(Math.hypot(x-9.5,y-4)<2.2)px(x,y,hsl(0,0,98));px(14,7,hsl(0,0,20));px(14,8,hsl(0,0,20));});
tile("copper_grate",each((px,r,x,y)=>{const hole=(x%4>0&&x%4<3)&&(y%4>0&&y%4<3);if(hole)return;px(x,y,J(22,60,52,6,r));}));
tile("chiseled_copper",each((px,r,x,y)=>{const e=(x===0||y===0||x===15||y===15),d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,e?hsl(18,55,34):(d>2.5&&d<4)?hsl(18,55,38):J(22,62,54,5,r));}));
// 2026-12-05 v40 (Barbara: "keep adding your own ideas and more minecraft"): wishing well, marshmallows, cocoa/cookies/hot cocoa, lucky clover, stripped logs, glow lichen
tile("well_top",each((px,r,x,y)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));px(x,y,d>5.5?((x+y*3)%5?J(0,0,52,10,r):J(0,0,40,6,r)):d>4.5?hsl(0,0,34):(r()<.06?hsl(50,100,62):J(205,70,42,8,r)));}));
tile("well_side",each((px,r,x,y)=>{const m=(y%4===3)||((x+(Math.floor(y/4)%2)*4)%8===7);px(x,y,y<2?J(25,45,34,6,r):m?hsl(0,0,30):J(0,0,50,10,r));}));
tile("marshmallow",px=>{for(let y=4;y<12;y++)for(let x=4;x<12;x++)px(x,y,(x===4||x===11||y===4||y===11)?hsl(30,20,84):hsl(40,30,97));px(6,6,hsl(0,0,100));});
tile("toasted_marshmallow",px=>{for(let y=4;y<12;y++)for(let x=4;x<12;x++){const e=x===4||x===11||y===4||y===11;px(x,y,e?hsl(28,70,38):hsl(35,75,(x+y)%3?58:50));}for(let y=12;y<16;y++)px(8,y,hsl(28,40,40));});
tile("cocoa_beans",px=>{for(const [cx,cy] of [[5,6],[10,5],[7,10],[11,11]])for(let y=-2;y<=2;y++)for(let x=-1;x<=1;x++){if(Math.abs(y)===2&&x)continue;px(cx+x,cy+y,x===0?hsl(20,45,22):hsl(22,55,32));}});
tile("cookie",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-7.5);if(d>6)continue;px(x,y,d>5.2?hsl(30,60,40):hsl(34,65,58));}for(const [x,y] of [[5,5],[9,4],[10,9],[6,10],[8,7],[4,8]])px(x,y,hsl(20,45,20));});
tile("hot_cocoa",px=>{for(let y=5;y<15;y++)for(let x=3;x<12;x++)px(x,y,(x===3||x===11||y===14)?hsl(0,60,38):y===5?hsl(20,50,30):hsl(0,65,50));for(let y=7;y<12;y++){px(12,y,hsl(0,60,42));px(13,y,y===7||y===11?hsl(0,60,42):hsl(0,0,0,0));}px(13,8,hsl(0,60,42));px(13,10,hsl(0,60,42));for(const [x,y] of [[5,2],[6,1],[8,3],[9,2]])px(x,y,hsl(0,0,88));for(let x=5;x<10;x+=2)px(x,5,hsl(0,0,96));});
tile("lucky_clover",px=>{for(const [cx,cy] of [[5,5],[10,5],[5,10],[10,10]])for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)if(Math.hypot(x,y)<2.4)px(cx+x-(cx>7?1:-1)*0,cy+y,hsl(125,60,(x+y)>0?36:46));for(let y=11;y<16;y++)px(8+((y>13)?1:0),y,hsl(110,50,30));px(7,7,hsl(125,60,30));px(8,8,hsl(125,60,30));});
const stripped=(h,s,l)=>each((px,r,x,y)=>px(x,y,(x%5===0&&r()<.5)?J(h,s,l-8,4,r):J(h,s,l,6,r)));
tile("stripped_oak",stripped(32,50,58));tile("stripped_birch",stripped(40,30,80));tile("stripped_spruce",stripped(26,42,40));
tile("stripped_oak_top",logTop(32,50,56,35,50,46));tile("stripped_birch_top",logTop(40,30,78,40,45,62));tile("stripped_spruce_top",logTop(26,42,38,28,40,34));
tile("glow_lichen",each((px,r,x,y)=>{const v=Math.sin(x*1.7+y*.9)+Math.cos(y*1.3-x*.6);if(v<.2)return;px(x,y,r()<.18?hsl(160,70,85):J(165,45,62,10,r));}));
// 2026-12-05 v41 (Barbara: "keep adding your own ideas and more minecraft"): piñata, umbrella, picnic blanket, candy, concrete, soul torch, spore blossom
tile("pinata",each((px,r,x,y)=>px(x,y,hsl([330,50,190,120,280][Math.floor(y/3.2)%5],85,(x+y)%2?58:64))));
tile("pinata_top",each((px,r,x,y)=>px(x,y,(Math.abs(x-7.5)<1&&Math.abs(y-7.5)<1)?hsl(30,40,40):hsl([330,50,190,120,280][(x>>2)%5],85,60))));
tile("candy",px=>{for(let y=5;y<11;y++)for(let x=5;x<11;x++)if(Math.hypot(x-7.5,y-7.5)<3.3)px(x,y,(x+y)%3?hsl(340,85,60):hsl(0,0,98));for(const [x,y] of [[3,6],[3,9],[2,7],[2,8],[12,6],[12,9],[13,7],[13,8],[4,7],[4,8],[11,7],[11,8]])px(x,y,hsl(50,90,60));});
tile("umbrella",px=>{for(let y=2;y<8;y++)for(let x=8-(y+1);x<=7+(y+1);x++)if(x>=0&&x<16)px(x,y,hsl((Math.floor((x+16)/3)%2)?210:0,75,y===7?45:55));for(let y=8;y<15;y++)px(8,y,hsl(0,0,25));px(7,14,hsl(0,0,25));px(6,13,hsl(0,0,25));});
tile("picnic",each((px,r,x,y)=>px(x,y,((x>>2)+(y>>2))%2?hsl(0,70,(x%4===0||y%4===0)?44:52):hsl(0,0,(x%4===0||y%4===0)?88:96))));
const CONC=[["white",0,0,90],["red",355,70,42],["blue",222,65,40],["yellow",48,90,52],["green",110,55,34],["black",0,0,10]];
CONC.forEach(([n,h,sa,l])=>{tile(`concrete_${n}`,each((px,r,x,y)=>px(x,y,J(h,sa,l,2.5,r))));tile(`cpowder_${n}`,each((px,r,x,y)=>px(x,y,r()<.25?J(h,sa*.7,Math.min(95,l+12),8,r):J(h,sa*.8,l+5,10,r))));});
tile("soul_torch",px=>{for(let y=6;y<16;y++){px(7,y,hsl(30,45,30));px(8,y,hsl(30,45,40));}px(7,6,hsl(25,30,20));px(8,6,hsl(25,30,24));[[7,5,48],[8,5,52],[7,4,58],[8,4,66],[7,3,70],[8,3,62],[7,2,78],[8,2,60]].forEach(([x,y,l])=>px(x,y,hsl(l>65?190:200,90,l)));});
tile("spore_blossom",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5),a=Math.atan2(y-7.5,x-7.5);if(d<2)return px(x,y,hsl(110,55,38));if(d<7&&Math.cos(a*5)>-.2)return px(x,y,hsl(320,65,d<4.5?62:72));}));
// 2026-12-06 v42 (Barbara: "keep adding your own ideas and more minecraft"): fortune orb, blender + smoothies, chalk arrows, stonemites, daylight sensor
tile("fortune_orb",px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const d=Math.hypot(x-7.5,y-7.5);if(d>6)continue;px(x,y,d<2.6?hsl(250,80,72):hsl(260,40,d<4?22:14+((x+y)%3)*3));}px(5,4,hsl(0,0,90));px(6,4,hsl(0,0,80));px(7,8,hsl(0,0,100));px(8,7,hsl(0,0,100));});
tile("blender_side",each((px,r,x,y)=>px(x,y,y>11?hsl(0,0,22+(x%3)*2):(x<2||x>13)?hsl(200,30,70):y<2?hsl(0,0,30):hsl(200,40,(y>7&&x>3&&x<12)?60:82))));
tile("blender_top",each((px,r,x,y)=>px(x,y,(x<2||x>13||y<2||y>13)?hsl(0,0,30):hsl(200,30,70))));
tile("smoothie",px=>{for(let y=4;y<15;y++)for(let x=4;x<12;x++)px(x,y,(x===4||x===11)?hsl(200,30,80):y<6?hsl(340,70,85):hsl(335,75,(x+y)%3?60:54));for(let y=1;y<6;y++)px(10,y,hsl(55,90,55));px(6,6,hsl(0,0,96));});
tile("chalk",px=>{for(let k=0;k<10;k++){px(3+k,11-k,hsl(0,0,96));px(4+k,11-k,hsl(0,0,88));px(4+k,12-k,hsl(0,0,80));}});
const ARR=(f)=>px=>{const pts=[];for(let k=3;k<13;k++)pts.push([7,k],[8,k]);for(let k=0;k<5;k++){pts.push([7-k,3+k],[8+k,3+k],[7-k,4+k],[8+k,4+k]);}for(const [x,y] of pts){const [a,b]=f(x,y);px(a,b,hsl(0,0,96));}};
tile("chalk_n",ARR((x,y)=>[x,y]));tile("chalk_s",ARR((x,y)=>[x,15-y]));tile("chalk_e",ARR((x,y)=>[15-y,x]));tile("chalk_w",ARR((x,y)=>[y,x]));
tile("daylight_top",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15,g=(x%5===2||y%5===2);px(x,y,e?hsl(30,40,30):g?hsl(30,40,36):hsl(205,35,74+(r()-.5)*6));}));
tile("daylight_top_on",each((px,r,x,y)=>{const e=x===0||y===0||x===15||y===15,g=(x%5===2||y%5===2);px(x,y,e?hsl(30,40,30):g?hsl(30,40,36):hsl(48,90,70+(r()-.5)*6));}));
tile("daylight_side",each((px,r,x,y)=>px(x,y,J(30,40,38,6,r))));
// 2026-12-06 gardens (Barbara: "add gardens"): roses, tulips, lavender, hedges
tile("rose",cross(hsl(115,50,30),(px)=>{for(const [x,y,l] of [[6,2,40],[7,2,46],[8,2,40],[5,3,44],[6,3,52],[7,3,36],[8,3,52],[9,3,44],[6,4,46],[7,4,56],[8,4,46],[7,5,42]])px(x,y,hsl(350,85,l));px(5,8,hsl(115,55,38));px(9,10,hsl(115,55,38));px(6,7,hsl(115,55,26));}));
const TUL=(h,s,l)=>cross(hsl(110,50,34),(px)=>{for(let y=2;y<6;y++)for(let x=6;x<10;x++){if(y===2&&(x===7||x===8))continue;px(x,y,hsl(h,s,l+(x===6?-8:x===9?4:0)));}px(7,2,hsl(h,s,l+6));px(5,9,hsl(110,55,40));px(4,10,hsl(110,55,40));px(10,9,hsl(110,55,40));});
tile("tulip_pink",TUL(330,75,70));tile("tulip_orange",TUL(25,90,56));tile("tulip_white",TUL(0,0,94));
tile("lavender",(px)=>{for(const cx of [4,8,11]){for(let y=7;y<16;y++)px(cx,y,hsl(120,25,40));for(let y=1;y<7;y++)if((y+cx)%2||y<4)px(cx+(y%2?0:1)*(cx===8?-1:1)*0,y,hsl(268,55,y%2?58:66)),px(cx+(y%2?1:-1),y,hsl(268,50,52));}});
tile("hedge",each((px,r,x,y)=>px(x,y,r()<.18?hsl(105,50,22):r()<.3?hsl(110,50,40):J(110,48,31,8,r))));
// 2026-12-07 v43 (Barbara: "keep adding your own ideas and more minecraft and push and better pictures"): slingshot + pebbles, paper lanterns, treehouse kit, caramel apples, glazed tiles, hedgehogs
tile("slingshot",px=>{const W=(x,y,l)=>px(x,y,hsl(28,50,l));for(let y=9;y<15;y++){W(7,y,34);W(8,y,42);}for(let k=0;k<6;k++){W(6-k,8-k,40);W(5-k,8-k,32);W(9+k,8-k,42);W(10+k,8-k,34);}for(let y=2;y<8;y++){px(2+((y-2)>>1),y,hsl(0,65,48));px(13-((y-2)>>1),y,hsl(0,65,48));}for(let x=5;x<11;x++)px(x,6,hsl(25,40,24));px(7,5,hsl(0,0,58));px(8,5,hsl(0,0,66));});
tile("pebble",px=>{for(let y=5;y<12;y++)for(let x=4;x<12;x++){const d=Math.hypot((x-7.5)/4,(y-8.2)/3.3);if(d<1)px(x,y,hsl(210,5,d<.45&&x<8&&y<8?72:x+y>18?40:54));}px(6,6,hsl(0,0,84));});
const PLAN=(h,s,l)=>each((px,r,x,y)=>{if(y<2||y>13)return px(x,y,hsl(25,45,y===0||y===15?18:26));const d=Math.abs(x-7.5)/8,rib=(y-2)%3===2;px(x,y,hsl(h,s,(rib?l-10:l+8-d*12)+(r()-.5)*3+(x===7||x===8?0:0)));if(x%5===2&&!rib)px(x,y,hsl(h,s,l-4));});
tile("plantern_red",PLAN(2,85,55));tile("plantern_yellow",PLAN(46,95,60));tile("plantern_blue",PLAN(212,80,58));
tile("treehouse_kit",px=>{for(let y=8;y<16;y++){px(7,y,hsl(28,45,30));px(8,y,hsl(28,45,38));}for(let y=0;y<9;y++)for(let x=1;x<15;x++)if(Math.hypot((x-7.5)/6.5,(y-4)/4.5)<1)px(x,y,hsl(115,50,(x+y)%4?34:42));for(let x=3;x<13;x++){px(x,9,hsl(34,50,52));px(x,10,hsl(34,50,40));}for(let y=6;y<9;y++)for(let x=5;x<11;x++)px(x,y,(x===7||x===8)&&y>6?hsl(25,40,20):hsl(34,50,58));for(let k=0;k<4;k++)for(let x=4+k;x<12-k;x++)px(x,5-k,hsl(0,65,46+k*3));for(let y=11;y<16;y++)px(10,y,hsl(35,40,y%2?55:40));});
tile("caramel_apple",px=>{for(let y=6;y<16;y++)for(let x=3;x<13;x++){const d=Math.hypot((x-7.5)/5,(y-10.8)/4.8);if(d>=1)continue;const car=y<10||(y<12&&(x*7)%5<2);px(x,y,car?hsl(32,75,x<7&&y<8?62:46):hsl(355,75,x<7?52:40));}for(let y=0;y<7;y++)px(8,y,hsl(35,35,y?72:60));px(5,8,hsl(40,90,78));});
const GLZ=f=>each((px,r,x,y)=>{const dx=x-7.5,dy=y-7.5;let c=f(dx,dy,Math.hypot(dx,dy),Math.atan2(dy,dx),x,y);if(x===0||y===0||x===15||y===15){const m=/hsl\((\d+),(\d+)%,(\d+)%/.exec(c);if(m)c=hsl(+m[1],+m[2],+m[3]-8);}px(x,y,c);if(y===2&&x>2&&x<6)px(x,y,"rgba(255,255,255,.45)");});
tile("glazed_orange",GLZ((dx,dy,d,a)=>d<2.6?hsl(50,95,62):d<6.6&&Math.cos(a*8)>.55?hsl(42,95,58):Math.min(Math.hypot(Math.abs(dx)-8,Math.abs(dy)-8),9)<3.6?(Math.hypot(Math.abs(dx)-8,Math.abs(dy)-8)<2?hsl(180,55,40):hsl(40,60,88)):hsl(22,78,50)));
tile("glazed_yellow",GLZ((dx,dy,d)=>d<1.7?hsl(25,90,52):[[3.3,0],[-3.3,0],[0,3.3],[0,-3.3]].some(([a,b])=>Math.hypot(dx-a,dy-b)<2.2)?hsl(0,0,97):Math.abs(Math.abs(dx)-Math.abs(dy))<.8&&d>5.4?hsl(115,55,38):hsl(48,88,58)));
tile("glazed_white",GLZ((dx,dy,d,a,x,y)=>{const w=[1,5,9,13].map(b=>Math.abs(y-b-Math.sin(x*Math.PI/4)*1.4));return Math.min(...w)<.75?hsl(215,72,44):Math.min(...w)<1.4?hsl(205,60,72):hsl(40,30,92);}));
tile("glazed_brown",GLZ((dx,dy)=>{const m=Math.abs(dx)+Math.abs(dy);return m<2.4?hsl(175,50,44):m>5.6&&m<7.4?hsl(42,75,56):m>10?hsl(175,50,44):hsl(20,45,30);}));
// 2026-12-10 v45 (Barbara: "keep adding your own ideas and more minecraft and push"): carrots + potatoes, baked potatoes, golden carrots, pocket chest, hammock, sandcastle kit
const ROOT=(h,s,l,top)=>px=>{for(let k=0;k<10;k++){const x=4+k,y=13-k;for(let w=-1;w<=1;w++){const L=l+(w<0?10:w>0?-10:0);px(x+w,y,hsl(h,s,L));px(x,y+w,hsl(h,s,L));}if(k%3===1)px(x+1,y+1,hsl(h,s,l-18));}px(3,14,hsl(h,s,l-6));for(const [x,y] of [[13,1],[14,2],[12,0],[15,1],[14,0],[13,3],[15,3]])px(x,y,hsl(top,60,y%2?38:46));};
tile("carrot",ROOT(28,85,52,110));tile("golden_carrot",ROOT(46,95,56,48));
tile("potato",px=>{for(let y=4;y<13;y++)for(let x=2;x<14;x++){const d=Math.hypot((x-7.8)/5.8,(y-8.4)/4.2);if(d<1)px(x,y,hsl(36,48,d<.5&&x<8&&y<8?66:x+y>17?42:54));}for(const [x,y] of [[5,7],[9,6],[11,9],[7,10]])px(x,y,hsl(30,40,36));});
tile("baked_potato",px=>{for(let y=4;y<13;y++)for(let x=2;x<14;x++){const d=Math.hypot((x-7.8)/5.8,(y-8.4)/4.2);if(d<1)px(x,y,hsl(30,55,d<.5&&x<8?50:38));}for(let x=4;x<12;x++){px(x,7,hsl(45,70,86));px(x,8,hsl(45,60,78));}px(7,6,hsl(52,95,66));px(8,6,hsl(52,95,72));px(8,7,hsl(52,95,62));});
const VEG=(ripe,c)=>(px,r)=>{const L=[[3,9],[6,6],[8,4],[10,7],[12,9],[5,11],[11,11]];const n=ripe?L.length:3;for(let i=0;i<n;i++){const [tx,ty]=L[i];for(let y=ty;y<16;y++){const x=Math.round(tx+(8-tx)*(y-ty)/(16-ty));px(x,y,hsl(110,50,y%3?34:42));}px(tx-1,ty,hsl(110,55,44));px(tx+1,ty,hsl(110,55,40));px(tx,ty-1,hsl(110,55,48));}
  if(ripe&&c==="carrot")for(const x of [5,8,11]){px(x,14,hsl(28,85,52));px(x,15,hsl(28,85,46));px(x+1,15,hsl(28,85,40));}
  if(ripe&&c==="potato")for(const [x,y] of [[6,5],[9,3],[11,6]]){px(x,y,hsl(0,0,96));px(x+1,y,hsl(0,0,90));px(x,y+1,hsl(50,90,60));}};
tile("carrot_sprout",VEG(false));tile("carrot_plant",VEG(true,"carrot"));tile("potato_sprout",VEG(false));tile("potato_plant",VEG(true,"potato"));
tile("pocket_top",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(265,40,8):(Math.abs(x-7.5)+Math.abs(y-7.5)<3)?hsl(175,80,58-Math.abs(x-7.5)*6):J(265,40,14,6,r))));
tile("pocket_side",each((px,r,x,y)=>px(x,y,(y===6||y===7)?hsl(265,40,6):(x>=6&&x<=9&&y>=4&&y<=9)?hsl(175,80,(x===6||x===9||y===4||y===9)?40:62):(x===0||x===15||y===0||y===15)?hsl(265,40,8):r()<.06?hsl(270,60,40):J(265,40,14,6,r))));
tile("hammock",each((px,r,x,y)=>px(x,y,(x===0||x===15)?hsl(30,35,40):hsl([0,45,200][Math.floor(y/2)%3],[70,85,65][Math.floor(y/2)%3],(y%2?58:64)+(r()-.5)*4))));
tile("sandcastle_kit",px=>{const S=(x,y,l)=>px(x,y,hsl(46,55,l));for(let y=8;y<15;y++)for(let x=2;x<14;x++)S(x,y,(x+y)%5?72:64);for(const cx of [2,11])for(let y=4;y<8;y++)for(let x=cx;x<cx+3;x++)S(x,y,68);for(const cx of [2,4,11,13])S(cx,3,66);for(let y=10;y<15;y++)for(let x=7;x<9;x++)px(x,y,hsl(30,40,30));for(let y=0;y<4;y++)px(12,y,hsl(30,30,40));px(13,0,hsl(0,75,50));px(14,0,hsl(0,75,50));px(13,1,hsl(0,75,44));for(let x=0;x<16;x++)px(x,15,hsl(205,70,55));});
// 2026-12-10 v46 (Barbara: "keep adding your own ideas and more minecraft and push"): beetroots + soup, crying obsidian, mailbox, bubble gum, owls
tile("beetroot",px=>{for(let y=6;y<14;y++)for(let x=3;x<13;x++){const d=Math.hypot((x-8)/4.6,(y-9.6)/3.9);if(d<1)px(x,y,hsl(340,70,d<.45&&x<8&&y<9?44:x+y>19?22:32));}px(8,14,hsl(340,60,28));px(9,15,hsl(340,60,24));for(const [x,y,l] of [[6,4,40],[7,3,44],[8,5,36],[9,2,46],[10,3,40],[11,1,44],[5,2,42],[8,1,48]])px(x,y,hsl(120,55,l));for(let y=3;y<6;y++)px(8,y,hsl(340,60,40));});
const BEET=ripe=>(px,r)=>{VEG(ripe)(px,r);if(ripe)for(const x of [4,8,12]){px(x,14,hsl(340,70,34));px(x+1,14,hsl(340,70,30));px(x,15,hsl(340,70,26));px(x+1,15,hsl(340,70,22));}for(const [tx,ty] of [[6,6],[8,4],[10,7]])px(tx,ty+1,hsl(340,60,38));};
tile("beetroot_sprout",BEET(false));tile("beetroot_plant",BEET(true));
tile("beetroot_soup",px=>{for(let y=7;y<14;y++){const w=y<9?6:6-((y-9)>>1);for(let x=8-w;x<8+w;x++)px(x,y,y<9?hsl(345,70,y===7?46:38):hsl(28,40,x<8-w+2?44:34));}px(5,8,hsl(345,60,58));px(10,7,hsl(120,40,40));});
tile("crying_obsidian",each((px,r,x,y)=>{const s=((x*7+3)%11<2)&&((y+x)%5<3);px(x,y,s?hsl(285,90,52+(r()-.5)*14):r()<.12?hsl(270,50,30):J(265,40,9,8,r));}));
tile("crying_obsidian_lit",each((px,r,x,y)=>{const s=((x*7+3)%11<2)&&((y+x)%5<3),ring=Math.abs(Math.max(Math.abs(x-7.5),Math.abs(y-7.5))-5)<.6;px(x,y,ring?hsl(48,95,66):s?hsl(285,90,58):J(265,40,12,8,r));}));
tile("mailbox",each((px,r,x,y)=>{if(y>=9){if(x>=6&&x<=9)return px(x,y,hsl(30,40,x===6?28:36));return;}if(y===0||x===1||x===14)return px(x,y,hsl(215,60,26));if(x>=2&&x<=13)px(x,y,hsl(215,65,(y<3?50:42)+(r()-.5)*4));if(x===12&&y>=1&&y<=5)px(x,y,hsl(0,80,50));if(x===11&&y===1)px(x,y,hsl(0,80,50));if(y===4&&x>=4&&x<=8)px(x,y,hsl(215,40,22));}));
tile("mailbox_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(215,60,26):hsl(215,65,48+(r()-.5)*4))));
tile("bubble_gum",px=>{for(let y=3;y<13;y++)for(let x=3;x<13;x++){const d=Math.hypot(x-7.5,y-8);if(d<5)px(x,y,hsl(330,85,d<2&&x<8&&y<8?86:70-d*2));}for(let y=6;y<10;y++){px(1,y,hsl(330,70,58));px(14,y,hsl(330,70,58));}px(2,7,hsl(330,70,64));px(13,8,hsl(330,70,64));px(6,5,hsl(0,0,100));});
// 2026-12-11 v47: lucky block, building wand
tile("lucky_block",each((px,r,x,y)=>{const edge=x===0||y===0||x===15||y===15,in2=x===1||y===1||x===14||y===14;if(edge)return px(x,y,hsl(40,80,30));if(in2)return px(x,y,hsl(46,95,72));const Q=["..XXXX..",".XX..XX.","......XX",".....XX.","....XX..","....XX..","........","....XX.."];const qx=x-4,qy=y-4;if(qx>=0&&qx<8&&qy>=0&&qy<8&&Q[qy][qx]==="X")return px(x,y,qy<6&&qx+qy<5?hsl(0,0,100):hsl(40,30,95));px(x,y,hsl(46,92,52+(r()-.5)*8+((x+y)%5===0?4:0)));}));
tile("building_wand",px=>{for(let i=0;i<10;i++){px(3+i,12-i,hsl(28,45,30+(i&1)*6));px(4+i,12-i,hsl(28,45,24));}for(const [x,y] of [[12,2],[13,3],[11,1],[14,2],[12,4],[13,1]])px(x,y,hsl(275,85,70));px(13,2,hsl(275,90,88));px(10,2,hsl(50,95,75));px(14,5,hsl(50,95,75));});
// 2026-12-12 v48: elemental blasters + cores, Rex tooth
const BLASTP=(c1,c2,c3)=>px=>{for(let x=2;x<14;x++)for(let y=5;y<9;y++)px(x,y,hsl(220,8,y===5?46:y===8?22:34));for(let x=11;x<15;x++)for(let y=4;y<10;y++)px(x,y,hsl(c1,c2,y===4?c3+18:c3-(y-4)*3));px(15,6,hsl(c1,90,88));px(15,7,hsl(c1,90,80));
  for(let y=9;y<14;y++)for(let x=3;x<6;x++)px(x+(y-9>>1),y,hsl(28,40,x===3?22:30));for(let x=6;x<10;x++)px(x,6,hsl(c1,c2,c3+10));px(7,7,hsl(c1,c2,c3));px(8,9,hsl(220,8,28));px(9,10,hsl(220,8,28));};
tile("fire_blaster",BLASTP(18,95,52));tile("frost_blaster",BLASTP(195,85,66));tile("storm_blaster",BLASTP(52,95,58));tile("tide_blaster",BLASTP(212,85,52));
const COREP=(h,s2,l)=>px=>{for(let y=2;y<14;y++)for(let x=2;x<14;x++){const d=Math.abs(x-7.5)+Math.abs(y-7.5);if(d<6.5)px(x,y,hsl(h,s2,d<2?l+30:d<4?l+10:l-(d-4)*6));}px(6,5,hsl(h,40,96));px(5,6,hsl(h,40,90));};
tile("fire_core",COREP(18,95,50));tile("frost_core",COREP(195,85,62));tile("storm_core",COREP(52,95,55));tile("tide_core",COREP(212,85,50));
tile("sunsteel_blade",px=>{for(let i=0;i<10;i++){px(4+i,11-i,hsl(45,90,80));px(5+i,11-i,hsl(40,95,60));px(4+i,10-i,hsl(48,60,94));}px(14,1,hsl(48,60,96));for(const [x,y] of [[2,11],[3,12],[4,13],[5,12],[3,10],[6,13]])px(x,y,hsl(25,85,50));for(let i=0;i<3;i++)px(1+i,14-i,hsl(20,40,28));px(1,15,hsl(45,90,60));});
tile("demon_horn",px=>{const pts=[[4,13],[5,12],[5,11],[6,10],[6,9],[7,8],[8,7],[9,6],[10,5],[11,4],[12,3],[12,2]];pts.forEach(([x,y],i)=>{const w=Math.max(1,3-Math.floor(i/4));for(let k=0;k<w;k++)px(x+k,y,i>8?hsl(280,60,45):hsl(40,30,88-i*2-k*6));});});
tile("hunters_charm",px=>{for(let x=3;x<13;x++)px(x,2+(Math.abs(x-7.5)>>1),hsl(20,40,30));for(let y=6;y<15;y++)for(let x=3;x<13;x++){const d=Math.hypot(x-7.5,y-10);if(d<4.6)px(x,y,d<1.8?hsl(48,95,70):d<3.4?hsl(280,50,32):hsl(42,80,50));}});
tile("sun_lantern",px=>{for(let x=6;x<10;x++)px(x,1,hsl(30,20,25));px(7,0,hsl(30,20,25));px(8,0,hsl(30,20,25));for(let y=2;y<14;y++)for(let x=4;x<12;x++){const edge=x===4||x===11||y===2||y===13;px(x,y,edge?hsl(30,25,22):hsl(48,95,y>5&&y<11&&x>5&&x<10?85:62));}for(let x=5;x<11;x++)px(x,14,hsl(30,25,22));});
tile("rex_tooth",px=>{for(let y=2;y<14;y++){const w=Math.max(1,Math.round((14-y)/2.6));for(let x=8-w;x<8+w;x++)px(x+((y<6)?(6-y)>>1:0),y,hsl(45,30,y>11?62:92-(x-8+w)*3));}});
// 2026-12-12 (Barbara: "add real life technology now"): phone, car, elevator, TV, LED light
tile("phone",px=>{for(let y=1;y<15;y++)for(let x=4;x<12;x++)px(x,y,(x===4||x===11||y===1||y===14)?hsl(220,10,18):y===13?hsl(220,10,25):hsl(200+(y*7)%40,70,40+((x+y)%3)*6));px(7,13,hsl(0,0,70));px(8,13,hsl(0,0,70));for(const [x,y,c] of [[6,4,[0,80,60]],[9,4,[120,60,50]],[6,7,[45,90,60]],[9,7,[280,60,60]],[6,10,[200,80,60]],[9,10,[20,90,55]]])px(x,y,hsl(...c));});
tile("car",px=>{for(let x=1;x<15;x++)for(let y=7;y<11;y++)px(x,y,y===7?hsl(0,75,62):hsl(0,75,48));for(let x=4;x<11;x++)for(let y=4;y<7;y++)px(x,y,(x===4||x===10)?hsl(0,75,48):hsl(195,70,78));for(const cx of [4,11])for(let dx=-1;dx<=1;dx++)for(let dy=0;dy<3;dy++)px(cx+dx,10+dy,dx===0&&dy===1?hsl(0,0,60):hsl(0,0,12));px(14,8,hsl(50,100,70));px(1,8,hsl(0,90,40));});
tile("elevator_top",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(210,8,40):(Math.abs(x-7.5)+Math.abs(y-7.5)<4)?hsl(50,90,55):hsl(210,8,70+((x*3+y)%4)))));
tile("elevator_side",each((px,r,x,y)=>px(x,y,(x===0||x===15||y===0||y===15)?hsl(210,8,40):x===7||x===8?hsl(210,8,50):hsl(210,8,72-((y%5===0)?8:0)))));
tile("tv_top",each((px,r,x,y)=>px(x,y,J(0,0,14,3,r))));
tile("tv_screen",each((px,r,x,y)=>px(x,y,(x<1||x>14||y<1||y>12)?hsl(0,0,10):y>13?hsl(0,0,18):[hsl(0,0,90),hsl(55,90,60),hsl(185,80,55),hsl(120,70,50),hsl(300,70,60),hsl(0,80,55),hsl(230,80,55)][Math.floor((x-1)/2)%7])));
tile("led_light",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(0,0,75):hsl(200,40,97-((x+y)%4)))));
// 2026-12-12 (Barbara: "add a building generator … chests, furnaces, armor stands, crafting tables and an electrical fence")
// 2026-12-12 (Barbara: "add a storage ring … right click then added 100 more slots for storage")
// 2026-12-12 (Barbara: "add netherite things" → our own Embersteel): Embersteel block
tile("ember_block",each((px,r,x,y)=>px(x,y,(x===0||y===0||x===15||y===15)?hsl(345,25,16):((x+y*3)%11===0)?hsl(25,90,52):J(345,22,26,5,r))));
tile("storage_ring",px=>{for(let a=0;a<64;a++){const t=a/64*6.283,x=Math.round(8+Math.cos(t)*4.6),y=Math.round(9+Math.sin(t)*4.6);px(x,y,hsl(45,90,a<32?62:48));px(x+(x<8?1:-1)*0,y,hsl(45,90,55));}for(let y=1;y<5;y++)for(let x=6;x<11;x++)if(Math.abs(x-8)+Math.abs(y-3)<3)px(x,y,hsl(280,80,(x+y)%2?72:58));});
tile("build_gen",px=>{for(let y=2;y<14;y++)for(let x=1;x<15;x++)px(x,y,(x===1||x===14||y===2||y===13)?hsl(215,60,30):((x+y)%4===0?hsl(215,60,52):hsl(215,65,45)));for(let x=4;x<12;x++)for(let y=7;y<12;y++)if(x===4||x===11||y===7||y===11||(y===9&&x>5&&x<10))px(x,y,hsl(0,0,96));for(let i=0;i<5;i++){px(4+i,7-i,hsl(0,0,96));px(11-i,7-i,hsl(0,0,96));}px(8,10,hsl(50,95,60));px(7,10,hsl(50,95,60));});
tile("elec_fence",each((px,r,x,y)=>{if(x===7||x===8)return px(x,y,hsl(210,8,y%5===0?40:58));if(y===3||y===8||y===13)return px(x,y,(x+y)%4===0?hsl(52,100,62):hsl(40,10,30));}));
// 2026-12-13 lasers and the town bank
// 2026-12-13 bigger towns: asphalt, road paint, bench, trash can, fuel pump, stop sign, traffic light
tile("lava_raft",each((px,r,x,y)=>px(x,y,(y===3||y===12)?hsl(40,35,70):(x%5===0)?hsl(28,45,26):J(30,50,44,7,r))));   // 2026-12-13 Floor is Lava
tile("asphalt",each((px,r,x,y)=>px(x,y,J(220,6,22,7,r))));
tile("road_paint",each((px,r,x,y)=>px(x,y,J(50,10,92,5,r))));
tile("bench_wood",each((px,r,x,y)=>px(x,y,y%4===0?hsl(28,45,30):J(30,50,48,6,r))));
tile("trash_can",each((px,r,x,y)=>px(x,y,y<2?hsl(150,30,22):(x%4===0?hsl(150,35,24):J(150,35,32,5,r)))));
tile("fuel_pump",each((px,r,x,y)=>{const scr=x>=4&&x<=11&&y>=3&&y<=6,lab=x>=4&&x<=11&&y>=9&&y<=10;px(x,y,scr?hsl(120,70,45):lab?hsl(0,0,96):(x===0||x===15||y===0||y===15)?hsl(0,60,30):J(0,75,46,6,r));}));
tile("stop_sign",px=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const dx=Math.abs(x-7.5),dy=Math.abs(y-7.5);if(dx+dy>10.5)continue;const edge=dx+dy>9.5||dx>7||dy>7;px(x,y,edge?hsl(0,0,96):(y>=6&&y<=9&&x>=2&&x<=13&&(x%3))?hsl(0,0,96):hsl(0,80,45));}});
tile("traffic_light",each((px,r,x,y)=>{const c=(cy,h,l)=>Math.hypot(x-7.5,y-cy)<2.3?hsl(h,100,l):null;px(x,y,c(3,0,55)||c(8,48,55)||c(13,120,45)||((x===0||x===15)?hsl(0,0,8):J(0,0,14,4,r)));}));
tile("laser_gun",px=>{for(let x=2;x<14;x++)for(let y=6;y<9;y++)px(x,y,y===6?hsl(210,10,70):hsl(210,12,45));for(let x=13;x<16;x++)px(x,7,hsl(0,100,60));px(15,6,hsl(0,100,80));px(15,8,hsl(0,100,80));for(let y=9;y<14;y++)for(let x=3;x<6;x++)px(x,y,hsl(25,30,28));for(let x=6;x<12;x++)px(x,5,hsl(0,90,55));px(8,9,hsl(210,10,35));px(8,10,hsl(210,10,35));});
tile("laser_emitter",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2.2?hsl(0,100,70+(d<1?20:0)):d<3.6?hsl(0,60,22):(x===0||y===0||x===15||y===15)?hsl(220,10,18):J(220,10,32,6,r));}));
tile("turret_top",each((px,r,x,y)=>{const d=Math.hypot(x-7.5,y-7.5);px(x,y,d<2?hsl(0,100,65):d<5?hsl(210,12,55+((x+y)%2)*6):(x===0||y===0||x===15||y===15)?hsl(210,10,20):J(210,10,38,6,r));}));
tile("turret_side",each((px,r,x,y)=>{px(x,y,y<3?hsl(210,12,55):(x===0||x===15||y===15)?hsl(210,10,20):(y===8&&x>3&&x<12)?hsl(0,100,60):J(210,10,36,6,r));}));
tile("turret_bottom",fill(210,10,28,6));
tile("lshow_top",each((px,r,x,y)=>{const a=Math.atan2(y-7.5,x-7.5),d=Math.hypot(x-7.5,y-7.5);px(x,y,d<6.5?hsl(Math.floor((a+3.15)/6.3*6)*60,100,d<2?85:60):hsl(260,20,15));}));
tile("lshow_side",each((px,r,x,y)=>{px(x,y,(x===0||x===15||y===0||y===15)?hsl(260,20,12):(y===7||y===8)&&x%3!==0?hsl((x*40)%360,100,60):J(260,20,22,6,r));}));
tile("cam_top",fill(220,8,30,6));
tile("cam_side",each((px,r,x,y)=>{px(x,y,(x===0||y===0||x===15||y===15)?hsl(220,8,18):J(220,6,78,5,r));const d=Math.hypot(x-7.5,y-8);if(d<4)px(x,y,d<1.6?hsl(200,60,70):d<2.6?hsl(220,30,12):hsl(220,10,30));if(x===12&&y===3)px(x,y,hsl(0,100,55));}));
tile("bank_top",each((px,r,x,y)=>{px(x,y,(x===0||y===0||x===15||y===15)?hsl(45,30,40):J(40,12,82,5,r));if(Math.hypot(x-7.5,y-7.5)<3.2)px(x,y,hsl(48,95,Math.hypot(x-7.5,y-7.5)<2?62:48));}));
tile("bank_side",each((px,r,x,y)=>{px(x,y,y<2?hsl(45,30,45):(x>2&&x<13&&y>3&&y<10)?((x===3||x===12||y===4||y===9)?hsl(45,60,40):hsl(200,40,70+((x+y)%5===0?12:0))):J(30,20,58,6,r));if(y>11&&y<14&&x>5&&x<10)px(x,y,hsl(140,60,45));}));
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
// 2026-12-01 farming, building shapes, lava, buckets, bow and arrows, TNT (added at the end: the old numbers never change)
// shape: slab / stairs (face = the high side) / door (edge = the side the panel is on) / ladder / pane / fence. hide: a turned copy you never hold.
BL.push({n:"Seeds",tex:"seeds",item:true},{n:"Young wheat",tex:"crop0",hard:0,plant:true,hide:true,drop:"Seeds"},{n:"Growing wheat",tex:"crop1",hard:0,plant:true,hide:true,drop:"Seeds"},{n:"Tall wheat",tex:"crop2",hard:0,plant:true,hide:true,drop:"Seeds"});
["Wooden","Stone","Iron","Diamond"].forEach((w,tr)=>BL.push({n:`${w} hoe`,tex:`hoe_${tr}`,item:true,tool:"hoe",tier:tr+1}));
BL.push({n:"Bone meal",tex:"bone_meal",item:true},{n:"Feather",tex:"feather",item:true},{n:"Flint",tex:"flint",item:true},{n:"Flint and steel",tex:"flint_steel",item:true,tool:"fire",tier:1},
 {n:"Gunpowder",tex:"gunpowder",item:true},{n:"TNT",tex:["tnt_top","tnt_side","tnt_bottom"],hard:.1},{n:"Lava",tex:"lava",water:true,lava:true,glow:true},
 {n:"Bucket",tex:"bucket",item:true,stack:16},{n:"Water bucket",tex:"water_bucket",item:true,stack:1},{n:"Lava bucket",tex:"lava_bucket",item:true,stack:1},
 {n:"Bow",tex:"bow",item:true,bow:true,stack:1},{n:"Arrow",tex:"arrow",item:true});
[["Oak","oak_planks",1],["Cobblestone","cobble",1.8],["Stone","stone",1.8],["Stone brick","stone_bricks",1.8],["Sandstone",["sandstone_top","sandstone_side","sandstone_top"],1]].forEach(([w,t,h])=>BL.push({n:`${w} slab`,tex:t,hard:h,see:true,shape:"slab"}));
[["Oak","oak_planks",1],["Cobblestone","cobble",1.8],["Stone brick","stone_bricks",1.8]].forEach(([w,t,h])=>[0,1,2,3].forEach(f=>BL.push({n:`${w} stairs${f?" "+f:""}`,tex:t,hard:h,see:true,shape:"stairs",face:f,hide:f>0,drop:`${w} stairs`})));
BL.push({n:"Oak door",tex:"door_item",item:true,stack:16});
[0,1].forEach(top=>[0,1,2,3].forEach(e=>[0,1].forEach(o=>BL.push({n:`Oak door ${top}${e}${o}`,tex:top?"door_top":"door_bottom",hard:1,see:true,shape:"door",edge:e,top:!!top,open:!!o,hide:true,drop:"Oak door"}))));
[0,1,2,3].forEach(e=>BL.push({n:`Ladder${e?" "+e:""}`,tex:"ladder",hard:.4,see:true,shape:"ladder",edge:e,hide:e>0,drop:"Ladder"}));
[0,1].forEach(a=>BL.push({n:`Glass pane${a?" 1":""}`,tex:"glass",hard:.3,see:true,shape:"pane",axis:a,hide:a>0,drop:"Glass pane"}));
BL.push({n:"Oak fence",tex:"oak_planks",hard:1,see:true,shape:"fence"});
// 2026-12-01 v6: new lands, caves, copper, amethyst, trading, wolves and more things to make
BL.push({n:"Jungle log",tex:["jungle_top","jungle_log","jungle_top"],hard:1.4},{n:"Jungle leaves",tex:"jungle_leaves",hard:.25,see:true,leaf:true},{n:"Jungle planks",tex:"jungle_planks",hard:1},
 {n:"Acacia log",tex:["acacia_top","acacia_log","acacia_top"],hard:1.4},{n:"Acacia leaves",tex:"acacia_leaves",hard:.25,see:true,leaf:true},{n:"Acacia planks",tex:"acacia_planks",hard:1},
 {n:"Cherry log",tex:["cherry_top","cherry_log","cherry_top"],hard:1.4},{n:"Cherry leaves",tex:"cherry_leaves",hard:.25,see:true,leaf:true},{n:"Cherry planks",tex:"cherry_planks",hard:1},
 {n:"Dry grass",tex:["drygrass_top","drygrass_side","dirt"],hard:.6,drop:"Dirt"},{n:"Mud",tex:"mud",hard:.5},{n:"Red sand",tex:"red_sand",hard:.5},{n:"Red sandstone",tex:["red_sandstone_top","red_sandstone_side","red_sandstone_top"],hard:1},
 {n:"Orange terracotta",tex:"tc_orange",hard:1.4},{n:"Yellow terracotta",tex:"tc_yellow",hard:1.4},{n:"White terracotta",tex:"tc_white",hard:1.4},{n:"Brown terracotta",tex:"tc_brown",hard:1.4},
 {n:"Bamboo",tex:"bamboo",hard:.2,plant:true},{n:"Sugar cane",tex:"sugar_cane",hard:0,plant:true},{n:"Dripstone",tex:"dripstone",hard:1.5},{n:"Pointed dripstone",tex:"pointed_dripstone",hard:.5,plant:true},
 {n:"Amethyst block",tex:"amethyst",hard:1.5},{n:"Amethyst cluster",tex:"amethyst_cluster",hard:1.5,plant:true,glow:true,drop:"Amethyst shard",dropN:2},{n:"Calcite",tex:"calcite",hard:.8},
 {n:"Copper ore",tex:"copper_ore",hard:2.4},{n:"Copper block",tex:"copper_block",hard:3},{n:"Lantern",tex:"lantern",hard:.5,see:true,shape:"lantern",glow:true,light:true},
 {n:"Red glass",tex:"glass_red",hard:.3,see:true},{n:"Blue glass",tex:"glass_blue",hard:.3,see:true},{n:"Yellow glass",tex:"glass_yellow",hard:.3,see:true},{n:"Green glass",tex:"glass_green",hard:.3,see:true},
 {n:"Moss",tex:"moss",hard:.3},
 {n:"Emerald",tex:"emerald",item:true},{n:"Raw rabbit",tex:"raw_rabbit",item:true,food:3},{n:"Cooked rabbit",tex:"cooked_rabbit",item:true,food:5},{n:"Raw fish",tex:"raw_fish",item:true,food:2},{n:"Cooked fish",tex:"cooked_fish",item:true,food:5},
 {n:"Milk bucket",tex:"milk_bucket",item:true,stack:1,food:2},{n:"Egg",tex:"egg",item:true,stack:16},{n:"Sugar",tex:"sugar",item:true},{n:"Cake",tex:"cake",item:true,food:14,stack:1},{n:"Pumpkin pie",tex:"pumpkin_pie",item:true,food:8},
 {n:"Paper",tex:"paper",item:true},{n:"Book",tex:"book",item:true},{n:"Copper ingot",tex:"copper_ingot",item:true},{n:"Amethyst shard",tex:"amethyst_shard",item:true},
 {n:"Spyglass",tex:"spyglass",item:true,stack:1},{n:"Compass",tex:"compass",item:true,stack:1},{n:"Clock",tex:"clock",item:true,stack:1});
BL.push({n:"Saddle",tex:"saddle",item:true,stack:1},{n:"Boat",tex:"boat",item:true,stack:1},{n:"Fishing rod",tex:"fishing_rod",item:true,tool:"rod",tier:1});
BL.push({n:"Netherrack",tex:"netherrack",hard:.5},{n:"Soul sand",tex:"soul_sand",hard:.6},{n:"Glowstone",tex:"glowstone",hard:.4,glow:true,light:true},{n:"Quartz ore",tex:"quartz_ore",hard:1.6,drop:"Quartz"},
 {n:"Quartz",tex:"quartz",item:true},{n:"Quartz block",tex:"quartz_block",hard:1.2},{n:"Nether bricks",tex:"nether_bricks",hard:2},{n:"Magma block",tex:"magma",hard:.6,glow:true},
 {n:"Crimson stem",tex:["crimson_top","crimson_stem","crimson_top"],hard:1.2},{n:"Crimson wart",tex:"crimson_wart",hard:.6},{n:"Portal",tex:"portal",hard:0,see:true,glow:true,portal:true,drop:null,hide:true},
 {n:"Rail",tex:"rail",hard:.5,see:true,shape:"rail"},{n:"Gold rail",tex:"powered_rail",hard:.5,see:true,shape:"rail",boost:true},{n:"Minecart",tex:"minecart",item:true,stack:1},
 {n:"Jukebox",tex:["jukebox_top","jukebox_side","oak_planks"],hard:1.5},{n:"Music disc",tex:"music_disc",item:true,stack:1});
BL.push({n:"Ink sac",tex:"ink_sac",item:true},{n:"Slimeball",tex:"slimeball",item:true},{n:"Slime block",tex:"slime_block",hard:.1},{n:"Shadow pearl",tex:"shadow_pearl",item:true,stack:16},
 {n:"Snowball",tex:"snowball",item:true,stack:16},{n:"Beehive",tex:["beehive_top","beehive_front","beehive_top"],hard:.6,front:"beehive_side"},{n:"Honey bottle",tex:"honey_bottle",item:true,food:6,stack:16});
BL.push({n:"Lapis",tex:"lapis",item:true},{n:"Enchanting table",tex:["enchant_top","enchant_side","enchant_side"],hard:3,glow:true,light:true},
 {n:"Glass bottle",tex:"glass_bottle",item:true,stack:16},{n:"Water bottle",tex:"water_bottle",item:true,stack:1,potion:"water"},{n:"Awkward potion",tex:"awkward_potion",item:true,stack:1,potion:"awkward"},
 ...POTS.map(([k,n])=>({n,tex:"pot_"+k,item:true,stack:1,potion:k})),
 {n:"Brewing stand",tex:["brewing_base","brewing_stand","brewing_base"],hard:.8,plant:true,glow:true},{n:"Shield",tex:"shield",item:true,stack:1,tool:"shield",tier:1,dur:336},
 {n:"Sign",tex:"sign",hard:.5,see:true,shape:"sign"},{n:"Lightning rod",tex:"lightning_rod",hard:1.5,see:true,shape:"rod"});
BL.find(b=>b.n==="Lapis ore").drop="Lapis";BL.find(b=>b.n==="Lapis ore").dropN=4;
BL.push({n:"Star stone",tex:"star_stone",hard:3},{n:"Star bricks",tex:"star_bricks",hard:3},{n:"Star crystal",tex:"star_crystal",hard:.3,see:true,glow:true,light:true,drop:null},
 {n:"Sky portal",tex:"sky_portal",hard:Infinity,see:true,glow:true,portal:true,drop:null,hide:true},{n:"Star eye",tex:"star_eye",item:true,stack:16},
 {n:"Glider",tex:"glider",item:true,armor:{slot:1,tier:0,pts:0}},{n:"Wyrm egg",tex:"wyrm_egg",hard:2,glow:true},{n:"Firework rocket",tex:"firework",item:true},
 {n:"Campfire",tex:["campfire_top","campfire_log","campfire_log"],hard:1,see:true,shape:"campfire",glow:true,light:true});
BL.push({n:"Redstone ore",tex:"redstone_ore",hard:2.6,drop:"Redstone dust",dropN:4},{n:"Redstone dust",tex:"redstone_dust",item:true},
 {n:"Redstone wire",tex:"wire_off",hard:0,see:true,shape:"wire",rs:true,hide:true,drop:"Redstone dust"},{n:"Redstone block",tex:"redstone_block",hard:2,rs:true,src:true},
 {n:"Redstone torch",tex:"rtorch",hard:0,plant:true,glow:true,light:true,rs:true,src:true},
 {n:"Lever",tex:"lever",hard:.4,see:true,shape:"lever",rs:true},{n:"Lever on",tex:"lever",hard:.4,see:true,shape:"lever",on:true,rs:true,src:true,hide:true,drop:"Lever"},
 {n:"Stone button",tex:"button",hard:.4,see:true,shape:"button",rs:true},{n:"Stone button pressed",tex:"button",hard:.4,see:true,shape:"button",on:true,rs:true,src:true,hide:true,drop:"Stone button"},
 {n:"Pressure plate",tex:"plate",hard:.4,see:true,shape:"plate",rs:true},{n:"Pressure plate pressed",tex:"plate",hard:.4,see:true,shape:"plate",on:true,rs:true,src:true,hide:true,drop:"Pressure plate"},
 {n:"Redstone lamp",tex:"lamp_off",hard:.4,rs:true},{n:"Redstone lamp lit",tex:"lamp_on",hard:.4,rs:true,glow:true,light:true,hide:true,drop:"Redstone lamp"},
 {n:"Piston",tex:["piston_top","piston_side","piston_bottom"],hard:1,rs:true,piston:1},{n:"Sticky piston",tex:["sticky_top","piston_side","piston_bottom"],hard:1,rs:true,piston:2},
 {n:"Piston head",tex:"piston_top",hard:1,see:true,shape:"head",hide:true,drop:null},{n:"Note block",tex:"note_block",hard:.8,rs:true});
BL.forEach(b=>{if(b.shape==="door"||b.n==="TNT")b.rs=true;});
BL.push({n:"Map",tex:"map_item",item:true,stack:1},{n:"Treasure map",tex:"treasure_map",item:true,stack:1},
 ...["White","Red","Blue","Yellow","Green","Black","Purple","Orange","Pink"].map(c=>({n:`${c} carpet`,tex:"wool_"+c.toLowerCase(),hard:.1,see:true,shape:"carpet"})),
 {n:"Fence gate",tex:"oak_planks",hard:1,see:true,shape:"gate",rs:true},{n:"Fence gate open",tex:"oak_planks",hard:1,see:true,shape:"gate",open:true,rs:true,hide:true,drop:"Fence gate"},
 {n:"Trapdoor",tex:"trapdoor",hard:1,see:true,shape:"trap",rs:true},{n:"Trapdoor open",tex:"trapdoor",hard:1,see:true,shape:"trap",open:true,rs:true,hide:true,drop:"Trapdoor"},
 {n:"Iron bars",tex:"iron_bars",hard:2,see:true,shape:"bars"},{n:"Smooth stone",tex:"smooth_stone",hard:1.8},{n:"Polished granite",tex:"pol_granite",hard:1.8},{n:"Polished diorite",tex:"pol_diorite",hard:1.8},{n:"Polished andesite",tex:"pol_andesite",hard:1.8},
 {n:"Trident",tex:"trident",item:true,tool:"trident",tier:1,dur:250},{n:"Cobweb",tex:"cobweb",hard:3,plant:true,drop:"String"});
BL.push({n:"Monster cage",tex:"cage",hard:5,see:true,drop:null},{n:"Crossbow",tex:"crossbow",item:true,tool:"crossbow",tier:1,dur:465,stack:1},
 {n:"Anvil",tex:["anvil_top","anvil_side","anvil_side"],hard:5,see:true,shape:"anvil"},{n:"Brush",tex:"brush",item:true,tool:"brush",tier:1,dur:64},
 {n:"Suspicious sand",tex:"sus_sand",hard:.5,drop:null},{n:"Pottery sherd",tex:"sherd",item:true},{n:"Decorated pot",tex:["pot_top","pot_side","pot_top"],hard:.3,see:true,shape:"pot"},
 {n:"Repeater",tex:["repeater","smooth_stone","smooth_stone"],hard:0,see:true,shape:"rep",rs:true},{n:"Repeater on",tex:["repeater","smooth_stone","smooth_stone"],hard:0,see:true,shape:"rep",rs:true,src:true,on:true,hide:true,drop:"Repeater"},
 {n:"Enchanted book",tex:"ench_book",item:true,stack:1});
BL.push({n:"Ember debris",tex:"ember_debris",hard:8},{n:"Ember scrap",tex:"ember_scrap",item:true},{n:"Embersteel ingot",tex:"ember_ingot",item:true},{n:"Smithing table",tex:["smith_top","smith_side","oak_planks"],hard:1.5},
 ...[["pickaxe","pick"],["axe","axe"],["shovel","shovel"],["sword","sword"],["hoe","hoe"]].map(([nm,k])=>({n:`Embersteel ${nm}`,tex:`${k}_4`,item:true,tool:k,tier:5})),
 ...["helmet","chestplate","leggings","boots"].map((pc,slot)=>({n:`Embersteel ${pc}`,tex:`${pc}_3`,item:true,armor:{slot,tier:4,pts:[4,8,7,3][slot]}})),
 {n:"Dispenser",tex:["disp_front","disp_side","disp_side"],hard:2,rs:true,faced:true},{n:"Snow block",tex:"snow_block",hard:.4,drop:"Snowball",dropN:4});
BL.push({n:"Hush moss",tex:"hush_moss",hard:.4},{n:"Hush sensor",tex:["hush_sensor","hush_moss","hush_moss"],hard:.6,see:true,shape:"sensor",glow:true},{n:"Echo shard",tex:"echo_shard",item:true},{n:"Recovery compass",tex:"recovery_compass",item:true,stack:1},
 {n:"Glow berry vine",tex:"glow_vine",hard:0,plant:true,glow:true,light:true,drop:"Glow berries"},{n:"Glow berries",tex:"glow_berries",item:true,food:2},{n:"Newt bucket",tex:"newt_bucket",item:true,stack:1},
 {n:"Hopper",tex:["hopper_top","hopper_side","hopper_side"],hard:2,see:true,shape:"hopper"},{n:"Beacon",tex:"beacon",hard:3,see:true,glow:true,light:true});
BL.push({n:"Shears",tex:"shears",item:true,tool:"shears",tier:1,dur:238},{n:"Honeycomb",tex:"honeycomb",item:true},
 {n:"Exposed copper",tex:"copper_exposed",hard:3},{n:"Weathered copper",tex:"copper_weathered",hard:3},{n:"Oxidized copper",tex:"copper_oxidized",hard:3},
 {n:"Gloom membrane",tex:"gloom_membrane",item:true},{n:"Potion of Slow Falling",tex:"pot_slowfall",item:true,stack:1,potion:"slowfall"},{n:"Life charm",tex:"life_charm",item:true,stack:1},
 {n:"Observer",tex:["observer_front","observer_side","observer_side"],hard:2,rs:true,faced:true},{n:"Observer on",tex:["observer_front","observer_side","observer_side"],hard:2,rs:true,faced:true,hide:true,drop:"Observer"},
 {n:"Composter",tex:["composter_top","composter_side","composter_side"],hard:.6},{n:"Composter ready",tex:["composter_ready","composter_side","composter_side"],hard:.6,hide:true,drop:"Composter"},
 {n:"Cauldron",tex:["cauldron","cauldron","cauldron"],hard:2,see:true,shape:"cauldron"},{n:"Water cauldron",tex:["cauldron","cauldron","cauldron"],hard:2,see:true,shape:"cauldron",full:true,hide:true,drop:"Cauldron"},
 {n:"Scaffolding",tex:["scaffold_top","scaffold_side","scaffold_top"],hard:0,see:true,shape:"scaffold"},
 {n:"Grindstone",tex:["grind_top","grind_side","grind_side"],hard:2,see:true,shape:"grind"},{n:"Stonecutter",tex:["cutter_top","cutter_side","cutter_side"],hard:1.5,see:true,shape:"cutter"});
BL.push({n:"Barrel",tex:["barrel_top","barrel_side","barrel_top"],hard:1.2},{n:"Smoker",tex:["smoker_top","smoker_front","smoker_top"],hard:2,front:"smoker_side"},{n:"Blast furnace",tex:["blast_top","blast_front","blast_top"],hard:2.5,front:"blast_side"},
 {n:"Bell",tex:["bell","bell","bell"],hard:2,see:true,shape:"bell"},{n:"Star chest",tex:["star_chest_top","star_chest_side","star_chest_top"],hard:8,glow:true},
 {n:"Wind cage",tex:"wind_cage",hard:5,see:true,drop:null},{n:"Vault",tex:["vault_top","vault_side","vault_top"],hard:40,drop:null},{n:"Vault open",tex:["vault_top","vault_open","vault_top"],hard:40,drop:null,hide:true},
 {n:"Vault key",tex:"vault_key",item:true,stack:16},{n:"Gust rod",tex:"gust_rod",item:true},{n:"Wind charge",tex:"wind_charge",item:true},{n:"Heavy core",tex:"heavy_core",item:true,stack:1},
 {n:"Smasher",tex:"smasher",item:true,tool:"smasher",tier:1,dur:500,stack:1},{n:"Shell scute",tex:"shell_scute",item:true},{n:"Wolf armour",tex:"wolf_armor",item:true,stack:1},
 {n:"Copper bricks",tex:"copper_bricks",hard:3},{n:"Ashstone bricks",tex:"ashstone_bricks",hard:2});
BL.push({n:"Seastone",tex:"seastone",hard:2},{n:"Seastone bricks",tex:"sea_bricks",hard:2},{n:"Sea lamp",tex:"sea_lamp",hard:.4,glow:true,light:true},
 {n:"Sponge",tex:"sponge",hard:.6},{n:"Wet sponge",tex:"wet_sponge",hard:.6},{n:"Sea shard",tex:"sea_shard",item:true},{n:"Sea crystals",tex:"sea_crystal",item:true},
 {n:"Lead",tex:"lead",item:true},{n:"Name tag",tex:"name_tag",item:true},{n:"Bowl",tex:"bowl",item:true},{n:"Mushroom stew",tex:"mushroom_stew",item:true,food:6,stack:1},
 {n:"Resin clump",tex:"resin_clump",item:true},{n:"Resin bricks",tex:"resin_bricks",hard:1.5});
BL.push({n:"Shell box",tex:["shell_box_top","shell_box_side","shell_box_top"],hard:2,drop:null,stack:1},{n:"Armour stand",tex:"oak_planks",hard:.8,see:true,shape:"stand"},{n:"Item frame",tex:"item_frame",hard:.3,see:true,shape:"frame"},
 {n:"Copper bulb",tex:"copper_bulb",hard:3,rs:true},{n:"Copper bulb lit",tex:"copper_bulb_lit",hard:3,rs:true,glow:true,light:true,hide:true,drop:"Copper bulb"},{n:"Honey block",tex:"honey_block",hard:.1},
 {n:"Snuffler egg",tex:"snuffler_egg",hard:.5,see:true,shape:"lantern"},{n:"Torchbloom seed",tex:"torch_seed",item:true},{n:"Torchbloom sprout",tex:"torch_sprout",hard:0,plant:true,hide:true,drop:"Torchbloom seed"},
 {n:"Torchbloom",tex:"torchbloom",hard:0,plant:true,glow:true,light:true},{n:"Jar pod",tex:"jar_pod",item:true},{n:"Jar sprout",tex:"jar_sprout",hard:0,plant:true,hide:true,drop:"Jar pod"},{n:"Jar plant",tex:"jar_plant",hard:0,plant:true});
BL.push({n:"Carved pumpkin",tex:["pumpkin_top","carved_pumpkin","pumpkin_top"],hard:.9,front:"pumpkin_side",armor:{slot:0,tier:9,pts:0}},{n:"Pumpkin lantern",tex:["pumpkin_top","jack_lantern","pumpkin_top"],hard:.9,front:"pumpkin_side",glow:true,light:true},
 {n:"Skyfruit bush",tex:"skyfruit_bush",hard:.3,plant:true,drop:"Skyfruit",dropN:2},{n:"Skyfruit",tex:"skyfruit",item:true,food:4},{n:"Popped skyfruit",tex:"popped_skyfruit",item:true},{n:"Sky bricks",tex:"sky_bricks",hard:2},
 {n:"Starshell husk",tex:"starshell_husk",item:true});
BL.push({n:"Candle",tex:["candle_wax","candle_icon","candle_wax"],hard:.1,see:true,shape:"candle"},{n:"Candle lit",tex:["candle_wax","candle_icon","candle_wax"],hard:.1,see:true,shape:"candle",glow:true,light:true,hide:true,drop:"Candle"},
 ...[["Red","red"],["Blue","blue"],["Yellow","yellow"],["Green","green"],["Hero","hero"]].map(([n,t])=>({n:n+" banner",tex:["oak_planks","banner_"+t,"oak_planks"],hard:.5,see:true,shape:"banner",stack:16})),
 {n:"Bog lamp",tex:"bog_lamp",hard:.3,glow:true,light:true},{n:"Wailer tear",tex:"wailer_tear",item:true},{n:"Ram horn",tex:"ram_horn",item:true,stack:1});
BL.push({n:"Grappling hook",tex:"grapple",item:true,tool:"hook",tier:1,dur:150,stack:1},{n:"Bounce pad",tex:["bounce_top","bounce_side","bounce_side"],hard:1},{n:"Task board",tex:["oak_planks","task_board","oak_planks"],hard:1},
 {n:"Moss gnome",tex:["gnome_hat","gnome_icon","gnome_coat"],hard:.4,see:true,shape:"gnome"});
BL.push({n:"Hot air balloon",tex:"balloon_item",item:true,stack:1},{n:"Magic bean",tex:"magic_bean",item:true,stack:16},{n:"Bean sprout",tex:"bean_sprout",hard:0,plant:true,hide:true,drop:"Magic bean"},
 {n:"Beanstalk",tex:"beanstalk",hard:.6,plant:true,climb:true,drop:null},{n:"Bean leaf",tex:"bean_leaf",hard:.3,drop:null},{n:"Cloud",tex:"cloud",hard:.2,drop:null},
 {n:"Thornberry bush",tex:"thorn_bush",hard:.2,plant:true,drop:"Thornberries"},{n:"Thornberry bush ripe",tex:"thorn_ripe",hard:.2,plant:true,hide:true,drop:"Thornberries",dropN:2},{n:"Thornberries",tex:"thornberries",item:true,food:2});
BL.push({n:"Zip line post",tex:["oak_planks","oak_planks","oak_planks"],hard:1,see:true,shape:"rod"},{n:"Mystery box",tex:["mystery_top","mystery_side","mystery_top"],hard:1,drop:null},{n:"Storm jar",tex:"storm_jar",item:true,tool:"jar",tier:1,dur:20,stack:1},
 {n:"Gnome finder",tex:"gnome_finder",item:true,stack:1},{n:"Fallen star",tex:["fallen_star","fallen_star","fallen_star"],hard:.6,see:true,shape:"star",glow:true,light:true,drop:"Star dust",dropN:3},{n:"Star dust",tex:"star_dust",item:true},{n:"Star lantern",tex:"star_lantern",hard:.5,glow:true,light:true},
 {n:"Homestone",tex:["homestone_top","homestone_side","homestone_top"],hard:4},{n:"Homestone compass",tex:"home_compass",item:true,stack:1},
 ...[["Shambler head","shambler"],["Bone archer skull","skull"],["Bandit head","bandit"]].map(([n,t])=>({n,tex:[t+"_back",t+"_face",t+"_back"],hard:.6,see:true,shape:"trophy",stack:16})));
BL.push({n:"Rainbow boots",tex:"rainbow_boots",item:true,stack:1,armor:{slot:3,tier:1,pts:1}},{n:"Rainbow step",tex:"rainbow_step",hard:.1,glow:true,drop:null,hide:true},
 {n:"Sled",tex:"sled",item:true,stack:1},{n:"Cabin kit",tex:"cabin_kit",item:true,stack:4},{n:"Kite",tex:"kite",item:true,stack:1},
 {n:"Painting",tex:["paint_frame","paint1","paint_frame"],hard:.3,see:true,shape:"painting"},{n:"Flower pot",tex:["pot_soil","flower_pot","pot_side"],hard:.2,see:true,shape:"pot"},
 {n:"Sleepy wailer",tex:["wegg_top","wegg_side","wegg_top"],hard:.6},{n:"Harness",tex:"harness",item:true,stack:1});
BL.push({n:"Treasure detector",tex:"detector",item:true,stack:1},{n:"Paintbrush",tex:"paintbrush",item:true,tool:"brush2",tier:1,dur:120,stack:1},{n:"Bubble wand",tex:"bubble_wand",item:true,stack:1},
 {n:"Lily pad",tex:["lily_pad","lily_icon","lily_pad"],hard:0,see:true,shape:"lily",stack:64},
 {n:"Red coral",tex:"coral_red",hard:.8},{n:"Blue coral",tex:"coral_blue",hard:.8},{n:"Pink coral",tex:"coral_pink",hard:.8},{n:"Yellow coral",tex:"coral_yellow",hard:.8},
 {n:"Sea pickle",tex:"sea_pickle",hard:0,see:true,shape:"pickle",glow:true,light:true},{n:"Chain",tex:"chain",hard:1,see:true,shape:"chain"});
BL.push({n:"Jetpack",tex:"jetpack",item:true,stack:1,armor:{slot:1,tier:1,pts:1}},{n:"Warp pad",tex:["warp_top","warp_side","warp_side"],hard:2,see:true,shape:"warp",glow:true,light:true},{n:"Ice skates",tex:"ice_skates",item:true,stack:1,armor:{slot:3,tier:1,pts:1}},
 {n:"Target",tex:["target_top","target_side","target_top"],hard:.6},{n:"Big dripleaf",tex:["drip_leaf","drip_leaf","drip_stem"],hard:.2,see:true,shape:"drip"},{n:"Big dripleaf tilted",tex:["drip_leaf","drip_leaf","drip_stem"],hard:.2,see:true,shape:"drip",tilt:true,hide:true,drop:"Big dripleaf"},
 {n:"Wildflowers",tex:"wildflowers",hard:0,see:true,shape:"flat"},{n:"Leaf litter",tex:"leaf_litter",hard:0,see:true,shape:"flat"});
BL.push({n:"Pogo stick",tex:"pogo_stick",item:true,stack:1},{n:"Watering can",tex:"watering_can",item:true,stack:1},{n:"Music box",tex:["music_box_top","music_box_side","music_box_side"],hard:.8},{n:"Spear",tex:"spear",item:true,stack:1},
 {n:"Copper torch",tex:"copper_torch",hard:0,plant:true,glow:true,light:true},{n:"Cactus flower",tex:"cactus_flower",hard:0,plant:true},{n:"Firefly bush",tex:"firefly_bush",hard:0,plant:true});
BL.push({n:"Rope ladder",tex:"rope_ladder",item:true,stack:16},{n:"Magic mirror",tex:"magic_mirror",item:true,stack:1},{n:"Butterfly net",tex:"butterfly_net",item:true,stack:1},
 {n:"Butterfly jar",tex:["butterfly_jar","butterfly_jar_f","butterfly_jar"],hard:.3,see:true,glow:true},
 {n:"Kelp",tex:"kelp",hard:0,plant:true},{n:"Dried kelp",tex:"dried_kelp",item:true,food:1},{n:"Packed mud",tex:"packed_mud",hard:1},{n:"Mud bricks",tex:"mud_bricks",hard:1.5},
 ...[["pickaxe","pick"],["axe","axe"],["shovel","shovel"],["sword","sword"],["hoe","hoe"]].map(([nm,k])=>({n:`Copper ${nm}`,tex:`${k}_5`,item:true,tool:k,tier:2,dur:190})),
 ...["helmet","chestplate","leggings","boots"].map((pc,slot)=>({n:`Copper ${pc}`,tex:`${pc}_4`,item:true,armor:{slot,tier:2,pts:[2,4,3,1][slot]}})));
BL.push({n:"Boomerang",tex:"boomerang",item:true,stack:1},{n:"Seed bomb",tex:"seed_bomb",item:true,stack:16},{n:"Cloud in a bottle",tex:"cloud_bottle",item:true,stack:1},
 {n:"Sunflower",tex:"sunflower",hard:0,plant:true},{n:"Azalea",tex:"azalea",hard:0,plant:true},{n:"Flowering azalea",tex:"flowering_azalea",hard:0,plant:true},
 {n:"Azalea leaves",tex:"azalea_leaves",hard:.25,see:true,leaf:true},{n:"Flowering azalea leaves",tex:"flowering_azalea_leaves",hard:.25,see:true,leaf:true},
 {n:"Moss carpet",tex:"moss",hard:0,see:true,shape:"flat"},{n:"Tinted glass",tex:"tinted_glass",hard:.3,see:true});
BL.push({n:"Message in a bottle",tex:"message_bottle",hard:0,plant:true,drop:null},{n:"Bouncy ball",tex:"bouncy_ball",item:true,stack:16},{n:"Firework fountain",tex:["fountain_top","fountain_side","fountain_side"],hard:.5},
 {n:"Turtle scute",tex:"turtle_scute",item:true},{n:"Turtle helmet",tex:"turtle_helmet",item:true,stack:1,armor:{slot:0,tier:1,pts:2}},
 {n:"Copper lantern",tex:"copper_lantern",hard:.5,see:true,shape:"lantern",glow:true,light:true},{n:"Cut copper",tex:"cut_copper",hard:3});
BL.push({n:"Water balloon",tex:"water_balloon",item:true,stack:16},{n:"Speed pad",tex:["speed_top","speed_side","speed_side"],hard:1.5,see:true,shape:"warp"},{n:"Pet whistle",tex:"pet_whistle",item:true,stack:1},
 {n:"Red mushroom block",tex:"red_mushroom_block",hard:.3},{n:"Brown mushroom block",tex:"brown_mushroom_block",hard:.3},{n:"Mushroom stem",tex:"mushroom_stem",hard:.3},
 {n:"Bamboo planks",tex:"bamboo_planks",hard:1},{n:"Bamboo mosaic",tex:"bamboo_mosaic",hard:1},{n:"Glow ink sac",tex:"glow_ink_sac",item:true},{n:"Glow ink lamp",tex:"glow_ink_lamp",hard:.4,glow:true,light:true});
BL.push({n:"Magnifying glass",tex:"magnifier",item:true,stack:1},{n:"Wind chimes",tex:"wind_chimes",hard:.3,see:true,shape:"lantern"},{n:"Cannon",tex:["cannon_top","cannon_side","cannon_side"],hard:3},
 {n:"Dried kelp block",tex:"dried_kelp_block",hard:.5},{n:"Tuff",tex:"tuff",hard:1.5},{n:"Polished tuff",tex:"polished_tuff",hard:1.5},{n:"Tuff bricks",tex:"tuff_bricks",hard:1.5});
BL.push({n:"Fish trap",tex:"fish_trap",hard:.6,see:true},{n:"Snow globe",tex:"snow_globe",item:true,stack:1},{n:"Village finder",tex:"village_finder",item:true,stack:1},
 {n:"Powder snow",tex:"powder_snow",hard:.25,see:true,powder:true,drop:"Snowball"},{n:"Suspicious gravel",tex:"sus_gravel",hard:.6,drop:null});
BL.push({n:"Leaf blower",tex:"leaf_blower",item:true,stack:1},{n:"Sprinkler",tex:["sprinkler_top","sprinkler_side","sprinkler_side"],hard:1},{n:"Paper plane",tex:"paper_plane",item:true,stack:16},
 {n:"Conduit",tex:"conduit",hard:1.5,glow:true,light:true},{n:"Chiseled bookshelf",tex:["oak_planks","cbook_side","oak_planks"],hard:1.5},{n:"Chiseled bookshelf half",tex:["oak_planks","cbook_half","oak_planks"],hard:1.5,hide:true,drop:"Chiseled bookshelf"},{n:"Chiseled bookshelf full",tex:["oak_planks","cbook_full","oak_planks"],hard:1.5,hide:true,drop:"Chiseled bookshelf"});
BL.push({n:"Tree tap",tex:"tree_tap",hard:.6,see:true,shape:"lantern"},{n:"Maple syrup",tex:"maple_syrup",item:true,food:3},{n:"Pancakes",tex:"pancakes",item:true,food:8},{n:"Ice cream",tex:"ice_cream",item:true,food:4},
 {n:"Bird feeder",tex:["feeder_top","feeder_side","feeder_top"],hard:.6,see:true,shape:"lantern"},{n:"Bush",tex:"bush",hard:0,plant:true},{n:"Dry grass tuft",tex:"dry_tuft",hard:0,plant:true,drop:null});
BL.push({n:"Weather vane",tex:"weather_vane",hard:.8,see:true,shape:"lantern"},{n:"Party popper",tex:"party_popper",item:true,stack:16},
 {n:"Iron horse armour",tex:"horse_armour_iron",item:true,stack:1},{n:"Gold horse armour",tex:"horse_armour_gold",item:true,stack:1},{n:"Diamond horse armour",tex:"horse_armour_diamond",item:true,stack:1});
BL.push({n:"Bridge kit",tex:"bridge_kit",item:true,stack:8},{n:"Snowball launcher",tex:"snow_launcher",item:true,stack:1},{n:"Copper grate",tex:"copper_grate",hard:3,see:true},{n:"Chiseled copper",tex:"chiseled_copper",hard:3});
BL.push({n:"Wishing well",tex:["well_top","well_side","well_side"],hard:2.5},{n:"Marshmallow",tex:"marshmallow",item:true,food:1},{n:"Toasted marshmallow",tex:"toasted_marshmallow",item:true,food:5},
 {n:"Cocoa beans",tex:"cocoa_beans",item:true},{n:"Cookie",tex:"cookie",item:true,food:2},{n:"Hot cocoa",tex:"hot_cocoa",item:true,food:6,stack:16},{n:"Lucky clover",tex:"lucky_clover",item:true,stack:16},
 {n:"Stripped log",tex:["stripped_oak_top","stripped_oak","stripped_oak_top"],hard:1.4},{n:"Stripped birch log",tex:["stripped_birch_top","stripped_birch","stripped_birch_top"],hard:1.4},{n:"Stripped spruce log",tex:["stripped_spruce_top","stripped_spruce","stripped_spruce_top"],hard:1.4},
 {n:"Glow lichen",tex:"glow_lichen",hard:0,see:true,shape:"flat",glow:true,light:true});
BL.push({n:"Pinata",tex:["pinata_top","pinata","pinata_top"],hard:.5,drop:null},{n:"Candy",tex:"candy",item:true,food:2},{n:"Umbrella",tex:"umbrella",item:true,stack:1},
 {n:"Picnic blanket",tex:"picnic",hard:.1,see:true,shape:"carpet"},
 ...["White","Red","Blue","Yellow","Green","Black"].flatMap(c=>[{n:`${c} concrete`,tex:`concrete_${c.toLowerCase()}`,hard:1.8},{n:`${c} concrete powder`,tex:`cpowder_${c.toLowerCase()}`,hard:.5}]),
 {n:"Soul torch",tex:"soul_torch",hard:0,plant:true,glow:true,light:true},{n:"Spore blossom",tex:"spore_blossom",hard:0,see:true,shape:"ceil",glow:true,light:true});
BL.push({n:"Fortune orb",tex:"fortune_orb",item:true,stack:1},{n:"Blender",tex:["blender_top","blender_side","blender_top"],hard:1,see:true,shape:"blender"},{n:"Smoothie",tex:"smoothie",item:true,food:7,stack:16},
 {n:"Chalk",tex:"chalk",item:true,stack:64},...["N","E","S","W"].map(d=>({n:`Chalk arrow ${d}`,tex:`chalk_${d.toLowerCase()}`,hard:0,see:true,shape:"flat",hide:true,drop:null})),
 {n:"Infested stone",tex:"stone",hard:.5,drop:null,hide:true},{n:"Daylight sensor",tex:["daylight_top","daylight_side","daylight_side"],hard:.6,see:true,shape:"dsensor",rs:true},
 {n:"Daylight sensor on",tex:["daylight_top_on","daylight_side","daylight_side"],hard:.6,see:true,shape:"dsensor",rs:true,src:true,on:true,hide:true,drop:"Daylight sensor"});
BL.push({n:"Rose",tex:"rose",hard:0,plant:true},{n:"Pink tulip",tex:"tulip_pink",hard:0,plant:true},{n:"Orange tulip",tex:"tulip_orange",hard:0,plant:true},{n:"White tulip",tex:"tulip_white",hard:0,plant:true},{n:"Lavender",tex:"lavender",hard:0,plant:true},{n:"Hedge",tex:"hedge",hard:.4});
// 2026-12-07 v43: slingshot + pebbles, paper lanterns, treehouse kit, caramel apple, glazed tiles
BL.push({n:"Slingshot",tex:"slingshot",item:true,stack:1},{n:"Pebble",tex:"pebble",item:true,stack:64},
 {n:"Red paper lantern",tex:"plantern_red",hard:.3,see:true,shape:"plantern",glow:true,light:true},{n:"Yellow paper lantern",tex:"plantern_yellow",hard:.3,see:true,shape:"plantern",glow:true,light:true},{n:"Blue paper lantern",tex:"plantern_blue",hard:.3,see:true,shape:"plantern",glow:true,light:true},
 {n:"Treehouse kit",tex:"treehouse_kit",item:true,stack:4},{n:"Caramel apple",tex:"caramel_apple",item:true,food:6},
 {n:"Orange glazed tile",tex:"glazed_orange",hard:1.4},{n:"Yellow glazed tile",tex:"glazed_yellow",hard:1.4},{n:"White glazed tile",tex:"glazed_white",hard:1.4},{n:"Brown glazed tile",tex:"glazed_brown",hard:1.4});
// 2026-12-10 v45: carrots, potatoes, baked potato, golden carrot, pocket chest, hammock, sandcastle kit
BL.push({n:"Carrot",tex:"carrot",item:true,food:3},{n:"Carrot sprout",tex:"carrot_sprout",hard:0,plant:true,hide:true,drop:"Carrot"},{n:"Carrot plant",tex:"carrot_plant",hard:0,plant:true,hide:true,drop:null},
 {n:"Potato",tex:"potato",item:true,food:1},{n:"Potato sprout",tex:"potato_sprout",hard:0,plant:true,hide:true,drop:"Potato"},{n:"Potato plant",tex:"potato_plant",hard:0,plant:true,hide:true,drop:null},
 {n:"Baked potato",tex:"baked_potato",item:true,food:5},{n:"Golden carrot",tex:"golden_carrot",item:true,food:6},
 {n:"Pocket chest",tex:["pocket_top","pocket_side","pocket_top"],hard:3},{n:"Hammock",tex:"hammock",hard:.3,see:true,shape:"hammock"},{n:"Sandcastle kit",tex:"sandcastle_kit",item:true,stack:4});
// 2026-12-10 v46: beetroot, beetroot soup, crying obsidian, mailbox, bubble gum
BL.push({n:"Beetroot",tex:"beetroot",item:true,food:1},{n:"Beetroot sprout",tex:"beetroot_sprout",hard:0,plant:true,hide:true,drop:"Beetroot"},{n:"Beetroot plant",tex:"beetroot_plant",hard:0,plant:true,hide:true,drop:null},
 {n:"Beetroot soup",tex:"beetroot_soup",item:true,food:6,stack:1},{n:"Crying obsidian",tex:"crying_obsidian",hard:15,glow:true},{n:"Crying obsidian lit",tex:"crying_obsidian_lit",hard:15,glow:true,light:true,hide:true,drop:"Crying obsidian"},
 {n:"Mailbox",tex:["mailbox_top","mailbox","mailbox_top"],hard:.8,see:true,shape:"mailbox"},{n:"Bubble gum",tex:"bubble_gum",item:true});
// 2026-12-11 v47: lucky block, building wand
BL.push({n:"Lucky block",tex:"lucky_block",hard:.3,drop:null},{n:"Building wand",tex:"building_wand",item:true,stack:1});
// 2026-12-12 v48: elemental blasters and cores, Rex tooth
BL.push({n:"Fire blaster",tex:"fire_blaster",item:true,stack:1},{n:"Frost blaster",tex:"frost_blaster",item:true,stack:1},{n:"Storm blaster",tex:"storm_blaster",item:true,stack:1},{n:"Tide blaster",tex:"tide_blaster",item:true,stack:1},
 {n:"Fire core",tex:"fire_core",item:true},{n:"Frost core",tex:"frost_core",item:true},{n:"Storm core",tex:"storm_core",item:true},{n:"Tide core",tex:"tide_core",item:true},{n:"Rex tooth",tex:"rex_tooth",item:true});
// ⚠️ block ids are saved by position: anything new goes in a BL.push at the very END of the list (2026-12-12 these were wrongly inserted mid-list; fixOldFences repairs the houses it hit)
BL.push({n:"Embersteel block",tex:"ember_block",hard:9},{n:"Storage ring",tex:"storage_ring",item:true,stack:1},{n:"Building generator",tex:"build_gen",item:true,stack:16},{n:"Electric fence",tex:"elec_fence",hard:2,see:true,shape:"bars"},{n:"Phone",tex:"phone",item:true,stack:1},{n:"Car",tex:"car",item:true,stack:1},{n:"Elevator",tex:["elevator_top","elevator_side","elevator_top"],hard:2},{n:"TV",tex:["tv_top","tv_screen","tv_top"],hard:1,glow:true},{n:"LED light",tex:"led_light",hard:.4,glow:true,light:true});
// 2026-12-12 v49: Demon Hunt gear
BL.push({n:"Sunsteel blade",tex:"sunsteel_blade",item:true,stack:1},{n:"Demon horn",tex:"demon_horn",item:true},{n:"Hunters charm",tex:"hunters_charm",item:true,stack:1},{n:"Sun lantern",tex:"sun_lantern",item:true,stack:1});
BL.push({n:"Laser gun",tex:"laser_gun",item:true,stack:1},{n:"Laser emitter",tex:"laser_emitter",hard:1.5,glow:true},{n:"Laser turret",tex:["turret_top","turret_side","turret_bottom"],hard:2},{n:"Laser show",tex:["lshow_top","lshow_side","lshow_side"],hard:1,glow:true},{n:"Bank counter",tex:["bank_top","bank_side","bank_top"],hard:3});   // 2026-12-13
BL.push({n:"Security camera",tex:["cam_top","cam_side","cam_top"],hard:1});   // 2026-12-13 bank security
// 2026-12-13 (Barbara: "liquids should flow around"): flowing water (levels 1-7, lower the farther from the source), falling water, flowing lava (1-3), falling lava
for(let i=1;i<=7;i++)BL.push({n:"Flowing water "+i,tex:"water",water:true,hide:true,flow:i});BL.push({n:"Falling water",tex:"water",water:true,hide:true,flow:-1});
BL.push({n:"Asphalt",tex:"asphalt",hard:1.5},{n:"Road paint",tex:"road_paint",hard:1.5},{n:"Bench",tex:"bench_wood",hard:1,see:true,shape:"bench"},{n:"Trash can",tex:"trash_can",hard:1,see:true,shape:"can"},{n:"Fuel pump",tex:"fuel_pump",hard:2},{n:"Stop sign",tex:"stop_sign",hard:1,see:true,shape:"stopsign"},{n:"Traffic light",tex:"traffic_light",hard:1,see:true,shape:"tlight",glow:true});   // 2026-12-13 bigger towns
BL.push({n:"Lava raft",tex:"lava_raft",hard:.5,see:true,shape:"slab"});   // 2026-12-13 Floor is Lava: a cheap safe stepping stone
for(let i=1;i<=3;i++)BL.push({n:"Flowing lava "+i,tex:"lava",water:true,lava:true,glow:true,hide:true,flow:i});BL.push({n:"Falling lava",tex:"lava",water:true,lava:true,glow:true,hide:true,flow:-1});
BL[1+BL.findIndex(b=>b.n==="Lamp")-1].light=true;BL.find(b=>b.n==="Torch").light=true;BL.find(b=>b.n==="Emerald ore").drop="Emerald";
BL.forEach(b=>{if(b.tex){const t=Array.isArray(b.tex)?b.tex:[b.tex,b.tex,b.tex];b.t=t.map(k=>{if(!(k in TL))throw new Error("no picture "+k);return TL[k];});}});
const ID=Object.fromEntries(BL.map((b,i)=>[b.n.replace(/ /g,"").toUpperCase(),i]));
const LZ=new Map();   // laser blocks in loaded chunks (2026-12-13)
// flowing liquids (2026-12-13): LK maps a liquid block id to {k:"w"|"l", src, fall, lvl}; FQW/FQL are the cells waiting to flow; FLW is the current pushing the player
const LK=new Map(),FQW=new Map(),FQL=new Map(),FLW=[0,0],LQ={w:{src:ID.WATER,fall:ID.FALLINGWATER,lv:[0,1,2,3,4,5,6,7].map(i=>ID["FLOWINGWATER"+i]),max:7},l:{src:ID.LAVA,fall:ID.FALLINGLAVA,lv:[0,1,2,3].map(i=>ID["FLOWINGLAVA"+i]),max:3}};
LK.set(ID.WATER,{k:"w",src:1,lvl:0});LK.set(ID.LAVA,{k:"l",src:1,lvl:0});LK.set(ID.FALLINGWATER,{k:"w",fall:1,lvl:0});LK.set(ID.FALLINGLAVA,{k:"l",fall:1,lvl:0});
for(let i=1;i<=7;i++)LK.set(ID["FLOWINGWATER"+i],{k:"w",lvl:i});for(let i=1;i<=3;i++)LK.set(ID["FLOWINGLAVA"+i],{k:"l",lvl:i});
const LH=BL.map((b,i)=>{const q=LK.get(i);if(!q)return .88;if(q.src||q.fall)return .88;return Math.max(.12,.88-q.lvl*(q.k==="w"?.105:.24));});
let FLOWON=false;
const liqSame=(a,b)=>{const p=LK.get(a),q=LK.get(b);return !!p&&!!q&&p.k===q.k;};
BL.forEach(b=>{if(typeof b.drop==="string")b.drop=ID[b.drop.replace(/ /g,"").toUpperCase()];});
const solid=id=>id>0&&!BL[id].water&&!BL[id].item&&!BL[id].plant&&!BL[id].portal&&!BL[id].powder;
const opaque=id=>solid(id)&&!BL[id].see;
// shaped blocks: the little boxes they are made of (0–1 inside their cell); fences reach 1.5 high so nothing jumps over them
const EDG=t=>[[0,0,0,1,1,t],[1-t,0,0,1,1,1],[0,0,1-t,1,1,1],[0,0,0,t,1,1]],STAIRTOP=[[0,.5,0,1,1,.5],[.5,.5,0,1,1,1],[0,.5,.5,1,1,1],[0,.5,0,.5,1,1]];
const FENCEDIR=[[0,-1],[1,0],[0,1],[-1,0]];
const fenceLinks=(id)=>BL[id].shape==="fence"||opaque(id)||BL[id].shape==="pane"||BL[id].shape==="gate";
function boxesOf(id,x,y,z,col){const B=BL[id];switch(B.shape){
  case "slab":return [[0,0,0,1,.5,1]];
  case "stairs":return [[0,0,0,1,.5,1],STAIRTOP[B.face]];
  case "door":return [EDG(.1875)[B.edge]];
  case "ladder":return [EDG(.125)[B.edge]];
  case "rail":{if(col)return [];const [a,b2]=railConn(x,y,z),bar=TL[B.boost?"gold_block":"iron_block"],tie=TL["oak_planks"],out=[];
    const seg=dd=>{const [dx,dz]=FENCEDIR[dd],alongX=dx!==0,lo=dx<0||dz<0;const s0=lo?0:.5,s1=lo?.5:1;
      for(const t of [.12,.37,.62,.87])if(t>=s0&&t<=s1)out.push(alongX?[t-.08,0,.1,t+.08,.05,.9,tie]:[.1,0,t-.08,.9,.05,t+.08,tie]);
      for(const o of [.2,.75])out.push(alongX?[s0,.05,o,s1,.11,o+.06,bar]:[o,.05,s0,o+.06,.11,s1,bar]);};seg(a);seg(b2);return out;}
  case "sign":{if(col)return [];const ax=(SIGNS[pk(x,y,z)]||{}).f;const al=ax===1||ax===3;return [[.44,0,.44,.56,.55,.56],al?[.44,.45,.04,.56,1,.96]:[.04,.45,.44,.96,1,.56]];}
  case "campfire":return col?[[0,0,0,1,.4,1]]:[[.05,0,.2,.95,.18,.4],[.05,0,.6,.95,.18,.8],[.2,.18,.05,.4,.36,.95],[.6,.18,.05,.8,.36,.95],[.38,.02,.38,.62,.1,.62,TL["campfire_top"]]];
  case "wire":{if(col)return [];const on=(WPOW[pk(x,y,z)]||0)>0,t=TL[on?"wire_on":"wire_off"],out=[[.38,0,.38,.62,.04,.62,t]];FENCEDIR.forEach(([dx,dz],k)=>{if(!wireLinks(x+dx,y,z+dz))return;
      out.push(dx?[dx>0?.62:0,0,.42,dx>0?1:.38,.04,.58,t]:[.42,0,dz>0?.62:0,.58,.04,dz>0?1:.38,t]);});return out;}
  case "lever":return col?[]:[[.3,0,.25,.7,.12,.75,TL["cobble"]],B.on?[.44,.12,.55,.56,.62,.66,TL["oak_planks"]]:[.44,.12,.34,.56,.62,.45,TL["oak_planks"]]];
  case "button":return col?[]:[[.34,0,.38,.66,B.on?.05:.12,.62]];
  case "plate":return col?[]:[[.06,0,.06,.94,B.on?.03:.06,.94]];
  case "head":{const f=(META[pk(x,y,z)]||{}).f||0,d=DIR6[f];const lo=[0,0,0],hi=[1,1,1];for(let a=0;a<3;a++){if(d[a]>0)lo[a]=.75;if(d[a]<0)hi[a]=.25;}
      const arm=[.375,.375,.375,.625,.625,.625];for(let a=0;a<3;a++){if(d[a]>0){arm[a]=-.25;arm[a+3]=.75;}if(d[a]<0){arm[a]=.25;arm[a+3]=1.25;}}return [[...lo,...hi],arm.map((v,i)=>Math.max(0,Math.min(1,v)))];}
  case "carpet":return col?[]:[[0,0,0,1,.0625,1]];
  case "gate":{const ax=(META[pk(x,y,z)]||{}).f||0;const X=ax===0;const post=(a)=>X?[a,0,.4375,a+.125,1,.5625]:[.4375,0,a,.5625,1,a+.125];
    if(col)return B.open?[]:[X?[0,0,.4375,1,1.5,.5625]:[.4375,0,0,.5625,1.5,1]];const out=[post(0),post(.875)];
    if(!B.open)for(const [y0,y1] of [[.375,.5625],[.75,.9375]])out.push(X?[.125,y0,.4375,.875,y1,.5625]:[.4375,y0,.125,.5625,y1,.875]);
    else for(const a of [0,.875])for(const [y0,y1] of [[.375,.5625],[.75,.9375]])out.push(X?[a,y0,.5625,a+.125,y1,.95]:[.5625,y0,a,.95,y1,a+.125]);return out;}
  case "trap":{if(!B.open)return [[0,0,0,1,.1875,1]];const e=(META[pk(x,y,z)]||{}).f||0;return [EDG(.1875)[e]];}
  case "bars":{const out=[[.4375,0,.4375,.5625,1,.5625]];FENCEDIR.forEach(([dx,dz],k)=>{const n=get(x+dx,y,z+dz);if(!(opaque(n)||BL[n].shape==="bars"||BL[n].shape==="pane"))return;
      out.push(dx?[dx>0?.5625:0,0,.4375,dx>0?1:.4375,1,.5625]:[.4375,0,dz>0?.5625:0,.5625,1,dz>0?1:.4375]);});return out;}
  case "sensor":{if(col)return [[0,0,0,1,.5,1]];const t=TL["hush_tendril"];return [[0,0,0,1,.5,1],[.2,.5,.2,.28,.85,.28,t],[.72,.5,.2,.8,.8,.28,t],[.2,.5,.72,.28,.78,.8,t],[.72,.5,.72,.8,.9,.8,t]];}
  case "cauldron":{const o=[[0,0,0,1,.25,1],...EDG(.125)];if(B.full&&!col){const l=(META[pk(x,y,z)]||{}).lv||3;o.push([.125,.25,.125,.875,.3+l*.2,.875,TL["water"]]);}return o;}
  case "scaffold":{if(col)return [];return [[0,.875,0,1,1,1],[0,0,0,.125,.875,.125],[.875,0,0,1,.875,.125],[0,0,.875,.125,.875,1],[.875,0,.875,1,.875,1]];}
  case "stand":return standBoxes(x,y,z,col);
  case "frame":return frameBoxes(x,y,z,col);
  case "candle":return candleBoxes(x,y,z,col,B);
  case "banner":return bannerBoxes(x,y,z,col,B);
  case "gnome":return gnomeBoxes(x,y,z,col);
  case "star":return starBoxes(col);
  case "trophy":return trophyBoxes(x,y,z,col,B);
  case "painting":return paintBoxes(x,y,z,col);
  case "pot":return potBoxes(x,y,z,col);
  case "lily":return lilyBoxes(col);
  case "pickle":return pickleBoxes(col);
  case "chain":return chainBoxes(col);
  case "drip":return dripBoxes(col,B);
  case "hammock":return [[0,.3,.12,1,.42,.88,undefined,1]];
  case "mailbox":return [[.12,.44,.2,.88,.94,.8],[.44,0,.44,.56,.44,.56]];
  case "plantern":return [[.25,0,.25,.75,.75,.75,undefined,2]];
  case "flat":return flatBoxes(col,B);
  case "blender":return [[.2,0,.2,.8,.8,.8,undefined,1]];
  case "dsensor":return [[0,0,0,1,.375,1]];
  case "ceil":return col?[]:[[.1,.94,.1,.9,1,.9,B.t[0],2]];
  case "warp":return warpBoxes(col);
  case "bell":{if(col)return [[.25,0,.25,.75,1,.75]];const F=TL["blast_top"];return [[0,0,.4375,.125,1,.5625,F],[.875,0,.4375,1,1,.5625,F],[0,.8125,.4375,1,.9375,.5625,F],[.3125,.3125,.3125,.6875,.8125,.6875],[.25,.25,.25,.75,.375,.75]];}
  case "grind":{if(col)return [[.125,0,.125,.875,.875,.875]];return [[.125,0,.375,.25,.55,.625],[.75,0,.375,.875,.55,.625],[.25,.2,.125,.75,.875,.875]];}
  case "cutter":{if(col)return [[0,0,0,1,.5625,1]];return [[0,0,0,1,.5625,1],[.15,.5625,.47,.85,.85,.53,TL["iron_block"]]];}
  case "hopper":{const H=HOP[pk(x,y,z)],f=H&&H.f!==undefined?H.f:5,out=[[0,.625,0,1,1,1],[.25,.25,.25,.75,.625,.75]];if(f===5)out.push([.375,0,.375,.625,.25,.625]);else{const d=DIR6[f],lo=[.375,.3,.375],hi=[.625,.55,.625];for(let a=0;a<3;a+=2){if(d[a]>0){lo[a]=.75;hi[a]=1;}if(d[a]<0){lo[a]=0;hi[a]=.25;}}out.push([...lo,...hi]);}return out;}
  case "anvil":return [[.12,0,.12,.88,.25,.88],[.3,.25,.25,.7,.62,.75],[0,.62,.18,1,1,.82]];
  case "pot":return [[.125,0,.125,.875,.8,.875],[.3125,.8,.3125,.6875,1,.6875]];
  case "rep":{if(col)return [[0,0,0,1,.125,1]];const M=META[pk(x,y,z)]||{},[fx,fz]=FENCEDIR[M.f||0],t=TL[B.on?"wire_on":"wire_off"],tb=o=>{const cx=.5+fx*o,cz=.5+fz*o;return [cx-.07,.125,cz-.07,cx+.07,.45,cz+.07,t];};
    return [[0,0,0,1,.125,1],tb(.25),tb(-.32+((M.d||1)-1)*.12)];}
  case "rod":return [[.4,0,.4,.6,1,.6]];
  case "bench":{if(col)return [[0,0,.15,1,.5,.85]];return [[0,.36,.15,1,.5,.85],[0,.5,.72,1,.95,.85],[.06,0,.22,.16,.36,.78],[.84,0,.22,.94,.36,.78]];}
  case "can":return [[.2,0,.2,.8,.85,.8],[.15,.85,.15,.85,.95,.85]];
  case "stopsign":{if(col)return [[.44,0,.44,.56,1,.56]];return [[.46,0,.46,.54,.2,.54,TL["iron_block"]],[.12,.15,.46,.88,.95,.54]];}
  case "tlight":{if(col)return [[.3,0,.3,.7,1,.7]];return [[.3,0,.3,.7,1,.7]];}
  case "lantern":return [[.3125,0,.3125,.6875,.5625,.6875]];
  case "pane":return [B.axis?[.4375,0,0,.5625,1,1]:[0,0,.4375,1,1,.5625]];
  case "fence":{const h=col?1.5:1,b=[[.375,0,.375,.625,h,.625]];FENCEDIR.forEach(([dx,dz],k)=>{if(!fenceLinks(get(x+dx,y,z+dz)))return;
      const bx0=k===1?.625:k===3?0:.4375,bx1=k===1?1:k===3?.375:.5625,bz0=k===0?0:k===2?.625:.4375,bz1=k===0?.375:k===2?1:.5625;
      if(col)b.push([bx0,0,bz0,bx1,h,bz1]);else{b.push([bx0,.375,bz0,bx1,.5625,bz1],[bx0,.75,bz0,bx1,.9375,bz1]);}});return b;}}
  return null;}
const isRail=id=>BL[id]&&BL[id].shape==="rail";
function railAt(x,y,z){for(const dy of [0,1,-1])if(isRail(get(x,y+dy,z)))return y+dy;return null;}
function railConn(x,y,z){const c=[];for(let k=0;k<4;k++){const [dx,dz]=FENCEDIR[k];if(isRail(get(x+dx,y,z+dz))||isRail(get(x+dx,y+1,z+dz))||isRail(get(x+dx,y-1,z+dz)))c.push(k);}
  if(c.includes(0)&&c.includes(2))return [0,2];if(c.includes(1)&&c.includes(3))return [1,3];if(c.length>=2)return [c[0],c[1]];if(c.length===1)return [c[0],(c[0]+2)%4];return [0,2];}
// ---------------- redstone (2026-12-01): power from levers, buttons, pressure plates, redstone torches and blocks runs along redstone wire
// (up to 15 blocks, also one block up or down) and switches lamps, doors, TNT, note blocks and pistons next to it.
const DIR6=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]];
const RS={},META={},WPOW={};let POWERED=new Set();
const isWire=id=>BL[id]&&BL[id].shape==="wire";
function wireLinks(x,y,z){const b=get(x,y,z);if(isWire(b)||(BL[b]&&BL[b].rs&&BL[b].shape!=="door"&&b!==ID.TNT))return true;return isWire(get(x,y-1,z))||(isWire(get(x,y+1,z))&&!opaque(get(x,y+1,z-0)));}
// which way you are looking: 0 north (−z), 1 east (+x), 2 south (+z), 3 west (−x)
const dirOfYaw=()=>{const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);return Math.abs(fx)>Math.abs(fz)?(fx>0?1:3):(fz>0?2:0);};
const DOORV=[[],[]];BL.forEach((b,i)=>{if(b.shape==="door"){(DOORV[+b.top][b.edge]||(DOORV[+b.top][b.edge]=[]))[+b.open]=i;}});
const STAIRV={};BL.forEach((b,i)=>{if(b.shape==="stairs"){const k=b.n.replace(/ \d$/,"");(STAIRV[k]||(STAIRV[k]=[]))[b.face]=i;}});
const LADDERV=[],PANEV=[];BL.forEach((b,i)=>{if(b.shape==="ladder")LADDERV[b.edge]=i;if(b.shape==="pane")PANEV[b.axis]=i;});
const CROPS=[ID.YOUNGWHEAT,ID.GROWINGWHEAT,ID.TALLWHEAT,ID.WHEAT];
// turn the block you hold the right way when you put it down (stairs go up away from you, a ladder lies on the wall you click)
function orient(id,t){const B=BL[id];if(B.shape==="stairs")return STAIRV[B.n][dirOfYaw()];
  if(B.shape==="ladder"){const n=t.n;if(n[1]===0){return LADDERV[n[2]===1?0:n[0]===-1?1:n[2]===-1?2:3];}return LADDERV[dirOfYaw()];}
  if(B.shape==="pane"){const d=dirOfYaw();return PANEV[d===1||d===3?1:0];}return id;}
const icon={};function iconOf(id){if(icon[id])return icon[id];const B=BL[id],c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.imageSmoothingEnabled=false;
  const at=t=>[(t%AC_)*T,Math.floor(t/AC_)*T];if(B.item||B.plant||B.see&&!B.leaf&&!/slab|stairs|fence/.test(B.shape||"")){const [x,y]=at(B.t[B.shape==="rep"?0:1]);g.drawImage(AT,x,y,T,T,2,2,28,28);return icon[id]=c.toDataURL();}
  let [x,y]=at(B.t[0]);g.drawImage(AT,x,y,T,T,4,2,24,10);[x,y]=at(B.t[1]);g.drawImage(AT,x,y,T,T,4,10,24,20);g.fillStyle="rgba(0,0,0,.18)";g.fillRect(16,10,12,20);return icon[id]=c.toDataURL();}
// the average colour of each block (for the bits that fly when it breaks)
const AVG={};function avgOf(id){if(AVG[id])return AVG[id];const t=BL[id].t[1],d=ax.getImageData((t%AC_)*T,Math.floor(t/AC_)*T,T,T).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>100){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}
  return AVG[id]=new THREE.Color(r/n/255,g/n/255,b/n/255);}

// ---------------- the world: seeded noise ----------------
let wildTerrain=true;
let SEED=1,NETAPPLY=false,NETOUT=null,CKEEP=null;   // NET*: play with friends (2026-12-10); CKEEP: chunks that keep the old caves
function h2(x,z){let h=(Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(SEED,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
function h3(x,y,z){let h=(Math.imul(x,374761393)+Math.imul(y,2246822519)+Math.imul(z,668265263)+Math.imul(SEED,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
const sm=t=>t*t*(3-2*t);
function vn(x,z){const xi=Math.floor(x),zi=Math.floor(z),u=sm(x-xi),v=sm(z-zi),a=h2(xi,zi),b=h2(xi+1,zi),c=h2(xi,zi+1),d=h2(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function vn3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),u=sm(x-xi),v=sm(y-yi),w=sm(z-zi);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(h3(xi,yi,zi),h3(xi+1,yi,zi),u),L(h3(xi,yi+1,zi),h3(xi+1,yi+1,zi),u),v),L(L(h3(xi,yi,zi+1),h3(xi+1,yi,zi+1),u),L(h3(xi,yi+1,zi+1),h3(xi+1,yi+1,zi+1),u),v),w);}
function fbm(x,z,o){let s=0,a=1,f=1,n=0;for(let i=0;i<o;i++){s+=vn(x*f+i*31.7,z*f-i*17.3)*a;n+=a;a*=.5;f*=2;}return s/n;}
function heightAt(x,z){const cont=fbm(x/190,z/190,3),hills=fbm(x/48,z/48,4),m=Math.max(0,fbm(x/110+300,z/110,3)-.52)*2.4;const base=8+cont*30+hills*10+m*m*46;
  if(!wildTerrain)return Math.floor(base);
  const ridge=1-Math.abs(2*vn(x/32-41,z/32)-1);
  const river=Math.abs(fbm(x/105+611,z/105-88,3)-.5);
  // Alternating alluvial banks and narrow gorges along the same channel.
  const gorge=sm(Math.min(1,Math.max(0,(vn(x/64+41,z/64)-.55)*5)));
  const bank=sm(Math.min(1,Math.max(0,(river-.018)/(.11-.083*gorge))));
  // On warm coasts small volcanic islands emerge from the shallows.
  const isle=cont<.48&&fbm(x/320+700,z/320,2)>.6?
    Math.max(0,vn(x/28-230,z/28+5)-.56)*Math.min(1,(.48-cont)*12)*24:0;
  const upland=base+m*m*(49+ridge*52)+4*(hills-.5)+isle;
  return Math.floor(Math.min(CH-14,upland,SEA-3+bank*65));}
// lands: plains, forest, desert, snow (from two slow "warmth" and "wetness" maps)
// 2026-12-01: five more lands — jungle, savanna, swamp, badlands (red rock in stripes) and cherry groves — and bigger caves.
// Worlds saved before this keep their old land and caves around everything already built (KEEP: those chunks); the new things grow everywhere else.
let KEEP=null;const oldLand=(x,z)=>!!KEEP&&KEEP.has(Math.floor(x/CS)+","+Math.floor(z/CS));
function biome(x,z){const t=fbm(x/320+700,z/320,2),w=fbm(x/280-400,z/280+900,2);
  if(oldLand(x,z)){if(t>.6&&w<.5)return "desert";if(t<.36)return "snow";if(w>.56)return "forest";return "plains";}
  if(wildTerrain&&t>.6&&fbm(x/190,z/190,3)<.36)return "jungle";
  if(t>.6){if(w<.4)return "badlands";if(w<.5)return "desert";if(w<.56)return "savanna";return "jungle";}
  if(t<.36)return "snow";if(w>.6)return "swamp";if(w>.54)return "forest";if(fbm(x/150+1300,z/150-200,2)>.62)return "cherry";return "plains";}
function treeAt(x,z,bio){const r=h2(x*7+3,z*13-5);if(bio==="desert"||bio==="badlands")return r<(bio==="desert"?.006:.003)?"cactus":0;
  if(bio==="jungle")return r<.035?"jungle":r<.05?"oak":0;if(bio==="savanna")return r<.007?"acacia":0;if(bio==="swamp")return r<.018?"swamp":0;if(bio==="cherry")return r<.022?"cherry":0;if(bio==="snow")return r<.02?"spruce":0;if(bio==="forest")return r<.045?(h2(x,z+77)<.35?"birch":"oak"):0;return r<.005?"oak":0;}

// ---------------- villages: one may stand in each 144×144 square of flat land ----------------
const REG=144,VCACHE=new Map();
// 2026-12-13 bigger towns: TOWNOLD lists regions whose town was already explored/built in before this, so they keep the old layout
let TOWNOLD=new Set();
function villageSite(rx,rz){if(h2(rx*31+7,rz*17-3)>=.6)return null;return [rx*REG+44+Math.floor(h2(rx,rz+5)*(REG-88)),rz*REG+44+Math.floor(h2(rx+5,rz)*(REG-88))];}
function townCrowded(rx,rz,cx,cz){for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){if(a===rx&&b===rz)continue;const t=villageSite(a,b);if(t&&Math.hypot(t[0]-cx,t[1]-cz)<120)return true;}return false;}
function villageIn(rx,rz){const k=rx+","+rz;if(VCACHE.has(k))return VCACHE.get(k);let v=null;
  if(h2(rx*31+7,rz*17-3)<.6){const cx=rx*REG+44+Math.floor(h2(rx,rz+5)*(REG-88)),cz=rz*REG+44+Math.floor(h2(rx+5,rz)*(REG-88)),bio=biome(cx,cz),h=heightAt(cx,cz);
    if(bio!=="snow"&&h>SEA+1&&h<50){let lo=h,hi=h;for(let a=0;a<12;a++){const hh=heightAt(cx+Math.round(Math.cos(a/12*6.283)*20),cz+Math.round(Math.sin(a/12*6.283)*20));lo=Math.min(lo,hh);hi=Math.max(hi,hh);}
      if(hi-lo<=7&&lo>SEA)v=makeVillage(cx,cz,bio,rx,rz);}}
  VCACHE.set(k,v);return v;}
// ---- 2026-12-13 (Barbara: "a town like banks and actual homes instead of villages"): every village is now a town ----
// A paved square (fountain, bell, street lamps, a laser show) with four streets going out, and lots along the streets:
// two-storey homes (kitchen, living room with a TV, an elevator up to the bedrooms), a bank with a laser-guarded vault,
// a shop with a striped awning, a park and a farm. Villagers live there as before (the banker and shopkeeper start inside).
function makeVillage(cx,cz,bio,rx,rz){const R=(i)=>h2(rx*101+i,rz*37-i),desert=bio==="desert";const S=[],H0=heightAt(cx,cz);
  const big=!TOWNOLD.has(rx+","+rz)&&!townCrowded(rx,rz,cx,cz),TE=big?66:38,signs=[],cars=[];
  const base=desert?ID.SANDSTONE:ID.COBBLESTONE,corner=desert?ID.SANDSTONE:ID.LOG,roofW=desert?ID.TERRACOTTA:ID.SPRUCEPLANKS;
  const FL=[ID.ROSE,ID.PINKTULIP,ID.ORANGETULIP,ID.WHITETULIP,ID.LAVENDER,ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER];
  // the square
  S.push({x0:cx-6,z0:cz-6,x1:cx+6,z1:cz+6,b:p=>{for(let x=cx-6;x<=cx+6;x++)for(let z=cz-6;z<=cz+6;z++){p(x,H0,z,(x+z)&1?ID.STONEBRICKS:ID.POLISHEDANDESITE);for(let y=H0-1;y>H0-5;y--)p(x,y,z,base,1);for(let y=H0+1;y<H0+9;y++)p(x,y,z,0);}
    for(const [a,b] of [[-5,-5],[5,-5],[-5,5],[5,5]]){for(let y=H0+1;y<=H0+3;y++)p(cx+a,y,cz+b,ID.IRONBARS);p(cx+a,H0+4,cz+b,ID.LAMP);}
    for(const [a,b] of [[-3,-5],[3,-5],[-3,5],[3,5],[-5,-3],[-5,3],[5,-3],[5,3]])p(cx+a,H0+1,cz+b,ID.FLOWERPOT);
    p(cx+4,H0+1,cz+4,ID.LASERSHOW);p(cx-4,H0+1,cz-4,ID.LASERSHOW);
    // the fountain with the bell, in the middle
    {const h=H0,x0=cx-2,z0=cz-2;for(let x=x0;x<=x0+4;x++)for(let z=z0;z<=z0+4;z++){p(x,h,z,base);for(let y=h-1;y>h-5;y--)p(x,y,z,base,1);for(let y=h+1;y<h+6;y++)p(x,y,z,0);
      const edge=x===x0||x===x0+4||z===z0||z===z0+4;if(!edge){p(x,h,z,ID.WATER);p(x,h-1,z,ID.WATER);p(x,h-2,z,ID.WATER);p(x,h+1,z,(x===x0+1||x===x0+3)&&(z===z0+1||z===z0+3)?corner:0);}else p(x,h+1,z,(x===x0||x===x0+4)&&(z===z0||z===z0+4)?0:base);}
    for(const [x,z] of [[x0+1,z0+1],[x0+3,z0+1],[x0+1,z0+3],[x0+3,z0+3]])for(let y=h+1;y<=h+3;y++)p(x,y,z,corner);for(let x=x0;x<=x0+4;x++)for(let z=z0;z<=z0+4;z++)p(x,h+4,z,roofW);p(cx,h+3,cz,ID.LAMP);p(x0+2,h+2,z0,ID.BELL);}}});
  // lots along the four streets: near ones first
  const lots=[];for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]])for(const t of (big?[16,29,48,60]:[16,29]))for(const s of [1,-1]){const L={ax,az,t,qx:-az*s,qz:ax*s,r:R(300+lots.length)};L.f=heightAt(cx+ax*t+L.qx*7,cz+az*t+L.qz*7);if(L.f>SEA&&Math.abs(L.f-H0)<=6)lots.push(L);}
  lots.sort((a,b)=>(a.t-b.t)||(a.r-b.r));
  const spawns=[],doors=[];
  const mk=(L,hu,D,fn)=>{const f=L.f,W=(u,w)=>[cx+L.ax*(L.t+u)+L.qx*(3+w),cz+L.az*(L.t+u)+L.qz*(3+w)],c0=W(-hu-1,-1),c1=W(hu+1,D),e=-L.qx===1?1:-L.qx===-1?3:-L.qz===1?2:0;
    S.push({x0:Math.min(c0[0],c1[0]),z0:Math.min(c0[1],c1[1]),x1:Math.max(c0[0],c1[0]),z1:Math.max(c0[1],c1[1]),b:p=>{const Q=(u,w,y,b,m)=>{const [x,z]=W(u,w);p(x,y,z,b,m);};
      for(let u=-hu;u<=hu;u++)for(let w=-1;w<D;w++){for(let y=f-1;y>f-7;y--)Q(u,w,y,w<0?ID.DIRT:base,1);for(let y=f+1;y<f+15;y++)Q(u,w,y,0);if(w<0)Q(u,w,f,ID.GRASS);}
      Q(0,-1,f,ID.PATH);fn(Q,f,e);}});return W;};
  const door=(Q,f,e)=>{Q(0,0,f+1,DOORV[0][e][0]);Q(0,0,f+2,DOORV[1][e][0]);};
  const WALLS=desert?[ID.SANDSTONE,ID.WHITETERRACOTTA,ID.ORANGETERRACOTTA,ID.YELLOWTERRACOTTA]:[ID.BRICK,ID.WHITETERRACOTTA,ID.BIRCHPLANKS,ID.SPRUCEPLANKS,ID.MUDBRICKS,ID.YELLOWTERRACOTTA,ID.PLANKS,ID.CHERRYPLANKS];
  const ROOFS=desert?[ID.TERRACOTTA,ID.BROWNTERRACOTTA,ID.ORANGETERRACOTTA]:[ID.SPRUCEPLANKS,ID.BRICK,ID.NETHERBRICKS,ID.STONEBRICKS,ID.BROWNTERRACOTTA,ID.TERRACOTTA];
  const SOFAS=[ID.REDWOOL,ID.BLUEWOOL,ID.GREENWOOL,ID.PURPLEWOOL,ID.ORANGEWOOL,ID.PINKWOOL];
  let bankBox=null,police=null;const cops=[],homes=[],work={};const spot=(W,u,w,y,fu,fw,act)=>{const [x,z]=W(u,w),[a,b]=W(u+(fu||0),w+(fw==null?-1:fw));return {x,y,z,yaw:Math.atan2(-(a-x),-(b-z)),act};};
  lots.forEach((L,i)=>{const kind=i===0?"bank":i===1?"shop":i===2?"police":i===lots.length-1&&i>3?"park":i===lots.length-2&&i>3?"farm":"home";
    if(kind==="bank"){const W=mk(L,5,8,(Q,f,e)=>{
        for(let u=-5;u<=5;u++)for(let w=0;w<=7;w++){const eu=Math.abs(u)===5,ew=w===0||w===7;Q(u,w,f,ID.POLISHEDDIORITE);if(eu||ew)for(let y=f+1;y<=f+5;y++)Q(u,w,y,ID.QUARTZBLOCK);Q(u,w,f+6,ID.SMOOTHSTONE);}
        for(let u=-5;u<=5;u++){Q(u,-1,f,ID.POLISHEDDIORITE);Q(u,-1,f+6,ID.SMOOTHSTONE);Q(u,0,f+6,ID.YELLOWTERRACOTTA);}
        for(const u of [-4,-2,2,4])for(let y=f+1;y<=f+5;y++)Q(u,-1,y,ID.QUARTZBLOCK);          // columns at the front
        for(const u of [-3,-2,2,3])for(let y=f+2;y<=f+3;y++)Q(u,0,y,ID.GLASS);for(const s of [-5,5])for(const w of [2,5])for(let y=f+2;y<=f+3;y++)Q(s,w,y,ID.GLASS);
        door(Q,f,e);
        for(let u=-4;u<=4;u++)Q(u,3,f+1,u===-3||u===0||u===3?ID.BANKCOUNTER:ID.POLISHEDANDESITE);   // the counter with three tellers
        Q(-4,4,f+1,ID.LASEREMITTER);Q(4,4,f+1,ID.LASEREMITTER);Q(-4,4,f+2,ID.LASEREMITTER);Q(4,4,f+2,ID.LASEREMITTER);   // laser beams guard the vault
        for(let u=-4;u<=4;u++)if(u)for(let y=f+1;y<=f+3;y++)Q(u,5,y,ID.IRONBARS);
        Q(-3,6,f+1,ID.GOLDBLOCK);Q(-2,6,f+1,ID.GOLDBLOCK);Q(2,6,f+1,ID.EMERALDBLOCK);Q(3,6,f+1,ID.CHEST);Q(-1,6,f+1,ID.VAULT);
        for(const [u,w] of [[0,1],[-3,1],[3,1],[0,5]])Q(u,w,f+6,ID.LEDLIGHT);Q(-4,1,f+1,ID.FLOWERPOT);Q(4,1,f+1,ID.FLOWERPOT);
        Q(-5,0,f+7,ID.LASERTURRET);Q(5,0,f+7,ID.LASERTURRET);
        Q(-4,1,f+5,ID.SECURITYCAMERA);Q(4,1,f+5,ID.SECURITYCAMERA);Q(4,6,f+4,ID.SECURITYCAMERA);});
      const [x,z]=W(0,2);spawns.unshift([x,L.f+1,z]);work.bank=[spot(W,-3,4,L.f+1,0,-1,'desk'),spot(W,3,4,L.f+1,0,-1,'desk'),spot(W,0,4,L.f+1,0,-1,'desk'),spot(W,-2,1,L.f+1,0,1,'stand')];const a=W(-5,0),b=W(5,7);bankBox=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),L.f];
      for(const u of [-1,1]){const [gx,gz]=W(u,-1);cops.push({x:gx,y:L.f+1,z:gz,guard:1,face:Math.atan2(L.qx,L.qz)});}return;}
    if(kind==="police"){const W=mk(L,4,7,(Q,f,e)=>{
        for(let u=-4;u<=4;u++)for(let w=0;w<=6;w++){const eu=Math.abs(u)===4,ew=w===0||w===6;Q(u,w,f,ID.POLISHEDANDESITE);if(eu||ew)for(let y=f+1;y<=f+4;y++)Q(u,w,y,eu&&ew?ID.LAPISBLOCK:y===f+4?ID.BLUEWOOL:ID.WHITETERRACOTTA);Q(u,w,f+5,ID.SMOOTHSTONE);}
        for(const u of [-3,-2,2,3])for(let y=f+2;y<=f+3;y++)Q(u,0,y,ID.GLASS);door(Q,f,e);
        Q(-1,3,f+6,ID.BLUEGLASS);Q(0,3,f+6,ID.LAMP);Q(1,3,f+6,ID.REDGLASS);   // the light on the roof
        Q(-3,2,f+1,ID.POLISHEDANDESITE);Q(-2,2,f+1,ID.POLISHEDANDESITE);Q(-3,1,f+1,ID.BARREL);Q(-3,5,f+1,ID.CHEST);Q(-2,5,f+1,ID.BOOKSHELF);Q(-3,3,f+1,ID.TV);Q(0,3,f+5,ID.LEDLIGHT);Q(-3,1,f+4,ID.SECURITYCAMERA);
        for(let w=3;w<=5;w++)for(let y=f+1;y<=f+3;y++)Q(1,w,y,ID.IRONBARS);for(let u=1;u<=3;u++)for(let y=f+1;y<=f+3;y++)Q(u,3,y,ID.IRONBARS);Q(3,5,f+1,ID.BED);   // the jail cell
      });const j=W(2,4),o=W(0,-1),c=W(3,-3);police={jail:[j[0],L.f+1,j[1]],out:[o[0],L.f+1,o[1]],car:[c[0],heightAt(c[0],c[1])+1,c[1],Math.atan2(L.ax,L.az)]};
      for(const u of [-1,1]){const [gx,gz]=W(u,-1);cops.push({x:gx,y:L.f+1,z:gz,face:Math.atan2(L.qx,L.qz)});}return;}
    if(kind==="shop"){const W=mk(L,4,7,(Q,f,e)=>{const wl=desert?ID.SANDSTONE:ID.SPRUCEPLANKS;
        for(let u=-4;u<=4;u++)for(let w=0;w<=6;w++){const eu=Math.abs(u)===4,ew=w===0||w===6;Q(u,w,f,ID.BIRCHPLANKS);if(eu||ew)for(let y=f+1;y<=f+4;y++)Q(u,w,y,eu&&ew?corner:wl);Q(u,w,f+5,ID.SMOOTHSTONE);}
        for(const u of [-3,-2,-1,1,2,3])for(let y=f+1;y<=f+3;y++)Q(u,0,y,ID.GLASS);door(Q,f,e);
        for(let u=-4;u<=4;u++)Q(u,-1,f+4,(u&1)?ID.REDWOOL:ID.WHITEWOOL);                           // striped awning
        for(let w=1;w<=5;w++){Q(-3,w,f+1,w%2?ID.BARREL:ID.CHEST);Q(3,w,f+1,ID.BARREL);Q(-3,w,f+2,ID.BARREL);Q(3,w,f+2,w%2?ID.MELON:ID.PUMPKIN);}
        for(let u=-1;u<=1;u++)Q(u,4,f+1,ID.POLISHEDANDESITE);Q(0,3,f+5,ID.LEDLIGHT);Q(-2,5,f+1,ID.HAYBALE);});
      const [x,z]=W(0,2);spawns.splice(Math.min(1,spawns.length),0,[x,L.f+1,z]);work.shop=[spot(W,0,5,L.f+1,0,-1,'desk'),spot(W,2,2,L.f+1,1,0,'work'),spot(W,-2,3,L.f+1,-1,0,'work')];return;}
    if(kind==="park"){const W=mk(L,5,8,(Q,f)=>{for(let u=-5;u<=5;u++)for(let w=0;w<=7;w++){const edge=Math.abs(u)===5||w===0||w===7;Q(u,w,f,u===0&&w<4?ID.PATH:ID.GRASS);
          if(edge&&!(u===0&&w===0))Q(u,w,f+1,ID.HEDGE);else if(!(u===0&&w<4)&&h2(cx+u*7+i,cz+w*5)<.3)Q(u,w,f+1,FL[Math.floor(h2(u+i,w-i)*FL.length)]);}
        for(let y=f+1;y<=f+4;y++)Q(0,5,y,ID.LOG);for(let du=-2;du<=2;du++)for(let dw=-2;dw<=2;dw++)for(let y=f+4;y<=f+6;y++)if(Math.abs(du)+Math.abs(dw)+(y-f-4)<4&&!(du===0&&dw===0&&y<f+5))Q(du,5+dw,y,ID.LEAVES);
        Q(-3,2,f+1,ID.PICNICBLANKET);Q(-3,3,f+1,ID.PICNICBLANKET);Q(3,2,f,ID.WATER);Q(3,3,f,ID.WATER);Q(2,2,f,ID.WATER);Q(3,2,f+1,ID.LILYPAD);});work.park=[spot(W,-2,4,L.f+1,1,0,'work'),spot(W,2,6,L.f+1,0,-1,'work'),spot(W,-1,2,L.f+1,0,1,'work')];return;}
    if(kind==="farm"){const W=mk(L,4,6,(Q,f)=>{for(let u=-4;u<=4;u++)for(let w=0;w<=5;w++){const edge=Math.abs(u)===4||w===0||w===5;Q(u,w,f-1,ID.DIRT);
          if(edge){Q(u,w,f,ID.GRASS);if(!(u===0&&w===0))Q(u,w,f+1,ID.OAKFENCE);}else if(w===3){Q(u,w,f,ID.WATER);}else{Q(u,w,f,ID.FARMLAND);Q(u,w,f+1,[ID.WHEAT,ID.CARROTPLANT,ID.POTATOPLANT,ID.BEETROOTPLANT][(Math.abs(u)+w)%4]);}}});work.farm=[spot(W,-2,2,L.f+1,0,1,'farm'),spot(W,2,4,L.f+1,0,-1,'farm'),spot(W,1,1,L.f+1,1,0,'farm')];return;}
    // a home
    const wall=WALLS[Math.floor(R(400+i)*WALLS.length)],roof=ROOFS[Math.floor(R(420+i)*ROOFS.length)],sofa=SOFAS[Math.floor(R(440+i)*SOFAS.length)];
    const W=mk(L,4,7,(Q,f,e)=>{
      for(let u=-4;u<=4;u++)for(let w=0;w<=6;w++){const eu=Math.abs(u)===4,ew=w===0||w===6;Q(u,w,f,ID.PLANKS);if(eu||ew){for(let y=f+1;y<=f+7;y++)Q(u,w,y,eu&&ew?corner:wall);}else Q(u,w,f+4,ID.PLANKS);Q(u,w,f+8,ID.PLANKS);}
      for(const y of [f+2,f+6]){for(const u of [-2,2])Q(u,0,y,ID.GLASS);for(const u of [-2,0,2])Q(u,6,y,ID.GLASS);for(const w of [2,4]){Q(-4,w,y,ID.GLASS);Q(4,w,y,ID.GLASS);}}Q(0,0,f+6,ID.GLASS);
      door(Q,f,e);for(const u of [-3,-2,2,3])Q(u,-1,f+1,FL[Math.floor(R(460+i*4+u+3)*FL.length)]);
      // downstairs: kitchen, table, bookshelf, sofa and TV
      Q(-3,5,f+1,ID.FURNACE);Q(-2,5,f+1,ID.SMOKER);Q(-1,5,f+1,ID.CRAFTINGTABLE);Q(-3,4,f+1,ID.BARREL);Q(-1,3,f+1,ID.OAKFENCE);Q(-3,1,f+1,ID.BOOKSHELF);
      Q(3,1,f+1,ID.TV);Q(2,5,f+1,sofa);Q(3,5,f+1,sofa);Q(0,3,f+4,ID.LEDLIGHT);
      // the elevator (Space goes up, C goes down)
      Q(3,3,f,ID.ELEVATOR);Q(3,3,f+4,ID.ELEVATOR);
      // upstairs: two bedrooms' worth of beds, a chest, a bookshelf, a plant
      Q(-3,5,f+5,ID.BED);Q(1,5,f+5,ID.BED);Q(-3,1,f+5,ID.CHEST);Q(-1,5,f+5,ID.BOOKSHELF);Q(3,1,f+5,ID.FLOWERPOT);Q(-3,3,f+5,sofa);Q(0,3,f+8,ID.LEDLIGHT);
      // a pointed roof with an overhang
      for(let k=0;k<=4;k++){const lo=-1+k,hi=7-k,y=f+8+k;for(let u=-5;u<=5;u++){Q(u,lo,y,roof);Q(u,hi,y,roof);}if(k)for(let w=lo+1;w<hi;w++){Q(-4,w,y,wall);Q(4,w,y,wall);}}});
    {const f=L.f,q=[L.qx,L.qz],up=(u,w,y)=>{const [x,z]=W(u,w);return {x,y,z};};homes.push({f,q,in:spot(W,0,2,f+1,0,-1,'home'),live:[spot(W,1,3,f+1,1,-2,'home'),spot(W,0,4,f+1,1,-1,'home'),spot(W,-1,1,f+1,1,0,'home'),spot(W,1,1,f+1,1,0,'home')],beds:[up(-3,5,f+5),up(1,5,f+5),up(-3,3,f+5),up(2,5,f+1)]});}
    const [dx,dz]=W(0,0),[ox,oz]=W(0,-1);doors.push([dx,L.f+1,dz,Math.sign(ox-dx),Math.sign(oz-dz)]);spawns.push([ox,L.f+1,oz]);});
  // the streets: paved with a yellow middle line, street lamps along them
  if(big)townBig({S,cx,cz,H0,R,desert,base,corner,signs,cars,FL,work});
  S.push({x0:cx-TE-4,z0:cz-TE-4,x1:cx+TE+4,z1:cz+TE+4,path:true,b:p=>{for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]])for(let t=7;t<=TE;t++){for(let q=-1;q<=1;q++)p(cx+ax*t-az*q,0,cz+az*t+ax*q,q===0&&t%3?ID.YELLOWTERRACOTTA:ID.POLISHEDANDESITE,"surface");
      if(big){for(const q of [-2,2])p(cx+ax*t-az*q,0,cz+az*t+ax*q,ID.SMOOTHSTONE,"surface");if(t===8||t===9||t===35||t===36||t===44||t===45)for(const q of [-1,1])p(cx+ax*t-az*q,0,cz+az*t+ax*q,ID.ROADPAINT,"surface");}
      if(t%8===2){const q=(t%16===2)?2:-2;p(cx+ax*t-az*q,0,cz+az*t+ax*q,ID.LAMP,"lamp");}}
    if(big)townRoads(p,cx,cz);}});
  return {cx,cz,h:H0,S,n:Math.min(8,Math.max(2,doors.length)),doors,desert,spawns,town:true,bankBox,police,cops,big,signs,cars,homes,work};}
// ---- 2026-12-13 (Barbara: "make the towns bigger and parking spots and stuff") ----
// New towns (not ones you had already built in) are much bigger: the four main streets run twice as far with more homes, a ring road
// circles the middle with a parking lane, sidewalks, crosswalks, stop signs, traffic lights and street-name signs, benches and trash cans
// in the square, a bus stop, and the four blocks inside the ring hold a parking lot with parked cars, a school, a fire station (with a red
// truck), and a café next to a gas station. Parked cars are real cars: get in and drive. Each chunk fills in its own part, as before.
const STREETN=["Maple","Oak","Cedar","Willow","Birch","Elm","Aspen","Juniper","Hazel","Poplar","Chestnut","Laurel","Magnolia","Sycamore","Linden","Rowan"];
const TOWN_RING=40;
function townRoads(p,cx,cz){const RG=TOWN_RING;
  for(let s=-RG-1;s<=RG+1;s++)for(const [ax,az] of [[1,0],[0,1]])for(const sg of [-1,1]){
    // the ring road: (s, ±RG) and (±RG, s)
    const X=(o,q)=>ax?cx+s:cx+sg*(RG+q),Z=(o,q)=>ax?cz+sg*(RG+q):cz+s;
    for(let q=-1;q<=1;q++)p(X(s,q),0,Z(s,q),q===0&&s%3?ID.YELLOWTERRACOTTA:ID.POLISHEDANDESITE,"surface");
    if(Math.abs(s)<=RG-4){for(const q of [-3,-2])p(X(s,q),0,Z(s,q),Math.abs(s)%6===0||Math.abs(s)<4?ID.ROADPAINT:ID.ASPHALT,"surface");p(X(s,-4),0,Z(s,-4),ID.SMOOTHSTONE,"surface");}
    if(Math.abs(s)%10===5)p(X(s,2),0,Z(s,2),ID.LAMP,"lamp");}
  // stop signs where the main streets meet the ring, traffic lights where they leave the square
  for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]]){const at=(t,q)=>[cx+ax*t-az*q,cz+az*t+ax*q];
    {const [x,z]=at(RG-5,2);p(x,1,z,ID.IRONBARS,"deco");p(x,2,z,ID.STOPSIGN,"deco");}
    {const [x,z]=at(RG+5,-2);p(x,1,z,ID.IRONBARS,"deco");p(x,2,z,ID.STOPSIGN,"deco");}
    {const [x,z]=at(7,-2);p(x,1,z,ID.IRONBARS,"deco");p(x,2,z,ID.IRONBARS,"deco");p(x,3,z,ID.TRAFFICLIGHT,"deco");}}}
function townBig(o){const {S,cx,cz,H0,R,desert,base,corner,signs,cars,FL,work}=o,RG=TOWN_RING;
  const k0=Math.floor(R(600)*STREETN.length),nm=[0,1,2,3,4].map(i=>STREETN[(k0+i*3)%STREETN.length]);
  const SUF=["Street","Avenue","Road","Lane"],DIRS=[[1,0],[-1,0],[0,1],[0,-1]],main=DIRS.map((d,i)=>nm[i]+" "+SUF[i]),ring=nm[4]+" Ring";
  const fOf=(vx,vz)=>{const i=[[0,-1],[1,0],[0,1],[-1,0]].findIndex(v=>v[0]===vx&&v[1]===vz);return (i+2)%4;};   // sign facing that way
  // street-name signs: at the start of every main street and where it meets the ring
  DIRS.forEach(([ax,az],i)=>{const at=(t,q)=>[cx+ax*t-az*q,cz+az*t+ax*q];
    {const [x,z]=at(7,2);signs.push({x,z,f:fOf(az,-ax),text:"🛣 "+main[i]});}
    {const [x,z]=at(RG-4,-2);signs.push({x,z,f:fOf(-az,ax),text:main[i]+"\n× "+ring});}});
  S.push({x0:cx-RG-6,z0:cz-RG-6,x1:cx+RG+6,z1:cz+RG+6,path:true,b:p=>{for(const g of signs)if(g.y===undefined)p(g.x,1,g.z,ID.SIGN,"deco");
    // a bus stop on the first street, in the gap between the first two homes
    {const [ax,az]=DIRS[0],at=(t,q)=>[cx+ax*t-az*q,cz+az*t+ax*q];for(const t of [22,23]){const [x,z]=at(t,3);p(x,1,z,ID.GLASS,"deco");p(x,2,z,ID.GLASS,"deco");p(x,3,z,ID.SMOOTHSTONE,"deco");const [x2,z2]=at(t,2);p(x2,3,z2,ID.SMOOTHSTONE,"deco");}
      const [bx,bz]=at(22,2);p(bx,1,bz,ID.BENCH,"deco");}}});
  {const [ax,az]=DIRS[0],[x,z]=[cx+ax*23-az*2,cz+az*23+ax*2];signs.push({x,z,f:fOf(az,-ax),text:"🚌 BUS STOP\n"+main[0]});}
  // benches, trash cans and a mailbox in the square
  S.push({x0:cx-6,z0:cz-6,x1:cx+6,z1:cz+6,b:p=>{const y=H0+1;for(const [a,b] of [[-1,-5],[1,-5],[-1,5],[1,5],[-5,-1],[-5,1],[5,-1],[5,1]])p(cx+a,y,cz+b,ID.BENCH);
      for(const [a,b] of [[2,-5],[-2,5],[5,2],[-5,-2]])p(cx+a,y,cz+b,ID.TRASHCAN);p(cx-2,y,cz-5,ID.MAILBOX);}});
  // the four blocks inside the ring
  const kinds=["parking","school","fire","cafe"],Qs=[[1,1],[-1,1],[1,-1],[-1,-1]];for(let i=3;i>0;i--){const j=Math.floor(R(700+i)*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
  Qs.forEach(([sx,sz],qi)=>{const kind=kinds[qi],f=heightAt(cx+sx*24,cz+sz*24);if(f<=SEA||Math.abs(f-H0)>5)return;
    const XY=(u,w)=>[cx+sx*(13+u),cz+sz*(13+w)],a=XY(0,0),b=XY(22,22),cen=(u0,u1,w0,w1)=>{const p0=XY(u0,w0),p1=XY(u1,w1);return [(p0[0]+p1[0])/2+.5,(p0[1]+p1[1])/2+.5];};
    const front=fOf(0,sz),yaw0=Math.atan2(0,sz),su=kind==="parking"||kind==="fire"?1:11;
    if(work){const sp=(u,w,fu,fw,act)=>{const [x,z]=XY(u,w),[a,b]=XY(u+fu,w+fw);return {x,y:f+1,z,yaw:Math.atan2(-(a-x),-(b-z)),act};};   // where people work and learn here
      if(kind==="school"){work.school=[sp(11,5,0,1,'teach')];work.desks=[];for(let u=4;u<=18;u+=3)for(const w of [9,12,15])work.desks.push(sp(u,w,0,-1,'learn'));}
      else if(kind==="fire")work.fire=[sp(10,12,0,1,'work'),sp(14,10,1,0,'work'),sp(7,8,0,1,'stand')];
      else if(kind==="cafe")work.cafe=[sp(5,9,0,1,'desk'),sp(17,8,0,1,'stand'),sp(4,12,1,0,'work')];}
    S.push({x0:Math.min(a[0],b[0]),z0:Math.min(a[1],b[1]),x1:Math.max(a[0],b[0]),z1:Math.max(a[1],b[1]),b:p=>{const Q=(u,w,y,bb,m)=>{const [x,z]=XY(u,w);p(x,y,z,bb,m);};
      for(let u=0;u<=22;u++)for(let w=0;w<=22;w++){for(let y=f-1;y>f-7;y--)Q(u,w,y,base,1);for(let y=f+1;y<f+15;y++)Q(u,w,y,0);Q(u,w,f,ID.GRASS);}
      Q(su,22,f+1,ID.SIGN);
      const box=(u0,u1,w0,w1,h,wall,roof,floor)=>{for(let u=u0;u<=u1;u++)for(let w=w0;w<=w1;w++){Q(u,w,f,floor);const e=u===u0||u===u1||w===w0||w===w1;if(e)for(let y=f+1;y<f+h;y++)Q(u,w,y,(u===u0||u===u1)&&(w===w0||w===w1)?corner:wall);Q(u,w,f+h,roof);}};
      const lampPost=(u,w)=>{for(let y=f+1;y<=f+3;y++)Q(u,w,y,ID.IRONBARS);Q(u,w,f+4,ID.LAMP);};
      if(kind==="parking"){for(let u=1;u<=21;u++)for(let w=1;w<=22;w++)Q(u,w,f,ID.ASPHALT);
        for(let k=0;k<=7;k++){const u=1+k*3;if(u>21)break;for(let w=2;w<=7;w++)Q(u,w,f,ID.ROADPAINT);for(let w=14;w<=19;w++)Q(u,w,f,ID.ROADPAINT);}
        for(let u=1;u<=21;u++){Q(u,2,f,ID.ROADPAINT);Q(u,19,f,ID.ROADPAINT);}
        for(let u=0;u<=22;u++){Q(u,0,f+1,ID.HEDGE);}for(let w=0;w<=22;w++){Q(0,w,f+1,ID.HEDGE);Q(22,w,f+1,ID.HEDGE);}
        lampPost(0,0);lampPost(22,0);lampPost(11,11);Q(10,11,f+1,ID.TRASHCAN);}
      else if(kind==="school"){box(1,21,3,17,6,desert?ID.SANDSTONE:ID.WHITETERRACOTTA,ID.SMOOTHSTONE,ID.BIRCHPLANKS);
        for(const w of [6,9,12,15])for(const u of [1,21])for(let y=f+2;y<=f+4;y++)Q(u,w,y,ID.GLASS);for(const u of [4,7,15,18])for(let y=f+2;y<=f+4;y++)Q(u,17,y,ID.GLASS);
        for(const u of [10,11,12])for(let y=f+1;y<=f+3;y++)Q(u,17,y,0);for(let u=6;u<=16;u++)for(let y=f+2;y<=f+3;y++)Q(u,3,y,ID.BLACKWOOL);
        for(let u=4;u<=18;u+=3)for(const w of [7,10,13]){Q(u,w,f+1,ID.CRAFTINGTABLE);Q(u,w+1,f+1,ID.BENCH);}Q(2,4,f+1,ID.BOOKSHELF);Q(20,4,f+1,ID.BOOKSHELF);Q(11,10,f+5,ID.LEDLIGHT);
        Q(11,10,f+7,ID.BELL);for(let u=2;u<=6;u++)for(let w=19;w<=21;w++)Q(u,w,f,ID.SAND);Q(17,20,f+1,ID.BENCH);Q(19,20,f+1,ID.TRASHCAN);lampPost(0,22);}
      else if(kind==="fire"){box(3,19,4,18,6,ID.BRICK,ID.SMOOTHSTONE,ID.SMOOTHSTONE);for(let u=3;u<=19;u++)Q(u,18,f+6,ID.REDWOOL);
        for(const [u0,u1] of [[5,8],[11,14]])for(let u=u0;u<=u1;u++)for(let y=f+1;y<=f+3;y++)Q(u,18,y,0);for(let u=4;u<=18;u++)for(let w=19;w<=22;w++)Q(u,w,f,ID.SMOOTHSTONE);
        for(let u=17;u<=19;u++)for(let w=4;w<=6;w++)for(let y=f+6;y<=f+9;y++)if(u===17||u===19||w===4||w===6||y===f+9)Q(u,w,y,ID.BRICK);Q(18,5,f+8,ID.BELL);Q(10,10,f+5,ID.LEDLIGHT);Q(16,8,f+1,ID.BARREL);Q(4,6,f+1,ID.CHEST);lampPost(1,21);}
      else{// café on the left, gas station on the right
        box(1,9,8,16,5,ID.BIRCHPLANKS,ID.SPRUCEPLANKS,ID.PLANKS);for(let u=2;u<=8;u++)for(let y=f+1;y<=f+3;y++)Q(u,16,y,u===5&&y<f+3?0:ID.GLASS);for(let u=1;u<=9;u++)Q(u,17,f+4,(u&1)?ID.ORANGEWOOL:ID.WHITEWOOL);
        for(let u=2;u<=7;u++)Q(u,10,f+1,ID.POLISHEDANDESITE);Q(3,13,f+1,ID.BENCH);Q(6,13,f+1,ID.BENCH);Q(5,12,f+4,ID.LEDLIGHT);for(const u of [2,6]){Q(u,19,f+1,ID.BENCH);Q(u+1,19,f+1,ID.BARREL);}Q(9,19,f+1,ID.TRASHCAN);Q(0,18,f+1,ID.MAILBOX);
        for(let u=12;u<=22;u++)for(let w=6;w<=22;w++)Q(u,w,f,ID.ASPHALT);for(const [u,w] of [[13,11],[21,11],[13,17],[21,17]])for(let y=f+1;y<=f+4;y++)Q(u,w,y,ID.IRONBARS);
        for(let u=13;u<=21;u++)for(let w=11;w<=17;w++)Q(u,w,f+5,ID.SMOOTHSTONE);for(let u=13;u<=21;u++){Q(u,11,f+5,ID.REDWOOL);Q(u,17,f+5,ID.REDWOOL);}Q(17,14,f+4,ID.LEDLIGHT);
        for(const u of [15,19])Q(u,14,f+1,ID.FUELPUMP);box(14,20,1,5,4,ID.WHITETERRACOTTA,ID.SMOOTHSTONE,ID.SMOOTHSTONE);for(let u=15;u<=19;u++)for(let y=f+1;y<=f+2;y++)Q(u,5,y,u===17&&y===f+1?0:ID.GLASS);Q(17,5,f+2,0);}}});
    // signs and parked cars for this block (made when you come near)
    const T={parking:"🅿 PARKING",school:"🏫 SCHOOL",fire:"🚒 FIRE STATION",cafe:"☕ CAFÉ   ⛽ GAS"}[kind];{const [x,z]=XY(su,22);signs.push({x,z,y:f+1,f:front,text:T+"\n"+ring});}
    if(kind==="parking"){for(let k=0;k<7;k++)for(const [w0,w1,yw] of [[3,6,0],[15,18,Math.PI]]){if(R(800+k*7+w0)>.5)continue;const u0=2+k*3;if(u0+1>21)continue;const [x,z]=cen(u0,u0+1,w0,w1);cars.push({x,z,y:f+1,yaw:yaw0+yw});}}
    if(kind==="fire"){const [x,z]=cen(6,7,11,15);cars.push({x,z,y:f+1,yaw:yaw0,fire:1});}
    if(kind==="cafe"){const [x,z]=cen(17,17,12,15);if(R(901)<.6)cars.push({x,z,y:f+1,yaw:yaw0+Math.PI/2});}});
  // cars parked along the ring road's parking lane
  for(let k=0;k<8;k++){if(R(950+k)>.45)continue;const side=k%4,s=-RG+8+Math.floor(R(960+k)*(2*RG-16)),[ax,sg]=[[1,1],[1,-1],[0,1],[0,-1]][side];
    const x=ax?cx+s+.5:cx+sg*(RG-2.5)+.5,z=ax?cz+sg*(RG-2.5)+.5:cz+s+.5,y=heightAt(Math.floor(x),Math.floor(z))+1;cars.push({x,z,y,yaw:ax?Math.PI/2:0});}}
// when you come near a big town: put up its street signs and park its cars (cars you drive off with become yours)
function townWake(v){if(!v.big)return;for(const g of v.signs){let y=g.y;if(y===undefined){const h=heightAt(g.x,g.z);for(let yy=h+4;yy>=h-2;yy--)if(get(g.x,yy,g.z)===ID.SIGN){y=yy;break;}}if(y===undefined||get(g.x,y,g.z)!==ID.SIGN)continue;
    const k=pk(g.x,y,g.z);if(!SIGNS[k]){SIGNS[k]={k,f:g.f,text:g.text};signMesh(SIGNS[k]);}}
  if(!v.pcars){v.pcars=[];const taken=vilDead(v);v.cars.forEach((c,i)=>{if(taken.includes(200+i))return;let y=c.y;for(let k=0;k<4&&solid(get(Math.floor(c.x),Math.floor(y),Math.floor(c.z)));k++)y++;
      const b=addBoat(c.x,y,c.z,c.yaw,2);b.town=2;b.tcar=i;b.tv=v;if(!c.fire){const hues=[0x2a7ad0,0x30a050,0xf2f2f2,0x202020,0xe0c020,0x8040c0,0xd02a2a];const col=hues[Math.floor(h2(v.cx+i,v.cz-i)*hues.length)];
        b.g.traverse(m=>{if(m.material&&m.material.color&&m.material.color.getHex()===0xd02a2a)m.material.color.setHex(col);});}v.pcars.push(b);});}}
function townSleep(v){if(!v.pcars)return;for(const b of v.pcars)if(BOATS.includes(b)&&b.town===2&&!(P.ride&&P.ride.b===b))removeBoat(b);v.pcars=null;}
function townCarTick(){if(P.ride&&P.ride.b&&P.ride.b.town===2){const b=P.ride.b,v=b.tv;b.town=0;if(v){const kk=vilKey(v),M=META[kk]=META[kk]||{};M.vdead=M.vdead||[];if(!M.vdead.includes(200+b.tcar))M.vdead.push(200+b.tcar);if(v.pcars)v.pcars=v.pcars.filter(q=>q!==b);}toast("🚗 You took a parked car — it's yours now!",2000);saveSoon();}}

// ---------------- chunks ----------------
const BANDS=[ID.TERRACOTTA,ID.ORANGETERRACOTTA,ID.TERRACOTTA,ID.YELLOWTERRACOTTA,ID.WHITETERRACOTTA,ID.BROWNTERRACOTTA,ID.ORANGETERRACOTTA,ID.TERRACOTTA,ID.WHITETERRACOTTA];
let DIM=0;   // 0 = the normal world, 1 = the Underworld
const CHUNKS=new Map(),EDITS={};const WPRE=["","n","s"],ck=(cx,cz)=>WPRE[DIM]+cx+","+cz,pk=(x,y,z)=>WPRE[DIM]+x+","+y+","+z,I=(x,y,z)=>x+z*CS+y*CS*CS;
// the new trees: tall jungle trees, flat-topped acacias, wide swamp oaks and pink cherry trees
const ravAt=(x,y,z)=>Math.abs(vn(x/70+40,z/70-90)-.5)<.012+.006*Math.sin(y*.3)+(y>40?0:.004);
function bigTree(kind,wx,wz,h,X0,Z0,d){const put=(px,py,pz,b,soft)=>{px-=X0;pz-=Z0;if(px<0||pz<0||px>=CS||pz>=CS||py<1||py>=CH)return;const k=I(px,py,pz);if(soft&&d[k]&&!BL[d[k]].plant)return;d[k]=b;};
  const R=k=>h2(wx*3+k,wz*5-k);const blob=(cx,cy,cz,rx,ry,L)=>{for(let dy=-ry;dy<=ry;dy++)for(let dz=-rx;dz<=rx;dz++)for(let dx=-rx;dx<=rx;dx++){const q=(dx*dx+dz*dz)/(rx*rx+.5)+(dy*dy)/(ry*ry+.5);if(q<=1&&!(q>.75&&h2(cx+dx+dy,cz+dz)<.4))put(cx+dx,cy+dy,cz+dz,L,true);}};
  if(kind==="jungle"&&wildTerrain&&h<=SEA+4){
    const stem=5+Math.floor(R(4)*3);
    for(let j=1;j<=stem;j++)put(wx,h+j,wz,ID.JUNGLELOG);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let j=0;j<4;j++)
      put(wx+a*j,h+stem+1-(j===3?1:0),wz+b*j,ID.JUNGLELEAVES,true);
  }else if(kind==="jungle"){const th=8+Math.floor(R(1)*6);blob(wx,h+th,wz,3,2,ID.JUNGLELEAVES);for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.JUNGLELOG);if(wildTerrain&&R(3)<.38)for(let j=1;j<6;j++)put(wx-2,h+th-j,wz,ID.GLOWBERRYVINE,true);if(R(2)<.5)blob(wx+2,h+th-4,wz,1,1,ID.JUNGLELEAVES);}
  else if(kind==="acacia"){const th=4+Math.floor(R(1)*2),sx=R(2)<.5?1:-1,sz=R(3)<.5?1:-1;for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.ACACIALOG);put(wx+sx,h+th+1,wz+sz,ID.ACACIALOG);put(wx+2*sx,h+th+2,wz+2*sz,ID.ACACIALOG);
    const tx=wx+2*sx,tz=wz+2*sz,ty=h+th+3;for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){if(Math.abs(dx)+Math.abs(dz)>4)continue;put(tx+dx,ty,tz+dz,ID.ACACIALEAVES,true);if(Math.abs(dx)+Math.abs(dz)<=1)put(tx+dx,ty+1,tz+dz,ID.ACACIALEAVES,true);}}
  else if(kind==="swamp"){const th=4+Math.floor(R(1)*2);blob(wx,h+th,wz,3,1,ID.LEAVES);for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.LOG);}
  else if(kind==="cherry"){const th=4+Math.floor(R(1)*2);blob(wx,h+th+1,wz,3,2,ID.CHERRYLEAVES);for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.CHERRYLOG);if(R(7)<.15)put(wx,h+th-1,wz+1,ID.BEEHIVE);if(R(4)<.5){put(wx+1,h+th-1,wz,ID.CHERRYLOG);blob(wx+3,h+th,wz,2,1,ID.CHERRYLEAVES);}}
  put(wx,h,wz,ID.DIRT);}
// amethyst geodes: a hollow ball of calcite and amethyst deep in the stone, with glittering crystals inside (one may sit in each 48×48 square)
function geodes(cx,cz,d){const X0=cx*CS,Z0=cz*CS;for(let gx=Math.floor((X0-8)/48);gx<=Math.floor((X0+CS+8)/48);gx++)for(let gz=Math.floor((Z0-8)/48);gz<=Math.floor((Z0+CS+8)/48);gz++){
    if(h2(gx*13+1,gz*7-2)>.45)continue;const ox=gx*48+8+Math.floor(h2(gx,gz+1)*32),oz=gz*48+8+Math.floor(h2(gx+1,gz)*32),oy=10+Math.floor(h2(gx-3,gz+3)*22),R=4+h2(gx+9,gz)*1.6;if(oy>heightAt(ox,oz)-12)continue;
    for(let y=Math.floor(oy-R-1);y<=oy+R+1;y++)for(let z=Math.max(Z0,Math.floor(oz-R-1));z<=Math.min(Z0+CS-1,oz+R+1);z++)for(let x=Math.max(X0,Math.floor(ox-R-1));x<=Math.min(X0+CS-1,ox+R+1);x++){
      const dd=Math.hypot(x-ox,(y-oy)*1.1,z-oz);if(dd>R+.4||y<2)continue;const k=I(x-X0,y,z-Z0);d[k]=dd<R-2?0:dd<R-1?ID.AMETHYSTBLOCK:ID.CALCITE;}
    for(let y=Math.floor(oy-R);y<=oy+R;y++)for(let z=Math.max(Z0,Math.floor(oz-R));z<=Math.min(Z0+CS-1,oz+R);z++)for(let x=Math.max(X0,Math.floor(ox-R));x<=Math.min(X0+CS-1,ox+R);x++){
      const k=I(x-X0,y,z-Z0);if(d[k]===0&&y>1&&d[I(x-X0,y-1,z-Z0)]===ID.AMETHYSTBLOCK&&h3(x,y,z)<.35)d[k]=ID.AMETHYSTCLUSTER;}}}
// ---------------- structures (2026-12-01): desert pyramids, mineshafts and shipwrecks — only in land that is new to your world ----------------
const GENCH={},TREASURES={};
function findTreasure(key){const [sx,,sz]=key.replace(/^[ns]/,"").split(",").map(Number);for(let r=40;r<500;r+=16)for(let a=0;a<16;a++){const x=Math.round(sx+Math.cos(a/16*6.283+r)*r),z=Math.round(sz+Math.sin(a/16*6.283+r)*r),h=heightAt(x,z);
    if((h===SEA+1||h===SEA+2)&&biome(x,z)!=="snow"&&!oldLand(x,z)){const k=pk(x,h-1,z);set(x,h-1,z,ID.CHEST);TREASURES[k]=true;return {x,z};}}return null;}   // chests made by the world: where they are and what sort of treasure they hold
function pyrIn(rx,rz){if(h2(rx*41+7,rz*13-3)>.45)return null;const cx=rx*160+30+Math.floor(h2(rx,rz+8)*100),cz=rz*160+30+Math.floor(h2(rx+8,rz)*100);if(biome(cx,cz)!=="desert"||oldLand(cx,cz))return null;const y=heightAt(cx,cz);if(y<=SEA+1)return null;return {cx,cz,y};}
function mineIn(rx,rz){if(h2(rx*17-5,rz*29+11)>.45)return null;const cx=rx*128+24+Math.floor(h2(rx+3,rz)*80),cz=rz*128+24+Math.floor(h2(rx,rz+3)*80);if(oldLand(cx,cz))return null;const y=16+Math.floor(h2(rx-4,rz)*14);if(y>heightAt(cx,cz)-10)return null;
  return {cx,cz,y,lx:22+Math.floor(h2(rx,rz-6)*20),lz:22+Math.floor(h2(rx-6,rz)*20)};}
function shipIn(rx,rz){if(h2(rx*23+1,rz*31-7)>.4)return null;const cx=rx*128+20+Math.floor(h2(rx+5,rz-1)*88),cz=rz*128+20+Math.floor(h2(rx-1,rz+5)*88);if(oldLand(cx,cz))return null;const y=heightAt(cx,cz);if(y>SEA-5)return null;return {cx,cz,y:y+1};}
function structures(cx,cz,d){const X0=cx*CS,Z0=cz*CS,put=(x,y,z,b,mode)=>{x-=X0;z-=Z0;if(x<0||z<0||x>=CS||z>=CS||y<1||y>=CH)return false;const k=I(x,y,z);if(mode==="soft"&&d[k]&&!BL[d[k]].plant&&!BL[d[k]].water)return false;d[k]=b;return true;};
  const chest=(x,y,z,kind)=>{if(put(x,y,z,ID.CHEST))GENCH[pk(x,y,z)]=kind;};
  for(let rx=Math.floor((X0-20)/160);rx<=Math.floor((X0+CS+20)/160);rx++)for(let rz=Math.floor((Z0-20)/160);rz<=Math.floor((Z0+CS+20)/160);rz++){const pyr=pyrIn(rx,rz);if(!pyr)continue;const {cx:px,cz:pz,y:py}=pyr;
    for(let L=0;L<=10;L++){const hs=10-L;for(let dx=-hs;dx<=hs;dx++)for(let dz=-hs;dz<=hs;dz++){const ring=Math.abs(dx)===hs||Math.abs(dz)===hs;let b=ID.SANDSTONE;
        if(L===0&&ring&&(dx+dz)%3===0)b=ID.ORANGETERRACOTTA;if(L>=1&&L<=5&&Math.abs(dx)<=4&&Math.abs(dz)<=4)b=0;if(L>=1&&L<=3&&Math.abs(dx)<=1&&dz>=4)b=0;put(px+dx,py+L,pz+dz,b);}}
    for(let dx=-10;dx<=10;dx++)for(let dz=-10;dz<=10;dz++)for(let y=py-3;y<py;y++)put(px+dx,y,pz+dz,ID.SANDSTONE,"soft");
    for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,2]])put(px+a,py,pz+b,ID.ORANGETERRACOTTA);put(px,py,pz,ID.LAPISBLOCK);
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)if(dx*dz!==0&&h3(px+dx,py,pz+dz)<.12)put(px+dx,py,pz+dz,ID.SUSPICIOUSSAND);   // old dig sites in the floor: brush them!
    // the secret room under the blue block: a shaft with a ladder, four chests — and a pressure plate on top of TNT. Careful!
    for(let y=py-12;y<py;y++)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const inside=Math.abs(dx)<=2&&Math.abs(dz)<=2&&y>=py-11&&y<=py-8;const shaft=dx===0&&dz===0&&y>py-8;put(px+dx,y,pz+dz,inside||shaft?0:ID.SANDSTONE);}
    for(let y=py-10;y<py;y++)put(px,y,pz,LADDERV[0]);put(px,py-12,pz,ID.TNT);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])put(px+a,py-12,pz+b,ID.TNT);put(px,py-11,pz,ID.PRESSUREPLATE);
    for(const [a,b] of [[-2,0],[2,0],[0,-2],[0,2]])chest(px+a,py-11,pz+b,"pyramid");}
  for(let rx=Math.floor((X0-50)/128);rx<=Math.floor((X0+CS+50)/128);rx++)for(let rz=Math.floor((Z0-50)/128);rz<=Math.floor((Z0+CS+50)/128);rz++){const mn=mineIn(rx,rz);if(!mn)continue;const {cx:mx,cz:mz,y:my}=mn;
    const tunnel=(alongX,len)=>{for(let a=-len;a<=len;a++)for(let w=-1;w<=1;w++){const x=alongX?mx+a:mx+w,z=alongX?mz+w:mz+a;if(x<X0||x>=X0+CS||z<Z0||z>=Z0+CS)continue;
        for(let y=my;y<my+3;y++)put(x,y,z,0);if(!solid(d[I(x-X0,my-1,z-Z0)]))put(x,my-1,z,ID.PLANKS);const r=h3(x,my,z);
        if(a%4===0&&w!==0){put(x,my,z,ID.OAKFENCE);put(x,my+1,z,ID.OAKFENCE);}if(a%4===0)put(x,my+2,z,ID.PLANKS);else if(r<.05&&w!==0)put(x,my+2,z,ID.COBWEB);
        if(w===0&&r>.25&&Math.abs(a)>1)put(x,my,z,ID.RAIL);if(w===0&&a%12===6)put(x,my,z,ID.TORCH);}};tunnel(true,mn.lx);tunnel(false,mn.lz);
    chest(mx+mn.lx-2,my,mz+1,"mine");chest(mx-1,my,mz-mn.lz+3,"mine");}
  for(let rx=Math.floor((X0-20)/128);rx<=Math.floor((X0+CS+20)/128);rx++)for(let rz=Math.floor((Z0-20)/128);rz<=Math.floor((Z0+CS+20)/128);rz++){const sh=shipIn(rx,rz);if(!sh)continue;const {cx:sx,cz:sz,y:sy}=sh;
    for(let a=-7;a<=6;a++){const w=Math.abs(a)>=5?1:2;for(let b=-w;b<=w;b++){const x=sx+a,z=sz+b,side=Math.abs(b)===w,r=h3(x,sy,z);put(x,sy,z,ID.SPRUCEPLANKS);
        for(let y=sy+1;y<=sy+3;y++){if(side||Math.abs(a)===7||a===6)put(x,y,z,r<.22&&y>sy+1?ID.WATER:(y===sy+3?ID.PLANKS:ID.SPRUCEPLANKS));else put(x,y,z,ID.WATER);}
        if(!side&&a<2&&r>.4)put(x,sy+3,z,ID.SPRUCEPLANKS);}}
    for(let y=sy+1;y<Math.min(SEA+4,sy+10);y++)put(sx,y,sz,ID.SPRUCELOG);chest(sx-4,sy+1,sz,"ship");chest(sx+3,sy+1,sz,"shipmap");}
  moreStructures(X0,Z0,put,chest);v40Gen(X0,Z0,d);v41Gen(X0,Z0,d);v42Gen(X0,Z0,d);v47Gen(X0,Z0,d);}
// ---- 2026-12-02 v14: dungeons (a monster cage and chests deep underground), bandit towers, desert wells ----
const CAGES={},CAGEK=["shambler","archer","spider"];
function dunIn(rx,rz){if(h2(rx*19+3,rz*37-1)>.5)return null;const cx=rx*64+10+Math.floor(h2(rx+2,rz-7)*44),cz=rz*64+10+Math.floor(h2(rx-7,rz+2)*44);if(oldLand(cx,cz))return null;const y=8+Math.floor(h2(rx+11,rz)*16);if(y>heightAt(cx,cz)-10)return null;return {cx,cz,y,kind:CAGEK[Math.floor(h2(rx,rz+13)*3)%3]};}
function towerIn(rx,rz){const k="t"+rx+","+rz;if(VCACHE.has(k))return VCACHE.get(k);let t=null;
  if(h2(rx*29-9,rz*11+5)<.5){const cx=rx*176+30+Math.floor(h2(rx+4,rz+9)*116),cz=rz*176+30+Math.floor(h2(rx+9,rz+4)*116),b=biome(cx,cz),y=heightAt(cx,cz);
    if((b==="plains"||b==="savanna"||b==="forest")&&y>SEA+1&&y<60&&!oldLand(cx,cz)&&!nearVillage(cx,cz,70))t={cx,cz,y};}VCACHE.set(k,t);return t;}
function wellIn(rx,rz){if(h2(rx*7+13,rz*43-2)>.4)return null;const cx=rx*96+20+Math.floor(h2(rx-2,rz+6)*56),cz=rz*96+20+Math.floor(h2(rx+6,rz-2)*56);if(biome(cx,cz)!=="desert"||oldLand(cx,cz))return null;const y=heightAt(cx,cz);if(y<=SEA+1)return null;return {cx,cz,y};}
function templeIn(rx,rz){if(h2(rx*31+2,rz*17-9)>.5)return null;const cx=rx*160+24+Math.floor(h2(rx+1,rz+12)*112),cz=rz*160+24+Math.floor(h2(rx+12,rz+1)*112);if(biome(cx,cz)!=="jungle"||oldLand(cx,cz))return null;const y=heightAt(cx,cz);if(y<=SEA+1||y>62)return null;return {cx,cz,y};}
function iglooIn(rx,rz){if(h2(rx*13-4,rz*23+8)>.45)return null;const cx=rx*128+20+Math.floor(h2(rx+7,rz-3)*88),cz=rz*128+20+Math.floor(h2(rx-3,rz+7)*88);if(biome(cx,cz)!=="snow"||oldLand(cx,cz))return null;const y=heightAt(cx,cz);if(y<=SEA+1||y>58)return null;return {cx,cz,y};}
function moreStructures2(X0,Z0,put,chest){
  for(let rx=Math.floor((X0-10)/160);rx<=Math.floor((X0+CS+10)/160);rx++)for(let rz=Math.floor((Z0-10)/160);rz<=Math.floor((Z0+CS+10)/160);rz++){const tp=templeIn(rx,rz);if(!tp)continue;const {cx,cz,y}=tp,MC=(x,yy,z)=>h3(x,yy,z)<.45?ID.MOSSYCOBBLESTONE:ID.COBBLESTONE;
    for(let dx=-7;dx<=7;dx++)for(let dz=-8;dz<=8;dz++)for(let yy=y+1;yy<=y+16;yy++)put(cx+dx,yy,cz+dz,0);
    for(let dx=-5;dx<=5;dx++)for(let dz=-6;dz<=6;dz++){const ax=Math.abs(dx),az=Math.abs(dz),x=cx+dx,z=cz+dz;for(let yy=y-4;yy<y;yy++)put(x,yy,z,MC(x,yy,z),"soft");put(x,y,z,MC(x,y,z));
      for(let yy=y+1;yy<=y+11;yy++){let b=0;
        if(yy<=y+4){if(ax===5||az===6||(ax===1&&dz>=-5&&dz<=-1))b=MC(x,yy,z);}else if(yy===y+5)b=MC(x,yy,z);
        else if(yy<=y+8){if(ax<=3&&az<=4&&(ax===3||az===4))b=MC(x,yy,z);}else if(yy===y+9&&ax<=3&&az<=4)b=MC(x,yy,z);
        if(dz===-6&&dx===0&&yy<=y+2)b=0;if(yy===y+7&&((dx===0&&az===4)||(dz===0&&ax===3)))b=0;put(x,yy,z,b);}}
    // the trap: two pressure plates in the corridor, each next to a dispenser full of arrows
    const dsp=(x,yy,z,f)=>{if(put(x,yy,z,ID.DISPENSER)){const k=pk(x,yy,z);META[k]={f};RS[k]=[x,yy,z];GENDISP[k]=1;}};
    put(cx,y+1,cz-3,ID.PRESSUREPLATE);put(cx,y+1,cz-2,ID.PRESSUREPLATE);dsp(cx+1,y+1,cz-3,3);dsp(cx-1,y+1,cz-2,1);
    chest(cx+3,y+1,cz+4,"temple");chest(cx-3,y+1,cz+4,"temple");chest(cx,y-1,cz+3,"temple");put(cx-3,y+1,cz,ID.TORCH);put(cx+3,y+1,cz,ID.TORCH);}
  for(let rx=Math.floor((X0-8)/128);rx<=Math.floor((X0+CS+8)/128);rx++)for(let rz=Math.floor((Z0-8)/128);rz<=Math.floor((Z0+CS+8)/128);rz++){const ig=iglooIn(rx,rz);if(!ig)continue;const {cx,cz,y}=ig;
    for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++)for(let yy=y+1;yy<=y+14;yy++)put(cx+dx,yy,cz+dz,0);   // clear the trees away first
    for(let dx=-5;dx<=5;dx++)for(let dz=-5;dz<=5;dz++){const x=cx+dx,z=cz+dz,r2=dx*dx+dz*dz;if(r2<=25)put(x,y,z,ID.SNOWBLOCK);for(let yy=y+1;yy<=y+6;yy++){const e=r2/20.25+((yy-y)/5.6)**2,i=r2/12.25+((yy-y)/4.4)**2;if(e<1)put(x,yy,z,i>=1?ID.SNOWBLOCK:0);}}
    for(const dz of [-4,-5])for(const yy of [y+1,y+2])put(cx,yy,cz+dz,0);put(cx+4,y+2,cz,ID.ICE);put(cx-4,y+2,cz,ID.ICE);
    put(cx+1,y+1,cz+2,ID.BED);put(cx-2,y+1,cz+1,ID.CRAFTINGTABLE);put(cx-2,y+1,cz-1,ID.FURNACE);put(cx+2,y+1,cz-1,ID.LANTERN);put(cx,y+1,cz,ID.REDCARPET);
    // the secret: a trapdoor in the floor, a ladder down to a hidden stone room
    put(cx,y,cz+1,ID.TRAPDOOR);for(let yy=y-11;yy<y;yy++){put(cx,yy,cz+1,LADDERV[2]);put(cx,yy,cz+2,ID.STONEBRICKS);}
    for(let dx=-4;dx<=4;dx++)for(let dz=-3;dz<=5;dz++)for(let yy=y-12;yy<=y-8;yy++){if(dx===0&&dz===1&&yy>y-12)continue;if(dx===0&&dz===2&&yy>y-12)continue;const wall=Math.abs(dx)===4||dz===-3||dz===5||yy===y-12||yy===y-8;put(cx+dx,yy,cz+dz,wall?ID.STONEBRICKS:0);}
    chest(cx+3,y-11,cz+4,"igloo");put(cx-3,y-11,cz+4,ID.BREWINGSTAND);put(cx-3,y-11,cz-2,ID.LANTERN);put(cx+3,y-11,cz-2,ID.LANTERN);}}
function moreStructures(X0,Z0,put,chest){moreStructures2(X0,Z0,put,chest);vaultGen(X0,Z0,put,chest);seaTempleGen(X0,Z0,put);gnomeGen(X0,Z0,put);thornGen(X0,Z0,put);lilyGen(X0,Z0,put);reefGen(X0,Z0,put);v28Gen(X0,Z0,put);v29Gen(X0,Z0,put);kelpGen(X0,Z0,put);v31Gen(X0,Z0,put);bottleGen(X0,Z0,put);ruinGen(X0,Z0,put);powderGen(X0,Z0,put);v37Gen(X0,Z0,put);gardenGen(X0,Z0,put,chest);
  for(let rx=Math.floor((X0-8)/64);rx<=Math.floor((X0+CS+8)/64);rx++)for(let rz=Math.floor((Z0-8)/64);rz<=Math.floor((Z0+CS+8)/64);rz++){const dn=dunIn(rx,rz);if(!dn)continue;const {cx,cz,y,kind}=dn;
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)for(let yy=y-1;yy<=y+4;yy++){const wall=Math.abs(dx)===4||Math.abs(dz)===4||yy===y-1||yy===y+4,r=h3(cx+dx,yy,cz+dz);put(cx+dx,yy,cz+dz,wall?((yy===y-1&&r<.6)||r<.3?ID.MOSSYCOBBLESTONE:ID.COBBLESTONE):0);}
    if(put(cx,y,cz,ID.MONSTERCAGE))CAGES[pk(cx,y,cz)]={x:cx,y,z:cz,kind,t:2};
    chest(cx+3,y,cz-1,"dungeon");if(h2(cx,cz)<.6)chest(cx-1,y,cz+3,"dungeon");}
  for(let rx=Math.floor((X0-12)/176);rx<=Math.floor((X0+CS+12)/176);rx++)for(let rz=Math.floor((Z0-12)/176);rz<=Math.floor((Z0+CS+12)/176);rz++){const tw=towerIn(rx,rz);if(!tw)continue;const {cx,cz,y}=tw;
    for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){const ax=Math.abs(dx),az=Math.abs(dz),x=cx+dx,z=cz+dz;for(let yy=y-5;yy<y;yy++)put(x,yy,z,ID.COBBLESTONE,"soft");put(x,y,z,ax<=3&&az<=3?ID.COBBLESTONE:ID.PATH);
      for(let yy=y+1;yy<=y+17;yy++){let b=0;const ring=(ax===3&&az<=3)||(az===3&&ax<=3),inside=ax<3&&az<3;
        if(yy<=y+12){if(ring){b=ax===3&&az===3?ID.SPRUCELOG:ID.SPRUCEPLANKS;if((dx===0||dz===0)&&(yy===y+3||yy===y+7||yy===y+11))b=0;if(dz===-3&&dx===0&&yy<=y+2)b=0;}
          else if(inside&&(yy===y+5||yy===y+9))b=ID.SPRUCEPLANKS;else if(!inside)continue;}
        else if(yy===y+13)b=ID.SPRUCEPLANKS;else if(yy===y+14&&(ax===4||az===4))b=ID.OAKFENCE;else if(ax===3&&az===3&&yy<=y+16)b=ID.SPRUCELOG;else if(yy===y+17&&ax<=3&&az<=3)b=ID.SPRUCEPLANKS;
        if(dx===0&&dz===2&&yy<=y+13)b=LADDERV[2];put(x,yy,z,b);}}
    chest(cx+2,y+14,cz-2,"outpost");chest(cx-2,y+1,cz-2,"outpost");}
  for(let rx=Math.floor((X0-6)/96);rx<=Math.floor((X0+CS+6)/96);rx++)for(let rz=Math.floor((Z0-6)/96);rz<=Math.floor((Z0+CS+6)/96);rz++){const w=wellIn(rx,rz);if(!w)continue;const {cx,cz,y}=w;
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){for(let yy=y-3;yy<=y;yy++)put(cx+dx,yy,cz+dz,ID.SANDSTONE);for(let yy=y+1;yy<=y+4;yy++)put(cx+dx,yy,cz+dz,0);if(Math.abs(dx)===2||Math.abs(dz)===2)put(cx+dx,y+1,cz+dz,ID.SANDSTONESLAB);}
    for(let yy=y-2;yy<=y;yy++)put(cx,yy,cz,ID.WATER);for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])for(let yy=y+1;yy<=y+2;yy++)put(cx+a,yy,cz+b,ID.SANDSTONE);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)put(cx+dx,y+3,cz+dz,ID.SANDSTONESLAB);
    for(const [a,b] of [[3,0],[-3,0],[0,3],[0,-3]])if(h3(cx+a,y,cz+b)<.6)put(cx+a,y,cz+b,ID.SUSPICIOUSSAND);}}
function genChunk(cx,cz){const d=new Uint16Array(CS*CS*CH),X0=cx*CS,Z0=cz*CS,top=new Int16Array(CS*CS);
  const nw=!oldLand(X0,Z0),nc=nw&&!(CKEEP&&CKEEP.has(cx+","+cz));   // nc: the 2026-12-10 extra caves
  for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const wx=X0+x,wz=Z0+z,h=Math.min(CH-14,heightAt(wx,wz)),bio=biome(wx,wz),beach=h<=SEA+1,high=h>62,snowy=bio==="snow"||h>58;top[x+z*CS]=h;const rav=h>SEA+2&&vn(wx/220,wz/220)>.58;
    for(let y=0;y<=Math.max(h,SEA);y++){let b;
      if(y===0)b=ID.BEDROCK;else if(y>h)b=y===SEA&&bio==="snow"?ID.ICE:ID.WATER;
      else if(y===h)b=high&&h<66?(h2(wx,wz)<.5?ID.STONE:ID.GRAVEL):beach?(bio==="snow"?ID.GRAVEL:bio==="badlands"?ID.REDSAND:bio==="swamp"?ID.MUD:ID.SAND):bio==="desert"?ID.SAND:bio==="badlands"?(vn(wx/26,wz/26)>.52||h>SEA+16?BANDS[(y+Math.floor(vn(wx/40,wz/40)*4))%BANDS.length]:ID.REDSAND):snowy?ID.SNOW:
        bio==="savanna"?ID.DRYGRASS:bio==="swamp"&&h2(wx+5,wz-3)<.3?ID.MUD:ID.GRASS;
      else if(bio==="badlands"&&y>h-14&&!beach)b=BANDS[(y+Math.floor(vn(wx/40,wz/40)*4))%BANDS.length];
      else if(y>h-4)b=beach?(y>h-3?ID.SAND:ID.CLAY):bio==="desert"?(y>h-3?ID.SAND:ID.SANDSTONE):bio==="swamp"&&y>h-2?ID.MUD:ID.DIRT;
      else{b=ID.STONE;const r=h3(wx,y,wz);
        if(nw&&y<62&&y>14&&r>.955&&r<=.966)b=ID.COPPERORE;else if(nw&&y<17&&r>.93&&r<=.942)b=ID.REDSTONEORE;else if(y<52&&r<.011)b=ID.COALORE;else if(y<34&&r<.018)b=ID.IRONORE;else if(y<18&&r>.997)b=ID.GOLDORE;else if(y<13&&r>.9935&&r<=.997)b=ID.DIAMONDORE;
        else if(y<20&&r>.988&&r<=.9935)b=ID.RUBYORE;else if(y<30&&r>.983&&r<=.988)b=ID.LAPISORE;else if(high&&r>.978&&r<=.983)b=ID.EMERALDORE;
        else{const q=vn3(wx/9,y/7,wz/9);if(q>.8)b=[ID.GRANITE,ID.DIORITE,ID.ANDESITE,ID.GRAVEL][Math.floor(vn3(wx/40+9,y/30,wz/40)*4)%4];}}
      if(y>1&&y<h-2&&b!==ID.WATER){const a=vn3(wx/18,y/11,wz/18),c=vn3(wx/18+50,y/11,wz/18+50);if(Math.abs(a-.5)<.045&&Math.abs(c-.5)<.07)b=y<=9?ID.LAVA:0;   // winding caves (deep down they fill with lava)
        else if(nw&&y>4&&y<h-7&&vn3(wx/26,y/14,wz/26)*.85+vn3(wx/9,y/9,wz/9)*.15>.76)b=y<=6?ID.LAVA:y<=12&&h3(wx>>3,y>>3,wz>>3)<.3?ID.WATER:0;   // big caverns, some with underground lakes
        else if(nw&&rav&&y>6&&y<=h+1&&ravAt(wx,y,wz))b=y<=9?ID.LAVA:0;}   // ravines
      if(nc&&b&&b!==ID.WATER&&b!==ID.LAVA&&y>2&&h>SEA+1){const mouth=vn(wx/70+40,wz/70-15)>.6;   // 2026-12-10 "add more caves": a second, wider tunnel network that opens to the surface in places, and small caverns
        if(y<(mouth?h+1:h-3)){const a2=vn3(wx/24+200,y/13,wz/24),c2=vn3(wx/24+260,y/13,wz/24+120);if(Math.abs(a2-.5)<.05&&Math.abs(c2-.5)<.075)b=y<=5?ID.LAVA:0;else if(y>10&&y<h-6&&vn3(wx/13+70,y/9,wz/13)>.79)b=0;}}
      d[I(x,y,z)]=b;}
    // cave dressing: dripstone caves, mossy caves, copper ... (new land only)
    if(nw&&rav&&ravAt(wx,h-2,wz))for(let y=h-2;y<=h+1;y++)if(ravAt(wx,y,wz))d[I(x,y,z)]=0;   // ravines open to the sky
    if(nw){const zone=vn(wx/48+70,wz/48-30),deep=vn(wx/64-200,wz/64+90)>.66;for(let y=3;y<h-5;y++){const k=I(x,y,z);if(d[k]!==0)continue;const dn=d[I(x,y-1,z)],up=d[I(x,y+1,z)],r=h3(wx,y,wz+7);
        if(deep&&y<20){if(dn===ID.STONE||dn===ID.HUSHMOSS){d[I(x,y-1,z)]=ID.HUSHMOSS;if(r<.03){d[k]=ID.HUSHSENSOR;HUSH[pk(wx,y,wz)]={x:wx,y,z:wz};}}if(up===ID.STONE&&r<.7)d[I(x,y+1,z)]=ID.HUSHMOSS;}
        else if(zone>.64){if(dn===ID.STONE){d[I(x,y-1,z)]=ID.DRIPSTONE;if(r<.16)d[k]=ID.POINTEDDRIPSTONE;}else if(up===ID.STONE){d[I(x,y+1,z)]=ID.DRIPSTONE;if(r<.1&&d[I(x,y-1,z)]===0)d[k]=ID.POINTEDDRIPSTONE;}}
        else if(zone<.33){if(dn===ID.STONE){d[I(x,y-1,z)]=ID.MOSS;if(r<.25)d[k]=ID.TALLGRASS;else if(r<.27)d[k]=ID.REDMUSHROOM;}else if(up===ID.STONE||up===ID.MOSS){if(r<.5)d[I(x,y+1,z)]=ID.MOSS;if(r>.93)for(let q=0;q<1+Math.floor((r-.93)*45)&&y-q>2&&d[I(x,y-q,z)]===0;q++)d[I(x,y-q,z)]=ID.GLOWBERRYVINE;}}}}
    // Springs spill down steep river banks. Generated before edits, like lakes.
    if(wildTerrain&&h<=SEA&&bio!=="snow"&&h2(wx-18,wz+21)<.29){
      const rim=Math.max(heightAt(wx+1,wz),heightAt(wx-1,wz),heightAt(wx,wz+1),heightAt(wx,wz-1));
      if(rim>=SEA+4)for(let y=SEA+1;y<=rim;y++)d[I(x,y,z)]=y===rim?ID.WATER:ID.FALLINGWATER;
    }
    if(wildTerrain&&h>SEA+3&&d[I(x,h,z)]===ID.GRASS&&h2(wx+100,wz)<.004)d[I(x,h+1,z)]=ID.ANDESITE;
    // grass, flowers, mushrooms, dead bushes
    if(h>SEA&&h<CH-2&&d[I(x,h+1,z)]===0){const r=h2(wx*3-11,wz*5+7),top0=d[I(x,h,z)];let p=0;
      if(nw&&bio==="jungle"&&top0===ID.GRASS&&r>.82&&r<.9){const bh=3+Math.floor(h2(wx,wz+4)*7);for(let k=1;k<=bh&&h+k<CH-1;k++)d[I(x,h+k,z)]=ID.BAMBOO;continue;}
      if(nw&&(top0===ID.SAND||top0===ID.GRASS||top0===ID.MUD)&&h<=SEA+2&&r>.94&&r<.97){const ch=1+Math.floor(h2(wx-2,wz)*3);for(let k=1;k<=ch;k++)d[I(x,h+k,z)]=ID.SUGARCANE;continue;}
      if(top0===ID.DRYGRASS&&r<.18)p=r<.03?ID.DEADBUSH:ID.TALLGRASS;else if(top0===ID.REDSAND&&r<.015)p=ID.DEADBUSH;
      else if(top0===ID.GRASS&&bio==="cherry"&&r<.3)p=r<.12?ID.TALLGRASS:[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER,ID.REDFLOWER][Math.floor(h2(wx,wz-3)*4)];
      else if(top0===ID.GRASS&&bio==="jungle"&&r<.3)p=r<.28?ID.TALLGRASS:ID.MELON;
      else if(top0===ID.GRASS){if(r<(bio==="plains"?.14:.07))p=ID.TALLGRASS;else if(r<.165)p=[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER][Math.floor(h2(wx,wz-3)*3)];else if(bio==="forest"&&r<.175)p=h2(wz,wx)<.5?ID.REDMUSHROOM:ID.BROWNMUSHROOM;else if(r>.9985)p=h2(wx+1,wz)<.5?ID.PUMPKIN:ID.MELON;}
      else if(top0===ID.SAND&&bio==="desert"&&r<.012)p=ID.DEADBUSH;if(p)d[I(x,h+1,z)]=p;}}
  for(let z=-5;z<CS+5;z++)for(let x=-5;x<CS+5;x++){const wx=X0+x,wz=Z0+z,bio=biome(wx,wz),kind=treeAt(wx,wz,bio);if(!kind)continue;const h=heightAt(wx,wz);if(h<=SEA+1||h>58||h>CH-16)continue;   // trees, also the leaves from trees next door
    if(kind!=="oak"&&kind!=="birch"&&kind!=="spruce"&&kind!=="cactus"){bigTree(kind,wx,wz,h,X0,Z0,d);continue;}
    if(x<-2||z<-2||x>=CS+2||z>=CS+2)continue;
    const put=(px,py,pz,b,soft)=>{px-=X0;pz-=Z0;if(px<0||pz<0||px>=CS||pz>=CS||py<1||py>=CH)return;const k=I(px,py,pz);if(soft&&d[k]&&!BL[d[k]].plant)return;d[k]=b;};
    if(kind==="cactus"){const th=1+Math.floor(h2(wx,wz+9)*3);for(let k=1;k<=th;k++)put(wx,h+k,wz,ID.CACTUS);if(h2(wx+3,wz-7)<.35)put(wx,h+th+1,wz,ID.CACTUSFLOWER);continue;}
    const LOG=kind==="birch"?ID.BIRCHLOG:kind==="spruce"?ID.SPRUCELOG:ID.LOG,LEAF=kind==="birch"?ID.BIRCHLEAVES:kind==="spruce"?ID.SPRUCELEAVES:ID.LEAVES;
    const th=(kind==="birch"?5:kind==="spruce"?6:4)+Math.floor(h2(wx,wz+99)*3);
    if(kind==="spruce"){for(let ly=h+2;ly<=h+th+1;ly++){const rr=Math.max(0,Math.round((h+th+1-ly)*.5))-((ly-h)%2?0:1);for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(Math.abs(dx)+Math.abs(dz)>rr+1)continue;put(wx+dx,ly,wz+dz,LEAF,true);}}put(wx,h+th+1,wz,LEAF,true);put(wx,h+th+2,wz,LEAF,true);}
    else for(let ly=h+th-2;ly<=h+th+1;ly++){const rr=ly>h+th-1?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&h2(wx+dx,wz+dz+ly)<.6)continue;put(wx+dx,ly,wz+dz,LEAF,true);}}
    for(let k=1;k<=th;k++)put(wx,h+k,wz,LOG);put(wx,h,wz,ID.DIRT);if(nw&&kind!=="spruce"&&h2(wx+9,wz-9)<.1)put(wx,h+th-2,wz+1,ID.BEEHIVE);}
  if(nw){geodes(cx,cz,d);structures(cx,cz,d);}
  // villages that reach into this chunk
  const rx0=Math.floor((X0-80)/REG),rx1=Math.floor((X0+CS+80)/REG),rz0=Math.floor((Z0-80)/REG),rz1=Math.floor((Z0+CS+80)/REG);
  for(let rx=rx0;rx<=rx1;rx++)for(let rz=rz0;rz<=rz1;rz++){const v=villageIn(rx,rz);if(!v)continue;
    const p=(x,y,z,b,mode)=>{x-=X0;z-=Z0;if(x<0||z<0||x>=CS||z>=CS)return;
      if(mode==="surface"){const hh=top[x+z*CS];const k=I(x,hh,z),cur=d[k];if(cur===ID.GRASS||cur===ID.DIRT||cur===ID.SAND||cur===ID.SNOW||cur===ID.GRAVEL){d[k]=b;const up=I(x,hh+1,z);if(BL[d[up]].plant)d[up]=0;}return;}
      if(mode==="lamp"){const hh=top[x+z*CS];if(hh<=SEA||d[I(x,hh+1,z)]&&!BL[d[I(x,hh+1,z)]].plant)return;for(let k=1;k<=3;k++)d[I(x,hh+k,z)]=ID.IRONBARS;d[I(x,hh+4,z)]=b;return;}
      if(mode==="deco"){const hh=top[x+z*CS];if(hh<=SEA)return;const k=I(x,hh+y,z);if(d[k]&&!BL[d[k]].plant)return;d[k]=b;return;}
      if(mode==="post"){const hh=top[x+z*CS];if(hh<=SEA||d[I(x,hh+1,z)]&&!BL[d[I(x,hh+1,z)]].plant)return;d[I(x,hh+1,z)]=ID.LOG;d[I(x,hh+2,z)]=ID.LOG;d[I(x,hh+3,z)]=b;return;}
      if(y<1||y>=CH)return;const k=I(x,y,z);if(mode===1&&d[k]&&!BL[d[k]].water&&!BL[d[k]].plant)return;d[k]=b;};
    for(const s of v.S){if(s.x1<X0||s.x0>=X0+CS||s.z1<Z0||s.z0>=Z0+CS)continue;if(s.path)continue;s.b(p);}
    for(const s of v.S)if(s.path&&!(s.x1<X0||s.x0>=X0+CS||s.z1<Z0||s.z0>=Z0+CS))s.b(p);}
  const e=EDITS[ck(cx,cz)];if(e)for(const k in e)d[+k]=e[k];
  const lights=[];for(let k=0;k<d.length;k++){if(d[k]>=ID.LASEREMITTER&&d[k]<=ID.LASERSHOW){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;LZ.set(pk(x,y,z),[x,y,z,d[k],DIM]);}if(d[k]&&BL[d[k]].light)lights.push([X0+k%CS,Math.floor(k/(CS*CS)),Z0+Math.floor(k/CS)%CS]);if(d[k]===ID.PRESSUREPLATE){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;RS[pk(x,y,z)]=[x,y,z];for(const [a,b,c] of [[0,-1,0],[1,-1,0],[-1,-1,0],[0,-1,1],[0,-1,-1]])if(d[k+a+c*CS+b*CS*CS]===ID.TNT)RS[pk(x+a,y+b,z+c)]=[x+a,y+b,z+c];}}
  const c={cx,cz,d,mesh:null,water:null,dirty:true,lights};CHUNKS.set(ck(cx,cz),c);return c;}
const chunk=(cx,cz)=>CHUNKS.get(ck(cx,cz))||(DIM===1?genUnder(cx,cz):DIM===2?genSky(cx,cz):genChunk(cx,cz));
// ---------------- the Underworld: a world of red rock and lava seas under a rock sky ----------------
// Glowing crystals hang from the ceiling, soul sand slows you, quartz hides in the rock, crimson trees grow in patches,
// and long brick strongholds cross the caverns with treasure chests inside. One block there is eight blocks here.
const uSolid=(x,y,z)=>{if(y<=3||y>=CH-6)return true;const n=vn3(x/30+500,y/17,z/30)*.75+vn3(x/9+500,y/9,z/9)*.25,bias=Math.abs(y-46)/46;return n-bias*.62<.36;};
function fortIn(rx,rz){if(h2(rx*17+5,rz*29-1)>.55)return null;const alongX=h2(rx,rz*3)<.5,cx=rx*112+20+Math.floor(h2(rx+2,rz)*72),cz=rz*112+20+Math.floor(h2(rx,rz+2)*72),len=36+Math.floor(h2(rx-1,rz-1)*40);
  return {alongX,cx,cz,y:48,len,x0:alongX?cx-(len>>1):cx-2,x1:alongX?cx+(len>>1):cx+2,z0:alongX?cz-2:cz-(len>>1),z1:alongX?cz+2:cz+(len>>1)};}
function genUnder(cx,cz){const d=new Uint16Array(CS*CS*CH),X0=cx*CS,Z0=cz*CS;
  for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const wx=X0+x,wz=Z0+z,soul=vn(wx/40+11,wz/40-7)>.62,crim=vn(wx/56-300,wz/56+120)>.62;
    for(let y=0;y<CH;y++){let b;if(y===0||y>=CH-2||(y===1||y===CH-3)&&h3(wx,y,wz)<.5)b=ID.BEDROCK;
      else if(uSolid(wx,y,wz)){b=ID.NETHERRACK;const r=h3(wx,y,wz);if(r<.014)b=ID.QUARTZORE;else if(r>.9993&&y<40)b=ID.EMBERDEBRIS;}else b=y<=31?ID.LAVA:0;d[I(x,y,z)]=b;}
    for(let y=2;y<CH-3;y++){const k=I(x,y,z),r=h3(wx+3,y,wz-5);
      if(d[k]===ID.NETHERRACK&&d[I(x,y+1,z)]===0){if(soul&&y>31)d[k]=ID.SOULSAND;else if(y<=34&&r<.25)d[k]=ID.MAGMABLOCK;
        else if(crim&&r<.05&&y<CH-14){const th=4+Math.floor(r*60);let ok=true;for(let k2=1;k2<=th+2;k2++)if(d[I(x,y+k2,z)]!==0)ok=false;if(ok){for(let k2=1;k2<=th;k2++)d[I(x,y+k2,z)]=ID.CRIMSONSTEM;crimCaps.push([wx,y+th,wz]);}}}
      if(d[k]===0&&d[I(x,y+1,z)]===ID.NETHERRACK&&r>.992){for(let k2=0;k2<2+Math.floor(r*1000)%4;k2++)if(d[I(x,y-k2,z)]===0)d[I(x,y-k2,z)]=ID.GLOWSTONE;}}}
  // crimson tree caps (also from trees just over the edge)
  for(const [tx,ty,tz] of crimCaps.splice(0))for(let dy=-1;dy<=1;dy++)for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){if(Math.abs(dx)+Math.abs(dz)>(dy===1?1:3))continue;const x=tx+dx-X0,z=tz+dz-Z0;if(x<0||z<0||x>=CS||z>=CS)continue;const k=I(x,ty+dy+1,z);if(!d[k])d[k]=ID.CRIMSONWART;}
  // brick strongholds
  for(let rx=Math.floor((X0-60)/112);rx<=Math.floor((X0+CS+60)/112);rx++)for(let rz=Math.floor((Z0-60)/112);rz<=Math.floor((Z0+CS+60)/112);rz++){const f=fortIn(rx,rz);if(!f)continue;
    for(let wz=Math.max(Z0,f.z0);wz<=Math.min(Z0+CS-1,f.z1);wz++)for(let wx=Math.max(X0,f.x0);wx<=Math.min(X0+CS-1,f.x1);wx++){const x=wx-X0,z=wz-Z0,side=f.alongX?(wz===f.z0||wz===f.z1):(wx===f.x0||wx===f.x1),end=f.alongX?(wx===f.x0||wx===f.x1):(wz===f.z0||wz===f.z1),
        along=f.alongX?wx:wz,c=f.alongX?(wz===f.cz):(wx===f.cx);
      for(let y=f.y-1;y<=f.y+3;y++){let b=0;if(y===f.y-1||y===f.y+3)b=ID.NETHERBRICKS;else if(side||end&&!c)b=(y===f.y+1&&along%4===0)?0:ID.NETHERBRICKS;if(y===f.y+3&&c&&along%6===0)b=ID.GLOWSTONE;d[I(x,y,z)]=b;}
      if(along%8===0&&(side||c))for(let y=f.y-2;y>3&&d[I(x,y,z)]!==ID.NETHERRACK&&d[I(x,y,z)]!==ID.BEDROCK;y--)d[I(x,y,z)]=ID.NETHERBRICKS;   // pillars
      if(along===(f.alongX?f.cx:f.cz)+3&&(f.alongX?wz===f.cz+1:wx===f.cx+1))d[I(x,f.y,z)]=ID.CHEST;}}
  const e=EDITS[ck(cx,cz)];if(e)for(const k in e)d[+k]=e[k];
  const lights=[];for(let k=0;k<d.length;k++){if(d[k]>=ID.LASEREMITTER&&d[k]<=ID.LASERSHOW){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;LZ.set(pk(x,y,z),[x,y,z,d[k],DIM]);}if(d[k]&&BL[d[k]].light)lights.push([X0+k%CS,Math.floor(k/(CS*CS)),Z0+Math.floor(k/CS)%CS]);if(d[k]===ID.PRESSUREPLATE){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;RS[pk(x,y,z)]=[x,y,z];for(const [a,b,c] of [[0,-1,0],[1,-1,0],[-1,-1,0],[0,-1,1],[0,-1,-1]])if(d[k+a+c*CS+b*CS*CS]===ID.TNT)RS[pk(x+a,y+b,z+c)]=[x+a,y+b,z+c];}}
  const c={cx,cz,d,mesh:null,water:null,dirty:true,lights};CHUNKS.set(ck(cx,cz),c);return c;}
const crimCaps=[];
// ---------------- the Starfall: pale floating islands in a starry sky, where the Void Wyrm lives ----------------
// The big island is in the middle. Eight dark pillars stand around it with Star crystals on top that heal the Wyrm — break them first!
// Smaller islands far out have treasure chests. Shadow walkers live here. The pool of stars at the edge of the big island takes you home.
const SKYTOP=50,ARRIVE={x:0,z:46},PILLARS=Array.from({length:8},(_,k)=>({x:Math.round(Math.cos(k/8*6.283)*34),z:Math.round(Math.sin(k/8*6.283)*34),h:12+((k*5)%4)*4}));
const skyTop=(x,z)=>SKYTOP+Math.floor(vn(x/14+50,z/14)*3);
function skyIsle(rx,rz){if(Math.hypot(rx,rz)<2||h2(rx*13+3,rz*7-1)>.5)return null;return {x:rx*80+20+Math.floor(h2(rx,rz+4)*40),z:rz*80+20+Math.floor(h2(rx+4,rz)*40),r:7+h2(rx-2,rz)*8,top:42+Math.floor(h2(rx,rz-7)*18)};}
function genSky(cx,cz){const d=new Uint16Array(CS*CS*CH),X0=cx*CS,Z0=cz*CS;
  for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const wx=X0+x,wz=Z0+z,r=Math.hypot(wx,wz),R=58+vn(wx/20,wz/20)*10;
    if(r<R){const top=skyTop(wx,wz),dep=Math.floor((1-r/R)*30+2+vn(wx/9,wz/9)*3);for(let y=top-dep;y<=top;y++)if(y>0)d[I(x,y,z)]=ID.STARSTONE;if(r<R-4&&r>12&&h2(wx*5-3,wz*7+1)<.012)d[I(x,top+1,z)]=ID.SKYFRUITBUSH;}
    for(let rx=Math.floor((wx-40)/80);rx<=Math.floor((wx+40)/80);rx++)for(let rz=Math.floor((wz-40)/80);rz<=Math.floor((wz+40)/80);rz++){const is=skyIsle(rx,rz);if(!is)continue;const dd=Math.hypot(wx-is.x,wz-is.z);if(dd>=is.r)continue;
      const dep=Math.floor((1-dd/is.r)*12+2);for(let y=is.top-dep;y<=is.top;y++)d[I(x,y,z)]=ID.STARSTONE;if(Math.round(wx)===is.x&&Math.round(wz)===is.z){d[I(x,is.top+1,z)]=ID.CHEST;}
      if(dd<is.r-1.5&&h2(wx*3,wz*5)<.03)for(let y=is.top+1;y<is.top+4;y++)d[I(x,y,z)]=ID.STARBRICKS;if(dd<is.r-2&&h2(wx*7+1,wz*3-2)<.05&&!d[I(x,is.top+1,z)])d[I(x,is.top+1,z)]=ID.SKYFRUITBUSH;}
    for(const pl of PILLARS){const dd=Math.hypot(wx-pl.x,wz-pl.z);if(dd<2.6){const top=skyTop(pl.x,pl.z);for(let y=top-4;y<=top+pl.h;y++)d[I(x,y,z)]=ID.OBSIDIAN;if(wx===pl.x&&wz===pl.z)d[I(x,top+pl.h+1,z)]=ID.STARCRYSTAL;}}
    // the way home: a pool of stars with a brick rim at the edge of the big island
    const ax=wx-ARRIVE.x,az=wz-(ARRIVE.z+6);if(Math.abs(ax)<=2&&Math.abs(az)<=2){const top=skyTop(ARRIVE.x,ARRIVE.z+6);for(let y=top-2;y<=top;y++)d[I(x,y,z)]=ID.STARBRICKS;if(Math.abs(ax)<=1&&Math.abs(az)<=1)d[I(x,top,z)]=ID.SKYPORTAL;for(let y=top+1;y<top+6;y++)d[I(x,y,z)]=0;}}
  const e=EDITS[ck(cx,cz)];if(e)for(const k in e)d[+k]=e[k];
  const lights=[];for(let k=0;k<d.length;k++){if(d[k]>=ID.LASEREMITTER&&d[k]<=ID.LASERSHOW){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;LZ.set(pk(x,y,z),[x,y,z,d[k],DIM]);}if(d[k]&&BL[d[k]].light)lights.push([X0+k%CS,Math.floor(k/(CS*CS)),Z0+Math.floor(k/CS)%CS]);if(d[k]===ID.PRESSUREPLATE){const x=X0+k%CS,y=Math.floor(k/(CS*CS)),z=Z0+Math.floor(k/CS)%CS;RS[pk(x,y,z)]=[x,y,z];for(const [a,b,c] of [[0,-1,0],[1,-1,0],[-1,-1,0],[0,-1,1],[0,-1,-1]])if(d[k+a+c*CS+b*CS*CS]===ID.TNT)RS[pk(x+a,y+b,z+c)]=[x+a,y+b,z+c];}}
  const c={cx,cz,d,mesh:null,water:null,dirty:true,lights};CHUNKS.set(ck(cx,cz),c);return c;}
const WYRM={dead:false};
function skySpawn(){if(!MONSTERS||!survival())return;shellSpawn();if(!WYRM.dead&&!MOBS.some(m=>m.K.boss))addMob("wyrm",0,SKYTOP+28,0);
  if(MOBS.filter(m=>m.kind==="walker").length>=5||Math.random()>.3)return;for(let k=0;k<6;k++){const a=Math.random()*6.283,r=10+Math.random()*20,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
    for(let y=Math.floor(P.y)+6;y>Math.floor(P.y)-8;y--)if(get(x,y-1,z)===ID.STARSTONE&&!get(x,y,z)&&!get(x,y+1,z)&&!get(x,y+2,z)){addMob("walker",x+.5,y,z+.5);return;}}}
// a ring of 12 quartz blocks around a 3×3 hole (corners left out), lit with a Star eye, opens a sky portal
function lightSky(t){for(let ox=-2;ox<=2;ox++)for(let oz=-2;oz<=2;oz++){const cx=t.x+ox,cz=t.z+oz,y=t.y;let ok=true;
    for(let a=-1;a<=1&&ok;a++)for(let b=-1;b<=1;b++)if(solid(get(cx+a,y,cz+b))){ok=false;break;}
    for(let k=-1;k<=1&&ok;k++)for(const [a,b] of [[k,-2],[k,2],[-2,k],[2,k]])if(get(cx+a,y,cz+b)!==ID.QUARTZBLOCK){ok=false;break;}
    if(ok){for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)set(cx+a,y,cz+b,ID.SKYPORTAL);pop(200,1.5,.4);tone(200,900,1.5,"sine",.08);burstColor(cx+.5,y+1,cz+.5,0xfff0a0,30);return true;}}return false;}
function skyTravel(){const from=DIM,to=DIM===2?0:2;const come=MOBS.filter(m=>m.tamed&&!m.sit&&!m.K.horse&&!m.K.golem&&!m.K.snowg).map(petData),st=dimStuff();st.pets=st.pets.filter(p=>!come.some(c=>c.x===p.x&&c.z===p.z));STASH[from]=st;
  clearLoaded();DIM=to;if(to===2){P.x=ARRIVE.x+.5;P.z=ARRIVE.z+.5;P.y=skyTop(ARRIVE.x,ARRIVE.z)+1.01;P.yaw=0;}else{const g=ME.spawn||START;P.x=g.x+.5;P.z=g.z+.5;P.y=(ME.spawn?g.y+1:heightAt(g.x,g.z)+1)+.01;for(let k=0;k<60&&boxHit(P.x,P.y,P.z);k++)P.y++;}
  P.vx=P.vy=P.vz=0;P.portalLock=true;ME.peak=null;loadDimStuff(STASH[to]);STASH[to]=null;come.forEach(c=>{c.x=P.x+(Math.random()-.5);c.z=P.z+(Math.random()-.5);c.y=P.y;addPet(c);});
  toast(to===2?(WYRM.dead?"✨ The Starfall. The Wyrm is gone — explore the far islands! The star pool takes you home.":"✨ The Starfall! Break the Star crystals on the pillars, then beat the Void Wyrm. The star pool behind you takes you home."):"🌍 Home again!",4500);tone(300,1200,1.5,"sine",.1);save();}
// the Void Wyrm: our own sky dragon. It circles the island, swoops at you and spits purple fireballs. Crystals on the pillars heal it.
let BEAMS_=null;const beamsL=()=>{if(!BEAMS_){BEAMS_=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xe070ff}));BEAMS_.frustumCulled=false;scene.add(BEAMS_);}return BEAMS_;};
function bossStep(m,dt,dist){const p=m.g.position;m.t2=(m.t2||0)+dt;m.mode=m.mode||"circle";
  // healing from crystals
  const beams=[];for(const pl of PILLARS){const top=skyTop(pl.x,pl.z)+pl.h+1;if(get(pl.x,top,pl.z)!==ID.STARCRYSTAL)continue;if(Math.hypot(pl.x-p.x,top-p.y,pl.z-p.z)<46){beams.push(pl.x+.5,top+.5,pl.z+.5,p.x,p.y,p.z);m.hp=Math.min(m.K.hp,m.hp+dt*.8);}}
  beamsL().geometry.setAttribute("position",new THREE.Float32BufferAttribute(beams,3));beamsL().visible=beams.length>0;
  let tx,ty,tz,sp=11;const canHunt=survival()&&!ME.dead&&dist<90;
  if(m.mode==="circle"){m.a=(m.a||0)+dt*.32;tx=Math.cos(m.a)*30;tz=Math.sin(m.a)*30;ty=SKYTOP+20+Math.sin(m.a*2)*5;
    if(canHunt&&m.t2>9+Math.random()*4){m.mode="swoop";m.t2=0;}
    m.cool-=dt;if(canHunt&&m.cool<=0){m.cool=3.2;const me=new THREE.Vector3(P.x,P.y+1.2,P.z);fireball(p.clone(),me,0xb040ff);}}
  else{tx=P.x;ty=P.y+1.2;tz=P.z;sp=17;if(m.t2>4.5||Math.hypot(tx-p.x,ty-p.y,tz-p.z)<2.5){m.mode="circle";m.t2=0;m.a=Math.atan2(p.z,p.x);}}
  const v=new THREE.Vector3(tx-p.x,ty-p.y,tz-p.z),l=v.length()||1;m.dir=(m.dir||v.clone().normalize()).lerp(v.normalize(),Math.min(1,dt*2.2)).normalize();p.addScaledVector(m.dir,sp*dt);
  m.g.lookAt(p.clone().add(m.dir));m.g.rotateY(Math.PI);
  // the body follows the head
  let prev=p;m.g.userData.segs.forEach((sg,i)=>{const gap=i===0?1.3:1.15,d=prev.clone().sub(sg.position),dl=d.length();if(dl>gap)sg.position.addScaledVector(d.normalize(),dl-gap);sg.lookAt(prev);sg.rotateY(Math.PI);prev=sg.position;});
  const w=m.g.userData.wings;if(w){const f=Math.sin(performance.now()/260)*.6;w[0].rotation.z=-.2-f;w[1].rotation.z=.2+f;}
if((m.cool2=(m.cool2||0)-dt)<=0&&Math.hypot(P.x-p.x,P.y+1-p.y,P.z-p.z)<2.8){m.cool2=1.2;hurtMe(5,P.x-p.x,P.z-p.z,"The Void Wyrm got you.");P.vy=7;}
  const bb=$("#boss");if(bb){bb.classList.remove("hidden");bb.style.setProperty("--p",(m.hp/m.K.hp*100).toFixed(1)+"%");}}
function bossDead(m){const p=m.g.position.clone();WYRM.dead=true;beamsL().visible=false;$("#boss").classList.add("hidden");for(let k=0;k<12;k++)setTimeout(()=>{burstColor(p.x+(Math.random()-.5)*4,p.y+(Math.random()-.5)*3,p.z+(Math.random()-.5)*4,[0xb040ff,0xffffff,0xfff080][k%3],20);pop(200+k*40,.5,.4);},k*120);
  tone(100,600,2,"sawtooth",.1);addXp(400,p.x,p.y,p.z);if(survival()){give(ID.GLIDER,1);give(ID.WYRMEGG,1);}const t=skyTop(0,0);set(0,t+1,0,ID.WYRMEGG);
  toast("🏆 You beat the Void Wyrm! You got a GLIDER — wear it like a chestplate, jump off something high and press Space to glide. Fireworks make you zoom!",7000);saveSoon();}
function get(x,y,z){if(y<0)return ID.BEDROCK;if(y>=CH)return 0;const cx=Math.floor(x/CS),cz=Math.floor(z/CS);return chunk(cx,cz).d[I(x-cx*CS,y,z-cz*CS)];}
function set(x,y,z,b){if(y<1||y>=CH)return;const cx=Math.floor(x/CS),cz=Math.floor(z/CS),c=chunk(cx,cz),lx=x-cx*CS,lz=z-cz*CS,k=I(lx,y,lz);const old=c.d[k];c.d[k]=b;if(old!==b)flowWake(x,y,z);if(old!==b&&(b>=ID.LASEREMITTER&&b<=ID.LASERSHOW||old>=ID.LASEREMITTER&&old<=ID.LASERSHOW))lzTouch(x,y,z,b,old);if(NETOUT&&!NETAPPLY&&old!==b&&NETOUT.length<4000)NETOUT.push([x,y,z,b,DIM]);
  if(b===ID.LIGHTNINGROD&&!DIM)RODS.push([x,y,z]);
  {const kk=pk(x,y,z);if(BL[b]&&BL[b].rs)RS[kk]=[x,y,z];else if(RS[kk]){delete RS[kk];delete WPOW[kk];if(old&&BL[old].piston&&META[kk]&&META[kk].ext){const d=DIR6[META[kk].f||0];if(get(x+d[0],y+d[1],z+d[2])===ID.PISTONHEAD)set(x+d[0],y+d[1],z+d[2],0);}}
    if(!b&&old===ID.PISTONHEAD){delete META[kk];}}
  if(BL[old].light)c.lights=(c.lights||[]).filter(L=>L[0]!==x||L[1]!==y||L[2]!==z);if(BL[b].light)(c.lights||(c.lights=[])).push([x,y,z]);
  (EDITS[ck(c.cx,c.cz)]||(EDITS[ck(c.cx,c.cz)]={}))[k]=b;c.dirty=true;
  const near=(dx,dz)=>{const n=CHUNKS.get(ck(cx+dx,cz+dz));if(n)n.dirty=true;};if(lx===0)near(-1,0);if(lx===CS-1)near(1,0);if(lz===0)near(0,-1);if(lz===CS-1)near(0,1);
  if(!solid(b)){const up=get(x,y+1,z);if(BL[up].shape==="door"&&!BL[up].top&&old&&solid(old)){set(x,y+2,z,0);set(x,y+1,z,0);burst(x,y+1,z,up);if(MODE==="survival"&&!NETAPPLY)give(ID.OAKDOOR,1);}
    else if(BL[up].plant||BL[up].shape==="rail"||/wire|lever|button|plate|carpet/.test(BL[up].shape||"")||up===ID.CACTUS&&!b){set(x,y+1,z,0);burst(x,y+1,z,up);if(MODE==="survival"&&!NETAPPLY&&dropOf(up))give(dropOf(up),1);}}   // flowers and cacti fall with what holds them
  saveSoon();}

// ---------------- making the chunk shapes (only faces you can see, with soft shadows in corners) ----------------
const FACES=[
 {n:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],t:1,l:.8},{n:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],t:1,l:.8},
 {n:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],t:0,l:1},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],t:2,l:.55},
 {n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],t:1,l:.9},{n:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],t:1,l:.9}];
const PLANT=[[[.15,0,.15],[.85,0,.85],[.85,1,.85],[.15,1,.15]],[[.85,0,.85],[.15,0,.15],[.15,1,.15],[.85,1,.85]],[[.15,0,.85],[.85,0,.15],[.85,1,.15],[.15,1,.85]],[[.85,0,.15],[.15,0,.85],[.15,1,.85],[.85,1,.15]]];
const UVC=[[0,0],[1,0],[1,1],[0,1]],AOL=[.45,.62,.8,1];
const matO=new THREE.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.5,side:THREE.FrontSide});
const matW=new THREE.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide});
const tileUV=t=>{const e=.4/(T*AC_);return [(t%AC_)/AC_+e,1-(Math.floor(t/AC_)+1)/AC_+e,1/AC_-2*e];};
function buildMesh(c,preview){const X0=c.cx*CS,Z0=c.cz*CS,O={p:[],u:[],c:[],i:[],fx:[]},W={p:[],u:[],c:[],i:[],fx:[]};
  c.emitters=[];
  const g=(x,y,z)=>(x>=0&&x<CS&&z>=0&&z<CS)?(y<0?ID.BEDROCK:y>=CH?0:c.d[I(x,y,z)]):(preview||get)(X0+x,y,Z0+z);
  for(let y=0;y<CH;y++)for(let z=0;z<CS;z++)for(let x=0;x<CS;x++){const b=c.d[I(x,y,z)];if(!b)continue;const B=BL[b],wat=!!B.water&&!B.lava,lav=!!B.lava;
    const gem=b===ID.AMETHYSTCLUSTER||b===ID.STARCRYSTAL||b===ID.GLOWBERRYVINE;
    const lit=B.light||gem||lav||B.glow;
    if(lit&&(!lav||!g(x,y+1,z)&&((X0+x)%3===0&&(Z0+z)%3===0||!BL[g(x+1,y,z)].lava||!BL[g(x,y,z+1)].lava)))c.emitters.push([X0+x+.5,y+.5,Z0+z+.5,gem?-1:1]);
    if(B.shape){const X=X0+x,Z=Z0+z;for(const q of boxesOf(b,X,y,Z,false)){for(let fi=0;fi<6;fi++){const F=FACES[fi],ax=F.n[0]?0:F.n[1]?1:2,edge=F.n[ax]>0?q[ax+3]===1:q[ax]===0;
        if(edge&&opaque(g(x+F.n[0],y+F.n[1],z+F.n[2])))continue;const [tu,tv,ts]=tileUV(q[6]!==undefined?q[6]:B.t[F.t]),base=O.p.length/3,C0=F.c[0],C1=F.c[1],C2=F.c[2];
        const ku=[0,1,2].find(k=>C0[k]!==C1[k]),kv=[0,1,2].find(k=>C1[k]!==C2[k]);
        for(let v=0;v<4;v++){const C=F.c[v],pv=k=>C[k]?q[k+3]:q[k];O.p.push(X0+x+pv(0),y+pv(1),Z0+z+pv(2));
          const nf=k=>q[7]?(pv(k)-q[k])/((q[k+3]-q[k])||1):pv(k),u=C0[ku]===0?nf(ku):1-nf(ku),w=C1[kv]===0?nf(kv):1-nf(kv);O.u.push(tu+u*ts,tv+w*ts);const L=(q[7]===2?1.3:F.l)*.97;O.c.push(L,L,L);O.fx.push(lit?2:0);}
        O.i.push(base,base+1,base+2,base,base+2,base+3);}}continue;}
    if(B.plant){const [tu,tv,ts]=tileUV(B.t[1]);for(const q of PLANT){const base=O.p.length/3;for(let v=0;v<4;v++){O.p.push(X0+x+q[v][0],y+q[v][1],Z0+z+q[v][2]);O.u.push(tu+UVC[v][0]*ts,tv+UVC[v][1]*ts);O.c.push(.95,.95,.95);O.fx.push(lit?2:q[v][1]);}O.i.push(base,base+1,base+2,base,base+2,base+3);}continue;}
    for(let fi=0;fi<6;fi++){const F=FACES[fi],nb=g(x+F.n[0],y+F.n[1],z+F.n[2]);
      if(wat){if((liqSame(nb,b)&&(F.n[1]!==0||LH[nb]>=LH[b]||liqSame(g(x+F.n[0],y+1+F.n[1],z+F.n[2]),nb)||liqSame(g(x,y+1,z),b)))||solid(nb)&&!BL[nb].see)continue;}else if(opaque(nb)||(nb===b&&(B.see&&!B.leaf))||(lav&&liqSame(nb,b)&&(F.n[1]!==0||LH[nb]>=LH[b])))continue;
      const A=wat?W:O,base=A.p.length/3;let t=B.t[F.t];if(B.front&&F.t===1&&fi!==4)t=TL[B.front];if(B.piston){const pf=(META[WPRE[DIM]+(X0+x)+","+y+","+(Z0+z)]||{}).f;const d=DIR6[pf===undefined?4:pf];t=(F.n[0]===d[0]&&F.n[1]===d[1]&&F.n[2]===d[2])?B.t[0]:(F.n[0]===-d[0]&&F.n[1]===-d[1]&&F.n[2]===-d[2])?B.t[2]:B.t[1];}if(B.faced){const pf=(META[WPRE[DIM]+(X0+x)+","+y+","+(Z0+z)]||{}).f;const d=DIR6[pf===undefined?0:pf];t=(F.n[0]===d[0]&&F.n[1]===d[1]&&F.n[2]===d[2])?B.t[0]:B.t[1];}const [tu,tv,ts]=tileUV(t);const ao=[];
      const grain=.91+.16*h3(X0+x,y,Z0+z),faceTint=B.leaf||b===ID.GRASS?.76+.48*vn((X0+x)/8,(Z0+z)/8):1;
      const top=(wat||lav)&&F.n[1]!==-1&&!liqSame(g(x,y+1,z),b)?LH[b]:1;const axs=[0,1,2].filter(k=>F.n[k]===0);
      for(let v=0;v<4;v++){const C=F.c[v];A.p.push(X0+x+C[0],y+(C[1]===1?top:0),Z0+z+C[2]);A.u.push(tu+UVC[v][0]*ts,tv+UVC[v][1]*ts);
        let a=3;if(!wat){const o=[x+F.n[0],y+F.n[1],z+F.n[2]],s=axs.map(k=>C[k]?1:-1);const p1=o.slice(),p2=o.slice(),p3=o.slice();p1[axs[0]]+=s[0];p2[axs[1]]+=s[1];p3[axs[0]]+=s[0];p3[axs[1]]+=s[1];
          const s1=opaque(g(...p1))?1:0,s2=opaque(g(...p2))?1:0,s3=opaque(g(...p3))?1:0;a=s1&&s2?0:3-(s1+s2+s3);}ao.push(a);
        const L=(lit?1.15:F.l*AOL[a])*grain;
        A.c.push(L*faceTint,L,L*(2-faceTint));A.fx.push(wat?(F.t===1?-1:1):lit?2:B.leaf?.32:0);}
      if(ao[0]+ao[2]<ao[1]+ao[3])A.i.push(base+1,base+2,base+3,base+1,base+3,base);else A.i.push(base,base+1,base+2,base,base+2,base+3);}}
  const mk=(A,m)=>{if(!A.i.length)return null;const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.Float32BufferAttribute(A.p,3));G.setAttribute("uv",new THREE.Float32BufferAttribute(A.u,2));
    G.setAttribute("color",new THREE.Float32BufferAttribute(A.c,3));G.setAttribute("wild",new THREE.Float32BufferAttribute(A.fx,1));G.setIndex(A.i);
    if(m===matO)G.computeVertexNormals();G.computeBoundingSphere();const M=new THREE.Mesh(G,m);
    M.castShadow=M.receiveShadow=m===matO;M.matrixAutoUpdate=false;scene.add(M);return M;};
  for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();c[k]=null;}
  c.mesh=mk(O,matO);c.water=mk(W,matW);if(c.water)c.water.renderOrder=1;c.dirty=false;}

// ---------------- the scene ----------------
const R=new THREE.WebGLRenderer({antialias:false,canvas:$("#view")});R.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.05,400);scene.add(cam);scene.fog=new THREE.Fog(0x9fd0ff,RD*CS*.55,RD*CS*.95);
const USKY=new THREE.Color(0x4a120c),SSKY=new THREE.Color(0x0b0718),SKY=new THREE.Color(0x9fd0ff),NIGHT=new THREE.Color(0x0c1230);
const sun=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({color:0xfff2a0,fog:false}));const moon=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({color:0xe8ecff,fog:false}));scene.add(sun,moon);
const stars=(()=>{const n=1600,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2-1,t=Math.random()*6.283,r=Math.sqrt(1-u*u);a[i*3]=r*Math.cos(t)*300;a[i*3+1]=u*300;a[i*3+2]=r*Math.sin(t)*300;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,fog:false}));p.visible=false;scene.add(p);return p;})();
const clouds=new THREE.Group();scene.add(clouds);
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0x111111}));scene.add(outline);outline.visible=false;
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}addEventListener("resize",resize);resize();

// Wilderness lighting. Keep the existing atlas, AO and per-world brightness controls.
const daylight=new THREE.DirectionalLight(0xffedcf,2.5),fillLight=new THREE.AmbientLight(0xc6daff,1.9);
scene.add(daylight,daylight.target,fillLight);
Object.assign(daylight.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:175});
daylight.shadow.camera.updateProjectionMatrix();
daylight.shadow.normalBias=.055;daylight.shadow.bias=-.00025;
R.shadowMap.type=THREE.PCFSoftShadowMap;
let quality=2;
function graphics(q){
  quality=q;
  R.setPixelRatio(Math.min(devicePixelRatio,[.75,1,1.35,2][q]));resize();
  daylight.castShadow=R.shadowMap.enabled=q>0;
  daylight.shadow.mapSize.setScalar([512,512,1024,2048][q]);
  if(daylight.shadow.map){daylight.shadow.map.dispose();daylight.shadow.map=null;}
  matO.needsUpdate=true;
  for(const el of document.querySelectorAll('.quality'))el.selectedIndex=q;
}
try{graphics(Math.max(0,Math.min(3,Number(localStorage.getItem('bw.graphics')??(innerWidth<800?1:2))|0)));}catch{graphics(1);}
for(const el of document.querySelectorAll('.quality'))el.onchange=()=>{graphics(el.selectedIndex);try{localStorage.setItem('bw.graphics',quality);}catch{}};
const lightsNear=Array.from({length:8},()=>new THREE.Vector4(0,0,0,0));
const airFX={submerged:{value:0},shaft:{value:0},sunMatrix:{value:daylight.shadow.matrix},seconds:{value:0},solar:{value:new THREE.Vector3()},haze:{value:new THREE.Color()},zenith:{value:new THREE.Color()},
  dusk:{value:0},clearSky:{value:1},aurora:{value:0},bow:{value:0},sources:{value:lightsNear},sourceCount:{value:0}};
for(const material of [matO,matW]){
  const water=material===matW;
  material.customProgramCacheKey=()=>water?'brook':'grove';
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,airFX);
    const shared=`uniform float seconds; varying vec3 wildPos, glowTint; varying float effect;`;
    s.vertexShader=shared+`attribute float wild;uniform vec4 sources[8];uniform int sourceCount;\n`+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      effect=wild; wildPos=position; glowTint=vec3(0.);
      ${water?`transformed.y+=.036*sin(position.x*1.7+seconds*1.5)+.024*cos(position.z*2.1+seconds);`:`
      if(wild>0. && wild<1.5)transformed.x+=wild*.076*sin(seconds*1.9+position.x*.49+position.z*.62);
      for(int i=0;i<8;i++){
        if(i>=sourceCount)break;
        vec4 src=sources[i];vec3 delta=position-src.xyz;
        float power=max(0.,1.-length(delta)/6.);
        glowTint=max(glowTint,power*power*(src.w<0.?vec3(.47,.35,1.6):vec3(2.1,.89,.26))*(.96+.04*sin(seconds*7.+src.x)));
      }`}
    `);
    s.fragmentShader=shared+`uniform vec3 solar,haze,zenith;uniform float shaft,submerged;uniform mat4 sunMatrix;\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
      ${water?`
      vec3 eye=normalize(cameraPosition-wildPos);
      vec2 p=wildPos.xz;
      float wave=sin(p.x*3.+p.y*2.-seconds*2.)+.6*sin(p.y*5.-seconds*1.7);
      vec3 n=normalize(vec3(.065*wave,1.,.09*cos(p.y*3.+p.x+seconds)));
      vec3 ray=reflect(-eye,n);
      float glint=pow(max(dot(ray,solar),0.),96.)*smoothstep(0.,.12,solar.y);
      float fresnel=pow(1.-abs(dot(n,eye)),3.);
      vec3 mirror=mix(haze,zenith,smoothstep(0.,.68,ray.y));
      outgoingLight=mix(outgoingLight*vec3(.65,1.08,1.18),mirror,.065+.52*fresnel)+vec3(1.,.88,.58)*glint;
      if(effect>0.)outgoingLight+=haze*.23*smoothstep(1.46,1.6,wave)*smoothstep(.1,.7,cos(p.x*4.+seconds));
      if(effect<0.)outgoingLight+=haze*.35*smoothstep(.56,1.,sin(wildPos.y*6.+seconds*6.+sin((p.x+p.y)*17.)));
      diffuseColor.a=.69+.24*fresnel;
      `:`
      vec3 paint=texture2D(map,vMapUv).rgb*vColor.rgb;
      outgoingLight+=paint*glowTint;
      if(submerged>0.){
        vec2 p=wildPos.xz+wildPos.y*.35;
        float web=sin(p.x*2.9+sin(p.y*2.+seconds))+cos(p.y*3.7+sin(p.x+seconds*1.3));
        outgoingLight*=vec3(.53,.91,1.08);
        outgoingLight+=paint*vec3(.16,.68,.77)*submerged*(1.-smoothstep(.0,.19,abs(web)));
      }
      if(effect>1.5)outgoingLight=max(outgoingLight,paint*1.36);
      // Integrate sunlight through the nearby shadow volume on High and Ultra.
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      if(shaft>0.){
        vec3 line=wildPos-cameraPosition;
        float extent=min(25.,length(line));
        vec3 direction=normalize(line);
        float facing=max(0.,dot(direction,solar));
        if(facing>.35){
          vec3 start=(sunMatrix*vec4(cameraPosition,1.)).xyz;
          vec3 stride=(sunMatrix*vec4(direction*extent/6.,0.)).xyz;
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          float light=0.;
          for(int j=0;j<6;j++){
            vec3 uvw=start+stride*(float(j)+noise);
            light+=step(uvw.z,unpackRGBAToDepth(texture2D(directionalShadowMap[0],uvw.xy)));
          }
          outgoingLight+=vec3(1.,.76,.43)*shaft*light*extent*.0013*smoothstep(.35,1.,facing);
        }
      }
      #endif
      `}
      #include <opaque_fragment>`);
  };
}
// A sky dome keeps the horizon and distant terrain the same colour.
const vault=new THREE.Mesh(new THREE.SphereGeometry(350,48,24),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:airFX,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform vec3 haze,zenith,solar;uniform float seconds,dusk,clearSky,aurora,bow;
  void main(){
    vec3 v=normalize(dir);float h=max(v.y,0.),s=max(0.,dot(v,solar));
    vec3 col=mix(haze,zenith,smoothstep(0.,.72,h));
    col+=clearSky*(vec3(1.,.55,.23)*(.26+dusk)*pow(s,9.)+vec3(1.,.8,.4)*pow(s,180.)*1.6);
    if(aurora>0.){
      float a=atan(v.z,v.x),y=h-.43-.10*sin(a*5.+seconds*.26)-.052*sin(a*11.-seconds*.4);
      col+=aurora*mix(vec3(.04,.65,.46),vec3(.3,.09,.63),smoothstep(0.,.19,y))*exp(-abs(y)*12.)*(.65+.25*sin(81.*a+seconds));
    }
    if(bow>0.){
      float r=(dot(v,-solar)-.74)*26.;
      col+=bow*(.5+.5*cos(vec3(0.,2.,4.)+r*3.))*max(0.,1.-abs(r));
    }
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`
}));vault.renderOrder=-100;scene.add(vault);
const cloudPuffs=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial({fog:false}),240);
clouds.add(cloudPuffs);
for(let i=0;i<60;i++){
  const a=i*2.4,r=65+i%9*21;
  for(let j=0;j<4;j++)cloudPuffs.setMatrixAt(i*4+j,new THREE.Matrix4().makeScale(25-j*4,3+j,12-j).setPosition(Math.cos(a)*r+j*2,103+i%4*5+j*2,Math.sin(a)*r+j));
}
stars.material.transparent=true;
const paths=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xaccfff,fog:false,transparent:true}));
const links=[],starPos=stars.geometry.attributes.position;
for(let i=0;i<130;i++){
  const a=new THREE.Vector3().fromBufferAttribute(starPos,i);
  if(a.y<40)continue;
  for(let j=i+1;j<1600;j++){
    const b=new THREE.Vector3().fromBufferAttribute(starPos,j);
    if(a.distanceTo(b)<33){links.push(...a.toArray(),...b.toArray());if(links.length%18===0)break;}
  }
}
paths.geometry.setAttribute('position',new THREE.Float32BufferAttribute(links,3));stars.add(paths);
const phase={value:0};
moon.material.onBeforeCompile=s=>{
  s.uniforms.phase=phase;
  s.fragmentShader='uniform float phase;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=vUv*2.-1.;float z=1.-dot(p,p);
    if(z<0.||p.x*sin(phase)+sqrt(z)*cos(phase)<0.)discard;
    #include <opaque_fragment>`);
};
moon.material.defines={USE_UV:''};
const motes=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.075,transparent:true,opacity:.86,depthWrite:false}));
const dust=new Float32Array(240*3);
motes.geometry.setAttribute('position',new THREE.BufferAttribute(dust,3));motes.frustumCulled=false;scene.add(motes);
let wetUntil=0,nextLights=0,lastShadow=0;
function wilderness(now,day,under,angle){
  const t=now*.001,u=airFX,home=!playing||!DIM,wet=playing?RAIN.k:0,eye=cam.position;
  const land=playing?biome(Math.floor(eye.x),Math.floor(eye.z)):'cherry';
  const snow=land==='snow'||eye.y>62,twilight=Math.max(0,1-Math.abs(Math.sin(angle))*4)*(1-wet);
  u.submerged.value=home&&under?day*(1-wet):0;u.shaft.value=quality>=2&&home&&!under?day*(1-wet):0;u.seconds.value=t;u.solar.value.subVectors(sun.position,eye).normalize();
  u.dusk.value=twilight;u.clearSky.value=1-wet;
  if(wet>.5)wetUntil=t+35;
  u.bow.value=t<wetUntil&&day>.7?.22*(1-wet):0;
  u.aurora.value=snow?(1-day)*Math.max(0,Math.sin(t*.026)):0;
  vault.visible=home&&!under;vault.position.copy(eye);
  stars.visible=home?!under&&day<1:DIM===2;
  stars.material.opacity=home?(1-day)*(1-wet):1;paths.material.opacity=stars.material.opacity*.24;
  phase.value=(Date.now()/86400000%29.53)*Math.PI*2/29.53;
  if(home){
    scene.fog.color.lerp(new THREE.Color(0xff9874),twilight*.8);
    scene.fog.near=under?1:RD*CS*(.32-.18*wet);scene.fog.far=under?21:RD*CS*(.96-.32*wet);
    if(under)scene.fog.color.setHex(0x167b89).multiplyScalar(.16+.84*day);
    scene.background=scene.fog.color;
  }
  u.haze.value.copy(scene.fog.color);
  u.zenith.value.setHex(0x100e37).lerp(new THREE.Color(0x338add),day).lerp(new THREE.Color(0x764390),twilight*.83).lerp(u.haze.value,wet*.62);
  daylight.intensity=home?day*(1-wet*.78)*2.65:0;
  daylight.color.setHex(0xfff1cd).lerp(new THREE.Color(0xff9451),twilight);
  fillLight.color.setHex(home?0xbad7ff:0xffffff);fillLight.intensity=home?1.87+wet*.8:Math.PI;
  cloudPuffs.material.color.setScalar(.05+.93*day);
  clouds.position.set(eye.x+Math.sin(t*.018)*38,0,eye.z);
  R.shadowMap.autoUpdate=false;
  if(now-lastShadow>[500,140,75,32][quality]||!playing&&lastShadow===0){
    lastShadow=now;daylight.target.position.copy(eye);daylight.position.copy(eye).addScaledVector(u.solar.value,85);
    R.shadowMap.needsUpdate=home&&day>.03;
  }
  if(now>=nextLights){
    nextLights=now+200;const near=[];
    for(const c of (playing?CHUNKS.values():vista))if(c.emitters&&Math.abs(c.cx*16+8-eye.x)<34&&Math.abs(c.cz*16+8-eye.z)<34)
      for(const e of c.emitters){const d=(e[0]-eye.x)**2+(e[1]-eye.y)**2+(e[2]-eye.z)**2;if(d<800)near.push({d,e});}
    near.sort((a,b)=>a.d-b.d);u.sourceCount.value=Math.min(near.length,2+2*quality);
    for(let i=0;i<u.sourceCount.value;i++)lightsNear[i].fromArray(near[i].e);
  }
  motes.visible=home&&!under&&quality>0;
  if(motes.visible){
    const petals=land==='cherry',n=(snow||petals?72:15)*quality;
    motes.material.color.setHex(snow?0xffffff:petals?0xffaccd:0xffec99);
    motes.material.size=snow?.058:petals?.11:.036;
    for(let i=0;i<n;i++){
      dust[3*i]=eye.x+((i*7.11+t*.45)%22)-11+Math.sin(t+i);
      dust[3*i+1]=eye.y+7-((i*3.79+t*(snow?1.6:petals?.74:.18))%12);
      dust[3*i+2]=eye.z+((i*13.47)%22)-11;
    }
    motes.geometry.setDrawRange(0,n);motes.geometry.attributes.position.needsUpdate=true;
  }
}
// Isolated, editable-in-memory title diorama. Never load a save or run simulation here.
const vista=[],hiddenForTitle=[];
const backdrop=new Set([cam,sun,moon,stars,clouds,daylight,daylight.target,fillLight,vault,motes]);
function closeVista(){
  for(const c of vista)for(const m of [c.mesh,c.water])if(m){scene.remove(m);m.geometry.dispose();}
  for(const m of hiddenForTitle)m.visible=true;hiddenForTitle.length=0;
  vista.length=0;nextLights=lastShadow=0;
}
function makeVista(){
  for(const m of scene.children)if(m.visible&&!backdrop.has(m)){hiddenForTitle.push(m);m.visible=false;}
  $("#under").classList.add("hidden");cam.fov=70;cam.updateProjectionMatrix();
  const grid=new Map();
  for(let cx=-3;cx<3;cx++)for(let cz=-4;cz<1;cz++){
    const c={cx,cz,d:new Uint16Array(CS*CS*CH)};grid.set(cx+','+cz,c);vista.push(c);
  }
  function voxel(x,y,z,b){
    const c=grid.get((x>>4)+','+(z>>4));if(!c||y<0||y>=CH)return 0;
    const k=I(x&15,y,z&15);if(b!==undefined)c.d[k]=b;return c.d[k];
  }
  for(let x=-48;x<48;x++)for(let z=-64;z<16;z++){
    const shore=Math.abs(x-7-7*Math.sin(z*.17))-6+vn(x*.1,z*.1)*3;
    const hill=Math.max(0,-z-24)*(.28+vn(x*.09,z*.07)*.82);
    const h=Math.floor(22+Math.min(12,shore)*(.26+vn(x*.08,z*.07)*.52)+hill);
    for(let y=16;y<=Math.max(h,24);y++)voxel(x,y,z,y>h?ID.WATER:y<h?ID.STONE:h>44?ID.SNOW:h>25?ID.GRASS:ID.SAND);
    if(h<26||h>42)continue;
    if(h2(x,z)<.042||x===15&&z===3){
      const pink=h<32&&h2(z,x)<.53;
      for(let j=1;j<=6;j++)voxel(x,h+j,z,pink?ID.CHERRYLOG:ID.SPRUCELOG);
      for(let j=0;j<5;j++)for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)
        if(a*a+b*b<=(pink?10-(j-2)**2:[7,4,5,2,0][j]))voxel(x+a,h+4+j,z+b,pink?ID.CHERRYLEAVES:ID.SPRUCELEAVES);
    }else if(h2(x+43,z)<.32)voxel(x,h+1,z,h2(z,x)<.2?ID.YELLOWFLOWER:ID.TALLGRASS);
  }
  for(const c of vista)buildMesh(c,voxel);
}
function titleView(now){
  if(!vista.length){
    const prior=SEED;
    try{SEED=1;makeVista();}finally{SEED=prior;}
  }
  const t=now*.001;
  cam.position.set(3+Math.sin(t*.09)*2,32+Math.sin(t*.15)*.6,13);
  cam.lookAt(1,29,-20);hand.visible=outline.visible=crack.visible=false;
  sun.visible=clouds.visible=true;moon.visible=false;stars.position.copy(cam.position);
  sun.position.copy(cam.position).add(new THREE.Vector3(70,42,-145));sun.lookAt(cam.position);
  scene.fog.color.setHex(0xffdcad);matO.color.setScalar(1);matW.color.setScalar(1);
  wilderness(now,1,false,.15);R.render(scene,cam);
}

// ---------------- breaking: cracks that grow, and bits that fly (2026-11-29, Barbara: "make breaking animation") ----------------
const CRACK=[];for(let s=0;s<10;s++){const c=document.createElement("canvas");c.width=c.height=16;const g=c.getContext("2d");let seed=7;const r=()=>((seed=(seed*16807)%2147483647)/2147483647);
  g.fillStyle="rgba(0,0,0,.75)";const lines=2+s;for(let k=0;k<lines;k++){let x=7+Math.floor(r()*3)-1,y=7+Math.floor(r()*3)-1;const dx=r()<.5?-1:1,dy=r()<.5?-1:1;const len=2+Math.floor((s+1)*.8);for(let i=0;i<len;i++){g.fillRect(x,y,1,1);if(r()<.6)x+=dx;else y+=dy;if(r()<.25){x+=dx;y-=dy;}}}
  const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;CRACK.push(t);}
const crackM=new THREE.MeshBasicMaterial({map:CRACK[0],transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.002,1.002,1.002),crackM);crack.visible=false;scene.add(crack);
const BITS=[],bitG=new THREE.BoxGeometry(.11,.11,.11);
function burst(x,y,z,id,few){if(!BL[id]||!BL[id].t)return;const col=avgOf(id),n=few?3:14;for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(.75+Math.random()*.5)}));
    m.position.set(x+.2+Math.random()*.6,y+.2+Math.random()*.6,z+.2+Math.random()*.6);scene.add(m);BITS.push({m,v:new THREE.Vector3((Math.random()-.5)*3,1.5+Math.random()*3,(Math.random()-.5)*3),t:few?.35:.6+Math.random()*.4});}}
function stepBits(dt){for(let i=BITS.length-1;i>=0;i--){const b=BITS[i];b.t-=dt;b.v.y-=(b.fw?3:14)*dt;if(b.fw)b.v.multiplyScalar(1-dt*1.5);const p=b.m.position;const nx=p.x+b.v.x*dt,ny=p.y+b.v.y*dt,nz=p.z+b.v.z*dt;
    if(solid(get(Math.floor(nx),Math.floor(ny),Math.floor(nz)))){b.v.multiplyScalar(.3);b.v.y=Math.abs(b.v.y)*.3;}else p.set(nx,ny,nz);b.m.scale.setScalar(Math.max(.2,Math.min(1,b.t*2)));
    if(b.t<=0){scene.remove(b.m);b.m.material.dispose();BITS.splice(i,1);}}}
// what you hold: the block in your hand (or your arm), swinging when you dig or build
const hand=new THREE.Group();cam.add(hand);hand.position.set(.62,-.52,-.95);const armM=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
// Reserve a thin depth range for the hand so the cuff occludes correctly up against walls.
armM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace("#include <project_vertex>",`
  #include <project_vertex>
  gl_Position.z=gl_Position.z*.04-gl_Position.w*.96;
`);};
const arm=new THREE.Mesh(new THREE.BufferGeometry(),armM);
arm.position.set(.25,-.13,.50);arm.rotation.set(1.82,.31,0,"YXZ");arm.scale.setScalar(1.16);hand.add(arm);
let held=null,heldShown=-1,swing=0;const heldMat=new THREE.MeshBasicMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide,depthTest:false});hand.renderOrder=10;
function heldMesh(id){if(id===heldShown)return;heldShown=id;if(held){hand.remove(held);held.geometry.dispose();held=null;}const empty=!id||!BL[id]||!BL[id].t;
  arm.position.set(empty?.25:.29,empty?-.13:-.19,empty?.50:.71);
  if(empty)return;
  held=new THREE.Mesh(heldGeo(BL[id]),heldMat);held.rotation.set(.1,.7,0);held.renderOrder=10;hand.add(held);}
// the shape of a thing in someone's hand (yours in first person, and friends' in multiplayer)
function heldGeo(B){let G;if(B.plant||B.item||B.shape&&!/slab|stairs|fence/.test(B.shape)){G=new THREE.PlaneGeometry(.42,.42);const [tu,tv,ts]=tileUV(B.t[B.shape==="rep"?0:1]);const uv=G.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,tu+uv.getX(i)*ts,tv+uv.getY(i)*ts);}
  else{G=new THREE.BoxGeometry(.34,.34,.34);const uv=G.attributes.uv,ft=[1,1,0,2,1,1];for(let f=0;f<6;f++){const [tu,tv,ts]=tileUV(B.t[ft[f]]);for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,tu+uv.getX(i)*ts,tv+uv.getY(i)*ts);}}}
  return G;}
arm.renderOrder=9;

// ---------------- villagers: they walk about their village and look at you when you come near ----------------
const VILLAGERS=[];
// Each articulated part is one vertex-coloured mesh, including all its trim.
const folkCube=new THREE.BoxGeometry().toNonIndexed();
function makePerson(seed,look,role,parent=scene){
  const g=new THREE.Group(),legs=[],arms=[],parts=[],uniform=role==='guard'||role==='officer',civil=role==='town';
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  mat.userData.c=new THREE.Color(0xffffff);
  const skin=look.skin,hair=look.hair,coat=look.shirt,trim=look.acc,ink=0x211d2a,leather=0x673e33,gold=0xffc85b;
  const shade=(c,k)=>new THREE.Color(c).multiplyScalar(k);
  function part(parent,x,y,z){
    const geo=new THREE.BufferGeometry(),mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
    const p=[],n=[],rgb=[];parts.push({geo,p,n,rgb});
    const box=(x,y,z,w,h,d,c)=>{
      const col=new THREE.Color(c),a=folkCube.attributes;
      for(let i=0;i<a.position.count;i++){
        p.push(x+a.position.getX(i)*w,y+a.position.getY(i)*h,z+a.position.getZ(i)*d);
        n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));rgb.push(col.r,col.g,col.b);
      }
    };
    return [mesh,box];
  }
  const [torso,B]=part(g,0,0,0),[head,H]=part(g,0,1.47,0),[eyes,E]=part(head,0,.225,-.24);
  B(0,1.1,0,.48,.72,.27,coat);B(0,.78,0,.49,.065,.28,shade(coat,.57));
  B(0,.91,0,.50,.084,.29,leather);B(0,.91,-.153,.105,.073,.024,gold);
  B(0,1.15,-.14,.04,.39,.02,shade(coat,.57));
  for(let i=0;i<3;i++)B(0,1.02+i*.106,-.16,.027,.027,.018,gold);
  B(0,1.425,0,.49,.095,.30,trim);B(.11,1.32,-.155,.09,.19,.03,trim);
  if(uniform){
    B(-.135,1.29,-.157,.092,.106,.026,gold);B(-.135,1.29,-.173,.043,.055,.014,coat);
    B(.13,1.185,-.154,.13,.095,.028,shade(coat,.7));
  }else if(civil||role==="player"){
    B(0,1.1,.205,.39,.48,.19,leather);B(0,1.25,.23,.41,.16,.19,0xb87746);
    for(const side of [-1,1])B(side*.166,1.19,-.151,.048,.45,.03,leather);
    B(-.145,.925,-.184,.141,.15,.07,0x995632);B(-.145,.95,-.223,.04,.04,.014,gold);
  }
  if(role==="player"){
    // A trail pack, brass clasps and an enamel pin in the outfit colour.
    B(0,1.09,.309,.309,.167,.039,shade(leather,.72));
    for(const side of [-1,1]){
      B(.12*side,1.18,.329,.044,.194,.025,leather);
      B(.12*side,1.165,.345,.052,.045,.017,gold);
    }
    B(-.129,1.305,-.179,.112,.115,.023,gold);
    B(-.129,1.305,-.196,.077,.077,.022,trim);
    B(-.129,1.305,-.213,.028,.054,.012,0xfff6cf);
  }
  for(const side of [-1,1]){
    const [leg,L]=part(g,side*.114,.75,0),[arm,A]=part(g,side*.335,1.41,0);
    legs.push(leg);arms.push(arm);
    L(0,-.3,0,.21,.6,.21,look.pants);L(0,-.55,0,.217,.095,.217,shade(look.pants,.68));
    L(0,-.654,-.018,.224,.17,.257,look.shoes);L(0,-.73,-.021,.23,.04,.265,ink);
    A(0,-.243,0,.182,.583,.221,coat);A(0,-.495,0,.19,.079,.23,trim);
    A(0,-.61,0,.161,.159,.185,skin);A(-side*.078,-.6,-.078,.055,.08,.07,skin);
    A(0,-.018,0,.193,.087,.229,uniform?gold:shade(coat,1.21));
    if(role==="player"){
      A(0,-.427,0,.19,.052,.23,leather);
      A(0,-.427,-.12,.048,.045,.014,gold);
      A(0,-.35,0,.184,.025,.223,shade(coat,.6));
      L(0,-.632,-.15,.147,.031,.016,trim);
    }
    H(.239*side,.185,0,.056,.103,.093,skin);
    H(.118*side,.302,-.238,.093,.022,.018,hair);
    H(.152*side,.15,-.237,.067,.028,.015,new THREE.Color(skin).lerp(new THREE.Color(0xe76f66),.34));
    E(.112*side,0,0,.094,.079,.016,0xfff6e3);
    E(.102*side,0,-.012,.059,.082,.017,ink);E(.102*side-.01,.02,-.024,.021,.023,.008,0xffffff);
  }
  H(0,.237,0,.46,.46,.46,skin);H(0,.157,-.246,.059,.051,.05,shade(skin,.84));
  H(0,.093,-.237,.091,.018,.018,0x7e4139);H(.05,.104,-.237,.02,.021,.017,0x7e4139);
  H(0,.444,0,.495,.12,.49,hair);H(0,.294,.205,.482,.299,.08,hair);
  for(const s of [-1,1])H(s*.222,.326,-.023,.049,.166,.42,hair);
  for(let j=0;j<5;j++){
    const h=.044+((seed+j*7)%5)*.016;
    H((j-2)*.091,.418-h/2,-.239,.092,h,.039,shade(hair,j%2?.87:1.1));
  }
  let hairstyle=null;
  if(role==="player"){
    const [style,F]=part(head,0,0,0);hairstyle=style;
    switch(look.style){
      case 1:
        F(0,.375,.283,.16,.134,.108,trim);F(0,.198,.325,.199,.317,.149,hair);
        F(0,.064,.354,.139,.147,.12,shade(hair,.82));break;
      case 2:
        for(const side of [-1,1]){
          F(side*.228,.199,.077,.091,.42,.315,hair);
          F(side*.247,.035,-.068,.08,.067,.085,trim);
        }
        F(.19,.377,-.242,.105,.102,.066,trim);F(.19,.377,-.281,.046,.046,.019,gold);break;
      case 3:
        F(0,.489,0,.532,.14,.53,coat);F(0,.431,0,.552,.061,.55,trim);
        F(-.112,.588,.049,.132,.106,.13,trim);break;
      // 2026-12-14 (Barbara: "add more options for looks like more different hair style"): 12 more hair styles
      case 4: // Mohawk
        F(0,.6,.03,.11,.2,.5,hair);for(let i=0;i<4;i++)F(0,.71,-.17+i*.13,.08,.06,.08,shade(hair,1.15));break;
      case 5: // Afro
        F(0,.47,.03,.68,.42,.64,hair);for(const sd of [-1,1])F(sd*.3,.24,.04,.12,.3,.5,hair);F(0,.34,.31,.6,.4,.12,shade(hair,.9));break;
      case 6: // Long hair
        F(0,.04,.22,.5,.62,.1,hair);for(const sd of [-1,1])F(sd*.25,.1,.04,.06,.5,.36,hair);F(0,-.25,.22,.44,.06,.1,shade(hair,.85));break;
      case 7: // Bob
        for(const sd of [-1,1])F(sd*.255,.18,-.03,.07,.3,.44,hair);F(0,.18,.225,.53,.3,.08,hair);F(0,.5,-.07,.5,.05,.36,shade(hair,1.12));break;
      case 8: // Space buns
        for(const sd of [-1,1]){F(sd*.17,.57,.03,.18,.16,.18,hair);F(sd*.17,.5,.03,.2,.03,.2,trim);}break;
      case 9: // Braid
        for(let i=0;i<5;i++)F(0,.22-i*.12,.27+(i?.02:0),.12-i*.008,.1,.1,i%2?shade(hair,.85):hair);F(0,-.38,.29,.09,.06,.08,trim);break;
      case 10: // Spiky
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)F((i-1)*.15,.54+((i+j)%2)*.04,(j-1)*.15,.09,.14+((i*j)%2)*.06,.09,shade(hair,(i+j)%2?.9:1.12));break;
      case 11: // Top bun
        F(0,.56,.06,.22,.18,.22,hair);F(0,.51,.06,.24,.04,.24,trim);break;
      case 12: // Cowboy hat
        F(0,.5,0,.76,.04,.76,leather);F(0,.6,0,.46,.18,.46,shade(leather,1.15));F(0,.54,0,.47,.04,.47,trim);for(const sd of [-1,1])F(sd*.36,.53,0,.06,.04,.76,leather);break;
      case 13: // Headband
        F(0,.4,0,.5,.06,.5,trim);F(.2,.44,-.26,.1,.1,.04,trim);F(.2,.44,-.28,.04,.04,.02,gold);break;
      case 14: // Curly
        for(let i=0;i<4;i++)for(let j=0;j<4;j++)F(-.18+i*.12,.5+((i+j)%2)*.03,-.18+j*.12,.11,.08,.11,shade(hair,(i+j)%2?.86:1.12));
        for(const sd of [-1,1])for(let k=0;k<3;k++)F(sd*.25,.35-k*.1,.05,.06,.08,.3,shade(hair,k%2?.9:1.08));break;
      case 15: // Bandana
        F(0,.49,0,.52,.1,.52,trim);F(0,.43,.27,.1,.1,.06,trim);F(.05,.33,.3,.08,.14,.03,shade(trim,.85));for(let i=0;i<3;i++)F(-.15+i*.15,.49,-.265,.04,.04,.01,0xffffff);break;
      default:
        F(-.072,.501,-.06,.277,.072,.31,hair);F(.117,.478,-.168,.133,.089,.136,shade(hair,1.18));
    }
  }
  if(uniform){
    H(0,.488,0,.537,.147,.526,coat);H(0,.423,-.297,.535,.036,.17,ink);
    H(0,.5,-.27,.087,.081,.024,gold);
    if(role==='guard')H(0,.227,-.272,.411,.091,.027,ink);
  }else if(civil){
    // Match the accessories to the six existing trading jobs.
    const job=seed%6;
    if(job===2||job===3){
      B(0,1.12,-.171,.297,.341,.021,job===2?0xffeed1:leather);
      for(const x of [-.112,.112])B(x,1.25,-.189,.03,.03,.018,gold);
    }
    if(job===4){B(0,1.31,-.187,.092,.092,.03,gold);B(0,1.31,-.21,.064,.064,.024,0x4eebcd);}
    if(job===5)for(let i=0;i<3;i++)B(.067+i*.051,.915,-.182,.032,.136,.04,0xc38645);
    switch(job===0?0:job===1?3:job===5?1:2+seed%3){
      case 0:H(0,.486,0,.74,.051,.69,0xe8b459);H(0,.58,0,.477,.154,.464,0xf8cc77);H(0,.54,0,.49,.055,.48,trim);break;
      case 1:H(0,.495,0,.545,.152,.53,coat);H(0,.437,0,.56,.061,.546,trim);H(.11,.605,.06,.136,.103,.131,trim);break;
      case 2:H(0,.423,.312,.275,.245,.224,hair);H(0,.369,.291,.29,.048,.218,trim);break;
      case 3:for(const side of [-1,1])H(.224*side,.163,.103,.098,.412,.243,hair);
        H(.21,.368,-.229,.101,.105,.081,0xff8ba0);H(.21,.37,-.276,.049,.05,.02,gold);break;
      case 4:H(0,.043,-.119,.414,.103,.25,hair);for(const s of [-1,1])H(s*.193,.09,-.128,.072,.156,.228,hair);break;
    }
  }
  if(role==="player"&&look.char){
    const [extra,X]=part(head,0,0,0),c=look.char;
    if(c===1){ // Dad Ron: curly hair, bushy moustache, red tie
      for(let j=0;j<6;j++)X((j%3-1)*.16,.5+(j>2?.03:0),(j>2?.1:-.08),.15,.09,.15,shade(hair,j%2?.85:1.1));
      X(0,.118,-.258,.21,.05,.03,hair);X(-.09,.1,-.258,.05,.05,.03,hair);X(.09,.1,-.258,.05,.05,.03,hair);
      B(0,1.36,-.158,.1,.07,.03,trim);B(0,1.17,-.16,.075,.34,.025,trim);B(0,.99,-.16,.1,.07,.025,shade(trim,.8));
    }else if(c===2){ // Mom Rosa: big round bun, gold earrings, long dress
      X(0,.6,.05,.36,.26,.34,hair);X(0,.74,.05,.24,.1,.24,shade(hair,1.15));X(.13,.62,-.13,.07,.07,.03,trim);
      for(const sd of [-1,1])X(sd*.27,.08,-.02,.04,.07,.04,gold);
      B(0,.62,0,.62,.42,.38,coat);B(0,.42,0,.66,.05,.42,shade(coat,.75));B(0,1.3,-.16,.2,.05,.02,0xf4f0e8);
    }else if(c===3){ // Max: backwards cap, hood on his back
      X(0,.5,0,.5,.12,.5,trim);X(0,.47,.3,.4,.035,.2,trim);X(0,.57,0,.1,.04,.1,shade(trim,.7));
      B(0,1.38,.2,.4,.16,.12,shade(coat,.85));B(0,1.0,-.155,.28,.14,.025,shade(coat,.8));
      for(const sd of [-1,1])B(sd*.07,1.3,-.16,.02,.16,.02,0xf0f0f0);
    }else if(c===4){ // Pip: pigtails with pink bobbles, overall bib and a music-note badge
      for(const sd of [-1,1]){X(sd*.31,.3,0,.12,.12,.12,trim);X(sd*.38,.16,0,.12,.26,.12,hair);}
      B(0,1.08,-.152,.3,.32,.025,look.pants);for(const sd of [-1,1])B(sd*.11,1.3,-.152,.05,.22,.025,look.pants);
      B(0,1.12,-.17,.06,.06,.02,gold);B(.025,1.19,-.17,.015,.13,.02,gold);
    }
    if(c>2)g.scale.setScalar(.86);
  }
  for(const {geo,p,n,rgb} of parts){
    for(const [key,arr] of [['position',p],['normal',n],['color',rgb]])geo.setAttribute(key,new THREE.Float32BufferAttribute(arr,3));
  }
  g.userData={head,eyes,hairstyle,arms,legs,torso,walk:0,mats:[mat],phase:(seed%93)*.37};
  if(parent)parent.add(g);return g;
}
function villagerMesh(seed,role='town'){
  const i=seed%6,uniform=role!=='town';
  return makePerson(seed,{skin:SKINS[(seed>>3)%5],hair:HAIRS[(seed>>2)%5],
    shirt:uniform?(role==='guard'?0x394659:0x294b87):[0x188e83,0xb44848,0x475d99,0x9061a9,0xb76826,0x467653][i],
    acc:uniform?0x192e48:[0xffc152,0xffdb9b,0x72dcce,0xff9ab8,0x74ceae,0xf4b654][i],
    pants:0x32344c,shoes:0x603c33},role);
}
function removePerson(g){
  if(g.parent)g.parent.remove(g);
  g.traverse(m=>{if(m.isMesh)m.geometry.dispose();if(m.isSprite){m.material.map.dispose();m.material.dispose();}});
  for(const m of g.userData.mats)m.dispose();
}
function animatePerson(o,d,dt){
  const U=o.g.userData,t=performance.now()*.001+U.phase;
  const moving=o.walk!==U.lastWalk;U.lastWalk=o.walk;
  U.stride=(U.stride||0)+((moving?1:0)-(U.stride||0))*Math.min(1,dt*13);
  const sw=Math.sin(o.walk)*.52*U.stride;
  U.legs[0].rotation.x=sw;U.legs[1].rotation.x=-sw;
  U.arms[0].rotation.x=-sw;U.arms[1].rotation.x=sw;
  U.eyes.scale.y=t%4.3<.115?.09:1;
  U.head.position.y=1.47+Math.sin(t*2.45)*.009+Math.abs(sw)*.048;
  U.head.rotation.y=d<3.5?0:Math.sin(t*1.04)*.19;
  U.head.rotation.x=d<3.5?THREE.MathUtils.clamp(Math.atan2(P.y+EYE-o.g.position.y-1.7,d),-.4,.4):Math.sin(t*1.8)*.05;
  if(!o.cop&&d<3.5&&!o.flee){
    if(!U.greeted)U.wave=1.3;
    U.greeted=true;
  }else if(d>5)U.greeted=false;
  U.wave=Math.max(0,(U.wave||0)-dt);
  const wave=Math.min(1,U.wave*4,(1.3-U.wave)*4);
  U.arms[1].rotation.z=.06+wave*(2.23+.28*Math.sin(t*13));
  U.arms[0].rotation.z=-.06-.035*Math.sin(t*2.3);
  if(!o.hurtT)U.mats[0].color.setScalar(.29+.71*dayLight());
}
function groundAt(x,y,z){for(let k=0;k<10;k++){if(solid(get(x,Math.floor(y)-1,z))&&!solid(get(x,Math.floor(y),z))&&!solid(get(x,Math.floor(y)+1,z)))return Math.floor(y);if(solid(get(x,Math.floor(y),z)))y++;else y--;}return null;}
let villT=0;
function stepVillagers(dt){if(DIM)return;villT-=dt;if(villT<=0){villT=1;const rx=Math.floor(P.x/REG),rz=Math.floor(P.z/REG);
    for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const v=villageIn(a,b);if(!v||v.people)continue;if(Math.hypot(v.cx-P.x,v.cz-P.z)>70)continue;v.people=[];
      if(v.homes&&v.homes.length)lifeSpawn(v);else{const dead=vilDead(v);for(let i=0;i<v.n+1;i++){if(dead.includes(i))continue;const g=villagerMesh(Math.floor(h2(v.cx+i,v.cz)*1000));const sp=v.spawns&&v.spawns[i],x=sp?sp[0]+.5:v.cx+(i%2?3.5:-2.5),z=sp?sp[2]+.5:v.cz+(i%3)-1+.5;g.position.set(x,sp?sp[1]:v.h+1,z);const o={g,v,i,hp:20,tx:x,tz:z,t:0,walk:0,seed:Math.floor(h2(v.cx+i,v.cz)*1000)};v.people.push(o);VILLAGERS.push(o);}}
      copSpawn(v);townWake(v);
      if(!v.golem||!MOBS.includes(v.golem)){v.golem=addMob("golem",v.cx+5.5,v.h+1,v.cz+.5);v.golem.home=v;}}
    for(let i=VILLAGERS.length-1;i>=0;i--){const o=VILLAGERS[i];if(Math.hypot(o.v.cx-P.x,o.v.cz-P.z)>100){removePerson(o.g);VILLAGERS.splice(i,1);o.v.people=null;if(o.v.pcar){removeBoat(o.v.pcar);o.v.pcar=null;}townSleep(o.v);}}townCarTick();}
  lifeRouteTick();
  for(const o of VILLAGERS){const g=o.g,p=g.position;o.t-=dt;const dP=Math.hypot(P.x-p.x,P.z-p.z);
    if(o.hurtT>0){o.hurtT-=dt;if(o.hurtT<=0)vilTint(o,false);}
    if(vilFollow(o,dt)){}
    else if(o.cop&&copStep(o,dt)){}
    else if(o.flee>0){o.flee-=dt;if(o.life){if(o.sleep)lifeBed(o,false);o.plan=null;}const dx=p.x-P.x,dz=p.z-P.z,l=Math.hypot(dx,dz)||1,nx=p.x+dx/l*2.8*dt,nz=p.z+dz/l*2.8*dt,gy=groundAt(Math.floor(nx),p.y,Math.floor(nz));
      if(gy!==null&&Math.abs(gy-p.y)<=1.01&&!BL[get(Math.floor(nx),gy-1,Math.floor(nz))].water){p.x=nx;p.z=nz;p.y+=(gy-p.y)*Math.min(1,dt*10);}g.rotation.y=Math.atan2(-dx,-dz);o.walk+=dt*12;}
    else if(o.life)lifeStep(o,dt,dP);
    else if(dP<3.5){g.rotation.y=Math.atan2(-(P.x-p.x),-(P.z-p.z));o.walk=0;}
    else{if(o.t<=0||Math.hypot(o.tx-p.x,o.tz-p.z)<.4){const a=Math.random()*6.283,r=3+Math.random()*16;o.tx=o.v.cx+.5+Math.cos(a)*r;o.tz=o.v.cz+.5+Math.sin(a)*r;o.t=5+Math.random()*6;o.rest=Math.random()<.35?2+Math.random()*3:0;}
      if(o.rest>0){o.rest-=dt;o.walk=0;}else{const dx=o.tx-p.x,dz=o.tz-p.z,l=Math.hypot(dx,dz)||1,nx=p.x+dx/l*1.3*dt,nz=p.z+dz/l*1.3*dt;const gy=groundAt(Math.floor(nx),p.y,Math.floor(nz));
        if(gy===null||Math.abs(gy-p.y)>1.01||BL[get(Math.floor(nx),gy-1,Math.floor(nz))].water){o.t=0;o.walk=0;}else{p.x=nx;p.z=nz;p.y+=(gy-p.y)*Math.min(1,dt*10);g.rotation.y=Math.atan2(-dx,-dz);o.walk+=dt*7;}}}
    animatePerson(o,dP,dt);if(o.life)lifePost(o,dt);
    // you can't walk through them either
    if(dP<.65&&Math.abs(P.y-p.y)<1.6){const l=dP||1;P.x=p.x+(P.x-p.x)/l*.65;P.z=p.z+(P.z-p.z)/l*.65;}}}

// ---- 2026-12-14 (Barbara: "make the villagers actually live their lives like go to work, talk to each other, have families and go home to sleep at night") ----
// Every home in a town has a family (a surname, one or two grown-ups, up to two kids). On the clock:
//   sunrise  — they get up and walk to work (bank, shop, farm, park, café, fire station, school) and the kids walk to school
//   evening  — grown-ups meet a friend at the square or along the street and chat (speech bubbles); kids play tag round the fountain
//   dusk     — everyone walks home for dinner, then goes upstairs to bed and sleeps till morning
// The family, the job and what they're doing now show when you right-click someone. It all comes from the world seed and the shared clock,
// so friends in multiplayer see the same families doing the same things.
const LIFE_FIRST=["Ada","Ben","Cleo","Dev","Elsa","Finn","Gia","Hugo","Iris","Jay","Kai","Lena","Milo","Nia","Omar","Pia","Quinn","Rosa","Sami","Tess","Uma","Vic","Wren","Yuri","Zoe","Remy","Lola","Theo","Maya","Otto"];
const LIFE_KIDS=["Pip","Bea","Ziggy","Lulu","Toby","Mimi","Rory","Dot","Ollie","Fern","Kit","Juno","Benny","Poppy","Leo","Sunny"];
const LIFE_FAM=["Rivera","Brook","Okafor","Lindqvist","Moreau","Tanaka","Price","Novak","Haddad","Quill","Fenwick","Amari","Castillo","Holm","Bishop","Patel","Marsh","Delgado","Kovac","Sato"];
const LIFE_JOB={bank:"works at the bank 🏦",shop:"runs the shop 🛒",farm:"works on the farm 🌾",park:"looks after the park 🌳",cafe:"works at the café ☕",fire:"is a firefighter 🚒",school:"is the teacher 🏫",square:"keeps the town tidy 🧹"};
const LIFE_AT={bank:"the bank",shop:"the shop",farm:"the farm",park:"the park",cafe:"the café",fire:"the fire station",school:"school",square:"the square"};
const LIFE_CHAT=[["How was work today, {b}?","Busy! {w} was packed."],["Did you see the laser show last night?","So pretty! 🌈"],["My kids want a pet llama 🦙","Ha! Ours want a dragon 🐉"],
  ["Have you met the new neighbours?","Yes — they seem nice!"],["The bank paid me interest today 💎","Lucky you!"],["Watch out for monsters tonight 👾","I'll stay inside! 🏠"],
  ["What's for dinner, {b}?","Pumpkin pie! 🥧"],["Lovely day today ☀️","Perfect for the park."],["Did you hear the police chase? 🚓","The whole town did!"],["I'm going to build a treehouse 🌳","Can I help?"],
  ["Hello {b}! 👋","Hi {a}! Nice to see you."],["The café has new cakes 🍰","I'll get one tomorrow!"]];
const LIFE_RAIN=[["What a lot of rain ☔","Good for the farm, though."],["I forgot my umbrella! ☔","Run home quick!"]];
const LIFE_KIDTALK=["You're it! 🏃","Can't catch me!","Tag! 😆","Wheee!","Again! Again!"];
function lifeTown(v){   // the families and the places in a town (worked out once per town)
  if(v.life)return v.life;const H=v.homes||[],W=v.work||{},hh=(i,j)=>h2(v.cx*7+i*131,v.cz*3-j*71);
  const jobs=["bank","shop","farm","park","cafe","fire","school","square"].filter(j=>j==="square"||(W[j]&&W[j].length));
  const social=[];const S=(a,b,c,d)=>{const y=v.h+1;social.push({x:v.cx+a,y,z:v.cz+b,yaw:Math.atan2(-(c-a),-(d-b)),act:'chat'},{x:v.cx+c,y,z:v.cz+d,yaw:Math.atan2(-(a-c),-(b-d)),act:'chat'});};
  S(-4,-1,-4,1);S(4,-1,4,1);S(-1,-4,1,-4);S(-1,4,1,4);
  for(const t of [10,14,18,22,26])for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=v.big?2:1;S(ax*t-az*q,az*t+ax*q,ax*(t+1)-az*q,az*(t+1)+ax*q);}
  const fams=[];let k=0,teacher=false;
  H.slice(0,10).forEach((h,hi)=>{const n1=Math.floor(hh(hi,1)*LIFE_FAM.length),fam=LIFE_FAM[n1],adults=hh(hi,2)<.25?1:2,kids=Math.floor(hh(hi,3)*3);const F={home:h,name:fam,people:[]};
    for(let m=0;m<adults+kids;m++){const kid=m>=adults,seed=Math.floor(hh(hi,10+m)*1000);let job=null;
      if(!kid){if(hi===0&&m===0&&W.bank)job="bank";else if(hi===1&&m===0&&W.shop)job="shop";else if(!teacher&&W.school&&m===1){job="school";teacher=true;}
        else{const pref=["farm","park","cafe","fire","bank","square"][seed%6];job=jobs.includes(pref)?pref:jobs[Math.floor(hh(hi,20+m)*jobs.length)];}}
      const name=kid?LIFE_KIDS[Math.floor(hh(hi,30+m)*LIFE_KIDS.length)]:LIFE_FIRST[Math.floor(hh(hi,40+m)*LIFE_FIRST.length)];
      F.people.push({i:300+hi*4+m,seed,kid,job,name,fam:F,bed:Math.min(m,3),off:(hh(hi,50+m)-.5)*.03,soc:kid?null:k++});}
    fams.push(F);});
  return v.life={fams,social};}
// where someone should be right now
function lifePlan(o){const L=o.L,v=o.v,c=(clock-L.off+1)%1,W=v.work||{},home=L.fam.home;
  const at=(list,n)=>list&&list.length?list[n%list.length]:null;
  const T=v.life;T.play=T.play||{x:v.cx,y:v.h+1,z:v.cz+4,yaw:0,act:'play'};
  if(L.kid){if(c>=.03&&c<.33)return {k:"school",s:W.desks?at(W.desks,L.i*7+L.seed):at(W.park,L.i)||T.play};
    if(c>=.33&&c<.46)return {k:"play",s:T.play};if(c>=.46&&c<.53)return {k:"home",s:home.live[L.bed%4]};return {k:"bed",s:home.in};}
  if(c>=.02&&c<.36){if(L.job==="square")return {k:"work",s:L.sweep||(L.sweep={x:v.cx+(L.seed%2?5:-5),y:v.h+1,z:v.cz+(L.seed%3)-1,yaw:L.seed,act:'sweep'})};return {k:"work",s:at(W[L.job],L.i+L.seed)};}
  if(c>=.36&&c<.46)return {k:"social",s:at(o.v.life.social,L.soc)};
  if(c>=.46&&c<.56)return {k:"home",s:home.live[L.bed%4]};return {k:"bed",s:home.in};}
function lifeDoing(o){const L=o.L;if(!L)return "";if(o.sleep)return "asleep in bed 💤";const p=o.plan||{};
  if(o.route&&o.route.length)return p.k==="bed"||p.k==="home"?"walking home 🏠":p.k==="work"?`on the way to ${LIFE_AT[L.job]}`:p.k==="school"?"walking to school 🎒":"out for a walk";
  return p.k==="work"?`working at ${LIFE_AT[L.job]}`:p.k==="school"?(o.v.work&&o.v.work.desks?"at school ✏️":"playing at the park 🌳"):p.k==="play"?"playing tag 🏃":p.k==="social"?(o.pal?`chatting with ${o.pal.L.name}`:"waiting for a friend"):p.k==="home"?"at home having dinner 🍲":"at home";}
// ---- walking routes: a short search over the blocks of the town (doors count as open) ----
const lifeDoor=b=>b&&BL[b]&&BL[b].shape==="door";
const lifeOpen=b=>!solid(b)||lifeDoor(b);
function lifeStand(x,y,z){for(const dy of [0,1,-1]){const ny=y+dy,f=get(x,ny-1,z);if(lifeOpen(get(x,ny,z))&&lifeOpen(get(x,ny+1,z))&&solid(f)&&!lifeDoor(f)&&!BL[get(x,ny,z)].water&&!BL[f].water)return ny;}return null;}
function lifeRoute(sx,sy,sz,tx,ty,tz){if(sx===tx&&sz===tz)return [];const key=(x,z)=>(x-sx+512)*2048+(z-sz+512),H=(x,z)=>{const dx=Math.abs(x-tx),dz=Math.abs(z-tz);return Math.max(dx,dz)+.41*Math.min(dx,dz);};
  const g=new Map(),from=new Map(),Y=new Map(),heap=[];const push=(f,k)=>{heap.push([f,k]);let i=heap.length-1;while(i){const j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}};
  const pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m;}}return t;};
  const k0=key(sx,sz);g.set(k0,0);Y.set(k0,sy);push(H(sx,sz),k0);let n=0;const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
  while(heap.length&&n++<16000){const [,k]=pop(),x=Math.floor(k/2048)-512+sx,z=k%2048-512+sz,y=Y.get(k),gk=g.get(k);
    if(x===tx&&z===tz&&Math.abs(y-ty)<=1){const out=[];let c=k;while(c!==k0){out.push([Math.floor(c/2048)-512+sx+.5,Y.get(c),c%2048-512+sz+.5]);c=from.get(c);}return out.reverse();}
    for(const [dx,dz,w] of D){const nx=x+dx,nz=z+dz;if(Math.abs(nx-sx)>140||Math.abs(nz-sz)>140)continue;const ny=lifeStand(nx,y,nz);if(ny===null)continue;
      if(dx&&dz&&(lifeStand(x+dx,y,z)!==y||lifeStand(x,y,z+dz)!==y||ny!==y))continue;   // no cutting corners
      const nk=key(nx,nz),ng=gk+w+(ny!==y?.5:0);if(g.has(nk)&&g.get(nk)<=ng)continue;g.set(nk,ng);from.set(nk,k);Y.set(nk,ny);push(ng+H(nx,nz),nk);}}
  return null;}
function lifeFix(s){for(let r=0;r<=2;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const y=lifeStand(s.x+dx,s.y,s.z+dz);if(y!==null)return [s.x+dx,y,s.z+dz];}return [s.x,s.y,s.z];}
const LIFEQ=[];   // people waiting for a route (one is worked out per frame)
// ---- speech bubbles ----
function lifeSay(o,text,t){const g=o.g;let sp=o.bub;if(!sp){const c=document.createElement("canvas");c.width=512;c.height=96;sp=o.bub=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));sp.userData.cv=c;g.add(sp);}
  const c=sp.userData.cv,x=c.getContext("2d");x.clearRect(0,0,512,96);x.font="bold 38px sans-serif";const w=Math.min(500,x.measureText(text).width+36);
  x.fillStyle="rgba(255,255,255,.93)";x.beginPath();if(x.roundRect)x.roundRect((512-w)/2,6,w,72,22);else x.rect((512-w)/2,6,w,72);x.fill();x.beginPath();x.moveTo(246,77);x.lineTo(266,77);x.lineTo(256,92);x.fill();
  x.fillStyle="#222";x.textAlign="center";x.fillText(text,256,56);sp.material.map.needsUpdate=true;sp.scale.set(3.2,.6,1);sp.position.set(0,(o.L&&o.L.kid?2.9:2.45)+(o.sleep?-1.4:0),0);if(o.sleep)sp.position.z=0;sp.visible=true;o.bubT=t||3;}
// ---- people ----
function lifeSpawn(v){const T=lifeTown(v),dead=vilDead(v);
  for(const F of T.fams)for(const L of F.people){if(dead.includes(L.i))continue;const g=villagerMesh(L.seed);if(L.kid)g.scale.setScalar(.66);
    const o={g,v,i:L.i,hp:L.kid?12:20,tx:0,tz:0,t:0,walk:0,seed:L.seed,L,life:true};o.plan=lifePlan(o);const s=o.plan.s;
    if(o.plan.k==="bed")lifeBed(o,true);else{const f=lifeFix(s);o.goal=f;g.position.set(f[0]+.5,f[1],f[2]+.5);g.rotation.y=s.yaw;}
    v.people.push(o);VILLAGERS.push(o);}}
function lifeBed(o,on){const g=o.g,L=o.L,h=L.fam.home;g.rotation.order="YXZ";
  const sc=L.kid?.66:1;if(on){const b=h.beds[L.bed],q=h.q,k=L.kid?.66:.8,back=.45-2.14*k,oy=1+.32*k;o.sleep=true;g.scale.setScalar(k);g.rotation.set(Math.PI/2,Math.atan2(q[0],q[1]),0);
    g.position.set(b.x+.5+q[0]*back,b.y+oy,b.z+.5+q[1]*back);o.route=null;if(o.bub)o.bub.visible=false;
    // tucked in: a blanket over them, hanging down past the end of the bed
    if(!o.quilt){const col=[0xc0504d,0x4f81bd,0x9bbb59,0x8064a2,0xf79646,0x4bacc6][Math.floor(h2(L.fam.name.length*31,L.fam.name.charCodeAt(0))*6)],m=new THREE.MeshLambertMaterial({color:col});m.userData.c=new THREE.Color(col);g.userData.mats.push(m);
      const over=(-.5-back)/k,drop=oy/k,a=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.45,.7),m),d=new THREE.Mesh(new THREE.BoxGeometry(1.05,over+.1,drop),m);a.position.set(0,.62,0);d.position.set(0,(over-.1)/2,drop/2);o.quilt=[a,d];g.add(a,d);}
    o.quilt.forEach(m=>m.visible=true);}
  else{o.sleep=false;g.scale.setScalar(sc);g.rotation.set(0,h.in.yaw,0);g.position.set(h.in.x+.5,h.in.y,h.in.z+.5);if(o.quilt)o.quilt.forEach(m=>m.visible=false);}}
function lifeStep(o,dt,dP){const g=o.g,p=g.position,L=o.L,plan=lifePlan(o),s=plan.s;if(!s)return;
  if(o.bubT>0){o.bubT-=dt;if(o.bubT<=0&&o.bub)o.bub.visible=false;}
  if(o.sleep){if(plan.k!=="bed"){lifeBed(o,false);o.plan=null;return;}else{o.zT=(o.zT||0)-dt;if(o.zT<=0){o.zT=6+Math.random()*6;if(dP<14)lifeSay(o,"💤",2.5);}}o.walk=0;o.plan=plan;return;}
  const changed=!o.plan||o.plan.s!==s;o.plan=plan;
  if(changed){o.route=null;o.pal=null;o.stuck=0;o.arrived=false;o.goal=null;if(Math.hypot(s.x+.5-p.x,s.z+.5-p.z)>1.2&&!LIFEQ.includes(o))LIFEQ.push(o);else o.goal=[Math.floor(p.x),Math.round(p.y),Math.floor(p.z)];
    if(plan.k==="work"&&L.kid===false&&Math.random()<.4)lifeSay(o,["Off to work! 👋","Morning! ☀️","See you later!"][Math.floor(Math.random()*3)],2.5);
    if(plan.k==="home"&&L.bed===0&&L.fam.people.length>1)setTimeout(()=>{if(VILLAGERS.includes(o)&&!o.sleep)lifeSay(o,"Dinner's ready! 🍲",3);},9000);}
  if(o.route&&o.route.length){const w=o.route[0],dx=w[0]-p.x,dz=w[2]-p.z,l=Math.hypot(dx,dz),sp=(L.kid?2.6:2.2)*dt;
    if(l<=sp){p.x=w[0];p.z=w[2];o.route.shift();}else{p.x+=dx/l*sp;p.z+=dz/l*sp;}p.y+=(w[1]-p.y)*Math.min(1,dt*10);g.rotation.y=Math.atan2(-dx,-dz);o.walk+=dt*(L.kid?10:8);
    // people who meet on the way say hello
    if(!o.hiT||o.hiT<0){o.hiT=4;for(const q of VILLAGERS)if(q!==o&&q.L&&!q.sleep&&q.g.position.distanceTo(p)<2.2&&Math.random()<.3){lifeSay(o,L.kid?"Hi! 👋":`Hi ${q.L.name}! 👋`,2.2);break;}}else o.hiT-=dt;
    return;}
  if(o.route===null&&LIFEQ.includes(o)){o.walk=0;return;}   // still working out the way
  const G=o.goal||[s.x,s.y,s.z],far=Math.hypot(G[0]+.5-p.x,G[2]+.5-p.z);
  if(far>.8&&!(o.route&&o.route.length===0)){o.stuck=(o.stuck||0)+dt;   // no way through: slip there when you're not watching
    if(o.stuck>3&&(dP>18||o.stuck>25)){p.set(G[0]+.5,G[1],G[2]+.5);o.stuck=0;o.route=[];}else if(o.stuck>3&&o.stuck%8<dt&&!LIFEQ.includes(o))LIFEQ.push(o);o.walk=0;return;}
  // arrived
  if(plan.k==="bed"){lifeBed(o,true);return;}
  o.arrived=true;
  o.walk=0;let yaw=s.yaw;const t=performance.now()*.001;
  if(plan.k==="play"){const a=t*(.9+(L.i%3)*.1)+L.i*1.7,r=4.6;const nx=o.v.cx+.5+Math.cos(a)*r,nz=o.v.cz+.5+Math.sin(a)*r;yaw=Math.atan2(-(nx-p.x),-(nz-p.z));p.x=nx;p.z=nz;o.walk+=dt*11;
    o.kT=(o.kT||Math.random()*6)-dt;if(o.kT<=0){o.kT=5+Math.random()*6;if(dP<20)lifeSay(o,LIFE_KIDTALK[Math.floor(Math.random()*LIFE_KIDTALK.length)],1.8);}}
  if(plan.k==="social"){const pi=L.soc^1,pal=VILLAGERS.find(q=>q.L&&q.v===o.v&&q.L.soc===pi&&q.plan&&q.plan.k==="social"&&q.arrived&&!q.route);o.pal=pal||null;
    if(pal){yaw=Math.atan2(-(pal.g.position.x-p.x),-(pal.g.position.z-p.z));if(L.soc<pi){o.cT=(o.cT??1+Math.random()*2)-dt;if(o.cT<=0){o.cT=7;
      const set=RAIN.on?LIFE_RAIN:LIFE_CHAT,[a,b]=set[Math.floor(Math.random()*set.length)],f=x=>x.replace("{a}",L.name).replace("{b}",pal.L.name).replace("{w}",LIFE_AT[L.job]?LIFE_AT[L.job][0].toUpperCase()+LIFE_AT[L.job].slice(1):"Town");
      if(dP<24){lifeSay(o,f(a),3);setTimeout(()=>{if(VILLAGERS.includes(pal)&&o.pal===pal)lifeSay(pal,f(b),3);},3200);}}}}}
  if(dP<3.5&&plan.k!=="play")yaw=Math.atan2(-(P.x-p.x),-(P.z-p.z));g.rotation.y+=(Math.atan2(Math.sin(yaw-g.rotation.y),Math.cos(yaw-g.rotation.y)))*Math.min(1,dt*6);}
function lifeRouteTick(){const o=LIFEQ.shift();if(!o||!VILLAGERS.includes(o)||o.sleep)return;const s=o.plan&&o.plan.s;if(!s)return;const p=o.g.position;
  const G=lifeFix(s);o.goal=G;const r=lifeRoute(Math.floor(p.x),Math.round(p.y),Math.floor(p.z),G[0],G[1],G[2]);o.route=r||false;}
// after the usual animation: working arms, sleeping, kids
function lifePost(o,dt){const U=o.g.userData;if(o.sleep){U.eyes.scale.y=.09;U.legs[0].rotation.x=U.legs[1].rotation.x=0;U.arms[0].rotation.x=U.arms[1].rotation.x=0;U.arms[0].rotation.z=U.arms[1].rotation.z=0;U.head.rotation.set(0,0,0);U.greeted=true;return;}
  const s=o.plan&&o.plan.s;if(!s||o.route&&o.route.length||!o.arrived)return;const t=performance.now()*.001+U.phase;
  if(s.act==="farm"||s.act==="sweep"){U.arms[0].rotation.x=U.arms[1].rotation.x=-.7+Math.sin(t*4)*.5;}
  else if(s.act==="work"||s.act==="desk"){U.arms[1].rotation.x=-.9+Math.sin(t*5)*.25;}
  else if(s.act==="teach"){U.arms[1].rotation.x=-1.6+Math.sin(t*1.5)*.3;}
  else if(s.act==="learn"){U.head.rotation.x=.25+Math.sin(t*.7)*.1;}}
function lifeInfo(o){const L=o.L;if(!L)return "";const others=L.fam.people.filter(x=>x!==L).map(x=>x.name+(x.kid?" (kid)":""));
  return `<div class="lbl" style="font-weight:normal">👤 <b>${esc(L.name)} ${esc(L.fam.name)}</b> — ${L.kid?(o.v.work&&o.v.work.desks?"a kid who goes to school 🎒":"a kid (no school in this town, so the park all day! 🌳)"):LIFE_JOB[L.job]||""}${others.length?` · lives with ${esc(others.join(", "))}`:" · lives alone"} · right now: ${esc(lifeDoing(o))}</div>`;}

// villagers can be hit (and killed) — but the village's iron golem sees it and comes after you
let vgT=0;function villGolemTick(dt){vgT-=dt;if(vgT>0||DIM)return;vgT=1;for(const v of new Set(VILLAGERS.map(o=>o.v))){if(v.madT>0)v.madT--;if(v.golem&&MOBS.includes(v.golem))continue;
    if(v.gT===undefined)v.gT=(v.golem&&v.golem.hp<=0)?300:2;v.gT--;if(v.gT>0)continue;v.gT=undefined;v.golem=addMob("golem",v.cx+5.5,v.h+1,v.cz+.5);v.golem.home=v;if(v.madT>0&&survival())v.golem.angry=60;}}
function vilKey(v){return pk(v.cx,0,v.cz);}
function vilDead(v){const M=META[vilKey(v)];return (M&&M.vdead)||[];}
function vilTint(o,on){o.g.traverse(c=>{if(c.material&&c.material.color){if(on){c.userData.c0=c.userData.c0??c.material.color.getHex();c.material.color.setHex(0xff5050);}else if(c.userData.c0!==undefined)c.material.color.setHex(c.userData.c0);}});}
function angerGolems(v){let n=0;for(const m of MOBS)if(m.K.golem&&!m.tamed&&(m.home===v||m.g.position.distanceTo(v.g0||new THREE.Vector3(v.cx,v.h,v.cz))<40)){if(!(m.angry>0))n++;m.angry=60;}return n;}
function hitVillager(o,dmg){if(!survival()&&MODE!=="creative")return;const p=o.g.position,dx=p.x-P.x,dz=p.z-P.z,l=Math.hypot(dx,dz)||1;
  o.hp=(o.hp??20)-dmg;o.v.madT=120;o.hurtT=.3;vilTint(o,true);const kx=p.x+dx/l*.5,kz=p.z+dz/l*.5;if(!solid(get(Math.floor(kx),Math.floor(p.y),Math.floor(kz)))){p.x=kx;p.z=kz;}
  tone(260,170,.25,"sine",.07);pop(600,.08,.3);for(const q of VILLAGERS)if(q.v===o.v&&!q.cop)q.flee=8;if(o.v.town&&survival())copAlarm(o.v,o.cop?"👮 You hit a police officer!":"📞 Someone called the police!");
  const n=survival()?angerGolems(o.v):0;if(n)toast("😠 The iron golem saw that — it's coming for you!",2200);else if(o.hp>0)toast("“Hmm!” The villager runs away.",1400);
  if(o.hp<=0)killVillager(o);}
function killVillager(o){const p=o.g.position;burst(Math.floor(p.x),Math.floor(p.y+1),Math.floor(p.z),ID.REDWOOL);burstColor(p.x,p.y+1,p.z,0xffffff,10);removePerson(o.g);
  VILLAGERS.splice(VILLAGERS.indexOf(o),1);if(o.v.people)o.v.people.splice(o.v.people.indexOf(o),1);const k=vilKey(o.v),M=META[k]||(META[k]={});M.vdead=[...(M.vdead||[]),o.i];
  if(typeof WIN!=="undefined"&&WIN&&WIN.vil===o&&typeof closeWin==="function")closeWin();tone(220,90,.5,"sine",.07);toast("💀 The villager is gone — and won't come back.",2200);saveSoon();}
// ---- 2026-12-06 gardens: hidden hedge gardens out in the wild (fountain, flower beds, lanterns and a gardener's chest), and wild tulips, roses and lavender ----
function gardenGen(X0,Z0,put,chest){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const r=h2(x*53+17,z*31-29);if(r>.006)continue;const bio=biome(x,z);if(!["plains","forest","cherry"].includes(bio))continue;const h=heightAt(x,z);if(h<=SEA)continue;
    put(x,h+1,z,[ID.ROSE,ID.PINKTULIP,ID.ORANGETULIP,ID.WHITETULIP,ID.LAVENDER][Math.floor(r/.006*5)],"soft");}
  if(h2(X0*.41-3,Z0*.23+19)>.045)return;const cx=X0+7+Math.floor(h2(X0+9,Z0)*2),cz=Z0+7+Math.floor(h2(X0,Z0+9)*2),bio=biome(cx,cz);if(!["plains","forest","cherry"].includes(bio))return;const h=heightAt(cx,cz);if(h<=SEA+1)return;
  let lo=h,hi=h;for(const [a,b] of [[-6,-6],[6,-6],[-6,6],[6,6]]){const hh=heightAt(cx+a,cz+b);lo=Math.min(lo,hh);hi=Math.max(hi,hh);}if(hi-lo>4)return;
  const Q=[[ID.ROSE,ID.WHITETULIP],[ID.PINKTULIP,ID.LAVENDER],[ID.ORANGETULIP,ID.YELLOWFLOWER],[ID.LAVENDER,ID.BLUEFLOWER]];
  for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){const x=cx+dx,z=cz+dz,ax=Math.abs(dx),az=Math.abs(dz),ring=ax===6||az===6;
    for(let y=h-3;y<h;y++)put(x,y,z,ID.DIRT);for(let y=h+1;y<=h+5;y++)put(x,y,z,0);
    if(ring){put(x,h,z,ID.GRASS);if(dx===0||dz===0){put(x,h,z,ID.PATH);continue;}put(x,h+1,z,ID.HEDGE);put(x,h+2,z,ID.HEDGE);continue;}
    if(ax<=1&&az<=1){put(x,h,z,ID.STONEBRICKS);put(x,h+1,z,ax+az===0?ID.WATER:ID.STONEBRICKS);continue;}
    if(dx===0||dz===0||ax===2&&az<=2||az===2&&ax<=2){put(x,h,z,ID.PATH);continue;}
    put(x,h,z,ID.GRASS);if(ax===5&&az===5){put(x,h+1,z,ID.OAKFENCE);put(x,h+2,z,ID.LANTERN);continue;}
    const q=Q[(dx>0?1:0)+(dz>0?2:0)];if(ax===4&&az===4){put(x,h+1,z,ID.FLOWERINGAZALEA);continue;}put(x,h+1,z,q[(ax+az)%2]);}
  put(cx,h+2,cz,0);chest(cx-5,h+1,cz-3,"garden");put(cx+3,h+1,cz+5,ID.WATERCAULDRON);}
// ---------------- you ----------------
const P={x:.5,y:60,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false,fly:false,inWater:false},HW=.3;let PH=1.8,EYE=1.62;
// 2026-12-14 crouch: hold C (phones: 🧎) to be under one block tall and squeeze through one-block gaps; you stand back up only where there's room
function crouchStep(dt){const want=keys.KeyC&&!P.fly&&!P.ladder&&!P.inWater&&!P.glide;if(want)P.crouch=true;else if(P.crouch&&!aabbHit(P.x-HW,P.y,P.z-HW,P.x+HW,P.y+1.8-.001,P.z+HW))P.crouch=false;
  PH=P.crouch?.9:1.8;const e=P.crouch?.78:1.62;EYE+=(e-EYE)*Math.min(1,dt*14);if(Math.abs(e-EYE)<.002)EYE=e;}
let MODE="survival",SEL=0,START={x:0,z:0};
const keys={};let locked=false,playing=false,clock=.3,lastSpace=0;
// does a box bump into the world? Whole blocks fill their cell; shaped blocks (slabs, stairs, doors, fences …) only their little boxes
function aabbHit(x0,y0,z0,x1,y1,z1){for(let bx=Math.floor(x0);bx<=Math.floor(x1);bx++)for(let by=Math.floor(y0)-1;by<=Math.floor(y1);by++)for(let bz=Math.floor(z0);bz<=Math.floor(z1);bz++){const b=get(bx,by,bz);if(!solid(b))continue;
    if(!BL[b].shape){if(by>=Math.floor(y0))return true;continue;}
    for(const q of boxesOf(b,bx,by,bz,true))if(bx+q[0]<x1&&bx+q[3]>x0&&by+q[1]<y1&&by+q[4]>y0&&bz+q[2]<z1&&bz+q[5]>z0)return true;}return false;}
const boxHit=(x,y,z)=>aabbHit(x-HW,y,z-HW,x+HW,y+PH-.001,z+HW);
// 2026-12-14 (Barbara: "players can't go into blocks on teleport"): after any teleport (/tp, bring a friend, Shadow pearl, bed, warp pad)
// lift the player to the first open space above; if the ground there hasn't loaded yet, hold them still until it has, then check again.
function tpUnstick(){if(!boxHit(P.x,P.y,P.z))return;let y=Math.floor(P.y)+1;while(y<CH-2&&boxHit(P.x,y,P.z))y++;P.y=y;P.vy=0;ME.peak=null;}
function tpSafe(){ME.tpFix=2.5;if(CHUNKS.has(ck(Math.floor(P.x/CS),Math.floor(P.z/CS))))tpUnstick();}
function tpTick(dt){if(!(ME.tpFix>0)||ME.dead)return;if(!CHUNKS.has(ck(Math.floor(P.x/CS),Math.floor(P.z/CS)))){ME.tpFix=Math.max(ME.tpFix,1);ME.tpY=ME.tpY??P.y;P.y=ME.tpY;P.vx=P.vy=P.vz=0;return;}
  ME.tpY=null;ME.tpFix-=dt;tpUnstick();}
const onLadder=()=>{for(const dy of [.1,1]){const B_=BL[get(Math.floor(P.x),Math.floor(P.y+dy),Math.floor(P.z))],s=B_.shape;if(s==="ladder"||B_.climb)return 1;if(s==="scaffold")return 2;}return 0;};
function spawn(){let x=.5,z=.5;
  // start next to a village when there is one nearby
  let best=null;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const v=villageIn(a,b);if(v&&(!best||Math.hypot(v.cx,v.cz)<Math.hypot(best.cx,best.cz)))best=v;}
  if(best){x=best.cx+.5;z=best.cz-5.5;}else for(let k=0;k<200;k++){const h=heightAt(Math.floor(x),Math.floor(z));if(h>SEA+1)break;x+=17;z+=11;}
  P.x=x;P.z=z;P.y=heightAt(Math.floor(x),Math.floor(z))+1.01;while(boxHit(P.x,P.y,P.z))P.y++;P.vx=P.vy=P.vz=0;P.yaw=best?Math.PI:0;}
function step(dt){if(P.ride){rideStep(dt);return;}if(ME.zip){zipStep(dt);return;}crouchStep(dt);const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);const under=get(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z));const web=get(Math.floor(P.x),Math.floor(P.y+.2),Math.floor(P.z))===ID.COBWEB||get(Math.floor(P.x),Math.floor(P.y+1.2),Math.floor(P.z))===ID.COBWEB;if(web)P.vy=Math.max(-1,Math.min(1,P.vy));
  const sp=(web?.15:1)*(ME.fx&&ME.fx.slow>0?.55:1)*(ME.fx&&ME.fx.shock>0?.6:1)*(under===ID.SOULSAND&&!P.fly?.45:1)*(under===ID.HONEYBLOCK&&!P.fly?.4:1)*(blocking()?.4:1)*(ME.fx&&ME.fx.swift>0?1.4:1)*(P.fly?11:keys.ShiftLeft||keys.ShiftRight?5.6:4.3)*(skating(under)?2.1:1)*powderSlow()*(ME.speedT>0&&!P.fly?2:1)*(P.inWater&&!P.fly?.55:1)*((keys.KeyC||P.crouch)&&!P.fly?.35:1)*(MOD("speed")?1.8:1)*(ME.spdMul||1)*(ME.frozen?0:1);
  const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);let mx=(-sx*fw+cz*st),mz=(-cz*fw-sx*st);const l=Math.hypot(mx,mz)||1;mx=mx/l*sp*(fw||st?1:0);mz=mz/l*sp*(fw||st?1:0);
  if(ME.sled)sledVel(dt,fw);else{const k=(P.ground||P.fly?1:.35)*(skating(under)?.3:MOD("slippery")&&P.ground?.12:1);P.vx+=(mx+FLW[0]-P.vx)*Math.min(1,dt*10*k);P.vz+=(mz+FLW[1]-P.vz)*Math.min(1,dt*10*k);}
  const head=get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z)),feet=get(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z));P.inWater=BL[feet].water||BL[head].water;
  if(P.fly){P.vy=((keys.Space?1:0)-(keys.ShiftLeft||keys.ShiftRight?1:0))*9*(ME.frozen?0:1);}
  else if(P.inWater){P.vy=Math.max(-3,P.vy-9*dt);if(keys.Space)P.vy=Math.min(4,P.vy+22*dt);}
  else if(ME.fx&&ME.fx.levit>0&&!(ME.fx.slowfall>0)){P.vy+=(2.8-P.vy)*Math.min(1,dt*4);}else{P.vy-=(MOD("moon")?9:28)*dt;if(keys.Space&&P.ground&&!ME.frozen){P.vy=(ME.fx&&ME.fx.leap>0?11.5:8.6)*(under===ID.HONEYBLOCK?.6:1);P.ground=false;}}
  grapPull(dt);jetThrust(dt);
  // ladders: hold W or Space to climb, Shift to hold on, otherwise slide down slowly
  P.ladder=!P.fly&&onLadder();if(P.ladder===2){if(keys.Space)P.vy=4;else if(keys.KeyC)P.vy=-2.6;else P.vy=Math.max(0,P.vy);}else if(P.ladder){if(keys.KeyW||keys.Space)P.vy=3.4;else if(keys.ShiftLeft||keys.ShiftRight)P.vy=0;else P.vy=Math.max(P.vy,-2.4);}
  if(P.glide){if(P.ground||P.inWater||P.fly||!(ARM[1]&&ARM[1].id===ID.GLIDER))P.glide=false;else glideStep(dt);}
  kiteFall(dt);if(ME.fx&&ME.fx.slowfall>0&&!P.fly)P.vy=Math.max(P.vy,-2.4);P.vy=Math.max(-50,P.vy);const g0=P.ground;
  // walking into a slab or a stair step lifts you up onto it (half a block), like real stairs
  const mv=(ax,d)=>{if(!d)return;const n=Math.ceil(Math.abs(d)/.4),s=d/n;for(let i=0;i<n;i++){const o={x:P.x,y:P.y,z:P.z};o[ax]+=s;if(boxHit(o.x,o.y,o.z)){
        if(ax!=="y"&&g0&&!P.fly&&!boxHit(o.x,o.y+.51,o.z)&&!boxHit(P.x,P.y+.51,P.z)){P.y+=.51;P[ax]=o[ax];continue;}
        if(ax==="y"){if(s<0){if(pogoLand())return;if(get(Math.floor(P.x),Math.floor(o.y),Math.floor(P.z))===ID.BOUNCEPAD&&!P.fly&&!(keys.ShiftLeft||keys.ShiftRight)){P.vy=Math.min(30,Math.max(17,-P.vy*.9));ME.peak=null;P.ground=false;pop(500,.2,.3);tone(300,700,.25,"square",.05);return;}if(MOD("bouncy")&&P.vy<-7.5&&!P.fly&&!(keys.ShiftLeft||keys.ShiftRight)){P.vy=Math.min(24,-P.vy*.78);ME.peak=null;pop(320,.15,.25);return;}if(get(Math.floor(P.x),Math.floor(o.y),Math.floor(P.z))===ID.SLIMEBLOCK&&P.vy<-4&&!(keys.ShiftLeft||keys.ShiftRight)){P.vy=-P.vy*.82;ME.peak=null;pop(220,.15,.25);return;}P.ground=true;}P.vy=0;}else P[ax==="x"?"vx":"vz"]=0;return;}P[ax]=o[ax];}};
  P.ground=false;mv("x",P.vx*dt);mv("z",P.vz*dt);mv("y",P.vy*dt);
  if(P.y<-20)spawn();}

// ---------------- health, hunger, falling, air (Survival) ----------------
const ME={hp:20,food:20,exh:0,regen:0,starve:0,air:10,drownT:0,iframe:0,peak:null,dead:false,spawn:null,atkCool:0};
let MONSTERS=true;try{MONSTERS=localStorage.getItem("blockwild.monsters")!=="0";}catch(e){}
const survival=()=>MODE==="survival";
function toast(t,ms){const el=$("#toast");el.textContent=t;el.classList.remove("hidden");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.add("hidden"),ms||3000);}
function tone(f1,f2,len,type,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||"sine";o.frequency.setValueAtTime(f1,t);o.frequency.linearRampToValueAtTime(f2,t+len);
  g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+len+.02);}
function hurtMe(n,fx,fz,why){if(!survival()||ME.dead||ME.iframe>0||ME.god)return;if(fx!==undefined&&blockedBy(fx,fz))return;
  if(ME.fx&&ME.fx.fireres>0&&/lava|fireball|magma|hot/i.test(why||""))return;if(/lava|fire|burn|magma|hot|ember/i.test(why||"")&&emberPieces())n=Math.max(emberPieces()>=4?0:1,Math.round(n*(1-emberPieces()*.2)));if(!n)return;if(fx!==undefined)n=Math.max(1,Math.round(n*(1-Math.min(.85,armorPts()*.04))*(1-Math.min(.6,ARM.reduce((a,s)=>a+lvOf(s,"prot")*.04,0)))));ME.hp=Math.max(0,ME.hp-n);ME.iframe=.5;ME.why=why||"";tone(320,140,.18,"square",.12);
  const f=$("#hurt");f.classList.remove("hidden");f.style.opacity=.55;setTimeout(()=>f.style.opacity=0,120);
  if(fx!==undefined){const l=Math.hypot(fx,fz)||1,kr=1-emberPieces()*.22;P.vx+=fx/l*6*kr;P.vz+=fz/l*6*kr;P.vy=Math.max(P.vy,4.5*kr);}
  if(ME.hp<=0)die();bars();}
function die(){if(lifeCharm())return;ME.dead=true;lavaDeath();riseDeath();ME.death={x:Math.floor(P.x),y:Math.floor(P.y),z:Math.floor(P.z),dim:DIM};mouseL=false;if(document.exitPointerLock)document.exitPointerLock();$("#deadWhy").textContent=ME.why||"";$("#dead").classList.remove("hidden");tone(300,80,.8,"sawtooth",.1);}
function respawn(){lavaRespawn();riseRespawn();if(DIM){const st=dimStuff();STASH[DIM]=st;clearLoaded();DIM=0;loadDimStuff(STASH[0]);STASH[0]=null;}ME.dead=false;ME.hp=20;ME.food=20;ME.air=10;ME.exh=0;$("#dead").classList.add("hidden");const s=ME.spawn;if(s){P.x=s.x+.5;P.z=s.z+.5;P.y=s.y+1;while(boxHit(P.x,P.y,P.z))P.y++;}else spawn();P.vx=P.vy=P.vz=0;ME.peak=null;bars();lock();}
function eat(id){if(ME.food>=20&&id!==ID.MILKBUCKET&&id!==ID.SKYFRUIT){toast("You're full!");return false;}ME.food=Math.min(20,ME.food+BL[id].food);ME.exh=0;takeHeld(1);if(id===ID.MUSHROOMSTEW)give(ID.BOWL,1);v40Eat(id);if(id===ID.SKYFRUIT)setTimeout(skyHop,50);if(id===ID.MILKBUCKET){give(ID.BUCKET,1);if(ME.fx&&Object.keys(ME.fx).length){ME.fx={};fxHud();toast("The milk cured you.",1200);}}bars();tone(500,300,.12,"triangle",.1);setTimeout(()=>tone(450,280,.12,"triangle",.1),160);burst(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z),id,true);return true;}
function bars(){const on=survival();$("#bars").classList.toggle("hidden",!on);if(!on)return;
  const row=(v,full,half,empty)=>Array.from({length:10},(_,i)=>`<span class="${v>=(i+1)*2?full:v>=i*2+1?half:empty}"></span>`).join("");
  $("#hearts").innerHTML=row(ME.hp,"hf","hh","he");$("#food").innerHTML=row(ME.food,"ff","fh","fe");const ap=armorPts();$("#armor").innerHTML=ap?row(ap,"af","ah","ae"):"";$("#air").innerHTML=ME.air<10?Array.from({length:Math.ceil(ME.air)},()=>"<span class='ab'></span>").join(""):"";}
function needs(dt,moved,ran){if(!survival()||ME.dead)return;ME.iframe=Math.max(0,ME.iframe-dt);
  ME.exh+=dt*(.012+(moved?.02:0)+(ran?.03:0));if(ME.exh>=1){ME.exh-=1;if(ME.food>0)ME.food--;bars();}
  if(ME.food>=16&&ME.hp<20){ME.regen+=dt;if(ME.regen>=3){ME.regen=0;ME.hp++;ME.exh+=.5;bars();}}else ME.regen=0;
  if(ME.food<=0&&ME.hp>2){ME.starve+=dt;if(ME.starve>=4){ME.starve=0;ME.hp--;ME.why="You were too hungry — eat something!";bars();}}
  const headIn=get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))===ID.WATER;
  if(headIn&&!(ME.fx&&ME.fx.waterbr>0)){ME.air=Math.max(0,ME.air-dt/(1+lvOf(ARM[0],"resp")+(ARM[0]&&ARM[0].id===ID.TURTLEHELMET?3:0)));if(ME.air<=0){ME.drownT+=dt;if(ME.drownT>=1){ME.drownT=0;ME.iframe=0;hurtMe(2,undefined,undefined,"You ran out of air under water.");}}bars();}
  else if(ME.air<10){ME.air=Math.min(10,ME.air+dt*4);bars();}
  if(get(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z))===ID.MAGMABLOCK&&P.ground&&!(keys.ShiftLeft||keys.ShiftRight)){ME.magT=(ME.magT||0)-dt;if(ME.magT<=0){ME.magT=1;hurtMe(1,undefined,undefined,"The magma block was too hot! (Hold Shift to tiptoe.)");}}
  if(BL[get(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z))].lava||BL[get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z))].lava){ME.lavaT=(ME.lavaT||0)-dt;
    if(ME.lavaT<=0){ME.lavaT=.5;ME.iframe=0;hurtMe(4,undefined,undefined,"You fell into lava. (Water turns lava into obsidian!)");burstColor(P.x,P.y+1,P.z,0xff7a10,6);}}}
function fallCheck(wasGround){if(ME.fx&&ME.fx.slowfall>0)ME.peak=null;if(P.fly||P.inWater||P.ladder||P.ride){ME.peak=null;return;}if(!P.ground){ME.peak=ME.peak===null?P.y:Math.max(ME.peak,P.y);return;}
  if(ME.windY!==undefined&&ME.peak!==null){ME.peak=Math.min(ME.peak,Math.max(P.y,ME.windY));ME.windY=undefined;}if(MOD("nofall")||(MOD("moon")&&P.vy>-16))ME.peak=null;if(ME.peak!==null){const d=Math.floor(ME.peak-P.y-3-lvOf(ARM[3],"feather")*1.5-(ME.fx&&ME.fx.leap>0?2:0));ME.peak=null;const soft=[.1,.5].some(o=>{const u=get(Math.floor(P.x),Math.floor(P.y-o),Math.floor(P.z));return u===ID.HONEYBLOCK||u===ID.HAYBALE;}),dd=soft?Math.floor(d*.2):d;if(dd>0)hurtMe(dd,undefined,undefined,"You fell from too high.");}}

// ---------------- animals by day, monsters at night ----------------
// Our own creatures: cows, pigs, sheep and chickens; at night (and in dark caves) Shamblers, Bone archers and Big spiders.
// Torches and lamps keep monsters from appearing near them, and villages are safe. Monsters can be switched off in the menu.
const KINDS={
 cow:{name:"Cow",hp:10,hw:.45,h:1.35,speed:1.1,animal:true,drop:[["RAWBEEF",1,3],["LEATHER",0,2]],say:()=>tone(150,105,.7,"sawtooth",.07)},
 pig:{name:"Pig",hp:10,hw:.42,h:.95,speed:1.2,animal:true,drop:[["RAWPORK",1,3]],say:()=>{tone(330,230,.14,"square",.05);setTimeout(()=>tone(300,210,.14,"square",.05),180);}},
 sheep:{name:"Sheep",hp:8,hw:.45,h:1.3,speed:1.1,animal:true,drop:[["WHITEWOOL",1,2],["RAWMUTTON",1,2]],say:()=>tone(430,400,.5,"sawtooth",.05)},
 chicken:{name:"Chicken",hp:4,hw:.25,h:.75,speed:1.3,animal:true,drop:[["RAWCHICKEN",1,1],["FEATHER",0,2]],say:()=>tone(1000,760,.09,"square",.04)},
 shambler:{name:"Shambler",hp:20,hw:.3,h:1.9,speed:2.0,atk:2,burns:true,drop:[["IRONINGOT",0,1,.15],["APPLE",0,1,.3],["SHAMBLERHEAD",1,1,.04]],say:()=>tone(95,70,.9,"sawtooth",.08)},
 archer:{name:"Bone archer",hp:16,hw:.3,h:1.9,speed:2.2,ranged:true,burns:true,drop:[["BONE",0,2],["BONEARCHERSKULL",1,1,.04]],say:()=>pop(2400,.06,.12)},
 spider:{name:"Big spider",hp:14,hw:.65,h:.9,speed:3.3,atk:2,drop:[["STRING",0,2]],say:()=>pop(4200,.25,.06)},
 // 2026-12-01 v6: wolves (feed one bones to tame it), rabbits, foxes, goats and fish
 wolf:{name:"Wolf",hp:16,hw:.3,h:.85,speed:1.3,animal:true,wolf:true,atk:3,drop:[],say:()=>{tone(520,380,.12,"sawtooth",.05);setTimeout(()=>tone(500,360,.12,"sawtooth",.05),170);}},
 rabbit:{name:"Rabbit",hp:3,hw:.2,h:.5,speed:2.2,animal:true,hop:true,drop:[["RAWRABBIT",1,1],["LEATHER",0,1,.3]],say:()=>tone(1500,1300,.05,"sine",.03)},
 fox:{name:"Fox",hp:10,hw:.28,h:.7,speed:1.6,animal:true,shy:true,drop:[],say:()=>tone(900,1300,.12,"square",.03)},
 goat:{name:"Goat",hp:10,hw:.4,h:1.25,speed:1.2,animal:true,jumper:true,drop:[["RAWMUTTON",1,2],["RAMHORN",1,1,.35]],say:()=>tone(560,520,.4,"sawtooth",.05)},
 horse:{name:"Horse",hp:20,hw:.5,h:1.6,speed:1.2,animal:true,horse:true,drop:[["LEATHER",0,2]],say:()=>{tone(700,500,.25,"sawtooth",.05);setTimeout(()=>tone(600,380,.35,"sawtooth",.045),220);}},
 imp:{name:"Ember imp",hp:12,hw:.3,h:.9,speed:2.2,fly:true,imp:true,drop:[["GLOWSTONE",0,1],["GUNPOWDER",0,1]],say:()=>tone(900,1400,.15,"square",.03)},
 hopper:{name:"Magma hopper",hp:12,hw:.42,h:.85,speed:2,hop:true,atk:2,drop:[["MAGMABLOCK",0,1]],say:()=>pop(300,.2,.15)},
 cat:{name:"Cat",hp:10,hw:.22,h:.6,speed:1.4,animal:true,pet:true,shy:true,tame:["RAWFISH","COOKEDFISH"],drop:[],say:()=>tone(700,900,.3,"sine",.04)},
 parrot:{name:"Parrot",hp:6,hw:.2,h:.6,speed:1.6,animal:true,pet:true,fly:true,tame:["SEEDS","WHEAT"],drop:[["FEATHER",1,2]],say:()=>{tone(1800,2400,.08,"square",.03);setTimeout(()=>tone(2200,1600,.08,"square",.03),110);}},
 // 2026-12-01 v9: more creatures
 squid:{name:"Squid",hp:8,hw:.3,h:.8,speed:.9,animal:true,swim:true,drop:[["INKSAC",1,3]],say:()=>pop(800,.15,.05)},
 dolphin:{name:"Dolphin",hp:12,hw:.3,h:.5,speed:3.2,animal:true,swim:true,drop:[["RAWFISH",0,1]],say:()=>{tone(1800,2600,.1,"sine",.04);setTimeout(()=>tone(2400,1600,.12,"sine",.04),130);}},
 turtle:{name:"Sea turtle",hp:20,hw:.45,h:.55,speed:.5,animal:true,swim:true,drop:[],say:()=>pop(600,.1,.04)},
 polarbear:{name:"Polar bear",hp:30,hw:.6,h:1.4,speed:1,animal:true,neutral:true,atk:2,chase:3.2,drop:[["RAWFISH",0,2]],say:()=>tone(140,90,.6,"sawtooth",.08)},
 panda:{name:"Panda",hp:20,hw:.6,h:1.25,speed:.7,animal:true,neutral:true,atk:2,chase:2.2,drop:[["BAMBOO",0,2]],say:()=>tone(420,300,.25,"sine",.05)},
 frog:{name:"Frog",hp:6,hw:.25,h:.45,speed:1.2,animal:true,hop:true,drop:[],say:()=>tone(220,160,.12,"square",.04)},
 bat:{name:"Bat",hp:4,hw:.2,h:.4,speed:2.5,animal:true,fly:true,bat:true,drop:[],say:()=>tone(3200,3600,.05,"square",.015)},
 bee:{name:"Bee",hp:6,hw:.18,h:.35,speed:1.4,animal:true,fly:true,neutral:true,bee:true,atk:2,chase:3.2,drop:[],say:()=>tone(240,250,.4,"sawtooth",.02)},
 golem:{name:"Iron golem",hp:100,hw:.6,h:2.6,speed:.9,animal:true,neutral:true,golem:true,atk:7,chase:2.2,drop:[["IRONINGOT",3,5],["REDFLOWER",0,1]],say:()=>pop(150,.3,.25)},
 snowgolem:{name:"Snow golem",hp:6,hw:.32,h:1.75,speed:1,animal:true,neutral:true,snowg:true,atk:0,chase:1,drop:[["SNOWBALL",0,8]],say:()=>pop(2000,.1,.05)},
 gloop3:{name:"Gloop",hp:16,hw:.6,h:1.2,speed:1.6,hop:true,atk:3,gloop:3,drop:[],say:()=>pop(260,.2,.15)},
 gloop2:{name:"Gloop",hp:8,hw:.4,h:.8,speed:1.8,hop:true,atk:2,gloop:2,drop:[],say:()=>pop(360,.15,.12)},
 gloop1:{name:"Gloop",hp:3,hw:.23,h:.45,speed:2,hop:true,atk:1,gloop:1,drop:[["SLIMEBALL",0,2]],say:()=>pop(500,.1,.1)},
 walker:{name:"Shadow walker",hp:30,hw:.3,h:2.8,speed:1.2,neutral:true,walker:true,atk:4,chase:3.6,drop:[["SHADOWPEARL",0,1]],say:()=>tone(160,60,1,"sine",.06)},
 wyrm:{name:"Void Wyrm",hp:200,hw:1.4,h:1.3,speed:0,boss:true,drop:[],say:()=>tone(80,50,1.5,"sawtooth",.1)},
 witch:{name:"Hex witch",hp:24,hw:.3,h:2.1,speed:1.6,witch:true,drop:[["REDSTONEDUST",0,3],["GLASSBOTTLE",0,2],["SUGAR",0,2],["GUNPOWDER",0,1],["GLOWSTONE",0,1,.3]],say:()=>{tone(700,500,.15,"triangle",.04);setTimeout(()=>tone(800,600,.15,"triangle",.04),160);}},
 soggy:{name:"Soggy shambler",hp:20,hw:.3,h:1.9,speed:1.7,atk:3,swimmer:true,drop:[["COPPERINGOT",0,1],["RAWFISH",0,1]],say:()=>tone(90,60,.8,"sawtooth",.06)},
 bandit:{name:"Bandit",hp:24,hw:.3,h:1.95,speed:2.3,ranged:true,bandit:true,drop:[["ARROW",0,3],["EMERALD",0,1,.5],["CROSSBOW",1,1,.08],["BANDITHEAD",1,1,.05]],say:()=>tone(180,140,.3,"sawtooth",.05)},
 camel:{name:"Camel",hp:32,hw:.6,h:2.3,speed:.9,animal:true,horse:true,camel:true,drop:[["LEATHER",0,2]],say:()=>tone(260,180,.5,"sawtooth",.05)},
 strider:{name:"Lava strider",hp:20,hw:.45,h:1.8,speed:1,animal:true,horse:true,strider:true,fireproof:true,drop:[["STRING",1,3]],say:()=>tone(200,260,.3,"triangle",.05)},
 listener:{name:"The Listener",hp:150,hw:.5,h:2.9,speed:1.4,atk:8,listener:true,drop:[["ECHOSHARD",2,3]],say:()=>tone(70,50,.9,"sawtooth",.08)},
 newt:{name:"Glimmer newt",hp:14,hw:.25,h:.35,speed:1.8,animal:true,swim:true,drop:[],say:()=>tone(1400,1700,.08,"sine",.03)},
 fish:{name:"Fish",hp:3,hw:.22,h:.35,speed:1.6,animal:true,swim:true,drop:[["RAWFISH",1,1]],say:()=>pop(3000,.05,.05)},
 gorehorn:{name:"Gorehorn",hp:100,hw:.9,h:2.1,speed:2.2,atk:9,gore:true,drop:[["SADDLE",1,1],["LEATHER",2,4],["EMERALD",1,3]],say:()=>tone(80,60,.9,"sawtooth",.08)},
 peddler:{name:"Wandering peddler",hp:20,hw:.3,h:1.9,speed:.8,animal:true,peddler:true,drop:[],say:()=>tone(330,300,.2,"triangle",.04)},
 toadcow:{name:"Toadcow",hp:10,hw:.45,h:1.35,speed:1.1,animal:true,drop:[["RAWBEEF",1,3],["REDMUSHROOM",0,2]],say:()=>tone(150,105,.7,"sawtooth",.07)},
 wailer:{name:"Wailer",hp:10,hw:.9,h:2.2,speed:1.6,fly:true,wailer:true,drop:[["WAILERTEAR",0,1],["GUNPOWDER",0,2]],say:()=>{tone(520,300,1.1,"sine",.05);tone(560,330,1.1,"triangle",.03);}},
 starshell:{name:"Starshell",hp:30,hw:.5,h:1.05,speed:0,starshell:true,drop:[["STARSHELLHUSK",0,1,.6]],say:()=>pop(400,.15,.1)},
 snuffler:{name:"Snuffler",hp:28,hw:.65,h:1.6,speed:.7,animal:true,snuffler:true,drop:[["MOSS",0,1]],say:()=>tone(140,200,.5,"sine",.04)},
 spineeye:{name:"Spineeye",hp:30,hw:.45,h:.9,speed:2,swim:true,spine:true,drop:[["SEASHARD",0,2],["SEACRYSTALS",0,1,.6],["RAWFISH",0,1]],say:()=>tone(420,360,.2,"sine",.03)},
 stillwood:{name:"Stillwood",hp:28,hw:.35,h:2.5,speed:3.4,atk:4,still:true,drop:[["RESINCLUMP",1,3]],say:()=>tone(110,80,.4,"sawtooth",.04)},
 gust:{name:"Gust",hp:30,hw:.35,h:1.6,speed:2.6,fly:true,gust:true,drop:[["GUSTROD",1,2]],say:()=>tone(700,1200,.3,"sine",.03)},
 glowsquid:{name:"Glow squid",hp:10,hw:.3,h:.8,speed:.9,animal:true,swim:true,drop:[["GLOWINKSAC",1,2]],say:()=>tone(900,1300,.12,"sine",.03)},
  llama:{name:"Llama",hp:16,hw:.4,h:1.85,speed:1,animal:true,neutral:true,atk:0,chase:1,drop:[["LEATHER",0,2]],say:()=>tone(420,380,.3,"triangle",.04)},
  puffer:{name:"Pufferfish",hp:4,hw:.2,h:.35,speed:1.1,animal:true,swim:true,drop:[["RAWFISH",0,1]],say:()=>pop(2600,.05,.05)},
  dune:{name:"Dune shambler",hp:20,hw:.3,h:1.9,speed:2.0,atk:2,drop:[["SAND",0,2],["GOLDINGOT",0,1,.1]],say:()=>tone(110,80,.9,"sawtooth",.07)},
  bog:{name:"Bog archer",hp:16,hw:.3,h:1.9,speed:2.0,ranged:true,drop:[["BONE",0,2],["REDMUSHROOM",0,1,.4],["BROWNMUSHROOM",0,1,.4]],say:()=>pop(1600,.08,.12)},
  ember:{name:"Ember elemental",hp:20,hw:.35,h:2.1,speed:2.1,atk:3,elem:"fire",fireproof:true,drop:[["FIRECORE",1,1],["COAL",0,2]],say:()=>tone(160,90,.5,"sawtooth",.06)},
  frostling:{name:"Frost elemental",hp:22,hw:.35,h:2.1,speed:1.8,atk:2,elem:"frost",drop:[["FROSTCORE",1,1],["SNOWBALL",0,3]],say:()=>tone(1500,900,.4,"triangle",.04)},
  stormcaller:{name:"Storm elemental",hp:18,hw:.35,h:2.1,speed:2.6,atk:3,elem:"storm",drop:[["STORMCORE",1,1],["GUNPOWDER",0,1]],say:()=>tone(70,40,.6,"sawtooth",.08)},
  tidewalker:{name:"Tide elemental",hp:22,hw:.35,h:2.1,speed:2.0,atk:3,elem:"tide",drop:[["TIDECORE",1,1],["RAWFISH",0,2]],say:()=>pop(400,.3,.2)},
  trike:{dinoB:true,name:"Trike",hp:40,hw:.7,h:1.7,speed:1.1,animal:true,neutral:true,atk:4,chase:3,drop:[["RAWBEEF",2,4],["LEATHER",1,2]],say:()=>tone(120,80,.6,"sawtooth",.07)},
  bronto:{dinoB:true,name:"Bronto",hp:60,hw:.8,h:3.8,speed:.8,animal:true,neutral:true,atk:5,drop:[["RAWBEEF",3,6],["BONE",1,3]],say:()=>{tone(60,45,1.2,"sine",.12);}},
  ptero:{name:"Ptero",hp:10,hw:.5,h:.6,speed:2,animal:true,fly:true,drop:[["FEATHER",1,3]],say:()=>tone(1300,700,.3,"square",.03)},
  raptor:{dinoB:true,name:"Raptor",hp:14,hw:.3,h:1.3,speed:4.2,atk:3,drop:[["BONE",0,2],["FEATHER",0,2],["RAWCHICKEN",0,1]],say:()=>tone(900,1300,.18,"sawtooth",.05)},
  rex:{dinoB:true,name:"Rex",hp:90,hw:.8,h:3.3,speed:2.7,atk:8,drop:[["REXTOOTH",1,2],["RAWBEEF",4,8],["BONE",2,4]],say:()=>{tone(70,40,1.4,"sawtooth",.14);tone(110,60,1.2,"square",.05);}},
  axolotl:{name:"Axolotl",hp:8,hw:.24,h:.5,speed:1.5,animal:true,swim:true,drop:[],say:()=>pop(2600,.06,.06)},
  owl:{name:"Owl",hp:6,hw:.22,h:.7,speed:0,animal:true,drop:[["FEATHER",1,2]],say:()=>{tone(430,340,.35,"sine",.04);setTimeout(()=>tone(410,330,.4,"sine",.04),420);}},
  hedgehog:{name:"Hedgehog",hp:5,hw:.22,h:.5,speed:1.1,animal:true,drop:[],say:()=>tone(2300,1900,.04,"sine",.02)},
  stonemite:{name:"Stonemite",hp:6,hw:.32,h:.5,speed:3.4,atk:1,drop:[],say:()=>pop(5200,.05,.05)},shellback:{name:"Shellback",hp:12,hw:.32,h:.55,speed:.9,animal:true,shellback:true,drop:[],say:()=>tone(900,700,.08,"triangle",.03)},
 gloom:{name:"Gloom wing",hp:20,hw:.5,h:.5,speed:3,fly:true,gloom:true,burns:true,atk:3,drop:[["GLOOMMEMBRANE",0,1]],say:()=>tone(240,120,.6,"sawtooth",.03)},
 captain:{name:"Bandit captain",hp:40,hw:.3,h:1.95,speed:2.1,ranged:true,bandit:true,captain:true,drop:[["LIFECHARM",1,1],["EMERALD",1,3],["CROSSBOW",0,1,.3]],say:()=>tone(150,110,.4,"sawtooth",.06)},
 // 2026-12-01: the Fizzler — our own creature. It creeps up quietly, fizzes, flashes and goes BOOM. Hit it or run to stop the fizzing.
 fizzler:{name:"Fizzler",hp:18,hw:.32,h:1.75,speed:2.1,fuse:true,drop:[["GUNPOWDER",1,2]],say:()=>tone(240,180,.25,"triangle",.04)}};
// 2026-12-12 v49: our own demons for the Demon Hunt mod (cartoon — they grin, they don't gore)
Object.assign(KINDS,{nightmaw:{name:"Nightmaw",hp:24,hw:.32,h:2.1,speed:4.4,atk:3,demon:true,drop:[["DEMONHORN",1,1],["BONE",0,1]],say:()=>{tone(180,90,.4,"sawtooth",.05);pop(900,.1,.12);}},
  moonmaw:{name:"Moonmaw",hp:120,hw:.55,h:3.5,speed:3.4,atk:6,demon:true,dboss:true,drop:[["DEMONHORN",4,6],["DIAMOND",1,2]],say:()=>{tone(90,40,1,"sawtooth",.12);tone(140,70,.8,"square",.04);}}});
const MOBS=[],ARROWS=[];
// Hand-drawn voxel markings. Keep details in the same joint as the surface they sit on.
function wildMarkings(kind,g,box,legs,arms){
  const ink=0x211b30,cream=0xffe9be,gold=0xffbf50,rose=0xf8908c,ice=0x80f7ed;
  const B=(x,y,z,w,h,d,c,parent=g)=>box(parent,w,h,d,c,x,y,z);
  const pair=fn=>{fn(-1);fn(1);};
  const U=g.userData;
  function eyes(x,y,z,size,iris=0x583735,par=g){
    size*=1.16;const group=new THREE.Group();group.position.set(0,y,z);par.add(group);U.blink=group;
    pair(s=>{
      const mark=(dx,dy,dz,w,h,c)=>B(s*x+dx*size,dy*size,dz*size,w*size,h*size,.11*size,c,group);
      mark(0,0,0,1,1.09,ink);
      mark(0,-.15,-.098,.81,.62,iris);
      mark(-s*.055,.07,-.19,.59,.72,0x17152a);
      mark(-.19,.254,-.28,.31,.31,0xfffbe9);
      mark(.19,-.195,-.28,.14,.14,0xffedbe);
    });
  }
  function crest(count,y,z,step,size,c,parent=g){
    for(let i=0;i<count;i++){
      const h=size*(1-.54*i/count);
      B(0,y+h*.32,z+i*step,h*.56,h,h*.89,c,parent).rotation.x=.32;
    }
  }
  function spots(x,y,z,r,c){
    pair(s=>{for(const [a,b,k] of [[0,0,1],[1,.5,.6],[-.8,.8,.52],[-1.32,-.1,.43],[.43,-.82,.42]])
      B(x*s,y+b*r,z+a*r,r*.16,r*k,r*k,c);});
  }
  if(kind==='llama'){
    const cream=0xffe7bc;
    B(0,1.01,0,.629,.681,1.05,cream);
    B(0,1.416,-.435,.379,.804,.402,0xfff2d2);
    const hd=new THREE.Group();hd.position.set(0,1.74,-.533);g.add(hd);U.face=hd;
    B(0,0,0,.627,.503,.51,cream,hd);
    B(0,-.076,-.249,.307,.224,.189,0xfff8e4,hd);
    B(0,-.033,-.352,.085,.044,.023,ink,hd);
    eyes(.146,.035,-.279,.114,0x935e47,hd);
    pair(s=>{
      B(s*.195,.316,.01,.115,.297,.129,cream,hd).rotation.z=-s*.168;
      B(s*.195,.341,-.063,.054,.187,.031,rose,hd).rotation.z=-s*.168;
      B(s*.204,-.056,-.256,.078,.035,.024,rose,hd);
      for(const z of [-.34,.34]){
        const l=new THREE.Group();g.add(l);legs.push(l);l.position.set(.199*s,.789,z);
        B(0,-.346,0,.179,.747,.188,cream,l);B(0,-.726,-.02,.189,.143,.226,0x613e38,l);
      }
    });
    B(0,.994,.559,.201,.238,.201,cream);
    B(0,1.28,.11,.684,.19,.656,0x1a9389);
  }
  if(kind==='frog'){
    B(0,.257,-.187,.338,.113,.134,0xffe7ad);
    pair(s=>B(s*.173,.477,-.13,.092,.077,.105,0xa7c861));
  }
  if(kind==='fish'||kind==='dolphin'){
    const fish=kind==='fish';eyes(fish?.047:.122,fish?.199:.314,fish?-.231:-.557,fish?.052:.086,0x3b9fbe);
    if(fish)B(0,.132,-.229,.066,.033,.051,0xffa873);
  }
  if(kind==='turtle'){
    B(0,.259,-.603,.201,.083,.216,0xaad18b);
    for(const l of legs){
      const s=Math.sign(l.position.x);
      B(.115*s,-.057,.035,.241,.082,.185,0x57a080,l).rotation.y=-s*.42;
      B(.223*s,-.062,.104,.11,.064,.116,0x80c592,l);
    }
  }
  if(kind==='bronto'||kind==='rex'||kind==='trike'){
    const giant=kind==='bronto',rex=kind==='rex';
    const width=giant?.559:rex?.562:.491,top=giant?2.061:rex?2.366:1.336;
    pair(s=>{
      for(let j=0;j<5;j++){
        const len=.196+.133*Math.cos(j*1.62);
        B(s*width,top-len*.32,(j-2)*.27,.04,len,.103,giant?0xa9ebdf:rex?0x324735:0xe6ad59);
      }
    });
    if(giant)for(let j=0;j<6;j++)B(0,2.314,(j-3)*.292,.118,.315-.029*j,.211,0x61b8bc).rotation.x=.42;
  }
  if(kind==='snuffler')pair(s=>B(s*.284,.239,-.344,.225,.161,.261,0x674036,U.head));
  if(['ember','frostling','stormcaller','tidewalker','moonmaw','nightmaw','walker','imp'].includes(kind)){
    const v=kind==='moonmaw'?1.6:kind==='imp'?.737:1;
    const col=({ember:0xffcb46,frostling:0x67e7ff,stormcaller:0xffea70,tidewalker:0x63ffde,nightmaw:0xbe98ff,moonmaw:0xff658f,walker:0xce6aff,imp:0xffde59})[kind];
    const y=kind==='walker'?2.42:kind==='imp'?.891:kind.endsWith('maw')?1.899*v:1.945;
    const z=(kind==='imp'?-.201:kind.endsWith('maw')||kind==='walker'?-.265:-.275)*v;
    B(0,y,z,.486*v,.214*v,.057*v,0x201733);
    pair(s=>{
      B(.119*s*v,y,z-.038*v,.123*v,.073*v,.035*v,col).rotation.z=.225*s;
      B(.128*s*v,y+.01*v,z-.059*v,.059*v,.031*v,.018*v,0xfff6ce);
      B(.217*s*v,y+.09*v,z+.023*v,.111*v,.058*v,.078*v,col).rotation.z=.41*s;
    });
    if(!kind.endsWith('maw')&&kind!=='imp'&&kind!=='walker'){
      B(0,1.257,-.238,.281,.281,.047,ink).rotation.z=.785;
      B(0,1.257,-.269,.186,.186,.047,col).rotation.z=.785;
      B(0,1.257,-.298,.09,.09,.024,0xfffde6).rotation.z=.785;
      for(const l of legs){B(0,-.681,-.043,.258,.232,.348,0x302840,l);B(0,-.59,-.035,.267,.064,.353,col,l);}
    }
  }
  if(kind==='spider'){
    pair(s=>{
      B(s*.169,.648,-.661,.173,.052,.059,0x5c4165).rotation.z=.32*s;
      B(s*.137,.593,-.683,.103,.102,.053,0xf9375c);
      B(s*.133,.618,-.717,.034,.034,.022,cream);
    });
    for(const l of legs){const s=l.userData.s;
      B(s*.516,.131,0,.442,.109,.105,0x4c2e49,l).rotation.z=-s*.47;
      B(s*.693,-.053,0,.115,.379,.101,0x342337,l).rotation.z=.33*s;
    }
  }
  if(kind==='wyrm'){
    pair(s=>{
      B(s*.568,.708,-.529,.217,.225,.925,0x7242a3).rotation.x=-.41;
      B(s*.565,1.094,.324,.191,.216,1.181,0xa078d9).rotation.x=-.64;
      B(s*.58,1.49,.861,.125,.138,.601,0xf9b2ff).rotation.x=-.54;
    });
    U.wings.forEach((w,i)=>{const s=i?1:-1;
      for(let k=0;k<4;k++){
        B(s*(1+k*.67),0,1.18,.727,.113,1.69-k*.26,0x6746a7,w);
        B(s*(.66+k*.67),.059,.87,.094,.14,2.32-k*.21,0xea85ff,w);
      }
    });
  }
  if(kind==='horse'||kind==='camel'){
    const horse=kind==='horse',y=horse?1.76:2.46,z=horse?-.98:-1.2;
    pair(s=>{
      B(s*(horse?.174:.185),y,z,.022,.088,.084,ink);
      B(s*(horse?.187:.198),y+.018,z-.017,.01,.029,.029,cream);
      B(.067*s,y-.116,horse?-1.279:-1.412,.041,.035,.024,ink);
    });
    const hue=horse?g.children.find(o=>o.isMesh).material.color.getHex():0xe9af6d;
    const deep=horse?0x3c2942:0xb07549,high=horse?.78:1.15;
    for(const leg of legs){
      B(0,-high*.19,0,horse?.214:.244,high*.49,horse?.31:.34,hue,leg);
      B(0,-high*.55,0,.19,.15,.195,deep,leg);
      B(0,-high+.15,0,horse?.178:.207,.174,.215,cream,leg);
      B(0,-high+.048,-.031,.208,.108,.264,0x45343a,leg);
    }
    if(horse){
      for(let j=0;j<6;j++){
        B(0,1.353+.111*j,-.467-.06*j,.151,.218,.185,j===5?0x7fb5ac:deep).rotation.x=-.35;
        B(0,1.093-.077*j,.638+.057*j,.173-.012*j,.258,.174,j===5?0x63c5c2:deep).rotation.x=-.36;
      }
      B(0,1.933,-1.089,.215,.097,.262,deep);
      B(0,1.856,-1.27,.077,.077,.026,ice).rotation.z=.785;
    }
    const base=horse?1.735:2.416,end=horse?-1.227:-1.409;
    B(0,base,end+.225,.492,.423,.489,hue);
    B(0,base-.116,end-.027,.36,.216,.177,horse?0xb88368:0xffd19d);
    eyes(.131,base+.056,end-.031,.083,0xae6b30);
    pair(s=>{
      B(.083*s,base-.092,end-.123,.044,.032,.021,ink);
      B(.143*s,base+.212,end+.184,.109,.216,.118,hue).rotation.z=-s*.22;
      B(.143*s,base+.243,end+.116,.061,.099,.031,rose);
    });
    if(horse){B(0,1.849,-1.254,.064,.128,.018,cream);spots(.23,1.04,.24,.098,0xe2be94);}
    else{B(0,2.336,-1.377,.291,.148,.064,0xffd19d);crest(4,2.119,-.158,.124,.092,0xad713a);}
  }
  if(['axolotl','newt','turtle','hedgehog','frog','bee','bat','puffer','trike'].includes(kind)){
    const f={axolotl:[.081,.157,-.433,.05],newt:[.091,.2,-.485,.052],turtle:[.08,.35,-.705,.061],
      hedgehog:[.065,.19,-.325,.043],frog:[.12,.5,-.222,.072],bee:[.078,.235,-.218,.066],
      bat:[.04,.38,-.095,.046],
      puffer:[.091,.217,-.17,.056],trike:[.18,1.12,-1.425,.086]}[kind];
    eyes(...f,0x376579);
  }
  if(kind==='axolotl'||kind==='newt'){
    const ax=kind==='axolotl',y=ax?.109:.136,z=ax?-.423:-.47;
    pair(s=>{
      B(.11*s,y,z,.044,.019,.014,rose);
      for(let i=0;i<3;i++)B(s*(.196+i*.009),y+.014+i*.048,z+.117+i*.025,.105,.027,.041,i===2?0xffb49b:0xff719b).rotation.z=s*(i-1)*.42;
    });B(0,y-.017,z-.01,.071,.013,.015,0x7c374e);
    crest(4,ax?.167:.227,-.11,.086,.055,ax?0xff86b1:ice);
  }
  if(kind==='frog'){B(0,.302,-.231,.222,.017,.023,0x593832);pair(s=>B(s*.134,.345,-.23,.061,.028,.023,rose));}
  if(kind==='bee'){
    pair(s=>{B(s*.082,.354,-.065,.034,.104,.033,ink).rotation.z=-s*.3;
      B(s*.097,.403,-.065,.044,.04,.041,gold);});
    pair(s=>B(s*.097,.18,-.198,.044,.019,.021,rose));
  }
  if(kind==='fish'||kind==='dolphin'){
    const fish=kind==='fish',x=fish?.092:.211,y=fish?.2:.32,z=fish?-.16:-.4;
    pair(s=>{B(s*x,y,z,.038,.064,.071,ink);B(s*(x+.021),y+.013,z-.01,.009,.023,.023,0xffffff);
      B(s*x*1.29,y*.63,.01,x*.99,x*.22,x*1.27,fish?cream:0x628ac1).rotation.z=-s*.39;});
    if(fish)for(let i=0;i<3;i++)B(0,.172,.003+i*.08,.17,.227-i*.032,.033,i===1?0x344878:cream);
    else spots(.201,.294,.168,.072,0xabcbe7);
  }
  if(kind==='turtle'||kind==='shellback'){
    const sea=kind==='turtle',r=sea?.195:.135;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)B(i*r,sea?.49:.519,j*r,r*.94,.039,r*.94,
      sea?(i*j?0x529063:0x87ad53):(i*j?0xac6346:0xd79060),sea?g:U.shell);
  }
  if(kind==='squid'||kind==='glowsquid'){
    const glow=kind==='glowsquid';eyes(.13,.75,-.292,.082,glow?ice:0x936ebd);
    for(let i=-1;i<=1;i++)B(i*.126,1.107,.03,.08,i===0?.135:.071,.18,glow?ice:0x7677af);
    for(const l of legs)B(0,-.454,0,.073,.072,.073,glow?0xc3fff9:0x8d76b5,l);
  }
  if(kind==='spider'||kind==='stonemite'){
    const spider=kind==='spider';
    pair(s=>B(s*(spider?.139:.069),spider?.356:.136,spider?-.668:-.36,.057,spider?.144:.079,.051,cream).rotation.z=-s*.27);
    if(spider)for(let i=-1;i<=1;i++)B(0,.758,.273+i*.143,.33-.159*Math.abs(i),.03,.12,0xde5248);
    else crest(4,.297,-.214,.16,.087,0xa8c4ce);
  }
  if(kind==='trike'||kind==='bronto'||kind==='raptor'||kind==='rex'){
    const [x,y,r,c]=({trike:[.48,1.13,.2,0xf4b351],bronto:[.55,1.83,.244,0xbbdcec],raptor:[.193,.87,.094,0xf69846],rex:[.552,2.13,.277,0xb7cf68]})[kind];
    spots(x,y,-r,r,c);crest(5,y+r*2.1,-r*1.71,r*1.03,r*.87,c);
    if(kind==='rex'||kind==='raptor'){
      const big=kind==='rex';pair(s=>{B(s*(big?.3:.1),big?3.15:1.22,big?-1.902:-.839,big?.044:.024,big?.115:.049,.021,ink);
        B(s*(big?.251:.071),big?2.611:1.049,big?-1.84:-.799,big?.101:.034,big?.171:.061,.045,cream);});
    }
  }
  if(['ptero','gloom','wyrm','imp','bat'].includes(kind)){
    const [span,depth,c]=({ptero:[1.2,.55,gold],gloom:[1.09,.6,ice],wyrm:[3.4,1.8,0xc772ff],imp:[.5,.04,0xfb8034],bat:[.36,.03,0xac7569]})[kind];
    (U.wings||arms).forEach((wing,i)=>{
      const sign=i?1:-1;
      for(let j=0;j<4;j++)B(sign*span*(.22+j*.212),depth>.1?0:-span*.32,depth*.46,span*.19,depth>.1?.055:span*.15,depth*(.84-.139*j),c,wing);
    });
    if(kind==='wyrm'){
      crest(3,.951,-.38,.39,.32,0xcb77ff);
      U.segs.forEach((seg,i)=>B(0,1.28-i*.055,0,.138,.142,.234,0xd37cff,seg));
      pair(s=>B(s*.371,.158,-1.019,.115,.32,.135,cream));
    }
  }
  if(kind==='cloud'||kind==='wailer'){
    const friendly=kind==='cloud';
    pair(s=>{B(s*.71,2.17,.04,.51,.51,1.04,friendly?0xe5efff:0xbab2d6);
      B(s*.38,2.42,.18,.63,.35,.89,friendly?0xfffaff:0xe9cde1);
      if(!friendly)B(s*.4,1.54,-.872,.075,.209,.03,0x926bb0);});
    if(friendly)B(0,2.63,0,.14,.223,.13,0x89b95e);
  }
  if(kind.startsWith('gloop')){
    const r={gloop3:1.2,gloop2:.8,gloop1:.45}[kind];
    eyes(.2*r,.62*r,-.5*r-.028,r*.167,0x287463);
    pair(s=>B(s*r*.316,r*.465,-r*.508,.123*r,.05*r,.028,rose));
    B(-.208*r,.859*r,-r*.51,r*.285,r*.064,.026,0xd1ffe0);
  }
  if(['shambler','archer','dune','soggy','bog','bandit','captain','peddler','witch'].includes(kind)){
    const accent=({archer:0xc66142,bog:0xcfc765,bandit:0xd8464a,captain:gold,shambler:0xc67040,dune:cream,soggy:ice,peddler:0xf59837,witch:0xe281fc})[kind];
    const robe=kind==='witch',vendor=kind==='peddler';
    B(0,1.499,0,.554,.11,.36,accent);B(.14,1.345,-.192,.104,.255,.041,accent);
    B(0,.89,0,.565,.101,.358,0x473341);B(0,.89,-.196,.119,.084,.042,gold);
    if(robe){B(0,2.172,-.255,.128,.118,.047,gold);B(0,2.172,-.29,.072,.069,.034,0xa669f2);}
    else if(vendor){eyes(.11,1.86,-.259,.087);B(0,1.679,-.245,.128,.029,.027,0x73342e);}
    else{
      const outlaw=kind==='bandit'||kind==='captain';
      B(0,outlaw?1.997:1.96,0,.534,.081,.53,accent);
      pair(s=>B(.12*s,outlaw?1.84:1.8,-.282,.034,.041,.018,outlaw?ink:0xffbc50));
    }
  }
  if(['ember','frostling','tidewalker','stormcaller','nightmaw','moonmaw','walker','listener'].includes(kind)){
    const col=({ember:0xff8d3b,frostling:ice,tidewalker:0x36dfe1,stormcaller:gold,nightmaw:0xb88dff,moonmaw:0xff6681,walker:0xa55bea,listener:ice})[kind];
    const r=kind==='moonmaw'?1.6:kind==='listener'?1.35:1,y=kind==='walker'?2.06:r*1.555;
    arms.forEach(a=>{B(0,-.071*r,0,.293*r,.177*r,.313*r,0x38314f,a);B(0,-.155*r,0,.3*r,.061*r,.318*r,col,a);});
    B(0,y,-r*.205,.126*r,.126*r,.052*r,col).rotation.z=.785;
    if(kind==='listener')pair(s=>B(.17*s,2.412,-.305,.156,.037,.034,col));
  }
  if(kind==='snowgolem'){B(0,1.113,0,.58,.121,.58,0xc63739);B(.165,.933,-.285,.121,.33,.057,0xd63f49);}
  if(kind==='golem'){B(0,1.856,0,1.02,.126,.607,0x868786);B(0,1.553,-.301,.189,.189,.046,gold).rotation.z=.785;B(0,1.553,-.339,.126,.126,.05,ice).rotation.z=.785;}
  if(kind==='bat'){
    eyes(.049,.373,-.099,.053,0xdb4c72);
    pair(s=>{B(s*.066,.46,0,.064,.097,.065,0x643958).rotation.z=-s*.33;
      B(s*.046,.317,-.085,.024,.043,.031,cream);});
  }
  if(kind==='starshell'){B(0,-.18,0,1.04,.062,1.04,gold,U.head);B(0,0,-.513,.189,.189,.068,ice,U.head).rotation.z=.785;}
  if(kind==='fizzler'){pair(s=>B(s*.1,1.844,0,.164,.051,.107,0xbc88e4).rotation.z=s*.46);B(0,1.94,0,.101,.1,.09,0xffff8a);}
  if(kind==='snuffler'){for(let i=-1;i<=1;i++){B(i*.287,1.636,i*.304,.055,.18,.055,0x8cb644);B(i*.287,1.741,i*.304,.184,.078,.184,i?gold:rose);}}
  if(kind==='stillwood')pair(s=>{B(s*.226,2.511,.022,.071,.364,.073,0x825839).rotation.z=-s*.45;B(s*.328,2.647,.022,.235,.144,.227,0x8db54a);});
  if(kind==='spineeye'){B(-.04,.525,-.444,.065,.065,.022,0xffffff);crest(3,.861,-.227,.18,.151,0xf1b45a);}
  if(kind==='gust')pair(s=>B(s*.141,1.46,0,.11,.16,.114,0x74d1ed).rotation.z=-s*.48);
  if(kind==='gorehorn')pair(s=>B(s*.366,.226,-.577,.137,.212,.095,0xab7745,U.head));
  if(kind==='strider'||kind==='hopper')spots(kind==='strider'?.451:.424,kind==='strider'?1.34:.398,0,.155,0xff8d37);
  if(kind==='bronto'){
    const neck=g.children.find(c=>c.isGroup&&c.position.y===2);
    if(neck){eyes(.132,2.004,-.508,.091,0x307a9c,neck);
      B(0,1.853,-.464,.33,.108,.106,0xaed3d3,neck);
      for(let i=0;i<5;i++)B(0,.32+i*.29,.209,.104,.149,.137,0x98c6cb,neck);
    }
  }
  if(kind==='rex'||kind==='raptor'){
    const big=kind==='rex',r=big?1:.34;
    pair(s=>{
      B(s*r*.294,big?3.144:1.22,big?-1.899:-.838,.128*r,.123*r,.049*r,0xffc648);
      B(s*r*.29,big?3.144:1.22,big?-1.934:-.852,.052*r,.103*r,.023*r,ink);
      B(s*r*.32,big?3.244:1.265,big?-1.875:-.82,.255*r,.088*r,.127*r,0x39562f).rotation.z=s*.2;
      B(s*r*.173,big?2.827:1.115,big?-1.885:-.816,.079*r,.056*r,.041*r,ink);
    });
    for(let i=0;i<5;i++)B((i-2)*.14*r,big?2.55:1.017,big?-1.846:-.805,.081*r,.134*r,.083*r,cream);
    for(const joint of legs)for(let i=-1;i<=1;i++)B(i*.115*r,big?-1.238:-.581,-.236*r,.098*r,.12*r,.198*r,cream,joint);
  }
  if(kind==='trike'){
    for(let i=-2;i<=2;i++)B(.176*i,1.775-.058*Math.abs(i),-.962,.107,.112,.053,cream).rotation.z=.785;
  }
  if(kind==='snuffler'){eyes(.22,.12,-.627,.122,0x7b4231,U.head);pair(s=>B(.122*s,-.206,-.889,.085,.069,.031,ink,U.head));}
  if(kind==='shellback')eyes(.048,.018,-.206,.039,0xb96c37,U.head);
  if(kind==='gorehorn')pair(s=>B(s*.16,-.239,-.862,.112,.123,.054,ink,U.head));
  if(kind==='llama'||kind==='camel'){
    const llama=kind==='llama',x=llama?.327:.315,y=llama?1.177:1.57;
    pair(s=>{B(s*x,y,0,.05,.328,.577,0xa73e43);B(s*x,y-.136,0,.063,.068,.601,gold);
      for(let i=-1;i<=1;i++)B(s*(x+.032),y+.028,.161*i,.031,.087,.087,ice).rotation.x=.785;});
  }
  if(kind==='fizzler'||kind==='walker'||kind==='imp'){
    const walker=kind==='walker',imp=kind==='imp';
    pair(s=>B(s*(walker?.18:imp?.091:.166),walker?2.50:imp?.948:1.646,walker?-.231:imp?-.169:-.268,walker?.109:.081,.022,.027,walker?0xb278fa:ink).rotation.z=s*.19);
  }
  if(['bandit','captain','bog','archer','dune','soggy','shambler','witch','peddler'].includes(kind)){
    const human=['bandit','captain','witch','peddler'].includes(kind);
    for(const foot of legs)B(0,-.701,-.021,human?.233:.183,.169,.286,0x39293a,foot);
    for(const a of arms)B(0,-.528,0,human?.236:.257,.089,.26,0x634036,a);
    if(kind==='bandit'||kind==='captain'){
      B(0,1.705,-.29,.486,.122,.152,0x3a233a);
      pair(s=>B(.125*s,1.915,-.279,.153,.042,.043,ink).rotation.z=s*.28);
    }
    if(kind==='witch'){B(0,1.677,-.252,.146,.026,.023,ink);pair(s=>B(s*.137,1.963,-.255,.114,.033,.031,ink).rotation.z=s*.17);}
    if(kind==='peddler')B(0,2.133,0,.446,.088,.442,gold);
  }
  if(kind==='gloop3')pair(s=>B(.29*s,1.201,0,.133,.182,.131,0x99ea5d).rotation.z=-s*.46);
  if(kind==='gloop2')B(.179,.796,-.04,.119,.082,.116,0x95ef6b);
}
// Small repeating pixel tiles, shared by each material family.
const coatTiles=new Map();
function coatTile(kind){
  const family=/fish|turtle|newt|axolotl|gloom|wyrm|raptor|trike|rex|bronto|ptero|spineeye/.test(kind)?'scale':
    /owl|chicken|parrot|snuffler|stillwood/.test(kind)?'feather':
    /golem|element|hopper|ember|frostling|stonemite|stormcaller|tidewalker|shellback/.test(kind)?'stone':'fur';
  if(!coatTiles.has(family)){
    const pixels=new Uint8Array(32*32*4);
    let seed=123;
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      seed=seed*16807%2147483647;
      const noise=seed/2147483647,u=(x+2*Math.floor(y/4))%4,v=y%4;
      const mark=family==='scale'?(v===3&&u<3||v===2&&u===3):
        family==='feather'?(v===Math.abs(u-2)+1):
        family==='stone'?(noise<.15||v===0&&u===1):noise<.09;
      const c=Math.floor((mark?199:222)+noise*29);
      pixels.set([c,c,c,255],(x+y*32)*4);
    }
    const tile=new THREE.DataTexture(pixels,32,32);
    tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.needsUpdate=true;coatTiles.set(family,tile);
  }
  return coatTiles.get(family);
}
// Stepped profiles are made from a central band with recessed corners and two smaller caps.
// Emit just their outside faces, with the same UV scale as the rest of the coat.
function stepHull(width,height,depth){
  const pos=[],norm=[],uv=[],idx=[],x=width/2,y=height/2,z=depth/2;
  const r=Math.min(x,y,z)*.28;
  function quad(a,b,c,d){
    const base=pos.length/3,ab=new THREE.Vector3().subVectors(b,a),ad=new THREE.Vector3().subVectors(d,a);
    const n=new THREE.Vector3().crossVectors(ab,ad).normalize();
    for(const v of [a,b,c,d]){
      pos.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);
      uv.push(.5+(n.x?v.z/depth:v.x/width),.5+(n.y?v.z/depth:v.y/height));
    }
    idx.push(base,base+1,base+2,base,base+2,base+3);
  }
  const V=(a,b,c)=>new THREE.Vector3(a,b,c);
  for(const s of [-1,1]){
    const a=s*(y-r),b=s*y;
    function flat(x0,x1,z0,z1,h){
      quad(V(x0,h,z0),V(x0,h,z1),V(x1,h,z1),V(x1,h,z0));
    }
    flat(-s*(x-r),s*(x-r),-z+r,z-r,b);
    for(const t of [-1,1]){
      flat(-s*(x-r),s*(x-r),t*z-(t>0?r:0),t*z+(t<0?r:0),a);
      flat(s*t*(x-r),s*t*x,-t*(z-r),t*(z-r),a);
    }
  }
  const border=[[-x+r,-z],[x-r,-z],[x-r,-z+r],[x,-z+r],[x,z-r],[x-r,z-r],[x-r,z],[-x+r,z],[-x+r,z-r],[-x,z-r],[-x,-z+r],[-x+r,-z+r]];
  function walls(ring,lo,hi){
    ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];
      quad(V(a,lo,b),V(a,hi,b),V(c,hi,d),V(c,lo,d));});
  }
  walls(border,-y+r,y-r);
  const cap=[[-x+r,-z+r],[x-r,-z+r],[x-r,z-r],[-x+r,z-r]];
  walls(cap,-y,-y+r);walls(cap,y-r,y);
  const geo=new THREE.BufferGeometry();
  for(const [k,data,n] of [['position',pos,3],['uv',uv,2],['normal',norm,3]])geo.setAttribute(k,new THREE.Float32BufferAttribute(data,n));
  geo.setIndex(idx);return geo;
}
// Character proportions in local pixel units. Head, ears and tail pivot independently.
const forestCoats={
  fox:[0xe96928,0xfff1d0,0x442538,0x25b69b],
  wolf:[0x8393ad,0xfaf4df,0x364260,0x6cdff2],
  cat:[0xef9942,0xffeed3,0x954022,0x5cdda3],
  rabbit:[0xe0ad85,0xffeddb,0xb77763,0xbb7399],
  panda:[0xfff8e7,0xfff9ec,0x29273c,0x957a79],
  polarbear:[0xe3f2fa,0xffffff,0x86a9c4,0x519ddb],
  pig:[0xffa0a5,0xffc5b6,0xd76b79,0x8a5766],
  cow:[0x874631,0xffefd8,0x4b2b36,0x996444],
  toadcow:[0xbe3836,0xffeac6,0x62283a,0xeaae49],
  sheep:[0xfff4d9,0xffebcc,0x875749,0x6c4338],
  goat:[0xe2d1ae,0xfff1d8,0x64504b,0xd3913d]
};
function forestPet(kind,g,box,legs){
  const [coat,bib,shade,iris]=forestCoats[kind],K=KINDS[kind],U=g.userData;
  const fox=kind==='fox',cat=kind==='cat',bunny=kind==='rabbit',panda=kind==='panda',bear=panda||kind==='polarbear';
  const cow=kind==='cow'||kind==='toadcow',pig=kind==='pig',sheep=kind==='sheep',goat=kind==='goat';
  const farm=cow||pig||sheep||goat,ink=0x271c30,blush=0xfa8980;
  const scale=K.h/(bunny?23:farm?21:bear?19:21);
  const group=(par,x,y,z)=>{const node=new THREE.Group();node.position.set(x*scale,y*scale,z*scale);par.add(node);return node;};
  const block=(par,x,y,z,w,h,d,c)=>box(par,w*scale,h*scale,d*scale,c,x*scale,y*scale,z*scale);
  const pair=fn=>{fn(-1);fn(1);};
  const bw=bear?14:farm?13:11,depth=bunny?12:bear?17:16,base=farm&&!pig?6:4;
  const B=(...a)=>block(g,...a),face=group(g,0,base+(farm?8.5:8),-depth*.49);
  U.face=face;
  const H=(...a)=>block(face,...a);
  const body=group(g,0,base+4.5,0);
  block(body,0,0,0,bw,10,depth,coat);
  if(sheep)U.wool=body.children[0];
  B(0,base+2.5,-depth*.36,bw*.8,6.5,depth*.39,bib);
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const rear=z>0,joint=group(g,x*(bw*.5-2.25),base+2,z*depth*.285);legs.push(joint);
    const socks=panda||fox||farm;
    block(joint,0,-base*.42,0,3.68,base+1,3.88,panda?shade:coat);
    block(joint,0,-base-1,-.55,3.96,2.1,rear&&bunny?6.6:4.75,socks?shade:bib);
    if(!farm)block(joint,0,-base-.9,-2.77,2.2,1.13,.5,socks?0x724446:0xfff9de);
    if(rear&&!farm)block(joint,.24*x,.6,0,4.8,6,6,coat);
  }
  if(kind==='wolf'||fox||panda){
    pair(s=>{
      for(let j=0;j<3;j++){
        const c=panda?shade:j===0?bib:fox?0xffd599:0xbecde0;
        B(s*(bw*.5-.08),base+6.4-j*.6,-depth*.26+j*1.48,2.16,5.03-j*.72,2.43,c).rotation.x=.26;
      }
    });
  }
  if(goat){
    pair(s=>{
      H(s*5.46,9.16,1.5,1.42,2.53,2.39,0x73514a).rotation.x=.52;
      H(s*5.69,10.11,2.98,1.03,1.52,2.25,0xffc568).rotation.x=.37;
    });
    H(0,-5.55,-4.51,3.5,3.4,1.89,bib);
  }
  const fur=sheep?0xaa7563:coat;
  H(0,0,0,15,11.5,11,fur);
  H(0,-3,-3.9,12.6,4.3,4,bib);
  const eye=group(face,0,.12,-5.63);U.blink=eye;
  const ears=[];U.ears=ears;
  pair(s=>{
    const E=(x,y,z,w,h,d,c)=>block(eye,s*x,y,z,w,h,d,c);
    if(panda)H(s*4.05,.05,-5.48,4.8,5.65,.74,shade).rotation.z=.26*s;
    H(s*5.9,-2.54,-4.08,3.94,3.15,3.54,bib);
    H(s*5.08,-2.04,-5.98,1.94,.77,.39,blush);
    E(3.59,0,-.34,2.67,3.58,.48,ink);E(3.59,.12,-.35,3.26,2.54,.46,ink);
    E(3.59,-.92,-.61,2.08,1.05,.18,iris);
    E(3.55,.14,-.72,1.56,2.05,.15,0x171427);
    E(3.59+s*.55,.87,-.86,.92,.92,.18,0xfffef5);
    E(3.59-s*.69,-.63,-.86,.44,.44,.18,0xfffbce);
    H(s*3.6,2.94,-5.52,1.89,.63,.33,panda?shade:bib).rotation.z=-s*.16;
    const ear=group(face,s*(farm?6:4.96),farm?2.63:4.33,.14);ears.push(ear);
    const A=(...args)=>block(ear,...args);
    if(bear){
      A(0,1,0,4.5,4.6,3.2,panda?shade:coat);A(0,1.21,-1.58,2.33,2.24,.55,panda?0x6e4b56:blush);
    }else if(farm){
      ear.rotation.z=-s*(pig?.62:1.82);
      A(0,1.47,0,3.7,4.8,2.1,fur);A(0,1.74,-1.1,2.21,2.94,.38,blush);
      if(cow||goat){H(s*4.7,5.61,.5,2.13,3.55,2.37,goat?0x8b6251:0xf1bb70).rotation.z=-s*.28;
        H(s*5.21,goat?8:7.14,.6,1.41,goat?3.54:1.81,1.64,goat?0x553844:bib);}
    }else if(bunny){
      ear.rotation.z=-s*(s<0?.21:.42);
      A(0,4.59,0,3.81,10.6,3.2,coat);A(0,4.83,-1.59,2.13,8.05,.49,0xff9798);A(0,10,0,2.49,1.63,2.3,coat);
    }else{
      ear.rotation.z=-s*.235;
      A(0,1,0,4.68,4.65,3.39,coat);A(0,3.28,0,3.16,2.56,2.49,fox?shade:coat);
      A(0,4.8,0,1.61,1.54,1.66,shade);A(0,1.45,-1.75,2.31,2.69,.31,0xeb8078);
      A(0,2.83,-1.38,1.19,1.36,.38,0xffb39b);
    }
    if(cow){
      B(s*(bw*.5-.04),base+5.74,2.32,.37,4.42,5.8,bib);B(s*bw*.5,base+3.51,4.44,.39,2.6,2.53,bib);
      H(s*5.66,1.91,-4.47,2.4,3.61,2.23,shade);
    }
    if(cat||fox||kind==='wolf'){
      for(let j=0;j<2;j++)H(s*(6.31+j*.46),-1.7-j*1.37,-3.72,3.28-j*.47,1.73,2.91,bib);
      if(cat)for(let j=0;j<2;j++)H(s*6.55,-2.61-j*.85,-6.14,4,.25,.23,0x684538).rotation.z=s*(.07-j*.24);
    }
  });
  if(fox||kind==='wolf'){
    const tone=fox?0xffea91:0x6ff2ef;
    H(0,2.88,-5.71,1.42,1.42,.41,tone).rotation.z=.785;
    H(0,2.88,-5.97,.68,.68,.29,bib).rotation.z=.785;
    pair(s=>H(s*1.38,2.5,-5.73,.47,.47,.26,tone));
  }
  if(bunny){
    H(-4.93,4.31,-3.14,2.61,1.16,1.92,0x67ab53).rotation.z=.39;
    H(-3.18,5.13,-3.19,1.24,2.11,1.57,0x99cb62).rotation.z=-.51;
    H(-4.11,4.26,-4.04,1.24,1.24,.83,0xffc147);
  }
  for(const e of ears)e.userData.rest=e.rotation.z;
  if(cow||pig){
    H(0,-2.44,-6.09,7.23,3.96,2.71,pig?0xf6778a:0xe8a38c);
    pair(s=>H(1.63*s,-2.38,-7.49,1.04,1.47,.36,0x8d4353));
    if(cow){H(0,2.69,-5.49,2.94,4.51,.31,bib);H(0,.1,-5.65,1.73,2.06,.31,bib);}
  }else{
    H(0,-2.22,-5.96,5.21,3.45,1.64,bib);
    H(0,-1.3,-6.93,2.14,1.32,.79,cat||bunny?0xce5866:ink);
    H(0,-2.1,-6.88,.47,.96,.24,ink);
    pair(s=>H(.738*s,-2.61,-6.92,1.47,.38,.24,ink).rotation.z=s*.21);
  }
  if(sheep){
    for(let i=-2;i<=2;i++)H(i*2.66,4.46-.22*Math.abs(i),-3.65,3.65,3.42,4.45,coat);
    for(let i=-2;i<=2;i++)pair(s=>block(U.wool,s*6.17,.28,i*2.84,3.48,8.41,3.49,coat));
  }
  if(cat||kind==='wolf'){
    const collar=B(0,base+6,-depth*.28,bw+.77,1.88,5.76,cat?0x357bc4:0xd84850);collar.visible=false;U.collar=collar;
  }
  if(cat||kind==='wolf'||fox){
    for(let i=-1;i<=1;i++)H(i*1.63,4.42,-4.85,1,2.65-Math.abs(i)*.72,1.57,cat?shade:fox?0xce481f:0x596887);
  }
  if(kind==='toadcow'){
    for(const [x,z,y] of [[-3,2,3.1],[2,5,2.46],[3,0,1.98]]){
      B(x,base+9+y*.5,z,.89,y,1,bib);B(x,base+9+y,z,4.24,1.73,4.26,0xff463c);B(x,base+10+y,z,1.7,.53,1.61,bib);
    }
  }
  const tail=group(g,0,base+5,depth*.44);U.tail=tail;
  if(fox||cat||kind==='wolf'){
    const w=fox?5.46:cat?2.56:3.74;
    for(let i=0;i<5;i++)block(tail,0,i*(cat?2.5:1.87),i*(cat?.86:1.84),w*(i===4?.74:1),w+1,w+.12,i>2?bib:coat);
  }else block(tail,0,0,1,bunny?4.14:2.4,bunny?4.21:3.65,3.53,bunny?bib:coat);
}

function smallBird(kind,g,box,legs,arms){
  const owl=kind==='owl',hen=kind==='chicken',r=KINDS[kind].h/19;
  const coat=owl?0x91533b:hen?0xfff4da:0x27aa9e,breast=owl?0xffdfaa:hen?0xffdf94:0xffb437;
  const shape=(p,x,y,z,w,h,d,c)=>box(p,w*r,h*r,d*r,c,x*r,y*r,z*r);
  const joint=(x,y,z,p=g)=>{const a=new THREE.Group();a.position.set(x*r,y*r,z*r);p.add(a);return a;};
  const head=joint(0,12.85,-1.14),eye=joint(0,.05,-4.55,head);
  g.userData.face=head;g.userData.blink=eye;
  shape(g,0,6,0,11.8,9.84,10,coat);shape(g,0,5.44,-3.56,8.39,7.16,3.13,breast);
  shape(head,0,0,0,13.94,10.48,9,coat);
  for(const s of [-1,1]){
    const face=(x,y,z,w,h,d,c)=>shape(head,s*x,y,z,w,h,d,c);
    face(3.12,0,-4.12,5.89,6.92,1.35,owl?0xffe6b7:0xfff5dd);
    const E=(x,y,z,w,h,c)=>shape(eye,s*x,y,z,w,h,.26,c);
    E(3.02,.11,-.43,4.59,4.41,owl?0xdd8e31:0xfff5df);
    E(3.02,.11,-.68,3.23,3.71,0x201c2f);
    E(3.02,-1.13,-.83,2.37,.82,owl?0xf6b842:0x824b3e);
    E(3.02+.59*s,.94,-.95,1.16,1.16,0xfffdf4);E(3.02-.66*s,-.23,-.94,.52,.52,0xfffdf4);
    face(4.59,-2.41,-4.84,2.12,.77,.41,0xf59380);
    if(owl){face(5.29,4.98,0,3.02,3.42,3.43,0x63352e).rotation.z=-s*.29;
      face(4.06,3.33,-4.49,5.24,1.19,1.08,0x6d392e).rotation.z=s*.29;}
    const leg=joint(s*2.51,2.5,0);legs.push(leg);
    shape(leg,0,-1.28,-.67,2.71,2.02,3.91,0xf89932);
    for(let i=-1;i<=1;i++)shape(leg,i*.93,-1.91,-2.23,.86,1.11,2.06,0xffbe48);
    const wing=joint(s*5.37,9.34,0);if(!owl&&!hen)arms.push(wing);
    shape(wing,s*.43,-2.76,0,2.93,6.05,7,owl?0x753934:hen?0xffe4bd:0x18848a);
    for(let j=-1;j<=1;j++)shape(wing,s*.88,-5+j*.34,j*1.99,2.31,3.34,1.91,owl?0xb67242:hen?0xfff5e4:0x3057ad);
    if(owl)for(let i=0;i<2;i++)shape(g,s*1.27,5.11+i*1.48,-5.16,1.31,.76,.23,0xbf7f4e).rotation.z=s*.33;
  }
  if(owl){
    shape(head,0,3.16,-4.68,1.49,1.49,.49,0xfec165).rotation.z=.785;
    shape(head,0,3.16,-4.99,.84,.84,.29,0x74efdb).rotation.z=.785;
    for(const s of [-1,1])for(let i=0;i<3;i++)shape(g,s*6.83,7.43-i*1.14,i*1.66-2,1.16,2.6,1.32,i===2?0x66beb0:0xbf804b).rotation.x=-.22;
  }
  shape(head,0,-1.16,-5.32,3.27,1.92,2.73,0xffb332);
  shape(head,0,-2.27,-5.21,1.92,1.05,1.96,0xea7026);
  if(!owl){
    for(let j=-1;j<=1;j++)shape(head,0,5.75-j*j*.61,j*2.04,2.9,3.91,2.91,hen?0xef3f34:0xffc343).rotation.x=.28;
    if(hen)shape(head,0,-3.53,-4.52,1.88,2.39,1.52,0xe53133);
    const tail=joint(0,5,4);g.userData.tail=tail;
    for(let j=-1;j<=1;j++)shape(tail,j*2.24,hen?2:0,1.78,2.46,2.14,hen?6.42:10.12,hen?0xffe7ba:0x31509b).rotation.x=hen?-.82:.59;
  }
}

function finishMob(kind,g,mats,legs,arms){
  const U=g.userData,roots=[g,...(U.segs||[])];
  const fixed=new Set([U.wool,U.collar,U.saddle,U.shell,U.head,U.spikes,U.rods,...legs,...arms,...(U.wings||[])]);
  const surface=new THREE.MeshLambertMaterial({map:coatTile(kind),vertexColors:true});
  const unit=13/Math.max(.35,KINDS[kind].h);
  // Only merge siblings that never move separately. Collars, saddles and shearable wool keep their handles.
  function bake(node){
    const pos=[],norm=[],rgb=[],uv=[],indices=[],p=new THREE.Vector3(),n=new THREE.Vector3();
    for(const obj of [...node.children]){
      if(!obj.isMesh){bake(obj);continue;}
      if(obj===U.wool&&obj.children.length){bake(obj);continue;}
      if(!obj.visible||fixed.has(obj)||obj.material.transparent||obj.children.length)continue;
      obj.updateMatrix();
      const {width:w,height:h,depth:d}=obj.geometry.parameters;
      const min=Math.min(w,h,d),max=Math.max(w,h,d);
      const geo=min*unit>1.57&&min/max>.29?stepHull(w,h,d):obj.geometry;
      const a=geo.attributes,offset=pos.length/3,c=obj.material.color;
      for(let i=0;i<a.position.count;i++){
        p.fromBufferAttribute(a.position,i).applyMatrix4(obj.matrix);
        n.fromBufferAttribute(a.normal,i).transformDirection(obj.matrix);
        pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);
        const light=1.12+.11*n.y+.09*(a.uv.getY(i)-.5);
        rgb.push(c.r*light,c.g*light,c.b*light);
        const sx=Math.abs(a.normal.getX(i))?d:w,sy=Math.abs(a.normal.getY(i))?d:h;
        uv.push((a.uv.getX(i)*sx*unit+offset%29)/32,(a.uv.getY(i)*sy*unit+offset%17)/32);
      }
      for(const index of geo.index.array)indices.push(index+offset);
      node.remove(obj);geo.dispose();if(geo!==obj.geometry)obj.geometry.dispose();
    }
    if(!indices.length)return;
    const geo=new THREE.BufferGeometry();
    for(const [key,arr] of [['position',pos],['normal',norm],['color',rgb],['uv',uv]])geo.setAttribute(key,new THREE.Float32BufferAttribute(arr,key==='uv'?2:3));
    geo.setIndex(indices);const mesh=new THREE.Mesh(geo,surface);
    mesh.castShadow=mesh.receiveShadow=true;node.add(mesh);
  }
  mats.length=0;
  for(const root of roots){
    bake(root);
    root.traverse(o=>{if(o.isMesh&&!mats.includes(o.material)){o.material.userData.c=o.material.color.clone();mats.push(o.material);}});
  }
}

function mobMesh(kind){const g=new THREE.Group();const mats=[];const M=c=>{const m=new THREE.MeshBasicMaterial({color:c});m.userData.c=new THREE.Color(c);mats.push(m);return m;};
  const box=(par,w,h,d,c,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==="number"?M(c):c);b.position.set(x,y,z);par.add(b);return b;};
  const limb=(w,h,d,c,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);g.add(p);box(p,w,h,d,c,0,-h/2,0);return p;};
  const legs=[],arms=[];
  if(forestCoats[kind])forestPet(kind,g,box,legs);
  else if(kind==="owl"||kind==="chicken"||kind==="parrot")smallBird(kind,g,box,legs,arms);
  else if(kind==="llama"){ /* Long neck, panniers and feet are assembled together below. */ }
  else if(kind==="ember"||kind==="frostling"||kind==="stormcaller"||kind==="tidewalker"){const C={ember:[0x9a2a08,0xff6a10,0xffd060,0xfff4a0],frostling:[0x4a80a8,0x9ad8f8,0xe8fbff,0x1a3a6a],stormcaller:[0x3a3a5a,0x6a6a90,0xfff060,0xfff060],tidewalker:[0x1a4a8a,0x3a90e0,0x9ae0ff,0xe8ffff]}[kind];
    legs.push(limb(.22,.8,.24,C[0],-.15,.8,0),limb(.22,.8,.24,C[0],.15,.8,0));box(g,.62,.82,.38,C[1],0,1.22,0);box(g,.28,.28,.04,C[2],0,1.28,-.2);for(const s of [-1,1])arms.push(limb(.18,.72,.2,C[0],s*.42,1.58,0));
    box(g,.5,.5,.5,C[1],0,1.9,0);for(const s of [-.11,.11])box(g,.1,.08,.02,C[3],s,1.94,-.26);
    if(kind==="ember")for(const [x,z,h] of [[-.15,0,.3],[.12,.1,.42],[0,-.12,.24],[.18,-.15,.2]])box(g,.12,h,.12,C[2],x,2.15+h/2,z);
    if(kind==="frostling")for(const [x,z,h] of [[-.18,0,.36],[.18,.05,.3],[0,.1,.46]])box(g,.08,h,.08,C[2],x,2.15+h/2,z);
    if(kind==="stormcaller"){box(g,.8,.3,.7,0x50507a,0,2.25,0);box(g,.6,.25,.5,0x5a5a84,.2,2.45,.1);for(const [x,y] of [[.08,1.45],[-.05,1.25],[.06,1.05]])box(g,.1,.16,.02,C[2],x,y,-.2);}
    if(kind==="tidewalker"){box(g,.56,.12,.56,C[2],0,2.18,0);box(g,.4,.1,.4,C[3],0,2.28,0);}}
  else if(kind==="trike"){const c=0x6a8a4a,d=0x4e6a36;for(const [x,z] of [[-.38,-.6],[.38,-.6],[-.38,.6],[.38,.6]])legs.push(limb(.28,.7,.28,d,x,.7,z));box(g,.95,.85,1.7,c,0,1.05,0);box(g,.3,.3,.8,c,0,.95,1.15);
    box(g,.62,.55,.6,c,0,1.0,-1.1);box(g,1.1,.85,.12,0xc87a3a,0,1.45,-.86);box(g,.9,.65,.04,0xe8a050,0,1.45,-.93);for(const s of [-.18,.18])box(g,.07,.07,.5,0xf0e8d0,s,1.32,-1.45);box(g,.07,.2,.07,0xf0e8d0,0,1.18,-1.4);
    for(const s of [-.18,.18])box(g,.06,.06,.02,0x111111,s,1.12,-1.41);box(g,.26,.18,.14,0x5a5040,0,.9,-1.45);}
  else if(kind==="bronto"){const c=0x7a8aa0,d=0x5a6a80;for(const [x,z] of [[-.42,-.7],[.42,-.7],[-.42,.7],[.42,.7]])legs.push(limb(.32,1.25,.32,d,x,1.25,z));box(g,1.1,1.0,2.1,c,0,1.7,0);
    const nk=new THREE.Group();nk.position.set(0,2.0,-.9);nk.rotation.x=-.34;g.add(nk);box(nk,.36,1.9,.36,c,0,.95,0);box(nk,.42,.36,.66,c,0,1.95,-.15);for(const s of [-.15,.15])box(nk,.06,.06,.02,0x111111,s,2.0,-.49);
    const tl=new THREE.Group();tl.position.set(0,1.75,1.0);tl.rotation.x=.35;g.add(tl);box(tl,.32,.32,1.8,c,0,0,.9);box(g,1.12,.2,1.6,0x8a9ab0,0,2.21,0);}
  else if(kind==="ptero"){const c=0x9a6a4a;box(g,.3,.24,.8,c,0,.3,0);box(g,.2,.2,.44,c,0,.36,-.56);box(g,.06,.26,.3,0xd04030,0,.56,-.45);box(g,.1,.06,.36,0xe0c080,0,.3,-.86);for(const s of [-.06,.06])box(g,.04,.04,.02,0x111111,s,.42,-.79);
    const wings=[-1,1].map(sd=>{const w=new THREE.Group();w.position.set(sd*.15,.38,0);g.add(w);box(w,1.2,.04,.55,0xb88a6a,sd*.6,0,0);return w;});g.userData.wings=wings;}
  else if(kind==="nightmaw"||kind==="moonmaw"){const s=kind==="moonmaw"?1.6:1,c=kind==="moonmaw"?0x8a3a9a:0x6a4aa8,d=kind==="moonmaw"?0x5a2468:0x4a3480,E=new THREE.MeshBasicMaterial({color:kind==="moonmaw"?0xff4060:0xffd020});
    legs.push(limb(.2*s,.8*s,.22*s,d,-.14*s,.8*s,0),limb(.2*s,.8*s,.22*s,d,.14*s,.8*s,0));box(g,.56*s,.8*s,.34*s,c,0,1.2*s,0);box(g,.62*s,.6*s,.06*s,0x8a2030,0,1.15*s,.2*s);box(g,.14*s,.14*s,.02*s,E,0,1.38*s,-.18*s);
    for(const sd of [-1,1])arms.push(limb(.16*s,.95*s,.18*s,d,sd*.38*s,1.6*s,0));
    box(g,.5*s,.46*s,.46*s,c,0,1.84*s,0);for(const sd of [-1,1]){box(g,.12*s,.07*s,.02*s,E,sd*.12*s,1.9*s,-.24*s);const h=box(g,.08*s,.26*s,.08*s,0xf0e6d0,sd*.18*s,2.16*s,0);h.rotation.z=-sd*.35;}
    box(g,.3*s,.05*s,.02*s,0xffffff,0,1.72*s,-.24*s);for(let i=0;i<4;i++)box(g,.03*s,.05*s,.02*s,0x241c3e,-.105*s+i*.07*s,1.72*s,-.245*s);
    if(kind==="moonmaw")for(let i=0;i<5;i++){const a=-1+i*.5,b=box(g,.1*s,.18*s,.06*s,E,Math.sin(a)*.3*s,2.24*s+Math.cos(a)*.12*s,0);b.rotation.z=-a*.6;}}
  else if(kind==="raptor"){const c=0x8a7a4a,d=0x5a4a2a;for(const s of [-.12,.12])legs.push(limb(.13,.62,.15,d,s,.62,.05));box(g,.38,.42,.85,c,0,.86,0);for(const z of [-.2,0,.2])box(g,.4,.06,.1,d,0,1.08,z);
    box(g,.28,.28,.46,c,0,1.15,-.58);box(g,.22,.08,.36,0xd8d0b0,0,1.0,-.62);for(const s of [-.1,.1])box(g,.05,.05,.02,0xf0c020,s,1.22,-.82);box(g,.14,.14,.9,c,0,.92,.8);for(const s of [-1,1])arms.push(limb(.06,.24,.08,d,s*.18,1.0,-.38));}
  else if(kind==="rex"){const c=0x4a6a3a,d=0x34502a;for(const s of [-.38,.38])legs.push(limb(.42,1.3,.48,d,s,1.3,.15));box(g,1.1,1.2,2.0,c,0,2.0,0);box(g,1.0,.2,1.8,0x5a7e46,0,2.65,0);
    box(g,.92,.75,1.15,c,0,2.95,-1.3);box(g,.84,.22,1.0,d,0,2.42,-1.3);for(let i=0;i<5;i++)for(const s of [-.36,.36])box(g,.06,.12,.06,0xf4f0e0,s,2.58,-1.75+i*.17);for(const s of [-.3,.3])box(g,.1,.1,.02,0xffb020,s,3.15,-1.88);
    for(const s of [-1,1])arms.push(limb(.1,.36,.1,d,s*.48,2.0,-.85));const tl=new THREE.Group();tl.position.set(0,2.0,1.0);tl.rotation.x=-.12;g.add(tl);box(tl,.55,.55,1.9,c,0,0,.95);}
  else if(kind==="axolotl"){const c=[0xf4a0c4,0xf0c890,0x9a7ad8,0xe8e0f0][Math.floor(Math.random()*4)];box(g,.22,.14,.44,c,0,.1,0);box(g,.28,.18,.22,c,0,.13,-.3);box(g,.03,.14,.28,c,0,.12,.34);for(const s of [-1,1]){for(const k of [0,1,2])box(g,.04,.03,.12,0xd04880,s*.16,.12+k*.05,-.3+k*.02);box(g,.04,.04,.02,0x111111,s*.08,.16,-.415);for(const z of [-.14,.14])box(g,.05,.06,.06,c,s*.13,.04,z);}box(g,.08,.02,.02,0x803050,0,.08,-.415);}
  else if(kind==="hedgehog"){box(g,.34,.22,.42,0x6a4a2c,0,.16,.03);for(let i=0;i<6;i++)for(let j=-2;j<=2;j++){if(Math.abs(j)===2&&(i===0||i===5))continue;const sp=box(g,.055,.16,.055,(i+j)%2?0x3a2614:0x5c4026,j*.075,.27+(2-Math.abs(j))*.025,.22-i*.075);sp.rotation.x=.55;sp.rotation.z=-j*.38;const tip=box(g,.04,.04,.04,0xd8c8a8,j*.075-Math.sin(-j*.38)*.08,.27+(2-Math.abs(j))*.025+.07,.22-i*.075+.05);tip.rotation.z=-j*.38;}box(g,.2,.16,.14,0xd8b890,0,.14,-.24);box(g,.06,.06,.06,0x1a1a1a,0,.14,-.33);for(const s of [-.07,.07])box(g,.04,.04,.02,0x101010,s,.2,-.31);for(const [x,z] of [[-.12,-.14],[.12,-.14],[-.12,.16],[.12,.16]])box(g,.07,.06,.07,0x4a3420,x,.03,z);}
  else if(kind==="stonemite"){for(let i=0;i<4;i++){box(g,.42-i*.06,.28-i*.03,.2,i%2?0x7a7a78:0x8c8c8a,0,.16,-.25+i*.18);}for(const s of [-.08,.08])box(g,.05,.05,.02,M(0x202020),s,.22,-.36);for(let i=0;i<3;i++)for(const s of [-1,1]){const p=new THREE.Group();p.position.set(s*.18,.1,-.2+i*.16);g.add(p);box(p,.16,.04,.04,0x5a5a58,s*.08,0,0);p.userData.s=s;legs.push(p);}}
  else if(kind==="spider"){const dark=0x2a2420;box(g,.8,.5,.9,dark,0,.5,.25);box(g,.55,.45,.5,0x3a302a,0,.5,-.4);
    for(const [x,y] of [[-.14,.6],[.14,.6],[-.07,.52],[.07,.52]])box(g,.08,.08,.02,M(0xff2020),x,y,-.66);
    for(let i=0;i<4;i++)for(const s of [-1,1]){const p=new THREE.Group();p.position.set(s*.3,.55,-.25+i*.22);g.add(p);const l=box(p,.9,.08,.08,0x1a1614,s*.45,0,0);p.rotation.z=s*-.5;p.userData.s=s;legs.push(p);}}
  else if(kind==="witch"){const robe=0x4a2a6a,skin=0x9aaa80;legs.push(limb(.2,.75,.2,0x2a1a3a,-.12,.75,0),limb(.2,.75,.2,0x2a1a3a,.12,.75,0));box(g,.55,.85,.32,robe,0,1.17,0);box(g,.48,.48,.48,skin,0,1.84,0);
    box(g,.1,.24,.12,skin,0,1.76,-.3);box(g,.04,.04,.03,0x4a6a30,.04,1.68,-.37);box(g,.08,.06,.02,0x111111,-.12,1.9,-.25);box(g,.08,.06,.02,0x111111,.12,1.9,-.25);
    box(g,.8,.06,.8,0x1a1a20,0,2.1,0);box(g,.46,.25,.46,0x1a1a20,0,2.26,0);box(g,.28,.22,.28,0x1a1a20,0,2.48,.05);box(g,.12,.18,.12,0x1a1a20,0,2.65,.12);box(g,.48,.06,.48,0x6a3a8a,0,2.16,0);
    for(const sd of [-1,1]){const a=limb(.18,.7,.18,robe,sd*.36,1.55,0);a.rotation.x=-.5;arms.push(a);}}
  else if(kind==="bandit"||kind==="captain"){const skin=0x9aa0a6,coat=0x3a3448,pants=0x24222c;if(kind==="captain"){box(g,.6,.08,.6,0xd8a020,0,2.06,0);box(g,.4,.16,.4,0xd8a020,0,2.16,0);box(g,.06,1.3,.06,0x5a3a20,.2,1.7,.25);box(g,.5,.62,.04,0x9a1a1a,.2,2.0,.3);box(g,.22,.22,.05,M(0xf0f0f0),.2,2.05,.33);}legs.push(limb(.24,.78,.24,pants,-.13,.78,0),limb(.24,.78,.24,pants,.13,.78,0));box(g,.54,.76,.3,coat,0,1.16,0);box(g,.56,.1,.32,0x6a4a2a,0,.84,0);
    box(g,.5,.5,.5,skin,0,1.79,0);box(g,.1,.2,.1,skin,0,1.7,-.3);box(g,.34,.06,.02,0x1a1a1a,0,1.93,-.26);box(g,.08,.06,.02,M(0xe8e8e8),-.12,1.84,-.26);box(g,.08,.06,.02,M(0xe8e8e8),.12,1.84,-.26);
    for(const s of [-1,1]){const a=limb(.22,.72,.22,coat,s*.35,1.5,0);a.rotation.x=-1.3;arms.push(a);}box(arms[0],.07,.6,.08,0x6a4422,.35,-.6,0);box(arms[0],.66,.06,.06,0x9a9aa0,.35,-.85,0);}
  else if(kind==="camel"){const c=0xd8b070,d2=0xc49a5a;for(const [x,z] of [[-.22,-.5],[.22,-.5],[-.22,.5],[.22,.5]])legs.push(limb(.2,1.15,.2,d2,x,1.15,z));
    box(g,.62,.62,1.45,c,0,1.45,0);box(g,.5,.4,.6,c,0,1.92,.05);const neck=box(g,.28,.8,.3,c,0,1.95,-.78);neck.rotation.x=-.35;box(g,.34,.34,.6,c,0,2.38,-1.08);box(g,.06,.06,.02,0x111111,-.175,2.46,-1.2).rotation.y=1.57;box(g,.06,.06,.02,0x111111,.175,2.46,-1.2).rotation.y=1.57;
    box(g,.1,.12,.06,d2,-.12,2.6,-.95);box(g,.1,.12,.06,d2,.12,2.6,-.95);const tl=box(g,.08,.4,.08,d2,0,1.4,.76);tl.rotation.x=.3;
    const sad=new THREE.Group();g.add(sad);box(sad,.66,.12,.7,0x8a2a2a,0,2.16,.05);box(sad,.04,.6,.04,0x888888,-.33,1.8,.05);box(sad,.04,.6,.04,0x888888,.33,1.8,.05);sad.visible=false;g.userData.saddle=sad;}
  else if(kind==="strider"){const c=0x9a3028;for(const x of [-.2,.2])legs.push(limb(.16,1,.16,0x5a1e1a,x,1,0));box(g,.9,.8,.9,c,0,1.4,0);
    for(let k=0;k<6;k++){const hh=box(g,.06,.4+((k*7)%3)*.15,.06,0xd8c8b0,-.35+k*.14,1.95,k%2?.2:-.2);hh.rotation.z=k%2?.3:-.3;}box(g,.5,.08,.02,0x2a0a08,0,1.5,-.46);box(g,.12,.08,.02,M(0xffd040),-.2,1.62,-.46);box(g,.12,.08,.02,M(0xffd040),.2,1.62,-.46);
    const sad=new THREE.Group();g.add(sad);box(sad,.7,.1,.6,0x5a3218,0,1.86,0);sad.visible=false;g.userData.saddle=sad;}
  else if(kind==="listener"){const c=0x0f2a30,c2=0x174048,glow=M(0x50e0e0);legs.push(limb(.36,1.1,.36,c,-.25,1.1,0),limb(.36,1.1,.36,c,.25,1.1,0));box(g,1.0,1.0,.55,c2,0,1.6,0);box(g,.7,.4,.45,c,0,1.0,0);
    for(let k=0;k<3;k++)box(g,.6,.06,.02,glow,0,1.4+k*.18,-.28);box(g,.8,.62,.6,c,0,2.42,0);for(const sd of [-1,1]){const hh=box(g,.1,.5,.3,glow,sd*.48,2.65,0);hh.rotation.z=sd*-.5;}
    for(const sd of [-1,1])arms.push(limb(.3,1.2,.3,c2,sd*.66,2.05,0));}
  else if(kind==="newt"){const c=[0xf0a0c0,0x80b0f0,0xf0d060,0xf4f0f0][Math.floor(Math.random()*4)];box(g,.26,.18,.5,c,0,.14,0);box(g,.3,.2,.24,c,0,.16,-.34);box(g,.12,.1,.36,c,0,.14,.42);
    for(const sd of [-1,1])for(let k=0;k<3;k++)box(g,.04,.12,.04,0xe05080,sd*.18,.17+k*.05,-.34+k*.06);box(g,.04,.04,.02,0x111111,-.09,.2,-.47);box(g,.04,.04,.02,0x111111,.09,.2,-.47);
    for(const [x,z] of [[-.15,-.18],[.15,-.18],[-.15,.15],[.15,.15]])legs.push(limb(.06,.08,.06,c,x,.08,z));}
  else if(kind==="dune"){const skin=0xb09a6a,cl=0x8a6a3a;legs.push(limb(.24,.78,.24,0x6a5030,-.13,.78,0),limb(.24,.78,.24,0x6a5030,.13,.78,0));box(g,.52,.74,.28,cl,0,1.15,0);box(g,.5,.5,.5,skin,0,1.77,0);box(g,.54,.14,.54,0xd8c8a0,0,2.0,0);
    box(g,.1,.08,.02,0x2a1a0a,-.12,1.8,-.26);box(g,.1,.08,.02,0x2a1a0a,.12,1.8,-.26);box(g,.16,.06,.02,0x4a3018,0,1.6,-.26);for(const sd of [-1,1]){const a=limb(.24,.72,.24,skin,sd*.34,1.48,0);a.rotation.x=-1.45;arms.push(a);}}
  else if(kind==="soggy"){const skin=0x5a9a8a,cl=0x3a6a7a;legs.push(limb(.24,.78,.24,0x2a4a5a,-.13,.78,0),limb(.24,.78,.24,0x2a4a5a,.13,.78,0));box(g,.52,.74,.28,cl,0,1.15,0);box(g,.5,.5,.5,skin,0,1.77,0);
    box(g,.1,.08,.02,M(0x60ffe0),-.12,1.8,-.26);box(g,.1,.08,.02,M(0x60ffe0),.12,1.8,-.26);box(g,.2,.12,.02,0x3a6a4a,.1,1.55,-.15);for(const sd of [-1,1]){const a=limb(.24,.72,.24,skin,sd*.34,1.48,0);a.rotation.x=-1.45;arms.push(a);}}
  else if(kind==="wyrm"){const C=M(0x2a1a3a),C2=M(0x3a2450),E=M(0xff60ff);box(g,1.3,.9,1.7,C,0,.5,0);box(g,1,.3,.9,C2,0,.1,-.6);box(g,.22,.16,.04,E,-.36,.72,-.86);box(g,.22,.16,.04,E,.36,.72,-.86);
    box(g,.14,.5,.14,C2,-.4,1.1,.3).rotation.x=-.5;box(g,.14,.5,.14,C2,.4,1.1,.3).rotation.x=-.5;const segs=[];
    for(let i=0;i<9;i++){const sz=1.3-i*.11,sg=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(sz,sz*.8,1.3),i%2?C2:C);b.position.y=.45;sg.add(b);const sp=new THREE.Mesh(new THREE.BoxGeometry(.12,.35,.4),C2);sp.position.y=.45+sz*.5;sg.add(sp);scene.add(sg);segs.push(sg);}
    const wings=[-1,1].map(sd=>{const w=new THREE.Group();w.position.set(sd*.6,.7,0);segs[0].add(w);const a=new THREE.Mesh(new THREE.BoxGeometry(3.4,.08,1.8),C2);a.position.x=sd*1.7;w.add(a);const b2=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1.9),C);b2.position.set(sd*1.7,.06,-.1);w.add(b2);return w;});
    g.userData.segs=segs;g.userData.wings=wings;}
  else if(kind==="glowsquid"){box(g,.5,.7,.5,0x2ab8b0,0,.75,0);box(g,.3,.3,.52,0x7af0e0,0,.9,0);box(g,.1,.1,.02,M(0xf0fff8),-.13,.75,-.26);box(g,.1,.1,.02,M(0xf0fff8),.13,.75,-.26);box(g,.05,.05,.02,0x0a3a3a,-.13,.75,-.27);box(g,.05,.05,.02,0x0a3a3a,.13,.75,-.27);
    for(let k=0;k<8;k++){const a=k/8*6.283;legs.push(limb(.07,.5,.07,k%2?0x40d0c8:0x80f0e8,Math.cos(a)*.18,.42,Math.sin(a)*.18));}}
  else if(kind==="squid"){box(g,.5,.7,.5,0x2a3a6a,0,.75,0);box(g,.1,.1,.02,M(0xeeeeee),-.13,.75,-.26);box(g,.1,.1,.02,M(0xeeeeee),.13,.75,-.26);box(g,.05,.05,.02,0x111111,-.13,.75,-.27);box(g,.05,.05,.02,0x111111,.13,.75,-.27);
    for(let k=0;k<8;k++){const a=k/8*6.283;legs.push(limb(.07,.5,.07,0x3a4a7a,Math.cos(a)*.18,.42,Math.sin(a)*.18));}}
  else if(kind==="dolphin"){box(g,.4,.42,1.1,0x6a8aa8,0,.25,0);box(g,.34,.1,.9,0xc8d4e0,0,.06,0);box(g,.18,.14,.3,0x6a8aa8,0,.2,-.68);box(g,.05,.26,.24,0x5a7a98,0,.55,.05);
    const t=box(g,.5,.06,.2,0x5a7a98,0,.28,.62);t.rotation.x=.2;box(g,.05,.05,.02,0x111111,-.2,.32,-.4).position.x=-.205;box(g,.05,.05,.02,0x111111,.2,.32,-.4).position.x=.205;}
  else if(kind==="turtle"){box(g,.8,.26,.9,0x3a7a3a,0,.28,0);box(g,.6,.1,.7,0x2a5a2a,0,.44,0);box(g,.26,.22,.26,0x7aa070,0,.3,-.55);box(g,.05,.05,.02,0x111111,-.08,.36,-.69);box(g,.05,.05,.02,0x111111,.08,.36,-.69);
    for(const [x,z] of [[-.4,-.3],[.4,-.3],[-.4,.3],[.4,.3]])legs.push(limb(.22,.16,.14,0x7aa070,x,.2,z));}
  else if(kind==="frog"){const c=[0x5a9a3a,0xd08030,0xd8d8c8][Math.floor(Math.random()*3)];box(g,.4,.22,.44,c,0,.22,0);box(g,.38,.14,.2,c,0,.38,-.12);
    for(const x of [-.12,.12]){box(g,.12,.12,.12,c,x,.48,-.14);box(g,.06,.06,.02,0x111111,x,.5,-.21);}for(const [x,z] of [[-.2,-.15],[.2,-.15],[-.22,.18],[.22,.18]])legs.push(limb(.1,.12,.16,c,x,.12,z));}
  else if(kind==="gorehorn"){for(const [x,z] of [[-.5,-.7],[.5,-.7],[-.5,.7],[.5,.7]])legs.push(limb(.36,.85,.36,0x4a4038,x,.85,z));box(g,1.5,1.2,2.3,0x6a5e52,0,1.45,0);box(g,1.3,.4,1.9,0x55493e,0,2.1,.1);
    const hd=new THREE.Group();hd.position.set(0,1.5,-1.25);g.add(hd);box(hd,.9,.85,.8,0x5a4e44,0,0,-.2);box(hd,.6,.4,.3,0x3a322c,0,-.25,-.7);box(hd,.1,.1,.02,M(0xff4020),-.28,.15,-.61);box(hd,.1,.1,.02,M(0xff4020),.28,.15,-.61);
    for(const sd of [-1,1]){box(hd,.16,.16,.6,0xe8e0cc,sd*.55,.35,-.3).rotation.x=-.5;box(hd,.14,.14,.4,0xe8e0cc,sd*.6,.6,-.65).rotation.x=-1.1;}g.userData.head=hd;}
  else if(kind==="peddler"){legs.push(limb(.24,.78,.24,0x3a3a5a,-.13,.78,0),limb(.24,.78,.24,0x3a3a5a,.13,.78,0));box(g,.56,.8,.32,0x2a6a8a,0,1.18,0);box(g,.6,.12,.34,0x8a5a2a,0,.86,0);box(g,.46,.46,.46,0xd8a880,0,1.82,0);box(g,.08,.08,.02,M(0x222222),-.1,1.86,-.24);box(g,.08,.08,.02,M(0x222222),.1,1.86,-.24);box(g,.3,.12,.04,0x6a4a30,0,1.68,-.24);
    box(g,.8,.06,.8,0x6a8a3a,0,2.06,0);box(g,.42,.26,.42,0x6a8a3a,0,2.2,0);box(g,.5,.7,.36,0x8a5a2a,0,1.3,.36);box(g,.3,.24,.2,0xd8c080,0,1.75,.42);for(const s of [-1,1])arms.push(limb(.18,.7,.2,0x2a6a8a,s*.38,1.55,0));}
  else if(kind==="wailer"){box(g,1.7,1.3,1.7,0xece6f2,0,1.55,0);box(g,1.5,.3,1.5,0xdcd4e8,0,2.3,0);box(g,.34,.1,.02,M(0x3a2a4a),-.4,1.7,-.86);box(g,.34,.1,.02,M(0x3a2a4a),.4,1.7,-.86);box(g,.3,.3,.02,M(0x5a1a2a),0,1.3,-.86);
    const rods=new THREE.Group();rods.position.set(0,.9,0);g.add(rods);for(let i=0;i<9;i++){const a=i*.698,r=.55;const tg=new THREE.Group();tg.position.set(Math.cos(a)*r,0,Math.sin(a)*r);rods.add(tg);box(tg,.12,.9,.12,0xd8d0e6,0,-.45,0);}g.userData.rods=rods;}
  else if(kind==="cloud"){box(g,1.7,1.3,1.7,0xf6f9ff,0,1.55,0);box(g,1.5,.3,1.5,0xe2ecfa,0,2.3,0);box(g,.3,.07,.02,0x334466,-.4,1.72,-.86);box(g,.3,.07,.02,0x334466,.4,1.72,-.86);
    box(g,.24,.1,.02,0xff9ab0,-.6,1.48,-.86);box(g,.24,.1,.02,0xff9ab0,.6,1.48,-.86);box(g,.3,.06,.02,0x334466,0,1.4,-.86);box(g,.06,.06,.02,0x334466,-.18,1.44,-.86);box(g,.06,.06,.02,0x334466,.18,1.44,-.86);
    const rods=new THREE.Group();rods.position.set(0,.9,0);g.add(rods);for(let i=0;i<9;i++){const a=i*.698,r=.55;const tg=new THREE.Group();tg.position.set(Math.cos(a)*r,0,Math.sin(a)*r);rods.add(tg);box(tg,.12,.7,.12,0xcfe4ff,0,-.35,0);}g.userData.rods=rods;
    const sad=new THREE.Group();g.add(sad);box(sad,1.76,.1,.3,0x6a4020,0,2.47,0);box(sad,.3,.1,1.76,0x6a4020,0,2.47,0);box(sad,.9,.14,.9,0x8a2a2a,0,2.53,0);box(sad,1.76,.12,.12,0x6a4020,0,1.95,-.86);box(sad,.36,.24,.05,0x60c8f0,-.4,1.97,-.89);box(sad,.36,.24,.05,0x60c8f0,.4,1.97,-.89);sad.visible=false;g.userData.saddle=sad;}
  else if(kind==="starshell"){box(g,1,.5,1,0x8a5aa8,0,.25,0);box(g,.42,.42,.42,M(0xf0e070),0,.55,0);const hd=new THREE.Group();hd.position.set(0,.75,0);g.add(hd);box(hd,1.02,.5,1.02,0x9a6ab8,0,0,0);g.userData.head=hd;}
  else if(kind==="snuffler"){for(const [x,z] of [[-.4,-.55],[.4,-.55],[-.4,0],[.4,0],[-.4,.55],[.4,.55]])legs.push(limb(.22,.5,.22,0x6a3a2a,x,.5,z));box(g,1.2,.9,1.7,0xa84a32,0,.95,0);box(g,1.24,.25,1.6,0x5a8a3a,0,1.45,0);
    const hd=new THREE.Group();hd.position.set(0,1.0,-.85);g.add(hd);box(hd,.7,.6,.6,0xb85a3a,0,0,-.3);box(hd,.5,.25,.35,0x7a3a2a,0,-.2,-.7);box(hd,.08,.08,.02,M(0x111111),-.22,.12,-.61);box(hd,.08,.08,.02,M(0x111111),.22,.12,-.61);box(hd,.7,.12,.5,0x5a8a3a,0,.32,-.3);g.userData.head=hd;}
  else if(kind==="spineeye"){box(g,.8,.75,.8,0x6a9a8a,0,.45,0);box(g,.5,.4,.02,M(0xf4f0e0),0,.48,-.41);box(g,.16,.16,.02,M(0x3a1060),0,.48,-.42);box(g,.3,.3,.4,0x5a8a7a,0,.45,.55);box(g,.04,.4,.3,0xd08040,0,.5,.85);
    for(const [x,y,z] of [[.45,.45,0],[-.45,.45,0],[0,.88,0],[0,.02,0],[.42,.85,-.3],[-.42,.85,.3],[.42,.05,.3],[-.42,.05,-.3]])box(g,.12,.12,.12,0xe08a40,x,y,z);}
  else if(kind==="stillwood"){const bk=0x4a3a2c;for(const x of [-.12,.12])legs.push(limb(.14,1.1,.14,bk,x,1.1,0));box(g,.42,.9,.26,0x3e3024,0,1.55,0);box(g,.4,.46,.36,0x54402e,0,2.2,0);
    box(g,.08,.08,.02,M(0xff9a20),-.1,2.24,-.19);box(g,.08,.08,.02,M(0xff9a20),.1,2.24,-.19);for(const sd of [-1,1]){const a=limb(.1,1.1,.1,bk,sd*.28,1.95,0);a.rotation.z=sd*.12;arms.push(a);}
    box(g,.06,.4,.06,bk,-.12,2.6,0).rotation.z=.5;box(g,.06,.35,.06,bk,.14,2.55,.05).rotation.z=-.6;}
  else if(kind==="gust"){box(g,.4,.4,.4,0xbfe8f8,0,1.25,0);box(g,.07,.07,.02,M(0x2a6a9a),-.09,1.28,-.21);box(g,.07,.07,.02,M(0x2a6a9a),.09,1.28,-.21);box(g,.3,.12,.3,0x9ad4ec,0,1.0,0);box(g,.2,.12,.2,0xd8f4ff,0,.85,0);box(g,.12,.14,.12,0xbfe8f8,0,.7,0);
    const rods=new THREE.Group();g.add(rods);for(let i=0;i<3;i++){const a=i*2.094,r=box(rods,.07,.5,.07,0xe0f8ff,Math.cos(a)*.38,.95+i*.08,Math.sin(a)*.38);r.rotation.z=.3;}g.userData.rods=rods;}
  else if(kind==="shellback"){const sh=new THREE.Group();g.add(sh);for(let i=0;i<4;i++)box(sh,.5,.3,.16,i%2?0x9a5a48:0xb06a54,0,.36,-.24+i*.16);box(sh,.46,.08,.62,0xc8a088,0,.2,0);
    const hd=new THREE.Group();hd.position.set(0,.3,-.36);g.add(hd);box(hd,.16,.16,.2,0xd8a890,0,0,-.08);box(hd,.05,.14,.05,0xd8a890,-.06,.14,-.04);box(hd,.05,.14,.05,0xd8a890,.06,.14,-.04);box(hd,.03,.03,.02,0x111111,-.05,.02,-.19);box(hd,.03,.03,.02,0x111111,.05,.02,-.19);
    box(g,.06,.06,.2,0xb06a54,0,.25,.38);for(const [x,z] of [[-.16,-.18],[.16,-.18],[-.16,.18],[.16,.18]])legs.push(limb(.08,.16,.08,0xc8a088,x,.16,z));g.userData.shell=sh;g.userData.head=hd;}
  else if(kind==="gloom"){const c=0x2c3c6e;box(g,.42,.16,1.0,c,0,.25,0);box(g,.34,.16,.3,0x34477e,0,.27,-.58);box(g,.08,.05,.02,M(0x90ff60),-.09,.3,-.74);box(g,.08,.05,.02,M(0x90ff60),.09,.3,-.74);box(g,.16,.06,.45,c,0,.25,.7);
    for(const sd of [-1,1]){const w=new THREE.Group();w.position.set(sd*.2,.3,-.05);g.add(w);box(w,1.1,.04,.6,0x3a4f88,sd*.55,0,0);box(w,.5,.04,.3,0x2a3866,sd*1.2,0,.12);arms.push(w);}}
  else if(kind==="bat"){box(g,.18,.22,.16,0x4a3a2a,0,.2,0);box(g,.16,.14,.14,0x4a3a2a,0,.36,0);box(g,.04,.04,.02,0xff3030,-.04,.38,-.08);box(g,.04,.04,.02,0xff3030,.04,.38,-.08);
    for(const sd of [-1,1]){const w=new THREE.Group();w.position.set(sd*.09,.26,0);g.add(w);box(w,.36,.2,.03,0x2a2018,sd*.18,0,0);arms.push(w);}}
  else if(kind==="bee"){box(g,.26,.24,.38,0xf0c020,0,.2,0);for(const z of [-.02,.12])box(g,.27,.25,.06,0x222222,0,.2,z);box(g,.04,.04,.08,0x222222,0,.18,.22);box(g,.05,.05,.02,0x111111,-.08,.24,-.2);box(g,.05,.05,.02,0x111111,.08,.24,-.2);
    for(const sd of [-1,1]){const w=new THREE.Group();w.position.set(sd*.06,.34,0);g.add(w);box(w,.22,.02,.16,0xdde8f0,sd*.11,0,0);arms.push(w);}}
  else if(kind==="golem"){const c=0xc8c4b8;legs.push(limb(.3,1,.3,c,-.22,1,0),limb(.3,1,.3,c,.22,1,0));box(g,.95,.9,.55,c,0,1.45,0);box(g,.6,.25,.4,c,0,.95,0);box(g,.46,.5,.46,c,0,2.15,-.05);box(g,.1,.2,.1,0xa8a49a,0,2.02,-.32);
    box(g,.07,.06,.02,0xc02020,-.11,2.2,-.29);box(g,.07,.06,.02,0xc02020,.11,2.2,-.29);for(const [x,y] of [[-.3,1.6],[.2,1.3],[.35,1.75]])box(g,.16,.2,.02,0x4a8a3a,x,y,-.285);
    for(const sd of [-1,1]){const a=limb(.25,1.35,.25,c,sd*.6,1.85,0);arms.push(a);}}
  else if(kind==="snowgolem"){box(g,.6,.6,.6,0xf4f6f8,0,.3,0);box(g,.52,.52,.52,0xf4f6f8,0,.86,0);box(g,.46,.46,.46,0xe0801a,0,1.38,0);box(g,.08,.08,.02,0x2a1a0a,-.1,1.44,-.24);box(g,.08,.08,.02,0x2a1a0a,.1,1.44,-.24);box(g,.22,.05,.02,0x2a1a0a,0,1.28,-.24);
    for(const sd of [-1,1]){const a=box(g,.05,.05,.55,0x6a4a2a,sd*.4,.95,0);a.rotation.z=sd*.9;a.rotation.y=sd*1.57;}}
  else if(kind.startsWith("gloop")){const sz={gloop3:1.2,gloop2:.8,gloop1:.45}[kind];const gm=new THREE.MeshBasicMaterial({color:0x6ad86a,transparent:true,opacity:.7});gm.userData.c=new THREE.Color(0x6ad86a);mats.push(gm);
    box(g,sz*.5,sz*.5,sz*.5,0x3a8a3a,0,sz*.5,0);box(g,sz,sz,sz,gm,0,sz/2,0);box(g,sz*.16,sz*.16,.02,0x103010,-sz*.2,sz*.62,-sz/2-.01);box(g,sz*.16,sz*.16,.02,0x103010,sz*.2,sz*.62,-sz/2-.01);box(g,sz*.1,sz*.06,.02,0x103010,0,sz*.38,-sz/2-.01);}
  else if(kind==="walker"){const c=0x141418;legs.push(limb(.12,1.45,.12,c,-.1,1.45,0),limb(.12,1.45,.12,c,.1,1.45,0));box(g,.42,.75,.22,c,0,1.82,0);box(g,.46,.42,.46,c,0,2.42,0);
    box(g,.12,.05,.02,M(0xd060ff),-.11,2.42,-.24);box(g,.12,.05,.02,M(0xd060ff),.11,2.42,-.24);for(const sd of [-1,1])arms.push(limb(.1,1.5,.1,c,sd*.27,2.15,0));}
  else if(kind==="imp"){const body=0xd84a1a;box(g,.36,.42,.26,body,0,.45,0);box(g,.38,.36,.34,0xe86a2a,0,.85,0);box(g,.08,.16,.08,0x3a1a10,-.12,1.08,0).rotation.z=.4;box(g,.08,.16,.08,0x3a1a10,.12,1.08,0).rotation.z=-.4;
    box(g,.09,.07,.02,M(0xfff060),-.09,.88,-.18);box(g,.09,.07,.02,M(0xfff060),.09,.88,-.18);box(g,.14,.04,.02,0x3a1010,0,.76,-.18);box(g,.06,.3,.06,0xd84a1a,0,.15,.08);
    for(const sd of [-1,1]){const w=new THREE.Group();w.position.set(sd*.18,.6,.1);g.add(w);box(w,.5,.3,.04,0x5a2a1a,sd*.25,0,0);arms.push(w);}}
  else if(kind==="hopper"){box(g,.84,.8,.84,0x5a1a0a,0,.4,0);for(let k=0;k<3;k++)box(g,.86,.06,.86,0xff8a20,0,.18+k*.24,0);box(g,.16,.12,.02,M(0xffe040),-.18,.55,-.43);box(g,.16,.12,.02,M(0xffe040),.18,.55,-.43);}
  else if(kind==="horse"){const cols=[[0x7a4a28,0x3a2414],[0x3a2a22,0x151010],[0xe8e2d8,0xb8b0a4],[0xa86a38,0xf0e8d8],[0x5a5a5e,0x2a2a2e]],[cb,cm]=cols[Math.floor(Math.random()*cols.length)];
    for(const [x,z] of [[-.17,-.45],[.17,-.45],[-.17,.45],[.17,.45]])legs.push(limb(.16,.78,.16,cb,x,.78,z));for(const lg of legs)box(lg,.17,.12,.17,0x2a1a10,0,-.74,0);
    box(g,.46,.52,1.2,cb,0,1.02,0);const neck=box(g,.3,.62,.34,cb,0,1.38,-.62);neck.rotation.x=-.45;box(g,.32,.32,.6,cb,0,1.7,-.9);box(g,.24,.22,.12,0x2a1a10,0,1.64,-1.21);
    box(g,.08,.16,.06,cb,-.1,1.92,-.75);box(g,.08,.16,.06,cb,.1,1.92,-.75);box(g,.06,.06,.02,0x111111,-.165,1.76,-.98).rotation.y=1.57;box(g,.06,.06,.02,0x111111,.165,1.76,-.98).rotation.y=1.57;
    const mane=box(g,.08,.6,.26,cm,0,1.55,-.56);mane.rotation.x=-.45;const tail=box(g,.12,.6,.12,cm,0,1.0,.66);tail.rotation.x=.35;
    const sad=new THREE.Group();g.add(sad);box(sad,.5,.1,.5,0x5a3218,0,1.3,-.05);box(sad,.52,.06,.06,0x3a2010,0,1.38,.2);box(sad,.04,.5,.04,0x888888,-.27,1.05,-.05);box(sad,.04,.5,.04,0x888888,.27,1.05,-.05);sad.visible=false;g.userData.saddle=sad;}
  else if(kind==="puffer"){box(g,.26,.24,.3,0xe8c838,0,.17,0);box(g,.2,.08,.22,0xf8f0c8,0,.06,0);box(g,.04,.12,.1,0xe8c838,0,.17,.2);box(g,.05,.05,.02,0x111111,-.1,.22,-.15);box(g,.05,.05,.02,0x111111,.1,.22,-.15);
    const sp=new THREE.Group();g.add(sp);for(const [x,y,z] of [[-.16,.17,0],[.16,.17,0],[0,.32,0],[0,.02,0],[0,.17,-.18],[-.12,.28,-.1],[.12,.28,-.1],[-.12,.28,.1],[.12,.28,.1],[-.12,.06,.1],[.12,.06,-.1]])box(sp,.04,.04,.04,0xd0d0b0,x,y,z);sp.visible=false;g.userData.spikes=sp;}
  else if(kind==="fish"){const c=[0xe07a30,0x4a8ad0,0xd0c040,0x60b0a0][Math.floor(Math.random()*4)];box(g,.16,.26,.45,c,0,.17,0);box(g,.04,.24,.16,c,0,.17,.3);box(g,.04,.1,.12,c,0,.33,0);box(g,.05,.05,.02,0x111111,-.08,.2,-.16).position.x=-.081;box(g,.05,.05,.02,0x111111,.08,.2,-.16).position.x=.081;}
  else if(kind==="fizzler"){const body=0x3f9a7f,dark=0x2a6e5a;for(const [x,z] of [[-.14,-.12],[.14,-.12],[-.14,.12],[.14,.12]])legs.push(limb(.18,.36,.18,dark,x,.36,z));
    box(g,.46,.82,.34,body,0,.77,0);box(g,.56,.56,.52,body,0,1.46,0);
    for(const [x,y,z] of [[-.12,.95,-.18],[.1,.62,-.18],[.14,1.05,.18],[-.1,.6,.18],[.24,.8,0],[-.24,1.0,0]])box(g,z?.12:.02,.12,z?.02:.12,0x8a4ab0,x,y,z);
    box(g,.14,.16,.02,M(0xfff060),-.13,1.55,-.27);box(g,.14,.16,.02,M(0xfff060),.13,1.55,-.27);box(g,.05,.05,.02,M(0x111111),-.11,1.53,-.28);box(g,.05,.05,.02,M(0x111111),.15,1.53,-.28);
    for(let k=0;k<4;k++)box(g,.06,.05,.02,0x1a1a1a,-.1+k*.07,1.32+(k%2)*.04,-.27);box(g,.06,.14,.06,0x8a4ab0,0,1.8,0);}
  else{const bogk=kind==="bog",sk=kind==="archer"||bogk,skin=bogk?0x9ab07a:sk?0xd8d8cc:0x6a8a5a,shirt=bogk?0x5a7a3a:sk?0xb8b8aa:0x7a5a3a,pants=bogk?0x6a8a4a:sk?0xc8c8bc:0x3a3a4a,lw=sk?.14:.24;
    legs.push(limb(lw,.78,lw,pants,-.13,.78,0),limb(lw,.78,lw,pants,.13,.78,0));box(g,.52,.74,.28,shirt,0,1.15,0);if(sk)for(let k=0;k<3;k++)box(g,.4,.04,.3,0x8a8a80,0,1.0+k*.15,0);
    box(g,.5,.5,.5,skin,0,1.77,0);box(g,.1,.08,.02,M(sk?0x111111:0x202020),-.12,1.8,-.26);box(g,.1,.08,.02,M(sk?0x111111:0x202020),.12,1.8,-.26);if(!sk)box(g,.18,.05,.02,0x3a4a30,0,1.64,-.26);
    for(const s of [-1,1]){const a=limb(lw,.72,lw,sk?skin:shirt,s*.34,1.48,0);a.rotation.x=sk?-.3:-1.45;arms.push(a);}
    if(sk){const bow=box(arms[0],.05,.8,.05,0x6a4422,0,-.7,-.12);bow.rotation.x=1.2;}}
  if(!forestCoats[kind]&&!["owl","chicken","parrot"].includes(kind))wildMarkings(kind,g,box,legs,arms);
  finishMob(kind,g,mats,legs,arms);
  g.userData={face:g.userData.face,ears:g.userData.ears,tail:g.userData.tail,legs,arms,mats,blink:g.userData.blink,wool:g.userData.wool,collar:g.userData.collar,saddle:g.userData.saddle,segs:g.userData.segs||null,wings:g.userData.wings||null,rods:g.userData.rods,shell:g.userData.shell,head:g.userData.head,spikes:g.userData.spikes};if(g.userData.segs)g.userData.segs.forEach(sg=>sg.position.copy(g.position));scene.add(g);return g;}
function mobHit(x,y,z,hw,h){return aabbHit(x-hw,y,z-hw,x+hw,y+h-.01,z+hw);}
function topAt(x,z){for(let y=Math.min(CH-2,heightAt(x,z)+24);y>0;y--){const b=get(x,y,z);if(b&&!BL[b].plant)return {y,b};}return null;}
function nearLight(x,y,z,r){const cx=Math.floor(x/CS),cz=Math.floor(z/CS);for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const c=CHUNKS.get(ck(a,b));if(!c||!c.lights)continue;for(const L of c.lights)if(Math.abs(L[0]-x)<r&&Math.abs(L[1]-y)<r&&Math.abs(L[2]-z)<r)return true;}return false;}
function nearVillage(x,z,r){const rx=Math.floor(x/REG),rz=Math.floor(z/REG);for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const v=villageIn(a,b);if(v&&Math.hypot(v.cx-x,v.cz-z)<r)return true;}return false;}
const isNight=()=>dayLight()<.35||(RAIN.storm&&RAIN.k>.8&&!DIM);
function dayLight(){return Math.max(0,Math.min(1,Math.sin(clock*Math.PI*2)*3+.5));}
function addMob(kind,x,y,z){const K=KINDS[kind],g=mobMesh(kind);g.position.set(x,y,z);if(g.userData.segs)g.userData.segs.forEach((sg,i)=>sg.position.set(x,y,z+1.2*(i+1)));const m={kind,K,g,hp:K.hp,vx:0,vy:0,vz:0,ground:false,yaw:Math.random()*6.28,t:0,walk:0,hurtT:0,flee:0,cool:1+Math.random(),wx:0,wz:0,sayT:5+Math.random()*20,burnT:0};MOBS.push(m);return m;}
function removeMob(m){scene.remove(m.g);if(m.g.userData.segs){m.g.userData.segs.forEach(sg=>{scene.remove(sg);sg.traverse(o=>{if(o.isMesh)o.geometry.dispose();});});beamsL().visible=false;const bb=$("#boss");if(bb)bb.classList.add("hidden");}m.g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const mat of m.g.userData.mats)mat.dispose();const i=MOBS.indexOf(m);if(i>=0)MOBS.splice(i,1);}
let spawnT=0;
const LANDANIMALS={plains:["cow","pig","sheep","chicken","rabbit","sheep","cow","horse","horse","cat","bee","hedgehog"],forest:["pig","chicken","wolf","fox","rabbit","cow","sheep","bee","hedgehog"],snow:["rabbit","fox","wolf","goat","goat","polarbear","llama"],desert:["rabbit","camel","camel"],badlands:["rabbit","goat","shellback","shellback"],
  savanna:["cow","sheep","chicken","rabbit","cow","horse","horse","shellback","llama","llama"],jungle:["chicken","pig","fox","chicken","parrot","parrot","panda","panda"],swamp:["pig","chicken","rabbit","frog","frog","frog"],cherry:["rabbit","sheep","pig","sheep","cat","bee","bee","hedgehog"]};
const GRAZE=()=>[ID.GRASS,ID.DRYGRASS,ID.SNOW,ID.MUD,ID.MOSS];
function spawnTick(){if(!netSpawnHere())return;if(DIM===1){underSpawn();return;}if(DIM===2){skySpawn();return;}const animals=MOBS.filter(m=>m.K.animal&&!m.tamed).length,mons=MOBS.length-animals,night=isNight(),under=P.y<heightAt(Math.floor(P.x),Math.floor(P.z))-6;
  if(animals<14&&Math.random()<.6&&netSpawnHere()){const a=Math.random()*6.283,r=24+Math.random()*26,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);
    if(t&&t.b===ID.WATER&&get(x,t.y-1,z)===ID.WATER&&get(x,t.y-2,z)===ID.WATER){const deep=get(x,t.y-4,z)===ID.WATER,r=Math.random(),kind=deep&&r<.25?(Math.random()<.3?"glowsquid":"squid"):deep&&r<.4?"dolphin":(biome(x,z)!=="snow"&&Math.random()<.15?"puffer":"fish");
      for(let i=0;i<(kind==="fish"?2+Math.floor(Math.random()*3):kind==="dolphin"?2:1);i++)addMob(kind,x+.5+i*.4,t.y-(/squid/.test(kind)?2.6:1.6),z+.5);}
    else if(t&&t.b===ID.SAND&&t.y<=SEA+2&&biome(x,z)!=="desert"&&Math.random()<.4){for(let i=0;i<1+Math.floor(Math.random()*2);i++)addMob("turtle",x+.5+i,t.y+1,z+.5);}
    else if(t&&!solid(get(x,t.y+1,z))&&!solid(get(x,t.y+2,z))){const bio=biome(x,z),L=LANDANIMALS[bio]||LANDANIMALS.plains,kind=L[Math.floor(Math.random()*L.length)],n=1+Math.floor(Math.random()*3);
      const ground=t.b===ID.GRASS||GRAZE().includes(t.b)||(kind==="rabbit"&&(t.b===ID.SAND||t.b===ID.REDSAND))||(kind==="goat"&&(t.b===ID.STONE||t.b===ID.REDSAND))||(kind==="camel"&&t.b===ID.SAND)||(kind==="shellback"&&(t.b===ID.REDSAND||t.b===ID.SAND||t.b===ID.TERRACOTTA));if(!ground){}else
      for(let i=0;i<n;i++){const xx=x+(i%2),zz=z+(i>>1);if(!mobHit(xx+.5,t.y+1,zz+.5,KINDS[kind].hw,KINDS[kind].h))addMob(kind,xx+.5,t.y+1,zz+.5);}}}
  if(under&&Math.random()<.15&&MOBS.filter(m=>m.kind==="newt"&&!m.tamed).length<4){const x=Math.floor(P.x+(Math.random()-.5)*28),z=Math.floor(P.z+(Math.random()-.5)*28);for(let y=Math.floor(P.y)+6;y>Math.floor(P.y)-10;y--)if(get(x,y,z)===ID.WATER&&y<heightAt(x,z)-6&&y<SEA-2){addMob("newt",x+.5,y+.1,z+.5);break;}}
  if(under&&Math.random()<.25&&MOBS.filter(m=>m.kind==="bat").length<3){const x=Math.floor(P.x+(Math.random()-.5)*20),z=Math.floor(P.z+(Math.random()-.5)*20),y=Math.floor(P.y)+2;if(!get(x,y,z)&&!get(x,y+1,z)&&y<heightAt(x,z)-4)addMob("bat",x+.5,y,z+.5);}
  banditSpawn();gloomSpawn();if(!MONSTERS||!survival())return;if(mons>=(under?4:6)||!(night||under)||Math.random()>.35)return;
  for(let k=0;k<6;k++){const a=Math.random()*6.283,r=(under?12:18)+Math.random()*(under?12:22);let x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),y;
    if(under){y=Math.floor(P.y)+Math.floor(Math.random()*9)-4;if(!solid(get(x,y-1,z))||solid(get(x,y,z))||solid(get(x,y+1,z)))continue;if(y>heightAt(x,z)-4)continue;}
    else{const t=topAt(x,z);if(t&&t.b===ID.WATER&&get(x,t.y-2,z)===ID.WATER&&Math.random()<.5){const s2=addMob("soggy",x+.5,t.y-1.6,z+.5);if(Math.random()<.2){s2.trident=true;const tr=new THREE.Mesh(new THREE.BoxGeometry(.06,1.1,.06),tridM);tr.position.set(0,-.6,-.1);s2.g.userData.arms[1].add(tr);}break;}
      if(!t||BL[t.b].water||t.b===ID.LEAVES||BL[t.b].leaf)continue;y=t.y+1;if(solid(get(x,y,z))||solid(get(x,y+1,z)))continue;if(nearVillage(x,z,30))continue;}
    if(nearLight(x,y,z,9))continue;let kind=MOD("fizzswarm")&&Math.random()<.6?"fizzler":["shambler","shambler","archer","spider","fizzler"][Math.floor(Math.random()*5)];
    if(!under&&biome(x,z)==="swamp"&&Math.random()<.5)kind="gloop3";else if(under&&y<26&&Math.random()<.2)kind="gloop"+(1+Math.floor(Math.random()*3));else if(!under&&(biome(x,z)==="forest"||biome(x,z)==="cherry")&&Math.random()<.25)kind="stillwood";else if(!under&&Math.random()<.1)kind="walker";else if(!under&&Math.random()<(biome(x,z)==="swamp"?.3:.08))kind="witch";if(!under&&kind==="shambler"&&biome(x,z)==="desert")kind="dune";if(!under&&kind==="archer"&&biome(x,z)==="swamp")kind="bog";if(mobHit(x+.5,y,z+.5,KINDS[kind].hw,KINDS[kind].h))continue;const nm=addMob(kind,x+.5,y,z+.5);if(kind==="fizzler"&&RAIN.storm&&Math.random()<.3)fizzCharge(nm,true);break;}}
// bandits keep watch around their towers, day and night (up to 4 at a time)
function banditSpawn(){if(!MONSTERS||!survival()||DIM||Math.random()>.2)return;const rx=Math.floor(P.x/176),rz=Math.floor(P.z/176);
  for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const t=towerIn(a,b);if(!t||Math.hypot(t.cx-P.x,t.cz-P.z)>64)continue;
    if(MOBS.filter(m=>m.K.bandit&&Math.hypot(m.g.position.x-t.cx,m.g.position.z-t.cz)<40).length>=4)continue;
    for(let k=0;k<6;k++){const an=Math.random()*6.283,r=5+Math.random()*12,x=Math.floor(t.cx+Math.cos(an)*r),z=Math.floor(t.cz+Math.sin(an)*r),tp=topAt(x,z);if(!tp||BL[tp.b].water||BL[tp.b].leaf)continue;
      if(Math.hypot(x-P.x,z-P.z)<8||mobHit(x+.5,tp.y+1,z+.5,.3,1.95))continue;{const tk=a+","+b,cap=!CAPS[tk]&&!MOBS.some(m=>m.kind==="captain")&&Math.random()<.35,nm=addMob(cap?"captain":"bandit",x+.5,tp.y+1,z+.5);if(cap)nm.tower=tk;}break;}}}
function mobMove(m,dt,wx,wz){const K=m.K,p=m.g.position;if(m.pushT>0){m.pushT-=dt;wx=m.pushV[0];wz=m.pushV[1];}else if(m.iceT>0){m.iceT-=dt;wx*=.15;wz*=.15;if(Math.random()<dt*6)burstColor(p.x,p.y+K.h*.7,p.z,0xd0f4ff,1);}if(MOD("zoomies")){wx*=2;wz*=2;}const inB=BL[get(Math.floor(p.x),Math.floor(p.y+.4),Math.floor(p.z))],inW=inB.water;
  if(inB.lava&&!K.fireproof){m.lavaT=(m.lavaT||0)-dt;if(m.lavaT<=0){m.lavaT=.5;burstColor(p.x,p.y+.5,p.z,0xff7a10,4);hitMob(m,4,0,0,true);if(!MOBS.includes(m))return;}}
  m.vx+=(wx-m.vx)*Math.min(1,dt*(m.ground?8:2));m.vz+=(wz-m.vz)*Math.min(1,dt*(m.ground?8:2));if(K.swimmer&&inW){const near=Math.hypot(P.x-p.x,P.z-p.z)<18&&survival();m.vy+=((near?(P.y-p.y)*1.5:-.6)-m.vy)*Math.min(1,dt*3);}else if(K.swim&&inW||K.fly)m.vy+=((m.wy||0)-m.vy)*Math.min(1,dt*3);else{m.vy-=(MOD("floaty")?7:24)*dt;if(inW)m.vy=Math.min(m.vy+40*dt,2);}m.vy=Math.max(m.vy,-40);
  let blocked=false;const mv=(ax,d)=>{if(!d)return;const n=Math.ceil(Math.abs(d)/.4),s=d/n;for(let i=0;i<n;i++){const o={x:p.x,y:p.y,z:p.z};o[ax]+=s;if(mobHit(o.x,o.y,o.z,K.hw,K.h)){if(ax==="y"){if(s<0)m.ground=true;m.vy=0;}else{blocked=true;m[ax==="x"?"vx":"vz"]=0;}return;}p[ax]=o[ax];}};
  m.ground=false;mv("x",m.vx*dt);mv("z",m.vz*dt);mv("y",m.vy*dt);if(blocked&&m.ground&&(wx||wz))m.vy=K.jumper?9.5:7.2;if(K.hop&&m.ground&&Math.hypot(wx,wz)>.3)m.vy=5;
  if(Math.hypot(wx,wz)>.1){const want=Math.atan2(-wx,-wz);let d=want-m.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));m.yaw+=d*Math.min(1,dt*8);m.walk+=dt*Math.hypot(m.vx,m.vz)*3;}
  m.g.rotation.y=m.yaw;if(p.y<-10)removeMob(m);}
function canSee(a,b){const d=b.clone().sub(a),n=Math.ceil(d.length()*2);for(let i=1;i<n;i++){const q=a.clone().addScaledVector(d,i/n);if(opaque(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z))))return false;}return true;}
// wolves: wild ones wander and bite back if you hit them; tame ones (a red collar) follow you, fight monsters near you, and sit when you right-click them
function wolfBrain(m,dt,dx,dz,dist){const p=m.g.position;m.g.rotation.x=m.sit?-.25:0;if(m.sit)return [0,0];
  if(m.angry>0&&!m.tamed){m.angry-=dt;if(dist>24||ME.dead||!survival()){m.angry=0;return null;}const l=dist||1;if(dist<1.1&&m.cool<=0){m.cool=1;hurtMe(m.K.atk,dx,dz,"A wolf got you. (Hit it and it bites back!)");}return [dx/l*3.4,dz/l*3.4];}
  if(!m.tamed)return null;
  let foe=null,fd=12;for(const o of MOBS)if(!o.K.animal){const d=o.g.position.distanceTo(p);if(d<fd&&Math.hypot(o.g.position.x-P.x,o.g.position.z-P.z)<16){fd=d;foe=o;}}
  if(m.K.fly)m.wy=(P.y+1.8-p.y)*2;
  if(foe&&m.K.wolf){const q=foe.g.position,ex=q.x-p.x,ez=q.z-p.z,l=Math.hypot(ex,ez)||1;if(l<foe.K.hw+.9&&m.cool<=0){m.cool=.8;hitMob(foe,4,ex,ez);m.K.say();if(MOBS.includes(foe)&&foe.K.atk&&!foe.K.ranged&&Math.random()<.4)hitMob(m,foe.K.atk,-ex,-ez,true);}return [ex/l*4,ez/l*4];}
  if(dist>3.5){const l=dist||1,s=dist>8?4.6:3;return [dx/l*s,dz/l*s];}return [0,0];}
// neutral creatures leave you alone until you hit them (or, for a Shadow walker, stare at it); golems guard against monsters
function tpNear(m,cx,cy,cz,r0,r1){const p=m.g.position;burstColor(p.x,p.y+1,p.z,0xa040ff,12);for(let k=0;k<20;k++){const a=Math.random()*6.283,r=r0+Math.random()*(r1-r0),x=Math.floor(cx+Math.cos(a)*r),z=Math.floor(cz+Math.sin(a)*r);
    for(let y=Math.floor(cy)+4;y>Math.floor(cy)-6;y--)if(solid(get(x,y-1,z))&&!get(x,y,z)&&!get(x,y+1,z)&&!get(x,y+2,z)){p.set(x+.5,y,z+.5);m.vx=m.vz=m.vy=0;burstColor(x+.5,y+1,z+.5,0xa040ff,12);pop(1200,.4,.2);return true;}}return false;}
function neutralBrain(m,dt,dx,dz,dist){const K=m.K,p=m.g.position;
  if(K.golem||K.snowg){if(K.snowg&&(DIM||["desert","badlands","savanna","jungle"].includes(biome(Math.floor(p.x),Math.floor(p.z))))){m.meltT=(m.meltT||0)+dt;if(m.meltT>1.5){m.meltT=0;burstColor(p.x,p.y+1,p.z,0xffffff,4);hitMob(m,1,0,0,true);if(!MOBS.includes(m))return [0,0];}}
    if(!(m.angry>0)){let foe=null,fd=K.golem?14:12;for(const o of MOBS)if(!o.K.animal&&!o.K.neutral){const d=o.g.position.distanceTo(p);if(d<fd){fd=d;foe=o;}}
      if(foe){const q=foe.g.position,ex=q.x-p.x,ez=q.z-p.z,l=Math.hypot(ex,ez)||1;m.yaw=Math.atan2(-ex,-ez);
        if(K.snowg){if(m.cool<=0){m.cool=1.1;throwIt("snow",new THREE.Vector3(p.x,p.y+1.5,p.z),q.clone().add(new THREE.Vector3(0,foe.K.h/2,0)),null,m);}return l>7?[ex/l*1.2,ez/l*1.2]:[0,0];}
        if(l<foe.K.hw+1.5&&m.cool<=0){m.cool=1;hitMob(foe,8,ex,ez);if(MOBS.includes(foe))foe.vy=9;m.swing=1;pop(200,.2,.4);}return [ex/l*2.2,ez/l*2.2];}
      if(m.home&&Math.hypot(p.x-m.home.cx,p.z-m.home.cz)>18){const ex=m.home.cx-p.x,ez=m.home.cz-p.z,l=Math.hypot(ex,ez);return [ex/l*1,ez/l*1];}return null;}}
  if(K.walker&&!(m.angry>0)){if(!ME.dead&&survival()&&dist<24&&!(ARM[0]&&ARM[0].id===ID.CARVEDPUMPKIN)){const o=new THREE.Vector3(P.x,P.y+EYE,P.z),h=new THREE.Vector3(p.x,p.y+2.4,p.z),v=h.clone().sub(o),l=v.length();
      const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));if(v.dot(d)/l>Math.cos(.35/l+.03)&&canSee(o,h)){m.stare=(m.stare||0)+dt;if(m.stare>.6){m.angry=30;m.stare=0;K.say();toast("Don't stare at a Shadow walker!",1800);}}else m.stare=0;}
    if(RAIN.on&&!DIM&&Math.random()<dt*.3)tpNear(m,p.x,p.y,p.z,8,16);return null;}
  if(m.angry>0){m.angry-=dt;if(dist>32||ME.dead||!survival()){m.angry=0;return null;}
    if(K.walker){m.tpT=(m.tpT||3)-dt;if(m.tpT<=0&&dist>4){m.tpT=3+Math.random()*3;tpNear(m,P.x,P.y,P.z,2,4);}}
    if(K.fly)m.wy=(P.y+1.2-p.y)*2.5;
    const l=dist||1;if(dist<K.hw+1&&Math.abs(P.y+.6-p.y)<2.4&&m.cool<=0){m.cool=1.1;hurtMe(K.atk,dx,dz,`${/^[aeiou]/i.test(K.name)?"An":"A"} ${K.name.toLowerCase()} got you.`);m.swing=1;if(K.elem)elemHit(K.elem);if(K.golem)P.vy=9;if(K.bee){hitMob(m,99,0,0,true);return [0,0];}}
    return [dx/l*K.chase,dz/l*K.chase];}
  return null;}
// lava striders wade about the lava seas and turn back at the shore
function striderBrain(m,dt){if(m.tamed)return [0,0];const p=m.g.position;if(m.t<=0||m.fx===undefined){m.t=2+Math.random()*4;const a=Math.random()*6.283,go=Math.random()<.7;m.fx=go?Math.cos(a)*1.2:0;m.fz=go?Math.sin(a)*1.2:0;}
  const ax=Math.floor(p.x+m.fx*.8),az=Math.floor(p.z+m.fz*.8),here=BL[get(Math.floor(p.x),Math.floor(p.y+.4),Math.floor(p.z))].lava;if(here&&!BL[get(ax,Math.floor(p.y+.4),az)].lava){m.fx=-m.fx;m.fz=-m.fz;}return [m.fx,m.fz];}
// the Listener (deep dark): it cannot see. It goes where it last heard you — walking, running, digging. Creep (hold C) and it loses you; after 45 quiet seconds it sinks away.
function listenerBrain(m,dt,dx,dz,dist){const p=m.g.position;m.calm=(m.calm||0)+dt;m.beat=(m.beat||0)-dt;if(m.beat<=0&&dist<28){m.beat=m.calm<3?.6:1.2;tone(55,45,.18,"sine",.2);}
  const loud=(Math.hypot(P.vx,P.vz)>2&&!keys.KeyC&&!P.fly)||mouseL;
  if(!ME.dead&&survival()&&(dist<2.5||(dist<20&&loud))){m.tx=P.x;m.tz=P.z;m.calm=0;}
  if(m.calm>45){burstColor(p.x,p.y+1.5,p.z,0x103038,30);removeMob(m);toast("The Listener sinks back into the ground…",2000);return [0,0];}
  m.swing=Math.max(0,(m.swing||0)-dt*2.5);
  if(dist<1.8&&Math.abs(P.y-p.y)<2.5&&m.cool<=0&&!ME.dead&&survival()){m.cool=1.6;m.swing=1;hurtMe(m.K.atk,dx,dz,"The Listener heard you. (In the deep dark, hold C to creep quietly!)");}
  if(m.tx===undefined)return [0,0];const ex=m.tx-p.x,ez=m.tz-p.z,l=Math.hypot(ex,ez);if(l<.8){m.tx=undefined;return [0,0];}const s=m.calm<2?2.7:1.4;return [ex/l*s,ez/l*s];}
function batBrain(m,dt){const p=m.g.position;if(m.t<=0){m.t=.4+Math.random()*.7;const a=Math.random()*6.283;m.fx=Math.cos(a)*2.5;m.fz=Math.sin(a)*2.5;m.wy=(Math.random()-.5)*3;}
  if(solid(get(Math.floor(p.x),Math.floor(p.y+1),Math.floor(p.z))))m.wy=-1.5;if(solid(get(Math.floor(p.x),Math.floor(p.y-.5),Math.floor(p.z))))m.wy=1.5;
  const f=Math.sin(performance.now()/45)*.9;m.g.userData.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*f);return [m.fx,m.fz];}
function dolphinBrain(m,dt,dx,dz,dist){const p=m.g.position;if((P.inWater||P.ride&&P.ride.b)&&dist<16&&dist>2.5){const l=dist||1;m.wy=(P.y+.2-p.y)*1.5;return [dx/l*3.5,dz/l*3.5];}return fishBrain(m,dt);}
// thrown things: snowballs knock creatures back (and sting Gloops and fire creatures); a Shadow pearl takes you where it lands
const THROWN=[];
function throwIt(kind,from,to,dir,by){const v=dir?dir.clone().multiplyScalar(17):to.clone().sub(from).normalize().multiplyScalar(14);if(to&&!/wind|lift/.test(kind))v.y+=from.distanceTo(to)*.3;if(kind==="lift")v.multiplyScalar(.45);
  const m=new THREE.Mesh(kind==="strid"?new THREE.BoxGeometry(.06,.06,1):new THREE.BoxGeometry(.16,kind==="hex"?.24:.16,.16),new THREE.MeshBasicMaterial({color:kind==="snow"?0xf4f8ff:/wind/.test(kind)?0xc8f0ff:kind==="lift"?0xf0e0ff:kind==="hex"?0x8a3ac0:kind==="strid"?0x6ad0d0:0x1a6a5a}));m.position.copy(from);scene.add(m);THROWN.push({kind,m,v,t:6,by});pop(1600,.1,.15);}
function stepThrown(dt){for(let i=THROWN.length-1;i>=0;i--){const T2=THROWN[i],p=T2.m.position;T2.t-=dt;if(T2.kind==="lift"){const q=new THREE.Vector3(P.x-p.x,P.y+1-p.y,P.z-p.z).normalize().multiplyScalar(6);T2.v.lerp(q,Math.min(1,dt*1.5));}else if(!/wind/.test(T2.kind))T2.v.y-=14*dt;p.addScaledVector(T2.v,dt);let hit=null,end=T2.t<=0;
    if(T2.kind==="hex"||T2.kind==="strid"||T2.kind==="gwind"||T2.kind==="lift"){if(Math.abs(p.x-P.x)<.55&&Math.abs(p.z-P.z)<.55&&p.y>P.y-.2&&p.y<P.y+PH){end=true;if(!blockedBy(T2.v.x,T2.v.z)){if(T2.kind==="hex")hexMe();else if(T2.kind==="lift"){hurtMe(2,T2.v.x,T2.v.z,"A Starshell's bolt got you.");ME.fx=ME.fx||{};ME.fx.levit=5;fxHud();}else if(T2.kind==="gwind")hurtMe(1,T2.v.x,T2.v.z,"A Gust's wind charge knocked you about.");else hurtMe(5,T2.v.x,T2.v.z,"A Soggy shambler's trident got you.");}}}
    else for(const o of MOBS)if(o!==T2.by&&!o.K.golem&&!o.K.snowg&&!(P.ride&&P.ride.m===o)){const q=o.g.position;if(Math.abs(p.x-q.x)<o.K.hw+.15&&Math.abs(p.z-q.z)<o.K.hw+.15&&p.y>q.y&&p.y<q.y+o.K.h){hit=o;break;}}
    if(hit){end=true;if(T2.kind==="snow")hitMob(hit,(hit.K.gloop||hit.K.imp||hit.kind==="hopper")?3:0,T2.v.x,T2.v.z);}
    if(solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))))end=true;
    if(end){if(/wind/.test(T2.kind))windBurst(p.x-T2.v.x*.02,p.y-T2.v.y*.02,p.z-T2.v.z*.02,T2.by,T2.kind==="wind");burstColor(p.x,p.y,p.z,T2.kind==="snow"?0xffffff:T2.kind==="hex"?0x8a3ac0:0xa040ff,8);if(T2.kind==="hex")pop(3500,.2,.2);if(T2.kind==="pearl"&&!ME.dead){let x=p.x,y=p.y,z=p.z;const b=T2.v.clone().normalize();for(let k=0;k<20&&boxHit(x,y,z);k++){x-=b.x*.2;y+=.2;z-=b.z*.2;}
        if(P.ride)dismount();P.x=x;P.y=y;P.z=z;P.vx=P.vy=P.vz=0;ME.peak=null;tpSafe();ME.iframe=0;hurtMe(2,undefined,undefined,"A Shadow pearl landing hurt a bit.");pop(1200,.4,.3);}
      scene.remove(T2.m);THROWN.splice(i,1);}}}
function throwHeld(kind){const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch)+.08,-Math.cos(P.yaw)*Math.cos(P.pitch));throwIt(kind,new THREE.Vector3(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.5),null,d,null);takeHeld(1);swing=1;}
// golems: a pumpkin on top of two snow blocks makes a snow golem; on a T of four iron blocks, an iron golem
function buildGolem(x,y,z){if(get(x,y-1,z)===ID.SNOW&&get(x,y-2,z)===ID.SNOW){[0,1,2].forEach(k=>set(x,y-k,z,0));const m=addMob("snowgolem",x+.5,y-2,z+.5);m.tamed=true;burstColor(x+.5,y-1,z+.5,0xffffff,20);toast("You built a snow golem! ⛄ It throws snowballs at monsters.",2600);return;}
  const IB=ID.IRONBLOCK;if(get(x,y-1,z)===IB&&get(x,y-2,z)===IB)for(const [ax,az] of [[1,0],[0,1]])if(get(x+ax,y-1,z+az)===IB&&get(x-ax,y-1,z-az)===IB){[[0,0,0],[0,-1,0],[0,-2,0],[ax,-1,az],[-ax,-1,-az]].forEach(([a,b,c])=>set(x+a,y+b,z+c,0));
      const m=addMob("golem",x+.5,y-2,z+.5);m.tamed=true;burstColor(x+.5,y-1,z+.5,0xcccccc,24);toast("You built an iron golem! It guards you from monsters.",2600);return;}}
// fish swim about and stay in the water
function fishBrain(m,dt){const p=m.g.position;if(m.t>0&&m.fx!==undefined){const ax=Math.floor(p.x+m.fx*.5),az=Math.floor(p.z+m.fz*.5);if(!BL[get(ax,Math.floor(p.y+.2),az)].water){m.fx=-m.fx;m.fz=-m.fz;}return [m.fx,m.fz];}
  m.t=1.5+Math.random()*3;const a=Math.random()*6.283;m.fx=Math.cos(a)*m.K.speed;m.fz=Math.sin(a)*m.K.speed;m.wy=(Math.random()-.5)*1.2;if(!BL[get(Math.floor(p.x),Math.floor(p.y+.8),Math.floor(p.z))].water&&m.wy>0)m.wy=-.6;return [m.fx,m.fz];}
function stepMobs(dt,active){spawnT-=dt;if(spawnT<=0&&active){spawnT=1;spawnTick();}
  const L=DIM?(DIM===2?.9:.8):.1+.9*dayLight()**2,day=!DIM&&dayLight()>.6;const me=new THREE.Vector3(P.x,P.y+1.4,P.z);
  for(let i=MOBS.length-1;i>=0;i--){const m=MOBS[i],K=m.K,p=m.g.position,dx=P.x-p.x,dz=P.z-p.z,dist=Math.hypot(dx,dz);
    if(m.tamed){if((K.wolf||K.pet)&&!m.sit&&(dist>24||Math.abs(P.y-p.y)>12)&&!ME.dead){p.set(P.x+Math.cos(i)*1.5,P.y+.1,P.z+Math.sin(i)*1.5);m.vx=m.vz=m.vy=0;}}
    else if(!(m.keep||m.name)&&dist>(K.animal?110:K.boss?500:70)||(!K.animal&&(!MONSTERS||!survival()))){removeMob(m);continue;}
    const {blink,face,ears,tail}=m.g.userData;
    if(face){
      const t=performance.now()*.001+m.g.id*.895;
      face.rotation.z=.065*Math.sin(t*1.63);face.rotation.y=.125*Math.sin(t*1.18);
      face.rotation.x=.04*Math.sin(t*2.2)+.04*Math.sin(m.walk*2);
      if(tail)tail.rotation.y=Math.sin(t*(m.tamed?5:2.7))*.36;
      if(ears)ears.forEach((ear,i)=>ear.rotation.z=ear.userData.rest+.17*Math.pow(Math.max(0,Math.sin(t*2.1+i*.57)),16));
    }
    if(blink)blink.scale.y=(performance.now()*.001+m.g.id*.379)%4.85<.11?.09:1;
    const fz=m.fuse>0&&Math.sin(m.fuse*(m.fuse>1?28:14))>0;m.g.userData.mats.forEach(mt=>{mt.color.copy(mt.userData.c).multiplyScalar(L);if(m.hurtT>0)mt.color.lerp(new THREE.Color(1,.15,.1),.6);if(fz)mt.color.lerp(new THREE.Color(1,1,1),.75);if(m.charged&&Math.sin(performance.now()/80+m.g.id)>.2)mt.color.lerp(FIZZBLUE,.55);});if(m.charged&&Math.random()<dt*6)burstColor(m.g.position.x+(Math.random()-.5)*.7,m.g.position.y+.4+Math.random()*1.3,m.g.position.z+(Math.random()-.5)*.7,0x9fe0ff,1);
    if(K.fuse)m.g.scale.setScalar(1+(m.fuse||0)*.1);m.hurtT=Math.max(0,m.hurtT-dt);
    if(!active){continue;}
    if(K.boss){bossStep(m,dt,dist);continue;}
    if(P.ride&&P.ride.m===m){const legs=m.g.userData.legs,s=Math.sin(m.walk)*.7;legs.forEach((lg,j)=>lg.rotation.x=(j===0||j===3)?s:-s);continue;}
    let wx=0,wz=0;m.cool-=dt;m.t-=dt;m.sayT-=dt;if(m.sayT<=0){m.sayT=8+Math.random()*20;if(dist<16)K.say();}
    const hunt=!K.boss&&!K.animal&&!K.neutral&&!ME.dead&&!(ME.fx&&ME.fx.invis>0&&dist>2.5)&&survival()&&dist<(m.kind==="spider"?16:22)&&Math.abs(P.y-p.y)<8&&(dist<6||!day||m.kind!=="spider");
    if(m.baby>0){m.baby-=dt;if(m.baby<=0){m.g.scale.setScalar(1);m.hp=K.hp;}}
    const sp=friendChase(m,dt,dist)||loveStep(m,dt)||leashStep(m)||hornStep(m,dt)||frogHunt(m,dt)||raidStep(m,dist)||(K.dinoB?dinoBrain(m,dt,dx,dz,dist):K.demon?demonBrain(m,dt,dx,dz,dist):K.cloud?cloudBrain(m,dt,dx,dz,dist):K.wailer?wailBrain(m,dt,dx,dz,dist):K.gore?goreBrain(m,dt,dx,dz,dist):K.starshell?starshellBrain(m,dt,dx,dz,dist):K.snuffler?snuffBrain(m,dt,dx,dz,dist):K.spine?spineBrain(m,dt,dx,dz,dist):K.still?stillBrain(m,dt,dx,dz,dist):K.gust?gustBrain(m,dt,dx,dz,dist):K.shellback?shellBrain(m,dt,dx,dz,dist):K.gloom?gloomBrain(m,dt,dx,dz,dist):K.listener?listenerBrain(m,dt,dx,dz,dist):K.strider?striderBrain(m,dt):K.imp?impBrain(m,dt,dx,dz,dist):(K.wolf||K.pet)?wolfBrain(m,dt,dx,dz,dist):K.witch?witchBrain(m,dt,dx,dz,dist):K.neutral?neutralBrain(m,dt,dx,dz,dist):K.bat?batBrain(m,dt):m.kind==="dolphin"?dolphinBrain(m,dt,dx,dz,dist):K.swim?fishBrain(m,dt):null);
    if(!MOBS.includes(m))continue;
    if(m.kind==="soggy"&&m.trident&&!ME.dead&&survival()&&dist>4&&dist<14&&m.cool<=0){const from=new THREE.Vector3(p.x,p.y+1.6,p.z),me=new THREE.Vector3(P.x,P.y+1.2,P.z);if(canSee(from,me)){m.cool=3.5;throwIt("strid",from,me,null,m);}}
    if(K.fly&&!K.imp&&!K.bat&&!K.gloom&&!K.gust&&!(m.angry>0)){const flap=Math.sin(performance.now()/(m.tamed&&m.sit?400:60))*.8;m.g.userData.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*flap);
      if(!m.tamed||m.sit){const gy=(topAt(Math.floor(p.x),Math.floor(p.z))||{y:p.y-2}).y+1;if(m.sit)m.wy=(gy-p.y)*2;else{if(m.t<=0)m.hy=1+Math.random()*4;m.wy=(gy+(m.hy||2)-p.y)*1.2;}}
      if(JUKE.gain&&Math.hypot(p.x-JUKE.x,p.z-JUKE.z)<8){m.g.rotation.z=Math.sin(performance.now()/180)*.4;m.wy=(Math.sin(performance.now()/250)*.6);}else m.g.rotation.z=0;}
    if(m.kind==="fizzler"&&MOBS.some(o=>o.kind==="cat"&&o.g.position.distanceTo(p)<6)){m.fuse=0;const c=MOBS.find(o=>o.kind==="cat"&&o.g.position.distanceTo(p)<6).g.position,ex=p.x-c.x,ez=p.z-c.z,l=Math.hypot(ex,ez)||1;mobMove(m,dt,ex/l*3,ez/l*3);continue;}if(K.shy&&dist<6&&!m.flee)m.flee=2;
    if(sp){wx=sp[0];wz=sp[1];}
    else if(K.animal&&m.flee>0){m.flee-=dt;const l=dist||1;wx=-dx/l*K.speed*2.4;wz=-dz/l*K.speed*2.4;}
    else if(hunt){const l=dist||1;let s=K.speed;
      if(K.ranged){if(dist<6)s=-K.speed;else if(dist<11)s=0;wx=dx/l*s+(-dz/l)*Math.sin(performance.now()/900)*1.2;wz=dz/l*s+(dx/l)*Math.sin(performance.now()/900)*1.2;m.yaw=Math.atan2(-dx,-dz);
        if(m.cool<=0&&dist<17){const from=new THREE.Vector3(p.x,p.y+1.5,p.z);if(canSee(from,me)){m.cool=K.bandit?2.8:2.2;shoot(from,me,dist,K.bandit);if(m.kind==="bog")bogArrow();}}}
      else if(K.fuse){const near=dist<2.8&&Math.abs(P.y-p.y)<2.5;if(near||(m.fuse>0&&dist<5)){if(!m.fuse)pop(5600,1.6,.14);m.fuse=(m.fuse||0)+dt;m.yaw=Math.atan2(-dx,-dz);}else{m.fuse=Math.max(0,(m.fuse||0)-dt);wx=dx/l*s;wz=dz/l*s;}
        if(m.fuse>=1.5){const q=m.g.position.clone();removeMob(m);boom(q.x,q.y+.8,q.z,m.charged?5:3);if(m.charged)burstColor(q.x,q.y+1,q.z,0x80d8ff,30);continue;}}
      else{wx=dx/l*s;wz=dz/l*s;if(m.kind==="spider"&&dist<4&&m.ground&&m.cool<=0){m.vy=6;m.vx=dx/l*6;m.vz=dz/l*6;m.cool=1.2;}
        if(dist<K.hw+.9&&Math.abs(P.y-p.y)<1.6&&m.cool<=.6){m.cool=1.1;hurtMe(K.atk,dx,dz,`A ${K.name} got you.`);m.swing=1;if(m.kind==="dune")duneHit();}}}
    else{if(m.fuse)m.fuse=Math.max(0,m.fuse-dt);if(m.t<=0){m.t=2+Math.random()*5;const a=Math.random()*6.283,go=Math.random()<.6;m.wx=go?Math.cos(a)*K.speed:0;m.wz=go?Math.sin(a)*K.speed:0;}wx=m.wx;wz=m.wz;}
    // sunlight burns Shamblers and Bone archers that stand under the open sky
    if(K.burns&&day){let sky=true;for(let y=Math.floor(p.y+2);y<Math.min(CH,p.y+14);y++)if(opaque(get(Math.floor(p.x),y,Math.floor(p.z)))){sky=false;break;}
      if(sky){m.burnT+=dt;if(Math.random()<dt*8)burstColor(p.x,p.y+1+Math.random(),p.z,0xff8a20,1);if(m.burnT>.5){m.burnT=0;hitMob(m,2,0,0,true);if(!MOBS.includes(m))continue;}}}
    if(m.fireT>0){m.fireT-=dt;if(Math.random()<dt*10)burstColor(p.x,p.y+K.h*.6,p.z,0xff7010,1);m.burnT2=(m.burnT2||0)+dt;if(m.burnT2>.8){m.burnT2=0;hitMob(m,1,0,0,true);if(!MOBS.includes(m))continue;}}
    mobMove(m,dt,wx,wz);
    const legs=m.g.userData.legs,s=Math.sin(m.walk)*.6;legs.forEach((lg,j)=>{if(lg.userData.s)lg.rotation.x=Math.sin(m.walk+j)*.4;else lg.rotation.x=j%2?s:-s;});
    if(K.golem||K.listener){m.swing=Math.max(0,(m.swing||0)-dt*2.5);m.g.userData.arms.forEach((a,j)=>a.rotation.x=-Math.sin((m.swing||0)*Math.PI)*1.7+Math.sin(m.walk)*.3*(j?1:-1));}
    if(m.kind==="panda")m.g.rotation.x=(!m.angry&&!m.wx&&!m.wz)?-.25:0;
    if(m.g.userData.arms.length&&(m.kind==="shambler"||m.kind==="dune")){m.swing=Math.max(0,(m.swing||0)-dt*3);m.g.userData.arms.forEach(a=>a.rotation.x=-1.45+Math.sin((m.swing||0)*Math.PI)*.6);}
    // you can't walk through them
    if(!P.ride&&dist<K.hw+.32&&P.y<p.y+K.h&&P.y+PH>p.y){const l=dist||1;P.x=p.x+dx/l*(K.hw+.32);P.z=p.z+dz/l*(K.hw+.32);}}
  for(let i=ARROWS.length-1;i>=0;i--){const a=ARROWS[i];a.t-=dt;if(!a.stuck){a.v.y-=12*dt;const p=a.m.position;if(a.mine)p.addScaledVector(a.v,dt);else{const n=Math.max(1,Math.ceil(a.v.length()*dt/.3));for(let q=0;q<n;q++){p.addScaledVector(a.v,dt/n);if(Math.abs(p.x-P.x)<.4&&Math.abs(p.z-P.z)<.4&&p.y>P.y&&p.y<P.y+PH)break;}}a.m.lookAt(p.clone().add(a.v));
      {const hb=get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(hb===ID.STARCRYSTAL&&a.mine){breakIt({x:Math.floor(p.x),y:Math.floor(p.y),z:Math.floor(p.z),b:hb});a.t=0;}}
      const ab=get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));if(solid(ab)&&!/plate|carpet|wire|rail|button|lever|rep/.test(BL[ab].shape||"")){if(a.mine&&MOD("boom")){boomArrow(p);a.t=0;continue;}a.stuck=true;a.t=Math.min(a.t,a.mine?6:2);if(a.mine&&ab===ID.TARGET)targetHit(a,p);}
      else if(a.mine||(a.trap&&!(Math.abs(p.x-P.x)<.4&&Math.abs(p.z-P.z)<.4&&p.y>P.y&&p.y<P.y+PH))){for(const m of MOBS){const q=m.g.position;if(Math.abs(p.x-q.x)<m.K.hw+.15&&Math.abs(p.z-q.z)<m.K.hw+.15&&p.y>q.y&&p.y<q.y+m.K.h+.1){if(a.flame)m.fireT=4;hitMob(m,a.dmg,a.v.x,a.v.z);pop(700,.1,.3);if(a.mine&&MOD("boom"))boomArrow(p);a.t=0;break;}}}
      else if(Math.abs(p.x-P.x)<.4&&Math.abs(p.z-P.z)<.4&&p.y>P.y&&p.y<P.y+PH){hurtMe(a.trap?3:a.bolt?4:2,a.v.x,a.v.z,a.trap?"A dispenser arrow got you.":a.bolt?"A Bandit's crossbow bolt got you.":a.poison?"A Bog archer's poison arrow got you.":"A Bone archer's arrow got you.");if(a.poison)bogPoison();a.t=0;}}
    if(a.t<=0){scene.remove(a.m);ARROWS.splice(i,1);}}}
const arrowG=new THREE.BoxGeometry(.04,.04,.6),arrowM=new THREE.MeshBasicMaterial({color:0x6a4422});
function shoot(from,to,dist,bolt){const v=bolt?26:18,t=dist/v,d=to.clone().sub(from);d.y+=6*t*t;d.normalize().multiplyScalar(v);d.x+=(Math.random()-.5)*1.2;d.z+=(Math.random()-.5)*1.2;const m=new THREE.Mesh(arrowG,arrowM);m.position.copy(from);scene.add(m);ARROWS.push({m,v:d,t:6,bolt});pop(bolt?900:1800,.08,.15);}
function burstColor(x,y,z,col,n){const c=new THREE.Color(col);for(let i=0;i<n;i++){const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(.7+Math.random()*.5)}));m.position.set(x+(Math.random()-.5)*.6,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.6);scene.add(m);BITS.push({m,v:new THREE.Vector3((Math.random()-.5)*2.5,1+Math.random()*3,(Math.random()-.5)*2.5),t:.6+Math.random()*.4});}}
function hitMob(m,dmg,dx,dz,quiet){if(m.K.demon&&demonGuard(m,dmg))return;if(MOD("confetti")&&!quiet){const q=m.g.position;for(let i=0;i<3;i++)burstColor(q.x,q.y+m.K.h*.7,q.z,`hsl(${Math.floor(Math.random()*360)},90%,60%)`,4);tone(1800,2600,.08,"square",.03);}dmg=v18Dmg(m,dmg);m.hp-=dmg;m.hurtT=.3;if(!quiet){const l=Math.hypot(dx,dz)||1;m.vx=dx/l*7;m.vz=dz/l*7;m.vy=4.5;m.K.say();}if(m.K.wolf||m.K.neutral){if(!m.tamed&&!quiet)m.angry=25;}else if(m.K.animal){m.flee=4;}if(m.kind==="glowsquid")burstColor(m.g.position.x,m.g.position.y+.5,m.g.position.z,0x60ffe0,14);if(m.kind==="squid")burstColor(m.g.position.x,m.g.position.y+.5,m.g.position.z,0x111122,14);
  if(m.K.walker&&m.hp>0&&Math.random()<.5)tpNear(m,P.x,P.y,P.z,6,10);
  if(m.hp<=0&&m.K.gloop>1){const p=m.g.position;for(let k=0;k<2;k++)addMob("gloop"+(m.K.gloop-1),p.x+(k?.4:-.4),p.y+.1,p.z+(k?.3:-.3));}
  if(m.hp<=0&&m.K.boss)bossDead(m);
  if(m.hp<=0){const p=m.g.position;burstColor(p.x,p.y+m.K.h/2,p.z,0xdddddd,10);burstColor(p.x,p.y+m.K.h/2,p.z,m.g.userData.mats[1]?m.g.userData.mats[1].userData.c:0x888888,8);removeMob(m);v18Dead(m);
    if(survival())for(const [k,lo,hi,ch] of m.K.drop){if(ch&&Math.random()>ch)continue;const n=lo+Math.floor(Math.random()*(hi-lo+1+LOOTING));if(n>0)give(ID[k],n);}
    if(m.trident&&survival()&&Math.random()<.3)give(ID.TRIDENT,1);if(m.K.captain){if(m.tower)CAPS[m.tower]=1;if(!m.raid&&survival()){ME.fx=ME.fx||{};ME.fx.grudge=1200;fxHud();setTimeout(()=>toast("🏴 You have the Bandit's grudge — walk into a village and the bandits will raid it!",4000),4200);}if(survival()){addXp(20,p.x,p.y,p.z);toast("🏆 You beat the Bandit captain! It dropped a Life charm — keep it in your hotbar and it saves you once.",4000);}saveSoon();}if(m.K.listener&&survival()){addXp(45,p.x,p.y,p.z);toast("🏆 You beat the Listener! It dropped echo shards.",3000);}if(survival()&&!m.tamed)addXp(m.K.animal?1+Math.floor(Math.random()*3):m.K.gloop?m.K.gloop:5,p.x,p.y,p.z);}}
let LOOTING=0;
function mobAim(){const o=new THREE.Vector3(P.x,P.y+EYE,P.z),d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));let best=null;
  for(const m of [...MOBS,...VILLAGERS.map(v=>({g:v.g,K:{hw:.3,h:1.9},villager:v})),...BOATS.map(b=>({g:b.g,K:{hw:.7,h:.65},boat:b})),...CARTS.map(c=>({g:c.g,K:{hw:.55,h:.7},cart:c})),...pvpTargets(),...seatTargets(),...ghostTargets()]){if(P.ride&&(P.ride.m===m||P.ride.b===m.boat&&m.boat||P.ride.c===m.cart&&m.cart))continue;const p=m.g.position;if(p.distanceTo(o)>6)continue;const hw=m.K.hw+.1;
    let t0=0,t1=4;for(const [ax,lo,hi] of [["x",p.x-hw,p.x+hw],["y",p.y,p.y+m.K.h],["z",p.z-hw,p.z+hw]]){const dd=d[ax],oo=o[ax];if(Math.abs(dd)<1e-6){if(oo<lo||oo>hi){t0=9;break;}continue;}let a=(lo-oo)/dd,b=(hi-oo)/dd;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);}
    if(t0<=t1&&t0<4&&(!best||t0<best.t))best={m,t:t0};}return best;}
function attack(m){if(ME.atkCool>0)return;ME.atkCool=.35;swing=1;if(m.boat){hitBoat(m.boat);return;}if(m.cart){hitCart(m.cart);return;}
  const it=BL[heldId()]||{};if(it.tool)wearHeld();let dmg=(it.tool==="smasher"?6:it.tool==="trident"?8:it.tool==="sword"?[0,4,5,6,8,9][it.tier]:it.tool==="axe"?[0,3,4,5,6,7][it.tier]:it.tool?2:1)+heldE("sharp");if(m.netp){if(heldId()===ID.SUNSTEELBLADE)dmg=7;if(it.tool==="smasher")dmg+=2;pvpHit(m.netp,dmg,pvpWhat(it),m.g.position.x-P.x,m.g.position.z-P.z,1+heldE("knock"));ME.exh+=.1;pop(600,.08,.3);return;}if(m.villager){hitVillager(m.villager,dmg);return;}if(m.ghost){ghostHit(m,dmg);ME.exh+=.1;return;}if(hedgePrick(m))return;if(it.tool==="smasher")dmg+=smash(m);ME.exh+=.1;
  if(heldE("fire"))m.fireT=2+heldE("fire")*2;LOOTING=heldE("loot");if(heldId()===ID.SUNSTEELBLADE){dmg=7;BLADEON=true;burstColor(m.g.position.x,m.g.position.y+1,m.g.position.z,FORMS[FORM].col,4);}hitMob(m,dmg,m.g.position.x-P.x,m.g.position.z-P.z);LOOTING=0;BLADEON=false;if(heldE("knock")&&MOBS.includes(m)){const l=Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)||1;m.vx+=(m.g.position.x-P.x)/l*5*heldE("knock");m.vz+=(m.g.position.z-P.z)/l*5*heldE("knock");}pop(600,.08,.3);}
// tools: the right one digs faster (pickaxe for stone, axe for wood, shovel for earth); stone by hand is slow
const CAT=id=>{const n=BL[id].n;if(/^(Soul sand)$/.test(n))return "shovel";if(/rail|Jukebox|Crimson/.test(n))return /rail/.test(n)?"pick":"axe";if(/Log|Planks|table|Bookshelf|Chest|Pumpkin|Melon|Bed|Oak|Ladder|log|planks/.test(n))return "axe";if(/^(Mud|Red sand|Dry grass|Moss)$/.test(n))return "shovel";if(id===ID.TNT)return "";if(/^(Dirt|Grass|Sand|Gravel|Snow|Clay|Path|Farmland)$/.test(n))return "shovel";if(/Leaves|wool|Hay|Cactus|Glass|Lamp/i.test(n)||BL[id].plant)return "";return "pick";};
function digTime(b){if(MOD("instamine")&&BL[b].hard<40)return .05;const h=BL[b].hard,it=BL[heldId()]||{},c=CAT(b);if(it.tool==="shears"&&(BL[b].leaf||/wool/i.test(BL[b].n)))return .1;if(b===ID.COBWEB&&(it.tool==="sword"||it.tool==="shears"))return .25;if(it.tool&&it.tool===c)return h/[1,2,4,6,9,11][it.tier]/(1+heldE("eff")*.45);if(c==="pick")return h*2;return h;}
// beds, crafting tables, furnaces and chests: right click them
function useBlock(t){const k=pk(t.x,t.y,t.z);if(v17Use(t,k))return true;
  if(t.b===ID.QUARTZBLOCK&&heldId()===ID.STAREYE&&DIM===0){if(lightSky(t)){takeHeld(1);swing=1;return true;}toast("Make a ring of 12 quartz blocks around a 3×3 hole (leave the corners out), then use the Star eye on it.",3500);return true;}
  if(t.b===ID.OBSIDIAN&&heldId()===ID.FLINTANDSTEEL){swing=1;wearHeld();if(lightPortal(t.x+t.n[0],t.y+t.n[1],t.z+t.n[2]))return true;toast("Build a frame of obsidian (at least 4 wide and 5 tall, hollow inside) and light the inside.",3000);return true;}
  if(t.b===ID.JUKEBOX){useJukebox(t,k);return true;}
  if(t.b===ID.CAMPFIRE&&BL[heldId()]&&BL[heldId()].food){campUse(t,k);return true;}
  if(t.b===ID.ENCHANTINGTABLE){openWin("enchant",k);return true;}if(t.b===ID.ANVIL){openWin("anvil",k);return true;}if(t.b===ID.DISPENSER){openWin("disp",k);return true;}if(t.b===ID.HOPPER){openWin("hopper",k);return true;}if(t.b===ID.SMITHINGTABLE){openWin("smith",k);return true;}
  if(BL[t.b].shape==="rep"){const m=META[k]||(META[k]={f:0,d:1});m.d=(m.d||1)%4+1;const c=CHUNKS.get(ck(Math.floor(t.x/CS),Math.floor(t.z/CS)));if(c)c.dirty=true;pop(900,.05,.25);toast(`Repeater delay: ${m.d} tick${m.d>1?"s":""}`,1000);swing=1;saveSoon();return true;}
  if(BL[t.b].shape==="gate"||BL[t.b].shape==="trap"){const o=!BL[t.b].open,ids=BL[t.b].shape==="gate"?[ID.FENCEGATE,ID.FENCEGATEOPEN]:[ID.TRAPDOOR,ID.TRAPDOOROPEN];set(t.x,t.y,t.z,ids[o?1:0]);pop(o?450:320,.1,.3);swing=1;return true;}
  if(t.b===ID.LEVER||t.b===ID.LEVERON){set(t.x,t.y,t.z,t.b===ID.LEVER?ID.LEVERON:ID.LEVER);pop(900,.05,.3);tone(t.b===ID.LEVER?500:350,300,.06,"square",.05);swing=1;return true;}
  if(t.b===ID.STONEBUTTON){set(t.x,t.y,t.z,ID.STONEBUTTONPRESSED);META[k]={t:Date.now()+1200};pop(800,.05,.3);swing=1;return true;}
  if(t.b===ID.NOTEBLOCK){const m=META[k]||(META[k]={n:0});m.n=((m.n||0)+1)%25;playNote(t.x,t.y,t.z);swing=1;saveSoon();return true;}if(t.b===ID.BREWINGSTAND){openWin("brew",k);return true;}if(t.b===ID.SIGN){editSign(k);return true;}
  if(t.b===ID.BEEHIVE){if(heldId()!==ID.GLASS){toast("Right-click a beehive holding glass to collect honey. 🍯",2000);return true;}if((HIVE[k]||0)>Date.now()){toast("No honey yet — the bees are still making it.",1800);return true;}
    HIVE[k]=Date.now()+90000;takeHeld(1);give(ID.HONEYBOTTLE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.HONEYBOTTLE,n:1});pop(700,.2,.2);
    if(Math.random()<.4)for(const b of MOBS)if(b.K.bee&&b.g.position.distanceTo(new THREE.Vector3(t.x,t.y,t.z))<10){b.angry=12;}return true;}
  if(BL[t.b].shape==="door"){const by=BL[t.b].top?t.y-1:t.y,D=BL[get(t.x,by,t.z)];if(D.shape!=="door")return true;const ne=D.open?(D.edge+3)%4:(D.edge+1)%4,no=D.open?0:1;
    set(t.x,by,t.z,DOORV[0][ne][no]);if(BL[get(t.x,by+1,t.z)].shape==="door")set(t.x,by+1,t.z,DOORV[1][ne][no]);pop(no?420:300,.12,.35);swing=1;return true;}
  if(t.b===ID.TNT&&heldId()===ID.FLINTANDSTEEL){set(t.x,t.y,t.z,0);lightTNT(t.x,t.y,t.z,4);wearHeld();swing=1;return true;}if(t.b===ID.CRAFTINGTABLE){openWin("table");return true;}if(t.b===ID.FURNACE){openWin("furnace",k);return true;}if(t.b===ID.CHEST){openWin("chest",k);return true;}
  if(t.b===ID.BED&&DIM){set(t.x,t.y,t.z,0);boom(t.x+.5,t.y+.5,t.z+.5,4);toast("Beds don't work in the Underworld — they explode! 💥",2500);return true;}
  if(t.b===ID.BED){const night=isNight();ME.spawn={x:t.x,y:t.y,z:t.z};
    if(!night){toast("You can only sleep at night — but you'll wake up at this bed now.");return true;}
    if(MOBS.some(m=>!m.K.animal&&m.g.position.distanceTo(new THREE.Vector3(P.x,P.y,P.z))<10)){toast("You can't sleep now — there are monsters nearby!");return true;}
    const f=$("#sleep");f.classList.remove("hidden");f.style.opacity=1;setTimeout(()=>{clock=.03;ME.awake=0;ME.wasN=false;MOBS.filter(m=>!m.K.animal).forEach(removeMob);f.style.opacity=0;setTimeout(()=>f.classList.add("hidden"),600);toast("Good morning! ☀️");save();},1400);return true;}
  return false;}
// saplings grow into trees after a while
const GROW=[];
function growTick(){const now=Date.now();for(let i=GROW.length-1;i>=0;i--){const g=GROW[i];if(now<g.at||(g.dim||0)!==DIM)continue;
  if(g.crop){if(!CHUNKS.has(ck(Math.floor(g.x/CS),Math.floor(g.z/CS))))continue;GROW.splice(i,1);const k=CROPS.indexOf(get(g.x,g.y,g.z));if(k<0||k>=3)continue;
    set(g.x,g.y,g.z,CROPS[k+1]);if(k+1<3)GROW.push({dim:DIM,x:g.x,y:g.y,z:g.z,at:now+cropWait(),crop:1});continue;}if(get(g.x,g.y,g.z)!==ID.SAPLING){GROW.splice(i,1);continue;}
  if(!CHUNKS.has(ck(Math.floor(g.x/CS),Math.floor(g.z/CS))))continue;GROW.splice(i,1);const th=4+Math.floor(Math.random()*2);
  for(let ly=g.y+th-3;ly<=g.y+th;ly++){const rr=ly>g.y+th-2?1:2;for(let dz=-rr;dz<=rr;dz++)for(let dx=-rr;dx<=rr;dx++){if(rr===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&Math.random()<.5)continue;if(!get(g.x+dx,ly,g.z+dz))set(g.x+dx,ly,g.z+dz,ID.LEAVES);}}
  for(let k=0;k<th;k++)set(g.x,g.y+k,g.z,ID.LOG);burst(g.x,g.y+1,g.z,ID.LEAVES);}}
// ---------------- looking at a block ----------------
function aim(fluids){const dx=-Math.sin(P.yaw)*Math.cos(P.pitch),dy=Math.sin(P.pitch),dz=-Math.cos(P.yaw)*Math.cos(P.pitch);let x=P.x,y=P.y+EYE,z=P.z;
  let ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
  const tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);let tx=dx?((sx>0?ix+1-x:x-ix)*tdx):Infinity,ty=dy?((sy>0?iy+1-y:y-iy)*tdy):Infinity,tz=dz?((sz>0?iz+1-z:z-iz)*tdz):Infinity;let n=[0,0,0],t=0;
  while(t<6){const b=get(ix,iy,iz);if(b&&(fluids||!BL[b].water))return {x:ix,y:iy,z:iz,n,b,t};
    if(tx<ty&&tx<tz){ix+=sx;t=tx;tx+=tdx;n=[-sx,0,0];}else if(ty<tz){iy+=sy;t=ty;ty+=tdy;n=[0,-sy,0];}else{iz+=sz;t=tz;tz+=tdz;n=[0,0,-sz];}}return null;}

// ---------------- digging and building ----------------
let target=null,dig={t:0,at:"",bit:0},mouseL=false;
const AC=window.AudioContext?new AudioContext():null;
function pop(f,len,vol){if(!AC)return;if(AC.state==="suspended")AC.resume();const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
  n.buffer=b;const fl=AC.createBiquadFilter();fl.frequency.value=f;const g=AC.createGain();g.gain.value=vol||.3;n.connect(fl);fl.connect(g);g.connect(AC.destination);n.start();}
const soundOf=id=>{const n=BL[id].n;return /Glass|Ice/.test(n)?2400:/Leaves|Grass|flower|mushroom|Sapling|bush|Wheat|Hay|wool/i.test(n)?1400:/Sand|Dirt|Gravel|Snow|Path|Farmland|Clay/.test(n)?700:/Log|Planks|table|shelf|Pumpkin|Melon|Cactus/.test(n)?500:300;};
const dropOf=id=>BL[id].drop===null?(id===ID.TALLGRASS&&Math.random()<.15?ID.SEEDS:0):id===ID.GRAVEL&&Math.random()<.12?ID.FLINT:(BL[id].drop||id);
function breakIt(t){const B=BL[t.b];if(B.hard===Infinity||admBuildBlocked())return;
  if(B.shape==="door"){const oy=B.top?t.y-1:t.y+1;if(BL[get(t.x,oy,t.z)].shape==="door"){set(t.x,oy,t.z,0);burst(t.x,oy,t.z,t.b,true);}}
  set(t.x,t.y,t.z,0);if(t.b===ID.WHEAT&&MODE==="survival")give(ID.SEEDS,1+Math.floor(Math.random()*2));if(t.b===ID.SNOW&&MODE==="survival")give(ID.SNOWBALL,2);burst(t.x,t.y,t.z,t.b);pop(soundOf(t.b),.14,.35);swing=1;if(t.b===ID.LUCKYBLOCK)luckyOpen(t);
  // water flows into the hole from beside or above
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])if(get(t.x+a,t.y+b,t.z+c)===ID.WATER&&t.y<=SEA){set(t.x,t.y,t.z,ID.WATER);break;}
  {const k=pk(t.x,t.y,t.z);v20Break(t,k);const C=(t.b===ID.CHEST||t.b===ID.BARREL)?CHESTS[k]:(t.b===ID.FURNACE||t.b===ID.SMOKER||t.b===ID.BLASTFURNACE)&&FURN[k]?FURN[k].s:t.b===ID.DISPENSER?dispOf(k).s:t.b===ID.HOPPER&&HOP[k]?HOP[k].s:null;if(C&&survival()&&Array.isArray(C))C.forEach(st=>{if(st)addTo(SL,ALLI,st);});delete CHESTS[k];if(t.b===ID.FURNACE||t.b===ID.SMOKER||t.b===ID.BLASTFURNACE)delete FURN[k];if(t.b===ID.DISPENSER)delete DISP[k];if(t.b===ID.HOPPER)delete HOP[k];if(t.b===ID.BEACON){delete BEACONS[k];if(BEAMS[k]){scene.remove(BEAMS[k]);delete BEAMS[k];}}}
  v17Break(t);if(BL[heldId()].tool)wearHeld();
  if(t.b===ID.OBSIDIAN||t.b===ID.PORTAL)for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(get(t.x+a,t.y+b,t.z+c)===ID.PORTAL)portalOut(t.x+a,t.y+b,t.z+c);
  if(t.b===ID.STARCRYSTAL){burstColor(t.x+.5,t.y+.5,t.z+.5,0xe070ff,24);pop(300,.6,.5);toast("💥 A Star crystal shattered!",1400);}
  if(t.b===ID.MONSTERCAGE){delete CAGES[pk(t.x,t.y,t.z)];burstColor(t.x+.5,t.y+.5,t.z+.5,0xff7010,16);if(survival())addXp(15+Math.floor(Math.random()*20),t.x+.5,t.y+.5,t.z+.5);}
  if(t.b===ID.SIGN){const k=pk(t.x,t.y,t.z),sg=SIGNS[k];if(sg){if(sg.mesh)scene.remove(sg.mesh);delete SIGNS[k];signNet(k);}}
  if(t.b===ID.JUKEBOX){const k=pk(t.x,t.y,t.z);if(JUKE.k===k){stopMusic();if(survival())give(ID.MUSICDISC,1);}}
  if(ME.spawn&&t.b===ID.BED&&ME.spawn.x===t.x&&ME.spawn.y===t.y&&ME.spawn.z===t.z)ME.spawn=null;
  if(MODE==="survival"){const ore=/ore$/i.test(B.n);const fo=ore&&B.drop?heldE("fort")+luckBonus():0;give(dropOf(t.b),(B.dropN||1)*(1+Math.floor(Math.random()*(fo+1)))*(MOD("double")?2:1));if(ore)addXp({COALORE:1,DIAMONDORE:6,EMERALDORE:6,LAPISORE:3,QUARTZORE:3,RUBYORE:4,COPPERORE:1}[B.n.replace(/ /g,"").toUpperCase()]||0,t.x+.5,t.y,t.z+.5);if(t.b===ID.LEAVES&&Math.random()<.08)give(ID.APPLE,1);if(BL[t.b].leaf&&Math.random()<.1)give(ID.SAPLING,1);v40Drop(t);}}
let zoom=false;
function useHeld(){if(heldId()===ID.SHIELD)return;if(target&&BL[target.b].shape==="cauldron"&&cauldronUse(target))return;
  if(heldId()===ID.FIREWORKROCKET&&count(ID.FIREWORKROCKET)>0){if(P.glide){boost=1.6;takeHeld(1);pop(3000,.5,.25);return;}if(target&&!BL[target.b].water){launchFirework(target.x+.5+target.n[0]*.6,target.y+(target.n[1]>0?1.1:.5),target.z+.5+target.n[2]*.6);takeHeld(1);swing=1;}return;}if(heldId()===ID.GLASSBOTTLE){const f=aim(true);if(f&&f.b===ID.WATER&&DIM!==1){takeHeld(1);give(ID.WATERBOTTLE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.WATERBOTTLE,n:1});pop(800,.2,.2);}return;}
  if(BL[heldId()].potion){drink(heldId());swing=1;return;}
  if(v18Held())return;if(heldId()===ID.SPYGLASS){zoom=!zoom;return;}if((heldId()===ID.SNOWBALL||heldId()===ID.SHADOWPEARL)&&count(heldId())>0){throwHeld(heldId()===ID.SNOWBALL?"snow":"pearl");return;}if(heldId()===ID.FISHINGROD){fishUse();return;}{const mh=mobAim();if(mh&&(!target||mh.t<target.t)&&creatureUse(mh.m))return;}const id0=heldId();if(id0===ID.NEWTBUCKET){const f=aim(true);if(!f)return;const wt=BL[f.b].water||BL[f.b].plant,x=f.x+(wt?0:f.n[0]),y=f.y+(wt?0:f.n[1]),z=f.z+(wt?0:f.n[2]);useBucket(ID.WATERBUCKET);const nm=addMob("newt",x+.5,y+.1,z+.5);nm.tamed=true;toast("Splash! Your glimmer newt has a new home. 🦎",1800);saveSoon();return;}if(BL[id0].bow){shootBow(.7);return;}if(id0===ID.BUCKET||id0===ID.WATERBUCKET||id0===ID.LAVABUCKET){if(!(target&&BL[target.b].shape==="door"&&useBlock(target)))useBucket(id0);return;}
  if(target&&!((keys.ShiftLeft||keys.ShiftRight)&&heldId()&&!BL[heldId()].item)&&useBlock(target))return;const id=heldId();if(id===ID.BOAT&&count(id)>0){placeBoat();return;}if(id===ID.CAR&&count(id)>0){placeCar();return;}if(id===ID.MINECART&&count(id)>0){if(!placeCart())toast("Put a minecart on a rail.",1400);return;}
  if(target&&farmUse(id))return;if(target&&BL[id].tool==="shovel"&&(target.b===ID.GRASS||target.b===ID.DIRT)&&!solid(get(target.x,target.y+1,target.z))){set(target.x,target.y,target.z,ID.PATH);pop(700,.12,.3);swing=1;wearHeld();return;}if(id&&BL[id].food&&survival()&&count(id)>0){eat(id);swing=1;return;}place();}
function place(){if(!target||admBuildBlocked())return;let id=heldId();if(id===ID.REDSTONEDUST&&count(id)>0){const x=target.x+target.n[0],y=target.y+target.n[1],z=target.z+target.n[2];if(soft(get(x,y,z))&&solid(get(x,y-1,z))&&!isWire(get(x,y-1,z))){set(x,y,z,ID.REDSTONEWIRE);takeHeld(1);pop(1500,.05,.2);swing=1;}return;}if(id===ID.OAKDOOR&&count(id)>0){placeDoor();return;}if(!id||count(id)<1||BL[id].item)return;
  // a slab on top of the same slab makes a whole block
  if(BL[id].shape==="slab"&&target.b===id&&target.n[1]===1){const full={OAKSLAB:ID.PLANKS,COBBLESTONESLAB:ID.COBBLESTONE,STONESLAB:ID.STONE,STONEBRICKSLAB:ID.STONEBRICKS,SANDSTONESLAB:ID.SANDSTONE}[BL[id].n.replace(/ /g,"").toUpperCase()];
    set(target.x,target.y,target.z,full);pop(soundOf(id)*.8,.08,.3);swing=1;takeHeld(1);return;}
  const x=target.x+target.n[0],y=target.y+target.n[1],z=target.z+target.n[2];const cur=get(x,y,z);if(cur&&!BL[cur].water&&!BL[cur].plant)return;
  const hid=id;id=orient(id,target);
  if((BL[id].plant||BL[id].shape==="rail"||/wire|lever|button|plate|carpet|rep/.test(BL[id].shape||""))&&!solid(get(x,y-1,z))&&!((id===ID.BAMBOO||id===ID.SUGARCANE)&&get(x,y-1,z)===id))return;
  if(solid(id)&&x+1>P.x-HW&&x<P.x+HW&&z+1>P.z-HW&&z<P.z+HW&&y+1>P.y&&y<P.y+PH)return;
  if(solid(id)&&MOBS.some(m=>Math.abs(m.g.position.x-(x+.5))<m.K.hw+.5&&Math.abs(m.g.position.z-(z+.5))<m.K.hw+.5&&m.g.position.y<y+1&&m.g.position.y+m.K.h>y))return;
  if(solid(id)&&VILLAGERS.some(o=>Math.abs(o.g.position.x-(x+.5))<.8&&Math.abs(o.g.position.z-(z+.5))<.8&&o.g.position.y<y+1&&o.g.position.y+1.9>y))return;
  set(x,y,z,id);if(id===ID.PUMPKIN||id===ID.CARVEDPUMPKIN||id===ID.PUMPKINLANTERN)buildGolem(x,y,z);if(BL[id].shape==="gate")META[pk(x,y,z)]={f:dirOfYaw()%2===0?0:1};if(BL[id].shape==="trap")META[pk(x,y,z)]={f:dirOfYaw()};if(id===ID.HOPPER){const f=target.n[1]!==0?5:DIR6.findIndex(d=>d[0]===-target.n[0]&&d[2]===-target.n[2]&&d[1]===0);HOP[pk(x,y,z)]={s:[null,null,null,null,null],f,p:[x,y,z]};const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}if(id===ID.BEACON){BEACONS[pk(x,y,z)]=[x,y,z];beaconT=0;toast("Build the beacon on a pyramid of iron, gold, diamond or emerald blocks, under open sky.",3000);}if(id===ID.HUSHSENSOR)HUSH[pk(x,y,z)]={x,y,z};if(BL[id].faced){const pi=P.pitch;META[pk(x,y,z)]={f:pi<-.75?4:pi>.75?5:(dirOfYaw()+2)%4};if(id===ID.OBSERVER)META[pk(x,y,z)].f=pi<-.75?5:pi>.75?4:dirOfYaw();const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}if(BL[id].shape==="rep"){META[pk(x,y,z)]={f:dirOfYaw(),d:1};const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}if(BL[id].piston){const pi=P.pitch;META[pk(x,y,z)]={f:pi<-.75?4:pi>.75?5:(dirOfYaw()+2)%4,ext:false};const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}if(id===ID.SIGN){const k=pk(x,y,z);SIGNS[k]={k,f:dirOfYaw(),text:""};set(x,y,z,id);signNet(k);editSign(k);}if(id===ID.SAPLING)GROW.push({dim:DIM,x,y,z,at:Date.now()+60000+Math.random()*60000});v17Place(id,x,y,z);pop(soundOf(id)*.8,.08,.3);burst(x,y,z,hid,true);swing=1;takeHeld(1);}
// ---------------- 2026-12-01 v10: experience, enchanting, potions, shields, signs, thunderstorms ----------------
// Experience: green sparks fly to you when you beat monsters, dig ores, cook, trade and fish. The bar fills; every time it is full you go up a level.
const xpNeed=l=>2*l+7;
function addXp(n,x,y,z){if(!n||MODE==="creative")return;ME.xp=(ME.xp||0)+n;let up=false;while(ME.xp>=xpNeed(ME.lvl||0)){ME.xp-=xpNeed(ME.lvl||0);ME.lvl=(ME.lvl||0)+1;up=true;}
  if(x!==undefined)for(let k=0;k<Math.min(8,n);k++)ORBS.push({p:new THREE.Vector3(x+(Math.random()-.5),y+.5+Math.random()*.5,z+(Math.random()-.5)),t:0,m:null});
  if(up){tone(800,1600,.3,"triangle",.08);setTimeout(()=>tone(1200,2000,.3,"triangle",.07),150);if(!((ME.lvl)%5))toast(`Level ${ME.lvl}! ✨`,1500);}else tone(1500+Math.random()*600,1900,.05,"sine",.04);xpBar();}
const ORBS=[],orbG=new THREE.BoxGeometry(.14,.14,.14),orbM=new THREE.MeshBasicMaterial({color:0x9aff3a});
function stepOrbs(dt){for(let i=ORBS.length-1;i>=0;i--){const o=ORBS[i];if(!o.m){o.m=new THREE.Mesh(orbG,orbM);o.m.position.copy(o.p);scene.add(o.m);}o.t+=dt;const me=new THREE.Vector3(P.x,P.y+1,P.z),d=me.sub(o.m.position);
    if(o.t>.35)o.m.position.addScaledVector(d.normalize(),Math.min(d.length(),dt*(6+o.t*12)));else o.m.position.y+=dt*1.5;o.m.rotation.y+=dt*5;if(o.m.position.distanceTo(new THREE.Vector3(P.x,P.y+1,P.z))<.4||o.t>3){scene.remove(o.m);ORBS.splice(i,1);}}}
function xpBar(){const el=$("#xpbar");if(!el)return;el.classList.toggle("hidden",!survival());el.style.setProperty("--p",((ME.xp||0)/xpNeed(ME.lvl||0)*100).toFixed(1)+"%");$("#xplvl").textContent=(ME.lvl||0)>0?ME.lvl:"";}
// Enchanting: right-click an enchanting table, put in a tool, weapon, armour piece, bow or fishing rod and some lapis, and pick one of three offers.
// Bookshelves around the table (up to 2 blocks away) make stronger offers. Each offer costs levels and lapis.
const ENCH={eff:["Efficiency",5],unb:["Unbreaking",3],fort:["Fortune",3],sharp:["Sharpness",5],knock:["Knockback",2],loot:["Looting",3],fire:["Fire Aspect",2],
  prot:["Protection",4],feather:["Feather Falling",4],resp:["Respiration",3],power:["Power",5],flame:["Flame",1],inf:["Infinity",1],luck:["Luck of the Sea",3],lure:["Lure",3]};
const ROMAN=["","I","II","III","IV","V"];
function enchFor(id){const B=BL[id];if(!B)return [];if(id===ID.BOOK)return Object.keys(ENCH);if(B.tool==="crossbow")return ["power","unb"];if(B.tool==="sword")return ["sharp","knock","loot","fire","unb"];if(B.tool==="axe")return ["eff","sharp","unb","fort"];
  if(B.tool==="pick"||B.tool==="shovel"||B.tool==="hoe")return ["eff","unb","fort"];if(B.armor)return B.armor.slot===3?["prot","feather","unb"]:B.armor.slot===0?["prot","resp","unb"]:["prot","unb"];
  if(B.bow)return ["power","flame","inf"];if(id===ID.FISHINGROD)return ["luck","lure","unb"];if(id===ID.SHIELD)return ["unb"];return [];}
const lvOf=(st,k)=>st&&st.e&&st.e[k]||0,heldE=k=>lvOf(SL[SEL],k);
function enchNames(st){return st&&st.e?Object.entries(st.e).map(([k,v])=>ENCH[k][0]+(ENCH[k][1]>1?" "+ROMAN[v]:"")).join(", "):"";}
function shelves(x,y,z){let n=0;for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){if(Math.abs(dx)<2&&Math.abs(dz)<2)continue;for(let dy=0;dy<=1;dy++)if(get(x+dx,y+dy,z+dz)===ID.BOOKSHELF)n++;}return Math.min(15,n);}
// 2026-12-12 (Barbara: "can enchant the same thing multiple times or upgrade to levels"): an enchanted thing can go back on the table — it gets a new enchantment or one it has goes up a level
function offers(){const T=ENT[WIN.key];if(!T||!T.s[0]||T.s[0].id===ID.ENCHANTEDBOOK||!enchFor(T.s[0].id).length)return [];const E0=T.s[0].e||{};const mx=Math.min(30,6+T.shelves*2),seed=(T.s[0].id*31+(ME.lvl||0)*7+T.roll)>>>0;
  const rnd=k=>{let h=Math.imul(seed+k*977,2654435761)>>>0;h^=h>>>15;return (h>>>0)/4294967296;};const ks=enchFor(T.s[0].id).filter(k=>!((E0[k]||0)>=ENCH[k][1])&&!(k==="inf"&&E0.flame)&&!(k==="flame"&&E0.inf));if(!ks.length)return [];
  return [Math.max(1,Math.round(mx*.25)),Math.max(2,Math.round(mx*.6)),mx].map((lv,i)=>{const k=ks[Math.floor(rnd(i)*ks.length)],max=ENCH[k][1];const l0=Math.max(1,Math.min(max,Math.round(lv/30*max+rnd(i+5)*.8)));return {lv,cost:i+1,k,l:E0[k]?Math.min(max,Math.max(E0[k]+1,l0)):l0};});}
function doEnchant(i){const T=ENT[WIN.key],o=offers()[i];if(!o)return;if(MODE!=="creative"){if((ME.lvl||0)<o.lv){toast(`You need level ${o.lv}.`,1500);return;}const lap=T.s[1];if(!lap||lap.n<o.cost){toast(`You need ${o.cost} lapis.`,1500);return;}
    lap.n-=o.cost;if(!lap.n)T.s[1]=null;ME.lvl-=o.cost;xpBar();}
  const st=T.s[0];if(st.e&&Object.keys(st.e).length){st.e={...st.e,[o.k]:o.l};}else{st.e={[o.k]:o.l};const ks=enchFor(st.id).filter(k=>k!==o.k&&!(o.k==="inf"&&k==="flame"));if(o.lv>=15&&ks.length&&Math.random()<.6){const k2=ks[Math.floor(Math.random()*ks.length)];st.e[k2]=Math.max(1,Math.round(ENCH[k2][1]*Math.random()));}}
  if(st.id===ID.BOOK){if(st.n>1){addTo(SL,ALLI,{id:ID.BOOK,n:st.n-1});st.n=1;}st.id=ID.ENCHANTEDBOOK;}
  T.roll++;tone(600,1800,.6,"sine",.08);burstColor(T.x+.5,T.y+1.2,T.z+.5,0xb060ff,16);toast(`✨ ${BL[st.id].n}: ${enchNames(st)}`,2400);}
const ENT={};
// 2026-12-02 v14: the anvil — mend a worn tool with its material, join two of the same tool, or put an enchanted book's power on a tool. It costs levels.
const ANV={};
const randBook=()=>{const ks=Object.keys(ENCH),k=ks[Math.floor(Math.random()*ks.length)];return {[k]:1+Math.floor(Math.random()*ENCH[k][1])};};
function repairMat(id){const n=BL[id].n;if(/^Wooden|^Shield/.test(n))return PL();if(/^Stone/.test(n))return [ID.COBBLESTONE,ID.MOSSYCOBBLESTONE];if(/^Iron/.test(n))return [ID.IRONINGOT];if(/^Embersteel/.test(n))return [ID.EMBERSTEELINGOT];if(/^Diamond/.test(n))return [ID.DIAMOND];if(/^Leather/.test(n))return [ID.LEATHER];
  if(/Crossbow|Fishing rod|^Bow/.test(n))return [ID.STRING];if(n==="Brush")return [ID.COPPERINGOT];if(n==="Flint and steel")return [ID.IRONINGOT];return [];}
function mergeE(a,b,ok){const e={...(a||{})};let any=false;for(const [k,v] of Object.entries(b||{})){if(ok&&!ok.includes(k))continue;if((k==="inf"&&e.flame)||(k==="flame"&&e.inf))continue;any=true;const c=e[k]||0;e[k]=c===v?Math.min(ENCH[k][1],v+1):Math.max(c,v);}return {e,any};}
function anvilResult(){const A=WIN&&ANV[WIN.key];if(!A)return null;const [a,b]=A.s;if(!a||!b)return null;const B=BL[a.id],mx=B.tool?(B.dur||DUR[B.tier]):0,lv=e=>Object.values(e||{}).reduce((s,v)=>s+v,0);
  if(b.id===ID.ENCHANTEDBOOK){const ok=a.id===ID.ENCHANTEDBOOK?null:enchFor(a.id);if(ok&&!ok.length)return null;const {e,any}=mergeE(a.e,b.e,ok);if(!any)return null;return {st:{...a,n:1,e},cost:Math.max(1,lv(b.e)+1),use:1};}
  if(b.id===a.id&&maxOf(a.id)===1&&(mx||a.e||b.e)){const {e}=mergeE(a.e,b.e,null),st={id:a.id,n:1},d=mx?Math.max(0,mx-((mx-(a.d||0))+(mx-(b.d||0))+Math.floor(mx*.12))):0;if(d)st.d=d;if(Object.keys(e).length)st.e=e;return {st,cost:Math.max(2,lv(e)+1),use:1};}
  if(mx&&a.d&&repairMat(a.id).includes(b.id)){const per=Math.ceil(mx/4),k=Math.min(b.n,Math.ceil(a.d/per)),st={...a,n:1,d:Math.max(0,a.d-k*per)};if(!st.d)delete st.d;return {st,cost:k,use:k};}
  return null;}
function anvilTake(shift){const r=anvilResult();if(!r)return;if(CUR&&!shift)return;if(MODE!=="creative"&&(ME.lvl||0)<r.cost){toast(`You need level ${r.cost}.`,1500);return;}
  const A=ANV[WIN.key];if(MODE!=="creative"){ME.lvl-=r.cost;xpBar();}A.s[0]=null;A.s[1].n-=r.use;if(A.s[1].n<=0)A.s[1]=null;if(shift){if(addTo(SL,ALLI,r.st))CUR=r.st;}else CUR=r.st;
  pop(1800,.3,.35);tone(1300,1250,.35,"square",.04);setTimeout(()=>tone(1500,1450,.25,"square",.03),90);}
function anvilHtml(){const A=ANV[WIN.key],r=anvilResult();return `<div class="lbl">Anvil · your level: ${ME.lvl||0}</div><div class="crow">${slotHtml("an",0,A.s[0],"","🗡")}<div class="arrow">+</div>${slotHtml("an",1,A.s[1],"","🔩")}<div class="arrow">➜</div>${slotHtml("anr",0,r?r.st:null,"big")}</div>
  <div class="lbl">${r?`Costs ${r.cost} level${r.cost>1?"s":""}`:"Put in a worn tool and its material, two of the same tool, or a tool and an enchanted book."}</div>`;}
// Brewing: fill glass bottles with water (right-click water), put up to three in a brewing stand with crimson wart → awkward potions,
// then add sugar, raw rabbit, a melon slice, a magma block, raw fish, glowstone, a Shadow pearl or an apple. Right-click to drink.
const BREW={};const BREWTIME=8;
const BREWS=()=>({[ID.CRIMSONWART]:[ID.WATERBOTTLE,ID.AWKWARDPOTION],[ID.SUGAR]:[ID.AWKWARDPOTION,ID.POTIONOFSWIFTNESS],[ID.RAWRABBIT]:[ID.AWKWARDPOTION,ID.POTIONOFLEAPING],[ID.MELONSLICE]:[ID.AWKWARDPOTION,ID.POTIONOFHEALING],
  [ID.GLOOMMEMBRANE]:[ID.AWKWARDPOTION,ID.POTIONOFSLOWFALLING],[ID.MAGMABLOCK]:[ID.AWKWARDPOTION,ID.POTIONOFFIRERESISTANCE],[ID.RAWFISH]:[ID.AWKWARDPOTION,ID.POTIONOFWATERBREATHING],[ID.GLOWSTONE]:[ID.AWKWARDPOTION,ID.POTIONOFNIGHTVISION],
  [ID.SHADOWPEARL]:[ID.AWKWARDPOTION,ID.POTIONOFINVISIBILITY],[ID.APPLE]:[ID.AWKWARDPOTION,ID.POTIONOFREGENERATION],[ID.WAILERTEAR]:[ID.AWKWARDPOTION,ID.POTIONOFREGENERATION]});
function brewTick(dt){const R=BREWS();for(const k in BREW){const b=BREW[k],ing=b.s[3],r=ing&&R[ing.id],can=r&&b.s.slice(0,3).some(st=>st&&st.id===r[0]);
    if(can){b.t+=dt;if(b.t>=BREWTIME){b.t=0;for(let i=0;i<3;i++)if(b.s[i]&&b.s[i].id===r[0])b.s[i]={id:r[1],n:1};ing.n--;if(!ing.n)b.s[3]=null;if(WIN&&WIN.key===k)renderWin();pop(900,.4,.2);}}else b.t=0;
    if(WIN&&WIN.key===k&&WIN.type==="brew"){const bar=$("#brewBar");if(bar)bar.style.setProperty("--p",b.t/BREWTIME);}}}
function brewHtml(){const b=BREW[WIN.key];return `<div class="lbl">Brewing stand</div><div class="brew"><div class="bing">${slotHtml("b",3,b.s[3],"","🌿")}<div id="brewBar" class="bbar" style="--p:${b.t/BREWTIME}"></div></div>
  <div class="bbot">${[0,1,2].map(i=>slotHtml("b",i,b.s[i],"","🧪")).join("")}</div></div>`;}
const FXN={poison:["Poison","🤢",8],slow:["Slowness","🐌",10],swift:["Swiftness","💨",90],leap:["Leaping","🐇",90],fireres:["Fire Resistance","🔥",120],waterbr:["Water Breathing","🫧",120],night:["Night Vision","👁",120],invis:["Invisibility","👻",60],regen:["Regeneration","💗",30],slowfall:["Slow Falling","🪶",90],levit:["Levitation","🎈",5],grudge:["Bandit's grudge","🏴",1200],hero:["Hero of the village","🏆",1200],luck:["Luck","🍀",180],shock:["Shocked","⚡",4]};
function drink(id){const k=BL[id].potion;takeHeld(1);give(ID.GLASSBOTTLE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.GLASSBOTTLE,n:1});tone(400,600,.2,"sine",.06);setTimeout(()=>tone(500,700,.2,"sine",.05),180);
  if(k==="heal"){ME.hp=Math.min(20,ME.hp+8);bars();burstColor(P.x,P.y+1.2,P.z,0xff4060,12);toast("Healed! 💗",1200);return;}
  if(FXN[k]){ME.fx=ME.fx||{};ME.fx[k]=FXN[k][2];toast(`${FXN[k][1]} ${FXN[k][0]} for ${FXN[k][2]} seconds`,1800);fxHud();}else toast("It tastes like water.",1200);}
function stepFx(dt){if(!ME.fx)return;let ch=false;for(const k in ME.fx){const was=Math.ceil(ME.fx[k]);ME.fx[k]-=dt;if(k==="poison"){ME.poT=(ME.poT||0)+dt;if(ME.poT>1.25){ME.poT=0;if(ME.hp>1&&survival()){ME.hp--;bars();tone(300,200,.1,"square",.05);}}}if(k==="shock"){ME.shT=(ME.shT||0)+dt;shake=Math.max(shake,.3);if(Math.random()<dt*8)burstColor(P.x,P.y+.3+Math.random()*1.4,P.z,Math.random()<.5?0x9fe0ff:0xfff060,1);if(ME.shT>1){ME.shT=0;if(ME.hp>1&&survival()&&!ME.god&&!ME.dead){ME.hp--;bars();tone(1600,300,.08,"sawtooth",.04);const f=$("#hurt");f.classList.remove("hidden");f.style.opacity=.3;setTimeout(()=>f.style.opacity=0,90);}}}if(k==="regen"){ME.regT=(ME.regT||0)+dt;if(ME.regT>2){ME.regT=0;if(ME.hp<20){ME.hp++;bars();}}}
    if(ME.fx[k]<=0){delete ME.fx[k];ch=true;}else if(Math.ceil(ME.fx[k])!==was)ch=true;}if(ch)fxHud();}
function fxHud(){const el=$("#fx");if(!el)return;el.innerHTML=Object.entries(ME.fx||{}).map(([k,t])=>`<span>${FXN[k][1]} ${FXN[k][0]} ${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,"0")}</span>`).join("");}
// Shields: hold right click with a shield to block hits from the front (arrows, bites, fireballs, even explosions)
const blocking=()=>heldId()===ID.SHIELD&&mouseR&&!bagOpen();let mouseR=false;
function blockedBy(fx,fz){if(!blocking())return false;const f=-Math.sin(P.yaw)*-fx+-Math.cos(P.yaw)*-fz;if(f<=0)return false;pop(400,.12,.4);tone(180,120,.08,"square",.08);wearHeld();ME.iframe=.3;return true;}
// Signs: put one down and write on it (up to 4 short lines). Right-click it to change the words.
const SIGNS={};let signKey=null;
function signMesh(sg){if(sg.mesh){scene.remove(sg.mesh);sg.mesh.geometry.dispose();sg.mesh.material.map.dispose();}const c=document.createElement("canvas");c.width=256;c.height=128;const g=c.getContext("2d");
  g.fillStyle="#b5884f";g.fillRect(0,0,256,128);g.fillStyle="#2a1a0a";g.font="bold 26px system-ui,sans-serif";g.textAlign="center";(sg.text||"").split("\n").slice(0,4).forEach((l,i)=>g.fillText(l.slice(0,18),128,30+i*29));
  const t=new THREE.CanvasTexture(c);if("colorSpace" in t)t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),new THREE.MeshBasicMaterial({map:t}));
  const [x,y,z]=sg.k.replace(/^[ns]/,"").split(",").map(Number),al=sg.f===1||sg.f===3,face=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]][(sg.f+2)%4];
  m.position.set(x+.5+face[0]*.075,y+.725,z+.5+face[2]*.075);m.rotation.y=[0,-Math.PI/2,Math.PI,Math.PI/2][(sg.f+2)%4]+Math.PI;scene.add(m);sg.mesh=m;}
function editSign(k){signKey=k;const sg=SIGNS[k];$("#signTxt").value=sg?sg.text:"";$("#signEdit").classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();setTimeout(()=>$("#signTxt").focus(),50);}
// 2026-12-14 (Barbara: "sync everything for both players"): signs — placing, writing and breaking one shows for friends too
function signNet(k){if(!NET.on)return;const sg=SIGNS[k];(NET.standOut=NET.standOut||[]).push(["sg:"+k,sg?[sg.f,sg.text]:[]]);}
function signGot(key,a){const k=key.slice(3),old=SIGNS[k];if(!a.length){if(old){if(old.mesh)scene.remove(old.mesh);delete SIGNS[k];}return;}
  const sg=old||(SIGNS[k]={k});sg.f=+a[0]||0;sg.text=String(a[1]||"").slice(0,80);signMesh(sg);}
function signDone(){const k=signKey;signKey=null;$("#signEdit").classList.add("hidden");if(k&&SIGNS[k]){SIGNS[k].text=$("#signTxt").value.slice(0,80);signMesh(SIGNS[k]);signNet(k);saveSoon();}lock();}
let signT=0;function stepSigns(dt){signT-=dt;if(signT>0)return;signT=.7;const pre=WPRE[DIM];for(const k in SIGNS){const sg=SIGNS[k];const mine=pre?k[0]===pre:!/^[ns]/.test(k);const [x,,z]=k.replace(/^[ns]/,"").split(",").map(Number);
    const near=mine&&Math.hypot(x-P.x,z-P.z)<56;if(near&&!sg.mesh)signMesh(sg);else if(!near&&sg.mesh){scene.remove(sg.mesh);sg.mesh=null;}}}
// Thunderstorms: some rain comes with thunder and lightning. Lightning hurts what it hits — and a copper lightning rod pulls it in.
let flash=0;const boltM=new THREE.LineBasicMaterial({color:0xffffff});const BOLTS=[];
function strike(){let x=P.x+(Math.random()-.5)*80,z=P.z+(Math.random()-.5)*80;
  let rod=null,rd=40;for(const r of RODS){const d=Math.hypot(r[0]-x,r[2]-z);if(d<rd&&get(r[0],r[1],r[2])===ID.LIGHTNINGROD){rd=d;rod=r;}}
  let y;if(rod){x=rod[0]+.5;z=rod[2]+.5;y=rod[1]+1;}else{const t=topAt(Math.floor(x),Math.floor(z));y=t?t.y+1:SEA+1;}
  for(const m of MOBS)if(m.kind==="fizzler"&&!m.charged&&Math.hypot(m.g.position.x-x,m.g.position.z-z)<5)fizzCharge(m);
  const pts=[];let cx=x,cz=z;for(let yy=y+60;yy>y;yy-=4){const nx=cx+(Math.random()-.5)*2.5,nz=cz+(Math.random()-.5)*2.5;pts.push(cx,yy,cz,nx,Math.max(y,yy-4),nz);cx=nx;cz=nz;}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pts,3));const L=new THREE.LineSegments(g,boltM);scene.add(L);BOLTS.push({L,t:.35});flash=1;
  const d=Math.hypot(P.x-x,P.z-z);setTimeout(()=>{pop(120,1.6,Math.max(.15,.9-d/90));tone(60,30,1.2,"sawtooth",Math.max(.04,.2-d/400));},Math.min(2500,d*12));
  burstColor(x,y+.3,z,0xffffaa,14);if(d<3&&Math.abs(P.y-y)<4)hurtMe(5,P.x-x+.01,P.z-z,"You were struck by lightning! ⚡");for(const m of MOBS.slice()){const q=m.g.position;if(Math.hypot(q.x-x,q.z-z)<3)hitMob(m,6,q.x-x,q.z-z,true);}}
function stepStorm(dt){for(let i=BOLTS.length-1;i>=0;i--){BOLTS[i].t-=dt;if(BOLTS[i].t<=0){scene.remove(BOLTS[i].L);BOLTS[i].L.geometry.dispose();BOLTS.splice(i,1);}}flash=Math.max(0,flash-dt*3);
  if(DIM||!RAIN.on||!RAIN.storm||RAIN.k<.6)return;RAIN.boltT=(RAIN.boltT||6)-dt;if(RAIN.boltT<=0){RAIN.boltT=4+Math.random()*12;strike();}}
const RODS=[];
// ---- maps: hold a map to see the land around you from above (a treasure map also shows a red ✖) ----
const MAPR=48,mapCv=document.createElement("canvas");mapCv.width=mapCv.height=MAPR*4;const mapG=mapCv.getContext("2d");let mapRow=0,mapC=null;const CSS={};
function colOf(id){if(CSS[id])return CSS[id];const c=avgOf(id);return CSS[id]=[c.r*255|0,c.g*255|0,c.b*255|0];}
function stepMap(){const st=SL[SEL],el=$("#mapv");const on=playing&&st&&(st.id===ID.MAP||st.id===ID.TREASUREMAP)&&!bagOpen();el.classList.toggle("hidden",!on);if(!on){mapC=null;return;}
  if(!mapC||Math.abs(mapC.x-P.x)>8||Math.abs(mapC.z-P.z)>8){mapC={x:Math.floor(P.x),z:Math.floor(P.z)};mapRow=0;}
  const img=mapG.createImageData(MAPR*2*2,2);for(let n=0;n<12&&mapRow<MAPR*2;n++,mapRow++){const wz=mapC.z-MAPR+mapRow;let prevH=null;
    for(let i=0;i<MAPR*2;i++){const wx=mapC.x-MAPR+i,c=CHUNKS.get(ck(Math.floor(wx/CS),Math.floor(wz/CS)));let rgb=[20,16,12];
      if(c){const lx=wx-c.cx*CS,lz=wz-c.cz*CS;for(let y=CH-1;y>0;y--){const b=c.d[I(lx,y,lz)];if(!b||BL[b].plant)continue;if(BL[b].water){let dp=0;while(y-dp>0&&BL[c.d[I(lx,y-dp,lz)]].water)dp++;rgb=[40,80,Math.max(120,220-dp*12)];}
          else{rgb=colOf(b).slice();const nb=c.d[I(lx,y,Math.max(0,lz-1))];const sh=lz>0&&nb&&!BL[nb].plant?1.15:.95;rgb=rgb.map(v=>Math.min(255,v*sh));}break;}}
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){const o=((b)*MAPR*4+i*2+a)*4;img.data[o]=rgb[0];img.data[o+1]=rgb[1];img.data[o+2]=rgb[2];img.data[o+3]=255;}}
    mapG.putImageData(img,0,mapRow*2);}
  const cv=$("#mapc"),g=cv.getContext("2d");g.drawImage(mapCv,0,0);const sx=(P.x-mapC.x+MAPR)*2,sz=(P.z-mapC.z+MAPR)*2;
  g.save();g.translate(sx,sz);g.rotate(-P.yaw);g.fillStyle="#fff";g.strokeStyle="#000";g.beginPath();g.moveTo(0,-7);g.lineTo(5,6);g.lineTo(0,3);g.lineTo(-5,6);g.closePath();g.fill();g.stroke();g.restore();
  let note="";if(st.id===ID.TREASUREMAP&&st.t){const tx=(st.t.x-mapC.x+MAPR)*2,tz=(st.t.z-mapC.z+MAPR)*2,d=Math.hypot(st.t.x-P.x,st.t.z-P.z);
    if(tx>=0&&tz>=0&&tx<MAPR*4&&tz<MAPR*4){g.strokeStyle="#d01010";g.lineWidth=3;g.beginPath();g.moveTo(tx-5,tz-5);g.lineTo(tx+5,tz+5);g.moveTo(tx+5,tz-5);g.lineTo(tx-5,tz+5);g.stroke();g.lineWidth=1;}
    const ang=Math.atan2(st.t.x-P.x,-(st.t.z-P.z)),dirs=["north","north-east","east","south-east","south","south-west","west","north-west"];note=d<2?"✖ Dig here!":`✖ ${Math.round(d)} blocks ${dirs[((Math.round(ang/(Math.PI/4))%8)+8)%8]}`;}
  else if(st.id===ID.TREASUREMAP)note="This map is too smudged to read.";$("#mapn").textContent=note;}
// ---- potion effects that hurt: poison (never below half a heart) and slowness ----
function hexMe(){if(!survival()||ME.dead)return;ME.fx=ME.fx||{};if(Math.random()<.5){ME.fx.poison=8;toast("🤢 Poisoned! (Milk cures it.)",1500);}else{ME.fx.slow=10;toast("🐌 Slowed down!",1500);}fxHud();burstColor(P.x,P.y+1.2,P.z,0x7a3aa0,14);}
// ---- tridents: hold right click and let go to throw — it comes back to you ----
const TRIDS=[];const tridM=new THREE.MeshBasicMaterial({color:0x6ad0d0});
function throwTrident(power){const st=SL[SEL];if(!st||st.id!==ID.TRIDENT)return;wearHeld();if(!SL[SEL])return;SL[SEL]=null;hud();const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));
  const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1.1),tridM);m.position.set(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.6);scene.add(m);TRIDS.push({m,v:d.multiplyScalar(16+16*power),st,slot:SEL,state:"fly",t:0,dmg:Math.round(5+5*power)});pop(1100,.2,.3);swing=.7;}
function tridBack(T2){scene.remove(T2.m);const i=TRIDS.indexOf(T2);if(i>=0)TRIDS.splice(i,1);const occ=SL[T2.slot];SL[T2.slot]=T2.st;if(occ&&addTo(SL,ALLI.filter(i=>i!==T2.slot),occ))toast("Your inventory is full!",1500);hud();pop(1500,.1,.2);}
function stepTrids(dt){for(const T2 of TRIDS.slice()){const p=T2.m.position;T2.t+=dt;
    if(T2.state==="fly"){T2.v.y-=9*dt;p.addScaledVector(T2.v,dt);T2.m.lookAt(p.clone().add(T2.v));for(const o of MOBS){const q=o.g.position;if(Math.abs(p.x-q.x)<o.K.hw+.25&&Math.abs(p.z-q.z)<o.K.hw+.25&&p.y>q.y&&p.y<q.y+o.K.h+.2){hitMob(o,T2.dmg,T2.v.x,T2.v.z);T2.state="back";T2.t=0;pop(700,.12,.35);break;}}
      if(solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))&&T2.state==="fly"){T2.state="stuck";T2.t=0;}if(T2.t>1.4)T2.state="back";}
    else if(T2.state==="stuck"){if(T2.t>.9){T2.state="back";T2.t=0;}}
    else{const me=new THREE.Vector3(P.x,P.y+1.2,P.z),d=me.sub(p);if(d.length()<1||ME.dead){tridBack(T2);continue;}p.addScaledVector(d.normalize(),Math.min(d.length(),dt*26));T2.m.lookAt(new THREE.Vector3(P.x,P.y+1.2,P.z));}}}
// ---- the Hex witch: keeps her distance and throws potions; drinks one to heal when she's hurt ----
function witchBrain(m,dt,dx,dz,dist){const p=m.g.position;if(m.hp<m.K.hp/2&&!m.drank){m.drank=1;m.hp=Math.min(m.K.hp,m.hp+12);burstColor(p.x,p.y+2,p.z,0xff70c0,12);tone(500,700,.3,"sine",.05);}
  if(!survival()||ME.dead||!MONSTERS||dist>18||(ME.fx&&ME.fx.invis>0&&dist>2.5))return null;const l=dist||1;m.yaw=Math.atan2(-dx,-dz);
  if(m.cool<=0&&dist<14){const from=new THREE.Vector3(p.x,p.y+1.8,p.z),me=new THREE.Vector3(P.x,P.y+1.2,P.z);if(canSee(from,me)){m.cool=3+Math.random()*1.5;throwIt("hex",from,me,null,m);tone(300,600,.25,"triangle",.05);}}
  const s=dist<6?-1.4:dist>10?1.6:0;return [dx/l*s,dz/l*s];}
// ---- the redstone tick (10 times a second) ----
let rsT=0;
function rsTick(dt){rsT-=dt;if(rsT>0)return;rsT=.1;const pre=WPRE[DIM],now=Date.now(),src=[],wires={},cons=[],reps=[];
  for(const k in RS){if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;if(!CHUNKS.has(ck(Math.floor(RS[k][0]/CS),Math.floor(RS[k][2]/CS))))continue;const [x,y,z]=RS[k],b=get(x,y,z),B=BL[b];if(!B||!B.rs){delete RS[k];continue;}
    // pressure plates press when someone stands on them; buttons spring back
    if(B.shape==="plate"){const on=standOn(x,y,z);if(on&&!B.on){set(x,y,z,ID.PRESSUREPLATEPRESSED);pop(500,.06,.2);}else if(!on&&B.on&&(META[k]&&META[k].t||0)<now){set(x,y,z,ID.PRESSUREPLATE);pop(400,.06,.15);}if(on)META[k]={t:now+500};}
    if(b===ID.STONEBUTTONPRESSED&&(META[k]&&META[k].t||0)<now){set(x,y,z,ID.STONEBUTTON);pop(450,.05,.15);}
    const B2=BL[get(x,y,z)];if(b===ID.OBSERVER||b===ID.OBSERVERON){obsStep(x,y,z,k,get(x,y,z),src);continue;}if(B2.shape==="rep"){reps.push([x,y,z,k]);if(B2.on)src.push([x,y,z,(META[k]||{}).f||0]);}else if(B2.src)src.push([x,y,z]);else if(B2.shape==="wire")wires[k]=[x,y,z];else if(!(B2.shape==="door"&&B2.top))cons.push([x,y,z,k]);}
  // spread power along the wire
  const pw={},q=[];const nb=(x,y,z)=>[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]].map(([a,b,c])=>[x+a,y+b,z+c]);
  for(const [x,y,z,f,to] of src)for(const [a,b,c] of (to?[to]:f===undefined?nb(x,y,z):[[x+FENCEDIR[f][0],y,z+FENCEDIR[f][1]]])){const kk=pk(a,b,c);if(wires[kk]&&!(pw[kk]>=15)){pw[kk]=15;q.push([a,b,c,15]);}}
  for(let i=0;i<q.length;i++){const [x,y,z,l]=q[i];if(l<=1)continue;for(const [dx,dz] of FENCEDIR)for(const dy of [0,1,-1]){const kk=pk(x+dx,y+dy,z+dz);if(wires[kk]&&!(pw[kk]>=l-1)){pw[kk]=l-1;q.push([x+dx,y+dy,z+dz,l-1]);}}}
  for(const kk in wires){const v=pw[kk]||0;if((WPOW[kk]||0)>0!==(v>0)){const [x,,z]=wires[kk];const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}if(v)WPOW[kk]=v;else delete WPOW[kk];}
  // switch the things next to power
  const repTo=(a,b,c,x,z)=>{const f=(META[pk(a,b,c)]||{}).f||0;return a+FENCEDIR[f][0]===x&&c+FENCEDIR[f][1]===z;};
  const powered=(x,y,z)=>nb(x,y,z).some(([a,b,c])=>{const id=get(a,b,c);if(id===ID.OBSERVERON)return obsBackIs(a,b,c,x,y,z);if(BL[id]&&BL[id].shape==="rep")return !!BL[id].on&&b===y&&repTo(a,b,c,x,z);return (BL[id]&&BL[id].src)||(isWire(id)&&(pw[pk(a,b,c)]||0)>0);});
  // repeaters: power from behind comes out of the front after 1–4 ticks (right-click to change)
  for(const [x,y,z,k] of reps){const M=META[k]||(META[k]={f:0,d:1}),[fx,fz]=FENCEDIR[M.f||0],bx=x-fx,bz=z-fz,bid=get(bx,y,bz),Bb=BL[bid];
    const inp=Bb&&Bb.shape==="rep"?(!!Bb.on&&repTo(bx,y,bz,x,z)):(!!(Bb&&Bb.src)||(isWire(bid)&&(pw[pk(bx,y,bz)]||0)>0)),on=!!BL[get(x,y,z)].on;
    if(inp!==on){M.p=(M.p===undefined?(M.d||1):M.p)-1;if(M.p<=0){delete M.p;set(x,y,z,inp?ID.REPEATERON:ID.REPEATER);}}else delete M.p;}
  const next=new Set();for(const [x,y,z,k] of cons){const on=powered(x,y,z)||(BL[get(x,y,z)].shape==="door"&&powered(x,y+1,z));if(on)next.add(k);const was=POWERED.has(k);if(on===was)continue;rsSwitch(x,y,z,k,on);}POWERED=next;}
function standOn(x,y,z){if(Math.floor(P.x)===x&&Math.floor(P.z)===z&&Math.abs(P.y-y)<.6&&!ME.dead)return true;return MOBS.some(m=>{const q=m.g.position;return Math.floor(q.x)===x&&Math.floor(q.z)===z&&Math.abs(q.y-y)<.6;});}
function rsSwitch(x,y,z,k,on){const b=get(x,y,z),B=BL[b];if(b===ID.COPPERBULB||b===ID.COPPERBULBLIT){if(on){set(x,y,z,b===ID.COPPERBULB?ID.COPPERBULBLIT:ID.COPPERBULB);pop(1400,.05,.15);}return;}
  if(b===ID.REDSTONELAMP&&on)set(x,y,z,ID.REDSTONELAMPLIT);else if(b===ID.REDSTONELAMPLIT&&!on)set(x,y,z,ID.REDSTONELAMP);
  else if(b===ID.TNT&&on){set(x,y,z,0);lightTNT(x,y,z,4);}
  else if((B.shape==="gate"||B.shape==="trap")&&!!B.open!==on)useBlock({x,y,z,b,n:[0,1,0]});
  else if(B.shape==="door"&&!!B.open!==on){useBlock({x,y,z,b,n:[0,1,0]});}
  else if(b===ID.NOTEBLOCK&&on)playNote(x,y,z);
  else if(B.piston){if(on)pistonOut(x,y,z,k);else pistonIn(x,y,z,k);}
  else if(b===ID.DISPENSER&&on)dispense(x,y,z,k);}
// note blocks: right-click to change the note (25 notes), power or a click plays it; the block underneath picks the instrument
function playNote(x,y,z){const n=(META[pk(x,y,z)]||{}).n||0,f=185*Math.pow(2,n/12),u=get(x,y-1,z),U=BL[u]?BL[u].n:"";
  const type=/Plank|Log|wood/i.test(U)?"triangle":/Stone|Cobble|brick/i.test(U)?"square":/Glass/.test(U)?"sine":/Gold|Iron|Copper/.test(U)?"bell":/Sand|Gravel/.test(U)?"click":"sine";
  if(type==="click")pop(2500,.08,.3);else if(type==="bell"){tone(f*2,f*2,.9,"sine",.08);tone(f*4.2,f*4.2,.5,"sine",.03);}else tone(f,f,.45,type,type==="square"?.04:.09);
  burstColor(x+.5,y+1.2,z+.5,new THREE.Color().setHSL(n/24,.9,.55).getHex(),2);}
// pistons push up to 12 blocks (and you); sticky pistons pull the block back
const IMMOVABLE=()=>new Set([ID.SHELLBOX,ID.ARMOURSTAND,ID.ITEMFRAME,ID.BARREL,ID.SMOKER,ID.BLASTFURNACE,ID.STARCHEST,ID.VAULT,ID.VAULTOPEN,ID.WINDCAGE,ID.DISPENSER,ID.ANVIL,ID.BEDROCK,ID.OBSIDIAN,ID.PISTONHEAD,ID.PORTAL,ID.SKYPORTAL,ID.CHEST,ID.FURNACE,ID.ENCHANTINGTABLE,ID.BREWINGSTAND,ID.JUKEBOX]);
const movable=id=>!IMMOVABLE().has(id)&&BL[id].hard!==Infinity&&!(BL[id].piston);
const soft=id=>!id||BL[id].plant||BL[id].water;
function pistonOut(x,y,z,k){const m=META[k]||(META[k]={f:4});if(m.ext)return;const d=DIR6[m.f||0],cells=[];let cx=x+d[0],cy=y+d[1],cz=z+d[2];
  for(let i=0;i<13;i++){const id=get(cx,cy,cz);if(soft(id))break;if(!movable(id)||i===12)return;cells.push([cx,cy,cz,id]);cx+=d[0];cy+=d[1];cz+=d[2];}
  for(let i=cells.length-1;i>=0;i--){const [a,b,c,id]=cells[i];set(a+d[0],b+d[1],c+d[2],id);}
  const hx=x+d[0],hy=y+d[1],hz=z+d[2];META[pk(hx,hy,hz)]={f:m.f||0};set(hx,hy,hz,ID.PISTONHEAD);m.ext=true;pop(300,.15,.3);
  // push you along too
  for(const [a,b,c] of [[hx,hy,hz],...cells.map(q=>[q[0]+d[0],q[1]+d[1],q[2]+d[2]])])if(a+1>P.x-HW&&a<P.x+HW&&c+1>P.z-HW&&c<P.z+HW&&b+1>P.y&&b<P.y+PH){P.x+=d[0];P.y+=d[1]>0?1.01:d[1];P.z+=d[2];break;}
  for(const mo of MOBS){const q=mo.g.position;for(const [a,b,c] of [[hx,hy,hz],...cells.map(q2=>[q2[0]+d[0],q2[1]+d[1],q2[2]+d[2]])])if(Math.floor(q.x)===a&&Math.floor(q.z)===c&&Math.floor(q.y+.2)===b){q.x+=d[0];q.y+=Math.max(0,d[1]);q.z+=d[2];break;}}saveSoon();}
function pistonIn(x,y,z,k){const m=META[k];if(!m||!m.ext)return;const d=DIR6[m.f||0],hx=x+d[0],hy=y+d[1],hz=z+d[2];m.ext=false;if(get(hx,hy,hz)===ID.PISTONHEAD)set(hx,hy,hz,0);
  if(BL[get(x,y,z)].piston===2){const id=get(hx+d[0],hy+d[1],hz+d[2]);if(id&&!soft(id)&&movable(id)){set(hx+d[0],hy+d[1],hz+d[2],0);set(hx,hy,hz,id);}}pop(260,.12,.25);saveSoon();}
// Gliding: wear the Glider (it goes where a chestplate goes), jump off something high and press Space. Look down to speed up, up to slow down.
// A firework rocket while gliding makes you zoom forward.
let boost=0;
function glideStep(dt){const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));
  P.gs=(P.gs||8)+(-Math.sin(P.pitch)*16-2.2)*dt;if(boost>0){boost-=dt;P.gs+=30*dt;}P.gs=Math.max(3,Math.min(boost>0?34:26,P.gs));
  P.vx=d.x*P.gs;P.vz=d.z*P.gs;P.vy=d.y*P.gs-2.4;ME.peak=null;if(boost>0&&Math.random()<dt*30)burstColor(P.x,P.y+.4,P.z,0xffd080,1);}
// Fireworks: right-click the ground to launch one — it shoots up and bursts into colours. While gliding it gives you a boost.
const ROCKETS=[];
function launchFirework(x,y,z){fxSend("fw",x,y,z,0);const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.4,.12),new THREE.MeshBasicMaterial({color:0xd03030}));m.position.set(x,y,z);scene.add(m);ROCKETS.push({m,v:new THREE.Vector3((Math.random()-.5),18+Math.random()*4,(Math.random()-.5)),t:1.1+Math.random()*.5,c:[0xff4060,0x40a0ff,0x60ff60,0xffd040,0xd060ff,0xffffff][Math.floor(Math.random()*6)]});pop(3000,.5,.2);}
function stepRockets(dt){for(let i=ROCKETS.length-1;i>=0;i--){const r=ROCKETS[i],p=r.m.position;r.t-=dt;r.v.y-=4*dt;p.addScaledVector(r.v,dt);if(Math.random()<dt*40)burstColor(p.x,p.y-.2,p.z,0xffc060,1);
    if(r.t<=0){scene.remove(r.m);ROCKETS.splice(i,1);const c=new THREE.Color(r.c);for(let k=0;k<70;k++){const v=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(6+Math.random()*3);
        const b=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:k%5?c:new THREE.Color(0xffffff),fog:false}));b.position.copy(p);scene.add(b);BITS.push({m:b,v,t:1+Math.random()*.6,fw:true});}
      const d=Math.hypot(P.x-p.x,P.y-p.y,P.z-p.z);setTimeout(()=>{pop(600,.6,Math.max(.1,.7-d/120));setTimeout(()=>pop(5000,.4,.08),200);},Math.min(800,d*6));}}}
// Campfires: cosy light; right-click with raw food to cook it (four at a time). Don't stand in it!
const CAMP={};const SMOKE=[];
function campUse(t,k){const id=heldId(),out=SMELT[id];if(!out||!BL[id].food){toast("Right-click a campfire with raw food to cook it.",1800);return;}const c=CAMP[k]||(CAMP[k]={x:t.x,y:t.y,z:t.z,q:[]});
  if(c.q.length>=4){toast("The campfire is full — wait a moment.",1400);return;}c.q.push({id:out,t:8});takeHeld(1);pop(900,.2,.15);}
function stepCamps(dt){for(const k in CAMP){const c=CAMP[k];if((/^[ns]/.test(k)?k[0]:"")!==WPRE[DIM])continue;if(get(c.x,c.y,c.z)!==ID.CAMPFIRE){delete CAMP[k];continue;}
    for(let i=c.q.length-1;i>=0;i--){c.q[i].t-=dt;if(c.q[i].t<=0){give(c.q[i].id,1);if(MODE==="creative")addTo(SL,ALLI,{id:c.q[i].id,n:1});c.q.splice(i,1);pop(1200,.15,.15);toast("Cooked! 🍖",900);addXp(1,c.x+.5,c.y+.5,c.z+.5);}}}
  if(Math.random()<dt*6){const cx=Math.floor(P.x/CS),cz=Math.floor(P.z/CS);for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const ch=CHUNKS.get(ck(a,b));if(!ch||!ch.lights)continue;for(const L of ch.lights)if(get(L[0],L[1],L[2])===ID.CAMPFIRE&&Math.random()<.5){
      const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:0x8a8a8a,transparent:true,opacity:.6}));m.scale.setScalar(2);m.position.set(L[0]+.3+Math.random()*.4,L[1]+.5,L[2]+.3+Math.random()*.4);scene.add(m);SMOKE.push({m,t:3});if(Math.random()<.5)burstColor(L[0]+.5,L[1]+.4,L[2]+.5,0xff9020,1);}}}
  for(let i=SMOKE.length-1;i>=0;i--){const sm=SMOKE[i];sm.t-=dt;sm.m.position.y+=dt*1.3;sm.m.position.x+=Math.sin(sm.t*2)*dt*.2;sm.m.material.opacity=Math.max(0,sm.t/3*.6);sm.m.scale.setScalar(2+(3-sm.t));if(sm.t<=0){scene.remove(sm.m);SMOKE.splice(i,1);}}
  if(get(Math.floor(P.x),Math.floor(P.y+.1),Math.floor(P.z))===ID.CAMPFIRE&&!(ME.fx&&ME.fx.fireres>0)){ME.campT=(ME.campT||0)-dt;if(ME.campT<=0){ME.campT=1;hurtMe(1,undefined,undefined,"Ouch — the campfire is hot!");}}}
// Babies: feed two grown-up animals of the same kind their favourite food and they make a baby, which grows up in a few minutes.
const BREED=()=>({llama:[ID.HAYBALE],cow:[ID.WHEAT],sheep:[ID.WHEAT],goat:[ID.WHEAT],pig:[ID.APPLE,ID.MELONSLICE],chicken:[ID.SEEDS],rabbit:[ID.YELLOWFLOWER],horse:[ID.APPLE,ID.SUGAR],camel:[ID.CACTUS,ID.SUGARCANE],strider:[ID.CRIMSONWART],
  wolf:[ID.RAWBEEF,ID.STEAK,ID.RAWPORK,ID.COOKEDPORK],cat:[ID.RAWFISH,ID.COOKEDFISH],panda:[ID.BAMBOO],frog:[ID.SLIMEBALL],bee:[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER],turtle:[ID.SEEDS],fox:[ID.APPLE]});
function tryBreed(m,id){const L=BREED()[m.kind];if(!L||!L.includes(id)||m.baby>0)return false;if((m.K.wolf||m.K.pet||m.K.horse)&&!m.tamed)return false;if(m.K.wolf&&m.hp<m.K.hp)return false;
  if((m.breedCD||0)>Date.now()){toast("They need a rest before another baby.",1300);return true;}if(survival())takeHeld(1);m.love=30;burstColor(m.g.position.x,m.g.position.y+m.K.h,m.g.position.z,0xff4080,8);tone(900,1300,.2,"sine",.05);return true;}
function loveStep(m,dt){if(!(m.love>0))return null;m.love-=dt;if(Math.random()<dt*3)burstColor(m.g.position.x,m.g.position.y+m.K.h+.2,m.g.position.z,0xff4080,1);
  const o=MOBS.find(q=>q!==m&&q.kind===m.kind&&q.love>0);if(!o)return null;const p=m.g.position,q=o.g.position,dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;
  if(l<m.K.hw*2+.6){m.love=o.love=0;m.breedCD=o.breedCD=Date.now()+60000;const b=addMob(m.kind,(p.x+q.x)/2,Math.max(p.y,q.y)+.1,(p.z+q.z)/2);b.baby=240;b.g.scale.setScalar(.5);b.hp=Math.ceil(b.K.hp/2);
    if(m.tamed){b.tamed=true;if(b.g.userData.collar)b.g.userData.collar.visible=true;}burstColor(b.g.position.x,b.g.position.y+.5,b.g.position.z,0xff4080,16);addXp(1+Math.floor(Math.random()*6),b.g.position.x,b.g.position.y,b.g.position.z);toast(`A baby ${m.K.name.toLowerCase()}! 💕`,1600);return [0,0];}
  return [dx/l*m.K.speed*1.6,dz/l*m.K.speed*1.6];}
function enchantHtml(){const T=ENT[WIN.key],os=offers();return `<div class="lbl">Enchanting table${T.shelves?` · ${T.shelves} bookshelves`:""} · your level: ${ME.lvl||0}</div><div class="ench"><div class="eslots">${slotHtml("en",0,T.s[0],"","🗡")}${slotHtml("en",1,T.s[1],"","🔷")}</div>
  <div class="eopts">${[0,1,2].map(i=>{const o=os[i];if(!o)return `<div class="eopt no">${i===1&&T.s[0]&&T.s[0].e&&T.s[0].id!==ID.ENCHANTEDBOOK?"✨ Fully enchanted — everything is at its top level":"—"}</div>`;const ok=MODE==="creative"||(ME.lvl||0)>=o.lv&&T.s[1]&&T.s[1].n>=o.cost;
    return `<div class="eopt ${ok?"":"no"}" data-en="${i}"><b>${o.lv}</b><span>${ENCH[o.k][0]} ${ENCH[o.k][1]>1?ROMAN[o.l]:""}…</span><em>${o.cost} lapis</em></div>`;}).join("")}</div></div>`;}
// ---------------- 2026-12-01 v8: minecarts ----------------
// Rails join up by themselves and turn corners. Right-click a rail with a minecart to put it on, right-click the cart to get in,
// W pushes you along, gold rails speed you up, Shift gets out. Carts roll up and down one-block steps.
const CARTS=[];const cartMat=new THREE.MeshBasicMaterial({color:0x8a8a8a}),cartIn=new THREE.MeshBasicMaterial({color:0x3a3a3a});
const DIRV=FENCEDIR;
function cartMesh(){const g=new THREE.Group();const bx=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);};
  bx(.9,.08,1.1,cartIn,0,.18,0);bx(.08,.5,1.1,cartMat,-.45,.4,0);bx(.08,.5,1.1,cartMat,.45,.4,0);bx(.98,.5,.08,cartMat,0,.4,-.55);bx(.98,.5,.08,cartMat,0,.4,.55);
  for(const [x,z] of [[-.4,-.35],[.4,-.35],[-.4,.35],[.4,.35]])bx(.08,.22,.22,cartIn,x,.12,z);scene.add(g);return g;}
function addCart(x,y,z){const [a,b]=railConn(x,y,z);const c={g:cartMesh(),cx:x,cy:y,cz:z,from:a,to:b,s:0,v:0,y:y,hp:3};CARTS.push(c);placeCartMesh(c);return c;}
function removeCart(c){scene.remove(c.g);const i=CARTS.indexOf(c);if(i>=0)CARTS.splice(i,1);if(P.ride&&P.ride.c===c)P.ride=null;}
const cartData=c=>({x:c.cx,y:c.cy,z:c.cz,uid:c.uid,...(c.name?{name:c.name}:{})});
function loadCart(d){if(d&&Number.isFinite(d.x)){const c=addCart(d.x,d.y,d.z);if(d.uid)c.uid=d.uid;if(d.name)vehName(c,d.name);return c;}}
function hitCart(c){c.hp--;burstColor(c.g.position.x,c.g.position.y+.4,c.g.position.z,0x999999,6);pop(900,.1,.3);if(c.hp<=0){removeCart(c);if(survival())give(ID.MINECART,1);saveSoon();}}
function placeCartMesh(c){const [fx,fz]=DIRV[c.from],[tx,tz]=DIRV[c.to];const s=c.s;const ox=s<0?fx*-s:tx*s,oz=s<0?fz*-s:tz*s;c.g.position.set(c.cx+.5+ox,c.y+.06,c.cz+.5+oz);
  const [hx,hz]=s<0?[-fx,-fz]:[tx,tz];c.g.rotation.y=Math.atan2(-hx,-hz);}
function placeCart(){const t=target;if(!t||!isRail(t.b))return false;if(CARTS.some(c=>c.cx===t.x&&c.cy===t.y&&c.cz===t.z))return true;addCart(t.x,t.y,t.z);takeHeld(1);pop(900,.15,.3);swing=1;saveSoon();return true;}
function stepCarts(dt){for(const c of CARTS){if(c.netRider)continue;const ridden=P.ride&&P.ride.c===c;if(!isRail(get(c.cx,c.cy,c.cz))){removeCart(c);if(survival())give(ID.MINECART,1);continue;}
    const B=BL[get(c.cx,c.cy,c.cz)];
    if(ridden&&keys.KeyW){const hd=c.s<0?[-DIRV[c.from][0],-DIRV[c.from][1]]:DIRV[c.to];const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),dot=fx*hd[0]+fz*hd[1];c.v+=(dot>=0?1:-1)*4*dt;}
    if(B.boost){const sg=c.v<0?-1:1;c.v+=sg*10*dt;}
    c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),(B.boost?0:.35)*dt);c.v=Math.max(-9,Math.min(9,c.v));
    if(c.v<0){[c.from,c.to]=[c.to,c.from];c.s=-c.s;c.v=-c.v;}
    c.s+=c.v*dt;
    if(c.s>=.5){const [dx,dz]=DIRV[c.to],nx=c.cx+dx,nz=c.cz+dz,ny=railAt(nx,c.cy,nz);
      if(ny===null){c.s=.5;c.v=0;}
      else{if(ny<c.cy)c.v+=1.5;if(ny>c.cy)c.v=Math.max(1.2,c.v-1.5);c.cx=nx;c.cz=nz;c.cy=ny;const back=(c.to+2)%4,[a,b]=railConn(nx,ny,nz);c.from=back;c.to=a===back?b:b===back?a:(back+2)%4;c.s-=1;
        if(ridden||c.v>2)pop(260,.06,.08);}}
    c.y+=(c.cy-c.y)*Math.min(1,dt*10);placeCartMesh(c);
    // a moving cart knocks creatures aside
    if(c.v>3)for(const m of MOBS)if(m.g.position.distanceTo(c.g.position)<.9&&!(P.ride&&P.ride.m===m)){hitMob(m,3,m.g.position.x-c.g.position.x,m.g.position.z-c.g.position.z);}}}
// ---------------- the jukebox: put a music disc in and it plays one of our own little songs (parrots dance to it) ----------------
const TUNES=[[[0,1],[4,1],[7,1],[12,2],[11,1],[7,1],[4,2],[5,1],[9,1],[12,1],[14,2],[12,1],[9,1],[7,3],[0,1],[4,1],[7,1],[9,2],[7,1],[4,1],[2,2],[4,1],[0,4]],
 [[7,.5],[7,.5],[9,1],[7,1],[12,1],[11,2],[7,.5],[7,.5],[9,1],[7,1],[14,1],[12,2],[7,.5],[7,.5],[19,1],[16,1],[12,1],[11,1],[9,2],[17,.5],[17,.5],[16,1],[12,1],[14,1],[12,3]],
 [[12,1.5],[10,.5],[8,1],[7,1],[5,1],[7,1],[8,2],[3,1],[5,1],[7,2],[8,1],[10,1],[12,1],[15,1],[14,2],[12,1],[10,1],[8,1],[7,1],[5,1],[3,1],[5,1],[7,4]]];
const JUKE={k:null,x:0,y:0,z:0,gain:null,timer:0,n:0};
function useJukebox(t,k){if(JUKE.k===k){stopMusic();give(ID.MUSICDISC,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.MUSICDISC,n:1});toast("The disc pops out.",1200);return;}
  if(heldId()!==ID.MUSICDISC){toast("Put a music disc in (right-click holding one).",1800);return;}if(JUKE.k)stopMusic();takeHeld(1);Object.assign(JUKE,{k,x:t.x+.5,y:t.y+.5,z:t.z+.5});JUKE.n=(JUKE.n+1)%TUNES.length;playTune();toast(`♪ Now playing: Blockwild song ${JUKE.n+1}`,2200);}
function playTune(){if(!AC||!JUKE.k)return;if(AC.state==="suspended")AC.resume();const g=AC.createGain();g.gain.value=0;g.connect(AC.destination);JUKE.gain=g;let t=AC.currentTime+.05;const beat=.26;
  for(const [n,d] of TUNES[JUKE.n]){const f=392*Math.pow(2,n/12);for(const [mul,type,v] of [[1,"triangle",.9],[2,"sine",.25]]){const o=AC.createOscillator(),e=AC.createGain();o.type=type;o.frequency.value=f*mul;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.02);e.gain.exponentialRampToValueAtTime(.001,t+d*beat*.95);o.connect(e);e.connect(g);o.start(t);o.stop(t+d*beat);}
    if(Math.random()<.5){const o=AC.createOscillator(),e=AC.createGain();o.type="sine";o.frequency.value=f/2;e.gain.setValueAtTime(.4,t);e.gain.exponentialRampToValueAtTime(.001,t+d*beat);o.connect(e);e.connect(g);o.start(t);o.stop(t+d*beat);}t+=d*beat;}
  clearTimeout(JUKE.timer);JUKE.timer=setTimeout(()=>{if(JUKE.k&&JUKE.gain===g){g.disconnect();playTune();}},(t-AC.currentTime+.8)*1000);}
function stopMusic(){clearTimeout(JUKE.timer);if(JUKE.gain){try{JUKE.gain.disconnect();}catch(e){}}JUKE.gain=null;JUKE.k=null;}
function stepMusic(){if(!JUKE.gain)return;const d=Math.hypot(P.x-JUKE.x,P.y-JUKE.y,P.z-JUKE.z);JUKE.gain.gain.value=Math.max(0,1-d/28)*.13;
  if(Math.random()<.05&&d<20)burstColor(JUKE.x+(Math.random()-.5),JUKE.y+.8,JUKE.z+(Math.random()-.5),[0xff5080,0x50a0ff,0x60e060,0xffd040][Math.floor(Math.random()*4)],1);}
// ---------------- Underworld creatures: Ember imps fly and throw fireballs, Magma hoppers bounce at you ----------------
const FIRE=[];const fireG=new THREE.BoxGeometry(.3,.3,.3),fireM=new THREE.MeshBasicMaterial({color:0xff8020});
function fireball(from,to,col){const d=to.clone().sub(from).normalize().multiplyScalar(col?14:11);const m=new THREE.Mesh(fireG,col?new THREE.MeshBasicMaterial({color:col}):fireM);m.position.copy(from);scene.add(m);FIRE.push({m,v:d,t:5});pop(500,.3,.25);}
function stepFire(dt){for(let i=FIRE.length-1;i>=0;i--){const f=FIRE[i],p=f.m.position;f.t-=dt;p.addScaledVector(f.v,dt);f.m.rotation.x+=dt*6;f.m.rotation.y+=dt*5;if(Math.random()<dt*25)burstColor(p.x,p.y,p.z,0xff6010,1);
    let end=f.t<=0;if(solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))){end=true;burstColor(p.x,p.y,p.z,0xff8020,10);pop(300,.3,.3);}
    else if(Math.abs(p.x-P.x)<.5&&Math.abs(p.z-P.z)<.5&&p.y>P.y-.2&&p.y<P.y+PH){hurtMe(3,f.v.x,f.v.z,"An Ember imp's fireball got you.");end=true;burstColor(p.x,p.y,p.z,0xff8020,10);}
    if(end){scene.remove(f.m);FIRE.splice(i,1);}}}
function impBrain(m,dt,dx,dz,dist){const p=m.g.position;const flap=Math.sin(performance.now()/70)*.6;m.g.userData.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(.4+flap));
  const hunting=!K_off()&&dist<26&&!ME.dead;m.wy=((hunting?P.y+2.5:p.y)+Math.sin(performance.now()/900+m.t)*1.2-p.y)*1.5;if(!hunting){if(m.t<=0){m.t=3;const a=Math.random()*6.283;m.wx=Math.cos(a);m.wz=Math.sin(a);}return [m.wx||0,m.wz||0];}
  const l=dist||1;m.yaw=Math.atan2(-dx,-dz);if(m.cool<=0&&dist<20){const from=new THREE.Vector3(p.x,p.y+.5,p.z),me=new THREE.Vector3(P.x,P.y+1.2,P.z);if(canSee(from,me)){m.cool=3.6+Math.random();fireball(from,me);}}
  const s=dist<7?-1.5:dist>11?2.2:0;return [dx/l*s+(-dz/l)*Math.sin(performance.now()/1200),dz/l*s+(dx/l)*Math.sin(performance.now()/1200)];}
const K_off=()=>!MONSTERS||!survival();
function striderSpawn(){if(Math.random()>.15||MOBS.filter(m=>m.kind==="strider"&&!m.tamed).length>=4)return;for(let k=0;k<10;k++){const a=Math.random()*6.283,r=14+Math.random()*20,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
  for(let y=34;y>20;y--)if(get(x,y,z)===ID.LAVA&&!get(x,y+1,z)&&!get(x,y+2,z)){addMob("strider",x+.5,y-.3,z+.5);return;}}}
function underSpawn(){striderSpawn();if(K_off())return;const mons=MOBS.filter(m=>!m.K.animal).length;if(mons>=5||Math.random()>.3)return;
  for(let k=0;k<8;k++){const a=Math.random()*6.283,r=14+Math.random()*16,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
    for(let y=Math.floor(P.y)+6;y>Math.floor(P.y)-8;y--){if(!solid(get(x,y-1,z))||get(x,y,z)||get(x,y+1,z))continue;if(nearLight(x,y,z,6))break;
      const rx=Math.floor(x/112),rz=Math.floor(z/112),f=fortIn(rx,rz),inFort=f&&x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1;
      const kind=inFort?(Math.random()<.6?"archer":"hopper"):["imp","hopper","hopper","imp","walker"][Math.floor(Math.random()*5)];addMob(kind,x+.5,kind==="imp"?y+3:y,z+.5);return;}}}
// ---------------- 2026-12-01 v8: portals to the Underworld ----------------
// Make a hollow frame of obsidian (any size from 2×3 inside), light the inside with flint and steel, step in and wait.
const PORTALS={0:[],1:[],2:[]},HIVE={};let STASH={0:null,1:null,2:null};
function lightPortal(x,y,z){if(get(x,y,z))return false;
  for(const ax of [0,2]){const seen=new Set([x+","+y+","+z]),list=[[x,y,z]];let ok=true;for(let i=0;i<list.length&&ok;i++){const [cx,cy,cz]=list[i];
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+(ax===0?dx:0),nz=cz+(ax===2?dx:0),ny=cy+dy,b=get(nx,ny,nz),k=nx+","+ny+","+nz;if(b===ID.OBSIDIAN||seen.has(k))continue;if(b){ok=false;break;}seen.add(k);list.push([nx,ny,nz]);if(list.length>40){ok=false;break;}}}
    if(ok&&list.length>=6){list.forEach(([a,b,c])=>set(a,b,c,ID.PORTAL));const lo=list.reduce((m,q)=>q[1]<m[1]?q:m);PORTALS[DIM].push({x:lo[0],y:lo[1],z:lo[2]});pop(300,1.2,.4);tone(120,320,1.2,"sine",.08);burstColor(x+.5,y+1,z+.5,0xa040ff,20);saveSoon();return true;}}
  return false;}
function portalOut(x,y,z){const list=[[x,y,z]];set(x,y,z,0);for(let i=0;i<list.length&&i<60;i++){const [a,b,c]=list[i];for(const [dx,dy,dz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(get(a+dx,b+dy,c+dz)===ID.PORTAL){set(a+dx,b+dy,c+dz,0);list.push([a+dx,b+dy,c+dz]);}}pop(400,.5,.3);}
const portalHere=()=>{for(const dy of [.3,1.3,-.2]){const b=get(Math.floor(P.x),Math.floor(P.y+dy),Math.floor(P.z));if(b===ID.PORTAL||b===ID.SKYPORTAL)return b;}return 0;};const inPortal=()=>!!portalHere();
function petData(m){return {kind:m.kind,x:+m.g.position.x.toFixed(2),y:+m.g.position.y.toFixed(2),z:+m.g.position.z.toFixed(2),hp:m.hp,sit:!!m.sit,saddled:!!m.saddled,...(m.armor>0?{armor:m.armor}:{}),...(m.harm?{harm:m.harm}:{}),...(m.name?{name:m.name}:{}),...(m.keep&&!m.tamed?{keep:1}:{}),...(m.name&&!m.tamed&&!m.keep?{nm:1}:{}),...(m.post?{post:m.post}:{}),...(m.grow!=null?{grow:m.grow}:{})};}
function addPet(w){if(!w||!Number.isFinite(w.x)||!KINDS[w.kind])return null;const m=addMob(w.kind,w.x,w.y+.05,w.z);m.tamed=true;m.sit=!!w.sit;m.hp=Math.max(1,+w.hp||m.K.hp);m.saddled=!!w.saddled;
  if(m.g.userData.collar)m.g.userData.collar.visible=true;if(m.g.userData.saddle)m.g.userData.saddle.visible=m.saddled;if(m.K.wolf&&+w.armor>0)wolfArmor(m,Math.min(64,+w.armor));if(m.K.horse&&+w.harm>0)horseArmor(m,Math.min(3,Math.floor(+w.harm)));if(w.keep){m.tamed=false;m.keep=true;if(m.g.userData.collar)m.g.userData.collar.visible=false;}if(w.nm){m.tamed=false;m.keep=false;m.sit=false;if(m.g.userData.collar)m.g.userData.collar.visible=false;}if(w.name){m.name=String(w.name).slice(0,20);nameSprite(m);}if(Array.isArray(w.post)&&w.post.length===3)m.post=w.post.map(Number);if(m.K.cloud){m.grow=Math.max(0,Math.min(5,+w.grow||0));m.g.scale.setScalar(.35+.13*m.grow);}return m;}
function dimStuff(){return {pets:MOBS.filter(m=>m.tamed||m.keep||m.name&&!m.K.boss).map(petData),boats:BOATS.filter(b=>!b.town).map(b=>({x:+b.g.position.x.toFixed(2),y:+b.g.position.y.toFixed(2),z:+b.g.position.z.toFixed(2),yaw:+b.yaw.toFixed(2),bal:b.car?2:b.balloon?1:0,uid:b.uid,...(b.name?{name:b.name}:{})})),carts:CARTS.map(cartData)};}
function loadDimStuff(st){if(!st)return;(st.pets||[]).forEach(addPet);(st.boats||[]).forEach(b=>{if(Number.isFinite(b.x)){const nb=addBoat(b.x,b.y,b.z,b.yaw,b.bal);if(b.uid)nb.uid=b.uid;if(b.name)vehName(nb,b.name);}});(st.carts||[]).forEach(loadCart);}
function clearLoaded(){P.glide=false;TRIDS.slice().forEach(tridBack);if(P.ride)P.ride=null;MOBS.slice().forEach(removeMob);BOATS.slice().forEach(removeBoat);CARTS.slice().forEach(removeCart);VILLAGERS.forEach(o=>{removePerson(o.g);o.v.people=null;});VILLAGERS.length=0;
  ARROWS.forEach(a=>scene.remove(a.m));ARROWS.length=0;FIRE.forEach(f=>scene.remove(f.m));FIRE.length=0;THROWN.forEach(t=>scene.remove(t.m));THROWN.length=0;LIT.forEach(L=>scene.remove(L.mesh));LIT.length=0;BOB=null;bobM.visible=lineL.visible=false;stopMusic();
  CHUNKS.forEach(c=>{for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();}});CHUNKS.clear();}
function travel(){const from=DIM,to=1-DIM,f=to===1?1/8:8;const tx=Math.floor(P.x*f),tz=Math.floor(P.z*f);
  // pets that follow you come along; everything else waits here
  const come=MOBS.filter(m=>m.tamed&&!m.sit&&!m.K.horse).map(petData),st=dimStuff();st.pets=st.pets.filter(p=>!come.some(c=>c.x===p.x&&c.z===p.z));STASH[from]=st;
  clearLoaded();DIM=to;let pt=null,best=to===1?24:128;PORTALS[to]=PORTALS[to].filter(q=>get(q.x,q.y,q.z)===ID.PORTAL);
  for(const q of PORTALS[to]){const d=Math.hypot(q.x-tx,q.z-tz);if(d<best){best=d;pt=q;}}if(!pt)pt=buildPortal(tx,tz);
  P.x=pt.x+.5;P.y=pt.y+.01;P.z=pt.z+.5;P.vx=P.vy=P.vz=0;P.portalLock=true;ME.peak=null;loadDimStuff(STASH[to]);STASH[to]=null;
  come.forEach(c=>{c.x=P.x+(Math.random()-.5);c.z=P.z+(Math.random()-.5);c.y=P.y;addPet(c);});
  toast(to?"🔥 The Underworld! Lava seas, glowing crystals and brick strongholds. Step back in the portal to go home.":"🌍 Home again!",4000);tone(90,400,1.5,"sine",.1);save();}
function buildPortal(tx,tz){let y=null;
  if(DIM===1){for(let yy=34;yy<80&&y===null;yy++){let ok=solid(get(tx,yy-1,tz))&&solid(get(tx+1,yy-1,tz));for(let dy=0;dy<4&&ok;dy++)for(const dx of [-1,0,1,2])if(get(tx+dx,yy+dy,tz))ok=false;if(ok)y=yy;}if(y===null)y=46;}
  else{y=Math.max(SEA+1,heightAt(tx,tz)+1);}
  for(let dx=-2;dx<=3;dx++)for(let dz=-2;dz<=2;dz++){for(let dy=0;dy<=4;dy++)set(tx+dx,y+dy,tz+dz,0);if(!solid(get(tx+dx,y-1,tz+dz)))set(tx+dx,y-1,tz+dz,DIM?ID.NETHERRACK:ID.COBBLESTONE);}
  for(let dx=-1;dx<=2;dx++){set(tx+dx,y-1,tz,ID.OBSIDIAN);set(tx+dx,y+3,tz,ID.OBSIDIAN);}for(let dy=0;dy<=2;dy++){set(tx-1,y+dy,tz,ID.OBSIDIAN);set(tx+2,y+dy,tz,ID.OBSIDIAN);}
  for(let dx=0;dx<=1;dx++)for(let dy=0;dy<=2;dy++)set(tx+dx,y+dy,tz,ID.PORTAL);const pt={x:tx,y,z:tz};PORTALS[DIM].push(pt);return pt;}
// ---------------- 2026-12-01 v7: riding horses, boats and fishing ----------------
// Riding: right-click a saddled horse or a boat to get on, Shift to get off. You steer with W A S D the way you look; Space makes a horse jump.
const BOATS=[];const boatMat=new THREE.MeshBasicMaterial({color:0xb08850}),boatDark=new THREE.MeshBasicMaterial({color:0x7a5a32});
function boatMesh(){const g=new THREE.Group();const bx=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);return b;};
  bx(1.2,.1,1.8,boatMat,0,.05,0);bx(.1,.42,1.8,boatDark,-.6,.26,0);bx(.1,.42,1.8,boatDark,.6,.26,0);bx(1.3,.42,.1,boatDark,0,.26,-.9);bx(1.3,.42,.1,boatDark,0,.26,.9);bx(1.1,.06,.3,boatMat,0,.3,.2);
  const oar=s=>{const o=new THREE.Group();o.position.set(s*.66,.4,0);g.add(o);const st=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,1),boatDark);st.position.z=0;o.add(st);const bl=new THREE.Mesh(new THREE.BoxGeometry(.04,.22,.3),boatMat);bl.position.z=.5;o.add(bl);o.rotation.set(.3,s*.4,s*.6);return o;};
  g.userData.oars=[oar(-1),oar(1)];scene.add(g);return g;}
function addBoat(x,y,z,yaw,bal){const b={balloon:!!bal&&bal!==2,car:bal===2,g:bal===2?carMesh():bal?balloonMesh():boatMesh(),v:0,vy:0,yaw:yaw||0,hp:3,row:0};b.g.position.set(x,y,z);b.g.rotation.y=b.yaw;BOATS.push(b);return b;}
function removeBoat(b){scene.remove(b.g);const i=BOATS.indexOf(b);if(i>=0)BOATS.splice(i,1);if(P.ride&&P.ride.b===b)P.ride=null;}
function hitBoat(b){b.hp--;burstColor(b.g.position.x,b.g.position.y+.3,b.g.position.z,0xb08850,6);pop(500,.1,.3);if(b.hp<=0){removeBoat(b);if(survival())give(b.car?ID.CAR:b.balloon?ID.HOTAIRBALLOON:ID.BOAT,1);saveSoon();}}
function waterTop(x,y,z){for(let k=Math.floor(y)+1;k>=Math.floor(y)-2;k--)if(get(Math.floor(x),k,Math.floor(z))===ID.WATER&&get(Math.floor(x),k+1,Math.floor(z))!==ID.WATER)return k+.82;return null;}
function placeBoat(){const f=aim(true);if(!f)return;let x=f.x+.5,z=f.z+.5,y;if(BL[f.b].water)y=f.y+.82;else{x+=f.n[0];z+=f.n[2];y=f.y+f.n[1];}
  if(aabbHit(x-.45,y+.3,z-.45,x+.45,y+.8,z+.45))return;addBoat(x,y,z,P.yaw);takeHeld(1);pop(500,.15,.3);swing=1;saveSoon();}
function stepBoats(dt){for(const b of BOATS){if(b.netRider)continue;if(b.balloon){balloonStep(b,dt);continue;}if(b.car){carStep(b,dt);continue;}const p=b.g.position,ridden=P.ride&&P.ride.b===b,top=waterTop(p.x,p.y,p.z),onIce=boatOnIce(p),afloat=!onIce&&top!==null&&Math.abs(top-p.y)<1.1;
    let want=0;if(ridden){const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(fw||st){const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);const mx=-sx*fw+cz*st,mz=-cz*fw-sx*st;
        let ty=Math.atan2(-mx,-mz),dd=ty-b.yaw;dd=Math.atan2(Math.sin(dd),Math.cos(dd));b.yaw+=dd*Math.min(1,dt*(onIce?2.2:3));want=(onIce?(keys.Space?ICEBOAT.turbo:ICEBOAT.top):afloat?8:1.2)*Math.max(.3,Math.cos(dd));}}
    if(onIce){iceBoatFx(b,p,ridden,dt);b.v+=(want-b.v)*Math.min(1,dt*(want>b.v?.9:want?1.2:.12));}else b.v+=(want-b.v)*Math.min(1,dt*(want?1.6:afloat?.7:4));
    if(afloat){p.y+=(top-p.y)*Math.min(1,dt*5)+Math.sin(performance.now()/600+p.x)*.002;b.vy=0;}else{b.vy-=20*dt;let ny=p.y+b.vy*dt;if(aabbHit(p.x-.55,ny,p.z-.55,p.x+.55,ny+.3,p.z+.55)){b.vy=0;ny=Math.floor(ny)+1;if(ny>p.y)ny=p.y;}p.y=ny;}
    {const n=Math.max(1,Math.ceil(Math.abs(b.v*dt)/.3)),sdt=dt/n;for(let i=0;i<n;i++){const nx=p.x-Math.sin(b.yaw)*b.v*sdt,nz=p.z-Math.cos(b.yaw)*b.v*sdt;if(!aabbHit(nx-.6,p.y+.25,nz-.6,nx+.6,p.y+.8,nz+.6)){p.x=nx;p.z=nz;}else{if(b.v>14){pop(160,.25,.5);burstColor(p.x,p.y+.4,p.z,0xb08850,8);if(ridden)toast("💥 Bonk! Slow down before walls",1400);}b.v=0;break;}}}
    b.g.rotation.y=b.yaw;b.row+=dt*Math.abs(b.v)*1.6;b.g.userData.oars.forEach((o,i)=>{o.rotation.x=.3+Math.sin(b.row+(i?0:Math.PI))*.5*(ridden&&Math.abs(b.v)>.3?1:0);});
    if(p.y<-10)removeBoat(b);}}
// 2026-12-12 (Barbara: "make able to drive an boat on ice super fast"): a boat slides on ice — hold W to build up to ~32 blocks a second, hold Space for turbo; it coasts a long way when you let go
const ICEBOAT={top:32,turbo:46};
function boatOnIce(p){const x=Math.floor(p.x),z=Math.floor(p.z),y=Math.floor(p.y-.05);for(const [dx,dz] of [[0,0],[.5,.5],[-.5,-.5],[.5,-.5],[-.5,.5]])if(get(Math.floor(p.x+dx),y,Math.floor(p.z+dz))===ID.ICE)return true;return MOD("slippery")&&get(x,y,z)>0&&!BL[get(x,y,z)].water;}
function iceBoatFx(b,p,ridden,dt){if(ridden&&!b.iceMsg){b.iceMsg=1;toast("❄️ Ice! Hold W to go super fast · hold Space for turbo",2600);}
  if(Math.abs(b.v)>10&&Math.random()<dt*(b.v>36?30:14))burstColor(p.x+Math.sin(b.yaw)*.9,p.y+.1,p.z+Math.cos(b.yaw)*.9,b.v>36?0x9fe8ff:0xeef8ff,2);
  b.hiss=(b.hiss||0)-dt;if(ridden&&b.v>12&&b.hiss<=0){b.hiss=.35;pop(900+b.v*20,.18,.06);}}
function mount(r){if(ME.dead)return;{const v=r.b||r.c;if(v&&v.netRider){const o=NET.P[v.netRider];toast(`${o?o.name:"A friend"} is riding that — right-click them to ride along.`,2000);return;}}P.ride=r;P.fly=false;P.vx=P.vy=P.vz=0;ME.peak=null;mouseL=false;toast(r.m&&r.m.K.cloud?"☁️ W A S D to fly · Space to rise · C to sink · Shift to hop off":r.b&&r.b.car?"🚗 W drives · S brakes and reverses · A D steer · H honks · Shift gets out":r.b&&r.b.balloon?"🎈 W A S D to drift · Space to rise · C to sink · Shift to get out":r.c?"W pushes the cart along · gold rails speed you up · Shift gets out 🛤️":r.b?"Row with W A S D · Shift to get out ⛵":"Ride with W A S D · Space to jump · Shift to get off 🐴",2400);}
function dismount(){const r=P.ride;if(!r)return;if(r.pass){P.ride=null;P.y+=.6;P.x+=Math.cos(P.yaw)*1.2;P.z-=Math.sin(P.yaw)*1.2;P.vx=P.vy=P.vz=0;ME.peak=null;toast("You hopped out.",1200);return;}P.ride=null;if(r.b){r.b.v=0;r.b.vy=0;}if(r.c)r.c.v=0;const q=(r.m?r.m.g:r.b?r.b.g:r.c.g).position;const tries=[[1.3,0],[-1.3,0],[0,1.3],[0,-1.3],[0,0]];
  for(const [a,c] of tries){const x=q.x+a,z=q.z+c;for(let y=Math.floor(q.y)+(a||c?0:1);y<q.y+3;y++)if(!boxHit(x,y,z)){P.x=x;P.y=y;P.z=z;P.vx=P.vy=P.vz=0;ME.peak=null;return;}}P.y=q.y+1.8;}
function rideStep(dt){const r=P.ride;if(r.pass){seatStep(dt);return;}
  if(r.m){const m=r.m;if(!MOBS.includes(m)){P.ride=null;return;}if(m.K.cloud){cloudRide(m,dt);return;}const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);let mx=-sx*fw+cz*st,mz=-cz*fw-sx*st;const l=Math.hypot(mx,mz)||1;
    const sp=m.K.strider?5:m.K.camel?7.5:10;mx=mx/l*sp*(fw||st?1:0);mz=mz/l*sp*(fw||st?1:0);if(keys.Space&&m.ground){m.vy=m.K.camel?9:11;m.ground=false;}mobMove(m,dt,mx,mz);
    const p=m.g.position;P.x=p.x;P.z=p.z;P.y=p.y+(m.K.strider?1.6:m.K.camel?1.55:.95);}
  else if(r.c){if(!CARTS.includes(r.c)){P.ride=null;return;}const p=r.c.g.position;P.x=p.x;P.z=p.z;P.y=p.y-.05;}
  else{const p=r.b.g.position;P.x=p.x;P.z=p.z;P.y=p.y+(r.b.balloon?.12:r.b.car?.05:-.2);}
  P.vx=P.vy=P.vz=0;P.ground=true;P.inWater=false;ME.peak=null;}
// Fishing: right-click to cast. When the float bobs under, right-click again quickly to reel in a fish — or something else!
let BOB=null;const bobM=new THREE.Mesh(new THREE.BoxGeometry(.14,.18,.14),new THREE.MeshBasicMaterial({color:0xe03030}));bobM.add(new THREE.Mesh(new THREE.BoxGeometry(.15,.06,.15),new THREE.MeshBasicMaterial({color:0xffffff})));bobM.visible=false;scene.add(bobM);
const lineG=new THREE.BufferGeometry();lineG.setAttribute("position",new THREE.BufferAttribute(new Float32Array(6),3));const lineL=new THREE.Line(lineG,new THREE.LineBasicMaterial({color:0x222222}));lineL.frustumCulled=false;lineL.visible=false;scene.add(lineL);
const CATCH=[[ID.RAWFISH,62],[ID.RAWFISH,0],[ID.BONE,5],[ID.STRING,5],[ID.STICK,4],[ID.LEATHER,4],[ID.SEEDS,3],[ID.EMERALD,4],[ID.BOOK,3],[ID.SADDLE,3],[ID.MUSICDISC,1],[ID.BOW,2],[ID.AMETHYSTSHARD,3],[ID.COPPERINGOT,2]];
function fishUse(){if(BOB){reel();return;}const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));
  BOB={p:new THREE.Vector3(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.8),v:d.multiplyScalar(11).add(new THREE.Vector3(0,2.5,0)),state:"fly",t:0,bite:0};bobM.visible=lineL.visible=true;pop(2600,.18,.2);swing=.7;}
function reel(){const b=BOB;BOB=null;bobM.visible=lineL.visible=false;swing=.7;pop(1800,.12,.2);if(!b)return;if(b.state==="bite"){let tot=0;CATCH.forEach(c=>tot+=c[1]);let r=Math.random()*tot,got=ID.RAWFISH;for(const [id,w] of CATCH){if((r-=w)<0){got=id;break;}}
    if(heldE("luck")&&got===ID.RAWFISH&&Math.random()<heldE("luck")*.15)got=[ID.EMERALD,ID.SADDLE,ID.MUSICDISC,ID.BOOK][Math.floor(Math.random()*4)];
    give(got,1);addXp(1+Math.floor(Math.random()*3),b.p.x,b.p.y,b.p.z);if(MODE==="creative")addTo(SL,ALLI,{id:got,n:1});burstColor(b.p.x,b.p.y+.2,b.p.z,0x80b8ff,12);tone(800,1300,.18,"triangle",.07);toast(got===ID.RAWFISH?"You caught a fish! 🐟":`You fished up: ${BL[got].n}! ✨`,1800);wearHeld();}
  else if(b.state==="float")toast("Too early — wait for the float to bob under.",1500);}
function stepFishing(dt){if(!BOB)return;const b=BOB;if(heldId()!==ID.FISHINGROD||ME.dead||b.p.distanceTo(new THREE.Vector3(P.x,P.y,P.z))>32){BOB=null;bobM.visible=lineL.visible=false;return;}
  if(b.state==="fly"){b.v.y-=16*dt;b.p.addScaledVector(b.v,dt);const c=get(Math.floor(b.p.x),Math.floor(b.p.y),Math.floor(b.p.z));
    if(c===ID.WATER){b.state="float";b.t=(3+Math.random()*(RAIN.on?6:10))*(1-heldE("lure")*.2);b.y0=waterTop(b.p.x,b.p.y,b.p.z)||b.p.y;burstColor(b.p.x,b.p.y+.3,b.p.z,0x80b8ff,5);pop(900,.12,.15);}
    else if(solid(c)||BL[c].lava){b.state="land";b.v.set(0,0,0);b.p.y=Math.floor(b.p.y)+1.05;}}
  else if(b.state==="float"){b.t-=dt;b.p.y=b.y0+Math.sin(performance.now()/350)*.03;if(Math.random()<dt*1.5)burstColor(b.p.x+(Math.random()-.5)*3,b.y0+.05,b.p.z+(Math.random()-.5)*3,0x9ac8ff,1);
    if(b.t<=0){b.state="bite";b.bite=1.4;b.p.y=b.y0-.28;burstColor(b.p.x,b.y0+.2,b.p.z,0xffffff,10);pop(700,.3,.4);}}
  else if(b.state==="bite"){b.bite-=dt;if(b.bite<=0){b.state="float";b.t=3+Math.random()*8;}}
  bobM.position.copy(b.p);const h=cam.localToWorld(new THREE.Vector3(.42,-.12,-.9)),a=lineG.attributes.position.array;a.set([h.x,h.y,h.z,b.p.x,b.p.y+.09,b.p.z]);lineG.attributes.position.needsUpdate=true;}
// ---------------- 2026-12-01 v6: trading with villagers, taming wolves, milk and eggs ----------------
// Each villager has a job (you can tell by the colour of the robe) and trades: bring them things for emeralds, spend emeralds on things.
const JOBS=[
 {n:"Farmer 🌾",t:[["WHEAT",18,"EMERALD",1],["SEEDS",24,"EMERALD",1],["EMERALD",1,"BREAD",6],["EMERALD",1,"APPLE",4],["EMERALD",2,"PUMPKINPIE",4],["EMERALD",3,"CAKE",1]]},
 {n:"Gardener 🌸",t:[["SUGARCANE",12,"EMERALD",1],["EMERALD",1,"SAPLING",4],["EMERALD",1,"BONEMEAL",8],["EMERALD",1,"BAMBOO",6],["EMERALD",1,"MOSS",6],["EMERALD",1,"REDFLOWER",6],["EMERALD",1,"FISHINGROD",1]]},
 {n:"Butcher 🍖",t:[["RAWCHICKEN",10,"EMERALD",1],["RAWPORK",8,"EMERALD",1],["RAWFISH",8,"EMERALD",1],["EMERALD",1,"STEAK",4],["EMERALD",1,"COOKEDFISH",5],["EMERALD",2,"HONEYBOTTLE",3],["EMERALD",3,"POTIONOFHEALING",1],["EMERALD",1,"LEATHER",3],["EMERALD",4,"SADDLE",1]]},
 {n:"Smith ⚒️",t:[["COAL",15,"EMERALD",1],["IRONINGOT",4,"EMERALD",1],["EMERALD",3,"IRONPICKAXE",1],["EMERALD",4,"IRONSWORD",1],["EMERALD",2,"BUCKET",1],["EMERALD",6,"IRONCHESTPLATE",1],["EMERALD",14,"DIAMONDPICKAXE",1],["EMERALD",1,"RAIL",10]]},
 {n:"Jeweller 💎",t:[["AMETHYSTSHARD",6,"EMERALD",1],["COPPERINGOT",8,"EMERALD",1],["EMERALD",5,"DIAMOND",1],["EMERALD",8,"SHADOWPEARL",1],["EMERALD",10,"STAREYE",1],["EMERALD",1,"LAPIS",6],["EMERALD",1,"REDSTONEDUST",8],["EMERALD",2,"SPYGLASS",1],["EMERALD",2,"COMPASS",1],["EMERALD",1,"LANTERN",2],["EMERALD",6,"MUSICDISC",1]]},
 {n:"Builder 🧱",t:[["CLAY",10,"EMERALD",1],["EMERALD",1,"STONEBRICKS",16],["EMERALD",1,"GLASS",12],["EMERALD",1,"BRICK",10],["EMERALD",1,"REDGLASS",8],["EMERALD",1,"OAKDOOR",3],["EMERALD",1,"BOAT",1],["EMERALD",1,"FIREWORKROCKET",4]]}];
function takeItems(id,n){if(MODE==="creative")return true;if(MOD("infinite"))return ammoCount(id)>=n;if(ammoCount(id)<n)return false;for(const i of ALLI){const st=SL[i];if(st&&st.id===id){const k=Math.min(n,st.n);st.n-=k;n-=k;if(!st.n)SL[i]=null;if(!n)break;}}while(n>0&&ammoTake(id))n--;hud();return true;}
function doTrade(i){const v=WIN&&WIN.vil;if(!v)return;const [a,an,b,bn]=JOBS[v.seed%6].t[i];if(!takeItems(ID[a],heroCost(an))){toast(`You need ${an} ${BL[ID[a]].n.toLowerCase()}.`,1600);return;}
  if(MODE==="creative")addTo(SL,ALLI,{id:ID[b],n:bn});else{give(ID[b],bn);addXp(2,P.x,P.y+1,P.z);}tone(700,1100,.15,"triangle",.07);setTimeout(()=>tone(1000,1400,.12,"triangle",.06),120);}
function tradeHtml(){const J=JOBS[WIN.vil.seed%6];return `${lifeInfo(WIN.vil)}<div class="lbl">${J.n} — click a trade</div><div class="trade">${J.t.map(([a,an,b,bn],i)=>{an=heroCost(an);const ok=MODE==="creative"||count(ID[a])>=an;
    return `<div class="trow ${ok?"":"no"}" data-tr="${i}"><span><img src="${iconOf(ID[a])}"><b>${an}</b></span><span class="tarr">➜</span><span><img src="${iconOf(ID[b])}"><b>${bn>1?bn:""}</b></span><em>${BL[ID[b]].n}</em></div>`;}).join("")}</div>`;}
function creatureUse(m){if(m.netp)return seatOn(m.netp);if(m.ghost){toast(`🐾 ${m.name?m.name+" belongs":"This animal lives"} in ${esc(m.ghost.who||"your friend")}'s game — they can feed, tame or ride it.`,2200);return true;}const id=heldId();if(v18Creature(m,id)||v19Creature(m,id))return true;if(id===ID.SHEARS&&shearUse(m))return true;if(m.kind==="newt"&&id===ID.WATERBUCKET){removeMob(m);swapHeld(ID.NEWTBUCKET);pop(900,.2,.3);toast("You scooped up a glimmer newt! 🦎 Right-click to pour it out anywhere.",2400);return true;}if(m.K&&m.K.animal&&!m.villager&&tryBreed(m,id))return true;
  if((m.boat||m.cart)&&id===ID.NAMETAG)return vehNameUse(m.boat||m.cart);if(m.boat){mount({b:m.boat});return true;}if(m.cart){mount({c:m.cart});return true;}
  if(m.K&&m.K.horse){if(!m.tamed){if(id===ID.APPLE||id===ID.SUGAR||id===ID.WHEAT||id===ID.BREAD||(m.K.camel&&(id===ID.CACTUS||id===ID.SUGARCANE))||(m.K.strider&&id===ID.CRIMSONWART)){if(survival())takeHeld(1);swing=1;const p=m.g.position;
        if(Math.random()<.34){m.tamed=true;burstColor(p.x,p.y+1.6,p.z,0xff4060,14);m.K.say();toast(m.K.strider?"You tamed a Lava strider! 🔥 Saddle it and ride it across the lava.":m.K.camel?"You tamed a camel! 🐪 Right-click it with a saddle, then right-click to ride — it is tall enough that most monsters can't reach you.":"You tamed a horse! 🐴 Right-click it with a saddle, then right-click to ride.",3500);saveSoon();}
        else{burstColor(p.x,p.y+1.6,p.z,0xff8090,5);toast(`The ${m.K.name.toLowerCase()} likes that... give it a bit more!`,1400);}return true;}
      toast(m.K.strider?"This Lava strider is wild — feed it crimson wart to tame it.":m.K.camel?"This camel is wild — feed it cactus, sugar cane, apples or wheat to tame it.":"This horse is wild — feed it apples, sugar, wheat or bread to tame it.",2200);return true;}
    if(!m.saddled){if(id===ID.SADDLE){if(survival())takeHeld(1);m.saddled=true;m.g.userData.saddle.visible=true;pop(500,.15,.3);saveSoon();return true;}toast("Put a saddle on it first (right-click it holding a saddle).",2200);return true;}
    mount({m});return true;}
  if(m.villager&&m.villager.cop){toast(COPTALK[(m.villager.guard?4:m.villager.seed%4)],1800);return true;}if(m.villager&&m.villager.sleep){toast(`💤 ${m.villager.L.name} ${m.villager.L.fam.name} is fast asleep. Shh!`,1800);return true;}if(m.villager&&m.villager.L&&m.villager.L.kid){const o=m.villager;lifeSay(o,["Hi! I'm "+o.L.name+"! 👋","Wanna play tag?","I love school! ✏️","My mum makes the best pie 🥧"][Math.floor(Math.random()*4)],2.5);toast(`👧 ${o.L.name} ${o.L.fam.name} — ${lifeDoing(o)}`,2200);return true;}if(m.villager){openWin("trade",m.villager);tone(300,380,.2,"sine",.06);return true;}
  const K=m.K;
  if(K.wolf||K.pet){if(!m.tamed){if(K.wolf?id!==ID.BONE:!K.tame.some(n=>ID[n]===id))return false;if(survival())takeHeld(1);swing=1;const p=m.g.position;
      if(Math.random()<.34){m.tamed=true;m.angry=0;m.sit=false;m.hp=K.hp;if(m.g.userData.collar)m.g.userData.collar.visible=true;burstColor(p.x,p.y+1,p.z,0xff4060,14);tone(700,1100,.3,"triangle",.07);
        toast(K.wolf?"You tamed a wolf! 🐺 It follows you and fights monsters. Right-click it to make it sit or stand.":m.kind==="cat"?"You tamed a cat! 🐱 Fizzlers are scared of cats. Right-click to sit/stand.":"You tamed a parrot! 🦜 It flies after you — and dances to music!",3500);saveSoon();}
      else{burstColor(p.x,p.y+1,p.z,0x888888,8);toast(`The ${K.name.toLowerCase()} sniffs it... try again!`,1500);}return true;}
    if(BL[id]&&BL[id].food&&/beef|pork|chicken|mutton|rabbit|Steak|fish/i.test(BL[id].n)&&m.hp<K.hp){m.hp=Math.min(K.hp,m.hp+5);if(survival())takeHeld(1);burstColor(m.g.position.x,m.g.position.y+1,m.g.position.z,0xff4060,8);return true;}
    m.sit=!m.sit;toast(m.sit?"Sit!":"Come on!",1200);m.K.say();saveSoon();return true;}
  if(m.kind==="cow"&&id===ID.BUCKET){const s=SL[SEL];if(MODE==="creative")return true;if(s.n>1){s.n--;give(ID.MILKBUCKET,1);}else swapHeld(ID.MILKBUCKET);tone(400,300,.25,"sine",.05);return true;}
  if(m.kind==="chicken"){if((m.eggT||0)>Date.now()){toast("No egg yet — come back soon.",1300);return true;}m.eggT=Date.now()+45000;give(ID.EGG,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.EGG,n:1});K.say();toast("An egg! 🥚",1100);return true;}
  return false;}
// ---------------- 2026-12-01: farming, doors, buckets, the bow, TNT and explosions ----------------
// Farming: a hoe turns grass or dirt into farmland; seeds planted on it grow (young → growing → tall → ripe wheat) in a few minutes,
// faster in the rain. Ripe wheat gives wheat and seeds. Bone meal makes crops and saplings grow at once, and flowers spring up on grass.
const cropWait=()=>(25000+Math.random()*25000)*(RAIN.on?.6:1);
function farmUse(id){const t=target,B=BL[id]||{},up=get(t.x,t.y+1,t.z);
  if(B.tool==="hoe"&&(t.b===ID.GRASS||t.b===ID.DIRT||t.b===ID.PATH)&&!solid(up)){if(BL[up].plant)set(t.x,t.y+1,t.z,0);set(t.x,t.y,t.z,ID.FARMLAND);pop(650,.12,.3);burst(t.x,t.y+.5,t.z,ID.DIRT,true);swing=1;wearHeld();return true;}
  if(id===ID.SEEDS&&count(id)>0){
    if(t.b===ID.FARMLAND&&!up){set(t.x,t.y+1,t.z,ID.YOUNGWHEAT);GROW.push({dim:DIM,x:t.x,y:t.y+1,z:t.z,at:Date.now()+cropWait(),crop:1});takeHeld(1);pop(1200,.06,.2);swing=1;return true;}
    if(t.b!==ID.FARMLAND)toast("Seeds grow on farmland — use a hoe on grass or dirt first.",2200);return true;}
  if(id===ID.BONEMEAL&&count(id)>0){const k=CROPS.indexOf(t.b);let ok=false;
    if(k>=0&&k<3){set(t.x,t.y,t.z,CROPS[Math.min(3,k+1+Math.floor(Math.random()*2))]);ok=true;}
    else if(t.b===ID.SAPLING){const g=GROW.find(g=>g.x===t.x&&g.y===t.y&&g.z===t.z);if(g)g.at=0;else GROW.push({dim:DIM,x:t.x,y:t.y,z:t.z,at:0});ok=true;}
    else if(t.b===ID.GRASS&&!up){for(let k2=0;k2<10;k2++){const x=t.x+Math.floor(Math.random()*5)-2,z=t.z+Math.floor(Math.random()*5)-2;for(let y=t.y+1;y>=t.y-1;y--){if(get(x,y,z)===ID.GRASS&&!get(x,y+1,z)){set(x,y+1,z,Math.random()<.7?ID.TALLGRASS:[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER][Math.floor(Math.random()*3)]);break;}}}ok=true;}
    if(ok){burstColor(t.x+.5,t.y+1,t.z+.5,0x60e060,10);tone(900,1400,.15,"triangle",.06);takeHeld(1);swing=1;}return ok;}
  return false;}
// Doors: two blocks tall, right-click to open and close. Monsters can't open them.
function placeDoor(){const t=target,x=t.x+t.n[0],y=t.y+t.n[1],z=t.z+t.n[2],free=b=>!b||BL[b].plant||BL[b].water;
  if(!free(get(x,y,z))||!free(get(x,y+1,z))||!solid(get(x,y-1,z)))return;if(x+1>P.x-HW&&x<P.x+HW&&z+1>P.z-HW&&z<P.z+HW&&y+2>P.y&&y<P.y+PH){toast("Step back a little to put the door here.",1500);return;}
  const e=dirOfYaw();set(x,y,z,DOORV[0][e][0]);set(x,y+1,z,DOORV[1][e][0]);pop(500,.1,.3);swing=1;takeHeld(1);}
// Buckets: scoop up water or lava, pour it somewhere else. Water poured onto lava turns it into obsidian.
function swapHeld(id){if(MODE==="creative")return;SL[SEL]={id,n:1};hud();saveSoon();}
function useBucket(id){const f=aim(true);if(!f)return;swing=1;
  if(id===ID.BUCKET){if(f.b!==ID.WATER&&f.b!==ID.LAVA)return;set(f.x,f.y,f.z,0);pop(900,.25,.3);
    const full=f.b===ID.WATER?ID.WATERBUCKET:ID.LAVABUCKET;if(MODE==="creative")return;const s=SL[SEL];if(s.n>1){s.n--;give(full,1);}else swapHeld(full);return;}
  const liq=id===ID.WATERBUCKET?ID.WATER:ID.LAVA;if(liq===ID.WATER&&DIM===1){burstColor(f.x+.5,f.y+1.2,f.z+.5,0xeeeeee,16);pop(4000,.6,.3);toast("Ssss! Water boils away in the Underworld.",1800);swapHeld(ID.BUCKET);return;}let x=f.x,y=f.y,z=f.z;if(!(BL[f.b].plant||BL[f.b].water)){x+=f.n[0];y+=f.n[1];z+=f.n[2];}
  const cur=get(x,y,z);if(cur&&!BL[cur].plant&&!BL[cur].water)return;
  if(liq===ID.WATER&&cur===ID.LAVA){set(x,y,z,ID.OBSIDIAN);burstColor(x+.5,y+.8,z+.5,0xdddddd,12);pop(3000,.5,.25);swapHeld(ID.BUCKET);return;}
  set(x,y,z,liq);pop(500,.25,.3);
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]]){const n=get(x+a,y+b,z+c);if(liq===ID.WATER&&n===ID.LAVA){set(x+a,y+b,z+c,ID.OBSIDIAN);burstColor(x+a+.5,y+b+.8,z+c+.5,0xdddddd,8);}
    if(liq===ID.LAVA&&n===ID.WATER){set(x,y,z,ID.OBSIDIAN);burstColor(x+.5,y+.8,z+.5,0xdddddd,8);break;}}
  swapHeld(ID.BUCKET);}
// The bow: hold right click to pull it back, let go to shoot. Arrows come from flint, sticks and feathers.
let bowT=0;
function shootBow(power){const inf=heldE("inf");if(MODE==="survival"&&!inf&&ammoCount(ID.ARROW)<1){toast("You need arrows! (flint + stick + feather)",2000);return;}
  if(MODE==="survival"&&!inf)ammoTake(ID.ARROW);hud();
  const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));const m=new THREE.Mesh(arrowG,arrowM);
  m.position.set(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.6);scene.add(m);ARROWS.push({m,v:d.multiplyScalar(14+30*power),t:8,mine:true,dmg:Math.round((2+7*power)*(1+heldE("power")*.25)),flame:heldE("flame")});if(heldE("flame"))m.material=new THREE.MeshBasicMaterial({color:0xff8020});pop(1300,.15,.3);swing=.6;}
// 2026-12-02 v14: the crossbow — hold right click about a second to load an arrow, let go, then right-click to shoot. Harder and faster than a bow.
function loadCross(){const st=SL[SEL];if(!st||st.id!==ID.CROSSBOW||st.l)return;if(MODE==="survival"&&ammoCount(ID.ARROW)<1){toast("You need arrows to load the crossbow!",1800);return;}
  if(MODE==="survival")ammoTake(ID.ARROW);st.l=1;hud();pop(2600,.12,.3);tone(500,900,.08,"square",.05);toast("Loaded! Right-click to shoot. 🏹",1400);}
function shootCross(){const st=SL[SEL];if(!st||!st.l)return;st.l=0;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));const m=new THREE.Mesh(arrowG,arrowM);
  m.position.set(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.6);scene.add(m);ARROWS.push({m,v:d.multiplyScalar(52),t:8,mine:true,dmg:Math.round(9*(1+heldE("power")*.25))});wearHeld();hud();pop(900,.2,.4);tone(300,120,.12,"square",.06);swing=.6;}
// monster cages (in dungeons): while you are near, they make their monster every few seconds — up to 4 at a time. Break the cage to stop it.
function cageTick(dt){if(DIM||!dt)return;for(const k in CAGES){const c=CAGES[k];if(!CHUNKS.has(ck(Math.floor(c.x/CS),Math.floor(c.z/CS))))continue;if(get(c.x,c.y,c.z)!==ID.MONSTERCAGE){delete CAGES[k];continue;}
    const d=Math.hypot(P.x-c.x-.5,P.y-c.y,P.z-c.z-.5);if(d>16)continue;if(Math.random()<dt*6)burstColor(c.x+.5,c.y+.5,c.z+.5,Math.random()<.5?0xff7010:0x444444,1);
    if(!survival()||!MONSTERS||ME.dead)continue;c.t-=dt;if(c.t>0)continue;c.t=5+Math.random()*5;const here=new THREE.Vector3(c.x,c.y,c.z);
    if(MOBS.filter(m=>m.kind===c.kind&&m.g.position.distanceTo(here)<10).length>=4)continue;
    for(let n=0,tries=0,want=1+(Math.random()<.5?1:0);n<want&&tries<12;tries++){const x=c.x+Math.floor(Math.random()*7)-3,z=c.z+Math.floor(Math.random()*7)-3,y=c.y+Math.floor(Math.random()*3)-1;
      if(!solid(get(x,y-1,z))||solid(get(x,y,z))||solid(get(x,y+1,z))||mobHit(x+.5,y,z+.5,KINDS[c.kind].hw,KINDS[c.kind].h))continue;addMob(c.kind,x+.5,y,z+.5);burstColor(x+.5,y+1,z+.5,0xff7010,10);pop(700,.2,.15);n++;}}}
// brushing suspicious sand (desert wells and pyramid floors): hold right click with a brush and something old comes out
let brushT=0;
const SUSLOOT=()=>[[ID.POTTERYSHERD,40],[ID.EMERALD,14],[ID.GOLDINGOT,8],[ID.IRONINGOT,8],[ID.BONE,8],[ID.GUNPOWDER,6],[ID.STRING,5],[ID.DIAMOND,3],[ID.MUSICDISC,1],[ID.ENCHANTEDBOOK,2],[ID.SNUFFLEREGG,4]];
function brushStep(dt){if(!dt||!mouseR||heldId()!==ID.BRUSH||!target||(target.b!==ID.SUSPICIOUSSAND&&target.b!==ID.SUSPICIOUSGRAVEL)){brushT=0;return;}brushT+=dt;swing=Math.max(swing,.35+.25*Math.sin(brushT*14));
  const susBase=target.b===ID.SUSPICIOUSGRAVEL?ID.GRAVEL:ID.SAND;if(Math.random()<dt*14)burst(target.x,target.y,target.z,susBase,true);if(Math.random()<dt*4)pop(3000,.06,.08);
  if(brushT<1.6)return;brushT=0;const {x,y,z}=target;set(x,y,z,susBase);let tot=0;const L=SUSLOOT();L.forEach(c=>tot+=c[1]);let r=Math.random()*tot,got=ID.POTTERYSHERD;for(const [id,w] of L)if((r-=w)<0){got=id;break;}
  const st={id:got,n:1};if(got===ID.ENCHANTEDBOOK)st.e=randBook();addTo(SL,ALLI,st);hud();wearHeld();burstColor(x+.5,y+1,z+.5,0xffe080,14);tone(900,1400,.2,"triangle",.07);toast(`You brushed out: ${BL[got].n}! 🏺`,1800);saveSoon();}
// 2026-12-02 v15: dispensers — redstone power fires one thing from inside: arrows, snowballs, fireworks, TNT; buckets pour or scoop
const DISP={},GENDISP={};
function dispOf(k){if(!DISP[k])DISP[k]={s:GENDISP[k]?[{id:ID.ARROW,n:16},null,null,null,{id:ID.ARROW,n:16},null,null,null,null]:new Array(9).fill(null)};return DISP[k];}
function dispense(x,y,z,k){const D=dispOf(k),full=D.s.map((st,i)=>st?i:-1).filter(i=>i>=0);if(!full.length){pop(2400,.05,.2);return;}
  const i=full[Math.floor(Math.random()*full.length)],st=D.s[i],d=DIR6[(META[k]||{}).f||0],fx=x+d[0],fy=y+d[1],fz=z+d[2],c=new THREE.Vector3(x+.5+d[0]*.7,y+.5+d[1]*.7,z+.5+d[2]*.7),dir=new THREE.Vector3(d[0],d[1],d[2]),use=()=>{st.n--;if(!st.n)D.s[i]=null;};
  if(st.id===ID.ARROW){const m=new THREE.Mesh(arrowG,arrowM);m.position.copy(c);scene.add(m);ARROWS.push({m,v:dir.clone().multiplyScalar(22).add(new THREE.Vector3((Math.random()-.5)*.8,1,(Math.random()-.5)*.8)),t:6,trap:true,dmg:4});use();pop(1800,.08,.25);}
  else if(st.id===ID.SNOWBALL){throwIt("snow",c,null,dir,null);use();}
  else if(st.id===ID.FIREWORKROCKET){launchFirework(c.x,c.y,c.z);use();}
  else if(st.id===ID.TNT&&soft(get(fx,fy,fz))){lightTNT(fx,fy,fz,4);use();}
  else if((st.id===ID.WATERBUCKET||st.id===ID.LAVABUCKET)&&soft(get(fx,fy,fz))&&!BL[get(fx,fy,fz)].water){set(fx,fy,fz,st.id===ID.LAVABUCKET?ID.LAVA:DIM===1?0:ID.WATER);D.s[i]={id:ID.BUCKET,n:1};pop(500,.25,.3);}
  else if(st.id===ID.BUCKET&&(get(fx,fy,fz)===ID.WATER||get(fx,fy,fz)===ID.LAVA)){const liq=get(fx,fy,fz);set(fx,fy,fz,0);use();addTo(D.s,[0,1,2,3,4,5,6,7,8],{id:liq===ID.WATER?ID.WATERBUCKET:ID.LAVABUCKET,n:1});pop(900,.25,.3);}
  else{pop(2400,.05,.2);return;}burstColor(c.x,c.y,c.z,0x999999,4);if(WIN&&WIN.key===k)renderWin();saveSoon();}
function dispHtml(){return `<div class="lbl">Dispenser — arrows, snowballs, fireworks, TNT or buckets; redstone power fires one</div><div class="crow tbl"><div class="g3">${rowOf("d",[0,1,2,3,4,5,6,7,8],dispOf(WIN.key).s)}</div></div>`;}
// the smithing table: a diamond tool or piece of armour + an Embersteel ingot = the Embersteel one (keeps its enchantments)
const SMI={};
function smithResult(){const S=WIN&&SMI[WIN.key];if(!S)return null;const [a,b]=S.s;if(!a||!b||b.id!==ID.EMBERSTEELINGOT||!/^Diamond ./.test(BL[a.id].n))return null;const id=ID[("Embersteel"+BL[a.id].n.slice(7)).replace(/ /g,"").toUpperCase()];if(id===undefined)return null;
  const st={id,n:1};if(a.d)st.d=a.d;if(a.e)st.e=a.e;return st;}
function smithTake(shift){const r=smithResult();if(!r||(CUR&&!shift))return;const S=SMI[WIN.key];S.s[0]=null;S.s[1].n--;if(!S.s[1].n)S.s[1]=null;if(shift){if(addTo(SL,ALLI,r))CUR=r;}else CUR=r;pop(1500,.3,.35);tone(700,1400,.4,"triangle",.06);}
function smithHtml(){const S=SMI[WIN.key],r=smithResult();return `<div class="lbl">Smithing table</div><div class="crow">${slotHtml("sm",0,S.s[0],"","💎")}<div class="arrow">+</div>${slotHtml("sm",1,S.s[1],"","🔥")}<div class="arrow">➜</div>${slotHtml("smr",0,r,"big")}</div>
  <div class="lbl">${r?"Upgrade to Embersteel!":"Put in a diamond tool or armour and an Embersteel ingot."}</div>`;}
// 2026-12-02 v16: hoppers — each 0.4 s a hopper takes one thing from the chest / furnace / dispenser / hopper above it and passes one thing on
// into whatever its spout points at (down, or the side you clicked: into a furnace from above = to cook, from the side = fuel)
const HOP={};
function contOf(x,y,z,make){const b=get(x,y,z),k=pk(x,y,z);
  if(b===ID.CHEST||b===ID.BARREL){if(!Array.isArray(CHESTS[k])){if(GENCH[k]||TREASURES[k]||!make)return null;CHESTS[k]=new Array(27).fill(null);}return {a:CHESTS[k],all:[...Array(27).keys()],k,type:"chest"};}
  if(b===ID.FURNACE||b===ID.SMOKER||b===ID.BLASTFURNACE){furnOf(k,b);return {a:FURN[k].s,all:[2],k,type:"furnace"};}
  if(b===ID.DISPENSER)return {a:dispOf(k).s,all:[...Array(9).keys()],k,type:"disp"};
  if(b===ID.HOPPER&&HOP[k])return {a:HOP[k].s,all:[0,1,2,3,4],k,type:"hop"};return null;}
let hopT=0;
function hopperTick(dt){hopT-=dt;if(hopT>0)return;hopT=.4;const pre=WPRE[DIM];let moved=false;
  for(const k in HOP){if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const H=HOP[k],[x,y,z]=H.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;if(get(x,y,z)!==ID.HOPPER){delete HOP[k];continue;}
    const f=H.f===undefined?5:H.f,d=DIR6[f],T2=contOf(x+d[0],y+d[1],z+d[2],true);
    if(T2)for(let i=0;i<5;i++){const st=H.s[i];if(!st)continue;let idx=T2.all;if(T2.type==="furnace"){if(f===5){if(!SMELT[st.id])continue;idx=[0];}else{if(!FUEL[st.id])continue;idx=[1];}}
      if(addTo(T2.a,idx,{...st,n:1})===0){st.n--;if(!st.n)H.s[i]=null;moved=true;break;}}
    const S=contOf(x,y+1,z,false);if(S)for(const i of S.all){const st=S.a[i];if(!st)continue;if(addTo(H.s,[0,1,2,3,4],{...st,n:1})===0){st.n--;if(!st.n)S.a[i]=null;moved=true;}break;}}
  if(moved){if(WIN&&["chest","furnace","disp","hopper"].includes(WIN.type))renderWin();saveSoon();}}
function hopHtml(){return `<div class="lbl">Hopper — takes things from above and passes them on</div><div class="g9">${rowOf("h",[0,1,2,3,4],HOP[WIN.key].s)}</div>`;}
// beacons: on a pyramid of iron, gold, diamond or emerald blocks (3×3 under it, then 5×5, 7×7, 9×9) with open sky above, a beam shines
// and everyone near gets Swiftness (1 layer), + Leaping (2), + Regeneration (3), + Fire Resistance (4)
const BEACONS={},BEAMS={};
function beaconLevel(x,y,z){const ok=[ID.IRONBLOCK,ID.GOLDBLOCK,ID.DIAMONDBLOCK,ID.EMERALDBLOCK,ID.EMBERSTEELBLOCK];let L=0;for(let l=1;l<=4;l++){for(let dx=-l;dx<=l;dx++)for(let dz=-l;dz<=l;dz++)if(!ok.includes(get(x+dx,y-l,z+dz)))return L;L=l;}return L;}
function skyClear(x,y,z){for(let yy=y+1;yy<CH;yy++)if(opaque(get(x,yy,z)))return false;return true;}
let beaconT=0;
function beaconTick(dt){beaconT-=dt;if(beaconT>0)return;beaconT=1;const pre=WPRE[DIM];
  for(const k in BEACONS){const [x,y,z]=BEACONS[k],here=(/^[ns]/.test(k)?k[0]:"")===pre&&CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS)));
    if(here&&get(x,y,z)!==ID.BEACON){delete BEACONS[k];if(BEAMS[k]){scene.remove(BEAMS[k]);delete BEAMS[k];}continue;}
    const L=here?beaconLevel(x,y,z):0,on=L>0&&skyClear(x,y,z);
    if(on&&!BEAMS[k]){const h=CH+60-y,b=new THREE.Mesh(new THREE.BoxGeometry(.3,h,.3),new THREE.MeshBasicMaterial({color:0x90f0ff,transparent:true,opacity:.55,depthWrite:false}));b.position.set(x+.5,y+.5+h/2,z+.5);scene.add(b);BEAMS[k]=b;tone(500,1000,.6,"sine",.06);}
    if(!on&&BEAMS[k]){scene.remove(BEAMS[k]);delete BEAMS[k];}
    if(on&&survival()&&!ME.dead&&Math.hypot(P.x-x-.5,P.z-z-.5)<10+10*L){ME.fx=ME.fx||{};for(const e of ["swift","leap","regen","fireres"].slice(0,L))ME.fx[e]=Math.max(ME.fx[e]||0,12);fxHud();}}}
// the deep dark: hush moss and hush sensors far underground. Walking, running or digging near a sensor makes it quiver; the third time, the Listener comes.
const HUSH={};
function hushTick(dt){if(DIM||!dt||!survival()||ME.dead)return;ME.hushT=(ME.hushT||0)+dt;if(ME.hushT>60){ME.hushT=0;ME.hush=Math.max(0,(ME.hush||0)-1);}
  const loud=(Math.hypot(P.vx,P.vz)>2&&!keys.KeyC&&!P.fly)||mouseL;if(!loud)return;const now=performance.now();
  for(const k in HUSH){const s=HUSH[k];if(Math.abs(s.x+.5-P.x)>8||Math.abs(s.z+.5-P.z)>8||Math.abs(s.y-P.y)>6||(s.c||0)>now)continue;if(get(s.x,s.y,s.z)!==ID.HUSHSENSOR){delete HUSH[k];continue;}
    s.c=now+4000;ME.hush=(ME.hush||0)+1;ME.hushT=0;burstColor(s.x+.5,s.y+.8,s.z+.5,0x40e0e0,10);tone(180,90,.6,"sine",.08);
    if(ME.hush>=3&&!MOBS.some(m=>m.K.listener)){ME.hush=0;const m=addMob("listener",P.x,P.y,P.z);if(!tpNear(m,P.x,P.y,P.z,5,10))removeMob(m);else{m.tx=P.x;m.tz=P.z;tone(70,40,2,"sawtooth",.18);toast("Something rises from the deep dark… the Listener! It can't see you — creep (hold C) and it can't hear you either.",4500);}}
    else if(ME.hush<3)toast(`A hush sensor quivers… (${ME.hush}/3) — hold C to creep quietly.`,2200);break;}}
// TNT: light it with flint and steel, run! Explosions break blocks around them (not bedrock, obsidian, chests or furnaces) and set off other TNT.
// ---------------- 2026-12-02 v17: shears, aging copper, Gloom wings, observers, composters, cauldrons, scaffolding, grindstone, stonecutter, Bandit captain + Life charm ----------------
const dirtyAt=(x,z)=>{const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;};
// hand over one of the held thing for something else (bucket ↔ water bucket, bottle ↔ water bottle)
function exch(id){if(MODE==="creative")return;const s=SL[SEL];if(s&&s.n>1){takeHeld(1);give(id,1);}else swapHeld(id);}
// Shears: a sheep gives 1–3 wool and grows it back in a couple of minutes; beehives give honeycomb; leaves and cobwebs cut fast
function shearUse(m){if(m.kind!=="sheep")return false;if(m.baby>0){toast("Baby sheep are too small to shear.",1400);return true;}if(m.shorn>0){toast("This sheep's wool hasn't grown back yet.",1500);return true;}
  m.shorn=100+Math.random()*60;const w=m.g.userData.wool;if(w){w.scale.set(.86,.86,.92);w.material.userData.c=new THREE.Color(0xd8c4a8);}
  if(survival())give(ID.WHITEWOOL,1+Math.floor(Math.random()*3));burstColor(m.g.position.x,m.g.position.y+1,m.g.position.z,0xffffff,10);wearHeld();swing=1;pop(1900,.08,.3);setTimeout(()=>pop(2100,.06,.25),90);return true;}
// Copper slowly turns green (about every 4–7 minutes, one step): copper → exposed → weathered → oxidized.
// Honeycomb on it waxes it (it stays that colour); an axe scrapes off the wax, or one step of green.
const COPPERS=()=>[ID.COPPERBLOCK,ID.EXPOSEDCOPPER,ID.WEATHEREDCOPPER,ID.OXIDIZEDCOPPER];
const cuWait=()=>240000+Math.random()*180000;
function copperUse(t,k){const st=COPPERS().indexOf(t.b),M=META[k]||(META[k]={cu:Date.now()+cuWait(),p:[t.x,t.y,t.z]});swing=1;
  if(heldId()===ID.HONEYCOMB){if(M.wax){toast("This copper is already waxed.",1400);return;}M.wax=1;takeHeld(1);burstColor(t.x+.5,t.y+1,t.z+.5,0xffb020,10);pop(1400,.1,.25);toast("Waxed! 🍯 This copper keeps its colour now. (An axe scrapes the wax off.)",2400);saveSoon();return;}
  if(M.wax){delete M.wax;burstColor(t.x+.5,t.y+1,t.z+.5,0xffffff,8);pop(1600,.1,.25);toast("You scraped the wax off.",1400);wearHeld();saveSoon();return;}
  if(st>0){set(t.x,t.y,t.z,COPPERS()[st-1]);M.cu=Date.now()+cuWait();burstColor(t.x+.5,t.y+1,t.z+.5,0x60d0b0,10);pop(1600,.1,.25);wearHeld();saveSoon();return;}
  toast("This copper is shiny already. Leave it and it slowly turns green.",1800);}
// Composter: put in plant things (each has a chance to raise the level); at 7 it is ready — right-click for bone meal
const COMPOST=()=>{const o={};[ID.SEEDS,ID.TALLGRASS,ID.SAPLING,ID.GLOWBERRIES,...BL.map((b,i)=>b.leaf?i:0).filter(Boolean)].forEach(i=>o[i]=.3);
  [ID.WHEAT,ID.APPLE,ID.MELONSLICE,ID.CACTUS,ID.SUGARCANE,ID.BAMBOO,ID.CRIMSONWART,ID.PUMPKIN,ID.MELON,ID.HAYBALE,ID.BREAD,ID.CAKE,ID.PUMPKINPIE,...BL.map((b,i)=>/flower|mushroom|Rose|Tulip|Daisy|Poppy/i.test(b.n)&&!b.item?i:0).filter(Boolean)].forEach(i=>{if(i)o[i]=o[i]||.65;});[ID.HAYBALE,ID.CAKE,ID.PUMPKINPIE,ID.BREAD].forEach(i=>{if(i)o[i]=.85;});return o;};
function composterUse(t,k){const M=META[k]||(META[k]={lv:0});swing=1;
  if(t.b===ID.COMPOSTERREADY){set(t.x,t.y,t.z,ID.COMPOSTER);M.lv=0;give(ID.BONEMEAL,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.BONEMEAL,n:1});burstColor(t.x+.5,t.y+1,t.z+.5,0xf0f0e0,12);pop(900,.15,.3);saveSoon();return true;}
  const id=heldId(),ch=COMPOST()[id];if(!ch){if(id&&!BL[id].item)return false;toast(`Composter ${M.lv||0}/7 — put in seeds, leaves, saplings, wheat, fruit, flowers and other plant things.`,2400);return true;}
  takeHeld(1);burstColor(t.x+.5,t.y+1,t.z+.5,0x6ab040,5);if(Math.random()<ch){M.lv=(M.lv||0)+1;pop(500,.1,.25);if(M.lv>=7){set(t.x,t.y,t.z,ID.COMPOSTERREADY);toast("The composter is full — right-click it for bone meal! 🦴",2000);}else toast(`Composter ${M.lv}/7`,900);}else pop(300,.06,.15);saveSoon();return true;}
// Cauldron: holds 3 bottles of water. Water bucket fills it, an empty bucket takes it all, bottles take or give one. Rain fills it slowly.
function cauldronUse(t){const k=pk(t.x,t.y,t.z),id=heldId(),full=t.b===ID.WATERCAULDRON,M=META[k]||(META[k]={p:[t.x,t.y,t.z]});M.p=[t.x,t.y,t.z];M.caul=1;const lv=full?(M.lv||3):0;
  const to=(n)=>{if(n<=0){set(t.x,t.y,t.z,ID.CAULDRON);M.lv=0;}else{M.lv=n;if(!full)set(t.x,t.y,t.z,ID.WATERCAULDRON);else dirtyAt(t.x,t.z);}pop(700,.15,.25);swing=1;saveSoon();};
  if(id===ID.WATERBUCKET){if(lv>=3)return false;exch(ID.BUCKET);to(3);return true;}
  if(id===ID.BUCKET&&lv>=3){exch(ID.WATERBUCKET);to(0);return true;}
  if(id===ID.GLASSBOTTLE&&lv>0){exch(ID.WATERBOTTLE);to(lv-1);return true;}
  if(id===ID.WATERBOTTLE&&lv<3){exch(ID.GLASSBOTTLE);to(lv+1);return true;}
  if(!id||BL[id].item){toast(full?`The cauldron holds ${lv} bottle${lv>1?"s":""} of water.`:"Fill the cauldron with a water bucket or water bottles (rain fills it too).",1800);return true;}return false;}
// Scaffolding: Space climbs, C climbs down, otherwise you stand on it; breaking one drops the whole tower above
function scaffoldBreak(t){let y=t.y+1,n=0;while(get(t.x,y,t.z)===ID.SCAFFOLDING&&n<64){set(t.x,y,t.z,0);burst(t.x,y,t.z,ID.SCAFFOLDING,true);y++;n++;}if(n&&MODE==="survival")give(ID.SCAFFOLDING,n);}
// Grindstone: takes the enchantments off a tool, weapon, armour or book and gives you some experience back
const GRI={},CUT={};
function grindResult(){const G=WIN&&GRI[WIN.key];if(!G||!G.s[0]||!G.s[0].e)return null;const a=G.s[0],xp=Object.values(a.e).reduce((s,v)=>s+v*3,0);const st={id:a.id===ID.ENCHANTEDBOOK?ID.BOOK:a.id,n:1};if(a.d)st.d=a.d;return {st,xp};}
function grindTake(shift){const r=grindResult();if(!r||(CUR&&!shift))return;GRI[WIN.key].s[0]=null;if(shift){const left=addTo(SL,ALLI,r.st);if(left)CUR=r.st;}else CUR=r.st;addXp(r.xp,P.x,P.y+1,P.z);pop(250,.4,.3);renderWin();saveSoon();}
function grindHtml(){const G=GRI[WIN.key],r=grindResult();return `<div class="lbl">Grindstone — takes enchantments off and gives you experience${r?` (+${r.xp})`:""}</div><div class="crow">${slotHtml("gr",0,G.s[0])}<div class="arrow">➜</div>${slotHtml("grr",0,r?r.st:null,"big")}</div>`;}
// Stonecutter: one stone block in, pick what to cut it into (slabs come two at a time)
const CUTS=()=>{const o={},L=(a,list)=>{if(ID[a]!==undefined)o[ID[a]]=list.filter(([b])=>ID[b]!==undefined).map(([b,n])=>[ID[b],n]);};
  L("STONE",[["STONEBRICKS",1],["STONESLAB",2],["STONEBRICKSLAB",2],["STONEBRICKSTAIRS",1]]);L("COBBLESTONE",[["COBBLESTONESLAB",2],["COBBLESTONESTAIRS",1]]);L("STONEBRICKS",[["STONEBRICKSLAB",2],["STONEBRICKSTAIRS",1]]);
  L("SANDSTONE",[["SANDSTONESLAB",2]]);L("GRANITE",[["POLISHEDGRANITE",1]]);L("DIORITE",[["POLISHEDDIORITE",1]]);L("ANDESITE",[["POLISHEDANDESITE",1]]);L("STARSTONE",[["STARBRICKS",1]]);L("SMOOTHSTONE",[["STONESLAB",2]]);return o;};
function cutStone(i){const C=CUT[WIN.key],st=C.s[0];if(!st)return;const L=CUTS()[st.id];if(!L||!L[i])return;const [out,n]=L[i];st.n--;if(!st.n)C.s[0]=null;const left=addTo(SL,ALLI,{id:out,n});if(left)toast("Your inventory is full!",1500);pop(2600,.08,.2);saveSoon();}
function cutHtml(){const C=CUT[WIN.key],st=C.s[0],L=st?CUTS()[st.id]:null;return `<div class="lbl">Stonecutter — put in stone, cobblestone, stone bricks, sandstone, granite …, then click what to make</div><div class="crow">${slotHtml("cu",0,st)}<div class="arrow">➜</div><div class="trade">${L?L.map(([o,n],i)=>`<div class="trow" data-sc="${i}"><span><img src="${iconOf(o)}"><b>${n>1?n:""}</b></span><em>${BL[o].n}</em></div>`).join(""):`<em style="opacity:.7">${st?"That can't be cut here.":"Nothing in yet."}</em>`}</div></div>`;}
// Observer: its face watches the block in front; when that block changes, the back sends a short redstone pulse
function obsStep(x,y,z,k,b,src){const M=META[k]||(META[k]={f:0});const d=DIR6[M.f||0],fid=get(x+d[0],y+d[1],z+d[2]);
  if(M.seen===undefined)M.seen=fid;else if(M.seen!==fid){M.seen=fid;M.pl=2;if(b===ID.OBSERVER){set(x,y,z,ID.OBSERVERON);b=ID.OBSERVERON;pop(1200,.03,.12);}}
  if(b===ID.OBSERVERON){if(!(M.pl>0)){set(x,y,z,ID.OBSERVER);return;}M.pl--;src.push([x,y,z,undefined,[x-d[0],y-d[1],z-d[2]]]);}}
const obsBackIs=(a,b,c,x,y,z)=>{const M=META[pk(a,b,c)]||{},d=DIR6[M.f||0];return a-d[0]===x&&b-d[1]===y&&c-d[2]===z;};
// Gloom wings (our own night flyers): when you haven't slept for 3 nights they circle high above at night and swoop down at you. They burn in the morning sun.
function gloomSpawn(){if(DIM||K_off()||!isNight()||(ME.awake||0)<3||Math.random()>.12)return;if(MOBS.filter(m=>m.kind==="gloom").length>=Math.min(4,(ME.awake||0)-1))return;
  if(!skyClear(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z)))return;const a=Math.random()*6.283;addMob("gloom",P.x+Math.cos(a)*14,P.y+16+Math.random()*6,P.z+Math.sin(a)*14);}
function gloomBrain(m,dt,dx,dz,dist){const p=m.g.position,flap=Math.sin(performance.now()/(m.st==="dive"?60:140))*.55;m.g.userData.arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*flap);
  if(ME.dead||K_off()||DIM){m.wy=5;return [Math.cos(m.yaw)*3,Math.sin(m.yaw)*3];}
  if(!m.st)m.st="circle";
  if(m.st==="circle"){m.ang=(m.ang===undefined?Math.random()*6.283:m.ang)+dt*.55;const tx=P.x+Math.cos(m.ang)*10,tz=P.z+Math.sin(m.ang)*10;m.wy=(P.y+10-p.y)*1.4;m.g.rotation.x=0;
    if(m.cool<=0&&dist<24&&!(ME.fx&&ME.fx.invis>0)){m.st="dive";m.dv=0;pop(300,.4,.12);tone(900,300,.5,"sawtooth",.04);}return [(tx-p.x)*1.6,(tz-p.z)*1.6];}
  if(m.st==="dive"){m.dv+=dt;const ey=P.y+1-p.y,l=Math.hypot(dx,ey,dz)||1;m.wy=ey/l*12;m.g.rotation.x=-.4;
    if(dist<1.1&&Math.abs(ey)<1.3){hurtMe(m.K.atk,dx,dz,"A Gloom wing swooped on you. (Sleep in a bed to keep them away.)");m.st="up";m.t=1.6;}else if(m.dv>4){m.st="up";m.t=1.6;}return [dx/l*12,dz/l*12];}
  m.g.rotation.x=.3;m.wy=7;if(m.t<=0){m.st="circle";m.cool=4+Math.random()*5;}const l=dist||1;return [-dx/l*5,-dz/l*5];}
// Bandit captain: one may lead the bandits at each tower (gold hat, red banner). Beat it for a Life charm (once per tower).
const CAPS={};
// Life charm: if it is in your hotbar when you would fall over, it breaks instead and you keep going with 2 hearts, healing and fire protection
function lifeCharm(){if(!survival())return false;const i=HOTI.find(j=>SL[j]&&SL[j].id===ID.LIFECHARM);if(i===undefined)return false;SL[i]=null;hud();ME.hp=4;ME.iframe=1.5;ME.fx=ME.fx||{};ME.fx.regen=Math.max(ME.fx.regen||0,20);ME.fx.fireres=Math.max(ME.fx.fireres||0,40);
  burstColor(P.x,P.y+1.2,P.z,0xffd030,30);burstColor(P.x,P.y+1.2,P.z,0x40e060,16);tone(500,1000,.5,"triangle",.08);setTimeout(()=>tone(750,1500,.6,"triangle",.07),200);toast("✨ Your Life charm saved you! (It broke.)",3000);bars();fxHud();saveSoon();return true;}
// a few things that tick: copper turning green, rain in cauldrons, counting nights without sleep, sheep wool growing back
let v17T=0;
function v17Tick(dt){for(const m of MOBS)if(m.shorn>0){m.shorn-=dt;if(m.shorn<=0){m.shorn=0;const w=m.g.userData.wool;if(w){w.scale.set(1,1,1);w.material.userData.c=new THREE.Color(0xf2f0ea);}}}
  if(!DIM){const n=isNight();if(ME.wasN&&!n&&survival()){ME.awake=(ME.awake||0)+1;if(ME.awake===3)toast("You haven't slept for 3 nights… something with wings may come at night. Sleep in a bed to stop it. 🛏",4000);}ME.wasN=n;}
  v17T-=dt;if(v17T>0)return;v17T=2;const pre=WPRE[DIM],now=Date.now();
  for(const k in META){const M=META[k];if(!M||(!M.cu&&!M.caul)||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;const b=get(x,y,z);
    if(M.cu){const st=COPPERS().indexOf(b);if(st<0){delete M.cu;delete M.wax;continue;}if(!M.wax&&st<3&&now>=M.cu){set(x,y,z,COPPERS()[st+1]);M.cu=now+cuWait();}}
    if(M.caul){if(b!==ID.CAULDRON&&b!==ID.WATERCAULDRON){delete M.caul;continue;}if(RAIN.on&&!DIM&&Math.random()<.08&&skyClear(x,y,z)){const lv=b===ID.WATERCAULDRON?(M.lv||3):0;if(lv<3){M.lv=lv+1;if(b===ID.CAULDRON)set(x,y,z,ID.WATERCAULDRON);else dirtyAt(x,z);}}}}}
function v17Use(t,k){if(v18Use(t,k)||v19Use(t,k)||v20Use(t,k)||v21Use(t,k)||v22Use(t,k))return true;const id=heldId();
  if(t.b===ID.BEEHIVE&&id===ID.SHEARS){if((HIVE[k]||0)>Date.now()){toast("No honeycomb yet — the bees are still making it.",1800);return true;}HIVE[k]=Date.now()+90000;give(ID.HONEYCOMB,3);if(MODE==="creative")addTo(SL,ALLI,{id:ID.HONEYCOMB,n:3});wearHeld();swing=1;pop(1800,.08,.3);
    if(Math.random()<.4)for(const b of MOBS)if(b.K.bee&&b.g.position.distanceTo(new THREE.Vector3(t.x,t.y,t.z))<10)b.angry=12;return true;}
  if(COPPERS().includes(t.b)&&(id===ID.HONEYCOMB||(BL[id]&&BL[id].tool==="axe"))){copperUse(t,k);return true;}
  if(t.b===ID.COMPOSTER||t.b===ID.COMPOSTERREADY)return composterUse(t,k);
  if(t.b===ID.GRINDSTONE){openWin("grind",k);return true;}if(t.b===ID.STONECUTTER){openWin("cut",k);return true;}
  return false;}
function v17Place(id,x,y,z){v19Place(id,x,y,z);v20Place(id,x,y,z);v22Place(id,x,y,z);const k=pk(x,y,z);if(COPPERS().includes(id))META[k]={cu:Date.now()+cuWait(),p:[x,y,z]};if(id===ID.CAULDRON)META[k]={caul:1,p:[x,y,z],lv:0};if(id===ID.COMPOSTER)META[k]={lv:0};
  if(id===ID.OBSERVER)toast("The observer's face watches the block in front of it — when that block changes, the back sends a redstone pulse.",3200);}
function v17Break(t){if(t.b===ID.SCAFFOLDING)scaffoldBreak(t);if(heldId()===ID.SHEARS&&(t.b===ID.TALLGRASS)&&MODE==="survival")give(ID.TALLGRASS,1);}
// ---- 2026-12-03 v18: barrels, smoker and blast furnace, bells, the Star chest, wind vaults (Gusts, wind charges, the Smasher), Shellbacks and wolf armour ----
// smoker (food only) and blast furnace (ores only) work twice as fast as a furnace; FURN[k].kind remembers which one it is
const CT=f=>f&&f.kind?COOK/2:COOK;
const BLASTOK=()=>[ID.IRONORE,ID.GOLDORE,ID.COPPERORE,ID.EMERALDORE,ID.LAPISORE,ID.REDSTONEORE,ID.QUARTZORE,ID.EMBERDEBRIS];
function furnOut(f,id){const o=SMELT[id];if(!o||!f)return o;if(f.kind==="smoke"&&!BL[o].food)return undefined;if(f.kind==="blast"&&!BLASTOK().includes(id))return undefined;return o;}
const FKIND=b=>b===ID.SMOKER?"smoke":b===ID.BLASTFURNACE?"blast":undefined;
function furnOf(k,b){if(!FURN[k])FURN[k]={s:[null,null,null],burn:0,burnMax:0,cook:0};const kd=FKIND(b);if(kd)FURN[k].kind=kd;else delete FURN[k].kind;return FURN[k];}
const furnLbl=f=>f&&f.kind==="smoke"?"Smoker — cooks food twice as fast":f&&f.kind==="blast"?"Blast furnace — smelts ores twice as fast":"Furnace";
// the bell: ring it and every monster within 32 blocks shows a red marker you can see through walls for 15 s
const glowM=new THREE.MeshBasicMaterial({color:0xff3030,depthTest:false,transparent:true,opacity:.9}),glowG=new THREE.OctahedronGeometry(.22);
function ringBell(x,y,z){[0,1,2].forEach(i=>setTimeout(()=>{tone(1320,1310,1.4,"sine",.07);tone(1980,1970,.9,"sine",.03);},i*70));burstColor(x+.5,y+.6,z+.5,0xffd040,10);swing=1;
  let n=0;const c=new THREE.Vector3(x+.5,y+.5,z+.5);for(const m of MOBS)if(!m.K.animal&&!m.K.golem&&!m.K.snowg&&!m.tamed&&!m.K.boss&&m.g.position.distanceTo(c)<32){m.glowT=15;n++;}
  toast(n?`Ding! ${n} monster${n>1?"s":""} nearby — the red markers show where, even through walls. 🔔`:"Ding! No monsters nearby. 🔔",2400);return n;}
// wind vaults: deep copper-and-ashstone halls (one may sit in each 112-block square of new land) with a wind cage, two vaults and two chests
const WCAGES={};
function vaultIn(rx,rz){if(h2(rx*23-5,rz*41+3)>.45)return null;const cx=rx*112+16+Math.floor(h2(rx+5,rz-11)*80),cz=rz*112+16+Math.floor(h2(rx-11,rz+5)*80);if(oldLand(cx,cz))return null;const y=12+Math.floor(h2(rx+3,rz+17)*14);if(y>heightAt(cx,cz)-12)return null;return {cx,cz,y};}
function vaultGen(X0,Z0,put,chest){for(let rx=Math.floor((X0-10)/112);rx<=Math.floor((X0+CS+10)/112);rx++)for(let rz=Math.floor((Z0-10)/112);rz<=Math.floor((Z0+CS+10)/112);rz++){const v=vaultIn(rx,rz);if(!v)continue;const {cx,cz,y}=v;
    for(let dx=-7;dx<=7;dx++)for(let dz=-7;dz<=7;dz++)for(let yy=y-1;yy<=y+6;yy++){const ax=Math.abs(dx),az=Math.abs(dz),x=cx+dx,z=cz+dz,wall=ax===7||az===7||yy===y-1||yy===y+6;
      put(x,yy,z,!wall?0:yy===y-1?((dx+dz)&1?ID.COPPERBRICKS:ID.ASHSTONEBRICKS):(yy===y+2||yy===y+3)&&(dx%3===0||dz%3===0)?ID.COPPERBRICKS:ID.ASHSTONEBRICKS);}
    for(const [ax,az] of [[-4,-4],[4,-4],[-4,4],[4,4]]){for(let yy=y;yy<=y+5;yy++)put(cx+ax,yy,cz+az,ID.COPPERBLOCK);put(cx+ax+(ax>0?-1:1),y,cz+az,ID.LANTERN);}
    if(put(cx,y,cz,ID.WINDCAGE))WCAGES[pk(cx,y,cz)]={x:cx,y,z:cz,t:2};
    put(cx,y,cz+5,ID.ASHSTONEBRICKS);put(cx,y+1,cz+5,ID.VAULT);put(cx-5,y,cz,ID.VAULT);
    chest(cx+5,y,cz-5,"wind");chest(cx-5,y,cz-5,"wind");}}
// the wind cage lets out Gusts (2 at a time) while you are within 14 blocks; beat 6 and it gives a Vault key and goes quiet (META wk = beaten, wd = done)
function wcageTick(dt){if(DIM||!dt)return;for(const k in WCAGES){const c=WCAGES[k];if(!CHUNKS.has(ck(Math.floor(c.x/CS),Math.floor(c.z/CS))))continue;if(get(c.x,c.y,c.z)!==ID.WINDCAGE){delete WCAGES[k];continue;}
    const M=META[k]||{};if(M.wd)continue;const d=Math.hypot(P.x-c.x-.5,P.y-c.y,P.z-c.z-.5);if(d>14)continue;if(Math.random()<dt*6)burstColor(c.x+.5,c.y+.5,c.z+.5,Math.random()<.6?0xa0e8ff:0xd08040,1);
    if(!survival()||!MONSTERS||ME.dead)continue;c.t-=dt;if(c.t>0)continue;c.t=4+Math.random()*3;
    const alive=MOBS.filter(m=>m.cage===k).length;if(alive>=2||alive+(M.wk||0)>=6)continue;
    for(let tries=0;tries<14;tries++){const x=c.x+Math.floor(Math.random()*7)-3,z=c.z+Math.floor(Math.random()*7)-3,y=c.y;if((x===c.x&&z===c.z)||solid(get(x,y,z))||solid(get(x,y+1,z))||mobHit(x+.5,y+.1,z+.5,KINDS.gust.hw,KINDS.gust.h))continue;
      const m=addMob("gust",x+.5,y+.1,z+.5);m.cage=k;burstColor(x+.5,y+1,z+.5,0xa0e8ff,14);pop(1600,.4,.2);break;}}}
function v18Dead(m){const p=m.g.position;if(m.cage){const M=META[m.cage]||(META[m.cage]={});M.wk=(M.wk||0)+1;
    if(M.wk>=6&&!M.wd){M.wd=1;if(survival()){give(ID.VAULTKEY,1);addXp(20,p.x,p.y,p.z);}tone(600,1200,.5,"triangle",.07);toast("🗝 The wind cage goes quiet — you won a Vault key! Use it on a vault.",3500);}
    else if(!M.wd)toast(`Gust beaten! (${M.wk}/6)`,1200);saveSoon();}}
function openVault(t){set(t.x,t.y,t.z,ID.VAULTOPEN);const L=[["WINDCHARGE",4,10],["GUSTROD",1,3],["DIAMOND",1,2],["EMERALD",2,6],["GOLDINGOT",2,5],["IRONINGOT",2,5],["ENCHANTEDBOOK",0,1]],got=[];
  for(const [n,lo,hi] of L){const k=lo+Math.floor(Math.random()*(hi-lo+1));if(k<=0)continue;const st={id:ID[n],n:k};if(n==="ENCHANTEDBOOK")st.e=randBook();if(MODE!=="creative")addTo(SL,ALLI,st);got.push(`${k} ${BL[ID[n]].n.toLowerCase()}`);}
  if(Math.random()<.35){if(MODE!=="creative")addTo(SL,ALLI,{id:ID.HEAVYCORE,n:1});got.push("a HEAVY CORE (put it on a gust rod to make a Smasher!)");}
  hud();burstColor(t.x+.5,t.y+1,t.z+.5,0xffd040,20);burstColor(t.x+.5,t.y+1,t.z+.5,0xa0e8ff,14);tone(500,1000,.4,"triangle",.07);setTimeout(()=>tone(750,1500,.5,"triangle",.06),180);
  toast("The vault opened: "+got.join(", ")+".",5000);saveSoon();}
// Gusts (our own wind spirits): hover a little off the ground, keep 5–9 blocks away and shoot wind charges that knock you flying
function gustBrain(m,dt,dx,dz,dist){const p=m.g.position,t=performance.now()/1000,rods=m.g.userData.rods;if(rods)rods.rotation.y+=dt*4;
  let gy=p.y-2;for(let y=Math.floor(p.y+.5);y>Math.floor(p.y)-8;y--)if(solid(get(Math.floor(p.x),y-1,Math.floor(p.z)))){gy=y;break;}
  m.wy=(Math.max(gy+.3,Math.min(P.y+1,gy+2.5))+Math.sin(t*2+m.yaw)*.4-p.y)*2.5;
  if(ME.dead||K_off()||dist>24)return [0,0];const l=dist||1,s=dist<5?-2.6:dist>9?2.6:0,side=Math.sin(t*.9+(m.seed||(m.seed=Math.random()*9)))*2.2;
  if(m.cool<=0&&dist<16){const from=new THREE.Vector3(p.x,p.y+1.1,p.z),me=new THREE.Vector3(P.x,P.y+1,P.z);if(canSee(from,me)){m.cool=2.3+Math.random()*1.2;throwIt("gwind",from,me,null,m);tone(500,900,.25,"sine",.04);}}
  return [dx/l*s-dz/l*side,dz/l*s+dx/l*side];}
// a wind charge bursts: everything within 2.6 blocks is pushed away and up; you are launched up (and land softly back where you started)
function windBurst(x,y,z,by,mine){burstColor(x,y,z,0xd8f4ff,18);pop(2200,.35,.25);tone(300,900,.3,"sine",.06);
  for(const m of MOBS){if(m===by||m.K.boss||(P.ride&&P.ride.m===m))continue;const q=m.g.position,ex=q.x-x,ey=q.y+m.K.h/2-y,ez=q.z-z,d=Math.hypot(ex,ey,ez);if(d>2.6)continue;const l=Math.hypot(ex,ez)||1,f=(2.6-d)/2.6;
    m.vx+=ex/l*9*f;m.vz+=ez/l*9*f;m.vy=Math.max(m.vy,7*f+2);if(mine)hitMob(m,1,ex,ez,true);}
  const ex=P.x-x,ey=P.y+.9-y,ez=P.z-z,d=Math.hypot(ex,ey,ez);if(d<2.6&&!P.fly&&!ME.dead){const l=Math.hypot(ex,ez)||1,f=(2.6-d)/2.6;if(P.ride)dismount();P.vx+=ex/l*10*f;P.vz+=ez/l*10*f;P.vy=Math.max(P.vy,9+10*f);P.ground=false;ME.windY=P.y;ME.peak=null;}}
// the Smasher: hit something while falling and the fall becomes extra damage (and you take none); things nearby are thrown back
function smash(m){const fall=ME.peak!==null?ME.peak-P.y:0;if(fall<1.5||P.ground)return 0;const b=4*Math.min(fall,3)+2*Math.max(0,Math.min(fall-3,5))+Math.max(0,fall-8);ME.peak=null;ME.windY=undefined;P.vy=Math.max(P.vy,6);
  const q=m.g.position;burstColor(q.x,q.y+.2,q.z,0xbbbbbb,24);burstColor(q.x,q.y+.2,q.z,0xa0e8ff,12);pop(120,1.2,.35);tone(90,50,.5,"square",.12);
  for(const o of MOBS)if(o!==m&&!o.tamed&&!o.K.boss&&o.g.position.distanceTo(q)<3.5){const ex=o.g.position.x-q.x,ez=o.g.position.z-q.z,l=Math.hypot(ex,ez)||1;o.vx+=ex/l*7;o.vz+=ez/l*7;o.vy=Math.max(o.vy,6);}
  toast(`SMASH! +${Math.round(b)} damage from your fall 💥`,1400);return Math.round(b);}
// Shellbacks (our own little armoured diggers of savanna and badlands): run near one, or walk right up without creeping, and it curls into a ball
function shellBrain(m,dt,dx,dz,dist){const U=m.g.userData,run=keys.ShiftLeft||keys.ShiftRight,creep=keys.KeyC;
  const scare=m.hurtT>0||(dist<6&&run&&!creep)||(dist<2.4&&!creep)||MOBS.some(o=>!o.K.animal&&!o.tamed&&o.g.position.distanceTo(m.g.position)<4);
  if(scare)m.roll=Math.max(m.roll||0,4);if(m.roll>0)m.roll-=dt;const r=m.roll>0;
  if(U.shell){U.shell.rotation.x=r?.5:0;U.shell.position.y=r?-.08:0;}if(U.head)U.head.visible=!r;U.legs.forEach(l=>l.visible=!r);return r?[0,0]:null;}
function wolfArmor(m,v){m.armor=v;const U=m.g.userData;if(!U.armorMk){const mt=new THREE.MeshBasicMaterial({color:0xb06a54});mt.userData.c=new THREE.Color(0xb06a54);U.mats.push(mt);
    const b=new THREE.Mesh(new THREE.BoxGeometry(.48,.3,.72),mt);b.position.set(0,.74,0);m.g.add(b);U.armorMk=b;}U.armorMk.visible=v>0;}
function v18Dmg(m,dmg){if(m.harm)dmg=Math.ceil(dmg*[1,.6,.45,.3][m.harm]);if(m.K.starshell&&!m.open)dmg=Math.ceil(dmg/3);if(m.roll>0)dmg=Math.ceil(dmg/2);if(m.armor>0&&dmg>0){m.armor-=dmg;dmg=0;pop(1400,.05,.2);if(m.armor<=0){wolfArmor(m,0);toast("Your wolf's armour broke! Make a new one from 5 shell scutes.",2600);pop(3000,.25,.3);}saveSoon();}return dmg;}
function v18Creature(m,id){if(v24Creature(m,id))return true;if(!m.K)return false;const p=m.g.position;
  if(m.kind==="shellback"&&id===ID.BRUSH){swing=1;if(m.roll>0){toast("It's curled up! Creep up to it (hold C) and brush it gently.",2200);return true;}
    if((m.brushAt||0)>Date.now()){toast("This Shellback has no loose scutes right now — try again later.",1800);return true;}m.brushAt=Date.now()+120000;give(ID.SHELLSCUTE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.SHELLSCUTE,n:1});
    wearHeld();burstColor(p.x,p.y+.5,p.z,0xb06a54,10);pop(3000,.06,.1);toast("You brushed off a shell scute! 5 make armour for your wolf.",2200);return true;}
  if(m.K.wolf&&m.tamed){if(id===ID.WOLFARMOUR&&!(m.armor>0)){if(survival())takeHeld(1);wolfArmor(m,64);pop(500,.15,.3);toast("Your wolf wears its armour now — it takes the hits instead of your wolf. 🛡",2600);saveSoon();return true;}
    if(m.armor>0&&id===ID.SHELLSCUTE&&m.armor<64){if(survival())takeHeld(1);m.armor=Math.min(64,m.armor+16);pop(900,.1,.3);toast(`Wolf armour mended (${m.armor}/64).`,1500);saveSoon();return true;}
    if(m.armor>0&&id===ID.SHEARS){wolfArmor(m,0);give(ID.WOLFARMOUR,1);wearHeld();pop(1800,.08,.3);saveSoon();return true;}}
  return false;}
function v18Use(t,k){const b=t.b;
  if(b===ID.BARREL){openWin("chest",k);WIN.lbl="Barrel";renderWin();pop(300,.15,.2);return true;}
  if(b===ID.SMOKER||b===ID.BLASTFURNACE){furnOf(k,b);openWin("furnace",k);return true;}
  if(b===ID.BELL){ringBell(t.x,t.y,t.z);return true;}
  if(b===ID.STARCHEST){if(!Array.isArray(CHESTS["★"]))CHESTS["★"]=new Array(27).fill(null);openWin("chest","★");WIN.lbl="Star chest — the same things are inside every Star chest, in every world";renderWin();pop(400,.3,.3);return true;}
  if(b===ID.VAULT){if(heldId()!==ID.VAULTKEY){toast("This vault is locked. 🗝 Beat 6 Gusts from the wind cage to win a Vault key.",2800);return true;}takeHeld(1);swing=1;openVault(t);return true;}
  if(b===ID.VAULTOPEN){toast("This vault has been opened already.",1600);return true;}
  if(b===ID.WINDCAGE){const M=META[k]||{};toast(M.wd?"This wind cage is quiet now — you beat its Gusts.":`Gusts come out of this cage while you're near. Beat ${6-(M.wk||0)} more to win a Vault key.`,2600);return true;}
  return false;}
function v18Held(){if(v22Held())return true;const id=heldId();if(id===ID.WINDCHARGE&&count(id)>0){throwHeld("wind");return true;}return false;}
function v18Tick(dt){wcageTick(dt);
  for(const m of MOBS){if(m.glowT>0){m.glowT-=dt;if(!m.glowMk){const mk=new THREE.Mesh(glowG,glowM);mk.renderOrder=999;mk.position.y=m.K.h+.45;m.g.add(mk);m.glowMk=mk;}m.glowMk.rotation.y+=dt*3;}
    if(m.glowMk&&!(m.glowT>0)){m.g.remove(m.glowMk);m.glowMk=null;}}}
// ---- 2026-12-03 v19: sunken sea temples (Spineeyes, sponges, gold), leads and name tags, the Stillwood, bowls and mushroom stew ----
// sunken temples sit on the deep sea floor of new land (one may sit in each 160-block square): seastone walls, sea lamps, wet sponges in a corner room and 8 gold blocks sealed in the middle
const SEATEMPLES={};let v19T=0;
function seaTempleIn(rx,rz){const key="s"+rx+","+rz;if(VCACHE.has(key))return VCACHE.get(key);let T=null;
  if(h2(rx*17+29,rz*13-31)<.75)for(let i=0;i<8&&!T;i++){const cx=rx*160+24+Math.floor(h2(rx-13+i*7,rz+4)*112),cz=rz*160+24+Math.floor(h2(rx+4,rz-13+i*5)*112);if(oldLand(cx,cz))continue;
    if(heightAt(cx,cz)>SEA-6)continue;let ok=true;for(const [a,b] of [[-9,-9],[9,-9],[-9,9],[9,9],[0,-10],[0,10],[-10,0],[10,0]])if(heightAt(cx+a,cz+b)>SEA-4){ok=false;break;}if(ok)T={cx,cz,y:SEA-11};}
  VCACHE.set(key,T);return T;}
function seaTempleGen(X0,Z0,put){for(let rx=Math.floor((X0-12)/160);rx<=Math.floor((X0+CS+12)/160);rx++)for(let rz=Math.floor((Z0-12)/160);rz<=Math.floor((Z0+CS+12)/160);rz++){const T=seaTempleIn(rx,rz);if(!T)continue;const {cx,cz,y}=T;
    for(let dx=-10;dx<=10;dx++)for(let dz=-10;dz<=10;dz++){const x=cx+dx,z=cz+dz,ax=Math.abs(dx),az=Math.abs(dz);for(let yy=y-3;yy<=y;yy++)put(x,yy,z,ID.SEASTONE);for(let yy=y+1;yy<SEA;yy++)put(x,yy,z,ID.WATER);
      if(ax>9||az>9)continue;
      for(let yy=y+1;yy<=y+6;yy++){if(ax===9||az===9){const door=dz===-9&&dx>=-1&&dx<=1&&yy<=y+3;put(x,yy,z,door?ID.WATER:(yy===y+4&&(dx%3===0||dz%3===0))?ID.SEALAMP:ID.SEASTONEBRICKS);}}
      put(x,y+7,z,(ax===9&&az===9)?ID.SEALAMP:ID.SEASTONE);if(ax<=5&&az<=5)put(x,y+8,z,(ax===5&&az===5)?ID.SEALAMP:ID.SEASTONEBRICKS);}
    for(const [a,b] of [[-5,-5],[5,-5],[-5,5],[5,5]])for(let yy=y+1;yy<=y+6;yy++)put(cx+a,yy,cz+b,yy===y+4?ID.SEALAMP:ID.SEASTONEBRICKS);
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let yy=y+1;yy<=y+5;yy++){const edge=Math.abs(dx)===2||Math.abs(dz)===2||yy===y+5;put(cx+dx,yy,cz+dz,edge?ID.SEASTONEBRICKS:(dx<=0&&dz<=0&&dx>=-1&&dz>=-1&&yy<=y+2)?ID.GOLDBLOCK:ID.WATER);}
    for(let dx=6;dx<=8;dx++)for(let dz=6;dz<=8;dz++)put(cx+dx,y+6,cz+dz,(dx+dz)%2?ID.WETSPONGE:ID.SEASTONE);
    SEATEMPLES[pk(cx,y,cz)]={x:cx,y,z:cz};}}
// Spineeyes (our own spiky one-eyed guardian fish) swim around the temples; one that can see you charges a beam for 2.2 s, then it hits for 5
const beamMat=new THREE.LineBasicMaterial({color:0xb060ff});const LINES=[];
function lineFor(m,col){if(!m.lineL){const g=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(6),3));m.lineL=new THREE.Line(g,new THREE.LineBasicMaterial({color:col}));m.lineL.frustumCulled=false;scene.add(m.lineL);LINES.push(m);}m.lineL.visible=true;return m.lineL;}
function lineSet(L,a,b){const q=L.geometry.attributes.position;q.setXYZ(0,a.x,a.y,a.z);q.setXYZ(1,b.x,b.y,b.z);q.needsUpdate=true;}
function lineOff(m){if(m.lineL)m.lineL.visible=false;}
function spineBrain(m,dt,dx,dz,dist){const p=m.g.position,inW=BL[get(Math.floor(p.x),Math.floor(p.y+.4),Math.floor(p.z))].water;
  if(!inW){lineOff(m);m.beam=0;m.wy=-2;if(m.ground&&Math.random()<dt*2){m.vy=3;m.vx=(Math.random()-.5)*3;m.vz=(Math.random()-.5)*3;}return [0,0];}
  if(ME.dead||K_off()||dist>20){lineOff(m);m.beam=0;if(m.t<=0){m.t=2+Math.random()*3;m.wy=(Math.random()-.5)*1.2;const a=Math.random()*6.283;m.wx=Math.cos(a);m.wz=Math.sin(a);}return [m.wx||0,m.wz||0];}
  m.wy=Math.max(-2.5,Math.min(2.5,(P.y+.6-p.y)*1.4));m.yaw=Math.atan2(-dx,-dz);const l=dist||1,s=dist>9?2.2:dist<4?-1.4:0;
  const from=new THREE.Vector3(p.x,p.y+.45,p.z),me=new THREE.Vector3(P.x,P.y+1.1,P.z);
  if(m.cool<=0&&dist<16&&canSee(from,me)){m.beam=(m.beam||0)+dt;const L=lineFor(m,0xb060ff),f=Math.min(1,m.beam/2.2);L.material.color.setHSL(.78-.64*f,1,.55+.2*f);lineSet(L,from,me);if(Math.random()<dt*3)tone(300+f*900,320+f*900,.08,"sine",.02);
    if(m.beam>=2.2){m.beam=0;m.cool=3;lineOff(m);hurtMe(5,undefined,undefined,"A Spineeye's beam got you.");burstColor(P.x,P.y+1.2,P.z,0xffe060,8);}}
  else{m.beam=0;lineOff(m);}return [dx/l*s,dz/l*s];}
function seaTick(){if(DIM||!MONSTERS||!survival()||ME.dead)return;for(const k in SEATEMPLES){const T=SEATEMPLES[k];if(Math.hypot(P.x-T.x,P.z-T.z)>40)continue;if(!CHUNKS.has(ck(Math.floor(T.x/CS),Math.floor(T.z/CS))))continue;
    if(MOBS.filter(m=>m.kind==="spineeye"&&Math.hypot(m.g.position.x-T.x,m.g.position.z-T.z)<30).length>=4||Math.random()>.35)continue;
    for(let n=0;n<10;n++){const x=T.x+Math.floor(Math.random()*25)-12,z=T.z+Math.floor(Math.random()*25)-12,y=T.y+2+Math.floor(Math.random()*8);if(get(x,y,z)!==ID.WATER||get(x,y+1,z)!==ID.WATER||Math.hypot(x-P.x,z-P.z)<6)continue;addMob("spineeye",x+.5,y,z+.5);break;}}}
// a sponge soaks up the water around it (up to 65 blocks, 6 away) and turns into a wet sponge; dry a wet sponge in a furnace
function spongeSoak(x,y,z){const seen=new Set([x+","+y+","+z]),q=[[x,y,z,0]];let n=0;
  while(q.length&&n<65){const [a,b,c,d]=q.shift();for(const [i,j,k] of DIR6){const X=a+i,Y=b+j,Z=c+k,key=X+","+Y+","+Z;if(seen.has(key))continue;seen.add(key);if(!BL[get(X,Y,Z)].water||get(X,Y,Z)===ID.LAVA)continue;set(X,Y,Z,0);n++;if(d<6)q.push([X,Y,Z,d+1]);if(n>=65)break;}}
  if(n){set(x,y,z,ID.WETSPONGE);pop(600,.3,.25);burstColor(x+.5,y+.5,z+.5,0x60a0ff,12);}return n;}
// leads: right-click an animal holding a lead and it follows you (it snaps past 14 blocks); right-click a fence to tie it there; right-click it with a lead to let it go
const leadCol=0x8a6a3a;
function leashStep(m){if(!m.lead&&!m.post)return null;const p=m.g.position,T=m.lead?{x:P.x,y:P.y,z:P.z}:{x:m.post[0]+.5,y:m.post[1],z:m.post[2]+.5},ex=T.x-p.x,ez=T.z-p.z,d=Math.hypot(ex,ez);
  if(m.post&&CHUNKS.has(ck(Math.floor(m.post[0]/CS),Math.floor(m.post[2]/CS)))&&BL[get(m.post[0],m.post[1],m.post[2])].shape!=="fence"){m.post=null;give(ID.LEAD,1);return null;}
  if(m.lead&&(d>14||Math.abs(T.y-p.y)>10)){m.lead=false;give(ID.LEAD,1);pop(2600,.1,.3);toast("The lead snapped! (Don't go too far.)",1800);return null;}
  if(m.K.fly)m.wy=(T.y+1.2-p.y)*1.5;if(d<=3)return null;const s=Math.min(6,1+d*.8);return [ex/d*s,ez/d*s];}
const canLead=m=>m.K&&m.K.animal&&!m.K.swim&&!m.K.bat&&!(P.ride&&P.ride.m===m);
// name tags: a named animal stays (it is saved with the world) and shows its name
function nameSprite(m){const U=m.g.userData;if(U.nameS){m.g.remove(U.nameS);U.nameS=null;}if(!m.name)return;const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");x.font="bold 34px sans-serif";const w=Math.min(250,x.measureText(m.name).width+24);
  x.fillStyle="rgba(0,0,0,.45)";x.fillRect((256-w)/2,6,w,52);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.fillText(m.name,128,33);const t=new THREE.CanvasTexture(c);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));s.scale.set(1.6,.4,1);s.position.y=m.K.h+.45;s.userData.inv=1/(m.g.scale.x||1);m.g.add(s);U.nameS=s;}
function nameMob(m,name){m.name=String(name||"").trim().slice(0,20);if(!m.name)return false;if(!m.tamed&&(m.K.animal&&!isMonster(m)))m.keep=true;nameSprite(m);saveSoon();return true;}
function v19Creature(m,id){if(!m.K)return false;
  if(id===ID.NAMETAG){if(m.K.boss||m.g.userData.segs){toast("Bosses already have a name!",1800);return true;}const n=window.prompt("Name this creature:",m.name||"");if(n&&n.trim()){nameMob(m,n);takeHeld(1);swing=1;pop(1200,.1,.3);toast(`Hello, ${m.name}!`,1600);}lock&&lock();return true;}
  if(id===ID.LEAD){if(m.lead||m.post){m.lead=false;m.post=null;give(ID.LEAD,1);pop(900,.1,.3);toast(`You let the ${m.K.name.toLowerCase()} go.`,1400);return true;}
    if(!canLead(m)){toast("You can put a lead on animals.",1500);return true;}m.lead=true;m.keep=true;takeHeld(1);swing=1;pop(500,.15,.3);toast(`The ${m.K.name.toLowerCase()} follows you on the lead. Right-click a fence to tie it up.`,2600);return true;}
  return false;}
function v19Use(t,k){const b=t.b,id=heldId();
  if(BL[b].shape==="fence"){const mine=MOBS.filter(m=>m.lead),tied=MOBS.filter(m=>m.post&&m.post[0]===t.x&&m.post[1]===t.y&&m.post[2]===t.z);
    if(mine.length){mine.forEach(m=>{m.lead=false;m.post=[t.x,t.y,t.z];});pop(700,.1,.3);toast(`Tied ${mine.length} to the fence.`,1500);saveSoon();return true;}
    if(tied.length&&(!id||id===ID.LEAD)){tied.forEach(m=>{m.post=null;m.lead=true;});pop(900,.1,.3);toast("Untied — they follow you again.",1500);return true;}}
  return false;}
function v19Place(id,x,y,z){if(id===ID.SPONGE){const n=spongeSoak(x,y,z);if(n)toast(`The sponge soaked up ${n} water blocks. Dry it in a furnace to use it again.`,2400);}}
// the Stillwood (our own creaking tree-creature of forest nights): it only moves while you are NOT looking at it; it crumbles at sunrise and drops resin
function stillBrain(m,dt,dx,dz,dist){const p=m.g.position;
  if(!DIM&&dayLight()>.6){burstColor(p.x,p.y+1.2,p.z,0x5a4030,18);burstColor(p.x,p.y+1.2,p.z,0xff9a20,6);removeMob(m);return [0,0];}
  if(ME.dead||K_off()||dist>30)return [0,0];
  const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),ex=p.x-P.x,ey=p.y+1.6-(P.y+EYE),ez=p.z-P.z,l=Math.hypot(ex,ey,ez)||1;
  const seen=(d.x*ex+d.y*ey+d.z*ez)/l>.7&&canSee(new THREE.Vector3(P.x,P.y+EYE,P.z),new THREE.Vector3(p.x,p.y+1.6,p.z));
  if(seen){if(!m.frozen)pop(160,.25,.12);m.frozen=true;m.vx=m.vz=0;m.walk=0;return [0,0];}m.frozen=false;m.yaw=Math.atan2(-dx,-dz);
  if(dist<1.3&&Math.abs(P.y-p.y)<2&&m.cool<=0){m.cool=1.2;hurtMe(m.K.atk,dx,dz,"A Stillwood got you. (It can only move while you aren't looking at it!)");}
  if(Math.random()<dt*.8)tone(120,90,.25,"sawtooth",.025);const q=dist||1;return [dx/q*m.K.speed,dz/q*m.K.speed];}
function v19Tick(dt){if(!dt)return;
  for(let i=LINES.length-1;i>=0;i--){const m=LINES[i];if(!MOBS.includes(m)||(!m.lead&&!m.post&&m.kind!=="spineeye")){scene.remove(m.lineL);m.lineL.geometry.dispose();m.lineL=null;LINES.splice(i,1);}}
  for(const m of MOBS){if(!m.lead&&!m.post)continue;const p=m.g.position,L=lineFor(m,leadCol);L.material.color.setHex(leadCol);
    lineSet(L,new THREE.Vector3(p.x,p.y+m.K.h*.7,p.z),m.lead?new THREE.Vector3(P.x+Math.cos(P.yaw)*.3,P.y+1.1,P.z-Math.sin(P.yaw)*.3):new THREE.Vector3(m.post[0]+.5,m.post[1]+.7,m.post[2]+.5));}
  v19T-=dt;if(v19T<=0){v19T=1;seaTick();}}
// ---- 2026-12-03 v20: shell boxes (keep their things when broken), armour stands, item frames, copper bulbs, honey blocks, the Snuffler and its old seeds, fireflies ----
let v20T=0;const FLIES=[];
function v20Break(t,k){try{bankBreak(t);}catch(e){}v22Break(t,k);const b=t.b,sv=survival();
  if(b===ID.SHELLBOX){const c=CHESTS[k],st={id:ID.SHELLBOX,n:1};if(Array.isArray(c)&&c.some(Boolean))st.c=c.map(s=>s?Object.assign({},s):null);if(sv){addTo(SL,ALLI,st);hud();}delete CHESTS[k];}
  if(b===ID.ARMOURSTAND){const M=META[k];if(M&&sv){(M.arm||[]).forEach(s=>{if(s)addTo(SL,ALLI,s);});if(M.hand)addTo(SL,ALLI,M.hand);}delete META[k];}
  if(b===ID.ITEMFRAME){const M=META[k];if(M&&M.it&&sv)addTo(SL,ALLI,M.it);delete META[k];}
  if(b===ID.SNUFFLEREGG||/sprout/i.test(BL[b].n))delete META[k];}
function dirtyB(x,z){const c=CHUNKS.get(ck(Math.floor(x/CS),Math.floor(z/CS)));if(c)c.dirty=true;}
const ARMT=st=>{if(!st)return null;const B=BL[st.id];if(st.id===ID.CARVEDPUMPKIN)return TL["carved_pumpkin"];if(/Glider/.test(B.n))return TL["arm_glider"];if(/^Copper /.test(B.n))return TL["arm_copper"];return TL[["arm_leather","arm_leather","arm_iron","arm_diamond","arm_ember","arm_ember"][Math.min(5,(B.armor&&B.armor.tier)||1)]];};
// 2026-12-12 (Barbara: "add armor stands"): the stand is now a wooden dummy with a head, shoulders, arms and legs, holds a sword or tool, and friends see what it wears
function standBoxes(x,y,z,col){if(col)return [[.125,0,.125,.875,1,.875]];const P_=TL["oak_planks"],M=META[pk(x,y,z)]||{},o=[[.125,0,.125,.875,.0625,.875,TL["smooth_stone"]||P_],
    [.36,.0625,.44,.46,.85,.56],[.54,.0625,.44,.64,.85,.56],[.34,.85,.42,.66,1.3,.58,P_,1],[.15,1.3,.42,.85,1.4,.58,P_,1],[.15,.85,.44,.25,1.3,.56,P_,1],[.75,.85,.44,.85,1.3,.56,P_,1],[.36,1.4,.36,.64,1.68,.64,P_,1]];
  const a=M.arm||[];const B=[[.29,1.4,.29,.71,1.74,.71],[.12,.82,.36,.88,1.44,.64],[.31,.3,.37,.69,.9,.63],[.31,.06,.37,.69,.3,.63]];a.forEach((s,i)=>{const t=ARMT(s);if(t!=null)o.push([...B[i],t,1]);});
  const h=M.hand&&BL[M.hand.id];if(h&&h.t)o.push([.84,.62,.48,1.12,1.3,.52,h.t[h.item?0:1],1]);return o;}
function standSync(k){if(!NET.on)return;const M=META[k];if(!M)return;NET.standOut=NET.standOut||[];NET.standOut=NET.standOut.filter(q=>q[0]!=="st:"+k);NET.standOut.push(["st:"+k,[...(M.arm||[null,null,null,null]),M.hand||null]]);}
function standGot(key,a){const k=key.slice(3),M=META[k]||(META[k]={});M.arm=a.slice(0,4).map(s=>s&&BL[s.id]?s:null);M.hand=a[4]&&BL[a[4].id]?a[4]:null;const [x,,z]=k.replace(/^[^\d-]*/,"").split(",").map(Number);if(Number.isFinite(x))dirtyB(x,z);}
function frameBoxes(x,y,z,col){const M=META[pk(x,y,z)]||{f:2},d=DIR6[M.f===undefined?2:M.f],box=(lo,hi,th0,th1)=>{const b=[lo,lo,lo,hi,hi,hi];for(let a=0;a<3;a++)if(d[a]){b[a]=d[a]>0?th0:1-th1;b[a+3]=d[a]>0?th1:1-th0;}return b;};
  const o=[[...box(.125,.875,0,.0625),TL["item_frame"]]];if(col)return [o[0].slice(0,6)];if(M.it&&BL[M.it.id]&&BL[M.it.id].t)o.push([...box(.22,.78,.0625,.085),BL[M.it.id].t[BL[M.it.id].item?0:1]]);return o;}
function v20Place(id,x,y,z){const k=pk(x,y,z);
  if(id===ID.SHELLBOX){const st=SL[SEL];CHESTS[k]=st&&Array.isArray(st.c)?st.c.slice(0,27).map(s=>s?Object.assign({},s):null):new Array(27).fill(null);while(CHESTS[k].length<27)CHESTS[k].push(null);}
  if(id===ID.ITEMFRAME){const f=DIR6.findIndex(d=>d[0]===target.n[0]&&d[1]===target.n[1]&&d[2]===target.n[2]);META[k]={f:f<0?2:f};dirtyB(x,z);}
  if(id===ID.ARMOURSTAND)META[k]={arm:[null,null,null,null]};
  if(id===ID.SNUFFLEREGG){const moss=get(x,y-1,z)===ID.MOSS;META[k]={egg:Date.now()+(moss?90000:180000),p:[x,y,z]};toast(moss?"The egg sits on moss — it will hatch in about a minute and a half.":"The egg will hatch in about 3 minutes (faster on moss).",2600);}}
function v20Use(t,k){if(techUse(t,k))return true;const b=t.b,id=heldId(),st=SL[SEL];
  if(b===ID.SHELLBOX){openWin("chest",k);WIN.lbl="Shell box — break it and it keeps everything inside";WIN.box=true;renderWin();pop(300,.2,.25);return true;}
  if(b===ID.ITEMFRAME){const M=META[k]||(META[k]={f:2});if(M.it){if(survival())addTo(SL,ALLI,M.it);M.it=null;hud();}else if(st){M.it=Object.assign({},st,{n:1});takeHeld(1);}else return true;dirtyB(t.x,t.z);pop(900,.06,.2);swing=1;saveSoon();return true;}
  if(b===ID.ARMOURSTAND){const M=META[k]||(META[k]={arm:[null,null,null,null]});if(!M.arm)M.arm=[null,null,null,null];const A=id&&BL[id].armor;
    const T=id&&BL[id].tool&&!A;if(T||(!id&&M.hand&&(keys.ShiftLeft||keys.ShiftRight))){const old=M.hand||null;M.hand=T?Object.assign({},st,{n:1}):null;if(T){if(MODE!=="creative")SL[SEL]=old;}else if(old)addTo(SL,ALLI,old);toast(T?"🗡️ The stand is holding it. Right-click with an empty hand to swap armour, Shift + right-click to take it back.":"You took the stand's item back.",2000);}
    else if(A){const old=M.arm[A.slot];M.arm[A.slot]=Object.assign({},st,{n:1});if(MODE!=="creative"){SL[SEL]=old||null;if(st.n>1){SL[SEL]=old;addTo(SL,ALLI,Object.assign({},st,{n:st.n-1}));}}}
    else{for(let i=0;i<4;i++){const s=M.arm[i];M.arm[i]=ARM[i];ARM[i]=s;}toast("You swapped armour with the stand.",1400);}hud();dirtyB(t.x,t.z);standSync(k);pop(700,.1,.3);swing=1;saveSoon();return true;}
  if((id===ID.TORCHBLOOMSEED||id===ID.JARPOD)&&t.n[1]===1&&[ID.GRASS,ID.DIRT,ID.FARMLAND,ID.MOSS,ID.MUD].includes(b)&&!get(t.x,t.y+1,t.z)){const sp=id===ID.JARPOD?ID.JARSPROUT:ID.TORCHBLOOMSPROUT;set(t.x,t.y+1,t.z,sp);META[pk(t.x,t.y+1,t.z)]={gr:Date.now()+120000+Math.random()*60000,p:[t.x,t.y+1,t.z]};takeHeld(1);swing=1;pop(1500,.05,.2);return true;}
  if((b===ID.TORCHBLOOMSPROUT||b===ID.JARSPROUT)&&id===ID.BONEMEAL){set(t.x,t.y,t.z,b===ID.JARSPROUT?ID.JARPLANT:ID.TORCHBLOOM);delete META[k];takeHeld(1);burstColor(t.x+.5,t.y+.5,t.z+.5,0x80ff80,10);swing=1;return true;}
  return false;}
// the Snuffler (our own big, gentle, mossy sniffing creature): hatches from an egg found by brushing suspicious sand; every minute or so it sniffs the ground and digs up an old seed
function snuffBrain(m,dt,dx,dz,dist){const p=m.g.position,U=m.g.userData;if(m.sniff===undefined)m.sniff=20+Math.random()*30;
  if(m.dig>0){m.dig-=dt;if(U.head)U.head.rotation.x=.5+Math.sin(performance.now()/90)*.25;if(Math.random()<dt*10)burst(Math.floor(p.x),Math.floor(p.y-.5),Math.floor(p.z),ID.DIRT,true);
    if(m.dig<=0){if(U.head)U.head.rotation.x=0;const seed=Math.random()<.5?ID.TORCHBLOOMSEED:ID.JARPOD;if(dist<20&&!ME.dead){give(seed,1);if(MODE==="creative")addTo(SL,ALLI,{id:seed,n:1});toast(`The Snuffler dug up an old seed: ${BL[seed].n}! 🌱 Plant it on grass or dirt.`,2800);}tone(300,500,.3,"triangle",.05);m.sniff=50+Math.random()*50;}return [0,0];}
  m.sniff-=dt;if(m.sniff<=0&&m.ground){const g=get(Math.floor(p.x),Math.floor(p.y-.5),Math.floor(p.z));if([ID.GRASS,ID.DIRT,ID.MOSS,ID.MUD].includes(g)){m.dig=4;tone(180,240,.6,"sine",.04);return [0,0];}m.sniff=5;}
  return null;}
// fireflies: little lights that drift over swamps, forests, jungles and cherry groves at night
const flyG=new THREE.BoxGeometry(.07,.07,.07),flyM=new THREE.MeshBasicMaterial({color:0xfff07a,transparent:true,opacity:.95});
function fliesTick(dt){const want=!DIM&&isNight()&&["swamp","forest","jungle","cherry"].includes(biome(Math.floor(P.x),Math.floor(P.z)))&&P.y>heightAt(Math.floor(P.x),Math.floor(P.z))-4?26:0;
  while(FLIES.length>want){scene.remove(FLIES.pop().m);}
  while(FLIES.length<want){const m=new THREE.Mesh(flyG,flyM);const a=Math.random()*6.283,r=2+Math.random()*12,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,t=topAt(Math.floor(x),Math.floor(z));m.position.set(x,(t?t.y+1:P.y)+.5+Math.random()*2.5,z);scene.add(m);FLIES.push({m,ph:Math.random()*9,v:new THREE.Vector3()});}
  const now=performance.now()/1000;for(const f of FLIES){f.v.x+=(Math.random()-.5)*dt*2;f.v.y+=(Math.random()-.5)*dt*1.5;f.v.z+=(Math.random()-.5)*dt*2;f.v.multiplyScalar(.98);f.m.position.addScaledVector(f.v,dt);
    if(Math.hypot(f.m.position.x-P.x,f.m.position.z-P.z)>16){const a=Math.random()*6.283;f.m.position.x=P.x+Math.cos(a)*8;f.m.position.z=P.z+Math.sin(a)*8;}f.m.visible=Math.sin(now*2.2+f.ph)>-.3;}}
function v20Tick(dt){if(!dt)return;fliesTick(dt);v20T-=dt;if(v20T>0)return;v20T=1;const pre=WPRE[DIM],now=Date.now();
  for(const k in META){const M=META[k];if(!M||!M.p||(!M.egg&&!M.gr))continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;const b=get(x,y,z);
    if(M.egg){if(b!==ID.SNUFFLEREGG){delete META[k];continue;}if(Math.random()<.3)burstColor(x+.5,y+.4,z+.5,0x50a040,1);if(now>=M.egg){set(x,y,z,0);delete META[k];const m=addMob("snuffler",x+.5,y,z+.5);m.keep=true;m.baby=240;m.g.scale.setScalar(.5);burstColor(x+.5,y+.5,z+.5,0xc06040,14);pop(900,.3,.3);if(Math.hypot(x-P.x,z-P.z)<24)toast("A Snuffler hatched! 🥚 When it grows up it will sniff out old seeds.",3000);}}
    else if(M.gr){if(b!==ID.TORCHBLOOMSPROUT&&b!==ID.JARSPROUT){delete META[k];continue;}if(now>=M.gr){set(x,y,z,b===ID.JARSPROUT?ID.JARPLANT:ID.TORCHBLOOM);delete META[k];}}}}
// ---- 2026-12-03 v21: village raids (Bandit's grudge, three waves, the Gorehorn, Hero of the village), Starshells and skyfruit in the Starfall, carved pumpkins and jack o'lanterns ----
let RAID=null;
function villageNear(x,z,r){const rx=Math.floor(x/REG),rz=Math.floor(z/REG);for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){const v=villageIn(a,b);if(v&&Math.hypot(v.cx-x,v.cz-z)<r)return v;}return null;}
const heroCost=n=>ME.fx&&ME.fx.hero>0?Math.max(1,n-Math.ceil(n*.3)):n;
const WAVES=[["bandit","bandit","bandit","bandit"],["bandit","bandit","bandit","bandit","bandit","gorehorn"],["bandit","bandit","bandit","bandit","bandit","witch","gorehorn","captain"]];
function raidBar(){let el=document.getElementById("raidBar");if(!el){el=document.createElement("div");el.id="raidBar";el.style.cssText="position:fixed;top:44px;left:50%;transform:translateX(-50%);background:rgba(40,10,10,.78);color:#ffd9c0;font:bold 15px sans-serif;padding:6px 14px;border-radius:8px;border:1px solid #a33;pointer-events:none;z-index:5;text-align:center";document.body.appendChild(el);}
  if(!RAID){el.style.display="none";return;}el.style.display="block";const left=MOBS.filter(m=>m.raid).length;el.textContent=RAID.wait>0&&RAID.wave<WAVES.length?`🏴 Raid — wave ${RAID.wave+1} of ${WAVES.length} is coming…`:`🏴 Raid — wave ${RAID.wave} of ${WAVES.length} — ${left} raider${left===1?"":"s"} left`;}
function raidSpawnWave(){const R=RAID,kinds=WAVES[R.wave];R.wave++;let n=0;tone(160,120,1.4,"sawtooth",.08);setTimeout(()=>tone(150,110,1.4,"sawtooth",.07),500);
  for(const kind of kinds){for(let k=0;k<12;k++){const a=Math.random()*6.283,r=24+Math.random()*8,x=Math.floor(R.cx+Math.cos(a)*r),z=Math.floor(R.cz+Math.sin(a)*r),t=topAt(x,z);if(!t||BL[t.b].water||BL[t.b].leaf)continue;
      if(solid(get(x,t.y+1,z))||solid(get(x,t.y+2,z))||mobHit(x+.5,t.y+1,z+.5,KINDS[kind].hw,KINDS[kind].h))continue;const m=addMob(kind,x+.5,t.y+1,z+.5);m.raid=true;m.glowT=1e9;n++;break;}}
  toast(`🏴 Wave ${R.wave} of ${WAVES.length}: ${n} raiders are coming!`,2600);}
function raidStep(m,dist){if(!m.raid||ME.dead||dist<16)return null;const p=m.g.position,dx=P.x-p.x,dz=P.z-p.z,l=Math.hypot(dx,dz)||1;return [dx/l*m.K.speed,dz/l*m.K.speed];}
function raidTick(dt){if(DIM)return;
  if(!RAID){if(ME.fx&&ME.fx.grudge>0&&survival()&&MONSTERS&&!ME.dead){const v=villageNear(P.x,P.z,40);if(v){delete ME.fx.grudge;fxHud();RAID={cx:v.cx,cz:v.cz,wave:0,wait:4};toast("🏴 Your Bandit's grudge brought a RAID to this village! Defend it — three waves are coming.",4000);}}raidBar();return;}
  const R=RAID,far=Math.hypot(P.x-R.cx,P.z-R.cz)>110;
  if(ME.dead||far||!MONSTERS||!survival()){MOBS.filter(m=>m.raid).forEach(m=>{m.raid=false;m.glowT=0;});RAID=null;toast("The raid is over — the bandits won this time.",3000);raidBar();return;}
  const left=MOBS.filter(m=>m.raid).length;
  if(left===0){if(R.wave>=WAVES.length){RAID=null;ME.fx=ME.fx||{};ME.fx.hero=1200;fxHud();addXp(60,P.x,P.y+1,P.z);give(ID.EMERALD,6+Math.floor(Math.random()*6));give(ID.BELL,1);give(ID.HEROBANNER,1);
      [0,1,2,3].forEach(i=>setTimeout(()=>{launchFirework(R.cx+.5+(i-1.5)*4,heightAt(R.cx,R.cz)+3,R.cz+.5);},i*300));tone(600,1200,.6,"triangle",.08);setTimeout(()=>tone(800,1600,.7,"triangle",.07),250);
      toast("🏆 You saved the village! Hero of the village: trades are cheaper for 20 minutes, and the villagers gave you emeralds, a bell and a Hero banner.",5000);saveSoon();raidBar();return;}
    if(R.wait<=0)R.wait=6;R.wait-=dt;if(R.wait<=0)raidSpawnWave();}
  raidBar();}
// the Gorehorn (our own huge horned raid beast): it charges at you and throws you back
function goreBrain(m,dt,dx,dz,dist){if(ME.dead||K_off())return null;const l=dist||1;
  if(m.chg>0){m.chg-=dt;m.yaw=Math.atan2(-m.cx,-m.cz);if(dist<m.K.hw+1&&Math.abs(P.y-m.g.position.y)<2&&!m.hitDone){m.hitDone=true;hurtMe(m.K.atk,dx,dz,"A Gorehorn charged into you.");P.vy=Math.max(P.vy,7);P.vx+=dx/l*8;P.vz+=dz/l*8;}
    if(Math.random()<dt*20)burstColor(m.g.position.x,m.g.position.y+.2,m.g.position.z,0x8a7a6a,1);return [m.cx*9,m.cz*9];}
  if(m.cool<=0&&dist>4&&dist<16&&Math.abs(P.y-m.g.position.y)<3){m.cool=4+Math.random()*2;m.chg=1.1;m.hitDone=false;m.cx=dx/l;m.cz=dz/l;tone(90,60,.8,"sawtooth",.1);return [0,0];}
  return null;}
// Starshells (our own purple sky shells of the Starfall): they sit on the islands, open up and shoot slow homing bolts; a bolt makes you float up (Levitation)
function shellSpawn(){if(MOBS.filter(m=>m.kind==="starshell").length>=3||Math.random()>.25)return;for(let k=0;k<8;k++){const a=Math.random()*6.283,r=12+Math.random()*14,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
    for(let y=Math.floor(P.y)+8;y>Math.floor(P.y)-10;y--)if((get(x,y-1,z)===ID.STARSTONE||get(x,y-1,z)===ID.STARBRICKS)&&!get(x,y,z)&&!get(x,y+1,z)){addMob("starshell",x+.5,y,z+.5);return;}}}
function starshellBrain(m,dt,dx,dz,dist){const U=m.g.userData;m.oT=(m.oT||0)-dt;if(m.oT<=0){m.open=!m.open;m.oT=m.open?2.5+Math.random()*2:2+Math.random()*3;pop(m.open?500:300,.1,.15);}
  if(U.head)U.head.position.y+=((m.open?.95:.75)-U.head.position.y)*Math.min(1,dt*8);m.vx=m.vz=0;
  if(m.open&&m.cool<=0&&dist<16&&!ME.dead&&!K_off()){const p=m.g.position,from=new THREE.Vector3(p.x,p.y+.7,p.z),me=new THREE.Vector3(P.x,P.y+1,P.z);if(canSee(from,me)){m.cool=2.5;throwIt("lift",from,me,null,m);}}return [0,0];}
function skyHop(){const ox=P.x,oy=P.y,oz=P.z;for(let k=0;k<20;k++){const x=Math.floor(P.x+(Math.random()-.5)*16),z=Math.floor(P.z+(Math.random()-.5)*16);for(let y=Math.floor(P.y)+8;y>Math.floor(P.y)-8;y--)if(solid(get(x,y-1,z))&&!solid(get(x,y,z))&&!solid(get(x,y+1,z))&&!BL[get(x,y,z)].water){
      if(P.ride)dismount();burstColor(ox,oy+1,oz,0xb070d0,12);P.x=x+.5;P.y=y;P.z=z+.5;P.vx=P.vy=P.vz=0;ME.peak=null;tpSafe();burstColor(P.x,P.y+1,P.z,0xb070d0,12);pop(1200,.4,.2);return true;}}return false;}
function v21Use(t,k){const id=heldId();if(t.b===ID.PUMPKIN&&id===ID.SHEARS){set(t.x,t.y,t.z,ID.CARVEDPUMPKIN);give(ID.SEEDS,1);wearHeld();swing=1;pop(1800,.1,.25);burst(t.x,t.y,t.z,ID.PUMPKIN,true);toast("You carved the pumpkin! Wear it on your head and Shadow walkers won't mind you looking at them.",3000);return true;}return false;}
function v21Tick(dt){if(!dt)return;raidTick(dt);let el=document.getElementById("pumpkinV");const on=ARM[0]&&ARM[0].id===ID.CARVEDPUMPKIN&&!WIN;
  if(on&&!el){el=document.createElement("div");el.id="pumpkinV";el.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse 42% 30% at 30% 45%,transparent 60%,rgba(0,0,0,0) 61%),radial-gradient(ellipse 42% 30% at 70% 45%,transparent 60%,rgba(0,0,0,0) 61%),radial-gradient(ellipse at center,rgba(0,0,0,0) 40%,rgba(120,50,0,.55) 75%,rgba(60,20,0,.85) 100%)";document.body.appendChild(el);}
  if(el)el.style.display=on?"block":"none";}
// ---- 2026-12-03 v22: candles (up to four on a block, light them with flint and steel), banners (and the Hero banner from a won raid), the Wailer of the Underworld
// (its fireballs can be punched back), frogs that eat small Magma hoppers and Gloops (Bog lamps and slimeballs), the ram horn that sends monsters running ----
const CANDLEP=[[[.5,.5]],[[.37,.5],[.63,.5]],[[.37,.4],[.63,.4],[.5,.65]],[[.36,.36],[.64,.36],[.36,.64],[.64,.64]]],CANDLEH=[.42,.34,.28,.38];
function candleBoxes(x,y,z,col,B){if(col)return [[.3,0,.3,.7,.42,.7]];const n=Math.min(4,(META[pk(x,y,z)]||{}).c||1),o=[],W=TL["candle_wax"];
  CANDLEP[n-1].forEach(([cx,cz],i)=>{const h=CANDLEH[i];o.push([cx-.06,0,cz-.06,cx+.06,h,cz+.06,W],[cx-.016,h,cz-.016,cx+.016,h+.06,cz+.016,TL["wick"]]);if(B.glow)o.push([cx-.05,h+.05,cz-.05,cx+.05,h+.22,cz+.05,TL["candle_flame"],2]);});return o;}
function bannerBoxes(x,y,z,col,B){if(col)return [[.42,0,.42,.58,1,.58]];const f=(META[pk(x,y,z)]||{}).f||0,X=f%2===0,O=TL["oak_planks"],C=B.t[1];
  return [[.46,0,.46,.54,1.9,.54,O,1],X?[.06,1.82,.4,.94,1.9,.6,O,1]:[.4,1.82,.06,.6,1.9,.94,O,1],X?[.1,.28,.4,.9,1.82,.44,C,1]:[.4,.28,.1,.44,1.82,.9,C,1]];}
const isCandle=b=>b===ID.CANDLE||b===ID.CANDLELIT,isBanner=b=>BL[b]&&BL[b].shape==="banner";
function v22Place(id,x,y,z){v25Place(id,x,y,z);v24Place(id,x,y,z);const k=pk(x,y,z);if(isBanner(id)){META[k]={f:dirOfYaw()};dirtyB(x,z);}if(isCandle(id))META[k]={c:1};}
function v22Break(t,k){v25Break(t,k);v23Break(t,k);if(isCandle(t.b)){const n=(META[k]||{}).c||1;if(survival()&&n>1)give(ID.CANDLE,n-1);delete META[k];}if(isBanner(t.b))delete META[k];}
function v22Use(t,k){if(v23Use(t,k))return true;const b=t.b,id=heldId();
  if(isCandle(b)&&id===ID.CANDLE){const M=META[k]||(META[k]={c:1});if((M.c||1)>=4){toast("Four candles fit on one block.",1400);return true;}M.c=(M.c||1)+1;takeHeld(1);dirtyB(t.x,t.z);pop(1300,.05,.2);swing=1;saveSoon();return true;}
  if(b===ID.CANDLE&&id===ID.FLINTANDSTEEL){set(t.x,t.y,t.z,ID.CANDLELIT);wearHeld();swing=1;tone(700,500,.15,"triangle",.04);saveSoon();return true;}
  if(b===ID.CANDLELIT&&!id){set(t.x,t.y,t.z,ID.CANDLE);swing=1;burstColor(t.x+.5,t.y+.5,t.z+.5,0x999999,4);pop(400,.15,.1);saveSoon();return true;}
  return false;}
// the ram horn: goats sometimes drop one. Blow it and every monster nearby runs away from you for 8 seconds (then it needs 6 seconds to blow again)
function hornStep(m,dt){if(!(m.scared>0))return null;m.scared-=dt;const p=m.g.position,dx=p.x-P.x,dz=p.z-P.z,l=Math.hypot(dx,dz)||1,s=Math.max(2,(m.K.speed||1)*1.3);if(m.K.fly)m.wy=0;m.yaw=Math.atan2(dx,dz);return [dx/l*s,dz/l*s];}
function blowHorn(){if((ME.hornT||0)>0){toast(`You're out of breath — try again in ${Math.ceil(ME.hornT)} s.`,1200);return;}ME.hornT=6;swing=1;
  tone(150,150,1.5,"sawtooth",.09);tone(225,220,1.5,"triangle",.07);setTimeout(()=>tone(300,290,.9,"triangle",.05),300);let n=0;
  for(const m of MOBS)if(!m.K.animal&&!m.tamed&&!m.K.golem&&!m.K.snowg&&!m.K.wyrm&&!m.K.listener&&!m.K.starshell&&Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)<28){m.scared=8;m.angry=0;n++;}
  burstColor(P.x,P.y+1.4,P.z,0xe8d8b0,10);toast(n?`📯 The ram horn sent ${n} monster${n===1?"":"s"} running!`:"📯 Hoooo! (No monsters near enough to scare.)",2000);}
function v22Held(){if(v23Held())return true;if(heldId()===ID.RAMHORN){blowHorn();return true;}return false;}
// frogs hunt small Magma hoppers (and the smallest Gloops) and leave a Bog lamp (or a slimeball) behind
function frogHunt(m,dt){if(m.kind!=="frog"||m.tamed&&m.sit)return null;m.fhT=(m.fhT||0)-dt;if(m.fhT<=0||m.prey&&!MOBS.includes(m.prey)){m.fhT=1;const p=m.g.position;m.prey=null;let bd=8;
    for(const o of MOBS)if(o.kind==="hopper"||o.kind==="gloop1"){const d=o.g.position.distanceTo(p);if(d<bd){bd=d;m.prey=o;}}}
  const o=m.prey;if(!o)return null;const p=m.g.position,q=o.g.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;
  if(d<o.K.hw+.9&&Math.abs(q.y-p.y)<1.5){const lamp=o.kind==="hopper";burstColor(q.x,q.y+.4,q.z,lamp?0xffa040:0x70d060,12);removeMob(o);m.prey=null;tone(600,200,.12,"square",.05);
    if(Math.hypot(q.x-P.x,q.z-P.z)<24&&survival()){give(lamp?ID.BOGLAMP:ID.SLIMEBALL,1);toast(lamp?"🐸 Your frog ate a Magma hopper and spat out a Bog lamp!":"🐸 Your frog gobbled a little Gloop — here's a slimeball.",2400);}return [0,0];}
  m.yaw=Math.atan2(-dx,-dz);return [dx/d*2.6,dz/d*2.6];}
// the Wailer (our own huge pale floating jelly of the Underworld): it drifts high up, wails and spits big fireballs. Punch a fireball (left click) to knock it back!
const WAILF=[];
function wailerSpawn(){if(K_off()||Math.random()>.35||MOBS.filter(m=>m.kind==="wailer").length>=2)return;
  for(let k=0;k<10;k++){const a=Math.random()*6.283,r=18+Math.random()*14,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
    for(let y=Math.floor(P.y)+12;y>Math.floor(P.y)+2;y--){let ok=true;for(let a2=-1;a2<=1&&ok;a2++)for(let b2=-1;b2<=1&&ok;b2++)for(let c2=0;c2<3&&ok;c2++)if(get(x+a2,y+c2,z+b2))ok=false;if(ok){addMob("wailer",x+.5,y,z+.5);return;}}}}
function wailBrain(m,dt,dx,dz,dist){const p=m.g.position,t=performance.now()/1000,U=m.g.userData;m.seed2=m.seed2||Math.random()*9;if(U.rods)U.rods.children.forEach((c,i)=>c.rotation.x=Math.sin(t*2+i)*.35);
  if(ME.dead||K_off()||dist>40){m.wy=Math.sin(t*.5+m.seed2)*.5;return [Math.sin(t*.2)*.6,Math.cos(t*.25)*.6];}
  m.wy=(P.y+6+Math.sin(t*.7)*1.5-p.y)*.8;m.yaw=Math.atan2(-dx,-dz);const l=dist||1,s=dist<10?-1.6:dist>20?1.6:0,side=Math.sin(t*.4+m.seed2)*1.2;
  if(m.cool<=0&&dist<30){const from=new THREE.Vector3(p.x,p.y+1.2,p.z),me=new THREE.Vector3(P.x,P.y+1,P.z);if(canSee(from,me)){m.cool=4+Math.random()*2;wailFire(from,me,m);}}
  return [dx/l*s-dz/l*side,dz/l*s+dx/l*side];}
const wailG=new THREE.BoxGeometry(.6,.6,.6),wailM=new THREE.MeshBasicMaterial({color:0xff6a20});
function wailFire(from,to,by){tone(420,140,.9,"sawtooth",.06);tone(600,180,.9,"sine",.05);const mesh=new THREE.Mesh(wailG,wailM);mesh.position.copy(from);scene.add(mesh);WAILF.push({m:mesh,v:to.clone().sub(from).normalize().multiplyScalar(9),t:7,by,back:false});}
function wailEnd(f,i,hard){const p=f.m.position;scene.remove(f.m);WAILF.splice(i,1);burstColor(p.x,p.y,p.z,0xff8020,14);if(hard)boom(p.x,p.y,p.z,1.3);else pop(300,.3,.3);}
function wailStep(dt){for(let i=WAILF.length-1;i>=0;i--){const f=WAILF[i],p=f.m.position;f.t-=dt;p.addScaledVector(f.v,dt);f.m.rotation.x+=dt*4;f.m.rotation.y+=dt*3;if(Math.random()<dt*30)burstColor(p.x,p.y,p.z,0xff6010,1);
    if(f.t<=0){wailEnd(f,i,false);continue;}if(solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))){wailEnd(f,i,true);continue;}
    if(!f.back&&Math.abs(p.x-P.x)<.7&&Math.abs(p.z-P.z)<.7&&p.y>P.y-.3&&p.y<P.y+PH+.2){wailEnd(f,i,true);continue;}
    if(f.back){const hit=MOBS.find(o=>!o.tamed&&Math.abs(p.x-o.g.position.x)<o.K.hw+.4&&Math.abs(p.z-o.g.position.z)<o.K.hw+.4&&p.y>o.g.position.y-.3&&p.y<o.g.position.y+o.K.h+.3);
      if(hit){const w=hit.kind==="wailer";wailEnd(f,i,false);hitMob(hit,w?100:12,f.v.x,f.v.z);if(w){toast("💥 Right back at it! You beat the Wailer with its own fireball.",2600);addXp(20,P.x,P.y+1,P.z);}continue;}}}}
function deflectFire(){const o=new THREE.Vector3(P.x,P.y+EYE,P.z),d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));
  for(const f of WAILF){if(f.back)continue;const v=f.m.position.clone().sub(o),l=v.length();if(l>4.5||v.dot(d)/l<.85)continue;f.back=true;f.t=6;f.v=d.clone().multiplyScalar(18);swing=1;pop(1500,.2,.3);tone(300,900,.2,"square",.05);return true;}return false;}
function v22Tick(dt){if(!dt)return;v23Tick(dt);wailStep(dt);if(ME.hornT>0)ME.hornT-=dt;v22T-=dt;if(v22T>0)return;v22T=2;if(DIM===1)wailerSpawn();}
let v22T=2;
// ---- 2026-12-03 v23 (Barbara: "add your ideas now") — our own ideas, not from other games:
// the grappling hook (right click: it shoots up to 32 blocks and pulls you there), bounce pads (land on one and fly; hold Shift to stop),
// task boards (three new jobs every day; finish all three for a bonus), and Moss gnomes hidden around the world (find them for emeralds; every 5th gives diamonds) ----
// grappling hook
let grapL=null;
function grapLine(){if(!grapL){const g=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(new Float32Array(6),3));grapL=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xd8d0c0}));grapL.frustumCulled=false;scene.add(grapL);}return grapL;}
function shootHook(){if(ME.grap){endHook();return;}const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),o=new THREE.Vector3(P.x,P.y+EYE,P.z);
  for(let t=.5;t<32;t+=.2){const q=o.clone().addScaledVector(d,t),b=get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z));if(b&&solid(b)){const e=o.clone().addScaledVector(d,t-.25);ME.grap={x:e.x,y:e.y,z:e.z,t:2.5,b:[Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)]};wearHeld();swing=1;pop(2500,.15,.25);tone(900,300,.15,"square",.04);if(P.ride)dismount();return;}}
  swing=1;toast("Too far — the hook reaches 32 blocks.",1200);pop(800,.1,.1);}
function endHook(){if(!ME.grap)return;ME.grap=null;if(grapL)grapL.visible=false;P.vy=Math.max(P.vy,5);ME.peak=null;}
function grapPull(dt){const G=ME.grap;if(!G)return;G.t-=dt;const dx=G.x-P.x,dy=G.y-(P.y+1),dz=G.z-P.z,l=Math.hypot(dx,dy,dz);
  if(keys.ShiftLeft||keys.ShiftRight||ME.dead||P.fly||(G.t<=0&&!G.hang)){endHook();return;}
  if(G.hang||l<1.4){if(!G.hang){G.hang=true;toast("Hanging on! Space to climb up, Shift to let go.",1800);}P.vx=P.vz=0;P.vy=0;ME.peak=null;if(keys.Space){ME.grap=null;if(grapL)grapL.visible=false;const [bx,by,bz]=G.b;for(let y=by+1;y<=by+3;y++)if(!solid(get(bx,y,bz))&&!solid(get(bx,y+1,bz))){if(solid(get(bx,y-1,bz))){P.x=bx+.5;P.z=bz+.5;P.y=y+.01;P.vx=P.vz=0;P.vy=3;ME.peak=null;pop(700,.15,.2);return;}break;}P.vy=12;P.vx=dx/(l||1)*4;P.vz=dz/(l||1)*4;}return;}
  const s=Math.min(20,4+l*3);P.vx=dx/l*s;P.vy=dy/l*s+.5;P.vz=dz/l*s;ME.peak=null;}
function hookDraw(){if(!ME.grap){if(grapL)grapL.visible=false;return;}const L=grapLine(),a=L.geometry.attributes.position.array,G=ME.grap;a[0]=P.x-Math.cos(P.yaw)*.35;a[1]=P.y+1.2;a[2]=P.z+Math.sin(P.yaw)*.35;a[3]=G.x;a[4]=G.y;a[5]=G.z;L.geometry.attributes.position.needsUpdate=true;L.visible=true;}
// bounce pads (standing on one also launches you)
function padTick(){if(P.fly||P.ride||!P.ground||keys.ShiftLeft||keys.ShiftRight)return;if(get(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z))===ID.BOUNCEPAD){P.vy=17;P.ground=false;ME.peak=null;pop(500,.2,.3);tone(300,700,.25,"square",.05);}}
// task boards
const TASKS=[["WHEAT",16,3],["COBBLESTONE",32,2],["COAL",8,2],["IRONINGOT",5,4],["RAWFISH",6,3],["LOG",16,2],["BONE",8,2],["STRING",6,2],["APPLE",4,3],["PUMPKIN",3,3],["MELONSLICE",10,2],["COPPERINGOT",6,3],["GUNPOWDER",4,4],["FEATHER",6,2],["LEATHER",4,3],["SUGARCANE",10,2],["REDSTONEDUST",8,3],["DIAMOND",1,8],["EGG",6,2],["BREAD",4,3],["GLASS",12,3],["TORCH",16,2]];
const today=()=>Math.floor(Date.now()/86400000);
function boardOf(k){let M=META[k];if(!M||M.day!==today())M=META[k]={day:today(),done:[false,false,false]};const h=[...k].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,M.day*7919)>>>0,pick=[];for(let i=0;pick.length<3&&i<40;i++){const j=(h+i*2654435761>>>0)%TASKS.length;if(!pick.includes(j))pick.push(j);}return {M,list:pick.map(j=>TASKS[j])};}
function boardHtml(){const {M,list}=boardOf(WIN.key);const all=M.done.every(Boolean);return `<div class="lbl">Task board — new jobs every day${all?" · all done! 🎉":""}</div><div class="trade">${list.map(([it,n,em],i)=>{const done=M.done[i],ok=!done&&(MODE==="creative"||count(ID[it])>=n);
    return `<div class="trow ${ok?"":"no"}" data-bd="${i}"><span><img src="${iconOf(ID[it])}"><b>${n}</b></span><span class="tarr">➜</span><span><img src="${iconOf(ID.EMERALD)}"><b>${em}</b></span><em>${done?"✅ Done":BL[ID[it]].n+" — "+Math.min(count(ID[it]),n)+"/"+n}</em></div>`;}).join("")}</div><div class="lbl">Finish all three for a bonus: experience and fireworks.</div>`;}
function doBoard(i){const {M,list}=boardOf(WIN.key);if(M.done[i])return;const [it,n,em]=list[i];if(MODE!=="creative"&&!takeItems(ID[it],n)){toast(`You need ${n} ${BL[ID[it]].n.toLowerCase()}.`,1600);return;}
  M.done[i]=true;give(ID.EMERALD,em);addXp(8,P.x,P.y+1,P.z);tone(700,1000,.2,"triangle",.06);
  if(M.done.every(Boolean)){give(ID.FIREWORKROCKET,3);addXp(30,P.x,P.y+1,P.z);toast("📋 All three jobs done today! Here's a bonus — come back tomorrow for new ones.",3200);}else toast(`Job done! +${em} emeralds.`,1500);saveSoon();}
// Moss gnomes: one hides somewhere in most 96-block squares of grassland, forest and hills
function gnomeIn(rx,rz){const k="g"+rx+","+rz;if(VCACHE.has(k))return VCACHE.get(k);let g=null;
  if(h2(rx*13+5,rz*29-7)<.55){const x=rx*96+8+Math.floor(h2(rx+3,rz*2)*80),z=rz*96+8+Math.floor(h2(rx*2,rz+3)*80),bio=biome(x,z),h=heightAt(x,z);if(h>SEA+1&&!["desert","snow","ocean"].includes(bio))g={x,y:h+1,z};}VCACHE.set(k,g);return g;}
function gnomeGen(X0,Z0,put){for(let rx=Math.floor(X0/96);rx<=Math.floor((X0+CS)/96);rx++)for(let rz=Math.floor(Z0/96);rz<=Math.floor((Z0+CS)/96);rz++){const g=gnomeIn(rx,rz);if(g)put(g.x,g.y,g.z,ID.MOSSGNOME,"soft");}}
function gnomeBoxes(x,y,z,col){if(col)return [[.3,0,.3,.7,.9,.7]];const T=n=>TL["gnome_"+n];return [[.25,0,.25,.75,.08,.75,T("moss")],[.32,.08,.32,.68,.48,.68,T("coat")],[.34,.48,.34,.66,.72,.66,T("face")],[.34,.34,.28,.66,.58,.34,T("beard")],[.3,.72,.3,.7,.82,.7,T("hat")],[.37,.82,.37,.63,.94,.63,T("hat")],[.44,.94,.44,.56,1.04,.56,T("hat")]];}
function gnomeFound(x,y,z){if(DIM)return;const g=gnomeIn(Math.floor(x/96),Math.floor(z/96));if(!g||g.x!==x||g.z!==z)return;const G=META.gnomes||(META.gnomes={seen:[]}),key=x+","+z;if(G.seen.includes(key))return;G.seen.push(key);const n=G.seen.length;
  give(ID.EMERALD,2);addXp(10,P.x,P.y+1,P.z);if(n%5===0){give(ID.DIAMOND,2);toast(`🍄 Gnome number ${n}! Every fifth gnome brings 2 diamonds. 💎`,3200);}else toast(`🍄 You found a hidden Moss gnome! (${n} found — +2 emeralds; every 5th gives diamonds)`,3000);tone(800,1200,.25,"triangle",.06);setTimeout(()=>tone(1000,1500,.25,"triangle",.05),160);saveSoon();}
function v23Use(t,k){if(v24Use(t,k))return true;if(t.b===ID.TASKBOARD){openWin("board",k);renderWin();pop(400,.1,.2);return true;}
  if(t.b===ID.MOSSGNOME){set(t.x,t.y,t.z,0);give(ID.MOSSGNOME,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.MOSSGNOME,n:1});gnomeFound(t.x,t.y,t.z);swing=1;pop(900,.1,.2);return true;}return false;}
function v23Break(t,k){if(t.b===ID.MOSSGNOME)gnomeFound(t.x,t.y,t.z);if(t.b===ID.TASKBOARD)delete META[k];}
function v23Held(){if(v24Held())return true;if(heldId()===ID.GRAPPLINGHOOK){shootHook();return true;}return false;}
function v23Tick(dt){v24Tick(dt);padTick();hookDraw();}
// ---- 2026-12-03 v24 (Barbara: "keep adding your own ideas and ones from the game you are copying"): our own hot-air balloon and magic beanstalks;
// the wandering peddler (visits by day with rare goods), thornberry bushes (prickly, tasty), toadcows (red mushroom cows of the swamps) ----
// hot-air balloon: right-click the ground to set it down, right-click it to climb in. W A S D drift, Space rises, C sinks, Shift gets out.
function balloonMesh(){const g=new THREE.Group(),bx=(w,h,d,c,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c}));b.position.set(x,y,z);g.add(b);return b;};
  bx(1.2,.08,1.2,0x7a5a32,0,.04,0);for(const [x,z,w,d] of [[0,-.58,1.2,.06],[0,.58,1.2,.06],[-.58,0,.06,1.2],[.58,0,.06,1.2]])bx(w,.6,d,0xa07a46,x,.34,z);
  for(const [x,z] of [[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]])bx(.03,2.7,.03,0x8a7a60,x,1.95,z);
  const cols=[0xd8382c,0xf0c030,0x3a78c8,0xf0f0e8];for(let i=0;i<6;i++){const a=i/6*Math.PI;const s=bx(.9,2.6,2.9,cols[i%4],0,4.8,0);s.rotation.y=a;}
  bx(2.2,.5,2.2,0xd8382c,0,6.2,0);bx(1.2,.5,1.2,0xd8382c,0,3.4,0);bx(.3,.3,.3,0x333333,0,3.05,0);const fl=bx(.18,.35,.18,0xffa020,0,2.8,0);g.userData.flame=fl;scene.add(g);return g;}
function placeBalloon(){const f=aim(false);if(!f){toast("Point at the ground to set the balloon down.",1400);return;}const x=f.x+.5+f.n[0],z=f.z+.5+f.n[2],y=f.y+f.n[1];
  if(aabbHit(x-.55,y+.1,z-.55,x+.55,y+6.4,z+.55)){toast("Not enough room here for a balloon.",1400);return;}const b=addBoat(x,y,z,P.yaw,true);takeHeld(1);pop(500,.15,.3);swing=1;saveSoon();return b;}
function balloonStep(b,dt){const p=b.g.position,ridden=P.ride&&P.ride.b===b;let hx=0,hz=0,vy;
  if(ridden){const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0);const sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);hx=(-sx*fw+cz*st)*4.5;hz=(-cz*fw-sx*st)*4.5;vy=keys.Space?3.2:keys.KeyC?-3.2:0;}
  else vy=-1.6;b.vx=(b.vx||0)+(hx-(b.vx||0))*Math.min(1,dt*1.2);b.vz=(b.vz||0)+(hz-(b.vz||0))*Math.min(1,dt*1.2);b.vy+=(vy-b.vy)*Math.min(1,dt*2);
  if(p.y+b.vy*dt>CH-7&&b.vy>0)b.vy=0;const hit=(x,y,z)=>aabbHit(x-.6,y+.05,z-.6,x+.6,y+.7,z+.6)||aabbHit(x-1.2,y+3.1,z-1.2,x+1.2,y+6.4,z+1.2);
  const ny=p.y+b.vy*dt;if(!hit(p.x,ny,p.z))p.y=ny;else b.vy=0;const nx=p.x+b.vx*dt,nz=p.z+b.vz*dt;if(!hit(nx,p.y,p.z))p.x=nx;else b.vx=0;if(!hit(p.x,p.y,nz))p.z=nz;else b.vz=0;
  if(ridden){let dd=P.yaw-b.yaw;dd=Math.atan2(Math.sin(dd),Math.cos(dd));b.yaw+=dd*Math.min(1,dt*1.5);}b.g.rotation.y=b.yaw;b.v=0;
  const fl=b.g.userData.flame;if(fl){const on=ridden&&b.vy>.5;fl.visible=on||ridden;fl.scale.y=on?1.6+Math.sin(performance.now()/60)*.4:.6;}if(ridden&&b.vy>.5&&Math.random()<dt*4)pop(180,.25,.05);
  if(p.y<-10)removeBoat(b);}
// magic beans: plant one on grass or dirt; in about a minute (or with bone meal) a giant beanstalk shoots up to a cloud with treasure on top. Climb it with W or Space.
const BEANQ=[];
function growStalk(x,y,z){const top=Math.min(CH-6,y+44);if(top-y<12){toast("Not enough sky here for a beanstalk to grow.",1800);return false;}const ops=[];let yy=y,dir=0;
  for(;yy<=top;yy++){const b=get(x,yy,z);if(yy>y&&b&&!BL[b].plant&&!BL[b].leaf)break;ops.push([x,yy,z,ID.BEANSTALK]);if(yy>y+3&&(yy-y)%5===0){const [dx,dz]=FENCEDIR[dir%4];dir++;for(const [a,c] of [[dx,dz],[dx*2,dz*2],[dx+dz,dz+dx],[dx*2+dz,dz*2+dx]])ops.push([x+a,yy,z+c,ID.BEANLEAF,"soft"]);}}
  const ty=yy-1;if(ty-y<12){toast("Something is in the way above — the beanstalk needs open sky.",1800);return false;}
  for(let a=-5;a<=5;a++)for(let c=-5;c<=5;c++){const d=Math.hypot(a,c)+h2(x+a,z+c)*1.2;if(d<5.6&&(a||c))ops.push([x+a,ty,z+c,ID.CLOUD,"soft"]);if(d<3.6&&(a||c)&&h2(x+a*3,z-c*5)<.5)ops.push([x+a,ty+1,z+c,ID.CLOUD,"soft"]);}
  ops.push([x+3,ty+1,z,ID.CHEST,"chest"]);BEANQ.push({ops,i:0});tone(200,800,2.5,"sine",.06);toast("🌱 The magic bean is growing into a giant beanstalk! Climb it with W or Space.",3000);return true;}
function beanTick(dt){for(let q=BEANQ.length-1;q>=0;q--){const B=BEANQ[q];for(let n=0;n<Math.ceil(dt*90)&&B.i<B.ops.length;n++,B.i++){const [x,y,z,id,mode]=B.ops[B.i];const cur=get(x,y,z);
      if(mode&&cur&&!BL[cur].plant)continue;if(Math.floor(P.x)===x&&Math.floor(P.z)===z&&id!==ID.BEANSTALK&&y>=Math.floor(P.y)&&y<P.y+1.8)continue;set(x,y,z,id);if(id===ID.BEANSTALK&&Math.random()<.3)burstColor(x+.5,y+.5,z+.5,0x60c040,3);
      if(mode==="chest"){const L=new Array(27).fill(null),R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));[[ID.GOLDINGOT,R(3,7)],[ID.DIAMOND,R(1,3)],[ID.EMERALD,R(4,9)],[ID.MAGICBEAN,1],[ID.CLOUD,R(8,16)],...[Math.random()<.4?[ID.GLIDER,1]:[ID.FIREWORKROCKET,4]]].forEach((s,i)=>{if(s[0])L[i*4]={id:s[0],n:s[1]};});CHESTS[pk(x,y,z)]=L;}}
    if(B.i>=B.ops.length){BEANQ.splice(q,1);tone(600,1200,.5,"triangle",.06);saveSoon();}}}
// thornberry bushes grow in snowy and forest lands: walking through them pricks you; ripe ones give berries (they ripen again in a couple of minutes)
function thornGen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){if(h2(x*3+11,z*5-2)>.005)continue;const bio=biome(x,z);if(bio!=="snow"&&bio!=="forest")continue;const h=heightAt(x,z);if(h<=SEA)continue;put(x,h+1,z,ID.THORNBERRYBUSHRIPE,"soft");}}
function ripenLater(x,y,z){META[pk(x,y,z)]={tb:Date.now()+90000+Math.random()*60000,p:[x,y,z]};}
// the wandering peddler: by day, now and then, a traveller comes by for 5 minutes with things that are hard to find
const PEDGOODS=[["EMERALD",3,"MAGICBEAN",1],["EMERALD",2,"TORCHBLOOMSEED",1],["EMERALD",2,"JARPOD",1],["EMERALD",1,"GLOWBERRIES",4],["EMERALD",4,"SPONGE",1],["EMERALD",3,"NAMETAG",1],["EMERALD",2,"LEAD",2],["EMERALD",5,"TREASUREMAP",1],
  ["EMERALD",2,"BOUNCEPAD",2],["EMERALD",3,"SEASHARD",4],["EMERALD",1,"THORNBERRIES",6],["EMERALD",2,"BOGLAMP",2],["EMERALD",6,"SNUFFLEREGG",1],["EMERALD",4,"MUSICDISC",1],["EMERALD",2,"AMETHYSTSHARD",4],["MOSSGNOME",1,"EMERALD",5],["EMERALD",8,"HOTAIRBALLOON",1],["EMERALD",4,"MYSTERYBOX",1],["EMERALD",3,"GNOMEFINDER",1]];
function pedSpawn(){if(DIM||isNight()||MOBS.some(m=>m.kind==="peddler")||Math.random()>.12)return;for(let k=0;k<12;k++){const a=Math.random()*6.283,r=14+Math.random()*10,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);
    if(!t||BL[t.b].water||BL[t.b].leaf||solid(get(x,t.y+1,z))||solid(get(x,t.y+2,z)))continue;addPed(x+.5,t.y+1,z+.5);toast("🎒 A wandering peddler has come by! Right-click them to see their goods — they leave in 5 minutes.",3600);return;}}
function addPed(x,y,z){const m=addMob("peddler",x,y,z);m.life=300;const pick=[],n=PEDGOODS.length;let s=Math.floor(Math.random()*n);while(pick.length<5){const j=s%n;if(!pick.includes(j))pick.push(j);s+=1+Math.floor(Math.random()*4);}if(!pick.includes(0)&&Math.random()<.6)pick[4]=0;m.goods=pick.map(j=>PEDGOODS[j].slice());return m;}
function pedHtml(){const m=WIN.ped;if(!m||!MOBS.includes(m))return `<div class="lbl">The peddler has gone.</div>`;return `<div class="lbl">Wandering peddler — leaves in ${Math.ceil(m.life/60)} min</div><div class="trade">${m.goods.map(([a,an,b,bn],i)=>{const ok=MODE==="creative"||count(ID[a])>=an;
    return `<div class="trow ${ok?"":"no"}" data-pt="${i}"><span><img src="${iconOf(ID[a])}"><b>${an}</b></span><span class="tarr">➜</span><span><img src="${iconOf(ID[b])}"><b>${bn>1?bn:""}</b></span><em>${BL[ID[b]].n}</em></div>`;}).join("")}</div>`;}
function doPed(i){const m=WIN&&WIN.ped;if(!m||!MOBS.includes(m))return;const [a,an,b,bn]=m.goods[i];if(!takeItems(ID[a],an)){toast(`You need ${an} ${BL[ID[a]].n.toLowerCase()}.`,1600);return;}give(ID[b],bn);if(MODE==="creative")addTo(SL,ALLI,{id:ID[b],n:bn});tone(600,900,.15,"triangle",.05);addXp(3,P.x,P.y+1,P.z);saveSoon();}
function v24Creature(m,id){if(m.kind==="peddler"){openWin("ptrade");WIN.ped=m;renderWin();m.K.say();return true;}
  if(m.kind==="toadcow"){if(id===ID.BOWL){takeHeld(1);give(ID.MUSHROOMSTEW,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.MUSHROOMSTEW,n:1});tone(400,300,.25,"sine",.05);toast("You filled the bowl with mushroom stew from the toadcow. 🍄",1800);return true;}
    if(id===ID.SHEARS){const p=m.g.position.clone(),y=m.yaw;removeMob(m);const c=addMob("cow",p.x,p.y,p.z);c.yaw=y;give(ID.REDMUSHROOM,5);wearHeld();burstColor(p.x,p.y+1,p.z,0xc02020,14);pop(1800,.1,.25);toast("You sheared the mushrooms off — it's a plain cow now.",1800);return true;}}
  return false;}
function v24Place(id,x,y,z){if(id===ID.THORNBERRYBUSH)ripenLater(x,y,z);}
function v24Use(t,k){if(v25Use(t,k))return true;const b=t.b,id=heldId(),onTop=t.n[1]===1&&[ID.GRASS,ID.DIRT,ID.FARMLAND,ID.MOSS,ID.MUD,ID.SNOW].includes(b)&&!get(t.x,t.y+1,t.z);
  if(id===ID.MAGICBEAN&&onTop&&b!==ID.SNOW){set(t.x,t.y+1,t.z,ID.BEANSPROUT);META[pk(t.x,t.y+1,t.z)]={bean:Date.now()+60000,p:[t.x,t.y+1,t.z]};takeHeld(1);swing=1;pop(1500,.05,.2);toast("You planted the magic bean. Wait about a minute (or use bone meal) — and stand back!",2600);return true;}
  if(b===ID.BEANSPROUT&&id===ID.BONEMEAL){takeHeld(1);delete META[k];set(t.x,t.y,t.z,0);if(!growStalk(t.x,t.y,t.z))set(t.x,t.y,t.z,ID.BEANSPROUT);swing=1;return true;}
  if(id===ID.THORNBERRIES&&onTop){set(t.x,t.y+1,t.z,ID.THORNBERRYBUSH);ripenLater(t.x,t.y+1,t.z);takeHeld(1);swing=1;pop(1400,.05,.2);return true;}
  if(b===ID.THORNBERRYBUSHRIPE){set(t.x,t.y,t.z,ID.THORNBERRYBUSH);ripenLater(t.x,t.y,t.z);give(ID.THORNBERRIES,2+Math.floor(Math.random()*2));if(MODE==="creative")addTo(SL,ALLI,{id:ID.THORNBERRIES,n:2});pop(1400,.1,.2);swing=1;return true;}
  if(b===ID.THORNBERRYBUSH&&id===ID.BONEMEAL){set(t.x,t.y,t.z,ID.THORNBERRYBUSHRIPE);delete META[k];takeHeld(1);burstColor(t.x+.5,t.y+.5,t.z+.5,0x80ff80,8);swing=1;return true;}
  return false;}
function v24Held(){if(v25Held())return true;const id=heldId();if(id===ID.HOTAIRBALLOON&&count(id)>0){placeBalloon();return true;}return false;}
let v24T=0,pedT=20,thornT=0;
function v24Tick(dt){v25Tick(dt);beanTick(dt);
  for(const m of MOBS)if(m.kind==="peddler"){m.life-=dt;if(m.life<=0){if(Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)<30)toast("The wandering peddler waved goodbye and went on their way. 👋",2400);burstColor(m.g.position.x,m.g.position.y+1,m.g.position.z,0xffffff,12);if(WIN&&WIN.ped===m)closeWin();removeMob(m);break;}}
  const feet=get(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z));if((feet===ID.THORNBERRYBUSH||feet===ID.THORNBERRYBUSHRIPE)&&!P.fly&&!P.ride){P.vx*=.8;P.vz*=.8;thornT-=dt;if(thornT<=0&&Math.hypot(P.vx,P.vz)>.6){thornT=1;hurtMe(1,undefined,undefined,"Thornberry bushes are prickly!");}}else thornT=0;
  pedT-=dt;if(pedT<=0){pedT=30;pedSpawn();}
  v24T-=dt;if(v24T>0)return;v24T=2;const now=Date.now(),pre=WPRE[DIM];
  for(const k in META){const M=META[k];if(!M||!M.p||(!M.tb&&!M.bean))continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;const b=get(x,y,z);
    if(M.tb){if(b!==ID.THORNBERRYBUSH){delete META[k];continue;}if(now>=M.tb){set(x,y,z,ID.THORNBERRYBUSHRIPE);delete META[k];}}
    else if(M.bean){if(b!==ID.BEANSPROUT){delete META[k];continue;}if(now>=M.bean){delete META[k];set(x,y,z,0);if(!growStalk(x,y,z)){set(x,y,z,ID.BEANSPROUT);META[k]={bean:now+60000,p:[x,y,z]};}}}}
  if(!DIM)for(const m of MOBS)if(m.kind==="cow"&&!m.tcChk){m.tcChk=1;const p=m.g.position;if(biome(Math.floor(p.x),Math.floor(p.z))==="swamp"&&Math.random()<.4&&!m.tamed&&!m.keep){const q=p.clone(),y=m.yaw;removeMob(m);const c=addMob("toadcow",q.x,q.y,q.z);c.yaw=y;c.tcChk=1;break;}}}
// ---- 2026-12-03 v25 (Barbara: "keep adding your own ideas…"): our own zip lines, mystery boxes, storm jars, the gnome finder and fallen stars;
// and, like the block game: Homestones (a compass that points to them) and trophy heads from beaten monsters ----
// zip lines: right-click a post holding string, then another post up to 40 blocks away. Right-click a linked post to ride; Shift lets go.
const ZIPL={};
function zipLink(k){const M=META[k];return M&&M.zl;}
function zipDraw(){const pre=WPRE[DIM];for(const k in ZIPL){const p2=/^[ns]/.test(k)?k[0]:"";if(!zipLink(k)||p2!==pre){scene.remove(ZIPL[k]);delete ZIPL[k];}}
  for(const k in META){const M=META[k];if(!M||!M.zl||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p,[a,b,c]=M.zl,k2=pk(a,b,c);if(k>k2&&META[k2]&&META[k2].zl)continue;
    if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;if(get(x,y,z)!==ID.ZIPLINEPOST){delete META[k];if(META[k2])delete META[k2].zl;continue;}
    if(!ZIPL[k]){const g=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute([x+.5,y+1,z+.5,a+.5,b+1,c+.5],3));ZIPL[k]=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x3a3028}));ZIPL[k].frustumCulled=false;scene.add(ZIPL[k]);}}}
function zipStart(x,y,z){const [a,b,c]=META[pk(x,y,z)].zl;if(get(a,b,c)!==ID.ZIPLINEPOST){toast("The other post is gone.",1400);delete META[pk(x,y,z)].zl;return;}
  if(P.ride)dismount();ME.zip={a:[x+.5,y+1,z+.5],b:[a+.5,b+1,c+.5],s:0,v:4};pop(2200,.3,.2);toast("Wheee! Shift lets go.",1200);}
function zipStep(dt){const Z=ME.zip,[ax,ay,az]=Z.a,[bx,by,bz]=Z.b,L=Math.hypot(bx-ax,by-ay,bz-az)||1,slope=(ay-by)/L;Z.v+=(Math.max(4,Math.min(16,7+slope*16))-Z.v)*Math.min(1,dt*2);Z.s+=Z.v*dt/L;
  const s=Math.min(1,Z.s),nx=ax+(bx-ax)*s,ny=ay+(by-ay)*s-2.05,nz=az+(bz-az)*s;if(Z.s>.05&&boxHit(nx,ny,nz)){for(let k=1;k<=12;k++)if(!boxHit(nx,ny+k*.2,nz)){P.x=nx;P.y=ny+k*.2;P.z=nz;break;}ME.zip=null;P.vx=P.vy=P.vz=0;ME.peak=null;return;}P.x=nx;P.y=ny;P.z=nz;P.vx=P.vz=0;P.vy=0;ME.peak=null;P.ground=false;if(Math.random()<dt*6)pop(1800+Z.v*60,.08,.04);
  if(Z.s>=1-.7/L||keys.ShiftLeft||keys.ShiftRight||ME.dead){ME.zip=null;P.vx=(bx-ax)/L*Z.v*.4;P.vz=(bz-az)/L*Z.v*.4;}}
// mystery box: open it (right click) for a surprise
function openMystery(x,y,z){set(x,y,z,0);const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),cx=x+.5,cy=y+.5,cz=z+.5,sv=survival();burstColor(cx,cy,cz,0xffd040,24);tone(500,1000,.3,"triangle",.07);
  const S=[()=>{give(ID.DIAMOND,R(2,4));give(ID.GOLDINGOT,R(3,6));return "💎 Treasure! Diamonds and gold.";},
    ()=>{const m=addMob(Math.random()<.5?"cat":"wolf",cx,y,cz);m.tamed=true;return "🐾 A friendly pet jumped out — it's yours!";},
    ()=>{give(ID.CAKE,1);give(ID.PUMPKINPIE,3);return "🎂 A party! Cake and pumpkin pies.";},
    ()=>{for(let i=0;i<6;i++)setTimeout(()=>launchFirework(cx+(Math.random()-.5)*6,cy+.5,cz+(Math.random()-.5)*6),i*250);return "🎆 A firework show!";},
    ()=>{for(let i=0;i<3;i++)addMob("gloop1",cx+(i-1)*1.5,y,cz+1.5);return "😜 Surprise! Little Gloops! (It was a prank box.)";},
    ()=>{give(ID.DIAMONDPICKAXE,1);return "⛏️ A diamond pickaxe!";},
    ()=>{give(ID.MAGICBEAN,1);give(ID.BONEMEAL,3);return "🌱 A magic bean and some bone meal.";},
    ()=>{ME.fx=ME.fx||{};ME.fx.levit=3;fxHud();return "🎈 Whee! You float up for a moment.";},
    ()=>{give(ID.EMERALD,R(8,14));return "💚 A shower of emeralds!";},
    ()=>{give(ID.STARDUST,R(3,6));give(ID.STARLANTERN,2);return "🌟 Star dust and star lanterns!";}];
  const msg=S[Math.floor(Math.random()*S.length)]();toast("🎁 "+msg,3000);saveSoon();}
// storm jar: right click to bring the rain (or a storm, holding Shift) — or, if it's raining, to clear the sky
function useJar(){if(DIM){toast("There's no weather to catch down here.",1600);return;}if((ME.jarT||0)>0){toast("The jar is still swirling…",1000);return;}ME.jarT=5;wearHeld();swing=1;
  if(RAIN.on){RAIN.on=false;RAIN.storm=false;RAIN.t=600;toast("☀️ You opened the jar and it swallowed the clouds!",2200);tone(800,300,.6,"sine",.06);}
  else{RAIN.on=true;RAIN.storm=!!(keys.ShiftLeft||keys.ShiftRight);RAIN.t=180;toast(RAIN.storm?"⛈ You let a thunderstorm out of the jar!":"🌧 You let the rain out of the jar.",2200);tone(200,500,.6,"sine",.06);}}
// pointing helpers for the gnome finder and the Homestone compass (shown above the hotbar while you hold them)
function arrowText(x,z,what,icon){const dx=x+.5-P.x,dz=z+.5-P.z,d=Math.hypot(dx,dz);let rel=Math.atan2(-dx,-dz)-P.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));const k=((Math.round(-rel/(Math.PI/4))%8)+8)%8;return d<3?`${icon} You're right at ${what}!`:`${icon} ${"↑↗→↘↓↙←↖"[k]} ${Math.round(d)} blocks to ${what}`;}
function nearGnome(){const seen=(META.gnomes&&META.gnomes.seen)||[],rx=Math.floor(P.x/96),rz=Math.floor(P.z/96);let best=null,bd=1e9;for(let a=rx-3;a<=rx+3;a++)for(let b=rz-3;b<=rz+3;b++){const g=gnomeIn(a,b);if(!g||seen.includes(g.x+","+g.z))continue;const d=Math.hypot(g.x-P.x,g.z-P.z);if(d<bd){bd=d;best=g;}}return best;}
function v25HeldText(hid){if(hid===ID.VILLAGEFINDER)return villageText();if(hid===ID.TREASUREDETECTOR)return detText();if(hid===ID.GNOMEFINDER){if(DIM)return "🔔 No gnomes live here.";const g=nearGnome();return g?arrowText(g.x,g.z,"a hidden gnome","🔔"):"🔔 No gnomes nearby — you found them all around here!";}
  const s=SL[SEL],h=s&&s.hs;if(!h)return "🧭 Right-click a Homestone to link this compass.";if((h[3]||0)!==DIM)return "🧭 The needle spins — its Homestone is in another world.";
  if(CHUNKS.has(ck(Math.floor(h[0]/CS),Math.floor(h[2]/CS)))&&get(h[0],h[1],h[2])!==ID.HOMESTONE)return "🧭 Its Homestone is gone — the needle wanders.";return arrowText(h[0],h[2],"your Homestone","🧭");}
function ringFinder(){const g=!DIM&&nearGnome();swing=1;if(!g){tone(500,500,.3,"sine",.04);return;}const d=Math.hypot(g.x-P.x,g.z-P.z),n=d<20?4:d<60?3:d<120?2:1;for(let i=0;i<n;i++)setTimeout(()=>tone(1200,1300,.12,"triangle",.05),i*140);}
// fallen stars: on clear nights a star sometimes falls nearby. Dig it up for star dust before the sun rises — it fades in daylight.
const STREAKS=[];
function starFall(){if(DIM||!isNight()||RAIN.on||Math.random()>.12)return;for(let k=0;k<10;k++){const a=Math.random()*6.283,r=24+Math.random()*36,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);
    if(!t||BL[t.b].water||BL[t.b].leaf||get(x,t.y+1,z))continue;const to=new THREE.Vector3(x+.5,t.y+1.3,z+.5),from=to.clone().add(new THREE.Vector3(-30+Math.random()*10,60,-20+Math.random()*10));
    const g=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute([from.x,from.y,from.z,from.x,from.y,from.z],3)),L=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xfff2a0}));L.frustumCulled=false;scene.add(L);
    STREAKS.push({L,from,to,t:0,x,y:t.y+1,z});tone(1600,300,1.2,"sine",.04);return true;}return false;}
function streakTick(dt){for(let i=STREAKS.length-1;i>=0;i--){const S=STREAKS[i];S.t+=dt/1.3;const a=S.L.geometry.attributes.position.array,h=Math.min(1,S.t),tl=Math.max(0,h-.35),p=S.from.clone().lerp(S.to,h),q=S.from.clone().lerp(S.to,tl);
    a[0]=q.x;a[1]=q.y;a[2]=q.z;a[3]=p.x;a[4]=p.y;a[5]=p.z;S.L.geometry.attributes.position.needsUpdate=true;if(S.t>=1){scene.remove(S.L);STREAKS.splice(i,1);if(!get(S.x,S.y,S.z)){set(S.x,S.y,S.z,ID.FALLENSTAR);META[pk(S.x,S.y,S.z)]={fs:1,p:[S.x,S.y,S.z]};}
      burstColor(S.x+.5,S.y+.5,S.z+.5,0xfff080,20);pop(260,.6,.4);const d=Math.hypot(S.x-P.x,S.z-P.z);toast(arrowText(S.x,S.z,"the fallen star","🌠")+" — dig it up for star dust before sunrise!",4000);}}}
function starBoxes(col){if(col)return [[.3,0,.3,.7,.45,.7]];const T=TL["fallen_star"];return [[.32,0,.32,.68,.36,.68,T,2],[.42,.36,.42,.58,.56,.58,T,2],[.12,.12,.44,.88,.24,.56,T,2],[.44,.12,.12,.56,.24,.88,T,2]];}
function trophyBoxes(x,y,z,col,B){if(col)return [[.25,0,.25,.75,.5,.75]];const f=(META[pk(x,y,z)]||{}).f||0,[dx,dz]=FENCEDIR[(f+2)%4],o=[[.25,0,.25,.75,.5,.75,B.t[0],1]],F=B.t[1];
  o.push(dz>0?[.25,0,.75,.75,.5,.77,F,1]:dz<0?[.25,0,.23,.75,.5,.25,F,1]:dx>0?[.75,0,.25,.77,.5,.75,F,1]:[.23,0,.25,.25,.5,.75,F,1]);return o;}
const isTrophy=b=>BL[b]&&BL[b].shape==="trophy";
function v25Place(id,x,y,z){v26Place(id,x,y,z);if(isTrophy(id)){META[pk(x,y,z)]={f:dirOfYaw()};dirtyB(x,z);}}
function v25Break(t,k){v26Break(t,k);const b=t.b;if(b===ID.ZIPLINEPOST){const M=META[k];if(M&&M.zl){const k2=pk(...M.zl);if(META[k2])delete META[k2].zl;}delete META[k];if(ZIPL[k]){scene.remove(ZIPL[k]);delete ZIPL[k];}zipDraw();}
  if(b===ID.MYSTERYBOX){setTimeout(()=>openMystery(t.x,t.y,t.z),0);}if(b===ID.FALLENSTAR||isTrophy(b))delete META[k];}
function v25Use(t,k){if(v26Use(t,k))return true;const b=t.b,id=heldId(),st=SL[SEL];
  if(b===ID.ZIPLINEPOST){if(id===ID.STRING){if(!ME.zipA||ME.zipA.k===k||get(...ME.zipA.p)!==ID.ZIPLINEPOST){ME.zipA={k,p:[t.x,t.y,t.z]};toast("Now right-click another zip line post (up to 40 blocks away) to stretch the line.",2600);return true;}
      const [a,c,e]=ME.zipA.p,d=Math.hypot(a-t.x,c-t.y,e-t.z);if(d>40){toast(`That's ${Math.round(d)} blocks — a zip line can reach 40.`,1800);return true;}
      META[k]={p:[t.x,t.y,t.z],zl:[a,c,e]};META[ME.zipA.k]={p:[a,c,e],zl:[t.x,t.y,t.z]};ME.zipA=null;takeHeld(1);zipDraw();pop(1500,.2,.2);toast("🪢 Zip line ready! Right-click a post to ride it.",2200);saveSoon();return true;}
    if(META[k]&&META[k].zl){zipStart(t.x,t.y,t.z);return true;}toast("Hold string and right-click two posts to make a zip line.",1800);return true;}
  if(b===ID.MYSTERYBOX){openMystery(t.x,t.y,t.z);swing=1;return true;}
  if(b===ID.HOMESTONE&&(id===ID.COMPASS||id===ID.HOMESTONECOMPASS)){const nc={id:ID.HOMESTONECOMPASS,n:1,hs:[t.x,t.y,t.z,DIM]};if(id===ID.COMPASS){takeHeld(1);if(!SL[SEL])SL[SEL]=nc;else addTo(SL,ALLI,nc);}else SL[SEL]=Object.assign({},st,{hs:nc.hs});hud();tone(600,900,.3,"triangle",.05);toast("🧭 Your compass now points to this Homestone.",2000);saveSoon();return true;}
  return false;}
function v25Held(){if(v26Held())return true;const id=heldId();if(id===ID.STORMJAR){useJar();return true;}if(id===ID.GNOMEFINDER){ringFinder();return true;}return false;}
let v25T=1,starT=20;
function v25Tick(dt){v26Tick(dt);streakTick(dt);if(ME.jarT>0)ME.jarT-=dt;starT-=dt;if(starT<=0){starT=20;starFall();}v25T-=dt;if(v25T>0)return;v25T=2;zipDraw();
  if(!isNight()){const pre=WPRE[DIM];for(const k in META){const M=META[k];if(!M||!M.fs||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;if(get(x,y,z)===ID.FALLENSTAR){set(x,y,z,0);burstColor(x+.5,y+.5,z+.5,0xfff080,8);}delete META[k];}}}
// ---- 2026-12-04 v26: our own ideas (rainbow boots, sleds, cabin kits, kites) and, like the block game, paintings, flower pots and a gentle Cloud wailer to raise and ride ----
// rainbow boots: walk straight out over a gap and a rainbow step appears under your feet. It fades after a few seconds. Hold C to drop down.
let rbY=null;const RBQ=[];
function rainbowTick(dt){
  for(let i=RBQ.length-1;i>=0;i--){const q=RBQ[i];q.t-=dt;if(q.t<=0){RBQ.splice(i,1);if(get(q.x,q.y,q.z)===ID.RAINBOWSTEP){set(q.x,q.y,q.z,0);burstColor(q.x+.5,q.y+.8,q.z+.5,0xffffff,3);}delete META[pk(q.x,q.y,q.z)];}}
  if(P.ground){rbY=P.y;if(keys.KeyC&&ARM[3]&&ARM[3].id===ID.RAINBOWBOOTS){const x=Math.floor(P.x),y=Math.floor(P.y-.1),z=Math.floor(P.z);if(get(x,y,z)===ID.RAINBOWSTEP){set(x,y,z,0);delete META[pk(x,y,z)];rbY=null;}}return;}
  const on=ARM[3]&&ARM[3].id===ID.RAINBOWBOOTS&&!P.fly&&!P.ride&&!ME.zip&&!ME.dead&&!P.inWater&&!P.ladder&&!P.glide&&!ME.grap;
  if(!on||keys.KeyC||rbY===null||P.vy>0||Math.abs(rbY-Math.round(rbY))>.02)return;
  if(P.y<rbY-.7){rbY=null;return;}if(P.y>rbY+.02)return;   // only catch you at the height you were walking at
  const x=Math.floor(P.x),y=Math.round(rbY)-1,z=Math.floor(P.z);if(get(x,y,z))return;
  set(x,y,z,ID.RAINBOWSTEP);META[pk(x,y,z)]={rb:Date.now()+6000,p:[x,y,z]};RBQ.push({x,y,z,t:6});P.y=rbY;P.vy=0;P.ground=true;ME.peak=null;tone(900+Math.random()*500,1400,.12,"sine",.025);}
// sleds: right-click to sit on one. Point where you want to go — slopes and snow make you go fast, W gives a push, Shift gets off.
let sledM=null;
function sledMesh(){const g=new THREE.Group(),b=(w,h,d,c,x,y,z)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c}));k.position.set(x,y,z);g.add(k);};
  b(.7,.08,1.3,0xc0302a,0,.2,0);b(.7,.22,.08,0xa02822,0,.33,.62);for(const s of [-.3,.3]){b(.06,.06,1.4,0xcccccc,s,.03,-.05);b(.06,.1,.2,0xcccccc,s,.09,-.76);for(const z of [-.35,.35])b(.06,.16,.06,0xcccccc,s,.11,z);}scene.add(g);return g;}
function startSled(){if(ME.sled){stopSled();return;}if(!P.ground||P.inWater||P.fly||P.ride){toast("Stand on the ground (snow is best) to sit on your sled.",1600);return;}
  ME.sled={s:0};if(!sledM)sledM=sledMesh();sledM.visible=true;swing=1;pop(900,.15,.2);toast("🛷 Point where you want to go · hills and snow make you fast · W pushes · Shift gets off",3200);}
function stopSled(){ME.sled=null;if(sledM)sledM.visible=false;}
const SLICK=new Set();
function sledVel(dt,fw){const S=ME.sled;if(!SLICK.size)[ID.SNOW,ID.SNOWBLOCK,ID.ICE,ID.PACKEDICE,ID.BLUEICE].forEach(i=>i&&SLICK.add(i));
  S.s=Math.min(S.s,Math.hypot(P.vx,P.vz)+.6);   // bumping into something slows you down
  const slick=SLICK.has(get(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z)));
  if(P.ground){S.s-=(slick?.45:3.2)*dt;if(fw>0&&S.s<(slick?7:4.5))S.s+=5*dt;if(fw<0)S.s-=7*dt;}else if(P.vy<0)S.s+=10*dt;   // going down a step speeds you up
  S.s=Math.max(0,Math.min(18,S.s));P.vx=-Math.sin(P.yaw)*S.s;P.vz=-Math.cos(P.yaw)*S.s;}
function sledTick(dt){if(!ME.sled)return;if(keys.ShiftLeft||keys.ShiftRight||P.inWater||P.fly||P.ride||ME.zip||ME.dead||P.ladder){stopSled();return;}
  sledM.position.set(P.x,P.y,P.z);sledM.rotation.y=P.yaw;if(ME.sled.s>9&&P.ground&&Math.random()<dt*12)burstColor(P.x,P.y+.1,P.z,0xffffff,1);if(!P.ground)ME.peak=ME.peak===null?null:Math.min(ME.peak,P.y+2);}
// cabin kit: right-click the ground and a little cabin pops up in front of you, with a bed, a chest, a crafting table and a furnace inside
function buildCabin(t){if(t.n[1]!==1){toast("Point at the top of the ground to build your cabin.",1600);return;}
  const f=dirOfYaw(),[fx,fz]=FENCEDIR[f],[rx,rz]=FENCEDIR[(f+1)%4],y0=t.y+1,W=(u,w)=>[t.x+rx*u+fx*w,t.z+rz*u+fz*w];
  if(y0+6>=CH-1||y0<3){toast("There's no room to build a cabin here.",1500);return;}
  for(let u=-3;u<=3;u++)for(let w=1;w<=7;w++)for(let y=y0-1;y<=y0+5;y++){const [x,z]=W(u,w),k=pk(x,y,z),b=get(x,y,z);
    if(CHESTS[k]||(b&&(BL[b].hard===Infinity||BL[b].portal))||META[k]&&!META[k].rb){toast("Something precious is in the way — try a clearer spot.",1800);return;}}
  const S=(u,w,y,id)=>{const [x,z]=W(u,w);set(x,y,z,id);};
  for(let u=-3;u<=3;u++)for(let w=1;w<=7;w++){const [x,z]=W(u,w);for(let y=y0-2;y>y0-7&&y>0;y--){const b=get(x,y,z);if(b&&!BL[b].water&&!BL[b].plant&&!BL[b].leaf)break;set(x,y,z,ID.COBBLESTONE);}
    const edge=Math.abs(u)===3||w===1||w===7,corner=Math.abs(u)===3&&(w===1||w===7);S(u,w,y0-1,ID.PLANKS);for(let y=y0;y<=y0+3;y++)S(u,w,y,corner?ID.LOG:edge?ID.PLANKS:0);
    S(u,w,y0+4,ID.PLANKS);S(u,w,y0+5,Math.abs(u)<=2&&w>=2&&w<=6?ID.PLANKS:0);}
  for(const [u,w] of [[-3,4],[3,4],[-2,1],[2,1]])for(const y of [y0+1,y0+2])S(u,w,y,ID.GLASS);
  const e=(f+2)%4;S(0,1,y0,DOORV[0][e][0]);S(0,1,y0+1,DOORV[1][e][0]);
  S(-2,6,y0,ID.BED);S(2,6,y0,ID.CRAFTINGTABLE);S(2,5,y0,ID.CHEST);S(2,4,y0,ID.FURNACE);S(-2,2,y0,ID.TORCH);S(2,2,y0,ID.TORCH);
  S(-2,4,y0,ID.FLOWERPOT);{const [x,z]=W(-2,4);META[pk(x,y0,z)]={pl:ID.REDFLOWER};}
  {const [x,z]=W(0,6);S(0,6,y0+2,ID.PAINTING);META[pk(x,y0+2,z)]={f:e,pic:Math.floor(Math.random()*8)};}
  for(let u=-3;u<=3;u++)for(let w=1;w<=7;w++){const [x,z]=W(u,w);dirtyB(x,z);}
  takeHeld(1);swing=1;const [cx,cz]=W(0,4);burstColor(cx+.5,y0+3,cz+.5,0xffe0a0,30);pop(400,.5,.35);tone(500,900,.3,"triangle",.06);toast("🏡 Your cabin is ready! There's a bed, a chest, a crafting table and a furnace inside.",3000);saveSoon();}
// kites: hold one outside and it flies up on its string. It slows your fall, and in rainy wind holding Space in the air lifts you up a little.
let kiteG=null,kiteL=null;
function kiteMesh(){const g=new THREE.Group(),b=(w,h,c,x,y,rz,z)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,.04),new THREE.MeshBasicMaterial({color:c}));k.position.set(x,y,z||0);k.rotation.z=rz||0;g.add(k);return k;};
  b(1.1,1.1,0xff4fa0,0,0,Math.PI/4);b(.55,.55,0x30c8e8,0,.39,Math.PI/4,.03);b(.55,.55,0x30c8e8,0,-.39,Math.PI/4,.03);
  const tail=[];for(let i=0;i<6;i++)tail.push(b(.24,.12,[0xffe040,0x40d060,0xff8030,0x8060ff,0xffffff,0xff4060][i],0,-1-i*.36));g.userData.tail=tail;scene.add(g);
  const lg=new THREE.BufferGeometry();lg.setAttribute("position",new THREE.BufferAttribute(new Float32Array(6),3));kiteL=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xf4f4f4}));kiteL.frustumCulled=false;scene.add(kiteL);return g;}
const kiteHeld=()=>playing&&heldId()===ID.KITE&&!DIM&&!ME.dead&&!bagOpen();
function kiteTick(dt){if(!kiteHeld()){if(kiteG)kiteG.visible=kiteL.visible=false;return;}if(!kiteG){kiteG=kiteMesh();kiteG.position.set(P.x,P.y+3,P.z);}kiteG.visible=kiteL.visible=true;if(P.ground)ME.kgY=P.y;
  const t=performance.now()/1000,w=RAIN.on?1.4:1,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),sw=Math.sin(t*.6)*2.5*w,want=new THREE.Vector3(P.x+fx*7*w+fz*sw*-1,P.y+8+3*w+Math.sin(t*.9)*1.2,P.z+fz*7*w+fx*sw);
  kiteG.position.lerp(want,Math.min(1,dt*2));kiteG.lookAt(P.x,P.y+1.5,P.z);kiteG.rotation.z+=Math.sin(t*1.7)*.25;kiteG.userData.tail.forEach((k,i)=>k.position.x=Math.sin(t*4+i*.8)*.1*i);
  const a=kiteL.geometry.attributes.position.array;a[0]=P.x+fx*.4-fz*.35;a[1]=P.y+1.1;a[2]=P.z+fz*.4+fx*.35;a[3]=kiteG.position.x;a[4]=kiteG.position.y-.6;a[5]=kiteG.position.z;kiteL.geometry.attributes.position.needsUpdate=true;}
function kiteFall(dt){if(!kiteHeld()||P.fly||P.inWater||P.ground||P.ride)return;if(RAIN.on&&keys.Space&&P.y<(ME.kgY===undefined?P.y:ME.kgY)+10)P.vy=Math.min(4,P.vy+16*dt);if(P.vy<-3)P.vy=-3;if(P.vy<=-2.9)ME.peak=null;}
// paintings: hang one on a wall (or lay it on the floor as a rug). Right-click it to change the picture — there are 8.
function paintBoxes(x,y,z,col){const M=META[pk(x,y,z)]||{f:2},d=DIR6[M.f===undefined?2:M.f],box=(lo,hi,th0,th1)=>{const b=[lo,lo,lo,hi,hi,hi];for(let a=0;a<3;a++)if(d[a]){b[a]=d[a]>0?th0:1-th1;b[a+3]=d[a]>0?th1:1-th0;}return b;};
  const o=[[...box(0,1,0,.0625),TL["paint"+(((M.pic|0)%8+8)%8)],1]];if(col)return [o[0].slice(0,6)];return o;}
// flower pots: right-click with a flower, sapling, mushroom or cactus to plant it. Right-click again to take it back.
function potBoxes(x,y,z,col){const S=TL["pot_side"],o=[[.3125,0,.3125,.6875,.3125,.6875,S]];if(col)return [[.3125,0,.3125,.6875,.375,.6875]];
  o.push([.3125,.3125,.3125,.6875,.375,.375,S],[.3125,.3125,.625,.6875,.375,.6875,S],[.3125,.3125,.375,.375,.375,.625,S],[.625,.3125,.375,.6875,.375,.625,S],[.375,.3125,.375,.625,.34,.625,TL["pot_soil"]]);
  const pl=(META[pk(x,y,z)]||{}).pl;if(pl&&BL[pl]&&BL[pl].t){const T_=BL[pl].t[1];o.push([.2,.34,.497,.8,.94,.503,T_,1],[.497,.34,.2,.503,.94,.8,T_,1]);}return o;}
const potOk=id=>id&&BL[id]&&BL[id].t&&(id===ID.CACTUS||BL[id].plant&&!BL[id].hide&&!BL[id].glow&&!BL[id].item&&!BL[id].water);
// Cloud wailers: a Sleepy wailer (from Wailers, or the peddler) wakes up when it sits next to water. Feed the pup snowballs to grow it,
// put a harness on it, and fly it: W A S D, Space to rise, C to sink, Shift to hop off (you float down gently).
KINDS.cloud={name:"Cloud wailer",hp:30,hw:.9,h:2.2,speed:2,animal:true,fly:true,cloud:true,drop:[],say:()=>{tone(660,880,.6,"sine",.05);tone(990,1100,.5,"triangle",.02);}};
KINDS.wailer.drop.push(["SLEEPYWAILER",1,1,.15]);PEDGOODS.push(["EMERALD",8,"SLEEPYWAILER",1]);
function cloudBrain(m,dt,dx,dz,dist){const p=m.g.position,t=performance.now()/1000,U=m.g.userData;m.seed2=m.seed2||Math.random()*9;if(U.rods)U.rods.children.forEach((c,i)=>c.rotation.x=Math.sin(t*1.5+i)*.25);
  const g=Math.min(5,m.grow||0);cloudScale(m,dt);
  if(m.sit||ME.dead){m.wy=Math.sin(t*.6+m.seed2)*.3;return [0,0];}
  if(dist>40||Math.abs(P.y-p.y)>20){p.set(P.x+1.5,P.y+3,P.z+1.5);m.vx=m.vz=m.vy=0;}
  m.wy=(P.y+(g>=5?3.6:2.2)+Math.sin(t*.8+m.seed2)*.4-p.y)*1.2;if(dist<4){m.yaw=Math.atan2(-dx,-dz);return [Math.sin(t*.3+m.seed2)*.3,Math.cos(t*.35)*.3];}
  const l=dist||1,s=Math.min(6,1+dist*.3);return [dx/l*s,dz/l*s];}
function cloudScale(m,dt){const sc=.35+.13*Math.min(5,m.grow||0);if(Math.abs(m.g.scale.x-sc)>.002)m.g.scale.setScalar(m.g.scale.x+(sc-m.g.scale.x)*Math.min(1,dt*2));}
function cloudRide(m,dt){cloudScale(m,dt);const fw=(keys.KeyW?1:0)-(keys.KeyS?1:0),st=(keys.KeyD?1:0)-(keys.KeyA?1:0),sx=Math.sin(P.yaw),cz=Math.cos(P.yaw);let mx=-sx*fw+cz*st,mz=-cz*fw-sx*st;const l=Math.hypot(mx,mz)||1;
  mx=mx/l*7*(fw||st?1:0);mz=mz/l*7*(fw||st?1:0);const p=m.g.position;m.wy=keys.Space?4.5:keys.KeyC?-4.5:0;if(p.y>CH-6&&m.wy>0)m.wy=0;mobMove(m,dt,mx,mz);if(!MOBS.includes(m)){P.ride=null;return;}
  P.x=p.x;P.z=p.z;P.y=p.y+2.55;P.vx=P.vy=P.vz=0;P.ground=true;P.inWater=false;ME.peak=null;}
function cloudUse(m){const id=heldId(),p=m.g.position,g=m.grow||0;swing=1;
  if(id===ID.SNOWBALL&&count(id)>0){if(g>=5){toast("☁️ It's all grown up! Put a harness on it to ride it.",1800);return true;}takeHeld(1);m.grow=g+1;burstColor(p.x,p.y+1.6*m.g.scale.x,p.z,0xffffff,10);m.K.say();
    toast(m.grow>=5?"☁️ Your Cloud wailer is all grown up! Put a harness on it, then right-click to ride.":`☁️ Yum! It grew a little (${m.grow} of 5 snowballs).`,2400);saveSoon();return true;}
  if(id===ID.HARNESS){if(g<5){toast("It's still a pup — feed it snowballs until it's grown.",1800);return true;}if(m.saddled){toast("It already has a harness on.",1200);return true;}
    takeHeld(1);m.saddled=true;m.g.userData.saddle.visible=true;pop(500,.15,.3);toast("☁️ Harness on! Right-click it to climb aboard.",2000);saveSoon();return true;}
  if(g>=5&&m.saddled){m.sit=false;mount({m});return true;}if(g>=5){toast("Put a harness on it to ride it (craft one from leather, glass and wool).",2000);return true;}
  m.sit=!m.sit;m.K.say();toast(m.sit?"Your Cloud wailer pup will wait here.":"Your Cloud wailer pup will follow you. Feed it snowballs to help it grow!",1800);saveSoon();return true;}
function hatchCheck(k,M){const [x,y,z]=M.p;if(get(x,y,z)!==ID.SLEEPYWAILER){delete META[k];return;}let wet=false;for(const d of DIR6)if(BL[get(x+d[0],y+d[1],z+d[2])].water)wet=true;if(!wet)return;
  M.we-=2;burstColor(x+.5,y+1.1,z+.5,0xbfe4ff,3);if(M.we>0)return;set(x,y,z,0);delete META[k];const m=addMob("cloud",x+.5,y,z+.5);m.tamed=true;m.grow=0;m.g.scale.setScalar(.35);m.K.say();burstColor(x+.5,y+.5,z+.5,0xffffff,24);
  if(Math.hypot(x-P.x,z-P.z)<48)toast("☁️ The Sleepy wailer woke up! Feed your Cloud wailer pup snowballs to help it grow.",3200);saveSoon();}
// hooks
function v26Use(t,k){if(v27Use(t,k))return true;const b=t.b,id=heldId();
  if(id===ID.CABINKIT){buildCabin(t);return true;}
  if(b===ID.PAINTING){const M=META[k]||(META[k]={f:2});M.pic=((M.pic|0)+1)%8;dirtyB(t.x,t.z);swing=1;pop(1500,.08,.15);saveSoon();return true;}
  if(b===ID.FLOWERPOT){const M=META[k]||(META[k]={});if(M.pl){if(survival())give(M.pl,1);delete M.pl;dirtyB(t.x,t.z);swing=1;saveSoon();return true;}
    if(potOk(id)){M.pl=id;takeHeld(1);dirtyB(t.x,t.z);swing=1;pop(700,.1,.2);saveSoon();return true;}if(id&&!BL[id].item&&!BL[id].plant)return false;toast("Plant a flower, sapling, mushroom or cactus in the pot.",1600);return true;}
  return false;}
function v26Held(){if(v27Held())return true;const id=heldId(),mh=mobAim();if(mh&&mh.m.kind==="cloud"&&(!target||mh.t<target.t))return cloudUse(mh.m);if(id===ID.SLED){startSled();return true;}return false;}
function v26Place(id,x,y,z){const k=pk(x,y,z);
  if(id===ID.PAINTING){const f=DIR6.findIndex(d=>d[0]===target.n[0]&&d[1]===target.n[1]&&d[2]===target.n[2]);META[k]={f:f<0?2:f,pic:Math.floor(Math.random()*8)};dirtyB(x,z);}
  if(id===ID.SLEEPYWAILER){META[k]={we:40,p:[x,y,z]};let wet=false;for(const d of DIR6)if(BL[get(x+d[0],y+d[1],z+d[2])].water)wet=true;
    toast(wet?"💧 The Sleepy wailer feels the water — it will wake up in under a minute.":"The Sleepy wailer is dry. Put water next to it to wake it up.",2600);}}
function v26Break(t,k){v28Break(t,k);const b=t.b,M=META[k];if(b===ID.FLOWERPOT&&M&&M.pl&&survival())give(M.pl,1);if(b===ID.PAINTING||b===ID.FLOWERPOT||b===ID.SLEEPYWAILER||b===ID.RAINBOWSTEP)delete META[k];}
let v26T=1,wasCloud=false;
function v26Tick(dt){v27Tick(dt);rainbowTick(dt);sledTick(dt);kiteTick(dt);
  const onCloud=!!(P.ride&&P.ride.m&&P.ride.m.K.cloud);if(wasCloud&&!onCloud&&!ME.dead){ME.fx=ME.fx||{};ME.fx.slowfall=Math.max(ME.fx.slowfall||0,6);fxHud();}wasCloud=onCloud;
  v26T-=dt;if(v26T>0)return;v26T=2;const now=Date.now(),pre=WPRE[DIM];
  for(const k in META){const M=META[k];if(!M||!M.p||!(M.rb||M.we))continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;
    if(M.rb){if(now>M.rb&&!RBQ.some(q=>q.x===x&&q.y===y&&q.z===z)){if(get(x,y,z)===ID.RAINBOWSTEP)set(x,y,z,0);delete META[k];}}else hatchCheck(k,M);}}
// ---- 2026-12-04 v27: our own ideas (treasure detector, paintbrush, bubble wand) and, like the block game, lily pads, coral reefs with sea pickles, and chains ----
// treasure detector: hold it and it beeps faster the closer you are to something buried — ores or a treasure chest. The arrow shows the way.
const DET={t:0,hit:null,beep:0};
function detScan(){const X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z),T1=[ID.DIAMONDORE,ID.EMERALDORE,ID.RUBYORE],T2=[ID.GOLDORE,ID.LAPISORE,ID.REDSTONEORE],T3=[ID.IRONORE,ID.COPPERORE];let best=null,bd=1e9;
  for(let x=X-8;x<=X+8;x++)for(let z=Z-8;z<=Z+8;z++)for(let y=Math.max(1,Y-12);y<=Math.min(CH-1,Y+4);y++){const b=get(x,y,z);let tier=T1.includes(b)?1:T2.includes(b)?2:T3.includes(b)?3:(b===ID.CHEST&&TREASURES[pk(x,y,z)])?0:-1;if(tier<0)continue;
    const d=Math.hypot(x+.5-P.x,y+.5-P.y-1,z+.5-P.z)+tier*3;if(d<bd){bd=d;best={x,y,z,tier,d:Math.hypot(x+.5-P.x,y+.5-P.y-1,z+.5-P.z)};}}return best;}
function detText(){if(DIM===2)return "📡 Nothing buried up here.";const h=DET.hit;if(!h)return "📡 Quiet… nothing buried within 8 blocks. Try somewhere else!";
  const what=["🏴‍☠️ Buried treasure","💎 Something very shiny","✨ Something shiny","🔩 Some metal"][h.tier],dy=Math.round(h.y-P.y),dx=h.x+.5-P.x,dz=h.z+.5-P.z;let rel=Math.atan2(-dx,-dz)-P.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));
  const k=((Math.round(-rel/(Math.PI/4))%8)+8)%8,flat=Math.hypot(dx,dz);return `📡 Beep! ${what} — ${flat<1.5?"right below you":"↑↗→↘↓↙←↖"[k]+" "+Math.round(flat)+" blocks"}${dy<0?", "+(-dy)+" down":dy>0?", "+dy+" up":""}`;}
function detTick(dt){if(!(playing&&heldId()===ID.TREASUREDETECTOR)||DIM===2){DET.hit=null;return;}DET.t-=dt;if(DET.t<=0){DET.t=.5;DET.hit=detScan();}
  if(DET.hit){DET.beep-=dt;if(DET.beep<=0){DET.beep=.12+DET.hit.d*.09;tone(DET.hit.tier<=1?1500:1100,DET.hit.tier<=1?1500:1100,.05,"square",.03);}}}
// paintbrush: right-click wool, coloured glass or coral to change its colour
const PAINTS=()=>[[ID.WHITEWOOL,ID.REDWOOL,ID.ORANGEWOOL,ID.YELLOWWOOL,ID.GREENWOOL,ID.BLUEWOOL,ID.PURPLEWOOL,ID.PINKWOOL,ID.BLACKWOOL],[ID.GLASS,ID.REDGLASS,ID.YELLOWGLASS,ID.GREENGLASS,ID.BLUEGLASS],[ID.REDCORAL,ID.YELLOWCORAL,ID.BLUECORAL,ID.PINKCORAL]];
function brushUse(t){const L=PAINTS().find(l=>l.includes(t.b));if(!L){toast("The paintbrush works on wool, glass and coral.",1500);return true;}const nb=L[(L.indexOf(t.b)+(keys.ShiftLeft||keys.ShiftRight?L.length-1:1))%L.length];
  set(t.x,t.y,t.z,nb);burstColor(t.x+.5+t.n[0]*.5,t.y+.5+t.n[1]*.5,t.z+.5+t.n[2]*.5,avgOf(nb).getHex(),8);pop(2200,.08,.15);swing=1;wearHeld();saveSoon();return true;}
// bubble wand: right-click to blow bubbles that lift up whatever they touch. Shift + right-click blows one big bubble — walk into it to float up.
const BUBS=[],bubG=new THREE.SphereGeometry(1,12,8),bubM=new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:.35,depthWrite:false});
function blowBubbles(){if((ME.bubT||0)>0)return;const big=keys.ShiftLeft||keys.ShiftRight;ME.bubT=big?1.2:.35;swing=1;const fx=-Math.sin(P.yaw)*Math.cos(P.pitch),fy=Math.sin(P.pitch),fz=-Math.cos(P.yaw)*Math.cos(P.pitch);
  const n=big?1:3;for(let i=0;i<n;i++){const r=big?.9:.18+Math.random()*.12,m=new THREE.Mesh(bubG,bubM);m.scale.setScalar(r);const d=big?2.4:.9;m.position.set(P.x+fx*d,P.y+1.5+fy*d,P.z+fz*d);scene.add(m);
    const sp=big?1.1:3+Math.random();BUBS.push({m,r,big,t:big?9:3+Math.random()*2,v:new THREE.Vector3(fx*sp+(Math.random()-.5)*(big?0:.8),big?.35:.6+Math.random()*.6,fz*sp+(Math.random()-.5)*(big?0:.8))});}
  tone(big?300:700,big?600:1200,.25,"sine",.04);}
function bubPop(i){const B=BUBS[i],p=B.m.position;scene.remove(B.m);BUBS.splice(i,1);burstColor(p.x,p.y,p.z,0xdff4ff,B.big?10:3);pop(B.big?1400:3200,.06,.12);}
function bubTick(dt){if(ME.bubT>0)ME.bubT-=dt;for(let i=BUBS.length-1;i>=0;i--){const B=BUBS[i],p=B.m.position;B.t-=dt;p.addScaledVector(B.v,dt);B.v.multiplyScalar(1-dt*.4);B.v.y=Math.max(B.v.y,B.big?.3:.5);p.x+=Math.sin(B.t*3+i)*dt*.2;
    const s=B.r*(1+Math.sin(B.t*6)*.04);B.m.scale.set(s,s*.96,s);
    if(B.t<=0||solid(get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z)))){bubPop(i);continue;}
    if(B.big&&!P.ride&&Math.hypot(P.x-p.x,P.y+1-p.y,P.z-p.z)<B.r+.5){ME.fx=ME.fx||{};ME.fx.levit=Math.max(ME.fx.levit||0,4);fxHud();toast("🫧 You're floating inside a bubble!",1500);bubPop(i);continue;}
    let hit=false;for(const m of MOBS){const q=m.g.position;if(Math.abs(q.x-p.x)<m.K.hw+B.r&&Math.abs(q.z-p.z)<m.K.hw+B.r&&p.y>q.y-B.r&&p.y<q.y+m.K.h+B.r){if(!m.K.boss){m.vy=Math.max(m.vy,B.big?9:6);m.ground=false;}hit=true;break;}}if(hit)bubPop(i);}}
// lily pads: right-click water to set one on top; you can walk across them. They grow by themselves in swamps.
function lilyPlace(){const f=aim(true);if(!f||!BL[f.b].water){toast("Lily pads go on top of water.",1400);return true;}if(get(f.x,f.y+1,f.z)){toast("There's something in the way.",1200);return true;}
  set(f.x,f.y+1,f.z,ID.LILYPAD);takeHeld(1);swing=1;pop(600,.1,.15);saveSoon();return true;}
function lilyGen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){if(h2(x*9-4,z*3+8)>.09)continue;if(biome(x,z)!=="swamp")continue;if(heightAt(x,z)>=SEA)continue;put(x,SEA+1,z,ID.LILYPAD,"soft");}}
// coral reefs: patches of coloured coral and glowing sea pickles on the sea floor in warm water
function reefGen(X0,Z0,put){const C=[ID.REDCORAL,ID.BLUECORAL,ID.PINKCORAL,ID.YELLOWCORAL];for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const h=heightAt(x,z);if(h>SEA-4)continue;if(fbm(x/40+50,z/40-80,2)<.56)continue;if(biome(x,z)==="snow")continue;
    const r=h2(x*5+1,z*7+3);if(r>.5)continue;const c=C[Math.floor(h2(Math.floor(x/3),Math.floor(z/3)+40)*4)],n=1+Math.floor(h2(x+3,z-9)*3);for(let k=1;k<=n&&h+k<SEA-1;k++)put(x,h+k,z,k===n&&r<.06?ID.SEAPICKLE:c);}}
function lilyBoxes(col){if(col)return [[0,0,0,1,.06,1]];return [[0,0,0,1,.06,1,TL["lily_pad"],1]];}
function pickleBoxes(col){if(col)return [[.3,0,.3,.7,.4,.7]];return [[.3,0,.3,.5,.42,.5],[.55,0,.35,.72,.32,.52],[.38,0,.56,.56,.28,.74]];}
function chainBoxes(col){if(col)return [[.4,0,.4,.6,1,.6]];const T_=TL["chain"];return [[.38,0,.497,.62,1,.503,T_,1],[.497,0,.38,.503,1,.62,T_,1]];}
// hooks
function v27Use(t,k){if(v28Use(t,k))return true;const id=heldId();if(id===ID.PAINTBRUSH)return brushUse(t);return false;}
function v27Held(){if(v29Held())return true;const id=heldId();if(id===ID.BUBBLEWAND){blowBubbles();return true;}if(id===ID.LILYPAD&&count(id)>0)return lilyPlace();if(id===ID.TREASUREDETECTOR){DET.t=0;tone(800,1600,.15,"sine",.04);return true;}return false;}
function v27Tick(dt){v28Tick(dt);detTick(dt);bubTick(dt);}
// ---- 2026-12-04 v28: our own ideas (jetpack, warp pads, ice skates) and, like the block game, target blocks, big dripleaves, wildflowers and leaf litter ----
// jetpack: wear it like a chestplate, jump, then hold Space to fly up. It burns 1 coal every 8 seconds of flying.
let jetFx=0;
function jetThrust(dt){if(!(ARM[1]&&ARM[1].id===ID.JETPACK)||!keys.Space||P.ground||P.inWater||P.fly||P.ride||ME.dead)return;
  if(MODE!=="creative"&&!(ME.jet>0)){const i=ALLI.find(i=>SL[i]&&SL[i].id===ID.COAL);if(i===undefined){if(!ME.jetMsg){ME.jetMsg=1;toast("⛽ Your jetpack needs coal to fly.",1800);}return;}SL[i].n--;if(!SL[i].n)SL[i]=null;hud();ME.jet=8;ME.jetMsg=0;}
  if(MODE!=="creative")ME.jet-=dt;P.vy=Math.min(6.5,P.vy+34*dt);ME.peak=null;jetFx-=dt;if(jetFx<=0){jetFx=.05;burstColor(P.x-Math.sin(P.yaw)*-.35,P.y+.5,P.z-Math.cos(P.yaw)*-.35,Math.random()<.5?0xffa020:0xff5010,1);if(Math.random()<.3)pop(400,.08,.08);}}
// warp pads: hold an amethyst shard and right-click two pads to link them. Stand on a linked pad for a moment and — whoosh — you're at the other one.
function warpUse(t,k){const id=heldId();if(id===ID.AMETHYSTSHARD){if(!ME.warpA||ME.warpA.k===k||get(...ME.warpA.p)!==ID.WARPPAD){ME.warpA={k,p:[t.x,t.y,t.z],d:DIM};toast("Now right-click another warp pad to link the two.",2200);return true;}
    if(ME.warpA.d!==DIM){toast("Warp pads only link inside the same world.",1600);ME.warpA=null;return true;}const a=ME.warpA.p;META[k]={wp:a.slice()};META[ME.warpA.k]={wp:[t.x,t.y,t.z]};ME.warpA=null;takeHeld(1);burstColor(t.x+.5,t.y+.6,t.z+.5,0xb070ff,14);tone(500,1500,.4,"sine",.05);toast("✨ Warp pads linked! Stand on one to travel to the other.",2400);saveSoon();return true;}
  const M=META[k];toast(M&&M.wp?`This pad goes to ${M.wp[0]}, ${M.wp[1]}, ${M.wp[2]}. Stand on it to warp!`:"Hold an amethyst shard and right-click two warp pads to link them.",2200);return true;}
function warpTick(dt){if(ME.warpCD>0)ME.warpCD-=dt;if(ME.warpHold>0){ME.warpHold-=dt;const w=ME.warpTo;if(!CHUNKS.has(ck(Math.floor(w[0]/CS),Math.floor(w[2]/CS)))){P.x=w[0]+.5;P.y=w[1]+.3;P.z=w[2]+.5;P.vx=P.vy=P.vz=0;ME.warpHold=Math.max(ME.warpHold,.2);}}
  const x=Math.floor(P.x),y=Math.floor(P.y-.1),z=Math.floor(P.z);if(!P.ground||P.ride||get(x,y,z)!==ID.WARPPAD||ME.warpCD>0){ME.warpT=0;return;}const M=META[pk(x,y,z)];if(!M||!M.wp)return;
  ME.warpT=(ME.warpT||0)+dt;if(Math.random()<dt*20)burstColor(P.x+(Math.random()-.5),P.y+Math.random()*2,P.z+(Math.random()-.5),0xb070ff,1);if(ME.warpT<1)return;
  const [a,b,c]=M.wp;if(CHUNKS.has(ck(Math.floor(a/CS),Math.floor(c/CS)))&&get(a,b,c)!==ID.WARPPAD){toast("The other warp pad is gone!",1600);delete M.wp;ME.warpT=0;return;}
  burstColor(P.x,P.y+1,P.z,0xb070ff,16);P.x=a+.5;P.y=b+.3;P.z=c+.5;P.vx=P.vy=P.vz=0;ME.peak=null;ME.warpT=0;ME.warpCD=3;ME.warpHold=4;ME.warpTo=[a,b,c];burstColor(P.x,P.y+1,P.z,0xb070ff,16);tone(1600,300,.5,"sine",.06);pop(900,.3,.2);}
// target blocks: shoot one with an arrow — the closer to the middle, the more points
function targetHit(a,p){const v=a.v.clone().normalize(),q=p.clone().addScaledVector(v,-.05),bx=Math.floor(p.x),by=Math.floor(p.y),bz=Math.floor(p.z);
  const ax=Math.abs(v.x)>Math.abs(v.y)&&Math.abs(v.x)>Math.abs(v.z)?"x":Math.abs(v.y)>Math.abs(v.z)?"y":"z",o=["x","y","z"].filter(c=>c!==ax),c={x:bx+.5,y:by+.5,z:bz+.5},d=Math.hypot(q[o[0]]-c[o[0]],q[o[1]]-c[o[1]]);
  const pts=d<.12?10:d<.25?5:d<.4?2:1;ME.tscore=(ME.tscore||0)+pts;if(pts===10){burstColor(c.x,c.y,c.z,0xffd030,18);tone(880,1760,.3,"triangle",.06);setTimeout(()=>tone(1320,1760,.25,"triangle",.05),150);}else tone(500+pts*80,500+pts*80,.12,"square",.04);
  toast(`🎯 ${pts===10?"Bullseye! ":""}${pts} point${pts>1?"s":""} · total ${ME.tscore}`,1800);}
// big dripleaf: you can stand on its leaf — but after a moment it tips over and drops you!
const DRIPQ=[];
function dripTick(dt){for(let i=DRIPQ.length-1;i>=0;i--){const q=DRIPQ[i];q.t-=dt;if(q.t<=0){DRIPQ.splice(i,1);if(get(q.x,q.y,q.z)===ID.BIGDRIPLEAFTILTED){if(Math.floor(P.x)===q.x&&Math.floor(P.z)===q.z&&P.y>q.y-.2&&P.y<q.y+1){q.t=.5;DRIPQ.push(q);continue;}set(q.x,q.y,q.z,ID.BIGDRIPLEAF);}delete META[pk(q.x,q.y,q.z)];}}
  const x=Math.floor(P.x),y=Math.floor(P.y-.1),z=Math.floor(P.z);if(!P.ground||get(x,y,z)!==ID.BIGDRIPLEAF){ME.dripT=0;return;}ME.dripT=(ME.dripT||0)+dt;if(ME.dripT<.9)return;ME.dripT=0;
  set(x,y,z,ID.BIGDRIPLEAFTILTED);META[pk(x,y,z)]={dl:Date.now()+3000,p:[x,y,z]};DRIPQ.push({x,y,z,t:3});pop(700,.15,.25);tone(300,150,.2,"triangle",.04);}
function dripBoxes(col,B){if(B.tilt){if(col)return [];return [[.44,0,.44,.56,.7,.56,TL["drip_stem"]],[.15,.55,.15,.85,.6,.85,TL["drip_leaf"],1]];}if(col)return [[0,.875,0,1,1,1]];return [[.44,0,.44,.56,.875,.56,TL["drip_stem"]],[0,.875,0,1,.94,1,TL["drip_leaf"],1]];}
function flatBoxes(col,B){if(col)return [];return [[0,0,0,1,.03,1,B.t[0],B.glow?2:1]];}
function warpBoxes(col){return [[0,0,0,1,.25,1]];}
// world: dripleaves in shallow swamp water, wildflowers in meadows and forests, leaf litter under forest trees
function v28Gen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const r=h2(x*13+5,z*3-11);if(r>.03)continue;const bio=biome(x,z),h=heightAt(x,z);
    if(bio==="swamp"&&h<SEA&&h>=SEA-3){if(r<.02)put(x,SEA,z,ID.BIGDRIPLEAF);continue;}if(h<=SEA)continue;
    if(bio==="plains"||bio==="cherry")put(x,h+1,z,ID.WILDFLOWERS,"soft");else if(bio==="forest")put(x,h+1,z,r<.012?ID.WILDFLOWERS:ID.LEAFLITTER,"soft");}}
// hooks
function v28Use(t,k){if(v29Use(t,k))return true;if(t.b===ID.WARPPAD)return warpUse(t,k);return false;}
function v28Break(t,k){v29Break(t,k);if(t.b===ID.WARPPAD){const M=META[k];if(M&&M.wp){const k2=pk(...M.wp);if(META[k2])delete META[k2].wp;}delete META[k];}if(t.b===ID.BIGDRIPLEAFTILTED)delete META[k];}
let v28T=3;
function v28Tick(dt){v29Tick(dt);warpTick(dt);dripTick(dt);v28T-=dt;if(v28T>0)return;v28T=3;const now=Date.now(),pre=WPRE[DIM];
  for(const k in META){const M=META[k];if(!M||!M.dl||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(now<M.dl||DRIPQ.some(q=>q.x===x&&q.y===y&&q.z===z))continue;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;if(get(x,y,z)===ID.BIGDRIPLEAFTILTED)set(x,y,z,ID.BIGDRIPLEAF);delete META[k];}}
const skating=u=>!P.fly&&ARM[3]&&ARM[3].id===ID.ICESKATES&&(u===ID.ICE||u===ID.SNOWBLOCK);
// ---- 2026-12-05 v29: our own ideas (pogo stick, watering can, music box) and, like the block game, a spear, copper torches, cactus flowers and firefly bushes ----
// pogo stick: hold it and you bounce every time you land — hold Space for big bounces. No fall damage while bouncing; Shift stops.
function pogoLand(){if(heldId()!==ID.POGOSTICK||P.fly||P.inWater||P.ride||keys.ShiftLeft||keys.ShiftRight||ME.dead)return false;
  P.vy=keys.Space?15:Math.min(12,Math.max(8.5,-P.vy*.8));ME.peak=null;P.ground=false;tone(keys.Space?220:300,keys.Space?900:600,.18,"triangle",.05);if(Math.random()<.4)burstColor(P.x,P.y,P.z,0x9ad0ff,3);return true;}
// watering can: right-click water to fill it (8 waters). Right-click crops, saplings, sprouts and bushes to help them grow; on grass it sometimes brings up a flower; a cactus may bloom.
const CAN_MAX=8;
function canUse(){const s=SL[SEL],f=aim(true);if(!s)return false;if(f&&BL[f.b].water&&DIM!==1){s.w=CAN_MAX;pop(800,.3,.2);tone(300,500,.3,"sine",.04);toast(`💧 Watering can full (${CAN_MAX} waters).`,1600);saveSoon();return true;}
  const t=target;if(!t)return true;if(MODE!=="creative"&&!(s.w>0)){toast("💧 The watering can is empty — right-click some water to fill it.",1800);return true;}
  const k=pk(t.x,t.y,t.z),b=get(t.x,t.y,t.z),up=get(t.x,t.y+1,t.z),ci=CROPS.indexOf(b);let msg="";
  if(ci>=0&&ci<3)set(t.x,t.y,t.z,CROPS[ci+1]);
  else if(b===ID.SAPLING){const g=GROW.find(g=>g.x===t.x&&g.y===t.y&&g.z===t.z);if(g)g.at-=20000;else GROW.push({dim:DIM,x:t.x,y:t.y,z:t.z,at:Date.now()+20000});}
  else if((b===ID.TORCHBLOOMSPROUT||b===ID.JARSPROUT)&&META[k]&&META[k].gr)META[k].gr-=20000;
  else if(b===ID.THORNBERRYBUSH){if(Math.random()<.4)set(t.x,t.y,t.z,ID.THORNBERRYBUSHRIPE);}
  else if(b===ID.CACTUS&&!up){let y=t.y;while(get(t.x,y+1,t.z)===ID.CACTUS)y++;if(!get(t.x,y+1,t.z)&&Math.random()<.5){set(t.x,y+1,t.z,ID.CACTUSFLOWER);msg="🌸 The cactus bloomed!";}}
  else if(b===ID.GRASS&&!up){if(Math.random()<.3)set(t.x,t.y+1,t.z,[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER,ID.WILDFLOWERS][Math.floor(Math.random()*4)]);}
  else if(b===ID.FARMLAND)msg="The soil is nice and wet now.";
  else{toast("💧 Water crops, saplings, sprouts, bushes, cacti or grass.",1600);return true;}
  if(MODE!=="creative")s.w--;swing=1;for(let i=0;i<8;i++)burstColor(t.x+.2+Math.random()*.6,t.y+1.2,t.z+.2+Math.random()*.6,0x5ab0ff,1);pop(1800,.25,.12);
  toast(`${msg?msg+" · ":""}💧 ${MODE==="creative"?"∞":s.w+"/"+CAN_MAX} waters left`,1400);hud();saveSoon();return true;}
// music box: right-click to play a little tune (a different one each time). Animals nearby hop along.
const MBTUNES=[["Lullaby",[0,4,7,12,7,4,0,-5,0]],["Sunny day",[0,2,4,5,7,7,9,7,5,4,2,0]],["Twinkle steps",[7,7,9,7,12,11,7,7,9,7,14,12]],["Night owl",[0,3,7,10,7,3,0,-2,0]],["Bubble song",[12,7,9,4,5,0,2,7]]];
function musicBox(t){const k=pk(t.x,t.y,t.z),M=META[k]||(META[k]={}),i=(M.mb||0)%MBTUNES.length,[nm,notes]=MBTUNES[i];M.mb=i+1;
  if(ME.mbBusy>performance.now())return true;ME.mbBusy=performance.now()+notes.length*260;
  notes.forEach((n,j)=>setTimeout(()=>{const f=523.25*Math.pow(2,n/12);tone(f,f,.24,"triangle",.05);tone(f*2,f*2,.12,"sine",.015);burstColor(t.x+.5,t.y+1.2,t.z+.5,[0xff70b0,0xffd040,0x70d0ff,0x90ff90][j%4],2);},j*260));
  for(const m of MOBS){const p=m.g.position;if(Math.hypot(p.x-t.x,p.z-t.z)<9&&(m.K.animal||m.tamed)&&!m.angry){for(let j=0;j<3;j++)setTimeout(()=>{if(m.hp>0)m.vy=6;},400+j*700+Math.random()*200);}}
  toast(`🎵 The music box plays “${nm}”.`,2000);swing=1;saveSoon();return true;}
// spear: right-click to lunge forward and hit what's in your way (a second to get ready again)
function spearLunge(){if(ME.spearCD>0||P.ride)return true;ME.spearCD=1.1;ME.lunge=.35;ME.lungeHit=new Set();ME.lungeDir=[-Math.sin(P.yaw),-Math.cos(P.yaw)];if(P.ground)P.vy=Math.max(P.vy,3.5);swing=1;tone(500,180,.2,"sawtooth",.04);return true;}
function spearTick(dt){if(ME.spearCD>0)ME.spearCD-=dt;if(!(ME.lunge>0))return;ME.lunge-=dt;const [dx,dz]=ME.lungeDir;P.vx=dx*15;P.vz=dz*15;
  for(const m of MOBS.slice()){if(m.tamed||ME.lungeHit.has(m)||m.hp<=0)continue;const p=m.g.position,ox=p.x-P.x,oz=p.z-P.z;if(Math.hypot(ox,oz)<(m.K.hw||.4)+1.6&&p.y>P.y-1.5&&p.y<P.y+2&&ox*dx+oz*dz>-.3){ME.lungeHit.add(m);hitMob(m,8,dx,dz);burstColor(p.x,p.y+1,p.z,0xffffff,6);pop(1500,.1,.3);}}
  if(ME.lunge<=0){P.vx*=.3;P.vz*=.3;}}
// firefly bushes: at night little lights buzz around them
const BUSHF=[];let bushScanT=0,BUSHES=[];
function bushTick(dt){bushScanT-=dt;if(bushScanT<=0){bushScanT=2;BUSHES=[];if(!DIM&&isNight()){const X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);for(let x=X-12;x<=X+12;x++)for(let z=Z-12;z<=Z+12;z++)for(let y=Y-5;y<=Y+5;y++)if(get(x,y,z)===ID.FIREFLYBUSH){BUSHES.push([x,y,z]);if(BUSHES.length>=8)break;}}}
  const want=Math.min(40,BUSHES.length*5);while(BUSHF.length>want)scene.remove(BUSHF.pop().m);
  while(BUSHF.length<want){const b=BUSHES[BUSHF.length%BUSHES.length],m=new THREE.Mesh(flyG,flyM);m.position.set(b[0]+.5,b[1]+.8,b[2]+.5);scene.add(m);BUSHF.push({m,b,ph:Math.random()*9});}
  const now=performance.now()/1000;for(const f of BUSHF){const [x,y,z]=f.b;f.m.position.set(x+.5+Math.sin(now*.7+f.ph)*1.3,y+.9+Math.sin(now*1.1+f.ph*2)*.6,z+.5+Math.cos(now*.6+f.ph*1.7)*1.3);f.m.visible=Math.sin(now*2.5+f.ph)>-.2;}}
// world: firefly bushes in swamps and along forest edges; cactus flowers are added on desert cacti when the land is made
function v29Gen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const r=h2(x*17-3,z*7+29);if(r>.01)continue;const bio=biome(x,z),h=heightAt(x,z);if(h<=SEA)continue;
    if(bio==="swamp"||(bio==="forest"&&r<.003))put(x,h+1,z,ID.FIREFLYBUSH,"soft");}}
// hooks
function v29Held(){if(v30Held())return true;const id=heldId();if(id===ID.WATERINGCAN)return canUse();if(id===ID.SPEAR){const mh=mobAim();if(mh&&mh.m.kind==="cloud")return false;return spearLunge();}return false;}
function v29Use(t,k){if(v32Use(t,k))return true;if(t.b===ID.MUSICBOX&&!(keys.ShiftLeft||keys.ShiftRight))return musicBox(t);return false;}
function v29Break(t,k){v30Break(t,k);if(t.b===ID.MUSICBOX)delete META[k];}
function v29Tick(dt){v30Tick(dt);spearTick(dt);bushTick(dt);}
// ---- 2026-12-05 v30: our own ideas (rope ladder, magic mirror, butterfly net) and, like the block game, copper tools and armour, kelp, packed mud and mud bricks ----
// rope ladder: right-click the side of a wall or cliff and a ladder unrolls up to the top and down to the ground
function ropeLadder(){const t=target;if(!t||t.n[1]!==0||!solid(t.b)){toast("Right-click the side of a wall or cliff to hang a rope ladder.",1800);return true;}
  const n=t.n,lid=LADDERV[n[2]===1?0:n[0]===-1?1:n[2]===-1?2:3],x=t.x+n[0],z=t.z+n[2],free=b=>!b||BL[b].plant||BL[b].water;let c=0;
  for(let y=t.y;y<CH-1&&c<48&&solid(get(t.x,y,t.z))&&free(get(x,y,z));y++){set(x,y,z,lid);c++;}
  for(let y=t.y-1;y>0&&c<48&&solid(get(t.x,y,t.z))&&free(get(x,y,z));y--){set(x,y,z,lid);c++;if(solid(get(x,y-1,z)))break;}
  if(!c){toast("There's no room for a ladder there.",1500);return true;}takeHeld(1);swing=1;pop(600,.4,.25);tone(200,120,.3,"triangle",.04);toast(`🪜 The rope ladder unrolled — ${c} rungs.`,1800);saveSoon();return true;}
// magic mirror: look into it to go home to your bed (or where you started). Only in the home world; it needs half a minute to shine again.
function mirrorUse(){if(DIM){toast("🪞 The mirror only shows your home world — go back there first.",2000);return true;}if(P.ride){toast("Get down first.",1200);return true;}
  const now=Date.now();if(ME.mirT>now){toast(`🪞 The mirror is still misty — ${Math.ceil((ME.mirT-now)/1000)} s.`,1400);return true;}ME.mirT=now+30000;
  burstColor(P.x,P.y+1,P.z,0x9ad8ff,18);tone(1800,600,.6,"sine",.05);const s=ME.spawn;
  if(s){P.x=s.x+.5;P.z=s.z+.5;P.y=s.y+1.1;P.vx=P.vy=P.vz=0;ME.peak=null;ME.warpHold=4;ME.warpTo=[s.x,s.y+1,s.z];ME.warpCD=3;}else{spawn();ME.peak=null;}
  setTimeout(()=>burstColor(P.x,P.y+1,P.z,0x9ad8ff,18),50);toast(s?"🪞 Whoosh — home to your bed!":"🪞 Whoosh — back to where you started! (Sleep in a bed to change home.)",2200);return true;}
// butterflies flutter over meadows, flower fields and cherry groves by day. Catch one with a butterfly net (you need an empty glass bottle) to get a butterfly jar.
const BUTTS=[],BCOL=[[0xff8a20,0x111111],[0x40a0ff,0x102040],[0xffe040,0x333333],[0xff60c0,0xffffff],[0xffffff,0x8090a0],[0x80e060,0x204010]];
const bwG=new THREE.PlaneGeometry(.22,.2);bwG.translate(.11,0,0);
function buttMesh(){const g=new THREE.Group(),[a,b]=BCOL[Math.floor(Math.random()*BCOL.length)],m=new THREE.MeshBasicMaterial({color:a,side:THREE.DoubleSide}),body=new THREE.Mesh(new THREE.BoxGeometry(.03,.03,.16),new THREE.MeshBasicMaterial({color:b}));
  const L=new THREE.Mesh(bwG,m),R=new THREE.Mesh(bwG,m);R.rotation.y=Math.PI;L.rotation.x=R.rotation.x=-Math.PI/2;const wl=new THREE.Group(),wr=new THREE.Group();wl.add(L);wr.add(R);g.add(wl,wr,body);g.scale.setScalar(1.4);g.userData={wl,wr};return g;}
function buttTick(dt){const bx=Math.floor(P.x),bz=Math.floor(P.z),bio=DIM?"":biome(bx,bz);const want=!DIM&&!isNight()&&!RAIN.on&&["plains","cherry","forest","savanna"].includes(bio)&&P.y>heightAt(bx,bz)-4?8:0;
  while(BUTTS.length>want){const b=BUTTS.pop();scene.remove(b.g);}
  while(BUTTS.length<want){const a=Math.random()*6.283,r=4+Math.random()*12,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,t=topAt(Math.floor(x),Math.floor(z));const g=buttMesh();g.position.set(x,(t?t.y+1:P.y)+.6+Math.random()*1.5,z);scene.add(g);BUTTS.push({g,ph:Math.random()*9,v:new THREE.Vector3(),ty:0});}
  const now=performance.now()/1000;for(const b of BUTTS){const p=b.g.position;b.v.x+=(Math.random()-.5)*dt*6;b.v.z+=(Math.random()-.5)*dt*6;b.v.multiplyScalar(.97);const t=topAt(Math.floor(p.x),Math.floor(p.z)),gy=(t?t.y+1:p.y)+.5+Math.sin(now*.8+b.ph)*.6+.6;b.v.y+=(gy-p.y)*dt*2;b.v.y*=.95;
    const dp=Math.hypot(p.x-P.x,p.z-P.z);if(dp<1.5){b.v.x+=(p.x-P.x)*dt*4;b.v.z+=(p.z-P.z)*dt*4;}p.addScaledVector(b.v,dt);if(dp>18){const a=Math.random()*6.283;p.x=P.x+Math.cos(a)*10;p.z=P.z+Math.sin(a)*10;}
    b.g.rotation.y=Math.atan2(b.v.x,b.v.z);const f=.65+Math.sin(now*14+b.ph)*.6;b.g.userData.wl.rotation.z=f;b.g.userData.wr.rotation.z=-f;}}
function netUse(){swing=1;const o=new THREE.Vector3(P.x,P.y+EYE,P.z),d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));let best=null,bd=9;
  for(const b of BUTTS){const v=b.g.position.clone().sub(o),dist=v.length();if(dist>5)continue;const ang=v.normalize().angleTo(d);if(ang<.35&&dist<bd){bd=dist;best=b;}}
  pop(1600,.15,.15);if(!best){toast("Swish! Missed.",900);return true;}
  if(MODE!=="creative"){const i=ALLI.find(i=>SL[i]&&SL[i].id===ID.GLASSBOTTLE);if(i===undefined){toast("🦋 Caught! But you need an empty glass bottle to keep it — it flew off.",2000);best.v.y+=3;return true;}SL[i].n--;if(!SL[i].n)SL[i]=null;}
  BUTTS.splice(BUTTS.indexOf(best),1);scene.remove(best.g);give(ID.BUTTERFLYJAR,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.BUTTERFLYJAR,n:1});tone(1200,2000,.2,"sine",.05);toast("🦋 You caught a butterfly! Put the jar somewhere nice.",2000);hud();return true;}
// kelp grows in tall wavy strands on the sea floor; break it to get kelp (the whole strand above comes too) and the water fills back in. Cook kelp into dried kelp.
function kelpBreak(t){const {x,z}=t;let top=t.y;while(get(x,top+1,z)===ID.KELP)top++;let n=0;for(let y=top;y>t.y;y--){if(get(x,y,z)===ID.KELP){set(x,y,z,ID.WATER);n++;}}if(survival()&&n)give(ID.KELP,n);
  const fill=()=>{for(let y=t.y;y<=SEA;y++){const b=get(x,y,z);if(b===ID.WATER)continue;if(b&&b!==ID.KELP)break;set(x,y,z,ID.WATER);}};fill();setTimeout(fill,0);}
function kelpGen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const h=heightAt(x,z);if(h>SEA-4||biome(x,z)==="snow")continue;const r=h2(x*5+17,z*11-3);if(r>.05)continue;const top=Math.min(SEA-2,h+2+Math.floor(r*200)%Math.max(1,SEA-h-3));for(let y=h+1;y<=top;y++)put(x,y,z,ID.KELP);}}
// hooks
function v30Held(){if(v31Held())return true;const id=heldId();if(id===ID.ROPELADDER&&count(id)>0)return ropeLadder();if(id===ID.MAGICMIRROR)return mirrorUse();if(id===ID.BUTTERFLYNET)return netUse();return false;}
function v30Break(t,k){v36Break(t,k);if(t.b===ID.MESSAGEINABOTTLE)bottleOpen(t);if(t.b===ID.KELP)kelpBreak(t);}
function v30Tick(dt){v31Tick(dt);buttTick(dt);}
// ---- 2026-12-05 v31: our own ideas (boomerang, seed bombs, cloud in a bottle) and, like the block game, sunflowers, azaleas, moss carpet and tinted glass ----
// boomerang: right-click to throw it — it flies out, hits creatures on the way out and back, and comes back to your hand
const BOOMS=[];
function boomMesh(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xb0703a}),a=new THREE.Mesh(new THREE.BoxGeometry(.42,.05,.1),m),b=a.clone();a.position.x=.16;b.rotation.y=Math.PI/2;b.position.z=.16;
  const t1=new THREE.Mesh(new THREE.BoxGeometry(.08,.06,.11),new THREE.MeshBasicMaterial({color:0xd04040})),t2=new THREE.Mesh(new THREE.BoxGeometry(.11,.06,.08),new THREE.MeshBasicMaterial({color:0x3070d0}));t1.position.x=.36;t2.position.z=.36;g.add(a,b,t1,t2);return g;}
function boomThrow(){if(BOOMS.some(b=>b.mine))return true;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),g=boomMesh();g.position.set(P.x,P.y+EYE-.2,P.z).addScaledVector(d,.6);scene.add(g);
  BOOMS.push({g,v:d.multiplyScalar(18),t:.6,back:false,hit:new Set(),mine:true,life:8});takeHeld(1);swing=1;tone(300,500,.2,"triangle",.04);return true;}
function boomTick(dt){for(let i=BOOMS.length-1;i>=0;i--){const B=BOOMS[i],p=B.g.position;B.life-=dt;B.g.rotation.y+=dt*22;
    if(!B.back){B.t-=dt;if(B.t<=0){B.back=true;B.hit.clear();}}else{const to=new THREE.Vector3(P.x,P.y+1.1,P.z).sub(p),d=to.length();B.v.lerp(to.normalize().multiplyScalar(19),Math.min(1,dt*6));
      if(d<1.1||B.life<=0){scene.remove(B.g);BOOMS.splice(i,1);if(MODE!=="creative"){const s=SL[SEL];if(!s)SL[SEL]={id:ID.BOOMERANG,n:1};else give(ID.BOOMERANG,1);hud();saveSoon();}pop(900,.08,.2);continue;}}
    const np=p.clone().addScaledVector(B.v,dt);if(!B.back&&solid(get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z)))){B.back=true;B.hit.clear();pop(400,.08,.3);}else p.copy(np);
    if(Math.random()<dt*10)pop(1200+Math.random()*400,.03,.03);
    for(const m of MOBS.slice()){if(m.tamed||B.hit.has(m)||m.hp<=0)continue;const q=m.g.position,h=(m.K.h||1)*(m.g.scale.y||1);if(Math.hypot(q.x-p.x,q.z-p.z)<(m.K.hw||.4)+.35&&p.y>q.y-.2&&p.y<q.y+h+.2){B.hit.add(m);hitMob(m,5,B.v.x,B.v.z);burstColor(p.x,p.y,p.z,0xffffff,5);}}}}
// seed bomb: throw it at the ground and flowers and grass spring up all around where it lands (bare dirt turns green)
const SBOMBS=[];
function seedThrow(){if(!(count(ID.SEEDBOMB)>0))return true;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),m=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,.22),new THREE.MeshBasicMaterial({color:0x6a4a2e}));
  m.position.set(P.x,P.y+EYE-.15,P.z).addScaledVector(d,.5);scene.add(m);const v=d.multiplyScalar(14);v.y+=2;SBOMBS.push({m,v,life:6});takeHeld(1);swing=1;pop(700,.12,.2);return true;}
function seedBloom(cx,cy,cz){let n=0;const F=[ID.REDFLOWER,ID.YELLOWFLOWER,ID.BLUEFLOWER,ID.WILDFLOWERS,ID.SUNFLOWER];
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){if(dx*dx+dz*dz>6)continue;const x=cx+dx,z=cz+dz;for(let y=cy+2;y>=cy-3;y--){const b=get(x,y,z);if(!b||BL[b].plant)continue;if(b===ID.DIRT){set(x,y,z,ID.GRASS);n++;}
      if((b===ID.GRASS||b===ID.DIRT)&&!get(x,y+1,z)&&Math.random()<.55){set(x,y+1,z,Math.random()<.35?ID.TALLGRASS:F[Math.floor(Math.random()*F.length)]);n++;}break;}}
  for(let i=0;i<4;i++)burstColor(cx+.5,cy+1.2,cz+.5,[0xff6080,0xffe040,0x60a0ff,0x80e060][i],6);tone(700,1400,.3,"triangle",.05);pop(600,.25,.25);return n;}
function seedTick(dt){for(let i=SBOMBS.length-1;i>=0;i--){const S2=SBOMBS[i],p=S2.m.position;S2.life-=dt;S2.v.y-=20*dt;const np=p.clone().addScaledVector(S2.v,dt),b=get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z));
    if(solid(b)||BL[b].water||S2.life<=0||np.y<1){scene.remove(S2.m);SBOMBS.splice(i,1);if(!BL[b].water)seedBloom(Math.floor(p.x),Math.floor(np.y),Math.floor(p.z));else burstColor(p.x,p.y,p.z,0x5ab0ff,6);continue;}p.copy(np);S2.m.rotation.x+=dt*8;}}
// cloud in a bottle: keep it in your bag and you can jump once more in mid-air
let djPrev=false;
function djTick(dt){const sp=!!keys.Space,edge=sp&&!djPrev;djPrev=sp;if(P.ground||P.inWater||P.ladder||P.fly){ME.dj=0;ME.djAir=0;return;}ME.djAir=(ME.djAir||0)+dt;
  if(!edge||ME.djAir<.1||ME.dj||P.ride||ME.dead||(ARM[1]&&ARM[1].id===ID.JETPACK)||heldId()===ID.POGOSTICK||MODE==="creative"||count(ID.CLOUDINABOTTLE)<1)return;
  ME.dj=1;P.vy=Math.max(P.vy,8.6);ME.peak=null;for(let i=0;i<3;i++)burstColor(P.x,P.y,P.z,0xffffff,4);pop(1800,.2,.15);tone(600,1000,.15,"sine",.04);}
// azaleas: bone meal grows a bush into a small tree with green (and pink-flowered) leaves
function azaleaTree(x,y,z){for(let k=1;k<=5;k++){const b=get(x,y+k,z);if(b&&!BL[b].plant&&!BL[b].leaf)return false;}const fl=get(x,y,z)===ID.FLOWERINGAZALEA;
  for(let k=0;k<4;k++)set(x,y+k,z,ID.LOG);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=5;dy++){const r=Math.hypot(dx,(dy-4)*1.4,dz);if(r>2.6||(dx===0&&dz===0&&dy<4))continue;const bx=x+dx,by=y+dy,bz=z+dz,b=get(bx,by,bz);if(b&&!BL[b].plant)continue;
    set(bx,by,bz,Math.random()<(fl?.45:.2)?ID.FLOWERINGAZALEALEAVES:ID.AZALEALEAVES);}return true;}
// world: sunflower fields in plains; azalea bushes and moss carpet in forests
function v31Gen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const r=h2(x*23+7,z*19-13);if(r>.05)continue;const bio=biome(x,z),h=heightAt(x,z);if(h<=SEA)continue;
    if(bio==="plains"&&h2(Math.floor(x/10)+3,Math.floor(z/10)-5)<.12){put(x,h+1,z,ID.SUNFLOWER,"soft");continue;}
    if(bio==="forest"){if(r<.003)put(x,h+1,z,r<.0012?ID.FLOWERINGAZALEA:ID.AZALEA,"soft");else if(r<.012)put(x,h+1,z,ID.MOSSCARPET,"soft");}}}
// hooks
function v31Held(){if(v32Held())return true;const id=heldId(),t=target;if(id===ID.BOOMERANG)return boomThrow();if(id===ID.SEEDBOMB)return seedThrow();
  if(id===ID.BONEMEAL&&t&&(t.b===ID.AZALEA||t.b===ID.FLOWERINGAZALEA)&&count(id)>0){if(azaleaTree(t.x,t.y,t.z)){takeHeld(1);burstColor(t.x+.5,t.y+1,t.z+.5,0x60e060,12);tone(900,1400,.15,"triangle",.06);}else toast("The azalea needs more room above it to grow.",1500);swing=1;return true;}return false;}
function v31Tick(dt){v32Tick(dt);boomTick(dt);seedTick(dt);djTick(dt);}
// ---- 2026-12-05 v32: our own ideas (messages in bottles, bouncy balls, firework fountains) and, like the block game, sea turtles with scutes and a turtle helmet, copper lanterns and cut copper ----
// message in a bottle: washed up on beaches — pick it up to read a note from someone far away, and find a little gift inside
const NOTES=["\"If you find this, the sea says hello!\" — a sailor","\"I buried nothing, but here's a gift anyway.\" — Pip","\"Day 40 on my island: the crabs are winning.\"","\"Whoever reads this: be kind to the Moss gnomes.\"","\"I threw this from a hot-air balloon. Did it work?\"","\"Dear finder, keep a torch handy tonight.\"","\"Message from a lighthouse keeper: the stars look lovely.\"","\"Rubber ducks count as treasure. Trust me.\""];
function bottleOpen(t){set(t.x,t.y,t.z,0);const g=[[ID.EMERALD,1+Math.floor(Math.random()*3)],[ID.GOLDINGOT,1+Math.floor(Math.random()*2)],[ID.SEAPICKLE,2],[ID.PAPER,3],[ID.BOUNCYBALL,1],[ID.DIAMOND,1]];const [id,n]=g[Math.random()<.06?5:Math.floor(Math.random()*5)];
  give(id,n);if(MODE==="creative")addTo(SL,ALLI,{id,n});burstColor(t.x+.5,t.y+.4,t.z+.5,0x80e0c0,10);pop(2400,.15,.2);tone(700,1100,.2,"sine",.04);
  toast(`📜 ${NOTES[Math.floor(Math.random()*NOTES.length)]} · Inside: ${n} ${BL[id].n.toLowerCase()}`,4200);hud();saveSoon();return true;}
function bottleGen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const h=heightAt(x,z);if(h!==SEA&&h!==SEA+1)continue;if(h2(x*31+9,z*29-17)>.0025)continue;const b=biome(x,z);if(b==="snow"||b==="swamp")continue;put(x,h+1,z,ID.MESSAGEINABOTTLE,"soft");}}
// bouncy ball: throw it and it bounces off everything — walk over it to pick it back up
const BALLS=[];
function ballThrow(){if(!(count(ID.BOUNCYBALL)>0))return true;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),c=[0xe03040,0x3080e0,0xf0c020,0x40c060][Math.floor(Math.random()*4)];
  const m=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),new THREE.MeshBasicMaterial({color:c}));m.position.set(P.x,P.y+EYE-.15,P.z).addScaledVector(d,.5);scene.add(m);BALLS.push({m,v:d.multiplyScalar(15),age:0});takeHeld(1);swing=1;return true;}
function ballTick(dt){for(let i=BALLS.length-1;i>=0;i--){const B=BALLS[i],p=B.m.position;B.age+=dt;B.v.y-=22*dt;
    for(const ax of ["x","y","z"]){const np=p.clone();np[ax]+=B.v[ax]*dt;const r=Math.sign(B.v[ax])*.15,q=np.clone();q[ax]+=r;if(solid(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)))){const sp=Math.abs(B.v[ax]);B.v[ax]*=-.78;if(ax==="y"){B.v.x*=.92;B.v.z*=.92;}if(sp>2.5)tone(260+Math.random()*80,200,.07,"sine",.05);}else p[ax]=np[ax];}
    const sp=B.v.length();B.m.rotation.x+=B.v.z*dt*4;B.m.rotation.z-=B.v.x*dt*4;if(sp<.6&&solid(get(Math.floor(p.x),Math.floor(p.y-.2),Math.floor(p.z)))){B.v.set(0,0,0);}
    for(const m of MOBS)if(!m.tamed&&m.hp>0&&sp>6&&Math.hypot(m.g.position.x-p.x,m.g.position.z-p.z)<(m.K.hw||.4)+.2&&p.y>m.g.position.y&&p.y<m.g.position.y+(m.K.h||1)){B.v.x*=-.6;B.v.z*=-.6;hitMob(m,1,B.v.x,B.v.z,true);}
    if(p.y<-10||B.age>300||(B.age>.6&&Math.hypot(p.x-P.x,p.y-(P.y+.6),p.z-P.z)<1.3)){scene.remove(B.m);BALLS.splice(i,1);if(p.y>=-10&&B.age<=300){give(ID.BOUNCYBALL,1);pop(1400,.06,.15);}}}}
// firework fountain: right-click and it sprays sparks of every colour for a few seconds
const FOUNTS=[];
function fountainUse(t){if(FOUNTS.some(f=>f.x===t.x&&f.y===t.y&&f.z===t.z))return true;FOUNTS.push({x:t.x,y:t.y,z:t.z,t:6});tone(200,1200,.6,"sawtooth",.03);swing=1;return true;}
function fountTick(dt){for(let i=FOUNTS.length-1;i>=0;i--){const f=FOUNTS[i];f.t-=dt;if(f.t<=0||get(f.x,f.y,f.z)!==ID.FIREWORKFOUNTAIN){FOUNTS.splice(i,1);continue;}
    if(Math.random()<dt*40){const n=Math.random()<.5?2:1;burstColor(f.x+.5,f.y+1.1+Math.random()*1.5,f.z+.5,[0xff4040,0xffd030,0x40c0ff,0x60ff60,0xff60e0,0xffffff][Math.floor(Math.random()*6)],n);}if(Math.random()<dt*6)pop(3000+Math.random()*2000,.05,.06);}}
// sea turtles: they plod along beaches and swim in warm seas. Feed one kelp and it sheds a turtle scute (once in a while). 5 scutes make a turtle helmet: wearing it you can stay under water four times as long.
function turtleSpawn(){if(DIM||isNight()||MOBS.filter(m=>m.kind==="turtle").length>=3||Math.random()>.2)return;const x=Math.floor(P.x+(Math.random()-.5)*48),z=Math.floor(P.z+(Math.random()-.5)*48);if(Math.hypot(x-P.x,z-P.z)<12)return;
  const h=heightAt(x,z),b=biome(x,z);if(b==="snow"||b==="swamp"||(h!==SEA&&h!==SEA+1)||get(x,h,z)!==ID.SAND||get(x,h+1,z))return;addMob("turtle",x+.5,h+1,z+.5);}
function turtleFeed(m){if(survival())takeHeld(1);swing=1;const p=m.g.position;burstColor(p.x,p.y+.5,p.z,0x60c060,8);m.K.say();const now=Date.now();
  if(m.scT&&now<m.scT){toast("🐢 Munch munch. (It has no scute to spare just now.)",1600);return true;}m.scT=now+180000;give(ID.TURTLESCUTE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.TURTLESCUTE,n:1});toast("🐢 The sea turtle shed a turtle scute for you!",2000);return true;}
// hooks
function v32Held(){if(v33Held())return true;const id=heldId();if(id===ID.BOUNCYBALL)return ballThrow();if(id===ID.KELP){const mh=mobAim();if(mh&&mh.m.kind==="turtle"&&(!target||mh.t<target.t))return turtleFeed(mh.m);}return false;}
function v32Use(t,k){if(v34Use(t,k))return true;if(t.b===ID.MESSAGEINABOTTLE)return bottleOpen(t);if(t.b===ID.FIREWORKFOUNTAIN&&!(keys.ShiftLeft||keys.ShiftRight))return fountainUse(t);return false;}
let v32T=0;function v32Tick(dt){v33Tick(dt);ballTick(dt);fountTick(dt);}
// ---- 2026-12-05 v33: our own ideas (water balloons, speed pads, pet whistle) and, like the block game, pandas, giant mushrooms and bamboo planks ----
// water balloon: throw it — splash! It waters crops, puts out lit candles, cools lava into obsidian and pushes creatures back
const WBAL=[];
function balloonThrow(){if(!(count(ID.WATERBALLOON)>0))return true;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),m=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial({color:0x3a9cf0}));
  m.position.set(P.x,P.y+EYE-.15,P.z).addScaledVector(d,.5);scene.add(m);const v=d.multiplyScalar(15);v.y+=1.5;WBAL.push({m,v,life:6});takeHeld(1);swing=1;pop(900,.1,.15);return true;}
function splash(cx,cy,cz){let n=0;for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){if(dx*dx+dy*dy+dz*dz>6)continue;const x=Math.floor(cx)+dx,y=Math.floor(cy)+dy,z=Math.floor(cz)+dz,b=get(x,y,z),ci=CROPS.indexOf(b);
    if(ci>=0&&ci<3&&Math.random()<.5){set(x,y,z,CROPS[ci+1]);n++;}else if(b===ID.CANDLELIT){set(x,y,z,ID.CANDLE);n++;}else if(b===ID.LAVA){set(x,y,z,ID.OBSIDIAN);n++;burstColor(x+.5,y+1,z+.5,0xcccccc,6);}}
  for(const m of MOBS){const q=m.g.position,d=Math.hypot(q.x-cx,q.y+.5-cy,q.z-cz);if(d<2.8){const l=Math.hypot(q.x-cx,q.z-cz)||1;m.vx+=(q.x-cx)/l*8;m.vz+=(q.z-cz)/l*8;m.vy=4;if(m.K.wailer||m.kind==="imp"||m.kind==="hopper")hitMob(m,4,q.x-cx,q.z-cz,true);}}
  for(let i=0;i<4;i++)burstColor(cx,cy+.3,cz,i%2?0x5ab0ff:0xbfe4ff,8);pop(500,.35,.35);tone(400,120,.25,"sine",.05);return n;}
function balloonTick(dt){for(let i=WBAL.length-1;i>=0;i--){const B=WBAL[i],p=B.m.position;B.life-=dt;B.v.y-=20*dt;const np=p.clone().addScaledVector(B.v,dt),b=get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z));
    const hitM=MOBS.find(m=>Math.hypot(m.g.position.x-np.x,m.g.position.z-np.z)<(m.K.hw||.4)+.2&&np.y>m.g.position.y&&np.y<m.g.position.y+(m.K.h||1));
    if(solid(b)||BL[b].water||BL[b].lava||hitM||B.life<=0||np.y<1){scene.remove(B.m);WBAL.splice(i,1);splash(p.x,p.y,p.z);continue;}p.copy(np);}}
// speed pad: step on it and you zoom off the way you're facing, running twice as fast for a few seconds
function speedTick(dt){if(ME.speedT>0){ME.speedT-=dt;if(Math.random()<dt*15)burstColor(P.x,P.y+.2,P.z,0xffd040,1);}const x=Math.floor(P.x),y=Math.floor(P.y-.1),z=Math.floor(P.z);
  if(!P.ground||P.fly||P.ride||get(x,y,z)!==ID.SPEEDPAD)return;if(!(ME.speedT>2.6)){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);P.vx=fx*13;P.vz=fz*13;if(!(ME.speedT>0))tone(300,1200,.3,"sawtooth",.04);burstColor(P.x,P.y+.3,P.z,0xffd040,8);}ME.speedT=3;}
// pet whistle: calls your tame pets (the ones not told to sit) to your side from up to 96 blocks away
function whistleUse(){swing=1;tone(2200,2600,.25,"sine",.06);setTimeout(()=>tone(2600,2200,.3,"sine",.06),280);let n=0;
  for(const m of MOBS){if(!m.tamed||m.sit||(P.ride&&P.ride.m===m))continue;const q=m.g.position;if(Math.hypot(q.x-P.x,q.z-P.z)>96)continue;const a=Math.random()*6.283;q.set(P.x+Math.cos(a)*1.6,P.y+.2,P.z+Math.sin(a)*1.6);m.vx=m.vz=m.vy=0;burstColor(q.x,q.y+.5,q.z,0xffffff,6);n++;}
  toast(n?`🐾 ${n} pet${n>1?"s":""} came running!`:"🐾 No pets heard you. (Sitting pets stay put.)",1800);return true;}
// glow squid: a squid that glows blue-green, deep in the sea. It drops glow ink sacs — 4 of them and a glass block make a soft glow ink lamp.
function glowTick(dt){for(const m of MOBS){if(m.kind!=="glowsquid"||m.hp<=0)continue;if(Math.random()<dt*3){const p=m.g.position;burstColor(p.x+(Math.random()-.5)*.6,p.y+.3+Math.random()*.8,p.z+(Math.random()-.5)*.6,0x60ffe0,1);}}}
// giant mushrooms: bone meal on a red or brown mushroom grows it into a huge one
function bigShroom(x,y,z){const red=get(x,y,z)===ID.REDMUSHROOM,h=red?4:5;for(let k=1;k<=h+2;k++){const b=get(x,y+k,z);if(b&&!BL[b].plant)return false;}const free=(a,b,c)=>{const q=get(a,b,c);return !q||BL[q].plant||BL[q].leaf;};
  for(let k=0;k<h;k++)set(x,y+k,z,ID.MUSHROOMSTEM);
  if(red){for(let dy=h-2;dy<=h;dy++){const r=dy===h?1:2;for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(dy<h&&Math.abs(dx)<r&&Math.abs(dz)<r)continue;if(dy<h&&Math.abs(dx)===r&&Math.abs(dz)===r)continue;if(free(x+dx,y+dy,z+dz))set(x+dx,y+dy,z+dz,ID.REDMUSHROOMBLOCK);}}}
  else{for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){if(Math.abs(dx)===3&&Math.abs(dz)===3)continue;if(free(x+dx,y+h,z+dz))set(x+dx,y+h,z+dz,ID.BROWNMUSHROOMBLOCK);}}
  return true;}
// hooks
function v33Held(){if(v34Held())return true;const id=heldId(),t=target;if(id===ID.WATERBALLOON)return balloonThrow();if(id===ID.PETWHISTLE)return whistleUse();
  if(id===ID.BONEMEAL&&t&&(t.b===ID.REDMUSHROOM||t.b===ID.BROWNMUSHROOM)&&count(id)>0){swing=1;if(bigShroom(t.x,t.y,t.z)){takeHeld(1);burstColor(t.x+.5,t.y+1,t.z+.5,0x60e060,12);tone(900,1400,.15,"triangle",.06);}else toast("The mushroom needs more room above it to grow big.",1500);return true;}return false;}
function v33Tick(dt){v34Tick(dt);balloonTick(dt);speedTick(dt);glowTick(dt);}
// ---- 2026-12-05 v34: our own ideas (magnifying glass, wind chimes, cannon) and, like the block game, llamas that spit, soft hay-bale landings, dried kelp blocks and tuff ----
// magnifying glass: right-click a creature or a block to learn about it
const TOOLNM={pick:"a pickaxe",axe:"an axe",shovel:"a shovel"};
function magnify(){swing=1;const mh=mobAim();if(mh&&(!target||mh.t<target.t)){const m=mh.m,K=m.K;toast(`🔍 ${m.name||K.name} · ❤️ ${Math.max(0,Math.ceil(m.hp))}/${K.hp}${m.tamed?" · your pet":K.animal?" · wild":" · monster!"}${m.baby>0?" · a baby":""}${K.swim?" · swims":""}${K.fly?" · flies":""}`,2600);return true;}
  const t=target;if(!t){toast(`🔍 You're in the ${DIM?"another world":biome(Math.floor(P.x),Math.floor(P.z))} — look at something to study it.`,2000);return true;}const B=BL[t.b],c=CAT(t.b);
  toast(`🔍 ${B.n} · ${B.hard===Infinity?"can't be broken":B.hard<=.3?"breaks easily":B.hard<2?"fairly soft":"very hard"}${TOOLNM[c]?` · dig it with ${TOOLNM[c]}`:""}${B.light?" · gives light":""}${B.plant?" · a plant":""}`,2600);return true;}
// wind chimes: hang them up and they tinkle in the breeze — more when it rains, lots in a storm
let chimeScan=0,CHIMES=[];const PENTA=[0,2,4,7,9,12,14];
function chimeTick(dt){chimeScan-=dt;if(chimeScan<=0){chimeScan=3;CHIMES=[];const X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);for(let x=X-10;x<=X+10;x++)for(let z=Z-10;z<=Z+10;z++)for(let y=Y-4;y<=Y+6;y++)if(get(x,y,z)===ID.WINDCHIMES&&CHIMES.length<6)CHIMES.push([x,y,z]);}
  const rate=RAIN.storm?2.5:RAIN.on?1.2:.4;for(const [x,y,z] of CHIMES){if(Math.random()<dt*rate){const d=Math.hypot(x-P.x,y-P.y,z-P.z),v=.04*Math.max(.15,1-d/14),f=1046.5*Math.pow(2,PENTA[Math.floor(Math.random()*PENTA.length)]/12);tone(f,f,.9,"sine",v);tone(f*2.01,f*2,.5,"sine",v*.3);}}}
// cannon: stand next to it with gunpowder in your bag and right-click — BOOM, it fires you up and away the way you face, and you float down without getting hurt
function cannonUse(t){if(MODE!=="creative"){const i=ALLI.find(i=>SL[i]&&SL[i].id===ID.GUNPOWDER);if(i===undefined){toast("💥 The cannon needs gunpowder in your bag.",1800);return true;}SL[i].n--;if(!SL[i].n)SL[i]=null;hud();}
  const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);P.x=t.x+.5;P.z=t.z+.5;P.y=t.y+1.05;P.vy=17;ME.cannon={v:[fx*13,fz*13],t:0};P.ground=false;ME.peak=null;
  for(let i=0;i<4;i++)burstColor(t.x+.5,t.y+1.2,t.z+.5,i<2?0xffa020:0x777777,10);pop(200,.8,.9);tone(80,40,.5,"sawtooth",.2);shake=Math.max(shake,.4);swing=1;return true;}
function cannonTick(dt){const C=ME.cannon;if(!C)return;C.t+=dt;ME.peak=null;if((P.ground&&C.t>.2)||P.inWater||P.fly||P.ride||C.t>12){ME.cannon=null;return;}P.vx=C.v[0];P.vz=C.v[1];if(P.vy<-6)P.vy=-6;if(Math.random()<dt*12)burstColor(P.x,P.y+.4,P.z,0xdddddd,1);}
// llamas roam savannas and snowy hills. Hit one and it spits at you! Feed a wild one hay or wheat to tame it (1 in 3); feed tame ones hay to breed them.
const SPITS=[];
function llamaTick(dt){for(const m of MOBS){if(m.kind!=="llama"||m.hp<=0||m.tamed)continue;if(!(m.angry>0)){m.spitT=1;continue;}const p=m.g.position,d=Math.hypot(P.x-p.x,P.z-p.z);m.spitT=(m.spitT||1)-dt;
    if(m.spitT<=0&&d<14&&d>1.5&&!ME.dead&&survival()){m.spitT=2+Math.random();const o=new THREE.Vector3(p.x,p.y+1.6,p.z),v=new THREE.Vector3(P.x,P.y+1.2,P.z).sub(o).normalize().multiplyScalar(14);const s=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.12),new THREE.MeshBasicMaterial({color:0xf2f2e8}));s.position.copy(o);scene.add(s);SPITS.push({s,v,t:2});pop(1800,.12,.15);}}
  for(let i=SPITS.length-1;i>=0;i--){const S2=SPITS[i],q=S2.s.position;S2.t-=dt;S2.v.y-=3*dt;q.addScaledVector(S2.v,dt);let done=S2.t<=0||solid(get(Math.floor(q.x),Math.floor(q.y),Math.floor(q.z)));
    if(!done&&Math.abs(q.x-P.x)<.45&&Math.abs(q.z-P.z)<.45&&q.y>P.y&&q.y<P.y+1.9){done=true;hurtMe(1,S2.v.x,S2.v.z,"A llama spat at you!");burstColor(q.x,q.y,q.z,0xffffff,8);}if(done){scene.remove(S2.s);SPITS.splice(i,1);}}}
function llamaFeed(m,id){if(m.tamed)return false;if(survival())takeHeld(1);swing=1;const p=m.g.position;m.angry=0;if(Math.random()<1/3){m.tamed=true;burstColor(p.x,p.y+1.8,p.z,0xff4080,10);toast("🦙 The llama trusts you now! (Feed tame llamas hay to breed them.)",2400);saveSoon();}else{burstColor(p.x,p.y+1.8,p.z,0x999999,6);toast("🦙 The llama munches… keep trying.",1400);}m.K.say();return true;}
// hooks
function v34Held(){if(v35Held())return true;const id=heldId();if(id===ID.MAGNIFYINGGLASS)return magnify();if(id===ID.HAYBALE||id===ID.WHEAT){const mh=mobAim();if(mh&&mh.m.kind==="llama"&&(!target||mh.t<target.t))return llamaFeed(mh.m,id);}return false;}
function v34Use(t,k){if(v35Use(t,k))return true;if(t.b===ID.CANNON&&!(keys.ShiftLeft||keys.ShiftRight))return cannonUse(t);return false;}
function v34Tick(dt){v35Tick(dt);chimeTick(dt);cannonTick(dt);llamaTick(dt);}
// ---- 2026-12-05 v35: our own ideas (fish trap, snow globe, village finder) and, like the block game, pufferfish, powder snow, suspicious gravel and buried ruins ----
// fish trap: put it in water (at least 2 water blocks touching it). Right-click to set it, come back later and right-click again to collect the fish (up to 4; faster in rain)
function trapUse(t,k){let w=0;for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(BL[get(t.x+a,t.y+b,t.z+c)].water)w++;if(w<2){toast("🐟 A fish trap needs water around it — put it in a pond or the sea.",2000);return true;}
  const now=Date.now(),M=META[k];if(!M||!M.ft){META[k]={ft:now};toast("🐟 Trap set! Come back in a minute or two.",1800);saveSoon();return true;}
  const n=Math.min(4,Math.floor((now-M.ft)/(RAIN.on?30000:45000)));if(!n){toast("🐟 Nothing yet — be patient.",1400);return true;}M.ft=now;give(ID.RAWFISH,n);if(MODE==="creative")addTo(SL,ALLI,{id:ID.RAWFISH,n});
  burstColor(t.x+.5,t.y+1,t.z+.5,0x5ab0ff,10);pop(900,.3,.25);toast(`🐟 You caught ${n} fish!`,1800);saveSoon();return true;}
// snow globe: shake it and it snows around you for 30 seconds — the grass nearby turns snowy
const SNOWF=[];const snowG=new THREE.BoxGeometry(.06,.06,.06),snowM=new THREE.MeshBasicMaterial({color:0xffffff});
function globeUse(){if(DIM){toast("❄️ It won't snow in this world.",1500);return true;}ME.globeT=30;ME.globeN=0;swing=1;tone(1500,1800,.2,"sine",.04);setTimeout(()=>tone(1800,1500,.2,"sine",.04),200);toast("❄️ You shook the snow globe — let it snow!",1800);return true;}
function globeTick(dt){const on=ME.globeT>0;if(on)ME.globeT-=dt;const want=on?90:0;while(SNOWF.length>want)scene.remove(SNOWF.pop());
  while(SNOWF.length<want){const m=new THREE.Mesh(snowG,snowM);m.position.set(P.x+(Math.random()-.5)*20,P.y+2+Math.random()*10,P.z+(Math.random()-.5)*20);scene.add(m);SNOWF.push(m);}
  for(const m of SNOWF){m.position.y-=dt*(1.2+Math.random()*.4);m.position.x+=Math.sin(m.position.y*2)*dt*.3;if(m.position.y<P.y-3){m.position.set(P.x+(Math.random()-.5)*20,P.y+10,P.z+(Math.random()-.5)*20);}}
  if(on&&ME.globeN<40&&Math.random()<dt*3){const x=Math.floor(P.x+(Math.random()-.5)*14),z=Math.floor(P.z+(Math.random()-.5)*14);for(let y=Math.floor(P.y)+4;y>Math.floor(P.y)-5;y--){const b=get(x,y,z);if(!b||BL[b].plant&&b!==ID.TALLGRASS)continue;if(b===ID.GRASS&&(!get(x,y+1,z)||get(x,y+1,z)===ID.TALLGRASS)){set(x,y,z,ID.SNOW);if(get(x,y+1,z)===ID.TALLGRASS)set(x,y+1,z,0);ME.globeN++;}break;}}}
// village finder: while you hold it, the line above the hotbar points to the nearest village
function nearestVillage(){const rx=Math.floor(P.x/REG),rz=Math.floor(P.z/REG);let best=null,bd=1e9;for(let a=rx-4;a<=rx+4;a++)for(let b=rz-4;b<=rz+4;b++){const v=villageIn(a,b);if(!v)continue;const d=Math.hypot(v.cx-P.x,v.cz-P.z);if(d<bd){bd=d;best=v;}}return best;}
function villageText(){if(DIM)return "🏘️ No villages in this world.";const v=nearestVillage();return v?arrowText(v.cx,v.cz,"a village","🏘️"):"🏘️ No villages anywhere near — try travelling further.";}
// pufferfish: in warm seas. Swim too close and it puffs up into a spiky ball — touch it and it stings!
function pufferTick(dt){for(const m of MOBS){if(m.kind!=="puffer"||m.hp<=0)continue;const p=m.g.position,d=Math.hypot(P.x-p.x,P.y+.8-p.y,P.z-p.z);m.puff=Math.max(0,Math.min(1,(m.puff||0)+(d<3.2?dt*3:-dt*.5)));const s=1+m.puff*.9;m.g.scale.set(s,s,s);
    if(m.g.userData.spikes)m.g.userData.spikes.visible=m.puff>.5;m.stingT=(m.stingT||0)-dt;if(m.puff>.7&&d<1.1&&m.stingT<=0&&!ME.dead){m.stingT=1.2;hurtMe(1,P.x-p.x,P.z-p.z,"A pufferfish stung you!");burstColor(p.x,p.y+.3,p.z,0xc0e040,6);}}}
// powder snow: soft snow you sink into. You move slowly in it and start to freeze after a few seconds — unless you wear leather boots.
function inPowder(){const x=Math.floor(P.x),z=Math.floor(P.z);return get(x,Math.floor(P.y+.2),z)===ID.POWDERSNOW||get(x,Math.floor(P.y+1.2),z)===ID.POWDERSNOW;}
const powderBoots=()=>ARM[3]&&ARM[3].id===ID.LEATHERBOOTS;
function powderTick(dt){if(!inPowder()||P.fly||ME.dead){ME.freezeT=0;return;}if(powderBoots())return;P.vy=Math.max(-1.2,Math.min(P.vy,keys.Space?2.2:1));ME.peak=null;ME.freezeT=(ME.freezeT||0)+dt;if(Math.random()<dt*6)burstColor(P.x,P.y+1,P.z,0xdff0ff,1);
  if(ME.freezeT>3){ME.freezeT=1.5;ME.iframe=0;hurtMe(1,undefined,undefined,"You froze in powder snow! (Leather boots keep you warm.)");}}
const powderSlow=()=>inPowder()&&!P.fly&&!powderBoots()?.35:1;
// buried ruins: in forests, taigas and snowy land, the tops of old mud-brick walls poke out of the ground. Brush the suspicious gravel inside to find old things.
function ruinGen(X0,Z0,put){if(h2(X0*.37+11,Z0*.29-7)>.06)return;const cx=X0+4+Math.floor(h2(X0,Z0+1)*8),cz=Z0+4+Math.floor(h2(X0+2,Z0)*8),bio=biome(cx,cz);if(!["forest","snow","plains","cherry"].includes(bio))return;const h=heightAt(cx,cz);if(h<=SEA+1)return;
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const x=cx+dx,z=cz+dz,edge=Math.abs(dx)===3||Math.abs(dz)===3,r=h3(x,h,z);
    if(edge){const top=h+(r<.35?1:r<.6?0:-1);for(let y=h-3;y<=top;y++)put(x,y,z,r<.25?ID.TERRACOTTA:ID.MUDBRICKS);for(let y=top+1;y<=h+2;y++)put(x,y,z,0);}
    else{put(x,h-3,z,ID.MUDBRICKS);put(x,h-2,z,r<.3?ID.SUSPICIOUSGRAVEL:ID.GRAVEL);put(x,h-1,z,ID.DIRT);put(x,h,z,bio==="snow"?ID.SNOW:ID.GRASS);for(let y=h+1;y<=h+2;y++)put(x,y,z,0);}}}
function powderGen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){if(biome(x,z)!=="snow")continue;if(vn(x/9+40,z/9-30)<.72)continue;const h=heightAt(x,z);if(h<=SEA+1)continue;put(x,h,z,ID.POWDERSNOW);}}
// hooks
function v35Held(){if(v36Held())return true;const id=heldId();if(id===ID.SNOWGLOBE)return globeUse();return false;}
function v35Use(t,k){if(v36Use(t,k))return true;if(t.b===ID.FISHTRAP)return trapUse(t,k);return false;}
function v35Tick(dt){v36Tick(dt);globeTick(dt);pufferTick(dt);powderTick(dt);}
// ---- 2026-12-05 v36: our own ideas (leaf blower, sprinkler, paper planes) and, like the block game, the conduit and the chiseled bookshelf ----
// leaf blower: right-click to blow a gust ahead — it clears tall grass, leaf litter, dead bushes and cobwebs, blows out candles and pushes creatures away. In mid-air it gives you a little push backwards!
function blowerUse(){if(ME.blowT>0)return true;ME.blowT=.35;swing=1;const fx=-Math.sin(P.yaw)*Math.cos(P.pitch),fy=Math.sin(P.pitch),fz=-Math.cos(P.yaw)*Math.cos(P.pitch),ex=P.x,ey=P.y+EYE,ez=P.z;let n=0;
  const CLEAR=new Set([ID.TALLGRASS,ID.LEAFLITTER,ID.DEADBUSH,ID.COBWEB]);for(let d=1;d<=6;d++)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const x=Math.floor(ex+fx*d+a*.6*(d/3)),y=Math.floor(ey+fy*d+b*.5*(d/3)),z=Math.floor(ez+fz*d+a*.6*(d/3)*(fx?1:0)),q=get(x,y,z);
    if(CLEAR.has(q)){set(x,y,z,0);burst(x,y,z,q,true);n++;}else if(q===ID.CANDLELIT){set(x,y,z,ID.CANDLE);n++;}}
  for(const m of MOBS){const p=m.g.position,vx=p.x-ex,vz=p.z-ez,d=Math.hypot(vx,vz);if(d>7||d<.1)continue;if((vx*fx+vz*fz)/d<.7)continue;const k=(7-d)/7;m.vx+=fx*10*k;m.vz+=fz*10*k;m.vy=Math.max(m.vy,2.5*k);}
  for(const B of BALLS){const p=B.m.position;if(Math.hypot(p.x-ex,p.z-ez)<7){B.v.x+=fx*8;B.v.z+=fz*8;B.v.y+=2;}}
  if(!P.ground&&!P.fly){P.vx-=fx*6;P.vz-=fz*6;P.vy=Math.max(P.vy,P.vy-fy*6);}
  for(let i=0;i<12;i++){const t=1+Math.random()*5;burstColor(ex+fx*t,ey+fy*t-.3,ez+fz*t,0xe0f0ff,1);}pop(1200,.3,.2);return true;}
// sprinkler: it waters the crops around it (3 blocks each way) every 10 seconds while you're nearby — they grow faster
let sprT=0;
function sprinklerTick(dt){if(ME.blowT>0)ME.blowT-=dt;sprT-=dt;if(sprT>0)return;sprT=10;const X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);let c=0;
  for(let x=X-16;x<=X+16;x++)for(let z=Z-16;z<=Z+16;z++)for(let y=Y-4;y<=Y+4;y++){if(get(x,y,z)!==ID.SPRINKLER||c>=8)continue;c++;
    for(let i=0;i<10;i++)burstColor(x+.5,y+1.2,z+.5,0x7ac8ff,1);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let h=-1;h<=1;h++){const q=get(x+a,y+h,z+b),ci=CROPS.indexOf(q);if(ci>=0&&ci<3&&Math.random()<.35)set(x+a,y+h,z+b,CROPS[ci+1]);}}}
// paper plane: throw it and it glides a long way — walk over it to pick it up again
const PLANES=[];
function planeMesh(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xf8f8f4,side:THREE.DoubleSide}),geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute([0,0,-.3, -.22,0,.22, 0,-.05,.22, 0,0,-.3, .22,0,.22, 0,-.05,.22],3));g.add(new THREE.Mesh(geo,m));return g;}
function planeThrow(){if(!(count(ID.PAPERPLANE)>0))return true;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),g=planeMesh();g.position.set(P.x+fx*.6,P.y+EYE-.1,P.z+fz*.6);g.rotation.y=P.yaw;scene.add(g);
  PLANES.push({g,v:new THREE.Vector3(fx*9,Math.max(-2,Math.sin(P.pitch)*6)+1,fz*9),age:0,landed:false});takeHeld(1);swing=1;pop(2200,.15,.1);return true;}
function planeTick(dt){for(let i=PLANES.length-1;i>=0;i--){const L=PLANES[i],p=L.g.position;L.age+=dt;
    if(!L.landed){L.v.y+=(-1.3-L.v.y)*Math.min(1,dt*1.2);L.v.x*=1-dt*.05;L.v.z*=1-dt*.05;const np=p.clone().addScaledVector(L.v,dt);if(solid(get(Math.floor(np.x),Math.floor(np.y-.05),Math.floor(np.z)))||BL[get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z))].water){L.landed=true;L.g.rotation.z=.2;pop(2600,.05,.05);}else{p.copy(np);L.g.rotation.z=Math.sin(L.age*3)*.25;}}
    if(p.y<-10||(L.age>.8&&Math.hypot(p.x-P.x,p.y-(P.y+.6),p.z-P.z)<1.4)){scene.remove(L.g);PLANES.splice(i,1);if(p.y>=-10){give(ID.PAPERPLANE,1);pop(1800,.05,.1);}}}}
// conduit: put it in water. While you swim within 16 blocks of it you never run out of air, and it zaps underwater monsters close by
let condT=0,CONDS=[];
function conduitTick(dt){condT-=dt;if(condT>0)return;condT=2;CONDS=[];if(!P.inWater&&!(ME.air<10))return;const X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);
  for(let x=X-16;x<=X+16;x++)for(let z=Z-16;z<=Z+16;z++)for(let y=Y-10;y<=Y+10;y++)if(get(x,y,z)===ID.CONDUIT){let w=0;for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(BL[get(x+a,y+b,z+c)].water)w++;if(w>=3)CONDS.push([x,y,z]);}
  if(!CONDS.length)return;ME.air=10;bars();for(const [x,y,z] of CONDS){burstColor(x+.5,y+.5,z+.5,0x60e8ff,4);for(const m of MOBS){if(!(m.K.swimmer||m.K.spine||m.kind==="soggy"))continue;const p=m.g.position;if(Math.hypot(p.x-x,p.y-y,p.z-z)<8){hitMob(m,3,p.x-x,p.z-z,true);burstColor(p.x,p.y+.6,p.z,0x60e8ff,6);tone(1600,2400,.12,"sine",.03);}}}}
// chiseled bookshelf: right-click with a book (or an enchanted book) to slide it in (6 slots), right-click with an empty hand to take the last one out; breaking it gives every book back
const CBOOK=()=>[ID.CHISELEDBOOKSHELF,ID.CHISELEDBOOKSHELFHALF,ID.CHISELEDBOOKSHELFFULL];
function cbookShow(t,M){const n=(M.bk||[]).length;set(t.x,t.y,t.z,n===0?ID.CHISELEDBOOKSHELF:n<=3?ID.CHISELEDBOOKSHELFHALF:ID.CHISELEDBOOKSHELFFULL);}
function cbookUse(t,k){const id=heldId(),M=META[k]||(META[k]={p:[t.x,t.y,t.z]});M.bk=M.bk||[];
  if(id===ID.BOOK||id===ID.ENCHANTEDBOOK){if(M.bk.length>=6){toast("📚 This shelf is full (6 books).",1400);return true;}const s=SL[SEL];M.bk.push(s.e?{id,e:s.e}:{id});if(MODE!=="creative"){s.n--;if(!s.n)SL[SEL]=null;}hud();cbookShow(t,M);pop(700,.1,.25);swing=1;saveSoon();toast(`📚 ${M.bk.length}/6 books`,1000);return true;}
  if(!id){if(!M.bk.length){toast("📚 The shelf is empty — slide in books (right-click holding one).",1800);return true;}const b=M.bk.pop();addTo(SL,ALLI,{id:b.id,n:1,...(b.e?{e:b.e}:{})});hud();cbookShow(t,M);pop(900,.1,.25);swing=1;saveSoon();toast(`📚 ${M.bk.length}/6 books`,1000);return true;}
  return false;}
function cbookBreak(t,k){const M=META[k];if(M&&M.bk&&survival())for(const b of M.bk)addTo(SL,ALLI,{id:b.id,n:1,...(b.e?{e:b.e}:{})});delete META[k];hud();}
// hooks
function v36Held(){if(v38Held())return true;const id=heldId();if(id===ID.LEAFBLOWER)return blowerUse();if(id===ID.PAPERPLANE)return planeThrow();return false;}
function v36Use(t,k){if(v37Use(t,k))return true;if(CBOOK().includes(t.b)&&!(keys.ShiftLeft||keys.ShiftRight))return cbookUse(t,k);return false;}
function v36Break(t,k){v41Break(t);if(CBOOK().includes(t.b))cbookBreak(t,k);}
function v36Tick(dt){v37Tick(dt);sprinklerTick(dt);planeTick(dt);conduitTick(dt);}
// ---- 2026-12-05 v37: our own ideas (tree tap + maple syrup + pancakes, ice cream, bird feeder) and, like the block game, the Dune shambler, bushes and dry grass tufts ----
// tree tap: put it next to a log. Right-click to start it; a minute later right-click holding an empty glass bottle to fill it with maple syrup
const LOGS=()=>[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG];
function tapUse(t,k){const L=LOGS();if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>L.includes(get(t.x+a,t.y,t.z+b)))){toast("🍁 A tree tap has to sit right next to a tree trunk.",1800);return true;}
  const now=Date.now(),M=META[k];if(!M||!M.ts){META[k]={ts:now};toast("🍁 Tapping the tree… come back in a minute with an empty glass bottle.",2200);saveSoon();return true;}
  const left=Math.ceil((M.ts+60000-now)/1000);if(left>0){toast(`🍁 Syrup is dripping… ${left} s to go.`,1400);return true;}
  if(heldId()!==ID.GLASSBOTTLE){toast("🍁 The syrup is ready! Right-click holding an empty glass bottle.",1800);return true;}
  takeHeld(1);give(ID.MAPLESYRUP,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.MAPLESYRUP,n:1});M.ts=now;burstColor(t.x+.5,t.y+.4,t.z+.5,0xc07020,8);pop(700,.2,.2);toast("🍁 A bottle of maple syrup! (Wheat, an egg and syrup make pancakes.)",2200);hud();saveSoon();return true;}
// bird feeder: fill it with seeds (right-click holding seeds, up to 16). By day birds come to visit, eat a seed and leave a feather; right-click with an empty hand to collect the feathers
let feedT=0;
function feederUse(t,k){const M=META[k]||(META[k]={p:[t.x,t.y,t.z],sd:0,fe:0});const id=heldId();
  if(id===ID.SEEDS){const add=Math.min(16-(M.sd||0),MODE==="creative"?16:count(ID.SEEDS));if(add<=0){toast("🐦 The feeder is full of seeds.",1400);return true;}if(MODE!=="creative"){let n=add;for(const i of ALLI){const s=SL[i];if(s&&s.id===ID.SEEDS&&n>0){const k2=Math.min(n,s.n);s.n-=k2;n-=k2;if(!s.n)SL[i]=null;}}}M.sd=(M.sd||0)+add;hud();pop(1500,.1,.2);toast(`🐦 ${M.sd}/16 seeds in the feeder. Birds will come by day.`,1800);saveSoon();return true;}
  if(!id&&M.fe>0){give(ID.FEATHER,M.fe);if(MODE==="creative")addTo(SL,ALLI,{id:ID.FEATHER,n:M.fe});toast(`🪶 You collected ${M.fe} feather${M.fe>1?"s":""}.`,1600);M.fe=0;hud();saveSoon();return true;}
  toast(`🐦 Seeds ${M.sd||0}/16 · feathers ${M.fe||0}${M.fe?" (empty hand to collect)":""}`,1600);return true;}
function feederTick(dt){feedT-=dt;if(feedT>0)return;feedT=15;if(DIM||isNight())return;const pre=WPRE[DIM];
  for(const k in META){const M=META[k];if(!M||M.sd===undefined||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(Math.hypot(x-P.x,z-P.z)>32||!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;
    if(get(x,y,z)!==ID.BIRDFEEDER){delete META[k];continue;}if(!(M.sd>0)||Math.random()<.4)continue;M.sd--;M.fe=Math.min(32,(M.fe||0)+1);
    if(MOBS.filter(m=>m.kind==="parrot"&&Math.hypot(m.g.position.x-x,m.g.position.z-z)<10).length<2){const a=Math.random()*6.283;const b=addMob("parrot",x+.5+Math.cos(a)*2,y+1.5,z+.5+Math.sin(a)*2);b.visitor=60;}
    burstColor(x+.5,y+1,z+.5,0xe8d070,4);tone(2400,3000,.08,"sine",.03);setTimeout(()=>tone(2800,2400,.08,"sine",.03),120);saveSoon();}}
// Dune shamblers: desert Shamblers that don't burn in the sun — and their hits make you hungry
function duneHit(){ME.food=Math.max(0,ME.food-1);bars&&bars();}
// world: bushes in forests and plains, dry grass tufts in deserts, badlands and savannas
function v37Gen(X0,Z0,put){for(let x=X0;x<X0+CS;x++)for(let z=Z0;z<Z0+CS;z++){const r=h2(x*41-9,z*37+5);if(r>.03)continue;const bio=biome(x,z),h=heightAt(x,z);if(h<=SEA)continue;
    if((bio==="forest"||bio==="plains")&&r<.008)put(x,h+1,z,ID.BUSH,"soft");else if((bio==="desert"||bio==="badlands"||bio==="savanna")&&r<.012)put(x,h+1,z,ID.DRYGRASSTUFT,"soft");}}
// hooks
function v37Use(t,k){if(v38Use(t,k))return true;if(t.b===ID.TREETAP)return tapUse(t,k);if(t.b===ID.BIRDFEEDER)return feederUse(t,k);return false;}
function v37Tick(dt){v38Tick(dt);feederTick(dt);for(const m of MOBS){if(m.visitor>0){m.visitor-=dt;if(m.visitor<=0)removeMob(m);}}}
// ---- 2026-12-05 v38: our own ideas (weather vane, party popper) and, like the block game, bubble columns and horse armour ----
// weather vane: right-click it for the forecast
function vaneUse(){const m=Math.round(RAIN.t/60),s=Math.ceil(RAIN.t),when=RAIN.t<90?`about ${s} seconds`:`about ${m} minute${m>1?"s":""}`;swing=1;tone(500,700,.15,"triangle",.03);
  if(DIM){toast("🧭 The vane just spins — there's no weather here.",1800);return true;}toast(RAIN.on?`${RAIN.storm?"⛈ Stormy":"🌧 Rainy"} now — it should clear up in ${when}.`:`☀️ Dry now — rain is coming in ${when}.`,2600);return true;}
// party popper: pop! Confetti everywhere and every creature nearby jumps for joy
function popperUse(){if(!(count(ID.PARTYPOPPER)>0))return true;takeHeld(1);swing=1;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);const C=[0xff4060,0xffd030,0x40c0ff,0x60e060,0xff60e0,0xffffff,0xff9020];
  for(let i=0;i<14;i++)burstColor(P.x+fx*(1+Math.random()*2),P.y+1.6+Math.random(),P.z+fz*(1+Math.random()*2),C[i%C.length],3);pop(3000,.15,.5);tone(400,1600,.25,"square",.05);setTimeout(()=>tone(800,2000,.2,"triangle",.04),150);
  let n=0;for(const m of MOBS){const p=m.g.position;if(Math.hypot(p.x-P.x,p.z-P.z)<10&&(m.K.animal||m.tamed)&&!m.K.swim){for(let j=0;j<3;j++)setTimeout(()=>{if(m.hp>0)m.vy=6;},j*500+Math.random()*200);n++;}}
  toast(`🎉 Pop!${n?` ${n} creature${n>1?"s":""} jumped for joy!`:""}`,1600);return true;}
// bubble columns: in water, soul sand at the bottom pushes you up fast and a magma block pulls you down
function bubbleTick(dt){if(!P.inWater||P.fly||P.ride)return;const x=Math.floor(P.x),z=Math.floor(P.z);let y=Math.floor(P.y+.3),b;for(let k=0;k<20;k++,y--){b=get(x,y,z);if(!BL[b].water)break;}
  if(b===ID.SOULSAND){P.vy=Math.min(7,P.vy+30*dt);ME.peak=null;if(Math.random()<dt*25)burstColor(P.x+(Math.random()-.5)*.6,P.y+Math.random()*1.5,P.z+(Math.random()-.5)*.6,0xcfefff,1);}
  else if(b===ID.MAGMABLOCK){P.vy=Math.max(-5,P.vy-25*dt);if(Math.random()<dt*20)burstColor(P.x+(Math.random()-.5)*.6,P.y+Math.random()*1.5,P.z+(Math.random()-.5)*.6,0x9fbfdf,1);}}
// horse armour: right-click a tame horse with iron, gold or diamond horse armour to put it on (it takes less damage); shears take it off again
const HARM=()=>[0,ID.IRONHORSEARMOUR,ID.GOLDHORSEARMOUR,ID.DIAMONDHORSEARMOUR];
function horseArmor(m,t){m.harm=t;const U=m.g.userData;if(U.harmMk){m.g.remove(U.harmMk);U.harmMk=null;}if(!t)return;const c=[0,0xc8ccd2,0xe8c040,0x5ad8e0][t],g=new THREE.Group(),mt=new THREE.MeshBasicMaterial({color:c});
  const add=(w,h,l,x,y,z,rx)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),mt);b.position.set(x,y,z);if(rx)b.rotation.x=rx;g.add(b);};add(.5,.36,1.26,0,1.12,0);add(.34,.4,.38,0,1.42,-.62,-.45);add(.36,.2,.64,0,1.82,-.9);m.g.add(g);U.harmMk=g;}
function horseArmorUse(m,id){const t=HARM().indexOf(id);if(!m.K.horse||!m.tamed){toast("Only a tame horse can wear horse armour.",1500);return true;}if(m.harm){toast("This horse already wears armour — shears take it off.",1600);return true;}
  if(survival())takeHeld(1);horseArmor(m,t);pop(600,.15,.3);toast(`🐴 Your horse wears ${BL[id].n.toLowerCase()} now.`,1800);saveSoon();return true;}
// hooks
function v38Held(){if(v39Held())return true;const id=heldId();if(id===ID.PARTYPOPPER)return popperUse();const mh=mobAim();if(mh&&(!target||mh.t<target.t)){if(HARM().includes(id)&&id)return horseArmorUse(mh.m,id);if(id===ID.SHEARS&&mh.m.harm){give(HARM()[mh.m.harm],1);if(MODE==="creative")addTo(SL,ALLI,{id:HARM()[mh.m.harm],n:1});horseArmor(mh.m,0);wearHeld();pop(1800,.08,.3);saveSoon();return true;}}return false;}
function v38Use(t,k){if(v40Use(t,k))return true;if(t.b===ID.WEATHERVANE)return vaneUse();return false;}
function v38Tick(dt){v39Tick(dt);bubbleTick(dt);}
// ---- 2026-12-05 v39: our own ideas (gift balloons, bridge kit, snowball launcher) and, like the block game, the Bog archer, copper grates and chiseled copper ----
// gift balloons: now and then by day a balloon carrying a present drifts by high up. Pop it with an arrow or a snowball to get the gift!
const GIFTB=[];let giftT=120;
function giftSpawn(){const a=Math.random()*6.283,r=18+Math.random()*10,g=new THREE.Group(),c=[0xff4060,0x40a0ff,0xffd030,0x60d060,0xc060ff][Math.floor(Math.random()*5)];
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.7,12,10),new THREE.MeshBasicMaterial({color:c}));ball.position.y=1.6;g.add(ball);const str=new THREE.Mesh(new THREE.BoxGeometry(.03,1,.03),new THREE.MeshBasicMaterial({color:0xeeeeee}));str.position.y=.6;g.add(str);
  const box=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,.4),new THREE.MeshBasicMaterial({color:0xe04040}));g.add(box);const rib=new THREE.Mesh(new THREE.BoxGeometry(.42,.1,.42),new THREE.MeshBasicMaterial({color:0xffe060}));g.add(rib);
  g.position.set(P.x+Math.cos(a)*r,P.y+10+Math.random()*4,P.z+Math.sin(a)*r);scene.add(g);const w=Math.random()*6.283;GIFTB.push({g,v:new THREE.Vector3(Math.cos(w)*1.2,0,Math.sin(w)*1.2),t:70});toast("🎈 A gift balloon is drifting by — pop it with an arrow or a snowball!",2600);tone(900,1200,.2,"sine",.04);}
function giftPop(B){const p=B.g.position;scene.remove(B.g);GIFTB.splice(GIFTB.indexOf(B),1);for(let i=0;i<3;i++)burstColor(p.x,p.y+1.6,p.z,[0xff4060,0xffd030,0x40a0ff][i],8);pop(2600,.2,.4);
  const G=[[ID.EMERALD,3],[ID.DIAMOND,1],[ID.GOLDINGOT,3],[ID.CAKE,1],[ID.FIREWORKROCKET,4],[ID.PARTYPOPPER,2],[ID.MAGICBEAN||ID.EMERALD,1],[ID.NAMETAG,1]],[id,n]=G[Math.floor(Math.random()*G.length)];give(id,n);if(MODE==="creative")addTo(SL,ALLI,{id,n});toast(`🎁 You popped a gift balloon: ${n} ${BL[id].n.toLowerCase()}!`,2400);hud();}
function giftTick(dt){giftT-=dt;if(giftT<=0){giftT=150+Math.random()*120;if(!DIM&&!isNight()&&!RAIN.on&&GIFTB.length<2)giftSpawn();}
  for(let i=GIFTB.length-1;i>=0;i--){const B=GIFTB[i],p=B.g.position;B.t-=dt;p.addScaledVector(B.v,dt);p.y+=Math.sin(performance.now()/700+i)*dt*.3;B.g.rotation.y+=dt*.4;if(B.t<=0||DIM){scene.remove(B.g);GIFTB.splice(i,1);continue;}
    const hit=q=>Math.hypot(q.x-p.x,q.y-(p.y+1.6),q.z-p.z)<.95||Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<.5;if(ARROWS.some(a=>a.mine&&a.t>0&&hit(a.m.position))||THROWN.some(T2=>T2.kind==="snow"&&hit(T2.m.position)))giftPop(B);}}
// bridge kit: stand at the edge of a gap or water, face across and right-click — a plank bridge with rails builds itself until it reaches land (up to 24 blocks)
function bridgeUse(){const e=[[0,-1],[1,0],[0,1],[-1,0]],a=((Math.round(-P.yaw/(Math.PI/2))%4)+4)%4,[dx,dz]=e[a],y=Math.floor(P.y)-1;let x=Math.floor(P.x),z=Math.floor(P.z),n=0,land=false;
  for(let d=1;d<=24;d++){x+=dx;z+=dz;const b=get(x,y,z);if(solid(b)&&!BL[b].leaf){if(d>1){land=true;break;}continue;}if(BL[b].lava){break;}set(x,y,z,ID.PLANKS);for(const s of [-1,1]){const fx=x+dz*s,fz=z+dx*s;if(!solid(get(fx,y+1,fz)))set(fx,y+1,fz,ID.OAKFENCE);if(!solid(get(fx,y,fz)))set(fx,y,fz,ID.PLANKS);}if(!solid(get(x,y+1,z))||BL[get(x,y+1,z)].water)set(x,y+1,z,0);n++;}
  if(!n){toast("🌉 Stand at the edge of a gap or water and face across it.",1800);return true;}takeHeld(1);swing=1;pop(500,.5,.3);tone(200,300,.3,"triangle",.04);toast(`🌉 A ${n}-block bridge${land?" reaches the other side!":" — it ran out before reaching land."}`,2200);saveSoon();return true;}
// snowball launcher: right-click fires a burst of 5 snowballs (from your bag)
function launcherUse(){if(ME.snowBurst>0)return true;let n=MODE==="creative"?5:Math.min(5,ammoCount(ID.SNOWBALL));if(!n){toast("❄️ The launcher needs snowballs in your bag.",1500);return true;}ME.snowBurst=n;
  for(let i=0;i<n;i++)setTimeout(()=>{if(ME.dead)return;const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch)+(Math.random()-.5)*.08,Math.sin(P.pitch)+.08,-Math.cos(P.yaw)*Math.cos(P.pitch)+(Math.random()-.5)*.08);throwIt("snow",new THREE.Vector3(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.5),null,d,null);
    if(MODE!=="creative"){ammoTake(ID.SNOWBALL);hud();}pop(1400,.06,.15);ME.snowBurst--;},i*110);swing=1;return true;}
// Bog archers: swamp archers whose arrows poison you (they don't burn in the sun under the swamp trees)
function bogArrow(){const a=ARROWS[ARROWS.length-1];if(a){a.poison=true;a.m.material=new THREE.MeshBasicMaterial({color:0x5a9a3a});}}
function bogPoison(){if(!survival())return;ME.fx=ME.fx||{};ME.fx.poison=Math.max(ME.fx.poison||0,4);if(typeof fxHud==="function")fxHud();}
// hooks
function v39Held(){if(v40Held())return true;const id=heldId();if(id===ID.BRIDGEKIT&&count(id)>0)return bridgeUse();if(id===ID.SNOWBALLLAUNCHER)return launcherUse();return false;}
function v39Tick(dt){v40Tick(dt);giftTick(dt);}
// ---- 2026-12-05 v40: our own ideas (wishing well, marshmallows, hot cocoa, lucky clovers) and, like the block game, stripped logs, cocoa beans + cookies, glow lichen ----
// wishing well: right-click it holding an emerald, gold ingot or diamond to toss it in and make a wish
let wishT=0;
function wishUse(t){const id=heldId(),coins=[ID.EMERALD,ID.GOLDINGOT,ID.DIAMOND];if(!coins.includes(id)){toast("⛲ Toss in an emerald, a gold ingot or a diamond and make a wish!",2000);return true;}
  if(wishT>0){toast(`⛲ The well is still granting your last wish — try again in ${Math.ceil(wishT)} s.`,1600);return true;}wishT=8;takeHeld(1);
  const W=[["heal","💖 Your wish: you feel completely healthy and full!",()=>{ME.hp=20;ME.food=20;bars();}],
    ["day","🌅 Your wish: the sun comes up!",()=>{clock=.02;}],["clear","☀️ Your wish: the clouds roll away!",()=>{RAIN.on=false;RAIN.storm=false;RAIN.t=600;}],
    ["swift","💨 Your wish: super speed for a while!",()=>{ME.fx=ME.fx||{};ME.fx.swift=90;fxHud();}],["luck","🍀 Your wish: good luck — ores give more for 2 minutes!",()=>{ME.fx=ME.fx||{};ME.fx.luck=120;fxHud();}],
    ["xp","✨ Your wish: a shower of experience!",()=>{addXp(15,t.x+.5,t.y+1,t.z+.5);}],
    ["gift","🎁 Your wish: a present floats up out of the water!",()=>{const G=[[ID.DIAMOND,2],[ID.EMERALD,4],[ID.CAKE,1],[ID.COOKIE,8],[ID.HOTCOCOA,2],[ID.LUCKYCLOVER,1],[ID.NAMETAG,1]],[g,n]=G[Math.floor(Math.random()*G.length)];give(g,n);if(MODE==="creative")addTo(SL,ALLI,{id:g,n});}]];
  let pool=W;if(!isNight())pool=pool.filter(w=>w[0]!=="day");if(!RAIN.on)pool=pool.filter(w=>w[0]!=="clear");if(id===ID.DIAMOND)pool=pool.filter(w=>w[0]==="gift"||w[0]==="luck");
  const w=pool[Math.floor(Math.random()*pool.length)];w[2]();ME.lastWish=w[0];for(let i=0;i<3;i++)burstColor(t.x+.5,t.y+1.1,t.z+.5,[0xffe060,0x80d0ff,0xffffff][i],8);
  tone(1200,1600,.15,"sine",.05);setTimeout(()=>tone(1500,2100,.2,"sine",.05),140);setTimeout(()=>tone(1800,2600,.3,"sine",.04),300);toast(w[1],2600);hud();saveSoon();return true;}
// stripped logs: right-click a log with an axe to peel its bark off
const STRIP=()=>({[ID.LOG]:ID.STRIPPEDLOG,[ID.BIRCHLOG]:ID.STRIPPEDBIRCHLOG,[ID.SPRUCELOG]:ID.STRIPPEDSPRUCELOG});
function stripUse(t){const to=STRIP()[t.b];set(t.x,t.y,t.z,to);wearHeld();swing=1;pop(700,.12,.25);burst(t.x,t.y,t.z,t.b,true);saveSoon();return true;}
// little extra drops: cocoa beans from jungle leaves, a rare lucky clover in tall grass
function v40Drop(t){if(t.b===ID.JUNGLELEAVES&&Math.random()<.12)give(ID.COCOABEANS,1+(Math.random()<.3?1:0));if(t.b===ID.TALLGRASS&&Math.random()<.04){give(ID.LUCKYCLOVER,1);toast("🍀 You found a four-leaf lucky clover!",2000);}}
function luckBonus(){return ME.fx&&ME.fx.luck>0?2:0;}
// treats with a bonus
function v40Eat(id){v41Eat(id);ME.fx=ME.fx||{};if(id===ID.TOASTEDMARSHMALLOW){ME.fx.regen=Math.max(ME.fx.regen||0,8);fxHud();}
  if(id===ID.HOTCOCOA){give(ID.GLASSBOTTLE,1);delete ME.fx.slow;ME.fx.regen=Math.max(ME.fx.regen||0,16);ME.frozen=0;fxHud();toast("☕ Warm and cosy!",1400);}}
function cloverUse(){takeHeld(1);ME.fx=ME.fx||{};ME.fx.luck=180;fxHud();pop(2400,.2,.25);tone(900,1500,.25,"sine",.05);toast("🍀 Lucky! For 3 minutes, ores give extra.",2200);return true;}
// glow lichen: soft glowing patches on cave floors deep underground
function v40Gen(X0,Z0,d){for(let x=0;x<CS;x++)for(let z=0;z<CS;z++){if(h2((X0+x)*13+7,(Z0+z)*17-3)>.09)continue;
    for(let y=4;y<44;y++){const k=I(x,y,z);if(d[k]||!d[I(x,y-1,z)])continue;const b=d[I(x,y-1,z)];if(b!==ID.STONE&&b!==ID.TUFF&&b!==ID.ANDESITE&&b!==ID.DIORITE&&b!==ID.GRANITE)continue;if(d[I(x,y+1,z)]===0&&d[I(x,y+2,z)]===0&&h2(x+X0+y,z+Z0-y)<.5){d[k]=ID.GLOWLICHEN;break;}}}}
// hooks
function v40Held(){if(v42Held())return true;const id=heldId();if(id===ID.LUCKYCLOVER)return cloverUse();return false;}
function v40Use(t,k){if(v42Use(t,k))return true;if(t.b===ID.WISHINGWELL)return wishUse(t);const it=BL[heldId()]||{};if(it.tool==="axe"&&STRIP()[t.b])return stripUse(t);return false;}
function v40Tick(dt){v41Tick(dt);if(wishT>0)wishT-=dt;}
// ---- 2026-12-05 v41: our own ideas (piñata, umbrella, picnic blanket) and, like the block game, concrete powder → concrete, soul torches, spore blossoms ----
// piñata: knock it down and it bursts with sweets and surprises
function pinataBurst(t){const x=t.x+.5,y=t.y+.5,z=t.z+.5;for(let i=0;i<5;i++)burstColor(x,y,z,[0xff4090,0xffc020,0x30c0ff,0x60d060,0xb060ff][i],10);pop(2000,.25,.4);tone(700,1400,.15,"square",.04);
  const G=[[ID.CANDY,3+Math.floor(Math.random()*4)]];const X=[[ID.EMERALD,2],[ID.COOKIE,4],[ID.GOLDINGOT,2],[ID.FIREWORKROCKET,3],[ID.PARTYPOPPER,2],[ID.DIAMOND,1],[ID.LUCKYCLOVER,1]];for(let i=0;i<2;i++)G.push(X[Math.floor(Math.random()*X.length)]);
  for(const [id,n] of G){give(id,n);if(MODE==="creative")addTo(SL,ALLI,{id,n});}toast("🪅 The piñata burst: "+G.map(([id,n])=>n+" "+BL[id].n.toLowerCase()).join(", ")+"!",2600);}
// umbrella: hold it to float down gently (no fall damage) and stay dry
function umbrellaTick(dt){if(heldId()!==ID.UMBRELLA||P.fly||P.ground||P.inWater)return;if(P.vy<-2.2){P.vy=-2.2;ME.peak=null;}}
// picnic blanket: food eaten while sitting on a blanket fills you more
function onBlanket(){return [-.05,.3].some(d=>get(Math.floor(P.x),Math.floor(P.y+d),Math.floor(P.z))===ID.PICNICBLANKET);}
function v41Eat(id){v43Eat(id);if(id===ID.CANDY){ME.fx=ME.fx||{};ME.fx.swift=Math.max(ME.fx.swift||0,10);fxHud();}if(onBlanket()&&BL[id].food){ME.food=Math.min(20,ME.food+3);ME.sat=(ME.sat||0)+2;bars();toast("🧺 A picnic! Food fills you up more on a blanket.",1600);}}
// concrete powder hardens into concrete when it touches water
const CPOW=()=>Object.fromEntries(["White","Red","Blue","Yellow","Green","Black"].map(c=>[ID[c.toUpperCase()+"CONCRETEPOWDER"],ID[c.toUpperCase()+"CONCRETE"]]));let concT=0;
function wetNear(x,y,z){for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const n=get(x+a,y+b,z+c);if(n&&BL[n].water&&!BL[n].lava)return true;}return false;}
function concreteTick(dt){concT-=dt;if(concT>0)return;concT=.5;const M=CPOW(),X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);let n=0;
  for(let x=X-7;x<=X+7;x++)for(let z=Z-7;z<=Z+7;z++)for(let y=Math.max(1,Y-6);y<=Math.min(CH-2,Y+6);y++){const b=get(x,y,z);if(M[b]&&wetNear(x,y,z)){set(x,y,z,M[b]);n++;if(n<4)burstColor(x+.5,y+1,z+.5,0xe0f0ff,4);}}if(n){pop(3000,.1,.15);saveSoon();}}
// spore blossoms: drip little green spores from cave ceilings
function sporeTick(dt){if(Math.random()>dt*1.5)return;const cx=Math.floor(P.x/CS),cz=Math.floor(P.z/CS);for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++){const ch=CHUNKS.get(ck(a,b));if(!ch||!ch.lights)continue;
  for(const L of ch.lights)if(get(L[0],L[1],L[2])===ID.SPOREBLOSSOM&&Math.random()<.4){const m=new THREE.Mesh(bitG,new THREE.MeshBasicMaterial({color:0x80e060,transparent:true,opacity:.8}));m.scale.setScalar(.45);m.position.set(L[0]+.2+Math.random()*.6,L[1]+.9,L[2]+.2+Math.random()*.6);scene.add(m);SPORES.push({m,t:4});}}}
const SPORES=[];function sporeMove(dt){for(let i=SPORES.length-1;i>=0;i--){const q=SPORES[i];q.t-=dt;q.m.position.y-=dt*.9;q.m.position.x+=Math.sin(q.t*3)*dt*.15;{const gb=get(Math.floor(q.m.position.x),Math.floor(q.m.position.y),Math.floor(q.m.position.z));if(q.t<=0||(gb!==ID.SPOREBLOSSOM&&solid(gb))){scene.remove(q.m);SPORES.splice(i,1);}}}}
function v41Gen(X0,Z0,d){for(let x=0;x<CS;x++)for(let z=0;z<CS;z++){if(h2((X0+x)*7-11,(Z0+z)*19+5)>.03)continue;
    for(let y=8;y<46;y++){const k=I(x,y,z);if(d[k]||d[I(x,y-1,z)]||d[I(x,y-2,z)])continue;const up=d[I(x,y+1,z)];if(up===ID.STONE||up===ID.DIORITE||up===ID.ANDESITE||up===ID.GRANITE||up===ID.TUFF){d[k]=ID.SPOREBLOSSOM;break;}}}}
// hooks
function v41Break(t){v42Break(t);if(t.b===ID.PINATA)pinataBurst(t);}
function v41Tick(dt){v42Tick(dt);umbrellaTick(dt);concreteTick(dt);sporeTick(dt);sporeMove(dt);}
// ---- 2026-12-06 v42: our own ideas (fortune orb, blender smoothies, chalk arrows) and, like the block game, stonemites in infested stone and the daylight sensor ----
// fortune orb: shake it (right-click) for an answer to any yes/no question
const ORB=["Yes, definitely!","No way!","Ask again after a snack.","The stars say yes.","Hmm… maybe.","Absolutely not.","It is certain.","Try again tomorrow.","Only if you're brave!","Signs point to yes.","My sources say no.","Ask a villager."];
function orbUse(){if(ME.orbT>0)return true;ME.orbT=1.2;swing=1;tone(300,900,.4,"sine",.04);setTimeout(()=>{toast("🔮 "+ORB[Math.floor(Math.random()*ORB.length)],2600);tone(1200,800,.25,"triangle",.04);},500);return true;}
// blender: right-click it holding fruit (with an empty glass bottle in your bag) for a smoothie
const FRUIT=()=>[ID.APPLE,ID.MELONSLICE,ID.GLOWBERRIES,ID.THORNBERRIES,ID.SKYFRUIT].filter(Boolean);
function blendUse(t){const id=heldId();if(!FRUIT().includes(id)){toast("🥤 Hold an apple, melon slice or berries and right-click the blender.",2000);return true;}
  if(MODE!=="creative"&&count(ID.GLASSBOTTLE)<1){toast("🥤 You need an empty glass bottle in your bag for the smoothie.",1800);return true;}
  takeHeld(1);if(MODE!=="creative"){const j=ALLI.find(j=>SL[j]&&SL[j].id===ID.GLASSBOTTLE);if(j!==undefined){SL[j].n--;if(!SL[j].n)SL[j]=null;}}give(ID.SMOOTHIE,1);if(MODE==="creative")addTo(SL,ALLI,{id:ID.SMOOTHIE,n:1});
  for(let i=0;i<8;i++)setTimeout(()=>pop(300+Math.random()*200,.08,.15),i*60);burstColor(t.x+.5,t.y+.7,t.z+.5,0xff6090,8);toast("🥤 Whirrr! A fresh smoothie.",1500);hud();saveSoon();return true;}
// chalk: right-click the top of a block to draw an arrow pointing the way you face (great for marking the way home in caves)
function chalkUse(){if(!target||target.n[1]!==1)return false;const x=target.x,y=target.y+1,z=target.z;if(get(x,y,z)&&!BL[get(x,y,z)].plant)return false;if(!solid(target.b))return false;
  const a=((Math.round(-P.yaw/(Math.PI/2))%4)+4)%4;set(x,y,z,[ID.CHALKARROWN,ID.CHALKARROWE,ID.CHALKARROWS,ID.CHALKARROWW][a]);takeHeld(1);swing=1;pop(5000,.08,.1);saveSoon();return true;}
// stonemites: tiny stone bugs hiding inside infested stone deep underground — they pop out (and call friends) when you mine it
function infestBreak(t){const n=1+(Math.random()<.4?1:0);for(let i=0;i<n;i++)addMob("stonemite",t.x+.5,t.y,t.z+.5);toast("🪨 Stonemites! That stone was full of little bugs.",1800);pop(4000,.3,.15);}
function v42Gen(X0,Z0,d){for(let x=0;x<CS;x++)for(let z=0;z<CS;z++){if(h2((X0+x)*23+1,(Z0+z)*29-13)>.015)continue;const y0=12+Math.floor(h2(X0+x,Z0+z+7)*30);for(let y=y0;y<y0+3;y++)if(d[I(x,y,z)]===ID.STONE)d[I(x,y,z)]=ID.INFESTEDSTONE;}}
// daylight sensor: gives a redstone signal while the sun is up (right-click: night mode — on at night instead)
let dsT=0;function dsensorTick(dt){dsT-=dt;if(dsT>0)return;dsT=1;const day=dayLight()>.5&&!DIM,X=Math.floor(P.x),Y=Math.floor(P.y),Z=Math.floor(P.z);
  for(let x=X-20;x<=X+20;x++)for(let z=Z-20;z<=Z+20;z++)for(let y=Math.max(1,Y-12);y<=Math.min(CH-1,Y+12);y++){const b=get(x,y,z);if(b!==ID.DAYLIGHTSENSOR&&b!==ID.DAYLIGHTSENSORON)continue;
    const inv=!!(META[pk(x,y,z)]&&META[pk(x,y,z)].inv),want=(day!==inv)?ID.DAYLIGHTSENSORON:ID.DAYLIGHTSENSOR;if(b!==want){const m=META[pk(x,y,z)];set(x,y,z,want);if(m)META[pk(x,y,z)]=m;}}}
function dsensorUse(t,k){const M=META[k]||(META[k]={});M.inv=!M.inv;dsT=0;toast(M.inv?"🌙 Night mode: the sensor turns on when it gets dark.":"☀️ Day mode: the sensor turns on in sunlight.",1800);pop(900,.05,.3);saveSoon();return true;}
// hooks
function v42Held(){if(v43Held())return true;const id=heldId();if(id===ID.FORTUNEORB)return orbUse();if(id===ID.CHALK)return chalkUse();return false;}
function v42Use(t,k){if(v45Use(t))return true;if(t.b===ID.BLENDER)return blendUse(t);if(t.b===ID.DAYLIGHTSENSOR||t.b===ID.DAYLIGHTSENSORON)return dsensorUse(t,k);return false;}
function v42Break(t){vegBreak(t);if(t.b===ID.INFESTEDSTONE&&survival())infestBreak(t);}
function v42Tick(dt){v43Tick(dt);villGolemTick(dt);if(ME.orbT>0)ME.orbT-=dt;dsensorTick(dt);}
// ---- 2026-12-12 v48 (Barbara: "add guns, elemental and monsters, dinosaurs, more mods"): elemental blasters (fire, frost, storm, tide), elemental monsters that drop their cores, dinosaurs (trike, bronto, ptero; raptors and the Rex at night), five more mods ----
const BLASTERS=()=>({[ID.FIREBLASTER]:{el:"fire",col:0xff6a10,dmg:5,cd:.35,sp:34},[ID.FROSTBLASTER]:{el:"frost",col:0x80d8ff,dmg:3,cd:.35,sp:34},[ID.STORMBLASTER]:{el:"storm",col:0xfff060,dmg:6,cd:.8,sp:60},[ID.TIDEBLASTER]:{el:"tide",col:0x30a0ff,dmg:2,cd:.3,sp:30}});
const EBOLTS=[];const boltG=new THREE.BoxGeometry(.14,.14,.14);
function blastUse(id){const B=BLASTERS()[id];if(!B)return false;if(!MOD("elemental")){toast("🔥 Blasters need the Elemental mod — press Esc → 🧩 Mods and turn it on.",2200);return true;}if(ME.blastT>0)return true;const sup=MOD("superblast");ME.blastT=sup?.08:B.cd;
  const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),m=new THREE.Mesh(boltG,new THREE.MeshBasicMaterial({color:B.col}));
  m.position.set(P.x,P.y+EYE-.2,P.z).addScaledVector(d,1.2);scene.add(m);EBOLTS.push({m,v:d.multiplyScalar(B.sp),life:1.6,B,dmg:B.dmg*(sup?2:1),tr:0});swing=1;
  ({fire:()=>tone(300,120,.18,"sawtooth",.06),frost:()=>tone(1400,900,.2,"triangle",.05),storm:()=>{tone(90,40,.35,"sawtooth",.09);pop(3000,.15,.2);},tide:()=>pop(500,.2,.25)})[B.el]();return true;}
function boltTick(dt){if(ME.blastT>0)ME.blastT-=dt;
  for(let i=EBOLTS.length-1;i>=0;i--){const b=EBOLTS[i],p=b.m.position;b.life-=dt;let done=b.life<=0;b.m.rotation.x+=dt*9;b.m.rotation.y+=dt*7;
    b.tr-=dt;if(b.tr<=0){b.tr=.03;burstColor(p.x,p.y,p.z,b.B.col,1);}
    const n=Math.max(1,Math.ceil(b.v.length()*dt/.3));for(let s=0;s<n&&!done;s++){const np=p.clone().addScaledVector(b.v,dt/n);
      const hm=MOBS.find(m=>!m.tamed&&!m.keep&&m.hp>0&&Math.abs(m.g.position.x-np.x)<(m.K.hw||.4)+.2&&Math.abs(m.g.position.z-np.z)<(m.K.hw||.4)+.2&&np.y>m.g.position.y-.1&&np.y<m.g.position.y+(m.K.h||1)+.1);
      if(hm){boltMob(b,hm);done=true;break;}const bx=Math.floor(np.x),by=Math.floor(np.y),bz=Math.floor(np.z),bb=get(bx,by,bz);
      if(bb&&(solid(bb)||BL[bb].water||BL[bb].lava)){boltBlock(b,bx,by,bz,bb,p);done=true;break;}if(np.y<1){done=true;break;}p.copy(np);}
    if(done){burstColor(p.x,p.y,p.z,b.B.col,10);scene.remove(b.m);b.m.material.dispose();EBOLTS.splice(i,1);}}}
function boltMob(b,m){const el=b.B.el,p=m.g.position;if(m.K.elem===el){burstColor(p.x,p.y+1,p.z,b.B.col,6);toast(`That ${m.K.name.toLowerCase()} is made of ${el} — try another blaster!`,1500);return;}
  if(el==="fire")m.fireT=4;if(el==="frost"){m.iceT=5;burstColor(p.x,p.y+m.K.h/2,p.z,0xd0f4ff,12);}
  if(el==="tide"){const l=Math.hypot(b.v.x,b.v.z)||1;hitMob(m,b.dmg,b.v.x,b.v.z);if(MOBS.includes(m)){m.pushT=.5;m.pushV=[b.v.x/l*13,b.v.z/l*13];m.vy=6;burstColor(p.x,p.y+.6,p.z,0x9ae0ff,12);}if(m.fireT)m.fireT=0;return;}
  hitMob(m,b.dmg,b.v.x,b.v.z);
  if(el==="storm"){let from=p.clone(),hit=new Set([m]);for(let k=0;k<2;k++){const nx=MOBS.filter(o=>!hit.has(o)&&!o.tamed&&!o.keep&&o.hp>0&&o.g.position.distanceTo(from)<6).sort((a,c)=>a.g.position.distanceTo(from)-c.g.position.distanceTo(from))[0];if(!nx)break;hit.add(nx);
    zapLine(from.x,from.y+.8,from.z,nx.g.position.x,nx.g.position.y+.8,nx.g.position.z);from=nx.g.position.clone();hitMob(nx,Math.ceil(b.dmg/2),nx.g.position.x-p.x,nx.g.position.z-p.z);}}}
function boltBlock(b,x,y,z,bb,p){const el=b.B.el,up=get(x,y+1,z);
  if(el==="frost"){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const yy of [y,y+1,y-1]){const c=get(x+dx,yy,z+dz);if(c===ID.WATER&&!BL[get(x+dx,yy+1,z+dz)].water)set(x+dx,yy,z+dz,ID.ICE);else if(c===ID.LAVA)set(x+dx,yy,z+dz,ID.OBSIDIAN);}}
  else if(el==="fire"){if(bb===ID.ICE)set(x,y,z,ID.WATER);else if(bb===ID.SNOW)set(x,y,z,0);else if(up===ID.SNOW)set(x,y+1,z,0);burstColor(p.x,p.y,p.z,0xffb040,8);}
  else if(el==="tide"){if(bb===ID.LAVA)set(x,y,z,ID.COBBLESTONE);for(let i=FIRE.length-1;i>=0;i--){const f=FIRE[i];if(f&&f.m&&f.m.position.distanceTo(p)<2.5){scene.remove(f.m);FIRE.splice(i,1);}}}
  else if(el==="storm"){zapLine(p.x,p.y+6,p.z,p.x,p.y,p.z);}}
const ZAPS=[];
function zapLine(x1,y1,z1,x2,y2,z2){const pts=[];const n=6;for(let i=0;i<=n;i++){const t=i/n,j=i&&i<n?.35:0;pts.push(new THREE.Vector3(x1+(x2-x1)*t+(Math.random()-.5)*j,y1+(y2-y1)*t+(Math.random()-.5)*j,z1+(z2-z1)*t+(Math.random()-.5)*j));}
  const L=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xfff6a0}));scene.add(L);ZAPS.push({L,t:.18});}
function zapTick(dt){for(let i=ZAPS.length-1;i>=0;i--){ZAPS[i].t-=dt;if(ZAPS[i].t<=0){scene.remove(ZAPS[i].L);ZAPS[i].L.geometry.dispose();ZAPS.splice(i,1);}}}
// elemental monsters: when one hits you, its element does something too
function elemHit(el){if(el==="fire"){if(!(ME.fx&&ME.fx.fireres>0)){ME.burnT=3;}}else if(el==="frost"){ME.fx=ME.fx||{};ME.fx.slow=Math.max(ME.fx.slow||0,4);fxHud();}else if(el==="storm"){P.vy=Math.max(P.vy,9);zapLine(P.x,P.y+5,P.z,P.x,P.y+1,P.z);}else if(el==="tide"){P.vx*=2.2;P.vz*=2.2;}}
let burnTick=0;
function meBurn(dt){if(!(ME.burnT>0))return;ME.burnT-=dt;if(P.inWater){ME.burnT=0;return;}if(Math.random()<dt*14)burstColor(P.x,P.y+.5+Math.random(),P.z,0xff7010,1);burnTick-=dt;if(burnTick<=0){burnTick=1;ME.iframe=0;hurtMe(1,undefined,undefined,"You were burnt by an Ember elemental.");}}
const ELEMS={fire:"ember",frost:"frostling",storm:"stormcaller",tide:"tidewalker"};
let elemT=0,dinoT=0;
function elemSpawn(){if((!DIM&&!isNight())||!MOD("elemental"))for(const m of MOBS.filter(m=>m.K.elem)){const q=m.g.position;burstColor(q.x,q.y+1,q.z,0xffffff,10);removeMob(m);}   // they fade away in the morning
  if(!MOD("elemental")||!MONSTERS||!survival()||DIM||!isNight())return;if(MOBS.filter(m=>m.K.elem).length>=3||Math.random()>.35)return;
  const a=Math.random()*6.283,r=18+Math.random()*16,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);if(!t||BL[t.b].leaf||nearLight(x,t.y+1,z,9)||nearVillage(x,z,30))return;
  const bio=biome(x,z);let el=bio==="desert"||bio==="badlands"||bio==="savanna"?"fire":bio==="snow"?"frost":bio==="swamp"||t.y<=SEA+1?"tide":RAIN.on?"storm":["fire","frost","storm","tide"][Math.floor(Math.random()*4)];
  if(BL[t.b].water){if(el!=="tide")return;}const k=ELEMS[el];if(mobHit(x+.5,t.y+1,z+.5,KINDS[k].hw,KINDS[k].h))return;addMob(k,x+.5,t.y+1,z+.5);}
const DINO_DAY=["trike","trike","bronto","ptero","ptero"],DINOS=["trike","bronto","ptero","raptor","rex"];
function dinoSpawn(){if(DIM)return;const world=MOD("dinoworld"),cap=world?10:4;if(MOBS.filter(m=>DINOS.includes(m.kind)).length>=cap||Math.random()>(world?.8:.3))return;
  const a=Math.random()*6.283,r=24+Math.random()*24,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),bio=biome(x,z);if(!world&&bio!=="jungle"&&bio!=="savanna")return;const t=topAt(x,z);if(!t||BL[t.b].water||BL[t.b].leaf)return;
  let kind=DINO_DAY[Math.floor(Math.random()*DINO_DAY.length)];if(isNight()&&MONSTERS&&survival()&&!nearLight(x,t.y+1,z,9)&&Math.random()<.6)kind=Math.random()<(world?.3:.15)?"rex":"raptor";if(world&&!isNight()&&MONSTERS&&survival()&&Math.random()<.3)kind=Math.random()<.25?"rex":"raptor";
  if(kind==="rex"&&MOBS.some(m=>m.kind==="rex"))kind="raptor";const n=kind==="raptor"?2+Math.floor(Math.random()*2):kind==="ptero"?1+Math.floor(Math.random()*2):1;
  for(let i=0;i<n;i++){const xx=x+.5+i*1.2,yy=t.y+1+(kind==="ptero"?8+Math.random()*6:0);if(kind!=="ptero"&&mobHit(xx,yy,z+.5,KINDS[kind].hw,KINDS[kind].h))continue;addMob(kind,xx,yy,z+.5);}}
// pterosaurs glide in big lazy circles high up
function pteroStep(dt){for(const m of MOBS){if(m.kind!=="ptero")continue;const p=m.g.position;
  if(m.sw&&!(m.flee>0)){const dx=P.x-p.x,dz=P.z-p.z,dy=P.y+1-p.y,l=Math.hypot(dx,dz)||1;m.swT-=dt;
    if(m.sw==="cry"){m.wx=m.wz=0;m.wy=1;if(Math.random()<dt*15)burstColor(p.x,p.y+.8,p.z,0xff3020,1);if(m.swT<=0){m.sw="dive";m.swT=2.4;}continue;}
    if(m.sw==="dive"){m.wx=dx/l*10;m.wz=dz/l*10;m.wy=Math.max(-12,Math.min(4,dy*3));if(l<1.4&&Math.abs(dy)<1.8&&!ME.dead){hurtMe(3,dx,dz,"A ptero swooped down and pecked you! (A screech and a red flash means it's coming.)");P.vy=Math.max(P.vy,6);P.vx+=dx/l*6;P.vz+=dz/l*6;m.sw="up";m.swT=2;}else if(m.swT<=0){m.sw="up";m.swT=2;}continue;}
    if(m.sw==="up"){m.wx=-dx/l*4;m.wz=-dz/l*4;m.wy=5;if(m.swT<=0)m.sw=null;continue;}}
  m.swCd=(m.swCd===undefined?6+Math.random()*8:m.swCd)-dt;if(m.swCd<=0&&!(m.flee>0)&&MONSTERS&&survival()&&!ME.dead){m.swCd=10+Math.random()*10;if(Math.hypot(P.x-p.x,P.z-p.z)<24){m.sw="cry";m.swT=.8;tone(1800,900,.5,"square",.05);}}m.circ=(m.circ||Math.random()*6)+dt*.5;const h=topAt(Math.floor(p.x),Math.floor(p.z));const want=(h?h.y:SEA)+9;
  m.wy=Math.max(-2,Math.min(2,(want-p.y)*.5));if(!m.flee){m.wx=Math.cos(m.circ)*3;m.wz=Math.sin(m.circ)*3;}}}
function boomArrow(p){boom(p.x,p.y,p.z,2);burstColor(p.x,p.y,p.z,0xffa040,18);burstColor(p.x,p.y,p.z,0x606060,10);tone(120,40,.5,"sawtooth",.12);pop(200,.4,.4);
  for(const m of MOBS.slice()){const q=m.g.position;if(!m.tamed&&!m.keep&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<3.2)hitMob(m,6,q.x-p.x,q.z-p.z);}}
function v48Tick(dt){boltTick(dt);zapTick(dt);meBurn(dt);pteroStep(dt);elemT-=dt;if(elemT<=0){elemT=5;elemSpawn();}dinoT-=dt;if(dinoT<=0){dinoT=MOD("dinoworld")?2:4;dinoSpawn();}
  if(MOD("nohunger")&&survival()){if(ME.food<20){ME.food=20;bars();}ME.exh=0;}
  v49Tick(dt);const big=MOD("giant");for(const m of MOBS){if(m.baby>0||m.K.fuse||m.g.userData.segs)continue;const s=big?2:1;if(m.g.scale.x!==s)m.g.scale.setScalar(s);}}
function v48Held(){if(techHeld())return true;if(v49Held())return true;const id=heldId();if(BLASTERS()[id])return blastUse(id);return false;}
// ---- 2026-12-12 v49 (Barbara: "dinosaur attack you and more mods demon slayer"): dinosaurs really fight back (raptor packs pounce, the Rex roars then charges, pteros swoop, trikes charge and brontos tail-swipe when you hit them — each one warns you first),
// the 👹 Demon Hunt mod (our own Nightmaw demons, the Sunsteel blade with four Forms, Demon Moon nights with the Moonmaw, demon horns for a Hunters charm and a Sun lantern), and seven more mods ----
let BLADEON=false,FORM=0,formCd=0,dashT=0,dashV=null,dashHit=null,demonT=0,dNight=false,demonMoon=false,sunToast=0,roarToast=0,lanternCd=0,rainChT=0,bladeTold=false;
const FORMS=[{n:"🌊 Wave form",col:0x40a8ff,c2:0xd8f4ff},{n:"🔥 Flame form",col:0xff7a20,c2:0xffe060},{n:"⚡ Thunder dash",col:0xfff060,c2:0xffffff},{n:"🌀 Whirlwind form",col:0x9af0c0,c2:0xffffff}];
const lookDir=()=>new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
const moonMesh=new THREE.Mesh(new THREE.CircleGeometry(9,28),new THREE.MeshBasicMaterial({color:0xff4a6a,fog:false}));moonMesh.visible=false;scene.add(moonMesh);
function bladeHit(m,dmg,dx,dz){if(!MOBS.includes(m)||m.tamed||m.keep)return;BLADEON=true;hitMob(m,dmg,dx,dz);BLADEON=false;}
function formNext(){if(heldId()!==ID.SUNSTEELBLADE)return false;FORM=(FORM+1)%4;toast(`${FORMS[FORM].n} — right-click (or F) to use it · R changes form`,1800);tone(500+FORM*120,900+FORM*120,.12,"triangle",.05);return true;}
function formUse(){if(formCd>0)return true;formCd=FORM===2?1.4:1.0;const F=FORMS[FORM],d=lookDir(),o=new THREE.Vector3(P.x,P.y+1,P.z),up=new THREE.Vector3(0,1,0);swing=1;ME.exh=(ME.exh||0)+.2;
  const inCone=(m,r,cos)=>{if(m.tamed||m.keep)return false;const q=m.g.position,v=new THREE.Vector3(q.x-P.x,0,q.z-P.z),l=v.length();return l<r+m.K.hw&&Math.abs(q.y-P.y)<3&&(cos<=-1||l<.8||v.dot(d)/l>cos);};
  if(FORM===0){for(let i=-4;i<=4;i++){const dir=d.clone().applyAxisAngle(up,i*.17);for(let k=1;k<=5;k++){const q=o.clone().addScaledVector(dir,k*.9);burstColor(q.x,q.y-.2+Math.sin(k+i)*.25,q.z,k%2?F.col:F.c2,1);}}
    for(const m of MOBS.slice())if(inCone(m,4.8,.5)){const q=m.g.position;bladeHit(m,7,q.x-P.x,q.z-P.z);if(MOBS.includes(m)){m.pushT=.35;m.pushV=[d.x*10,d.z*10];m.fireT=0;}}pop(500,.35,.3);tone(700,300,.3,"sine",.06);}
  else if(FORM===1){for(let a=-1.2;a<=1.21;a+=.1){const dir=d.clone().applyAxisAngle(up,a),q=o.clone().addScaledVector(dir,2.6);burstColor(q.x,q.y+Math.cos(a)*.7,q.z,Math.abs(a*10)%2>1?F.col:F.c2,2);}
    for(const m of MOBS.slice())if(inCone(m,4,.2)){const q=m.g.position;if(!m.K.fireproof)m.fireT=3;bladeHit(m,6,q.x-P.x,q.z-P.z);}tone(300,120,.3,"sawtooth",.06);pop(900,.25,.25);}
  else if(FORM===2){dashT=.24;dashV=d.clone().multiplyScalar(30);dashHit=new Set();ME.iframe=Math.max(ME.iframe||0,.45);tone(90,40,.3,"sawtooth",.09);pop(3000,.15,.2);}
  else{for(let a=0;a<6.283;a+=.18){const q=new THREE.Vector3(P.x+Math.cos(a)*3,P.y+.6+Math.sin(a*3)*.3,P.z+Math.sin(a)*3);burstColor(q.x,q.y,q.z,(a*5)%2>1?F.col:F.c2,1);}
    for(const m of MOBS.slice())if(inCone(m,3.6,-2)){const q=m.g.position,l=Math.hypot(q.x-P.x,q.z-P.z)||1;bladeHit(m,5,q.x-P.x,q.z-P.z);if(MOBS.includes(m)){m.pushT=.4;m.pushV=[(q.x-P.x)/l*12,(q.z-P.z)/l*12];m.vy=7;}}if(P.ground)P.vy=Math.max(P.vy,6);pop(1400,.4,.25);}
  if(TOUCH){FORM=(FORM+1)%4;setTimeout(()=>toast(`Next: ${FORMS[FORM].n}`,1200),400);}return true;}
function dashTick(dt){if(formCd>0)formCd-=dt;if(lanternCd>0)lanternCd-=dt;if(!(dashT>0))return;dashT-=dt;P.vx=dashV.x;P.vz=dashV.z;P.vy=Math.max(P.vy,0);burstColor(P.x,P.y+1,P.z,Math.random()<.5?0xfff060:0xffffff,2);
  if(Math.random()<.5)zapLine(P.x,P.y+1.4,P.z,P.x-dashV.x*.03,P.y+.5,P.z-dashV.z*.03);
  for(const m of MOBS.slice()){if(dashHit.has(m)||m.tamed||m.keep)continue;const q=m.g.position;if(Math.hypot(q.x-P.x,q.z-P.z)<m.K.hw+1.4&&Math.abs(q.y-P.y)<2.5){dashHit.add(m);zapLine(q.x,q.y+3,q.z,q.x,q.y+.5,q.z);bladeHit(m,8,dashV.x,dashV.z);}}
  if(dashT<=0){P.vx*=.25;P.vz*=.25;}}
function lanternUse(){if(lanternCd>0){toast(`☀️ The Sun lantern is recharging (${Math.ceil(lanternCd)} s)`,1200);return true;}lanternCd=20;swing=1;
  for(let a=0;a<6.283;a+=.15)for(const r of [2,5,8])burstColor(P.x+Math.cos(a)*r,P.y+1,P.z+Math.sin(a)*r,0xffe080,1);tone(600,1400,.6,"triangle",.08);
  let n=0;for(const m of MOBS.slice()){const q=m.g.position;if(m.tamed||m.keep||Math.hypot(q.x-P.x,q.z-P.z)>10)continue;if(m.K.demon){n++;bladeHit(m,12,q.x-P.x,q.z-P.z);if(MOBS.includes(m))m.down=2;}else if(m.K.burns)m.fireT=4;}
  toast(n?`☀️ A flash of sunlight! ${n} demon${n>1?"s":""} hit.`:"☀️ A flash of sunlight!",1800);return true;}
function v49Held(){const id=heldId();if(id===ID.SUNSTEELBLADE)return formUse();if(id===ID.SUNLANTERN)return lanternUse();return false;}
// demons: knock one down without the Sunsteel blade and it just gets back up
function demonGuard(m,dmg){if(BLADEON||m.hp-dmg>0)return false;m.hp=1;m.hurtT=.3;
  if(!(m.down>0)){m.down=2.5;const p=m.g.position;burstColor(p.x,p.y+1,p.z,0x40304a,14);pop(300,.3,.25);
    if(!demonGuard.told||performance.now()-demonGuard.told>20000){demonGuard.told=performance.now();toast(`👹 The ${m.K.name} just gets back up! Only a ☀️ Sunsteel blade — or the sunrise — can beat a demon.`,3200);}}return true;}
function demonBite(m,dx,dz,n){if(SL.slice(0,9).some(s=>s&&s.id===ID.HUNTERSCHARM))n=Math.max(1,Math.ceil(n/2));hurtMe(n,dx,dz,`${m.K.dboss?"The Moonmaw":"A Nightmaw"} got you. (Only a Sunsteel blade or the sunrise beats demons.)`);}
function demonBrain(m,dt,dx,dz,dist){const K=m.K,p=m.g.position,l=dist||1,arms=m.g.userData.arms;
  if(m.down>0){m.down-=dt;m.g.rotation.x=1.2;if(Math.random()<dt*6)burstColor(p.x,p.y+.4,p.z,0x8040c0,1);if(m.down<=0){m.g.rotation.x=0;m.hp=Math.ceil(K.hp*.5);burstColor(p.x,p.y+1,p.z,0xb040ff,10);K.say();}return [0,0];}
  m.g.rotation.x=0;arms.forEach((a,j)=>a.rotation.x=-1.1+Math.sin(m.walk*2+j)*.35);
  if(ME.dead||!survival()||dist>40||Math.abs(P.y-p.y)>10)return null;
  if(m.wind>0){m.wind-=dt;m.yaw=Math.atan2(-dx,-dz);if(m.wind<=0){m.leap=.5;m.vy=K.dboss?9:6.5;m.lx=dx/l;m.lz=dz/l;m.vx=m.lx*12;m.vz=m.lz*12;}return [0,0];}
  if(m.leap>0){m.leap-=dt;if(dist<K.hw+1.1&&Math.abs(P.y-p.y)<2.5&&!m.hitDone){m.hitDone=true;demonBite(m,dx,dz,K.atk+1);}return [m.lx*12,m.lz*12];}
  if(m.cool<=0&&dist>3&&dist<(K.dboss?12:9)&&m.ground){m.cool=K.dboss?3:2.6;m.wind=.45;m.hitDone=false;burstColor(p.x,p.y+K.h,p.z,0xffd020,6);tone(200,500,.4,"sawtooth",.05);return [0,0];}
  if(dist<K.hw+.9&&Math.abs(P.y-p.y)<2&&m.cool<=.9){m.cool=1.2;demonBite(m,dx,dz,K.atk);}
  const z=dist>4?Math.sin(performance.now()/260+m.t)*1.6:0;return [dx/l*K.speed-dz/l*z,dz/l*K.speed+dx/l*z];}
function demonSpawn(boss){const kind=boss?"moonmaw":"nightmaw";if(boss&&MOBS.some(m=>m.kind==="moonmaw"))return null;if(!boss&&MOBS.filter(m=>m.kind==="nightmaw").length>=(demonMoon?6:3))return null;
  for(let tries=0;tries<8;tries++){const a=Math.random()*6.283,r=(boss?16:18)+Math.random()*14,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);if(!t||BL[t.b].water||BL[t.b].leaf)continue;if(!boss&&nearLight(x,t.y+1,z,7))continue;
    if(mobHit(x+.5,t.y+1,z+.5,KINDS[kind].hw,KINDS[kind].h))continue;const m=addMob(kind,x+.5,t.y+1,z+.5);burstColor(x+.5,t.y+1.5,z+.5,0x6020a0,16);
    if(boss){toast("👹 The Moonmaw has come! Beat it with the Sunsteel blade's Forms (R changes form).",3500);tone(60,40,1.6,"sawtooth",.12);}return m;}return null;}
function demonTick(dt){const on=MOD("demonhunt")&&!DIM,night=on&&isNight();
  if(night&&!dNight){demonMoon=Math.random()<.3;if(demonMoon&&survival()&&MONSTERS){toast("🌕 The Demon Moon is rising! The Moonmaw is coming — get your ☀️ Sunsteel blade ready.",4500);tone(80,50,2,"sawtooth",.1);setTimeout(()=>{if(demonMoon&&isNight())demonSpawn(true);},6000);}}
  if(!night)demonMoon=false;dNight=night;moonMesh.visible=demonMoon&&night;if(moonMesh.visible){moonMesh.position.set(P.x+40,P.y+70,P.z-60);moonMesh.lookAt(P.x,P.y,P.z);}
  for(const m of MOBS){if(!m.K.demon)continue;const p=m.g.position;
    if(!on||!isNight()){m.sun=(m.sun||0)+dt;if(Math.random()<dt*20)burstColor(p.x,p.y+Math.random()*m.K.h,p.z,Math.random()<.5?0xffa020:0x403040,1);m.hurtT=.2;if(m.sun>1.6){burstColor(p.x,p.y+1,p.z,0xffe080,16);burstColor(p.x,p.y+1,p.z,0x555060,12);m.gone=1;}continue;}
    if(m.hp<m.K.hp&&!(m.down>0)){m.hp=Math.min(m.K.hp,m.hp+dt*(m.K.dboss?3:2));if(Math.random()<dt*4)burstColor(p.x,p.y+1.2,p.z,0xc060ff,1);}}
  for(const m of MOBS.slice())if(m.gone){removeMob(m);if(on&&(!sunToast||performance.now()-sunToast>60000)){sunToast=performance.now();toast("☀️ The sun came up and the demons burned away!",2500);}}
  if(!night||!survival()||!MONSTERS)return;demonT-=dt;if(demonT>0)return;demonT=demonMoon?4:7;demonSpawn(false);}
// dinosaurs fight: every attack has a warning first (a flash over its head and a sound)
function dinoBrain(m,dt,dx,dz,dist){const K=m.K,p=m.g.position,l=dist||1,k=m.kind;if(ME.dead||!survival())return null;const dy=Math.abs(P.y-p.y);
  const warn=c=>burstColor(p.x,p.y+K.h+.3,p.z,c||0xff3020,4);
  if(k==="raptor"){if(!MONSTERS||dist>26||dy>8||(ME.fx&&ME.fx.invis>0&&dist>2.5))return null;
    if(!m.alert){m.alert=1;m.side=Math.random()<.5?-1:1;for(const o of MOBS)if(o!==m&&o.kind==="raptor"&&!o.alert&&o.g.position.distanceTo(p)<20){o.alert=1;o.side=-m.side;}tone(900,1500,.25,"sawtooth",.05);}
    if(m.wind>0){m.wind-=dt;m.yaw=Math.atan2(-dx,-dz);if(Math.random()<dt*20)warn(0xffd020);if(m.wind<=0){m.leap=.8;m.vy=7;m.lx=dx/l;m.lz=dz/l;m.vx=m.lx*11;m.vz=m.lz*11;m.hitDone=false;}return [0,0];}
    if(m.leap>0){m.leap-=dt;if(!m.hitDone&&dist<K.hw+1&&dy<2){m.hitDone=true;hurtMe(K.atk+1,dx,dz,"A raptor pounced on you. (A yellow flash means one is about to jump — step aside!)");}return [m.lx*11,m.lz*11];}
    if(m.cool<=0&&dist>2.5&&dist<6&&m.ground){m.cool=2.4+Math.random();m.wind=.4;warn(0xffd020);tone(1500,700,.3,"sawtooth",.05);if(!dinoBrain.tp){dinoBrain.tp=1;toast("🦖 Raptors hunt in packs — a yellow flash means one is about to pounce!",3000);}return [0,0];}
    if(dist<K.hw+.9&&dy<1.6&&m.cool<=.6){m.cool=1.1;hurtMe(K.atk,dx,dz,"A raptor bit you.");}
    const fl=dist>5?.7*m.side:0,c=Math.cos(fl),s=Math.sin(fl),ux=dx/l,uz=dz/l;return [(ux*c-uz*s)*K.speed,(ux*s+uz*c)*K.speed];}
  if(k==="rex"){if(!MONSTERS||dist>32||dy>10)return null;if(m.biteCd>0)m.biteCd-=dt;
    if(m.wind>0){m.wind-=dt;m.yaw=Math.atan2(-dx,-dz);if(Math.random()<dt*10)warn();if(m.wind<=0){m.chg=1.4;m.cx=dx/l;m.cz=dz/l;m.hitDone=false;}return [0,0];}
    if(m.chg>0){m.chg-=dt;m.yaw=Math.atan2(-m.cx,-m.cz);if(Math.random()<dt*25)burstColor(p.x,p.y+.2,p.z,0x8a7a5a,1);if(!m.hitDone&&dist<K.hw+1.3&&dy<3){m.hitDone=true;hurtMe(9,dx,dz,"The Rex charged into you! (When it roars, jump out of the way.)");P.vy=Math.max(P.vy,8);P.vx+=dx/l*10;P.vz+=dz/l*10;shake=Math.max(shake,.7);}return [m.cx*10,m.cz*10];}
    if(m.bite>0){m.bite-=dt;if(m.bite<=0&&dist<K.hw+2&&dy<3){hurtMe(K.atk,dx,dz,"The Rex bit you!");shake=Math.max(shake,.4);}return [0,0];}
    if(m.cool<=0&&dist>6&&dist<22&&m.ground){m.cool=6+Math.random()*3;m.wind=1.1;K.say();shake=Math.max(shake,.5*(1-dist/30)+.2);warn();warn();if(performance.now()-roarToast>15000){roarToast=performance.now();toast("🦖 ROAR! The Rex is about to charge — jump out of the way!",2600);}return [0,0];}
    if(dist<K.hw+1.6&&!(m.biteCd>0)){m.bite=.5;m.biteCd=1.8;warn();tone(140,60,.3,"sawtooth",.08);return [0,0];}
    return [dx/l*K.speed,dz/l*K.speed];}
  if(k!=="trike"&&k!=="bronto"||!(m.angry>0))return null;m.angry-=dt;if(dist>26){m.angry=0;return null;}
  if(k==="trike"){
    if(m.wind>0){m.wind-=dt;m.yaw=Math.atan2(-dx,-dz);if(Math.random()<dt*15)burstColor(p.x,p.y+.1,p.z,0x8a7a5a,2);if(m.wind<=0){m.chg=1.2;m.cx=dx/l;m.cz=dz/l;m.hitDone=false;}return [0,0];}
    if(m.chg>0){m.chg-=dt;m.yaw=Math.atan2(-m.cx,-m.cz);if(!m.hitDone&&dist<K.hw+1.1&&dy<2.5){m.hitDone=true;hurtMe(5,dx,dz,"A trike charged you with its horns! (Hit a trike and it gets cross.)");P.vy=Math.max(P.vy,8);P.vx+=dx/l*8;P.vz+=dz/l*8;}return [m.cx*8.5,m.cz*8.5];}
    if(m.cool<=0&&dist>2.5&&dist<14){m.cool=3.5;m.wind=.8;warn();tone(140,90,.5,"sawtooth",.08);return [0,0];}
    if(dist<K.hw+1&&m.cool<=1.5&&dy<2){m.cool=2.5;hurtMe(3,dx,dz,"A trike butted you.");}
    return [dx/l*2,dz/l*2];}
  if(m.wind>0){m.wind-=dt;m.g.rotation.z=Math.sin(performance.now()/60)*.05;if(m.wind<=0){m.spin=.5;m.g.rotation.z=0;tone(200,60,.4,"sawtooth",.1);burstColor(p.x,p.y+1,p.z,0xd8d0c0,10);if(dist<K.hw+3.5&&dy<3){hurtMe(5,dx,dz,"A bronto swiped you with its tail! (Hit a bronto and it swings its tail.)");P.vy=Math.max(P.vy,9);P.vx+=dx/l*12;P.vz+=dz/l*12;}}return [0,0];}
  if(m.spin>0){m.spin-=dt;m.yaw+=dt*12;m.g.rotation.y=m.yaw;return [0,0];}
  if(m.cool<=0&&dist<K.hw+3){m.cool=3;m.wind=.7;warn();tone(60,45,.8,"sine",.12);return [0,0];}
  return [dx/l*1.4,dz/l*1.4];}
// more mods: party hats, chicken rain
function mods49(dt){const hats=MOD("partyhats");for(const m of MOBS){if(hats&&!m.hat&&!m.g.userData.segs){const h=new THREE.Mesh(new THREE.ConeGeometry(.18,.42,8),new THREE.MeshBasicMaterial({color:new THREE.Color(`hsl(${Math.floor(Math.random()*360)},85%,60%)`)}));h.position.set(0,m.K.h+.18,0);
      const pom=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5),new THREE.MeshBasicMaterial({color:0xffffff}));pom.position.y=.24;h.add(pom);m.g.add(h);m.hat=h;}
    else if(!hats&&m.hat){m.g.remove(m.hat);m.hat=null;}}
  if(MOD("chickenrain")&&!DIM){rainChT-=dt;if(rainChT<=0){rainChT=1.4;if(MOBS.filter(m=>m.chute).length<8&&MOBS.filter(m=>m.kind==="chicken").length<30){const x=P.x+(Math.random()-.5)*24,z=P.z+(Math.random()-.5)*24,y=P.y+16;if(!mobHit(x,y,z,.2,.7)){const c=addMob("chicken",x,y,z);c.chute=true;tone(1400,1800,.12,"square",.03);}}}}
  for(const m of MOBS)if(m.chute){if(m.vy<-2.5)m.vy=-2.5;if(Math.random()<dt*4)burstColor(m.g.position.x,m.g.position.y+.5,m.g.position.z,0xffffff,1);if(m.ground)m.chute=false;}}
function v49Tick(dt){dashTick(dt);demonTick(dt);mods49(dt);
  if(heldId()===ID.SUNSTEELBLADE&&!bladeTold){bladeTold=true;toast(`☀️ Sunsteel blade: ${FORMS[FORM].n}. Right-click (or F) uses the Form, R changes it — 🌊 wave, 🔥 flame, ⚡ thunder dash, 🌀 whirlwind.`,4200);}}
// ---- 2026-12-11 v47 (Barbara: "keep adding your own ideas and more minecraft" + "add more admin controls and mods"): Mods menu (world switches kept with the world and shared with friends), more host commands + an Admin panel, lucky blocks, building wand, axolotls ----
const MODLIST=[["moon","🌙 Moon jump","low gravity — jump really high"],["speed","⚡ Super speed","run almost twice as fast"],["instamine","⛏️ Instant mining","every block breaks straight away"],["double","💎 Double drops","get two of everything you dig"],
  ["nofall","🪶 No fall damage","jump off anything"],["bouncy","🏀 Bouncy feet","bounce when you land from high up (hold Shift to stop)"],["rainbow","🌈 Rainbow trail","leave colours behind you"],["day","☀️ Always day","the sun never sets"],["nightvis","🔦 Night vision","see in the dark"],["elemental","🔥 Elemental","elemental monsters at night drop cores for fire, frost, storm and tide blasters"],["giant","🦣 Giant creatures","every creature looks twice as big"],["boom","💥 Boom arrows","your arrows explode where they land"],["infinite","♾️ Never run out","blocks and items don't get used up"],["nohunger","🍗 No hunger","never get hungry"],["dinoworld","🦖 Dinosaur world","dinosaurs everywhere, and more of them"],["superblast","🔫 Super blasters","with Elemental on: blasters fire non-stop and hit twice as hard"]];
const MOD=k=>!!(META.mods&&META.mods[k]);
MODLIST.push(["demonhunt","👹 Demon Hunt","Nightmaw demons come out at night — only a ☀️ Sunsteel blade or sunrise beats them; watch out for the Demon Moon"],["chickenrain","🐔 Chicken rain","chickens float down from the sky"],["slippery","🧊 Slippery world","the ground is as slippy as ice"],
  ["partyhats","🥳 Party hats","every creature wears a party hat"],["floaty","🎈 Floaty creatures","creatures fall slowly and jump super high"],["confetti","🎉 Confetti hits","hitting a creature pops confetti"],["zoomies","🐾 Zoomies","every creature runs twice as fast"]);
MODLIST.push(["lava","🌋 Floor is Lava","the ground turns to lava — hop across trees, buildings, cars and blocks. How long can you last?"],["rise","🌋⬆️ Lava is Rising","a sea of lava rises from below — build up and climb to survive"]);
function modSet(k,on,quiet){if(!MODLIST.some(m=>m[0]===k))return false;if(NET.guest){toast("Only the host can change mods.",1500);return false;}META.mods=Object.assign({},META.mods||{});if(on)META.mods[k]=1;else delete META.mods[k];
  if(NET.on&&NET.host)NET.cmds.push({to:0,c:{k:"mods",m:META.mods}});const M=MODLIST.find(m=>m[0]===k);if(!quiet)toast(`🧩 ${M[1]}: ${on?"on":"off"}`,1400);if(k==="day"&&on&&DIM===0)clock=.25;if(k==="lava")lavaSync();if(k==="rise")riseSync();saveSoon();modsUI();return true;}
function modsUI(){const box=$("#modList");if(!box)return;box.innerHTML=MODLIST.map(([k,n,d])=>`<button class="mod${MOD(k)?" on":""}" data-mod="${k}"${NET.guest?" disabled":""}><b>${n}</b> <span>${MOD(k)?"ON":"off"}</span><small>${d}</small></button>`).join("");
  box.querySelectorAll("button").forEach(b=>b.onclick=()=>modSet(b.dataset.mod,!MOD(b.dataset.mod)));$("#modNote").textContent=NET.guest?"Your friend (the host) chooses the mods in their world.":NET.on?"Your friends get the same mods.":"Mods are saved with this world.";}
let rainT=0,rainH=0;
function modTick(dt){lavaTick(dt);riseTick(dt);if(MOD("day")&&DIM===0&&!NET.guest)clock=.25;
  if(MOD("rainbow")&&Math.hypot(P.vx,P.vz)>1){rainT-=dt;if(rainT<=0){rainT=.04;rainH=(rainH+14)%360;burstColor(P.x,P.y+.15,P.z,`hsl(${rainH},90%,60%)`,1);}}}
// admin: things the host can switch on for one player (not saved — just for this game)
function admRun(c,from){const who=from||"The host";if(c.k==="xp"&&Number.isFinite(c.n)){giveLevels(c.n);toast(c.n>0?`✨ ${who} gave you ${c.n} level${c.n===1?"":"s"}!`:`✨ ${who} took ${-c.n} level${c.n===-1?"":"s"} away.`,2000);return true;}
  if(c.k==="god"){ME.god=!!c.on;toast(c.on?`🛡️ ${who} made you unbeatable — nothing can hurt you.`:`🛡️ ${who} turned your god mode off.`,2200);}
  else if(c.k==="freeze"){ME.frozen=!!c.on;if(c.on){P.vx=P.vz=0;}toast(c.on?`❄️ ${who} froze you! Wait a moment…`:`❄️ ${who} unfroze you.`,2200);}
  else if(c.k==="mute"){ME.muted=!!c.on;toast(c.on?`🔇 ${who} muted your chat.`:`🔊 ${who} let you chat again.`,2000);}
  else if(c.k==="lock"){ME.noBuild=!!c.on;toast(c.on?`🔒 ${who} locked building — you can look around but not change blocks.`:`🔓 ${who} unlocked building.`,2600);}
  else if(c.k==="speed"&&c.v>0){ME.spdMul=Math.max(.25,Math.min(4,c.v));toast(`🏃 ${who} set your speed to ×${ME.spdMul}.`,1800);}
  else if(c.k==="spawn"&&Number.isFinite(c.x)){ME.spawn={x:c.x,y:c.y,z:c.z};toast(`📍 ${who} set where you wake up.`,1800);}
  else if(c.k==="kill"){ME.why=`${who} used /kill on you.`;if(!ME.dead)die();}
  else if(c.k==="clear"){for(const i of ALLI)SL[i]=null;hud();toast(`🧹 ${who} emptied your bag.`,2000);}
  else if(c.k==="mods"&&c.m&&typeof c.m==="object"){META.mods={};for(const [k] of MODLIST)if(c.m[k])META.mods[k]=1;modsUI();lavaSync();riseSync();toast("🧩 The host changed the mods.",1500);}
  else if(c.k==="lavarise"){riseNet(c);}
  else return false;return true;}
const SUMMON_NO=["wyrm","peddler","captain"];
function kindByName(s){s=String(s||"").toLowerCase().replace(/[_\-]+/g," ").trim();if(!s)return "";const ks=Object.keys(KINDS).filter(k=>!SUMMON_NO.includes(k)&&!/^gloop[12]$/.test(k));
  return ks.find(k=>k===s||KINDS[k].name.toLowerCase()===s)||ks.find(k=>KINDS[k].name.toLowerCase()===s.replace(/s$/,""))||ks.find(k=>KINDS[k].name.toLowerCase().startsWith(s)||k.startsWith(s))||"";}
function summon(kind,n){const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let made=0;for(let i=0;i<n;i++){const x=P.x+fx*3+(Math.random()-.5)*1.5,z=P.z+fz*3+(Math.random()-.5)*1.5;let y=Math.floor(P.y)+.1;for(let k=0;k<8&&solid(get(Math.floor(x),Math.floor(y),Math.floor(z)));k++)y++;
  addMob(kind,x,y,z);made++;}burstColor(P.x+fx*3,P.y+1,P.z+fz*3,0xc080ff,16);pop(500,.3,.3);return made;}
function clearMobs(all){let n=0;for(const m of MOBS.slice()){if(m.tamed||m.keep||m.g.userData.segs)continue;if(!all&&!isMonster(m))continue;burstColor(m.g.position.x,m.g.position.y+.5,m.g.position.z,0xffffff,6);removeMob(m);n++;}return n;}
const ADMHELP=[["/god [name|all] [on|off]","nothing can hurt them"],["/freeze <name|all> [on|off]","stop a player moving"],["/mute <name> · /unmute <name>","stop someone chatting"],["/lock on|off","friends can't build or break"],
  ["/summon <creature> [how many]","make creatures appear (e.g. /summon pig 3)"],["/kill [me|name|monsters|animals|all|creature]","/kill alone knocks you out; a friend's name knocks them out (everyone = all players); monsters, animals or all clears creatures; a creature name (e.g. /kill fizzler) removes that kind"],["/clearmobs [all]","remove monsters, dinosaurs and iron golems near you (all = animals too)"],["/setspawn [all]","wake up here after falling over"],["/speed [name|all] <0.5–4>","walking speed"],
  ["/clear <name|me>","empty someone's bag"],["/mod <name> [on|off]","switch a mod (see /mods)"],["/mods","list the mods"],["/daykill [on|off]","every monster burns away whenever it is day"],["/building","build a two-floor house with an electric fence where you look"],["/xp <levels> [name|all]","give levels for enchanting (e.g. /xp 30)"]];
// returns true when it handled the command
function admCommand(c,a,say,send){const who1=w=>{if(w==="all")return "all";const p=netWho(w||"me");if(!p)say(`No player called "${esc(w)}". Type /players to see who's here.`,"err");return p;};
  const onOff=(s,cur)=>s==="on"?true:s==="off"?false:!cur;
  // 2026-12-13 (Barbara: "there should be a kill command")
  if(c==="kill"){const w=(a.join(" ")||"me").toLowerCase().trim();
    if(w==="me"||w==="myself"||w===netName().toLowerCase()&&!/^(monsters?|animals?|all|mobs|creatures|everyone)$/.test(w)){ME.why="You used /kill.";if(!ME.dead)die();say("💀 You knocked yourself out.");return true;}
    if(w==="everyone"||w==="players"){if(NET.on)send(0,{k:"kill"});ME.why="The host used /kill on everyone.";if(!ME.dead)die();say("💀 Everyone was knocked out.");return true;}
    const rm=f=>{let n=0;for(const m of MOBS.slice()){if(m.tamed||m.keep||m.g.userData.segs||!f(m))continue;burstColor(m.g.position.x,m.g.position.y+.5,m.g.position.z,0xff4040,6);removeMob(m);n++;}return n;};
    if(/^(monsters?|hostiles?)$/.test(w)){say(`💀 Removed ${rm(m=>isMonster(m))} monsters.`);return true;}
    if(/^(animals?|friendly)$/.test(w)){say(`💀 Removed ${rm(m=>!isMonster(m))} animals.`);return true;}
    if(/^(all|mobs|creatures|everything)$/.test(w)){say(`💀 Removed ${rm(()=>true)} creatures (pets are safe).`);return true;}
    const kd=kindByName(w);if(kd){const n=rm(m=>m.kind===kd);say(`💀 Removed ${n} ${KINDS[kd].name.toLowerCase()}${n===1?"":"s"}.`);return true;}
    const p=netWho(w);if(p){if(p.me){ME.why="You used /kill.";if(!ME.dead)die();}else send(p.id,{k:"kill"});say(`💀 ${esc(p.name)} was knocked out.`);return true;}
    say(`No player or creature called "${esc(w)}". Try /kill, /kill monsters, /kill fizzler or a friend's name.`,"err");return true;}
  const toAll=(k,on,extra,mine)=>{if(mine)admRun(Object.assign({k,on},extra),netName());send(0,Object.assign({k,on},extra));};
  if(c==="god"){let w=a[0]||"me",o=(a[1]||"").toLowerCase();if(/^(on|off)$/i.test(w)){o=w.toLowerCase();w="me";}const p=who1(w);if(!p)return true;
    if(p==="all"){const on=o!=="off";ME.god=on;send(0,{k:"god",on});say(on?"🛡️ Everyone is unbeatable now.":"🛡️ God mode is off for everyone.");return true;}
    const on=onOff(o,p.me?ME.god:NET.adm[p.id]&&NET.adm[p.id].god);if(p.me)ME.god=on;else{send(p.id,{k:"god",on});(NET.adm[p.id]=NET.adm[p.id]||{}).god=on;}say(on?`🛡️ ${esc(p.name)} can't be hurt now.`:`🛡️ ${esc(p.name)} can be hurt again.`);return true;}
  if(c==="freeze"||c==="unfreeze"){const w=a[0],o=c==="unfreeze"?"off":(a[1]||"").toLowerCase();if(!w){say("Who? Try /freeze Sam (or /freeze all).","err");return true;}const p=who1(w);if(!p)return true;
    if(p==="all"){const on=o!=="off";send(0,{k:"freeze",on});for(const q of NET.view)if(q.id!==NET.me)(NET.adm[q.id]=NET.adm[q.id]||{}).frozen=on;say(on?"❄️ Everyone else is frozen.":"❄️ Everyone can move again.");return true;}
    if(p.me){say("You can't freeze yourself — you're the host!","err");return true;}const on=onOff(o,NET.adm[p.id]&&NET.adm[p.id].frozen);send(p.id,{k:"freeze",on});(NET.adm[p.id]=NET.adm[p.id]||{}).frozen=on;say(on?`❄️ ${esc(p.name)} is frozen.`:`❄️ ${esc(p.name)} can move again.`);return true;}
  if(c==="mute"||c==="unmute"){const p=who1(a[0]);if(!p)return true;if(p==="all"||p.me){say("Try /mute Sam.","err");return true;}const on=c==="mute";send(p.id,{k:"mute",on});(NET.adm[p.id]=NET.adm[p.id]||{}).muted=on;say(on?`🔇 ${esc(p.name)} is muted.`:`🔊 ${esc(p.name)} can chat again.`);return true;}
  if(c==="lock"){const on=onOff((a[0]||"").toLowerCase(),NET.lockB);NET.lockB=on;send(0,{k:"lock",on});say(on?"🔒 Friends can't build or break blocks now (you still can).":"🔓 Friends can build again.");return true;}
  if(c==="summon"||c==="spawn"){let n=1;const nm=a.slice();if(nm.length&&/^\d+$/.test(nm[nm.length-1]))n=Math.max(1,Math.min(10,+nm.pop()));const k=kindByName(nm.join(" "));if(!k){say(`I don't know the creature "${esc(nm.join(" "))}". Try /summon pig, wolf, owl, axolotl…`,"err");return true;}
    summon(k,n);say(`✨ ${n} ${esc(KINDS[k].name)}${n>1?"s":""} appeared.${NET.on?" (Only you can see creatures for now.)":""}`);return true;}
  if(c==="clearmobs"||c==="killall"){const all=(a[0]||"").toLowerCase()==="all";const n=clearMobs(all);say(`🧹 Removed ${n} ${all?"creatures":"monsters"}.`);return true;}
  if(c==="setspawn"){if(DIM){say("Go back to the overworld first.","err");return true;}const s={x:Math.floor(P.x),y:Math.floor(P.y),z:Math.floor(P.z)};ME.spawn=s;if((a[0]||"").toLowerCase()==="all"){send(0,Object.assign({k:"spawn"},s));say("📍 Everyone wakes up here now.");}else say("📍 You wake up here now after falling over.");saveSoon();return true;}
  if(c==="speed"){let w=a[0]||"me",v=parseFloat(a[1]);if(/^[\d.]+$/.test(w)){v=parseFloat(w);w="me";}if(!(v>0)){say("Try /speed 2 (normal is 1).","err");return true;}v=Math.max(.25,Math.min(4,v));const p=who1(w);if(!p)return true;
    if(p==="all"){ME.spdMul=v;send(0,{k:"speed",v});say(`🏃 Everyone's speed is ×${v}.`);return true;}if(p.me)ME.spdMul=v;else send(p.id,{k:"speed",v});say(`🏃 ${esc(p.name)}'s speed is ×${v}.`);return true;}
  if(c==="clear"){if(!a[0]){say("Whose bag? Try /clear me or /clear Sam.","err");return true;}const p=who1(a[0]);if(!p)return true;if(p==="all"){say("One player at a time, please.","err");return true;}if(p.me){for(const i of ALLI)SL[i]=null;hud();}else send(p.id,{k:"clear"});say(`🧹 ${esc(p.name)}'s bag is empty.`);return true;}
  if(c==="daykill"||c==="sunburn"){const on=onOff((a[0]||"").toLowerCase(),MOD("daykill"));modSet("daykill",on,true);say(on?"☀️ Monster-free days are on — every monster burns away while the sun is up.":"☀️ Monster-free days are off.");return true;}
  if(c==="building"||c==="house"){if(!target){say("Look at the ground where you want the building, then type /building.","err");return true;}buildBig(target,true);return true;}
  if(c==="xp"||c==="level"||c==="levels"){const num=a.find(v=>/^-?\d+$/.test(v)),nm=a.find(v=>!/^-?\d+$/.test(v))||"me",n=Math.max(-1000,Math.min(1000,parseInt(num||"0",10)));   // 2026-12-12 (Barbara: "you should be able to give yourself xp levels")
    if(!num||!n){say("How many levels? Try /xp 30 (or /xp 30 Sam, /xp 10 all).","err");return true;}const p=who1(nm);if(!p)return true;const L=`${Math.abs(n)} level${Math.abs(n)===1?"":"s"}`;
    if(p==="all"){giveLevels(n);send(0,{k:"xp",n});say(n>0?`✨ Everyone got ${L}.`:`✨ Everyone lost ${L}.`);return true;}if(p.me){giveLevels(n);say(`✨ You ${n>0?"got":"lost"} ${L} — you're level ${ME.lvl} now.`);}else{send(p.id,{k:"xp",n});say(`✨ ${esc(p.name)} ${n>0?"got":"lost"} ${L}.`);}return true;}
  if(c==="mods"){say("<b>Mods</b> (Esc → 🧩 Mods, or /mod name on)<br>"+MODLIST.map(([k,n,d])=>`<code>${k}</code> ${n} — ${d}${MOD(k)?" <b>(on)</b>":""}`).join("<br>"));return true;}
  if(c==="mod"){const k=(a[0]||"").toLowerCase(),M=MODLIST.find(m=>m[0]===k||m[1].toLowerCase().includes(k));if(!k||!M){say("Which mod? Type /mods to see them.","err");return true;}modSet(M[0],onOff((a[1]||"").toLowerCase(),MOD(M[0])),true);say(`🧩 ${M[1]} is ${MOD(M[0])?"on":"off"}.`);return true;}
  return false;}
function admBuildBlocked(){if(!ME.noBuild||NETAPPLY)return false;if(!(ME.lockToast>performance.now())){ME.lockToast=performance.now()+2500;toast("🔒 The host has locked building for now.",1500);}return true;}
// the Admin panel: buttons that type the commands for you
function adminOpen(){$("#admin").classList.remove("hidden");$("#pause").classList.add("hidden");adminUI();}
function adminUI(){const p=$("#admPlayers");if(!p)return;const sel=$("#admMob");if(sel&&!sel.options.length)sel.innerHTML=Object.keys(KINDS).filter(k=>!SUMMON_NO.includes(k)&&!/^gloop[12]$/.test(k)).sort((a,b)=>KINDS[a].name.localeCompare(KINDS[b].name)).map(k=>`<option value="${k}">${esc(KINDS[k].name)}</option>`).join("");
  $("#admLock").textContent=`🔒 Lock building for friends: ${NET.lockB?"On":"Off"}`;$("#admGod").textContent=`🛡️ God mode (me): ${ME.god?"On":"Off"}`;$("#admFly").textContent=`🕊️ Fly (me): ${ME.canFly||MODE==="creative"?"On":"Off"}`;$("#admMode").textContent=MODE==="creative"?"🎮 Switch me to Survival":"🎮 Switch me to Creative";
  const L=NET.on?NET.view.filter(q=>q.id!==NET.me):[];
  p.innerHTML=!NET.on?`<p class="tip">Open your world to friends (👫 Play with a friend) and their names show up here with buttons.</p>`:!L.length?`<p class="tip">No friends here yet. Room code: <b>${NET.code}</b></p>`:
    L.map(q=>{const s=NET.adm[q.id]||{};return `<div class="admRow"><b>${esc(q.name)}</b><span>${[["here","🌀 Bring"],["goto","➡️ Go to"],["heal","❤️ Heal"],["fly","🕊️ Fly"+(s.fly?" ✓":"")],["god","🛡️ God"+(s.god?" ✓":"")],["freeze",s.frozen?"❄️ Unfreeze":"❄️ Freeze"],["mute",s.muted?"🔊 Unmute":"🔇 Mute"],["kick","🚫 Send home"]].map(([k,t])=>`<button data-p="${q.id}" data-k="${k}">${t}</button>`).join("")}</span></div>`;}).join("");
  p.querySelectorAll("button").forEach(b=>b.onclick=()=>{const q=NET.view.find(v=>String(v.id)===b.dataset.p);if(!q)return;const n=q.name.includes(" ")?q.name.split(" ")[0]:q.name,s=NET.adm[q.id]=NET.adm[q.id]||{},k=b.dataset.k;
    if(k==="here")netCommand(`/tp ${n} here`);else if(k==="goto")netCommand(`/tp ${n}`);else if(k==="heal")netCommand(`/heal ${n}`);else if(k==="fly"){s.fly=!s.fly;netCommand(`/fly ${n} ${s.fly?"on":"off"}`);}else if(k==="god")netCommand(`/god ${n} ${s.god?"off":"on"}`);
    else if(k==="freeze")netCommand(`/freeze ${n} ${s.frozen?"off":"on"}`);else if(k==="mute")netCommand(s.muted?`/unmute ${n}`:`/mute ${n}`);else if(k==="kick")netCommand(`/kick ${n}`);adminUI();});}
function admWire(){const C=(id,cmd)=>{const b=$(id);if(b)b.onclick=()=>{netCommand(typeof cmd==="function"?cmd():cmd);adminUI();const L=$("#chatLog").lastElementChild,m=$("#admMsg");if(L&&m)m.textContent=L.textContent;};};
  C("#admDay","/time day");C("#admNight","/time night");C("#admClear","/weather clear");C("#admRain","/weather rain");C("#admStorm","/weather storm");C("#admLock","/lock");C("#admSpawn",()=>NET.on?"/setspawn all":"/setspawn");C("#admMobs","/clearmobs");C("#admHealAll","/heal all");
  C("#admGod",()=>`/god me ${ME.god?"off":"on"}`);C("#admFly",()=>`/fly me ${ME.canFly?"off":"on"}`);C("#admMode",()=>MODE==="creative"?"/gamemode survival":"/gamemode creative");C("#admSummon",()=>`/summon ${$("#admMob").value} ${Math.max(1,Math.min(10,+$("#admMobN").value||1))}`);
  C("#admGive",()=>`/give ${NET.on&&$("#admGiveAll").checked?"all":"me"} ${$("#admItem").value.trim()||"diamond"} ${Math.max(1,Math.min(640,+$("#admItemN").value||1))}`);
  const back=()=>{for(const q of ["#admin","#mods"])$(q).classList.add("hidden");if(playing&&!TOUCH)lock();else if(playing)$("#pause").classList.remove("hidden");};$("#admBack").onclick=back;$("#modBack").onclick=back;
  $("#adminB").onclick=adminOpen;$("#modsB").onclick=()=>{$("#mods").classList.remove("hidden");$("#pause").classList.add("hidden");modsUI();};}
const sidePanelOpen=()=>!!document.querySelector("#beasts:not(.hidden),#admin:not(.hidden),#mods:not(.hidden),#looks:not(.hidden),#phone:not(.hidden),#bank:not(.hidden)");
// lucky block: break it for a surprise (mostly good!)
function luckyOpen(t){const x=t.x+.5,y=t.y+.5,z=t.z+.5,G=(id,n,m)=>{if(MODE==="creative")addTo(SL,ALLI,{id,n});else give(id,n);return m;};burstColor(x,y,z,0xffd020,24);pop(800,.3,.3);
  const L=[()=>G(ID.DIAMOND,2+Math.floor(Math.random()*3),"💎 Diamonds!"),()=>G(ID.GOLDINGOT,4+Math.floor(Math.random()*5),"🪙 A pile of gold!"),()=>G(ID.CAKE,1,"🎂 A whole cake!"),()=>G(ID.FIREWORKROCKET,6,"🎆 Fireworks!"),()=>G(ID.COOKIE,12,"🍪 Cookies for everyone!"),
    ()=>G(ID.EMERALD,5,"💚 Emeralds!"),()=>{G(ID.BUILDINGWAND,1);return "🪄 A building wand!";},()=>{for(let i=0;i<3;i++)addMob(["pig","sheep","chicken","rabbit"][Math.floor(Math.random()*4)],x+(Math.random()-.5)*2,t.y+.1,z+(Math.random()-.5)*2);return "🐷 Surprise animals!";},
    ()=>{ME.fx=ME.fx||{};ME.fx.levit=3;delete ME.fx.slowfall;fxHud();setTimeout(()=>{ME.fx=ME.fx||{};ME.fx.slowfall=Math.max(ME.fx.slowfall||0,6);fxHud();},3000);return "🎈 Whoosh — up you go!";},
    ()=>{let h=0;for(let k=0;k<4;k++)if(!get(t.x,t.y+k,t.z)){set(t.x,t.y+k,t.z,ID.GOLDBLOCK);h++;}return h?"🏆 A golden pillar!":G(ID.GOLDINGOT,3,"🪙 Gold!");},
    ()=>{if(survival()&&MONSTERS){addMob("shambler",x+1.5,t.y+.1,z);return "😱 Oops — a Shambler!";}return G(ID.DIAMOND,1,"💎 A diamond!");},()=>G(ID.LUCKYBLOCK,2,"🍀 Two more lucky blocks!")];
  toast(L[Math.floor(Math.random()*L.length)](),2200);}
// building wand: right-click a block — copies it onto the face you're looking at, up to 3×3, using blocks from your bag
function wandUse(){const t=target;if(!t||admBuildBlocked())return true;const b=t.b,B=BL[b];if(!b||B.item||B.plant||B.shape||B.water||B.hard===Infinity||B.hide){toast("The wand only copies plain blocks.",1300);return true;}
  const n=t.n,ax=[0,1,2].filter(i=>!n[i]),out=[];for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const p=[t.x,t.y,t.z];p[ax[0]]+=u;p[ax[1]]+=v;if(get(p[0],p[1],p[2])!==b)continue;const q=[p[0]+n[0],p[1]+n[1],p[2]+n[2]];const here=get(q[0],q[1],q[2]);if(here&&!BL[here].water&&!BL[here].plant)continue;
    if(Math.abs(q[0]+.5-P.x)<.8&&Math.abs(q[2]+.5-P.z)<.8&&q[1]>P.y-1&&q[1]<P.y+PH)continue;out.push(q);}
  let made=0;for(const q of out){if(survival()&&count(b)<1)break;if(survival())takeItems(b,1);set(q[0],q[1],q[2],b);made++;}
  if(!made){toast(survival()&&count(b)<1?`You need some ${B.n} in your bag.`:"No room there.",1300);return true;}swing=1;pop(soundOf(b),.12,.3);burstColor(t.x+.5+n[0],t.y+.5+n[1],t.z+.5+n[2],0xb080ff,8);return true;}
// axolotls: pink friends in swamp and jungle water; swim near one and it slowly heals you
let axT=0;
function axoTick(dt){axT-=dt;if(axT>0)return;axT=2.5;if(DIM)return;const ax=MOBS.filter(m=>m.kind==="axolotl");
  if(P.inWater&&survival()&&ME.hp<20&&ax.some(m=>Math.hypot(m.g.position.x-P.x,m.g.position.y-P.y,m.g.position.z-P.z)<5)){ME.hp=Math.min(20,ME.hp+1);bars();burstColor(P.x,P.y+1,P.z,0xff8ab8,5);}
  if(ax.length<4&&Math.random()<.35){const a=Math.random()*6.283,r=10+Math.random()*18,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),bi=biome(x,z);if(bi!=="swamp"&&bi!=="jungle")return;const t=topAt(x,z);
    if(t&&t.b===ID.WATER&&get(x,t.y-1,z)===ID.WATER)for(let i=0;i<1+Math.floor(Math.random()*2);i++)addMob("axolotl",x+.5+i*.3,t.y-1.2,z+.5);}}
// a few lucky blocks sit out in the world (about one in eight bits of land)
function v47Gen(X0,Z0,d){if(h2(X0*3+71,Z0*5-29)>.12)return;const x=1+Math.floor(h2(X0+5,Z0+9)*14),z=1+Math.floor(h2(X0+13,Z0+3)*14);for(let y=CH-3;y>SEA;y--){const b=d[I(x,y,z)];if(!b)continue;if(b===ID.GRASS||b===ID.SAND||b===ID.SNOW||b===ID.DIRT){if(!d[I(x,y+1,z)])d[I(x,y+1,z)]=ID.LUCKYBLOCK;}break;}}
function v47Held(){if(v48Held())return true;const id=heldId();if(id===ID.BUILDINGWAND)return wandUse();return false;}
function v47Tick(dt){v48Tick(dt);modTick(dt);axoTick(dt);}
// ---- 2026-12-10 v46: like the block game, beetroots + beetroot soup and crying obsidian (charge it with glowstone to wake up there); our own owls, mailbox letters and bubble gum ----
function cryingUse(t){if(heldId()!==ID.GLOWSTONE){if(t.b===ID.CRYINGOBSIDIANLIT){toast("✨ This charged crying obsidian is your wake-up spot.",1600);return true;}return false;}
  if(MODE!=="creative")takeHeld(1);set(t.x,t.y,t.z,ID.CRYINGOBSIDIANLIT);ME.spawn={x:t.x,y:t.y,z:t.z};burstColor(t.x+.5,t.y+1,t.z+.5,0xc060ff,20);tone(220,660,.6,"sine",.06);toast("✨ Charged! If you get knocked out, you'll wake up here.",2400);saveSoon();return true;}
let cryT=0;function cryTick(dt){cryT-=dt;if(cryT>0)return;cryT=.4;const x0=Math.floor(P.x),y0=Math.floor(P.y),z0=Math.floor(P.z);
  for(let k=0;k<60;k++){const x=x0+Math.floor(Math.random()*17)-8,y=y0+Math.floor(Math.random()*9)-4,z=z0+Math.floor(Math.random()*17)-8,b=get(x,y,z);if((b===ID.CRYINGOBSIDIAN||b===ID.CRYINGOBSIDIANLIT)&&!solid(get(x,y-1,z)))burstColor(x+.3+Math.random()*.4,y-.05,z+.3+Math.random()*.4,0xb040ff,1);}}
// mailbox: a letter (and a little present) arrives every game day — 10 minutes of play
const MAIL=[["Farmer Ada","Thanks for keeping the fields safe! Here are some seeds.","SEEDS",6],["The Builder","I saw your house — lovely! Some bricks for the next one.","BRICK",8],["Jeweller Ruby","A little something shiny for you.","EMERALD",2],
  ["Baker Tom","Fresh from the oven!","COOKIE",4],["A Moss gnome","hehe hehe. (It left you some mushrooms.)","REDMUSHROOM",2],["Gardener Lily","Flowers for your garden!","ROSE",3],["The wandering peddler","Remember me? A magic bean, free!","MAGICBEAN",1],
  ["Smith Bram","Iron for your tools. Keep them sharp!","IRONINGOT",3],["Your hedgehog friend","snuffle snuffle (an apple, slightly nibbled)","APPLE",2],["Captain Gull","Found this in a bottle at sea.","DIAMOND",1],["Granny Clove","Carrots from my patch, dear.","CARROT",4],["The mail carrier","Sorry I'm late! Have some paper for letters of your own.","PAPER",4]];
function mailUse(t){const k=pk(t.x,t.y,t.z),M=META[k]||(META[k]={mb:1}),now=Date.now();if(M.last&&now-M.last<600000){const m=Math.ceil((600000-(now-M.last))/60000);toast(`📭 No new letters yet — the next one comes in about ${m} minute${m>1?"s":""}.`,2000);return true;}
  M.last=now;let i=Math.floor(Math.random()*MAIL.length);if(MAIL[i][2]==="DIAMOND"&&Math.random()<.6)i=0;const [from,msg,item,n]=MAIL[i];give(ID[item],n);
  burstColor(t.x+.5,t.y+1,t.z+.5,0xffffff,10);tone(880,1320,.15,"sine",.05);toast(`📬 A letter from ${from}: "${msg}" (+${n} ${BL[ID[item]].n})`,4200);saveSoon();return true;}
// bubble gum: blow a big bubble — it lifts you up, then you float down gently
function gumChew(){if(!(count(ID.BUBBLEGUM)>0))return true;takeHeld(1);ME.fx=ME.fx||{};ME.fx.levit=1.8;delete ME.fx.slowfall;fxHud();burstColor(P.x,P.y+1.8,P.z,0xff80c0,14);pop(600,.25,.2);setTimeout(()=>{ME.fx=ME.fx||{};ME.fx.slowfall=Math.max(ME.fx.slowfall||0,6);fxHud();burstColor(P.x,P.y+2,P.z,0xff80c0,18);pop(1800,.08,.3);},1800);swing=1;return true;}
// owls: at night they perch on treetops and hoot — and they warn you when a monster comes close. At sunrise they fly away.
let owlT=0;
function owlTick(dt){owlT-=dt;ME.owlWarn=(ME.owlWarn||0)-dt;const owls=MOBS.filter(m=>m.kind==="owl");
  for(const m of owls){if(m.perch){m.g.position.x=m.perch[0];m.g.position.z=m.perch[2];if(m.g.position.y<m.perch[1])m.g.position.y=m.perch[1];m.vx=m.vz=0;}m.g.rotation.y=Math.atan2(m.g.position.x-P.x,m.g.position.z-P.z);}
  if(owlT>0)return;owlT=3;const night=isNight()&&DIM===0;
  if(!night){for(const m of owls){burstColor(m.g.position.x,m.g.position.y+.4,m.g.position.z,0x9a7a58,8);removeMob(m);}return;}
  if(owls.length<2&&Math.random()<.5){const a=Math.random()*6.283,r=8+Math.random()*14,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),t=topAt(x,z);
    if(t&&BL[t.b].leaf&&!get(x,t.y+1,t.z===undefined?z:z)){const m=addMob("owl",x+.5,t.y+1,z+.5);m.perch=[x+.5,t.y+1,z+.5];}}
  if(ME.owlWarn<=0&&owls.some(o=>Math.hypot(o.g.position.x-P.x,o.g.position.z-P.z)<28)&&MOBS.some(m=>!m.K.animal&&!m.K.neutral&&!m.tamed&&m.hp>0&&Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)<12)){
    ME.owlWarn=25;tone(420,330,.35,"sine",.06);setTimeout(()=>tone(400,320,.45,"sine",.06),450);toast("🦉 Hoo-hoo! An owl spotted a monster close to you.",2200);}}
function v46Held(){if(v47Held())return true;const id=heldId();if(id===ID.BUBBLEGUM)return gumChew();return false;}
function v46Use(t){if(t.b===ID.CRYINGOBSIDIAN||t.b===ID.CRYINGOBSIDIANLIT)return cryingUse(t);if(t.b===ID.MAILBOX)return mailUse(t);return false;}
function v46Eat(id){if(id===ID.BEETROOTSOUP)give(ID.BOWL,1);}
function v46Tick(dt){v47Tick(dt);cryTick(dt);owlTick(dt);}
// ---- 2026-12-10 v45: like the block game, carrots + potatoes (plant them on farmland), baked potatoes, golden carrots and a pocket chest (the same things inside every one); our own hammock naps and sandcastle kit ----
const VEGS=()=>({[ID.CARROT]:[ID.CARROTSPROUT,ID.CARROTPLANT],[ID.POTATO]:[ID.POTATOSPROUT,ID.POTATOPLANT],[ID.BEETROOT]:[ID.BEETROOTSPROUT,ID.BEETROOTPLANT]});
const vegRipe=b=>b===ID.CARROTSPROUT?ID.CARROTPLANT:b===ID.POTATOSPROUT?ID.POTATOPLANT:b===ID.BEETROOTSPROUT?ID.BEETROOTPLANT:0;
function vegPlant(id){const t=target,V=VEGS()[id];if(!t||!V||t.b!==ID.FARMLAND||t.n[1]!==1||get(t.x,t.y+1,t.z))return false;if(!(count(id)>0))return true;
  set(t.x,t.y+1,t.z,V[0]);META[pk(t.x,t.y+1,t.z)]={veg:Date.now()+cropWait()*1.4,p:[t.x,t.y+1,t.z]};takeHeld(1);pop(1200,.06,.2);swing=1;return true;}
function vegGrow(x,y,z){const b=get(x,y,z),R=vegRipe(b);if(!R)return false;set(x,y,z,R);delete META[pk(x,y,z)];burstColor(x+.5,y+.5,z+.5,0x80ff80,8);return true;}
let vegT=0;
function vegTick(dt){vegT-=dt;if(vegT>0)return;vegT=2;const pre=WPRE[DIM],now=Date.now();
  for(const k in META){const M=META[k];if(!M||!M.veg||!M.p)continue;if((/^[ns]/.test(k)?k[0]:"")!==pre)continue;const [x,y,z]=M.p;if(!CHUNKS.has(ck(Math.floor(x/CS),Math.floor(z/CS))))continue;
    if(!vegRipe(get(x,y,z))){delete META[k];continue;}if(now>=M.veg)vegGrow(x,y,z);}}
function vegBreak(t){if(!survival())return;if(t.b===ID.CARROTPLANT)give(ID.CARROT,2+Math.floor(Math.random()*3));if(t.b===ID.POTATOPLANT){give(ID.POTATO,2+Math.floor(Math.random()*3));if(Math.random()<.08){give(ID.POTATO,1);toast("🥔 A bonus potato!",1200);}}
  if(t.b===ID.BEETROOTPLANT)give(ID.BEETROOT,2+Math.floor(Math.random()*2));if(t.b===ID.TALLGRASS&&Math.random()<.05)give([ID.CARROT,ID.POTATO,ID.BEETROOT][Math.floor(Math.random()*3)],1);}
// pocket chest: every pocket chest opens the same 27 slots, wherever (and in whichever world) you are
function pocketOpen(){if(!Array.isArray(CHESTS.pocket))CHESTS.pocket=new Array(27).fill(null);openWin("chest","pocket");WIN.lbl="Pocket chest — the same things are inside every pocket chest";renderWin();pop(300,.4,.25);tone(330,660,.25,"sine",.05);return true;}
// hammock: a daytime nap heals 3 hearts and lets a little time pass (not at night, and not with monsters close)
function hammockUse(){if(isNight()){toast("🌙 Hammocks are for daytime naps — use a bed at night.",1800);return true;}
  if(MOBS.some(m=>!m.K.animal&&!m.K.neutral&&!m.tamed&&Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)<10)){toast("You can't nap — monsters are nearby!",1600);return true;}
  if(ME.napT>0){toast("😊 You're not sleepy yet.",1200);return true;}
  ME.napT=45;ME.hp=Math.min(20,ME.hp+6);clock=(clock+.06)%1;bars();burstColor(P.x,P.y+1.4,P.z,0xc8d8ff,10);tone(600,300,.6,"sine",.04);toast("😴 A lovely nap in the hammock… you feel rested (+3 hearts).",2200);return true;}
// sandcastle kit: right-click the top of sand for a sandstone castle with towers, a gate, a flag and a little moat
function sandcastleUse(){const t=target;if(!t||t.n[1]!==1||![ID.SAND,ID.REDSAND,ID.SANDSTONE].includes(t.b)){toast("🏖️ Point at the top of some sand to build a sandcastle.",1700);return true;}
  const cx=t.x,cz=t.z,y0=t.y+1;if(y0+6>=CH-1){toast("There's no room here.",1400);return true;}
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)for(let y=y0-1;y<=y0+5;y++){const x=cx+dx,z=cz+dz,k=pk(x,y,z),b=get(x,y,z);if(CHESTS[k]||(b&&(BL[b].hard===Infinity||BL[b].portal))||META[k]&&!META[k].rb){toast("Something precious is in the way — try a clearer beach.",1800);return true;}}
  const f=dirOfYaw(),[fx,fz]=FENCEDIR[(f+2)%4];
  for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++){const x=cx+dx,z=cz+dz,m=Math.max(Math.abs(dx),Math.abs(dz));for(let y=y0;y<=y0+5;y++)set(x,y,z,0);
    if(m===4){set(x,y0-1,z,(dx===fx*4&&Math.abs(dz)<=0&&fz===0)||(dz===fz*4&&Math.abs(dx)<=0&&fx===0)?ID.SANDSTONE:ID.WATER);continue;}set(x,y0-1,z,ID.SANDSTONE);
    if(m===3){const corner=Math.abs(dx)===3&&Math.abs(dz)===3,gate=(fx&&dx===fx*3&&Math.abs(dz)<=0)||(fz&&dz===fz*3&&Math.abs(dx)<=0);const top=corner?y0+3:y0+1;
      for(let y=y0;y<=top;y++)if(!(gate&&y<=y0+1))set(x,y,z,ID.SANDSTONE);if((corner||(dx+dz)%2===0)&&!gate)set(x,top+1,z,ID.SANDSTONE);}}
  set(cx,y0,cz,ID.SANDSTONE);set(cx,y0+1,cz,ID.SANDSTONE);set(cx,y0+2,cz,ID.OAKFENCE);set(cx,y0+3,cz,ID.OAKFENCE);set(cx,y0+4,cz,ID.REDWOOL);
  takeHeld(1);swing=1;burstColor(cx+.5,y0+2,cz+.5,0xf0e0a0,24);pop(600,.4,.3);toast("🏰 What a sandcastle! Walk in through the gate.",2200);saveSoon();return true;}
function v45Held(){if(v46Held())return true;const id=heldId(),t=target;if(VEGS()[id]&&vegPlant(id))return true;if(id===ID.SANDCASTLEKIT)return sandcastleUse();
  if(id===ID.BONEMEAL&&t&&vegRipe(t.b)&&count(id)>0){if(Math.random()<.6)vegGrow(t.x,t.y,t.z);else burstColor(t.x+.5,t.y+.5,t.z+.5,0x80ff80,5);takeHeld(1);swing=1;return true;}return false;}
function v45Use(t){if(v46Use(t))return true;if(t.b===ID.POCKETCHEST)return pocketOpen();if(t.b===ID.HAMMOCK)return hammockUse();return false;}
function v45Eat(id){v46Eat(id);if(id===ID.GOLDENCARROT){ME.hp=Math.min(20,ME.hp+4);bars();toast("✨ A golden carrot! You feel stronger (+2 hearts).",1500);}}
function v45Tick(dt){v46Tick(dt);vegTick(dt);if(ME.napT>0)ME.napT-=dt;}
// ---- 2026-12-07 v43: our own ideas (slingshot, paper lanterns, treehouse kit, caramel apples, hedgehogs that look after gardens) and, like the block game, glazed tiles ----
// slingshot: flings a pebble from your bag — quick, a little gravity, 3 damage
const PEBS=[];
function slingUse(){if(ME.slingT>0)return true;if(!(ammoCount(ID.PEBBLE)>0)){toast("🪨 The slingshot needs pebbles — make 4 from a cobblestone.",1800);return true;}
  const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)),m=new THREE.Mesh(new THREE.BoxGeometry(.13,.13,.13),new THREE.MeshBasicMaterial({color:0x8c8c86}));
  m.position.set(P.x,P.y+EYE-.1,P.z).addScaledVector(d,.5);scene.add(m);PEBS.push({m,v:d.multiplyScalar(26),life:3});
  if(MODE!=="creative"){ammoTake(ID.PEBBLE);hud();}
  ME.slingT=.45;swing=1;tone(520,160,.12,"triangle",.06);return true;}
function slingTick(dt){if(ME.slingT>0)ME.slingT-=dt;
  for(let i=PEBS.length-1;i>=0;i--){const B=PEBS[i],p=B.m.position;B.life-=dt;let done=B.life<=0;
    for(let s=0;s<3&&!done;s++){B.v.y-=14*dt/3;const np=p.clone().addScaledVector(B.v,dt/3),b=get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z));
      const hm=MOBS.find(m=>!m.tamed&&!m.keep&&m.hp>0&&Math.hypot(m.g.position.x-np.x,m.g.position.z-np.z)<(m.K.hw||.4)+.15&&np.y>m.g.position.y-.05&&np.y<m.g.position.y+(m.K.h||1));
      if(hm){hitMob(hm,3,B.v.x,B.v.z);burstColor(np.x,np.y,np.z,0x9a9a90,6);done=true;break;}
      if(solid(b)){burstColor(p.x,p.y,p.z,0x9a9a90,4);tone(900,700,.04,"square",.03);done=true;break;}
      if(np.y<1){done=true;break;}p.copy(np);}
    if(done){scene.remove(B.m);PEBS.splice(i,1);}}}
// treehouse kit: right-click a tree trunk — a plank deck with railings, a roof, a ladder up the trunk, a chest and paper lanterns
function treehouseUse(){const t=target;if(!t||!/log|stem/i.test(BL[t.b].n)){toast("🌳 Point at a tree trunk to build a treehouse.",1700);return true;}
  const L=t.b,tx=t.x,tz=t.z;let by=t.y;while(by>1&&get(tx,by-1,tz)===L)by--;const py=by+4;
  if(py+5>=CH-1){toast("There's no room for a treehouse here.",1500);return true;}
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let y=by;y<=py+4;y++){const x=tx+dx,z=tz+dz,k=pk(x,y,z),b=get(x,y,z);
    if(CHESTS[k]||(b&&(BL[b].hard===Infinity||BL[b].portal))||META[k]&&!META[k].rb){toast("Something precious is in the way — try another tree.",1800);return true;}}
  const free=b=>!b||BL[b].plant||BL[b].leaf||BL[b].water,ax=Math.abs(P.x-(tx+.5))>Math.abs(P.z-(tz+.5)),sx=ax?(P.x>tx+.5?1:-1):0,sz=ax?0:(P.z>tz+.5?1:-1),lx=tx+sx,lz=tz+sz;
  const lid=LADDERV[sz===1?0:sx===-1?1:sz===-1?2:3];for(let y=by;y<=py;y++)if(free(get(lx,y,lz)))set(lx,y,lz,lid);
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){if(!dx&&!dz)continue;const x=tx+dx,z=tz+dz,edge=Math.abs(dx)===3||Math.abs(dz)===3,corner=Math.abs(dx)===3&&Math.abs(dz)===3;
    if(!(x===lx&&z===lz)&&free(get(x,py,z)))set(x,py,z,ID.PLANKS);for(let y=py+3;y>=py+1;y--)if(BL[get(x,y,z)].leaf||BL[get(x,y,z)].plant)set(x,y,z,0);
    if(corner)for(let y=py+1;y<=py+3;y++)set(x,y,z,ID.OAKFENCE);else if(edge&&free(get(x,py+1,z)))set(x,py+1,z,ID.OAKFENCE);
    if(free(get(x,py+4,z)))set(x,py+4,z,ID.PLANKS);}
  const spots=[[2,2],[-2,2],[2,-2],[-2,-2]].filter(([a,b])=>!(tx+a===lx&&tz+b===lz));
  set(tx+spots[0][0],py+1,tz+spots[0][1],ID.CHEST);set(tx+spots[1][0],py+1,tz+spots[1][1],ID.REDPAPERLANTERN);set(tx+spots[2][0],py+1,tz+spots[2][1],ID.YELLOWPAPERLANTERN);
  takeHeld(1);swing=1;burstColor(tx+.5,py+1.5,tz+.5,0x8adf6a,24);pop(500,.5,.3);tone(420,840,.4,"sine",.06);toast("🌳 Your treehouse is ready! Climb the ladder by the trunk.",2400);saveSoon();return true;}
// hedgehogs: shy garden visitors. Get close (or run at them) and they curl into a prickly ball — punching one by hand pricks you.
// Feed one berries or an apple and it stays as a garden friend: crops near it grow faster.
function hedgeTick(dt){for(const m of MOBS){if(m.kind!=="hedgehog"||m.hp<=0)continue;const p=m.g.position,d=Math.hypot(P.x-p.x,P.z-p.z),fast=Math.hypot(P.vx||0,P.vz||0)>4.6,near=Math.abs(P.y-p.y)<2;
    if(!m.keep&&(m.hurtT>0||near&&(d<1.5||d<3.2&&fast))){if(!(m.curl>0)){m.cx=p.x;m.cz=p.z;}m.curl=3.5;}
    if(m.curl>0){m.curl-=dt;p.x=m.cx;p.z=m.cz;m.vx=m.vz=0;m.flee=0;}
    const c=m.curl>0?1:0;m.cv=(m.cv||0)+(c-(m.cv||0))*Math.min(1,dt*8);m.g.scale.set(1-m.cv*.08,1-m.cv*.28,1-m.cv*.34);
    if(m.keep){m.helpT=(m.helpT===undefined?6:m.helpT)-dt;if(m.helpT<=0){m.helpT=6;hedgeHelp(p);}}}}
function hedgeHelp(p){for(let k=0;k<14;k++){const x=Math.floor(p.x)+Math.floor(Math.random()*11)-5,z=Math.floor(p.z)+Math.floor(Math.random()*11)-5;
    for(let y=Math.floor(p.y)-2;y<=Math.floor(p.y)+2;y++){const ci=CROPS.indexOf(get(x,y,z));if(ci>=0&&ci<3){set(x,y,z,CROPS[ci+1]);burstColor(x+.5,y+.6,z+.5,0x7ee860,6);return true;}if(vegGrow(x,y,z))return true;}}return false;}
function hedgeFeed(m){if(m.keep){toast("🦔 This hedgehog is already your garden friend.",1400);return true;}takeHeld(1);m.keep=true;m.curl=0;
  for(let i=0;i<3;i++)burstColor(m.g.position.x,m.g.position.y+.6+i*.2,m.g.position.z,0xff6a8a,6);tone(1800,2400,.12,"sine",.04);
  toast("🦔 The hedgehog loves it! It will stay and look after your plants — crops near it grow faster.",2600);saveSoon();return true;}
function hedgePrick(m){if(m.kind!=="hedgehog"||!(m.curl>0)||(BL[heldId()]||{}).tool)return false;ME.atkCool=.35;swing=1;hurtMe(1,P.x-m.g.position.x,P.z-m.g.position.z,"A prickly hedgehog got you");toast("🦔 Ouch! A curled-up hedgehog is prickly.",1500);return true;}
function v43Eat(id){v45Eat(id);if(id===ID.CARAMELAPPLE){ME.fx=ME.fx||{};ME.fx.swift=Math.max(ME.fx.swift||0,30);fxHud();toast("🍎 Crunchy caramel! You feel speedy.",1400);}}
function v43Held(){if(v45Held())return true;const id=heldId();if(id===ID.SLINGSHOT)return slingUse();if(id===ID.TREEHOUSEKIT)return treehouseUse();
  if(id===ID.THORNBERRIES||id===ID.APPLE||id===ID.GLOWBERRIES){const mh=mobAim();if(mh&&mh.m.kind==="hedgehog"&&(!target||mh.t<target.t))return hedgeFeed(mh.m);}return false;}
function v43Tick(dt){v45Tick(dt);slingTick(dt);hedgeTick(dt);}
const LIT=[];let tntMats=null;
function tntMaterials(){if(tntMats)return tntMats;const m=n=>{const c=document.createElement("canvas");c.width=c.height=16;const t=TL[n];c.getContext("2d").drawImage(AT,(t%AC_)*T,Math.floor(t/AC_)*T,T,T,0,0,16,16);
    const tx=new THREE.CanvasTexture(c);tx.magFilter=tx.minFilter=THREE.NearestFilter;if("colorSpace" in tx)tx.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tx});};
  const s=m("tnt_side");return tntMats=[s,s,m("tnt_top"),m("tnt_bottom"),s,s];}
function lightTNT(x,y,z,fuse){const mats=tntMaterials().map(mt=>mt.clone()),mesh=new THREE.Mesh(new THREE.BoxGeometry(.98,.98,.98),mats);mesh.position.set(x+.5,y+.5,z+.5);scene.add(mesh);LIT.push({x,y,z,t:fuse,mesh,vy:0});pop(5200,1.2,.12);}
function stepLit(dt){for(let i=LIT.length-1;i>=0;i--){const L=LIT[i];L.t-=dt;const p=L.mesh.position;
    if(!solid(get(Math.floor(p.x),Math.floor(p.y-.52),Math.floor(p.z)))){L.vy-=20*dt;p.y+=L.vy*dt;if(solid(get(Math.floor(p.x),Math.floor(p.y-.5),Math.floor(p.z)))){p.y=Math.floor(p.y-.5)+1.5;L.vy=0;}}
    const fl=Math.sin(L.t*(L.t<1.5?30:12))>0;L.mesh.material.forEach(mt=>mt.color.setScalar(fl?2.2:1));L.mesh.scale.setScalar(1+(L.t<.5?(.5-L.t)*.3:0));
    if(Math.random()<dt*20)burstColor(p.x,p.y+.55,p.z,0xaaaaaa,1);
    if(L.t<=0){LIT.splice(i,1);scene.remove(L.mesh);L.mesh.geometry.dispose();boom(p.x,p.y,p.z,4);}}}
function boom(cx,cy,cz,r){pvpBoom(cx,cy,cz,r);fxSend("boom",cx,cy,cz,r);const keep=new Set([ID.SHELLBOX,ID.ARMOURSTAND,ID.ITEMFRAME,ID.BARREL,ID.SMOKER,ID.BLASTFURNACE,ID.STARCHEST,ID.VAULT,ID.VAULTOPEN,ID.WINDCAGE,ID.BEDROCK,ID.OBSIDIAN,ID.CHEST,ID.FURNACE,ID.WATER,ID.LAVA]);let n=0;
  for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)for(let dz=-r;dz<=r;dz++){const d=Math.hypot(dx,dy,dz);if(d>r-.4+Math.random()*.8)continue;const x=Math.floor(cx+dx),y=Math.floor(cy+dy),z=Math.floor(cz+dz),b=get(x,y,z);
    if(!b||keep.has(b)||BL[b].hard===Infinity)continue;if(b===ID.TNT){set(x,y,z,0);lightTNT(x,y,z,.4+Math.random()*.6);continue;}
    if(BL[b].shape==="door"){const oy=BL[b].top?y-1:y+1;if(BL[get(x,oy,z)].shape==="door")set(x,oy,z,0);}
    set(x,y,z,0);if(MODE==="survival"&&Math.random()<.25&&!BL[b].plant&&!BL[b].leaf)give(dropOf(b),1);if(++n%6===0)burst(x,y,z,b,true);}
  for(let i=0;i<5;i++)burstColor(cx,cy,cz,i<2?0xffa020:0x777777,12);
  pop(260,1.1,1);tone(90,30,.7,"sawtooth",.25);
  const me=Math.hypot(P.x-cx,P.y+.9-cy,P.z-cz);if(me<r*2){const k=1-me/(r*2);ME.iframe=0;hurtMe(Math.max(1,Math.round(k*r*5)),P.x-cx,P.z-cz,"You were blown up!");const l=me||1;P.vx+=(P.x-cx)/l*k*14;P.vz+=(P.z-cz)/l*k*14;P.vy+=k*9;}
  for(const m of MOBS.slice()){const q=m.g.position,d=Math.hypot(q.x-cx,q.y+.5-cy,q.z-cz);if(d<r*2)hitMob(m,Math.round((1-d/(r*2))*r*6),q.x-cx,q.z-cz);}
  shake=Math.max(shake,Math.min(1,(r*2-Math.min(me,r*2))/(r*2)+.15));}
let shake=0;

// ---------------- the inventory, crafting table, furnace and chests — laid out the way block-game players know them ----------------
// (2026-11-29, Barbara: "I can't access the crafting table, and the inventory when you press E should look just like Minecraft")
// E opens your inventory: armour, a picture of you, a 2×2 crafting square → result, 27 slots and the hotbar. A crafting table (right
// click it) gives a 3×3 square. Recipes are shapes. Click to pick up a stack and click to put it down; right click to take half or put one;
// shift-click to send a stack across. The 📖 recipe book shows every recipe and fills the square for you.
const SL=new Array(36).fill(null),ARM=[null,null,null,null],CRAFT=new Array(9).fill(null);   // SL 0–8 hotbar, 9–35 the inventory; ARM head, chest, legs, feet
const CHESTS={},FURN={};let CUR=null,WIN=null,bookOn=false;
const maxOf=id=>BL[id].stack||((BL[id].tool||BL[id].armor)?1:64);
const DUR=[0,60,132,251,1562,2031];
const heldId=()=>SL[SEL]?SL[SEL].id:0;
function count(id){if(MODE==="creative")return Infinity;let n=0;for(const s of SL)if(s&&s.id===id)n+=s.n;return n;}
function addTo(arr,idx,st){for(const i of idx){const s=arr[i];if(s&&s.id===st.id&&s.n<maxOf(s.id)){const m=Math.min(st.n,maxOf(s.id)-s.n);s.n+=m;st.n-=m;if(!st.n)return 0;}}
  for(const i of idx){if(!arr[i]){const m=Math.min(st.n,maxOf(st.id));arr[i]=Object.assign({},st,{n:m});st.n-=m;if(!st.n)return 0;}}return st.n;}
const HOTI=[0,1,2,3,4,5,6,7,8],MAINI=Array.from({length:27},(_,i)=>i+9),ALLI=[...HOTI,...MAINI];
function give(id,n){if(!id||!n||MODE==="creative")return;const left=addTo(SL,ALLI,{id,n});if(left){toast("Your bag is full — it dropped on the ground.",1500);spawnDrop({id,n:left},P.x,P.y+1,P.z,0,0);}hud();saveSoon();}
function takeHeld(n){if(MODE==="creative"||MOD("infinite"))return;const s=SL[SEL];if(!s)return;s.n-=n||1;if(s.n<=0)SL[SEL]=null;hud();saveSoon();}
function wearHeld(){if(MODE==="creative")return;const s=SL[SEL];if(!s||!BL[s.id].tool)return;if(lvOf(s,"unb")&&Math.random()<lvOf(s,"unb")/(lvOf(s,"unb")+1))return;s.d=(s.d||0)+1;if(s.d>=(BL[s.id].dur||DUR[BL[s.id].tier])){SL[SEL]=null;toast(`Your ${BL[s.id].n.toLowerCase()} broke!`,1800);pop(3000,.25,.3);}hud();}
const armorPts=()=>ARM.reduce((a,s)=>a+(s?BL[s.id].armor.pts:0),0);

// recipes: shapes in a 3×3 (or 2×2) square; P = any planks, W = any wool
const PL=()=>[ID.PLANKS,ID.BIRCHPLANKS,ID.SPRUCEPLANKS,ID.JUNGLEPLANKS,ID.ACACIAPLANKS,ID.CHERRYPLANKS],WOOLS=()=>[ID.WHITEWOOL,ID.REDWOOL,ID.BLUEWOOL,ID.YELLOWWOOL,ID.GREENWOOL,ID.BLACKWOOL,ID.PURPLEWOOL,ID.ORANGEWOOL,ID.PINKWOOL];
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
 RP(["XXX","XXX","XXX"],{X:ID.RUBYORE},"RUBYBLOCK"),RP(["XXX","XXX","XXX"],{X:[ID.LAPIS,ID.LAPISORE]},"LAPISBLOCK"),RP(["XXX","XXX","XXX"],{X:[ID.EMERALD,ID.EMERALDORE]},"EMERALDBLOCK"),
 RP(["XXX","XXX","XXX"],{X:ID.WHEAT},"HAYBALE"),RP(["XXX","XXX","XXX"],{X:ID.MELONSLICE},"MELON"),RP(["XXX","XXX","XXX"],{X:ID.BONE},"BONEBLOCK"),
 RSL([ID.COBBLESTONE,ID.LEAVES],"MOSSYCOBBLESTONE"),RSL([ID.WHITEWOOL,ID.REDFLOWER],"REDWOOL"),RSL([ID.WHITEWOOL,ID.YELLOWFLOWER],"YELLOWWOOL"),RSL([ID.WHITEWOOL,ID.BLUEFLOWER],"BLUEWOOL"),
 RSL([ID.WHITEWOOL,ID.CACTUS],"GREENWOOL"),RSL([ID.WHITEWOOL,ID.COAL],"BLACKWOOL"),RSL([ID.WHITEWOOL,ID.LAPISORE],"PURPLEWOOL"),RSL([ID.WHITEWOOL,ID.PUMPKIN],"ORANGEWOOL"),
 RSL([ID.WHITEWOOL,ID.REDFLOWER,ID.WHITEWOOL],"PINKWOOL",2),RSL([ID.DIRT,ID.GRAVEL],"PATH",2),RSL([ID.CLAY,ID.SAND],"TERRACOTTA",2),
 // 2026-12-01
 ...[["WOODEN",PL()],["STONE",[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE]],["IRON",ID.IRONINGOT],["DIAMOND",ID.DIAMOND]].map(([w,m])=>RP(["MM"," S"," S"],{M:m,S:ID.STICK},w+"HOE")),
 RSL([ID.BONE],"BONEMEAL",3),RSL([ID.WHEAT],"SEEDS",2),RSL([ID.IRONINGOT,ID.FLINT],"FLINTANDSTEEL"),RP(["I I"," I "],{I:ID.IRONINGOT},"BUCKET"),
 RP([" TS","T S"," TS"],{T:ID.STICK,S:ID.STRING},"BOW"),RP(["F","S","E"],{F:ID.FLINT,S:ID.STICK,E:ID.FEATHER},"ARROW",4),RP(["GSG","SGS","GSG"],{G:ID.GUNPOWDER,S:ID.SAND},"TNT"),
 RP(["PP","PP","PP"],{P:PL()},"OAKDOOR",3),RP(["S S","SSS","S S"],{S:ID.STICK},"LADDER",3),RP(["GGG","GGG"],{G:ID.GLASS},"GLASSPANE",16),RP(["PSP","PSP"],{P:PL(),S:ID.STICK},"OAKFENCE",3),
 ...[["OAK",PL()],["COBBLESTONE",ID.COBBLESTONE],["STONE",ID.STONE],["STONEBRICK",ID.STONEBRICKS],["SANDSTONE",ID.SANDSTONE]].map(([w,m])=>RP(["MMM"],{M:m},w+"SLAB",6)),
 ...[["OAK",PL()],["COBBLESTONE",ID.COBBLESTONE],["STONEBRICK",ID.STONEBRICKS]].map(([w,m])=>RP(["M  ","MM ","MMM"],{M:m},w+"STAIRS",4)),
 // 2026-12-01 v6
 RP(["L"],{L:ID.JUNGLELOG},"JUNGLEPLANKS",4),RP(["L"],{L:ID.ACACIALOG},"ACACIAPLANKS",4),RP(["L"],{L:ID.CHERRYLOG},"CHERRYPLANKS",4),RP(["B","B"],{B:ID.BAMBOO},"STICK",2),
 RSL([ID.SUGARCANE],"SUGAR"),RP(["CCC"],{C:ID.SUGARCANE},"PAPER",3),RSL([ID.PAPER,ID.PAPER,ID.PAPER,ID.LEATHER],"BOOK"),RP(["PPP","BBB","PPP"],{P:PL(),B:ID.BOOK},"BOOKSHELF"),
 RP(["MMM","SES","WWW"],{M:ID.MILKBUCKET,S:ID.SUGAR,E:ID.EGG,W:ID.WHEAT},"CAKE"),RSL([ID.PUMPKIN,ID.SUGAR,ID.EGG],"PUMPKINPIE"),
 RP(["XXX","XXX","XXX"],{X:ID.COPPERINGOT},"COPPERBLOCK"),RSL([ID.COPPERBLOCK],"COPPERINGOT",9),RP(["AA","AA"],{A:ID.AMETHYSTSHARD},"AMETHYSTBLOCK"),
 RP(["A","C","C"],{A:ID.AMETHYSTSHARD,C:ID.COPPERINGOT},"SPYGLASS"),RP([" I ","ICI"," I "],{I:ID.IRONINGOT,C:ID.COPPERINGOT},"COMPASS"),RP([" G ","GCG"," G "],{G:ID.GOLDINGOT,C:ID.COPPERINGOT},"CLOCK"),
 RP(["I","T"],{I:ID.IRONINGOT,T:ID.TORCH},"LANTERN"),RP(["I I","ISI","I I"],{I:ID.IRONINGOT,S:ID.STICK},"RAIL",16),RP(["G G","GSG","G G"],{G:ID.GOLDINGOT,S:ID.STICK},"GOLDRAIL",6),
 RP(["I I","III"],{I:ID.IRONINGOT},"MINECART"),RP(["PPP","PDP","PPP"],{P:PL(),D:ID.DIAMOND},"JUKEBOX"),RP(["CCC","CAC","CCC"],{C:ID.COAL,A:ID.AMETHYSTSHARD},"MUSICDISC"),RP(["QQ","QQ"],{Q:ID.QUARTZ},"QUARTZBLOCK"),
 RP(["GG","GG"],{G:ID.GLOWSTONE},"LAMP",4),
 // 2026-12-01 v10
 RP([" B ","DOD","OOO"],{B:ID.BOOK,D:ID.DIAMOND,O:ID.OBSIDIAN},"ENCHANTINGTABLE"),
 RSL([ID.SHADOWPEARL,ID.GLOWSTONE],"STAREYE"),
 RP(["PPP","PCP","PPP"],{P:ID.PAPER,C:ID.COMPASS},"MAP"),...["WHITE","RED","BLUE","YELLOW","GREEN","BLACK","PURPLE","ORANGE","PINK"].map(c=>RP(["WW"],{W:ID[c+"WOOL"]},c+"CARPET",3)),
 RP(["SPS","SPS"],{S:ID.STICK,P:PL()},"FENCEGATE"),RP(["PPP","PPP"],{P:PL()},"TRAPDOOR",2),RP(["III","III"],{I:ID.IRONINGOT},"IRONBARS",16),
 RP(["SS","SS"],{S:ID.GRANITE},"POLISHEDGRANITE",4),RP(["SS","SS"],{S:ID.DIORITE},"POLISHEDDIORITE",4),RP(["SS","SS"],{S:ID.ANDESITE},"POLISHEDANDESITE",4),
 RP([" PP"," SP","S  "],{P:ID.PRISMARINE||ID.IRONINGOT,S:ID.STICK},"TRIDENT"),
 RP(["XXX","XXX","XXX"],{X:ID.REDSTONEDUST},"REDSTONEBLOCK"),RSL([ID.REDSTONEBLOCK],"REDSTONEDUST",9),RP(["R","S"],{R:ID.REDSTONEDUST,S:ID.STICK},"REDSTONETORCH"),RP(["S","C"],{S:ID.STICK,C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE]},"LEVER"),
 RSL([ID.STONE],"STONEBUTTON"),RP(["SS"],{S:ID.STONE},"PRESSUREPLATE"),RP([" R ","RGR"," R "],{R:ID.REDSTONEDUST,G:ID.GLOWSTONE},"REDSTONELAMP"),
 RP(["PPP","CIC","CRC"],{P:PL(),C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE],I:ID.IRONINGOT,R:ID.REDSTONEDUST},"PISTON"),RP(["S","P"],{S:ID.SLIMEBALL,P:ID.PISTON},"STICKYPISTON"),RP(["PPP","PRP","PPP"],{P:PL(),R:ID.REDSTONEDUST},"NOTEBLOCK"),RSL([ID.PAPER,ID.GUNPOWDER],"FIREWORKROCKET",3),RP([" S ","SCS","LLL"],{S:ID.STICK,C:ID.COAL,L:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG]},"CAMPFIRE"),RP(["SS","SS"],{S:ID.STARSTONE},"STARBRICKS",4),RP(["G G"," G "],{G:ID.GLASS},"GLASSBOTTLE",3),RP([" Q ","CCC"],{Q:ID.QUARTZ,C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE]},"BREWINGSTAND"),
 RP(["PIP","PPP"," P "],{P:PL(),I:ID.IRONINGOT},"SHIELD"),RP(["PPP","PPP"," S "],{P:PL(),S:ID.STICK},"SIGN",3),RP(["C","C","C"],{C:ID.COPPERINGOT},"LIGHTNINGROD"),RSL([ID.LAPISBLOCK],"LAPIS",9),RP(["XXX","XXX","XXX"],{X:ID.SLIMEBALL},"SLIMEBLOCK"),RSL([ID.SLIMEBLOCK],"SLIMEBALL",9),RP(["SS","SS"],{S:ID.SNOWBALL},"SNOW"),
 RSL([ID.WHITEWOOL,ID.INKSAC],"BLACKWOOL"),RSL([ID.HONEYBOTTLE],"SUGAR",3),RP(["PPP","HHH","PPP"],{P:PL(),H:ID.HONEYBOTTLE},"BEEHIVE"),RP(["L"],{L:ID.CRIMSONSTEM},"SPRUCEPLANKS",4),RP(["P P","PPP"],{P:PL()},"BOAT"),RP(["  S"," SL","S L"],{S:ID.STICK,L:ID.STRING},"FISHINGROD"),RP(["LLL","LIL"],{L:ID.LEATHER,I:ID.IRONINGOT},"SADDLE"),RSL([ID.EMERALDBLOCK],"EMERALD",9),RP(["SS","SS"],{S:ID.REDSAND},"REDSANDSTONE"),RSL([ID.COBBLESTONE,ID.MOSS],"MOSSYCOBBLESTONE"),
 ...[["RED",ID.REDFLOWER],["BLUE",ID.BLUEFLOWER],["YELLOW",ID.YELLOWFLOWER],["GREEN",ID.CACTUS]].map(([c,dye])=>RP(["GGG","GDG","GGG"],{G:ID.GLASS,D:dye},c+"GLASS",8)),
 ...[["ORANGE",ID.PUMPKIN],["YELLOW",ID.YELLOWFLOWER],["WHITE",ID.BONEMEAL],["BROWN",ID.DIRT]].map(([c,dye])=>RP(["TTT","TDT","TTT"],{T:ID.TERRACOTTA,D:dye},c+"TERRACOTTA",8))];
RECIPES.push(RP(["SIS","TFT"," S "],{S:ID.STICK,I:ID.IRONINGOT,T:ID.STRING,F:ID.FLINT},"CROSSBOW"),RP(["BBB"," I ","III"],{B:ID.IRONBLOCK,I:ID.IRONINGOT},"ANVIL"),
  RP(["F","C","S"],{F:ID.FEATHER,C:ID.COPPERINGOT,S:ID.STICK},"BRUSH"),RP([" S ","S S"," S "],{S:[ID.POTTERYSHERD,ID.BRICK]},"DECORATEDPOT"),RP(["TRT","SSS"],{T:ID.REDSTONETORCH,R:ID.REDSTONEDUST,S:ID.STONE},"REPEATER"),
  RSL([ID.EMBERSCRAP,ID.EMBERSCRAP,ID.EMBERSCRAP,ID.EMBERSCRAP,ID.GOLDINGOT,ID.GOLDINGOT,ID.GOLDINGOT,ID.GOLDINGOT],"EMBERSTEELINGOT"),RP(["II","PP","PP"],{I:ID.IRONINGOT,P:PL()},"SMITHINGTABLE"),
  RP(["CCC","CBC","CRC"],{C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE],B:ID.BOW,R:ID.REDSTONEDUST},"DISPENSER"),RP(["SS","SS"],{S:ID.SNOW},"SNOWBLOCK",4),
  RP([" E ","ECE"," E "],{E:ID.ECHOSHARD,C:ID.COMPASS},"RECOVERYCOMPASS"),RP(["GGG","GEG","OOO"],{G:ID.GLASS,E:ID.ECHOSHARD,O:ID.OBSIDIAN},"BEACON"),RP(["I I","ICI"," I "],{I:ID.IRONINGOT,C:ID.CHEST},"HOPPER"));
RECIPES.push(RP([" I","I "],{I:ID.IRONINGOT},"SHEARS"),RP(["CCC","RRQ","CCC"],{C:ID.COBBLESTONE,R:ID.REDSTONEDUST,Q:ID.QUARTZ},"OBSERVER"),RP(["S S","S S","SSS"],{S:ID.OAKSLAB},"COMPOSTER"),
  RP(["I I","I I","III"],{I:ID.IRONINGOT},"CAULDRON"),RP(["BSB","B B","B B"],{B:ID.BAMBOO,S:ID.STRING},"SCAFFOLDING",6),RP(["TST","P P"],{T:ID.STICK,S:ID.STONESLAB,P:PL()},"GRINDSTONE"),RP([" I ","SSS"],{I:ID.IRONINGOT,S:ID.STONE},"STONECUTTER"),
  RP(["PSP","P P","PSP"],{P:PL(),S:ID.OAKSLAB},"BARREL"),RP([" L ","LFL"," L "],{L:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG],F:ID.FURNACE},"SMOKER"),RP(["III","IFI","SSS"],{I:ID.IRONINGOT,F:ID.FURNACE,S:ID.SMOOTHSTONE},"BLASTFURNACE"),RP([" S ","GGG","G G"],{S:ID.STICK,G:ID.GOLDINGOT},"BELL"),
  RP(["OOO","OEO","OOO"],{O:ID.OBSIDIAN,E:ID.STAREYE},"STARCHEST"),RSL([ID.GUSTROD],"WINDCHARGE",4),RP(["H","R"],{H:ID.HEAVYCORE,R:ID.GUSTROD},"SMASHER"),RP(["S  ","SSS","S S"],{S:ID.SHELLSCUTE},"WOLFARMOUR"),RP(["CC","CC"],{C:ID.COPPERBLOCK},"COPPERBRICKS",4),RP(["SC","CS"],{S:ID.STONEBRICKS,C:ID.COBBLESTONE},"ASHSTONEBRICKS",4),
  RP(["SS","SS"],{S:ID.SEASHARD},"SEASTONE"),RP(["SSS","SSS","SSS"],{S:ID.SEASHARD},"SEASTONEBRICKS"),RP(["SCS","CCC","SCS"],{S:ID.SEASHARD,C:ID.SEACRYSTALS},"SEALAMP"),RP(["SS ","SB ","  S"],{S:ID.STRING,B:ID.SLIMEBALL},"LEAD",2),RP(["  S"," P ","P  "],{S:ID.STRING,P:ID.PAPER},"NAMETAG"),
  RP(["P P"," P "],{P:PL()},"BOWL",4),RSL([ID.REDMUSHROOM,ID.BROWNMUSHROOM,ID.BOWL],"MUSHROOMSTEW"),RP(["RR","RR"],{R:ID.RESINCLUMP},"RESINBRICKS"),
  RP(["S","C","S"],{S:ID.SHELLSCUTE,C:ID.CHEST},"SHELLBOX"),RP(["SSS"," S ","SBS"],{S:ID.STICK,B:ID.STONESLAB},"ARMOURSTAND"),RP(["SSS","SLS","SSS"],{S:ID.STICK,L:ID.LEATHER},"ITEMFRAME"),RP([" C ","CGC"," R "],{C:ID.COPPERBLOCK,G:ID.GLOWSTONE,R:ID.REDSTONEDUST},"COPPERBULB",4),RP(["HH","HH"],{H:ID.HONEYBOTTLE},"HONEYBLOCK"),
  RP(["C","T"],{C:ID.CARVEDPUMPKIN,T:ID.TORCH},"PUMPKINLANTERN"),RP(["PP","PP"],{P:ID.POPPEDSKYFRUIT},"SKYBRICKS",4),RP(["H","C","H"],{H:ID.STARSHELLHUSK,C:ID.CHEST},"SHELLBOX"),
  RP(["S","H"],{S:ID.STRING,H:ID.HONEYCOMB},"CANDLE"),RP(["  I"," S ","T  "],{I:ID.IRONINGOT,S:ID.STICK,T:ID.STRING},"GRAPPLINGHOOK"),RP(["SSS","III"],{S:ID.SLIMEBALL,I:ID.IRONINGOT},"BOUNCEPAD",2),RP(["PPP","PAP"," S "],{P:PL(),A:ID.PAPER,S:ID.STICK},"TASKBOARD"),RP(["WWW","SCS","PPP"],{W:WOOLS(),S:ID.STRING,C:ID.CAMPFIRE,P:PL()},"HOTAIRBALLOON"),RP(["S","P","P"],{S:ID.STRING,P:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG]},"ZIPLINEPOST",2),RP([" G ","GCG"," G "],{G:ID.GOLDINGOT,C:ID.CHEST},"MYSTERYBOX"),RSL([ID.GLASSBOTTLE,ID.SNOWBALL,ID.GUNPOWDER],"STORMJAR"),RP(["C","M","G"],{C:ID.COPPERINGOT,M:ID.MOSS,G:ID.GOLDINGOT},"GNOMEFINDER"),RP(["DDD","DGD","DDD"],{D:ID.STARDUST,G:ID.GLASS},"STARLANTERN",2),RP(["SSS","SCS","SSS"],{S:ID.STONEBRICKS,C:ID.COMPASS},"HOMESTONE"),...["RED","BLUE","YELLOW","GREEN"].map(c=>RP(["WWW","WWW"," S "],{W:ID[c+"WOOL"],S:ID.STICK},c+"BANNER")));
RECIPES.push(RP(["SBS"],{S:ID.STARDUST,B:ID.LEATHERBOOTS},"RAINBOWBOOTS"),RP(["S S","PPP"],{S:ID.STICK,P:PL()},"SLED"),RP(["LLL","PCP","PPP"],{L:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG],C:ID.CHEST,P:PL()},"CABINKIT"),
  RP(["SPS"," T "],{S:ID.STICK,P:ID.PAPER,T:ID.STRING},"KITE"),RP(["SSS","SWS","SSS"],{S:ID.STICK,W:WOOLS()},"PAINTING"),RP(["C C"," C "],{C:ID.CLAY},"FLOWERPOT"),RP(["LLL","GWG"],{L:ID.LEATHER,G:ID.GLASS,W:WOOLS()},"HARNESS"));
RECIPES.push(RP(["I I","IRI"," G "],{I:ID.IRONINGOT,R:ID.REDSTONEDUST,G:ID.GOLDINGOT},"TREASUREDETECTOR"),RP(["F","S"],{F:ID.FEATHER,S:ID.STICK},"PAINTBRUSH"),RP(["  B"," S ","S  "],{B:ID.SLIMEBALL,S:ID.STICK},"BUBBLEWAND"),RP(["I","I","I"],{I:ID.IRONINGOT},"CHAIN",3));
RECIPES.push(RP(["IGI","I I","P P"],{I:ID.IRONINGOT,G:ID.GOLDINGOT,P:ID.GUNPOWDER},"JETPACK"),RP(["AAA","SOS"],{A:ID.AMETHYSTSHARD,S:ID.STONE,O:ID.OBSIDIAN},"WARPPAD",2),RP(["L L","I I"],{L:ID.LEATHER,I:ID.IRONINGOT},"ICESKATES"),RP([" R ","RWR"," R "],{R:ID.REDSTONEDUST,W:ID.WHITEWOOL},"TARGET"));
PEDGOODS.push(["EMERALD",2,"BIGDRIPLEAF",2],["EMERALD",1,"WILDFLOWERS",4]);
RECIPES.push(RP(["S","I","B"],{S:ID.STICK,I:ID.IRONINGOT,B:ID.SLIMEBALL},"POGOSTICK"),RP(["I  ","IBI"," I "],{I:ID.IRONINGOT,B:ID.BUCKET},"WATERINGCAN"),RP(["PGP","PNP"],{P:PL(),G:ID.GOLDINGOT,N:ID.NOTEBLOCK},"MUSICBOX"),RP(["  I"," S ","S  "],{I:ID.IRONINGOT,S:ID.STICK},"SPEAR"),RP(["N","C","S"],{N:ID.COPPERINGOT,C:ID.COAL,S:ID.STICK},"COPPERTORCH",4));
PEDGOODS.push(["EMERALD",2,"FIREFLYBUSH",1],["EMERALD",1,"CACTUSFLOWER",2]);
RECIPES.push(RP(["T","L","T"],{T:ID.STRING,L:ID.LADDER},"ROPELADDER"),RP([" G ","GQG"," S "],{G:ID.GOLDINGOT,Q:ID.GLASS,S:ID.STICK},"MAGICMIRROR"),RP([" TT"," ST","S  "],{T:ID.STRING,S:ID.STICK},"BUTTERFLYNET"),RSL([ID.MUD,ID.WHEAT],"PACKEDMUD"),RP(["MM","MM"],{M:ID.PACKEDMUD},"MUDBRICKS",4),
 ...(m=>[RP(["MMM"," S "," S "],{M:m,S:ID.STICK},"COPPERPICKAXE"),RP(["MM","MS"," S"],{M:m,S:ID.STICK},"COPPERAXE"),RP(["M","S","S"],{M:m,S:ID.STICK},"COPPERSHOVEL"),RP(["M","M","S"],{M:m,S:ID.STICK},"COPPERSWORD"),RP(["MM"," S"," S"],{M:m,S:ID.STICK},"COPPERHOE"),
   RP(["MMM","M M"],{M:m},"COPPERHELMET"),RP(["M M","MMM","MMM"],{M:m},"COPPERCHESTPLATE"),RP(["MMM","M M","M M"],{M:m},"COPPERLEGGINGS"),RP(["M M","M M"],{M:m},"COPPERBOOTS")])(ID.COPPERINGOT));
PEDGOODS.push(["EMERALD",1,"KELP",8],["EMERALD",3,"MAGICMIRROR",1]);
RECIPES.push(RP([" P ","P  "," P "],{P:PL()},"BOOMERANG"),RSL([ID.SEEDS,ID.BONEMEAL,ID.DIRT],"SEEDBOMB",3),RSL([ID.GLASSBOTTLE,ID.FEATHER,ID.SNOWBALL],"CLOUDINABOTTLE"),RSL([ID.SLIMEBALL,ID.REDWOOL],"BOUNCYBALL",4),RP(["PGP","GFG","PGP"],{P:ID.PAPER,G:ID.GUNPOWDER,F:ID.FIREWORKROCKET},"FIREWORKFOUNTAIN"),RP(["SSS","S S"],{S:ID.TURTLESCUTE},"TURTLEHELMET"),RP(["C","T"],{C:ID.COPPERINGOT,T:ID.COPPERTORCH},"COPPERLANTERN"),RP(["CC","CC"],{C:ID.COPPERBLOCK},"CUTCOPPER",4),RSL([ID.WATERBOTTLE,ID.SLIMEBALL],"WATERBALLOON",4),RP(["RGR","SSS"],{R:ID.REDSTONEDUST,G:ID.GOLDINGOT,S:ID.SMOOTHSTONE},"SPEEDPAD",4),RSL([ID.IRONINGOT,ID.BONE],"PETWHISTLE"),RP(["BB","BB"],{B:ID.BAMBOO},"BAMBOOPLANKS",2),RP(["P","P"],{P:ID.BAMBOOPLANKS},"BAMBOOMOSAIC",2),RP([" I ","IGI"," I "],{I:ID.GLOWINKSAC,G:ID.GLASS},"GLOWINKLAMP"),RP([" G ","GIG"],{G:ID.GLASS,I:ID.GOLDINGOT},"MAGNIFYINGGLASS"),RP(["SSS","I I","I I"],{S:ID.STICK,I:ID.IRONINGOT},"WINDCHIMES"),RP(["III","G G","LLL"],{I:ID.IRONINGOT,G:ID.GUNPOWDER,L:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG]},"CANNON"),RP(["KKK","KKK","KKK"],{K:ID.DRIEDKELP},"DRIEDKELPBLOCK"),RSL([ID.DRIEDKELPBLOCK],"DRIEDKELP",9),RSL([ID.COBBLESTONE,ID.ANDESITE],"TUFF",2),RP(["TT","TT"],{T:ID.TUFF},"POLISHEDTUFF",4),RP(["TT","TT"],{T:ID.POLISHEDTUFF},"TUFFBRICKS",4),RP(["SSS","SFS","SSS"],{S:ID.STICK,F:ID.STRING},"FISHTRAP"),RP([" G ","GSG","PPP"],{G:ID.GLASS,S:ID.SNOWBALL,P:PL()},"SNOWGLOBE"),RP([" P ","PCP"," P "],{P:ID.PAPER,C:ID.COMPASS},"VILLAGEFINDER"),RP(["III","CR ","I  "],{I:ID.IRONINGOT,C:ID.COPPERINGOT,R:ID.REDSTONEDUST},"LEAFBLOWER"),RP(["I","B","C"],{I:ID.IRONINGOT,B:ID.WATERBUCKET,C:ID.COPPERBLOCK},"SPRINKLER"),RSL([ID.PAPER],"PAPERPLANE",2),RP(["SSS","SCS","SSS"],{S:ID.SEASHARD,C:ID.SEACRYSTALS},"CONDUIT"),RP(["PPP","SSS","PPP"],{P:PL(),S:[ID.OAKSLAB]},"CHISELEDBOOKSHELF"),RP(["III"," I "],{I:ID.IRONINGOT},"TREETAP"),RSL([ID.WHEAT,ID.EGG,ID.MAPLESYRUP],"PANCAKES",2),RSL([ID.SNOWBALL,ID.SUGAR,ID.MILKBUCKET],"ICECREAM",3),RP([" S ","PWP"," P "],{S:ID.STICK,P:PL(),W:ID.WHEAT},"BIRDFEEDER"),RP([" G ","III"," I "],{G:ID.GOLDINGOT,I:ID.IRONINGOT},"WEATHERVANE"),RSL([ID.PAPER,ID.GUNPOWDER,ID.REDWOOL],"PARTYPOPPER",4),RP(["  I","ILI","I I"],{I:ID.IRONINGOT,L:ID.LEATHER},"IRONHORSEARMOUR"),RP(["  G","GLG","G G"],{G:ID.GOLDINGOT,L:ID.LEATHER},"GOLDHORSEARMOUR"),RP(["  D","DLD","D D"],{D:ID.DIAMOND,L:ID.LEATHER},"DIAMONDHORSEARMOUR"),RP(["P P","PPP","S S"],{P:PL(),S:ID.STRING},"BRIDGEKIT",2),RP(["III","SDS"],{I:ID.IRONINGOT,S:ID.SNOWBLOCK,D:ID.DISPENSER},"SNOWBALLLAUNCHER"),RP([" C ","C C"," C "],{C:ID.COPPERBLOCK},"COPPERGRATE",4),RSL([ID.CUTCOPPER,ID.CUTCOPPER],"CHISELEDCOPPER"),RP([" A ","AGA"," A "],{A:ID.AMETHYSTSHARD,G:ID.GLASS},"TINTEDGLASS",2),RP(["MM"],{M:ID.MOSS},"MOSSCARPET",3));
RECIPES.push(RP(["C C","CWC","CCC"],{C:[ID.COBBLESTONE,ID.MOSSYCOBBLESTONE],W:ID.WATERBUCKET},"WISHINGWELL"),RSL([ID.SUGAR,ID.SUGAR,ID.EGG],"MARSHMALLOW",4),RP(["WCW"],{W:ID.WHEAT,C:ID.COCOABEANS},"COOKIE",8),
  RSL([ID.MILKBUCKET,ID.COCOABEANS,ID.SUGAR,ID.GLASSBOTTLE,ID.GLASSBOTTLE,ID.GLASSBOTTLE],"HOTCOCOA",3),RSL([ID.STRIPPEDLOG],"PLANKS",4),RSL([ID.STRIPPEDBIRCHLOG],"BIRCHPLANKS",4),RSL([ID.STRIPPEDSPRUCELOG],"SPRUCEPLANKS",4));
PEDGOODS.push(["EMERALD",1,"COCOABEANS",4],["EMERALD",2,"MARSHMALLOW",6]);
RECIPES.push(RP([" W ","WSW"," W "],{W:[ID.REDWOOL,ID.YELLOWWOOL,ID.BLUEWOOL,ID.PINKWOOL,ID.GREENWOOL],S:ID.SUGAR},"PINATA"),RSL([ID.SUGAR,ID.SUGAR,ID.HONEYBOTTLE],"CANDY",6),RP(["WWW"," S "," S "],{W:[ID.REDWOOL,ID.BLUEWOOL],S:ID.STICK},"UMBRELLA"),RP(["RW"],{R:ID.REDWOOL,W:ID.WHITEWOOL},"PICNICBLANKET",3),
  ...["White","Red","Blue","Yellow","Green","Black"].map(c=>RP(["SSS","WGG","GGG"],{S:ID.SAND,G:ID.GRAVEL,W:ID[c.toUpperCase()+"WOOL"]},c.toUpperCase()+"CONCRETEPOWDER",8)),RP(["C","S","U"],{C:ID.COAL,S:ID.STICK,U:ID.SOULSAND},"SOULTORCH",4));
RECIPES.push(RP([" G ","GAG"," G "],{G:ID.GLASS,A:ID.AMETHYSTSHARD},"FORTUNEORB"),RP(["G G","GIG","SRS"],{G:ID.GLASS,I:ID.IRONINGOT,S:ID.STONE,R:ID.REDSTONEDUST},"BLENDER"),RSL([ID.CALCITE],"CHALK",8),RSL([ID.BONEMEAL,ID.CLAY],"CHALK",8),
  RP(["GGG","QQQ","SSS"],{G:ID.GLASS,Q:ID.QUARTZ,S:ID.OAKSLAB},"DAYLIGHTSENSOR"));
RECIPES.push(RP(["LL","LL"],{L:[ID.LEAVES,ID.BIRCHLEAVES,ID.SPRUCELEAVES,ID.AZALEALEAVES]},"HEDGE",2));
RECIPES.push(RP(["S S","STS"," S "],{S:ID.STICK,T:ID.STRING},"SLINGSHOT"),RSL([ID.COBBLESTONE],"PEBBLE",4),RP(["P","T","W"],{P:ID.PAPER,T:ID.TORCH,W:ID.REDWOOL},"REDPAPERLANTERN",2),RP(["P","T","W"],{P:ID.PAPER,T:ID.TORCH,W:ID.YELLOWWOOL},"YELLOWPAPERLANTERN",2),RP(["P","T","W"],{P:ID.PAPER,T:ID.TORCH,W:ID.BLUEWOOL},"BLUEPAPERLANTERN",2),
 RP(["PPP","FDF","LLL"],{P:PL(),F:ID.OAKFENCE,D:ID.LADDER,L:[ID.LOG,ID.BIRCHLOG,ID.SPRUCELOG,ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG]},"TREEHOUSEKIT"),RSL([ID.APPLE,ID.SUGAR,ID.STICK],"CARAMELAPPLE"));
RECIPES.push(RSL([ID.CARROT,ID.GOLDINGOT],"GOLDENCARROT"),RP(["OOO","OPO","OOO"],{O:ID.OBSIDIAN,P:ID.SHADOWPEARL},"POCKETCHEST"),RP(["S S","WWW","S S"],{S:ID.STRING,W:[ID.REDWOOL,ID.BLUEWOOL,ID.YELLOWWOOL,ID.WHITEWOOL]},"HAMMOCK"),RP(["SFS","SBS"],{S:ID.SAND,F:ID.REDWOOL,B:ID.BUCKET},"SANDCASTLEKIT"));
RECIPES.push(RSL([ID.BEETROOT,ID.BEETROOT,ID.BEETROOT,ID.BOWL],"BEETROOTSOUP"),RSL([ID.OBSIDIAN,ID.WAILERTEAR],"CRYINGOBSIDIAN"),RP(["PPP","PCP"," S "],{P:PL(),C:ID.PAPER,S:ID.STICK},"MAILBOX"),RSL([ID.SUGAR,ID.SLIMEBALL,ID.PINKWOOL],"BUBBLEGUM",4),RP(["YYY","YGY","YYY"],{Y:ID.YELLOWWOOL,G:ID.GOLDINGOT},"LUCKYBLOCK"),RP(["  D"," S ","S  "],{D:ID.DIAMOND,S:ID.STICK},"BUILDINGWAND"),...["FIRE","FROST","STORM","TIDE"].map(e=>RP(["IIC"," SI"],{I:ID.IRONINGOT,C:ID[e+"CORE"],S:ID.STICK},e+"BLASTER")))
RECIPES.push(RP(["PSP","P P"],{P:ID.PLANKS,S:ID.STICK},"LAVARAFT",4));   // 2026-12-13 🛶 Lava raft (Floor is Lava)
RECIPES.push(RP(["EEE","EEE","EEE"],{E:ID.EMBERSTEELINGOT},"EMBERSTEELBLOCK"),RSL([ID.EMBERSTEELBLOCK],"EMBERSTEELINGOT",9),RP(["GDG","GCG","GGG"],{G:ID.GOLDINGOT,D:ID.DIAMOND,C:ID.CHEST},"STORAGERING"),RP(["SSS","CRF","SSS"],{S:ID.STONEBRICKS,C:ID.CRAFTINGTABLE,R:ID.REDSTONEDUST,F:ID.FURNACE},"BUILDINGGENERATOR"),RP(["BBB","BRB"],{B:ID.IRONBARS,R:ID.REDSTONEDUST},"ELECTRICFENCE",6),RP(["IRD","II "],{I:ID.IRONINGOT,R:ID.REDSTONEDUST,D:ID.DIAMOND},"LASERGUN"),RP(["IRI","IGI"],{I:ID.IRONINGOT,R:ID.REDSTONEDUST,G:ID.GLASSPANE},"LASEREMITTER",2),RP(["IDI","RER","III"],{I:ID.IRONINGOT,D:ID.DIAMOND,R:ID.REDSTONEDUST,E:ID.LASEREMITTER},"LASERTURRET"),RP(["RGB","III"],{R:ID.REDGLASS,G:ID.GREENGLASS,B:ID.BLUEGLASS,I:ID.IRONINGOT},"LASERSHOW"),RP(["EEE","SSS"],{E:ID.EMERALD,S:ID.SMOOTHSTONE},"BANKCOUNTER"),RP(["III","IGR"],{I:ID.IRONINGOT,G:ID.GLASSPANE,R:ID.REDSTONEDUST},"SECURITYCAMERA"),RP(["IGI","IRI","III"],{I:ID.IRONINGOT,G:ID.GLASSPANE,R:ID.REDSTONEDUST},"PHONE"),RP([" G ","IRI","C C"],{G:ID.GLASSPANE,I:ID.IRONBLOCK,R:ID.REDSTONEDUST,C:ID.BLACKWOOL},"CAR"),RP(["IPI","IRI","IPI"],{I:ID.IRONINGOT,P:ID.PISTON,R:ID.REDSTONEDUST},"ELEVATOR",2),RP(["III","IGI"," R "],{I:ID.IRONINGOT,G:ID.GLASSPANE,R:ID.REDSTONEDUST},"TV"),RSL([ID.GLOWSTONE,ID.IRONINGOT],"LEDLIGHT",4));
RECIPES.push(RP(["G","I","S"],{G:ID.GOLDINGOT,I:ID.IRONINGOT,S:ID.STICK},"SUNSTEELBLADE"),RP(["HGH"],{H:ID.DEMONHORN,G:ID.GOLDINGOT},"HUNTERSCHARM"),RP([" H ","GLG"],{H:ID.DEMONHORN,G:ID.GOLDINGOT,L:ID.LAMP},"SUNLANTERN"));;
PEDGOODS.push(["EMERALD",1,"ROSE",3],["EMERALD",1,"LAVENDER",3],["EMERALD",1,"PINKTULIP",3]);
PEDGOODS.push(["EMERALD",2,"CANDY",4]);
PEDGOODS.push(["EMERALD",2,"AZALEA",1],["EMERALD",3,"FLOWERINGAZALEA",1],["EMERALD",2,"SEEDBOMB",4],["EMERALD",1,"SUNFLOWER",3]);
PEDGOODS.push(["EMERALD",1,"LILYPAD",4],["EMERALD",2,"SEAPICKLE",2]);
const fits=(k,id)=>Array.isArray(k)?k.includes(id):k===id;
function craftResult(){const w=WIN&&WIN.type==="table"?3:2;const g=[];for(let y=0;y<w;y++)for(let x=0;x<w;x++){const s=CRAFT[y*w+x];g.push(s?s.id:0);}
  let x0=9,x1=-1,y0=9,y1=-1;for(let y=0;y<w;y++)for(let x=0;x<w;x++)if(g[y*w+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(x1<0)return null;
  const W=x1-x0+1,H=y1-y0+1,cell=(x,y)=>g[(y0+y)*w+x0+x];const items=g.filter(Boolean);
  for(const r of RECIPES){if(r.p){if(r.p.length!==H||Math.max(...r.p.map(s=>s.length))!==W)continue;
      for(const mir of [false,true]){let ok=true;for(let y=0;y<H&&ok;y++)for(let x=0;x<W&&ok;x++){const ch=(r.p[y][mir?W-1-x:x]||" "),id=cell(x,y);if(ch===" "?id!==0:!fits(r.k[ch],id))ok=false;}if(ok)return {id:r.out,n:r.n,r};}}
    else{if(r.s.length!==items.length)continue;const left=items.slice();if(r.s.every(k=>{const i=left.findIndex(id=>fits(k,id));if(i<0)return false;left.splice(i,1);return true;}))return {id:r.out,n:r.n,r};}}return null;}
function useCraft(){for(let i=0;i<9;i++){const s=CRAFT[i];if(s){s.n--;if(s.n<=0)CRAFT[i]=null;if(s.id===ID.MILKBUCKET&&MODE!=="creative")addTo(SL,ALLI,{id:ID.BUCKET,n:1});}}}
// the furnace: something to cook on top, fuel below, it comes out on the right
const SMELT={};const FUEL={};
function smeltInit(){SMELT[ID.POTATO]=ID.BAKEDPOTATO;Object.assign(SMELT,{[ID.ORANGETERRACOTTA]:ID.ORANGEGLAZEDTILE,[ID.YELLOWTERRACOTTA]:ID.YELLOWGLAZEDTILE,[ID.WHITETERRACOTTA]:ID.WHITEGLAZEDTILE,[ID.BROWNTERRACOTTA]:ID.BROWNGLAZEDTILE});SMELT[ID.MARSHMALLOW]=ID.TOASTEDMARSHMALLOW;SMELT[ID.KELP]=ID.DRIEDKELP;FUEL[ID.DRIEDKELPBLOCK]=20;Object.assign(SMELT,{[ID.SAND]:ID.GLASS,[ID.COBBLESTONE]:ID.STONE,[ID.IRONORE]:ID.IRONINGOT,[ID.GOLDORE]:ID.GOLDINGOT,[ID.CLAY]:ID.TERRACOTTA,[ID.RAWBEEF]:ID.STEAK,[ID.RAWPORK]:ID.COOKEDPORK,
  [ID.RAWCHICKEN]:ID.COOKEDCHICKEN,[ID.RAWMUTTON]:ID.COOKEDMUTTON,[ID.LOG]:ID.COAL,[ID.BIRCHLOG]:ID.COAL,[ID.SPRUCELOG]:ID.COAL,[ID.CACTUS]:ID.GREENWOOL,[ID.COPPERORE]:ID.COPPERINGOT,[ID.RAWRABBIT]:ID.COOKEDRABBIT,[ID.RAWFISH]:ID.COOKEDFISH,[ID.REDSAND]:ID.GLASS,[ID.EMERALDORE]:ID.EMERALD,
    [ID.JUNGLELOG]:ID.COAL,[ID.ACACIALOG]:ID.COAL,[ID.CHERRYLOG]:ID.COAL,[ID.MUD]:ID.DIRT,[ID.NETHERRACK]:ID.NETHERBRICKS,[ID.LAPISORE]:ID.LAPIS,[ID.STONE]:ID.SMOOTHSTONE,[ID.REDSTONEORE]:ID.REDSTONEDUST,[ID.QUARTZORE]:ID.QUARTZ,[ID.EMBERDEBRIS]:ID.EMBERSCRAP,[ID.WETSPONGE]:ID.SPONGE,[ID.SKYFRUIT]:ID.POPPEDSKYFRUIT});
  Object.assign(FUEL,{[ID.COAL]:8,[ID.LOG]:1.5,[ID.BIRCHLOG]:1.5,[ID.SPRUCELOG]:1.5,[ID.PLANKS]:1.5,[ID.BIRCHPLANKS]:1.5,[ID.SPRUCEPLANKS]:1.5,[ID.STICK]:.5,[ID.SAPLING]:.5,[ID.CRAFTINGTABLE]:1.5,[ID.BOOKSHELF]:1.5,[ID.CHEST]:1.5,[ID.HAYBALE]:2});
  BL.forEach((b,i)=>{if(/^Wooden /.test(b.n))FUEL[i]=1;});Object.assign(FUEL,{[ID.OAKSLAB]:.75,[ID.OAKSTAIRS]:1.5,[ID.OAKFENCE]:1.5,[ID.LADDER]:1,[ID.OAKDOOR]:1,[ID.BOW]:1,[ID.LAVABUCKET]:25,[ID.BAMBOO]:.25,[ID.BOAT]:6,[ID.FISHINGROD]:1});[ID.JUNGLELOG,ID.ACACIALOG,ID.CHERRYLOG,ID.JUNGLEPLANKS,ID.ACACIAPLANKS,ID.CHERRYPLANKS].forEach(i=>FUEL[i]=1.5);}
const COOK=4;   // seconds to cook one thing
function furnTick(dt){for(const k in FURN){const f=FURN[k],[a,b,c]=f.s,out=a&&furnOut(f,a.id);const can=out&&(!c||(c.id===out&&c.n<64));
  if(f.burn>0)f.burn-=dt;if(can&&f.burn<=0&&b&&FUEL[b.id]){f.burn=f.burnMax=FUEL[b.id]*CT(f);b.n--;if(!b.n)f.s[1]=b.id===ID.LAVABUCKET?{id:ID.BUCKET,n:1}:null;}
  if(can&&f.burn>0){f.cook+=dt;if(f.cook>=CT(f)){f.cook=0;a.n--;if(!a.n)f.s[0]=null;if(c)c.n++;else f.s[2]={id:out,n:1};if(Math.random()<.35){const [x,y,z]=k.replace(/^[ns]/,"").split(",").map(Number);addXp(1,x+.5,y+.5,z+.5);}if(WIN&&WIN.key===k)renderWin();}}else f.cook=0;
  if(WIN&&WIN.key===k&&WIN.type==="furnace"){const fl=$("#fFlame"),ar=$("#fArrow");if(fl)fl.style.setProperty("--p",f.burn>0?f.burn/f.burnMax:0);if(ar)ar.style.setProperty("--p",f.cook/CT(f));}}}

// windows
function openWin(type,key){if(ME.dead)return;WIN={type,key,search:"",vil:type==="trade"?key:null};CUR=null;
  if(type==="chest"&&!CHESTS[key]&&(GENCH[key]||TREASURES[key])){const kind=TREASURES[key]?"treasure":GENCH[key],a=new Array(27).fill(null);
    const L={pyramid:[["GOLDINGOT",2,7],["DIAMOND",0,2],["EMERALD",1,5],["BONE",2,6],["SADDLE",0,1],["GUNPOWDER",1,4],["ENCHANTINGTABLE",0,0],["IRONINGOT",1,4]],mine:[["RAIL",4,16],["IRONINGOT",1,4],["REDSTONEDUST",2,8],["LAPIS",2,8],["BREAD",1,3],["TORCH",4,12],["DIAMOND",0,1],["MINECART",0,1]],
      ship:[["WHEAT",3,10],["SPRUCEPLANKS",4,12],["BREAD",1,4],["RAWFISH",1,5],["TNT",0,2],["PAPER",1,5]],shipmap:[["TREASUREMAP",1,1],["GOLDINGOT",1,4],["EMERALD",1,4],["IRONINGOT",1,3]],
      dungeon:[["BONE",2,6],["STRING",1,4],["GUNPOWDER",1,4],["BREAD",1,3],["SADDLE",0,1],["IRONINGOT",1,4],["GOLDINGOT",0,3],["MUSICDISC",0,1],["ENCHANTEDBOOK",0,1],["REDSTONEDUST",0,4]],
      temple:[["GOLDINGOT",2,6],["EMERALD",2,6],["DIAMOND",0,2],["BONE",2,5],["SADDLE",0,1],["ENCHANTEDBOOK",0,1],["EMBERSCRAP",0,1]],
      igloo:[["APPLE",1,3],["EMERALD",1,4],["GOLDINGOT",1,3],["POTIONOFHEALING",0,1],["SNOWBALL",4,12],["ENCHANTEDBOOK",0,1]],
      wind:[["WINDCHARGE",2,6],["VAULTKEY",0,1],["IRONINGOT",1,4],["COPPERINGOT",2,6],["EMERALD",1,3],["GOLDINGOT",0,2],["ENCHANTEDBOOK",0,1],["ARROW",4,10]],
      outpost:[["CROSSBOW",0,1],["ARROW",4,12],["IRONINGOT",1,4],["EMERALD",1,4],["WHEAT",2,8],["ENCHANTEDBOOK",0,1],["BREAD",1,3]],
      garden:[["ROSE",2,6],["PINKTULIP",1,4],["LAVENDER",1,4],["BONEMEAL",3,8],["WATERINGCAN",0,1],["EMERALD",1,4],["SEEDS",3,8],["HONEYBOTTLE",0,2],["MAGICBEAN",0,1],["FLOWERPOT",0,2]],
      treasure:[["DIAMOND",1,3],["EMERALD",4,10],["GOLDINGOT",3,8],["IRONINGOT",3,6],["TRIDENT",0,1],["MUSICDISC",0,1],["SHADOWPEARL",0,2]]}[kind]||[];
    L.forEach(([n,lo,hi],i)=>{const k=lo+Math.floor(Math.random()*(hi-lo+1));if(k>0){const st={id:ID[n],n:Math.min(k,maxOf(ID[n]))};if(n==="TREASUREMAP"){const tz=findTreasure(key);if(tz)st.t=tz;}if(n==="ENCHANTEDBOOK")st.e=randBook();a[(i*7+2)%27]=st;}});CHESTS[key]=a;delete TREASURES[key];}
  if(type==="chest"&&DIM===2&&!CHESTS[key]){const [x,y,z]=key.slice(1).split(",").map(Number),cx=Math.floor(x/CS),cz=Math.floor(z/CS),e=EDITS[ck(cx,cz)],ki=I(x-cx*CS,y,z-cz*CS);
    if(!e||e[ki]===undefined){const a=new Array(27).fill(null);[["DIAMOND",1,4],["EMERALD",2,8],["STAREYE",0,2],["FIREWORKROCKET",3,12],["SHADOWPEARL",1,3],["DIAMONDSWORD",0,1],["MUSICDISC",0,1],["STARBRICKS",8,24]].forEach(([n,lo,hi],i)=>{const k=lo+Math.floor(Math.random()*(hi-lo+1));if(k>0)a[(i*5+2)%27]={id:ID[n],n:Math.min(k,maxOf(ID[n]))};});CHESTS[key]=a;}}
  if(type==="chest"&&DIM===1&&!CHESTS[key]){const [x,y,z]=key.slice(1).split(",").map(Number),cx=Math.floor(x/CS),cz=Math.floor(z/CS),e=EDITS[ck(cx,cz)],ki=I(x-cx*CS,y,z-cz*CS);
    if(!e||e[ki]===undefined){const a=new Array(27).fill(null),L=[["GOLDINGOT",1,5],["IRONINGOT",1,6],["DIAMOND",0,2],["MUSICDISC",0,1],["SADDLE",0,1],["OBSIDIAN",0,4],["FLINTANDSTEEL",0,1],["EMERALD",1,4],["QUARTZ",2,9],["GOLDRAIL",0,6],["EMBERSCRAP",0,2]];
      L.forEach(([n,lo,hi],i)=>{const k=lo+Math.floor(Math.random()*(hi-lo+1));if(k>0)a[(i*7+3)%27]={id:ID[n],n:Math.min(k,maxOf(ID[n]))};});CHESTS[key]=a;}}
  if(type==="chest"){const c=CHESTS[key];if(!Array.isArray(c))CHESTS[key]=new Array(27).fill(null);}
  if(type==="enchant"){const [x,y,z]=key.replace(/^[ns]/,"").split(",").map(Number);ENT[key]=ENT[key]||{s:[null,null],roll:Math.floor(Math.random()*1000),x,y,z};ENT[key].shelves=shelves(x,y,z);}
  if(type==="anvil"&&!ANV[key])ANV[key]={s:[null,null]};if(type==="smith"&&!SMI[key])SMI[key]={s:[null,null]};if(type==="disp")dispOf(key);if(type==="hopper"&&!HOP[key]){const q=key.replace(/^[ns]/,"").split(",").map(Number);HOP[key]={s:[null,null,null,null,null],f:5,p:q};}
  if(type==="grind"&&!GRI[key])GRI[key]={s:[null]};if(type==="cut"&&!CUT[key])CUT[key]={s:[null]};if(type==="brew"&&!BREW[key])BREW[key]={s:[null,null,null,null],t:0};
  if(type==="furnace"&&!FURN[key])FURN[key]={s:[null,null,null],burn:0,burnMax:0,cook:0};
  $("#bag").classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();renderWin();}
function closeWin(){if(!WIN)return;if(WIN.type==="anvil"||WIN.type==="smith"||WIN.type==="grind"||WIN.type==="cut"){const A=({anvil:ANV,smith:SMI,grind:GRI,cut:CUT})[WIN.type][WIN.key];A.s.forEach((st,i)=>{if(st)addTo(SL,ALLI,st);A.s[i]=null;});}if(WIN.type==="enchant"){const T=ENT[WIN.key];T.s.forEach((st,i)=>{if(st)addTo(SL,ALLI,st);T.s[i]=null;});}for(let i=0;i<9;i++)if(CRAFT[i]){const st=CRAFT[i];CRAFT[i]=null;if(MODE!=="creative")addTo(SL,ALLI,st);}
  if(CUR){if(MODE!=="creative"||WIN.type!=="creative")addTo(SL,ALLI,CUR);CUR=null;}WIN=null;bookOn=false;$("#bag").classList.add("hidden");$("#tip").classList.add("hidden");$("#cur").innerHTML="";hud();saveSoon();lock();}
const bagOpen=()=>!!WIN;
function arrOf(c){return c==="gr"?GRI[WIN.key].s:c==="cu"?CUT[WIN.key].s:c==="h"?HOP[WIN.key].s:c==="sm"?SMI[WIN.key].s:c==="d"?dispOf(WIN.key).s:c==="an"?ANV[WIN.key].s:c==="en"?ENT[WIN.key].s:c==="b"?BREW[WIN.key].s:c==="inv"?SL:c==="arm"?ARM:c==="craft"?CRAFT:c==="chest"?CHESTS[WIN.key]:c==="f"?FURN[WIN.key].s:null;}
function slotHtml(c,i,st,cls,ph){const B=st&&BL[st.id];let h=`<div class="sl ${cls||""}" data-c="${c}" data-i="${i}">`;
  if(st){h+=`<img src="${iconOf(st.id)}">`;if(st.n>1)h+=`<b>${st.n}</b>`;if(B.tool&&st.d){const f=1-st.d/(B.dur||DUR[B.tier]);h+=`<u style="--w:${Math.round(f*100)}%;--c:hsl(${Math.round(f*120)},90%,45%)"></u>`;}}
  if(st&&st.e)h+="<s></s>";else if(!st&&ph)h+=`<em>${ph}</em>`;return h+"</div>";}
const rowOf=(c,idx,arr,cls)=>idx.map(i=>slotHtml(c,i,arr[i],cls)).join("");
function invPart(){return `<div class="lbl">Inventory</div><div class="g9">${rowOf("inv",MAINI,SL)}</div><div class="g9 hb">${rowOf("inv",HOTI,SL)}</div>`;}
function renderWin(){if(!WIN)return;const T=WIN.type;let h=`<div class="mcwin ${T}">`;
  if(T==="inv"){h+=`<div class="top"><div class="arm">${[0,1,2,3].map(i=>slotHtml("arm",i,ARM[i],"",["⛑","👕","👖","👢"][i])).join("")}</div><canvas id="pv" width="88" height="140"></canvas>
      <div class="cr"><div class="lbl">Crafting</div><div class="crow"><div class="g2">${rowOf("craft",[0,1,2,3],CRAFT)}</div><div class="arrow">➜</div>${slotHtml("res",0,craftResult(),"big")}</div></div></div>`+invPart();}
  else if(T==="table"){h+=`<div class="lbl">Crafting</div><div class="crow tbl"><div class="g3">${rowOf("craft",[0,1,2,3,4,5,6,7,8],CRAFT)}</div><div class="arrow">➜</div>${slotHtml("res",0,craftResult(),"big")}</div>`+invPart();}
  else if(T==="chest"){h+=`<div class="lbl">${WIN.lbl||"Chest"}</div><div class="g9${CHESTS[WIN.key].length>27?" big":""}">${rowOf("chest",Array.from({length:CHESTS[WIN.key].length},(_,i)=>i),CHESTS[WIN.key])}</div>`+invPart();}
  else if(T==="furnace"){const f=FURN[WIN.key];h+=`<div class="lbl">${furnLbl(f)}</div><div class="fur"><div class="fcol">${slotHtml("f",0,f.s[0])}<div id="fFlame" class="flame" style="--p:${f.burn>0?f.burn/f.burnMax:0}"></div>${slotHtml("f",1,f.s[1])}</div>
      <div id="fArrow" class="farrow" style="--p:${f.cook/CT(f)}"></div>${slotHtml("f",2,f.s[2],"big")}</div>`+invPart();}
  else if(T==="trade"){h+=tradeHtml()+invPart();}
  else if(T==="enchant"){h+=enchantHtml()+invPart();}
  else if(T==="brew"){h+=brewHtml()+invPart();}
  else if(T==="board"){h+=boardHtml()+invPart();}
  else if(T==="ptrade"){h+=pedHtml()+invPart();}
  else if(T==="anvil"){h+=anvilHtml()+invPart();}
  else if(T==="smith"){h+=smithHtml()+invPart();}
  else if(T==="disp"){h+=dispHtml()+invPart();}
  else if(T==="hopper"){h+=hopHtml()+invPart();}
  else if(T==="grind"){h+=grindHtml()+invPart();}
  else if(T==="cut"){h+=cutHtml()+invPart();}
  else if(T==="creative"){const q=WIN.search.toLowerCase();const list=BL.map((b,i)=>i).filter(i=>i&&!BL[i].water&&!BL[i].hide&&BL[i].n.toLowerCase().includes(q));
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
function accepts(c,i,st){if(c==="chest"&&WIN&&WIN.box&&st&&st.id===ID.SHELLBOX)return false;if(c==="en")return i===0?enchFor(st.id).length>0:st.id===ID.LAPIS;if(c==="b")return i<3?!!BL[st.id].potion||st.id===ID.GLASSBOTTLE:true;if(c==="arm")return !!BL[st.id].armor&&BL[st.id].armor.slot===i;if(c==="f"&&i===2)return false;return true;}
function quick(c,i){const arr=arrOf(c),st=arr[i];if(!st)return;arr[i]=null;let left;
  if(c!=="inv")left=addTo(SL,ALLI,st);
  else if(WIN.type==="chest"&&!(WIN.box&&st.id===ID.SHELLBOX))left=addTo(CHESTS[WIN.key],Array.from({length:CHESTS[WIN.key].length},(_,k)=>k),st);
  else if(WIN.type==="enchant"){const E=ENT[WIN.key].s;left=st.id===ID.LAPIS?addTo(E,[1],st):enchFor(st.id).length&&!E[0]?(E[0]=st,0):st.n;}
  else if(WIN.type==="anvil"){const A=ANV[WIN.key].s;left=!A[0]?(A[0]=st,0):addTo(A,[1],st);}
  else if(WIN.type==="smith"){const A=SMI[WIN.key].s;left=st.id===ID.EMBERSTEELINGOT?addTo(A,[1],st):!A[0]?(A[0]=st,0):st.n;}
  else if(WIN.type==="grind"||WIN.type==="cut"){const A=(WIN.type==="grind"?GRI:CUT)[WIN.key].s;left=!A[0]?(A[0]=st,0):addTo(A,[0],st);}
  else if(WIN.type==="hopper")left=addTo(HOP[WIN.key].s,[0,1,2,3,4],st);
  else if(WIN.type==="disp")left=addTo(dispOf(WIN.key).s,[0,1,2,3,4,5,6,7,8],st);
  else if(WIN.type==="brew"){const Bs=BREW[WIN.key].s;left=(BL[st.id].potion||st.id===ID.GLASSBOTTLE)?addTo(Bs,[0,1,2],st):addTo(Bs,[3],st);}
  else if(WIN.type==="furnace"){const F=FURN[WIN.key].s;left=furnOut(FURN[WIN.key],st.id)?addTo(F,[0],st):FUEL[st.id]?addTo(F,[1],st):st.n;}
  else if(BL[st.id].armor&&!ARM[BL[st.id].armor.slot]){ARM[BL[st.id].armor.slot]=st;left=0;}
  else left=addTo(SL,i<9?MAINI:HOTI,st);
  if(left){st.n=left;arr[i]=st;}}
function slotClick(c,i,btn,shift){const T=WIN.type;if(c==="anr"){anvilTake(shift);return;}if(c==="smr"){smithTake(shift);return;}if(c==="grr"){grindTake(shift);return;}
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
    else if(c==="cr")name=BL[i].n;else if(c==="res"){const r=craftResult();name=r?BL[r.id].n:"";}else if(c==="smr"){const r=smithResult();name=r?BL[r.id].n:"";}else if(c==="anr"){const r=anvilResult();name=r?BL[r.st.id].n+(r.st.e?` — ✨ ${enchNames(r.st)}`:""):"";}else if(c==="del")name="Throw away";else{const a=arrOf(c),st=a&&a[i];if(st){name=BL[st.id].n;if(BL[st.id].food)name+=` (food +${BL[st.id].food/2} 🍗)`;if(BL[st.id].armor)name+=` (+${BL[st.id].armor.pts} armour)`;if(st.e)name+=` — ✨ ${enchNames(st)}`;if(st.l)name+=" (loaded 🏹)";if(st.c)name+=` — ${st.c.filter(Boolean).length} stacks inside`;}}}
  if(name&&!CUR){tip.textContent=name;tip.style.left=(mx+14)+"px";tip.style.top=(my-30)+"px";tip.classList.remove("hidden");}else tip.classList.add("hidden");});
$("#bag").addEventListener("mousedown",e=>{if(!WIN)return;const en=e.target.closest("[data-en]");if(en){doEnchant(+en.dataset.en);renderWin();return;}const scb=e.target.closest("[data-sc]");if(scb){cutStone(+scb.dataset.sc);renderWin();return;}const tr=e.target.closest("[data-tr]");if(tr){doTrade(+tr.dataset.tr);renderWin();return;}const bd=e.target.closest("[data-bd]");if(bd){doBoard(+bd.dataset.bd);renderWin();return;}const pt=e.target.closest("[data-pt]");if(pt){doPed(+pt.dataset.pt);renderWin();return;}const rb=e.target.closest("[data-rb]");if(rb){bookFill(+rb.dataset.rb);return;}
  if(e.target.id==="bookBtn"){bookOn=!bookOn;renderWin();return;}if(e.target.id==="crSearch")return;
  const t=e.target.closest(".sl");if(!t){if(!e.target.closest(".mcwin,.bookp")&&CUR){CUR=null;renderWin();}return;}e.preventDefault();slotClick(t.dataset.c,+t.dataset.i,e.button,e.shiftKey);renderWin();if(WIN&&WIN.type==="inv")hud();});
// a picture of you in the inventory, wearing what you wear
// Draw the same equipped model friends see, using a small viewport before the world pass.
const portraitScene=new THREE.Scene(),portraitCam=new THREE.OrthographicCamera(-1,1,1.19,-1.19,.1,12);
const portraitSun=new THREE.DirectionalLight(0xffedcf,2.45);
portraitSun.position.set(-3,5,-4);
portraitScene.add(portraitSun,new THREE.HemisphereLight(0xe3f4ff,0xffe4cb,1.92));
portraitScene.background=new THREE.Color(0x193442);
portraitCam.position.set(0,1.45,-5);portraitCam.lookAt(0,1,0);
let portrait=null,portraitLook=-1,portraitYaw=-.34,portraitTime=-1,dragPortrait=null;
function drawMe(cv){
  const look=myLook();
  if(!portrait||look!==portraitLook){
    if(portrait)removePerson(portrait);
    portrait=netPMesh(0,null,look);portraitScene.add(portrait);portraitLook=look;
  }
  netArm({g:portrait},armCodes());
  portraitTime=-1;
  cv.onpointerdown=e=>{dragPortrait=e.clientX;cv.setPointerCapture(e.pointerId);};
  cv.onpointermove=e=>{if(dragPortrait!==null&&cv.hasPointerCapture(e.pointerId)){
    portraitYaw+=(e.clientX-dragPortrait)*.022;dragPortrait=e.clientX;portraitTime=-1;
  }};
  cv.onlostpointercapture=()=>dragPortrait=null;
}
function paintPortrait(now){
  if(!portrait||portraitTime>=0&&now-portraitTime<40)return;
  const edit=!$("#looks").classList.contains("hidden");
  const cv=edit?$("#lookPv"):WIN&&$("#pv");if(!cv||!cv.clientWidth)return;
  portraitTime=now;
  const t=now*.001,u=portrait.userData;
  portrait.rotation.y=edit?portraitYaw:-.28;
  u.eyes.scale.y=t%4.2<.14?.09:1;
  u.head.rotation.y=Math.sin(t*1.1)*.13;u.head.position.y=1.47+Math.sin(t*2.2)*.012;
  u.arms[0].rotation.z=-.095;u.arms[1].rotation.z=.095;
  u.arms[0].rotation.x=.07*Math.sin(t*1.9);u.arms[1].rotation.x=-u.arms[0].rotation.x;
  u.legs[0].rotation.x=.09;u.legs[1].rotation.x=-.09;
  const ratio=R.getPixelRatio(),scale=Math.min(2,innerWidth*ratio/cv.clientWidth,innerHeight*ratio/cv.clientHeight);
  const w=Math.floor(cv.clientWidth*scale),h=Math.floor(cv.clientHeight*scale);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  portraitCam.right=1.19*w/h;portraitCam.left=-portraitCam.right;portraitCam.updateProjectionMatrix();
  R.setViewport(0,0,w/ratio,h/ratio);R.setScissor(0,0,w/ratio,h/ratio);R.setScissorTest(true);
  R.render(portraitScene,portraitCam);
  cv.getContext("2d").drawImage(R.domElement,0,R.domElement.height-h,w,h,0,0,w,h);
  R.setScissorTest(false);R.setViewport(0,0,innerWidth,innerHeight);
}
// Creature portraits use the real articulated models, rendered one at a time while paused.
const fieldGuide=document.createElement("div");
fieldGuide.id="beasts";fieldGuide.className="panel hidden";
fieldGuide.innerHTML=`<div class="box"><header><h2>Creature gallery</h2><button id="beastsBack">Back</button></header>
<input id="beastFind" type="search" placeholder="Find a creature" aria-label="Find a creature">
<div id="beastList"></div></div>`;
document.body.appendChild(fieldGuide);
const guideStyle=document.createElement("style");
guideStyle.textContent=`
#beasts{z-index:44}
#beasts .box{max-width:940px;background:#122939;padding:18px}
#beasts header{display:flex;justify-content:space-between;align-items:center}
#beasts h2{color:#d4ffdf;margin:0;font-size:clamp(17px,3vw,26px)}
#beastsBack{width:auto;padding:8px 18px;margin:0;background:#305666}
#beastFind{font:inherit;background:#203f51;color:white;border:1px solid #709594;border-radius:10px;padding:9px;width:100%;margin:14px 0}
#beastFind::placeholder{color:#bbd6dd}
#beastList{display:grid;gap:9px;grid-template-columns:repeat(auto-fit,minmax(min(133px,42%),1fr));max-height:60vh;overflow:auto}
#beastList figure{background:#193442;margin:0;border:1px solid #3a5763;border-radius:12px;padding:6px 4px 11px;font:600 14px system-ui;color:#fff0d4}
#beastList canvas{width:100%;max-width:260px;display:block;margin:auto}
body:has(#beasts:not(.hidden)) #hwMute{top:10px!important;right:10px;left:auto!important}
`;
document.head.appendChild(guideStyle);
const guideButton=document.createElement('button');guideButton.id='openBeasts';guideButton.textContent="Creature gallery";
$("#lookB").after(guideButton);
const beastList=$("#beastList"),beastFind=$("#beastFind");
function filterBeasts(){
  const query=beastFind.value.trim().toLowerCase();let count=0;
  for(const row of beastList.children){row.hidden=!row.textContent.toLowerCase().includes(query);if(!row.hidden)count++;}
  fieldGuide.querySelector('h2').textContent="Creatures · "+count;beastList.scrollTop=0;
}
guideButton.onclick=()=>{
  if(!beastList.childElementCount){
    for(const kind of Object.keys(KINDS).sort((a,b)=>KINDS[a].name.localeCompare(KINDS[b].name))){
      const row=document.createElement('figure'),cv=document.createElement('canvas'),cap=document.createElement('figcaption');
      cv.dataset.kind=kind;cv.width=240;cv.height=198;
      cap.textContent=({gloop1:"Small Gloop",gloop2:"Medium Gloop",gloop3:"Large Gloop"})[kind]||KINDS[kind].name;
      row.append(cv,cap);beastList.appendChild(row);
    }
  }
  $("#pause").classList.add("hidden");fieldGuide.classList.remove("hidden");beastFind.value="";filterBeasts();
};
beastFind.oninput=filterBeasts;
$("#beastsBack").onclick=()=>{fieldGuide.classList.add("hidden");$("#pause").classList.remove("hidden");};
fieldGuide.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')$("#beastsBack").click();});
const guideScene=new THREE.Scene(),guideCam=new THREE.OrthographicCamera(-1,1,1,-1,.01,100);
guideScene.background=new THREE.Color(0x193442);
const guideLight=new THREE.DirectionalLight(0xffefd9,2.51),guideRim=new THREE.DirectionalLight(0x94eaff,1.51);
guideLight.position.set(-4,6,-5);guideRim.position.set(3,3,4);
guideScene.add(guideLight,guideRim,new THREE.HemisphereLight(0xe1f1ff,0xffe4d1,1.77));
function paintBeasts(){
  if(fieldGuide.classList.contains('hidden'))return;
  const rect=beastList.getBoundingClientRect();
  for(const cv of beastList.querySelectorAll('figure:not([hidden]) canvas[data-kind]')){
    const r=cv.getBoundingClientRect();if(r.bottom<rect.top||r.top>rect.bottom)continue;
    const kind=cv.dataset.kind,g=mobMesh(kind),U=g.userData,parts=[g,...(U.segs||[])];
    guideScene.add(...parts);
    try{
      if(U.segs)U.segs.forEach((s,i)=>s.position.set(i*i*.058,Math.sin(i*.6)*.56,(i+1)*1.14));
      if(U.wings)U.wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*.27);
      if(kind==='starshell')U.head.position.y=1.02;
      if(U.spikes)U.spikes.visible=true;
      const cam=guideCam;
      cam.position.set(kind==='wyrm'?19:13,kind==='wyrm'?15:8,-22);cam.lookAt(0,0,0);cam.updateMatrixWorld();guideScene.updateMatrixWorld();
      const bounds=new THREE.Box3(),v=new THREE.Vector3();
      guideScene.traverseVisible(o=>{if(o.isMesh){const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++)bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse));}});
      const size=bounds.getSize(new THREE.Vector3()),mid=bounds.getCenter(v),aspect=cv.width/cv.height,dy=Math.max(size.y,size.x/aspect)*.56;
      cam.left=mid.x-dy*aspect;cam.right=mid.x+dy*aspect;cam.bottom=mid.y-dy;cam.top=mid.y+dy;cam.updateProjectionMatrix();
      const ratio=R.getPixelRatio(),scale=Math.min(1,R.domElement.width/cv.width,R.domElement.height/cv.height);
      const w=Math.floor(cv.width*scale),h=Math.floor(cv.height*scale);
      R.setViewport(0,0,w/ratio,h/ratio);R.setScissor(0,0,w/ratio,h/ratio);R.setScissorTest(true);
      R.render(guideScene,cam);
      cv.getContext('2d').drawImage(R.domElement,0,R.domElement.height-h,w,h,0,0,cv.width,cv.height);
      delete cv.dataset.kind;
    }finally{
      R.setScissorTest(false);R.setViewport(0,0,innerWidth,innerHeight);
      for(const part of parts){guideScene.remove(part);part.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
      for(const mat of U.mats)mat.dispose();
    }
    break;
  }
}

function openChest(k){openWin("chest",k);}
smeltInit();

// ---------------- weather: rain comes and goes (snow in cold lands and up high) ----------------
const RAIN={on:false,t:300+Math.random()*300,k:0};const DROPS=1200,rainPos=new Float32Array(DROPS*6),drop=[];
const rainG=new THREE.BufferGeometry();rainG.setAttribute("position",new THREE.BufferAttribute(rainPos,3));
const rainM=new THREE.LineBasicMaterial({color:0xa8c0e0,transparent:true,opacity:.6}),rainL=new THREE.LineSegments(rainG,rainM);rainL.frustumCulled=false;scene.add(rainL);
for(let i=0;i<DROPS;i++)drop.push({x:Math.random()*44-22,y:Math.random()*30-6,z:Math.random()*44-22,s:16+Math.random()*8,floor:-99});
let rainNoise=null;const roof=new Map();let roofT=0;
function roofAt(x,z){const k=x+","+z;let r=roof.get(k);if(r===undefined){r=-99;for(let y=Math.min(CH-1,Math.floor(P.y)+26);y>Math.floor(P.y)-12;y--){const b=get(x,y,z);if(b&&!BL[b].plant){r=y+1;break;}}roof.set(k,r);}return r;}
function stepRain(dt){if(DIM){rainL.visible=false;if(rainNoise)rainNoise.gain.value=0;return;}RAIN.t-=dt;if(RAIN.t<=0){RAIN.on=!RAIN.on;RAIN.storm=RAIN.on&&Math.random()<.35;RAIN.t=RAIN.on?120+Math.random()*150:360+Math.random()*480;if(playing&&!DIM)toast(RAIN.on?(RAIN.storm?"A thunderstorm is coming ⛈ — find shelter!":"It's starting to rain 🌧 (crops grow faster)"):"The rain has stopped ☀️",2200);}
  RAIN.k+=((RAIN.on?1:0)-RAIN.k)*Math.min(1,dt*.4);roofT-=dt;if(roofT<=0){roofT=1.5;roof.clear();}
  const snow=biome(Math.floor(P.x),Math.floor(P.z))==="snow"||P.y>60,act=Math.floor(DROPS*RAIN.k);rainL.visible=act>0&&playing;rainM.color.setHex(snow?0xffffff:0xa8c0e0);
  const len=snow?.1:.7,sp=snow?.12:1;
  for(let i=0;i<DROPS;i++){const d=drop[i],o=i*6;if(i>=act){rainPos.fill(0,o,o+6);continue;}
    d.y-=d.s*sp*dt;if(snow){d.x+=Math.sin(d.y*.7+i)*dt*.6;}
    const wx=P.x+d.x,wz=P.z+d.z,wy=P.y+d.y;if(wy<d.floor||d.y<-8){d.y=14+Math.random()*12;d.x=Math.random()*44-22;d.z=Math.random()*44-22;d.floor=roofAt(Math.floor(P.x+d.x),Math.floor(P.z+d.z));
      if(P.y+d.y<d.floor){rainPos.fill(0,o,o+6);continue;}}
    rainPos[o]=wx;rainPos[o+1]=wy;rainPos[o+2]=wz;rainPos[o+3]=wx;rainPos[o+4]=wy+len;rainPos[o+5]=wz+(snow?.02:0);}
  rainG.attributes.position.needsUpdate=true;
  if(AC&&AC.state==="running"&&!rainNoise){const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const n=AC.createBufferSource();n.buffer=b;n.loop=true;const f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=1100;const g=AC.createGain();g.gain.value=0;n.connect(f);f.connect(g);g.connect(AC.destination);n.start();rainNoise=g;}
  if(rainNoise){const inside=roofAt(Math.floor(P.x),Math.floor(P.z))>P.y+1;rainNoise.gain.value=playing&&!snow?RAIN.k*(inside?.025:.06):0;}}

// ---------------- the screen ----------------
function hud(){$("#hot").innerHTML=SL.slice(0,9).map((st,i)=>{const B=st&&BL[st.id];return `<div class="slot${i===SEL?" on":""}">${st?`<img src="${iconOf(st.id)}">${st.n>1?`<b>${st.n}</b>`:""}${B.tool&&st.d?`<u style="--w:${Math.round((1-st.d/(B.dur||DUR[B.tier]))*100)}%"></u>`:""}${st.e?"<s></s>":""}`:""}<i>${i+1}</i></div>`;}).join("");
  const id=heldId();$("#held").textContent=id?BL[id].n:"";heldMesh(id);bars();}
function lock(){if(!playing)return;const c=$("#view");if(c.requestPointerLock)c.requestPointerLock();}
document.addEventListener("pointerlockchange",()=>{locked=document.pointerLockElement===$("#view");setTimeout(()=>{$("#pause").classList.toggle("hidden",locked||!playing||bagOpen()||ME.dead||chatOn||sidePanelOpen()||!$("#friends").classList.contains("hidden"));$("#adminB").classList.toggle("hidden",NET.guest);soundLabel();},60);});
// 2026-12-08: the dig/hit and use/place presses are shared by the mouse and the phone buttons
function pressL(){if(deflectFire())return;const mh=mobAim();if(mh&&(!target||mh.t<target.t)){attack(mh.m);return;}mouseL=true;swing=1;if(MODE==="creative"&&target)breakIt(target);}
function pressR(){mouseR=true;if(heldId()===ID.SHIELD)return;if(heldId()===ID.SPYGLASS){zoom=true;return;}if(heldId()===ID.CROSSBOW&&!(target&&useBlock(target))){if(SL[SEL]&&SL[SEL].l)shootCross();else bowT=performance.now();return;}if((BL[heldId()].bow||heldId()===ID.TRIDENT)&&!(target&&useBlock(target))){bowT=performance.now();return;}useHeld();}
$("#view").addEventListener("mousedown",e=>{if(!playing)return;if(!locked){lock();return;}if(ME.dead)return;if(e.button===0)pressL();if(e.button===2)pressR();});
function releaseBtn(btn){if(btn===0)mouseL=false;dig.t=0;if(btn===2){zoom=false;mouseR=false;}if(btn===2&&bowT){const el=performance.now()-bowT,p=Math.min(1,el/900);bowT=0;if(heldId()===ID.CROSSBOW){if(el>=1000)loadCross();}else if(p>.12&&BL[heldId()].bow)shootBow(p);else if(p>.15&&heldId()===ID.TRIDENT)throwTrident(p);}}
addEventListener("mouseup",e=>releaseBtn(e.button));
addEventListener("contextmenu",e=>e.preventDefault());
addEventListener("mousemove",e=>{if(!locked)return;P.yaw-=e.movementX*.0024;P.pitch=Math.max(-1.55,Math.min(1.55,P.pitch-e.movementY*.0024));});
addEventListener("wheel",e=>{if(!locked)return;SEL=(SEL+(e.deltaY>0?1:8))%9;hud();});
addEventListener("keydown",e=>{if(e.target&&e.target.id==="signTxt"){if((e.code==="Enter"&&!e.shiftKey)||e.code==="Escape"){e.preventDefault();signDone();}return;}if(e.target&&e.target.id==="crSearch"&&e.code!=="Escape")return;if(e.target&&/^(chatIn|fName|fCode|admItem|admItemN|admMobN|admMob)$/.test(e.target.id)){if(e.target.id==="chatIn"){if(e.code==="Enter"){e.preventDefault();chatSend();}else if(e.code==="Escape"){e.preventDefault();chatClose();}}else if(e.target.id==="fCode"&&e.code==="Enter")netJoin(e.target.value);return;}keys[e.code]=true;if(!playing)return;if(e.code==="KeyM"&&!e.repeat&&!chatOn){soundToggle();return;}if(e.code==="KeyQ"&&!e.repeat&&!chatOn&&!WIN){dropHeld(e.ctrlKey||e.shiftKey||e.metaKey);return;}
  if(!WIN&&!chatOn&&!ME.dead&&!e.repeat&&(e.code==="KeyT"||e.code==="Enter"||e.code==="Slash")){e.preventDefault();keys[e.code]=false;chatOpen(e.code==="Slash"?"/":"");return;}
  if(/^Digit[1-9]$/.test(e.code)){SEL=+e.code.slice(5)-1;hud();}
  if(e.code==="KeyE"&&!ME.dead){if(WIN){if(document.activeElement&&document.activeElement.id==="crSearch")return;closeWin();}else openWin(MODE==="creative"?"creative":"inv");}
  if(e.code==="Escape"&&WIN)closeWin();
  if(e.code==="KeyF")useHeld();if(e.code==="KeyR"&&!e.repeat&&!WIN&&!chatOn)formNext();
  if((e.code==="ShiftLeft"||e.code==="ShiftRight")&&P.ride&&!e.repeat)dismount();
  if(e.code==="Space"&&!e.repeat&&!P.ground&&!P.fly&&!P.inWater&&!P.ride&&ARM[1]&&ARM[1].id===ID.GLIDER&&P.vy<1){P.glide=!P.glide;P.gs=Math.max(8,Math.hypot(P.vx,P.vz));if(P.glide)pop(800,.3,.15);}
  if(e.code==="Space"&&(MODE==="creative"||ME.canFly)&&!e.repeat&&!P.ride){const t=performance.now();if(t-lastSpace<300){P.fly=!P.fly;P.vy=0;ME.peak=null;}lastSpace=t;}
  if(e.code==="Space"||e.code.startsWith("Arrow"))e.preventDefault();});
addEventListener("keyup",e=>{keys[e.code]=false;});
// 2026-12-14 (Barbara: "add like a coordinate you can hide with c and open with c"): 📍 X/Y/Z box in the top corner.
// A quick tap of C hides or shows it (remembered); holding C still crouches / goes down as before.
let posOn=true,cTap=0;try{posOn=localStorage.getItem("blockwild.coords")!=="0";}catch(e){}
function posShow(){const el=$("#pos");if(el)el.classList.toggle("off",!posOn);}posShow();
addEventListener("keydown",e=>{if(e.code==="KeyC"&&!e.repeat&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||""))cTap=performance.now();});
addEventListener("keyup",e=>{if(e.code!=="KeyC"||!cTap)return;const quick=performance.now()-cTap<250;cTap=0;if(!quick||!playing)return;
  posOn=!posOn;try{localStorage.setItem("blockwild.coords",posOn?"1":"0");}catch(e){}posShow();toast(posOn?"📍 Coordinates on (tap C to hide)":"📍 Coordinates hidden (tap C to show)",1200);});
$("#resume").onclick=()=>lock();

// ---------------- saving (on this device) ----------------
let saveT=0;const saveSoon=()=>{saveT=saveT||setTimeout(save,2500);};
function save(){saveT=0;if(!playing||NET.guest)return;try{localStorage.setItem("blockwild.world",JSON.stringify({seed:SEED,wildTerrain,mode:MODE,edits:EDITS,slots:SL,arm:ARM,furn:FURN,clock,v:4,townv:2,townold:[...TOWNOLD],me:{hp:ME.hp,food:ME.food,awake:ME.awake||0,spawn:ME.spawn,death:ME.death||null},chests:CHESTS,grow:GROW,rain:{on:RAIN.on,t:Math.round(RAIN.t)},townv:2,townold:[...TOWNOLD],gen:2,keep:KEEP?[...KEEP]:null,ckeep:CKEEP?[...CKEEP]:[],dim:DIM,wyrm:{dead:WYRM.dead},rs:RS,meta:META,treasures:TREASURES,xp:{x:ME.xp||0,l:ME.lvl||0},fx:ME.fx||{},signs:Object.fromEntries(Object.entries(SIGNS).map(([k,v])=>[k,{f:v.f,text:v.text}])),brew:BREW,disp:DISP,hop:HOP,beacons:BEACONS,caps:CAPS,rods:RODS,portals:PORTALS,stash:STASH,carts:CARTS.map(cartData),pets:MOBS.filter(m=>m.tamed||m.keep||m.name&&!m.K.boss).map(petData),start:START,boats:BOATS.filter(b=>!b.town).map(b=>({x:+b.g.position.x.toFixed(2),y:+b.g.position.y.toFixed(2),z:+b.g.position.z.toFixed(2),yaw:+b.yaw.toFixed(2),bal:b.car?2:b.balloon?1:0,uid:b.uid,...(b.name?{name:b.name}:{})})),
    horses:[],wolves:[].map(m=>({x:+m.g.position.x.toFixed(2),y:+m.g.position.y.toFixed(2),z:+m.g.position.z.toFixed(2),hp:m.hp,sit:!!m.sit})),p:{x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),yaw:+P.yaw.toFixed(3),pitch:+P.pitch.toFixed(3),fly:P.fly}}));}catch(e){$("#held").textContent="Your world is too big to save on this device!";}}
addEventListener("beforeunload",save);setInterval(save,15000);
function loadSaved(){try{return JSON.parse(localStorage.getItem("blockwild.world")||"null");}catch(e){return null;}}
function clearWorld(){try{GDROPS.slice().forEach(dropRemove);}catch(e){}CHUNKS.forEach(c=>{for(const k of ["mesh","water"])if(c[k]){scene.remove(c[k]);c[k].geometry.dispose();}});CHUNKS.clear();VCACHE.clear();VILLAGERS.forEach(o=>removePerson(o.g));VILLAGERS.length=0;MOBS.slice().forEach(removeMob);LIT.forEach(L=>scene.remove(L.mesh));LIT.length=0;BOATS.slice().forEach(removeBoat);CARTS.slice().forEach(removeCart);FIRE.forEach(f=>scene.remove(f.m));FIRE.length=0;stopMusic();P.ride=null;BOB=null;bobM.visible=lineL.visible=false;ARROWS.forEach(a=>scene.remove(a.m));ARROWS.length=0;for(const k in CHESTS)delete CHESTS[k];for(const k in FURN)delete FURN[k];SL.fill(null);ARM.fill(null);CRAFT.fill(null);CUR=null;GROW.length=0;Object.assign(ME,{hp:20,food:20,exh:0,air:10,dead:false,spawn:null,peak:null});$("#dead").classList.add("hidden");
  for(const k in EDITS)delete EDITS[k];}
function start(saved,mode){closeVista();wildTerrain=!saved||!!saved.wildTerrain;clearWorld();KEEP=null;TOWNOLD=new Set();CKEEP=new Set();DIM=0;for(const k in RS)delete RS[k];for(const k in META)delete META[k];for(const k in TREASURES)delete TREASURES[k];for(const k in CAGES)delete CAGES[k];for(const k in DISP)delete DISP[k];for(const k in GENDISP)delete GENDISP[k];for(const k in WPOW)delete WPOW[k];POWERED=new Set();ME.god=ME.frozen=ME.muted=ME.noBuild=false;ME.spdMul=1;ME.xp=0;ME.lvl=0;ME.fx={};ME.death=null;ME.hush=0;ME.awake=0;ME.wasN=undefined;for(const k in CAPS)delete CAPS[k];for(const k in HOP)delete HOP[k];for(const k in HUSH)delete HUSH[k];for(const k in BEACONS)delete BEACONS[k];for(const k in BEAMS){scene.remove(BEAMS[k]);delete BEAMS[k];}for(const k in SIGNS){if(SIGNS[k].mesh)scene.remove(SIGNS[k].mesh);delete SIGNS[k];}for(const k in BREW)delete BREW[k];for(const k in ENT)delete ENT[k];RODS.length=0;ORBS.forEach(o=>o.m&&scene.remove(o.m));ORBS.length=0;PORTALS[0]=[];PORTALS[1]=[];PORTALS[2]=[];STASH={0:null,1:null,2:null};WYRM.dead=false;if(saved){SEED=saved.seed|0||1;MODE=saved.mode==="creative"?"creative":"survival";Object.assign(EDITS,saved.edits||{});
    // a world from before the new lands: keep the old land around everything built so far (and where you stand)
    if(saved.gen>=2)KEEP=Array.isArray(saved.keep)?new Set(saved.keep):null;
    else{KEEP=new Set();const near=(cx,cz,r)=>{for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)KEEP.add((cx+a)+","+(cz+b));};for(const k in EDITS){const [a,b]=k.split(",").map(Number);near(a,b,3);}
      if(saved.p&&Number.isFinite(saved.p.x))near(Math.floor(saved.p.x/CS),Math.floor(saved.p.z/CS),4);if(saved.me&&saved.me.spawn)near(Math.floor(saved.me.spawn.x/CS),Math.floor(saved.me.spawn.z/CS),3);}
    // 2026-12-10 more caves: chunks near what you've built (and where you are) keep their old caves, so nothing you made gets cut through
    if(Array.isArray(saved.ckeep))CKEEP=new Set(saved.ckeep);else{const near=(cx,cz,r)=>{for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)CKEEP.add((cx+a)+","+(cz+b));};for(const k in EDITS)if(/^-?\d+,-?\d+$/.test(k)){const [a,b]=k.split(",").map(Number);near(a,b,3);}
      if(saved.p&&Number.isFinite(saved.p.x))near(Math.floor(saved.p.x/CS),Math.floor(saved.p.z/CS),4);if(saved.me&&saved.me.spawn)near(Math.floor(saved.me.spawn.x/CS),Math.floor(saved.me.spawn.z/CS),3);if(saved.start&&Number.isFinite(saved.start.x))near(Math.floor(saved.start.x/CS),Math.floor(saved.start.z/CS),3);}
    // 2026-12-13 bigger towns: towns near anything built before this keep their old layout
    TOWNOLD=new Set(Array.isArray(saved.townold)?saved.townold:[]);if(!(saved.townv>=2)){const mark=(x,z)=>{for(let rx=Math.floor((x-80)/REG);rx<=Math.floor((x+80)/REG);rx++)for(let rz=Math.floor((z-80)/REG);rz<=Math.floor((z+80)/REG);rz++)TOWNOLD.add(rx+","+rz);};
      for(const k in EDITS)if(/^-?\d+,-?\d+$/.test(k)){const [a,b]=k.split(",").map(Number);mark(a*CS+CS/2,b*CS+CS/2);}if(saved.p&&Number.isFinite(saved.p.x))mark(saved.p.x,saved.p.z);}
    VCACHE.clear();
    const okSt=st=>st&&BL[st.id]&&st.n>0?{id:st.id,n:Math.min(st.n,maxOf(st.id)),...(st.d?{d:st.d}:{}),...(st.e&&typeof st.e==="object"?{e:st.e}:{}),...(st.t&&typeof st.t==="object"?{t:st.t}:{}),...(st.l?{l:1}:{}),...(Array.isArray(st.c)?{c:st.c.slice(0,27).map(okSt)}:{})}:null;
    if(Array.isArray(saved.slots))saved.slots.slice(0,36).forEach((st,i)=>SL[i]=okSt(st));
    else{const inv=Object.assign({},saved.inv||{}),hot=Array.isArray(saved.hot)?saved.hot:[];hot.slice(0,9).forEach((id,i)=>{if(BL[id]&&inv[id]>0){SL[i]={id,n:Math.min(64,inv[id])};inv[id]-=SL[i].n;}else if(BL[id]&&MODE==="creative")SL[i]={id,n:1};});for(const id in inv)if(inv[id]>0&&BL[id])addTo(SL,ALLI,{id:+id,n:inv[id]});}
    if(Array.isArray(saved.arm))saved.arm.slice(0,4).forEach((st,i)=>ARM[i]=okSt(st));
    for(const k in saved.chests||{}){const c=saved.chests[k];if(Array.isArray(c))CHESTS[k]=c.slice(0,/^ring/.test(k)?100:27).map(okSt);else{const a=new Array(27).fill(null);for(const id in c)if(c[id]>0&&BL[id])addTo(a,Array.from({length:27},(_,i)=>i),{id:+id,n:c[id]});CHESTS[k]=a;}}
    for(const k in saved.furn||{}){const f=saved.furn[k];if(f&&Array.isArray(f.s))FURN[k]={s:f.s.slice(0,3).map(okSt),burn:+f.burn||0,burnMax:+f.burnMax||1,cook:+f.cook||0,...(f.kind==="smoke"||f.kind==="blast"?{kind:f.kind}:{})};}if(Array.isArray(saved.grow))GROW.push(...saved.grow);if(saved.me){ME.hp=Math.max(1,+saved.me.hp||20);ME.food=+saved.me.food>=0?+saved.me.food:20;if(saved.me.death&&Number.isFinite(saved.me.death.x))ME.death=saved.me.death;ME.spawn=saved.me.spawn||null;ME.awake=+saved.me.awake||0;}
    clock=+saved.clock||.3;if(saved.start&&Number.isFinite(saved.start.x))START=saved.start;if(saved.rain){RAIN.on=!!saved.rain.on;RAIN.t=+saved.rain.t||300;RAIN.k=RAIN.on?1:0;}const p=saved.p||{};spawn();if(!saved.start)START={x:Math.floor(P.x),z:Math.floor(P.z)};if(Number.isFinite(p.x)){Object.assign(P,{x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,pitch:p.pitch||0,fly:!!p.fly&&MODE==="creative"});for(let k=0;k<40&&boxHit(P.x,P.y,P.z);k++)P.y++;}
    if(Array.isArray(saved.boats))saved.boats.forEach(b=>{if(Number.isFinite(b.x)){const nb=addBoat(b.x,b.y,b.z,b.yaw,b.bal);if(b.uid)nb.uid=b.uid;if(b.name)vehName(nb,b.name);}});
    if(saved.portals&&saved.portals[0])Object.assign(PORTALS,{0:saved.portals[0]||[],1:saved.portals[1]||[]});if(saved.stash)STASH={0:saved.stash[0]||null,1:saved.stash[1]||null,2:saved.stash[2]||null};if(saved.wyrm)WYRM.dead=!!saved.wyrm.dead;
    Object.assign(RS,saved.rs||{});Object.assign(CAPS,saved.caps&&typeof saved.caps==="object"?saved.caps:{});Object.assign(META,saved.meta||{});Object.assign(TREASURES,saved.treasures||{});
    if(saved.xp){ME.xp=+saved.xp.x||0;ME.lvl=+saved.xp.l||0;}if(saved.fx&&typeof saved.fx==="object")ME.fx=saved.fx;if(Array.isArray(saved.rods))RODS.push(...saved.rods);
    for(const k in saved.signs||{}){const v=saved.signs[k];SIGNS[k]={k,f:+v.f||0,text:String(v.text||"")};}
    for(const k in saved.brew||{}){const b=saved.brew[k];if(b&&Array.isArray(b.s))BREW[k]={s:b.s.slice(0,4).map(okSt),t:0};}
    for(const k in saved.hop||{}){const b=saved.hop[k];if(b&&Array.isArray(b.s)&&Array.isArray(b.p))HOP[k]={s:b.s.slice(0,5).map(okSt),f:Number.isInteger(b.f)?b.f:5,p:b.p.map(Number)};}
    for(const k in saved.beacons||{}){const b=saved.beacons[k];if(Array.isArray(b)&&b.length===3)BEACONS[k]=b.map(Number);}
    for(const k in saved.disp||{}){const b=saved.disp[k];if(b&&Array.isArray(b.s))DISP[k]={s:b.s.slice(0,9).map(okSt)};}
    if(saved.dim===1||saved.dim===2){CHUNKS.clear();DIM=saved.dim;}
    if(Array.isArray(saved.pets))saved.pets.forEach(addPet);if(Array.isArray(saved.carts))saved.carts.forEach(loadCart);
    if(Array.isArray(saved.horses))saved.horses.forEach(w=>{if(!Number.isFinite(w.x))return;const m=addMob("horse",w.x,w.y+.05,w.z);m.tamed=true;m.saddled=!!w.saddled;m.g.userData.saddle.visible=m.saddled;m.hp=Math.max(1,+w.hp||20);});
    if(Array.isArray(saved.wolves))saved.wolves.forEach(w=>{if(!Number.isFinite(w.x))return;const m=addMob("wolf",w.x,w.y+.05,w.z);m.tamed=true;m.sit=!!w.sit;m.hp=Math.max(1,+w.hp||16);m.g.userData.collar.visible=true;});}
  else{SEED=1+Math.floor(Math.random()*1e9);MODE=mode;clock=.3;P.fly=false;if(mode==="creative")[ID.GRASS,ID.STONEBRICKS,ID.PLANKS,ID.LOG,ID.GLASS,ID.BRICK,ID.CRAFTINGTABLE,ID.TORCH,ID.DIAMONDSWORD].forEach((id,i)=>SL[i]={id,n:1});P.pitch=0;spawn();START={x:Math.floor(P.x),z:Math.floor(P.z)};}
  xpBar();fxHud();playing=true;$("#menu").classList.add("hidden");WIN=null;$("#bag").classList.add("hidden");$("#pause").classList.add("hidden");$("#mode").textContent=MODE==="creative"?"Creative — double-tap Space to fly":"Survival";hud();save();lock();if(TOUCH)$("#chatB").classList.remove("hidden");if(!NET.guest)setTimeout(()=>chatLine(`💬 Press <b>${TOUCH?"💬":"T"}</b> and type <b>/help</b> for commands like <b>/fly</b>, <b>/time day</b> or <b>/give me diamond 5</b>.`,"sys"),1500);}
function menu(){const s=loadSaved();$("#cont").classList.toggle("hidden",!s);if(s)$("#cont").textContent=`▶ Keep playing (${s.mode==="creative"?"Creative":"Survival"} world)`;}
$("#cont").onclick=()=>{start(loadSaved());if(lsGet("blockwild.hostOn",0))setTimeout(()=>{if(playing&&!NET.on)netHost();},1500);};   // you had your world open: open it again with the same code
$("#newS").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"survival");};
$("#newC").onclick=()=>{if(loadSaved()&&!confirm("Start a new world? Your old world will be gone."))return;start(null,"creative");};
$("#toMenu").onclick=()=>{if(NET.on){const g=NET.guest;netLeave();if(g)return;}save();playing=false;$("#pause").classList.add("hidden");$("#menu").classList.remove("hidden");menu();};
menu();

// ---------------- every frame ----------------
let last=performance.now(),growT=1;
function loadChunks(){const pcx=Math.floor(P.x/CS),pcz=Math.floor(P.z/CS);let todo=null,bd=1e9,built=0;
  for(let dz=-RD;dz<=RD;dz++)for(let dx=-RD;dx<=RD;dx++){if(dx*dx+dz*dz>RD*RD+1)continue;const c=chunk(pcx+dx,pcz+dz);if(c.dirty){const d=dx*dx+dz*dz;if(d<=2){buildMesh(c);built++;}else if(d<bd){bd=d;todo=c;}}}
  if(todo&&built<2)buildMesh(todo);
  CHUNKS.forEach((c,k)=>{if(Math.abs(c.cx-pcx)>RD+2||Math.abs(c.cz-pcz)>RD+2){for(const m of ["mesh","water"])if(c[m]){scene.remove(c[m]);c[m].geometry.dispose();}CHUNKS.delete(k);}});}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!playing){titleView(now);return;}
  const active=playing&&!ME.dead&&!bagOpen()&&(locked||window.__bwFree);
  if(playing){const y0=P.y;if(!bagOpen()&&!ME.dead&&(locked||window.__bwFree)){const px=P.x,pz=P.z;step(dt);fallCheck();needs(active?dt:0,Math.hypot(P.x-px,P.z-pz)>.001,keys.ShiftLeft||keys.ShiftRight);}
    loadChunks();tpTick(dt);stepVillagers(dt);stepMobs(dt,active);stepBits(dt);clock=(clock+dt/600)%1;ME.atkCool=Math.max(0,ME.atkCool-dt);furnTick(dt);stepLit(active?dt:0);stepRain(dt);stepBoats(active?dt:0);stepFishing(dt);stepCarts(active?dt:0);stepFire(active?dt:0);stepThrown(active?dt:0);stepOrbs(dt);brewTick(dt);stepRockets(dt);if(playing)rsTick(dt);stepTrids(active?dt:0);stepMap();stepCamps(active?dt:0);cageTick(active?dt:0);hushTick(active?dt:0);v17Tick(active?dt:0);v18Tick(active?dt:0);v19Tick(active?dt:0);v20Tick(active?dt:0);v21Tick(active?dt:0);v22Tick(active?dt:0);hopperTick(dt);beaconTick(dt);brushStep(active?dt:0);if(active)stepFx(dt);stepSigns(dt);stepStorm(dt);stepMusic();pvpTick(active?dt:0);dropTick(dt);techTick(active?dt:0);dayKillTick(active?dt:0);
    if(!ME.dead&&inPortal()){if(!P.portalLock){P.portalT=(P.portalT||0)+dt;if(P.portalT>(MODE==="creative"?.6:2.2)){P.portalT=0;if(portalHere()===ID.SKYPORTAL)skyTravel();else if(DIM!==2)travel();}}}else{P.portalT=0;P.portalLock=false;}growT-=dt;if(growT<=0){growT=1;growTick();}
    target=(locked||window.__bwFree)?aim():null;outline.visible=!!target;if(target)outline.position.set(target.x+.5,target.y+.5,target.z+.5);
    if(mouseL&&target&&MODE==="survival"){const k=target.x+","+target.y+","+target.z;if(dig.at!==k){dig.at=k;dig.t=0;}dig.t+=dt;const need=Math.max(.05,digTime(target.b));
      const stage=Math.min(9,Math.floor(dig.t/need*10));crack.visible=need>.1;crackM.map=CRACK[stage];crack.position.set(target.x+.5,target.y+.5,target.z+.5);swing=Math.max(swing,.6);
      dig.bit-=dt;if(dig.bit<=0){dig.bit=.22;burst(target.x,target.y,target.z,target.b,true);pop(soundOf(target.b),.05,.15);}
      if(dig.t>=need){breakIt(target);dig.t=0;dig.at="";crack.visible=false;}}else{crack.visible=false;if(!mouseL)dig.t=0;}
    swing=Math.max(0,swing-dt*3.5);const sw=Math.sin(swing*Math.PI);hand.rotation.set(-sw*.9,sw*.3,0);if(blocking()){hand.rotation.set(.1,.9,0);hand.position.set(.32,-.38,-.7);}else if(bowT){const k=Math.min(1,(now-bowT)/900);hand.rotation.set(.15,.5,-.3);hand.position.set(.42,-.45,-.75+k*.12);}else hand.position.set(.62-sw*.15,-.52+Math.sin(now/300)*.008*(Math.hypot(P.vx,P.vz)>1?3:1)-sw*.08,-.95+sw*.1);}
  hand.visible=playing&&!bagOpen();
  const sunA=clock*Math.PI*2,day=Math.max(0,Math.min(1,Math.sin(sunA)*3+.5));const L0=(.07+.93*day*day)*(1-.28*RAIN.k);const L=L0;
  {const nv=MOD("nightvis")||ME.flash||ME.fx&&ME.fx.night>0?.85:0,st=RAIN.storm?.7:1;let L2=Math.max(nv,L0*st)+flash*.8;matO.color.setScalar(L2);matW.color.setScalar(L2);}heldMat.color.setScalar(Math.max(.35,L));armM.color.setScalar(Math.max(.35,L));const sky=NIGHT.clone().lerp(SKY,day*(RAIN.storm?.55:1)).lerp(new THREE.Color(1,1,1),flash*.5).lerp(new THREE.Color(0x6a7280).multiplyScalar(.2+.8*day),.6*RAIN.k);scene.background=sky;scene.fog.color.copy(sky);
  shake=Math.max(0,shake-dt*1.6);cam.position.set(P.x+(Math.random()-.5)*shake*.3,P.y+EYE+(Math.random()-.5)*shake*.3,P.z);cam.rotation.set(P.pitch,P.yaw,0,"YXZ");
  sun.position.set(P.x+Math.cos(sunA)*160,P.y+Math.sin(sunA)*160,P.z+40);sun.lookAt(cam.position);moon.position.set(P.x-Math.cos(sunA)*160,P.y-Math.sin(sunA)*160,P.z-40);moon.lookAt(cam.position);
  sun.visible=moon.visible=clouds.visible=!DIM;stars.visible=DIM===2;stars.position.copy(cam.position);if(DIM){const S2=DIM===2?SSKY:USKY;scene.background=S2;scene.fog.color.copy(S2);scene.fog.near=RD*CS*(DIM===2?.5:.25);scene.fog.far=RD*CS*(DIM===2?.95:.8);matO.color.setScalar(.82);matW.color.setScalar(.82);heldMat.color.setScalar(.85);}else{scene.fog.near=RD*CS*.55;scene.fog.far=RD*CS*.95;}
  clouds.position.set(Math.floor(P.x/360)*360+(now/1000*1.2)%360,0,Math.floor(P.z/360)*360);
  const hb=get(Math.floor(P.x),Math.floor(P.y+EYE),Math.floor(P.z)),under=BL[hb].water,pt=(P.portalT||0)>0;$("#under").classList.toggle("hidden",!under&&!pt);$("#under").classList.toggle("lava",hb===ID.LAVA);$("#under").classList.toggle("portal",pt&&!under);
  if(pt)$("#under").style.opacity=Math.min(1,.25+P.portalT/2);else $("#under").style.opacity="";
  {const fov=zoom&&heldId()===ID.SPYGLASS&&!bagOpen()?14:72;if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*Math.min(1,dt*12);cam.updateProjectionMatrix();}}
  {const hid=playing&&heldId();if(hid===ID.RECOVERYCOMPASS){const g=ME.death;let t;if(!g)t="🧭 It points nowhere — you haven't fallen over yet.";else if((g.dim||0)!==DIM)t="🧭 It points to another world.";else{const dx=g.x+.5-P.x,dz=g.z+.5-P.z,d=Math.hypot(dx,dz);let rel=Math.atan2(-dx,-dz)-P.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));const kk=((Math.round(-rel/(Math.PI/4))%8)+8)%8;
      t=d<3?"🧭 This is where you fell over.":`🧭 ${"↑↗→↘↓↙←↖"[kk]} ${Math.round(d)} blocks to where you last fell over`;}if($("#held").textContent!==t)$("#held").textContent=t;}}
  {const hid=playing&&heldId();if(hid&&(hid===ID.GNOMEFINDER||hid===ID.HOMESTONECOMPASS||hid===ID.TREASUREDETECTOR||hid===ID.VILLAGEFINDER)){const t=v25HeldText(hid);if($("#held").textContent!==t)$("#held").textContent=t;}else if(hid===ID.COMPASS||hid===ID.CLOCK){let t;if(DIM){t=hid===ID.COMPASS?"🧭 The needle spins and spins…":"🕐 The clock hands whirl — no sun down here!";}else if(hid===ID.COMPASS){const g=ME.spawn||START;const dx=g.x+.5-P.x,dz=g.z+.5-P.z,d=Math.hypot(dx,dz);
      let rel=Math.atan2(-dx,-dz)-P.yaw;rel=Math.atan2(Math.sin(rel),Math.cos(rel));const k=((Math.round(-rel/(Math.PI/4))%8)+8)%8;t=d<3?`🧭 You're here — ${ME.spawn?"your bed":"where you started"}`:`🧭 ${"↑↗→↘↓↙←↖"[k]} ${Math.round(d)} blocks to ${ME.spawn?"your bed":"where you started"}`;}
    else{const c=clock;t=`🕐 ${c<.05||c>.95?"Sunrise soon":c<.2?"Morning":c<.3?"Midday":c<.45?"Afternoon":c<.55?"Sunset":"Night — monsters are out"}`;}if($("#held").textContent!==t)$("#held").textContent=t;}}
  if(posOn)$("#pos").innerHTML=`📍 <b>X</b> ${Math.floor(P.x)} &nbsp;<b>Y</b> ${Math.floor(P.y)} &nbsp;<b>Z</b> ${Math.floor(P.z)}`;
  paintBeasts();paintPortrait(now);wilderness(now,day,under,sunA);R.render(scene,cam);}
requestAnimationFrame(frame);
function monLabel(){const t=`👾 Monsters at night: ${MONSTERS?"On":"Off"}`;["#monA","#monB"].forEach(q=>{const b=$(q);if(b)b.textContent=t;});}
["#monA","#monB"].forEach(q=>{const b=$(q);if(b)b.onclick=()=>{MONSTERS=!MONSTERS;try{localStorage.setItem("blockwild.monsters",MONSTERS?"1":"0");}catch(e){}monLabel();};});monLabel();
$("#respawn").onclick=respawn;$("#signOk").onclick=signDone;
// ---------------- 2026-12-08 v44: phone controls, a starter guide, badges and a daily challenge ----------------
// Phones and tablets: a thumb stick (left), drag anywhere to look, ⛏ dig/hit (hold), ✋ use/place, ⬆ jump, ⬇ crouch, 🎒 bag, ⏸ pause; tap the hotbar to pick.
// The 💬 feedback box pauses the game, and keys held when it opens are let go (typing in it never walks you about).
const TOUCH=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches)||/[?&]touch=1/.test(location.search);
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v;}catch(e){return d;}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
function letGo(){for(const k in keys)keys[k]=false;if(mouseL||mouseR)releaseBtn(mouseR?2:0);mouseL=false;dig.t=0;}
let tPaused=false;
function pauseGame(){letGo();if(!playing)return;if(TOUCH){tPaused=true;locked=false;if(!bagOpen()&&!ME.dead)$("#pause").classList.remove("hidden");}else if(document.pointerLockElement&&document.exitPointerLock)document.exitPointerLock();}
{const _lock=lock;lock=function(){if(!TOUCH)return _lock();if(!playing)return;if($("#hwfbBox.on"))return;tPaused=false;locked=true;$("#pause").classList.add("hidden");};}
addEventListener("blur",letGo);document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseGame();});
{let hooked=false;const hook=()=>{const box=document.getElementById("hwfbBox");if(!box||hooked)return;hooked=true;let was=false;
  new MutationObserver(()=>{const on=box.classList.contains("on");if(on&&!was)pauseGame();if(!on&&was)letGo();was=on;}).observe(box,{attributes:true,attributeFilter:["class"]});};
 const iv=setInterval(()=>{hook();if(hooked)clearInterval(iv);},500);}
// the hotbar: tap or click a slot to hold it
$("#hot").addEventListener("pointerdown",e=>{const s=e.target.closest(".slot");if(!s)return;e.preventDefault();e.stopPropagation();const i=[...s.parentNode.children].indexOf(s);if(i>=0){SEL=i;hud();}});
{const st=document.createElement("style");st.textContent=`
#goal{position:fixed;left:12px;top:34px;max-width:min(560px,calc(100vw - 90px));background:rgba(0,0,0,.5);border:1px solid rgba(157,240,122,.45);border-radius:10px;padding:6px 30px 6px 10px;font:600 14px/1.35 system-ui;text-shadow:0 1px 2px #000;z-index:5}
#goal b{color:#9df07a}#goal .gx{position:absolute;right:4px;top:2px;width:22px;height:22px;border:0;background:none;color:#fff;opacity:.6;font-size:15px;cursor:pointer;padding:0}
#goal.pop{animation:gpop .6s}@keyframes gpop{30%{transform:scale(1.06);background:rgba(60,120,30,.8)}}
#goal:not(.hidden)~#fx{top:96px}
#bwBadges{margin-top:12px;text-align:left}#bwBadges h3{margin:6px 0;font-size:16px;color:#ffd24a}#bwBadges .bg{display:flex;flex-wrap:wrap;gap:6px}
#bwBadges .bg span{width:40px;height:40px;border-radius:10px;background:#2a3050;display:flex;align-items:center;justify-content:center;font-size:22px;cursor:help}#bwBadges .bg span.no{filter:grayscale(1);opacity:.28}
#bwBadges .dl{font-size:14px;margin:8px 0 2px;opacity:.9}#bwBadges .dl i{display:block;height:8px;border-radius:4px;background:#333;margin-top:4px;overflow:hidden}#bwBadges .dl i u{display:block;height:100%;background:#ffd24a;width:var(--p)}
#bwBadge{position:fixed;left:50%;top:104px;transform:translateX(-50%);background:linear-gradient(135deg,#3a2a6a,#1d2238);border:2px solid #ffd24a;border-radius:14px;padding:10px 18px;font:800 16px system-ui;z-index:13;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.5);pointer-events:none;animation:bdg 3.6s forwards}
#bwBadge small{display:block;font-weight:600;font-size:13px;opacity:.85}@keyframes bdg{0%{opacity:0;transform:translate(-50%,-20px) scale(.8)}10%{opacity:1;transform:translate(-50%,0) scale(1.05)}15%{transform:translate(-50%,0) scale(1)}85%{opacity:1}100%{opacity:0}}
.tc{position:fixed;z-index:8;display:none;touch-action:none;user-select:none;-webkit-user-select:none}
body.bwT .tc{display:flex}
.tb{width:62px;height:62px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(20,24,40,.45);color:#fff;font-size:26px;align-items:center;justify-content:center}
.tb.on{background:rgba(255,210,74,.55)}
#tDig{right:16px;bottom:178px;width:76px;height:76px;font-size:32px}#tUse{right:100px;bottom:122px}#tJump{right:16px;bottom:96px;height:70px}
#tDown{right:104px;bottom:198px;width:50px;height:50px;font-size:20px}
#tCrouch{right:160px;bottom:198px;width:50px;height:50px;font-size:22px}
#tBag,#tPause{right:14px;width:44px;height:44px;font-size:20px;border-radius:12px}#tPause{top:112px}#tBag{top:162px}
#tStick{left:16px;bottom:96px;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25)}
#tKnob{position:absolute;left:45px;top:45px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.45)}
body.bwBag #tBag{display:flex;z-index:30}
@media (max-width:600px){.slot{width:36px;height:36px}.slot img{width:28px;height:28px;margin:3px}#hot{gap:2px;padding:3px;bottom:8px}
 #bars{width:min(476px,94vw);bottom:58px}#bars span{width:15px;height:15px}#xpbar{width:min(440px,90vw);bottom:52px}#held{bottom:96px;font-size:14px}
 #pos{display:none}#bagIn{zoom:.82}#toast{top:30%;font-size:14px}#goal{font-size:13px;top:36px}#mode{font-size:14px}h1{font-size:34px}}
@media (max-width:600px) and (pointer:coarse){#held{bottom:250px}}
body.bwTouch #pos{display:none}
@media (max-height:500px){#tJump{bottom:20px}#tDig{bottom:100px}#tUse{bottom:40px}#tDown{bottom:132px}#tCrouch{bottom:132px}#tStick{bottom:20px}#tPause,#tBag{top:8px}#tBag{right:64px}#held{bottom:96px}}`;document.head.appendChild(st);}
{const g=document.createElement("div");g.id="goal";g.className="hidden";$("#fx").before(g);}
// ---- the phone controls ----
if(TOUCH){document.body.classList.add("bwTouch");
  try{R.setPixelRatio(Math.min(1.5,devicePixelRatio));resize();}catch(e){}
  const k=$(".keys");if(k)k.innerHTML="<b>On a phone or tablet</b><br>Left thumb stick: walk · drag anywhere on the right to look around<br><b>⛏</b> hold to dig a block or hit a creature · <b>✋</b> put a block down, eat, open doors, chests and tables<br><b>⬆</b> jump (tap twice in Creative to fly) · <b>⬇</b> crouch / fly down / get off<br><b>🎒</b> your bag and making things · tap the hotbar to pick a block · <b>⏸</b> pause<br>Survival: watch your ❤️ hearts and 🍗 hunger. Monsters come out at night — build a shelter and light torches.";
  const mk=(id,html,cls)=>{const b=document.createElement("div");b.id=id;b.className="tc "+(cls||"tb");b.innerHTML=html;document.body.appendChild(b);return b;};
  const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?"keydown":"keyup",{code}));
  const hold=(el,down,up)=>{el.addEventListener("touchstart",e=>{e.preventDefault();el.classList.add("on");down();},{passive:false});
    const end=e=>{e.preventDefault();el.classList.remove("on");up();};el.addEventListener("touchend",end,{passive:false});el.addEventListener("touchcancel",end,{passive:false});};
  const ok=()=>playing&&locked&&!ME.dead&&!bagOpen();
  hold(mk("tDig","⛏"),()=>{if(ok())pressL();},()=>releaseBtn(0));
  hold(mk("tUse","✋"),()=>{if(ok())pressR();},()=>releaseBtn(2));
  hold(mk("tJump","⬆"),()=>key("Space",true),()=>key("Space",false));
  hold(mk("tDown","⬇"),()=>key("ShiftLeft",true),()=>key("ShiftLeft",false));
  {const cb=mk("tCrouch","🧎");cb.title="Crouch (tap to crouch, tap again to stand)";cb.addEventListener("touchstart",e=>{e.preventDefault();const on=!keys.KeyC;key("KeyC",on);cb.classList.toggle("on",on);},{passive:false});}
  hold(mk("tBag","🎒"),()=>{if(playing&&!ME.dead){key("KeyE",true);key("KeyE",false);}},()=>{});
  hold(mk("tPause","⏸"),()=>pauseGame(),()=>{});
  const stick=mk("tStick",'<div id="tKnob"></div>',"x"),knob=stick.firstChild;let sid=null,ox=0,oy=0;
  const setStick=(dx,dy)=>{const l=Math.hypot(dx,dy),m=Math.min(1,l/55),a=Math.atan2(dy,dx);const x=l?Math.cos(a)*m:0,y=l?Math.sin(a)*m:0;knob.style.transform=`translate(${x*45}px,${y*45}px)`;
    keys.KeyW=y<-.35;keys.KeyS=y>.35;keys.KeyA=x<-.35;keys.KeyD=x>.35;};
  stick.addEventListener("touchstart",e=>{e.preventDefault();const t=e.changedTouches[0];sid=t.identifier;const r=stick.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;setStick(t.clientX-ox,t.clientY-oy);},{passive:false});
  stick.addEventListener("touchmove",e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===sid)setStick(t.clientX-ox,t.clientY-oy);},{passive:false});
  const sEnd=e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===sid){sid=null;setStick(0,0);}};stick.addEventListener("touchend",sEnd,{passive:false});stick.addEventListener("touchcancel",sEnd,{passive:false});
  // look: drag on the world
  const look={};const view=$("#view");
  view.addEventListener("touchstart",e=>{e.preventDefault();if(playing&&!locked&&!ME.dead&&!bagOpen()&&!$("#hwfbBox.on"))lock();for(const t of e.changedTouches)look[t.identifier]={x:t.clientX,y:t.clientY};},{passive:false});
  view.addEventListener("touchmove",e=>{e.preventDefault();for(const t of e.changedTouches){const L=look[t.identifier];if(!L)continue;if(locked){P.yaw-=(t.clientX-L.x)*.0065;P.pitch=Math.max(-1.55,Math.min(1.55,P.pitch-(t.clientY-L.y)*.0065));}L.x=t.clientX;L.y=t.clientY;}},{passive:false});
  const lEnd=e=>{for(const t of e.changedTouches)delete look[t.identifier];};view.addEventListener("touchend",lEnd);view.addEventListener("touchcancel",lEnd);
}
// ---- stats, badges and the daily challenge (kept on this device, across worlds) ----
const STATS=Object.assign({dug:0,stone:0,logs:0,ores:0,diamonds:0,placed:0,plants:0,kills:0,eats:0,walk:0,nights:0,pets:0,deep:0,guide:0},lsGet("blockwild.stats",{}));
const GOT=lsGet("blockwild.badges",{});
const BADGES=[["wood","🪓","First wood","Chop your first log",s=>s.logs>=1],["stone","⛏️","Stone age","Dig 10 stone",s=>s.stone>=10],["build","🏗️","Builder","Build with 50 blocks",s=>s.placed>=50],
 ["castle","🏰","Master builder","Build with 500 blocks",s=>s.placed>=500],["garden","🌷","Green thumb","Plant 10 seeds, saplings or flowers",s=>s.plants>=10],["diamond","💎","Shiny!","Dig a diamond ore",s=>s.diamonds>=1],
 ["night","🌙","Night owl","Live through a whole night in Survival",s=>s.nights>=1],["brave","🗡️","Brave","Beat 5 monsters",s=>s.kills>=5],["friend","🐾","Best friends","Tame an animal",s=>s.pets>=1],
 ["snack","🍞","Snack time","Eat 10 times",s=>s.eats>=10],["walk","🥾","Explorer","Walk 1000 blocks",s=>s.walk>=1000],["deep","🕳️","Deep digger","Dig down to height 10",s=>s.deep>=1],
 ["guide","🌟","Off to a good start","Finish the starter guide",s=>s.guide>=1],["daily","📅","Daily hero","Finish a daily challenge",s=>s.daily>=1]];
const DAILY=[["stone",25,"Dig 25 stone"],["logs",12,"Chop 12 wood"],["placed",40,"Build with 40 blocks"],["walk",400,"Walk 400 blocks"],["eats",3,"Eat 3 times"],["kills",3,"Beat 3 monsters"],["ores",6,"Dig 6 ores"],["plants",8,"Plant 8 seeds, saplings or flowers"],["dug",60,"Dig 60 blocks of any kind"]];
const bwDay=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();};
function dailyNow(){let D=lsGet("blockwild.daily",null);if(!D||D.day!==bwDay()){let h=0;for(const c of bwDay())h=(h*31+c.charCodeAt(0))>>>0;D={day:bwDay(),i:h%DAILY.length,p:0,done:false};lsSet("blockwild.daily",D);}return D;}
function jingle(){[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,f*1.01,.18,"triangle",.07),i*110));}
function confetti(){const d=new THREE.Vector3(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));const x=P.x+d.x*2.2,y=P.y+EYE+d.y*2.2+.3,z=P.z+d.z*2.2;[0xffd24a,0x9df07a,0xff6ad5,0x6ab0ff,0xff8a3a].forEach(c=>burstColor(x,y,z,c,7));}
function bigNote(t,s){const old=$("#bwBadge");if(old)old.remove();const el=document.createElement("div");el.id="bwBadge";el.innerHTML=t+(s?`<small>${s}</small>`:"");document.body.appendChild(el);setTimeout(()=>el.remove(),3700);}
let statsDirty=false,badgeQ=[];
function stat(k,n){STATS[k]=(STATS[k]||0)+(n||1);statsDirty=true;
  if(survival()){const D=dailyNow(),C=DAILY[D.i];if(!D.done&&C[0]===k){const before=D.p;D.p=Math.min(C[1],D.p+(n||1));const q=x=>Math.floor(x/C[1]*4);
    if(D.p>=C[1]){D.done=true;STATS.daily=(STATS.daily||0)+1;give(ID.EMERALD,3);addXp(15,P.x,P.y+1,P.z);badgeQ.push(["📅 Daily challenge done!",C[2]+" — you got 3 emeralds"]);}
    else if(q(D.p)>q(before)&&k!=="walk"||k==="walk"&&Math.floor(D.p/100)>Math.floor(before/100))toast(`📅 ${C[2]}: ${Math.floor(D.p)}/${C[1]}`,1600);lsSet("blockwild.daily",D);}}
  checkBadges();}
function checkBadges(){for(const [id,em,nm,why,ok] of BADGES)if(!GOT[id]&&ok(STATS)){GOT[id]=Date.now();lsSet("blockwild.badges",GOT);badgeQ.push([`🏅 New badge: ${em} ${nm}`,why]);}}
// hooks: digging, building, beating monsters, eating
{const _b=breakIt;breakIt=function(t){_b(t);if(!t||get(t.x,t.y,t.z)===t.b)return;const n=BL[t.b].n;stat("dug");if(t.b===ID.STONE||t.b===ID.COBBLESTONE||/^(Deepslate|Granite|Diorite|Andesite)$/.test(n))stat("stone");if(/(^|\s)log$/i.test(n))stat("logs");if(/ore$/i.test(n))stat("ores");if(/diamond ore/i.test(n))stat("diamonds");
  if(guideOn()&&G.step===4&&(t.b===ID.STONE||t.b===ID.COBBLESTONE||/^(Deepslate|Granite|Diorite|Andesite)$/.test(n)))G.stone++;};}
{const _p=place;place=function(){const t=target;const x=t&&t.x+t.n[0],y=t&&t.y+t.n[1],z=t&&t.z+t.n[2],b0=t?get(x,y,z):0;_p();if(!t)return;const b1=get(x,y,z);if(b1&&b1!==b0){stat("placed");if(BL[b1].plant)stat("plants");}};}
{const _h=hitMob;hitMob=function(m,...a){const was=m.hp;const r=_h(m,...a);if(was>0&&m.hp<=0&&m.K&&m.K.atk&&!m.K.animal&&!m.K.wolf&&!m.tamed)stat("kills");return r;};}
{const _e=eat;eat=function(id){const f=ME.food;const r=_e(id);if(r!==false&&(ME.food!==f||r))stat("eats");return r;};}
// ---- the starter guide (new Survival worlds): wood → planks → crafting table → pickaxe → stone ----
const G={step:99,stone:0,seed:0};
function guideOn(){return playing&&survival()&&G.step<5&&G.seed===SEED;}
const have=re=>{let n=0;for(const s of SL)if(s&&re.test(BL[s.id].n))n+=s.n;return n;};
function guideText(){const T=TOUCH,dig=T?"hold <b>⛏</b>":"hold the <b>left mouse button</b>",use=T?"<b>✋</b>":"<b>right click</b>",bag=T?"<b>🎒</b>":"<b>E</b>";
  return [`🌳 <b>Step 1 of 5:</b> find a tree and ${dig} on its trunk to collect wood (${Math.min(3,have(/(^|\s)log$/i))}/3)`,
   `🎒 <b>Step 2:</b> open your bag (${bag}) and put a log in the small 2×2 square — take the planks out`,
   `🧰 <b>Step 3:</b> fill the 2×2 square with 4 planks to make a crafting table`,
   `🔨 <b>Step 4:</b> close the bag, put the table down (${use}), use it (${use}) and make a wooden pickaxe — <b>📖</b> shows how`,
   `⛏️ <b>Step 5:</b> dig 3 stone with your new pickaxe (${Math.min(3,G.stone)}/3) — grey stone is under the grass, or in hills`][G.step]||"";}
let gShown="";
function guideTick(){const el=$("#goal");if(!guideOn()){if(!el.classList.contains("hidden"))el.classList.add("hidden");return;}
  const before=G.step;
  if(G.step===0&&have(/(^|\s)log$/i)>=3)G.step=1;
  if(G.step===1&&have(/planks$/i)>=1)G.step=2;
  if(G.step===2&&(count(ID.CRAFTINGTABLE)>0||have(/pickaxe$/i)))G.step=3;
  if(G.step===3&&have(/pickaxe$/i)>0)G.step=4;
  if(G.step===4&&G.stone>=3){G.step=5;lsSet("blockwild.guide",{seed:SEED,step:5});STATS.guide=1;statsDirty=true;give(ID.TORCH,8);give(ID.BREAD,3);
    badgeQ.push(["🌟 You did it! Starter guide finished","8 torches and 3 bread for you. Now build a little house before night — monsters come out in the dark!"]);checkBadges();el.classList.add("hidden");return;}
  if(G.step!==before){lsSet("blockwild.guide",{seed:SEED,step:G.step});jingle();el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop");}
  const h=guideText()+'<button class="gx" title="Hide the starter guide">✕</button>';if(h!==gShown){gShown=h;el.innerHTML=h;el.querySelector(".gx").onclick=()=>{G.step=99;lsSet("blockwild.guide",{seed:SEED,step:99});el.classList.add("hidden");};}
  el.classList.remove("hidden");}
{const _s=start;start=function(saved,mode){_s(saved,mode);if(TOUCH&&MODE==="creative")$("#mode").textContent="Creative — tap ⬆ twice to fly";G.stone=0;G.seed=SEED;const g=lsGet("blockwild.guide",null);
  if(!saved&&mode==="survival"){G.step=0;lsSet("blockwild.guide",{seed:SEED,step:0});}else G.step=g&&g.seed===SEED?g.step:99;gShown="";
  const D=dailyNow(),C=DAILY[D.i];if(survival()&&!D.done&&G.step>=5)setTimeout(()=>{if(playing)toast(`📅 Today's challenge: ${C[2]} (${Math.floor(D.p)}/${C[1]}) — 3 emeralds`,3500);},1500);};}
// the pause window shows your badges and today's challenge
function badgeBox(){let el=$("#bwBadges");if(!el){el=document.createElement("div");el.id="bwBadges";$("#pause .box").appendChild(el);}
  const D=dailyNow(),C=DAILY[D.i],n=BADGES.filter(b=>GOT[b[0]]).length;
  el.innerHTML=`<div class="dl">📅 <b>Today's challenge</b> (Survival): ${C[2]} — ${D.done?"✅ done! Come back tomorrow for a new one.":`${Math.floor(D.p)}/${C[1]}, prize 3 emeralds`}<i><u style="--p:${Math.round(D.p/C[1]*100)}%"></u></i></div>
   <h3>🏅 Badges ${n}/${BADGES.length}</h3><div class="bg">${BADGES.map(([id,em,nm,why])=>`<span class="${GOT[id]?"":"no"}" title="${nm} — ${why}${GOT[id]?" ✅":""}">${em}</span>`).join("")}</div>`;}
{const D=dailyNow(),tip=document.createElement("p");tip.className="tip";tip.id="bwDailyTip";tip.textContent=`📅 Today's challenge: ${DAILY[D.i][2]}${D.done?" — done ✅":""} · 🏅 ${BADGES.filter(b=>GOT[b[0]]).length}/${BADGES.length} badges`;const m=$("#menu .box .tip");if(m)m.after(tip);}
new MutationObserver(()=>{if(!$("#pause").classList.contains("hidden"))badgeBox();}).observe($("#pause"),{attributes:true,attributeFilter:["class"]});
// every quarter second: walking, nights, pets, depth, the guide, badge pop-ups, phone control visibility
let v44T=0,lastP=null,wasNight=false,petMax=0,badgeT=0;
setInterval(()=>{const dt=.25;
  document.body.classList.toggle("bwT",TOUCH&&playing&&locked&&!bagOpen()&&!ME.dead);document.body.classList.toggle("bwBag",TOUCH&&playing&&bagOpen());
  if(!playing){lastP=null;return;}
  if(lastP&&survival()&&!P.fly&&!ME.dead){const d=Math.hypot(P.x-lastP.x,P.z-lastP.z);if(d>.05&&d<4)stat("walk",d);}lastP={x:P.x,z:P.z};
  if(survival()&&!DIM){const n=clock>.56&&clock<.93;if(n&&!ME.dead)wasNight=true;if(ME.dead)wasNight=false;if(!n&&wasNight&&(clock>.93||clock<.2)){wasNight=false;stat("nights");}}
  const pets=MOBS.filter(m=>m.tamed&&!/golem/.test(m.kind||"")).length;if(pets>petMax){if(petMax||pets)stat("pets",pets-petMax);petMax=pets;}
  if(survival()&&P.y<=10&&!STATS.deep)stat("deep");
  guideTick();
  badgeT-=dt;if(badgeQ.length&&badgeT<=0){const [t,s]=badgeQ.shift();bigNote(t,s);jingle();try{confetti();}catch(e){}badgeT=3.8;}
  v44T+=dt;if(v44T>=10&&statsDirty){v44T=0;statsDirty=false;lsSet("blockwild.stats",STATS);}},250);
addEventListener("beforeunload",()=>lsSet("blockwild.stats",STATS));
// ---------------- 2026-12-10 play with friends (Barbara: "2 players and the person who created a game which is a server has commands") ----------------
// The host's world is the real one. A room on hardywu.com (/api/blocks/...) hands a copy of it (seed + changes) to friends who join,
// then passes along every block change, where everyone is, chat, chest contents and the host's commands (type /help in chat).
// Creatures stay separate for now: each player sees their own animals and monsters.
const NET={on:false,guest:false,host:false,code:"",me:0,token:"",since:0,ev:0,busy:false,t:0,chestSent:{},chat:[],cmds:[],view:[],P:{},fails:0,adm:{},lockB:false,known:{}};
let chatOn=false;
const netName=()=>{let n="";try{n=localStorage.getItem("blockwild.name")||"";}catch(e){}return n.trim().slice(0,14)||"Player";};
function netApi(path,body){return fetch("/api/blocks/"+path,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify(body||{})})
  .then(r=>r.json().catch(()=>({error:"The game server didn't answer."})).then(j=>{if(!r.ok||j.error)throw Object.assign(new Error(j.error||"Something went wrong."),{status:r.status});return j;}));}
function netSnap(){return {seed:SEED,wildTerrain,mode:MODE,edits:EDITS,townv:2,townold:[...TOWNOLD],gen:2,keep:KEEP?[...KEEP]:null,ckeep:CKEEP?[...CKEEP]:[],start:START,chests:CHESTS,meta:META,rs:RS,treasures:TREASURES,clock,
  rain:{on:RAIN.on,t:Math.round(RAIN.t)},signs:Object.fromEntries(Object.entries(SIGNS).map(([k,v])=>[k,{f:v.f,text:v.text}]))};}
function netApplyEdit(e){const [x,y,z,b,dm]=e;if(!(y>=1&&y<CH)||!BL[b])return;const cx=Math.floor(x/CS),cz=Math.floor(z/CS);
  if(dm===DIM&&CHUNKS.has(ck(cx,cz))){if(get(x,y,z)===b)return;NETAPPLY=true;try{set(x,y,z,b);}finally{NETAPPLY=false;}}
  else{const key=WPRE[dm]+cx+","+cz;(EDITS[key]||(EDITS[key]={}))[I(x-cx*CS,y,z-cz*CS)]=b;}}
function netBegin(r,guest){VSENT={};Object.assign(NET,{on:true,guest,host:!guest,code:r.code,me:r.player,token:r.token,since:r.seq||0,ev:r.ev||0,busy:false,t:0,chestSent:{},chat:[],cmds:[],fails:0});
  NETOUT=[];netUI();}
async function netHost(){if(NET.on)return;if(DIM){toast("Go back to the overworld first, then open your world.",1800);return;}const b=$("#fHost");b.disabled=true;
  try{save();const want=lsGet("blockwild.roomcode","");const r=await netApi("create",{name:netName(),snap:netSnap(),code:want,key:netKey()});netBegin(r,false);NET.dropOut=GDROPS.filter(d=>!r.back).map(d=>({id:d.uid,x:+d.g.position.x.toFixed(2),y:+d.g.position.y.toFixed(2),z:+d.g.position.z.toFixed(2),dim:d.dim,st:d.st}));if(!want)lsSet("blockwild.roomcode",r.code);lsSet("blockwild.hostOn",1);
    chatLine(r.back?`🌍 Your world is open again — same room code: ${r.code}. Friends who were here are still with you.`:`🌍 Your world is open! Room code: ${r.code}${want&&r.code!==want?` (your usual code ${want} is busy right now)`:" — it stays the same every time"}. Friends pick "Join a friend's world" and type it. You're the host — type /help in chat (press T) for commands.`,"sys");}
  catch(e){toast("Couldn't open your world: "+e.message,2600);}b.disabled=false;netUI();}
async function netJoin(code){code=String(code||"").trim().toUpperCase();if(!/^[A-Z0-9]{4,6}$/.test(code)){toast("Type the 4-letter room code your friend sees.",1800);return;}
  if(NET.on){toast("Leave this room first.",1500);return;}const msg=$("#fMsg");msg.textContent="Joining…";
  try{const r=await netApi("join/"+code,{name:netName()});if(playing)save();NET.guest=true;NETOUT=null;
    start(r.snap,r.snap.mode==="creative"?"creative":"survival");for(const e of r.edits||[])netApplyEdit(e.slice(1));netBegin(r,true);(r.drops||[]).forEach(dropGot);BOATS.slice().forEach(removeBoat);CARTS.slice().forEach(removeCart);VSENT={};(r.veh||[]).forEach(vehGot);
    const h=(r.players||[]).find(p=>p.host&&p.s);if(h){P.x=h.s[0]+1.2;P.y=h.s[1]+.3;P.z=h.s[2]+.2;for(let k=0;k<40&&boxHit(P.x,P.y,P.z);k++)P.y++;P.vx=P.vy=P.vz=0;}
    $("#friends").classList.add("hidden");$("#menu").classList.add("hidden");msg.textContent="";chatLine(`👋 You joined ${h?h.name:"your friend"}'s world (room ${r.code}). Press T to chat. Your own world is safe at home.`,"sys");lock();}
  catch(e){NET.guest=false;msg.textContent=e.message;}}
function netLeave(why){if(!NET.on)return;const wasGuest=NET.guest;try{navigator.sendBeacon("/api/blocks/"+NET.code+"/leave",new Blob([JSON.stringify({player:NET.me,token:NET.token})],{type:"application/json"}));}catch(e){}
  NET.on=false;NETOUT=null;for(const id in NET.P)netDrop(id);if(wasGuest){playing=false;toast(why||"Going home…",2500);setTimeout(()=>location.reload(),why?2400:300);}else{netFly(false);chatLine("🔒 Your world is closed to friends now.","sys");NET.host=false;netUI();}}
function netGone(why){if(!NET.on)return;netLeave(why);}
let netLast=performance.now();setInterval(()=>{const n=performance.now(),dt=Math.min(.25,(n-netLast)/1000);netLast=n;if(playing)netTick(dt);},50);   // its own timer: keeps going while a chest or the bag is open
addEventListener("pagehide",()=>{if(NET.on&&!NET.host){try{navigator.sendBeacon("/api/blocks/"+NET.code+"/leave",new Blob([JSON.stringify({player:NET.me,token:NET.token})],{type:"application/json"}));}catch(e){}}});
function netTick(dt){if(!NET.on)return;netDraw(dt);petsDraw(dt);NET.t-=dt;if(NET.t>0||NET.busy)return;NET.t=.16;NET.busy=true;
  const body={player:NET.me,token:NET.token,since:NET.since,ev:NET.ev,s:[+P.x.toFixed(2),+P.y.toFixed(2),+P.z.toFixed(2),+P.yaw.toFixed(2),+P.pitch.toFixed(2),heldId()||0,(swing>0?1:0)|(P.crouch?2:0)|(P.fly?4:0)|(P.inWater&&!P.ride?8:0),DIM,MODE==="creative"?1:0,myLook(),armCodes(),...rideState()],edits:NETOUT.splice(0,800),pets:petsOut(),vil:vilOut()};if(NET.fx&&NET.fx.length)body.fx=NET.fx.splice(0,10);
  if(NET.host){body.clock=+clock.toFixed(5);body.rain=RAIN.on?(RAIN.storm?2:1):0;}
  if(NET.chat.length)body.chat=NET.chat.shift();if(NET.cmds.length)body.cmd=NET.cmds.shift();if(NET.hits&&NET.hits.length)body.hit=NET.hits.splice(0,8);if(NET.mhit&&NET.mhit.length)body.mhit=NET.mhit.splice(0,10);if(NET.dropOut&&NET.dropOut.length)body.drops=NET.dropOut.splice(0,20);if(NET.pickOut&&NET.pickOut.length)body.pick=NET.pickOut.splice(0,20);vehSync();if(NET.vehOut&&NET.vehOut.length)body.veh=NET.vehOut.splice(0,30);
  if(NET.standOut&&NET.standOut.length&&!(WIN&&WIN.type==="chest"))body.chest=NET.standOut.shift();else if(WIN&&WIN.type==="chest"&&Array.isArray(CHESTS[WIN.key])&&!/^ring/.test(WIN.key)){const j=JSON.stringify(CHESTS[WIN.key]);if(j!==NET.chestSent[WIN.key]){NET.chestSent[WIN.key]=j;body.chest=[WIN.key,CHESTS[WIN.key]];}}
  netApi(NET.code+"/tick",body).then(r=>{NET.busy=false;NET.fails=0;netGot(r);}).catch(e=>{NET.busy=false;
    if(e.status===403||e.status===404||e.status===410){netGone(e.message);return;}NETOUT.unshift(...body.edits);if(body.chat)NET.chat.unshift(body.chat);if(++NET.fails===20)chatLine("📶 Can't reach the game server — still trying…","sys");});}
function netGot(r){for(const e of r.edits||[])if(e[6]!==NET.me)netApplyEdit(e.slice(1));if(r.seq!=null)NET.since=r.seq;
  for(const v of r.events||[]){NET.ev=Math.max(NET.ev,v.n);if(v.by===NET.me&&v.k!=="say")continue;
    if(v.k==="chat")chatLine(`<b>${esc(v.from)}</b>: ${esc(v.text)}`);else if(v.k==="info")chatLine(esc(v.text),"sys");else if(v.k==="say")chatLine(`📣 <b>${esc(v.from)}</b>: ${esc(v.text)}`,"say");
    else if(v.k==="chest"&&Array.isArray(v.a)&&/^sg:/.test(v.key))signGot(v.key,v.a);else if(v.k==="chest"&&Array.isArray(v.a)&&/^st:/.test(v.key))standGot(v.key,v.a);
    else if(v.k==="chest"&&Array.isArray(v.a)){CHESTS[v.key]=v.a.slice(0,27).map(s=>s&&BL[s.id]&&s.n>0?s:null);while(CHESTS[v.key].length<27)CHESTS[v.key].push(null);NET.chestSent[v.key]=JSON.stringify(CHESTS[v.key]);if(WIN&&WIN.key===v.key)renderWin();}
    else if(v.k==="cmd"&&(v.to===NET.me||v.to===0))netRunCmd(v.c||{},v.from);else if(v.k==="hit"&&v.to===NET.me)pvpGot(v);else if(v.k==="drop"&&v.d)dropGot(v.d);else if(v.k==="pick")pickGot(v);else if(v.k==="veh"&&v.d)vehGot(v.d);else if(v.k==="mhit"&&v.to===NET.me)ghostGot(v);else if(v.k==="fx")fxGot(v);}
  NET.view=r.players||[];if(NET.host)for(const p of NET.view){if(p.id===NET.me||NET.known[p.id])continue;NET.known[p.id]=1;if(META.mods&&Object.keys(META.mods).length)NET.cmds.push({to:p.id,c:{k:"mods",m:META.mods}});if(NET.lockB)NET.cmds.push({to:p.id,c:{k:"lock",on:true}});}
  const seen={};for(const p of NET.view){if(p.id===NET.me)continue;seen[p.id]=1;netSee(p);}for(const id in NET.P)if(!seen[id])netDrop(id);
  if(NET.guest&&r.clock!=null){const c=(r.clock+(r.age||0)/600)%1;if(Math.abs(c-clock)>.004)clock=c;RAIN.t=9999;const on=r.rain>0;if(on!==RAIN.on){RAIN.on=on;toast(on?"It's starting to rain 🌧":"The rain has stopped ☀️",1600);}RAIN.storm=r.rain===2;}
  if(NET.host&&r.need_snap)netApi(NET.code+"/snap",{player:NET.me,token:NET.token,snap:netSnap()}).catch(()=>{});
  if($("#friends")&&!$("#friends").classList.contains("hidden"))netUI();}
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// other players: a blocky person with their name over the head, walking towards where their game says they are
const NETCOL=[0x3a7ad8,0xd8503a,0x3ab060,0xd8a02a,0x9a4ad8,0x2ab0b0];
function netPMesh(id,name,look){
  const outfit=lookCols(look??0);if(look==null)outfit.shirt=NETCOL[id%NETCOL.length];
  const g=makePerson(look??0,outfit,'player',name===null?null:scene),{mats,legs,arms,head}=g.userData;
  const M=c=>{const m=new THREE.MeshBasicMaterial({color:c});m.userData.c=new THREE.Color(c);mats.push(m);return m;};
  const B=(w,h,d,m,x,y,z,par)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);(par||g).add(b);return b;};
  if(name!==null){const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");x.font="bold 34px sans-serif";const w=Math.min(250,x.measureText(name).width+24);x.fillStyle="rgba(0,0,0,.55)";x.fillRect((256-w)/2,6,w,52);x.fillStyle="#fff";x.textAlign="center";x.fillText(name,128,44);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(1.6,.4,1);sp.position.y=2.35;g.add(sp);}
  // armour pieces: hidden until the player wears them; netArm colours them
  const AM=()=>{const m=M(0xffffff);return m;},am=[AM(),AM(),AM(),AM()],armP=[[B(.54,.225,.54,am[0],0,.405,0,head),B(.54,.24,.06,am[0],0,.26,.25,head)],[B(.54,.76,.32,am[1],0,1.11,0),...arms.map(A=>B(.24,.36,.26,am[1],0,-.14,0,A))],legs.map(Lg=>B(.27,.5,.27,am[2],0,-.27,0,Lg)),legs.map(Lg=>B(.27,.2,.29,am[3],0,-.66,-.01,Lg))];
  armP.forEach(L=>L.forEach(b=>b.visible=false));
  Object.assign(g.userData,{am,armP});return g;}
function netArm(o,code){const U=o.g.userData;o.arm=code;for(let i=0;i<4;i++){const c=(code>>(i*4))&15,col=ARMPAL[c];U.armP[i].forEach(b=>b.visible=!!col);if(i===0)U.hairstyle.visible=!col;if(col){U.am[i].userData.c.set(col);U.am[i].color.set(col);}}}
function netSee(p){let o=NET.P[p.id];if(!p.s||p.s[7]!==DIM){if(o)o.g.visible=false;if(o)o.s=p.s;return;}
  const lk=p.s[9]!=null?p.s[9]:null;if(!o||o.name!==p.name||o.look!==lk){const old=o&&o.g.position.clone();if(o)netDrop(p.id);o=NET.P[p.id]={g:netPMesh(p.id,p.name,lk),name:p.name,s:p.s,host:p.host,look:lk,arm:-1};if(old)o.g.position.copy(old);else o.g.position.set(p.s[0],p.s[1],p.s[2]);}
  if((p.s[10]||0)!==o.arm)netArm(o,p.s[10]||0);
  if((p.s[5]||0)!==o.held)netHeld(o,p.s[5]||0);
  o.s=p.s;o.host=p.host;o.g.visible=true;petsSee(o,p.id,p.pets);vilGot(p.vil);}
// what a friend is holding shows in their right hand
const netHeldMat=new THREE.MeshBasicMaterial({map:tex,alphaTest:.5,side:THREE.DoubleSide});netHeldMat.userData.c=new THREE.Color(0xffffff);
function netHeld(o,id){const U=o.g.userData;o.held=id;if(U.heldM){U.heldM.parent.remove(U.heldM);U.heldM.geometry.dispose();U.heldM=null;}
  const B=BL[id];if(!id||!B||!B.t)return;if(!U.mats.includes(netHeldMat))U.mats.push(netHeldMat);
  const m=new THREE.Mesh(heldGeo(B),netHeldMat),flat=m.geometry.type==="PlaneGeometry";m.scale.setScalar(flat?2:.9);m.position.set(0,flat?-.78:-.7,flat?-.3:-.16);m.rotation.set(flat?-.7:0,flat?.75:.6,flat?0:.2);U.arms[1].add(m);U.heldM=m;}
function netDrop(id){const o=NET.P[id];if(!o)return;if(o.veh){scene.remove(o.veh);o.veh=null;}petsDrop(id);removePerson(o.g);delete NET.P[id];}
// 2026-12-14 (Barbara: "make other animals visible to multiplayer — my glimmer newt named Glimmer, my friend can't see it"):
// each player's own creatures (tamed or given a name tag) travel with their position; friends see a copy that follows them, name tag included.
// 2026-12-14 (Barbara: "all animals should be visible on both screens"): every animal near you is shared too, not just pets.
// Each game still runs its own animals; friends see copies, and a hit on a copy is sent to the game that owns the animal.
function petsOut(){const L=[];for(const m of MOBS){if(m.netp||m.K.boss||m.g.userData.segs)continue;const p=m.g.position,d=Math.hypot(p.x-P.x,p.z-P.z);
  if(d>((m.tamed||m.name)?96:64))continue;L.push([d-((m.tamed||m.name)?1000:0),m]);}L.sort((a,b)=>a[0]-b[0]);
  return L.slice(0,40).map(([,m])=>{const p=m.g.position;if(!m.uid)m.uid=Math.random().toString(36).slice(2,10);
    return [m.kind,m.name||"",+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+(m.yaw||0).toFixed(2),(m.sit?1:0)|(m.baby?2:0)|(!m.K.animal&&!m.tamed&&m.K.atk?4:0),m.uid];});}
// only one game makes new wild animals where players are together: the friend who joined first (the host is first of all)
// 2026-12-15 (Barbara: "sync these too — maybe be in the same world so we don't generate 2 at once"): one world for everyone —
// the game that runs a monster lets it chase whoever is closest (a friend too, hits travel to them); one game steers each village's people
// and the others copy them exactly; explosions and fireworks show on every screen.
let FXIN=false;
function fxSend(k,x,y,z,r){if(!NET.on||FXIN)return;(NET.fx=NET.fx||[]).push({k,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),r:+r||0,dim:DIM});}
function fxGot(v){if(v.dim!==DIM)return;FXIN=true;try{if(v.fk==="fw")launchFirework(v.x,v.y,v.z);
  else if(v.fk==="boom"){const r=Math.max(1,Math.min(8,+v.rad||2));burstColor(v.x,v.y,v.z,0xffa040,26);burstColor(v.x,v.y+.5,v.z,0x606060,16);const d=Math.hypot(P.x-v.x,P.y+1-v.y,P.z-v.z);
    tone(110,30,.7,"sawtooth",Math.max(.02,.16-d*.004));if(!pvpOn()&&d<r*2)hurtMe(Math.round(14*(1-d/(r*2)))+1,P.x-v.x,P.z-v.z,"An explosion got you.");}}finally{FXIN=false;}}
const VILIN={};
function vilPK(o){return o.v.cx+","+o.v.cz+":"+o.i;}
function vilMine(v){if(!NET.on)return true;for(const id in NET.P){const o=NET.P[id];if(+id<NET.me&&o.s&&o.s[7]===0&&Math.hypot(o.s[0]-v.cx,o.s[2]-v.cz)<100)return false;}return true;}
function vilOut(){if(DIM)return [];const L=[];for(const o of VILLAGERS){if(o.cop||!o.v||!vilMine(o.v))continue;const p=o.g.position,d=Math.hypot(p.x-P.x,p.z-P.z);if(d<90)L.push([d,o]);}
  L.sort((a,b)=>a[0]-b[0]);return L.slice(0,60).map(([,o])=>{const p=o.g.position;return [vilPK(o),+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+o.g.rotation.y.toFixed(2),(o.sleep?1:0)|(o.flee>0?2:0)];});}
function vilGot(list){const now=performance.now();for(const d of Array.isArray(list)?list:[])if(Array.isArray(d)&&d.length>=6)VILIN[d[0]]={x:d[1],y:d[2],z:d[3],yaw:d[4],f:d[5],t:now};}
function vilFollow(o,dt){if(!NET.on||!o.v||vilMine(o.v))return false;const r=VILIN[vilPK(o)];if(!r||performance.now()-r.t>2500)return false;const g=o.g,p=g.position,sl=!!(r.f&1);
  if(o.life&&sl!==!!o.sleep){lifeBed(o,sl);o.plan=null;}if(sl)return true;const dx=r.x-p.x,dz=r.z-p.z,d=Math.hypot(dx,dz);
  if(d>12)p.set(r.x,r.y,r.z);else{const k=Math.min(1,dt*6);p.x+=dx*k;p.y+=(r.y-p.y)*k;p.z+=dz*k;}let a=r.yaw-g.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));g.rotation.y+=a*Math.min(1,dt*8);
  o.walk+=dt*Math.min(d*20,9);return true;}
function friendChase(m,dt,dist){const K=m.K;if(!NET.on||K.animal||m.tamed||!K.atk||K.boss||K.fly||m.angry>0&&K.neutral)return null;const p=m.g.position;let best=null,bd=Math.min(dist,20);
  for(const id in NET.P){const o=NET.P[id],s=o.s;if(!s||s[7]!==DIM||s[8]===1||!o.g.visible)continue;const d=Math.hypot(s[0]-p.x,s[2]-p.z);if(d<bd&&Math.abs(s[1]-p.y)<6){bd=d;best=[+id,s];}}
  if(!best||!MONSTERS)return null;const [id,s]=best,dx=s[0]-p.x,dz=s[2]-p.z,l=Math.hypot(dx,dz)||1;m.yaw=Math.atan2(-dx,-dz);m.fcd=(m.fcd||0)-dt;
  if(l<K.hw+.9&&m.fcd<=0){m.fcd=1;NET.hits=NET.hits||[];NET.hits.push({to:id,d:K.atk,w:"mob:"+(m.name||K.name),kx:+(dx/l).toFixed(2),kz:+(dz/l).toFixed(2),kb:1});}
  return l<K.hw+.6?[0,0]:[dx/l*K.speed,dz/l*K.speed];}
function netSpawnHere(){if(!NET.on)return true;for(const id in NET.P){const o=NET.P[id];if(+id<NET.me&&o.s&&o.s[7]===DIM&&Math.hypot(o.s[0]-P.x,o.s[2]-P.z)<72)return false;}return true;}
function ghostTargets(){const L=[];for(const id in NET.P){const o=NET.P[id];if(!o.pets||!o.g.visible)continue;for(const k in o.pets){const q=o.pets[k],K=KINDS[q.kind];if(!K)continue;
  L.push({g:q.g,K:{hw:K.hw*(q.baby?.5:1),h:K.h*(q.baby?.5:1),name:K.name,hp:K.hp},hp:K.hp,name:q.name,ghost:{owner:+id,uid:q.uid,who:o.name}});}}return L;}
function ghostHit(m,dmg){const p=m.g.position;NET.mhit=NET.mhit||[];NET.mhit.push({to:m.ghost.owner,uid:m.ghost.uid,d:dmg,kx:+(p.x-P.x).toFixed(2),kz:+(p.z-P.z).toFixed(2)});
  burstColor(p.x,p.y+.5,p.z,0xff4040,5);pop(600,.08,.3);}
function ghostGot(v){const m=MOBS.find(m=>m.uid===v.uid);if(m&&!ME.dead)hitMob(m,Math.max(1,Math.min(20,+v.d||1)),+v.kx||0,+v.kz||0);}
function petsSee(o,pid,list){o.pets=o.pets||{};const keep={};(Array.isArray(list)?list:[]).forEach((d,i)=>{if(!Array.isArray(d)||!KINDS[d[0]])return;const key=d[7]?String(d[7]):i+":"+d[0]+":"+d[1];keep[key]=1;let q=o.pets[key];
    if(!q){q=o.pets[key]={g:mobMesh(d[0]),kind:d[0],name:String(d[1]||"").slice(0,20),walk:0,uid:d[7]||""};q.g.position.set(d[2],d[3],d[4]);nameSprite(q);}
    q.baby=!!((d[6]||0)&2);q.g.scale.setScalar(q.baby?.5:1);
    q.to=[d[2],d[3],d[4]];q.yaw=d[5];q.sit=(d[6]||0)&1;q.mean=!!((d[6]||0)&4);});
  for(const k in o.pets)if(!keep[k])petGone(o.pets[k]),delete o.pets[k];}
function petGone(q){scene.remove(q.g);q.g.traverse(x=>{if(x.isMesh)x.geometry.dispose();});for(const m of q.g.userData.mats||[])m.dispose();}
function petsDrop(id){const o=NET.P[id];if(!o||!o.pets)return;for(const k in o.pets)petGone(o.pets[k]);o.pets={};}
function petsDraw(dt){for(const id in NET.P){const o=NET.P[id];if(!o.pets)continue;for(const k in o.pets){const q=o.pets[k],p=q.g.position;q.g.visible=o.g.visible;if(!q.to)continue;
  const dx=q.to[0]-p.x,dy=q.to[1]-p.y,dz=q.to[2]-p.z,d=Math.hypot(dx,dz);if(d>20)p.set(...q.to);else{const f=Math.min(1,dt*8);p.x+=dx*f;p.y+=dy*f;p.z+=dz*f;}
  let r=(q.yaw||0)-q.g.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));q.g.rotation.y+=r*Math.min(1,dt*8);
  const legs=q.g.userData.legs||[];q.walk+=Math.min(d,1)*dt*12;const sw=Math.sin(q.walk)*.6*Math.min(1,d*3);legs.forEach((lg,j)=>lg.rotation.x=j%2?sw:-sw);}}}
// friends' poses: crouching (lower and bent), flying (legs trail, arms out), swimming (lying forward, arms stroking)
function netPose(o,f,dt){const g=o.g,U=g.userData,cr=!!(f&2),fl=!!(f&4)&&!(f&8),sw=!!(f&8);const tx=sw?-1.25:cr?-.38:fl?-.18:0;
  U.torso.rotation.x+=(tx*(sw?0:1)-U.torso.rotation.x)*Math.min(1,dt*10);g.rotation.x+=((sw?tx:0)-g.rotation.x)*Math.min(1,dt*8);
  g.rotation.order="YXZ";g.scale.y+=((cr?.84:1)-g.scale.y)*Math.min(1,dt*10);
  if(fl){U.legs[0].rotation.x=U.legs[1].rotation.x=.35;U.arms[0].rotation.z=.5;if(!(f&1))U.arms[1].rotation.z=-.5;}else{U.arms[0].rotation.z=0;U.arms[1].rotation.z=0;}
  if(sw){const t=performance.now()/260;U.arms[0].rotation.x=Math.sin(t)*1.4-1.4;if(!(f&1))U.arms[1].rotation.x=-Math.sin(t)*1.4-1.4;U.legs[0].rotation.x=Math.sin(t*2)*.4;U.legs[1].rotation.x=-Math.sin(t*2)*.4;}
  if(cr)U.head.rotation.x+=.3;}
function netDraw(dt){const L=DIM?(DIM===2?.9:.8):.1+.9*dayLight()**2;
  for(const id in NET.P){const o=NET.P[id],g=o.g,s=o.s;if(!g.visible||!s)continue;const k=Math.min(1,dt*10),ox=g.position.x,oz=g.position.z;
    g.position.x+=(s[0]-ox)*k;g.position.y+=(s[1]-g.position.y)*k;g.position.z+=(s[2]-oz)*k;let dy=s[3]-g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));g.rotation.y+=dy*k;
    const U=g.userData,sp=Math.hypot(g.position.x-ox,g.position.z-oz)/Math.max(dt,.001);U.walk+=dt*Math.min(sp,8)*1.6;const sw=Math.min(1,sp/3)*Math.sin(U.walk)*.7;
    U.legs[0].rotation.x=sw;U.legs[1].rotation.x=-sw;if(s[11]){U.legs[0].rotation.x=U.legs[1].rotation.x=-1.35;}netVeh(o,s,dt);U.arms[0].rotation.x=-sw;U.arms[1].rotation.x=(s[6]&1)?-1.4+Math.sin(performance.now()/60)*.5:sw;netPose(o,s[6]|0,dt);U.head.rotation.x=-s[4]*.8;U.eyes.scale.y=(performance.now()*.001+U.phase)%4.3<.115?.09:1;
    U.mats.forEach(m=>m.color.copy(m.userData.c).multiplyScalar(L));if(o.hurtT>0){o.hurtT-=dt;U.mats.forEach(m=>m.color.lerp(PVPRED,.65));}}}
// chat (T or Enter) — the host's chat can also hold commands that start with "/"
function chatLine(html,cls){const box=$("#chatLog");if(!box)return;const d=document.createElement("div");d.className="cl"+(cls?" "+cls:"");d.innerHTML=html;box.appendChild(d);while(box.children.length>8)box.firstChild.remove();setTimeout(()=>d.classList.add("old"),12000);}
function chatOpen(pre){if(!playing||WIN||ME.dead)return;chatOn=true;const i=$("#chatIn");i.classList.remove("hidden");i.value=pre||"";$("#chatLog").classList.add("open");if(document.exitPointerLock)document.exitPointerLock();setTimeout(()=>i.focus(),0);}
function chatClose(){chatOn=false;const i=$("#chatIn");i.blur();i.classList.add("hidden");$("#chatLog").classList.remove("open");if(!TOUCH)lock();}
function chatSend(){const t=$("#chatIn").value.trim().slice(0,140);chatClose();if(!t)return;if(t[0]==="/"){netCommand(t);return;}if(ME.muted){chatLine("🔇 The host has muted your chat for now.","err");return;}if(NET.on)NET.chat.push(t);chatLine(`<b>${esc(netName())}</b>: ${esc(t)}`,"me");}
// ---- the host's commands ----
const CMDHELP=[["/time day · noon · sunset · night · midnight","change the time"],["/weather clear · rain · storm","change the weather"],["/gamemode creative · survival [name|all]","switch how someone plays"],
  ["/give <name|me|all> <item> [how many]","give things (e.g. /give Sam diamond 5)"],["/tp <name>","go to a player"],["/tp <name> here","bring a player to you"],["/tp <x> <y> <z>","jump to a place"],
  ["/fly [name|me|all] [on|off]","let someone fly, even in survival (double-tap Space)"],["/heal [name|all]","fill hearts and hunger"],["/say <words>","a big message for everyone"],["/kick <name>","send a player home"],["/players","who's here"],["/bed (or /home)","go back to your bed (anyone can use it)"]];
function netWho(n){n=String(n||"").toLowerCase();if(!n)return null;if(n==="me")return {id:NET.me,name:netName(),me:true};const L=NET.view.filter(p=>p.id!==NET.me);return L.find(p=>p.name.toLowerCase()===n)||L.find(p=>p.name.toLowerCase().startsWith(n))||null;}
function itemByName(s){s=String(s||"").toLowerCase().replace(/[_\-]+/g," ").trim();if(!s)return 0;let i=BL.findIndex((b,j)=>j&&!b.hide&&b.n.toLowerCase()===s);if(i<1)i=BL.findIndex((b,j)=>j&&!b.hide&&b.n.toLowerCase()===s.replace(/s$/,""));if(i<1)i=BL.findIndex((b,j)=>j&&!b.hide&&b.n.toLowerCase().startsWith(s));if(i<1)i=BL.findIndex((b,j)=>j&&!b.hide&&b.n.toLowerCase().includes(s));return i>0?i:0;}
function netCommand(t){chatLine(`<i>${esc(t)}</i>`,"me");if(/^\/(bed|home)\b/i.test(t.trim())){bedTp();return;}   // anyone can go to their own bed, friends too
  if(NET.on&&!NET.host){chatLine("Only the host (the person whose world this is) can use commands.","err");return;}   // in your own world you are always the host
  const a=t.slice(1).split(/\s+/),c=(a.shift()||"").toLowerCase(),say=(m,k)=>chatLine(m,k||"sys"),send=(to,cc)=>{if(NET.on)NET.cmds.push({to,c:cc});},each=(who,f)=>{if(who==="all"){f({id:NET.me,me:true,name:netName()});send(0,null);return true;}const p=netWho(who||"me");if(!p){say(`No player called "${esc(who)}". Type /players to see who's here.`,"err");return false;}f(p);return true;};
  if(c==="help"||c==="?"){say("<b>Host commands</b> (Esc → 🛡️ Admin tools has buttons for these)<br>"+CMDHELP.concat(ADMHELP).map(([a,b])=>`<code>${esc(a)}</code> — ${b}`).join("<br>"));return;}
  if(admCommand(c,a,say,send))return;
  if(c==="players"||c==="list"){say("👥 "+[`${esc(netName())} (host)`,...NET.view.filter(p=>p.id!==NET.me).map(p=>esc(p.name))].join(", "));return;}
  if(c==="time"){const T={day:.05,morning:.05,noon:.25,sunset:.47,evening:.47,night:.6,midnight:.75},w=(a[0]||"").toLowerCase(),v=T[w]!==undefined?T[w]:parseFloat(w);if(!(v>=0&&v<=1)){say("Try /time day, noon, sunset, night or midnight.","err");return;}clock=v;NET.t=0;say(`🕒 Time set to ${esc(w)} for everyone.`);return;}
  if(c==="weather"){const w=(a[0]||"").toLowerCase();if(!["clear","rain","storm"].includes(w)){say("Try /weather clear, rain or storm.","err");return;}RAIN.on=w!=="clear";RAIN.storm=w==="storm";RAIN.t=w==="clear"?600:300;say(`🌦 Weather: ${w}.`);return;}
  if(c==="gamemode"||c==="gm"){const m=(a[0]||"").toLowerCase().startsWith("c")?"creative":(a[0]||"").toLowerCase().startsWith("s")?"survival":"";if(!m){say("Try /gamemode creative or /gamemode survival (add a name for someone else).","err");return;}
    const who=a[1]||"me";if(who==="all"){netSetMode(m);send(0,{k:"mode",m});say(`🎮 Everyone is in ${m} now.`);return;}const p=netWho(who);if(!p){say(`No player called "${esc(who)}".`,"err");return;}if(p.me)netSetMode(m);else send(p.id,{k:"mode",m});say(`🎮 ${esc(p.name)} is in ${m} now.`);return;}
  if(c==="give"){let who=a[0],nm=a.slice(1),n=1;if(nm.length&&/^\d+$/.test(nm[nm.length-1]))n=Math.min(640,+nm.pop());const id=itemByName(nm.join(" "));if(!id){say(`I don't know the item "${esc(nm.join(" "))}".`,"err");return;}
    const giveMe=()=>{give(id,n);hud();};if(who==="all"){giveMe();send(0,{k:"give",id,n});say(`🎁 Everyone got ${n} ${esc(BL[id].n)}.`);return;}const p=netWho(who||"me");if(!p){say(`No player called "${esc(who)}".`,"err");return;}if(p.me)giveMe();else send(p.id,{k:"give",id,n});say(`🎁 ${esc(p.name)} got ${n} ${esc(BL[id].n)}.`);return;}
  if(c==="tp"){if(a.length>=3&&a.slice(0,3).every(v=>/^-?\d+(\.\d+)?$/.test(v))){P.x=+a[0]+.5;P.y=Math.max(1,Math.min(CH-2,+a[1]));P.z=+a[2]+.5;P.vx=P.vy=P.vz=0;ME.peak=null;tpSafe();say(`🌀 Jumped to ${a[0]}, ${a[1]}, ${a[2]}.`);return;}
    const p=netWho(a[0]);if(!p||p.me){say("Who? Try /tp Sam, /tp Sam here, or /tp 100 40 -20.","err");return;}
    if((a[1]||"").toLowerCase()==="here"){if(DIM){say("Go back to the overworld first.","err");return;}send(p.id,{k:"tp",x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2)});say(`🌀 Bringing ${esc(p.name)} to you.`);return;}
    if(!p.s||p.s[7]!==DIM){say(`${esc(p.name)} isn't in this world right now.`,"err");return;}P.x=p.s[0]+.8;P.y=p.s[1]+.2;P.z=p.s[2];P.vx=P.vy=P.vz=0;ME.peak=null;tpSafe();say(`🌀 You went to ${esc(p.name)}.`);return;}
  if(c==="fly"){let who=a[0]||"me",o=(a[1]||"").toLowerCase();if(/^(on|off)$/.test(who.toLowerCase())){o=who.toLowerCase();who="me";}
    if(who==="all"){const on=o!=="off";netFly(on);send(0,{k:"fly",on});say(on?"🕊️ Everyone can fly now — double-tap Space.":"🕊️ Flying is off for everyone.");return;}
    const p=netWho(who);if(!p){say(`No player called "${esc(who)}".`,"err");return;}const on=o?o==="on":(p.me?!ME.canFly:true);if(p.me)netFly(on);else send(p.id,{k:"fly",on});say(on?`🕊️ ${esc(p.name)} can fly now.`:`🕊️ ${esc(p.name)} can't fly any more.`);return;}
  if(c==="heal"){const who=a[0]||"me";if(who==="all"){netHeal();send(0,{k:"heal"});say("❤️ Everyone is healed.");return;}const p=netWho(who);if(!p){say(`No player called "${esc(who)}".`,"err");return;}if(p.me)netHeal();else send(p.id,{k:"heal"});say(`❤️ ${esc(p.name)} is healed.`);return;}
  if(c==="say"){const m=a.join(" ").slice(0,120);if(!m){say("Try /say Welcome to my world!","err");return;}send(0,{k:"say",text:m});return;}
  if(c==="kick"){const p=netWho(a[0]);if(!p||p.me){say("Who? Try /kick Sam.","err");return;}send(p.id,{k:"kick"});say(`👢 ${esc(p.name)} was sent home.`);return;}
  say(`I don't know "/${esc(c)}". Type /help to see the commands.`,"err");}
function netSetMode(m){MODE=m;if(m!=="creative"&&!ME.canFly){P.fly=false;}$("#mode").textContent=MODE==="creative"?(TOUCH?"Creative — tap ⬆ twice to fly":"Creative — double-tap Space to fly"):"Survival";if(WIN)closeWin();hud();bars();}
function netFly(on){ME.canFly=!!on;if(!on&&MODE!=="creative"&&P.fly){P.fly=false;ME.peak=null;ME.fx=ME.fx||{};ME.fx.slowfall=Math.max(ME.fx.slowfall||0,8);fxHud();}if(MODE!=="creative")$("#mode").textContent=on?(TOUCH?"Survival — tap ⬆ twice to fly":"Survival — double-tap Space to fly"):"Survival";}
function netHeal(){ME.hp=20;ME.food=20;ME.air=10;bars();burstColor(P.x,P.y+1.2,P.z,0xff6080,12);}
function netRunCmd(c,from){if(admRun(c,from))return;if(c.k==="mode"&&(c.m==="creative"||c.m==="survival")){netSetMode(c.m);toast(`🎮 ${from||"The host"} switched you to ${c.m}.`,2200);}
  else if(c.k==="give"&&BL[c.id]&&c.n>0){give(c.id,Math.min(640,c.n));hud();toast(`🎁 ${from||"The host"} gave you ${c.n} ${BL[c.id].n}.`,2200);}
  else if(c.k==="tp"&&Number.isFinite(c.x)){if(DIM){toast("The host wants you — go back to the overworld.",2000);return;}P.x=c.x+.8;P.y=c.y+.2;P.z=c.z;P.vx=P.vy=P.vz=0;ME.peak=null;tpSafe();toast(`🌀 ${from||"The host"} brought you over.`,1800);}
  else if(c.k==="fly"){netFly(c.on);toast(c.on?`🕊️ ${from||"The host"} let you fly! ${TOUCH?"Tap ⬆ twice":"Double-tap Space"} to take off.`:`🕊️ ${from||"The host"} turned your flying off.`,2600);}
  else if(c.k==="heal"){netHeal();toast(`❤️ ${from||"The host"} healed you.`,1600);}
  else if(c.k==="say"&&c.text){toast(`📣 ${from}: ${String(c.text).slice(0,120)}`,4000);}
  else if(c.k==="kick"){netGone(`👢 ${from||"The host"} sent you home.`);}}
// the friends panel (from the pause menu or the main menu)
function netUI(){const p=$("#friends");if(!p)return;const st=$("#fState"),hostB=$("#fHost"),joinRow=$("#fJoinRow"),leaveB=$("#fLeave");
  hostB.classList.toggle("hidden",NET.on||!playing||NET.guest);joinRow.classList.toggle("hidden",NET.on);leaveB.classList.toggle("hidden",!NET.on);
  $("#chatB").classList.toggle("hidden",!(playing&&TOUCH));leaveB.textContent=NET.guest?"🏠 Leave and go back to my world":"🔒 Close my world to friends";
  st.innerHTML=NET.on?`<div class="code">${NET.code}</div><p class="tip">${NET.host?"Your friends open Blockwild, pick <b>👫 Join a friend's world</b> and type this code. You're the host: press <b>T</b> and type <b>/help</b> for commands.":"You're visiting. Things you build stay in your friend's world. Press <b>T</b> to chat."}</p><p class="tip">👥 ${[...NET.view].map(q=>esc(q.name)+(q.host?" ⭐":"")).join(", ")||esc(netName())}</p>`:
    `<p class="tip">Play together online. One person opens their world (they're the host, with commands); a friend joins with the room code.</p>`;}
function friendsOpen(){const n=$("#fName");n.value=netName()==="Player"?"":netName();$("#friends").classList.remove("hidden");netUI();}
$("#friendsB").onclick=friendsOpen;$("#friendsM").onclick=friendsOpen;$("#fBack").onclick=()=>{$("#friends").classList.add("hidden");if(playing&&!TOUCH)lock();else if(playing)$("#pause").classList.remove("hidden");};
$("#fHost").onclick=netHost;$("#fJoin").onclick=()=>netJoin($("#fCode").value);$("#fLeave").onclick=()=>{$("#friends").classList.add("hidden");if(NET.host)lsSet("blockwild.hostOn",0);netLeave();if(playing&&!TOUCH)lock();};$("#chatB").onclick=()=>chatOpen("");
admWire();
// sound on/off: the M key or the button in the pause menu (uses the site's mute switch, so it is remembered)
function soundLabel(){const b=$("#soundB");if(b)b.textContent=window.hwMute&&window.hwMute.off?"🔇 Sound: Off (press M)":"🔊 Sound: On (press M)";}
function soundToggle(){if(!window.hwMute)return;window.hwMute.set(!window.hwMute.off);soundLabel();toast(window.hwMute.off?"🔇 Sound off — press M to turn it back on":"🔊 Sound on",1500);}
$("#soundB").onclick=soundToggle;soundLabel();
$("#fName").oninput=e=>{try{localStorage.setItem("blockwild.name",e.target.value.replace(/[<>&"']/g,"").trim().slice(0,14));}catch(_){}};
// 2026-12-12 (Barbara: "make multiplayer able to hit each other with anything"): friends in the same world can hit each other —
// left-click with anything in your hand (fists, swords, a fish, a block…), and arrows, tridents, snowballs, blaster bolts, pebbles, boomerangs,
// bouncy balls, water balloons, seed bombs, paper planes and explosions hit them too. The hit is sent to their game, which takes the hearts off.
// The 🕊️ Peaceful friends mod (host) switches it off. Creative players can't be hurt.
MODLIST.push(["peace","🕊️ Peaceful friends","players can't hurt each other"]);
const PVPRED=new THREE.Color(0xff2020);
function pvpOn(){return NET.on&&!MOD("peace");}
function pvpTargets(){if(!pvpOn())return [];const L=[];for(const id in NET.P){const o=NET.P[id];if(o.g.visible&&o.s)L.push({g:o.g,K:{hw:.3,h:1.9},netp:+id});}return L;}
function pvpWhat(it){if(!it||!it.n||it.n==="Air")return "a punch";const n=it.item||it.tool?it.n:"a block of "+it.n;return /^a block/.test(n)?n:/^[AEIOU]/i.test(n)?"an "+n:"a "+n;}
function pvpHit(id,dmg,what,kx,kz,kb){if(!pvpOn())return false;const o=NET.P[id];if(!o||!o.s)return false;
  if(o.s[8]){toast(`${o.name} is in Creative — they can't be hurt.`,1400);return false;}
  NET.hits=NET.hits||[];if(NET.hits.length<16)NET.hits.push({to:+id,d:Math.max(1,Math.min(20,Math.round(dmg))),w:String(what).slice(0,40),kx:+(kx||0).toFixed(2),kz:+(kz||0).toFixed(2),kb:Math.min(3,kb||1)});
  o.hurtT=.3;const q=o.g.position;burstColor(q.x,q.y+1.2,q.z,0xff4040,6);pop(500,.08,.25);STATS&&(STATS.pvp=(STATS.pvp||0)+1);return true;}
function pvpGot(v){if(MOD("peace")||ME.dead)return;const d=Math.max(1,Math.min(20,+v.d||1)),who=esc(v.from||"A friend"),w=String(v.w||"something");
  if(/^mob:/.test(w)){const nm=w.slice(4);hurtMe(Math.max(1,Math.min(20,+v.d||1)),+v.kx||.001,+v.kz||0,`${/^[A-Z]/.test(nm)&&!/ /.test(nm)?nm:"A "+nm} got you.`);return;}
  if(!survival()){return;}const hp=ME.hp;const kx=+v.kx||0,kz=+v.kz||0;hurtMe(d,kx||.001,kz,`${v.from||"A friend"} got you with ${w}.`);
  if(ME.hp<hp){const kb=Math.min(3,+v.kb||1);if(kb>1){const l=Math.hypot(kx,kz)||1;P.vx+=kx/l*4*(kb-1);P.vz+=kz/l*4*(kb-1);}toast(`⚔️ ${v.from||"A friend"} hit you with ${w}`,1300);}}
// things you threw or shot: each list says how to find the thing, how much it hurts and what to call it
function pvpLists(){return [[ARROWS,a=>a.mine&&a.m,a=>a.dmg||3,()=>"an arrow"],[TRIDS,t=>t.state==="fly"&&t.m,t=>t.dmg||6,()=>"a trident"],
  [THROWN,t=>!t.by&&t.m,t=>t.kind==="snow"?1:2,t=>t.kind==="snow"?"a snowball":t.kind==="pearl"?"a Shadow pearl":"something thrown"],
  [EBOLTS,b=>b.m,b=>b.dmg||4,b=>`a ${b.B.el} blaster`],[PEBS,b=>b.m,()=>3,()=>"a slingshot pebble"],[BOOMS,b=>b.mine&&!b.back&&b.g,()=>4,()=>"a boomerang"],
  [BALLS,b=>b.age<4&&b.m,()=>1,()=>"a bouncy ball"],[WBAL,b=>b.m,()=>1,()=>"a water balloon"],[SBOMBS,b=>b.m,()=>1,()=>"a seed bomb"],[PLANES,b=>!b.landed&&b.g,()=>1,()=>"a paper plane"]];}
function pvpTick(dt){if(!dt||!pvpOn())return;const T=[];for(const id in NET.P){const o=NET.P[id];if(o.g.visible&&o.s)T.push([+id,o.g.position]);}if(!T.length)return;
  for(const [list,mesh,dmg,name] of pvpLists())for(const it of list){const m=mesh(it);if(!m)continue;const p=m.position,a=it._pvpP||p.clone();it._pvpP=p.clone();it._pvpH=it._pvpH||{};
    for(const [id,q] of T){if(it._pvpH[id])continue;let hit=false;for(let k=0;k<=4&&!hit;k++){const x=a.x+(p.x-a.x)*k/4,y=a.y+(p.y-a.y)*k/4,z=a.z+(p.z-a.z)*k/4;hit=Math.abs(x-q.x)<.45&&Math.abs(z-q.z)<.45&&y>q.y-.1&&y<q.y+2;}
      if(hit){it._pvpH[id]=1;const v=it.v||{x:p.x-a.x,z:p.z-a.z};pvpHit(id,dmg(it),name(it),v.x,v.z,1);}}}}
function pvpBoom(cx,cy,cz,r){if(!pvpOn())return;for(const id in NET.P){const o=NET.P[id];if(!o.g.visible||!o.s)continue;const q=o.g.position,d=Math.hypot(q.x-cx,q.y+1-cy,q.z-cz);if(d<r*2)pvpHit(+id,Math.round(14*(1-d/(r*2)))+1,"an explosion",q.x-cx,q.z-cz,2);}}
// 2026-12-12 (Barbara: "add something in commands kill every monster in day"): /daykill on — every monster burns away while it's day
// (it's also the ☀️ Monster-free days mod, so friends in your world get it too). Animals, pets and bosses are left alone (dinosaurs and village iron golems burn too).
MODLIST.push(["daykill","☀️ Monster-free days","every monster burns away while the sun is up (/daykill)"]);
let dkT=0;
// 2026-12-12 (Barbara: "remove every mob that attacks you including dinosaurs and iron golem"): dinosaurs and village iron golems count too (golems you built yourself stay)
function isMonster(m){const K=m.K;return (!K.animal||K.dinoB||m.kind==="ptero"||K.golem)&&!K.boss&&!K.snowg&&!m.tamed&&!m.keep&&!m.g.userData.segs;}
function dayKillTick(dt){if(!dt||!MOD("daykill")||DIM||isNight())return;dkT-=dt;if(dkT>0)return;dkT=.2;let n=0;
  for(const m of MOBS.slice()){if(!isMonster(m)||m.name)continue;const q=m.g.position;burstColor(q.x,q.y+m.K.h*.6,q.z,0xff8020,8);burstColor(q.x,q.y+m.K.h,q.z,0xffe060,4);
    BLADEON=true;try{hitMob(m,999,0,0,true);}finally{BLADEON=false;}if(MOBS.includes(m))removeMob(m);if(++n>=3)break;}
  if(n)tone(500,200,.25,"sawtooth",.04);}
// 2026-12-12 (Barbara: "add command to tp to your bed"): /bed or /home takes you to the bed you last slept in (or set with a right-click)
function bedTp(){if(ME.dead)return;if(DIM){chatLine("🛏️ Beds only work in the overworld — go back through the portal first.","err");return;}
  const s=ME.spawn;if(!s){chatLine("🛏️ You don't have a bed yet — right-click a bed to make it yours.","err");return;}
  if(P.ride)dismount();burstColor(P.x,P.y+1,P.z,0xa040ff,12);P.x=s.x+.5;P.z=s.z+.5;P.y=s.y+1;while(boxHit(P.x,P.y,P.z)&&P.y<CH-2)P.y++;tpSafe();P.vx=P.vy=P.vz=0;ME.peak=null;
  burstColor(P.x,P.y+1,P.z,0xa040ff,16);tone(300,900,.35,"sine",.06);const b=get(s.x,s.y,s.z);chatLine(b===ID.BED?"🛏️ Back at your bed.":"🛏️ Back where you wake up (your bed isn't there any more).","sys");}
// 2026-12-12 (Barbara: "add different character looks and also make armor show on the players"): 👕 My look in the pause menu —
// pick an outfit, skin and hair; friends see your look, and whatever armour you wear shows on you (helmet, chestplate, leggings, boots).
const OUTFITS=[["Explorer","#f08a20","#2f4a8a","#dddddd","#ffb050"],["Ocean","#2a8ad8","#1e2e4a","#f0f0f0","#7ac8ff"],["Forest","#3a9a4a","#5a3e22","#3a2a1a","#a0e070"],["Berry","#c03a8a","#3a2a5a","#ffffff","#ff90d0"],
  ["Sunny","#f0d030","#3a5ab0","#e04040","#ffffff"],["Ninja","#24242c","#1a1a20","#24242c","#d02020"],["Knight","#b02a2a","#6a6a72","#4a4a50","#f0c040"],["Snowy","#eef4ff","#7aa0d0","#5a7ab0","#a0d8ff"],
  ["Royal","#6a3ac0","#d0a020","#3a2060","#ffe070"],["Lava","#ff5a10","#3a1a10","#1a0a08","#ffd040"],["Astronaut","#e8e8f0","#c8c8d4","#5a5a66","#3a8ad8"],["Pirate","#f4f0e0","#3a2a1a","#1a1410","#c02020"]];
const SKINS=["#f6d8b8","#e0b48a","#c08a5a","#8a5a3a","#5a3a22","#7ad07a","#f0c098","#a8704a","#8ab8f0","#b08ad8"],HAIRS=["#6a3a1a","#1a1410","#e0c050","#b04a1a","#e8e8e8","#3a6ae0","#ff7ac0","#40c060","#8a3ad0","#20b0b0","#d02030","#f4e8b0","#ff8a20","#707078"];
const ARMPAL=[null,"#8a5a32","#d0d4da","#5ad8e0","#4a2e34","#e08a20","#c8744a"];
function armCode(s){if(!s||!BL[s.id]||!BL[s.id].armor)return 0;if(/^Copper /.test(BL[s.id].n))return 6;return {1:1,2:2,3:3,4:4,9:5}[BL[s.id].armor.tier]||0;}
function armCodes(){return armCode(ARM[0])|armCode(ARM[1])<<4|armCode(ARM[2])<<8|armCode(ARM[3])<<12;}
function myLook(){let v=0;try{v=+localStorage.getItem("blockwild.look")||0;}catch(e){}return v;}
// 2026-12-14 (Barbara: built-in character skins): 👪 the Puddington family — our own cartoon family, ready-made in My look.
// Stored in bits 14-16 of the look number, so friends see them too; picking any outfit/skin/hair afterwards goes back to your own look.
const FAMILY=[["Dad Ron","🧔","#3a8a5a","#b89a6a","#5a3a22","#d02a2a","#e0b48a","#5a3418",0],["Mom Rosa","👩","#1a9a9a","#1a9a9a","#7a2a4a","#ffd060","#c08a5a","#c8502a",0],
  ["Max","🛹","#6a3ac0","#22222a","#f0f0f0","#ff7a1a","#f6d8b8","#1a1410",0],["Pip","🎵","#f08ab0","#6ad0a0","#f0f0f0","#ff5a9a","#8a5a3a","#3a2414",0]];
const HSTYLES=["Tousled","Ponytail","Flower","Beanie","Mohawk","Afro","Long","Bob","Space buns","Braid","Spiky","Top bun","Cowboy hat","Headband","Curly","Bandana"];
function lookCols(v){v=+v||0;const ch=(v>>14)&7;if(ch&&FAMILY[ch-1]){const f=FAMILY[ch-1];return {style:f[8],shirt:f[2],pants:f[3],shoes:f[4],acc:f[5],skin:f[6],hair:f[7],name:f[0],char:ch};}const o=OUTFITS[(v&15)%OUTFITS.length],sk=SKINS[((v>>4)&15)%SKINS.length]||SKINS[1],hr=HAIRS[((v>>8)&15)%HAIRS.length]||HAIRS[0];return {style:((v>>12)&3)|(((v>>17)&3)<<2),shirt:o[1],pants:o[2],shoes:o[3],acc:o[4],skin:sk,hair:hr,name:o[0]};}
function lookSet(part,i){let v=myLook();if(part==="c")v=(v&~(7<<14))|(i<<14);else v&=~(7<<14);if(part==="c");else if(part==="o")v=(v&~15)|i;else if(part==="s")v=(v&~(15<<4))|(i<<4);else if(part==="style")v=(v&~(3<<12)&~(3<<17))|((i&3)<<12)|((i>>2&3)<<17);else v=(v&~(15<<8))|(i<<8);try{localStorage.setItem("blockwild.look",String(v));}catch(e){}lookApply();lookUI();}
function lookApply(){
  const look=myLook(),model=makePerson(look,lookCols(look),"player",null);
  arm.geometry.dispose();arm.geometry=model.userData.arms[0].geometry.clone();
  const {color,normal}=arm.geometry.attributes;
  for(let i=0;i<color.count;i++){
    const light=.8-.18*normal.getZ(i)+.15*normal.getX(i)-.11*normal.getY(i);
    color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light);
  }
  removePerson(model);
}
function lookUI(){const v=myLook(),cv=$("#lookPv");if(cv)drawMe(cv);
  const row=(id,list,part,cur,lab)=>{const el=$(id);if(!el)return;el.innerHTML=`<b>${lab}</b>`+list.map((c,i)=>`<button data-p="${part}" data-i="${i}" class="${i===cur?"on":""}" title="${Array.isArray(c)?c[0]:""}" style="background:${Array.isArray(c)?`linear-gradient(${c[1]} 55%,${c[2]} 55%)`:c}">${Array.isArray(c)?`<span>${c[0]}</span>`:""}</button>`).join("");};
  const own=!((v>>14)&7);row("#lkOutfit",OUTFITS,"o",own?v&15:-1,"Outfit");row("#lkSkin",SKINS,"s",own?(v>>4)&15:-1,"Skin");row("#lkHair",HAIRS,"h",own?(v>>8)&15:-1,"Hair");
  const ch=(v>>14)&7,fe=$("#lkFam");if(fe)fe.innerHTML="<b>Family</b>"+[["Me","🙂"],...FAMILY].map((f,i)=>`<button data-p="c" data-i="${i}" class="fam ${i===ch?"on":""}" title="${f[0]}">${f[1]} ${f[0]}</button>`).join("");
  $("#lkStyle").innerHTML="<b>Hair style</b>"+HSTYLES.map((name,i)=>`<button data-p="style" data-i="${i}" class="${i===(((v>>12)&3)|(((v>>17)&3)<<2))?"on":""}">${name}</button>`).join("");
  document.querySelectorAll("#looks button[data-p]").forEach(b=>b.onclick=()=>lookSet(b.dataset.p,+b.dataset.i));}
$("#lookB").onclick=()=>{$("#looks").classList.remove("hidden");$("#pause").classList.add("hidden");lookUI();};
$("#lookBack").onclick=()=>{$("#looks").classList.add("hidden");if(playing&&!TOUCH)lock();else if(playing)$("#pause").classList.remove("hidden");};
lookApply();
// 2026-12-12 (Barbara: "the code is the same no matter when I reload and when I close and then open"): your room code is kept on this
// computer; a secret key shows the server it's you, so reloading gets the same room back with your friends still in it.
function netKey(){let k=lsGet("blockwild.hostkey","");if(!k||k.length<8){k=Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)+Date.now().toString(36);lsSet("blockwild.hostkey",k);}return k;}
// 2026-12-12 (Barbara: "add real life technology now"): 📱 phone (map, flashlight, call home, weather, music off), 🚗 car (drives on land, climbs one block,
// honks), 🛗 elevator blocks (stand on one: Space goes up to the next elevator above, C goes down), 📺 TV (right-click to change channel) and LED lights.
function carMesh(){const g=new THREE.Group(),bx=(w,h,d,c,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c}));b.position.set(x,y,z);g.add(b);return b;};
  bx(1.3,.42,2.3,0xd02a2a,0,.5,0);bx(1.16,.42,1.1,0xb02020,0,.92,.15);bx(1.18,.34,.06,0x9ad8f0,0,.93,-.42);bx(1.18,.3,.06,0x9ad8f0,0,.93,.72);for(const sx of [-.59,.59])bx(.04,.3,.9,0x9ad8f0,sx,.93,.15);
  const wh=[];for(const sx of [-.66,.66])for(const sz of [-.75,.75]){const w=bx(.18,.44,.44,0x181818,sx,.22,sz);wh.push(w);bx(.2,.16,.16,0xa0a0a0,sx,.22,sz);}
  bx(.26,.12,.04,0xfff2a0,-.42,.55,-1.16);bx(.26,.12,.04,0xfff2a0,.42,.55,-1.16);bx(.26,.1,.04,0xff3030,-.42,.55,1.16);bx(.26,.1,.04,0xff3030,.42,.55,1.16);bx(.5,.1,.04,0xdddddd,0,.4,-1.16);
  g.userData.oars=[];g.userData.wheels=wh;scene.add(g);return g;}
function placeCar(){const f=aim(true);if(!f||BL[f.b].water)return;const x=f.x+.5+f.n[0],z=f.z+.5+f.n[2],y=f.y+f.n[1];if(aabbHit(x-.6,y+.1,z-.6,x+.6,y+1.2,z+.6)){toast("Not enough room for a car here.",1400);return;}
  addBoat(x,y,z,P.yaw,2);takeHeld(1);pop(300,.2,.3);swing=1;toast("🚗 Right-click the car to get in.",1600);saveSoon();}
function carStep(b,dt){const p=b.g.position,ridden=P.ride&&P.ride.b===b,wet=get(Math.floor(p.x),Math.floor(p.y+.3),Math.floor(p.z))===ID.WATER;
  let acc=0,steer=0;if(ridden){acc=(keys.KeyW?1:0)-(keys.KeyS?1:0);steer=(keys.KeyA?1:0)-(keys.KeyD?1:0);if(keys.KeyH&&!(b.honkT>0)){b.honkT=.6;tone(420,420,.35,"square",.07);tone(520,520,.35,"square",.05);}}
  b.honkT=(b.honkT||0)-dt;const top=wet?3:18;
  if(acc>0)b.v+=(top-b.v)*Math.min(1,dt*.9);else if(acc<0)b.v=b.v>.5?b.v-dt*22:Math.max(-6,b.v-dt*8);else b.v*=Math.max(0,1-dt*1.2);if(Math.abs(b.v)<.05)b.v=0;
  if(steer&&Math.abs(b.v)>.3)b.yaw+=steer*dt*Math.min(2.2,.6+Math.abs(b.v)*.18)*Math.sign(b.v);
  b.vy-=24*dt;let ny=p.y+b.vy*dt;if(aabbHit(p.x-.55,ny,p.z-.55,p.x+.55,ny+.3,p.z+.55)){b.vy=0;ny=Math.floor(ny)+1;if(ny>p.y)ny=p.y;}p.y=ny;
  const n=Math.max(1,Math.ceil(Math.abs(b.v*dt)/.3)),sdt=dt/n;for(let i=0;i<n;i++){const nx=p.x-Math.sin(b.yaw)*b.v*sdt,nz=p.z-Math.cos(b.yaw)*b.v*sdt;
    if(!aabbHit(nx-.6,p.y+.1,nz-.6,nx+.6,p.y+1.2,nz+.6)){p.x=nx;p.z=nz;}
    else if(!aabbHit(nx-.6,p.y+1.1,nz-.6,nx+.6,p.y+2.2,nz+.6)&&b.vy<=0){p.y=Math.floor(p.y)+1;p.x=nx;p.z=nz;}   // drive up a one-block step
    else{if(Math.abs(b.v)>10){pop(160,.25,.5);burstColor(p.x,p.y+.5,p.z,0xd02a2a,6);if(ridden)toast("💥 Crash! Slow down",1200);}b.v=0;break;}}
  b.g.rotation.y=b.yaw;b.row=(b.row||0)+b.v*dt*4;b.g.userData.wheels.forEach(w=>w.rotation.x=-b.row);
  if(ridden&&Math.abs(b.v)>1){b.eng=(b.eng||0)-dt;if(b.eng<=0){b.eng=.12;tone(60+Math.abs(b.v)*6,60+Math.abs(b.v)*6,.1,"sawtooth",.015);}}
  if(p.y<-10)removeBoat(b);}
// elevators
let elevCd=0;
function techTick(dt){if(!dt)return;flowTick(dt);fenceTick(dt);laserTick(dt);copTick(dt);elevCd-=dt;if(ME.dead||P.ride||elevCd>0)return;const up=keys.Space,down=keys.KeyC;if(!up&&!down)return;
  const x=Math.floor(P.x),z=Math.floor(P.z);let y=-1;for(const dy of [.05,.6,1.1]){const yy=Math.floor(P.y-dy);if(get(x,yy,z)===ID.ELEVATOR){y=yy;break;}if(solid(get(x,yy,z)))break;}if(y<0)return;
  for(let k=1;k<=40;k++){const yy=up?y+k:y-k;if(yy<1||yy>=CH-2)break;if(get(x,yy,z)===ID.ELEVATOR&&!solid(get(x,yy+1,z))&&!solid(get(x,yy+2,z))){burstColor(P.x,P.y+1,P.z,0xffd040,8);P.y=yy+1;P.vy=0;ME.peak=null;elevCd=.6;
      tone(up?500:700,up?800:400,.25,"sine",.06);toast(up?`🛗 Up ${k} floor${k>1?"s":""}`:`🛗 Down ${k} floor${k>1?"s":""}`,900);return;}}
  elevCd=.6;toast(up?"🛗 No elevator above — put another Elevator block straight above this one.":"🛗 No elevator below.",1600);}
// TV
const TVSHOWS=["📺 Channel 1: The Cooking Show — today, pancakes with maple syrup!","📺 Channel 2: Weather — "+"sunny with a chance of chickens.","📺 Channel 3: Nature — the secret life of axolotls.","📺 Channel 4: Cartoons — Captain Pig saves the village again.","📺 Channel 5: Sports — the Shambler team lost 0–12.","📺 Channel 6: News — a Rex was seen near the river. Stay safe!","📺 Channel 7: Music videos 🎶","📺 Channel 8: Building show — how to build a treehouse."];
function techUse(t,k){if(heldId()===ID.BUILDINGGENERATOR){buildBig(t,false);return true;}if(t.b===ID.BANKCOUNTER)return bankOpen();if(t.b===ID.TV){const M=META[k]||(META[k]={ch:0});M.ch=((M.ch||0)+1)%TVSHOWS.length;let s2=TVSHOWS[M.ch];if(M.ch===1)s2="📺 Channel 2: Weather — "+(RAIN.on?(RAIN.storm?"a big storm right now ⛈️":"rain right now 🌧"):isNight()?"a clear night 🌙":"sunny ☀️")+".";
    toast(s2,2600);tone(800,1200,.12,"square",.03);burstColor(t.x+.5,t.y+.5,t.z+.5,[0xff4040,0x40ff40,0x4080ff,0xffff40][M.ch%4],6);swing=1;saveSoon();return true;}return false;}
// phone
function techHeld(){if(heldId()===ID.STORAGERING)return ringOpen();if(heldId()===ID.LASERGUN)return laserFire();if(heldId()!==ID.PHONE)return false;phoneOpen();swing=1;return true;}
function phoneOpen(){const el=$("#phone");if(!el)return;phoneApp("home");el.classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();}
function phoneClose(){$("#phone").classList.add("hidden");if(playing&&!TOUCH)lock();}
function phoneApp(a){const scr=$("#phoneScr");if(!scr)return;const hh=Math.floor((clock*24+6)%24),mm=Math.floor((clock*24*60)%60);const time=`${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`;
  if(a==="home"){scr.innerHTML=`<div class="phT">${time}</div><div class="phG">${[["map","🗺️","Map"],["flash","🔦","Torch"],["home","🏠","Go home"],["weather","⛅","Weather"],["sound","🔊","Sound"],["calc","🔢","Calculator"]].map(([k,i,n])=>`<button data-a="${k}"><span>${i}</span>${n}</button>`).join("")}</div>`;}
  if(a==="map"){const s2=ME.spawn,d=s2?Math.round(Math.hypot(s2.x-P.x,s2.z-P.z)):null,ang=s2?Math.atan2(s2.x-P.x,s2.z-P.z):0,rel=s2?((ang-Math.atan2(-Math.sin(P.yaw),-Math.cos(P.yaw)))*180/Math.PI+540)%360-180:0;
    scr.innerHTML=`<div class="phT">🗺️ Map</div><p>You are at <b>${Math.floor(P.x)}, ${Math.floor(P.y)}, ${Math.floor(P.z)}</b></p><p>Land: <b>${DIM?"another world":biome(Math.floor(P.x),Math.floor(P.z))}</b></p>${s2?`<p>Your bed is <b>${d}</b> blocks away, ${Math.abs(rel)<25?"straight ahead ⬆️":rel>0?"to your right ➡️":"to your left ⬅️"}</p>`:"<p>No bed yet.</p>"}<button data-a="back">◀ Home</button>`;}
  if(a==="flash"){ME.flash=!ME.flash;toast(ME.flash?"🔦 Torch on — you can see in the dark":"🔦 Torch off",1400);return phoneApp("home");}
  if(a==="go"){phoneClose();bedTp();return;}
  if(a==="weather"){scr.innerHTML=`<div class="phT">⛅ Weather</div><p style="font-size:40px;margin:6px 0">${RAIN.on?(RAIN.storm?"⛈️":"🌧️"):isNight()?"🌙":"☀️"}</p><p>${RAIN.on?(RAIN.storm?"Thunderstorm":"Raining"):isNight()?"Clear night":"Sunny"} · ${time}</p><p>${isNight()?"Monsters are out — stay near light!":"Daytime — good for exploring."}</p><button data-a="back">◀ Home</button>`;}
  if(a==="sound"){soundToggle();return phoneApp("home");}
  if(a==="calc"){scr.innerHTML=`<div class="phT">🔢 Calculator</div><input id="phIn" placeholder="e.g. 64*3" style="width:100%;font-size:20px;padding:6px;border-radius:8px;border:0"><p id="phOut" style="font-size:24px;font-weight:700;min-height:30px"></p><button data-a="back">◀ Home</button>`;
    const i=$("#phIn");i.oninput=()=>{const v=i.value.replace(/[^0-9+\-*/(). ]/g,"");let r="";try{if(v.trim())r=Function(`"use strict";return (${v})`)();}catch(e){r="…";}$("#phOut").textContent=Number.isFinite(r)?"= "+(+r.toFixed(6)):r?"…":"";};setTimeout(()=>i.focus(),0);}
  scr.querySelectorAll("button[data-a]").forEach(b=>b.onclick=()=>{const k2=b.dataset.a;if(k2==="back")phoneApp("home");else if(k2==="home")phoneApp("go");else phoneApp(k2);});}
$("#phoneX").onclick=phoneClose;
// 2026-12-12 (Barbara: "add a building generator that can generate a 2 story building with all the stuff needed. Chests, furnaces, armor stands,
// crafting tables and an electrical fence"): right-click the ground with a Building generator (or type /building). Ground floor = workshop
// (2 crafting tables, 3 furnaces, smoker, anvil, 4 chests — one full of supplies), stairs up to the bedroom (bed, 2 armour stands, enchanting
// table + bookshelves, 2 chests), LED lights, windows, a flat roof, and a 2-high electric fence all round with a door. The fence zaps monsters.
function buildBig(t,free){if(t.n[1]!==1){toast("Point at the top of the ground to build there.",1600);return;}if(DIM){toast("Buildings only go up in the overworld.",1500);return;}
  const f=dirOfYaw(),[fx,fz]=FENCEDIR[f],[rx,rz]=FENCEDIR[(f+1)%4],y0=t.y+1,W=(u,w)=>[t.x+rx*u+fx*(w+3),t.z+rz*u+fz*(w+3)];   // +3: the bigger yard starts just in front of where you point
  if(y0+11>=CH-1||y0<3){toast("There's no room to build here.",1500);return;}
  const FR=10,F0=-2,F1=18,FH=3;   // 2026-12-12 (Barbara: "make the electric fence wider and bigger"): a 21×21 yard, fence 3 high
  for(let u=-FR;u<=FR;u++)for(let w=F0;w<=F1;w++)for(let y=y0-1;y<=y0+10;y++){const [x,z]=W(u,w),k=pk(x,y,z),b=get(x,y,z);
    if(CHESTS[k]||(b&&(BL[b].hard===Infinity||BL[b].portal))||META[k]&&!META[k].rb){toast("Something precious is in the way — try a clearer spot.",1800);return;}}
  const S=(u,w,y,id)=>{const [x,z]=W(u,w);set(x,y,z,id);};
  // clear the land and lay a flat stone yard
  for(let u=-FR;u<=FR;u++)for(let w=F0;w<=F1;w++){const [x,z]=W(u,w);for(let y=y0-2;y>y0-8&&y>0;y--){const b=get(x,y,z);if(b&&!BL[b].water&&!BL[b].plant&&!BL[b].leaf)break;set(x,y,z,ID.COBBLESTONE);}
    for(let y=y0;y<=y0+10;y++)S(u,w,y,0);S(u,w,y0-1,(Math.abs(u)<=5&&w>=3&&w<=13)?ID.STONEBRICKS:ID.GRASS);}
  // walls: stone bricks downstairs, planks upstairs, logs in the corners, a floor between and a flat roof
  for(let u=-5;u<=5;u++)for(let w=3;w<=13;w++){const edge=Math.abs(u)===5||w===3||w===13,corner=Math.abs(u)===5&&(w===3||w===13);
    for(let y=y0;y<=y0+8;y++){if(y===y0+4){S(u,w,y,edge?ID.LOG:ID.PLANKS);continue;}if(edge)S(u,w,y,corner?ID.LOG:y<y0+4?ID.STONEBRICKS:ID.PLANKS);}
    S(u,w,y0+9,ID.STONEBRICKS);if(edge)S(u,w,y0+10,ID.STONEBRICKS);}
  for(const w of [6,10])for(const s2 of [-5,5])for(const y of [y0+1,y0+2,y0+6,y0+7])S(s2,w,y,ID.GLASS);for(const u of [-3,3])for(const y of [y0+1,y0+2,y0+6,y0+7]){S(u,3,y,ID.GLASS);S(u,13,y,ID.GLASS);}
  const e=(f+2)%4;S(0,3,y0,DOORV[0][e][0]);S(0,3,y0+1,DOORV[1][e][0]);
  // stairs up the right-hand wall, with a hole in the floor above them
  const st=STAIRV["Stone brick stairs"][f];for(let i=0;i<5;i++){S(4,8+i,y0+i,st);for(let y=y0;y<y0+i;y++)S(4,8+i,y,ID.STONEBRICKS);if(i<4)S(4,8+i,y0+4,0);}S(3,8,y0+4,ID.PLANKS);
  // lights
  for(const [u,w] of [[-2,6],[2,6],[-2,10],[0,8]])S(u,w,y0+4,ID.LEDLIGHT);for(const [u,w] of [[-2,6],[2,6],[-2,10],[2,10]])S(u,w,y0+9,ID.LEDLIGHT);
  // ground floor: workshop
  for(const [u,w,id] of [[-4,4,ID.CRAFTINGTABLE],[-4,5,ID.CRAFTINGTABLE],[-4,7,ID.FURNACE],[-4,8,ID.FURNACE],[-4,9,ID.FURNACE],[-4,10,ID.SMOKER],[-4,12,ID.ANVIL],[-2,12,ID.CHEST],[-1,12,ID.CHEST],[1,12,ID.CHEST],[2,12,ID.CHEST]])S(u,w,y0,id);
  {const [x,z]=W(-2,12),c=new Array(27).fill(null);[[ID.TORCH,32],[ID.BREAD,16],[ID.IRONINGOT,12],[ID.COAL,24],[ID.PLANKS,64],[ID.COBBLESTONE,64],[ID.IRONPICKAXE,1],[ID.IRONSWORD,1],[ID.IRONAXE,1],[ID.BED,1]].forEach(([id,n],i)=>{if(id!=null&&BL[id])c[i]={id,n};});CHESTS[pk(x,y0,z)]=c;}
  // upstairs: bedroom + armoury
  const y1=y0+5;for(const [u,w,id] of [[-3,12,ID.BED],[-4,4,ID.ARMOURSTAND],[-2,4,ID.ARMOURSTAND],[-4,8,ID.ENCHANTINGTABLE],[-4,6,ID.BOOKSHELF],[-4,7,ID.BOOKSHELF],[-4,9,ID.BOOKSHELF],[-4,10,ID.BOOKSHELF],[1,12,ID.CHEST],[2,12,ID.CHEST],[0,4,ID.CRAFTINGTABLE]])S(u,w,y1,id);
  for(const [u,w] of [[-4,4],[-2,4]]){const [x,z]=W(u,w);META[pk(x,y1,z)]={arm:[null,null,null,null]};}
  // the electric fence, two high, with a door at the front
  for(let u=-FR;u<=FR;u++)for(let w=F0;w<=F1;w++){if(!(Math.abs(u)===FR||w===F0||w===F1))continue;for(let h=0;h<FH;h++)if(!(u===0&&w===F0&&h<2))S(u,w,y0+h,ID.ELECTRICFENCE);}
  S(0,F0,y0,DOORV[0][e][0]);S(0,F0,y0+1,DOORV[1][e][0]);for(let w=F0+1;w<3;w++)S(0,w,y0-1,ID.STONEBRICKS);
  for(let u=-FR;u<=FR;u++)for(let w=F0;w<=F1;w++){const [x,z]=W(u,w);dirtyB(x,z);}
  if(!free)takeHeld(1);swing=1;const [cx,cz]=W(0,8);burstColor(cx+.5,y0+5,cz+.5,0xffe0a0,40);pop(400,.6,.35);tone(400,1000,.4,"triangle",.06);
  toast("🏢 Your building is ready! Workshop downstairs (crafting tables, furnaces, chests — one full of supplies), bedroom and armour stands upstairs, and an electric fence that zaps monsters.",4200);saveSoon();}
// storage ring: right-click while holding it → your own 100-slot storage (in this world; a friend in your world gets their own)
function ringOpen(){const k=NET.on&&NET.guest?"ring:"+netName():"ring";if(!Array.isArray(CHESTS[k]))CHESTS[k]=new Array(100).fill(null);while(CHESTS[k].length<100)CHESTS[k].push(null);
  openWin("chest",k);WIN.lbl="💍 Storage ring — 100 extra slots, wherever you are (scroll for more)";renderWin();pop(300,.4,.25);tone(500,1000,.3,"sine",.05);swing=1;return true;}
// electric fence: a monster or player that touches it gets zapped and thrown back
let fenceT=0,zapSnd=0,fenceTold=0,fixT=1;
function fenceTick(dt){fenceT-=dt;zapSnd-=dt;fixT-=dt;if(fixT<=0){fixT=3;try{fixOldFences();}catch(e){}}if(fenceT>0)return;fenceT=.25;mobShockTick();
  // 2026-12-12 (Barbara: "make the electric house hurt players too"): touching the fence zaps you as well (not in Creative or god mode)
  // live fences crackle so you can see they're on
  {const bx=Math.floor(P.x),by=Math.floor(P.y),bz=Math.floor(P.z);for(let k=0;k<40;k++){const x=bx+Math.floor(Math.random()*17)-8,y=by+Math.floor(Math.random()*5)-2,z=bz+Math.floor(Math.random()*17)-8;if(get(x,y,z)===ID.ELECTRICFENCE){burstColor(x+.5,y+.2+Math.random()*.7,z+.5,Math.random()<.5?0xfff060:0x9fe0ff,1);break;}}}
  if(!ME.dead&&!P.ride&&!survival()&&fenceTold<=0){for(const [ox,oz] of [[.65,0],[-.65,0],[0,.65],[0,-.65]])if(get(Math.floor(P.x+ox),Math.floor(P.y+.1),Math.floor(P.z+oz))===ID.ELECTRICFENCE){fenceTold=20;toast("⚡ The electric fence can't hurt you in Creative — it zaps monsters, and players in Survival.",2600);break;}}fenceTold-=.25;
  if(!ME.dead&&!P.ride&&survival()){let hit=null;for(let dy=0;dy<2&&!hit;dy++)for(const [ox,oz] of [[.65,0],[-.65,0],[0,.65],[0,-.65],[0,0]]){const x=Math.floor(P.x+ox),y=Math.floor(P.y+.1+dy),z=Math.floor(P.z+oz);if(get(x,y,z)===ID.ELECTRICFENCE){hit=[x+.5,y,z+.5];break;}}
    if(hit){const dx=P.x-hit[0],dz=P.z-hit[2];burstColor(P.x,P.y+1,P.z,0xfff060,10);const h0=ME.hp;hurtMe(3,dx||.01,dz,"The electric fence zapped you.");if(ME.hp<h0&&!ME.dead)shockMe();if(zapSnd<=0){zapSnd=.3;tone(1400,200,.2,"sawtooth",.06);tone(2200,900,.12,"square",.03);}}}
  for(const m of MOBS){if(!isMonster(m))continue;const q=m.g.position;if(Math.abs(q.x-P.x)>80||Math.abs(q.z-P.z)>80)continue;const hw=(m.K.hw||.4)+.35;let hit=null;
    for(let dy=0;dy<2&&!hit;dy++)for(const [ox,oz] of [[hw,0],[-hw,0],[0,hw],[0,-hw],[0,0]]){const x=Math.floor(q.x+ox),y=Math.floor(q.y+dy),z=Math.floor(q.z+oz);if(get(x,y,z)===ID.ELECTRICFENCE){hit=[x+.5,y,z+.5];break;}}
    if(!hit)continue;const dx=q.x-hit[0],dz=q.z-hit[2],l=Math.hypot(dx,dz)||1;burstColor(q.x,q.y+m.K.h*.6,q.z,0xfff060,8);burstColor(hit[0],hit[1]+.5,hit[2],0x80d0ff,4);
    hitMob(m,4,dx,dz);if(MOBS.includes(m)){m.vx=(m.vx||0)+dx/l*7;m.vz=(m.vz||0)+dz/l*7;m.shockT=3;m.shockN=0;}if(zapSnd<=0){zapSnd=.3;tone(1400,200,.2,"sawtooth",.05);}}}
// 2026-12-12 (Barbara: "add creepers"): Blockwild's own creeper-style monster is the Fizzler (since v5). Now: ⚡ charged Fizzlers — lightning
// that lands near a Fizzler (or a storm night, 30%) charges it: it crackles blue and its blast is much bigger. 💥 Fizzler swarm mod: most night monsters are Fizzlers.
MODLIST.push(["fizzswarm","💥 Fizzler swarm","most monsters at night are Fizzlers — keep a cat nearby!"]);
const FIZZBLUE=new THREE.Color(.45,.85,1);
function fizzCharge(m,quiet){if(!m||m.kind!=="fizzler")return;m.charged=true;m.hp=Math.max(m.hp,24);burstColor(m.g.position.x,m.g.position.y+1,m.g.position.z,0x80d8ff,14);if(!quiet&&Math.hypot(m.g.position.x-P.x,m.g.position.z-P.z)<40)toast("⚡ Lightning charged a Fizzler — its blast is much bigger now!",2200);}
function giveLevels(n){ME.lvl=Math.max(0,Math.min(10000,(ME.lvl||0)+n));if(ME.lvl===0)ME.xp=0;xpBar();burstColor(P.x,P.y+1.2,P.z,0x9aff40,16);tone(700,1400,.35,"triangle",.06);saveSoon();}
// Embersteel armour: each piece you wear cuts knockback by about a fifth and fire / lava hurt by a fifth (a full set: no knockback upwards, lava barely hurts)
function emberPieces(){return ARM.reduce((a,s)=>a+(s&&BL[s.id]&&/^Embersteel /.test(BL[s.id].n)?1:0),0);}
// 2026-12-12 (Barbara: "things should work like arrows even though in storage ring"): while you carry a Storage ring, arrows, pebbles,
// snowballs and anything else the game takes from your bag are also taken from the ring (your bag is used first)
function ringArr(){if(!SL.some(s=>s&&s.id===ID.STORAGERING))return null;const k=NET.on&&NET.guest?"ring:"+netName():"ring";return Array.isArray(CHESTS[k])?CHESTS[k]:null;}
function ammoCount(id){if(MODE==="creative")return Infinity;let n=count(id);const R=ringArr();if(R)for(const s of R)if(s&&s.id===id)n+=s.n;return n;}
function ammoTake(id){for(const i of ALLI){const st=SL[i];if(st&&st.id===id){st.n--;if(!st.n)SL[i]=null;return true;}}const R=ringArr();if(R)for(let i=0;i<R.length;i++){const st=R[i];if(st&&st.id===id){st.n--;if(!st.n)R[i]=null;saveSoon();return true;}}return false;}
// 2026-12-12 (Barbara: "make the drop things visible for every player on server"): things can lie on the ground now — press Q to drop
// what you hold (Shift/Ctrl+Q drops the whole stack), and a full bag drops the rest at your feet. In a shared world everyone sees them;
// the game server keeps the list and gives each one to whoever asks first, so nothing doubles. They vanish after 10 minutes.
const GDROPS=[],dropMat={};
function dropMatOf(id){if(dropMat[id])return dropMat[id];const img=new Image(),tx=new THREE.Texture(img);img.onload=()=>{tx.needsUpdate=true;};img.src=iconOf(id);tx.magFilter=THREE.NearestFilter;tx.minFilter=THREE.NearestFilter;if("colorSpace" in tx)tx.colorSpace=THREE.SRGBColorSpace;
  return dropMat[id]=new THREE.SpriteMaterial({map:tx,transparent:true,alphaTest:.1});}
function dropUid(){return (NET.me||0)+"-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function dropAdd(uid,st,x,y,z,vx,vy,vz,mine,dim){if(GDROPS.some(d=>d.uid===uid))return;const g=new THREE.Sprite(dropMatOf(st.id));g.scale.set(.42,.42,.42);g.position.set(x,y,z);scene.add(g);
  const d={uid,st,g,vx:vx||0,vy:vy||0,vz:vz||0,age:0,mine,dim:dim??DIM,ph:Math.random()*6};g.visible=d.dim===DIM;GDROPS.push(d);return d;}
function dropRemove(d){scene.remove(d.g);const i=GDROPS.indexOf(d);if(i>=0)GDROPS.splice(i,1);}
function spawnDrop(st,x,y,z,vx,vz){if(!st||!BL[st.id]||!(st.n>0))return;const uid=dropUid(),d=dropAdd(uid,Object.assign({},st),x,y,z,vx,2.5,vz,true,DIM);
  if(NET.on){NET.dropOut=NET.dropOut||[];NET.dropOut.push({id:uid,x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),dim:DIM,st:d.st});}return d;}
function dropHeld(all){const st=SL[SEL];if(!st||ME.dead){return;}const n=all?st.n:1,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);
  spawnDrop(Object.assign({},st,{n}),P.x+fx*.6,P.y+EYE-.3,P.z+fz*.6,fx*6,fz*6);if(MODE!=="creative"){st.n-=n;if(st.n<=0)SL[SEL]=null;}swing=1;pop(900,.08,.15);hud();saveSoon();}
function dropGot(o){if(!o||!o.st||!BL[o.st.id])return;dropAdd(o.id,o.st,o.x,o.y,o.z,0,0,0,false,o.dim||0);}
function pickGot(v){const d=GDROPS.find(q=>q.uid===v.did);if(v.got===NET.me){const st=(d&&d.st)||v.st;if(st&&BL[st.id]){const left=addTo(SL,ALLI,Object.assign({},st));if(left)spawnDrop(Object.assign({},st,{n:left}),P.x,P.y+1,P.z,0,0);pop(1800,.06,.2);hud();saveSoon();}}if(d)dropRemove(d);}
function dropTick(dt){for(let i=GDROPS.length-1;i>=0;i--){const d=GDROPS[i],p=d.g.position;d.age+=dt;d.g.visible=d.dim===DIM&&!d.pend;if(d.age>600){dropRemove(d);continue;}
    if(d.pend){d.pend-=dt;if(d.pend<=0)d.pend=0;continue;}   // waiting for the server to say who got it
    d.vy-=18*dt;const ny=p.y+d.vy*dt;if(solid(get(Math.floor(p.x),Math.floor(ny-.2),Math.floor(p.z)))){d.vy=0;d.vx*=.9;d.vz*=.9;p.y=Math.floor(ny-.2)+1.2;}else p.y=ny;
    const nx=p.x+d.vx*dt,nz=p.z+d.vz*dt;if(!solid(get(Math.floor(nx),Math.floor(p.y),Math.floor(nz)))){p.x=nx;p.z=nz;}else{d.vx=d.vz=0;}d.vx*=1-Math.min(1,dt*1.5);d.vz*=1-Math.min(1,dt*1.5);
    d.g.position.y=p.y;d.g.material.rotation=0;d.ph+=dt*2;const bob=d.vy===0?Math.sin(d.ph)*.06:0;d.g.position.y+=bob;
    if(d.dim!==DIM||ME.dead||d.age<(d.mine?2:.5))continue;const dx=P.x-p.x,dz=P.z-p.z,dy=P.y+.8-p.y;if(dx*dx+dz*dz<1.1&&Math.abs(dy)<1.6){
      const room=ALLI.some(j=>!SL[j]||SL[j].id===d.st.id&&SL[j].n<maxOf(d.st.id));if(!room)continue;
      if(NET.on){d.pend=3;NET.pickOut=NET.pickOut||[];NET.pickOut.push(d.uid);}else{const left=addTo(SL,ALLI,Object.assign({},d.st));pop(1800,.06,.2);if(left)d.st.n=left;else dropRemove(d);hud();saveSoon();}}}}
// 2026-12-12 (Barbara: "looks like the house I built isn't picking up the changes, please fix that"): houses built before the bigger fence had a
// 15×15 ring, 2 high. When you're near one, it's swapped for the new 21×21 ring, 3 high, with the door moved out and a stone path to the house.
// Also repairs houses built between 17:45 and 18:00 on 2026-12-12: adding the Embersteel block in the middle of the block list moved the ids by one,
// so their fence was read as "Building generator" blocks and their ceiling LED lights as TVs. Those are turned back into fence and LED lights.
// (Rule kept since: new blocks always go at the very END of the block list.)
const isEF=b=>b===ID.ELECTRICFENCE||b===ID.BUILDINGGENERATOR;
function fixOldFences(){if(DIM)return;const bx=Math.floor(P.x),by=Math.floor(P.y),bz=Math.floor(P.z);let st=null;
  for(let r=0;r<=14&&!st;r++)for(let dx=-r;dx<=r&&!st;dx++)for(const dz of (Math.abs(dx)===r?[...Array(2*r+1).keys()].map(k=>k-r):[-r,r]))for(let dy=-3;dy<=3;dy++)if(isEF(get(bx+dx,by+dy,bz+dz))){st=[bx+dx,by+dy,bz+dz];break;}
  if(!st)return;let [x0,y0,z0]=st;while(isEF(get(x0,y0-1,z0)))y0--;
  const seen=new Set([x0+","+z0]),q=[[x0,z0]];let mnx=x0,mxx=x0,mnz=z0,mxz=z0;while(q.length&&seen.size<400){const [x,z]=q.pop();mnx=Math.min(mnx,x);mxx=Math.max(mxx,x);mnz=Math.min(mnz,z);mxz=Math.max(mxz,z);
    for(const [ax,az] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+ax)+","+(z+az);if(!seen.has(k)&&isEF(get(x+ax,y0,z+az))){seen.add(k);q.push([x+ax,z+az]);}}}
  const big=mxx-mnx===20&&mxz-mnz===20,small=mxx-mnx===14&&mxz-mnz===14;if(!(big||small)||seen.size<50)return;
  // repair a ring that was read as Building generator blocks, and its house's LED lights that were read as TVs
  let fixed=0;for(const k of seen){const [x,z]=k.split(",").map(Number);for(let h=0;h<3;h++)if(get(x,y0+h,z)===ID.BUILDINGGENERATOR){set(x,y0+h,z,ID.ELECTRICFENCE);fixed++;}}
  if(fixed){for(let x=mnx;x<=mxx;x++)for(let z=mnz;z<=mxz;z++)for(const yy of [y0+4,y0+9])if(get(x,yy,z)===ID.TV)set(x,yy,z,ID.LEDLIGHT);
    for(let x=mnx;x<=mxx;x+=8)for(let z=mnz;z<=mxz;z+=8)dirtyB(x,z);dirtyB(mxx,mxz);dirtyB(mnx,mxz);dirtyB(mxx,mnz);saveSoon();if(big)toast("⚡ Your house's electric fence and lights were repaired.",3000);}
  if(!small||get(x0,y0+2,z0)===ID.ELECTRICFENCE)return;   // already the new ring
  const cx=(mnx+mxx)/2,cz=(mnz+mxz)/2,isDoor=b=>b&&BL[b].shape==="door";let door=null;
  for(const [x,z] of [[cx,mnz],[cx,mxz],[mnx,cz],[mxx,cz]])if(isDoor(get(x,y0,z))){door=[x,z,get(x,y0,z),get(x,y0+1,z)];break;}if(!door)return;
  const precious=(x,y,z)=>{const b=get(x,y,z);return CHESTS[pk(x,y,z)]||b&&(BL[b].hard===Infinity||BL[b].portal);};
  for(const k of seen){const [x,z]=k.split(",").map(Number);for(let h=0;h<2;h++)if(get(x,y0+h,z)===ID.ELECTRICFENCE)set(x,y0+h,z,0);}
  set(door[0],y0,door[1],0);set(door[0],y0+1,door[1],0);
  const nx0=mnx-3,nx1=mxx+3,nz0=mnz-3,nz1=mxz+3,ox=Math.sign(door[0]-cx),oz=Math.sign(door[1]-cz),ndx=door[0]+ox*3,ndz=door[1]+oz*3;
  for(let x=nx0;x<=nx1;x++)for(let z=nz0;z<=nz1;z++){if(!(x===nx0||x===nx1||z===nz0||z===nz1))continue;
    const b=get(x,y0-1,z);if(!b||BL[b].water||BL[b].plant)set(x,y0-1,z,ID.GRASS);for(let h=0;h<3;h++){if(precious(x,y0+h,z))continue;if(x===ndx&&z===ndz&&h<2)continue;set(x,y0+h,z,ID.ELECTRICFENCE);}}
  set(ndx,y0,ndz,door[2]);set(ndx,y0+1,ndz,door[3]);
  for(let k=0;k<=3;k++){const x=door[0]+ox*k,z=door[1]+oz*k;if(k<3){set(x,y0-1,z,ID.STONEBRICKS);}if(k>0&&k<3){if(!precious(x,y0,z))set(x,y0,z,0);if(!precious(x,y0+1,z))set(x,y0+1,z,0);}}
  for(let x=nx0;x<=nx1;x+=8)for(let z=nz0;z<=nz1;z+=8)dirtyB(x,z);dirtyB(nx1,nz1);dirtyB(nx0,nz1);dirtyB(nx1,nz0);
  burstColor(ndx+.5,y0+2,ndz+.5,0xfff060,30);tone(400,1200,.4,"sawtooth",.04);toast("⚡ Your house's electric fence was upgraded — bigger yard, 3 blocks high, door moved out with a path.",3600);saveSoon();}
// 2026-12-12 (Barbara: "every player should see which vehicle you are on, and you can ride double in one boat"): your game tells the others what you
// ride (s[11] kind, s[12] which way it faces, s[13] how high you sit on it) and they draw that boat / car / minecart / balloon / horse under you,
// with you sitting. Right-click a friend who is in a vehicle to hop in behind them as a passenger (Shift gets you out).
const VKINDS=Object.keys(KINDS);
function rideState(){const r=P.ride;if(!r)return [0,0,0];if(r.pass){const o=NET.P[r.pass];return [6,+((o&&o.s&&o.s[12])||0).toFixed(2),0];}
  const v=r.b||r.c||r.m;if(!v||!v.g)return [0,0,0];const k=r.b?(r.b.car?2:r.b.balloon?4:1):r.c?3:10+VKINDS.indexOf(r.m.kind);return [k,+v.g.rotation.y.toFixed(2),+(P.y-v.g.position.y).toFixed(2)];}
function netVeh(o,s,dt){const k=s[11]||0;if(o.vk!==k){if(o.veh){scene.remove(o.veh);o.veh=null;}o.vk=k;let g=null;
    try{if(k===1)g=boatMesh();else if(k===2)g=carMesh();else if(k===3)g=cartMesh();else if(k===4)g=balloonMesh();else if(k>=10&&VKINDS[k-10])g=mobMesh(VKINDS[k-10]);}catch(e){g=null;}
    if(g){scene.add(g);o.veh=g;}}
  if(!o.veh)return;const p=o.g.position;o.veh.visible=o.g.visible;o.veh.position.set(p.x,p.y-(s[13]||0),p.z);let dy=(s[12]||0)-o.veh.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));o.veh.rotation.y+=dy*Math.min(1,dt*10);
  const U=o.veh.userData;if(U&&U.wheels)U.wheels.forEach(w=>w.rotation.x-=dt*6);}
function seatTargets(){if(!NET.on)return [];const L=[];for(const id in NET.P){const o=NET.P[id];if(o.g.visible&&o.s&&o.s[11]>0&&o.s[11]!==6)L.push({g:o.g,K:{hw:.75,h:1.6},netp:+id});}return L;}
function seatOn(id){const o=NET.P[id];if(!o||!o.s)return true;if(!(o.s[11]>0)||o.s[11]===6){toast(`${o.name} isn't in a boat, car or cart.`,1400);return true;}
  if(Object.values(NET.P).some(q=>q!==o&&q.s&&q.s[11]===6&&Math.hypot(q.g.position.x-o.g.position.x,q.g.position.z-o.g.position.z)<1.6)){toast("There's already someone riding with them.",1400);return true;}
  if(P.ride)dismount();P.ride={pass:id};P.fly=false;mouseL=false;toast(`🪑 You're riding with ${o.name} — Shift to get out`,2200);pop(500,.15,.3);return true;}
function seatStep(dt){const o=NET.P[P.ride.pass];if(!o||!o.s||!(o.s[11]>0)||o.s[11]===6||!o.g.visible){P.ride=null;toast("Your friend got out, so you did too.",1600);return;}
  const vy=o.s[12]||0,back=o.s[11]>=10?.55:o.s[11]===2?.75:.7,p=o.g.position;P.x=p.x+Math.sin(vy)*back;P.z=p.z+Math.cos(vy)*back;P.y=p.y+(o.s[11]>=10?.05:0);
  P.vx=P.vy=P.vz=0;P.ground=true;P.inWater=false;ME.peak=null;}
// 2026-12-12 (Barbara: "now add vehicles that are not getting ridden also visible by multiplayer"): boats, cars, balloons and minecarts are shared —
// each has an id (saved with the world); placing, driving, parking and breaking one is sent to the game server, which keeps the room's list
// (newcomers get it). While a friend rides one, your copy hides (you see it under them instead) and nobody else can take it.
let VSENT={};
function vehKind(v){return CARTS.includes(v)?3:v.car?2:v.balloon?4:1;}
function vehState(v){const k=vehKind(v),ridden=!!(P.ride&&(P.ride.b===v||P.ride.c===v)),p=v.g.position;const d={uid:v.uid,k,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),yaw:+((v.yaw??v.g.rotation.y)||0).toFixed(2),rider:ridden?NET.me:0,nm:v.name||""};if(k===3)d.c=cartData(v);return d;}
function vehSync(){if(!NET.on||DIM)return;NET.vehOut=NET.vehOut||[];const now=new Set();
  for(const v of [...BOATS,...CARTS]){if(v.town)continue;if(!v.uid)v.uid=dropUid();now.add(v.uid);if(v.netRider)continue;const st=vehState(v),L=VSENT[v.uid];
    const moved=L&&(Math.abs(L.x-st.x)+Math.abs(L.y-st.y)+Math.abs(L.z-st.z)>.15||Math.abs(L.yaw-st.yaw)>.08);
    if(!L||L.rider!==st.rider||(L.nm||"")!==st.nm||st.rider&&moved){VSENT[v.uid]=st;NET.vehOut.push(st);}}
  for(const u in VSENT)if(!now.has(u)){NET.vehOut.push({uid:u,gone:1});delete VSENT[u];}}
function vehGot(d){if(!d||!d.uid||DIM)return;const v=[...BOATS,...CARTS].find(q=>q.uid===d.uid);
  if(d.gone){delete VSENT[d.uid];if(v){if(CARTS.includes(v))removeCart(v);else removeBoat(v);}return;}
  let o=v;if(!o){if(d.k===3){o=loadCart(d.c||{x:Math.floor(d.x),y:Math.floor(d.y),z:Math.floor(d.z)});}else o=addBoat(d.x,d.y,d.z,d.yaw||0,d.k===2?2:d.k===4?1:0);if(!o)return;o.uid=d.uid;}
  VSENT[d.uid]=d;if(d.nm!=null&&(d.nm||"")!==(o.name||""))vehName(o,d.nm);if(P.ride&&(P.ride.b===o||P.ride.c===o))return;
  o.netRider=d.rider&&d.rider!==NET.me?d.rider:0;o.g.visible=!o.netRider;
  if(d.k===3){if(d.c&&(d.c.x!==o.cx||d.c.y!==o.cy||d.c.z!==o.cz)){o.cx=d.c.x;o.cy=d.c.y;o.cz=d.c.z;o.y=d.c.y;o.s=0;o.v=0;try{const [fa,fb]=railConn(o.cx,o.cy,o.cz);o.from=fa;o.to=fb;placeCartMesh(o);}catch(e){}}}
  else{o.g.position.set(d.x,d.y,d.z);o.yaw=d.yaw||0;o.g.rotation.y=o.yaw;o.v=0;o.vy=0;}}
// ---- 2026-12-13: name tags on monsters and vehicles (boats, cars, carts, balloons); vehicle names are shared with friends ----
function tagSprite(text){const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");x.font="bold 34px sans-serif";const w=Math.min(250,x.measureText(text).width+24);
  x.fillStyle="rgba(0,0,0,.45)";x.fillRect((256-w)/2,6,w,52);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.fillText(text,128,33);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));s.scale.set(1.6,.4,1);s.renderOrder=5;return s;}
function vehName(v,name){name=String(name||"").trim().slice(0,20);const U=v.g.userData;if(U.nameS){v.g.remove(U.nameS);U.nameS=null;}v.name=name;if(!name)return;
  const s=tagSprite(name),k=vehKind(v);s.position.y=k===4?6.9:k===2?2.1:1.6;v.g.add(s);U.nameS=s;}
function vehNameUse(v){if(v.netRider){toast("Wait until your friend gets out.",1600);return true;}const what=CARTS.includes(v)?"minecart":v.car?"car":v.balloon?"balloon":"boat";
  const n=window.prompt(`Name this ${what}:`,v.name||"");if(n&&n.trim()){vehName(v,n);takeHeld(1);swing=1;pop(1200,.1,.3);toast(`Your ${what} is called ${v.name}!`,1600);saveSoon();}lock&&lock();return true;}
// ---- 2026-12-13 (Barbara: "lava mod which the floor is all lava"): the 🌋 Floor is Lava mod ----
// While it's on, the natural ground (grass, dirt, stone, sand, snow, gravel, clay, mud, paths, town streets) LOOKS like bubbling lava — only the
// pictures in the atlas are swapped, never the blocks, so switching it off puts every picture back and saves are untouched. Standing on that
// ground burns you (2 a half-second, like lava; fire resistance and embersteel armour help). Everything else is safe: trees, logs, leaves,
// planks, buildings, furniture, cars and boats, fences, benches, and 🛶 Lava rafts (3 planks + 2 sticks → 4). Switching it on starts a
// 5-second countdown, then a ⏱️ timer; your best time is kept on this device. After you respawn you get 4 safe seconds. Monsters on the
// lava burn too. Creative and god mode can't be hurt.
const LAVAGROUND=new Set(["GRASS","DIRT","STONE","SAND","SNOW","CLAY","GRAVEL","PATH","MUD","REDSAND","POLISHEDANDESITE","SNOWBLOCK","ASPHALT"].map(k=>ID[k]).filter(v=>v>0));
const LV={on:false,saved:null,frames:null,fi:0,ft:0,cd:0,said:0,t:0,run:false,grace:0,hurt:0,mob:0,bub:0,wasDead:false,hudT:0};
function lavaTileIdx(){const s=new Set();for(const id of LAVAGROUND)for(const t of BL[id].t)s.add(t);return [...s];}
function lavaMakeFrames(){if(LV.frames)return;const c=document.createElement("canvas");c.width=c.height=T;const g=c.getContext("2d");
  LV.frames=[0,1,2,3].map(ph=>{for(let y=0;y<T;y++)for(let x=0;x<T;x++){const v=Math.sin((x+ph*1.6)*.7)+Math.sin((y*.9-ph*1.2)*.8)+Math.sin((x+y+ph*2.2)*.45),bub=((x*7+y*13+ph*29)%31)===0||((x*11+y*5+ph*17)%37)===0;
      g.fillStyle=bub?hsl(50,100,78):hsl(16+v*5,100,40+v*7);g.fillRect(x,y,1,1);}return g.getImageData(0,0,T,T);});}
function lavaOn(){lavaMakeFrames();if(!LV.saved)LV.saved=lavaTileIdx().map(i=>[i,ax.getImageData((i%AC_)*T,Math.floor(i/AC_)*T,T,T)]);lavaPaint();}
function lavaPaint(){if(!LV.saved)return;const f=LV.frames[LV.fi];for(const [i] of LV.saved)ax.putImageData(f,(i%AC_)*T,Math.floor(i/AC_)*T);tex.needsUpdate=true;}
function lavaOff(){if(!LV.saved)return;for(const [i,im] of LV.saved)ax.putImageData(im,(i%AC_)*T,Math.floor(i/AC_)*T);LV.saved=null;tex.needsUpdate=true;}
function onLavaAt(x,y,z){const a=get(Math.floor(x),Math.floor(y-.05),Math.floor(z)),b=get(Math.floor(x),Math.floor(y+.05),Math.floor(z));if(LAVAGROUND.has(b)&&!solid(b))return true;return LAVAGROUND.has(a)&&!LAVAGROUND.has(b)&&!solid(b)&&(!b||!BL[b].shape);}
function lavaFmt(t){return Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");}
function lavaBest(){const v=+lsGet("blockwild.lavabest",0);return Number.isFinite(v)?v:0;}
function lavaHud(){let el=$("#lavaHud");if(!el){el=document.createElement("div");el.id="lavaHud";el.style.cssText="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;font:800 18px system-ui;color:#fff;text-shadow:0 2px 4px #000,0 0 10px #ff5a00;text-align:center";document.body.appendChild(el);}
  if(!LV.on||!playing){el.style.display="none";return;}el.style.display="";const best=lavaBest();
  el.innerHTML=LV.cd>0?`🌋 ${Math.ceil(LV.cd)<=3?Math.ceil(LV.cd)+"…":"Get to safe ground!"}`:!survival()?"🌋 Floor is Lava <small>(Creative — it can't hurt you)</small>":`🌋 ⏱️ ${lavaFmt(LV.t)}${best?` <small>· best ${lavaFmt(best)}</small>`:""}${LV.grace>0?` <small>· 🛡️ ${Math.ceil(LV.grace)}</small>`:""}`;}
function lavaTick(dt){lavaSync();if(!LV.on)return;lavaRun(dt);}
// switching on/off happens straight away (also while dead or paused), so the pictures always match the mod
function lavaSync(){const want=MOD("lava");
  if(want!==LV.on){LV.on=want;if(want){lavaOn();LV.cd=5;LV.said=0;LV.t=0;LV.run=false;toast("🌋 The floor is about to become LAVA! Climb onto a tree, a building, a car or any block you placed.",3000);}else{lavaOff();LV.run=false;}lavaHud();}}
function lavaDeath(){if(!LV.on||!LV.run)return;LV.run=false;const best=lavaBest();if(LV.t>best){lsSet("blockwild.lavabest",Math.floor(LV.t));toast(`🏆 New best! You lasted ${lavaFmt(LV.t)} on the lava`,3200);}else toast(`🌋 You lasted ${lavaFmt(LV.t)} (best ${lavaFmt(best)})`,3000);lavaHud();}
function lavaRespawn(){if(!LV.on||LV.cd>0)return;LV.run=true;LV.t=0;LV.grace=4;setTimeout(()=>toast("🛡️ 4 safe seconds — find something to stand on!",2200),50);}
function lavaRun(dt){
  LV.ft-=dt;if(LV.ft<=0){LV.ft=.25;LV.fi=(LV.fi+1)%4;lavaPaint();}
  LV.hudT-=dt;if(LV.hudT<=0){LV.hudT=.2;lavaHud();}
  if(LV.cd>0){LV.cd-=dt;const n=Math.ceil(LV.cd);if(n!==LV.said&&n<=3&&n>0){LV.said=n;tone(500+n*120,500+n*120,.15,"square",.05);}
    if(LV.cd<=0){LV.run=true;LV.t=0;LV.grace=0;toast("🌋 THE FLOOR IS LAVA!",2200);tone(300,900,.5,"sawtooth",.06);shake=Math.max(shake,.4);}return;}
  // death ends the run (best time saved), respawning starts a new one with 4 safe seconds
  if(LV.run&&!ME.dead&&survival())LV.t+=dt;if(LV.grace>0)LV.grace-=dt;
  LV.hurt-=dt;
  if(LV.run&&LV.grace<=0&&survival()&&!ME.god&&!ME.dead&&!P.ride&&!P.fly&&LV.hurt<=0&&onLavaAt(P.x,P.y,P.z)){LV.hurt=.5;hurtMe(2,undefined,undefined,"The floor is lava!");
    burstColor(P.x,P.y+.2,P.z,0xff6a00,8);burstColor(P.x,P.y+.6,P.z,0xffd040,4);burstColor(P.x,P.y+1.2,P.z,0x555555,3);tone(700,180,.18,"sawtooth",.05);tone(2400,1500,.12,"square",.02);}
  // monsters burn on it too
  LV.mob-=dt;if(LV.mob<=0){LV.mob=.5;for(const m of MOBS.slice()){if(!isMonster(m)||m.hp<=0)continue;const q=m.g.position;if(Math.abs(q.x-P.x)>64||Math.abs(q.z-P.z)>64)continue;if(onLavaAt(q.x,q.y,q.z)){hitMob(m,2,0,0,true);burstColor(q.x,q.y+.3,q.z,0xff6a00,4);}}}
  // bubbles popping on the lava near you
  LV.bub-=dt;if(LV.bub<=0){LV.bub=.1;for(let k=0;k<2;k++){const x=Math.floor(P.x+(Math.random()-.5)*20),z=Math.floor(P.z+(Math.random()-.5)*20);for(let y=Math.floor(P.y)+4;y>Math.floor(P.y)-8;y--){const b=get(x,y,z);if(!b)continue;if(LAVAGROUND.has(b)&&!solid(get(x,y+1,z))){burstColor(x+Math.random(),y+1.05,z+Math.random(),Math.random()<.5?0xff7a10:0xffc030,2);}break;}}}}
// ---- 2026-12-13 (Barbara: "add lava is rising"): the 🌋⬆️ Lava is Rising mod ----
// After "3, 2, 1" a sea of lava starts at the lowest ground near you and rises — 1 block every 9 s at first, faster as time goes on
// (down to 1 every 3 s). It is drawn as one big glowing, bubbling sheet that follows you — no lava blocks are written, so saves are untouched
// and switching the mod off removes it at once. Below the level you burn (3 every half-second, like lava), monsters burn, dropped items pop.
// Build up and climb! ⏱️ timer, best time and highest height kept on this device; if the lava reaches the sky (y 95) and you're alive:
// "🏆 Survived to the sky!" and it starts again from the bottom. Dying puts the lava back at the bottom (for the whole room when the host
// dies; just for you when a friend dies), with 4 safe seconds after respawning. The host's lava level is sent to friends every 2 s.
// Creative and god mode can't be hurt. Works on its own or together with Floor is Lava.
const RISE={on:false,y:0,cd:0,said:0,t:0,run:false,grace:0,hurt:0,mob:0,emb:0,warn:0,hudT:0,send:0,round:0,local:false,mul:1,plane:null,tex:null,hi:0};
function riseLow(){let lo=CH;for(let dx=-24;dx<=24;dx+=4)for(let dz=-24;dz<=24;dz+=4)lo=Math.min(lo,heightAt(Math.floor(P.x)+dx,Math.floor(P.z)+dz));return Math.max(1,lo-1);}
function risePlane(){if(RISE.plane)return;const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){const v=Math.sin(x*.55)+Math.sin(y*.5+1)+Math.sin((x+y)*.3);const hot=((x*7+y*11)%29)===0;g.fillStyle=hot?hsl(50,100,75):hsl(16+v*5,100,42+v*7);g.fillRect(x,y,1,1);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(110,110);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;if("colorSpace" in t)t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.86,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;m.renderOrder=2;scene.add(m);RISE.plane=m;RISE.tex=t;}
function riseDrop(){if(RISE.plane){scene.remove(RISE.plane);RISE.plane.geometry.dispose();RISE.plane.material.dispose();RISE.tex.dispose();RISE.plane=null;RISE.tex=null;}}
function riseBest(k){const v=+lsGet(k,0);return Number.isFinite(v)?v:0;}
function riseHud(){let el=$("#riseHud");if(!el){el=document.createElement("div");el.id="riseHud";el.style.cssText="position:fixed;top:34px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;font:800 16px system-ui;color:#fff;text-shadow:0 2px 4px #000,0 0 10px #ff3a00;text-align:center;white-space:nowrap";document.body.appendChild(el);}
  if(!RISE.on||!playing){el.style.display="none";return;}el.style.display="";const ly=Math.floor(RISE.y),me=Math.floor(P.y),gap=me-ly,bt=riseBest("blockwild.risebest"),bh=riseBest("blockwild.risehigh");
  el.innerHTML=RISE.cd>0?`🌋⬆️ The lava rises in ${Math.ceil(RISE.cd)}…`:`🌋 Lava level: <b>${ly}</b> / you: <b>${me}</b>${gap<=3&&gap>=0?" ⚠️":""}${survival()?` · ⏱️ ${lavaFmt(RISE.t)}`:" <small>(Creative)</small>"}${bt?` <small>· best ${lavaFmt(bt)}, height ${bh}</small>`:""}${RISE.grace>0?` <small>· 🛡️ ${Math.ceil(RISE.grace)}</small>`:""}`;}
function riseStartY(){return Math.max(riseLow(),Math.floor(P.y)-8);}
function riseReset(){RISE.y=riseStartY();RISE.t=0;RISE.round++;}
function riseSync(){const want=MOD("rise");if(want===RISE.on)return;RISE.on=want;
  if(want){risePlane();RISE.local=false;RISE.cd=3;RISE.said=0;RISE.run=false;RISE.y=riseStartY();RISE.t=0;RISE.hi=Math.floor(P.y);toast("🌋⬆️ The lava is about to RISE! Build up, climb trees and towers!",2800);}
  else{riseDrop();RISE.run=false;}riseHud();}
function riseNet(c){if(!NET.guest||!Number.isFinite(+c.y))return;if(c.r!==undefined&&c.r!==RISE.netR){RISE.netR=c.r;RISE.local=false;}if(!RISE.local){RISE.y=+c.y;if(RISE.cd>0&&c.go){RISE.cd=0;RISE.run=true;}}}
function riseDeath(){if(!RISE.on||!RISE.run)return;const bt=riseBest("blockwild.risebest");if(RISE.t>bt){lsSet("blockwild.risebest",Math.floor(RISE.t));toast(`🏆 New best! You survived the rising lava for ${lavaFmt(RISE.t)}`,3200);}
  else toast(`🌋 The lava got you after ${lavaFmt(RISE.t)} (best ${lavaFmt(bt)})`,3000);RISE.run=false;if(NET.guest)RISE.local=true;riseReset();}
function riseRespawn(){if(!RISE.on||RISE.cd>0)return;setTimeout(()=>{RISE.y=Math.min(RISE.y,riseStartY());RISE.t=0;RISE.run=true;RISE.grace=4;toast("🛡️ The lava went back down — 4 safe seconds!",2200);},30);}
function riseTick(dt){riseSync();if(!RISE.on)return;
  if(RISE.tex){RISE.tex.offset.x=(RISE.tex.offset.x+dt*.03)%1;RISE.tex.offset.y=(RISE.tex.offset.y+dt*.017)%1;}
  if(RISE.plane){RISE.plane.position.set(Math.round(P.x),RISE.y+.02*Math.sin(performance.now()/400),Math.round(P.z));RISE.plane.material.opacity=.8+.08*Math.sin(performance.now()/300);}
  RISE.hudT-=dt;if(RISE.hudT<=0){RISE.hudT=.2;riseHud();}
  if(RISE.cd>0){RISE.cd-=dt;const n=Math.ceil(RISE.cd);if(n!==RISE.said&&n>0){RISE.said=n;tone(500+n*120,500+n*120,.15,"square",.05);}if(RISE.cd<=0){RISE.run=true;RISE.t=0;toast("🌋⬆️ The lava is RISING!",2000);tone(200,600,.6,"sawtooth",.06);}return;}
  // the level climbs (faster as the run goes on)
  const per=Math.max(1.5,4-RISE.t/50);/* Barbara 2026-12-13 "not rising": was 9 s → 3 s per block, starting in the deepest valley */RISE.y+=dt/per*RISE.mul;
  if(RISE.y>=CH-1){if(!ME.dead&&survival()){toast("🏆 Survived to the sky! The lava starts again from the bottom.",3600);jingle([0,4,7,12,16,19,24],"triangle",.09);const bt=riseBest("blockwild.risebest");if(RISE.t>bt)lsSet("blockwild.risebest",Math.floor(RISE.t));}riseReset();}
  if(!NET.guest&&NET.on&&NET.host){RISE.send-=dt;if(RISE.send<=0){RISE.send=2;NET.cmds.push({to:0,c:{k:"lavarise",y:+RISE.y.toFixed(2),r:RISE.round,go:1}});}}
  if(RISE.run&&!ME.dead&&survival())RISE.t+=dt;if(RISE.grace>0)RISE.grace-=dt;
  if(!ME.dead&&survival()&&Math.floor(P.y)>RISE.hi){RISE.hi=Math.floor(P.y);if(RISE.hi>riseBest("blockwild.risehigh"))lsSet("blockwild.risehigh",RISE.hi);}
  const gap=P.y-RISE.y;RISE.warn-=dt;if(gap>0&&gap<=3&&RISE.warn<=0&&!ME.dead){RISE.warn=8;toast("⚠️ The lava is 3 blocks below you — climb!",1600);tone(880,660,.2,"square",.05);}
  RISE.hurt-=dt;if(RISE.run&&RISE.grace<=0&&survival()&&!ME.god&&!ME.dead&&P.y<RISE.y-.1&&RISE.hurt<=0){RISE.hurt=.5;hurtMe(3,undefined,undefined,"The rising lava got you!");burstColor(P.x,P.y+.5,P.z,0xff6a00,10);burstColor(P.x,P.y+1.4,P.z,0x555555,4);tone(600,150,.2,"sawtooth",.05);}
  RISE.mob-=dt;if(RISE.mob<=0){RISE.mob=.5;for(const m of MOBS.slice()){if(!isMonster(m)||m.hp<=0)continue;const q=m.g.position;if(Math.abs(q.x-P.x)>64||Math.abs(q.z-P.z)>64)continue;if(q.y<RISE.y-.1){hitMob(m,3,0,0,true);burstColor(q.x,q.y+.5,q.z,0xff6a00,4);}}
    for(const d of GDROPS.slice()){if(d.dim!==DIM||d.pend)continue;const q=d.g.position;if(q.y<RISE.y-.2&&Math.abs(q.x-P.x)<64&&Math.abs(q.z-P.z)<64){burstColor(q.x,RISE.y+.1,q.z,0xffa020,5);dropRemove(d);}}}
  RISE.emb-=dt;if(RISE.emb<=0){RISE.emb=.08;const a=Math.random()*6.28,r=2+Math.random()*16;burstColor(P.x+Math.cos(a)*r,RISE.y+.1,P.z+Math.sin(a)*r,Math.random()<.5?0xff7a10:0xffd040,2);}}
// ---- 2026-12-13 (Barbara: "liquids should flow around"): flowing water and lava ----
// A source (or the open side of an ocean/lake) pours down first, then spreads sideways: water 7 blocks, lava 3 (and 4× slower). Flowing
// blocks are lower the farther they get, two water sources side by side make a new source, and everything drains away when the source goes.
// Water + lava: water reaching a lava source makes obsidian, flowing lava makes cobblestone, lava reaching water makes stone.
// Flowing water washes away plants and torches (they drop), and pushes the player and dropped items along. Buckets pick up sources only.
// Cheap: nothing moves until a block next to it changes (set() wakes liquid neighbours), updates run 4 times a second, at most 220 a turn,
// only within 56 blocks, and in a game with friends only the host runs the flow — the changes reach friends like any other block edit.
let flowT=0,flowN=0;
const FDIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function flowWake(x,y,z){if(!FLOWON||NET.guest)return;for(const [a,b,c] of [[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const yy=y+b;if(yy<1||yy>=CH)continue;
    const bb=get(x+a,yy,z+c),q=LK.get(bb);if(!q)continue;const Q=q.k==="w"?FQW:FQL;if(Q.size>20000)continue;Q.set(pk(x+a,yy,z+c),[x+a,yy,z+c,DIM]);}}
const washable=b=>!!BL[b]&&!!BL[b].plant&&BL[b].hard===0;
function canFlowInto(n,K){if(!n)return true;if(washable(n))return true;const q=LK.get(n);return !!q&&q.k!==K;}
function fizz(x,y,z){burstColor(x+.5,y+.9,z+.5,0xdddddd,8);if(Math.hypot(x-P.x,z-P.z)<20)pop(2600,.35,.18);}
function flowInto(x,y,z,id,K){const n=get(x,y,z),q=LK.get(n);
  if(q&&q.k!==K){if(K==="w")set(x,y,z,q.src?ID.OBSIDIAN:ID.COBBLESTONE);else set(x,y,z,ID.STONE);fizz(x,y,z);return;}
  if(n&&washable(n)){if(MODE==="survival"){const it=dropOf(n);if(it&&BL[it])spawnDrop({id:it,n:1},x+.5,y+.4,z+.5,0,0);}}
  set(x,y,z,id);}
function flowUpdate(x,y,z){const b=get(x,y,z),q=LK.get(b);if(!q)return;const K=q.k,Q=LQ[K];
  if(K==="l"){for(const [a,c,e] of [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]]){const n=LK.get(get(x+a,y+c,z+e));if(n&&n.k==="w"){set(x,y,z,q.src?ID.OBSIDIAN:ID.COBBLESTONE);fizz(x,y,z);return;}}}
  if(!q.src){const up=LK.get(get(x,y+1,z));let want;
    if(up&&up.k===K)want=-1;
    else{let best=99,srcN=0;for(const [a,c] of FDIRS){const n=LK.get(get(x+a,y,z+c));if(!n||n.k!==K)continue;if(n.src)srcN++;
        if(n.fall&&LK.get(get(x+a,y-1,z+c))&&LK.get(get(x+a,y-1,z+c)).k===K&&!solid(get(x+a,y-1,z+c)))continue;   // a falling column only feeds sideways where it lands
        best=Math.min(best,(n.src||n.fall?0:n.lvl)+1);}
      const below=get(x,y-1,z),bq=LK.get(below);
      want=K==="w"&&srcN>=2&&(solid(below)||bq&&bq.k==="w"&&bq.src)?0:best<=Q.max?best:null;}
    const to=want===-1?Q.fall:want===0?Q.src:want===null?0:Q.lv[want];
    if(to!==b){set(x,y,z,to);return;}}
  const below=get(x,y-1,z);if(y>1&&canFlowInto(below,K)){flowInto(x,y-1,z,Q.fall,K);return;}
  const bq=LK.get(below);if(bq&&bq.k===K&&!(q.src&&bq.src))return;      // a falling or flowing liquid pouring into a pool doesn't spill sideways
  const nl=(q.src||q.fall?0:q.lvl)+1;if(nl>Q.max)return;
  for(const [a,c] of FDIRS){const n=get(x+a,y,z+c);if(canFlowInto(n,K)){flowInto(x+a,y,z+c,Q.lv[nl],K);continue;}const nq=LK.get(n);if(nq&&nq.k===K&&!nq.src&&!nq.fall&&nq.lvl>nl)set(x+a,y,z+c,Q.lv[nl]);}}
function flowRun(Q,cap){if(!Q.size)return 0;let n=0;const take=[];for(const [k,e] of Q){take.push(k);if(take.length>=cap)break;}
  for(const k of take){const e=Q.get(k);Q.delete(k);if(!e||e[3]!==DIM)continue;if(Math.abs(e[0]-P.x)>56||Math.abs(e[2]-P.z)>56)continue;flowUpdate(e[0],e[1],e[2]);n++;}return n;}
function flowAt(x,y,z,out){out[0]=out[1]=0;const q=LK.get(get(x,y,z));if(!q||q.src)return 0;const here=q.fall?0:q.lvl;
  for(const [a,c] of FDIRS){const nb=get(x+a,y,z+c),n=LK.get(nb);let lv;if(n&&n.k===q.k)lv=n.src||n.fall?0:n.lvl;else if(!solid(nb))lv=here+1.5;else continue;out[0]+=a*(lv-here);out[1]+=c*(lv-here);}
  const l=Math.hypot(out[0],out[1]);if(l>0){out[0]/=l;out[1]/=l;}return q.k==="w"?1:.35;}
const FTMP=[0,0];
function flowTick(dt){FLOWON=true;
  // the current at your feet
  FLW[0]=FLW[1]=0;if(!P.fly&&!ME.dead){const s=flowAt(Math.floor(P.x),Math.floor(P.y+.3),Math.floor(P.z),FTMP);if(s){FLW[0]=FTMP[0]*2.4*s;FLW[1]=FTMP[1]*2.4*s;}}
  for(const d of GDROPS){if(d.dim!==DIM||d.pend)continue;const p=d.g.position;if(Math.abs(p.x-P.x)>40||Math.abs(p.z-P.z)>40)continue;const s=flowAt(Math.floor(p.x),Math.floor(p.y-.1),Math.floor(p.z),FTMP);if(s){d.vx+=(FTMP[0]*2*s-d.vx)*Math.min(1,dt*3);d.vz+=(FTMP[1]*2*s-d.vz)*Math.min(1,dt*3);}}
  if(NET.guest||!playing)return;flowT-=dt;if(flowT>0)return;flowT=.25;flowN++;flowRun(FQW,220);if(flowN%4===0)flowRun(FQL,120);}
// ---- 2026-12-13 (Barbara: "add lasers and stuff"): laser gun, laser emitters (beams between pairs), laser turrets, laser light shows; the town bank ----
// LZ (declared next to ID) holds every laser block in loaded chunks: genChunk adds the generated ones, set() adds and removes placed ones.
const LZB=new Map(),LTMP=[],LSHOW=new Map();let lzT=0,lzHurt=0,lzAlarm=0,lzSay=0;
const lzFoe=m=>isMonster(m)&&!m.K.golem&&!m.K.snowg;
function lzIs(b){return b===ID.LASEREMITTER||b===ID.LASERTURRET||b===ID.LASERSHOW;}
function lzTouch(x,y,z,b,old){const k=pk(x,y,z);if(lzIs(b))LZ.set(k,[x,y,z,b,DIM]);else if(lzIs(old))LZ.delete(k);}
function beamMesh(col,op){const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op||.85,depthWrite:false}));scene.add(m);return m;}
function beamSet(m,a,b,th){m.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);m.scale.set(th,th,Math.max(.01,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)));m.lookAt(b.x,b.y,b.z);}
function beamFlash(a,b,col,t,th){const m=beamMesh(col,.9);beamSet(m,a,b,th||.07);LTMP.push({m,t:t||.15,t0:t||.15});}
const lzSeeThru=b=>!b||!solid(b)||!!BL[b].see||BL[b].water;
// the laser gun: a straight red beam, 40 blocks, hits the first creature or (with player hitting on) a friend
function laserFire(){if((ME.lzCd||0)>0)return true;ME.lzCd=.35;swing=1;
  const o={x:P.x,y:P.y+EYE-.12,z:P.z},d={x:-Math.sin(P.yaw)*Math.cos(P.pitch),y:Math.sin(P.pitch),z:-Math.cos(P.yaw)*Math.cos(P.pitch)};
  const T=[...MOBS.filter(m=>!m.tamed&&m.hp>0&&!(P.ride&&P.ride.m===m)),...pvpTargets()];let end=40,hit=null,blk=null;
  let cutN=0,lastK="";for(let s=.3;s<=40;s+=.2){const x=o.x+d.x*s,y=o.y+d.y*s,z=o.z+d.z*s,bx=Math.floor(x),by=Math.floor(y),bz=Math.floor(z),b=get(bx,by,bz),kk=bx+","+by+","+bz;
    if(b&&kk!==lastK&&lzCutG(b)&&lzMayCut()){lastK=kk;if(lzThin(b)&&cutN<4){cutN++;sliceBlock(bx,by,bz,b,d);continue;}if(!lzThin(b)){end=s;sliceBlock(bx,by,bz,b,d);break;}}
    if(!lzSeeThru(b)){end=s;blk=[Math.floor(x),Math.floor(y),Math.floor(z),b];break;}
    const m=T.find(m=>{const q=m.g.position,hw=(m.K.hw||.4)+.1;return Math.abs(x-q.x)<hw&&Math.abs(z-q.z)<hw&&y>q.y&&y<q.y+m.K.h;});if(m){end=s;hit=m;break;}}
  const e={x:o.x+d.x*end,y:o.y+d.y*end,z:o.z+d.z*end},a={x:o.x-Math.cos(P.yaw)*.25+d.x*.4,y:o.y-.1,z:o.z+Math.sin(P.yaw)*.25+d.z*.4};
  beamFlash(a,e,0xff2020,.15,.07);beamFlash(a,e,0xffd0d0,.1,.03);burstColor(e.x,e.y,e.z,0xff4040,5);tone(1500,300,.16,"sawtooth",.05);
  if(hit){if(hit.netp)pvpHit(hit.netp,5,"a laser gun",d.x,d.z,1);else{sliceMobFx(hit);hitMob(hit,7,d.x,d.z);}}
  else if(blk&&blk[3]===ID.TNT){set(blk[0],blk[1],blk[2],0);lightTNT(blk[0],blk[1],blk[2],2.5);}
  else if(blk&&(blk[3]===ID.ICE||blk[3]===ID.SNOW||blk[3]===ID.SNOWBLOCK)){set(blk[0],blk[1],blk[2],blk[3]===ID.ICE?ID.WATER:0);burstColor(blk[0]+.5,blk[1]+.5,blk[2]+.5,0xffffff,6);}
  return true;}
// emitters: two emitters in a straight line (up to 16 apart, nothing solid between; glass is fine) join with a beam
function lzPairs(){const L=[];for(const [k,e] of LZ){if(e[3]!==ID.LASEREMITTER||e[4]!==DIM)continue;const [x,y,z]=e;if(Math.abs(x-P.x)>48||Math.abs(z-P.z)>48)continue;
    for(const [ax,ay,az] of [[1,0,0],[0,1,0],[0,0,1]]){const cand=[];for(let s=1;s<=16;s++){const b=get(x+ax*s,y+ay*s,z+az*s);if(b===ID.LASEREMITTER){if(s>1){L.push({k:k+">"+ax+ay+az,a:[x,y,z],ax,ay,az,n:s});for(const c of cand)LZCUT.push(c);}break;}if(lzCutE(b)){cand.push([x+ax*s,y+ay*s,z+az*s,b]);continue;}if(!lzSeeThru(b))break;}}}return L;}
let LPAIRS=[];
function inBeam(B,x0,y0,z0,x1,y1,z1){const [x,y,z]=B.a,lo=[x+.5-.08,y+.5-.08,z+.5-.08],hi=[x+.5+.08,y+.5+.08,z+.5+.08];if(B.ax){lo[0]=x+1;hi[0]=x+B.n;}if(B.ay){lo[1]=y+1;hi[1]=y+B.n;}if(B.az){lo[2]=z+1;hi[2]=z+B.n;}
  return x1>lo[0]&&x0<hi[0]&&y1>lo[1]&&y0<hi[1]&&z1>lo[2]&&z0<hi[2];}
// 2026-12-13 (Barbara: "the lasers damage you and slice off something so there are effects, and the electrical fence shocks you so you get after-damage"):
// beams burn you fairly (2 a touch, armour takes it to 1, a red flash, sizzle, sparks and smoke), the laser gun slices soft blocks
// (plants on the way; the first leaf, wool, carpet, plank, log, glass, hay, melon or pumpkin it hits) into two falling halves that drop the block,
// emitter beams slice plants, leaves and wool that get in their way, creatures get a white slash, and the electric fence leaves you ⚡ Shocked
// (4 s: 1 damage a second, never below 1 heart, shaky view, slower walking). Shocked monsters keep taking a little damage for 3 s.
// Stone, metal and anything protected is never cut; building lock and Creative-mining rules are respected (Creative cuts give no drops).
const LZCUT=[],SLICES=[];let lzSmoke=0;
function lzBurnMe(){if(!survival()||ME.dead||ME.god)return;const n=Math.max(1,Math.round(2*(1-Math.min(.85,armorPts()*.04))));const h0=ME.hp;hurtMe(n,undefined,undefined,"a laser beam");if(ME.hp>=h0)return;
  burstColor(P.x,P.y+1,P.z,0xff3030,8);burstColor(P.x,P.y+1.3,P.z,0xffd040,4);burstColor(P.x,P.y+1.6,P.z,0x555555,6);tone(900,200,.15,"sawtooth",.06);tone(2600,1800,.14,"square",.02);shake=Math.max(shake,.25);
  const f=$("#hurt");f.classList.remove("hidden");f.style.opacity=.75;setTimeout(()=>f.style.opacity=0,160);if(lzSmoke<=0){lzSmoke=12;toast("🔥 Ouch! Laser beams burn — step out of the red line!",1800);}}
function shockMe(){if(!survival()||ME.dead||ME.god)return;ME.fx=ME.fx||{};const fresh=!(ME.fx.shock>0);ME.fx.shock=4;ME.shT=0;fxHud();shake=Math.max(shake,.7);
  burstColor(P.x,P.y+1,P.z,0x80d0ff,14);burstColor(P.x,P.y+1.6,P.z,0xffffff,4);if(fresh)toast("⚡ Bzzt! You're shocked — tingling for a few seconds",1500);}
function mobShockTick(){for(const m of MOBS){if(!(m.shockT>0))continue;m.shockT-=.25;m.shockN=(m.shockN||0)+1;const q=m.g.position;if(Math.random()<.7)burstColor(q.x,q.y+Math.random()*m.K.h,q.z,Math.random()<.5?0x9fe0ff:0xfff060,2);
    if(m.shockN%4===0&&m.hp>1)hitMob(m,1,0,0,true);}}
const lzThin=b=>!!(BL[b]&&BL[b].plant);
// soft things the laser gun cuts; emitter beams only cut plants, leaves and wool-like blocks
function lzCutG(b){const B=BL[b];if(!B||B.water||B.lava||B.item||B.hard===Infinity||B.portal||lzIs(b)||b===ID.ELECTRICFENCE)return false;
  if(B.plant)return B.hard===0&&!B.glow&&!B.rs&&!B.light;return !!(B.leaf||/wool|carpet|planks|\blog\b|glass|pane|hay|melon|pumpkin|cactus|bamboo|mushroom block|stem/i.test(B.n))&&!/chest|door|sign|table|bed/i.test(B.n);}
function lzCutE(b){const B=BL[b];return !!B&&lzCutG(b)&&(B.plant||B.leaf||/wool|carpet|hay/i.test(B.n));}
function lzMayCut(){return !ME.noBuild&&!NETAPPLY;}
function sliceBlock(x,y,z,b,d){if(get(x,y,z)!==b||CHESTS[pk(x,y,z)])return;set(x,y,z,0);
  const mat=dropMatOf(b),mm=new THREE.MeshBasicMaterial({map:mat.map,transparent:true});const sd=d?{x:-d.z,z:d.x}:{x:1,z:0},sl=Math.hypot(sd.x,sd.z)||1;
  for(const sg of [-1,1]){const g=new THREE.Mesh(new THREE.BoxGeometry(BL[b].plant?.35:.48,BL[b].plant?.6:.96,BL[b].plant?.35:.96),mm);g.position.set(x+.5+sg*sd.x/sl*.25,y+.5,z+.5+sg*sd.z/sl*.25);scene.add(g);
    SLICES.push({g,vx:sg*sd.x/sl*2.2,vy:2.5,vz:sg*sd.z/sl*2.2,rz:sg*4,t:.8});}
  burstColor(x+.5,y+.5,z+.5,0xffb040,6);burstColor(x+.5,y+.8,z+.5,0x666666,3);tone(2400,3600,.09,"triangle",.04);
  if(MODE==="survival"){const it=BL[b].plant?dropOf(b):b;if(it&&BL[it])setTimeout(()=>spawnDrop({id:it,n:1},x+.5,y+.4,z+.5,0,0),650);}}
function lzCutTick(){if(NET.guest||!lzMayCut())return;let n=0;for(const [x,y,z,b] of LZCUT){if(n>=2)break;if(get(x,y,z)===b){sliceBlock(x,y,z,b,null);n++;}}}
function sliceMobFx(m){const q=m.g.position,h=m.K.h||1,w=(m.K.hw||.4)+.3,ang=P.yaw;const cx=Math.cos(ang)*w,cz=-Math.sin(ang)*w;
  beamFlash({x:q.x-cx,y:q.y+h*.95,z:q.z-cz},{x:q.x+cx,y:q.y+h*.1,z:q.z+cz},0xffffff,.28,.06);beamFlash({x:q.x-cx,y:q.y+h*.95,z:q.z-cz},{x:q.x+cx,y:q.y+h*.1,z:q.z+cz},0xff6060,.18,.12);
  burstColor(q.x,q.y+h*.6,q.z,0xffffff,6);burstColor(q.x,q.y+h*.6,q.z,0xffe080,4);tone(2600,3400,.1,"triangle",.05);}
function slicesTick(dt){lzSmoke-=dt;for(let i=SLICES.length-1;i>=0;i--){const s=SLICES[i];s.t-=dt;s.vy-=14*dt;s.g.position.x+=s.vx*dt;s.g.position.y+=s.vy*dt;s.g.position.z+=s.vz*dt;s.g.rotation.z+=s.rz*dt;s.g.material.opacity=Math.min(1,s.t/.3);
    if(s.t<=0){scene.remove(s.g);s.g.geometry.dispose();SLICES.splice(i,1);}}}
function laserTick(dt){if(!dt)return;if(ME.lzCd>0)ME.lzCd-=dt;lzHurt-=dt;lzAlarm-=dt;lzSay-=dt;slicesTick(dt);
  for(let i=LTMP.length-1;i>=0;i--){const f=LTMP[i];f.t-=dt;f.m.material.opacity=.9*Math.max(0,f.t/f.t0);if(f.t<=0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();LTMP.splice(i,1);}}
  lzT-=dt;if(lzT<=0){lzT=.25;
    for(const [k,e] of LZ)if(e[4]===DIM&&Math.abs(e[0]-P.x)<64&&Math.abs(e[2]-P.z)<64&&get(e[0],e[1],e[2])!==e[3])LZ.delete(k);
    LZCUT.length=0;LPAIRS=lzPairs();lzCutTick();const keep=new Set();
    for(const B of LPAIRS){keep.add(B.k);let m=LZB.get(B.k);if(!m){m=beamMesh(0xff1818,.8);LZB.set(B.k,m);}const [x,y,z]=B.a;beamSet(m,{x:x+.5+B.ax*.5,y:y+.5+B.ay*.5,z:z+.5+B.az*.5},{x:x+.5+B.ax*(B.n-.5),y:y+.5+B.ay*(B.n-.5),z:z+.5+B.az*(B.n-.5)},.06);}
    for(const [k,m] of LZB)if(!keep.has(k)){scene.remove(m);m.geometry.dispose();m.material.dispose();LZB.delete(k);}
    // beams burn monsters
    for(const m of MOBS.slice()){if(!lzFoe(m)||m.hp<=0)continue;const q=m.g.position,hw=m.K.hw||.4;for(const B of LPAIRS)if(inBeam(B,q.x-hw,q.y,q.z-hw,q.x+hw,q.y+m.K.h,q.z+hw)){hitMob(m,4,0,0);burstColor(q.x,q.y+m.K.h*.5,q.z,0xff3030,4);break;}}
    // turrets zap the nearest monster within 14 blocks they can see
    for(const [k,e] of LZ){if(e[3]!==ID.LASERTURRET||e[4]!==DIM)continue;const [x,y,z]=e;if(Math.abs(x-P.x)>48||Math.abs(z-P.z)>48)continue;e.cd=(e.cd||0)-.25;if(e.cd>0)continue;
      const o={x:x+.5,y:y+.8,z:z+.5};let best=null,bd=14;for(const m of MOBS){if(!lzFoe(m)||m.hp<=0)continue;const q=m.g.position,dd=Math.hypot(q.x-o.x,q.y+m.K.h*.5-o.y,q.z-o.z);if(dd<bd){let ok=true;for(let s=1;s<dd-.5;s+=.5){const b=get(Math.floor(o.x+(q.x-o.x)*s/dd),Math.floor(o.y+(q.y+m.K.h*.5-o.y)*s/dd),Math.floor(o.z+(q.z-o.z)*s/dd));if(!lzSeeThru(b)&&b!==ID.LASERTURRET){ok=false;break;}}if(ok){best=m;bd=dd;}}}
      if(best){e.cd=.8;const q=best.g.position;beamFlash(o,{x:q.x,y:q.y+best.K.h*.5,z:q.z},0xff2020,.18,.08);hitMob(best,5,q.x-o.x,q.z-o.z);if(Math.hypot(o.x-P.x,o.z-P.z)<24)tone(1700,500,.12,"square",.03);}}}
  // beams hurt players in Survival; crossing the bank's beams sets off the alarm
  if(!ME.dead&&LPAIRS.length){const hw=.3;for(const B of LPAIRS)if(inBeam(B,P.x-hw,P.y,P.z-hw,P.x+hw,P.y+1.75,P.z+hw)){
      if(!survival()){if(lzSay<=0){lzSay=15;toast("🔴 Laser beams can't hurt you in Creative — they burn monsters, and players in Survival.",2400);}break;}
      if(lzHurt<=0){lzHurt=.6;lzBurnMe();}
      const v=villageNear(P.x,P.z,45);if(v&&lzAlarm<=0){lzAlarm=6;copAlarm(v,"🚨 BANK ALARM! You set off the vault lasers");}
      break;}}
  // laser light shows: colourful beams sweeping the sky at night
  const night=isNight()&&!DIM,now=performance.now()/1000,seen=new Set();
  if(night)for(const [k,e] of LZ){if(e[3]!==ID.LASERSHOW||e[4]!==DIM||Math.abs(e[0]-P.x)>96||Math.abs(e[2]-P.z)>96)continue;seen.add(k);let S=LSHOW.get(k);
    if(!S){S=[0,1,2,3].map(i=>beamMesh(new THREE.Color().setHSL(i/4,1,.55),.55));LSHOW.set(k,S);}const [x,y,z]=e;
    S.forEach((m,i)=>{const a=now*.7+i*Math.PI/2+(x*.3+z*.7),tilt=.35+Math.sin(now*.9+i)*.25,o={x:x+.5,y:y+1,z:z+.5};m.material.color.setHSL((now*.1+i/4)%1,1,.55);beamSet(m,o,{x:o.x+Math.cos(a)*Math.sin(tilt)*60,y:o.y+Math.cos(tilt)*60,z:o.z+Math.sin(a)*Math.sin(tilt)*60},.12);});}
  for(const [k,S] of LSHOW)if(!seen.has(k)){S.forEach(m=>{scene.remove(m);m.geometry.dispose();m.material.dispose();});LSHOW.delete(k);}
  bankTick();}
// ---- the bank: keep emeralds safe, and each morning they grow by 1 for every 10 (up to 20 a day). Your account is per world. ----
let bankNight=null;
function bankAll(){return lsGet("blockwild.bank",{});}
function bankGet(){const A=bankAll(),a=A[String(SEED)];return a&&Number.isFinite(+a.b)?+a.b:0;}
function bankPut(n){const A=bankAll();A[String(SEED)]={b:Math.max(0,Math.floor(n))};lsSet("blockwild.bank",A);}
function bankTick(){if(DIM||!playing)return;const n=isNight();if(bankNight===true&&!n){const b=bankGet(),i=Math.min(20,Math.floor(b/10));if(i>0){bankPut(b+i);toast(`🏦 Good morning! The bank paid you ${i} emerald${i>1?"s":""} of interest — you have ${b+i} saved.`,3200);}}bankNight=n;}
function bankOpen(){const el=$("#bank");if(!el)return true;bankDraw();el.classList.remove("hidden");if(document.exitPointerLock)document.exitPointerLock();return true;}
function bankClose(){$("#bank").classList.add("hidden");if(playing&&!TOUCH)lock();}
function bankDraw(msg){const el=$("#bankScr");if(!el)return;const b=bankGet(),cr=MODE==="creative",bag=cr?0:count(ID.EMERALD);
  el.innerHTML=`<div class="bkT">🏦 Town Bank</div>`+(cr?`<p>In Creative you already have everything — banks are for Survival.</p>`:
    `<p class="bkBal">Saved here: <b>${b}</b> emerald${b===1?"":"s"}</p><p>In your bag: <b>${bag}</b></p>
    <div class="bkRow"><span>Put in</span><button data-b="in1">1</button><button data-b="in10">10</button><button data-b="inall">All</button></div>
    <div class="bkRow"><span>Take out</span><button data-b="out1">1</button><button data-b="out10">10</button><button data-b="outall">All</button></div>
    <p class="bkNote">Every morning the bank adds 1 emerald for every 10 you keep here (up to 20 a day). Monsters can't take them if you die.</p>`)+(msg?`<p class="bkMsg">${msg}</p>`:"");
  el.querySelectorAll("button[data-b]").forEach(btn=>btn.onclick=()=>bankDo(btn.dataset.b));}
function bankDo(a){if(MODE==="creative")return;const b=bankGet(),bag=count(ID.EMERALD);let msg="";
  if(a.startsWith("in")){const n=a==="inall"?bag:Math.min(bag,+a.slice(2));if(n<=0)msg="You have no emeralds to put in.";else{takeItems(ID.EMERALD,n);bankPut(b+n);msg=`Put in ${n}. 💚`;pop(2400,.08,.2);}}
  else{const n=a==="outall"?b:Math.min(b,+a.slice(3));if(n<=0)msg="Nothing saved yet.";else{bankPut(b-n);give(ID.EMERALD,n);msg=`Took out ${n}.`;pop(1800,.08,.2);}}
  hud();bankDraw(msg);}
$("#bankX").onclick=bankClose;
// ---- 2026-12-13 (Barbara: "banks have security and police and stuff"): bank guards, security cameras, police officers, a police station with a jail cell and a police car ----
// Setting off the vault lasers, breaking into the bank while a camera can see, or hitting anyone in town makes you WANTED (Survival only):
// the guards and officers run after you; if they catch you they take back what you stole and put you in the jail cell for 20 seconds.
// Get 70 blocks away from town (or wait 45 seconds) to escape. Break out of jail early and they come after you again.
let WANT={t:0,v:null,say:0},JAIL=null;const STOLEN={};
function copMesh(seed,guard){return villagerMesh(seed,guard?'guard':'officer');}
function policeCar(v){const p=v.police;if(!p||!p.car||v.pcar&&BOATS.includes(v.pcar))return;const b=addBoat(p.car[0]+.5,p.car[1],p.car[2]+.5,p.car[3],2);b.town=1;v.pcar=b;
  b.g.traverse(c=>{if(!c.material||!c.material.color)return;const h=c.material.color.getHex();if(h===0xd02a2a)c.material.color.setHex(0xf2f2f2);else if(h===0xb02020)c.material.color.setHex(0x1a2f80);});
  const bx=(c,x)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.4,.14,.24),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,1.2,.15);b.g.add(m);return m;};b.g.userData.siren=[bx(0xff2020,-.22),bx(0x2050ff,.22)];}
function copSpawn(v){const dead=vilDead(v);(v.cops||[]).forEach((c,j)=>{const i=100+j;if(dead.includes(i))return;const seed=Math.floor(h2(v.cx+i,v.cz)*1000),g=copMesh(seed,c.guard);g.position.set(c.x+.5,c.y,c.z+.5);
    const o={g,v,i,hp:30,tx:c.x+.5,tz:c.z+.5,t:0,walk:0,seed,cop:true,guard:!!c.guard,home:[c.x+.5,c.y,c.z+.5],face:c.face||0};g.rotation.y=o.face;v.people.push(o);VILLAGERS.push(o);});policeCar(v);}
function copMove(o,tx,tz,sp,dt){const p=o.g.position,dx=tx-p.x,dz=tz-p.z,l=Math.hypot(dx,dz);if(l<.05)return false;const st=Math.min(l,sp*dt);
  for(const [mx,mz] of [[dx/l,dz/l],[Math.sign(dx),0],[0,Math.sign(dz)]]){if(!mx&&!mz)continue;const nx=p.x+mx*st,nz=p.z+mz*st,gy=groundAt(Math.floor(nx),p.y,Math.floor(nz));
    if(gy!==null&&gy-p.y<=1.01&&p.y-gy<=3&&!BL[get(Math.floor(nx),gy-1,Math.floor(nz))].water){p.x=nx;p.z=nz;p.y+=(gy-p.y)*Math.min(1,dt*10);o.g.rotation.y=Math.atan2(-dx,-dz);o.walk+=dt*sp*3;return true;}}return false;}
function copStep(o,dt){const p=o.g.position;
  if(WANT.t>0&&WANT.v===o.v&&survival()&&!ME.dead){copMove(o,P.x,P.z,o.guard?4.2:4.6,dt);if(Math.hypot(P.x-p.x,P.z-p.z)<1.25&&Math.abs(P.y-p.y)<2)arrest(o);return true;}
  if(o.guard){if(!copMove(o,o.home[0],o.home[2],1.6,dt)){o.walk=0;const dP=Math.hypot(P.x-p.x,P.z-p.z);o.g.rotation.y=dP<4?Math.atan2(-(P.x-p.x),-(P.z-p.z)):o.face;}return true;}
  return false;}
function copAlarm(v,msg){if(!v)return;if(!survival()){toast(msg+" (the police leave Creative players alone)",2400);return;}const was=WANT.t>0&&WANT.v===v;WANT={t:45,v,say:10};JAIL=null;
  toast(`${msg} — 🚔 the police are coming!`,2800);if(!was)for(let i=0;i<6;i++)setTimeout(()=>tone(i%2?700:950,i%2?950:700,.25,"square",.07),i*260);}
function arrest(o){const v=o.v,pol=v.police;WANT={t:0,v:null,say:0};const took=[];
  for(const k in STOLEN){const id=+k,n=Math.min(STOLEN[k],count(id));if(n>0&&n!==Infinity){takeItems(id,n);took.push(`${n} ${BL[id].n.toLowerCase()}`);}delete STOLEN[k];}
  for(const q of VILLAGERS)if(q.cop&&q.v===v){q.tx=q.home[0];q.tz=q.home[2];}
  tone(500,300,.4,"square",.06);burstColor(P.x,P.y+1,P.z,0x3060ff,10);
  if(pol&&pol.jail){P.x=pol.jail[0]+.5;P.y=pol.jail[1];P.z=pol.jail[2]+.5;P.vx=P.vy=P.vz=0;ME.peak=null;if(P.ride)dismount();JAIL={t:20,v,pos:pol.jail,say:0};
    toast(`🚔 Caught! ${took.length?"The police took back "+took.join(", ")+". ":""}You're in jail for 20 seconds.`,3200);}
  else{toast(`🚔 Caught! ${took.length?"The police took back "+took.join(", ")+". ":""}Behave yourself!`,2800);}hud();}
function bankBreak(t){if(DIM)return;const v=villageNear(t.x,t.z,50);if(!v||!v.bankBox)return;const [x0,z0,x1,z1,f]=v.bankBox;if(t.x<x0||t.x>x1||t.z<z0||t.z>z1||t.y<f||t.y>f+7)return;
  if([ID.GOLDBLOCK,ID.EMERALDBLOCK,ID.VAULT,ID.CHEST,ID.BANKCOUNTER].includes(t.b)&&survival())STOLEN[t.b]=(STOLEN[t.b]||0)+1;
  if(t.b===ID.SECURITYCAMERA)return;let cam=false;for(let x=x0;x<=x1&&!cam;x++)for(let z=z0;z<=z1&&!cam;z++)for(let y=f+1;y<=f+6;y++)if(get(x,y,z)===ID.SECURITYCAMERA&&!(x===t.x&&y===t.y&&z===t.z)){cam=true;break;}
  if(cam&&survival())copAlarm(v,"📹 The security camera saw you breaking into the bank!");}
function copTick(dt){if(!dt)return;
  if(WANT.t>0){WANT.t-=dt;WANT.say-=dt;const v=WANT.v;if(ME.dead||!survival()){WANT.t=0;}else if(Math.hypot(v.cx-P.x,v.cz-P.z)>70){WANT.t=0;toast("😅 You got away from the police… this time.",2200);}
    else if(WANT.t<=0)toast("😮‍💨 The police gave up looking for you.",2000);else if(WANT.say<=0){WANT.say=10;toast(`🚔 WANTED — the police are after you! (${Math.ceil(WANT.t)} s)`,1600);}}
  if(JAIL){JAIL.t-=dt;JAIL.say-=dt;const [x,y,z]=JAIL.pos;if(ME.dead){JAIL=null;}else if(Math.hypot(P.x-x-.5,P.z-z-.5)>2.6||Math.abs(P.y-y)>3){const v=JAIL.v;JAIL=null;copAlarm(v,"🚨 Jailbreak!");}
    else if(JAIL.t<=0){const pol=JAIL.v.police;JAIL=null;if(pol&&pol.out){P.x=pol.out[0]+.5;P.y=pol.out[1];P.z=pol.out[2]+.5;P.vx=P.vy=P.vz=0;ME.peak=null;}toast("🔓 You're free to go. Be good!",2200);}
    else if(JAIL.say<=0){JAIL.say=5;toast(`🔒 In jail: ${Math.ceil(JAIL.t)} s left`,1200);}}
  // police car lights flash while someone is wanted
  const on=WANT.t>0,ph=Math.floor(performance.now()/250)%2;for(const b of BOATS){const s=b.town&&b.g.userData.siren;if(!s)continue;s[0].material.color.setHex(on&&ph?0xff2020:on?0x401010:0xa02020);s[1].material.color.setHex(on&&!ph?0x2050ff:on?0x101040:0x2040a0);}}
const COPTALK=["👮 “Keep the town safe!”","👮 “Seen anything suspicious?”","👮 “The bank is under our protection.”","👮 “Drive carefully out there.”","💂 “No one gets near that vault on my watch.”"];
window.__bw={vilOut,vilMine,VILIN,friendChase,fxSend,signNet,get SIGNS(){return SIGNS;},netSpawnHere,ghostHit,ghostTargets,LIFEQ,lifeBed,get VILLAGERS(){return VILLAGERS;},lifeTown,lifePlan,lifeDoing,lifeRoute,get clock(){return clock;},set clock(v){clock=v;},get SL(){return SL;},get SEL(){return SEL;},set SEL(v){SEL=v;},netHeld,cam,RISE,riseTick,riseSync,LV,LAVAGROUND,lavaTick,onLavaAt,lavaTileIdx,AT_:()=>AT,villageIn,villageSite,townWake,get TOWNOLD(){return TOWNOLD;},REG,flowUpdate,flowRun,flowWake,FQW,FQL,LK,LQ,FLW,LH,sliceBlock,lzCutG,lzCutE,shockMe,lzBurnMe,get SLICES(){return SLICES;},LZCUT,copAlarm,arrest,copTick,copStep,get WANT(){return WANT;},get JAIL(){return JAIL;},STOLEN,bankBreak,policeCar,laserFire,laserTick,lzPairs,get LPAIRS(){return LPAIRS;},LZ,bankOpen,bankDo,bankGet,bankPut,bankTick,villageIn,makeVillage,creatureUse,vehName,vehNameUse,tagSprite,vehSync,vehGot,get VSENT(){return VSENT;},rideState,seatOn,seatStep,seatTargets,netVeh,fixOldFences,GDROPS,spawnDrop,dropHeld,dropTick,dropGot,pickGot,ammoCount,ammoTake,emberPieces,giveLevels,fizzCharge,ringOpen,buildBig,fenceTick,carStep,placeCar,techTick,techUse,techHeld,phoneOpen,phoneApp,phoneClose,standBoxes,standSync,standGot,netKey,myLook,lookSet,lookCols,armCodes,netArm,lookUI,bedTp,dayKillTick,isMonster,pvpHit,pvpGot,pvpTick,pvpTargets,pvpOn,formUse,formNext,get FORM(){return FORM;},set FORM(v){FORM=v;},set formCd(v){formCd=v;},demonSpawn,demonTick,dinoBrain,lanternUse,set lanternCd(v){lanternCd=v;},get demonMoon(){return demonMoon;},set demonMoon(v){demonMoon=v;},get dashT(){return dashT;},EBOLTS,blastUse,boltTick,elemSpawn,dinoSpawn,elemHit,boomArrow,setTarget:t=>{target=t;},MODLIST,MOD,modSet,modsUI,admCommand,admRun,summon,clearMobs,kindByName,luckyOpen,wandUse,axoTick,v47Gen,adminOpen,adminUI,get ME(){return ME;},genChunk,NET,netHost,netJoin,netLeave,netCommand,netGot,netApplyEdit,netSnap,chatOpen,chatSend,itemByName,get NETOUT(){return NETOUT;},get CKEEP(){return CKEEP;},cryingUse,mailUse,MAIL,gumChew,owlTick,v46Use,v46Held,vegPlant,vegGrow,vegTick,vegBreak,pocketOpen,hammockUse,sandcastleUse,v45Held,v45Use,v45Eat,STATS,GOT,BADGES,G,dailyNow,DAILY,pauseGame,get locked(){return locked;},get TOUCH(){return TOUCH;},AT,TL,slingUse,slingTick,PEBS,treehouseUse,hedgeTick,hedgeHelp,hedgeFeed,hedgePrick,v43Held,v43Eat,gardenGen,h2,villGolemTick,hitVillager,VILLAGERS,angerGolems,stepVillagers,vilDead,attack,orbUse,blendUse,chalkUse,infestBreak,v42Gen,dsensorTick,dsensorUse,pinataBurst,umbrellaTick,onBlanket,concreteTick,v41Gen,SPORES,CPOW,wishUse,stripUse,v40Drop,v40Eat,cloverUse,v40Gen,v40Use,v40Held,getClock:()=>clock,setClock:v=>{clock=v;},giftSpawn,GIFTB,giftTick,bridgeUse,launcherUse,THROWN,v39Held,vaneUse,popperUse,bubbleTick,horseArmor,horseArmorUse,v38Held,tapUse,feederUse,feederTick,duneHit,v37Gen,blowerUse,sprinklerTick,planeThrow,PLANES,conduitTick,CONDS:()=>CONDS,cbookUse,v36Held,trapUse,globeUse,SNOWF,nearestVillage,villageText,pufferTick,inPowder,powderTick,ruinGen,powderGen,v35Held,magnify,chimeTick,CHIMES:()=>CHIMES,cannonUse,cannonTick,llamaTick,llamaFeed,SPITS,v34Held,balloonThrow,WBAL,splash,speedTick,whistleUse,bigShroom,v33Held,bottleOpen,bottleGen,ballThrow,BALLS,fountainUse,FOUNTS,turtleSpawn,turtleFeed,v32Held,boomThrow,BOOMS,seedThrow,SBOMBS,seedBloom,djTick,azaleaTree,v31Gen,v31Held,ropeLadder,mirrorUse,netUse,BUTTS,buttTick,kelpBreak,kelpGen,v30Held,SMELT,pogoLand,canUse,musicBox,spearLunge,spearTick,bushTick,BUSHES:()=>BUSHES,BUSHF,v29Gen,v29Held,v29Use,MBTUNES,jetThrust,warpUse,warpTick,targetHit,dripTick,DRIPQ,v28Gen,v28Use,v28Break,skating,ARROWS,detScan,detText,DET,brushUse,blowBubbles,BUBS,bubTick,lilyPlace,lilyGen,reefGen,v27Use,v27Held,heightAt,biome,SEA,aim,TREASURES,buildCabin,startSled,stopSled,sledVel,cloudUse,cloudBrain,hatchCheck,rainbowTick,RBQ,kiteTick,v26Use,v26Held,v26Place,v26Break,v26Tick,paintBoxes,potBoxes,ARM,KINDS,zipStep,get bagOpen(){return bagOpen();},zipStart,zipDraw,ZIPL,openMystery,useJar,RAIN,v25HeldText,nearGnome,starFall,STREAKS,v25Use,v25Break,v25Place,v25Tick,trophyBoxes,hitBoat,BOATS,addBoat,placeBalloon,balloonStep,growStalk,beanTick,BEANQ,thornGen,addPed,pedSpawn,doPed,v24Use,v24Creature,v24Tick,CHESTS,give,pk,shootHook,endHook,grapPull,boardOf,doBoard,gnomeIn,gnomeFound,v23Use,v23Break,get keys(){return keys;},travel,WAILF,wailFire,wailStep,deflectFire,wailBrain,wailerSpawn,frogHunt,hornStep,blowHorn,v22Use,v22Place,v22Break,v22Tick,candleBoxes,bannerBoxes,META,skyTravel,skyIsle,get DIM(){return DIM;},get RAID(){return RAID;},setRaid:r=>{RAID=r;},raidTick,raidSpawnWave,villageNear,goreBrain,starshellBrain,shellSpawn,skyHop,heroCost,v21Use,v21Tick,stepFx,v20Use,v20Place,v20Break,v20Tick,snuffBrain,FLIES,fliesTick,standBoxes,frameBoxes,rsSwitch,fallCheck,SEATEMPLES,seaTempleIn,seaTick,spineBrain,spongeSoak,leashStep,nameMob,v19Use,v19Creature,v19Tick,stillBrain,eat,furnTick,v18Tick,removeMob,petData,save,ringBell,vaultIn,WCAGES,wcageTick,openVault,windBurst,smash,shellBrain,wolfArmor,gustBrain,furnOut,furnOf,CT,v18Use,v18Creature,hitMob,die,skyClear,iconOf,CAPS,GRI,CUT,CUTS,cutStone,grindResult,grindTake,gloomBrain,gloomSpawn,lifeCharm,v17Tick,copperUse,composterUse,cauldronUse,shearUse,obsStep,COPPERS,HOP,hopperTick,contOf,BEACONS,BEAMS,beaconTick,beaconLevel,HUSH,hushTick,listenerBrain,get keys(){return keys;},DISP,GENDISP,dispense,dispOf,SMI,smithResult,smithTake,templeIn,iglooIn,striderSpawn,CAGES,dunIn,towerIn,wellIn,cageTick,loadCross,shootCross,ANV,anvilResult,anvilTake,brushStep,banditSpawn,randBook,get mouseR(){return mouseR;},GENCH,TREASURES,pyrIn,mineIn,shipIn,findTreasure,throwTrident,TRIDS,hexMe,stepMap,RS,META,WPOW,rsTick,get POWERED(){return POWERED;},playNote,WYRM,PILLARS,skyTravel,lightSky,skyTop,launchFirework,ROCKETS,CAMP,campUse,tryBreed,glideStep,get boost(){return boost;},addXp,ENT,BREW,doEnchant,offers,drink,blockedBy,setMouseR:v=>{mouseR=v;},SIGNS,signDone,editSign,strike,RODS,enchNames,brewTick,THROWN,throwIt,buildGolem,tpNear,get DIM(){return DIM;},travel,lightPortal,PORTALS,CARTS,addCart,placeCart,MBTUNES,JUKE,useJukebox,stopMusic,FIRE,fortIn,genUnder,railConn,underSpawn,inPortal,BOATS,addBoat,mount,dismount,fishUse,reel,get BOB(){return BOB;},placeBoat,JOBS,doTrade,creatureUse,get KEEP(){return KEEP;},biome,get START(){return START;},RAIN,LIT,boom,lightTNT,shootBow,useBucket,farmUse,placeDoor,boxesOf,aabbHit,orient,DOORV,STAIRV,CROPS,setYaw:y=>{P.yaw=y;},setPitch:x=>{P.pitch=x;},SL,ARM,CRAFT,openWin,closeWin,slotClick,craftResult,renderWin,FURN,bookFill,get WIN(){return WIN;},get CUR(){return CUR;},MOBS,ARROWS,KINDS,addMob,ME,hurtMe,attack,mobAim,eat,CHESTS,useBlock,useHeld,isNight,setClock:c=>{clock=c;},GROW,growTick,digTime,RECIPES,P,get,set,heightAt,biome,villageIn,CHUNKS,start,aim,ID,BL,VILLAGERS,BITS,crack,get MODE(){return MODE;},get SEL(){return SEL;},breakIt,place,count,
  digAt:(t,s)=>{target=t;mouseL=true;setTimeout(()=>{mouseL=false;},s*1000);},setTarget:t=>{target=t;}};
})();
