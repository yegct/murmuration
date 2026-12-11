import * as THREE from 'three';
import { createRng } from '../rng.js';

// The starlings: one merged non-indexed geometry (~20 triangles: tapered body,
// a small head, two flat wings in a shallow V, a tail fan), drawn as a single
// InstancedMesh at capacity 6000 with an unlit near-black material and fog on.
// Frustum culling is off (the flock is one mesh; culling would pop it out).
//
// Bird state lives in flat Float32Arrays (positions and velocities); the
// flocking rules that move them arrive in t003. This module places the birds
// deterministically from the seed and rewrites every instance matrix each
// frame from position + velocity heading.

const CAPACITY = 6000;

// ---------------------------------------------------------------- geometry
//
// Local space: the bird faces +Z, up is +Y, wings span ±X. About 0.5 long
// (beak z=0.24 to tail z=-0.34) with a wingspan of about 1.0.

function buildStarlingGeometry() {
  const verts = [];
  const tri = (a, b, c) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  // Tapered body: a diamond mid-section stretched to a beak in front and a
  // tail base behind (8 triangles).
  const F = [0, 0.012, 0.24];               // beak tip
  const T = [0, 0.055, 0.02];               // mid-section: top
  const B = [0, -0.05, 0.02];               // mid-section: bottom
  const L = [-0.045, 0.005, 0.02];          // mid-section: left
  const R = [0.045, 0.005, 0.02];           // mid-section: right
  const Rb = [0, 0.005, -0.22];             // tail base
  tri(F, L, T); tri(F, T, R); tri(F, R, B); tri(F, B, L);
  tri(Rb, T, L); tri(Rb, R, T); tri(Rb, B, R); tri(Rb, L, B);

  // Head: a small pyramid bump on the front of the body (4 triangles).
  const HA = [-0.03, 0.035, 0.09];
  const HB = [0.03, 0.035, 0.09];
  const HC = [0.03, 0.03, 0.16];
  const HD = [-0.03, 0.03, 0.16];
  const HP = [0, 0.09, 0.125];
  tri(HA, HB, HP); tri(HB, HC, HP); tri(HC, HD, HP); tri(HD, HA, HP);

  // Wings: flat, swept back, tips raised into a shallow V (3 triangles each:
  // an inner quad split in two plus a tip triangle).
  for (const s of [1, -1]) {
    const wf1 = [0.035 * s, 0.02, 0.09];    // wing root, front
    const wf2 = [0.035 * s, 0.012, -0.09];  // wing root, back
    const wm1 = [0.26 * s, 0.09, 0.03];     // mid wing, front
    const wm2 = [0.26 * s, 0.08, -0.07];    // mid wing, back
    const wt = [0.51 * s, 0.17, -0.1];      // wing tip
    tri(wf1, wm1, wm2); tri(wf1, wm2, wf2); tri(wm1, wt, wm2);
  }

  // Tail: a small fan (2 triangles).
  const TL = [-0.07, 0.02, -0.32];
  const TC = [0, 0.03, -0.34];
  const TR = [0.07, 0.02, -0.32];
  tri(Rb, TL, TC); tri(Rb, TC, TR);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geometry;
}

// ---------------------------------------------------------------- flock

export function createBirds(params) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x0b0b10, // unlit near-black silhouette
    fog: true,       // distant birds fade into the sky
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(buildStarlingGeometry(), material, CAPACITY);
  mesh.name = 'starlings';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const pos = new Float32Array(CAPACITY * 3);
  const vel = new Float32Array(CAPACITY * 3);

  // Deterministic placement from the seed: a loose cluster over the field,
  // centred above the roost point, all sharing a base heading with jitter.
  const rng = createRng((params.seed | 0) + 101);
  const baseHeading = rng.next() * Math.PI * 2;
  for (let i = 0; i < CAPACITY; i++) {
    const angle = rng.next() * Math.PI * 2;
    const radius = 50 * Math.pow(rng.next(), 0.62); // dense middle, soft edge
    const y = 32 + (rng.next() + rng.next() - 1) * 14; // triangular: ~18..46
    pos[3 * i] = Math.cos(angle) * radius;
    pos[3 * i + 1] = y;
    pos[3 * i + 2] = Math.sin(angle) * radius;

    const heading = baseHeading + (rng.next() - 0.5) * 0.8;
    const pitch = (rng.next() - 0.5) * 0.25;
    const speed = 10 + rng.next() * 4;         // cruise-ish, until t003 moves them
    vel[3 * i] = Math.sin(heading) * Math.cos(pitch) * speed;
    vel[3 * i + 1] = Math.sin(pitch) * speed;
    vel[3 * i + 2] = Math.cos(heading) * Math.cos(pitch) * speed;
  }

  const liveCount = Math.min(CAPACITY, Math.max(1, params.birds | 0));
  mesh.count = liveCount;

  // Per-frame orientation: a basis with +Z along the velocity and up ~ +Y,
  // composed through one reused matrix (no allocation in the loop).
  const matrix = new THREE.Matrix4();
  const zAxis = new THREE.Vector3();
  const xAxis = new THREE.Vector3();
  const yAxis = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const ALT = new THREE.Vector3(1, 0, 0);

  function refresh() {
    for (let i = 0; i < liveCount; i++) {
      const i3 = i * 3;
      zAxis.set(vel[i3], vel[i3 + 1], vel[i3 + 2]);
      if (zAxis.lengthSq() < 1e-12) zAxis.set(0, 0, 1);
      zAxis.normalize();
      xAxis.crossVectors(UP, zAxis);
      if (xAxis.lengthSq() < 1e-12) xAxis.copy(ALT); // velocity straight up/down
      xAxis.normalize();
      yAxis.crossVectors(zAxis, xAxis);
      matrix.makeBasis(xAxis, yAxis, zAxis);
      matrix.setPosition(pos[i3], pos[i3 + 1], pos[i3 + 2]);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  refresh();

  return {
    mesh,
    get count() {
      return liveCount;
    },
    positionOf(i) {
      const i3 = i * 3;
      return [pos[i3], pos[i3 + 1], pos[i3 + 2]];
    },
    refresh,
  };
}