/**
 * Lightweight, zero-dependency, offline-safe 3D Canvas mesh renderer.
 * Designed for engineering tools & fasteners rotating smoothly around a stable fixed axis
 * with zero WebGL context limits (safe inside multi-iframe warm pools on mobile phones).
 *
 * Features:
 * - Solid 3D primitives (lathe profiles, prisms, boxes, extruded profiles, rings, cruciform flutes)
 * - Fixed visible mechanical axis centerline rod
 * - Blinn-Phong directional lighting + metallic specular highlight + warm amber rim light
 * - Smooth drag-to-spin around tool axis + gentle camera tilt + inertia + keyboard controls
 */

export function vec3(x, y, z) { return [x, y, z]; }
export function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
export function add3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
export function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
export function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
export function norm3(a) {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
}

export function createMesh() {
  return { faces: [] }; // each face: { pts: [[x,y,z],...], color: [r,g,b], metal: 0..1, shine: 8..60, double: bool }
}

export function addQuad(mesh, p0, p1, p2, p3, opts = {}) {
  mesh.faces.push({
    pts: [p0, p1, p2, p3],
    color: opts.color || [165, 178, 194],
    metal: opts.metal ?? 0.6,
    shine: opts.shine ?? 28,
    double: Boolean(opts.double),
  });
}

export function addTri(mesh, p0, p1, p2, opts = {}) {
  mesh.faces.push({
    pts: [p0, p1, p2],
    color: opts.color || [165, 178, 194],
    metal: opts.metal ?? 0.6,
    shine: opts.shine ?? 28,
    double: Boolean(opts.double),
  });
}

/** Rotate a surface profile around the Y-axis (stable tool longitudinal axis) */
export function addLatheY(mesh, profile, segs = 20, opts = {}, angleFn = null) {
  // profile: [{ y, r }] from bottom to top
  for (let i = 0; i < profile.length - 1; i += 1) {
    const a = profile[i];
    const b = profile[i + 1];
    for (let s = 0; s < segs; s += 1) {
      const t0 = (s / segs) * Math.PI * 2;
      const t1 = ((s + 1) / segs) * Math.PI * 2;
      const ra0 = angleFn ? angleFn(a.r, t0, a.y) : a.r;
      const ra1 = angleFn ? angleFn(a.r, t1, a.y) : a.r;
      const rb0 = angleFn ? angleFn(b.r, t0, b.y) : b.r;
      const rb1 = angleFn ? angleFn(b.r, t1, b.y) : b.r;

      const p0 = [Math.cos(t0) * ra0, a.y, Math.sin(t0) * ra0];
      const p1 = [Math.cos(t1) * ra1, a.y, Math.sin(t1) * ra1];
      const p2 = [Math.cos(t1) * rb1, b.y, Math.sin(t1) * rb1];
      const p3 = [Math.cos(t0) * rb0, b.y, Math.sin(t0) * rb0];
      // Outward winding so front faces are lit and back walls are culled cleanly
      addQuad(mesh, p0, p3, p2, p1, opts);
    }
  }
}

/** Add a solid rectangular box centered at (cx, cy, cz) */
export function addBox(mesh, cx, cy, cz, sx, sy, sz, opts = {}) {
  const x0 = cx - sx / 2; const x1 = cx + sx / 2;
  const y0 = cy - sy / 2; const y1 = cy + sy / 2;
  const z0 = cz - sz / 2; const z1 = cz + sz / 2;
  const v = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  addQuad(mesh, v[4], v[5], v[6], v[7], opts); // +z
  addQuad(mesh, v[1], v[0], v[3], v[2], opts); // -z
  addQuad(mesh, v[5], v[1], v[2], v[6], opts); // +x
  addQuad(mesh, v[0], v[4], v[7], v[3], opts); // -x
  addQuad(mesh, v[7], v[6], v[2], v[3], opts); // +y
  addQuad(mesh, v[0], v[1], v[5], v[4], opts); // -y
}

/** Add a solid extruded 2D polygon along Z (centered around zCenter) */
export function addExtrudeZ(mesh, poly2d, depth, zCenter = 0, opts = {}) {
  const z0 = zCenter - depth / 2;
  const z1 = zCenter + depth / 2;
  const n = poly2d.length;
  for (let i = 0; i < n; i += 1) {
    const a = poly2d[i];
    const b = poly2d[(i + 1) % n];
    addQuad(mesh, [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], { ...opts, double: true });
  }
  // Cap using centroid fan (safe for convex/near-convex tool heads)
  let mx = 0; let my = 0;
  poly2d.forEach((p) => { mx += p[0]; my += p[1]; });
  mx /= n; my /= n;
  for (let i = 0; i < n; i += 1) {
    const a = poly2d[i];
    const b = poly2d[(i + 1) % n];
    addTri(mesh, [mx, my, z1], [a[0], a[1], z1], [b[0], b[1], z1], { ...opts, double: true });
    addTri(mesh, [mx, my, z0], [b[0], b[1], z0], [a[0], a[1], z0], { ...opts, double: true });
  }
}

