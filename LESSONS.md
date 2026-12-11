# Lessons

- From a camera only ~8 units above a flat ground plane, a linear fog gradient
  compresses into a thin band near the screen horizon: to make the field
  visibly fade and its far edge dissolve, fogNear must be in the tens of
  units, not ~120.
- (machine) three.js r187 injects `linearToOutputTexel` (and
  `colorspace_pars_fragment`) into every non-raw ShaderMaterial's fragment
  prefix, so a custom shader that writes linear colour can end with
  `#include <colorspace_fragment>`.
- `three/addons/libs/lil-gui.module.min.js` (lil-gui 0.17) bundles into the
  single-file harness build without issue.
- (machine) A pure-JS simulation module runs as-is in node; its stats matched
  headless Chromium to 3 decimals after 60 simulated seconds.
- The harness's `move`/`click`/`drag` action coordinates are viewport
  fractions (0..1), like pixels and regions; `drag` dispatches real
  pointerdown/move/up events to the page.
- (machine) Under `harness=1` a view's frame-time median reflects steady-state
  rendering only: seconds of synchronous `step()` simulation between frames
  did not enter the median (a view with three step(20) calls measured 0.74 ms).
- three.js r187 `OrbitControls` calls `update()` once inside its constructor,
  which re-aims the camera at `controls.target` (default origin): a rig that
  creates the controls must re-apply its intended camera pose right after.
- `OrbitControls.update()` re-derives the orbit from the camera's current
  position and `target` on every call, and with `enableDamping` the leftover
  `sphericalDelta` decays by `(1 - dampingFactor)` per call, so pausing
  `update()` (e.g. during an ease-back) lets a drag's inertia expire.