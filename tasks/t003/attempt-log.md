# t003 attempt log (attempt 1)

- Read AGENTS.md, approach.md, LESSONS.md, machine profile, DESIGN.md rules
  tables, t003 plan + locked checks, worklist. Baseline: t001/t002 done;
  birds are static seeded specks, `simulate()` empty.
- Plan: `src/sim/hash.js` (counting sort, padded grid so all 27 neighbour
  cells are in range, zero alloc/tick) + `src/sim/flock.js` (flat Float32Array
  state, nearest-7 via 7-slot insertion scan with cell lower-bound skip,
  rules 1-5, speed clamp 9..17 + cruise ~12, turn-rate clamp 3.0 rad/s,
  stats). Move the seeded initial placement verbatim from birds.js into
  flock.js so t002's kept views (closeup-shape, flock-sky) see the same
  initial scene. birds.js gains roll-into-turns from a per-bird smoothed yaw
  rate; main.js wires simulate() -> flock.step(dt) and the __demo stat getters.
- Strategy: simulate is pure JS, so tune weights in a node scratch script
  (scratch/simtest.mjs) over long runs before wiring into the page.
- Kept-view regressions to watch: t002 flock-sky (minTexture 0.3, no actions
  -> initial state, unchanged placement keeps it), t002 closeup-shape (camera
  follows birdPos(0), no steps -> fine), t001 dusk-scene/step-clock.
- First build passed all locked probes on the first browser run. Node tuning
  first: design-raw gains collapsed the flock to spread ~6 (dense ball) and
  the centre of mass wandered to roostD ~160; sweeps (scratch/sweep.mjs,
  2 seeds, 240-600 s) settled on gains sep 80 / ali 0.35 / coh 0.2 /
  roost 0.3 -> spread ~20-45, pol 0.4-0.8, roostD <= 50. Polarisation swings
  0.2-0.8 over minutes (flock splits and re-forms); t010 owns the final
  aliveness tuning.
- Browser and node agree to 3 decimals at t=60 s (spread 29.72 vs 29.8,
  pol 0.6287 vs 0.629): the sim is deterministic across engines for short
  runs, so headless tuning transfers.
- `harness check` and `harness check --all`: RESULT: PASS, 21/21 measures
  over the six views; frame time median 0.73-0.75 ms everywhere. Screenshots
  checked by eye: default view shows ribbons/sheets of specks (not a ball),
  close view shows oriented bird silhouettes.
- Useful scratch: scratch/simtest.mjs (600 s run + stats + NaN scan),
  scratch/sweep.mjs (gain sweep with seed argument).
