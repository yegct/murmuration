# t010: Performance and aliveness tuning

- **Bug fix (the big one):** the neighbour scan's cell-skip decoded the cell Y
  coordinate without a modulo, so after the first 7 birds were found *every*
  cell was skipped — "nearest 7" was really "first 7 in row-major cell
  order" since t003. The scan now computes true nearest-7 (verified against
  brute force on a frozen state), which the design always specified.
- **Performance:** profiling showed the scan at 82% of the ~2 ms tick. The
  scan now stores each bird's cell coordinates in the hash (no modulo/
  division in the skip) and visits cells nearest-first; flock stats are
  accumulated in the single integration pass (was three passes); starling
  instance matrices are written straight into the `instanceMatrix` array with
  scalar math (no Vector3/Matrix4 per bird per frame). Tick ~2.35 ms at 4,000
  birds; median frame time 0.8 ms at 1920x1200 (limit 16.7); 6,000 birds run
  with no warnings or errors.
- **Aliveness tuning** (`params.js` gains + panic weight, swept headless over
  210 s runs on five seeds): separation 80, alignment 1.2, cohesion 0.45,
  cruise drive 1.5; panic calmer (weight 3, gain 60). Over minutes the flock
  holds together as one cohesive, shifting mass: polarization mean 0.54-0.67
  (dips to ~0.3-0.4 only while a split mass rejoins), spread 30-60 and
  changing, centre drifting ~100 units per run, catches occur, and an attack
  ripples through (polarization/spread shift by 0.7/20 during a stoop).
- **Screenshots** (all viewed): default view a cohesive structured flock
  instead of a thin haze; alive-longrun at t=210 s a dense main mass with
  satellite groups; hawk close view mid-stoop; 6,000 birds flocking; closeup
  starlings render correctly with the new matrix code.
- No feature or visual changes; `harness check --all` passes all 22 views
  with no retired measures.