// A small 3D photo studio for product pictures and videos (mock, 2026-10-31).
// Real print files are exported to parts/<name>.pos.bin (float32 xyz, mm) + .idx.bin (uint32 triangles). Z is up.
import * as THREE from "three";
export { THREE };

export const COLORS = { orange: "#e07020", red: "#c53030", purple: "#8a5cc7", blue: "#2b6cb0", black: "#2b2b2e", white: "#f4f2ee", clear: "#cfe3ea" };
export const NAMES = { orange: "Orange", red: "Red", purple: "Purple", blue: "Blue", black: "Black", white: "White", clear: "Clear" };

export function studio({ w = 1200, h = 1200, bg = "#ffffff", floor = true, shadowOpacity = .16 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: bg === null });   // bg null = see-through, for drawn backdrops
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new THREE.Scene(); if (bg !== null) scene.background = new THREE.Color(bg);
  const cam = new THREE.PerspectiveCamera(30, w / h, 5, 6000); cam.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight("#ffffff", "#e8ddd0", 1.5));
  const key = new THREE.DirectionalLight("#ffffff", 2.6); key.position.set(-300, -420, 520); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500, near: 10, far: 3000 }); key.shadow.bias = -0.0003; key.shadow.radius = 6;
  scene.add(key);
  const rim = new THREE.DirectionalLight("#fff1e0", 0.9); rim.position.set(420, 380, 260); scene.add(rim);
  let ground = null;
  if (floor) { ground = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.ShadowMaterial({ opacity: shadowOpacity })); ground.receiveShadow = true; scene.add(ground); }
  const look = (pos, target, fov = 30) => { cam.position.copy(pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(target); cam.updateMatrixWorld(); };
  const orbit = (target, r, az, el, fov = 30) => { const a = az * Math.PI / 180, e = el * Math.PI / 180;
    look(new THREE.Vector3(target.x + r * Math.cos(e) * Math.cos(a), target.y + r * Math.cos(e) * Math.sin(a), target.z + r * Math.sin(e)), target, fov); };
  // where a 3D point lands on the picture, in pixels
  const project = (p) => { const v = p.clone().project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; };
  const render = () => renderer.render(scene, cam);
  return { THREE, renderer, scene, cam, key, rim, ground, look, orbit, project, render, w, h };
}

export const mat = (c, rough = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, ...extra });

const cache = {};
export async function geometry(url) {
  if (!cache[url]) cache[url] = (async () => {
    const [p, ix] = await Promise.all([".pos.bin", ".idx.bin"].map((k) => fetch(url + k).then((r) => r.arrayBuffer())));
    let g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1));
    g = g.toNonIndexed(); g.computeVertexNormals(); return g;
  })();
  return cache[url];
}
// shade(z) -> brightness 0..1 per vertex, e.g. to darken the floor of cut-in marks the way real grooves look
export async function mesh(url, material, zoff = 0, shade = null) {
  let g = await geometry(url);
  if (zoff) { g = g.clone(); g.translate(0, 0, zoff); }
  if (shade) { g = g.clone(); const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = shade(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); material.vertexColors = true; }
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; return m;
}

// helpers for timelines
export const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ramp = (u, a, b) => cl((u - a) / (b - a));
export const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const eo = (x) => 1 - Math.pow(1 - x, 3);
export const lerp = (a, b, k) => a + (b - a) * k;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
