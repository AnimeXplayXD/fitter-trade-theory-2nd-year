/**
 * Photorealistic, zero-edge-facet WebGL Studio 3D Renderer (vendored Three.js r170).
 * Offline-safe, zero CDN dependency, built for Fitter Trade Theory interactive models.
 *
 * Visual target: studio CAD hardware photography (brushed & lathe-turned machined steel,
 * diamond knurling, continuous helical threads, filleted bevels, soft studio softbox reflections,
 * subtle dashed fixed mechanical axis, ACES Filmic tone mapping, smooth anti-aliased silhouettes).
 *
 * Lifecycle note: pauses rendering when hidden inside offscreen warm-pooled iframes via
 * `setVisible(false)`, keeping GPU/CPU idle cost at 0%.
 */

import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export { THREE };

// ---------------- Procedural PBR Surface Textures (cached once) ----------------
let cachedTextures = null;

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function getTextures() {
  if (cachedTextures) return cachedTextures;

  // 1. Fine linear brushed-steel grain (for machined shanks, jaws, beams)
  const brushed = makeCanvas(512);
  const bCtx = brushed.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 1) {
    const v = 108 + Math.floor(Math.sin(y * 1.37) * 14 + Math.random() * 28);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, y, 512, 1);
  }
  const brushedTex = new THREE.CanvasTexture(brushed);
  brushedTex.wrapS = brushedTex.wrapT = THREE.RepeatWrapping;
  brushedTex.repeat.set(2, 2);

  // 2. Concentric lathe-turned steel end-cap finish (like Phase 1 fastener heads)
  const turned = makeCanvas(512);
  const tCtx = turned.getContext('2d');
  tCtx.fillStyle = '#808080';
  tCtx.fillRect(0, 0, 512, 512);
  for (let r = 2; r < 256; r += 1) {
    const v = 110 + Math.floor(Math.sin(r * 1.9) * 18 + Math.random() * 18);
    tCtx.strokeStyle = `rgb(${v},${v},${v})`;
    tCtx.lineWidth = 1.2;
    tCtx.beginPath();
    tCtx.arc(256, 256, r, 0, Math.PI * 2);
    tCtx.stroke();
  }
  const turnedTex = new THREE.CanvasTexture(turned);

  // 3. Crisp 45° diamond knurl bump map (socket collars, worm screws, screw head rims)
  const knurl = makeCanvas(256);
  const kCtx = knurl.getContext('2d');
  kCtx.fillStyle = '#141414';
  kCtx.fillRect(0, 0, 256, 256);
  kCtx.strokeStyle = '#ececec';
  kCtx.lineWidth = 4.2;
  for (let i = -256; i < 512; i += 16) {
    kCtx.beginPath(); kCtx.moveTo(i, 0); kCtx.lineTo(i + 256, 256); kCtx.stroke();
    kCtx.beginPath(); kCtx.moveTo(i + 256, 0); kCtx.lineTo(i, 256); kCtx.stroke();
  }
  const knurlTex = new THREE.CanvasTexture(knurl);
  knurlTex.wrapS = knurlTex.wrapT = THREE.RepeatWrapping;
  knurlTex.repeat.set(3, 1.5);

  // 4. Micro-stippled matte elastomer / sand-cast housing grain
  const stipple = makeCanvas(256);
  const sCtx = stipple.getContext('2d');
  const img = sCtx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 96 + Math.floor(Math.random() * 64);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  sCtx.putImageData(img, 0, 0);
  const stippleTex = new THREE.CanvasTexture(stipple);
  stippleTex.wrapS = stippleTex.wrapT = THREE.RepeatWrapping;
  stippleTex.repeat.set(4, 4);

  // 5. Soft studio floor contact shadow disk
  const shadow = makeCanvas(256);
  const shCtx = shadow.getContext('2d');
  const g = shCtx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(0,0,0,0.46)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.16)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = g;
  shCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadow);

  cachedTextures = { brushedTex, turnedTex, knurlTex, stippleTex, shadowTex };
  return cachedTextures;
}