/** Add a hollow ring extruded along Z (ideal for 12-point ring spanner heads) */
export function addRingZ(mesh, cx, cy, rIn, rOut, depth, segs = 24, zCenter = 0, opts = {}, toothAmp = 0) {
  const z0 = zCenter - depth / 2;
  const z1 = zCenter + depth / 2;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const ri0 = rIn + (toothAmp ? Math.sin(a0 * 12) * toothAmp : 0);
    const ri1 = rIn + (toothAmp ? Math.sin(a1 * 12) * toothAmp : 0);

    const o0f = [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, z1];
    const o1f = [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut, z1];
    const o0b = [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, z0];
    const o1b = [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut, z0];

    const i0f = [cx + Math.cos(a0) * ri0, cy + Math.sin(a0) * ri0, z1];
    const i1f = [cx + Math.cos(a1) * ri1, cy + Math.sin(a1) * ri1, z1];
    const i0b = [cx + Math.cos(a0) * ri0, cy + Math.sin(a0) * ri0, z0];
    const i1b = [cx + Math.cos(a1) * ri1, cy + Math.sin(a1) * ri1, z0];

    addQuad(mesh, o0f, o1f, o1b, o0b, { ...opts, double: true }); // outer wall
    addQuad(mesh, i1f, i0f, i0b, i1b, { ...opts, double: true }); // inner wall
    addQuad(mesh, i0f, o0f, o1f, i1f, { ...opts, double: true }); // front cap
    addQuad(mesh, o0b, i0b, i1b, o1b, { ...opts, double: true }); // back cap
  }
}

/** Add a solid hexagonal/square/round prism along Y centered at (cx, cz) */
export function addPrismY(mesh, y0, y1, r, sides = 6, opts = {}, cx = 0, cz = 0) {
  const topPts = [];
  const botPts = [];
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    botPts.push([cx + Math.cos(a) * r, y0, cz + Math.sin(a) * r]);
    topPts.push([cx + Math.cos(a) * r, y1, cz + Math.sin(a) * r]);
  }
  for (let i = 0; i < sides; i += 1) {
    const j = (i + 1) % sides;
    // Outward normals for sides, top (+Y), and bottom (-Y) caps
    addQuad(mesh, botPts[i], topPts[i], topPts[j], botPts[j], opts);
    addTri(mesh, [cx, y1, cz], topPts[j], topPts[i], opts);
    addTri(mesh, [cx, y0, cz], botPts[i], botPts[j], opts);
  }
}

function rotY(p, a) {
  const c = Math.cos(a); const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}
function rotX(p, a) {
  const c = Math.cos(a); const s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}
function rotZ(p, a) {
  const c = Math.cos(a); const s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
}

/**
 * Mounts an interactive axis-locked 3D canvas viewer.
 * The model rotates strictly around its own stable fixed axis (Y-axis for screwdrivers/sockets,
 * Z-axis for spanners/wrenches, etc.), while the user can drag to spin/tilt smoothly.
 */
