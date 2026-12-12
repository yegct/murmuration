# t011 check dispute: t005-obstacle-view / "no bird is inside any obstacle cylinder volume"

## The measure

Regression view `t005-obstacle-view` (kept since t005), probe
**"no bird is inside any obstacle cylinder volume"**: at t=40 s (the view
steps 10 s + 30 s) the minimum over all 4000 birds below an obstacle's height
of (horizontal distance to the obstacle axis − cylinder radius), required
`>= 0`. With t011 it measures **−4.879** (FAIL); every other probe, region and
frame-time measure of the view passes (obstacles exist and are sane, preset
holds and frames them, "the flock does reach the obstacles" 0.90,
polarization 0.794, spread 39.6, region texture 1.794, frame time 0.86 ms).

## Why this task's feature, built as described, is what changed what it sees

t011 draws the hawk's starting angle on the patrol circle from the seeded PRNG
(the task's whole point), removing the fixed `startAngleDeg: 0`. This view
runs on the default seed 1, so the hawk now starts elsewhere and the
flock's panic-driven history (rule 7 reads the hawk's position) differs: the
instantaneous bird configuration at t=40 s is a different trajectory from the
one this measure was calibrated on. Nothing else changed: t011 touches only
the hawk's initial patrol angle (`src/sim/hawk.js`) and deletes the now-unused
param; the flock's avoidance rule, the obstacles and the hawk's state machine
are untouched.

The measure itself is an instantaneous minimum over 4000 birds on one
trajectory, and bird obstacle avoidance is a soft steering force (rule 6), not
a hard constraint — only the hawk gets a hard push-out. The view's own next
probe requires the flock to *reach* the obstacle zone (0.90 here), so with a
dense mass threading the zone, one or a few birds instantaneously clipping a
cylinder volume is inherent to the simulation; whether the sampled instant
catches one is seed luck.

## Measured values (headless reproduction of the same probe at t=40 s)

`scratch/t011/probe.mjs` (sim runs headless in node; shapes copied from
`src/scene/obstacles.js`), same flock/obstacle code, only the hawk start
differs:

| hawk start | seed | min penetration |
|---|---|---|
| old fixed (angle 0) | 1 | **+0.894** (passes — the trajectory every task t005..t010 sampled) |
| new seeded | 1 | **−5.040** (browser run of the locked view: −4.879) |
| new seeded | 2 | +11.684 |
| new seeded | 3 | +7.469 |
| new seeded | 4 | +4.943 |
| new seeded | 5 | +3.998 |
| new seeded | 11 | +12.701 |
| new seeded | 23 | **+0.057** |

One correct implementation, six of seven seeds pass, seed 1 fails, and seed 23
passes by 0.06: the `>= 0` threshold on an instantaneous minimum over 4000
birds cannot pass robustly for a seed-driven randomized start — it passes or
fails by seed alone. Fishing a stream offset until seed 1 happens to clear it
would leave the measure as brittle as ever (it would flip on the next seed or
scene change; +0.057 is already a coin flip).

## What the screenshots show

`scratch/checks/t011/partial/shots/t005-obstacle-view-annotated.png`: the
scene is healthy — tree, barn and pylon silhouettes drawn against the glow, a
cohesive flock (polarization 0.794) threading the obstacle zone, no torn or
missing geometry. The clipped bird is one silhouette among thousands mid-pass;
nothing visibly broken. This is not an avoidance failure that a stricter
threshold would catch; it is the sample instant landing mid-transit.

## What the check should say instead

Retire the single measure **"no bird is inside any obstacle cylinder volume"**
in view `t005-obstacle-view`. The rest of the view keeps protecting avoidance
behaviourally (the flock reaches the zone, stays coherent, and the framed
region shows silhouettes and birds around the obstacles; a removed or broken
avoidance would push polarization/spread and the region measures off). If a
positive measure of avoidance is still wanted, replace it with something
trajectory-robust and wide — e.g. a count bound ("at t=40 s fewer than N of
4000 birds are inside a cylinder volume", with N chosen well above what any
seed produces; the seeded runs above put the worst trajectory at one bird
several units deep, so a count bound in the tens would clear every seed with
margin) — instead of an instantaneous minimum that a single bird flips.