"use client";

import * as THREE from "three";

export const PAGE_CURL_SEG_X = 40;
export const PAGE_CURL_SEG_Y = 24;

/**
 * Creates a subdivided turning-leaf geometry pair (front + back faces)
 * hinged along x = 0 so UVs never mirror when the page turns from 0 -> 1.
 */
export function createTurningLeafGeometries(width: number, height: number): {
  frontGeo: THREE.BufferGeometry;
  backGeo: THREE.BufferGeometry;
} {
  const frontGeo = new THREE.PlaneGeometry(width, height, PAGE_CURL_SEG_X, PAGE_CURL_SEG_Y);
  // Shift pivot from center to spine edge (x = 0..width)
  frontGeo.translate(width / 2, 0, 0);

  const backGeo = new THREE.PlaneGeometry(width, height, PAGE_CURL_SEG_X, PAGE_CURL_SEG_Y);
  // Flip X orientation for the back face so UVs read left-to-right when opened to the left
  backGeo.rotateY(Math.PI);
  backGeo.translate(width / 2, 0, -0.005);

  return { frontGeo, backGeo };
}

/**
 * Evaluates a book spine gutter dip profile for flat open pages (`0 <= u <= 1`).
 */
export function gutterLift(u: number): number {
  return Math.sin(Math.min(1, u * 1.45) * Math.PI * 0.5) * 0.055;
}

/**
 * Deforms both front and back turning-leaf geometries along an arc-length-preserving
 * cylindrical curl from `progress = 0` (flat on right) to `progress = 1` (flat on left).
 */
export function updateTurningLeafCurl(
  frontGeo: THREE.BufferGeometry,
  backGeo: THREE.BufferGeometry,
  width: number,
  height: number,
  progress: number,
  direction: 1 | -1 = 1,
) {
  const p = Math.min(1, Math.max(0, progress));
  const cols = PAGE_CURL_SEG_X + 1;
  const rows = PAGE_CURL_SEG_Y + 1;
  const ds = width / PAGE_CURL_SEG_X;

  // Precompute spine-to-edge curve in X-Z plane
  const xCurve = new Float32Array(cols);
  const zCurve = new Float32Array(cols);
  const nxCurve = new Float32Array(cols);
  const nzCurve = new Float32Array(cols);

  let px = 0;
  let pz = gutterLift(0);

  for (let col = 0; col < cols; col++) {
    const u = col / PAGE_CURL_SEG_X;
    const baseAngle = p * Math.PI;
    const lagAmount = Math.sin(p * Math.PI) * 0.72 * Math.pow(u, 1.05);
    const theta = Math.min(
      Math.PI,
      Math.max(0, direction === 1 ? baseAngle - lagAmount : baseAngle + lagAmount * 0.65),
    );

    xCurve[col] = px;
    zCurve[col] = pz + gutterLift(u) * (1 - Math.sin(p * Math.PI));
    // Normal perpendicular to tangent (cos(theta), sin(theta)) pointing toward front face
    nxCurve[col] = -Math.sin(theta);
    nzCurve[col] = Math.cos(theta);

    if (col < PAGE_CURL_SEG_X) {
      px += ds * Math.cos(theta);
      pz += ds * Math.sin(theta);
    }
  }

  const frontPos = frontGeo.attributes.position as THREE.BufferAttribute;
  const backPos = backGeo.attributes.position as THREE.BufferAttribute;

  for (let row = 0; row < rows; row++) {
    const vNorm = row / PAGE_CURL_SEG_Y; // 0..1 top to bottom
    const yBase = (0.5 - vNorm) * height;
    const cornerFlare = Math.sin(p * Math.PI) * 0.045 * (1 - vNorm);

    for (let col = 0; col < cols; col++) {
      const idxFront = row * cols + col;
      // Back plane was rotated by PI around Y, so its local columns go right-to-left
      const idxBack = row * cols + (PAGE_CURL_SEG_X - col);
      const u = col / PAGE_CURL_SEG_X;

      const x = xCurve[col];
      const z = zCurve[col] + cornerFlare * u;
      const y = yBase + Math.sin(u * Math.PI) * Math.sin(p * Math.PI) * 0.035;

      frontPos.setXYZ(idxFront, x, y, z);
      backPos.setXYZ(idxBack, x - nxCurve[col] * 0.005, y, z - nzCurve[col] * 0.005);
    }
  }

  frontPos.needsUpdate = true;
  backPos.needsUpdate = true;
  frontGeo.computeVertexNormals();
  backGeo.computeVertexNormals();
}
