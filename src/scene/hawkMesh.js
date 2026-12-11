import * as THREE from 'three';

// The hawk model (t006): body, head, beak, eyes, a fanned tail and two wings
// of three segments each, ~400 triangles from primitives and flat panels,
// wingspan ~4. Local space matches the starlings: the bird faces +Z, up is
// +Y, wings span +/-X. The wing segments hang in child groups so they can flap
// (rotation about the forward Z axis, with a lag out to the tips) and the tail
// group pitches gently; update(hawk) drives all of it from the hawk's state
// (position, velocity heading, flap phase), so nothing moves on real time.
//
// The materials are the only lit ones in the scene (MeshStandardMaterial);
// everything else is unlit, so the hawk lights (createHawkLights below) cannot
// change how the rest of the scene renders.

// ---------------------------------------------------------------- geometry

// One wing segment: a tapered slab from its root (x=0) to its tip (x=len),
// leading edge at +z, trailing at -z, the tip lifted by `rise` and swept back
// by `sweep`, `thick` thin. 12 triangles; the material is DoubleSide, so the
// winding below does not matter.
function panelVerts(len, zf0, zb0, zf1, zb1, rise, sweep, thick) {
  const v = [];
  const push = (p) => v.push(p[0], p[1], p[2]);
  const tri = (a, b, c) => { push(a); push(b); push(c); };
  const RF = [0, 0, zf0];
  const RB = [0, 0, zb0];
  const TF = [len, rise, zf1 - sweep];
  const TB = [len, rise, zb1 - sweep];
  const BF = [0, -thick, zf0];
  const BB = [0, -thick, zb0];
  const TFb = [len, rise - thick, zf1 - sweep];
  const TBb = [len, rise - thick, zb1 - sweep];
  tri(RF, TF, TB); tri(RF, TB, RB);       // top
  tri(BF, BB, TBb); tri(BF, TBb, TFb);    // bottom
  tri(RF, BF, TFb); tri(RF, TFb, TF);     // leading edge
  tri(RB, TB, TBb); tri(RB, TBb, BB);     // trailing edge
  tri(RF, RB, BB); tri(RF, BB, BF);       // root edge
  tri(TF, TFb, TBb); tri(TF, TBb, TB);    // tip edge
  return v;
}