export function createAxis3DViewer(canvas, {
  axis = 'y', // 'y' | 'z' | 'x'
  initialSpin = 0.5,
  initialPitch = 0.34,
  scale = 1.0,
  autoSpin = true,
  getReducedMotion = () => false,
  getTheme = () => 'dark',
  buildModel,
  onSpinChange,
}) {
  const ctx = canvas.getContext('2d');
  let mesh = buildModel();
  let spinRad = initialSpin;
  let pitchRad = initialPitch;
  let spinning = autoSpin && !getReducedMotion();
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let velSpin = 0;
  let rafId = 0;
  let lastTs = performance.now();
  let destroyed = false;

  const keyLight = norm3([0.55, 0.72, 0.85]);
  const rimLight = norm3([-0.75, 0.25, -0.5]);
  const viewDir = [0, 0, 1];

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function transformPt(p) {
    // Rotate tool strictly around its fixed mechanical axis FIRST
    let q = p;
    if (axis === 'y') q = rotY(q, spinRad);
    else if (axis === 'z') q = rotZ(q, spinRad);
    else q = rotX(q, spinRad);
    // Gentle camera pitch so user views along or slightly across the stable axis
    q = rotX(q, pitchRad);
    return q;
  }

  function project(p, w, h, fovScale) {
    const camZ = 420;
    const z = camZ - p[2];
    const f = fovScale / Math.max(80, z);
    return [w / 2 + p[0] * f, h / 2 - p[1] * f, p[2]];
  }

  function draw() {
    const { w, h } = resize();
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, w, h);

    // Subtle studio floor gradient
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    if (isLight) {
      bg.addColorStop(0, '#ebe7de');
      bg.addColorStop(1, '#ddd8cd');
    } else {
      bg.addColorStop(0, '#1c2531');
      bg.addColorStop(1, '#0f141a');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const fovScale = Math.min(w, h) * 1.48 * scale;

    // Draw fixed stable rotation axis dashed line behind/through model
    const aLen = 132;
    const ax0 = axis === 'y' ? [0, -aLen, 0] : (axis === 'x' ? [-aLen, 0, 0] : [0, 0, -aLen]);
    const ax1 = axis === 'y' ? [0, aLen, 0] : (axis === 'x' ? [aLen, 0, 0] : [0, 0, aLen]);
    const pA = project(rotX(ax0, pitchRad), w, h, fovScale);
    const pB = project(rotX(ax1, pitchRad), w, h, fovScale);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = isLight ? 'rgba(184, 110, 0, 0.55)' : 'rgba(240, 165, 43, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pA[0], pA[1]);
    ctx.lineTo(pB[0], pB[1]);
    ctx.stroke();
    ctx.restore();

    // Transform & sort faces back-to-front
    const projected = [];
    for (let i = 0; i < mesh.faces.length; i += 1) {
      const f = mesh.faces[i];
      const tPts = f.pts.map(transformPt);
      const e1 = sub3(tPts[1], tPts[0]);
      const e2 = sub3(tPts[2], tPts[0]);
      let n = norm3(cross3(e1, e2));
      const facing = dot3(n, viewDir);
      if (facing <= 0) {
        if (!f.double) continue;
        n = [-n[0], -n[1], -n[2]];
      }

      let avgZ = 0;
      const scr = tPts.map((pt) => {
        avgZ += pt[2];
        return project(pt, w, h, fovScale);
      });
      avgZ /= tPts.length;

      // Blinn-Phong shading + warm amber workshop rim light
      const diff = Math.max(0, dot3(n, keyLight));
      const hVec = norm3(add3(keyLight, viewDir));
      const spec = Math.pow(Math.max(0, dot3(n, hVec)), f.shine) * f.metal;
      const rim = Math.max(0, dot3(n, rimLight)) * 0.42;

      const baseAmb = isLight ? 0.4 : 0.28;
      const lit = baseAmb + diff * 0.72;
      const r = Math.min(255, Math.round(f.color[0] * lit + spec * 240 + rim * 240 * 0.45));
      const g = Math.min(255, Math.round(f.color[1] * lit + spec * 240 + rim * 165 * 0.42));
      const b = Math.min(255, Math.round(f.color[2] * lit + spec * 245 + rim * 60 * 0.35));

      projected.push({ scr, avgZ, fill: `rgb(${r},${g},${b})` });
    }

    projected.sort((a, b) => a.avgZ - b.avgZ);

    for (let i = 0; i < projected.length; i += 1) {
      const f = projected[i];
      ctx.beginPath();
      ctx.moveTo(f.scr[0][0], f.scr[0][1]);
      for (let j = 1; j < f.scr.length; j += 1) {
        ctx.lineTo(f.scr[j][0], f.scr[j][1]);
      }
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      ctx.strokeStyle = f.fill;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }

    // Stable axis badge
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = isLight ? '#985a00' : '#f0a52b';
    ctx.fillText(`FIXED ${axis.toUpperCase()}-AXIS`, 12, 20);
    const deg = Math.round(((spinRad * 180) / Math.PI) % 360 + 360) % 360;
    ctx.textAlign = 'right';
    ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
    ctx.fillText(`${deg}°`, w - 12, 20);
    ctx.textAlign = 'left';
  }

  function loop(now) {
    if (destroyed) return;
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (!dragging) {
      if (spinning && !getReducedMotion()) {
        spinRad += dt * 0.85;
        if (onSpinChange) onSpinChange(spinRad);
      } else if (Math.abs(velSpin) > 0.002) {
        spinRad += velSpin * dt;
        velSpin *= 0.92;
        if (onSpinChange) onSpinChange(spinRad);
      }
    }

    draw();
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
  }
  function onMove(e) {
    if (!dragging) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    spinRad += dx * 0.015;
    velSpin = dx * 0.45;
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

  rafId = requestAnimationFrame(loop);

  return {
    setModel(nextBuilder, nextAxis = axis, nextPitch = pitchRad, nextScale = scale) {
      axis = nextAxis;
      pitchRad = nextPitch;
      scale = nextScale;
      mesh = nextBuilder();
      draw();
    },
    setSpinning(v) { spinning = Boolean(v); },
    isSpinning() { return spinning; },
    setView(s, p) { spinRad = s; pitchRad = p; draw(); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    },
  };
}
