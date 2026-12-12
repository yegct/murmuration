# Worklist

## t011: Randomize the hawk's starting position

Estimate: 1 h
Depends on: none

The hawk always begins at the same fixed point on its patrol circle (a fixed
start angle in `params.hawk`), so every scene starts with the hawk at the
identical spot while the flock spawn already varies with the seed. The owner
asked for the hawk's starting location to be randomized.

Delivers: the hawk's starting position varies with the seed, drawn from the
project's seeded PRNG like all other randomness, so different seeds start the
hawk at different places while the same seed plus the same steps still
reproduces exactly the same scene (the determinism contract the checks rely
on). The randomization is seed-driven rather than per-page-load for that
reason.

Done looks like: two different seeds give visibly different hawk positions at
t=0; the same seed gives an identical hawk path across reloads; the hawk still
joins the patrol circle smoothly and attacks on the design's schedule (first
attack ~4 s in); patrol radius/altitude/speed and the four-state machine are
unchanged; everything else in the demo behaves exactly as before.
