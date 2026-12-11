# t004 changes: auto-tracking camera and manual override

- New `src/cameraRig.js`: one state machine owns the camera -- `auto` (low
  pose on the +z/sun side, panning toward the smoothed flock centre at
  ~95-114 units, looking slightly above it), `manual` (damped OrbitControls,
  orbit + zoom, entered by pointer drag or wheel), `ease` (smoothstep blend
  back to the auto pose 5 s after the last input), plus fixed poses for
  `view=top|side|flock`, the `campos`/`lookat` override, and a `pinned` mode
  for `setCamera()`. Every mode advances through `update(dt)` from the sim
  sub-step, so under `harness=1` all camera motion is step()-driven.
- `src/sim/flock.js`: `flock.center` now starts at the spawn centroid instead
  of the origin, so tracking begins from the real flock position.
- `src/main.js`: parses `view=` and `campos=`/`lookat=`; wires the rig into
  the sim clock; `setCamera()` pins the rig; adds `cameraMode()`.
- `src/params.js`: `cameraRig` tuning block (auto pose, smoothing time
  constants, idle/ease timings, orbit limits, preset offsets).

Screenshots should show: the default view low at the field edge, the flock
silhouetted against the horizon glow and slowly panning with it (auto-track);
after a drag the view orbits and eases back to that same framing after the
idle period (manual-drag); `view=top` a clean overhead of the flock over the
field; `view=side` a static level view from the edge that keeps the flock in
frame; `view=flock` inside the flock among near bird silhouettes;
`campos/lookat` exactly the requested pose. Regression views (dusk scene,
flock speckle, close-ups) are unchanged in character: frame-0 views now use
the tracking pose over the spawn flock, which frames the flock larger but
keeps every earlier region measure passing.