function panelGeometry(spec, side) {
  const v = panelVerts(...spec);
  if (side < 0) {
    for (let i = 0; i < v.length; i += 3) v[i] = -v[i]; // mirror to -X
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

// Wing segment specs (right wing; the left mirrors them): [len, rootFront,
// rootBack, tipFront, tipBack, rise, sweep, thick]. Chords match joint to
// joint so the segments meet without gaps. Tip x total: 0.66+0.58+0.48 = 1.72
// from the shoulder, +0.28 shoulder offset = 2.0 -> wingspan 4.0.
const WING_SEGS = [
  [0.66, 0.40, -0.28, 0.34, -0.40, 0.05, 0.00, 0.075],
  [0.58, 0.34, -0.40, 0.26, -0.48, 0.05, 0.03, 0.060],
  [0.48, 0.26, -0.48, 0.06, -0.40, 0.08, 0.10, 0.045],
];

// The tail fan: 7 flat feathers spreading from the tail base, tips slightly
// raised and swept. Built as quads in the tail group's local space (-Z back).
function tailGeometry() {
  const v = [];
  const push = (p) => v.push(p[0], p[1], p[2]);
  const quad = (a, b, c, d) => { push(a); push(b); push(c); push(a); push(c); push(d); };
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1; // -1..1 across the fan
    const at = Math.abs(t);
    const bw = 0.030; // half width at the base
    const tw = 0.048; // half width at the tip
    const baseL = [t * 0.06 - bw, 0, 0.05];
    const baseR = [t * 0.06 + bw, 0, 0.05];
    const tipL = [t * 0.40 - tw, 0.05 - at * 0.02, -0.62 + at * 0.13];
    const tipR = [t * 0.40 + tw, 0.05 - at * 0.02, -0.62 + at * 0.13];
    quad(baseL, baseR, tipR, tipL);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- model

export function createHawkMesh(params) {
  const col = params.hawk.colors;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: col.body, roughness: 0.9, metalness: 0,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: col.wing, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: col.beak, roughness: 0.55, metalness: 0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: col.eye, roughness: 0.35, metalness: 0,
  });

  const group = new THREE.Group();
  group.name = 'hawk';

  // Body: a stretched ellipsoid, nose at +z. Head: a smaller ellipsoid sitting
  // high on the front. Beak: a cone pointing +z, tipped slightly down.
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), bodyMat);
  body.scale.set(0.40, 0.34, 0.85);
  body.position.set(0, 0, 0.02);
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), bodyMat);
  head.scale.set(0.24, 0.22, 0.27);
  head.position.set(0, 0.22, 0.80);
  group.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 7), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.12; // cone axis +Y -> +Z, tipped down
  beak.position.set(0, 0.17, 0.98);
  group.add(beak);

  for (const s of [1, -1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), eyeMat);
    eye.position.set(0.20 * s, 0.30, 0.88);
    group.add(eye);
  }

  // Tail: a fan in its own group so it can pitch.
  const tail = new THREE.Group();
  tail.position.set(0, 0.03, -0.76);
  tail.add(new THREE.Mesh(tailGeometry(), wingMat));
  group.add(tail);

  // Wings: shoulder -> mid -> tip child groups, each holding one segment.
  // side +1 is the right wing (+X), -1 the left; the left panels are mirrored
  // and every flap rotation is negated so the wings move together.
  const wings = [];
  for (const side of [1, -1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.28 * side, 0.12, 0.10);
    shoulder.add(new THREE.Mesh(panelGeometry(WING_SEGS[0], side), wingMat));

    const mid = new THREE.Group();
    mid.position.set(WING_SEGS[0][0] * side, WING_SEGS[0][5], 0);
    mid.add(new THREE.Mesh(panelGeometry(WING_SEGS[1], side), wingMat));

    const tip = new THREE.Group();
    tip.position.set(WING_SEGS[1][0] * side, WING_SEGS[1][5], 0);
    tip.add(new THREE.Mesh(panelGeometry(WING_SEGS[2], side), wingMat));

    shoulder.add(mid);
    mid.add(tip);
    group.add(shoulder);
    wings.push({ side, shoulder, mid, tip });
  }

  // ------------------------------------------------------------- animation
  const UP = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3();
  const xAxis = new THREE.Vector3();
  const yAxis = new THREE.Vector3();
  const matrix = new THREE.Matrix4();

  function update(hawk) {
    const p = hawk.pos;
    const v = hawk.vel;
    group.position.set(p.x, p.y, p.z);

    // Face along the velocity (up ~ +Y), then bank into the patrol circle:
    // a positive rotation about the forward axis tips the up axis toward -X,
    // which is toward the circle centre for the hawk's heading (derived in
    // the task notes), so the bank sign follows the yaw rate.
    zAxis.set(v.x, v.y, v.z);
    if (zAxis.lengthSq() < 1e-12) zAxis.set(0, 0, 1);
    zAxis.normalize();
    xAxis.crossVectors(UP, zAxis);
    if (xAxis.lengthSq() < 1e-12) xAxis.set(1, 0, 0);
    xAxis.normalize();
    yAxis.crossVectors(zAxis, xAxis);
    const bank = (hawk.yawRate >= 0 ? 1 : -1) * params.hawk.bank;
    if (Math.abs(bank) > 1e-4) {
      const cb = Math.cos(bank);
      const sb = Math.sin(bank);
      const rx = xAxis.x * cb + yAxis.x * sb;
      const ry = xAxis.y * cb + yAxis.y * sb;
      const rz = xAxis.z * cb + yAxis.z * sb;
      yAxis.set(yAxis.x * cb - xAxis.x * sb, yAxis.y * cb - xAxis.y * sb,
                yAxis.z * cb - xAxis.z * sb);
      xAxis.set(rx, ry, rz);
    }
    matrix.makeBasis(xAxis, yAxis, zAxis);
    group.quaternion.setFromRotationMatrix(matrix);

    // Gentle flap: the shoulder leads, mid and tip follow with a lag; the tail
    // pitches on a slower beat. All from the hawk's simulated flap phase.
    const ph = hawk.flapPhase;
    const amp = params.hawk.flapAmplitude;
    for (const w of wings) {
      w.shoulder.rotation.z = w.side * amp * Math.sin(ph);
      w.mid.rotation.z = w.side * 0.7 * amp * Math.sin(ph - 0.55);
      w.tip.rotation.z = w.side * 0.7 * amp * Math.sin(ph - 1.10);
    }
    tail.rotation.x = params.hawk.tailAmplitude * Math.sin(ph * 0.5 + 1.0);
  }

  update({ pos: { x: 0, y: params.hawk.patrolAltitude, z: params.hawk.patrolRadius },
           vel: { x: 0, y: 0, z: 1 }, flapPhase: 0, yawRate: 1 });

  return { group, update };
}

// ---------------------------------------------------------------- lights
//
// A dim hemisphere fill (dusk sky above, warm earth below) plus a warm
// directional light from the sun direction for the rim. The sun sits ~3 deg
// above the horizon, so the light grazes the hawk: surfaces facing the sun
// catch the warm rim, everything else keeps the hemisphere fill and never
// goes black against the dusk.

export function createHawkLights(params, sunDir) {
  const cfg = params.hawkLights;
  const group = new THREE.Group();
  group.name = 'hawkLights';

  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(params.sunColor, cfg.sunIntensity);
  sun.position.copy(sunDir).multiplyScalar(300);
  const target = new THREE.Object3D(); // aims at the field centre
  group.add(target);
  sun.target = target;
  group.add(sun);

  return group;
}