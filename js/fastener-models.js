import {
  THREE, createMaterialLibrary, makeLathe, makeThreadedRod, makeMachinedHexNut,
  makeBeveledExtrude,
} from './studio3d.js';

function polygon(radius, sides, Shape = THREE.Shape) {
  const shape = new Shape();
  for (let corner = 0; corner < sides; corner += 1) {
    const angle = Math.PI / 6 + corner * Math.PI * 2 / sides;
    const x = radius * Math.cos(angle);
    const y = radius * Math.sin(angle);
    if (corner) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  }
  shape.closePath();
  return shape;
}

function recess(radius, socket) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const cut = socket === 'hex' ? polygon(radius * 0.48, 6, THREE.Path) : new THREE.Path([
    new THREE.Vector2(-radius * 0.79, -radius * 0.18),
    new THREE.Vector2(radius * 0.79, -radius * 0.18),
    new THREE.Vector2(radius * 0.79, radius * 0.18),
    new THREE.Vector2(-radius * 0.79, radius * 0.18),
  ]);
  cut.closePath();
  shape.holes.push(cut);
  return shape;
}

function aroundAxis(shape, depth, bevel, material, y) {
  const mesh = makeBeveledExtrude(shape, depth, bevel, material, 4, 48);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function threadedSection(radius, turns, y, material, { top = true, bottom = true } = {}) {
  const rod = makeThreadedRod({
    radius, turns, pitch: 0.105, threadDepth: radius * 0.22, mat: material,
    chamferTop: top, chamferBottom: bottom,
  });
  rod.position.y = y;
  return rod;
}

export function buildSetScrew(point = 'C') {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  const radius = 0.29;
  const lower = -0.69;
  const profiles = {
    A: [[0.001, lower], [0.253, lower], [radius, lower + 0.045]],
    B: [[0.001, lower - 0.145], [0.095, lower - 0.135], [0.172, lower - 0.103], [0.247, lower - 0.051], [radius, lower + 0.015]],
    C: [[0.035, lower - 0.255], [0.045, lower - 0.25], [radius, lower + 0.035]],
    D: [[0.001, lower - 0.14], [0.15, lower - 0.14], [0.166, lower - 0.12], [0.166, lower], [radius, lower + 0.022]],
    E: [[0.001, lower - 0.29], [0.15, lower - 0.29], [0.166, lower - 0.27], [0.166, lower], [radius, lower + 0.022]],
  };
  group.add(threadedSection(radius, 13, 0, m.machinedAlloy, { top: false, bottom: false }));
  group.add(makeLathe(profiles[point], m.turnedEnd));
  group.add(aroundAxis(recess(radius * 0.96, 'hex'), 0.16, 0.011, m.machinedAlloy, 0.746));
  return group;
}

function buildMachineBolt() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  group.add(threadedSection(0.245, 15, -0.555, m.brushedSteel, { top: false }));
  group.add(makeLathe([[0.245, 0.16], [0.245, 0.86], [0.29, 0.94]], m.brushedSteel));
  group.add(aroundAxis(polygon(0.46, 6), 0.29, 0.043, m.machinedAlloy, 1.055));
  const nut = makeMachinedHexNut({ af: 0.83, height: 0.37, boreR: 0.257, mat: m.chrome, boreMat: m.darkSteel });
  group.add(nut);
  group.userData.demoLabel = 'Run nut up bolt';
  group.userData.demonstrate = (progress) => {
    nut.position.y = -1.17 + progress * 0.63;
    nut.rotation.y = progress * Math.PI * 12;
  };
  return group;
}

function buildCapScrew() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  group.add(threadedSection(0.235, 18, -0.37, m.brushedSteel, { top: false }));
  group.add(makeLathe([[0.23, 0.56], [0.37, 0.57], [0.42, 0.62], [0.42, 0.83], [0.38, 0.88]], m.knurledSteel));
  group.add(aroundAxis(recess(0.38, 'hex'), 0.14, 0.018, m.knurledSteel, 0.92));
  group.add(makeLathe([[0.001, 0.84], [0.29, 0.84], [0.29, 0.85], [0.001, 0.85]], m.darkSteel));
  return group;
}

function buildMachineScrew() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  group.add(threadedSection(0.205, 17, -0.25, m.brushedSteel, { top: false }));
  group.add(makeLathe([[0.197, 0.62], [0.205, 0.64], [0.414, 0.86], [0.001, 0.86]], m.chrome));
  group.add(aroundAxis(recess(0.414, 'slot'), 0.073, 0.012, m.chrome, 0.89));
  return group;
}

function buildStud() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  group.add(threadedSection(0.23, 9, -0.86, m.brushedSteel, { top: false }));
  group.add(makeLathe([[0.227, -0.40], [0.227, 0.40]], m.turnedEnd));
  group.add(threadedSection(0.23, 9, 0.86, m.brushedSteel, { bottom: false }));
  return group;
}

function buildDowel() {
  const { turnedEnd } = createMaterialLibrary();
  return makeLathe([
    [0.001, -1.15], [0.207, -1.15], [0.253, -1.1],
    [0.253, 1.1], [0.207, 1.15], [0.001, 1.15],
  ], turnedEnd);
}

// The bronze workpiece stays fixed. One revolution moves the screw one pitch.
function seatFastener(build, bore, y, label, dowel = false) {
  const m = createMaterialLibrary();
  const assembly = new THREE.Group();
  const fastener = build();
  const collar = new THREE.Shape();
  collar.absarc(0, 0, .62, 0, 2*Math.PI);
  const hole = new THREE.Path();
  hole.absarc(0, 0, bore, 0, 2*Math.PI, true);
  collar.holes.push(hole);
  assembly.add(fastener, aroundAxis(collar, .28, .013, m.zincAccent, y));
  if (dowel) assembly.add(aroundAxis(collar, .28, .013, m.brushedSteel, y-.31));
  assembly.userData.demoLabel = label;
  assembly.userData.demonstrate = t => {
    fastener.position.y = dowel ? .42 - .88*t : .37 - .105*6*t;
    fastener.rotation.y = dowel ? 0 : -12*Math.PI*t;
  };
  return assembly;
}

function studAssembly() {
  const m = createMaterialLibrary();
  const group = buildStud();
  const nut = makeMachinedHexNut({ af: .79, height: .34, boreR: .242, mat: m.zincAccent, boreMat: m.darkSteel });
  group.add(nut);
  group.userData.demoLabel = 'Fit nut to stud';
  group.userData.demonstrate = t => {
    nut.position.y = 1.13 - .105*5*t;
    nut.rotation.y = -10*Math.PI*t;
  };
  return group;
}

export function buildSetAssembly(point = 'C') {
  return seatFastener(() => buildSetScrew(point), .31, -.43, 'Advance point');
}

export const FASTENER_MODELS = [
  buildMachineBolt,
  () => seatFastener(buildCapScrew, .255, .157, 'Seat cap screw'),
  () => seatFastener(buildMachineScrew, .228, .228, 'Turn machine screw'),
  buildSetAssembly,
  studAssembly,
  () => seatFastener(buildDowel, .268, -.9, 'Locate both pieces', true),
];
