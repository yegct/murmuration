# t011b changes

Exposure only — no trajectory change, nothing retired.

- `src/sim/hawk.js`: snapshots the initialised starting position (`startPos`)
  right where the hawk's position/velocity are derived from the seeded start
  angle, before any tick; exposed on the returned object.
- `src/main.js`: `window.__demo.hawkStart()` returns `{x,y,z}` of that
  snapshot — the start the simulation declared, a pure function of the seed.

What the screenshots show:

- `start-exposed` (seed 5, t=0): the hawk drawn at its randomized start; the
  probe confirms `hawkStart()` equals `hawkPos()` exactly (0 deviation), lies
  on the patrol circle (radius 70) at patrol altitude (55).
- `det-seed7-a` / `det-seed7-b` (seed 7, t=2.5, kept): two isolated page loads
  reaching t=2.5 by different paths — a via `step(2.5)`, b via the `t=2.5`
  pre-roll — both report the hawk position pinned to (16.5531, 55, 68.0147)
  within 0.0001 (probe rounding). The two screenshots are visually identical
  scenes (same hawk pose, same flock): the same seed reproduces across page
  loads, and the start is not a function of page-load timing.
- `schedule-seed31` (seed 31): states sampled every 0.5 s over 10.5 s are only
  the four valid ones, all patrol up to 3.5 s, first attack (stalk/stoop)
  begins by 8 s (design's ~4 s first timer); the hawk is drawn after the run.

`harness check` and `harness check --all` both PASS; generic checks fine
(startup 0.2 s, median frame 0.8 ms).