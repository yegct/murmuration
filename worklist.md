# Worklist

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
