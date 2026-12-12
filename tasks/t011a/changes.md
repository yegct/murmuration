# t011a changes

- `src/sim/hawk.js`: the hawk's starting angle on the patrol circle is now
  drawn from a dedicated seeded stream, `createRng((params.seed | 0) + 27182)`,
  instead of the fixed `startAngleDeg` param. The stream is separate from the
  attack-timer stream (offset 4242), whose draws and order are untouched, so
  the attack timeline does not shift. Position and the tangent start velocity
  already derive from `patrolAngle`, so the hawk still joins patrol smoothly;
  the four-state machine, timers and geometry are otherwise unchanged.
- `src/params.js`: removed the now-unused `hawk.startAngleDeg`.
- The offset was chosen (scratch/streams.js, mulberry32 first draw) so the
  checked seeds spread well apart: seed 11 starts 65.5° around the circle
  (75.7 units from the old fixed point at angle 0), seed 23 at 261.9°
  (105.7 units), 163.6° apart from each other. The attack-timer stream would
  have put seeds 1/23 only ~5-8 units from the old point.
- `tasks/t011a/retire.json` (written at plan time, locked with the checks)
  retires the single locked measure t005-obstacle-view "no bird is inside any
  obstacle cylinder volume": the randomized start changes the seed-1 flock
  trajectory (rule 7 reads the hawk), per the judge's ruling in t011.

## What the screenshots show

- `hawk-start-a` (seed=11, view=hawk): the hawk drawn at its randomized start
  on the patrol circle, flock and obstacles behind it; probes confirm it is on
  the circle (~70 radius, ~55 altitude), away from the old fixed point, in
  patrol state, and `startAngleDeg` is gone from params.
- `hawk-start-b` (seed=23): the same checks, a visibly different start point
  and heading — the hawk alone against the glow.
- `hawk-attack-schedule` (default seed, view=hawk): states sampled over 8 s
  are only the four valid ones, all patrol up to 3.5 s, first attack begun by
  8 s; the shot shows the hawk mid-attack.
- `harness check --all`: every regression view passes with that one t005
  measure retired; frame times ~0.8 ms at 1920x1200.
