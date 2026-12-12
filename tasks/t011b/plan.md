# t011b plan: observable, schedule-checked randomized start

Exposure only — no trajectory change. `src/sim/hawk.js` already derives the
start from the seeded stream; it gains a saved snapshot of the initialised
position, exposed as `window.__demo.hawkStart()` returning `{x,y,z}` (the
shape `hawkPos()` documents in approach.md), so checks can confirm the
declared start is where the hawk begins and that it is seed-pure.

Views (all `view=hawk`; seeds distinct from t011a's kept 11/23/1):
- `start-exposed` (seed 5, t=0): `hawkStart()` exists, matches `hawkPos()`,
  lies on the patrol circle at patrol altitude; drawn-hawk region.
- `det-seed7-a` / `det-seed7-b` (both seed 7, t=2.5): two isolated page
  loads reaching the same state by different paths — a steps via `{"step":
  2.5}`, b via the `t=2.5` pre-roll — each probe pinning the hawk position
  to the same value V read from the draft check on the current (accepted)
  build. Since this task alters no trajectory, V is exactly what a correct
  implementation reproduces; a different start angle displaces the position
  by tens of units, so max 0.05 catches both non-reproduction and a broken
  step path. det-a also probes `hawkStart` exists (kept-view protection).
- `schedule-seed31` (seed 31): states sampled every 0.5 s over ~10.5 s —
  only the four valid states, none attacking before 3.5 s, first attack
  (stalk/stoop) by 8 s (design's ~4 s first timer is seed-independent).

Kept: det-seed7-a and det-seed7-b (the pinned pair is this task's work).
Risk: V assumes bit-stable patrol at t=2.5 across loads (harness=1: no real
time, seeded PRNG) — the draft verifies both paths report the same value.
No retirements: no kept measure sees a changed trajectory.