// Run with Playwright and Chrome installed. Arguments: offline game HTML and output directory.
const {chromium}=require('playwright'), fs=require('fs'), path=require('path');
const {pathToFileURL}=require('url');
(async()=>{
 const [, , file,out]=process.argv;
 fs.mkdirSync(out,{recursive:true});
 const test=path.resolve(out,'review.html');
 fs.writeFileSync(test,fs.readFileSync(file,'utf8').replace('FOOT = got;', 'FOOT = got; window.createPlayer = makeModelHuman;window.kits=[new Team(HARDY_DEF,1,true),new Team(D1_CLUBS[1],-1,false)];'));
 const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-gpu']});
 try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e.message));
  page.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(-500))});
  await page.goto(pathToFileURL(test).href);
  await page.waitForFunction(()=>window.createPlayer!==undefined,null,{timeout:15000});
  await page.evaluate(async()=>{
   const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(23,1,.02,10);
   const r=new THREE.WebGLRenderer({antialias:true});
   r.setSize(560,560);r.setClearColor(0x374658);
   scene.add(new THREE.HemisphereLight(0xfffafa,0xc5ceea,1.52));
   for(const [x,y,z,l] of [[-2,3,4,2.1],[2,1,-2,2.3]]){
    const light=new THREE.DirectionalLight(0xffffff,l);light.position.set(x,y,z);scene.add(light);
   }
   const kit=c=>new THREE.MeshStandardMaterial({color:c});
   const roster=[0,16,9,11].map((i,j)=>{
    const c=i<11?0xbe1c21:0x087560;
    const t=kits[+(i>=11)];
    const h=createPlayer(j>1?t.keeperMat:t.kitMat,t.shortsMat,t.sockMat,[2,19,23,2][j],t.def.color,{name:['Traore','Adeyemi','Whitfield','Eriksen'][j],barber:i,seed:518+i},j>1);
    h.act.idle.setEffectiveWeight(0);h.act.jog.setEffectiveWeight(1);h.act.jog.time=0;h.mixer.update(.13);
    return h.group;
   });
   window.capture=(i)=>{
    const group=roster[i];scene.add(group);
    const sheet=document.createElement('canvas');sheet.width=1560;sheet.height=520;
    const ctx=sheet.getContext('2d');
    [0,.76,Math.PI].forEach((a,j)=>{
     group.rotation.y=a;cam.position.set(0,1.36,2.44);cam.lookAt(0,1.36,0);r.render(scene,cam);
     ctx.drawImage(r.domElement,520*j,0,520,520);
    });
    scene.remove(group);
    return sheet.toDataURL('image/jpeg',.95).split(',')[1];
   };
   await new Promise(resolve=>setTimeout(resolve,850));
  });
  for(let i=0;i<4;i++)fs.writeFileSync(path.join(out,i+'.jpg'),Buffer.from(await page.evaluate(i=>capture(i),i),'base64'));
 }finally{await browser.close();fs.unlinkSync(test)}
})().catch(e=>{console.error(e);process.exitCode=1});
