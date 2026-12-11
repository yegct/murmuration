# t006 attempt log

## Attempt 1

- Read AGENTS.md, approach.md, LESSONS.md, machine profile, DESIGN.md, plan,
  checks, and all earlier tasks' checks.
- Constraints noted:
  - t002 kept probe "all starlings are one instanced mesh" counts
    `isInstancedMesh` === 1 in the scene -> the hawk must NOT be an
    InstancedMesh (a Group of primitive Meshes is fine; approach.md plans
    child groups for the flapping wings).
  - Every existing material is unlit (MeshBasicMaterial / ShaderMaterial), so
    the new hemisphere + directional lights cannot change them.
  - hawk-close places the camera with `__demo.setCamera` (exists, pins the
    rig) at hawk+(4,1.5,4) looking at the hawk; needs `__demo.hawkPos`.
  - Patrol probes: |y-55| <= 13, |hypot(x,z)-70| <= 45, chord speed 7..17,
    hawkState === 'patrol', camera-to-hawk <= 150 for view=hawk.
  - Default-view kept regions (t001 dusk-scene "upper sky is dusk blue" at
    t=0) could be touched by the hawk in frame; start angle chosen so the
    hawk starts near the right frame edge, verified on the annotated shots.
- Plan: src/sim/hawk.js (parametric patrol circle, phase for flap),
  src/scene/hawkMesh.js (primitives model + flap + lights), src/stats.js
  (window.murmuration), params hawk section, sky.js exports computeSunDir,
  cameraRig gains the view=hawk preset, main.js wires it all.

## Findings

- First build passed every hawk probe/region immediately (parametric patrol
  gives exact altitude/radius/speed; chord speed 11.64 in 7..17).
- Screenshot review (the part numbers miss):
  1. The hawk read too dark: a dim deep-blue hemisphere (0x46588c @ 1.1)
     barely lifts a brown albedo. Fixed with hemiSky 0x9fb4d8 @ 2.6 and
     sun 4.5; wing albedo 0x6b4326 -> 0x7d5230 (wings read as black paddles
     against the body otherwise).
  2. From the hawk's altitude (~55) the 300x300 field's far edge showed as a
     hard seam against the sky dome's below-horizon band, which went dark at
     only -11 deg (fade -h*5). Slowed the fade to -h*1.2 in sky.js so the
     field edge dissolves into the glow from high viewpoints. The low default
     camera only sees 0..-2 deg of that band, so earlier views are unaffected
     (verified on the regression shots).
  3. view=hawk preset offset tuned to (9,3,9): ~13 units out, near-level, so
     the hawk centres against sky/horizon instead of the fogged field.
- Full `harness check` and `harness check --all`: RESULT PASS, all kept
  regression views; default views show the hawk at t=0 near the right frame
  edge (startAngleDeg 0), distinct from the starlings, and out of the
  t001 dusk-scene sky band.
- LESSONS.md rewritten condensed (1659 < 1691 bytes) to add: headless rAF
  not vsync-locked (fps EMA ~1500 at 0.7 ms frames) and the finite-ground /
  infinite-sky-dome far-edge seam fact.
- Done: changes.md written. Attempt 1 complete.