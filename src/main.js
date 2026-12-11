import * as THREE from 'three';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { params } from './params.js';
import { createSkyDome } from './scene/sky.js';
import { createGround } from './scene/ground.js';
import { createBirds } from './scene/birds.js';
import { createFlock } from './sim/flock.js';

// ---------------------------------------------------------------- URL params
//
// harness=1  supplied by the test harness: simulated time then moves only
//            through window.__demo.step(), while rendering continues.
// seed=N     PRNG seed (default 1).
// birds=N    starling count, clamped to 1000..6000 (default 4000).
// t=S        pre-advance the simulation by S seconds before the first frame.
// debug=1    show the lil-gui panel on load (hidden by default).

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

// The flock owns the bird state (flat typed arrays); the renderer reads it.
const flock = createFlock(params, 6000);
const birds = createBirds(params, flock);
scene.add(birds.mesh);

// ---------------------------------------------------------------- simulation clock
//
// Fixed 1/60 s sub-steps with a cap per call. Under harness=1 this runs only
// through step(); otherwise the render loop advances it by the real (clamped)
// delta. Each sub-step runs the flocking simulation one tick.

const SIM_DT = 1 / 60;
const MAX_STEPS_PER_CALL = 3600; // 60 s of simulation per call
let simTime = 0;
let simRemainder = 0;

function simulate(dt) {
  flock.step(dt);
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
}

// t=<seconds> pre-rolls the simulation before the first frame.
if (urlParams.has('t')) {
  const preRoll = parseFloat(urlParams.get('t'));
  if (Number.isFinite(preRoll) && preRoll > 0) advanceSim(preRoll);
}

// ---------------------------------------------------------------- debug panel
//
// lil-gui ships inside three.js; instantiating it here proves it bundles with
// the harness build. Hidden by default (debug=1 shows it); the real panel --
// readouts, sliders, the hawk button -- arrives in a later task.

const gui = new GUI({ title: 'Murmuration' });
if (debugMode) gui.show();
else gui.hide();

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
  // Exact camera override for checks that need a precise viewpoint.
  setCamera(px, py, pz, tx, ty, tz) {
    camera.position.set(px, py, pz);
    camera.lookAt(tx, ty, tz);
  },
  birdCount: () => birds.count,
  birdPos: (i) => birds.positionOf(i),
  // Flock statistics, accumulated by the simulation tick (t003 on).
  flockCenter: () => flock.center,
  meanSpeed: () => flock.meanSpeed,
  polarization: () => flock.polarization,
  spread: () => flock.spread,
  gui,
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