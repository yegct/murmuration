# t011 split

## Where the attempts got stuck

Both attempts implemented the feature correctly (draw `patrolAngle` from a
seeded stream, drop `startAngleDeg`) and passed every one of t011's own
checks. Both failed the final `harness check --all` on one locked regression
measure, t005-obstacle-view "no bird is inside any obstacle cylinder volume":
an instantaneous minimum over 4000 birds at t=40 s, required `>= 0`. The
randomized start legitimately moves the seed-1 flock's trajectory (rule 7
reads the hawk's position), and seed 1 lands at -4.88. The judge's dispute
ruled "correct the check" — retire that single measure — but t011's
retire.json was written *after* t011's checks were locked, and the harness
only honours retirements snapshotted at check-lock, so it never took effect.
Both attempts died on that gate, not on the feature.

## How the pieces get past it

- t011a carries the whole feature and writes its own retire.json for the t005
  measure **at plan time**, so the retirement is recorded when t011a's checks
  are locked — before any `--all` run of t011a or of any later task. This is
  the one thing the attempts could not do: a retirement written after the
  lock is ignored (already recorded in LESSONS.md).
- t011b adds no trajectory change (it only exposes the hawk's start position
  and adds cross-reload determinism / multi-seed schedule views), so it
  invalidates no kept measure and needs no retirement.

No other pending task depended on t011, so no `Depends on:` rewiring is
needed beyond t011b depending on t011a.