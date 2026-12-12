# Lessons

- Check views are isolated page loads: localStorage does not carry between
  views, so a cross-load property cannot be compared across two views.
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
- A finite ground plane seams against the sky at its far edge from high
  cameras; fog distance alone cannot melt it (the ground there is only partly
  fogged while the sky beyond is at full horizon tone). Keep the sky's
  below-horizon colour near the fog colour AND fade the plane's own vertex
  alpha to 0 at its border.
- `document.body.textContent` includes inline `<script>` source (the harness
  bundle), so DOM-text probes must skip SCRIPT/STYLE nodes to avoid matching
  code literals.
- `src/sim/*.js` (flock, hawk, hash, neighbors) import only each other, no
  three.js: the whole simulation runs headless in node for profiling and
  gain/weight tuning; the tuning surface is `params.js` weights and gains.
- The harness reports probe values rounded to 4 decimal places (check output
  and result.json alike), so a literal pinned from a draft carries up to 5e-5
  of rounding error per component.
- A task's retire.json is honoured from that task's check-lock onward (the
  runner records `retired` events in run/state.tsv at lock time); one written
  after the lock, e.g. after a dispute ruling, is not applied to that task's
  own `harness check --all` run.