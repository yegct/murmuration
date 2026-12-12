Decision: correct the check

The failing measure is t005's regression probe "no bird is inside any
obstacle cylinder volume": at t=40 s the instantaneous minimum over all
4000 birds below an obstacle's height of (horizontal distance to the
axis − cylinder radius), required `>= 0`. It samples one instant of one
trajectory, and t011's feature legitimately changes that trajectory.

What I verified:

- t011's diff touches only the hawk's start angle: the fixed
  `startAngleDeg: 0` is replaced by a draw from a separate seeded stream
  (`src/sim/hawk.js`), leaving the attack-timer stream, the flock rules,
  the obstacles and the state machine untouched.
- Obstacle avoidance (DESIGN.md rule 6) is a soft steering force:
  `src/sim/flock.js` sums a distance-based push into the steering total
  and clamps it with `maxAccel`; no hard constraint keeps birds out of
  the cylinders (only the hawk gets a hard push-out, `src/sim/hawk.js`).
  The design makes "the flock splitting and rejoining around them ...
  part of the intended look".
- Rule 7 reads the hawk's position every tick, so the start angle changes
  the flock's panic history and therefore its configuration at t=40 s.
  The regression view runs on the default seed 1, so its sample point
  moves with the feature.
- I re-ran the implementer's headless reproduction
  (`scratch/t011/probe.mjs`; shapes match `DEFS` in `src/scene/obstacles.js`,
  and `oldsrc` differs from `src` only in the start-angle line): old fixed
  start, seed 1 = +0.894 (the thin margin the measure was calibrated on
  through t005..t010); seeded start: seed 1 = −5.040 (browser run −4.879),
  seed 23 = +0.057, seeds 2/3/4/5/11 = +11.7/+7.5/+4.9/+4.0/+12.7. One
  correct implementation, six of seven seeds pass: the threshold flips on
  trajectory luck, not on implementation quality.
- Every other measure of the view passes (obstacles sane, preset holds and
  frames them, the flock reaches the zone at 0.90, polarization 0.794,
  spread 39.6, region texture 1.794, frame time 0.86 ms) and the annotated
  screenshot shows a healthy scene: silhouettes intact, a cohesive flock
  threading the obstacle zone, the hawk visible. Avoidance did not break;
  the sample instant landed mid-transit.

The only ways to keep `>= 0` would be to game the check rather than do
the task: special-case the default seed (contradicts "drawn from the
project's seeded PRNG like all other randomness"), fish a PRNG stream
offset until seed 1 happens to clear (pins the implementation to one exact
choice and leaves the measure a coin flip — seed 23 clears by 0.057, and
any later trajectory change flips it again), or retune rule 6 (the task
forbids it: "everything else in the demo behaves exactly as before"). An
instantaneous minimum over 4000 birds under soft avoidance is not a
property any correct implementation of this design can guarantee.

So the single measure is retired in `tasks/t011/retire.json`, not the
whole view: the view's remaining measures still protect avoidance
behaviourally (the flock must reach the zone, stay coherent, and the
framed region shows silhouettes and birds around the obstacles — a removed
or broken avoidance would push polarization/spread and the region measure
off). t005's `checks.json` is locked, so no replacement measure can be
added to that view; retirement is the mechanism AGENTS.md prescribes for
a later task that deliberately changes what a kept measure sees. t011's
own checks are unaffected and all pass.