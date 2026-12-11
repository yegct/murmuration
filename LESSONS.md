# Lessons

- From a camera ~8 units above flat ground a linear fog gradient compresses
  into a thin band at the horizon: fogNear must be in the tens of units for
  the field to visibly fade.
- (machine) three.js r187 injects `linearToOutputTexel` into every non-raw
  ShaderMaterial's fragment prefix; a shader writing linear colour ends with
  `#include <colorspace_fragment>`.
- `three/addons/libs/lil-gui.module.min.js` (lil-gui 0.17) bundles into the
  single-file harness build without issue.
- The harness caps one js action (and any step() calls inside it) at ~15 s
  of wall time: split long simulated runs across several js actions.
- Harness `move`/`click`/`drag` coords are viewport fractions (0..1);
  `drag` dispatches real pointer events.
- (machine) Under harness=1 a view's frame-time median reflects steady-state
  rendering only: synchronous step() seconds between frames did not enter it
  (three step(20) calls measured 0.74 ms).
- (machine) Headless Chromium's rAF is not vsync-locked here: at ~0.7 ms
  frames the fps EMA reads ~1500; frame-time checks measure render cost, not
  that fps.
- (machine) r187 OrbitControls calls update() once in its constructor, aiming
  at controls.target (default origin): a rig must re-apply its pose right
  after. Each update() re-derives the orbit from position+target; with
  enableDamping the leftover sphericalDelta decays by (1-dampingFactor) per
  call, so pausing update() lets drag inertia expire.
- A finite ground plane inside an infinite sky dome shows its far edge as a
  hard seam from high cameras unless the sky's below-horizon colour stays
  near the horizon/fog colour.
- lil-gui `hide()`/`show()` toggle inline `display:none`/`''` on
  `gui.domElement`; `controllers`/`folders` are public arrays and each
  controller exposes `.object`, `.property`, `.$button`, `._min`, `._max`;
  `controller.setValue(v)` writes the value and fires onChange (not
  onFinishChange).
- `document.body.textContent` includes inline `<script>` source (the harness
  bundle), so DOM-text probes must skip SCRIPT/STYLE nodes to avoid matching
  code literals.