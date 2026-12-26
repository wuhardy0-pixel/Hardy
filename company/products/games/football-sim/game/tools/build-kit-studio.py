"""Create the standalone kit viewer from the bundled game."""
from pathlib import Path
import sys
html = Path(sys.argv[1]).read_text()
studio = """
function startStudio(){
 const stage=document.createElement('main');
 stage.id='kits';
 stage.innerHTML='<style>#kits{position:fixed;inset:0;z-index:2147483647;background:radial-gradient(ellipse at 50% 35%,#41546b,#101b2b 70%,#070e18);color:white;font:16px system-ui;text-align:center}#kits canvas{position:absolute;inset:0;touch-action:none;cursor:grab}#kits nav,#kits header{position:absolute;left:0;right:0;z-index:2}#kits header{top:3vh;font-weight:700;letter-spacing:.15em;color:#ffda8b}#kits nav{bottom:3vh}#kits button,#kits select{background:#172234;color:white;font:600 14px system-ui;border:1px solid #859ab6;border-radius:8px;padding:10px 14px;margin:3px;cursor:pointer;text-transform:none}#kits select{background:#1752bb}#kits p{font-size:12px;color:#ccdbed;margin:6px}</style><header>FOOTBALL SIM　 /　 KIT ROOM</header><nav><select aria-label="Kit"><option>Hardy FC • Traore</option><option>Port Meridian • Adeyemi</option><option>Hardy FC • Keeper</option><option>Port Meridian • Keeper</option></select><button>Pause</button><button>Front</button><button>Back</button><button>Rotate</button><p>Drag to turn the player</p></nav>';
 document.body.append(stage);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(25,1,.05,10);
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true});
 stage.append(r.domElement);
 function resize(){
   r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(innerWidth,innerHeight);
   camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
   camera.position.set(0,1.37,Math.max(3.05,1.68/camera.aspect)); camera.lookAt(0,1.37,0);
 }
 resize();window.addEventListener('resize',resize);
 scene.add(new THREE.HemisphereLight(0xfffafa,0xc5ceea,1.52));
 for(const [x,y,z,l] of [[-2,3,4,2.1],[2,1,-2,2.3]]){
   const light=new THREE.DirectionalLight(0xffffff,l);light.position.set(x,y,z);scene.add(light);
 }
 const clubs=[new Team(HARDY_DEF,1,true),new Team(D1_CLUBS[1],-1,false)];
 const roster=[0,16,9,11].map((slot,i)=>{
   const club=clubs[i%2];
   const player=makeModelHuman(i>1?club.keeperMat:club.kitMat,club.shortsMat,club.sockMat,[2,19,23,2][i],club.def.color,{name:['Traore','Adeyemi','Whitfield','Eriksen'][i],barber:slot,seed:518+slot},i>1);
   player.act.idle.setEffectiveWeight(0);player.act.jog.setEffectiveWeight(1);return player;
 });
 const select=stage.querySelector('select'),buttons=stage.querySelectorAll('button');
 let player=roster[0],angle=0,spin=false,run=true,drag=null;
 scene.add(player.group);
 select.onchange=()=>{scene.remove(player.group);player=roster[select.selectedIndex];scene.add(player.group)};
 buttons[0].onclick=()=>{run=!run;buttons[0].textContent=run?'Pause':'Run'};
 buttons[1].onclick=()=>{angle=0;spin=false};
 buttons[2].onclick=()=>{angle=Math.PI;spin=false};
 buttons[3].onclick=()=>{spin=!spin};
 r.domElement.onpointerdown=e=>{spin=false;drag=e.clientX;r.domElement.setPointerCapture(e.pointerId)};
 r.domElement.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.012;drag=e.clientX}};
 r.domElement.onpointerup=r.domElement.onpointercancel=()=>drag=null;
 const time=new THREE.Clock();
 r.setAnimationLoop(()=>{
   const dt=Math.min(.05,time.getDelta());
   if(run){player.mixer.update(dt);player.motion.x+=dt*7;player.motion.y=.65}
   if(spin)angle+=dt*.7;
   player.group.rotation.y=angle;r.render(scene,camera);
 });
}
"""
html=html.replace('FOOT = got; upgradeHumans();','FOOT = got; startStudio();')
html=html.replace('(function loadFootballers() {',studio+'\n(function loadFootballers() {').replace('\nrequestAnimationFrame(frame);','\n')
Path(sys.argv[2]).write_text(html)
