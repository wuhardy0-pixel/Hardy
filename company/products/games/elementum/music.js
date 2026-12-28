// ---------------- music (2026-11-25, Barbara: "add music"). Made by the game itself, note by note, so it's our own tune (no files, no licences).
// It follows where you are: a bright tune in town by day, a calmer one out in the wilds, a soft slow one at night, and a fast one with
// drums when monsters are close or you're in the arena. The tunes fade into each other. 🎵 turns only the music off (remembered on this
// device); 🔊/🔇 still silences everything. Each player hears their own music, like in any game: it follows where *you* are.
// 2026-11-26: the town and wild tunes change with the season (winter bells and sleigh bells, spring birds, summer drum, autumn minor), and on
// holidays the town plays a festive tune with bells.
// 2026-12-28 Barbara picked a real song for Elementum: "Epic Theme" by AtlasAudio (Pixabay, free for commercial use, no credit needed).
// It plays while you explore — in town, in the wilds and at night. Fights and holidays keep their own made-up tunes.
(()=>{
const SONG_URL=new URL("music/epic-theme.mp3",document.currentScript&&document.currentScript.src||location.href).href,SONG_MOODS={town:1,wild:1,night:1},SONGV=.34;
let songEl=null,songG=null;
const NOTE=n=>440*Math.pow(2,(n-69)/12);
// each mood: speed, chords (as note numbers of the root, 4 beats each), a scale the tune picks from, and how it's played
const MOODS={
  town:{bpm:104,chords:[[60,"M"],[67,"M"],[69,"m"],[65,"M"],[60,"M"],[65,"M"],[67,"M"],[60,"M"]],scale:[0,2,4,5,7,9,11],kpc:0,key:72,lead:"triangle",arp:true,vol:1,seed:11},
  wild:{bpm:84,chords:[[62,"m"],[60,"M"],[58,"M"],[60,"M"],[62,"m"],[65,"M"],[60,"M"],[62,"m"]],scale:[0,3,5,7,10],kpc:2,key:74,lead:"sine",arp:false,vol:.9,seed:23},
  night:{bpm:64,chords:[[57,"m"],[53,"M"],[55,"M"],[52,"m"],[57,"m"],[50,"m"],[52,"M"],[57,"m"]],scale:[0,2,3,7,8],kpc:9,key:69,lead:"sine",arp:false,vol:.75,sparse:true,seed:37},
  fight:{bpm:138,chords:[[57,"m"],[57,"m"],[53,"M"],[55,"M"],[57,"m"],[60,"M"],[55,"M"],[52,"M"]],scale:[0,2,3,5,7,8,10],kpc:9,key:69,lead:"sawtooth",arp:true,drums:true,vol:.85,seed:51},
  // holidays (2026-11-26): a festive tune with bells in town
  fest:{bpm:126,chords:[[60,"M"],[65,"M"],[67,"M"],[60,"M"],[69,"m"],[65,"M"],[67,"M"],[60,"M"]],scale:[0,2,4,7,9],kpc:0,key:72,lead:"bell",arp:true,vol:1,seed:777,sleigh:true,clap:true},
};
const TRI={M:[0,4,7],m:[0,3,7]};
// one fixed tune per mood and season (the same every time, so you get to know it): 8 bars × 8 eighth notes
function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function genTune(M){const R=rng(M.seed),tune=[];let d=2;
  for(let b=0;b<8;b++){const root=M.chords[b][0]%12,bar=[];
    for(let e=0;e<8;e++){const rest=M.sparse?(e%2||R()<.35):(R()<(e%2?.45:.12));if(rest){bar.push(null);continue;}
      d=Math.max(0,Math.min(M.scale.length*2-1,d+[-2,-1,-1,0,1,1,2][Math.floor(R()*7)]));
      if(e===0){const tones=TRI[M.chords[b][1]].map(t=>(root+t)%12);let best=d,bd=99;for(let q=0;q<M.scale.length*2;q++){const pc=(M.scale[q%M.scale.length]+M.kpc)%12;if(tones.includes(pc)&&Math.abs(q-d)<bd){bd=Math.abs(q-d);best=q;}}d=best;}
      bar.push(d);}
    tune.push(bar);}return tune;}
// the seasons (2026-11-26, Barbara: "songs like that theme"): each season has its own version of the town and wild tunes —
// winter: slow, with bells and sleigh bells; spring: light and quick, birds; summer: bright, with a hand drum; autumn: soft and a little sad (minor).
const SEAS={winter:{seed:100,bpm:.9,lead:"bell",sleigh:true,town:{scale:[0,2,4,7,9]}},spring:{seed:200,bpm:1.05,lead:"triangle",chirp:true,wild:{scale:[0,2,3,5,7,10]}},
  summer:{seed:0,bpm:1.08,drum:true},autumn:{seed:300,bpm:.9,lead:"sine",town:{chords:[[57,"m"],[53,"M"],[60,"M"],[55,"M"],[57,"m"],[62,"m"],[64,"M"],[57,"m"]],scale:[0,2,3,5,7,8,10],kpc:9,key:69}}};
const VAR={};
function variant(k,season){const key=k+":"+season;if(VAR[key])return VAR[key];const M=MOODS[k],S=(k==="town"||k==="wild")&&SEAS[season];
  const V=Object.assign({},M);if(S){Object.assign(V,S[k]||{});V.seed=M.seed+S.seed;V.bpm=M.bpm*S.bpm;if(S.lead)V.lead=S.lead;V.sleigh=S.sleigh&&k==="town";V.chirp=S.chirp;V.drum=S.drum&&k==="town";}
  V.tune=genTune(V);return VAR[key]=V;}
const season=()=>{try{return window.__world.season();}catch(e){return "summer";}};
let A=null,out=null,mood=null,next=0,step=0,on=true,cur={},timer=0;
try{on=localStorage.getItem("elementum.music")!=="0";}catch(e){}
function ctx(){if(A)return A;try{A=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}out=A.createGain();out.gain.value=on?.11:0;
  const lp=A.createBiquadFilter();lp.type="lowpass";lp.frequency.value=5200;out.connect(lp);lp.connect(A.destination);
  for(const k in MOODS){const g=A.createGain();g.gain.value=0;g.connect(out);cur[k]=g;}
  songG=A.createGain();songG.gain.value=0;songG.connect(A.destination);songEl=new Audio(SONG_URL);songEl.loop=true;songEl.preload="auto";try{A.createMediaElementSource(songEl).connect(songG);}catch(e){}
  return A;}
function tone(bus,type,f,t,len,v,att=.01,cut=0){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.value=f;let last=o;
  if(cut){const lp=A.createBiquadFilter();lp.type="lowpass";lp.frequency.value=cut;o.connect(lp);last=lp;}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0005,t+len);last.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.05);}
