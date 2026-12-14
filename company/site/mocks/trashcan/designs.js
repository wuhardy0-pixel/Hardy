// The 7 brainstorm ideas. Each build() draws the can with T (see trash.js) and wires the 5 "Show me" actions.
window.DESIGNS = [
// ───────────────────────── 1 ─────────────────────────
{ name: 'Twin Tower', pitch: 'The classic step can, doubled: one body, two lids, two coloured pedals. Step on blue for recycling, black for trash.',
  size: 'About 58 wide × 42 deep × 66 tall cm. Each bin holds about 40 litres.',
  f: { clamp: 'A metal-look frame on a hinge sits on top of each bin. Fold the bag over the rim, drop the frame and it pinches the bag all the way round, so it cannot slide down.',
       bags: 'A slim cassette on the right side holds a roll of bags. Pull the next one up through the slot on top, tear, done.',
       pedal: 'Two pedals, coloured to match: blue opens the recycling lid, black opens the trash lid. Each lid closes slowly on its own.',
       wheels: 'Four small swivel casters hidden under the base. Two of them lock so it does not roll when you step on a pedal.',
       bins: 'Two equal bins side by side. Each lifts straight out by its rim to empty.' },
  good: ['Easiest to understand: everyone knows a step can', 'Can never mix up the bins: the pedal colour tells you'],
  watch: ['Wide: needs about 60 cm of free wall', 'Two pedals and two lid springs means more parts'],
  print: 'Too big for one print. Body in about 8 flat panels that slide together, each bin in 2 halves. Pedals, hinges, clamps and casters fit on the bed in one go.',
  cam: { dist: 160, y: 32 },
  build(T) {
    const { C } = T, cw = [[-25, -17], [25, -17], [-25, 17], [25, 17]].map(([x, z]) => T.caster([x, 0, z]));
    T.rbox(58, 6, 42, 4, C.shell2, [0, 3.3, 0]);
    T.tube(58, 42, 54, 1.2, 4, C.shell, [0, 9.3, 0], null, { ghost: 1 });
    const bins = T.group();
    const bb = T.bin(25, 36, 48, C.blue, [-13.5, 10, 0], bins); T.bin(25, 36, 48, C.black, [13.5, 10, 0], bins);
    T.liner(25, 36, 53.5, -13.5, 0, bins); T.liner(25, 36, 53.5, 13.5, 0, bins);
    const cl = [-13.5, 13.5].map(x => { const p = T.pivot([x, 58.6, -19.2], bins); T.tube(27.6, 38.4, 1.4, 1.7, 3.4, C.steel, [0, 0, 19.2], p, { metal: 0.4 }); return p; });
    const lids = [[-14.6, C.blue], [14.6, C.black]].map(([x, c]) => { const p = T.pivot([x, 63.3, -21]); T.rbox(28.6, 1.8, 42, 3, c, [0, 0, 21], p); return p; });
    const peds = [[-13.5, C.blue], [13.5, C.black]].map(([x, c]) => { const p = T.pivot([x, 5, 21]); T.box(11, 1.6, 7, c, [0, 0, 3.5], p); return p; });
    const cas = T.rbox(5, 34, 30, 2, C.shell2, [31.5, 18, 0]);
    T.box(1.2, 0.3, 22, C.rubber, [31.5, 52.1, 0]);
    const bag = T.bagStrip(20, [31.5, 52.2, 0], null, 'yz');
    T.act('clamp', [...cl.map(p => ({ o: p, p: 'rotation.x', v: -1.1 })), ...lids.map(p => ({ o: p, p: 'rotation.x', v: -1.3, d: 0.5 }))]);
    T.act('bags', [{ o: bag, p: 'scale.y', v: 18, d: 1 }]);
    T.act('pedal', [{ o: peds[0], p: 'rotation.x', v: 0.3, d: 0.3 }, { o: lids[0], p: 'rotation.x', v: -1.3, delay: 0.15 },
                    { o: peds[1], p: 'rotation.x', v: 0.3, d: 0.3, delay: 0.7 }, { o: lids[1], p: 'rotation.x', v: -1.3, delay: 0.85 }]);
    T.act('wheels', T.roll(30, 'x', cw));
    T.act('bins', [...lids.map(p => ({ o: p, p: 'rotation.x', v: -1.3 })), { o: bins, p: 'position.y', v: 36, d: 1, delay: 0.5 }]);
    T.tag(1, cl[0].children[0], [0, 1.5, 19]); T.tag(2, cas, [2.5, 30, 0]); T.tag(3, peds[0].children[0], [0, 1, 3]);
    T.tag(4, cw[3], [0, 0, 1]); T.tag(5, bb, [0, 30, 18]);
  } },

// ───────────────────────── 2 ─────────────────────────
{ name: 'Butterfly', pitch: 'One wide pedal opens both lids like wings from the middle. The bag roll lives in the ridge between them, right where your hand already is.',
  size: 'About 60 wide × 38 deep × 60 tall cm. Lower and wider, fits under a counter overhang.',
  f: { clamp: 'Each bin wears a snap collar. Pull the bag over the rim, push the collar down and it clicks on, trapping the bag edge all round.',
       bags: 'The roll of bags sits inside the orange ridge across the top. The next bag hangs out of the front of the ridge: pull and tear.',
       pedal: 'One wide pedal in the middle opens both wings at once, so you can sort two things in one go.',
       wheels: 'Two big wheels at the back, like a dolly. Tip it back a little and roll it to the curb or the cupboard.',
       bins: 'Blue on the left, black on the right, each under its own wing.' },
  good: ['Both bins open with one step', 'Bags are always in sight, never at the bottom of a drawer', 'Big rear wheels handle steps and carpets'],
  watch: ['Wings need about 30 cm free above the can', 'Opens both even when you only need one'],
  print: 'Body in about 8 panels; the ridge prints in 2 long halves (the longest part, 38 cm, goes corner to corner on the bed). Wheels print in 2 halves around a metal axle.',
  cam: { dist: 165, y: 30 },
  build(T) {
    const { C } = T;
    const rw = [-1, 1].map(s => T.wheel(5.5, 3, [s * 31.8, 5.5, -14], null, 'x'));
    [-1, 1].forEach(s => T.rbox(6, 4, 6, 1.5, C.rubber, [s * 25, 0, 14]));
    T.rbox(60, 4, 38, 4, C.shell2, [0, 4, 0]);
    T.tube(60, 38, 46, 1.2, 4, C.shell, [0, 8, 0], null, { ghost: 1 });
    const spine = T.rbox(7, 5, 38, 2, C.accent, [0, 54, 0]);
    const bag = T.bagStrip(5.5, [0, 56.5, 19.3], null, 'xy', true, 2);
    const bins = T.group();
    const bb = T.bin(26, 33, 42, C.blue, [-15, 9, 0], bins); T.bin(26, 33, 42, C.black, [15, 9, 0], bins);
    T.liner(26, 33, 47, -15, 0, bins); T.liner(26, 33, 47, 15, 0, bins);
    const col = [-15, 15].map(x => T.tube(28.6, 35.6, 3, 1.4, 3.4, C.steel, [x, 49, 0], bins, { metal: 0.4 }));
    const lw = T.pivot([-30, 54, 0]); T.rbox(26.4, 1.8, 38, 3, C.blue, [13.2, 0, 0], lw);
    const rwg = T.pivot([30, 54, 0]); T.rbox(26.4, 1.8, 38, 3, C.black, [-13.2, 0, 0], rwg);
    const ped = T.pivot([0, 4.5, 19]); T.box(18, 1.6, 7, C.accent, [0, 0, 3.5], ped);
    const open = (dl = 0) => [{ o: lw, p: 'rotation.z', v: 1.25, delay: dl }, { o: rwg, p: 'rotation.z', v: -1.25, delay: dl }];
    T.act('clamp', [...open(), ...col.map(c => ({ o: c, p: 'position.y', v: 58, delay: 0.5 }))]);
    T.act('bags', [{ o: bag, p: 'scale.y', v: 16, d: 1 }]);
    T.act('pedal', [{ o: ped, p: 'rotation.x', v: 0.28, d: 0.3 }, ...open(0.15)]);
    T.act('wheels', T.roll(-30, 'z', rw));
    T.act('bins', [...open(), { o: bins, p: 'position.y', v: 32, d: 1, delay: 0.5 }]);
    T.tag(1, col[0], [0, 3, 17]); T.tag(2, spine, [0, 5, 19]); T.tag(3, ped.children[0], [0, 1, 3]);
    T.tag(4, rw[1], [2, 0, 0]); T.tag(5, bb, [0, 28, 16]);
  } },

// ───────────────────────── 3 ─────────────────────────
{ name: 'Round Moon', pitch: 'A round can split into two half-moon bins. A twist ring locks the bags, and spare bags live hidden in the base, feeding up through the floor.',
  size: 'About 46 across × 66 tall cm. Round, so it fits in a corner and has no sharp edges.',
  f: { clamp: 'A twist ring sits just under the lid. Fold the bags over, turn the ring a quarter and its tabs pinch both bags against the wall.',
       bags: 'A pack of bags is stored in the base. When you lift out a full bag, the next one is already threaded up through a slot in the floor, ready to open.',
       pedal: 'One pedal lifts the round lid. The lid is two colours (blue half, black half) so you see which side is which.',
       wheels: 'Three hidden ball wheels under the base. It glides in any direction, no visible wheels.',
       bins: 'Two half-moon bins, blue and black, back to back. Each lifts out with its own handle.' },
  good: ['Spare bag is always already in place', 'Looks calm and tidy, no corners', 'Ball wheels go any direction'],
  watch: ['Half-moon bins need half-moon bags (or normal bags folded)', 'One lid opens both sides'],
  print: 'The round wall prints as 4 curved quarters; the base in 2 halves. Half-moon bins in 2 pieces each. The twist ring prints in 2 halves that click together.',
  cam: { dist: 150, y: 32 },
  build(T) {
    const { C } = T;
    [90, 210, 330].forEach(a => T.sphere(1.3, C.rubber, [17 * Math.cos(a * Math.PI / 180), 1.3, 17 * Math.sin(a * Math.PI / 180)]));
    T.cyl(23, 6, C.shell2, [0, 5.6, 0]);
    T.box(1.6, 0.2, 30, C.rubber, [0, 8.65, 0]);
    T.ringTube(23, 1, 56, C.shell, [0, 8.6, 0], null, { ghost: 1 });
    const bins = T.group();
    const D = (cx, r, left) => { const s = new THREE.Shape(); s.moveTo(cx, -r); if (left) s.absarc(cx, 0, r, 1.5 * Math.PI, 0.5 * Math.PI, true); else s.absarc(cx, 0, r, -0.5 * Math.PI, 0.5 * Math.PI, false); s.lineTo(cx, -r); return s; };
    const half = (left, c) => {
      const g = T.group([0, 9.4, 0], bins), sg = left ? -1 : 1, o = D(sg * 1.2, 20.5, left), h = D(sg * 2, 18.9, left);
      o.holes.push(h); T.extrude(o, 46, c, [0, 0, 0], g); T.extrude(D(sg * 1.2, 20.5, left), 0.8, c, [0, 0, 0], g);
      T.box(1, 1, 8, C.steel, [sg * 2.6, 44, 0], g); return g;
    };
    const bb = half(true, C.blue); half(false, C.black);
    const ring = T.group([0, 61, 0], bins); T.ringTube(21.9, 1.4, 2, C.steel, [0, 0, 0], ring, { metal: 0.4 });
    [0, 90, 180, 270].forEach(a => { const r = a * Math.PI / 180; T.box(3, 1.6, 1.6, C.accent, [21 * Math.cos(r), 1, 21 * Math.sin(r)], ring).rotation.y = -r; });
    const bag = T.bagStrip(26, [0, 8.8, 0], null, 'yz', false, 1);
    const lid = T.pivot([0, 64.6, -23]);
    const HD = (left) => { const s = new THREE.Shape(), x = left ? -0.15 : 0.15; s.moveTo(x, -23.4); if (left) s.absarc(x, 0, 23.4, 1.5 * Math.PI, 0.5 * Math.PI, true); else s.absarc(x, 0, 23.4, -0.5 * Math.PI, 0.5 * Math.PI, false); s.lineTo(x, -23.4); return s; };
    T.extrude(HD(true), 2, C.blue, [0, 0, 23], lid); T.extrude(HD(false), 2, C.black, [0, 0, 23], lid);
    const ped = T.pivot([0, 4, 22]); T.box(14, 1.6, 7, C.accent, [0, 0, 3.5], ped);
    T.act('clamp', [{ o: lid, p: 'rotation.x', v: -1.25 }, { o: ring, p: 'rotation.y', v: 0.8, delay: 0.5, d: 0.8 }, { o: ring, p: 'position.y', v: 59.5, delay: 0.5, d: 0.8 }]);
    T.act('bags', [{ o: lid, p: 'rotation.x', v: -1.25 }, { o: bag, p: 'scale.y', v: 54, d: 1.4, delay: 0.4 }]);
    T.act('pedal', [{ o: ped, p: 'rotation.x', v: 0.3, d: 0.3 }, { o: lid, p: 'rotation.x', v: -1.25, delay: 0.15 }]);
    T.act('wheels', [...T.roll(28, 'x', []), { o: T.root, p: 'rotation.y', v: 0.6, d: 1.6 }]);
    T.act('bins', [{ o: lid, p: 'rotation.x', v: -1.25 }, { o: bins, p: 'position.y', v: 36, d: 1, delay: 0.5 }]);
    T.tag(1, ring, [0, 2, 22]); T.tag(2, bag, [0, 0.5, 13]); T.tag(3, ped.children[0], [0, 1, 3]);
    T.tag(4, T.group([0, 1, 0]), [0, 0, 17]); T.tag(5, bb, [-10, 30, 14]);
  } },

// ───────────────────────── 4 ─────────────────────────
{ name: 'Roller', pitch: 'Built like a carry-on suitcase: pull up the handle, tip it back on two big wheels and roll it out to the curb.',
  size: 'About 46 wide × 36 deep × 66 tall cm (handle adds 22 cm when pulled up).',
  f: { clamp: 'Flip-down cam levers on the front and back of each rim. Push a lever down and it presses the bag tight to the rim, like closing a bike quick-release.',
       bags: 'A flat bag cassette rides on the back between the handle rails. Pull the next bag up out of its top slot.',
       pedal: 'One front pedal opens the whole lid (blue half and black half together).',
       wheels: 'Two large rear wheels, plus the pull-up handle, so even a full can rolls easily over door steps.',
       bins: 'Two narrow bins side by side: blue recycling and black trash.' },
  good: ['Best for carrying out to the bins outside', 'Handle hides away when not in use'],
  watch: ['Narrow bins: about 30 litres each', 'Front feet scrape if you drag it without tipping'],
  print: 'Body in about 7 panels. Handle rails are bought aluminium tubes (printing them would bend); grips, levers and cassette print in one go.',
  cam: { dist: 155, y: 34 },
  build(T) {
    const { C } = T;
    const rw = [-1, 1].map(s => T.wheel(6.5, 3.5, [s * 22.9, 6.5, -12], null, 'x'));
    [-1, 1].forEach(s => T.rbox(5, 3, 5, 1, C.rubber, [s * 16, 0, 13]));
    T.rbox(42, 3, 34, 4, C.shell2, [0, 3, 0]);
    T.tube(42, 34, 58, 1.2, 4, C.shell, [0, 6, 0], null, { ghost: 1 });
    [-1, 1].forEach(s => T.box(3, 40, 2, C.shell2, [s * 14, 42, -18]));
    const H = T.group([0, 0, -18.4]);
    [-1, 1].forEach(s => T.cyl(0.8, 40, C.steel, [s * 14, 44, -0.6], H, { metal: 0.6 }));
    T.box(31, 2.6, 2.6, C.rubber, [0, 64.5, -0.6], H);
    const cas = T.rbox(20, 26, 4, 1.5, C.shell2, [0, 24, -20.2]);
    T.box(16, 0.3, 1.2, C.rubber, [0, 50.1, -20.2]);
    const bag = T.bagStrip(15, [0, 50.2, -20.2]);
    const bins = T.group();
    const bb = T.bin(19, 30, 52, C.blue, [-10, 7, 0], bins); T.bin(19, 30, 52, C.black, [10, 7, 0], bins);
    T.liner(19, 30, 55, -10, 0, bins); T.liner(19, 30, 55, 10, 0, bins);
    const lev = [];
    [-10, 10].forEach(x => [1, -1].forEach(s => { const p = T.pivot([x, 59.3, s * 15.2], bins); T.box(6, 0.9, 3, C.accent, [0, 0.45, s * -1.2], p); lev.push([p, s]); }));
    const lid = T.pivot([0, 64, -17]);
    T.rbox(20.6, 1.8, 34, 3, C.blue, [-10.4, 0, 17], lid); T.rbox(20.6, 1.8, 34, 3, C.black, [10.4, 0, 17], lid);
    const ped = T.pivot([0, 4, 17]); T.box(16, 1.6, 6, C.accent, [0, 0, 3], ped);
    T.act('clamp', [{ o: lid, p: 'rotation.x', v: -1.3 }, ...lev.map(([p, s], i) => ({ o: p, p: 'rotation.x', v: s * 1.3, delay: 0.5 + i * 0.12, d: 0.4 }))]);
    T.act('bags', [{ o: bag, p: 'scale.y', v: 16, d: 1 }]);
    T.act('pedal', [{ o: ped, p: 'rotation.x', v: 0.3, d: 0.3 }, { o: lid, p: 'rotation.x', v: -1.3, delay: 0.15 }]);
    T.act('wheels', [{ o: H, p: 'position.y', v: 22, d: 0.8 }, ...T.roll(-30, 'z', rw, 0.9)]);
    T.act('bins', [{ o: lid, p: 'rotation.x', v: -1.3 }, { o: bins, p: 'position.y', v: 38, d: 1, delay: 0.5 }]);
    T.tag(1, lev[0][0], [0, 0, -1]); T.tag(2, cas, [0, 20, -2]); T.tag(3, ped.children[0], [0, 1, 2]);
    T.tag(4, rw[1], [2, 0, 0]); T.tag(5, bb, [0, 34, 15]);
  } },

// ───────────────────────── 5 ─────────────────────────
{ name: 'Tilt-out Cabinet', pitch: 'Looks like a small kitchen cabinet. Tap a toe pedal and the front tips forward with the bin inside: no lid to hit the counter.',
  size: 'About 54 wide × 48 deep × 63 tall cm. Flat top works as a little shelf.',
  f: { clamp: 'Two magnetic bars per bin, front and back. Lay the bag over the rim and the bars snap down onto it with magnets.',
       bags: 'Tissue-box style slot on top. Folded bags pop up one at a time; pulling one brings the next one up.',
       pedal: 'A toe pedal under each door. Tap it and that door tips forward (blue or black), so you only open the one you need.',
       wheels: 'Four locking casters under the cabinet.',
       bins: 'Each bin rides on the back of its door: blue on the left, black on the right.' },
  good: ['Fits under a counter, nothing opens upward', 'Top is free for a fruit bowl or the bag box', 'Smells stay in a closed cabinet'],
  watch: ['Tipping bins need room in front (about 25 cm)', 'More hinges than the other ideas'],
  print: 'Cabinet sides, back and top are flat panels (about 10 pieces) that screw together; doors print flat in 2 pieces each. Easiest shape to print of the seven.',
  cam: { dist: 160, y: 32, th: 0.55 },
  build(T) {
    const { C } = T, g = { ghost: 1 };
    const cw = [[-22, -19], [22, -19], [-22, 19], [22, 19]].map(([x, z]) => T.caster([x, 0, z]));
    T.box(52, 1.5, 46, C.shell, [0, 4.05, 0], null, g);
    [-1, 1].forEach(s => T.box(1.5, 58, 46, C.shell, [s * 25.25, 32.3, 0], null, g));
    T.box(52, 58, 1.5, C.shell, [0, 32.3, -22.25], null, g);
    T.box(1, 56, 44, C.shell, [0, 32.3, -0.5], null, g);
    const top = T.box(54, 2, 48, C.shell2, [0, 62.3, 0]);
    T.box(14, 0.3, 1.6, C.rubber, [0, 63.4, 10]);
    const bag = T.bagStrip(12, [0, 63.5, 10]);
    const doors = [], bars = [];
    [[-1, C.blue], [1, C.black]].forEach(([s, c]) => {
      const p = T.pivot([s * 12.6, 5, 22.5]);
      T.box(24, 54, 1.6, c, [0, 27.5, 0.8], p); T.box(10, 1.2, 0.8, C.rubber, [0, 51, 1.8], p);
      const b = T.bin(21, 38, 46, c, [0, 1, -20], p); T.liner(21, 38, 43, 0, -20, p);
      [-1.6, -38.4].forEach(z => bars.push(T.box(22, 1.4, 1.8, C.steel, [0, 48.6, z], p, { metal: 0.5 })));
      const ped = T.pivot([s * 12.6, 3.6, 23.2]); T.box(9, 1.4, 5, C.accent, [0, 0, 2.5], ped);
      doors.push({ p, b, ped });
    });
    const tilt = (dl = 0) => doors.map(d => ({ o: d.p, p: 'rotation.x', v: 0.45, delay: dl, d: 0.8 }));
    T.act('clamp', [...tilt(), ...bars.map(b => ({ o: b, p: 'position.y', v: 55, delay: 0.7 }))]);
    T.act('bags', [{ o: bag, p: 'scale.y', v: 14, d: 1 }]);
    T.act('pedal', [{ o: doors[0].ped, p: 'rotation.x', v: 0.3, d: 0.3 }, { o: doors[0].p, p: 'rotation.x', v: 0.45, delay: 0.15, d: 0.8 },
                    { o: doors[1].ped, p: 'rotation.x', v: 0.3, d: 0.3, delay: 0.8 }, { o: doors[1].p, p: 'rotation.x', v: 0.45, delay: 0.95, d: 0.8 }]);
    T.act('wheels', T.roll(30, 'x', cw));
    T.act('bins', tilt());
    T.tag(1, bars[0], [-8, 1, 0]); T.tag(2, bag, [0, 1, 0]); T.tag(3, doors[0].ped.children[0], [0, 1, 2]);
    T.tag(4, cw[3], [0, 0, 1]); T.tag(5, doors[0].p.children[0], [0, 10, 1]);
  } },

// ───────────────────────── 6 ─────────────────────────
{ name: 'Slim Line', pitch: 'Made for narrow kitchens: only 30 cm wide. Trash in front, recycling behind, and a bag drawer in the base.',
  size: 'About 30 wide × 58 deep × 66 tall cm. Slides into the gap beside the fridge.',
  f: { clamp: 'Four twist hooks on the corners of each bin. Wrap the bag corners over the rim and turn the hooks a quarter to hold them.',
       bags: 'A shallow drawer in the base holds folded bags. It slides out from the side, so it works even in a tight gap.',
       pedal: 'Front pedal (black) opens the front trash lid to the side. A side pedal (blue) opens the recycling lid at the back.',
       wheels: 'Four casters, so you can pull it out of the gap to clean behind it.',
       bins: 'Black trash bin in front (used most), blue recycling bin behind it.' },
  good: ['Fits places the other ideas cannot', 'The bin you use most is closest'],
  watch: ['The back lid is harder to reach if the can is deep in a gap', 'Side pedal needs a little space on the right'],
  print: 'Body in about 6 tall narrow panels; the bins are narrow enough to print in 2 pieces each. Drawer prints in one piece.',
  cam: { dist: 170, y: 32, th: 1.0 },
  build(T) {
    const { C } = T, g = { ghost: 1 };
    const cw = [[-11, -24], [11, -24], [-11, 24], [11, 24]].map(([x, z]) => T.caster([x, 0, z]));
    T.rbox(30, 7, 58, 4, C.shell2, [0, 3.3, 0], null, g);
    const dr = T.group();
    T.box(2, 5, 50, C.accent, [-15.4, 6.8, 0], dr); T.box(24, 4, 48, C.shell2, [-2, 6.3, 0], dr);
    T.box(18, 2.2, 40, C.bag, [-2, 8.4, 0], dr, { a: 0.85 });
    T.tube(30, 58, 54, 1.2, 4, C.shell, [0, 10.3, 0], null, g);
    const bins = T.group();
    const kb = T.bin(27, 26, 48, C.black, [0, 11, 14], bins), bb = T.bin(27, 26, 48, C.blue, [0, 11, -14], bins);
    T.liner(27, 26, 54, 0, 14, bins); T.liner(27, 26, 54, 0, -14, bins);
    const hooks = [];
    [14, -14].forEach(z => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const p = T.pivot([sx * 11.6, 59.6, z + sz * 12.6], bins); T.box(3, 0.9, 1, C.accent, [0, 0, 0], p); hooks.push(p);
    }));
    const fl = T.pivot([-15, 64.3, 14.5]); T.rbox(30, 1.8, 29, 3, C.black, [15, 0, 0], fl);
    const bl = T.pivot([0, 64.3, -29]); T.rbox(30, 1.8, 29, 3, C.blue, [0, 0, 14.5], bl);
    const fp = T.pivot([0, 4, 29]); T.box(14, 1.6, 6, C.black, [0, 0, 3], fp);
    const sp = T.pivot([15.2, 4, -14]); T.box(6, 1.6, 12, C.blue, [3, 0, 0], sp);
    T.act('clamp', [{ o: fl, p: 'rotation.z', v: 1.3 }, { o: bl, p: 'rotation.x', v: -1.3 }, ...hooks.map((h, i) => ({ o: h, p: 'rotation.y', v: Math.PI / 2, delay: 0.5 + i * 0.06, d: 0.4 }))]);
    T.act('bags', [{ o: dr, p: 'position.x', v: -20, d: 1 }]);
    T.act('pedal', [{ o: fp, p: 'rotation.x', v: 0.3, d: 0.3 }, { o: fl, p: 'rotation.z', v: 1.3, delay: 0.15 },
                    { o: sp, p: 'rotation.z', v: -0.3, d: 0.3, delay: 0.8 }, { o: bl, p: 'rotation.x', v: -1.3, delay: 0.95 }]);
    T.act('wheels', T.roll(30, 'x', cw));
    T.act('bins', [{ o: fl, p: 'rotation.z', v: 1.3 }, { o: bl, p: 'rotation.x', v: -1.3 }, { o: bins, p: 'position.y', v: 34, d: 1, delay: 0.5 }]);
    T.tag(1, hooks[2], [0, 1, 0]); T.tag(2, dr.children[0], [-1, 0, 10]); T.tag(3, fp.children[0], [0, 1, 2]);
    T.tag(4, cw[2], [0, 0, 1]); T.tag(5, kb, [0, 30, 13]);
  } },

