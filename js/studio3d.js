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
import { drawModelIllustration } from './studio-illustration.js';

export { THREE };

// ---------------- Procedural PBR Surface Textures (cached once) ----------------
let cachedTextures = null;
let sharedMaterials;
const retainedMaterials = new WeakSet();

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
  if (sharedMaterials) return sharedMaterials;
  const { brushedTex, turnedTex, knurlTex, stippleTex } = getTextures();
  sharedMaterials = {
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
      color: 0xba976b,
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
      color: 0x99613a,
      metalness: 0.02,
      roughness: 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.15,
    }),
    handleRed: new THREE.MeshPhysicalMaterial({
      color: 0x853b32,
      metalness: 0.02,
      roughness: 0.38,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
      bumpMap: stippleTex,
      bumpScale: 0.007,
      envMapIntensity: 0.95,
    }),
    handleSlate: new THREE.MeshPhysicalMaterial({
      color: 0x373635,
      metalness: 0.08,
      roughness: 0.52,
      bumpMap: stippleTex,
      bumpScale: 0.011,
      envMapIntensity: 0.85,
    }),
    castBody: new THREE.MeshPhysicalMaterial({
      color: 0x484743,
      metalness: 0.62,
      roughness: 0.44,
      bumpMap: stippleTex,
      bumpScale: 0.012,
      envMapIntensity: 1.0,
    }),
    nylonBlue: new THREE.MeshPhysicalMaterial({
      color: 0x526b80,
      metalness: 0.0,
      roughness: 0.30,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.95,
    }),
    zincAccent: new THREE.MeshPhysicalMaterial({
      color: 0xad8258,
      metalness: 0.82,
      roughness: 0.26,
      bumpMap: brushedTex,
      bumpScale: 0.006,
      envMapIntensity: 1.2,
    }),
  };
  Object.values(sharedMaterials).forEach((material) => retainedMaterials.add(material));
  return sharedMaterials;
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

// Softbox reflections shared by the materials in this stage.
function makeStudioEnvironment(renderer) {
  const width = 256;
  const height = width / 2;
  const pixels = new Float32Array(width * height * 4);
  const panels = [
    { u: 0.24, v: 0.72, width: 0.13, height: 0.082, rgb: [3.2, 2.95, 2.65] },
    { u: 0.69, v: 0.56, width: 0.045, height: 0.24, rgb: [1.75, 1.95, 2.1] },
    { u: 0.94, v: 0.62, width: 0.055, height: 0.18, rgb: [2.1, 1.72, 1.34] },
  ];
  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const i = 4 * (y * width + x);
      const ambient = 0.065 + v * 0.11;
      pixels[i] = ambient;
      pixels[i + 1] = ambient * 0.95;
      pixels[i + 2] = ambient * 0.89;
      pixels[i + 3] = 1;
      for (const panel of panels) {
        const du = Math.min(Math.abs(u - panel.u), 1 - Math.abs(u - panel.u));
        const edge = Math.max(du / panel.width, Math.abs(v - panel.v) / panel.height);
        const intensity = 1 - THREE.MathUtils.smoothstep(edge, 0.79, 1);
        for (let channel = 0; channel < 3; channel += 1) {
          pixels[i + channel] += intensity * panel.rgb[channel];
        }
      }
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(texture);
  texture.dispose();
  pmrem.dispose();
  return environment;
}

function disposeModel(model) {
  if (!model) return;
  const geometries = new Set();
  const materials = new Set();
  model.traverse((part) => {
    if (part.geometry) geometries.add(part.geometry);
    if (part.material) [part.material].flat().forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    if (!retainedMaterials.has(material)) material.dispose();
  });
}

