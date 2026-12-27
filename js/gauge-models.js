import { THREE, createMaterialLibrary, makeLathe, makeBeveledExtrude, roundedRectShape } from './studio3d.js';

// Keep the nominal sizes as hundredths of a millimetre for exact stack sums.
export const FEELER_SET = [3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 50];

function place(parent, mesh, x, y, z) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function plate(width, height, depth, radius, material) {
  return makeBeveledExtrude(roundedRectShape(width, height, radius), depth, 0.006, material, 3, 12);
}

// Thin, recessed-looking numeral strokes stay sharp when the blade is enlarged.
function stamp(blade, value, height, material, x, y, z) {
  const marks = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abfgcd'];
  const strokes = { a:[0,1], b:[.5,.5], c:[.5,-.5], d:[0,-1], e:[-.5,-.5], f:[-.5,.5], g:[0,0] };
  // Batch all the engraving on one face into a single draw call.
  const vertices = [];
  function stroke(cx, cy, w, h) {
    const l = cx-w/2, r = cx+w/2, t = cy+h/2, b = cy-h/2;
    vertices.push(l,b,z, r,b,z, r,t,z, l,b,z, r,t,z, l,t,z);
  }
  const unit = height / 2;
  for (const char of value) {
    if (char === '-') {
      stroke(x + unit, y, unit * 1.4, .008);
      x += unit * 2.5;
      continue;
    }
    if (char === '.') {
      stroke(x, y-unit, .018, .018);
      x += unit * .66;
      continue;
    }
    for (const key of marks[char]) {
      const [dx,dy] = strokes[key];
      stroke(x + dx * unit, y + dy * unit, dx ? .008 : unit, dx ? unit : .008);
    }
    x += 1.53 * unit;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  blade.add(new THREE.Mesh(geometry, material));
}

function leafShape(kind, size, index) {
  const edge = new THREE.Shape();
  const h = kind === 'feeler' ? .095 : kind === 'radius' ? size * .034 : .16;
  edge.moveTo(0, -h);
  if (kind === 'pitch') {
    const step = size * (1.1 / 25); // 25 mm nominal cutting length
    const teeth = Math.floor(1.1 / step);
    const start = 1.82 - teeth * step;
    edge.lineTo(start, -h);
    for (let i = 0; i < teeth; i++) {
      const x = start + i * step;
      edge.lineTo(x + step * .5, -h + step * .86);
      edge.lineTo(x + step, -h);
    }
    edge.lineTo(1.86, -h);
    edge.lineTo(1.86, h - .05);
    edge.lineTo(1.81, h);
  } else if (kind === 'radius' && index % 2) {
    // A concave end fits an external round. A convex end fits an internal fillet.
    edge.lineTo(1.84, -h);
    edge.absarc(1.84, 0, h, -Math.PI / 2, -3 * Math.PI / 2, true);
  } else {
    edge.lineTo(1.75, -h);
    edge.absarc(1.75, 0, h, -Math.PI / 2, Math.PI / 2, false);
  }
  edge.lineTo(0, h);
  edge.absarc(0, 0, h, Math.PI / 2, Math.PI * 1.5, false);
  return edge;
}

function foldingGauge(kind) {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  const isFeeler = kind === 'feeler';
  const sizes = isFeeler ? FEELER_SET.map(n => n / 100)
    : kind === 'pitch' ? [1, 1.25, 1.5, 1.75, 2, 2.5, 3] : [2, 2, 3, 3, 4, 4, 5, 5];
  const pivot = place(group, new THREE.Group(), 0, -.81, 0);
  const depth = sizes.length * .045 / 2 + .045;
  // A front elevation keeps the stacked covers and engravings legible in 2D.
  group.userData.illustrationView = { pitch:0, spin:0 };
  const finishes = [m.machinedAlloy.clone(),m.brushedSteel.clone()];
  finishes.forEach(metal => {
    metal.metalness = .71;
    metal.roughness = .38;
    metal.envMapIntensity = 1.45;
  });
  const leaves = sizes.map((size, i) => {
    const blade = place(pivot, new THREE.Group(), 0, 0, -.045 * (i - (sizes.length-1)/2));
    const metal = finishes[i % 2];
    blade.add(makeBeveledExtrude(leafShape(kind, size, i), .032, .002, metal, 2, 12, false));
    stamp(blade, isFeeler ? size.toFixed(2) : String(size), .079, m.blackOxide,
      1.23, kind === 'pitch' ? .095 : 0, .019);
    return blade;
  });
  for (const side of [-1, 1]) {
    const cover = place(pivot, plate(2.17, .45, .06, .213, m.darkSteel), .875, 0, side * depth);
    place(cover, plate(1.21, .18, .018, .085, finishes[0]), 0, 0, side * .041);
    if (side > 0) {
      const range = isFeeler ? '0.03-0.50' : kind === 'pitch' ? '1.0-3.0' : '2-5';
      stamp(cover, range, .104, m.blackOxide, isFeeler ? -.30 : kind === 'pitch' ? -.23 : -.11, 0, .059);
    }
    for (const x of [0, 1.75]) {
      const washer = makeLathe([[.001,0],[.14,0],[.14,.025],[.12,.05],[.001,.05]],m.chrome,48);
      washer.rotation.x = side * Math.PI / 2;
      place(pivot, washer, x, 0, side * (depth + .034));
      const cap = makeLathe([[.001,0],[.09,0],[.09,.023],[.075,.036],[.001,.036]],m.brass,48);
      cap.rotation.x = side * Math.PI / 2;
      place(pivot, cap, x, 0, side * (depth + .084));
      place(pivot, plate(.136,.016,.005,.007,m.blackOxide), x, 0, side * (depth + .12)).rotation.z = .55;
    }
  }
  group.userData.demoLabel = 'Open a leaf';
  group.userData.demonstrate = t => {
    const open = t*t*(3-2*t);
    leaves.forEach((leaf, i) => {
      const angle = 19 + 148*i/(sizes.length-1);
      leaf.rotation.z = THREE.MathUtils.degToRad(i === 0 ? angle + (175-angle)*open : angle*(1-open));
    });
  };
  return group;
}

function discTemplate() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  const pipe = makeLathe([[1.12,-.62],[1.22,-.62],[1.22,.62],[1.12,.62],[1.12,-.62]],m.brushedSteel,96);
  pipe.rotation.x = Math.PI / 2;
  place(group, pipe, 0, 0, -.61);
  const disc = place(group, new THREE.Group(), 0, 0, 0);
  const metal = makeLathe([[.001,-.04],[1.108,-.04],[1.108,.04],[.001,.04]],m.machinedAlloy,96);
  metal.rotation.x = Math.PI / 2;
  disc.add(metal);
  for (const x of [-.59,.59]) place(disc,plate(.16,.2,.34,.04,m.chrome),x,0,.21);
  place(disc,plate(1.42,.21,.17,.08,m.darkSteel),0,0,.41);
  disc.rotation.z = .45;
  group.userData.demoLabel = 'Fit the disc';
  group.userData.demonstrate = t => { disc.position.z = .84 - t*t*(3-2*t)*.89; };
  return group;
}