let noise=null;function hit(bus,t,kind){if(kind==="kick"){const o=A.createOscillator(),g=A.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.15);g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.25);return;}
  if(!noise){noise=A.createBuffer(1,A.sampleRate*.3,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;f.type=kind==="hat"?"highpass":"bandpass";f.frequency.value=kind==="hat"?7000:1800;
  g.gain.setValueAtTime(kind==="hat"?.18:.45,t);g.gain.exponentialRampToValueAtTime(.001,t+(kind==="hat"?.05:.18));s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+.3);}
// play one eighth note of the mood that's on (the others are faded out, so only one plays at a time)
function bell(bus,f,t,len,v){tone(bus,"sine",f,t,len,v,.004);tone(bus,"sine",f*2.76,t,len*.45,v*.35,.002);tone(bus,"sine",f*5.4,t,len*.2,v*.12,.002);}
function sleigh(bus,t){if(!noise)return;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;f.type="highpass";f.frequency.value=9000;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+.12);}
function chirp(bus,t){const o=A.createOscillator(),g=A.createGain();o.type="sine";const f=rngC()*1500+2600;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.35,t+.07);o.frequency.exponentialRampToValueAtTime(f*.9,t+.13);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.04,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.18);}
const rngC=rng(99);
function play(k,t,s){const M=variant(k,season()),bus=cur[k],e8=60/M.bpm/2,bar=Math.floor(s/8)%8,e=s%8,[root,q]=M.chords[bar],tri=TRI[q];if(!noise){noise=A.createBuffer(1,A.sampleRate*.3,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  if(e===0)tri.forEach((x,i)=>tone(bus,"sine",NOTE(root+x),t,e8*8,.09,.25));                       // soft chord
  if(e===0||e===4||(M.drums&&e%2===0))tone(bus,"triangle",NOTE(root-24+(e===4&&!M.drums?7:0)),t,e8*(M.drums?1.6:3.5),.32,.01); // bass
  if(M.arp&&e%(M.drums?1:2)===0)tone(bus,"triangle",NOTE(root+12+tri[(e/(M.drums?1:2))%3]),t,e8*1.4,.05,.005,2600);
  const d=M.tune[bar][e];if(d!=null){const n=M.key+M.scale[d%M.scale.length]+12*Math.floor(d/M.scale.length)-12;if(M.lead==="bell")bell(bus,NOTE(n),t,e8*4,.13);else tone(bus,M.lead,NOTE(n),t,e8*(M.sparse?3.5:1.8),M.lead==="sawtooth"?.06:.16,.01,M.lead==="sawtooth"?1800:0);}
  if(M.sleigh&&(e%2===0||rngC()<.3))sleigh(bus,t);if(M.clap&&(e===2||e===6))hit(bus,t,"snare");if(M.chirp&&e===0&&bar%2===1&&rngC()<.7){chirp(bus,t);chirp(bus,t+.17);}if(M.drum&&(e===0||e===3||e===6))tone(bus,"sine",NOTE(root-24)*1.5,t,.18,.22,.003);
  if(M.drums){if(e===0||e===3||e===4)hit(bus,t,"kick");if(e===2||e===6)hit(bus,t,"snare");hit(bus,t,"hat");}}
function want(){try{const {P,ENEMIES,inArena,isNight,inTown}=window.__world;if(P.down)return "night";if(inArena(P.pos)||ENEMIES.some(d=>!d.down&&d.g.position.distanceTo(P.pos)<22))return "fight";
  if(isNight())return "night";if(inTown(P.pos)&&window.__world.holiday())return "fest";return inTown(P.pos)?"town":"wild";}catch(e){return "wild";}}
function tick(){if(!A||A.state!=="running")return;const w=want();
  if(w!==mood){const t=A.currentTime;for(const k in cur){cur[k].gain.cancelScheduledValues(t);cur[k].gain.setValueAtTime(cur[k].gain.value,t);cur[k].gain.linearRampToValueAtTime(k===w&&!SONG_MOODS[w]?MOODS[k].vol:0,t+(w==="fight"?1.2:3.5));}
    songG.gain.cancelScheduledValues(t);songG.gain.setValueAtTime(songG.gain.value,t);songG.gain.linearRampToValueAtTime(SONG_MOODS[w]&&on?SONGV:0,t+(w==="fight"?1.2:3.5));
    if(!mood)next=t+.1;mood=w;}
  if(songEl){if(SONG_MOODS[mood]&&on){if(songEl.paused){const pr=songEl.play();if(pr&&pr.catch)pr.catch(()=>{});}}else if(!songEl.paused&&songG.gain.value<.005)songEl.pause();}
  // the tune moves on in eighth notes at the speed of the mood that's playing; the fading one keeps going until it's quiet
  while(next<A.currentTime+.25){const M=variant(mood,season());for(const k in cur)if((k===mood&&!SONG_MOODS[k])||cur[k].gain.value>.01)play(k,next,step);step++;next+=60/M.bpm/2;}}
function start(){if(!ctx())return;if(A.state==="suspended")A.resume();if(!timer)timer=setInterval(tick,90);}
function setOn(v){on=v;try{localStorage.setItem("elementum.music",v?"1":"0");}catch(e){}if(out)out.gain.setTargetAtTime(v?.11:0,A.currentTime,.3);if(songG)songG.gain.setTargetAtTime(v&&SONG_MOODS[mood]?SONGV:0,A.currentTime,.3);paint();if(v)start();}
let b=null;const paint=()=>{if(!b)return;b.textContent=on?"🎵":"🎵";b.style.opacity=on?"1":".45";b.style.textDecoration=on?"none":"line-through";b.title=on?"Music on — click to turn the music off":"Music off — click to turn it on";b.setAttribute("aria-label",b.title);b.setAttribute("aria-pressed",on);};
b=document.createElement("button");b.id="musicBtn";b.type="button";b.style.cssText="position:fixed;left:10px;top:calc(46% + 48px);z-index:90;width:40px;height:40px;padding:0;margin:0;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(20,20,24,.62);color:#fff;font-size:18px;line-height:1;cursor:pointer";
b.addEventListener("click",e=>{e.stopPropagation();setOn(!on);b.blur();});["pointerdown","mousedown","touchstart"].forEach(k=>b.addEventListener(k,e=>e.stopPropagation()));document.body.appendChild(b);paint();
// browsers only let sound start after a click or a key, so the music begins with the first one (the Start button counts)
const first=()=>{start();["pointerdown","keydown","touchstart"].forEach(k=>removeEventListener(k,first,true));};["pointerdown","keydown","touchstart"].forEach(k=>addEventListener(k,first,true));
document.addEventListener("visibilitychange",()=>{if(!A)return;if(document.hidden){A.suspend();if(songEl)songEl.pause();}else start();});
// for checking: play a few seconds of one mood into a recording (no speakers needed) and say how loud it was
async function render(k,secs){const keep=[A,cur,noise],O=new OfflineAudioContext(1,44100*secs,44100);A=O;noise=null;cur={};const bus=O.createGain();bus.connect(O.destination);cur[k]=bus;
  let t=0,s=0;while(t<secs-.3){play(k,t,s);s++;t+=60/variant(k,season()).bpm/2;}[A,cur,noise]=keep;const buf=await O.startRendering(),d=buf.getChannelData(0);let q=0,pk=0;for(const v of d){q+=v*v;pk=Math.max(pk,Math.abs(v));}return {rms:+Math.sqrt(q/d.length).toFixed(3),peak:+pk.toFixed(2),notes:s};}
window.__music={want,render,variant,season,get mood(){return mood;},get on(){return on;},setOn,get ctx(){return A;},get song(){return songEl&&{paused:songEl.paused,t:+songEl.currentTime.toFixed(1),vol:songG&&+songG.gain.value.toFixed(2)};}};
})();