/** Axis-locked inspection. Warm frames do not acquire a GPU context until revealed. */
export function createStudio3DViewer(canvas, {
  axis = 'y',
  initialSpin = 0.52,
  initialPitch = 0.28,
  camDist = 5.4,
  autoSpin = false,
  getReducedMotion = () => false,
  getTheme = () => 'dark',
  buildModel,
}) {
  const wrap = canvas.parentElement;
  wrap.classList.add('studio-stage');
  canvas.classList.add('studio-canvas');
  canvas.tabIndex = 0;
  const legend = document.createElement('div');
  legend.className = 'studio-legend';
  legend.setAttribute('aria-hidden', 'true');
  const degrees = document.createElement('span');
  const mode = document.createElement('span');
  legend.append(mode, degrees);
  wrap.append(legend);
  const fallback = document.createElement('canvas');
  fallback.className = 'studio-canvas studio-illustration';
  fallback.setAttribute('role', 'img');
  fallback.setAttribute('aria-label', canvas.getAttribute('aria-label') || 'Selected part illustration');
  fallback.hidden = true;
  wrap.append(fallback);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1.8, 0.1, 100);
  const pitchRig = new THREE.Group();
  const spinPivot = new THREE.Group();
  pitchRig.add(spinPivot);
  scene.add(pitchRig);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 5.5),
    new THREE.MeshBasicMaterial({ map: getTextures().shadowTex, transparent: true, opacity: 0.48, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  scene.add(new THREE.HemisphereLight(0xfff2e0, 0x46403a, 0.62));
  const key = new THREE.DirectionalLight(0xfff2de, 2.4);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe7edfa, 0.8);
  fill.position.set(-5, 1, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xd5b394, 1.65);
  rim.position.set(-3, 4, -5);
  scene.add(rim);

  let renderer;
  let environment;
  let model;
  let active = window.self === window.top;
  let onScreen = false;
  let disposed = false;
  let illustration = false;
  let spin = initialSpin;
  let pitch = initialPitch;
  let resetPitch = initialPitch;
  let spinning = autoSpin && !getReducedMotion();
  let viewDirty = true;
  let modelDirty = true;
  let animationFrame = 0;
  let previousTime = 0;
  let drag = null;
  let progress = 0;
  let demonstrationStart = null;
  let lastSize = '';
  let firstPaint = true;
  let densityTimer = 0;
  let lastDpr = 0;
  // Pinch zoom is reported by the top-level viewport, even for embedded lessons.
  let viewport = window.visualViewport;
  try {
    viewport = window.top.visualViewport || viewport;
  } catch {
    // A cross-origin host can only expose the local viewport.
  }

  function activateFallback() {
    renderer?.dispose();
    environment?.dispose();
    renderer = null;
    environment = null;
    illustration = true;
    demoButton.disabled = true;
    canvas.hidden = true;
    fallback.hidden = false;
    wrap.dataset.renderMode = 'illustration';
    wrap.querySelector('.viewer-hint')?.setAttribute('hidden', '');
  }

  function initialize() {
    if (renderer || illustration) return;
    try {
      const context = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'default' });
      if (!context) {
        activateFallback();
        return;
      }
      renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      environment = makeStudioEnvironment(renderer);
      scene.environment = environment.texture;
      wrap.dataset.renderMode = 'webgl';
    } catch {
      activateFallback();
    }
  }

  function replaceModel() {
    disposeModel(model);
    spinPivot.clear();
    model = buildModel();
    spinPivot.add(model);
    (model.userData.pose || model.userData.demonstrate)?.(progress);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    floor.position.y = bounds.min.y - 0.04;
    modelDirty = false;
    demoButton.hidden = typeof model.userData.demonstrate !== 'function' || illustration;
    demoButton.textContent = model.userData.demoLabel || 'Play motion';
  }

  function paint(now) {
    animationFrame = 0;
    if (!canPaint()) return;
    initialize();
    if (modelDirty) replaceModel();
    const step = previousTime ? Math.min(0.05, (now - previousTime) / 1000) : 0;
    previousTime = now;
    const auto = spinning && !drag && !illustration && !getReducedMotion();
    if (auto) spin += step * 0.38;

    if (demonstrationStart !== null) {
      if (demonstrationStart === 0) demonstrationStart = now;
      progress = getReducedMotion() ? 1 : Math.min(1, (now - demonstrationStart) / 1700);
      if (progress >= 1) {
        demonstrationStart = null;
        demoButton.textContent = 'Replay motion';
      }
      viewDirty = true;
    }

    if (viewDirty || auto) {
      const light = getTheme() === 'light';
      floor.material.opacity = light ? 0.33 : 0.53;
      const width = Math.max(1, wrap.clientWidth);
      const height = Math.max(1, wrap.clientHeight);
      const aspect = width / height;
      camera.aspect = aspect;
      camera.position.z = camDist * Math.max(1, 1.28 / aspect);
      camera.updateProjectionMatrix();
      const view = illustration ? model.userData.illustrationView : null;
      const angle = view?.spin ?? spin;
      pitchRig.rotation.x = view?.pitch ?? pitch;
      spinPivot.rotation.set(axis === 'x' ? angle : 0, axis === 'y' ? angle : 0, axis === 'z' ? angle : 0);
      (model.userData.pose || model.userData.demonstrate)?.(progress);
      // Browser zoom changes devicePixelRatio. Pinch zoom changes visualViewport.scale.
      // Limit total pixels to bound memory for warmed frames, even on wide displays.
      lastDpr = window.devicePixelRatio || 1;
      const density = lastDpr * (viewport?.scale || 1);
      const ratio = Math.min(Math.max(density, 1.5), 5, Math.sqrt(5000000 / (width * height)));
      if (renderer) {
        const size = `${width}x${height}@${ratio}`;
        if (size !== lastSize) {
          renderer.setDrawingBufferSize(width, height, ratio);
          lastSize = size;
        }
        renderer.render(scene, camera);
      } else {
        drawModelIllustration(fallback, model, camera, width, height, ratio);
      }
      mode.textContent = illustration ? 'Part illustration' : `${axis.toUpperCase()}-axis rotation`;
      degrees.textContent = illustration ? '' : `${(Math.round(spin * 180 / Math.PI) % 360 + 360) % 360}°`;
      viewDirty = false;
      if (firstPaint && wrap.closest('.lesson-hero')) {
        firstPaint = false;
        wrap.dataset.painted = 'true';
        if (window.self !== window.top) {
          window.parent.postMessage({ type: 'fitter:hero-ready' }, window.location.origin);
        }
      }
    }
    if (auto || demonstrationStart !== null) schedule();
    else previousTime = 0;
  }

  function canPaint() {
    return !disposed && active && onScreen && !document.hidden;
  }

  function schedule() {
    if (canPaint() && !animationFrame) animationFrame = requestAnimationFrame(paint);
  }

  function invalidate() {
    viewDirty = true;
    schedule();
  }

  function updateVisibility() {
    if (canPaint()) {
      invalidate();
      // Some embedded browsers change DPR without sending resize or media events.
      // Check only visible stages and leave a still model untouched until DPR changes.
      densityTimer ||= window.setInterval(() => {
        if ((window.devicePixelRatio || 1) !== lastDpr) invalidate();
      }, 500);
    } else {
      clearInterval(densityTimer);
      densityTimer = 0;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      previousTime = 0;
      if (demonstrationStart !== null) {
        demonstrationStart = null;
        progress = 0;
        demoButton.textContent = model?.userData.demoLabel || 'Play motion';
      }
    }
  }

  const demoButton = document.createElement('button');
  demoButton.type = 'button';
  demoButton.className = 'seg-btn studio-demo';
  demoButton.textContent = 'Play motion';
  demoButton.hidden = true;
  wrap.append(demoButton);
  demoButton.addEventListener('click', () => {
    progress = 0;
    demonstrationStart = 0;
    demoButton.textContent = 'Restart motion';
    invalidate();
  });

  function onMessage(event) {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === 'fitter:visibility') api.setVisible(Boolean(event.data.visible));
    if (event.data?.type === 'fitter:reduced-motion' || event.data?.type === 'fitter:theme') invalidate();
  }

  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updateVisibility();
  });
  intersection.observe(wrap);
  const resize = new ResizeObserver(invalidate);
  resize.observe(wrap);
  const listeners = new AbortController();
  const { signal } = listeners;
  document.addEventListener('visibilitychange', updateVisibility, { signal });
  viewport?.addEventListener('resize', invalidate, { signal });
  window.addEventListener('resize', invalidate, { signal });
  window.addEventListener('message', onMessage, { signal });
  window.addEventListener('fitter:dispose', () => api.destroy(), { signal });
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', invalidate, { signal });
  window.addEventListener('pagehide', (event) => {
    if (!event.persisted) api.destroy();
  }, { signal });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    activateFallback();
    demonstrationStart = null;
    invalidate();
  }, { signal });
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    invalidate();
  }, { signal });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    spin += (event.clientX - drag.x) * 0.013;
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - drag.y) * 0.008, -1.05, 1.05);
    drag.x = event.clientX;
    drag.y = event.clientY;
    invalidate();
  }, { signal });
  function stopDrag(event) {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    invalidate();
  }
  canvas.addEventListener('lostpointercapture', stopDrag, { signal });
  canvas.addEventListener('pointercancel', stopDrag, { signal });
  canvas.addEventListener('keydown', (event) => {
    switch (event.key) {
      case 'ArrowLeft': spin -= 0.15; break;
      case 'ArrowRight': spin += 0.15; break;
      case 'ArrowUp': pitch = Math.max(-1.05, pitch - 0.1); break;
      case 'ArrowDown': pitch = Math.min(1.05, pitch + 0.1); break;
      case 'Home': spin = initialSpin; pitch = resetPitch; break;
      default: return;
    }
    event.preventDefault();
    invalidate();
  }, { signal });

  const api = {
    setModel(builder, nextAxis = axis, nextPitch = initialPitch, nextDist = camDist, label) {
      if (label) {
        const name = `${label}. Rotate with the arrow keys. Press Home to reset.`;
        canvas.setAttribute('aria-label', name);
        fallback.setAttribute('aria-label', `Illustration of ${label}`);
      }
      if (buildModel === builder && axis === nextAxis && resetPitch === nextPitch && camDist === nextDist) return;
      buildModel = builder;
      axis = nextAxis;
      resetPitch = pitch = nextPitch;
      camDist = nextDist;
      spin = initialSpin;
      modelDirty = true;
      progress = 0;
      demonstrationStart = null;
      demoButton.textContent = 'Play motion';
      invalidate();
    },
    setSpinning(value) { spinning = Boolean(value); invalidate(); },
    isSpinning: () => spinning && !illustration,
    setView(nextSpin, nextPitch) { spin = nextSpin; pitch = nextPitch; invalidate(); },
    refreshTheme: invalidate,
    setVisible(value) { active = value; updateVisibility(); },
    setProgress(value) { progress = THREE.MathUtils.clamp(value, 0, 1); invalidate(); },
    destroy() {
      if (disposed) return;
      disposed = true;
      clearInterval(densityTimer);
      listeners.abort();
      intersection.disconnect();
      resize.disconnect();
      cancelAnimationFrame(animationFrame);
      disposeModel(model);
      disposeModel(floor);
      environment?.dispose();
      renderer?.forceContextLoss();
      renderer?.dispose();
      legend.remove();
      demoButton.remove();
      fallback.remove();
    },
  };
  return api;
}
