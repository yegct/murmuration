import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// The camera rig (t004). One state machine owns the camera:
//
//   auto    low pose on the +z side of the flock, panning (smoothed) toward
//           the flock centre, keeping it ~autoDistance away in frame
//   manual  damped OrbitControls (orbit + zoom); entered by pointer/wheel
//   ease    smoothstep blend from the manual pose back to the auto pose,
//           started idleTimeout seconds after the last input
//   top / flock / side / obstacle / hawk
//           fixed poses for the ?view= presets; top and flock re-place the
//           camera every frame relative to the flock centre, hawk re-places
//           it relative to the hawk every frame, side and obstacle are static
//   exact   the ?campos/?lookat override -- holds its pose exactly
//   pinned  programmatic setCamera() (used by checks) -- holds its pose
//
// Every mode advances through update(dt), which main.js calls from the sim
// sub-step: under harness=1 the whole rig (pan lerp, orbit damping, idle
// countdown, ease-back) is driven only by step(), so checks are deterministic.

export function createCameraRig(params, camera, domElement, flockCenter, options = {}) {
  const cfg = params.cameraRig;
  const opt = options || {};

  let mode = 'auto';
  if (opt.mode === 'top' || opt.mode === 'side' || opt.mode === 'flock' ||
      opt.mode === 'obstacle' || opt.mode === 'hawk') mode = opt.mode;
  else if (opt.mode === 'exact') mode = 'exact';

  // The hawk's position for the view=hawk preset (set by main.js).
  const hawkPos = opt.hawkPos || (() => ({ x: 0, y: 55, z: 70 }));

  // ---- OrbitControls (the manual override) --------------------------------
  // Disabled until the user grabs; the window-capture listeners below run
  // before OrbitControls' own canvas listeners, so the same pointerdown that
  // enables the controls is the one that starts the drag.
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = cfg.orbit.dampingFactor;
  controls.rotateSpeed = cfg.orbit.rotateSpeed;
  controls.enablePan = false; // orbit and zoom only
  controls.minDistance = cfg.orbit.minDistance;
  controls.maxDistance = cfg.orbit.maxDistance;
  controls.maxPolarAngle = cfg.orbit.maxPolarAngle;
  controls.enabled = false;

  // ---- auto-tracking state --------------------------------------------------
  const smoothed = new THREE.Vector3(); // smoothed flock centre
  const aim = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const desiredAim = new THREE.Vector3();
  const c0 = flockCenter();
  smoothed.set(c0.x, c0.y, c0.z);

  // ease-back state
  const easeFromPos = new THREE.Vector3();
  const easeFromQuat = new THREE.Quaternion();
  const lookMatrix = new THREE.Matrix4();
  const targetQuat = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  let easeT = 0;
  let idleTime = 0;

  function advanceAuto(dt) {
    const c = flockCenter();
    const kc = 1 - Math.exp(-dt / cfg.centerTau);
    smoothed.x += (c.x - smoothed.x) * kc;
    smoothed.y += (c.y - smoothed.y) * kc;
    smoothed.z += (c.z - smoothed.z) * kc;
    // Low pose on the +z side: distance to the centre is hypot(autoBack,
    // centre.y - autoHeight), inside 80..120 for the flock's whole altitude
    // band (8..70), so the flock stays framed at a sane distance.
    targetPos.set(smoothed.x, cfg.autoHeight, smoothed.z + cfg.autoBack);
    desiredAim.set(smoothed.x, smoothed.y + cfg.lookUp, smoothed.z);
  }

  function applyAutoPose(dt) {
    advanceAuto(dt);
    const kp = 1 - Math.exp(-dt / cfg.panTau);
    camera.position.lerp(targetPos, kp);
    const ka = 1 - Math.exp(-dt / cfg.aimTau);
    aim.lerp(desiredAim, ka);
    camera.lookAt(aim);
  }

  function enterManual() {
    mode = 'manual';
    idleTime = 0;
    controls.target.copy(aim); // orbit around what the camera was looking at
    controls.enabled = true;
  }

  function beginEase() {
    mode = 'ease';
    easeT = 0;
    easeFromPos.copy(camera.position);
    easeFromQuat.copy(camera.quaternion);
    controls.enabled = false;
  }

  function update(dt) {
    switch (mode) {
      case 'auto':
        applyAutoPose(dt);
        break;

      case 'manual':
        idleTime += dt;
        controls.update();
        if (idleTime >= cfg.idleTimeout) beginEase();
        break;

      case 'ease': {
        advanceAuto(dt); // the auto pose keeps tracking while easing back
        easeT += dt / cfg.easeDuration;
        const t = easeT >= 1 ? 1 : easeT * easeT * (3 - 2 * easeT); // smoothstep
        camera.position.lerpVectors(easeFromPos, targetPos, t);
        lookMatrix.lookAt(camera.position, desiredAim, UP);
        targetQuat.setFromRotationMatrix(lookMatrix);
        camera.quaternion.copy(easeFromQuat).slerp(targetQuat, t);
        aim.copy(desiredAim);
        if (easeT >= 1) mode = 'auto';
        break;
      }

      case 'top':
      case 'flock': {
        const c = flockCenter();
        const off = cfg.presets[mode];
        camera.position.set(c.x + off.offsetX, c.y + off.offsetY, c.z + off.offsetZ);
        camera.lookAt(c.x, c.y, c.z);
        break;
      }

      case 'side': {
        const p = cfg.presets.side;
        camera.position.set(p.posX, p.posY, p.posZ);
        // The position is static ("holds its pose"), but aiming at the flock
        // keeps the subject in frame as it drifts across the field.
        const c = flockCenter();
        camera.lookAt(c.x, c.y, c.z);
        break;
      }

      case 'hawk': {
        // Follows the hawk: a fixed offset from it, re-aimed every tick, so
        // the hawk stays centred while it circles the field.
        const h = hawkPos();
        const off = cfg.presets.hawk;
        camera.position.set(h.x + off.offsetX, h.y + off.offsetY, h.z + off.offsetZ);
        camera.lookAt(h.x, h.y, h.z);
        break;
      }

      // 'obstacle', 'exact' and 'pinned' hold their pose; nothing to advance.
    }
  }

  // ---- interaction ----------------------------------------------------------
  // Capture phase on window: runs before OrbitControls' own listeners on the
  // canvas, so the controls are enabled by the time the same event reaches
  // them. Presets, the exact override and pinned poses never pick up input.
  const pickable = () => mode === 'auto' || mode === 'ease' || mode === 'manual';

  function onPointerDown() {
    if (!pickable()) return;
    if (mode !== 'manual') enterManual();
    idleTime = 0;
  }
  function onPointerMove(e) {
    if (mode === 'manual' && e.buttons > 0) idleTime = 0;
  }
  function onPointerUp() {
    if (mode === 'manual') idleTime = 0;
  }
  function onWheel() {
    if (!pickable()) return;
    if (mode !== 'manual') enterManual();
    idleTime = 0;
  }

  window.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('pointermove', onPointerMove, true);
  window.addEventListener('pointerup', onPointerUp, true);
  window.addEventListener('pointercancel', onPointerUp, true);
  window.addEventListener('wheel', onWheel, true);

  // ---- poses set from outside ------------------------------------------------

  function setPose(px, py, pz, tx, ty, tz) {
    controls.enabled = false;
    camera.position.set(px, py, pz);
    camera.lookAt(tx, ty, tz);
    aim.set(tx, ty, tz);
  }

  // Exact override from the URL (?campos/?lookat).
  if (mode === 'exact') {
    const p = opt.exactPose;
    if (p) setPose(p[0], p[1], p[2], p[3], p[4], p[5]);
  }

  // ---- initial pose ----------------------------------------------------------
  // Place the camera for the initial mode right away, so the very first frame
  // (before any step) already shows the mode's framing. For auto this snaps
  // to the tracking pose over the flock's spawn centre, so tracking starts
  // with no lurch from the default static pose. The OrbitControls constructor
  // had pointed the camera at the origin; this overwrites that.
  {
    const c = flockCenter();
    if (mode === 'auto') {
      smoothed.set(c.x, c.y, c.z);
      targetPos.set(smoothed.x, cfg.autoHeight, smoothed.z + cfg.autoBack);
      desiredAim.set(smoothed.x, smoothed.y + cfg.lookUp, smoothed.z);
      camera.position.copy(targetPos);
      aim.copy(desiredAim);
      camera.lookAt(aim);
      controls.target.copy(aim);
    } else if (mode === 'top' || mode === 'flock') {
      const off = cfg.presets[mode];
      camera.position.set(c.x + off.offsetX, c.y + off.offsetY, c.z + off.offsetZ);
      camera.lookAt(c.x, c.y, c.z);
      controls.target.set(c.x, c.y, c.z);
    } else if (mode === 'side') {
      const p = cfg.presets.side;
      camera.position.set(p.posX, p.posY, p.posZ);
      camera.lookAt(c.x, c.y, c.z);
      controls.target.set(c.x, c.y, c.z);
    } else if (mode === 'obstacle') {
      const p = cfg.presets.obstacle;
      camera.position.set(p.posX, p.posY, p.posZ);
      camera.lookAt(p.lookX, p.lookY, p.lookZ);
      controls.target.set(p.lookX, p.lookY, p.lookZ);
    } else if (mode === 'hawk') {
      const h = hawkPos();
      const off = cfg.presets.hawk;
      camera.position.set(h.x + off.offsetX, h.y + off.offsetY, h.z + off.offsetZ);
      camera.lookAt(h.x, h.y, h.z);
      controls.target.set(h.x, h.y, h.z);
    }
  }

  return {
    update,
    // Programmatic pose (window.__demo.setCamera): pins the camera, so auto
    // tracking cannot fight a check that positions it by hand.
    pin(px, py, pz, tx, ty, tz) {
      mode = 'pinned';
      setPose(px, py, pz, tx, ty, tz);
    },
    get mode() {
      return mode;
    },
    controls,
  };
}