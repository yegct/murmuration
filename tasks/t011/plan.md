# t011 plan: randomize the hawk's starting position

## Intent

The hawk's start is the fixed `startAngleDeg: 0` in `params.hawk` (hawk.js sets
`patrolAngle` from it at init). Change: draw the starting angle from the
project's seeded PRNG (the hawk module already has one seeded from
`params.seed`), so different seeds start the hawk at different points on the
same patrol circle while the same seed reproduces exactly. Patrol radius,
altitude, speed, the four-state machine and the ~4 s first-attack timer are
untouched. How the implementer wires the draw (which stream, how many draws)
is their choice.

## Risk

If the start-angle draw consumes draws from the same stream the hawk uses for
its recover waits, later random values shift and the attack timeline moves by
seconds, so any measure pinned to the hawk's state at an exact time could flip.
The draft confirmed the earlier kept measures that were phase-sensitive (t006
hawk-patrol's state/altitude/radius/speed sampled at 10-20 s) are already
retired by t007 and not run as regressions; the remaining kept measures either
follow the hawk, force the attack, or measure the flock, so none is sensitive
to the start angle. No retirements are needed from this task.

## What the result should look like

At t=0 the hawk sits somewhere on the patrol circle (radius ~70, altitude ~55),
at a seed-dependent spot; the first attack still begins ~4 s in; the hawk is
still drawn and framed by `view=hawk`. Checks: two views with different seeds
assert the t=0 position is on the circle and no longer the old fixed point
(plus a drawn-hawk region), and one view samples the state machine over the
first 8 s to confirm the unchanged attack schedule.