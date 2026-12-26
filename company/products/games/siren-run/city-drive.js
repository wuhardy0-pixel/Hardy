// World drives are generated on demand. Each road is shared by the mesh,
// traffic, waterfront boundaries, GPS, recovery points and exploration map.
window.createWorldDrive=function({audioInit,raceCar,patrolCar,patrolSound,renderer,TEXS,canvas,vehicle,stepCar,placeCar,makeBandit,animateCrew,input,save,persist,pay,hit,sound,stop,menu,leave,travel,mission}){
const $=id=>document.getElementById(id),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),pi=Math.PI;
const catalog=[
 ['Paris','Seine promenades','iron','ring',0xf0debf,0x354556,0x92b7db,'Champ Tower|Opera Square|Left Bank|Garden Mile|Étoile Gate|Seine Gardens'],
 ['London','Thames embankment','clock','river',0xa4684b,0x484746,0x93a6b7,'Westminster Clock|King’s Dock|Borough Market|Regent Gardens|Northstar Station|Abbey Walk'],
 ['Florence','Arno valley','duomo','river',0xebbc81,0x9c452d,0x7eafd5,'Cathedral Square|Paper Court|Lily Bridge|Cypress Gardens|Bell Tower|Artisans’ Row'],
 ['Venice','Lagoon causeways','venetian','islands',0xf1b798,0xbc6440,0x80c5dc,'Lagoon Basilica|Pilot House|Glass Island|Doge’s Quay|Tide Tower|Canal Market'],
 ['Rome','Seven hills','arena','ring',0xe1bc8b,0xad6346,0x79afd6,'Grand Arena|Forum Walk|Baths|Orange Gardens|Victory Arch|Spiral Court'],
 ['Cairo','Edge of the desert','pyramid','desert',0xd6b283,0x875239,0xdcb987,'Western Pyramids|Palm Bazaar|Nile Quay|Rose Oasis|Sun Temple|Caravan Road'],
 ['Istanbul','Two shores','mosque','strait',0xd5b099,0x486970,0x9f9bd0,'Dome of Echoes|Ferry Steps|Copper Market|Cistern Park|Lantern Tower|Harbor Gate'],
 ['Vienna','Imperial boulevards','opera','ring',0xf3e1bb,0x426f69,0xbda0ae,'Opera House|Concert Hall|Music Arcade|Palace Gardens|Clock Pavilion|Ring Market'],
 ['Prague','Old town bends','gothic','river',0xd9aa84,0x573842,0xbda2c3,'Astronomical Tower|Guild Yard|Stone Bridge|Castle Park|East Spire|Bell Lane'],
 ['Tokyo','Midnight expressways','neon','metro',0x748695,0x24314b,0x091238,'Signal Tower|Bell Archive|East Terminal|Sakura Park|Shutter Crossing|Electric Alley'],
 ['Athens','Marble coast','temple','coast',0xe9e4d4,0x9c754f,0x78bfea,'Temple Hill|Witness Hall|Aegean Quay|Olive Grove|Marble Gate|Agora'],
 ['Geneva','Alpine lakeside','jet','lake',0xe6cdb4,0x4d5968,0x8ab8da,'Lake Fountain|Round Table|Marina|Alpine Garden|Council Clock|Witness Square']
];
let city=null,walker=null;
const V=(x,z)=>({x,z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function nearest(p,edges){
 let best=Infinity,res;
 for(const e of edges){
  const t=cl(((p.x-e.a.x)*e.dx+(p.z-e.a.z)*e.dz)/e.len,0,1);
  const x=e.a.x+e.dx*t*e.len,z=e.a.z+e.dz*t*e.len,d=(p.x-x)**2+(p.z-z)**2;
  if(d<best){best=d;res={x,z,t,e}}
 }
 res.d=Math.sqrt(best);return res;
}
function roads(id,type,random){
 const nodes=[],edges=[],waters=[],sites=[];
 function node(x,z){const a={x,z,links:[],id:nodes.length};nodes.push(a);return a}
 function edge(a,b,span=13){
  if(a.links.includes(b))return;
  const len=dist(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  edges.push({a,b,dx,dz,len,w:span});a.links.push(b);b.links.push(a)
 }
 const origin=node(0,0);
 const radial=type==='ring';
 let start;
 if(radial){
  const count=[12,0,0,0,10,0,0,16][id],layers=[];
  for(let i=0;i<5;i++){
   const row=[];layers.push(row);
   for(let k=0;k<count;k++){
    const a=2*pi*k/count+(i===0?0:(id===4?.155:0)*Math.sin(i*2)+.025*Math.sin(k*3+i));
    const r=(115+98*i)*(id===4?1+.08*Math.sin(k*2.4+i):1);
    const p=node(r*Math.sin(a)*(id===7?1.12:1),r*Math.cos(a));
    row.push(p);
    if(!i){if(Math.cos(a)>-.01)edge(origin,p,17)}
    else if(i===1||k%3!==1||id===7)edge(layers[i-1][k],p,k%3===0?18:12);
   }
   row.forEach((p,k)=>edge(p,row[(k+1)%count],i===1?19:13));
  }
  start=layers[0][0];
  for(const [i,k] of [[0,0],[3,2],[4,4],[3,6],[4,8],[2,9]])sites.push(layers[i][k%count]);
  if(id===0)waters.push([-78,-51]);
 }else{
  const lattice=[],rivers={river:[-2],islands:[-2,1],strait:[-2],desert:[2],metro:[-3],coast:[],lake:[]}[type]||[];
  const off=id===1?14:id===8?24:id===2?11:id===9?3:18;
  const rowCount=id===9?5:4;
  for(let j=-4;j<=4;j++){
   const row=[];lattice.push(row);
   for(let i=-rowCount;i<=rowCount;i++){
    let x=i*(id===9?89:111)+Math.sin(j*.87+id)*off*2+off*(random()-.5);
    let z=j*107+(rivers.includes(j)||rivers.includes(j-1)?0:Math.sin(i+id)*off+(random()-.5)*off);
    if(id===6)x+=j*23;
    if(id===10)z+=Math.sin(i*.8)*32;
    if(Math.abs(j)<=1&&Math.abs(i)<=1){x=i*111;z=j*107}
    row.push(!i&&!j?origin:node(x,z));
   }
  }
  const at=(i,j)=>lattice[j+4][i+rowCount];
  for(const j of rivers)waters.push([107*j+(type==='strait'?12:27),107*(j+1)-(type==='strait'?12:27)]);
  if(type==='coast')waters.push([472,1100]);
  if(type==='lake')waters.push([-1100,-465]);
  for(let j=-4;j<=4;j++)for(let i=-rowCount;i<=rowCount;i++){
   const a=at(i,j);
   if(i<rowCount)edge(a,at(i+1,j),j===0||id===9&&j%2===0?18:12);
   if(j<4&&!(j===-1&&i===0)){
    const bridge=rivers.includes(j);
    if(bridge?Math.abs(i)% (id===6?3:2)===0:(i===0||i===-rowCount||i===rowCount||random()>.19))edge(a,at(i,j+1),i===0?18:12);
    if(!bridge&&i<rowCount&&Math.abs(i)>1&&random()<(id===8?.45:.2))edge(a,at(i+1,j+1),11);
   }
  }
  start=at(0,1);
  sites.push(start,at(-3,-3),at(3,-1),at(-3,2),at(2,3),at(4,-4));
 }
 sites[0]=origin;
 if(type==='lake')waters.push([-81,-20]);
 return {nodes,edges,waters,sites,start,origin};
}
function layout(id){
 let seed=383+id*471;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return {...roads(id,catalog[id][3],rand),rand}
}
function makeCity(id,shared=false){
 const [name,sub,icon,type,stone,roof,sky,names]=catalog[id];
 const {nodes,edges,waters,sites,start,origin,rand}=layout(id);
 const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,1,.12,1800);
 const groups=new Map(),materials=new Map(),owned=new Set(),walls=[],props=[],traffic=[],lamps=[];
 const own=o=>{owned.add(o);return o};
 const cube=own(new THREE.BoxGeometry()),ball=own(new THREE.SphereGeometry(1,20,14)),cone=own(new THREE.ConeGeometry(1,1,10));
 const cyl=own(new THREE.CylinderGeometry(1,1,1,20)),tree=own(new THREE.IcosahedronGeometry(1,1));
 const arch=own(new THREE.TorusGeometry(1,.125,8,20,pi)),pyr=own(new THREE.ConeGeometry(1,1,4));
 const warm=0xffd390,cream=0xffedca,dark=0x26303b,black=0x101820,waterColor=0x257e91;
 const night=id===9;
 const dummy=new THREE.Object3D();
 function material(color,lit=false){
  if(color?.isMaterial)return color;
  const k=color+'-'+lit;
  if(!materials.has(k))materials.set(k,own(lit?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.78})));
  return materials.get(k)
 }
 function part(g,m,x,y,z,w,h,d,ry=0,rz=0,rx=0){
  m=material(m);const k=g.id+'/'+m.id;
  let group=groups.get(k);if(!group){group={g,m,rows:[]};groups.set(k,group)}
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();group.rows.push(dummy.matrix.clone())
 }
 const box=(m,...args)=>part(cube,m,...args),tube=(m,x,y,z,r,h)=>part(cyl,m,x,y,z,r,h,r);
 function wall(x,z,w,d,a=0,h=10){walls.push({x,z,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a),h})}
 function textured(file,col,rep=1){
  const src=TEXS[file+'.jpg'];
  const m=own(new THREE.MeshStandardMaterial({color:col,roughness:.89}));
  if(src){m.map=own(src.clone());m.map.repeat.set(rep,rep);m.map.needsUpdate=true}
  return m;
 }
 function surface(x,y,z,w,d,a,m,scale=10){
  const g=own(new THREE.PlaneGeometry(w,d));g.rotateX(-pi/2);
  const uv=g.attributes.uv;for(let k=0;k<4;k++)uv.setXY(k,uv.getX(k)*w/scale,uv.getY(k)*d/scale);
  const obj=new THREE.Mesh(g,m);obj.position.set(x,y,z);obj.rotation.y=a;obj.receiveShadow=true;world.add(obj);return obj;
 }
 const turf=textured(id===5?'sand':'grass',id===5?0xe6bd89:0x668c53),asphalt=textured('asphalt',0x696972),pave=textured('stone',0xd2c5ac),sea=textured('water',waterColor);
 const earth=surface(0,-.19,0,2400,2400,0,turf,25);sea.roughness=.29;
 const isWater=z=>waters.some(([a,b])=>z>a&&z<b);
 for(const [a,b] of waters)surface(0,-.11,(a+b)/2,2070,b-a,0,sea,32);
 const hemi=new THREE.HemisphereLight(0xfff8ee,0x8d8495,1.43),sun=new THREE.DirectionalLight(0xffdeac,2.15);
 world.add(hemi,sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-78,right:78,top:78,bottom:-78,near:2,far:330});sun.shadow.normalBias=.054;sun.shadow.bias=-.00035;
 world.fog=new THREE.FogExp2(0xffe1ca,.00295);
 const skyG=own(new THREE.SphereGeometry(1100,48,32)),skyM=own(new THREE.MeshBasicMaterial({side:THREE.BackSide,vertexColors:true,fog:false,toneMapped:false}));
 const skyDome=new THREE.Mesh(skyG,skyM);world.add(skyDome);
 const skyPos=skyG.attributes.position,colors=new THREE.BufferAttribute(new Float32Array(skyPos.count*3),3);
 skyG.setAttribute('color',colors);
 const glow=material(0xffdf9b,true),line=material(0xeaddbb);
 const hill=material(id===5?0xc88f50:id===11?0x8896ae:0x607668);
 for(let i=0;i<60;i++){
  const a=i*2*pi/60,x=820*Math.sin(a),z=820*Math.cos(a),h=(id===11?260:id===2||id===10?115:45)*(rand()+.6);
  if(type==='coast'&&z>400)continue;
  part(cone,hill,x,h*.27,z,138,h*1.46,150,a);
  if(id===11)part(cone,0xf4f7ff,x,h*.85,z,29,h*.31,32,a)
 }
 // Paint the sidewalks first, then asphalt above them at crossings.
 for(const e of edges){
  const {a,b,w,len,dx,dz}=e,x=(a.x+b.x)/2,z=(a.z+b.z)/2,t=Math.atan2(dx,dz);
  surface(x,-.045,z,w+6,len+6,t,pave,7);
  surface(x,.001+(a.id%5)*.0007,z,w,len+1,t,asphalt,11);
  function along(s,l){return V(a.x+l*dx+s*dz,a.z+l*dz-s*dx)}
  for(let l=12;l<len-10;l+=8){
    const p=along(0,l);box(line,p.x,.024,p.z,.16,.015,3.8,t);
  }
  for(const sign of [-1,1]){
    const p=along(sign*(w/2-.52),len/2);
    box(line,p.x,.018,p.z,.11,.014,Math.max(1,len-21),t);
    for(let l=12;l<len-10;l+=4){
      const q=along(sign*(w/2+1.6),l);
      if(isWater(q.z))box(cream,q.x,.48,q.z,.38,.99,4.05,t);
    }
    if(w>=16)for(let v=-5;v<=5;v++){
      const q=along(v*1.23,sign===1?11:len-11);
      box(line,q.x,.022,q.z,.63,.012,2.15,t)
    }
  }
 }
 for(const p of nodes){
  tube(asphalt,p.x,-.012,p.z,8.5,.04);
 }
 const places=names.split('|').map((label,i)=>({label,p:sites[i],i}));
 function monument(kind,x,z,k=1){
  const B=(m,X,Y,Z,w,h,d,r=0,t=0)=>box(m,x+X*k,Y*k,z+Z*k,w*k,h*k,d*k,r,t);
  const R=(m,X,Y,Z,r,h)=>tube(m,x+X*k,Y*k,z+Z*k,r*k,h*k);
  const cap=(m,X,Y,Z,r,h)=>part(cone,m,x+X*k,Y*k,z+Z*k,r*k,h*k,r*k);
  const orb=(m,X,Y,Z,r,h)=>part(ball,m,x+X*k,Y*k,z+Z*k,r*k,h*k,r*k);
  const archway=(m,X,Y,Z,r)=>part(arch,m,x+X*k,Y*k,z+Z*k,r*k,r*k,r*k);
  function spire(X,Z,h,r){R(cream,X,h/2,Z,r,h);R(roof,X,h*.84,Z,r*1.32,1.05);cap(roof,X,h+4,Z,r*1.13,8);R(glow,X,h+8,Z,.13,2)}
  function colonnade(W,z,y,h,count){
    for(let j=0;j<count;j++){
      const q=W*(j/(count-1)-.5);R(cream,q,y+h/2,z,.66,h);B(stone,q,y+h-.35,z,1.85,.8,1.85);B(stone,q,y+.45,z,1.94,.9,1.94)
    }
  }
  if(kind!=='jet')B(stone,0,.15,0,39,.4,31);
  if(kind==='iron'||kind==='neon'){
    const m=kind==='neon'?material(0xff5525,true):0x564035;
    for(let j=0;j<4;j++){
      const a=j*pi/2;
      for(let i=0;i<18;i++){
        const h=i*4.3,r=1.04+13*Math.pow(1-i/18,2.8);
        const beam=(u,y,w,d,tilt)=>B(m,Math.sin(a)*r+Math.cos(a)*u,y,Math.cos(a)*r-Math.sin(a)*u,w,d,.5,a,tilt);
        for(const s of [-1,1]){
          beam(s*r,h+2.1,1.1,5.6,s*.37*(1-i/18));
          beam(s*r*.7,h+2.15,.39,Math.hypot(4.3,r*.55),s*(i%2?1:-1)*Math.atan(r*.55/4.3));
        }
        if(i>2)beam(0,h,2*r,.42,0);
      }
    }
    for(const [y,w] of [[14,22],[31,12],[74,6]]){B(m,0,y,0,w,2,w);B(glow,0,y+.92,0,w+.4,.2,w+.4)}
    R(m,0,81,0,.5,14);orb(glow,0,88,0,.49,.49);
  }else if(kind==='pyramid'){
    for(const [dx,dz,h] of [[0,0,37],[-39,-14,24],[34,-20,19]]){
      part(pyr,0xe1b674,x+dx*k,h*k/2,z+dz*k,h*k*.91,h*k,h*k*.91,pi/4);
      part(pyr,0xffdf89,x+dx*k,h*k*.95,z+dz*k,h*k*.095,h*k*.101,h*k*.095,pi/4);
    }
  }else if(kind==='clock'||kind==='gothic'){
    const m=kind==='clock'?0xb69359:0x81583a;
    B(m,0,20,0,11,40,11);
    for(let y=3;y<31;y+=5){
      B(cream,0,y,0,11.5,.46,11.5);
      for(let i=-3;i<4;i+=2)B(dark,i,y+2.6,5.52,1.15,3.65,.15)
    }
    for(let i=0;i<4;i++){
      const a=i*pi/2;
      const face=(u,y,d,w,h,r=0)=>B(dark,Math.sin(a)*d+Math.cos(a)*u,y,Math.cos(a)*d-Math.sin(a)*u,w,h,.14,a,r);
      orb(glow,5.53*Math.sin(a),35,5.53*Math.cos(a),4.25,4.25);
      for(let j=0;j<12;j++){const b=j*pi/6;face(3.41*Math.sin(b),35+3.41*Math.cos(b),8.3,.26,.83,-b)}
      face(0,36.45,9.88,.31,3);face(1,35.45,9.88,.31,2.55,-1.16);
    }
    for(const y of [30,40,43])B(m,0,y,0,13,1.1,13);
    cap(roof,0,52,0,8,19);R(glow,0,62,0,.2,4);
    for(const a of [-1,1])for(const b of [-1,1])spire(a*5,b*5,43,.6);
  }else if(kind==='arena'){
    for(let j=0;j<28;j++){
      const a=j*pi/14,dx=Math.sin(a)*20,dz=Math.cos(a)*14,levels=j>3&&j<10?2:3;
      for(let i=0;i<levels;i++){
        B(stone,dx,3+i*6,dz,4.85,6,2,a);
        B(black,dx+Math.sin(a)*1.16,2+i*6,dz+Math.cos(a)*1.16,2.18,3.8,.2,a);
        R(dark,dx+Math.sin(a)*1.15,3.8+i*6,dz+Math.cos(a)*1.15,1.02,.94);
        B(cream,dx,5.7+i*6,dz,5.4,.67,2.9,a)
      }
    }
  }else if(kind==='temple'||kind==='gate'){
    for(let i=0;i<4;i++)B(cream,0,.3+i*.51,0,36-i,1,24-i);
    for(const s of [-1,1])colonnade(29,s*9,2,12,9);
    B(stone,0,14.4,0,34,2.4,23);
    for(let i=0;i<17;i++)B(cream,0,15.7+i*.25,0,34-i*2,.29,23);
  }else if(kind==='jet'||kind==='garden'){
    const high=kind==='jet';R(stone,0,.35,0,11,.9);R(waterColor,0,.85,0,10,.18);
    for(let i=0;i<22;i++){
      const a=i*2.4;
      for(let j=0;j<13;j++){
        const r=(j/12)**2*(high?4:7),y=1+Math.sin(j*.17)*(high?57+rand()*5:6);
        orb(0xd2edfa,r*Math.cos(a),y,r*Math.sin(a),high?.33:.21,high?3:.55)
      }
    }
  }else{
    const ven=kind==='venetian',church=kind==='duomo',mosque=kind==='mosque';
    const dome=(X,Y,Z,r)=>{
      R(cream,X,Y,Z,r,r*.76);orb(church?0xb74c2c:roof,X,Y+r*.33,Z,r,r*1.04);
      for(let j=0;j<12;j++){
        const a=j*pi/6;R(stone,X+Math.cos(a)*r,Y,Z+Math.sin(a)*r,.27,r*.82);
        if(church)for(let l=0;l<8;l++){const b=l*pi/16;
          orb(cream,X+Math.cos(a)*r*Math.cos(b),Y+r*(.33+1.04*Math.sin(b)),Z+Math.sin(a)*r*Math.cos(b),.18,1.09)}
      }
      R(cream,X,Y+1.5*r,Z,r*.14,r*.43);cap(roof,X,Y+1.82*r,Z,r*.22,r*.32);
      R(glow,X,Y+2*r,Z,.12,1.75);
    };
    B(stone,0,8,0,35,16,22);dome(0,19,-1,church?12:9);
    for(const y of [1,8,14.6,16])B(cream,0,y,0,36,.7,23);
    const band=church?0x286057:roof;
    for(let i=-2;i<=2;i++){
      const x=i*6;
      B(band,x,3.24,11.22,4.72,6.44,.73);B(dark,x,3,11.68,3.3,5.67,.31);
      archway(cream,x,5.88,11.88,2.27);
      B(band,x,11.66,11.37,3.18,4.3,.6);B(warm,x,11.65,11.76,2.3,3.62,.21);
      if(i!==0&&ven)dome(x,16,7,3.18)
    }
    colonnade(30,12,0,8,6);
    if(church||ven){
      for(let j=0;j<15;j++)B(cream,0,16+j*.44,11,23-j*1.5,.47,3);
      for(let j=0;j<3;j++)orb(j===1?cream:band,0,15,12.56+j*.38,3.26-j*.99,3.26-j*.99);
      B(cream,15,18,-6,5.4,36,5.4);
      for(let j=0;j<6;j++){B(band,15,6*j+4,-6,5.85,.59,5.85);B(dark,15,6*j+2,-3.2,1.6,2.9,.3)}
      cap(roof,15,39,-6,4.2,7);
    }
    if(mosque)for(const s of [-1,1])for(const t of [-1,1])spire(s*17,t*11,34,1.23);
  }
  wall(x,z,kind==='jet'?16:kind==='pyramid'?47:37,kind==='pyramid'?46:29,0,38);
 }
 const reserves=[];
 places.forEach((p,i)=>{
  let x=0,z=-47;
  if(i){
    let best=-Infinity;
    for(let l=0;l<24;l++){
      const a=l*pi/12,q=V(p.p.x+39*Math.cos(a),p.p.z+39*Math.sin(a));
      const d=nearest(q,edges).d-(isWater(q.z)?70:0);
      if(d>best){best=d;x=q.x;z=q.z}
    }
  }
  p.center=V(x,z);reserves.push({x,z,r:i?23:icon==='pyramid'?56:32});
  monument(i?['',id===10?'temple':'opera','gate','garden','clock','temple'][i]:icon,x,z,i?.52:1)
 });
 // Painted masonry, recessed windows, awnings and light maps. One atlas
 // per architectural variant is shared by all of its instanced buildings.
 const fronts=[],litWindows=[];
 function texture(draw,w=512,h=512){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=own(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
 }
 const stoneHex='#'+stone.toString(16).padStart(6,'0');
 const highrise=id===9;
 for(let v=0;v<6;v++){
  const n=highrise?8:5,rows=highrise?14:4+v%3;
  const glass=highrise||id===11&&v===2;
  const windows=[];
  const col=[stoneHex,stoneHex,id===1?'#946152':'#dcb994',id===10?'#f9f8e9':'#decdb2',id===6?'#d89169':'#efe2cb',id===1?'#cc805d':stoneHex][v];
  const map=texture((g,w,h)=>{
   g.fillStyle=glass?'#344459':col;g.fillRect(0,0,w,h);
   for(let j=0;j<12500;j++){
    g.fillStyle=j%2?'#fff4d313':'#221c1514';g.fillRect(rand()*w,rand()*h,rand()*7+1,1+rand()*3);
   }
   const H=(h-112)/rows,W=w/n;
   for(let j=0;j<rows;j++){
    const y=j*H;
    g.fillStyle='#1a140e48';g.fillRect(0,y,w,5);
    g.fillStyle='#fff5da80';g.fillRect(0,y+5,w,2);
    for(let k=0;k<n;k++){
      const ww=W*(glass?.84:.52),hh=H*(glass?.79:.62),x=W*(k+.5)-ww/2,Y=y+(H-hh)/2;
      if(id===1&&!glass){
       g.fillStyle='#37181155';
       for(let m=0;m<9;m++){g.fillRect(W*k,y+m*H/9,W,1);g.fillRect(W*k+(m%2)*17,y+m*H/9,1,H/9)}
      }
      g.fillStyle=glass?'#5f7381':'#fff5d9';g.fillRect(x-4,Y-5,ww+8,hh+11);
      const fade=g.createLinearGradient(x,Y,x,Y+hh);
      fade.addColorStop(0,'#192235');fade.addColorStop(.35,rand()>.4?'#36475a':'#506877');fade.addColorStop(1,'#131c29');
      g.fillStyle=fade;g.fillRect(x,Y,ww,hh);
      if(rand()<.46)windows.push([x,Y,ww,hh]);
      g.fillStyle=glass?'#242936':'#c8b89d';g.fillRect(x+ww*.49,Y,2,hh);g.fillRect(x,Y+hh*.37,ww,2);
      if(!glass){
       g.fillStyle='#140e0a52';g.fillRect(x-7,Y+hh+5,ww+16,6);
       if(id===2||id===4||id===8||id===3){g.fillStyle=['#20524c','#484c43','#673f2a'][v%3];for(const sx of [x-19,x+ww+4]){g.fillRect(sx,Y,15,hh);g.fillStyle='#163b3680';for(let u=4;u<hh;u+=5)g.fillRect(sx,Y+u,15,2)}}
       if(j===rows-1||id===0&&j===1){
        g.fillStyle='#14212c';g.fillRect(x-9,Y+hh-16,ww+18,3);
        for(let l=-8;l<ww+10;l+=5)g.fillRect(x+l,Y+hh-16,2,19)
       }
      }
    }
   }
   g.fillStyle='#282429';g.fillRect(0,h-113,w,113);
   for(let i=0;i<4;i++){
    const x=i*128;g.fillStyle='#8a7156';g.fillRect(x,h-92,121,90);g.fillStyle='#242d35';g.fillRect(x+5,h-86,110,83);
    g.fillStyle='#f6cf8a77';g.fillRect(x+8,h-81,103,19);
    g.fillStyle='#d5c4a3';g.fillRect(x+57,h-86,3,86);
    if(rand()<.78)windows.push([x+6,h-84,107,57])
   }
   const shops=['CAFÉ','ATELIER','ARCADE','HOTEL','MARKET','GALLERY'];
   g.fillStyle='#ffdc99';g.font='bold 18px Georgia';g.textAlign='center';g.fillText(shops[v]+'    •    '+name.toUpperCase()+'    •    '+shops[v],256,h-96);
  },512,768);
  const light=texture((g,w,h)=>{
    g.fillStyle='#000';g.fillRect(0,0,w,h);
    for(const [x,y,w,h] of windows){g.fillStyle=rand()<.25?'#b0daed':'#fbc182';g.fillRect(x+1,y+1,w-2,h-2);g.fillStyle='#231d17';g.fillRect(x+w*.49,y,2,h);g.fillRect(x,y+h*.37,w,2)}
  },512,768);
  const m=own(new THREE.MeshStandardMaterial({map,emissiveMap:light,emissive:0xffffff,roughness:glass?.24:.78}));
  litWindows.push(m);fronts.push(m)
 }
 const avenue=material(0x313640),trunk=material(0x715440),trees=[0x41643d,0x698849,0x2b5a43,0x457b50];
 const labels=['GRAND','SORA','LUNA','KAI','NIGHT','ECHO'].map((word,i)=>own(new THREE.MeshBasicMaterial({map:texture((g,w,h)=>{
  g.fillStyle=['#a81d52','#07527e','#2c234d','#12554b','#942b21','#163345'][i];g.fillRect(0,0,w,h);
  g.strokeStyle=g.fillStyle='#ffe6b2';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8);g.font='bold 40px Arial';g.textAlign='center';g.fillText(word,w/2,h*.71)
 },256,64)})));
 const cells=new Map();
 function lots(p){return Math.floor(p.x/32)+','+Math.floor(p.z/32)}
 function available(p,r){
  if(isWater(p.z)||isWater(p.z+r)||isWater(p.z-r)||reserves.some(q=>dist(q,p)<r+q.r))return false;
  const i=Math.floor(p.x/32),j=Math.floor(p.z/32);
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const other=cells.get(u+','+v);
    if(other&&other.some(q=>dist(p,q)<q.r+r-.5))return false
  }
  const near=nearest(p,edges);
  if(near.d<near.e.w/2+r+1)return false;
  const k=lots(p);if(!cells.has(k))cells.set(k,[]);cells.get(k).push({...p,r});return true;
 }
 function plant(p,h){
  const {x,z}=p;
  tube(trunk,x,h*.28,z,.19,h*.58);
  if(id===5||id===6){
   for(let j=0;j<6;j++)part(tree,0x587240,x+Math.sin(j*1.047)*1.42,h*.56,z+Math.cos(j*1.047)*1.42,.82,.39,2.4,j*1.047,0,.28);
  }else if(id===2||id===4)part(tree,0x214933,x,h*.69,z,1.01,h*.58,1.07);
  else{
    const m=trees[Math.floor(rand()*4)];
    part(tree,m,x,h*.74,z,h*.38,h*.435,h*.365);
    part(tree,m,x+1.06,h*.62,z-.62,h*.28,h*.29,h*.25)
  }
 }
 for(const e of edges){
  const {a,b,w,len,dx,dz}=e,theta=Math.atan2(dx,dz);
  const pt=(s,u)=>V(a.x+s*dz+u*dx,a.z-s*dx+u*dz);
  for(const side of [-1,1]){
   const row=side*(w*.5+14.4);
   for(let u=15;u<len-4;u+=22){
    const p=pt(row,u),{x,z}=p;
    if(dist(p,places[3].center)<63||rand()<(id===5?.28:.06)){
      if(available(p,3))plant(p,6+rand()*5);
      continue;
    }
    if(!available(p,10.85))continue;
    const v=Math.floor(rand()*6),m=fronts[v],lenB=19+rand()*2,d=15;
    const h=highrise?24+rand()*55:11+(v%3)*3+rand()*5+(id===1||id===11||id===0?4:0);
    wall(x,z,d,lenB,theta,h);
    box(m,x,h/2-.1,z,d,h+.2,lenB,theta);
    for(const y of [3.95,h-.48])box(cream,x,y,z,d+.44,.29,lenB+.43,theta);
    box(roof,x,h+.18,z,d+.83,.54,lenB+.94,theta);
    if(!highrise&&id!==5){
      part(pyr,roof,x,h+1.6,z,d*.72,3.3,lenB*.72,theta+pi/4);
      box(stone,x+2,h+2,z+1,1.09,3.84,1.22,theta);
    }else box(dark,x,h+1,z,7,1.87,6,theta);
    const front=pt(row-side*8.18,u);
    box(labels[v],front.x,3.83,front.z,.62,.96,4.7,theta);
    if(highrise){
      const neon=material([0xff2366,0x18deff,0xffb62e,0x9041ff][v%4],true);
      for(let y=7;y<h;y+=9)box(neon,x,y,z,d+.15,.18,lenB+.18,theta);
      box(neon,front.x,11.2,front.z,1,11,.71,theta);
    }else if(v%2===0){
      box([0x92383a,0x1f5353,0x355e40][v/2],front.x,3.16,front.z,2.28,.29,14,theta,side*.18)
    }
   }
   for(let u=16;u<len-11;u+=24){
    const p=pt(side*(w*.5+2.14),u);if(isWater(p.z)||nearest(p,edges).d<w*.5+.6)continue;
    if(u>20&&rand()<.67){plant(p,5+rand()*4);continue}
    tube(avenue,p.x,3.18,p.z,.083,6.37);
    tube(avenue,p.x,.55,p.z,.21,1.13);
    const q=pt(side*w*.5,u);
    box(avenue,(p.x+q.x)/2,6.29,(p.z+q.z)/2,2.63,.17,.24,theta);
    box(glow,q.x,6.16,q.z,1.12,.16,.48,theta);
   }
  }
 }
 for(let i=0;i<480;i++){
   const p=V(rand()*1030-515,rand()*1030-515);if(available(p,3))plant(p,5+rand()*7)
 }
 for(const {g,m,rows} of groups.values()){
   const obj=new THREE.InstancedMesh(g,m,rows.length);
   rows.forEach((matrix,i)=>obj.setMatrixAt(i,matrix));
   obj.castShadow=!m.isMeshBasicMaterial&&m!==asphalt&&rows.length<3400;obj.receiveShadow=!m.isMeshBasicMaterial;
   obj.computeBoundingSphere();world.add(obj);own(obj)
 }
 groups.clear();
 const roadCars=[0x933637,0xe4d8bd,0x32495e,0x363842,0x2f766b,0xd8ab40];
 for(let i=0;i<22;i++){
   const e=edges[Math.floor(rand()*edges.length)],bus=id===1&&i%4===0;
   const g=new THREE.Group();world.add(g);
   function piece(geo,m,x,y,z,w,h,d){const o=new THREE.Mesh(geo,material(m));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;g.add(o);return o}
   const col=bus?0xad2329:roadCars[i%roadCars.length];
   piece(cube,col,0,.66,0,2,.81,bus?7:4.36);
   piece(cube,0x202c3a,0,1.2,-.24,1.75,.68,bus?6.4:2.53);
   piece(cube,col,0,1.58,-.26,1.79,.13,bus?6.55:2.36);
   if(bus){piece(cube,0x233e49,0,2.2,0,1.89,.87,6.5);piece(cube,col,0,2.71,0,2,.21,7)}
   for(const s of [-1,1]){
     for(const t of [-1,1])piece(cyl,0x1b1920,s*.98,.4,t*(bus?2.52:1.4),.38,.26,.38).rotation.z=pi/2;
     piece(cube,glow,s*.68,.78,bus?3.53:2.19,.51,.16,.08);
     piece(cube,material(0xff3830,true),s*.68,.7,bus?-3.53:-2.19,.54,.16,.08)
   }
   traffic.push({g,a:e.a,b:e.b,t:rand(),speed:bus?8:11+rand()*7})
 }
 const driver=shared?{mesh:new THREE.Group()}:vehicle();
 world.add(driver.mesh);
 const shade=own(new THREE.MeshBasicMaterial({color:0x060c13,transparent:true,opacity:.55,depthWrite:false}));
 const shadow=new THREE.Mesh(own(new THREE.CircleGeometry(1,32)),shade);
 shadow.rotation.x=-pi/2;shadow.scale.set(1.38,2.91,1);world.add(shadow);
 const targetMesh=new THREE.Mesh(own(new THREE.TorusGeometry(3.1,.105,8,40)),material(0x63ffe0,true));
 targetMesh.rotation.x=pi/2;world.add(targetMesh);
 const skies=[sky,0xf99762,0x101938];
 const sunDisk=new THREE.Mesh(ball,material(0xffe4a9,true));sunDisk.scale.setScalar(24);world.add(sunDisk);
 function light(t){
   const dusk=t===1,late=t===2;
   const top=new THREE.Color(skies[t]),rim=new THREE.Color(late?0x344565:dusk?0xffcf94:0xffeddb);
   for(let i=0;i<skyPos.count;i++){
    const f=cl(skyPos.getY(i)/1100*2.72,0,1);
    const col=rim.clone().lerp(top,Math.sqrt(f));colors.setXYZ(i,col.r,col.g,col.b)
   }
   colors.needsUpdate=true;world.fog.color.copy(rim);world.fog.density=late?.0033:.00265;
   hemi.intensity=late?.85:dusk?1.33:1.62;hemi.color.setHex(late?0x839aff:0xfff6ee);
   sun.intensity=late?.68:dusk?2.19:2.43;sun.color.setHex(late?0xa7cfff:dusk?0xffaf72:0xffefd1);
   for(const m of litWindows)m.emissiveIntensity=late?2.3:dusk?.74:.11;
   sunDisk.visible=!late;sunDisk.position.set(-234,dusk?103:254,-812);sunDisk.material.fog=false;
   $('wcLight').textContent=['Day','Sunset','Night'][t]+' ◐'
 }
 const time=night?2:([2,7,8].includes(id)?1:0);light(time);
 const entry={x:start.x+([1,9].includes(id)?-3:3),z:start.z,h:Math.atan2(-start.x,-start.z)};
 const district={id,name,sub,world,cam,sun,nodes,edges,places,waters,driver,traffic,owned,shadow,skyDome,targetMesh,time,light,entry,
  labels:places.map(p=>p.label),t:0,heading:entry.h,target:places[0],walk:false,wide:false,view:0,visits:save.worldVisits?.[id]||[],walls,isWater,
  destroy(){driver.mesh.removeFromParent();walker?.removeFromParent();sun.shadow.dispose();for(const obj of owned)obj.dispose();world.clear()}};
 if(shared){
   for(const v of traffic)v.g.visible=false;
   shadow.visible=targetMesh.visible=false;
   district.wallAt=(x,z)=>walls.find(b=>Math.abs((x-b.x)*b.c-(z-b.z)*b.s)<b.w&&Math.abs((x-b.x)*b.s+(z-b.z)*b.c)<b.d);
   district.collide=(p,r,px,pz)=>{
    const hit=pushWalls(p,r,true,district),q=nearest(p,edges);
    if((isWater(p.z)&&q.d>q.e.w/2+.55)||q.d>45){
     p.x=px;p.z=pz;p.vx*=-.24;p.vz*=-.24;
    }
    return {hit,hx:p.x,hz:p.z};
   };
 }
 return district;
}
const hud=$('worldHud'),map=$('wcMap'),ctx=map.getContext('2d');
function showMenu(){
 if(party)return;
 menu(catalog.map(([city,sub],i)=>[city,sub,save.worldVisits?.[i]?.length||0,()=>open(i)]),!!city)
}
function open(i){
 $('wcRace').hidden=$('wcCut').hidden=true;$('wcFoot').hidden=false;$('wcDash').textContent='Midnight Dash';$('wcReset').textContent='Recover';
 const previous=city;
 if(previous)previous.destroy();
 else travel();
 city=makeCity(i);$('wcNotice').textContent='';
 const c=city;
 document.body.classList.add('touring');hud.hidden=false;map.classList.remove('wide');
 $('drOpen').hidden=!!mission();$('wcName').textContent=c.name;$('wcSub').textContent=c.sub;
 $('wcCities').hidden=!!mission();$('wcLeave').textContent=mission()?'Return to case':'Title';
 resetPosition(c.entry);refresh();$("wcExpand").textContent="Map";
}
function close(){
 if(party)return exitRoom();
 if(!city)return;
 stop();city.destroy();city=null;hud.hidden=true;document.body.classList.remove('touring');leave()
}
function resetPosition(p){
 const c=city,d=c.driver;
 if(c.walk)toggleWalk(true);
 Object.assign(d,{x:p.x,z:p.z,h:p.h??0,y:0,onGround:true,vx:0,vz:0,vl:0,vf:0,vy:0,slide:0,steer:0,nitro:d.spec.nitroCap,health:d.spec.hp});
 c.braking=false;c.heading=d.h;c.path=null;c.camReady=false;c.view=0;$('wcFoot').textContent='Exit car';
}
function toggleWalk(force=false){
 if(party&&!force)return;
 if(city.dash)return notice("Finish or quit the dash first");
 const c=city,d=c.driver;
 if(c.walk){
  if(!force&&dist(c.person,d)>5.5)return notice('Return to the car • blue dot');
  walker.visible=false;c.walk=false;c.heading=d.h;
  $('wcFoot').textContent='Exit car';
 }else{
  if(Math.abs(d.vf)>3){c.braking=true;notice('Stopping…');return}
  d.vx=d.vz=d.vf=0;
  if(!walker){walker=makeBandit(save.look);walker.removeFromParent()}
  c.world.add(walker);walker.visible=true;c.walk=true;
  c.person={x:d.x+2.3*Math.cos(d.h),z:d.z-2.3*Math.sin(d.h),h:d.h,vx:0,vz:0,r:.49};
  $('wcFoot').textContent='Enter car'
 }
 c.view=0;c.camReady=false;c.path=null
}
function notice(t){$('wcNotice').textContent=t;city.until=city.t+3}
function refresh(){
 const c=city;
 $('wcCount').textContent=c.visits.length+' / '+c.places.length+' found';
 $('wcGoal').textContent=c.target?c.target.label:'Explore the city';
 c.targetMesh.visible=!!c.target;
 if(c.target)c.targetMesh.position.set(c.target.p.x,.16,c.target.p.z);
 c.path=null;
}
function target(p){city.target=p;refresh()}
function mapView(){
 city.wide=!city.wide;map.classList.toggle('wide',city.wide);
 $('wcExpand').textContent=city.wide?'Close map':'Map';
 if(city.wide&&!city.dash)notice('Tap any road to set a route');
}
function pickMap(e){
 if(city.dash)return mapView();
 if(!city.wide){mapView();return}
 const b=map.getBoundingClientRect(),p=V(((e.clientX-b.left)/b.width-.5)*1260,((e.clientY-b.top)/b.height-.5)*1260);
 const closest=city.places.find(o=>dist(o.p,p)<43),q=nearest(p,city.edges);
 target(closest||{p:q.t>.5?q.e.b:q.e.a,label:'Pinned junction'});mapView()
}
function routeFrom(q,dest){
 const costs=new Map([[dest,0]]),next=new Map(),pending=[dest];
 while(pending.length){
  const p=pending.shift();
  for(const a of p.links){
    const cost=costs.get(p)+dist(p,a);
    if(cost<(costs.get(a)??Infinity)){costs.set(a,cost);next.set(a,p);pending.push(a)}
  }
 }
 const {a,b}=q.e;
 let at=dist(q,a)+costs.get(a)<dist(q,b)+costs.get(b)?a:b;
 const route=[q,at];
 while(at!==dest&&next.has(at)){at=next.get(at);route.push(at)}
 return route;
}
function paintMap(p,q){
 const c=city,W=map.width,k=c.wide?W/1260:W/390;
 const x=v=>W*.5+(v.x-(c.wide?0:p.x))*k,z=v=>W*.5+(v.z-(c.wide?0:p.z))*k;
 function path(a,b,w,col){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x(a),z(a));ctx.lineTo(x(b),z(b));ctx.stroke()}
 function dot(a,col,r){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x(a),z(a),r,0,2*pi);ctx.fill()}
 ctx.fillStyle='#0f202c';ctx.fillRect(0,0,W,W);
 for(const [a,b] of c.waters){ctx.fillStyle='#165471';ctx.fillRect(0,z(V(0,a)),W,(b-a)*k)}
 ctx.lineCap='round';
 for(const e of c.edges)path(e.a,e.b,c.wide?4:13,'#516576');
 if(c.target){
  const pts=routeFrom(q,c.target.p);
  let length=dist(p,q);
  for(let i=1;i<pts.length;i++){path(pts[i-1],pts[i],c.wide?6:10,'#56ebca');length+=dist(pts[i-1],pts[i])}
  $('wcDist').textContent=Math.round(length)+' m';dot(c.target.p,'#55ffcc',c.wide?14:20)
 }else $('wcDist').textContent='';
 for(const s of c.places){
  dot(s.p,c.visits.includes(s.i)?'#79b2be':'#ffcd69',c.wide?7:11);
  if(c.wide){
   ctx.font='bold 14px Arial';ctx.textAlign=s.p.x>225?'right':'left';ctx.fillStyle='#fff';
   ctx.fillText(s.label,x(s.p)+4,z(s.p)-12)
  }
 }
 if(party?.v?.phase==='race'){
  for(const v of c.traffic)if(v.g.visible)dot(v.g.position,'#b4c1d3',4);
  for(const m of party.v.patrols||[])dot(m,Math.floor(c.t*6)%2?'#ff304e':'#489dff',m.target===party.id?12:8)
 }
 if(party?.v?.phase==='race')for(const m of party.v.players)if(m.id!==party.id&&m.finish==null)dot(m,seatColors[m.id],10);
 if(c.walk)dot(c.driver,'#48aaff',15);
 ctx.save();ctx.translate(x(p),z(p));ctx.rotate(-p.h);ctx.scale(c.wide?.61:1, c.wide?.61:1);
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(0,24);ctx.lineTo(-15,-16);ctx.lineTo(0,-9);ctx.lineTo(15,-16);ctx.fill();ctx.restore();
 ctx.fillStyle='#cce3e9';ctx.font='bold '+(c.wide?17:35)+'px Arial';ctx.textAlign='left';ctx.fillText('N',16,c.wide?26:44);
}
function pushWalls(p,r,move,area=city){
 let impact=0;
 for(const b of area.walls){
  const X=p.x-b.x,Z=p.z-b.z;
  if(Math.abs(X)>b.w+b.d+r||Math.abs(Z)>b.w+b.d+r)continue;
  const x=X*b.c-Z*b.s,z=X*b.s+Z*b.c;
  const dx=b.w+r-Math.abs(x),dz=b.d+r-Math.abs(z);
  if(dx<=0||dz<=0)continue;
  if(!move)return true;
  const a=dx<dz?(Math.sign(x)||1):0,d=dx<dz?0:(Math.sign(z)||1);
  const nx=a*b.c+d*b.s,nz=-a*b.s+d*b.c;
  p.x+=nx*Math.min(dx,dz);p.z+=nz*Math.min(dx,dz);
  const speed=p.vx*nx+p.vz*nz;
  if(speed<0){impact=Math.max(impact,-speed);p.vx-=nx*speed*1.21;p.vz-=nz*speed*1.21}
 }
 return impact
}
// Midnight Dash uses a repeatable route per city so a previous run can race you.
// Midnight Dash rooms share the city renderer and use a server clock and gate order.
let party=null;
const room=$('dashRoom'),seatColors=['#52fff1','#ff859f','#ffdb77','#be9aff'];
catalog.forEach(([name],i)=>$('drCity').add(new Option(name,i)));
function chooseDash(){
 if(party||city?.dash)return;
 audioInit();$('drCity').value=city?.id??$('district').value;
 $('drInput').value='';$('drHeading').textContent='Midnight Dash';
 $('drChoose').hidden=false;$('drParty').hidden=true;$('drExit').textContent='Back';
 $('drError').textContent='';room.showModal()
}
function rowList(el,v){
 const rows=v.players.map((p,i)=>{
  const row=document.createElement('div'),score=document.createElement('span');
  row.style.color=seatColors[p.id];
  const place=v.phase==='lobby'?'':(i+1)+'. ';
  row.append(place+p.name+(p.id===v.id?' (you)':''));
  score.textContent=v.phase==='lobby'?(p.id===v.host?'Host':p.ready?'Ready':'Loading…'):
    p.finish!=null?p.finish.toFixed(3)+'s':v.phase==='results'?'DNF':p.gate+'/'+city.dash.gates.length;
  row.append(score);return row
 });
 el.replaceChildren(...rows)
}
function rivalCar(c,id,car){
 const group=raceCar(car,parseInt(seatColors[id].slice(1),16)),own=o=>{c.owned.add(o);return o};
 const glow=own(new THREE.MeshBasicMaterial({color:seatColors[id]}));
 group.userData.raceModel=car;
 const marker=new THREE.Mesh(own(new THREE.ConeGeometry(.45,.7,4)),glow);
 marker.rotation.x=Math.PI;marker.position.y=2.6;group.add(marker);c.world.add(group);return group
}
function moveRivals(c,dt){
 const a=party;if(a?.v?.phase!=='race')return;
 for(const p of a.v.players){
  if(p.id===a.id)continue;
  if(a.cars[p.id]&&a.cars[p.id].userData.raceModel!==p.car){
   a.cars[p.id].removeFromParent();delete a.cars[p.id]
  }
  const m=a.cars[p.id]??=rivalCar(c,p.id,p.car);
  const k=!m.userData.ready||dist(m.position,p)>22?1:1-Math.exp(-14*dt);
  m.userData.ready=true;m.position.x+=(p.x-m.position.x)*k;m.position.z+=(p.z-m.position.z)*k;
  const angle=p.h-m.rotation.y;m.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*k;
  m.visible=p.finish==null&&dist(m.position,c.driver)>2.2
 }
}
function exitRoom(error=''){
 const a=party;party=null;room.close();if(a)patrolSound(Infinity,0,false);
 if(a){
  clearTimeout(a.timer);
  if(a.token)fetch('/api/siren/dash/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:a.code,id:a.id,token:a.token}),keepalive:true}).catch(()=>{});
  document.body.classList.remove('dashParty');$('drHud').replaceChildren();
  $('wcLeave').textContent='Title';
  if(a.v)close()
 }
 if(error){chooseDash();$('drError').textContent=error}
}
// Generate the same time-indexed traffic on every client, independent of frame
// rate, tab suspension, and how long a racer explored before entering the room.
function planTraffic(c,lap){
 const r=c.dash,launch=c.nodes.reduce((a,b)=>dist(a,c.entry)<dist(b,c.entry)?a:b);
 let seed=12345+c.id*177+lap*317;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const choose=a=>a[Math.floor(random()*a.length)];
 const lane=[1,9].includes(c.id)?2.8:-2.8;
 const used=[];
 c.traffic.forEach((v,i)=>{
  // Line up cross traffic at successive gates, with the rest cruising nearby.
  const gate=r.gates[i%r.gates.length],bus=c.id===1&&i%4===0;
  const speed=bus?8:9+random()*6;
  let a,b,offset;
  for(let attempt=0;attempt<50;attempt++){
   b=attempt<12?gate:choose(c.nodes);
   a=choose(b.links);
   if(a===launch||b===launch)continue;
   offset=dist(a,b)*(.12+.7*random());
   const u=offset/dist(a,b),p=V(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u);
   if(used.every(q=>dist(p,q)>13)){used.push(p);break}
  }
  const legs=[];let start=-offset/speed;
  while(start<r.limit+3){
   const len=dist(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
   legs.push({a,b,dx,dz,len,start,end:start+len/speed,h:Math.atan2(dx,dz)});
   start+=len/speed;
   const options=b.links.filter(n=>n!==a);
   [a,b]=[b,options.length?choose(options):a]
  }
  Object.assign(v,{legs,lane,pace:speed,leg:0,last:0,bus,bump:-1});
 })
}
function trafficPose(v,t){
 while(v.leg>0&&t<v.legs[v.leg].start)v.leg--;
 while(v.leg<v.legs.length-1&&t>=v.legs[v.leg].end)v.leg++;
 const e=v.legs[v.leg],s=cl((t-e.start)*v.pace,0,e.len);
 const lane=v.lane*Math.min(1,s/10,(e.len-s)/10);
 const m=v.g;m.position.set(e.a.x+e.dx*s+e.dz*lane,0,e.a.z+e.dz*s-e.dx*lane);
 const next=v.legs[v.leg+1],delta=next?next.h-e.h:0;
 m.rotation.y=e.h+Math.atan2(Math.sin(delta),Math.cos(delta))*cl(1-(e.len-s)/7,0,1);
 m.visible=dist(m.position,city.driver)<225
}
function patrolFrame(c,dt){
 const a=party,d=c.driver,r=c.dash;
 if(!a||!r||a.v.phase!=='race')return;
 const t=r.t;
 let nearest=Infinity,focus=null;
 for(const o of a.units)if(o)o.visible=false;
 for(const cop of a.v.patrols||[]){
  const i=cop.target;
  let m=a.units[i];
  if(!m){
   m=a.units[i]=patrolCar();c.world.add(m);
   const lens=document.createElement('canvas');lens.width=lens.height=64;
   const ctx=lens.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
   g.addColorStop(0,'#fff');g.addColorStop(.22,'#ffffff88');g.addColorStop(1,'#ffffff00');
   ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
   const tex=new THREE.CanvasTexture(lens);c.owned.add(tex);
   const mat=new THREE.SpriteMaterial({map:tex,blending:THREE.AdditiveBlending,depthWrite:false});
   c.owned.add(mat);const lamp=new THREE.Sprite(mat);lamp.scale.set(3,2.2,1);m.add(lamp);
   m.userData.beacon=lamp
  }
  const lamp=m.userData.beacon,on=Math.floor(t*6)%2===0;
  lamp.position.set(on?-.4:.4,1.98,0);lamp.material.color.setHex(on?0xff2139:0x247aff);
  const pos=m.position,k=!m.userData.synced||dist(pos,cop)>12?1:1-Math.exp(-dt*15);
  m.userData.synced=true;
  pos.x+=(cop.x-pos.x)*k;pos.z+=(cop.z-pos.z)*k;
  const angle=cop.h-m.rotation.y;
  m.rotation.y+=k*Math.atan2(Math.sin(angle),Math.cos(angle));
  const gap=dist(pos,d);
  m.visible=gap>2.4&&gap<240;
  if(gap<nearest){nearest=gap;focus=m}
 }
 const red=Math.floor(t*6)%2===0;
 if(focus){
  a.light.position.copy(focus.position);a.light.position.y=2.4;
  a.light.color.setHex(red?0xff1737:0x136cff)
 }
 a.light.intensity=focus&&nearest<75?4:0;
 patrolSound(dt&&t>=0&&!a.finished?nearest:Infinity,t,red)
}
function patrolStatus(c,a,v){
 const cop=v.patrols?.find(p=>p.target===a.id);
 if(!cop)return;
 const r=c.dash,d=c.driver,gap=Math.round(dist(cop,d));
 if(cop.tags>a.tags){
  a.tags=cop.tags;d.vx*=.49;d.vz*=.49;d.nitro=0;r.combo=0;r.cool=r.t+1;
  hit(.45);notice('Tagged! Nitro drained • get moving')
 }
 const label=document.createElement('span');
 label.style.color=gap<15?'#ff817b':'#ffdc88';
 label.textContent=cop.release>v.elapsed&&cop.tags?'Patrol falling back':v.elapsed<2.5?'Police on the grid':'Police • '+gap+' m';
 $('drHud').append(label)
}

function acceptRace(a,v,delay){
 const first=!a.v,me=v.players.find(p=>p.id===v.id);
 Object.assign(a,{code:v.code,id:v.id,token:v.token,v,me});
 if(first){
  if(!city||city.id!==v.city)open(v.city);
  if(city.walk)toggleWalk(true);
  document.body.classList.add('dashParty');$('wcLeave').textContent='Leave race';
  $('drCopy').textContent='Copy code';$('drChoose').hidden=true;$('drParty').hidden=false;
  $('drExit').textContent='Leave room';$('drCode').textContent=v.code;
  a.units=[];a.light=new THREE.PointLight(0xff1438,0,14);city.world.add(a.light);
  for(const t of city.traffic)t.g.visible=false
 }
 const c=city;
 for(const [id,obj] of Object.entries(a.cars))if(!v.players.some(p=>p.id===+id)){obj.visible=false;obj.userData.ready=false}
 if(v.phase==='race'){
  if(a.lap!==v.lap){
   room.close();a.lap=v.lap;a.cross=null;
   if(c.dash)endDash(false,true);
   a.reward=0;a.finished=false;a.tags=0;
   for(const m of a.units)if(m)m.userData.synced=false;
   startDash();c.dash.best=null;c.dash.limit=v.limit;
   resetPosition({x:[-2,2,-6,6][v.id],z:c.entry.z,h:Math.PI});
   planTraffic(c,v.lap);
   for(const car of c.traffic)trafficPose(car,0);
   $('wcReset').textContent='Recover';notice('Outrun your patrol • near misses earn nitro');
   for(const obj of Object.values(a.cars))obj.userData.ready=false
  }
  a.zero=performance.now()-v.elapsed*1000-Math.min(delay/2,250);
  const r=c.dash;
  if(me.gate>r.index&&!a.finished){
   a.cross=null;
   if(me.finish==null){
    r.index=me.gate;c.driver.nitro=Math.min(dashNitro(c),c.driver.nitro+.6);nextGate(c);
    notice('Gate '+r.index+' cleared')
   }else{
    a.finished=true;c.dashProps.gate.visible=false;notice('Finished in '+me.finish.toFixed(3)+'s • waiting for friends');
    $('wcRace').textContent='FINISHED   '+me.finish.toFixed(3)+'s'
   }
  }
  rowList($('drHud'),v);patrolStatus(c,a,v)
 }else{
  const done=v.phase==='results';
  if(done&&c.dash){
   if(me.finish!=null){
    a.reward=250+c.dash.bonus+(v.players[0].id===a.id?150:0);
    pay(a.reward)
   }
   patrolSound(Infinity,0,false);a.light.intensity=0;
   endDash(false,true);$('wcNotice').textContent='';$('drHud').replaceChildren()
  }
  $('drHeading').textContent=c.name+(done?' • Results':' • Midnight Dash');
  $('drStart').hidden=v.host!==v.id;$('drStart').disabled=v.count<2||v.players.some(p=>!p.ready);
  $('drStart').textContent=done?'Rematch':'Start race';
  $('drStatus').textContent=done?(v.players[0].finish!=null?v.players[0].name+' wins!':'Time up. No finishers.'):
   v.players.length===1?'Share the code with friends. They can join from Race friends.':v.host===v.id?'Start when everyone is ready.':'Waiting for the host to start.';
  if(done&&a.reward)$('drStatus').textContent+='   •   +$'+a.reward;
  rowList($('drList'),v);if(!room.open)room.showModal()
 }
}
async function raceSync(a,op='tick'){
 if(a!==party||a.busy)return;
 clearTimeout(a.timer);a.busy=true;
 if(a.start){op='start';a.start=false}
 const d=city?.driver,begin=performance.now();
 const payload={car:save.sel,code:a.code,id:a.id,token:a.token,city:a.city,lap:a.lap,pose:a.cross||(d?[d.x,d.z,Math.atan2(Math.sin(d.h),Math.cos(d.h))]:null)};
 try{
  const res=await fetch('/api/siren/dash/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(5500)});
  const v=await res.json();if(party!==a){
   if(v.token)fetch('/api/siren/dash/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:v.code,id:v.id,token:v.token})}).catch(()=>{});
   return
  }
  if(!res.ok){
   if(res.status===409&&a.v){$('drError').textContent=v.error;return}
   return exitRoom(v.error||'Unable to join')
  }
  a.fail=0;$('drError').textContent='';
  acceptRace(a,v,performance.now()-begin)
 }catch(e){
  if(!a.v||++a.fail>=5)return exitRoom('Race connection lost. Please rejoin.');
  notice('Reconnecting…')
 }finally{
  a.busy=false;
  if(party===a)a.timer=setTimeout(()=>raceSync(a),a.start?0:a.v?.phase==='race'?75:500)
 }
}
function connectRace(op){
 if(party)return;
 const code=$('drInput').value.trim().toUpperCase();
 if(op==='join'&&code.length!==6){$('drError').textContent='Enter the six-character code.';return}
 $('drError').textContent='Connecting…';
 party={code,city:+$('drCity').value,lap:0,cars:{},fail:0};raceSync(party,op)
}
$('drTitle').onclick=$('drOpen').onclick=chooseDash;
$('drHost').onclick=()=>connectRace('host');$('drJoin').onclick=()=>connectRace('join');
$('drInput').onkeydown=e=>{if(e.key==='Enter')connectRace('join')};
$('drExit').onclick=()=>exitRoom();room.oncancel=e=>{e.preventDefault();exitRoom()};
$('drStart').onclick=()=>{if(party){party.start=true;raceSync(party)}};
$('drCopy').onclick=async()=>{try{await navigator.clipboard.writeText(party.code);$('drCopy').textContent='Copied!'}catch{$('drError').textContent='Select the code above to copy it.'}};

function dashCourse(c){
 const start=c.nodes.reduce((a,b)=>dist(a,c.entry)<dist(b,c.entry)?a:b);
 const path=[start,c.nodes[0]],used=new Set(path);
 while(path.length<11){
  const a=path.at(-2),b=path.at(-1);
  const opts=b.links.filter(p=>!used.has(p));
  if(!opts.length)break;
  const straight=p=>((p.x-b.x)*(b.x-a.x)+(p.z-b.z)*(b.z-a.z))/(dist(a,b)*dist(b,p));
  const bias=path.length%3===0?1:-.6;
  opts.sort((p,q)=>bias*(straight(q)-straight(p))||p.id-q.id);
  path.push(opts[0]);used.add(opts[0])
 }
 return path.slice(1).filter((_,i)=>i%2===0||i===path.length-2)
}
function dashProps(c){
 const gate=new THREE.Group(),ghost=new THREE.Group();
 const own=o=>{c.owned.add(o);return o};
 const cube=own(new THREE.BoxGeometry());
 const light=own(new THREE.MeshBasicMaterial({color:0x59ffcf}));
 const mist=own(new THREE.MeshBasicMaterial({color:0x40ffd2,transparent:true,opacity:.12,depthWrite:false}));
 const echo=own(new THREE.MeshBasicMaterial({color:0xce9aff,transparent:true,opacity:.46,depthWrite:false}));
 function part(group,m,x,y,z,w,h,l){
  const obj=new THREE.Mesh(cube,m);obj.position.set(x,y,z);obj.scale.set(w,h,l);group.add(obj);return obj
 }
 for(const s of [-1,1]){
  part(gate,light,6*s,2,0,.16,4,.2);
  part(gate,mist,6*s,2,0,.68,4,.7);
  part(gate,light,s*.7,5,0,1.64,.24,.24).rotation.z=s*.55;
  part(ghost,echo,s*.94,.46,0,.2,.32,4.3)
 }
 part(gate,mist,0,2,0,12,4,.08);part(gate,light,0,4,0,12,.14,.2);
 part(ghost,echo,0,.68,0,1.96,.59,4.3);part(ghost,echo,0,1.1,-.2,1.57,.57,2.16);
 c.world.add(gate,ghost);return {gate,ghost,light}
}
function nextGate(c){
 const r=c.dash,p=r.gates[r.index],a=r.gates[r.index-1]||c.entry;
 const {gate,light}=c.dashProps;
 gate.visible=true;gate.position.set(p.x,0,p.z);gate.rotation.y=Math.atan2(p.x-a.x,p.z-a.z);
 light.color.setHex(r.index===r.gates.length-1?0xffcd56:0x59ffcf);
 target({p,label:r.index===r.gates.length-1?'Finish line':'Gate '+(r.index+1)+' / '+r.gates.length})
}
function startDash(){
 const c=city;if(c.dash)return endDash(false,true);
 if(c.wide)mapView();
 resetPosition(c.entry);
 c.dashProps??=dashProps(c);
 const gates=dashCourse(c),best=save.dashTimes?.[c.id];
 const limit=Math.ceil(12+gates.reduce((n,p,i)=>n+dist(p,gates[i-1]||c.entry),0)/13);
 c.dash={gates,index:0,t:-3,limit,cool:0,bonus:0,combo:0,drift:0,track:[],best,prev:c.target,weather:c.time,passed:new Set()};
 c.time=2;c.light(2);nextGate(c);
 $('drOpen').hidden=true;$('wcDash').textContent='Quit dash';$('wcFoot').hidden=true;
 $('wcNotice').textContent='Beat the clock • drift or pass close for nitro';c.until=c.t+3;
 $('wcReset').textContent='Restart';$('wcRace').hidden=false;raceHud(c)
}
function raceHud(c){
 const r=c.dash;
 if(r.t>=0){
  const p=r.gates[r.index];
  const angle=Math.atan2(p.x-c.driver.x,p.z-c.driver.z)-c.driver.h;
  const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
  const arrow=Math.abs(turn)>2.5?'↶':Math.abs(turn)<.42?'↑':turn>0?'←':'→';
  const label=arrow+' '+(r.index===r.gates.length-1?'Finish line':'Gate '+(r.index+1)+' / '+r.gates.length);
  if($('wcGoal').textContent!==label)$('wcGoal').textContent=label
 }
 $('wcRace').textContent=r.t<0?'GET READY   '+Math.ceil(-r.t):
  (r.limit-r.t).toFixed(1)+'s left  ·  '+r.combo+'×  ·  $'+(250+r.bonus)+(r.best?'  ·  Best '+r.best.time+'s':'');
 $('wcCut').hidden=!!party||!(r.combo>=2&&r.index<r.gates.length-1)
}
function endDash(won,quit=false){
 const c=city,r=c.dash;if(!r)return;
 $('drOpen').hidden=!!mission();c.dash=null;c.dashProps.gate.visible=c.dashProps.ghost.visible=false;
 c.time=r.weather;c.light(c.time);
 $('wcRace').hidden=$('wcCut').hidden=true;$('wcFoot').hidden=false;$('wcDash').textContent='Race again';
 $('wcReset').textContent='Recover';target(r.prev);
 if(won){
  const time=+r.t.toFixed(2),record=!r.best||time<r.best.time;
  if(record){save.dashTimes??={};save.dashTimes[c.id]={time,track:r.track}}
  const prize=250+r.bonus+(record?150:0);pay(prize);
  notice((record?'New best! ':'Finish • ')+time+'s  •  +$'+prize+'  •  Race your ghost')
 }else notice(quit?'Back to exploring':'Time up • try again with B');
 c.until=c.t+5
}
function dashNitro(c){return c.driver.spec.nitroCap}
function dashSkill(c,label){
 const r=c.dash;if(r.t<r.cool)return;
 r.cool=r.t+1;r.combo=Math.min(5,r.combo+1);r.bonus+=20*r.combo;
 c.driver.nitro=Math.min(dashNitro(c),c.driver.nitro+1);
 notice(label+'  '+r.combo+'×  •  +$'+20*r.combo+'  •  Nitro')
}
function shortcut(){
 if(party)return;
 const c=city,r=c.dash;
 if(!r||r.combo<2||r.index>=r.gates.length-1)return;
 r.combo=0;r.index++;nextGate(c);notice('Shortcut • one gate skipped!')
}
function raceStep(c,dt,crash,close){
 const r=c.dash,d=c.driver;
 if(crash){r.combo=0;r.drift=0;r.cool=r.t+1}
 else{
  if(close&&r.t>=r.cool&&!r.passed.has(close)){r.passed.add(close);dashSkill(c,'Near miss')}
  if(d.vf>9&&Math.abs(d.vl)>3)r.drift+=dt;else r.drift=0;
  if(r.drift>.48){r.drift=0;dashSkill(c,'Drift')}
 }
 // Flat [x,z,heading] samples at 5 Hz. Interpolate across the heading seam.
 if(party){
  raceHud(c);
  if(!party.cross&&dist(d,r.gates[r.index])<9){party.cross=[d.x,d.z,d.h];raceSync(party)}
  return
 }
 if(r.t*5>=r.track.length/3)r.track.push(+d.x.toFixed(1),+d.z.toFixed(1),+d.h.toFixed(3));
 const samples=r.best?.track,i=Math.floor(r.t*5)*3,k=r.t*5%1,g=c.dashProps.ghost;
 g.visible=!!samples&&i+5<samples.length;
 if(g.visible){
  const mix=j=>samples[i+j]*(1-k)+samples[i+j+3]*k;
  g.position.set(mix(0),.04,mix(1));const a=samples[i+5]-samples[i+2];
  g.rotation.y=samples[i+2]+Math.atan2(Math.sin(a),Math.cos(a))*k;
  g.visible=dist(g.position,d)>2.8
 }
 raceHud(c);
 if(r.t>=r.limit)return endDash(false);
 if(dist(d,r.gates[r.index])<9){
  if(++r.index===r.gates.length)return endDash(true);
  d.nitro=Math.min(dashNitro(c),d.nitro+.6);nextGate(c);
  notice('Gate '+r.index+' cleared • nitro restored');c.until=c.t+1.2
 }
}

function step(dt){
 const c=city,d=c.driver,p=c.walk?c.person:d,inp=input(),before=V(p.x,p.z);
 let crash=false,close=null;
 if(room.open||party&&!c.dash)return;
 if(c.dash){
  if(party){
   if(party.me.finish!=null)return;
   c.dash.t=(performance.now()-party.zero)/1000;
   if(c.dash.t>=c.dash.limit){$('wcRace').textContent='Time up';return}
  }else c.dash.t+=dt;
  if(c.dash.t<0){raceHud(c);return}
 }
 if(c.walk){
   p.h-=inp.steer*dt*2.48;const speed=(+!!inp.gas-+!!inp.brake)*(inp.nitro?8:4.6);
   p.vx=Math.sin(p.h)*speed;p.vz=Math.cos(p.h)*speed;p.x+=dt*p.vx;p.z+=dt*p.vz;
   c.stride=(c.stride||0)+dt*speed*2.1;
   animateCrew(walker,c.t,speed?Math.sin(c.stride):0);
 }else{
   if(c.braking){inp.brake=true;inp.gas=false}
   stepCar(d,inp,d.spec,dt);
   d.nitro=cl(d.nitro+dt*(d.nitroOn?-1:d.spec.nitroRegen),0,d.spec.nitroCap);
   if(c.braking&&Math.abs(d.vf)<2){c.braking=false;toggleWalk();return}
 }
 const impact=pushWalls(p,c.walk?.44:1.67,true);
 crash=impact>7;
 if(!c.walk&&impact>7)hit(Math.min(1,impact/32));
 const q=nearest(p,c.edges);
 if(c.isWater(p.z)&&q.d>q.e.w*.5+.51||q.d>64){
  p.x=before.x;p.z=before.z;p.vx*=-.27;p.vz*=-.27;
 }else if(q.d>q.e.w/2+2&&!c.walk){
   p.vx*=1-dt*1.82;p.vz*=1-dt*1.82
 }
 for(const v of c.traffic){
  if(party){
   const t=c.dash.t;
   trafficPose(v,t);
   if(!v.g.visible)continue;
   const pos=v.g.position,h=v.g.rotation.y,fx=Math.sin(h),fz=Math.cos(h);
   const along=cl((p.x-pos.x)*fx+(p.z-pos.z)*fz,v.bus?-2.4:-1,v.bus?2.4:1);
   const dx=p.x-pos.x-along*fx,dz=p.z-pos.z-along*fz,dd=Math.hypot(dx,dz);
   if(dd<2.65){
    crash=true;
    if(t>v.bump){
     v.bump=t+.85;
     const nx=dx/(dd||1),nz=dz/(dd||1),dot=(d.vx-v.pace*fx)*nx+(d.vz-v.pace*fz)*nz;
     const push=cl(-dot*.6,2,16);
     d.vx=d.vx*.58+push*nx;d.vz=d.vz*.58+push*nz;
     hit(.34);notice('Traffic hit • streak lost')
    }
   }else if(t>v.bump&&d.vf>12&&dd<5.2&&v.last>0&&v.last<dd)close=v;
   v.last=dd;continue
  }
  const m=v.g,dd=dist(m.position,p);
  if(c.dash&&m.visible&&d.vf>12&&dd>=3.55&&dd<5.8&&v.last>0&&v.last<dd)close=v;
  v.last=dd;
  if(!c.walk&&dd<3.55&&m.visible){
    crash=true;
    const nx=(p.x-m.position.x)/(dd||1),nz=(p.z-m.position.z)/(dd||1);
    const dot=p.vx*nx+p.vz*nz;
    if(dot<0){p.vx-=1.17*dot*nx;p.vz-=1.17*dot*nz;if(dot<-7)hit(.34)}
  }
  if(dd<7&&dd>2&&((p.x-m.position.x)*(v.b.x-v.a.x)+(p.z-m.position.z)*(v.b.z-v.a.z))>0)continue;
  v.t+=dt*v.speed/dist(v.a,v.b);
  if(v.t>=1){
    const old=v.a;v.a=v.b;
    const opts=v.a.links.filter(n=>n!==old);
    v.b=opts[Math.floor(Math.random()*opts.length)]||old;v.t=0
  }
  const angle=Math.atan2(v.b.x-v.a.x,v.b.z-v.a.z),s=(c.id===1||c.id===9?1:-1)*2.83;
  m.position.set(v.a.x+(v.b.x-v.a.x)*v.t+s*Math.cos(angle),0,v.a.z+(v.b.z-v.a.z)*v.t-s*Math.sin(angle));
  m.rotation.y=angle;m.visible=dist(m.position,p)<225
 }
 if(c.dash)return raceStep(c,dt,crash,close);
 for(const a of c.places)if(dist(a.p,p)<11){
  if(!c.visits.includes(a.i)){
    c.visits.push(a.i);save.worldVisits??={};save.worldVisits[c.id]=c.visits;
    const amount=c.visits.length===6?400:75;pay(amount);
    notice(a.label+'  •  +$'+amount);refresh()
  }
  if(c.target===a)target(c.places.find(b=>!c.visits.includes(b.i))||null)
 }
 if(c.target&&c.target.i==null&&dist(c.target.p,p)<10){notice('Destination reached');target(null)}
}
function draw(dt){
 const c=city;if(!c)return;
 const n=Math.ceil(dt/.016);
 for(let i=0;i<n;i++){c.t+=dt/n;step(dt/n)}
 const d=c.driver,p=c.walk?c.person:d,cam=c.cam;
 const speed=Math.hypot(p.vx,p.vz),q=nearest(p,c.edges);
 placeCar(d,dt);c.shadow.position.set(d.x,.045,d.z);c.shadow.rotation.order='YXZ';c.shadow.rotation.y=d.h;
 if(c.walk){walker.position.set(p.x,.04,p.z);walker.rotation.y=p.h}
 c.heading+=Math.atan2(Math.sin(p.h-c.heading),Math.cos(p.h-c.heading))*(1-Math.exp(-dt*8));
 const fx=Math.sin(c.heading),fz=Math.cos(c.heading);
 const threat=party?.v?.patrols?.find(u=>u.target===party.id);
 const pull=threat&&c.view===0?cl((17-dist(threat,d))/10,0,1):0;
 c.pull=(c.pull||0)+(pull-(c.pull||0))*(1-Math.exp(-dt*5));
 const wide=c.view===0?c.pull:0;
 const far=c.view===1?13:c.walk?4.45:7.8+speed*.065+wide*5;
 let arm=c.view===2?0:far;
 for(let l=.5;l<arm;l+=.5)if(pushWalls(V(p.x-fx*l,p.z-fz*l),.6,false)){arm=l-.4;break}
 if(c.walk)walker.visible=arm>1.45;
 const height=c.view===2?(c.walk?1.9:1.68):c.view===1?7.2:c.walk?2.66:3.2+speed*.018+wide*4.7;
 const front=c.view===2&&!c.walk?1.27:0;
 cam.position.set(p.x+fx*(front-arm),height,p.z+fz*(front-arm));
 const lead=9-wide*6;
 cam.lookAt(p.x+fx*lead,c.view===1?.8:c.walk?1.5:1.23,p.z+fz*lead);
 cam.aspect=innerWidth/innerHeight;cam.fov=(cam.aspect<1?83:63)+speed*.23+(d.nitroOn?5:0);cam.updateProjectionMatrix();
 c.skyDome.position.copy(cam.position);
 c.sun.position.set(p.x-57,c.time===1?53:109,p.z-68);c.sun.target.position.set(p.x,0,p.z);
 c.targetMesh.position.y=.16+.07*Math.sin(c.t*3);
 if(party){moveRivals(c,dt);patrolFrame(c,dt)}
 renderer.render(c.world,cam);
 if(!c.mapAt||c.t>c.mapAt){paintMap(p,q);c.mapAt=c.t+.085}
 $('wcSpeed').textContent=c.walk?'ON FOOT':Math.round(speed*3.6)+' km/h';$('wcBoost').style.width=(100*d.nitro/d.spec.nitroCap)+'%';
 if(c.t>c.until)$('wcNotice').textContent='';
 sound(dt>0&&!c.walk?speed:-1)
}
function reset(){
 if(party&&(!city.dash||party.me.finish!=null||city.dash.t<0))return;
 if(city.dash&&!party){endDash(false,true);return startDash()}
 const d=city.driver,q=nearest(city.walk?city.person:d,city.edges);
 resetPosition({x:q.x,z:q.z,h:Math.atan2(q.e.dx,q.e.dz)});city.braking=false;
}
function lightCycle(){if(city.dash)return notice("Midnight Dash • night only");const c=city;c.time=(c.time+1)%3;c.light(c.time)}
function view(){city.view=(city.view+1)%3}
function keypress(k){
 if(room.open){if(k==='escape')exitRoom();return}
 if(party&&['b','g','l','enter','escape'].includes(k))return;
 if(k==='b')startDash();
 if(k==='g')shortcut();
 if(k==='enter')toggleWalk();
 if(k==='v')view();
 if(k==='m')mapView();
 if(k==='r')reset();
 if(k==='l')lightCycle();
 if(k==='escape'){if(city.wide)mapView();else if(mission())close();else showMenu()}
}
$('wcLight').onclick=lightCycle;$('wcReset').onclick=reset;$('wcFoot').onclick=()=>toggleWalk();
$('wcView').onclick=view;$('wcExpand').onclick=mapView;map.onclick=pickMap;
$('wcCities').onclick=showMenu;$('wcLeave').onclick=close;$('wcStart').onclick=showMenu;
$('wcDash').onclick=startDash;$('wcCut').onclick=shortcut;
$('wcGoal').onclick=()=>{
 if(party)return notice('Stay 7 m clear of your patrol • drift or pass close for nitro');
 if(city.dash)return notice('Drift or pass close twice • G skips a gate');
 const c=city;target(c.places[((c.target?.i??-1)+1)%c.places.length])
};
return {layout,names:catalog.map(a=>a[0]),build:id=>makeCity(id,true),draw,open,close,showMenu,keypress,get current(){return city}};
};
