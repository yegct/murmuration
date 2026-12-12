# t011b attempt 1 log

- Read prompt, plan, locked checks, approach.md, LESSONS.md, machine profile.
- Plan: exposure only. Snapshot the initialised hawk start in src/sim/hawk.js,
  expose as window.__demo.hawkStart() -> {x,y,z} in src/main.js. No trajectory
  change. Checks pin seed-7 t=2.5 position to (16.5531, 55, 68.0147) (read from
  the plan-step draft on the accepted build), plus start-exposed (seed 5) and
  schedule-seed31 views.
- Edits: hawk.js gains `startPos` snapshot + getter; main.js gains hawkStart().
- Next: build, run the four t011b views, verify pinned values reproduce.
- First build passed all four views immediately: pinned seed-7 t=2.5 position
  reproduces to 0.0001 (probe rounding only) via both the step() path and the
  t= pre-roll; start-exposed probes all 0 deviation; schedule-seed31 all true.
  Screenshots: hawk drawn in every view; det-seed7-a and -b visually identical
  scenes (same hawk pose, same flock) — determinism across loads confirmed by
  eye too. No trajectory change, as the task requires.
- Running full harness check next, then --all.
- Full check PASS (10/22 regression sample) and `--all` PASS (all 22). No
  LESSONS.md additions: no new platform fact (probe rounding already recorded).
- changes.md written. Done.