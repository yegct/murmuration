import * as THREE from 'three';

// Three dark silhouette obstacles on the field -- a tree, a barn and a
// pylon -- each a simple visible model plus an analytic vertical cylinder
// {x, z, radius, height}. The cylinders are what the avoidance rule tests:
// a cheap distance-to-axis test inside the lookahead (src/sim/flock.js).
// The same shape list is exposed as window.__demo.obstacles().
//
// The models are unlit near-black silhouettes (like the starlings) with fog
// on, so they read as dark shapes against the glow and fade with distance.
// Every part of a model stays inside its cylinder, so a bird that avoids
// the cylinder never visually clips the model.

function silhouetteMaterial() {
  return new THREE.MeshBasicMaterial({ color: 0x0d0c12, fog: true });
}

// ---- tree: trunk + a cluster of blob canopy --------------------------------

function buildTree(mat) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.15, 10, 7), mat);
  trunk.position.y = 5;
  g.add(trunk);
  // Canopy: overlapping irregular blobs sitting on the trunk, its bottom
  // overlapping the trunk top so the silhouette reads as one tree. Centre +
  // radius stay within the 5-unit cylinder, top under the 22-unit height.
  const blobs = [
    [0.0, 14.0, 0.0, 3.6], [2.4, 12.6, 1.0, 2.3], [-2.2, 13.0, -1.2, 2.4],
    [0.9, 11.8, -2.4, 2.2], [-1.4, 12.2, 2.2, 2.3], [0.3, 17.6, 0.5, 2.6],
    [-1.0, 16.2, -1.8, 2.2], [1.6, 16.0, 1.9, 2.1], [-0.4, 10.6, 0.6, 2.4],
  ];
  for (const [x, y, z, r] of blobs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(x, y, z);
    g.add(m);
  }
  return g;
}

// ---- barn: box body + gable roof prism -------------------------------------

function buildBarn(mat) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(11, 7, 8), mat);
  body.position.y = 3.5;
  g.add(body);

  // Roof: a prism with the ridge along x, 7 units up to 10.2.
  const hw = 5.8, hd = 4.3, h = 3.2;
  const A = [-hw, 7, -hd], B = [hw, 7, -hd], C = [hw, 7, hd], D = [-hw, 7, hd];
  const E = [-hw, 7 + h, 0], F = [hw, 7 + h, 0];
  const verts = [];
  const tri = (a, b, c) => verts.push(...a, ...b, ...c);
  tri(A, B, F); tri(A, F, E);   // south slope
  tri(D, C, F); tri(D, F, E);   // north slope
  tri(A, E, D);                 // west gable
  tri(B, C, F);                 // east gable
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.add(new THREE.Mesh(geo, mat));
  return g;
}

// ---- pylon: four leaning legs, braces, two crossarms -----------------------

function buildPylon(mat) {
  const g = new THREE.Group();
  const H = 34;
  const tilt = Math.atan(1.25 / H); // legs lean inward toward the top
  const legGeo = new THREE.BoxGeometry(0.34, H, 0.34);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(sx * 1.05, H / 2, sz * 1.05);
    // Lean the top of each leg inward (toward the axis).
    leg.rotation.set(-sz * tilt, 0, sx * tilt);
    g.add(leg);
  }
  // Horizontal braces square ring at three heights, following the legs.
  for (const y of [8, 17, 26]) {
    const off = 1.05 + (H / 2 - y) * Math.tan(tilt);
    for (const s of [1, -1]) {
      const bx = new THREE.Mesh(new THREE.BoxGeometry(off * 2, 0.22, 0.22), mat);
      bx.position.set(0, y, s * off);
      g.add(bx);
      const bz = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, off * 2), mat);
      bz.position.set(s * off, y, 0);
      g.add(bz);
    }
  }
  // Crossarms near the top (tips stay inside the 2.6-unit cylinder).
  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.3, 0.3), mat);
  arm1.position.y = 27;
  g.add(arm1);
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.3, 0.3), mat);
  arm2.position.y = 31.5;
  g.add(arm2);
  const spike = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), mat);
  spike.position.y = 34.5; // top at 36, the cylinder height
  g.add(spike);
  return g;
}

// ---- assembly ---------------------------------------------------------------

// Placement: inside the flock's flow. The flock is pulled to the roost point
// (0, 35, 0) and sweeps a ~50-unit disc around it, so obstacles 25-35 units
// from the roost are met repeatedly as the flock drifts and turns.
const DEFS = [
  { type: 'tree', x: 20, z: -16, radius: 5.0, height: 22, build: buildTree },
  { type: 'barn', x: -24, z: 12, radius: 7.3, height: 10.2, build: buildBarn },
  { type: 'pylon', x: 0, z: -32, radius: 2.6, height: 36, build: buildPylon },
];

export function createObstacles() {
  const mat = silhouetteMaterial();
  const group = new THREE.Group();
  group.name = 'obstacles';
  const shapes = DEFS.map((d) => ({
    type: d.type, x: d.x, z: d.z, radius: d.radius, height: d.height,
  }));
  for (const d of DEFS) {
    const model = d.build(mat);
    model.position.set(d.x, 0, d.z);
    group.add(model);
  }
  return { group, shapes };
}