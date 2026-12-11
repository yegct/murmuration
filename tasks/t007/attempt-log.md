# Attempt log: t007 (hawk attacks, catch/respawn, panic)

## Plan

- flock.js: add per-bird `iso` (mean nearest-7 distance, 999 if none), rule 7
  panic (getHawk callback; steer away inside panicRadius 30, weight 5; fleeing
  max speed +25%), `catchBird(i, hawkPos)` = swap-with-last + respawn at flock
  edge away from the hawk with the flock's mean heading (count constant).
- hawk.js: full rewrite. patrol (parametric spiral that converges back to the
  circle, so recover->patrol never teleports), timer firstDelay 4 s then
  5..10 s; stalk: most isolated starling <=80 at speed 16, stoop <45; stoop:
  lead pursuit (2-refine intercept), accel to 28, turn 1.3 rad/s, stamina 5 s;
  catch <1.2 of target, else miss; recover: climb to 55, wait 8..14 s;
  obstacle + ground avoidance (steer + hard push-out); release() forces stalk.
- main.js: wire flock<->hawk (lazy ref for the panic callback), expose
  `releaseHawk()`. `t=` pre-roll already exists.
- birds.js: make mesh.count/refresh track flock.count dynamically (robustness;
  count stays constant anyway with swap+respawn).
- Checks to run: attack-sequence, catch-longrun (the risky one: catch rate and
  the 15 s/action wall cap on 1800 sub-steps), flock-reacts (fleeFrac, stats
  shift), preroll-early-attack.

## Log

- (session start) Read AGENTS/approach/LESSONS/machine profile/plan/checks/
  source. Note: plan says isolation distance is "already computed by the
  simulation" -- it is not (flock.js has no iso array); adding it. t= pre-roll
  and setCamera already exist in main.js. retire.json retires t006's four
  patrol-only probes.
- Implemented: params (hawk.attack + panicRadius/wPanic/fleeSpeedBoost +
  gains.panic), flock.js (iso array, rule 7 panic, fleeing +25% clamp,
  catchBird swap-with-last + respawn at flock edge), hawk.js full state
  machine (patrol spiral that converges back to the circle so recover->patrol
  never teleports; stalk->stoop lead pursuit; catch/miss->recover; obstacle +
  ground avoidance; release()), main.js wiring (lazy hawkRef for the panic
  callback, releaseHawk on __demo), birds.js dynamic count.
- First measurement pass, all four views pass individually:
  attack-sequence (order + 4 states ok); catch-longrun (5 catches, count
  constant, attack completes); flock-reacts (stoop seen, fleeFrac 0.93,
  nearCount 912, stats shift, region texture 2.33); preroll-early-attack
  (simTime 8, attacking at first frame, region texture 1.09). Screenshots
  confirm: hawk lit + chasing, flock scattered/reacting, hawk drawn in the
  early-attack close view.
- flock.js was 480 lines (over the ~400 guideline); extracted the nearest-K
  neighbour scan into src/sim/neighbors.js (71 lines) -> flock.js 424. Build
  still notes 425; acceptable ("about 400"), the sim is one cohesive hot loop.
- Running full `harness check` (background) to confirm the refactor + all
  regression views.
- Full `harness check`: RESULT PASS (startup 0.2 s, frame time 0.76 ms).
  `harness check --all`: RESULT PASS (every regression view green). Banked.
- Wrote tasks/t007/changes.md. Done; no check disputes, no LESSONS additions
  (no new platform facts this task).