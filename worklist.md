# Worklist

## t011a: Randomize the hawk's starting patrol angle

Estimate: 1 h
Depends on: none

Delivers the owner's request: the hawk's start on its patrol circle is no
longer the same fixed point. The start angle is drawn from the project's
seeded PRNG: different seeds start the hawk elsewhere; the same seed plus
steps reproduces exactly. Both t011 attempts built this and passed all their
own checks; reapply it: `src/sim/hawk.js` draws patrolAngle from a dedicated
seeded stream (a separate offset, leaving the attack-timer stream's draws and
order untouched so the timeline does not shift), position and velocity derive
from it, so the hawk starts tangent and joins patrol smoothly; the unused
`startAngleDeg` goes from `params.js`. The attempts found the timer stream
put seeds 1 and 23 only a few degrees from the old fixed point — too close
for the "not the old fixed point" check — so the stream must spread checked
seeds well apart.

The change deliberately alters the seed-1 flock trajectory (rule 7 reads the
hawk's position), invalidating the single locked measure t005-obstacle-view
"no bird is inside any obstacle cylinder volume" (an instantaneous minimum
over 4000 birds under soft avoidance). The judge's dispute in tasks/t011
ruled it should be retired, not gamed. That retirement belongs to this task
and must exist when its checks are locked: they are snapshotted at
check-lock, so one written later is not honoured (LESSONS.md).

Done looks like: two different seeds give visibly different hawk positions
at t=0, both on the patrol circle (~70 radius, ~55 altitude) and clearly
away from the old fixed point; the hawk is drawn (view=hawk); the first
attack still begins by ~8 s with only valid states; the same seed reproduces
the identical start; every regression view passes with that one t005 measure
retired; the patrol geometry, the four-state machine and everything else
behave exactly as before.

## t011b: Make the randomized hawk start observable and schedule-checked

Estimate: 1 h
Depends on: t011a

Delivers the determinism-and-schedule half of t011's done — the contract
that the randomized start still reproduces exactly per seed and still attacks
on the design's schedule — and makes it observable. `window.__demo` gains a
read of the hawk's initialised starting position (e.g. `hawkStart()`), so
checks can confirm the start the simulation declared is where the hawk
actually begins and that it is a pure function of the seed, not of page-load
timing. With that surface: two views on the same seed and the same steps
report identical hawk positions (the same seed reproduces across page
loads); a view on a non-default seed confirms the first attack begins by
~8 s and only the four valid states occur over ~10 s; and the exposed start
matches `hawkPos()` at t=0.

Done looks like: the exposure exists and is correct for the checked seeds;
the determinism and multi-seed schedule views pass; no kept regression view
changes meaning — this task alters no trajectory, so nothing is retired.