// ---------------- Shared Studio PBR Material Library ----------------
export function createMaterialLibrary() {
  const { brushedTex, turnedTex, knurlTex, stippleTex } = getTextures();
  return {
    chrome: new THREE.MeshPhysicalMaterial({
      color: 0xc2cbd4,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.25,
      clearcoatRoughness: 0.14,
      bumpMap: brushedTex,
      bumpScale: 0.006,
      envMapIntensity: 1.05,
    }),
    brushedSteel: new THREE.MeshPhysicalMaterial({
      color: 0xaab4bf,
      metalness: 0.93,
      roughness: 0.29,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: 0.010,
      envMapIntensity: 0.96,
    }),
    turnedEnd: new THREE.MeshPhysicalMaterial({
      color: 0xc2cbd4,
      metalness: 0.94,
      roughness: 0.25,
      bumpMap: turnedTex,
      bumpScale: 0.012,
      envMapIntensity: 1.25,
    }),
    machinedAlloy: new THREE.MeshPhysicalMaterial({
      color: 0x9aa4b2,
      metalness: 0.91,
      roughness: 0.30,
      bumpMap: brushedTex,
      bumpScale: 0.007,
      envMapIntensity: 1.15,
    }),
    darkSteel: new THREE.MeshPhysicalMaterial({
      color: 0x4b5563,
      metalness: 0.88,
      roughness: 0.32,
      bumpMap: brushedTex,
      bumpScale: 0.008,
      envMapIntensity: 1.15,
    }),
    blackOxide: new THREE.MeshPhysicalMaterial({
      color: 0x262c34,
      metalness: 0.78,
      roughness: 0.40,
      bumpMap: stippleTex,
      bumpScale: 0.006,
      envMapIntensity: 1.0,
    }),
    knurledSteel: new THREE.MeshPhysicalMaterial({
      color: 0xaab3be,
      metalness: 0.92,
      roughness: 0.36,
      bumpMap: knurlTex,
      bumpScale: 0.045,
      envMapIntensity: 1.2,
    }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xcfa04c,
      metalness: 0.95,
      roughness: 0.22,
      bumpMap: brushedTex,
      bumpScale: 0.005,
      envMapIntensity: 1.3,
    }),
    springSteel: new THREE.MeshPhysicalMaterial({
      color: 0x465669,
      metalness: 0.92,
      roughness: 0.24,
      bumpMap: brushedTex,
      bumpScale: 0.006,
      envMapIntensity: 1.25,
    }),
    handleAmber: new THREE.MeshPhysicalMaterial({
      color: 0xe38f1c,
      metalness: 0.02,
      roughness: 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.15,
    }),
    handleRed: new THREE.MeshPhysicalMaterial({
      color: 0xb9382f,
      metalness: 0.02,
      roughness: 0.38,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
      bumpMap: stippleTex,
      bumpScale: 0.007,
      envMapIntensity: 0.95,
    }),
    handleSlate: new THREE.MeshPhysicalMaterial({
      color: 0x2c3643,
      metalness: 0.08,
      roughness: 0.52,
      bumpMap: stippleTex,
      bumpScale: 0.011,
      envMapIntensity: 0.85,
    }),
    castBody: new THREE.MeshPhysicalMaterial({
      color: 0x3b4757,
      metalness: 0.62,
      roughness: 0.44,
      bumpMap: stippleTex,
      bumpScale: 0.012,
      envMapIntensity: 1.0,
    }),
    nylonBlue: new THREE.MeshPhysicalMaterial({
      color: 0x3c79c7,
      metalness: 0.0,
      roughness: 0.30,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.95,
    }),
    zincAccent: new THREE.MeshPhysicalMaterial({
      color: 0xe09c2c,
      metalness: 0.82,
      roughness: 0.26,
      bumpMap: brushedTex,
      bumpScale: 0.006,
      envMapIntensity: 1.2,
    }),
  };
}

