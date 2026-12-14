// Shared 3D toolkit + page layout for the 7 trash-can brainstorm mocks.
// Units are centimetres, floor at y = 0.
(function () {
  const C = { shell: 0xefebe3, shell2: 0xd8d2c6, blue: 0x2f6fd6, black: 0x2a2b2f, steel: 0xa9b1bb,
    rubber: 0x1d1d1f, bag: 0xcfd9e3, accent: 0xf0a23a, white: 0xfafafa, pink: 0xee7f9a, mint: 0x86cdb0, mint2: 0x4e9b7d };
  let scene, cam, ren, root, wrap, tagLayer;
  const tweens = [], acts = {}, state = {}, ghosts = [], tags = [];
  const orbit = { th: 0.62, ph: 1.15, dist: 150, y: 32 };

  function M(c, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0.05 });
    if (o.a != null) { m.transparent = true; m.opacity = o.a; m.side = THREE.DoubleSide; m.depthWrite = false; }
    if (o.ghost) { m.transparent = true; ghosts.push(m); }
    return m;
  }
  function put(geo, c, pos, par, o = {}) {
    const m = new THREE.Mesh(geo, M(c, o));
    m.position.set(...(pos || [0, 0, 0]));
    m.castShadow = o.a == null && !o.ghost; m.receiveShadow = true;
    (par || root).add(m); return m;
  }
  function rr(w, d, r) {
    r = Math.max(0.05, Math.min(r, w / 2 - 0.01, d / 2 - 0.01));
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  const T = {
    C,
    group(pos, par) { const g = new THREE.Group(); g.position.set(...(pos || [0, 0, 0])); (par || root).add(g); return g; },
    // extrude a flat shape upward by h; pos = bottom centre
    extrude(shape, h, c, pos, par, o) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 18 });
      g.rotateX(-Math.PI / 2); return put(g, c, pos, par, o);
    },
    rbox(w, h, d, r, c, pos, par, o) { return T.extrude(rr(w, d, r), h, c, pos, par, o); },
    tube(w, d, h, t, r, c, pos, par, o) { const s = rr(w, d, r); s.holes.push(rr(w - 2 * t, d - 2 * t, r - t)); return T.extrude(s, h, c, pos, par, o); },
    ringTube(R, t, h, c, pos, par, o) {
      const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false);
      const p = new THREE.Path(); p.absarc(0, 0, R - t, 0, Math.PI * 2, true); s.holes.push(p);
      return T.extrude(s, h, c, pos, par, o);
    },
    box(w, h, d, c, pos, par, o) { return put(new THREE.BoxGeometry(w, h, d), c, pos, par, o); },
    cyl(r, h, c, pos, par, o, axis) {
      const g = new THREE.CylinderGeometry(r, r, h, 36);
      if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2);
      return put(g, c, pos, par, o);
    },
    sphere(r, c, pos, par, o) { return put(new THREE.SphereGeometry(r, 24, 16), c, pos, par, o); },
    cone(r, h, c, pos, par, o, down) { const g = new THREE.ConeGeometry(r, h, 16); if (down) g.rotateX(Math.PI); return put(g, c, pos, par, o); },
    // open-top bin: walls + floor + lip; pos = bottom centre
    bin(w, d, h, c, pos, par) {
      const g = T.group(pos, par);
      T.tube(w, d, h, 0.8, 2.5, c, [0, 0, 0], g); T.rbox(w, 0.8, d, 2.5, c, [0, 0, 0], g);
      T.tube(w + 1.4, d + 1.4, 1.2, 1.5, 3.2, c, [0, h - 1.2, 0], g); return g;
    },
    // bag liner folded over a bin rim
    liner(w, d, y, x, z, par) { return T.tube(w + 1.8, d + 1.8, 5, 0.25, 3.4, C.bag, [x, y, z], par, { a: 0.7 }); },
    wheel(r, w, pos, par, axis = 'z') {
      const s = T.group(pos, par); s.userData = { axis, r };
      T.cyl(r, w, C.rubber, [0, 0, 0], s, {}, axis);
      T.cyl(r * 0.55, w + 0.3, C.steel, [0, 0, 0], s, { metal: 0.5 }, axis);
      if (axis === 'z') T.box(r * 1.5, r * 0.22, w + 0.5, C.accent, [0, 0, 0], s);
      else T.box(w + 0.5, r * 0.22, r * 1.5, C.accent, [0, 0, 0], s);
      return s;
    },
    caster(pos, par) {
      const [x, , z] = pos;
      T.box(3.2, 0.5, 3.2, C.steel, [x, 3.1, z], par, { metal: 0.5 });
      T.box(2.2, 1.8, 0.4, C.steel, [x, 2.0, z - 1.1], par); T.box(2.2, 1.8, 0.4, C.steel, [x, 2.0, z + 1.1], par);
      return T.wheel(1.4, 1.4, [x, 1.4, z], par, 'z');
    },
    // a bag sheet that grows out of a slot: returns the group (scale.y = length)
    bagStrip(w, pos, par, plane = 'xy', down = false, len = 3) {
      const g = T.group(pos, par);
      const geo = plane === 'xy' ? [w, 1, 0.15] : [0.15, 1, w];
      T.box(geo[0], geo[1], geo[2], C.bag, [0, down ? -0.5 : 0.5, 0], g, { a: 0.8 });
      g.scale.y = len; return g;
    },
    pivot(pos, par) { return T.group(pos, par); },
    act(key, steps) { acts[key] = steps; },
    roll(dist, axis, wheels, delay = 0) {
      const st = [{ o: root, p: 'position.' + axis, v: dist, d: 1.6, delay }];
      wheels.forEach(w => st.push({ o: w, p: 'rotation.' + (w.userData.axis), v: (w.userData.axis === 'z' ? -dist : dist) / w.userData.r, d: 1.6, delay }));
      return st;
    },
    view: { orbit },
    run: k => run(k), state: k => !!state[k],
    tag(n, obj, local) { tags.push({ n, obj, v: new THREE.Vector3(...local) }); },
  };

  const INSTANT = /instant/.test(location.search);
  function run(key) {
    const steps = acts[key]; if (!steps) return;
    state[key] = !state[key];
    steps.forEach(s => {
      const [a, b] = s.p.split('.');
      if (s.from == null) s.from = s.o[a][b];
      if (INSTANT) { s.o[a][b] = state[key] ? s.v : s.from; return; }
      tweens.push({ o: s.o, a, b, s0: s.o[a][b], s1: state[key] ? s.v : s.from, t: -(s.delay || 0), d: s.d || 0.7 });
    });
    document.querySelectorAll('[data-k="' + key + '"]').forEach(e => e.classList.toggle('on', state[key]));
  }
  function ghost(on) {
    ghosts.forEach(m => { m.opacity = on ? 0.14 : 1; m.depthWrite = !on; m.needsUpdate = true; });
    const b = document.getElementById('ghostBtn'); if (b) b.classList.toggle('on', on);
  }

  function setup(el, design) {
    wrap = el;
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(32, 1, 1, 2000);
    ren = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    ren.setPixelRatio(Math.min(devicePixelRatio, 2));
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
    ren.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(ren.domElement);
    tagLayer = document.createElement('div'); tagLayer.className = 'tags'; el.appendChild(tagLayer);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a6, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(60, 140, 90);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 400 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); fill.position.set(-80, 50, -40); scene.add(fill);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    root = new THREE.Group(); scene.add(root); T.root = root;
    Object.assign(orbit, design.cam || {}); orbit.dist *= 1.12; orbit.y += 7;
    design.build(T);
    tags.forEach(t => {
      const b = document.createElement('button'); b.className = 'tag'; b.textContent = t.n;
      b.title = FEATURES[t.n - 1].name; b.onclick = () => run(FEATURES[t.n - 1].k);
      tagLayer.appendChild(b); t.el = b;
    });
    // drag to turn, wheel to zoom
    let drag = null;
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if (!drag) return; orbit.th -= (e.clientX - drag[0]) * 0.008;
      orbit.ph = Math.min(1.5, Math.max(0.25, orbit.ph - (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY];
    });
    el.addEventListener('pointerup', () => drag = null);
    el.addEventListener('wheel', e => { e.preventDefault(); orbit.dist = Math.min(320, Math.max(70, orbit.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
    new ResizeObserver(size).observe(el); size();
    let last = performance.now();
    (function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (let i = tweens.length - 1; i >= 0; i--) {
        const w = tweens[i]; w.t += dt; if (w.t < 0) continue;
        const k = Math.min(1, w.t / w.d), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        w.o[w.a][w.b] = w.s0 + (w.s1 - w.s0) * e; if (k >= 1) tweens.splice(i, 1);
      }
      const p = orbit;
      cam.position.set(p.dist * Math.sin(p.ph) * Math.sin(p.th), p.y + p.dist * Math.cos(p.ph), p.dist * Math.sin(p.ph) * Math.cos(p.th));
      cam.lookAt(0, p.y, 0);
      ren.render(scene, cam);
      const W = el.clientWidth, H = el.clientHeight, v = new THREE.Vector3();
      tags.forEach(t => { v.copy(t.v); t.obj.localToWorld(v); v.project(cam); t.el.style.transform = `translate(${(v.x + 1) / 2 * W - 13}px,${(1 - v.y) / 2 * H - 13}px)`; });
      requestAnimationFrame(loop);
    })(last);
  }
  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; ren.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }

  const FEATURES = [
    { k: 'clamp', name: 'Bag clamp', ico: '🗜️' },
    { k: 'bags', name: 'Bag dispenser', ico: '🧻' },
    { k: 'pedal', name: 'Foot pedal', ico: '🦶' },
    { k: 'wheels', name: 'Wheels', ico: '🛞' },
    { k: 'bins', name: 'Two bins: blue recycling, black trash', ico: '♻️' },
  ];

  T.page = function (n) {
    const D = window.DESIGNS, d = D[n - 1], shot = /shot/.test(location.search);
    document.title = d.name + ' · Trash can idea ' + n;
    const prev = n > 1 ? `idea-${n - 1}.html` : null, next = n < D.length ? `idea-${n + 1}.html` : null;
    document.body.innerHTML = `
      <header><a href="index.html">← All 7 ideas</a><span class="pager">${prev ? `<a href="${prev}">‹ Idea ${n - 1}</a>` : ''}<b>Idea ${n} of ${D.length}</b>${next ? `<a href="${next}">Idea ${n + 1} ›</a>` : ''}</span></header>
      <main>
        <div class="hero"><h1>${d.name}</h1><p>${d.pitch}</p></div>
        <section class="stage"><div id="view"></div>
          <div class="bar"><button id="ghostBtn">👁 See inside</button><button id="allBtn">▶ Show everything</button><span>Drag to turn · scroll to zoom · tap a number</span></div></section>
        <aside class="feats">${FEATURES.map((f, i) => `
          <div class="feat"><div class="num">${i + 1}</div><div><h3>${f.ico} ${f.name}</h3><p>${d.f[f.k]}</p>
          <button data-k="${f.k}">Show me</button></div></div>`).join('')}</aside>
        <section class="notes">
          <div><h4>Size</h4><p>${d.size}</p></div>
          <div><h4>What's good</h4><ul>${d.good.map(x => `<li>${x}</li>`).join('')}</ul></div>
          <div><h4>Watch out</h4><ul>${d.watch.map(x => `<li>${x}</li>`).join('')}</ul></div>
          <div><h4>Printing on the 30 cm printer</h4><p>${d.print}</p></div>
        </section>
        ${d.detail ? `<section class="detail">${d.detail}</section>` : ''}
      </main>`;
    if (shot) document.body.classList.add('shot');
    setup(document.getElementById('view'), d);
    document.querySelectorAll('.feat button').forEach(b => b.onclick = () => run(b.dataset.k));
    let g = false; document.getElementById('ghostBtn').onclick = () => ghost(g = !g);
    document.getElementById('allBtn').onclick = () => {
      Object.keys(state).forEach(k => state[k] && run(k));
      ['pedal', 'clamp', 'bags'].forEach((k, i) => setTimeout(() => run(k), i * 1300));
      setTimeout(() => ['pedal', 'clamp', 'bags'].forEach(run), 4600);
      setTimeout(() => run('wheels'), 5600); setTimeout(() => run('wheels'), 7600);
    };
    if (d.detailInit) d.detailInit(T);
    const m = location.search.match(/run=([a-z,]+)/); if (m) m[1].split(',').forEach(run);
    if (/ghost/.test(location.search)) ghost(true);
  };
  window.T = T;
})();