function holeGauge() {
  const m = createMaterialLibrary();
  const group = new THREE.Group();
  const tool = place(group, new THREE.Group(), 0, 0, 0);
  const sleeve = makeLathe([[.235,-.38],[.62,-.38],[.66,-.34],[.66,.34],[.62,.38],[.235,.38],[.235,-.38]],m.machinedAlloy);
  place(group, sleeve, 0, -1.37, 0);
  tool.add(makeLathe([[.001,-1.05],[.075,-1.05],[.075,.17],[.142,.17],[.142,.34],
    [.158,.36],[.158,1.21],[.14,1.24],[.115,1.24],[.115,1.49],[.001,1.49]],m.chrome));
  const knob = makeLathe([[.126,1.3],[.148,1.32],[.148,1.51],[.12,1.54],[.001,1.54]],m.knurledSteel);
  tool.add(knob, makeLathe([[.163,.42],[.169,.44],[.169,1.13],[.163,1.15]],m.knurledSteel));
  const tips = [-1,1].map(side => {
    const geom = new THREE.SphereGeometry(.206, 48, 32, side === 1 ? Math.PI/2 : -Math.PI/2, Math.PI);
    const tip = new THREE.Mesh(geom,m.turnedEnd);
    place(tool, tip, 0,-1.08,0);
    return tip;
  });
  group.userData.demoLabel = 'Set the contacts';
  group.userData.demonstrate = t => {
    tool.position.y = .4 - .69 * Math.min(1, t / .62);
    const expand = Math.max(0,(t-.62)/.38);
    tips[0].position.x = -.005 - .024 * expand;
    tips[1].position.x = -tips[0].position.x;
    knob.rotation.y = expand * 2.5;
  };
  return group;
}

export const GAUGES = [
  { name:'Screw pitch', build:() => foldingGauge('pitch'), distance:6.3,
    caption:'The serrated edges carry different pitches. Swing a blade out and compare every tooth with the thread.' },
  { name:'Disc template', build:discTemplate, distance:5.45,
    caption:'The handle keeps your fingers clear of the rim as the sheet-metal disc enters the end of a duct.' },
  { name:'Radius & fillet', build:() => foldingGauge('radius'), distance:6.35,
    caption:'Compare the two ends of each pair. A hollow edge fits a rounded corner. A rounded end fits a fillet.' },
  { name:'Feeler', build:() => foldingGauge('feeler'), distance:6.4,
    caption:'Select thin steel leaves by their marked thickness. This set has all 13 sizes in the Set No. 4 example.' },
  { name:'Small hole', build:holeGauge, distance:8.1,
    caption:'The split ball enters the bore slightly undersize. Expand the two halves to contact opposite walls.' },
];
