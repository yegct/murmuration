import * as THREE from 'three';
import { params } from './params.js';
import { createSkyDome, computeSunDir } from './scene/sky.js';
import { createGround } from './scene/ground.js';
import { createObstacles } from './scene/obstacles.js';
import { createBirds } from './scene/birds.js';
import { createHawkMesh, createHawkLights } from './scene/hawkMesh.js';
import { createFlock } from './sim/flock.js';
import { createHawk } from './sim/hawk.js';
import { createStats } from './stats.js';
import { createCameraRig } from './cameraRig.js';
import { createDebugPanel } from './debug.js';

// ---------------------------------------------------------------- URL params
//
// harness=1  supplied by the test harness: simulated time then moves only
//            through window.__demo.step(), while rendering continues.
// seed=N     PRNG seed (default 1).
// birds=N    starling count, clamped to 1000..6000 (default 4000).
// t=S        pre-advance the simulation by S seconds before the first frame.
// debug=1    show the lil-gui panel on load (hidden by default).
// view=N     camera preset: auto (default) | top | side | flock | hawk |
//            obstacle. Every preset holds a fixed pose -- no auto-tracking,
//            no orbit pickup -- so screenshots are stable (hawk re-aims at
//            the hawk each tick).
// campos=X,Y,Z & lookat=X,Y,Z
//            exact camera override; disables presets and auto-tracking.

const urlParams = new URLSearchParams(window.location.search);
const harnessMode = urlParams.get('harness') === '1';
const debugMode = urlParams.get('debug') === '1';

if (urlParams.has('seed')) {
  const seed = parseInt(urlParams.get('seed'), 10);
  if (Number.isFinite(seed)) params.seed = seed;
}
if (urlParams.has('birds')) {
  const birds = parseInt(urlParams.get('birds'), 10);
  if (Number.isFinite(birds)) params.birds = Math.min(6000, Math.max(1000, birds));
}

// Camera preset / exact override (t004).
let rigMode = 'auto';
const viewName = urlParams.get('view');
if (viewName === 'top' || viewName === 'side' || viewName === 'flock' ||
    viewName === 'obstacle' || viewName === 'hawk') rigMode = viewName;
let exactPose = null;
{
  const campos = urlParams.get('campos');
  const lookat = urlParams.get('lookat');
  if (campos !== null && lookat !== null) {
    const c = campos.split(',').map(parseFloat);
    const l = lookat.split(',').map(parseFloat);
    if (c.length === 3 && l.length === 3 &&
        c.every(Number.isFinite) && l.every(Number.isFinite)) {
      exactPose = [...c, ...l];
      rigMode = 'exact';
    }
  }
}

// ---------------------------------------------------------------- renderer

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(new THREE.Color(params.skyHorizon));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(params.fogColor, params.fogNear, params.fogFar);

const camera = new THREE.PerspectiveCamera(
  params.cameraFov,
  window.innerWidth / window.innerHeight,
  params.cameraNear,
  params.cameraFar,
);
camera.position.set(...params.cameraPosition);
camera.lookAt(...params.cameraLookAt);

scene.add(createSkyDome(params));
scene.add(createGround(params, renderer));

// The obstacles (t005): dark silhouettes plus their analytic cylinders,
// which the flock's avoidance rule steers around.
const obstacles = createObstacles();
scene.add(obstacles.group);

// The flock owns the bird state (flat typed arrays); the renderer reads it.
// The hawk (created below) reads the flock's isolation data and removes caught
// starlings; the flock reads the hawk's position for its panic rule. A lazy
// ref breaks the construction cycle.
const hawkRef = { current: null };
const flock = createFlock(params, 6000, obstacles.shapes, () => hawkRef.current);
const birds = createBirds(params, flock);
scene.add(birds.mesh);

// The hawk (t006 model, t007 state machine): patrol -> stalk -> stoop ->
// recover, with catch/respawn and obstacle/ground avoidance. The model's
// lights (dim hemisphere fill + a warm sun rim) are the only lit-light setup
// in the scene; every other material is unlit and unaffected by them.
const hawk = createHawk(params, { flock, obstacles: obstacles.shapes });
hawkRef.current = hawk;
const hawkMesh = createHawkMesh(params);
scene.add(hawkMesh.group);
scene.add(createHawkLights(params, computeSunDir(params)));

// Live stats object (window.murmuration), fed by the sim tick's accumulators.
const stats = createStats(flock, hawk);

// The camera rig (t004): auto-tracking by default, orbit on drag, fixed
// poses for the ?view= presets and the ?campos/?lookat override. The hawk
// preset follows the hawk through the callback below.
const rig = createCameraRig(params, camera, renderer.domElement, () => flock.center, {
  mode: rigMode,
  exactPose,
  hawkPos: () => hawk.pos,
});