// ---------------- Smooth, Edge-Free CAD Geometry Builders ----------------

/** Revolved smooth lathe surface with high radial tessellation */
export function makeLathe(pts, mat, radialSegs = 72) {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const geom = new THREE.LatheGeometry(vecs, radialSegs);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Smooth spline-fluted screwdriver handle around Y-axis (zero harsh polygon seams) */
export function makeFlutedHandle({ profile, flutes = 6, fluteDepth = 0.06, startY = 0.1, endY = 1.65, mat, radialSegs = 96, heightSegs = 40 }) {
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y)));
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const pt = curve.getPoint(v);
    const y = pt.y;
    const baseR = pt.x;
    // Smoothly blend flutes in/out over the grip zone
    const gripMask = Math.max(0, Math.min(1, (y - startY) / 0.22)) * Math.max(0, Math.min(1, (endY - y) / 0.22));
    const smoothMask = gripMask * gripMask * (3 - 2 * gripMask);

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const u = ix / radialSegs;
      const a = u * Math.PI * 2;
      const fluteWave = Math.pow(0.5 + 0.5 * Math.cos(a * flutes), 1.8);
      const r = Math.max(0.001, baseR - fluteWave * fluteDepth * smoothMask);
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy += 1) {
    for (let ix = 0; ix < radialSegs; ix += 1) {
      const a = iy * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Real continuous smooth helical ISO-V screw thread cylinder centered on Y-axis */
export function makeThreadedRod({
  radius = 0.24,
  length = 2.0,
  pitch = 0.11,
  threadDepth = 0.042,
  turns = null,
  segsPerTurn = 48,
  mat,
  chamferTop = true,
  chamferBottom = true,
}) {
  const nTurns = turns ?? Math.max(3, Math.round(length / pitch));
  const totalLen = nTurns * pitch;
  const rows = nTurns * 8; // 8 vertical samples per pitch -> silky rounded-crest ISO profile
  const radialSegs = segsPerTurn;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= rows; iy += 1) {
    const v = iy / rows;
    const y = (v - 0.5) * totalLen;
    const distTop = totalLen / 2 - y;
    const distBot = y + totalLen / 2;
    let env = 1.0;
    if (chamferTop && distTop < pitch * 0.9) env = Math.min(env, Math.max(0.0, distTop / (pitch * 0.9)));
    if (chamferBottom && distBot < pitch * 0.9) env = Math.min(env, Math.max(0.0, distBot / (pitch * 0.9)));
    const endCapShrink = (chamferTop && distTop < pitch * 0.4)
      ? 0.86 + 0.14 * (distTop / (pitch * 0.4))
      : ((chamferBottom && distBot < pitch * 0.4) ? 0.86 + 0.14 * (distBot / (pitch * 0.4)) : 1.0);

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const u = ix / radialSegs;
      const a = u * Math.PI * 2;
      const phase = ((y / pitch) + u) % 1;
      const pNorm = phase < 0 ? phase + 1 : phase;
      // Smooth rounded ISO V-thread profile (flat/rounded crest & root)
      const tri = pNorm < 0.5 ? pNorm * 2 : (1 - pNorm) * 2;
      const prof = Math.pow(Math.sin(tri * Math.PI * 0.5), 0.72);
      const r = (radius - threadDepth * (1 - prof) * env) * endCapShrink;
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uvs.push(u, v * nTurns * 0.5);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < radialSegs; ix += 1) {
      const a = iy * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const group = new THREE.Group();
  const rod = new THREE.Mesh(geom, mat);
  rod.castShadow = true;
  rod.receiveShadow = true;
  group.add(rod);

  // Turned flat end caps
  const capR = radius * (chamferTop ? 0.80 : 0.92);
  const topCap = new THREE.Mesh(new THREE.CircleGeometry(capR, radialSegs), mat);
  topCap.rotation.x = -Math.PI / 2;
  topCap.position.y = totalLen / 2;
  const botCap = new THREE.Mesh(new THREE.CircleGeometry(capR, radialSegs), mat);
  botCap.rotation.x = Math.PI / 2;
  botCap.position.y = -totalLen / 2;
  group.add(topCap, botCap);

  return group;
}

/** Smoothly extruded forged shape with generous filleted bevels (spanners, locking plates, tabs) */
export function makeBeveledExtrude(shape, depth = 0.22, bevel = 0.045, mat, bevelSegs = 6, curveSegs = 32, center = true) {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: bevelSegs,
    curveSegments: curveSegs,
  });
  if (center) geom.center();
  else geom.translate(0, 0, -depth / 2);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Rounded rectangle THREE.Shape helper */
export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2; const y = -h / 2;
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/** Regular hexagon radius at polar angle theta (flat-to-flat = af) */
function hexRadius(theta, af, cornerFillet = 0.96) {
  const sector = Math.PI / 3;
  const half = sector / 2;
  const local = ((((theta + half) % sector) + sector) % sector) - half;
  const raw = (af / 2) / Math.cos(local);
  return Math.min(raw, (af / Math.sqrt(3)) * cornerFillet);
}

/**
 * Exact CNC-machined chamfered hex nut (with real double-ended 30° lathe bevels,
 * smooth curved corner chamfers, hollow bore, and optional internal helical threads!).
 */
export function makeMachinedHexNut({
  af = 0.96,
  height = 0.56,
  boreR = 0.25,
  chamferTop = true,
  chamferBot = true,
  cylindricalBottomFrac = 0, // >0 for grooved Penning nut
  groove = false,            // recessed radial groove on cylindrical lower skirt
  radialSegs = 120,
  heightSegs = 28,
  mat,
  boreMat = null,
}) {
  const outerMax = af / Math.sqrt(3);
  const positions = [];
  const uvs = [];
  const indices = [];

  // Build outer shell vertices with exact 30° conical chamfer clamp
  for (let iy = 0; iy <= heightSegs; iy += 1) {
    const v = iy / heightSegs;
    const y = (v - 0.5) * height;
    const dTop = height / 2 - y;
    const dBot = y + height / 2;
    let rCap = outerMax * 1.1;
    if (chamferTop && dTop < 0.14) rCap = Math.min(rCap, af / 2 + dTop * 0.95);
    if (chamferBot && dBot < 0.14) rCap = Math.min(rCap, af / 2 + dBot * 0.95);

    const isCylSkirt = cylindricalBottomFrac > 0 && v < cylindricalBottomFrac;
    const skirtR = af * 0.49;

    for (let ix = 0; ix <= radialSegs; ix += 1) {
      const u = ix / radialSegs;
      const a = u * Math.PI * 2;
      let r;
      if (isCylSkirt) {
        r = skirtR;
        if (groove) {
          const gCenter = cylindricalBottomFrac * 0.48;
          const gDist = Math.abs(v - gCenter);
          if (gDist < 0.11) {
            const t = Math.cos((gDist / 0.11) * Math.PI * 0.5);
            r -= 0.068 * t;
          }
        }
        if (chamferBot && dBot < 0.05) r = Math.min(r, skirtR - (0.05 - dBot) * 0.8);
      } else {
        r = Math.min(hexRadius(a, af, 0.975), rCap);
      }
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uvs.push(u * 2, v);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy += 1) {
    for (let ix = 0; ix < radialSegs; ix += 1) {
      const a = iy * stride + ix;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const group = new THREE.Group();
  const body = new THREE.Mesh(geom, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Turned flat annular end faces
  const topRing = new THREE.Mesh(new THREE.RingGeometry(boreR, af / 2 + 0.004, 64), mat);
  topRing.rotation.x = -Math.PI / 2;
  topRing.position.y = height / 2;
  const botRingR = cylindricalBottomFrac > 0 ? af * 0.49 - 0.025 : af / 2 + 0.004;
  const botRing = new THREE.Mesh(new THREE.RingGeometry(boreR, botRingR, 64), mat);
  botRing.rotation.x = Math.PI / 2;
  botRing.position.y = -height / 2;
  group.add(topRing, botRing);

  // Smooth inner bore with subtle helical thread grooves
  const bMat = boreMat || mat;
  const boreRows = 24;
  const bPos = []; const bUv = []; const bIdx = [];
  for (let iy = 0; iy <= boreRows; iy += 1) {
    const v = iy / boreRows;
    const y = (v - 0.5) * height;
    for (let ix = 0; ix <= 48; ix += 1) {
      const u = ix / 48;
      const a = u * Math.PI * 2;
      const phase = ((v * 5.5) + u) % 1;
      const grooveDepth = Math.sin(phase * Math.PI * 2) * 0.016;
      const r = boreR + grooveDepth;
      bPos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      bUv.push(u, v);
    }
  }
  const bs = 49;
  for (let iy = 0; iy < boreRows; iy += 1) {
    for (let ix = 0; ix < 48; ix += 1) {
      const a = iy * bs + ix;
      const b = a + bs;
      const c = b + 1;
      const d = a + 1;
      bIdx.push(a, d, b, b, d, c); // inward facing!
    }
  }
  const bGeom = new THREE.BufferGeometry();
  bGeom.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  bGeom.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
  bGeom.setIndex(bIdx);
  bGeom.computeVertexNormals();
  group.add(new THREE.Mesh(bGeom, bMat));

  return group;
}

/** Smooth single- or double-coil helical spring washer */
export function makeHelicalSpring({ majorR = 0.42, tubeR = 0.075, turns = 0.96, height = 0.24, mat }) {
  const pts = [];
  const steps = Math.max(48, Math.round(turns * 96));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const y = (t - 0.5) * height;
    pts.push(new THREE.Vector3(Math.cos(a) * majorR, y, Math.sin(a) * majorR));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, steps, tubeR, 24, false);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Smooth end caps
  const capG = new THREE.SphereGeometry(tubeR * 0.98, 16, 12);
  const c0 = new THREE.Mesh(capG, mat); c0.position.copy(pts[0]);
  const c1 = new THREE.Mesh(capG, mat); c1.position.copy(pts[pts.length - 1]);
  const g = new THREE.Group();
  g.add(mesh, c0, c1);
  return g;
}

/** Smooth split pin (cotter pin) with eye loop and spread legs */
export function makeSplitPin({ eyeR = 0.09, wireR = 0.042, length = 0.92, spread = 0.22, mat }) {
  const pts = [];
  // Left leg tip -> up into eye -> wrap eye -> down right leg tip
  pts.push(new THREE.Vector3(-spread, -length * 0.72, -0.02));
  pts.push(new THREE.Vector3(-0.045, -length * 0.05, 0));
  for (let i = 0; i <= 14; i += 1) {
    const a = Math.PI + (i / 14) * (Math.PI * 1.15);
    pts.push(new THREE.Vector3(Math.cos(a) * eyeR, eyeR + Math.sin(a) * eyeR * 1.25, 0));
  }
  pts.push(new THREE.Vector3(0.045, -length * 0.05, 0));
  pts.push(new THREE.Vector3(spread * 1.25, -length * 0.85, 0.02));

  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, 96, wireR, 18, false);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------- Fixed Axis Studio Viewer ----------------
function makeStudioEnvironment(renderer, isLight) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  // Add bright overhead softbox strip & warm subtle rim panel for lifelike steel highlights
  const stripMat = new THREE.MeshBasicMaterial({ color: isLight ? 0xffffff : 0xf4f7fb });
  const overhead = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), stripMat);
  overhead.position.set(0, 7.5, 2.5);
  overhead.rotation.x = Math.PI / 2;
  room.add(overhead);

  const rimMat = new THREE.MeshBasicMaterial({ color: isLight ? 0xffe4b8 : 0xffc66e });
  const rimPanel = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), rimMat);
  rimPanel.position.set(-7, 2.5, -5);
  rimPanel.lookAt(0, 0, 0);
  room.add(rimPanel);

  const envRT = pmrem.fromScene(room, 0.035);
  pmrem.dispose();
  return envRT.texture;
}

