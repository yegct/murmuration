# t001 attempt log (attempt 1)

## Setup

- Read AGENTS.md, plan.md, checks.json, DESIGN.md, approach.md, machine
  profile. No src/ exists yet; this session creates it from scratch.
- Verified in the r187 reference: `linearToOutputTexel` is injected into every
  non-raw ShaderMaterial's fragment prefix, so `#include <colorspace_fragment>`
  works in a custom sky shader. Fog colour uniform is fetched in
  `outputColorSpace` and mixed in display space (WebGLMaterials.js:27,
  UniformsUtils.js getUnlitUniformColorSpace) -> fog hex reaches the canvas
  exactly, matching the machine profile.
- lil-gui 0.17 confirmed at `three/addons/libs/lil-gui.module.min.js`.

## Check analysis (before building)

- dusk-scene regions: top band y 0.02-0.15 must be blue-dominant (minDiff
  blue-red >= 6); mid band y 0.36-0.46 must differ from top band by >= 6;
  bottom band y 0.88-0.99 must differ from top band by >= 15. So the horizon
  must sit below y ~ 0.5 (camera pitched slightly up) and the sun glow must
  not wash the upper sky warm: glow attenuated with elevation
  (exp(-h*5) haze factor), wide warm terms kept weak.
- step-clock: simTime() must be flat during real time under harness=1 and
  advance exactly 2.0 s for step(2) (fixed 1/60 sub-steps).

## Build 1 (fog 120/450 per approach.md)

- All locked measures passed first try (upper sky 85,75,112; mid differs 101;
  ground differs 81; step-clock exact). Screenshot showed the problem the
  measures do not: the ground plane's far edge read as a sharp, slightly
  curved "planet" silhouette because 120/450 leaves it only ~55% fogged.

## Fog hunt

- Suspected fog not applied to the ground. Decisive test: fogNear 1 /
  fogFar 30 -> whole field turned orange, so fog works; the issue is that
  from an 8-unit-high camera the fog gradient on flat ground compresses into
  a ~0.04-of-screen band at the horizon (draft pixel probe
  scratch/horizon-probe.json: horizon at y 0.59 with fog colour 229,128,61,
  bright glow sky 255,21x,12x above, dark ground below y 0.65).
- Fixes that worked: fogNear 40 (gradient spreads over the visible field
  instead of a sliver), fogFar 260 (fog saturates by the field edge ~295, so
  the plane's silhouette dissolves into the horizon colour), sun glow weights
  lowered to 0.50/0.16 so the sky-to-fog step is smaller. Horizon now reads
  as a soft haze line; upper sky 63,63,103 (blue-dominant), mid band 170,122,123.
- Deviation from approach.md (fog 120/450) recorded in changes.md; t009 owns
  a fog tuning pass anyway.

## Verification

- Draft probes (scratch/params-probe.json): debug=1 shows the gui, hidden by
  default otherwise, t=5 pre-advances simTime to 5.0, ready true.
- `harness check` RESULT: PASS (banked), `harness check --all` RESULT: PASS.
- Frame time median 0.57-0.59 ms at 1920x1200; startup 0.1 s.
- Session prompt forbids editing approach.md (only src/, attempt-log,
  changes, LESSONS, questions), so the plan's "document simTime()/scene/gui
  in approach.md" is flagged in changes.md instead of done here.

## Notes

- No questions for the owner; nothing needed questions.md.