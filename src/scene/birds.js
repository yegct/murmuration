import * as THREE from 'three';

// The starlings: one merged non-indexed geometry (~20 triangles: tapered body,
// a small head, two flat wings in a shallow V, a tail fan), drawn as a single
// InstancedMesh at capacity 6000 with an unlit near-black material and fog on.
// Frustum culling is off (the flock is one mesh; culling would pop it out).
//
// The bird state (flat Float32Arrays of positions, velocities and smoothed
// yaw rates) lives in the simulation (src/sim/flock.js); this module rewrites
// every instance matrix each frame from position + velocity heading, with a
// slight roll into turns.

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

export function createBirds(params, flock) {
  const material = new THREE.MeshBasicMaterial({
    color: 0x0b0b10, // unlit near-black silhouette
    fog: true,       // distant birds fade into the sky
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(buildStarlingGeometry(), material, CAPACITY);
  mesh.name = 'starlings';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const pos = flock.pos;
  const vel = flock.vel;
  const turnRate = flock.turnRate;
  mesh.count = Math.min(CAPACITY, flock.count);

  // Per-frame orientation: a basis with +Z along the velocity and up ~ +Y,
  // rolled slightly into turns, composed through one reused matrix (no
  // allocation in the loop).
  const matrix = new THREE.Matrix4();
  const zAxis = new THREE.Vector3();
  const xAxis = new THREE.Vector3();
  const yAxis = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const ALT = new THREE.Vector3(1, 0, 0);

  // Roll into turns: bank angle from the smoothed yaw rate, proportional to
  // it as in a coordinated turn, capped at a steep-but-plausible bank.
  const ROLL_GAIN = 0.35; // seconds of bank per rad/s of yaw
  const MAX_ROLL = 0.85;  // rad, ~49 degrees at the sharpest turn

  function refresh() {
    // Track the live count every frame: a catch removes a starling and
    // respawns it (count constant), but the mesh must never draw a stale slot.
    const liveCount = Math.min(CAPACITY, flock.count);
    mesh.count = liveCount;
    for (let i = 0; i < liveCount; i++) {
      const i3 = i * 3;
      zAxis.set(vel[i3], vel[i3 + 1], vel[i3 + 2]);
      if (zAxis.lengthSq() < 1e-12) zAxis.set(0, 0, 1);
      zAxis.normalize();
      xAxis.crossVectors(UP, zAxis);
      if (xAxis.lengthSq() < 1e-12) xAxis.copy(ALT); // velocity straight up/down
      xAxis.normalize();
      yAxis.crossVectors(zAxis, xAxis);

      // Rotate the wing axis around the heading: a left turn (positive yaw)
      // must drop the left wing, as a real bird banks into its turn. The
      // rotation below lifts +X (the left wing, the bird faces +Z) for a
      // positive roll, so the yaw rate enters negated.
      let roll = -turnRate[i] * ROLL_GAIN;
      if (roll > MAX_ROLL) roll = MAX_ROLL;
      else if (roll < -MAX_ROLL) roll = -MAX_ROLL;
      if (roll > 1e-4 || roll < -1e-4) {
        const cr = Math.cos(roll);
        const sr = Math.sin(roll);
        const rx = xAxis.x * cr + yAxis.x * sr;
        const ry = xAxis.y * cr + yAxis.y * sr;
        const rz = xAxis.z * cr + yAxis.z * sr;
        yAxis.set(yAxis.x * cr - xAxis.x * sr, yAxis.y * cr - xAxis.y * sr, yAxis.z * cr - xAxis.z * sr);
        xAxis.set(rx, ry, rz);
      }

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
      return Math.min(CAPACITY, flock.count);
    },
    positionOf(i) {
      const i3 = i * 3;
      return [pos[i3], pos[i3 + 1], pos[i3 + 2]];
    },
    refresh,
  };
}