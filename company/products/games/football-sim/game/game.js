/* ============================================================
   HARDY FC — Meridian League. Original football game.
   v0.3: player ratings, play styles, tactics & formations,
   transfer market with budget & contracts, rotating opponents,
   seasons with prize money. All content is fictional.
   ============================================================ */

(function () {
'use strict';

// ---------- Constants ----------
var FIELD_L = 105, FIELD_W = 68;
var HALF_L = FIELD_L / 2, HALF_W = FIELD_W / 2;
var GOAL_W = 7.32, GOAL_H = 2.44, POST_R = 0.06;
var BOX_D = 16.5, BOX_W = 20.16;
var BALL_R = 0.11;
var GRAVITY = -9.81;
var HALF_REAL_SECONDS = 240;

// ---------- Helpers ----------
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rand(a, b) { return a + Math.random() * (b - a); }
function irand(a, b) { return Math.floor(rand(a, b + 1)); }
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
function dist2d(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
function fmtM(m) { return '£' + (Math.round(m * 10) / 10) + 'M'; }

// ---------- Renderer / scene ----------
// v2.0 colour: treat every hex colour and painted canvas as sRGB so kits come out rich, not pastel
(function () {
  var Base = THREE.CanvasTexture;
  THREE.CanvasTexture = class extends Base {
    constructor(a, b, c, d, e, f, g, h, i) { super(a, b, c, d, e, f, g, h, i); this.colorSpace = THREE.SRGBColorSpace; }
  };
})();
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1a2b);
scene.fog = new THREE.Fog(0x0d1a2b, 160, 340);

var camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500);
var renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;      // filmic broadcast look
renderer.toneMappingExposure = 0.92;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.useLegacyLights = true;          // keep the tuned v2.0 light levels
document.body.insertBefore(renderer.domElement, document.body.firstChild);

// fit the visible screen: phones change it when the browser bar shows/hides or the phone turns
function fitScreen() {
  var w = document.documentElement.clientWidth || window.innerWidth;
  var h = document.body.clientHeight || window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', fitScreen);
window.addEventListener('orientationchange', function () { setTimeout(fitScreen, 300); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', fitScreen);
setTimeout(fitScreen, 0);

var hemi = new THREE.HemisphereLight(0xcfe2ff, 0x1d3a14, 0.6);
scene.add(hemi);
var sun = new THREE.DirectionalLight(0xfff0d8, 1.75);
sun.position.set(-60, 90, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.far = 250;
scene.add(sun);
sun.shadow.normalBias = .025;
sun.shadow.bias = -.00013;
var rim = new THREE.DirectionalLight(0xc1dfff, .45);
rim.position.set(32, 38, -56);
scene.add(rim);

// ---------- Sky dome ----------
function skyTexture(kind) {
  var c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  var g = c.getContext('2d');
  var grad = g.createLinearGradient(0, 0, 0, 256);
  if (kind === 'night') {
    grad.addColorStop(0, '#020408');
    grad.addColorStop(0.55, '#0a1226');
    grad.addColorStop(1, '#131c33');
  } else if (kind === 'rain') {
    grad.addColorStop(0, '#4a5560');
    grad.addColorStop(0.6, '#6a7681');
    grad.addColorStop(1, '#8a949c');
  } else {
    grad.addColorStop(0, '#1e63b8');
    grad.addColorStop(0.6, '#5a9bdc');
    grad.addColorStop(1, '#a8cdea');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  if (kind === 'night') {
    g.fillStyle = '#ffffff';
    for (var i = 0; i < 90; i++) {
      g.globalAlpha = rand(0.3, 1);
      g.fillRect(Math.random() * 64, Math.random() * 150, 1, 1);
    }
    g.globalAlpha = 1;
  } else if (kind !== 'rain') {
    // soft clouds
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (var j = 0; j < 10; j++) {
      var cy = rand(30, 120);
      g.beginPath();
      g.ellipse(Math.random() * 64, cy, rand(8, 18), rand(2, 5), 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  var t = new THREE.CanvasTexture(c);
  return t;
}
var SKY_TEX = { day: skyTexture('day'), night: skyTexture('night'), rain: skyTexture('rain') };
var skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(320, 24, 16),
  new THREE.MeshBasicMaterial({ map: SKY_TEX.day, side: THREE.BackSide, fog: false })
);
scene.add(skyDome);

// ---------- Weather & day/night ----------
var weather = { rain: false, night: false };
var rainPoints = (function () {
  var N = 900;
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) {
    pos[i * 3] = rand(-70, 70);
    pos[i * 3 + 1] = rand(0, 40);
    pos[i * 3 + 2] = rand(-50, 50);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xaaccee, size: 0.14, transparent: true, opacity: 0.55
  }));
  pts.visible = false;
  pts.frustumCulled = false;
  scene.add(pts);
  return pts;
})();
function rollWeather() {
  weather.rain = Math.random() < 0.28;
  weather.snow = !weather.rain && (Math.random() < 0.14 || /[?&]snow/.test(location.search));   // v2.17 snow: orange ball
  weather.night = Math.random() < 0.35;
  if (/[?&]storm/.test(location.search)) { weather.rain = true; weather.snow = false; }
  weather.storm = weather.rain && (Math.random() < 0.4 || /[?&]storm/.test(location.search));   // v2.22 thunder and lightning
  if (/[?&]dusk/.test(location.search)) { weather.rain = weather.snow = weather.night = weather.storm = false; }
  weather.dusk = !weather.rain && !weather.snow && !weather.night && (Math.random() < 0.18 || /[?&]dusk/.test(location.search));   // v2.30 golden hour
  weather.fog = !weather.dusk && !weather.snow && !weather.storm && (Math.random() < 0.12 || /[?&]fog/.test(location.search));   // v2.27 fog rolls in
  if (/[?&]hot/.test(location.search)) { weather.rain = weather.snow = weather.night = weather.storm = weather.fog = weather.dusk = false; }
  weather.hot = !weather.rain && !weather.snow && !weather.night && !weather.fog && (Math.random() < 0.2 || /[?&]hot/.test(location.search));   // v2.35 heatwave: drinks breaks
  if (/[?&]rainbow/.test(location.search)) { weather.rain = true; weather.storm = weather.night = weather.fog = weather.snow = weather.dusk = weather.hot = false; }
  // v2.19 wind: about one match in three is windy; it pushes balls in the air
  var wa = Math.random() * Math.PI * 2, ws = Math.random() < 0.35 ? 2.5 + Math.random() * 4.5 : 0;
  weather.wind = { x: Math.cos(wa) * ws, z: Math.sin(wa) * ws, s: ws };
  var g = Math.random();
  weather.grass = g < 0.25 ? 'short' : g < 0.85 ? 'normal' : 'long';
  applyWeather();
}
function applyWeather() {
  rim.intensity = weather.night ? .91 : weather.dusk ? .58 : .32;
  rim.color.set(weather.night ? 0xb4d6ff : 0xe1ecff);
  if (pitch) {
    pitch.material.shininess = weather.rain ? 48 : 14;
    pitch.material.specular.set(weather.rain ? 0x384953 : 0x182519);
  }
  if (weather.night) {
    scene.background = new THREE.Color(0x05080f);
    scene.fog.color.set(0x05080f);
    hemi.intensity = 0.55;
    sun.intensity = 1.0;
    sun.color.set(0xdfe9ff);          // floodlights
  } else {
    scene.background = new THREE.Color(0x0d1a2b);
    scene.fog.color.set(0x0d1a2b);
    hemi.intensity = weather.rain ? 0.55 : weather.snow ? 0.7 : 0.6;
    sun.intensity = weather.rain ? 1.25 : weather.snow ? 1.35 : 1.75;
    sun.color.set(weather.rain || weather.snow ? 0xe8eef5 : 0xfff3e0);
  }
  // v2.30 golden hour: the sun low over the stand, warm orange light, long shadows, a pink-gold sky
  if (weather.dusk && !weather.fog && !weather.night) {
    scene.background = new THREE.Color(0x4a3350); scene.fog.color.set(0x6b4a52);
    sun.color.set(0xffb070); sun.intensity = 2.3; sun.position.set(-90, 48, 50);
    hemi.color.set(0xffd9bd); hemi.groundColor.set(0x3a3520); hemi.intensity = 0.8;
    skyDome.material.color.set(0xffb38a);
  } else {
    sun.position.set(-60, 90, 40); hemi.color.set(0xcfe2ff); hemi.groundColor.set(0x1d3a14);
    skyDome.material.color.set(0xffffff);
  }
  // v2.27 fog: grey murk — the far end of the pitch fades away, the floodlights glow through it
  if (weather.fog) {
    var fc = weather.night ? 0x262c33 : 0x9aa3ab;
    scene.background = new THREE.Color(fc); scene.fog.color.set(fc);
    scene.fog.near = 9; scene.fog.far = weather.night ? 66 : 74;
    hemi.intensity = weather.night ? 0.6 : 0.75; sun.intensity = weather.night ? 0.9 : 1.05;
  } else { scene.fog.near = 160; scene.fog.far = 340; }
  skyDome.visible = !weather.fog;
  rainPoints.visible = weather.rain || weather.snow;
  if (typeof updateWindHud === 'function') updateWindHud();
  rainPoints.material.color.set(weather.snow ? 0xffffff : 0xaaccee);
  rainPoints.material.size = weather.snow ? 0.42 : 0.14;
  rainPoints.material.opacity = weather.snow ? 0.95 : 0.55;
  // snow settles on the grass and round the pitch; the lines are swept clear; the orange winter ball comes out
  if (typeof pitch !== 'undefined') pitch.material.emissive.set(weather.snow ? 0x6e7a7c : 0x000000);
  if (typeof apron !== 'undefined') apron.material.color.set(weather.snow ? 0xe6edf0 : 0x1f5222);
  if (typeof ballMesh !== 'undefined') ballMesh.material.color.set(weather.snow ? 0xff7a18 : 0xffffff);
  floodHeads.forEach(function (h) { h.material.color.set(weather.night ? 0xfff8d0 : 0x37474f); });
  skyDome.material.map = weather.night ? SKY_TEX.night : (weather.rain || weather.snow ? SKY_TEX.rain : SKY_TEX.day);
  skyDome.material.needsUpdate = true;
}
function weatherLabel() {
  var bits = [];
  bits.push(weather.night ? '🌙 Night' : '☀ Day');
  if (weather.storm) bits.push('⛈ Thunderstorm');
  else if (weather.rain) bits.push('🌧 Rain');
  if (weather.snow) bits.push('❄ Snow — orange ball, heavy pitch');
  if (weather.dusk) bits.push('🌅 Golden hour — the sun is going down');
  if (weather.hot) bits.push('🥵 Heatwave — drinks breaks');
  if (weather.fog) bits.push('🌫 Fog — you cannot see the far end; use the radar');
  if (weather.wind && weather.wind.s > 0) bits.push('💨 Windy — ' + Math.round(weather.wind.s * 3.6) + ' km/h');
  if (weather.grass === 'short') bits.push('🌱 fresh short cut — quick surface');
  if (weather.grass === 'long') bits.push('🌿 long grass — slow surface');
  return bits.join(' · ');
}
// v2.24 CLUB MASCOT (own idea): a big furry lion in the home colours on the far touchline — waves at the crowd,
// strolls along with the play, and goes wild (jumps, spins, arms up) when the home side scores, at half time and after a win
var mascot = null;
// Share geometry and fabric colours across all 22 walkout escorts and matches.
function plush(parent, colour, x,y,z, w,h,d) {
  var palette = plush.palette || (plush.palette = new Map());
  if (!palette.has(colour)) palette.set(colour, new THREE.MeshLambertMaterial({color:colour}));
  var part = new THREE.Mesh(plush.geo || (plush.geo=new THREE.SphereGeometry(1,16,12)),palette.get(colour));
  part.position.set(x,y,z); part.scale.set(w,h,d); parent.add(part); return part;
}
function pivotAt(parent,x,y,z) {
  var joint = new THREE.Group(); joint.position.set(x,y,z);parent.add(joint);return joint;
}
function shirtPatch(parent,def,y,z,size) {
  var art=clubArt(def);
  if(!art.patch) art.patch=new THREE.MeshLambertMaterial({map:art.map,alphaTest:.35});
  var patch=new THREE.Mesh(shirtPatch.geo || (shirtPatch.geo=new THREE.PlaneGeometry(1,1.125)),art.patch);
  patch.position.set(0,y,z);patch.scale.setScalar(size);parent.add(patch);return patch;
}
function buildMascot() {
  var g = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 1 });
  var shirt = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.8 });
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.0, 14), shirt); body.position.y = 1.05; g.add(body);
  var belly = new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 10), shirt); belly.position.y = 0.75; belly.scale.y = 0.8; g.add(belly);
  [-1, 1].forEach(function (sd) {
    var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.55, 10), fur); leg.position.set(sd * 0.22, 0.28, 0); g.add(leg);
    var foot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), fur); foot.scale.set(1, 0.6, 1.4); foot.position.set(sd * 0.22, 0.06, 0.08); g.add(foot);
  });
  var arms = [];
  [-1, 1].forEach(function (sd) {
    var piv = new THREE.Group(); piv.position.set(sd * 0.5, 1.45, 0);
    var sleeve = new THREE.Mesh(plush.geo || (plush.geo=new THREE.SphereGeometry(1,16,12)),shirt);
    sleeve.scale.set(.19,.226,.183); sleeve.position.y=-.055; piv.add(sleeve);
    plush(piv,0xfff3ce,0,-.205,0,.152,.044,.148);
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.7, 10), fur); arm.position.y = -0.35; piv.add(arm);
    var paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), fur); paw.position.y = -0.72; piv.add(paw);
    piv.rotation.z = sd * 0.35; g.add(piv); arms.push(piv);
  });
  var head = new THREE.Group(); head.position.y = 2.0; g.add(head);
  var cream=0xffe7b2, cocoa=0x341724, honey=0xffb638;
  head.position.y=2.09;
  plush(head,0x773020,0,0,-.08,.633,.63,.47);
  for(var i=0;i<15;i++){
    var angle=i*Math.PI*2/15;
    plush(head,i%2?0xb7491b:0x973319,.51*Math.sin(angle),.51*Math.cos(angle),.06,.173,.235,.24).rotation.z=-angle+.32;
  }
  plush(head,honey,0,0,.19,.477,.46,.404);
  plush(head,cocoa,0,-.2,.54,.145,.128,.058);
  plush(head,0xff7481,0,-.269,.583,.081,.04,.021);
  [-1,1].forEach(function(side){
    plush(head,honey,side*.4,.394,.26,.157,.157,.094);
    plush(head,0x864129,side*.4,.394,.335,.096,.096,.036);
    plush(head,0xfff9ec,side*.172,.096,.548,.106,.133,.06);
    plush(head,cocoa,side*.16,.087,.599,.069,.093,.03);
    plush(head,0xffffff,side*.16-.017,.12,.629,.024,.026,.012);
    plush(head,cocoa,side*.19,.257,.49,.093,.024,.032).rotation.z=-side*.26;
    plush(head,cream,side*.118,-.118,.554,.162,.13,.137);
    for(var j=0;j<3;j++) plush(head,0x995023,side*(.126+j*.035),-.145+(j%2)*.032,.688-j*.005,.009,.009,.009);
    plush(arms[side>0?1:0],0xfff3ce,0,-.555,0,.136,.06,.136);
    plush(arms[side>0?1:0],honey,-side*.115,-.68,.064,.074,.095,.071);
    plush(g,0x14223c,side*.22,.11,.09,.213,.126,.29);
    plush(g,cream,side*.22,.047,.09,.215,.047,.291);
  });
  plush(head,cocoa,0,-.027,.684,.104,.069,.06);
  plush(head,0x966254,-.021,-.005,.739,.043,.013,.008);
  plush(g,0x14223c,0,.565,0,.494,.26,.46);
  var tail=pivotAt(g,0,.64,-.39);
  plush(tail,honey,0,.145,-.302,.051,.052,.38).rotation.x=.47;
  plush(tail,0x973319,0,.306,-.638,.105,.14,.106);
  var badge=shirtPatch(g,home ? home.def : HARDY_DEF,1.02,.48,.39);
  badge.rotation.x=-.07;
  g.scale.setScalar(1.09);
;
  g.position.set(0, 0, -(HALF_W + 2.3));
  scene.add(g);
  mascot = { tail:tail, badge:badge, g: g, arms: arms, head: head, shirt: shirt, party: 0, t: 0, x: 0 };
}
function mascotParty(sec) { if (mascot) mascot.party = Math.max(mascot.party, sec); }
function updateMascot(dt) {
  if (!mascot) { buildMascot(); }
  var m = mascot, g = m.g;
  g.visible = !!teams.length && !trainingMode;
  if (!g.visible) return;
  if (home && home.def) m.shirt.color.setHex(home.def.color);
  m.t += dt;
  m.tail.rotation.y=.72*Math.sin(m.t*(m.party>0?9:3));
  m.head.rotation.y=.29*Math.sin(m.t*1.8);
  if(home && m.badge.material.map!==clubArt(home.def).map){
    g.remove(m.badge);m.badge=shirtPatch(g,home.def,1.02,.48,.39);m.badge.rotation.x=-.07;
  }
  if (match.state === 'halftime' || (match.state === 'fulltime' && home.score > away.score)) m.party = Math.max(m.party, 0.5);
  // stroll along the far touchline, staying roughly level with the play so he is in shot
  var want = clamp(ball.pos.x * 0.8, -40, 40);
  if (m.party <= 0) m.x += clamp(want - m.x, -1.4 * dt, 1.4 * dt);
  g.position.x = m.x;
  if (m.party > 0) {
    m.party -= dt;
    var b = m.t * 7;
    g.position.y = Math.abs(Math.sin(b)) * 0.55;
    g.rotation.y = Math.sin(m.t * 2.2) * 1.4;
    m.arms[0].rotation.z = -2.7 + Math.sin(b) * 0.35; m.arms[1].rotation.z = 2.7 - Math.sin(b) * 0.35;
    m.head.rotation.z = Math.sin(b * 0.5) * 0.25;
  } else {
    g.position.y = Math.abs(Math.sin(m.t * 4)) * 0.05 * (Math.abs(want - m.x) > 0.5 ? 1 : 0);
    g.rotation.y += (0 - g.rotation.y) * Math.min(1, dt * 3);      // face the pitch
    m.arms[0].rotation.z = -0.35; m.arms[1].rotation.z = 1.9 + Math.sin(m.t * 5) * 0.5;   // waving to the crowd
    m.head.rotation.z = Math.sin(m.t * 1.3) * 0.08;
  }
}

// v2.23 PITCH-SIDE PHOTOGRAPHERS (own idea): crouched behind the goal lines in hi-vis bibs, following the ball;
// their flashes pop when someone shoots at their end, and go off like a strobe after a goal
var photogs = [], photogSeenKick = 0;
function buildPhotographers() {
  var jacket = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.9 });
  var bibs = [0xff6d00, 0xc6ff00, 0x40c4ff];
  var skin = [0xf1c27d, 0x8d5524, 0xe0ac69, 0xc68642, 0xffdbac];
  var black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
  var flashMat = new THREE.SpriteMaterial({ map: SPARK_TEX, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  [-1, 1].forEach(function (sx) {
    [-15.5, -13, -10.5, -8, 8, 10.5, 13, 15.5].forEach(function (z, i) {
      var g = new THREE.Group();
      var legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.5), jacket); legs.position.set(0, 0.17, -0.05); g.add(legs);
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.3), jacket); body.position.set(0, 0.58, -0.1); body.rotation.x = 0.25; g.add(body);
      var bib = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.32), new THREE.MeshStandardMaterial({ color: bibs[i % 3], roughness: 0.7, emissive: bibs[i % 3], emissiveIntensity: 0.15 }));
      bib.position.set(0, 0.62, -0.08); bib.rotation.x = 0.25; g.add(bib);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: skin[(i * 3 + (sx > 0 ? 1 : 0)) % 5], roughness: 0.8 }));
      head.position.set(0, 0.96, 0.02); g.add(head);
      var cam = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.13, 0.14), black); cam.position.set(0, 0.95, 0.17); g.add(cam);
      var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, i % 3 === 0 ? 0.5 : 0.24, 10), black);
      lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.95, i % 3 === 0 ? 0.48 : 0.36); g.add(lens);
      var fl = new THREE.Sprite(flashMat.clone()); fl.position.set(0, 1.06, 0.2); fl.scale.set(1.3, 1.3, 1); fl.visible = false; g.add(fl);
      g.position.set(sx * (HALF_L + 2.9 + (i % 2) * 0.5), 0, z);
      g.castShadow = false;
      scene.add(g);
      photogs.push({ g: g, sx: sx, fl: fl, q: [], ft: 0 });
    });
  });
}
function photogBurst(sx, n, secs) {
  photogs.forEach(function (ph) {
    if (ph.sx !== sx) return;
    var k = Math.max(1, Math.round(n / 8 * rand(0.6, 1.4)));
    for (var i = 0; i < k; i++) ph.q.push(rand(0, secs));
  });
}
function updatePhotographers(dt) {
  if (!photogs.length) { if (typeof SPARK_TEX === 'undefined') return; buildPhotographers(); }
  if (ball.kickN && ball.kickN !== photogSeenKick) {
    photogSeenKick = ball.kickN;
    var sxK = Math.sign(ball.vel.x);
    if (ball.wasShot && Math.abs(ball.pos.x) > HALF_L - 34 && Math.sign(ball.pos.x) === sxK) photogBurst(sxK, 5, 0.9);
  }
  photogs.forEach(function (ph) {
    // swing the lens toward the ball
    var want = Math.atan2(ball.pos.x - ph.g.position.x, ball.pos.z - ph.g.position.z);
    var dy = want - ph.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    ph.g.rotation.y += dy * Math.min(1, dt * 4);
    for (var i = ph.q.length - 1; i >= 0; i--) { ph.q[i] -= dt; if (ph.q[i] <= 0) { ph.q.splice(i, 1); ph.ft = 0.07; } }
    if (ph.ft > 0) { ph.ft -= dt; ph.fl.visible = true; ph.fl.material.opacity = 1; } else ph.fl.visible = false;
  });
}

// v2.22 THUNDERSTORM (own idea): lightning forks across the sky, the stadium flashes white, thunder rolls in after
var storm = { t: 6, flash: 0, base: 0, el: null, bolt: null, n: 0 };
function boltTexture() {
  var c = document.createElement('canvas'); c.width = 128; c.height = 512;
  var g = c.getContext('2d'), x = 64, y = 0;
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = '#9fc4ff'; g.shadowBlur = 18;
  var pts = [[x, y]];
  while (y < 512) { y += 25 + Math.random() * 35; x = clamp(x + (Math.random() - 0.5) * 50, 10, 118); pts.push([x, y]); }
  [7, 3].forEach(function (w) { g.lineWidth = w; g.beginPath(); pts.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); });
  // a side fork
  var k = 2 + ((Math.random() * (pts.length - 4)) | 0), fx = pts[k][0], fy = pts[k][1];
  g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy);
  for (var i = 0; i < 4; i++) { fx += (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 15); fy += 25 + Math.random() * 20; g.lineTo(fx, fy); }
  g.stroke();
  var tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
function thunderSound(delay, loud) {
  if (!AC) return;
  var len = 3.2, n = Math.floor(AC.sampleRate * len), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0), last = 0;
  for (var i = 0; i < n; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = last * 3.2; }   // brown noise
  var src = AC.createBufferSource(); src.buffer = buf;
  var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
  var g = AC.createGain(), t = AC.currentTime + delay;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9 * loud, t + 0.06);          // the crack
  g.gain.exponentialRampToValueAtTime(0.35 * loud, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.5 * loud, t + 1.0);           // the roll
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(lp); lp.connect(g); g.connect(AC.destination);
  src.start(t); src.stop(t + len);
}
function lightningStrike() {
  if (!storm.el) {
    storm.el = document.createElement('div');
    storm.el.style.cssText = 'position:fixed;inset:0;background:#e8f0ff;opacity:0;pointer-events:none;z-index:5;mix-blend-mode:screen';
    document.body.appendChild(storm.el);
    storm.bolt = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    storm.bolt.renderOrder = 10; scene.add(storm.bolt);
  }
  if (storm.bolt.material.map) storm.bolt.material.map.dispose();
  storm.bolt.material.map = boltTexture(); storm.bolt.material.needsUpdate = true;
  // fork it into the sky beyond the far stand, somewhere the camera can see
  var fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize();
  var side = new THREE.Vector3(-fw.z, 0, fw.x);
  storm.bolt.position.copy(camera.position).addScaledVector(fw, 170).addScaledVector(side, rand(-90, 90)); storm.bolt.position.y = 75;
  storm.bolt.scale.set(34, 136, 1);
  storm.bolt.visible = true;
  if (!storm.flash) storm.base = hemi.intensity;
  storm.flash = 0.45; storm.n++;
  var near = Math.random();
  thunderSound(0.25 + near * 1.6, 1 - near * 0.5);
  if (Math.random() < 0.5) setTimeout(function () { crowdReact('ooh', 0.35); }, 700 + near * 1200);
  if (storm.n === 1 && teams.length) setTimeout(function () { say(pickT(['Did you see that lightning? What a night for football!', 'Thunder and lightning — the weather is putting on a show here!']), 1, 'build'); }, 1800);
  if (window.__fsDebug) window.__fsDebug.lightning = (window.__fsDebug.lightning || 0) + 1;
}
function updateStorm(dt) {
  if (storm.flash > 0) {
    storm.flash = Math.max(0, storm.flash - dt);
    var u = storm.flash / 0.45, flick = (u > 0.75 || (u > 0.35 && u < 0.55)) ? 1 : 0.25;   // a double flicker
    storm.el.style.opacity = (0.55 * u * flick).toFixed(3);
    hemi.intensity = storm.base + 2.2 * u * flick;
    storm.bolt.material.opacity = flick * Math.min(1, u * 1.6);
    if (storm.flash === 0) { storm.el.style.opacity = 0; hemi.intensity = storm.base; storm.bolt.visible = false; }
  }
  if (!weather.storm || !teams.length || menuOpen || match.paused) return;
  storm.t -= dt;
  if (storm.t <= 0) { storm.t = rand(8, 22); lightningStrike(); }
}
function updateRain(dt) {
  if (!weather.rain && !weather.snow) return;
  var arr = rainPoints.geometry.attributes.position.array, fall = weather.snow ? 3.2 : 34, tN = performance.now() / 1000;
  for (var i = 0; i < arr.length; i += 3) {
    arr[i + 1] -= fall * dt;
    if (weather.snow) { arr[i] += Math.sin(tN * 0.9 + i) * 0.9 * dt; arr[i + 2] += Math.cos(tN * 0.7 + i * 0.5) * 0.6 * dt; }
    if (arr[i + 1] < 0) {
      arr[i + 1] = rand(28, 40);
      arr[i] = camera.position.x + rand(-60, 60);
      arr[i + 2] = camera.position.z + rand(-70, 20);
    }
  }
  rainPoints.geometry.attributes.position.needsUpdate = true;
}

// ---------- Pitch (real CC0 grass photo + mow stripes + painted lines) ----------
function paintPitchCanvas(c, grassImg) {
  var g = c.getContext('2d');
  var sx = c.width / FIELD_L, sz = c.height / FIELD_W;
  if (grassImg) {
    var pat = g.createPattern(grassImg, 'repeat');
    g.fillStyle = pat;
    g.fillRect(0, 0, c.width, c.height);
    // tint the photo turf toward a deep broadcast green
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#5ca370';
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(47,128,82,0.29)';
    g.fillRect(0, 0, c.width, c.height);
  } else {
    g.fillStyle = '#2f7d33';
    g.fillRect(0, 0, c.width, c.height);
  }
  // Fine, repeatable turf grain and brushed streaks, baked once per repaint.
  var grain = seededRng(7361);
  for (var blade=0;blade<56000;blade++) {
    var bx=grain()*c.width, by=grain()*c.height;
    g.fillStyle=blade%2 ? 'rgba(179,217,115,.105)' : 'rgba(3,45,33,.16)';
    g.fillRect(bx,by,1+grain()*2,1+grain()*6);
  }
  // Overlapping patches of wear around the boxes and midfield.
  for(var j=0;j<380;j++){
    var px=grain()*c.width, py=grain()*c.height, radius=22+grain()*145;
    var wash=g.createRadialGradient(px,py,0,px,py,radius);
    wash.addColorStop(0,j%3?'rgba(9,53,30,.075)':'rgba(186,196,76,.095)');
    wash.addColorStop(1,'transparent');
    g.fillStyle=wash; g.fillRect(px-radius,py-radius,radius*2,radius*2);
  }
  // mow stripes over the top
  for (var i = 0; i < 18; i++) {
    g.fillStyle = (i % 2 === 0) ? 'rgba(0,20,0,0.11)' : 'rgba(210,255,170,0.06)';
    g.fillRect(i * c.width / 18, 0, c.width / 18 + 1, c.height);
  }
  // faint cross-cut gives the classic checked lawn
  for (var j = 0; j < 12; j++) {
    if (j % 2) continue;
    g.fillStyle = 'rgba(0,25,0,0.05)';
    g.fillRect(0, j * c.height / 12, c.width, c.height / 12 + 1);
  }
  // worn goalmouths and penalty spots, soft edges
  [-1, 1].forEach(function (s0) {
    var gx0 = (s0 * (HALF_L - 3) + HALF_L) * sx, gz0 = HALF_W * sz;
    var rg = g.createRadialGradient(gx0, gz0, 4, gx0, gz0, 6 * sx);
    rg.addColorStop(0, 'rgba(120,100,60,0.28)'); rg.addColorStop(1, 'rgba(120,100,60,0)');
    g.fillStyle = rg; g.fillRect(gx0 - 7 * sx, gz0 - 7 * sx, 14 * sx, 14 * sx);
  });
  // subtle vignette toward the touchlines (shade from the stands)
  var vg = g.createLinearGradient(0, 0, 0, c.height);
  vg.addColorStop(0, 'rgba(0,0,0,0.18)'); vg.addColorStop(0.18, 'rgba(0,0,0,0)');
  vg.addColorStop(0.82, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.10)');
  g.fillStyle = vg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(250,252,245,0.9)';
  g.lineWidth = 3.4;
  function line(x1, z1, x2, z2) {
    g.beginPath();
    g.moveTo((x1 + HALF_L) * sx, (z1 + HALF_W) * sz);
    g.lineTo((x2 + HALF_L) * sx, (z2 + HALF_W) * sz);
    g.stroke();
  }
  function circle(x, z, r, a0, a1) {
    g.beginPath();
    g.arc((x + HALF_L) * sx, (z + HALF_W) * sz, r * sx, a0 || 0, a1 || Math.PI * 2);
    g.stroke();
  }
  g.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);
  line(0, -HALF_W, 0, HALF_W);
  circle(0, 0, 9.15);
  [-1, 1].forEach(function (s) {
    var gx = s * HALF_L;
    line(gx, -BOX_W, gx - s * BOX_D, -BOX_W);
    line(gx, BOX_W, gx - s * BOX_D, BOX_W);
    line(gx - s * BOX_D, -BOX_W, gx - s * BOX_D, BOX_W);
    line(gx, -9.16, gx - s * 5.5, -9.16);
    line(gx, 9.16, gx - s * 5.5, 9.16);
    line(gx - s * 5.5, -9.16, gx - s * 5.5, 9.16);
    var px = gx - s * 11;
    g.beginPath(); g.arc((px + HALF_L) * sx, HALF_W * sz, 3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    var a = Math.acos(5.5 / 9.15);
    if (s === 1) circle(px, 0, 9.15, Math.PI - a, Math.PI + a);
    else circle(px, 0, 9.15, -a, a);
  });
  g.beginPath(); g.arc(c.width / 2, c.height / 2, 3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
}
function buildPitchTexture() {
  var c = document.createElement('canvas');
  c.width = 2400; c.height = 1556;
  paintPitchCanvas(c, null);                     // draw immediately (flat green)
  var tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 16;
  // then repaint with the real CC0 grass photo once it decodes
  if (typeof GRASS_B64 === 'string') {
    var img = new Image();
    img.onload = function () {
      paintPitchCanvas(c, img);
      tex.needsUpdate = true;
    };
    img.src = GRASS_B64;
  }
  return tex;
}

var pitch = new THREE.Mesh(
  new THREE.PlaneGeometry(FIELD_L, FIELD_W),
  new THREE.MeshPhongMaterial({ map: buildPitchTexture(), specular: 0x182519 })
);
pitch.rotation.x = -Math.PI / 2;
pitch.receiveShadow = true;
scene.add(pitch);
// Tile at blade scale independently of the pitch markings. Mipmaps remove
// subpixel detail at the far touchline and keep the grass stable in motion.
(function turfDetail(){
  var c=document.createElement('canvas'), rng=seededRng(310);
  c.width=c.height=512;
  var g=c.getContext('2d');
  g.fillStyle='#888'; g.fillRect(0,0,512,512);
  for(var i=0;i<72000;i++){
    var x=rng()*512,y=rng()*512;
    g.fillStyle=i%2?'#ffffffe0':'#161616c0';
    g.fillRect(x,y,.45+rng(),1+rng()*4);
  }
  var t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(FIELD_L/5,FIELD_W/5);
  t.anisotropy=4;
  pitch.material.bumpMap=t;
  pitch.material.bumpScale=.009;
})();

var apron = new THREE.Mesh(
  new THREE.PlaneGeometry(FIELD_L + 26, FIELD_W + 26),
  new THREE.MeshLambertMaterial({ color: 0x1f5222 })
);
apron.rotation.x = -Math.PI / 2;
apron.position.y = -0.02;
apron.receiveShadow = true;
scene.add(apron);

// ---------- Stadium ----------
function crowdTexture(w, h) {
  // rows of little supporters: head + shoulders, scarves, varied skin & shirt colors
  var c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  var g = c.getContext('2d');
  g.fillStyle = '#151d26';
  g.fillRect(0, 0, 512, 256);
  var shirts = ['#e53935', '#1e88e5', '#eceff1', '#fdd835', '#8d6e63', '#43a047', '#f48fb1', '#90a4ae', '#5e35b1', '#ef6c00'];
  var skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
  for (var row = 0; row < 16; row++) {
    // seat row shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, row * 16 + 12, 512, 4);
    for (var i = 0; i < 52; i++) {
      var x = i * 10 + ((row % 2) * 5) + rand(-1.5, 1.5);
      var y = row * 16 + rand(-1, 1);
      g.fillStyle = shirts[(Math.random() * shirts.length) | 0];
      g.fillRect(x - 3, y + 5, 7, 8);                 // torso
      g.fillStyle = skins[(Math.random() * skins.length) | 0];
      g.beginPath();
      g.arc(x, y + 3, 2.6, 0, Math.PI * 2);           // head
      g.fill();
      if (Math.random() < 0.08) {                     // the odd raised scarf
        g.fillStyle = '#e53935';
        g.fillRect(x - 4, y - 2, 9, 2);
      }
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 26, h / 13);
  return t;
}
// ---- v2.0 stadium bowl: two-tier stepped stands, roofs, LED ribbons and a 3D crowd ----
// every supporter is one instance; a tiny vertex shader makes them bounce when the crowd gets excited
// phones get half the fans and a smaller shadow map so the match stays smooth
var LOW_GFX = /hw_device=phone/.test(document.cookie) ||
  (('ontouchstart' in window) && !/hw_device=computer/.test(document.cookie));
var graphics=document.getElementById('graphics');
var preset=LOW_GFX ? 'Low' : 'High';
try { preset=localStorage.getItem('meridian.graphics') || preset; } catch(e){}
graphics.value=preset;
if(graphics.selectedIndex<0) graphics.value='High';
function applyGraphics(){
  var level=graphics.selectedIndex;
  var size=Math.min(renderer.capabilities.maxTextureSize,[512,1024,2048,4096][level]);
  renderer.setPixelRatio(Math.min(devicePixelRatio,[.8,1,1.5,2][level]));
  sun.castShadow=level>0;
  if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; }
  sun.shadow.mapSize.set(size,size);
  pitch.material.bumpScale=level<2 ? 0 : .009;
  pitch.material.map.anisotropy=[2,4,8,16][level];
  pitch.material.map.needsUpdate=true;
}
applyGraphics();
graphics.parentNode.addEventListener('click',function(e){e.stopPropagation();});
graphics.addEventListener('keydown',function(e){e.stopPropagation();});
graphics.onchange=function(){
  applyGraphics();
  try { localStorage.setItem('meridian.graphics',graphics.value); } catch(e){}
  graphics.blur();
};
var crowdUniforms = { uTime: { value: 0 }, uExH: { value: 0 }, uExA: { value: 0 }, uClap: { value: 0 }, uWave: { value: 0 }, uWaveA: { value: 0 } };
var crowdMeshes = [];           // {mesh, seats, away, len, local} — recoloured for each fixture
var ledRibbons = [];
var crowdFlags = [];            // waving flags, recoloured per fixture
var standBanners = [];          // {mesh, away, idx}
// ---- v2.3 supporters: a little low-poly person (legs, shirt, head with hair, two arms, a scarf) per seat ----
// one instanced draw per stand; the vertex shader poses the arms: hanging, clapping, scarf held high or both arms up cheering
function buildFanGeometry(distant) {
  var pos = [], nor = [], part = [], arm = [];
  function add(geo, partFn, armSide) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    var p = g.attributes.position.array, n = g.attributes.normal.array;
    for (var i = 0; i < p.length; i += 9) {
      var cy = (p[i + 1] + p[i + 4] + p[i + 7]) / 3, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      var pt = typeof partFn === 'function' ? partFn(cy, cz) : partFn;
      for (var j = 0; j < 9; j++) { pos.push(p[i + j]); nor.push(n[i + j]); }
      part.push(pt, pt, pt); arm.push(armSide, armSide, armSide);
    }
  }
  if(distant){
    // Seven strips retain the same animated shader, palette and seat transforms.
    function strip(w,h,x,y,part,arm){
      var plane=new THREE.PlaneGeometry(w,h);
      plane.rotateY(Math.PI); plane.translate(x,y,0);
      add(plane,part,arm);
    }
    strip(.27,.45,0,.225,3,0);
    strip(.35,.52,0,.7,0,0);
    strip(.18,.16,0,1.03,1,0);
    strip(.19,.08,0,1.14,2,0);
    [-1,1].forEach(function(side){strip(.083,.49,.2*side,.67,5,side);});
    strip(.78,.12,0,1.36,4,0);
  } else {
  var legs = new THREE.BoxGeometry(0.3, 0.45, 0.2); legs.translate(0, 0.225, 0); add(legs, 3, 0);
  var torso = new THREE.CylinderGeometry(0.17, 0.14, 0.5, LOW_GFX ? 5 : 6); torso.scale(1, 1, 0.62); torso.translate(0, 0.7, 0); add(torso, 0, 0);
  var head = new THREE.SphereGeometry(0.105, LOW_GFX ? 5 : 6, LOW_GFX ? 3 : 4); head.scale(1, 1.08, 1); head.translate(0, 1.07, 0);
  add(head, function (cy, cz) { return (cy > 1.1 || (cz > 0.03 && cy > 1.02)) ? 2 : 1; }, 0);   // hair on top and at the back
  [-1, 1].forEach(function (s) {
    var a = new THREE.BoxGeometry(0.085, 0.5, 0.085, 1, LOW_GFX ? 2 : 3, 1); a.translate(0.2 * s, 0.92 - 0.25, 0);
    add(a, function (cy) { return cy < 0.92 - (LOW_GFX ? 0.3 : 0.36) ? 1 : 5; }, s);   // sleeve, then a skin-coloured hand
  });
  var scarf = new THREE.BoxGeometry(0.8, 0.13, 0.02); scarf.translate(0, 1.36, -0.06); add(scarf, 4, 0);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  geo.setAttribute('aArm', new THREE.Float32BufferAttribute(arm, 1));
  return geo;
}
var FAN_GEO = buildFanGeometry();
function crowdMaterial() {
  var m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = function (sh) {
    ['uTime', 'uExH', 'uExA', 'uClap', 'uWave', 'uWaveA'].forEach(function (k) { sh.uniforms[k] = crowdUniforms[k]; });
    sh.vertexShader = 'uniform float uTime, uExH, uExA, uClap, uWave, uWaveA;\nattribute float aPhase, aStyle, aAway, aPart, aArm;\n' +
      'attribute vec3 aShirt, aSkin, aHair;\nvarying vec3 vCC;\n' +
      sh.vertexShader.replace('#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\n' +
        'float ex = mix(uExH, uExA, aAway);\n' +
        'float me = clamp(ex * 1.7 - aPhase * 0.6, 0.0, 1.0);\n' +
        '#ifdef USE_INSTANCING\nvec4 wpI = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\n#else\nvec4 wpI = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);\n#endif\n' +
        'float dwv = mod(atan(wpI.z * 1.55, wpI.x) - uWave + 3.14159, 6.28318) - 3.14159;\n' +
        'float wv = uWaveA * exp(-dwv * dwv / 0.035);\n' +
        'me = max(me, wv);\n' +
        'float clapAmt = (aStyle > 0.5 && aStyle < 1.5) ? uClap * (1.0 - aAway) : 0.0;\n' +
        'float scarfAmt = aStyle > 1.5 ? max(uClap * (1.0 - aAway), me) : 0.0;\n' +
        'float side = 0.12 + 0.05 * sin(uTime * 0.7 + aPhase * 9.0), fwd = 0.1;\n' +
        'float cl = abs(sin(uTime * 6.2832 + aPhase * 0.4));\n' +
        'side = mix(side, -0.2 - 0.2 * cl, clapAmt); fwd = mix(fwd, 1.2, clapAmt);\n' +
        'float wav = sin(uTime * (6.0 + aPhase * 4.0) + aPhase * 20.0);\n' +
        'float up = me * (aStyle > 1.5 ? 0.0 : 1.0);\n' +
        'side = mix(side, 2.5 + 0.28 * wav, up); fwd = mix(fwd, -0.3, up);\n' +
        'side = mix(side, 2.75, scarfAmt); fwd = mix(fwd, -0.2, scarfAmt);\n' +
        'float th = side * aArm, czr = cos(th), szr = sin(th), cxr = cos(fwd), sxr = sin(fwd);\n' +
        'mat3 armR = abs(aArm) > 0.5 ? mat3(1.0, 0.0, 0.0, 0.0, cxr, sxr, 0.0, -sxr, cxr) * mat3(czr, szr, 0.0, -szr, czr, 0.0, 0.0, 0.0, 1.0) : mat3(1.0);\n' +
        'objectNormal = armR * objectNormal;')
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        'if (abs(aArm) > 0.5) { vec3 shp = vec3(0.2 * aArm, 0.92, 0.0); transformed = armR * (transformed - shp) + shp; }\n' +
        'if (aPart > 3.5 && aPart < 4.5) { transformed.x *= scarfAmt; transformed.y -= (1.0 - scarfAmt) * 0.9; }\n' +
        'float jmp = max(0.0, sin(uTime * (7.0 + aPhase * 3.0) + aPhase * 6.2831));\n' +
        'transformed.y += me * jmp * 0.42 * (1.0 - wv) + wv * 0.38 + 0.02 * sin(uTime * 1.7 + aPhase * 6.2831);\n' +
        'vec3 trous = aPhase < 0.5 ? vec3(0.16, 0.2, 0.3) : vec3(0.07, 0.07, 0.08);\n' +
        'vCC = aPart < 0.5 ? aShirt : aPart < 1.5 ? aSkin : aPart < 2.5 ? aHair : aPart < 3.5 ? trous : aShirt;\n' +
        'if (aPart > 3.5 && aPart < 4.5 && fract(position.x * 5.0 + 0.5) < 0.5) vCC = vec3(0.95);\n' +
        // Softer indirect light under the canopy and occlusion below shoulders.
        'float canopy = smoothstep(2.0,16.0,wpI.y);\n' +
        'vCC = mix(vCC,vec3(dot(vCC,vec3(.21,.72,.07))),.16);\n' +
        'vCC *= mix(vec3(.52,.61,.72),vec3(.12,.17,.26),canopy) * (.58+.42*aPhase) * (.48+.52*smoothstep(.38,1.06,position.y));');
    sh.fragmentShader = 'varying vec3 vCC;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vCC;');
  };
  return m;
}
var CROWD_MAT = crowdMaterial();
// waving flags on poles, held up by a few fans in each stand
var FLAG_GEO = (function () {
  var pole = new THREE.BoxGeometry(0.035, 1.9, 0.035); pole.translate(0, 0.95, 0);
  var cloth = new THREE.PlaneGeometry(1.15, 0.72, 10, 1); cloth.translate(0.58, 1.5, 0);
  var g1 = pole.toNonIndexed(), g2 = cloth.toNonIndexed();
  var pos = [].concat(Array.from(g1.attributes.position.array), Array.from(g2.attributes.position.array));
  var nor = [].concat(Array.from(g1.attributes.normal.array), Array.from(g2.attributes.normal.array));
  var pt = []; for (var i = 0; i < g1.attributes.position.count; i++) pt.push(0); for (i = 0; i < g2.attributes.position.count; i++) pt.push(1);
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(pt, 1));
  return g;
})();
var FLAG_MAT = (function () {
  var m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  m.onBeforeCompile = function (sh) {
    ['uTime', 'uExH', 'uExA'].forEach(function (k) { sh.uniforms[k] = crowdUniforms[k]; });
    sh.vertexShader = 'uniform float uTime, uExH, uExA;\nattribute float aPhase, aAway, aPart;\nattribute vec3 aShirt, aHair;\nvarying vec3 vCC, vC2;\nvarying vec2 vFP;\n' +
      sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        'float ex = mix(uExH, uExA, aAway);\n' +
        'float sp = 3.0 + ex * 6.0;\n' +
        'float ang = 0.35 * sin(uTime * (1.2 + ex * 2.5) + aPhase * 6.28) * (0.4 + ex);\n' +   // swing the whole flag side to side
        'float ca = cos(ang), sa = sin(ang);\n' +
        'if (aPart > 0.5) transformed.z += sin(position.x * 4.5 - uTime * sp + aPhase * 6.28) * 0.12 * position.x;\n' +
        'transformed.xy = vec2(ca * transformed.x - sa * transformed.y, sa * transformed.x + ca * transformed.y);\n' +
        'vCC = aPart < 0.5 ? vec3(0.55) : aShirt; vC2 = aPart < 0.5 ? vec3(0.55) : aHair; vFP = position.xy;');
    sh.fragmentShader = 'varying vec3 vCC, vC2;\nvarying vec2 vFP;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= (fract(vFP.x * 2.6) < 0.5 ? vCC : vC2);');
  };
  return m;
})();
var STAND_CONCRETE = new THREE.MeshLambertMaterial({ color: 0x59636e });
var STAND_SEAT = new THREE.MeshLambertMaterial({ color: 0x23324a });
var STAND_DARK = new THREE.MeshLambertMaterial({ color: 0x161c24 });
var ROOF_MAT = new THREE.MeshLambertMaterial({ color: 0xc9ced4, side: THREE.DoubleSide });
var ROOF_LIGHT = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
var AISLE_MAT = new THREE.MeshLambertMaterial({ color: 0x7d8792 });
function ledTexture() {
  var c = document.createElement('canvas');
  c.width = 1024; c.height = 32;
  var g = c.getContext('2d');
  var brands = ['MERIDIAN AIR', 'VOLT COLA', 'NORDPEAK', 'AURUM BANK', 'STRIDE 90', 'LUMA TEL', 'HARDY 3D'];
  var cols = ['#0b2a66', '#7a0d0d', '#0f3d14', '#2c0b52', '#7a3300', '#00363a', '#8a1010'];
  for (var i = 0; i < 7; i++) {
    g.fillStyle = cols[i]; g.fillRect(i * 147, 0, 147, 32);
    g.fillStyle = '#ffffff'; g.font = 'bold 17px Arial'; g.textAlign = 'center';
    g.fillText(brands[i], i * 147 + 73, 23);
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
// stair profile: u = distance away from the pitch, v = height
function stairShape(u0, v0, rows, depth, rise) {
  var sh = new THREE.Shape();
  sh.moveTo(u0, 0);
  sh.lineTo(u0, v0);
  var u = u0, v = v0;
  for (var r = 0; r < rows; r++) { u += depth; sh.lineTo(u - depth, v + rise); v += rise; sh.lineTo(u, v); }
  sh.lineTo(u, 0);
  sh.lineTo(u0, 0);
  return sh;
}
var STAND_ROWD = 0.85;
var STAND_TIERS = [
  { u0: 0, v0: 0.9, rows: 16, rise: 0.42 },
  { u0: 15.4, v0: 9.2, rows: 14, rise: 0.62 }
];
STAND_TIERS.forEach(function (t) { t.top = t.v0 + t.rows * t.rise; t.end = t.u0 + t.rows * STAND_ROWD; });
var STAND_BACK_H = STAND_TIERS[1].top + 5.5;
var FAN_GAP = LOW_GFX ? 1.45 : 0.72;
var SKIN_TONES = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b4226, 0xf5d0b0, 0xa0673f];
var FAN_HAIR = [0x1a1410, 0x1a1410, 0x2b1d14, 0x3d2816, 0x5a3a22, 0x9c7a48, 0x8a8a8a, 0xc9a36a, 0x141414];
// fill seats[] ([x, y, z, rotY] in the parent's frame) with a crowd mesh
function addCrowd(parent, seats, away) {
  var n = seats.length;
  var mesh = new THREE.InstancedMesh(FAN_GEO.clone(), CROWD_MAT, n);
  var g = mesh.geometry;
  var phase = new Float32Array(n), style = new Float32Array(n), aw = new Float32Array(n);
  var shirt = new Float32Array(n * 3), skin = new Float32Array(n * 3), hair = new Float32Array(n * 3);
  var mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), sc = new THREE.Vector3();
  var flags = [];
  seats.forEach(function (st, i) {
    var s = rand(0.91, 1.16);
    q.setFromEuler(e.set(0, st[3] || 0, 0));
    mtx.compose(new THREE.Vector3(st[0], st[1], st[2]), q, sc.set(s*1.15, s * rand(0.94, 1.13), s));
    mesh.setMatrixAt(i, mtx);
    phase[i] = Math.random();
    var r = Math.random();
    style[i] = r < 0.3 ? 1 : r < 0.4 ? 2 : 0;
    aw[i] = away ? 1 : 0;
    col.setHex(pick(SKIN_TONES)).toArray(skin, i * 3);
    if (Math.random() < 0.1) col.setHex(pick(SKIN_TONES)).multiplyScalar(0.9);   // bald or shaved
    else col.setHex(pick(FAN_HAIR));
    col.toArray(hair, i * 3);
    if (Math.random() < (LOW_GFX ? 0.008 : 0.012)) flags.push([st[0], st[1] + 0.85, st[2] - 0.05, st[3] || 0, Math.random()]);
  });
  g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  g.setAttribute('aStyle', new THREE.InstancedBufferAttribute(style, 1));
  g.setAttribute('aAway', new THREE.InstancedBufferAttribute(aw, 1));
  g.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 3));
  g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
  g.setAttribute('aHair', new THREE.InstancedBufferAttribute(hair, 3));
  var far=buildFanGeometry(true);
  Object.keys(g.attributes).forEach(function(key){
    if(g.attributes[key].isInstancedBufferAttribute) far.setAttribute(key,g.attributes[key]);
  });
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius+=1;
  mesh.onBeforeRender=function(renderer,scene,cam){
    // Select for the following frame without touching the active draw buffers.
    var range=[0,20,36,65][graphics.selectedIndex];
    var distance=parent===arenaEnds ? Infinity : Math.abs(parent.worldToLocal(cam.position.clone()).z);
    mesh.geometry=distance<range ? g : far;
  };
  mesh.geometry=far;
  parent.add(mesh);
  var fm = null;
  if (flags.length) {
    fm = new THREE.InstancedMesh(FLAG_GEO.clone(), FLAG_MAT, flags.length);
    var fp = new Float32Array(flags.length), fa = new Float32Array(flags.length);
    flags.forEach(function (f, i) {
      q.setFromEuler(e.set(0, f[3], 0));
      mtx.compose(new THREE.Vector3(f[0], f[1], f[2]), q, sc.set(1, 1, 1));
      fm.setMatrixAt(i, mtx); fp[i] = f[4]; fa[i] = away ? 1 : 0;
    });
    fm.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(fp, 1));
    fm.geometry.setAttribute('aAway', new THREE.InstancedBufferAttribute(fa, 1));
    fm.geometry.setAttribute('aShirt', new THREE.InstancedBufferAttribute(new Float32Array(flags.length * 3), 3));
    fm.geometry.setAttribute('aHair', new THREE.InstancedBufferAttribute(new Float32Array(flags.length * 3), 3));
    fm.frustumCulled = false;
    parent.add(fm);
    crowdFlags.push({ mesh: fm, away: away });
  }
  window.__fsDebug = window.__fsDebug || { crowd: [] };
  window.__fsDebug.crowd.push(mesh);
  var entry = { mesh: mesh, seats: seats, away: away, flags: fm };
  crowdMeshes.push(entry);
  return entry;
}
function bannerTexture(text, bgHex, fgHex) {
  var c = document.createElement('canvas'); c.width = 512; c.height = 72;
  var g = c.getContext('2d');
  var bg = '#' + bgHex.toString(16).padStart(6, '0'), fg = '#' + fgHex.toString(16).padStart(6, '0');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 72);
  g.fillStyle = fg; g.fillRect(0, 4, 512, 5); g.fillRect(0, 63, 512, 5);
  g.font = 'bold 44px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  var w = g.measureText(text).width; if (w > 480) g.font = 'bold ' + Math.floor(44 * 480 / w) + 'px Arial Black, Arial';
  g.fillStyle = fg; g.fillText(text, 256, 38);
  var t = new THREE.CanvasTexture(c);
  return t;
}
// Batch all stair rails, tunnel surrounds and safety markings per stand.
function addTerraceDetails(grp,len,tiers,aisles) {
  var pieces=[];
  function bar(x,y,z,w,h,d,color,tilt) {
    pieces.push([x,y,z,w,h,d,color,tilt||0]);
  }
  tiers.forEach(function(t) {
    var slope=Math.atan2(t.rise,STAND_ROWD);
    var rail=0x909da6;
    [0.45,0.94].forEach(function(y){bar(0,t.v0+y,t.u0-.12,len,.05,.05,rail);});
    for(var x=-len/2;x<len/2;x+=2) bar(x,t.v0+.48,t.u0-.12,.045,.96,.045,rail);
    aisles.forEach(function(x,i) {
      var centre=x+.6;
      var portal=i%2===0;
      var count=portal?t.rows-5:t.rows;
      for(var r=0;r<count;r++){
        var y=t.v0+(r+1)*t.rise,z=t.u0+r*STAND_ROWD;
        bar(centre,y+.023,z+.04,1.15,.03,.09,0xeab552);
        if(r%3===0) bar(centre,y+.42,z+.28,.055,.84,.055,rail);
      }
      bar(centre,t.v0+count*t.rise/2+1.0,t.u0+count*STAND_ROWD/2,
          .065,.065,count*Math.hypot(t.rise,STAND_ROWD),0xf7b532,-slope);
      if(!portal) return;
      var y=t.v0+count*t.rise,z=t.u0+count*STAND_ROWD-.07;
      bar(centre,y+1.26,z,2.9,2.52,.21,0x434e5b);
      bar(centre,y+1.09,z-.12,2.46,2.18,.05,0x080e18);
      bar(centre,y+2.34,z-.12,.64,.2,.05,0x23cb95);
      for(var side of [-1,1]){
        bar(centre+side*1.26,y+1,z-.18,.085,2,.05,0xe8b14c);
        bar(centre+side*.97,y+.89,z-.16,.055,1.78,.05,0x263647);
      }
    });
  });
  var mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),pieces.length);
  var m=new THREE.Matrix4(),v=new THREE.Vector3(),col=new THREE.Color();
  pieces.forEach(function(b,i){
    m.makeRotationX(b[7]).scale(v.set(b[3],b[4],b[5])).setPosition(b[0],b[1],b[2]);
    mesh.setMatrixAt(i,m); mesh.setColorAt(i,col.setHex(b[6]));
  });
  grp.add(mesh);
}
function buildStand(len, inset, rotY, away) {
  var grp = new THREE.Group();
  var tiers = STAND_TIERS, ROWD = STAND_ROWD;
  // aisles: stair strips every ~14 m where nobody stands
  var aisleXs = [];
  for (var ax = -len / 2 + 14; ax < len / 2 - 6; ax += 14) aisleXs.push(ax);
  // concrete + seating (extruded along the stand's length, local x)
  tiers.forEach(function (t) {
    var geo = new THREE.ExtrudeGeometry(stairShape(t.u0, t.v0, t.rows, ROWD, t.rise), { depth: len, bevelEnabled: false });
    var m = new THREE.Mesh(geo, STAND_SEAT);
    m.rotation.y = -Math.PI / 2;          // shape x(u) -> local z, extrusion -> local x
    m.position.x = len / 2;
    m.receiveShadow = true;
    grp.add(m);
    aisleXs.forEach(function (x) {
      var ag = new THREE.ExtrudeGeometry(stairShape(t.u0, t.v0, t.rows, ROWD, t.rise), { depth: 1.1, bevelEnabled: false });
      var am = new THREE.Mesh(ag, AISLE_MAT);
      am.rotation.y = -Math.PI / 2; am.position.set(x + 1.15, 0.012, -0.005);
      grp.add(am);
    });
  });
  addTerraceDetails(grp,len,tiers,aisleXs);
  // concourse slab + balcony fascia between tiers, with a scrolling LED ribbon
  var conc = new THREE.Mesh(new THREE.BoxGeometry(len, 1.6, 1.8), STAND_DARK);
  conc.position.set(0, tiers[0].top + 0.2, tiers[0].end + 0.9);
  grp.add(conc);
  var ribbonTex = ledTexture();
  ribbonTex.repeat.set(len / 60, 1);
  var ribbon = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.9), new THREE.MeshBasicMaterial({ map: ribbonTex }));
  ribbon.position.set(0, tiers[1].v0 - 0.7, tiers[1].u0 - 0.02);
  ribbon.rotation.y = Math.PI;
  grp.add(ribbon);
  ledRibbons.push(ribbonTex);
  // front wall of the lower tier, with supporters' banners hung over it
  var wall = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.3), STAND_CONCRETE);
  wall.position.set(0, 0.55, -0.15);
  grp.add(wall);
  var nB = Math.max(2, Math.floor(len / 22));
  for (var b = 0; b < nB; b++) {
    var bm = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.05), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    bm.position.set(-len / 2 + (b + 0.5) * len / nB + rand(-2, 2), 0.6, -0.32);
    bm.rotation.y = Math.PI;
    grp.add(bm);
    standBanners.push({ mesh: bm, away: away, idx: standBanners.length });
  }
  // back wall + roof (cantilevered, sloping slightly up toward the pitch) with trusses and a light strip
  var backH = STAND_BACK_H;
  var back = new THREE.Mesh(new THREE.BoxGeometry(len, backH, 0.6), STAND_DARK);
  back.position.set(0, backH / 2, tiers[1].end + 0.3);
  grp.add(back);
  var roofLen = tiers[1].end - 7;
  var roof = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 0.45, roofLen), ROOF_MAT);
  roof.position.set(0, backH - 0.6, tiers[1].end - roofLen / 2);
  roof.rotation.x = 0.06;
  roof.castShadow = true;
  grp.add(roof);
  var fasciaY = backH - 0.1 + Math.sin(0.06) * roofLen / 2;
  var fascia = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 1.3, 0.3), STAND_DARK);
  fascia.position.set(0, fasciaY, 7);
  grp.add(fascia);
  var strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 0.5), ROOF_LIGHT);
  strip.position.set(0, fasciaY - 0.75, 7.4);
  grp.add(strip);
  var trussMat = STAND_CONCRETE;
  for (var tx = -len / 2 + 6; tx <= len / 2 - 5; tx += 12) {
    var tr = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, roofLen + 1), trussMat);
    tr.position.set(tx, backH + 0.2, tiers[1].end - roofLen / 2);
    tr.rotation.x = 0.06;
    grp.add(tr);
    var tie = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, roofLen * 0.9, 5), trussMat);
    tie.position.set(tx, backH + 2.2, tiers[1].end - roofLen * 0.45);
    tie.rotation.x = Math.PI / 2 - 0.12;
    grp.add(tie);
    var mast = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 0.4), trussMat);
    mast.position.set(tx, backH + 2, tiers[1].end + 0.2);
    grp.add(mast);
  }
  // supporters: one per seat, a few empty seats, nobody standing in the aisles
  var seats = [];
  tiers.forEach(function (t) {
    for (var r = 0; r < t.rows; r++) {
      var zU = t.u0 + r * ROWD + ROWD * 0.55;
      var yV = t.v0 + (r + 1) * t.rise;
      for (var xx = -len / 2 + 0.6; xx < len / 2 - 0.4; xx += FAN_GAP) {
        if (Math.random() < 0.06) continue;
        var inAisle = false;
        for (var k = 0; k < aisleXs.length; k++) {
          var opening=k%2===0 && r>=t.rows-5;
          if(Math.abs(xx-aisleXs[k]-.6)<(opening?1.6:.7)) inAisle=true;
        }
        if (inAisle) continue;
        seats.push([xx + rand(-0.06, 0.06), yV, zU, rand(-0.12, 0.12)]);
      }
    }
  });
  var entry = addCrowd(grp, seats, away);
  entry.len = len; entry.end = rotY < 0 ? 'home' : rotY > 0 && rotY < 3 ? 'away' : 'side';
  // place: local z points away from the pitch
  grp.rotation.y = rotY;
  var dirX = Math.sin(rotY), dirZ = Math.cos(rotY);
  grp.position.set(dirX * inset, 0, dirZ * inset);
  scene.add(grp);
  return grp;
}
// near (camera) side, far side, and both ends (the end at +x is the away end)
buildStand(FIELD_L + 18, HALF_W + 7, 0, false);
buildStand(FIELD_L + 18, HALF_W + 7, Math.PI, false);
var arenaEnds=new THREE.Group(), localEnds=new THREE.Group();
scene.add(arenaEnds,localEnds);
arenaEnds.add(buildStand(FIELD_W + 14, HALF_L + 7, Math.PI / 2, true));
arenaEnds.add(buildStand(FIELD_W + 14, HALF_L + 7, -Math.PI / 2, false));
// corner stands close the bowl: each row is an L that continues the side and end rows around the corner
(function () {
  var box = new THREE.BoxGeometry(1, 1, 1);
  var parts = [];   // [cx, cy, cz, sx, sy, sz, mat]
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) {
    var X0 = HALF_L + 7, Z0 = HALF_W + 7, sideEnd = (FIELD_L + 18) / 2 - X0;   // side stands reach 2 m past X0
    function L(ua, ub, h, y0, mat) {   // an L-shaped block from distance ua to ub, height h
      var hh = h - (y0 || 0), yc = (y0 || 0) + hh / 2;
      parts.push([q[0] * (X0 + (ua + ub) / 2), yc, q[1] * (Z0 + ub / 2), ub - ua, hh, ub, mat]);
      if (ua > sideEnd) parts.push([q[0] * (X0 + (sideEnd + ua) / 2), yc, q[1] * (Z0 + (ua + ub) / 2), ua - sideEnd, hh, ub - ua, mat]);
    }
    var seats = [];
    STAND_TIERS.forEach(function (t, ti) {
      for (var r = 0; r < t.rows; r++) {
        var ua = t.u0 + r * STAND_ROWD, ub = ua + STAND_ROWD, top = t.v0 + (r + 1) * t.rise;
        L(ua, ub, top, 0, STAND_SEAT);
        var u = ua + STAND_ROWD * 0.55;
        // leg A continues the end stand, leg B continues the side stand
        for (var dz = 0.4; dz < u; dz += FAN_GAP) if (Math.random() > 0.06) seats.push([q[0] * (X0 + u), top, q[1] * (Z0 + dz)]);
        for (var dx = sideEnd + 0.4; dx < u - 0.3; dx += FAN_GAP) if (Math.random() > 0.06) seats.push([q[0] * (X0 + dx), top, q[1] * (Z0 + u)]);
      }
      if (ti === 0) L(t.end, STAND_TIERS[1].u0, t.top + 1.0, 0, STAND_DARK);   // concourse
    });
    var t1 = STAND_TIERS[1];
    L(t1.end, t1.end + 0.6, STAND_BACK_H, 0, STAND_DARK);   // back wall
    L(7, t1.end + 0.6, STAND_BACK_H - 0.35, STAND_BACK_H - 0.85, ROOF_MAT);   // roof
    // each fan turns to face the centre circle
    seats.forEach(function (s) { s[3] = Math.atan2(s[0], s[2]); });
    addCrowd(arenaEnds, seats, false).end = 'corner';
  });
  var byMat = new Map();
  parts.forEach(function (p) { if (!byMat.has(p[6])) byMat.set(p[6], []); byMat.get(p[6]).push(p); });
  var m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  byMat.forEach(function (list, mat) {
    var im = new THREE.InstancedMesh(box, mat, list.length);
    list.forEach(function (p, i) { m4.compose(v.set(p[0], p[1], p[2]), qq, s3.set(p[3], p[4], p[5])); im.setMatrixAt(i, m4); });
    im.receiveShadow = true;
    arenaEnds.add(im);
  });
})();
function skylineMaterial(seed){
  var c=document.createElement('canvas'), rng=seededRng(seed);
  c.width=128; c.height=256;
  var g=c.getContext('2d');
  g.fillStyle=seed%2?'#465363':'#354050';
  g.fillRect(0,0,128,256);
  for(var row=0;row<10;row++){
    g.fillStyle='#2a3442'; g.fillRect(0,row*25,128,3);
    for(var col=0;col<6;col++){
      var x=col*21+4, y=row*25+6;
      g.fillStyle=rng()<.14?'#dbac6b':rng()<.65?'#1a2736':'#627283';
      g.fillRect(x,y,13,14);
      g.fillStyle='#1a283688'; g.fillRect(x+6,y,1,14);
    }
  }
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),fog:true});
}
var skyline=[skylineMaterial(179),skylineMaterial(364)];
// Riverside shares the touchline stands with the league venue. Behind
// each goal a short terrace opens onto the skyline and lighting pylons.
[-1,1].forEach(function(side){
  var end=new THREE.Group(), seats=[], rng=seededRng(578+side);
  end.rotation.y=side*Math.PI/2;
  end.position.x=side*(HALF_L+7);
  localEnds.add(end);
  function block(x,y,z,w,h,d,material){
    var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    m.position.set(x,y,z); end.add(m);
  }
  for(var r=0;r<9;r++){
    var height=.9+r*.43;
    block(0,height/2,r*.87,62,height,.88,STAND_SEAT);
    for(var i=-40;i<=40;i++){
      if(i%14 && rng()>.15) seats.push([i*.74,height,r*.87,0]);
    }
  }
  addCrowd(end,seats,side>0).end=side>0?'away':'home';
  block(0,2.6,7.6,62,5.2,.35,STAND_DARK);
  [-26,26].forEach(function(x){
    block(x,10,8,.38,20,.38,STAND_CONCRETE);
    block(x,20,8,5.4,2.8,.45,STAND_DARK);
    for(var j=0;j<3;j++) block(x,19.22+j*.78,7.74,5,.57,.09,ROOF_LIGHT);
  });
  for(var k=-8;k<=8;k++){
    var h=5+rng()*14;
    block(k*10,h/2,38+rng()*20,10,h,12,skyline[Math.abs(k)%2]);
  }
});
var venue=document.getElementById('venue');
venue.parentNode.addEventListener('click',function(e){e.stopPropagation();});
venue.addEventListener('keydown',function(e){e.stopPropagation();});
venue.onchange=function(){
  localEnds.visible=venue.selectedIndex===1;
  arenaEnds.visible=!localEnds.visible;
  venue.blur();
};
venue.onchange();
// the ground outside the stadium
(function () {
  var outside = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: 0x1b2321 }));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -0.06;
  scene.add(outside);
})();
// fans wear their team's colours: home colours everywhere, the away end (behind the right goal) for the visitors;
// the home end makes a striped mosaic, and the banners carry the club names
function secondColour(hex) {
  var c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
  return hsl.l > 0.75 ? 0x1a1a1a : 0xffffff;
}
function paintCrowd(homeHex, awayHex, homeName, awayName, homeShort) {
  var col = new THREE.Color();
  var neutral = [0xeceff1, 0x263238, 0x546e7a, 0x8d6e63, 0x345372, 0x243144, 0x202333];
  var h2 = secondColour(homeHex), a2 = secondColour(awayHex);
  crowdMeshes.forEach(function (cm) {
    var attr = cm.mesh.geometry.attributes.aShirt;
    cm.seats.forEach(function (st, i) {
      var r = Math.random(), hex;
      if (cm.away) hex = r < 0.74 ? awayHex : (r < 0.86 ? a2 : pick(neutral));
      else if (cm.end === 'home') hex = r < 0.9 ? (Math.floor((st[0] + 200) / 3.2) % 2 ? homeHex : h2) : pick(neutral);
      else hex = r < 0.46 ? homeHex : (r < 0.6 ? h2 : pick(neutral));
      col.setHex(hex).multiplyScalar(rand(0.78, 1.04)).toArray(attr.array, i * 3);
    });
    attr.needsUpdate = true;
  });
  crowdFlags.forEach(function (cf) {
    var a = cf.mesh.geometry.attributes.aShirt, b = cf.mesh.geometry.attributes.aHair;
    for (var i = 0; i < cf.mesh.count; i++) {
      col.setHex(cf.away ? awayHex : homeHex).toArray(a.array, i * 3);
      col.setHex(cf.away ? a2 : h2).toArray(b.array, i * 3);
    }
    a.needsUpdate = b.needsUpdate = true;
  });
  if (homeName) {
    var hn = homeName.toUpperCase(), an = (awayName || '').toUpperCase(), hs = (homeShort || '').toUpperCase();
    var homeTexts = [hn, 'COME ON ' + hs, 'WE ARE ' + hn, '★ ' + hn + ' ★', 'OUR CLUB · OUR CITY', hn + ' TILL I DIE', 'NORTH STAND ULTRAS', 'ALL THE WAY ' + hs];
    standBanners.forEach(function (sb, i) {
      var old = sb.mesh.material.map;
      var away = sb.away, flip = i % 3 === 1;
      var text = away ? (i % 2 ? an : 'AWAY DAYS · ' + an) : homeTexts[i % homeTexts.length];
      var bg = away ? (flip ? a2 : awayHex) : (flip ? h2 : homeHex), fg = away ? (flip ? awayHex : a2) : (flip ? homeHex : h2);
      sb.mesh.material.map = bannerTexture(text, bg, fg);
      sb.mesh.material.needsUpdate = true;
      if (old) old.dispose();
    });
  }
}
// sponsor boards (fictional brands) — a proper broadcast touch
function adBoardTexture() {
  var c = document.createElement('canvas');
  c.width = 1024; c.height = 48;
  var g = c.getContext('2d');
  var brands = ['MERIDIAN AIR', 'VOLT COLA', 'NORDPEAK', 'AURUM BANK', 'STRIDE 90', 'LUMA TEL'];
  var cols = ['#0d47a1', '#b71c1c', '#1b5e20', '#4a148c', '#e65100', '#006064'];
  for (var i = 0; i < 6; i++) {
    g.fillStyle = cols[i];
    g.fillRect(i * 171, 0, 171, 48);
    g.fillStyle = '#ffffff';
    g.font = 'bold 22px Arial';
    g.textAlign = 'center';
    g.fillText(brands[i], i * 171 + 85, 32);
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}
var adTex = adBoardTexture();
// pitch-side LED boards: they scroll, and flash GOAL in the scorers' colours
var BOARD_MAT = new THREE.MeshBasicMaterial({ map: adTex });
var boardGoalTex = null, boardFlashT = 0;
[-1, 1].forEach(function (s) {
  var board = new THREE.Mesh(new THREE.BoxGeometry(FIELD_L + 8, 1, 0.3), BOARD_MAT);
  board.position.set(0, 0.5, s * (HALF_W + 4));
  scene.add(board);
});
[-1, 1].forEach(function (s) {   // behind each goal too, either side of the net
  [-1, 1].forEach(function (z) {
    var board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 22), BOARD_MAT);
    board.position.set(s * (HALF_L + 4), 0.5, z * 17);
    scene.add(board);
  });
});
function flashBoards(team) {
  var c = document.createElement('canvas'); c.width = 1024; c.height = 48;
  var g = c.getContext('2d');
  var bg = '#' + team.def.color.toString(16).padStart(6, '0');
  for (var i = 0; i < 4; i++) {
    g.fillStyle = i % 2 ? '#111' : bg; g.fillRect(i * 256, 0, 256, 48);
    g.fillStyle = i % 2 ? '#ffd54f' : '#fff'; g.font = 'bold 26px Arial'; g.textAlign = 'center';
    g.fillText(i % 2 ? 'GOAL!' : team.short + ' GOAL', i * 256 + 128, 33);
  }
  if (boardGoalTex) boardGoalTex.dispose();
  boardGoalTex = new THREE.CanvasTexture(c); boardGoalTex.wrapS = THREE.RepeatWrapping; boardGoalTex.repeat.set(3, 1);
  BOARD_MAT.map = boardGoalTex; BOARD_MAT.needsUpdate = true;
  boardFlashT = 7;
}
function updateBoards(dt) {
  adTex.offset.x = (adTex.offset.x + dt * 0.02) % 1;
  if (boardFlashT > 0) {
    boardFlashT -= dt;
    boardGoalTex.offset.x = (boardGoalTex.offset.x + dt * 0.25) % 1;
    BOARD_MAT.color.setScalar(0.75 + 0.25 * Math.sin(boardFlashT * 12));
    if (boardFlashT <= 0) { BOARD_MAT.map = adTex; BOARD_MAT.color.setScalar(1); BOARD_MAT.needsUpdate = true; }
  }
}
// jumbotron screen above the far stand — live score & clock
var jumboCanvas = document.createElement('canvas');
jumboCanvas.width = 512; jumboCanvas.height = 160;
var jumboTex = new THREE.CanvasTexture(jumboCanvas);
(function () {
  var frame2 = new THREE.Mesh(new THREE.BoxGeometry(26, 8.6, 1),
    new THREE.MeshLambertMaterial({ color: 0x1a2330 }));
  frame2.position.set(-HALF_L - 15, 17, 0);
  frame2.rotation.y = Math.PI / 2;
  arenaEnds.add(frame2);
  var screen2 = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 7.4),
    new THREE.MeshBasicMaterial({ map: jumboTex }));
  screen2.position.set(-HALF_L - 14.4, 17, 0);
  screen2.rotation.y = Math.PI / 2;
  arenaEnds.add(screen2);
  var smallScreen=screen2.clone(), smallFrame=frame2.clone();
  [smallScreen,smallFrame].forEach(function(m){
    m.scale.setScalar(.52); m.position.y=7.5; localEnds.add(m);
  });
  [-4,4].forEach(function(z){
    var support=new THREE.Mesh(new THREE.BoxGeometry(.45,7,.45),STAND_DARK);
    support.position.set(-HALF_L-15,3.5,z); localEnds.add(support);
  });
})();
var jumboTimer = 0;
function updateJumbotron(dt) {
  jumboTimer -= dt;
  if (jumboTimer > 0) return;
  jumboTimer = 0.5;
  var g = jumboCanvas.getContext('2d');
  g.fillStyle = '#04070c';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#22314a';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 506, 154);
  if (teams.length) {
    g.textAlign = 'center';
    g.fillStyle = '#ffd54f';
    g.font = 'bold 34px Arial';
    g.fillText(displayClock(), 256, 44);
    g.fillStyle = '#ffffff';
    g.font = 'bold 52px Arial';
    g.fillText(home.short + '  ' + home.score + ' - ' + away.score + '  ' + away.short, 256, 110);
    g.fillStyle = '#5a7a9c';
    g.font = '20px Arial';
    g.fillText(trainingMode ? 'TRAINING SESSION' : fixtureTitle(match.fixture || { type: 'league' }).toUpperCase().slice(0, 42), 256, 144);
  }
  jumboTex.needsUpdate = true;
}

// floodlight towers (they glow when the match is at night)
var floodHeads = [];
[[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) {
  // towers stand outside the corner stands now that the bowl is closed
  var px2 = q[0] * (HALF_L + 7 + 31), pz2 = q[1] * (HALF_W + 7 + 31);
  var pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 46, 8),
    new THREE.MeshLambertMaterial({ color: 0x546e7a }));
  pole2.position.set(px2, 23, pz2);
  scene.add(pole2);
  var head2 = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x37474f }));
  head2.position.set(px2, 47, pz2);
  head2.lookAt(0, 0, 0);
  scene.add(head2);
  floodHeads.push(head2);
});
// corner flags
[-1, 1].forEach(function (sx) {
  [-1, 1].forEach(function (sz) {
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6),
      new THREE.MeshLambertMaterial({ color: 0xffe082 }));
    pole.position.set(sx * HALF_L, 0.75, sz * HALF_W);
    scene.add(pole);
    var flag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xe53935, side: THREE.DoubleSide }));
    flag.position.set(sx * HALF_L - sx * 0.24, 1.32, sz * HALF_W);
    scene.add(flag);
  });
});

// ---------- Goals ----------
var postMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
function netTexture() {
  var c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  var g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 1.5;
  for (var i2 = 0; i2 <= 128; i2 += 10) {
    g.beginPath(); g.moveTo(i2, 0); g.lineTo(i2, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i2); g.lineTo(128, i2); g.stroke();
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}
var netMat = new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
var goalNets=[];
function rippleNet(dt){
  goalNets.forEach(function(net){
    if(net.t>=1.45) return;
    net.t+=dt;
    var a=net.mesh.geometry.attributes.position;
    for(var i=0;i<a.count;i++){
      var z=-a.getX(i), y=a.getY(i)+GOAL_H/2;
      var d=Math.hypot(z-net.z,y-net.y), t=net.t-d*.065;
      var pin=clamp(Math.min(GOAL_W/2-Math.abs(z),y,GOAL_H-y)*3,0,1);
      a.setZ(i,t<=0 || net.t>=1.45 ? 0 :
        net.power*pin*Math.sin(18*t)*Math.exp(-4*t-.62*d));
    }
    a.needsUpdate=true;
  });
}
function buildGoal(sideX) {
  var grp = new THREE.Group();
  [-GOAL_W / 2, GOAL_W / 2].forEach(function (z) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(POST_R, POST_R, GOAL_H, 10), postMat);
    post.position.set(0, GOAL_H / 2, z);
    grp.add(post);
  });
  var bar = new THREE.Mesh(new THREE.CylinderGeometry(POST_R, POST_R, GOAL_W, 10), postMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, GOAL_H, 0);
  grp.add(bar);
  var depth = 1.9;
  var back = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_W, GOAL_H,48,18), netMat);
  back.position.set(sideX > 0 ? depth : -depth, GOAL_H / 2, 0);
  back.rotation.y = Math.PI / 2;
  grp.add(back);
  goalNets.push({mesh:back,side:Math.sign(sideX),t:2});
  var top = new THREE.Mesh(new THREE.PlaneGeometry(depth, GOAL_W), netMat);
  top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2;
  top.position.set(sideX > 0 ? depth / 2 : -depth / 2, GOAL_H, 0);
  grp.add(top);
  [-GOAL_W / 2, GOAL_W / 2].forEach(function (z) {
    var side = new THREE.Mesh(new THREE.PlaneGeometry(depth, GOAL_H), netMat);
    side.position.set(sideX > 0 ? depth / 2 : -depth / 2, GOAL_H / 2, z);
    grp.add(side);
  });
  grp.position.x = sideX;
  scene.add(grp);
}
buildGoal(HALF_L);
buildGoal(-HALF_L);

// ---------- Ball ----------
// Twelve pentagons and twenty hexagons. Sample the panel boundaries on
// the sphere so the seams meet across the texture wrap and both poles.
function ballTexture() {
  var c = document.createElement('canvas'), w = c.width = 512, h = c.height = 256;
  var ctx = c.getContext('2d'), pixels = ctx.createImageData(w,h);
  var panels = [], phi = (1 + Math.sqrt(5)) / 2;
  function panel(x,y,z,weight) {
    var v = new THREE.Vector3(x,y,z).normalize();
    v.bias = weight;
    panels.push(v);
  }
  for (var i of [-1,1]) for (var j of [-1,1]) {
    panel(0,i,j*phi,-0.038);
    panel(i,j*phi,0,-0.038);
    panel(i*phi,0,j,-0.038);
  }
  // Face normals of the icosahedron.
  for (var i of [-1,1]) for (var j of [-1,1]) {
    for (var k of [-1,1]) panel(i,j,k,0);
    panel(0,i*phi,j/phi,0);
    panel(i*phi,j/phi,0,0);
    panel(i/phi,0,j*phi,0);
  }
  for (var y=0;y<h;y++) {
    var lat = Math.PI*(y+.5)/h, r = Math.sin(lat), ny = Math.cos(lat);
    for (var x=0;x<w;x++) {
      var lon = Math.PI*2*(x+.5)/w, nx = r*Math.cos(lon), nz = r*Math.sin(lon);
      var best=-2, second=-2, id=0;
      for (var n=0;n<panels.length;n++) {
        var v=panels[n], d=nx*v.x+ny*v.y+nz*v.z+v.bias;
        if (d>best) { second=best; best=d; id=n; }
        else if (d>second) second=d;
      }
      var gap=best-second, off=4*(y*w+x);
      var ink = gap<.004 ? 0x627487 : id<12 ? (gap>.021 && gap<.032 ? 0x38eac8 : 0x101b33) : 0xfaffff;
      pixels.data[off]=ink>>16; pixels.data[off+1]=(ink>>8)&255;
      pixels.data[off+2]=ink&255; pixels.data[off+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  var tex = new THREE.CanvasTexture(c);
  tex.wrapS=THREE.RepeatWrapping;
  return tex;
}
var ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL_R, 32, 24),
  new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: .56 })
);
ballMesh.castShadow = true;
scene.add(ballMesh);
var ball = {
  pos: new THREE.Vector3(0, BALL_R, 0),
  vel: new THREE.Vector3(),
  carrier: null,
  lastTouchTeam: null,
  kickCooldown: 0,
  lastKicker: null,
  restartProtect: 0,
  inPlayGrace: 0,         // suppress out-of-play calls just after restart kicks
  offside: null           // players flagged offside at the moment of the last kick
};

// ---------- Humanoid factory ----------
var SKIN_TONES = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0x6b4226, 0xa0673f];
var HAIR_COLORS = [0x1a1a1a, 0x2b2b2b, 0x3b2b20, 0x5a3825, 0x8b5a2b, 0xd8b26a];

function numberTexture(num, kitHex, name) {
  var c = document.createElement('canvas');
  c.width=512; c.height=640;
  var g=c.getContext('2d');
  g.scale(2,2);
  var light=((kitHex>>16)&255)*.299+((kitHex>>8)&255)*.587+(kitHex&255)*.114>140;
  g.fillStyle=light?'#10192b':'#fffdf6';
  g.strokeStyle=light?'#fffdf6':'#10192b';
  g.textAlign='center';g.lineJoin='round';
  function print(text,size,y,width){
    g.font='900 '+size+'px Arial';
    g.lineWidth=size*.023;
    g.strokeText(text,128,y,width);
    g.fillText(text,128,y,width);
  }
  if(name)print(name.trim().split(/\s+/).pop().toUpperCase(),34,44,238);
  print(String(num),280,286,219);
  return new THREE.CanvasTexture(c);
}
var TORSO_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.001, 0), new THREE.Vector2(0.165, 0), new THREE.Vector2(0.17, 0.08),
  new THREE.Vector2(0.185, 0.22), new THREE.Vector2(0.215, 0.38), new THREE.Vector2(0.23, 0.47),
  new THREE.Vector2(0.2, 0.53), new THREE.Vector2(0.11, 0.57), new THREE.Vector2(0.07, 0.58), new THREE.Vector2(0.001, 0.58)
], 16);
var SHOULDER_GEO = new THREE.SphereGeometry(0.085, 10, 8);
function makeHuman(kitMat, shortsMat, sockMat, shirtNum, kitHex, build, isGK) {
  if (FOOT) return makeModelHuman(kitMat, shortsMat, sockMat, shirtNum, kitHex, build, isGK);
  build = build || {};
  var skinMat = new THREE.MeshLambertMaterial({ color: pick(SKIN_TONES) });
  var hairMat = new THREE.MeshLambertMaterial({ color: pick(HAIR_COLORS) });
  var bootMat = new THREE.MeshLambertMaterial({ color: pick([0x212121, 0xbf360c, 0x0d47a1, 0xf5f5f5]) });
  var darkMat = new THREE.MeshBasicMaterial({ color: 0x181210 });

  var g = new THREE.Group();
  var torsoGrp = new THREE.Group();
  g.add(torsoGrp);

  // pelvis + tapered chest for a real silhouette
  var pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.18, 10), shortsMat);
  pelvis.position.y = 0.98;
  torsoGrp.add(pelvis);
  // v2.0 athletic torso: narrow waist, broad chest and shoulders (lathe profile)
  var chest = new THREE.Mesh(TORSO_GEO, kitMat);
  chest.position.y = 0.94;
  chest.scale.set(1, 1, 0.66);
  chest.castShadow = true;
  torsoGrp.add(chest);
  [-1, 1].forEach(function (sd) {
    var cap = new THREE.Mesh(SHOULDER_GEO, kitMat);
    cap.position.set(sd * 0.215, 1.43, 0);
    cap.scale.set(1, 0.8, 0.9);
    cap.castShadow = true;
    torsoGrp.add(cap);
  });
  var collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 12), shortsMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.5;
  torsoGrp.add(collar);
  var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8), skinMat);
  neck.position.y = 1.52;
  torsoGrp.add(neck);

  var head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), skinMat);
  head.scale.set(0.92, 1.08, 0.98);
  head.position.y = 1.64;
  head.castShadow = true;
  torsoGrp.add(head);
  // eyes give faces life even at broadcast distance
  [-1, 1].forEach(function (sd) {
    var eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), darkMat);
    eye.position.set(sd * 0.042, 1.66, 0.1);
    torsoGrp.add(eye);
  });
  // hair styles: bald / short / curly / long
  var hs = Math.random();
  if (hs > 0.1) {
    var hair;
    if (hs < 0.65) {
      hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), hairMat);
      hair.scale.set(0.95, 0.66, 1);
      hair.position.y = 1.7;
    } else if (hs < 0.85) {
      hair = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), hairMat);
      hair.scale.set(1, 0.92, 1);
      hair.position.y = 1.7;
    } else {
      hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), hairMat);
      hair.scale.set(0.95, 0.72, 1.15);
      hair.position.y = 1.69;
      var tail = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hairMat);
      tail.position.set(0, 1.6, -0.1);
      torsoGrp.add(tail);
    }
    torsoGrp.add(hair);
  }

  var shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.185, 0.2, 12), shortsMat);
  shorts.position.y = 0.88;
  shorts.scale.z = 0.8;
  torsoGrp.add(shorts);

  if (shirtNum !== undefined && kitHex !== undefined) {
    var numPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.3),
      new THREE.MeshLambertMaterial({ map: numberTexture(shirtNum, kitHex), transparent: true, alphaTest: 0.2 })
    );
    numPlane.position.set(0, 1.26, -0.148);
    numPlane.rotation.y = Math.PI;
    torsoGrp.add(numPlane);
  }

  // two-segment limbs with elbow & knee joints
  function seg(r, len, mat) {
    var m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat);
    m.position.y = -(len / 2 + r);
    m.castShadow = true;
    return m;
  }
  function makeArm(sideX) {
    var shoulder = new THREE.Group();
    shoulder.position.set(sideX * 0.245, 1.42, 0);
    shoulder.add(seg(0.05, 0.2, skinMat));
    var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.15, 8), kitMat);
    sleeve.position.y = -0.08;
    shoulder.add(sleeve);
    var elbow = new THREE.Group();
    elbow.position.y = -0.32;
    elbow.add(seg(0.044, 0.18, skinMat));
    var hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), skinMat);
    hand.position.y = -0.3;
    elbow.add(hand);
    shoulder.add(elbow);
    return { root: shoulder, joint: elbow };
  }
  function makeLeg(sideX) {
    var hip = new THREE.Group();
    hip.position.set(sideX * 0.095, 0.92, 0);
    hip.add(seg(0.068, 0.26, skinMat));
    var shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.22, 10), shortsMat);
    shortLeg.position.y = -0.08;
    shortLeg.castShadow = true;
    hip.add(shortLeg);
    var knee = new THREE.Group();
    knee.position.y = -0.42;
    knee.add(seg(0.055, 0.2, skinMat));
    var sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.22, 8), sockMat);
    sock.position.y = -0.28;
    knee.add(sock);
    var boot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.075, 0.23), bootMat);
    boot.position.set(0, -0.45, 0.05);
    boot.castShadow = true;
    knee.add(boot);
    hip.add(knee);
    return { root: hip, joint: knee };
  }
  var aL = makeArm(-1), aR = makeArm(1), lL = makeLeg(-1), lR = makeLeg(1);
  torsoGrp.add(aL.root); torsoGrp.add(aR.root);
  g.add(lL.root); g.add(lR.root);

  // body-shape individuality (height / bulk)
  g.scale.set(build.w || 1, build.h || 1, build.w || 1);

  return {
    group: g, torsoGrp: torsoGrp,
    armL: aL.root, armR: aR.root, elbowL: aL.joint, elbowR: aR.joint,
    legL: lL.root, legR: lR.root, kneeL: lL.joint, kneeR: lR.joint
  };
}

function animateHuman(h, speed, phase, throwPose) {
  if (h.isModel) return animateModel(h, speed, throwPose);
  var amp = clamp(speed * 0.13, 0.05, 0.85);
  var s = Math.sin(phase);
  var c2 = Math.cos(phase);
  h.legL.rotation.x = s * amp;
  h.legR.rotation.x = -s * amp;
  // knees flex on the back-swing, extend into ground contact
  if (h.kneeL) {
    h.kneeL.rotation.x = clamp(Math.max(0, -s) * amp * 1.6 + amp * 0.25, 0, 2);
    h.kneeR.rotation.x = clamp(Math.max(0, s) * amp * 1.6 + amp * 0.25, 0, 2);
  }
  if (throwPose) {
    h.armL.rotation.x = -2.7;
    h.armR.rotation.x = -2.7;
    if (h.elbowL) { h.elbowL.rotation.x = -0.5; h.elbowR.rotation.x = -0.5; }
  } else {
    h.armL.rotation.x = -s * amp * 0.85;
    h.armR.rotation.x = s * amp * 0.85;
    // elbows pump near 90 degrees when running, hang loose when idle
    if (h.elbowL) {
      var bend = -0.35 - amp * 0.85;
      h.elbowL.rotation.x = bend;
      h.elbowR.rotation.x = bend;
    }
  }
  h.torsoGrp.rotation.x = clamp(speed * 0.028, 0, 0.22);
  h.torsoGrp.rotation.y = c2 * amp * 0.07;      // subtle counter-rotation
}


// ============================================================
// Meridian athletes — see models/LICENSE-meridian-athletes.txt
//   MakeHuman meshes and skins on the Quaternius rig and animation library.
// The kit is painted onto the body in the shader from the bind-pose position, so every club's
// colours, stripes/hoops/sash and shirt numbers work without extra textures.
// Until the files arrive (or if they fail) the simple built-in players are used.
// ============================================================
var FOOT = null;
var MODEL_HUMANS = [];
function cloneSkinned(source) {
  var srcMap = new Map(), cloneMap = new Map();
  var clone = source.clone();
  (function walk(a, b) {
    srcMap.set(b, a); cloneMap.set(a, b);
    for (var i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]);
  })(source, clone);
  clone.traverse(function (node) {
    if (!node.isSkinnedMesh) return;
    var src = srcMap.get(node);
    node.skeleton = src.skeleton.clone();
    node.bindMatrix.copy(src.bindMatrix);
    node.skeleton.bones = src.skeleton.bones.map(function (b) { return cloneMap.get(b); });
    node.bind(node.skeleton, node.bindMatrix);
  });
  return clone;
}
var KIT_GLSL = [
  'diffuseColor.rgb *= uSkin;',                                              // per-player skin tone
  'float ax = abs(vBind.x);',
  `if(vBind.y>1.55){
    float y=vBind.y,z=vBind.z;
    vec2 uv=vBind.xy+vec2(z*.37,z*.18);
    float stipple=fract(sin(dot(floor(uv*1300.),vec2(12.9898,78.233)))*43758.5453);
    float scalp=1.61+.10*smoothstep(-.107,-.017,z)+.033*smoothstep(.004,.05,z)
          +.013*exp(-pow(abs(ax-.049)/.014,2.));
    #ifndef JUNIOR
      float fade=smoothstep(-.014,.007,y-scalp+.004*(stipple-.5));
      fade*=1.-smoothstep(.078,.085,ax)*(1.-smoothstep(1.69,1.715,y));
      diffuseColor.rgb=mix(diffuseColor.rgb,uHair*(.23+.52*stipple),fade);
    #endif
    if(z>.006 && y<1.744){
      vec2 orbit=vec2((ax-.031)/.018,(y-1.692)/.009);
      float sockets=exp(-.65*dot(orbit,orbit));
      // Thin skin at the cheekbones and nose picks up a warmer bounce.
      vec2 cheekPos=(vec2(ax,y)-vec2(.046,1.664))/vec2(.025,.018);
      float flush=exp(-dot(cheekPos,cheekPos))+exp(-abs(y-1.653)*115.-ax*92.);
      diffuseColor.rgb*=1.+vec3(.114,-.047,-.048)*flush;
      float under=abs(y-1.682-.003*orbit.x*orbit.x);
      float crease=abs(y-1.699+.005*orbit.x*orbit.x);
      diffuseColor.rgb*=1.-(.14*exp(-under*550.)+.32*exp(-crease*770.))*(1.-smoothstep(.65,1.1,abs(orbit.x)));
      vec2 nostril=vec2((ax-.008)/.004,(y-1.648)/.0026);
      diffuseColor.rgb*=1.-.58*exp(-dot(nostril,nostril));
      float bx=(ax-.033)/.023;
      float edge=.002*uJoy+1.705+.0046*bx-.004*bx*bx+.0009*sin(ax*1694.);
      float brow=length(vec2(bx,(y-edge)/(.0037+uTraits.x*.0017)));
      diffuseColor.rgb*=1.-sockets*.42;
      diffuseColor.rgb=mix(diffuseColor.rgb,uHair*.58,(.77+.19*stipple)*(1.-smoothstep(.65,1.18,brow)));
      float cheek=1.-smoothstep(1.59,1.596+.76*ax+.014*uTraits.x,y);
      float lips=length(vec2(ax/.024,(y-1.619)/.009));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.59,.56),.64*(1.-smoothstep(.47,1.07,lips)));
      float smile=pow(min(1.,ax/.025),2.);
      float mouth=length(vec2(ax/(.021+.005*uJoy),(y-1.618-.005*smile*uJoy)/(.0014+.005*uJoy)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.013,.009),.84*(1.-smoothstep(.57,1.2,mouth)));
      float moustache=(1.-smoothstep(.74,1.2,length(vec2(ax/.024,(y-1.63)/.005))))*.76;
      float jaw=max(cheek,moustache)*smoothstep(1.557,1.583,y)*smoothstep(.005,.033,z)*smoothstep(.81,1.3,lips);
      float density=.35+.52*uTraits.w;
      diffuseColor.rgb=mix(diffuseColor.rgb,uHair*.68,density*jaw*(.47+.53*stipple));
      diffuseColor.rgb*=.942+.104*stipple;
      diffuseColor.rgb*=1.-.14*exp(-abs(y-1.64)*140.)*(1.-smoothstep(.01,.022,ax));
    }
  }`,
  'vec3 kc = diffuseColor.rgb; float useKit = 0.0;',
  'float sleeveX = uLong > 0.5 ? KX_GLOVE : KX_SLEEVE;',
  'float seam=length(vec2(neckPoint.x,max(0.,1.564-neckPoint.y)*1.16))+smoothstep(.036,.089,-neckPoint.z)*.029; float hemAA=clamp(fwidth(seam),.0012,.003);',
  'if (vBind.y > KY_WAIST && (vBind.y < 1.488 || seam>.067-hemAA && vBind.y<1.566 || ax>.12 && vBind.y<1.56) && ax < sleeveX) {',
  `  float y=vBind.y;
    float lightKit=step(.54,dot(uShirt,vec3(.299,.587,.114)));
    vec3 ink=mix(vec3(.97,.96,.91),vec3(.006,.014,.036),lightKit);
    vec3 trim=mix(vec3(.94,.62,.20),vec3(.017,.056,.102),lightKit);
    vec3 c=uShirt;
    float aa=clamp(fwidth(ax),.0005,.004);
    float field=1.-smoothstep(.115-aa,.115+aa,ax);
    float bib=smoothstep(1.186,1.191,y)*(1.-smoothstep(1.309,1.314,y));
    if(vBind.z<0.) bib=field*smoothstep(1.066,1.072,y);
    float bands=0.;
    if(uPat>.5 && uPat<1.5) bands=1.-smoothstep(.029-aa,.029+aa,abs(mod(ax+.064,.128)-.064));
    if(uPat>1.5 && uPat<2.5) bands=smoothstep(.0,.04,sin(y*58.));
    if(uPat>2.5 && uPat<3.5) bands=1.-smoothstep(.04,.042,abs(vBind.x*.76+y-1.28));
    float inset=1.-smoothstep(.145-aa,.145+aa,ax);
    c=mix(c,uShirt2,bands*inset*(1.-bib)*.87);
    // Jacquard chevrons and a fitted raglan sleeve.
    float bias=y-.39*ax+.008*sin(ax*24.);
    float jacquard=sin(199.*bias)+.42*sin(398.*bias);
    c*=.89+.052*jacquard*(1.-smoothstep(.004,.015,fwidth(bias)));
    float cut=ax-.097-.47*(1.515-y);
    float sleeve=smoothstep(-aa,aa,cut);
    float piping=1.-smoothstep(.001,.001+aa,abs(cut));
    c=mix(c,uShirt*(.41+.041*sin(190.*bias)),sleeve);
    c=mix(c,trim,.72*piping);
    float side=smoothstep(.126,.167,ax)*(1.-smoothstep(1.275,1.395,y));
    c*=1.-.43*side;
    float rim=sleeveX-ax;
    if(rim<.038){
      c=uShirt*.24;
      c=mix(c,trim,1.-smoothstep(.0016,.0016+aa,abs(rim-.031)));
      c=mix(c,ink,1.-smoothstep(.004,.004+aa,abs(rim-.012)));
    }
    if(seam<.083+hemAA){
      vec3 rib=mix(uShirt*.21,trim,1.-smoothstep(.0016,.0016+hemAA,abs(seam-.077)));
      c=mix(c,rib,1.-smoothstep(.083-hemAA,.083+hemAA,seam));
    }
    vec2 back=vec2(.5-vBind.x/.229,(y-1.106)/.332);
    if(vBind.z<-.029 && max(abs(back.x-.5),abs(back.y-.5))<.499){
      vec4 num=texture2D(uNum,back);
      c=mix(c,num.rgb,num.a);
    }
    vec2 chest=vec2(.5+vBind.x/.242,(y-1.207)/.085);
    if(vBind.z>.005 && max(abs(chest.x-.5),abs(chest.y-.5))<.499){
      vec4 sponsor=texture2D(uSpon,chest);
      c=mix(c,sponsor.rgb,sponsor.a);
    }
    vec2 badge=(vBind.xy-vec2(.078,1.386))/vec2(.071,.077)+.5;
    if(vBind.z>.012 && max(abs(badge.x-.5),abs(badge.y-.5))<.499){
      vec4 crest=texture2D(uCrest,badge);
      c=mix(c,crest.rgb,crest.a);
    }
    // Three rising pennants on the opposite chest.
    vec2 brand=(vBind.xy-vec2(-.078,1.382))/.047;
    brand.x-=.46*brand.y;
    if(vBind.z>.02 && abs(brand.x)<.46 && abs(brand.y)<.33){
      float column=floor((brand.x+.46)/.31);
      if(fract((brand.x+.46)/.31)<.74 && brand.y>-.29 && brand.y<.01+.145*column)c=ink;
    }
    float weave=sin(1630.*vBind.x)*sin(2010.*y+sin(1630.*vBind.x));
    c*=1.+.095*weave*(1.-smoothstep(.0006,.002,fwidth(y)));
    c*=1.-(.09+.08*sin(128.*y+4.8*sin(vBind.x*14.+vBind.z*21.)))*(1.-smoothstep(.99,1.20,y));`,
  '  kc = c; useKit = 1.0;',
  '} else if (vBind.y > KY_SHORTS && vBind.y <= KY_WAIST && ax < 0.3) {',
  '  kc = uShorts; useKit = 1.0;',
  '  if (ax > .149 && abs(vBind.z+.052)<.017) kc = mix(uShorts,uShirt,.88);',
  '  kc*=.94+.06*sin(ax*108.+vBind.y*16.);',
  '  if (abs(vBind.y-KY_SHORTS-.013)<.003) kc=mix(kc,uShirt,.85);',
  '  kc *= .83+.17*smoothstep(.015,.105,ax);',                         // side stripe
  '} else if (vBind.y > KY_BOOT && vBind.y < KY_SOCK) {',
  '  kc = uSocks; useKit = 1.0;',
  '  if (vBind.y > KY_SOCK - 0.035) kc = mix(uSocks, uShorts, 0.7);',         // sock band
  '} else if (vBind.y <= KY_BOOT) {',
  '  kc = uBoot; useKit = 1.0;',
  '  if (vBind.y < 0.022) kc = vec3(0.75);',
  '  else if (vBind.y < .034) kc=vec3(.025);',
  '  else if (vBind.z>.035 && vBind.z<.096 && vBind.y>.065 && fract(vBind.z*74.0)<.28) kc=mix(kc,vec3(.88),.7);',                                   // sole
  '}',
  'if (uGloves > 0.5 && ax > KX_GLOVE) { kc = uShirt2; useKit = 1.0; }',
  'diffuseColor.rgb = mix(diffuseColor.rgb, kc, useKit);'
].join('\n');
var KIT_DEFS = { KY_WAIST: 0.99, KY_NECK: 1.53, KX_SLEEVE: 0.4, KY_SHORTS: 0.71, KY_SOCK: 0.5, KY_BOOT: 0.125, KX_GLOVE: 0.72 };
function kitMaterial(map, k) {
  var m = new THREE.MeshStandardMaterial({ map: map, roughness: 0.82, metalness: 0 });
  var u = {
    uMotion:k.motion, uWear:k.wear, uHair:{value:k.hair}, uTraits:{value:k.features},uJoy:k.joy,uBlink:k.blink,
    uShirt: { value: new THREE.Color(k.shirt) }, uShirt2: { value: new THREE.Color(k.shirt2) },
    uPat: { value: k.pat }, uShorts: { value: new THREE.Color(k.shorts) }, uSocks: { value: new THREE.Color(k.socks) },
    uBoot: { value: new THREE.Color(k.boot) }, uNum: { value: k.numTex }, uGloves: { value: k.gloves ? 1 : 0 },
    uCrest: { value: k.crest || EMPTY_NUM }, uSpon: { value: k.sponTex || EMPTY_NUM }, uSkin: { value: new THREE.Color(k.skin || 0xffffff) }, uLong: { value: k.longSleeve ? 1 : 0 }
  };
  m.defines = Object.assign({}, KIT_DEFS);
  if(k.junior) m.defines.JUNIOR=1;
  Object.keys(m.defines).forEach(function (key) { m.defines[key] = m.defines[key].toFixed(3); });
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, u);
    sh.uniforms.neckShape={value:k.neckShape};
    sh.uniforms.neckPhoto={value:faceMap(2+Math.floor((k.tile||0)/11))};
    var cell=(k.tile||0)%11;
    sh.uniforms.neckTile={value:new THREE.Vector2(cell%3,Math.floor(cell/3))};
    sh.uniforms.neckColor={value:new THREE.Color(faceFit[k.tile||0][4])};
    // Expand the garment along the rest normals before skinning. Keep UVs
    // and print placement anchored to the original pose during every stride.
    sh.vertexShader = throatVertex+'uniform float uJoy; uniform float uBlink; uniform vec4 uTraits; uniform vec2 uMotion; varying vec3 vBind;\nuniform float uLong;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vBind = position;
      float heightY=position.y, sideX=abs(position.x);
      float easeOut=0.0;
      if(heightY>1.55){
        float front=smoothstep(-.015,.055,position.z);
        float lid=(1.-smoothstep(.009,.021,abs(sideX-.031)))*front;
        float socket=1.-smoothstep(.001,.013,abs(heightY-1.692));
        transformed.y-=lid*socket*uBlink*(heightY>1.692?.008:-.003);
        transformed.z+=lid*socket*(.0009+.003*uBlink);
        float jaw=(1.-smoothstep(1.59,1.665,heightY))*smoothstep(1.55,1.595,heightY);
        transformed.y+=front*uJoy*(.003*socket-.009*jaw*(1.-smoothstep(1.605,1.622,heightY)));
        float nose=front*(1.-smoothstep(.006,.022,sideX))*(1.-smoothstep(.005,.039,abs(heightY-1.656)));
        // Adjust facial planes independent of the cornea and lid margins.
        float cheekbone=exp(-pow(abs(sideX-.048)*47.,2.)-pow(abs(heightY-1.664)*73.,2.));
        transformed.z+=front*(.002+.003*uTraits.w)*cheekbone;
        transformed.x*=1.+.04*cheekbone*(uTraits.y-.35);
        transformed.z+=nose*.007*(uTraits.z-.32);
        transformed.x*=1.+jaw*(.055+.11*uTraits.x);
        transformed.z+=front*(jaw*.0035+.006*(uTraits.y-.52)*smoothstep(.04,.083,position.z));
      }
      // Round the upper arm and calf, keeping joint centres unchanged.
      if(sideX>.245 && sideX<.7) easeOut+=.004*sin((sideX-.245)*6.89);
      if(heightY<.54 && heightY>.12) easeOut+=.003*sin(7.47*(heightY-.12));
      if(heightY>.71 && heightY<.99 && sideX<.3)
        easeOut=(.012+.015*(1.0-smoothstep(.71,.94,heightY)))*smoothstep(.687,.746,heightY);
      if(heightY>=.99 && sideX<mix(.40,.72,uLong)){
        float radius=length(vec2(position.x,(position.z+.035)*.87));
        float collar=max(1.-smoothstep(1.458,1.516,heightY),smoothstep(.071,.115,radius));
        easeOut=(.012+.016*(1.0-smoothstep(1.0,1.30,heightY)))*collar*(1.-smoothstep(1.51,1.56,heightY));
      }
      if(heightY>1.02 && heightY<1.46 && sideX<.2){
        float mid=smoothstep(.97,1.18,heightY)*(1.-smoothstep(1.31,1.465,heightY));
        transformed.z-=mid*.012*smoothstep(.018,.115,position.z);
        float breath=sin(uMotion.x*.26+6.28*uTraits.x);
        transformed.z+=mid*.004*breath;
        float drape=.022*(uTraits.y-.5)+.012*(uTraits.w-.5);
        transformed.x*=1.+(.047+drape+.009*breath)*mid;
        transformed.z+=.008*mid*smoothstep(.01,.08,position.z);
      }
      if(heightY<.125) easeOut=.005*smoothstep(.045,.085,heightY);
      if(sideX>.72 && uLong>.5) easeOut=.009;
      if(sideX>.71){
        // Relax fingers toward the palm and close them further during the drive phase.
        float curl=smoothstep(.776,.9,sideX)*(.55+.45*uMotion.y);
        transformed.y-=curl*.044;
        transformed.x-=sign(position.x)*(.095*(sideX-.71)+curl*.047);
        transformed.z=mix(transformed.z,-.066,(.13+.22*uMotion.y)*smoothstep(.71,.78,sideX));
      }
      if(heightY>.71 && heightY<1.46 && sideX<.29){
        float fold=sin(position.x*83.0+heightY*18.0+2.0*sin(heightY*24.0+uMotion.x));
        easeOut+=(.0025+.005*uMotion.y)*fold*(1.0-smoothstep(1.1,1.46,heightY));
      }
      transformed += normal*easeOut;
      float blend=smoothstep(1.495,1.547,heightY)*(1.-smoothstep(.05,.102,sideX));
      vec3 throatTop=throat(position);
      throatTop.xz=mix(throatTop.xz,vec2(0.,-.03),.27*smoothstep(1.515,1.552,heightY));
      transformed=mix(transformed,throatTop,blend);
      float trapezius=exp(-pow(abs(sideX-.043)*21.,2.))*smoothstep(1.448,1.536,heightY);
      transformed.y+=.016*trapezius*(1.-smoothstep(1.536,1.558,heightY))*(1.-smoothstep(.012,.056,position.z));
      transformed.y+=.007*(1.-smoothstep(.041,.096,abs(transformed.x)))*smoothstep(1.45,1.523,heightY)*(1.-smoothstep(1.535,1.563,heightY))*(1.-smoothstep(.015,.064,position.z));
      // Keep the collar aligned while varying the slope and breadth of the shoulders.
      float shoulder=smoothstep(.048,.138,sideX)*(1.-smoothstep(.215,.34,sideX))
                     *smoothstep(1.29,1.51,heightY);
      transformed.y+=shoulder*(.030*(uTraits.w-.5)+.005*uLong);
      transformed.x*=1.+shoulder*.11*(uTraits.z-.5);
      transformed.z+=shoulder*.017*(uTraits.y-.45);
      // Bound the raised shoulder vertices in final local space at the throat.
      float throatLimit=.035+.024*(1.-smoothstep(1.460,1.508,transformed.y));
      transformed.z=mix(transformed.z,min(transformed.z,throatLimit),smoothstep(1.47,1.513,transformed.y)*(1.-smoothstep(.048,.096,sideX)));
      neckPoint=transformed;
    `);
    sh.fragmentShader = throatFragment+'uniform float uJoy; uniform vec3 uHair; uniform vec4 uTraits; uniform vec2 uWear; varying vec3 vBind;\nuniform vec3 uShirt; uniform vec3 uShirt2; uniform vec3 uShorts; uniform vec3 uSocks; uniform vec3 uBoot; uniform vec3 uSkin;\nuniform float uPat; uniform float uGloves; uniform float uLong; uniform sampler2D uNum; uniform sampler2D uSpon; uniform sampler2D uCrest;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + KIT_GLSL);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Bias-knit folds gather at the side seams and waistband. Use screen
      // derivatives so specular highlights travel with the bent fabric.
      float sy=vBind.y,sx=vBind.x;
      float weight=(1.-smoothstep(1.1,1.41,sy))*smoothstep(.965,1.04,sy)*(1.-smoothstep(.16,.21,abs(sx)));
      float fold=sy*103.+sin(sx*19.+vBind.z*13.)*4.3+sin(sy*33.+sx*17.)*1.3;
      float ripple=sin(fold)*.0019+sin(1.92*fold+sx*42.)*.0007;
      float pleat=.0017*sin(124.*sx+22.*sy+1.5*sin(39.*sy));
      float height=weight*ripple+pleat*smoothstep(.71,.76,sy)*(1.-smoothstep(.84,.98,sy));
      // Resolve fine pores only at portrait distances.
      vec2 skinUV=(vBind.xy+vBind.z*vec2(.43,.17))*2700.;
      float grain=sin(skinUV.x+2.*sin(skinUV.y))*sin(skinUV.y*1.39);
      height+=.000034*grain*smoothstep(1.56,1.62,sy)*(1.-smoothstep(1.6,6.,length(vViewPosition)));
      vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);
      vec3 r1=cross(dp2,normal),r2=cross(normal,dp1);
      float det=dot(dp1,r1);
      vec3 grad=sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
      normal=normalize(normal-grad/max(abs(det),.0000001));
    `);
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(vBind.y>1.54) roughnessFactor-=.19+uWear.x*.24;
      if(vBind.y>1.724) roughnessFactor=mix(roughnessFactor,.92,smoothstep(1.724,1.753,vBind.y));
      if(vBind.y<.94 && vBind.y>.14){
        float smear=sin(vBind.y*51.0+sin(vBind.x*87.0))*cos(vBind.z*67.0+vBind.x*28.0);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.077,.021),uWear.y*smoothstep(.1,.85,smear)*.67);
      }
    `);
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>', `
      // Soft reflected pitch light keeps facial detail readable under the roof.
      outgoingLight+=diffuseColor.rgb*mix(.061,.26,smoothstep(1.52,1.59,vBind.y));
      if(vBind.y>1.481 && ax<.13){
        float fabric=useKit*smoothstep(.067-hemAA,.069+hemAA,seam);
        float rib=sin(seam*3750.)*.034;
        float piping=smoothstep(.078,.080,seam)*(1.-smoothstep(.080,.082,seam));
        outgoingLight*=1.+(rib-.18*piping)*(1.-smoothstep(.081,.084,seam));
        outgoingLight*=.76+.24*smoothstep(.068,.074,seam);
        // Folded triangles at the back of the collar otherwise shade like a slit.
        float nape=smoothstep(.044,.068,-neckPoint.z)*(1.-smoothstep(.060,.098,ax));
        nape*=smoothstep(1.484,1.516,neckPoint.y);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*.82,nape*.93);
        outgoingLight=mix(neckLight(neckPoint),outgoingLight,fabric);
      }
      if(vBind.y>1.56) outgoingLight+=vec3(.005,.003,.002);
      if(vBind.y>1.725)outgoingLight=mix(outgoingLight,diffuseColor.rgb*.69,smoothstep(1.73,1.765,vBind.y)*.75);
      #include <opaque_fragment>
    `);
  };
  return m;
}
var EMPTY_NUM = (function () { var c = document.createElement('canvas'); c.width = c.height = 4; return new THREE.CanvasTexture(c); })();
// made-up shirt sponsors (Hardy FC wears its own)
var SPONSORS = ['NIMBUS AIR', 'VOLTA', 'KORU BANK', 'BRIGHTWAVE', 'ORBITEL', 'SUNPEAK', 'HALCYON', 'TERRAFORM', 'QUILLO', 'ZEPHYR', 'MAPLEJET', 'NOVA FUEL'];
function sponsorTexture(text, shirtHex) {
  var c = document.createElement('canvas');
  c.width = 768; c.height = 192;
  var g = c.getContext('2d');g.scale(3,3);
  var r2 = (shirtHex >> 16) & 255, g2 = (shirtHex >> 8) & 255, b2 = shirtHex & 255;
  var lum = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
  var size = text.length > 9 ? 34 : 42;
  g.font = '900 ' + size + 'px Arial Black, Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = lum > 150 ? 'rgba(17,17,17,0.92)' : 'rgba(255,255,255,0.94)';
  g.strokeStyle=lum>150?'rgba(255,255,255,.85)':'rgba(0,10,24,.8)';
  g.lineWidth=1.3;g.strokeText(text,128,34,240);
  g.fillText(text, 128, 34, 240);
  var t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
// tiny seeded random so a player keeps the same face, skin and hair every match
function seededRng(seed) {
  var a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var HAIR_TINTS = [0x1a1410, 0x1a1410, 0x2b1d14, 0x3d2816, 0x4a3020, 0x6b4a2a, 0x9c7a48, 0x141414];
// skin: base texture (light/dark) × tone
// MakeHuman athletes share the match skeleton, with dedicated UV sets and skin materials.
var ATHLETES=['striker','winger','pivot'];
// extra hairstyles made from the buzzed cap: tight curls and an afro (built once, shared)
var CURL_GEO = null, AFRO_GEO = null;
function buildCurlGeos() {
  if (CURL_GEO || !FOOT.hair.hair_buzzed) return;
  var src = null;
  FOOT.hair.hair_buzzed.updateMatrixWorld(true);
  FOOT.hair.hair_buzzed.traverse(function (o) { if (o.isMesh && !src) src = o; });
  if (!src) return;
  var pa = src.geometry.attributes.position, n = pa.count;
  var pts = [], v = new THREE.Vector3(), box = new THREE.Box3();
  for (var i = 0; i < n; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(src.matrixWorld); pts.push(v.clone()); box.expandByPoint(v); }
  var c = box.getCenter(new THREE.Vector3());
  var lo = box.min.y, hi = box.max.y;
  function make(scale, bump, lift) {
    var arr = new Float32Array(n * 3), d = new THREE.Vector3();
    for (var i = 0; i < n; i++) {
      var p = pts[i];
      var w = smooth01((p.y - lo) / (hi - lo) * 1.6 - 0.15);
      d.copy(p).sub(c);
      var len = d.length() || 1;
      d.divideScalar(len);
      var noise = Math.sin(p.x * 210) * Math.sin(p.y * 190 + 1.3) * Math.sin(p.z * 230 + 0.7);
      var out = len * (scale - 1) * w + bump * (0.6 + noise * 0.4);
      arr[i * 3] = p.x + d.x * out;
      arr[i * 3 + 1] = p.y + d.y * out + lift * w;
      arr[i * 3 + 2] = p.z + d.z * out;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    if (src.geometry.index) g.setIndex(src.geometry.index.clone());
    g.computeVertexNormals();
    return g;
  }
  CURL_GEO = make(1.08, 0.006, 0.006);
  AFRO_GEO = make(1.42, 0.012, 0.035);
}
function proceduralHair(geo, tint) {
  var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(tint).multiplyScalar(1.6), roughness: 1, side: THREE.DoubleSide, flatShading: true }));
  m.castShadow = true;
  var g = new THREE.Group(); g.add(m);
  return g;
}
// Cross sections of a boot in the character's bind pose. One mesh per
// foot combines the outsole, upper, laces and contrasting side panel.
var bootShapes=new Map(), bootFinish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48});
function fittedBoot(bone,side,colour) {
  if (!bone) return;
  var key=side+':'+colour, geo=bootShapes.get(key);
  if (!geo) {
    var rows=[[-.155,.014,.069],[-.133,.041,.105],[-.087,.05,.124],
      [-.035,.055,.114],[.02,.064,.087],[.069,.068,.066],[.107,.058,.054],
      [.133,.036,.044],[.145,.009,.028]];
    var pos=[],rgb=[],ink=new THREE.Color();
    function point(i,j) {
      var row=rows[i], angle=Math.PI*j/8;
      var x=.126+.009*Math.sin(i*.45)+row[1]*Math.cos(angle);
      return [side*x,.012+(row[2]-.012)*Math.max(0,Math.sin(angle)),row[0]];
    }
    function tri(a,b,c,color) {
      pos.push(...a,...b,...c);ink.setHex(color);
      for(var n=0;n<3;n++) rgb.push(ink.r,ink.g,ink.b);
    }
    function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color);}
    var trim=colour===0xf5f5f5?0x122137:0xf1f6fa;
    for(var i=0;i<rows.length-1;i++){
      for(var j=0;j<8;j++){
        var accent=(j===0 && i>=2 && i<=4)||(j===1 && i===5);
        quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),accent?trim:colour);
      }
      for(var j of [0,8]){
        var a=point(i,j),b=point(i+1,j);
        quad(a,b,[b[0],-.009,b[2]],[a[0],-.009,a[2]],0x152133);
      }
      quad(point(i,0),point(i+1,0),point(i+1,8),point(i,8),0x152133);
    }
    // Tapered studs and interleaved lacing share the cached boot mesh.
    for(var z of [-.113,-.073,.012,.055,.095]){
      for(var edge of [-1,1]){
        function stud(j,y,r){
          var angle=j*Math.PI/3;
          return [side*(.13+edge*.032)+r*Math.cos(angle),y,z+r*Math.sin(angle)];
        }
        for(var j=0;j<6;j++){
          quad(stud(j,-.009,.011),stud(j+1,-.009,.011),stud(j+1,-.022,.007),stud(j,-.022,.007),trim);
          tri(stud(j,-.022,.007),stud(j+1,-.022,.007),stud(0,-.022,0),trim);
        }
      }
    }
    for(var i=0;i<5;i++){
      var z=-.035+i*.013,y=.117-i*.0063;
      for(var d of [-1,1]){
        var l=side*.134+d*.022,r=side*.134-d*.022;
        quad([l,y,z],[r,y-.006,z+.012],[r,y-.008,z+.016],[l,y-.002,z+.004],trim);
      }
    }
    geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    geo.computeVertexNormals();
    bootShapes.set(key,geo);
  }
  var boot=new THREE.Mesh(geo,bootFinish);
  boot.applyMatrix4(bone.matrixWorld.clone().invert());
  bone.add(boot);
}
bootFinish.side=THREE.DoubleSide;
// Sample the actual scalp triangles once per head and cut. Tapered strands
// follow the head bone, while the underlying fade stays visible at distance.
// Styling is independent of gameplay RNG. Rows are crown length, temple
// length, side sweep, fringe, coil radius and pigment. The seed refines
// each cut and controls the proportions of the scan underneath it.
var BARBER=[
 [.008,.34,0,0,0,0x30221e], [.040,.13,.62,-.4,.03,0x72452b],
 [.026,.36,-.38,.65,.14,0x211611], [.062,.83,0,0,.37,0x281b17],
 [.021,.12,0,.6,.28,0x37211a], [.048,.26,-.8,-.6,.04,0x492f22],
 [.014,.7,.22,.2,.08,0x8e6b48], [.047,.22,.2,.62,.24,0x241b1a],
 [.033,.04,0,-.61,.16,0x94653b], [.055,.31,-.58,.5,.1,0x261813],
 [.032,.22,.57,-.45,.15,0x473328], [.016,.16,0,0,.29,0x221818],
 [.056,.37,.67,.21,.08,0x3d2414], [.023,.37,-.46,-.29,.03,0x4c311d],
 [.041,.52,.14,-.61,.22,0x422c20], [.036,.11,-.14,.79,.1,0x281d18],
 [.052,.46,.42,.4,.31,0x211916], [.010,.08,0,0,.12,0x6f482c],
 [.029,.1,.36,.6,.06,0x9c784e], [.046,.43,-.21,-.9,.04,0x311e13],
 [.035,.62,0,.24,.37,0x211815], [.064,.27,-.51,-.8,.17,0x704329]
];
function playerPortrait(build){
  var rand=seededRng(build.portraitSeed||build.seed||1);
  var cut=BARBER[build.barber||0];
  function shape(){return rand()*2-1;}
  return {
    bone:new THREE.Vector4(shape(),shape(),shape(),shape()),
    face:new THREE.Vector4(shape(),shape(),shape(),shape()),
    detail:new THREE.Vector4(rand(),rand(),rand(),rand()),
    hair:new THREE.Vector4(cut[0]*(.94+.12*rand()),cut[1],cut[2],cut[3]),
    curls:cut[4], pigment:cut[5]
  };
}
// Apply the cranial dimensions equally to strand roots and the skull.
var throatVertex=`
uniform vec2 neckShape;
varying vec3 neckPoint;
vec3 throat(vec3 p){
 float t=smoothstep(1.49,1.572,p.y);
 float base=clamp((1.601-p.y)/.072,0.,1.);
 float width=.048+.024*pow(base,2.75)-.001*exp(-pow(abs(p.y-1.566)*55.,2.));
 float ridge=.0028*exp(-pow(abs(abs(p.x)-(.012+.034*t))*145.,2.));
 float center=-.009-.009*t+.014*smoothstep(1.531,1.603,p.y);
 vec2 d=normalize(vec2(p.x,p.z-center)+vec2(0.,.000001));
 float larynx=.0022*exp(-pow(abs(p.y-1.551)*123.,2.)-pow(abs(p.x)*101.,2.));
 return vec3(width*neckShape.x*d.x,p.y,center+(.053+.003*(1.-t)+ridge+larynx*max(d.y,0.))*neckShape.y*d.y);
}
`;
var throatFragment=`
varying vec3 neckPoint;uniform mat3 normalMatrix;uniform vec3 neckColor;
uniform sampler2D neckPhoto;
uniform vec2 neckTile, neckShape;
vec3 neckLight(vec3 p){
 float y=p.y;
 float t=smoothstep(1.505,1.582,y);
 float x=abs(p.x);
 float build=clamp((neckShape.x-1.)*8.,-1.,1.);
 float strip=x-(.014+.038*t+.003*sin(41.*p.z)+.005*build);
 float tendon=exp(-pow(abs(strip)*124.,2.))-.77*exp(-pow(abs(strip-.011)*108.,2.));
 float clavicle=y-(1.506+.23*x+.003*sin(56.*x));
 float grain=fract(sin(dot(floor(vec2(p.x+p.z*.73,p.y)*2200.),vec2(32.56,28.11)))*12484.);
 vec3 norm=normalize(normalMatrix*normalize(vec3(p.x*1.24,.026*(1.-t),p.z+.033-.009*t)));
 vec3 light=vec3(.36,.35,.37)+vec3(.88,.76,.68)*max(0.,dot(norm,normalize(vec3(-3.,4.,4.))))+vec3(.14,.18,.22)*max(0.,dot(norm,normalize(vec3(3.,1.,2.))));
 float shadow=1.-(.62+.07*build)*smoothstep(1.519+.009*build,1.593,y)*(1.-smoothstep(.029,.074,x));
 float muscle=exp(-pow(abs(x-.025-.40*(y-1.52))*121.,2.));
 light*=.94+.11*muscle+.07*sin(74.*p.z+39.*y);
 float fold=sin(358.*y+19.*x+23.*p.z);
 light*=1.+.013*fold*smoothstep(1.49,1.55,y);
 vec2 uv=vec2(191.-p.z*680.+x*72.,272.-(p.y-1.53)*620.);
 uv=clamp(uv,vec2(148.,224.),vec2(252.,307.));
 vec2 neckUV=(neckTile+uv/362.)/vec2(3.,4.);
 vec3 skin=texture2D(neckPhoto,neckUV).rgb;
 vec3 localTone=texture2D(neckPhoto,neckUV,2.5).rgb;
 vec3 detail=clamp((skin+.03)/(localTone+.03),vec3(.79),vec3(1.21));
 vec3 tint=mix(neckColor,clamp(skin,neckColor*.57,neckColor*1.5),.50);
 return tint*mix(vec3(1.),detail,.45*smoothstep(.004,.034,p.z))*light*shadow*1.10*(1.+(.15+.05*build)*tendon-.07*exp(-x*145.)+.13*exp(-pow(abs(clavicle)*134.,2.))+.20*(grain-.5));
}
`;
var skullGLSL=`
  uniform vec4 bone;
  vec3 skull(vec3 p){
    float head=smoothstep(1.56,1.65,p.y);
    p.x*=1.+head*bone.x*.086;
    p.y+=head*(p.y-1.643)*bone.y*.083;
    p.z+=head*(p.z+.027)*bone.z*.064;
    return p;
  }
`;
var grooms=new Map();
function scalpCut(x,z){
  return 1.61+.10*smooth01((z+.107)/.09)+.033*smooth01((z-.004)/.046)
    +.013*Math.exp(-Math.pow((Math.abs(x)-.049)/.014,2));
}
function growHair(geometry,cut){
  var key=geometry.uuid+cut;
  if(grooms.has(key))return grooms.get(key);
  var random=seededRng(1977+cut),roots=[],coords=[],tones=[],indices=[],normals=[];
  var points=geometry.attributes.position,tri=geometry.index.array;
  var a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),cross=new THREE.Vector3();
  for(var i=0;i<tri.length;i+=3){
    a.fromBufferAttribute(points,tri[i]);if(a.y<1.57)continue;
    b.fromBufferAttribute(points,tri[i+1]).sub(a);c.fromBufferAttribute(points,tri[i+2]).sub(a);
    cross.crossVectors(b,c);
    var count=Math.floor(cross.length()*161000+random());
    for(var j=0;j<count;j++){
      var u=Math.sqrt(random()),v=random();
      var p=a.clone().addScaledVector(b,u*(1-v)).addScaledVector(c,u*v);
      var above=p.y-scalpCut(p.x,p.z)+.005*(random()-.5);
      if(above<0 || (Math.abs(p.x)>.078 && p.y<1.71))continue;
      var normal=new THREE.Vector3(p.x*1.42,p.y-1.697,p.z+.024).normalize();
      var crown=smooth01((p.y-1.704)/.069),edge=smooth01(above/.023);
      var mass=(.18+.82*crown)*(.2+.8*edge);
      var lock=Math.sin(289*p.x+4*Math.sin(p.z*91))*Math.cos(342*p.z+1.8*Math.cos(95*p.x));
      var length=[.022,.036,.048,.027][cut]*mass*(.81+.29*random()+.23*lock);
      var dir=new THREE.Vector3((cut===2?-.84:.19)+.28*lock,-.76*(1-crown),cut===1?.66:-.9);
      dir.addScaledVector(normal,-dir.dot(normal)).normalize();
      var tangent=normal.clone().cross(dir),phase=random()*6.28;
      var thick=.00032+random()*.00061,shade=.38+1.08*random()+.19*lock;
      // A few lighter flyaways break the silhouette of each clump.
      var loose=random()<.053;
      if(loose){length*=1.26;thick*=.61;shade*=1.26;}
      var base=coords.length/3;
      for(var n=0;n<=5;n++){
        var t=n/5,arc=phase+t*6.1;
        var lift=length*(cut===0?t*.71:Math.sin(t*2.28)*.61)-.001;
        var bend=cut===0?.26*length*Math.sin(arc):length*.08*t*lock;
        var travel=length*(cut===0?.17*Math.cos(arc):t*.82);
        bend+=length*t*t*Math.sin(phase+t*3.)*(loose?.22:.042);
        var pt=p.clone().addScaledVector(normal,lift).addScaledVector(dir,travel).addScaledVector(tangent,bend);
        var tint=shade*(.22+.84*t);
        for(var r=-1;r<=1;r+=2){
          var tip=pt.clone().addScaledVector(tangent,r*thick*(1-.96*t));
          roots.push(p.x,p.y,p.z,t);
          coords.push(tip.x,tip.y,tip.z);normals.push(normal.x+tangent.x*r*.32,normal.y+tangent.y*r*.32,normal.z+tangent.z*r*.32);
          tones.push(tint,tint,tint);
        }
        var k=base+n*2;
        if(n)indices.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  var geo=new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
  geo.setAttribute('strand',new THREE.Float32BufferAttribute(roots,4));
  grooms.set(key,geo);
  return geo;
}
// The scalp and strand ribbons share texture space at both detail levels.
// Crown in bind space, top and hairline pixels, half width in the studio atlas.
var crownFit=[[1.804, 13, 55, 80],
  [1.821, 13, 66, 86],
  [1.814, 15, 66, 83],
  [1.829, 13, 78, 95],
  [1.828, 12, 66, 89],
  [1.838, 16, 87, 100],
  [1.836, 13, 82, 108],
  [1.825, 12, 61, 90],
  [1.817, 12, 60, 87],
  [1.829, 15, 82, 115],
  [1.832, 18, 72, 91],
  [1.818, 16, 92, 100],
  [1.827, 18, 62, 90],
  [1.82, 18, 69, 101],
  [1.819, 18, 68, 111],
  [1.821, 15, 64, 91],
  [1.821, 12, 65, 100],
  [1.823, 16, 57, 95],
  [1.834, 15, 65, 98],
  [1.835, 14, 80, 100],
  [1.815, 15, 51, 85],
  [1.832, 15, 73, 98]];
var hairProjection=`
  uniform vec4 hairFit;
  vec3 hairAlbedo(vec3 p, vec3 pigment, vec2 cell, sampler2D frontal, sampler2D lateral) {
    float x=abs(p.x);
    // Sample the hair plates in head space, following the ear and the hairline.
    float turn=smoothstep(.034,.086,x-.49*p.z);
    float h=clamp((hairFit.x-p.y)/max(.05,hairFit.x-1.727),0.,1.);
    float across=p.x/.087;
    float outer=smoothstep(.47,.91,abs(across));
    float y=mix(hairFit.y,hairFit.z*.72,h);
    vec2 f=vec2(184.+hairFit.w*across,y+outer*(y*.39+12.));
    // Vary the part on each side and soften highlights on long swept hair.
    float sweptCut=step(.5,cell.x)*(1.-step(1.5,cell.x))*(step(.5,cell.y)-step(1.5,cell.y)+step(2.5,cell.y));
    float side=turn*smoothstep(-.06,.06,p.x)*sweptCut;
    float sx=188.-(p.z+.015)*1030.+side*(14.+9.*sin(34.*p.z));
    float sy=14.+(hairFit.x-p.y)*867.+side*(6.+p.z*162.);
    float edge=abs(sx-187.);
    // Follow the sweep above the temple without stretching a single pixel row.
    float lower=41.+.88*max(0.,sx-130.);
    float rise=13.*log(1.+exp((sy-lower)/13.));
    sx+=rise*.52;
    sy=max(11.+.0038*edge*edge,sy-.54*rise);
    vec2 l=vec2(clamp(sx,105.,288.),sy);
    vec3 a=texture2D(frontal,(cell+f/362.)/vec2(3.,4.),-1.5).rgb;
    vec3 b=texture2D(lateral,(cell+l/362.)/vec2(3.,4.),-1.5).rgb;
    vec3 lock=mix(a,b,turn);
    float spill=smoothstep(.09,.19,lock.r)*(1.-smoothstep(.009,.042,abs(lock.r-lock.b)));
    float ear=smoothstep(110.,144.,sy)*(1.-smoothstep(231.,265.,sx));
    float temple=smoothstep(23.,58.,rise)*(1.-smoothstep(175.,225.,sx));
    float guard=max(temple,max(spill,max(ear,smoothstep(.33,.60,lock.r))));
    vec3 hair=mix(clamp(lock,pigment*.07,pigment*2.5+.016),pigment*.52,guard);
    float depth=smoothstep(.025,.15,pigment.r);
    float low=smoothstep(.012,.090,-p.z)*(1.-smoothstep(1.717,1.795,p.y));
    float highlight=sweptCut*turn*(.33+.47*low);
    float longPart=sweptCut*(1.-step(1.823,hairFit.x));
    highlight=mix(highlight,.77,longPart*turn*(1.-smoothstep(1.718,1.79,p.y)));
    return mix(pigment*.57,hair,(.41+.49*depth)*(1.-highlight));
  }
`;
// Break up the silhouette with curved locks over the fine groom. Each bundle
// follows a scalp tangent. The attachment inherits the head bone and groom LOD.
var lockCache=new Map();
function lockLayer(slot,shade){
  var style=[0,2,1,2,3,4,4,0,0,2,3,3,1,1,5,3,2,0,3,2,0,3][slot];
  if(style!==2 && style!==5)return null;
  if(lockCache.has(slot))return lockCache.get(slot).clone();
  var rng=seededRng(13715+slot*911),verts=[],colors=[],tri=[];
  var total=[0,270,340,300,225,55][style];
  var height=crownFit[slot][0]-1.704+(style===3?.005:0);
  var temp=new THREE.Vector3();
  for(var k=0;k<total;k++){
    var theta=rng()*Math.PI*2, s=Math.sqrt(rng())*.97, top=Math.sqrt(1-s*s);
    var x=s*Math.sin(theta), z=s*Math.cos(theta);
    var start=new THREE.Vector3(.079*x,1.700+height*top,-.022+.097*z);
    if(start.y<scalpCut(start.x,start.z)+.001)continue;
    var normal=new THREE.Vector3(x,top,z).normalize();
    var flow;
    if(style===5 || style===4){
      var part=slot===5?.011:-.006;
      flow=new THREE.Vector3(.62*Math.sign(start.x-part),-.6+.12*rng(),.34+z);
    }else if(style===3){
      flow=new THREE.Vector3(slot===15||slot===18?-.78:.62,-.74*(1-top),-.82);
    }else flow=new THREE.Vector3(rng()-.5,-.45,.27+rng()*.6);
    flow.addScaledVector(normal,-normal.dot(flow)).normalize();
    var across=normal.clone().cross(flow).normalize();
    var len=[0,.019,.029,.046,.047,.060][style]*(.65+.6*rng());
    if(z>.2)len=Math.min(len,Math.max(.007,(start.y-1.711)*.90));
    var lift=style===5?.006:style===2?.009:style===3?.008:.006;
    var broad=style===5?.0031:style===4?.0027:.0028;
    var turns=style===5?2.1:style===2?1.3:.46;
    var phase=rng()*6.28;
    var tint=.52+rng()*.73;
    var count=style===5?7:5;
    for(var j=0;j<count;j++){
      var spread=(j/(count-1)-.5)*2;
      var base=verts.length/3,run=len*(.93+.13*rng());
      var steps=style===5?22:10;
      for(var m=0;m<=steps;m++){
        var u=m/steps,angle=phase+u*turns*6.28;
        var taper=style===5?1-.74*u*u*u:1-.94*u*u;
        var arc=lift*Math.sin(u*2.82)-.0034-run*run*u*u*4.4;
        if(style===4||style===5)arc+=u*u*.004;
        var coil=style===5?.00105:style===2?.0032:.0014;
        var offset=spread*broad*taper+coil*Math.sin(angle);
        var width=broad*(style===5?.20:.33)*taper;
        if(style===5) offset+=.0035*u*Math.sin(phase+4.*u)+.00033*Math.sin(11.*u+2.*j);
        var brightness=tint*(.44+.65*Math.sin(.8+u*2.2))*(.92+.18*Math.cos(angle+j*.8));
        for(var r=-1;r<=1;r+=2){
          temp.copy(start).addScaledVector(flow,u*run)
            .addScaledVector(normal,arc+coil*Math.cos(angle)+.0006*Math.cos(spread*3.1))
            .addScaledVector(across,offset+r*width);
          verts.push(temp.x,temp.y,temp.z);
          colors.push(brightness,brightness,brightness);
        }
        if(m){var i=base+m*2;tri.push(i-2,i-1,i,i,i-1,i+1);}
      }
    }
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(tri);geo.computeVertexNormals();
  var pigment=shade.clone().multiplyScalar(.63).addScalar(.004);
  var mat=new THREE.MeshStandardMaterial({color:pigment,side:THREE.DoubleSide,vertexColors:true,roughness:.74});
  var layer=new THREE.Mesh(geo,mat);
  layer.name='Crown locks '+slot;
  lockCache.set(slot,layer);
  return layer;
}
function attachGroom(geo,head,shade,cut,profile,slot){
  var material=new THREE.MeshStandardMaterial({vertexColors:true,color:shade,roughness:.76,side:THREE.DoubleSide});
  material.onBeforeCompile=function(shader){
    Object.assign(shader.uniforms,{bone:{value:profile.bone},style:{value:profile.hair},
      hairFit:{value:new THREE.Vector4(...crownFit[slot])},
      hairMap:{value:faceMap(Math.floor(slot/11))},
      sideHair:{value:faceMap(2+Math.floor(slot/11))},
      swept:{value:[4,18].includes(slot)?1:slot===15?.82:slot===21?.64:0},
      hairCell:{value:new THREE.Vector2(slot%11%3,Math.floor(slot%11/3))},
      coil:{value:profile.curls}});
    shader.vertexShader=skullGLSL+'uniform float swept; varying vec3 hairLocal; varying vec3 flow; attribute vec4 strand; uniform vec4 style; uniform float coil;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 root=strand.xyz;
      float t=strand.w;
      float top=smoothstep(1.685,1.772,root.y);
      float fringe=smoothstep(-.053,.05,root.z);
      float part=smoothstep(.001,.009,abs(root.x+.038*style.z));
      float wave=sin(178.*root.x+3.*cos(101.*root.z));
      float curl=sin(282.*root.z+wave*3.+t*6.28);
      float density=smoothstep(.0,.024,root.y-(1.61+.10*smoothstep(-.107,-.017,root.z)+.033*smoothstep(.004,.05,root.z)));
      float len=(.12+.61*density)*style.x*(.85+.15*sin(471.*root.x+root.z*351.))*mix(max(.31,style.y),1.,top)*(.87+.13*wave)*mix(1.,.48+.52*part,abs(style.z));
      vec3 outward=normalize(vec3(root.x*1.4,root.y-1.697,root.z+.024));
      vec3 rootFlow=vec3(style.z*top+.18*wave,-.75*(1.-top),style.w*fringe-.47);
      rootFlow-=outward*dot(rootFlow,outward);
      flow=normalize(normalMatrix*normalize(rootFlow+outward*(1.-t*1.24)));
      vec3 sweep=vec3(style.z*top+.29*wave,-.44*(1.-top)+.12*curl,style.w*fringe+.26*wave);
      sweep-=dot(outward,sweep)*outward;
      vec3 transformed=skull(root)+(.10+.33*density)*(position-root);
      transformed+=len*(outward*(.6*sin(t*2.13)+.18*t)+t*sweep+coil*t*vec3(curl,.24*wave,cos(6.*t+wave)));
      // Long locks follow the crown and fall behind the ear.
      vec3 comb=vec3(style.z*.94+.24*wave,-.61*(1.-top),-.77);
      comb-=outward*dot(outward,comb);
      float groupWave=sin(root.x*188.+root.z*92.+1.4*sin(root.y*94.));
      float drop=t*t*(1.-top);
      vec3 lockPos=skull(root)+.22*(position-root)+len*(
        outward*(.63*sin(2.9*t)+.18*t+.23*groupWave*t)
        +comb*t*.93+vec3(.31*groupWave*t,-.25*drop+.19*curl*t,.08*wave*t)+coil*t*vec3(curl,.26*wave,cos(5.*t+wave)));
      // Vary lift along swept locks and draw neighboring tips together.
      float ribbon=410.*(root.x-.33*root.z+.004*sin(root.z*77.));
      lockPos+=t*top*(.0031*outward*cos(ribbon)-.0018*vec3(1.,0.,-.33)*sin(ribbon));
      transformed=mix(transformed,lockPos,swept);
      float waveGroup=sin(251.*root.x+cos(130.*root.z)*3.)*cos(212.*root.z+root.x*74.);
      transformed+=outward*style.x*(.24*waveGroup+.035*curl)*t*top;
      // Taper the lateral hair down towards the temples and occipital bone.
      float trim=1.-smoothstep(1.692,1.754,root.y+.15*root.z);
      transformed=mix(transformed,skull(root)+.09*(position-root),trim*.66*swept*smoothstep(-.066,.003,root.z));
      hairLocal=transformed;
    `);
    shader.fragmentShader=hairProjection+'varying vec3 hairLocal; varying vec3 flow; uniform sampler2D hairMap,sideHair; uniform float swept; uniform vec2 hairCell; \n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),3.);
      outgoingLight=vec3(.023,.019,.015)*rim+diffuseColor.rgb*(.52+.48*max(dot(normal,normalize(vec3(-.5,.85,.2))),0.))+outgoingLight*.19;
      float taperLine=hairLocal.y+.15*hairLocal.z-.012*sin(hairLocal.z*39.);
      taperLine=mix(1.772,taperLine,swept*smoothstep(-.067,.016,hairLocal.z));
      vec3 lock=hairAlbedo(hairLocal,diffuse,hairCell,hairMap,sideHair);
      float sweptBand=hairLocal.x-.33*hairLocal.z+.004*sin(77.*hairLocal.z);
      float stroke=sin(410.*sweptBand)+.48*sin(960.*sweptBand);
      lock*=1.+swept*.145*stroke;
      // Follow curved comb lines from temples into the swept crown.
      float h=hairLocal.y-1.70;
      float comb=h+.32*hairLocal.z+.003*sin(87.*hairLocal.z+32.*h)+.21*hairLocal.x;
      float waves=sin(comb*418.+2.7*sin(56.*hairLocal.z+43.*h))+sin(comb*1304.)*.46;
      float taper=smoothstep(1.68,1.78,taperLine);
      lock*=(.45+.61*taper)*(1.+.115*waves+.055*sin(3800.*comb));
      vec3 halfLight=normalize(normalize(vViewPosition)+normalize(vec3(-.48,.78,.44)));
      float glint=dot(normalize(flow),halfLight);
      float sheen=pow(max(0.,1.-glint*glint),13.);
      float lightSide=.32+.68*max(0.,dot(normal,normalize(vec3(-.47,.80,.35))));
      vec3 strandLight=vec3(.025,.024,.023)*sheen*lightSide*vColor.r;
      outgoingLight=outgoingLight*.07+lock*(.86+.22*vColor.r)+strandLight+vec3(.009,.010,.011)*rim;
      #include <opaque_fragment>
    `);
  };
  var mesh=new THREE.Mesh(growHair(geo,cut),material);
  var locks=lockLayer(slot,shade);
  if(locks)mesh.add(locks);
  mesh.applyMatrix4(head.matrixWorld.clone().invert());
  head.add(mesh);
  return mesh;
}
// Eye midpoint, half spacing, lip line (pixels in each 362px tile),
// cheek colour and hair pigment. Bind-space coordinates follow the skinned head.
var faceFit=[
 [184,124,36,208,0x513128,0x17110f],[182,130,34,202,0xc08670,0x281d18],
 [183,129,35,201,0xb57858,0x191413],[186,132,34,209,0xbb8268,0x261912],
 [188,139,35,216,0xcd9079,0x94704a],[188,133,35,211,0xb77958,0x171412],
 [189,133,34,212,0xbf8666,0x191615],[183,130,34,207,0xc18570,0x34241c],
 [188,130,34,208,0xad7053,0x18120e],[191,151,35,227,0x946044,0x211511],
 [182,140,36,214,0xd39880,0x795437],
 [190,151,38,225,0xca9276,0xb48954],[183,144,36,218,0xa86a51,0x261813],
 [182,140,37,212,0x4c3029,0x171210],[185,131,37,210,0x543630,0x191415],
 [186,131,36,204,0xd39676,0x956442],[189,130,36,204,0xb27557,0x251914],
 [184,138,35,212,0xbe8069,0x33261c],[186,143,38,228,0xc4846a,0x674830],
 [188,144,36,219,0xbf856b,0x261a13],[187,125,35,198,0xac715b,0x291d18],
 [189,135,36,212,0xc8846a,0xa37746]
];
// Eye and ear centres in the profile photographs (pixels within one tile).
var profileFit=[
 [104,134,221,159],[101,139,213,169],[102,138,211,170],
 [108,135,222,175],[105,141,218,171],[104,138,220,172],
 [109,137,224,176],[101,135,219,170],[109,134,224,176],
 [100,151,214,182],[105,144,215,178],
 [99,154,213,183],[95,149,208,176],[87,148,206,177],
 [93,135,210,169],[99,133,213,169],[93,134,210,166],
 [105,137,226,174],[103,140,217,167],[106,143,221,171],
 [103,127,222,171],[102,135,220,176]
];
// Rest-pose offsets in millimetres for socket depth, lip projection,
// jaw width and chin length. Interpolate over regions, not hard edges.
var faceSculpt=[
 [2,3,3,1], [1,0,1,1], [1,1,2,-1], [0,1,2,1], [2,-1,4,0],
 [0,1,0,0], [-1,2,-1,1], [2,0,3,1], [2,2,4,2], [0,2,-1,1],
 [1,1,3,-1], [2,0,4,0], [1,1,1,2], [1,3,4,1], [1,2,0,1],
 [2,0,3,0], [0,-2,2,-2], [2,1,4,0], [1,0,2,1], [2,1,-1,3],
 [1,1,2,0], [2,2,3,2]
];
// Side silhouette sampled at 4 mm intervals in bind space, starting at 1.580 m.
// Components: photo row, nose-facing edge, scan depth and bounded depth correction (mm).
var profileSections=[
  [[279,135,51,-9],[273,100,59,5.9],[268,83,69,8.3],[262,76,74,8.3],[257,73,75,9],[251,72,77,8.2],[246,72,77,8.2],[240,71,77,9.0],[234,63,76,9],[229,59,74,9],[223,57,75,9],[218,59,77,9],[212,61,78,9],[207,58,78,9],[202,58,80,9],[197,60,81,9],[192,64,80,9],[187,67,79,9],[182,63,79,9],[177,58,88,7.4],[172,56,91,5.9],[168,56,92,4.9],[163,59,91,3.7],[159,64,89,2.1],[154,68,88,0.2],[150,72,84,1.2],[145,76,82,0.3],[141,80,78,1.4],[136,78,77,3.9],[132,75,75,8.1],[127,80,71,8.4],[122,80,72,7.4],[118,76,72,9],[113,75,73,9],[108,76,74,8.3],[103,77,74,7.6]],
  [[274,115,51,0.4],[268,70,59,9],[263,63,69,9],[257,61,74,9],[252,58,75,9],[246,59,77,9],[241,61,77,9],[235,64,77,9],[230,64,76,9],[225,62,74,9],[219,60,75,9],[214,61,77,9],[209,61,78,9],[204,58,78,9],[200,57,80,9],[196,58,81,9],[191,59,80,9],[187,62,79,9],[183,58,79,9],[178,50,88,9],[174,48,91,9],[170,48,92,9],[166,49,91,9],[162,53,89,9],[158,57,88,7.4],[153,62,84,7.6],[149,64,82,8.1],[145,67,78,9],[141,71,77,7.8],[137,74,75,7.5],[132,76,71,9],[127,72,72,9],[123,71,72,9],[118,72,73,9],[113,74,74,8.5],[108,75,74,7.7]],
  [[276,127,51,-8.5],[270,81,59,9],[265,71,69,9],[259,67,74,9],[254,66,75,9],[248,68,77,9],[242,70,77,9],[237,71,77,9],[231,68,76,9],[225,66,74,9],[220,63,75,9],[214,65,77,9],[209,64,78,9],[205,61,78,9],[200,60,80,9],[196,60,81,9],[192,62,80,9],[188,62,79,9],[183,52,79,9],[179,50,88,9],[175,50,91,9],[171,50,92,9],[166,53,91,9],[162,55,89,9],[158,59,88,7.5],[153,62,84,9],[149,65,82,8.9],[145,68,78,9],[140,72,77,8.4],[136,74,75,8.8],[131,77,71,9],[126,74,72,9],[122,73,72,9],[117,72,73,9],[112,75,74,9],[107,77,74,7.5]],
  [[273,109,51,9],[267,74,59,9],[262,66,69,9],[256,64,74,9],[251,64,75,9],[245,66,77,9],[240,67,77,9],[235,69,77,9],[230,69,76,9],[224,66,74,9],[219,64,75,9],[214,65,77,9],[209,67,78,9],[204,65,78,9],[200,64,80,9],[195,64,81,9],[190,66,80,9],[186,68,79,9],[181,65,79,9],[177,58,88,9],[172,55,91,9],[168,55,92,9],[163,57,91,9],[159,61,89,8.0],[155,64,88,6.8],[150,68,84,7.8],[146,71,82,7.6],[142,74,78,9],[137,77,77,8.1],[133,82,75,6.4],[128,82,71,9],[123,77,72,9],[119,76,72,9],[114,77,73,9],[109,80,74,8.9],[104,81,74,8.1]],
  [[275,118,51,1.2],[269,84,59,9],[264,68,69,9],[258,63,74,9],[253,62,75,9],[248,61,77,9],[242,62,77,9],[237,63,77,9],[232,62,76,9],[227,60,74,9],[222,57,75,9],[217,58,77,9],[212,59,78,9],[207,57,78,9],[202,57,80,9],[197,60,81,9],[192,62,80,9],[187,62,79,9],[182,56,79,9],[177,52,88,9],[172,50,91,9],[168,50,92,9],[165,52,91,9],[161,57,89,9],[157,61,88,7.1],[154,64,84,8.8],[150,67,82,8.6],[146,70,78,9],[143,73,77,9],[139,77,75,8.1],[134,78,71,9],[129,74,72,9],[125,72,72,9],[120,72,73,9],[115,72,74,9],[110,72,74,9]],
  [[275,123,51,-2.9],[269,73,59,9],[264,68,69,9],[258,65,74,9],[253,65,75,9],[248,68,77,9],[243,69,77,9],[238,70,77,9],[233,70,76,9],[228,67,74,9],[223,63,75,9],[218,64,77,9],[214,66,78,9],[209,64,78,9],[204,63,80,9],[200,63,81,9],[195,65,80,9],[190,69,79,8.6],[185,62,79,9],[181,58,88,7.7],[176,57,91,5.4],[172,58,92,3.7],[167,61,91,2.5],[163,64,89,2.3],[158,68,88,0.4],[154,71,84,2.2],[149,74,82,2.0],[145,77,78,3.8],[140,73,77,7.7],[136,74,75,9.0],[131,75,71,9],[126,76,72,9],[122,74,72,9],[117,73,73,9],[112,75,74,9],[107,76,74,8.5]],
  [[277,129,51,-3.8],[271,90,59,9],[266,82,69,9],[260,77,74,9],[255,76,75,9],[250,75,77,9],[245,75,77,9],[240,74,77,9],[235,72,76,9],[230,70,74,9],[225,67,75,9],[220,67,77,9],[215,69,78,9],[210,67,78,9],[205,66,80,9],[200,68,81,9],[195,71,80,9],[190,72,79,9],[185,69,79,9],[180,64,88,7.3],[175,62,91,5.7],[171,62,92,4.7],[166,64,91,4.3],[162,68,89,3.3],[157,72,88,1.3],[153,75,84,3.1],[148,78,82,2.9],[144,80,78,5.4],[139,76,77,9],[135,77,75,9],[130,77,71,9],[125,80,72,9],[121,77,72,9],[116,75,73,9],[111,70,74,9],[106,67,74,9]],
  [[276,113,51,2.4],[270,67,59,9],[265,56,69,9],[259,55,74,9],[254,53,75,9],[248,53,77,9],[242,57,77,9],[236,58,77,9],[230,61,76,9],[224,58,74,9],[218,57,75,9],[212,57,77,9],[207,58,78,9],[202,55,78,9],[198,52,80,9],[193,52,81,9],[189,54,80,9],[184,58,79,9],[180,57,79,9],[175,50,88,9],[171,47,91,9],[167,47,92,8.9],[163,48,91,9],[158,51,89,9],[154,54,88,7.9],[150,57,84,9],[146,60,82,9],[141,63,78,9],[137,65,77,9],[133,68,75,9],[128,70,71,9],[123,71,72,9],[119,67,72,9],[114,66,73,9],[109,67,74,9],[104,67,74,9]],
  [[274,82,51,9],[268,69,59,9],[263,65,69,9],[257,63,74,9],[252,63,75,9],[247,63,77,9],[241,64,77,9],[236,64,77,9],[231,62,76,9],[226,60,74,9],[221,59,75,9],[216,60,77,9],[211,62,78,9],[206,61,78,9],[201,60,80,9],[196,62,81,9],[191,65,80,9],[186,67,79,9],[181,63,79,9],[176,56,88,9],[171,54,91,9],[167,54,92,9],[162,57,91,9],[158,60,89,9],[154,62,88,8.7],[149,66,84,9],[145,68,82,9],[141,71,78,9],[136,72,77,9],[132,74,75,9],[127,76,71,9],[122,76,72,9],[118,73,72,9],[113,73,73,9],[108,75,74,9],[103,76,74,9]],
  [[289,76,51,9],[283,63,59,9],[278,59,69,9],[272,57,74,9],[267,57,75,9],[261,58,77,9],[256,61,77,9],[250,62,77,9],[244,61,76,9],[239,56,74,9],[233,54,75,9],[228,55,77,9],[223,57,78,9],[218,55,78,9],[214,54,80,9],[209,55,81,9],[205,58,80,9],[200,62,79,9],[196,63,79,9],[191,56,88,6.8],[187,53,91,6.0],[183,53,92,5.0],[179,53,91,6.0],[174,56,89,5.8],[170,59,88,4.6],[166,64,84,4.8],[162,67,82,4.6],[157,71,78,5.6],[153,73,77,5.1],[149,75,75,5.6],[144,76,71,8.9],[139,78,72,6.4],[135,77,72,7.1],[130,75,73,7.6],[125,76,74,5.9],[120,78,74,4.4]],
  [[279,111,51,6.4],[273,66,59,9],[268,62,69,9],[262,60,74,9],[257,59,75,9],[252,59,77,9],[246,61,77,9],[241,63,77,9],[236,62,76,9],[231,58,74,9],[226,57,75,9],[221,58,77,9],[216,60,78,9],[211,58,78,9],[207,57,80,9],[203,58,81,9],[198,60,80,9],[194,63,79,9],[190,62,79,9],[185,53,88,9],[181,51,91,9],[177,51,92,9],[172,52,91,9],[168,56,89,9],[164,59,88,9],[159,63,84,9],[155,65,82,9],[151,68,78,9],[146,71,77,9],[142,72,75,9],[137,75,71,9],[132,73,72,9],[128,69,72,9],[123,70,73,9],[118,71,74,9],[113,72,74,9]],
  [[287,111,51,2.1],[281,63,59,9],[276,57,69,9],[270,54,74,9],[265,53,75,9],[260,54,77,9],[254,56,77,9],[249,58,77,9],[244,60,76,9],[239,59,74,9],[234,55,75,9],[229,57,77,9],[224,59,78,9],[219,55,78,9],[215,55,80,9],[210,58,81,9],[205,58,80,9],[201,57,79,9],[196,50,79,9],[192,45,88,9],[187,43,91,9],[183,44,92,9],[179,46,91,9],[175,49,89,9],[171,53,88,8.3],[168,56,84,9],[164,60,82,9],[160,63,78,9],[156,66,77,9],[152,69,75,9],[147,72,71,9],[142,71,72,9],[138,69,72,9],[133,68,73,9],[128,70,74,9],[123,71,74,8.9]],
  [[288,65,51,9],[282,61,59,9],[277,59,69,9],[271,57,74,9],[266,58,75,9],[260,60,77,9],[255,61,77,9],[249,63,77,9],[243,60,76,9],[238,56,74,9],[232,54,75,9],[227,56,77,9],[222,58,78,9],[217,55,78,9],[213,55,80,9],[209,57,81,9],[204,58,80,9],[200,61,79,8.6],[196,58,79,9],[191,51,88,7.1],[187,48,91,6.4],[183,48,92,5.4],[178,49,91,5.6],[174,52,89,5.3],[169,56,88,3.3],[165,60,84,4.3],[160,64,82,3.3],[156,67,78,5.1],[151,71,77,3.1],[147,75,75,2.0],[142,78,71,3.8],[137,78,72,2.8],[133,76,72,4.3],[128,75,73,4.0],[123,76,74,2.3],[118,77,74,1.5]],
  [[287,51,51,9],[281,48,59,9],[276,46,69,9],[270,43,74,9],[265,44,75,9],[259,44,77,9],[253,45,77,9],[247,48,77,9],[241,47,76,9],[235,39,74,9],[229,37,75,9],[223,39,77,9],[218,45,78,9],[213,43,78,9],[209,42,80,9],[204,43,81,9],[200,45,80,9],[195,52,79,8.0],[191,50,79,9],[186,44,88,4.7],[182,42,91,3.1],[178,43,92,1.4],[174,45,91,1.0],[170,48,89,0.9],[166,52,88,-1.0],[162,57,84,-0.6],[158,61,82,-1.4],[154,64,78,0.4],[150,65,77,0.7],[146,71,75,-1.6],[141,70,71,3.1],[136,68,72,3.6],[132,66,72,5.0],[127,65,73,4.7],[122,66,74,3.0],[117,68,74,1.6]],
  [[282,64,51,9],[276,54,59,9],[271,53,69,9],[265,52,74,9],[259,52,75,9],[253,53,77,9],[247,54,77,9],[241,55,77,9],[235,55,76,9],[229,52,74,9],[223,49,75,9],[217,48,77,9],[212,51,78,9],[207,50,78,9],[202,48,80,9],[197,49,81,9],[192,52,80,9],[187,55,79,9],[183,51,79,9],[178,46,88,8.1],[173,44,91,6.6],[169,44,92,5.6],[164,46,91,5.1],[160,50,89,4.2],[155,55,88,1.6],[151,58,84,3.4],[146,62,82,2.5],[142,66,78,3.6],[137,68,77,3.2],[133,73,75,1.5],[128,74,71,4.8],[123,75,72,3.1],[119,74,72,3.8],[114,72,73,4.3],[109,72,74,3.3],[104,74,74,1.8]],
  [[273,119,51,-3.9],[267,70,59,9],[262,61,69,9],[256,57,74,9],[251,56,75,9],[246,56,77,9],[240,57,77,9],[235,59,77,9],[230,61,76,9],[225,60,74,9],[220,58,75,9],[215,57,77,9],[210,60,78,9],[205,58,78,9],[200,55,80,9],[195,57,81,9],[190,58,80,9],[185,58,79,9],[180,53,79,9],[175,46,88,9],[170,43,91,9],[166,43,92,9],[161,44,91,9],[157,47,89,9],[153,52,88,9],[148,57,84,9],[144,61,82,8.3],[140,64,78,9],[135,67,77,8.9],[131,71,75,7.9],[126,73,71,9],[121,71,72,9],[117,70,72,9],[112,70,73,9],[107,70,74,9],[102,72,74,8.1]],
  [[287,56,51,9],[281,54,59,9],[276,50,69,9],[270,48,74,9],[264,47,75,9],[256,47,77,9],[249,52,77,9],[241,56,77,9],[234,53,76,9],[226,53,74,9],[218,53,75,9],[211,59,77,9],[205,59,78,8.7],[200,53,78,9],[196,52,80,9],[192,50,81,9],[187,50,80,9],[183,53,79,9],[179,50,79,9],[174,44,88,9],[170,41,91,8.8],[166,41,92,7.8],[162,42,91,8.1],[157,46,89,7.1],[153,50,88,5.2],[149,54,84,6.3],[145,58,82,5.4],[140,63,78,5.8],[136,66,77,4.6],[132,71,75,3.0],[127,72,71,6.3],[122,71,72,6.0],[118,69,72,7.4],[113,70,73,5.7],[108,71,74,4.0],[103,72,74,3.3]],
  [[285,90,51,9],[279,69,59,9],[274,65,69,9],[268,60,74,9],[262,57,75,9],[256,57,77,9],[250,57,77,9],[244,59,77,9],[238,63,76,9],[231,64,74,9],[225,64,75,9],[219,64,77,9],[214,65,78,9],[209,64,78,9],[204,61,80,9],[199,61,81,9],[194,62,80,9],[189,65,79,9],[185,62,79,9],[180,55,88,9],[175,53,91,7.5],[171,53,92,6.5],[166,55,91,6.1],[162,58,89,6.0],[157,62,88,4.2],[153,65,84,6.1],[148,69,82,5.3],[144,71,78,7.9],[139,74,77,6.8],[135,76,75,7.4],[130,79,71,9],[125,73,72,9],[121,72,72,9],[116,74,73,9],[111,75,74,9],[106,76,74,8.4]],
  [[283,119,51,-0.9],[277,73,59,9],[272,67,69,9],[266,64,74,9],[261,63,75,9],[256,64,77,9],[251,65,77,9],[246,67,77,9],[241,66,76,9],[236,63,74,9],[231,61,75,9],[226,63,77,9],[221,61,78,9],[216,58,78,9],[211,59,80,9],[206,60,81,9],[201,60,80,9],[196,54,79,9],[190,44,79,9],[185,43,88,9],[180,43,91,9],[175,46,92,9],[171,49,91,9],[166,52,89,9],[161,56,88,9],[156,58,84,9],[152,61,82,9],[147,64,78,9],[142,67,77,9],[138,69,75,9],[133,68,71,9],[128,64,72,9],[124,63,72,9],[119,64,73,9],[114,65,74,9],[109,65,74,9]],
  [[278,70,51,9],[272,63,59,9],[267,60,69,9],[261,58,74,9],[256,58,75,9],[251,59,77,9],[246,61,77,9],[241,64,77,9],[236,65,76,9],[231,64,74,9],[226,62,75,9],[221,64,77,9],[216,65,78,9],[211,61,78,9],[207,61,80,9],[203,61,81,9],[198,61,80,9],[194,63,79,9],[190,56,79,9],[185,51,88,9],[181,50,91,9],[177,50,92,9],[172,53,91,9],[168,56,89,9],[163,60,88,8.0],[159,63,84,9],[154,66,82,9],[150,68,78,9],[145,71,77,9],[141,74,75,9],[136,76,71,9],[131,75,72,9],[127,72,72,9],[122,71,73,9],[117,73,74,9],[112,75,74,9]],
  [[275,68,51,9],[269,57,59,9],[264,54,69,9],[258,52,74,9],[253,52,75,9],[247,53,77,9],[241,56,77,9],[235,58,77,9],[229,57,76,9],[223,54,74,9],[217,52,75,9],[211,56,77,9],[206,54,78,9],[201,52,78,9],[196,54,80,9],[192,55,81,9],[187,56,80,9],[182,55,79,9],[177,47,79,9],[173,43,88,9],[168,42,91,9],[163,42,92,9],[158,45,91,9],[154,48,89,9],[149,52,88,9],[144,56,84,9],[139,60,82,9],[134,63,78,9],[129,67,77,9],[125,70,75,9],[120,72,71,9],[115,67,72,9],[111,65,72,9],[106,66,73,9],[101,68,74,9],[96,68,74,9]],
  [[281,83,51,9],[275,58,59,9],[270,51,69,9],[264,46,74,9],[258,44,75,9],[252,44,77,9],[246,46,77,9],[240,49,77,9],[234,52,76,9],[227,48,74,9],[221,48,75,9],[215,46,77,9],[209,47,78,9],[204,47,78,9],[199,44,80,9],[193,44,81,9],[188,47,80,9],[183,51,79,9],[178,49,79,9],[172,42,88,9],[167,39,91,9],[163,39,92,9],[159,40,91,9],[156,43,89,9],[152,48,88,9],[148,52,84,9],[144,56,82,9],[141,59,78,9],[137,62,77,9],[133,64,75,9],[128,66,71,9],[123,64,72,9],[119,61,72,9],[114,61,73,9],[109,63,74,9],[104,64,74,9]]
];
var faceMaps=[];
function faceMap(team){
  if(!faceMaps[team]){
    var tex=new THREE.TextureLoader().load(squadFaces[team]);
    tex.flipY=false;
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=4;
    faceMaps[team]=tex;
  }
  return faceMaps[team];
}
// One immutable rest mesh per portrait and source rig. Keep the source coordinates
// as texture landmarks. The bind weights and UVs remain those of the licensed scan.
var sculptCache=new WeakMap();
function sculptHead(source,spec){
  var bank=sculptCache.get(source);
  if(!bank){ bank=new Map(); sculptCache.set(source,bank); }
  var n=spec.tile,shape=spec.profile,features=spec.features;
  var id=n+'|'+shape.bone.toArray().join(',')+'|'+features.toArray().join(',');
  if(bank.has(id)) return bank.get(id);
  var geo=source.clone(), p=geo.attributes.position, ref=source.attributes.position;
  var bone=shape.bone, f=shape.face, offsets=faceSculpt[n], rows=profileSections[n];
  var width=faceFit[n][2]/35, smile=n===16?1:0;
  // Per-person widths of the mandibular angle, cheekbone and bridge in mm.
  var dims=[[4,2,3],[-1,0,-1],[1,-1,0],[2,0,-1],[3,1,-2],[0,3,1],
    [-2,3,1],[3,1,0],[2,3,1],[-1,1,2],[1,-1,-1],[3,2,-1],[0,1,2],
    [4,2,4],[0,0,2],[2,2,-1],[2,4,1],[4,2,0],[-1,1,0],[0,1,0],[1,0,0],[2,1,0]][n];
  function step(a,b,x){return smooth01((x-a)/(b-a));}
  function bell(x,r){return Math.exp(-x*x/(r*r));}
  geo.name='Player head '+n;
  geo.setAttribute('scanCoord',ref.clone());
  for(var i=0;i<p.count;i++){
    var x=ref.getX(i),y=ref.getY(i),z=ref.getZ(i),ax=Math.abs(x),side=Math.sign(x);
    var h=step(1.56,1.65,y),front=step(-.006,.049,z);
    var X=x*(1+h*bone.x*.086), Y=y+h*(y-1.643)*bone.y*.083;
    var Z=z+h*(z+.027)*bone.z*.064;
    var brow=front*bell(y-1.694,.0204),cheek=front*bell(y-1.666,.024);
    var jaw=step(1.565,1.60,y)*(1-step(1.61,1.665,y));
    var chin=front*bell(y-1.597,.0147);
    var cheekSide=step(.018,.05,ax), angle=step(.019,.055,ax);
    X+=side*(.003*f.x+.008*(width-1))*brow*step(.006,.023,ax);
    Y+=.004*f.y*brow+.006*bone.w*step(1.555,1.596,y)*(1-step(1.60,1.644,y));
    X*=1+cheek*(.018+.075*f.z)+jaw*((features.x-.5)*.08-.032)+chin*.06*f.w;
    X+=side*.001*((offsets[2]*.65+dims[0])*jaw*angle+dims[1]*cheek*cheekSide);
    Y+=jaw*(.008*angle-.003*front)-chin*(.002*features.y+.001*offsets[3]);
    Z+=.007*f.w*cheek*cheekSide+(.006*(features.y-.5)-.002*cheekSide*front)*jaw;
    Z+=chin*(.003+.003*features.z)-.005*cheek*(1-step(.015,.039,ax));
    var pinna=step(.067,.079,ax)*(1-step(1.698,1.727,y));
    X+=side*pinna*.009*(features.w-.68);
    Y+=pinna*((y-1.673)*.29*f.x+.006*f.w);
    Z+=pinna*.009*f.y;
    // Shape the bony orbit, corneal bulge, eyelid rim and brow separately.
    var eyeX=ax-.031, eyeY=y-1.694;
    var socket=brow*bell(eyeX,.0185);
    var sphere=front*bell(eyeX,.012)*bell(eyeY,.007);
    var crease=front*bell(eyeX,.014)*bell(eyeY-.0065,.0026);
    Z+=.0031*sphere-.0008*crease-.001*offsets[0]*socket;
    Z+=front*.0016*bell(eyeX,.021)*bell(eyeY-.013,.0065);
    var mouth=front*(1-step(.016,.034,ax))*bell(y-1.625,.011);
    var corner=front*bell(ax-.029,.0154)*bell(y-1.627,.0147);
    Y+=.005*smile*corner;
    Z+=.001*offsets[1]*mouth+smile*(.004*cheek*cheekSide-.003*corner);
    Z+=smile*.002*front*bell(y-1.617,.0077)*(1-step(.010,.036,ax));
    // Keep a continuous lip margin over the rounded dental arch.
    var seal=smile*front*(1-step(.018,.033,ax))*bell(y-1.629,.014);
    Z+=(.0799-17.2*ax*ax-Z)*seal*.91;
    var nose=1-step(.003,.024,ax),tip=front*bell(y-1.658,.0154);
    var row=clamp((y-1.58)*250,0,34.999),k=Math.floor(row);
    var depth=rows[k][3]+(row-k)*(rows[k+1][3]-rows[k][3]);
    var contour=front*(1-step(.008,.044,ax))*step(1.581,1.600,y)*(1-step(1.693,1.721,y));
    Z+=.00067*depth*contour+.009*nose*step(.065,.084,z)*(features.z-.55);
    Z+=tip*((n===13?.008:n===8?.004:n===19?.002:0)*(1-step(.006,.03,ax))-.0015*nose-.004*smile);
    X+=side*.001*dims[2]*tip*bell(ax-.012,.009);
    X*=1+nose*cheek*.25*(features.z-.5);
    // Round the maxilla into the cheek and soften the chin in profile.
    var midface=front*bell(ax-.027,.021)*bell(y-1.655,.022);
    Z+=.0032*midface+.0021*mouth*(1-smile);
    Z-=front*.0035*bell(y-1.602,.014)*bell(ax,.024);
    Z+=.0022*tip*nose*(1-smile);
    // Keep the upper lip slightly forward and the labiomental groove recessed.
    var muzzle=front*(1-smile)*(1-step(.004,.026,ax));
    Z+=muzzle*(.0028*bell(y-1.632,.0048)+.0016*bell(y-1.622,.004)-.0015*bell(y-1.614,.005));
    Z+=front*bell(ax-.014,.012)*bell(y-1.679,.013)*.0017;
    // Give the zygomatic arch depth behind each eye, then recede into the
    // hollow between the masseter and the corners of the mouth.
    var prominence=(n===5||n===6||smile)?-.18:(n===7?.82:.28);
    var malar=prominence*bell(ax-.043,.023)*bell(y-1.668,.018)*step(.006,.042,z);
    var hollow=.48*bell(ax-.045,.019)*bell(y-1.637,.016)*step(.001,.04,z);
    var masseter=bell(ax-.052,.018)*bell(y-1.622,.024)*bell(z-.014,.026);
    var chinPad=bell(y-1.607,.013)*bell(ax,.027)*front;
    X+=side*(.0021*malar-.0013*hollow+.0023*masseter);
    Z+=(.0045+.0006*dims[1])*malar-.0016*hollow+.0014*masseter;
    Y+=.0012*malar+.0014*chinPad;
    if(n===5||n===6){
      X+=side*.0038*jaw*step(.019,.05,ax);
      X-=side*.0028*cheek*cheekSide;
      Z-=.0021*cheek*cheekSide;
    }
    // Ease the mandibular angle into the underside of the chin.
    var lower=bell(y-1.594,.019)*step(.008,.05,z);
    X*=1-.038*lower;
    Z-=.0016*lower*(1-step(.015,.051,ax));
    p.setXYZ(i,X,Y,Z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  // Bound the cache when squads change. Live meshes retain their own references.
  if(bank.size>=32)bank.delete(bank.keys().next().value);
  bank.set(id,geo);
  return geo;
}
// Curved upper dental arch for the open-mouth portrait. All crowns and the
// shaded oral cavity share one draw call, rigidly attached to the upper jaw.
var dentalArch;
function attachDentition(head){
  if(!dentalArch){
    var verts=[],colors=[],indices=[];
    function grid(w,h,point){
      var base=verts.length/3;
      for(var j=0;j<=h;j++)for(var i=0;i<=w;i++){
        point(i/w,j/h);
        if(i&&j){
          var v=base+j*(w+1)+i;
          indices.push(v-w-2,v-w-1,v, v-w-2,v,v-1);
        }
      }
    }
    grid(24,3,function(u,v){
      var x=u*70-35;
      verts.push(x*.001,1.608+v*.037,.064-x*x*.000020);
      colors.push(.044,.011,.009);
    });
    // Gingiva behind the embrasures, then the lower lip's wet inner edge.
    grid(32,6,function(u,v){
      var x=u*54-27;
      verts.push(x*.001,1.621+v*.012,.0774-x*x*.000018);
      colors.push(.27-.12*v,.18-.13*v,.14-.095*v);
    });
    grid(30,6,function(u,v){
      var x=u*50-25;
      verts.push(x*.001,1.619+v*.0037,.0745-x*x*.000018);
      colors.push(.18,.055,.048);
    });
    [-1,1].forEach(function(side){
      var edge=.008;
      [8.2,6.5,6.2,5.9].forEach(function(w,k){
        var mid=edge+w/2;
        grid(10,8,function(u,v){
          var t=2*u-1, x=mid+t*w*.5*(1.009-.051*Math.pow(1-v,5));
          var y=1622.8+mid*.046+.57*k+v*(12-.37*k)+.52*t*t*(1-v);
          var z=78.55-.018*x*x-.020*Math.pow(Math.max(0,x-13),2)-.32*t*t-.48*Math.pow(2*v-1,2);
          verts.push(side*x*.001,y*.001,z*.001);
          var shade=(.76-.062*k)*(1-.15*t*t)*(1-.26*v*v)*(1-.10*Math.pow(1-v,4));
          colors.push(shade,.91*shade,.78*shade);
        });
        edge+=w;
      });
    });
    var geo=new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    dentalArch=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
      vertexColors:true,side:THREE.DoubleSide,roughness:.48
    }));
    dentalArch.name='Maxillary arch';
  }
  var arch=dentalArch.clone();
  arch.applyMatrix4(head.matrixWorld.clone().invert());
  head.add(arch);
  return arch;
}
function scanFinish(spec,dark) {
  var atlas=faceMap(Math.floor(spec.tile/11));
  var sideAtlas=faceMap(2+Math.floor(spec.tile/11));
  var n=spec.tile, f=faceFit[n], cell=n%11;
  var m=new THREE.MeshStandardMaterial({
    map:FOOT.complexion,normalMap:FOOT.relief,normalScale:new THREE.Vector2(.64,.64),
    roughness:.66, color:spec.skin
  });
  if(dark)m.color.multiply(new THREE.Color(.32,.22,.18));
  m.onBeforeCompile=function(sh){
    Object.assign(sh.uniforms,{
      hairFit:{value:new THREE.Vector4(...crownFit[n])},
      sections:{value:new Float32Array(profileSections[n].flat())},
      neckShape:{value:spec.neckShape}, restSmile:{value:n===16?1:0}, neckPhoto:{value:sideAtlas},neckTile:{value:new THREE.Vector2(cell%3,Math.floor(cell/3))},
      portrait:{value:atlas}, profileMap:{value:sideAtlas},
      anchors:{value:new THREE.Vector4(...profileFit[n])}, gazeFit:{value:new THREE.Vector2(n===19?.16:n===12?.14:n===20?.12:0,n===19?1.55:n===20?1.2:0)}, smiling:{value:n===16?1:0}, parted:{value:n===5||n===6?1:0}, neckColor:{value:new THREE.Color(f[4])},
      tile:{value:new THREE.Vector2(cell%3,Math.floor(cell/3))},
      fit:{value:new THREE.Vector4(...f.slice(0,4))},
      skinBase:{value:new THREE.Color(f[4])},
      uBlink:spec.blink,uJoy:spec.joy,uHair:{value:spec.hair},uTraits:{value:spec.features},bone:{value:spec.profile.bone},features:{value:spec.profile.face},detail:{value:spec.profile.detail}});
    sh.vertexShader=throatVertex+skullGLSL+'uniform float uBlink; attribute vec3 scanCoord; uniform vec4 sections[36]; varying vec4 section; varying vec3 headRight;  uniform float restSmile; uniform vec4 features; varying vec3 vScan; uniform vec4 uTraits; uniform float uJoy;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vScan=scanCoord;
      // The head can rotate independently of the torso during runs and celebrations.
      #ifdef USE_SKINNING
        headRight=normalize(mat3(modelViewMatrix)*mat3(skinMatrix)*vec3(1.,0.,0.));
      #else
        headRight=normalize(modelViewMatrix[0].xyz);
      #endif
      float sampleIndex=clamp((scanCoord.y-1.580)*250.,0.,34.999);
      int row=int(sampleIndex);
      section=mix(sections[row],sections[row+1],fract(sampleIndex));
      float X=abs(scanCoord.x), Y=scanCoord.y;
      float front=smoothstep(-.006,.049,scanCoord.z);
      float jaw=smoothstep(1.565,1.60,Y)*(1.-smoothstep(1.61,1.665,Y));
      float orbit=front*exp(-pow(abs(X-.031)*54.,2.)-pow(abs(Y-1.694)*70.,2.));
      float corner=front*exp(-pow(abs(X-.029)*65.,2.)-pow(abs(Y-1.627)*68.,2.));
      transformed.z-=.002*orbit*uBlink;
      transformed.y+=.005*corner*uJoy*(1.-restSmile);
      vec3 bridge=throat(scanCoord);
      bridge.xz=mix(bridge.xz,vec2(0.,-.03),.26*(1.-smoothstep(1.514,1.568,Y)));
      transformed=mix(bridge,transformed,smoothstep(1.546,1.605+.033*(1.-smoothstep(-.079,-.035,scanCoord.z)),Y));
      neckPoint=transformed;
      transformed.y-=jaw*uJoy*.006;
    `);
    sh.fragmentShader=hairProjection+throatFragment+'varying vec4 section; varying vec3 headRight; uniform sampler2D portrait,profileMap; uniform vec2 gazeFit; uniform float smiling; uniform float parted; uniform vec4 anchors; uniform vec2 tile; uniform vec4 fit; uniform vec3 skinBase; uniform vec4 detail; varying vec3 vScan; uniform float uBlink,uJoy; uniform vec3 uHair; uniform vec4 uTraits;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float X=abs(vScan.x),Y=vScan.y,Z=vScan.z;
      // Fit the eyes and lips separately to preserve individual proportions.
      float dy=1.694-Y;
      float px=vScan.x*fit.z/.0305*(1.+.11*smoothstep(.039,.078,X));
      // Unroll the outer cheek onto the temple instead of stretching the side pixels.
      px+=sign(px)*min(16.,max(0.,.049-Z)*440.)*smoothstep(.032,.060,X);
      px*=1.-.07*smoothstep(.015,.055,dy)*smoothstep(.019,.055,X);
      px*=1.+.065*(1.-smoothstep(.012,.031,X))*smoothstep(.019,.042,dy);
      float py=dy*(fit.w-fit.y)/.068;
      // Reduce vertical stretch over the convex eyelids.
      py+=.075*dy*1180.*(1.-smoothstep(.003,.015,abs(dy)))*smoothstep(.013,.027,X);
      py-=4.*exp(-pow(abs(dy-.038)*87.,2.))*(1.-smoothstep(.012,.028,X));
      py-=2.*smoothstep(.026,.042,X)*(1.-smoothstep(.0,.02,abs(dy)));
      py-=max(0.,dy-.071)*80.;
      py*=1.-.16*smoothstep(.023,.049,-dy);
      float socketMask=exp(-pow(abs(X-.0315)*56.,2.)-pow(abs(dy)*82.,2.));
      py+=dy*1150.*gazeFit.x*socketMask;
      px+=sign(vScan.x)*gazeFit.y*socketMask;
      // Calibrate the iris centres separately from the outer corners of the lids.
      px+=socketMask*(fit.x-185.)*.18;
      if(gazeFit.x>.15) px+=socketMask*(vScan.x<0.?1.0:5.0);
      if(gazeFit.x>.13 && gazeFit.x<.15) px+=sign(vScan.x)*socketMask;
      float eyelid=1.-smoothstep(.002,.012,abs(dy));
      eyelid*=1.-smoothstep(.010,.019,abs(X-.0315));
      // Compensate the oblique portrait projection across the curved cornea.
      float lookAngle=dot(normalize(vViewPosition),normalize(headRight));
      float farEye=smoothstep(.002,.022,-vScan.x*lookAngle);
      float iris=exp(-pow(abs(X-.031)*100.,2.)-pow(abs(dy)*161.,2.));
      px-=lookAngle*iris*(.65+1.35*farEye);
      if(gazeFit.x>.15) px+=smoothstep(.2,.72,-lookAngle)*iris*(vScan.x<0.?2.4:3.5);
      float blink=uBlink*eyelid;
      float upperLid=1.-smoothstep(.002,.012,abs(dy));
      py=mix(py,py*.45-10.,blink*upperLid);
      px*=1.+.065*smiling*smoothstep(.044,.063,dy);
      vec2 uv=(tile+(fit.xy+vec2(px,py))/362.)/vec2(3.,4.);
      vec3 face=texture2D(portrait,uv,-.45).rgb;
      // Preserve local contrast around brows and lips only at portrait distances.
      float closeup=1.-smoothstep(1.2,4.,length(vViewPosition));
      if(closeup>.0) face+=clamp(face-texture2D(portrait,uv,1.7).rgb,-.09,.09)*(.24*closeup);
      // Match the open eye to the neutral socket when one source eye looks away.
      if(gazeFit.x>.13 && gazeFit.x<.15 && vScan.x<0.){
        vec2 opposite=uv-vec2(2.*px/1086.,0.);
        float socket=(1.-smoothstep(.007,.014,abs(dy)))*(1.-smoothstep(.012,.021,abs(X-.031)));
        face=mix(face,texture2D(portrait,opposite).rgb,socket);
      }
      if(parted>.5){
        vec2 mirrorUV=uv-vec2(2.*px/1086.,0.);
        vec3 clearBrow=texture2D(portrait,mirrorUV).rgb;
        face=mix(face,clearBrow,smoothstep(23.,38.,px)*(1.-smoothstep(-.011,-.004,dy)));
      }
      if(smiling>.5){
        // The smiling portrait has broader cheeks and an open mouth.
        face=mix(face,skinBase,.12*smoothstep(.033,.055,X));
      }
      float edge=.072-.007*smoothstep(.044,.107,dy);
      float mask=smoothstep(-.005,.036,Z)*(1.-smoothstep(edge-.024,edge,X));
      // Exclude the source backdrop and ears even on the widest heads.
      float bangs=1.-smoothstep(0.,.035,dy);
      mask*=1.-smoothstep(56.-bangs*5.,76.-bangs*8.,abs(px)+max(0.,dy-.03)*130.);
      mask*=smoothstep(-.045,-.020,dy);
      // Keep the parted fringe out of the eyelids on the two longer cuts.
      float fringeGuard=1.-smoothstep(-.019,-.006,dy);
      if(parted>.5){
        mask*=1.-fringeGuard*smoothstep(41.,57.,abs(px));
      }
      mask*=smoothstep(1.570,1.595,Y)*(1.-smoothstep(1.730,1.753,Y));
      float fleck=fract(sin(dot(floor(vMapUv*1350.),vec2(37.91,19.43)))*39871.);
      float ear=smoothstep(.064,.084,X);
      vec3 base=skinBase*(.88+.14*(fleck-.5));
      base*=mix(vec3(1.),vec3(1.05,.86,.78)*clamp(.38+diffuseColor.r*2.05,.42,1.55),ear);
      base*=1.+ear*.14*(fleck-.5);
      face=mix(face,base,.055+.56*blink);
      face*=1.-.62*blink*(1.-smoothstep(.0002,.0011,abs(dy-.0015)));
      if(smiling>.5 && Z>.048 && X<.026){
        float width=X/.026;
        float line=1.629+.002*width*width;
        float aperture=.00435*(1.-pow(width,2.32));
        float grazing=smoothstep(.80,.97,abs(dot(normalize(vViewPosition),normalize(headRight))));
        if(abs(Y-line)<aperture*(1.-grazing)) discard;
        float lip=smoothstep(aperture,aperture+.002,abs(Y-line));
        face*=.74+.26*lip;
      }
      float teeth=smiling*smoothstep(.042,.054,dy)*(1.-smoothstep(.074,.085,dy));
      face*=1.-.28*teeth*smoothstep(.15,.39,face.g);
      face*=1.+.045*(fleck-.5);
      face*=1.-.06*eyelid*smoothstep(.002,.006,-dy);
      // Map both sides in rest space, so the ear and beard stay attached during turns.
      float towardEar=(.062-Z)/.085;
      vec2 sidePx=mix(anchors.xy,anchors.zw,towardEar);
      sidePx.y+=(dy-.018*towardEar)*1190.;
      // Stay inside the photographed hairline at the rear crown.
      sidePx.x-=smoothstep(.02,.09,-Z)*smoothstep(1.681,1.74,Y)*18.;
      sidePx.y=max(32.,sidePx.y);
      // Relate depth to the local outline. The nose and lips must never sample the backdrop.
      float sideView=abs(dot(normalize(vViewPosition),normalize(headRight)));
      float turn=smoothstep(.71,.988,sideView);
      float central=smoothstep(.032,.063,Z)*smoothstep(1.589,1.613,Y)*(1.-smoothstep(1.699,1.72,Y));
      vec2 contourUV=vec2(section.y+2.+max(0.,section.z-Z*1000.)*1.27,section.x);
      sidePx=mix(sidePx,contourUV,central*(1.-smoothstep(.009,.034,X)));
      sidePx.x=max(sidePx.x,section.y+2.);
      float smileBand=smiling*smoothstep(.046,.064,dy)*(1.-smoothstep(.070,.092,dy));
      sidePx.x+=smileBand*2.;
      sidePx.y+=smileBand*(dy-.065)*265.;
      vec2 sideUV=(tile+clamp(sidePx,vec2(4.),vec2(358.))/362.)/vec2(3.,4.);
      vec3 profile=texture2D(profileMap,sideUV,-.5).rgb;
      if(closeup>.0) profile+=clamp(profile-texture2D(profileMap,sideUV,1.7).rgb,-.09,.09)*(.30*closeup);
      // Preserve enamel highlights while keeping the tooth boundaries visible in profile.
      float enamel=teeth*smoothstep(.16,.45,profile.g);
      float seam=pow(max(0.,cos(840.*(Z+.21*X))),12.);
      profile*=1.-enamel*(.16+.32*seam);
      // Feather the lower beard into the matching skin along the jaw.
      profile=mix(skinBase*.69,profile,smoothstep(1.588,1.616,Y));
      float sideWeight=smoothstep(.026,.057,X)*(1.-smoothstep(.039,.056,Z));
      sideWeight*=1.-(1.-smoothstep(.042,.055,X))*(1.-smoothstep(.006,.022,abs(dy)));
      sideWeight*=smoothstep(1.578,1.608,Y)*(1.-smoothstep(1.750,1.773,Y));
      sideWeight*=1.-smoothstep(.041,.073,-Z);
      // Narrow the projection under the ear before crossing into the background.
      sideWeight*=1.-smoothstep(.022,.052,-Z)*(1.-smoothstep(1.622,1.671,Y));
      float grayEdge=1.-smoothstep(.008,.051,abs(profile.r-profile.b));
      sideWeight*=1.-smoothstep(.02,.05,-Z)*grayEdge;
      // A front projection stretches across the nose wings and the outer eye.
      float wing=smoothstep(.008,.017,X)*(1.-smoothstep(.017,.032,X))
                 *(1.-smoothstep(.003,.015,abs(Y-1.653)));
      float eyeSide=smoothstep(.039,.055,X)*(1.-smoothstep(.054,.066,X))
                 *(1.-smoothstep(.006,.019,abs(Y-1.694)));
      sideWeight=max(sideWeight,max(wing*.85,eyeSide*.68));
      float silhouette=smoothstep(1.587,1.608,Y)*(1.-smoothstep(1.713,1.742,Y));
      sideWeight=mix(sideWeight,1.,turn*silhouette*smoothstep(-.050,.023,Z)*(1.-blink));
      sideWeight*=1.-.94*smiling*(1.-turn)*(1.-smoothstep(.023,.036,X))*(1.-smoothstep(.006,.015,abs(Y-1.629)));
      vec3 complexion=mix(base,face,mask);
      diffuseColor.rgb=mix(complexion,profile,sideWeight);
      float scalp=1.61+.10*smoothstep(-.107,-.017,Z)+.033*smoothstep(.004,.05,Z)+.013*exp(-pow(abs(X-.049)/.014,2.));
      float grain=fract(sin(dot(floor(vMapUv*1100.),vec2(35.71,57.1)))*23814.);
      float rearFade=smoothstep(.032,.060,-Z);
      float fade=smoothstep(-.010,.009,Y-scalp+.007*grain+.012*rearFade);
      fade=max(fade,rearFade*smoothstep(1.651,1.684,Y));
      fade*=1.-smoothstep(.078,.085,X)*(1.-smoothstep(1.69,1.715,Y))*(1.-rearFade);
      float sideburn=smoothstep(.057,.068,X)*(1.-smoothstep(.071,.081,X))
        *smoothstep(1.657,1.708,Y)*smoothstep(-.016,.009,Z)*(1.-smoothstep(.024,.043,Z));
      vec3 hairBase=hairAlbedo(neckPoint,uHair,tile,portrait,profileMap);
      // Blend short stubble into skin below the parietal ridge.
      float cutHeight=Y+.15*Z-.012*sin(Z*39.);
      float undercut=(1.-smoothstep(1.665,1.744,cutHeight))*smoothstep(.03,.06,X-.48*Z);
      hairBase=mix(hairBase,skinBase*(.445+.15*grain),undercut*.28*smoothstep(-.075,.003,Z));
      float shortCut=1.-smoothstep(.004,.025,length(uHair));
      fade*=.94+.06*shortCut;
      diffuseColor.rgb=mix(diffuseColor.rgb,hairBase*(.94+.4*grain),max(fade,sideburn*(.45+.32*grain))*(1.-sideWeight*.92*(1.-smoothstep(1.701,1.737,Y))*(1.-rearFade)));
    `).replace('#include <opaque_fragment>',`
      float reliefWeight=.51-.21*smoothstep(.041,.065,vScan.z);
      // Light reflected in the curved cornea moves relative to the eye socket.
      vec2 eyeUV=vec2((X-.031)*sign(vScan.x),-dy);
      vec2 catchPos=vec2(-.0025,.002)+.0017*vec2(dot(headRight,normalize(vViewPosition)),normal.y);
      float spec=exp(-dot(eyeUV-catchPos,eyeUV-catchPos)*1100000.);
      outgoingLight+=vec3(.54,.59,.64)*spec*eyelid*(1.-uBlink)*(1.-turn)*smoothstep(.045,.059,Z);
      outgoingLight=outgoingLight*reliefWeight+diffuseColor.rgb*(1.-.92*reliefWeight);
      // Match the scalp to the colour of the roots. Suppress the skin specular
      // lobe beneath the groom, particularly at grazing angles.
      float covered=fade*(1.-sideWeight*.92*(1.-smoothstep(1.701,1.737,Y))*(1.-rearFade));
      float sheen=pow(max(0.,dot(normal,normalize(vec3(-.30,.55,.78)))),7.);
      outgoingLight=mix(outgoingLight,hairBase*(.67+.29*grain)+vec3(.013)*sheen*grain,covered*.93);
      if(vScan.y<1.615){
        float jawBlend=smoothstep(1.564,1.613,vScan.y);
        jawBlend=max(jawBlend,smoothstep(.040,.057,vScan.z)*smoothstep(1.577,1.598,vScan.y));
        outgoingLight=mix(neckLight(neckPoint),outgoingLight,jawBlend);
      }
      #include <opaque_fragment>
    `);
  };
  return m;
}
function makeModelHuman(kitMat, shortsMat, sockMat, shirtNum, kitHex, build, isGK) {
  build = build || {};
  var rnd = seededRng(build.seed || ((Math.random() * 4294967296) >>> 0));
  function pk(a) { return a[(rnd() * a.length) | 0]; }
  var g = new THREE.Group();
  var identity=pk(ATHLETES);
  var slot=(build.barber||0)%faceFit.length, fit=faceFit[slot];
  if(!build.junior){
    if([0,13,14].includes(slot)) identity='winger';
    else if(identity==='winger') identity='pivot';
  }
  var root = cloneSkinned(FOOT.bodies[identity]);
  g.add(root);
  var kd = kitMat.userData.kit || { c1: kitMat.color.getHex(), c2: shortsMat.color.getHex(), pattern: 'solid' };
  var pats = { solid: 0, stripes: 1, hoops: 2, sash: 3 };
  var dark = identity==='winger';
  var tint=pk([0xffffff,0xfce9dc,0xefdbca,0xe1c1a8,0xd6b79e]);
  var bootHex = pk([0x111111, 0x111111, 0xf5f5f5, 0xff3d00, 0x00b0ff, 0xc6ff00, 0xd500f9, 0xffd600]);
  var shirtHex = isGK ? kitMat.color.getHex() : kd.c1;
  var spTxt = kitMat.userData.sponsor;
  if (spTxt && !kitMat.userData.sponTex) kitMat.userData.sponTex = sponsorTexture(spTxt, shirtHex);
  var spec = {
    motion:{value:new THREE.Vector2()}, wear:{value:new THREE.Vector2()},
    shirt: shirtHex, shirt2: isGK ? 0x222222 : kd.c2, pat: isGK ? 0 : (pats[kd.pattern] || 0),
    shorts: isGK ? 0x1c1c1c : shortsMat.color.getHex(), socks: isGK ? kitMat.color.getHex() : sockMat.color.getHex(),
    boot: bootHex, gloves: !!isGK, longSleeve: !!isGK,
    numTex: (shirtNum !== undefined && kitHex !== undefined) ? numberTexture(shirtNum, shirtHex, build.name) : EMPTY_NUM,
    junior:build.junior, crest: kitMat.userData.crest, sponTex: kitMat.userData.sponTex || null, skin: tint
  };
  var hairTint = dark ? pk([0x0e0b09, 0x1a1410, 0x141414, 0x141414]) : pk(HAIR_TINTS);
  if (rnd() < 0.05) hairTint = pk([0xb8a070, 0xc4b080]);                 // bleached
  var cut=dark || slot===11 || slot===10 ? 0 : ((build.seed||1)>>>0)%3+1;
  var shade=new THREE.Color(dark ? 0x211a18 : [0x43291e,0x573d2b,0x291d16,0x38281e][((build.seed||0)>>>0)%4]);
  if(hairTint===0xb8a070 || hairTint===0xc4b080)shade.setHex(hairTint);
  spec.profile=playerPortrait(build);
  if(!build.junior)shade.setHex(spec.profile.pigment);
  spec.tile=slot;
  spec.neckShape=new THREE.Vector2(1.+.105*spec.profile.bone.x,1.+.08*spec.profile.bone.z);
  if(!build.junior){
    shade.setHex(fit[5]);
    if([4,10,11,15,18,21].includes(slot)){
      spec.profile.hair.z=[15,18].includes(slot)?-.72:.58;
      if(slot===11 || slot===21){
        spec.profile.hair.y=.46;
        spec.profile.hair.z=.26;
        spec.profile.curls=.21;
      }
      shade.multiplyScalar(.60);
    }
    spec.profile.hair.x=[.002,.024,.019,.029,.025,.032,.036,.013,.014,.043,.027,.008,.021,.021,.038,.035,.025,.013,.035,.04,.004,.026][slot];
    spec.profile.bone.multiplyScalar(.72);
    spec.profile.face.multiplyScalar(.55);
  }
  spec.hair=shade;
  spec.features=new THREE.Vector4(rnd(),rnd(),rnd(),rnd());
  spec.blink={value:0}; spec.joy={value:0};
  var scanGeo,groom;
  var bones = {};
  root.traverse(function (o) {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false;
      if (o.material && o.material.name==='Meridian_Athlete') {
        o.material = kitMaterial(FOOT.skins[identity], spec);
        if(build.junior) o.material.userData.escortOwned=true;
      } else if(o.material && o.material.name==='Scan'){
        scanGeo=o.geometry;
        o.geometry=sculptHead(scanGeo,spec);
        o.material=scanFinish(spec,dark);
        if(build.junior)o.material.userData.escortOwned=true;
      } else if (o.material && /brow/i.test(o.name + o.material.name)) {
        o.material = o.material.clone();
        if(build.junior) o.material.userData.escortOwned=true;
        o.material.color = new THREE.Color(hairTint).multiplyScalar(2.2);
      }
    }
  });
  // hair: buzzed / parted / long / crop / curls / afro / bun / bald, sometimes a beard — tinted per player
  root.updateMatrixWorld(true);
  fittedBoot(bones.foot_l,1,bootHex);
  fittedBoot(bones.foot_r,-1,bootHex);
  var head = bones.Head;
  if(build.junior)buildCurlGeos();
  var styles = [];
  var r = rnd();
  if (dark) {
    if (r < 0.3) styles.push('hair_buzzed'); else if (r < 0.55) styles.push('curls'); else if (r < 0.72) styles.push('afro');
    else if (r < 0.84) styles.push('hair_buzzedfemale'); else if (r < 0.9) styles.push('hair_simpleparted');
  } else {
    if (r < 0.28) styles.push('hair_buzzed'); else if (r < 0.58) styles.push('hair_simpleparted'); else if (r < 0.7) styles.push('hair_long');
    else if (r < 0.8) styles.push('hair_buzzedfemale'); else if (r < 0.86) styles.push('curls'); else if (r < 0.9) styles.push('hair_buns');
  }
  if (build.junior) {
    styles = [build.style];
  }
  if(!build.junior && scanGeo && head){
    groom=attachGroom(scanGeo,head,shade,cut,spec.profile,slot);
    if(slot===16) attachDentition(head);
    styles=[];
  }
  styles.forEach(function (name) {
    var hair;
    if (name === 'curls' || name === 'afro') {
      var geo = name === 'curls' ? CURL_GEO : AFRO_GEO;
      if (!geo) return;
      hair = proceduralHair(geo, hairTint);
    } else {
      var src = FOOT.hair[name];
      if (!src) return;
      hair = src.clone();
      hair.traverse(function (o) {
        if (o.isMesh) {
          o.material = o.material.clone();
          if(build.junior) o.material.userData.escortOwned=true;
          o.material.color.setHex(hairTint).multiplyScalar(3.2);
          var hm = Math.max(o.material.color.r, o.material.color.g, o.material.color.b);
          if (hm > 0.92) o.material.color.multiplyScalar(0.92 / hm);   // keep blond/brown hues instead of burning to white
          o.castShadow = true;
        }
      });
    }
    if (!head) return;
    // The shorter rig's styles need a higher crown on this skeleton.
    if(name==='hair_buns'||name==='hair_buzzedfemale') hair.position.y+=.056;
    if(name==='hair_long') hair.position.y+=.024;
    if(build.junior && name==='curls') hair.children[0].material.userData.escortOwned=true;
    hair.applyMatrix4(new THREE.Matrix4().copy(head.matrixWorld).invert());
    head.add(hair);
  });
  // captain's armband on the left arm
  if (build.captain && bones.upperarm_l && bones.lowerarm_l) {
    var armLen = bones.lowerarm_l.position.length();
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.065, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffd400, roughness: 0.6, side: THREE.DoubleSide }));
    band.position.set(0, armLen * 0.42, 0);
    band.name = 'armband';
    bones.upperarm_l.add(band);
  }
  // body shape: height & build from the ratings, plus a little personal variety
  var wide = .956+((build.w || 1)-1)*.62;
  g.scale.set(wide, build.h || 1, wide);   // footballers are leaner than superheroes
  if (bones.Head) bones.Head.scale.setScalar(1.008 + rnd() * 0.034);
  if (build.junior) {
    root.traverse(function(o){
      if(o.isSkinnedMesh) o.geometry=juniorShape(o.geometry,/brow/i.test(o.name+o.material.name));
    });
  }
  var mixer = new THREE.AnimationMixer(root);
  function act(name) {
    var c = FOOT.clips[name]; if (!c) return null;
    var a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); a.time = rnd() * c.duration; return a;
  }
  var h = {
    groom:groom, joy:spec.joy, blink:spec.blink, traits:spec.features,
    group: g, motion:spec.motion.value, wear:spec.wear.value, isModel: true, mixer: mixer, bones: bones, saved: [],
    act: { idle: act('Idle_Loop'), walk:act('Walk_Loop'), jog: act('Jog_Fwd_Loop'), sprint: act('Sprint_Loop') },
    soleRest:[bones.foot_l,bones.foot_r].map(function(b){return b.getWorldQuaternion(new THREE.Quaternion());}),
    phase:rnd(), cadence:0, speed:0, loco: [1, 0, 0, 0], clip: null, foot: rnd() < 0.24 ? 'L' : 'R'
  };
  PROXY_KEYS.forEach(function (k) { h[k] = { rotation: { x: 0, y: 0, z: 0 } }; });
  if (h.act.idle) h.act.idle.setEffectiveWeight(1);
  MODEL_HUMANS.push(h);
  return h;
}
// ---- v2.2 pose layer: every proxy joint takes an x/y/z offset in the PLAYER's own frame ----
// x = pitch (legs/arms: negative swings forward, torso: positive leans forward, knee: positive bends)
// y = twist (positive turns to the player's left), z = roll (left limbs: positive lifts out sideways)
var PROXY_KEYS = ['hips', 'torsoGrp', 'chest', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'legL', 'legR', 'kneeL', 'kneeR', 'footL', 'footR'];
var PROXY_BONES = [['hips', 'pelvis'], ['torsoGrp', 'spine_01'], ['chest', 'spine_03'], ['head', 'neck_01'],
  ['legL', 'thigh_l'], ['kneeL', 'calf_l'], ['footL', 'foot_l'], ['legR', 'thigh_r'], ['kneeR', 'calf_r'], ['footR', 'foot_r'],
  ['armL', 'upperarm_l'], ['elbowL', 'lowerarm_l'], ['armR', 'upperarm_r'], ['elbowR', 'lowerarm_r']];
function animateModel(h, speed, throwPose) {
  var wIdle=1-smooth01(speed/.92);
  var wSprint=smooth01((speed-4.55)/1.95);
  var walk=h.act.walk ? (1-wIdle)*(1-smooth01((speed-1.3)/1.45)) : 0;
  h.loco[0]=wIdle; h.loco[1]=Math.max(0,1-wIdle-walk-wSprint);
  h.loco[2]=wSprint; h.loco[3]=walk;
  h.speed=speed;
  h.cadence=clamp(.7+speed*.185,.68,2.17);
  h.freeRun=!throwPose;
  for (var i = 0; i < PROXY_KEYS.length; i++) { var r = h[PROXY_KEYS[i]].rotation; r.x = 0; r.y = 0; r.z = 0; }
  // Let the head lead the stride and turn slightly during a standing scan.
  h.head.rotation.y=.23*wIdle*Math.sin(h.mixer.time*1.35+h.act.idle.time);
  h.chest.rotation.x=.06*wSprint;
  h.head.rotation.x=-.08*wSprint;
  if (throwPose) { h.armL.rotation.x = -2.7; h.armR.rotation.x = -2.7; h.elbowL.rotation.x = -1.1; h.elbowR.rotation.x = -1.1; h.torsoGrp.rotation.x = -0.25; }
}
// play one of the free animation clips over the run cycle (slides, falls, celebrations...)
function playClip(h, name, o) {
  if (!h || !h.isModel || !FOOT) return false;
  var c = FOOT.clips[name]; if (!c) return false;
  o = o || {};
  h.clipActs = h.clipActs || {};
  var a = h.clipActs[name] || (h.clipActs[name] = h.mixer.clipAction(c));
  if (h.clip && h.clip.a !== a) h.clip.a.setEffectiveWeight(0).stop();
  a.reset();
  a.setLoop(o.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
  a.clampWhenFinished = true;
  a.timeScale = o.speed || 1;
  a.setEffectiveWeight(0);
  a.play();
  var len = o.hold || (o.loop ? 999 : c.duration / (o.speed || 1));
  h.clip = { a: a, name: name, t: 0, len: len, fin: o.fadeIn || 0.12, fout: o.fadeOut || 0.18, w: 0 };
  return true;
}
function stopClip(h) { if (h && h.clip) h.clip.len = Math.min(h.clip.len, h.clip.t + h.clip.fout); }
function clipName(h) { return h && h.clip ? h.clip.name : null; }
// keyframed poses: [[u, {proxy: [x, y, z]}], ...]; mirror = left-footed version
var _MIRROR = { armL: 'armR', armR: 'armL', elbowL: 'elbowR', elbowR: 'elbowL', legL: 'legR', legR: 'legL', kneeL: 'kneeR', kneeR: 'kneeL', footL: 'footR', footR: 'footL' };
function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function poseKF(h, kfs, u, mirror, amt) {
  if (!h || !h.torsoGrp) return;
  amt = amt === undefined ? 1 : amt;
  var i = 0;
  while (i < kfs.length - 2 && u > kfs[i + 1][0]) i++;
  var A = kfs[i], B = kfs[i + 1] || A;
  var f = B[0] > A[0] ? smooth01((u - A[0]) / (B[0] - A[0])) : 1;
  var keys = {}, k;
  for (k in A[1]) keys[k] = 1;
  for (k in B[1]) keys[k] = 1;
  for (k in keys) {
    var a = A[1][k] || [0, 0, 0], b = B[1][k] || [0, 0, 0];
    var tgt = mirror ? (_MIRROR[k] || k) : k;
    var p = h[tgt]; if (!p) continue;
    var sg = mirror ? -1 : 1;
    p.rotation.x += amt * ((a[0] || 0) + ((b[0] || 0) - (a[0] || 0)) * f);
    p.rotation.y += amt * sg * ((a[1] || 0) + ((b[1] || 0) - (a[1] || 0)) * f);
    p.rotation.z += amt * sg * ((a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * f);
  }
}
function holdPose(h, pose, mirror, amt) { poseKF(h, [[0, pose], [1, pose]], 0, mirror, amt); }
// --- the pose library (right-footed; mirrored for lefties) ---
var POSE = {
  shot: [
    [0.00, { legR: [0.75, 0, 0], kneeR: [1.5, 0, 0], footR: [0.5, 0, 0], legL: [-0.25, 0, 0], kneeL: [0.4, 0, 0], torsoGrp: [0.25, -0.15, 0.06], hips: [0, -0.3, 0], armL: [-0.3, 0, 1.1], armR: [0.4, 0, -0.5], elbowL: [-0.3, 0, 0], elbowR: [-0.4, 0, 0] }],
    [0.16, { legR: [-0.8, 0, 0], kneeR: [0.12, 0, 0], footR: [0.65, 0, 0], legL: [-0.2, 0, 0], kneeL: [0.5, 0, 0], torsoGrp: [0.32, 0.05, 0.06], hips: [0, 0.1, 0], armL: [-0.5, 0, 1.25], armR: [0.25, 0, -0.75], elbowL: [-0.3, 0, 0], elbowR: [-0.5, 0, 0] }],
    [0.42, { legR: [-1.5, 0, 0], kneeR: [0.12, 0, 0], footR: [0.5, 0, 0], legL: [0.05, 0, 0], kneeL: [0.25, 0, 0], torsoGrp: [-0.12, 0.28, 0], hips: [0, 0.38, 0], armL: [-0.2, 0, 1.3], armR: [0.5, 0, -0.95], elbowL: [-0.2, 0, 0], elbowR: [-0.3, 0, 0], head: [0.15, 0, 0] }],
    [0.75, { legR: [-0.65, 0, 0], kneeR: [0.7, 0, 0], torsoGrp: [0.1, 0.1, 0], hips: [0, 0.15, 0], armL: [0, 0, 0.6], armR: [0, 0, -0.45] }],
    [1.00, {}]
  ],
  pass: [
    [0.00, { legR: [0.45, -0.75, 0], kneeR: [0.9, 0, 0], legL: [-0.1, 0, 0], kneeL: [0.35, 0, 0], torsoGrp: [0.2, 0, 0], armL: [0, 0, 0.6], armR: [0, 0, -0.45] }],
    [0.25, { legR: [-0.35, -0.85, -0.12], kneeR: [0.2, 0, 0], footR: [-0.1, 0, 0], legL: [-0.1, 0, 0], kneeL: [0.4, 0, 0], torsoGrp: [0.22, 0.12, 0], armL: [0, 0, 0.7], armR: [0, 0, -0.5] }],
    [0.55, { legR: [-0.75, -0.6, -0.1], kneeR: [0.25, 0, 0], torsoGrp: [0.12, 0.15, 0], armL: [0, 0, 0.5], armR: [0, 0, -0.3] }],
    [1.00, {}]
  ],
  loft: [
    [0.00, { legR: [0.8, 0, 0], kneeR: [1.3, 0, 0], legL: [-0.2, 0, 0], kneeL: [0.45, 0, 0], torsoGrp: [0.05, -0.1, 0.1], hips: [0, -0.25, 0], armL: [-0.2, 0, 1.2], armR: [0.3, 0, -0.6] }],
    [0.18, { legR: [-0.7, 0, 0], kneeR: [0.25, 0, 0], footR: [-0.3, 0, 0], legL: [-0.15, 0, 0], kneeL: [0.45, 0, 0], torsoGrp: [-0.25, 0.1, 0.1], hips: [0, 0.15, 0], armL: [-0.3, 0, 1.35], armR: [0.3, 0, -0.9] }],
    [0.45, { legR: [-1.25, 0, 0], kneeR: [0.3, 0, 0], torsoGrp: [-0.3, 0.2, 0.05], armL: [-0.2, 0, 1.2], armR: [0.3, 0, -0.8], head: [-0.15, 0, 0] }],
    [1.00, {}]
  ],
  rainbow: [
    [0.00, { legR: [-0.3, 0, 0], kneeR: [0.4, 0, 0], legL: [0.1, 0, 0], kneeL: [0.4, 0, 0], torsoGrp: [0.1, 0, 0], armL: [0, 0, 0.7], armR: [0, 0, -0.7] }],
    [0.3, { legR: [0.15, 0, 0], kneeR: [1.4, 0, 0], footR: [0.4, 0, 0], legL: [-0.1, 0, 0], kneeL: [0.3, 0, 0], torsoGrp: [0.3, 0, 0], armL: [-0.3, 0, 0.9], armR: [-0.3, 0, -0.9] }],
    [0.5, { legR: [0.9, 0, 0], kneeR: [2.2, 0, 0], footR: [-0.4, 0, 0], legL: [-0.15, 0, 0], kneeL: [0.4, 0, 0], torsoGrp: [0.35, 0, 0], head: [-0.2, 0, 0], armL: [-0.4, 0, 1.0], armR: [-0.4, 0, -1.0] }],
    [1.00, {}]
  ],
  volley: [
    [0.00, { legR: [0.5, 0, -0.3], kneeR: [1.4, 0, 0], legL: [-0.1, 0, 0], kneeL: [0.4, 0, 0], torsoGrp: [0, 0, 0.25], armL: [-0.3, 0, 1.3], armR: [0, 0, -0.8] }],
    [0.3, { legR: [-1.2, 0.4, -1.1], kneeR: [0.2, 0, 0], footR: [0.5, 0, 0], legL: [-0.1, 0, 0], kneeL: [0.3, 0, 0], torsoGrp: [-0.15, 0.3, 0.35], armL: [-0.5, 0, 1.5], armR: [0.2, 0, -1.0], head: [0.2, 0, 0] }],
    [0.6, { legR: [-0.9, 0.6, -0.9], kneeR: [0.6, 0, 0], torsoGrp: [-0.05, 0.4, 0.2], armL: [-0.3, 0, 1.2], armR: [0.2, 0, -0.9] }],
    [1.00, {}]
  ],
  bike: [
    [0.00, { legL: [-0.4, 0, 0], kneeL: [1.2, 0, 0], legR: [0.2, 0, 0], kneeR: [0.9, 0, 0], torsoGrp: [0.15, 0, 0], armL: [-0.4, 0, 1.0], armR: [-0.4, 0, -1.0] }],
    [0.2, { legL: [-1.9, 0, 0.1], kneeL: [0.6, 0, 0], legR: [-0.3, 0, 0], kneeR: [1.2, 0, 0], torsoGrp: [-0.2, 0, 0], head: [0.4, 0, 0], armL: [-0.6, 0, 1.4], armR: [-0.6, 0, -1.4] }],
    [0.38, { legL: [-0.5, 0, 0.1], kneeL: [1.3, 0, 0], legR: [-2.6, 0, -0.1], kneeR: [0.05, 0, 0], footR: [0.6, 0, 0], torsoGrp: [-0.3, 0, 0], head: [0.55, 0, 0], armL: [-0.3, 0, 1.6], armR: [-0.3, 0, -1.6] }],
    [0.6, { legL: [-1.0, 0, 0.2], kneeL: [0.6, 0, 0], legR: [-1.2, 0, -0.2], kneeR: [0.4, 0, 0], torsoGrp: [-0.1, 0, 0], head: [0.3, 0, 0], armL: [0, 0, 1.3], armR: [0, 0, -1.3] }],
    [0.8, { legL: [-0.6, 0, 0], kneeL: [1.2, 0, 0], legR: [-0.6, 0, 0], kneeR: [1.2, 0, 0], torsoGrp: [0.4, 0, 0], armL: [0.3, 0, 0.4], armR: [0.3, 0, -0.4] }],
    [1.00, {}]
  ],
  header: [
    [0.00, { torsoGrp: [-0.45, 0, 0], head: [-0.35, 0, 0], armL: [-0.6, 0, 0.9], armR: [-0.6, 0, -0.9], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0], legL: [-0.3, 0, 0], legR: [-0.3, 0, 0], kneeL: [0.9, 0, 0], kneeR: [0.9, 0, 0] }],
    [0.45, { torsoGrp: [0.55, 0, 0], head: [0.45, 0, 0], armL: [-0.3, 0, 1.0], armR: [-0.3, 0, -1.0], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], legL: [0.15, 0, 0], legR: [0.15, 0, 0], kneeL: [1.1, 0, 0], kneeR: [1.1, 0, 0] }],
    [1.00, {}]
  ],
  throwin: [
    [0.00, { armL: [-2.95, 0, 0.15], armR: [-2.95, 0, -0.15], elbowL: [-1.4, 0, 0], elbowR: [-1.4, 0, 0], torsoGrp: [-0.4, 0, 0], head: [-0.2, 0, 0] }],
    [0.35, { armL: [-2.3, 0, 0.1], armR: [-2.3, 0, -0.1], elbowL: [-0.2, 0, 0], elbowR: [-0.2, 0, 0], torsoGrp: [0.3, 0, 0] }],
    [1.00, { armL: [-0.9, 0, 0], armR: [-0.9, 0, 0], torsoGrp: [0.15, 0, 0] }]
  ],
  stumble: [
    [0.00, {}],
    [0.35, { torsoGrp: [0.55, 0, 0.15], head: [-0.2, 0, 0], armL: [-0.9, 0, 1.0], armR: [-0.2, 0, -1.3], elbowL: [-0.6, 0, 0], kneeL: [0.5, 0, 0], legR: [0.4, 0, 0] }],
    [1.00, {}]
  ],
  dive: [
    [0.00, { armL: [-1.2, 0, 1.0], armR: [-1.2, 0, -1.0], kneeL: [0.6, 0, 0], kneeR: [0.6, 0, 0], legL: [-0.3, 0, 0] }],
    [0.30, { armL: [-0.4, 0, 2.6], armR: [-0.4, 0, 2.2], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], torsoGrp: [0, 0, 0.35], head: [0, 0, 0.3], legL: [0, 0, 0.45], legR: [0, 0, 0.1], kneeR: [0.4, 0, 0] }],
    [0.75, { armL: [-0.6, 0, 2.3], armR: [-0.6, 0, 1.9], torsoGrp: [0, 0, 0.3], legL: [0, 0, 0.3], kneeR: [0.6, 0, 0] }],
    [1.00, { armL: [-0.6, 0, 0.6], armR: [-0.6, 0, -0.3] }]
  ],
  // celebrations & reactions (held poses)
  kneeSlide: { legL: [0.1, 0, 0.15], legR: [0.1, 0, -0.15], kneeL: [1.55, 0, 0], kneeR: [1.55, 0, 0], footL: [0.9, 0, 0], footR: [0.9, 0, 0], torsoGrp: [-0.4, 0, 0], chest: [-0.15, 0, 0], head: [-0.35, 0, 0], armL: [-0.4, 0, 2.2], armR: [-0.4, 0, -2.2], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] },
  aeroplane: { armL: [0.1, 0, 1.45], armR: [0.1, 0, -1.45], elbowL: [-0.05, 0, 0], elbowR: [-0.05, 0, 0], head: [-0.1, 0, 0] },
  pointSky: { armL: [-2.95, 0, 0.25], armR: [-2.95, 0, -0.25], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], head: [-0.5, 0, 0], torsoGrp: [-0.15, 0, 0] },
  roar: { armL: [-0.4, 0, 1.0], armR: [-0.4, 0, -1.0], elbowL: [-1.9, 0, 0], elbowR: [-1.9, 0, 0], torsoGrp: [0.15, 0, 0], chest: [-0.25, 0, 0], head: [-0.25, 0, 0], kneeL: [0.45, 0, 0], kneeR: [0.45, 0, 0], legL: [-0.2, 0, 0.2], legR: [-0.2, 0, -0.2] },
  armsUp: { armL: [-2.7, 0, 0.6], armR: [-2.7, 0, -0.6], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], head: [-0.2, 0, 0] },
  hug: { armL: [-1.35, 0, -0.35], armR: [-1.35, 0, 0.35], elbowL: [-1.1, 0, 0], elbowR: [-1.1, 0, 0], torsoGrp: [0.2, 0, 0] },
  handsOnHead: { armL: [-0.6, 0, 2.4], armR: [-0.6, 0, -2.4], elbowL: [0, 0, 2.0], elbowR: [0, 0, -2.0], head: [0.25, 0, 0], torsoGrp: [0.08, 0, 0] },
  handsOnHips: { armL: [0.25, 0, 0.75], armR: [0.25, 0, -0.75], elbowL: [-0.3, 0, -1.7], elbowR: [-0.3, 0, 1.7], head: [0.35, 0, 0], torsoGrp: [0.1, 0, 0] },
  gkHold: { armL: [-1.05, 0, 0.3], armR: [-1.05, 0, -0.3], elbowL: [-1.25, 0, 0], elbowR: [-1.25, 0, 0], torsoGrp: [0.08, 0, 0] },
  crouchDown: { torsoGrp: [0.7, 0, 0], head: [0.4, 0, 0], legL: [-1.3, 0, 0.1], legR: [-1.3, 0, -0.1], kneeL: [2.2, 0, 0], kneeR: [2.2, 0, 0], footL: [-0.6, 0, 0], footR: [-0.6, 0, 0], armL: [-0.9, 0, 0], armR: [-0.9, 0, 0], elbowL: [-0.8, 0, 0], elbowR: [-0.8, 0, 0] },
  handsFace: { armL: [-1.2, 0, 2.0], armR: [-1.2, 0, -2.0], elbowL: [-0.6, 0, 1.9], elbowR: [-0.6, 0, -1.9], head: [0.3, 0, 0], torsoGrp: [0.15, 0, 0] },
  appeal: { armL: [-1.6, 0, 0.5], armR: [-0.4, 0, -0.5], elbowL: [-0.1, 0, 0], elbowR: [-1.2, 0, 0], torsoGrp: [-0.05, 0.3, 0] },
  // v2.15 famous celebrations
  crouchPrep: { legL: [-0.6, 0, 0.1], legR: [-0.6, 0, -0.1], kneeL: [1.1, 0, 0], kneeR: [1.1, 0, 0], footL: [-0.4, 0, 0], footR: [-0.4, 0, 0], torsoGrp: [0.35, 0, 0], armL: [0.5, 0, 0.2], armR: [0.5, 0, -0.2] },
  siuLand: { legL: [-0.1, 0, 0.6], legR: [-0.1, 0, -0.6], kneeL: [0.5, 0, 0], kneeR: [0.5, 0, 0], footL: [-0.3, 0, -0.4], footR: [-0.3, 0, 0.4], armL: [0.35, 0, 1.15], armR: [0.35, 0, -1.15], elbowL: [0, 0, 0], elbowR: [0, 0, 0], chest: [-0.4, 0, 0], head: [-0.55, 0, 0], torsoGrp: [-0.15, 0, 0] },
  tuck: { legL: [-1.6, 0, 0.1], legR: [-1.6, 0, -0.1], kneeL: [2.1, 0, 0], kneeR: [2.1, 0, 0], torsoGrp: [0.5, 0, 0], head: [0.4, 0, 0], armL: [-1.3, 0, 0.2], armR: [-1.3, 0, -0.2], elbowL: [-1.2, 0, 0], elbowR: [-1.2, 0, 0] },
  shirt: { armL: [-0.75, 0, 0.12], armR: [-0.75, 0, -0.12], elbowL: [-0.55, 0, 0], elbowR: [-0.55, 0, 0], torsoGrp: [-0.15, 0, 0], chest: [-0.2, 0, 0], head: [-0.25, 0, 0] },
  zen: { legL: [-1.4, -1.5, 1.05], legR: [-1.4, 1.5, -1.05], kneeL: [2.1, 0, 0], kneeR: [2.1, 0, 0], footL: [-0.3, 0, 0], footR: [-0.3, 0, 0], torsoGrp: [0.05, 0, 0], armL: [-0.4, 0, -0.6], armR: [-0.9, 0, 0.9], elbowL: [-0.8, 0, 0], elbowR: [-0.3, 0, 0], head: [0.25, 0, 0] },
  zenDeep: { legL: [-1.4, -1.5, 1.05], legR: [-1.4, 1.5, -1.05], kneeL: [2.1, 0, 0], kneeR: [2.1, 0, 0], footL: [-0.3, 0, 0], footR: [-0.3, 0, 0], torsoGrp: [-0.03, 0, 0], armL: [-0.45, 0, -0.55], armR: [-0.95, 0, 0.85], elbowL: [-0.75, 0, 0], elbowR: [-0.25, 0, 0], head: [0.4, 0, 0] },
  shirtUp: { armL: [-1.55, 0, 0.18], armR: [-1.55, 0, -0.18], elbowL: [-0.15, 0, 0], elbowR: [-0.15, 0, 0], torsoGrp: [-0.1, 0, 0], chest: [-0.15, 0, 0], head: [-0.2, 0, 0] },
  heartOut: { armL: [-1.5, 0, -0.15], armR: [-1.5, 0, 0.15], elbowL: [-0.35, 0, 0.2], elbowR: [-0.35, 0, -0.2], head: [-0.05, 0, 0], chest: [-0.15, 0, 0] },
  pointSkyPump: { armL: [-2.6, 0, 0.35], armR: [-2.6, 0, -0.35], elbowL: [-0.6, 0, 0], elbowR: [-0.6, 0, 0], head: [-0.6, 0, 0], torsoGrp: [-0.2, 0, 0] },
  heart: { armL: [-1.15, 0, -0.2], armR: [-1.15, 0, 0.2], elbowL: [-1.45, 0, 0.3], elbowR: [-1.45, 0, -0.3], head: [0.05, 0, 0], chest: [-0.1, 0, 0] },
  think: { armR: [-0.9, 0, -1.9], elbowR: [0, 0, -2.25], armL: [0.1, 0, 0.15], head: [-0.05, 0, -0.18], torsoGrp: [-0.05, 0, 0] },
  armsWide: { armL: [0.0, 0, 1.55], armR: [0.0, 0, -1.55], elbowL: [0, 0, 0], elbowR: [0, 0, 0], chest: [-0.3, 0, 0], head: [-0.4, 0, 0], torsoGrp: [-0.12, 0, 0] }
};
var _pq = new THREE.Quaternion(), _pq2 = new THREE.Quaternion(), _pgq = new THREE.Quaternion(), _pgqi = new THREE.Quaternion(), _pe = new THREE.Euler();
// Marker coordinates from CMU subject 09. Sample at the stride clock rather
// than tying playback to rendering rate. The ankle targets feed two-bone IK.
function captureAt(data,frame,col) {
  var i=Math.floor(frame),u=frame-i;
  return data[i][col]*(1-u)+data[(i+1)%data.length][col]*u;
}
// Rotate in player space, retaining the captured twist around the long axis.
// Use matrixWorld only on the active chain; recursing over fingers costs a lot.
function stridePose(h,amount) {
  var B=h.bones,root=h.group,hip=B.pelvis;
  if(!hip || amount<.001)return;
  root.updateWorldMatrix(true,false);
  var inv=root.matrixWorld.clone().invert(), frame=root.getWorldQuaternion(new THREE.Quaternion());
  var axis=new THREE.Vector3(1,0,0);
  function pos(b){b.updateWorldMatrix(true,false);return new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);}
  function rotate(b,q){
    var orig=b.quaternion.clone();
    h.saved.push([b,orig]);
    var parent=b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(frame);
    var local=parent.clone().multiply(q).multiply(parent.invert()).multiply(orig);
    b.quaternion.slerp(local,amount);
  }
  function aim(b,end,direction){
    var old=pos(end).sub(pos(b)).normalize();
    rotate(b,new THREE.Quaternion().setFromUnitVectors(old,direction.normalize()));
  }
  var phase=(h.phase+.889)%1, wave=phase*Math.PI*2;
  var pace=smooth01((h.speed-2.3)/5.5), sprint=h.blend[2];
  var stride=clamp(h.speed/Math.max(.75,h.cadence)/root.scale.z,1.7,4.32);
  var hipPos=pos(hip),offset=new THREE.Vector3(.019*Math.cos(wave),.894-.019*pace+.67*captureAt(RUN_CAPTURE,phase*RUN_CAPTURE.length,3),-.046).sub(hipPos);
  h.savedPelvis=hip.position.clone();
  var toParent=hip.parent.matrixWorld.clone().invert().multiply(root.matrixWorld);
  hip.position.addScaledVector(offset.applyMatrix3(new THREE.Matrix3().setFromMatrix4(toParent)),amount);
  // The capture leans like a sprinter leaving the blocks. Stand back up
  // at cruise speed, then transfer the acceleration into the upper trunk.
  // Pelvis leads the shoulder turn. Counter-rotation keeps the gaze steady.
  var twist=(.043+.044*pace)*Math.sin(wave-.18);
  rotate(hip,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-twist,.031*Math.cos(wave))));
  var lean=.16+.18*sprint-.11*(h.drive||0)+.016*Math.sin(2*wave+.3);
  rotate(B.spine_01,new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean,twist+.11*Math.sin(wave+.25),.005*Math.cos(wave))));
  rotate(B.neck_01,new THREE.Quaternion().setFromEuler(new THREE.Euler(lean*.57,-.085*Math.sin(wave+.25),-.03*Math.cos(wave))));
  for(var s=0;s<2;s++){
    var side=s?-1:1,suffix=s?'_r':'_l',t=(phase+s*.5)%1;
    var thigh=B['thigh'+suffix],calf=B['calf'+suffix],foot=B['foot'+suffix];
    var sample=t*RUN_CAPTURE.length;
    var pitch=clamp(captureAt(RUN_CAPTURE,sample,2)-.128,-.24,1.9)*(.59+.29*pace);
    var lift=captureAt(RUN_CAPTURE,sample,1)*(.69+.29*pace);
    var travel=captureAt(RUN_CAPTURE,sample,0)*Math.min(stride,3.24);
    // Sample the actual ankle paths from the dribble. Warp the timing
    // around the plant, with smaller changes to the sprint recovery.
    var u=clamp((t-.47)/.53,0,1);
    var touch=side>0 ? 43+32*u : 27+32*u;
    var strength=h.onBall*smooth01(u/.32)*smooth01((1-u)/.25);
    var col=side>0?0:2;
    var swing=captureAt(DRIBBLE_CAPTURE,touch,col);
    var ballLead=captureAt(DRIBBLE_CAPTURE,touch,4);
    var tap=swing+.45*ballLead+.064*pace;
    travel+=(tap-travel)*strength;
    lift+=(captureAt(DRIBBLE_CAPTURE,touch,col+1)-lift)*strength*.89;
    pitch*=1-.66*strength;
    var width=.083+.025*Math.sin(Math.PI*t)+strength*(.05-.10*Math.sin(u*6.28));
    if(h.scissors>0){
      // A Q stepover plays the full two-foot crossing instead of looping
      // the touch. Blend both ends back to locomotion, including on loss.
      var stepTime=1-h.scissors/.79,at=stepTime*(DRIBBLE_CAPTURE.length-1);
      var weight=smooth01(stepTime/.15)*smooth01((1-stepTime)/.16)*h.onBall;
      var crossing=captureAt(DRIBBLE_CAPTURE,at,col);
      travel+=(crossing-travel)*weight;
      lift+=(captureAt(DRIBBLE_CAPTURE,at,col+1)-lift)*weight;
      width+=weight*(.07-.155*Math.sin(6.283*(stepTime+(side>0?0:.5))));
      pitch*=1-.76*weight;
    }
    var ankleY=Math.max(.096+lift,.096*Math.cos(pitch)+Math.max(.211*Math.sin(pitch),-.067*Math.sin(pitch)));
    var ankle=new THREE.Vector3(side*width,ankleY,-.041+travel);
    var start=pos(thigh),d=ankle.sub(start),length=d.length();
    var a=calf.position.length(),b=foot.position.length();
    length=clamp(length,Math.abs(a-b)+.001,a+b-.001);
    var along=(a*a-b*b+length*length)/(2*length),perp=Math.sqrt(Math.max(0,a*a-along*along));
    var pole=new THREE.Vector3(.045*side,0,1);
    d.normalize();pole.addScaledVector(d,-pole.dot(d)).normalize();
    var knee=d.clone().multiplyScalar(along).addScaledVector(pole,perp);
    aim(thigh,calf,knee.clone());
    aim(calf,foot,d.multiplyScalar(length).sub(knee));
    var rest=h.soleRest[s],local=frame.clone().invert().multiply(foot.getWorldQuaternion(new THREE.Quaternion()));
    rotate(foot,new THREE.Quaternion().setFromAxisAngle(axis,pitch).multiply(rest).multiply(local.invert()));
    var arm=B['upperarm'+suffix],fore=B['lowerarm'+suffix];
    function direction(k){
      return new THREE.Vector3(side*captureAt(RUN_CAPTURE,sample,k),
        captureAt(RUN_CAPTURE,sample,k+1),captureAt(RUN_CAPTURE,sample,k+2));
    }
    aim(arm,fore,direction(4));
    aim(fore,B['hand'+suffix],direction(7));
  }
}
function finalizeModelHumans(dt) {
  var paused = match.paused || menuOpen;
  var step = paused ? 0 : dt;
  for (var i = MODEL_HUMANS.length - 1; i >= 0; i--) {
    var h = MODEL_HUMANS[i];
    if (!h.group.parent) { MODEL_HUMANS.splice(i, 1); continue; }   // subbed off, sent off or replaced
    // undo last frame's pose offsets, then let the animation clips pose the body
    for (var s = h.saved.length - 1; s >= 0; s--) h.saved[s][0].quaternion.copy(h.saved[s][1]);
    h.saved.length = 0;
    if(h.savedPelvis){h.bones.pelvis.position.copy(h.savedPelvis);h.savedPelvis=null;}
    // clip layer (fades over the run cycle)
    var cw = 0;
    if (h.clip) {
      var C = h.clip;
      C.t += step;
      cw = Math.min(1, C.t / C.fin, Math.max(0, (C.len - C.t) / C.fout));
      if (C.t >= C.len) { C.a.setEffectiveWeight(0).stop(); h.clip = null; cw = 0; }
      else C.a.setEffectiveWeight(cw);
    }
    var keep = 1 - cw;
    var cycle=3.1+1.73*h.traits.z;
    var lidTime=(h.mixer.time+cycle*h.traits.y)%cycle;
    var scoring=match.celebrate && match.celebrate.p && match.celebrate.p.human===h;
    h.joy.value+=((scoring?1:0)-h.joy.value)*(1-Math.exp(-7*step));
    h.blink.value=smooth01(lidTime/.052)*(1-smooth01((lidTime-.055)/.093));
    if(h.groom)h.groom.visible=el.startOverlay.style.display!=='none' ?
      h.group.visible : h.group.position.distanceToSquared(camera.position)<144;
    h.motion.set(h.mixer.time*9, h.loco[1]*.52+h.loco[2]);
    if(!h.blend) h.blend=h.loco.slice();
    for(var j=0;j<4;j++) h.blend[j]+=(h.loco[j]-h.blend[j])*(1-Math.exp(-18*step));
    if (h.act.idle) h.act.idle.setEffectiveWeight(h.blend[0] * keep);
    // One normalized stride clock prevents opposing feet from cancelling during blends.
    h.phase=(h.phase+step*h.cadence)%1;
    for(var gait=1;gait<=3;gait++){
      var action=gait===1?h.act.jog:gait===2?h.act.sprint:h.act.walk;
      if(!action) continue;
      action.timeScale=0;
      action.time=h.phase*action.getClip().duration;
      action.setEffectiveWeight(h.blend[gait]*keep);
    }
    h.mixer.update(step);
    var running=h.freeRun && !h.junior ? (h.blend[1]+h.blend[2])*keep : 0;
    h.running=(h.running||0)+(running-(h.running||0))*(1-Math.exp(-26*step));
    var carrying=ball.carrier && ball.carrier.human===h;
    h.onBall=(h.onBall||0)+((carrying?1:0)-(h.onBall||0))*(1-Math.exp(-16*step));
    h.scissors=Math.max(0,(h.scissors||0)-step);
    var drive=Math.max(h.running,h.scissors && h.freeRun ? h.onBall*keep : 0);
    if(drive>.002) stridePose(h,drive);
    if(h.junior) {
      h.bones.Head.scale.set(1.35,1.18,1.25);
      h.bones.upperarm_l.scale.setScalar(.91);
      h.bones.upperarm_r.scale.setScalar(.91);
    }
    // layer the game's action poses (kicks, throws, dives, celebrations) on top
    var any = false;
    for (var j = 0; j < PROXY_BONES.length; j++) {
      var r0 = h[PROXY_BONES[j][0]].rotation;
      if (Math.abs(r0.x) + Math.abs(r0.y) + Math.abs(r0.z) > 1e-3) { any = true; break; }
    }
    if (!any) continue;
    h.group.updateMatrixWorld(true);
    h.group.getWorldQuaternion(_pgq);
    _pgqi.copy(_pgq).invert();
    for (j = 0; j < PROXY_BONES.length; j++) {
      var r = h[PROXY_BONES[j][0]].rotation;
      if (Math.abs(r.x) + Math.abs(r.y) + Math.abs(r.z) < 1e-3) continue;
      var b = h.bones[PROXY_BONES[j][1]];
      if (!b) continue;
      h.saved.push([b, b.quaternion.clone()]);
      // offset in the player's frame → world → the bone's parent frame
      _pe.set(r.x, r.y, r.z, 'YXZ');
      _pq.setFromEuler(_pe).premultiply(_pgq).multiply(_pgqi);
      b.parent.getWorldQuaternion(_pq2);
      _pq.premultiply(_pq2.clone().invert()).multiply(_pq2);
      b.quaternion.premultiply(_pq);
      b.updateMatrixWorld(true);
    }
  }
}
// swap every on-pitch figure for a real footballer once the models have loaded
function upgradeHumans() {
  function swap(obj) {
    if (!obj || !obj.humanArgs || (obj.human && obj.human.isModel)) return;
    var old = obj.human.group;
    var nh = makeHuman.apply(null, obj.humanArgs);
    nh.group.position.copy(old.position);
    nh.group.rotation.copy(old.rotation);
    old.children.slice().forEach(function (c) { if (c === cardMesh) nh.group.add(c); });
    if (old.parent) { old.parent.add(nh.group); old.parent.remove(old); }
    obj.human = nh;
    if (obj.mesh) obj.mesh = nh.group;
  }
  teams.forEach(function (t) { t.players.forEach(swap); });
  swap(referee);
  if(match.walkout && escorts.length) showEscorts(match.walkout.line);
  console.log('[Hardy FC] real footballer models in');
}
(function loadFootballers() {
  if (!THREE.GLTFLoader || /[?&]simple/.test(location.search)) return;
  var L = new THREE.GLTFLoader(), base = 'models/';
  var got = { hair: {}, bodies:{}, skins:{} }, need = ATHLETES.length*2+9, failed = false;
  function done() { if (failed || --need) return; FOOT = got; upgradeHumans(); }
  function fail(e) { failed = true; console.warn('[Hardy FC] player models failed — keeping simple players', e); }
  ATHLETES.forEach(function(id){
    L.load(base+id+'-scan.glb',function(gl){got.bodies[id]=gl.scene;done();},undefined,fail);
    new THREE.TextureLoader().load(base+id+'.jpg',function(t){
      t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; t.anisotropy=4;
      got.skins[id]=t; done();
    },undefined,fail);
  });
  new THREE.TextureLoader().load(base+'Map-COL.jpg',function(t){
    t.colorSpace=THREE.SRGBColorSpace;got.complexion=t;done();
  },undefined,fail);
  new THREE.TextureLoader().load(base+'Infinite-Level_02_Tangent_SmoothUV.jpg',function(t){
    got.relief=t;done();
  },undefined,fail);
  got.clips = {};
  ['anims.glb', 'anims2.glb'].forEach(function (f) {
    L.load(base + f, function (gl) { gl.animations.forEach(function (c) { got.clips[c.name] = c; }); done(); }, undefined, fail);
  });
  ['hair_buzzed', 'hair_simpleparted', 'hair_long', 'hair_buns', 'hair_buzzedfemale'].forEach(function (n) {
    L.load(base + n + '.glb', function (gl) { got.hair[n] = gl.scene; done(); }, undefined, fail);
  });
})();

// ---------- Clubs & world ----------
var HARDY_DEF = { name: 'Hardy FC', short: 'HFC', color: 0xe53935, shorts: 0xffffff, sock: 0xe53935, keeper: 0xff9800, strength: 74, formation: '4-3-3' };

var D1_CLUBS = [
  { name: 'Vulcan City',       short: 'VUL', color: 0x37474f, shorts: 0xb0bec5, sock: 0x37474f, keeper: 0xff5252, strength: 80, formation: '4-3-3' },
  { name: 'Port Meridian FC',  short: 'POR', color: 0x00897b, shorts: 0xffffff, sock: 0x00897b, keeper: 0xff7043, strength: 77, formation: '4-2-3-1' },
  { name: 'Atlas United',      short: 'ATL', color: 0x1e88e5, shorts: 0x0d2b45, sock: 0x1e88e5, keeper: 0xfdd835, strength: 75, formation: '4-4-2' },
  { name: 'Kestrel Bay',       short: 'KES', color: 0x00acc1, shorts: 0x004d40, sock: 0x00acc1, keeper: 0xff8a65, strength: 74, formation: '4-3-3' },
  { name: 'Northgate Athletic',short: 'NOR', color: 0x2e7d32, shorts: 0xffffff, sock: 0x2e7d32, keeper: 0xffca28, strength: 73, formation: '5-3-2' },
  { name: 'Ravenshold Rovers', short: 'RAV', color: 0x6a1b9a, shorts: 0x212121, sock: 0x6a1b9a, keeper: 0x76ff03, strength: 72, formation: '4-3-3' },
  { name: 'Argent Rovers',     short: 'ARG', color: 0x90a4ae, shorts: 0x263238, sock: 0x90a4ae, keeper: 0x7c4dff, strength: 71, formation: '4-2-3-1' },
  { name: 'Solaris SC',        short: 'SOL', color: 0xef6c00, shorts: 0x212121, sock: 0xef6c00, keeper: 0x29b6f6, strength: 70, formation: '4-4-2' },
  { name: 'Ember Vale United', short: 'EMB', color: 0xf9a825, shorts: 0x4e342e, sock: 0xf9a825, keeper: 0x7e57c2, strength: 68, formation: '3-5-2' },
  { name: 'Corsair Athletic',  short: 'COR', color: 0x283593, shorts: 0xffffff, sock: 0x283593, keeper: 0xffab00, strength: 76, formation: '4-3-3' },
  { name: 'Thornmere FC',      short: 'THO', color: 0x004d40, shorts: 0xb2dfdb, sock: 0x004d40, keeper: 0xff6f00, strength: 69, formation: '4-4-2' },
  { name: 'Highspire United',  short: 'HIG', color: 0xad1457, shorts: 0xffffff, sock: 0xad1457, keeper: 0x00e5ff, strength: 67, formation: '4-2-3-1' },
  { name: 'Meadowvale',        short: 'MEA', color: 0x7cb342, shorts: 0x33691e, sock: 0x7cb342, keeper: 0xe040fb, strength: 66, formation: '4-4-2' },
  { name: 'Saltmarsh Town',    short: 'SAL', color: 0x455a64, shorts: 0xcfd8dc, sock: 0x455a64, keeper: 0xffff00, strength: 65, formation: '5-3-2' },
  { name: 'Beacon Rock',       short: 'BEA', color: 0xf4511e, shorts: 0xffffff, sock: 0xf4511e, keeper: 0x76ff03, strength: 64, formation: '3-5-2' }
];
var D2_CLUBS = [
  { name: 'Ironhaven FC',      short: 'IRO', color: 0x795548, shorts: 0x3e2723, sock: 0x795548, keeper: 0x4dd0e1, strength: 69, formation: '4-4-2' },
  { name: 'Stormport SC',      short: 'STO', color: 0x0277bd, shorts: 0xffffff, sock: 0x0277bd, keeper: 0xffd740, strength: 68, formation: '4-3-3' },
  { name: 'Duskford Town',     short: 'DUS', color: 0x5e35b1, shorts: 0x1a1a2e, sock: 0x5e35b1, keeper: 0x69f0ae, strength: 66, formation: '4-2-3-1' },
  { name: 'Whitecliff Albion', short: 'WHI', color: 0xeceff1, shorts: 0x37474f, sock: 0xeceff1, keeper: 0xff6e40, strength: 65, formation: '4-4-2' },
  { name: 'Fenwick Rangers',   short: 'FEN', color: 0x558b2f, shorts: 0xffffff, sock: 0x558b2f, keeper: 0xffab40, strength: 64, formation: '5-3-2' },
  { name: 'Goldcrest City',    short: 'GOL', color: 0xc0a145, shorts: 0x212121, sock: 0xc0a145, keeper: 0x40c4ff, strength: 63, formation: '4-3-3' },
  { name: 'Marrowgate United', short: 'MAR', color: 0x33691e, shorts: 0xdcedc8, sock: 0x33691e, keeper: 0xff5252, strength: 62, formation: '3-5-2' },
  { name: 'Cinder Hill',       short: 'CIN', color: 0xd84315, shorts: 0x263238, sock: 0xd84315, keeper: 0xeeff41, strength: 61, formation: '4-4-2' },
  { name: 'Bramblewood FC',    short: 'BRA', color: 0x6d4c41, shorts: 0xefebe9, sock: 0x6d4c41, keeper: 0x18ffff, strength: 60, formation: '4-2-3-1' },
  { name: 'Osprey Point',      short: 'OSP', color: 0x00695c, shorts: 0xffffff, sock: 0x00695c, keeper: 0xffd54f, strength: 59, formation: '4-4-2' },
  { name: 'Foxglove FC',       short: 'FOX', color: 0x8e24aa, shorts: 0xf3e5f5, sock: 0x8e24aa, keeper: 0xc6ff00, strength: 58, formation: '4-4-2' },
  { name: 'Wrenfield',         short: 'WRE', color: 0x827717, shorts: 0xffffff, sock: 0x827717, keeper: 0x40c4ff, strength: 57, formation: '4-3-3' },
  { name: 'Coppergate SC',     short: 'COP', color: 0xbf360c, shorts: 0xffccbc, sock: 0xbf360c, keeper: 0x00e676, strength: 56, formation: '4-2-3-1' },
  { name: 'Mistral Rovers',    short: 'MIS', color: 0x0091ea, shorts: 0x01579b, sock: 0x0091ea, keeper: 0xffd180, strength: 55, formation: '4-4-2' },
  { name: 'Oakhenge Town',     short: 'OAK', color: 0x4e342e, shorts: 0xd7ccc8, sock: 0x4e342e, keeper: 0x64ffda, strength: 54, formation: '5-3-2' },
  { name: 'Pellmarsh United',  short: 'PEL', color: 0x37652c, shorts: 0xffffff, sock: 0x37652c, keeper: 0xff9e80, strength: 53, formation: '4-4-2' }
];
var DOMESTIC = {};
[HARDY_DEF].concat(D1_CLUBS).concat(D2_CLUBS).forEach(function (c) { DOMESTIC[c.name] = c; });

// foreign leagues are fully simulated — results roll in every matchday
var FOREIGN_LEAGUES = [
  { key: 'azure', name: 'Ligue Azure (Azuria)', clubs: [
    { name: 'AS Lumière', str: 82 }, { name: 'Royal Côtière', str: 78 }, { name: 'Azur Métropole', str: 76 },
    { name: 'Olympique Verdant', str: 74 }, { name: 'Étoile du Nord', str: 72 }, { name: 'FC Miroir', str: 70 },
    { name: 'Racing Falaise', str: 68 }, { name: 'Union Sel', str: 66 }, { name: 'Sporting Rivage', str: 64 }, { name: 'Perle Noire', str: 62 },
    { name: 'Violette FC', str: 63 }, { name: 'Cap Doré', str: 61 }, { name: 'Brumaire SC', str: 60 },
    { name: 'Roc Blanc', str: 59 }, { name: 'Fleuve Argent', str: 58 }, { name: 'Montclair FC', str: 57 }
  ]},
  { key: 'dorada', name: 'Liga Dorada (Valdorra)', clubs: [
    { name: 'Real Sombra', str: 83 }, { name: 'Atlético Faro', str: 79 }, { name: 'Deportivo Cumbre', str: 75 },
    { name: 'Rayo Esmeralda', str: 73 }, { name: 'CF Sol Poniente', str: 71 }, { name: 'Club Sierra', str: 69 },
    { name: 'Toro Rojo', str: 67 }, { name: 'Marea Alta', str: 65 }, { name: 'Valle Central', str: 63 }, { name: 'Puerto Bravo', str: 61 },
    { name: 'Estrella Baja', str: 62 }, { name: 'Corona Verde', str: 60 }, { name: 'Río Bravo', str: 59 },
    { name: 'Puente Alto', str: 58 }, { name: 'Lobo Gris', str: 57 }, { name: 'Costa Serena', str: 56 }
  ]},
  { key: 'norland', name: 'Nordic Premier (Norland)', clubs: [
    { name: 'Fjordvik IF', str: 80 }, { name: 'Bjørnstad BK', str: 76 }, { name: 'Isbre United', str: 74 },
    { name: 'Nordlys FC', str: 72 }, { name: 'Vintersund', str: 70 }, { name: 'Havørn SK', str: 68 },
    { name: 'Steinby IL', str: 66 }, { name: 'Elvedal', str: 64 }, { name: 'Polarhavn', str: 62 }, { name: 'Aurora Kysten', str: 60 },
    { name: 'Ulvfjell', str: 61 }, { name: 'Snøhavn', str: 59 }, { name: 'Granlund IF', str: 58 },
    { name: 'Kystvakt BK', str: 57 }, { name: 'Myrdal IL', str: 56 }, { name: 'Solvind', str: 55 }
  ]}
];
// playable kits for foreign clubs (needed when they visit in the Champions Cup)
var FPALETTE = [0xe57373, 0x64b5f6, 0x81c784, 0xffb74d, 0xba68c8, 0x4db6ac, 0xf06292, 0xa1887f,
  0x90a4ae, 0xfff176, 0x7986cb, 0xaed581, 0xff8a65, 0x4fc3f7, 0xdce775, 0xb39ddb];
var FOREIGN_DEFS = {};
FOREIGN_LEAGUES.forEach(function (L) {
  L.clubs.forEach(function (c, i) {
    FOREIGN_DEFS[c.name] = {
      name: c.name,
      short: c.name.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase(),
      color: FPALETTE[i % FPALETTE.length],
      shorts: i % 2 === 0 ? 0x212121 : 0xffffff,
      sock: FPALETTE[i % FPALETTE.length],
      keeper: FPALETTE[(i + 8) % FPALETTE.length],
      strength: c.str,
      formation: ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2'][i % 5]
    };
  });
});
// national teams (World Cup every 4th season — you coach Meridia)
var MERIDIA_DEF = { name: 'Meridia', short: 'MER', color: 0xc62828, shorts: 0xffffff, sock: 0xc62828, keeper: 0x00bcd4, strength: 78, formation: '4-3-3' };
var NATIONS = [
  MERIDIA_DEF,
  { name: 'Azuria',   short: 'AZU', color: 0x1565c0, shorts: 0xffffff, sock: 0x1565c0, keeper: 0xffd740, strength: 79, formation: '4-2-3-1' },
  { name: 'Valdorra', short: 'VAL', color: 0xf9a825, shorts: 0xc62828, sock: 0xf9a825, keeper: 0x00e676, strength: 80, formation: '4-3-3' },
  { name: 'Norland',  short: 'NOR', color: 0x37474f, shorts: 0xeceff1, sock: 0x37474f, keeper: 0xff8a65, strength: 77, formation: '4-4-2' },
  { name: 'Kestara',  short: 'KET', color: 0x2e7d32, shorts: 0xffffff, sock: 0x2e7d32, keeper: 0xba68c8, strength: 76, formation: '4-4-2' },
  { name: 'Solheim',  short: 'SOL', color: 0xff7043, shorts: 0x263238, sock: 0xff7043, keeper: 0x4fc3f7, strength: 75, formation: '3-5-2' },
  { name: 'Vantara',  short: 'VAN', color: 0x7b1fa2, shorts: 0xffffff, sock: 0x7b1fa2, keeper: 0xdce775, strength: 74, formation: '4-2-3-1' },
  { name: 'Ostrelia', short: 'OST', color: 0x00897b, shorts: 0xfff9c4, sock: 0x00897b, keeper: 0xff5252, strength: 73, formation: '5-3-2' }
];
var NAT_DEFS = {};
NATIONS.forEach(function (n) { NAT_DEFS[n.name] = n; });
function clubDefByName(name) { return DOMESTIC[name] || FOREIGN_DEFS[name] || NAT_DEFS[name] || HARDY_DEF; }

var CUP_NAME = 'CHAMPIONS CUP';
var CUP_ROUND_NAMES = ['Round of 16', 'Quarter-final', 'Semi-final', 'FINAL'];
var CUP_PRIZES = [2, 3.5, 5, 12];   // prize for WINNING each round; losing the final still pays 6

function shuffled(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = (Math.random() * (i + 1)) | 0;
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// ---------- Formations ----------
var FORMATIONS = {
  '4-3-3': [
    { x: -0.93, z: 0.0, role: 'GK' },
    { x: -0.62, z: -0.62, role: 'DF' }, { x: -0.68, z: -0.22, role: 'DF' },
    { x: -0.68, z: 0.22, role: 'DF' }, { x: -0.62, z: 0.62, role: 'DF' },
    { x: -0.28, z: -0.36, role: 'MF' }, { x: -0.34, z: 0.0, role: 'MF' }, { x: -0.28, z: 0.36, role: 'MF' },
    { x: 0.18, z: -0.62, role: 'FW' }, { x: 0.24, z: 0.0, role: 'FW' }, { x: 0.18, z: 0.62, role: 'FW' }
  ],
  '4-4-2': [
    { x: -0.93, z: 0.0, role: 'GK' },
    { x: -0.62, z: -0.62, role: 'DF' }, { x: -0.68, z: -0.22, role: 'DF' },
    { x: -0.68, z: 0.22, role: 'DF' }, { x: -0.62, z: 0.62, role: 'DF' },
    { x: -0.22, z: -0.62, role: 'MF' }, { x: -0.3, z: -0.2, role: 'MF' },
    { x: -0.3, z: 0.2, role: 'MF' }, { x: -0.22, z: 0.62, role: 'MF' },
    { x: 0.22, z: -0.18, role: 'FW' }, { x: 0.22, z: 0.18, role: 'FW' }
  ],
  '4-2-3-1': [
    { x: -0.93, z: 0.0, role: 'GK' },
    { x: -0.62, z: -0.62, role: 'DF' }, { x: -0.68, z: -0.22, role: 'DF' },
    { x: -0.68, z: 0.22, role: 'DF' }, { x: -0.62, z: 0.62, role: 'DF' },
    { x: -0.4, z: -0.2, role: 'MF' }, { x: -0.4, z: 0.2, role: 'MF' },
    { x: -0.1, z: -0.5, role: 'MF' }, { x: -0.08, z: 0.0, role: 'MF' }, { x: -0.1, z: 0.5, role: 'MF' },
    { x: 0.26, z: 0.0, role: 'FW' }
  ],
  '3-5-2': [
    { x: -0.93, z: 0.0, role: 'GK' },
    { x: -0.66, z: -0.35, role: 'DF' }, { x: -0.7, z: 0.0, role: 'DF' }, { x: -0.66, z: 0.35, role: 'DF' },
    { x: -0.28, z: -0.68, role: 'MF' }, { x: -0.32, z: -0.26, role: 'MF' }, { x: -0.38, z: 0.0, role: 'MF' },
    { x: -0.32, z: 0.26, role: 'MF' }, { x: -0.28, z: 0.68, role: 'MF' },
    { x: 0.22, z: -0.18, role: 'FW' }, { x: 0.22, z: 0.18, role: 'FW' }
  ],
  '5-3-2': [
    { x: -0.93, z: 0.0, role: 'GK' },
    { x: -0.56, z: -0.7, role: 'DF' }, { x: -0.66, z: -0.32, role: 'DF' }, { x: -0.7, z: 0.0, role: 'DF' },
    { x: -0.66, z: 0.32, role: 'DF' }, { x: -0.56, z: 0.7, role: 'DF' },
    { x: -0.26, z: -0.35, role: 'MF' }, { x: -0.32, z: 0.0, role: 'MF' }, { x: -0.26, z: 0.35, role: 'MF' },
    { x: 0.22, z: -0.18, role: 'FW' }, { x: 0.22, z: 0.18, role: 'FW' }
  ]
};
var MENTALITIES = ['bus', 'defensive', 'balanced', 'attacking', 'allout'];
var MENT_LABEL = { bus: '🚌 PARK THE BUS', defensive: '🧱 DEFENSIVE', balanced: '⚽ BALANCED', attacking: '⚡ ATTACKING', allout: '🔥 ALL-OUT ATTACK' };

// ---------- Player generation ----------
var SURNAMES = ['Okafor', 'Reyes', 'Lindqvist', 'Baptiste', 'Kovac', 'Moreau', 'Tanaka', 'Silva', 'Vance', 'Adeyemi',
  'Castellanos', 'Petrov', 'Duarte', 'Ngata', 'Halvorsen', 'Iqbal', 'Romano', 'Sato', 'Beaumont', 'Kimura',
  'Zubair', 'Fontaine', 'Mbeki', 'Torvald', 'Quintero', 'Ashworth', 'Delgado', 'Virtanen', 'Osei', 'Marchetti',
  'Novak', 'Traore', 'Eriksen', 'Vidal', 'Nakamura', 'Weiss', 'Camara', 'Bergstrom', 'Alvarez', 'Kone',
  'Farrell', 'Dubois', 'Mensah', 'Larsen', 'Herrera', 'Takeda', 'Bakker', 'Ivanov', 'Diallo', 'Marino',
  'Whitfield', 'Sorensen', 'Gutierrez', 'Abara', 'Lombardi', 'Youssef', 'Nyberg', 'Calderon', 'Ekwueme', 'Rousseau'];

// PlayStyles: trait badges with real mechanical effects
var TRAITS_BY_ROLE = {
  GK: ['Cat Reflexes', 'Sweeper Keeper', 'Footwork', 'Long Ball'],
  DF: ['Interceptor', 'Anchor', 'Slide Master', 'Aerial', 'Bruiser', 'Second Wind', 'Long Ball'],
  MF: ['Tiki-Taka', 'Long Ball', 'Technical', 'Rapid', 'Interceptor', 'Second Wind', 'Set-Piece Spec', 'Finesse'],
  FW: ['Power Shot', 'Finesse', 'Chip Master', 'Low Driven', 'Rapid', 'Technical', 'Aerial', 'Bruiser']
};
function rollTraits(role) {
  var pool = shuffled(TRAITS_BY_ROLE[role] || TRAITS_BY_ROLE.MF);
  return Math.random() < 0.3 ? [pool[0], pool[1]] : [pool[0]];
}
function hasTrait(p, t) {
  var d = p && (p.data || p);
  return !!(d && d.traits && d.traits.indexOf(t) >= 0);
}
var STYLES_BY_ROLE = {
  GK: ['Keeper'],
  DF: ['Balanced', 'Ball-Winner', 'Wide Runner', 'Balanced'],
  MF: ['Balanced', 'Playmaker', 'Ball-Winner', 'Winger'],
  FW: ['Balanced', 'Poacher', 'Target Man', 'Winger']
};

function playerValue(ovr) {
  return Math.max(0.4, Math.round((0.4 + Math.pow(Math.max(0, ovr - 58) / 10, 2.1) * 2) * 10) / 10);
}

function genId() { return 'p' + Math.floor(Math.random() * 1e9).toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
function genPlayer(role, base, usedNames) {
  function attr(mod) { return clamp(Math.round(base + mod + rand(-6, 6)), 40, 96); }
  var style = pick(STYLES_BY_ROLE[role]);
  var name = pick(SURNAMES), tries = 0;
  while (usedNames && usedNames[name] && tries < 50) { name = pick(SURNAMES); tries++; }
  if (usedNames) usedNames[name] = 1;
  var mods = {
    GK: { pace: -10, shoot: -25, pass: -8, def: 6, phys: 2 },
    DF: { pace: -2, shoot: -12, pass: -3, def: 8, phys: 4 },
    MF: { pace: 0, shoot: -2, pass: 7, def: -2, phys: 0 },
    FW: { pace: 4, shoot: 8, pass: -2, def: -16, phys: 0 }
  }[role];
  var p = {
    id: genId(),
    name: name,
    role: role,
    style: style,
    pace: attr(mods.pace),
    shoot: attr(mods.shoot),
    pass: attr(mods.pass),
    def: attr(mods.def),
    phys: attr(mods.phys),
    contract: irand(1, 3)
  };
  if (style === 'Winger') { p.pace = clamp(p.pace + 5, 40, 97); }
  if (style === 'Playmaker') { p.pass = clamp(p.pass + 6, 40, 97); p.pace = clamp(p.pace - 2, 40, 97); }
  if (style === 'Poacher') { p.shoot = clamp(p.shoot + 6, 40, 97); }
  if (style === 'Target Man') { p.phys = clamp(p.phys + 7, 40, 97); p.pace = clamp(p.pace - 3, 40, 97); }
  if (style === 'Ball-Winner') { p.def = clamp(p.def + 6, 40, 97); }
  p.ovr = calcOvr(p);
  p.traits = rollTraits(role);
  p.age = irand(17, 33);
  // young players have headroom to grow; older players are what they are
  var headroom = Math.max(0, 27 - p.age) * 1.3 + irand(0, 6);
  p.pot = Math.min(97, p.ovr + Math.round(headroom * rand(0.4, 1)));
  p.value = playerValue(p.ovr);
  return p;
}
function calcOvr(p) {
  var w = {
    GK: { pace: 0.05, shoot: 0.0, pass: 0.1, def: 0.65, phys: 0.2 },
    DF: { pace: 0.15, shoot: 0.05, pass: 0.15, def: 0.45, phys: 0.2 },
    MF: { pace: 0.15, shoot: 0.15, pass: 0.4, def: 0.15, phys: 0.15 },
    FW: { pace: 0.25, shoot: 0.45, pass: 0.15, def: 0.02, phys: 0.13 }
  }[p.role];
  return Math.round(p.pace * w.pace + p.shoot * w.shoot + p.pass * w.pass + p.def * w.def + p.phys * w.phys);
}

// v2.5 opponents keep up: if your starting XI has outgrown the league, every club scales up toward you
// (weaker clubs stay a little weaker than stronger ones; the level sets how close they get)
var LEVEL_GAP = [-12, -8, -4, -1, 2, 5];
function oppStrength(def) {
  var xi = (save.squad || []).slice().sort(function (a, b) { return b.ovr - a.ovr; }).slice(0, 11);
  if (!xi.length) return def.strength;
  var avg = xi.reduce(function (s, p) { return s + p.ovr; }, 0) / xi.length;
  var lvl = (save.difficulty !== undefined) ? save.difficulty : 3;
  var target = avg + LEVEL_GAP[clamp(lvl, 0, 5)] - (80 - def.strength) * 0.3;
  return Math.round(clamp(Math.max(def.strength, target - 4), 40, 92));   // generated players come out ~4 above the base
}
function genClubSquad(strength, usedNames) {
  var squad = [];
  usedNames = usedNames || {};
  ['GK', 'GK', 'DF', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'MF', 'MF', 'FW', 'FW', 'FW', 'FW'].forEach(function (r) {
    squad.push(genPlayer(r, strength, usedNames));
  });
  return squad;
}
function usedNamesFromSquad() {
  var used = {};
  save.squad.forEach(function (p) { used[p.name] = 1; });
  return used;
}

function assignNumbers(squad) {
  var used = {};
  squad.forEach(function (p) { if (p.num) used[p.num] = 1; });
  squad.forEach(function (p) {
    if (!p.num) {
      var n = p.role === 'GK' ? 1 : irand(2, 39);
      while (used[n]) n++;
      used[n] = 1;
      p.num = n;
    }
  });
}

// ---------- Career save ----------
var SAVE_KEY = 'hardy_career_v7';
var storageOK = (function () {
  try { localStorage.setItem('__hardy_test', '1'); localStorage.removeItem('__hardy_test'); return true; }
  catch (e) { return false; }
})();
function tableFor(names) {
  var t = {};
  names.forEach(function (n) { t[n] = { P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, form: [] }; });
  return t;
}
function buildSchedule(divisionClubs) {
  // 16-club division: play every other club once → 15 matchdays
  var opps = divisionClubs.filter(function (n) { return n !== HARDY_DEF.name; });
  return shuffled(opps);
}
function startSeasonState(s) {
  s.tables = {
    d1: tableFor(s.divisions.d1),
    d2: tableFor(s.divisions.d2)
  };
  FOREIGN_LEAGUES.forEach(function (L) {
    s.tables[L.key] = tableFor(L.clubs.map(function (c) { return c.name; }));
  });
  var ownDiv = s.division === 1 ? s.divisions.d1 : s.divisions.d2;
  s.schedule = buildSchedule(ownDiv);
  s.cup = null;              // the Champions Cup begins after the league season ends
  s.cupPending = null;
  s.cwc = null;              // then the Club World Cup (league champions only)
  s.cwcPending = null;
  s.wc = null;               // then, every 4th season, the World Cup
  s.wcPending = null;
  s.md = 0;
}
function freshSave() {
  var squad = genClubSquad(HARDY_DEF.strength + 1);
  assignNumbers(squad);
  var s = {
    season: 1,
    division: 1,
    divisions: {
      d1: [HARDY_DEF.name].concat(D1_CLUBS.map(function (c) { return c.name; })),
      d2: D2_CLUBS.map(function (c) { return c.name; })
    },
    budget: 300,               // 🎁 Newbie Pack — every new manager starts loaded
    packShown: false,
    trophies: [],
    squad: squad,
    formation: '4-3-3',
    mentality: 'balanced',
    market: [],
    marketMd: -1,
    scoutLvl: 1,
    academyLvl: 1
  };
  startSeasonState(s);
  return s;
}
function loadSave() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      var s = JSON.parse(raw);
      if (s && s.squad && s.tables && s.divisions && s.schedule && FORMATIONS[s.formation]) return s;
    }
  } catch (e) {}
  return freshSave();
}
var save = loadSave();
var SEASON_MDS = 15;
// backfill ids on older saves so the lineup picker can reference players
save.squad.forEach(function (p) { if (!p.id) p.id = genId(); });
(save.market || []).forEach(function (m) { if (m.p && !m.p.id) m.p.id = genId(); });
save.squad.forEach(function (p) { if (!p.traits) p.traits = rollTraits(p.role); });
(save.market || []).forEach(function (m) { if (m.p && !m.p.traits) m.p.traits = rollTraits(m.p.role); });
if (save.difficulty === undefined) save.difficulty = 3;
// ---- your own club name (v2.3): saved games store results under the club's name, so a rename rewrites them ----
var DEFAULT_CLUB = 'Hardy FC';
function cleanClubName(t, max) { return String(t || '').replace(/[<>"&\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }
function autoShort(name) {
  var words = name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean);
  var sh = words.length >= 3 ? words.map(function (w) { return w[0]; }).join('') : words.length === 2 ? (words[0].slice(0, 2) + words[1][0]) : (words[0] || 'YOU').slice(0, 3);
  return sh.slice(0, 3).toUpperCase();
}
function applyClubName() {
  delete DOMESTIC[HARDY_DEF.name];
  HARDY_DEF.name = save.teamName || DEFAULT_CLUB;
  HARDY_DEF.short = save.teamShort || (save.teamName ? autoShort(save.teamName) : 'HFC');
  DOMESTIC[HARDY_DEF.name] = HARDY_DEF;
}
function renameClub(name, short) {
  name = cleanClubName(name, 22); short = cleanClubName(short, 4).toUpperCase() || autoShort(name);
  if (name.length < 2) return 'Type at least 2 letters.';
  var taken = Object.keys(DOMESTIC).concat(Object.keys(FOREIGN_DEFS), Object.keys(NAT_DEFS)).some(function (n) { return n.toLowerCase() === name.toLowerCase() && n !== HARDY_DEF.name; });
  if (taken) return 'Another club already has that name.';
  var old = HARDY_DEF.name;
  if (name !== old) {
    var js = JSON.stringify(save).split(JSON.stringify(old)).join(JSON.stringify(name));
    try { save = JSON.parse(js); } catch (e) { return 'Could not rename — try other letters.'; }
  }
  save.teamName = name; save.teamShort = short;
  applyClubName();
  if (home && home.isUser && match.fixture && match.fixture.type !== 'wc') {
    home.name = name; home.short = short;
    el.sbHomeName.textContent = short;
  }
  refreshCrest();
  persist();
  return '';
}
applyClubName();
// v2.4 every computer club has its own way of playing
var TACTICS = {
  'Possession':     { line: 0,  press: 0,  shoot: -2, longShot: 0.02, through: 0.25, cross: 0.08, smart: 0.2,  wide: 1.0,  info: 'short passes, keep the ball' },
  'Counter-Attack': { line: -7, press: -1, shoot: 3,  longShot: 0.06, through: 0.6,  cross: 0.15, smart: 0,    wide: 0.95, info: 'sit deep, break at speed' },
  'High Press':     { line: 6,  press: 2,  shoot: 0,  longShot: 0.05, through: 0.35, cross: 0.2,  smart: 0.05, wide: 1.0,  info: 'hunt the ball high up the pitch' },
  'Wing Play':      { line: 1,  press: 0,  shoot: 0,  longShot: 0.03, through: 0.3,  cross: 0.55, smart: 0.05, wide: 1.25, info: 'stretch wide and cross' },
  'Long Ball':      { line: -2, press: 0,  shoot: 5,  longShot: 0.1,  through: 0.45, cross: 0.3,  smart: -0.1, wide: 1.05, info: 'go long and shoot from distance' }
};
var TACTIC_NAMES = Object.keys(TACTICS);
function clubTactic(name) {
  var h = 0;
  for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TACTIC_NAMES[h % TACTIC_NAMES.length];
}
function tacticOf(team) { return team && team.tactic ? TACTICS[team.tactic] : null; }
function kickoffSub() {
  if (save && save.morale && Math.abs(save.morale) >= 0.3 && match.clock < 1 && match.half === 1) return 'Team morale: ' + moraleLabel() + ' · ' + kickoffSub0();
  return kickoffSub0();
}
function kickoffSub0() {
  return fixtureTitle(match.fixture) + ' — ' + home.name + ' vs ' + away.name + ' · ' + weatherLabel() +
    (away.tactic ? ' · ' + away.name + ' play ' + away.tactic.toUpperCase() + ' (' + TACTICS[away.tactic].info + ')' : '');
}
var DIFF_NAMES = ['Beginner', 'Amateur', 'Semi-Pro', 'Professional', 'World Class', 'Legendary'];
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
}
function ownDivisionKey() { return save.division === 1 ? 'd1' : 'd2'; }
function ownDivisionName() { return save.division === 1 ? 'Meridian League' : 'Meridian League 2'; }

function refreshMarket() {
  if (save.marketMd === save.md && save.market.length) return;
  save.marketMd = save.md;
  save.market = [];
  var used = usedNamesFromSquad();
  var sellerPool = D1_CLUBS.concat(D2_CLUBS).map(function (c) { return c.name; });
  var lvl = save.scoutLvl || 1;
  var count = 6 + lvl;                              // better scouts find more players
  for (var i = 0; i < count; i++) {
    var role = pick(['GK', 'DF', 'DF', 'MF', 'MF', 'FW', 'FW']);
    var p = genPlayer(role, irand(60 + lvl * 2, Math.min(90, 72 + lvl * 3)), used);
    p.age = irand(18, 31);
    var headroom = Math.max(0, 27 - p.age) * 1.3 + irand(0, 4 + lvl);
    p.pot = Math.min(97, p.ovr + Math.round(headroom * rand(0.4, 1)));
    save.market.push({ p: p, price: Math.round(p.value * 1.15 * 10) / 10, from: pick(sellerPool) });
  }
  persist();
}

// ---------- Teams ----------
function Player(team, slot, data) {
  this.team = team;
  this.slot = slot;
  this.role = slot.role;
  this.data = data;
  this.name = data.name;
  this.num = data.num || 0;
  this.style = data.style;
  this.pos = new THREE.Vector3();
  this.vel = new THREE.Vector3();
  this.facing = new THREE.Vector3(team.attackDir, 0, 0);
  this.stamina = 100;
  this.pressJob = false;
  this.yellows = 0;
  this.sentOff = false;
  this.throwIn = false;
  this.throwTimer = 0;
  this.holdBall = 0;
  this.inHands = false;     // keeper holding the ball in his gloves
  this.setPiece = null;
  this.trickCd = 0;
  this.trickAnim = 0;
  this.slideTimer = 0;
  this.slideHit = false;
  this.matchRating = 6.0;
  this.runPhase = rand(0, 6);

  // ratings → physics. Wide ranges so differences are OBVIOUS on the pitch:
  // pace 10 ≈ a slow walk-jog, pace 95 ≈ elite sprinter.
  this.maxSpeed = (data.role === 'GK' ? 3.0 : 3.2) + (clamp(data.pace, 1, 99) / 100) * 5.2;
  this.accel = 6 + clamp(data.pace, 1, 99) * 0.10;
  this.skill = clamp(0.25 + data.ovr / 130, 0.25, 1.0);
  this.passSkill = clamp(0.25 + data.pass / 130, 0.25, 1.0);
  this.shootSkill = clamp(0.25 + data.shoot / 130, 0.25, 1.0);
  this.defSkill = data.def;
  this.drain = 7 * clamp(1.35 - data.phys / 250, 0.6, 1.4);
  if (hasTrait(data, 'Rapid')) this.maxSpeed *= 1.06;
  if (hasTrait(data, 'Second Wind')) this.drain *= 0.6;
  if (hasTrait(data, 'Footwork')) this.passSkill = clamp(this.passSkill + 0.15, 0, 1);
  // difficulty makes AI opponents SMARTER (decisions/technique), never faster
  if (!team.isUser) {
    var dd = ((save && save.difficulty !== undefined) ? save.difficulty : 3) - 3;
    // v2.5 sharper at every level: cleaner touches, better passes and finishing, firmer tackles, quicker decisions
    this.skill = clamp(this.skill + 0.06 + dd * 0.05, 0.2, 1.0);
    this.passSkill = clamp(this.passSkill + 0.06 + dd * 0.05, 0.2, 1.0);
    this.shootSkill = clamp(this.shootSkill + 0.05 + dd * 0.05, 0.2, 1.0);
    this.defSkill = clamp(this.defSkill + 5 + dd * 3, 30, 99);
    this.thinkMul = clamp(0.85 - dd * 0.13, 0.45, 1.5);
  } else {
    this.thinkMul = 1;
  }

  var kit = this.role === 'GK' ? team.keeperMat : team.kitMat;
  var kitHex = this.role === 'GK' ? team.def.keeper : team.def.color;
  // physique from ratings: strong players are bigger, quick ones are slighter
  // Keep a haircut attached to the player across live formation changes.
  // A substitute takes the outgoing player's free style slot, with fresh
  // seed-dependent length and face proportions.
  var styleIndex=team.isUser?0:11;
  while(team.players.some(function(other){
    return other.slot!==slot && other.humanArgs[5].barber===styleIndex;
  }))styleIndex++;
  var buildSpec = {
    name:data.name,
    portraitSeed:nameHash(team.name+'|'+data.name+'|'+data.num+'|'+data.id),
    barber:styleIndex,
    h: clamp(0.93 + (data.phys || 70) / 900 + rand(-0.02, 0.03), 0.9, 1.08),
    w: clamp(0.92 + (data.phys || 70) / 700 - (data.pace || 70) / 1400, 0.85, 1.12),
    seed: nameHash(String(data.id || '') + data.name),
    captain: team.captainData === data
  };
  this.humanArgs = [kit, team.shortsMat, team.sockMat, this.num || data.num || 0, kitHex, buildSpec, this.role === 'GK'];
  this.human = makeHuman.apply(null, this.humanArgs);
  this.mesh = this.human.group;
  scene.add(this.mesh);
}

function kitTexture(c1, c2, pattern) {
  var c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  var g = c.getContext('2d');
  function css(h) { return '#' + h.toString(16).padStart(6, '0'); }
  g.fillStyle = css(c1);
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = css(c2);
  if (pattern === 'stripes') {
    for (var i = 0; i < 4; i++) g.fillRect(i * 32, 0, 14, 128);
  } else if (pattern === 'hoops') {
    for (var j = 0; j < 4; j++) g.fillRect(0, j * 32, 128, 12);
  } else if (pattern === 'sash') {
    g.save();
    g.translate(64, 64);
    g.rotate(-0.6);
    g.fillRect(-90, -12, 180, 24);
    g.restore();
  }
  var t = new THREE.CanvasTexture(c);
  return t;
}
function nameHash(n) {
  var h = 0;
  for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0;
  return Math.abs(h);
}
// v2.29 KIT CLASH (like FIFA): if the away shirts look too much like yours, they wear their change kit
function kitDist(a, b) {
  var A = new THREE.Color(a), B = new THREE.Color(b);
  var dr = (A.r - B.r) * 255, dg = (A.g - B.g) * 255, db = (A.b - B.b) * 255;
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11) + Math.abs(A.getHSL({}).h - B.getHSL({}).h) * 60;
}
var CHANGE_KITS = [
  { color: 0xf5f5f5, shorts: 0x1a237e, sock: 0xf5f5f5 }, { color: 0x1a1a1a, shorts: 0x1a1a1a, sock: 0xfdd835 },
  { color: 0x1e88e5, shorts: 0xffffff, sock: 0x1e88e5 }, { color: 0xfdd835, shorts: 0x1b5e20, sock: 0xfdd835 },
  { color: 0x2e7d32, shorts: 0xffffff, sock: 0x2e7d32 }, { color: 0x6a1b9a, shorts: 0x6a1b9a, sock: 0xffffff }];
function kitClashCheck(hd, od) {
  if (/[?&]clash/.test(location.search) && !/[?&]noclash/.test(location.search)) od = Object.assign({}, od, { color: hd.color });
  if (kitDist(hd.color, od.color) > 75) { match.changeKit = false; return od; }
  var best = null, bd = -1;
  CHANGE_KITS.forEach(function (k) {
    var d = Math.min(kitDist(k.color, hd.color), kitDist(k.color, hd.shorts || hd.color) + 30) + (k.color === od.shorts ? 15 : 0);
    if (d > bd) { bd = d; best = k; }
  });
  match.changeKit = true;
  return Object.assign({}, od, { color: best.color, shorts: best.shorts, sock: best.sock, pattern: 'solid' });
}
function Team(def, attackDir, isUser) {
  this.def = def;
  this.name = def.name;
  this.short = def.short;
  this.attackDir = attackDir;
  this.isUser = isUser;
  this.mentality = 'balanced';
  var pattern = def.pattern || (def.short==='HFC'?'solid':['solid', 'stripes', 'hoops', 'sash'][nameHash(def.name) % 4]);
  var c2 = (def.shorts === def.color) ? 0xffffff : def.shorts;
  this.kitMat = pattern === 'solid' ?
    new THREE.MeshLambertMaterial({ color: def.color }) :
    new THREE.MeshLambertMaterial({ map: kitTexture(def.color, c2, pattern) });
  this.kitMat.userData.kit = { c1: def.color, c2: c2, pattern: pattern };
  var spon = (def.name === HARDY_DEF.name || /hardy/i.test(def.name)) ? 'HARDY 3D' : SPONSORS[nameHash(def.name + 'sp') % SPONSORS.length];
  this.shortsMat = new THREE.MeshLambertMaterial({ color: def.shorts });
  this.sockMat = new THREE.MeshLambertMaterial({ color: def.sock });
  this.keeperMat = new THREE.MeshLambertMaterial({ color: def.keeper });
  this.kitMat.userData.crest = this.keeperMat.userData.crest = clubArt(def).map;
  this.kitMat.userData.sponsor = spon;
  this.keeperMat.userData.sponsor = spon;
  this.players = [];
  this.score = 0;
}
Team.prototype.keeper = function () {
  for (var i = 0; i < this.players.length; i++) if (this.players[i].role === 'GK') return this.players[i];
  return this.players[0];
};
Team.prototype.destroy = function () {
  this.players.forEach(function (p) { scene.remove(p.mesh); });
  this.players = [];
};
Team.prototype.build = function (squadData, formationName) {
  var slots = FORMATIONS[formationName] || FORMATIONS['4-3-3'];
  var xi = this.isUser ? pickUserXI(squadData, slots) : pickXI(squadData, slots);
  // captain: the best-rated outfield player wears the armband
  var cap = null;
  xi.forEach(function (d, k) { if (d && slots[k] && slots[k].role !== 'GK' && (!cap || (d.ovr || 0) > (cap.ovr || 0))) cap = d; });
  this.captainData = cap;
  for (var i = 0; i < slots.length; i++) {
    this.players.push(new Player(this, slots[i], xi[i]));
  }
};
Team.prototype.formationPoint = function (player, ballPos) {
  var s = player.slot;
  var x = s.x * HALF_L * 0.92 * this.attackDir;
  var z = s.z * HALF_W * 0.82;
  // play-style positioning
  if (player.style === 'Winger') z *= 1.18;
  if (player.style === 'Target Man') z *= 0.55;
  if (player.style === 'Playmaker') x -= this.attackDir * 4.5;
  if (player.style === 'Poacher' && ball.carrier && ball.carrier.team === this) {
    x += this.attackDir * 4; z *= 0.6;
  }
  // mentality
  if (player.role !== 'GK') {
    if (this.mentality === 'attacking') x += this.attackDir * 5;
    if (this.mentality === 'defensive') x -= this.attackDir * 5;
    if (this.mentality === 'allout') x += this.attackDir * (player.role === 'DF' ? 12 : 10);      // v2.19 everyone forward, full-backs too
    if (this.mentality === 'bus') { x -= this.attackDir * (player.role === 'FW' ? 9 : 13); z *= 0.75; }   // ten men behind the ball, narrow
  }
  var TT = tacticOf(this);
  if (TT && player.role !== 'GK') { x += this.attackDir * TT.line; z *= TT.wide; }
  x += clamp(ballPos.x * 0.32, -14, 14);
  z += ballPos.z * 0.28;
  if (player.role === 'GK') { x = -this.attackDir * (HALF_L - 1.2); z = clamp(ballPos.z * 0.12, -3, 3); }
  return new THREE.Vector3(clamp(x, -HALF_L + 0.8, HALF_L - 0.8), 0, clamp(z, -HALF_W + 0.8, HALF_W - 0.8));
};

function pickXI(squadData, slots) {
  var pool = squadData.slice().sort(function (a, b) { return b.ovr - a.ovr; });
  var used = [];
  var xi = [];
  slots.forEach(function (slot) {
    var found = null;
    for (var i = 0; i < pool.length; i++) {
      if (used.indexOf(pool[i]) < 0 && pool[i].role === slot.role) { found = pool[i]; break; }
    }
    if (!found) {
      for (var j = 0; j < pool.length; j++) {
        if (used.indexOf(pool[j]) < 0 && pool[j].role !== 'GK') { found = pool[j]; break; }
      }
    }
    if (!found) found = genPlayer(slot.role, 60);
    used.push(found);
    xi.push(found);
  });
  return xi;
}

// user-picked lineup: save.lineupIds is SLOT-ALIGNED — index i plays formation slot i.
// Auto-repairs: sold/missing players are replaced, and a real keeper is always in goal.
function pickUserXI(squadData, slots) {
  if (!save.lineupIds || save.lineupIds.length !== slots.length) return pickXI(squadData, slots);
  var byId = {};
  squadData.forEach(function (p) { byId[p.id] = p; });
  var used = [], xi = new Array(slots.length);
  var i, j;
  for (i = 0; i < slots.length; i++) {
    var cand = byId[save.lineupIds[i]];
    if (cand && used.indexOf(cand) < 0) { xi[i] = cand; used.push(cand); }
    else xi[i] = null;
  }
  var rest = squadData.filter(function (p) { return used.indexOf(p) < 0; })
    .sort(function (a, b) { return b.ovr - a.ovr; });
  for (i = 0; i < slots.length; i++) {
    if (!xi[i]) {
      var found = null;
      for (j = 0; j < rest.length; j++) { if (rest[j].role === slots[i].role) { found = rest[j]; break; } }
      if (!found) {
        for (j = 0; j < rest.length; j++) {
          if (slots[i].role === 'GK' ? rest[j].role === 'GK' : rest[j].role !== 'GK') { found = rest[j]; break; }
        }
      }
      if (!found) found = rest[0] || genPlayer(slots[i].role, 60);
      xi[i] = found;
      var ri = rest.indexOf(found);
      if (ri >= 0) rest.splice(ri, 1);
    }
  }
  // never without a proper keeper
  var gkIdx = 0;
  for (i = 0; i < slots.length; i++) if (slots[i].role === 'GK') gkIdx = i;
  if (xi[gkIdx].role !== 'GK') {
    var bestGK = null;
    for (i = 0; i < squadData.length; i++) {
      var q = squadData[i];
      if (q.role === 'GK' && xi.indexOf(q) < 0 && (!bestGK || q.ovr > bestGK.ovr)) bestGK = q;
    }
    if (bestGK) xi[gkIdx] = bestGK;
  }
  return xi;
}

// human-readable position for a formation slot (LB, CB, DM, ST, ...)
function slotLabel(slot) {
  if (slot.role === 'GK') return 'GK';
  var z = slot.z;
  if (slot.role === 'DF') return Math.abs(z) > 0.5 ? (z < 0 ? 'LB' : 'RB') : 'CB';
  if (slot.role === 'MF') {
    if (Math.abs(z) > 0.45) return z < 0 ? 'LM' : 'RM';
    return slot.x > -0.2 ? 'AM' : slot.x < -0.36 ? 'DM' : 'CM';
  }
  return Math.abs(z) > 0.4 ? (z < 0 ? 'LW' : 'RW') : 'ST';
}

var home = null, away = null, teams = [];
// v2.37 online play state (the rest lives next to the main loop)
var NET = { on: false, role: null, code: '', token: '', name: '', peer: '', mode: 'vs', pc: null, dc: null, pollT: null, live: false,
  view: false, friendly: false, guestClub: null, hostPick: null, guestPick: null, hudSent: {}, hudT: 0, mmT: 0, mxN: 0, vp: '',
  lastIn: '', inT: 0, mic: null, micOn: false, aOut: null, chat: [], tried: 0, connT: null, roster: null };
var CTXT = null;           // the team of whoever updateUser is driving right now (null = the host)
var GUEST = null;          // host side: the friend's controls and their own shot / pass charge
function otherTeam(t) { return t === home ? away : home; }
function allPlayers() { return home.players.concat(away.players); }

// the next fixture: a pending cup tie, or the next league opponent
function currentFixture() {
  if (save.cupPending) {
    return { type: 'cup', opp: save.cupPending.opp, round: save.cupPending.round, stage: save.cupPending.stage || 'ko' };
  }
  if (save.cwcPending) return { type: 'cwc', opp: save.cwcPending.opp, round: save.cwcPending.round };
  if (save.wcPending) return { type: 'wc', opp: save.wcPending.opp, round: save.wcPending.round };
  var oppName = save.schedule[Math.min(save.md, save.schedule.length - 1)];
  return { type: 'league', opp: oppName };
}
function fixtureTitle(fx) {
  if (fx.type === 'friendly') return 'ONLINE FRIENDLY';
  if (fx.type === 'cup') {
    return fx.stage === 'group' ?
      CUP_NAME + ' — Group Stage · Match ' + (fx.round + 1) + ' of 3' :
      CUP_NAME + ' — ' + CUP_ROUND_NAMES[fx.round];
  }
  if (fx.type === 'cwc') return 'CLUB WORLD CUP — ' + (fx.round === 0 ? 'Semi-final' : 'FINAL');
  if (fx.type === 'wc') return 'WORLD CUP — ' + ['Quarter-final', 'Semi-final', 'FINAL'][fx.round];
  return ownDivisionName() + ' — Matchday ' + (save.md + 1) + ' of ' + SEASON_MDS;
}

function setupMatch() {
  refreshMarket();
  assignNumbers(save.squad);
  if (home) home.destroy();
  if (away) away.destroy();
  var fx = NET.friendly ? netFixture() : currentFixture();
  match.fixture = fx;
  var oppDef = fx.def || clubDefByName(fx.opp);
  rollWeather();
  if (fx.type === 'wc') {
    // World Cup: you take charge of the Meridia national team
    home = new Team(MERIDIA_DEF, 1, true);
    home.mentality = save.mentality;
    if (!save.wc.squad) { save.wc.squad = genClubSquad(79); assignNumbers(save.wc.squad); }
    home.build(save.wc.squad, MERIDIA_DEF.formation);
  } else {
    var hardyDef = save.kitColor ?
      Object.assign({}, HARDY_DEF, { color: save.kitColor, sock: save.kitColor }) : HARDY_DEF;
    home = new Team(hardyDef, 1, true);
    home.mentality = save.mentality;
    home.build(save.squad, save.formation);
  }
  applyMorale(home);
  oppDef = kitClashCheck(home.def, oppDef);
  away = new Team(oppDef, -1, false);
  resetMatchMaps();
  setTimeout(updateTacticChip, 0);
  away.tactic = clubTactic(oppDef.name);
  var oppSquad = fx.squad || genClubSquad(oppStrength(oppDef), usedNamesFromSquad());
  if (!fx.squad) awApplyStars(oppSquad, fx.opp);   // v2.36 the same named stars every time
  assignNumbers(oppSquad);
  away.build(oppSquad, oppDef.formation);
  away.squadData = oppSquad;
  teams = [home, away];
  paintCrowd(home.def.color, oppDef.color, home.name, away ? away.name : oppDef.name, home.short);
  // scoreboard
  el.sbHomeName.textContent = home.short;
  el.sbAwayName.textContent = away.short;
  el.sbHomeSwatch.style.background = 'center / contain no-repeat url('+clubArt(home.def).url+')';
  el.sbAwaySwatch.style.background = 'center / contain no-repeat url('+clubArt(away.def).url+')';
  el.scoreHome.textContent = '0';
  el.scoreAway.textContent = '0';
  controlledPlayer = null;
  pickControlledPlayer();
  netGuestSetup();
  setTimeout(setupObjectives, 0);   // v2.34 (the list is defined further down the file)
}

// live formation change: re-map current on-pitch players to new slots
function reassignSlots(team, formationName) {
  var slots = FORMATIONS[formationName];
  if (!slots || !team || team.players.length === 0) return;
  var pool = team.players.slice();
  var assigned = [];
  slots.forEach(function (slot) {
    var found = null;
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].role === slot.role) { found = pool[i]; break; }
    }
    if (!found && pool.length) found = pool[0];
    if (found) {
      pool.splice(pool.indexOf(found), 1);
      found.slot = slot;
      assigned.push(found);
    }
  });
  // leftover players (if fewer slots after send-offs) keep their old slot
}

// ---------- Referee ----------
var refMats = {
  kit: new THREE.MeshLambertMaterial({ color: 0x212121 }),
  shorts: new THREE.MeshLambertMaterial({ color: 0x212121 }),
  sock: new THREE.MeshLambertMaterial({ color: 0x212121 })
};
var referee = {
  pos: new THREE.Vector3(0, 0, 8),
  vel: new THREE.Vector3(),
  facing: new THREE.Vector3(1, 0, 0),
  runPhase: 0,
  human: makeHuman(refMats.kit, refMats.shorts, refMats.sock),
  humanArgs: [refMats.kit, refMats.shorts, refMats.sock],
  cardTimer: 0
};
scene.add(referee.human.group);
var cardMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.16, 0.24),
  new THREE.MeshBasicMaterial({ color: 0xfdd835, side: THREE.DoubleSide })
);
cardMesh.visible = false;
cardMesh.position.set(0.32, 2.15, 0);
referee.human.group.add(cardMesh);

function updateReferee(dt, frozen) {
  var r = referee;
  if (r.cardTimer > 0) {
    r.cardTimer -= dt;
    cardMesh.visible = true;
    if (r.cardTimer <= 0) cardMesh.visible = false;
  }
  var tx, tz;
  if (frozen && match.walkout) { tx = 0; tz = WALK_Z; if (r.pos.distanceTo(new THREE.Vector3(0, r.pos.y, WALK_Z)) < 1.3) r.facing.set(0, 0, 1); }
  else if (frozen && pendingRestart) { tx = pendingRestart.spot.x; tz = pendingRestart.spot.z; }
  else {
    tx = clamp(ball.pos.x + (0 - ball.pos.x) * 0.18 - 6, -HALF_L + 2, HALF_L - 2);
    tz = clamp(ball.pos.z + (0 - ball.pos.z) * 0.18 + 7, -HALF_W + 2, HALF_W - 2);
  }
  var d = new THREE.Vector3(tx - r.pos.x, 0, tz - r.pos.z);
  var dl = d.length();
  var sp = 0;
  if (dl > 1.2) {
    d.normalize();
    sp = Math.min(6.4, dl * 1.5);
    r.pos.addScaledVector(d, sp * dt);
    r.facing.lerp(d, clamp(6 * dt, 0, 1)).normalize();
  }
  r.runPhase += dt * (2 + sp * 3.5);
  animateHuman(r.human, sp, r.runPhase, false);
  if (r.cardTimer > 0) r.human.armR.rotation.x = -2.9;
  r.human.group.position.set(r.pos.x, 0, r.pos.z);
  r.human.group.rotation.y = Math.atan2(r.facing.x, r.facing.z);
}

// ---------- Controlled indicator ----------
var ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.63, 48),
  new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.03;
scene.add(ring);
var marker = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4),
  new THREE.MeshBasicMaterial({ color: 0xffd54f }));
marker.rotation.x = Math.PI;
scene.add(marker);
var controlledPlayer = null;
// v2.0 name tag over your player (name + stamina), like a TV game
var tagCanvas = document.createElement('canvas');
tagCanvas.width = 256; tagCanvas.height = 64;
var tagTex = new THREE.CanvasTexture(tagCanvas);
var nameTag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, depthTest: false, transparent: true }));
nameTag.scale.set(3.6, 0.9, 1);
nameTag.renderOrder = 10;
scene.add(nameTag);
var tagFor = null, tagStam = -1;
function updateNameTag() {
  var p = controlledPlayer;
  nameTag.visible = !!p && save.camera!==6 && match.state === 'play' && (save.camera || 0) !== 1;
  if (!p) return;
  nameTag.position.set(p.pos.x, 3.0, p.pos.z);
  var st = Math.round(p.stamina / 5);
  if (p === tagFor && st === tagStam) return;
  tagFor = p; tagStam = st;
  var g = tagCanvas.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = 'rgba(8,14,24,0.72)';
  g.beginPath(); g.roundRect ? g.roundRect(28, 6, 200, 40, 8) : g.rect(28, 6, 200, 40); g.fill();
  g.fillStyle = '#ffd54f'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(p.num + '  ' + p.name.toUpperCase(), 128, 22);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(48, 36, 160, 5);
  g.fillStyle = p.stamina > 40 ? '#7ed957' : '#ff7043'; g.fillRect(48, 36, 160 * p.stamina / 100, 5);
  tagTex.needsUpdate = true;
}

// ---------- Set-piece trajectory preview (penalties & free kicks) ----------
var AIM_MAX = 64;
var aimGeom = new THREE.BufferGeometry();
aimGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(AIM_MAX * 3), 3));
var aimLine = new THREE.Line(aimGeom, new THREE.LineDashedMaterial({
  color: 0xff1f1f, transparent: true, opacity: 0.95, dashSize: 0.6, gapSize: 0.35
}));
aimLine.frustumCulled = false;
aimLine.visible = false;
scene.add(aimLine);
var setPieceAim = null;      // {taker, spot} while a user penalty/free kick is being lined up

function updateAimLine() {
  var active = setPieceAim && ball.carrier === setPieceAim.taker &&
    dist2d(setPieceAim.taker.pos.x, setPieceAim.taker.pos.z, setPieceAim.spot.x, setPieceAim.spot.z) < 3.5;
  // while a free kick or penalty is being lined up, defenders may NOT touch the ball:
  // keep the restart protection alive so pressing and tackling stay suspended
  if (active) ball.restartProtect = Math.max(ball.restartProtect, 0.4);
  if (!active) {
    aimLine.visible = false;
    if (setPieceAim && ball.carrier !== setPieceAim.taker) setPieceAim = null;
    return;
  }
  var p = setPieceAim.taker;
  if (match.pk && match.pk.taker === p) { aimLine.visible = false; return; }   // v2.26 the target on the goal replaces the line
  var dir = inputDir();
  var charge = (chargingP === p) ? shotCharge : 0.2;
  // mirror doShot's math, minus the random error — this is the intended flight
  var goalX = p.team.attackDir * HALF_L;
  var aimZ = clamp((dir.lengthSq() > 0 ? dir.z : 0) * 3.2, -GOAL_W / 2 + 0.4, GOAL_W / 2 - 0.4);
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var d = to.length();
  var power = clamp((15 + d * 0.35 + p.data.shoot * 0.04) * (0.72 + 0.55 * charge), 12, 33);
  var lift = clamp(2.0 + d * 0.09 + charge * 1.6, 1.0, 7.0);
  var hmA = heightMod(p);
  if (hmA === 'low') { lift = clamp(lift * 0.3, 0.5, 1.5); power *= 1.12; }
  else if (hmA === 'high') { lift = clamp(lift * 1.9, 4.2, 8.5); power *= 0.85; }
  to.normalize();
  var px = ball.pos.x, py = Math.max(ball.pos.y, BALL_R), pz = ball.pos.z;
  var vx = to.x * power, vy = lift, vz = to.z * power;
  var arr = aimGeom.attributes.position.array;
  var n = 0, step = 0.05;
  for (var i = 0; i < AIM_MAX; i++) {
    arr[n * 3] = px; arr[n * 3 + 1] = py; arr[n * 3 + 2] = pz;
    n++;
    vy += GRAVITY * step;
    vx -= vx * 0.15 * step;
    vz -= vz * 0.15 * step;
    px += vx * step; py += vy * step; pz += vz * step;
    if (py < 0.05 || Math.abs(px) > HALF_L + 1.6) break;
  }
  aimGeom.attributes.position.needsUpdate = true;
  aimGeom.setDrawRange(0, n);
  aimLine.computeLineDistances();
  aimLine.visible = n > 1;
}

// ---------- Input ----------
var keys = {};
var justPressed = {};
window.addEventListener('keydown', function (e) {
  if (e.target && e.target.tagName === 'INPUT') return;   // typing a name, not playing
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
  if (!keys[e.code]) justPressed[e.code] = true;
  keys[e.code] = true;
  startAudio();
  hideStartOverlay();
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });

function inputDir() {
  if (touchDirActive) { var tv = touchDir.clone(); if (proCamOn()) { var adT = home.isUser ? home.attackDir : away.attackDir; tv.set(-tv.z * adT, 0, tv.x * adT); } return tv; }
  var x = 0, z = 0;
  if (keys['KeyW'] || keys['ArrowUp']) z -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) z += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) x -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) x += 1;
  var v = new THREE.Vector3(x, 0, z);
  if (v.lengthSq() > 0) v.normalize();
  if (proCamOn()) { var adI = home.isUser ? home.attackDir : away.attackDir; v.set(-v.z * adI, 0, v.x * adI); }   // up = toward their goal
  return v;
}

// ---------- Touch controls (FIFA-Mobile style) ----------
// ---- device choice (phone / computer): the hw_device cookie is shared across hardywu.com —
// chosen at sign-in, changeable in the pause menu. An explicit choice beats auto-detection.
var HW = {
  get device() { var m = document.cookie.match(/(?:^|; )hw_device=(phone|computer)/);
    return m ? m[1] : ((('ontouchstart' in window) || location.hash === '#touch') ? 'phone' : 'computer'); },
  set device(v) { var dom = location.hostname.endsWith('hardywu.com') ? ';domain=.hardywu.com' : '';
    document.cookie = 'hw_device=' + v + ';path=/;max-age=31536000;SameSite=Lax' + dom; applyDevice(); }
};
function applyDevice() {
  var d = HW.device;
  touchMode = (d === 'phone');
  document.body.classList.toggle('computer', d === 'computer');
  var ui = document.getElementById('touch-ui'); if (ui) ui.className = touchMode ? 'on' : '';
  [['devPhone', 'phone'], ['devComp', 'computer']].forEach(function (pair) {
    var b = document.getElementById(pair[0]); if (b) b.classList.toggle('on', d === pair[1]); });
}
var touchMode = (HW.device === 'phone');
var touchDir = new THREE.Vector3();
var touchDirActive = false;
(function () {
  var ui = document.getElementById('touch-ui');
  if (!ui) return;
  if (touchMode) ui.className = 'on';
  // buttons → synthetic keys (hold-to-charge works through keys[])
  var btns = ui.querySelectorAll('.tbtn');
  for (var i = 0; i < btns.length; i++) {
    (function (b) {
      var code = b.getAttribute('data-key');
      if (!code) return;
      b.addEventListener('touchstart', function (e) {
        e.preventDefault();
        startAudio(); hideStartOverlay();
        if (!keys[code]) justPressed[code] = true;
        keys[code] = true;
      }, { passive: false });
      var release = function (e) { e.preventDefault(); keys[code] = false; };
      b.addEventListener('touchend', release, { passive: false });
      b.addEventListener('touchcancel', release, { passive: false });
    })(btns[i]);
  }
  // floating joystick
  var zone = document.getElementById('joy-zone');
  var base = document.getElementById('joy-base');
  var stick = document.getElementById('joy-stick');
  var joyId = null, cx = 0, cy = 0;
  zone.addEventListener('touchstart', function (e) {
    e.preventDefault();
    startAudio(); hideStartOverlay();
    var t = e.changedTouches[0];
    joyId = t.identifier;
    cx = t.clientX; cy = t.clientY;
    base.style.display = 'block';
    base.style.left = cx + 'px';
    base.style.top = cy + 'px';
  }, { passive: false });
  zone.addEventListener('touchmove', function (e) {
    e.preventDefault();
    for (var j = 0; j < e.changedTouches.length; j++) {
      var t = e.changedTouches[j];
      if (t.identifier !== joyId) continue;
      var dx = t.clientX - cx, dy = t.clientY - cy;
      var len = Math.sqrt(dx * dx + dy * dy);
      var max = 52;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      stick.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      if (len > 12) {
        touchDir.set(dx, 0, dy).normalize();
        touchDirActive = true;
      } else {
        touchDirActive = false;
      }
    }
  }, { passive: false });
  var joyEnd = function (e) {
    for (var j = 0; j < e.changedTouches.length; j++) {
      if (e.changedTouches[j].identifier === joyId) {
        joyId = null;
        touchDirActive = false;
        base.style.display = 'none';
        stick.style.transform = 'translate(-50%, -50%)';
      }
    }
  };
  zone.addEventListener('touchend', joyEnd);
  zone.addEventListener('touchcancel', joyEnd);
})();
function updateTouchContext() {
  if (!touchMode) return;
  var attacking = (ball.carrier && ball.carrier.team === home) || (match.celebrate && match.celebrate.p && match.celebrate.p.team === home);
  var atk = document.getElementById('touch-attack');
  var def = document.getElementById('touch-defense');
  if (atk) atk.style.display = attacking ? 'block' : 'none';
  if (def) def.style.display = attacking ? 'none' : 'block';
}

// ---------- Gamepad (controller) support ----------
// Left stick move · A pass · B shoot (hold for power) · X skill · Y through
// RB slide · RT sprint · LB switch · Start continue
function vkey(code, on) {
  if (on && !keys[code]) { keys[code] = true; justPressed[code] = true; }
  else if (!on && keys[code]) { keys[code] = false; }
}
function pollGamepad() {
  var gps = (navigator.getGamepads && navigator.getGamepads()) || [];
  var g = null;
  for (var i = 0; i < gps.length; i++) if (gps[i] && gps[i].connected) { g = gps[i]; break; }
  if (!g) return;
  var ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  vkey('KeyA', ax < -0.35); vkey('KeyD', ax > 0.35);
  vkey('KeyW', ay < -0.35); vkey('KeyS', ay > 0.35);
  function btn(i2) { return !!(g.buttons[i2] && (g.buttons[i2].pressed || g.buttons[i2].value > 0.4)); }
  vkey('Space', btn(0));       // A — pass / throw / tackle
  vkey('KeyK', btn(1));        // B — shoot (hold to charge)
  vkey('KeyQ', btn(2));        // X — skill move
  vkey('KeyL', btn(3));        // Y — through ball
  vkey('KeyC', btn(4));        // LB — switch player
  vkey('KeyJ', btn(5));        // RB — sliding tackle
  vkey('ShiftLeft', btn(7));   // RT — sprint
  vkey('KeyE', btn(6));        // LT — finesse shot (with ball) / jockey (without)
  vkey('KeyX', btn(11));       // right stick click — team-mate press
  vkey('Digit6', btn(9));      // Start — continue
  var any = false;
  for (var b = 0; b < g.buttons.length; b++) if (btn(b)) { any = true; break; }
  if (any) { startAudio(); hideStartOverlay(); }
}

// ---------- Audio ----------
var AC = null, crowdGain = null, crowdExcite = 0;
function startAudio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    netWrapAC(AC);   // v2.37 so the sound can go to an online friend too
    var len = AC.sampleRate * 2;
    var buf = AC.createBuffer(1, len, AC.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.2;
    }
    var src = AC.createBufferSource();
    src.buffer = buf; src.loop = true;
    var lp = AC.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    crowdGain = AC.createGain();
    crowdGain.gain.value = 0.05;
    src.connect(lp); lp.connect(crowdGain); crowdGain.connect(AC.destination);
    src.start();
  } catch (e) {}
  crowdInit();
  voiceInit();
}
function whistle(n) {
  if (!AC) return;
  var t = AC.currentTime;
  for (var i = 0; i < n; i++) {
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'square'; o.frequency.value = 2200;
    g.gain.setValueAtTime(0.06, t + i * 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.25 + 0.18);
    o.connect(g); g.connect(AC.destination);
    o.start(t + i * 0.25); o.stop(t + i * 0.25 + 0.2);
  }
}
function kickSound(power) {
  if (!AC) return;
  var t = AC.currentTime;
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.09);
  g.gain.setValueAtTime(clamp(power / 28, 0.05, 0.3), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(g); g.connect(AC.destination);
  o.start(t); o.stop(t + 0.12);
}
var crowdSide = 'both';   // which fans are going wild: 'home', 'away' or 'both'
function exciteCrowd(a, side) { if (a >= crowdExcite || side) crowdSide = side || 'both'; crowdExcite = Math.max(crowdExcite, a); }
// ---- v2.3 real crowd: layered voices (murmur bed, cheer, ooh, groan, boo, applause) and a clap-and-drum chant ----
var CROWD = { buf: {}, out: null, bed: null, bedGain: null, chantGain: null, chantSrc: null, chantT: 18, chantOn: 0, lastReact: {} };
function crowdInit() {
  if (!AC || CROWD.out) return;
  CROWD.out = AC.createGain(); CROWD.out.gain.value = 0.9; CROWD.out.connect(AC.destination);
  ['murmur', 'chant', 'cheer', 'ooh', 'groan', 'applause', 'boo'].forEach(function (n) {
    fetch('audio/crowd/' + n + '.mp3').then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return AC.decodeAudioData(ab); })
      .then(function (b) {
        CROWD.buf[n] = b;
        if (n === 'murmur' || n === 'chant') {
          var src = AC.createBufferSource(); src.buffer = b; src.loop = true;
          var g = AC.createGain(); g.gain.value = 0;
          src.connect(g); g.connect(CROWD.out); src.start(0, Math.random() * b.duration * 0.8);
          if (n === 'murmur') { CROWD.bed = src; CROWD.bedGain = g; } else { CROWD.chantSrc = src; CROWD.chantGain = g; }
        }
      }).catch(function () {});
  });
}
function crowdReact(name, vol) {
  if (!AC || !CROWD.buf[name]) return;
  var now = AC.currentTime;
  if (CROWD.lastReact[name] && now - CROWD.lastReact[name] < 1.2) return;
  CROWD.lastReact[name] = now;
  var src = AC.createBufferSource(); src.buffer = CROWD.buf[name];
  src.playbackRate.value = 0.94 + Math.random() * 0.12;
  var g = AC.createGain(); g.gain.value = vol === undefined ? 1 : vol;
  src.connect(g); g.connect(CROWD.out); src.start();
  if (name === 'cheer' || name === 'groan') CROWD.chantOn = 0;   // a big moment stops the chant
}
function updateCrowdSound(dt) {
  if (!CROWD.bedGain) return;
  var playing = match.state === 'play';
  var t = AC.currentTime;
  CROWD.bedGain.gain.setTargetAtTime(0.32 + crowdExcite * 0.35 + (playing ? 0.06 : 0), t, 0.3);
  // now and then the home end starts clapping and chanting when it's quiet
  if (CROWD.chantGain) {
    if (CROWD.chantOn > 0) CROWD.chantOn -= dt;
    else if (playing) {
      CROWD.chantT -= dt;
      if (CROWD.chantT <= 0) { CROWD.chantOn = 10 + Math.random() * 8; CROWD.chantT = 30 + Math.random() * 30; }
    }
    CROWD.chantGain.gain.setTargetAtTime(CROWD.chantOn > 0 && crowdExcite < 0.5 ? 0.55 : 0, t, CROWD.chantOn > 0 ? 0.8 : 0.5);
  }
}

// ---------- HUD ----------
var el = {
  scoreHome: document.getElementById('score-home'),
  scoreAway: document.getElementById('score-away'),
  clock: document.getElementById('clock'),
  pName: document.getElementById('p-name'),
  pNum: document.getElementById('p-num'),
  pMeta: document.getElementById('p-meta'),
  stamina: document.getElementById('stamina'),
  message: document.getElementById('message'),
  submessage: document.getElementById('submessage'),
  controls: document.getElementById('controls'),
  startOverlay: document.getElementById('start-overlay'),
  startTitle: document.getElementById('start-title'),
  startSub: document.getElementById('start-sub'),
  leaguePanel: document.getElementById('league-panel'),
  leagueTable: document.getElementById('league-table'),
  leagueMd: document.getElementById('league-md'),
  sbHomeName: document.getElementById('sb-home-name'),
  sbAwayName: document.getElementById('sb-away-name'),
  sbHomeSwatch: document.getElementById('sb-home-swatch'),
  sbAwaySwatch: document.getElementById('sb-away-swatch'),
  menuPanel: document.getElementById('menu-panel'),
  menuBody: document.getElementById('menu-body'),
  menuBudget: document.getElementById('menu-budget'),
  menuTabs: document.getElementById('menu-tabs'),
  menuClose: document.getElementById('menu-close'),
  menuButton: document.getElementById('menu-button'),
  tableButton: document.getElementById('table-button'),
  power: document.getElementById('power'),
  simButton: document.getElementById('sim-button'),
  simOverlay: document.getElementById('sim-overlay'),
  simFill: document.getElementById('sim-fill'),
  minimap: document.getElementById('minimap'),
  commentary: document.getElementById('commentary'),
  statsPanel: document.getElementById('stats-panel')
};
var minimapCtx = el.minimap.getContext('2d');

// ---------- v2.2 RECORDED COMMENTARY ----------
// Two commentators recorded with free, commercial-use voice tools (Kokoro voices → Chatterbox acting):
// play-by-play + a co-commentator. Lines are short clips stitched live: "Okafor!" + "What a strike!"
// Files: audio/comm/<id>.mp3, list in audio/comm/manifest.json. Falls back to the browser voice if missing.
var VOICE = { state: 'off', cats: {}, names: {}, buf: {}, last: {}, out: null, playing: null, busyUntil: 0, pri: 0, queue: null };
function voiceInit() {
  if (VOICE.state !== 'off' || !AC) return;
  VOICE.state = 'loading';
  // broadcast colour: a touch of presence, low rumble cut, gentle compression
  var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
  var pk = AC.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3000; pk.gain.value = 3; pk.Q.value = 0.9;
  var comp = AC.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
  var g = AC.createGain(); g.gain.value = 1.0;
  hp.connect(pk); pk.connect(comp); comp.connect(g); g.connect(AC.destination);
  VOICE.out = hp;
  fetch('audio/comm/manifest.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (m) {
    VOICE.cats = m.cats || {};
    VOICE.names = m.names || {};
    VOICE.state = 'ready';
    // warm the most-used lines first, then everything else in the background
    var order = [];
    ['welcome', 'kickoff', 'goal', 'goaltail', 'shot', 'save', 'miss', 'wide', 'tackle', 'pass', 'trick', 'foul', 'conceded', 'filler'].forEach(function (c) { (VOICE.cats[c] || []).forEach(function (id) { order.push(id); }); });
    Object.keys(VOICE.cats).forEach(function (c) { VOICE.cats[c].forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); }); });
    Object.keys(VOICE.names).forEach(function (n) { VOICE.names[n].forEach(function (id) { order.push(id); }); });
    var i = 0;
    (function next() { if (i >= order.length) return; var id = order[i++]; voiceLoad(id).then(next, next); })();
    (function next2() { if (i >= order.length) return; var id = order[i++]; voiceLoad(id).then(next2, next2); })();
  }).catch(function () { VOICE.state = 'failed'; });
}
function voiceLoad(id) {
  if (VOICE.buf[id]) return Promise.resolve(VOICE.buf[id]);
  return fetch('audio/comm/' + id + '.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (ab) {
    return new Promise(function (res, rej) { AC.decodeAudioData(ab, function (b) { VOICE.buf[id] = b; res(b); }, rej); });
  });
}
// token → clip id: 'goal' (random take, never the same twice running), 'n:Okafor' (calm name), 'x:Okafor' (excited name)
function voicePick(tok) {
  if (tok.charAt(1) === ':') {
    var list = VOICE.names[tok.slice(2)];
    if (!list) return null;
    return tok.charAt(0) === 'x' ? (list[1] || list[0]) : list[0];
  }
  var c = VOICE.cats[tok];
  if (!c || !c.length) return null;
  var id, tries = 0;
  do { id = c[(Math.random() * c.length) | 0]; } while (c.length > 1 && id === VOICE.last[tok] && ++tries < 6);
  VOICE.last[tok] = id;
  return id;
}
// priority: 1 chatter (only when quiet), 2 big moment (cuts chatter), 3 goal / red card (cuts everything)
function voiceLine(tokens, priority) {
  if (!voiceEnabled || VOICE.state !== 'ready' || !AC) return false;
  priority = priority || 1;
  var now = AC.currentTime;
  var busy = now < VOICE.busyUntil;
  if (busy && priority <= VOICE.pri && priority < 3) {
    if (priority >= 2) VOICE.queue = { tokens: tokens, priority: priority, until: performance.now() / 1000 + 2.5 };
    return false;
  }
  var ids = tokens.map(voicePick).filter(Boolean);
  var missing = ids.filter(function (id) { return !VOICE.buf[id]; });
  if (missing.length) {
    missing.forEach(function (id) { voiceLoad(id).catch(function () {}); });
    if (priority >= 2) VOICE.queue = { tokens: tokens, priority: priority, until: performance.now() / 1000 + 3 };
    return false;
  }
  if (!ids.length) return false;
  if (busy && VOICE.playing) VOICE.playing.forEach(function (s) { try { s.stop(); } catch (e) {} });
  var t = now + 0.05, srcs = [];
  ids.forEach(function (id, k) {
    var s = AC.createBufferSource();
    s.buffer = VOICE.buf[id];
    s.playbackRate.value = 1.0;
    s.connect(VOICE.out);
    s.start(t);
    srcs.push(s);
    t += s.buffer.duration + (k < ids.length - 1 ? (id.indexOf('a_') === 0 || (ids[k + 1] || '').indexOf('a_') === 0 ? 0.35 : 0.06) : 0);
  });
  VOICE.playing = srcs;
  VOICE.busyUntil = t;
  VOICE.pri = priority;
  if (crowdGain) exciteCrowd(priority >= 3 ? 0.9 : 0);
  return true;
}
function voiceTick() {
  if (!VOICE.queue || !AC || VOICE.state !== 'ready' || AC.currentTime < VOICE.busyUntil) return;
  var q = VOICE.queue;
  if (performance.now() / 1000 > q.until) { VOICE.queue = null; return; }
  VOICE.queue = null;
  voiceLine(q.tokens, q.priority);      // re-queues itself if its clips are still downloading
}
// the co-commentator chips in sometimes
function anaTok(kind) { return Math.random() < 0.45 ? ['a_' + kind] : []; }

// ---------- Play-by-play commentary (text + voice) ----------
// The commentator SPEAKS through the browser's built-in text-to-speech.
var voiceEnabled = !(save && save.voiceOff);
var commVoice = null;
var analystVoice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  var vs = speechSynthesis.getVoices();
  if (!vs || !vs.length) return;
  var en = [];
  for (var i = 0; i < vs.length; i++) {
    if (/en[-_]GB/i.test(vs[i].lang)) en.push(vs[i]);
  }
  for (var j = 0; j < vs.length; j++) {
    if (/^en/i.test(vs[j].lang) && en.indexOf(vs[j]) < 0) en.push(vs[j]);
  }
  if (!en.length) en = vs.slice();
  commVoice = en[0];
  analystVoice = en.length > 1 ? en[1] : en[0];   // the co-commentator
}
if (window.speechSynthesis) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
var lastComment = '';
var commentTimer = 0;
var lastMinorAt = -99;
// priority: 1 = chatter (skipped if busy), 2 = big moment, 3 = GOAL (interrupts)
// emotional register → voice prosody (rate / pitch / volume)
var EMOTIONS = {
  analyst:  { rate: 0.97, pitch: 0.78, vol: 0.95 },
  calm:     { rate: 1.0,  pitch: 0.95, vol: 0.85 },
  build:    { rate: 1.12, pitch: 1.05, vol: 0.95 },
  tense:    { rate: 1.02, pitch: 1.12, vol: 0.95 },
  excited:  { rate: 1.26, pitch: 1.3,  vol: 1 },
  euphoric: { rate: 1.32, pitch: 1.45, vol: 1 },
  drama:    { rate: 0.96, pitch: 1.15, vol: 1 },
  sad:      { rate: 0.88, pitch: 0.8,  vol: 0.9 }
};
function mkUtter(text, emo) {
  var p = EMOTIONS[emo] || EMOTIONS.build;
  var u = new SpeechSynthesisUtterance(text);
  var v = (emo === 'analyst') ? (analystVoice || commVoice) : commVoice;
  if (v) u.voice = v;
  // tiny human variance so no two calls sound identical
  u.rate = p.rate + rand(-0.04, 0.04);
  u.pitch = p.pitch + rand(-0.05, 0.05);
  u.volume = p.vol;
  return u;
}
// speak a sequence of phrases, each with its own emotion (natural pauses between)
function sayParts(parts, priority, vo) {
  if (!parts || !parts.length) return;
  priority = priority || 1;
  var full = parts.map(function (p) { return p.t; }).join(' ');
  if (!full || full === lastComment) return;
  var now = performance.now() / 1000;
  if (priority === 1 && now - lastMinorAt < 4.5) return;
  if (priority === 1) lastMinorAt = now;
  lastComment = full;
  el.commentary.textContent = '\ud83c\udf99 ' + full;
  el.commentary.style.opacity = 1;
  commentTimer = Math.max(2.6, full.length * 0.07);
  if (!voiceEnabled) return;
  // recorded commentators first; the robotic browser voice only if the recordings could not load
  if (VOICE.state === 'off' || VOICE.state === 'loading') {     // sound not started yet: say it as soon as it is
    if (vo && vo.length && priority >= 2) VOICE.queue = { tokens: vo, priority: priority, until: performance.now() / 1000 + 12 };
    return;
  }
  if (VOICE.state === 'ready') { if (vo && vo.length) voiceLine(vo, priority); return; }
  if (window.speechSynthesis) {
    try {
      if (priority >= 3) speechSynthesis.cancel();
      else if (speechSynthesis.speaking || speechSynthesis.pending) {
        if (priority === 1) return;
        speechSynthesis.cancel();
      }
      parts.forEach(function (p) { speechSynthesis.speak(mkUtter(p.t, p.e)); });
    } catch (e) {}
  }
}
function say(text, priority, emotion, vo) {
  if (emotion === true) emotion = 'excited';
  sayParts([{ t: text, e: emotion || 'calm' }], priority, vo);
}
function pickT(arr) { return arr[(Math.random() * arr.length) | 0]; }
// the co-commentator weighs in after big moments
var COLOR_LINES = {
  goalFor: ['Take nothing away from that finish — emphatic.', 'The movement in the box was superb, you know.', 'That is what he is in the team for.', 'Great goal. No keeper in the world saves that.'],
  goalAgainst: ['For me, the defending just was not good enough.', 'Somebody has to pick up that runner.', 'You simply cannot switch off at this level.', 'The manager will not be happy with that one.'],
  save: ['Great positioning from the keeper — strong hands.', 'He made himself big. Textbook.', 'The striker will feel he should have scored, mind.'],
  red: ['Reckless. You just cannot make that challenge.', 'No arguments. He had to go.', 'A moment of madness, and his team pay the price.'],
  miss: ['He had the whole goal to aim at.', 'On another day that flies in.', 'The composure just deserted him there.'],
  penalty: ['Clear penalty for me. No doubt about it.', 'The defender got it all wrong there.', 'Brave from the referee, but the right call.']
};
function colorPart(kind) {
  var lines = COLOR_LINES[kind];
  if (!lines || Math.random() > 0.6) return null;
  return { t: pickT(lines), e: 'analyst' };
}
// generic flavor kinds kept for simple events
var COMMENT_LINES = {
  post: ['Ohhhh! Off the woodwork!', 'The frame of the goal rescues them!', 'He has rattled the post — inches away!'],
  kickoff: ['And we are underway!', 'The referee gets us started!', 'Here we go then!'],
  chance: ['A sight of goal here...', 'Shooting chance!', 'Space opens up...']
};
function commentate(kind) {
  var lines = COMMENT_LINES[kind];
  var vk = kind === 'kickoff' && match.half === 2 ? 'kickoff2' : kind;
  if (lines) say(pickT(lines), kind === 'post' || kind === 'kickoff' ? 2 : 1, kind === 'post' ? 'excited' : 'build', [vk]);
}
// named play-by-play helpers
function sayPass(a, b) {
  say(pickT([
    a + '... finds ' + b + '.',
    a + ' slides it into ' + b + '.',
    'Nice ball from ' + a + ' to ' + b + '.',
    a + ' picks out ' + b + '.'
  ]), 1, false, Math.random() < 0.5 ? ['n:' + a, 'n:' + b] : ['pass', 'n:' + b]);
}
function sayShot(name, far) {
  say(far ? pickT([name + ' tries his luck from range...', 'Ambitious from ' + name + '...', name + ' lets fly from distance...'])
          : pickT([name + ' shoots!', name + ' pulls the trigger!', 'Strike from ' + name + '!']), 2, far ? 'build' : 'excited',
      far ? ['n:' + name, 'longshot'] : (Math.random() < 0.6 ? ['x:' + name, 'shot'] : ['shot']));
}
function saySave(keeper) {
  crowdReact('ooh', 0.9);
  var parts = [{ t: pickT(['Kept out! ' + keeper + ' with the save!', 'What a stop by ' + keeper + '!', keeper + ' says no!', 'Ohhh, brilliant from ' + keeper + ' in goal!']), e: 'excited' }];
  var col = colorPart('save');
  if (col) parts.push(col);
  sayParts(parts, 2, ['save'].concat(Math.random() < 0.5 ? ['x:' + keeper] : [], col ? ['a_save'] : []));
}
function sayGoal(scorerObjName, team, scoringTeam) {
  var scorer = scorerObjName;
  var scoreline = home.short + ' ' + home.score + ', ' + away.short + ' ' + away.score + '.';
  var userScored = scoringTeam === home;
  crowdReact(userScored ? 'cheer' : 'groan', 1);
  var late = match.half === 2 && match.clock > HALF_REAL_SECONDS * 0.78;
  var diff = home.score - away.score;
  var nGoals = (match.scorerCounts && scorer) ? match.scorerCounts[scorer] || 0 : 0;
  if (userScored) {
    var burst = pickT(['GOOOOAL!', 'GOAL! GOAL! GOAL!', 'IT IS IN!', 'GOOOAL! WHAT A MOMENT!']);
    var line;
    if (nGoals >= 3) line = 'HAT-TRICK! A HAT-TRICK FOR ' + scorer + '! Sensational!';
    else if (late && diff === 1) line = 'UNBELIEVABLE! A late, late winner from ' + (scorer || team) + '!';
    else if (diff === 0) line = (scorer || team) + ' with the equaliser! Game on!';
    else if (nGoals === 2) line = scorer + ' again! His second of the match!';
    else line = scorer ? scorer + ' for ' + team + '! Magnificent!' : team + ' score!';
    var parts = [
      { t: burst, e: 'euphoric' },
      { t: line, e: 'euphoric' },
      { t: scoreline, e: 'excited' }
    ];
    var col = colorPart('goalFor');
    if (col) parts.push(col);
    var special = nGoals >= 3 ? 'hattrick' : (late && diff === 1) ? 'winner' : diff === 0 ? 'equaliser' : nGoals === 2 ? 'second' :
      (/hardy/i.test(home.name) && Math.random() < 0.4 ? 'hardygoal' : 'goaltail');
    sayParts(parts, 3, ['goal'].concat(scorer ? ['x:' + scorer] : [], [special], col ? ['a_goalfor'] : []));
  } else {
    var parts2 = [
      { t: pickT(['Ohh no...', 'Oh dear...', 'And that is a blow.']), e: 'sad' },
      { t: (scorer ? scorer + ' scores for ' + team + '.' : team + ' score.'), e: 'sad' },
      { t: scoreline, e: 'calm' }
    ];
    var col2 = colorPart('goalAgainst');
    if (col2) parts2.push(col2);
    sayParts(parts2, 3, ['conceded'].concat(scorer ? ['n:' + scorer] : [], col2 ? ['a_goalagainst'] : []));
  }
}
function sayTackle(name, slide) {
  say(slide ? pickT([name + ' flies in — wins it clean!', 'Sliding challenge from ' + name + ' — superb!'])
            : pickT([name + ' wins it back.', 'Good strength from ' + name + '.', name + ' steps in and takes it.']), 1, false,
      slide ? ['slide', 'n:' + name] : ['n:' + name, 'tackle']);
}
function sayTrick(name) {
  say(pickT(['Ohh, lovely feet from ' + name + '!', name + ' dances past his man!', 'Beautiful skill by ' + name + '!']), 2, 'excited',
    Math.random() < 0.5 ? ['x:' + name, 'trick'] : ['trick']);
}
function sayFoul(name, card, fromBehind, team) {
  if (team && team !== home) crowdReact('boo', card ? 0.95 : 0.6);
  if (card === 'red') {
    var rparts = [
      { t: fromBehind ? 'Straight through the back of him! That is horrible!' : 'Oh, this looks bad...', e: 'drama' },
      { t: 'He is OFF! ' + name + ' sees red!', e: 'excited' }
    ];
    var rcol = colorPart('red');
    if (rcol) rparts.push(rcol);
    sayParts(rparts, 3, ['red', 'n:' + name].concat(rcol ? ['a_red'] : []));
  }
  else if (card === 'yellow') say(name + ' goes into the book.', 2, 'drama', ['n:' + name, 'yellow']);
  else say(pickT([name + ' catches his man — free kick.', 'The referee blows. Foul by ' + name + '.']), 2, 'build', ['foul']);
}
function sayOffside(name) {
  say(pickT(['The flag is up against ' + name + '!', name + ' strayed offside.', 'Caught beyond the line — ' + name + ' offside.']), 2, false, ['offside']);
}
function saySub(inN, outN) {
  say('Substitution: ' + inN + ' comes on for ' + outN + '.', 2, false, ['sub', 'n:' + inN]);
}
var fillerTimer = rand(12, 20);
function updateFiller(dt) {
  if (match.state !== 'play' || trainingMode) return;
  fillerTimer -= dt;
  if (fillerTimer > 0) return;
  fillerTimer = rand(14, 24);
  if (!ball.carrier) return;
  var c = ball.carrier;
  var lateGame = match.half === 2 && match.clock > HALF_REAL_SECONDS * 0.7;
  var diff2 = home.score - away.score;
  var pool;
  if (lateGame && diff2 < 0) pool = [
    home.name + ' are chasing it now — time is running out.',
    'They need something special, and they need it soon.',
    c.name + ' on the ball... ' + home.name + ' throwing bodies forward.'
  ];
  else if (lateGame && diff2 > 0) pool = [
    home.name + ' seeing this out very professionally.',
    c.name + ' keeps it moving. Smart game management.',
    'The clock is their friend now.'
  ];
  else if (match.clock < HALF_REAL_SECONDS * 0.15 && match.half === 1) pool = [
    'Early stages here at Meridian Park.',
    'Both sides still feeling each other out.',
    c.name + ' on the ball, probing for an opening.'
  ];
  else pool = [
    c.name + ' in possession for ' + c.team.name + '.',
    c.team.name + ' patient in the build-up. ' + c.name + ' on the ball.',
    c.name + ' looks up, weighing his options.',
    'Still ' + home.short + ' ' + home.score + ', ' + away.short + ' ' + away.score + '. ' + c.name + ' carries it forward.',
    'Good tempo to this match.',
    c.name + ' switches the point of attack.'
  ];
  var vf = (lateGame && diff2 < 0) ? ['chasing'] : (lateGame && diff2 > 0) ? ['protect'] :
    (match.clock < HALF_REAL_SECONDS * 0.15 && match.half === 1) ? ['early'] : ['n:' + c.name, 'filler'];
  say(pickT(pool), 1, 'calm', vf);
}
function updateCommentary(dt) {
  updateFiller(dt);
  voiceTick();
  if (commentTimer > 0) {
    commentTimer -= dt;
    if (commentTimer <= 0) el.commentary.style.opacity = 0;
  }
}

// ---------- Instant replay (last ~2s before a goal, slow motion) ----------
var replayBuf = [];
var REPLAY_KEEP = 150;
// v2.8 back to a normal standing body: stop celebration clips (dance/arms folded loop forever), clear held poses
function resetPose(p) {
  var h = p.human;
  if (h && h.clip) { try { h.clip.a.setEffectiveWeight(0).stop(); } catch (e) {} h.clip = null; }
  p.anim = null;
  if (h) animateHuman(h, 0, 0, false);
  if (p.mesh) { p.mesh.rotation.z = 0; p.mesh.rotation.x = 0; p.mesh.rotation.order = 'XYZ'; p.mesh.position.y = 0; }
}
function recordReplayFrame() {
  var f = { b: [ball.pos.x, ball.pos.y, ball.pos.z], p: [] };
  allPlayers().forEach(function (pl) {
    f.p.push([pl.pos.x, pl.pos.z, pl.mesh.rotation.y, pl.vel.length()]);
  });
  replayBuf.push(f);
  if (replayBuf.length > REPLAY_KEEP) replayBuf.shift();
}
function startReplay() {
  if (replayBuf.length < 30) return;
  match.replay = { frames: replayBuf.slice(-120), i: 0, angle: (Math.random() * 3) | 0 };
  allPlayers().forEach(resetPose);
  el.commentary.textContent = '▶ REPLAY';
  el.commentary.style.opacity = 1;
  commentTimer = 3.5;
}
// v2.28 MATCH HIGHLIGHTS: at full time, every goal of the match again (button or G)
function startHighlights() {
  if (!match.highlights || !match.highlights.length || match.hl) return;
  match.hl = { i: 0 };
  hideStatsPanel();
  playHighlight();
}
function playHighlight() {
  var h = match.highlights[match.hl.i];
  match.replay = { frames: h.frames, i: 0, angle: match.hl.i % 3 };
  allPlayers().forEach(resetPose);
  showMessage('▶ ' + (match.hl.i + 1) + ' / ' + match.highlights.length + '  ·  ' + h.who.toUpperCase() + ' ' + h.min, h.team + ' — ' + h.score, 3);
  el.commentary.textContent = '▶ HIGHLIGHTS'; el.commentary.style.opacity = 1; commentTimer = 3.5;
  exciteCrowd(0.4);
}
function updateHighlights() {
  if (!match.hl || match.replay) return;
  match.hl.i++;
  if (match.hl.i < match.highlights.length) { playHighlight(); return; }
  match.hl = null;
  allPlayers().forEach(function (p) { p.mesh.position.set(p.pos.x, 0, p.pos.z); });
  if (match.state === 'fulltime') renderStatsPanel('FULL TIME');
}
function updateReplay() {
  var r = match.replay;
  if (!r) return false;
  var f = r.frames[Math.floor(r.i)];
  if (!f) { match.replay = null; return false; }
  var ps = allPlayers();
  for (var i = 0; i < ps.length && i < f.p.length; i++) {
    ps[i].mesh.position.set(f.p[i][0], 0, f.p[i][1]);
    ps[i].mesh.rotation.y = f.p[i][2];
    // run/jog/stand again in the replay instead of frozen in a celebration pose
    var spd = f.p[i][3] || 0;
    ps[i].replayPhase = (ps[i].replayPhase || 0) + 0.55 / 60 * (2 + spd * 3.6);
    animateHuman(ps[i].human, spd, ps[i].replayPhase, false);
  }
  ballMesh.position.set(f.b[0], f.b[1], f.b[2]);
  r.i += 0.55;                                   // slow motion
  if (r.i >= r.frames.length) {
    match.replay = null;
    return false;
  }
  return true;
}

// ---------- Minimap radar ----------
function cssColor(hex) { return '#' + hex.toString(16).padStart(6, '0'); }
function updateMinimap() {
  if (!teams.length) return;
  var c = minimapCtx, W = 210, H = 136;
  c.clearRect(0, 0, W, H);
  c.fillStyle = 'rgba(18,48,22,.92)';
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,255,255,.4)';
  c.lineWidth = 1;
  c.strokeRect(4, 4, W - 8, H - 8);
  c.beginPath(); c.moveTo(W / 2, 4); c.lineTo(W / 2, H - 4); c.stroke();
  c.beginPath(); c.arc(W / 2, H / 2, 10, 0, Math.PI * 2); c.stroke();
  function mx(x) { return 5 + (x + HALF_L) * (W - 10) / FIELD_L; }
  function mz(z) { return 5 + (z + HALF_W) * (H - 10) / FIELD_W; }
  teams.forEach(function (t) {
    c.fillStyle = cssColor(t.def.color);
    t.players.forEach(function (p) {
      c.beginPath();
      c.arc(mx(p.pos.x), mz(p.pos.z), 2.4, 0, Math.PI * 2);
      c.fill();
    });
  });
  if (controlledPlayer) {
    c.strokeStyle = '#ffd54f';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(mx(controlledPlayer.pos.x), mz(controlledPlayer.pos.z), 4, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(mx(ball.pos.x), mz(ball.pos.z), 2, 0, Math.PI * 2);
  c.fill();
}
var msgTimer = 0;
function showMessage(mainHTML, sub, seconds) {
  el.message.innerHTML = mainHTML;
  el.submessage.textContent = sub || '';
  el.message.style.opacity = 1;
  el.submessage.style.opacity = sub ? 1 : 0;
  msgTimer = seconds || 2;
}
function cardChip(color) { return '<span class="chip" style="background:' + color + '"></span>'; }
function hideStartOverlay() {
  if (el.startOverlay.style.display !== 'none') {
    el.startOverlay.style.display = 'none'; document.body.classList.remove('fixture');
    whistle(1);
    setTimeout(function () {
      if (!trainingMode && !match.walkoutDone && match.half === 1 && home.score + away.score === 0 && (match.state === 'freeze' || match.state === 'play') && !match.shootout) startWalkout();
    }, 0);
  }
}
el.startOverlay.addEventListener('click', function (event) {
  if (event.target.closest('a')) return;
  startAudio();
  hideStartOverlay();
});

// ---------- Leagues, cup & world simulation ----------
function pts(row) { return row.W * 3 + row.D; }
function recordResultIn(table, a, b, ga, gb) {
  var A = table[a], B = table[b];
  if (!A || !B) return;
  awSimFromTable(table, a, b, ga, gb);   // v2.36
  A.P++; B.P++; A.GF += ga; A.GA += gb; B.GF += gb; B.GA += ga;
  if (ga > gb) { A.W++; B.L++; A.form.push('W'); B.form.push('L'); }
  else if (gb > ga) { B.W++; A.L++; B.form.push('W'); A.form.push('L'); }
  else { A.D++; B.D++; A.form.push('D'); B.form.push('D'); }
  if (A.form.length > 5) A.form.shift();
  if (B.form.length > 5) B.form.shift();
}
function strengthOf(name) {
  if (DOMESTIC[name]) return DOMESTIC[name].strength;
  for (var i = 0; i < FOREIGN_LEAGUES.length; i++) {
    var c = FOREIGN_LEAGUES[i].clubs.filter(function (x) { return x.name === name; })[0];
    if (c) return c.str;
  }
  return 68;
}
function simGoalsBetween(sa, sb) {
  var exp = 1.35 * Math.pow(sa / sb, 3);
  var g = 0, pr = clamp(exp * 0.5, 0.05, 0.9);
  while (Math.random() < pr && g < 6) { g++; pr *= 0.5; }
  return g;
}
function simRound(table, names, excludeA, excludeB) {
  var pool = shuffled(names.filter(function (n) { return n !== excludeA && n !== excludeB; }));
  for (var k = 0; k + 1 < pool.length; k += 2) {
    var a = pool[k], b = pool[k + 1];
    recordResultIn(table, a, b, simGoalsBetween(strengthOf(a), strengthOf(b)), simGoalsBetween(strengthOf(b), strengthOf(a)));
  }
}
// after each of the user's league matches, the rest of the world plays too
function simulateWorldRound(oppName) {
  var ownKey = ownDivisionKey();
  var otherKey = ownKey === 'd1' ? 'd2' : 'd1';
  simRound(save.tables[ownKey], save.divisions[ownKey], HARDY_DEF.name, oppName);
  simRound(save.tables[otherKey], save.divisions[otherKey]);
  FOREIGN_LEAGUES.forEach(function (L) {
    simRound(save.tables[L.key], L.clubs.map(function (c) { return c.name; }));
  });
}
function sortedTableOf(tableKey, names) {
  var rows = names.map(function (n) { return { name: n, r: save.tables[tableKey][n] }; })
    .filter(function (x) { return x.r; });
  rows.sort(function (a, b) {
    var pa = pts(a.r), pb = pts(b.r);
    if (pb !== pa) return pb - pa;
    var gda = a.r.GF - a.r.GA, gdb = b.r.GF - b.r.GA;
    if (gdb !== gda) return gdb - gda;
    return b.r.GF - a.r.GF;
  });
  return rows;
}
var leagueView = 'own';
function leagueViewTabs() {
  var tabs = [
    { id: 'own', label: save.division === 1 ? 'DIV 1' : 'DIV 2' },
    { id: 'other', label: save.division === 1 ? 'DIV 2' : 'DIV 1' },
    { id: 'cup', label: 'CUP' }
  ];
  FOREIGN_LEAGUES.forEach(function (L, i) { tabs.push({ id: 'f' + i, label: L.name.split(' (')[0].toUpperCase() }); });
  return tabs;
}
function formDots(form) {
  var out = '';
  (form || []).forEach(function (f) {
    var c = f === 'W' ? '#66bb6a' : f === 'D' ? '#90a4ae' : '#ef5350';
    out += '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + c + ';margin-left:3px"></span>';
  });
  return out || '<span style="color:#546e7a">—</span>';
}
function renderLeagueTable() {
  var tabsHtml = '<div style="display:flex;gap:6px;justify-content:center;margin-bottom:12px;flex-wrap:wrap">';
  leagueViewTabs().forEach(function (t) {
    tabsHtml += '<span class="btn' + (leagueView === t.id ? ' selected' : '') + '" data-lview="' + t.id + '" style="pointer-events:auto">' + t.label + '</span>';
  });
  tabsHtml += '</div>';

  var html = tabsHtml;
  if (leagueView === 'cup') {
    html += renderCupView();
  } else {
    var tableKey, names, title, zones;
    if (leagueView === 'own') {
      tableKey = ownDivisionKey(); names = save.divisions[tableKey];
      title = ownDivisionName();
      zones = tableKey === 'd1' ? { champ: 1, cup: 8, releg: 3 } : { promo: 3, releg: 0 };
    } else if (leagueView === 'other') {
      tableKey = ownDivisionKey() === 'd1' ? 'd2' : 'd1'; names = save.divisions[tableKey];
      title = tableKey === 'd1' ? 'Meridian League' : 'Meridian League 2';
      zones = tableKey === 'd1' ? { champ: 1, cup: 8, releg: 3 } : { promo: 3, releg: 0 };
    } else {
      var L = FOREIGN_LEAGUES[parseInt(leagueView.slice(1), 10)];
      tableKey = L.key; names = L.clubs.map(function (c) { return c.name; });
      title = L.name;
      zones = { champ: 1 };
    }
    var rows = sortedTableOf(tableKey, names);
    html += '<div style="text-align:center;color:#ffd54f;font-weight:700;letter-spacing:1px;margin-bottom:8px">' + title + '</div>';
    html += '<table><tr><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th style="text-align:left">Form</th></tr>';
    rows.forEach(function (row, i) {
      var r = row.r, gd = r.GF - r.GA;
      var zone = '';
      if (zones.champ && i < zones.champ) zone = 'border-left:3px solid #ffd54f;';
      else if (zones.cup && i < zones.cup) zone = 'border-left:3px solid #4dd0e1;';
      else if (zones.promo && i < zones.promo) zone = 'border-left:3px solid #66bb6a;';
      else if (zones.releg && i >= rows.length - zones.releg) zone = 'border-left:3px solid #ef5350;';
      html += '<tr' + (row.name === HARDY_DEF.name ? ' class="me"' : '') + '>' +
        '<td class="club" style="' + zone + '">' + (i + 1) + '. ' + row.name + '</td>' +
        '<td>' + r.P + '</td><td>' + r.W + '</td><td>' + r.D + '</td><td>' + r.L + '</td>' +
        '<td>' + r.GF + '</td><td>' + r.GA + '</td><td>' + (gd > 0 ? '+' + gd : gd) + '</td>' +
        '<td class="pts">' + pts(r) + '</td><td style="text-align:left">' + formDots(r.form) + '</td></tr>';
    });
    html += '</table>';
    if (leagueView === 'own' || leagueView === 'other') {
      html += '<div style="color:#78909c;font-size:11px;margin-top:8px;text-align:center">' +
        (tableKey === 'd1' ? '<span style="color:#ffd54f">▎</span> champions &nbsp; <span style="color:#4dd0e1">▎</span> Champions Cup (top 8) &nbsp; <span style="color:#ef5350">▎</span> relegated (bottom 3)' :
          '<span style="color:#66bb6a">▎</span> promoted (top 3)') + '</div>';
    }
  }
  el.leagueTable.innerHTML = html;
  el.leagueMd.textContent = 'Season ' + save.season + ' — ' + ownDivisionName() + ' — after matchday ' + save.md + ' of ' + SEASON_MDS;
}
function renderCupView() {
  var c = save.cup;
  var html = '<div style="text-align:center;color:#ffd54f;font-weight:700;letter-spacing:1px;margin-bottom:8px">' + CUP_NAME + '</div>';
  if (!c) {
    return html + '<div class="hint" style="line-height:1.8">Like the real Champions League, the cup is played <b>after the league season</b> (all ' + SEASON_MDS + ' matchdays).<br>' +
      '32 clubs — the <b>top 8 of the Meridian League</b> + the top 8 from Azuria, Valdorra and Norland — are drawn into <b>8 groups of 4</b>.<br>' +
      'The top 2 of every group (16 clubs) reach the Round of 16, then knockout to the final. Division 2 clubs cannot qualify.<br>' +
      (save.lastCupWinner ? 'Holders: <b style="color:#ffd54f">' + save.lastCupWinner + '</b>' : '') + '</div>';
  }
  if (c.stage === 'groups' && !c.done) {
    html += '<div style="text-align:center;color:#90a4ae;font-size:13px;margin-bottom:10px">Group stage — match ' + Math.min(3, c.groupRound + 1) + ' of 3' +
      (c.hardyIn ? ' · <span style="color:#66bb6a;font-weight:700">' + HARDY_DEF.name + ' in Group ' + String.fromCharCode(65 + c.hardyGroup) + '</span>' : '') + '</div>';
    html += '<div style="columns:2;gap:20px;font-size:12px;line-height:1.7">';
    c.groups.forEach(function (g, gi) {
      html += '<div style="break-inside:avoid;margin-bottom:10px"><b style="color:' + (gi === c.hardyGroup ? '#ffd54f' : '#90a4ae') + '">GROUP ' + String.fromCharCode(65 + gi) + '</b>';
      groupStandings(gi).forEach(function (row, ri) {
        var nm = row.name === HARDY_DEF.name ? '<b style="color:#ffd54f">' + row.name + '</b>' : row.name;
        html += '<div style="color:' + (ri < 2 ? '#e0f2f1' : '#607d8b') + '">' + nm + ' — ' + pts(row.r) + ' pts (' + (row.r.GF - row.r.GA > 0 ? '+' : '') + (row.r.GF - row.r.GA) + ')</div>';
      });
      html += '</div>';
    });
    html += '</div><div class="hint" style="margin-top:6px">top 2 of each group (16 clubs) advance to the Round of 16</div>';
    return html;
  }
  html += '<div style="text-align:center;color:#78909c;font-size:12px;margin-bottom:6px">Knockout stage — the 16 group survivors</div>';
  var stage = c.done ? '🏆 Winners: ' + c.winner : (CUP_ROUND_NAMES[c.round] || 'Complete') + ' up next';
  var hardyNote = c.qualified && c.qualified.indexOf(HARDY_DEF.name) < 0 ?
    ' — <span style="color:#ef5350">' + HARDY_DEF.name + ' did not qualify this season</span>' :
    (c.hardyIn ? ' — <span style="color:#66bb6a;font-weight:700">' + HARDY_DEF.name + ' still in it!</span>' : ' — <span style="color:#ef5350">' + HARDY_DEF.name + ' are out</span>');
  html += '<div style="text-align:center;color:#90a4ae;font-size:13px;margin-bottom:10px">' + stage + hardyNote + '</div>';
  html += '<div style="columns:2;font-size:13px;line-height:1.9">';
  c.alive.forEach(function (n) {
    var foreign = !DOMESTIC[n];
    html += '<div style="break-inside:avoid">' + (n === HARDY_DEF.name ? '<b style="color:#ffd54f">' + n + '</b>' :
      (foreign ? '<span style="color:#80cbc4">' + n + '</span>' : n)) + '</div>';
  });
  html += '</div><div class="hint" style="margin-top:8px">' + c.alive.length + ' clubs remain · <span style="color:#80cbc4">teal = foreign club</span> · win the final for ' + fmtM(12) + '</div>';
  return html;
}
el.leagueTable.addEventListener('click', function (e) {
  var v = e.target.getAttribute && e.target.getAttribute('data-lview');
  if (v) { leagueView = v; renderLeagueTable(); }
});
function toggleLeaguePanel(show) {
  var vis = el.leaguePanel.style.display === 'block';
  var want = (show === undefined) ? !vis : show;
  if (want) renderLeagueTable();
  el.leaguePanel.style.display = want ? 'block' : 'none';
}

// ---------- Team menu (mouse-driven) ----------
var menuOpen = false;
var menuTab = 'squad';
var menuAutoPaused = false;

// One vector master for the fixture, score bug and embroidered kit patch.
function clubArt(def) {
  var key = def.name + def.short + ':' + def.color;
  var cache = clubArt.cache || (clubArt.cache = new Map());
  if (cache.has(key)) return cache.get(key);
  var c = document.createElement('canvas');
  c.width=480; c.height=540;
  var ctx=c.getContext('2d');
  ctx.scale(3,3);
  var navy='#071931', ivory='#fff8e9', kit='#'+new THREE.Color(def.color).getHexString();
  var metal=ctx.createLinearGradient(0,12,118,165);
  ['#b77b31','#fff2ac','#db9c42','#ffe7a0','#bf8834'].forEach(function(v,i){metal.addColorStop(i/4,v);});
  var hash=nameHash(def.name), code=def.short;
  var motif={HFC:'lion',VUL:'forge',POR:'ship',ATL:'peaks',KES:'falcon',NOR:'gate',RAV:'raven',
    ARG:'star',SOL:'sun',EMB:'flame',COR:'sail',THO:'rose',HIG:'spire',MEA:'leaf',SAL:'wave',BEA:'light'}[code] ||
    ['gate','ship','peaks','falcon','rose','forge','sun','star','flame','sail','spire','raven','light','wave','leaf'][hash%15];
  var round=/^(ship|sun|rose|wave|light)$/.test(motif);
  var shape=round?'M80 13A77 77 0 1 1 79.99 13Z':
    /^(forge|peaks|spire|star)$/.test(motif)?'M80 4L151 28V103L132 138L80 176L28 138L9 103V28Z':
    'M80 5Q112 19 151 16L147 89Q144 142 80 175Q16 142 13 89L9 16Q48 19 80 5Z';
  var outline=new Path2D(shape);
  function fill(path,color){ctx.fillStyle=color;ctx.fill(new Path2D(path));}
  function layer(k,color){
    ctx.save();ctx.translate(80,90);ctx.scale(k,k);ctx.translate(-80,-90);
    ctx.fillStyle=color;ctx.fill(outline);ctx.restore();
  }
  function type(str,y,size,width,color){
    ctx.fillStyle=color;ctx.textAlign='center';ctx.font='900 '+size+'px Arial, sans-serif';
    ctx.fillText(str,80,y,width);
  }
  function rotate(n,fn){
    for(var i=0;i<n;i++){
      ctx.save();ctx.translate(80,87);ctx.rotate(i*2*Math.PI/n);ctx.translate(-80,-87);fn();ctx.restore();
    }
  }
  layer(1,ivory);layer(.974,navy);layer(.915,metal);layer(.86,navy);
  ctx.save();ctx.translate(80,90);ctx.scale(.804,.804);ctx.translate(-80,-90);ctx.clip(outline);
  ctx.fillStyle=kit;ctx.fillRect(0,0,160,180);
  for(var x=-160;x<210;x+=14)fill('M'+x+' 0h5l-78 180h-5Z','#03172d24');
  ctx.restore();
  if(round){layer(.748,ivory);layer(.714,navy);}
  else {
    fill('M20 47Q80 30 140 47L136 113Q80 139 24 113Z',navy);
    fill('M20 47Q80 27 140 47Q80 34 20 47M24 113Q80 134 136 113Q80 140 24 113',metal);
  }
  var gold=metal;
  if(motif==='lion'){
    fill('M50 46L45 23L63 34L80 15L97 34L115 23L110 46L80 41Z',gold);
    fill('M73 32L80 24L87 32L80 38Z',navy);
    // Mirrored heraldic lion with a split mane and negative-space muzzle.
    [-1,1].forEach(function(s){
      ctx.save();ctx.translate(80,0);ctx.scale(s,1);
      fill('M-1 45L22 50L39 46L37 63L49 82L38 78L44 101L30 94L29 112L19 106L-1 126Z',gold);
      fill('M-1 51L21 56L32 52L27 67L37 85L28 80L30 94L20 89L20 101L-1 116Z',navy);
      fill('M0 55L18 59L25 57L19 68L25 78L20 88L16 80L9 90L4 89L7 70L0 65Z',gold);
      fill('M4 69L21 66L13 76L6 74Z',navy);
      fill('M8 71L15 70L11 73Z',ivory);
      fill('M1 90L12 85L17 93L11 98L1 95Z',ivory);
      ctx.restore();
    });
    fill('M72 86H88L80 93ZM71 101L80 103L89 101L80 111Z',gold);
  } else if(motif==='sun'||motif==='rose'){
    rotate(motif==='sun'?12:6,function(){
      fill(motif==='sun'?'M75 64L80 45L85 64L80 69Z':'M80 83Q49 59 80 47Q111 59 80 83Z',gold);
    });
    fill('M80 68A19 19 0 1 1 79.99 68Z',kit);
    fill('M80 75A12 12 0 1 1 79.99 75Z',ivory);
  } else {
    var icons={
      forge:'M32 55H60L80 96L100 55H128L91 117H69ZM69 55L80 70L91 55L80 44Z',
      ship:'M78 51V92H49Q72 68 78 51ZM83 55L112 89H83ZM40 95H120L105 109H58Z',
      sail:'M43 94L57 70L77 54V94ZM83 47L117 94H83ZM37 99H123L104 112H58Z',
      peaks:'M30 107L69 48L85 73L100 56L132 107H106L99 90L84 110L69 78L54 107Z',
      gate:'M37 52H48V61H56V52H67V75H93V52H104V61H112V52H123V78L116 84V111H92V94Q80 75 68 94V111H44V84L37 78Z',
      falcon:'M25 56L69 70L77 52L100 57L107 67L91 64L87 76L135 53L120 79L94 85L116 87L97 98L88 96L80 118L72 96L63 98L44 87L66 85L40 79Z',
      raven:'M43 113Q69 92 50 59L75 68Q98 34 123 71L102 69Q79 78 101 114L77 103L67 113Z',
      star:'M80 43L90 72L123 72L96 89L106 117L80 100L54 117L64 89L37 72H70Z',
      flame:'M79 117Q39 102 58 66L68 86Q89 65 76 44Q105 57 96 82L106 69Q122 104 79 117Z',
      spire:'M52 111L62 76L73 70L80 42L87 70L98 76L108 111H89L80 85L71 111Z',
      leaf:'M80 114Q37 86 80 48Q123 86 80 114ZM77 114Q38 111 37 75Q64 79 77 114ZM83 114Q96 79 123 75Q122 111 83 114Z',
      wave:'M39 99Q64 43 109 65Q69 72 94 91Q105 101 122 87Q107 115 81 104Q57 91 39 99Z',
      light:'M63 110L72 69H88L97 110ZM65 66L80 51L95 66ZM66 71L40 65V81ZM94 71L120 65V81Z'
    };
    fill(icons[motif],gold);
    if(motif==='forge')fill('M40 59H55L80 107L105 59H120L86 112H74Z',kit);
    if(motif==='flame')fill('M80 114Q65 98 84 84Q82 96 94 97Z',kit);
    if(motif==='raven'||motif==='falcon')fill('M82 59L93 60L87 63Z',navy);
    if(motif==='star')fill('M80 63L90 88L80 95L70 88Z',kit);
    if(motif==='ship'||motif==='sail')fill('M44 111Q61 106 80 111T116 111Q98 120 80 116T44 116Z',ivory);
  }
  if(motif!=='lion') type('✦',round?48:37,17,25,ivory);
  var baseline=round?139:146;
  ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle=navy;ctx.textAlign='center';ctx.font='900 19px Arial';
  ctx.strokeText(code,80,baseline,53);type(code,baseline,19,53,ivory);
  var art={url:c.toDataURL(),map:new THREE.CanvasTexture(c)};
  cache.set(key,art);return art;
}
function drawCrest() { return clubArt(HARDY_DEF).url; }
var crestImg = null;
function refreshCrest() {
  if (crestImg) crestImg.src = drawCrest();
  var ct = document.getElementById('club-title');
  if (ct) ct.textContent = HARDY_DEF.name.toUpperCase();
}
(function () {
  var img = crestImg = document.createElement('img');
  img.src = drawCrest();
  setTimeout(refreshCrest, 0);
  img.style.cssText = 'width:34px;height:40px;margin-right:10px';
  var head = document.getElementById('menu-head');
  head.insertBefore(img, head.firstChild);
})();

function openMenu(tab) {
  menuTab = tab || menuTab;
  menuOpen = true;
  el.menuPanel.style.display = 'block';
  if (match.state === 'play' && !match.paused) {
    match.paused = true;
    menuAutoPaused = true;
  }
  renderMenu();
}
function closeMenu() {
  menuOpen = false;
  el.menuPanel.style.display = 'none';
  if (menuAutoPaused) {
    match.paused = false;
    menuAutoPaused = false;
    el.message.style.opacity = 0;
    el.submessage.style.opacity = 0;
  }
}
function posBadge(role) { return '<span class="pos ' + role + '">' + role + '</span>'; }
function traitHTML(p) {
  if (!p.traits || !p.traits.length) return '';
  return '<div style="font-size:10px;color:#4dd0e1;line-height:1.3">⚡' + p.traits.join(' ⚡') + '</div>';
}

function currentXIData() {
  return pickUserXI(save.squad, FORMATIONS[save.formation]);
}
var swapSel = null;    // player id awaiting a lineup swap
var builderState = null;   // create-a-player in progress

function matchIsLive() {
  return home && teams.length > 0 && match.state !== 'fulltime';
}
// v2.13 an injured player goes off: you (and the computer) bring on the best fit from the bench
function injurySub(p) {
  if (p.sentOff || p.team.players.indexOf(p) < 0) return;
  var t = p.team, used = {}, pool;
  t.players.forEach(function (q) { used[q.data.id] = 1; });
  pool = t.isUser ? (match.fixture && match.fixture.type === 'wc' && save.wc ? save.wc.squad : save.squad) : (t.squadData || []);
  var bench = (pool || []).filter(function (d) { return !used[d.id] && d.role !== 'GK'; })
    .sort(function (a, b) { return (b.role === p.role ? 100 : 0) + b.ovr - (a.role === p.role ? 100 : 0) - a.ovr; });
  var subsUsed = t.isUser ? (match.subsUsed || 0) : (t.subsUsed || 0);
  if (!bench.length || subsUsed >= 5) {
    p.maxSpeed *= 0.8;               // no subs left: he limps on
    showMessage('🩹 INJURY', p.name + ' plays on, limping — no substitutes left', 2.5);
    return;
  }
  if (t.isUser) { makeSubstitution(p.data.id, bench[0].id); showMessage('🩹 INJURY SUB', '⇄ ' + bench[0].name + ' replaces the injured ' + p.name, 2.5); return; }
  var np = new Player(t, p.slot, bench[0]);
  np.pos.copy(p.pos); np.facing.copy(p.facing);
  scene.remove(p.mesh);
  if (ball.carrier === p) ball.carrier = np;
  if (ball.lastKicker === p) ball.lastKicker = np;
  t.players[t.players.indexOf(p)] = np;
  t.subsUsed = subsUsed + 1;
  showMessage('🩹 INJURY SUB', t.short + ': ⇄ ' + bench[0].name + ' replaces the injured ' + p.name, 2.5);
}
// live substitution: bench player replaces an on-pitch player at their exact position
function makeSubstitution(outId, inId) {
  if ((match.subsUsed || 0) >= 5) return false;
  var outP = null;
  home.players.forEach(function (p) { if (p.data.id === outId) outP = p; });
  var inData = null;
  save.squad.forEach(function (d) { if (d.id === inId) inData = d; });
  if (!outP || !inData) return false;
  var alreadyOn = false;
  home.players.forEach(function (p) { if (p.data.id === inId) alreadyOn = true; });
  if (alreadyOn) return false;
  var np = new Player(home, outP.slot, inData);
  np.pos.copy(outP.pos);
  np.facing.copy(outP.facing);
  scene.remove(outP.mesh);
  if (ball.carrier === outP) ball.carrier = np;
  if (ball.lastKicker === outP) ball.lastKicker = np;
  if (controlledPlayer === outP) controlledPlayer = np;
  home.players[home.players.indexOf(outP)] = np;
  match.subsUsed = (match.subsUsed || 0) + 1;
  saySub(inData.name, outP.name);
  showSubBoard(home, outP, inData);
  showMessage('SUBSTITUTION', '⇄ ' + inData.name + ' replaces ' + outP.name + '  (' + match.subsUsed + '/5 subs used)', 2.5);
  return true;
}
// swap two on-pitch players' positions during a match
function swapPitchPositions(idA, idB) {
  var pa = null, pb = null;
  home.players.forEach(function (p) {
    if (p.data.id === idA) pa = p;
    if (p.data.id === idB) pb = p;
  });
  if (!pa || !pb) return;
  var s = pa.slot; pa.slot = pb.slot; pb.slot = s;
  var r = pa.role; pa.role = pb.role; pb.role = r;
}

function renderMenu() {
  el.menuBudget.textContent = 'Budget ' + fmtM(save.budget);
  var tabs = el.menuTabs.querySelectorAll('.tab');
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].className = 'tab' + (tabs[i].getAttribute('data-tab') === menuTab ? ' active' : '');
  }
  if (menuTab === 'squad') renderSquadTab();
  else if (menuTab === 'tactics') renderTacticsTab();
  else if (menuTab === 'club') renderClubTab();
  else renderTransfersTab();
}

function renderSquadTab() {
  var xi = currentXIData();
  var rows = save.squad.slice().sort(function (a, b) {
    var ro = { GK: 0, DF: 1, MF: 2, FW: 3 };
    if (ro[a.role] !== ro[b.role]) return ro[a.role] - ro[b.role];
    return b.ovr - a.ovr;
  });
  var live = matchIsLive();
  var html = '<div style="margin-bottom:8px">' +
    '<span class="btn big" data-act="autoxi">↻ Auto-pick best XI</span>' +
    (live ? '<span style="color:#ffd54f;font-weight:700;font-size:13px;margin-left:10px">MATCH LIVE — subs used: ' + (match.subsUsed || 0) + '/5</span>' : '') +
    '<span style="color:' + (swapSel ? '#ffd54f' : '#78909c') + ';font-size:12px;margin-left:10px">' +
    (swapSel ? 'now click ⇄ on the player to swap with…' :
      (live ? 'starter+bench = substitution · starter+starter = swap positions' :
        'click ⇄ on two players: starter+bench swaps who plays, starter+starter swaps positions')) +
    '</span></div>';
  html += '<table><tr><th></th><th class="l">Player</th><th>Pos</th><th class="l">Style</th><th>Age</th><th>OVR</th><th>POT</th><th>PAC</th><th>SHO</th><th>PAS</th><th>DEF</th><th>PHY</th><th>Contract</th><th>Value</th><th></th></tr>';
  rows.forEach(function (p) {
    var idx = save.squad.indexOf(p);
    var starting = xi.indexOf(p) >= 0;
    var expiring = p.contract <= 1;
    var canSell = save.squad.length > 13 && !(p.role === 'GK' && countRole('GK') <= 1);
    var pot = p.pot !== undefined ? p.pot : p.ovr;
    var potHTML = pot > p.ovr ? '<span style="color:#66bb6a;font-weight:700">' + pot + '</span>' : '<span style="color:#78909c">' + pot + '</span>';
    var selStyle = swapSel === p.id ? 'background:rgba(255,213,79,.5);color:#fff' : '';
    var slotIdx = xi.indexOf(p);
    var posLabel = starting ? '<b style="color:#ffd54f">' + slotLabel(FORMATIONS[save.formation][slotIdx]) + '</b>' : posBadge(p.role);
    html += '<tr' + (starting ? ' class="starting"' : '') + '>' +
      '<td><span class="btn" style="' + selStyle + '" data-act="swapsel" data-id="' + p.id + '">⇄</span></td>' +
      '<td class="l">#' + p.num + ' ' + p.name + (starting ? ' ★' : '') + '</td>' +
      '<td>' + posLabel + '</td>' +
      '<td class="l style">' + p.style + traitHTML(p) + '</td>' +
      '<td>' + (p.age || '–') + '</td>' +
      '<td class="ovr">' + p.ovr + '</td>' +
      '<td>' + potHTML + '</td>' +
      '<td>' + p.pace + '</td><td>' + p.shoot + '</td><td>' + p.pass + '</td><td>' + p.def + '</td><td>' + p.phys + '</td>' +
      '<td class="' + (expiring ? 'expiring' : '') + '">' + p.contract + ' season' + (p.contract === 1 ? '' : 's') + '</td>' +
      '<td>' + fmtM(p.value) + '</td>' +
      '<td>' +
        (expiring ? '<span class="btn" data-act="renew" data-i="' + idx + '">Renew ' + fmtM(renewCost(p)) + '</span> ' : '') +
        '<span class="btn sell' + (canSell ? '' : ' disabled') + '" data-act="sell" data-i="' + idx + '">Sell ' + fmtM(sellPrice(p)) + '</span>' +
      '</td></tr>';
  });
  html += '</table><div class="note">★ = in the starting XI. Use the ⇄ buttons to pick who starts (a goalkeeper is always required, so benching your only keeper brings the best one back automatically). ' +
    'POT (in <span style="color:#66bb6a">green</span>) is the player\'s potential — young players grow toward it each season, and players over ~29 decline (pace goes first). ' +
    'Players in <span style="color:#ef5350;font-weight:700">red</span> are in the final season of their contract — renew them or they leave when the season ends. ' +
    'Lineup and squad changes take effect at the next match.</div>';
  el.menuBody.innerHTML = html;
}
function countRole(role) {
  return save.squad.filter(function (p) { return p.role === role; }).length;
}
function renewCost(p) { return Math.max(0.3, Math.round(p.value * 0.25 * 10) / 10); }
function sellPrice(p) { return Math.max(0.2, Math.round(p.value * 0.9 * 10) / 10); }

function renderTacticsTab() {
  var html = '<h3>FORMATION</h3>';
  Object.keys(FORMATIONS).forEach(function (f) {
    html += '<span class="btn big' + (save.formation === f ? ' selected' : '') + '" data-act="formation" data-f="' + f + '">' + f + '</span>';
  });
  html += '<h3>MENTALITY</h3>';
  MENTALITIES.forEach(function (m) {
    html += '<span class="btn big' + (save.mentality === m ? ' selected' : '') + '" data-act="mentality" data-f="' + m + '">' + MENT_LABEL[m] + '</span>';
  });
  html += '<h3>DIFFICULTY</h3>';
  DIFF_NAMES.forEach(function (n, i) {
    html += '<span class="btn big' + (save.difficulty === i ? ' selected' : '') + '" data-act="difficulty" data-f="' + i + '">' + n.toUpperCase() + '</span>';
  });
  html += '<div class="note">Difficulty changes how SMART opponents are — their passing, finishing, pressing and decision speed — never how fast they run. Applies from the next match.</div>';
  html += '<div class="note">Formation and mentality apply immediately — even mid-match. ' +
    'DEFENSIVE drops your team deeper and presses less; ATTACKING pushes everyone higher and presses with more players. ' +
    'Your starting XI is re-picked for the new formation at the next match.</div>';
  el.menuBody.innerHTML = html;
}

function renderTransfersTab() {
  var canScout = save.budget >= 1;
  var html = '<h3>AVAILABLE TO BUY — scouting network level ' + (save.scoutLvl || 1) + ' · refreshes every matchday</h3>' +
    '<div style="margin-bottom:8px"><span class="btn big buy' + (canScout ? '' : ' disabled') + '" data-act="rescout">🔍 Send scouts for new players — ' + fmtM(1) + '</span></div>' +
    '<table><tr><th class="l">Player</th><th>Pos</th><th class="l">Style</th><th>Age</th><th>OVR</th><th>POT</th><th>PAC</th><th>SHO</th><th>PAS</th><th>DEF</th><th>PHY</th><th class="l">From</th><th>Price</th><th></th></tr>';
  save.market.forEach(function (m, i) {
    var p = m.p;
    var afford = save.budget >= m.price && save.squad.length < 22;
    var pot = p.pot !== undefined ? p.pot : p.ovr;
    var potHTML = pot > p.ovr ? '<span style="color:#66bb6a;font-weight:700">' + pot + '</span>' : '<span style="color:#78909c">' + pot + '</span>';
    html += '<tr>' +
      '<td class="l">' + p.name + '</td>' +
      '<td>' + posBadge(p.role) + '</td>' +
      '<td class="l style">' + p.style + traitHTML(p) + '</td>' +
      '<td>' + (p.age || '–') + '</td>' +
      '<td class="ovr">' + p.ovr + '</td>' +
      '<td>' + potHTML + '</td>' +
      '<td>' + p.pace + '</td><td>' + p.shoot + '</td><td>' + p.pass + '</td><td>' + p.def + '</td><td>' + p.phys + '</td>' +
      '<td class="l">' + m.from + '</td>' +
      '<td>' + fmtM(m.price) + '</td>' +
      '<td><span class="btn buy' + (afford ? '' : ' disabled') + '" data-act="buy" data-i="' + i + '">Buy</span></td></tr>';
  });
  html += '</table><div class="note">New signings get a 3-season contract and join your squad for the next match. Max squad size 22. ' +
    'A better scouting network (see the CLUB tab) finds more and better players — young signings with high <span style="color:#66bb6a">POT</span> grow into stars. ' +
    'Earn money from results: win ' + fmtM(3) + ', draw ' + fmtM(1.5) + ', loss ' + fmtM(0.5) + ', plus cup runs and season prize money.</div>';
  el.menuBody.innerHTML = html;
}

var ACADEMY_COSTS = [0, 5, 10, 20, 35];   // cost to reach level 2,3,4,5
var SCOUT_COSTS = [0, 4, 8, 16, 30];
function renderClubTab() {
  var aLvl = save.academyLvl || 1, sLvl = save.scoutLvl || 1;
  var aCost = ACADEMY_COSTS[aLvl], sCost = SCOUT_COSTS[sLvl];
  var html = '<h3>🎓 YOUTH ACADEMY — level ' + aLvl + ' / 5</h3>' +
    '<div class="note" style="margin-top:0">Every season the academy graduates ' + (aLvl >= 5 ? 4 : aLvl >= 3 ? 3 : 2) +
    ' young players (age 16–18) straight into your squad. Higher levels produce more graduates with higher ratings and much higher potential.</div>' +
    (aLvl < 5 ? '<span class="btn big' + (save.budget >= aCost ? '' : ' disabled') + '" data-act="upacademy">Upgrade academy to level ' + (aLvl + 1) + ' — ' + fmtM(aCost) + '</span>'
      : '<div class="note">Academy is at maximum level.</div>');
  html += '<h3 style="margin-top:22px">🔍 SCOUTING NETWORK — level ' + sLvl + ' / 5</h3>' +
    '<div class="note" style="margin-top:0">Scouts stock your transfer market: level ' + sLvl + ' finds ' + (6 + sLvl) +
    ' players per matchday. Higher levels discover better and higher-potential players from across the leagues.</div>' +
    (sLvl < 5 ? '<span class="btn big' + (save.budget >= sCost ? '' : ' disabled') + '" data-act="upscout">Upgrade scouting to level ' + (sLvl + 1) + ' — ' + fmtM(sCost) + '</span>'
      : '<div class="note">Scouting network is at maximum level.</div>');
  html += '<h3 style="margin-top:22px">🏷️ CLUB NAME</h3>' +
    '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
    '<input id="club-name" value="' + HARDY_DEF.name + '" maxlength="22" placeholder="your club name" ' +
    'style="background:#0d1420;border:1px solid #2c3e57;border-radius:6px;color:#fff;padding:7px 10px;font-size:15px;width:210px">' +
    '<input id="club-short" value="' + HARDY_DEF.short + '" maxlength="4" placeholder="ABC" title="short name on the scoreboard" ' +
    'style="background:#0d1420;border:1px solid #2c3e57;border-radius:6px;color:#fff;padding:7px 10px;font-size:15px;width:64px;text-transform:uppercase">' +
    '<span class="btn big" data-act="rename">SAVE NAME</span></div>' +
    '<div class="note" id="club-name-note">Call your club anything you like. The big box is the full name; the small one is the 3–4 letters on the scoreboard (leave it empty and we make one).</div>';
  html += '<h3 style="margin-top:22px">👕 KIT COLOR</h3><div>';
  [[0xe53935, 'RED'], [0x1e88e5, 'BLUE'], [0x2e7d32, 'GREEN'], [0x212121, 'BLACK'], [0xf5f5f5, 'WHITE'], [0x7b1fa2, 'PURPLE']].forEach(function (k) {
    var sel = (save.kitColor || 0xe53935) === k[0];
    html += '<span class="btn big' + (sel ? ' selected' : '') + '" data-act="kit" data-f="' + k[0] + '" style="border-left:14px solid #' + k[0].toString(16).padStart(6, '0') + '">' + k[1] + '</span>';
  });
  html += '</div><div class="note">Applies from the next match.</div>';
  html += '<h3 style="margin-top:22px">✨ CREATE A PLAYER — ' + fmtM(20) + '</h3>';
  if (!builderState) {
    html += '<div>';
    ['GK', 'DF', 'MF', 'FW'].forEach(function (r) {
      html += '<span class="btn big' + (save.budget >= 20 && save.squad.length < 22 ? '' : ' disabled') + '" data-act="createp" data-f="' + r + '">NEW ' + r + '</span>';
    });
    html += '</div><div class="note">Design your own wonderkid: pick the position, then YOU decide every stat. Age 18, high potential, 4-year contract.</div>';
  } else {
    var b = builderState;
    var preview = { role: b.role, pace: b.stats.pace, shoot: b.stats.shoot, pass: b.stats.pass, def: b.stats.def, phys: b.stats.phys };
    var ovrPrev = calcOvr(preview);
    html += '<div style="background:rgba(255,255,255,.04);border-radius:10px;padding:14px 18px;max-width:430px">' +
      '<div style="margin-bottom:10px"><b style="color:#ffd54f">NEW ' + b.role + '</b> &nbsp; ' +
      'Name: <input id="cp-name" value="' + (b.name || '') + '" maxlength="14" placeholder="type a name" ' +
      'style="background:#0d1420;border:1px solid #2c3e57;border-radius:6px;color:#fff;padding:5px 10px;font-size:14px;width:150px"></div>' +
      '<div style="color:' + (b.pool > 0 ? '#9ccc65' : '#ef9a9a') + ';font-weight:700;margin-bottom:8px">Points left to spend: ' + b.pool +
      ' &nbsp; <span style="color:#fff">→ OVERALL ' + ovrPrev + '</span></div>';
    [['pace', 'PAC — speed'], ['shoot', 'SHO — shooting'], ['pass', 'PAS — passing'], ['def', 'DEF — defending' + (b.role === 'GK' ? ' / goalkeeping' : '')], ['phys', 'PHY — strength & stamina']].forEach(function (row) {
      var k = row[0], v = b.stats[k];
      html += '<div style="display:flex;align-items:center;gap:10px;padding:3px 0">' +
        '<span class="btn' + (v <= 40 ? ' disabled' : '') + '" data-act="cpdec" data-f="' + k + '">−</span>' +
        '<b style="width:34px;text-align:center;font-size:16px;color:' + (v >= 80 ? '#66bb6a' : '#fff') + '">' + v + '</b>' +
        '<span class="btn' + (b.pool <= 0 || v >= 99 ? ' disabled' : '') + '" data-act="cpinc" data-f="' + k + '">+</span>' +
        '<div style="flex:1;height:7px;background:rgba(255,255,255,.12);border-radius:4px"><div style="width:' + Math.round((v - 30) / 69 * 100) + '%;height:100%;border-radius:4px;background:linear-gradient(90deg,#4dd0e1,#ffd54f)"></div></div>' +
        '<span style="color:#90a4ae;font-size:12px;min-width:150px">' + row[1] + '</span></div>';
    });
    html += '<div style="margin-top:10px;color:#90a4ae;font-size:12px">Choose his PlayStyle:</div><div>';
    b.traitChoices.forEach(function (tr, ti) {
      html += '<span class="btn' + (b.traitSel === ti ? ' selected' : '') + '" data-act="cptrait" data-f="' + ti + '" style="margin:3px">⚡ ' + tr + '</span>';
    });
    html += '</div>';
    html += '<div style="margin-top:12px">' +
      '<span class="btn big buy" data-act="cpconfirm">✔ SIGN HIM — ' + fmtM(20) + '</span>' +
      '<span class="btn big" data-act="cpcancel">Cancel</span></div>' +
      '<div class="note">Potential grows well beyond his starting rating — he is 18, after all.</div></div>';
  }
  html += '<h3 style="margin-top:22px">🏆 TROPHY CABINET</h3>';
  var tr = save.trophies || [];
  if (!tr.length) {
    html += '<div class="note" style="margin-top:0">Empty… for now. Win the league (1st place), the Champions Cup, the Club World Cup, or the World Cup with Meridia to fill it.</div>';
  } else {
    html += '<div style="font-size:14px;line-height:2">';
    tr.forEach(function (t) {
      html += '<div>🏆 <b style="color:#ffd54f">' + t.t + '</b> <span style="color:#78909c">— Season ' + t.s + '</span></div>';
    });
    html += '</div>';
  }
  html += '<h3 style="margin-top:22px">🌍 OTHER COMPETITIONS</h3>' +
    '<div class="note" style="margin-top:0">' +
    '<b>Club World Cup:</b> win your league and after the Champions Cup you face the champions of Azuria, Valdorra and Norland (semi-final + final).<br>' +
    '<b>World Cup:</b> every 4th season you coach the <b>Meridia national team</b> through a knockout tournament of 8 nations (quarter-final → final).</div>';
  html += '<h3 style="margin-top:22px">⭐ CHAMPIONS CUP QUALIFICATION</h3>' +
    '<div class="note" style="margin-top:0">Finish in the <b>top 8 of the Meridian League</b> to qualify for next season\'s Champions Cup, ' +
    'where the best 8 foreign clubs from Azuria, Valdorra and Norland await. ' +
    (save.cup && save.cup.qualified && save.cup.qualified.indexOf(HARDY_DEF.name) >= 0 ?
      '<span style="color:#66bb6a;font-weight:700">' + HARDY_DEF.name + ' are in this season\'s cup.</span>' :
      '<span style="color:#ef5350">' + HARDY_DEF.name + ' are not in this season\'s cup.</span>') + '</div>';
  el.menuBody.innerHTML = html;
}

function buyPlayer(i) {
  var m = save.market[i];
  if (!m || save.budget < m.price || save.squad.length >= 22) return;
  save.budget = Math.round((save.budget - m.price) * 10) / 10;
  m.p.contract = 3;
  save.market.splice(i, 1);
  save.squad.push(m.p);
  assignNumbers(save.squad);
  persist();
  renderMenu();
  showMessage('SIGNED!', m.p.name + ' joins ' + HARDY_DEF.name + ' — plays from next match', 2.5);
}
function sellPlayerAt(i) {
  var p = save.squad[i];
  if (!p) return;
  if (save.squad.length <= 13 || (p.role === 'GK' && countRole('GK') <= 1)) return;
  save.budget = Math.round((save.budget + sellPrice(p)) * 10) / 10;
  save.squad.splice(i, 1);
  if (save.lineupIds) save.lineupIds = save.lineupIds.filter(function (id) { return id !== p.id; });
  persist();
  renderMenu();
}
function renewPlayerAt(i) {
  var p = save.squad[i];
  if (!p || save.budget < renewCost(p)) return;
  save.budget = Math.round((save.budget - renewCost(p)) * 10) / 10;
  p.contract += 2;
  persist();
  renderMenu();
}

el.menuPanel.addEventListener('click', function (e) {
  var t = e.target;
  if (t === el.menuPanel) { closeMenu(); return; }
  var act = t.getAttribute && t.getAttribute('data-act');
  if (!act) return;
  if (t.className.indexOf('disabled') >= 0) return;
  var i = parseInt(t.getAttribute('data-i') || '-1', 10);
  if (act === 'buy') buyPlayer(i);
  else if (act === 'sell') sellPlayerAt(i);
  else if (act === 'renew') renewPlayerAt(i);
  else if (act === 'swapsel') {
    var pid = t.getAttribute('data-id');
    if (!swapSel) { swapSel = pid; }
    else if (swapSel === pid) { swapSel = null; }
    else {
      var xiIds = currentXIData().map(function (p) { return p.id; });
      var ai = xiIds.indexOf(swapSel), bi = xiIds.indexOf(pid);
      var live = matchIsLive();
      if (ai >= 0 && bi >= 0) {
        // two starters: swap their POSITIONS
        var ids = xiIds.slice();
        ids[ai] = pid; ids[bi] = swapSel;
        save.lineupIds = ids;
        persist();
        if (live) swapPitchPositions(swapSel, pid);
      } else if (ai >= 0 || bi >= 0) {
        // starter ↔ bench: substitution (live during a match) / lineup change
        var starterIdx = ai >= 0 ? ai : bi;
        var starterId = xiIds[starterIdx];
        var benchId = ai >= 0 ? pid : swapSel;
        var ok = true;
        if (live) ok = makeSubstitution(starterId, benchId);
        if (ok) {
          var ids2 = xiIds.slice();
          ids2[starterIdx] = benchId;
          save.lineupIds = ids2;
          persist();
        }
      }
      swapSel = null;
    }
    renderMenu();
  }
  else if (act === 'autoxi') {
    delete save.lineupIds;
    swapSel = null;
    persist();
    renderMenu();
  }
  else if (act === 'rescout') {
    if (save.budget >= 1) {
      save.budget = Math.round((save.budget - 1) * 10) / 10;
      save.marketMd = -1;
      refreshMarket();
      renderMenu();
    }
  }
  else if (act === 'upacademy') {
    var aCost = ACADEMY_COSTS[save.academyLvl || 1];
    if ((save.academyLvl || 1) < 5 && save.budget >= aCost) {
      save.budget = Math.round((save.budget - aCost) * 10) / 10;
      save.academyLvl = (save.academyLvl || 1) + 1;
      persist();
      renderMenu();
    }
  }
  else if (act === 'upscout') {
    var sCost = SCOUT_COSTS[save.scoutLvl || 1];
    if ((save.scoutLvl || 1) < 5 && save.budget >= sCost) {
      save.budget = Math.round((save.budget - sCost) * 10) / 10;
      save.scoutLvl = (save.scoutLvl || 1) + 1;
      persist();
      renderMenu();
    }
  }
  else if (act === 'rename') {
    var nIn = document.getElementById('club-name'), sIn = document.getElementById('club-short');
    var nameChanged = nIn && cleanClubName(nIn.value, 22) !== HARDY_DEF.name;
    var shortVal = sIn ? sIn.value.trim() : '';
    var shortTyped = (shortVal && shortVal.toUpperCase() !== HARDY_DEF.short) ? shortVal : (nameChanged ? '' : HARDY_DEF.short);
    var err = renameClub(nIn ? nIn.value : '', shortTyped);
    renderMenu();
    var note = document.getElementById('club-name-note');
    if (note) { note.textContent = err || ('Done! You are now ' + HARDY_DEF.name + ' (' + HARDY_DEF.short + ').'); note.style.color = err ? '#ef9a9a' : '#9ccc65'; }
  }
  else if (act === 'kit') {
    save.kitColor = parseInt(t.getAttribute('data-f'), 10);
    refreshCrest();
    persist();
    renderMenu();
  }
  else if (act === 'createp') {
    if (save.budget >= 20 && save.squad.length < 22) {
      var brole = t.getAttribute('data-f');
      builderState = {
        role: brole,
        name: '',
        stats: { pace: 45, shoot: 45, pass: 45, def: 45, phys: 45 },
        pool: 300,
        traitChoices: shuffled(TRAITS_BY_ROLE[brole]).slice(0, 3),
        traitSel: 0
      };
      menuTab = 'club';
      renderMenu();
    }
  }
  else if (act === 'cpinc' || act === 'cpdec') {
    if (builderState) {
      var nmEl = document.getElementById('cp-name');
      if (nmEl) builderState.name = nmEl.value;
      var st = t.getAttribute('data-f');
      if (act === 'cpinc' && builderState.pool > 0 && builderState.stats[st] < 99) {
        var add = Math.min(5, builderState.pool, 99 - builderState.stats[st]);
        builderState.stats[st] += add;
        builderState.pool -= add;
      } else if (act === 'cpdec' && builderState.stats[st] > 40) {
        var sub = Math.min(5, builderState.stats[st] - 40);
        builderState.stats[st] -= sub;
        builderState.pool += sub;
      }
      renderMenu();
    }
  }
  else if (act === 'cptrait') {
    if (builderState) {
      var nmEl3 = document.getElementById('cp-name');
      if (nmEl3) builderState.name = nmEl3.value;
      builderState.traitSel = parseInt(t.getAttribute('data-f'), 10);
      renderMenu();
    }
  }
  else if (act === 'cpcancel') {
    builderState = null;
    renderMenu();
  }
  else if (act === 'cpconfirm') {
    if (builderState && save.budget >= 20 && save.squad.length < 22) {
      var nmEl2 = document.getElementById('cp-name');
      var newName = ((nmEl2 && nmEl2.value) || '').trim() || 'Newman';
      var b2 = builderState;
      var np2 = genPlayer(b2.role, 60, usedNamesFromSquad());
      np2.name = newName.slice(0, 14);
      np2.pace = b2.stats.pace;
      np2.shoot = b2.stats.shoot;
      np2.pass = b2.stats.pass;
      np2.def = b2.stats.def;
      np2.phys = b2.stats.phys;
      np2.ovr = calcOvr(np2);
      np2.age = 18;
      np2.pot = clamp(np2.ovr + irand(12, 20), np2.ovr, 99);
      np2.contract = 4;
      np2.traits = [b2.traitChoices[b2.traitSel || 0]];
      np2.value = playerValue(np2.ovr);
      save.budget = Math.round((save.budget - 20) * 10) / 10;
      save.squad.push(np2);
      assignNumbers(save.squad);
      builderState = null;
      persist();
      renderMenu();
      showMessage('✨ SIGNED!', np2.name + ' (' + b2.role + ', ' + np2.ovr + ' OVR, potential ' + np2.pot + ') — your creation joins the squad', 3.5);
    }
  }
  else if (act === 'difficulty') {
    save.difficulty = parseInt(t.getAttribute('data-f'), 10);
    persist();
    renderMenu();
  }
  else if (act === 'formation') {
    save.formation = t.getAttribute('data-f');
    if (home) reassignSlots(home, save.formation);
    persist();
    renderMenu();
  } else if (act === 'mentality') {
    save.mentality = t.getAttribute('data-f');
    if (home) home.mentality = save.mentality;
    updateTacticChip();
    persist();
    renderMenu();
  }
});
el.menuTabs.addEventListener('click', function (e) {
  var tab = e.target.getAttribute && e.target.getAttribute('data-tab');
  if (tab) { menuTab = tab; renderMenu(); }
});
el.menuClose.addEventListener('click', closeMenu);
el.menuButton.addEventListener('click', function () { if (menuOpen) closeMenu(); else openMenu(); });
el.tableButton.addEventListener('click', function () { if (!menuOpen) { hideStatsPanel(); toggleLeaguePanel(); } });

// ---------- Match simulation ----------
var simRunning = false;
function avgOvr(team) {
  var s = 0;
  team.players.forEach(function (p) { s += p.data.ovr; });
  return team.players.length ? s / team.players.length : 70;
}
function simGoalsFor(att, def, remainFrac) {
  var exp = remainFrac * 1.45 * Math.pow(att / def, 3);
  var g = 0, pr = clamp(exp * 0.55, 0.04, 0.9);
  while (Math.random() < pr && g < 6) { g++; pr *= 0.5; }
  return g;
}
function simulateRestOfMatch() {
  if (simRunning || menuOpen) return;
  if (match.state !== 'play' && match.state !== 'freeze' && match.state !== 'halftime') return;
  simRunning = true;
  var wasPaused = match.paused;
  match.paused = true;
  el.simOverlay.style.display = 'flex';
  el.simFill.style.width = '0%';
  var prog = 0;
  var iv = setInterval(function () {
    prog += 3.5;
    el.simFill.style.width = Math.min(100, prog) + '%';
    if (prog >= 100) {
      clearInterval(iv);
      el.simOverlay.style.display = 'none';
      match.paused = false;
      pendingRestart = null;
      pendingSendOff = null;
      var played = (match.half - 1) * 45 + clamp(match.clock / HALF_REAL_SECONDS, 0, 1) * 45;
      var remainFrac = clamp((90 - played) / 90, 0, 1);
      var h = avgOvr(home), a = avgOvr(away);
      var sgH = simGoalsFor(h, a, remainFrac), sgA = simGoalsFor(a, h, remainFrac);
      home.score += sgH; away.score += sgA;
      simGoalScorers(home, sgH); simGoalScorers(away, sgA);   // v2.36 scorers for the awards
      el.scoreHome.textContent = home.score;
      el.scoreAway.textContent = away.score;
      simRunning = false;
      match.skipShootout = true;
      finishMatch();
    }
  }, 40);
}
el.simButton.addEventListener('click', function () {
  if (trainingMode || penaltyMode) { location.reload(); return; }
  match.walkoutDone = true; if (match.walkout) endWalkout();
  startAudio(); hideStartOverlay(); simulateRestOfMatch();
});

// ---------- Match state ----------
var match = {
  state: 'freeze',
  freezeTimer: 1.2,
  afterFreeze: 'play',
  half: 1,
  clock: 0,
  paused: false,
  recorded: false,
  subsUsed: 0,
  stoppages: 0,
  injReal: 0,
  injSet: false,
  celebrate: null,
  stats: null
};
function freshStats() {
  return {
    h: { shots: 0, onT: 0, fouls: 0, corners: 0, passes: 0, poss: 0 },
    a: { shots: 0, onT: 0, fouls: 0, corners: 0, passes: 0, poss: 0 }
  };
}
match.stats = freshStats();
function statsFor(team) { return team === home ? match.stats.h : match.stats.a; }
function renderStatsPanel(title) {
  var s = match.stats, h = s.h, a = s.a;
  var tot = h.poss + a.poss || 1;
  var rows = [
    ['POSSESSION', Math.round(h.poss / tot * 100) + '%', Math.round(a.poss / tot * 100) + '%'],
    ['SHOTS', h.shots, a.shots],
    ['ON TARGET', h.onT, a.onT],
    ['PASSES', h.passes, a.passes],
    ['FOULS', h.fouls, a.fouls],
    ['CORNERS', h.corners, a.corners],
    ['EXPECTED GOALS (xG)', (h.xg || 0).toFixed(2), (a.xg || 0).toFixed(2)]
  ];
  var html = '<h3>' + title + ' — ' + home.short + ' ' + home.score + ' – ' + away.score + ' ' + away.short + '</h3>';
  rows.forEach(function (r) {
    html += '<div class="row"><b>' + r[1] + '</b><span class="lab">' + r[0] + '</span><b>' + r[2] + '</b></div>';
  });
  // Player of the Match
  if (teams.length) {
    var potm = null;
    allPlayers().forEach(function (p) {
      if (!potm || finalRating(p) > finalRating(potm)) potm = p;
    });
    if (potm) {
      html += '<div style="text-align:center;margin-top:10px;color:#ffd54f;font-weight:700;font-size:13px">⭐ Player of the Match: ' +
        potm.name + ' (' + potm.team.short + ') — ' + finalRating(potm).toFixed(1) + '</div>';
    }
    // v2.22 player ratings out of 10 for your side, like the full-time screen on TV
    if (title === 'FULL TIME') {
      var mine = home.isUser ? home : away;
      var sc = match.scorerCounts || {};
      var list = mine.players.slice().sort(function (a, b) { return finalRating(b) - finalRating(a); });
      var rp = document.getElementById('ratings-panel');
      if (!rp) {
        rp = document.createElement('div'); rp.id = 'ratings-panel';
        rp.style.cssText = 'position:absolute;right:12px;top:176px;max-height:calc(100% - 190px);overflow-y:auto;background:linear-gradient(150deg,rgba(10,16,28,.93),rgba(16,26,44,.93));border-radius:12px;padding:10px 12px;color:#fff;box-shadow:0 10px 40px rgba(0,0,0,.6);font-size:13px;z-index:6';
        (el.statsPanel.parentNode || document.body).appendChild(rp);
      }
      var rh = '<div style="font-size:11px;letter-spacing:1.5px;color:#ffd54f;text-align:center;margin-bottom:6px;font-weight:700">PLAYER RATINGS</div>';
      list.forEach(function (p) {
        var r = finalRating(p), col = r >= 8 ? '#2e7d32' : r >= 7 ? '#558b2f' : r >= 6 ? '#8d7a1f' : '#bf5b1e';
        var bits = (sc[p.name] ? new Array(sc[p.name] + 1).join('⚽') : '') + (p.sentOff ? '🟥' : p.yellows ? '🟨' : '') + (p === potm ? '⭐' : '');
        rh += '<div style="display:flex;align-items:center;gap:8px;padding:2px 0;white-space:nowrap"><b style="background:' + col + ';border-radius:5px;padding:1px 6px;min-width:30px;text-align:center;font-variant-numeric:tabular-nums">' + r.toFixed(1) + '</b><span style="color:#90a4ae;font-size:11px;min-width:22px">' + p.role + '</span>' + p.name + (bits ? ' ' + bits : '') + '</div>';
      });
      rp.innerHTML = rh; rp.style.display = 'block';
    }
  }
  el.statsPanel.innerHTML = html;
  el.statsPanel.style.display = 'block';
  if (teams.length && !trainingMode && !penaltyMode) drawMatchMaps(title);
  if (title === 'FULL TIME' && match.highlights && match.highlights.length) {
    var hb = document.createElement('div');
    hb.id = 'hl-btn';
    hb.textContent = '▶ MATCH HIGHLIGHTS — ' + match.highlights.length + ' goal' + (match.highlights.length > 1 ? 's' : '') + (touchMode ? '' : '  (G)');
    hb.style.cssText = 'margin:0 auto 8px;text-align:center;background:#ffd54f;color:#1a1a1a;font-weight:800;border-radius:8px;padding:7px 12px;cursor:pointer;font-size:13px;letter-spacing:.5px';
    var go = function (e) { e.stopPropagation(); e.preventDefault(); startHighlights(); };
    hb.addEventListener('click', go); hb.addEventListener('touchstart', go, { passive: false });
    el.statsPanel.insertBefore(hb, el.statsPanel.children[1] || null);   // near the top so it is never cut off
    el.statsPanel.style.pointerEvents = 'auto';
  }
}
// ---------- v2.27 HEAT MAP + SHOT MAP (like the post-match analysis screen) ----------
// Everything is stored as if the team attacks to the right (+x), so both halves read the same way.
var HEAT_NX = 24, HEAT_NZ = 16, heatTick = 0;
function resetMatchMaps() {
  match.shotLog = []; match.lastShotN = -1;
  match.heat = { h: new Float32Array(HEAT_NX * HEAT_NZ), a: new Float32Array(HEAT_NX * HEAT_NZ) };
}
function trackMatchMaps(dt) {
  if (!teams.length || trainingMode || penaltyMode || match.shootout || !match.shotLog) return;
  if (ball.wasShot && ball.lastKicker && ball.kickN !== match.lastShotN && !ball.lastKicker.sentOff) {
    match.lastShotN = ball.kickN;
    var k = ball.lastKicker, ad = k.team.attackDir;
    match.shotLog.push({ h: k.team === home, x: k.pos.x * ad, z: k.pos.z * ad, res: 'off', n: ball.kickN, name: k.name, min: minuteLabel() });
  }
  heatTick -= dt;
  if (heatTick > 0) return;
  heatTick = 0.5;
  [home, away].forEach(function (t) {
    var g = match.heat[t === home ? 'h' : 'a'];
    t.players.forEach(function (p) {
      if (p.sentOff || p.role === 'GK') return;
      var nx = Math.floor((p.pos.x * t.attackDir + HALF_L) / (2 * HALF_L) * HEAT_NX), nz = Math.floor((p.pos.z * t.attackDir + HALF_W) / (2 * HALF_W) * HEAT_NZ);
      if (nx >= 0 && nx < HEAT_NX && nz >= 0 && nz < HEAT_NZ) g[nz * HEAT_NX + nx] += 1;
    });
  });
}
function markShot(team, res, ownGoal) {
  if (!match.shotLog || ownGoal) return;
  for (var i = match.shotLog.length - 1; i >= 0 && i >= match.shotLog.length - 3; i--) {
    var e = match.shotLog[i];
    if (e.h === (team === home) && ball.kickN - e.n <= 3) { if (e.res !== 'goal') e.res = res; return; }
  }
}
function pitchLines(g, W, H, mirror) {
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, W - 1, H - 1);
  g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
  g.beginPath(); g.arc(W / 2, H / 2, H * 0.135, 0, Math.PI * 2); g.stroke();
  var bw = W * 16.5 / (2 * HALF_L), bh = H * 40.3 / (2 * HALF_W), sw = W * 5.5 / (2 * HALF_L), sh = H * 18.3 / (2 * HALF_W);
  [0, W].forEach(function (x0) {
    var dir = x0 === 0 ? 1 : -1;
    g.strokeRect(x0 === 0 ? 0.5 : W - bw - 0.5, (H - bh) / 2, bw, bh);
    g.strokeRect(x0 === 0 ? 0.5 : W - sw - 0.5, (H - sh) / 2, sw, sh);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillRect(x0 === 0 ? 0 : W - 3, H / 2 - H * GOAL_W / (4 * HALF_W), 3, H * GOAL_W / (2 * HALF_W));
  });
}
function drawMatchMaps(title) {
  if (!match.heat || window.innerWidth < 760) return;
  var mine = home.isUser ? home : away, mk = mine === home ? 'h' : 'a';
  var mp = document.getElementById('maps-panel');
  if (!mp) {
    mp = document.createElement('div'); mp.id = 'maps-panel';
    mp.style.cssText = 'position:absolute;left:12px;top:176px;max-height:calc(100% - 190px);overflow-y:auto;background:linear-gradient(150deg,rgba(10,16,28,.93),rgba(16,26,44,.93));border-radius:12px;padding:10px 12px;color:#fff;box-shadow:0 10px 40px rgba(0,0,0,.6);font-size:12px;z-index:6;width:252px';
    (el.statsPanel.parentNode || document.body).appendChild(mp);
  }
  var W = 252, H = Math.round(W * HALF_W / HALF_L);
  mp.innerHTML = '<div style="font-size:11px;letter-spacing:1.5px;color:#ffd54f;text-align:center;font-weight:700">HEAT MAP — ' + mine.short + '</div>' +
    '<div style="text-align:center;color:#90a4ae;font-size:10px;margin-bottom:3px">where your players spent the ' + (title === 'HALF TIME' ? 'half' : 'match') + ' · attacking ➜</div>' +
    '<canvas id="heat-cv" width="' + W + '" height="' + H + '" style="display:block;border-radius:6px"></canvas>' +
    '<div style="font-size:11px;letter-spacing:1.5px;color:#ffd54f;text-align:center;font-weight:700;margin-top:9px">SHOT MAP</div>' +
    '<div style="text-align:center;color:#90a4ae;font-size:10px;margin-bottom:3px">' + home.short + ' shoot ➜ · ⬅ ' + away.short + ' shoot</div>' +
    '<canvas id="shot-cv" width="' + W + '" height="' + H + '" style="display:block;border-radius:6px"></canvas>' +
    '<div style="display:flex;justify-content:center;gap:10px;margin-top:5px;font-size:10px;color:#cfd8dc"><span><b style="color:#ffd54f">●</b> goal</span><span><b style="color:#fff">◍</b> saved</span><span><b style="color:#ef9a9a">○</b> missed / blocked</span></div>';
  mp.style.display = 'block';
  // heat: paint the grid small, let the browser smooth it as it scales up, then colour it
  var cv = document.getElementById('heat-cv'), g = cv.getContext('2d');
  g.fillStyle = '#1e5b2a'; g.fillRect(0, 0, W, H);
  var grid = match.heat[mk], mx = 0;
  for (var i = 0; i < grid.length; i++) mx = Math.max(mx, grid[i]);
  if (mx > 0) {
    var sm = document.createElement('canvas'); sm.width = HEAT_NX; sm.height = HEAT_NZ;
    var sg = sm.getContext('2d'), img = sg.createImageData(HEAT_NX, HEAT_NZ);
    for (var z = 0; z < HEAT_NZ; z++) for (var x = 0; x < HEAT_NX; x++) {
      var v = Math.sqrt(grid[z * HEAT_NX + x] / mx), o = (z * HEAT_NX + x) * 4;
      // green → yellow → orange → red
      var r = v < 0.5 ? 255 * v * 2 : 255, gg = v < 0.5 ? 220 : 220 - (v - 0.5) * 2 * 190;
      img.data[o] = r; img.data[o + 1] = gg; img.data[o + 2] = 40; img.data[o + 3] = Math.round(Math.min(1, v * 1.25) * 215);
    }
    sg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(sm, 0, 0, W, H);
  }
  pitchLines(g, W, H);
  // shots
  var sc = document.getElementById('shot-cv'), s2 = sc.getContext('2d');
  s2.fillStyle = '#1e5b2a'; s2.fillRect(0, 0, W, H);
  pitchLines(s2, W, H);
  (match.shotLog || []).forEach(function (e) {
    var sx = e.h ? e.x : -e.x, sz = e.h ? e.z : -e.z;      // home shoot right, away shoot left
    var px = (sx + HALF_L) / (2 * HALF_L) * W, pz = (sz + HALF_W) / (2 * HALF_W) * H;
    var col = '#' + new THREE.Color((e.h ? home : away).def.color || 0xffffff).getHexString();
    s2.beginPath(); s2.arc(px, pz, e.res === 'goal' ? 5 : 3.6, 0, Math.PI * 2);
    if (e.res === 'goal') { s2.fillStyle = '#ffd54f'; s2.fill(); s2.strokeStyle = '#000'; s2.lineWidth = 1; s2.stroke(); }
    else if (e.res === 'saved') { s2.fillStyle = 'rgba(255,255,255,0.9)'; s2.fill(); s2.strokeStyle = col; s2.lineWidth = 1.5; s2.stroke(); }
    else { s2.strokeStyle = '#ef9a9a'; s2.lineWidth = 1.5; s2.stroke(); }
  });
}
// rating out of 10: what he did, plus the result, a clean sheet and goals let in for the back line
function finalRating(p) {
  var r = p.matchRating || 6;
  if (match.state === 'fulltime' && teams.length) {
    var own = p.team.score, opp = otherTeam(p.team).score;
    r += own > opp ? 0.3 : own < opp ? -0.3 : 0;
    if (p.role === 'GK' || p.role === 'DF') r += opp === 0 ? 0.6 : -0.2 * Math.min(opp, 4);
    if (p.sentOff) r -= 1.2;
    else if (p.yellows) r -= 0.3;
  }
  return clamp(Math.round(r * 10) / 10, 3, 10);
}
function hideStatsPanel() { el.statsPanel.style.display = 'none'; var rp = document.getElementById('ratings-panel'); if (rp) rp.style.display = 'none'; var mp = document.getElementById('maps-panel'); if (mp) mp.style.display = 'none'; }
var pendingRestart = null;
var pendingSendOff = null;

// v2.23 the goalscorers under the score, like the TV graphic: ⚽ Kovac 23', 67'
function minuteLabel() {
  var c = displayClock();
  if (c.indexOf('+') >= 0) return c;
  return (parseInt(c, 10) + 1) + "'";
}
function updateScorers() {
  var box = document.getElementById('scorers');
  if (!box) return;
  var log = match.goalLog || [];
  if (!log.length || !teams.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
  var html = '';
  [home, away].forEach(function (t) {
    var by = {}, order = [];
    log.forEach(function (g) {
      if (g.team !== t) return;
      var k = g.name ? g.name + (g.og ? ' (OG)' : '') : t.short;
      if (!by[k]) { by[k] = []; order.push(k); }
      by[k].push(g.min);
    });
    if (!order.length) return;
    html += '<div><span class="sc-sw" style="background:' + '#' + t.def.color.toString(16).padStart(6, '0') + '"></span>⚽ ' +
      order.map(function (k) { return k + ' ' + by[k].join(', '); }).join(' · ') + '</div>';
  });
  box.innerHTML = html; box.style.display = 'block';
}
// v2.24 extra time: halves 3 and 4 are 15 minutes each (a third of a normal half)
function halfLen() { return match.half >= 3 ? HALF_REAL_SECONDS / 3 : HALF_REAL_SECONDS; }
function halfBase() { return [0, 0, 45, 90, 105][match.half] || 0; }
function halfMins() { return match.half >= 3 ? 15 : 45; }
function matchMinute() { return halfBase() + halfMins() * clamp(match.clock / halfLen(), 0, 1.2); }
function displayClock() {
  var base = halfBase(), HL = halfLen(), HM = halfMins();
  if (match.clock > HL) {
    var overMin = Math.max(1, Math.ceil((match.clock - HL) / (HALF_REAL_SECONDS / 45)));
    return (base + HM) + "+" + overMin + "'";
  }
  var frac = clamp(match.clock / HL, 0, 1);
  var mins = base + frac * HM;
  var m = Math.floor(mins), s = Math.floor((mins - m) * 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function resetToFormation(kickoffTeam) {
  if (typeof clearSpray === 'function') clearSpray();
  teams.forEach(function (t) {
    t.players.forEach(function (p) {
      resetPose(p);
      var fp = t.formationPoint(p, new THREE.Vector3(0, 0, 0));
      if (fp.x * t.attackDir > -1) fp.x = -t.attackDir * Math.max(2.5, Math.abs(fp.x) * 0.4);
      if (p.role === 'GK') fp.x = -t.attackDir * (HALF_L - 1.2);
      p.pos.copy(fp);
      p.vel.set(0, 0, 0);
      p.throwIn = false;
      p.inHands = false;
      p.holdBall = 0;
      p.setPiece = null;
      setPieceAim = null;
      aimLine.visible = false;
    });
  });
  ball.pos.set(0, BALL_R, 0);
  ball.vel.set(0, 0, 0);
  ball.carrier = null;
  ball.kickCooldown = 0;
  ball.restartProtect = 0;
  var striker = null;
  kickoffTeam.players.forEach(function (p) { if (p.role === 'FW') striker = p; });
  if (!striker) striker = kickoffTeam.players[kickoffTeam.players.length - 1];
  striker.pos.set(-kickoffTeam.attackDir * 1.5, 0, 0.5);
  allPlayers().forEach(function(p){
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.y=Math.atan2(p.facing.x,p.facing.z);
  });
  ballMesh.position.copy(ball.pos);
  ball.lastTouchTeam = kickoffTeam;
}

// v2.27 WALKOUT: before kick-off both teams line up side by side facing the main stand, the referee in the middle;
// the camera slides along the line showing each player's name, number and rating. Any button skips it.
var WALK_Z = 5;
function startWalkout() {
  if (trainingMode || penaltyMode || !teams.length || match.shootout) return false;
  match.walkoutDone = true;
  match.clock = 0; pendingRestart = null;
  resetToFormation(home);
  var line = [];
  [home, away].forEach(function (t) {
    var ps = t.players.filter(function (p) { return !p.sentOff; });
    ps.forEach(function (p, i) {
      var side = t === home ? -1 : 1;
      p.pos.set(side * (1.8 + i * 1.15), 0, WALK_Z);
      p.vel.set(0, 0, 0); p.facing.set(0, 0, 1);
      resetPose(p);
      p.mesh.position.set(p.pos.x, 0, p.pos.z); p.mesh.rotation.y = 0;
      line.push(p);
    });
  });
  ball.pos.set(0, BALL_R, WALK_Z + 1.2); ball.vel.set(0, 0, 0); ball.carrier = null;
  ballMesh.position.copy(ball.pos);
  showEscorts(line);
  match.walkout = { t: 0, dur: 7.5, line: line.sort(function (a, b) { return a.pos.x - b.pos.x; }) };
  beginFreeze(7.5, 'walkout', '', '');
  showMessage(home.name.toUpperCase() + '  v  ' + away.name.toUpperCase(), fixtureTitle(match.fixture) + (touchMode ? '' : '   ·   K to skip'), 3.2);
  exciteCrowd(0.8); crowdReact('applause', 0.8); if (typeof mascotParty === 'function') mascotParty(4);
  showTifo();
  photogBurst(1, 10, 2.5); photogBurst(-1, 10, 2.5);
  return true;
}
// v2.28 TIFO (own idea): during the walkout the home fans unroll a giant banner over the far stand —
// the club colours in stripes, the name and a star. It rolls back up at kick-off.
var tifo = null;
function showTifo() {
  if (!tifo) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 400;
    var mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, side: THREE.DoubleSide, fog: true });
    var ang = Math.atan2(6.7, 13.6), L = 15.4;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(44, L), mat);
    var inset = HALF_W + 7;
    m.rotation.x = -(Math.PI / 2 - ang);
    var nY = Math.cos(ang), nZ = Math.sin(ang);
    m.position.set(0, 0.9 + 3.35 + nY * 2.45, -(inset + 6.8) + nZ * 2.45);
    scene.add(m);
    tifo = { m: m, c: c, t: 0, up: 0 };
  }
  var g = tifo.c.getContext('2d'), col1 = '#' + new THREE.Color(home.def.color || 0xe53935).getHexString(), col2 = '#' + new THREE.Color(home.def.shorts === home.def.color ? 0xffffff : (home.def.shorts || 0xffffff)).getHexString();
  if (col1 === col2) col2 = '#ffffff';
  for (var i = 0; i < 16; i++) { g.fillStyle = i % 2 ? col1 : col2; g.fillRect(i * 64, 0, 64, 400); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 110, 1024, 180);
  g.fillStyle = '#ffd54f'; g.font = 'bold 70px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('★', 512, 62);
  var nm = home.name.toUpperCase();
  g.font = 'bold 120px Arial Black, Arial';
  var w = g.measureText(nm).width; if (w > 960) g.font = 'bold ' + Math.floor(120 * 960 / w) + 'px Arial Black, Arial';
  g.fillStyle = '#ffffff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.strokeText(nm, 512, 205); g.fillText(nm, 512, 205);
  g.font = 'bold 44px Arial Black, Arial'; g.fillStyle = '#ffd54f';
  g.fillText(['TOGETHER WE RISE', 'OUR CLUB · OUR CITY', 'NEVER WALK ALONE', 'FOREVER ' + home.short][nameHash(home.name) % 4], 512, 340);
  tifo.m.material.map.needsUpdate = true;
  tifo.m.visible = true; tifo.t = 0; tifo.up = 0; tifo.m.scale.y = 0.02;
}
function updateTifo(dt) {
  if (!tifo || !tifo.m.visible) return;
  tifo.t += dt;
  if (match.walkout) tifo.m.scale.y = clamp(tifo.t / 1.6, 0.02, 1);           // unrolls from the front row up
  else { tifo.up += dt; tifo.m.scale.y = clamp(1 - tifo.up / 1.5, 0, 1); if (tifo.up > 1.5) tifo.m.visible = false; }
  // a gentle ripple in the breeze
  tifo.m.rotation.z = Math.sin(tifo.t * 1.3) * 0.004;
}
// v2.29 SEAGULLS (own idea): on dry days a few gulls circle over the stadium. At a stoppage they sometimes
// land on the grass — and scatter in a flurry of wings when the ball or a player comes near.
var gulls = null;
function buildGulls() {
  gulls = { list: [], mode: 'circle', t: 0, landAt: null, cd: rand(20, 50) };
  var white = new THREE.MeshLambertMaterial({ color: 0xf4f4f4 }), grey = new THREE.MeshLambertMaterial({ color: 0x9ea7b0 }), beak = new THREE.MeshLambertMaterial({ color: 0xffb300 });
  for (var i = 0; i < 7; i++) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), white); body.scale.set(1, 0.8, 2); g.add(body);
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), white); head.position.set(0, 0.1, 0.3); g.add(head);
    var bk = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), beak); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.09, 0.44); g.add(bk);
    var wl = new THREE.Group(), wr = new THREE.Group();
    var wgeo = new THREE.BoxGeometry(0.62, 0.02, 0.22);
    var ml = new THREE.Mesh(wgeo, grey); ml.position.x = -0.31; wl.add(ml);
    var mr = new THREE.Mesh(wgeo, grey); mr.position.x = 0.31; wr.add(mr);
    wl.position.set(-0.1, 0.05, 0); wr.position.set(0.1, 0.05, 0);
    g.add(wl); g.add(wr);
    g.scale.setScalar(1.4);
    scene.add(g);
    gulls.list.push({ g: g, wl: wl, wr: wr, ang: i / 7 * Math.PI * 2 + rand(-0.3, 0.3), r: rand(38, 62), h: rand(22, 34), sp: rand(0.12, 0.2), ph: rand(0, 6), pos: new THREE.Vector3(), vel: new THREE.Vector3(), state: 'fly' });
  }
}
function updateGulls(dt) {
  var on = teams.length && !weather.rain && !weather.snow && !weather.fog && !weather.night && !trainingMode && !penaltyMode;
  if (!gulls) { if (!on) return; buildGulls(); }
  gulls.list.forEach(function (b) { b.g.visible = on; });
  if (!on) return;
  gulls.t += dt;
  // a stoppage away from the ball: some of them come down
  if (gulls.mode === 'circle') {
    gulls.cd -= dt;
    if (gulls.cd <= 0 && match.state === 'freeze' && pendingRestart && !match.celebrate) {
      var sx = -Math.sign(ball.pos.x || 1) * rand(15, 35), sz = rand(-20, 20);
      gulls.mode = 'land'; gulls.landAt = new THREE.Vector3(sx, 0, sz); gulls.cd = rand(60, 120);
      if (Math.random() < 0.6) say(pickT(['The seagulls have come down for a look!', 'A few gulls have landed on the pitch — they are not moving for anyone.', 'Seagulls on the grass at Meridian Park!']), 1, 'calm');
    }
  }
  var near = false;
  if (gulls.mode === 'land') {
    allPlayers().forEach(function (p) { if (dist2d(p.pos.x, p.pos.z, gulls.landAt.x, gulls.landAt.z) < 7) near = true; });
    if (dist2d(ball.pos.x, ball.pos.z, gulls.landAt.x, gulls.landAt.z) < 10) near = true;
    if (near) { gulls.mode = 'scatter'; gulls.st = 0; crowdReact('ooh', 0.3); }
  }
  if (gulls.mode === 'scatter') { gulls.st += dt; if (gulls.st > 5) gulls.mode = 'circle'; }
  gulls.list.forEach(function (b, i) {
    var target, flap = 9;
    b.ang += b.sp * dt;
    var circ = new THREE.Vector3(Math.cos(b.ang) * b.r, b.h + Math.sin(gulls.t * 0.5 + b.ph) * 2, Math.sin(b.ang) * b.r * 0.75);
    if (gulls.mode === 'land') {
      var la = gulls.landAt, off = new THREE.Vector3(Math.cos(i * 2.4) * 1.6 * (1 + i * 0.25), 0.16, Math.sin(i * 2.4) * 1.6 * (1 + i * 0.25));
      target = la.clone().add(off);
    } else if (gulls.mode === 'scatter') {
      target = new THREE.Vector3(b.pos.x + Math.cos(i * 2.4) * 30, 30, b.pos.z + Math.sin(i * 2.4) * 30); flap = 16;
    } else target = circ;
    if (b.pos.lengthSq() === 0) b.pos.copy(circ);
    var to = target.clone().sub(b.pos), dl = to.length();
    var spd = gulls.mode === 'scatter' ? 14 : dl > 3 ? 11 : dl * 3;
    if (dl > 0.05) b.vel.lerp(to.multiplyScalar(spd / Math.max(dl, 0.001)), clamp(2.5 * dt, 0, 1));
    else b.vel.multiplyScalar(0.8);
    b.pos.addScaledVector(b.vel, dt);
    b.g.position.copy(b.pos);
    var sp = b.vel.length();
    if (sp > 0.3) b.g.rotation.y = Math.atan2(b.vel.x, b.vel.z);
    var landed = b.pos.y < 0.4 && sp < 1.2;
    var wa = landed ? -0.15 : Math.sin(gulls.t * flap + b.ph) * (sp > 6 ? 0.55 : 0.35);
    b.wl.rotation.z = wa; b.wr.rotation.z = -wa;
    b.wl.rotation.y = landed ? -1.4 : 0; b.wr.rotation.y = landed ? 1.4 : 0;     // wings folded back along the body on the ground
    var ws = landed ? 0.6 : 1; b.wl.scale.x = ws; b.wr.scale.x = ws;
    if (landed) { b.g.position.y = 0.16 + Math.abs(Math.sin(gulls.t * 3 + b.ph)) * 0.02; }   // pecking about
  });
  if (window.__fsDebug) window.__fsDebug.gullMode = gulls.mode;
}
// v2.31 MATCHDAY MASCOTS (own idea): a child in a club tracksuit stands in front of every player at the line-up
var escorts = [], escortBatches = [];
function makeKid(def,i) {
  var g=new THREE.Group(), skin=SKIN_TONES[i%SKIN_TONES.length], hair=FAN_HAIR[(i*5+1)%6];
  var navy=0x15233a, white=0xfffafa, top=def.color;
  g.scale.setScalar(.94+(i*7%9)*.017);
  var head=pivotAt(g,0,1.076,0);
  plush(g,skin,0,.94,0,.061,.09,.06);
  plush(g,top,0,.77,0,.167,.235,.12);
  plush(g,white,0,.935,0,.107,.025,.084);
  shirtPatch(g,def,.786,.121,.114);
  plush(head,skin,0,0,0,.137,.155,.136);
  plush(head,hair,0,.077,-.028,.152,.105,.147);
  if(i%4===0) plush(head,hair,0,.118,-.146,.094,.098,.088);
  if(i%4===1) plush(head,hair,0,.053,-.097,.153,.177,.094);
  for(var j=-2;j<=2;j++){
    var r=i%4===2?.055:.041;
    plush(head,hair,j*.048,.116+.016*Math.sin(i+j),.081-j*j*.009,r,.048,r);
  }
  var arms=[];
  [-1,1].forEach(function(d){
    plush(head,skin,d*.131,-.014,0,.028,.038,.023);
    plush(head,0x261821,d*.052,.003,.126,.014,.02,.009);
    plush(head,white,d*.052-.004,.009,.134,.004,.005,.003);
    plush(head,hair,d*.055,.038,.122,.026,.005,.007).rotation.z=-d*.13;
    plush(head,0x743f35,d*.014,-.058,.127,.018,.004,.004).rotation.z=d*.28;
    var arm=pivotAt(g,d*.152,.89,0);arms.push(arm);
    plush(arm,top,0,-.068,0,.061,.11,.064);
    plush(arm,white,0,-.135,0,.054,.018,.058);
    plush(arm,skin,0,-.212,0,.039,.12,.04);
    plush(arm,skin,0,-.327,.009,.044,.057,.045);
    plush(g,skin,d*.084,.33,0,.058,.17,.061);
    plush(g,navy,d*.081,.51,0,.086,.16,.1);
    plush(g,white,d*.088,.168,0,.054,.142,.053);
    plush(g,top,d*.088,.256,0,.056,.027,.054);
    plush(g,navy,d*.089,.056,.036,.066,.056,.118);
    plush(g,white,d*.089,.019,.036,.068,.019,.12);
  });
  plush(head,skin,0,-.023,.132,.017,.019,.018);
  g.userData.head=head;g.userData.arms=arms;g.userData.wave=i%3===0;
  return g;
}
// Shape the bind mesh once. Move eyes and brows with the face, leaving
// the hairline in place so all fitted styles still follow the head bone.
var juniorShapes=new WeakMap();
function juniorShape(source,brow) {
  if(juniorShapes.has(source)) return juniorShapes.get(source);
  var geo=source.clone(), pt=geo.attributes.position;
  for(var i=0;i<pt.count;i++){
    var x=pt.getX(i), y=pt.getY(i), z=pt.getZ(i);
    if(y<1.565 || Math.abs(x)>.13 || z<0) continue;
    var front=smooth01(z/.05), lower=front*smooth01((1.702-y)/.086);
    var cheeks=front*Math.exp(-Math.pow((y-1.665)/.031,2));
    var eyeLine=front*Math.exp(-Math.pow((y-1.70)/.045,2));
    pt.setXYZ(i,x*(1+.033*cheeks-.046*lower),y+.009*lower-.004*eyeLine+(brow ? .006-(y-1.71)*.39 : 0),
      z+.002*cheeks*smooth01(Math.abs(x)/.045)-.003*lower);
  }
  juniorShapes.set(source,geo);
  return geo;
}
function juniorEscort(team,i){
  var styles=['hair_simpleparted','hair_buns','curls','hair_long','hair_buzzedfemale','hair_buzzed'];
  var height=.685+(i*7%11)*.007;
  var h=makeModelHuman(team.kitMat,team.shortsMat,team.sockMat,undefined,undefined,
    {junior:true,style:styles[i%styles.length],seed:1341567+i*157391,h:height,w:height*.94},false);
  h.junior=true;
  h.group.userData.escort=h;
  scene.add(h.group);
  return h.group;
}
function showEscorts(line) {
  hideEscorts();
  line.forEach(function (p, i) {
    var k = FOOT ? juniorEscort(p.team,i) : makeKid(p.team.def,i);
    k.position.set(p.pos.x, 0, p.pos.z + 0.55);
    k.userData.wave=i%3===0; k.rotation.y = 0; k.userData.ph = Math.random() * 6;
    escorts.push(k);
  });
  if(FOOT) return;
  // Keep the animated skeletons off scene and draw one batch per fabric.
  var groups=new Map();
  escorts.forEach(function(k){
    k.traverse(function(o){
      if(!o.isMesh) return;
      if(!groups.has(o.material)) groups.set(o.material,[]);
      groups.get(o.material).push(o);
    });
  });
  groups.forEach(function(parts,mat){
    var mesh=new THREE.InstancedMesh(parts[0].geometry,mat,parts.length);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    escortBatches.push({mesh:mesh,parts:parts});
  });
}
function hideEscorts() {
  escorts.forEach(function(k){
    var h=k.userData.escort;
    if(!h) return;
    scene.remove(k);h.mixer.stopAllAction();
    k.traverse(function(o){
      if(o.isSkinnedMesh) o.skeleton.dispose();
      if(o.isMesh && o.material.userData.escortOwned) o.material.dispose();
    });
  });
  escortBatches.forEach(function(b){scene.remove(b.mesh);b.mesh.dispose();});
  escortBatches=[]; escorts=[];
}
function updateEscorts(dt) {
  if (!escorts.length) return;
  var t = performance.now() / 1000;
  escorts.forEach(function(k){
    var u=k.userData, phase=t+u.ph, wave=u.wave ? smooth01((Math.sin(phase*1.55)+.45)*1.5) : 0;
    if(u.escort){
      var h=u.escort;
      h.head.rotation.y=.32*Math.sin(phase*1.6);
      h.head.rotation.x=-.32+.07*Math.sin(phase*2);
      h.armL.rotation.z=wave*1.65;
      h.armL.rotation.x=-.38*wave;
      h.elbowL.rotation.z=wave*(.94+.32*Math.sin(phase*10));
      h.elbowL.rotation.x=-.42*wave;
      return;
    }
    u.head.rotation.y=.38*Math.sin(phase*1.6);
    u.head.rotation.x=-.12+.09*Math.cos(phase*2);
    k.rotation.y=.11*Math.sin(phase);
    u.arms[0].rotation.z=-.18-.09*Math.sin(phase*3);
    u.arms[1].rotation.z=.18+wave*(2.3+.32*Math.sin(phase*10));
    k.updateMatrixWorld();
  });
  escortBatches.forEach(function(b){
    b.parts.forEach(function(o,i){b.mesh.setMatrixAt(i,o.matrixWorld);});
    b.mesh.instanceMatrix.needsUpdate=true;
  });
}
// v2.31 FLOODLIGHT FAILURE (own idea): now and then at a night match the lights go out. Play stops, the fans
// switch on their phone torches all round the stadium, then the floodlights flicker back to life to a big cheer.
var phoneLights = null;
function buildPhoneLights() {
  var n = LOW_GFX ? 350 : 900, pos = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) {
    var side = i % 4, u = Math.random() < 0.6 ? rand(0.5, 13) : rand(16, 26.5);
    var y = u < 14 ? 0.9 + u * 0.49 + 1.2 : 9.2 + (u - 15.4) * 0.73 + 1.2;
    var along = rand(-1, 1);
    if (side < 2) { var zs = side ? 1 : -1; pos[i * 3] = along * (HALF_L + 8); pos[i * 3 + 1] = y; pos[i * 3 + 2] = zs * (HALF_W + 7 + u); }
    else { var xs = side === 2 ? 1 : -1; pos[i * 3] = xs * (HALF_L + 7 + u); pos[i * 3 + 1] = y; pos[i * 3 + 2] = along * (HALF_W + 6); }
  }
  var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  phoneLights = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.0, map: SPARK_TEX, color: 0xeaf4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  phoneLights.frustumCulled = false; phoneLights.visible = false;
  scene.add(phoneLights);
}
function startBlackout() {
  if (match.blackout || match.state !== 'play') return;
  if (!phoneLights) buildPhoneLights();
  match.blackout = { t: 0 };
  ball.carrier = null; ball.vel.set(0, 0, 0);
  beginFreeze(9.5, 'play', '💡 FLOODLIGHT FAILURE', 'The lights have gone out — play is stopped');
  crowdReact('ooh', 1); exciteCrowd(0.6);
  say(pickT(['And the lights have gone out! We cannot see a thing!', 'Floodlight failure! Play has to stop.', 'Oh dear — total darkness at Meridian Park!']), 3, 'excited');
}
function updateBlackout(dt) {
  if (teams.length && weather.night && !match.blackout && !match.blackoutDone && match.state === 'play' && !trainingMode && !penaltyMode && !match.shootout) {
    if (match.blackoutAt === undefined) match.blackoutAt = (Math.random() < 0.16 || /[?&]blackout/.test(location.search)) ? rand(halfLen() * 0.25, halfLen() * 0.8) : -1;
    if (match.blackoutAt > 0 && match.half === 1 && match.clock > match.blackoutAt) { match.blackoutDone = true; startBlackout(); }
  }
  var b = match.blackout;
  if (!b) return;
  b.t += dt;
  // lights: out at once, then a flicker near the end, then back on
  var on = b.t > 8.6 || (b.t > 7.2 && b.t < 7.5) || (b.t > 7.9 && b.t < 8.1);
  hemi.intensity = on ? 0.55 : 0.07; sun.intensity = on ? 1.0 : 0.04;
  floodHeads.forEach(function (h) { h.material.color.set(on ? 0xfff8d0 : 0x1a1a1a); });
  phoneLights.visible = true;
  var fade = b.t < 1.5 ? b.t / 1.5 : b.t > 8.6 ? Math.max(0, 1 - (b.t - 8.6) / 1.2) : 1;
  phoneLights.material.opacity = fade * (0.75 + Math.sin(b.t * 9) * 0.1);
  phoneLights.rotation.y = Math.sin(b.t * 0.7) * 0.002;             // torches sway a little
  if (b.t > 8.6 && !b.cheered) { b.cheered = true; crowdReact('cheer', 0.9); exciteCrowd(0.9); say(pickT(['And there they are — the lights are back!', 'Let there be light! The crowd love it.']), 2, 'excited'); }
  if (b.t > 9.8) { match.blackout = null; phoneLights.visible = false; applyWeather(); }
}
function walkTag(p) {
  var t = document.getElementById('walk-tag');
  if (!t) {
    t = document.createElement('div'); t.id = 'walk-tag';
    t.style.cssText = 'position:absolute;left:50%;bottom:16%;transform:translateX(-50%);background:linear-gradient(90deg,rgba(10,16,28,.92),rgba(20,34,58,.92));color:#fff;border-radius:8px;padding:7px 16px;font:700 16px system-ui,sans-serif;letter-spacing:.5px;z-index:7;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.5);pointer-events:none';
    (el.statsPanel.parentNode || document.body).appendChild(t);
  }
  if (!p) { t.style.display = 'none'; return; }
  var col = '#' + new THREE.Color(p.team.def.color || 0xffffff).getHexString();
  t.innerHTML = '<span style="display:inline-block;width:6px;height:18px;background:' + col + ';vertical-align:middle;margin-right:9px;border-radius:2px"></span>' +
    '<span style="color:#ffd54f">' + (p.num || '') + '</span> ' + p.name.toUpperCase() +
    ' <span style="color:#90a4ae;font-size:12px;margin-left:6px">' + p.role + ' · ' + p.team.short + (p.data && p.data.ovr ? ' · ' + p.data.ovr : '') + '</span>';
  t.style.display = 'block';
}
function endWalkout() {
  match.walkout = null; walkTag(null); hideEscorts();
  var mmW = document.getElementById('minimap'); if (mmW) mmW.style.visibility = '';
  ring.visible = true; marker.visible = true;
  startCoinToss();
}
// v2.30 COIN TOSS: the referee flips a coin in the centre circle; the winner kicks off, the other side starts the second half
var coinMesh = null;
function startCoinToss() {
  var win = Math.random() < 0.5 ? home : away;
  match.firstKick = win;
  resetToFormation(win);
  if (!coinMesh) {
    var gold = new THREE.MeshLambertMaterial({ color: 0xffc21a, emissive: 0x5a3c00 });
    coinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 28), gold);
    scene.add(coinMesh);
  }
  coinMesh.visible = true; coinMesh.position.set(0.4, 1.4, 1.2);
  match.coin = { t: 0, win: win };
  beginFreeze(2.9, 'coin', '🪙 COIN TOSS', '');
}
function updateCoin(dt) {
  var c = match.coin;
  if (!c || !coinMesh) return;
  c.t += dt;
  var u = Math.min(1, c.t / 1.3);
  coinMesh.position.y = 1.4 + Math.sin(u * Math.PI) * 2.2 - (u >= 1 ? 1.385 : 0) * Math.min(1, (c.t - 1.3) * 8);
  if (u >= 1) coinMesh.position.y = Math.max(0.02, coinMesh.position.y);
  coinMesh.rotation.x = u < 1 ? c.t * 28 : (c.win === home ? 0 : Math.PI);
  if (c.t > 1.35 && !c.said) {
    c.said = true;
    showMessage('🪙 ' + c.win.name.toUpperCase() + ' WIN THE TOSS', c.win.short + ' kick off · ' + kickoffSub(), 1.6);
    whistle(1);
  }
}
function endCoinToss() {
  match.coin = null; if (coinMesh) coinMesh.visible = false;
  beginFreeze(0.6, 'play', '', '');
}
function beginFreeze(seconds, after, mainHTML, sub) {
  match.state = 'freeze';
  match.freezeTimer = seconds;
  match.afterFreeze = after;
  if (mainHTML) showMessage(mainHTML, sub, seconds);
}

// ---------- v2.19 sparks: fireworks over the stands, flames behind a striker who is on fire ----------
var SPARK_TEX = (function () {
  var c = document.createElement('canvas'); c.width = c.height = 32;
  var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
})();
function makeSparks(n, size) {
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) pos[i * 3 + 1] = -100;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: size, map: SPARK_TEX, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  pts.frustumCulled = false;
  scene.add(pts);
  pts.userData = { n: n, vel: new Float32Array(n * 3), life: new Float32Array(n), base: new Float32Array(n * 3), grav: new Float32Array(n), next: 0 };
  return pts;
}
var fwSparks = makeSparks(2400, 2.8), fireSparks = makeSparks(500, 0.35);
function spark(sys, x, y, z, vx, vy, vz, life, c, grav) {
  var u = sys.userData, i = u.next; u.next = (i + 1) % u.n;
  var P = sys.geometry.attributes.position.array;
  P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
  u.vel[i * 3] = vx; u.vel[i * 3 + 1] = vy; u.vel[i * 3 + 2] = vz;
  u.life[i] = life; u.grav[i] = grav === undefined ? -6 : grav;
  u.base[i * 3] = c.r; u.base[i * 3 + 1] = c.g; u.base[i * 3 + 2] = c.b;
}
function stepSparks(sys, dt) {
  var u = sys.userData, P = sys.geometry.attributes.position.array, C = sys.geometry.attributes.color.array, any = false;
  for (var i = 0; i < u.n; i++) {
    if (u.life[i] <= 0) continue;
    any = true;
    u.life[i] -= dt;
    if (u.life[i] <= 0) { P[i * 3 + 1] = -100; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 0; continue; }
    u.vel[i * 3 + 1] += u.grav[i] * dt;
    u.vel[i * 3] *= 1 - 0.9 * dt; u.vel[i * 3 + 1] *= 1 - 0.9 * dt; u.vel[i * 3 + 2] *= 1 - 0.9 * dt;
    P[i * 3] += u.vel[i * 3] * dt; P[i * 3 + 1] += u.vel[i * 3 + 1] * dt; P[i * 3 + 2] += u.vel[i * 3 + 2] * dt;
    var f = Math.min(1, u.life[i] * 1.5);
    C[i * 3] = u.base[i * 3] * f; C[i * 3 + 1] = u.base[i * 3 + 1] * f; C[i * 3 + 2] = u.base[i * 3 + 2] * f;
  }
  if (any) { sys.geometry.attributes.position.needsUpdate = true; sys.geometry.attributes.color.needsUpdate = true; }
}
var FW_COLS = [0xff5252, 0xffd740, 0x69f0ae, 0x40c4ff, 0xe040fb, 0xffffff, 0xff9100];
function fireworkBurst(x, y, z, colHex) {
  var c = new THREE.Color(colHex || FW_COLS[(Math.random() * FW_COLS.length) | 0]);
  for (var k = 0; k < 150; k++) {
    var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 9 + Math.random() * 3;
    spark(fwSparks, x, y, z, sp * Math.sin(ph) * Math.cos(th), sp * Math.cos(ph), sp * Math.sin(ph) * Math.sin(th), 1.6 + Math.random() * 0.6, c, -5);
  }
  if (typeof crowdReact === 'function' && Math.random() < 0.3) crowdReact('cheer', 0.3);
}
var fireworkShow = null;
function startFireworks(seconds, team) {
  fireworkShow = { t: seconds, next: 0, cols: team && team.def && team.def.color !== undefined ? [team.def.color, 0xffffff, 0xffd740] : null };
}
function updateSparks(dt) {
  if (fireworkShow) {
    fireworkShow.t -= dt; fireworkShow.next -= dt;
    if (fireworkShow.next <= 0) {
      fireworkShow.next = 0.18 + Math.random() * 0.3;
      // burst in the top part of whatever the camera is looking at, far away so they look like they are over the stadium
      var cols = fireworkShow.cols, D = rand(38, 55);
      var fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      var right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd).normalize();
      var bp = camera.position.clone().addScaledVector(fwd, D).addScaledVector(right, rand(-0.55, 0.55) * D).addScaledVector(up, rand(0.12, 0.3) * D);
      bp.y = Math.max(bp.y, 14);
      fireworkBurst(bp.x, bp.y, bp.z, cols ? cols[(Math.random() * cols.length) | 0] : null);
    }
    if (fireworkShow.t <= 0) fireworkShow = null;
  }
  // a striker who is on fire leaves flames behind him
  if (teams.length) teams.forEach(function (t) { t.players.forEach(function (p) {
    if (!p.onFire || p.sentOff || !p.mesh || !p.mesh.visible) return;
    var n = (p.vel.lengthSq() > 4 ? 3 : 1);
    for (var k = 0; k < n; k++) spark(fireSparks, p.pos.x + rand(-0.25, 0.25), rand(0.05, 0.4), p.pos.z + rand(-0.25, 0.25), -p.vel.x * 0.15 + rand(-0.3, 0.3), rand(1.2, 2.6), -p.vel.z * 0.15 + rand(-0.3, 0.3), rand(0.35, 0.6), Math.random() < 0.5 ? FIRE_A : FIRE_B, 0.5);
  }); });
  stepSparks(fwSparks, dt); stepSparks(fireSparks, dt);
}
var FIRE_A = new THREE.Color(0xff6d00), FIRE_B = new THREE.Color(0xffc400);

// ---------- v2.17 VAR ----------
// whoever touches the ball next decides what VAR remembers about the last pass
function varTouch(p) {
  if (match.varPending && p.team !== match.varPending.team) match.varPending = null;   // defenders have it back: the move is over
  var vs = ball.varSnap;
  if (!vs) return;
  ball.varSnap = null;
  if (match.state !== 'play' || p.team !== vs.team) return;
  var e = vs.list.filter(function (q) { return q.p === p; })[0];
  if (e) match.varPending = { team: vs.team, p: p, off: e.off, x: e.x, lineX: vs.lineX, spot: p.pos.clone() };
  if (e && window.__fsDebug) window.__fsDebug.varPend = (window.__fsDebug.varPend || 0) + 1;
}
var varLines = null;
function showVarLines(vp) {
  if (!varLines) {
    varLines = new THREE.Group();
    var mk = function (col) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, HALF_W * 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 5; varLines.add(m); return m;
    };
    varLines.def = mk(0x2f7bff); varLines.atk = mk(0xff3030);
    scene.add(varLines);
  }
  varLines.def.position.x = vp.lineX;
  varLines.atk.position.x = vp.x;
  varLines.visible = true;
}
function startVarCheck(team, scorer, vp) {
  match.var = { team: team, scorer: scorer, vp: vp };
  ball.vel.set(0, 0, 0);
  showVarLines(vp);
  whistle(1);
  say(pickT(['Hold on… VAR is having a look at this.', 'Wait — they are checking it for offside.', 'The goal is under review. Was he offside?']), 2, false);
  beginFreeze(3.8, 'var', '📺 VAR CHECK', 'Possible offside — ' + vp.p.name);
  if (window.__fsDebug) (window.__fsDebug.varLog = window.__fsDebug.varLog || []).push(vp.off ? 'offside' : 'onside');
}
function finishVarCheck() {
  var v = match.var; match.var = null;
  if (varLines) varLines.visible = false;
  if (!v) { match.state = 'play'; return; }
  if (v.vp.off) {
    var defT = otherTeam(v.team);
    exciteCrowd(defT.isUser ? 0.8 : 0.3, defT === home ? 'home' : 'away');
    say(pickT(['No goal! ' + v.vp.p.name + ' was offside — VAR rules it out.', 'Disallowed! Just offside, by a whisker.', 'VAR says no — the goal is chalked off.']), 3, 'excited');
    var sp = v.vp.spot;
    queueRestart(defT, new THREE.Vector3(clamp(sp.x, -HALF_L + 2, HALF_L - 2), 0, clamp(sp.z, -HALF_W + 2, HALF_W - 2)),
      '❌ NO GOAL — OFFSIDE', 'VAR: ' + v.vp.p.name + ' was offside · free kick to ' + defT.name, 'freekick', 2.6);
  } else {
    match.varDone = true;
    scoreGoal(v.team, v.scorer);
    match.varDone = false;
    say(pickT(['The goal stands! He was level — onside.', 'VAR checks it… GOAL! It stands!']), 3, 'excited');
  }
}

// ---------- Goals ----------
function scoreGoal(scoringTeam, scorer) {
  goalNets.forEach(function(net){
    if(net.side!==Math.sign(ball.pos.x)) return;
    net.z=ball.pos.z; net.y=ball.pos.y;
    net.t=-1.7/Math.max(7,Math.abs(ball.vel.x));
    net.power=net.side*clamp(ball.vel.length()*.045,.45,1.28);
  });
  if (match.shootout) { shootoutResult(scoringTeam === match.shootout.team); return; }
  var vpG = match.varPending;
  if (vpG && vpG.team === scoringTeam && !match.varDone && !trainingMode) { match.varPending = null; startVarCheck(scoringTeam, scorer, vpG); return; }
  match.varPending = null;
  if (trainingMode) {
    trainXP(scorer || controlledPlayer, 'shoot', 18);
    if (trainingTargetHit(ball.pos.z, ball.pos.y)) { trainXP(scorer || controlledPlayer, 'shoot', 12); ball.carrier = null; ball.pos.set(-8 * home.attackDir, BALL_R, rand(-8, 8)); ball.vel.set(0, 0, 0); return; }
    showMessage('GOAL!', 'lovely finish — again!', 2);
    exciteCrowd(0.6);
    ball.carrier = null;
    ball.pos.set(-8, BALL_R, rand(-8, 8));
    ball.vel.set(0, 0, 0);
    return;
  }
  scoringTeam.score++;
  objGoal(scoringTeam, scorer); milestoneGoal(scoringTeam, scorer); puskasRealGoal(scoringTeam, scorer);
  // v2.28 keep this goal for the full-time highlights
  if (replayBuf.length >= 8) (match.highlights = match.highlights || []).push({ frames: replayBuf.slice(-120), who: scorer ? scorer.name : 'Own goal', min: minuteLabel(), team: scoringTeam.short, score: (scoringTeam === home ? scoringTeam.score + '–' + away.score : home.score + '–' + scoringTeam.score) });
  (match.goalLog = match.goalLog || []).push({ team: scoringTeam, name: scorer ? scorer.name : null, og: !!(scorer && scorer.team !== scoringTeam), min: minuteLabel() });
  updateScorers();
  photogBurst(scoringTeam.attackDir, 26, 4.5);
  if (scoringTeam === home) mascotParty(8);
  el.scoreHome.textContent = home.score;
  el.scoreAway.textContent = away.score;
  exciteCrowd(scoringTeam.isUser ? 1.0 : 0.75, scoringTeam === home ? 'home' : 'away'); flashBoards(scoringTeam);
  whistle(1);
  statsFor(scoringTeam).onT++;
  markShot(scoringTeam, 'goal', !!(scorer && scorer.team !== scoringTeam));
  match.stoppages++;
  if (scorer) {
    match.scorerCounts = match.scorerCounts || {};
    match.scorerCounts[scorer.name] = (match.scorerCounts[scorer.name] || 0) + 1;
    var nG = match.scorerCounts[scorer.name];
    if (nG === 2 && !scorer.onFire) {
      // v2.19 two goals: he is ON FIRE — flames at his feet and sharper finishing for the rest of the match
      scorer.onFire = true;
      scorer.shootSkill = clamp((scorer.shootSkill || 0.6) + 0.1, 0, 0.97);
      setTimeout(function () { say(pickT([scorer.name + ' is ON FIRE!', 'Two for ' + scorer.name + ' — he is on fire today!', 'You cannot stop ' + scorer.name + ' — he is red hot!']), 2, 'excited'); }, 2600);
    }
    if (nG === 3) {
      match.hatTrick = scorer.name;
      setTimeout(function () { throwHats(70); }, 2900);   // v2.34 hats rain down
      setTimeout(function () { showMessage('⚽⚽⚽ HAT-TRICK!', scorer.name + ' — he takes the match ball home!', 2.6); say('HAT-TRICK! ' + scorer.name + ' has three! The match ball is his!', 3, 'excited'); exciteCrowd(1.0); }, 2700);
      if (window.__fsDebug) window.__fsDebug.hatTricks = (window.__fsDebug.hatTricks || 0) + 1;
    }
    scorer.matchRating = clamp((scorer.matchRating || 6) + 1.0, 4, 10);
    // assist: the previous teammate to touch it
    if (ball.prevKicker && ball.prevKicker !== scorer && ball.prevKicker.team === scoringTeam) {
      ball.prevKicker.matchRating = clamp((ball.prevKicker.matchRating || 6) + 0.6, 4, 10);
    }
    var cz = scorer.pos.z >= 0 ? HALF_W - 4 : -HALF_W + 4;
    var styles = ['knee', 'knee', 'aeroplane', 'roar', 'pointSky', 'dance', 'cool', 'yes', 'siu', 'shirt', 'zen', 'heart', 'think', 'flip', 'armsWide'];
    match.celebrate = {
      p: scorer, t: 4.25, dur: 4.25, tx: scoringTeam.attackDir * (HALF_L - 5), tz: cz,
      style: styles[(Math.random() * styles.length) | 0], phase: 'run'
    };
  } else {
    startReplay();
  }
  sayGoal(scorer ? scorer.name : null, scoringTeam.name, scoringTeam);
  momentumKick(scoringTeam, 0.35);
  if (weather.night && scoringTeam.isUser) startFireworks(4, scoringTeam);
  var scorerTxt = scorer ? scorer.name + ' scores for ' + scoringTeam.name + '!' : scoringTeam.name + ' score!';
  beginFreeze(scorer ? 8.45 : 5.4, 'kickoff-' + (scoringTeam === home ? 'away' : 'home'));
  showMessage('GOAL!', scorerTxt + (scorer && scoringTeam.isUser ? (touchMode ?
    '  ·  tap a celebration below!' : '  ·  pick a celebration: press 0–9, - or =') : ''), 2.6);      // short, so the celebration can be seen
}

// ---------- v2.2 goal celebrations ----------
// v2.15 famous celebrations, built from poses (works for every body type)
function customCeleb(sc, cel, since, dt) {
  if (cel.poseT0 === undefined) {
    cel.poseT0 = since;
    // give the famous ones time to play out (the stoppage waits for them)
    var need = 3.2 - cel.t;
    if (need > 0) { cel.t += need; cel.dur += need; if (match.state === 'freeze') match.freezeTimer += need; }
  }
  var u = since - cel.poseT0, st = cel.style, h = sc.human, sy = (h.group && h.group.scale.y) || 1;
  var tf = new THREE.Vector3(Math.sign(cel.tx) * HALF_L - sc.pos.x, 0, Math.sign(cel.tz) * (HALF_W + 6) - sc.pos.z).normalize();
  // Messi and Rashford walk slowly toward the fans while they do it
  var walk = (st === 'pointSky' || st === 'think') && u < 2.2;
  if (walk) movePlayer(sc, tf.clone().multiplyScalar(0.3), false, dt);
  else { sc.vel.multiplyScalar(Math.pow(0.02, dt)); movePlayer(sc, new THREE.Vector3(), false, dt); }
  sc.facing.lerp(tf, clamp(4 * dt, 0, 1)).normalize();
  var yaw = Math.atan2(sc.facing.x, sc.facing.z);
  sc.mesh.rotation.order = 'YXZ'; sc.mesh.rotation.x = 0; sc.mesh.rotation.y = yaw;
  sc.mesh.position.set(sc.pos.x, 0, sc.pos.z);
  if (st === 'siu') {
    // run in facing away, jump, spin half a turn in the air, land feet apart, arms down and out: SIU!
    if (u < 0.3) { sc.mesh.rotation.y = yaw + Math.PI; holdPose(h, POSE.crouchPrep, false, smooth01(u / 0.3)); }
    else if (u < 0.95) {
      var s1 = (u - 0.3) / 0.65;
      sc.mesh.position.y = 4 * 0.8 * s1 * (1 - s1);
      sc.mesh.rotation.y = yaw + Math.PI * (1 - smooth01(s1));
      holdPose(h, POSE.armsUp, false, 1);
    } else {
      holdPose(h, POSE.siuLand, false, smooth01((u - 0.95) / 0.12));
      if (u > 1.0 && u < 1.25) sc.mesh.position.y = -0.08 * sy * Math.sin((u - 1.0) / 0.25 * Math.PI);   // knees give on landing
      if (!cel.said) { cel.said = true; say(pickT(CELEB_LINES.siu), 3, 'excited'); exciteCrowd(1); crowdReact('cheer', 0.9); }
    }
  } else if (st === 'flip') {
    if (u < 0.25) holdPose(h, POSE.crouchPrep, false, smooth01(u / 0.25));
    else if (u < 1.05) {
      var s2 = (u - 0.25) / 0.8, th = Math.PI * 2 * smooth01(s2), c = 0.9 * sy;
      sc.mesh.rotation.x = th;                       // forward somersault around his middle
      sc.mesh.position.y = 4 * 1.1 * s2 * (1 - s2) + c - c * Math.cos(th);
      sc.mesh.position.x -= sc.facing.x * c * Math.sin(th);
      sc.mesh.position.z -= sc.facing.z * c * Math.sin(th);
      holdPose(h, POSE.tuck, false, Math.sin(Math.PI * s2));
    } else holdPose(h, POSE.armsUp, false, smooth01((u - 1.05) / 0.2));
  } else if (st === 'zen') {
    // Haaland: sits down cross-legged, hands resting on his knees, eyes closed, breathing slowly — meditating
    var kz = smooth01(u / 0.6);
    var br = 0.5 + 0.5 * Math.sin(Math.max(0, u - 0.9) * 2.2);   // slow breaths
    poseKF(h, [[0, POSE.zen], [1, POSE.zenDeep]], br * smooth01((u - 0.9) / 0.6), false, kz);
    sc.mesh.position.y = -0.74 * sy * kz + 0.012 * sy * br;
  } else if (st === 'pointSky') {
    // Messi: both fingers to the sky, looking up, pumping them as he walks
    poseKF(h, [[0, POSE.pointSky], [0.35, POSE.pointSkyPump], [0.7, POSE.pointSky], [1.05, POSE.pointSkyPump], [1.4, POSE.pointSky]], u % 1.4, false, smooth01(u / 0.3));
  } else if (st === 'shirt') {
    // Messi at the Bernabéu: shirt pulled off and held up to the crowd, turning so everyone sees the name
    poseKF(h, [[0, POSE.shirt], [0.5, POSE.shirtUp]], u, false, smooth01(u / 0.3));
    sc.mesh.rotation.y = yaw + Math.sin(u * 2.2) * 0.35;
  } else if (st === 'heart') {
    // Bale: heart at the chest, then pushed out to the fans
    poseKF(h, [[0, POSE.heart], [0.8, POSE.heart], [1.2, POSE.heartOut], [1.9, POSE.heartOut], [2.3, POSE.heart]], u, false, smooth01(u / 0.3));
  } else if (st === 'armsWide') {
    // Bellingham: arms out, chest out, slowly turning to soak it in
    holdPose(h, POSE.armsWide, false, smooth01(u / 0.3));
    sc.mesh.rotation.y = yaw + Math.sin(u * 1.4) * 0.45;
  } else if (st === 'think') {
    holdPose(h, POSE.think, false, smooth01(u / 0.3));
    sc.mesh.rotation.y = yaw + Math.sin(u * 1.8) * 0.2;
  } else {
    holdPose(h, POSE[st], false, smooth01(u / 0.3));
  }
}
var CELEB_KEYS = { KeyK: 'knee', Space: 'dance', KeyL: 'aeroplane', KeyQ: 'cool', KeyE: 'pointSky',
  Digit1: 'knee', Digit2: 'siu', Digit3: 'pointSky', Digit4: 'shirt', Digit5: 'cool', Digit6: 'zen', Digit7: 'heart', Digit8: 'think', Digit9: 'flip', Digit0: 'armsWide', Minus: 'dance', Equal: 'aeroplane' };
// v2.15 the celebration menu (tap or number keys) — famous ones by the player who made them famous
var CELEB_MENU = [['1', 'knee', 'Knee slide'], ['2', 'siu', 'SIU jump (Ronaldo)'], ['3', 'pointSky', 'Point to the sky (Messi)'], ['4', 'shirt', 'Show the shirt (Messi)'],
  ['5', 'cool', 'Arms folded (Mbappé)'], ['6', 'zen', 'Meditate (Haaland)'], ['7', 'heart', 'Heart hands (Bale)'], ['8', 'think', 'Thinking (Rashford)'],
  ['9', 'flip', 'Front flip (Klose)'], ['0', 'armsWide', 'Arms wide (Bellingham)'], ['-', 'dance', 'Dance'], ['=', 'aeroplane', 'Aeroplane']];
var CUSTOM_CELEB = { siu: 1, shirt: 1, zen: 1, heart: 1, think: 1, flip: 1, armsWide: 1, pointSky: 1 };
var celebPick = null;
function showCelebMenu(on) {
  var m = document.getElementById('celeb-picker');
  if (!m) return;
  if (on && !m.childElementCount) {
    CELEB_MENU.forEach(function (c) {
      var bt = document.createElement('div');
      bt.className = 'cbtn';
      bt.innerHTML = (touchMode ? '' : '<b>' + c[0] + '</b> ') + c[2];
      var pick = function (e) { e.preventDefault(); e.stopPropagation(); celebPick = c[1]; };
      bt.addEventListener('touchstart', pick, { passive: false });
      bt.addEventListener('mousedown', pick);
      m.appendChild(bt);
    });
  }
  m.style.display = on ? 'flex' : 'none';
}
var CELEB_LINES = {
  siu: ['SIUUUU! The famous jump — and the crowd roar it with him!', 'He spins in the air… SIUUU!'],
  pointSky: ['Both fingers to the sky — a dedication.', 'He points to the heavens.'],
  shirt: ['He holds the shirt up to the fans — remember the name!', 'Showing the crowd the shirt. What a moment.'],
  cool: ['Arms folded. Ice cold.', 'Arms crossed, not even smiling. Cool as you like.'],
  zen: ['He sits down and meditates. Total calm.', 'Cross-legged on the grass, eyes closed — zen mode.'],
  heart: ['Heart hands for the fans!', 'A heart for the supporters.'],
  think: ['Finger to the temple — he saw that one coming.', 'Brains as well as feet!'],
  flip: ['A FRONT FLIP! Somebody check his landing!', 'Acrobatics! What a celebration!'],
  armsWide: ['Arms wide, soaking it all in!', 'He stands there, arms out — this is his stage.']
};
function updateCelebration(cel, dt, celebrated) {
  cel.t -= dt;
  var sc = cel.p;
  if (!sc || !sc.team) return;
  var since = cel.dur - cel.t;                        // seconds since the goal
  // v2.14 PICK YOUR CELEBRATION: your scorer does the one you press in the first moments
  var canPick = sc.team.isUser && !cel.picked && since < 3.2;
  showCelebMenu(canPick && cel.t > 0.3);
  if (canPick) {
    if (celebPick) { justPressed['__pick'] = true; CELEB_KEYS.__pick = celebPick; celebPick = null; }
    for (var ck in CELEB_KEYS) {
      if (justPressed[ck]) {
        cel.picked = true; cel.style = CELEB_KEYS[ck]; delete cel.poseT0; cel.said = false; showCelebMenu(false);
        resetPose(sc);
        cel.phase = 'run';
        if (since > 1.2) { cel.t = Math.max(cel.t, 2.2); cel.dur = since + cel.t; }
        if (window.__fsDebug) window.__fsDebug.celeb = cel.style;
        break;
      }
    }
  }
  var model = sc.human.isModel;
  var dirC = new THREE.Vector3(cel.tx - sc.pos.x, 0, cel.tz - sc.pos.z);
  var far = dirC.lengthSq() > 4;
  if (cel.phase === 'run' && (since > 1.5 || !far)) {
    cel.phase = 'pose';
    if (cel.style === 'knee') { cel.slideV = sc.vel.clone(); if (cel.slideV.lengthSq() < 9) cel.slideV.copy(sc.facing).multiplyScalar(5); }
    if (model && cel.style === 'dance') playClip(sc.human, 'Dance_Loop', { loop: true, fadeIn: 0.25 });
    if (model && cel.style === 'cool') playClip(sc.human, 'Idle_FoldArms_Loop', { loop: true, fadeIn: 0.3 });
    if (model && cel.style === 'yes') playClip(sc.human, 'Yes', { fadeIn: 0.15 });
    if (CELEB_LINES[cel.style] && cel.style !== 'siu' && !cel.said) { cel.said = true; say(pickT(CELEB_LINES[cel.style]), 2, 'excited'); }
  }
  if (cel.phase === 'run' || cel.style === 'aeroplane') {
    if (far) dirC.normalize(); else dirC.set(0, 0, 0);
    if (cel.style === 'aeroplane' && cel.phase === 'pose') {     // banking loop
      var turn = since * 1.8;
      dirC.set(Math.cos(turn), 0, Math.sin(turn));
    }
    movePlayer(sc, dirC, true, dt);
    if (cel.style === 'aeroplane') { holdPose(sc.human, POSE.aeroplane); sc.human.torsoGrp.rotation.z += 0.25; }
    else holdPose(sc.human, POSE.armsUp, false, 0.5 + 0.5 * Math.sin(since * 9));
  } else if (CUSTOM_CELEB[cel.style]) {
    customCeleb(sc, cel, since, dt);
  } else if (cel.style === 'knee') {
    // knee slide on the grass, decelerating, arms out, head back
    cel.slideV.multiplyScalar(Math.pow(0.35, dt));
    sc.pos.addScaledVector(cel.slideV, dt);
    sc.vel.set(0, 0, 0);
    animateHuman(sc.human, 0, 0, false);
    var k = smooth01((since - 1.5) / 0.25);
    holdPose(sc.human, POSE.kneeSlide, false, k);
    sc.mesh.position.set(sc.pos.x, -0.52 * (sc.human.group.scale.y || 1) * k, sc.pos.z);
    sc.mesh.rotation.y = Math.atan2(sc.facing.x, sc.facing.z);
  } else {
    sc.vel.multiplyScalar(Math.pow(0.02, dt));
    movePlayer(sc, new THREE.Vector3(), false, dt);
    // turn to the fans in the corner
    var tf = new THREE.Vector3(Math.sign(cel.tx) * HALF_L - sc.pos.x, 0, Math.sign(cel.tz) * (HALF_W + 6) - sc.pos.z).normalize();
    sc.facing.lerp(tf, clamp(4 * dt, 0, 1)).normalize();
    sc.mesh.rotation.y = Math.atan2(sc.facing.x, sc.facing.z);
    if (!model || ['roar', 'pointSky'].indexOf(cel.style) >= 0 || !sc.human.clip) {
      var pz = cel.style === 'pointSky' ? POSE.pointSky : POSE.roar;
      holdPose(sc.human, pz, false, smooth01((since - 1.5) / 0.3));
    }
  }
  celebrated.push(sc);
  // Reserve places behind the scorer once, so team-mates never swap targets mid-run.
  if (!cel.mates) cel.mates=sc.team.players.filter(function(m){
    return m!==sc && !m.sentOff && m.role!=='GK';
  }).sort(function(a,b){return a.pos.distanceToSquared(sc.pos)-b.pos.distanceToSquared(sc.pos);}).slice(0,3);
  if (!cel.axis || cel.phase==='run') cel.axis=sc.facing.clone();
  if (cel.phase==='pose' && !cel.sorted && cel.mates.length===3) {
    cel.mates.sort(function(a,b){
      return (a.pos.x-b.pos.x)*cel.axis.z-(a.pos.z-b.pos.z)*cel.axis.x;
    });
    cel.mates.push(cel.mates.splice(1,1)[0]);
    cel.sorted=true;
  }
  cel.mates.forEach(function(m,idx){
    var space=cel.style==='aeroplane'||cel.style==='flip'?1.85:1.32;
    var side=[-space,space,0][idx], back=idx===2?1.88:.78;
    var dm=new THREE.Vector3(sc.pos.x-m.pos.x+cel.axis.z*side-cel.axis.x*back,0,
      sc.pos.z-m.pos.z-cel.axis.x*side-cel.axis.z*back);
    var dd=dm.length();
    // Approach around the scorer instead of cutting across the pose.
    if(dd>.26){
      dm.normalize();
      var rx=sc.pos.x-m.pos.x, rz=sc.pos.z-m.pos.z, dist=Math.hypot(rx,rz);
      if(dist<2.25 && dist>.01 && dm.x*rx+dm.z*rz>0){
        var turn=dm.x*rz-dm.z*rx>=0?1:-1;
        dm.lerp(new THREE.Vector3(turn*rz/dist,0,-turn*rx/dist),.86*smooth01((2.25-dist)/1.1)).normalize();
      }
    } else dm.set(0,0,0);
    movePlayer(m,dm,dd>2,dt);
    if(dd<1.05 && cel.phase==='pose'){
      var beat=Math.max(0,since-1.55-idx*.22);
      m.facing.lerp(sc.facing,clamp(dt*5,0,1)).normalize();
      m.mesh.rotation.y=Math.atan2(m.facing.x,m.facing.z);
      holdPose(m.human,[POSE.hug,POSE.armsUp,POSE.roar][idx],false,.8+.2*Math.sin(beat*8));
      if(idx) m.mesh.position.y=.31*Math.max(0,Math.sin(beat*6.8));
    } else holdPose(m.human,POSE.armsUp,false,.48+.22*Math.sin(since*6+idx));
    celebrated.push(m);
  });
  // the team that conceded: hands on heads, hands on hips, the keeper sinks to his haunches
  var lost = otherTeam(sc.team);
  lost.players.forEach(function (o, i) {
    if (celebrated.indexOf(o) >= 0) return;
    o.vel.multiplyScalar(Math.pow(0.05, dt));
    animateHuman(o.human, o.vel.length(), o.runPhase, false);
    if (!o.human.isModel) return;
    var amt = smooth01(since / 0.6);
    if (o.role === 'GK') { holdPose(o.human, POSE.crouchDown, false, amt); o.mesh.position.y = -0.38 * amt; celebrated.push(o); o.mesh.position.x = o.pos.x; o.mesh.position.z = o.pos.z; }
    else if (i % 4 === 0) holdPose(o.human, POSE.handsOnHead, false, amt);
    else if (i % 4 === 1) holdPose(o.human, POSE.handsOnHips, false, amt);
    else if (i % 4 === 3) holdPose(o.human, POSE.handsFace, false, amt);
    else if (i === 2 && clipName(o.human) !== 'Idle_No_Loop') playClip(o.human, 'Idle_No_Loop', { hold: cel.dur, fadeIn: 0.3 });
  });
}

// ---------- Restarts ----------
function nearestPlayer(team, point, excludeGK) {
  var best = null, bd = 1e9;
  team.players.forEach(function (p) {
    if (excludeGK && p.role === 'GK') return;
    var d = dist2d(p.pos.x, p.pos.z, point.x, point.z);
    if (d < bd) { bd = d; best = p; }
  });
  return best;
}

// v2.14 FREE-KICK WALL: near goal the defending side lines up 9.15 m away, between the ball and goal, and jumps when it is struck
function buildWall(taker, spot) {
  var def = otherTeam(taker.team), gx = -def.attackDir * HALF_L;
  var dx = gx - spot.x, dz = -spot.z, dl = Math.sqrt(dx * dx + dz * dz);
  allPlayers().forEach(function (p) { p.inWall = false; });
  if (dl > 34 || Math.abs(spot.z) > 26) return;
  var n = dl < 22 ? 4 : dl < 28 ? 3 : 2;
  var ux = dx / dl, uz = dz / dl, cx = spot.x + ux * 9.15, cz = spot.z + uz * 9.15;
  var px = -uz, pz = ux;                         // along the wall
  // the wall covers the near-post side; the keeper covers the rest
  var nearSide = Math.sign((GOAL_W / 2 * Math.sign(spot.z || 1) - cz) * pz + (gx - cx) * px) || 1;
  var men = def.players.filter(function (p) { return p.role !== 'GK' && !p.sentOff; })
    .sort(function (a, b) { return dist2d(a.pos.x, a.pos.z, cx, cz) - dist2d(b.pos.x, b.pos.z, cx, cz); }).slice(0, n);
  men.forEach(function (p, i) {
    var off = (i - (n - 1) / 2) * 0.7 + nearSide * 0.35;
    p.pos.set(cx + px * off, 0, cz + pz * off);
    p.vel.set(0, 0, 0);
    p.facing.set(-ux, 0, -uz);
    p.mesh.position.set(p.pos.x, 0, p.pos.z);
    p.inWall = true; p.wallTaker = taker;
  });
  sprayLines(spot, cx - ux * 0.35, cz - uz * 0.35, px, pz, n * 0.7 + 1.4);
}
// v2.28 VANISHING SPRAY: the referee sprays a white line in front of the wall and a ring round the ball;
// it fades away a few seconds after the kick
var spray = null;
var SPRAY_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function sprayLines(spot, lx, lz, px, pz, len) {
  clearSpray();
  var g = new THREE.Group();
  var foam = new THREE.Group();
  for (var i = 0; i < 18; i++) {           // a dotted foamy line, not a perfect stripe
    var d = new THREE.Mesh(new THREE.CircleGeometry(rand(0.08, 0.12), 8), SPRAY_MAT);
    d.rotation.x = -Math.PI / 2; d.position.set((i / 17 - 0.5) * len, 0, rand(-0.02, 0.02));
    foam.add(d);
  }
  var bar = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.13), SPRAY_MAT);
  bar.rotation.x = -Math.PI / 2; foam.add(bar);
  foam.position.set(lx, 0.018, lz); foam.rotation.y = Math.atan2(-pz, px);
  g.add(foam);
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28), SPRAY_MAT);
  ring.rotation.x = -Math.PI / 2; ring.position.set(spot.x, 0.018, spot.z);
  g.add(ring);
  scene.add(g);
  SPRAY_MAT.opacity = 0.85;
  spray = { g: g, spot: spot.clone(), t: 0, fade: -1 };
  hissSound();
  if (window.__fsDebug) window.__fsDebug.sprays = (window.__fsDebug.sprays || 0) + 1;
}
function clearSpray() { if (spray) { scene.remove(spray.g); spray.g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); spray = null; } }
function updateSpray(dt) {
  if (!spray) return;
  spray.t += dt;
  if (spray.fade < 0 && (dist2d(ball.pos.x, ball.pos.z, spray.spot.x, spray.spot.z) > 2 || spray.t > 40)) spray.fade = 0;
  if (spray.fade >= 0) {
    spray.fade += dt;
    SPRAY_MAT.opacity = 0.85 * clamp(1 - (spray.fade - 2.5) / 2, 0, 1);      // vanishes
    if (spray.fade > 4.5) clearSpray();
  }
}
function hissSound() {
  if (!AC) return;
  var len = 0.9, n = Math.floor(AC.sampleRate * len), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (i < n * 0.4 || (i > n * 0.5 && i < n * 0.85) ? 1 : 0.05);
  var src = AC.createBufferSource(); src.buffer = buf;
  var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3800;
  var g = AC.createGain(); g.gain.value = 0.05;
  src.connect(hp); hp.connect(g); g.connect(AC.destination);
  src.start();
}
// a wall player holds his spot until the kick, then jumps
function wallHold(p, dt) {
  if (p.wallJumpT > 0) p.wallJumpT -= dt;
  if (!p.inWall) return false;
  if (ball.carrier === p.wallTaker && match.state === 'play') { movePlayer(p, new THREE.Vector3(), false, dt); return true; }
  p.inWall = false;
  if (!ball.carrier && ball.lastKicker === p.wallTaker) { p.wallJumpT = 0.6; setAnim(p, 'header', 0.5); }
  return false;
}
function pushOpponentsAway(possTeam, spot, minDist) {
  otherTeam(possTeam).players.forEach(function (p) {
    if (p.role === 'GK') return;
    var d = dist2d(p.pos.x, p.pos.z, spot.x, spot.z);
    if (d < minDist) {
      var dx = p.pos.x - spot.x, dz = p.pos.z - spot.z;
      if (d < 0.01) { dx = -possTeam.attackDir; dz = rand(-1, 1); d = 1; }
      p.pos.x = clamp(spot.x + (dx / d) * minDist, -HALF_L + 1, HALF_L - 1);
      p.pos.z = clamp(spot.z + (dz / d) * minDist, -HALF_W + 1, HALF_W - 1);
      p.vel.set(0, 0, 0);
    }
  });
}

function executeRestart(r) {
  match.varPending = null; ball.varSnap = null; ball.glt = 0;
  ball.pos.set(r.spot.x, BALL_R, r.spot.z);
  ball.vel.set(0, 0, 0);
  ball.carrier = null;
  ball.kickCooldown = 0;
  ball.lastTouchTeam = r.team;
  ball.restartProtect = 2.2;

  if (pendingSendOff) { sendOff(pendingSendOff); pendingSendOff = null; }
  match.dissent = null;
  if (match.injury) { injurySub(match.injury); match.injury = null; }
  ball.penTaker = r.type === 'penalty' ? (r.taker || null) : null;

  var taker;
  if (r.type === 'goalkick') {
    taker = r.team.keeper();
    taker.pos.set(r.spot.x - r.team.attackDir * 0.9, 0, r.spot.z);
    taker.holdBall = 1.2;
    pushOpponentsAway(r.team, r.spot, 14);
  } else if (r.type === 'throwin') {
    taker = nearestPlayer(r.team, r.spot, true);
    taker.pos.set(r.spot.x, 0, Math.sign(r.spot.z) * (HALF_W + 0.9));
    taker.facing.set(0, 0, -Math.sign(r.spot.z));
    taker.throwIn = true;
    taker.throwTimer = humanTake(r.team, taker) ? 9999 : 1.2;
    ball.carrier = taker;
    pushOpponentsAway(r.team, taker.pos, 4.5);
  } else if (r.type === 'penalty') {
    var sign = Math.sign(r.spot.x);
    allPlayers().forEach(function (p) {
      var inBox = Math.abs(p.pos.z) < BOX_W + 1 && p.pos.x * sign > HALF_L - BOX_D - 1;
      if (inBox && p.role !== 'GK' && !p.soHold) {
        p.pos.set(sign * (HALF_L - BOX_D - rand(2, 6)), 0, rand(-14, 14));
        p.vel.set(0, 0, 0);
      }
    });
    var gk = otherTeam(r.team).keeper();
    gk.pos.set(sign * (HALF_L - 0.5), 0, 0);
    gk.vel.set(0, 0, 0);
    taker = r.taker || nearestPlayer(r.team, r.spot, true);
    ball.penTaker = taker;
    taker.pos.set(r.spot.x - r.team.attackDir * 1.4, 0, r.spot.z);
    taker.vel.set(0, 0, 0);
    ball.carrier = taker;
    ball.pos.set(r.spot.x, BALL_R, r.spot.z);
    startPk(taker, r.team);
    if (humanTake(r.team, taker)) { setPieceAim = { taker: taker, spot: r.spot.clone() }; taker.setPieceLock = 'penalty'; }
    else taker.setPiece = { t: 1.4, type: 'penalty' };
  } else {
    taker = nearestPlayer(r.team, r.spot, true);
    taker.pos.set(r.spot.x - r.team.attackDir * 0.9, 0, r.spot.z);
    taker.vel.set(0, 0, 0);
    ball.carrier = taker;
    pushOpponentsAway(r.team, r.spot, r.type === 'corner' ? 6 : 9.15);
    if (r.type === 'freekick') buildWall(taker, r.spot);
    // v2.24 one down in the last minute: the keeper goes up for the corner
    if (r.type === 'corner' && !trainingMode && (match.half === 2 || match.half === 4) && match.clock > halfLen() * 0.95 &&
        r.team.score === otherTeam(r.team).score - 1) {
      var gkU = r.team.keeper();
      if (gkU && !gkU.sentOff) {
        gkU.upFor = true; gkU.upT = 9;
        gkU.upSpot = new THREE.Vector3(r.team.attackDir * (HALF_L - 6.5), 0, rand(-2.5, 2.5));
        gkU.pos.set(r.team.attackDir * (HALF_L - 12), 0, rand(-4, 4)); gkU.vel.set(0, 0, 0);
        setTimeout(function () { showMessage('🧤 THE KEEPER IS UP!', gkU.name + ' has come up for the corner', 1.6); say(pickT(['And the goalkeeper is coming up! Everybody forward!', gkU.name + ' is up for this one — the keeper is in the box!']), 2, 'excited'); exciteCrowd(0.7); }, 300);
        if (window.__fsDebug) window.__fsDebug.keeperUp = (window.__fsDebug.keeperUp || 0) + 1;
      }
    }
    if (!humanTake(r.team, taker)) taker.setPiece = { t: r.type === 'freekick' ? 1.6 : 1.1, type: r.type };
    else {
      taker.setPieceLock = r.type;
      if (r.type === 'freekick') setPieceAim = { taker: taker, spot: r.spot.clone() };
    }
  }
  if (taker) ball.lastKicker = taker;
  allPlayers().forEach(function (pl) { if (pl !== taker) pl.setPieceLock = null; });
  if (r.type === 'penalty' && !humanTake(r.team, taker) && otherTeam(r.team) === home && teamSwitching(home)) r.sub = (touchMode ? 'YOU are the keeper: as he shoots, hold the stick left / right to dive (up = high) — or leave it to stay' :
    'YOU are the keeper: as he shoots, hold A or D to dive that way (add W for high) — or nothing to stay in the middle');
  beginFreeze(1.0, 'play', r.label, (humanTake(r.team, taker) && (r.type === 'freekick' || r.type === 'penalty' || r.type === 'corner')) ?
    (r.type === 'penalty' ? (touchMode ? 'Move the yellow target with the stick · hold SHOOT, let go in the green' : 'Move the yellow target with WASD · hold K, let go in the green · E = Panenka') : 'Pass (SPACE / L) or shoot (K / E) — no dribbling') : r.sub);
  whistle(1);
}

function queueRestart(team, spot, label, sub, type, freezeSecs, mainNow, subNow) {
  pendingRestart = { team: team, spot: spot, label: label, sub: sub, type: type };
  if (type === 'corner' && !trainingMode && Math.random() < 0.7) voiceLine(['corner'], 1);
  beginFreeze(freezeSecs || 0.9, 'do-restart', mainNow || label, subNow || sub);
}

function handleBallOut() {
  if (match.shootout) { if (window.__fsDebug) (window.__fsDebug.soLog = window.__fsDebug.soLog || []).push(['out', ball.pos.x.toFixed(1), ball.pos.z.toFixed(1), ball.pos.y.toFixed(1)]); shootoutResult(false); return; }
  if (trainingMode) {
    ball.carrier = null;
    ball.pos.set(-8, BALL_R, rand(-8, 8));
    ball.vel.set(0, 0, 0);
    return;
  }
  var bx = ball.pos.x, bz = ball.pos.z;
  if (Math.abs(bx) > HALF_L) {
    var defTeam = teams.filter(function (t) { return t.attackDir * Math.sign(bx) < 0; })[0];
    var atkTeam = otherTeam(defTeam);
    if (ball.lastTouchTeam === defTeam) {
      var cz = bz > 0 ? HALF_W - 0.5 : -HALF_W + 0.5;
      statsFor(atkTeam).corners++;
      queueRestart(atkTeam, new THREE.Vector3(Math.sign(bx) * (HALF_L - 0.5), 0, cz),
        'CORNER', atkTeam.name, 'corner');
    } else {
      if (ball.wasShot && ball.lastKicker) {
        if (ball.lastKicker.team === home) {
          crowdReact('ooh', 0.8);
          var mparts = [{ t: pickT(['Ohh, just wide! So close!', 'He drags it wide... agonising.', 'Inches away! He cannot believe it.']), e: 'sad' }];
          var mcol = colorPart('miss');
          if (mcol) mparts.push(mcol);
          sayParts(mparts, 2, ['miss'].concat(mcol ? ['a_miss'] : []));
        } else {
          crowdReact('applause', 0.45);
          say(pickT(['Wide! A let-off there.', 'Off target — they survive.', 'He should have hit the target from there.']), 2, 'build', ['wide']);
        }
        ball.wasShot = false;
      }
      queueRestart(defTeam, new THREE.Vector3(Math.sign(bx) * (HALF_L - 5.5), 0, 0),
        'GOAL KICK', defTeam.name, 'goalkick');
    }
    return;
  }
  if (Math.abs(bz) > HALF_W) {
    var throwTeam = otherTeam(ball.lastTouchTeam || home);
    queueRestart(throwTeam,
      new THREE.Vector3(clamp(bx, -HALF_L + 1, HALF_L - 1), 0, Math.sign(bz) * (HALF_W - 0.2)),
      'THROW-IN', throwTeam.name + (throwTeam.isUser && !hostLockP() ? ' — press SPACE to throw' : ''), 'throwin');
  }
}

// ---------- Fouls & cards ----------
function sendOff(player) {
  player.sentOff = true;
  scene.remove(player.mesh);
  var arr = player.team.players;
  var idx = arr.indexOf(player);
  if (idx >= 0) arr.splice(idx, 1);
  if (ball.carrier === player) ball.carrier = null;
  if (controlledPlayer === player) { controlledPlayer = null; pickControlledPlayer(); }
  if (GUEST && GUEST.cp === player) GUEST.cp = null;
}

function isDogso(offender, victim, spot) {
  var ad = victim.team.attackDir, gx = ad * HALF_L;
  if (dist2d(spot.x, spot.z, gx, 0) > 32 || Math.abs(spot.z) > 22) return false;
  if (!(ball.carrier === victim || dist2d(ball.pos.x, ball.pos.z, victim.pos.x, victim.pos.z) < 3)) return false;
  if (victim.vel.x * ad < -1) return false;                       // going away from goal: no
  // no other defender (keeper aside) between him and the goal
  var cover = offender.team.players.filter(function (d) {
    if (d === offender || d.role === 'GK' || d.sentOff) return false;
    return d.pos.x * ad > victim.pos.x * ad - 0.5 && Math.abs(d.pos.z - victim.pos.z) < 12;
  });
  return cover.length === 0;
}
function callFoul(offender, spot, typeLabel, severity, victim) {
  if (match.state !== 'play' || trainingMode) return;
  var fouledTeam = otherTeam(offender.team);
  // advantage rule: if the fouled team still has the ball, sometimes play on
  if (typeLabel === 'FOUL!' && ball.carrier && ball.carrier.team === fouledTeam && Math.random() < 0.3) {
    showMessage('ADVANTAGE', 'play on!', 1.2);
    exciteCrowd(0.2);
    return;
  }
  statsFor(offender.team).fouls++;
  offender.matchRating = clamp((offender.matchRating || 6) - 0.2, 4, 10);
  match.stoppages++;
  whistle(2);
  exciteCrowd(0.45);

  var card = null;
  var r = Math.random();
  if (severity === 'charge' || severity === 'offBallSlide') {
    if (severity === 'offBallSlide' || r < .22) card = 'yellow';
  } else if (severity === 'behind') {
    // sliding through the back of a player: straight red, no debate
    card = 'red';
  } else {
    var yellowChance = typeLabel === 'HANDBALL!' ? 0.25 : (severity === 'late' ? 0.6 : 0.4);
    if (r < 0.05 && offender.role !== 'GK') card = 'red';
    else if (r < yellowChance && offender.role !== 'GK') card = 'yellow';
  }
  // v2.31 DENYING A GOAL-SCORING CHANCE: the last man brings down an attacker clean through — straight red
  // (inside the box it is a penalty and only a yellow, like the real rule)
  var dogso = victim && severity !== 'charge' && severity !== 'offBallSlide' && typeLabel === 'FOUL!' && card !== 'red' && isDogso(offender, victim, spot);
  if (dogso) {
    var ogs = Math.sign(-offender.team.attackDir), inBoxD = Math.abs(spot.z) < BOX_W && spot.x * ogs > HALF_L - BOX_D;
    card = inBoxD ? 'yellow' : 'red';
  }
  if (card === 'yellow') {
    offender.yellows++;
    if (offender.yellows >= 2) card = 'red';
  }

  var sub, main;
  if (card === 'red') {
    main = cardChip('#e53935') + ' RED CARD';
    sub = offender.name + ' (' + offender.team.name + ') is sent off!' + (dogso ? ' Denied a clear goal-scoring chance — he was the last man!' : severity === 'behind' ? ' A horror challenge from behind!' : '');
    if (dogso) setTimeout(function () { say(pickT(['He was the last man — that is a red card!', 'Clean through on goal and hauled down. Off he goes!', 'Denying an obvious goal-scoring opportunity. The referee has no choice!']), 3, 'excited'); }, 700);
    pendingSendOff = offender;
    cardMesh.material.color.set(0xe53935);
    referee.cardTimer = 2.4;
    exciteCrowd(0.8);
    sayFoul(offender.name, 'red', severity === 'behind', offender.team);
  } else if (card === 'yellow') {
    main = cardChip('#fdd835') + ' YELLOW CARD';
    sub = offender.name + ' (' + offender.team.name + ') goes in the book';
    cardMesh.material.color.set(0xfdd835);
    referee.cardTimer = 2.2;
    sayFoul(offender.name, 'yellow', false, offender.team);
  } else {
    main = typeLabel;
    sub = 'Free kick to ' + fouledTeam.name;
    sayFoul(offender.name, null, false, offender.team);
  }

  var ownGoalSign = Math.sign(-offender.team.attackDir);
  var inOwnBox = Math.abs(spot.z) < BOX_W && spot.x * ownGoalSign > HALF_L - BOX_D;
  if (inOwnBox) {
    pendingRestart = {
      team: fouledTeam,
      spot: new THREE.Vector3(ownGoalSign * (HALF_L - 11), 0, 0),
      label: 'PENALTY!',
      sub: fouledTeam.name + (fouledTeam.isUser ? ' — hold K for power, release to shoot!' : ''),
      type: 'penalty'
    };
    var pparts = [
      { t: 'Penalty! Penalty to ' + fouledTeam.name + '!', e: 'excited' },
      { t: 'A huge moment in this match...', e: 'tense' }
    ];
    var pcol = colorPart('penalty');
    if (pcol) pparts.push(pcol);
    sayParts(pparts, 3, ['penalty'].concat(pcol ? ['a_penalty'] : []));
  } else {
    pendingRestart = {
      team: fouledTeam,
      spot: new THREE.Vector3(clamp(spot.x, -HALF_L + 2, HALF_L - 2), 0, clamp(spot.z, -HALF_W + 2, HALF_W - 2)),
      label: 'FREE KICK',
      sub: fouledTeam.name + (fouledTeam.isUser ? ' — aim with WASD, hold K for power' : ''),
      type: 'freekick'
    };
  }
  var freezeFor = card ? 2.6 : 1.6;
  if (victim) freezeFor = Math.max(freezeFor, 2.4);          // let him go down and get back up
  // v2.13 INJURY: a bad challenge can hurt him — the physio comes on and he is replaced at the restart
  if (victim && !victim.injured && victim.role !== 'GK' &&
      Math.random() < (severity === 'behind' ? 0.5 : severity === 'late' ? 0.22 : card ? 0.12 : 0.04)) {
    victim.injured = true; match.injury = victim; freezeFor += 2.5;
    sub += '  ·  🩹 ' + victim.name + ' is hurt';
    setTimeout(function () { say(pickT(['He is down and in real pain — the physio is on.', victim.name + ' is hurt there. He will not be able to carry on.']), 2, 'sad'); }, 900);
  }
  // v2.4 TALKING BACK: the offender sometimes argues with the referee — and that can earn a (second) yellow
  match.dissent = null;
  if (card !== 'red' && offender.role !== 'GK' && Math.random() < (card === 'yellow' ? 0.4 : 0.32)) {
    match.dissent = { p: offender, wait: 1.0, t: 0, dur: 2.0, started: false, done: false, booked: card === 'yellow' };
    freezeFor += 2.8;
  }
  beginFreeze(freezeFor, 'do-restart', main, sub);
  ball.carrier = null;
  ball.vel.multiplyScalar(0.2);
}

var DISSENT_LINES = ['That was never a foul, ref!', 'I got the ball!', 'Are you serious?!', 'He dived — come on!', 'Open your eyes, ref!', 'That is a joke!'];
function updateDissent(dt) {
  var D = match.dissent;
  if (!D || D.done) return;
  var p = D.p;
  if (p.sentOff) { match.dissent = null; return; }
  if (D.wait > 0) { D.wait -= dt; return; }
  if (!D.started) {
    D.started = true;
    showMessage('💬 ' + p.name + ' argues with the referee', '“' + pickT(DISSENT_LINES) + '”', 2.2);
    if (p.human && p.human.isModel) playClip(p.human, 'Idle_No_Loop', { loop: true, fadeIn: 0.15 });
    say(p.name + ' is not happy with that. He has plenty to say to the referee.', 2, 'drama', []);
  }
  D.t += dt;
  // walk up to the ref, face him and wave the arms about
  var rx = referee.pos.x - p.pos.x, rz = referee.pos.z - p.pos.z, rd = Math.sqrt(rx * rx + rz * rz) || 1;
  if (rd > 1.3) { p.pos.x += rx / rd * Math.min(rd - 1.3, 3.2 * dt); p.pos.z += rz / rd * Math.min(rd - 1.3, 3.2 * dt); }
  p.facing.set(rx / rd, 0, rz / rd);
  p.mesh.position.set(p.pos.x, 0, p.pos.z);
  p.mesh.rotation.y = Math.atan2(p.facing.x, p.facing.z);
  referee.facing.set(-rx / rd, 0, -rz / rd);
  var w = Math.sin(D.t * 9);
  holdPose(p.human, { armL: [-1.3 + w * 0.5, 0, 0.5], armR: [-1.3 - w * 0.5, 0, -0.5], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], torsoGrp: [0.15, 0, 0], head: [-0.1, 0, 0] }, false, 1);
  if (D.t < D.dur) return;
  D.done = true;
  if (p.human && p.human.clip && p.human.clip.name === 'Idle_No_Loop') { p.human.clip.len = p.human.clip.t + 0.2; }
  animateHuman(p.human, 0, 0, false);       // let go of the arm-waving pose
  var bookChance = 0.35 + (p.yellows > 0 ? 0.1 : 0);
  if (Math.random() < bookChance) {
    p.yellows++;
    var red = p.yellows >= 2;
    if (red) {
      pendingSendOff = p;
      cardMesh.material.color.set(0xe53935);
      showMessage(cardChip('#fdd835') + cardChip('#e53935') + ' SECOND YELLOW — RED CARD', p.name + ' talked himself into an early bath!', 2.6);
      sayFoul(p.name, 'red', false, p.team);
    } else {
      cardMesh.material.color.set(0xfdd835);
      showMessage(cardChip('#fdd835') + ' YELLOW CARD — DISSENT', p.name + ' is booked for arguing', 2.4);
      sayFoul(p.name, 'yellow', false, p.team);
    }
    referee.cardTimer = 2.2;
    exciteCrowd(red ? 0.8 : 0.5);
    match.freezeTimer = Math.max(match.freezeTimer, 2.4);
  } else {
    showMessage('The referee waves him away', 'Free kick stands', 1.4);
  }
}

function attemptTackle(tackler, carrier, dt, instant, isSlide) {
  if (tackler.nutT > 0) return;
  if (carrier.inHands) return;
  var q = Math.pow(tackler.defSkill / 70, 1.4);   // defending rating strongly drives clean steals
  var stealP = (instant ? (isSlide ? 0.72 : 0.6) : 2.8 * dt) * q;   // v2.8 standing challenges win it more often
  var foulP = (instant ? (isSlide ? 0.32 : 0.18) : 0.55 * dt) * (2 - q);
  if (!isSlide && hasTrait(tackler, 'Anchor')) stealP *= 1.25;
  if (tackler.jockey && !isSlide) { stealP *= 1.25; foulP *= 0.65; }   // patience pays
  if (isSlide && hasTrait(tackler, 'Slide Master')) { stealP *= 1.15; foulP *= 0.5; }
  if (hasTrait(carrier, 'Bruiser')) stealP *= 0.72;
  // where did the challenge come from? through the back = dangerous play
  var tv = new THREE.Vector3(tackler.pos.x - carrier.pos.x, 0, tackler.pos.z - carrier.pos.z).normalize();
  var fromBehind = (tv.x * carrier.facing.x + tv.z * carrier.facing.z) < -0.35;
  var severity = null;
  if (isSlide && fromBehind) {
    // sliding through the back of a player: automatic foul, straight red
    setAnim(carrier, 'fall', 2.6);
    callFoul(tackler, carrier.pos.clone(), 'FOUL!', 'behind', carrier);
    return true;
  } else if (fromBehind) {
    foulP *= 1.6;
    severity = 'late';
  }
  var r = Math.random();
  if (r < stealP) {
    ball.carrier = tackler;
    ball.lastTouchTeam = tackler.team;
    ball.lastKicker = tackler;
    ball.vel.multiplyScalar(0.3);
    carrier.vel.multiplyScalar(0.4);
    setAnim(carrier, 'stumble', 0.5, Math.random() < 0.5 ? 1 : -1);
    tackler.matchRating = clamp((tackler.matchRating || 6) + 0.15, 4, 10);
    if (Math.random() < 0.4) sayTackle(tackler.name, !!isSlide);
    return true;
  }
  if (r < stealP + foulP) {
    setAnim(carrier, 'fall', 2.6);
    callFoul(tackler, carrier.pos.clone(), 'FOUL!', severity, carrier);
    return true;
  }
  if (instant) tackler.vel.multiplyScalar(0.3);
  return false;
}

// ---------- Ball physics ----------
function updateBall(dt) {
  ball.kickCooldown = Math.max(0, ball.kickCooldown - dt);
  ball.restartProtect = Math.max(0, ball.restartProtect - dt);
  ball.inPlayGrace = Math.max(0, ball.inPlayGrace - dt);

  if (ball.carrier && ball.carrier.inHands) {
    var g = ball.carrier;
    ball.pos.set(clamp(g.pos.x + g.facing.x * 0.38, -HALF_L + 0.4, HALF_L - 0.4), 1.12, g.pos.z + g.facing.z * 0.38);
    ball.vel.set(0, 0, 0);
    ballMesh.position.copy(ball.pos);
    return;
  }
  if (ball.carrier && ball.carrier.throwIn) {
    var t = ball.carrier;
    ball.pos.set(t.pos.x + t.facing.x * 0.18, 1.95, t.pos.z + t.facing.z * 0.18);
    ball.vel.set(0, 0, 0);
    ballMesh.position.copy(ball.pos);
    return;
  }

  if (ball.carrier) {
    var c = ball.carrier;
    var speed = c.vel.length();
    // A moving, critically damped target keeps a touch close through changes
    // of pace. Integrate relative velocity analytically across the frame.
    var stride=Math.cos(c.human.isModel?(c.human.phase+.045)*Math.PI*2:c.runPhase), control=clamp(c.skill,0,1);
    var ahead=.37+speed*(.043+.022*(1-control))+.21*stride*stride;
    var lateral=.115*stride;
    var omega=12+control*7, decay=Math.exp(-omega*dt);
    function follow(pos,vel,base,v,offset){
      var error=pos-base-offset+v*dt;
      return v+((vel-v)*(1-omega*dt)-error*omega*omega*dt)*decay;
    }
    ball.vel.x=follow(ball.pos.x,ball.vel.x,c.pos.x,c.vel.x,c.facing.x*ahead+c.facing.z*lateral);
    ball.vel.z=follow(ball.pos.z,ball.vel.z,c.pos.z,c.vel.z,c.facing.z*ahead-c.facing.x*lateral);
    if (dist2d(ball.pos.x, ball.pos.z, c.pos.x, c.pos.z) > 2.1) ball.carrier = null;
  }

  // spin: a curled ball keeps bending until something touches it
  if (ball.curveT > 0 && !ball.carrier) {
    ball.curveT -= dt;
    ball.vel.z += ball.curveZ * dt;
  } else if (ball.carrier) { ball.curveT = 0; }
  // v2.27 knuckleball: no spin, so it flutters left and right and dips late
  if (ball.knuckleT > 0 && !ball.carrier) {
    var kn = ball.knuckle, kOld = kn.a * clamp(kn.t / 0.3, 0, 1) * Math.sin(kn.w * kn.t + kn.ph);   // starts straight off the boot, then wobbles
    kn.t += dt; ball.knuckleT -= dt;
    var kNew = kn.a * clamp(kn.t / 0.3, 0, 1) * Math.sin(kn.w * kn.t + kn.ph);
    ball.pos.z += kNew - kOld;
    if (kn.t > kn.dipAt) ball.vel.y -= kn.dip * dt;
  } else if (ball.carrier) { ball.knuckleT = 0; }
  ball.vel.y += GRAVITY * dt;
  // surface: wet = skiddy, short grass = quick, long grass = grabby
  var groundDrag = weather.rain ? 0.4 : weather.snow ? 0.85 : 0.55;   // snow holds the ball up
  if (weather.grass === 'short') groundDrag *= 0.8;
  else if (weather.grass === 'long') groundDrag *= 1.35;
  var drag = ball.pos.y > BALL_R + 0.02 ? 0.15 : groundDrag;
  if (weather.wind && weather.wind.s > 0 && !ball.carrier && ball.pos.y > 0.4 && !match.shootout) {
    var wk = 0.09 * Math.min(1, (ball.pos.y - 0.4) / 2);       // higher balls feel more of it
    ball.vel.x += (weather.wind.x - ball.vel.x * 0.05) * wk * dt * 2;
    ball.vel.z += (weather.wind.z - ball.vel.z * 0.05) * wk * dt * 2;
  }
  ball.vel.x -= ball.vel.x * drag * dt;
  ball.vel.z -= ball.vel.z * drag * dt;
  ball.pos.addScaledVector(ball.vel, dt);

  if (ball.pos.y < BALL_R) {
    ball.pos.y = BALL_R;
    var rest = weather.rain ? 0.42 : weather.snow ? 0.38 : 0.55;
    if (ball.vel.y < -0.8) { ball.vel.y = -ball.vel.y * rest; kickSound(2); }
    else ball.vel.y = 0;
  }

  if (!ball.carrier) {
    var sp0 = Math.sqrt(ball.vel.x * ball.vel.x + ball.vel.z * ball.vel.z);
    if (sp0 > 6) {
      var ps = allPlayers();
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        if (p === ball.lastKicker && ball.kickCooldown > 0) continue;
        // v2.14 swept check: a fast ball can travel more than a body-width per frame, so test the whole path
        var sx0 = ball.pos.x - ball.vel.x * dt, sz0 = ball.pos.z - ball.vel.z * dt;
        var ex0 = ball.pos.x - sx0, ez0 = ball.pos.z - sz0, L20 = ex0 * ex0 + ez0 * ez0;
        var tt0 = L20 > 0 ? clamp(((p.pos.x - sx0) * ex0 + (p.pos.z - sz0) * ez0) / L20, 0, 1) : 1;
        var d = dist2d(p.pos.x, p.pos.z, sx0 + ex0 * tt0, sz0 + ez0 * tt0);
        if (d < 0.38 && tt0 < 1 && ball.pos.y < (p.wallJumpT > 0 ? 2.4 : 1.85)) {
          var te0 = Math.max(0, tt0 - Math.sqrt(Math.max(0, 0.38 * 0.38 - d * d)) / Math.sqrt(L20));
          ball.pos.x = sx0 + ex0 * te0; ball.pos.z = sz0 + ez0 * te0;      // back to where it met the body
          d = Math.max(0.05, dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z));
        }
        if (d < 0.38 && ball.pos.y < (p.wallJumpT > 0 ? 2.4 : 1.85)) {
          var nx = (ball.pos.x - p.pos.x) / (d || 0.01), nz = (ball.pos.z - p.pos.z) / (d || 0.01);
          var dot = ball.vel.x * nx + ball.vel.z * nz;
          if (dot < 0) {
            if (ball.pos.y > 1.45) {
              // HEADER: nod it on toward the attacking direction
              setAnim(p, 'header', 0.5);
              var gdir = p.team.attackDir;
              var hdPow = hasTrait(p, 'Aerial') ? 1.35 : 1;
              ball.vel.x = gdir * (Math.abs(ball.vel.x) * 0.45 + 5) * hdPow;
              ball.vel.z = ball.vel.z * 0.3 + rand(-3.5, 3.5);
              ball.vel.y = 2 + rand(0, 2.2);
              exciteCrowd(0.2);
            } else {
              ball.vel.x -= 1.7 * dot * nx;
              ball.vel.z -= 1.7 * dot * nz;
              ball.vel.multiplyScalar(0.42);
            }
            kickSound(6);
            ball.curveT = 0;
            var armHeight = ball.pos.y > 0.85 && ball.pos.y <= 1.45;
            ball.lastTouchTeam = p.team;
            ball.lastKicker = p;
            ball.kickCooldown = 0.3;
            ball.offside = null;                // a touch resets the offside flag
            if (armHeight && p.role !== 'GK' && match.state === 'play' &&
                ball.restartProtect <= 0 && Math.random() < 0.35) {
              callFoul(p, p.pos.clone(), 'HANDBALL!');
            }
            break;
          }
        }
      }
    }
  }

  [-HALF_L, HALF_L].forEach(function (gx) {
    [-GOAL_W / 2, GOAL_W / 2].forEach(function (pz) {
      var dx = ball.pos.x - gx, dz = ball.pos.z - pz;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d < BALL_R + POST_R && ball.pos.y < GOAL_H + 0.1 && d > 0.0001) {
        var nx = dx / d, nz = dz / d;
        var dot = ball.vel.x * nx + ball.vel.z * nz;
        if (dot < 0) {
          ball.vel.x -= 2 * dot * nx; ball.vel.z -= 2 * dot * nz;
          ball.vel.multiplyScalar(0.7);
          ball.curveT = 0;
          kickSound(10);
          exciteCrowd(0.45);
          commentate('post'); crowdReact('ooh', 1);
        }
      }
    });
    if (Math.abs(ball.pos.x - gx) < BALL_R + POST_R && Math.abs(ball.pos.z) < GOAL_W / 2) {
      var dy = ball.pos.y - GOAL_H;
      if (Math.abs(dy) < BALL_R + POST_R && Math.abs(ball.vel.x) > 0.5) {
        ball.vel.x = -ball.vel.x * 0.6;
        ball.vel.y = dy > 0 ? Math.abs(ball.vel.y) * 0.5 : -Math.abs(ball.vel.y) * 0.5 - 1;
        kickSound(10);
        exciteCrowd(0.5);
        crossbarHit();   // v2.32 DING
      }
    }
  });

  // v2.21 a defender on the line hooks a goal-bound shot away
  if (match.state === 'play' && ball.wasShot && !ball.carrier && !ball.lineTry && !match.shootout && ball.pos.y < 2.0) {
    var axL = Math.abs(ball.pos.x), sgL = Math.sign(ball.pos.x);
    if (axL > HALF_L - 2.2 && axL < HALF_L && Math.abs(ball.pos.z) < GOAL_W / 2 + 0.3 && Math.sign(ball.vel.x) === sgL) {
      var defL = teams.filter(function (t) { return t.attackDir === -sgL; })[0];
      var clr = defL && defL.players.filter(function (q) { return q.role !== 'GK' && !q.sentOff && dist2d(q.pos.x, q.pos.z, ball.pos.x, ball.pos.z) < 1.25; })[0];
      if (clr) {
        ball.lineTry = true;
        if (Math.random() < clamp(0.35 + ((clr.defSkill || 60) - 60) / 120 - Math.max(0, ball.vel.length() - 22) * 0.02, 0.15, 0.75)) {
          var sideL = Math.sign(ball.pos.z) || (Math.random() < 0.5 ? -1 : 1);
          ball.vel.set(-sgL * rand(8, 13), rand(3, 6), sideL * rand(6, 11));
          ball.wasShot = false; ball.lastKicker = clr; ball.lastTouchTeam = clr.team; ball.kickCooldown = 0.4; ball.glt = 0;
          setAnim(clr, 'kick', 0.42); clr.anim.kind = 'pass';
          clr.matchRating = clamp((clr.matchRating || 6) + 0.4, 4, 10);
          kickSound(8); exciteCrowd(0.7);
          say(pickT(['CLEARED OFF THE LINE by ' + clr.name + '!', 'Off the line! ' + clr.name + ' saves them!', 'What a clearance — ' + clr.name + ' hooks it away on the line!']), 2, 'excited');
          if (window.__fsDebug) window.__fsDebug.lineClears = (window.__fsDebug.lineClears || 0) + 1;
        }
      }
    }
  }
  if (!ball.wasShot) ball.lineTry = false;
  // v2.18 goal-line technology: a ball that was almost all the way over the line, then kept out
  if (match.state === 'play' && !match.shootout) {
    var gax = Math.abs(ball.pos.x);
    if (Math.abs(ball.pos.z) < GOAL_W / 2 && ball.pos.y < GOAL_H && gax > HALF_L - 0.6 && gax <= HALF_L + BALL_R) ball.glt = Math.max(ball.glt || 0, gax);
    else if (ball.glt && gax < HALF_L - 1.5) {
      var miss = HALF_L + BALL_R - ball.glt;        // how much of the ball was still on the line
      ball.glt = 0;
      if (miss < 0.12) {
        showMessage('⌚ NO GOAL', 'Goal-line technology: ' + Math.round(miss * 100) + ' cm of the ball was still on the line', 2.2);
        say(pickT(['Was it over? The watch says NO — not all of it!', 'Goal-line technology: no goal! Millimetres in it.', 'So close — but not the whole of the ball crossed the line.']), 2, 'excited');
        exciteCrowd(0.5);
        if (window.__fsDebug) window.__fsDebug.glt = (window.__fsDebug.glt || 0) + 1;
      }
    }
  }
  if (match.state === 'play' && Math.abs(ball.pos.x) > HALF_L + BALL_R &&
      Math.abs(ball.pos.z) < GOAL_W / 2 - 0.05 && ball.pos.y < GOAL_H) {
    var gltGoal = ball.glt && ball.vel.length() < 7 && !match.shootout;
    ball.glt = 0;
    var scoring = teams.filter(function (t) { return t.attackDir === Math.sign(ball.pos.x); })[0];
    var scorer = (ball.lastKicker && ball.lastKicker.team === scoring) ? ball.lastKicker : null;
    scoreGoal(scoring, scorer);
    if (gltGoal && match.state !== 'play') { flashPowerLabel('⌚ GOAL-LINE TECHNOLOGY: GOAL', '#7ed957'); say('The watch buzzes — the whole ball was over! Goal!', 2, 'excited'); }
    return;
  }

  if (Math.abs(ball.pos.x) > HALF_L + 1.8) {
    ball.pos.x = Math.sign(ball.pos.x) * (HALF_L + 1.8);
    ball.vel.x *= -0.3;
  }

  if (match.state === 'play' && ball.inPlayGrace <= 0 &&
      (Math.abs(ball.pos.x) > HALF_L + BALL_R || Math.abs(ball.pos.z) > HALF_W + BALL_R)) {
    handleBallOut();
  }

  ballMesh.position.copy(ball.pos);
  var sp = Math.sqrt(ball.vel.x * ball.vel.x + ball.vel.z * ball.vel.z);
  if (sp > 0.05 && !(ball.knuckleT > 0)) {
    var axis = new THREE.Vector3(ball.vel.z, 0, -ball.vel.x).normalize();
    ballMesh.rotateOnWorldAxis(axis, -sp * dt / BALL_R);
  }
}

// keeper inside his own penalty area: the only place he may use his hands
function inOwnBox(p) {
  var gx = -p.team.attackDir * HALF_L;
  return Math.abs(p.pos.x - gx) < BOX_D + 0.3 && Math.abs(p.pos.z) < BOX_W + 0.3;
}
function keeperPickUp(k) {
  ball.carrier = k;
  k.inHands = true;
  k.holdBall = rand(1.6, 2.4);           // look up, let the team spread out
  k.facing.set(k.team.attackDir, 0, 0);
  ball.vel.set(0, 0, 0);
  ball.passTarget = null; ball.passT = 0;
  ball.lastTouchTeam = k.team;
  ball.lastKicker = k;
}
// v2.10 attacking HEADER at goal: a cross dropping onto a runner in the box
// v2.23 DIVING HEADER: a low cross just out of reach — the striker throws himself at it, head first
function divingHeader() {
  if (ball.carrier || !ball.isCross || ball.diveTry || ball.pos.y < 0.3 || ball.pos.y > 1.0 || !ball.lastKicker) return false;
  var team = ball.lastKicker.team, gx = team.attackDir * HALF_L, best = null, bd = 2.9;
  if (Math.abs(ball.pos.x - gx) > BOX_D + 1 || Math.abs(ball.pos.z) > BOX_W / 2) return false;
  team.players.forEach(function (p) {
    if (p === ball.lastKicker || p.role === 'GK' || p.sentOff || p.acroT > 0) return;
    var d = dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z);
    if (d > 1.25 && d < bd) { bd = d; best = p; }
  });
  if (!best) return false;
  var p = best;
  // the ball must be coming across him, not running away from him
  var rx = p.pos.x - ball.pos.x, rz = p.pos.z - ball.pos.z;
  if (rx * ball.vel.x + rz * ball.vel.z <= 0) return false;
  var userCtl = isHuman(p) && humanTeam(p.team);
  if (userCtl && !(humanKeys(p)['KeyK'] || p.acroWant > 0)) return false;   // you choose: hold K as it comes
  ball.diveTry = true;
  if (!userCtl && Math.random() > 0.55) return false;
  varTouch(p);
  p.acroWant = 0;
  var tox = ball.pos.x - p.pos.x, toz = ball.pos.z - p.pos.z, tl = Math.sqrt(tox * tox + toz * toz) || 1;
  p.facing.set(tox / tl, 0, toz / tl);
  p.pos.x = ball.pos.x - tox / tl * 1.0; p.pos.z = ball.pos.z - toz / tl * 1.0;   // he launches through the air to meet it
  p.vel.set(0, 0, 0); p.acroT = 1.1;
  setAnim(p, 'diveHead', 1.1);
  var hz = rand(-1, 1) * (GOAL_W / 2 - 0.4) * (0.6 + p.skill * 0.4);
  var hx = gx - ball.pos.x, hzz = hz - ball.pos.z, hl = Math.sqrt(hx * hx + hzz * hzz) || 1;
  var hp = 15 + rand(-1.5, 2) + (hasTrait(p, 'Aerial') ? 1.5 : 0);
  ball.vel.set(hx / hl * hp, rand(-0.6, 0.9), hzz / hl * hp);
  ball.isCross = false; ball.wasShot = true; ball.saveTried = false; ball.shotPerfect = Math.random() < p.skill * 0.45;
  ball.passTarget = null; ball.passT = 0; ball.curveT = 0;
  ball.prevKicker = ball.lastKicker; ball.lastKicker = p; ball.lastTouchTeam = p.team; ball.kickCooldown = 0.4; ball.offside = null;
  kickSound(8); exciteCrowd(0.6);
  if (teams.length && match.state === 'play') {
    statsFor(p.team).shots++;
    say(pickT(['DIVING HEADER from ' + p.name + '!', p.name + ' throws himself at it!', 'Brave! ' + p.name + ' goes in head first!']), 2, 'excited');
  }
  if (p === controlledPlayer) flashPowerLabel('🐟 DIVING HEADER', '#4fc3f7');
  if (window.__fsDebug) window.__fsDebug.diveHeaders = (window.__fsDebug.diveHeaders || 0) + 1;
  return true;
}
function attackHeader() {
  if (divingHeader()) return true;
  if (ball.carrier || !ball.isCross || ball.pos.y < 0.95 || ball.pos.y > 2.7 || !ball.lastKicker) return false;
  var team = ball.lastKicker.team, gx = team.attackDir * HALF_L, best = null, bd = 1.4;
  team.players.forEach(function (p) {
    if (p === ball.lastKicker || (p.role === 'GK' && !p.upFor) || p.sentOff) return;
    if (Math.abs(p.pos.x - gx) > BOX_D || Math.abs(p.pos.z) > BOX_W / 2 + 2) return;
    var d = dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z);
    if (d < bd) { bd = d; best = p; }
  });
  // v2.12 the computer side defends the cross: the keeper comes and claims it, or a defender wins the header and clears
  var defT = otherTeam(team), lvlD = (save && save.difficulty !== undefined) ? save.difficulty : 3;
  if (!defT.isUser && Math.abs(ball.pos.x - gx) < BOX_D + 4) {
    var gkD = defT.players.filter(function (q) { return q.role === 'GK' && !q.sentOff; })[0];
    if (gkD && ball.pos.y < 2.6 && dist2d(gkD.pos.x, gkD.pos.z, ball.pos.x, ball.pos.z) < 2.3) return false;   // his ball
    var dBest = null, dbd = 1e9;
    defT.players.forEach(function (q) {
      if (q.role === 'GK' || q.sentOff) return;
      var r = hasTrait(q, 'Aerial') ? 1.8 : 1.5, d = dist2d(q.pos.x, q.pos.z, ball.pos.x, ball.pos.z);
      if (d < r && d < dbd) { dbd = d; dBest = q; }
    });
    if (dBest) {
      var win = !best ? 0.92 : clamp(0.42 + ((dBest.defSkill || 60) - 60) / 120 + lvlD * 0.05 + (bd - dbd) * 0.25 +
        (hasTrait(dBest, 'Aerial') ? 0.15 : 0) - (hasTrait(best, 'Aerial') ? 0.15 : 0), 0.2, 0.85);
      if (Math.random() < win) { clearHeader(dBest); return true; }
    }
  }
  if (!best) return false;
  var p = best;
  varTouch(p);
  var hzA = rand(-1, 1) * (GOAL_W / 2 - 0.5);
  if (isHuman(p) && humanTeam(p.team) && (humanKeys(p)['KeyK'] || p.acroWant > 0)) {
    p.acroWant = 0; acroShot(p, hzA, ball.pos.y >= 1.45 ? 'bike' : 'volley'); return true;
  }
  if (!isHuman(p)) {
    var acroP = ball.pos.y < 1.35 ? 0.4 : (ball.pos.y > 1.6 ? 0.1 + (hasTrait(p, 'Acrobat') ? 0.2 : 0) : 0);
    if (Math.random() < acroP) { acroShot(p, hzA, ball.pos.y < 1.35 ? 'volley' : 'bike'); return true; }
  }
  setAnim(p, 'header', 0.5);
  var hz = rand(-1, 1) * (GOAL_W / 2 - 0.3) * (0.6 + p.skill * 0.4);
  var hx = gx - p.pos.x, hzz = hz - p.pos.z, hl = Math.sqrt(hx * hx + hzz * hzz) || 1;
  var hp = (hasTrait(p, 'Aerial') ? 16 : 13.5) + rand(-1.5, 1.5);
  ball.pos.y = Math.max(ball.pos.y, 1.2);
  ball.vel.set(hx / hl * hp, rand(-1.4, 1.2), hzz / hl * hp);
  ball.isCross = false; ball.wasShot = true; ball.saveTried = false; ball.shotPerfect = Math.random() < p.skill * 0.3;
  ball.headed = true; ball.kickFromX = p.pos.x; ball.kickFromZ = p.pos.z;
  ball.passTarget = null; ball.passT = 0; ball.curveT = 0;
  ball.prevKicker = ball.lastKicker; ball.lastKicker = p; ball.lastTouchTeam = p.team; ball.kickCooldown = 0.3; ball.offside = null;
  kickSound(7);
  if (teams.length && match.state === 'play') { statsFor(p.team).shots++; if (Math.random() < 0.6) sayShot(p.name, false); }
  exciteCrowd(0.45);
  if (window.__fsDebug) window.__fsDebug.headers = (window.__fsDebug.headers || 0) + 1;
  return true;
}
function clearHeader(q) {
  varTouch(q);
  setAnim(q, 'header', 0.5);
  var ad = q.team.attackDir, side = Math.abs(ball.pos.z) > 1 ? Math.sign(ball.pos.z) : (Math.random() < 0.5 ? -1 : 1);
  var pw = (hasTrait(q, 'Aerial') ? 15 : 12.5) + rand(-1.5, 2);
  ball.pos.y = Math.max(ball.pos.y, 1.3);
  ball.vel.set(ad * pw * rand(0.7, 0.95), rand(3.5, 6), side * pw * rand(0.3, 0.6));
  ball.isCross = false; ball.crossSpot = null; ball.wasShot = false; ball.saveTried = false; ball.shotPerfect = false;
  ball.passTarget = null; ball.passT = 0; ball.curveT = 0;
  ball.prevKicker = ball.lastKicker; ball.lastKicker = q; ball.lastTouchTeam = q.team; ball.kickCooldown = 0.3; ball.offside = null;
  kickSound(6); exciteCrowd(0.2);
  if (teams.length && match.state === 'play' && Math.random() < 0.5)
    say(pickT([q.name + ' rises and heads it clear!', 'Great header from ' + q.name + ' — cleared!', q.name + ' gets there first and clears.']), 1);
  if (window.__fsDebug) window.__fsDebug.clears = (window.__fsDebug.clears || 0) + 1;
}
function updatePossession() {
  if (ball.passT > 0) ball.passT -= 1 / 60;
  if (ball.passT <= 0) ball.passTarget = null;
  if (ball.carrier && match.varPending && ball.carrier.team !== match.varPending.team) match.varPending = null;
  if (ball.carrier) return;
  if (match.pk && match.pk.phase === 'runup') return;     // v2.26 nobody touches it during the run-up
  if (attackHeader()) return;
  var highCross = ball.isCross && ball.pos.y > 0.95;     // a high cross is headed (or claimed by a keeper), not chested down
  var speed = ball.vel.length();
  var best = null, bd = 1e9, friendly = false;
  allPlayers().forEach(function (p) {
    if (p === ball.lastKicker && ball.kickCooldown > 0) return;
    if (p.panT > 0 || p.nutT > 0) return;           // a keeper sold by a Panenka / a nutmegged defender
    if (highCross && p.role !== 'GK') return;
    var d = dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z);
    // v2.3 a pass that reaches a team-mate's circle is his: bigger reach, chest/thigh height, any sensible pace
    var mate = ball.lastKicker && p.team === ball.lastKicker.team && p !== ball.lastKicker && !ball.wasShot;
    var target = p === ball.passTarget;
    var reach = target ? 1.75 : mate ? 1.45 : (hasTrait(p, 'Interceptor') ? 1.6 : 1.25);
    var maxH = (target || mate) ? 1.7 : 0.9, maxV = (target || mate) ? 26 : 11;
    // a keeper in his box gathers crosses and loose balls with his hands (shots are left to the save logic)
    if (p.role === 'GK' && inOwnBox(p) && !mate) { reach = 1.9; maxH = 2.5; maxV = ball.wasShot ? 9 : 24; }
    if (ball.pos.y > maxH || speed > maxV) return;
    var score = d - (target ? 0.6 : 0);
    if (d < reach && score < bd) { bd = score; best = p; friendly = target || mate; }
  });
  if (best) {
    if (!friendly && speed > 6 && Math.random() > best.skill) {
      ball.vel.multiplyScalar(0.45);
      return;
    }
    // offside: flagged at the moment of the pass, now first to the ball
    if (match.state === 'play' && ball.offside && ball.offside.team === best.team &&
        ball.offside.players.indexOf(best) >= 0) {
      ball.offside = null;
      match.stoppages++;
      sayOffside(best.name);
      var defT = otherTeam(best.team);
      queueRestart(defT,
        new THREE.Vector3(clamp(best.pos.x, -HALF_L + 2, HALF_L - 2), 0, clamp(best.pos.z, -HALF_W + 2, HALF_W - 2)),
        '🚩 OFFSIDE', 'Free kick to ' + defT.name, 'freekick');
      return;
    }
    if (ball.offside && best.team !== ball.offside.team) ball.offside = null;
    varTouch(best);
    if (ball.passTarget || ball.lastKicker) {
      var PL = window.__fsDebug && window.__fsDebug.passLog;
      if (PL && ball.passTarget) { if (best.team === ball.passTarget.team) PL.ok++; else PL.lost++; }
    }
    ball.carrier = best;
    ball.passTarget = null; ball.passT = 0;
    if (friendly) { ball.vel.set(0, 0, 0); ball.pos.y = BALL_R; }   // a clean first touch
    ball.lastTouchTeam = best.team;
    ball.lastKicker = best;          // scorer credit follows the ball carrier
    // keeper picks it up — unless a team-mate deliberately played it back to him (back-pass rule: feet only)
    var backPass = friendly;
    if (best.role === 'GK' && inOwnBox(best) && !backPass) {
      keeperPickUp(best);
      if (speed > 6) exciteCrowd(0.25);
    } else if (best.role === 'GK' && speed > 2) {
      ball.vel.set(0, 0, 0);
      best.holdBall = 1.1;
    }
  }
}

// ---------- Kicking ----------
function kickBall(player, dir, power, lift, errSkill, isPass) {
  if (setPieceAim && player === setPieceAim.taker) { setPieceAim = null; aimLine.visible = false; }
  player.setPieceLock = null;
  if (!isPass) { ball.passTarget = null; ball.passT = 0; }
  var wasThrow = player.throwIn;
  var fromHands = player.inHands;
  player.throwIn = false;
  player.inHands = false;
  ball.carrier = null;
  ball.saveTried = false; ball.shotPerfect = false; ball.isCross = false; ball.powerShot = false; ball.panenka = false; ball.chip = false; ball.diveTry = false; ball.knuckleT = 0; ball.kickN = (ball.kickN || 0) + 1;
  ball.headed = false; ball.kickFromX = player.pos.x; ball.kickFromZ = player.pos.z; ball.shotType = '';   // v2.34 objectives, v2.36 Puskás
  ball.curveT = 0; ball.curveZ = 0;
  ball.prevKicker = ball.lastKicker;      // for assist credit
  ball.lastKicker = player;
  ball.lastTouchTeam = player.team;
  ball.kickCooldown = 0.45;
  var d = dir.clone().normalize();
  var effSkill = errSkill || player.skill;
  if (ball.restartProtect > 0 && hasTrait(player, 'Set-Piece Spec')) effSkill = 0.98;
  var err = (1 - effSkill) * (isPass ? 0.08 : 0.22);   // low-rated players genuinely spray shots; passes are mostly true
  var ang = rand(-err, err);
  var cos = Math.cos(ang), sin = Math.sin(ang);
  var dx = d.x * cos - d.z * sin, dz = d.x * sin + d.z * cos;
  ball.wasShot = false;
  if (wasThrow || (fromHands && power < 17)) setAnim(player, 'throw', 0.55);
  else if (fromHands) { setAnim(player, 'kick', 0.6); player.anim.kind = 'loft'; }   // drop-kick punt
  else {
    var kind = power >= 21 ? 'shot' : (lift >= 2.6 ? 'loft' : 'pass');
    setAnim(player, 'kick', kind === 'shot' ? 0.62 : kind === 'loft' ? 0.55 : 0.42);
    player.anim.kind = kind;
    // strong foot unless the ball is going hard across the body
    var hm = player.human;
    if (hm && hm.isModel) {
      var side = player.facing.x * d.z - player.facing.z * d.x;      // >0: target is to the player's left
      player.anim.foot = (hm.foot === 'R' && side > 0.75) ? 'L' : (hm.foot === 'L' && side < -0.75) ? 'R' : hm.foot;
    }
  }
  if (wasThrow) power *= 0.7;
  // weather & grass shape the kick itself
  if (lift < 2) {
    if (weather.rain) power *= 1.15;                 // low balls fly off a wet pitch
    if (weather.snow) power *= 1.12;                 // and need a firmer hit through the snow
    if (weather.grass === 'long') power *= 0.93;     // long grass holds them up
    if (weather.grass === 'short') power *= 1.05;
  }
  // a restart kick starts on/behind the line — give it time to come into play
  if (wasThrow || ball.restartProtect > 0) ball.inPlayGrace = 0.8;
  // offside snapshot: teammates beyond ball AND the second-last defender at the kick
  if (!wasThrow && ball.restartProtect <= 0 && teams.length && match.state === 'play' && !trainingMode) {
    var kt = player.team, oppT = otherTeam(kt);
    var lines = oppT.players.map(function (o) { return o.pos.x * kt.attackDir; }).sort(function (a, b) { return b - a; });
    var secondLast = lines.length > 1 ? lines[1] : 0;
    var ballLine = ball.pos.x * kt.attackDir;
    var flagged = [], vs = [];
    kt.players.forEach(function (m) {
      if (m === player || m.role === 'GK') return;
      var mx = m.pos.x * kt.attackDir, margin = mx - secondLast;
      if (mx > 0.5 && mx > ballLine) {
        // v2.17 a tight one (under a metre) is sometimes missed by the linesman — VAR looks at it if he scores
        if (margin > 0.15) { if (margin < 0.9 && Math.random() < 0.55) vs.push({ p: m, off: true, x: m.pos.x }); else flagged.push(m); }
        else if (margin > -0.45) vs.push({ p: m, off: false, x: m.pos.x });
      }
    });
    ball.offside = flagged.length ? { team: kt, players: flagged } : null;
    ball.varSnap = vs.length ? { team: kt, list: vs, lineX: secondLast * kt.attackDir } : null;
    if (window.__fsDebug) { var VD = window.__fsDebug; VD.kicks = (VD.kicks || 0) + 1; if (vs.length) VD.varSnaps = (VD.varSnaps || 0) + 1; if (flagged.length) VD.flags = (VD.flags || 0) + 1; }
  } else {
    ball.offside = null; ball.varSnap = null;
  }
  ball.vel.set(dx * power, lift, dz * power);
  kickSound(power);
}

function doPass(player, desiredDir, through, charge) {
  if (trainingMode && player === controlledPlayer) txp.pass = { from: player, t: 0, long: charge !== undefined && charge > 0.6 };
  // charge (0..1) from a held pass button: the length you asked for
  var wantD = (charge !== undefined) ? 5 + charge * 46 : null;
  var mates = player.team.players.filter(function (p) { return p !== player && p.role !== 'GK'; });
  var dir = desiredDir.lengthSq() > 0 ? desiredDir : new THREE.Vector3(player.team.attackDir, 0, 0);
  if (player.throwIn) {
    dir = new THREE.Vector3(dir.x, 0, -Math.sign(player.pos.z) * Math.max(0.4, Math.abs(dir.z) || 0.6));
    dir.normalize();
  }
  var best = null, bestScore = -1e9;
  if (player.passTo && player.passTo.team === player.team && !player.passTo.sentOff) { best = player.passTo; bestScore = 1e9; }   // v2.37 he called for it
  player.passTo = null;
  var opps = otherTeam(player.team).players;
  var vision = player.style === 'Playmaker' ? 55 : 45;      // playmakers see farther
  // v2.5 your tapped pass goes to the NEAREST team-mate in the direction you point (any nearest one if nobody is that way)
  if (player === controlledPlayer && !through && wantD === null && !player.throwIn) {
    var aimD = desiredDir.lengthSq() > 0 ? desiredDir.clone().normalize() : player.facing.clone();
    var near = null, nearD = 1e9, any = null, anyD = 1e9;
    mates.forEach(function (m) {
      if (m.sentOff) return;
      var dx = m.pos.x - player.pos.x, dz = m.pos.z - player.pos.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d < 2) return;
      if (d < anyD) { anyD = d; any = m; }
      if ((dx * aimD.x + dz * aimD.z) / d > 0.5 && d < nearD) { nearD = d; near = m; }
    });
    best = near || any;
    if (best) bestScore = 1e9;
  }
  if (!best) mates.forEach(function (m) {
    var to = new THREE.Vector3(m.pos.x - player.pos.x, 0, m.pos.z - player.pos.z);
    var d = to.length();
    if (d < 2 || d > vision) return;
    to.normalize();
    var align = to.dot(dir);
    if (align < 0.1) return;
    var open = 1e9;
    opps.forEach(function (o) { open = Math.min(open, dist2d(o.pos.x, o.pos.z, m.pos.x, m.pos.z)); });
    var forward = (m.pos.x - player.pos.x) * player.team.attackDir;
    var runBonus = ((m.style === 'Poacher' || m.style === 'Winger') && through ? 6 : 0) + (through && (m.runT || 0) > 0 ? 12 : 0);
    var score = align * 40 + Math.min(open, 12) * 2 + (through ? forward * 1.6 : forward * 0.4) - d * 0.35 + runBonus -
      (laneClear(player.pos, m.pos, opps, 1.4) ? 0 : 14);
    if (wantD !== null) score -= Math.abs(d - wantD) * 1.1;
    if (score > bestScore) { bestScore = score; best = m; }
  });
  if (!best) {
    kickBall(player, dir, wantD !== null ? 8 + charge * 18 : 12, wantD !== null && charge > 0.6 ? 3.5 : 1, player.passSkill);
    return;
  }
  if (Math.random() < 0.1 && match.state === 'play' && !trainingMode) sayPass(player.name, best.name);
  var target = best.pos.clone();
  var d0 = dist2d(best.pos.x, best.pos.z, player.pos.x, player.pos.z);
  var p0 = clamp(7 + d0 * 0.55, 8, 24);
  var tTravel = d0 / (p0 * 0.75);                       // rough flight time, ball slows on the grass
  if (through) {
    target.x += player.team.attackDir * clamp(5 + d0 * 0.15, 6, 11);
    target.z += (best.vel.z || 0) * tTravel * 0.7;
    target.x = clamp(target.x, -HALF_L + 2, HALF_L - 2);
    target.z = clamp(target.z, -HALF_W + 2, HALF_W - 2);
  } else {
    target.addScaledVector(best.vel, Math.min(tTravel, 1.6));   // lead the runner to where he will be
  }
  var to = new THREE.Vector3(target.x - player.pos.x, 0, target.z - player.pos.z);
  var d = to.length();
  var power = clamp(7 + d * 0.55, 8, 24);
  ball.passTarget = best; ball.passT = 3.0;
  best.receiveAt = target.clone();
  // overhit / underhit: a held pass far from the right weight is driven or short
  if (wantD !== null) power = clamp(power * (1 + clamp((wantD - d) / 60, -0.18, 0.22)), 7, 26);
  var lift = d > 26 ? 4.2 : d > 15 ? 1.6 : 0.4;
  var hmP = heightMod(player);
  if (hmP === 'low') { lift = 0.2; power *= 1.08; }
  else if (hmP === 'high') { lift = Math.max(lift, 4.5); }
  var passSk = player.passSkill;
  if (d < 18 && hasTrait(player, 'Tiki-Taka')) passSk = 0.98;
  if ((d >= 18 || through) && hasTrait(player, 'Long Ball')) { power *= 1.08; passSk = clamp(passSk + 0.15, 0, 1); }
  if (teams.length && match.state === 'play') {
    statsFor(player.team).passes++;
    player.matchRating = clamp((player.matchRating || 6) + 0.02, 4, 10);
  }
  kickBall(player, to, power, lift, passSk, true);
  ball.passTarget = best; ball.passT = 3.0;
  if (player.team.isUser && !player.throwIn && match.state === 'play') giveAndGo(player);   // v2.11 your passer runs on for the return
}

// hold 1 while kicking = keep it LOW and driven · hold 2 = LOFT it
function heightMod(player) {
  if (player !== controlledPlayer) return null;
  if (keys['Digit1'] || keys['Numpad1']) return 'low';
  if (keys['Digit2'] || keys['Numpad2']) return 'high';
  return null;
}
var TIMED_WIN = 0.26, TIMED_GREEN = 0.11;   // backswing length; the last 0.11 s is the green window
function doShot(player, aimDir, charge, kind, perfect, timed) {
  if (trainingMode && player === controlledPlayer) trainXP(player, 'shoot', 4);
  if (ball.penTaker === player && ball.carrier === player && kind === 'finesse') return doPanenka(player);
  if (charge === undefined) charge = 0.5 + rand(-0.1, 0.15);   // AI shot power varies
  var goalX = player.team.attackDir * HALF_L;
  if (kind === 'finesse') return doFinesseShot(player, aimDir, charge, perfect);
  // full-power rockets are harder to place accurately
  var aimZ = clamp((aimDir.lengthSq() > 0 ? aimDir.z : 0) * 3.2 + rand(-1, 1) * (1.15 - player.shootSkill) * (1 + charge * 0.7),
    -GOAL_W / 2 + 0.4, GOAL_W / 2 - 0.4);
  var isPen = ball.penTaker === player && ball.carrier === player;
  if (isPen) {
    // v2.25 penalties: full aim goes for the corner, inside the post — the green zone and his finishing decide how close
    aimZ = clamp((aimDir.lengthSq() > 0 ? aimDir.z : 0) * 2.75 + rand(-1, 1) * (1.05 - player.shootSkill) * (perfect ? 0.4 : 1) * (0.6 + charge * 0.8), -GOAL_W / 2 + 0.45, GOAL_W / 2 - 0.45);
  }
  var to = new THREE.Vector3(goalX - player.pos.x, 0, aimZ - player.pos.z);
  var d = to.length();
  var power = clamp((15 + d * 0.35 + player.data.shoot * 0.04) * (0.72 + 0.55 * charge), 12, 33);
  var lift = clamp(2.0 + d * 0.09 + charge * 1.6 + rand(-0.8, 1.0), 1.0, 7.0);
  var hm = heightMod(player);
  if (hm === 'low') { lift = clamp(lift * 0.3, 0.5, 1.5); power *= 1.12; }
  else if (hm === 'high') { lift = clamp(lift * 1.9, 4.2, 8.5); power *= 0.85; }
  var errSk = player.shootSkill;
  if (hasTrait(player, 'Power Shot')) power *= 1.12;
  if (hasTrait(player, 'Finesse')) errSk = clamp(errSk + 0.14, 0, 1);
  if (perfect) { errSk = clamp(errSk + 0.22, 0, 1); power *= 1.04; }
  if (isPen) { errSk = clamp(errSk + 0.3, 0, 0.97); lift = clamp(lift, 0.6, 2.4); }
  // v2.22 TIMED FINISH: a second tap of K just as the boot meets the ball
  if (timed === 'green') { errSk = clamp(errSk + 0.28, 0, 1); power *= 1.04; perfect = true; }
  else if (timed === 'red') { errSk = clamp(errSk - 0.2, 0, 1); }
  if (window.__fsDebug && timed) (window.__fsDebug.timed = window.__fsDebug.timed || []).push(timed);
  if (player === controlledPlayer && timed) {
    flashPowerLabel(timed === 'green' ? '🟢 TIMED FINISH' : '🔴 MISTIMED', timed === 'green' ? '#7ed957' : '#ff7043');
    if (timed === 'green' && Math.random() < 0.5 && teams.length) setTimeout(function () { say(pickT(['Sweet timing from ' + player.name + '!', 'He has caught that one perfectly!']), 1, 'excited'); }, 300);
  } else if (player === controlledPlayer) {
    if (perfect) flashPowerLabel('🟢 PERFECT STRIKE', '#7ed957');
    else if (charge > 0.9) flashPowerLabel('🔴 OVERHIT — hard to keep down', '#ff7043');
  }
  if (hm === 'low' && hasTrait(player, 'Low Driven')) power *= 1.1;
  if (hm === 'high' && hasTrait(player, 'Chip Master')) { power *= 1.08; errSk = clamp(errSk + 0.15, 0, 1); }
  if (teams.length && match.state === 'play') {
    var st = statsFor(player.team);
    st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.42 - d * 0.012 + charge * 0.05, 0.03, 0.6)) * 100) / 100;
    if (Math.random() < 0.55) sayShot(player.name, d > 20);
  }
  kickBall(player, to, power, lift, errSk);
  ball.wasShot = true;
  ball.shotPerfect = !!perfect;
  momentumKick(player.team, 0.08);
  exciteCrowd(0.35);
}

// ---------- v2.26 FIFA-STYLE PENALTIES ----------
// camera behind the taker · an aim marker on the goal that wobbles with his nerves · a run-up · and when the
// computer shoots, YOU choose your keeper's dive (left / right / stay, hold up for high)
var pkRet = null;
function buildPkReticle() {
  var g = new THREE.Group();
  var mat = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide });
  var ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 40), mat); g.add(ring);
  var halo = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.6, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide })); g.add(halo);
  var dot = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), mat); g.add(dot);
  [0, 1, 2, 3].forEach(function (i) {
    var tick = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.22), mat);
    var a = i * Math.PI / 2; tick.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); tick.rotation.z = a + Math.PI / 2; g.add(tick);
  });
  g.renderOrder = 20; g.children.forEach(function (c) { c.renderOrder = 20; });
  g.visible = false; scene.add(g);
  pkRet = { g: g, mat: mat };
}
function pkComposure(p) {
  var c = (p.shootSkill || 0.6) + (hasTrait(p, 'Finesse') ? 0.05 : 0);
  if (match.shootout && (match.shootout.h.length >= 4 || match.shootout.a.length >= 4)) c -= 0.12;   // the pressure kicks
  return clamp(c, 0.3, 0.95);
}
function startPk(taker, team) {
  var gk = otherTeam(team).keeper();
  match.pk = { taker: taker, team: team, gk: gk, ad: team.attackDir, spot: ball.pos.clone(), aimZ: 0, aimY: 1.0, t: 0, phase: 'aim',
    user: humanTake(team, taker), comp: pkComposure(taker), ft: 0, gkZ: 0 };
  if (!humanTake(team, taker) && otherTeam(team) === home && teamSwitching(home)) setTimeout(function () { flashPowerLabel(touchMode ? '🧤 stick = move · CURL + stick = dive' : '🧤 ← → move · E + arrow = dive (↖ ↗ = high)', '#7ed957'); }, 60);
}
function pkDrift(pk) {
  var A = (1 - pk.comp) * 1.0;
  return { z: Math.sin(pk.t * 2.1) * A + Math.sin(pk.t * 5.3) * A * 0.25, y: Math.sin(pk.t * 2.9 + 1) * A * 0.55 };
}
// user released K: start the run-up; the strike goes where the marker is at that moment (plus power error)
function startPkRunup(p, charge, perfect, target) {
  var pk = match.pk; if (!pk) return;
  var dr = pkDrift(pk);
  var z = target ? target.z : pk.aimZ + dr.z * (perfect ? 0.5 : 1);
  var y = target ? target.y : pk.aimY + dr.y * (perfect ? 0.5 : 1);
  if (!target) {
    if (charge > 0.85) y += (charge - 0.85) * 6;           // leaned back — it flies high
    var sk = (1 - p.shootSkill) * (perfect ? 0.3 : 0.9);
    z += rand(-1, 1) * sk; y += rand(-0.6, 0.6) * sk;
  }
  pk.tz = z; pk.ty = Math.max(0.15, y);
  pk.speed = 17 + clamp(charge, 0.2, 1) * 11 + (perfect ? 2 : 0);
  pk.perfect = !!perfect;
  pk.phase = 'runup'; pk.rt = 0;
  ball.carrier = null; ball.vel.set(0, 0, 0); ball.pos.set(pk.spot.x, BALL_R, pk.spot.z);
  ball.lastKicker = p; ball.kickCooldown = 2;
  pk.from = new THREE.Vector3(pk.spot.x - pk.ad * 2.6, 0, pk.spot.z + (p.human && p.human.foot === 'L' ? 1 : -1) * 1.1);
  p.pos.copy(pk.from); p.vel.set(0, 0, 0); p.facing.set(pk.ad, 0, 0);
  if (pkRet) pkRet.g.visible = false;
}
function pkStrike(p) {
  var pk = match.pk;
  var goalX = pk.ad * HALF_L;
  var dx = goalX - ball.pos.x, dz = pk.tz - ball.pos.z, dist = Math.sqrt(dx * dx + dz * dz);
  var t = dist / pk.speed * 1.05;
  var vy = (pk.ty - BALL_R - 0.5 * GRAVITY * t * t) / t;
  kickBall(p, new THREE.Vector3(dx, 0, dz), pk.speed, vy, 0.999);
  setAnim(p, 'kick', 0.62); p.anim.kind = 'shot';
  ball.wasShot = true; ball.saveTried = true; ball.shotPerfect = pk.perfect;
  if (teams.length && match.state === 'play' && !match.shootout) statsFor(p.team).shots++;
  kickSound(12); exciteCrowd(0.5);
  pk.phase = 'flight'; pk.ft = 0;
  var gk = pk.gk;
  if (pk.user) {
    // the computer keeper goes as the ball is struck: he reads it, or guesses
    var read = Math.random() < 0.18 + ((gk.defSkill || 60) - 60) / 400;
    var dive = read ? (Math.abs(pk.tz) < 0.9 ? 0 : Math.sign(pk.tz)) : (Math.random() < 0.16 ? 0 : (Math.random() < 0.5 ? -1 : 1));
    var high = read ? pk.ty > 1.5 : Math.random() < 0.3;
    pkKeeperGo(pk, dive, high);
    pkResolve(pk, dive, high, 0, 0);
  } else if (pk.uDive) {
    pkResolve(pk, pk.uDive.dive, pk.uDive.high, pk.uDive.z, 0);    // YOU went before the strike
  } else pk.waitUser = true;                                        // YOU can still react for a split second (E)
}
// v2.27 the keeper launches: sideways dive (low or high), a jump straight up, or he stands
function pkKeeperGo(pk, dive, high) {
  var gk = pk.gk;
  gk.panT = 1.4;
  if (dive) {
    gk.vel.set(0, 0, dive * (high ? 7.5 : 8.5)); setAnim(gk, 'dive', 0.95, dive * (gk.team.attackDir >= 0 ? 1 : -1));
    if (gk.anim) gk.anim.high = high;
  } else if (high) { gk.vel.set(0, 0, 0); setAnim(gk, 'header', 0.7); }
  else { gk.vel.set(0, 0, 0); setAnim(gk, 'stumble', 0.5, 1); }
}
// decide the save: did he go the right way, how far is the ball from where he started, how high, how late
function pkResolve(pk, dive, high, gz, late) {
  var gk = pk.gk;
  pk.dive = dive; pk.high = high; pk.waitUser = false;
  var rel = pk.tz - (gz || 0);
  var right = dive === 0 ? (Math.abs(rel) < (high ? 1.1 : 0.95) && (!high || pk.ty > 1.0)) : Math.sign(rel) === dive && Math.abs(rel) > 0.3 && Math.abs(rel) < 4.0;
  var saveP = 0;
  if (right) {
    saveP = dive === 0 ? (high ? 0.85 - Math.max(0, pk.ty - 2.2) * 0.8 : 0.88 - Math.max(0, pk.ty - 1.6) * 0.5) :
      clamp(0.86 - Math.max(0, Math.abs(rel) - 1.3) * 0.26 - Math.max(0, pk.ty - 1.55) * (high ? 0.15 : 0.6) - Math.max(0, 0.6 - pk.ty) * (high ? 0.5 : 0), 0.08, 0.9);
    saveP = clamp(saveP + ((gk.defSkill || 60) - 70) / 250 - (pk.speed - 24) * 0.02 - (pk.perfect ? 0.12 : 0), 0.05, 0.92);
    if (late > 0) saveP *= clamp(1 - late * 1.9, 0, 1);          // reacting after the strike: less time to get there
  } else if (Math.abs(rel) < 0.55 && pk.ty < 0.8) saveP = 0.3;     // a trailing leg
  pk.save = Math.random() < saveP;
  if (Math.abs(pk.tz) > GOAL_W / 2 - 0.1 || pk.ty > GOAL_H - 0.1) pk.save = false;   // it is going wide / over anyway
  if (window.__fsDebug) (window.__fsDebug.pkLog = window.__fsDebug.pkLog || []).push({ user: pk.user, tz: +pk.tz.toFixed(2), ty: +pk.ty.toFixed(2), gz: +(gz || 0).toFixed(2), dive: dive, high: high, late: +late.toFixed(2), saveP: +saveP.toFixed(2), save: pk.save });
}
// v2.27 YOU in goal on their penalty: arrows (or WASD / the stick) slide you along the line,
// E dives the way you are pushing — push up and to the side for a high dive, just up to jump, nothing to stay big in the middle.
// Go too early and the taker sees it and puts it the other way.
function pkUserKeeper(dt) {
  var pk = match.pk;
  if (!pk || pk.user || !pk.gk || pk.skip) return false;
  if (pk.phase === 'flight' && pk.ft > 1.0) return false;
  var inp = inputDir();
  if (!pk.uDive && pk.phase !== 'flight') {
    pk.gkZ = clamp((pk.gkZ || 0) + inp.x * pk.ad * 3.4 * dt, -GOAL_W / 2 + 0.6, GOAL_W / 2 - 0.6);
  }
  if (justPressed['KeyE'] && !pk.uDive && !(pk.phase === 'flight' && !pk.waitUser)) {
    var dv = Math.abs(inp.x) > 0.3 ? Math.sign(inp.x) * pk.ad : 0, hi = inp.z < -0.4;
    pk.uDive = { dive: dv, high: hi, z: pk.gk.pos.z, when: pk.phase };
    pkKeeperGo(pk, dv, hi);
    if (pk.phase === 'flight') pkResolve(pk, dv, hi, pk.uDive.z, pk.ft);
    else if (pk.phase === 'runup' && dv && pk.rt < 0.45 && Math.random() < 0.65) {
      pk.tz = -dv * rand(1.2, 2.8);          // he sees you go early — and rolls it the other way
      if (Math.random() < 0.7) say(pickT(['The keeper went early — and ' + pk.taker.name + ' saw it!', 'Too early from the keeper!']), 1, 'excited');
    }
  }
  if (pk.gk === controlledPlayer) aiKeeper(pk.gk, dt);
  return true;
}
function aiPkTake(p) {
  // the computer taker: a corner most of the time, sometimes down the middle, height varies; the odd one goes wide
  var r = Math.random(), side = Math.random() < 0.5 ? -1 : 1;
  var z = r < 0.14 ? rand(-0.5, 0.5) : side * rand(1.5, 3.3), y = Math.random() < 0.3 ? rand(1.4, 2.2) : rand(0.25, 1.1);
  if (Math.random() < 0.08 * (1.2 - p.shootSkill)) { z = side * rand(3.7, 4.4); }
  var pk0 = match.pk;
  if (pk0 && pk0.uDive && pk0.uDive.dive && Math.random() < 0.8) z = -pk0.uDive.dive * rand(1.3, 3.0);     // you went before he even ran up
  else if (pk0 && Math.abs(pk0.gkZ || 0) > 0.6 && Math.random() < 0.55) z = -Math.sign(pk0.gkZ) * rand(1.6, 3.2);   // you moved off centre: the bigger side
  startPkRunup(p, rand(0.5, 0.8), Math.random() < p.shootSkill * 0.5, { z: z, y: y });
}
function updatePk(dt) {
  var pk = match.pk;
  if (!pkRet) buildPkReticle();
  if (!pk || match.paused || menuOpen) { if (!pk && pkRet) { pkRet.g.visible = false; var mm0 = document.getElementById('minimap'); if (mm0) mm0.style.visibility = ''; } return; }
  pk.t += dt;
  var mm = document.getElementById('minimap'); if (mm) mm.style.visibility = 'hidden';
  if (pk.phase === 'aim') {
    if (ball.carrier !== pk.taker && match.state === 'play' && pk.t > 0.5) { match.pk = null; pkRet.g.visible = false; return; }
    if (pk.user) {
      var inp = inputDir();
      pk.aimZ = clamp(pk.aimZ + inp.x * pk.ad * 5.0 * dt, -4.3, 4.3);
      pk.aimY = clamp(pk.aimY - inp.z * 2.8 * dt, 0.2, 2.9);
      var dr = pkDrift(pk);
      pkRet.g.visible = true;
      pkRet.g.position.set(pk.ad * (HALF_L - 0.02), clamp(pk.aimY + dr.y, 0.1, 3.2), pk.aimZ + dr.z);
      pkRet.g.rotation.set(0, -pk.ad * Math.PI / 2, 0);
      var ch = chargingP === pk.taker ? shotCharge : 0;
      pkRet.mat.color.setHex(ch >= PERFECT_LO && ch <= PERFECT_HI ? 0x7ed957 : ch > PERFECT_HI ? 0xff7043 : 0xffd54f);
      var sc = 1 + Math.sin(pk.t * 6) * 0.06; pkRet.g.scale.set(sc, sc, sc);
    } else pkRet.g.visible = false;
  } else if (pk.phase === 'runup') {
    pk.rt += dt;
    var u = Math.min(1, pk.rt / 0.6), p = pk.taker;
    var tx = pk.spot.x - pk.ad * 0.35, tz = pk.spot.z + (pk.from.z - pk.spot.z) * 0.25;
    p.pos.set(pk.from.x + (tx - pk.from.x) * u, 0, pk.from.z + (tz - pk.from.z) * u);
    p.vel.set((tx - pk.from.x) / 0.6, 0, (tz - pk.from.z) / 0.6);
    ball.pos.set(pk.spot.x, BALL_R, pk.spot.z); ball.vel.set(0, 0, 0);
    if (u >= 1) pkStrike(p);
  } else if (pk.phase === 'flight') {
    pk.ft += dt;
    if (pk.waitUser && pk.ft > 0.32) { pkKeeperGo(pk, 0, false); pkResolve(pk, 0, false, pk.gk.pos.z, 0.6); }
    if (!pk.skip && !pk.saved && pk.ft < 1.2) { ball.saveTried = true; if (pk.gk) pk.gk.panT = Math.max(pk.gk.panT || 0, 0.15); }
    if (!pk.skip && pk.save && !pk.saved && ball.pos.x * pk.ad >= HALF_L - 0.75 && !ball.carrier) {
      pk.saved = true;
      var gkS = pk.gk;
      gkS.pos.z = clamp(ball.pos.z - pk.dive * 0.4, -GOAL_W / 2, GOAL_W / 2);
      if (pk.dive === 0 || Math.random() < 0.3) {
        gkS.panT = 0; ball.vel.set(0, 0, 0); ball.pos.set(gkS.pos.x, 1.0, gkS.pos.z);
        ball.carrier = gkS; ball.lastKicker = gkS; ball.lastTouchTeam = gkS.team;
        if (!match.shootout) keeperPickUp(gkS);
      } else {
        ball.vel.set(-pk.ad * rand(4, 8), rand(1.5, 3.5), pk.dive * rand(3, 6));
        ball.lastKicker = gkS; ball.lastTouchTeam = gkS.team; ball.wasShot = false;
      }
      saySave(gkS.name); crowdReact('ooh', 0.6); exciteCrowd(0.7);
      gkS.matchRating = clamp((gkS.matchRating || 6) + 0.6, 4, 10);
      if (gkS.team.isUser) flashPowerLabel('🧤 SAVED IT!', '#7ed957');
    }
    if (pk.ft > 2.6) { match.pk = null; ball.penTaker = null; }
  }
}

// v2.27 KNUCKLEBALL (Y): struck dead-centre with the laces and no spin — it flutters left and right and dips late.
// Best from 20–35 m and from free kicks; the keeper cannot read it and can only parry it.
function knuckleShot(p, aimDir) {
  if (ball.carrier !== p) return;
  var goalX = p.team.attackDir * HALF_L;
  var az = aimDir && aimDir.lengthSq() > 0 ? aimDir.z : 0;
  var aimZ = clamp(az * 2.3 + rand(-1, 1) * (1.15 - p.shootSkill) * 1.1, -GOAL_W / 2 + 1.0, GOAL_W / 2 - 1.0);
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var d = to.length();
  var power = clamp(23 + p.data.shoot * 0.04 + d * 0.06, 24, 31);
  var t = d / (power * 0.93);
  var dipAt = t * 0.5, dip = 4.2;
  var dipDrop = 0.5 * dip * (t - dipAt) * (t - dipAt);
  var yGoal = clamp(1.75 + rand(-0.35, 0.45) * (1.2 - p.shootSkill), 0.6, 2.9) + dipDrop;   // aims high, the dip brings it under the bar
  var lift = clamp((yGoal - BALL_R + 4.905 * t * t) / t, 1.2, 9);
  if (teams.length && match.state === 'play') {
    var st = statsFor(p.team); st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.3 - d * 0.008, 0.03, 0.3)) * 100) / 100;
  }
  kickBall(p, to, power, lift, clamp(p.shootSkill + 0.32, 0, 1));
  setAnim(p, 'kick', 0.62); p.anim.kind = 'shot';
  var w = rand(5.5, 8.5);
  ball.knuckle = { t: 0, w: w, ph: rand(0, Math.PI * 2), a: rand(0.28, 0.5), dipAt: dipAt, dip: dip };
  ball.knuckleT = t * 1.3;
  ball.wasShot = true; ball.shotPerfect = Math.random() < p.shootSkill * 0.35;
  kickSound(9); exciteCrowd(0.5);
  if (p === controlledPlayer) flashPowerLabel('🦋 KNUCKLEBALL', '#80deea');
  if (teams.length && Math.random() < 0.7) say(pickT(['Knuckleball from ' + p.name + '! Look at it move!', p.name + ' hits it with no spin — it is dancing in the air!', 'A knuckler from ' + p.name + '!']), 1, 'excited');
  if (window.__fsDebug) window.__fsDebug.knuckles = (window.__fsDebug.knuckles || 0) + 1;
}
// v2.24 TRIVELA (I): struck with the outside of the boot — it starts inside the post and swerves away into the corner
// v2.28 TRAINING TARGETS (like the skill games): glowing rings in the goal — hit them for points.
// Top corners 300, bottom corners 200, a plain goal 50. Best score is kept.
var train = null;
var TRAIN_SPOTS = [[1, 1.85, 300], [-1, 1.85, 300], [1, 0.45, 200], [-1, 0.45, 200]];
function setupTraining() {
  if (train) return;
  train = { score: 0, streak: 0, rings: [], hud: null, flash: 0 };
  var gx = home.attackDir * (HALF_L + 0.05);
  var mat = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
  TRAIN_SPOTS.forEach(function (sp, i) {
    var m = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 8, 32), mat.clone());
    m.position.set(gx, sp[1], sp[0] * (GOAL_W / 2 - 0.7));
    m.rotation.y = Math.PI / 2;
    scene.add(m);
    train.rings.push({ m: m, z: m.position.z, y: sp[1], pts: sp[2], on: true, t: 0 });
  });
  var h = document.createElement('div'); h.id = 'train-hud';
  h.style.cssText = 'position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(10,16,28,.88);color:#fff;border-radius:10px;padding:6px 16px;font:800 15px system-ui,sans-serif;z-index:6;white-space:nowrap;pointer-events:none';
  (el.statsPanel.parentNode || document.body).appendChild(h);
  train.hud = h;
  drawTrainHud();
}
function drawTrainHud() {
  if (!train) return;
  train.hud.innerHTML = '🎯 TARGETS <span style="color:#ffd54f">' + train.score + '</span>' + (train.streak > 1 ? ' <span style="color:#ff7043">🔥×' + train.streak + '</span>' : '') +
    ' <span style="color:#90a4ae;font-weight:600;font-size:12px;margin-left:8px">best ' + (save.trainBest || 0) + '</span>';
}
function trainingTargetHit(z, y) {
  if (!train) return false;
  train.scoredN = ball.kickN;
  var hit = null;
  train.rings.forEach(function (r) { if (r.on && Math.abs(r.z - z) < 0.75 && Math.abs(r.y - y) < 0.75 && (!hit || r.pts > hit.pts)) hit = r; });
  if (hit) {
    train.streak++;
    var pts = hit.pts * Math.min(train.streak, 4);
    train.score += pts;
    hit.on = false; hit.t = 3; hit.m.visible = false;
    showMessage('🎯 +' + pts, train.streak > 1 ? 'streak ×' + Math.min(train.streak, 4) + ' — keep it going!' : 'right in the target!', 1.6);
    exciteCrowd(0.7); if (typeof photogBurst === 'function') photogBurst(home.attackDir, 8, 1);
  } else {
    train.streak = 0; train.score += 50;
    showMessage('GOAL  +50', 'hit a glowing target for more', 1.6);
  }
  if (train.score > (save.trainBest || 0)) { save.trainBest = train.score; persist(); }
  drawTrainHud();
  return true;
}
function updateTraining(dt) {
  if (!trainingMode || !teams.length) return;
  if (!train) setupTraining();
  train.rings.forEach(function (r) {
    if (!r.on) { r.t -= dt; if (r.t <= 0) { r.on = true; r.m.visible = true; } }
    else { var k = 1 + Math.sin(perfNow() * 5 + r.z) * 0.08; r.m.scale.set(k, k, k); }
  });
  // a miss (wide, over, saved) ends the streak
  if (ball.wasShot && ball.kickN !== train.lastN) { train.lastN = ball.kickN; train.pendT = 3; }
  if (train.pendT > 0) {
    train.pendT -= dt;
    if (train.pendT <= 0 && train.scoredN !== train.lastN && train.streak) { train.streak = 0; drawTrainHud(); }
  }
}
function perfNow() { return performance.now() / 1000; }
function trivelaShot(p, aimDir) {
  if (ball.carrier !== p) return;
  var goalX = p.team.attackDir * HALF_L;
  // the corner on the side he is aiming at (or the far side of where he stands)
  var side = aimDir && aimDir.lengthSq() > 0 && Math.abs(aimDir.z) > 0.25 ? Math.sign(aimDir.z) : -(Math.sign(p.pos.z) || 1);
  var targetZ = side * (GOAL_W / 2 - 0.5);
  var d0 = dist2d(p.pos.x, p.pos.z, goalX, targetZ);
  var power = clamp(16 + d0 * 0.2 + p.data.shoot * 0.03, 18, 26);
  var t = d0 / (power * 0.92);
  var inward = clamp(1.6 + d0 * 0.07, 1.6, 3.6);
  var aimZ = targetZ - side * inward;                       // starts aimed inside
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var lift = clamp(1.0 + d0 * 0.06, 1.0, 3.4);
  var skill = clamp(p.shootSkill + (hasTrait(p, 'Finesse') ? 0.1 : 0) + (hasTrait(p, 'Technical') ? 0.08 : 0), 0, 1);
  if (teams.length && match.state === 'play') {
    var st = statsFor(p.team); st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.36 - d0 * 0.011, 0.03, 0.45)) * 100) / 100;
  }
  kickBall(p, to, power, lift, skill);
  setAnim(p, 'kick', 0.62); p.anim.kind = 'shot';
  if (p.human && p.human.isModel) p.anim.foot = side * p.team.attackDir > 0 ? 'L' : 'R';   // outside of the boot: swerves away from that foot
  // swerve outward — and a skilled player swerves it more exactly into the corner
  var sw = inward * rand(0.8, 1.2) * (0.85 + skill * 0.2);
  ball.curveZ = side * 2 * sw / (t * t) * 0.76;        // drag slows it, so it keeps swerving longer than t
  ball.curveT = t * 1.05;
  ball.wasShot = true; ball.shotPerfect = Math.random() < skill * 0.45;
  exciteCrowd(0.45);
  if (p === controlledPlayer) flashPowerLabel('🌪 TRIVELA', '#ffab40');
  if (teams.length && Math.random() < 0.7) say(pickT(['Outside of the boot from ' + p.name + '!', 'A trivela! Look at the swerve on that!', p.name + ' with the outside of the foot!']), 1, 'excited');
  if (window.__fsDebug) window.__fsDebug.trivelas = (window.__fsDebug.trivelas || 0) + 1;
}
// v2.23 CHIP SHOT (O): a soft scoop over the keeper — deadly when he has come off his line, easy for him if he hasn't
function chipShot(p, aimDir) {
  if (ball.carrier !== p) return;
  var goalX = p.team.attackDir * HALF_L;
  var aimZ = clamp((aimDir && aimDir.lengthSq() > 0 ? aimDir.z : 0) * 2.2 + rand(-1, 1) * (1.1 - p.shootSkill) * 1.6, -GOAL_W / 2 + 0.7, GOAL_W / 2 - 0.7);
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var d = to.length();
  var lift = clamp(6.8 + d * 0.1, 7.4, 10.5);            // high enough to clear a keeper who has come out
  var T = 2 * lift / 9.81;
  var power = clamp((d + 0.6) / T * 1.12 * (hasTrait(p, 'Chip Master') ? 1.0 : 1.0 + rand(-0.06, 0.07)), 7, 22);
  if (teams.length && match.state === 'play') {
    var st = statsFor(p.team); st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.3 - d * 0.008, 0.03, 0.35)) * 100) / 100;
  }
  kickBall(p, to, power, lift, clamp(p.shootSkill + 0.25 + (hasTrait(p, 'Chip Master') ? 0.15 : 0), 0, 1));
  setAnim(p, 'kick', 0.42); p.anim.kind = 'pass';
  ball.wasShot = true; ball.shotPerfect = false; ball.chip = true;
  exciteCrowd(0.4);
  var gk = otherTeam(p.team).keeper(), off = gk ? Math.abs(gk.pos.x - goalX) : 0;
  if (p === controlledPlayer) flashPowerLabel('🥄 CHIP', '#b388ff');
  if (teams.length && Math.random() < 0.7) say(off > 5 ? pickT([p.name + ' sees the keeper off his line — and chips!', 'Cheeky chip from ' + p.name + '!']) : pickT(['A chip from ' + p.name + '…', p.name + ' tries to lift it over…']), 1, 'excited');
  if (window.__fsDebug) window.__fsDebug.chips = (window.__fsDebug.chips || 0) + 1;
}
// v2.21 POWER SHOT: a slow, planted wind-up, then a rocket — fast and hard to save, but it takes time and needs space
function startPowerShot(p, dir) {
  p.powerWind = 0.5; p.powerAim = dir && dir.lengthSq() > 0 ? dir.clone() : null;
  p.vel.multiplyScalar(0.3);
  setAnim(p, 'kick', 0.95); p.anim.kind = 'shot';
  if (p === controlledPlayer) flashPowerLabel('💥 POWER SHOT…', '#ff9100');
}
function powerShot(p, aimDir) {
  if (ball.carrier !== p) return;
  var goalX = p.team.attackDir * HALF_L;
  var aimZ = clamp((aimDir.lengthSq() > 0 ? aimDir.z : 0) * 3.3 + rand(-1, 1) * (1.12 - p.shootSkill) * 1.3, -GOAL_W / 2 + 0.35, GOAL_W / 2 - 0.35);
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var d = to.length();
  var power = clamp(30 + p.data.shoot * 0.06 + (hasTrait(p, 'Power Shot') ? 3 : 0), 30, 38);
  var lift = clamp(0.6 + d * 0.06, 0.6, 2.6);
  if (teams.length && match.state === 'play') {
    var st = statsFor(p.team); st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.4 - d * 0.011, 0.04, 0.5)) * 100) / 100;
  }
  kickBall(p, to, power, lift, clamp(p.shootSkill * 0.92, 0, 1));
  setAnim(p, 'kick', 0.62); p.anim.kind = 'shot';
  ball.wasShot = true; ball.shotPerfect = Math.random() < p.shootSkill * 0.4; ball.powerShot = true;
  momentumKick(p.team, 0.1);
  kickSound(10); exciteCrowd(0.6);
  if (teams.length && !trainingMode) say(pickT(['POWER SHOT from ' + p.name + '!', p.name + ' absolutely LEATHERS it!', 'What a strike — ' + p.name + ' hits it with everything!']), 2, 'excited');
  if (window.__fsDebug) window.__fsDebug.powerShots = (window.__fsDebug.powerShots || 0) + 1;
}
// v2.21 PANENKA: a cheeky chipped penalty down the middle — the keeper usually dives, but if he stays it is an easy catch
function doPanenka(p) {
  var goalX = p.team.attackDir * HALF_L;
  var to = new THREE.Vector3(goalX - p.pos.x, 0, rand(-0.3, 0.3) - p.pos.z);
  kickBall(p, to, 12.6, 4.4, 0.95);
  setAnim(p, 'kick', 0.42); p.anim.kind = 'pass';
  ball.wasShot = true; ball.shotPerfect = false; ball.panenka = true;
  if (match.pk) { match.pk.phase = 'flight'; match.pk.ft = 0; match.pk.skip = true; }
  var gk = otherTeam(p.team).keeper();
  // does the keeper guess and dive? calm keepers (higher rating) stay more often
  var stays = clamp(0.25 + ((gk.defSkill || 60) - 60) / 200, 0.15, 0.45);
  ball.panenkaFooled = Math.random() > stays;
  if (ball.panenkaFooled) {
    var side = Math.random() < 0.5 ? -1 : 1;
    gk.panT = 2.4; gk.vel.set(0, 0, side * 9);
    setAnim(gk, 'dive', 0.9, side * (gk.team.attackDir >= 0 ? 1 : -1));
  }
  if (teams.length && match.state === 'play') statsFor(p.team).shots++;
  if (p === controlledPlayer) flashPowerLabel('😎 PANENKA', '#ffd54f');
  setTimeout(function () { if (teams.length) say(ball.panenkaFooled ? pickT(['A PANENKA! The keeper dives and it floats in!', 'The cheek of it! Chipped down the middle!']) : pickT(['A Panenka… and the keeper just stands there and catches it!', 'He tried the chip — and the keeper did not move!']), 2, 'excited'); }, 700);
  if (window.__fsDebug) (window.__fsDebug.panenkas = window.__fsDebug.panenkas || []).push(ball.panenkaFooled);
}

// v2.17 acrobatic finishes: a volley (ball at knee/waist height) or a bicycle kick (ball above the head)
function acroShot(p, aimZ, kind) {
  var goalX = p.team.attackDir * HALF_L;
  var bike = kind === 'bike';
  var sk = p.shootSkill || p.skill || 0.6;
  aimZ = clamp(aimZ + rand(-1.6, 1.6) * (1.2 - sk) * (bike ? 1.3 : 1), -GOAL_W / 2 + 0.3, GOAL_W / 2 - 0.3);
  var to = new THREE.Vector3(goalX - p.pos.x, 0, aimZ - p.pos.z);
  var d = to.length();
  var power = clamp((bike ? 21 : 22) + p.data.shoot * 0.07 + rand(-2, 2), 19, 31);
  var lift = bike ? rand(-0.5, 1.2) : rand(0.4, 2.6);
  if (hasTrait(p, 'Acrobat')) sk = clamp(sk + 0.15, 0, 1);
  if (teams.length && match.state === 'play') {
    var st = statsFor(p.team);
    st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp((bike ? 0.16 : 0.22) - d * 0.008, 0.03, 0.3)) * 100) / 100;
  }
  kickBall(p, to, power, lift, sk * (bike ? 0.72 : 0.86));
  ball.wasShot = true; ball.shotPerfect = Math.random() < sk * (bike ? 0.35 : 0.25);
  ball.isCross = false; ball.crossSpot = null; ball.offside = null;
  p.facing.set(bike ? -to.x / d : to.x / d, 0, bike ? -to.z / d : to.z / d);   // a bicycle kick is struck with his back to goal
  setAnim(p, bike ? 'bike' : 'volley', bike ? 1.35 : 0.6);
  p.acroT = bike ? 1.35 : 0.45;
  p.vel.set(0, 0, 0);
  kickSound(8);
  exciteCrowd(bike ? 0.75 : 0.5);
  if (teams.length && match.state === 'play' && !trainingMode) {
    say(pickT(bike ? ['An overhead kick from ' + p.name + '!', 'BICYCLE KICK! ' + p.name + ' goes for the spectacular!', p.name + ' — upside down — what an attempt!']
      : ['Volley! ' + p.name + ' hits it first time!', p.name + ' meets it on the volley!', 'Sweet volley from ' + p.name + '!']), 2, 'excited');
  }
  if (window.__fsDebug) { var A = window.__fsDebug.acro = window.__fsDebug.acro || []; A.push(kind); }
}

// v2.0 FINESSE SHOT (hold E): side-foot curler that starts wide and bends back in toward the far corner
function doFinesseShot(player, aimDir, charge, perfect) {
  var goalX = player.team.attackDir * HALF_L;
  var side = aimDir.lengthSq() > 0 && Math.abs(aimDir.z) > 0.25 ? Math.sign(aimDir.z) : -(Math.sign(player.pos.z) || 1);
  var targetZ = side * (GOAL_W / 2 - 0.55);
  var to0 = new THREE.Vector3(goalX - player.pos.x, 0, targetZ - player.pos.z);
  var d = to0.length();
  var power = clamp((13 + d * 0.3 + player.data.shoot * 0.035) * (0.8 + 0.35 * charge), 11, 26);
  var t = d / (power * 0.9);
  var outward = clamp(1.2 + d * 0.06, 1.2, 3.2);          // how far it starts outside the post
  var aimZ = targetZ + side * outward;
  var to = new THREE.Vector3(goalX - player.pos.x, 0, aimZ - player.pos.z);
  var lift = clamp(1.4 + d * 0.07 + charge * 1.1, 1.2, 4.6);
  var hm = heightMod(player);
  if (hm === 'low') lift = clamp(lift * 0.45, 0.5, 1.6);
  var errSk = clamp(player.shootSkill + 0.1 + (hasTrait(player, 'Finesse') ? 0.16 : 0) + (perfect ? 0.2 : 0), 0, 1);
  if (teams.length && match.state === 'play') {
    var st = statsFor(player.team);
    st.shots++;
    st.xg = Math.round(((st.xg || 0) + clamp(0.38 - d * 0.011, 0.03, 0.5)) * 100) / 100;
    if (Math.random() < 0.55) sayShot(player.name, d > 20);
  }
  kickBall(player, to, power, lift, errSk);
  ball.curveZ = -side * 2 * outward / (t * t);           // bends back in
  ball.curveT = t * 1.25;
  ball.wasShot = true;
  ball.shotPerfect = !!perfect;
  exciteCrowd(0.35);
  if (player === controlledPlayer) flashPowerLabel(perfect ? '🟢 PERFECT FINESSE' : '🌀 FINESSE', perfect ? '#7ed957' : '#80deea');
}

// skill move (Q): burst past a defender — high-skill players and wingers pull it off more often
// v2.13 FAKE SHOT: shape to shoot, then cut the ball the other way — defenders and the keeper buy it
function fakeShot(p, dir) {
  var TL = window.__fsDebug && window.__fsDebug.trickLog; if (TL) TL[p.team.isUser ? 'home' : 'away']++;
  p.trickCd = 1.2;
  setAnim(p, 'kick', 0.28);
  var d = (dir && dir.lengthSq() > 0) ? dir.clone().normalize() : new THREE.Vector3(p.team.attackDir * 0.3, 0, p.pos.z > 0 ? -1 : 1).normalize();
  var ok = Math.random() < 0.6 + p.skill * 0.3 + (hasTrait(p, 'Technical') ? 0.1 : 0);
  if (ok) {
    p.vel.addScaledVector(d, 3.8);
    if (ball.carrier === p) { ball.vel.x += d.x * 3.5; ball.vel.z += d.z * 3.5; }
    otherTeam(p.team).players.forEach(function (o) {
      var od = dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z);
      if (o.role === 'GK') { if (od < 14) { o.vel.multiplyScalar(0.2); setAnim(o, 'stumble', 0.4, Math.random() < 0.5 ? 1 : -1); } return; }
      if (od < 4) { o.vel.multiplyScalar(0.15); setAnim(o, 'stumble', 0.45, Math.random() < 0.5 ? 1 : -1); }
    });
    exciteCrowd(0.3);
    if (Math.random() < 0.6) say(pickT([p.name + ' shapes to shoot… and cuts it back! Lovely fake.', 'What a fake shot from ' + p.name + '!', p.name + ' sells the dummy — the defender bites!']), 2, 'excited');
  } else p.vel.multiplyScalar(0.5);
  if (p === controlledPlayer) flashPowerLabel((ok ? '✨ ' : '✖ ') + 'FAKE SHOT', ok ? '#ffd54f' : '#ff7043');
  if (window.__fsDebug) window.__fsDebug.fakes = (window.__fsDebug.fakes || 0) + 1;
}
// v2.18 rainbow flick: the ball is flicked up off the back heel, over his head and over the defender
function rainbowFlick(p) {
  if (ball.carrier !== p || p.trickCd > 0 || p.setPieceLock || p.throwIn || p.inHands) return false;
  p.trickCd = 1.7;
  var ok = Math.random() < 0.42 + p.skill * 0.45 + (hasTrait(p, 'Technical') ? 0.12 : 0) + (p.style === 'Winger' ? 0.06 : 0);
  var f = p.facing.clone().setY(0).normalize();
  ball.carrier = null; ball.lastKicker = p; ball.lastTouchTeam = p.team; ball.kickCooldown = 0.6;
  ball.passTarget = null; ball.passT = 0; ball.wasShot = false; ball.isCross = false; ball.offside = null; ball.varSnap = null;
  ball.curveT = 0;
  ball.pos.set(p.pos.x - f.x * 0.15, 0.3, p.pos.z - f.z * 0.15);
  var hs = ok ? 5.6 : 3.4;
  ball.vel.set(f.x * hs, ok ? 6.4 : 4.6, f.z * hs);        // ~1.3 s in the air, lands 7 m ahead
  p.vel.copy(f).multiplyScalar(Math.max(4.2, p.vel.length()));
  setAnim(p, 'rainbow', 0.55);
  kickSound(4);
  if (ok) {
    exciteCrowd(0.4);
    otherTeam(p.team).players.forEach(function (o) {
      var ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z, od = Math.sqrt(ox * ox + oz * oz);
      if (od < 4 && (ox * f.x + oz * f.z) > 0 && o.role !== 'GK') { o.vel.multiplyScalar(0.2); setAnim(o, 'header', 0.5); o.aiThink = Math.max(o.aiThink || 0, 0.5); }
    });
    if (teams.length && Math.random() < 0.7) say(pickT(['RAINBOW FLICK! ' + p.name + ' lifts it over his head!', 'Oh, the cheek! A rainbow flick from ' + p.name + '!', p.name + ' flicks it over the defender — outrageous!']), 2, 'excited');
  }
  if (p === controlledPlayer) flashPowerLabel((ok ? '🌈 ' : '✖ ') + 'RAINBOW FLICK', ok ? '#ffd54f' : '#ff7043');
  if (window.__fsDebug) (window.__fsDebug.rainbows = window.__fsDebug.rainbows || []).push(ok);
  return true;
}
function doTrick(p, dir) {
  if (p === controlledPlayer && objOn() && match.state === 'play') { match.objSkill = (match.objSkill || 0) + 1; if (match.objSkill >= 3) objDone('skill'); else drawObjectives(); }
  if (trainingMode && p === controlledPlayer) trainXP(p, 'pace', 3);
  var TL = window.__fsDebug && window.__fsDebug.trickLog; if (TL) TL[p.team.isUser ? 'home' : 'away']++;
  // v2.1 the move depends on the stick: back = DRAG-BACK, sideways = STEPOVER, forward = KNOCK-ON, none = ROULETTE
  if (dir && dir.lengthSq() > 0 && ball.carrier === p) {
    var dd = dir.clone().normalize();
    var fwd = dd.x * p.facing.x + dd.z * p.facing.z;
    var ok = Math.random() < 0.55 + p.skill * 0.4 + (hasTrait(p, 'Technical') ? 0.12 : 0);
    var name;
    p.trickCd = 1.2;
    if (fwd < -0.45) {
      name = 'DRAG-BACK';
      p.facing.copy(dd); p.vel.copy(dd).multiplyScalar(2.5);
      ball.pos.set(p.pos.x + dd.x * 0.5, BALL_R, p.pos.z + dd.z * 0.5);
      ball.vel.copy(dd).multiplyScalar(3);
      setAnim(p, 'stumble', 0.3, 1);
    } else if (fwd > 0.5 && nutmegVictim(p, dd)) {
      // v2.22 NUTMEG: a defender square in front — slip it through his legs and run round him
      var nv = nutmegVictim(p, dd);
      ok = Math.random() < 0.45 + p.skill * 0.4 + (hasTrait(p, 'Technical') ? 0.12 : 0);
      name = ok ? 'NUTMEG' : 'NUTMEG — blocked';
      ball.carrier = null; ball.lastKicker = p; ball.kickCooldown = 0.45;
      if (ok) {
        ball.pos.set(p.pos.x + dd.x * 0.5, BALL_R, p.pos.z + dd.z * 0.5);
        ball.vel.set(dd.x * 8.5, 0, dd.z * 8.5);
        nv.nutT = 1.0; nv.vel.set(0, 0, 0); setAnim(nv, 'stumble', 0.6, Math.random() < 0.5 ? 1 : -1);
        var side = new THREE.Vector3(-dd.z, 0, dd.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
        p.vel.copy(dd).multiplyScalar(3.5).addScaledVector(side, 3.2);   // he goes round, the ball goes through
        exciteCrowd(0.5);
        if (teams.length) setTimeout(function () { say(pickT(['NUTMEG! ' + p.name + ' puts it through his legs!', 'Oh, through the legs of ' + nv.name + '!', 'Megs! ' + nv.name + ' will not want to see that again!']), 1, 'excited'); }, 250);
        if (window.__fsDebug) window.__fsDebug.nutmegs = (window.__fsDebug.nutmegs || 0) + 1;
      } else {
        ball.vel.set(dd.x * 4, 0, dd.z * 4);           // it hits his shins and runs loose
        ball.lastKicker = p; ball.kickCooldown = 0.25;
      }
      setAnim(p, 'kick', 0.22);
    } else if (fwd > 0.5) {
      name = 'KNOCK-ON';
      ball.carrier = null; ball.lastKicker = p; ball.kickCooldown = 0.28;
      ball.vel.set(dd.x * (ok ? 9.5 : 12), 0.2, dd.z * (ok ? 9.5 : 12));
      p.vel.addScaledVector(dd, ok ? 3.5 : 1.5);
      setAnim(p, 'kick', 0.22);
    } else {
      name = 'STEPOVER';
      if(p.human.isModel)p.human.scissors=.79;
      else setAnim(p, 'kick', 0.25);
      if (ok) { p.vel.addScaledVector(dd, 4.8); ball.vel.x += dd.x * 4; ball.vel.z += dd.z * 4; }
      else { p.vel.multiplyScalar(0.4); }
    }
    if (ok) {
      exciteCrowd(0.2);
      // nearby defenders are wrong-footed for a moment
      otherTeam(p.team).players.forEach(function (o) {
        if (dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z) < 3.2) { o.vel.multiplyScalar(0.25); setAnim(o, 'stumble', 0.35, Math.random() < 0.5 ? 1 : -1); }
      });
      if (Math.random() < 0.5) sayTrick(p.name);
    }
    if (p === controlledPlayer) flashPowerLabel((ok ? '✨ ' : '✖ ') + name, ok ? '#ffd54f' : '#ff7043');
    return;
  }
  p.trickCd = 1.6;
  p.trickAnim = 0.45;
  var d = (dir && dir.lengthSq() > 0) ? dir.clone() : p.facing.clone();
  var success = Math.random() < 0.5 + p.skill * 0.45 + (p.style === 'Winger' ? 0.08 : 0) + (hasTrait(p, 'Technical') ? 0.15 : 0);
  if (success) {
    var burst = d.multiplyScalar(5.5);
    p.vel.add(burst);
    if (ball.carrier === p) {
      ball.vel.x += burst.x * 0.8;
      ball.vel.z += burst.z * 0.8;
    }
    exciteCrowd(0.25);
    if (Math.random() < 0.6) sayTrick(p.name);
  } else if (ball.carrier === p) {
    // fluffed it — heavy touch, ball runs loose
    ball.carrier = null;
    ball.vel.set(p.facing.x * 6.5, 0.5, p.facing.z * 6.5);
    ball.lastKicker = p;
    ball.kickCooldown = 0.5;
  }
}

// v2.22 the defender standing square in front, close enough to nutmeg
function nutmegVictim(p, dd) {
  var best = null;
  otherTeam(p.team).players.forEach(function (o) {
    if (o.sentOff || o.role === 'GK') return;
    var ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z, ol = Math.sqrt(ox * ox + oz * oz);
    if (ol < 0.6 || ol > 2.6) return;
    if ((ox * dd.x + oz * dd.z) / ol > 0.82 && (!best || ol < best.d)) best = { o: o, d: ol };
  });
  return best ? best.o : null;
}

// ---------- Movement ----------
// Signed yaw avoids the zero vector and the 180-degree deadlock of normalized lerp.
function turnFacing(face,target,rate,dt){
  var delta=Math.atan2(face.z*target.x-face.x*target.z,face.dot(target));
  var yaw=Math.atan2(face.x,face.z)+delta*(1-Math.exp(-rate*dt));
  face.set(Math.sin(yaw),0,Math.cos(yaw));
}
function movePlayer(p, desired, sprinting, dt) {
  if (p.throwIn) desired = new THREE.Vector3();
  if (p.nutT > 0) desired = new THREE.Vector3();    // nutmegged: rooted to the spot for a moment

  if (sprinting && desired.lengthSq() > 0) p.stamina = Math.max(0, p.stamina - p.drain * dt);
  else p.stamina = Math.min(100, p.stamina + 3.5 * dt);
  var staminaMul = 0.82 + 0.18 * (p.stamina / 100);
  var maxSpeed = p.maxSpeed * staminaMul * (sprinting ? 1.32 : 1.0);
  if (ball.carrier === p) maxSpeed *= 0.88;
  if (p.jockey) maxSpeed *= 0.66;

  var targetVel = desired.clone().multiplyScalar(maxSpeed);
  var dv = targetVel.sub(p.vel);
  var dvLen = dv.length();
  var maxDelta = p.accel * dt;
  if (dvLen > maxDelta) dv.multiplyScalar(maxDelta / dvLen);
  p.vel.add(dv);

  p.pos.addScaledVector(p.vel, dt);
  p.pos.x = clamp(p.pos.x, -HALF_L - 2, HALF_L + 2);
  p.pos.z = clamp(p.pos.z, -HALF_W - 2, HALF_W + 2);

  if (!p.throwIn) {
    if (p.vel.lengthSq() > 0.4) {
      var f = p.vel.clone().normalize();
      turnFacing(p.facing,f,15,dt);
    } else if (ball.carrier !== p) {
      var tb = new THREE.Vector3(ball.pos.x - p.pos.x, 0, ball.pos.z - p.pos.z);
      if (tb.lengthSq() > 0.5) turnFacing(p.facing,tb,4,dt);
    }
  }

  if (p.jockey && ball.carrier) {
    // jockeying: always square up to the dribbler, low and side-on
    var tj = new THREE.Vector3(ball.carrier.pos.x - p.pos.x, 0, ball.carrier.pos.z - p.pos.z);
    if (tj.lengthSq() > 0.01) turnFacing(p.facing,tj,16,dt);
  }
  var sp = p.vel.length();
  p.runPhase += dt * (2 + sp * 3.6);
  animateHuman(p.human, sp, p.runPhase, p.throwIn);
  if(p.human.isModel){
    var h=p.human;
    h.freeRun=!p.anim&&!p.slideTimer&&!p.throwIn&&!p.jockey&&!p.inHands;
    var accel=(sp-(h.lastPace||0))/Math.max(.001,dt);
    h.lastPace=sp;
    h.drive=(h.drive||0)+(clamp(accel/12,-.6,1)-(h.drive||0))*(1-Math.exp(-9*dt));
    h.wear.x=Math.min(1,h.wear.x+sp*dt*.003);
    if(p.slideTimer>0) h.wear.y=Math.min(1,h.wear.y+dt*(weather.rain?1.6:.85));
    var lateral=p.facing.z*p.vel.x-p.facing.x*p.vel.z;
    h.bank=(h.bank||0)+(clamp(lateral*.085,-.24,.24)-(h.bank||0))*(1-Math.exp(-13*dt));
    if(!p.anim && !p.throwIn && !p.jockey && !p.slideTimer){
      h.torsoGrp.rotation.z-=h.bank;
      h.head.rotation.y+=h.bank*1.4;
      h.armL.rotation.z+=Math.abs(h.bank)*.85;
      h.armR.rotation.z-=Math.abs(h.bank)*.85;
      if(ball.carrier===p && !p.inHands) h.head.rotation.x+=.055;
    }
  }
  if (p.inHands && ball.carrier === p && !p.anim) holdPose(p.human, POSE.gkHold, false, 1);
  if (p.jockey) { p.human.torsoGrp.rotation.x = 0.32; p.human.kneeL.rotation.x += 0.35; p.human.kneeR.rotation.x += 0.35; }

  // sliding tackle pose: laid out, legs extended
  if (p.slideTimer > 0) {
    p.slideTimer = Math.max(0, p.slideTimer - dt);
    if (p.human.isModel) {
      // real slide tackle from the free animation pack (feet first, one leg tucked)
      if (clipName(p.human) !== 'Slide_Start' && clipName(p.human) !== 'Slide_Loop') playClip(p.human, 'Slide_Start', { speed: 1.5, fadeIn: 0.08 });
      else if (clipName(p.human) === 'Slide_Start' && p.human.clip.t > 0.45) playClip(p.human, 'Slide_Loop', { loop: true, fadeIn: 0.05 });
      if (p.slideTimer <= 0.12) stopClip(p.human);
      p.mesh.position.set(p.pos.x, 0, p.pos.z);
    } else {
      p.human.torsoGrp.rotation.x = 1.15;
      p.human.legL.rotation.x = 1.35;
      p.human.legR.rotation.x = 1.1;
      p.mesh.position.set(p.pos.x, -0.35, p.pos.z);
    }
    p.mesh.rotation.y = Math.atan2(p.facing.x, p.facing.z);
    p.trickCd = Math.max(0, p.trickCd - dt);
    return;
  }

  p.trickCd = Math.max(0, p.trickCd - dt);
  if (p.acroWant > 0) p.acroWant -= dt;
  if (p.acroT > 0) p.acroT -= dt;
  p.mesh.position.set(p.pos.x, 0, p.pos.z);
  var rotY = Math.atan2(p.facing.x, p.facing.z);
  if (p.trickAnim > 0) {
    p.trickAnim = Math.max(0, p.trickAnim - dt);
    rotY += (1 - p.trickAnim / 0.45) * Math.PI * 2;   // roulette spin
  }
  p.mesh.rotation.y = rotY;
  applyActionAnim(p, dt);
}

// ---------- Trophy scenes (title celebrations with confetti) ----------
var goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.85, roughness: 0.25, emissive: 0x332200 });
function buildTrophy() {
  var g = new THREE.Group();
  var base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 12), new THREE.MeshLambertMaterial({ color: 0x3e2723 }));
  g.add(base);
  var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.28, 10), goldMat);
  stem.position.y = 0.18;
  g.add(stem);
  var bowl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
  bowl.rotation.x = Math.PI;
  bowl.position.y = 0.42;
  g.add(bowl);
  [-1, 1].forEach(function (sd) {
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 12), goldMat);
    handle.position.set(sd * 0.2, 0.42, 0);
    g.add(handle);
  });
  g.visible = false;
  scene.add(g);
  return g;
}
var trophyMesh = buildTrophy();
var confetti = (function () {
  var N = 500;
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(N * 3);
  var col = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) {
    pos[i * 3] = rand(-18, 18); pos[i * 3 + 1] = rand(0, 14); pos[i * 3 + 2] = rand(-18, 18);
    var cc = new THREE.Color().setHSL(Math.random(), 0.9, 0.6);
    col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true }));
  pts.visible = false;
  pts.frustumCulled = false;
  scene.add(pts);
  return pts;
})();
var trophyScene = null;
function startTrophyScene(label) {
  var winners = home;
  var cap = null;
  winners.players.forEach(function (p) { if (!cap || p.data.ovr > cap.data.ovr) cap = p; });
  // gather the squad in the centre circle
  winners.players.forEach(function (p, i) {
    if (p === cap) { p.pos.set(0, 0, 0); return; }
    var ang = (i / winners.players.length) * Math.PI * 2;
    p.pos.set(Math.cos(ang) * 2.6, 0, Math.sin(ang) * 2.6);
  });
  trophyScene = { angle: rand(0, 6), captain: cap, label: label };
  trophyMesh.visible = true;
  confetti.visible = true;
  exciteCrowd(1);
  sayParts([
    { t: 'And there it is! ' + winners.name + ' have won ' + label + '!', e: 'euphoric' },
    { t: 'Lift it high, captain! What scenes here at Meridian Park!', e: 'euphoric' },
    { t: 'They will remember this night for a very long time.', e: 'analyst' }
  ], 3, ['trophy']);
}
function endTrophyScene() {
  trophyScene = null;
  trophyMesh.visible = false;
  confetti.visible = false;
}
function updateTrophyScene(dt) {
  if (!trophyScene) return false;
  trophyScene.angle += dt * 0.32;
  var cap = trophyScene.captain;
  home.players.forEach(function (p, i) {
    var bounce = Math.abs(Math.sin(perf * 3.2 + i * 1.1)) * 0.28;
    p.mesh.position.set(p.pos.x, bounce, p.pos.z);
    p.mesh.rotation.y = Math.atan2(cap.pos.x - p.pos.x, cap.pos.z - p.pos.z) || 0;
    p.human.armL.rotation.x = -2.9;
    p.human.armR.rotation.x = -2.9;
    if (p.human.kneeL) { p.human.kneeL.rotation.x = 0.2; p.human.kneeR.rotation.x = 0.2; }
  });
  trophyMesh.position.set(cap.pos.x, 2.35 + Math.abs(Math.sin(perf * 3.2)) * 0.28, cap.pos.z);
  trophyMesh.rotation.y += dt * 0.8;
  // confetti rain
  var arr = confetti.geometry.attributes.position.array;
  for (var i2 = 0; i2 < arr.length; i2 += 3) {
    arr[i2 + 1] -= (2.2 + (i2 % 7) * 0.25) * dt;
    arr[i2] += Math.sin(perf * 2 + i2) * 0.01;
    if (arr[i2 + 1] < 0) arr[i2 + 1] = rand(10, 14);
  }
  confetti.geometry.attributes.position.needsUpdate = true;
  return true;
}

// ---------- Action animations (layered over the run cycle) ----------
// p.anim = { type: 'kick'|'throw'|'dive'|'header'|'stumble'|'fall', t, dur, dir }
// launch flat and forward, glide, land on the chest, push back up
function diveHeadAnim(p, h, u, model) {
  var k = u < 0.22 ? u / 0.22 : u < 0.68 ? 1 : Math.max(0, 1 - (u - 0.68) / 0.32);
  p.mesh.rotation.order = 'YXZ';
  p.mesh.rotation.x = 1.38 * k;
  p.mesh.position.y += 0.55 * Math.sin(Math.min(1, u / 0.5) * Math.PI) * (u < 0.5 ? 1 : 0) + 0.18 * k;
  if (model) poseKF(h, POSE.dive, 0.45, false, k);
  else { h.armL.rotation.x = -2.8 * k; h.armR.rotation.x = -2.8 * k; }
}
function setAnim(p, type, dur, dir) {
  if (!p) return;
  if (p.anim && p.anim.type === 'diveHead' && p.mesh) { p.mesh.rotation.x = 0; p.mesh.rotation.order = 'XYZ'; }
  if (p.anim && p.anim.type === 'bike' && p.mesh) { p.mesh.rotation.x = 0; p.mesh.rotation.order = 'XYZ'; }
  if (type === 'fall' && p.human && p.human.isModel) dur = Math.max(dur, 1.5);
  p.anim = { type: type, t: dur, dur: dur, dir: dir || 1 };
}
function applyActionAnim(p, dt) {
  var a = p.anim;
  if (!a) { p.mesh.rotation.z = 0; if (p.mesh.rotation.order === 'YXZ' && !(p.acroT > 0)) { p.mesh.rotation.x = 0; p.mesh.rotation.order = 'XYZ'; } return; }
  a.t -= dt;
  if (a.t <= 0) { if (a.type === 'bike') { p.mesh.rotation.x = 0; p.mesh.rotation.order = 'XYZ'; } p.anim = null; p.mesh.rotation.z = 0; return; }
  var u = 1 - a.t / a.dur;          // 0 → 1 through the animation
  var h = p.human;
  if (a.type === 'bike' || a.type === 'volley') return acroAnim(p, a, u);
  if (h.isModel) return applyModelAction(p, a, u);
  if (a.type === 'kick') {
    // backswing then drive through the ball
    var ang = u < 0.35 ? -1.0 * (u / 0.35) : (-1.0 + 2.4 * ((u - 0.35) / 0.65));
    h.legR.rotation.x = ang;
    if (h.kneeR) h.kneeR.rotation.x = u < 0.35 ? 1.2 : 0.2;
    h.legL.rotation.x = -0.15;
    h.torsoGrp.rotation.x = 0.12 + u * 0.1;
  } else if (a.type === 'rainbow') {
    h.legR.rotation.x = 1.1 * Math.sin(u * Math.PI); if (h.kneeR) h.kneeR.rotation.x = 1.6 * Math.sin(u * Math.PI);
  } else if (a.type === 'throw') {
    var ta = -2.7 + 2.2 * u;        // arms whip forward overhead
    h.armL.rotation.x = ta;
    h.armR.rotation.x = ta;
  } else if (a.type === 'diveHead') {
    diveHeadAnim(p, h, u, false);
  } else if (a.type === 'dive') {
    var d = Math.min(1, u * 2.2);
    p.mesh.rotation.z = a.dir * 1.25 * d * (u > 0.75 ? (1 - (u - 0.75) / 0.25) : 1);
    p.mesh.position.y = -0.5 * Math.sin(Math.min(1, u * 1.4) * Math.PI) ;
    h.armL.rotation.x = -2.6;
    h.armR.rotation.x = -2.6;
    if (h.elbowL) { h.elbowL.rotation.x = -0.1; h.elbowR.rotation.x = -0.1; }
  } else if (a.type === 'header') {
    p.mesh.position.y = 0.38 * Math.sin(u * Math.PI);
    h.torsoGrp.rotation.x = 0.45 * Math.sin(u * Math.PI * 2);
  } else if (a.type === 'stumble') {
    h.torsoGrp.rotation.x = 0.6 * Math.sin(u * Math.PI);
    p.mesh.rotation.z = a.dir * 0.25 * Math.sin(u * Math.PI);
  } else if (a.type === 'fall') {
    // go down... then pick yourself back up
    var down = u < 0.45 ? (u / 0.45) : (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
    h.torsoGrp.rotation.x = 1.5 * down;
    p.mesh.position.y = -0.55 * down;
    h.legL.rotation.x = 0.8 * down;
    h.legR.rotation.x = 0.5 * down;
  }
}
// v2.17 bicycle kick: up off the ground, falls back with the legs scissoring over his head, lands on his back, gets up
function acroAnim(p, a, u) {
  var h = p.human, sy = p.mesh.scale.y || 1;
  if (a.type === 'volley') {
    // side-on volley: leans away, kicking leg swings high across the body
    var lefty = h.foot === 'L';
    if (h.isModel) poseKF(h, POSE.volley, u, lefty);
    else { h.legR.rotation.x = -1.3 * Math.sin(u * Math.PI); h.torsoGrp.rotation.x = -0.2; }
    p.mesh.rotation.z = (lefty ? -1 : 1) * 0.38 * Math.sin(Math.min(1, u * 1.4) * Math.PI);
    p.mesh.position.y = 0.12 * Math.sin(Math.min(1, u * 1.6) * Math.PI);
    return;
  }
  p.mesh.rotation.order = 'YXZ';
  var c = 0.9 * sy;
  var back = u < 0.4 ? smooth01(u / 0.4) : u < 0.72 ? 1 : 1 - smooth01((u - 0.72) / 0.28);
  var th = -1.4 * back;                                       // tipped backwards, head down toward the grass
  var air = Math.sin(Math.PI * Math.min(1, u / 0.5)) * (u < 0.5 ? 0.75 : 0);
  var land = u < 0.42 ? 0 : u < 0.72 ? smooth01((u - 0.42) / 0.15) : 1 - smooth01((u - 0.72) / 0.28);
  p.mesh.rotation.x = th;
  p.mesh.position.y = air + c - c * Math.cos(th) - (c - 0.22 * sy) * land * Math.abs(Math.sin(th));
  p.mesh.position.x -= p.facing.x * c * Math.sin(th);
  p.mesh.position.z -= p.facing.z * c * Math.sin(th);
  if (h.isModel) poseKF(h, POSE.bike, u, h.foot === 'L');
  else { h.legR.rotation.x = -2.2 * Math.sin(Math.min(1, u * 2) * Math.PI / 2); h.legL.rotation.x = -0.8; }
}
// v2.2 real footballers: full-body keyframed actions + free animation clips
function applyModelAction(p, a, u) {
  var h = p.human;
  var lefty = a.foot ? a.foot === 'L' : h.foot === 'L';
  if (a.type === 'kick') {
    poseKF(h, POSE[a.kind] || (a.dur < 0.3 ? POSE.pass : POSE.shot), u, lefty);
    if (a.kind === 'shot' && u > 0.25 && u < 0.6) p.mesh.position.y = 0.06 * Math.sin((u - 0.25) / 0.35 * Math.PI);  // hop off the standing foot
    if (a.rabona) {     // the kicking leg wraps round behind the standing leg
      var kl = lefty ? h.legL : h.legR, sw = Math.sin(clamp(u / 0.7, 0, 1) * Math.PI);
      if (kl) kl.rotation.z += (lefty ? -1 : 1) * 0.75 * sw;
      if (h.torsoGrp) h.torsoGrp.rotation.y += (lefty ? 1 : -1) * 0.35 * sw;
    }
  } else if (a.type === 'rainbow') {
    poseKF(h, POSE.rainbow, u, lefty);
    p.mesh.position.y = 0.1 * Math.sin(Math.min(1, u * 2) * Math.PI);
  } else if (a.type === 'throw') {
    poseKF(h, POSE.throwin, u, false);
  } else if (a.type === 'diveHead') {
    diveHeadAnim(p, h, u, true);
  } else if (a.type === 'dive') {
    var d = Math.min(1, u * 2.2);
    var side = a.dir >= 0 ? 1 : -1;
    p.mesh.rotation.z = side * 1.3 * d * (u > 0.75 ? (1 - (u - 0.75) / 0.25) : 1);
    p.mesh.position.y = 0.25 * Math.sin(Math.min(1, u * 1.6) * Math.PI) - 0.35 * d * (u > 0.75 ? (1 - (u - 0.75) / 0.25) : 1) + (a.high ? 0.85 * Math.sin(Math.min(1, u * 1.5) * Math.PI) : 0);
    poseKF(h, POSE.dive, u, side > 0);
  } else if (a.type === 'header') {
    p.mesh.position.y = 0.42 * Math.sin(u * Math.PI);
    poseKF(h, POSE.header, u, false);
  } else if (a.type === 'stumble') {
    poseKF(h, POSE.stumble, u, a.dir < 0);
    p.mesh.rotation.z = a.dir * 0.12 * Math.sin(u * Math.PI);
  } else if (a.type === 'fall') {
    if (!a.started) {
      a.started = true;
      playClip(h, 'Hit_Knockback', { speed: 1.25, fadeIn: 0.06 });
    }
    if (!a.up && u > 0.5) { a.up = true; playClip(h, 'LayToIdle', { speed: 1.9, fadeIn: 0.1 }); }
  }
}

// Test the animated skeleton as a chain of rounded segments. Only build
// world-space samples for nearby pairs, once per player per frame.
var contactChains=[
  ['pelvis','spine_03',.222],['spine_03','Head',.17],['Head','Head',.155],
  ['upperarm_l','lowerarm_l',.103],['lowerarm_l','hand_l',.087],
  ['upperarm_r','lowerarm_r',.103],['lowerarm_r','hand_r',.087],
  ['thigh_l','calf_l',.126],['calf_l','foot_l',.102],['foot_l','ball_l',.11],
  ['thigh_r','calf_r',.126],['calf_r','foot_r',.102],['foot_r','ball_r',.11]
];
function contactSamples(p,frame){
  var samples=p.contactPoints || (p.contactPoints=[]);
  if(p.contactFrame===frame) return samples;
  p.contactFrame=frame;
  var bones=p.human.bones, n=0;
  p.mesh.updateMatrixWorld(true);
  contactChains.forEach(function(chain){
    var a=bones[chain[0]], b=bones[chain[1]]||a;
    if(!a) return;
    var start=a.matrixWorld.elements,end=b.matrixWorld.elements, steps=a===b?0:3;
    for(var j=0;j<=steps;j++){
      var t=steps?j/steps:0, v=samples[n] || (samples[n]={}); n++;
      v.x=start[12]+t*(end[12]-start[12])-p.pos.x;
      v.y=start[13]+t*(end[13]-start[13])+(a===b && chain[0]==='Head' ? .105 : 0);
      v.z=start[14]+t*(end[14]-start[14])-p.pos.z;
      v.r=chain[2];
    }
  });
  samples.length=n;return samples;
}
var contactFrame=0;
function resolveBodies(ps,celebration,posed){
  var frame=++contactFrame;
  for(var pass=0;pass<6;pass++){
    var changed=false;
    for(var i=0;i<ps.length;i++) for(var j=i+1;j<ps.length;j++){
      var a=ps[i], b=ps[j];
      if(a.sentOff||b.sentOff) continue;
      var dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d2=dx*dx+dz*dz;
      if(d2>6.25) continue;
      var d=Math.sqrt(d2), nx=d>1e-6?dx/d:1,nz=d>1e-6?dz/d:0;
      var gap=(celebration?1.06:.78)-d;
      if(posed && a.human.bones && b.human.bones){
        var aa=contactSamples(a,frame),bb=contactSamples(b,frame);
        for(var u=0;u<aa.length;u++) for(var v=0;v<bb.length;v++){
          var q=aa[u],r=bb[v],rad=q.r+r.r,dy=q.y-r.y;
          if(Math.abs(dy)>=rad) continue;
          var x=dx+r.x-q.x,z=dz+r.z-q.z;
          var across=x*nz-z*nx, square=rad*rad-dy*dy-across*across;
          if(square>0 && x*x+z*z+dy*dy<rad*rad)
            gap=Math.max(gap,Math.sqrt(square)-x*nx-z*nz);
        }
      }
      if(gap<=.0001) continue;
      changed=true;
      var share=celebration && a===celebration.p?0:celebration && b===celebration.p?1:.5;
      var closing=Math.min(0,(b.vel.x-a.vel.x)*nx+(b.vel.z-a.vel.z)*nz);
      a.pos.x-=nx*gap*share;a.pos.z-=nz*gap*share;
      b.pos.x+=nx*gap*(1-share);b.pos.z+=nz*gap*(1-share);
      a.vel.x+=nx*closing*share;a.vel.z+=nz*closing*share;
      b.vel.x-=nx*closing*(1-share);b.vel.z-=nz*closing*(1-share);
    }
    if(!changed) break;
  }
  ps.forEach(function(p){
    if(!p.sentOff){p.mesh.position.x=p.pos.x;p.mesh.position.z=p.pos.z;}
  });
}
// Read the original closing speeds before the solver cancels the impact.
function checkOffBallContact(ps) {
  if (match.state !== 'play' || trainingMode || penaltyMode || match.shootout ||
      (ball.carrier && ball.carrier.throwIn) || perf < match.contactResume) return;
  for (var i=0;i<ps.length;i++) {
    var runner=ps[i];
    if (runner.sentOff || runner===ball.carrier || runner.diveT>0) continue;
    var sliding=runner.slideTimer>0 && !runner.slideHit;
    if (!sliding && runner.vel.length()<Math.max(7,runner.maxSpeed*1.08)) continue;
    for (var j=0;j<ps.length;j++) {
      var target=ps[j];
      if (target.sentOff || target.team===runner.team || target===ball.carrier) continue;
      var dx=target.pos.x-runner.pos.x, dz=target.pos.z-runner.pos.z;
      var d=Math.hypot(dx,dz);
      if (d>(sliding?1.08:.78) || Math.abs(target.pos.x)>HALF_L || Math.abs(target.pos.z)>HALF_W) continue;
      if (dist2d(target.pos.x,target.pos.z,ball.pos.x,ball.pos.z)<2.25) continue;
      if (d<.001) {
        dx=runner.vel.x-target.vel.x; dz=runner.vel.z-target.vel.z;
        d=Math.hypot(dx,dz);
        if (d<.001) continue;
      }
      dx/=d; dz/=d;
      var drive=runner.vel.x*dx+runner.vel.z*dz;
      var drift=target.vel.x*dx+target.vel.z*dz;
      // Ignore glancing contact, parallel runs and equally committed races.
      if (sliding ? drive<2 || drive-drift<2.5 :
          drive<runner.vel.length()*.88 || drive-drift<6 || drive+drift<4) continue;
      if (sliding) runner.slideHit=true;
      match.contactResume=perf+1.25;
      callFoul(runner,target.pos.clone(),'FOUL!',sliding?'offBallSlide':'charge',target);
      return;
    }
  }
}
function separatePlayers() {
  var ps=allPlayers();
  checkOffBallContact(ps);
  resolveBodies(ps,null,false);
  // nobody runs through the referee...
  for (var k = 0; k < ps.length; k++) {
    var p2 = ps[k];
    var rx = p2.pos.x - referee.pos.x, rz = p2.pos.z - referee.pos.z;
    var rd = Math.sqrt(rx * rx + rz * rz);
    if (rd < 0.6 && rd > 0.001) {
      p2.pos.x = referee.pos.x + (rx / rd) * 0.6;
      p2.pos.z = referee.pos.z + (rz / rd) * 0.6;
      var vn = (p2.vel.x * rx + p2.vel.z * rz) / rd;
      if (vn < 0) { p2.vel.x -= (rx / rd) * vn; p2.vel.z -= (rz / rd) * vn; }
    }
    // ...or through the goalposts
    for (var gi = 0; gi < 2; gi++) {
      var gx = gi === 0 ? -HALF_L : HALF_L;
      for (var pi = 0; pi < 2; pi++) {
        var pz = pi === 0 ? -GOAL_W / 2 : GOAL_W / 2;
        var px2 = p2.pos.x - gx, pz2 = p2.pos.z - pz;
        var pd = Math.sqrt(px2 * px2 + pz2 * pz2);
        if (pd < 0.4 && pd > 0.001) {
          p2.pos.x = gx + (px2 / pd) * 0.4;
          p2.pos.z = pz + (pz2 / pd) * 0.4;
          var vn2 = (p2.vel.x * px2 + p2.vel.z * pz2) / pd;
          if (vn2 < 0) { p2.vel.x -= (px2 / pd) * vn2; p2.vel.z -= (pz2 / pd) * vn2; }
        }
      }
    }
  }
}

// ---------- AI ----------
var aiTick = 0;
function assignPressers() {
  teams.forEach(function (t) {
    t.players.forEach(function (p) { p.pressJob = false; });
    var hasBall = ball.carrier && ball.carrier.team === t;
    if (hasBall) return;
    if (ball.restartProtect > 0 && ball.carrier) return;
    var count = t.mentality === 'allout' ? 4 : t.mentality === 'attacking' ? 3 : (t.mentality === 'defensive' || t.mentality === 'bus') ? 1 : 2;
    if (!t.isUser) {
      if (save.difficulty >= 4) count++;
      if (save.difficulty <= 1) count = Math.max(1, count - 1);
      if (tacticOf(t)) count = Math.max(1, count + tacticOf(t).press);
    }
    var sorted = t.players.filter(function (p) { return p.role !== 'GK'; })
      .sort(function (a, b) {
        // ball-winners hunt the ball more eagerly
        var da = dist2d(a.pos.x, a.pos.z, ball.pos.x, ball.pos.z) - (a.style === 'Ball-Winner' ? 6 : 0);
        var db = dist2d(b.pos.x, b.pos.z, ball.pos.x, ball.pos.z) - (b.style === 'Ball-Winner' ? 6 : 0);
        return da - db;
      });
    for (var i = 0; i < sorted.length && i < count; i++) {
      if (i === 0 || dist2d(sorted[i].pos.x, sorted[i].pos.z, ball.pos.x, ball.pos.z) < 18) {
        sorted[i].pressJob = true;
      }
    }
    // v2.8 any defender the dribbler runs at steps in: goal-side and within a few metres = engage him
    var dc = ball.carrier;
    if (dc && dc.team !== t && !dc.throwIn && !dc.inHands) {
      var ogx = -t.attackDir * HALF_L;
      sorted.forEach(function (m) {
        if (isHuman(m) || m.pressJob) return;
        var dx = m.pos.x - dc.pos.x, dz = m.pos.z - dc.pos.z, dl = Math.sqrt(dx * dx + dz * dz);
        var gx = ogx - dc.pos.x, gz = -dc.pos.z, gl = Math.sqrt(gx * gx + gz * gz) || 1;
        var goalSide = (dx * gx + dz * gz) / ((dl || 1) * gl) > 0.2;
        var danger = Math.abs(dc.pos.x - ogx) < 35;
        if (dl < (danger ? 6 : 4) && goalSide) m.pressJob = true;
      });
    }
    // v2.0 TEAMMATE PRESS (hold X): your nearest team-mate hunts the ball with you
    if (t.isUser && keys['KeyX']) {
      var helper = sorted.filter(function (m) { return m !== controlledPlayer; })[0];
      if (helper) helper.pressJob = true;
    }
  });
}

// v2.9 how much a player loves to dribble: wingers and technical players most, better on harder levels
function flair(p) {
  var f = p.style === 'Winger' ? 0.55 : p.style === 'Poacher' ? 0.35 : p.style === 'Playmaker' ? 0.3 : p.role === 'FW' ? 0.3 : p.role === 'MF' ? 0.2 : 0.08;
  if (hasTrait(p, 'Technical')) f += 0.2;
  f += (p.skill - 0.7) * 0.8;
  if (!p.team.isUser) f += ((save && save.difficulty !== undefined ? save.difficulty : 3) - 2) * 0.05;
  return clamp(f, 0.05, 0.95);
}
// computer skill moves: stepover past him, drag-back when he is tight, knock-on into space for quick players
function aiSkillMove(p, near, nd, away) {
  var ad = p.team.attackDir, d;
  if (Math.abs(p.pos.x - ad * HALF_L) < 26 && Math.abs(p.pos.z) < 18 && Math.random() < 0.35) {
    fakeShot(p, new THREE.Vector3(ad * 0.3, 0, away)); p.aiThink = Math.max(p.aiThink || 0, 0.45); return;
  }
  var r = Math.random();
  if (nd > 1.4 && nd < 3.2 && near && (near.pos.x - p.pos.x) * ad > 0.6 && r < 0.12 && rainbowFlick(p)) { p.aiThink = Math.max(p.aiThink || 0, 1.0); return; }
  if (near && nd > 0.9 && nd < 2.4 && r < 0.14 && nutmegVictim(p, new THREE.Vector3(near.pos.x - p.pos.x, 0, near.pos.z - p.pos.z).normalize())) d = new THREE.Vector3(near.pos.x - p.pos.x, 0, near.pos.z - p.pos.z).normalize();
  else if (nd < 1.7 && r < 0.3) d = new THREE.Vector3(-ad * 0.8, 0, away * 0.6);                  // drag-back and turn away
  else if (nd > 2.2 && p.data.pace > 70 && r < 0.6) d = new THREE.Vector3(ad, 0, away * 0.75); // knock it past him and run
  else if (r < 0.85) d = new THREE.Vector3(ad * 0.2, 0, away);                                 // stepover / body feint
  else d = null;                                                                              // roulette
  doTrick(p, d);
  p.aiThink = Math.max(p.aiThink || 0, 0.45);          // keep the ball after the move instead of passing at once
}
// v2.10/v2.11 a FIFA-style cross to a runner (lofted to drop at head height, or driven low) — computer and you
function boxRunners(p) {
  var ad = p.team.attackDir;
  return p.team.players.filter(function (m) { return m !== p && m.role !== 'GK' && !m.sentOff && m.pos.x * ad > HALF_L - 22 && Math.abs(m.pos.z) < 14; });
}
// v2.29 RABONA (R): he wraps the kicking leg behind the standing leg. Out wide near the box it is a cross to
// your runners; anywhere else it is a curling shot. Showy, a little less accurate — the crowd loves it.
function rabona(p, dir) {
  if (ball.carrier !== p) return;
  var ad = p.team.attackDir, wide = Math.abs(p.pos.z) > 11 && p.pos.x * ad > HALF_L - 32;
  var runners = wide ? boxRunners(p) : [];
  if (runners.length) crossBall(p, runners[0], false);
  else doShot(p, dir, rand(0.45, 0.65), 'finesse', Math.random() < p.shootSkill * 0.3);
  if (ball.carrier === p) return;
  if (p.anim) { p.anim.rabona = true; p.anim.dur = Math.max(p.anim.dur || 0.5, 0.6); }
  exciteCrowd(0.55); crowdReact('ooh', 0.5);
  if (p === controlledPlayer) flashPowerLabel('🦵 RABONA', '#f48fb1');
  if (teams.length && Math.random() < 0.75) say(pickT(['A RABONA from ' + p.name + '!', p.name + ' with the rabona — the cheek of it!', 'Behind the standing leg! ' + p.name + '!']), 1, 'excited');
  if (window.__fsDebug) window.__fsDebug.rabonas = (window.__fsDebug.rabonas || 0) + 1;
}
// v2.31 LONG THROW (K on a throw-in near their box): a flat, fast throw into the six-yard box for the big men
function longThrowOK(p) { return p.throwIn && p.pos.x * p.team.attackDir > HALF_L - 34; }
function longThrow(p, dir) {
  if (ball.carrier !== p) return;
  var ad = p.team.attackDir, gx = ad * HALF_L;
  var tz = clamp(-Math.sign(p.pos.z) * rand(-1.5, 3.5) + (dir && dir.lengthSq() > 0 ? dir.z * 2 : 0), -8, 8);
  var tx = gx - ad * rand(5.5, 9.5);
  var to = new THREE.Vector3(tx - p.pos.x, 0, tz - p.pos.z), d = to.length();
  var T = clamp(0.75 + d * 0.035, 0.9, 1.6), lift = (2.3 - 2.2 + 4.905 * T * T) / T;   // drops in at head height
  var power = d / T / 0.7;                                     // throws are dampened by 0.7 in kickBall
  kickBall(p, to, power, lift, 0.9);
  ball.isCross = true;
  exciteCrowd(0.5);
  if (p === controlledPlayer) flashPowerLabel('💪 LONG THROW', '#80d8ff');
  if (teams.length && Math.random() < 0.6) say(pickT(['A long throw from ' + p.name + ' — into the mixer!', p.name + ' launches it into the box!', 'Long throw! Everybody up!']), 1, 'excited');
  if (window.__fsDebug) window.__fsDebug.longThrows = (window.__fsDebug.longThrows || 0) + 1;
}
function crossBall(p, runner, low) {
  var ad0 = p.team.attackDir;
  var bx = ad0 * clamp(Math.abs(runner.pos.x) + (runner.vel.x * ad0) * 0.6, HALF_L - 12, HALF_L - 4.5), bz = clamp(runner.pos.z + runner.vel.z * 0.6, -6, 6);
  var cd = dist2d(p.pos.x, p.pos.z, bx, bz);
  // v2.12 a computer defender who has shown the crosser down the line can block the cross
  var oppT = otherTeam(p.team);
  if (!oppT.isUser && teams.length) {
    var cdx = (bx - p.pos.x) / (cd || 1), cdz = (bz - p.pos.z) / (cd || 1), lvlB = (save && save.difficulty !== undefined) ? save.difficulty : 3;
    var blk = oppT.players.filter(function (o) {
      if (o.role === 'GK' || o.sentOff) return false;
      var ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z, ol = Math.sqrt(ox * ox + oz * oz) || 1;
      return ol < 2.1 && (ox * cdx + oz * cdz) / ol > 0.35;
    })[0];
    if (blk && Math.random() < clamp(0.22 + ((blk.defSkill || 60) - 60) / 150 + lvlB * 0.04, 0.12, 0.5)) {
      kickBall(p, new THREE.Vector3(cdx, 0, cdz), 10, 1, p.passSkill, true);
      ball.vel.set(ad0 * rand(2.5, 6), rand(1, 3.5), Math.sign(p.pos.z || 1) * rand(1.5, 5));
      ball.isCross = false; ball.crossSpot = null; ball.passTarget = null; ball.passT = 0;
      ball.lastKicker = blk; ball.lastTouchTeam = blk.team; ball.kickCooldown = 0.3;
      setAnim(blk, 'stumble', 0.4);
      if (Math.random() < 0.6) say(pickT(['Blocked by ' + blk.name + '!', blk.name + ' gets in the way of the cross.']), 1);
      if (p === controlledPlayer) flashPowerLabel('🛑 BLOCKED', '#ff8a65');
      if (window.__fsDebug) window.__fsDebug.blocks = (window.__fsDebug.blocks || 0) + 1;
      return;
    }
  }
  if (low) kickBall(p, new THREE.Vector3(bx - p.pos.x, 0, bz - p.pos.z), clamp(cd * 0.7 + 8, 10, 24), 0.6, p.passSkill, true);
  else {
    var vy = clamp(5.6 + cd * 0.04, 5.6, 7.4);
    var tH = (vy + Math.sqrt(vy * vy - 2 * 9.81 * 1.7)) / 9.81;
    kickBall(p, new THREE.Vector3(bx - p.pos.x, 0, bz - p.pos.z), clamp(cd / tH * 1.06, 8, 28), vy, clamp(p.passSkill + 0.1, 0, 1), true);
  }
  ball.isCross = !low;
  ball.crossSpot = new THREE.Vector3(bx, 0, bz);
  if (window.__fsDebug) window.__fsDebug.crosses = (window.__fsDebug.crosses || 0) + 1;
  if (runner !== p) { ball.passTarget = runner; ball.passT = 3; runner.receiveAt = new THREE.Vector3(bx, 0, bz); }
  if (p === controlledPlayer) flashPowerLabel(low ? '⚡ LOW CROSS' : '🎯 CROSS', '#ffd54f');
}
// after a pass, the passer bursts forward for the return ball (one-two)
function giveAndGo(p) {
  if (p.role === 'GK' || Math.random() > (p.role === 'DF' ? 0.2 : 0.55)) return;
  var ad = p.team.attackDir;
  p.supX = clamp(p.pos.x + ad * rand(9, 14), -HALF_L + 4, HALF_L - 4);
  p.supZ = clamp(p.pos.z + rand(-4, 4), -HALF_W + 2, HALF_W - 2);
  p.supT = 2.2; p.supCd = 3; p.runT = 1.6;
}
function aiDecideCarrier(p, dt) {
  p.aiThink = (p.aiThink || 0) - dt;
  if (p.aiThink > 0) return;
  p.aiThink = 0.25 * (p.thinkMul || 1);
  var goalX = p.team.attackDir * HALF_L;
  var distGoal = dist2d(p.pos.x, p.pos.z, goalX, 0);
  var opps = otherTeam(p.team).players;
  var nearestOpp = 1e9;
  opps.forEach(function (o) { nearestOpp = Math.min(nearestOpp, dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z)); });

  var TT = tacticOf(p.team);
  var lvl = (save && save.difficulty !== undefined) ? save.difficulty : 3;
  var shootRange = (p.style === 'Poacher' ? 26 : 22) + (TT ? TT.shoot : 0) + (p.team.isUser ? 0 : 2);
  var passUnder = p.style === 'Playmaker' ? 4.5 : 3.2;
  var passChance = p.style === 'Playmaker' ? 0.9 : p.style === 'Winger' ? 0.6 : 0.8;
  var aiShot = function (far) {
    var gkC = otherTeam(p.team).keeper();
    if (gkC && distGoal > 11 && distGoal < 30 && Math.abs(gkC.pos.x - goalX) > 5.5 && Math.random() < 0.45) { chipShot(p, new THREE.Vector3(0, 0, rand(-0.6, 0.6))); return; }
    if (distGoal > 15 && distGoal < 30 && Math.random() < (hasTrait(p, 'Technical') || hasTrait(p, 'Finesse') ? 0.18 : 0.07)) { trivelaShot(p, new THREE.Vector3(0, 0, rand(-1, 1))); return; }
    if (distGoal > 14 && distGoal < 24 && (hasTrait(p, 'Technical') || hasTrait(p, 'Flair')) && Math.random() < 0.06) { rabona(p, new THREE.Vector3(0, 0, rand(-0.8, 0.8))); return; }
    if (distGoal > 21 && distGoal < 34 && Math.random() < (hasTrait(p, 'Power Shot') || hasTrait(p, 'Set-Piece Spec') ? 0.22 : 0.08)) { knuckleShot(p, new THREE.Vector3(0, 0, rand(-0.9, 0.9))); return; }
    var curl = distGoal > 13 && Math.random() < (hasTrait(p, 'Finesse') ? 0.6 : 0.25);
    // computer strikers sometimes catch it sweetly too (better on harder levels)
    var sweet = !p.team.isUser && Math.random() < p.shootSkill * (0.25 + lvl * 0.05);
    doShot(p, new THREE.Vector3(0, 0, rand(-0.8, 0.8)), far ? rand(0.6, 0.8) : undefined, curl ? 'finesse' : undefined, sweet);
  };

  // v2.4 wide in the final third: whip in a cross (wing-play sides love this)
  var ad0 = p.team.attackDir;
  var inBox = p.team.players.filter(function (m) { return m !== p && m.role !== 'GK' && m.pos.x * ad0 > HALF_L - 22 && Math.abs(m.pos.z) < 14; });
  var deep = p.pos.x * ad0 > HALF_L - 16;
  if (!p.team.isUser && Math.abs(p.pos.z) > 12 && p.pos.x * ad0 > HALF_L - 30 && (inBox.length || deep) &&
      Math.random() < (0.3 + (TT ? TT.cross : 0.2) * 0.6) * (inBox.length ? 1 : 0.5) + (deep ? 0.25 : 0)) {
    // v2.10 FIFA-style cross: aim at a runner (near post, penalty spot or far post)
    crossBall(p, inBox.length ? pick(inBox) : p.team.players.filter(function (m) { return m.role === 'FW'; })[0] || p, Math.random() < 0.2);
    return;
  }
  if (distGoal < shootRange && Math.abs(p.pos.z) < (p.team.isUser ? 22 : 14) && Math.random() < 0.75) { aiShot(false); return; }
  // v2.4 a pop from distance when there is space in front
  if (!p.team.isUser && distGoal < 33 && Math.abs(p.pos.z) < 18 && nearestOpp > 3 &&
      Math.random() < (TT ? TT.longShot : 0.03) * (0.6 + lvl * 0.15)) { aiShot(true); return; }
  // a team-mate is bursting in behind: slip him in
  if (p.team.players.some(function (m) { return (m.runT || 0) > 0.6; }) && Math.random() < (TT ? TT.through : (p.style === 'Playmaker' ? 0.55 : 0.3))) {
    doPass(p, new THREE.Vector3(p.team.attackDir, 0, rand(-0.5, 0.5)), true);
    return;
  }
  // v2.9 flair players with space keep running at the defence instead of passing straight away
  if (!p.team.isUser && nearestOpp > 5 && flair(p) > 0.35 && Math.random() < flair(p) * 0.45) return;
  // v2.3 look up: find the open team-mate further forward with a clear lane (better sides see more)
  var smart = p.team.isUser ? 0.7 : clamp(0.45 + save.difficulty * 0.1 + (TT ? TT.smart : 0), 0.35, 0.97);
  if (Math.random() < smart) {
    var ad = p.team.attackDir, bestM = null, bestS = 0;
    p.team.players.forEach(function (m) {
      if (m === p || m.role === 'GK' || m.sentOff) return;
      var dm = dist2d(m.pos.x, m.pos.z, p.pos.x, p.pos.z);
      if (dm < 6 || dm > 40) return;
      var gain = (m.pos.x - p.pos.x) * ad;
      var open = 1e9;
      opps.forEach(function (o) { open = Math.min(open, dist2d(o.pos.x, o.pos.z, m.pos.x, m.pos.z)); });
      if (open < 3.5 || !laneClear(p.pos, m.pos, opps, 1.7)) return;
      var sc = gain * 1.2 + Math.min(open, 10) * 1.5 - dm * 0.2 + ((m.supT || 0) > 0 ? 6 : 0) + (nearestOpp < 4 ? 10 : 0);
      if (sc > bestS) { bestS = sc; bestM = m; }
    });
    if (bestM && bestS > (nearestOpp < 4 ? 4 : 11)) {
      var toM = new THREE.Vector3(bestM.pos.x - p.pos.x, 0, bestM.pos.z - p.pos.z).normalize();
      doPass(p, toM, false);
      giveAndGo(p);
      return;
    }
  }
  // v2.10 switch the play: crowded on this side, a free man on the other wing
  if (!p.team.isUser && Math.random() < 0.25) {
    var crowd = opps.filter(function (o) { return dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z) < 12; }).length;
    if (crowd >= 3) {
      var far = null;
      p.team.players.forEach(function (m) {
        if (m === p || m.role === 'GK' || Math.abs(m.pos.z - p.pos.z) < 22) return;
        var op = 1e9; opps.forEach(function (o) { op = Math.min(op, dist2d(o.pos.x, o.pos.z, m.pos.x, m.pos.z)); });
        if (op > 7 && (!far || (m.pos.x - far.pos.x) * p.team.attackDir > 0)) far = m;
      });
      if (far) { doPass(p, new THREE.Vector3(far.pos.x - p.pos.x, 0, far.pos.z - p.pos.z).normalize(), false, 0.85); return; }
    }
  }
  if (nearestOpp < passUnder && Math.random() < passChance) {
    doPass(p, new THREE.Vector3(p.team.attackDir, 0, rand(-0.7, 0.7)), Math.random() < (p.style === 'Playmaker' ? 0.5 : 0.3));
    return;
  }
  if (Math.random() < (p.style === 'Playmaker' ? 0.12 : 0.06)) {
    doPass(p, new THREE.Vector3(p.team.attackDir, 0, rand(-1, 1)), false);
  }
}

function aiMovement(p, dt) {
  if (p.soHold || p.acroT > 0) { movePlayer(p, new THREE.Vector3(), false, dt); return; }
  if (wallHold(p, dt)) return;
  if (p.throwIn) {
    p.throwTimer -= dt;
    if (p.throwTimer <= 0 && !humanTake(p.team, p)) {
      if (longThrowOK(p) && Math.random() < (p.data.phys > 70 ? 0.55 : 0.3)) longThrow(p);
      else doPass(p, new THREE.Vector3(p.team.attackDir * 0.7, 0, -Math.sign(p.pos.z)), false);
    }
    movePlayer(p, new THREE.Vector3(), false, dt);
    return;
  }

  // AI set-piece taker: wait a beat, then deliver into play (never dribble the line)
  if (p.setPiece && ball.carrier === p) {
    p.setPiece.t -= dt;
    if (p.setPiece.t <= 0) {
      var gxS = p.team.attackDir * HALF_L, dG = dist2d(p.pos.x, p.pos.z, gxS, 0);
      if (p.setPiece.type === 'penalty' && match.pk && match.pk.taker === p && Math.random() >= 0.1) {
        aiPkTake(p);
      } else if (p.setPiece.type === 'penalty') {
        // pick a corner; better takers go closer to the post
        var side = Math.random() < 0.5 ? -1 : 1;
        var aimZp = side * (Math.random() < 0.15 ? 0.1 : rand(0.55, 1.0));
        if (Math.random() < 0.1) doPanenka(p);
        else doShot(p, new THREE.Vector3(0, 0, aimZp), rand(0.45, 0.75), undefined, Math.random() < p.shootSkill * 0.6);
      } else if (p.setPiece.type === 'freekick' && dG < 34 && dG > 20 && Math.abs(p.pos.z) < 16 && Math.random() < 0.22) {
        knuckleShot(p, new THREE.Vector3(0, 0, rand(-1, 1)));
      } else if (p.setPiece.type === 'freekick' && dG < 30 && Math.abs(p.pos.z) < 18 && Math.random() < 0.65) {
        doShot(p, new THREE.Vector3(0, 0, rand(-1, 1)), rand(0.4, 0.7), Math.random() < 0.6 ? 'finesse' : undefined, Math.random() < p.shootSkill * 0.4);
      } else if (p.setPiece.type === 'corner') {
        var boxX = p.team.attackDir * (HALF_L - 9);
        var boxZ = rand(-6, 6);
        var cd = dist2d(p.pos.x, p.pos.z, boxX, boxZ);
        kickBall(p, new THREE.Vector3(boxX - p.pos.x, 0, boxZ - p.pos.z), clamp(cd * 0.5 + 8, 10, 22), 4.5, p.passSkill);
      } else {
        doPass(p, new THREE.Vector3(p.team.attackDir, 0, rand(-0.8, 0.8)), Math.random() < 0.4);
      }
      p.setPiece = null;
    }
    movePlayer(p, new THREE.Vector3(), false, dt);
    return;
  }
  if (p.setPiece && ball.carrier !== p) p.setPiece = null;

  if (p.inHands && ball.carrier !== p) p.inHands = false;
  if (p.role === 'GK' && ball.carrier === p && !(p.holdBall > 0)) p.holdBall = 1.0;

  if (p.holdBall > 0) {
    p.holdBall -= dt;
    if (p.holdBall <= 0 && ball.carrier === p) {
      if (p.inHands) keeperDistribute(p);
      else doPass(p, new THREE.Vector3(p.team.attackDir, 0, rand(-0.6, 0.6)), true);
    }
    if (p.inHands && ball.carrier === p) p.facing.set(p.team.attackDir, 0, 0);   // looks upfield
    movePlayer(p, new THREE.Vector3(), false, dt);
    return;
  }

  if (p.role === 'GK') { aiKeeper(p, dt); return; }

  var desired = new THREE.Vector3();
  var sprinting = false;

  if (ball.carrier === p && p.callFor) {      // v2.37 your locked player called for it: he gets it
    var cf = p.callFor; p.callFor = null;
    if (!cf.sentOff && cf.team === p.team && !p.setPiece) {
      var tcf = new THREE.Vector3(cf.pos.x - p.pos.x, 0, cf.pos.z - p.pos.z);
      if (tcf.lengthSq() > 0.01) { p.passTo = cf; doPass(p, tcf.normalize(), false); movePlayer(p, new THREE.Vector3(), false, dt); return; }
    }
  }
  if (ball.carrier !== p) p.callFor = null;
  if (ball.carrier === p) {
    var goalX = p.team.attackDir * HALF_L;
    var dir = new THREE.Vector3(goalX - p.pos.x, 0, 0);
    dir.z += (0 - p.pos.z) * 0.02;
    // v2.10 wide men attack the byline: hug the touchline in the opposition half, then cross
    var xa = p.pos.x * p.team.attackDir;
    if (!p.team.isUser && Math.abs(p.pos.z) > 11 && xa > 0 && xa < HALF_L - 8 && p.role !== 'DF' &&
        (p.style === 'Winger' || Math.abs(p.pos.z) > 16 || (tacticOf(p.team) && tacticOf(p.team).cross > 0.4))) {
      dir.set(p.team.attackDir * 10, 0, (Math.sign(p.pos.z) * (HALF_W - 5) - p.pos.z) * 0.8);
    }
    var opps = otherTeam(p.team).players;
    var near = null, nd = 1e9;
    opps.forEach(function (o) { var d = dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z); if (d < nd) { nd = d; near = o; } });
    dir.normalize();
    var fl = flair(p);
    if (near && nd < 5) {
      // v2.9 take him on: cut away from the defender (sharper for flair players)
      var away = (p.pos.z - near.pos.z) >= 0 ? 1 : -1;
      if (Math.abs(p.pos.z) > HALF_W - 6) away = -Math.sign(p.pos.z);      // don't run yourself out of play
      dir.z += away * (0.15 + fl * 0.9);
      dir.normalize();
      // skill move when he is right in front of you
      var ahead = ((near.pos.x - p.pos.x) * p.team.attackDir) > -0.3;
      if (ahead && nd < 3.4 && p.trickCd <= 0 && !p.setPieceLock && Math.random() < fl * 3.2 * dt) {
        aiSkillMove(p, near, nd, away);
        desired.copy(dir);
        movePlayer(p, desired, false, dt);
        return;
      }
    }
    desired.copy(dir);
    sprinting = nd > 6 || (fl > 0.45 && nd > 3.5);
    aiDecideCarrier(p, dt);
  } else if (p.pressJob) {
    var tx = ball.pos.x + ball.vel.x * 0.25, tz = ball.pos.z + ball.vel.z * 0.25;
    var dc = ball.carrier && ball.carrier.team !== p.team && !ball.carrier.throwIn && !ball.carrier.inHands ? ball.carrier : null;
    var ogx = -p.team.attackDir * HALF_L;
    if (dc) {
      // v2.8 defend like a pro: get goal-side of the dribbler, read where he is going, close him down, then go for the ball
      var gx = ogx - dc.pos.x, gz = -dc.pos.z, gl = Math.sqrt(gx * gx + gz * gz) || 1;
      var dd = dist2d(p.pos.x, p.pos.z, dc.pos.x, dc.pos.z);
      if (dd > 3) {
        var lead = clamp(dd / 8, 0.15, 0.6);
        tx = dc.pos.x + dc.vel.x * lead + gx / gl * 1.6;
        tz = dc.pos.z + dc.vel.z * lead + gz / gl * 1.6;
      } else {
        tx = ball.pos.x + dc.vel.x * 0.18;
        tz = ball.pos.z + dc.vel.z * 0.18;
      }
    }
    desired.set(tx - p.pos.x, 0, tz - p.pos.z);
    if (desired.lengthSq() > 0) desired.normalize();
    sprinting = dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z) > (dc ? 2 : 6);
    if (dc) {
      var tdx = p.pos.x - dc.pos.x, tdz = p.pos.z - dc.pos.z, tdl = Math.sqrt(tdx * tdx + tdz * tdz) || 1;
      var ggx = ogx - dc.pos.x, ggz = -dc.pos.z, ggl = Math.sqrt(ggx * ggx + ggz * ggz) || 1;
      var goalSide = (tdx * ggx + tdz * ggz) / (tdl * ggl) > 0.3;
      if (tdl < (goalSide ? 1.65 : 1.35)) attemptTackle(p, dc, dt * (goalSide ? 1.6 : 1), false);
    }
  } else if (ball.isCross && ball.crossSpot && !ball.carrier && ball.lastKicker && ball.lastKicker.team !== p.team && !p.team.isUser &&
             p.role !== 'GK' && dist2d(p.pos.x, p.pos.z, ball.crossSpot.x, ball.crossSpot.z) < 22) {
    // v2.12 defend the cross: the closest man attacks the drop zone, the others stay goal-side of their runner
    var cs2 = ball.crossSpot, ogx2 = -p.team.attackDir * HALF_L, first = null, fd = 1e9;
    p.team.players.forEach(function (q) {
      if (q.role === 'GK' || q.sentOff) return;
      var dq = dist2d(q.pos.x, q.pos.z, cs2.x, cs2.z); if (dq < fd) { fd = dq; first = q; }
    });
    var tx2 = cs2.x + (ogx2 - cs2.x) * 0.06, tz2 = cs2.z * 0.94;
    if (first !== p) {
      var mk2 = null, md2 = 8;
      otherTeam(p.team).players.forEach(function (o) {
        if (o.role === 'GK' || o === ball.lastKicker) return;
        var dm = dist2d(o.pos.x, o.pos.z, p.pos.x, p.pos.z); if (dm < md2) { md2 = dm; mk2 = o; }
      });
      if (mk2) { tx2 = mk2.pos.x + mk2.vel.x * 0.3 + Math.sign(ogx2 - mk2.pos.x) * 0.8; tz2 = mk2.pos.z + mk2.vel.z * 0.3 - Math.sign(mk2.pos.z) * 0.4; }
    }
    desired.set(tx2 - p.pos.x, 0, tz2 - p.pos.z);
    if (desired.length() > 0.3) desired.normalize(); else desired.set(0, 0, 0);
    sprinting = true;
  } else if (ball.isCross && ball.crossSpot && !ball.carrier && ball.lastKicker && ball.lastKicker.team === p.team && p !== ball.lastKicker &&
             p.role !== 'GK' && p.role !== 'DF' && dist2d(p.pos.x, p.pos.z, ball.crossSpot.x, ball.crossSpot.z) < 24) {
    // v2.10 attack the cross: the target goes for the spot, others for the near/far post around it
    var cs = ball.crossSpot, off = p === ball.passTarget ? 0 : (p.pos.z > cs.z ? 3 : -3);
    desired.set(cs.x - p.pos.x, 0, cs.z + off - p.pos.z);
    if (desired.length() > 0.3) desired.normalize(); else desired.set(0, 0, 0);
    sprinting = true;
  } else if (ball.passTarget === p && !ball.carrier) {
    // v2.3 meet the pass: step onto the line of the ball instead of waiting for it
    var ip = ballInterceptPoint(p);
    desired.set(ip.x - p.pos.x, 0, ip.z - p.pos.z);
    var di = desired.length();
    if (di < 0.3) desired.set(0, 0, 0); else desired.normalize();
    sprinting = di > 3;
  } else {
    var fp = p.team.formationPoint(p, ball.pos);
    var teamHasBall = ball.carrier && ball.carrier.team === p.team;
    if (teamHasBall && p.role === 'FW') {
      // v2.1 strikers play on the last defender's shoulder and make timed runs in behind
      var adR = p.team.attackDir;
      var lineR = otherTeam(p.team).players.map(function (o) { return o.pos.x * adR; }).sort(function (a, b) { return b - a; });
      var line2 = lineR.length > 1 ? lineR[1] : 0;
      var cx = ball.carrier.pos.x * adR;
      p.runCd = (p.runCd === undefined ? rand(1, 4) : p.runCd) - dt;
      if (p.runCd <= 0 && (p.runT || 0) <= 0 && cx > -20) { p.runT = 2.4; p.runCd = rand(5, 9); }
      var tgt = Math.max(line2 - 0.7, cx + 3);
      if ((p.runT || 0) > 0) { p.runT -= dt; tgt = line2 + 8; fp.z *= 0.65; }
      fp.x = clamp(tgt * adR, -HALF_L + 2, HALF_L - 3);
    }
    if (teamHasBall && p.role === 'MF') fp.x += p.team.attackDir * 4;
    var bc = ball.carrier, wideMoment = bc && Math.abs(bc.pos.z) > 11 && bc.pos.x * p.team.attackDir > HALF_L - 32;
    var supporting = teamHasBall && p !== controlledPlayer && supportRun(p, fp, dt);
    if (!teamHasBall) p.supT = 0;
    // v2.3 defending shape: squeeze toward the ball side and drop goal-side of the nearest attacker
    if (!teamHasBall && ball.carrier && p.role !== 'GK') {
      fp.z += (ball.pos.z - fp.z) * 0.22;
      // v2.12 the computer side sees the cross coming: back line into the box, a midfielder drops in, tight goal-side marking
      var wideD = !p.team.isUser && Math.abs(ball.carrier.pos.z) > 11 && ball.carrier.pos.x * -p.team.attackDir > HALF_L - 32;
      if (wideD && p.role === 'MF') fp.x -= p.team.attackDir * 7;
      if (p.role === 'DF') {
        var adD = p.team.attackDir, mk = null, md = 1e9;
        otherTeam(p.team).players.forEach(function (o) {
          if (o === ball.carrier || o.role === 'GK') return;
          var dd = dist2d(o.pos.x, o.pos.z, fp.x, fp.z); if (dd < md) { md = dd; mk = o; }
        });
        if (mk && md < (wideD ? 13 : 9)) {
          fp.x = mk.pos.x - adD * (wideD ? 0.9 : 1.6); fp.z = mk.pos.z * (wideD ? 0.92 : 0.85) + fp.z * (wideD ? 0.08 : 0.15);
        } else if (wideD) {
          fp.x = -adD * (HALF_L - 8); fp.z = clamp(fp.z, -7, 7);
        }
      }
    }
    desired.set(fp.x - p.pos.x, 0, fp.z - p.pos.z);
    var d = desired.length();
    if (d < 0.6) desired.set(0, 0, 0);
    else { desired.normalize(); if (d < 3) desired.multiplyScalar(0.5); }
    sprinting = d > 14 || (p.runT || 0) > 0 || (supporting && d > 4);
  }

  movePlayer(p, desired, sprinting, dt);
}

// no opponent standing in the passing lane
function laneClear(a, b, opps, w) {
  var dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
  if (L2 < 0.01) return true;
  for (var i = 0; i < opps.length; i++) {
    var o = opps[i];
    var t = clamp(((o.pos.x - a.x) * dx + (o.pos.z - a.z) * dz) / L2, 0, 1);
    if (t < 0.08) continue;
    if (dist2d(o.pos.x, o.pos.z, a.x + dx * t, a.z + dz * t) < w) return false;
  }
  return true;
}
// where along the ball's path this player can get to first
function ballInterceptPoint(p) {
  var bx = ball.pos.x, bz = ball.pos.z, vx = ball.vel.x, vz = ball.vel.z;
  var sp = Math.sqrt(vx * vx + vz * vz);
  if (sp < 1.5) return new THREE.Vector3(bx, 0, bz);
  var best = new THREE.Vector3();
  var friction=weather.rain ? .4 : weather.snow ? .85 : .55;
  if(weather.grass==='short') friction*=.8;
  if(weather.grass==='long') friction*=1.35;
  var speed=Math.max(1,p.maxSpeed*1.24*(.82+.0018*p.stamina));
  for (var t = 0.1; t < 3; t += 0.1) {
    var trav = sp * (1-Math.exp(-friction*t))/friction;
    var px = bx + vx / sp * trav, pz = bz + vz / sp * trav;
    var need = dist2d(p.pos.x, p.pos.z, px, pz) / speed;
    best.set(px,0,pz);
    if (need <= t) break;
  }
  return best;
}

// v2.3 smarter off-ball runs for the team in possession: overlaps, runs into channels, checking short to help
function supportRun(p, fp, dt) {
  var c = ball.carrier, ad = p.team.attackDir;
  p.supCd = (p.supCd === undefined ? rand(0.5, 3) : p.supCd) - dt;
  if (p.supT > 0) {
    p.supT -= dt;
    fp.x = p.supX; fp.z = p.supZ;
    return true;
  }
  // v2.10 ball out wide in the final third: forwards and the far-side midfielder attack the box
  var adR = p.team.attackDir;
  if ((p.role === 'FW' || (p.role === 'MF' && Math.sign(p.pos.z) !== Math.sign(c.pos.z))) &&
      Math.abs(c.pos.z) > 11 && c.pos.x * adR > HALF_L - 32 && !(p.boxRunCd > 0)) {
    var spots = [[HALF_L - 6, Math.sign(c.pos.z) * 3], [HALF_L - 10, 0], [HALF_L - 7, -Math.sign(c.pos.z) * 4]];
    var sp = spots[p.role === 'FW' ? (p.num % 2 ? 0 : 1) : 2];
    p.supX = sp[0] * adR; p.supZ = sp[1] + rand(-1, 1);
    p.supT = 2.6; p.boxRunCd = 3; p.runT = 1.2;
    fp.x = p.supX; fp.z = p.supZ;
    return true;
  }
  p.boxRunCd = (p.boxRunCd || 0) - dt;
  if (p.supCd > 0) return false;
  p.supCd = p.team.isUser ? rand(2, 4) : rand(3.5, 7);      // your team-mates offer runs more often
  if (p.role === 'FW') {
    // v2.11 striker on the last defender's shoulder: stays onside, ready to spin in behind for a through ball (L)
    var lines = otherTeam(p.team).players.filter(function (o) { return o.role !== 'GK'; })
      .map(function (o) { return o.pos.x * ad; }).sort(function (a, b) { return b - a; });
    var lastLine = lines.length ? lines[0] : HALF_L - 20;
    if (c.pos.x * ad < lastLine - 8 && Math.random() < 0.75) {
      p.supX = clamp(lastLine - 0.6, -HALF_L + 10, HALF_L - 8) * ad;
      p.supZ = clamp(p.pos.z + rand(-6, 6), -HALF_W + 6, HALF_W - 6);
      p.supT = rand(2, 3); p.runT = 2.6;
      fp.x = p.supX; fp.z = p.supZ;
      return true;
    }
    return false;
  }
  var cx = c.pos.x * ad, opps = otherTeam(p.team).players;
  var px = p.pos.x * ad;
  var dC = dist2d(p.pos.x, p.pos.z, c.pos.x, c.pos.z);
  var tx, tz;
  if ((p.role === 'DF') && Math.abs(p.pos.z) > 12 && cx > -10 && Math.sign(p.pos.z) === Math.sign(c.pos.z) && Math.random() < 0.5) {
    // full-back overlap: bomb on outside the carrier
    tx = cx + 12; tz = Math.sign(c.pos.z) * (HALF_W - 4);
  } else if (p.role === 'MF' && dC < 25 && Math.random() < 0.5) {
    // run into the channel between the opposition centre-back and full-back
    tx = Math.min(cx + rand(10, 16), HALF_L - 10); tz = Math.sign(p.pos.z || rand(-1, 1)) * rand(9, 16);
  } else if (dC > 18 && Math.random() < 0.6) {
    // come short to offer a simple pass
    tx = cx + rand(-4, 3); tz = c.pos.z + (p.pos.z > c.pos.z ? 1 : -1) * rand(6, 10);
  } else return false;
  tx = clamp(tx, -HALF_L + 4, HALF_L - 4); tz = clamp(tz, -HALF_W + 2, HALF_W - 2);
  // look for space: shift away from the nearest defender to the target spot
  var nx = 1e9, near = null;
  opps.forEach(function (o) { var d = dist2d(o.pos.x * ad, o.pos.z, tx, tz); if (d < nx) { nx = d; near = o; } });
  if (near && nx < 4) tz += (tz - near.pos.z) >= 0 ? 4 - nx : nx - 4;
  p.supX = tx * ad; p.supZ = clamp(tz, -HALF_W + 2, HALF_W - 2);
  p.supT = rand(2, 3.2);
  p.runT = Math.max(p.runT || 0, p.role === 'MF' ? 1.4 : 0);   // shows up for through balls
  fp.x = p.supX; fp.z = p.supZ;
  return true;
}

// ball in the gloves: roll/throw it to a free team-mate nearby, otherwise punt it long upfield
function keeperDistribute(p) {
  var opps = otherTeam(p.team).players;
  var best = null, bestS = -1e9;
  p.team.players.forEach(function (m) {
    if (m === p || m.sentOff) return;
    var d = dist2d(m.pos.x, m.pos.z, p.pos.x, p.pos.z);
    if (d < 6 || d > 32) return;
    var open = 1e9;
    opps.forEach(function (o) { open = Math.min(open, dist2d(o.pos.x, o.pos.z, m.pos.x, m.pos.z)); });
    if (open < 7 || !laneClear(p.pos, m.pos, opps, 2.2)) return;
    var s = open * 1.5 + (m.pos.x - p.pos.x) * p.team.attackDir * 0.3 - d * 0.2;
    if (s > bestS) { bestS = s; best = m; }
  });
  if (best && Math.random() < 0.75) {
    var to = new THREE.Vector3(best.pos.x - p.pos.x, 0, best.pos.z - p.pos.z);
    var d = to.length();
    kickBall(p, to, clamp(7 + d * 0.5, 9, 16), d > 16 ? 3.2 : 0.8, 0.97, true);
    ball.passTarget = best; ball.passT = 3.0;
    best.receiveAt = best.pos.clone();
  } else {
    var aim = new THREE.Vector3(p.team.attackDir, 0, rand(-0.45, 0.45));
    kickBall(p, aim, rand(23, 27), rand(7, 8.5), p.passSkill, false);
  }
}
function aiKeeper(p, dt) {
  if (match.pk && match.pk.gk === p && (match.pk.phase === 'aim' || match.pk.phase === 'runup')) {
    // v2.26 facing a penalty: he stays on his line, bouncing side to side to put the taker off — he goes when it is struck
    var pkK = match.pk;
    if (pkK.uDive) { p.panT -= dt; p.vel.multiplyScalar(1 - 2.5 * dt); p.pos.addScaledVector(p.vel, dt); return; }
    var bz = pkK.user ? Math.sin(pkK.t * 2.4) * 0.45 : (pkK.gkZ || 0) + Math.sin(pkK.t * 5) * 0.06;
    p.pos.set(pkK.ad * (HALF_L - 0.4), 0, bz); p.vel.set(0, 0, 0); p.facing.set(-pkK.ad, 0, 0);
    return;
  }
  if (p.panT > 0) { p.panT -= dt; p.vel.multiplyScalar(1 - 2.5 * dt); p.pos.addScaledVector(p.vel, dt); return; }
  if (p.upFor) {
    // up for a late corner: attack the ball in the box, then race back once it is gone
    p.upT -= dt;
    var lost = (ball.carrier && ball.carrier.team !== p.team) || ball.pos.x * p.team.attackDir < HALF_L - 30 || p.upT <= 0;
    if (lost || match.state !== 'play' && match.state !== 'freeze') {
      p.upFor = false;
      if (match.state === 'play' && Math.random() < 0.7) say(p.name + ' has to sprint back to his goal!', 1, 'tense');
    } else {
      var tgtU = ball.isCross ? new THREE.Vector3(ball.pos.x, 0, ball.pos.z) : p.upSpot;
      var toU = new THREE.Vector3(tgtU.x - p.pos.x, 0, tgtU.z - p.pos.z);
      movePlayer(p, toU.length() > 0.4 ? toU.normalize() : new THREE.Vector3(), true, dt);
      if (ball.carrier === p) kickBall(p, new THREE.Vector3(p.team.attackDir * (HALF_L - p.pos.x * p.team.attackDir), 0, -p.pos.z), 22, 1.2, p.skill);
      return;
    }
  }
  // v2.23 a chip over his head: he can only backpedal, eyes on the ball — and he can't reach one still above 2.3 m
  if (ball.chip && !ball.carrier && ball.lastKicker && ball.lastKicker.team !== p.team && Math.abs(p.pos.x + p.team.attackDir * HALF_L) > 1.2 &&
      Math.sign(ball.vel.x) === -p.team.attackDir) {
    var back = Math.min(1, Math.abs(p.pos.x + p.team.attackDir * HALF_L));
    p.vel.set(-p.team.attackDir * (2.4 + p.defSkill / 100) * back, 0, clamp(ball.pos.z - p.pos.z, -1, 1) * 1.5);
    p.pos.addScaledVector(p.vel, dt);
    if (!p.anim) setAnim(p, 'stumble', 0.3, 1);
    return;
  }
  var ownGoalX = -p.team.attackDir * HALF_L;
  var desired = new THREE.Vector3();
  var tz = clamp(ball.pos.z * 0.25, -3.2, 3.2);
  var tx = ownGoalX + p.team.attackDir * clamp(1.0 + Math.abs(ball.pos.x - ownGoalX) * 0.04, 1, 4);

  var ballComing = Math.sign(ball.vel.x) === Math.sign(ownGoalX - ball.pos.x) && Math.abs(ball.vel.x) > 4;
  var ballClose = dist2d(ball.pos.x, ball.pos.z, ownGoalX, 0) < 20;
  p.readShot=ballComing && ball.wasShot && !ball.carrier ? (p.readShot||0)+dt : 0;
  var reacted=!ball.wasShot || p.readShot>=clamp(.29-p.defSkill*.0017-(hasTrait(p,'Cat Reflexes') ? .035 : 0),.09,.23);
  if (ballComing && ballClose && reacted) {
    var t = Math.abs((ownGoalX - ball.pos.x) / (ball.vel.x || 0.001));
    if (t < 2.5) {
      tz = clamp(ball.pos.z + ball.vel.z * t, -GOAL_W / 2 - 0.5, GOAL_W / 2 + 0.5);
      tx = ownGoalX + p.team.attackDir * 0.8;
    }
  }
  // v2.12 the computer keeper comes off his line for crosses dropping near goal
  if (!p.team.isUser && ball.isCross && ball.crossSpot && !ball.carrier && ball.lastKicker && ball.lastKicker.team !== p.team) {
    var lvlK = (save && save.difficulty !== undefined) ? save.difficulty : 3;
    if (Math.abs(ball.crossSpot.x - ownGoalX) < 6.5 + lvlK * 0.4 && Math.abs(ball.crossSpot.z) < 7) { tx = ball.crossSpot.x; tz = ball.crossSpot.z; }
  }
  // v2.14 KEEPER RUSH (hold G / KEEPER button): your keeper charges out at the ball
  var rushing = p.team.isUser && keys['KeyG'] && !(ball.carrier && ball.carrier.team === p.team) && !(ball.wasShot && !ball.carrier);
  if (rushing) { tx = ball.pos.x + ball.vel.x * 0.15; tz = ball.pos.z + ball.vel.z * 0.15; }
  var claimR = hasTrait(p, 'Sweeper Keeper') ? 22 : 14;
  if (!ball.carrier && ball.vel.length() < 5 && dist2d(ball.pos.x, ball.pos.z, ownGoalX, 0) < claimR) {
    tx = ball.pos.x; tz = ball.pos.z;
  }

  var reach = 1.9;
  if (p.diveT > 0) {
    // v2.1 committed DIVE: the keeper flies across the goal; arms give a longer reach while airborne
    p.diveT -= dt;
    p.pos.addScaledVector(p.diveVel, dt);
    p.diveVel.multiplyScalar(Math.pow(0.12, dt));
    p.pos.z = clamp(p.pos.z, -GOAL_W / 2 - 1.2, GOAL_W / 2 + 1.2);
    p.mesh.position.set(p.pos.x, 0, p.pos.z);
    animateHuman(p.human, 0, 0, false);
    applyActionAnim(p, dt);
    reach = 2.3;
  } else {
    desired.set(tx - p.pos.x, 0, tz - p.pos.z);
    var d = desired.length();
    if (d < 0.2) desired.set(0, 0, 0); else desired.normalize();
    movePlayer(p, desired, d > 4 || rushing, dt);
    // rushing keeper smothers the ball at the attacker's feet (in the box he gathers it)
    if (rushing && ball.carrier && ball.carrier.team !== p.team && !ball.carrier.inHands &&
        dist2d(p.pos.x, p.pos.z, ball.carrier.pos.x, ball.carrier.pos.z) < 1.4 &&
        Math.random() < dt * 2.2 * clamp((p.defSkill || 60) / 75, 0.6, 1.3)) {
      var victimR = ball.carrier;
      setAnim(p, 'dive', 0.6, Math.sign(victimR.pos.z - p.pos.z) || 1);
      if (inOwnBox(p)) keeperPickUp(p);
      else { ball.carrier = null; ball.vel.set(p.team.attackDir * 8, 1.5, rand(-4, 4)); ball.lastKicker = p; ball.lastTouchTeam = p.team; ball.kickCooldown = 0.3; }
      setAnim(victimR, 'stumble', 0.4, 1);
      say(pickT(['The keeper is out quickly and smothers it!', 'Brave goalkeeping — straight at his feet!']), 2, 'excited');
    }
    // read the shot and launch early when it is out of reach of a simple step
    if (reacted && ballComing && ballClose && ball.wasShot && !ball.carrier) {
      var tArr = Math.abs((ownGoalX - ball.pos.x) / (ball.vel.x || 0.001));
      var lat = (ball.pos.z + ball.vel.z * tArr) - p.pos.z;
      if (tArr < 0.55 && Math.abs(lat) > 0.9 && Math.abs(ball.pos.z + ball.vel.z * tArr) < GOAL_W / 2 + 0.6) {
        var maxDive = 1.9 + p.defSkill / 55 + (hasTrait(p, 'Cat Reflexes') ? 0.4 : 0) +
          (!p.team.isUser && save.difficulty >= 4 ? (save.difficulty - 3) * 0.25 : 0);   // top-level keepers reach further
        var go = clamp(lat, -maxDive, maxDive);
        p.diveT = 0.75;
        p.diveVel = new THREE.Vector3(0, 0, go / Math.max(0.28, tArr) * 1.15);
        setAnim(p, 'dive', 0.85, Math.sign(go) * (p.team.attackDir >= 0 ? 1 : -1));
      }
    }
  }

  var bd = dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z);
  if (!ball.carrier && bd < reach && ball.pos.y < 2.3) {
    var sp = ball.vel.length();
    var shotAtGoal = Math.sign(ball.vel.x) === Math.sign(ownGoalX - ball.pos.x);
    if (sp > 9 && shotAtGoal && ball.kickCooldown < 0.35 && !ball.saveTried) {
      ball.saveTried = true;               // one save attempt per shot (it used to re-roll every frame)
      // keeper rating matters, but hard-struck shots are much harder to keep out
      var saveChance = clamp(0.15 + p.defSkill / 170 - Math.max(0, sp - 16) * 0.022, 0.1, 0.8);
      if (p.diveT > 0) saveChance = clamp(saveChance + 0.08, 0, 0.88);   // got across in time
      if (hasTrait(p, 'Cat Reflexes')) saveChance = clamp(saveChance + 0.12, 0, 0.9);
      // v2.4 the level and a green-zone release decide how often your shots beat the keeper
      var lvl = (save && save.difficulty !== undefined) ? save.difficulty : 3;
      var shooter = ball.lastKicker;
      if (shooter && shooter.team !== p.team && shooter.team.isUser) {
        var topBoost = lvl >= 5 ? 0.25 : lvl >= 4 ? 0.1 : 0;      // v2.7 World Class / Legendary keepers are a wall
        saveChance *= ball.shotPerfect ? (0.4 + lvl * 0.08 + topBoost) : (0.75 + lvl * 0.08 + topBoost);
      } else if (shooter && shooter.team !== p.team) {
        saveChance *= (1.0 - lvl * 0.02) * (ball.shotPerfect ? 0.85 : 1);   // v2.6 your keeper stays solid on hard levels
      }
      if (ball.powerShot) { saveChance *= 0.82; ball.powerShot = false; }
      var knuckled = ball.knuckleT > 0;
      if (knuckled) saveChance *= 0.8;          // v2.27 the flutter fools him
      saveChance = clamp(saveChance, 0.08, 0.92);
      if (ball.panenka) { saveChance = ball.panenkaFooled ? 0 : 0.92; ball.panenka = false; ball.penTaker = null; }
      else if (ball.penTaker && ball.lastKicker === ball.penTaker) {
        // v2.13 penalties: the keeper saves about one in four; a green-zone strike is harder to stop
        var penUser = ball.lastKicker.team.isUser;
        saveChance = clamp(0.22 + ((p.defSkill || 60) - 60) / 300 + (penUser ? lvl * 0.025 : -lvl * 0.01) - (ball.shotPerfect ? 0.1 : 0), 0.08, 0.42);
        ball.penTaker = null;
      }
      if (ball.lastKicker && ball.lastKicker.team !== p.team && match.state === 'play') {
        statsFor(ball.lastKicker.team).onT++;
        markShot(ball.lastKicker.team, 'saved');
      }
      if (Math.random() < saveChance) {
        if (!(p.diveT > 0)) setAnim(p, 'dive', 0.75, Math.sign(ball.pos.z - p.pos.z) * (p.team.attackDir >= 0 ? 1 : -1) || 1);
        saySave(p.name);
        p.matchRating = clamp((p.matchRating || 6) + 0.3, 4, 10);
        if (sp < 21 && !knuckled && Math.random() < clamp(0.35 + p.defSkill / 250 - Math.max(0, sp - 14) * 0.05, 0.15, 0.75)) {
          keeperPickUp(p);                  // caught and held
          exciteCrowd(0.4);
        } else {
          ball.vel.x = -ball.vel.x * 0.35;
          ball.vel.z += rand(-6, 6) + Math.sign(ball.pos.z || rand(-1, 1)) * 5;
          ball.vel.y = Math.abs(ball.vel.y) * 0.4 + 2.5;
          ball.lastTouchTeam = p.team;
          ball.kickCooldown = 0.4;
          ball.lastKicker = p;
          exciteCrowd(0.5);
          kickSound(8);
        }
      }
    }
  }
}

// ---------- User control ----------
function pickControlledPlayer() {
  if (!UT()) return;
  if (ball.carrier && ball.carrier.team === UT() && ball.carrier.role !== 'GK') {
    controlledPlayer = ball.carrier;
    return;
  }
  if (!ball.carrier && ball.passTarget && ball.passTarget.team === UT() && ball.passTarget.role !== 'GK') {
    controlledPlayer = ball.passTarget;
    return;
  }
  var candidate = nearestPlayer(UT(), ball.pos, true);
  if (!controlledPlayer || controlledPlayer.sentOff || controlledPlayer.role === 'GK') { controlledPlayer = candidate; return; }
  var curD = dist2d(controlledPlayer.pos.x, controlledPlayer.pos.z, ball.pos.x, ball.pos.z);
  var newD = candidate ? dist2d(candidate.pos.x, candidate.pos.z, ball.pos.x, ball.pos.z) : 1e9;
  if (newD < curD - 2.0) controlledPlayer = candidate;
}

function updateUser(dt) {
  var lockMe = CTXT ? guestLockP() : hostLockP();
  if (match.pk && !match.pk.user && !lockMe && match.pk.gk && match.pk.gk.team === UT() && pkUserKeeper(dt)) return;
  if (lockMe) {
    controlledPlayer = lockMe;          // v2.37 one player the whole match — no switching
    var mateC = ball.carrier;
    if (mateC && mateC.team === lockMe.team && mateC !== lockMe && !isHuman(mateC) && (justPressed['Space'] || justPressed['KeyL']) && !mateC.callFor) {
      mateC.callFor = lockMe; flashPowerLabel('🙋 ' + lockMe.name + ' calls for it!', '#80d8ff');
    }
  } else if (justPressed['KeyC']) {
    var sorted = UT().players.filter(function (p) { return p.role !== 'GK' && p !== controlledPlayer; })
      .sort(function (a, b) {
        return dist2d(a.pos.x, a.pos.z, ball.pos.x, ball.pos.z) - dist2d(b.pos.x, b.pos.z, ball.pos.x, ball.pos.z);
      });
    if (sorted[0]) controlledPlayer = sorted[0];
  } else if (!ball.carrier || ball.carrier.team !== UT()) {
    pickControlledPlayer();
  } else if (ball.carrier.team === UT() && ball.carrier.role !== 'GK') {
    controlledPlayer = ball.carrier;
  }

  if (match.shootout && match.shootout.team === UT() && match.shootout.phase === 'wait') controlledPlayer = match.shootout.taker;
  var p = controlledPlayer;
  if (!p) return;
  if (p.soHold || p.acroT > 0) { movePlayer(p, new THREE.Vector3(), false, dt); return; }
  if (wallHold(p, dt)) return;
  var dir = inputDir();
  var sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  // v2.0 JOCKEY (hold E without the ball): side-on, patient, stays goal-side of the dribbler
  UT().players.forEach(function (m) { m.jockey = false; });
  var opCarrier = (ball.carrier && ball.carrier.team !== UT() && !ball.carrier.throwIn) ? ball.carrier : null;
  if (keys['KeyE'] && ball.carrier !== p && opCarrier &&
      dist2d(p.pos.x, p.pos.z, opCarrier.pos.x, opCarrier.pos.z) < 14) {
    p.jockey = true;
    sprinting = false;
    if (dir.lengthSq() === 0) {
      var ownGoalX = -UT().attackDir * HALF_L;
      var gv = new THREE.Vector3(ownGoalX - opCarrier.pos.x, 0, -opCarrier.pos.z);
      gv.normalize();
      var jt = new THREE.Vector3(opCarrier.pos.x + gv.x * 2.1, 0, opCarrier.pos.z + gv.z * 2.1);
      var toJ = new THREE.Vector3(jt.x - p.pos.x, 0, jt.z - p.pos.z);
      if (toJ.length() > 0.35) dir = toJ.normalize();
    }
  }
  if (!ball.carrier && ball.passTarget === p && dir.lengthSq() === 0) {
    var ipU = ballInterceptPoint(p);
    var toI = new THREE.Vector3(ipU.x - p.pos.x, 0, ipU.z - p.pos.z);
    if (toI.length() > 0.3) dir = toI.normalize();
  }
  // v2.3 free kicks, corners and penalties: the taker must pass or shoot — no dribbling off the spot
  var locked = ball.carrier === p && p.setPieceLock;
  if (p.timedShot) {
    var tsh = p.timedShot;
    if (ball.carrier !== p) p.timedShot = null;
    else {
      var wasT = tsh.t; tsh.t -= dt;
      if (p === controlledPlayer && wasT > TIMED_GREEN && tsh.t <= TIMED_GREEN && !tsh.grade) flashPowerLabel('⏱ NOW!', '#7ed957');
      if (justPressed['KeyK'] && !tsh.grade) tsh.grade = tsh.t <= TIMED_GREEN ? 'green' : 'red';   // too early = mistimed
      movePlayer(p, new THREE.Vector3(), false, dt);
      if (tsh.t <= 0 || tsh.grade === 'green') { p.timedShot = null; doShot(p, tsh.aim, tsh.c, 'power', tsh.perfect, tsh.grade); }
      return;
    }
  }
  if (p.powerWind > 0) {
    // v2.21 POWER SHOT wind-up: he plants his feet and leans back — a defender can still get there
    if (ball.carrier !== p) { p.powerWind = 0; }
    else {
      p.powerWind -= dt;
      if (dir.lengthSq() > 0) p.powerAim = dir.clone();
      movePlayer(p, new THREE.Vector3(), false, dt);
      if (p.powerWind <= 0) powerShot(p, p.powerAim || new THREE.Vector3());
      return;
    }
  }
  movePlayer(p, locked ? new THREE.Vector3() : dir, sprinting, dt);
  if (locked && dir.lengthSq() > 0) p.facing.lerp(dir, 0.15).normalize();

  var hasBall = ball.carrier === p;
  if (!hasBall) { passCharging = null; passCharge = 0; }
  if (hasBall) {
    if (p.throwIn) {
      if (justPressed['KeyK'] && longThrowOK(p)) { longThrow(p, dir); return; }
      if (justPressed['Space'] || justPressed['KeyL']) doPass(p, dir, justPressed['KeyL']);
      if (longThrowOK(p) && !p.ltHint) { p.ltHint = true; flashPowerLabel('K = LONG THROW into the box', '#80d8ff'); }
      return;
    }
    // v2.13 FAKE SHOT: start a shot (K) and press Space before you let go
    if ((justPressed['KeyF'] || (justPressed['Space'] && chargingP === p)) && !p.setPieceLock && !(p.trickCd > 0)) { cancelCharge(); passCharging = null; fakeShot(p, dir); return; }
    if (justPressed['KeyU'] && !p.setPieceLock && !p.throwIn) { cancelCharge(); passCharging = null; startPowerShot(p, dir); return; }
    // v2.0 PASS POWER: tap Space = assisted pass; hold Space = the bar picks HOW FAR you pass
    if (justPressed['Space'] && !chargingP) { passCharging = p; passCharge = 0; }
    if (passCharging === p) {
      if (keys['Space']) passCharge = Math.min(1, passCharge + dt / 0.85);
      else {
        var pc = passCharge;
        passCharging = null; passCharge = 0;
        // v2.11 out wide in the final third, a tapped pass is a CROSS to your runners (hold 1 = low driven cross)
        var adU = p.team.attackDir, rU = boxRunners(p);
        if (!rU.length) {        // nobody there yet: aim for the attacker closest to the box, he will attack the ball
          var fwU = p.team.players.filter(function (m) { return m !== p && m.role !== 'GK' && m.role !== 'DF' && !m.sentOff; })
            .sort(function (a, b2) { return dist2d(b2.pos.x, b2.pos.z, adU * (HALF_L - 9), 0) < dist2d(a.pos.x, a.pos.z, adU * (HALF_L - 9), 0) ? 1 : -1; });
          if (fwU.length && dist2d(fwU[0].pos.x, fwU[0].pos.z, adU * (HALF_L - 9), 0) < 24) rU = [fwU[0]];
        }
        if (pc < 0.3 && Math.abs(p.pos.z) > 12 && p.pos.x * adU > HALF_L - 30 && rU.length && !p.setPieceLock) {
          var aimU = dir.lengthSq() > 0 ? dir : new THREE.Vector3(0, 0, -Math.sign(p.pos.z));
          rU.sort(function (a, b) { return (b.pos.z - p.pos.z) * aimU.z * 0.1 - (a.pos.z - p.pos.z) * aimU.z * 0.1 + dist2d(a.pos.x, a.pos.z, p.pos.x, p.pos.z) * 0.02 - dist2d(b.pos.x, b.pos.z, p.pos.x, p.pos.z) * 0.02; });
          crossBall(p, rU[0], !!(keys['Digit1'] || keys['Numpad1']));
          return;
        }
        doPass(p, dir, false, pc < 0.14 ? undefined : pc);
        return;
      }
    }
    if (justPressed['KeyL']) { cancelCharge(); passCharging = null; doPass(p, dir, true); }
    else if (justPressed['KeyQ'] && p.trickCd <= 0 && !p.setPieceLock) { doTrick(p, dir); }
    else if (justPressed['KeyI']) { cancelCharge(); passCharging = null; trivelaShot(p, dir.lengthSq() > 0 ? dir : (p.aimMem || dir)); return; }
    else if (justPressed['KeyO']) { cancelCharge(); passCharging = null; chipShot(p, dir.lengthSq() > 0 ? dir : p.facing); return; }
    else if (justPressed['KeyR'] && match.state === 'play') { cancelCharge(); passCharging = null; rabona(p, dir.lengthSq() > 0 ? dir : p.facing); return; }
    else if (justPressed['KeyY']) { cancelCharge(); passCharging = null; knuckleShot(p, dir.lengthSq() > 0 ? dir : (p.aimMem || dir)); return; }
    else if (justPressed['KeyZ'] && p.trickCd <= 0 && !p.setPieceLock) { cancelCharge(); passCharging = null; if (rainbowFlick(p)) return; }
    else if (passCharging !== p) {
      // hold K to charge a shot, release to fire · hold E for a curled FINESSE shot
      if (justPressed['KeyK']) { chargingP = p; shotCharge = 0.08; shotKind = 'power'; p.aimMem = null; }
      if (justPressed['KeyE']) { chargingP = p; shotCharge = 0.08; shotKind = 'finesse'; p.aimMem = null; }
      if (chargingP === p) {
        if (dir.lengthSq() > 0) p.aimMem = dir.clone();      // v2.13 the shot goes where you aimed while charging, even if you let go of the stick first
        var held = shotKind === 'finesse' ? keys['KeyE'] : keys['KeyK'];
        if (held) shotCharge = Math.min(1, shotCharge + dt / 1.05);
        else {
          var c = shotCharge, kind = shotKind;
          cancelCharge();
          // release inside the green band = PERFECT STRIKE (cleaner contact, tighter aim)
          var perfect = c >= PERFECT_LO && c <= PERFECT_HI;
          var aimR = dir.lengthSq() > 0 ? dir.clone() : (p.aimMem || dir);
          if (ball.carrier === p && kind !== 'finesse' && match.pk && match.pk.taker === p && match.pk.phase === 'aim') {
            startPkRunup(p, c, perfect);
          } else if (ball.carrier === p && kind !== 'finesse' && ball.penTaker !== p && !match.shootout) {
            // v2.22 the backswing: tap K again as the boot comes through for a TIMED FINISH
            p.timedShot = { t: TIMED_WIN, c: c, perfect: perfect, aim: aimR, grade: null };
            setAnim(p, 'kick', 0.55); p.anim.kind = 'shot';
          } else if (ball.carrier === p) doShot(p, aimR, c, kind, perfect);
        }
      }
    }
  } else {
    cancelCharge();
    // VOLLEY / BICYCLE KICK: strike a loose airborne ball first-time (press or hold K as it arrives)
    if (justPressed['KeyK']) p.acroWant = 0.6;
    if ((p.acroWant > 0 || keys['KeyK']) && !ball.carrier && !(p.acroT > 0) && ball.pos.y > 0.45 && ball.pos.y < 2.6 &&
        !(ball.lastKicker === p && ball.kickCooldown > 0) &&
        dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z) < 1.6 && Math.abs(p.pos.x - p.team.attackDir * HALF_L) < 34) {
      p.acroWant = 0;
      acroShot(p, dir.z * 3.2, ball.pos.y >= 1.45 ? 'bike' : 'volley');
      return;
    }
    if ((justPressed['Space'] || justPressed['KeyK']) && ball.carrier &&
        ball.carrier.team !== UT() && !ball.carrier.throwIn) {
      if (dist2d(p.pos.x, p.pos.z, ball.carrier.pos.x, ball.carrier.pos.z) < 1.6) {
        attemptTackle(p, ball.carrier, dt, true);
      }
    }
    // sliding tackle: a committed lunge — long reach, high risk
    if (justPressed['KeyJ'] && p.slideTimer <= 0) {
      var sdir = dir.lengthSq() > 0 ? dir.clone() : p.facing.clone();
      p.slideTimer = 0.6;
      p.slideHit = false;
      p.vel.addScaledVector(sdir, 7.5);
    }
    if (p.slideTimer > 0 && !p.slideHit) {
      if (ball.carrier && ball.carrier.team !== UT() && !ball.carrier.throwIn &&
          dist2d(p.pos.x, p.pos.z, ball.carrier.pos.x, ball.carrier.pos.z) < 1.5) {
        p.slideHit = true;
        attemptTackle(p, ball.carrier, dt, true, true);
      } else if (!ball.carrier && dist2d(p.pos.x, p.pos.z, ball.pos.x, ball.pos.z) < 1.1) {
        p.slideHit = true;
        var away3 = p.facing.clone();
        ball.vel.x += away3.x * 8;
        ball.vel.z += away3.z * 8;
        ball.lastKicker = p;
        ball.lastTouchTeam = UT();
        ball.kickCooldown = 0.4;
        kickSound(8);
      }
    }
  }
}
var chargingP = null, shotCharge = 0, shotKind = 'power';
var passCharging = null, passCharge = 0;
var PERFECT_LO = 0.58, PERFECT_HI = 0.76;
function cancelCharge() { chargingP = null; shotCharge = 0; }
var flashTimer = 0;
function flashPowerLabel(text, color) {
  if (CTXT && GUEST) { GUEST.flash = text; GUEST.flashCol = color; GUEST.flashT = 1.3; return; }
  var lbl = document.getElementById('power-label');
  if (!lbl) return;
  lbl.textContent = text; lbl.style.color = color;
  flashTimer = 1.3;
}

// ---------- Camera ----------
var CAMERA_NAMES = ['Broadcast', 'Tele High', 'Pitchside', 'End-to-End', 'Pro (behind your player)', 'Spidercam', 'Player focus'];
// v2.30 PRO CAMERA: low behind your player looking up the pitch — controls turn with it (up = attack)
function proCamOn() { return (save && save.camera === 4) && teams.length && !match.pk && !match.walkout && !match.replay && match.state === 'play' && controlledPlayer; }
var camTarget = new THREE.Vector3();
var broadcastLead=new THREE.Vector3();
function updateCamera(dt) {
  if (window.__fsDebug && window.__fsDebug.freeCam) {
    var fc = window.__fsDebug.follow;
    var fp = (window.__fsDebug.followP) || controlledPlayer;
    if (fc && fp) { camera.position.set(fp.pos.x + fc[0], fc[1], fp.pos.z + fc[2]); camera.lookAt(fp.pos.x, 0.9, fp.pos.z); }
    return;
  }
  var desired, look;
  if (match.coin && match.state === 'freeze') {
    camera.position.lerp(new THREE.Vector3(2.2, 2.4, 6.5), clamp(3 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3(0.3, 1.5, 1), clamp(4 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (match.walkout && match.state === 'freeze') {
    var wk = match.walkout, wf = clamp((wk.t - 1.2) / (wk.dur - 1.9), 0, 1), we = wf * wf * (3 - 2 * wf);
    var ln = wk.line, x0 = ln.length ? ln[0].pos.x : -14, x1 = ln.length ? ln[ln.length - 1].pos.x : 14;
    if (wk.t < 1.2) {      // wide shot of both teams first
      camera.position.lerp(new THREE.Vector3(0, 6.5, WALK_Z + 21), clamp(4 * dt, 0, 1));
      camTarget.lerp(new THREE.Vector3(0, 1.2, WALK_Z), clamp(5 * dt, 0, 1));
      walkTag(null);
    } else {
      var cxw = x0 + (x1 - x0) * we;
      camera.position.lerp(new THREE.Vector3(cxw - 1.1, 1.42, WALK_Z + 4.8), clamp(3.2 * dt, 0, 1));
      camTarget.lerp(new THREE.Vector3(cxw + 0.3, 1.1, WALK_Z), clamp(4 * dt, 0, 1));
      var near = null;
      ln.forEach(function (p) { if (!near || Math.abs(p.pos.x - cxw) < Math.abs(near.pos.x - cxw)) near = p; });
      if (near && Math.abs(near.pos.x - cxw) < 0.9) walkTag(near); else walkTag(null);
    }
    var mmW = document.getElementById('minimap'); if (mmW) mmW.style.visibility = 'hidden';
    ring.visible = false; marker.visible = false;
    camera.lookAt(camTarget);
    return;
  }
  if (match.dog) {
    var dg = match.dog.pos;
    camera.position.lerp(new THREE.Vector3(dg.x - 2, 3.6, dg.z + 8.5), clamp(2.5 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3(dg.x, 0.5, dg.z), clamp(4 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (match.var && match.state === 'freeze') {
    // v2.17 VAR camera: high, side-on, square to the offside line
    var vv = match.var.vp, vz = clamp(vv.spot.z, -HALF_W + 6, HALF_W - 6);
    camera.position.lerp(new THREE.Vector3(vv.lineX - Math.sign(vv.lineX) * 3, 15, vz + (vz > 0 ? -16 : 16)), clamp(3 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3((vv.lineX + vv.x) / 2, 0, vz), clamp(4 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (match.pk && !match.celebrate && (match.state === 'play' || match.state === 'freeze') && (match.pk.phase !== 'flight' || match.pk.ft < 1.8)) {
    // v2.26 penalty camera: low, behind the taker, looking down the barrel at the goal
    var pkc = match.pk, sp = pkc.spot;
    var side = pkc.taker && pkc.taker.human && pkc.taker.human.foot === 'L' ? -1 : 1;   // stand off the shoulder away from the run-up
    camera.position.lerp(new THREE.Vector3(sp.x - pkc.ad * 7.2, 2.9, sp.z + side * pkc.ad * 1.5), clamp(4 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3(pkc.ad * HALF_L, 1.2, 0), clamp(5 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (trophyScene) {
    // slow orbit around the trophy lift
    var ta = trophyScene.angle;
    camera.position.lerp(new THREE.Vector3(Math.cos(ta) * 13, 5.5, Math.sin(ta) * 13), clamp(2.5 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3(0, 1.6, 0), clamp(3 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (match.replay) {
    // cinematic replay camera: low, near the goal the ball is heading for
    var bp = ballMesh.position;
    var gs = Math.sign(bp.x) || 1;
    var ang = match.replay.angle || 0;
    if (ang === 1) desired = new THREE.Vector3(gs * (HALF_L + 7), 4.2, bp.z * 0.4);          // behind the goal
    else if (ang === 2) desired = new THREE.Vector3(bp.x - gs * 7, 1.7, bp.z + 8);          // low, at pitch level
    else desired = new THREE.Vector3(gs * (HALF_L - 14), 6, bp.z > 0 ? 24 : -24);
    camera.position.lerp(desired, clamp(3.5 * dt, 0, 1));
    camTarget.lerp(bp, clamp(5 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (match.celebrate && match.celebrate.p && match.state === 'freeze') {
    // v2.2 close-up on the celebration
    var cp = match.celebrate.p;
    var cf = cp.facing;
    var cel0 = match.celebrate, since0 = cel0.dur - cel0.t;
    var push=smooth01((since0-.65)/1.65), cd=10-5.25*push;
    var arc=2.6-3.8*smooth01((since0-1)/3);
    var focus=1.06+Math.min(0,cp.mesh.position.y)*.91;
    desired=new THREE.Vector3(cp.pos.x+cf.x*cd+cf.z*arc,4.3-2.82*push,cp.pos.z+cf.z*cd-cf.x*arc);
    desired.x=clamp(desired.x,-HALF_L-3,HALF_L+3);
    desired.z=clamp(desired.z,-HALF_W-2,HALF_W+2);
    camera.position.lerp(desired,1-Math.exp(-4*dt));
    camTarget.lerp(new THREE.Vector3(cp.pos.x,focus,cp.pos.z),1-Math.exp(-8*dt));
    camera.lookAt(camTarget);
    return;
  }
  var mode = save.camera || 0;
  var fx = clamp(ball.pos.x * 0.82, -HALF_L + 12, HALF_L - 12);
  var fz = clamp(ball.pos.z * 0.45, -14, 14);
  if (mode === 4 && controlledPlayer && (match.state === 'play' || match.state === 'freeze') && !match.shootout) {   // Pro: behind your player
    var cpP = controlledPlayer, adP = home.isUser ? home.attackDir : away.attackDir;
    desired = new THREE.Vector3(cpP.pos.x - adP * 10.5, 5.2, cpP.pos.z * 0.92);
    look = new THREE.Vector3(cpP.pos.x + adP * 9, 0.6, cpP.pos.z + (ball.pos.z - cpP.pos.z) * 0.3);
    camera.position.lerp(desired, clamp(3.2 * dt, 0, 1));
    camTarget.lerp(look, clamp(3.5 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if(mode===6 && controlledPlayer){
    var hero=controlledPlayer, f=hero.facing, origin=hero.mesh.position;
    var run=smooth01(hero.vel.length()/4.6);
    var reach=1.76+1.68*run;
    var side=.68+run*.82;
    // Move the lens to the clear side if a second player crosses the sightline.
    var blocked=0;
    allPlayers().forEach(function(other){
      if(other===hero)return;
      var x=other.pos.x-origin.x,z=other.pos.z-origin.z;
      var along=x*f.x+z*f.z, across=x*f.z-z*f.x;
      if(along>.3 && along<reach+.45 && Math.abs(across-side*along/reach)<.73)blocked++;
    });
    hero.lensSide=(hero.lensSide===undefined?1:hero.lensSide)+
      ((blocked?-1:1)-(hero.lensSide===undefined?1:hero.lensSide))*(1-Math.exp(-5*dt));
    side*=hero.lensSide;
    desired=new THREE.Vector3(origin.x+reach*f.x+side*f.z,1.26,origin.z+reach*f.z-side*f.x);
    look=new THREE.Vector3(origin.x,1.265-.405*run,origin.z);
    desired.addScaledVector(hero.vel,.085); look.addScaledVector(hero.vel,.075);
    camera.position.lerp(desired,1-Math.exp(-10*dt));
    camTarget.lerp(look,1-Math.exp(-12*dt));
    camera.lookAt(camTarget);
    return;
  }
  if (mode === 5 && spider) {   // v2.35 Spidercam: ride the cable camera
    camera.position.lerp(new THREE.Vector3(spider.pos.x, spider.pos.y - 0.5, spider.pos.z), clamp(4 * dt, 0, 1));
    camTarget.lerp(new THREE.Vector3(ball.pos.x, 0.3, ball.pos.z), clamp(3 * dt, 0, 1));
    camera.lookAt(camTarget);
    return;
  }
  if (mode === 1) {          // Tele High: wide tactical view
    desired = new THREE.Vector3(fx * 0.7, 46, fz + 60);
    look = new THREE.Vector3(fx * 0.8, 0, fz * 0.5);
  } else if (mode === 2) {   // Pitchside: low and close
    // Track both touchlines and keep the stands above the play.
    var trackingZ=clamp(ball.pos.z,-32,32);
    desired = new THREE.Vector3(ball.pos.x*.94, 7.8 + Math.max(0,trackingZ-16)*.46, Math.min(39,trackingZ+22));
    look = new THREE.Vector3(ball.pos.x*.98, .95, trackingZ-1);
  } else if (mode === 3) {   // End-to-End: behind your attack
    var ad = home ? home.attackDir : 1;
    desired = new THREE.Vector3(clamp(ball.pos.x, -HALF_L, HALF_L) - ad * 34, 20, ball.pos.z * 0.4);
    look = new THREE.Vector3(ball.pos.x + ad * 10, 0, ball.pos.z * 0.6);
  } else {                    // Broadcast: TV gantry height, leads the play a little
    var velocity=ball.carrier ? ball.carrier.vel : ball.vel;
    var bx=ball.pos.x, bz=ball.pos.z;
    // Ease changes of possession before they reach the gantry pan.
    broadcastLead.lerp(new THREE.Vector3(clamp(velocity.x*.32,-5,5),0,clamp(velocity.z*.26,-3,3)),1-Math.exp(-7*dt));
    var lead=broadcastLead.x, depth=broadcastLead.z;
    var wide=clamp((1.45-camera.aspect)*12,0,10);
    var flight=clamp(ball.pos.y*.45+velocity.length()*.14,0,6);
    var reach=wide+flight;
    desired=new THREE.Vector3(bx*.75+lead*.25,15.3+reach*.62+Math.max(0,bz-10)*.32,
      Math.min(39,bz*.84+27+reach));
    look=new THREE.Vector3(bx*.97+lead,.5+Math.min(3,ball.pos.y*.35),bz-.85+depth);
  }
  camera.position.lerp(desired,1-Math.exp(-3.1*dt));
  camTarget.lerp(look,1-Math.exp(-5.6*dt));
  camera.lookAt(camTarget);
}
camera.position.set(0, 19, 33);
camera.lookAt(0, 0, 0);

// ---------- Season / match flow ----------
function cupSimWinner(a, b, comp) {
  var ga = simGoalsBetween(strengthOf(a), strengthOf(b));
  var gb = simGoalsBetween(strengthOf(b), strengthOf(a));
  if (comp) awSimMatch(comp, a, b, ga, gb);   // v2.36
  if (ga === gb) return Math.random() < strengthOf(a) / (strengthOf(a) + strengthOf(b)) ? a : b;
  return ga > gb ? a : b;
}
// Champions Cup — played AFTER the league season, like the real thing.
// 32 clubs → 8 groups of 4 → top 2 per group (16) → Round of 16 → Final.
function cupQualifiersFromTables() {
  var d1Final = sortedTableOf('d1', save.divisions.d1).map(function (r) { return r.name; });
  var qual = d1Final.slice(0, 8);            // top 8 of Division 1 only — Div 2 gets no spots
  FOREIGN_LEAGUES.forEach(function (L) {
    var rows = sortedTableOf(L.key, L.clubs.map(function (c) { return c.name; })).map(function (r) { return r.name; });
    qual = qual.concat(rows.slice(0, 8));    // top 8 of each foreign league
  });
  return qual.slice(0, 32);
}
function groupRoundPairs(g, r) {
  if (r === 0) return [[g[0], g[1]], [g[2], g[3]]];
  if (r === 1) return [[g[0], g[2]], [g[1], g[3]]];
  return [[g[0], g[3]], [g[1], g[2]]];
}
function groupStandings(gi) {
  var c = save.cup;
  return c.groups[gi].map(function (n) { return { name: n, r: c.groupTables[gi][n] }; })
    .sort(function (a, b) {
      var pa = pts(a.r), pb = pts(b.r);
      if (pb !== pa) return pb - pa;
      var gda = a.r.GF - a.r.GA, gdb = b.r.GF - b.r.GA;
      if (gdb !== gda) return gdb - gda;
      return b.r.GF - a.r.GF;
    });
}
function drawGroupMatch() {
  var c = save.cup;
  var prs = groupRoundPairs(c.groups[c.hardyGroup], c.groupRound);
  var mine = prs[0].indexOf(HARDY_DEF.name) >= 0 ? prs[0] : prs[1];
  var other = prs[0].indexOf(HARDY_DEF.name) >= 0 ? prs[1] : prs[0];
  save.cupPending = {
    stage: 'group',
    round: c.groupRound,
    opp: mine[0] === HARDY_DEF.name ? mine[1] : mine[0],
    otherPair: other
  };
}
function resolveGroups() {
  var c = save.cup;
  var alive = [];
  c.groups.forEach(function (g, gi) {
    var rows = groupStandings(gi);
    alive.push(rows[0].name, rows[1].name);
  });
  c.stage = 'ko';
  c.alive = shuffled(alive);
  c.round = 0;
  c.hardyIn = alive.indexOf(HARDY_DEF.name) >= 0;
}
function drawCupRound() {
  var c = save.cup;
  var pool = shuffled(c.alive);
  pool.splice(pool.indexOf(HARDY_DEF.name), 1);
  var opp = pool.shift();
  var pairs = [];
  for (var j = 0; j + 1 < pool.length; j += 2) pairs.push([pool[j], pool[j + 1]]);
  save.cupPending = { stage: 'ko', round: c.round, opp: opp, pairs: pairs };
}
function simulateCupToEnd() {
  var c = save.cup;
  if (c.stage === 'groups') {
    for (; c.groupRound < 3; c.groupRound++) {
      c.groups.forEach(function (g, gi) {
        groupRoundPairs(g, c.groupRound).forEach(function (pr) {
          recordResultIn(c.groupTables[gi], pr[0], pr[1],
            simGoalsBetween(strengthOf(pr[0]), strengthOf(pr[1])),
            simGoalsBetween(strengthOf(pr[1]), strengthOf(pr[0])));
        });
      });
    }
    resolveGroups();
  }
  while (c.alive.length > 1) {
    var winners = [];
    var pool = shuffled(c.alive);
    for (var k = 0; k + 1 < pool.length; k += 2) winners.push(cupSimWinner(pool[k], pool[k + 1], 'cup'));
    c.alive = winners;
    c.round++;
  }
  c.done = true;
  c.winner = c.alive[0];
  save.cupPending = null;
}
// ---------- Club World Cup (4 league champions) & World Cup (8 nations) ----------
function buildCWC() {
  var champs = [sortedTableOf('d1', save.divisions.d1)[0].name];
  FOREIGN_LEAGUES.forEach(function (L) {
    champs.push(sortedTableOf(L.key, L.clubs.map(function (c) { return c.name; }))[0].name);
  });
  save.cwc = { teams: champs.slice(), alive: shuffled(champs), round: 0, hardyIn: champs.indexOf(HARDY_DEF.name) >= 0, done: false, winner: null };
  if (save.cwc.hardyIn) drawCWCRound();
  else {
    var c = save.cwc;
    while (c.alive.length > 1) {
      var w = [];
      for (var k = 0; k + 1 < c.alive.length; k += 2) w.push(cupSimWinner(c.alive[k], c.alive[k + 1], 'cwc'));
      c.alive = w; c.round++;
    }
    c.done = true; c.winner = c.alive[0];
  }
}
function drawCWCRound() {
  var c = save.cwc;
  var pool = shuffled(c.alive);
  pool.splice(pool.indexOf(HARDY_DEF.name), 1);
  var opp = pool.shift();
  save.cwcPending = { round: c.round, opp: opp, others: pool };
}
function buildWC() {
  var names = NATIONS.map(function (n) { return n.name; });
  save.wc = { alive: shuffled(names), round: 0, hardyIn: true, done: false, winner: null, squad: null };
  drawWCRound();
}
function drawWCRound() {
  var c = save.wc;
  var pool = shuffled(c.alive);
  pool.splice(pool.indexOf(MERIDIA_DEF.name), 1);
  var opp = pool.shift();
  var pairs = [];
  for (var j = 0; j + 1 < pool.length; j += 2) pairs.push([pool[j], pool[j + 1]]);
  save.wcPending = { round: c.round, opp: opp, pairs: pairs };
}
function simWCToEnd() {
  var c = save.wc;
  while (c.alive.length > 1) {
    var w = [];
    var pool = shuffled(c.alive);
    for (var k = 0; k + 1 < pool.length; k += 2) w.push(cupSimWinner(pool[k], pool[k + 1], 'wc'));
    c.alive = w; c.round++;
  }
  c.done = true; c.winner = c.alive[0];
  save.wcPending = null;
}
// after the Champions Cup: Club World Cup, then (every 4th season) the World Cup
function nextPostSeasonStep() {
  if (!save.cwc) buildCWC();
  if (save.cwcPending) return true;
  if (!save.wc && save.season % 4 === 0) buildWC();
  if (save.wcPending) return true;
  return false;
}
function awardTrophy(title) {
  save.trophies = save.trophies || [];
  save.trophies.push({ t: title, s: save.season });
}

function startCup() {
  var qual = cupQualifiersFromTables();
  var pool = shuffled(qual);
  var c = {
    stage: 'groups',
    groupRound: 0,
    groups: [],
    groupTables: [],
    qualified: qual.slice(),
    hardyIn: qual.indexOf(HARDY_DEF.name) >= 0,
    hardyGroup: -1,
    round: 0,
    alive: [],
    pairs: null,
    done: false,
    winner: null
  };
  for (var i = 0; i < 8; i++) {
    var g = pool.slice(i * 4, i * 4 + 4);
    c.groups.push(g);
    c.groupTables.push(tableFor(g));
    if (g.indexOf(HARDY_DEF.name) >= 0) c.hardyGroup = i;
  }
  save.cup = c;
  if (c.hardyIn) drawGroupMatch();
  else simulateCupToEnd();
}

// ---------- v2.13 PENALTY SHOOT-OUT (cup knockouts that end level) ----------
function penWin() {
  if (match.shootoutWinner) return match.shootoutWinner === home;
  return Math.random() < 0.5 + (avgOvr(home) - avgOvr(away)) / 200;
}
function penText() { return match.penScore ? 'on penalties (' + match.penScore + ')!' : 'on penalties'; }
function needsShootout() {
  if (home.score !== away.score || match.shootoutDone || match.skipShootout || trainingMode || !match.fixture) return false;
  var ty = match.fixture.type;
  return (ty === 'cup' && save.cupPending && save.cupPending.stage !== 'group') || (ty === 'cwc' && !!save.cwcPending) || (ty === 'wc' && !!save.wcPending);
}
function shootoutOrder(t) {
  return t.players.filter(function (p) { return p.role !== 'GK' && !p.sentOff; })
    .sort(function (a, b) { return (b.shootSkill || 0) - (a.shootSkill || 0); });
}
function newHalf(h) {
  match.half = h; match.clock = 0; match.injSet = false; match.injReal = 0; match.stoppages = 0;
}
function startExtraTime() {
  match.etDone = true;
  whistle(2);
  newHalf(3);
  pendingRestart = null;
  // tired legs: everybody is running on empty now
  allPlayers().forEach(function (p) { p.stamina = Math.min(p.stamina, 62 + Math.random() * 10); });
  teams.forEach(function (t) { t.attackDir *= -1; });
  resetToFormation(home);
  beginFreeze(4.2, 'play', '⏱ EXTRA TIME', 'Level after 90 minutes — two halves of 15 minutes, then penalties');
  say(pickT(['Level after ninety minutes — we are going to extra time!', 'Nothing to separate them. Thirty more minutes!']), 3, 'tense');
  exciteCrowd(0.5);
  if (window.__fsDebug) window.__fsDebug.extraTime = (window.__fsDebug.extraTime || 0) + 1;
}
function etHalfTime() {
  whistle(2);
  newHalf(4);
  teams.forEach(function (t) { t.attackDir *= -1; });
  resetToFormation(away);
  beginFreeze(3.0, 'play', 'EXTRA TIME — SECOND HALF', home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + ' · 15 minutes left');
  say('They change ends. Fifteen minutes to settle it.', 2, 'tense');
}
function startShootout() {
  whistle(3);
  pendingRestart = null; pendingSendOff = null; match.dissent = null;
  match.shootout = { h: [], a: [], order: { h: shootoutOrder(home), a: shootoutOrder(away) }, phase: 'wait', taker: null, ft: 0 };
  [home, away].forEach(function (t, ti) {
    var i = 0;
    t.players.forEach(function (p) {
      p.anim = null; p.setPieceLock = null; p.setPiece = null; p.pressJob = false; p.soHold = true;
      if (p.role === 'GK') { p.pos.set(-t.attackDir * (HALF_L - 0.5), 0, 0); }
      else { p.pos.set(ti ? 2.2 : -2.2, 0, -9 + (i++) * 1.8); }
      p.vel.set(0, 0, 0);
      p.mesh.position.set(p.pos.x, 0, p.pos.z);
    });
  });
  if (penaltyMode) say(pickT(['A penalty shoot-out! Five kicks each — then sudden death.', 'It is penalties! Who has the nerve?']), 3, 'tense');
  else say('Level at the end — it goes to penalties! Nerves of steel needed now.', 3, 'tense');
  crowdReact('ooh', 0.6);
  nextShootoutKick('PENALTY SHOOT-OUT');
}
function shootoutMarks(arr, n) {
  var out = arr.map(function (g) { return g ? '✔' : '✘'; }).join(' ');
  for (var i = arr.length; i < n; i++) out += (out ? ' ' : '') + '○';
  return out;
}
function shootoutBoard() {
  var so = match.shootout, n = Math.max(5, so.h.length, so.a.length);
  return home.short + ' ' + shootoutMarks(so.h, n) + '   ·   ' + away.short + ' ' + shootoutMarks(so.a, n);
}
function nextShootoutKick(title) {
  var so = match.shootout;
  var t = so.h.length <= so.a.length ? home : away;
  var list = t === home ? so.order.h : so.order.a, k = t === home ? so.h.length : so.a.length;
  var taker = list[k % list.length];
  // everyone else back to the halfway line-up (the last taker must not stand on the spot)
  [home, away].forEach(function (tt, ti) {
    var j = 0;
    tt.players.forEach(function (p) {
      if (p.role === 'GK' || p === taker) return;
      p.pos.set(ti ? 2.2 : -2.2, 0, -9 + (j++) * 1.8); p.vel.set(0, 0, 0); p.anim = null;
    });
  });
  allPlayers().forEach(function (p) { p.soHold = true; });
  taker.soHold = false;
  otherTeam(t).keeper().soHold = false;
  so.taker = taker; so.phase = 'wait'; so.ft = 0; so.team = t;
  var hg = so.h.filter(Boolean).length, ag = so.a.filter(Boolean).length;
  pendingRestart = { team: t, spot: new THREE.Vector3(t.attackDir * (HALF_L - 11), 0, 0), type: 'penalty', taker: taker,
    label: title || ('PENALTIES  ' + hg + ' – ' + ag), sub: taker.name + ' (' + t.short + ') steps up' + (t.isUser ? ' — aim, hold K, let go in the green' : '') };
  beginFreeze(title ? 2.6 : 2.2, 'do-restart', pendingRestart.label, shootoutBoard());
}
function shootoutResult(scored) {
  var so = match.shootout;
  if (!so || so.phase === 'done' || so.phase === 'result') return;
  so.phase = 'result';
  (so.team === home ? so.h : so.a).push(scored);
  ball.carrier = null; ball.vel.set(0, 0, 0); ball.wasShot = false;
  var nm = so.taker.name;
  if (scored) {
    crowdReact(so.team === home ? 'cheer' : 'groan', 0.7); exciteCrowd(so.team === home ? 0.8 : 0.4);
    say(pickT([nm + ' scores! Cool as you like.', 'Into the corner — ' + nm + ' makes no mistake.', nm + ' sends the keeper the wrong way!']), 3, 'excited');
  } else {
    crowdReact(so.team === home ? 'groan' : 'cheer', 0.7); exciteCrowd(0.6);
    say(pickT(['Saved! ' + nm + ' is denied!', nm + ' misses! Oh, the agony.', 'Kept out! What a moment for the keeper.']), 3, 'excited');
  }
  var hg = so.h.filter(Boolean).length, ag = so.a.filter(Boolean).length, hk = so.h.length, ak = so.a.length;
  var done = false;
  if (hk <= 5 && ak <= 5) { if (hg + (5 - hk) < ag || ag + (5 - ak) < hg) done = true; }
  if (hk >= 5 && hk === ak && hg !== ag) done = true;
  var main = (scored ? '⚽ SCORED' : '✋ MISSED') + '  ·  ' + hg + ' – ' + ag;
  if (penaltyMode) { el.scoreHome.textContent = hg; el.scoreAway.textContent = ag; }
  if (!done) { nextShootoutKick(); showMessage(main, shootoutBoard(), 2.2); return; }
  so.phase = 'done';
  match.shootoutWinner = hg > ag ? home : away;
  match.penScore = hg + '–' + ag;
  match.shootoutDone = true;
  allPlayers().forEach(function (p) { p.soHold = false; });
  match.lastBoard = shootoutBoard();
  var w = match.shootoutWinner;
  say(w.name + ' win the shoot-out ' + hg + ' – ' + ag + '!', 3, w === home ? 'excited' : 'sad');
  if (w === home) crowdReact('cheer', 1);
  match.shootout = null;
  if (penaltyMode) {
    // v2.25 penalty mode: no career result — just the winner, then go again
    match.state = 'pendone';
    match.penWins = (match.penWins || 0) + (w === home ? 1 : 0); match.penPlayed = (match.penPlayed || 0) + 1;
    if (w === home) startFireworks(6, home);
    showMessage(w === home ? '🏆 YOU WIN!  ' + hg + '–' + ag : '😞 ' + w.short + ' WIN  ' + hg + '–' + ag,
      match.lastBoard + '   ·   shoot-outs won: ' + match.penWins + ' of ' + match.penPlayed + '   ·   ' + (touchMode ? 'tap SHOOT to go again' : 'press K or 6 to go again'), 9999);
    return;
  }
  finishMatch();
}
function updateShootout(dt) {
  var so = match.shootout;
  if (!so || so.phase === 'result' || so.phase === 'done') return;
  if (so.phase === 'wait' && ball.carrier !== so.taker && ball.lastKicker === so.taker && !(match.pk && match.pk.phase === 'runup')) {
    so.phase = 'flight'; so.ft = 0; so.taker.soHold = true;
    if (window.__fsDebug) (window.__fsDebug.soLog = window.__fsDebug.soLog || []).push(['kick', so.taker.name, so.taker.team.isUser, ball.vel.length().toFixed(1), ball.carrier && ball.carrier.name, ball.pos.x.toFixed(1)]);
  }
  if (so.phase === 'flight') {
    so.ft += dt;
    var sp = ball.vel.length();
    var why = (ball.carrier && ball.carrier.role === 'GK') ? 'caught' : (so.ft > 0.8 && sp < 1.5) ? 'stopped' : so.ft > 4 ? 'timeout' :
        (so.ft > 0.6 && ball.vel.x * so.team.attackDir < -1) ? 'parried' : null;
    if (why) { if (window.__fsDebug) (window.__fsDebug.soLog = window.__fsDebug.soLog || []).push([why, ball.pos.x.toFixed(1), ball.pos.z.toFixed(1), ball.pos.y.toFixed(1), so.ft.toFixed(2)]); shootoutResult(false); }
  }
}
function finishMatch() {
  if (needsShootout()) { startShootout(); return; }
  match.state = 'fulltime';
  objFullTime();
  whistle(3);
  exciteCrowd(0.8);
  if (home.score > away.score) { crowdReact('cheer', 0.8); setTimeout(function () { crowdReact('applause', 1); }, 2500); startFireworks(9, home); }
  else if (home.score < away.score) crowdReact('boo', 0.7);
  else crowdReact('applause', 0.9);
  say('There is the final whistle! It finishes ' + home.name + ' ' + home.score + ', ' + away.name + ' ' + away.score + '.', 3,
    home.score > away.score ? 'excited' : home.score < away.score ? 'sad' : 'build',
    ['fulltime', home.score > away.score ? 'ftwin' : home.score < away.score ? 'ftlose' : 'ftdraw'].concat(anaTok('fulltime')));
  if (match.recorded) return;
  if (netFriendly()) {        // v2.37 online friendlies never touch the season
    match.recorded = true; match.pressDone = true;
    renderStatsPanel('FULL TIME');
    showMessage('FULL TIME', home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + '  ·  friendly (not counted)' + (NET.friendly ? '  ·  R = rematch' : ''), 9999);
    return;
  }
  match.recorded = true;
  awRealMatch();   // v2.36 every player on both teams

  var isCup = match.fixture && match.fixture.type === 'cup';
  var extra = '';
  if (isCup && save.cupPending) {
    var c = save.cup;
    var pend = save.cupPending;
    var hWin = home.score > away.score;
    if (pend.stage === 'group') {
      // group match: draws stand, points decide who advances
      recordResultIn(c.groupTables[c.hardyGroup], home.name, away.name, home.score, away.score);
      var op = pend.otherPair || [];
      if (op.length === 2) {
        recordResultIn(c.groupTables[c.hardyGroup], op[0], op[1],
          simGoalsBetween(strengthOf(op[0]), strengthOf(op[1])),
          simGoalsBetween(strengthOf(op[1]), strengthOf(op[0])));
      }
      c.groups.forEach(function (g, gi) {
        if (gi === c.hardyGroup) return;
        groupRoundPairs(g, c.groupRound).forEach(function (pr) {
          recordResultIn(c.groupTables[gi], pr[0], pr[1],
            simGoalsBetween(strengthOf(pr[0]), strengthOf(pr[1])),
            simGoalsBetween(strengthOf(pr[1]), strengthOf(pr[0])));
        });
      });
      c.groupRound++;
      save.cupPending = null;
      var gReward = hWin ? 0.8 : (home.score === away.score ? 0.4 : 0);
      save.budget = Math.round((save.budget + gReward) * 10) / 10;
      if (c.groupRound < 3) {
        drawGroupMatch();
        extra = (gReward ? 'Prize ' + fmtM(gReward) + '.  ' : '') + 'Group match ' + (c.groupRound + 1) + ' of 3 — vs ' + save.cupPending.opp + ' next!';
      } else {
        resolveGroups();
        if (c.hardyIn) {
          drawCupRound();
          extra = '✔ TOP 2 OF THE GROUP — through to the Round of 16, vs ' + save.cupPending.opp + '!';
        } else {
          simulateCupToEnd();
          extra = '✘ Out at the group stage.  Cup winners: ' + c.winner + '  ·  press 6 for the season awards';
        }
      }
      showMessage('FULL TIME', 'CUP GROUP STAGE: ' + home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + '  ·  ' + extra + '   (6 = continue)', 9999);
    } else {
      // knockout: a draw goes to penalties
      var roundIdx = pend.round;
      var shootout = '';
      if (home.score === away.score) {
        hWin = penWin();
        shootout = (hWin ? '  — won ' : '  — lost ') + penText();
      }
      var winners = [];
      (pend.pairs || []).forEach(function (pr) { winners.push(cupSimWinner(pr[0], pr[1], 'cup')); });
      winners.push(hWin ? HARDY_DEF.name : away.name);
      if (!hWin) c.hardyIn = false;
      c.alive = winners;
      c.round = roundIdx + 1;
      save.cupPending = null;
      var reward = hWin ? CUP_PRIZES[roundIdx] : (roundIdx === 3 ? 6 : 0);
      save.budget = Math.round((save.budget + reward) * 10) / 10;
      if (roundIdx === 3 && hWin) {
        c.done = true;
        c.winner = HARDY_DEF.name;
        awardTrophy('Champions Cup');
        startTrophyScene('THE CHAMPIONS CUP');
        extra = '🏆 ' + HARDY_DEF.name.toUpperCase() + ' WIN THE CHAMPIONS CUP!  Prize ' + fmtM(reward) + '  ·  press 6 to continue';
      } else if (hWin) {
        drawCupRound();
        extra = 'Through to the ' + CUP_ROUND_NAMES[roundIdx + 1] + ' — vs ' + save.cupPending.opp + ' next!' + (reward ? '  Prize ' + fmtM(reward) : '');
      } else {
        simulateCupToEnd();
        extra = 'Out of the cup.' + (reward ? '  Prize ' + fmtM(reward) : '') + '  Cup winners: ' + c.winner + '  ·  press 6 for the season awards';
      }
      showMessage('FULL TIME', 'CUP ' + CUP_ROUND_NAMES[roundIdx].toUpperCase() + ': ' + home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + shootout + '  ·  ' + extra + '   (6 = continue)', 9999);
    }
  } else if (match.fixture && match.fixture.type === 'cwc' && save.cwcPending) {
    var cw = save.cwc;
    var cwPend = save.cwcPending;
    var cwWin = home.score > away.score;
    var cwShoot = '';
    if (home.score === away.score) {
      cwWin = penWin();
      cwShoot = (cwWin ? '  — won ' : '  — lost ') + penText();
    }
    save.cwcPending = null;
    if (cwPend.round === 0) {
      var otherWinner = cupSimWinner(cwPend.others[0], cwPend.others[1], 'cwc');
      if (cwWin) {
        cw.alive = [HARDY_DEF.name, otherWinner];
        cw.round = 1;
        save.budget = Math.round((save.budget + 3) * 10) / 10;
        drawCWCRound();
        extra = 'Prize ' + fmtM(3) + '.  CLUB WORLD CUP FINAL vs ' + save.cwcPending.opp + ' next!';
      } else {
        cw.done = true;
        cw.winner = cupSimWinner(away.name, otherWinner, 'cwc');
        cw.hardyIn = false;
        extra = 'Out of the Club World Cup — won by ' + cw.winner + '.  Press 6 to continue';
      }
      showMessage('FULL TIME', 'CLUB WORLD CUP SEMI-FINAL: ' + home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + cwShoot + '  ·  ' + extra + '   (6 = continue)', 9999);
    } else {
      cw.done = true;
      cw.winner = cwWin ? HARDY_DEF.name : away.name;
      var cwReward = cwWin ? 8 : 4;
      save.budget = Math.round((save.budget + cwReward) * 10) / 10;
      if (cwWin) { awardTrophy('Club World Cup'); startTrophyScene('THE CLUB WORLD CUP'); }
      extra = (cwWin ? '🏆 ' + HARDY_DEF.name.toUpperCase() + ' ARE CLUB WORLD CHAMPIONS!' : 'Runners-up in the Club World Cup.') + '  Prize ' + fmtM(cwReward) + '  ·  press 6 to continue';
      showMessage('FULL TIME', 'CLUB WORLD CUP FINAL: ' + home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + cwShoot + '  ·  ' + extra + '   (6 = continue)', 9999);
    }
    persist();
    renderStatsPanel('FULL TIME');
    return;
  } else if (match.fixture && match.fixture.type === 'wc' && save.wcPending) {
    var wc = save.wc;
    var wcPend = save.wcPending;
    var wcWin = home.score > away.score;
    var wcShoot = '';
    if (home.score === away.score) {
      wcWin = penWin();
      wcShoot = (wcWin ? '  — won ' : '  — lost ') + penText();
    }
    var wcNames = ['QUARTER-FINAL', 'SEMI-FINAL', 'FINAL'];
    var wcWinners = [];
    (wcPend.pairs || []).forEach(function (pr) { wcWinners.push(cupSimWinner(pr[0], pr[1], 'wc')); });
    wcWinners.push(wcWin ? MERIDIA_DEF.name : away.name);
    wc.alive = wcWinners;
    wc.round = wcPend.round + 1;
    save.wcPending = null;
    var wcReward = wcWin ? [1.5, 2.5, 8][wcPend.round] : (wcPend.round === 2 ? 4 : 0);
    save.budget = Math.round((save.budget + wcReward) * 10) / 10;
    if (wcPend.round === 2 && wcWin) {
      wc.done = true;
      wc.winner = MERIDIA_DEF.name;
      awardTrophy('World Cup (Meridia)');
      startTrophyScene('THE WORLD CUP');
      extra = '🏆 MERIDIA ARE WORLD CHAMPIONS!  Federation bonus ' + fmtM(wcReward) + '  ·  press 6 for the season awards';
    } else if (wcWin) {
      drawWCRound();
      extra = 'Through to the ' + wcNames[wcPend.round + 1] + ' — vs ' + save.wcPending.opp + ' next!' + (wcReward ? '  Bonus ' + fmtM(wcReward) : '');
    } else {
      wc.hardyIn = false;
      simWCToEnd();
      extra = 'Meridia are out.  World Cup winners: ' + wc.winner + '  ·  press 6 for the season awards';
    }
    showMessage('FULL TIME', 'WORLD CUP ' + wcNames[wcPend.round] + ': ' + home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + wcShoot + '  ·  ' + extra + '   (6 = continue)', 9999);
    persist();
    renderStatsPanel('FULL TIME');
    return;
  } else {
    save.md++;
    recordResultIn(save.tables[ownDivisionKey()], home.name, away.name, home.score, away.score);
    simulateWorldRound(away.name);
    var reward2 = home.score > away.score ? 3 : home.score === away.score ? 1.5 : 0.5;
    save.budget = Math.round((save.budget + reward2) * 10) / 10;
    extra = 'Prize money: ' + fmtM(reward2);
    if (save.md >= SEASON_MDS) {
      startCup();
      if (save.cup.hardyIn) {
        extra += '  ·  LEAGUE SEASON DONE — the CHAMPIONS CUP GROUP STAGE begins: vs ' + save.cupPending.opp + ' next!';
      } else {
        extra += '  ·  Season over — not qualified for the Champions Cup (won by ' + save.cup.winner + ').  Press 6 for the awards';
      }
    }
    var res = home.score > away.score ? home.name + ' win!' : away.score > home.score ? away.name + ' win!' : 'A draw!';
    showMessage('FULL TIME', home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + '  —  ' + res + '  ·  ' + extra + '   (6 = continue)', 9999);
  }
  persist();
  renderStatsPanel('FULL TIME');
}

// each summer: young players grow toward their potential, veterans decline
function applyGrowth() {
  var grew = [], declined = [];
  save.squad.forEach(function (p) {
    p.age = (p.age || 24) + 1;
    if (p.pot === undefined) p.pot = p.ovr;
    var oldOvr = p.ovr;
    var delta;
    if (p.age <= 23 && p.ovr < p.pot) delta = Math.min(p.pot - p.ovr, irand(2, 4));
    else if (p.age <= 27 && p.ovr < p.pot) delta = Math.min(p.pot - p.ovr, irand(0, 2));
    else if (p.age >= 32) delta = -irand(2, 4);
    else if (p.age >= 29) delta = -irand(0, 2);
    else delta = 0;
    if (delta !== 0) {
      ['pace', 'shoot', 'pass', 'def', 'phys'].forEach(function (a) {
        var d = delta + irand(-1, 1);
        if (a === 'pace' && delta < 0) d -= 1;      // legs go first
        p[a] = clamp(p[a] + d, 30, 97);
      });
      p.ovr = calcOvr(p);
      p.pot = Math.max(p.pot, p.ovr);
      p.value = playerValue(p.ovr);
      if (p.ovr > oldOvr) grew.push(p.name + ' +' + (p.ovr - oldOvr));
      else if (p.ovr < oldOvr) declined.push(p.name + ' ' + (p.ovr - oldOvr));
    }
  });
  return { grew: grew, declined: declined };
}
// the academy graduates youngsters every summer — better academy, better kids
function youthIntake() {
  var lvl = save.academyLvl || 1;
  var count = lvl >= 5 ? 4 : lvl >= 3 ? 3 : 2;
  var used = usedNamesFromSquad();
  var grads = [];
  for (var i = 0; i < count && save.squad.length < 22; i++) {
    var y = genPlayer(pick(['DF', 'MF', 'MF', 'FW', 'GK']), 50 + lvl * 3 + irand(0, 6), used);
    y.age = irand(16, 18);
    y.pot = clamp(y.ovr + irand(10, 18) + lvl * 2, y.ovr, 97);
    y.contract = 3;
    y.value = playerValue(y.ovr);
    save.squad.push(y);
    grads.push(y.name + ' (' + y.role + ', ' + y.ovr + ' OVR, potential ' + y.pot + ')');
  }
  return grads;
}

function endSeason() {
  var ownKey = ownDivisionKey();
  var rowsOwn = sortedTableOf(ownKey, save.divisions[ownKey]).map(function (r) { return r.name; });
  var posIdx = rowsOwn.indexOf(HARDY_DEF.name);
  var prize = Math.max(2, Math.round(((save.division === 1 ? 20 : 10) - posIdx * (save.division === 1 ? 1.1 : 0.5)) * 10) / 10);
  save.budget = Math.round((save.budget + prize) * 10) / 10;
  save.lastCupWinner = (save.cup && save.cup.winner) || null;

  // relegation & promotion: bottom 3 of Div 1 swap with top 3 of Div 2
  var d1Final = sortedTableOf('d1', save.divisions.d1).map(function (r) { return r.name; });
  var d2Final = sortedTableOf('d2', save.divisions.d2).map(function (r) { return r.name; });
  var down = d1Final.slice(-3), up = d2Final.slice(0, 3);
  save.divisions.d1 = d1Final.slice(0, d1Final.length - 3).concat(up);
  save.divisions.d2 = d2Final.slice(3).concat(down);
  var moveMsg = '';
  if (save.division === 1 && down.indexOf(HARDY_DEF.name) >= 0) { save.division = 2; moveMsg = '  ⬇ RELEGATED to Meridian League 2.'; }
  else if (save.division === 2 && up.indexOf(HARDY_DEF.name) >= 0) { save.division = 1; moveMsg = '  ⬆ PROMOTED to the Meridian League!'; }
  var champMsg = '';
  if (posIdx === 0) {
    champMsg = (save.division === 1 && !moveMsg ? '  🏆 CHAMPIONS OF THE MERIDIAN LEAGUE!' : '  🏆 League title!');
    awardTrophy(save.division === 1 ? 'Meridian League Champions' : 'Meridian League 2 Title');
    startTrophyScene(save.division === 1 ? 'THE MERIDIAN LEAGUE TITLE' : 'THE LEAGUE 2 TITLE');
  }
  var cupMsg = save.lastCupWinner ? '  Champions Cup winners: ' + save.lastCupWinner + '.' : '';
  if (save.cwc && save.cwc.winner) cupMsg += '  Club World Cup: ' + save.cwc.winner + '.';
  if (save.wc && save.wc.winner) cupMsg += '  World Cup: ' + save.wc.winner + '.';

  var awardsRes = computeAwards(), awardsMsg = awardsRes.msg;   // v2.36 before anyone leaves
  // player development, aging, contracts, youth academy
  var growth = applyGrowth();
  var leavers = [];
  save.squad.forEach(function (p) { p.contract--; });
  save.squad = save.squad.filter(function (p) {
    if (p.contract <= 0) { leavers.push(p.name); return false; }
    return true;
  });
  var grads = youthIntake();
  var usedY = usedNamesFromSquad();
  while (countRole('GK') < 1) { var g = genPlayer('GK', 62, usedY); g.contract = 3; save.squad.push(g); }
  while (save.squad.length < 13) { var y = genPlayer(pick(['DF', 'MF', 'FW']), 62, usedY); y.contract = 3; save.squad.push(y); }
  assignNumbers(save.squad);

  var summary = 'Finished ' + (posIdx + 1) + ordinal(posIdx + 1) + ' — prize ' + fmtM(prize) + '.' + champMsg + moveMsg + cupMsg + awardsMsg +
    (growth.grew.length ? '  📈 Improved: ' + growth.grew.slice(0, 4).join(', ') + '.' : '') +
    (growth.declined.length ? '  📉 Declined: ' + growth.declined.slice(0, 3).join(', ') + '.' : '') +
    (grads.length ? '  🎓 Academy graduates: ' + grads.join('; ') + '.' : '') +
    (leavers.length ? '  Contracts ended: ' + leavers.join(', ') + '.' : '');
  save.season++;
  startSeasonState(save);
  persist();
  showMessage('SEASON ' + (save.season - 1) + ' COMPLETE', summary + '   (press 6 to start season ' + save.season + ')', 9999);
  setTimeout(function () { startAwardsNight(awardsRes); }, 1500);
}
function ordinal(n) { return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'; }

function startNextMatch() {
  clearHats(); match.recordedObj = false;
  match.drinksDone = {}; match.drinks = null; match.rainStopped = false; match.rainbowRoll = undefined;
  toggleLeaguePanel(false);
  pendingRestart = null;
  pendingSendOff = null;
  cancelCharge();
  hideStatsPanel();
  endTrophyScene();
  match.half = 1;
  match.clock = 0;
  match.recorded = false;
  match.shootout = null; match.shootoutDone = false; match.shootoutWinner = null; match.penScore = null; match.skipShootout = false; match.etDone = false;
  match.injury = null;
  match.subsUsed = 0;
  match.stoppages = 0; match.varPending = null; match.var = null;
  momentum = 0; match.waveDone = false; match.dog = null; match.dogDone = false; match.dogAt = undefined; if (dogMesh) { dogMesh.visible = false; stewardMesh.visible = false; }
  match.injSet = false;
  match.injReal = 0;
  match.celebrate = null;
  showCelebMenu(false);
  match.stats = freshStats();
  match.scorerCounts = {};
  match.goalLog = []; updateScorers(); match.pk = null;
  match.highlights = []; match.hl = null; match.replay = null;
  match.firstKick = home; match.coin = null; match.press = null; match.pressDone = false;
  match.blackout = null; match.blackoutDone = false; match.blackoutAt = undefined;
  sayParts([
    { t: 'Good ' + (weather.night ? 'evening' : 'afternoon') + ', and welcome to Meridian Park' +
         (weather.fog ? ', where a thick fog has rolled in — we can barely see the far goal' : weather.dusk ? ', bathed in golden evening sunshine' : weather.rain ? ', where the rain is sweeping across the pitch' : weather.snow ? ', in the snow — the orange ball is out today' : (weather.night ? ', under the floodlights' : '')) + '.', e: 'calm' },
    { t: NET.friendly ? 'An online friendly today — ' + (save.teamName || HARDY_DEF.name) + ' against ' + netFixture().opp + '.' : fixtureTitle(match.fixture) + '. ' + home.name + ' take on ' + away.name + '.', e: 'build' },
    { t: 'And we are underway!', e: 'excited' }
  ], 2, ['welcome', 'kickoff']);
  setupMatch();
  resetToFormation(home);
  match.walkoutDone = false;
  if (!startWalkout()) beginFreeze(1.6, 'play', match.fixture.type === 'cup' ? 'CUP TIE' : 'KICK OFF',
    kickoffSub());
}

function updateMatch(dt) {
  if (menuOpen) return;          // the world stops completely while you manage
  if (match.state === 'play' && match.shootout) { updateShootout(dt); return; }
  if (match.state === 'play') {
    if (!trainingMode) match.clock += dt;
    if (match.clock >= halfLen() && !match.injSet) {
      // added time based on stoppages this half
      match.injSet = true;
      var injMin = clamp(1 + Math.floor(match.stoppages / 3), 1, match.half >= 3 ? 2 : 5);
      match.injReal = injMin * (HALF_REAL_SECONDS / 45);
      showLedBoard(injMin);
      say('The board goes up: ' + injMin + ' added minute' + (injMin === 1 ? '' : 's') + '.', 2, 'tense', ['addedtime']);
    }
    if (match.clock >= halfLen() + match.injReal) {
      if (match.half === 2 && needsShootout() && !match.etDone && !match.shootout) { startExtraTime(); return; }
      if (match.half === 3) { etHalfTime(); return; }
      if (match.half === 1) {
        match.state = 'halftime';
        whistle(2);
        say('That is half time. ' + home.name + ' ' + home.score + ', ' + away.name + ' ' + away.score + '.', 3, 'calm', ['halftime']);
        renderStatsPanel('HALF TIME');
        showMessage('HALF TIME', home.name + ' ' + home.score + ' – ' + away.score + ' ' + away.name + (touchMode ? '   ·  pick a team talk' : '   ·  team talk: press 1, 2 or 3 (any other key: no talk)'), 9999);
        showTalkMenu(true);
      } else {
        finishMatch();
      }
      return;
    }
  } else if (match.state === 'freeze') {
    if (match.dissent) updateDissent(dt);
    if (match.walkout) {
      match.walkout.t += dt;
      if (match.walkout.t > 0.8 && (justPressed['KeyK'] || justPressed['Space'] || justPressed['Digit6'] || justPressed['Enter'] || justPressed['Escape'])) match.freezeTimer = 0;
    }
    match.freezeTimer -= dt;
    if (match.freezeTimer <= 0) {
      if (match.afterFreeze === 'play') match.state = 'play';
      else if (match.afterFreeze === 'do-restart' && pendingRestart) {
        var r = pendingRestart;
        pendingRestart = null;
        executeRestart(r);
      }
      else if (match.afterFreeze === 'var') finishVarCheck();
      else if (match.afterFreeze === 'walkout') endWalkout();
      else if (match.afterFreeze === 'coin') endCoinToss();
      else if (match.afterFreeze === 'kickoff-home') { resetToFormation(home); beginFreeze(1.2, 'play', '', ''); }
      else if (match.afterFreeze === 'kickoff-away') { resetToFormation(away); beginFreeze(1.2, 'play', '', ''); }
    }
  } else if (match.state === 'halftime') {
    var tk = talkPick || (justPressed['Digit1'] ? 'calm' : justPressed['Digit2'] ? 'fire' : justPressed['Digit3'] ? 'tactical' : null);
    talkPick = null;
    if (tk) { applyTeamTalk(home, tk); justPressed['__talk'] = true; }
    if (Object.keys(justPressed).length > 0 && !menuOpen) {
      showTalkMenu(false);
      applyTeamTalk(away, ['calm', 'fire', 'tactical'][(Math.random() * 3) | 0], true);   // the other manager has his say too
      match.half = 2;
      match.clock = 0;
      match.injSet = false;
      match.injReal = 0;
      match.stoppages = 0;
      hideStatsPanel();
      teams.forEach(function (t) { t.attackDir *= -1; });
      var k2 = match.firstKick === away ? home : away;      // whoever did not kick off the first half
      resetToFormation(k2);
      beginFreeze(1.4, 'play', 'SECOND HALF', k2.name + ' kick off');
      commentate('kickoff');
    }
  } else if (match.state === 'pendone') {
    if ((justPressed['KeyK'] || justPressed['Digit6'] || justPressed['Numpad6'] || justPressed['KeyR'] || justPressed['Space']) && !menuOpen) startPenaltyShootout();
  } else if (match.state === 'fulltime') {
    if (match.press) {
      var pq = justPressed['Digit1'] ? 0 : justPressed['Digit2'] ? 1 : justPressed['Digit3'] ? 2 : justPressed['Escape'] ? 3 : -1;
      if (pressPick >= 0) { pq = pressPick; pressPick = -1; }
      if (pq >= 0) answerPress(pq);
      return;
    }
    if (justPressed['KeyG'] && !menuOpen) startHighlights();
    if ((justPressed['KeyR'] || justPressed['Digit6'] || justPressed['Numpad6'] || match.pressGo) && !menuOpen) {
      if (!match.pressGo && !match.pressDone && openPress()) return;
      match.pressGo = false;
      if (!NET.friendly && save.md >= SEASON_MDS && !save.cupPending && !save.cwcPending && !save.wcPending && !match.seasonHandled) {
        if (nextPostSeasonStep()) {
          startNextMatch();
        } else {
          match.seasonHandled = true;
          toggleLeaguePanel(false);
          endSeason();
        }
      } else {
        match.seasonHandled = false;
        startNextMatch();
      }
    }
  }
}

// ---------- v2.19 quick tactics (B or tap the chip): change the team's mentality mid-match, like FIFA's d-pad ----------
function updateWindHud() {
  var w = document.getElementById('wind-chip');
  if (!w) return;
  if (!weather.wind || !weather.wind.s) { w.style.display = 'none'; return; }
  w.style.display = '';
  // the broadcast camera looks across the pitch: +x is screen right, +z is toward the viewer (down the screen)
  var ang = Math.atan2(weather.wind.z, weather.wind.x) * 180 / Math.PI;
  w.innerHTML = '💨 wind <span style="display:inline-block;transform:rotate(' + ang.toFixed(0) + 'deg)">➜</span> ' + Math.round(weather.wind.s * 3.6) + ' km/h';
}
// v2.20 the fourth official's LED board
// v2.29 the fourth official's board for a substitution: red number off, green number on
function showSubBoard(team, outP, inData) {
  var b = document.getElementById('led-board');
  if (!b) return;
  b.innerHTML = '<div class="led-top">' + team.short + ' SUBSTITUTION</div>' +
    '<div style="display:flex;gap:18px;justify-content:center;align-items:flex-end">' +
    '<div><div class="led-num" style="color:#ff5252;text-shadow:0 0 10px #ff1744,0 0 22px #ff1744">' + (outP.num || outP.data.num || '–') + '</div><div style="color:#ff8a80;font:700 11px system-ui">▼ ' + outP.name + '</div></div>' +
    '<div><div class="led-num">' + (inData.num || '–') + '</div><div style="color:#b9f6ca;font:700 11px system-ui">▲ ' + inData.name + '</div></div></div>';
  b.style.display = 'block'; b.classList.remove('led-in'); void b.offsetWidth; b.classList.add('led-in');
  clearTimeout(showLedBoard.t); showLedBoard.t = setTimeout(function () { b.style.display = 'none'; }, 4200);
}
// the computer manager makes up to three changes in the second half, at stoppages: tired legs and like for like
function aiSubs() {
  if (!away || !teams.length || trainingMode || penaltyMode || match.shootout) return;
  if (match.state !== 'freeze' || !pendingRestart || match.half < 2 || match.celebrate || match.var) return;
  var t = away;
  if (!t.subPlan) t.subPlan = [rand(57, 65), rand(67, 76), rand(78, 85)];
  var used = t.subsUsed || 0;
  if (used >= 3 || used >= t.subPlan.length || matchMinute() < t.subPlan[used] || t.subCd > performance.now()) return;
  var onIds = {}; t.players.forEach(function (q) { onIds[q.data.id] = 1; });
  var cands = t.players.filter(function (q) { return q.role !== 'GK' && !q.sentOff && ball.carrier !== q && q !== (pendingRestart && pendingRestart.taker); })
    .sort(function (a, b) { return (a.stamina - (a.yellows ? 25 : 0)) - (b.stamina - (b.yellows ? 25 : 0)); });
  if (!cands.length) return;
  var outP = cands[0];
  var bench = (t.squadData || []).filter(function (d) { return !onIds[d.id] && d.role !== 'GK' && !d.subbedOff; })
    .sort(function (a, b) { return (b.role === outP.role ? 100 : 0) + b.ovr - (a.role === outP.role ? 100 : 0) - a.ovr; });
  if (!bench.length) return;
  var inD = bench[0];
  outP.data.subbedOff = true;
  var np = new Player(t, outP.slot, inD);
  np.pos.copy(outP.pos); np.facing.copy(outP.facing);
  np.mesh.position.set(np.pos.x, 0, np.pos.z);
  scene.remove(outP.mesh);
  if (ball.lastKicker === outP) ball.lastKicker = np;
  t.players[t.players.indexOf(outP)] = np;
  t.subsUsed = used + 1; t.subCd = performance.now() + 4000;
  showSubBoard(t, outP, inD);
  if (match.freezeTimer < 2.2) match.freezeTimer = 2.2;
  say(pickT(['A change for ' + t.name + ': ' + inD.name + ' comes on for ' + outP.name + '.', outP.name + ' makes way — ' + inD.name + ' on for ' + t.name + '.', 'Fresh legs for ' + t.name + '. ' + inD.name + ' replaces ' + outP.name + '.']), 2, 'calm');
  if (window.__fsDebug) window.__fsDebug.aiSubs = (window.__fsDebug.aiSubs || 0) + 1;
}
function showLedBoard(n) {
  var b = document.getElementById('led-board');
  if (!b) { showMessage('+' + n + ' MIN', 'added time', 2); return; }
  b.innerHTML = '<div class="led-top">ADDED TIME</div><div class="led-num">+' + n + '</div>';
  b.style.display = 'block'; b.classList.remove('led-in'); void b.offsetWidth; b.classList.add('led-in');
  clearTimeout(showLedBoard.t); showLedBoard.t = setTimeout(function () { b.style.display = 'none'; }, 4200);
}
function updateTacticChip() {
  var c = document.getElementById('tactic-chip');
  if (c && home) c.textContent = MENT_LABEL[home.mentality] || MENT_LABEL.balanced;
}
function cycleTactic() {
  if (!home) return;
  var i = MENTALITIES.indexOf(home.mentality); if (i < 0) i = 2;
  home.mentality = MENTALITIES[(i + 1) % MENTALITIES.length];
  if (save) { save.mentality = home.mentality; }
  updateTacticChip();
  flashPowerLabel('TACTIC: ' + MENT_LABEL[home.mentality], '#80d8ff');
  if (match.state === 'play' && Math.random() < 0.7) say(({ bus: 'They are parking the bus! Everybody back.', defensive: 'The manager tells them to sit deeper.', balanced: 'Back to a balanced shape.', attacking: 'The manager waves them forward — attack!', allout: 'ALL-OUT ATTACK! Even the full-backs are bombing forward!' })[home.mentality], 2, false);
}
// v2.30 PRESS CONFERENCE (like career mode): after the match a reporter asks you a question. Your answer sets
// the team's morale for the next match — confident players are a touch sharper; a dressing-down can backfire.
var pressPick = -1;
function openPress() {
  if (!teams.length || trainingMode || penaltyMode || !match.fixture) return false;
  var mine = home.isUser ? home : away, opp = otherTeam(mine), gd = mine.score - opp.score;
  var big = match.fixture.type !== 'league' || Math.abs(gd) >= 2;
  if (!big && Math.random() < 0.5) { match.pressDone = true; return false; }
  var q, ans;
  if (gd >= 2) { q = 'A big win — ' + mine.score + '–' + opp.score + '. What did you make of that?'; ans = [['Praise the players', 'They were brilliant. All credit to them.', 1], ['Stay humble', 'Three points, nothing more. Next game.', 0.5], ['Demand more', 'We should have scored six. Not good enough.', -0.5]]; }
  else if (gd > 0) { q = 'A narrow win today. Happy with the performance?'; ans = [['Delighted', 'A hard-fought win. The spirit was fantastic.', 1], ['We can improve', 'We won, but there is a lot to work on.', 0.3], ['Lucky', 'Honestly, we got away with it.', -0.5]]; }
  else if (gd === 0) { q = 'Honours even, ' + mine.score + '–' + opp.score + '. A fair result?'; ans = [['A point gained', 'A good point against a tough side.', 0.5], ['Two points lost', 'We should have won that. Disappointed.', -0.3], ['Blame the referee', 'Some of those decisions were a joke.', -0.8]]; }
  else { q = 'A tough day — ' + mine.score + '–' + opp.score + '. What went wrong?'; ans = [['Back the players', 'I believe in this group. We go again.', 0.8], ['Take the blame', 'That is on me. My tactics were wrong.', 0.3], ['Criticise them', 'Some of them did not turn up today.', -1]]; }
  match.press = { q: q, ans: ans };
  var d = document.getElementById('press-panel');
  if (!d) {
    d = document.createElement('div'); d.id = 'press-panel';
    d.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,8,15,.72);z-index:20';
    (el.statsPanel.parentNode || document.body).appendChild(d);
  }
  var html = '<div style="background:linear-gradient(150deg,#0e1726,#1b2a44);border-radius:14px;padding:18px 20px;max-width:440px;width:92%;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,.7);font-family:system-ui,sans-serif">' +
    '<div style="color:#ffd54f;font-weight:800;letter-spacing:2px;font-size:12px">🎤 PRESS CONFERENCE</div>' +
    '<div style="margin:8px 0 14px;font-size:17px;font-weight:700;line-height:1.35">“' + q + '”</div>';
  ans.forEach(function (a, i) {
    html += '<div class="press-a" data-i="' + i + '" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);border-radius:9px;padding:9px 12px;margin-bottom:8px;cursor:pointer"><b style="color:#ffd54f">' + (touchMode ? '' : (i + 1) + '  ') + a[0] + '</b><div style="font-size:12.5px;color:#cfd8dc;margin-top:2px">“' + a[1] + '”</div></div>';
  });
  html += '<div class="press-a" data-i="3" style="text-align:center;color:#90a4ae;font-size:12px;cursor:pointer;margin-top:4px">' + (touchMode ? 'tap here for' : 'Esc =') + ' no comment</div></div>';
  d.innerHTML = html; d.style.display = 'flex';
  Array.prototype.forEach.call(d.querySelectorAll('.press-a'), function (b) {
    var pick = function (e) { e.preventDefault(); e.stopPropagation(); pressPick = +b.getAttribute('data-i'); };
    b.addEventListener('mousedown', pick); b.addEventListener('touchstart', pick, { passive: false });
  });
  return true;
}
function answerPress(i) {
  var pr = match.press; if (!pr) return;
  var a = pr.ans[i], delta = a ? a[2] : 0;
  save.morale = clamp((save.morale || 0) * 0.5 + delta, -1.5, 1.5);
  persist();
  match.press = null; match.pressDone = true;
  var d = document.getElementById('press-panel'); if (d) d.style.display = 'none';
  var mood = moraleLabel();
  showMessage(a ? '🎤 “' + a[1] + '”' : '🎤 No comment', 'Team morale: ' + mood + '   ·   6 = next match', 3);
  match.pressGo = false;
}
function moraleLabel() { var m = save.morale || 0; return m >= 0.9 ? '😁 Buzzing' : m >= 0.3 ? '🙂 Good' : m > -0.3 ? '😐 Okay' : m > -0.9 ? '😕 Low' : '😞 Very low'; }
// morale changes how sharp your players are this match (applied when the match is set up)
function applyMorale(team) {
  var m = save.morale || 0;
  if (!m) return;
  team.players.forEach(function (p) {
    p.shootSkill = clamp(p.shootSkill + m * 0.03, 0.1, 1);
    p.passSkill = clamp(p.passSkill + m * 0.025, 0.1, 1);
    p.maxSpeed *= 1 + m * 0.012;
  });
}
// the computer manager reacts to the score late on
function aiManager() {
  if (!away || !home || match.state !== 'play' || match.shootout) return;
  var minute = matchMinute();
  var want = 'balanced', diff = away.score - home.score;
  if (minute > 70 && diff < 0) want = diff <= -2 || minute > 82 ? 'allout' : 'attacking';
  else if (minute > 75 && diff === 1) want = 'bus';
  else if (minute > 60 && diff >= 2) want = 'defensive';
  if (minute < 60) return;
  if (away.mentality !== want) {
    away.mentality = want;
    if (want !== 'balanced') say(want === 'bus' ? away.name + ' have shut up shop — they are parking the bus!' : want === 'allout' ? away.name + ' throw everyone forward!' : away.name + ' push more men forward.', 2, false);
    if (want !== 'balanced') flashPowerLabel(away.short + ': ' + MENT_LABEL[want], '#ffab91');
  }
}

// ---------- v2.20 half-time team talk (career-mode style) ----------
var TALKS = [['1', 'calm', '😌 Stay calm', 'fresher legs for the second half'], ['2', 'fire', '🔥 Fire them up', 'quicker and harder in the tackle'], ['3', 'tactical', '📋 Tactics board', 'sharper passing']];
var talkPick = null;
function showTalkMenu(on) {
  var m = document.getElementById('talk-picker');
  if (!m) return;
  if (on && !m.childElementCount) {
    TALKS.forEach(function (c) {
      var bt = document.createElement('div');
      bt.className = 'cbtn';
      bt.innerHTML = (touchMode ? '' : '<b>' + c[0] + '</b> ') + c[2] + '<span>' + c[3] + '</span>';
      var pick = function (e) { e.preventDefault(); e.stopPropagation(); talkPick = c[1]; };
      bt.addEventListener('touchstart', pick, { passive: false });
      bt.addEventListener('mousedown', pick);
      m.appendChild(bt);
    });
  }
  m.style.display = on ? 'flex' : 'none';
}
function applyTeamTalk(team, kind, quiet) {
  if (!team || team.talk) return;
  team.talk = kind;
  team.players.forEach(function (p) {
    if (kind === 'calm') { p.drain *= 0.72; p.stamina = Math.min(100, p.stamina + 25); p.calmTalk = true; }
    if (kind === 'fire') { p.maxSpeed *= 1.04; p.defSkill = clamp(p.defSkill + 6, 30, 99); p.fired = true; }
    if (kind === 'tactical') { p.passSkill = clamp(p.passSkill + 0.08, 0.2, 1); }
  });
  if (!quiet) {
    var line = { calm: 'The manager keeps it calm in the dressing room. Fresh legs for the second half.', fire: 'You can hear the hairdryer from here! They come out fired up.', tactical: 'Out comes the tactics board — they look sharper on the ball.' }[kind];
    flashPowerLabel('TEAM TALK: ' + TALKS.filter(function (t) { return t[1] === kind; })[0][2], '#ffd54f');
    setTimeout(function () { say(line, 3, false); }, 1600);
  }
}

// ---------- v2.20 momentum: which side is on top (territory + possession + shots), shown under the score ----------
var momentum = 0;
function updateMomentum(dt) {
  if (!teams.length || match.state !== 'play') return;
  var c = ball.carrier || ball.lastKicker;
  if (c) {
    var sgn = c.team === home ? 1 : -1, adv = ball.pos.x * c.team.attackDir;   // how far up the pitch they have it
    momentum += sgn * dt * (0.012 + (adv > 15 ? 0.05 : adv > 0 ? 0.02 : 0)) * (ball.carrier ? 1 : 0.5);
  }
  momentum *= 1 - 0.06 * dt;
  momentum = clamp(momentum, -1, 1);
  var bar = document.getElementById('momentum-fill');
  if (bar) {
    var w = Math.abs(momentum) * 50;
    bar.style.width = w + '%';
    bar.style.left = momentum >= 0 ? '50%' : (50 - w) + '%';
    bar.style.background = momentum >= 0 ? '#' + ((home.def.color || 0xe53935).toString(16).padStart(6, '0')) : '#' + ((away.def.color || 0x1e88e5).toString(16).padStart(6, '0'));
  }
  // the home crowd roars when you are on top
  if (momentum > 0.65 && !match.momRoar) { match.momRoar = true; exciteCrowd(0.45, 'home'); say(pickT(['The crowd are roaring them on!', 'Wave after wave of pressure now!', 'The momentum is all one way.']), 2, false); }
  if (momentum < 0.3) match.momRoar = false;
  if (momentum < -0.7 && !match.momWorry) { match.momWorry = true; say(pickT([away.name + ' are piling on the pressure.', 'Hardy need to hold on here — it is all ' + away.name + '.']), 2, false); }
  if (momentum > -0.4) match.momWorry = false;
}
function momentumKick(team, amt) { if (team) momentum = clamp(momentum + (team === home ? amt : -amt), -1, 1); }

// ---------- v2.21 the Mexican wave (own idea): goes round the stadium a couple of times when the fans are happy ----------
var waveT = 0;
function startWave() { waveT = 11; crowdUniforms.uWave.value = rand(0, 6.28); if (teams.length) say(pickT(['The crowd are doing a Mexican wave!', 'Here comes the wave — all the way round the stadium!', 'The fans are enjoying this — a Mexican wave!']), 2, false); if (window.__fsDebug) window.__fsDebug.waves = (window.__fsDebug.waves || 0) + 1; }
function updateWave(dt) {
  if (waveT > 0) {
    waveT -= dt;
    crowdUniforms.uWave.value += dt * 1.25;
    crowdUniforms.uWaveA.value = Math.min(1, crowdUniforms.uWaveA.value + dt * 2) * (waveT < 1 ? waveT : 1);
  } else crowdUniforms.uWaveA.value = 0;
  // it starts when you are comfortably ahead, or when the home side is on top in a quiet spell
  if (waveT <= 0 && teams.length && match.state === 'play' && !match.waveDone && Math.random() < dt * 0.02 &&
      (home.score - away.score >= 2 || momentum > 0.5)) { match.waveDone = true; startWave(); }
}

// ---------- v2.20 a dog runs onto the pitch (own idea) ----------
var dogMesh = null, stewardMesh = null;
function buildDog() {
  var g = new THREE.Group();
  var fur = new THREE.MeshStandardMaterial({ color: 0xb5651d, roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 }), white = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.9 });
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.75), fur); body.position.y = 0.48; g.add(body);
  var chest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.2), white); chest.position.set(0, 0.42, 0.32); g.add(chest);
  var head = new THREE.Group(); head.position.set(0, 0.7, 0.42); g.add(head);
  head.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), fur));
  var snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.18), white); snout.position.set(0, -0.05, 0.19); head.add(snout);
  var nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), dark); nose.position.set(0, -0.01, 0.29); head.add(nose);
  [-1, 1].forEach(function (sd) {
    var ear = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.1), dark); ear.position.set(sd * 0.12, 0.1, -0.04); ear.rotation.z = sd * 0.35; head.add(ear);
    var eye = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), dark); eye.position.set(sd * 0.07, 0.04, 0.13); head.add(eye);
  });
  var tongue = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.08), new THREE.MeshStandardMaterial({ color: 0xe57373 })); tongue.position.set(0, -0.12, 0.26); head.add(tongue);
  g.legs = [];
  [[-0.11, 0.27], [0.11, 0.27], [-0.11, -0.28], [0.11, -0.28]].forEach(function (lp) {
    var leg = new THREE.Group(); leg.position.set(lp[0], 0.36, lp[1]);
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), fur); m.position.y = -0.18; leg.add(m);
    g.add(leg); g.legs.push(leg);
  });
  var tail = new THREE.Group(); tail.position.set(0, 0.58, -0.37); g.add(tail);
  var tm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), fur); tm.position.z = -0.14; tm.rotation.x = 0.5; tail.add(tm);
  g.tail = tail; g.head = head;
  g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  g.scale.setScalar(1.35);
  g.visible = false; scene.add(g);
  return g;
}
function buildSteward() {
  var g = new THREE.Group();
  var vest = new THREE.MeshStandardMaterial({ color: 0xd4ff00, roughness: 0.6 }), trou = new THREE.MeshStandardMaterial({ color: 0x263238 }), skin = new THREE.MeshStandardMaterial({ color: 0xc68642 });
  var torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.28), vest); torso.position.y = 1.22; g.add(torso);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skin); head.position.y = 1.68; g.add(head);
  g.legs = [];
  [-0.12, 0.12].forEach(function (x) {
    var leg = new THREE.Group(); leg.position.set(x, 0.9, 0);
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.16), trou); m.position.y = -0.45; leg.add(m); g.add(leg); g.legs.push(leg);
  });
  g.arms = [];
  [-0.3, 0.3].forEach(function (x) {
    var arm = new THREE.Group(); arm.position.set(x, 1.5, 0);
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.6, 0.11), vest); m.position.y = -0.3; arm.add(m); g.add(arm); g.arms.push(arm);
  });
  g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  g.visible = false; scene.add(g);
  return g;
}
function startDog() {
  if (!dogMesh) { dogMesh = buildDog(); stewardMesh = buildSteward(); }
  var side = -1, x0 = rand(-25, 25);
  var pts = [new THREE.Vector3(x0, 0, side * (HALF_W + 4))];
  for (var i = 0; i < 6; i++) pts.push(new THREE.Vector3(clamp(x0 + rand(-14, 14), -40, 40), 0, rand(-HALF_W + 6, HALF_W - 8)));
  pts.push(new THREE.Vector3(pts[pts.length - 1].x + rand(-6, 6), 0, HALF_W + 5));
  match.dog = { t: 0, pts: pts, seg: 0, pos: pts[0].clone(), st: pts[0].clone().add(new THREE.Vector3(rand(-3, 3), 0, -3)), dir: new THREE.Vector3(0, 0, 1) };
  match.dogDone = true;
  dogMesh.visible = true; stewardMesh.visible = true;
  var team = ball.carrier ? ball.carrier.team : (ball.lastTouchTeam || home);
  var spot = new THREE.Vector3(clamp(ball.pos.x, -24, 24), 0, clamp(ball.pos.z, -HALF_W + 3, HALF_W - 3));
  queueRestart(team, spot, 'DROP BALL', team.name + ' get it back', 'freekick', 11, '🐶 DOG ON THE PITCH!', 'Play is stopped — the steward is on his way');
  say(pickT(['Oh, hold on — there is a dog on the pitch!', 'We have a pitch invader… and it has four legs!', 'A dog has got onto the pitch! The steward is giving chase!']), 3, 'excited');
  crowdReact('cheer', 0.7); exciteCrowd(0.6);
  if (window.__fsDebug) window.__fsDebug.dogs = (window.__fsDebug.dogs || 0) + 1;
}
function updateDog(dt) {
  var d = match.dog;
  if (!d) {
    // about one match in four, somewhere between the 15th and 80th minute, in open play
    if (!match.dogDone && match.state === 'play' && teams.length && !trainingMode && !match.shootout && match.dogAt === undefined) match.dogAt = Math.random() < 0.25 ? rand(15, 80) : -1;
    if (!match.dogDone && match.dogAt > 0 && match.state === 'play' && !match.shootout && !ball.wasShot) {
      var minute = matchMinute();
      if (minute >= match.dogAt && Math.abs(ball.pos.x) < 30) startDog();
    }
    return;
  }
  d.t += dt;
  var tgt = d.pts[Math.min(d.seg + 1, d.pts.length - 1)];
  var to = tgt.clone().sub(d.pos); to.y = 0;
  var dist = to.length(), sp = d.seg >= d.pts.length - 2 ? 8 : 6.5;
  if (dist < 0.6) { if (d.seg < d.pts.length - 2) d.seg++; }
  else { to.multiplyScalar(1 / dist); d.dir.lerp(to, clamp(6 * dt, 0, 1)).normalize(); d.pos.addScaledVector(d.dir, sp * dt); }
  // the steward chases (a little slower, so he never quite catches him)
  var ts = d.pos.clone().sub(d.st); ts.y = 0; var tl = ts.length();
  if (tl > 1.6) d.st.addScaledVector(ts.multiplyScalar(1 / tl), 5.4 * dt);
  var ph = d.t * 16;
  dogMesh.position.set(d.pos.x, 0.04 * Math.abs(Math.sin(ph)), d.pos.z);
  dogMesh.rotation.y = Math.atan2(d.dir.x, d.dir.z);
  dogMesh.legs.forEach(function (l, i) { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.7; });
  dogMesh.tail.rotation.y = Math.sin(d.t * 22) * 0.6;
  dogMesh.head.rotation.x = Math.sin(ph) * 0.08;
  stewardMesh.position.set(d.st.x, 0.05 * Math.abs(Math.sin(d.t * 11)), d.st.z);
  stewardMesh.rotation.y = Math.atan2(ts.x || 0.001, ts.z || 0.001);
  stewardMesh.legs.forEach(function (l, i) { l.rotation.x = Math.sin(d.t * 11 + i * Math.PI) * 0.8; });
  stewardMesh.arms.forEach(function (a, i) { a.rotation.x = -Math.sin(d.t * 11 + i * Math.PI) * 0.8 - 0.4; });
  // everyone stops to watch
  if (match.state === 'freeze' && pendingRestart && d.pos.z < HALF_W + 2) match.freezeTimer = Math.max(match.freezeTimer, 1.2);
  if (d.t > 3 && !d.said && d.t < 4) { d.said = true; say(pickT(['He is too quick for the steward!', 'Look at him go — what a turn of pace!', 'The players are loving this.']), 2, false); }
  if (Math.abs(d.pos.z) > HALF_W + 4 && d.seg >= d.pts.length - 2) {
    dogMesh.visible = false; stewardMesh.visible = false; match.dog = null;
    say('And he is off! The dog has left the pitch to a huge cheer.', 2, false); crowdReact('applause', 0.8);
  }
}

// ---------- HUD ----------
function updateHUD(dt) {
  updateMomentum(dt);
  if (match.state === 'play') aiManager();
  el.clock.textContent = displayClock() + ['', '  1H', '  2H', '  ET1', '  ET2'][match.half] +
    (match.fixture && match.fixture.type === 'cup' ? ' 🏆' : '');
  if (controlledPlayer) {
    el.pName.textContent = controlledPlayer.name;
    el.pNum.textContent = '#' + controlledPlayer.num;
    el.pMeta.textContent = controlledPlayer.data.ovr + ' OVR · ' + controlledPlayer.style +
      ' · ' + (controlledPlayer.matchRating || 6).toFixed(1);
    el.stamina.style.width = controlledPlayer.stamina + '%';
    el.stamina.style.background = controlledPlayer.stamina > 40 ?
      'linear-gradient(90deg,#66bb6a,#9ccc65)' : 'linear-gradient(90deg,#ef5350,#ff8a65)';
  }
  var barV = chargingP ? shotCharge : (passCharging ? passCharge : 0);
  el.power.style.width = Math.round(barV * 100) + '%';
  el.power.style.background = passCharging ? 'linear-gradient(90deg,#4fc3f7,#81d4fa)' : '';
  if (flashTimer > 0) {
    flashTimer -= dt;
    if (flashTimer <= 0) { var lb = document.getElementById('power-label'); if (lb) lb.style.color = ''; }
  }
  if (flashTimer <= 0) {
    var lb2 = document.getElementById('power-label');
    if (lb2) lb2.textContent = passCharging ? 'PASS POWER — release to pass' :
      (chargingP ? (shotKind === 'finesse' ? 'FINESSE — release in the green' : 'SHOT — release in the green') :
        (touchMode ? 'SHOOT · CURL · HOLD PASS = LONGER' : 'K SHOOT · E FINESSE · HOLD SPACE = PASS POWER'));
  }
  el.simButton.style.display = (match.state === 'fulltime' || menuOpen || netFriendly()) ? 'none' : 'block';
  el.tableButton.style.display = menuOpen ? 'none' : 'block';
  el.simButton.textContent = trainingMode ? '✕ EXIT TRAINING' : penaltyMode ? '✕ EXIT PENALTIES' : '⚡ SIM MATCH';
  if (msgTimer > 0) {
    msgTimer -= dt;
    if (msgTimer <= 0 && match.state !== 'halftime' && match.state !== 'fulltime') {
      el.message.style.opacity = 0;
      el.submessage.style.opacity = 0;
    }
  }
  if (justPressed['KeyH']) {
    el.controls.style.display = el.controls.style.display === 'none' ? 'block' : 'none';
    var chH = document.getElementById('controls-hint'); if (chH) chH.style.display = el.controls.style.display === 'none' ? '' : 'none';
  }
  if (justPressed['KeyN'] && !menuOpen) {
    voiceEnabled = !voiceEnabled;
    save.voiceOff = !voiceEnabled;
    persist();
    if (!voiceEnabled && window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {}
    showMessage(voiceEnabled ? '🎙 COMMENTARY ON' : '🔇 COMMENTARY OFF', 'press N to toggle the voice', 1.6);
  }
  if (justPressed['KeyV'] && !menuOpen) {
    save.camera = ((save.camera || 0) + 1) % CAMERA_NAMES.length;
    persist();
    showMessage('📹 ' + CAMERA_NAMES[save.camera].toUpperCase(), 'camera changed (V to cycle)', 1.5);
  }
  if (justPressed['KeyT'] && !menuOpen) { hideStatsPanel(); toggleLeaguePanel(); }
  if (justPressed['KeyB'] && !menuOpen && teams.length) cycleTactic();
  if (justPressed['KeyM']) { if (menuOpen) closeMenu(); else openMenu(); }
  if (justPressed['Escape'] && menuOpen) closeMenu();
  if ((justPressed['KeyP'] || justPressed['Escape']) && !menuOpen && (match.state === 'play' || match.paused)) togglePause();
}

// ---- pause / continue: the ⏸ button, P or Esc; also when the tab is hidden
function togglePause() {
  if (menuOpen || simRunning) return;
  if (!(match.state === 'play' || match.paused)) return;
  match.paused = !match.paused;
  var ov = document.getElementById('pause-overlay');
  if (ov) ov.className = match.paused ? 'on' : '';
  if (!match.paused) { el.message.style.opacity = 0; el.submessage.style.opacity = 0; }
  applyDevice();
}
document.addEventListener('visibilitychange', function () {
  if (document.hidden && match.state === 'play' && !match.paused && !menuOpen) togglePause();
});
// the page's buttons live outside this closure
window.togglePause = togglePause; window.toggleFun = toggleFun; setTimeout(drawFunButtons, 0); window.cycleTactic = cycleTactic; window.HW = HW; window.__match = match;
window.__fsDebug = window.__fsDebug || { crowd: [] };
window.__fsDebug.api = { addPose: function (n, v) { POSE[n] = v; }, POSE: POSE, poseKF: poseKF, holdPose: holdPose, playClip: playClip, animateHuman: animateHuman, setAnim: setAnim, VOICE: VOICE, voiceLine: voiceLine, scoreGoal: scoreGoal, CROWD: CROWD, exciteCrowd: exciteCrowd, crowdUniforms: crowdUniforms, flashBoards: flashBoards, crowdReact: crowdReact, queueRestart: queueRestart, doShot: doShot, doPass: doPass, setCP: function (q) { controlledPlayer = q; }, callFoul: callFoul, attemptTackle: attemptTackle, buildWall: buildWall, executeRestart: executeRestart, startShootout: startShootout, fakeShot: fakeShot, acroShot: acroShot, startWave: startWave, powerShot: powerShot, startPowerShot: startPowerShot, doPanenka: doPanenka, startDog: startDog, showLedBoard: showLedBoard, applyTeamTalk: applyTeamTalk, getMomentum: function () { return momentum; }, cycleTactic: cycleTactic, startFireworks: startFireworks, aiManager: aiManager, rainbowFlick: rainbowFlick, applyWeather: applyWeather, weather: weather, startVarCheck: startVarCheck, lightningStrike: lightningStrike, getSpider: function () { return spider; }, startDrinks: startDrinks, getBottles: function () { return bottles; }, getRainbow: function () { return rainbow; }, computeAwards: computeAwards, startAwardsNight: startAwardsNight, awSimMatch: awSimMatch, awState: awState, getStars: getStars, awRealMatch: awRealMatch, setupObjectives: setupObjectives, objDone: objDone, throwHats: throwHats, getHats: function () { return hats; }, getBlimp: function () { return blimp; }, milestoneGoal: milestoneGoal, trainXP: trainXP, getTxp: function () { return txp; }, trainWeek: trainWeek, trainNeed: trainNeed, applyBigHeads: applyBigHeads, startSlowmo: startSlowmo, getSlowmo: function () { return slowmo; }, crossbarHit: crossbarHit, getBeach: function () { return beach; }, funOpts: funOpts, toggleFun: toggleFun, isDogso: isDogso, longThrow: longThrow, startBlackout: startBlackout, getEscorts: function () { return escorts; }, openPress: openPress, answerPress: answerPress, startCoinToss: startCoinToss, proCamOn: proCamOn, rabona: rabona, aiSubs: aiSubs, showSubBoard: showSubBoard, getGulls: function () { return gulls; }, kitClashCheck: kitClashCheck, startHighlights: startHighlights, sprayLines: sprayLines, getSpray: function () { return spray; }, getTrain: function () { return train; }, trainingTargetHit: trainingTargetHit, showTifo: showTifo, getTifo: function () { return tifo; }, knuckleShot: knuckleShot, startWalkout: startWalkout, drawMatchMaps: drawMatchMaps, renderStatsPanel: renderStatsPanel, startPkRunup: startPkRunup, getPk: function () { return match.pk; }, enterPenalties: enterPenalties, trivelaShot: trivelaShot, mascotParty: mascotParty, getMascot: function () { return mascot; }, startExtraTime: startExtraTime, chipShot: chipShot, photogBurst: photogBurst, photogs: photogs, updateScorers: updateScorers, finalRating: finalRating, nutmegVictim: nutmegVictim, doTrick: doTrick, varTouch: varTouch, injurySub: injurySub, getMatch: function () { return match; }, getSave: function () { return save; } };
window.__fsDebug.passLog = { ok: 0, lost: 0 };
window.__fsDebug.trickLog = { home: 0, away: 0 };
window.__fsDebug.get = function () { return { ball: ball, cp: controlledPlayer, home: home, away: away, match: match, camera: camera, referee: referee, FOOT: FOOT, n: MODEL_HUMANS.length }; };
applyDevice();

function updateCrowd(dt) {
  crowdUniforms.uTime.value += dt;
  updateWave(dt);
  var exT = Math.min(1, crowdExcite * 1.6), kk = Math.min(1, dt * 4);
  crowdUniforms.uExH.value += ((crowdSide === 'away' ? exT * 0.08 : exT) - crowdUniforms.uExH.value) * kk;
  crowdUniforms.uExA.value += ((crowdSide === 'home' ? exT * 0.08 : exT) - crowdUniforms.uExA.value) * kk;
  crowdUniforms.uClap.value += ((CROWD.chantOn > 0 && crowdExcite < 0.5 ? 1 : 0) - crowdUniforms.uClap.value) * Math.min(1, dt * 2);
  if (crowdExcite < 0.05) crowdSide = 'both';
  updateBoards(dt);
  ledRibbons.forEach(function (t) { t.offset.x = (t.offset.x + dt * 0.05) % 1; });
  if (!crowdGain) { crowdExcite = Math.max(0, crowdExcite - dt * 0.35); return; }
  crowdExcite = Math.max(0, crowdExcite - dt * 0.35);
  var base = (CROWD.bedGain ? 0.012 : 0.045) + (match.state === 'play' ? 0.012 : 0);
  crowdGain.gain.value = base + crowdExcite * (CROWD.bedGain ? 0.16 : 0.22);
  updateCrowdSound(dt);
}

// ---------- Boot ----------
setupMatch();
resetToFormation(home);
beginFreeze(1.6, 'play', match.fixture.type === 'cup' ? 'CUP TIE' : 'KICK OFF',
  kickoffSub());
var conditions=document.getElementById('conditions');
var matchForecast=Object.assign({},weather);
conditions.parentNode.addEventListener('click',function(e){e.stopPropagation();});
conditions.addEventListener('keydown',function(e){e.stopPropagation();});
conditions.onchange=function(){
  var choice=conditions.value;
  Object.assign(weather,matchForecast);
  if(choice!=='Auto'){
    weather.hot=weather.storm=false;
    weather.rain=choice==='Rain';
    weather.snow=choice==='Snow';
    weather.night=choice==='Night';
    weather.dusk=choice==='Sunset';
    weather.fog=choice==='Fog';
  }
  applyWeather();
  conditions.blur();
};
el.startTitle.textContent = '';
[home,away].forEach(function(team,index) {
  if (index) {
    var vs=document.createElement('span'); vs.className='vs'; vs.textContent='VS';
    el.startTitle.appendChild(vs);
  }
  var club=document.createElement('span'), badge=document.createElement('img');
  club.className='fixture-club';
  var colour='#'+team.def.color.toString(16).padStart(6,'0');
  el.startOverlay.style.setProperty(index?'--visitor':'--host',colour);
  badge.src=clubArt(team.def).url; badge.alt=team.short;
  club.appendChild(badge);
  club.appendChild(document.createTextNode(team.name.toUpperCase()));
  el.startTitle.appendChild(club);
});
el.startSub.textContent = fixtureTitle(match.fixture) + ' — Season ' + save.season + ' · Budget ' + fmtM(save.budget) +
  (storageOK ? '' : '  ·  ⚠ this browser cannot save progress — try Google Chrome');
console.log('[Hardy FC] season ' + save.season + ', division ' + save.division + ', matchday ' + (save.md + 1) + ', budget ' + fmtM(save.budget) + ', saving ' + (storageOK ? 'ON' : 'OFF'));

// 🎁 one-time Newbie Pack welcome
if (!save.packShown) {
  save.packShown = true;
  persist();
  setTimeout(function () {
    showMessage('🎁 NEWBIE PACK', 'Welcome, manager! £300M in the bank — build your dream squad in the TRANSFERS tab (press M)', 6);
  }, 2200);
}

// ---------- Training mode (free practice) ----------
var trainingMode = false;
function enterTraining() {
  startAudio();
  hideStartOverlay();
  trainingMode = true;
  away.players.slice().forEach(function (p) { if (p.role !== 'GK') sendOff(p); });
  match.state = 'play';
  match.clock = 0;
  pendingRestart = null;
  ball.carrier = null;
  ball.pos.set(-8, BALL_R, 0);
  ball.vel.set(0, 0, 0);
  el.scoreHome.textContent = '–';
  el.scoreAway.textContent = '–';
  showMessage('🏋 TRAINING', 'Practice makes your players better! Shoot, pass, sprint — fill the bars to raise their ratings (up to +' + TRAIN_CAP + ' each per matchday). C switches player.', 6);
}
document.getElementById('btn-play').addEventListener('click', function () { startAudio(); hideStartOverlay(); });
document.getElementById('btn-training').addEventListener('click', enterTraining);

// ---------- v2.25 Penalty shoot-out mode: take penalties any time, against today's opponent, nothing saved to the career ----------
var penaltyMode = false;
function startPenaltyShootout() {
  match.state = 'play'; match.shootout = null; match.shootoutDone = false; match.recorded = true;   // never written to the league/cup
  pendingRestart = null; pendingSendOff = null;
  home.score = 0; away.score = 0; el.scoreHome.textContent = '0'; el.scoreAway.textContent = '0';
  el.message.style.opacity = 0; msgTimer = 0;
  startShootout();
}
function enterPenalties() {
  startAudio();
  hideStartOverlay();
  penaltyMode = true;
  match.recorded = true;
  match.clock = 0;
  match.dogDone = true; match.waveDone = true;
  showCelebMenu(false);
  startPenaltyShootout();
}
document.getElementById('btn-pens').addEventListener('click', function (e) { e.stopPropagation(); enterPenalties(); });
if (/[?&]pens/.test(location.search)) setTimeout(enterPenalties, 600);

// debug/test hooks: open menu with #menu, league table with #table
if (location.hash === '#menu') setTimeout(function () { openMenu('squad'); }, 400);
if (location.hash === '#table') setTimeout(function () { toggleLeaguePanel(true); }, 400);
if (location.hash === '#builder') setTimeout(function () {
  builderState = { role: 'FW', name: 'Testman', stats: { pace: 60, shoot: 70, pass: 45, def: 40, phys: 50 }, pool: 55 };
  openMenu('club');
}, 400);


// ---------- v2.32 FUN OPTIONS (pause menu): big heads, slow-mo finishes, beach balls ----------
function funOpts() {
  if (!save.fun) save.fun = { big: false, slow: true, beach: true };
  if (!funOpts.url && /[?&]bighead/.test(location.search)) save.fun.big = true;
  funOpts.url = true;
  return save.fun;
}
function toggleFun(k) {
  var f = funOpts(); f[k] = !f[k]; persist(); drawFunButtons();
}
function drawFunButtons() {
  var f = funOpts(), names = { big: '🤯 Big heads', slow: '🎬 Slow-mo finishes', beach: '🏖 Beach balls' };
  Object.keys(names).forEach(function (k) {
    var b = document.getElementById('fun-' + k);
    if (b) { b.textContent = names[k] + (f[k] ? ' ON' : ' off'); b.className = 'dev' + (f[k] ? ' on' : ''); }
  });
}
// big heads: model players grow their head bone, simple players grow the head/eyes/hair around the neck
function applyBigHeads() {
  if (!teams.length) return;
  var k = funOpts().big ? 1.85 : 1;
  allPlayers().forEach(function (p) {
    var h = p.human; if (!h) return;
    if (h.isModel) {
      var hb = h.bones && h.bones.Head; if (!hb) return;
      if (h.headBase === undefined) h.headBase = hb.scale.x;
      if (k !== 1 || h.bigOn) hb.scale.setScalar(h.headBase * k);
      h.bigOn = k !== 1;
    } else if (h.torsoGrp) {
      if (!h.headParts) h.headParts = h.torsoGrp.children.filter(function (c) { return c.isMesh && c.position.y > 1.55; })
        .map(function (c) { return { m: c, p: c.position.clone(), s: c.scale.clone() }; });
      if (h.bigK === k) return;
      h.bigK = k;
      h.headParts.forEach(function (o) {
        o.m.scale.copy(o.s).multiplyScalar(k);
        o.m.position.set(o.p.x * k, 1.56 + (o.p.y - 1.56) * k, o.p.z * k);
      });
    }
  });
}
// slow motion when a hard shot is about to reach the goal
var slowmo = { t: 0, kick: -1, bars: null };
function slowmoCheck() {
  if (match.state !== 'play' || !funOpts().slow || match.pk || match.shootout || trainingMode || penaltyMode) return;
  if (!ball.wasShot || ball.carrier || slowmo.kick === ball.kickN || slowmo.t > 0) return;
  var sg = Math.sign(ball.vel.x); if (!sg || Math.sign(ball.pos.x) !== sg) return;
  var d = HALF_L - Math.abs(ball.pos.x);
  if (d < 0.8 || d > 7.5 || Math.abs(ball.vel.x) < 6 || ball.vel.length() < 14) return;
  var zl = ball.pos.z + ball.vel.z * (d / Math.abs(ball.vel.x));
  if (Math.abs(zl) > GOAL_W / 2 + 0.3 || ball.pos.y > GOAL_H + 0.6) return;
  slowmo.kick = ball.kickN;
  var late = match.half >= 2 && match.clock > halfLen() * 0.8;
  if (!late && Math.random() > 0.5) return;
  startSlowmo(1.1);
}
function startSlowmo(secs) {
  slowmo.t = secs;
  if (!slowmo.bars) {
    var b = document.createElement('div'); b.id = 'slowmo-bars';
    b.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;transition:opacity .2s;opacity:0;box-shadow:inset 0 9vh 0 #000,inset 0 -9vh 0 #000';
    document.body.appendChild(b); slowmo.bars = b;
  }
  slowmo.bars.style.opacity = 1;
}
function slowmoStep(dt) {
  if (slowmo.t <= 0) return dt;
  slowmo.t -= dt;
  if (slowmo.t <= 0 || match.state !== 'play' || match.paused) { slowmo.t = 0; if (slowmo.bars) slowmo.bars.style.opacity = 0; return dt; }
  return dt * 0.28;
}
// crossbar "ding" (and the training crossbar challenge)
function dingSound() {
  if (!AC) return;
  [1320, 1980, 2640].forEach(function (f, i) {
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.12 / (i + 1), AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 1.4);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + 1.5);
  });
}
function crossbarHit() {
  dingSound();
  match.barHits = (match.barHits || 0) + 1;
  if (train) {
    train.score += 5; train.streak++; trainXP(controlledPlayer, 'shoot', 10);
    if (train.score > (save.trainBest || 0)) { save.trainBest = train.score; persist(); }
    drawTrainHud();
    showMessage('💥 CROSSBAR CHALLENGE!', '+5 — DING!', 1.6);
  } else {
    showMessage('💥 DING!', 'Off the crossbar!', 1.3);
    commentate('post'); crowdReact('ooh', 1);
  }
}
// beach balls bouncing over the side stands; now and then one drops onto the pitch and a player boots it back
var beach = null;
function standY(u) { return 0.9 + Math.max(0, (u - 0.47) / STAND_ROWD + 1) * 0.42; }
function buildBeach() {
  beach = { list: [], cd: rand(35, 70) };
  var cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
  var cx = cv.getContext('2d'), cols = ['#e53935', '#ffffff', '#fdd835', '#ffffff', '#1e88e5', '#ffffff', '#43a047', '#ffffff'];
  cols.forEach(function (c, i) { cx.fillStyle = c; cx.fillRect(i * 16, 0, 16, 32); });
  var tex = new THREE.CanvasTexture(cv);
  for (var i = 0; i < 4; i++) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshLambertMaterial({ map: tex }));
    var s = i % 2 ? 1 : -1, u = rand(2, 11);
    var b = { m: m, s: s, x: rand(-HALF_L + 8, HALF_L - 8), u: u, y: standY(u) + 2, vx: 0, vu: 0, vy: 0, mode: 'stand' };
    scene.add(m); beach.list.push(b);
  }
}
function updateBeach(dt) {
  var on = teams.length && funOpts().beach && !weather.rain && !weather.snow && !trainingMode && !penaltyMode;
  if (!beach) { if (!on) return; buildBeach(); }
  var inset = HALF_W + 7;
  beach.list.forEach(function (b) {
    if (!on && b.mode !== 'stand') b.mode = 'stand';
    b.m.visible = on;
  });
  if (!on || match.paused || menuOpen) return;
  if (match.state === 'play') beach.cd -= dt;
  beach.list.forEach(function (b) {
    if (b.mode === 'stand') {
      b.vy -= 4.2 * dt;
      b.x += b.vx * dt; b.u += b.vu * dt; b.y += b.vy * dt;
      b.vx *= 1 - 0.3 * dt; b.vu *= 1 - 0.3 * dt;
      if (b.x < -HALF_L - 2 || b.x > HALF_L + 2) { b.vx = -b.vx; b.x = clamp(b.x, -HALF_L - 2, HALF_L + 2); }
      if (b.u < 1.6 || b.u > 12) { b.vu = -b.vu; b.u = clamp(b.u, 1.6, 12); }
      var top = standY(b.u) + 1.55;
      if (b.y < top) {
        b.y = top; b.vy = rand(3.4, 5.6); b.vx += rand(-1.6, 1.6); b.vu += rand(-0.9, 0.9);
        // a fan punches it toward the pitch and over the wall
        if (beach.cd <= 0 && b.u < 4 && match.state === 'play') { beach.cd = rand(70, 140); b.mode = 'fly'; b.vu = -rand(4.8, 5.8); b.vy = 6.5; }
      }
      b.m.position.set(b.x, b.y, b.s * (inset + b.u));
    } else if (b.mode === 'fly' || b.mode === 'back') {
      b.vy -= 6 * dt;
      b.x += b.vx * dt; b.u += b.vu * dt; b.y += b.vy * dt;
      if (b.mode === 'back' && b.u > 2 && b.vy < 0 && b.y < standY(b.u) + 1.6) { b.mode = 'stand'; exciteCrowd(0.25); }
      if (b.mode === 'fly' && b.u < -12) b.u = -12;
      if (b.y < -1) { b.mode = 'stand'; b.u = rand(2, 10); b.y = standY(b.u) + 2; b.vy = 0; }   // never lost under the stand
      if (b.y < 0.5 && b.u < -7.5) { b.y = 0.5; b.mode = 'pitch'; b.vy = 0; b.vu *= 0.5; b.vx *= 0.5; }
      b.m.position.set(b.x, b.y, b.s * (inset + b.u));
    } else if (b.mode === 'pitch') {
      b.x += b.vx * dt; b.u += b.vu * dt;
      b.vx *= 1 - 0.6 * dt; b.vu *= 1 - 0.6 * dt;
      b.u = Math.min(b.u, -7.3);
      var wx = b.x, wz = b.s * (inset + b.u);
      b.m.position.set(wx, 0.5, wz);
      // whoever runs into it boots it back into the crowd
      var kicker = allPlayers().filter(function (q) { return !q.sentOff && dist2d(q.pos.x, q.pos.z, wx, wz) < 1.2; })[0];
      if (kicker) { b.mode = 'back'; b.vy = 9; b.vu = rand(3.2, 4.2); b.vx = rand(-1, 1); kickSound(6); exciteCrowd(0.4); }
    }
    b.m.rotation.x += dt * 1.3; b.m.rotation.z += dt * 0.9;
  });
}


// ---------- v2.33 TRAINING MAKES YOU BETTER: practice points (XP) raise the player's real ratings ----------
// shooting, passing, sprinting and running in training fill a bar; a full bar = +1 to that rating for good.
// Each player can gain up to TRAIN_CAP points per matchday, so play a match and come back to train more.
var TRAIN_CAP = 3;
var TRAIN_STATS = [['shoot', '⚽', 'SHOT'], ['pass', '🎯', 'PASS'], ['pace', '⚡', 'PACE'], ['phys', '💪', 'PHYS']];
var txp = { hud: null, pass: null, flash: 0, last: null };
function trainNeed(v) { return Math.round(60 + Math.max(0, v - 50) * 2); }   // better players need more practice
function trainWeek() {
  var key = (save.season || 1) + ':' + (save.md || 0);
  if (!save.trainWk || save.trainWk.key !== key) save.trainWk = { key: key, got: {} };
  return save.trainWk;
}
function trainLeft(d) { return Math.max(0, TRAIN_CAP - (trainWeek().got[d.id] || 0)); }
function refreshPlayerSkills(p) {
  var d = p.data;
  p.maxSpeed = (d.role === 'GK' ? 3.0 : 3.2) + (clamp(d.pace, 1, 99) / 100) * 5.2;
  p.accel = 6 + clamp(d.pace, 1, 99) * 0.10;
  p.skill = clamp(0.25 + d.ovr / 130, 0.25, 1.0);
  p.passSkill = clamp(0.25 + d.pass / 130, 0.25, 1.0);
  p.shootSkill = clamp(0.25 + d.shoot / 130, 0.25, 1.0);
  p.defSkill = d.def;
  p.drain = 7 * clamp(1.35 - d.phys / 250, 0.6, 1.4);
  if (hasTrait(d, 'Rapid')) p.maxSpeed *= 1.06;
  if (hasTrait(d, 'Second Wind')) p.drain *= 0.6;
  if (hasTrait(d, 'Footwork')) p.passSkill = clamp(p.passSkill + 0.15, 0, 1);
}
function levelUpSound() {
  if (!AC) return;
  [523, 659, 784, 1047].forEach(function (f, i) {
    var o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + i * 0.09;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.4);
  });
}
function trainXP(p, stat, amt) {
  if (!trainingMode || !p || !p.data || !p.team || !p.team.isUser || !(amt > 0)) return;
  var d = p.data;
  if (!trainLeft(d)) { txp.last = p; return; }
  d.txp = d.txp || {};
  d.txp[stat] = (d.txp[stat] || 0) + amt;
  txp.last = p;
  var need = trainNeed(d[stat] || 50);
  if (d.txp[stat] >= need && (d[stat] || 50) < 97) {
    d.txp[stat] = 0;
    var oldOvr = d.ovr, oldV = d[stat];
    d[stat] = Math.min(97, oldV + 1);
    d.ovr = calcOvr(d);
    d.pot = Math.max(d.pot || d.ovr, d.ovr);
    d.value = playerValue(d.ovr);
    var wk = trainWeek(); wk.got[d.id] = (wk.got[d.id] || 0) + 1;
    refreshPlayerSkills(p);
    save.trainGains = (save.trainGains || 0) + 1;
    levelUpSound(); exciteCrowd(0.3);
    var nm = { shoot: 'SHOOTING', pass: 'PASSING', pace: 'PACE', phys: 'PHYSICAL' }[stat];
    showMessage('📈 ' + d.name + ' got better!', nm + ' ' + oldV + ' → ' + d[stat] + (d.ovr > oldOvr ? '  ·  OVERALL ' + oldOvr + ' → ' + d.ovr + '!' : '') +
      (trainLeft(d) ? '' : '  ·  that is enough for this week — play a match, then train again'), 3);
    txp.flash = 1.2;
  }
  persist();
}
function updateTrainXP(dt) {
  if (!trainingMode || !teams.length) { if (txp.hud) txp.hud.style.display = 'none'; return; }
  if (match.paused || menuOpen) return;
  var cp = controlledPlayer;
  if (cp && match.state === 'play') {
    var sp = Math.sqrt(cp.vel.x * cp.vel.x + cp.vel.z * cp.vel.z);
    var sprint = keys['ShiftLeft'] || keys['ShiftRight'];
    if (sprint && sp > 4) trainXP(cp, 'pace', sp * dt * 0.55);
    if (sp > 2.5) trainXP(cp, 'phys', sp * dt * 0.32);
  }
  // a pass counts once a team-mate controls it
  if (txp.pass) {
    txp.pass.t += dt;
    var c = ball.carrier;
    if (c && c !== txp.pass.from && c.team === txp.pass.from.team) { trainXP(txp.pass.from, 'pass', txp.pass.long ? 16 : 10); txp.pass = null; }
    else if ((c && c === txp.pass.from) || txp.pass.t > 6) txp.pass = null;
  }
  if (txp.flash > 0) txp.flash -= dt;
  drawTrainXP();
}
function drawTrainXP() {
  if (!txp.hud) {
    var h = document.createElement('div'); h.id = 'xp-hud';
    h.style.cssText = 'position:absolute;left:50%;top:100px;transform:translateX(-50%);background:rgba(10,16,28,.88);color:#fff;border-radius:10px;padding:6px 12px;font:700 12px system-ui,sans-serif;z-index:6;white-space:nowrap;pointer-events:none;display:flex;gap:10px;align-items:center';
    (el.statsPanel.parentNode || document.body).appendChild(h);
    txp.hud = h;
  }
  var p = controlledPlayer || txp.last;
  if (!p || !p.data) { txp.hud.style.display = 'none'; return; }
  txp.hud.style.display = 'flex';
  var d = p.data, left = trainLeft(d);
  var html = '<span style="color:#ffd54f">📈 ' + d.name + ' ' + d.ovr + '</span>';
  TRAIN_STATS.forEach(function (st) {
    var v = d[st[0]] || 50, f = clamp(((d.txp && d.txp[st[0]]) || 0) / trainNeed(v), 0, 1);
    html += '<span title="' + st[2] + '">' + st[1] + ' ' + v + ' <span style="display:inline-block;width:34px;height:6px;background:#263245;border-radius:3px;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + Math.round(f * 100) + '%;background:' + (left ? '#66bb6a' : '#607d8b') + '"></span></span></span>';
  });
  html += left ? '<span style="color:#90a4ae">+' + left + ' left this week</span>' : '<span style="color:#ff8a65">rested — play a match</span>';
  if (txp.hud.innerHTML !== html) txp.hud.innerHTML = html;
  txp.hud.style.outline = txp.flash > 0 ? '2px solid #66bb6a' : 'none';
}


// ---------- v2.34 MATCH OBJECTIVES (like FIFA's Ultimate Team objectives): 3 goals per match, each pays prize money ----------
var OBJECTIVES = {
  win:      { t: 'Win the match', r: 0.6 },
  clean:    { t: 'Keep a clean sheet', r: 0.6 },
  header:   { t: 'Score a header', r: 0.8 },
  longshot: { t: 'Score from outside the box', r: 0.8 },
  skill:    { t: 'Do 3 skill moves', r: 0.4 },
  early:    { t: 'Score in the first 15 minutes', r: 0.6 },
  two:      { t: 'Score 2 or more goals', r: 0.6 },
  ontarget: { t: 'Get 5 shots on target', r: 0.5 }
};
function objOn() { return teams.length && !trainingMode && !penaltyMode && !netFriendly(); }
function setupObjectives() {
  var keys0 = Object.keys(OBJECTIVES).sort(function () { return Math.random() - 0.5; }).slice(0, 3);
  match.obj = keys0.map(function (k) { return { k: k, done: false }; });
  match.objSkill = 0;
  drawObjectives();
}
function objDone(k) {
  if (!objOn() || !match.obj) return;
  var o = match.obj.filter(function (x) { return x.k === k && !x.done; })[0];
  if (!o) return;
  o.done = true;
  var r = OBJECTIVES[k].r;
  if (!match.recordedObj) { save.budget = Math.round((save.budget + r) * 10) / 10; persist(); }
  levelUpSound();
  var c = document.getElementById('obj-chip');
  if (c) { c.classList.remove('obj-pop'); void c.offsetWidth; c.classList.add('obj-pop'); }
  drawObjectives('✅ ' + OBJECTIVES[k].t + '  +' + fmtM(r));
}
function drawObjectives(flash) {
  var c = document.getElementById('obj-chip');
  if (!c) {
    c = document.createElement('div'); c.id = 'obj-chip'; c.dataset.open='0';
    c.style.cssText = 'position:absolute;left:16px;bottom:128px;background:rgba(10,16,28,.85);color:#fff;border-radius:10px;padding:6px 10px;font:700 12px system-ui,sans-serif;z-index:6;cursor:pointer;max-width:250px;line-height:1.5';
    c.onclick = function () { c.dataset.open = c.dataset.open === '1' ? '0' : '1'; drawObjectives(); };
    (el.statsPanel.parentNode || document.body).appendChild(c);
    var st = document.createElement('style');
    st.textContent = '@keyframes objpop{0%{transform:scale(1);box-shadow:0 0 0 0 #66bb6a}40%{transform:scale(1.12);box-shadow:0 0 18px 4px #66bb6a}100%{transform:scale(1)}}#obj-chip.obj-pop{animation:objpop .9s}';
    document.head.appendChild(st);
  }
  if (!objOn() || !match.obj) { c.style.display = 'none'; return; }
  c.style.display = 'block';
  var n = match.obj.filter(function (o) { return o.done; }).length;
  var html = '🎯 OBJECTIVES ' + n + '/3' + (c.dataset.open === '0' ? ' ▸' : ' ▾');
  if (c.dataset.open !== '0') match.obj.forEach(function (o) {
    var O = OBJECTIVES[o.k];
    html += '<div style="font-weight:600;color:' + (o.done ? '#81c784' : '#cfd8dc') + '">' + (o.done ? '✅ ' : '⬜ ') + O.t + (o.k === 'skill' && !o.done ? ' (' + (match.objSkill || 0) + '/3)' : '') + ' <span style="color:#ffd54f">' + fmtM(O.r) + '</span></div>';
  });
  if (flash) html += '<div style="color:#b9f6ca">' + flash + '</div>';
  c.innerHTML = html;
  clearTimeout(drawObjectives.t);
  if (flash) drawObjectives.t = setTimeout(function () { drawObjectives(); }, 3500);
}
function objGoal(scoringTeam, scorer) {
  if (!objOn() || scoringTeam !== home || !scorer || scorer.team !== home) return;
  if (ball.headed) objDone('header');
  var gx = home.attackDir * HALF_L;
  if (ball.kickFromX !== undefined && dist2d(ball.kickFromX, ball.kickFromZ, gx, 0) > 18) objDone('longshot');
  if (match.half === 1 && matchMinute() < 15) objDone('early');
  if (home.score >= 2) objDone('two');
}
function objFullTime() {
  if (!objOn() || !match.obj) return;
  if (home.score > away.score) objDone('win');
  if (away.score === 0) objDone('clean');
  if (home.score >= 2) objDone('two');
  match.recordedObj = true;
}
function objTick() {
  var c = document.getElementById('obj-chip');
  if (c && c.style.display !== 'none' && !objOn()) c.style.display = 'none';
  if (!objOn() || !match.obj || match.state !== 'play') return;
  if (match.stats && statsFor(home).onT >= 5) objDone('ontarget');
}

// ---------- v2.34 MILESTONES: every goal for your club is counted; 10th, 25th, 50th, 100th... are celebrated ----------
var MILESTONES = [1, 10, 25, 50, 75, 100, 150, 200, 250, 300];
function milestoneGoal(scoringTeam, scorer) {
  if (!objOn() || scoringTeam !== home || !scorer || scorer.team !== home || !scorer.data) return;
  var d = scorer.data;
  d.goals = (d.goals || 0) + 1; d.sGoals = (d.sGoals || 0) + 1;
  persist();
  if (MILESTONES.indexOf(d.goals) < 0 || d.goals === 1 && (d.age || 30) > 21) return;
  var txt = d.goals === 1 ? 'his first goal for the club!' : 'his ' + d.goals + 'th goal for ' + home.short + '!';
  setTimeout(function () {
    showMessage('🏅 MILESTONE', scorer.name + ' — ' + txt, 2.6);
    say(d.goals === 1 ? 'And that is a first goal for the club for young ' + scorer.name + '! He will never forget this one.' : 'That is goal number ' + d.goals + ' for ' + scorer.name + ' in these colours! What a servant to this club.', 2, 'excited');
  }, 4200);
}

// ---------- v2.34 HAT-TRICK HATS (own idea): fans celebrate a hat-trick by throwing their hats onto the pitch ----------
var hats = [];
function throwHats(n) {
  var cols = [0xe53935, 0x1e88e5, 0xfdd835, 0x212121, 0xffffff, 0x43a047, 0x8e24aa, 0xff7043];
  for (var i = 0; i < n; i++) {
    var g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: pick(cols) });
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12), mat); g.add(brim);
    var crown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat); crown.position.y = 0.01; g.add(crown);
    var s = Math.random() < 0.5 ? 1 : -1, x = rand(-HALF_L + 6, HALF_L - 6);
    g.position.set(x, rand(4, 9), s * (HALF_W + rand(9, 16)));
    var tz = s * (HALF_W - rand(0.5, 9));
    var T = rand(1.2, 2.2);
    var h = { g: g, vx: rand(-1.5, 1.5), vz: (tz - g.position.z) / T, vy: rand(3, 6), spin: rand(4, 9), t: 0, land: false, delay: rand(0, 2.5) };
    g.visible = false;
    scene.add(g); hats.push(h);
  }
}
function updateHats(dt) {
  if (!hats.length) return;
  hats.forEach(function (h) {
    if (h.delay > 0) { h.delay -= dt; return; }
    h.g.visible = true;
    if (h.land) return;
    h.vy -= 9.8 * dt;
    h.g.position.x += h.vx * dt; h.g.position.y += h.vy * dt; h.g.position.z += h.vz * dt;
    h.g.rotation.x += h.spin * dt; h.g.rotation.z += h.spin * 0.6 * dt;
    if (h.g.position.y <= 0.03 && Math.abs(h.g.position.z) < HALF_W + 3) { h.g.position.y = 0.03; h.land = true; h.g.rotation.set(0, rand(0, 6), 0); }
    else if (h.g.position.y < -2) h.land = true;
  });
}
function clearHats() { hats.forEach(function (h) { scene.remove(h.g); }); hats = []; }

// ---------- v2.34 STADIUM BLIMP (own idea): an airship with your club's name drifts round above the stadium ----------
var blimp = null;
function buildBlimp() {
  var g = new THREE.Group();
  var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  var cx = cv.getContext('2d');
  cx.fillStyle = '#eceff1'; cx.fillRect(0, 0, 512, 128);
  cx.fillStyle = home && home.def ? '#' + home.def.color.toString(16).padStart(6, '0') : '#e53935'; cx.fillRect(0, 88, 512, 22);
  cx.fillStyle = '#263238'; cx.font = '900 54px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(((home && home.name) || 'HARDY FC').toUpperCase(), 256, 50);
  var tex = new THREE.CanvasTexture(cv);
  var bodyMat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0x000000 });
  var body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), bodyMat);
  body.scale.set(13, 3.6, 3.6); body.rotation.y = Math.PI / 2; g.add(body);
  var fin = new THREE.MeshLambertMaterial({ color: 0x90a4ae });
  [[0, 2.6, 0], [0, -2.6, 0], [2.6, 0, Math.PI / 2], [-2.6, 0, Math.PI / 2]].forEach(function (f) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 3.4), fin);
    m.position.set(f[0], f[1], -11.5); m.rotation.z = f[2]; g.add(m);
  });
  var gond = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 3), new THREE.MeshLambertMaterial({ color: 0x37474f })); gond.position.set(0, -3.9, 1); g.add(gond);
  var light = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff1744 })); light.position.set(0, -4.4, 1); g.add(light);
  scene.add(g);
  blimp = { g: g, a: rand(0, 6), body: bodyMat, light: light, name: home && home.name };
}
function updateBlimp(dt) {
  var on = teams.length && !weather.fog && !weather.storm && !trainingMode;
  if (!blimp) { if (!on) return; buildBlimp(); }
  if (blimp.name !== (home && home.name)) { scene.remove(blimp.g); blimp = null; return; }
  blimp.g.visible = on;
  if (!on) return;
  blimp.a += dt * 0.035;
  var R = 115, x = Math.cos(blimp.a) * R, z = Math.sin(blimp.a) * R * 0.75;
  blimp.g.position.set(x, 62 + Math.sin(blimp.a * 3) * 2, z);
  blimp.g.rotation.y = Math.atan2(-Math.sin(blimp.a) * R, Math.cos(blimp.a) * R * 0.75);   // nose along its path
  blimp.body.emissive.setHex(weather.night ? 0x555555 : 0x000000);
  blimp.light.visible = Math.sin(perf * 4) > 0.3;
}


// ---------- v2.35 SPIDERCAM (like the flying cable camera on TV): a rig on 4 cables follows play; V → SPIDERCAM rides it ----------
var spider = null;
function buildSpider() {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.1), new THREE.MeshLambertMaterial({ color: 0x263238 }));
  g.add(body);
  var lens = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0x111111 })); lens.position.y = -0.4; g.add(lens);
  var tally = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff1744 })); tally.position.set(0.4, 0.1, 0.56); g.add(tally);
  scene.add(g);
  var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3));
  var lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 }));
  lines.frustumCulled = false;
  scene.add(lines);
  spider = { g: g, lines: lines, tally: tally, pos: new THREE.Vector3(0, 16, 0) };
}
var SPIDER_ANCHORS = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(function (c) { return new THREE.Vector3(c[0] * (HALF_L + 9), 31, c[1] * (HALF_W + 13)); });
function spiderCamOn() { return save && save.camera === 5; }
function updateSpider(dt) {
  var on = teams.length && !match.walkout;
  if (!spider) { if (!on) return; buildSpider(); }
  spider.g.visible = spider.lines.visible = on;
  if (!on) return;
  var ad = home ? home.attackDir : 1, ballSide = ball.carrier ? ball.carrier.team.attackDir : ad;
  var tgt = new THREE.Vector3(clamp(ball.pos.x - ballSide * 11, -HALF_L - 4, HALF_L + 4), 14, clamp(ball.pos.z * 0.85 + 5, -HALF_W, HALF_W));
  spider.pos.lerp(tgt, clamp(1.4 * dt, 0, 1));
  spider.g.position.copy(spider.pos);
  spider.g.visible = !spiderCamOn();      // you are inside it
  spider.tally.visible = Math.sin(perf * 5) > 0;
  var a = spider.lines.geometry.attributes.position.array;
  SPIDER_ANCHORS.forEach(function (an, i) {
    a[i * 6] = an.x; a[i * 6 + 1] = an.y; a[i * 6 + 2] = an.z;
    a[i * 6 + 3] = spider.pos.x; a[i * 6 + 4] = spider.pos.y + 0.2; a[i * 6 + 5] = spider.pos.z;
  });
  spider.lines.geometry.attributes.position.needsUpdate = true;
}

// ---------- v2.35 DRINKS BREAK (like real tournaments in the heat): on a heatwave day play stops once each half for water ----------
var bottles = [];
function startDrinks() {
  match.drinks = { t: 0 };
  (match.drinksDone = match.drinksDone || {})[match.half] = true;
  whistle(2);
  beginFreeze(9, 'play', '🥤 DRINKS BREAK', 'It is scorching today — the referee lets everyone take on water. Your players get their legs back.');
  say(pickT(['The referee calls a drinks break — it is boiling out there.', 'Drinks break! The players are grateful for that in this heat.']), 2, 'calm');
  var mat = new THREE.MeshLambertMaterial({ color: 0x4fc3f7, transparent: true, opacity: 0.85 });
  allPlayers().forEach(function (p, i) {
    if (p.sentOff) return;
    var b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), mat);
    scene.add(b); bottles.push({ m: b, p: p, ph: rand(0, 6) });
    p.stamina = Math.min(100, p.stamina + 30);
  });
}
function updateDrinks(dt) {
  if (weather.hot && match.state === 'play' && (match.half === 1 || match.half === 2) && !trainingMode && !penaltyMode && !match.shootout && !match.pk &&
      !(match.drinksDone && match.drinksDone[match.half]) && match.clock > halfLen() * 0.62 && Math.abs(ball.pos.x) < HALF_L - 25) startDrinks();
  if (!bottles.length) return;
  if (match.state !== 'freeze' || !match.drinks) { bottles.forEach(function (b) { scene.remove(b.m); }); bottles = []; match.drinks = null; return; }
  match.drinks.t += dt;
  bottles.forEach(function (b) {
    var p = b.p, f = p.facing || 0, sip = Math.max(0, Math.sin(perf * 1.4 + b.ph));
    var fx = Math.sin(p.mesh.rotation.y), fz = Math.cos(p.mesh.rotation.y);
    b.m.position.set(p.pos.x + fx * 0.18 + fz * 0.12, 1.25 + sip * 0.38, p.pos.z + fz * 0.18 - fx * 0.12);
    b.m.rotation.set(sip * 1.9 * fz, 0, -sip * 1.9 * fx);
  });
}

// ---------- v2.35 RAINBOW (own idea): on a rainy day the rain can stop in the second half — the sun comes out and a rainbow appears ----------
var rainbow = null;
function buildRainbow() {
  var g = new THREE.Group(), cols = [0xff0000, 0xff8800, 0xffee00, 0x33cc33, 0x2299ff, 0x4b0082, 0x9400d3];
  cols.forEach(function (c, i) {
    var m = new THREE.Mesh(new THREE.TorusGeometry(150 - i * 4, 2.2, 6, 80, Math.PI),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, fog: false, depthWrite: false }));
    g.add(m);
  });
  g.position.set(-30, -25, -300); g.rotation.y = 0.25;
  scene.add(g);
  rainbow = g;
}
function updateRainbow() {
  if (weather.rain && !weather.storm && !weather.night && !weather.fog && match.half === 2 && match.state === 'play' && !match.rainStopped &&
      match.clock > halfLen() * (/[?&]rainbow/.test(location.search) ? 0.01 : 0.3) && !trainingMode && (match.rainbowRoll === undefined ? (match.rainbowRoll = Math.random() < 0.5 || /[?&]rainbow/.test(location.search)) : match.rainbowRoll)) {
    match.rainStopped = true;
    weather.rain = false; applyWeather();
    if (!rainbow) buildRainbow();
    say(pickT(['The rain has stopped — and would you look at that! A rainbow over the stadium!', 'The sun breaks through, and there is a beautiful rainbow over the ground!']), 2, 'excited');
    exciteCrowd(0.4);
  }
  if (rainbow) rainbow.visible = !!match.rainStopped && !weather.night;
}

// ---------- v2.36 AWARDS FOR EVERYONE: every club's star players are tracked in every competition ----------
// Real matches count every player on the pitch (both teams). Simulated matches elsewhere give goals and ratings to
// each club's named stars. At the end of the season an AWARDS NIGHT ceremony hands out, for every competition,
// the Golden Boot and the MVP, then the Ballon d'Or (best player in the world) and the Puskás (best goal by anyone).
var AW_ROLE_W = { FW: 3, MF: 1.2, DF: 0.35, GK: 0 };
function awState() {
  if (!save.aw || save.aw.season !== save.season) save.aw = { season: save.season, comps: {}, puskas: [], leagueName: ownDivisionName(), leagueKey: ownDivisionKey() };
  return save.aw;
}
function isUserClub(n) { return n === HARDY_DEF.name || (save.wc && save.wc.squad && home && home.isUser && n === home.name && match.fixture && match.fixture.type === 'wc'); }
function clubStrength(club) { return (NAT_DEFS[club] && NAT_DEFS[club].strength) || strengthOf(club); }
function getStars(club) {
  save.stars = save.stars || {};
  if (!save.stars[club]) {
    var used = {}; save.squad.forEach(function (p) { used[p.name] = 1; });
    var base = clubStrength(club) + 4;
    save.stars[club] = ['FW', 'FW', 'FW', 'MF', 'MF', 'MF', 'DF', 'DF'].map(function (r) {
      var g = genPlayer(r, base, used);
      return { name: g.name, role: r, shoot: g.shoot, ovr: g.ovr, age: g.age };
    });
  }
  return save.stars[club];
}
// in your real matches the opposition's stars wear the shirts, so their goals and ratings count for them
function awApplyStars(squad, club) {
  var taken = {};
  getStars(club).forEach(function (st) {
    var slot = squad.filter(function (p) { return p.role === st.role && !taken[p.id]; })[0];
    if (slot) { taken[slot.id] = 1; slot.name = st.name; }
  });
}
function awAdd(comp, club, name, role, g, r) {
  var A = awState(), C = A.comps[comp] = A.comps[comp] || {};
  var k = club + '|' + name, o = C[k] || (C[k] = { n: name, c: club, r: role, g: 0, a: 0, s: 0 });
  o.g += g; o.a++; o.s += r;
}
function pickScorer(list, wf) {
  var tot = 0; list.forEach(function (x) { tot += wf(x); });
  var r = Math.random() * tot;
  for (var i = 0; i < list.length; i++) { r -= wf(list[i]); if (r <= 0) return list[i]; }
  return list[0];
}
var WONDER = [['a 35-yard screamer', 70], ['an overhead bicycle kick', 85], ['a solo run past five defenders', 80], ['a free kick into the top corner', 62],
  ['a scorpion kick', 92], ['a volley from the edge of the box', 66], ['a chip from the halfway line', 88], ['an outrageous rabona', 78], ['a curler into the far top corner', 60]];
function puskasAdd(q, name, club, desc, comp, vs) {
  var A = awState();
  A.puskas.push({ q: Math.round(q), n: name, c: club, d: desc, comp: comp, vs: vs });
  A.puskas.sort(function (x, y) { return y.q - x.q; });
  if (A.puskas.length > 8) A.puskas.length = 8;
}
function awSimMatch(comp, a, b, ga, gb) {
  if (!comp || isUserClub(a) || isUserClub(b)) return;
  [[a, ga, gb, b], [b, gb, ga, a]].forEach(function (side) {
    var club = side[0], gf = side[1], gaa = side[2], stars = getStars(club);
    var goals = {};
    for (var i = 0; i < gf; i++) {
      if (Math.random() < 0.2) continue;   // scored by someone outside the star list
      var sc = pickScorer(stars, function (x) { return AW_ROLE_W[x.role] * Math.pow((x.shoot || 60) / 70, 2); });
      goals[sc.name] = (goals[sc.name] || 0) + 1;
      if (Math.random() < 0.035) { var w = pick(WONDER); puskasAdd(w[1] + rand(-8, 10), sc.name, club, w[0], comp, side[3]); }
    }
    var res = gf > gaa ? 0.45 : gf === gaa ? 0.1 : -0.3;
    stars.forEach(function (st) {
      var g = goals[st.name] || 0;
      var r = clamp(6.3 + res + g * 0.85 + ((st.ovr || 70) - 75) / 25 + (st.role === 'DF' && gaa === 0 ? 0.4 : 0) + rand(-0.45, 0.45), 4, 10);
      awAdd(comp, club, st.name, st.role, g, r);
    });
  });
}
function awSimFromTable(table, a, b, ga, gb) {
  if (!save.tables) return;
  var comp = table === save.tables[ownDivisionKey()] ? 'league' : (save.cup && save.cup.groupTables && save.cup.groupTables.indexOf(table) >= 0) ? 'cup' : null;
  if (comp) awSimMatch(comp, a, b, ga, gb);
}
// your real match: everyone who played, on both teams
function awRealMatch() {
  var comp = match.fixture && match.fixture.type;
  if (['league', 'cup', 'cwc', 'wc'].indexOf(comp) < 0 || !teams.length) return;
  var gl = {};
  (match.goalLog || []).forEach(function (g) { if (g.name && !g.og) gl[g.team.name + '|' + g.name] = (gl[g.team.name + '|' + g.name] || 0) + 1; });
  allPlayers().forEach(function (p) {
    if (!p.data) return;
    awAdd(comp, p.team.name, p.name, p.role, gl[p.team.name + '|' + p.name] || 0, finalRating(p));
  });
  persist();
}
// the sim button: the extra goals get real scorers too
function simGoalScorers(team, n) {
  for (var i = 0; i < n; i++) {
    var c = team.players.filter(function (p) { return !p.sentOff && p.role !== 'GK'; });
    if (!c.length) return;
    var sc = pickScorer(c, function (p) { return AW_ROLE_W[p.role] * Math.pow((p.data && p.data.shoot || 60) / 70, 2); });
    (match.goalLog = match.goalLog || []).push({ team: team, name: sc.name, og: false, min: 'sim' });
    sc.matchRating = clamp((sc.matchRating || 6) + 0.9, 4, 10);
  }
}
// a real goal: how good was it? (for the Puskás)
var SHOT_TYPE_NAMES = { bike: 'bicycle kick', volley: 'volley', rabona: 'rabona', trivela: 'trivela', knuckle: 'knuckleball', chip: 'chip', finesse: 'curler', panenka: 'Panenka', power: 'rocket', header: 'header' };
var SHOT_TYPE_Q = { bike: 40, volley: 22, rabona: 30, trivela: 20, knuckle: 16, chip: 14, finesse: 8, panenka: 12, power: 8, header: 4 };
function puskasRealGoal(scoringTeam, scorer) {
  if (!scorer || scorer.team !== scoringTeam || !teams.length || trainingMode || penaltyMode || match.shootout || netFriendly()) return;
  var comp = match.fixture && match.fixture.type;
  if (['league', 'cup', 'cwc', 'wc'].indexOf(comp) < 0) return;
  var type = ball.panenka ? 'panenka' : ball.powerShot ? 'power' : ball.headed ? 'header' : (ball.shotType || '');
  var gx = scoringTeam.attackDir * HALF_L;
  var d = ball.kickFromX !== undefined ? dist2d(ball.kickFromX, ball.kickFromZ, gx, 0) : 10;
  var q = d * 1.6 + (SHOT_TYPE_Q[type] || 0) + rand(0, 10);
  var desc = (d >= 18 ? 'a ' + Math.round(d) + '-metre ' : 'a ') + (SHOT_TYPE_NAMES[type] || 'finish');
  puskasAdd(q, scorer.name, scoringTeam.name, desc, comp, otherTeam(scoringTeam).name);
}
var COMP_TITLES = { cup: 'Champions Cup', cwc: 'Club World Cup', wc: 'World Cup' };
function tableChampion(key) {
  var t = save.tables && save.tables[key]; if (!t) return null;
  return Object.keys(t).sort(function (x, y) { var X = t[x], Y = t[y]; return (pts(Y) - pts(X)) || ((Y.GF - Y.GA) - (X.GF - X.GA)) || (Y.GF - X.GF); })[0];
}
function awBoost(club, name) {
  if (club === HARDY_DEF.name) {
    var d = save.squad.filter(function (p) { return p.name === name; })[0];
    if (d) { ['pace', 'shoot', 'pass', 'def', 'phys'].forEach(function (a) { d[a] = Math.min(97, d[a] + 1); }); d.ovr = calcOvr(d); d.value = playerValue(d.ovr); }
  } else if (save.stars && save.stars[club]) {
    var st = save.stars[club].filter(function (p) { return p.name === name; })[0];
    if (st) { st.ovr = Math.min(97, st.ovr + 1); st.shoot = Math.min(97, st.shoot + 1); }
  }
}
function computeAwards() {
  var A = awState(), cards = [], msg = [];
  var champs = { league: tableChampion(A.leagueKey), cup: save.cup && save.cup.winner, cwc: save.cwc && save.cwc.winner, wc: A.comps.wc && save.wc && save.wc.winner };
  function nom(o, stat) { return { name: o.n, club: o.c, stat: stat, you: o.c === HARDY_DEF.name || isUserClub(o.c) }; }
  ['league', 'cup', 'cwc', 'wc'].forEach(function (comp) {
    var C = A.comps[comp]; if (!C) return;
    var list = Object.keys(C).map(function (k) { return C[k]; });
    var title = comp === 'league' ? A.leagueName : COMP_TITLES[comp];
    var boot = list.filter(function (o) { return o.g > 0; }).sort(function (x, y) { return (y.g - x.g) || (x.a - y.a) || (y.s / y.a - x.s / x.a); }).slice(0, 3);
    if (boot.length) {
      cards.push({ title: '👟 GOLDEN BOOT', sub: title, noms: boot.map(function (o) { return nom(o, o.g + ' goal' + (o.g === 1 ? '' : 's') + ' in ' + o.a + ' game' + (o.a === 1 ? '' : 's')); }) });
      msg.push('👟 ' + title + ': ' + boot[0].n);
    }
    var minA = comp === 'league' ? 5 : 2;
    var pool = list.filter(function (o) { return o.a >= minA; }); if (!pool.length) pool = list;
    var mvp = pool.sort(function (x, y) { return (y.s / y.a + y.g * 0.03) - (x.s / x.a + x.g * 0.03); }).slice(0, 3);
    if (mvp.length) {
      cards.push({ title: '⭐ MVP', sub: title, noms: mvp.map(function (o) { return nom(o, 'average rating ' + (o.s / o.a).toFixed(1) + ' · ' + o.g + ' goal' + (o.g === 1 ? '' : 's')); }) });
      awBoost(mvp[0].c, mvp[0].n);
      msg.push('⭐ ' + title + ' MVP: ' + mvp[0].n);
    }
  });
  // Ballon d'Or: the whole season in every competition, plus trophies won
  var all = {};
  Object.keys(A.comps).forEach(function (comp) {
    var C = A.comps[comp];
    Object.keys(C).forEach(function (k) {
      var o = C[k], t = all[k] || (all[k] = { n: o.n, c: o.c, g: 0, a: 0, s: 0, tr: [] });
      t.g += o.g; t.a += o.a; t.s += o.s;
      if (champs[comp] && champs[comp] === o.c && t.tr.indexOf(comp) < 0) t.tr.push(comp);
    });
  });
  var TB = { league: 6, cup: 8, cwc: 6, wc: 10 };
  var bl = Object.keys(all).map(function (k) { return all[k]; }).filter(function (o) { return o.a >= 5; });
  bl.forEach(function (o) { o.score = o.g * 1.5 + (o.s / o.a - 6.2) * o.a * 1.1 + o.tr.reduce(function (s, c) { return s + TB[c]; }, 0); });
  bl.sort(function (x, y) { return y.score - x.score; });
  if (bl.length) {
    cards.push({ title: "🏆 BALLON D'OR", sub: 'Best player in the world — season ' + A.season, noms: bl.slice(0, 3).map(function (o) {
      return nom(o, o.g + ' goals · rating ' + (o.s / o.a).toFixed(1) + (o.tr.length ? ' · won ' + o.tr.map(function (c) { return c === 'league' ? A.leagueName : COMP_TITLES[c]; }).join(', ') : ''));
    }) });
    awBoost(bl[0].c, bl[0].n);
    msg.push("🏆 Ballon d'Or: " + bl[0].n + ' (' + bl[0].c + ')');
  }
  if (A.puskas.length) {
    cards.push({ title: '⚽ PUSKÁS AWARD', sub: 'Best goal of the season — any team, any competition', noms: A.puskas.slice(0, 3).map(function (p) {
      return { name: p.n, club: p.c, stat: p.d + ' vs ' + p.vs + ' (' + (p.comp === 'league' ? A.leagueName : COMP_TITLES[p.comp]) + ')', you: p.c === HARDY_DEF.name };
    }) });
    msg.push('⚽ Puskás: ' + A.puskas[0].n);
  }
  save.awardsHist = save.awardsHist || [];
  save.awardsHist.push({ season: A.season, list: cards.map(function (c) { return { t: c.title, s: c.sub, n: c.noms[0].name, c: c.noms[0].club }; }) });
  if (save.awardsHist.length > 20) save.awardsHist.shift();
  return { season: A.season, cards: cards, msg: msg.length ? '  ' + msg.join('.  ') + '.' : '' };
}
// ---- the ceremony ----
var awNight = null;
function startAwardsNight(res) {
  if (!res || !res.cards.length) return;
  var ov = document.createElement('div'); ov.id = 'awards-night';
  ov.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 0%,rgba(255,213,79,.3),rgba(8,10,22,0) 60%),#080a16;font-family:system-ui,sans-serif;color:#fff;overflow:hidden';
  var st = document.createElement('style');
  st.textContent = '#awards-night .an-card{width:min(560px,92vw);text-align:center}#awards-night h1{font:900 clamp(26px,6vw,44px) system-ui;margin:0;color:#ffd54f;letter-spacing:2px;text-shadow:0 0 24px rgba(255,213,79,.6)}' +
    '#awards-night .an-sub{color:#b0bec5;font-weight:700;margin:4px 0 18px}#awards-night .an-nom{display:flex;justify-content:space-between;gap:10px;align-items:center;background:rgba(255,255,255,.07);border-radius:12px;padding:10px 14px;margin:8px 0;transition:all .5s;text-align:left}' +
    '#awards-night .an-nom b{font-size:18px}#awards-night .an-nom small{color:#90a4ae;display:block}#awards-night .an-nom.win{background:linear-gradient(90deg,#ffd54f,#ffb300);color:#1a1300;transform:scale(1.06);box-shadow:0 0 30px rgba(255,213,79,.7)}#awards-night .an-nom.win small{color:#4e3b00}' +
    '#awards-night .an-nom.lose{opacity:.35}#awards-night .an-you{background:#1e88e5;color:#fff;border-radius:6px;padding:1px 6px;font-size:11px;margin-left:6px}#awards-night .an-btns{margin-top:18px;display:flex;gap:10px;justify-content:center}' +
    '#awards-night button{font:800 15px system-ui;border:0;border-radius:10px;padding:10px 18px;cursor:pointer;background:#ffd54f;color:#1a1300}#awards-night button.ghost{background:rgba(255,255,255,.12);color:#fff}' +
    '#awards-night .an-drum{color:#ffd54f;font-weight:800;height:22px}#awards-night .an-conf{position:absolute;top:-30px;font-size:22px;animation:anfall linear forwards}@keyframes anfall{to{transform:translateY(110vh) rotate(540deg)}}';
  ov.appendChild(st);
  var card = document.createElement('div'); card.className = 'an-card'; ov.appendChild(card);
  document.body.appendChild(ov);
  awNight = { ov: ov, card: card, res: res, i: -1, revealed: false, timer: null };
  card.innerHTML = '<h1>🏆 AWARDS NIGHT</h1><div class="an-sub">Season ' + res.season + ' — the best players from every club and every competition</div>' +
    '<div class="an-btns"><button id="an-next">Start ▶</button><button class="ghost" id="an-skip">Skip</button></div>';
  bindAwButtons();
  crowdReact('applause', 0.8);
}
function bindAwButtons() {
  var n = document.getElementById('an-next'), k = document.getElementById('an-skip');
  if (n) n.onclick = awNext;
  if (k) k.onclick = endAwardsNight;
}
function awNext() {
  if (!awNight) return;
  var A = awNight;
  if (A.i >= 0 && !A.revealed) { awReveal(); return; }
  A.i++;
  if (A.i >= A.res.cards.length) { endAwardsNight(); return; }
  var c = A.res.cards[A.i]; A.revealed = false;
  var noms = c.noms.slice().sort(function () { return Math.random() - 0.5; });   // nominees in random order — no spoilers
  A.order = noms;
  A.card.innerHTML = '<h1>' + c.title + '</h1><div class="an-sub">' + c.sub + '</div>' +
    noms.map(function (o, i) { return '<div class="an-nom" data-i="' + i + '"><div><b>' + o.name + '</b>' + (o.you ? '<span class="an-you">YOUR CLUB</span>' : '') + '<small>' + o.club + '</small></div><small style="text-align:right;max-width:55%">' + o.stat + '</small></div>'; }).join('') +
    '<div class="an-drum">' + (noms.length > 1 ? 'The nominees are…' : '') + '</div>' +
    '<div class="an-btns"><button id="an-next">Reveal the winner ▶</button><button class="ghost" id="an-skip">Skip ceremony</button></div>';
  bindAwButtons();
  clearTimeout(A.timer);
  A.timer = setTimeout(function () { var d = A.card.querySelector('.an-drum'); if (d && !A.revealed) d.textContent = 'And the winner is…'; drumroll(); }, 1200);
  A.timer2 = setTimeout(function () { if (awNight === A && !A.revealed) awReveal(); }, 3600);
}
function drumroll() {
  if (!AC) return;
  for (var i = 0; i < 16; i++) {
    var t0 = AC.currentTime + i * 0.07, n = AC.createBufferSource(), buf = AC.createBuffer(1, 2200, AC.sampleRate), d = buf.getChannelData(0);
    for (var j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.exp(-j / 400);
    n.buffer = buf; var g = AC.createGain(); g.gain.value = 0.05 + i * 0.006; n.connect(g); g.connect(AC.destination); n.start(t0);
  }
}
function awReveal() {
  var A = awNight; if (!A || A.revealed) return;
  A.revealed = true; clearTimeout(A.timer2);
  var c = A.res.cards[A.i], win = c.noms[0];
  A.card.querySelectorAll('.an-nom').forEach(function (el2, i) { el2.classList.add(A.order[i] === win ? 'win' : 'lose'); });
  var d = A.card.querySelector('.an-drum'); if (d) d.textContent = '🎉 ' + win.name + ' (' + win.club + ')!' + (win.you ? ' — one of yours!' : '');
  var b = document.getElementById('an-next'); if (b) b.textContent = A.i + 1 < A.res.cards.length ? 'Next award ▶' : 'Finish ▶';
  crowdReact('cheer', 1); levelUpSound();
  for (var i = 0; i < 40; i++) {
    var f = document.createElement('div'); f.className = 'an-conf'; f.textContent = pick(['✨', '🎉', '⭐', '🟡', '🎊']);
    f.style.left = rand(0, 100) + 'vw'; f.style.animationDuration = rand(2.2, 4.5) + 's'; f.style.animationDelay = rand(0, 0.8) + 's';
    A.ov.appendChild(f); (function (ff) { setTimeout(function () { ff.remove(); }, 5600); })(f);
  }
}
function endAwardsNight() {
  if (!awNight) return;
  clearTimeout(awNight.timer); clearTimeout(awNight.timer2);
  awNight.ov.remove(); awNight = null;
}
window.addEventListener('keydown', function (e) {
  if (!awNight) return;
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') awNext();
  else if (e.code === 'Escape') endAwardsNight();
  e.stopImmediatePropagation(); e.preventDefault();
}, true);
// shot types for the Puskás
(function () {
  var _acro = acroShot; acroShot = function (p, hz, kind) { var r = _acro.apply(null, arguments); ball.shotType = kind === 'bike' ? 'bike' : 'volley'; return r; };
  var _kn = knuckleShot; knuckleShot = function () { var r = _kn.apply(null, arguments); ball.shotType = 'knuckle'; return r; };
  var _tr = trivelaShot; trivelaShot = function () { var r = _tr.apply(null, arguments); ball.shotType = 'trivela'; return r; };
  var _ra = rabona; rabona = function () { var r = _ra.apply(null, arguments); ball.shotType = 'rabona'; return r; };
  var _ch = chipShot; chipShot = function () { var r = _ch.apply(null, arguments); ball.shotType = 'chip'; return r; };
  var _fi = doFinesseShot; doFinesseShot = function () { var r = _fi.apply(null, arguments); if (!ball.shotType) ball.shotType = 'finesse'; return r; };
})();

// ---------- v2.37 ONLINE: play a friend — versus (your club v theirs) or on the same team (one player each) — with voice + text chat ----------
// The host's game runs the match and streams the picture + sound straight to the friend (WebRTC); the friend's buttons come back
// and drive "their" player through the same updateUser() as yours (withGuest swaps the input state). hardywu.com only passes the
// room code and the hello messages (/api/fifa/...). Online matches are friendlies: nothing goes into either career.
function UT() { return CTXT || home; }
function netFriendly() { return !!(match.fixture && match.fixture.type === 'friendly'); }
function pById(team, id) { if (!team || id == null) return null; for (var i = 0; i < team.players.length; i++) { var q = team.players[i]; if (q.data && q.data.id === id && !q.sentOff && q.role !== 'GK') return q; } return null; }
function hostLockP() { if (!home || !save) return null; return pById(home, NET.on && NET.mode === 'coop' ? NET.hostPick : (NET.on ? null : save.lockId)); }
function guestLockP() { return GUEST && NET.mode === 'coop' ? pById(home, NET.guestPick) : null; }
function isHuman(p) { return !!p && (p === controlledPlayer || (GUEST && p === GUEST.cp)); }
function humanKeys(p) { return (GUEST && p === GUEST.cp && p !== controlledPlayer) ? GUEST.keys : keys; }
function humanTeam(t) { return !!t && (t === home || (GUEST && GUEST.team === t)); }
function teamSwitching(t) { return (t === home && !hostLockP()) || (!!GUEST && GUEST.team === t && !guestLockP()); }
function humanTake(t, p) { return humanTeam(t) && (teamSwitching(t) || p === hostLockP() || p === guestLockP()); }
function newGuest() {
  return { team: null, keys: {}, jp: {}, cp: null, chargingP: null, shotCharge: 0, shotKind: 'power', passCharging: null, passCharge: 0,
    touchDir: new THREE.Vector3(), touchDirActive: false, flash: '', flashCol: '', flashT: 0 };
}
function withGuest(fn) {
  var G = GUEST;
  var s = [keys, justPressed, controlledPlayer, chargingP, shotCharge, shotKind, passCharging, passCharge, touchDir, touchDirActive];
  keys = G.keys; justPressed = G.jp; controlledPlayer = G.cp; chargingP = G.chargingP; shotCharge = G.shotCharge; shotKind = G.shotKind;
  passCharging = G.passCharging; passCharge = G.passCharge; touchDir = G.touchDir; touchDirActive = G.touchDirActive; CTXT = G.team;
  try { fn(); } catch (e) { console.warn('[online] guest update', e); }
  G.cp = controlledPlayer; G.chargingP = chargingP; G.shotCharge = shotCharge; G.shotKind = shotKind; G.passCharging = passCharging; G.passCharge = passCharge;
  keys = s[0]; justPressed = s[1]; controlledPlayer = s[2]; chargingP = s[3]; shotCharge = s[4]; shotKind = s[5];
  passCharging = s[6]; passCharge = s[7]; touchDir = s[8]; touchDirActive = s[9]; CTXT = null;
}
function netGuestSetup() {           // a new match: fresh player objects, so the friend's player is picked again
  if (!GUEST) return;
  GUEST.team = NET.mode === 'vs' ? away : home;
  GUEST.cp = null; GUEST.chargingP = null; GUEST.passCharging = null; GUEST.shotCharge = 0; GUEST.passCharge = 0;
}
// the friend's player: a blue ring and arrow, and their own little power bar
var ring2 = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 24),
  new THREE.MeshBasicMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
ring2.rotation.x = -Math.PI / 2; ring2.visible = false; scene.add(ring2);
var marker2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), new THREE.MeshBasicMaterial({ color: 0x29b6f6 }));
marker2.rotation.x = Math.PI; marker2.visible = false; scene.add(marker2);
function netFrameHost(dt) {
  var g = GUEST && GUEST.cp && GUEST.cp.mesh && GUEST.cp.mesh.parent && match.state !== 'fulltime' ? GUEST.cp : null;
  ring2.visible = marker2.visible = !!g;
  if (g) { ring2.position.set(g.pos.x, 0.035, g.pos.z); marker2.position.set(g.pos.x, 2.15 + Math.sin(perf * 4 + 1) * 0.06, g.pos.z); }
  var bar = document.getElementById('p2bar');
  if (GUEST && !bar) {
    bar = document.createElement('div'); bar.id = 'p2bar';
    bar.style.cssText = 'position:absolute;right:22px;bottom:50px;min-width:190px;padding:7px 12px;border-radius:8px;background:linear-gradient(135deg,rgba(10,14,24,.9),rgba(20,28,46,.9));border-left:4px solid #29b6f6;color:#fff;font:700 13px system-ui;pointer-events:none;z-index:20';
    bar.innerHTML = '<div class="p2n"></div><div style="height:6px;background:rgba(255,255,255,.15);border-radius:3px;margin-top:5px;overflow:hidden"><div class="p2p" style="height:100%;width:0;background:#ffd54f"></div></div><div class="p2f" style="font-size:11px;margin-top:3px;min-height:13px"></div>';
    var hud0 = document.getElementById('hud'); if (hud0) hud0.appendChild(bar);
  }
  if (bar && !GUEST) { bar.remove(); return; }
  if (!bar) return;
  var nm = '🔵 ' + (NET.peer || 'Friend') + (g ? ' · ' + g.name : '');
  var v = GUEST.chargingP ? GUEST.shotCharge : GUEST.passCharging ? GUEST.passCharge : 0;
  if (GUEST.flashT > 0) GUEST.flashT -= dt;
  var f = GUEST.flashT > 0 ? GUEST.flash : '';
  var q1 = bar.querySelector('.p2n'), q2 = bar.querySelector('.p2p'), q3 = bar.querySelector('.p2f');
  if (q1.textContent !== nm) q1.textContent = nm;
  var w = Math.round(v * 100) + '%'; if (q2.style.width !== w) q2.style.width = w;
  if (q3.textContent !== f) { q3.textContent = f; q3.style.color = GUEST.flashCol || '#fff'; }
}

// ---- game sound into the stream: everything the game plays goes through one master gain
function netWrapAC(ctx) {
  try {
    var master = ctx.createGain(); master.connect(ctx.destination);
    Object.defineProperty(ctx, 'destination', { value: master, configurable: true });
    NET.master = master;
  } catch (e) { console.warn('[online] sound tap', e); }
}

// ---- server calls (room code + hello messages only)
function netApi(path, body) {
  return fetch('/api/fifa/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body || {}) })
    .then(function (r) { return r.json().catch(function () { return { error: 'The server did not answer properly.' }; }).then(function (j) { j.status = r.status; return j; }); });
}
function netSendSig(msg) { return netApi(NET.code + '/send', { token: NET.token, msg: msg }); }
var ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
function netWaitIce(pc) {
  return new Promise(function (res) {
    if (pc.iceGatheringState === 'complete') return res();
    var t = setTimeout(res, 3500);
    pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
  });
}
function netPollLoop() {
  clearTimeout(NET.pollT);
  if (!NET.on) return;
  netApi(NET.code + '/poll', { token: NET.token }).then(function (j) {
    if (!NET.on) return;
    if (j.error) { if (j.status === 410 || j.status === 403) { netEnd(j.error); return; } }
    (j.msgs || []).forEach(netSig);
    if (NET.role === 'host' && !j.other && NET.peer && !NET.live) { NET.peer = ''; netUi(); }
    NET.pollT = setTimeout(netPollLoop, NET.live ? 5000 : 1000);
  }).catch(function () { NET.pollT = setTimeout(netPollLoop, 3000); });
}
function netSig(m) {
  if (m.k === 'joined' && NET.role === 'host') { NET.peer = m.name; netStartHostPc(); netUi(); }
  else if (m.k === 'offer' && NET.role === 'guest') netAnswer(m.sdp);
  else if (m.k === 'answer' && NET.role === 'host' && NET.pc) NET.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).then(netFlushIce).catch(function (e) { console.warn(e); });
  else if (m.k === 'ice' && NET.pc && m.c) { NET.iceQ.push(m.c); if (NET.pc.remoteDescription) netFlushIce(); }
  else if (m.k === 'bye' && NET.role === 'host') { netChat('', '👋 ' + (NET.peer || 'Your friend') + ' left.'); netDropGuest(); }
}
function netFlushIce() {
  var q = NET.iceQ || []; NET.iceQ = [];
  q.forEach(function (c) { if (NET.pc) NET.pc.addIceCandidate(c).catch(function () {}); });
}
function netCreate(mode) {
  startAudio();
  NET.mode = mode;
  netApi('create', { mode: mode }).then(function (j) {
    if (j.error) { netUi(j.error); return; }
    Object.assign(NET, { on: true, role: 'host', code: j.code, token: j.token, name: j.name, peer: '', live: false });
    if (mode === 'coop' && !NET.hostPick) { var b = bestOf(home, ['FW', 'MF']); NET.hostPick = b && b.data.id; }
    netUi(); netPollLoop();
  }).catch(function () { netUi('Could not reach hardywu.com — check the internet.'); });
}
function bestOf(team, roles) {
  var c = (team ? team.players : []).filter(function (p) { return roles.indexOf(p.role) >= 0 && !p.sentOff; });
  c.sort(function (a, b) { return (b.data.ovr || 0) - (a.data.ovr || 0); });
  return c[0] || null;
}
function netJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (code.length < 4) { netUi('Type the 4-letter room code from your friend.'); return; }
  startAudio();
  netApi('join/' + code, {}).then(function (j) {
    if (j.error) { netUi(j.error); return; }
    Object.assign(NET, { on: true, role: 'guest', code: j.code, token: j.token, name: j.name, peer: j.host, mode: j.mode, live: false });
    netUi(); netPollLoop();
    NET.connT = setTimeout(function () { if (!NET.live && NET.on) netUi('Still connecting… If this takes more than a minute, your networks may block direct games (school Wi-Fi or phone data often do). Try both on home Wi-Fi.'); }, 20000);
  }).catch(function () { netUi('Could not reach hardywu.com — check the internet.'); });
}
function netPcCommon(pc) {
  NET.sentDesc = false; NET.iceQ = [];
  pc.addEventListener('icecandidate', function (e) {     // late connection routes follow the offer / answer
    if (!e.candidate || !NET.sentDesc || NET.pc !== pc) return;
    netSendSig({ k: 'ice', c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
  });
  pc.addEventListener('connectionstatechange', function () {
    var s = pc.connectionState;
    if (s === 'connected') { NET.live = true; clearTimeout(NET.connT); netUi(); }
    if ((s === 'failed' || s === 'closed') && NET.pc === pc) {
      if (NET.role === 'guest') netEnd('The connection to ' + (NET.peer || 'the host') + ' dropped.');
      else { netChat('', '⚠ Lost ' + (NET.peer || 'your friend') + '.'); netDropGuest(); }
    }
  });
  pc.addEventListener('track', function (e) {
    var tr = pc.getTransceivers(), i = tr.indexOf(e.transceiver);
    if (i === 2 || (NET.role === 'host' && e.track.kind === 'audio')) {          // the friend's microphone
      var a = document.getElementById('net-voice');
      if (!a) { a = document.createElement('audio'); a.id = 'net-voice'; a.autoplay = true; document.body.appendChild(a); }
      a.srcObject = new MediaStream([e.track]); a.play().catch(function (er) { if (er && er.name === 'NotAllowedError') netNeedTap(); });
    } else if (NET.role === 'guest') {
      NET.inStream = NET.inStream || new MediaStream();
      NET.inStream.addTrack(e.track);
      var v = netVideo(); if (v.srcObject !== NET.inStream) v.srcObject = NET.inStream;
      v.play().then(function () { NET.played = true; }).catch(function (er) { if (er && er.name === 'NotAllowedError') netNeedTap(); });
    }
  });
}
function netNeedTap() {
  var b = document.getElementById('net-tap'); if (b) return;
  b = document.createElement('button'); b.id = 'net-tap'; b.textContent = '🔊 Tap to hear the game';
  b.onclick = function () { b.remove(); var v = document.getElementById('net-video'); if (v) v.play().catch(function () {}); var a = document.getElementById('net-voice'); if (a) a.play().catch(function () {}); };
  document.getElementById('net-ui').appendChild(b);
}
function netStartHostPc() {
  if (NET.pc) { try { NET.pc.close(); } catch (e) {} }
  var pc = NET.pc = new RTCPeerConnection({ iceServers: ICE });
  netPcCommon(pc);
  // 0 = the pitch (video), 1 = the game's sound, 2 = microphones both ways
  var vs = renderer.domElement.captureStream(30);
  var vt = vs.getVideoTracks()[0];
  try { vt.contentHint = 'motion'; } catch (e) {}
  var vtr = pc.addTransceiver(vt, { direction: 'sendonly', streams: [vs] });
  startAudio();
  if (AC && !NET.aOut) { NET.aOut = AC.createMediaStreamDestination(); if (NET.master) NET.master.connect(NET.aOut); }
  var at = NET.aOut && NET.aOut.stream.getAudioTracks()[0];
  if (at) pc.addTransceiver(at, { direction: 'sendonly' }); else pc.addTransceiver('audio', { direction: 'sendonly' });
  var mtr = pc.addTransceiver('audio', { direction: 'sendrecv' });
  if (NET.mic) mtr.sender.replaceTrack(NET.mic.getAudioTracks()[0]);
  var dc = pc.createDataChannel('game', { ordered: true });
  netDc(dc);
  pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () { return netWaitIce(pc); }).then(function () {
    netSendSig({ k: 'offer', sdp: pc.localDescription.sdp }); NET.sentDesc = true;
    // keep the picture sharp but light: at most ~1280 wide, 3 Mbit/s
    var p = vtr.sender.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
    p.encodings[0].maxBitrate = 3000000; p.encodings[0].scaleResolutionDownBy = Math.max(1, renderer.domElement.width / 1280);
    p.degradationPreference = 'maintain-framerate';
    vtr.sender.setParameters(p).catch(function () {});
  }).catch(function (e) { netUi('Could not start the room: ' + e.message); });
}
function netAnswer(sdp) {
  if (NET.pc) { try { NET.pc.close(); } catch (e) {} }
  var pc = NET.pc = new RTCPeerConnection({ iceServers: ICE });
  netPcCommon(pc);
  pc.addEventListener('datachannel', function (e) { netDc(e.channel); });
  pc.setRemoteDescription({ type: 'offer', sdp: sdp }).then(function () {
    netFlushIce();
    var tr = pc.getTransceivers();
    if (tr[2]) { tr[2].direction = 'sendrecv'; if (NET.mic) tr[2].sender.replaceTrack(NET.mic.getAudioTracks()[0]); }
    return pc.createAnswer();
  }).then(function (a) { return pc.setLocalDescription(a); }).then(function () { return netWaitIce(pc); }).then(function () {
    netSendSig({ k: 'answer', sdp: pc.localDescription.sdp }); NET.sentDesc = true;
  }).catch(function (e) { netUi('Could not connect: ' + e.message); });
}
function netDc(dc) {
  NET.dc = dc;
  dc.onopen = function () {
    NET.live = true; clearTimeout(NET.connT);
    if (NET.role === 'guest') {
      netSend({ t: 'hello', club: netMyClub() });
      netStartView();
    } else {
      GUEST = newGuest(); NET.hudSent = {}; NET.vp = '';
      netChat('', '🟢 ' + (NET.peer || 'Your friend') + ' is connected' + (NET.mode === 'coop' ? ' — you are on the same team.' : ' — press Kick off when you are ready.'));
      netSendRoster();
    }
    netUi();
  };
  dc.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } netMsg(m); };
  dc.onclose = function () { if (NET.dc === dc && NET.on) { if (NET.role === 'guest') netEnd('The game connection closed.'); else netDropGuest(); } };
}
function netSend(m) { if (NET.dc && NET.dc.readyState === 'open') { try { NET.dc.send(JSON.stringify(m)); } catch (e) {} } }
function netMyClub() {
  return { name: save.teamName || HARDY_DEF.name, short: save.teamShort || HARDY_DEF.short, color: save.kitColor || HARDY_DEF.color,
    formation: save.formation || '4-3-3', squad: (save.squad || []).slice(0, 30) };
}
function netSendRoster() {
  if (!home) return;
  NET.roster = home.players.filter(function (p) { return p.role !== 'GK' && !p.sentOff; })
    .map(function (p) { return { id: p.data.id, name: p.name, num: p.num, role: slotLabel(p.slot), ovr: p.data.ovr }; });
  netSend({ t: 'roster', mode: NET.mode, list: NET.roster, host: NET.hostPick, guest: NET.guestPick });
}
function netMsg(m) {
  if (m.t === 'chat') { netChat(NET.peer || 'Friend', String(m.text || '').slice(0, 140)); return; }
  if (NET.role === 'host') {
    if (m.t === 'in' && GUEST) {
      var k = {}; (m.k ? String(m.k).split(',') : []).forEach(function (c) { if (c) k[c] = true; });
      (m.j ? String(m.j).split(',') : []).forEach(function (c) { if (c) GUEST.jp[c] = true; });
      GUEST.keys = k;
      GUEST.touchDirActive = !!m.d;
      if (m.d) GUEST.touchDir.set(+m.d[0] || 0, 0, +m.d[1] || 0);
    } else if (m.t === 'hello') {
      NET.guestClub = m.club && typeof m.club === 'object' ? m.club : null;
      netUi();
    } else if (m.t === 'pick' && NET.mode === 'coop') {
      if (m.id !== NET.hostPick) NET.guestPick = m.id;
      netSendRoster(); netUi();
    }
  } else {
    if (m.t === 'hud') netApplyHud(m.u);
    else if (m.t === 'mm') netApplyMinimap(m.u);
    else if (m.t === 'vp') { NET.hostVp = [m.w, m.h]; netFitView(); }
    else if (m.t === 'roster') { NET.roster = m.list; NET.mode = m.mode; NET.hostPick = m.host; NET.guestPick = m.guest; netUi(); }
    else if (m.t === 'info') netUi(m.text);
    else if (m.t === 'kick') { NET.msg = ''; toggleNetPanel(false); var tp = document.getElementById('net-tap'); if (tp && NET.played) tp.remove(); if (m.intro) netShowIntro(m.intro, 'guest'); }
    else if (m.t === 'introEnd') { NET.intro = 0; var ni = document.getElementById('net-intro'); if (ni) ni.remove(); }
  }
}
function netDropGuest() {
  GUEST = null; NET.live = false; NET.peer = ''; NET.guestPick = null; NET.dc = null;
  if (NET.pc) { try { NET.pc.close(); } catch (e) {} NET.pc = null; }
  NET.friendly = false;
  ring2.visible = marker2.visible = false;
  netUi();
}
function netEnd(why) {
  var wasGuest = NET.role === 'guest';
  if (NET.on) { try { navigator.sendBeacon('/api/fifa/' + NET.code + '/leave', new Blob([JSON.stringify({ token: NET.token })], { type: 'application/json' })); } catch (e) {} }
  clearTimeout(NET.pollT); clearTimeout(NET.connT);
  if (NET.pc) { try { NET.pc.close(); } catch (e) {} }
  if (NET.mic) NET.mic.getTracks().forEach(function (t) { t.stop(); });
  Object.assign(NET, { on: false, role: null, code: '', token: '', peer: '', pc: null, dc: null, live: false, friendly: false, mic: null, micOn: false, guestPick: null });
  GUEST = null; ring2.visible = marker2.visible = false;
  if (wasGuest) {                     // your own game was paused underneath: start it fresh
    try { sessionStorage.setItem('fsNetMsg', why || ''); } catch (e) {}
    location.href = location.pathname + location.search.replace(/[?&]join=[^&]*/, '').replace(/^&/, '?');
    return;
  }
  netUi(why || '');
}
addEventListener('pagehide', function () { if (NET.on) { try { navigator.sendBeacon('/api/fifa/' + NET.code + '/leave', new Blob([JSON.stringify({ token: NET.token })], { type: 'application/json' })); } catch (e) {} } });

// ---- the host starts the online match (a friendly that nothing records)
function netKickOff() {
  if (NET.role !== 'host' || !GUEST) return;
  if (NET.mode === 'vs' && !NET.guestClub) { netUi('Waiting for your friend\'s club to arrive…'); return; }
  if (NET.mode === 'coop' && !NET.guestPick) { var b = home.players.filter(function (p) { return p.role !== 'GK' && p.data.id !== NET.hostPick; }); b.sort(function (a, c) { return c.data.ovr - a.data.ovr; }); NET.guestPick = b[0] && b[0].data.id; }
  NET.friendly = true;
  if (menuOpen) closeMenu();
  if (match.paused) togglePause();
  toggleNetPanel(false);
  startNextMatch();
  netGuestSetup();
  var pn = function (id) { var p = pById(home, id); return p ? p.name : ''; };
  var info = { mode: NET.mode, home: netClubInfo(home), away: netClubInfo(away), hp: pn(NET.hostPick), gp: pn(NET.guestPick) };
  netSend({ t: 'kick', intro: info });
  netShowIntro(info, 'host');
}
// ---- 2026-12-14 the matchup screen (both badges, VS) that both players see before an online match
function netClubInfo(t) { return { name: t.name, short: t.short || t.def.short, color: t.def.color }; }
var NET_INTRO_SECS = 6;
function netShowIntro(info, side) {
  if (!document.getElementById('net-intro-css')) {
    var st = document.createElement('style'); st.id = 'net-intro-css';
    st.textContent = '#net-intro{position:fixed;inset:0;z-index:150;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2.6vh;padding:16px 6vw;box-sizing:border-box;color:#fff;text-align:left;cursor:pointer;' +
      'background:linear-gradient(92deg,#030913 0%,#060f20fa 30%,#041125f2 55%,#051125e0);font-family:system-ui,sans-serif}' +
      '#net-intro .ni-top{color:#ffda83;font:900 12px system-ui;letter-spacing:.32em;border-bottom:2px solid #268bff;padding-bottom:8px}' +
      '#net-intro .ni-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:min(760px,88vw);font:italic 950 clamp(20px,3.4vw,52px)/1.02 system-ui;letter-spacing:-.04em;text-align:center}' +
      '#net-intro .ni-club{display:grid;justify-items:center;gap:2vh;text-wrap:balance}' +
      '#net-intro .ni-club img{width:clamp(70px,min(19vh,20vw),160px);filter:drop-shadow(0 6px 7px #020b1a70);animation:niPop .6s ease-out both}' +
      '#net-intro .ni-club:last-child img{animation-delay:.25s}' +
      '#net-intro .ni-vs{font:italic 900 clamp(18px,2.2vw,32px) system-ui;color:#ffc967;margin:0 3vw}' +
      '#net-intro .ni-sub{font:750 clamp(13px,1.3vw,18px) system-ui;max-width:min(760px,88vw)}' +
      '#net-intro .ni-who{font:500 clamp(12px,1.15vw,17px) system-ui;color:#b2c4d9;max-width:min(760px,88vw);line-height:1.6}' +
      '#net-intro .ni-who b{color:#fff}#net-intro .ni-who .y{color:#ffd54f}#net-intro .ni-who .bl{color:#64b5f6}' +
      '#net-intro .ni-go{font:850 15px system-ui;letter-spacing:.05em;background:#1264ed;padding:12px 22px;border-radius:5px}' +
      '@keyframes niPop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}' +
      '@media(max-aspect-ratio:4/5){#net-intro{align-items:center;text-align:center}}';
    document.head.appendChild(st);
  }
  var old = document.getElementById('net-intro'); if (old) old.remove();
  var so = el.startOverlay; if (so && so.style.display !== 'none') { so.style.display = 'none'; document.body.classList.remove('fixture'); }
  var esc = function (s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var club = function (c) {
    var url = ''; try { url = clubArt({ name: c.name, short: c.short, color: c.color }).url; } catch (e) {}
    return '<div class="ni-club"><img alt="' + esc(c.short) + '" src="' + url + '"><span>' + esc(String(c.name).toUpperCase()) + '</span></div>';
  };
  var friend = esc(NET.peer || 'Your friend'), mine = side === 'host' ? info.home : info.away, theirs = side === 'host' ? info.away : info.home;
  var who = info.mode === 'vs'
    ? '<span class="y">●</span> You play for <b>' + esc(mine.name) + '</b> &nbsp;·&nbsp; <span class="bl">●</span> ' + friend + ' plays for <b>' + esc(theirs.name) + '</b>'
    : '<span class="y">●</span> You are <b>' + esc(side === 'host' ? info.hp || 'your player' : info.gp || 'your player') + '</b> &nbsp;·&nbsp; <span class="bl">●</span> ' + friend + ' is <b>' +
      esc(side === 'host' ? info.gp || 'their player' : info.hp || 'their player') + '</b><br>Together for <b>' + esc(info.home.name) + '</b> — the computer plays the rest of the team';
  var d = document.createElement('div'); d.id = 'net-intro';
  d.innerHTML = '<div class="ni-top">ONLINE FRIENDLY &nbsp; / &nbsp; ' + (info.mode === 'vs' ? 'VERSUS' : 'SAME TEAM') + '</div>' +
    '<div class="ni-row">' + club(info.home) + '<span class="ni-vs">VS</span>' + club(info.away) + '</div>' +
    '<div class="ni-sub">Online friendly — it doesn\'t count in your season · press 🎤 Mic on to talk</div>' +
    '<div class="ni-who">' + who + '</div>' +
    '<div class="ni-go">KICK-OFF IN <span id="ni-count">' + NET_INTRO_SECS + '</span></div>';
  document.body.appendChild(d);
  NET.intro = NET_INTRO_SECS;
  if (side === 'host') d.addEventListener('click', function () { NET.intro = 0.01; });   // the host can skip it
}
function netIntroTick(dt) {           // returns true while the matchup screen holds the match
  if (!(NET.intro > 0)) return false;
  NET.intro -= dt;
  var c = document.getElementById('ni-count'); if (c) c.textContent = Math.max(1, Math.ceil(NET.intro));
  if (NET.intro <= 0 || !NET.on) {
    NET.intro = 0;
    var d = document.getElementById('net-intro'); if (d) d.remove();
    if (NET.role === 'host') { whistle(1); netSend({ t: 'introEnd' }); }
    return false;
  }
  return true;
}
function netFixture() {
  if (NET.mode === 'vs' && NET.guestClub) {
    var c = NET.guestClub, nm = String(c.name || 'Friend FC').slice(0, 24);
    var renamed = home && nm.toLowerCase() === (save.teamName || HARDY_DEF.name).toLowerCase();
    if (renamed) nm = (NET.peer || 'Friend') + ' FC';
    var sh = String(c.short || '').toUpperCase().slice(0, 3);
    if (renamed || !sh || sh === String(save.teamShort || HARDY_DEF.short).toUpperCase()) sh = nm.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'FRD';
    var col = typeof c.color === 'number' ? c.color : HARDY_DEF.color;
    var def = Object.assign({}, HARDY_DEF, { name: nm, short: sh, color: col, sock: col,
      shorts: col === 0xffffff ? 0x212121 : 0xffffff, strength: 75, formation: FORMATIONS[c.formation] ? c.formation : '4-3-3' });
    var sq = Array.isArray(c.squad) && c.squad.length >= 11 ? JSON.parse(JSON.stringify(c.squad)) : genClubSquad(75, usedNamesFromSquad());
    sq.forEach(function (p) { p.injured = 0; p.inj = 0; });
    return { type: 'friendly', opp: nm, def: def, squad: sq };
  }
  return { type: 'friendly', opp: currentFixture().opp };
}

// ---- host → friend: the screen's words and buttons (scoreboard, messages, menus) copied across
function netHostTick(dt) {
  if (NET.role !== 'host' || !GUEST || !NET.dc || NET.dc.readyState !== 'open') return;
  NET.hudT -= dt; NET.mmT -= dt;
  if (NET.hudT > 0) return;
  NET.hudT = 0.1;
  var vp = innerWidth + 'x' + innerHeight;
  if (vp !== NET.vp) { NET.vp = vp; netSend({ t: 'vp', w: innerWidth, h: innerHeight }); }
  var out = {}, n = 0, seen = {}, size = 0;
  function scan(parent, where, onlyStyle) {
    for (var i = 0; i < parent.children.length; i++) {
      var e = parent.children[i], tg = e.tagName;
      if (onlyStyle ? tg !== 'STYLE' : (tg === 'CANVAS' || tg === 'SCRIPT' || tg === 'VIDEO' || tg === 'AUDIO' || tg === 'STYLE' || tg === 'LINK')) continue;
      if (!e.id) e.id = 'mx' + (++NET.mxN);
      if (/^(touch-ui|start-overlay|hud|net-|hwMute)/.test(e.id)) continue;
      seen[e.id] = 1;
      var h = e.outerHTML;
      if (h.length > 150000) continue;
      if (NET.hudSent[e.id] !== h) { NET.hudSent[e.id] = h; out[e.id] = [where, h]; n++; size += h.length; if (size > 50000) { netSend({ t: 'hud', u: out }); out = {}; size = 0; n = 0; } }
    }
  }
  var hud = document.getElementById('hud');
  if (hud) scan(hud, 'h');
  scan(document.body, 'b');
  scan(document.head, 's', true);
  for (var id in NET.hudSent) if (!seen[id]) { delete NET.hudSent[id]; out[id] = null; n++; }
  if (n) netSend({ t: 'hud', u: out });
  if (NET.mmT <= 0) {
    NET.mmT = 0.35;
    var mm = document.getElementById('minimap');
    if (mm && mm.style.visibility !== 'hidden') { try { netSend({ t: 'mm', u: mm.toDataURL('image/webp', 0.6) }); } catch (e) {} }
  }
}

// ---- the friend's screen: the host's picture, the copied words on top, and their own buttons sent back
function netVideo() {
  var v = document.getElementById('net-video');
  if (!v) {
    v = document.createElement('video'); v.id = 'net-video'; v.autoplay = true; v.playsInline = true;
    v.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:1';
    document.body.insertBefore(v, document.body.firstChild);
  }
  return v;
}
function netStartView() {
  if (NET.view) return;
  NET.view = true;
  document.body.classList.add('netview');
  renderer.domElement.style.display = 'none';
  try { if (AC) AC.suspend(); } catch (e) {}
  var so = document.getElementById('start-overlay'); if (so) so.style.display = 'none'; document.body.classList.remove('fixture');
  var tu = document.getElementById('touch-ui'); if (tu) document.body.appendChild(tu);     // your own buttons stay full size
  netVideo();
  addEventListener('resize', netFitView);
}
function netFitView() {
  var hud = document.getElementById('hud'), vp = NET.hostVp;
  if (!hud || !vp) return;
  var s = Math.min(innerWidth / vp[0], innerHeight / vp[1]);
  hud.style.cssText = 'position:fixed;inset:auto;left:' + Math.round((innerWidth - vp[0] * s) / 2) + 'px;top:' + Math.round((innerHeight - vp[1] * s) / 2) +
    'px;width:' + vp[0] + 'px;height:' + vp[1] + 'px;transform:scale(' + s + ');transform-origin:0 0;z-index:2;pointer-events:none';
}
function netApplyHud(u) {
  var hud = document.getElementById('hud');
  for (var id in u) {
    var cur = document.getElementById(id), it = u[id];
    if (!it) { if (cur) cur.remove(); continue; }
    if (cur) { if (cur.outerHTML !== it[1]) cur.outerHTML = it[1]; continue; }
    var box = document.createElement(it[0] === 's' ? 'div' : 'div'); box.innerHTML = it[1];
    var el2 = box.firstElementChild; if (!el2) continue;
    (it[0] === 'h' ? hud : it[0] === 's' ? document.head : document.body).appendChild(el2);
  }
}
function netApplyMinimap(url) {
  var mm = document.getElementById('minimap'); if (!mm) return;
  var im = new Image(); im.onload = function () { var c = mm.getContext('2d'); c.clearRect(0, 0, mm.width, mm.height); c.drawImage(im, 0, 0, mm.width, mm.height); }; im.src = url;
}
function netViewTick() {
  pollGamepad();
  var held = []; for (var k in keys) if (keys[k]) held.push(k);
  var jp = Object.keys(justPressed).filter(function (c) { return c.charAt(0) !== '_'; });
  var d = touchDirActive ? [+touchDir.x.toFixed(2), +touchDir.z.toFixed(2)] : 0;
  var sig = held.join(',') + '|' + (d ? d.join(',') : '');
  var now = performance.now();
  if (jp.length || sig !== NET.lastIn || now - NET.inT > 250) {
    NET.lastIn = sig; NET.inT = now;
    netSend({ t: 'in', k: held.join(','), j: jp.join(','), d: d });
  }
}

// ---- voice + text chat
function netMicToggle() {
  if (NET.micOn) {
    NET.micOn = false;
    if (NET.mic) NET.mic.getAudioTracks().forEach(function (t) { t.enabled = false; });
    netUi(); return;
  }
  var go = function () {
    NET.micOn = true;
    NET.mic.getAudioTracks().forEach(function (t) { t.enabled = true; });
    var tr = NET.pc && NET.pc.getTransceivers()[2];
    if (tr) tr.sender.replaceTrack(NET.mic.getAudioTracks()[0]).catch(function () {});
    netUi();
  };
  if (NET.mic) { go(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { netUi('This browser cannot use a microphone here.'); return; }
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    .then(function (s) { NET.mic = s; go(); })
    .catch(function () { netUi('The microphone was blocked. Allow it in the browser (the 🔒 next to the address) and try again.'); });
}
function netChat(from, text) {
  if (!text) return;
  NET.chat.push({ from: from, text: text, t: performance.now() });
  if (NET.chat.length > 6) NET.chat.shift();
  netDrawChat();
}
function netDrawChat() {
  var box = document.getElementById('net-chat'); if (!box) return;
  box.innerHTML = '';
  NET.chat.forEach(function (c) {
    var d = document.createElement('div');
    if (c.from) { var b = document.createElement('b'); b.textContent = c.from + ': '; d.appendChild(b); }
    d.appendChild(document.createTextNode(c.text));
    box.appendChild(d);
  });
}
function netSay(text) {
  text = String(text || '').replace(/[\x00-\x1f]/g, '').trim().slice(0, 140);
  if (!text || !NET.live) return;
  netSend({ t: 'chat', text: text });
  netChat(NET.name || 'You', text);
}

// ---- the online panel (pause menu → 🌐 Play online) and the small dock while connected
function netCss() {
  if (document.getElementById('net-css')) return;
  var st = document.createElement('style'); st.id = 'net-css';
  st.textContent = '#net-ui{position:fixed;inset:0;z-index:96;pointer-events:none;font-family:system-ui,sans-serif}' +
    '#net-panel{pointer-events:auto;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,94vw);max-height:90vh;overflow:auto;background:linear-gradient(135deg,#0b1220,#16233c);color:#fff;border-radius:16px;padding:18px 20px;box-shadow:0 12px 40px rgba(0,0,0,.7);display:none}' +
    '#net-panel h2{margin:0 0 10px;font-size:22px}#net-panel h3{margin:14px 0 6px;font-size:15px;color:#ffd54f}#net-panel p{margin:6px 0;font-size:14px;line-height:1.4;color:#dfe6f3}' +
    '#net-panel button,#net-dock button{font:700 14px system-ui;border:0;border-radius:10px;padding:9px 14px;margin:4px 6px 4px 0;cursor:pointer;background:#ffd54f;color:#1a1300}' +
    '#net-panel button.ghost,#net-dock button.ghost{background:rgba(255,255,255,.12);color:#fff}#net-panel button.on{background:#66bb6a;color:#04140a}' +
    '#net-panel input,#net-panel select,#net-dock input{font:700 15px system-ui;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:8px 10px}' +
    '#net-panel select option{color:#000}#net-panel .code{font:900 40px ui-monospace,monospace;letter-spacing:8px;color:#ffd54f;margin:6px 0}' +
    '#net-panel .err{color:#ff8a65;font-weight:700}#net-panel .x{position:absolute;right:12px;top:10px;background:none;color:#fff;font-size:20px;padding:4px 8px}' +
    '#net-panel .picks button{background:rgba(255,255,255,.1);color:#fff}#net-panel .picks button.me{background:#ffd54f;color:#1a1300}#net-panel .picks button.them{background:#29b6f6;color:#00131f}' +
    '#net-dock{pointer-events:auto;position:absolute;right:22px;top:164px;width:min(260px,60vw);background:rgba(10,14,24,.85);color:#fff;border-radius:10px;padding:8px 10px;font-size:13px;display:none;box-shadow:0 4px 16px rgba(0,0,0,.5)}' +
    '#net-dock button{padding:6px 10px;font-size:13px;margin:4px 4px 0 0}#net-dock input{width:100%;box-sizing:border-box;margin-top:6px;font-size:13px;padding:6px 8px}' +
    '#net-chat{margin-top:6px;max-height:120px;overflow:auto;font-size:13px;line-height:1.35}#net-chat b{color:#ffd54f}' +
    '#net-tap{pointer-events:auto;position:absolute;left:50%;top:40%;transform:translateX(-50%);font:800 18px system-ui;border:0;border-radius:12px;padding:14px 22px;background:#ffd54f;cursor:pointer}' +
    'body.netview #hud,body.netview #hud *{pointer-events:none!important}body.netview>[id^=mx],body.netview>[id^=mx] *,body.netview #awards-night,body.netview #awards-night *{pointer-events:none!important}' +
    'body.netview #touch-ui{position:fixed;inset:0;z-index:50}body.netview #playerbar{display:none!important}body.netview #p2bar{min-width:260px!important;font-size:15px!important}';
  document.head.appendChild(st);
}
function netUiRoot() {
  netCss();
  var r = document.getElementById('net-ui');
  if (!r) {
    r = document.createElement('div'); r.id = 'net-ui';
    r.innerHTML = '<div id="net-panel"></div><div id="net-dock"></div>';
    document.body.appendChild(r);
  }
  return r;
}
function toggleNetPanel(on) {
  netUiRoot();
  var p = document.getElementById('net-panel');
  NET.panel = on === undefined ? p.style.display !== 'block' : !!on;
  p.style.display = NET.panel ? 'block' : 'none';
  netUi();
}
window.toggleNetPanel = toggleNetPanel;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function netUi(msg) {
  netUiRoot();
  if (msg !== undefined) NET.msg = msg;
  var p = document.getElementById('net-panel'), d = document.getElementById('net-dock');
  var h = '<button class="x" data-a="close">✕</button>';
  var err = NET.msg ? '<p class="err">' + esc(NET.msg) + '</p>' : '';
  if (!NET.on) {
    var opts = home ? home.players.filter(function (q) { return q.role !== 'GK'; }).map(function (q) {
      return '<option value="' + esc(q.data.id) + '"' + (save.lockId === q.data.id ? ' selected' : '') + '>' + esc(slotLabel(q.slot) + ' · ' + q.name + ' (' + q.data.ovr + ')') + '</option>'; }).join('') : '';
    h += '<h2>🌐 Play online</h2>' + err +
      '<h3>Start a room</h3><p>You get a 4-letter code. Your friend opens Football Sim, presses 🌐 Play online and types it in.</p>' +
      '<button data-a="vs">⚔ Versus — your club v their club</button><button data-a="coop">🤝 Same team — you each play one player</button>' +
      '<h3>Join a friend</h3><input id="net-code" maxlength="6" placeholder="CODE" style="width:110px;text-transform:uppercase" value="' + esc(NET.joinCode || '') + '"> <button data-a="join">Join</button>' +
      '<h3>Play as one player (on your own)</h3><p>Control just one footballer the whole match — no switching. Your team-mates are played by the computer. Press SPACE to call for the ball.</p>' +
      '<select id="net-lock"><option value="">Whole team (switch players as usual)</option>' + opts + '</select>' +
      '<p style="font-size:12px;opacity:.75">Online matches are friendlies — they do not count in your season. Only play with people you know: share your code only with friends.</p>';
  } else if (NET.role === 'host') {
    h += '<h2>' + (NET.mode === 'vs' ? '⚔ Versus room' : '🤝 Same-team room') + '</h2>' + err;
    if (!NET.peer) {
      h += '<p>Tell your friend this code:</p><div class="code">' + esc(NET.code) + '</div>' +
        '<p>Or send them this link: <input readonly style="width:100%;font-size:12px" value="' + esc(location.origin + location.pathname + '?join=' + NET.code) + '" onclick="this.select()"></p><p>Waiting for your friend…</p>';
    } else if (!NET.live) h += '<p>🔄 Connecting to <b>' + esc(NET.peer) + '</b>…</p>';
    else {
      h += '<p>🟢 <b>' + esc(NET.peer) + '</b> is here.</p>';
      if (NET.mode === 'vs') h += '<p>Your <b>' + esc(save.teamName || HARDY_DEF.name) + '</b> v their <b>' + esc(NET.guestClub ? NET.guestClub.name : '…') + '</b>. You attack first; your friend has the blue ring.</p>';
      else h += netPicksHtml();
      h += '<button data-a="kick">⚽ Kick off</button>';
    }
    h += '<button class="ghost" data-a="leave">Close room</button>';
  } else {
    h += '<h2>🌐 ' + esc(NET.peer || 'Friend') + '\'s room</h2>' + err;
    if (!NET.live) h += '<p>🔄 Connecting…</p>';
    else if (NET.mode === 'coop' && NET.roster) h += netPicksHtml() + '<p>Waiting for ' + esc(NET.peer) + ' to kick off. You have the blue ring.</p>';
    else h += '<p>🟢 Connected! Waiting for ' + esc(NET.peer) + ' to kick off. You play the away team (blue ring).</p>';
    h += '<button class="ghost" data-a="leave">Leave</button>';
  }
  p.innerHTML = h;
  if (NET.on && NET.msg && !NET.panel && NET.live) netChat('', NET.msg);
  // the dock: who you are with, mic, chat
  d.style.display = NET.on ? 'block' : 'none';
  if (NET.on) {
    var keepTyping = document.activeElement && document.activeElement.id === 'net-say' ? document.activeElement.value : null;
    d.innerHTML = '<div>' + (NET.live ? '🟢 ' + esc(NET.peer || 'Friend') : '🔄 ' + (NET.peer ? 'Connecting to ' + esc(NET.peer) : 'Room ' + esc(NET.code) + ' — waiting')) + '</div>' +
      '<button data-a="mic" class="' + (NET.micOn ? '' : 'ghost') + '">' + (NET.micOn ? '🎤 Mic on' : '🔇 Mic off') + '</button>' +
      '<button class="ghost" data-a="panel">🌐 Room</button>' +
      '<div id="net-chat"></div><input id="net-say" maxlength="140" placeholder="Type to chat, Enter to send"' + (NET.live ? '' : ' disabled') + '>';
    netDrawChat();
    if (keepTyping !== null) { var si = document.getElementById('net-say'); si.value = keepTyping; si.focus(); }
  }
}
function netPicksHtml() {
  var list = NET.role === 'host' ? (home ? home.players.filter(function (q) { return q.role !== 'GK'; }).map(function (q) { return { id: q.data.id, name: q.name, role: slotLabel(q.slot), ovr: q.data.ovr }; }) : []) : (NET.roster || []);
  var mine = NET.role === 'host' ? NET.hostPick : NET.guestPick, theirs = NET.role === 'host' ? NET.guestPick : NET.hostPick;
  return '<p>Pick your player (yellow = you, blue = ' + esc(NET.peer || 'friend') + '):</p><div class="picks">' + list.map(function (q) {
    var c = q.id === mine ? 'me' : q.id === theirs ? 'them' : '';
    return '<button class="' + c + '" data-a="pick" data-id="' + esc(q.id) + '"' + (q.id === theirs ? ' disabled' : '') + '>' + esc(q.role + ' ' + q.name) + '</button>';
  }).join('') + '</div>';
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('#net-ui [data-a]'); if (!b) return;
  var a = b.getAttribute('data-a');
  NET.msg = '';
  if (a === 'close' || a === 'panel') toggleNetPanel(a === 'panel' ? true : false);
  else if (a === 'vs' || a === 'coop') netCreate(a);
  else if (a === 'join') netJoin((document.getElementById('net-code') || {}).value);
  else if (a === 'leave') netEnd(NET.role === 'host' ? 'Room closed.' : 'You left the room.');
  else if (a === 'kick') netKickOff();
  else if (a === 'mic') netMicToggle();
  else if (a === 'pick') {
    var id = b.getAttribute('data-id'), q = (home && home.players.filter(function (x) { return String(x.data.id) === id; })[0]);
    var rid = q ? q.data.id : ((NET.roster || []).filter(function (x) { return String(x.id) === id; })[0] || {}).id;
    if (NET.role === 'host') { if (rid !== NET.guestPick) NET.hostPick = rid; netSendRoster(); netUi(); }
    else { NET.guestPick = rid; netSend({ t: 'pick', id: rid }); netUi(); }
  }
});
document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'net-lock') {
    var v = e.target.value, q = home && home.players.filter(function (x) { return String(x.data.id) === v; })[0];
    save.lockId = q ? q.data.id : null; persist();
    controlledPlayer = null; pickControlledPlayer();
    flashPowerLabel(q ? '🎯 You are ' + q.name + ' — SPACE calls for the ball' : '🔁 Whole team again', '#80d8ff');
  }
});
document.addEventListener('keydown', function (e) {
  if (e.target && e.target.id === 'net-say' && e.key === 'Enter') { netSay(e.target.value); e.target.value = ''; e.target.blur(); e.preventDefault(); }
  if (e.target && e.target.id === 'net-code' && e.key === 'Enter') { netJoin(e.target.value); e.preventDefault(); }
});
(function netBoot() {
  var m = location.search.match(/[?&]join=([A-Za-z0-9]{4,6})/);
  var why = null; try { why = sessionStorage.getItem('fsNetMsg'); sessionStorage.removeItem('fsNetMsg'); } catch (e) {}
  setTimeout(function () {
    if (m) { NET.joinCode = m[1].toUpperCase(); toggleNetPanel(true); }
    else if (why) { toggleNetPanel(true); netUi(why); }
  }, 400);
})();
if (window.__fsDebug) window.__fsDebug.net = { fakeGuest: function (mode) { Object.assign(NET, { on: true, role: 'host', mode: mode, peer: 'Tester', live: true }); GUEST = newGuest(); netGuestSetup(); }, NET: NET, get GUEST() { return GUEST; }, withGuest: withGuest, netKickOff: netKickOff, netFixture: netFixture, hostLockP: hostLockP, guestLockP: guestLockP, humanTake: humanTake, netShowIntro: netShowIntro };

// ---------- Main loop ----------
var last = performance.now();
var perf = 0;
// A single instanced layer grounds boots and marks the ball's landing point.
var groundShade = (function () {
  var c=document.createElement('canvas'); c.width=c.height=64;
  var g=c.getContext('2d'), fade=g.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'rgba(1,10,17,.64)');
  fade.addColorStop(.43,'rgba(1,10,17,.31)');
  fade.addColorStop(1,'rgba(1,10,17,0)');
  g.fillStyle=fade; g.fillRect(0,0,64,64);
  var plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  var layer=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false
  }),80);
  layer.frustumCulled=false;
  scene.add(layer);
  var m=new THREE.Matrix4();
  function shade(mesh, width, depth, floor) {
    if (!mesh.visible || !mesh.parent || layer.count>=80) return;
    var pos=mesh.position, height=Math.max(0,pos.y-floor);
    var size=1+Math.min(height,5)*.22;
    m.makeScale(width*size,1,depth*size).setPosition(pos.x,.014,pos.z);
    layer.setMatrixAt(layer.count++,m);
  }
  return function () {
    layer.count=0;
    allPlayers().forEach(function(p){
      shade(p.mesh,1.25,.84,0);
      if(!p.mesh.visible || !p.human.isModel || p.mesh.position.distanceToSquared(camera.position)>280)return;
      var bones=p.human.bones;
      for(var j=0;j<2;j++){
        var toe=(j?bones.ball_l:bones.ball_r).getWorldPosition(new THREE.Vector3());
        var weight=1-smooth01((toe.y-.028)/.16);
        if(weight<.01)continue;
        m.makeRotationY(p.mesh.rotation.y).scale(new THREE.Vector3(.245*weight,1,.51*weight)).setPosition(toe.x,.016,toe.z);
        layer.setMatrixAt(layer.count++,m);
      }
    });
    shade(referee.human.group,1.2,.8,0);
    shade(ballMesh,.41,.36,BALL_R);
    layer.instanceMatrix.needsUpdate=true;
  };
})();
// Only tight shots need the optical pass. A depth buffer separates the
// player and ball from the stands and keeps the HUD at native sharpness.
var closeLens=(function(){
  var target,quad,screen=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  var size=new THREE.Vector2();
  return function(view,subject){
    if(!subject || graphics.selectedIndex<2 || !renderer.capabilities.isWebGL2 ||
       !renderer.extensions.has('EXT_color_buffer_float')){
      renderer.render(scene,view);return;
    }
    renderer.getDrawingBufferSize(size);
    if(!target){
      target=new THREE.WebGLRenderTarget(size.x,size.y,{
        type:THREE.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
        depthTexture:new THREE.DepthTexture(size.x,size.y,THREE.UnsignedIntType)
      });
      var mat=new THREE.ShaderMaterial({
        uniforms:{colorTex:{value:target.texture},depthTex:{value:target.depthTexture},
          resolution:{value:size},limits:{value:new THREE.Vector2()},focus:{value:3}},
        depthWrite:false,depthTest:false,
        vertexShader:`varying vec2 coords;
          void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:`varying vec2 coords;
          uniform sampler2D colorTex,depthTex;
          uniform vec2 resolution,limits;
          uniform float focus;
          float rangeAt(vec2 p){
            float z=texture2D(depthTex,p).x;
            return limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
          }
          void main(){
            float d=rangeAt(coords);
            float amount=smoothstep(focus+1.,focus+9.,d);
            vec3 rgb=texture2D(colorTex,coords).rgb;
            if(amount>.01){
              vec2 radius=vec2(0.,1.);
              vec3 sum=rgb;
              float total=1.;
              for(int k=1;k<=22;k++){
                radius=mat2(-.73737,.67549,-.67549,-.73737)*radius;
                vec2 tap=coords+radius*sqrt(float(k)/22.)*amount*.008*resolution.y/resolution;
                float w=smoothstep(focus+.65,focus+2.,rangeAt(tap));
                sum+=texture2D(colorTex,tap).rgb*w;total+=w;
              }
              rgb=sum/total;
            }
            float l=dot(rgb,vec3(.2126,.7152,.0722));
            rgb=mix(rgb,vec3(l),.09+.16*amount);
            rgb*=1.-.42*dot(coords-.5,coords-.5);
            gl_FragColor=vec4(rgb,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      });
      quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;
    }
    target.setSize(size.x,size.y);
    quad.material.uniforms.limits.value.set(view.near,view.far);
    quad.material.uniforms.focus.value=view.position.distanceTo(subject.position);
    renderer.setRenderTarget(target);renderer.render(scene,view);
    renderer.setRenderTarget(null);renderer.render(quad,screen);
  };
})();
var portrait=new THREE.PerspectiveCamera(32,1,.06,400);
function renderFixture(dt){
  var star=home.players[home.players.length-1], pos=star.mesh.position;
  var yaw=star.mesh.rotation.y+.31+.19*Math.sin(perf*.36);
  portrait.aspect=camera.aspect;
  portrait.setViewOffset(1000*camera.aspect,1000,-218*camera.aspect,0,1000*camera.aspect,1000);
  portrait.position.set(pos.x+Math.sin(yaw)*2.36,1.36,pos.z+Math.cos(yaw)*2.36);
  portrait.lookAt(pos.x,1.24,pos.z);
  updateCrowd(dt);
  updateRain(dt);
  updateJumbotron(dt);
  finalizeModelHumans(dt);
  var hidden=allPlayers().map(function(p){return p.mesh;})
    .concat([referee.human.group,marker,ring,ballMesh])
    .filter(function(mesh){return mesh!==star.mesh && mesh.visible;});
  hidden.forEach(function(mesh){mesh.visible=false;});
  groundShade();
  closeLens(portrait,star.mesh);
  hidden.forEach(function(mesh){mesh.visible=true;});
}
function frame(now) {
  requestAnimationFrame(frame);
  var dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  dt = slowmoStep(dt);   // v2.32 slow-mo finishes
  perf = now / 1000;
  if (NET.view) { netIntroTick(dt); netViewTick(); justPressed = {}; return; }    // v2.37 watching (and playing) a friend's match

  pollGamepad();
  if (NET.on && netIntroTick(dt)) { netHostTick(dt); justPressed = {}; return; }   // the online matchup screen holds kick-off
  if(el.startOverlay.style.display!=='none' && !NET.on && !menuOpen){
    renderFixture(dt);
    justPressed={};
    return;
  }
  updateTouchContext();
  updateJumbotron(dt);
  updateHUD(dt);
  updateMatch(dt);
  updateCrowd(dt);
  updateAimLine();
  updateCommentary(dt);
  updateMinimap();
  updateRain(dt);
  if(!match.paused) rippleNet(dt);
  updateSparks(dt);
  if (teams.length) updateDog(dt);
  updateStorm(dt);
  updatePhotographers(dt);
  if (GUEST && match.pk && match.pk.taker && match.pk.taker === GUEST.cp && match.pk.taker !== controlledPlayer) withGuest(function () { updatePk(dt); });
  else updatePk(dt);
  updateMascot(dt);
  updateSpray(dt);
  updateTraining(dt);
  updateTifo(dt);
  updateGulls(dt);
  updateCoin(dt);
  updateEscorts(dt);
  updateBlackout(dt);
  updateBeach(dt);
  updateTrainXP(dt);
  updateHats(dt);
  updateBlimp(dt);
  updateSpider(dt);
  updateDrinks(dt);
  updateRainbow();
  objTick();
  aiSubs();

  var frozen = match.state !== 'play';
  if (!match.paused && !menuOpen) {
    if (!frozen) {
      aiTick -= dt;
      if (aiTick <= 0) { aiTick = 0.15; assignPressers(); }
      allPlayers().forEach(function (q) { if (q.nutT > 0) q.nutT -= dt; });
      updateUser(dt);
      if (GUEST && GUEST.team) withGuest(function () { updateUser(dt); });   // v2.37 your online friend
      allPlayers().forEach(function (p) {
        if (p !== controlledPlayer && !(GUEST && p === GUEST.cp)) aiMovement(p, dt);
      });
      separatePlayers();
      if (match.state === 'play') {
        updatePossession();
        if (match.state === 'play') updateBall(dt);
      }
      slowmoCheck();
      trackMatchMaps(dt);
      updateReferee(dt, false);
      recordReplayFrame();
      // possession clock
      var possTeam = ball.carrier ? ball.carrier.team : ball.lastTouchTeam;
      if (possTeam && match.stats) statsFor(possTeam).poss += dt;
    } else {
      // trophy scene > instant replay > goal celebration
      var trophyActive = updateTrophyScene(dt);
      var replayActive = trophyActive ? false : updateReplay();
      if (!trophyActive) updateHighlights();
      // goal celebration: scorer peels away and celebrates, team-mates pile in, the other side sinks
      var celebrated = [];
      if (!replayActive && !trophyActive && match.celebrate && match.celebrate.t > 0) {
        updateCelebration(match.celebrate, dt, celebrated);
        if (match.celebrate.t <= 0) {
          match.celebrate = null;
          showCelebMenu(false);
          allPlayers().forEach(resetPose);
          startReplay();
          voiceLine(['replay'], 1);
        }
      }
      if (!replayActive && !trophyActive) {
        allPlayers().forEach(function (p) {
          if (celebrated.indexOf(p) >= 0) return;
          if (!(match.dissent && match.dissent.p === p)) p.mesh.position.set(p.pos.x, 0, p.pos.z);
          if (p.anim && p.anim.type === 'fall') applyActionAnim(p, dt);   // the fouled player goes down during the stoppage
        });
        ballMesh.position.copy(ball.pos);
      }
      updateReferee(dt, true);
    }
  }

  if (controlledPlayer) {
    ring.position.set(controlledPlayer.pos.x, 0.03, controlledPlayer.pos.z);
    marker.position.set(controlledPlayer.pos.x, 2.15 + Math.sin(perf * 4) * 0.06, controlledPlayer.pos.z);
  }

  if (NET.on) { netFrameHost(dt); netHostTick(dt); }
  if (GUEST) GUEST.jp = {};
  updateNameTag();
  finalizeModelHumans(dt);
  if(!match.paused && !menuOpen && home && away &&
      (match.state==='play'||(match.state==='freeze' && match.celebrate))){
    resolveBodies(allPlayers(),match.celebrate,true);
  }
  var cheering=!!match.celebrate && match.state==='freeze';
  if(document.body.classList.contains('celebrating')!==cheering){
    document.body.classList.toggle('celebrating',cheering);
    marker.visible=ring.visible=!cheering && !match.walkout;
  }
  document.body.classList.toggle('entrance',!!match.walkout);
  var focus=save.camera===6 && match.state==='play';
  document.body.classList.toggle('player-focus',focus);
  if(!match.walkout && !cheering) marker.visible=ring.visible=!focus;
  updateCamera(dt);
  applyBigHeads();
  groundShade();
  closeLens(camera,focus && controlledPlayer ? controlledPlayer.mesh : null);
  justPressed = {};
}
requestAnimationFrame(frame);

})();