// ───────────────────────── 7 ─────────────────────────
{ name: 'Chomper', pitch: 'The fun one: a friendly monster with two mouths. Step on its big toe and the blue or black mouth opens wide. Kids actually want to feed it.',
  size: 'About 54 wide × 44 deep × 64 tall cm. Colour of the body can be anything.',
  f: { clamp: 'A white "jaw ring" of teeth lies on top of both bin rims. Fold the bag over the rim, close the jaw, and each tooth pushes the bag into a groove under the rim. Two magnets hold the jaw shut. Details below.',
       bags: 'Its pink tongue is the dispenser: the next bag rolls out of its mouth slot over the tongue. Pull and tear.',
       pedal: 'The orange big toe is the pedal. Step on it and the mouths open.',
       wheels: 'Casters hidden inside its four feet, so it looks like it walks.',
       bins: 'Blue mouth eats recycling, black mouth eats trash. Each bin lifts out.' },
  good: ['Makes sorting a game for kids', 'Most likely to sell as a shop product', 'Teeth clamp is easy to see and use'],
  watch: ['Rounded body is harder to clean in the corners', 'Not everyone wants a monster in the kitchen'],
  print: 'Body in about 8 curved panels; lids, eyes and teeth print separately in colour. The jaw ring (48 × 36 cm) is too big for the bed, so it prints as 2 halves that screw together along the middle bar. Feet print around their casters.',
  cam: { dist: 160, y: 32 },
  build(T) {
    const { C } = T;
    const fw = [[-18, -12], [18, -12], [-18, 12], [18, 12]].map(([x, z]) => { T.rbox(12, 4.5, 14, 4, C.mint2, [x, 1.4, z]); return T.wheel(1.6, 2, [x, 1.6, z], null, 'z'); });
    T.rbox(52, 1.5, 40, 8, C.mint, [0, 6, 0], null, { ghost: 1 });
    T.tube(52, 40, 52, 1.4, 8, C.mint, [0, 6, 0], null, { ghost: 1 });
    // bins: 21 wide x 31 deep, lip outer face at x = ±23.6 / ±1.2 and z = ±16.2, lip top at y 51.5
    const bins = T.group();
    const bb = T.bin(21, 31, 44, C.blue, [-12.4, 7.5, 0], bins); T.bin(21, 31, 44, C.black, [12.4, 7.5, 0], bins);
    T.liner(21, 31, 46.6, -12.4, 0, bins); T.liner(21, 31, 46.6, 12.4, 0, bins);
    // tooth positions (world x, z) round both rims + the middle
    const teeth = [];
    for (const x of [-20.5, -15.5, -10.5, -5.5, 5.5, 10.5, 15.5, 20.5]) teeth.push([x, 16.9, 'z'], [x, -16.9, 'z']);
    for (const z of [-11, -5.5, 0, 5.5, 11]) teeth.push([-24.3, z, 'x'], [24.3, z, 'x'], [0, z, 'm']);
    // grooves in the bin lips, under every tooth
    teeth.forEach(([x, z, k]) => {
      if (k === 'm') { T.box(2.6, 0.9, 1.4, 0x111318, [0, 50.4, z], bins); return; }
      T.box(k === 'z' ? 1.6 : 0.5, 0.9, k === 'z' ? 0.5 : 1.6, 0x111318, [x * (k === 'x' ? 0.977 : 1), 50.4, k === 'z' ? Math.sign(z) * 16.25 : z], bins);
    });
    const jaw = T.pivot([0, 51.6, -17.9]);
    const ring = T.tube(49, 35.8, 1.2, 1.4, 6, C.white, [0, 0, 17.9], jaw);
    T.box(2.4, 1.2, 33, C.white, [0, 0.6, 17.9], jaw);
    teeth.forEach(([x, z]) => { T.cyl(0.75, 1.8, C.white, [x, -0.9, z + 17.9], jaw); T.sphere(0.75, C.white, [x, -1.8, z + 17.9], jaw); });
    const chin = T.rbox(7, 1.2, 2.2, 0.8, C.white, [0, 0, 36.6], jaw); T.box(3, 0.5, 1, C.accent, [0, 1.3, 37.2], jaw);
    [-8, 8].forEach(x => T.cyl(0.6, 0.35, C.steel, [x, -0.2, 35], jaw, { metal: 0.6 }));
    [-17, 17].forEach(x => T.cyl(0.7, 3, C.steel, [x, 0.6, 0], jaw, { metal: 0.6 }, 'x'));
    const lids = [[-13.2, C.blue], [13.2, C.black]].map(([x, c]) => {
      const p = T.pivot([x, 58, -20]); T.rbox(25.6, 3, 40, 9, c, [0, 0, 20], p);
      [-5.5, 5.5].forEach(ex => { T.sphere(3.4, C.white, [ex, 4.2, 9], p); T.sphere(1.6, C.black, [ex, 5.6, 11.6], p); });
      for (let i = 0; i < 4; i++) T.cone(1.1, 2.6, C.white, [-7.5 + i * 5, -1.1, 38], p, {}, true);
      return p;
    });
    T.rbox(14, 3, 2.4, 1, 0x7a2a3c, [0, 26, 20.4]);
    T.box(9, 0.8, 5, C.pink, [0, 26.6, 23.2]);
    const bag = T.bagStrip(9, [0, 27.6, 21.9], null, 'xy', true, 1);
    const toe = T.pivot([0, 3, 20]); T.rbox(16, 2.4, 7, 3, C.accent, [0, 0, 3.5], toe);
    const open = (dl = 0) => lids.map((p, i) => ({ o: p, p: 'rotation.x', v: -1.15, delay: dl + i * 0.15 }));
    T.act('clamp', [...open(), { o: jaw, p: 'rotation.x', v: -1.0, delay: 0.5 }]);
    T.act('bags', [{ o: bag, p: 'scale.y', v: 14, d: 1 }]);
    T.act('pedal', [{ o: toe, p: 'rotation.x', v: 0.3, d: 0.3 }, ...open(0.15)]);
    T.act('wheels', T.roll(30, 'x', fw));
    T.act('bins', [...open(), { o: jaw, p: 'rotation.x', v: -1.0, delay: 0.3 }, { o: bins, p: 'position.y', v: 34, d: 1, delay: 0.7 }]);
    T.act('zoom', [...open(), { o: T.view, p: 'orbit.dist', v: 100, d: 1.2 }, { o: T.view, p: 'orbit.y', v: 46, d: 1.2 }, { o: T.view, p: 'orbit.ph', v: 0.95, d: 1.2 }, { o: T.view, p: 'orbit.th', v: 0.35, d: 1.2 }]);
    T.tag(1, chin, [0, 1.2, 1]); T.tag(2, bag, [0, -1, 0.5]); T.tag(3, toe.children[0], [0, 2.4, 4]);
    T.tag(4, fw[3], [0, 0, 7]); T.tag(5, bb, [0, 30, 16]);
  },
  detail: `
  <h2>How Chomper's teeth clamp works</h2>
  <p class="dlead">The problem: a full bag gets heavy, its edge slips over the rim and the whole bag slides down into the bin. Chomper stops that with a <b>jaw ring</b>, a white frame with teeth that lies on top of both bins. The bag is not squeezed flat. It is <b>bent into a zig-zag</b> around each tooth, and a bent bag cannot slide.</p>
  <div class="dgrid">
    <figure class="dcard">
      <div class="steps" id="cSteps"><button data-s="1" class="on">1 · Slipping</button><button data-s="2">2 · Fold over</button><button data-s="3">3 · Bite</button><button data-s="4">4 · Pull test</button></div>
      <svg id="cut" data-step="1" viewBox="0 0 520 400" role="img" aria-label="Cut-through view of the bin rim, bag and tooth">
        <rect x="300" y="20" width="12" height="380" fill="#86cdb0"/><text x="318" y="390" class="lb">Chomper's outer body</text>
        <polygon class="bin" points="196,102 244,102 244,124 239,126 239,136 244,138 244,160 236,160 236,110 204,110 204,400 196,400"/>
        <rect x="214" y="102" width="14" height="3" fill="#8a929c"/>
        <path class="bag b1" d="M191,400 L191,215 Q190,190 172,205 Q160,214 165,236"/>
        <path class="bag b2" d="M191,400 L191,99 L247,99 L247,205"/>
        <path class="bag b3" d="M191,400 L191,99 L247,99 L247,121 L241.5,125 L241.5,137 L247,141 L247,205"/>
        <g class="jaw">
          <rect x="150" y="84" width="112" height="12" rx="3" fill="#fafafa" stroke="#9aa3ad"/>
          <path d="M250,96 L262,96 L262,150 Q256,158 250,150 L250,139 L245.5,135 L245.5,127 L250,123 Z" fill="#fafafa" stroke="#9aa3ad"/>
          <rect x="214" y="92" width="14" height="4" fill="#8a929c"/>
        </g>
        <g class="ar a1"><path d="M178,250 l0,40" /><path d="M171,282 l7,10 l7,-10"/><text x="60" y="300" class="lb red">bag edge slides in</text></g>
        <g class="ar a4"><path d="M140,250 l0,70"/><path d="M133,312 l7,10 l7,-10"/><text x="40" y="345" class="lb">heavy trash pulls</text></g>
        <g class="lbls">
          <text x="20" y="150" class="lb">bin wall</text><path class="ld" d="M80,146 L195,170"/>
          <text x="255" y="232" class="lb">bag</text><path class="ld" d="M262,226 L249,200"/>
          <text x="330" y="132" class="lb">groove under the rim</text><path class="ld" d="M328,128 L242,131"/>
          <text x="330" y="60" class="lb j">jaw ring + tooth</text><path class="ld j" d="M328,56 L262,90"/>
          <text x="120" y="62" class="lb j">magnet</text><path class="ld j" d="M160,66 L216,92"/>
          <text x="60" y="112" class="lb">steel disc in rim</text><path class="ld" d="M160,108 L214,104"/>
        </g>
      </svg>
      <figcaption id="cCap"></figcaption>
    </figure>
    <figure class="dcard">
      <svg viewBox="0 0 520 330" role="img" aria-label="The jaw ring seen from above">
        <rect x="20" y="20" width="480" height="290" rx="40" fill="#86cdb0" opacity=".35"/>
        <rect x="52" y="60" width="200" height="226" rx="12" fill="#2f6fd6" opacity=".85"/>
        <rect x="268" y="60" width="200" height="226" rx="12" fill="#2a2b2f" opacity=".9"/>
        <rect x="46" y="54" width="428" height="238" rx="18" fill="none" stroke="#fafafa" stroke-width="12"/>
        <rect x="254" y="60" width="12" height="226" fill="#fafafa"/>
        <g id="topTeeth"></g>
        <rect x="235" y="290" width="50" height="16" rx="5" fill="#fafafa" stroke="#9aa3ad"/><rect x="250" y="300" width="20" height="5" fill="#f0a23a"/>
        <circle cx="180" cy="290" r="5" fill="#8a929c"/><circle cx="340" cy="290" r="5" fill="#8a929c"/>
        <rect x="110" y="44" width="30" height="10" fill="#8a929c"/><rect x="380" y="44" width="30" height="10" fill="#8a929c"/>
        <text x="260" y="36" class="lb c">back: 2 hinges (metal pins)</text>
        <text x="260" y="326" class="lb c">front: chin tab to lift · 2 magnets</text>
        <text x="152" y="180" class="lb c w">recycling</text><text x="368" y="180" class="lb c w">trash</text>
      </svg>
      <figcaption>Seen from above with the lids off. One ring covers both bins. The middle bar has teeth too, so the inner edges of both bags are held.</figcaption>
    </figure>
  </div>
  <div class="dgrid three">
    <div class="dcard"><h3>Changing the bag</h3><ol>
      <li>Step on the big toe. Both mouths open.</li>
      <li>Lift the jaw by its orange chin tab. It tips back against the open lids and stays up.</li>
      <li>Tie the old bag and lift it out. Pull a new bag from the tongue, open it into the bin and fold the top over the rim.</li>
      <li>Push the jaw down. The magnets click, and every tooth presses the bag into its groove. Close the lid.</li></ol></div>
    <div class="dcard"><h3>Why it holds but does not tear</h3><ul>
      <li><b>Bend, not squeeze.</b> The bag goes over the rim, into the groove and back out, like a rope around posts. Weight only makes the bends grip harder.</li>
      <li><b>Rounded teeth.</b> The tips are round, not pointed, and there is about a 0.6 mm gap between a tooth and its groove. The bag is pushed in, never pinched or cut.</li>
      <li><b>Held in 3 places.</b> Rim top under the ring, the groove, and the magnets (they hold through the thin bag, like a fridge magnet on paper).</li>
      <li>Ordinary kitchen bags work; no special bags needed.</li></ul></div>
    <div class="dcard"><h3>First-guess sizes</h3>
      <table class="mini"><tr><td>Jaw ring</td><td>48 × 36 cm, band 1.4 cm wide</td></tr>
      <tr><td>Teeth</td><td>31 teeth, about every 5 cm, 2.4 cm long</td></tr>
      <tr><td>Grooves</td><td>1.6 cm wide, 0.9 cm tall, 0.5 cm deep</td></tr>
      <tr><td>Tooth-to-groove gap</td><td>about 0.6 mm</td></tr>
      <tr><td>Magnets</td><td>2 bought discs, 10 mm × 3 mm</td></tr>
      <tr><td>Hinges</td><td>2 printed hinges, steel pin</td></tr></table>
      <p class="small">These are starting points. We'd set the real sizes on the 2D sheet and test a short piece of rim with a real bag first.</p></div>
  </div>
  <div class="zoom"><button id="zoomBtn">🔍 Zoom the 3D model to the teeth</button> <span>Shows the open jaw ring, its teeth and the dark grooves on the bin rims.</span></div>`,
  detailInit(T) {
    const caps = {
      1: '<b>Without a clamp:</b> the bag just hangs over the rim. As trash gets heavier, the edge slides over the rim and the bag drops inside.',
      2: '<b>Fold over:</b> open the new bag in the bin and fold its top over the rim, so it hangs down the outside.',
      3: '<b>Bite:</b> close the jaw ring. Each tooth pushes the bag into the groove under the rim, and the magnet clicks shut through the bag.',
      4: '<b>Pull test:</b> heavy trash pulls the bag down, but the bag is bent around the rim, into the groove and back out again. Those bends grip, so it cannot slide.' };
    const svg = document.getElementById('cut'), cap = document.getElementById('cCap');
    const set = s => { svg.dataset.step = s; cap.innerHTML = caps[s]; document.querySelectorAll('#cSteps button').forEach(b => b.classList.toggle('on', b.dataset.s == s)); };
    document.querySelectorAll('#cSteps button').forEach(b => b.onclick = () => set(+b.dataset.s)); set(+(location.search.match(/step=(\d)/) || [0, 1])[1]);
    // teeth dots on the top view
    const g = document.getElementById('topTeeth'), dot = (x, y) => g.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="#9aa3ad"/>`);
    [80, 125, 170, 215, 305, 350, 395, 440].forEach(x => { dot(x, 54); dot(x, 292); });
    [95, 132, 173, 214, 251].forEach(y => { dot(46, y); dot(474, y); dot(260, y); });
    let z = false; document.getElementById('zoomBtn').onclick = () => { z = !z; T.run('zoom'); if (T.state('clamp') !== z) setTimeout(() => T.run('clamp'), 300); document.getElementById('view').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  } },
];