export function createStudio3DViewer(canvas, {
  axis = 'y',
  initialSpin = 0.52,
  initialPitch = 0.28,
  camDist = 5.4,
  autoSpin = true,
  getReducedMotion = () => false,
  getTheme = () => 'dark',
  buildModel,
  onSpinChange,
}) {
  const wrap = canvas.parentElement;

  // Lightweight crisp HUD overlay (axis badge + right-aligned degree readout)
  const hud = document.createElement('div');
  hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;font:600 11px ui-monospace,SFMono-Regular,Menlo,monospace;';
  const axisLbl = document.createElement('span');
  axisLbl.style.cssText = 'position:absolute;left:12px;top:10px;letter-spacing:0.04em;';
  const degLbl = document.createElement('span');
  degLbl.style.cssText = 'position:absolute;right:12px;top:10px;font-variant-numeric:tabular-nums;';
  hud.append(axisLbl, degLbl);
  if (wrap && getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
  if (wrap) wrap.appendChild(hud);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    axisLbl.textContent = 'WebGL unavailable on this device';
    axisLbl.style.color = '#f0a52b';
    return { setModel() {}, setSpinning() {}, isSpinning: () => false, setView() {}, setVisible() {}, destroy() { hud.remove(); } };
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.90;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, camDist);

  // Studio 3-point lighting matching Phase 1 hardware photography
  const hemi = new THREE.HemisphereLight(0xcbd6e4, 0x1c2129, 0.50);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.65);
  key.position.set(4.5, 6.2, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xaac2df, 0.68);
  fill.position.set(-5.0, 2.0, 3.5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xf5b046, 0.85);
  rim.position.set(-3.5, 3.5, -5.0);
  scene.add(rim);

  // Subtle floor contact shadow disc
  const { shadowTex } = getTextures();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 4.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.65;
  scene.add(shadowPlane);

  // Camera tilt rig -> fixed axis rod -> rotating model pivot
  const pitchRig = new THREE.Group();
  const spinPivot = new THREE.Group();
  pitchRig.add(spinPivot);
  scene.add(pitchRig);

  let axisLine = null;
  function buildAxisLine(ax) {
    if (axisLine) {
      pitchRig.remove(axisLine);
      axisLine.geometry.dispose();
    }
    const len = 2.05;
    const p0 = ax === 'y' ? new THREE.Vector3(0, -len, 0) : (ax === 'x' ? new THREE.Vector3(-len, 0, 0) : new THREE.Vector3(0, 0, -len));
    const p1 = ax === 'y' ? new THREE.Vector3(0, len, 0) : (ax === 'x' ? new THREE.Vector3(len, 0, 0) : new THREE.Vector3(0, 0, len));
    const g = new THREE.BufferGeometry().setFromPoints([p0, p1]);
    const isLight = getTheme() === 'light';
    const m = new THREE.LineDashedMaterial({
      color: isLight ? 0xb86e00 : 0xf0a52b,
      dashSize: 0.14,
      gapSize: 0.11,
      transparent: true,
      opacity: 0.58,
    });
    axisLine = new THREE.Line(g, m);
    axisLine.computeLineDistances();
    pitchRig.add(axisLine);
  }

  let currentEnv = null;
  let lastTheme = '';
  function syncTheme() {
    const t = getTheme();
    if (t === lastTheme) return;
    lastTheme = t;
    const isLight = t === 'light';
    scene.background = new THREE.Color(isLight ? 0xe7e2d7 : 0x15191f);
    shadowPlane.material.opacity = isLight ? 0.34 : 0.62;
    axisLbl.style.color = isLight ? '#985a00' : '#f0a52b';
    degLbl.style.color = isLight ? '#475569' : '#94a3b8';
    if (currentEnv) currentEnv.dispose();
    currentEnv = makeStudioEnvironment(renderer, isLight);
    scene.environment = currentEnv;
    buildAxisLine(axis);
  }

  let spinRad = initialSpin;
  let pitchRad = initialPitch;
  let curCamDist = camDist;
  let spinning = autoSpin && !getReducedMotion();
  let visible = true;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let velSpin = 0;
  let rafId = 0;
  let lastTs = performance.now();
  let destroyed = false;

  function loadModel(builder, nextAxis = axis, nextPitch = initialPitch, nextDist = camDist) {
    axis = nextAxis;
    pitchRad = nextPitch;
    curCamDist = nextDist;
    camera.position.z = curCamDist;
    while (spinPivot.children.length) spinPivot.remove(spinPivot.children[0]);
    const obj = builder();
    spinPivot.add(obj);
    spinPivot.rotation.set(0, 0, 0);
    buildAxisLine(axis);
    axisLbl.textContent = `FIXED ${axis.toUpperCase()}-AXIS`;
    // Position shadow disc cleanly below lowest point
    shadowPlane.visible = axis === 'y';
    drawOnce();
  }

  function resizeIfNeeded() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    const pr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * pr) || canvas.height !== Math.round(h * pr)) {
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  function drawOnce() {
    syncTheme();
    resizeIfNeeded();
    pitchRig.rotation.x = pitchRad;
    spinPivot.rotation.set(
      axis === 'x' ? spinRad : 0,
      axis === 'y' ? spinRad : 0,
      axis === 'z' ? spinRad : 0
    );
    renderer.render(scene, camera);
    const deg = Math.round(((spinRad * 180) / Math.PI) % 360 + 360) % 360;
    degLbl.textContent = `${deg}°`;
  }

  function loop(now) {
    if (destroyed || !visible) { rafId = 0; return; }
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (!dragging) {
      if (spinning && !getReducedMotion()) {
        spinRad += dt * 0.72;
        if (onSpinChange) onSpinChange(spinRad);
      } else if (Math.abs(velSpin) > 0.002) {
        spinRad += velSpin * dt;
        velSpin *= 0.92;
        if (onSpinChange) onSpinChange(spinRad);
      }
    }

    drawOnce();
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (destroyed || !visible || rafId) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function onDown(e) {
    e.preventDefault();
    try { window.getSelection()?.removeAllRanges?.(); } catch {}
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velSpin = 0;
    canvas.style.cursor = 'grabbing';
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    startLoop();
  }
  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    spinRad += dx * 0.015;
    velSpin = dx * 0.42;
    pitchRad = Math.max(-1.05, Math.min(1.05, pitchRad + dy * 0.01));
    if (onSpinChange) onSpinChange(spinRad);
  }
  function onUp(e) {
    dragging = false;
    canvas.style.cursor = 'grab';
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  }

  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'none';
  canvas.style.userSelect = 'none';
  canvas.style.webkitUserSelect = 'none';
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  syncTheme();
  loadModel(buildModel, axis, initialPitch, camDist);
  startLoop();

  return {
    setModel(builder, nextAxis = axis, nextPitch = initialPitch, nextDist = camDist) {
      loadModel(builder, nextAxis, nextPitch, nextDist);
    },
    setSpinning(v) {
      spinning = Boolean(v);
      if (spinning) startLoop();
    },
    isSpinning() { return spinning; },
    setView(s, p) {
      spinRad = s;
      pitchRad = p;
      drawOnce();
    },
    refreshTheme() {
      lastTheme = '';
      drawOnce();
    },
    setVisible(v) {
      visible = Boolean(v);
      if (visible) startLoop();
      else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    },
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      if (currentEnv) currentEnv.dispose();
      renderer.dispose();
      hud.remove();
    },
  };
}
