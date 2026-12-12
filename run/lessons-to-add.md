# Lessons to add to the machine profile

The model marked these lessons `(machine)` in `LESSONS.md`: facts about this
machine, its driver or the pinned three.js version. Check each one; paste
those that hold into the machine profile,
`machines/framework13-strix-point.md`, under the section that fits, and
leave out the others (see "Promoting machine facts" in the harness README).

- three.js r187 injects `linearToOutputTexel` into every non-raw
  ShaderMaterial's fragment prefix; a shader writing linear colour ends with
  `#include <colorspace_fragment>`.
- Under harness=1 a view's frame-time median reflects steady-state rendering
  only: synchronous step() seconds between frames did not enter it (three
  step(20) calls measured 0.74 ms).
- Headless Chromium's rAF is not vsync-locked here: at ~0.7 ms frames the
  fps EMA reads ~1500; frame-time checks measure render cost, not that fps.
- r187 OrbitControls calls update() once in its constructor, aiming at
  controls.target (default origin): a rig must re-apply its pose right
  after. Each update() re-derives the orbit from position+target; with
  enableDamping the leftover sphericalDelta decays by (1-dampingFactor) per
  call, so pausing update() lets drag inertia expire.
