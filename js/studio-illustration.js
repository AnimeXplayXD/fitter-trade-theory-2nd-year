import * as THREE from './vendor/three.module.min.js';

// A still, shaded projection of the selected geometry for devices without WebGL.
export function drawModelIllustration(canvas, model, camera, width, height, scale) {
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const halfWidth = canvas.width / 2;
  const halfHeight = canvas.height / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  camera.updateMatrixWorld();
  model.updateWorldMatrix(true, true);
  const matrix = new THREE.Matrix4();
  const ndc = new THREE.Vector3();
  const faces = [];

  model.traverseVisible((mesh) => {
    if (!mesh.isMesh) return;
    if (mesh.isInstancedMesh) {
      const instance = new THREE.Matrix4();
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i, instance);
        project(mesh, instance.premultiply(mesh.matrixWorld));
      }
    } else project(mesh, mesh.matrixWorld);
  });

  function project(mesh, world) {
    const position = mesh.geometry.getAttribute('position');
    const index = mesh.geometry.getIndex();
    if (!position) return;
    matrix.multiplyMatrices(camera.matrixWorldInverse, world);
    matrix.premultiply(camera.projectionMatrix);
    const projected = new Float32Array(position.count * 3);
    for (let vertex = 0; vertex < position.count; vertex += 1) {
      ndc.fromBufferAttribute(position, vertex).applyMatrix4(matrix);
      const offset = vertex * 3;
      projected[offset] = (1 + ndc.x) * halfWidth;
      projected[offset + 1] = (1 - ndc.y) * halfHeight;
      projected[offset + 2] = ndc.z;
    }
    const color = mesh.material.color || new THREE.Color(0xa9a29a);
    const rgb = color.clone().convertLinearToSRGB();
    const total = index?.count ?? position.count;
    for (let offset = 0; offset + 2 < total; offset += 3) {
      const a = (index ? index.getX(offset) : offset) * 3;
      const b = (index ? index.getX(offset + 1) : offset + 1) * 3;
      const c = (index ? index.getX(offset + 2) : offset + 2) * 3;
      const dx = projected[b] - projected[a];
      const dy = projected[b + 1] - projected[a + 1];
      const ex = projected[c] - projected[a];
      const ey = projected[c + 1] - projected[a + 1];
      const nz = dx * ey - dy * ex;
      if (nz >= -0.009) continue;
      const dz = (projected[b + 2] - projected[a + 2]) * 5200;
      const ez = (projected[c + 2] - projected[a + 2]) * 5200;
      const nx = dy * ez - dz * ey;
      const ny = dz * ex - dx * ez;
      const cosine = Math.max(0, (0.28 * nx + 0.62 * ny - 0.73 * nz) / Math.hypot(nx, ny, nz));
      const shade = 0.52 + 0.62 * cosine;
      const fill = `rgb(${Math.round(rgb.r * 245 * shade)} ${Math.round(rgb.g * 245 * shade)} ${Math.round(rgb.b * 245 * shade)})`;
      const depth = projected[a + 2] + projected[b + 2] + projected[c + 2];
      faces.push({ projected, a, b, c, fill, depth });
    }
  }

  faces.sort((a, b) => b.depth - a.depth);
  ctx.lineWidth = 0.45;
  for (const { projected, a, b, c, fill } of faces) {
    ctx.beginPath();
    ctx.moveTo(projected[a], projected[a + 1]);
    ctx.lineTo(projected[b], projected[b + 1]);
    ctx.lineTo(projected[c], projected[c + 1]);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
}