// ---------------------------------------------------------------- simulation clock
//
// Fixed 1/60 s sub-steps with a cap per call. Under harness=1 this runs only
// through step(); otherwise the render loop advances it by the real (clamped)
// delta. Each sub-step runs the flocking simulation one tick, then advances
// the camera rig -- so under harness=1 all camera motion (pan, orbit
// damping, idle countdown, ease-back) is driven by step() alone.

const SIM_DT = 1 / 60;
const MAX_STEPS_PER_CALL = 3600; // 60 s of simulation per call
let simTime = 0;
let simRemainder = 0;

function simulate(dt) {
  flock.step(dt);
  hawk.step(dt);
  rig.update(dt);
}

function advanceSim(seconds) {
  simRemainder += seconds;
  let steps = 0;
  while (simRemainder >= SIM_DT && steps < MAX_STEPS_PER_CALL) {
    simRemainder -= SIM_DT;
    steps++;
    simulate(SIM_DT);
    simTime += SIM_DT;
  }
  if (steps >= MAX_STEPS_PER_CALL) simRemainder = 0; // drop the excess
  stats.update(); // fresh for anyone probing right after a step()
}

// t=<seconds> pre-rolls the simulation before the first frame.
if (urlParams.has('t')) {
  const preRoll = parseFloat(urlParams.get('t'));
  if (Number.isFinite(preRoll) && preRoll > 0) advanceSim(preRoll);
}

// ---------------------------------------------------------------- debug panel
//
// The real panel (t008): readouts bound to window.murmuration, sliders on the
// shared params object, and the release-hawk button (src/debug.js). Hidden by
// default; ?debug=1 shows it on load and the D key toggles it from there.

const debug = createDebugPanel({
  params,
  stats: stats.stats, // window.murmuration: the readouts track it directly
  flock,
  hawk,
  showOnLoad: debugMode,
});

// ---------------------------------------------------------------- test contract

let frameCount = 0;

const demo = {
  ready: false,
  get frame() {
    return frameCount;
  },
  step(seconds) {
    if (Number.isFinite(seconds) && seconds > 0) advanceSim(seconds);
  },
  simTime: () => simTime,
  scene,
  camera: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z }),
  // Exact camera override for checks that need a precise viewpoint; pins
  // the rig so auto-tracking cannot move the camera afterwards.
  setCamera(px, py, pz, tx, ty, tz) {
    rig.pin(px, py, pz, tx, ty, tz);
  },
  cameraMode: () => rig.mode,
  birdCount: () => birds.count,
  birdPos: (i) => birds.positionOf(i),
  // Resize the live flock (the count slider and the panel use the same path).
  setCount: (n) => debug.setCount(n),
  // The analytic obstacle cylinders {type, x, z, radius, height} (t005).
  obstacles: () => obstacles.shapes,
  // Flock statistics, accumulated by the simulation tick (t003 on).
  flockCenter: () => flock.center,
  meanSpeed: () => flock.meanSpeed,
  polarization: () => flock.polarization,
  spread: () => flock.spread,
  // The hawk (t006 patrol; t007 state machine + catch/respawn).
  hawkPos: () => ({ x: hawk.pos.x, y: hawk.pos.y, z: hawk.pos.z }),
  // The hawk's initialised starting position (t011b): where the simulation
  // declared the hawk begins for this seed -- a pure function of the seed,
  // snapshotted before the first tick.
  hawkStart: () => ({ x: hawk.startPos.x, y: hawk.startPos.y, z: hawk.startPos.z }),
  hawkState: () => hawk.state,
  catches: () => hawk.catches,
  releaseHawk: () => hawk.release(),
  gui: debug.gui,
  params,
};
window.__demo = demo;

// ---------------------------------------------------------------- render loop

let lastRealTime = performance.now();

function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  const realDt = Math.min((now - lastRealTime) / 1000, 0.1);
  lastRealTime = now;

  // Under harness=1 nothing advances by real time; the loop only keeps
  // rendering the current state so screenshots stay repeatable.
  if (!harnessMode) advanceSim(realDt);

  birds.refresh(); // instance matrices from position + heading, every frame
  hawkMesh.update(hawk); // hawk pose + flap, from its simulated state
  stats.noteRender(realDt); // fps EMA from the real frame time
  stats.update();
  debug.updateReadouts(); // panel readouts track window.murmuration
  renderer.render(scene, camera);
  frameCount++;
  if (!demo.ready) demo.ready = true;
}
requestAnimationFrame(frameLoop);

// ---------------------------------------------------------------- resize

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});