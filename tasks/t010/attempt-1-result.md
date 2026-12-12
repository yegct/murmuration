# t010 attempt 1: check passed

```
Check of t010
  GPU: ANGLE (AMD, AMD Radeon 890M Graphics (radeonsi gfx1150 LLVM 20.1.2), OpenGL ES 3.2)
  Startup (page load to ready): 0.3 s; limit 15 s
  Frame time, default view at 1920x1200: median 0.81 ms of [0.81, 0.81, 0.81]; limit 16.7 ms
  View "frame-time-default": scratch/checks/t010/verify-1/shots/frame-time-default.png  mean rgb(99,79,92), std. dev. 43.9
      frame time at 1920x1200: median 0.77 ms of [0.77, 0.77, 0.76]
  View "alive-longrun": scratch/checks/t010/verify-1/shots/alive-longrun.png  mean rgb(100,79,92), std. dev. 44.8
  View "attack-shift": scratch/checks/t010/verify-1/shots/attack-shift.png  mean rgb(202,123,76), std. dev. 28.3
  View "six-thousand": scratch/checks/t010/verify-1/shots/six-thousand.png  mean rgb(98,78,92), std. dev. 45
  View "t001-dusk-scene" (regression): scratch/checks/t010/verify-1/shots/t001-dusk-scene.png  mean rgb(99,79,91), std. dev. 44
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t001-dusk-scene-annotated.png
      frame time at 1920x1200: median 0.82 ms of [0.82, 0.81, 0.82]
  View "t001-step-clock" (regression): scratch/checks/t010/verify-1/shots/t001-step-clock.png  mean rgb(100,79,92), std. dev. 43.2
  View "t002-flock-sky" (regression): scratch/checks/t010/verify-1/shots/t002-flock-sky.png  mean rgb(99,79,91), std. dev. 44
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t002-flock-sky-annotated.png
      frame time at 1920x1200: median 0.81 ms of [0.81, 0.81, 0.82]
  View "t002-closeup-shape" (regression): scratch/checks/t010/verify-1/shots/t002-closeup-shape.png  mean rgb(46,53,96), std. dev. 14.7
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t002-closeup-shape-annotated.png
  View "t003-flock-alive" (regression): scratch/checks/t010/verify-1/shots/t003-flock-alive.png  mean rgb(97,78,92), std. dev. 45.3
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t003-flock-alive-annotated.png
      frame time at 1920x1200: median 0.84 ms of [0.84, 0.84, 0.85]
  View "t003-flock-close" (regression): scratch/checks/t010/verify-1/shots/t003-flock-close.png  mean rgb(170,109,76), std. dev. 44.9
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t003-flock-close-annotated.png
  View "t004-auto-track" (regression): scratch/checks/t010/verify-1/shots/t004-auto-track.png  mean rgb(99,79,95), std. dev. 44.5
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t004-auto-track-annotated.png
  View "t004-manual-drag" (regression): scratch/checks/t010/verify-1/shots/t004-manual-drag.png  mean rgb(99,79,93), std. dev. 44.5
  View "t005-obstacle-view" (regression): scratch/checks/t010/verify-1/shots/t005-obstacle-view.png  mean rgb(108,80,74), std. dev. 49.9
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t005-obstacle-view-annotated.png
      frame time at 1920x1200: median 0.81 ms of [0.81, 0.82, 0.81]
  View "t005-obstacle-close" (regression): scratch/checks/t010/verify-1/shots/t005-obstacle-close.png  mean rgb(108,75,60), std. dev. 52.1
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t005-obstacle-close-annotated.png
  View "t006-hawk-patrol" (regression): scratch/checks/t010/verify-1/shots/t006-hawk-patrol.png  mean rgb(201,122,76), std. dev. 27.7
      frame time at 1920x1200: median 0.62 ms of [0.62, 0.62, 0.62]
  View "t006-hawk-close" (regression): scratch/checks/t010/verify-1/shots/t006-hawk-close.png  mean rgb(142,92,62), std. dev. 53.8
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t006-hawk-close-annotated.png
  View "t007-attack-sequence" (regression): scratch/checks/t010/verify-1/shots/t007-attack-sequence.png  mean rgb(149,97,66), std. dev. 53.1
  View "t007-catch-longrun" (regression): scratch/checks/t010/verify-1/shots/t007-catch-longrun.png  mean rgb(69,50,35), std. dev. 8.7
  View "t008-clean-default" (regression): scratch/checks/t010/verify-1/shots/t008-clean-default.png  mean rgb(100,79,92), std. dev. 43.3
  View "t008-debug-param" (regression): scratch/checks/t010/verify-1/shots/t008-debug-param.png  mean rgb(90,73,83), std. dev. 44.1
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t008-debug-param-annotated.png
  View "t009-dusk-look" (regression): scratch/checks/t010/verify-1/shots/t009-dusk-look.png  mean rgb(106,79,75), std. dev. 45.9
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t009-dusk-look-annotated.png
  View "t009-hawk-rim" (regression): scratch/checks/t010/verify-1/shots/t009-hawk-rim.png  mean rgb(158,101,68), std. dev. 49
    with the checks drawn on it: scratch/checks/t010/verify-1/shots/t009-hawk-rim-annotated.png
  Retired regression measure (not run): t006-hawk-patrol "hawkState reads patrol", retired by t007
  Retired regression measure (not run): t006-hawk-patrol "hawk stays near patrol altitude (~55)", retired by t007
  Retired regression measure (not run): t006-hawk-patrol "hawk circles over the field (radius stays within ~25..115 of the centre)", retired by t007
  Retired regression measure (not run): t006-hawk-patrol "patrol speed near 12 (chord estimate over 10 s; the hawk moves)", retired by t007
  Details: scratch/checks/t010/verify-1/result.json
RESULT: PASS
```
