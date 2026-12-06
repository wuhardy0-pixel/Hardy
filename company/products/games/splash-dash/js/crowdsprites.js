// Crowds painted by Gemini: every spectator, deck helper and queue person is a camera-facing sprite cut from
// art/crowd_atlas.webp (each character in 6 poses: stand, walk A, walk B, cheer, sit on a bench, clap), all drawn in ONE instanced
// draw call. Shirts painted pure magenta are recoloured per person (team colours) in the shader. Falls back to the old shapes until loaded.
const CS = { ready: false, chars: CROWD_CHARS_LIST(), cols: 16, rows: 8 };
function CROWD_CHARS_LIST() { return ["dad", "mom", "grandma", "grandpa", "teen_girl", "teen_boy", "kid_girl", "kid_boy", "fan", "fan2", "swim_girl", "swim_boy", "coach", "official", "timer", "snack", "volunteer", "lifeguard", "park_kid", "park_adult"]; }
const CS_FIXED = { official: 1, timer: 1, snack: 1, volunteer: 1, lifeguard: 1, park_kid: 0, park_adult: 1 };   // painted in their own uniform colours
const CS_FRAME = { stand: 0, walkA: 1, walkB: 2, cheer: 3, sit: 4, clap: 5 };
{
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(new Float32Array(PEOPLE_MAX * 2), 2).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(PEOPLE_MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaTest: 0.5, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uGrid = { value: new THREE.Vector2(CS.cols, CS.rows) }; CS.uGrid = sh.uniforms.uGrid;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aCell; attribute vec4 aTint; uniform vec2 uGrid; varying vec4 vTint;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2((aCell.x + uv.x) / uGrid.x, 1.0 - (aCell.y + 1.0 - uv.y) / uGrid.y);\n#endif\nvTint = aTint;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vTint;").replace("#include <map_fragment>", `
#ifdef USE_MAP
vec4 sc = texture2D( map, vMapUv ); vec3 c = sc.rgb;
if (vTint.a > 0.5 && c.r > 0.3 && c.b > 0.3 && c.g < 0.55 * min(c.r, c.b)) { float l = (c.r + c.b) * 0.5; c = vTint.rgb * clamp(0.25 + l * 1.05, 0.0, 1.25); }
diffuseColor *= vec4(c, sc.a);
#endif`);
  };
  CS.mesh = new THREE.InstancedMesh(geo, mat, PEOPLE_MAX); CS.mesh.count = 0; CS.mesh.frustumCulled = false; CS.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); CS.mesh.visible = false; scene.add(CS.mesh);
  new THREE.TextureLoader().load("art/crowd_atlas.webp?v=1", t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat.map = t; mat.needsUpdate = true; CS.rows = Math.round(t.image.height / 256); CS.cols = Math.round(t.image.width / 128); if (CS.uGrid) CS.uGrid.value.set(CS.cols, CS.rows); CS.ready = true; }, undefined, () => {});
}
// which painted character a person is
function csChar(p) {
  if (p.char) return p.char;
  const h = Math.floor(p.ph * 977), pk = arr => arr[h % arr.length];
  if (p.coach || (p.pose === "clipboard" && p.shirt !== 0xffffff && p.shirt !== 0xffd23a && p.shirt !== 0xff6aa8)) return p.char = "coach";
  if (p.shirt === 0xffffff && (p.pose === "stopwatch")) return p.char = "timer";
  if (p.shirt === 0xffffff) return p.char = "official";
  if (p.shirt === 0xff6aa8 && p.hat === 0xffffff) return p.char = "snack";
  if (p.shirt === 0xffd23a && p.pose === "clipboard") return p.char = "volunteer";
  if (p.shirt === 0x3fae6a && p.pose === "wave" && !p.fan) return p.char = "volunteer";
  if (p.kid && !p.fan) return p.char = pk(["swim_girl", "swim_boy"]);
  if (p.kid) return p.char = pk(["kid_girl", "kid_boy", "teen_girl", "teen_boy"]);
  if (p.hair === 0xd8d8d8) return p.char = pk(["grandma", "grandpa"]);
  return p.char = pk(["mom", "dad", "fan", "fan2", "teen_girl", "teen_boy", "grandpa", "mom", "dad"]);
}
function csFrame(p, q, t) {
  const ph = p.ph + t;
  if (p.walkTo || p.pose === "walk") return Math.sin(ph * 8) > 0 ? "walkA" : "walkB";
  if (q.sit) return "sit";
  if (q.aL > 2 || q.aR > 2 || p.pose === "sign") return "cheer";
  if (p.pose === "clap") return Math.sin(ph * 10) > 0 ? "clap" : "stand";
  return "stand";
}
const _csm = new THREE.Matrix4(), _csq = new THREE.Quaternion(), _csp = new THREE.Vector3(), _css = new THREE.Vector3(), _csc = new THREE.Color();
{ const _up = updatePeople, _vis = setPeopleVisible;
  updatePeople = function (t, hype) {
    if (!CS.ready) return _up(t, hype);
    for (const k in PEOPLE.parts) PEOPLE.parts[k].count = 0;
    const L = PEOPLE.list, A = CS.mesh.geometry.attributes, cam = camera.position; let n = 0;
    for (const p of L) {
      if (n >= PEOPLE_MAX) break; const q = poseOf(p, t, hype);
      if (p.walkTo) { const dx = p.walkTo[0] - p.x, dz = p.walkTo[1] - p.z, d = Math.hypot(dx, dz); if (d > 0.2) { p.x += dx / d * 1.2 * 0.016; p.z += dz / d * 1.2 * 0.016; p.ry = Math.atan2(dx, dz); } else { p.walkTo = null; p.pose = p.after || "stand"; } }
      const ch = csChar(p), ci = CS.chars.indexOf(ch), fr = csFrame(p, q, t), cell = (ci < 0 ? 0 : ci) * 6 + CS_FRAME[fr];
      const kid = /kid|swim_|teen/.test(ch), H = (kid ? (/teen/.test(ch) ? 1.6 : 1.3) : 1.75) * (p.kid ? p.s / 0.72 : p.s), W = H * 0.5;
      // seated fans sit right on the front edge of their step so their legs hang down in front of the step below
      const sitDrop = fr === "sit" ? H * 0.37 : 0, flip = (Math.floor(p.ph * 31) % 2) ? -1 : 1, fwd = fr === "sit" && p.fan ? 0.42 : 0;
      _csp.set(p.x + Math.sin(p.ry) * fwd, p.y - sitDrop + (q.bob || 0) * 0.6, p.z + Math.cos(p.ry) * fwd); _csq.setFromAxisAngle(_Y, Math.atan2(cam.x - p.x, cam.z - p.z)); _css.set(W * flip, H, 1);
      _csm.compose(_csp, _csq, _css); CS.mesh.setMatrixAt(n, _csm);
      A.aCell.setXY(n, cell % CS.cols, Math.floor(cell / CS.cols));
      if (CS_FIXED[ch]) A.aTint.setXYZW(n, 1, 1, 1, 0); else { _csc.setHex(p.shirt != null ? p.shirt : 0xe8453c); A.aTint.setXYZW(n, _csc.r, _csc.g, _csc.b, 1); }
      if (p.sign) { p.sign.position.set(p.x, p.y - sitDrop + H * 1.02 + (q.bob || 0) * 0.6, p.z); p.sign.rotation.y = Math.atan2(cam.x - p.x, cam.z - p.z); }
      if (p.pose === "phone" && Math.random() < 0.004 && PEOPLE.flashes.length < 8) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); f.scale.set(1.2, 1.2, 1); f.position.set(p.x, p.y + H * 0.75 - sitDrop, p.z); f.userData.t = 0.18; scene.add(f); PEOPLE.flashes.push(f); }
      n++;
    }
    CS.mesh.count = n; CS.mesh.visible = n > 0 && CS.vis !== false; CS.mesh.instanceMatrix.needsUpdate = true; A.aCell.needsUpdate = true; A.aTint.needsUpdate = true;
    for (let i = PEOPLE.flashes.length - 1; i >= 0; i--) { const f = PEOPLE.flashes[i]; f.userData.t -= 0.016; f.material.opacity = Math.max(0, f.userData.t / 0.18); if (f.userData.t <= 0) { scene.remove(f); PEOPLE.flashes.splice(i, 1); } }
    if (PEOPLE.wave != null) { PEOPLE.wave += 0.3; if (PEOPLE.wave > 34) PEOPLE.wave = null; }
  };
  setPeopleVisible = function (v) { _vis(v); CS.vis = v; CS.mesh.visible = v && CS.mesh.count > 0; };
}
window.__cs = CS;
// portraits in the speech bubbles: Mom, the coach, the announcer, the clerk and officials (Gemini, same style as the swimmers)
const BUBBLE_FACES = [[/^(👩 )?Mom\b|^👩/, "r_mom"], [/Coach|^🦭/, "r_coach"], [/Official|^📋/, "r_official"], [/volunteer|check(ed)? in/i, "r_clerk"], [/Lifeguard/i, "r_lifeguard"]];
{ const _toast = toast; toast = function (t) { _toast(t); const f = BUBBLE_FACES.find(([re]) => re.test(t)); const el = $("toast"); if (f) { el.innerHTML = `<img src="art/${f[1]}.webp" alt="" style="width:34px;height:34px;vertical-align:middle;margin-right:6px;border-radius:50%;background:#fff">` + el.innerHTML; } }; }
{ const _ann = announce; announce = function (txt) { _ann(txt); const el = $("announce"); if (el && !el.querySelector("img")) { el.insertAdjacentHTML("afterbegin", `<img src="art/r_announcer.webp" alt="" style="width:30px;height:30px;vertical-align:middle;margin-right:6px;border-radius:50%;background:#fff">`); } }; }
